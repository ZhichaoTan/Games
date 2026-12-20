// node hoops/dev/gallery.js <out-prefix> : screenshots of dev/gallery.html (blobs, parts) and portraits/mode art
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '/tmp/claude-0/gal';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => console.log('pageerror:', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  await p.goto('http://localhost:8080/hoops/dev/gallery.html'); await p.waitForTimeout(400); await p.screenshot({ path: out + '-blobs.png' });
  await p.goto('http://localhost:8080/hoops/dev/gallery.html?parts'); await p.waitForTimeout(400); await p.screenshot({ path: out + '-parts.png' });
  await b.close();
})();
