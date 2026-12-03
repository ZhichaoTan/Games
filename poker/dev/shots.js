// Screenshots of the table in an exact state, without playing up to it: the page is handed a made-up view from scenes.js
// through PKAPP.demo(view). A scene with two views plays the change between them, so a list of times catches an animation
// part-way (bets sliding into the pot, a card turning over, chips flying to the winner).
//   python3 -m http.server 8765 --bind 127.0.0.1 (repo root)
//   node poker/dev/shots.js <scene[:players]> [name] [width] [height] [zh|en] [1 = phone, 0 = desktop] [pixel ratio]
//   e.g. node poker/dev/shots.js show:6 showdown 390 664 zh      T=200,700,1300,2600 node poker/dev/shots.js flop:6 deal
// Env: T = when to take each picture, in ms after the second view (default 2600); T0 = wait after the first view (900);
//   OUT = folder for the pictures (default: poker-shots in the system temp folder); RM=1 = with reduce motion on;
//   LS = JSON of settings to store first, e.g. LS='{"odds":true,"felt":"wine"}'.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const [scn = 'show', tag = 'shot', W = '390', H = '664', lang = 'zh', mobile = '1', dsf = '2'] = process.argv.slice(2);
const OUT = process.env.OUT || path.join(os.tmpdir(), 'poker-shots');
const U = process.env.URL || 'http://127.0.0.1:8765/poker/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const SC = require('./scenes.js')(lang);
  const [name, nArg] = scn.split(':');
  if (!SC[name]) { console.log('No scene "' + name + '". Scenes: ' + Object.keys(SC).join(', ')); process.exit(1); }
  const b = await chromium.launch(), m = mobile === '1';
  const c = await b.newContext({ viewport: { width: +W, height: +H }, isMobile: m, hasTouch: m, deviceScaleFactor: +dsf, reducedMotion: process.env.RM ? 'reduce' : 'no-preference' });
  await c.addInitScript(`try { localStorage.setItem('mh_lang', ${JSON.stringify(JSON.stringify(lang))}); localStorage.setItem('mh_wallet', JSON.stringify({ bal: 9000, day: '', inf: false, seat: null, best: {} })); for (const [k, v] of Object.entries(${process.env.LS || '{}'})) localStorage.setItem('mh_' + k, JSON.stringify(v)); } catch (e) {}`);
  const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', x => { if (x.type() === 'error') errs.push('console: ' + x.text()); });
  await p.goto(U); await sleep(500);
  const views = SC[name](nArg ? +nArg : undefined);
  const times = (process.env.T || '2600').split(',').map(Number);
  // a resize makes the page lay the table out again with everything drawn, as it is once a table has settled
  await p.evaluate(v => { PKAPP.demo(v); window.dispatchEvent(new Event('resize')); }, views[0]);
  await sleep(+(process.env.T0 || 900));
  if (views[1]) await p.evaluate(v => { PKAPP.demo(v); }, views[1]);
  let t = 0, k = 0;
  for (const at of times) {
    await sleep(Math.max(0, at - t)); t = at;
    const file = path.join(OUT, tag + (times.length > 1 ? '-' + (k++) : '') + '.png');
    await p.screenshot({ path: file }); console.log(file);
  }
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'no page errors');
  await b.close();
  process.exit(errs.length ? 1 : 0);
})();
