/* The straight track, third part: others who run along, steered by the computer. First over the line, a knockout, or the most snacks in a minute. No drawing here. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, F = TT.FLAT, Flat = TT.Flat, P0 = Flat.prototype, SOFT = Flat.SOFT, LOW = Flat.LOW, LONG = Flat.LONG, S = TT.FLATSKILL, abs = Math.abs, max = Math.max, min = Math.min, hyp = Math.hypot, sgn = Math.sign, W = F.W;
  /* the ways to play that exist here too, with the names and the order of the 3D ones */
  TT.FLATMODES = ['', 'out', 'snack', 'boss', 'chase', 'endless'];
  /* metres of a race at each speed (about 50 seconds), seconds between two knockouts, who starts where (you: 0, 0) */
  F.RACE = [360, 420, 500, 600, 700]; F.OUT = 11; const SPOT = [[-2.1, 1.7], [0, 1.7], [2.1, 1.7], [-2.1, 0], [2.1, 0]];
  /* the six levels: how fast the others are against the usual speed of the lane, how many snacks they get in a second */
  const PACE = [.91, .96, 1.01, 1.06, 1.112, 1.168], EAT = [.75, 1, 1.28, 1.55, 1.78, 1.98], at = (L, v) => { const i = clamp(Math.floor(v), 0, L.length - 2); return lerp(L[i], L[i + 1], clamp(v - i, 0, 1)); }, hopper = q => q.k === 'log' || q.k === 'barrel' || q.k === 'pit' && q.hw > 2;
  const b0 = P0.begin, a0 = P0.after, perk = k => TT.ANIMALS[k] ? TT.ANIMALS[k].perk : '', wide = F.WIDE = k => TT.girth(TT.bulk(k)) * (perk(k) === 'small' ? .88 : 1), firm = p => p === 'heavy' || p === 'tough' ? .1 : 0;
  P0.begin = function (o) {
    b0.call(this, o); const lv = this.lv = clamp(o.level === undefined ? 1 : o.level, 0, 5); this.outT = F.OUT + 6; const ease = this.rule === 'out' ? .95 : 1; this.outs = this.fin = 0; this.foes = (o.foes || []).map((q, i) => ({ i, kind: q.kind, coat: q.coat, name: q.name, K: q.skill || '', P: perk(q.kind), bk: TT.bulk(q.kind), size: wide(q.kind), skL: 3, s: SPOT[i % 5][1], x: SPOT[i % 5][0], tx: SPOT[i % 5][0], v: this.base, vx: 0, h: 0, air: 0, hurt: 0, safe: 0, wait: .4 + i * .05, n: 0, out: 0, fin: 0, sk: 0, skT: 0, skK: '', pow: .1 + this.q() * .5, boost: 0, mire: 1, f: ease * at(PACE, lv) * (1 + ([.030, -.012, .012, -.035, 0][i % 5])), slot: [3.4, 6.2, 1.2, 8.6, -1.6][i % 5], eat: at(EAT, lv) * [1.15, .8, 1, .6, .9][i % 5] * F.V0[this.sp] / 5.8 })); this.err = lerp(.95, .12, lv / 5); this.sure = lerp(.74, .97, lv / 5);
  };
  /* on which place you are right now */
  P0.rank = function () { let n = 1; for (const r of this.foes) if (this.rule === 'snack' ? Math.floor(r.n) > this.snacks : !r.out && (r.fin ? !this.fin || r.fin < this.fin : !this.fin && r.s > this.s)) n++; return n; };
  /* how far you are behind the first one: 0 (up to 3 metres) .. 1 (25 metres and more). Then every fruit is worth more */
  P0.behind = function () { if (this.rule !== 'race' && this.rule !== 'out') return 0; let m = this.s; for (const r of this.foes) if (!r.out) m = max(m, r.s); return clamp((min(m, this.goal || 1e9) - this.s - 3) / 22, 0, 1); };
  /* a runner gets out of step */
  P0.trip = function (r, how, x, k) { if (r.safe > 0 || r.out) return false; r.hurt = how === 'hit' ? .8 : 1.15; r.safe = 2; r.v *= .35; r.n = max(0, r.n - 2); if (x !== undefined) r.vx = sgn(r.x - x || 1) * 6; this.e('rhit', { i: r.i, x: r.x, s: r.s, how, k }); return true; };
  /* two of them side by side: how much of the push is mine, 0 .. 1. Big ones push small ones aside. The spikes of the hedgehog cost the other one some speed, but not again and again */
  P0.part = function (r) { return clamp(.5 - .15 * (this.bk - r.bk) - firm(this.P) + firm(r.P), .1, .9); };
  P0.prick = function (r) { if (r.pkT > this.t) return; if (r.P === 'spike' && this.P !== 'spike') this.v *= .87; else if (this.P === 'spike' && r.P !== 'spike') { if (!r.pup) r.v *= .72; } else return; r.pkT = this.t + 2.2; };
  /* the tail of the crocodile: whoever runs close behind it gets it, and it pushes itself off. On two phones each one works out its own side */
  P0.whip = function () {
    const p = this.p, M = this.M; if (this.t < 3 || this.dead || M.fly || M.ghost || p.h > .5) return; for (const r of this.foes) { if (r.out || r.fin || r.h > .5 || r.fly || abs(r.x - p.x) > .75) continue; const d = this.s - r.s, me = d > .6 && d < 2.4 && this.P === 'tail', it = d < -.6 && d > -2.4 && r.P === 'tail', o = me ? this : r; if (!me && !it || o.tlT > this.t) continue; o.tlT = this.t + 5; const n = sgn(r.x - p.x || .1); this.shove(r);
      if (me) { this.boost = max(this.boost, .16); if (!r.pup && !(r.safe > 0) && !(r.sk > 0)) { r.vx += n * 7; r.v *= .78; } } else { if (!r.pup) r.boost = max(r.boost, .3); if (!(p.safe > 0) && !M.smash && !(this.t < this.calm)) { p.vx -= n * 7; this.v *= .89; } } }
  };
  /* what clears the lane also stops those who are in the way. What reaches over the whole lane finds only the runners near by */
  const NEAR = { boo: 9, roar: 12, herd: 4.4 }, c0 = P0.clear; P0.clear = function (a, b, x, w, how) { const m = min(b, NEAR[how] || b); for (const r of this.foes) { const d = r.s - this.s; if (d > max(a, -.5) - .4 && d < m && (w > 8 || abs(r.x - x) < w + .4)) this.trip(r, how); } return c0.call(this, a, b, x, w, how); };
  /* where to: the best of thirteen ways for the next second. BL = the lane of the computer runners when friends run along (53-flatfar.js), otherwise they share yours */
  P0.look = function (r) {
    const B = this.BL || this, H = 1.25, v = max(3, r.v), rt = B.rate, E = W - .5, L = B.L.filter(q => !q.gone && q.k !== 'news' && q.k !== 'toss' && q.k !== 'belt' && q.k !== 'ice' && !hopper(q) && q.s + q.hl > r.s - .4 && q.s - q.hl < r.s + v * H + 1.5); let to = r.x, m = 1e9;
    for (let j = 0; j < 13; j++) {
      const x = -E + j * E / 6; let c = abs(x - r.x) * .30 + abs(x) * .04 + this.q() * this.err; for (const q of L) {
        const vy = q.vy && (q.far || q.s - B.s < 13) ? q.vy * rt : 0, eta = max(0, (q.s - r.s) / (v - vy)); if (eta > H) continue; const w = 1.3 - eta / H; if (q.k === 'snack') { if (abs(q.x - x) < .45) c -= (this.rule === 'snack' ? .24 : .10) * w; continue; } if (q.k === 'pad' || q.k === 'up' || q.k === 'spring') { if (abs(q.x - x) < .6) c -= .35 * w; continue; } if (q.k === 'mud') { if (abs(q.x - x) < q.hw) c += .8 * w; continue; }
        const a = this.away(q, x, q.s, .44, B.c + eta * rt); if (a < 0) c += 5 * w + min(1.5, -a) * 1.4; else if (a < .35) c += (.35 - a) * 2 * w; if (!LONG[q.k] && eta < .5 && !q.round && (q.x - r.x) * (q.x - x) < 0) c += 1.5;
      } for (const o of this.foes) if (o !== r && !o.out && o.s - r.s > -.5 && o.s - r.s < 2.2 && abs(o.x - x) < .8) c += .9; if (this.s - r.s > -.5 && this.s - r.s < 2.2 && abs(this.p.x - x) < .8) c += .7; if (c < m) { m = c; to = x; }
    } r.tx = to;
  };
  /* everybody else, once for every step. Also called while they still run home after you */
  P0.others = function (dt) {
    const p = this.p, B = this.BL || this, run = this.rule === 'race' || this.rule === 'out', slow = lerp(.5, 1, B.rate), E = W - .46, L = B.L, sw = this.sw;
    for (const r of this.foes) {
      if (r.pup && !r.own) { this.follow(r, dt); this.meet(r); continue; } r.hurt = max(0, r.hurt - dt); r.safe = max(0, r.safe - dt); r.boost = max(0, r.boost - dt); if (r.out) { r.gone = (r.gone || 0) + dt; r.v = damp(r.v, 0, 2.5, dt); r.s += r.v * dt; continue; } const gap = r.s - B.s, seen = B !== this || gap > -4.3 && gap < 31, home = this.goal && r.s > this.goal;
      /* their skill now and then: they run faster for a while and nothing stops them */
      if (r.sk > 0) { r.sk -= dt; r.skT += dt; if (r.sk <= 0) { r.sk = 0; r.safe = max(r.safe, .6); } } else if (r.K && !sw.plain && !home && this.t > 3 && (r.pow += dt / 24 * (sw.power ? 3 : 1)) >= 1 && !r.hurt && !r.air) { r.pow = 0; r.skK = r.K === 'mimic' || r.K === 'treasure' ? 'fever' : r.K; r.sk = r.skL = max(2.2, min(3.2, S[r.skK].d)); r.skT = 0; this.e('rskill', { i: r.i, k: r.skK, x: r.x, s: r.s }); }
      /* how fast: those far ahead wait a little, those far behind hurry */
      let f = run ? r.f * (gap > 4 ? 1 - min(.20, (gap - 4) * (this.rule === 'out' ? .018 : .012)) : gap < -4 ? 1 + min(.16, (-4 - gap) * .011) : 1) : clamp(1 + (r.slot - gap) * .06, .7, 1.35); if (home) f = max(0, 1 - (r.s - this.goal) / (5 + r.i * 1.1)); const q0 = r.sk > 0 ? S[r.skK] : null, vt = this.pace(r.s) * f * (q0 ? 1 + .6 / r.skL : 1) * (r.boost > 0 ? 1.28 : 1) * (r.hurt > 0 ? .42 : 1) * r.mire * slow * (run || home ? 1 : B.v / B.base); r.v = damp(r.v, vt, vt < r.v ? 5 : 2.6, dt); r.s += r.v * dt; r.mire = 1;
      if ((r.wait -= dt) <= 0) { if (seen) { r.wait = lerp(.22, .10, this.lv / 5); this.look(r); } else { r.wait = .8 + this.q(); r.tx = this.q.r(-2.3, 2.3); } } r.vx = damp(r.vx, clamp((r.tx - r.x) * 4.5, -1, 1) * (4.6 + r.v * .26), 9, dt); r.x += r.vx * dt; if (abs(r.x) > E) { r.x = sgn(r.x) * E; r.vx *= -.2; } if (r.air > 0) { r.air = max(0, r.air - dt); const u = 1 - r.air / F.AIR; r.h = r.air ? 4 * u * (1 - u) : 0; }
      if (this.rule === 'snack' && !r.hurt && this.left > 0) r.n += r.eat * dt * (.6 + .8 * this.q()); if (this.goal && !r.fin && r.s >= this.goal) { r.fin = this.net ? this.over(r) : this.t; this.e('rfin', { i: r.i }); }
      if (!seen || home) continue; const free = r.safe > 0 || q0;
      for (const q of L) {
        if (q.gone || q.k === 'news' || q.k === 'toss') continue; const ds = q.s - r.s, near = q.s - q.hl - r.s; if (hopper(q) && !r.air && near > 0 && near < (r.v - (q.vy || 0) * B.rate) * .20 + .3) { if (q['j' + r.i] === undefined) q['j' + r.i] = this.q() < this.sure ? 1 : 0; if (q['j' + r.i]) r.air = F.AIR; } if (abs(ds) > 2.2 + q.hl) continue;
        if (q.k === 'snack' || q.k === 'up') { if (hyp(q.x - r.x, ds) < .64 && r.h < .5) { if (q.k === 'up') { q.gone = 1; r.boost = 1.4; this.e('rup', { i: r.i, x: q.x, s: q.s }); } else if (this.rule === 'snack' && !q.sky) q.gone = 1; } continue; } if (q.k === 'pad' || q.k === 'spring') { if (abs(ds) < q.hl && abs(q.x - r.x) < q.hw && !r.air) r.boost = max(r.boost, .8); continue; } if (q.k === 'mud') { if (!r.air && hyp((r.x - q.x) / q.hw, ds / q.hl) < .92) r.mire = .68; continue; } if (SOFT[q.k]) continue;
        const a = this.away(q, r.x, r.s, .30, B.c); if (q.k === 'pit') { if (!free && r.h < .06 && abs(r.x - q.x) < q.hw - .14 && abs(ds) < q.hl - .18) this.trip(r, 'fall', undefined, q.k); continue; } if (a >= 0 || r.h > .24 && LOW[q.k]) continue; if (LONG[q.k] && r.s > q.s - q.hl + .3) { const e = q.hw + .31; r.x = q.k === 'side' ? q.x - sgn(q.x) * e : q.x + (r.x < q.x ? -e : e); r.vx *= -.2; continue; } if (!free) this.trip(r, 'hit', undefined, q.k);
      }
      /* shoulder to shoulder */
      for (const o of this.foes) if ((o.pup || o.i > r.i) && !o.out && abs(o.s - r.s) < .8 && abs(o.x - r.x) < .8 && o.h < .5 && r.h < .5) { const dx = o.x - r.x || .01, k = .78 - hyp(dx, o.s - r.s); if (k > 0) { const n = sgn(dx) * k * .5; if (!o.pup) o.x = clamp(o.x + n, -E, E); else if (o.smash && this.trip(r, 'bowl', o.x, undefined, o)) break; r.x = clamp(r.x - n, -E, E); } }
      const R = this.size, dx = r.x - p.x || .01, d = hyp(dx, B === this ? gap : r.s - this.s), k = R + .38 * r.size - d; if (k > 0 && r.h < .5 && p.h < .5 && !this.M.ghost && !this.dead) { if (this.M.smash) { if (this.trip(r, 'bowl', p.x)) this.shove(r); } else if (!this.M.fly) { const n = sgn(dx), m = this.part(r); r.x = clamp(r.x + n * k * (1 - m), -E, E); p.x = clamp(p.x - n * k * m, -W + R, W - R); if (!(r.kt > this.t)) { r.kt = this.t + .5; p.vx -= n * 5 * m; r.vx += n * 5 * (1 - m); this.prick(r); this.shove(r); } } }
    }
  };
  P0.shove = function (r) { this.e('shove', { i: r.i, x: (r.x + this.p.x) / 2, s: (r.s + this.s) / 2 }); };
  P0.after = function (dt, dc) {
    a0.call(this, dt, dc); if (!this.foes.length || this.dead) return; this.others(dt); this.whip();
    /* the pea shooter and the lightning find them too */
    if (this.on.peas > 0 && this.peaT > .2 && this.peaT - dt <= .2) for (const r of this.foes) if (!r.out && r.s - this.s > .5 && r.s - this.s < 9 && abs(r.x - this.p.x) < .7) { this.trip(r, 'pea'); break; }
    if (this.net) { this.judge(); return; }
    if (this.rule === 'out' && (this.outT -= dt) <= 0) {
      this.outT = F.OUT; const L = this.foes.filter(r => !r.out), last = L.reduce((a, r) => !a || r.s < a.s ? r : a, null); if (!last || last.s > this.s) { this.at0 = L.length + 1; this.dead = 1; this.e('outme'); this.e('over'); return; } last.out = ++this.outs; this.e('rout', { i: last.i, x: last.x, s: last.s, n: L.length }); if (L.length === 1) { this.dead = this.won = 1; this.fin = this.t; this.e('goal'); }
    }
  };
  /* everybody in order, with the time of those who are still under way guessed */
  P0.list = function () {
    const me = { me: 1, s: this.s, fin: this.fin, n: this.snacks, out: this.rule === 'out' && !this.won ? this.outs + 1 : 0 }, A = [me, ...this.foes]; for (const r of A) r.est = r.fin || this.t + max(0, (this.goal || this.s) - r.s) / max(4, this.base * .95); const key = this.rule === 'snack' ? r => -r.n : this.rule === 'out' ? r => r.out ? 1e6 - r.out * 1e3 : -r.s : r => r.fin || 1e4 + r.est; return A.sort((a, b) => key(a) - key(b) || (a.me ? -1 : 1));
  };
  /* a stage of the map as options for the lane */
  TT.flatStage = st => { const goal = st.goals.find(q => q.k === 'dist').n, sw = {}; for (const w of st.sw) sw[w] = 1; return { speed: st.sp, stay: 1, goal, giant: st.goals.some(q => q.k === 'boss') ? goal * .5 : 0, rule: st.rule, sw }; };
})(typeof window !== 'undefined' ? window : globalThis);
