/* DN.Performer: one dancer's body. Takes the choreography, gives a pose for any beat (jumps in time are fine): moves melt into each other with real steps, how grand depends on p.tier, everybody has a style of their own, a miss makes a stumble. No three.js in here. */
(function () {
  'use strict';
  const { Rig, Q, clamp, smooth } = DN, NS = Rig.N, FT = Rig.FT, FN = 12, mv = () => DN.Moves;
  DN.Motion = { load: () => DN.Motion._p || (DN.Motion._p = DN.Files.bin('moves.bin').then(b => { DN.Moves.use(b); return true; }).catch(e => { DN.Motion._p = null; throw e; })) };   // the captured dances; without them the others are danced

  const swapF = { blinkL: 'blinkR', blinkR: 'blinkL' };
  /* which way round every joint goes in a change, settled once, so that it cannot turn over on the way */
  const sg = (x, y, i) => { const o = 3 + i * 4; return x[o] * y[o] + x[o + 1] * y[o + 1] + x[o + 2] * y[o + 2] + x[o + 3] * y[o + 3] < 0 ? -1 : 1; }, yaw = (S, o) => Math.atan2(2 * (S[o + 3] * S[o + 1] + S[o] * S[o + 2]), 1 - 2 * (S[o] * S[o] + S[o + 1] * S[o + 1])), wrap = a => a - Math.PI * 2 * Math.round(a / Math.PI / 2), dot4 = (a, b, o) => a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3];
  const free = (S, s) => { const o = FT + s * FN; return Math.hypot(S[o] - S[0], S[o + 2] - S[2]) + S[o + 1] * 4; };                                  // how little weight a foot carries: that one steps first
  const wayOf = (a, b) => { const w = { a: a.slice(), b: b.slice(), s: Array.from({ length: 14 }, (_, i) => sg(a, b, i)), f: [1, 1], first: free(a, 0) >= free(a, 1) ? 0 : 1 }, dh = wrap(yaw(b, 3) - yaw(a, 3)); for (const s of [0, 1]) { const o = FT + s * FN + 3, df = wrap(yaw(b, o) - yaw(a, o)); w.f[s] = (dot4(a, b, o) < 0 ? -1 : 1) * (Math.abs(dh) > 1.2 && Math.abs(df) > 1.6 && df * dh < 0 ? -1 : 1); } return w; };      // the feet turn the same way as the hips
  const pa = [0, 0, 0], pb = [0, 0, 0], hq = [0, 0, 0, 1];
  /* from state A to state B, u 0..1: hips first, arms last, the feet one after the other and lifted if they have a way to go */
  function trans(A, Bs, u, out, first, way) {
    if (way) first = way.first;
    const kb = smooth(u / .85), kc = smooth((u - .05) / .85), ka = smooth((u - .12) / .88), qk = i => i === 0 ? kb : i < 6 ? kc : ka;
    for (let j = 0; j < 3; j++) out[j] = A[j] + (Bs[j] - A[j]) * kb; for (let i = 0; i < 14; i++) Rig.slerp(out, 3 + i * 4, A, 3 + i * 4, Bs, 3 + i * 4, qk(i), way ? way.s[i] * sg(A, way.a, i) * sg(Bs, way.b, i) : 0);
    for (let s = 0; s < 2; s++) { const f = FT + s * FN, w = clamp((u - (s === first ? .04 : .48)) / .48, 0, 1), k = smooth(w), dx = Bs[f] - A[f], dz = Bs[f + 2] - A[f + 2], far = Math.hypot(dx, dz), turn = 1 - Math.abs(A[f + 3] * Bs[f + 3] + A[f + 4] * Bs[f + 4] + A[f + 5] * Bs[f + 5] + A[f + 6] * Bs[f + 6]), big = smooth(far / .05), bt = smooth(turn / .06), go = big + bt > .1, up = Math.sin(Math.PI * w) * Math.min(.14, .035 * Math.max(big, bt * .8) + far * .2 + turn * .12);
      for (let j = 0; j < 3; j++) out[f + j] = A[f + j] + (Bs[f + j] - A[f + j]) * k; out[f + 1] += up; Rig.slerp(out, f + 3, A, f + 3, Bs, f + 3, k, way ? way.f[s] * (dot4(A, way.a, f + 3) < 0 ? -1 : 1) * (dot4(Bs, way.b, f + 3) < 0 ? -1 : 1) : 0); out[f + 7] = A[f + 7] + (Bs[f + 7] - A[f + 7]) * k;
      /* knees: seen from the hips */ Q.rot(pa, Q.inv(hq, [A[3], A[4], A[5], A[6]]), [A[f + 8], A[f + 9], A[f + 10]]); Q.rot(pb, Q.inv(hq, [Bs[3], Bs[4], Bs[5], Bs[6]]), [Bs[f + 8], Bs[f + 9], Bs[f + 10]]); for (let j = 0; j < 3; j++) pa[j] += (pb[j] - pa[j]) * kb; Q.rot(pa, [out[3], out[4], out[5], out[6]], pa); out[f + 8] = pa[0]; out[f + 9] = pa[1]; out[f + 10] = pa[2]; out[f + 11] = go && w > 0 && w < 1 ? 0 : k < .5 ? A[f + 11] : Bs[f + 11]; }
    return out;
  }
  const scale = (S, i, k) => { const o = 3 + i * 4; if (S[o + 3] < 0) for (let j = 0; j < 4; j++) S[o + j] = -S[o + j]; for (let j = 0; j < 3; j++) S[o + j] *= k; const l = Math.hypot(S[o], S[o + 1], S[o + 2], S[o + 3]); for (let j = 0; j < 4; j++) S[o + j] /= l; };       // a small turn made larger or smaller
  const qa = [0, 0, 0, 1], qb = [0, 0, 0, 1], turnBy = (S, i, x, y, z) => { const o = 3 + i * 4; qa[0] = S[o]; qa[1] = S[o + 1]; qa[2] = S[o + 2]; qa[3] = S[o + 3]; Q.euler(qb, x, y, z); Q.mul(qa, qa, qb); S[o] = qa[0]; S[o + 1] = qa[1]; S[o + 2] = qa[2]; S[o + 3] = qa[3]; };
  const QS = [...Array.from({ length: 14 }, (_, i) => 3 + i * 4), FT + 3, FT + FN + 3], PS = [0, 1, 2, ...[0, 1, 2, 7].flatMap(j => [FT + j, FT + FN + j])];                       // where the turns and the places are in a state
  const HANG = (() => { let q = null; return () => { if (q) return q; const c = Rig.bake({ beats: 1, keys: [[0, { F: [.12, 0, 12], A: { at: [.3, -.86, .16] } }]] }); return q = c.s.slice(0, NS); }; })();

  DN.Performer = class {
    constructor(choreo, o = {}) {
      this.choreo = choreo || null; const d = (DN.DANCERS || []).find(x => x.id === o.style) || {}; this.sex = o.sex || d.sex || 'f'; const r = DN.rng((o.style || '') + '/' + (o.seed === undefined ? 0 : o.seed)); this.r = r;
      this.st = { amp: .97 + r() * .07, late: r() * .03, head: (r() - .5) * .08, hip: this.sex === 'f' ? 1.15 + r() * .5 : -.1 + r() * .4, wide: this.sex === 'f' ? .92 + r() * .06 : 1.03 + r() * .07, bounce: .92 + r() * .2, ...(o.st || {}) };
      if (o.late !== undefined) this.st.late = o.late; this.skel = o.skel || d.skel || null; if (this.skel && !this.skel.off) this.skel = DN.skel(this.skel); this.tier = 1; this._t = 1; this._m = 'idle'; this._clock = r() * 20; this._mt = r() * 8; this._n = r.int(4); this.beat = 0;
      if (!this.skel && o.style && DN.Dancer && DN.Dancer.load) Promise.resolve(DN.Dancer.load(o.style)).then(a => { if (a && a.h && a.h.bones) { const m = {}; for (const v of a.h.bones.slice(0, 22)) m[v[0]] = v.slice(2, 5); this.skel = DN.skel(m); } }).catch(() => {});       // legs of the right length
      this.S = new Float32Array(NS); this.A = new Float32Array(NS); this.B = new Float32Array(NS); this.C = new Float32Array(NS); this.old = null; this._from = null; this._face = {}; this.miss = null; this.pulse = null; this._pick();
    }
    get now() { return this._m; }
    /* 'idle' | 'ready' | 'dance' | 'win' | 'lose' | 'greet' | 'show' ; greet goes back to what was before */
    mode(m) { if (m === undefined) return this._m; if (m === this._m && m !== 'greet') return this; if (m === 'greet' && this._m !== 'greet') this._back = this._m; const calm = (this._m === 'ready' && m === 'dance' && this.beat < 0) || (this._m === 'dance' && m === 'ready' && this.beat < -1); this._m = m; this._mt = 0; this._pick(); if (!calm) this._soft(.5); if (m !== 'dance') this.miss = this.pulse = this._off = null; return this; }
    _soft(sec) { if (this.old) { this._from = this.old.slice(); this._fw = null; this._left = this._all = sec; } }
    /* the same for a short jolt in full motion: only the difference fades, so it goes along with a turn */
    _jolt(sec) { if (this.old && !this._from) this._off = { a: this.old.slice(), d: null, t: sec, all: sec }; }
    _fade(S, dt) { const o = this._off; if (!o.d) { const d = o.d = new Float32Array(NS); for (let j = 0; j < NS; j++) d[j] = o.a[j] - S[j]; for (const i of QS) { Q.mul(qa, [o.a[i], o.a[i + 1], o.a[i + 2], o.a[i + 3]], Q.inv(qb, [S[i], S[i + 1], S[i + 2], S[i + 3]])); const g = qa[3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) d[i + j] = qa[j] * g; } } o.t -= dt; if (o.t <= 0) { this._off = null; return; } const k = smooth(o.t / o.all), id = [0, 0, 0, 1]; for (const j of PS) S[j] += o.d[j] * k; for (const i of QS) { Rig.slerp(qa, 0, id, 0, o.d, i, k, 1); Q.mul(qb, qa, [S[i], S[i + 1], S[i + 2], S[i + 3]]); for (let j = 0; j < 4; j++) S[i + j] = qb[j]; } }
    _pick() { const l = Object.values(DN.MOVES).filter(m => m.mode === this._m && (!m.sex || m.sex === this.sex)); this._clip = l.length ? l[(this._n++) % l.length].id : 'ready'; }
    /* after a judgement: j = perfect great good bad miss, px = perfects in a row */
    hit(j, beat, px) { if (beat === undefined) beat = this.beat; if (j === 'miss' || j === 'bad') { if (this.miss && beat >= this.miss.b && beat - this.miss.b < 2) { if (j === 'bad' || (this.miss.k > .8 && beat - this.miss.b < 1.6)) return; this._jolt(.22); } this.miss = { b: beat, k: j === 'miss' ? 1 : .4, dir: this.r() < .5 ? -1 : 1 }; } else if (j === 'perfect' || j === 'great') this.pulse = { b: beat, k: j === 'perfect' ? Math.min(1.5, .8 + (px || 0) * .12) : .5 }; }

    /* the dance at a beat -> state, hands, face */
    _entry(i, b, out, bpm) { const e = this.choreo.list[i], c = mv().clip(e.id); let x = (b - e.at) * e.rate; const slow = clamp((128 - bpm * e.rate) / 110, 0, .38); x += slow * Math.sin(2 * Math.PI * x) / (2 * Math.PI) * (x < 0 && !c.loop ? 0 : 1); Rig.read(c, x, out); if (e.mir) Rig.mirror(out); this._x = x; this._e = e; this._c = c; return out; }
    _way(i, bpm) { const PRE = clamp(.8 * bpm / 120, .7, 1.1); if (this._wi === i && this._wc === mv().caps) return this._w; const b = this.choreo.list[i].at, A = new Float32Array(NS), B2 = new Float32Array(NS), c = this._c, x = this._x, e = this._e; if (i) this._entry(i - 1, b - PRE * .5, A, bpm); else Rig.read(mv().clip('ready'), b - PRE * .5, A); this._entry(i, b - PRE * .5, B2, bpm); this._c = c; this._x = x; this._e = e; this._wi = i; this._wc = mv().caps; return this._w = wayOf(A, B2); }
    _marks(c, x, mir, o) { const t = c.loop && x >= 0 ? x % c.beats : x; let h = c.hands.length ? c.hands[c.loop ? c.hands.length - 1 : 0][1] : ['relax', 'relax'], f = c.faces.length ? c.faces[c.loop ? c.faces.length - 1 : 0][1] : null; for (const m of c.hands) if (m[0] <= t) h = m[1]; for (const m of c.faces) if (m[0] <= t) f = m[1]; o.h = mir ? [h[1], h[0]] : h; o.f = f; o.mir = mir; return o; }
    _dance(b, S, bpm) { const PRE = clamp(.8 * bpm / 120, .7, 1.1);
      const L = this.choreo.list, mk = this._mk || (this._mk = {}); if (b < L[0].at) { const c = mv().clip('ready'); Rig.read(c, b, S); this._marks(c, ((b % c.beats) + c.beats) % c.beats, false, mk); this._sec = 'ready'; if (b > L[0].at - PRE) { this._entry(0, b, this.B, bpm); this.A.set(S); trans(this.A, this.B, (b - L[0].at + PRE) / PRE, S, 0, this._way(0, bpm)); if (b > L[0].at - .35) this._marks(this._c, 0, L[0].mir, mk); } return; }
      const i = this.choreo.at(b), e = L[i], n = L[i + 1]; this._entry(i, b, S, bpm); this._sec = e.sec; this._now = e; const c = this._c, x = this._x;
      if (n && b > n.at - PRE && !(n.id === e.id && n.mir === e.mir)) { this.A.set(S); this._entry(i + 1, b, this.B, bpm); const u = (b - n.at + PRE) / PRE; trans(this.A, this.B, u, S, 0, this._way(i + 1, bpm)); if (u > .6) { this._marks(this._c, 0, n.mir, mk); return; } }
      this._marks(c, x, e.mir, mk);
    }
    /* fills P for this beat; dt in seconds since the last call */
    sample(beat, dt, P) {
      const S = this.S, bpm = this.choreo ? this.choreo.bpm : 120, st = this.st; dt = clamp(dt || 0, 0, .25); this._clock += dt; const jump = Math.abs(beat - this.beat) > 2; this.beat = beat; this._t += (clamp(this.tier, 0, 3) - this._t) * Math.min(1, dt * 2.5); if (jump && this._m === 'dance') { this._t = clamp(this.tier, 0, 3); this._from = this._off = null; this._face = {}; }
      const dance = this._m === 'dance' && this.choreo && this.choreo.list.length, T = this._t, mk = this._mk || (this._mk = {}); let b = beat - st.late * bpm / 60;
      if (dance) this._dance(b, S, bpm);
      else { const m = DN.MOVES[this._clip], c = mv().clip(this._clip); let x; if (m.beat && this.choreo) x = b; else { this._mt += dt * (m.bpm || 100) / 60; x = this._mt; if (x >= m.beats) { if (this._m === 'greet') { this._m = this._back || 'idle'; this._mt = 0; this._pick(); this._soft(.6); return this.sample(beat, 0, P); } if (this._m === 'idle' || this._m === 'win' || this._m === 'lose') { this._mt = 0; this._pick(); this._soft(this._m === 'win' ? .45 : 1); return this.sample(beat, 0, P); } if (!c.loop) x = m.beats; } } Rig.read(c, x, S); this._marks(c, x, false, mk); this._sec = this._m; }
      let face = mk.f, hands = mk.h, mir = mk.mir;
      /* how grand: from careful to all out */
      const amp = dance ? st.amp * (T < 2 ? .86 + T * .07 : 1 + (T - 2) * .05) : 1, wide = dance ? 1 + (amp - 1) * .55 : 1;
      if (dance) { const h = HANG(); for (let i = 1; i < 4; i++) scale(S, i, amp * (T > 2 ? 1 + (T - 2) * .08 : 1)); if (amp < 1) { const k = (1 - amp) * .55; for (const i of [7, 11]) Rig.quat(S, 3 + i * 4, S, 3 + i * 4, h, 3 + i * 4, k); }
        const dy = amp * (S[1] < 0 ? st.bounce : 1); S[1] *= dy; for (const o of [0, FT, FT + FN]) { S[o] *= wide; S[o + 2] *= wide; } S[FT + 1] *= dy; S[FT + FN + 1] *= dy; }
      /* style: hips with the weight, width of the stance */
      if (dance) { const mx = (S[FT] + S[FT + FN]) / 2, near = clamp(1.6 - Math.abs(S[FT] - S[FT + FN]) * 2, .3, 1), r = clamp((S[0] - mx) * st.hip * near, -.16, .16); turnBy(S, 0, 0, 0, r); turnBy(S, 1, 0, 0, -r * .7); turnBy(S, 2, 0, 0, -r * .45); S[FT] = mx + (S[FT] - mx) * st.wide; S[FT + FN] = mx + (S[FT + FN] - mx) * st.wide; }
      if (dance) turnBy(S, 5, 0, 0, st.head * .8);
      /* all out: head and chest take every beat, and at the end of a phrase the head is thrown round */
      if (dance && T > 1.6 && this._sec !== 'ready') { const k = Math.min(1, T - 1.6), c = Rig.curve(b - .03, 2); turnBy(S, 3, -.05 * k * c, 0, 0); turnBy(S, 5, .07 * k * (c - .3), 0, 0); const u = ((b % 8) + 8) % 8; if (T > 2.4 && u > 6.6 && u < 7.9 && this._now && !/turn|jump/.test(DN.MOVES[this._now.id].tag)) { const w = (u - 6.6) / 1.3, s = Math.sin(Math.PI * w) ** 2 * .27, d = this._now.mir ? 1 : -1; turnBy(S, 5, Math.sin(w * 6.283) * -s, 0, Math.sin(w * 6.283 + 1.57) * -s * d); turnBy(S, 4, Math.sin(w * 6.283) * -s * .6, 0, Math.sin(w * 6.283 + 1.57) * -s * d * .5); } }
      /* a perfect one: the chest pops */
      if (this.pulse) { const u = beat - this.pulse.b; if (u < 0 || u > .8) this.pulse = null; else { const k = Math.min(1, u / .12) * Math.exp(-u * 4.5) * this.pulse.k; turnBy(S, 1, .05 * k, 0, 0); turnBy(S, 3, -.13 * k, 0, 0); turnBy(S, 6, 0, 0, .09 * k); turnBy(S, 10, 0, 0, -.09 * k); S[1] -= .014 * k; } }
      /* a miss: lose the balance, catch yourself, back in within two beats */
      if (this.miss) { const u = beat - this.miss.b; if (u < 0 || u > 2) this.miss = null; else { const k = smooth(u / .32) * (1 - smooth((u - .9) / 1.05)) * this.miss.k, d = this.miss.dir, c = mv().clip('stumble'); Rig.read(c, u, this.C); if (d < 0) Rig.mirror(this.C); const W = this.miss.w || (this.miss.w = wayOf(S, this.C)); for (let i = 1; i < 14; i++) Rig.slerp(S, 3 + i * 4, S, 3 + i * 4, this.C, 3 + i * 4, k * (i < 6 ? .8 : .85), W.s[i] * sg(S, W.a, i) * sg(this.C, W.b, i)); S[1] = S[1] * (1 - k * .5) - .05 * k; const sw = Math.sin(Math.min(1, u / 1.7) * Math.PI * 2) * this.miss.k; S[0] += -d * .05 * sw; turnBy(S, 0, .05 * k, 0, d * .07 * sw); const f = FT + (d > 0 ? FN : 0), w = clamp(u / .4, 0, 1), v = clamp((u - 1.35) / .55, 0, 1); S[f] += -d * .11 * this.miss.k * (smooth(w) - smooth(v)); S[f + 1] = S[f + 1] * (1 - k * .6) + (Math.sin(Math.PI * w) + Math.sin(Math.PI * v)) * .05 * this.miss.k; if ((w > 0 && w < 1) || (v > 0 && v < 1)) S[f + 11] = 0; if (u > .1 && u < 1.5) { if (k > .3) hands = ['open', 'open']; if (this.miss.k > .6) face = u < 1.1 ? { o: .6, sorrow: .6 } : { joy: .3 }; } } }
      /* breath, small life */
      { const t = this._clock, br = Math.sin(t * 1.7), q = dance ? .35 : 1; turnBy(S, 2, -.012 * br * q, 0, 0); turnBy(S, 6, 0, 0, .012 * br * q); turnBy(S, 10, 0, 0, -.012 * br * q); turnBy(S, 5, .015 * Math.sin(t * .83 + 1) * q, .03 * Math.sin(t * .47) * q, .012 * Math.sin(t * .61 + 2) * q); }
      if (this._off) this._fade(S, dt);
      if (this._from) { this._left -= dt; if (this._left <= 0) this._from = null; else { this.C.set(S); if (!this._fw) this._fw = wayOf(this._from, this.C); trans(this._from, this.C, 1 - this._left / this._all, S, 0, this._fw); } }
      if (!this.old) this.old = new Float32Array(NS); this.old.set(S);
      Rig.solve(S, P, this.skel || DN.SKEL);
      P.hands[0] = hands[0]; P.hands[1] = hands[1];
      /* face: moves say what, it changes softly; in the chorus they sing along */
      const F = this._face, want = {}; if (face) for (const k in face) want[mir && swapF[k] || k] = face[k]; if (dance && want.joy) { const j = want.joy; want.joy = Math.min(j, .42 + (T > 2.4 && j >= 1 ? .3 : 0)); want.fun = Math.max(want.fun || 0, j * .45); } if (dance && this.choreo.mel && this._sec !== 'ready' && T > .8 && !want.a && !want.o) { const i = Math.floor(b * 4), ch = this.choreo.mel[i]; if (ch && ch !== '.' && (this._sec === 'chorus' || this._sec === 'verse')) { const v = ch === '-' ? this._v || 'a' : (this._v = 'aioeu'[(ch.charCodeAt(0) + i * 7) % 5]), u = b * 4 - i; want[v] = Math.max(want[v] || 0, (this._sec === 'chorus' ? .6 : .4) * (ch === '-' ? .7 : .5 + .5 * Math.sin(Math.PI * Math.min(1, u * 1.2)))); } }
      const s = jump || !dt ? 1 : 1 - Math.exp(-dt * 13); for (const k in F) if (!(k in want)) want[k] = 0; for (const k in want) { const v = F[k] || 0; F[k] = v + (want[k] - v) * s; if (F[k] < .01 && !want[k]) delete F[k]; } for (const k in P.face) if (!(k in F)) delete P.face[k]; for (const k in F) P.face[k] = F[k];
      return P;
    }
  };
  DN.Performer.load = DN.Motion.load;
  /* for tests and tools */
  DN.Performer.trans = trans;
})();
