/* The straight track, fifth part: the start. The same rule as on the 3D tracks (TT.START in 20-race.js): a tap in the instant when "go" comes gives a flying start, one much too early costs a moment. With friends one can also start some seconds after the others (late). No drawing here. */
(function (g) {
  'use strict';
  const TT = g.TT, F = TT.FLAT, P0 = TT.Flat.prototype, START = TT.START, max = Math.max, min = Math.min;
  /* how long the flying start lasts, and how much faster one is at once: like a shot, then it wears off. It is worth about three quarters of a second, as on the 3D tracks */
  const RUSH = F.RUSH = 1.5, KICK = 2.3;
  const b0 = P0.begin; P0.begin = function (o) { b0.call(this, o); this.hold = o.net && o.late > 0 ? min(5, o.late) : 0; this.off = this.off2 = 0; if (this.hold) this.v = 0; };
  /* somebody taps for the start, t = seconds from the own "go". Only the first tap counts. Gives what it was: early, soon, hit, late or nothing */
  P0.ready = function (t) { const w = this.tap === undefined ? START.at(t) : ''; if (!w) return ''; this.tap = t; this.tw = w; if (w === 'late') this.e('missed', { late: 1 }); else if (w !== 'hit') this.e(w === 'early' ? 'early' : 'ready', { x: this.p.x }); else if (this.off) this.shoot(); return w; };
  P0.launch = function () { this.off = 1; this.v = this.base; if (this.tw === 'early') { this.slow = max(this.slow, .7); this.v *= .55; } else if (this.tw === 'hit') this.shoot(); else if (this.tw === 'soon') this.e('missed', { late: 0 }); };
  P0.shoot = function () { this.boost = max(this.boost, RUSH); this.v = max(this.v, this.base * KICK); this.e('start', { x: this.p.x }); };
  /* the computer runners get it now and then, the better ones more often. They have chances of their own, so that everything else stays as it is */
  P0.launch2 = function () { this.off2 = 1; const r = TT.rng(this.seed * 17 + 11), k = TT.lv(START.BOTS, this.lv); for (const f of this.foes) { const q = r(); if (f.pup || q >= k) continue; f.boost = max(f.boost, RUSH); f.v = this.base * KICK; this.e('rstart', { i: f.i }); } };
  const f0 = P0.fx; P0.fx = function (dt) {
    const I = this.inp; if (this.t < this.hold + .6) this.top = 0; /* the shot does not count as the top speed of a run */ if (!this.off2) this.launch2(); if (!this.off) { if (this.t >= this.hold) this.launch(); else { I.skill = 0; if (I.jump) { I.jump = 0; this.ready(this.t - this.hold); } } }
    f0.call(this, dt); if (!this.off) { this.M.v = 0; this.v = 0; this.p.safe = max(this.p.safe, .3); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
