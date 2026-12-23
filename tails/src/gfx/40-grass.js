/* Grass beside the road: small tufts, many of them, moved by the wind and pushed aside by the runners. */
(function () {
  'use strict';
  const CH = TT.CHUNK, { clamp, lerp } = TT;
  function tuft(blades, seed) {
    const r = TT.rng(seed), P = [], N = [], I = [], H = []; for (let b = 0; b < blades; b++) { const a = b / blades * 6.28 + r.r(-.5, .5), q = r.r(.0, .10), x = Math.cos(a) * q, z = Math.sin(a) * q, h = r.r(.62, 1), w = r.r(.024, .040), lean = r.r(.10, .42), dx = Math.cos(a), dz = Math.sin(a), k = P.length / 3, f = a + r.r(-.9, .9), sx = -Math.sin(f) * w, sz = Math.cos(f) * w;
      const add = (t, ww) => { const bx = x + dx * lean * h * t * t, bz = z + dz * lean * h * t * t, y = h * t * (1 - .12 * lean * t); P.push(bx - sx * ww, y, bz - sz * ww, bx + sx * ww, y, bz + sz * ww); const nx = dx * .5, nz = dz * .5; N.push(nx, .9, nz, nx, .9, nz); H.push(t, t); }; add(0, 1); add(.45, .92); const m = P.length / 3; P.push(x + dx * lean * h, h * (1 - .12 * lean), z + dz * lean * h); N.push(dx * .5, .9, dz * .5); H.push(1); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('ht', new THREE.BufferAttribute(new Float32Array(H), 1)); g.setIndex(I); return g;
  }
  const VS = `
attribute float ht; attribute vec4 ip, iq; uniform vec4 uPush[3]; uniform vec3 uTipA, uTipB, uRootC; varying vec3 vC, vN, vW; varying float vH;
void main(){
  float a = iq.x, ca = cos(a), sa = sin(a), s = ip.w; vec3 p = position * vec3(s * iq.w, s, s * iq.w); p.xz = vec2(p.x * ca - p.z * sa, p.x * sa + p.z * ca); vec3 n = vec3(normal.x * ca - normal.z * sa, normal.y, normal.x * sa + normal.z * ca); vec3 w = ip.xyz + p;
  float g = sin(uTime * 1.7 + ip.x * .35 + ip.z * .28) * .5 + sin(uTime * 3.1 + ip.x * .9 - ip.z * .7) * .25 + .35; float b = ht * ht * s; w.xz += uWindV.xz * g * b * .42;
  for (int i = 0; i < 3; i++) { vec2 d = w.xz - uPush[i].xy; float l = length(d) + .01, k = clamp(1.0 - l / uPush[i].z, 0.0, 1.0) * uPush[i].w; w.xz += d / l * k * b * .9; w.y -= k * b * .45; }
  vH = ht; vN = normalize(n); vC = mix(uRootC, mix(uTipA, uTipB, iq.y), smoothstep(0.0, 1.0, ht)) * iq.z; vW = w; gl_Position = projectionMatrix * tView(w);
}`;
  const FS = `
varying vec3 vC, vN, vW; varying float vH;
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float sh = tShadow(vW + vec3(0.0, .06, 0.0)), back = pow(clamp(dot(-V, uSun) * .5 + .5, 0.0, 1.0), 3.0); vec3 c = tLight(vC, N, mix(.35, 1.0, vH), .45, sh); c += vC * uSunC * back * vH * .75 * mix(.3, 1.0, sh); gl_FragColor = tOut(c, vW, 1.0); }`;
  class Grass {
    /* W.grass: { tipA, tipB, root, size, dense, wide, flowers } */
    constructor(T, W, land) {
      this.T = T; this.W = W; this.land = land; const g = W.grass || {}, V3 = a => ({ value: new THREE.Vector3(...a) }); this.group = new THREE.Group(); this.push = [new THREE.Vector4(0, 0, .8, 0), new THREE.Vector4(0, 0, .8, 0), new THREE.Vector4(0, 0, .8, 0)];
      this.u = { uPush: { value: this.push }, uTipA: V3(g.tipA || [.30, .42, .08]), uTipB: V3(g.tipB || [.46, .50, .12]), uRootC: V3(g.root || [.07, .12, .03]) }; this.mat = TT.mat({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }); this.geos = [tuft(g.blades || 6, 3), tuft(3, 5)]; this.parts = new Map(); this.beds = new Map(); this.k = 1;
    }
    /* where every tuft of one piece stands: [near ones, far ones]. Made long before it is seen (next), or at once when it is needed */
    plant(i) {
      const old = this.beds.get(i); if (old !== undefined) return old; const q = this.sow(i); this.beds.set(i, q); return q;
    }
    next(s) { const T = this.T, i0 = Math.max(0, Math.floor((s - 7 - T.s0) / CH)), i1 = Math.min(Math.floor((T.s1 - T.s0) / CH), T.len > 5000 ? i0 + 14 : 1e9); for (let i = i0; i <= i1; i++) if (!this.beds.has(i) && !(T.len > 5000 && this.parts.has(i))) { this.plant(i); return true; } return false; }
    sow(i) {
      const T = this.T, W = this.W, g = W.grass || {}, s0 = T.s0 + i * CH, r = TT.rng(T.seed * 977 + i * 13), o = {}, near = [], far = []; const dens = g.dense === undefined ? 1 : g.dense; if (dens <= 0) return null; const put = (s, x, sc, list) => { TT.sidePos(T, W, s, x, o); if (o.dip > .45 || o.e < -.3 || (this.land.free && !this.land.free(s, x))) return; const n = TT.noise(o.x * .16, o.z * .16), m = TT.noise(o.x * .5 + 9, o.z * .5); if (g.mask && !g.mask(s, x, n)) return; list.push(o.x, o.y - .03, o.z, sc * lerp(.65, 1.25, r()) * lerp(.8, 1.15, m), r() * 6.28, clamp(n * 1.4 - .2 + r.r(-.2, .2), 0, 1), lerp(.82, 1.12, r()), g.fat || 1); };
      const sz = g.size || .42; for (const sd of [-1, 1]) { const N1 = Math.round(CH * 15 * dens), N2 = Math.round(CH * 9 * dens); for (let k = 0; k < N1; k++) { const s = s0 + r() * CH, hw = T.val(T.hw, s), e = -.10 + Math.pow(r(), 1.7) * 3.4 + r.r(-.12, .12); put(s, sd * (hw + e), sz * lerp(.62, 1, clamp(e / .9, 0, 1)), near); } for (let k = 0; k < N2; k++) { const s = s0 + r() * CH, hw = T.val(T.hw, s), e = 3 + r() * (g.wide || 11); put(s, sd * (hw + e), sz * 1.35, far); } }
      const pack = a => { const n = a.length / 8, A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let q = 0; q < n; q++) for (let c = 0; c < 4; c++) { A[q * 4 + c] = a[q * 8 + c]; B[q * 4 + c] = a[q * 8 + 4 + c]; } return [n, A, B]; }; return [pack(near), pack(far)];
    }
    build(i) {
      const bed = this.plant(i); if (!bed) return null; if (this.T.len > 5000) this.beds.delete(i);
      const mk = (geo, [n, A, B]) => { const ig = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) ig.setAttribute(k, geo.attributes[k]); ig.setIndex(geo.index); ig.setAttribute('ip', new THREE.InstancedBufferAttribute(A, 4)); ig.setAttribute('iq', new THREE.InstancedBufferAttribute(B, 4)); ig.instanceCount = n; const m = new THREE.Mesh(ig, this.mat); m.frustumCulled = false; m.renderOrder = 4; m.n = n; this.group.add(m); return m; };
      return { near: mk(this.geos[0], bed[0]), far: mk(this.geos[1], bed[1]) };
    }
    /* k = share of the tufts to draw (less on slow phones) */
    show(s, ahead) {
      const T = this.T, i0 = Math.max(0, Math.floor((s - 7 - T.s0) / CH)), i1 = Math.floor((s + ahead - T.s0) / CH), in2 = Math.floor((s + ahead * .62 - T.s0) / CH);
      for (const [i, p] of this.parts) if (i < i0 || i > i1) { if (p) { for (const m of [p.near, p.far]) { this.group.remove(m); m.geometry.dispose(); } } this.parts.delete(i); }
      let made = 0; for (let i = i0; i <= i1; i++) { if (!this.parts.has(i)) { if (made && !this.first) continue; this.parts.set(i, this.build(i)); made++; } const p = this.parts.get(i); if (!p) continue; const d = i - Math.floor((s - T.s0) / CH), f = d <= 1 ? 1 : d <= 2 ? .8 : d <= 3 ? .6 : .42; p.near.geometry.instanceCount = Math.round(p.near.n * this.k * f); p.far.geometry.instanceCount = Math.round(p.far.n * this.k * (d <= 3 ? 1 : .6)); p.far.visible = true; } this.first = false;
    }
    dispose() { for (const p of this.parts.values()) if (p) for (const m of [p.near, p.far]) m.geometry.dispose(); this.mat.dispose(); }
  }
  TT.Grass = Grass;
})();
