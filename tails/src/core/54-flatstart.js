/* The straight track, fifth part: the start. A tap just before "go" gives a flying start as on the 3D tracks, one much too early costs a moment; the numbers for it are in TT.START (20-race.js). With friends one can also start some seconds after the others (late). No drawing here. */
(function (g) {
  'use strict';
  const TT = g.TT, F = TT.FLAT, P0 = TT.Flat.prototype, START = TT.START, max = Math.max, min = Math.min;
  /* how long the flying start lasts, and how much faster one is at once */
  const RUSH = F.RUSH = 1.5, KICK = 1.32;
  const b0 = P0.begin; P0.begin = function (o) { b0.call(this, o); this.hold = o.net && o.late > 0 ? min(5, o.late) : 0; this.off = this.off2 = 0; if (this.hold) this.v = 0; };
  /* a tap before the own start. t = seconds until then, less than 0. Only the first one counts */
  P0.ready = function (t) { if (this.off || this.tap !== undefined || t < -2.2) return; this.tap = t; this.e(t < START.EARLY ? 'early' : 'ready', { x: this.p.x }); };
  P0.launch = function () { const t = this.tap; this.off = 1; this.v = this.base; if (t === undefined || t > 0) return; if (t < START.EARLY) { this.slow = max(this.slow, .7); this.v *= .55; } else if (t >= START.GOOD) { this.boost = max(this.boost, RUSH); this.v *= KICK; this.e('start', { x: this.p.x }); } };
  /* the computer runners get it now and then, the better ones more often. They have chances of their own, so that everything else stays as it is */
  P0.launch2 = function () { this.off2 = 1; const r = TT.rng(this.seed * 17 + 11), k = TT.lv(START.BOTS, this.lv); for (const f of this.foes) { const q = r(); if (f.pup || q >= k) continue; f.boost = max(f.boost, RUSH); f.v = this.base * 1.28; this.e('rstart', { i: f.i }); } };
  const f0 = P0.fx; P0.fx = function (dt) {
    const I = this.inp; if (!this.off2) this.launch2(); if (!this.off) { if (this.t >= this.hold) this.launch(); else { I.skill = 0; if (I.jump) { I.jump = 0; this.ready(this.t - this.hold); } } }
    f0.call(this, dt); if (!this.off) { this.M.v = 0; this.v = 0; this.p.safe = max(this.p.safe, .3); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
