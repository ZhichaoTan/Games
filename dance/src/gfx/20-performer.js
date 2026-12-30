/* DN.Performer: one dancer's body. Takes the choreography, gives a pose for any beat (jumps in time are fine): one run goes over into the next as a body does it (the speed is kept, the difference dies away, the feet stay where they stand until they step), how grand depends on p.tier, everybody has a style of their own, a miss makes a stumble. No three.js in here. */
(function () {
  'use strict';
  const { Rig, Q, clamp, smooth } = DN, NS = Rig.N, FT = Rig.FT, FN = 12, mv = () => DN.Moves;
  /* the captured dances; without them the others are danced. load: people standing about and the first tapes, for the first page; all: the rest too, before a song */
  DN.Motion = { load: () => DN.Motion._p || (DN.Motion._p = DN.Files.bin('moves.bin').then(b => { DN.Moves.use(b); return true; }).catch(e => { DN.Motion._p = null; throw e; })),
    all: () => DN.Motion._q || (DN.Motion._q = Promise.all([DN.Motion.load(), DN.Files.bin('moves-b.bin')]).then(([, b]) => { DN.Moves.use(b, true); return true; }).catch(() => { DN.Motion._q = null; return false; })) };

  const swapF = { blinkL: 'blinkR', blinkR: 'blinkL' };
  /* which way round every joint goes in a change, settled once, so that it cannot turn over on the way */
  const sg = (x, y, i) => { const o = 3 + i * 4; return x[o] * y[o] + x[o + 1] * y[o + 1] + x[o + 2] * y[o + 2] + x[o + 3] * y[o + 3] < 0 ? -1 : 1; }, yaw = (S, o) => Math.atan2(2 * (S[o + 3] * S[o + 1] + S[o] * S[o + 2]), 1 - 2 * (S[o] * S[o] + S[o + 1] * S[o + 1])), wrap = a => a - Math.PI * 2 * Math.round(a / Math.PI / 2), dot4 = (a, b, o) => a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3];
  const free = (S, s) => { const o = FT + s * FN; return Math.hypot(S[o] - S[0], S[o + 2] - S[2]) + S[o + 1] * 4; };                                  // how little weight a foot carries: that one steps first
  const wayOf = (a, b) => { const w = { a: a.slice(), b: b.slice(), s: Array.from({ length: 14 }, (_, i) => sg(a, b, i)), f: [1, 1], first: free(a, 0) >= free(a, 1) ? 0 : 1 }, dh = wrap(yaw(b, 3) - yaw(a, 3)); for (const s of [0, 1]) { const o = FT + s * FN + 3, df = wrap(yaw(b, o) - yaw(a, o)); w.f[s] = (dot4(a, b, o) < 0 ? -1 : 1) * (Math.abs(dh) > 1.2 && Math.abs(df) > 1.6 && df * dh < 0 ? -1 : 1); } return w; };      // the feet turn the same way as the hips
  /* ---------- going over from one motion into another. What differs at the start (and how fast it changes) dies away softly; a foot that stands stays where it is until it steps, best when the new motion steps anyway ---------- */
  const v3 = [0, 0, 0], q4 = [0, 0, 0, 1], q5 = [0, 0, 0, 1], NB = 14;
  const h0 = u => u >= 1 ? 0 : (1 - u) ** 3 * (1 + 3 * u + 6 * u * u), h1 = u => u >= 1 ? 0 : u * (1 - u) ** 3 * (1 + 3 * u), take = (S, i, o) => { o[0] = S[i]; o[1] = S[i + 1]; o[2] = S[i + 2]; o[3] = S[i + 3]; return o; };
  const diff = (A, B, i) => { Q.mul(q4, take(A, i, [0, 0, 0, 0]), Q.inv(q5, take(B, i, [0, 0, 0, 0]))); if (q4[3] < 0) for (let j = 0; j < 4; j++) q4[j] = -q4[j]; return Q.log([], q4); };
  const LAG = [.85, .85, .9, .95, 1, 1, 1, 1.05, 1.15, 1.2, 1, 1.05, 1.15, 1.2];                                               // hips first, hands last
  /* where the leg goes and where the knee looks, seen from the hips. When the leg goes elsewhere the knee is turned along with it */
  const legOf = (S, f) => { const o = Q.rot([], Q.inv([], take(S, 3, [])), [S[f] - S[0], S[f + 1] - S[1] - .95, S[f + 2] - S[2]]); o[0] -= f === FT ? .1 : -.1; o[1] += .07; return Rig.v3.norm(o); }, along = (k, d0, d1) => { const q = Q.from([], d0, d1); return Q.rot([], q, k); };
  const knee = (S, f) => Q.rot([], Q.inv([], take(S, 3, [])), [S[f + 8], S[f + 9], S[f + 10]]);
  /* A, B: both motions at time 0; A1, B1: a moment h earlier; steps: [[from, to], [from, to]] for the feet; T: how long. Any unit of time, the same everywhere */
  function over(A, A1, B, B1, h, T, steps, foot) {
    const o = { T, st: steps, A: A.slice(), p: [], r: [], k: [knee(A, FT), knee(A, FT + FN)], d: [legOf(A, FT), legOf(A, FT + FN)], v: [], f: [0, 1].map(s => diff(A, foot ? foot[s] : B, FT + s * FN + 3)), end: Math.max(T * 1.2, steps[0][1], steps[1][1]) }, lim = (v, x, m) => clamp(v * T, -m - Math.abs(x), m + Math.abs(x));
    for (let j = 0; j < 3; j++) { const x = A[j] - B[j]; o.p.push(x, lim((x - A1[j] + B1[j]) / h, x, .5)); }
    for (let i = 0; i < NB; i++) { const a = diff(A, B, 3 + i * 4), b = diff(A1, B1, 3 + i * 4); const far = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); for (let j = 0; j < 3; j++) o.r.push(a[j], far > .6 ? 0 : lim((a[j] - b[j]) / h, a[j], 3)); }
    for (let s = 0; s < 2; s++) { const f = FT + s * FN; o.v.push([0, 1, 2].map(j => A[f + 11] > .5 ? 0 : clamp((A[f + j] - A1[f + j]) / h, -3, 3))); }
    return o;
  }
  const turn1 = (o, S, s, kb, db, k, go) => { if (!go) return; const f = FT + s * FN, d = legOf(S, f), a = along(o.k[s], o.d[s], d), b = along(kb, db, d), x = Rig.v3.norm(Q.rot([], take(S, 3, []), [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k))); for (let j = 0; j < 3; j++) S[f + 8 + j] = x[j]; };
  function put(o, t, S) {
    const T = o.T; let u = t / (T * .95), a = h0(u), b = h1(u); for (let j = 0; j < 3; j++) S[j] += o.p[j * 2] * a + o.p[j * 2 + 1] * b;
    const kn = [knee(S, FT), knee(S, FT + FN)], ld = [legOf(S, FT), legOf(S, FT + FN)];
    for (let i = 0; i < NB; i++) { u = t / (T * LAG[i]); if (u >= 1) continue; a = h0(u); b = h1(u); const r = i * 6; for (let j = 0; j < 3; j++) v3[j] = o.r[r + j * 2] * a + o.r[r + j * 2 + 1] * b; Q.exp(q4, v3); Q.mul(q5, q4, take(S, 3 + i * 4, [0, 0, 0, 0])); for (let j = 0; j < 4; j++) S[3 + i * 4 + j] = q5[j]; }
    for (let s = 0; s < 2; s++) { const f = FT + s * FN, A = o.A, [t0, t1] = o.st[s], w = clamp((t - t0) / (t1 - t0), 0, 1); turn1(o, S, s, kn[s], ld[s], 1 - h0(t / T), w >= 1);
      if (w >= 1) continue; const k = smooth(w), far = Math.hypot(S[f] - A[f], S[f + 2] - A[f + 2]), turn = 1 - Math.abs(dot4s(A, S, f + 3)), dt = (t - t0) * (1 - w) ** 3;
      const lift = Math.max(0, Math.min(.12, .012 + far * .22 + turn * .25) - Math.max(S[f + 1], A[f + 1]) * .7) * Math.sin(Math.PI * w) * clamp(far / .02 + turn / .01, 0, 1); for (let j = 0; j < 3; j++) S[f + j] = A[f + j] + (S[f + j] - A[f + j]) * k + (w > 0 ? o.v[s][j] * dt : 0); S[f + 1] = Math.max(0, S[f + 1] + lift); if (w > 0) { for (let j = 0; j < 3; j++) v3[j] = o.f[s][j] * (1 - k); Q.exp(q4, v3); Q.mul(q5, q4, take(S, f + 3, [0, 0, 0, 0])); for (let j = 0; j < 4; j++) S[f + 3 + j] = q5[j]; } else for (let j = 3; j < 7; j++) S[f + j] = A[f + j]; S[f + 7] = A[f + 7] + (S[f + 7] - A[f + 7]) * k; S[f + 11] = w > 0 ? 0 : A[f + 11]; if (w > 0) { const z = Q.rot([], [S[f + 3], S[f + 4], S[f + 5], S[f + 6]], [0, 0, 1])[1]; S[f + 1] = Math.max(S[f + 1], z * .14, -z * .05); } turn1(o, S, s, kn[s], ld[s], 1 - h0(t / T), true); }
  }
  const dot4s = (a, b, o) => a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3];
  const scale = (S, i, k) => { const o = 3 + i * 4; if (S[o + 3] < 0) for (let j = 0; j < 4; j++) S[o + j] = -S[o + j]; for (let j = 0; j < 3; j++) S[o + j] *= k; const l = Math.hypot(S[o], S[o + 1], S[o + 2], S[o + 3]); for (let j = 0; j < 4; j++) S[o + j] /= l; };       // a small turn made larger or smaller
  const qa = [0, 0, 0, 1], qb = [0, 0, 0, 1], turnBy = (S, i, x, y, z) => { const o = 3 + i * 4; qa[0] = S[o]; qa[1] = S[o + 1]; qa[2] = S[o + 2]; qa[3] = S[o + 3]; Q.euler(qb, x, y, z); Q.mul(qa, qa, qb); S[o] = qa[0]; S[o + 1] = qa[1]; S[o + 2] = qa[2]; S[o + 3] = qa[3]; };
  const QS = [...Array.from({ length: 14 }, (_, i) => 3 + i * 4), FT + 3, FT + FN + 3], PS = [0, 1, 2, ...[0, 1, 2, 7].flatMap(j => [FT + j, FT + FN + j])];                       // where the turns and the places are in a state
  const HANG = (() => { let q = null; return () => { if (q) return q; const c = Rig.bake({ beats: 1, keys: [[0, { F: [.12, 0, 12], A: { at: [.3, -.86, .16] } }]] }); return q = c.s.slice(0, NS); }; })();

  DN.Performer = class {
    constructor(choreo, o = {}) {
      this.choreo = choreo || null; const d = (DN.DANCERS || []).find(x => x.id === o.style) || {}; this.sex = o.sex || d.sex || 'f'; const r = DN.rng((o.style || '') + '/' + (o.seed === undefined ? 0 : o.seed)); this.r = r;
      this.st = { amp: .97 + r() * .07, late: r() * .03, head: (r() - .5) * .08, hip: this.sex === 'f' ? 1.15 + r() * .5 : -.1 + r() * .4, wide: this.sex === 'f' ? .92 + r() * .06 : 1.03 + r() * .07, bounce: .92 + r() * .2, ...(o.st || {}) };
      if (o.late !== undefined) this.st.late = o.late; this.skel = o.skel || d.skel || null; if (this.skel && !this.skel.off) this.skel = DN.skel(this.skel); this.tier = 1; this._t = 1; this._m = 'idle'; this._clock = r() * 20; this._mt = r() * 8; this._n = r.int(4); this.beat = 0;
      if (!this.skel && o.style && DN.Dancer && DN.Dancer.load) Promise.resolve(DN.Dancer.load(o.style, o.fit)).then(a => { if (a && a.h && a.h.bones) { const m = {}; for (const v of a.h.bones.slice(0, 22)) m[v[0]] = v.slice(2, 5); this.skel = DN.skel(m); } }).catch(() => {});       // legs of the right length
      this.S = new Float32Array(NS); this.A = new Float32Array(NS); this.B = new Float32Array(NS); this.C = new Float32Array(NS); this.old = null; this._from = null; this._face = {}; this.miss = null; this.pulse = null; this._pick(); if (choreo && choreo.list && choreo.list.length && mv().caps) this._plan();            // here, not in the first picture of the song
    }
    get now() { return this._m; }
    /* 'idle' | 'ready' | 'dance' | 'win' | 'lose' | 'greet' | 'show' ; greet goes back to what was before */
    mode(m) { if (m === undefined) return this._m; if (m === this._m && m !== 'greet') return this; if (m === 'greet' && this._m !== 'greet') this._back = this._m; const calm = (this._m === 'ready' && m === 'dance' && this.beat < 0) || (this._m === 'dance' && m === 'ready' && this.beat < -1); this._home = this.old && (m === 'win' || m === 'lose') ? [this.old[0], this.old[2]] : this.old && m === 'greet' ? this._home : null; this._m = m; this._mt = 0; this._pick(); if (!calm) this._soft(this.old && m !== 'dance' ? .75 : .5); if (m !== 'dance') this.miss = this.pulse = this._off = null; return this; }
    /* from the pose of this moment (and its speed) into whatever comes now */
    _soft(sec) { if (this.old) { this._from = { A: this.old.slice(), A1: (this.old1 || this.old).slice(), h: this.oldh || .03, sec }; this._off = null; this._over = null; } }
    /* the same for a short jolt in full motion: only the difference fades, so it goes along with a turn */
    _jolt(sec) { if (this.old && !this._from && !this._over) this._off = { a: this.old.slice(), d: null, t: sec, all: sec }; }
    _fade(S, dt) { const o = this._off; if (!o.d) { const d = o.d = new Float32Array(NS); for (let j = 0; j < NS; j++) d[j] = o.a[j] - S[j]; for (const i of QS) { Q.mul(qa, [o.a[i], o.a[i + 1], o.a[i + 2], o.a[i + 3]], Q.inv(qb, [S[i], S[i + 1], S[i + 2], S[i + 3]])); const g = qa[3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) d[i + j] = qa[j] * g; } } o.t -= dt; if (o.t <= 0) { this._off = null; return; } const k = smooth(o.t / o.all), id = [0, 0, 0, 1]; for (const j of PS) S[j] += o.d[j] * k; for (const i of QS) { Rig.slerp(qa, 0, id, 0, o.d, i, k, 1); Q.mul(qb, qa, [S[i], S[i + 1], S[i + 2], S[i + 3]]); for (let j = 0; j < 4; j++) S[i + j] = qb[j]; } }
    _pick() { const l = Object.values(DN.MOVES).filter(m => m.mode === this._m && (!m.sex || m.sex === this.sex)); this._clip = l.length ? l[(this._n++) % l.length].id : 'ready'; }
    /* after a judgement: j = perfect great good bad miss, px = perfects in a row */
    hit(j, beat, px) { if (beat === undefined) beat = this.beat; if (j === 'miss' || j === 'bad') { if (this.miss && beat >= this.miss.b && beat - this.miss.b < 2) { if (j === 'bad' || (this.miss.k > .8 && beat - this.miss.b < 1.6)) return; this._jolt(.22); } this.miss = { b: beat, k: j === 'miss' ? 1 : .4, dir: this.r() < .5 ? -1 : 1 }; } else if (j === 'perfect' || j === 'great') this.pulse = { b: beat, k: j === 'perfect' ? Math.min(1.5, .8 + (px || 0) * .12) : .5 }; }

    /* one run at a beat -> state */
    _entry(i, b, out) { const e = this.choreo.list[i], c = mv().clip(e.id); let x = (b - e.at) * e.rate; if (e.hold !== undefined && x > e.hold - .6) { const u = (x - e.hold + .6) / 1.2; x = e.hold - .6 + .6 * (1 - Math.exp(-2 * u)); } this._x = x; this._c = c; Rig.read(c, x, out); if (e.mir) Rig.mirror(out); const s = this._sh && this._sh[i]; if (s) for (const o of [0, FT, FT + FN]) { out[o] += s[0]; out[o + 2] += s[1]; } return out; }
    /* where on the floor every run is danced, how the runs are joined. The same for everybody with the same dance */
    _plan() {
      const ch = this.choreo, L = ch.list; if (this._pc === mv().caps && this._pl === ch) return; this._pc = mv().caps; this._pl = ch; if (ch._plan && ch._planOf === mv().caps) { this._sh = ch._plan.sh; this._jo = ch._plan.jo; return; }
      const sh = this._sh = [], jo = this._jo = [], sec = ch.bpm / 60, A = new Float32Array(NS), A1 = new Float32Array(NS), B = new Float32Array(NS), B1 = new Float32Array(NS), h = .02 * sec, LX = .5, LZ = .5, ready = mv().clip('ready'), prev = (i, b, o) => i ? this._entry(i - 1, b, o) : Rig.read(ready, b, o);
      for (let i = 0; i < L.length; i++) {
        if (L[i].on) { sh[i] = sh[i - 1]; jo[i] = null; continue; } sh[i] = [0, 0]; let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (let k = i; k < L.length && (k === i || L[k].on); k++) { sh[k] = [0, 0]; for (let b = L[k].at; b < L[k].at + L[k].n; b += .5) { this._entry(k, b, B); x0 = Math.min(x0, B[0]); x1 = Math.max(x1, B[0]); z0 = Math.min(z0, B[2]); z1 = Math.max(z1, B[2]); } }
        const at = L[i].at, fit = (want, lo, hi, m) => hi - lo > 2 * m ? -(lo + hi) / 2 : clamp(want, -m - lo, m - hi); prev(i, at, A); this._entry(i, at, B); const mid = S => [(S[FT] + S[FT + FN]) * .3 + S[0] * .4, (S[FT + 2] + S[FT + FN + 2]) * .3 + S[2] * .4], a = mid(A), b = mid(B); sh[i] = [fit(a[0] - b[0], x0, x1, LX), fit(a[1] - b[1], z0, z1, LZ)];
        /* the more there is to change, the longer it takes */ prev(i, at - .45 * sec, A); this._entry(i, at - .45 * sec, B); const T = (.57 + .1 * Math.min(1.8, Q.angle(A.subarray(3, 7), B.subarray(3, 7))) + .12 * Math.min(1.5, Q.angle(A.subarray(31, 35), B.subarray(31, 35)) / 2 + Q.angle(A.subarray(47, 51), B.subarray(47, 51)) / 2)) * sec;
        /* early or late on the count, quick or slow: what looks softest at the hands */ let best = null; for (const [q, z] of [[.8, 1], [.8, 1.3], [.5, 1], [.45, 1.3], [.2, 1]]) { const c = this._join(i, at - T * z * q, T * z, h, prev, [A, A1, B, B1], sec); if (!best || c.c + .8 - q < best.c + .8 - best.q) { best = c; best.q = q; } } jo[i] = best;
      }
      ch._plan = { sh, jo }; ch._planOf = mv().caps;
    }
    _join(i, t0, T, h, prev, [A, A1, B, B1], sec) {
        prev(i, t0, A); prev(i, t0 - h, A1); this._entry(i, t0, B); this._entry(i, t0 - h, B1);
        /* the feet: when does the new motion lift them anyway? */
        const N = 30, d = T * 1.9 / N, up = [[], []]; for (let k = 0; k <= N; k++) { this._entry(i, t0 + k * d, B1); up[0].push(B1[FT + 11] < .5); up[1].push(B1[FT + FN + 11] < .5); } this._entry(i, t0 - h, B1);
        const len = T * .52, st = [0, 1].map(s => { const f = FT + s * FN, far = Math.hypot(A[f] - B[f], A[f + 2] - B[f + 2]); if (A[f + 11] < .5) { let k = 0; while (k < N && up[s][k]) k++; return { s, t: [0, clamp(k * d, len, len * 1.5)], fix: 1, far }; } let best = null; for (let k = 0; k < N; k++) if (up[s][k] && (!k || !up[s][k - 1])) { let j = k; while (j < N && up[s][j]) j++; const w = (j - k) * d; if (w > T * .22 && k * d < T * 1.15) { best = [k * d, k * d + clamp(w, len * .8, len * 2)]; break; } } return best ? { s, t: best, far } : { s, t: null, far }; });
        for (const q of st.slice().sort((p, q) => q.far - p.far)) if (!q.t) { const o = st[1 - q.s]; let bt = 0, bc = 9; for (let k = 0; k <= 12; k++) { const t = k / 12 * T * .95, e = t + len, c = (o.t ? Math.max(0, Math.min(e, o.t[1]) - Math.max(t, o.t[0])) / len * 2 : 0) + up[1 - q.s].reduce((m, v, j) => m + (v && j * d > t && j * d < e ? d / len : 0), 0) + t / T * .35; if (c < bc) { bc = c; bt = t; } } q.t = [bt, bt + len]; }
        const r = { t0, o: over(A, A1, B, B1, h, T, [st[0].t, st[1].t], st.map(q => this._entry(i, t0 + q.t[0], new Float32Array(NS)))) };
        const P = this._pp || (this._pp = DN.pose()), dt = sec / 24, pos = b => { if (b < t0) prev(i, b, B1); else { this._entry(i, b, B1); if (b < t0 + r.o.end) put(r.o, b - t0, B1); } const f = DN.fk(Rig.solve(B1, P)); return [9, 13, 0].map(j => [f.p[j * 3], f.p[j * 3 + 1], f.p[j * 3 + 2]]); }; let a = pos(t0 - 2 * dt), b = pos(t0 - dt); r.c = 0;
        for (let t = t0; t < t0 + T * 1.25; t += dt) { const c = pos(t); for (let j = 0; j < 3; j++) r.c = Math.max(r.c, Math.hypot(c[j][0] - 2 * b[j][0] + a[j][0], c[j][1] - 2 * b[j][1] + a[j][1], c[j][2] - 2 * b[j][2] + a[j][2]) * 24 * (j < 2 ? 1 : 2.5)); a = b; b = c; }
        return r;
    }
    _marks(c, x, mir, o) { const t = c.loop && x >= 0 ? x % c.beats : x; let h = c.hands.length ? c.hands[c.loop ? c.hands.length - 1 : 0][1] : ['relax', 'relax'], f = c.faces.length ? c.faces[c.loop ? c.faces.length - 1 : 0][1] : null; for (const m of c.hands) if (m[0] <= t) h = m[1]; for (const m of c.faces) if (m[0] <= t) f = m[1]; o.h = mir ? [h[1], h[0]] : h; o.f = f; o.mir = mir; return o; }
    _dance(b, S) {
      this._plan(); const L = this.choreo.list, mk = this._mk || (this._mk = {}); let i = b < L[0].at ? -1 : this.choreo.at(b); const n = this._jo[i + 1]; if (n && b >= n.t0) i++;
      if (i < 0) { const c = mv().clip('ready'); Rig.read(c, b, S); this._marks(c, ((b % c.beats) + c.beats) % c.beats, false, mk); this._sec = 'ready'; return; }
      const e = L[i], j = this._jo[i]; this._entry(i, b, S); const c = this._c, x = this._x; this._sec = b < L[0].at ? 'ready' : e.sec; if (j && b < j.t0 + j.o.end) put(j.o, b - j.t0, S);
      if (i && b < e.at - .3) { const p = L[i - 1]; this._marks(mv().clip(p.id), (b - p.at) * p.rate, p.mir, mk); } else this._marks(c, x, e.mir, mk);
    }
    /* fills P for this beat; dt in seconds since the last call */
    sample(beat, dt, P) {
      const S = this.S, bpm = this.choreo ? this.choreo.bpm : 120, st = this.st; dt = clamp(dt || 0, 0, .25); this._clock += dt; const jump = Math.abs(beat - this.beat) > 2; this.beat = beat; this._t += (clamp(this.tier, 0, 3) - this._t) * Math.min(1, dt * 2.5); if (jump && this._m === 'dance') { this._t = clamp(this.tier, 0, 3); this._from = this._off = this._over = null; this._face = {}; }
      const dance = this._m === 'dance' && this.choreo && this.choreo.list.length, T = this._t, mk = this._mk || (this._mk = {}); let b = beat - st.late * bpm / 60;
      if (dance) this._dance(b, S);
      else { const m = DN.MOVES[this._clip], c = mv().clip(this._clip); let x; if (m.beat && this.choreo) x = b; else { this._mt += dt * (m.bpm || 100) / 60; x = this._mt; if (x >= m.beats) { if (this._m === 'greet') { this._m = this._back || 'idle'; this._mt = 0; this._pick(); this._soft(.6); return this.sample(beat, 0, P); } if (this._m === 'idle' || this._m === 'win' || this._m === 'lose' || this._m === 'show') { this._mt = 0; this._pick(); this._soft(this._m === 'win' ? .6 : .9); return this.sample(beat, 0, P); } if (!c.loop) x = m.beats; } } Rig.read(c, x, S); if (this._home) for (const o of [0, FT, FT + FN]) { S[o] += this._home[0]; S[o + 2] += this._home[1]; } this._marks(c, x, false, mk); this._sec = this._m; }
      let face = mk.f, hands = mk.h, mir = mk.mir;
      /* how grand: from careful to all out */
      const amp = dance ? st.amp * (T < 2 ? .86 + T * .07 : 1 + (T - 2) * .05) : 1, wide = dance ? 1 + (amp - 1) * .55 : 1;
      if (dance) { const h = HANG(); for (let i = 1; i < 4; i++) scale(S, i, amp * (T > 2 ? 1 + (T - 2) * .08 : 1)); if (amp < 1) { const k = (1 - amp) * .55; for (const i of [7, 11]) Rig.quat(S, 3 + i * 4, S, 3 + i * 4, h, 3 + i * 4, k); }
        const dy = amp * (S[1] < 0 ? st.bounce : 1); S[1] *= dy; for (const o of [0, FT, FT + FN]) { S[o] *= wide; S[o + 2] *= wide; } S[FT + 1] *= dy; S[FT + FN + 1] *= dy; }
      /* style: hips with the weight, width of the stance */
      if (dance) { const mx = (S[FT] + S[FT + FN]) / 2, near = clamp(1.6 - Math.abs(S[FT] - S[FT + FN]) * 2, .3, 1), r = clamp((S[0] - mx) * st.hip * near * .4, -.08, .08); turnBy(S, 0, 0, 0, r); turnBy(S, 1, 0, 0, -r * .7); turnBy(S, 2, 0, 0, -r * .45); S[FT] = mx + (S[FT] - mx) * st.wide; S[FT + FN] = mx + (S[FT + FN] - mx) * st.wide; }
      if (dance) turnBy(S, 5, 0, 0, st.head * .8);
      /* all out: chest and head take the beat a little */
      if (dance && T > 1.6 && this._sec !== 'ready' && this._sec !== 'end') { const k = Math.min(1, T - 1.6) * .5, c = Rig.curve(b - .03, 2); turnBy(S, 3, -.05 * k * c, 0, 0); turnBy(S, 5, .07 * k * (c - .3), 0, 0); }
      /* a perfect one: the chest pops */
      if (this.pulse) { const u = beat - this.pulse.b; if (u < 0 || u > .8) this.pulse = null; else { const k = Math.min(1, u / .12) * Math.exp(-u * 4.5) * this.pulse.k; turnBy(S, 1, .05 * k, 0, 0); turnBy(S, 3, -.13 * k, 0, 0); turnBy(S, 6, 0, 0, .09 * k); turnBy(S, 10, 0, 0, -.09 * k); S[1] -= .014 * k; } }
      /* a miss: lose the balance, catch yourself, back in within two beats */
      if (this.miss) { const u = beat - this.miss.b; if (u < 0 || u > 2) this.miss = null; else { const k = smooth(u / .32) * (1 - smooth((u - .9) / 1.05)) * this.miss.k, d = this.miss.dir, c = mv().clip('stumble'); Rig.read(c, u, this.C); if (d < 0) Rig.mirror(this.C); const W = this.miss.w || (this.miss.w = wayOf(S, this.C)); for (let i = 1; i < 14; i++) Rig.slerp(S, 3 + i * 4, S, 3 + i * 4, this.C, 3 + i * 4, k * (i < 6 ? .8 : .85), W.s[i] * sg(S, W.a, i) * sg(this.C, W.b, i)); S[1] = S[1] * (1 - k * .5) - .05 * k; const sw = Math.sin(Math.min(1, u / 1.7) * Math.PI * 2) * this.miss.k; S[0] += -d * .05 * sw; turnBy(S, 0, .05 * k, 0, d * .07 * sw); const f = FT + (d > 0 ? FN : 0), w = clamp(u / .4, 0, 1), v = clamp((u - 1.35) / .55, 0, 1); S[f] += -d * .11 * this.miss.k * (smooth(w) - smooth(v)); S[f + 1] = S[f + 1] * (1 - k * .6) + (Math.sin(Math.PI * w) + Math.sin(Math.PI * v)) * .05 * this.miss.k; if ((w > 0 && w < 1) || (v > 0 && v < 1)) S[f + 11] = 0; if (u > .1 && u < 1.5) { if (k > .3) hands = ['open', 'open']; if (this.miss.k > .6) face = u < 1.1 ? { o: .6, sorrow: .6 } : { joy: .3 }; } } }
      /* breath, small life */
      { const t = this._clock, br = Math.sin(t * 1.7), q = dance ? .35 : 1; turnBy(S, 2, -.012 * br * q, 0, 0); turnBy(S, 6, 0, 0, .012 * br * q); turnBy(S, 10, 0, 0, -.012 * br * q); turnBy(S, 5, .015 * Math.sin(t * .83 + 1) * q, .03 * Math.sin(t * .47) * q, .012 * Math.sin(t * .61 + 2) * q); }
      if (this._off) this._fade(S, dt);
      if (this._from) { const f = this._from; this._from = null; const far = s => { const o = FT + s * FN; return Math.hypot(f.A[o] - S[o], f.A[o + 2] - S[o + 2]) + f.A[o + 1] * 9; }, one = far(0) >= far(1) ? 0 : 1, w = f.sec * .55, st = [0, 0]; st[one] = [f.sec * .05, f.sec * .05 + w]; st[1 - one] = [f.sec * .05 + w * 1.02, f.sec * .05 + w * 2]; this._over = { t: 0, o: over(f.A, f.A1, S, S, f.h, f.sec, st) }; }
      else if (this._over) this._over.t += dt;
      if (this._over) { if (this._over.t >= this._over.o.end) this._over = null; else put(this._over.o, this._over.t, S); }
      if (!this.old) { this.old = new Float32Array(NS); this.old1 = new Float32Array(NS); this.old.set(S); } if (dt) { this.old1.set(this.old); this.oldh = dt; } this.old.set(S);
      Rig.solve(S, P, this.skel || DN.SKEL);
      P.hands[0] = hands[0]; P.hands[1] = hands[1];
      /* face: moves say what, it changes softly; in the chorus they sing along */
      const F = this._face, want = {}; if (face) for (const k in face) want[mir && swapF[k] || k] = face[k]; if (dance && want.joy) { const j = want.joy; want.joy = Math.min(j, .42 + (T > 2.4 && j >= 1 ? .3 : 0)); want.fun = Math.max(want.fun || 0, j * .45); } if (dance && this.choreo.mel && this._sec !== 'ready' && T > .8 && !want.a && !want.o) { const i = Math.floor(b * 4), ch = this.choreo.mel[i]; if (ch && ch !== '.' && (this._sec === 'chorus' || this._sec === 'verse')) { const v = ch === '-' ? this._v || 'a' : (this._v = 'aioeu'[(ch.charCodeAt(0) + i * 7) % 5]), u = b * 4 - i; want[v] = Math.max(want[v] || 0, (this._sec === 'chorus' ? .6 : .4) * (ch === '-' ? .7 : .5 + .5 * Math.sin(Math.PI * Math.min(1, u * 1.2)))); } }
      const s = jump || !dt ? 1 : 1 - Math.exp(-dt * 13); for (const k in F) if (!(k in want)) want[k] = 0; for (const k in want) { const v = F[k] || 0; F[k] = v + (want[k] - v) * s; if (F[k] < .01 && !want[k]) delete F[k]; } for (const k in P.face) if (!(k in F)) delete P.face[k]; for (const k in F) P.face[k] = F[k];
      return P;
    }
  };
  DN.Performer.load = () => DN.Motion.load().then(() => DN.Motion.all());
})();
