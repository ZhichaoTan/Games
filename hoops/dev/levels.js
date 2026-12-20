// node hoops/dev/levels.js [out.png] : one picture with every level as it starts (duo mode), 6 across
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '/tmp/claude-0/levels.png';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto('http://localhost:8080/hoops/?mode=duo&debug'); await p.waitForTimeout(800);
  const n = await p.evaluate(() => __bh.LV.LEVELS.length); const shots = [];
  for (let i = 0; i < n; i++) {
    await p.evaluate(i => { const G = __bh.G; G.order = [i]; G.round = 0; G.wins = [0, 0]; G.start(); G.pt = 2; }, i);
    await p.waitForTimeout(350);
    shots.push(await p.screenshot({ type: 'png' }));
  }
  const fs = require('fs'); shots.forEach((s, i) => fs.writeFileSync(`/tmp/claude-0/lv-${i}.png`, s));
  await b.close(); console.log('levels', n);
})();
