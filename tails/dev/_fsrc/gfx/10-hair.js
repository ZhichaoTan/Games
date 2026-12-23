/* Hair. A small repeating cube of random numbers, and from it one picture per animal: the coat drawn flat on the animal's own unfolded skin,
   every hair a streak that follows the way the coat lies. R = how tall the hair here is, G = its tone, B = tufts, A = 1 where there is skin.
   The coat is then drawn as many thin shells; each shell keeps only the streaks that are taller than the shell. */
(function () {
  'use strict';
  let tex = null, mat = null, cam = null;
  TT.noise3 = function () {
    if (tex) return tex; const N = 64, D = new Uint8Array(N * N * N * 2); let s = 20261; for (let i = 0; i < D.length; i++) { s = (s * 16807) % 2147483647; D[i] = (s >> 8) & 255; }
    tex = new THREE.Data3DTexture(D, N, N, N); tex.format = THREE.RGFormat; tex.type = THREE.UnsignedByteType; tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.unpackAlignment = 1; tex.needsUpdate = true; return tex;
  };
  const VS = `
attribute vec4 pos4, comb4; uniform vec3 uMid; uniform float uHalf, uFur, uPx; varying vec3 vB, vC; varying float vL;
void main(){ vB = pos4.xyz * uHalf + uMid; vC = comb4.xyz; vL = max(pos4.w, 0.0) * uFur; int i = gl_InstanceID; vec2 o = i == 8 ? vec2(0.0) : vec2(cos(float(i) * .7854), sin(float(i) * .7854)) * 3.2; gl_Position = vec4(uv * 2.0 - 1.0 + o * uPx * 2.0, 0.0, 1.0); }`;
  const FS = `
uniform sampler3D uN; uniform float uDense; varying vec3 vB, vC; varying float vL;
float st(float x, float n){ return smoothstep(0.0, 1.0, (x - .5) * n * 1.25 + .5); }
void main(){
  float cl = length(vC); vec3 d = vC / max(cl, 1e-4); float s1 = uDense, s2 = uDense * .27, len = clamp(vL * 1.5, .012, .060) * min(cl * 1.3, 1.0), wt = 0.0, b = 0.0; vec2 a = vec2(0.0);
  for (int i = 0; i < 22; i++) { float t = (float(i) + .5) / 11.0 - 1.0, w = 1.0 - t * t * .75; vec3 q = vB + d * t * len * .5; a += textureLod(uN, q * s1, 0.0).rg * w; b += textureLod(uN, (vB + d * t * len * .8) * s2 + .37, 0.0).r * w; wt += w; }
  a /= wt; b /= wt; float n1 = sqrt(1.0 + len * s1 * 64.0 * .60), n2 = sqrt(1.0 + len * 1.6 * s2 * 64.0 * .60); gl_FragColor = vec4(st(a.r, n1 * 1.5), st(a.g, n1 * 1.5), st(b, n2 * 1.5), 1.0);
}`;
  /* draws the coat picture once for a kind of animal (needs TT.R, the renderer) */
  TT.furMap = function (data, size) {
    if (data.furT) return data.furT; const r = TT.R, H = data.H, L = H.meta.look || {}; size = size || 1024;
    if (!mat) { mat = new THREE.ShaderMaterial({ glslVersion: null, uniforms: { uN: { value: TT.noise3() }, uMid: { value: new THREE.Vector3() }, uHalf: { value: 1 }, uFur: { value: 1 }, uPx: { value: 1 }, uDense: { value: 5 } }, vertexShader: 'precision highp float; precision highp int;' + VS, fragmentShader: 'precision highp float; precision highp sampler3D;' + FS, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NoBlending }); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
    const u = mat.uniforms; u.uMid.value.set(...H.mid); u.uHalf.value = H.half; u.uFur.value = H.fur; u.uPx.value = 1 / size; u.uDense.value = (L.dense || 9) * .55;
    const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'pos4', 'comb4', 'uv']) g.setAttribute(k, data.geo.attributes[k]); g.setIndex(data.geo.index); g.instanceCount = 9; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m);
    const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }), old = r.getRenderTarget(), ac = r.autoClear, cc = r.getClearColor(new THREE.Color()).clone(), ca = r.getClearAlpha();
    r.setRenderTarget(t); r.autoClear = false; r.setClearColor(0x808080, 0); r.clear(true, false, false); r.render(s, cam); r.setRenderTarget(old); r.autoClear = ac; r.setClearColor(cc, ca); data.furRT = t; return data.furT = t.texture;
  };
})();
