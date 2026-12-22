/* Water: brooks that cross the road, and the sea or a canal beside it. */
(function () {
  'use strict';
  const { clamp, lerp } = TT;
  const VS = `attribute vec3 wq; varying vec3 vW; varying vec3 vQ; void main(){ vQ = wq; vec3 w = position; float b = wq.z; w.y += (sin(uTime * 1.3 + w.x * .8 + w.z * .5) + sin(uTime * 1.9 - w.x * .5 + w.z * .9)) * .018 * b; vW = w; gl_Position = projectionMatrix * tView(w); }`;
  /* wq.x: 0 in the middle, 1 at the bank; wq.y along; wq.z = 1 open water */
  const FS = `
uniform sampler3D uHair; uniform vec3 uDeep, uShal, uFoam; uniform vec4 uFlow; varying vec3 vW; varying vec3 vQ;
float hgt(vec2 p){ return texture(uHair, vec3(p * .061 + uFlow.xy * uTime, uTime * .021)).r * .62 + texture(uHair, vec3(p * .173 - uFlow.yx * uTime * 1.7, .4 + uTime * .033)).g * .38; }
void main(){
  vec2 p = vW.xz; float d = length(vW - cameraPosition), far = smoothstep(10.0, 60.0, d), e = .16, h = hgt(p), hx = hgt(p + vec2(e, 0.0)), hz = hgt(p + vec2(0.0, e)); vec3 N = normalize(vec3((h - hx) * 1.5 * (1.0 - far * .75), 1.0, (h - hz) * 1.5 * (1.0 - far * .75))), V = normalize(cameraPosition - vW), R = reflect(-V, N); R.y = abs(R.y);
  float sh = tShadow(vW), fr = .03 + .85 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0), bank = vQ.x; vec3 body = mix(uDeep, uShal, clamp(smoothstep(.2, 1.0, bank) + (h - .5) * .9, 0.0, 1.0)); vec3 c = tLight(body, N, 1.0, .5, mix(.5, 1.0, sh)); vec3 sky = mix(uFogC, uSky * 1.15, smoothstep(.0, .55, R.y)); c = mix(c, sky, fr * .8);
  vec3 H = normalize(V + uSun); float g = pow(max(dot(N, H), 0.0), 180.0) * 5.0 + pow(max(dot(N, H), 0.0), 30.0) * .25; c += uSunC * g * sh; float n2 = hgt(p * 2.3 + 7.0), f = smoothstep(.80, 1.02, bank + (n2 - .5) * .75 + sin(uTime * 1.6 + vQ.y * 1.3) * .045) * uFlow.w; f = max(f, smoothstep(.71, .78, h) * uFlow.z); c = mix(c, tLight(uFoam, N, 1.0, .6, sh), clamp(f, 0.0, 1.0) * .9);
  gl_FragColor = tOut(c, vW, 1.0);
}`;
  class Water {
    /* W.water: { deep, shal, foam, flow: [x, z, white caps, foam at the bank] }; W.sea: { y, sd: -1 | 1 | 0 (both), from, to } : open water along the road */
    constructor(T, W) {
      this.T = T; this.W = W; const w = Object.assign({ deep: [.03, .13, .15], shal: [.16, .34, .30], foam: [.85, .92, .92], flow: [.018, .030, .0, 1] }, W.water || {}), V3 = a => ({ value: new THREE.Vector3(...a) }); this.group = new THREE.Group(); this.mat = TT.mat({ uniforms: { uHair: { value: TT.noise3() }, uDeep: V3(w.deep), uShal: V3(w.shal), uFoam: V3(w.foam), uFlow: { value: new THREE.Vector4(...w.flow) } }, vertexShader: VS, fragmentShader: FS }); this.parts = [];
      const NX = [-60, -40, -26, -17, -11, -7, -4, 0, 4, 7, 11, 17, 26, 40, 60], o = {};
      for (const d of T.dips || []) { const P = [], Q = [], I = [], y = T.val(T.Y, d.s) - TT.DEEP + .60, US = [-1, -.8, -.4, 0, .4, .8, 1]; NX.forEach((x, i) => US.forEach(u => { const wd = 1.0 + Math.max(0, Math.abs(x) - 4) * .012; TT.sidePos(T, W, d.s + u * d.hl * wd, x, o); P.push(o.x, y, o.z); Q.push(Math.abs(u), x, .3); })); const m = US.length; for (let i = 0; i < NX.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } this.add(P, Q, I, d.s - 4, d.s + 4); }
      const S = W.sea; if (S) { const L = 24; for (const sd of S.sd ? [S.sd] : [-1, 1]) for (let s0 = T.s0; s0 < T.s1; s0 += L) { const P = [], Q = [], I = [], E = [S.from, S.from + 2, S.from + 5, S.from + 10, S.from + 20, S.from + 40, S.to || 160], R = 9; for (let r = 0; r < R; r++) { const s = Math.min(s0 + L * r / (R - 1), T.s1 - .1), f = T.frame(s, {}); for (const e of E) { const kin = f.kap * sd, x = f.hw + (kin > .001 ? Math.min(e, .8 / kin - f.hw) : e); P.push(f.x - Math.cos(f.yaw) * sd * x, f.y + S.y, f.z + Math.sin(f.yaw) * sd * x); Q.push(1 - clamp((e - S.from - 1.2) / 5, 0, 1), s, 1); } } const m = E.length; for (let r = 0; r < R - 1; r++) for (let j = 0; j < m - 1; j++) { const a = r * m + j; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } this.add(P, Q, I, s0, s0 + L); } }
    }
    add(P, Q, I, a, b) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('wq', new THREE.BufferAttribute(new Float32Array(Q), 3)); g.setIndex(I); const m = new THREE.Mesh(g, this.mat); this.mat.side = THREE.DoubleSide; m.frustumCulled = false; m.renderOrder = 6; m.visible = false; this.group.add(m); this.parts.push({ m, a, b }); }
    show(a, b) { for (const p of this.parts) p.m.visible = p.b > a && p.a < b; }
    dispose() { for (const p of this.parts) p.m.geometry.dispose(); this.mat.dispose(); }
  }
  TT.Water = Water;
})();
