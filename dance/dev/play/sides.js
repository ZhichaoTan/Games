/* The touch areas of Classic, with the arrows under the right and under the left hand, at every size: node dance/dev/play/sides.js */
const { chromium } = require('playwright'); (async () => { const b = await chromium.launch(); let bad = 0;
  for (const [w, h] of [[390, 664], [375, 548], [320, 568], [667, 331], [844, 340], [820, 1180], [1180, 820]]) { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
    await p.goto((process.env.SITE || 'http://localhost:8080') + '/dance/dev/play/?hold=1&mode=classic&lv=0&touch=1'); await p.waitForFunction('window.G');
    for (const side of [1, 0]) { const r = await p.evaluate(side => { const q = DN.Play.opt; DN.Play.opt = k => k === 'side' ? side : q(k); G.size(); DN.Play.opt = q; const L = G.L, M = G.M, o = L.ok, a = L.pad, h = a.s / 2, got = [], pr = M.press; let last; M.press = k => { last = k; };
        const t = (x, y, want, n) => { last = undefined; M.down(1, x, y, 0, 'touch'); M.up(1); if (last !== want) got.push(n + ' gave ' + last); }, e = side ? 0 : L.W;
        t(o.x, o.y, 'ok', 'ok'); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t(o.x + i * o.d * .49, o.y + j * o.d * .49, 'ok', 'edge of ok'); t(e + (side ? 3 : -3), o.y, 'ok', 'edge of the screen');
        [[-1, 0], [0, 1], [0, -1], [1, 0]].forEach(([i, j], d) => { for (const k of [.4, .7, .97]) t(a.x + i * h * k, a.y + j * h * k, d, 'arrow ' + d); }); M.press = pr;
        if (side ? !(o.x < a.x) : !(o.x > a.x)) got.push('wrong side'); if (Math.abs(o.x - a.x) < h + o.d / 2 + 4) got.push('too close'); for (const [x, r] of [[o.x, o.d / 2], [a.x, h]]) if (x - r < 0 || x + r > L.W) got.push('off the screen'); return got; }, side); bad += r.length; console.log(`${w}x${h} arrows ${side ? 'right' : 'left'}: ${r.join(', ') || 'ok'}`); }
    await c.close(); } await b.close(); process.exit(bad ? 1 : 0); })();
