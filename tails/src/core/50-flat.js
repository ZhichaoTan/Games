/* The straight track: one flat lane that comes towards you, faster and faster. No drawing here.
   Metres: x -3.3 (left wall) .. 3.3 (right wall), s = way along the lane. step(dt) moves everything on; what happened is left in ev. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  const F = TT.FLAT = { W: 3.3, R: .40, V0: [4.6, 5.8, 7.2], TOP: [11, 12.2, 13.6], ZONE: 220, ZONES: 6, AIR: .62, STAR: 5, NEED: 24, HEARTS: 3, UPS: ['shield', 'magnet', 'slow', 'tiny', 'x2', 'heart'] };
  /* kinds of things: low = one can hop over it, soft = no harm */
  const LOW = { log: 1, pit: 1, low: 1, belt: 1 }, SOFT = { snack: 1, up: 1, belt: 1, pad: 1 };
  TT.FLATK = { wall: 'a wall', rock: 'a round thing', slider: 'moves from side to side', arm: 'turns', ball: 'rolls towards you', pit: 'a hole', log: 'across the lane, hop', gate: 'on and off', jaws: 'opens and shuts', low: 'a low block', belt: 'pushes to one side', pad: 'faster' };
  class Flat {
    constructor(o) {
      o = o || {}; this.seed = o.seed || 1; this.r = TT.rng(this.seed * 7 + 3); this.sp = o.speed === undefined ? 1 : o.speed; this.t = 0; this.s = 0; this.v = this.base = F.V0[this.sp]; this.p = { x: 0, px: 0, vx: 0, h: 0, vh: 0, air: 0, safe: 0 }; this.inp = { steer: 0, jump: 0 }; this.hearts = F.HEARTS; this.star = 0; this.on = { shield: 0, magnet: 0, slow: 0, tiny: 0, x2: 0, star: 0 }; this.snacks = 0; this.combo = 0; this.comboT = 0; this.near = 0; this.top = this.v; this.L = []; this.ev = []; this.id = 0; this.at = 15; this.lane = 0; this.last = ''; this.rows = 0; this.upAt = 90; this.dead = 0; this.zone = this.z0 = o.zone || 0; this.goal = o.goal || 0; this.cnt = {}; this.slow = 0; while (this.at < 30) this.row();
    }
    e(t, o) { this.ev.push(Object.assign({ t }, o)); this.cnt[t] = (this.cnt[t] || 0) + 1; }
    add(k, s, x, o) { const q = Object.assign({ id: ++this.id, k, s, x, hw: .5, hl: .3, a: 0, ph: 0, z: (Math.floor(s / F.ZONE) + this.z0) % F.ZONES }, o); q.s0 = s; q.x0 = x; if (!(this.goal && s > this.goal - 2.5)) this.L.push(q); return q; }
    /* how hard it is here, 0 .. 1 */
    hard(s) { return clamp((s - 30) / 1500, 0, 1); }
    /* the usual speed after s metres */
    pace(s) { const a = F.V0[this.sp], b = F.TOP[this.sp]; return b - (b - a) * Math.exp(-s / 620); }
    /* the next piece of the lane */
    row() {
      const r = this.r, s = this.at, d = this.hard(s), W = F.W, v = this.pace(s), all = [['rocks', 0], ['wall', 0], ['log', 40], ['zig', 60], ['pits', 90], ['slider', 130], ['ball', 190], ['belt', 230], ['arm', 280], ['gate', 340], ['jaws', 420], ['twin', 520], ['blocks', 620]].filter(q => s >= q[1] && q[0] !== this.last && (s < 110 || q[0] !== this.last2)), k = this.rows < 2 ? ['rocks', 'wall'][this.rows] : all[Math.floor(r() * all.length)][0]; this.last2 = this.last; this.last = k; this.rows++; let len = 0; const gap = lerp(2.7, 1.75, d), rest = v * lerp(1.05, .74, d), line = (a, b, xa, xb, n) => { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : .5; this.add('snack', lerp(a, b, u), lerp(xa, xb, u * u * (3 - 2 * u)), { hw: .3, hl: .3 }); } };
      /* the way in: snacks lead to the gap */
      const way = x => { const n = clamp(Math.floor(rest * .55), 3, 5); if (r() < .72) line(s - rest * .52, s - .75, lerp(this.lane, x, .45), x, n); this.lane = x; }, hole = g2 => clamp(this.lane + (r() < .5 ? -1 : 1) * r.r(1.1, 3.1), -W + g2 / 2, W - g2 / 2), wall = (y, x, g2) => { const a = x - g2 / 2 + W, b = W - x - g2 / 2; if (a > .25) this.add('wall', y, -W + a / 2, { hw: a / 2, hl: .30 }); if (b > .25) this.add('wall', y, W - b / 2, { hw: b / 2, hl: .30 }); };
      if (k === 'wall') { const x = hole(gap); way(x); wall(s, x, gap); }
      else if (k === 'twin') { const x = hole(gap), D = v * .62 + .8, y = clamp(x + (x > 0 ? -1 : 1) * r.r(1.2, 2.1), -W + gap / 2, W - gap / 2); way(x); wall(s, x, gap); wall(s + D, y, gap); line(s + D * .3, s + D * .7, lerp(x, y, .3), lerp(x, y, .7), 2); this.lane = y; len = D; }
      else if (k === 'rocks') { const n = 2 + Math.round(d * 2), D = max(2.3, v * .36); let y = s, x = this.lane; for (let i = 0; i < n; i++) { x = clamp(x + r.r(-1.9, 1.9), -W + .9, W - .9); const free = x; let m = 1 + (r() < .4 + d * .5 ? 1 : 0); for (let q = 0; q < 8 && m; q++) { const rx = r.r(-W + .5, W - .5), R = r.r(.42, .62); if (abs(rx - free) > R + .86) { this.add('rock', y + r.r(-.3, .3), rx, { hw: R, hl: R, round: 1, ph: r() * 6 }); m--; } } if (r() < .7) this.add('snack', y, free, { hw: .3, hl: .3 }); y += D; } this.lane = x; len = y - s - D; }
      else if (k === 'log') { this.add('log', s, 0, { hw: W, hl: .24 }); const x = clamp(this.lane + r.r(-1, 1), -2.4, 2.4); line(s - 1.3, s + 1.3, x, x, 3); if (d > .35 && r() < .5) { const D = v * 1.0; this.add('log', s + D, 0, { hw: W, hl: .24 }); line(s + D - 1, s + D + 1, x, x, 3); len = D; } this.lane = x; }
      else if (k === 'zig') { const n = 2 + Math.round(d * 1.4), D = v * lerp(.74, .60, d) + .5; let sd = this.lane > 0 ? 1 : -1; const cov = lerp(3.5, 4.35, d); for (let i = 0; i < n; i++) { this.add('wall', s + i * D, sd * (W - cov / 2), { hw: cov / 2, hl: .28 }); const x = -sd * (W - (2 * W - cov) / 2); this.add('snack', s + i * D, x, { hw: .3, hl: .3 }); this.add('snack', s + i * D - .8, x, { hw: .3, hl: .3 }); this.lane = x; sd = -sd; } len = (n - 1) * D; }
      else if (k === 'pits') { const x = hole(1.9); way(x); const wide = r() < .4; if (wide) { this.add('pit', s, 0, { hw: W, hl: clamp(v * .13, .7, 1.3) }); line(s - 1.1, s + 1.1, x, x, 3); } else for (const c of [-2.2, 0, 2.2]) if (abs(c - x) > 1.62) this.add('pit', s + r.r(-.25, .25), c, { hw: .92, hl: .72, round: 0 }); }
      else if (k === 'slider') { const n = d > .45 && r() < .6 ? 2 : 1, D = v * .72; for (let i = 0; i < n; i++) this.add('slider', s + i * D, 0, { hw: lerp(.85, 1.25, d), hl: .34, amp: W - lerp(.85, 1.25, d) - .05, w: (i ? -1 : 1) * lerp(1.3, 2.2, d), ph: r() * 6.3 }); len = (n - 1) * D; if (r() < .6) line(s - 2, s + 2, this.lane, this.lane * .6, 4); }
      else if (k === 'ball') { const n = 1 + Math.round(r.r(0, 1) + d); for (let i = 0; i < n; i++) this.add('ball', s + 5 + i * v * .55, i ? clamp(this.lane + (r() < .5 ? -1 : 1) * r.r(1.4, 3), -2.6, 2.6) : clamp(this.lane + r.r(-.4, .4), -2.6, 2.6), { hw: .62, hl: .62, round: 1, vy: -lerp(1.6, 3.4, d) }); len = n * v * .5; }
      else if (k === 'belt') { const sd = r() < .5 ? -1 : 1, D = 4.6; this.add('belt', s + D / 2, 0, { hw: W, hl: D / 2, dir: sd }); const x = -sd * r.r(.2, 1.9); this.add('rock', s + D * .55, x + sd * 1.75, { hw: .55, hl: .55, round: 1 }); this.add('rock', s + D * .9, clamp(x - sd * 1.7, -2.8, 2.8), { hw: .5, hl: .5, round: 1 }); line(s + 1, s + D - .6, x, x, 4); this.lane = x; len = D; }
      else if (k === 'arm') { const x = r.r(-.7, .7); this.add('arm', s + .6, x, { hw: 2.05, hl: .20, w: (r() < .5 ? -1 : 1) * lerp(1.25, 2.1, d), ph: r() * 6.3 }); len = 1.6; if (r() < .6) line(s - 2.4, s - 1, this.lane, x > 0 ? -2.6 : 2.6, 3); }
      else if (k === 'gate') { const sd = r() < .5 ? -1 : 1, per = lerp(2.3, 1.7, d); this.add('gate', s, -W / 2 - .1, { hw: W / 2 - .1, hl: .16, per, ph: sd > 0 ? 0 : per / 2 }); this.add('gate', s, W / 2 + .1, { hw: W / 2 - .1, hl: .16, per, ph: sd > 0 ? per / 2 : 0 }); }
      else if (k === 'jaws') { const x = r.r(-1.3, 1.3), per = lerp(2.4, 1.8, d); way(x); this.add('jaws', s, x, { hw: W, hl: .34, per, ph: r() * per, open: lerp(2.7, 2.3, d) }); }
      else if (k === 'blocks') { const x = hole(1.5), n = 5; way(x); for (let i = 0; i < n; i++) { const c = lerp(-W + .6, W - .6, i / (n - 1)); if (abs(c - x) > 1.35) this.add(r() < .5 ? 'low' : 'rock', s + (i % 2) * .5, c, { hw: .5, hl: .5, round: 1 }); } }
      /* now and then a bonus, a faster strip, a heart when one is missing */
      if (s > this.upAt) { const L = ['shield', 'magnet', 'slow', 'tiny', 'x2']; let u = L[Math.floor(r() * L.length)]; if (this.hearts < F.HEARTS && r() < .45) u = 'heart'; this.add('up', s + len + rest * .5, clamp(this.lane + r.r(-1.4, 1.4), -2.6, 2.6), { hw: .42, hl: .42, u }); this.upAt = s + r.r(110, 170); } else if (r() < .13) this.add('pad', s + len + rest * .42, this.lane, { hw: .8, hl: .75 });
      this.at = s + len + rest + r.r(.6, 1.8);
    }
    /* where a thing is right now: x, s, half width, half length, angle, and whether it can hurt */
    pose(q, t, o) {
      o = o || {}; o.x = q.x; o.s = q.s; o.hw = q.hw; o.hl = q.hl; o.a = 0; o.on = 1; if (q.k === 'slider') o.x = q.x0 + sin(t * q.w + q.ph) * q.amp; else if (q.k === 'arm') o.a = t * q.w + q.ph; else if (q.k === 'gate') { const u = ((t + q.ph) % q.per + q.per) % q.per / q.per; o.on = u < .5 ? 1 : 0; o.u = u; } else if (q.k === 'jaws') { const u = .5 - .5 * cos((t + q.ph) / q.per * 2 * PI); o.gap = q.open * clamp(.32 + 1.2 * u, .34, 1); } return o;
    }
    /* how far the round body at (x, s) with radius r is from a thing (below 0 = inside) */
    away(q, x, s, r, t) {
      const o = this.pose(q, t, this.o || (this.o = {})); if (!o.on) return 9; let dx = x - o.x, ds = s - o.s; if (q.k === 'jaws') { const g2 = o.gap / 2, L = abs(dx); if (L < g2) { const cx = g2 - L; return Math.hypot(cx, max(0, abs(ds) - q.hl)) - r; } return max(0, abs(ds) - q.hl) - r; }
      if (q.round) return Math.hypot(dx, ds) - q.hw - r; if (o.a) { const c = cos(o.a), n = sin(o.a), a = dx * c + ds * n; ds = -dx * n + ds * c; dx = a; } return Math.hypot(max(0, abs(dx) - o.hw), max(0, abs(ds) - o.hl)) - r;
    }
    get size() { return F.R * (this.on.tiny > 0 ? .62 : this.on.star > 0 ? 1.15 : 1); }
    step(dt) {
      if (this.dead) return; const p = this.p, on = this.on, W = F.W, I = this.inp; this.t += dt; for (const k in on) if (on[k] > 0 && k !== 'shield') { on[k] = max(0, on[k] - dt); if (!on[k]) this.e('off', { k }); } if (p.safe > 0) p.safe = max(0, p.safe - dt); if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0; if (this.slow > 0) this.slow = max(0, this.slow - dt); if (this.boost > 0) this.boost = max(0, this.boost - dt);
      /* speed */
      this.base = this.pace(this.s); const tv = this.base * (on.star > 0 ? 1.5 : this.boost > 0 ? 1.32 : 1) * (on.slow > 0 ? .68 : 1) * (this.slow > 0 ? .55 : 1); this.v = damp(this.v, tv, tv < this.v ? 5 : 2.6, dt); this.top = max(this.top, this.v); const s0 = this.s; this.s += this.v * dt;
      /* sideways */
      const vm = 6.2 + this.v * .28; p.vx = damp(p.vx, I.steer * vm, p.h > .05 ? 6 : 11, dt); let push = 0; const R = this.size; for (const q of this.L) if (q.k === 'belt' && p.h < .1 && abs(this.s - q.s) < q.hl) push = q.dir * 2.1; p.px = p.x; p.x += (p.vx + push) * dt; if (abs(p.x) > W - R) { p.x = Math.sign(p.x) * (W - R); if (abs(p.vx) > 4 && !(this.bumpT > this.t)) { this.bumpT = this.t + .4; this.e('bump', { x: p.x, v: abs(p.vx) }); } p.vx *= -.18; }
      /* up and down: a hop lasts as long at every speed */
      if (I.jump) { I.jump = 0; if (p.h <= .02 && !(p.air > 0)) { p.air = F.AIR; p.a0 = F.AIR; this.e('hop', { x: p.x }); } } if (p.air > 0) { p.air = max(0, p.air - dt); const u = 1 - p.air / p.a0; p.h = 4 * u * (1 - u); if (!p.air) { p.h = 0; this.e('land', { x: p.x }); } }
      /* everything on the lane */
      let w = 0; for (const q of this.L) {
        if (q.vy && q.s - this.s < 13) { q.s += q.vy * dt; q.roll = (q.roll || 0) + q.vy * dt / q.hw; } if (q.gone || q.s + max(q.hl, q.k === 'arm' ? q.hw : 0) < this.s - 4.5) continue; this.L[w++] = q; const ds = q.s - this.s; if (ds > 3.2 + q.hl || ds < -3.2 - q.hl) { if (!(q.k === 'snack' && on.magnet > 0)) continue; }
        if (q.k === 'snack' || q.k === 'up') { if ((on.magnet > 0 || on.star > 0) && q.k === 'snack' && abs(ds) < 4.5) { const d = Math.hypot(p.x - q.x, ds) || 1, k2 = min(1, (13 + this.v) * dt / d); q.x += (p.x - q.x) * k2; q.s -= ds * k2; } if (Math.hypot(q.x - p.x, q.s - this.s) < R + (q.k === 'up' ? .5 : .42)) { q.gone = 1; if (q.k === 'up') this.take(q); else this.eat(q); } continue; }
        if (q.k === 'belt') continue; if (q.k === 'pad') { if (!q.hit && p.h < .2 && abs(ds) < q.hl && abs(q.x - p.x) < q.hw + .2) { q.hit = 1; this.boost = 1.1; this.e('pad', { x: q.x }); } continue; }
        const lift = p.h > (q.k === 'pit' ? .06 : .24) && LOW[q.k], a = this.away(q, p.x, this.s, R * .76, this.t); if (q.k === 'pit') { if (lift || p.safe > 0 || on.star > 0 || q.hit) continue; const inx = abs(p.x - q.x) < q.hw - .12, ins = abs(ds) < q.hl - .16; if (inx && ins) this.hit(q, 'fall'); continue; }
        if (a < 0 && !lift) { if (on.star > 0) { q.gone = 1; this.star2 = (this.star2 || 0) + 1; this.e('smash', { k: q.k, x: this.pose(q, this.t, {}).x, s: q.s, z: q.z }); } else if (!(p.safe > 0)) this.hit(q, 'hit'); }
        else if (!q.near && ds < -.1 && s0 >= q.s - 1.5 && a > 0 && a < .30 && q.k !== 'log' && !lift && !(p.safe > 0)) { q.near = 1; this.near++; this.bar(1); this.e('near', { x: q.x, n: this.near }); }
      } this.L.length = w;
      while (this.at < this.s + 34) this.row(); if (this.goal && this.s >= this.goal && !this.dead) { this.dead = this.won = 1; this.e('goal'); } const z = Math.floor(this.s / F.ZONE) + this.z0; if (z !== this.zone) { this.zone = z; this.e('zone', { n: z }); }
    }
    bar(n) { if (this.on.star > 0) return; this.star = min(F.NEED, this.star + n); if (this.star >= F.NEED) { this.star = 0; this.on.star = F.STAR; this.e('star'); } }
    eat(q) { this.combo++; this.comboT = 1.6; const n = this.on.x2 > 0 ? 2 : 1; this.snacks += n; this.bar(1); this.e('snack', { x: q.x, s: q.s, n: this.combo, m: n }); }
    take(q) { const u = q.u; if (u === 'heart') { if (this.hearts < F.HEARTS) this.hearts++; else { this.snacks += 5; } } else this.on[u] = { shield: 1, magnet: 8, slow: 5, tiny: 7, x2: 9 }[u]; this.e('up', { k: u, x: q.x, s: q.s }); }
    hit(q, how) {
      const p = this.p, o = this.pose(q, this.t, {}); if (this.on.shield > 0) { this.on.shield = 0; p.safe = 1.1; q.hit = 1; if (q.k !== 'pit' && q.k !== 'gate' && q.k !== 'arm' && q.k !== 'jaws') q.gone = 1; this.e('pop', { x: p.x, k: q.k }); return; }
      this.hearts--; p.safe = 1.9; this.slow = .8; this.v *= .35; this.combo = 0; q.hit = 1; this.star = max(0, this.star - 6); if (q.round || q.k === 'low' || q.k === 'log' || q.k === 'wall' || q.k === 'slider') q.gone = 1; this.e(how, { k: q.k, x: p.x, qx: o.x, s: q.s, z: q.z, n: this.hearts }); if (this.hearts <= 0) { this.dead = 1; this.e('over'); }
    }
  }
  TT.Flat = Flat; Flat.LOW = LOW; Flat.SOFT = SOFT;
  /* somebody who plays it: looks ahead over a grid of places and times and takes the safest way. sloppy 0 .. 1 = how late and how roughly */
  TT.FlatBot = class {
    constructor(k) { this.k = k || 0; this.x = 0; this.w = 0; this.r = TT.rng(5); }
    run(G, dt) {
      const N = 23, W = F.W - .42, M = 13, H = .095, p = G.p, v = G.v, st = 2 * W / (N - 1), lv = 6.2 + v * .28, mv = Math.max(1, Math.floor(lv * H * .92 / st)), R = G.size * .76 + .10; if ((this.w -= dt) > 0) { G.inp.steer = clamp((this.x - p.x) * 3.2, -1, 1); return; } this.w = .05 + this.k * .22;
      const C = [], L = G.L.filter(q => !SOFT[q.k] && q.s > G.s - 2.5 && q.s < G.s + v * M * H + 3 && (!LOW[q.k] || q.k === 'pit' || q.k === 'low')), logs = G.L.some(q => (q.k === 'log' || (q.k === 'pit' && q.hw > 2)) && q.s - G.s > 0 && q.s - q.hl - G.s < v * .20 + .35); if (logs && p.h <= 0) G.inp.jump = 1;
      for (let i = 0; i <= M; i++) { const t = i * H, row = new Float64Array(N), s = G.s + v * t; for (let j = 0; j < N; j++) { const x = -W + j * st; let c = 0; for (const q of L) { if (abs(q.s - s) > 3) continue; if (q.k === 'pit') { if (q.hw < 2 && abs(q.x - x) < q.hw + .1 && abs(q.s - s) < q.hl + .1) c += 50; continue; } const S = q.s; if (q.vy) q.s += q.vy * t; const a = G.away(q, x, s, R, G.t + t); q.s = S; if (a < 0) c += 60; else if (a < .55) c += (.55 - a) * 5; } for (const q of G.L) if ((q.k === 'snack' || q.k === 'up') && abs(q.s - s) < v * H * .6 && abs(q.x - x) < .4) c -= q.k === 'up' ? 1.6 : .5; row[j] = c + abs(x) * .02; } C.push(row); }
      let best = C[M]; const from = []; for (let i = M - 1; i >= 0; i--) { const b = new Float64Array(N), f = new Int8Array(N); for (let j = 0; j < N; j++) { let m = 1e9, a = j; for (let d = -mv; d <= mv; d++) { const n = j + d; if (n < 0 || n >= N) continue; const c = best[n] + abs(d) * .012; if (c < m) { m = c; a = n; } } b[j] = C[i][j] + m; f[j] = a; } best = b; from[i] = f; }
      let j = clamp(Math.round((p.x + W) / st), 0, N - 1); const j0 = j; let j1 = j; for (let i = 0; i < 3; i++) { j = from[i][j]; if (!i) j1 = j; } if (Math.sign(j1 - j0) !== Math.sign(j - j0)) j = j1; this.x = -W + j * st + (this.k ? this.r.r(-.5, .5) * this.k : 0); G.inp.steer = clamp((this.x - p.x) * 3.2 * (3.2 / 3.2), -1, 1);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
