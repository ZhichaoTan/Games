/* Bots: new DN.Bot(chart, skill 0..5, seed) plays the chart through a referee of its own, with the mistakes a person makes: a spread in time, a good or a bad spell, slips where the keys come fast.
   update(t) as with DN.Judge; the same `state`, `onEvent` and `result()`. Skill may be a fraction (2.5). */
(function () {
  'use strict';
  const DN = globalThis.DN;
  /* skill:        0     1     2     3     4     5     measured against casual people with dev/balance/free.js: 0 loses to nearly everybody, 2 is a friend who plays now and then, 5 can be beaten on a very good day */
  const SPREAD = [.098, .082, .067, .054, .043, .029],   // seconds, one standard deviation
    MISS = [.13, .084, .052, .031, .017, .0035],           // chance to miss an easy note
    SLIP = [.075, .05, .034, .023, .014, .004],          // chance to type a wrong arrow
    CAN = { classic: [1.9, 2.4, 2.9, 3.5, 4.3, 6.2], notes: [1.9, 2.6, 3.4, 4.4, 5.6, 8.6] };   // keys a second that still go well
  const val = (a, s) => { const i = Math.min(4, Math.floor(s)); return a[i] + (a[i + 1] - a[i]) * (s - i); };
  DN.Bot = class {
    constructor(chart, skill, seed) {
      this.chart = chart; this.skill = skill = DN.clamp(+skill || 0, 0, 5); const J = this.judge = new DN.Judge(chart, { onEvent: e => { if (this.onEvent) this.onEvent(e); } }); this.onEvent = null; this.state = J.state; this.p = 0;
      const r = DN.rng('bot|' + seed + '|' + skill + '|' + chart.song.id + chart.mode + chart.lv), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.28318 * r()), A = this.plan = [], add = (t, f, a, b) => A.push({ t, f, a, b });
      const sd = val(SPREAD, skill), pm = val(MISS, skill), ps = val(SLIP, skill), can = val(CAN[chart.mode === 'classic' ? 'classic' : 'notes'], skill); let form = gauss() * .4;
      const spell = bad => { form = form * .86 + gauss() * .3 + (bad ? .35 : 0); return Math.exp(DN.clamp(form, -1, 1.3) * .5); };   // a good or bad spell lasts for some notes
      const bias = gauss() * sd * .25;
      if (chart.mode === 'classic') for (const o of chart.rounds) {
        const f = spell(false), T = o.at - o.show, pace = o.n / T, load = pace / can, step = Math.min((T - .3) * (.66 + .1 * Math.min(1, load)) / o.n, 1 / can) * (.9 + .2 * r()); let t = o.show + .14 + .16 * r() * f, pos = 0, slip = Math.min(.13, ps * f * (1 + Math.max(0, load - .75) * 1.1));
        while (pos < o.n && t < o.at + .1) { const need = o.rev[pos] ? 3 - o.keys[pos] : o.keys[pos], red = o.rev[pos] ? 1.8 : 1; if (r() < slip * red) { add(t, 'k', (need + 1 + r.int(3)) % 4); if (chart.lv > 0) pos = 0; t += step * 1.2 + .06; slip *= .6; } else { add(t, 'k', need); pos++; t += step * (.85 + .3 * r()) * (o.rev[pos] ? 1.12 : 1); } }
        const d = bias + gauss() * sd * f; if (r() > pm * .35 * f) add(Math.max(t + .01, o.at + DN.clamp(d, -.17, .17)), 'k', 'ok'); if (pos < o.n) spell(true);
      } else if (chart.mode === 'star') {                       // real fingers: down, along the bends, swipes to the side
        const N = chart.notes; let back = 0;
        for (let i = 0; i < N.length; i++) {
          const n = N[i]; while (n.at - N[back].at > 1.2) back++; const load = ((i - back + 1) / 1.2 + (n.way || n.dir ? .5 : 0)) / can, f = spell(false) * (1 + Math.min(1, Math.max(0, load - .75)) * .45), p = Math.min(.5, pm * f * (1 + Math.min(1.6, Math.max(0, load - .75)) * 1.5));
          if (r() < p) { spell(true); continue; } const t = n.at + DN.clamp(bias + gauss() * sd * f, -.168, .168), end = n.end || n.at; add(t, 's', n, n.lane); let low = t;
          if (n.dir && r() > p * 1.5) add(t + .05 + r() * .06, 'v', n, n.lane + n.dir); if (n.way) for (let k = 1; k < n.way.length; k++) { low = Math.max(low + .02, n.way[k].at + (r() < p * 1.6 ? .34 : DN.clamp(gauss() * sd * f * 1.5, -.1, .27))); add(low, 'v', n, n.way[k].lane); }
          const early = n.end && r() < .08 + pm * 2.2 ? r() * (end - n.at) * (.3 + pm * 3) : 0; add(Math.max(low + .12, early ? end - early : end + (n.end ? .04 : .07) + r() * .05), 'u', n);
        }
      } else {
        const N = chart.notes, bub = chart.mode === 'bubble', wide = DN.windows(chart.mode, chart.lv)[0] / DN.WINDOWS[chart.lv][0]; let back = 0;   // kinder windows do not make the computer better
        for (let i = 0; i < N.length; i++) {
          const n = N[i]; while (n.at - N[back].at > 1.2) back++; const pace = (i - back + 1) / 1.2 + (bub ? .6 : 0), load = pace / can, f = spell(false) * (1 + Math.min(1, Math.max(0, load - .75)) * .45), p = Math.min(.5, pm * f * (1 + Math.min(1.6, Math.max(0, load - .75)) * 1.5));
          if (r() < p) { spell(true); continue; } const d = DN.clamp((bias + gauss() * sd * f) * wide, -.2, .2);
          add(n.at + d, bub ? 'd' : 'k', bub ? n : n.lane, 1);
          if (n.end) { const early = r() < .08 + pm * 2.2 ? r() * (n.end - n.at) * (.3 + pm * 3) : 0, e = Math.max(n.at + d + .05, early ? n.end - early : n.end + .04 + r() * .05); add(e, bub ? 'u' : 'r', bub ? n : n.lane); } else if (bub) add(n.at + d + .07, 'u', n);
        }
      }
      A.sort((x, y) => x.t - y.t);
    }
    update(t) {
      const A = this.plan, J = this.judge;
      while (this.p < A.length && A[this.p].t <= t) { const a = A[this.p++]; if (a.f === 'k') J.press(a.a, a.t); else if (a.f === 'r') J.release(a.a, a.t); else if (a.f === 's') J.down(a.a.i, a.b, 0, a.t); else if (a.f === 'v') J.move(a.a.i, a.b, 0, a.t); else if (a.f === 'd') { J.down(a.a.i, a.a.x, a.a.y, a.t); const g = J.fing[J.fing.length - 1]; if (g) g.auto = a.a.i; } else J.up(a.a.i, a.t); }
      J.update(t);
    }
    result() { return this.judge.result(); }
  };
  /* the whole song at once -> the result (for tables and tests) */
  DN.Bot.run = (chart, skill, seed) => { const b = new DN.Bot(chart, skill, seed), L = chart.rounds || chart.notes, z = L[L.length - 1]; b.update((z.end || z.at) + 2); return b.result(); };
})();
