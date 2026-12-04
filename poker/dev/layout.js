// Does anything on the table cover anything else? For many screen sizes, 2 to 9 players and both languages, the page is put
// into a made-up state (scenes.js) and the rectangles of what is really drawn are compared: avatars, name plates, the small
// hole cards, action tags, hand names and win/loss labels of every seat; the bets, the board, the pot, my two cards, the
// dealer button, the odds gauge and the result banner. Overlaps are added up in table pixels (so a scaled table counts the
// same) and a layout is listed when one kind of overlap passes the threshold, or when a seat or my cards leave the screen.
// 390x664 and 375x553 are what a phone's browser leaves of the screen once its own bars are taken off.
//   python3 -m http.server 8765 --bind 127.0.0.1 (repo root)
//   node poker/dev/layout.js [scene, default bets]        scenes worth running: bets, deep, show, runout, misc
// Env: SIZES=390x664,844x390  NS=2,6,9  LANGS=zh,en  TH=24 (px² allowed per kind)  SHOT=1 (save a picture of each layout listed)
//   OUT = folder for those pictures (default: poker-shots in the system temp folder)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const scn = process.argv[2] || 'bets';
const SIZES = (process.env.SIZES || '390x664,375x553,390x844,360x640,414x896,320x568,844x390,667x375,932x430,768x1024,1024x768,1280x720,1440x900,1920x1080').split(',').map(s => s.split('x').map(Number));
const NS = (process.env.NS || '2,3,4,5,6,7,8,9').split(',').map(Number);
const LANGS = (process.env.LANGS || 'zh,en').split(',');
const TH = +(process.env.TH || 24);
const OUT = process.env.OUT || path.join(os.tmpdir(), 'poker-shots');
const U = process.env.URL || 'http://127.0.0.1:8765/poker/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function measure() {
  const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const vis = e => e && !e.hidden && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05 && e.getBoundingClientRect().width > 0;
  const ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const st = document.querySelector('#stage'), u = st.getBoundingClientRect().width / st.offsetWidth, u2 = u * u;
  const K = (e, k) => { const r = R(e); r.k = k; return r; };
  const one = (s, sel, k) => { const e = s.querySelector(sel); return vis(e) && (k !== 'tag' || e.textContent) ? [K(e, k)] : []; };
  const seats = [...document.querySelectorAll('.seat')].map(s => ({ me: s.classList.contains('me'),
    rs: [K(s.querySelector('.av'), 'av'), K(s.querySelector('.plate'), 'plate')].concat(vis(s.querySelector('.mini')) ? [...s.querySelectorAll('.mini .card')].filter(vis).map(e => K(e, 'mini')) : [], one(s, '.tag', 'tag'), one(s, '.hn', 'hn'), one(s, '.delta', 'delta')) }));
  const all = sel => [...document.querySelectorAll(sel)].filter(vis).map(R), opt = sel => vis(document.querySelector(sel)) ? [R(document.querySelector(sel))] : [];
  const bets = all('.bet'), board = [...document.querySelectorAll('#slots .slot')].map(R), pot = opt('#pot');
  const mine = all('#mine .card').concat(opt('#myHand')), dealer = opt('#dealer'), odds = opt('#odds');
  const bn = document.querySelector('#banner'), banner = vis(bn) && bn.firstChild ? [...bn.children].map(R) : [];
  const out = {}, kinds = {};
  let last = '';
  const sum = (A, B) => { let s = 0, mx = 0; last = ''; for (const a of A) for (const b of B) { const o = ov(a, b) / u2; s += o; if (o > mx) { mx = o; last = (a.k || '') + (b.k ? '~' + b.k : ''); } } return Math.round(s); };
  const add = (k, v) => { if (v > 0) { out[k] = (out[k] || 0) + v; if (last && (!kinds[k] || v > kinds[k].v)) kinds[k] = { v, w: last }; } };
  seats.forEach((s, i) => {
    seats.forEach((q, j) => { if (j > i) add('seat/seat', sum(s.rs, q.rs)); });
    add('seat/bet', sum(s.rs, bets)); add('seat/board', sum(s.rs, board)); add('seat/pot', sum(s.rs, pot)); add('seat/banner', sum(s.rs, banner));
    if (!s.me) { add('seat/mine', sum(s.rs, mine)); add('seat/odds', sum(s.rs, odds)); add('seat/dealer', sum(s.rs.slice(1, 2), dealer)); }
  });
  bets.forEach((x, i) => bets.forEach((y, j) => { if (j > i) { last = ''; add('bet/bet', Math.round(ov(x, y) / u2)); } }));
  add('bet/board', sum(bets, board)); add('bet/pot', sum(bets, pot)); add('bet/mine', sum(bets, mine)); add('bet/odds', sum(bets, odds)); add('bet/dealer', sum(bets, dealer));
  add('board/pot', sum(board, pot)); add('board/mine', sum(board, mine)); add('board/odds', sum(board, odds));
  add('mine/banner', sum(mine, banner)); add('board/banner', sum(board, banner)); add('odds/banner', sum(odds, banner));
  const vw = innerWidth, tb = document.querySelector('#table').getBoundingClientRect();
  let off = 0;
  for (const s of seats) for (const q of s.rs) if (q[0] < -1 || q[2] > vw + 1 || q[1] < tb.top - 30 || q[3] > tb.bottom + 2) off++;
  for (const q of mine) if (q[2] > vw + 1 || q[3] > tb.bottom + 4) off++;
  if (off) out.offscreen = off;
  return { out, kinds, u, crowd: document.querySelector('#table').classList.contains('crowd') };
}
(async () => {
  const b = await chromium.launch(); let bad = 0, total = 0; const errs = [];
  for (const [W, H] of SIZES) for (const lang of LANGS) {
    const SC = require('./scenes.js')(lang);
    if (!SC[scn]) { console.log('No scene "' + scn + '". Scenes: ' + Object.keys(SC).join(', ')); process.exit(1); }
    const m = W < 1000;
    const c = await b.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, deviceScaleFactor: 1 });
    await c.addInitScript(`try { localStorage.setItem('mh_lang', ${JSON.stringify(JSON.stringify(lang))}); localStorage.setItem('mh_wallet', JSON.stringify({ bal: 9000, day: '', inf: false, seat: null, best: {} })); localStorage.setItem('mh_odds', 'true'); } catch (e) {}`);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(`${W}x${H} ${e.message}`));
    await p.goto(U); await sleep(350);
    for (const n of NS) {
      const views = SC[scn](n);
      // a resize makes the page lay the table out again with everything drawn, as it is once a table has settled
      await p.evaluate(v => { PKAPP.demo(v); window.dispatchEvent(new Event('resize')); }, views[0]); await sleep(views[1] ? 500 : 900);
      if (views[1]) { await p.evaluate(v => PKAPP.demo(v), views[1]); await sleep(2600); }
      const r = await p.evaluate(measure);
      total++;
      const flagged = Object.entries(r.out).filter(([k, v]) => k === 'offscreen' ? v > 0 : v > TH);
      if (!flagged.length) continue;
      bad++;
      console.log(`${W}x${H} ${lang} n=${n}${r.crowd ? ' crowd' : ''}: ` + flagged.map(([k, v]) => `${k} ${v}${r.kinds[k] ? '(' + r.kinds[k].w + ')' : ''}`).join(', ') + (r.u !== 1 ? ` [table x${r.u.toFixed(2)}]` : ''));
      if (process.env.SHOT) { fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: path.join(OUT, `layout-${scn}-${W}x${H}-${lang}-${n}.png`) }); }
    }
    await c.close();
  }
  console.log(`${scn}: ${total} layouts, ${bad} listed (more than ${TH}px² of one kind of overlap)` + (errs.length ? '\nPAGE ERRORS\n' + errs.slice(0, 5).join('\n') : ', no page errors'));
  await b.close();
  process.exit(errs.length ? 1 : 0);
})();
