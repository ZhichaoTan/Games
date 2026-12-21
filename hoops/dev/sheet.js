// node hoops/dev/sheet.js <out-dir> [from] [to] [mode] : pictures of many courts in play, 12 on a page (needs python3 -m http.server 8080 at the repo root).
// Every court is opened, a ball is thrown, and the picture is taken while it flies. mode: solo (default) or bot. Prints page errors.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [, , out = '/tmp', a = 44, z = 999, mode = 'solo'] = process.argv;
  const b = await chromium.launch(); fs.mkdirSync(out, { recursive: true });
  const probe = await b.newPage(); await probe.goto('http://localhost:8080/hoops/?debug'); const N = await probe.evaluate(() => __bh.LV.LEVELS.length); await probe.close();
  const from = +a, to = Math.min(+z, N - 1), pages = []; for (let i = from; i <= to; i += 12) pages.push(i);
  let next = 0;
  await Promise.all([0, 1, 2].map(async () => {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); }); p.on('pageerror', e => console.log('pageerror:', e.message));
    await p.goto('http://localhost:8080/hoops/?debug');
    while (next < pages.length) {
      const i0 = pages[next++], i1 = Math.min(to, i0 + 11);
      const url = await p.evaluate(async ([i0, i1, mode]) => {
        const W = 620, H = 349, cols = 3, sheet = document.createElement('canvas'), n = i1 - i0 + 1; sheet.width = cols * (W + 6); sheet.height = Math.ceil(n / cols) * (H + 6);
        const x = sheet.getContext('2d'), wait = ms => new Promise(r => setTimeout(r, ms)); x.fillStyle = '#000'; x.fillRect(0, 0, sheet.width, sheet.height);
        for (let i = i0; i <= i1; i++) {
          __bh.startMatch(mode, { c1: 'mochi', c2: 'berry', li: i, diff: 1, target: 5, lv: 1, ex: ['rules'] }); const G = __bh.G; if (mode !== 'solo') { G.order = [i]; G.round = 0; G.start(); }
          window.__fast = 4; await wait(650); window.__fast = 1; const pl = G.pl[0]; pl.wantDown = true; await wait(420 + (i % 4) * 90); pl.wantDown = false; await wait(520);
          const k = i - i0, X = (k % cols) * (W + 6), Y = Math.floor(k / cols) * (H + 6); x.drawImage(document.getElementById('cv'), X, Y, W, H);
          x.font = '700 17px sans-serif'; x.fillStyle = '#000'; x.fillRect(X, Y, 210, 24); x.fillStyle = '#fff'; x.fillText(i + ' ' + G.L.id + ' ' + G.L.name.zh, X + 6, Y + 18);
        }
        return sheet.toDataURL('image/jpeg', 0.86);
      }, [i0, i1, mode]);
      const f = path.join(out, 'c' + String(i0).padStart(3, '0') + '.jpg'); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f);
    }
  }));
  await b.close();
})();
