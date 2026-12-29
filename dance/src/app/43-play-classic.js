/* Classic: type the row of arrows, confirm when the ball runs through the bright zone (beat 4). */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp;
  const KEY = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, KeyA: 0, KeyS: 1, KeyW: 2, KeyD: 3, Space: 'ok', Enter: 'ok', NumpadEnter: 'ok', Numpad4: 0, Numpad5: 1, Numpad2: 1, Numpad8: 2, Numpad6: 3 };
  P.Classic = class {
    constructor(G) { this.G = G; this.R = G.chart.rounds; this.cur = 0; this.typed = 0; this.done = false; this.pop = new Float32Array(16).fill(9); this.bad = new Float32Array(16).fill(9); this.inT = 9; this.shake = 9; this.old = -1; this.oldT = 9; this.oldJ = ''; this.oldN = 0; this.padT = new Float32Array(4).fill(9); this.okT = 9; this.bump = 9; this.ap = 0; this.ptr = new Map(); this.pz = new Float32Array(5); this.pv = new Float32Array(5); this.judT = 9; this.fly = []; for (let i = 0; i < 6; i++) this.fly.push({ x: 0, y: 0, u: 0, v: 0, t: 9 }); this.fi = 0; }
    step(dt) { this.judT += dt; for (const q of this.fly) q.t += dt; const e = Math.min(dt, .025); for (let i = 0; i < 5; i++) { this.pv[i] += ((this.held(i < 4 ? i : 'ok') ? 1 : 0) - this.pz[i]) * 1300 * e; this.pv[i] *= Math.max(0, 1 - 34 * e); this.pz[i] += this.pv[i] * e; } // buttons give way and spring back
      for (let i = 0; i < 16; i++) { this.pop[i] += dt; this.bad[i] += dt; } this.inT += dt; this.shake += dt; this.oldT += dt; this.okT += dt; this.bump += dt; for (let i = 0; i < 4; i++) this.padT[i] += dt; }
    press(k, T) { if (k === 'ok') { this.okT = 0; this.G.press('ok', T); } else { this.padT[k] = 0; this.G.press(k, T); } }
    key(code, T, on) { const k = KEY[code]; if (k === undefined) return false; if (on) this.press(k, T); return true; }
    down(id, x, y, T, type) {
      const L = this.G.L; if (!L.pad) return; const p = L.pad, o = L.ok, dx = x - p.x, dy = y - p.y, h = p.s / 2;
      if (Math.hypot(x - o.x, y - o.y) < o.d * .5 + (Math.hypot(dx, dy) < h ? 0 : 34) || ((L.side ? x < (p.x - h + o.x + o.d / 2) / 2 : x > (p.x + h + o.x - o.d / 2) / 2) && y > o.y - o.d * .5 - 34)) { this.ptr.set(id, 'ok'); this.press('ok', T); P.vib('tap'); return; }
      if (Math.abs(dx) < h * 1.32 && Math.abs(dy) < h * 1.32) { const k = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 3) : (dy < 0 ? 2 : 1); this.ptr.set(id, k); this.press(k, T); P.vib('tap'); }
    }
    move() { } up(id) { this.ptr.delete(id); } clear() { this.ptr.clear(); }
    held(k) { for (const v of this.ptr.values()) if (v === k) return true; return false; }
    ev(e) {
      const G = this.G;
      if (e.type === 'key' && e.ok) { this.pop[e.pos] = 0; this.typed = e.pos + 1; const p = this.at(e.pos, this.R[this.cur].n), pd = G.L.pad; if (pd) for (let d = 0; d < 4; d++) if (this.held(d) && this.padT[d] === 0) { const q = this.fly[this.fi = (this.fi + 1) % 6], r = pd.s * .3; q.x = pd.x + [-r, 0, 0, r][d]; q.y = pd.y + [0, r, -r, 0][d]; q.u = p.x; q.v = p.y; q.t = 0; } G.fx.burst(p.x, p.y, 4, 190, P.K.w, .6, 60); if (this.typed === this.R[this.cur].n) { this.bump = 0; P.sfx('ok', { vol: .7 }); } else P.sfx('tap', { vol: .55, rate: 1 + e.pos * .045 }); }
      else if (e.type === 'key') { this.bad[Math.min(15, e.pos === undefined ? this.typed : e.pos)] = 0; this.shake = 0; P.sfx('wrong', { vol: .6 }); P.vib('wrong'); }
      else if (e.type === 'reset') { if (this.typed) this.shake = Math.min(this.shake, .05); this.typed = 0; }
      else if (e.type === 'round') { this.cur = e.i; this.typed = 0; this.done = false; this.inT = 0; }
      else if (e.type === 'judge') { const L = G.L, x = L.bar.x + L.bar.w * .25, rd = this.R[e.i]; this.old = e.i; this.oldT = 0; this.oldJ = e.j; this.oldN = this.typed; if (e.i === this.cur) this.done = true; G.fx.hit(x, L.bar.y, e.j, 30); if (e.j !== 'miss') { this.judT = 0; if (L.ok) G.fx.ring(L.ok.x, L.ok.y, e.j, L.ok.d * .5, L.ok.d * .78); } if (e.j !== 'miss' && rd) for (let i = 0; i < rd.n; i++) { const p = this.at(i, rd.n); G.fx.burst(p.x, p.y, e.j === 'perfect' ? 5 : 3, 260, P.K.p, .8, 120); } if (rd && rd.fin && e.j === 'perfect') { G.fx.burst(L.word.x, L.word.y, 40, 520, P.K.p, 1.3); } }
    }
    size(n) { const L = this.G.L; return Math.min(1, L.keyW / n / (L.key * 1.03)); }
    at(i, n) { const L = this.G.L, k = this.size(n), o = this._p || (this._p = { x: 0, y: 0 }); o.x = L.row.x + (i - (n - 1) / 2) * L.key * 1.03 * k; o.y = L.row.y; return o; }
    row(g, rd, typed, out) {
      const S = A.S, L = this.G.L, t = this.G.t, n = rd.n, k0 = this.size(n), dx = this.shake < .3 && !out ? Math.sin(this.shake * 55) * 9 * (1 - this.shake / .3) : 0, hid = this.G.chart.mod && this.G.chart.mod.hidden ? C((t - rd.show - (rd.at - rd.show) * .4) / .3, 0, 1) : 0;
      for (let i = 0; i < n; i++) {
        const p = this.at(i, n), lit = i < typed, set = S.key[(rd.rev[i] ? 'r' : '') + (lit ? 'lit' : 'on')], s = set[rd.keys[i]]; let k = k0, y = p.y, x = p.x + dx, a = 1;
        if (out) { const u = C(this.oldT / .26, 0, 1); a = 1 - u; if (this.oldJ === 'miss' || !typed) y += u * u * 34; else { k *= 1 + u * .35; y -= u * 16; } }
        else { const u = C((this.inT - i * .016) / .15, 0, 1), e = 1 - (1 - u) * (1 - u) * (1 - u); a = u; x += (1 - e) * 60; if (lit) { const q = this.pop[i]; if (q < .2) { k *= 1 + .38 * Math.sin(q / .2 * Math.PI); y -= 9 * Math.sin(q / .2 * Math.PI); } if (typed === n && this.bump < .26) y -= Math.sin(C((this.bump - i * .012) / .2, 0, 1) * Math.PI) * 7; } else if (i === typed) k *= 1.1 + .03 * Math.sin(this.G.beat * Math.PI * 2); }
        if (a <= 0) continue; g.globalAlpha = a; if (hid && !lit && !out) { A.put(g, S.key.blank, x, y, k); g.globalAlpha = a * (1 - hid); } A.put(g, s, x, y, k); if (!out && this.bad[i] < .28) { g.globalAlpha = 1 - this.bad[i] / .28; A.put(g, S.key.err, x, y, k * 1.08); }
      } g.globalAlpha = 1;
    }
    draw(g) {
      const G = this.G, S = A.S, L = G.L, t = G.t, beat = G.beat, R = this.R, b = L.bar, spb = G.spb, bar = Math.floor(beat / 4), pos = (beat / 4 - bar), rd = R[this.cur];
      let at = rd && !this.done ? rd.at : this.done && R[this.cur + 1] ? R[this.cur + 1].at : -99; const here = Math.floor(at / spb / 4 + 1e-6) === bar, near = here ? Math.abs(t - at) : 9;
      A.put(g, S.bar, b.x, b.y); if (this.judT < .24) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4 * (1 - this.judT / .24); A.put(g, S.bar, b.x, b.y); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } const zx = b.x + b.w * .25; A.put(g, here ? S.zone : S.zoneOff, zx, b.y, here ? 1 + .16 * C(1 - near / .22, 0, 1) : 1);
      const bx = b.x + b.w * (pos - .5), f = beat - Math.floor(beat), pu = Math.exp(-f * 6), o = b.h * .07; if (beat > -4.2) { A.put(g, S.tail, bx - b.h * 1.5, b.y, 1); A.put(g, S.ball, bx, b.y, 1 + .28 * pu + (near < .1 ? .15 : 0)); }
      if (this.old >= 0 && this.oldT < .26) this.row(g, R[this.old], this.oldN, true);
      if (rd && !this.done && t >= rd.show - .02 && G.playing) { if (rd.fin) A.put(g, S.fin, L.row.x, L.row.y - L.key * .5 - 12); this.row(g, rd, this.typed, false); }
      const nx = R[this.done ? this.cur + 1 : this.cur + 1]; if (nx && t > nx.show - 4.2 * spb && (this.done || t > (rd ? rd.show : 0))) { const x = b.x + b.w * .5 - 4, y = b.y + b.h * .5 + 13; g.globalAlpha = .92; const w = A.number(g, S.nextN, nx.n, x, y, 1, 'r'); A.put(g, S.next, x - w - S.next.tw * .5 - 5, y); g.globalAlpha = 1; }
      if (!L.touch && S.space && (here || t < 0)) { g.globalAlpha = P.opt('keys') ? .95 : 0; A.put(g, S.space, zx, b.y + b.h * .5 + 20, this.okT < .12 ? .9 : near < .1 ? .95 : 1); g.globalAlpha = 1; }
      if (L.pad) { this.pads(g, S, L, rd, near, at, t, pu); this.flies(g, S); }
    }
    /* a spark runs from the pressed arrow to its key */
    flies(g, S) { g.lineCap = 'round'; for (const q of this.fly) if (q.t < .15) { const k = q.t / .15, e = 1 - (1 - k) * (1 - k), b = Math.max(0, e - .3), x = q.x + (q.u - q.x) * e, y = q.y + (q.v - q.y) * e; g.globalAlpha = .75 * (1 - k * k); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(q.x + (q.u - q.x) * b, q.y + (q.v - q.y) * b); g.lineTo(x, y); g.stroke(); A.put(g, S.white, x, y, .3); } g.globalAlpha = 1; }
    pads(g, S, L, rd, near, at, t, pu) {
      for (let d = 0; d < 4; d++) { const h = this.held(d), q = this.padT[d], z = 1 - .04 * this.pz[d]; A.put(g, S.pad[d], L.pad.x, L.pad.y, z); if (q < .16 || h) { g.globalAlpha = h ? 1 : 1 - q / .16; A.put(g, S.padOn[d], L.pad.x, L.pad.y, z); g.globalAlpha = 1; } }
      const full = rd && !this.done && this.typed === rd.n, k = (1 + (full ? .06 : .025) * pu) * (1 - .075 * this.pz[4]); A.put(g, full ? S.ok[1] : S.ok[0], L.ok.x, L.ok.y, k); if (this.okT < .18) { g.globalAlpha = 1 - this.okT / .18; A.put(g, S.ok[2], L.ok.x, L.ok.y, k); g.globalAlpha = 1; } A.put(g, S.okW, L.ok.x, L.ok.y, k);
      const lead = (at - t) / this.G.spb; if (full && lead > -.2 && lead < 2) { g.globalAlpha = C(1 - lead / 2, .15, 1); A.put(g, S.okR, L.ok.x, L.ok.y, 1 + Math.max(0, lead) * .3); g.globalAlpha = 1; }
    }
    /* the scripted player */
    auto(t) { const rd = this.R[this.ap]; if (!rd) return; if (this.au === undefined) this.au = 0; const n = rd.n, a = rd.show + .12, z = rd.at - .45 * this.G.spb, tk = i => a + (z - a) * (i + .5) / n; while (this.au < n && t >= tk(this.au)) { this.press(DN.Chart.need ? DN.Chart.need(rd, this.au) : rd.rev[this.au] ? 3 - rd.keys[this.au] : rd.keys[this.au], tk(this.au)); this.au++; } if (this.au >= n && t >= rd.at) { this.press('ok', rd.at); this.ap++; this.au = 0; } }
  };
})();
