/* What the third upgrade added to look at. First the things of the track: raised paths, rope ways, rafts, the rainbow road, the wave of a giant's stomp and what flies about. It hangs itself into TT.Things. */
(function () {
  'use strict';
  const { clamp, lerp, sstep, damp } = TT, PI = Math.PI, T2 = PI * 2, sin = Math.sin, cos = Math.cos, R = Math.random, rr = TT.rr, H = TT.Things.prototype;
  /* ---- ribbons that lie on the road ---- */
  const RV = `attribute vec3 rq; varying vec3 vQ; varying vec3 vW; void main(){ vQ = rq; vW = position; vec4 v = tView(position); v.z += .04; gl_Position = projectionMatrix * v; }`;
  /* the rainbow: seven bands, a soft edge, light that runs forward. uK = age, seconds left, length, golden */
  const RF = `uniform sampler3D uHair; uniform vec4 uK; varying vec3 vQ; varying vec3 vW;
vec3 bd(float i){ return i < .5 ? vec3(1.25,.09,.07) : i < 1.5 ? vec3(1.40,.40,.04) : i < 2.5 ? vec3(1.38,1.00,.08) : i < 3.5 ? vec3(.16,.88,.18) : i < 4.5 ? vec3(.07,.62,1.30) : i < 5.5 ? vec3(.16,.20,1.20) : vec3(.66,.16,1.10); }
void main(){ float ax = abs(vQ.x), u = vQ.y, n = texture(uHair, vec3(vW.xz * .30, uTime * .25)).r, x = clamp((vQ.x * .5 + .5) * 7.0, 0.0, 6.999), i = floor(x), f = fract(x); vec3 c = mix(bd(max(i - 1.0, 0.0)), bd(i), smoothstep(-.02, .10, f));
  float head = uK.x * 75.0, on = smoothstep(head, head - 4.0, u) * smoothstep(-.2, 1.6, u) * smoothstep(uK.z, uK.z - 3.0, u) * smoothstep(0.0, .7, uK.y - n * .4), g = fract(u * .13 - uTime * 1.5), run = smoothstep(0.0, .05, g) * smoothstep(.36, .06, g), g2 = fract(u * .13 - uTime * 1.5 + .5), rn2 = smoothstep(0.0, .05, g2) * smoothstep(.22, .04, g2) * .5;
  c *= .82 + .30 * n; c += vec3(1.0, .97, .85) * (run + rn2) * (.42 + .30 * uK.w); c = mix(c, vec3(1.45, 1.40, 1.25), smoothstep(.90, .955, ax) * smoothstep(1.0, .965, ax)); c += vec3(1.6, 1.5, 1.2) * smoothstep(3.2, 0.0, abs(u - head)) * .8; c = mix(c, c * vec3(1.35, 1.12, .62), uK.w * .5);
  float sp = smoothstep(.80, .86, texture(uHair, vec3(vW.xz * .9, uTime * .5)).g); c += vec3(1.6) * sp * .7; float a = on * smoothstep(1.0, .94, ax); vec4 o = tOut(c, vW, 1.0); gl_FragColor = vec4(o.rgb * a, a * .80); }`;
  /* the wave a stomp sends over the road: earth that lifts itself, with a bright crest. uK = age, seconds left, - , - */
  const WF = `uniform sampler3D uHair; uniform vec4 uK; uniform vec3 uE; varying vec3 vQ; varying vec3 vW;
void main(){ float n = texture(uHair, vec3(vQ.x * 1.6, vQ.y * .30, uK.x * .35)).r, m = texture(uHair, vec3(vQ.x * 4.2, vQ.y * .8, uK.x * .6 + .3)).g, h = vQ.z, on = smoothstep(0.0, .25, uK.x) * smoothstep(0.0, .5, uK.y); vec3 c = uE * uE * (.34 + .55 * h + .6 * (n - .5)), hot = vec3(2.4, 1.02, .20); c = mix(c, hot, smoothstep(.50, .92, h + (m - .5) * .34) * .95); c = mix(c, vec3(2.6, 2.1, 1.1), smoothstep(.90, 1.06, h + (m - .5) * .20)); c += hot * smoothstep(.60, .68, m) * .5 * h;
  float a = on * smoothstep(0.0, .22, h + (n - .5) * .24); vec4 o = tOut(c, vW, 1.0); gl_FragColor = vec4(o.rgb * a, a * .97); }`;
  class Ribbon {
    constructor(rows, cols, frag, uni) { const g = this.g = new THREE.BufferGeometry(), I = []; this.rows = rows; this.cols = cols; const n = rows * cols; for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j; I.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1); } this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.p.setUsage(THREE.DynamicDrawUsage); this.q = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('rq', this.q); g.setIndex(I); this.k = new THREE.Vector4(0, 1, 10, 0); this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: Object.assign({ uK: { value: this.k }, uHair: { value: TT.noise3() } }, uni || {}), vertexShader: RV, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.mesh.visible = false; this.id = -1; }
    set(i, x, y, z, a, b, c) { const p = this.p.array, q = this.q.array, o = i * 3; p[o] = x; p[o + 1] = y; p[o + 2] = z; q[o] = a; q[o + 1] = b; q[o + 2] = c; }
    send(n) { this.p.needsUpdate = this.q.needsUpdate = true; this.g.setDrawRange(0, Math.max(0, n - 1) * (this.cols - 1) * 6); }
    dispose() { this.g.dispose(); this.mesh.material.dispose(); }
  }
  /* ---- the things of the track ---- */
  H.more = function (T, W) {
    const RV = T.things.filter(q => q.kind === 'river'); for (const v of RV) for (const q of T.things) if (q !== v && Math.abs(q.s - v.s) < v.hl && (q.kind === 'rock' || q.kind === 'sheep' || q.kind === 'cone')) q.riv = 1;
    this.bows = [0, 1, 2].map(() => new Ribbon(76, 2, RF)); this.waves = [0, 1].map(() => new Ribbon(5, 15, WF, { uE: { value: new THREE.Vector3(...(W.dust || [.68, .54, .38])) } })); for (const b of [...this.bows, ...this.waves]) this.group.add(b.mesh); this.offs = [];
  };
  H.moreEnd = function () { for (const b of [...this.bows, ...this.waves]) { b.mesh.visible = b.on === 1; b.on = 0; } };
  H.moreGone = function () { for (const b of [...this.bows, ...this.waves]) b.dispose(); };
  const free = (L, id) => { let b = L.find(q => q.id === id); if (!b) { b = L.find(q => q.on !== 1 && !q.mesh.visible) || L.find(q => q.on !== 1) || L[0]; b.id = id; b.new = 1; } b.on = 1; return b; };
  /* a raised path and a rope way are longer than anything else: they are put together out of pieces, each of them turned with the road */
  H.long = function (q, s, ahead, race, tm, dt) {
    const T = this.T, o = this.o, M = this.M, a = q.s - q.hl, b = q.s + q.hl, F = this.F || (this.F = {}); if (b < s - 12 || a > s + ahead) return;
    if (q.kind === 'deck') {
      const D = this.roles.deck3 || ['deck_a', 'deck_m', 'deck_b'], put = (n, c, len) => { if (c < s - 12 || c > s + ahead + 3) return; this.farK = c > s + 24 ? 1 : 0; T.frame(c, F); T.pos(c, q.x, 0, o); TT.turnM(F.yaw, -Math.atan(F.slope), F.bank, M); this.put(n, o.x, o.y, o.z, M, q.hw / 1.5, 1, 1 - F.kap * q.x); };
      put(D[0], a + 2.5); for (let i = 0; i < (q.n || 3); i++) put(D[1], a + 7 + i * 4); put(D[2], b - 1); this.farK = 0; return;
    }
    const L = b - a, at = (u, o) => T.pos(a + u * L, q.x, TT.ZIP.y(u), o); this.farK = a > s + 30 ? 1 : 0; T.frame(a, F); T.pos(a, q.x, 0, o); TT.turnM(F.yaw, 0, 0, M); this.put('zip_a', o.x, o.y, o.z, M, 1); this.farK = b > s + 30 ? 1 : 0; T.frame(b, F); T.pos(b, q.x, -.15, o); TT.turnM(F.yaw, 0, 0, M); this.put('zip_b', o.x, o.y, o.z, M, 1); this.farK = 0;
    /* the rope: short straight pieces */
    { const N = 16, p = this.p1 || (this.p1 = {}), e = this.p2 || (this.p2 = {}); at(0, p); for (let i = 1; i <= N; i++) { at(i / N, e); const dx = e.x - p.x, dy = e.y - p.y, dz = e.z - p.z, l = Math.hypot(dx, dy, dz) || .01; TT.turnM(Math.atan2(dx, dz), -Math.asin(clamp(dy / l, -1, 1)), 0, M); this.put('rope', p.x, p.y, p.z, M, .46, .46, l * 1.02); p.x = e.x; p.y = e.y; p.z = e.z; } }
    /* arrows that show where to stand */
    for (const d of [5.6, 2.2]) this.belts.put(T, { s: a - d, x: q.x, hw: .95, hl: 1.35 });
    /* baskets: one waits at the start, one hangs under everybody who rides, and one swings out at the end */
    const near = race ? race.R.some(r => r.zip && r.s > a - 1 && r.s < a + 15 && Math.abs(r.x - q.x) < 2.3) : false; q.bk = damp(q.bk === undefined ? 1 : q.bk, near ? 0 : 1, near ? 60 : 5, dt); if (q.bk > .03) this.basket(q, .02, sin(tm * 1.7 + q.s) * .05, q.bk); for (const e of this.offs) if (e.id === q.id && e.t > 0) { e.t -= dt; e.w += (-10.5 * sin(e.a) - 1.0 * e.w) * dt; e.a += e.w * dt; this.basket(q, .985, e.a, Math.min(1, e.t * 3)); }
    if (this.offs.length) this.offs = this.offs.filter(e => e.t > 0);
  };
  H.basket = function (q, u, a, k) { const T = this.T, o = this.o, M = this.M, s = q.s - q.hl + u * q.hl * 2, F = T.frame(s, this.F3 || (this.F3 = {})), sl = Math.atan((TT.ZIP.y(Math.min(1, u + .02)) - TT.ZIP.y(Math.max(0, u - .02))) / (.04 * q.hl * 2) + F.slope); T.pos(s, q.x, TT.ZIP.y(u), o); TT.turnM(F.yaw, -sl * .5, -a, M); this.put('zip_h', o.x, o.y, o.z, M, k); };
  /* the rope way a runner hangs on, and how far it has swung out */
  H.zipOf = function (r, A) { const T = this.T; let q = r.zo >= 0 ? T.things[r.zo] : null; if (!q || q.kind !== 'zip' || A.s < q.s - q.hl - 4 || A.s > q.s + q.hl + 4) q = T.near(A.s).find(e => e.kind === 'zip') || null; return q; };
  H.rider = function (r, A) { const q = this.zipOf(r, A); if (!q) return 0; const u = clamp((A.s - q.s + q.hl) / (q.hl * 2), 0, 1), a = Math.asin(clamp((A.x - q.x) / TT.ZIP.drop, -.9, .9)); this.basket(q, u, a, 1); return a; };
  /* what flies or lies there for a while. true = drawn here */
  H.shot = function (q, F, race, tm) {
    const T = this.T, o = this.o, M = this.M, k = q.k, V = this.V;
    if (k === 'bounce') { const z = q.g ? 1.5 : 1, r = .42 * z, w = 1 + .16 * sin(Math.min(1, Math.abs(sin(q.t * 6.5)) * 3) * PI) * -1; T.pos(q.s, q.x, (q.f || 0) + q.y, o); TT.turnM(F.yaw + (q.vx > 0 ? .5 : -.5), q.t * 13, 0, M); this.put('bounce', o.x, o.y, o.z, M, z, z * (2 - w) * .97, z, q.g ? [1.25, 1.12, .8] : null); if (V) { V.spots.put(o.x, o.y - q.y + .03, o.z, r * 1.7 * (1 - q.y * .25), F.yaw, 0, 0, .55); if (R() < .45) V.puffs.add({ x: o.x, y: o.y, z: o.z, s: [.55 * z, .1], c: q.g ? [2.0, 1.4, .4] : [1.5, .7, .4], a: .45, life: .3, i: 0, add: .8 }); } return true; }
    if (k === 'rainbow') { const b = free(this.bows, q.id), n = Math.min(76, Math.max(3, Math.ceil(q.len / 1.45) + 1)); if (b.new) { b.new = 0; for (let i = 0; i < n; i++) { const s = q.s + q.len * i / (n - 1), x = TT.bow(T, q, s), w = q.g ? 1.62 : 1.45; for (const e of [0, 1]) { T.pos(s, x + (e ? w : -w), .05 + (q.f || 0) * sstep(6, 0, s - q.s), o); b.set(i * 2 + e, o.x, o.y, o.z, e ? 1 : -1, s - q.s, 0); } } b.send(n); } b.k.set(q.t, q.life, q.len, q.g ? 1 : 0); if (V && R() < .35) { const s = q.s + R() * q.len, me = V.actors[V.me]; if (me && s > me.s - 3 && s < me.s + 40) { T.pos(s, TT.bow(T, q, s) + (R() * 2 - 1) * 1.3, .1, o); V.puffs.add({ x: o.x, y: o.y, z: o.z, vy: 1.1, s: [.36, .04], c: [[2, .6, .6], [2, 1.7, .5], [.6, 1.8, 1], [.6, 1.1, 2.2], [1.6, .7, 2]][Math.floor(R() * 5)], a: 1, life: .8, i: 2, add: 1, vr: 2 }); } } return true; }
    if (k === 'wave') { const b = free(this.waves, q.id); b.new = 0; const X = [-1.5, -.42, 0, .34, 1.0], Y = [0, .30, .54, .24, 0], Z = [0, .62, 1, .5, 0], g = sstep(0, .25, q.t) * sstep(0, .5, q.life); F = T.frame(q.s, F); for (let i = 0; i < 5; i++) for (let j = 0; j < 15; j++) { const e = j / 7 - 1; T.pos(q.s + X[i], e * (F.hw + .5), .02 + Y[i] * g * (1 + .16 * sin(e * 9 + tm * 11 + i)), o); b.set(i * 15 + j, o.x, o.y, o.z, e * F.hw * .16, q.s * .4 + i * .7, Z[i]); } b.send(5); b.k.set(q.t, q.life, 0, 0); if (V) for (let i = 0; i < 2; i++) if (R() < .8 * V.q.fx) { T.pos(q.s + rr(-.4, .3), rr(-1, 1) * F.hw, .2, o); V.dust(o, 1, { k: 1.1, a: .38 }); } return true; }
    if (k === 'flung') { const L = this.roles[q.look] || ['pumpkin'], n = L[q.id % L.length] || 'pumpkin'; T.pos(q.s, q.x, (q.f || 0) + q.y - .3, o); TT.turnM(F.yaw + q.t * 5, q.t * 10, q.t * 4, M); this.put(n === '-' ? 'pumpkin' : n, o.x, o.y, o.z, M, q.look === 'log' || q.look === 'wall' ? .5 : .9); if (V && R() < .7) V.dust(o, 1, { k: .7, a: .3 }); return true; }
    return false;
  };
})();
