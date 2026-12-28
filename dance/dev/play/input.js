/* Real fingers and keys at the exact times of the notes: node dance/dev/play/input.js [seconds] [real]   (ONLY=fall-touch: only those; real: with the real sound and its clock)
   Every event goes through the browser (CDP touch events with several fingers, key events). While it runs, the page is kept busy for 25 ms in every picture ("jam") to see that late handling does not make late judgements.
   Prints for each way of playing: judgements, the time between the finger and what the referee was told, and faults in the rules for touch. */
const { chromium } = require('playwright'); const SEC = +process.argv[2] || 24, REAL = process.argv[3] === 'real' ? '&real=1&song=mart' : '';
const wait = ms => new Promise(r => setTimeout(r, Math.max(0, ms))), now = () => performance.timeOrigin + performance.now();
const at = async t => { const d = t - now(); if (d > 3) await wait(d - 2.5); while (now() < t); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
  for (const [mode, how, w, h, lv, jam] of ([['classic', 'touch', 390, 664, 1, 0], ['classic', 'keys', 1440, 900, 2, 0], ['fall', 'touch', 390, 664, 2, 0], ['fall', 'touch', 844, 340, 1, 25], ['fall', 'keys', 1440, 900, 2, 25], ['bubble', 'touch', 390, 664, 1, 0], ['bubble', 'touch', 844, 340, 1, 25], ['bubble', 'mouse', 1440, 900, 1, 0]]).filter(x => !process.env.ONLY || (x[0] + '-' + x[1]).startsWith(process.env.ONLY))) {
    const touch = how === 'touch', c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), p = await c.newPage(), cdp = await c.newCDPSession(p); p.on('pageerror', e => { bad++; console.log('ERR', e.stack.slice(0, 400)); });
    await p.goto(`http://localhost:8080/dance/dev/play/?mode=${mode}&lv=${lv}&touch=${touch ? 1 : 0}${REAL}`); await p.waitForFunction('window.G'); if (REAL) await wait(1200);
    const plan = await p.evaluate(({ jam, SEC }) => {
      window.ERRS = []; const I = G.inp, tm = I.time.bind(I); I.time = e => { const v = tm(e), real = DN.Audio.time() - (performance.now() - e.timeStamp) / 1000; ERRS.push([v - real, performance.now() - e.timeStamp]); return v; };
      window.SENT = []; window.DEL = []; DN.on('playev', e => { if (e.type !== 'judge' || e.i >= LAST) return; CNT[e.j]++; if (!e.long) DEL.push(e.delta * 1000 + (ZERO() - Z0)); }); window.CNT = { perfect: 0, great: 0, good: 0, bad: 0, miss: 0 }; window.ZERO = () => performance.timeOrigin + performance.now() - DN.Audio.time() * 1000; const J = G.judge; for (const n of ['press', 'down']) { const f = J[n].bind(J); J[n] = (...a) => { SENT.push(a[a.length - 1]); return f(...a); }; }
      if (jam) { const f = G.frame.bind(G); G.frame = d => { const e = performance.now() + jam; while (performance.now() < e); f(d); }; }
      const t0 = window.Z0 = ZERO(), L = G.L, E = [], ms = t => t0 + t * 1000;
      if (G.mode === 'classic') for (const r of G.chart.rounds) { if (r.at > SEC) break; for (let i = 0; i < r.n; i++) { const k = DN.Chart.need(r, i), t = r.show + .12 + (r.at - .3 - r.show - .12) * i / r.n, q = L.pad; E.push({ t: ms(t), k, x: q ? q.x + [-1, 0, 0, 1][k] * q.s * .3 : 0, y: q ? q.y + [0, 1, -1, 0][k] * q.s * .3 : 0, d: 45 }); } E.push({ t: ms(r.at), k: 'ok', x: L.ok ? L.ok.x : 0, y: L.ok ? L.ok.y : 0, d: 60, note: 1 }); }
      else for (const n of G.chart.notes) { if (n.at > SEC) break; if (G.mode === 'fall') E.push({ t: ms(n.at), k: n.lane, x: L.cx + (n.lane - 1.5) * L.lw, y: L.line + 20, d: n.end ? (n.end - n.at) * 1000 + 20 : 50, note: 1 }); else { const F = L.field, path = n.path ? Array.from({ length: 1 + Math.ceil((n.end - n.at) / .03) }, (_, i) => { const t = Math.min(n.end, n.at + i * .03), a = DN.Chart.at(n, t); return [ms(t), F.x + a[0] * F.w, F.y + a[1] * F.h]; }) : null; E.push({ t: ms(n.at), x: F.x + n.x * F.w, y: F.y + n.y * F.h, d: n.end ? (n.end - n.at) * 1000 + 20 : 50, path, note: 1 }); } }
      window.LAST = (G.chart.rounds || G.chart.notes).filter(n => n.at <= SEC).length; return E;
    }, { jam, SEC });
    /* one list of actions in time order */
    const acts = []; plan.forEach((e, i) => { acts.push([e.t, 'd', e, i]); if (e.path) for (const q of e.path.slice(1)) acts.push([q[0], 'm', { x: q[1], y: q[2] }, i]); acts.push([e.t + e.d, 'u', e, i]); }); acts.sort((a, b) => a[0] - b[0]);
    const KEYS = { classic: ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'], fall: ['d', 'f', 'j', 'k'] }, down = new Map(), ids = []; const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...down.values()] }), jobs = [];
    for (const [t, a, e, i] of acts) { await at(t); if (how === 'keys') { const k = e.k === 'ok' ? 'Space' : KEYS[mode][e.k]; jobs.push(a === 'd' ? p.keyboard.down(k) : p.keyboard.up(k)); }
      else if (how === 'mouse') { if (a === 'd') { jobs.push(p.mouse.move(e.x, e.y)); jobs.push(p.mouse.down()); } else if (a === 'm') jobs.push(p.mouse.move(e.x, e.y)); else jobs.push(p.mouse.up()); }
      else if (a === 'd') { let id = 0; while (ids.includes(id)) id++; ids.push(id); down.set(i, { x: e.x, y: e.y, id }); jobs.push(send('touchStart')); } else if (a === 'm') { const q = down.get(i); q.x = e.x; q.y = e.y; jobs.push(send('touchMove')); } else { const q = down.get(i); ids.splice(ids.indexOf(q.id), 1); down.delete(i); jobs.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [q] })); } /* touchEnd names the finger that lifts */ }
    await Promise.all(jobs); await wait(300);
    const r = await p.evaluate(() => { const D = DEL.map(Math.abs).sort((a, b) => a - b), s = G.judge.state, e = ERRS.map(x => Math.abs(x[0]) * 1000), l = ERRS.map(x => x[1]).sort((a, b) => a - b); return { drift: ZERO() - Z0, c: CNT, wrong: s.wrong, best: s.best, n: e.length, err: Math.max(...e), lag: l[l.length >> 1], lagMax: l[l.length - 1], dm: D[D.length >> 1], dx: D[D.length - 1] }; });
    const got = Object.values(r.c).reduce((a, b) => a + b, 0), ok = r.c.perfect === got; if (!ok) bad++;
    console.log(`${mode} ${how} ${w}x${h} lv${lv}${jam ? ' jam' + jam : ''}: ${JSON.stringify(r.c)}, wrong keys ${r.wrong}; handler came ${r.lag.toFixed(1)} ms after the finger (worst ${r.lagMax.toFixed(1)}), judged off the note by ${r.dm.toFixed(1)} ms (worst ${r.dx.toFixed(1)}), song clock against the computer's ${r.drift.toFixed(1)}${ok ? '' : '  <-- LOOK'}`); await c.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
