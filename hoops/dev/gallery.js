// node hoops/dev/gallery.js <out-prefix> [views...] : screenshots of dev/gallery.html. Views: blobs, parts:<theme>, ui, lv:<level id>
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '/tmp/claude-0/gal';
  const views = process.argv.slice(3).length ? process.argv.slice(3) : ['blobs', 'parts:night', 'ui', 'lv:warm'];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => console.log('pageerror:', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  for (const v of views) {
    const [k, a] = v.split(':');
    const qs = k === 'parts' ? 'parts&th=' + (a || 'night') : k === 'lv' ? 'lv=' + a : k;
    await p.goto('http://localhost:8080/hoops/dev/gallery.html?' + qs); await p.waitForTimeout(300);
    await p.screenshot({ path: out + '-' + v.replace(':', '-') + '.png' });
  }
  await b.close();
})();
