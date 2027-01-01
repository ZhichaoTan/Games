/* The Galaxy coat in the flat race, the same moments as in the 3D view (gfx/81-starrush.js): light along the sides of the screen while the own runner speeds up, only for those who wear it; for everybody to see: a star chart that flashes on the ground, and a shooting star for every one that is passed.
   Only looks. The lane stays free: the light is outside of it or right at its edge. Everything soft is painted once (pic in 45-flatstar.js) and then only laid on. */
(function () {
  'use strict';
  const FA = TT.FlatArt, { clamp, lerp, damp, sstep } = TT, { hash, rr } = FA, { pic, soft, spark, lay, map, rgba } = FA.gx, Q = FA.dyed, LW = TT.FLAT.W, PI = Math.PI, T2 = PI * 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* the left side of the screen, 96 wide and 384 high, its lower end fits on its upper end: shadow at the edge, clouds of light, threads of light along the way one runs */
  const side = () => pic('side', 96, 384, (X, w, h) => {
    const g = X.createLinearGradient(0, 0, w, 0); for (const [k, a] of [[0, .86], [.22, .62], [.5, .24], [.78, .05], [1, 0]]) g.addColorStop(k, Q('rgba(18, 9, 62, ' + a + ')')); X.fillStyle = g; X.fillRect(0, 0, w, h); X.globalCompositeOperation = 'lighter';
    const wrap = f => { for (const o of [-h, 0, h]) f(o); }, C = ['#7a3cff', '#2a8dff', '#ff4fc4', '#8f52ff', '#2ac0ff', '#d64ee6'];
    for (let i = 0; i < 15; i++) { const x = hash(i * 3 + 1) * 20 - 8, y = (i + hash(i * 5) * .7) / 15 * h, a = 20 + hash(i * 7) * 22, b = 34 + hash(i * 9) * 54; X.globalAlpha = .42 + hash(i * 11) * .34; wrap(o => X.drawImage(soft(C[i % 6]), x - a, y + o - b, a * 2, b * 2)); }
    for (let i = 0; i < 30; i++) { const q = hash(i * 13 + 2), x = 1 + q * q * 66, y = hash(i * 17 + 5) * h, l = 40 + hash(i * 19) * 110, lw = .8 + hash(i * 23) * 1.7, c = Q(i % 3 ? C[i % 6] : '#dfe6ff'); X.globalAlpha = (1 - q * .8) * (i % 3 ? .9 : .7); wrap(o => { const s = X.createLinearGradient(0, y + o, 0, y + o + l); s.addColorStop(0, rgba(c, 0)); s.addColorStop(.75, rgba(c, 1)); s.addColorStop(1, rgba(c, 0)); X.fillStyle = s; X.fillRect(x - lw / 2, y + o, lw, l); }); }
  });
  const cap = () => pic('cap', 8, 96, (X, w, h) => { const g = X.createLinearGradient(0, 0, 0, h); for (const [k, c] of [[0, 'rgba(18, 9, 62, .80)'], [.3, 'rgba(60, 34, 160, .36)'], [.65, 'rgba(70, 50, 190, .10)'], [1, 'rgba(70, 50, 190, 0)']]) g.addColorStop(k, Q(c)); X.fillStyle = g; X.fillRect(0, 0, w, h); });
  /* the chart: a pool of night with rings, marks and a star of sixteen points */
  const chart = () => pic('chart', 320, 320, X => {
    X.translate(160, 160); const U = 152, g = X.createRadialGradient(0, 0, 0, 0, 0, U); for (const [k, c] of [[0, 'rgba(66, 30, 168, .74)'], [.5, 'rgba(44, 24, 140, .66)'], [.78, 'rgba(40, 84, 220, .66)'], [.94, 'rgba(70, 170, 255, .80)'], [.975, 'rgba(150, 220, 255, .85)'], [1, 'rgba(90, 160, 255, 0)']]) g.addColorStop(k, Q(c)); X.fillStyle = g; X.beginPath(); X.arc(0, 0, U, 0, 7); X.fill();
    const ring = (r, w, c) => { X.lineWidth = w; X.strokeStyle = Q(c); X.beginPath(); X.arc(0, 0, r * U, 0, 7); X.stroke(); }; ring(.965, 2.6, '#eaf4ff'); ring(.92, 1, '#a9d4ff'); ring(.74, 1.6, '#d9c8ff'); ring(.44, 1, '#c9a8ff');
    X.strokeStyle = Q('#c9e2ff'); for (let i = 0; i < 72; i++) { const a = i / 72 * T2, l = i % 6 ? .022 : .05; X.lineWidth = i % 6 ? 1 : 1.8; X.beginPath(); X.moveTo(sin(a) * .92 * U, cos(a) * .92 * U); X.lineTo(sin(a) * (.92 - l) * U, cos(a) * (.92 - l) * U); X.stroke(); }
    X.lineWidth = 1; X.strokeStyle = Q('rgba(226, 178, 255, .62)'); for (let j = 0; j < 2; j++) { X.beginPath(); for (let i = 0; i <= 16; i++) { const a = i * 7 / 16 * T2 + j * T2 / 32; X[i ? 'lineTo' : 'moveTo'](sin(a) * .74 * U, cos(a) * .74 * U); } X.stroke(); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * T2; lay(X, spark('#e6ecff'), sin(a) * .83 * U, cos(a) * .83 * U, i % 2 ? 9 : 14); }
  });
  class FlatRush {
    /* sc = the scene; mine = the own runner wears the coat */
    constructor(sc, mine) { this.sc = sc; this.mine = mine; this.k = this.run = this.beat = this.flow = this.rk = this.far = 0; this.S = []; this.M = []; this.B = []; }
    hit(k) { this.beat = max(this.beat, k); if (this.k < .35) this.run = 0; if (k >= .9) TT.starRide.sound('push'); }
    /* o = whose: the scene (my own) or somebody else; z = half its size in metres, d = how long, sg = with the constellation inside */
    seal(o, z, d, sg) { if (this.S.length > 5) this.S.shift(); const me = o === this.sc; this.S.push({ o, me, z, d, sg, t: 0, a: hash(this.S.length + this.flow) * 6, coat: o.coat, kind: o.kind }); }
    meteor(o, sd) { if (o === this.sc) TT.starRide.sound('fall'); if (this.M.length > 3) this.M.shift(); const me = o === this.sc; this.M.push({ x: me ? o.g.p.x : o.x, s: me ? o.g.s : o.s, sd, t: 0, coat: o.coat, me }); }
    stars(n, v) { const g = this.sc.g; for (let i = 0; i < n && this.B.length < 60; i++) { const a = Math.random() * T2, q = v * (.35 + Math.random() * .65); this.B.push({ x: g.p.x, s: g.s - .1, vx: cos(a) * q, vs: sin(a) * q + (g.v || 0) * .55, t: 0, d: .5 + Math.random() * .5, r: .16 + Math.random() * .22, i }); } }
    hear(e) {
      const sc = this.sc, g = sc.g, r = e.i !== undefined ? g.foes[e.i] : null; if (r && TT.isGx(r.coat)) { if (e.t === 'rstart' || e.t === 'rup') this.seal(r, 1.9, .7); else if (e.t === 'rskill') this.seal(r, 2.2, .9, 1); } if (!this.mine) return;
      switch (e.t) {
        case 'start': this.seal(sc, 2.7, .85, 1); this.hit(1); this.stars(14, 5.4); break; case 'pad': this.seal(sc, 1.8, .6); this.hit(.8); this.stars(6, 3.6); break; case 'spring': this.seal(sc, 1.6, .5); break;
        case 'land': this.seal(sc, 1.05, .42); break; case 'up': if (!e.own && /chili|wings|grow|drum|magnet|x2/.test(e.k)) { this.seal(sc, 2.3, .8); this.hit(1); this.stars(8, 4.4); } break;
        case 'star': this.seal(sc, 3.1, 1.1, 1); this.hit(1); this.stars(14, 5.6); break; case 'skill': this.seal(sc, 2.8, 1.05, 1); this.hit(.8); TT.starRide.sound('sign'); this.stars(10, 4.6); break; case 'zone': this.seal(sc, 2.4, .9); this.meteor(sc, 1); this.meteor(sc, -1); break;
        case 'gianthit': case 'giantdown': this.seal(sc, 2.4, .9); break; case 'goal': TT.starRide.sound('sign'); this.seal(sc, 3.5, 1.4, 1); this.meteor(sc, 1); this.meteor(sc, -1); this.stars(18, 6); break;
      }
      if ((e.t === 'start' || e.t === 'up' && e.k === 'drum') && sc.ring) { FA.dye(sc.coat); sc.ring.c = Q('#9fe2ff'); }
    }
    step(dt) {
      const sc = this.sc, g = sc.g, on = this.mine && sc.ph === 'run' && !g.dead && !(g.hold && g.t < g.hold), M = g.M || {}, want = on ? max(clamp(((M.v || 1) / (g.fast || 1) - 1.04) / .26, 0, 1), g.on.wings > 0 ? .6 : 0) : 0; if (want > .45 && this.was < .45 && this.k < .35) this.run = 0; this.was = want; if (this.mine && this.go !== want > .45) sc.el.classList.toggle('go', this.go = want > .45);
      this.k = damp(this.k, want, want > this.k ? 12 : 3.4, dt); this.run = min(1, this.run + dt / .36); this.beat = max(0, this.beat - dt / .5); /* much slower than the ground: light that streams as fast as the lane makes people dizzy (dev/calm.js) */ this.flow += dt * (g.v || 0) * (calm.matches ? 0 : .28); for (const q of this.B) { const e = Math.exp(-3 * dt); q.x += q.vx * dt; q.s += q.vs * dt; q.vx *= e; q.vs *= e; } for (const L of [this.S, this.M, this.B]) { let w = 0; for (const q of L) if ((q.t += dt / (q.d || .75)) < 1) L[w++] = q; L.length = w; }
      if (!this.mine) return; if (sc.crowd && sc.ph === 'run') { const k = g.rank(); if (this.rk && k < this.rk && g.t > 1) { let a = null; for (const r of g.foes) if (!r.out && r.s < g.s && (!a || r.s > a.s)) a = r; this.meteor(sc, a && a.x > g.p.x ? 1 : -1); } this.rk = k; if (sc.goal && !this.far && g.s > sc.goal * .8) { this.far = 1; this.seal(sc, 2.6, .95, 1); this.hit(1); this.meteor(sc, 1); this.meteor(sc, -1); } }
    }
    /* on the ground, before the things that stand on it */
    ground(V) {
      const { X, u, y, g } = V; for (const q of this.S) {
        FA.dye(q.coat); const x = (q.me ? g.p.x : q.o.x) * u, yy = q.me ? 0 : y(q.o.s), t = q.t, e = 1 - Math.pow(1 - t, 2.8), r = q.z * u * (.26 + .74 * e), a = min(1, (1 - t) * 2.1) * min(1, t * 14 + .3); X.globalAlpha = a; X.save(); X.translate(x, yy); X.rotate(q.a + (1 - t) * 1.4); X.drawImage(chart(), -r * 1.05, -r * 1.05, r * 2.1, r * 2.1); X.restore();
        X.globalAlpha = (1 - t) * .9; X.strokeStyle = Q('#7fb4ff'); X.lineWidth = max(1, .22 * u * (1 - t)); X.beginPath(); X.arc(x, yy, r * (1.02 + .34 * e), 0, 7); X.stroke(); X.strokeStyle = Q('#f2f6ff'); X.lineWidth *= .4; X.stroke();
        if (q.sg) { const C = map(q.kind), z = r * .60, d = clamp(t * 4, 0, 1) * C.n.length, P = C.n.map(p => [x + p.x * z, yy - p.y * z]); X.globalAlpha = a; X.strokeStyle = Q('rgba(220, 232, 255, .95)'); X.lineWidth = max(1, .035 * u); X.beginPath(); for (const [i, j] of C.l) if (max(i, j) < d) { X.moveTo(...P[i]); X.lineTo(...P[j]); } X.stroke(); P.forEach((p, i) => { if (i < d) lay(X, spark(C.n[i].m > 2 ? '#ffe9a8' : '#e6ecff'), p[0], p[1], [0, .14, .20, .28][C.n[i].m] * u); }); }
      } X.globalAlpha = 1;
    }
    /* over everybody: the shooting stars, along the edge of the lane to the top of the screen */
    over(V) {
      const { X, u, y } = V; for (const q of this.M) { FA.dye(q.coat); const at = t => { const k = clamp(t, 0, 1); return [lerp(q.x + q.sd * .5, q.sd * (LW - .12), sstep(0, .4, k)) * u, y(q.s + .5 + 15 * k * (.5 + .5 * k))]; }, a = min(1, q.t * 8) * sstep(1, .7, q.t); X.lineCap = 'round'; for (const [c, w] of [['#7a4cff', .20], ['#8fd6ff', .11], ['#ffffff', .045]]) { X.strokeStyle = Q(c); for (let i = 7; i >= 0; i--) { const k = i / 8, p = at(q.t - k * .26), n = at(q.t - (k + .125) * .26); X.globalAlpha = a * (1 - k) * .9; X.lineWidth = u * w * (1 - k * .8); X.beginPath(); X.moveTo(...p); X.lineTo(...n); X.stroke(); } } const p = at(q.t); X.globalAlpha = a; lay(X, soft('#8fb4ff'), p[0], p[1], .50 * u); lay(X, spark('#ffe9a8'), p[0], p[1], .56 * u); }
      if (this.B.length) { FA.dye(this.sc.coat); for (const q of this.B) { X.globalAlpha = min(1, (1 - q.t) * 2); lay(X, spark(['#e6ecff', '#8fd6ff', '#ffc2f2', '#ffe9a8'][q.i % 4]), q.x * u, y(q.s), q.r * u * (1.1 - .6 * q.t)); } } X.globalAlpha = 1;
    }
    /* over the whole picture, in points of the screen */
    edge(X, W, H, u, d) {
      const k = this.k; if (k < .012) return; FA.dye(this.sc.coat); const soft1 = calm.matches, lv = lerp(.42, 1, k), dot = v => Math.round(v * d) / d, B = dot(clamp(min(W, H) * .15, 40, 92) * lv * (1 + .22 * this.beat * this.beat)), hh = dot(B * 4), al = sstep(0, .3, k) * (soft1 ? .65 : 1), f = this.flow * u, run = soft1 ? 1 : this.run, top = H * (1 - min(1, run * 1.15)), p = side(), c = cap(); X.save();
      const paint = a => { X.globalAlpha = a; X.drawImage(c, 0, 0, W, B * .66); X.save(); X.translate(0, H); X.scale(1, -1); X.drawImage(c, 0, 0, W, B * .66); X.restore(); for (const m of [0, 1]) { X.save(); if (m) { X.translate(W, 0); X.scale(-1, 1); } for (let q = dot((f + m * hh * .37) % hh) - hh; q < H; q += hh) if (q + hh > top) X.drawImage(p, 0, q, B, hh); X.restore(); } };
      /* it comes up from below; its front is soft */
      if (run >= 1) paint(al); else { const n = 7, z = dot(H * .05); for (let i = 0; i <= n; i++) { const a = dot(top) + i * z, b = i < n ? z : H; if (a > H) break; X.save(); X.beginPath(); X.rect(0, a, W, b); X.clip(); paint(al * (i + 1) / (n + 1)); X.restore(); } }
      /* a few stars that fly by, and a thin line of light round the screen with brighter places that run along it */
      for (let i = 0; i < 16; i++) { const s = 1 + hash(i * 3) * .5, z = H * 1.2, q = (hash(i * 5 + 1) * z + f * s) % z - H * .1, e = hash(i * 7 + 2), r = (.07 + .15 * hash(i * 9 + 4)) * u * lv, x = e * B * .85; if (q < top + H * .1 && run < 1) continue; X.globalAlpha = al * (1 - e * .5); X.drawImage(spark(i % 3 ? '#e6ecff' : i % 2 ? '#8fd6ff' : '#ffc2f2'), (i % 2 ? W - x : x) - r, q - r * (1 + k), r * 2, r * 2 * (1 + k)); }
      const t = this.flow * .16, g = X.createLinearGradient(0, H, 0, 0), q = Q('#dcd6ff'); for (let i = 0; i <= 14; i++) { const s = Math.pow(.5 + .5 * sin((i / 14 * 1.4 - t) * T2), 3); g.addColorStop(i / 14, rgba(q, min(1, .14 + .8 * s + .5 * this.beat))); } const R = clamp(min(W, H) * .085, 22, 44); X.globalAlpha = al * sstep(.4, 1, run); X.fillStyle = Q('rgba(14, 7, 48, .86)'); X.beginPath(); X.rect(0, 0, W, H); X.moveTo(R, 0); X.arcTo(0, 0, 0, R, R); X.lineTo(0, H - R); X.arcTo(0, H, R, H, R); X.lineTo(W - R, H); X.arcTo(W, H, W, H - R, R); X.lineTo(W, R); X.arcTo(W, 0, W - R, 0, R); X.closePath(); X.fill('evenodd');
      X.strokeStyle = g; rr(X, 1, 1, W - 2, H - 2, R); X.globalAlpha = al * .30 * lv * sstep(.4, 1, run); X.lineWidth = 7; X.stroke(); X.globalAlpha = al * lv * sstep(.4, 1, run); X.lineWidth = 1.8; X.stroke();
      if (run < 1) { X.globalAlpha = al * sstep(1, .7, run); for (const x of [0, W]) { X.drawImage(soft('#8f7bff'), x - B * .9, top - B * .6, B * 1.8, B * 3.2); lay(X, soft('#dfe6ff'), x, top + B * .5, B * .6); } } X.restore(); X.globalAlpha = 1;
    }
  }
  TT.FlatRush = FlatRush;
})();
