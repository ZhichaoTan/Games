/* The puppet strings: a "state" is what a move is made of (hip path, upper body rotations, where the feet stand), DN.Rig turns it into a pose with leg IK for the proportions of a dancer.
   Moves are written as keys (see 42-moves.js); DN.Rig.bake() makes 16 states a beat from them. Runs in Node. */
(function () {
  'use strict';
  const Q = DN.Q, B = DN.BONE, D = Math.PI / 180, { clamp } = DN, Rig = DN.Rig = {};
  /* state layout: 0..2 hip offset (part of the hip height) · 3..58 fourteen quaternions hips..rightHand · then for each foot 12 numbers: ball x,y,z · foot rotation in the world (4) · toe bend · knee direction (3) · planted 0..1 */
  const NS = Rig.N = 83, NQ = 14, FT = 59, FN = 12, R = Rig.R = 16; Rig.FT = FT;
  const v3 = { cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
  Rig.v3 = v3;
  const RX = a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], RY = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], RZ = a => [0, 0, Math.sin(a / 2), Math.cos(a / 2)], mul = (...q) => q.reduce((a, b) => Q.mul([], a, b));

  /* ---------- body numbers of a key ---------- */
  const CH = Rig.CH = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'cy', 'cp', 'cr', 'ix', 'iz', 'ny', 'np', 'nr', 'sl', 'sr', 'fl', 'fr', 'turn'], CI = {}; CH.forEach((c, i) => { CI[c] = i; });
  /* x y z hips (metres of a person whose hips are at .91) · yaw pitch roll of the hips · cy cp cr chest against the hips (degrees) · ix iz chest pushed to the side / forward (metres) · ny np nr where the head looks, against the front · sl sr shoulders up, fl fr forward (degrees) · turn = whole body turned */
  const BIG = ['yaw', 'roll', 'cy', 'cr', 'nr'].map(n => CI[n]);
  function spine(c, S) {                                                          // fills hips..head of a state, returns world rotation of the upper chest
    const g = n => c[CI[n]], T = RY(g('turn') * D), hips = mul(T, Q.euler([], g('pitch') * D, g('yaw') * D, g('roll') * D)), ax = clamp(g('ix') / .2, -.6, .6), az = clamp(g('iz') / .2, -.6, .6);
    const part = k => Q.euler([], g('cp') * D * k, g('cy') * D * k, g('cr') * D * k), s1 = mul(Q.euler([], az, 0, -ax), part(.28)), s2 = part(.36), s3 = mul(Q.euler([], -az * .9, 0, ax * .9), part(.36));
    const up = mul(hips, s1, s2, s3), look = mul(T, Q.euler([], g('np') * D, g('ny') * D, g('nr') * D)), rel = Q.log([], mul(Q.inv([], up), look)), a = Math.hypot(...rel), m = 1.15, k = a > m ? (m + (a - m) * .15) / a : 1;
    const neck = Q.exp([], rel.map(v => v * k * .42)), head = Q.exp([], rel.map(v => v * k * .58));
    [hips, s1, s2, s3, neck, head].forEach((q, i) => { for (let j = 0; j < 4; j++) S[3 + i * 4 + j] = q[j]; });
    return { T, up, hips };
  }
  /* ---------- arms: where the hand is -> three rotations ---------- */
  const PALM = { in: [-1, 0, 0], out: [1, 0, 0], up: [0, 1, 0], down: [0, -1, 0], front: [0, 0, 1], back: [0, 0, -1] };
  /* a = { at:[side, up, forward] in arm lengths from the shoulder, or from:'hip'|'head'|'chest' in metres; e: elbow direction; p: palm direction; w: wrist bend towards the palm (degrees); d: wrist sideways; tw: extra twist } side is outwards for both arms */
  Rig.arm = (a, side, body, P, skel) => {                                        // P = pose with torso set, returns [shoulder, upper, lower, hand] local rotations
    const m = side ? -1 : 1, sh = side ? 10 : 6, L1 = skel.len(sh + 2), L2 = skel.len(sh + 3), raise = side ? body.sr : body.sl, fwd = side ? body.fr : body.fl, k = skel.hipY / .912, T = body.T, w = v => Q.rot([], T, [v[0] * m, v[1], v[2]]);
    const f = DN.fk(P, skel), uq = Array.from(f.q.subarray(12, 16)), J = i => [f.p[i * 3], f.p[i * 3 + 1], f.p[i * 3 + 2]], root = J(sh);
    let hand, org = J(sh + 1), rel; const tgt = () => { if (a.from) { const b = J({ hip: 0, head: 5, chest: 3 }[a.from]), o = a.from === 'hip' ? Q.rot([], body.hips, [a.at[0] * m * k, a.at[1] * k, a.at[2] * k]) : a.from === 'head' ? Q.rot([], f.q.subarray(20, 24), [a.at[0] * m * k, a.at[1] * k, a.at[2] * k]) : w(a.at.map(v => v * k)); hand = [b[0] + o[0], b[1] + o[1], b[2] + o[2]]; } else { const o = w(a.at.map(v => v * (L1 + L2))); hand = [org[0] + o[0], org[1] + o[1], org[2] + o[2]]; } rel = [hand[0] - org[0], hand[1] - org[1], hand[2] - org[2]]; };
    tgt(); const loc = Q.rot([], Q.inv([], uq), rel), len = Math.hypot(...loc) || 1, elev = Math.asin(clamp(loc[1] / len, -1, 1)), out = loc[0] * m / len;
    // collar bone helps: up when the arm goes up, forward when it reaches across
    const ez = (Math.max(0, elev + .1) * .42 * Math.min(1, len / (L1 + L2) * 1.3) + raise * D) * m, ey = (clamp((.15 - out) * .35 * Math.max(0, loc[2] / len), 0, .35) + fwd * D) * -m, SQ = mul(RY(ey), RZ(ez)), sw = mul(uq, SQ), o2 = Q.rot([], sw, [skel.off[sh * 3 + 3], skel.off[sh * 3 + 4], skel.off[sh * 3 + 5]]);
    const base = J(sh); org = [base[0] + o2[0], base[1] + o2[1], base[2] + o2[2]]; tgt();
    let r = Math.hypot(...rel) || 1e-3; const dir = rel.map(v => v / r); r = clamp(r, Math.abs(L1 - L2) + .05, (L1 + L2) * .998);
    const [s, u, fz] = a.from ? [dir[0] * m, dir[1], dir[2]] : a.at, hi = DN.smooth((u - .1) / .6), e0 = a.e ? a.e : [.55 + .5 * hi, -.75 + .6 * hi, -.45 + .35 * hi];
    let e = a.from === 'hip' ? Q.rot([], body.hips, [e0[0] * m, e0[1], e0[2]]) : w(e0); const ed = v3.dot(e, dir); e = [e[0] - dir[0] * ed, e[1] - dir[1] * ed, e[2] - dir[2] * ed]; if (Math.hypot(...e) < .05) { const q = w([0, 0, -1]), qd = v3.dot(q, dir); e = q.map((v, i) => v - dir[i] * qd); } e = v3.norm(e);
    const ca = clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1), sa = Math.sqrt(1 - ca * ca), ud = [0, 1, 2].map(i => dir[i] * ca + e[i] * sa), n = v3.norm(v3.cross(e, dir));
    const X = side ? ud.map(v => -v) : ud, Y = side ? n : n.map(v => -v), Z = v3.cross(X, Y), UW = Q.basis([], X, Y, Z), th = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1));
    const up = Q.mul([], Q.inv([], sw), UW), bend = RY(-m * th), LW = Q.mul([], UW, bend);
    let tw = (a.tw || 0) * D; if (a.p) { const pw = w(typeof a.p === 'string' ? PALM[a.p] : a.p), pl = Q.rot([], Q.inv([], LW), pw); if (Math.hypot(pl[1], pl[2]) > .15) tw += clamp(Math.atan2(-pl[2], -pl[1]), -1.75, 1.75); }   // palm looks along local -Y
    const low = mul(bend, RX(tw * .5)), hq = mul(RX(tw * .5), RZ(-m * (a.w || 0) * D), RY(-m * (a.d || 0) * D));
    return [SQ, up, low, hq];
  };

  /* ---------- keys -> states ---------- */
  /* how a change arrives: s = beats since the key (negative before it), d = how long it takes. A small swing back, quick, a little too far, settle. */
  function hit(s, d, snap) { if (s <= -d) return 0; if (s <= 0) { const u = 1 + s / d, r = 1 - u; return u * u * (3 - 2 * u) - snap * .8 * u * u * r - .28 * snap * u * r * r * r; } return 1 + snap * .8 / d * s * Math.exp(-s * 11); }
  function flow(s, a, b) { const u = (s + a) / (a + b); return u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u); }
  const LEAD = { body: .07, chest: .03, arm: 0, hand: -.05 };                        // beats that hips and chest go ahead, hands come after
  const ARM0 = { at: [.16, -.94, .1] }, FOOT0 = [.1, 0, 12, 0, 0];
  /* one channel over time: keys [{t, v:[numbers], d, f}] in a loop of n beats (or not) */
  function track(keys, n, loop) {
    const K = keys.map((k, i) => { const p = i ? keys[i - 1] : loop ? { ...keys[keys.length - 1], t: keys[keys.length - 1].t - n } : null, gap = p ? k.t - p.t : 1, nx = i < keys.length - 1 ? keys[i + 1].t - k.t : loop ? keys[0].t + n - k.t : 1; return { ...k, gap: gap || n, nx: nx || n, dv: p ? k.v.map((v, j) => !i && j === 18 ? ((v - p.v[j] + 900) % 360) - 180 : v - p.v[j]) : k.v.map(() => 0) }; });
    return (t, lag, o) => {                                                       // o = array to fill
      const w = K[0].v.length; t += lag; for (let j = 0; j < w; j++) o[j] = K[0].v[j] - K[0].dv[j];
      const put = (k, s) => { const e = Math.min(k.gap, k.nx) * .28, a = k.f ? flow(s, k.gap + e * .5, e) : hit(s, Math.min(k.d, k.gap * 1.1), k.snap); if (a) for (let j = 0; j < w; j++) o[j] += k.dv[j] * a; return a; };
      if (!loop) { for (const k of K) put(k, t - k.t); return o; }
      // a loop: what happened in the turn before still rings on (its sum over a whole turn is zero), and what comes next already starts
      t = ((t % n) + n) % n; for (const c of [-1, 0, 1]) for (const k of K) { const a = c < 0 ? put(k, t - k.t + n) : put(k, t - k.t - c * n); if (c < 0 && a) for (let j = 0; j < w; j++) o[j] -= 0; }
      return o;
    };
  }
  const flip = (a, b) => { let d = 0; for (let i = 0; i < 4; i++) d += a[i] * b[i]; return d < 0 ? b.map(v => -v) : b; };
  const curve = Rig.curve = (b, sharp) => { const c = .5 + .5 * Math.cos(b * Math.PI * 2); return sharp ? Math.pow(c, sharp) : c; };          // 1 on the beat, 0 between

  /* move = { beats, loop, keys:[[beat, {...}], ...], d: how quick a hit is (beats), flow: 1 for soft moves, bounce:[metres, beats each, phase], fx:[...] } ; base = states of a captured clip to put arms on */
  Rig.bake = (mv, base) => {
    const skel = DN.SKEL, n = mv.beats, loop = mv.loop !== false, N = n * R + (loop ? 0 : 1), out = new Float32Array(N * NS), scale = skel.hipY;
    // 1. fill in the keys: what a key does not say stays as it was
    let cur = { c: new Array(CH.length).fill(0), L: ARM0, R: ARM0, l: FOOT0, r: FOOT0, w: 0, h: ['relax', 'relax'] }; const ks = []; const run = () => { ks.length = 0; for (const [t, k] of mv.keys) { const c = cur.c.slice(); for (const nme in k) if (nme in CI) c[CI[nme]] = k[nme]; const nx = { t, c, L: k.L || k.A || cur.L, R: k.R || k.A || cur.R, l: k.l || k.F || cur.l, r: k.r || k.F || cur.r, w: k.w !== undefined ? k.w : cur.w, h: k.h ? (Array.isArray(k.h) ? k.h : [k.h, k.h]) : cur.h, d: k.d || mv.d || .42, f: k.f !== undefined ? k.f : mv.flow || 0, snap: k.snap !== undefined ? k.snap : mv.snap !== undefined ? mv.snap : 1, step: k.step || mv.step || .5, slide: k.slide !== undefined ? k.slide : mv.slide || 0, tog: k.arc, face: k.face }; ks.push(nx); cur = nx; } };
    const big = mv.big || 1.45;                                                    // twists and tilts of the trunk are written small and danced big
    run(); if (loop) run();                                                        // in a loop the first key takes over from the last
    const foot = (k, s) => { const a = s ? k.r : k.l, m = s ? -1 : 1, T = k.c[CI.turn] * D, x = a[0] * m, z = a[1]; return { x: x * Math.cos(T) + z * Math.sin(T), z: -x * Math.sin(T) + z * Math.cos(T), yaw: k.c[CI.turn] + a[2] * m, lift: a[3] || 0, heel: a[4] || 0, kn: a[5] || 0 }; };
    ks.forEach(k => { k.ft = [foot(k, 0), foot(k, 1)]; });
    ks.forEach(k => { k.c = k.c.slice(); for (const i of BIG) k.c[i] *= big; });
    // weight: the hips stand over the foot that carries
    ks.forEach(k => { const [a, b] = k.ft, q = .5 + k.w * .5, T = k.c[CI.turn] * D, hx = k.c[0], hz = k.c[2]; k.c = k.c.slice(); k.c[0] = a.x * q + b.x * (1 - q) + hx * Math.cos(T) + hz * Math.sin(T); k.c[2] = a.z * q + b.z * (1 - q) - hx * Math.sin(T) + hz * Math.cos(T) - .035; });
    const tk = f => ks.map(k => ({ t: k.t, v: f(k), d: k.d, f: k.f, snap: k.snap })), body = track(tk(k => k.c), n, loop);
    // 2. arms: solved at the keys, then turned, not pushed, from one to the next
    const c = new Array(CH.length), S = new Float32Array(NS), P = DN.pose(), hold = [], seq = [[], []], fx = (mv.fx || []);
    const pump = (b, c) => { if (mv.bounce) { const [am, per = 1, ph = 0, sh = 1.4] = mv.bounce, u = curve((b - ph) / per, sh); c[1] -= am * (u - .35); c[CI.cp] += am * 70 * (curve((b - ph - .06) / per, sh) - .4); c[CI.np] += am * 90 * (curve((b - ph - .1) / per, sh) - .4); } for (const f of fx) FX[f[0]](b, c, f, n, loop); };
    const pose = (b, armless) => { body(b, LEAD.body, c); const ch = c.slice(); body(b, LEAD.chest, ch); for (let i = 6; i < 18; i++) c[i] = ch[i]; pump(b, c); const o = spine(c, S); P.hip = [c[0] / scale, c[1] / scale, c[2] / scale]; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) P.q[i * 4 + j] = S[3 + i * 4 + j]; return { ...o, sl: c[14], sr: c[15], fl: c[16], fr: c[17] }; };
    const poseAt = t => { if (!base) return pose(t); const i = Math.round(((t % n) + n) % n * R) % (n * R); for (let j = 0; j < NS; j++) S[j] = base[i * NS + j]; P.hip = [S[0], S[1], S[2]]; for (let q = 0; q < 24; q++) P.q[q] = S[3 + q]; const up = DN.fk(P, skel).q.slice(12, 16), y = Math.atan2(2 * (up[1] * up[3] + up[0] * up[2]), 1 - 2 * (up[0] * up[0] + up[1] * up[1])); return { T: RY(mv.front ? 0 : y), hips: Array.from(P.q.slice(0, 4)), sl: 0, sr: 0, fl: 0, fr: 0 }; };
    ks.forEach((k, i) => { const o = poseAt(k.t); for (const s of [0, 1]) { const a = s ? k.R : k.L, q = Rig.arm(Array.isArray(a) ? { at: a } : a, s, o, P, skel), pr = seq[s][i - 1]; seq[s].push(q.map((v, j) => pr ? flip(pr[j], v) : v)); } });
    // a loop closes the short way round
    const need = (d, q, i, j) => { const p = q[i ? i - 1 : q.length - 1][j]; return Math.max(d, Math.min(.85, Q.angle(p, q[i][j]) * .2)); };     // a long way takes longer
    const armT = [0, 1].map(s => { const S4 = seq[s]; return [0, 1, 2, 3].map(j => track(ks.map((k, i) => ({ t: k.t, v: S4[i][j], d: need(k.d, S4, i, j), f: k.f, snap: k.snap * (j === 3 ? 1.3 : 1) })), n, loop && Q.dot(S4[0][j], S4[S4.length - 1][j]) >= 0 ? loop : loop)); }), q4 = [0, 0, 0, 0];
    const close = [0, 1].map(s => [0, 1, 2, 3].map(j => loop && Q.dot(seq[s][0][j], seq[s][ks.length - 1][j]) < 0));
    if (close.flat().some(Boolean)) for (const s of [0, 1]) for (const j of [0, 1, 2, 3]) if (close[s][j]) armT[s][j] = trackTwist(ks.map((k, i) => ({ t: k.t, v: seq[s][i][j], d: need(k.d, seq[s], i, j), f: k.f, snap: k.snap })), n);
    // 3. feet: planted until it is time to step, in the air for a moment, down on the beat
    const footAt = (b, s, o) => {
      let i = -1, nx, pv; const t = loop ? ((b % n) + n) % n : b; for (let j = 0; j < ks.length; j++) if (ks[j].t <= t + 1e-6) i = j;
      pv = i < 0 ? (loop ? ks[ks.length - 1] : ks[0]) : ks[i]; nx = i + 1 < ks.length ? ks[i + 1] : loop ? ks[0] : pv; let tn = i + 1 < ks.length ? nx.t : nx.t + n; if (!loop && i + 1 >= ks.length) tn = t + 9; if (i < 0 && loop) tn = nx.t;
      const a = pv.ft[s], z = nx.ft[s], gap = i < 0 ? tn - (pv.t - (loop ? n : 0)) : tn - pv.t, far = Math.hypot(z.x - a.x, z.z - a.z); let dy = z.yaw - a.yaw; if (loop && (i < 0 || i === ks.length - 1)) dy = ((dy + 900) % 360) - 180; const dur = Math.min(gap, nx.step), u = clamp((t - tn + dur) / dur, 0, 1), move = far > .02 || Math.abs(dy) > 60, e = move && !nx.slide ? u * u * (3 - 2 * u) : u * u * (3 - 2 * u), up = move && !nx.slide ? Math.sin(Math.PI * u) * Math.min(.13, .035 + far * .14) : 0;
      o.x = a.x + (z.x - a.x) * e; o.z = a.z + (z.z - a.z) * e; o.yaw = a.yaw + dy * e; o.lift = a.lift + (z.lift - a.lift) * e + up; const push = move && !nx.slide ? Math.sin(Math.PI * Math.min(1, u * 1.35)) * 24 : 0; o.heel = a.heel + (z.heel - a.heel) * e + push + (nx.slide && move ? 0 : 0) + (Math.abs(dy) > 12 && !move ? Math.sin(Math.PI * u) * 10 : 0); o.kn = a.kn + (z.kn - a.kn) * e; o.on = o.lift < .012 && (u <= 0 || u >= 1 || !move) ? 1 : 0; return o;
    };
    // 4. all the samples
    const fo = {}; for (let i = 0; i < N; i++) {
      const b = i / R; if (base) { poseAt(b); } else pose(b);
      for (const s of [0, 1]) for (let j = 0; j < 4; j++) { armT[s][j](b, j === 3 ? LEAD.hand : j === 2 ? LEAD.hand * .4 : LEAD.arm, q4); Q.norm(q4); for (let k = 0; k < 4; k++) S[3 + (6 + s * 4 + j) * 4 + k] = q4[k]; }
      for (const f of fx) if (FXA[f[0]]) FXA[f[0]](b, S, f, n);
      if (!base) { S[0] = P.hip[0]; S[1] = P.hip[1]; S[2] = P.hip[2]; const hy = c[CI.yaw] + c[CI.turn]; for (const s of [0, 1]) { footAt(b, s, fo); for (const f of fx) if (FXF[f[0]]) FXF[f[0]](b, fo, f, n, s); let ky = ((fo.yaw - hy + 900) % 360) - 180; if (Math.abs(ky) > 62) { ky = Math.sign(ky) * (62 + (Math.abs(ky) - 62) * .25); fo.yaw = hy + ky; } const o = FT + s * FN, fq = Q.euler([], fo.heel * D, fo.yaw * D, 0); S[o] = fo.x / scale; S[o + 1] = (fo.lift + (fo.heel < 0 ? Math.sin(-fo.heel * D) * .125 : 0)) / scale; S[o + 2] = fo.z / scale; for (let k = 0; k < 4; k++) S[o + 3 + k] = fq[k]; S[o + 7] = -Math.max(0, fo.heel) * D * (fo.lift > .02 ? .4 : 1); const ka = (hy + ky * .6 + (s ? -1 : 1) * (4 + fo.kn)) * D; S[o + 8] = Math.sin(ka); S[o + 9] = 0; S[o + 10] = Math.cos(ka); S[o + 11] = fo.on; } }
      out.set(S, i * NS);
    }
    return { beats: n, loop, N, s: out, hands: ks.map(k => [k.t - .2, k.h]), faces: ks.filter(k => k.face).map(k => [k.t - .15, k.face]) };
  };
  /* like track(), for a rotation whose loop closes with the sign turned: made of short hops, each the short way */
  function trackTwist(keys, n) { const m = keys.length; const o2 = [0, 0, 0, 0]; return (t, lag, o) => { t = (((t + lag) % n) + n) % n; let q = null; for (let c = -1; c <= 1; c++) for (let i = 0; i < m; i++) { const k = keys[i], p = keys[(i + m - 1) % m], gap = (i ? k.t - p.t : k.t - p.t + n) || n, s = t - k.t - c * n; if (!q) { q = p.v.slice(); } const e = gap * .14, a = k.f ? flow(s, gap + e * .5, e) : hit(s, Math.min(k.d, gap * 1.1), k.snap); if (a) { const v = Q.dot(q, k.v) < 0 ? k.v.map(x => -x) : k.v; for (let j = 0; j < 4; j++) o2[j] = q[j] + (v[j] - q[j]) * a; q = Q.norm(o2.slice()); } } for (let j = 0; j < 4; j++) o[j] = q[j]; return o; }; }

  /* ---------- extra motion on top of keys: ['name', from beat, beats, size, ...] ---------- */
  const inn = (b, at, len, n) => { let s = b - at; if (n) s = ((s % n) + n) % n; return s >= 0 && s <= len ? s / len : -1; }, bump = u => u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2;
  const FX = Rig.FX = {
    /* a wave through the body, head first (or up: hips first) */
    wave(b, c, [, at, len, a = 1, up = 0], n) { const u = inn(b, at, len, n); if (u < 0) return; const w = p => bump((u - (up ? .55 - p : p)) / .45); c[CI.np] += 16 * a * (w(0) - w(.12)); c[CI.iz] += .055 * a * w(.14) - .04 * a * w(.42); c[CI.cp] += -13 * a * w(.16) + 16 * a * w(.36); c[2] += .06 * a * w(.42) - .035 * a * w(.12); c[CI.pitch] += -15 * a * w(.44) + 8 * a * w(.2); c[1] -= .055 * a * w(.5); },
    /* hips draw a circle; per = beats each round */
    roll(b, c, [, at, len, a = 1, per = 2, dir = 1], n) { const u = inn(b, at, len, n); if (u < 0) return; const e = Math.min(1, u * len / .5, (1 - u) * len / .5), p = (b - at) / per * Math.PI * 2 * dir; c[0] += .06 * a * e * Math.sin(p); c[2] += .045 * a * e * Math.cos(p); c[CI.roll] += -9 * a * e * Math.sin(p); c[CI.pitch] += -7 * a * e * Math.cos(p); c[CI.cr] += 9 * a * e * Math.sin(p); c[CI.cp] += 7 * a * e * Math.cos(p); },
    /* hips tick from side to side, once in per beats */
    sway(b, c, [, at, len, a = 1, per = 1, ph = 0, sharp = 0], n) { const u = inn(b, at, len, n); if (u < 0) return; const e = Math.min(1, u * len / .5, (1 - u) * len / .5) || (len >= (n || 99) ? 1 : 0); let s = Math.cos((b - at - ph + LEAD.body) / per * Math.PI); if (sharp) s = Math.sign(s) * Math.abs(s) ** (1 / (1 + sharp)); const k = len >= (n || 99) ? 1 : e; c[0] += .05 * a * k * s; c[CI.roll] += 8 * a * k * s; c[CI.cr] -= 9 * a * k * s; c[CI.yaw] += -5 * a * k * s; c[CI.cy] += 7 * a * k * s; },
    /* quick shoulders */
    shimmy(b, c, [, at, len, a = 1, per = .5], n) { const u = inn(b, at, len, n); if (u < 0) return; const e = Math.min(1, u * len / .25, (1 - u) * len / .25), s = Math.sin((b - at) / per * Math.PI * 2) * e * a; c[CI.cy] += 13 * s; c[CI.fl] += 9 * s; c[CI.fr] -= 9 * s; c[CI.yaw] -= 4 * s; },
    /* chest pops out on beat at, gone after len */
    pop(b, c, [, at, len, a = 1], n) { let s = b - at; if (n) s = ((s + .3) % n + n) % n - .3; if (s < -.16 || s > len) return; const k = s < 0 ? DN.smooth((s + .16) / .16) : Math.exp(-s / len * 3.2) * (1 - (s / len) ** 4); c[CI.iz] += .045 * a * k; c[CI.cp] -= 6 * a * k; c[CI.sl] += 6 * a * k; c[CI.sr] += 6 * a * k; c[CI.np] += 5 * a * k; },
    /* nod of the head */
    nod(b, c, [, at, len, a = 1, per = 1], n) { const u = inn(b, at, len, n); if (u < 0) return; c[CI.np] += 13 * a * (curve((b - at - .04) / per, 1.6) - .35); },
    /* off the floor: up at .5 of len, h metres */
    jump(b, c, [, at, len, h = .2], n) { let s = b - at; if (n) s = ((s + .5) % n + n) % n - .5; const u = s / len; c[1] += u > 0 && u < 1 ? 4 * h * u * (1 - u) : 0; const pre = bump((s + .45) / .5), post = bump((s - len + .06) / .6); c[1] -= h * .55 * pre + h * .5 * post; c[CI.cp] += 10 * pre + 9 * post - 6 * bump(u); },
    arms() {}
  };
  const FXF = {   // feet in the air during a jump: tuck metres, spread degrees
    jump(b, o, [, at, len, h = .2, tuck = .03, heel = 32], n) { let s = b - at; if (n) s = ((s + .5) % n + n) % n - .5; const u = s / len; if (u > 0 && u < 1) { const k = 4 * u * (1 - u); o.lift = Math.max(o.lift, (h + tuck) * k); o.heel = Math.max(o.heel, heel * Math.min(1, Math.sin(Math.PI * u) * 1.6)); o.on = 0; } }
  };
  const addq = (S, i, q) => { const o = 3 + i * 4, r = Q.mul([], [S[o], S[o + 1], S[o + 2], S[o + 3]], q); for (let k = 0; k < 4; k++) S[o + k] = r[k]; };
  const FXA = {
    /* a wave through both arms from one hand to the other (dir 1 = from the right hand to the left) */
    arms(b, S, [, at, len, a = 1, dir = 1], n) { const u = inn(b, at, len, n); if (u < 0) return; const w = p => bump((u - (dir > 0 ? p : .62 - p)) / .38); const up = (i, s, v) => addq(S, i, RZ(s * v * a)); /* right hand 0 .. left hand .62 */
      up(13, -1, -.75 * w(0) + .5 * w(.08)); up(12, -1, .8 * w(.08) - .35 * w(.2)); up(11, -1, .55 * w(.2) - .15 * w(.02)); up(10, -1, .3 * w(.24)); up(6, 1, .3 * w(.38)); up(7, 1, .55 * w(.42) - .15 * w(.6)); up(8, 1, .8 * w(.54) - .35 * w(.42)); up(9, 1, -.75 * w(.62) + .5 * w(.54)); },
    /* hands wave hello / jazz hands: quick turning of the wrists */
    wrist(b, S, [, at, len, a = 1, per = .5, who = 3], n) { const u = inn(b, at, len, n); if (u < 0) return; const e = Math.min(1, u * len / .3, (1 - u) * len / .3), s = Math.sin((b - at) / per * Math.PI * 2) * e * a; if (who & 1) { addq(S, 9, RY(.45 * s)); addq(S, 8, RY(.16 * s)); } if (who & 2) { addq(S, 13, RY(-.45 * s)); addq(S, 12, RY(-.16 * s)); } }
  }; FX.wrist = () => {};

  /* ---------- states: read, mix, mirror ---------- */
/* a written move has R states a beat from beat 0 to n; a tape (cl.tape) has cl.R pictures a beat, beat 0 is picture cl.o, and it goes on before and after the piece that is danced. A tape is read with a smooth curve through four pictures, so that slow and fast tempo stay soft. */
  Rig.read = (cl, b, out) => { if (cl.tape) return tape(cl, cl.o + b * cl.R, out); const n = cl.beats, x = (cl.loop ? ((b % n) + n) % n : clamp(b, 0, n)) * R, i = Math.min(Math.floor(x), cl.N - 1), k = x - i, j = cl.loop ? (i + 1) % cl.N : Math.min(i + 1, cl.N - 1), a = i * NS, c = j * NS, s = cl.s; Rig.lerp(out, s, a, s, c, k); return out; };
  const tape = (cl, x, o) => {
    x = clamp(x, 0, cl.N - 1); const s = cl.s, i = Math.min(Math.floor(x), cl.N - 2), k = x - i, b = i * NS, c = b + NS, a = i ? b - NS : b, d = i < cl.N - 2 ? c + NS : c, k2 = k * k, k3 = k2 * k, wa = -.5 * k3 + k2 - .5 * k, wb = 1.5 * k3 - 2.5 * k2 + 1, wc = -1.5 * k3 + 2 * k2 + .5 * k, wd = .5 * k3 - .5 * k2;
    for (let j = 0; j < NS; j++) o[j] = s[a + j] * wa + s[b + j] * wb + s[c + j] * wc + s[d + j] * wd;
    for (let f = FT; f < NS; f += FN) { const p = s[b + f + 11] > .5 && s[c + f + 11] > .5; for (let j = 0; j < 3; j++) if (p) o[f + j] = s[b + f + j]; o[f + 1] = Math.max(0, o[f + 1]); o[f + 7] = s[b + f + 7] + (s[c + f + 7] - s[b + f + 7]) * k; o[f + 11] = p ? 1 : 0; nq(o, f + 3); }
    for (let q = 3; q < 59; q += 4) nq(o, q); return o; };
  const nq = (o, i) => { const l = 1 / (Math.sqrt(o[i] * o[i] + o[i + 1] * o[i + 1] + o[i + 2] * o[i + 2] + o[i + 3] * o[i + 3]) || 1); o[i] *= l; o[i + 1] *= l; o[i + 2] *= l; o[i + 3] *= l; };
  const quat = (o, oi, a, ai, b, bi, k) => { const d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3], s = d < 0 ? -k : k, r = 1 - k, x = a[ai] * r + b[bi] * s, y = a[ai + 1] * r + b[bi + 1] * s, z = a[ai + 2] * r + b[bi + 2] * s, w = a[ai + 3] * r + b[bi + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); o[oi] = x * l; o[oi + 1] = y * l; o[oi + 2] = z * l; o[oi + 3] = w * l; };
  /* k of the way along the turn, evenly even if it is a big one; s = which way round (1 or -1) */
  Rig.slerp = (o, oi, a, ai, b, bi, k, s) => { let d = (a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3]); if (!s) s = d < 0 ? -1 : 1; d = clamp(d * s, -1, 1); if (d > .97) { const r = 1 - k, kk = k * s, x = a[ai] * r + b[bi] * kk, y = a[ai + 1] * r + b[bi + 1] * kk, z = a[ai + 2] * r + b[bi + 2] * kk, w = a[ai + 3] * r + b[bi + 3] * kk, l = 1 / Math.hypot(x, y, z, w); o[oi] = x * l; o[oi + 1] = y * l; o[oi + 2] = z * l; o[oi + 3] = w * l; return; } const t = Math.acos(Math.max(d, -.9995)), n = Math.sin(t), u = Math.sin((1 - k) * t) / n, v = Math.sin(k * t) / n * s, x = a[ai] * u + b[bi] * v, y = a[ai + 1] * u + b[bi + 1] * v, z = a[ai + 2] * u + b[bi + 2] * v, w = a[ai + 3] * u + b[bi + 3] * v, l = 1 / (Math.hypot(x, y, z, w) || 1); o[oi] = x * l; o[oi + 1] = y * l; o[oi + 2] = z * l; o[oi + 3] = w * l; };
  Rig.quat = quat;
  Rig.lerp = (o, a, ai, b, bi, k) => { for (let j = 0; j < 3; j++) o[j] = a[ai + j] + (b[bi + j] - a[ai + j]) * k; for (let q = 0; q < NQ; q++) quat(o, 3 + q * 4, a, ai + 3 + q * 4, b, bi + 3 + q * 4, k); for (let s = 0; s < 2; s++) { const f = FT + s * FN; for (let j = 0; j < 3; j++) o[f + j] = a[ai + f + j] + (b[bi + f + j] - a[ai + f + j]) * k; quat(o, f + 3, a, ai + f + 3, b, bi + f + 3, k); for (let j = 7; j < 12; j++) o[f + j] = a[ai + f + j] + (b[bi + f + j] - a[ai + f + j]) * k; } return o; };
  const MQ = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9], tmp = new Float32Array(NS);
  Rig.mirror = S => { tmp.set(S); S[0] = -tmp[0]; for (let q = 0; q < NQ; q++) { const a = 3 + q * 4, b = 3 + MQ[q] * 4; S[a] = tmp[b]; S[a + 1] = -tmp[b + 1]; S[a + 2] = -tmp[b + 2]; S[a + 3] = tmp[b + 3]; } for (let s = 0; s < 2; s++) { const a = FT + s * FN, b = FT + (1 - s) * FN; S[a] = -tmp[b]; S[a + 1] = tmp[b + 1]; S[a + 2] = tmp[b + 2]; S[a + 3] = tmp[b + 3]; S[a + 4] = -tmp[b + 4]; S[a + 5] = -tmp[b + 5]; S[a + 6] = tmp[b + 6]; S[a + 7] = tmp[b + 7]; S[a + 8] = -tmp[b + 8]; S[a + 9] = tmp[b + 9]; S[a + 10] = tmp[b + 10]; S[a + 11] = tmp[b + 11]; } return S; };

  /* ---------- captured tapes in a file: 'DNM2', length of the list, list as JSON [id, pictures, pictures a beat, picture of beat 0], then 92 bytes for each picture ---------- */
  const BYTES = 92, pq = (dv, o, a, i) => { let m = 0, l = 1 / (Math.hypot(a[i], a[i + 1], a[i + 2], a[i + 3]) || 1); for (let k = 1; k < 4; k++) if (Math.abs(a[i + k]) > Math.abs(a[i + m])) m = k; if (a[i + m] < 0) l = -l; let v = m; for (let k = 0; k < 4; k++) if (k !== m) v = v * 1024 + Math.round((a[i + k] * l * Math.SQRT2 * .5 + .5) * 1023); dv.setUint32(o, v >>> 0, true); };
  const uq = (dv, o, a, i) => { let v = dv.getUint32(o, true), s = 0; const m = Math.floor(v / 1073741824); for (let k = 3; k >= 0; k--) if (k !== m) { const x = ((v % 1024) / 1023 - .5) * Math.SQRT2; v = Math.floor(v / 1024); a[i + k] = x; s += x * x; } a[i + m] = Math.sqrt(Math.max(0, 1 - s)); };
  Rig.pack = clips => {
    const head = new TextEncoder().encode(JSON.stringify(clips.map(c => [c.id, c.N, +c.R.toFixed(6), +c.o.toFixed(4)]))), pad = (4 - (head.length % 4)) % 4, n = clips.reduce((a, c) => a + c.N, 0), buf = new ArrayBuffer(8 + head.length + pad + n * BYTES), dv = new DataView(buf), u8 = new Uint8Array(buf); dv.setUint32(0, 0x324d4e44, true); dv.setUint32(4, head.length + pad, true); u8.fill(32, 8, 8 + head.length + pad); u8.set(head, 8); let o = 8 + head.length + pad;
    for (const c of clips) for (let i = 0; i < c.N; i++) { const b = i * NS, s = c.s, w = v => { dv.setInt16(o, clamp(Math.round(v * 16000), -32767, 32767), true); o += 2; }, e = v => { dv.setInt8(o, clamp(Math.round(v * 100), -127, 127)); o += 1; }; for (let k = 0; k < 3; k++) w(s[b + k]); for (let q = 0; q < NQ; q++) { pq(dv, o, s, b + 3 + q * 4); o += 4; } for (let f = 0; f < 2; f++) { const g = b + FT + f * FN; for (let k = 0; k < 3; k++) w(s[g + k]); pq(dv, o, s, g + 3); o += 4; for (const k of [7, 8, 9, 10, 11]) e(s[g + k]); } }
    return buf;
  };
  Rig.unpack = buf => {
    const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x324d4e44) throw new Error('moves'); const n = dv.getUint32(4, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), out = {}; let o = 8 + n;
    for (const [id, N, R, off] of list) { const s = new Float32Array(N * NS); for (let i = 0; i < N; i++) { const b = i * NS, w = () => { o += 2; return dv.getInt16(o - 2, true) / 16000; }; for (let k = 0; k < 3; k++) s[b + k] = w(); for (let q = 0; q < NQ; q++) { uq(dv, o, s, b + 3 + q * 4); o += 4; } for (let f = 0; f < 2; f++) { const g = b + FT + f * FN; for (let k = 0; k < 3; k++) s[g + k] = w(); uq(dv, o, s, g + 3); o += 4; for (const k of [7, 8, 9, 10, 11]) { s[g + k] = dv.getInt8(o) / 100; o += 1; } } } for (const q of [3, 7, 11, 15, 19, 23, 27, 31, 35, 39, 43, 47, 51, 55, FT + 3, FT + FN + 3]) for (let i = 1; i < N; i++) { const a = i * NS + q, b = a - NS; if (s[a] * s[b] + s[a + 1] * s[b + 1] + s[a + 2] * s[b + 2] + s[a + 3] * s[b + 3] < 0) for (let k = 0; k < 4; k++) s[a + k] = -s[a + k]; } out[id] = { id, tape: true, N, R, o: off, s }; }
    return out;
  };

  /* ---------- state -> pose: upper body as it is, legs by IK ---------- */
  const hq = [0, 0, 0, 0], ta = [0, 0, 0], tb = [0, 0, 0];
  Rig.solve = (S, P, skel) => {
    skel = skel || DN.SKEL; const q = P.q, H = skel.hipY, off = skel.off; for (let i = 0; i < 56; i++) q[i] = S[3 + i]; hq[0] = S[3]; hq[1] = S[4]; hq[2] = S[5]; hq[3] = S[6];
    let hx = S[0] * H, hy = S[1] * H + H, hz = S[2] * H; const px = skel.pos[0], pz = skel.pos[2]; const an = Rig._an || (Rig._an = [[0, 0, 0], [0, 0, 0]]), hp = Rig._hp || (Rig._hp = [[0, 0, 0], [0, 0, 0]]); let drop = 0;
    for (let s = 0; s < 2; s++) { const f = FT + s * FN, th = 16 + s * 4, up = 14 + s * 4, fq = [S[f + 3], S[f + 4], S[f + 5], S[f + 6]]; ta[0] = off[(th + 1) * 3]; ta[1] = off[(th + 1) * 3 + 1]; ta[2] = off[(th + 1) * 3 + 2]; Q.rot(tb, fq, ta); const toeY = skel.pos[(th + 1) * 3 + 1];
      an[s][0] = S[f] * H - tb[0]; an[s][1] = Math.max(0, S[f + 1]) * H + toeY - tb[1]; an[s][2] = S[f + 2] * H - tb[2] + skel.pos[(th + 1) * 3 + 2] * 0;
      ta[0] = off[up * 3]; ta[1] = off[up * 3 + 1]; ta[2] = off[up * 3 + 2]; Q.rot(hp[s], hq, ta); const L = (skel.len(up + 1) + skel.len(up + 2)) * .992, dx = px + hx + hp[s][0] - an[s][0], dz = pz + hz + hp[s][2] - an[s][2], top = an[s][1] + Math.sqrt(Math.max(.01, L * L - dx * dx - dz * dz)), over = hy + hp[s][1] - top, hgt = Math.max(0, S[f + 1]) * H, g = 1 - DN.smooth((hgt - .02) / .1), x = over / .012; if (g > 0 && x > -4) drop += g * .012 * (x > 6 ? x : Math.log(1 + Math.exp(x))); }
    hy -= drop; P.hip[0] = hx / H; P.hip[1] = hy / H - 1; P.hip[2] = hz / H;
    for (let s = 0; s < 2; s++) {
      const f = FT + s * FN, up = 14 + s * 4, L1 = skel.len(up + 1), L2 = skel.len(up + 2), hxs = px + hx + hp[s][0], hys = hy + hp[s][1], hzs = pz + hz + hp[s][2]; let dx = an[s][0] - hxs, dy = an[s][1] - hys, dz = an[s][2] - hzs, r = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3; dx /= r; dy /= r; dz /= r; { const Lm = L1 + L2, a0 = Lm * .975, m = Lm * .9985 - a0; r = r > a0 ? a0 + m * (1 - Math.exp(-(r - a0) / m)) : Math.max(r, L1 * .4); }
      let ex = S[f + 8], ey = S[f + 9] + .02, ez = S[f + 10]; const ed = ex * dx + ey * dy + ez * dz; ex -= dx * ed; ey -= dy * ed; ez -= dz * ed; const el = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1; ex /= el; ey /= el; ez /= el;
      const ca = clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1), sa = Math.sqrt(1 - ca * ca), ux = dx * ca + ex * sa, uy = dy * ca + ey * sa, uz = dz * ca + ez * sa, X = [ey * dz - ez * dy, ez * dx - ex * dz, ex * dy - ey * dx], Y = [-ux, -uy, -uz], Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], UW = Q.basis([], X, Y, Z), th = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1));
      // the bones of the leg are not quite straight down in rest: turn the wanted direction back by that
      const r1 = REST(skel, up + 1), r2 = REST(skel, up + 2), U = Q.mul([], UW, r1), LW = Q.mul([], Q.mul([], UW, RX(th)), r2), FW = [S[f + 3], S[f + 4], S[f + 5], S[f + 6]];
      const ul = Q.mul([], Q.inv([], hq), U), ll = Q.mul([], Q.inv([], U), LW), fl = Q.mul([], Q.inv([], LW), FW), tl = RX(S[f + 7]); for (let k = 0; k < 4; k++) { q[up * 4 + k] = ul[k]; q[up * 4 + 4 + k] = ll[k]; q[up * 4 + 8 + k] = fl[k]; q[up * 4 + 12 + k] = tl[k]; }
    }
    return P;
  };
  const REST = (skel, i) => { const c = skel._r || (skel._r = {}); return c[i] || (c[i] = Q.from([], [skel.off[i * 3], skel.off[i * 3 + 1], skel.off[i * 3 + 2]], [0, -1, 0])); };   // bone direction -> straight down
})();
