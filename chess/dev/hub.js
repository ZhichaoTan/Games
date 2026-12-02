// The home page with the chess card: node dev/hub.js
const L = require('./lib');
(async () => {
  const b = await L.launch(); let bad = 0;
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
