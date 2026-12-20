// node hoops/dev/shot.js <url-suffix> <out.png> [w h] [waitMs] : screenshot a page, print console errors
const { chromium } = require('playwright');
(async () => {
  const [, , suf = '', out = '/tmp/claude-0/s.png', w = 1280, h = 720, wait = 1500] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.text()); });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto('http://localhost:8080/hoops/' + suf); await p.waitForTimeout(+wait);
  await p.screenshot({ path: out }); await b.close();
})();
