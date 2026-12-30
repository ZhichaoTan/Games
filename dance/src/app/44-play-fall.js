/* Fall: notes run down four lanes to the line. Any place in a lane counts, several fingers at once, a finger that slides over to the next lane does nothing. A touch near the edge of a lane goes to the neighbour when only that one has a note (DN.Judge pick). */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp, KEY = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
  P.Fall = class {
    constructor(G) { this.G = G; this.N = G.chart.notes; this.st = new Uint8Array(this.N.length); this.head = 0; this.keyT = new Float32Array(4).fill(9); this.hitT = new Float32Array(4).fill(9); this.endT = new Float32Array(4).fill(9); this.on = new Uint8Array(4); this.ptr = new Map(); this.kd = new Set(); this.sp = 0; this.ap = 0; this.rel = []; }
    step(dt) { for (let i = 0; i < 4; i++) { this.keyT[i] += dt; this.hitT[i] += dt; this.endT[i] += dt; } this.sp += dt; }
    lane(x, y) { const L = this.G.L, s = Math.max(.3, (y - L.vy) / (L.line - L.vy)); return (x - L.cx) / (L.lw * s) + 2; }
    hit(l, T, why) { this.keyT[l] = 0; this.on[l]++; this.G.press(l, T); if (why) P.vib('tap'); }
    off(l, T) { this.on[l] = Math.max(0, this.on[l] - 1); if (!this.on[l]) this.G.release(l, T); }
    key(code, T, on) { const l = KEY[code]; if (l === undefined) return false; if (on) { this.kd.add(code); this.hit(l, T); } else if (this.kd.delete(code)) this.off(l, T); return true; }
    down(id, x, y, T, type) { const L = this.G.L; if (type === 'mouse' && Math.abs(x - L.cx) > L.w * .75) return; if (y < L.top + (L.line - L.top) * .3) return; const u = this.lane(x, y), a = C(Math.floor(u), 0, 3), f = u - a, l = this.G.judge.pick(a, f < .27 ? a - 1 : f > .73 ? a + 1 : -1, T); this.ptr.set(id, l); this.hit(l, T, 1); }
    move() { } up(id, T) { const l = this.ptr.get(id); if (l === undefined) return; this.ptr.delete(id); this.off(l, T); }
    clear(T) { for (const l of this.ptr.values()) this.off(l, T); this.ptr.clear(); for (const c of this.kd) this.off(KEY[c], T); this.kd.clear(); this.on.fill(0); }
    ev(e) {
      const G = this.G, L = G.L;
      if (e.type === 'judge') { const n = this.N[e.i]; if (!n) return; if (n.end && !e.long) this.st[e.i] = e.j === 'miss' ? 2 : 3; else this.st[e.i] = e.j === 'miss' ? (n.end ? 5 : 2) : 1; if (e.j !== 'miss') { const x = L.cx + (n.lane - 1.5) * L.lw, end = n.end && e.long; this.hitT[n.lane] = 0; G.fx.hit(x, L.line, e.j, Math.min(40, L.lw * .34)); if (end) { this.endT[n.lane] = 0; G.fx.ring(x, L.line, e.j, L.lw * .25, L.lw * .95); G.fx.burst(x, L.line, 8, 340, P.K.w, 1, 200); } P.sfx('tap', { vol: .7, rate: end ? 1.26 : 1, pan: (n.lane - 1.5) * .25 }); } }
      else if (e.type === 'hold') { if (this.st[e.i] < 4 && this.st[e.i] !== 1) this.st[e.i] = e.on ? 3 : 5; }
    }
    draw(g) {
      const G = this.G, S = A.S, L = G.L, t = G.t, N = this.N, st = this.st, la = (G.chart.pre || 1.5) / P.opt('speed'), K = 1 / L.ts - 1, D = L.line - L.vy, hid = G.chart.mod && G.chart.mod.hidden, pu = Math.exp(-(G.beat - Math.floor(G.beat)) * 5);
      A.put(g, S.lanes, L.W / 2, (L.top + L.H) / 2);
      /* bar lines, so that the beat can be seen */
      const b0 = Math.ceil(G.beat); g.fillStyle = '#fff'; for (let b = b0; b < b0 + 16; b++) { const p = (b * G.spb - t) / la; if (p > 1) break; const s = 1 / (1 + K * p); g.globalAlpha = (b % 4 ? .1 : .34) * (1 - p); g.fillRect(L.cx - L.w * s / 2, L.vy + D * s, L.w * s, b % 4 ? 1 : 2); }
      for (let i = 0; i < 4; i++) { const a = this.on[i] ? 1 : C(1 - this.keyT[i] / .18, 0, 1); if (a > 0) { g.globalAlpha = a * (this.hitT[i] < this.keyT[i] + .03 ? .85 : .4); g.drawImage(S.beam[i].c, L.cx - L.w / 2, L.top, L.w, L.line - L.top); if (S.padHit) { const h = S.padHit[i]; A.put(g, h, L.cx + (i - 1.5) * L.lw, L.line + h.h / 2); } } } g.globalAlpha = 1;
      G.fx.below(g, L, G.judge.state.fever); A.put(g, S.line, L.cx, L.line, 1 + .015 * pu);
      while (this.head < N.length && ((N[this.head].end || N[this.head].at) < t - .6)) this.head++;
      let z = this.head; while (z < N.length && N[z].at < t + la) z++;
      for (let i = z - 1; i >= this.head; i--) {
        const n = N[i], q = st[i]; if (q === 1) continue; let p = (n.at - t) / la; const hold = q === 3; if (hold) p = 0; if (p < -.6) p = -.6; const s = 1 / (1 + K * p), y = L.vy + D * s, x = L.cx + (n.lane - 1.5) * L.lw * s, dead = q === 2 || q === 5; let a = p > .88 ? (1 - p) / .12 : 1; if (hid) a *= C((p - .3) / .22, 0, 1); if (dead) a *= .32; if (p < -.12 && !n.end) a *= C(1 + (p + .12) * 5, 0, 1);
        if (n.end) { const pe = Math.min(1, (n.end - t) / la); if (pe < -.05) continue; const p0 = q === 5 ? Math.max(p, 0) : p, sa = 1 / (1 + K * p0), ya = L.vy + D * sa, xa = L.cx + (n.lane - 1.5) * L.lw * sa, se = 1 / (1 + K * pe), ye = L.vy + D * se, xe = L.cx + (n.lane - 1.5) * L.lw * se, wa = L.nw * .36 * sa, we = L.nw * .36 * se; g.beginPath(); g.moveTo(xa - wa, ya); g.lineTo(xa + wa, ya); g.lineTo(xe + we, ye); g.lineTo(xe - we, ye); g.closePath(); g.globalAlpha = (hold ? .92 : .6) * (dead ? .35 : 1) * (hid ? .6 : 1); g.fillStyle = P.LANE[n.lane]; g.fill(); g.lineWidth = hold ? 3.5 : 2; g.strokeStyle = A.edge; g.globalAlpha *= hold ? 1 : .75; g.stroke(); if (pe < 1) A.put(g, S.tailEnd[n.lane], xe, ye, se);
          if (hold) { g.fillStyle = '#fff'; for (let j = 0; j < 4; j++) { const u = (G.now * 1.5 + j / 4) % 1, v = u * u, yy = ye + (ya - ye) * v, ww = (we + (wa - we) * v) * 1.7; g.globalAlpha = .5 * u; g.fillRect(xe + (xa - xe) * v - ww / 2, yy, ww, 2 + 5 * v); } // light runs down to the finger
            g.globalAlpha = .75 + .25 * Math.sin(G.now * 30); g.globalCompositeOperation = 'lighter'; A.put(g, S.lglow[n.lane], x, L.line, 1); g.globalCompositeOperation = 'source-over'; if (this.sp > .035) { this.sp = 0; G.fx.burst(x, L.line, 1, 260, P.K.w, .8, 260); } } }
        g.globalAlpha = Math.max(0, a); A.put(g, S.note[n.lane], x, y, s);
      }
      for (let i = 0; i < 4; i++) if (this.endT[i] < .2) { const k = this.endT[i] / .2; g.globalAlpha = (1 - k) * .95; A.put(g, S.tailEnd[i], L.cx + (i - 1.5) * L.lw, L.line, 1 + k * .7); } // the end of a hold snaps
      g.globalAlpha = 1;
    }
    auto(t) { const N = this.N; while (this.ap < N.length && t >= N[this.ap].at) { const n = N[this.ap++]; this.keyT[n.lane] = 0; this.on[n.lane] = 1; this.G.press(n.lane, n.at); this.rel.push([n.end || n.at + .06, n.lane]); } for (let i = 0; i < this.rel.length; i++) if (t >= this.rel[i][0]) { const [a, l] = this.rel.splice(i--, 1)[0]; this.on[l] = 0; this.G.release(l, a); } }
  };
})();
