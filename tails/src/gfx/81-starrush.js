/* What the Galaxy coat (星河) does in a race besides the animal itself. Two kinds of things:
   - on the own screen of whoever wears it: light that runs along the edges of the screen while it speeds up, the sky over the road that opens to the stars at a dash, and the animal's constellation in that sky at a skill or a good trick (class Rush);
   - in the world, for everybody to see: a star chart that flashes on the ground, rings of stars to run through, a shooting star for every one it passes (class Moments).
   Only looks: nothing here is read by the rules. The middle of the picture and the road ahead stay free; the edges are no wider than the band in Rush.step.
   All colours are those of 星河 itself, G (core/77-hues.js) turns them into the colour that is worn. */
(function () {
  'use strict';
  const { clamp, lerp, sstep, damp } = TT, PI = Math.PI, T2 = PI * 2, sin = Math.sin, cos = Math.cos, R = Math.random, rr = TT.rr, F32 = Float32Array, P = TT.View.prototype, A = TT.Actor.prototype, v = x => ({ value: x });
  const GLOW = { depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, at = (g, k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new F32(a), n)), calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* pale colours (银月 most of all) shine brighter than deep ones with the same light: they get less of it, or the picture turns white */
  const PALE = TT.HUEGL + `float br(){ return clamp(1.50 - 1.05 * dot(G(vec3(.35, .40, 1.25)), vec3(.21, .72, .07)), .50, 1.0); }
`;
  const mesh = (g, m, ord, sky) => { const x = new THREE.Mesh(g, TT.mat(Object.assign({ transparent: !sky }, GLOW, m))); x.frustumCulled = false; x.renderOrder = ord; x.visible = false; return x; };
  /* lights in the original colours: violet, blue, pink, gold, pearl */
  const LIGHTS = [[1.5, .8, 2.2], [.75, 1.3, 2.2], [1.9, .85, 1.5], [1.9, 1.5, .8], [1.5, 1.5, 1.9]], pick = a => a[Math.floor(R() * a.length)];

  /* ---- the light along the edges of the screen. Everything is measured in points from the edge inwards; only a frame is drawn, the middle costs nothing ---- */
  const EV = `attribute vec3 q; uniform vec2 uRes; uniform float uIn; varying vec2 vP; void main(){ vP = q.xy * (uRes * .5 - q.z * min(uIn, min(uRes.x, uRes.y) * .5 - 1.0)); gl_Position = vec4(vP / (uRes * .5), 0.0, 1.0); }`;
  const EF = PALE + `uniform vec2 uRes; uniform vec4 uRim; uniform float uK, uFlow, uIn, uLv; uniform sampler3D uHair; uniform sampler2D uStarT; varying vec2 vP;
void main(){
  float B = uRim.x, Bu = B * uLv; vec2 q = abs(vP) - uRes * .5 + uRim.y; float d = uRim.y - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0), u = max(d, 0.0) / Bu, out1 = smoothstep(0.0, -7.0, d), fade = smoothstep(uIn / Bu, uIn / Bu * .46, u);
  /* it runs up from the animal on both sides and meets at the top */
  vec2 o = vP + vec2(0.0, uRes.y * .30); float s = acos(clamp(-o.y / max(length(o), 1.0), -1.0, 1.0)) / 3.14159, go = uRim.z * 1.25, on = smoothstep(s - .02, s + .14, go), head = exp(-pow((s - go) * 8.0, 2.0)) * smoothstep(1.0, .75, uRim.z), hot = 1.0 + .7 * uRim.w + 1.5 * head;
  /* everything streams outwards from the point the road runs to: thin threads of light, longer and shorter ones, in colours that wander along the edge */
  vec2 c = vP - vec2(0.0, uRes.y * .14); float r = max(length(c), 1.0), z = r / B, an = atan(c.x, c.y); vec2 w = c / r;
  float a = texture(uHair, vec3(w * .78, z * .0036 - uFlow * .050)).r, b = texture(uHair, vec3(w * .33 + .4, z * .0048 - uFlow * .034)).g, l = texture(uHair, vec3(w * .11 + .7, z * .0060 - uFlow * .022)).r, thr = smoothstep(.50, .74, a) * .75 + smoothstep(.46, .76, b) * .8, len = mix(.28, .96, smoothstep(.34, .66, l)) * (.88 + .55 * uRim.w + .9 * head);
  float h1 = .5 + .5 * sin(an * 2.0 + uFlow * .55 + b * 2.0), h2 = .5 + .5 * sin(an * 3.0 - uFlow * .40 + l * 4.0); vec3 col = mix(vec3(.38, .12, 1.15), vec3(.05, .50, 1.20), h1); col = mix(col, vec3(1.05, .20, .78), h2 * h2 * .72);
  float veil = exp(-u * 2.1 / len), ray = thr * exp(-u * 1.15 / len) * smoothstep(.0, .22, u + .05), run = pow(.5 + .5 * sin(s * 9.0 - uFlow * 3.2 + sign(vP.x) * .9), 2.0), line = exp(-pow((d - 2.0) * .85, 2.0)) * (.12 + 1.05 * run + .8 * head) * uLv, halo = exp(-max(d - 2.0, 0.0) * .20) * (.30 + .90 * run) * uLv;
  vec4 st = textureLod(uStarT, vec2(an * .95493, z * .034 - uFlow * .22), 0.0), s2 = textureLod(uStarT, vec2(an * 1.59155 + .37, z * .050 - uFlow * .36), 0.0); float star = (st.r * 1.6 + s2.g * s2.g * .9) * exp(-u * .55) * smoothstep(.05, .40, u);
  float K = uK * on * fade * (1.0 - out1); vec3 e = tTone((G(col) * (veil * .36 + ray * .64) * mix(1.0, br(), .7) + G(mix(col, vec3(.95, 1.0, 1.45), .62)) * (line * 1.25 + halo * .24) * mix(1.0, br(), .5)) * hot) * K, f = tTone(G(vec3(1.0, 1.0, 1.25)) * star * 1.1) * K;
  float dark = exp(-u * .90) * (.34 + .44 * uLv) * uK * on * fade; gl_FragColor = vec4(e + f, clamp(max(dark, max(e.r, max(e.g, e.b)) * .96), 0.0, 1.0));
}`;
  const frame = () => { const Q = [], I = []; for (const z of [0, 1]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) Q.push(x, y, z); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(i, j, i + 4, j, j + 4, i + 4); } const g = new THREE.BufferGeometry(); at(g, 'position', Q, 3); at(g, 'q', Q, 3); g.setIndex(I); return g; };

  /* ---- the sky over the road opens to the night of the coat, from the point the road runs to outwards. In a dash its stars become lines that fly past. Behind the hills and the trees, never below the horizon ---- */
  const HV = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * .99997; }`;
  const HF = TT.HUEGL + `uniform vec3 uF, uTop, uMid, uLow; uniform vec4 uSk; /* strength, how far it has opened, how round the stars are, how far they have flown */ uniform sampler3D uHair; uniform sampler2D uStarT; varying vec3 vD;
const mat3 TN = mat3(.0, .80, .60, -.80, .36, -.48, -.60, -.48, .64);
/* k = how fine the clouds are: in a dash the rays cover them, and half the work is saved */
float f3(vec3 p, float k){ if (k > 0.0) p += (texture(uHair, p * .6 + .5).rgr - .5) * .030 * k; float a = texture(uHair, p).r * .46; p = TN * p * 2.13 + .31; a += texture(uHair, p).r * .28; if (k <= 0.0) return a + .13; p = TN * p * 2.07 + .67; a += mix(.5, texture(uHair, p).g, k) * .16; p = TN * p * 2.2 + .11; return a + mix(.5, texture(uHair, p).r, k) * .10; }
void main(){
  vec3 d = normalize(vD); float h = d.y; if (h < .004) discard; float x = d.x * uF.z - d.z * uF.x, z = dot(d, uF), rho = acos(clamp(z, -1.0, 1.0)), an = atan(x, h), lr = log(rho + .03), fast = 1.0 - uSk.z; vec2 w = vec2(x, h) / max(length(vec2(x, h)), .001);
  float e = rho - uSk.y * 1.9, on = smoothstep(.06, -.20, e), front = exp(-pow(e * 8.0 + .4, 2.0)) * smoothstep(1.0, .6, uSk.y);
  vec3 c = mix(uLow, uMid, smoothstep(.0, .20, h)); c = mix(c, uTop, smoothstep(.10, .45, h)) * .80;
  /* a river of stars across it; in a dash its light is drawn out into rays */
  float b = dot(d, normalize(vec3(uF.z * .80, .60, -uF.x * .80) - uF * .22)), n = f3(d * .17 + .2, smoothstep(.40, .70, uSk.z)), k = exp(-b * b * 30.0), ray = texture(uHair, vec3(w * .50, lr * .050 - uSk.w * .110)).r, wide = texture(uHair, vec3(w * .15 + .4, lr * .060 - uSk.w * .070)).r, g = mix(smoothstep(.36, .66, n), smoothstep(.40, .72, ray) * .62 + smoothstep(.36, .70, wide) * .62, fast * .85), t1 = .5 + .5 * sin(an * 2.0 + 1.0 + n * 3.0);
  c += G(mix(vec3(.26, .24, .86), vec3(.78, .26, .66), t1 * t1)) * (k * .75 + fast * .30) * (.08 + 1.05 * g) * .50;
  float far = smoothstep(.03, .30, rho); vec4 s = textureLod(uStarT, vec2(an * .95493, lr * uSk.z - uSk.w), 0.0), s2 = textureLod(uStarT, vec2(an * 2.22817 + .31, lr * uSk.z * 1.7 - uSk.w * 1.7), 0.0); float st = (s.r * 1.6 + s2.g * s2.g * 1.2) * far; c += G(vec3(1.0, 1.0, 1.3)) * st * (1.15 - .35 * uSk.z); c += G(vec3(.60, .36, 1.30)) * front * 1.3;
  float a = uSk.x * on * smoothstep(.004, .10, h); gl_FragColor = vec4(tTone(c) * a, a * .96); }`;

  /* ---- the star chart that flashes on the ground: it opens, turns and fades within a second ---- */
  const SV = `varying vec2 vQ; void main(){ vQ = position.xz; vec4 v = tView((modelMatrix * vec4(position, 1.0)).xyz); gl_Position = projectionMatrix * v; v.z += .07 + .6 * dot(vQ, vQ); vec4 n = projectionMatrix * v; gl_Position.z = n.z / n.w * gl_Position.w; }`;
  const SF = PALE + `uniform sampler2D uChart; uniform vec2 uT; varying vec2 vQ;
void main(){ float r = length(vQ), t = uT.x, g = 1.0 - pow(1.0 - t, 2.8), R = .26 + .74 * g; if (r > 1.0) discard; float a = (1.0 - t) * 1.5 + uT.y, c1 = cos(a), s1 = sin(a); vec2 q = mat2(c1, s1, -s1, c1) * vQ / R; float l = length(q), c = texture2D(uChart, q * .5 + .5).r * step(l, .985), fr = exp(-pow((l - .965) * 22.0, 2.0)), gl = exp(-pow((l - .90) * 5.5, 2.0));
  vec3 col = mix(vec3(1.0, .42, 1.35), vec3(.22, .66, 1.60), smoothstep(.15, .95, l)); float life = pow(1.0 - t, 1.2) * min(1.0, t * 14.0 + .3) * smoothstep(1.0, .97, r), pool = smoothstep(1.0, .55, l); vec3 e = G(col) * (c * 1.05 + gl * .42 + pool * .05) + G(vec3(1.1, 1.15, 1.55)) * (fr * 1.1 + c * c * .5); gl_FragColor = vec4(tTone(e * br()) * life, clamp(pool * .55 + gl * .60 + fr * .8 + c * .4, 0.0, .92) * life); }`;
  let flatG = null;

  /* ---- rings of stars that stand over the road ahead at the start of a dash; the animal runs through them and they burst open ---- */
  const RV = `varying vec2 vQ; void main(){ vQ = position.xy * 1.25; gl_Position = projectionMatrix * tView((modelMatrix * vec4(position, 1.0)).xyz); }`;
  const RF = PALE + `uniform sampler2D uStarT; uniform vec3 uT; varying vec2 vQ;
void main(){ float r = length(vQ), t = uT.x, p = uT.y, d = r - .92; if (r > 1.25) discard; float an = atan(vQ.x, vQ.y), line = exp(-pow(d * 62.0, 2.0)), two = exp(-pow((r - .845) * 90.0, 2.0)) * .45, halo = exp(-abs(d) * 20.0) * smoothstep(-1.02, -.90, vQ.y), sweep = .55 + .45 * sin(an * 2.0 + t * 9.0 + uT.z); vec4 st = textureLod(uStarT, vec2(an * .95493 + t * .25 + uT.z * .2, d * .42 + .5 + uT.z * .1), 0.0); float star = (st.r * 1.5 + st.g * st.g * .7) * exp(-abs(d) * 7.0);
  float a = min(1.0, t * 9.0) * (1.0 - p) * (1.0 - p) * smoothstep(1.25, 1.1, r); vec3 e = G(mix(vec3(.16, .50, 1.30), vec3(.95, .22, .90), sweep)) * (halo * .46 * br() + two) * br() + G(mix(vec3(.45, .80, 1.45), vec3(1.25, .70, 1.25), sweep)) * line * (.85 + p) * br() + G(vec3(1.1, 1.1, 1.4)) * star * .8; gl_FragColor = vec4(tTone(e) * a, clamp(line * .9 + halo * .60 * br() + two * .5, 0.0, .92) * a); }`;
  let hoopG = null;

  /* ---- a shooting star along the road ---- */
  const MV = `uniform vec3 uH, uE; varying vec2 vU, vH; void main(){ vec4 a = tView(uH), b = tView(uE); vec2 t = a.xy / max(-a.z, .1) - b.xy / max(-b.z, .1); float l = length(t); t = l > 1e-5 ? t / l : vec2(0.0, 1.0); float u = max(position.x, 0.0); vec4 p = mix(a, b, u); p.xy += vec2(-t.y, t.x) * position.y * .40 + t * (position.x < 0.0 ? .40 : 0.0); vU = vec2(u, position.y * .40); vH = p.xy - a.xy; gl_Position = projectionMatrix * p; }`;
  const MF = TT.HUEGL + `uniform float uA; varying vec2 vU, vH; void main(){ float w = .028 + .050 * exp(-vU.x * 7.0), y = vU.y / w, tl = (exp(-y * y) + exp(-y * y * .12) * .22) * pow(1.0 - vU.x, 1.8) * step(.0001, vU.x); vec2 q = abs(vH) / .40; float k = sqrt(q.x) + sqrt(q.y), st = smoothstep(1.0, .42, k) + exp(-dot(q, q) * 70.0) * 1.2 + exp(-dot(q, q) * 8.0) * .10 * smoothstep(1.0, .5, length(q)); vec3 e = G(mix(vec3(1.2, 1.2, 1.6), vec3(.42, .46, 1.6), smoothstep(.0, .22, vU.x))) * tl + G(vec3(1.25, 1.2, 1.55)) * st; float m = clamp(tl + st, 0.0, 1.0); gl_FragColor = vec4(tTone(e) * uA, m * .55 * uA); }`;
  let tailG = null; const tail = () => { if (tailG) return tailG; const Q = [], I = [], N = 14; for (let i = 0; i <= N; i++) { const u = i ? (i - 1) / (N - 1) : -1; Q.push(u, -1, 0, u, 1, 0); if (i < N) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } const g = tailG = new THREE.BufferGeometry(); at(g, 'position', Q, 3); g.setIndex(I); return g; };

  /* ---- what belongs to the world: one set for the whole race, for all who wear the coat ---- */
  class Moments {
    constructor(V) {
      this.V = V; const g = this.g = new THREE.Group(); V.fxg.add(g); if (!flatG) { flatG = new THREE.RingGeometry(0, 1.006, 40, 5); flatG.rotateX(-PI / 2); } const hu = v(new F32(21));
      this.S = [0, 1, 2, 3, 4].map(() => { const m = mesh(flatG, { uniforms: { uChart: v(TT.starChart()), uT: v(new THREE.Vector2(0, 0)), uHu: v(hu.value) }, vertexShader: SV, fragmentShader: SF }, 9); m.matrixAutoUpdate = false; g.add(m); return { m, t: 9, d: 1, z: 1, r: null, k: 0, s: 0, x: 0, y: 0 }; });
      this.M = [0, 1].map(() => { const m = mesh(tail(), { uniforms: { uH: v(new THREE.Vector3()), uE: v(new THREE.Vector3()), uA: v(0), uHu: v(hu.value) }, vertexShader: MV, fragmentShader: MF }, 41); g.add(m); return { m, t: 9 }; }); this.o = {}; this.a = {}; this.b = {};
      if (!hoopG) hoopG = new THREE.RingGeometry(.52, 1, 48, 1); this.H = [0, 1, 2].map(i => { const m = mesh(hoopG, { uniforms: { uStarT: v(TT.starTile()), uT: v(new THREE.Vector3(0, 0, i * 2.1)), uHu: v(hu.value) }, vertexShader: RV, fragmentShader: RF }, 36); m.matrixAutoUpdate = false; g.add(m); return { m, on: false }; });
    }
    /* r = whose, z = half its size, d = how long, k = how far it goes along with the animal (1 = all the way) */
    seal(r, A, z, d, k) { const q = this.S.reduce((a, b) => b.t / b.d > a.t / a.d ? b : a); Object.assign(q, { r, A, z, d, k: k || 0, t: 0, s: A.s, x: A.x, y: r.fl || 0 }); q.m.material.uniforms.uHu.value = A.star.hue.u.uHu.value; q.m.material.uniforms.uT.value.y = R() * 6; }
    /* from beside the animal along the edge of the road and up */
    meteor(A, side, far) { const q = this.M[0].t >= 1 ? this.M[0] : this.M[1]; Object.assign(q, { t: 0, A, s: A.s, x: A.x, side, far: far || 46 }); q.m.material.uniforms.uHu.value = A.star.hue.u.uHu.value; }
    /* three rings of stars ahead of the animal */
    hoops(r, A) { this.H.forEach((q, i) => { Object.assign(q, { on: true, A, t: -.045 * i, p: 0, s: A.s + 2.5 + i * 2.7, x: A.x, y: r.y, z: (.86 + i * .10) * (A.S || 1.14) }); q.m.material.uniforms.uHu.value = A.star.hue.u.uHu.value; }); }
    step(dt, T) {
      for (const q of this.H) { if (!q.on) { q.m.visible = false; continue; } q.t += dt; const thru = q.A.s > q.s - .2; if (thru) q.p += dt / .34; else if (q.t > 1.1) q.p += dt / .25; if (q.p >= 1) { q.on = false; q.m.visible = false; continue; } q.m.visible = q.t > 0 && q.A.vis; if (!q.m.visible) continue; if (!thru) q.x = damp(q.x, q.A.x, 9, dt); const z = q.z * (.70 + .30 * sstep(0, .16, q.t) + q.p * .75), hy = q.y + z * 1.02, c = T.pos(q.s, q.x, hy, this.o), e = T.pos(q.s, q.x + .5, hy, this.b), k = z * 1.25 / .5; q.m.matrix.set((e.x - c.x) * k, 0, 0, c.x, (e.y - c.y) * k, z * 1.25, 0, c.y, (e.z - c.z) * k, 0, 1, c.z, 0, 0, 0, 1); q.m.matrixWorldNeedsUpdate = true; const u = q.m.material.uniforms.uT.value; u.x = Math.max(0, q.t); u.y = clamp(q.p, 0, 1); }
      for (const q of this.S) { q.t += dt; const on = q.t < q.d && q.A.vis; q.m.visible = on; if (!on) continue; q.s = lerp(q.s, q.A.s, q.k); q.x = lerp(q.x, q.A.x, q.k); const p = T.pos(q.s, q.x, q.y + .03, this.o), f = T.pos(q.s + .8, q.x, q.y + .03, this.a), e = T.pos(q.s, q.x + .8, q.y + .03, this.b), z = q.z / .8; q.m.matrix.set((e.x - p.x) * z, 0, (f.x - p.x) * z, p.x, (e.y - p.y) * z, 1, (f.y - p.y) * z, p.y, (e.z - p.z) * z, 0, (f.z - p.z) * z, p.z, 0, 0, 0, 1); q.m.matrixWorldNeedsUpdate = true; q.m.material.uniforms.uT.value.x = q.t / q.d; }
      for (const q of this.M) { q.t += dt / .80; const on = q.t < 1; q.m.visible = on; if (!on) continue; const go = u => { const k = clamp(u, 0, 1); return [q.s + 1 + q.far * k * (.40 + .60 * k), q.x + q.side * (1.15 + 1.1 * k), .55 + .9 * sin(k * 2.2) + 2.6 * k * k]; }, U = q.m.material.uniforms, h = T.pos(...go(q.t), this.o); U.uH.value.set(h.x, h.y, h.z); const b = T.pos(...go(q.t - .26), this.a); U.uE.value.set(b.x, b.y, b.z); U.uA.value = Math.min(1, q.t * 9) * sstep(1, .72, q.t); if (R() < dt * 70 * this.V.q.fx) this.V.puffs.add({ x: lerp(h.x, b.x, R() * .6), y: lerp(h.y, b.y, R() * .6) + rr(-.1, .1), z: lerp(h.z, b.z, R() * .6), vy: -.5, s: [rr(.10, .22), .02], c: q.A.star.hue.light(pick(LIGHTS)), a: .95, life: rr(.35, .7), i: 2, vr: rr(-2, 2), add: 1 }); }
    }
    dispose() { if (this.g.parent) this.g.parent.remove(this.g); for (const q of this.S.concat(this.M, this.H)) q.m.material.dispose(); }
  }

  /* ---- what only the own screen shows ---- */
  class Rush {
    constructor(V, kind, hue) {
      this.V = V; this.hue = hue; this.kind = kind; const g = this.g = new THREE.Group(), uHu = hue.u.uHu, uHair = v(TT.noise3()), uStarT = v(TT.starTile()), V3 = (x, y, z) => v(new THREE.Vector3(x, y, z)); V.fxg.add(g); this.k = this.run = this.beat = this.sk = this.open = this.fly = this.sign = this.al = this.kick = 0; this.round = 1; this.was = 0; this.flow = R() * 9;
      this.eu = { uRes: v(new THREE.Vector2(390, 664)), uRim: v(new THREE.Vector4(24, 34, 0, 0)), uK: v(0), uLv: v(1), uFlow: v(0), uIn: v(80), uHair, uStarT, uHu }; this.edge = mesh(frame(), { uniforms: this.eu, vertexShader: EV, fragmentShader: EF, depthTest: false }, 89);
      this.hu = { uF: V3(0, 0, 1), uTop: V3(0, 0, 0), uMid: V3(0, 0, 0), uLow: V3(0, 0, 0), uSk: v(new THREE.Vector4(0, 0, 1, 0)), uHair, uStarT, uHu }; this.dome = mesh(new THREE.SphereGeometry(1, 28, 10, 0, T2, 0, PI * .52), { uniforms: this.hu, vertexShader: HV, fragmentShader: HF }, 20.3, 1);
      this.su = { uC: V3(0, .3, 1), uX: V3(1, 0, 0), uY: V3(0, 1, 0), uK: v(.2), uDraw: v(0), uA: v(0), uFar: v(0), uHu }; const S = TT.StarNight.SIGN; this.map = mesh(TT.starMap(kind), { uniforms: this.su, vertexShader: S.v, fragmentShader: S.f }, 20.6, 1); g.add(this.edge, this.dome, this.map); this.f = new THREE.Vector3(); this.d = new THREE.Vector3();
    }
    /* a push: k = 1 a real dash, less for a small one */
    hit(k) { this.beat = Math.max(this.beat, k); this.kick = Math.max(this.kick, k); if (this.k < .35) this.run = 0; }
    /* the constellation comes up in the sky for s seconds */
    show(s) { if (this.sign <= 0) this.draw = 0; this.sign = Math.max(this.sign, s); }
    /* r = my runner, or nothing when no race is on the screen */
    step(dt, r, race) {
      const V = this.V, live = !!r && race.t > -.3, on = live && !r.finish && !r.out, soft = calm.matches, full = on && (r.dashT > 0 || r.hot > 0 || r.rocket > 0 || race.t < 1 && r.boost > .2), half = on && (r.pad > 0 || r.boost > .06 && r.boostK >= 1.17), want = full ? 1 : half ? .74 : on && r.slip > .5 ? .20 : on && r.gear > 3 ? .13 : 0;
      if (want > .5 && this.was < .5 && this.k < .35) this.run = 0; if (want > .5 && this.was < .5 && this.beat < .5) this.beat = want * .6; this.was = want; this.k = damp(this.k, want, want > this.k ? 13 : 3.2, dt); this.run = Math.min(1, this.run + dt / .34); this.beat = Math.max(0, this.beat - dt / .5); this.kick = damp(this.kick, 0, 5.5, dt); this.flow += dt * (full ? 2.3 : half ? 1.6 : .8) * (soft ? .25 : 1);
      const e = this.edge, u = this.eu, W = V.w, H = V.h, B = clamp(Math.min(W, H) * .048, 15, 38) * (1 + .22 * this.beat); e.visible = this.k > .012; if (e.visible) { u.uRes.value.set(W, H); const lv = lerp(.34, 1, this.k); u.uLv.value = lv; u.uIn.value = B * 2.6 * lv; u.uRim.value.set(B, B * 1.5, soft ? 1 : this.run, soft ? 0 : this.beat * this.beat); u.uK.value = sstep(0, .30, this.k) * (soft ? .7 : 1); u.uFlow.value = this.flow; }
      /* the sky */
      if (this.sign > 0) this.sign -= dt; const end = live && r.finish ? 1 : 0, sky = !live || soft ? 0 : end ? 1 : full ? .92 : this.sign > 0 ? .90 : on && r.last ? .62 : 0; if (!r) { this.sk = 0; this.sign = 0; this.al = 0; this.k = 0; e.visible = false; } this.sk = damp(this.sk, sky, sky > this.sk ? 9 : 2.0, dt); this.open = sky > 0 ? Math.min(1, this.open + dt / (full ? .42 : .8)) : this.sk < .02 ? 0 : this.open; this.round = damp(this.round, full ? .17 : .85, full ? 7 : 3, dt); this.fly += dt * (full ? .95 : end ? .06 : .16);
      const D = this.dome; D.visible = this.sk > .012; if (D.visible || this.al > .01) { const m = V.cam.matrixWorld.elements, f = this.f.set(-m[8], 0, -m[10]).normalize(), a = this.hue.a, h = this.hu; h.uF.value.copy(f); h.uTop.value.set(a[48], a[49], a[50]); h.uMid.value.set(a[51], a[52], a[53]); h.uLow.value.set(a[54], a[55], a[56]).multiplyScalar(.62); h.uSk.value.set(this.sk, this.open, this.round, this.fly); }
      /* the constellation in it */
      const s = this.su, sg = live && !soft && (this.sign > 0 || end) ? 1 : 0; this.al = damp(this.al, sg, sg ? 10 : 4.5, dt); this.draw = Math.min(1, (this.draw || 0) + dt / (end ? 1.3 : .55)); this.map.visible = this.al > .012; if (this.map.visible) { const c = V.cam, E = c.projectionMatrix.elements, por = V.asp < 1, hh = por ? .21 : .27, d = this.d.set((0 + E[8]) / E[0], ((por ? .50 : .58) + E[9]) / E[5], -1).applyQuaternion(c.quaternion).normalize(); d.y = Math.max(d.y, .10); d.normalize(); s.uC.value.copy(d); s.uK.value = hh / E[5] * (1 + .10 * this.beat); s.uX.value.set(-d.z, 0, d.x).normalize(); s.uY.value.crossVectors(s.uX.value, d).normalize(); s.uDraw.value = this.draw; s.uA.value = this.al * 1.15; }
    }
    dispose() { if (this.g.parent) this.g.parent.remove(this.g); for (const m of [this.edge, this.dome]) { m.geometry.dispose(); m.material.dispose(); } this.map.material.dispose(); }
  }
  TT.StarRush = Rush;

  /* made behind the curtain, before the race is shown: nothing new has to be got ready later */
  const prime0 = P.prime; P.prime = function (race) { if (race && this.actors.some(a => a.star)) { if (!this.moments) this.moments = new Moments(this); const a = this.actors[this.me]; if (a && a.star && !this.rush) this.rush = new Rush(this, race.R[this.me].kind, a.star.hue); } prime0.call(this, race); };
  const drop0 = P.drop; P.drop = function () { for (const k of ['moments', 'rush']) if (this[k]) { this[k].dispose(); this[k] = null; } drop0.call(this); };
  /* every picture of a race: after the animals have moved, before it is drawn */
  P.rushStep = function (dt, race, me) { if (this.moments) this.moments.step(dt, this.T); if (this.rush) this.rush.step(dt, race ? me : null, race); };

  /* for photos: no light round the picture, and no ring in front of a face. The sky and the chart stay */
  P.bareShot = function () { if (this.rush) this.rush.edge.visible = false; if (this.moments) for (const q of this.moments.H) q.m.visible = false; };
  /* ---- what happens when. The common effects (75-events.js) stay, in the colours of the coat ---- */
  const BARE = { dash: 1, start: 1, trickland: 1, last: 1 }; /* here the rings below take the place of the common ones */
  const event0 = P.event; P.event = function (e, race) {
    const r = e.r >= 0 ? race.R[e.r] : null, A = r ? this.actors[r.id] : null; if (e.t === 'go' && this.moments) race.R.forEach((q, i) => { const a = this.actors[i]; if (a && a.star && a.vis) this.moments.seal(q, a, 1.7, .9, 0); });
    if (!A || !A.star || !this.moments) { event0.call(this, e, race); return; } this.dye = e.t === 'coin' || e.t === 'crown' || e.t === 'gotcha' ? null : A.star.hue; this.bare = BARE[e.t] === 1; try { event0.call(this, e, race); } finally { this.dye = null; this.bare = false; } if (A.vis && !r.ghost) this.starEvent(e, r, A, race);
  };
  const eat0 = P.eatStep; P.eatStep = function (dt) { const a = this.actors[this.me]; this.dye = a && a.star ? a.star.hue : null; try { eat0.call(this, dt); } finally { this.dye = null; } };
  P.starEvent = function (e, r, A) {
    const M = this.moments, mine = r.id === this.me, X = mine ? this.rush : null, T = this.T, S = A.S || 1.14, H = A.star.hue, C = c => H.light(c), fx = sin(A.hd), fz = cos(A.hd), cs = this.actors[this.me] ? this.actors[this.me].s : 0; if (Math.abs(A.s - cs) > 40) return; const foot = T.pos(r.s, r.x, r.y, {}), mid = { x: foot.x, y: foot.y + .5 * S, z: foot.z }, many = mine ? 1 : .5;
    /* stars thrown backwards, and rings that stand in the air ahead and are run through */
    const comet = (n, q) => { n = Math.round(n * many * (.4 + .6 * this.q.fx)); for (let i = 0; i < n; i++) { const a = R() * T2, w = rr(.3, 1.5), b = rr(2, 8); this.puffs.add({ x: mid.x, y: mid.y + rr(-.2, .2), z: mid.z, vx: -fx * b + cos(a) * fz * w * 2 + fx * r.v * .5, vy: sin(a) * w * 1.6 + .5, vz: -fz * b - cos(a) * fx * w * 2 + fz * r.v * .5, drag: 2.2, s: [rr(.14, .34) * (q || 1), .03], c: C(pick(LIGHTS)), a: 1, life: rr(.45, 1.0), i: 2, vr: rr(-4, 4), add: .6 }); } };
    switch (e.t) {
      case 'dash': case 'start': M.seal(r, A, 2.1, .75, .86); comet(18, 1.1); if (mine && !calm.matches) M.hoops(r, A); if (X) X.hit(1); break;
      case 'pad': case 'belt': M.seal(r, A, 1.3, .5, .6); comet(8); if (X) X.hit(.7); break;
      case 'drift': case 'hop': case 'tramp': case 'cannon': case 'hoop': M.seal(r, A, 1.5, .55, .5); comet(12); if (X) X.hit(.75); break;
      case 'jump': case 'ramp': M.seal(r, A, 1.05, .45, 0); break;
      case 'land': if (e.v > 5.5) { M.seal(r, A, clamp(e.v * .17, 1, 2), .6, 0); comet(7, .8); } break;
      case 'trick': for (let i = 0; i < 12; i++) { const a = i / 12 * T2; this.puffs.add({ x: fz * cos(a) * .7, y: sin(a) * .7 + .5 * S, z: -fx * cos(a) * .7, s: [.05, .34], c: C(LIGHTS[i % 5]), a: 1, life: .55, i: 2, vr: 4, add: 1, wait: i * .018, follow: A.o }); } break;
      case 'trickland': M.seal(r, A, 2.3, .8, .7); comet(18); if (X) { X.hit(.9); X.show(1.25); } break;
      case 'skill': M.seal(r, A, 2.5, .95, .9); comet(20); if (X) { X.hit(.9); X.show(1.6); } break;
      case 'use': if (e.k === 'chili' || e.k === 'rocket' || e.k === 'spring' || e.k === 'grow') { M.seal(r, A, 2.2, .8, .7); if (X) X.hit(1); } break;
      case 'overtake': if (mine) { const o = this.near3(1); M.meteor(A, o && o.x > A.x ? 1 : -1); } break;
      case 'last': if (mine) { M.seal(r, A, 2.2, .8, .9); M.meteor(A, 1); M.meteor(A, -1); X.hit(.9); X.show(1.5); } break;
      case 'finish': M.seal(r, A, 3.2, 1.3, .8); comet(34, 1.3); if (mine) { X.hit(1); X.show(9); M.meteor(A, 1, 40); M.meteor(A, -1, 40); } break;
    }
  };
})();
