/* a made-up player for the tests: play(chart, { noise: seconds, seed, opts, step }) -> { result, events, judge } */
module.exports = DN => ({ play(c, o) {
  o = o || {}; const ev = [], J = new DN.Judge(c, Object.assign({ onEvent: e => ev.push(e) }, o.opts)), r = DN.rng(o.seed || 1), a = [], z = () => (o.noise || 0) * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.28318 * r()), add = (t, f) => a.push([t, f]), step = o.step || 1 / 60;
  if (c.rounds) for (const q of c.rounds) { q.keys.forEach((k, i) => add(q.show + .02 + (q.at - q.show - .3) * i / q.n, t => J.press(DN.Chart.need(q, i), t))); add(q.at + z(), t => J.press('ok', t)); }
  else for (const n of c.notes) { const e = z();
    if (c.mode === 'star') { add(n.at + e, t => J.down(n.i, n.lane, 0, t)); if (n.dir) add(n.at + e + .06, t => J.move(n.i, n.lane + n.dir, 0, t)); for (const w of (n.way || []).slice(1)) add(w.at + z(), t => J.move(n.i, w.lane, 0, t)); add((n.end || n.at) + .08 + Math.max(0, e), t => J.up(n.i, t)); }
    else if (c.mode === 'fall') { add(n.at + e, t => J.press(n.lane, t)); add(n.end ? n.end + z() : n.at + e + .05, t => J.release(n.lane, t)); }
    else { add(n.at + e, t => J.down(n.i, n.x, n.y, t)); if (n.end) for (let t = n.at + .02; t < n.end; t += .016) add(t + (e > 0 ? e : 0), u => { const p = DN.Chart.at(n, u); J.move(n.i, p[0], p[1], u); }); add((n.end || n.at) + .06 + Math.max(0, e), t => J.up(n.i, t)); } }
  a.sort((x, y) => x[0] - y[0]); const last = c.rounds ? c.rounds[c.rounds.length - 1].at : Math.max(...c.notes.map(n => n.end || n.at)); let i = 0;
  for (let t = -2; t < last + 1; t += step) { for (; i < a.length && a[i][0] <= t; i++) a[i][1](a[i][0]); J.update(t); }
  return { result: J.result(), events: ev, judge: J };
} });
