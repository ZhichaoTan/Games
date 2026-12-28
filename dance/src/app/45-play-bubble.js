/* Bubble: tap circles as their ring closes, follow the ball along the slides. */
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
      if (e.type === 'judge') { const n = this.N[e.i]; if (!n) return; const end = n.end && e.long; this.st[e.i] = n.end && !end ? (e.j === 'miss' ? 2 : 3) : e.j === 'miss' ? 2 : 1; this.pt[e.i] = 0; const p = this.pos(n, end ? n.end : n.at); G.fx.hit(p.x, p.y, e.j, G.L.r); G.fx.small(e.j, p.x, p.y - G.L.r * 1.25); if (e.j !== 'miss') P.sfx('tap', { vol: .55, pan: (n.x - .5) * .8 }); }
      else if (e.type === 'hold') { if (this.st[e.i] !== 1 && this.st[e.i] !== 2) this.st[e.i] = e.on ? 3 : 4; }
    }
    track(g, n) { const f = this.G.L.field, p = n.path; g.beginPath(); g.moveTo(f.x + p[0][0] * f.w, f.y + p[0][1] * f.h); for (let i = 1; i < p.length; i++) g.lineTo(f.x + p[i][0] * f.w, f.y + p[i][1] * f.h); }
    draw(g) {
      const G = this.G, S = A.S, L = G.L, t = G.t, N = this.N, st = this.st, r = L.r, pre = G.chart.pre || 1, hid = G.chart.mod && G.chart.mod.hidden;
      while (this.head < N.length && (N[this.head].end || N[this.head].at) < t - .7) this.head++; let z = this.head; while (z < N.length && N[z].at < t + pre) z++;
      G.fx.below(g, L, G.judge.state.fever); g.lineCap = g.lineJoin = 'round';
      for (let i = z - 1; i >= this.head; i--) {
        const n = N[i], q = st[i], ci = (n.g || 0) % 4, k = (n.at - t) / pre, col = A.BC[ci]; let a = C((1 - k) / .28, 0, 1); if (hid) a *= C((k - .25) / .25, 0, 1);
        /* the way to the next circle of the group */
        if (!q && i + 1 < z && N[i + 1].g === n.g && !n.path) { const p = this.pos(n, 0), x = p.x, y = p.y, m = this.pos(N[i + 1], 0), d = Math.hypot(m.x - x, m.y - y) || 1, ux = (m.x - x) / d, uy = (m.y - y) / d; if (d > r * 2.3) { g.globalAlpha = a * .4; g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(x + ux * r * 1.12, y + uy * r * 1.12); g.lineTo(m.x - ux * r * 1.12, m.y - uy * r * 1.12); g.stroke(); } }
        if (q === 1 && !(n.end && false)) { const u = this.pt[i] / .18; if (u < 1) { const p = this.pos(n, n.end || 0); g.globalAlpha = (1 - u) * .8; A.put(g, S.bub[ci], p.x, p.y, 1 + u * .45); } continue; }
        if (q === 2 && !n.path) { const u = this.pt[i] / .3; if (u < 1) { const p = this.pos(n, 0); g.globalAlpha = (1 - u) * .5; A.put(g, S.bub[ci], p.x, p.y + u * u * 16, 1 - u * .15); } continue; }
        if (n.path) {
          if (t > n.end + .12) continue; const live = q === 3, dim = q === 2 || q === 4; const al = a * (dim ? .45 : 1) * (t > n.end ? 0.4 : 1);
          this.track(g, n); g.globalAlpha = al * .95; g.lineWidth = r * 1.9; g.strokeStyle = live ? '#fff' : 'rgba(255,255,255,.92)'; g.stroke(); g.lineWidth = r * 1.62; g.strokeStyle = '#1a1440'; g.stroke(); g.globalAlpha = al * (live ? .8 : .5); g.lineWidth = r * 1.5; g.strokeStyle = col; g.stroke(); g.globalAlpha = al * .7; g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
          const e = n.path[n.path.length - 1], f = L.field; g.globalAlpha = al; A.put(g, S.follow, f.x + e[0] * f.w, f.y + e[1] * f.h, .46);
          if (t >= n.at) { const p = this.pos(n, t); g.globalAlpha = dim ? .6 : 1; if (live) A.put(g, S.follow, p.x, p.y, 1 + .06 * Math.sin(G.now * 20)); A.put(g, S.balls[ci], p.x, p.y, 1); if (live && this.sp > .04) { this.sp = 0; G.fx.burst(p.x, p.y, 1, 200, P.K.w, .7); } continue; }
        }
        const p = this.pos(n, 0), late = k < 0 ? C(1 + k * pre / .25, .2, 1) : 1; g.globalAlpha = a * late; const pop = 1 - C((1 - k) / .16, 0, 1); A.put(g, S.bub[ci], p.x, p.y, 1 - pop * .35); A.number(g, S.num, n.n, p.x, p.y, n.n > 9 ? .78 : 1);
        if (k > 0) { g.globalAlpha = Math.min(a, .95); A.put(g, S.apr[ci], p.x, p.y, (1 + 1.75 * k) / 2); }
      } g.globalAlpha = 1;
    }
    auto(t) { const N = this.N; if (this.sl) { const n = this.sl; if (t >= n.end) { const e = n.path ? n.path[n.path.length - 1] : [n.x, n.y]; this.G.jmove('a', e[0], e[1], n.end); this.G.jup('a', n.end); this.sl = null; } else { const f = this.G.L.field, p = this.pos(n, t); this.G.jmove('a', (p.x - f.x) / f.w, (p.y - f.y) / f.h, t); } } if (!this.sl) while (this.ap < N.length && t >= N[this.ap].at) { const n = N[this.ap++]; this.G.jdown('a', n.x, n.y, n.at); if (n.end) { this.sl = n; break; } this.G.jup('a', n.at + .02); } }
  };
})();
