/* The land: road, edges and hills in one ribbon that follows the track, cut into pieces so that only the near ones are drawn. */
(function () {
  'use strict';
  const { clamp, lerp, sstep, fbm, noise } = TT, CH = 12, OFF = [.16, .5, 1.0, 1.8, 3, 4.6, 6.8, 9.8, 14, 20, 29, 42, 60], RC = 10;
  TT.CHUNK = CH;
  /* height of the land beside the road. e = distance beyond the road's edge, sd = side (-1 left, 1 right). W.land: { hill, rough, ditch, left, right } */
  TT.landY = function (W, s, e, sd) {
    const L = W.land, a = Math.max(0, e), k = sstep(1.2, 9, a), far = sstep(9, 46, a), q = sd > 0 ? 40.5 : 0; let y = -(L.ditch || 0) * Math.sin(clamp(a / 2.6, 0, 1) * Math.PI) + (L.lip || 0) * sstep(0, .5, a) * (1 - sstep(.8, 2.4, a));
    y += k * ((fbm(s * .045 + q, a * .06 + 3, 3) - .42) * (L.rough === undefined ? 2.4 : L.rough)) + far * ((fbm(s * .017 + q, a * .02 + 9, 3) - .30) * (L.hill === undefined ? 14 : L.hill)); const sl = sd < 0 ? L.left : L.right; if (sl) y += sl(s, a, y) || 0; return y;
  };
  /* folds the far land on the inside of a bend so that it never crosses itself */
  const fold = (e, hw, kin) => { if (kin <= .0005) return e; const R = 1 / kin - hw - .8; return R <= 0 ? Math.min(e, .3) : e < R * .45 ? e : R * .45 + (R * .55) * (1 - Math.exp(-(e - R * .45) / (R * .55))); };
  /* brooks that cross the road (T.dips = [{ s, hl }]): how deep the land is cut at a point, 0..1. The banks get wider away from the road */
  const DEEP = TT.DEEP = 1.15; let dipO = null;
  TT.dipAt = function (T, s, e) { let k = 0; if (T.dips) for (const d of T.dips) { const u = Math.abs(s - d.s) / d.hl; if (u < 5) { const q = 1 - sstep(.80, 1.03 + Math.max(0, e) * .045, u); if (q > k) { k = q; dipO = d; } } } return k; };
  /* rivers that take the place of the road (T.rivs = [{ s, hl }]): how much of the bed is cut out at a point, 0..1; the bank begins a little beyond the road's edge */
  const BED = .85, rivU = (T, s) => { let k = 0; if (T.rivs) for (const d of T.rivs) { const u = Math.abs(s - d.s) - d.hl; if (u < .4) k = Math.max(k, 1 - sstep(-1.8, .3, u)); } return k; };
  TT.rivAt = (T, s, e) => { if (e > 3.6) return 0; const k = rivU(T, s); return k > 0 ? k * (1 - sstep(1.2, 2.8, e)) : 0; };
  TT.sidePos = function (T, W, s, x, o) { side(T, W, s, x, o); const k = TT.dipAt(T, s, o.e); o.dip = k; if (k > 0) o.y = lerp(o.y, T.val(T.Y, dipO.s) - DEEP, k); if (T.rivs && T.rivs.length && o.e < 4.6) { const q = rivU(T, s); if (q > 0) { const v = q * (1 - sstep(1.2, 2.8, o.e)), l = q * sstep(1.9, 2.9, o.e) * (1 - sstep(3, 4.6, o.e)); if (o.e > 0) o.y = lerp(o.y, T.val(T.Y, s), Math.max(v, l) * .8); o.y += .16 * l - BED * v; o.dip = Math.max(o.dip, v, l * .32); } } return o; };
  const side = function (T, W, s, x, o) {                 // a point beside or on the road, on the land. x to the right; o.e = distance beyond the edge
    const hw = T.val(T.hw, s), sd = x < 0 ? -1 : 1, e = Math.abs(x) - hw; if (e <= 0) { T.pos(s, x, 0, o); o.e = e; return o; } const kin = T.val(T.kap, s) * sd, f = fold(e, hw, kin); T.pos(s, sd * hw, 0, o); const yaw = T.val(T.yaw, s); o.x += -Math.cos(yaw) * sd * f; o.z += Math.sin(yaw) * sd * f; o.y += TT.landY(W, s, e, sd) - T.val(T.bank, s) * sd * f * .35 * (1 - sstep(0, 8, e)); o.e = e; return o;
  };
  const VS = `
attribute vec4 tc; varying vec3 vN, vW; varying vec4 vT; varying float vF;
void main(){ vN = normal; vT = tc; vec3 w = position; vW = w; gl_Position = projectionMatrix * tView(w); }`;
  const FS = `
uniform sampler2D uRoadT, uLandT, uRoadN, uLandN; uniform sampler3D uHair; uniform vec4 uRut; uniform vec3 uLandA, uLandB, uRoadC, uEdgeC; uniform vec4 uGP; varying vec3 vN, vW; varying vec4 vT;
void main(){
  float d = length(vW - cameraPosition), far = smoothstep(18.0, 70.0, d); vec2 rn = texture(uHair, vec3(vW.xz * .021, .3)).rg, r2 = texture(uHair, vec3(vW.xz * .0031, .7)).rg;
  float e = vT.x + (rn.r - .5) * uGP.x + (rn.g - .5) * uGP.x * .6; vec4 rt = texture2D(uRoadT, vec2(vT.z, vT.y) * uGP.y), lt = texture2D(uLandT, vW.xz * uGP.z);
  rt.rgb = rt.rgb * (rt.rgb * (rt.rgb * .305306 + .682171) + .012523); lt.rgb = lt.rgb * (lt.rgb * (lt.rgb * .305306 + .682171) + .012523);
  float k = smoothstep(-.30, .30, e + (lt.a - rt.a) * .55); vec3 land = lt.rgb * mix(uLandA, uLandB, smoothstep(.25, .75, r2.r * .6 + rn.g * .4)) * (.88 + .24 * r2.g), road = rt.rgb * uRoadC * (.92 + .16 * rn.g);
  float hw = max(abs(vT.z) - vT.x, .5), rx = abs(vT.z) / hw, wv = (texture(uHair, vec3(vT.y * .006, vT.z * .004, .15)).r - .5) * .34, rt1 = exp(-pow((rx - uRut.y + wv) * 6.5, 2.0)), mid = exp(-pow((rx + wv * .6) * 4.6, 2.0)); rt1 *= smoothstep(.25, .6, rn.r + .28); road = mix(road, road * vec3(1.10, 1.08, 1.05), rt1 * uRut.x); road = mix(road, road * vec3(.84, .86, .80), mid * uRut.z * smoothstep(.35, .65, rn.g));
  road *= mix(1.0, .82, smoothstep(-1.3, -.1, vT.x)); road = mix(road, road * uEdgeC, smoothstep(-.9, .1, e)); vec3 c = mix(road, land, k); float h = mix(rt.a, lt.a, k);
  vec2 nr = texture2D(uRoadN, vec2(vT.z, vT.y) * uGP.y).rg - .5, nl = texture2D(uLandN, vW.xz * uGP.z).rg - .5; vec3 N = normalize(vN), q1 = cross(dFdy(vW), N), q2 = cross(N, dFdx(vW)); vec2 u1 = dFdx(vT.zy), u2 = dFdy(vT.zy); vec3 Tx = q1 * u1.x + q2 * u2.x, Ty = q1 * u1.y + q2 * u2.y; float il = inversesqrt(max(max(dot(Tx, Tx), dot(Ty, Ty)), 1e-12)); vec3 gR = (Tx * nr.x + Ty * nr.y) * il, gL = vec3(nl.x, 0.0, nl.y); N = normalize(N + mix(gR, gL, k) * uGP.w * (1.0 - far * .8));
  float nk = smoothstep(12.0, 2.5, d); if (nk > .01) { vec2 g1 = texture(uHair, vec3(vW.xz * .83, .42)).rg, g2 = texture(uHair, vec3(vW.xz * 2.7, .77)).rg; float gr = (g1.r - .5) * .8 + (g2.g - .5) * 1.0; c *= 1.0 + gr * .60 * nk; }
  float ao = vT.w, sh = tShadow(vW + N * .04); gl_FragColor = tOut(tLight(c, N, ao, .12, sh), vW, 1.0);
}`;
  const flat = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; };
  /* the slope of a ground picture's height (its see-through channel), worked out once: gives stones and blades of grass a lit and a dark side */
  TT.slopeTex = function (tex, st) {
    const im = tex.image, n = im.width, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, n, n).data; let h = new Float32Array(n * n), g = new Float32Array(n * n); const w = v => (v + n) % n; for (let i = 0; i < n * n; i++) h[i] = d[i * 4 + 3] / 255;
    for (let p = 0; p < 2; p++) { for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) g[y * n + q] = (h[y * n + w(q - 1)] + 2 * h[y * n + q] + h[y * n + w(q + 1)]) / 4; for (let y = 0; y < n; y++) { const a = w(y - 1) * n, b = y * n, e = w(y + 1) * n; for (let q = 0; q < n; q++) h[b + q] = (g[a + q] + 2 * g[b + q] + g[e + q]) / 4; } }
    const o = new Uint8Array(n * n * 4), k = (st || 5) * 127; for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) { const i = (y * n + q) * 4; o[i] = clamp(128 + (h[y * n + w(q - 1)] - h[y * n + w(q + 1)]) * k, 0, 255); o[i + 1] = clamp(128 + (h[w(y - 1) * n + q] - h[w(y + 1) * n + q]) * k, 0, 255); o[i + 3] = 255; }
    const t = new THREE.DataTexture(o, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  };
  class Ground {
    /* W = world description (see worlds/), tex = { road, land } pictures: colour + height in alpha */
    constructor(T, W, tex) {
      this.T = T; this.W = W; this.group = new THREE.Group(); const g = W.ground, V3 = a => ({ value: new THREE.Vector3(...a) }); this.u = { uRoadT: { value: tex.road || flat(196, 160, 120, 128) }, uLandT: { value: tex.land || flat(120, 150, 70, 128) }, uRoadN: { value: tex.roadN || flat(128, 128, 0, 255) }, uLandN: { value: tex.landN || flat(128, 128, 0, 255) }, uRut: { value: new THREE.Vector4(...(g.rut || [.9, .46, .5, 0])) }, uHair: { value: TT.noise3() }, uLandA: V3(g.a), uLandB: V3(g.b), uRoadC: V3(g.road), uEdgeC: V3(g.edge || [1, 1, 1]), uGP: { value: new THREE.Vector4(g.ragged === undefined ? 1.1 : g.ragged, 1 / (g.roadSize || 4), 1 / (g.landSize || 4), g.bump === undefined ? 1.5 : g.bump) } };
      this.mat = TT.mat({ uniforms: this.u, vertexShader: VS, fragmentShader: FS }); this.parts = []; const n = Math.ceil((T.s1 - T.s0) / CH); for (let i = 0; i < n; i++) this.parts.push(null);
    }
    build(i) {
      const T = this.T, W = this.W, s0 = T.s0 + i * CH, ss = []; for (let r = 0; r < 13; r++) ss.push(s0 + r * CH / 12); for (const d of T.dips || []) for (const u of [-1.13, -1.03, -.97, -.91, -.85, -.79, -.4, 0, .4, .79, .85, .91, .97, 1.03, 1.13]) { const q = d.s + u * d.hl; if (q > s0 + .05 && q < s0 + CH - .05) ss.push(q); } for (const d of T.rivs || []) for (const e of [-1, 1]) for (const u of [.32, -.2, -.6, -1.1, -1.5, -1.9]) { const q = d.s + e * (d.hl + u); if (q > s0 + .05 && q < s0 + CH - .05) ss.push(q); } ss.sort((a, b) => a - b); for (let r = ss.length - 2; r > 0; r--) if (ss[r + 1] - ss[r] < .035) ss.splice(r, 1);
      const rows = ss.length, no = OFF.length, cols = RC + 1 + no * 2, P = new Float32Array(rows * cols * 3), N = new Float32Array(rows * cols * 3), C = new Float32Array(rows * cols * 4), I = new Uint16Array((rows - 1) * (cols - 1) * 6), o = {}, a = {}, b = {}, c = {}, d = {}; let k = 0;
      const shade = this.shade;                         // darker under trees and beside houses: f(s, x) -> 0..1
      for (let r = 0; r < rows; r++) { const s = Math.min(ss[r], T.s1 - .01), hw = T.val(T.hw, s), ds = TT.dipAt(T, s - .3, 0) + TT.dipAt(T, s + .3, 0) + TT.dipAt(T, s, 0) > .01 ? .06 : T.rivs && T.rivs.some(d => Math.abs(Math.abs(s - d.s) - d.hl + .8) < 1.6) ? .16 : .4; for (let q = 0; q < cols; q++, k++) { let x; if (q < no) x = -hw - OFF[no - 1 - q]; else if (q <= no + RC) x = -hw + 2 * hw * (q - no) / RC; else x = hw + OFF[q - no - RC - 1]; TT.sidePos(T, W, s, x, o); P[k * 3] = o.x; P[k * 3 + 1] = o.y; P[k * 3 + 2] = o.z; const h = Math.max(.12, Math.abs(x) * .03); TT.sidePos(T, W, s, x - h, a); TT.sidePos(T, W, s, x + h, b); TT.sidePos(T, W, s - ds, x, c); TT.sidePos(T, W, s + ds, x, d); const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = d.x - c.x, vy = d.y - c.y, vz = d.z - c.z; let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } const l = Math.hypot(nx, ny, nz) || 1; N[k * 3] = nx / l; N[k * 3 + 1] = ny / l; N[k * 3 + 2] = nz / l; C[k * 4] = o.e; C[k * 4 + 1] = s; C[k * 4 + 2] = x; C[k * 4 + 3] = (shade ? shade(s, x) : 1) * (1 - .55 * o.dip); } }
      k = 0; for (let r = 0; r < rows - 1; r++) for (let q = 0; q < cols - 1; q++) { const v = r * cols + q; I[k++] = v; I[k++] = v + 1; I[k++] = v + cols; I[k++] = v + 1; I[k++] = v + cols + 1; I[k++] = v + cols; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('tc', new THREE.BufferAttribute(C, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; this.group.add(m); return this.parts[i] = m;
    }
    /* makes one piece that will be needed later. false = there is nothing left to do */
    next(s) { const T = this.T, i0 = Math.max(0, Math.floor((s - 16 - T.s0) / CH)), i1 = Math.min(this.parts.length - 1, T.len > 5000 ? i0 + 22 : 1e9); for (let i = i0; i <= i1; i++) if (!this.parts[i]) { this.build(i); return true; } return false; }
    /* shows the pieces between two places on the track */
    show(a, b) { const T = this.T, i0 = Math.max(0, Math.floor((a - T.s0) / CH)), i1 = Math.min(this.parts.length - 1, Math.floor((b - T.s0) / CH)); for (let i = 0; i < this.parts.length; i++) { const on = i >= i0 && i <= i1; if (on && !this.parts[i]) this.build(i); if (this.parts[i]) this.parts[i].visible = on; } }
    dispose() { for (const m of this.parts) if (m) m.geometry.dispose(); this.mat.dispose(); }
  }
  TT.Ground = Ground;
})();
