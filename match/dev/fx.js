// Close-ups of the board's effects, a few frames each: a plain match, each special, the combinations, the hammer, a
// cascade, the opening and the finale. The board is set up by hand for each one.
// node match/dev/fx.js [zh|en] [pal|mm] [name ...]   (screenshots go to match/dev/shots/fx-<name>-<ms>.png)
const L = require('./lib');
const lang = process.argv[2] || 'zh', theme = process.argv[3] || 'pal', only = process.argv.slice(4);
// each case: put specials on the board (cell: kind), then act, then take pictures at these times (ms after the act)
const K = { r: 1, v: 2, f: 3, k: 4, w: 5 };
const CASES = {
  match: { act: 'move', at: [60, 150, 240, 330, 480] },
  rocket: { put: { 27: 'r' }, tap: 27, at: [40, 110, 190, 300, 480] },
  rocketv: { put: { 27: 'v' }, tap: 27, at: [60, 150, 300] },
  cracker: { put: { 27: 'f' }, tap: 27, at: [40, 110, 200, 320, 520] },
  lantern: { put: { 27: 'k' }, tap: 27, at: [60, 200, 380, 560, 760] },
  firework: { put: { 27: 'w' }, swap: [27, 28], at: [60, 150, 240, 340, 520, 760] },
  cross: { put: { 27: 'r', 28: 'v' }, swap: [27, 28], at: [60, 140, 240, 400] },
  bigrocket: { put: { 27: 'r', 28: 'f' }, swap: [27, 28], at: [60, 140, 240, 400] },
  mega: { put: { 27: 'f', 28: 'f' }, swap: [27, 28], at: [50, 130, 240, 400, 600] },
  three: { put: { 27: 'k', 28: 'k' }, swap: [27, 28], at: [80, 260, 480, 700] },
  rain: { put: { 27: 'w', 28: 'r' }, swap: [27, 28], at: [80, 200, 340, 520, 760, 1000] },
  nova: { put: { 27: 'w', 28: 'w' }, swap: [27, 28], at: [60, 160, 300, 520] },
  hammer: { ham: 27, at: [60, 140, 190, 280, 420] },
  bad: { bad: true, at: [80, 150, 240, 380] },
};
(async () => {
  const b = await L.launch();
  const p = await L.open(b, { lang, query: `?theme=${theme}&autosolo=levels&n=12` });
  await L.waitFor(p, () => TTAPP.U.g && TTAPP.U.g.started && !TTAPP.U.cd && TTAPP.idle(), null, 8000);
  // the level can't end while the pictures are taken
  await p.evaluate(() => { const b = document.getElementById('tutOk'); if (b) b.click(); const g = TTAPP.U.g; for (const x of g.goals) x.n = 99999; g.moves = 9999; });
  // the opening
  if (!only.length || only.includes('intro')) {
    const q = await L.open(b, { lang, query: `?theme=${theme}&autosolo=levels&n=3` });
    for (const ms of [150, 330, 520, 760]) { await q.waitForTimeout(ms === 150 ? 0 : 180); await L.shot(q, `fx-intro-${theme}-${ms}`); }
    await q.close();
  }
  await p.waitForTimeout(1200);
  const clip = await p.evaluate(() => { const R = TTAPP.R, q = document.getElementById('game').getBoundingClientRect(); return { x: Math.max(0, q.left + R.bx - R.c * 0.6), y: Math.max(0, q.top + R.by - R.c * 2.6), width: R.c * TTAPP.V.W + R.c * 1.2, height: R.c * TTAPP.V.H + R.c * 3.4 }; });
  for (const [name, cs] of Object.entries(CASES)) {
    if (only.length && !only.includes(name)) continue;
    await L.waitFor(p, () => TTAPP.idle() && TTAPP.U.g.canAct(), null, 12000).catch(() => {});
    const ok = await p.evaluate(({ cs, K }) => {
      const g = TTAPP.U.g, V = TTAPP.V;
      g.used = 0; g.over = false;
      if (cs.put) { for (const i in cs.put) g.pc[i] = g.newPiece(K[cs.put[i]]); TTAPP.syncAll(g); }
      if (cs.act === 'move') { const m = MMAI.plan(g, 4); if (!m) return false; if (m[1] < 0) TTAPP.tapCell(m[0]); else TTAPP.trySwap(m[0], m[1]); return true; }
      if (cs.tap != null) { TTAPP.tapCell(cs.tap); return true; }
      if (cs.swap) { TTAPP.trySwap(cs.swap[0], cs.swap[1]); return true; }
      if (cs.ham != null) { return TTAPP.act(() => g.hammer(cs.ham)); }
      if (cs.bad) { for (let a = 0; a < g.pc.length - 1; a++) { if (a % g.W === g.W - 1 || !g.movable(a) || !g.movable(a + 1) || g.pc[a].k || g.pc[a + 1].k) continue; const pa = g.pc[a], pb = g.pc[a + 1]; g.pc[a] = pb; g.pc[a + 1] = pa; const n = g.groups().length; g.pc[a] = pa; g.pc[a + 1] = pb; if (!n) { TTAPP.trySwap(a, a + 1); return true; } } return false; }
      return false;
    }, { cs, K });
    if (!ok) { console.log(name, 'could not be staged'); continue; }
    const t0 = Date.now();
    for (const ms of cs.at) {
      const wait = ms - (Date.now() - t0); if (wait > 0) await p.waitForTimeout(wait);
      await p.screenshot({ path: require('path').join(L.SHOTS, `fx-${name}-${theme}-${String(ms).padStart(4, '0')}.png`), clip });
    }
    console.log(name, 'ok');
    await p.waitForTimeout(900);
  }
  process.exitCode = L.report(p);
  await b.close();
})();
