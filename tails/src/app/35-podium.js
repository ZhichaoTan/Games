/* The winners' stand after a race against others: a quick white blink, the first three hop up one after the other, a short fanfare, confetti; then the card with the results comes up below or beside it.
   The race scene makes it (34-race.js, results()); from then on only this draws. All places here are in the stand's own space: x to the right of the picture, z to the camera, the middle of the stand at 0, 0. */
(function () {
  'use strict';
  const { clamp, lerp, damp, sstep } = TT, G = TT.G, h = TT.h, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, R = Math.random, rr = TT.rr, calm = matchMedia('(prefers-reduced-motion: reduce)'), WAYS = { '': 1, out: 1, crown: 1, snack: 1, team: 1, potato: 1 };
  /* the steps: the first in the middle, the second on the left, the third on the right (x, height). SPOT = the others, beside the stand and further back. MINE = your own animal when it is not among the first three: in front, nearer to the camera */
  const STEP = [[0, .68], [-1.155, .50], [1.155, .36]], SPOT = [[-2.2, -1.2], [2.25, -1.35], [-2.95, -.3], [3.05, -.5], [-3.6, -1.8], [3.7, -1.9]], MINE = [2.12, 1.2], AHEAD = 14, CUP = [.42, .42, .36];
  /* when each of the three takes off, how long it flies, how high: the first lands with the last note of the fanfare */
  const GO = [[1.06, .54, .95], [.42, .40, .55], [.02, .38, .50]], LAND = 1.6, CONF = [[1.25, .30, .22], [1.3, .85, .20], [.35, .95, .40], [.25, .65, 1.25], [1.2, .45, .85], [1.15, 1.12, 1.0]], CONN = [[1.35, 1.0, .35], [.40, .48, 1.5], [.95, .45, 1.45], [.35, .95, 1.4], [1.35, .55, 1.1], [1.2, 1.2, 1.4]];
  const turnTo = (a, b) => ((b - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI, snd = (n, o) => { if (TT.Snd) TT.Snd.play(n, o || {}); }, voice = (k, w, v) => { if (TT.Snd) TT.Snd.voice(k, w, { v }); };
  /* what this ceremony and the flat one (47-flatpodium.js) share: the layer that takes the tap, the card with the results, things that happen once */
  class Stand {
    constructor(sc, o, show) { this.sc = sc; this.o = o; this.open = show; this.u = 0; this.done = 0; this.said = {}; }
    once(n, t, f) { if (!this.said[n] && this.u >= t) { this.said[n] = 1; f(); } }
    /* a tap or a key goes on to the card; the tap that does it presses nothing on the card */
    layer() { this.el = h('div#pod', { on: { pointerdown: e => { e.preventDefault(); this.down = 1; if (this.u > .35) this.card(); }, pointerup: () => { this.down = 0; }, pointercancel: () => { this.down = 0; } } }); TT.UI.$('#ui').append(this.el); this.key = e => { if (!e.repeat && this.u > .35) this.card(); }; addEventListener('keydown', this.key); }
    /* the card comes by itself when its time is there; a moment later it can be pressed */
    clock() { if (this.u >= this.at) this.card(); if (this.done && this.el && !this.down && this.u > this.done + .4) this.unlayer(); }
    card() { if (this.done) return; this.done = this.u; removeEventListener('keydown', this.key); const sc = this.sc; if (sc.gone) return; this.open(); const b = sc.box; if (b && b.el) b.el.classList.add('pods'); if (sc.net && sc.relist && b && b.update) b.update(sc.relist()); }
    unlayer() { if (this.el) { this.el.remove(); this.el = null; } }
    leave() { removeEventListener('keydown', this.key); this.unlayer(); this.done = this.done || 1; }
    /* how far down the card begins on the screen */
    up(card) { const e = card.offsetParent; return e && e !== document.body ? e.getBoundingClientRect().top : 0; }
  }
  Object.assign(TT, { Stand }); Object.assign(Stand, { GO, LAND, calm, snd, voice });
  /* where the stand is and how far it is turned: on the road that runs on behind the line, which is flat and straight; turned to the sun as far as it looks natural. mine < 0: the own animal is not among the first three */
  const site = (V, mine) => {
    const T = V.T, s = Math.min(T.len + AHEAD, T.s1 - 30), F = T.frame(s, {}), L = V.W.light.sun, sun = Math.atan2(L[0], L[2]), a0 = turnTo(F.yaw, sun), back = abs(a0) > 1.75, a = back ? turnTo(F.yaw + PI, sun) : a0, room = Math.min(1.1, F.hw - 2.7), most = Math.asin(clamp((F.hw - .6 + room) / (mine < 0 ? 12.2 : 9.8), 0, .52)), A = clamp(a * .62, -most, most), sd = Math.sign(A) || 1, phi = (back ? PI : 0) + A * .7, az = A * .3, yaw = F.yaw + phi;
    return { s, phi, az, x0: (back ? -1 : 1) * sd * room * Math.min(1, abs(A) / .2), yaw, sun: turnTo(yaw + az, sun), back, dbg: 'sun ' + a0.toFixed(2) + (back ? ' back' : '') + ' turned ' + A.toFixed(2) + ' of ' + most.toFixed(2) };
  };
  class Podium extends Stand {
    static fits(sc, o) { return !!(sc.mode === 'race' && WAYS[sc.rule || ''] && !o.boss && o.list && o.list.length > 1 && !calm.matches && G.V.things.has('podium')); }
    constructor(sc, o, show) {
      super(sc, o, show); const V = G.V, T = this.T = V.T, race = sc.race; this.k = 0;
      this.rank0 = this.rank(o.list); this.mine = this.rank0.indexOf(race.R[0]); const at = site(V, this.mine); Object.assign(this, { s: at.s, phi: at.phi, az: at.az, x0: at.x0, yaw: at.yaw, sun: at.sun, dbg: at.dbg + ' x ' + at.x0.toFixed(2) });
      this.P = T.pos(this.s, this.x0, 0, {}); this.M = TT.turnM(this.yaw, 0, 0, new Float32Array(9)); this.M2 = new Float32Array(9); if (!at.back) this.behind();
      /* the ground under the animals: the road, or the top of a step. The runners of the race are left alone, for the ceremony everybody gets a fresh one: awake, clean, of its own size */
      const self = this; this.T2 = Object.create(T); this.T2.pos = function (s, x, y, q) { const p = T.pos(s, x, y, q); p.y += self.lift(s, x); return p; };
      this.Q = race.R.map((r, i) => { const n = new TT.Runner({ id: i, kind: r.kind, coat: r.coat, team: r.team }); n.show = { turn: this.phi, v: 0, look: [0, 0], happy: 1, wag: 1, pant: .5, mouth: 0, sit: 0, y: 0, chart: 0 }; const q = { r: n, A: V.actors[i], id: i, me: i === 0, x: 0, y: 0, z: 0, step: -1, a: 0, hop: null, joy: R() * 2, sit: 0, look: [0, 0], lt: 0, t: R() * 9 }; if (q.A) this.fresh(q.A); return q; }); this.RR = this.Q.map(q => q.r);
      this.place(this.rank0, 1); this.at = this.mine >= 0 ? 2.45 : 1.25;
      /* what is left of the race on the screen goes; its sounds and pieces stay away, only what friends have to hear is sent on */
      V.puffs.clear(); if (V.chips) V.chips.clear ? V.chips.clear() : V.chips.L.length = 0; V.eats.length = 0; V.hold = 0; V.c.shake = 0; for (const m of V.ovU.uMud.value) m.w = 0; V.ovU.uHot.value = V.ovU.uSleep.value = 0; for (const p of V.trails.P) p.L.length = 0; if (V.gateG) V.gateG.visible = false;
      sc.happen = e => { if (sc.net) sc.net.event(sc, e); }; for (const q of T.things) if (abs(q.s - this.s) < 34 && q.s > T.len - 12) q.shape = null;
      this.eye = (c, V2, dt) => this.cam(c, V2, dt); this.C = null; V.flash(1, 1, .98, 1); snd('podium', { v: .95 }); snd('flash', { v: .8, at: LAND + .1 - .88 });
      this.layer();
    }
    /* the first three first; in a team race those of the team that has won */
    rank(L) { const t = this.o.team; if (!t) return L.slice(0, 3); const w = t.won ? t.me : 1 - t.me; return L.filter(r => r.team === w).slice(0, 3); }
    /* gives everybody a place; whoever has another one than before hops there */
    place(three, first) {
      const used = [], own = this.Q[0]; three.forEach((r, k) => { const q = this.Q[r.id]; if (!q) return; used.push(q); this.go(q, k, STEP[k][0], STEP[k][1], .02, STEP[k][0] * -.09, first); }); let n = 0;
      for (const q of this.Q) { if (used.includes(q)) continue; if (q === own) this.go(q, -1, MINE[0], 0, MINE[1], -.42, first); else { const p = SPOT[n++ % SPOT.length]; this.go(q, -1, p[0], 0, p[1], -p[0] * .13, first); } }
    }
    go(q, step, x, y, z, a, first) {
      if (first) { q.a = a; q.x = x; q.y = y; q.z = z; q.step = step; if (step >= 0) { const g = GO[step]; q.y = 0; q.z = -1.5; q.hop = { t: -g[0], d: g[1], h: g[2], x0: x, y0: 0, z0: -1.5, x, y, z }; } return; }
      const at = q.hop || q; if (q.step === step && abs(at.x - x) + abs(at.z - z) < .1) return; q.step = step; q.a = a; q.hop = { t: -.12 * Math.max(0, step), d: .55, h: .75, x0: q.x, y0: q.y, z0: q.z, x, y, z };
    }
    /* the camera looks back along the track, the view is made for looking ahead: once, everything that lies behind the line is put out, near things in full, far ones light */
    behind() {
      const V = G.V, s = this.s, far = V.q.far, P = V.props; V.ground.show(s - far - 16, s + 40); V.water.show(s - far - 16, s + 40); if (P.halos) P.halos.show(s, far, 30);
      for (const n in P.sets) { const L = P.sets[n]; let a = 0, b = 0; for (let i = L.S.length - 1; i >= 0; i--) { const d = s + 12 - L.S[i]; if (d < -7) continue; if (d > far + 14 || d > L.max) break; const B = d < L.near ? L.n : L.f, k = d < L.near ? a++ : b++; if (k < B.cap) B.a.set(L.A.subarray(i * 16, i * 16 + 16), k * 16); } L.n.count(Math.min(a, L.n.cap)); L.f.count(Math.min(b, L.f.cap)); }
      V.ground.show = V.water.show = P.show = () => {}; this.kept = [V.ground, V.water, P];
    }
    /* takes everything off an animal that the race has put on it, except its clothes */
    fresh(A) { Object.assign(A, { big: 1, sq: 1, sqv: 0, glow: 0, rest: 0, face: 0, lean: 0, pit: 0, bubA: 0, whA: 0, shT: 0, snz: 0, rol: 0, rol2: 0, thin: 1, fd: 1, look: [0, 0] }); if (A.bub) A.bub.visible = false; if (A.whl) A.whl.visible = false; A.an.u.uStain.value.w = 0; A.an.fade(1); }
    /* track <-> stand */
    out(q) { const c = cos(this.phi), s = sin(this.phi); q.r.ps = q.r.s = this.s - q.x * s + q.z * c; q.r.px = q.r.x = this.x0 - q.x * c - q.z * s; }
    lift(s, x) { const c = cos(this.phi), n = sin(this.phi), d = s - this.s; x -= this.x0; const lx = -(x * c + d * n), lz = d * c - x * n; if (abs(lz) < .74) for (const p of STEP) if (abs(lx - p[0]) < .578) return p[1]; return 0; }
    /* a place of the stand in the world */
    wd(x, y, z, o) { const c = cos(this.yaw), s = sin(this.yaw), P = this.P; o = o || {}; o.x = P.x + x * c + z * s; o.y = P.y + y; o.z = P.z - x * s + z * c; return o; }
    /* with friends the last ones still run: when the first three change, they change places */
    again(dt) { this.n2 = (this.n2 || 0) + dt; if (this.n2 < .4 || this.fixed) return; this.n2 = 0; const L = this.sc.relist(), t = this.rank(L), was = this.Q.filter(q => q.step >= 0).sort((a, b) => a.step - b.step); if (L.every(r => r.finish || r.out)) this.fixed = 1; if (this.u < LAND + .1 && t.some((r, i) => !was[i] || was[i].id !== r.id)) { this.fixed = 0; return; } if (t.length !== was.length || t.some((r, i) => was[i].id !== r.id)) this.place(t); }
    draw(dt) {
      const V = G.V, u = this.u += dt; if (u < .3) V.ovU.uFlash.value.w = Math.pow(clamp(1 - u / .26, 0, 1), 1.6); if (this.sc.net) this.again(dt); this.party(u, dt); for (const q of this.Q) this.act(q, dt); this.night(u, dt); this.clock();
      const T1 = V.T; V.T = this.T2; V.frame(null, 1, dt, { runners: this.RR, camera: this.eye, camS: this.s - 16 }); V.T = T1;
    }
    /* the winner wears the Galaxy coat: night falls over the stand, the wings open when it lands, and its constellation comes up behind it */
    night(u, dt) {
      const V = G.V, D = V.dusk; if (!D) return; const w = this.Q.find(q => q.step === 0), on = !!(w && w.A && w.A.star); for (const q of this.Q) q.r.show.wing = on && q === w && !q.hop && u > LAND ? 1 : 0;
      if (on && V.h) { const A = w.A, a = V.where(A.wx, A.wy + (TT.TALL[w.r.kind] || 1.2) * .8, A.wz), k = V.cam.projectionMatrix.elements[5] / Math.max(2, a.d), h = Math.min(1.05 * k, .42); D.of(w.r.kind, TT.T.of(TT.STARS[w.r.kind]), A.star.hue); D.put(a.x / V.w * 2 - 1, Math.min(1 - a.y / V.h * 2 + h * .75, .97 - h), h, a.d + 1.7, -.3); this.once('fall', LAND + .5, () => D.star(.5, .7)); }
      D.step(dt, on && u > .3, { bugs: this.P.y });
    }
    /* confetti, light, voices */
    party(u, dt) {
      const V = G.V, gx = V.dusk && this.Q.find(q => q.step === 0 && q.A && q.A.star), lit = !!gx, tints = lit ? CONN.map(c => gx.A.star.hue.light(c)) : undefined; this.once('land', LAND, () => { for (const d of [-1, 1]) { const p = this.wd(d * 2.3, .7, .5); for (const [n, v, up] of [[26, 5.4, 1.35], [20, 2.4, 1.0]]) V.confetti(p, n, { v: 1.7, up, vx: -d * cos(this.yaw) * v, vz: d * sin(this.yaw) * v, g: 6.5, flut: 1.1, life: 3.2, w: .4, sc: 1, ...(tints ? { tints } : {}) }); V.sparks(p, 9, { v: 4.2, up: 2.2, life: 1.3 }); } snd('confetti', { v: .9 }); snd('cheer', { v: .6 }); const w = this.Q.find(q => q.step === 0); if (w) voice(w.r.kind, 'win', w.me ? 1 : .8); if (lit) snd('stars', { v: .5 }); }); this.once('flash', LAND + .12, () => V.flash(1, 1, 1, .42)); this.once('mine', 1.95, () => { if (this.mine < 0) voice(this.Q[0].r.kind, 'happy', .9); });
      const c = this.wd(CUP[0], STEP[0][1] + 1.0 * CUP[2], CUP[1] + .1); if (V.puffs && R() < dt * 2.4) V.puffs.add({ x: c.x + rr(-.16, .16), y: c.y + rr(-.12, .10), z: c.z, s: [.05, .17], c: [2.0, 1.7, .95], a: 1, life: .42, i: 2, vr: 1.5, add: 1 });
      const m = this.Q[0]; if (m.step >= 0 && !m.hop && m.A && R() < dt * (u < 5 ? 2.6 : .7)) V.puffs.add({ x: m.A.wx + rr(-.4, .4), y: m.A.wy + .9 * (TT.TALL[m.r.kind] || 1.2), z: m.A.wz + rr(-.2, .2), vy: .75, vx: rr(-.2, .2), s: [.10, .25], c: [1.5, .40, .48], a: 1, life: 1.2, i: 4, rot: rr(-.3, .3), add: .5 });
      /* a few more come down slowly */
      if (V.chips && u > LAND && u < 9) { this.k += dt * (u < 5 ? 13 : 4) * V.q.fx; while (this.k > 1) { this.k--; const x = rr(-2.7, 2.7), z = rr(-1.2, 1.5), p = this.wd(x, 3.6, z), q = this.wd(x, 0, z); let y0 = q.y; if (abs(z) < .7) for (const s of STEP) if (abs(x - s[0]) < .57) y0 += s[1]; V.chips.add('bit_cloth', { x: p.x, y: p.y, z: p.z, vx: rr(-.3, .3), vz: rr(-.3, .3), vy: -.6, g: 3, flut: rr(.8, 1.25), sc: rr(.6, 1.05), life: 5.2, y0, tint: (tints || CONF)[Math.floor(R() * CONF.length)] }); } }
    }
    /* what one animal does */
    act(q, dt) {
      const s = q.r.show, H = q.hop; q.t += dt; let up = 0, air = 0; s.turn = this.phi + q.a;
      if (H) { H.t += dt; const k = clamp(H.t / H.d, 0, 1); if (H.t > 0) { q.x = lerp(H.x0, H.x, k); q.z = lerp(H.z0, H.z, k); q.y = lerp(H.y0, H.y, k) + H.h * 4 * k * (1 - k); air = 1; } if (k >= 1) { q.hop = null; q.x = H.x; q.y = H.y; q.z = H.z; q.joy = q.step === 0 ? .10 : .5; q.n = 0; if (q.A) q.A.sqv = -3.4; G.V.dust(this.wd(q.x, q.y + .02, q.z), 7, { k: .62, a: .34, c: [.95, .92, .86] }); snd('land', { v: .5 }); if (q.step > 0) voice(q.r.kind, 'happy', .55); } }
      else { /* hops of joy: the first more often and higher, once right round; the others now and then */
        q.joy -= dt; if (q.joy < 0 && !q.jp) { const w = q.step === 0; q.n = (q.n || 0) + 1; q.jp = { t: 0, d: w ? .46 : .36, h: w ? .34 : q.me ? .20 : rr(.12, .20), spin: w && q.n === 2 ? 1 : 0 }; q.sit = 0; }
        if (q.jp) { const J = q.jp; J.t += dt; const k = clamp(J.t / J.d, 0, 1); up = J.h * 4 * k * (1 - k); if (J.spin) s.turn += 2 * PI * sstep(0, 1, k); if (k >= 1) { q.jp = null; if (q.A) q.A.sqv = -1.6; q.joy = q.step === 0 ? (q.n < 3 ? .10 : q.n % 2 ? rr(1.6, 2.6) : .08) : q.me ? rr(.9, 1.8) : rr(1.4, 3.8); if (q.step !== 0 && R() < .3) q.sit = 1; if (R() < (q.step === 0 ? .55 : q.me ? .4 : .25)) { q.wv = 1.5; q.ws = R() < .5 ? 1 : -1; q.joy = Math.max(q.joy, 1.7); } } }
      }
      if ((q.lt -= dt) < 0) { q.lt = rr(1, 2.4); const c = R(); q.look = q.step === 0 ? [rr(-.35, .35), rr(-.1, .05)] : c < .45 ? [0, -.05] : [clamp((q.x > 0 ? 1 : -1) * rr(.25, .6) * (q.step > 0 ? .8 : 1), -.7, .7), -.12]; }
      if (q.A) { q.wv = Math.max(0, (q.wv || 0) - dt); const p = q.A.ps; p.pawSide = q.ws || 1; p.paw = H || q.jp ? 0 : sstep(0, .22, q.wv) * sstep(1.5, 1.28, q.wv); }
      if (!q.lk) q.lk = [0, 0]; q.lk[0] = damp(q.lk[0], q.look[0], 6, dt); q.lk[1] = damp(q.lk[1], q.look[1], 6, dt); s.look = q.lk; s.sit = damp(s.sit, q.sit && !q.jp && !H ? 1 : 0, 7, dt); if (s.sit < .02) s.sit = 0; s.happy = damp(s.happy, air || up > .02 ? 1 : .45, 5, dt); s.wag = 1; s.pant = air || up > .02 ? .2 : .55 + .2 * sin(q.t * .9); s.mouth = air || up > .02 ? .5 : 0;
      this.out(q); s.y = Math.max(0, q.y - this.lift(q.r.s, q.r.x)) + up; if (H && H.t <= 0 && q.step >= 0) s.y = Math.max(0, sin(q.t * 9)) * .05;
    }
    /* the camera: finds the nearest place from which everybody who counts is inside the free part of the screen */
    cam(c, V, dt) {
      const por = V.asp < 1, box = this.sc.box, card = this.done && box && box.card, W = innerWidth, Hh = innerHeight, u = this.u; let r;
      if (!card || !card.offsetTop && por) r = por ? [-.97, -.68, .97, .52] : [-.9, -.86, .9, .82]; else if (por) r = [-.965, 1 - 2 * (card.offsetTop + this.up(card) - 6) / Hh, .965, 1 - 16 / Hh]; else r = [-1 + 24 / W, -.90, 2 * (card.getBoundingClientRect().left - 8) / W - 1, .94];
      const az = this.az - .09 * sstep(2.6, 0, u) * (this.az < 0 ? -1 : 1) + .03 * sin(u * .35), el = .085, fov = por ? 40 : 34, key = [r.map(q => q.toFixed(2)).join(), V.asp.toFixed(3), this.Q.map(q => q.step).join('')].join('|'); if (key !== this.key2) { this.key2 = key; this.goal = this.fit(r, az, el, fov, V.asp); }
      const g = this.goal, C = this.C || (this.C = Object.assign({}, g, { d: g.d * .93 })), k = 4.2; for (const n of ['x', 'y', 'd', 'cx', 'cy']) C[n] = damp(C[n], g[n], k, dt); const b = [sin(az) * cos(el), sin(el), cos(az) * cos(el)], p = this.wd(C.x + b[0] * C.d, C.y + b[1] * C.d, b[2] * C.d), t = this.wd(C.x, C.y, 0);
      c.position.set(p.x, p.y, p.z); c.up.set(0, 1, 0); c.lookAt(t.x, t.y, t.z); c.fov = fov; V.off[0] = C.cx; V.off[1] = C.cy; const P = this.P; V.things.put('podium', P.x, P.y, P.z, this.M, 1); this.wd(CUP[0], STEP[0][1] - .012, CUP[1], t); TT.turnM(this.yaw - .35, 0, 0, this.M2); V.things.put('cup1', t.x, t.y, t.z, this.M2, CUP[2]);
    }
    fit(r, az, el, fov, asp) {
      const th = Math.tan(fov * PI / 360), L = [], add = (x, z, w, y, hh) => { for (const a of [-w, w]) for (const b of [-.45, .5]) L.push([x + a, y, z + b], [x + a, y + hh, z + b]); }; add(-1.155, .15, .62, 0, .5); add(1.155, .15, .62, 0, .36);
      for (const q of this.Q) { const H = q.hop, x = H ? H.x : q.x, y = H ? H.y : q.y, z = H ? H.z : q.z; if (q.step >= 0 || q.me) add(x, z, .44, y, (TT.TALL[q.r.kind] || 1.2) + (q.step === 0 ? q.A && q.A.star ? .46 : .20 : .08)); } if (asp > 1 && !this.done) L.push([-1.6, 2.6, -.6], [1.6, 2.6, -.6]);
      const R3 = [cos(az), 0, -sin(az)], U = [-sin(el) * sin(az), cos(el), -sin(el) * cos(az)], B = [sin(az) * cos(el), sin(el), cos(az) * cos(el)], hx = (r[2] - r[0]) / 2, hy = (r[3] - r[1]) / 2; let x = 0, y = 1, d = 9; const at = (p, i) => { const px = p[0] - x, py = p[1] - y, pz = p[2], e = d - (px * B[0] + py * B[1] + pz * B[2]); return i ? (px * U[0] + py * U[1] + pz * U[2]) / (e * th) : (px * R3[0] + pz * R3[2]) / (e * th * asp); };
      for (let i = 0; i < 24; i++) { let a0 = 9, a1 = -9, b0 = 9, b1 = -9; for (const p of L) { const X = at(p, 0), Y = at(p, 1); a0 = Math.min(a0, X); a1 = Math.max(a1, X); b0 = Math.min(b0, Y); b1 = Math.max(b1, Y); } x += (a0 + a1) / 2 * d * th * asp / R3[0]; y += (b0 + b1) / 2 * d * th; const w = (a1 - a0) / 2 / hx, v = (b1 - b0) / 2 / hy; d = clamp(d * lerp(1, Math.max(w, v), .8), 3, 30); }
      /* room that is left over goes to the flags */
      { let b0 = 9; for (const p of L) b0 = Math.min(b0, at(p, 1)); y += clamp((b0 + Math.min(at([-1.6, 2.6, -.6], 1), b0 + 2 * hy)) / 2, 0, 1) * d * th; }
      return { x, y, d, cx: (r[0] + r[2]) / 2, cy: (r[1] + r[3]) / 2 };
    }
    leave() { super.leave(); const V = G.V; if (V.gateG) V.gateG.visible = true; for (const q of this.kept || []) delete q.show; }
    /* for the tools: where everybody is on the screen */
    say() { const V = G.V, H = V.h; const e = this.T, cp = V.cam.position, F = e.frame(this.s, {}); return this.dbg + ' left ' + this.sun.toFixed(2) + ' camera x ' + (-(cp.x - e.pos(this.s, 0, 0, {}).x) * cos(F.yaw) + (cp.z - e.pos(this.s, 0, 0, {}).z) * sin(F.yaw)).toFixed(1) + ' of ' + F.hw.toFixed(1) + ' d ' + this.C.d.toFixed(1) + ' | ' + this.Q.map(q => { const A = q.A, a = V.where(A.wx, A.wy + (TT.TALL[q.r.kind] || 1.2), A.wz), t = [a.x, a.y].map(Math.round).join(); return q.r.kind + (q.me ? '(me)' : '') + ' ' + (q.step + 1) + ' ' + t; }).join('  '); }
  }
  TT.Podium = Podium;
  /* made ready behind the curtain with everything else, so that the ceremony brings nothing new: the stand, and more confetti than a crash needs */
  const P = TT.View.prototype, prime = P.prime; P.prime = function (race) { if (race && race.R.length > 1 && !race.giant && this.things.has('podium')) { if (!this.dusk && this.actors.some(a => a.star)) { const at = site(this, 0), a = at.yaw + at.az; this.dusk = new TT.StarNight(this, [-sin(a), -cos(a)]); this.dusk.of('pig', '-'); } this.things.batch('podium', 1); this.things.batch('cup1', 1); const C = this.chips, m = C && !C.B.bit_cloth && C.kit('bit_cloth'); if (m) { const b = C.B.bit_cloth = new TT.Batch(m, 110, { sway: 0, noshade: 1 }); C.group.add(b.mesh); } } prime.call(this, race); };
})();
