// node hoops/dev/perf.js [slow=4] [--ids=a,b] : how long one frame takes on every court, on a page slowed down like a cheap phone (844x390, 2x pixels).
// Old courts without switches first (the yardstick), then every court with all switches and the computer playing both sides. About a minute.
// Needs the repo served at http://localhost:8080 (python3 -m http.server 8080). Drawing goes through the processor here, so compare courts with each other.
const { chromium } = require('playwright');
const slow = +(process.argv.slice(2).find(a => /^\d/.test(a)) || 4), ids = ((process.argv.find(a => a.startsWith('--ids=')) || '').slice(6)).split(',').filter(Boolean);
(async () => {
  const b = await chromium.launch(), rows = []; let base = [];
  const open = async () => {
    const cx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await cx.newPage();
    await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__ft = []; window.requestAnimationFrame = f => raf(t => { const a = performance.now(); f(t); window.__ft.push(performance.now() - a); }); });
    p.on('pageerror', e => console.log('pageerror', e.message)); await p.goto('http://localhost:8080/hoops/?debug'); await p.waitForTimeout(600);
    const s = await cx.newCDPSession(p); await s.send('Emulation.setCPUThrottlingRate', { rate: slow }); return p;
  };
  const one = (p, i, ex, ms) => p.evaluate(async ([i, ex, ms]) => {
    __bh.startMatch('bot', { c1: 'mochi', c2: 'berry', li: i, diff: 1, target: 5, lv: 1, ex: ex ? __bh.EX : [] }); const G = __bh.G; G.order = [i]; G.round = 0; G.start(); G.pl[0].kind = 'bot';
    await new Promise(r => setTimeout(r, 700)); if (ex) { __bh.spawnItem(G, 'bomb'); __bh.spawnItem(G, 'big'); __bh.startEvent(G, ['rain', 'dark', 'wind', 'moon'][i % 4]); }
    window.__ft.length = 0; await new Promise(r => setTimeout(r, ms)); const f = window.__ft.slice().sort((a, b) => a - b), at = q => f[Math.floor((f.length - 1) * q)] || 0;
    return { id: G.L.id, n: f.length, mid: at(0.5), hi: at(0.9) };
  }, [i, ex, ms]);
  const ps = await Promise.all([open(), open(), open()]), all = await ps[0].evaluate(() => __bh.LV.LEVELS.map(L => L.id)), t0 = Date.now();
  const old = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 33, 39], q1 = old.slice(), q2 = all.map((_, i) => i).filter(i => !ids.length || ids.includes(all[i]));
  await Promise.all(ps.map(async p => { for (let i; (i = q1.shift()) != null;) base.push(await one(p, i, false, 700)); }));
  await Promise.all(ps.map(async p => { for (let i; (i = q2.shift()) != null;) rows.push(Object.assign(await one(p, i, true, 700), { i })); }));
  const med = l => l.sort((a, b) => a - b)[l.length >> 1], m0 = med(base.map(r => r.mid)), h0 = med(base.map(r => r.hi));
  console.log(`old courts, no switches: ${m0.toFixed(1)} ms a frame (9 of 10 under ${h0.toFixed(1)}); all courts, all switches: ${med(rows.map(r => r.mid)).toFixed(1)} ms (9 of 10 under ${med(rows.map(r => r.hi)).toFixed(1)}); frames drawn in 0.7 s: ${med(base.map(r => r.n))} and ${med(rows.map(r => r.n))}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  rows.sort((a, b) => b.mid - a.mid).slice(0, 14).forEach(r => console.log(String(r.i).padStart(3), r.id.padEnd(12), r.mid.toFixed(1).padStart(6), 'ms, 9 of 10 under', r.hi.toFixed(1), '(' + (r.mid / m0).toFixed(1) + '× the old courts,', r.n + ' frames)'));
  await b.close();
})();
