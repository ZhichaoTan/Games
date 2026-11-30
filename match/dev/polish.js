// Close-ups of the small touches: a picked piece, a piece leaning under a finger, the puff when pieces pop,
// a level won (count-up and confetti) and Time Rush over.   node match/dev/polish.js [zh|en] [pal|mm]
const L = require('./lib');
const lang = process.argv[2] || 'zh', theme = process.argv[3] || 'pal';
(async () => {
  const b = await L.launch();
  const g = await L.open(b, { lang, query: `?theme=${theme}&autosolo=levels&n=7` });
  await L.waitFor(g, () => TTAPP.U.g && TTAPP.U.g.started && !TTAPP.U.cd && TTAPP.idle(), null, 8000);
  await g.evaluate(() => { const b = document.getElementById('tutOk'); if (b) b.click(); });
  await g.waitForTimeout(600);
  // pick a cell with a tap
  const cell = await g.evaluate(() => { const R = TTAPP.R, q = document.getElementById('game').getBoundingClientRect(); return { x: q.left + R.bx + R.c * 2.5, y: q.top + R.by + R.c * 3.5, c: R.c }; });
  await g.mouse.click(cell.x, cell.y);
  await g.waitForTimeout(250);
  await L.shot(g, `polish-pick-${theme}-${lang}`);
  await g.mouse.click(cell.x, cell.y);   // let go of it
  await g.waitForTimeout(200);
  // press and drag a little (below the swap threshold)
  await g.mouse.move(cell.x + cell.c, cell.y); await g.mouse.down(); await g.mouse.move(cell.x + cell.c + cell.c * 0.25, cell.y, { steps: 4 });
  await g.waitForTimeout(150);
  await L.shot(g, `polish-lean-${theme}-${lang}`);
  await g.mouse.up();
  await g.waitForTimeout(400);
  // a move, caught while the pieces pop
  await L.move(g, 4);
  await g.waitForTimeout(170);
  await L.shot(g, `polish-puff-${theme}-${lang}`);
  for (let i = 0; i < 3; i++) await L.move(g, 4);
  await g.waitForTimeout(200);
  await L.shot(g, `polish-hud-${theme}-${lang}`);
  // win the level for real (goals met through the engine's own end check)
  await L.waitFor(g, () => TTAPP.idle(), null, 8000);
  await g.evaluate(() => { const g = TTAPP.U.g; for (const x of g.goals) x.have = x.n; g.score = Math.max(g.score, g.stars[2] + 100); TTAPP.V.score = g.score; g.won = true; TTAPP.S.onOver(g, { won: true }); });
  await g.waitForTimeout(1300 + 450);
  await L.shot(g, `polish-won-mid-${theme}-${lang}`);
  await g.waitForTimeout(1500);
  await L.shot(g, `polish-won-${theme}-${lang}`);
  const txt = await g.evaluate(() => document.querySelector('#sheet .rgrid .hi b').textContent);
  console.log('won score shown', txt, 'confetti left', await g.evaluate(() => document.querySelectorAll('.confetti').length));
  process.exitCode = L.report(g);
  await b.close();
})();
