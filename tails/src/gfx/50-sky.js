/* The sky, the clouds and the far hills. All of it stays with the camera; only its turn changes. */
(function () {
  'use strict';
  const VS = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; gl_Position.z = p.w * .99999; }`;
  const FS = `
uniform vec3 uTop, uMid2, uLow, uCloudA, uCloudB; uniform vec4 uCl, uMoon; uniform float uStars; uniform sampler3D uHair; uniform sampler2D uSkyT; varying vec3 vD;
#ifdef VEILED
uniform vec4 uPart, uAur; ` + TT.HUEGL + `
#endif
/* the clouds are painted once into a long picture: across = all the way round, up = height, finer near the ground (see paint). The race only looks them up */
float fb(vec3 p){ return texture(uHair, p).r * .50 + texture(uHair, p * 2.03 + .2).r * .26 + texture(uHair, p * 4.1 + .5).g * .14 + texture(uHair, p * 8.3).g * .07 + texture(uHair, p * 17.0 + .7).r * .03; }
vec4 clouds(vec3 d){
  float h = d.y, s = max(dot(d, uSun), 0.0); // puffy clouds on a flat ceiling: denser low down, lit from the sun's side, with a soft grey belly
  vec2 q = d.xz / (h + .20) * uCl.y; vec3 p = vec3(q * .052, .31); p.xy += (texture(uHair, p * .7 + .4).rg - .5) * .020; float n = fb(p), n2 = fb(p + vec3(uSun.xz * .011, 0.0)), n3 = fb(p + vec3(d.xz * .010, 0.0)), k = smoothstep(uCl.z, uCl.z + .085, n), thick = smoothstep(uCl.z, uCl.z + .24, n), lit = clamp(.66 + (n - n2) * 9.0 + (n - n3) * 4.0 - thick * .30, 0.0, 1.0);
  k *= smoothstep(.008, .11, h) * uCl.x; vec3 cc = mix(uCloudB, uCloudA, lit); cc += uSunC * pow(s, 7.0) * .30 * (1.0 - thick * .6); cc = mix(cc, uLow, smoothstep(.22, .02, h) * .55); return vec4(cc, k);
}
#ifdef SPACE
/* a sky without air (sky.space): the milky way and countless small stars, painted into the same picture instead of clouds */
uniform vec4 uSpace;
vec3 h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec3 dots(vec3 d, float k, float r, float many){ vec3 p = d * k, i = floor(p), a = h3(i + 11.0), b = h3(i + 57.0); float s = smoothstep(r, 0.0, length(fract(p) - .5 - (a - .5) * .6)) * step(1.0 - many, b.x); return mix(vec3(.62, .78, 1.25), vec3(1.25, .94, .66), b.y * b.y) * s * s * (.25 + b.z * b.z); }
vec3 space(vec3 d){ float b = dot(d, normalize(uSpace.xyz)), n = fb(d * .085 + .13), m = fb(d * .19 + .31), k = exp(-b * b * 30.0), c = exp(-b * b * 130.0), v = smoothstep(.44, .60, m + (fb(d * .50) - .5) * .6) * exp(-pow(b + (n - .5) * .22, 2.0) * 190.0); vec3 g = (vec3(.050, .060, .125) * k * (.25 + 1.5 * n) + vec3(.150, .115, .130) * c * (.1 + 1.6 * m)) * (1.0 - .85 * v) + vec3(.004, .003, .012) * smoothstep(.48, .70, n); return (g + dots(d, 46.0, .13, .55) * .55 + dots(d, 83.0, .19, .30 + .7 * k) * (.13 + .32 * k * (1.0 - v))) * uSpace.w; }
#endif
void main(){
#ifdef PAINT
#ifdef SPACE
  { float v = vD.y, ph = .30 * v / (1.30 - v), a = (vD.x - .5) * 6.2831853, r = sqrt(max(1.0 - ph * ph, 0.0)); vec3 d = vec3(cos(a) * r, ph, sin(a) * r); gl_FragColor = vec4(sqrt(clamp(space(d), 0.0, 1.0)) + (h3(vec3(gl_FragCoord.xy, 7.0)) - .5) / 255.0, 1.0); return; }
#endif
  float v = vD.y, ph = .30 * v / (1.30 - v), a = (vD.x - .5) * 6.2831853, r = sqrt(max(1.0 - ph * ph, 0.0)); vec4 t = clouds(vec3(cos(a) * r, ph, sin(a) * r)); gl_FragColor = vec4(sqrt(clamp(t.rgb * .5, 0.0, 1.0)), t.a); return;
#endif
  vec3 d = normalize(vD); float h = d.y, s = max(dot(d, uSun), 0.0); vec3 c = mix(uLow, uMid2, smoothstep(-.02, .22, h)); c = mix(c, uTop, smoothstep(.12, .75, h)); c += uFogS * (pow(s, 6.0) * .16 + pow(s, 40.0) * .30 + pow(s, 900.0) * 5.0);
  if (uStars > 0.0 && h > .02) { vec2 q = d.xz / (h + .42) * 24.0, ic = floor(q), fc = fract(q) - .5; float r1 = fract(sin(dot(ic, vec2(127.1, 311.7))) * 43758.5453), r2 = fract(r1 * 57.31), r3 = fract(r1 * 131.7); float st = smoothstep(.10 + .05 * r2, .0, length(fc - (vec2(r2, r3) - .5) * .7)) * step(.72, r1); c += vec3(.86, .93, 1.12) * st * st * (.55 + .45 * sin(uTime * (.8 + 2.5 * r2) + r3 * 90.0)) * uStars * smoothstep(.03, .30, h) * (.4 + r3); }
  if (uMoon.w > 0.0) { float a = acos(clamp(dot(d, normalize(uMoon.xyz)), -1.0, 1.0)), m = smoothstep(uMoon.w, uMoon.w * .93, a); c += vec3(.50, .56, .72) * (exp(-a * 7.0) * .30 + exp(-a * 24.0) * .35); c = mix(c, vec3(1.85, 1.72, 1.36) * (.74 + .5 * texture(uHair, d * 1.9 + .3).r), m); }
  if (uCl.x > 0.0 && h > .008) { vec4 t = texture2D(uSkyT, vec2(atan(d.z, d.x) * .15915494 + .5, h / (h + .30) * 1.30)); c = mix(c, t.rgb * t.rgb * 2.0, t.a); }
#ifdef SPACE
  if (h > 0.0) { vec3 t = texture2D(uSkyT, vec2(atan(d.z, d.x) * .15915494 + .5, h / (h + .30) * 1.30)).rgb; t *= t;
  #ifdef VEILED
    t = G(t);
  #endif
    c += t * smoothstep(.0, .10, h); }
#endif
#ifdef VEILED
  /* a second sky that opens over the first one from a place outwards (80-starnight.js): uPart = that place, how far it has come */
  float q = acos(clamp(dot(d, uPart.xyz), -1.0, 1.0)), e = q - uPart.w; c += G(vec3(.55, .34, 1.05)) * exp(-pow(e * 5.0 + .9, 2.0)) * step(uPart.w, 3.6);
  if (uAur.z > .01 && h > -.02) { /* northern lights: three curtains, bright at the hem, with rays that fade upwards (uAur: the way one looks, strength) */
    float x = atan(d.x * uAur.y - d.z * uAur.x, d.x * uAur.x + d.z * uAur.y), y = asin(clamp(h, -1.0, 1.0)), T = uTime;
    for (int i = 0; i < 3; i++) { float f = float(i), u = x * (1.0 + f * .22) + f * 2.3, n = texture(uHair, vec3(u * .19 + T * .0060, f * .37, T * .0052)).r - .5, v = (y - (.13 + f * .115 + .055 * sin(u * 2.1 + T * .11 + f) + n * .30)) / (.34 + .10 * f), r = texture(uHair, vec3(u * 1.15 + n * 1.4 + T * .010, f * .21 + .6, T * .014)).r, r2 = texture(uHair, vec3(u * 3.6 + n * 3.0, f * .4, T * .020)).r;
      c += mix(vec3(.10, 1.0, .46), mix(vec3(.10, .58, .95), vec3(.60, .24, 1.0), smoothstep(.35, .95, v)), smoothstep(.06, .50, v)) * smoothstep(-.045, .035, v) * exp(-max(v, 0.0) * 3.3) * (.18 + 1.25 * smoothstep(.34, .70, r)) * (.55 + .9 * r2) * smoothstep(1.0, .5, abs(x) * .42) * (.62 - .13 * f) * uAur.z; }
  }
  gl_FragColor = vec4(tTone(c * uExpo), smoothstep(.0, -.42, e)); return;
#endif
  gl_FragColor = vec4(tTone(c * uExpo), 1.0);
}`;
  /* far hills: soft rings, one behind the other */
  const HV = `attribute vec3 hc; varying vec3 vC; varying float vK; attribute float hk; void main(){ vC = hc; vK = hk; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * .9999; }`;
  const HF = `uniform float uDusk; uniform vec3 uDuskM, uDuskA; varying vec3 vC; varying float vK; void main(){ gl_FragColor = vec4(tTone(mix(vC, vC * uDuskM + uDuskA, uDusk) * uExpo), 1.0); }`;
  /* a planet far away (sky.earth: { at: [x, y, z], size: half size as an angle, sun: where its light comes from, turn }): blue seas, land, ice, turning clouds, a thin shell of air. Painted once into a small picture; the race draws one square */
  const EB = `uniform vec4 uPl; varying vec2 vU; const float EDGE = 1.30; void ax(out vec3 n, out vec3 x, out vec3 y){ n = normalize(uPl.xyz); x = normalize(cross(vec3(0.0, 1.0, 0.0), n)); y = cross(n, x); }`;
  const EV = EB + `void main(){ vec3 n, x, y; ax(n, x, y); vU = position.xy; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(n + (x * vU.x + y * vU.y) * tan(uPl.w) * EDGE, 1.0); gl_Position = p; gl_Position.z = p.w * .99995; }`;
  const EF = `uniform sampler2D uPic; varying vec2 vU; void main(){ gl_FragColor = texture2D(uPic, vU * .5 + .5); }`;
  const EP = EB + `uniform sampler3D uHair; uniform vec4 uPS;
float fb(vec3 p){ return texture(uHair, p).r * .50 + texture(uHair, p * 2.03 + .2).r * .26 + texture(uHair, p * 4.1 + .5).g * .14 + texture(uHair, p * 8.3).g * .07 + texture(uHair, p * 17.0 + .7).r * .03; }
void main(){
  vec3 n, x, y; ax(n, x, y); vec2 p = vU * EDGE; float r = length(p), z = sqrt(max(1.0 - r * r, 0.0)); vec3 N = normalize(x * p.x + y * p.y - n * z), L = normalize(uPS.xyz); float a = uPS.w, mu = dot(N, L), day = smoothstep(-.10, .42, mu);
  vec3 q = vec3(N.x * .92 + N.y * .39, N.y * .92 - N.x * .39, N.z); q.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xz; float lat = abs(q.y);
  vec3 w = q * .052 + .41 + (vec3(texture(uHair, q * .060 + .2).r, texture(uHair, q * .054 + .6).r, texture(uHair, q * .057 + .9).g) - .5) * .030; float l = fb(w) - .03 * lat, land = smoothstep(.520, .532, l), dry = smoothstep(.36, .60, fb(q * .09 + .7)) * smoothstep(.72, .20, lat), hi = smoothstep(.53, .64, l);
  vec3 c = mix(vec3(.006, .040, .155), vec3(.020, .190, .290), smoothstep(.455, .525, l)); c = mix(c, mix(mix(vec3(.055, .135, .040), vec3(.310, .215, .100), dry), vec3(.34, .29, .22), hi * .5), land); c = mix(c, vec3(.80, .86, .92), smoothstep(.80, .87, lat + (fb(q * .16) - .5) * .22));
  vec3 s = q * vec3(.070, .105, .070) + .15; s += (vec3(texture(uHair, s * .9).r, texture(uHair, s * .9 + .37).g, texture(uHair, s * .9 + .71).r) - .5) * .052; s += (vec3(texture(uHair, s * 2.6 + .1).g, .5, texture(uHair, s * 2.6 + .5).r) - .5) * .016; float f = fb(s), cl = smoothstep(.485, .640, f + .05 * sin(q.y * 9.0)), sd = smoothstep(.485, .640, fb(s + (L - N * mu) * .0028) + .05 * sin(q.y * 9.0));
  c *= 1.0 - .45 * sd * (1.0 - cl); c = mix(c, vec3(.92, .94, .97), cl * .94); float glint = pow(max(dot(N, normalize(L - n)), 0.0), 26.0) * (1.0 - land) * (1.0 - cl); vec3 air = vec3(.20, .46, 1.05), o = c * (day * vec3(1.62, 1.54, 1.44) + vec3(.012, .020, .045)) + vec3(1.0, .82, .55) * glint * .55 * day; o = mix(o, air * (.08 + 1.05 * day), pow(1.0 - z, 2.6) * .80); o += air * pow(1.0 - z, 7.0) * day * .7;
  float px = fwidth(r), k = 1.0 - smoothstep(1.0 - px, 1.0 + px, r), rim = smoothstep(-.45, .55, dot(normalize(x * p.x + y * p.y), L)); vec3 g = air * (exp(-(r - 1.0) * 30.0) * .55 + exp(-(r - 1.0) * 9.0) * .16) * rim * smoothstep(EDGE, 1.08, r); gl_FragColor = vec4(mix(tTone(g * uExpo), tTone(o * uExpo), k), k);
}`;
  class Sky {
    /* W.sky: { top, mid, low, cloudA, cloudB, cl: [amount, size, cover, speed], stars: 0..1, moon: [x, y, z, half size as an angle], hills: [{ h, y, rough, near, c1, c2, teeth }] } colours in linear light */
    constructor(W, o) {
      o = o || {}; const K = W.sky, V3 = a => ({ value: new THREE.Vector3(...a) }), g = new THREE.SphereGeometry(1, 32, 20); this.group = new THREE.Group(); this.u = { uTop: V3(K.top), uMid2: V3(K.mid), uLow: V3(K.low), uCloudA: V3(K.cloudA || [1.3, 1.25, 1.15]), uCloudB: V3(K.cloudB || [.62, .70, .82]), uCl: { value: new THREE.Vector4(...(K.cl || [.9, 1.0, .52, .004])) }, uHair: { value: TT.noise3() }, uMoon: { value: new THREE.Vector4(...(K.moon || [0, 1, 0, 0])) }, uStars: { value: K.stars || 0 }, uSkyT: { value: null } }; if (o.uniforms) Object.assign(this.u, o.uniforms);
      if (K.space) { this.space = { SPACE: 1 }; this.u.uSpace = { value: new THREE.Vector4(...K.space) }; }
      const dome = this.dome = new THREE.Mesh(g, TT.mat({ uniforms: this.u, defines: Object.assign({}, this.space, o.defines), vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = 20; this.group.add(dome);
      if (K.earth) { const E = K.earth, q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.eu = { uPl: { value: new THREE.Vector4(...E.at, E.size) }, uPS: { value: new THREE.Vector4(...(E.sun || W.light.sun), E.turn || 0) }, uHair: this.u.uHair, uPic: { value: null } }; const m = this.earth = new THREE.Mesh(q, TT.mat({ uniforms: this.eu, vertexShader: EV, fragmentShader: EF, side: THREE.DoubleSide, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = 20.5; m.visible = false; this.group.add(m); }
      (K.hills || []).forEach((h, j) => { const n = 180, P = [], C = [], I = [], H = [], r = 80 - j * 0; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, u = Math.cos(a) * (h.freq || 2.2) + j * 7.7, v = Math.sin(a) * (h.freq || 2.2) + j * 3.1; let y = TT.fbm(u * 1.6 + 20, v * 1.6 + 20, 4); y = h.y + h.h * Math.pow(Math.max(0, (y - .25) / .5), h.pow || 1.2); if (h.teeth) y += h.teeth * (TT.noise(a * 90, j) * .5 + TT.noise(a * 210, j + 5) * .5) * (.4 + .6 * TT.noise(a * 9, j + 2)); const x = Math.sin(a), z = Math.cos(a); P.push(x * r, -14, z * r, x * r, y * r, z * r); const s = Math.max(0, x * TT.U.uSun.value.x + z * TT.U.uSun.value.z); const m = (c, k) => c.map((q, i2) => q * k + (h.glow || [.10, .07, .03])[i2] * s); C.push(...m(h.c1, 1), ...m(h.c2, 1)); H.push(0, 1); if (i < n) { const b = i * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); hg.setAttribute('hc', new THREE.BufferAttribute(new Float32Array(C), 3)); hg.setAttribute('hk', new THREE.BufferAttribute(new Float32Array(H), 1)); hg.setIndex(I); const m = new THREE.Mesh(hg, TT.mat({ vertexShader: HV, fragmentShader: HF, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 21 + j; this.group.add(m); });
    }
    /* paints the clouds, once for every world */
    paint(r, wide) {
      if (this.earth && !this.et) { const t = this.et = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), m = new THREE.Mesh(this.earth.geometry, TT.mat({ uniforms: this.eu, vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; gl_Position = vec4(vU, 0.0, 1.0); }', fragmentShader: EP, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending })), s = new THREE.Scene(), old = r.getRenderTarget(); m.frustumCulled = false; s.add(m); r.setRenderTarget(t); r.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(old); m.material.dispose(); this.eu.uPic.value = t.texture; this.earth.visible = true; }
      if (this.rt || !(this.u.uCl.value.x > 0 || this.space)) return; const W = wide || 3072, H = Math.round(W * .2083), t = this.rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping }), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 2, 0, 0, 0, 2, 0]), 3));
      const m = new THREE.Mesh(g, TT.mat({ uniforms: this.u, defines: Object.assign({ PAINT: 1 }, this.space), vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = vec4(position.xy * 2.0 - 1.0, 0.0, 1.0); }', fragmentShader: FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending })), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); m.frustumCulled = false; s.add(m); this.u.uSkyT.value = null; const old = r.getRenderTarget(); r.setRenderTarget(t); r.render(s, c); r.setRenderTarget(old); this.u.uSkyT.value = t.texture; g.dispose(); m.material.dispose();
    }
    dispose() { if (this.rt) this.rt.dispose(); if (this.et) this.et.dispose(); this.group.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }
  }
  TT.Sky = Sky;
})();
