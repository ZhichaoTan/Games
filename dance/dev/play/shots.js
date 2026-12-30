/* Pictures of the play screen: node dance/dev/play/shots.js [mode,…] [size,…] [beat,…] ["more=address&parts"]   to $OUT (default /home/claude/work/play) */
const { chromium } = require('playwright'), fs = require('fs');
const SZ = { p1: [390, 664, 1], p2: [375, 548, 1], p3: [390, 844, 1], l1: [667, 331, 1], l2: [844, 340, 1], t1: [820, 1180, 1], t2: [1180, 820, 1], d: [1440, 900, 0] };
(async () => {
  const [ms = 'classic,fall,bubble,star', ss = Object.keys(SZ).join(), bs = '30', more = ''] = process.argv.slice(2), OUT = process.env.OUT || '/home/claude/work/play', gl = /gl=1/.test(more); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const s of ss.split(',')) for (const m of ms.split(',')) {
    const [w, h, t] = SZ[s], c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 800 && !gl ? 2 : 1, hasTouch: !!t, isMobile: !!t }), p = await c.newPage(); p.on('console', x => { if (/error|warn/.test(x.type())) console.log(m, s, x.text().slice(0, 300)); }); p.on('pageerror', e => console.log(m, s, 'ERR', e.stack.slice(0, 600)));
    await p.goto(`${process.env.SITE || 'http://localhost:8080'}/dance/dev/play/?${more}&hold=1&auto=1&bots=2&mode=${m}&touch=${t}`); await p.waitForFunction('window.G||window.RES', null, { timeout: +process.env.WAIT || 60000 });
    for (const q of bs.split(',')) { await p.evaluate(q => { STEP(q * G.spb); PIC(); }, +q); await p.waitForTimeout(480); await p.screenshot({ path: `${OUT}/${m}-${s}-${q}${process.env.TAG || ''}.png` }); }
    await c.close();
  } await b.close();
})();
