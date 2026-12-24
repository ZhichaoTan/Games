/* Small tasks (three at a time) and the race of the day. */
(function () {
  'use strict';
  const St = TT.Store, R = Math.random;
  const Tk = TT.Tasks = {
    /* always three different ones */
    fill() { const L = St.s.tasks, n = St.s.races; while (L.length < 3) { const K = Object.keys(TT.TASKS).filter(k => !L.some(t => t.k === k) && k !== Tk.was && (n > 6 || !['out', 'crown', 'fast', 'hoop', 'far', 'mix', 'coin', 'gold', 'ride', 'team', 'boss', 'fgiant'].includes(k))), k = K[Math.floor(R() * K.length)], q = TT.TASKS[k][n > 10 && R() < .5 ? 1 : 0]; L.push({ k, n: 0, to: q[0], r: q[1] }); } return L; },
    /* something happened that may count; v = how much, or a name for tasks that count different things */
    add(k, v) { if (TT.Album) TT.Album.count(k, v); const t = St.s.tasks.find(q => q.k === k); if (!t || t.n >= t.to) return; if (typeof v === 'string') { t.set = t.set || []; if (t.set.includes(v)) return; t.set.push(v); t.n++; } else t.n = Math.min(t.to, t.n + (v === undefined ? 1 : v)); if (t.n >= t.to) (Tk.fresh = Tk.fresh || []).push(t); St.save(); },
    /* pays for what is done and puts new ones in place. Gives what was done */
    pay() { const D = St.s.tasks.filter(t => t.n >= t.to); for (const t of D) St.s.snacks += t.r; if (D.length) { St.s.tasks = St.s.tasks.filter(t => t.n < t.to); Tk.was = D[0].k; St.s.tasksDone = (St.s.tasksDone || 0) + D.length; Tk.fill(); St.save(); } return D; },
  };
  /* ---- the race of the day: the same for everybody, made from the date */
  const day = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const D = TT.Daily = {
    PAY: 120, day: () => day(new Date()),
    get(d) { d = d || D.day(); const r = TT.rng(+d.replace(/-/g, '') % 1e6 + 5); for (let i = 0; i < 4; i++) r(); const L = TT.TRACKS.filter(t => TT.hasWorld(t.world)), t = L[Math.floor(r() * L.length)], rule = ['', '', 'out', 'crown', 'snack', 'team', 'potato'][Math.floor(r() * 7)], S = ['party', 'power', 'moon', 'giant', 'slick', 'mirror', 'fog'], sw = {}; sw[S[Math.floor(r() * S.length)]] = 1; if (r() < .4) sw[S[Math.floor(r() * S.length)]] = 1; return { mode: 'race', id: t.id, rule, sw, speed: [1, 1, 2, 2, 3][Math.floor(r() * 5)], level: 2, seed: +d.replace(/-/g, '') % 1e6, daily: d }; },
    done: () => St.s.day.d === D.day() && !!St.s.day.done,
    /* days in a row, as far as they still count */
    streak() { const q = St.s.day; if (!q.d) return 0; const y = new Date(); y.setDate(y.getDate() - 1); return q.d === D.day() || q.d === day(y) ? q.n : 0; },
    /* finished in the top three: gives the snacks, once a day */
    win(d) { if (d !== D.day() || D.done()) return 0; const n = D.streak() + 1, pay = D.PAY + Math.min(5, n - 1) * 20; St.s.day = { d, done: 1, n }; St.s.snacks += pay; St.save(); return pay; },
  };
})();
