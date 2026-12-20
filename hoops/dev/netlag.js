// node hoops/dev/netlag.js [lag ms each way] : online play with a slow link.
// Checks that the guest's throw shows at once and that host and guest fly the guest's ball the same way.
// needs: server on 8080 at the repo root, and `npx -p peer@1 peerjs --port 9000 --host 127.0.0.1`
const { chromium } = require('playwright');
const LAG = +process.argv[2] || 120;
(async () => {
  const b = await chromium.launch();
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
  const H = await mk(1280, 720), Gs = await mk(1280, 720);
  const url = 'http://localhost:8080/hoops/?debug&ph=127.0.0.1:9000&lag=' + LAG;
  await H.goto(url); await H.waitForTimeout(600);
  await H.click('.mode.net'); await H.fill('#nameIn', 'Host'); await H.click('#openB'); await H.waitForTimeout(1500);
  const code = await H.evaluate(() => document.querySelector('#roomCode').dataset.c);
  await Gs.goto(url); await Gs.waitForTimeout(600);
  await Gs.click('.mode.net'); await Gs.fill('#nameIn', 'Guest'); await Gs.fill('#codeIn', code); await Gs.click('#joinB');
  await Gs.waitForTimeout(3000);
  await H.click('#roomGo'); await H.waitForTimeout(4000);
  const fast = await H.evaluate(() => !!(window.__bhNet && __bhNet.fast && __bhNet.fast.open));
  console.log('lag each way', LAG, 'ms; fast channel open on host:', fast, '; guest rtt', await Gs.evaluate(() => Math.round(__bhNet.rtt)), '; ping label:', await Gs.evaluate(() => document.querySelector('#ping').textContent));
  let off = 0;
  for (let i = 0; i < 5; i++) { const [h, g] = await Promise.all([H.evaluate(() => [Date.now(), __bh.G.world.t]), Gs.evaluate(() => [Date.now(), __bh.G.world.t])]); off += (g[1] - (h[1] + (g[0] - h[0]) / 1000)) / 5; await H.waitForTimeout(100); }
  console.log('guest clock ahead of host by', Math.round(off * 1000), 'ms (aim: near 0, the guest runs on the host clock)');
  for (let shot = 0; shot < 3; shot++) {
    console.log('phase', await Gs.evaluate(() => __bh.G.phase + ' hasBall ' + __bh.G.pl[1].hasBall + ' round ' + __bh.G.round));
    await Gs.keyboard.down('Space'); await Gs.waitForTimeout(350 + shot * 120);
    await Gs.keyboard.up('Space');
    const t0 = Date.now(); let seenAt = -1;
    for (let i = 0; i < 20; i++) { const n = await Gs.evaluate(() => __bh.G.world.balls.filter(b => b.owner === 1).length); if (n) { seenAt = Date.now() - t0; break; } await Gs.waitForTimeout(10); }
    // sample both sides for 1.2 s and compare positions at the same world time
    const hs = [], gs = [];
    for (let i = 0; i < 40; i++) {
      const [h, g] = await Promise.all([
        H.evaluate(() => { const b = __bh.G.world.balls.filter(b => b.owner === 1).sort((p, q) => q.gs - p.gs)[0]; return b ? [__bh.G.world.t, b.x, b.y, b.gs] : null; }),
        Gs.evaluate(() => { const b = __bh.G.world.balls.filter(b => b.owner === 1).sort((p, q) => q.gs - p.gs)[0]; return b ? [__bh.G.world.t, b.x + (b.ex || 0), b.y + (b.ey || 0), b.x, b.y, b.gs] : null; })]);
      if (h) hs.push(h); if (g) gs.push(g);
      await H.waitForTimeout(30);
    }
    let maxE = 0, n = 0;
    const top = Math.max(...gs.map(g => g[5]));
    hs.forEach(h => { if (h[3] !== top) return; for (let j = 0; j + 1 < gs.length; j++) { const a = gs[j], c = gs[j + 1]; if (a[5] === top && c[5] === top && a[0] <= h[0] && c[0] >= h[0] && c[0] - a[0] < 0.08) { const f = (h[0] - a[0]) / (c[0] - a[0] || 1); const x = a[3] + (c[3] - a[3]) * f, y = a[4] + (c[4] - a[4]) * f; maxE = Math.max(maxE, Math.hypot(x - h[1], y - h[2])); n++; break; } } });
    console.log('shot', shot + 1, ': guest sees own ball after', seenAt, 'ms; host vs guest at same world time: max gap', maxE.toFixed(1), 'px over', n, 'samples');
    await H.waitForTimeout(1200);
  }
  console.log('errors', H.errs, Gs.errs);
  await b.close();
})();
