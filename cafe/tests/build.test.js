// node cafe/tests/build.test.js
// 1. The display font the page inlines has every Chinese character and full-width sign the sources use. A character it lacks is
//    drawn by the system font in the middle of a word, which looks wrong. Fix: python3 cafe/dev/makefont.py <font file>
// 2. cafe/index.html is the current build of cafe/src. Fix: python3 cafe/src/build.py
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'src'), shared = path.join(__dirname, '..', '..', 'poker', 'src');
const rd = (...p) => fs.readFileSync(path.join(...p), 'utf8');
let fails = 0, passes = 0;
function ok(cond, msg) { if (cond) passes++; else { fails++; console.log('FAIL', msg); } }

const files = fs.readdirSync(src).filter(f => /\.(js|css|html)$/.test(f));
const have = new Set(rd(src, 'fonts', 'cafe-display.txt').trim());
const LACKS = '孭粿';  // not in ZCOOL QingKe HuangYou at all
const missing = new Map();
for (const f of files) for (const ch of rd(src, f)) {
  const c = ch.codePointAt(0);
  const cjk = (c >= 0x2E80 && c < 0xA000) || (c >= 0xF900 && c < 0xFB00) || (c >= 0xFF00 && c < 0xFFF0);
  if (cjk && !have.has(ch) && !LACKS.includes(ch)) missing.set(ch, f);
}
ok(missing.size === 0, 'the display font lacks ' + [...missing].map(([ch, f]) => ch + ' (' + f + ')').join(' '));
ok(have.size > 1200, 'the display font list looks complete (' + have.size + ' characters)');

const html = rd(__dirname, '..', 'index.html');
const esc = s => s.replace(/<\/script/g, '<\\/script');
for (const f of ['base.css', 'minigames.css', 'game.css', 'hall.css', 'art.css', 'data.js', 'audio.js', 'art.js', 'minigames.js', 'game.js'])
  ok(html.includes(esc(rd(src, f))), 'index.html has the current ' + f);
for (const f of ['nozoom.js', 'loading.js']) ok(html.includes(esc(rd(shared, f))), 'index.html has the current shared ' + f);
for (const f of ['cafe-display.woff2', 'rubik-500.woff2', 'rubik-700.woff2'])
  ok(html.includes(fs.readFileSync(path.join(src, 'fonts', f)).toString('base64')), 'index.html has the current ' + f);
ok(!/\/\*@@[A-Z_]+@@\*\//.test(html), 'no build marker is left in index.html');
ok(html.indexOf('html.ld body>*') < html.indexOf('<style>'), 'the loading screen is set up before the styles and the fonts download');

console.log(`${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
