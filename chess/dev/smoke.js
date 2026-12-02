// Opens the lobby in both languages on a phone and a desktop, and reports page errors: node dev/smoke.js
const L = require('./lib');
(async () => {
  const b = await L.launch(); let bad = 0;
  for (const [lang, w, h] of [['zh', 390, 844], ['en', 390, 844], ['zh', 1440, 900], ['en', 1440, 900]]) {
    const p = await L.open(b, { lang, w, h });
    await p.waitForTimeout(600);
    await L.shot(p, `lobby-${lang}-${w}`);
    bad += L.report(p);
    await p.close();
  }
  await b.close();
  console.log(bad ? 'FAILED' : 'smoke ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
