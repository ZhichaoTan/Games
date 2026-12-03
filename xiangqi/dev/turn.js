// Turning the screen: a game, a review and an explore board must keep every part on the screen at each size,
// upright, on its side (a phone on its side is too short for one column, so it uses the layout with the board on the right) and on a desktop.
// The short upright sizes are what a phone's browser leaves when its own bars are showing: about 390x664 in Safari on a
// common iPhone, 375x548 on a small one, 360x560 on a small Android phone.
// node dev/turn.js [zh|en]
const L = require('./lib');
(async () => {
  const lang = process.argv[2] || 'zh';
  const b = await L.launch();
  const p = await L.open(b, { lang, w: 390, h: 844 });
  await p.waitForTimeout(400);
  let bad = 0;
  const fit = async (name, sels) => {
    const vp = p.viewportSize();
    const o = await p.evaluate(sels => sels.map(s => { const e = [...document.querySelectorAll(s)].find(x => x.getBoundingClientRect().height > 0); if (!e) return [s, null]; const r = e.getBoundingClientRect(); return [s, [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]]; }), sels);
    const out = o.filter(([s, r]) => !r || r[0] < 0 || r[1] < 0 || r[2] > vp.width || r[3] > vp.height).map(x => x[0]);
    if (out.length) bad++;
    console.log((out.length ? 'FAIL ' : 'ok   ') + name + ' ' + vp.width + 'x' + vp.height + (out.length ? '  off the screen: ' + out.join(' ') + ' ' + JSON.stringify(o) : ''));
  };
  const size = async (w, h) => { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(450); };
  const SHORT = [[390, 664], [375, 548], [360, 560]];
  // the lobby on a short screen: a button that starts the game is on the first screen
  // (the real one, or the copy that stays at the bottom of the screen while the real one is further down)
  for (const [w, h] of SHORT) {
    await size(w, h); await p.waitForTimeout(500);
    const ok = await p.evaluate(() => {
      const on = e => { if (!e || e.offsetParent === null) return false; const r = e.getBoundingClientRect(); return r.height > 30 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; };
      const real = ['btnSolo', 'btnPvp', 'btnCreate'].map(i => document.getElementById(i)).find(x => x.offsetParent !== null);
      return on(real) || (document.getElementById('dock').classList.contains('on') && on(document.getElementById('dockBtn')));
    });
    if (!ok) bad++;
    console.log((ok ? 'ok   ' : 'FAIL ') + 'lobby, start button ' + w + 'x' + h);
  }
  await size(390, 844);
  await p.evaluate(() => { const A = XQAPP, moves = ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'b9c7', 'b0c2', 'b7a7', 'a0a1', 'g6g5', 'h0h4', 'g9e7'].map(A.E.iccs); A.startGame({ mode: 'ai', level: 2, side: 0, moves }); });
  await p.waitForTimeout(1500);
  const G = ['#game .topbar', '#opBar', '#gBoard', '#meBar', '#mainTools'];
  for (const [w, h] of [[390, 844], [844, 390], [360, 640], ...SHORT, [667, 375], [568, 320], [800, 304], [1024, 768], [768, 1024], [932, 430], [1440, 900], [390, 844]]) { await size(w, h); await fit('game', G); }
  // a short upright screen has lower bars around the board (class "tight"), so the board takes nearly the full width;
  // a tall screen, and a phone on its side, do not use them
  const tight = async (w, h) => { await size(w, h); return p.evaluate(() => [document.getElementById('game').classList.contains('tight'), XQAPP.gb.el.getBoundingClientRect().width / innerWidth]); };
  const t1 = await tight(390, 664), t2 = await tight(844, 390), t3 = await tight(390, 844);
  if (!(t1[0] && t1[1] > 0.88 && !t2[0] && !t3[0] && t3[1] > 0.88)) { bad++; console.log('FAIL lower bars on a short screen ' + JSON.stringify([t1, t2, t3])); } else console.log('ok   lower bars on a short screen only (board ' + Math.round(t1[1] * 100) + '% of the width at 390x664)');
  // a move by tapping still works after the turns: upright, then on its side
  let n = await p.evaluate(() => XQAPP.G.moves.length);
  await L.move(p, await p.evaluate(() => XQAPP.E.iccs('h4h6'))); await p.waitForTimeout(900);
  if (!(await p.evaluate(() => XQAPP.G.moves.length) > n)) { bad++; console.log('FAIL a move upright'); } else console.log('ok   a move upright');
  await size(844, 390);
  await L.waitFor(p, () => XQAPP.G.pos.sd == XQAPP.G.side && !XQAPP.G.thinking);
  await p.waitForTimeout(700);
  n = await p.evaluate(() => XQAPP.G.moves.length);
  await L.move(p, await L.anyMove(p)); await p.waitForTimeout(900);
  if (!(await p.evaluate(() => XQAPP.G.moves.length) > n)) { bad++; console.log('FAIL a move on its side'); } else console.log('ok   a move on its side');
  await L.shot(p, `turn-game-${lang}`);
  // trying moves out inside the game
  await p.evaluate(() => document.getElementById('tExplore').click()); await p.waitForTimeout(600);
  for (const [w, h] of [[844, 390], [568, 320], [390, 844], ...SHORT]) { await size(w, h); await fit('game, trying moves', ['#game .topbar', '#opBar', '#exPanel', '#gBoard', '#meBar', '#exTools']); }
  for (const [w, h] of [[375, 548], [844, 390]]) {
    await size(w, h);
    const lap = await p.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(); const a = r('opBar'), x = r('exPanel'), m = r('meBar'), g = r('gBoard'); return innerWidth > innerHeight ? Math.max(a.bottom - x.top, x.bottom - m.top) : Math.max(g.bottom - x.top, x.bottom - m.top); });
    if (lap > 0.5) { bad++; console.log('FAIL the explore strip overlaps its neighbours by ' + lap.toFixed(1) + ' at ' + w + 'x' + h); } else console.log('ok   the explore strip has its own room at ' + w + 'x' + h);
  }
  await p.evaluate(() => document.getElementById('eQuit').click()); await p.waitForTimeout(400);
  // the result sheet on its side: all the buttons are on the first screen
  await p.evaluate(() => { const A = XQAPP, rec = { id: 99, t: Date.now(), mode: 'ai', level: 2, side: 0, moves: A.G.moves.slice(), base: 0, result: 'win', winner: 0, reason: 'mate', hints: 0, undos: 0, engine: 'muyi' }; A.G.over = true; A.G.rec = rec; A.showResult(rec); });
  await p.waitForTimeout(1600);
  for (const [w, h] of [[375, 548], [844, 390], [568, 320]]) { await size(w, h); await fit('result', ['.rseal', '#resRv', '#resAgain', '#resPeek', '#resHome']); }
  await L.shot(p, `turn-result-${lang}`);
  await size(844, 390);
  await p.evaluate(() => XQAPP.openReview(XQAPP.G.rec));
  await p.waitForTimeout(1500);
  const R = ['#review .rv-head', '#review .evalbar', '#rBoard', '#review .rv-ctrl', '#review .panelbox'];
  for (const [w, h] of [[844, 390], [390, 844], [568, 320], [1280, 720]]) { await size(w, h); await fit('review', w > h ? R : ['#review .rv-head']); }
  await size(844, 390); await L.shot(p, `turn-review-${lang}`);
  await p.evaluate(() => document.getElementById('rvExplore').click()); await p.waitForTimeout(1000);
  for (const [w, h] of [[844, 390], [390, 844], [667, 375], [1280, 720]]) { await size(w, h); await fit('explore', w > h ? ['#explore .rv-head', '#xBoard', '#explore .rv-ctrl', '#explore .panelbox'] : ['#explore .rv-head']); }
  bad += L.report(p);
  await b.close();
  console.log(bad ? 'FAILED ' + bad : 'turn ok');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
