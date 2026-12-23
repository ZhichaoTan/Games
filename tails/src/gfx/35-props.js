/* Props: everything that is not an animal. One file holds all shapes of a world; each shape is drawn many times in one go. */
(function () {
  'use strict';
  /* unpacks "deflate" data (as in zip files). n = size when open */
  TT.inflate = function (src, n) {
    const out = new Uint8Array(n); let p = 0, o = 0, bit = 0, nb = 0; const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    const bits = k => { while (nb < k) { bit |= src[p++] << nb; nb += 8; } const v = bit & ((1 << k) - 1); bit >>>= k; nb -= k; return v; };
    const huff = L => { const m = 15, cnt = new Uint16Array(m + 2), nx = new Uint16Array(m + 2), T = new Uint32Array(1 << m); for (const l of L) if (l) cnt[l]++; let c = 0; for (let i = 1; i <= m; i++) { nx[i] = c; c = (c + cnt[i]) << 1; } for (let s = 0; s < L.length; s++) { const l = L[s]; if (!l) continue; let q = nx[l]++, r = 0; for (let i = 0; i < l; i++) { r = r << 1 | q & 1; q >>= 1; } for (let i = r; i < 1 << m; i += 1 << l) T[i] = s << 4 | l; } return T; };
    const sym = T => { while (nb < 15) { bit |= (p < src.length ? src[p] : 0) << nb; p++; nb += 8; } const e = T[bit & 32767], l = e & 15; bit >>>= l; nb -= l; return e >> 4; }; let last = 0, FL, FD;
    while (!last) { last = bits(1); const t = bits(2); if (t === 0) { p -= nb >> 3; bit = 0; nb = 0; const l = src[p] | src[p + 1] << 8; p += 4; out.set(src.subarray(p, p + l), o); p += l; o += l; continue; } let L, D; if (t === 1) { if (!FL) { const a = new Uint8Array(288); a.fill(8, 0, 144); a.fill(9, 144, 256); a.fill(7, 256, 280); a.fill(8, 280); FL = huff(a); FD = huff(new Uint8Array(30).fill(5)); } L = FL; D = FD; } else { const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, q = new Uint8Array(19); for (let i = 0; i < c; i++) q[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3); const H = huff(q), z = new Uint8Array(a + b); for (let i = 0; i < a + b;) { const s = sym(H); if (s < 16) z[i++] = s; else { let v = 0, k; if (s === 16) { v = z[i - 1]; k = 3 + bits(2); } else if (s === 17) k = 3 + bits(3); else k = 11 + bits(7); while (k--) z[i++] = v; } } L = huff(z.subarray(0, a)); D = huff(z.subarray(a)); }
      for (;;) { const s = sym(L); if (s < 256) out[o++] = s; else if (s === 256) break; else { const i = s - 257, l = LB[i] + bits(LX[i]), d = sym(D), dist = DB[d] + bits(DX[d]); for (let k = 0; k < l; k++, o++) out[o] = out[o - dist]; } } } return out;
  };
  TT.parseKit = function (buf) {
    const dv = new DataView(buf), jl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl))), D = TT.inflate(new Uint8Array(buf, 8 + jl), H.size), K = { world: H.world, meta: H.meta || {}, m: {} };
    const rd = (at, n, dim, two) => { const N = n * dim, a = two ? new Int16Array(N) : new Uint8Array(N); for (let d = 0, k = 0; d < dim; d++) for (let i = 0; i < n; i++, k++) a[i * dim + d] = two ? D[at + k] | D[at + N + k] << 8 : D[at + k]; return a; };
    for (const nm in H.meshes) { const q = H.meshes[nm], n = q.nv, pos = rd(q.pos, n, 4, 1); for (let i = 4; i < n * 4; i++) pos[i] += pos[i - 4]; const id = new Uint16Array(rd(q.idx, q.ni, 1, 1)); for (let i = 1; i < q.ni; i++) id[i] += id[i - 1]; const A = { pos: new THREE.BufferAttribute(pos, 4, false), nrm: new THREE.BufferAttribute(new Int8Array(rd(q.nrm, n, 4).buffer), 4, true), col: new THREE.BufferAttribute(rd(q.col, n, 4), 4, true), ext: new THREE.BufferAttribute(rd(q.ext, n, 4), 4, true), duv: new THREE.BufferAttribute(rd(q.uv, n, 2, 1), 2, false) }; K.m[nm] = { A, idx: new THREE.BufferAttribute(id, 1), mid: q.mid, half: q.half, lo: q.lo, hi: q.hi, meta: q.meta || {}, tri: q.ni / 3 }; if (q.ni2) { const i2 = new Uint16Array(rd(q.idx2, q.ni2, 1, 1)); for (let i = 1; i < q.ni2; i++) i2[i] += i2[i - 1]; K.m[nm + '.far'] = Object.assign({}, K.m[nm], { idx: new THREE.BufferAttribute(i2, 1), tri: q.ni2 / 3 }); } } return K;
  };
  const VERT = `
attribute vec4 pos, nrm, col, ext; attribute vec2 duv; attribute vec4 m0, m1, m2, tint; uniform vec3 uMid; uniform float uHalf, uSway; varying vec3 vN, vW, vC; varying vec4 vE; varying vec3 vU; varying float vAO; varying float vCell;
void main(){
  vCell = ext.a * 8.0; vec4 p = vec4(pos.xyz / 32767.0 * uHalf + uMid, 1.0); vec3 w = vec3(dot(m0, p), dot(m1, p), dot(m2, p)); vec3 n = nrm.xyz; vN = vec3(dot(m0.xyz, n), dot(m1.xyz, n), dot(m2.xyz, n));
  float ph = m0.w * .37 + m2.w * .29, sw = col.a * uSway; if (sw > .001) { float g = sin(uTime * 1.25 + ph) * .5 + sin(uTime * 2.3 + ph * 1.7 + p.y) * .28 + .30, f = sin(uTime * 5.5 + p.x * 5.0 + p.y * 7.0 + p.z * 6.0 + ph) * .10 * ext.b; w += vec3(uWindV.x, 0.0, uWindV.z) * (g * .34) * sw + vec3(f, f * .6, -f) * sw; }
  vW = w; vC = tLin(col.rgb) * tint.rgb; vE = vec4(ext.rgb, tint.a); vU = vec3(duv / 256.0, pos.w); vAO = max(nrm.w, 0.0); gl_Position = projectionMatrix * tView(w);
}`;
  const FRAG = `
precision highp sampler2DArray; uniform sampler2DArray uDet; uniform sampler2D uLeafT; uniform float uGlowK; uniform vec4 uVeil; varying float vCell; varying vec3 vN, vW, vC; varying vec4 vE; varying vec3 vU; varying float vAO;
void main(){
#ifdef NEAR0
#ifdef VEIL
  float nd = dot(vW - cameraPosition, uVeil.xyz), n1 = uVeil.w + .7, n0 = uVeil.w - .7;
#else
  float nd = length(vW - cameraPosition), n1 = NEAR1, n0 = NEAR0;
#endif
  float veil = 1.0; { if (nd < n1) { float q = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), k = (nd - n0) / (n1 - n0);
#ifdef A2C
    veil = clamp(k + (q - .5) * .26, 0.0, 1.0); if (veil < .06) discard;
#else
    if (q > k) discard;
#endif
  } }
#endif
  float alpha = 1.0; vec3 lf = vec3(1.0);
#ifdef LEAFY
  if (vCell > .5) { float q = floor(vCell - .5); vec2 u = (vec2(mod(q, 4.0), 1.0 - floor(q * .25)) + clamp(vU.xy, .008, .992)) * vec2(.25, .5); vec4 l = texture2D(uLeafT, u); float px = max(length(dFdx(vU.xy)), length(dFdy(vU.xy))) * 256.0; alpha = l.a * (1.0 + max(0.0, log2(max(px, 1.0))) * .22); alpha = clamp((alpha - .45) / max(fwidth(alpha), .08) + .5, 0.0, 1.0); if (alpha < .06) discard; lf = l.rgb; lf = lf * lf * 1.12; }
#endif
  float m = floor(vU.z + .5), far = smoothstep(14.0, 46.0, length(vW - cameraPosition)), d = texture(uDet, vec3(vU.xy * .55, m)).r; vec3 c = vC * lf * mix(mix(1.0, .42 + 1.16 * d, 1.0 - .55 * far), 1.0, vE.z), N = normalize(vN), V = normalize(cameraPosition - vW);
  if (far < .98 && vE.z < .5) { vec2 u = vU.xy * .55; vec3 p1 = dFdx(vW), p2 = dFdy(vW), T, B; vec2 u1 = dFdx(u), u2 = dFdy(u); T = p1 * u2.y - p2 * u1.y; B = p2 * u1.x - p1 * u2.x; float s = sign(u1.x * u2.y - u2.x * u1.y), lt = dot(T, T), lb = dot(B, B); if (lt > 0.0 && lb > 0.0) { float hx = texture(uDet, vec3(u + vec2(.0045, 0.0), m)).r - d, hy = texture(uDet, vec3(u + vec2(0.0, .0045), m)).r - d; N = normalize(N - (T * (inversesqrt(lt) * hx) + B * (inversesqrt(lb) * hy)) * s * 2.6 * (1.0 - far)); } }
#ifdef TWO
  if (!gl_FrontFacing && vE.z < .5) N = -N;
#endif
  float sh = tShadow(vW + N * .05), ao = vAO, fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0); vec3 o = tLight(c, N, ao, mix(.10, .50, vE.z), sh);
  o += c * uSunC * pow(clamp(dot(-V, uSun) * .5 + .5, 0.0, 1.0), 3.0) * vE.z * .55 * mix(.35, 1.0, sh) * ao; vec3 H = normalize(uSun + V); o += uSunC * pow(max(dot(N, H), 0.0), mix(16.0, 120.0, vE.x)) * vE.x * .9 * sh * step(0.0, dot(N, uSun)); o += mix(uGround, uSky, smoothstep(-.1, .5, reflect(-V, N).y)) * vE.x * (.10 + .5 * fr) * ao; o += uSky * fr * .10 * ao * (1.0 - vE.z);
  o = mix(o, vC * uGlowK, vE.y); 
#ifdef NEAR0
  alpha *= veil;
#endif
  gl_FragColor = tOut(o, vW, alpha);
}`;
  const CUT = 'uniform sampler2D uLeafT; varying float vCell; varying vec3 vU;', CUTM = 'if (vCell > .5) { float q = floor(vCell - .5); vec2 u = (vec2(mod(q, 4.0), 1.0 - floor(q * .25)) + clamp(vU.xy, .008, .992)) * vec2(.25, .5); if (texture2D(uLeafT, u).a < .4) discard; }';
  TT.LEAF = { value: null };
  TT.leafTex = async url => TT.LEAF.value = await TT.loadTex(url, { flip: true, aniso: 4 });
  TT.detailTex = async function (url) { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; }); const N = 256, L = 8, c = document.createElement('canvas'); c.width = N; c.height = N * L; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, N, N * L).data, a = new Uint8Array(N * N * L); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; const t = new THREE.DataArrayTexture(a, N, N, L); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true; return TT.DET.value = t; };
  TT.VEIL = { value: new THREE.Vector4(0, 0, 1, 3) };      // from the camera to my animal: direction and distance. Obstacles nearer than that turn see-through
  TT.DET = { value: null }; TT.GLOWK = { value: 1.2 }; TT.HALOK = { value: 1 }; TT.POOL = { value: 0 };
  const geoOf = (m, inst) => { const g = new THREE.InstancedBufferGeometry(); for (const k in m.A) g.setAttribute(k, m.A[k]); g.setAttribute('position', m.A.pos); g.setIndex(m.idx); for (let i = 0; i < 4; i++) g.setAttribute(['m0', 'm1', 'm2', 'tint'][i], new THREE.InterleavedBufferAttribute(inst, 4, i * 4)); g.instanceCount = 0; return g; };
  /* writes a place into an instance list: o = world position, R = [right-handed 3x3 as 9 numbers, columns left, up, forward], sc, tint */
  TT.putInst = function (a, i, x, y, z, M, sx, sy, sz, r, g, b, w) { const o = i * 16; a[o] = M[0] * sx; a[o + 1] = M[1] * sy; a[o + 2] = M[2] * sz; a[o + 3] = x; a[o + 4] = M[3] * sx; a[o + 5] = M[4] * sy; a[o + 6] = M[5] * sz; a[o + 7] = y; a[o + 8] = M[6] * sx; a[o + 9] = M[7] * sy; a[o + 10] = M[8] * sz; a[o + 11] = z; a[o + 12] = r; a[o + 13] = g; a[o + 14] = b; a[o + 15] = w === undefined ? 1 : w; };
  /* a turn matrix from yaw (about up), pitch and roll, in world axes with forward = +Z at yaw 0 */
  TT.turnM = function (yaw, pitch, roll, M) { M = M || new Float32Array(9); const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll); M[0] = a * e + b * d * f; M[1] = -a * f + b * d * e; M[2] = b * c; M[3] = c * f; M[4] = c * e; M[5] = -d; M[6] = -b * e + a * d * f; M[7] = b * f + a * d * e; M[8] = a * c; return M; };
  class Batch {                                         // one shape, up to cap copies. o.near: turns see-through when it is between the camera and the player
    constructor(m, cap, o) {
      o = o || {}; this.m = m; this.cap = cap; this.a = new Float32Array(cap * 16); this.buf = new THREE.InstancedInterleavedBuffer(this.a, 16); this.buf.setUsage(THREE.DynamicDrawUsage); const u = this.u = { uMid: { value: new THREE.Vector3(...m.mid) }, uHalf: { value: m.half }, uSway: { value: o.sway === undefined ? 1 : o.sway }, uDet: TT.DET, uGlowK: TT.GLOWK, uVeil: TT.VEIL }; const leafy = !!m.meta.leafy, two = Object.assign({}, m.meta.two || leafy ? { TWO: 1 } : {}, leafy ? { LEAFY: 1 } : {}, o.near ? { NEAR0: '1.6', NEAR1: '3.7', VEIL: 1 } : leafy ? { NEAR0: '.5', NEAR1: '1.9' } : {}, TT.MSAA && (o.near || leafy) ? { A2C: 1 } : {}); u.uLeafT = TT.LEAF; this.geo = geoOf(m, this.buf); this.mesh = new THREE.Mesh(this.geo, TT.mat({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, defines: two, side: THREE.DoubleSide, alphaToCoverage: leafy || !!(o.near && TT.MSAA) })); if (!m.meta.two && !m.meta.leafy) this.mesh.material.side = THREE.FrontSide; this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order || 3; this.mesh.visible = false; if (!o.noshade && !m.meta.noshade) { this.shade = new THREE.Mesh(this.geo, TT.depthMat(Object.assign({ uniforms: u, vertexShader: VERT, side: THREE.DoubleSide }, leafy ? { cut: CUT, cutMain: CUTM } : {}))); this.shade.frustumCulled = false; this.shade.visible = false; }
    }
    count(n) { this.geo.instanceCount = n; this.mesh.visible = n > 0; if (this.shade) this.shade.visible = n > 0; TT.send(this.buf, n * 16); }
    dispose() { this.geo.dispose(); this.mesh.material.dispose(); if (this.shade) this.shade.material.dispose(); }
  }
  TT.Batch = Batch;
  /* soft light around lamps, lanterns and windows. A shape lists its lights in meta.halo = [[x, y, z, size, [r, g, b]], ...]. With light.pool they also light the ground below (a size below 0 = a round spot lying on the ground) */
  const HV = `attribute vec2 qv; attribute vec4 h0, h1; varying vec2 vU; varying vec3 vC, vW; varying float vP; void main(){ vec4 v; vP = h0.w < 0.0 ? 1.0 : 0.0; if (vP > .5) { v = tView(h0.xyz + vec3(qv.x, 0.0, qv.y) * -h0.w); v.xyz *= 1.0 - min(.45 / length(v.xyz), .1); } else { v = tView(h0.xyz); v.xyz -= normalize(v.xyz) * min(h0.w * .5, .6); v.xy += qv * h0.w; } vU = qv; vW = h0.xyz; vC = h1.rgb * (.92 + .08 * sin(uTime * (2.0 + h1.a) + h1.a * 40.0)); gl_Position = projectionMatrix * v; }`;
  const HF = `uniform float uHaloK, uPool; varying vec2 vU; varying vec3 vC, vW; varying float vP; void main(){ float d = dot(vU, vU); if (d > 1.0) discard; float k = vP > .5 ? exp(-d * 3.2) * (1.0 - d) * uPool : (exp(-d * 6.0) * .42 + exp(-d * 34.0) * .55) * (1.0 - d) * smoothstep(.6, 2.4, length(vW - cameraPosition)) * uHaloK; float f = 1.0 - (1.0 - exp(-pow(max(length(vW - cameraPosition) - uFogP.y, 0.0) * uFogP.x, 1.5))) * uFogP.w * .8; gl_FragColor = vec4(vC * k * f, 0.0); }`;
  class Halos {
    constructor(L) { L.sort((a, b) => a.s - b.s); this.L = L; const N = this.N = Math.min(L.length * 2, 200), g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('qv', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new Float32Array(N * 8); this.b = new THREE.InstancedInterleavedBuffer(this.a, 8); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('h0', new THREE.InterleavedBufferAttribute(this.b, 4, 0)); g.setAttribute('h1', new THREE.InterleavedBufferAttribute(this.b, 4, 4)); g.instanceCount = 0; this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: { uHaloK: TT.HALOK, uPool: TT.POOL }, vertexShader: HV, fragmentShader: HF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 37; }
    show(s, back, ahead) { let k = 0; const a = this.a; for (const h of this.L) { if (h.s < s - back) continue; if (h.s > s + ahead || k >= this.N) break; const o = k++ * 8; a[o] = h.x; a[o + 1] = h.y; a[o + 2] = h.z; a[o + 3] = h.r; a[o + 4] = h.c[0]; a[o + 5] = h.c[1]; a[o + 6] = h.c[2]; a[o + 7] = h.p; if (TT.POOL.value > 0 && h.g !== undefined && h.y - h.g < 5.5 && k < this.N) { const q = k++ * 8; a[q] = h.x; a[q + 1] = h.g + .06; a[q + 2] = h.z; a[q + 3] = -(1.4 + (h.y - h.g) * .7 + h.r * .5); a[q + 4] = h.c[0]; a[q + 5] = h.c[1]; a[q + 6] = h.c[2]; a[q + 7] = h.p; } } this.g.instanceCount = k; TT.send(this.b, k * 8); }
    dispose() { this.g.dispose(); this.mesh.material.dispose(); }
  }
  class Props {
    constructor(kit) { this.kit = kit; this.sets = {}; this.lamps = []; this.group = new THREE.Group(); this.shade = new THREE.Group(); this.a = -1; this.b = -1; }
    has(n) { return !!this.kit.m[n]; }
    /* a fixed prop. s = where along the track (for showing and hiding), then place, turn and size */
    add(name, s, x, y, z, M, sc, tint, r) { const m = this.kit.m[name]; if (!m) { if (!this.miss) this.miss = {}; if (!this.miss[name]) { this.miss[name] = 1; console.log('no prop ' + name); } return; } const L = this.sets[name] || (this.sets[name] = { name, list: [] }); const S3 = typeof sc === 'number' ? [sc, sc, sc] : sc; for (const h of m.meta.halo || []) { const p = [h[0] * S3[0], h[1] * S3[1], h[2] * S3[2]]; this.lamps.push({ s, x: x + M[0] * p[0] + M[1] * p[1] + M[2] * p[2], y: y + M[3] * p[0] + M[4] * p[1] + M[5] * p[2], z: z + M[6] * p[0] + M[7] * p[1] + M[8] * p[2], r: h[3] * Math.max(...S3), c: h[4], p: (this.lamps.length * .618) % 1, g: h[1] > .5 ? y : undefined }); } L.list.push({ s, r: r === undefined ? m.half * Math.max(...S3) : r, x, y, z, M: Float32Array.from(M), S: S3, t: tint || [1, 1, 1] }); }
    ready(near, ahead) {
      if (this.lamps.length) { this.halos = new Halos(this.lamps); this.group.add(this.halos.mesh); }
      this.near = near || 46; ahead = ahead || 150; for (const n in this.sets) { const L = this.sets[n]; L.list.sort((a, b) => a.s - b.s); const k = L.list, far = this.kit.m[n + '.far'], near = L.near = far ? Math.min(this.near, Math.max(16, this.kit.m[n].half * (this.kit.m[n].meta.leafy ? 24 : 18))) : this.near; /* a flower is only a few dots at a distance where a barn still fills the picture */ let c1 = 1, c2 = 1, i = 0, j = 0; for (let q = 0; q < k.length; q++) { while (k[q].s - k[i].s > near + 50) i++; c1 = Math.max(c1, q - i + 1); while (k[q].s - k[j].s > ahead + 60) j++; c2 = Math.max(c2, q - j + 1); } L.A = new Float32Array(k.length * 16); k.forEach((p, q) => TT.putInst(L.A, q, p.x, p.y, p.z, p.M, p.S[0], p.S[1], p.S[2], p.t[0], p.t[1], p.t[2])); L.S = k.map(p => p.s); L.R = k.map(p => p.r); L.n = new Batch(this.kit.m[n], c1 + 1); L.f = new Batch(far || this.kit.m[n], c2 + 1, { noshade: 1 }); this.group.add(L.n.mesh, L.f.mesh); if (L.n.shade) this.shade.add(L.n.shade); L.max = this.kit.m[n].meta.max || 1e9; L.list = null; }
    }
    /* near ones in full, far ones in the light version */
    show(s, back, ahead) { const q = Math.floor(s / 4); if (q === this.q) return; this.q = q; if (this.halos) this.halos.show(s, back, ahead); for (const n in this.sets) { const L = this.sets[n]; let a = 0, b = 0; for (let i = 0; i < L.S.length; i++) { const d = L.S[i] - s; if (d > ahead + 4 || d > L.max) break; if (d < -back - L.R[i]) continue; const B = d < L.near ? L.n : L.f, k = d < L.near ? a++ : b++; if (k < B.cap) B.a.set(L.A.subarray(i * 16, i * 16 + 16), k * 16); } L.n.count(Math.min(a, L.n.cap)); L.f.count(Math.min(b, L.f.cap)); } }
    dispose() { if (this.halos) this.halos.dispose(); for (const n in this.sets) { this.sets[n].n.dispose(); this.sets[n].f.dispose(); } }
  }
  TT.Props = Props;
})();
