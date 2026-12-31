/* The straight track, second half: what the animals bring along from the 3D races (their talent and their skill), what the bonuses do,
   the switches of 加点花样, and other ways to play: the pumpkin behind you, a minute of snacks, one giant after the other. No drawing here. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp } = TT, F = TT.FLAT, Flat = TT.Flat, P0 = Flat.prototype, SOFT = Flat.SOFT, abs = Math.abs, max = Math.max, min = Math.min, W = F.W, T = {}, NONE = {};
  /* every skill of the 3D races: d = seconds, then what it does all that time: v = faster (each is worth about three quarters of a second in a race; what is over at once gives a boost), b = seconds of a boost, smash = things break, fly, low = under bars and gates,
     mag = from how far snacks come, size, rate = how fast the things on the lane move, leaps = hop again in the air */
  const S = TT.FLATSKILL = {
    wallow: { d: 3.6, v: 1.21, smash: 1 }, gale: { d: 3, v: 1.25, smash: 1 }, lane: { d: 1.2 }, lives: { d: 5, v: 1.15 }, moon: { d: 3.2, v: 1.22, mag: 9 }, fleece: { d: 4.2, v: 1.16, smash: 1, size: 1.4 }, steam: { d: 3.4, rate: .35 }, boo: { d: 1, b: 1.9 },
    steal: { d: 2.8, v: 1.22, smash: 1, mag: 15 }, glide: { d: 4, v: 1.17, fly: 1 }, spikes: { d: 4.2, v: 1.17, smash: 1 }, rollup: { d: 3, v: 1.25, smash: 1 }, surf: { d: 3.8, v: 1.2, smash: 1, low: 1 }, icepath: { d: 4, v: 1.19, smash: 1 },
    leaps: { d: 5, v: 1.14, leaps: 1 }, roar: { d: 1, b: 2.3 }, chomp: { d: 4.5, v: 1.16, smash: 1 }, shower: { d: 1.6, b: 2.3 }, hitch: { d: 3.4, v: 1.21, fly: 1 }, kick: { d: 3.5, v: 1.2 }, dodge: { d: 3.5, v: 1.2 }, herd: { d: 4.5, v: 1.16 }, wheel: { d: 4, v: 1.18, smash: 1, size: 1.35 },
    halo: { d: 4.5, v: 1.165, fly: 1 }, tailing: { d: 3, v: 1.25, smash: 1 }, fever: { d: 5, v: 1.15 }, storm: { d: 5, v: 1.15, rate: .3 }, mimic: { d: 0 }, treasure: { d: 4, v: 1.13 } };
  /* for the pumpkin: how far behind it starts. For the snacks: how many seconds */
  F.GAP = 7; F.TIME = 60;
  P0.begin = function (o) {
    this.P = o.perk || ''; this.K = this.sw.plain ? '' : o.skill || ''; this.pow = .35; this.sk = this.skT = this.used2 = this.nib = this.woolT = this.peaT = this.lost = 0; this.skK = ''; this.calm = 0; this.mire = 1; this.partyT = 4; this.growT = 8; this.gap = F.GAP; this.left = F.TIME; if (this.P === 'wool') this.on.shield = 1;
    if (this.rule === 'boss') this.giantAt = 60; else if (this.rule) this.giantAt = 1e9; if (this.rule === 'snack') this.newsAt = 120;
  };
  P0.hps = function () { return this.rule === 'boss' ? min(6, 3 + (this.bn >> 1)) : 3; };
  P0.bog = function (q) { const P = this.P; return P === 'mud' ? (q.wet ? .85 : 1.2) : P === 'swim' || P === 'float' ? (q.wet ? 1.2 : .75) : P === 'calm' || P === 'heavy' ? .88 : .6; };
  /* ---- the skill: filled by time, snacks and narrow escapes */
  P0.charge = function (k) { if (!this.K || this.sk > 0 || this.pow >= 1) return; this.pow = min(1, this.pow + k * (this.sw.power ? 3.2 : 1)); if (this.pow >= 1) this.e('charged'); };
  /* everything that stands in the way between a and b metres ahead, w metres to both sides of x, goes away */
  P0.clear = function (a, b, x, w, how) {
    let n = 0; for (const q of this.L) { if (q.gone || SOFT[q.k] || q.k === 'news') continue; const d = q.s - this.s; if (d + q.hl < a || d - q.hl > b) continue; const o = this.pose(q, this.c, T); if (w < 8 && q.k !== 'cross' && abs(o.x - x) > w + o.hw) continue; q.gone = 1; n++; this.e('smash', { k: q.k, no: q.no, x: o.hw > 1.5 ? x : o.x, s: q.s, z: q.z, how }); if (how === 'boo') this.add('snack', q.s, clamp(o.x, -2.8, 2.8), { hw: .3, hl: .3, sky: this.t }); } return n;
  };
  P0.use = function () {
    if (!this.K || this.pow < 1 || this.sk > 0 || this.dead) return false; const p = this.p; let k = this.K; if (k === 'mimic') { const L = Object.keys(S).filter(q => q !== 'mimic' && q !== 'treasure'); k = this.B && this.B.sk && S[this.B.sk] ? this.B.sk : L[Math.floor(this.q() * L.length)]; }
    this.pow = 0; this.used2++; this.skK = k; this.sk = S[k].d; this.calm = max(this.calm, this.t + max(2.8, this.sk)); this.skT = 0; if (S[k].b) this.boost = max(this.boost, S[k].b); this.e('skill', { k, x: p.x });
    if (k === 'lane') { const x = clamp(p.x, -2.4, 2.4); this.clear(1, 24, x, 1.3); for (let i = 0; i < 4; i++) this.add('pad', this.s + 3 + i * 4.8, x, { hw: .85, hl: .75 }); }
    else if (k === 'moon') { p.air = p.a0 = 3.1; p.big = 2.3; }
    else if (k === 'steam') this.bar(10); else if (k === 'boo') this.clear(-1, 17, 0, 9, 'boo'); else if (k === 'roar') this.clear(-1, 23, 0, 9, 'roar');
    else if (k === 'treasure') { const L = ['wings', 'grow', 'x2', 'rain', 'ghost', 'pal'], u = L[Math.floor(this.q() * L.length)]; this.on[u] = F.LONG[u] * 1.5; this.e('up', { k: u, x: p.x, s: this.s, gold: 1 }); if (u === 'pal') this.pal.x = clamp(-p.x, -2.6, 2.6); }
    return true;
  };
  P0.doing = function (dt) {
    const k = this.skK, p = this.p; /* nobody is hit on the way down from the moon */ if (k === 'moon') p.safe = max(p.safe, .2); else if (k === 'shower') this.clear(.3, 3 + this.skT * 14, p.x, 1.15, 'wash'); else if (k === 'kick') this.clear(.1, 2.3, p.x, .8, 'kick'); else if (k === 'herd') this.clear(.4, 6.2, 0, 9, 'herd'); else if (k === 'steam') this.clear(-.5, 3.4, p.x, 1.7, 'steam'); else if (k === 'storm') { if ((this.peaT -= dt) <= 0) { this.peaT = .34; let b = null, m = 14; for (const q of this.L) { const d = q.s - this.s; if (!q.gone && !SOFT[q.k] && q.k !== 'news' && d > 1.4 && d < m) { m = d; b = q; } } if (b) this.crush(b); } } else if (k === 'fever') this.bar(dt * 7); else if (k === 'dodge') (this.auto || (this.auto = new TT.FlatBot(0))).run(this, dt);
  };
  /* ---- everything that changes how one runs, once for every step */
  P0.fx = function (dt) {
    const M = this.M, on = this.on, p = this.p, P = this.P, sw = this.sw; this.charge(dt / 30); if (this.inp.skill) { this.inp.skill = 0; this.use(); }
    if (this.sk > 0) { this.sk -= dt; this.skT += dt; if (this.sk > 0) this.doing(dt); else { this.sk = 0; const q = S[this.skK]; if (q.fly || q.smash || q.size || q.mag) p.safe = max(p.safe, 1); this.e('skillend', { k: this.skK }); } }
    const q = this.sk > 0 ? S[this.skK] : NONE; if (this.nib > 0) this.nib -= dt;
    M.v = max(on.star > 0 ? 1.5 : 1, this.boost > 0 ? 1.32 : 1, on.chili > 0 ? 1.42 : 1, q.v || 1, this.nib > 0 ? 1.1 : 1) * this.fast; M.acc = (P === 'start' ? 1.4 : 1) * this.quick; M.smash = on.star > 0 || on.chili > 0 || on.grow > 0 || q.smash ? 1 : 0; M.fly = on.wings > 0 || q.fly ? 1 : 0; M.low = q.low || 0; M.leaps = q.leaps || 0; M.ghost = on.ghost > 0 ? 1 : 0;
    M.mag = max(on.magnet > 0 || on.star > 0 ? 4.5 : 0, q.mag || 0, P === 'snack' ? F.FRUIT.reach : 0); M.rate = on.freeze > 0 ? 0 : q.rate || 1; M.air = (P === 'jump' ? 1.15 : 1) * (sw.moon ? 1.5 : 1); M.big = (P === 'jump' ? 1.1 : 1) * (sw.moon ? 1.35 : 1); M.push = P === 'heavy' || P === 'calm' ? .2 : 1; M.grip = P === 'grip' ? 1.45 : 1; M.size = TT.girth(this.bk) * (P === 'small' ? .88 : 1) * (q.size || 1);
  };
  /* a bonus without a bubble. What came last is known to the bubbles too; with friends it is kept apart, because the bubbles are the same for everybody */
  P0.gift = function () { const o = this.net ? 'lastG' : 'lastU', L = F.UPS.filter(k => k !== 'heart' && k !== this[o]), u = this.hearts < F.HEARTS && this.q() < .3 ? 'heart' : L[Math.floor(this.q() * L.length)]; this[o] = u; this.take({ u, x: this.p.x, s: this.s }); };
  P0.after = function (dt) {
    const on = this.on, sw = this.sw, p = this.p;
    if (this.P === 'wool') { if (on.shield) this.woolT = 45; else if ((this.woolT -= dt) <= 0) { on.shield = 1; this.e('up', { k: 'shield', x: p.x, s: this.s, own: 1 }); } } else if (this.P === 'milk') this.bar(dt * .3);
    if (sw.party && (this.partyT -= dt) <= 0) { this.partyT = 7; this.gift(); } if (sw.giant && (this.growT -= dt) <= 0) { this.growT = 11; on.grow = max(on.grow, 3.6); this.e('up', { k: 'grow', x: p.x, s: this.s }); }
    /* the pea shooter: the nearest thing in front */
    if (on.peas > 0 && (this.peaT -= dt) <= 0) { let b = null, m = 11; for (const q of this.L) { if (q.gone || SOFT[q.k] || q.k === 'news' || q.k === 'pit') continue; const d = q.s - q.hl - this.s; if (d < .4 || d > m) continue; const o = this.pose(q, this.c, T); if (q.k !== 'cross' && abs(o.x - p.x) > o.hw + .35) continue; m = d; b = q; } this.peaT = b ? .30 : .1; if (b) { this.e('pea', { x: p.x, s: b.s - b.hl }); this.crush(b); } }
    if (this.rule === 'chase') {
      /* the pumpkin is a little slower than you at first and a little faster later on */
      const vp = this.base * lerp(.955, 1.045, clamp(this.t / 110, 0, 1)); this.gap = min(9.5, this.gap + (this.v - vp) * dt); if (this.gap < .8 && !this.M.fly && p.h < 1.2) { this.dead = 1; this.e('caught'); this.e('over'); }
    } else if (this.rule === 'snack') { this.left = this.net ? F.TIME - this.t : this.left - dt; if (this.left <= 0) { this.left = 0; this.dead = this.won = 1; this.e('time'); } }
  };
  /* what a blow costs: a heart, or what counts in this way to play */
  P0.lose = function (q, o, how) {
    if (this.rule === 'race' || this.rule === 'out') { this.e(how, { k: q.k, x: this.p.x, qx: o.x, s: q.s, z: q.z, n: 0 }); return; }
    if (this.rule === 'chase') { this.gap -= .9; this.e(how, { k: q.k, x: this.p.x, qx: o.x, s: q.s, z: q.z, n: 0 }); return; }
    if (this.rule === 'snack') { const n = min(6, this.snacks); this.snacks -= n; this.lost += n; this.e(how, { k: q.k, x: this.p.x, qx: o.x, s: q.s, z: q.z, n: 0, lost: n }); return; }
    this.hearts--; this.e(how, { k: q.k, x: this.p.x, qx: o.x, s: q.s, z: q.z, n: this.hearts }); if (this.hearts <= 0) { this.dead = 1; this.e('over'); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
