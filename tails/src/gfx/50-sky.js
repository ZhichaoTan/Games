/* The sky, the clouds and the far hills. All of it stays with the camera; only its turn changes. */
(function () {
  'use strict';
  const VS = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; gl_Position.z = p.w * .99999; }`;
  const FS = `
uniform vec3 uTop, uMid2, uLow, uCloudA, uCloudB; uniform vec4 uCl, uMoon; uniform float uStars; uniform sampler3D uHair; uniform sampler2D uSkyT; varying vec3 vD;
/* the clouds are painted once into a long picture: across = all the way round, up = height, finer near the ground (see paint). The race only looks them up */
float fb(vec3 p){ return texture(uHair, p).r * .50 + texture(uHair, p * 2.03 + .2).r * .26 + texture(uHair, p * 4.1 + .5).g * .14 + texture(uHair, p * 8.3).g * .07 + texture(uHair, p * 17.0 + .7).r * .03; }
vec4 clouds(vec3 d){
  float h = d.y, s = max(dot(d, uSun), 0.0); // puffy clouds on a flat ceiling: denser low down, lit from the sun's side, with a soft grey belly
  vec2 q = d.xz / (h + .20) * uCl.y; vec3 p = vec3(q * .052, .31); p.xy += (texture(uHair, p * .7 + .4).rg - .5) * .020; float n = fb(p), n2 = fb(p + vec3(uSun.xz * .011, 0.0)), n3 = fb(p + vec3(d.xz * .010, 0.0)), k = smoothstep(uCl.z, uCl.z + .085, n), thick = smoothstep(uCl.z, uCl.z + .24, n), lit = clamp(.66 + (n - n2) * 9.0 + (n - n3) * 4.0 - thick * .30, 0.0, 1.0);
  k *= smoothstep(.008, .11, h) * uCl.x; vec3 cc = mix(uCloudB, uCloudA, lit); cc += uSunC * pow(s, 7.0) * .30 * (1.0 - thick * .6); cc = mix(cc, uLow, smoothstep(.22, .02, h) * .55); return vec4(cc, k);
}
void main(){
#ifdef PAINT
  float v = vD.y, ph = .30 * v / (1.30 - v), a = (vD.x - .5) * 6.2831853, r = sqrt(max(1.0 - ph * ph, 0.0)); vec4 t = clouds(vec3(cos(a) * r, ph, sin(a) * r)); gl_FragColor = vec4(sqrt(clamp(t.rgb * .5, 0.0, 1.0)), t.a); return;
#endif
  vec3 d = normalize(vD); float h = d.y, s = max(dot(d, uSun), 0.0); vec3 c = mix(uLow, uMid2, smoothstep(-.02, .22, h)); c = mix(c, uTop, smoothstep(.12, .75, h)); c += uFogS * (pow(s, 6.0) * .16 + pow(s, 40.0) * .30 + pow(s, 900.0) * 5.0);
  if (uStars > 0.0 && h > .02) { vec2 q = d.xz / (h + .42) * 24.0, ic = floor(q), fc = fract(q) - .5; float r1 = fract(sin(dot(ic, vec2(127.1, 311.7))) * 43758.5453), r2 = fract(r1 * 57.31), r3 = fract(r1 * 131.7); float st = smoothstep(.10 + .05 * r2, .0, length(fc - (vec2(r2, r3) - .5) * .7)) * step(.72, r1); c += vec3(.86, .93, 1.12) * st * st * (.55 + .45 * sin(uTime * (.8 + 2.5 * r2) + r3 * 90.0)) * uStars * smoothstep(.03, .30, h) * (.4 + r3); }
  if (uMoon.w > 0.0) { float a = acos(clamp(dot(d, normalize(uMoon.xyz)), -1.0, 1.0)), m = smoothstep(uMoon.w, uMoon.w * .93, a); c += vec3(.50, .56, .72) * (exp(-a * 7.0) * .30 + exp(-a * 24.0) * .35); c = mix(c, vec3(1.85, 1.72, 1.36) * (.74 + .5 * texture(uHair, d * 1.9 + .3).r), m); }
  if (uCl.x > 0.0 && h > .008) { vec4 t = texture2D(uSkyT, vec2(atan(d.z, d.x) * .15915494 + .5, h / (h + .30) * 1.30)); c = mix(c, t.rgb * t.rgb * 2.0, t.a); }
  gl_FragColor = vec4(tTone(c * uExpo), 1.0);
}`;
  /* far hills: soft rings, one behind the other */
  const HV = `attribute vec3 hc; varying vec3 vC; varying float vK; attribute float hk; void main(){ vC = hc; vK = hk; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * .9999; }`;
  const HF = `varying vec3 vC; varying float vK; void main(){ gl_FragColor = vec4(tTone(vC * uExpo), 1.0); }`;
  class Sky {
    /* W.sky: { top, mid, low, cloudA, cloudB, cl: [amount, size, cover, speed], stars: 0..1, moon: [x, y, z, half size as an angle], hills: [{ h, y, rough, near, c1, c2, teeth }] } colours in linear light */
    constructor(W) {
      const K = W.sky, V3 = a => ({ value: new THREE.Vector3(...a) }), g = new THREE.SphereGeometry(1, 32, 20); this.group = new THREE.Group(); this.u = { uTop: V3(K.top), uMid2: V3(K.mid), uLow: V3(K.low), uCloudA: V3(K.cloudA || [1.3, 1.25, 1.15]), uCloudB: V3(K.cloudB || [.62, .70, .82]), uCl: { value: new THREE.Vector4(...(K.cl || [.9, 1.0, .52, .004])) }, uHair: { value: TT.noise3() }, uMoon: { value: new THREE.Vector4(...(K.moon || [0, 1, 0, 0])) }, uStars: { value: K.stars || 0 }, uSkyT: { value: null } };
      const dome = this.dome = new THREE.Mesh(g, TT.mat({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = 20; this.group.add(dome);
      (K.hills || []).forEach((h, j) => { const n = 180, P = [], C = [], I = [], H = [], r = 80 - j * 0; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, u = Math.cos(a) * (h.freq || 2.2) + j * 7.7, v = Math.sin(a) * (h.freq || 2.2) + j * 3.1; let y = TT.fbm(u * 1.6 + 20, v * 1.6 + 20, 4); y = h.y + h.h * Math.pow(Math.max(0, (y - .25) / .5), h.pow || 1.2); if (h.teeth) y += h.teeth * (TT.noise(a * 90, j) * .5 + TT.noise(a * 210, j + 5) * .5) * (.4 + .6 * TT.noise(a * 9, j + 2)); const x = Math.sin(a), z = Math.cos(a); P.push(x * r, -14, z * r, x * r, y * r, z * r); const s = Math.max(0, x * TT.U.uSun.value.x + z * TT.U.uSun.value.z); const m = (c, k) => c.map((q, i2) => q * k + (h.glow || [.10, .07, .03])[i2] * s); C.push(...m(h.c1, 1), ...m(h.c2, 1)); H.push(0, 1); if (i < n) { const b = i * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); hg.setAttribute('hc', new THREE.BufferAttribute(new Float32Array(C), 3)); hg.setAttribute('hk', new THREE.BufferAttribute(new Float32Array(H), 1)); hg.setIndex(I); const m = new THREE.Mesh(hg, TT.mat({ vertexShader: HV, fragmentShader: HF, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 21 + j; this.group.add(m); });
    }
    /* paints the clouds, once for every world */
    paint(r) {
      if (this.rt || !(this.u.uCl.value.x > 0)) return; const W = 3072, H = 640, t = this.rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping }), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 2, 0, 0, 0, 2, 0]), 3));
      const m = new THREE.Mesh(g, TT.mat({ uniforms: this.u, defines: { PAINT: 1 }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = vec4(position.xy * 2.0 - 1.0, 0.0, 1.0); }', fragmentShader: FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending })), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); m.frustumCulled = false; s.add(m); this.u.uSkyT.value = null; const old = r.getRenderTarget(); r.setRenderTarget(t); r.render(s, c); r.setRenderTarget(old); this.u.uSkyT.value = t.texture; g.dispose(); m.material.dispose();
    }
    dispose() { if (this.rt) this.rt.dispose(); this.group.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }
  }
  TT.Sky = Sky;
})();
