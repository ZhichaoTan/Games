/* The straight track, fourth part: a race with friends. Every phone works out its own runner; the phone that keeps the room also those of the computer, and it says who is out.
   All the others come from afar (r.pup): their phone tells about 15 times a second where they are; here they run on in between and are drawn towards what comes in.
   Whoever is hit decides about it. No drawing and no lines to other phones: what the others have to know waits in mail, what comes in goes through read and hear. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, damp } = TT, F = TT.FLAT, Flat = TT.Flat, P0 = Flat.prototype, S = TT.FLATSKILL, SK = Object.keys(S), abs = Math.abs, max = Math.max, min = Math.min, hyp = Math.hypot, exp = Math.exp, sgn = Math.sign, W = F.W, num = Number.isFinite, whole = Math.round, ms = v => whole(v * 1000) / 1000;
  /* what can be seen of a runner besides where it is. Seconds that run down on both sides, except KEEP. HOW = what can bring another one out of step */
  const FL = TT.FLATFL = ['hurt', 'safe', 'boost', 'sk', 'star', 'shield', 'chili', 'grow', 'tiny', 'wings', 'ghost', 'peas', 'pal', 'magnet', 'air', 'a0', 'big'], KEEP = { shield: 1, a0: 1, big: 1 }, HOW = ['bowl', 'pea', 'lane', 'boo', 'roar', 'wash', 'kick', 'herd', 'steam', 'drum'];
  /* everybody has the snacks of the lane for himself, about 6.6 of them a second: so many of them the computer runners get at each level, and so many change hands when one friend knocks over another */
  const SHARE = [.45, .55, .65, .75, .85, .95], LOOT = F.LOOT = 5, share = v => { const i = clamp(Math.floor(v), 0, 4); return SHARE[i] + (SHARE[i + 1] - SHARE[i]) * clamp(v - i, 0, 1); };
  /* where number i of n stands at the start: [x, s] */
  TT.flatGrid = (i, n) => n < 4 ? [(i - (n - 1) / 2) * (n === 2 ? 2.4 : 2.1), 0] : [[-2.1, 0, 2.1][i % 3], i < 3 ? 1.7 : 0];
  /* besides what the other parts use: net, g (my number at the start), seat, auth (this phone keeps the room); in foes: g, seat (-1 = computer), bot, pup.
     round = seconds between two knockouts: longer when there are only a few runners, so that it lasts 40 seconds at least */
  const b0 = P0.begin; P0.begin = function (o) {
    b0.call(this, o); if (!o.net) return; const n = (o.foes || []).length + 1, at = TT.flatGrid(o.g || 0, n); Object.assign(this, { mg: o.g || 0, seat: o.seat || 0, auth: o.auth ? 1 : 0, mail: [], broken: new Set(), gones: [], gt: 0, mout: 0, sent: 0, heard: 0, order: null, late: {}, round: max(F.OUT, 36 / max(1, n - 1)), lastG: '', luckAt: 130, s: at[1] }); this.outAt = this.outT = this.round + 6; this.p.x = this.p.px = at[0];
    this.foes.forEach((r, i) => { const q = o.foes[i], a = TT.flatGrid(q.g, n); Object.assign(r, { g: q.g, seat: q.seat, bot: q.bot ? 1 : 0, pup: q.pup ? 1 : 0, s: a[1], x: a[0], tx: a[0], xt: 0, ask: 0, size: F.WIDE(r.kind), smash: 0, fly: 0, eat: 6.6 * share(this.lv) * [1.15, .8, 1, .6, .9][i % 5], net: { t: 0, s: a[1], x: a[0], h: 0, v: this.base, vx: 0 } }); });
  };
  P0.who = function (g) { return g === this.mg ? this : this.foes.find(r => r.g === g); };
  P0.post = function (k, o, r) { this.mail.push({ k, g: r ? r.g : this.mg, at: ms(this.t), o }); };
  /* when somebody went over the line, more exactly than one step */
  P0.over = function (r) { return ms(this.t - (r.s - this.goal) / max(1, r.v)); };
  /* ---- the lane is the same everywhere: every thing that belongs to it has a number. When time stood still for me, what is put down from now on is in step with the others again; what a friend has broken is not there */
  const m0 = P0.mark; P0.mark = function (q) { m0.call(this, q); if (!this.net) return; const lag = this.t - this.c; if (lag > .001) q.ph += lag * (q.w === undefined ? 1 : q.w); if (this.broken.has(q.no)) q.gone = 1; };
  const w0 = P0.row; P0.row = function () { w0.call(this); if (this.net && this.P === 'luck' && this.at > this.luckAt && !this.sw.plain) { this.luckAt = this.at + this.q.r(190, 300); const L = F.UPS.filter(k => k !== 'heart'); this.add('up', this.at - 3, clamp(this.lane + this.q.r(-1.5, 1.5), -2.6, 2.6), { hw: .42, hl: .42, u: L[Math.floor(this.q() * L.length)] }); } };
  const e0 = P0.e; P0.e = function (t, o) { if (this.net && o && o.no && (t === 'smash' || t === 'broke')) this.gones.push(o.no); e0.call(this, t, o); };
  /* things that are broken on another phone, or by me on the lane of the computer runners */
  P0.breaks = function (a, r) {
    if (this.broken.size < 6000) for (const n of a) this.broken.add(n); let near = 0; for (const G of r ? [this, this.BL] : [this.BL]) if (G) for (const q of G.L) if (q.no && !q.gone && this.broken.has(q.no)) { q.gone = 1; if (G === this && near < 4 && q.s - this.s < 15) { near++; const o = this.pose(q, this.c, {}); this.e('rsmash', { k: q.k, x: o.hw > 1.5 ? r.x : o.x, s: q.s, z: q.z }); } }
  };
  /* ---- the news: one runner as whole numbers. r = one of the computer's, otherwise my own */
  P0.pack = function (r) {
    const p = this.p, M = this.M, on = this.on, a = r ? [r.g, 0, r.s, r.x, r.h, r.v, r.vx, 0, Math.floor(r.n), r.size] : [this.mg, 0, this.s, p.x, p.h, this.v, p.vx, (M.fly || p.glide ? 1 : 0) | (M.smash ? 2 : 0), this.snacks, this.size / F.R], v = r || { hurt: this.slow, safe: p.safe, boost: this.boost, sk: this.sk, skK: this.skK, star: on.star, shield: on.shield, chili: on.chili, grow: on.grow, tiny: on.tiny, wings: on.wings, ghost: on.ghost, peas: on.peas, pal: on.pal, magnet: on.magnet, air: p.air, a0: p.a0, big: p.big };
    for (let i = 2; i < 7; i++) a[i] = whole(a[i] * 100); a[1] = whole(this.t * 1000); a[9] = whole(a[9] * 100); a.push(v.sk > 0 ? SK.indexOf(v.skK) + 1 : 0); FL.forEach((k, i) => { if (v[k] > .005 && !(KEEP[k] && k !== 'shield' && !(v.air > 0))) a.push(i, whole(min(v[k], 600) * 100)); }); return a;
  };
  /* everybody this phone is responsible for */
  P0.packs = function () { const L = [this.pack()]; for (const r of this.foes) if (!r.pup) L.push(this.pack(r)); return L; };
  /* takes in one such list. now = the clock that all phones share, seat = who has sent it (only the phone that keeps the room knows). What cannot be, or is older than what is known already, is dropped */
  P0.read = function (a, now, seat) {
    if (!Array.isArray(a) || a.length < 11 || a.length > 60 || !a.every(num)) return false; const r = this.who(a[0]); if (!r || r === this || seat !== undefined && r.seat !== seat || seat === undefined && !r.pup) return false; const t = a[1] / 1000, p = r.net; if (t > now + 1.5 || t < -1 || r.pup && p && t <= p.t) return false; this.heard = this.t;
    /* somebody whose line was gone is back */ if (!r.pup) { r.pup = 1; r.bot = 0; r.xt = 0; } const late = clamp(now - t, 0, .5), hurt = r.hurt, sk = r.sk, n = r.net = { t, s: clamp(a[2] / 100, 0, 1e4), x: clamp(a[3] / 100, -W, W), h: clamp(a[4] / 100, 0, 4), v: clamp(a[5] / 100, 0, 60), vx: clamp(a[6] / 100, -25, 25) }; if (r.out) return true;
    r.fly = a[7] & 1; r.smash = a[7] & 2 ? 1 : 0; if (!r.fin) r.n = clamp(a[8], 0, 9999); r.size = clamp(a[9] / 100, .4, 2.6); for (const k of FL) r[k] = 0; for (let i = 11; i + 1 < a.length; i += 2) { const k = FL[a[i]], v = max(0, a[i + 1] / 100); if (k) r[k] = KEEP[k] ? v : max(0, v - late); }
    const k = SK[a[10] - 1]; if (!k) r.sk = 0; else if (r.sk > 0) { if (!(sk > 0) || r.skK !== k) { r.skK = k; r.skT = late; this.e('rskill', { i: r.i, k, x: n.x, s: n.s }); if (k === 'lane') for (const G of [this, this.BL]) if (G) for (let i = 0; i < 4; i++) G.add('pad', n.s + 3 + i * 4.8, clamp(n.x, -2.4, 2.4), { hw: .85, hl: .75, mild: 1 }); } }
    if (r.hurt > .2 && !(hurt > 0)) this.e('rhit', { i: r.i, x: n.x, s: n.s, how: 'far', by: -1 }); if (abs(n.s + n.v * late - r.s) > 9) { r.s = n.s + n.v * late; r.x = n.x; r.v = n.v; } return true;
  };
  /* a runner from afar, once for every step: on with its speed, and towards the last news. Never backwards; without news it gets slower and stands still */
  P0.follow = function (r, dt) {
    const p = r.net, hop = r.air > 0; for (const k of FL) if (!KEEP[k] && r[k] > 0) r[k] = max(0, r[k] - dt); if (r.sk > 0) r.skT += dt; if (r.out) { r.gone = (r.gone || 0) + dt; r.v = damp(r.v, 0, 2.5, dt); r.s += r.v * dt; return; }
    const age = this.t - p.t, d = clamp(age, 0, .45); if (age > 1.1) { p.v = damp(p.v, 0, 1.6, dt); p.vx = damp(p.vx, 0, 4, dt); p.s = r.s; p.x = r.x; p.t = this.t - 1.1; }
    const s = r.s + p.v * dt, go = clamp(s + (p.s + p.v * d - s) * (1 - exp(-7 * dt)) - r.s, 0, (p.v * 1.6 + 6) * dt), x = r.x + p.vx * dt; r.s += go; r.v = damp(r.v, go / dt, 12, dt); r.x = clamp(x + (p.x + p.vx * d - x) * (1 - exp(-9 * dt)), -W + .4, W - .4); r.vx = p.vx;
    if (hop && !(r.air > 0)) p.h = 0; const u = r.air > 0 ? 1 - r.air / (r.a0 || F.AIR) : 0, h = r.air > 0 ? 4 * u * (1 - u) * (r.big || 1) : p.h; r.h = damp(r.h, h, 26, dt); if (!h && r.h < .02) r.h = 0; if (this.goal && !r.fin && !r.xt && r.s >= this.goal) r.xt = this.over(r);
  };
  /* my own runner and one from afar touch: only my side of it, the other phone does its own */
  P0.meet = function (r) {
    const p = this.p, M = this.M; if (this.dead || r.out || r.h > .5 || p.h > .5 || M.ghost || r.ghost > 0) return; const R = this.size, dx = p.x - r.x || .01, k = R + .38 * r.size - hyp(dx, r.s - this.s); if (k <= 0) return; if (r.smash && !r.fly && !M.smash && this.struck('bowl', r, r.x)) return; if (M.fly || r.fly || M.smash) return;
    const n = sgn(dx), m = this.part(r); p.x = clamp(p.x + n * k * m, -W + R, W - R); if (!(r.kt > this.t)) { r.kt = this.t + .5; p.vx += n * 5 * m; this.prick(r); this.shove(r); }
  };
  /* somebody has hit me: the same protection as with things that stand in the way. Every skill protects as long as it runs, not only those that break things, the short ones for almost three seconds; and nobody is hit twice within four seconds (calm) */
  P0.struck = function (how, r, x) {
    const p = this.p, M = this.M; if (this.dead || p.safe > 0 || M.ghost || M.fly || M.smash || this.high) return false; if (this.on.shield > 0) { this.on.shield = 0; p.safe = 1.1; this.e('pop', { x: p.x, k: how }); return true; } if (this.sk > 0 && this.skK === 'lives') { p.safe = .45; this.boost = max(this.boost, .7); this.e('nine', { x: p.x, s: this.s }); return true; } if (this.t < this.calm) return false;
    /* a friend comes from behind, where nobody can see it: that costs less than a wall */ const n = this.rule === 'snack' ? min(LOOT, this.snacks) : 0; this.calm = this.t + 4; this.dent(1); if (num(x)) p.vx = sgn(p.x - x || 1) * 6; this.snacks -= n; this.lost += n; this.e('hit', { k: how, by: r.i, x: p.x, qx: r.x, s: this.s, z: this.place(this.s), n: 0, lost: n }); this.post('struck', { by: r.g, how }); return true;
  };
  /* I bring somebody out of step (by = or another one from afar does it to a computer runner). A friend is only asked: that phone decides */
  const t0 = P0.trip; P0.trip = function (r, how, x, k, by) {
    if (!this.net) return t0.call(this, r, how, x, k); if (r.pup) { if (!(r.ask > this.t) && !(r.safe > 0) && !r.out && !r.fin) { r.ask = this.t + 1.2; this.post('trip', { to: r.g, how: how || 'lane', x: whole((x === undefined ? this.p.x : x) * 100) / 100 }); } return false; }
    const n = r.n; if (!t0.call(this, r, how, x, k)) return false; if (r.fin) r.n = n; if (by) { this.ev[this.ev.length - 1].by = by.i; this.post('struck', { by: by.g, how }, r); } return true;
  };
  /* ---- news of what has happened. true = the others should hear it too. seat = who has sent it, as in read */
  P0.hear = function (m, seat) {
    if (!m || typeof m !== 'object' || !m.o || typeof m.o !== 'object') return false; const o = m.o, r = this.who(m.g); if (!r) return false; if (m.k === 'out') return !this.auth && num(o.n) && this.oust(r, clamp(o.n | 0, 1, 6), !!o.q); if (r === this || !r.pup || seat !== undefined && r.seat !== seat) return false;
    if (m.k === 'trip') { const q = this.who(o.to); if (!q || q === r || !HOW.includes(o.how) || abs(q.s - r.s) > 34) return false; const x = num(o.x) ? clamp(o.x, -W, W) : undefined; if (q === this) this.struck(o.how, r, x); else if (!q.pup) this.trip(q, o.how, x, undefined, r); return true; }
    if (m.k === 'struck') { if (!HOW.includes(o.how)) return false; if (o.by === this.mg) this.e('got', { i: r.i, how: o.how, x: r.x, s: r.s }); return true; }
    if (m.k === 'smash') { if (!Array.isArray(o.a) || o.a.length > 80 || !o.a.every(n => num(n) && n > 0 && n < 2e4)) return false; this.breaks(o.a, r); return true; }
    if (m.k === 'finish') { if (!num(o.f) || !num(o.n) || o.f < 1 || o.f > this.t + 20 || this.goal && r.s < this.goal * .5) return false; r.fin = ms(o.f); r.n = clamp(o.n | 0, 0, 9999); this.e('rfin', { i: r.i }); return true; }
    return false;
  };
  /* ---- who is out. The phone that keeps the room looks who is last; the others hear it. r = this: me */
  P0.live = function () { const L = this.foes.filter(r => !r.out); if (!this.mout) L.push(this); return L; };
  P0.oust = function (r, n, quiet) {
    if (this.rule !== 'out' || (r === this ? this.mout : r.out)) return false; this.outs = max(this.outs, n); if (r === this) { this.mout = n; if (!this.dead) { this.dead = 1; this.e('outme'); this.e('over'); } } else { r.out = n; r.gone = 0; this.e('rout', { i: r.i, x: r.x, s: r.s, n: this.live().length, quiet }); }
    const L = this.live(); if (L.length === 1) { const w = L[0]; if (w !== this) w.won = 1; else if (!this.dead) { this.dead = this.won = 1; this.fin = ms(this.t); this.e('goal'); } } return true;
  };
  P0.judge = function () {
    if (this.rule !== 'out') return; const L = this.live(), e = this.round, k = max(0, Math.ceil((this.t - e - 6) / e)); this.outT = e * (k + 1) + 6 - this.t; if (!this.auth || L.length < 2) return; const go = (r, q) => { const n = this.outs + 1; this.post('out', q ? { n, q: 1 } : { n }, r === this ? null : r); this.oust(r, n, q); };
    if (this.t >= this.outAt) { this.outAt += e; go(L.reduce((a, r) => r.s < a.s ? r : a)); } /* only computer runners are left: they need not go on */ else if (L.every(r => r !== this && r.bot)) { L.sort((a, b) => a.s - b.s).slice(0, -1).forEach(r => go(r, 1)); L[L.length - 1].fin = ms(this.t); }
  };
  /* ---- the lane of the computer runners: the same one, but it reaches from the last to the first of them, and nothing that a player does to the time changes it. Its s = where the middle one of the players is: they stay near it */
  P0.lane2 = function (dt) {
    const L = this.foes.filter(r => (!r.pup || r.own) && !r.out); if (!L.length) return; let B = this.BL; if (!B) { B = this.BL = new Flat(Object.assign({}, this.o0, { foes: [], kind: '', perk: '', skill: '' })); B.broken = this.broken; for (const q of B.L) if (B.broken.has(q.no)) q.gone = 1; } let a = 1e9, b = -1e9; for (const r of L) { a = min(a, r.s); b = max(b, r.s); }
    B.t = B.c = this.t; B.rate = 1; const H = this.foes.filter(r => !r.bot && !r.out && !r.fin); if (!this.dead) H.push(this); const m = (H.length ? H : L).sort((x, y) => y.s - x.s)[((H.length || L.length) - 1) >> 1]; B.s = m.s; B.base = this.pace(m.s); B.v = H.length ? m.v : B.base; if (this.rule === 'snack' && this.t > F.TIME) B.v = B.base * max(.12, exp((F.TIME - this.t) * 1.6));
    let w = 0; for (const q of B.L) { if (q.vy) { if (!q.far && L.some(r => q.s - r.s < 13)) q.far = 1; if (q.far) q.s += q.vy * dt; } if (q.k === 'drop' && q.t0 === undefined && L.some(r => q.s - r.s < q.from)) q.t0 = B.c; if (q.gone || q.s + max(q.hl, q.k === 'arm' ? q.hw : 0) < a - 4.5) continue; B.L[w++] = q; } B.L.length = w; while (B.at < b + 34) B.row();
  };
  /* when the phone that keeps the room is silent for a while (somebody rings, the line is bad), all news stay away. Then this phone lets the others run on by itself, rather a bit too slowly, so that they need not go back when the news come in again; only the runner of that phone stands still, as it really does */
  const o0 = P0.others; P0.others = function (dt) {
    if (this.net) { const hush = !this.auth && this.t - this.heard > 1.6; for (const r of this.foes) { const own = hush && r.pup && r.seat ? 1 : 0; if (own && !r.own) Object.assign(r, { wait: 0, tx: r.x, mire: 1, smash: 0, fly: 0, size: F.WIDE(r.kind) }); if (own && this.t - this.heard < 12) r.mire = min(r.mire, .86); r.own = own; } this.lane2(dt); } o0.call(this, dt);
  };
  /* ---- time. All phones have the same clock; when this one was asleep, it goes on where the others are. The computer's runners have run on meanwhile */
  P0.skip = function (t) { const d = t - this.t; if (!(d > 0)) return; this.t = this.heard = t; this.c += d; while (this.outAt <= t) this.outAt += this.round; for (const r of this.foes) if (!r.pup && !r.out && !r.fin) r.s += this.pace(r.s) * .85 * d; };
  /* who is far behind the first of the friends gets a little faster; in the race for snacks everybody is drawn a little to the middle, so that friends see each other */
  P0.pull = function () { const L = this.foes.filter(r => !r.bot && !r.out && !r.fin); if (!L.length) return 1; if (this.rule === 'snack') return 1 + clamp((L.reduce((a, r) => a + r.s, this.s) / (L.length + 1) - this.s) * .01, -.05, .08); return 1 + clamp((L.reduce((a, r) => max(a, r.s), 0) - this.s - 4) * .004, 0, .08); };
  const f0 = P0.fx; P0.fx = function (dt) { f0.call(this, dt); if (this.net) this.M.v *= this.pull(); };
  /* tells the others who is through and what is broken */
  P0.through = function () {
    const end = this.rule === 'snack' && this.t >= F.TIME; if (this.won && !this.sent) { this.sent = 1; this.post('finish', { f: this.fin || F.TIME, n: this.snacks }); } for (const r of this.foes) if (!r.pup && !r.sent && (r.fin || end && !r.out)) { r.sent = 1; if (end) r.fin = F.TIME; this.post('finish', { f: r.fin, n: Math.floor(r.n) }, r); }
    if (this.gones.length && this.t >= this.gt) { this.gt = this.t + .1; const a = this.gones.splice(0, 80); if (this.BL) this.breaks(a); this.post('smash', { a }); }
  };
  const s0 = P0.step; P0.step = function (dt) { s0.call(this, dt); if (this.net) this.through(); };
  /* once for every step after my own runner is through */
  P0.rest = function (dt) { this.t += dt; this.c += dt; if (this.rule === 'snack') this.left = max(0, F.TIME - this.t); this.others(dt); this.judge(); this.through(); };
  /* ---- somebody has gone: the computer goes on with that runner */
  P0.adopt = function (r) { if (!r || r === this || !r.pup) return false; for (const k of FL) if (k !== 'hurt') r[k] = 0; Object.assign(r, { pup: 0, own: 0, bot: 1, net: null, size: F.WIDE(r.kind), smash: 0, fly: 0, h: 0, wait: 0, mire: 1, tx: r.x, safe: 1, sent: r.fin ? 1 : 0 }); return true; };
  P0.adoptAll = function () { this.auth = 1; while (this.outAt <= this.t + 1) this.outAt += this.round; for (const r of this.foes) this.adopt(r); };
  /* ---- places. Who has the same as another one: the smaller number at the start is in front, on every phone */
  const r0 = P0.rank; P0.rank = function () {
    if (!this.net) return r0.call(this); if (this.order) return this.order.indexOf(this.mg) + 1; let n = 1; const f = this.fin; for (const r of this.foes) { const q = r.fin || r.xt; if (this.rule === 'snack') { const d = Math.floor(r.n) - this.snacks; if (d > 0 || !d && r.g < this.mg) n++; } else if (this.rule === 'out') { if (this.mout ? !r.out || r.out > this.mout : !r.out && r.s > this.s) n++; } else if (q ? !f || q < f || q === f && r.g < this.mg : !f && r.s > this.s) n++; } return n;
  };
  const l0 = P0.list; P0.list = function () {
    if (!this.net) return l0.call(this); const me = { me: 1, g: this.mg, s: this.s, fin: this.fin, n: this.snacks, out: this.mout }, A = [me, ...this.foes], O = this.order; for (const r of A) r.est = this.late[r.g] || r.fin || r.xt || this.t + max(0, (this.goal || this.s) - r.s) / max(4, this.base * .95);
    const key = this.rule === 'snack' ? r => -Math.floor(r.n) : this.rule === 'out' ? r => r.out ? 1e6 - r.out * 1e3 : -r.s : r => r.fin || r.xt || 1e4 + r.est; return A.sort((a, b) => O ? O.indexOf(a.g) - O.indexOf(b.g) : key(a) - key(b) || a.g - b.g);
  };
  /* the race is over for everybody: the order for which the points were given. T = the guessed times of those who were still under way, 0 for the others: such a time stays as it is, so that it fits to the place */
  P0.close = function (L, T) {
    if (this.order || !Array.isArray(L) || L.length !== this.foes.length + 1 || !L.every(g => this.who(g)) || new Set(L).size !== L.length) return; this.order = L.slice(); if (Array.isArray(T) && T.length === L.length) L.forEach((g, i) => { if (num(T[i]) && T[i] > 0 && T[i] < 1e4) this.late[g] = T[i]; });
  };
})(typeof window !== 'undefined' ? window : globalThis);
