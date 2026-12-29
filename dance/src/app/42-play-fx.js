/* Everything that pops: judgement words, combo, sparks, rings, countdown and the big words. Works from fixed lists, so nothing is made while a song runs. */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp, N = 260, M = 26;
  P.Fx = class {
    constructor() {
      const f = n => new Float32Array(n); this.x = f(N); this.y = f(N); this.vx = f(N); this.vy = f(N); this.a = f(N); this.va = f(N); this.t = f(N).fill(9); this.l = f(N).fill(1); this.s = f(N); this.g = f(N); this.k = new Uint8Array(N); this.n = 0;
      this.rx = f(M); this.ry = f(M); this.rt = f(M).fill(9); this.rl = f(M).fill(1); this.r0 = f(M); this.r1 = f(M); this.rj = new Array(M).fill('perfect'); this.rn = 0;
      this.hx = f(M); this.hy = f(M); this.ht = f(M).fill(9); this.hr = f(M); this.hj = new Array(M).fill('perfect'); this.hn = 0;
      this.w = { j: null, t: 9, px: 0, d: 0 }; this.ws = []; for (let i = 0; i < 10; i++) this.ws.push({ j: 'perfect', t: 9, x: 0, y: 0 }); this.wi = 0; this.combo = 0; this.ct = 9; this.ms = 9; this.msN = 0; this.big = null; this.bt = 9; this.bl = 1; this.count = -1; this.cb = 0; this.seed = 1; }
    rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
    /* n sparks flying out from (x, y) */
    burst(x, y, n, sp, kinds, size, up) { for (let i = 0; i < n; i++) { const j = this.n = (this.n + 1) % N, a = this.rnd() * 6.283, v = sp * (.35 + .65 * this.rnd()); this.x[j] = x; this.y[j] = y; this.vx[j] = Math.cos(a) * v; this.vy[j] = Math.sin(a) * v * .8 - (up || 0); this.a[j] = a; this.va[j] = (this.rnd() - .5) * 14; this.t[j] = 0; this.l[j] = .35 + .4 * this.rnd(); this.s[j] = size * (.5 + .8 * this.rnd()); this.g[j] = up ? 900 : 260; this.k[j] = kinds[(this.rnd() * kinds.length) | 0]; } }
    ring(x, y, j, r0, r1, l) { const i = this.rn = (this.rn + 1) % M; this.rx[i] = x; this.ry[i] = y; this.rt[i] = 0; this.rl[i] = l || .34; this.r0[i] = r0; this.r1[i] = r1; this.rj[i] = j; }
    glow(x, y, j, r) { const i = this.hn = (this.hn + 1) % M; this.hx[i] = x; this.hy[i] = y; this.ht[i] = 0; this.hr[i] = r; this.hj[i] = j; }
    hit(x, y, j, r) { if (j === 'miss') { this.glow(x, y, j, r); return; } this.glow(x, y, j, r * 1.5); this.ring(x, y, j, r * .55, r * (j === 'perfect' ? 1.9 : 1.45)); if (j === 'perfect') { this.ring(x, y, 'great', r * .3, r * 1.4, .42); this.burst(x, y, 12, r * 6, K.p, 1); } else if (j === 'great') this.burst(x, y, 7, r * 4.6, K.g, .85); else if (j === 'good') this.burst(x, y, 3, r * 3.4, K.w, .7); }
    word(j, px, d) { const w = this.w; w.j = j; w.px = px; w.d = d; w.t = 0; }
    small(j, x, y, d) { const w = this.ws[this.wi = (this.wi + 1) % 10]; w.j = j; w.x = x; w.y = y; w.t = 0; w.d = d || 0; }
    setCombo(n) { if (n > this.combo) this.ct = 0; const was = this.combo; this.combo = n; for (const m of MILE) if (was < m && n >= m) { this.ms = 0; this.msN = m; return m; } if (n > 200 && n % 100 === 0 && was < n) { this.ms = 0; this.msN = n; return n; } return 0; }
    show(name, l) { this.big = name; this.bt = 0; this.bl = l || 1.6; }
    step(dt) { const t = this.t; for (let i = 0; i < N; i++) if (t[i] < this.l[i]) { t[i] += dt; this.vy[i] += this.g[i] * dt; const q = 1 - 2.2 * dt; this.vx[i] *= q; this.vy[i] *= q; this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.a[i] += this.va[i] * dt; } for (let i = 0; i < M; i++) { this.rt[i] += dt; this.ht[i] += dt; } this.w.t += dt; for (const w of this.ws) w.t += dt; this.ct += dt; this.ms += dt; this.bt += dt; }
    under(g) { const S = A.S; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < M; i++) if (this.ht[i] < .26) { const k = this.ht[i] / .26; g.globalAlpha = (1 - k) * (1 - k); A.put(g, S.glow[this.hj[i]], this.hx[i], this.hy[i], this.hr[i] / 40 * (1 + k * .3)); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    /* where notes come through the middle, words lie under them */
    below(g, L, fever) { if (L.mode === 'classic') return; if (this.big === 'fever') this.banner(g, L, .66); this.words(g, L, fever); }
    banner(g, L, z) { const S = A.S;
      if (this.big && this.bt < this.bl) { const s = S[this.big], t = this.bt, r = this.bl - t, k = t < .14 ? 2.1 - 1.2 * (t / .14) : t < .24 ? .9 + (t - .14) : 1 + t * .02, u = k * z, x = L.W / 2 + (r < .2 ? (1 - r / .2) * L.W * .25 : 0), y = L.mode === 'classic' && this.big === 'fever' ? Math.min(L.H * .3, L.word.y - L.em * .62 - s.h * .34) : L.H * (z < 1 ? L.mode === 'star' && L.up ? .4 : .24 : L.up ? .3 : .32); g.globalAlpha = C(Math.min(t / .08, r / .2), 0, 1); const h = s.h * .62 * z, q = Math.min(1, t / .16); g.fillStyle = 'rgba(12,10,30,.55)'; g.beginPath(); const hw = L.W * .5 * q, o = h * .14; g.moveTo(L.W / 2 - hw + o, y - h / 2); g.lineTo(L.W / 2 + hw + o, y - h / 2); g.lineTo(L.W / 2 + hw - o, y + h / 2); g.lineTo(L.W / 2 - hw - o, y + h / 2); g.fill(); A.put(g, s, x, y, u); g.globalAlpha = 1; }
    }
    words(g, L, fever) { const S = A.S;
      /* combo: bottom layer of the words */
      if (this.combo >= 3 && L.combo && !(L.mode === 'classic' && this.big && this.bt < this.bl)) { const k = Math.sqrt(L.wk || 1) * (this.ct < .16 ? 1 + .32 * (1 - this.ct / .16) : 1), m = this.ms < .5 ? 1 + .35 * Math.sin(this.ms / .5 * Math.PI) : 1, d = fever ? S.comboF : S.combo, x = L.combo.x, y = L.combo.y; g.globalAlpha = L.mode === 'classic' ? C(1.7 - this.ct, .0, 1) : L.mode === 'fall' ? .92 : L.mode === 'star' ? 1 : .62; if (g.globalAlpha > .01) { const w = d.adv * k * m * (this.combo > 99 ? 3 : this.combo > 9 ? 2 : 1); if (L.combo.side === 2) { A.number(g, d, this.combo, x, y, k * m * 1.1, 'r'); A.put(g, S.comboW, x - S.comboW.w * .5, y + d.px * .8, 1.05); } else if (L.combo.side) { const q = A.number(g, d, this.combo, x, y, k * m, 'l'); A.put(g, S.comboW, x + S.comboW.w * .5, y + d.px * .72, 1); } else { A.number(g, d, this.combo, x - S.comboW.w * .36, y, k * m); A.put(g, S.comboW, x - S.comboW.w * .36 + w / 2 + S.comboW.w * .5, y + d.px * .2, 1); } } g.globalAlpha = 1; }
      const w = this.w, W = .72, z = L.wk || 1; if (w.j && w.t < W) { const s = S.word[w.j], k = z * (w.t < .07 ? 1.55 - .65 * w.t / .07 : w.t < .14 ? .9 + .1 * (w.t - .07) / .07 : 1), o = w.t > W - .2 ? (W - w.t) / .2 : 1, up = w.t > W - .2 ? (1 - o) * -10 : 0, sh = w.j === 'miss' || w.j === 'bad' ? Math.sin(w.t * 60) * Math.max(0, .18 - w.t) * 40 : 0; g.globalAlpha = o; let x = L.word.x + sh; const y = L.word.y + up + (w.j === 'miss' ? w.t * 14 : 0);
        if (w.j === 'perfect' && w.px > 1) { const dw = S.pxn.adv * (w.px > 9 ? 2 : 1), x0 = x - (dw + S.x.tw) * k / 2; A.put(g, s, x0, y, k); const xx = x0 + (s.tw / 2 + S.x.tw * .62) * k; A.put(g, S.x, xx, y + L.em * .04, k); A.number(g, S.pxn, w.px, xx + S.x.tw * .55 * k, y, k * (w.t < .2 ? 1.25 - w.t : 1), 'l'); } else A.put(g, s, x, y, k);
        if (w.d && w.t > .03 && w.j !== 'miss') { const e = w.d < 0 ? S.early : S.late; A.put(g, e, x + (w.d < 0 ? -1 : 1) * (s.tw * .5 * z + e.w * .5), y - L.em * .5 * z, 1); } g.globalAlpha = 1; }
    }
    over(g, L, dpr, fever) {
      const S = A.S; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < M; i++) if (this.rt[i] < this.rl[i]) { const k = this.rt[i] / this.rl[i], e = 1 - (1 - k) * (1 - k); g.globalAlpha = 1 - k; A.put(g, S.ring[this.rj[i]], this.rx[i], this.ry[i], (this.r0[i] + (this.r1[i] - this.r0[i]) * e) / 60); } g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < N; i++) if (this.t[i] < this.l[i]) { const k = this.t[i] / this.l[i], c = Math.cos(this.a[i]) * dpr, s = Math.sin(this.a[i]) * dpr; g.setTransform(c, s, -s, c, this.x[i] * dpr, this.y[i] * dpr); g.globalAlpha = k > .6 ? (1 - k) * 2.5 : 1; A.put(g, S.sp[this.k[i]], 0, 0, this.s[i] * (1 - k * .5)); } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1;
      if (L.mode === 'classic') this.words(g, L, fever);
      for (const q of this.ws) if (q.t < .5) { const k = q.t < .1 ? 1.4 - 4 * q.t : 1; g.globalAlpha = q.t > .32 ? (.5 - q.t) / .18 : 1; A.put(g, S.wordS[q.j], q.x, q.y - q.t * 26, k); if (q.d) { const e = q.d < 0 ? S.early : S.late; A.put(g, e, q.x + (q.d < 0 ? -1 : 1) * (S.wordS[q.j].tw * .5 + e.w * .42), q.y - q.t * 26, .9); } } g.globalAlpha = 1;
      if (this.big && (L.mode === 'classic' || this.big !== 'fever')) this.banner(g, L, 1);
      if (this.count >= 0) { const s = S.count[this.count], q = this.cb, k = q < .16 ? 1.9 - .95 * (q / .16) : .95 + .05 * q, o = q > .72 ? (1 - q) / .28 : 1; g.globalAlpha = C(o, 0, 1); A.put(g, s, L.W / 2, L.H * (L.up ? .4 : .42), k); g.globalAlpha = 1; }
    }
  };
  const K = { p: [0, 1, 2, 3, 4], g: [0, 3, 4], w: [0, 4] }, MILE = [10, 25, 50, 100, 150, 200]; P.K = K;
})();
