/* Bubble: tap circles as their colour fills them and the ring closes, follow the ball along the slides. The circle to tap now is bright, the later ones are weaker. */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp;
  P.Bubble = class {
    constructor(G) { this.G = G; this.N = G.chart.notes; this.st = new Uint8Array(this.N.length); this.pt = new Float32Array(this.N.length).fill(9); this.head = 0; this.mx = .5; this.my = .5; this.ap = 0; this.sl = null; this.o = { x: 0, y: 0 }; this.ptr = new Map(); this.sp = 0; this.kd = new Set(); }
    step(dt) { this.sp += dt; for (let i = this.head; i < Math.min(this.N.length, this.head + 24); i++) this.pt[i] += dt; }
    fx(x) { const f = this.G.L.field; return (x - f.x) / f.w; } fy(y) { const f = this.G.L.field; return (y - f.y) / f.h; }
    key(code, T, on) { if (code !== 'KeyZ' && code !== 'KeyX' && code !== 'Space') return false; if (on) { this.kd.add(code); this.G.jdown(code, this.mx, this.my, T); } else if (this.kd.delete(code)) this.G.jup(code, T); return true; }
    down(id, x, y, T, type) { this.mx = this.fx(x); this.my = this.fy(y); this.ptr.set(id, 1); if (type !== 'mouse') P.vib('tap'); this.G.jdown(id, this.mx, this.my, T); }
    move(id, x, y, T, type) { const a = this.fx(x), b = this.fy(y); if (type === 'mouse') { this.mx = a; this.my = b; for (const c of this.kd) this.G.jmove(c, a, b, T); } if (this.ptr.has(id)) this.G.jmove(id, a, b, T); }
    up(id, T) { if (this.ptr.delete(id)) this.G.jup(id, T); }
    clear(T) { for (const id of this.ptr.keys()) this.G.jup(id, T); for (const c of this.kd) this.G.jup(c, T); this.ptr.clear(); this.kd.clear(); }
    pos(n, t) { const f = this.G.L.field, o = this.o; let x = n.x, y = n.y; if (n.path && t > n.at) { const p = n.path, k = C((t - n.at) / (n.end - n.at), 0, 1) * (p.length - 1), i = Math.min(p.length - 2, k | 0), q = k - i; x = p[i][0] + (p[i + 1][0] - p[i][0]) * q; y = p[i][1] + (p[i + 1][1] - p[i][1]) * q; } o.x = f.x + x * f.w; o.y = f.y + y * f.h; return o; }
    ev(e) {
      const G = this.G;
      if (e.type === 'judge') { const n = this.N[e.i]; if (!n) return; const end = n.end && e.long; this.st[e.i] = n.end && !end ? (e.j === 'miss' ? 4 : 3) : e.j === 'miss' ? 2 : 1; this.pt[e.i] = 0; const p = this.pos(n, end ? n.end : n.at), d = end || e.j === 'perfect' || e.j === 'miss' ? 0 : Math.sign(e.delta); G.fx.hit(p.x, p.y, e.j, G.L.r); if (end && e.j !== 'miss') { G.fx.ring(p.x, p.y, e.j, G.L.r * .9, G.L.r * 2.5); G.fx.burst(p.x, p.y, 10, G.L.r * 9, P.K.w, 1, 120); } G.fx.small(e.j, p.x, p.y - G.L.r * 1.25, d); if (e.j !== 'miss') P.sfx('tap', { vol: .55, rate: end ? 1.26 : 1, pan: (n.x - .5) * .8 }); }
      else if (e.type === 'hold') { if (this.st[e.i] !== 1 && this.st[e.i] !== 2) this.st[e.i] = e.on ? 3 : 4; }
    }
    /* the place u (0..1) of the way of a slide, in px, and where it goes from there */
    way(n, u, o) { const f = this.G.L.field, p = n.path, k = C(u, 0, 1) * (p.length - 1), i = Math.min(p.length - 2, k | 0), q = k - i, a = p[i], b = p[i + 1]; o.x = f.x + (a[0] + (b[0] - a[0]) * q) * f.w; o.y = f.y + (a[1] + (b[1] - a[1]) * q) * f.h; o.a = Math.atan2((b[1] - a[1]) * f.h, (b[0] - a[0]) * f.w); return o; }
    turned(g, s, x, y, a, k) { const c = Math.cos(a) * (k || 1), n = Math.sin(a) * (k || 1), d = this.G.dpr; g.setTransform(c * d, n * d, -n * d, c * d, x * d, y * d); A.put(g, s, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); }
    track(g, n) { const f = this.G.L.field, p = n.path; g.beginPath(); g.moveTo(f.x + p[0][0] * f.w, f.y + p[0][1] * f.h); for (let i = 1; i < p.length; i++) g.lineTo(f.x + p[i][0] * f.w, f.y + p[i][1] * f.h); }
    draw(g) {
      const G = this.G, S = A.S, L = G.L, t = G.t, N = this.N, st = this.st, r = L.r, pre = G.chart.pre || 1, hid = G.chart.mod && G.chart.mod.hidden, o = this.w || (this.w = { x: 0, y: 0, a: 0 }), F = L.field, beat = G.beat - Math.floor(G.beat), pu = Math.exp(-beat * 5);
      while (this.head < N.length && (N[this.head].end || N[this.head].at) < t - .7) this.head++; let z = this.head; while (z < N.length && N[z].at < t + pre) z++;
      let nx = this.head; while (nx < z && (st[nx] || N[nx].at < t - .22)) nx++;                      // the circle to tap now
      G.fx.below(g, L, G.judge.state.fever); g.lineCap = g.lineJoin = 'round';
      const show = (n, i) => { const k = (n.at - t) / pre; let a = C((1 - k) / .16, 0, 1); if (hid) a *= C((k - .25) / .25, 0, 1); return a * (i <= nx ? 1 : i === nx + 1 ? .8 : .5); };
      /* tracks of slides lie under everything */
      for (let i = z - 1; i >= this.head; i--) { const n = N[i], q = st[i]; if (!n.path || t > n.end + .12) continue; const ci = (n.g || 0) % 4, live = q === 3, a = show(n, i) * (t > n.end ? .4 : 1), run = C((t - n.at) / (n.end - n.at), 0, 1);
        this.track(g, n); g.globalAlpha = a * .95; g.lineWidth = r * 1.86; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = r * 1.62; g.strokeStyle = A.mix(A.BC[ci], P.INK, .62); g.stroke();
        if (run > 0) { g.globalAlpha = a * (live ? .85 : .3); g.lineWidth = r * 1.5; g.strokeStyle = A.BC[ci]; g.beginPath(); g.moveTo(F.x + n.path[0][0] * F.w, F.y + n.path[0][1] * F.h); for (let u = 0; u < run; u += .06) { this.way(n, u, o); g.lineTo(o.x, o.y); } this.way(n, run, o); g.lineTo(o.x, o.y); g.stroke(); }
        const len = this.len(n), m = Math.max(1, Math.floor((len - r * 1.7) / (r * .72))); for (let j = 0; j < m; j++) { const u = (r * 1.15 + (len - r * 2.1) * (j + .5) / m) / len; if (u <= run) continue; this.way(n, u, o); g.globalAlpha = a * (.5 + .5 * Math.max(0, Math.cos((G.beat - j * .22) * 6.283))); this.turned(g, S.chev, o.x, o.y, o.a); }
        this.way(n, 1, o); g.globalAlpha = a; A.put(g, S.goal[ci], o.x, o.y, 1); }
      /* the way from one circle to the next */
      for (let i = Math.max(this.head, nx - 1); i + 1 < z; i++) { const n = N[i], m = N[i + 1]; if (st[i + 1] || hid) continue; if (st[i] && st[i] !== 3 && !(n.path && t < n.end)) continue; if (n.path) this.way(n, 1, o); else { const p = this.pos(n, 0); o.x = p.x; o.y = p.y; } const x = o.x, y = o.y, p = this.pos(m, 0), d = Math.hypot(p.x - x, p.y - y) || 1, ux = (p.x - x) / d, uy = (p.y - y) / d, d0 = r * (n.path ? .9 : 1.25), free = d - d0 - r * 1.25; if (free < r * .3) continue; const c = Math.max(1, Math.round(free / (r * .55))), a = Math.min(show(m, i + 1) * 1.1, 1) * (i <= nx ? .95 : .5), an = Math.atan2(uy, ux); for (let j = 0; j < c; j++) { const q = d0 + free * (j + .5) / c; g.globalAlpha = a; this.turned(g, S.lead, x + ux * q, y + uy * q, an); } }
      for (let i = z - 1; i >= this.head; i--) {
        const n = N[i], q = st[i], ci = (n.g || 0) % 4, k = (n.at - t) / pre, a = show(n, i), first = i === nx;
        if (q === 1) { const u = this.pt[i] / .18; if (u < 1) { const p = this.pos(n, n.end || 0); g.globalAlpha = (1 - u) * .8; A.put(g, S.bub[ci], p.x, p.y, 1 + u * .45); if (n.path) A.put(g, S.goal[ci], p.x, p.y, 1 + u * .7); } continue; }
        if (q === 2) { const u = this.pt[i] / .3; if (u < 1 && !n.path) { const p = this.pos(n, 0); g.globalAlpha = (1 - u) * .5; A.put(g, S.bub[ci], p.x, p.y + u * u * 16, 1 - u * .15); } continue; }
        if (n.path && t >= n.at && (q || t > n.at + .2)) {
          if (t > n.end + .12) continue; const live = q === 3; this.way(n, (t - n.at) / (n.end - n.at), o); g.globalAlpha = live ? .95 : .55 + .45 * Math.sin(G.now * 14); A.put(g, S.follow, o.x, o.y, live ? 1.22 + .05 * pu : 1.05); g.globalAlpha = 1; A.put(g, S.balls[ci], o.x, o.y, 1.15);
          if (t < n.end - .12) { const x = o.x, y = o.y, an = o.a, e = r * (1.62 + .14 * Math.sin(G.now * 12)); this.turned(g, S.aim, x + Math.cos(an) * e, y + Math.sin(an) * e, an); } if (live && this.sp > .04) { this.sp = 0; G.fx.burst(o.x, o.y, 1, 200, P.K.w, .7); } continue;
        }
        const p = this.pos(n, 0), x = p.x, y = p.y, late = k < 0 ? C(1 + k * pre / .25, .25, 1) : 1, pop = 1 - C((1 - k) / .1, 0, 1), near = Math.abs(n.at - t) < .075, u = C(1 - k, 0, 1), s = (1 - pop * .35) * (near ? 1.08 : 1);
        if (first) { g.globalAlpha = a * late * (.6 + .4 * u); A.put(g, S.halo[ci], x, y, .92 + .1 * u); } g.globalAlpha = a * late; A.put(g, S.wait[ci], x, y, s); A.put(g, S.fill[ci], x, y, s * (k <= 0 ? 1 : .3 + .7 * u * u)); if (near) A.put(g, S.now, x, y, 1); A.number(g, S.num, n.n, x, y, n.n > 9 ? .78 : 1);
        if (k > 0) { g.globalAlpha = a * (first ? 1 : .32); A.put(g, S.apr[ci], x, y, (1 + (first ? 1.5 : 1.15) * k) / 2); }
      } g.globalAlpha = 1;
    }
    len(n) { const f = this.G.L.field, p = n.path; let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot((p[i][0] - p[i - 1][0]) * f.w, (p[i][1] - p[i - 1][1]) * f.h); return l; }
    auto(t) { const N = this.N; if (this.sl) { const n = this.sl; if (t >= n.end) { const e = n.path ? n.path[n.path.length - 1] : [n.x, n.y]; this.G.jmove('a', e[0], e[1], n.end); this.G.jup('a', n.end); this.sl = null; } else { const f = this.G.L.field, p = this.pos(n, t); this.G.jmove('a', (p.x - f.x) / f.w, (p.y - f.y) / f.h, t); } } if (!this.sl) while (this.ap < N.length && t >= N[this.ap].at) { const n = N[this.ap++]; this.G.jdown('a', n.x, n.y, n.at); if (n.end) { this.sl = n; break; } this.G.jup('a', n.at + .02); } }
  };
})();
