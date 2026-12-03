// The home page with the chess card: node dev/hub.js
// The home page's build (hub/build.py) takes three piece symbols out of the sprite of src/art.js and gives their ids its own
// prefix. It knows two forms of id, c<w|b><n> and cg<w|b><n>, and stops if anything else starting with "cg", or a link to
// another symbol, is left. Checked here too, so a change to the pieces does not break the home page's build.
const L = require('./lib');
function spriteFits() {
  globalThis.window = globalThis; require('../src/art.js');
  const s = globalThis.CHArt.sprite(); let bad = 0;
  for (const k of ['w2', 'b6', 'w5']) {
    const m = s.match(new RegExp(`<symbol id="c${k}".*?</symbol>`));
    if (!m) { console.log('no symbol c' + k); bad++; continue; }
    const t = m[0].replace(/id="c(g?[wb]\d)"/g, 'id="chp-$1"').replace(/url\(#c(g[wb]\d)\)/g, 'url(#chp-$1)');
    if (/href="#|url\(#cg|id="cg/.test(t)) { console.log('symbol c' + k + ' has ids the home page build does not know'); bad++; }
  }
  return bad;
}
(async () => {
  const b = await L.launch(); let bad = spriteFits();
  for (const [lang, w, h] of [['zh', 390, 844], ['en', 390, 844], ['en', 1440, 900]]) {
    const p = await L.open(b, { lang, w, h });
    await p.goto('http://127.0.0.1:8080/index.html'); await p.waitForTimeout(900);
    await p.evaluate(() => { const g = document.getElementById('g-chess'); g.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(1200);
    await L.shot(p, `hub-${lang}-${w}`);
    const box = await p.evaluate(() => { const r = document.querySelector('#g-chess .art').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    await p.screenshot({ path: `${L.SHOTS}/hub-card-${lang}-${w}.png`, clip: { x: box.x, y: box.y, width: box.w, height: box.h + 170 } });
    bad += L.report(p); await p.close();
  }
  await b.close(); console.log(bad ? 'FAILED' : 'hub ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
