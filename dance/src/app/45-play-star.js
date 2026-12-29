/* Star: five points on a line. Notes rise from the dancer like a fountain and fall on the points; ribbons bend over to another point and the finger goes along. */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp, KEY = { KeyD: 0, KeyF: 1, Space: 2, KeyJ: 3, KeyK: 4, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 }, TOP = .802;
  P.Star = class {
    constructor(G) {
      const f = n => new Float32Array(n).fill(9), N = this.N = G.chart.notes; this.G = G; this.st = new Uint8Array(N.length); this.pt = f(N.length); this.head = 0; this.beam = f(5); this.bj = new Array(5).fill('perfect'); this.tapT = f(5); this.endT = f(5); this.pairT = 9; this.pa = this.pb = 0; this.on = new Uint8Array(5); this.ptr = new Map(); this.kd = new Set(); this.sp = 0;
      this.th = this.was = 0; this.tt = 9; this.mile = 9; this.mn = 0; this.o = { x: 0, y: 0, s: 1, k: 1 }; this.ap = 0; this.plan = null;
      this.ray = Array.from({ length: 26 }, (_, i) => [i / 26 * 6.283 + (i % 3) * .07, .55 + (i * 7 % 5) * .12, 1.2 + (i * 5 % 4) * .8]);
    }
    step(dt) { for (let i = 0; i < 5; i++) { this.beam[i] += dt; this.tapT[i] += dt; this.endT[i] += dt; } this.pairT += dt; this.sp += dt; this.tt += dt; this.mile += dt; for (let i = this.head; i < Math.min(this.N.length, this.head + 24); i++) this.pt[i] += dt; }
    /* place on the way: l = point (also between two), p = 1 at the dancer … 0 on the line */
    at(l, p) { const L = this.G.L, o = this.o, q = p > .75 ? (p - .75) / .25 : 0, f = p <= .75 ? p : .75 + .25 * (q - 1.2 * q * q), u = DN.smooth(C(p / .8, 0, 1)); o.k = (1 - .3 * u) * (1 - .62 * q * q); o.s = 1 - .4 * u - .22 * q; o.x = L.cx + (l - 2) * L.gap * o.k; o.y = L.line - (L.line - L.top) * f / TOP; return o; }
    lx(x) { const L = this.G.L; return C((x - L.cx) / L.gap + 2, -.3, 4.3); }
    /* ---- hands ---- */
    tap(x) { const l = C(Math.round(x), 0, 4); this.tapT[l] = 0; }
    key(code, T, on) { const l = KEY[code]; if (l === undefined) return false; if (on) { this.kd.add(code); this.on[l]++; this.tapT[l] = 0; this.G.press(l, T); } else if (this.kd.delete(code)) { this.on[l] = Math.max(0, this.on[l] - 1); if (!this.on[l]) this.G.release(l, T); } return true; }
    down(id, x, y, T, type) { const L = this.G.L; if (y < L.top + (L.line - L.top) * .3) return; const l = this.lx(x); this.ptr.set(id, l); this.tap(l); if (type !== 'mouse') P.vib('tap'); this.G.jdown(id, l, 0, T); }
    move(id, x, y, T) { if (!this.ptr.has(id)) return; const l = this.lx(x); this.ptr.set(id, l); this.G.jmove(id, l, 0, T); }
    up(id, T) { if (this.ptr.delete(id)) this.G.jup(id, T); }
    clear(T) { for (const id of this.ptr.keys()) this.G.jup(id, T); for (const c of this.kd) this.G.release(KEY[c], T); this.ptr.clear(); this.kd.clear(); this.on.fill(0); }
    /* ---- what the referee says ---- */
    ev(e) {
      const G = this.G, L = G.L, n = e.i !== undefined ? this.N[e.i] : null;
      if (e.type === 'judge' && n) {
        const x = L.cx + (e.lane - 2) * L.gap, y = L.line, miss = e.j === 'miss'; if (e.bend) { if (!miss) this.tapT[e.lane] = 0; } else { this.st[e.i] = n.end && !e.long ? (miss ? 4 : 3) : miss ? 2 : 1; this.pt[e.i] = 0; }
        if (miss) G.fx.glow(x, y, 'miss', L.r); else { this.beam[e.lane] = 0; this.bj[e.lane] = e.j; const d = 9 + this.th * 2, w = e.j === 'perfect' ? 10 : e.j === 'great' ? 6 : 3; G.fx.glow(x, y, e.j, L.r * 1.7); G.fx.ring(x, y, e.j, L.r * .8, L.r * (e.j === 'perfect' ? 2.3 : 1.7)); G.fx.burst(x, y - L.r * .4, w, L.r * 7, [d, d + 1, 17, 18], L.r / 26, L.r * 7); const end = n.end && e.long; if (end) { this.endT[e.lane] = 0; G.fx.ring(x, y, e.j, L.r, L.r * 2.9); G.fx.burst(x, y, 6, L.r * 9, [17, 18], L.r / 24, L.r * 4); } if (n.two !== undefined && !n.end && (this.st[n.two] === 1 || this.st[n.two] === 3)) { this.pairT = 0; this.pa = e.lane; this.pb = this.N[n.two].lane; } P.sfx('tap', { vol: .6, rate: end ? 1.26 : 1, pan: (e.lane - 2) * .22 }); }
        G.fx.small(e.j, x, y - L.r * 2.05);
        const s = G.judge.state, th = s.fever ? 3 : e.combo >= 50 ? 2 : e.combo >= 20 ? 1 : 0; this.theme(th);
      } else if (e.type === 'fever') this.theme(e.on ? 3 : G.judge.state.combo >= 50 ? 2 : G.judge.state.combo >= 20 ? 1 : 0);
      else if (e.type === 'arm') { this.st[e.i] = 5; this.pt[e.i] = 0; }
      else if (e.type === 'hold') { if (this.st[e.i] === 3 || this.st[e.i] === 4) { if (e.on) this.st[e.i] = 3; else if (this.st[e.i] === 3) { this.st[e.i] = 4; } } }
    }
    theme(k) { if (k === this.th) return; const up = k > this.th; this.was = this.th; this.th = k; this.tt = 0; if (up) { this.mile = 0; this.mn = this.G.judge.state.combo; } }
    /* sprite of the colour now, or while it changes the old one below it; the change runs from the middle to the sides */
    two(g, set, l, x, y, k, a) { const u = C((this.tt - Math.abs(l - 2) * .07) / .16, 0, 1); if (u < 1) { g.globalAlpha = a; A.put(g, set[this.was], x, y, k); } if (u > 0) { g.globalAlpha = a * u; A.put(g, set[this.th], x, y, k); } }
    /* ---- the picture ---- */
    draw(g) {
      const G = this.G, S = A.S, L = G.L, t = G.t, N = this.N, st = this.st, r = L.r, la = this.la = (G.chart.pre || 1.6) / P.opt('speed'), hid = G.chart.mod && G.chart.mod.hidden, fever = G.judge.state.fever, pu = Math.exp(-(G.beat - Math.floor(G.beat)) * 5), help = G.lv < 2 && P.opt('keys');
      if (this.mile < .8) this.burst(g, S, L);
      G.fx.below(g, L, fever); this.two(g, S.rail, 2, L.cx, L.line, 1, 1);
      while (this.head < N.length && (N[this.head].end || N[this.head].at) < t - .6) this.head++; let z = this.head; while (z < N.length && N[z].at < t + la) z++;
      /* rings closing on the points: when to tap */
      if (help) for (let i = this.head; i < z; i++) { const n = N[i], d = (n.at - t) / .5; if (!st[i] && d > 0 && d < 1) { g.globalAlpha = Math.min(1, (1 - d) * 2.4) * .85; A.put(g, S.apr, L.cx + (n.lane - 2) * L.gap, L.line, 1 + d * 1.15); } }
      for (let l = 0; l < 5; l++) {
        const x = L.cx + (l - 2) * L.gap, a = this.on[l] ? 1 : C(1 - this.tapT[l] / .2, 0, 1), q = this.beam[l]; let held = this.on[l] > 0; if (!held) for (const v of this.ptr.values()) if (Math.abs(v - l) < .5) held = true;
        if (q < .36) { const k = q / .36; g.globalAlpha = (1 - k) * (1 - k) * (this.bj[l] === 'perfect' ? 1 : .55); g.globalCompositeOperation = 'lighter'; A.put(g, S.beam[this.th], x, L.line - S.beam[0].h * .5, 1); g.globalCompositeOperation = 'source-over'; }
        this.two(g, S.pt, l, x, L.line, (held ? .93 : 1) + .035 * pu, 1); if (a > 0 || held) { g.globalAlpha = held ? .9 : a * .9; A.put(g, S.ptOn[this.th], x, L.line, held ? .95 : 1); }
      }
      /* the end of a ribbon snaps, a pair hit together flashes between its points */
      for (let l = 0; l < 5; l++) if (this.endT[l] < .2) { const k = this.endT[l] / .2; g.globalAlpha = 1 - k; A.put(g, S.tail[this.th], L.cx + (l - 2) * L.gap, L.line, 1 + k * .9); }
      if (this.pairT < .2) { g.globalAlpha = (1 - this.pairT / .2) * .85; g.fillStyle = '#fff'; const x = L.cx + (Math.min(this.pa, this.pb) - 2) * L.gap, w = Math.abs(this.pa - this.pb) * L.gap, q = r * .22 * (1 - this.pairT / .2) + 1; g.fillRect(x, L.line - q / 2, w, q); } g.globalAlpha = 1;
      for (let i = z - 1; i >= this.head; i--) if (N[i].end && t < N[i].end + .05) this.ribbon(g, S, L, N[i], st[i], t, la, hid);
      /* pairs belong together */
      g.lineCap = 'butt'; for (let i = this.head; i < z; i++) { const n = N[i]; if (n.two === undefined || n.two < i || st[i] || st[n.two] || n.at < t) continue; const p = (n.at - t) / la, o = this.at(n.lane, p), x = o.x, y = o.y, s = o.s, x1 = this.at(N[n.two].lane, p).x; g.globalAlpha = Math.min(1, (1 - p) / .15) * .7; g.lineWidth = Math.max(2, r * .14 * s); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(Math.min(x, x1) + r * s * .8, y); g.lineTo(Math.max(x, x1) - r * s * .8, y); g.stroke(); }
      for (let i = z - 1; i >= this.head; i--) {
        const n = N[i], q = st[i]; if (q === 1 || q === 3 || q === 4) continue; let p = (n.at - t) / la, a = Math.min(1, (1 - p) / .12), k = 1; const dir = n.dir || 0;
        if (q === 5) { const o = this.at(n.lane, 0), u = Math.min(1, this.pt[i] / .3); g.globalAlpha = 1; A.put(g, S.swipe[dir > 0 ? 1 : 0], o.x + dir * L.gap * .5, o.y, 1 + .04 * Math.sin(G.now * 30)); A.put(g, S.orbS[dir > 0 ? 1 : 0], o.x + dir * u * r * .5, o.y, 1.06); continue; }
        if (p < 0) { a *= C(1 + p * la / .24, 0, 1); p = Math.max(p, -.12); } if (q === 2) { a *= .4; } if (hid) a *= C((p - .3) / .2, 0, 1); if (a <= 0) continue;
        const o = this.at(n.lane, p), x = o.x, y = p < 0 ? L.line - p * la * L.r * 4 : o.y, s = o.s * k; g.globalAlpha = a;
        if (dir) { A.put(g, S.swipe[dir > 0 ? 1 : 0], x + dir * L.gap * o.k * .5, y, o.k * (.9 + .1 * s)); A.put(g, S.orbS[dir > 0 ? 1 : 0], x, y, s); } else A.put(g, (n.end ? S.orbH : S.orb)[this.th], x, y, s);
      } g.globalAlpha = 1;
    }
    /* a ribbon: thick strokes in three layers (dark edge, light body, coloured core), piece by piece because it gets thinner with distance */
    ribbon(g, S, L, n, q, t, la, hid) {
      const W = n.way || [{ at: n.at, lane: n.lane }], live = q === 3, dead = q === 4 || q === 2, r = L.r, X = this._x || (this._x = []), t0 = Math.max(t, n.at), t1 = Math.min(n.end, t + la * .985); if (t1 <= t0 && !live) return; let c = 0; const put = (l, T) => { const o = this.at(l, (T - t) / la), v = X[c] || (X[c] = { x: 0, y: 0, w: 0, b: 0 }); c++; v.x = o.x; v.y = o.y; v.w = r * .94 * o.s * Math.min(1, .35 + (t + la - T) / (la * .16)); v.b = 0; return v; };
      const dt = la / 26; let k = 0; while (k + 1 < W.length && W[k + 1].at <= t0) k++;
      for (; k < W.length && W[k].at <= t1; k++) { const a = Math.max(t0, W[k].at), b = Math.min(t1, k + 1 < W.length ? W[k + 1].at : n.end); for (let T = a; T < b - 1e-4; T += dt) put(W[k].lane, T); put(W[k].lane, b); if (k + 1 < W.length && W[k + 1].at <= t1) X[c - 1].b = Math.sign(W[k + 1].lane - W[k].lane); }
      if (c < 1) return; const core = A.TH[this.th]; g.globalAlpha = hid ? .4 : dead ? .72 : 1;
      g.fillStyle = dead ? '#3a3358' : A.mix(core, P.INK, .5); this.body(g, X, c, r * .13); g.fillStyle = dead ? '#8f88ad' : live ? '#ffffff' : A.TL[this.th]; this.body(g, X, c, 0); if (!dead && !live) { g.fillStyle = '#f4faff'; this.body(g, X, c, -r * .13); }
      g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = dead ? '#6f688f' : core; g.lineWidth = Math.max(2, r * .16); g.setLineDash([r * .5, r * .7]); g.lineDashOffset = this.G.now * r * (live ? 9 : 3); g.beginPath(); g.moveTo(X[0].x, X[0].y); for (let i = 1; i < c; i++) g.lineTo(X[i].x, X[i].y); g.stroke(); g.setLineDash([]);
      /* bends: which way to go */
      for (let i = 0; i + 1 < c; i++) if (X[i].b) { const a = X[i], b = X[i + 1], s = a.w / r, near = C(1 - (L.line - a.y) / (r * 5), 0, 1); if (!dead) { g.globalAlpha = 1; A.put(g, S.bend[a.b > 0 ? 1 : 0], (a.x + b.x) / 2, a.y, s * (1 + near * .22)); } }
      const e = X[c - 1]; if (n.end <= t1 + 1e-4) { g.globalAlpha = dead ? .6 : 1; A.put(g, S.tail[dead ? 4 : this.th], e.x, e.y, e.w / r); }
      if (t >= n.at) { const x = X[0].x, y = L.line; if (live) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .75 + .25 * Math.sin(this.G.now * 28); A.put(g, S.halo[this.th], x, y, 1); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; A.put(g, S.orbH[this.th], x, y, 1.05 + .04 * Math.sin(this.G.now * 28)); if (this.sp > .04) { this.sp = 0; this.G.fx.burst(x, y - r * .5, 1, r * 6, [9 + this.th * 2, 17], r / 30, r * 7); } }
        else { g.globalAlpha = .55 + .45 * Math.sin(this.G.now * 14); A.put(g, S.apr, x, y, 1.25); } }
      g.globalAlpha = 1;
    }
    /* the outline of a ribbon in one path; everything turns the same way round, so the parts melt together */
    body(g, X, c, e) {
      g.beginPath(); const dot = v => { const R = v.w / 2 + e; if (R > .5) { g.moveTo(v.x + R, v.y); g.arc(v.x, v.y, R, 0, 6.2832, true); } };
      for (let i = 0; i < c;) {
        let k = i; if (X[i].b) k = i + 1; else while (k + 1 < c && !X[k].b) k++;
        dot(X[i]); dot(X[k]); for (let q = i + 1; q < k; q++) if ((X[q].y - X[q - 1].y) * (X[q + 1].y - X[q].y) < 0) dot(X[q]); if (k > i) for (let s = 1; s > -2; s -= 2) for (let q = 0; q <= k - i; q++) { const j = s > 0 ? i + q : k - q, p = X[Math.max(i, j - 1)], n = X[Math.min(k, j + 1)], dx = n.x - p.x, dy = n.y - p.y, l = Math.hypot(dx, dy) || 1, R = Math.max(.5, X[j].w / 2 + e) * s, x = X[j].x - dy / l * R, y = X[j].y + dx / l * R; if (s > 0 && !q) g.moveTo(x, y); else g.lineTo(x, y); }
        if (k === i || k + 1 >= c) break; i = k;
      }
      g.fill();
    }
    /* the combo reaches a new colour: rays out of the middle and the number, behind the notes */
    burst(g, S, L) { const k = this.mile / .8, e = 1 - (1 - k) * (1 - k), cy = L.line - (L.line - L.top) * .45, R = Math.hypot(L.W, L.H) * .55; g.strokeStyle = A.mix(A.TH[this.th], '#ffffff', .45); g.lineCap = 'butt'; for (const [a, l, w] of this.ray) { const r0 = R * (.12 + e * .8), r1 = r0 + R * l * .5 * (1 - k); g.globalAlpha = (1 - k) * .75; g.lineWidth = w * 1.6; g.beginPath(); g.moveTo(L.cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * .8); g.lineTo(L.cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * .8); g.stroke(); }
      if (this.mn > 2 && this.mn < 50 && this.th < 3) { g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; const z = 1.5 * (k < .12 ? 1.6 - 5 * k : 1); A.number(g, S.combo, this.mn, L.cx, cy, z); A.put(g, S.comboW, L.cx, cy + S.combo.px * z * .72, 1.35); } g.globalAlpha = 1; }
    /* the scripted player */
    auto(t) {
      if (!this.plan) { const Q = this.plan = [], G = this.G; for (const n of this.N) { const id = 'a' + n.i; Q.push([n.at, () => { this.ptr.set(id, n.lane); this.tap(n.lane); G.jdown(id, n.lane, 0, n.at); }]); if (n.dir) Q.push([n.at + .05, () => G.jmove(id, n.lane + n.dir, 0, n.at + .05)]); for (const w of (n.way || []).slice(1)) Q.push([w.at, () => { this.ptr.set(id, w.lane); G.jmove(id, w.lane, 0, w.at); }]); const e = (n.end || n.at) + .07; Q.push([e, () => { this.ptr.delete(id); G.jup(id, e); }]); } Q.sort((a, b) => a[0] - b[0]); }
      while (this.ap < this.plan.length && t >= this.plan[this.ap][0]) this.plan[this.ap++][1]();
    }
  };
})();
