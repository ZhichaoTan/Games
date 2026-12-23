/* The other runners' heads: look ahead, pick a lane, jump, dash, use items. level 0 easy, 1 usual, 2 strong, 3 very strong, 4 hardly ever wrong.
   `human` makes one that reacts late and tilts clumsily: a stand-in for a person in tests. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp } = TT, abs = Math.abs;
  const LV = [{ see: 13, every: .34, slip: .16, k: .55, jump: .80, pace: .905, greed: .5, dash: .3 }, { see: 17, every: .24, slip: .07, k: .75, jump: .93, pace: .935, greed: .75, dash: .5 }, { see: 21, every: .16, slip: .02, k: 1, jump: .985, pace: .966, greed: .9, dash: .75 }, { see: 23, every: .13, slip: .008, k: 1, jump: .993, pace: .992, greed: 1, dash: .95 }, { see: 25, every: .10, slip: .002, k: 1, jump: .998, pace: 1.016, greed: 1.1, dash: 1.2 }];
  class Bot {
    constructor(level, seed, o) { this.L = Object.assign({}, LV[level], o || {}); this.level = level; this.r = TT.rng(seed || 1); this.t = 0; this.tx = 0; this.pace = this.L.pace; this.mood = this.r.r(-.012, .012); this.jt = 0; this.it = 0; this.lag = []; this.bias = this.r.r(-.8, .8); this.fool = [.9, .7, .45, .25, .1][level] > this.r() ? 1 : 0; }
    /* how bad is it to be at x over the next stretch */
    cost(R, r, x, from) {
      const T = R.T, v = Math.max(r.v, 9), see = this.L.see; let c = abs(x - r.x) * .10 + abs(x) * .05 + abs(x - this.bias) * .03; const hw = T.val(T.hw, r.s + 6); if (abs(x) > hw - .5) c += (abs(x) - hw + .5) * 6 + 1; const k = T.val(T.kap, r.s + 12); c -= clamp(k * x, -.1, .1) * 5; const B = T.BIN, b0 = Math.floor((r.s - T.s0) / B), b1 = Math.floor((r.s + see - T.s0) / B); let low = 0;
      for (let b = b0; b <= b1; b++) for (const o of T.bins[b] || []) {
        const d0 = o.s - r.s; if (d0 < -1 && !o.mv) continue; if (o._b === this.q) continue; o._b = this.q; if (R.gone.size && R.isGone(o)) continue; const K = TT.KINDS[o.kind], cl = K.cls; let s = o.s, X = o.x; if (o.mv) { const eta = Math.max(0, (o.mv.k === 's' ? (o.cs === undefined ? d0 : o.cs - r.s) / (v + 2 * o.mv.a / o.mv.T) : d0 / v)); T.at(o, R.t + eta); if (o.on === 0) continue; s = o.cs; X = o.cx; if (o.mv.k === 's') s = r.s + eta * v; } const d = s - r.s; if (d < -.8 || d > see) continue; const reach = d < 3.5 ? lerp(r.x, x, clamp(d / 3.5, 0, 1)) : x, gap = abs(X - reach) - o.hw - .30, near = 1 / (1 + d * .09);
        if (cl === 'hard') { if (K.low) { low = 1; if (gap < 0) c += .6 * near; } else if (gap < .32) c += (gap < 0 ? 9 : 3.2) * near; } else if (cl === 'soft') { if (gap < .1) c += 3 * near; } else if (cl === 'light') { if (gap < 0) c += .9 * near; } else if (cl === 'area') { const a = K.area; if (gap < 0) c += (a === 'boost' ? -3.2 * this.L.greed : a === 'belt' || a === 'wind' ? 0 : a === 'mud' ? (r.P === 'mud' ? -2 : 2.6) : a === 'ice' ? (r.P === 'calm' ? 0 : r.P === 'skate' ? -1.5 : 1) : r.P === 'swim' ? -1.8 : r.P === 'calm' ? -.5 : 1.5) * near; } else if (cl === 'pick') { if (gap < .25) c -= (o.kind === 'box' ? (r.item ? .1 : 1.5) : o.kind === 'big' ? 1.6 : .42) * this.L.greed * near; } else if (cl === 'ramp' || cl === 'ring') { if (gap < -.2) c -= .8 * near; } else if (cl === 'fling') { if (gap < -.3) c -= (o.kind === 'cannon' ? 5 : 1.6) * near; else if (gap < .1) c += .6 * near; } else if (cl === 'spin') { if (abs(x - o.x) < .95) c += 7 * near; else if (abs(x - o.x) > 3.5) c -= .8 * near; }
      }
      for (const q of R.shots) if (q.k === 'stray') { const d = q.s - r.s; if (d > 0 && d < see * 1.7 && abs(q.x - x) < 1.3) c += 7 / (1 + d * .06); } else if (q.k === 'soap' || (q.k === 'honey' && !q['h' + r.id])) { const d = q.s - r.s; if (d > 0 && d < see * .7 && abs(q.x - x) < (q.k === 'soap' ? 1.1 : 2.5)) c += 4 / (1 + d * .1); }
      for (const q of R.shots) if (q.by !== r.id && (q.k === 'fake' || q.k === 'brick' || q.k === 'puddle' || q.k === 'icepatch') && !(q.k === 'fake' && this.fool > .5)) { const d = q.s - r.s; if (d > 0 && d < see * .7 && abs(q.x - x) < (q.k === 'puddle' ? 1.5 : 1.15)) c += (q.k === 'puddle' || q.k === 'icepatch' ? 1.2 : 4.5) / (1 + d * .1); } else if (q.k === 'pad') { const d = q.s - r.s; if (d > 1 && d < see && abs(q.x - x) < 1) c -= 2 / (1 + d * .1); }
      if (R.crown) { const q = R.crown.by < 0 ? R.crown : R.R[R.crown.by], d = q.s - r.s; if (q !== r && d > -1 && d < 16) c += Math.min(4, abs(q.x - x)) * .9; }
      for (const q of R.R) if (q !== r) { const d = q.s - r.s; if (q.sk > 0 && (q.K === 'spikes' || q.K === 'rollup') && abs(d) < 5 && abs(q.x - x) < 1.2) c += 2.4; if (d > .3 && d < 4 && abs(q.x - x) < .7) c += q.v < r.v - 1 ? 1 : -.12 * this.L.greed; if (q.big > 0 && abs(d) < 5 && abs(q.x - x) < 1.6) c += 2; } return c;
    }
    think(R, r, dt) {
      const L = this.L, T = R.T, I = r.inp; this.t -= dt; this.jt -= dt; if (r.finish) { I.steer = 0; return; }
      if (this.t <= 0) {
        this.t = L.every * this.r.r(.75, 1.3); const hw = T.val(T.hw, r.s + 6) - .55, N = 11; let best = 1e9, bx = r.x; for (let i = 0; i < N; i++) { const x = lerp(-hw, hw, i / (N - 1)); this.q = Bot.q = (Bot.q || 0) + 1; let c = this.cost(R, r, x); if (c < best) { best = c; bx = x; } } this.q = Bot.q = Bot.q + 1; const here = this.cost(R, r, clamp(this.tx, -hw, hw)); if (here < best + .35) bx = clamp(this.tx, -hw, hw); if (this.r() < L.slip) bx = clamp(bx + this.r.r(-2.4, 2.4), -hw, hw); this.tx = bx; this.items(R, r);
      }
      const kap = T.val(T.kap, r.s + 2), drift = kap * r.v * r.v * .30, want = clamp((this.tx - r.x) * 3.2, -6.2, 6.2) + drift; let st = clamp(want / (Math.max(r.v, 5) * .53), -1, 1); I.steer = st;
      /* jump over low things and streams */
      if (!r.air && this.jt <= 0 && r.tum <= 0) { const look = .22 * r.v + .5; for (const o of T.near(r.s + look)) { const K = TT.KINDS[o.kind]; if (!(K.low || o.kind === 'gap' || K.cls === 'spin')) continue; const d = o.s - o.hl - r.s; if (d > .2 && d < look && abs(o.x - r.x - r.vx * .15) < o.hw + .4 && !R.isGone(o)) { this.jt = .5; if (this.r() < L.jump) I.jump = 1; break; } } }
      else if (r.air && r.ramp && !r.trick && r.vy < 5 && this.r() < dt * [1, 2.4, 6, 8, 9][this.level]) I.jump = 1; else if (r.air && r.sk > 0 && r.K === 'leaps' && r.y < 1.1 && r.vy < 0 && !(r.lj > R.t - .4) && this.r() < dt * 9) I.jump = 1;
      /* dash when there is strength and a clear way, or to break through */
      if (r.energy >= 1 && !(r.dashT > 0) && r.tum <= 0 && !r.air && this.r() < dt * L.dash * (r.bees > 0 ? 2.4 : r.energy > 2.2 ? 1.6 : .45)) { const k = abs(T.val(T.kap, r.s + 10)); if (k < .03 && r.on !== 'mud') I.dash = 1; }
      /* keeps the field together a little */
      const me = R.lead || null; let p = L.pace + this.mood; if (me && me !== r) { const d = r.s - me.s; p *= d > 0 ? 1 - Math.min(.09, Math.max(0, d - 6) * .0035) : 1 + Math.min([.05, .06, .05, .05, .04][this.level], Math.max(0, -d - 8) * .0025); } this.pace = p; if (r.pow >= 1 && R.skills && (this.kt = (this.kt === undefined ? this.r.r(.3, [6, 4, 2.4, 1.4, .8][this.level]) : this.kt) - dt) <= 0) { if (this.skillNow(R, r)) { I.skill = 1; this.kt = undefined; } else this.kt = .35; } if (R.rule === 'snack') this.L.greed = [1.0, 1.5, 2.0, 2.5, 3][this.level];
    }
    /* is this a good moment for the skill */
    skillNow(R, r) {
      if (r.tum > 0 || r.splash > 0) return false; const k = r.K, near = (a, b) => R.R.some(q => q !== r && !q.finish && q.s - r.s > a && q.s - r.s < b), kap = abs(R.T.val(R.T.kap, r.s + 12));
      if (k === 'boo' || k === 'roar') return near(1, 20); if (k === 'steal') return !r.item && near(-6, 50); if (k === 'steam') return near(-15, 15) || r.energy < 1; if (k === 'wallow' || k === 'icepath') return r.place < R.R.length && near(-25, 0); if (k === 'gale' || k === 'surf' || k === 'lane') return kap < .03 && !r.air; if (k === 'spikes' || k === 'fleece') return near(-5, 7); if (k === 'chomp') return this.wall(R, r) || r.pow === 1 && this.r() < .3; if (k === 'moon' || k === 'rollup' || k === 'glide') return this.wall(R, r) || near(0, 30); return true;
    }
    /* is there something hard close in front? */
    wall(R, r) { for (let s = r.s + 5; s < r.s + 13; s += 2) for (const o of R.T.near(s)) if (TT.KINDS[o.kind].cls === 'hard' && abs(o.x - r.x) < o.hw + .8 && !R.isGone(o)) return true; return false; }
    items(R, r) {
      const k = r.item; if (!k || r.spinT > 0) return; const held = R.t - (r.itemAt || 0); if (held < [2.2, 1.2, .7, .5, .35][this.level]) return; let go = false, ahead = null, behind = null; for (const q of R.R) if (q !== r && !q.finish) { const d = q.s - r.s; if (d > 0 && (!ahead || d < ahead)) ahead = d; if (d < 0 && (!behind || -d < behind)) behind = -d; }
      if (k === 'chili') go = r.tum <= 0 && abs(R.T.val(R.T.kap, r.s + 12)) < .035; else if (k === 'bubble') go = held > 1.5; else if (k === 'mudball') go = ahead !== null && ahead > 2 && ahead < 30; else if (k === 'soap') go = behind !== null && behind < 11; else if (k === 'pumpkin') go = ahead !== null && ahead < 24; else if (k === 'grow') go = true; else if (k === 'nap') go = r.place > 1; else if (k === 'chicks') go = true;
      else if (k === 'spring') go = held > 3 || this.wall(R, r); else if (k === 'ghost') go = held > 3.5 || this.wall(R, r); else if (k === 'lasso') go = ahead !== null && ahead > 4 && ahead < 38; else if (k === 'hat') go = ahead !== null && ahead > 5 && ahead < 43; else if (k === 'bees') go = r.place > 1; else if (k === 'drum') go = (ahead !== null && ahead < 7) || (behind !== null && behind < 5) || this.wall(R, r); else if (k === 'milk') go = r.energy < 1.3; else if (k === 'honey' || k === 'fake' || k === 'blocks') go = behind !== null && behind < 14 && behind > 2; else if (k === 'magnet') go = held > 1; else if (k === 'rocket') go = true; else if (k === 'mirror') go = held > 1.2 || r.place === 1; else if (k === 'cloud') go = true; else if (k === 'peas') go = ahead !== null && ahead < 22; else if (k === 'frisbee') go = ahead !== null && ahead < 26;
      if (!go && held > 14) go = true; if (go && this.r() < .5) r.inp.item = 1;
    }
  }
  TT.Bot = Bot;
  /* a person: sees less far, answers late, tilts with a wobble, sometimes misses a jump */
  class Human extends Bot {
    constructor(skill, seed) { const k = clamp(skill, 0, 1); super(1, seed, { see: lerp(9, 17, k), every: lerp(.42, .2, k), slip: lerp(.14, .03, k), jump: lerp(.72, .96, k), greed: lerp(.7, 1, k), pace: 1, dash: lerp(.25, .8, k) }); this.skill = k; this.delay = lerp(.26, .13, k); this.wob = lerp(.26, .10, k); this.w = 0; this.start = this.r() < lerp(.1, .6, k) ? 1 : 0; }
    think(R, r, dt) { super.think(R, r, dt); this.pace = 1; this.w = TT.damp(this.w, this.r.r(-1, 1) * this.wob * 3, 3, dt); this.lag.push([R.t, r.inp.steer]); while (this.lag.length > 1 && this.lag[1][0] < R.t - this.delay) this.lag.shift(); this.sm = TT.damp(this.sm || 0, this.lag[0][1] + this.w, 11, dt); r.inp.steer = clamp(this.sm, -1, 1); }
  }
  TT.Human = Human;
})(typeof window !== 'undefined' ? window : globalThis);
