// The game, review and explore screens at many sizes: nothing spills sideways, the board and the buttons stay on screen.
// node dev/layout.js
const L = require('./lib');
const SIZES = [[375, 667], [390, 844], [430, 932], [360, 740], [820, 1180], [1180, 820], [844, 390], [1366, 768], [1920, 1080]];
(async () => {
  const b = await L.launch(); let bad = 0, probs = 0;
  const rec = { mode: 'ai', level: 2, side: 0, moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8'.split(' '), result: 'draw', winner: -1, reason: 'agree', id: 1, t: Date.now() };
  for (const [w, h] of SIZES) {
    const p = await L.open(b, { lang: w % 2 ? 'en' : 'zh', w, h, dpr: 1 });
    const check = async (scr, ids) => {
      const r = await p.evaluate(([scr, ids]) => {
        const out = [], vw = innerWidth, vh = innerHeight;
        if (document.documentElement.scrollWidth > vw + 1) out.push('page scrolls sideways ' + document.documentElement.scrollWidth);
        // the effects canvas reaches past the board on purpose (sparks fly off it); everything else must fit
        // and the phone tool bar runs 8px past each side of the padded screen, edge to edge, on purpose
        const cvs = [...document.querySelectorAll('canvas.fxc')]; cvs.forEach(c => c.style.display = 'none');
        const tls = [...document.querySelectorAll('.tools')]; tls.forEach(t => t.style.width = '100%');
        const sc = document.getElementById(scr); if (sc.scrollWidth > sc.clientWidth + 1) out.push(scr + ' spills sideways ' + sc.scrollWidth + '>' + sc.clientWidth);
        cvs.forEach(c => c.style.display = ''); tls.forEach(t => t.style.width = '');
        const scrolls = getComputedStyle(sc).overflowY == 'auto';
        for (const id of ids) { const e = document.getElementById(id); if (!e) { out.push('no ' + id); continue; } const q = e.getBoundingClientRect(); if (q.width < 10 || q.left < -1 || q.right > vw + 1 || (!scrolls && (q.top < -1 || q.bottom > vh + 1))) out.push(`${id} off screen ${Math.round(q.left)},${Math.round(q.top)} ${Math.round(q.width)}x${Math.round(q.height)}`); }
        return out;
      }, [scr, ids]);
      if (r.length) { probs += r.length; console.log(`${w}x${h} ${scr}:`, r.join('; ')); }
    };
    await p.evaluate(() => CHAPP.startGame({ mode: 'ai', level: 2, side: 0, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] })); await p.waitForTimeout(700);
    await check('game', ['gBoard', 'mainTools', 'opBar', 'meBar']);
    await L.shot(p, `layout-game-${w}x${h}`);
    await p.evaluate(rec => CHAPP.openReview(rec), rec); await p.waitForTimeout(900);
    await check('review', ['rBoard', 'rNext', 'rvExplore']);
    await L.shot(p, `layout-review-${w}x${h}`);
    await p.evaluate(rec => CHAPP.openExplore(rec.moves, 8, false, 'review'), rec); await p.waitForTimeout(900);
    await check('explore', ['xBoard', 'xNext', 'xPlay']);
    await L.shot(p, `layout-explore-${w}x${h}`);
    await p.evaluate(() => { CHAPP.Eng.cancel(); });
    bad += L.report(p); await p.close();
  }
  await b.close();
  console.log(bad || probs ? `FAILED (${probs} layout problems)` : 'layout ok'); process.exit(bad || probs ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
