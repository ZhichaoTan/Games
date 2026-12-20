// node hoops/dev/phone.js <suffix> <out> <w> <h> : a touch phone (iPhone-like), waits, screenshot
const { chromium, devices } = require('playwright');
(async () => {
  const [, , suf = '', out, w = 390, h = 664, wait = 2500] = process.argv;
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto('http://localhost:8080/hoops/' + suf); await p.waitForTimeout(+wait); await p.screenshot({ path: out }); await b.close();
})();
