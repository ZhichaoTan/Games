// node hoops/dev/play.js [mode] [w h] : bot plays both sides fast; screenshots of charge, goal, cups and the result
const { chromium } = require('playwright');
(async () => {
  const [, , mode = 'bot', w = 1280, h = 720] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:8080/hoops/?mode=${mode}&debug&target=3`); await p.waitForTimeout(800);
  await p.evaluate(() => { const G = __bh.G; G.pl.forEach(pl => pl.kind = 'bot'); G.opts.lv = 2; });
  const t0 = Date.now(); let n = 0, shots = {};
  while (Date.now() - t0 < 150000) {
    const st = await p.evaluate(() => { const G = __bh.G; return { scr: __bh.screen(), ph: G && G.phase, hold: G && G.pl.some(q => q.hold), wins: G && G.wins, round: G && G.round }; });
    if (st.hold && !shots.charge) { shots.charge = 1; await p.screenshot({ path: '/tmp/claude-0/p-charge.png' }); }
    if (st.ph === 'goal' && !shots.goal) { shots.goal = 1; await p.waitForTimeout(250); await p.screenshot({ path: '/tmp/claude-0/p-goal.png' }); }
    if (st.scr === 'cups' && !shots.cups) { shots.cups = 1; await p.waitForTimeout(900); await p.screenshot({ path: '/tmp/claude-0/p-cups.png' }); }
    if (st.scr === 'cups') await p.evaluate(() => { const G = __bh.G; }); 
    if (st.scr === 'sheet') { await p.waitForTimeout(700); await p.screenshot({ path: '/tmp/claude-0/p-result.png' }); console.log('match over', JSON.stringify(st), 'secs', (Date.now() - t0) / 1000); break; }
    if (st.scr === 'play') await p.evaluate(() => { const G = __bh.G; G.pl.forEach(pl => pl.kind = 'bot'); });
    if (n % 40 == 0) console.log(JSON.stringify(st), await p.evaluate(() => __bh.G.L.id + ' shots ' + __bh.G.pl.map(q=>q.shots)));
    await p.waitForTimeout(150); n++;
  }
  console.log('errors:', errs.slice(0, 5));
  await b.close();
})();
