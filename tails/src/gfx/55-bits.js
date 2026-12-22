/* Everything small that flies about: dust, drops, sparks, petals in the air, and pieces of things that break. */
(function () {
  'use strict';
  const { clamp, lerp } = TT, R = Math.random, rr = (a, b) => a + (b - a) * R();
  /* nothing flies right into the lens: what comes close to the camera fades and shrinks away */
  const close = (x, y, z) => clamp((Math.sqrt(x * x + y * y + z * z) - 1.5) / 1.9, 0, 1);
  /* soft pictures for the flat bits, 4 across, 2 down: 0 puff, 1 ring, 2 spark, 3 drop, 4 heart, 5 note, 6 z, 7 streak */
  let atlas = null;
  function art() {
    if (atlas) return atlas; const S = 128, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const x = c.getContext('2d'), cell = (i, f) => { x.save(); x.translate((i % 4) * S + S / 2, (i >> 2) * S + S / 2); x.beginPath(); x.rect(-S / 2, -S / 2, S, S); x.clip(); f(x); x.restore(); }, W = 'rgba(255,255,255,';
    const rg = (r, st) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); for (const [t, a] of st) g.addColorStop(t, W + a + ')'); return g; };
    cell(0, x => { const r = TT.rng(5); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 27, q = r.r(15, 27); x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.fillStyle = rg(q, [[0, .30], [.55, .16], [1, 0]]); x.beginPath(); x.arc(0, 0, q, 0, 7); x.fill(); x.restore(); } });
    cell(1, x => { x.lineWidth = 7; x.strokeStyle = W + '.95)'; x.shadowColor = '#fff'; x.shadowBlur = 8; x.beginPath(); x.arc(0, 0, 46, 0, 7); x.stroke(); });
    cell(2, x => { x.fillStyle = rg(34, [[0, .75], [.3, .28], [1, 0]]); x.fillRect(-60, -60, 120, 120); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 7 : 58; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } x.fill(); });
    cell(3, x => { x.fillStyle = rg(40, [[0, 1], [.72, 1], [.9, .55], [1, 0]]); x.beginPath(); x.arc(0, 0, 40, 0, 7); x.fill(); });
    cell(4, x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 42); x.bezierCurveTo(-62, 0, -44, -48, -14, -40); x.bezierCurveTo(-4, -38, 0, -28, 0, -22); x.bezierCurveTo(0, -28, 4, -38, 14, -40); x.bezierCurveTo(44, -48, 62, 0, 0, 42); x.fill(); });
    cell(5, x => { x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.ellipse(-14, 32, 17, 13, -.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(0, 30); x.lineTo(0, -40); x.quadraticCurveTo(26, -28, 26, -2); x.stroke(); });
    cell(6, x => { x.strokeStyle = '#fff'; x.lineWidth = 15; x.lineJoin = x.lineCap = 'round'; x.beginPath(); x.moveTo(-28, -30); x.lineTo(28, -30); x.lineTo(-28, 30); x.lineTo(28, 30); x.stroke(); });
    cell(7, x => { const g = x.createLinearGradient(0, -62, 0, 62); g.addColorStop(0, W + '0)'); g.addColorStop(.7, W + '.9)'); g.addColorStop(1, W + '0)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 9, 62, 0, 0, 7); x.fill(); });
    const t = new THREE.CanvasTexture(c); t.flipY = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return atlas = t;
  }
  const PV = `
attribute vec2 qv; attribute vec4 p0, p1, p2; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying float vA, vLit;
void main(){ vec3 w = p0.xyz; float s = p0.w, a = p2.y, c = cos(a), n = sin(a); vec2 q = qv * vec2(1.0, abs(p2.z)); q = vec2(q.x * c - q.y * n, q.x * n + q.y * c) * s; vec4 v; if (p2.z < 0.0) { v = tView(w + vec3(q.x, 0.0, q.y)); v.z += .04; } else { v = tView(w); v.xy += q; v.z += min(s * .5, .4); } gl_Position = projectionMatrix * v; float i = p2.x; vU = (vec2(mod(i, 4.0), 1.0 - floor(i * .25)) + qv + .5) * vec2(.25, .5); vC = p1; vW = w; vA = p2.w; vLit = qv.y * c + qv.x * n; }`;
  const PF = `
uniform sampler2D uArt; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying float vA, vLit;
void main(){ float a = texture2D(uArt, vU).a * vC.a; if (a < .004) discard; vec3 c = vA > .5 ? vC.rgb : vC.rgb * (tAmb(vec3(0., 1., 0.), 1.0) * .8 + uSunC * .55) * (1.0 + vLit * .45); vec4 o = tOut(c, vW, 1.0); gl_FragColor = vec4(o.rgb * a, a * (1.0 - clamp(vA, 0.0, 1.0) * .85)); }`;
  class Puffs {
    constructor(cap) {
      this.cap = cap; this.n = 0; this.L = []; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('qv', new THREE.BufferAttribute(new Float32Array([-.5, -.5, .5, -.5, .5, .5, -.5, .5]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = new Float32Array(cap * 12); this.b = new THREE.InstancedInterleavedBuffer(this.A, 12); this.b.setUsage(THREE.DynamicDrawUsage); ['p0', 'p1', 'p2'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4))); g.instanceCount = 0;
      this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: { uArt: { value: art() } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 40;
    }
    /* o: { x, y, z, vx, vy, vz, s: [from, to], c: [r, g, b], a: strength, life, i: picture, rot, vr, g: falls, drag, add: 1 = glows, len: stretch (-1 = lies flat on the ground), y0: floor } */
    add(o) { if (this.L.length >= this.cap) this.L.shift(); this.L.push({ x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, s0: o.s ? o.s[0] : .3, s1: o.s ? o.s[1] : .6, c: o.c || [1, 1, 1], a: o.a === undefined ? 1 : o.a, L: o.life || .6, t: -(o.wait || 0), i: o.i || 0, r: o.rot === undefined ? R() * 6.28 : o.rot, vr: o.vr || 0, g: o.g || 0, d: o.drag || 0, k: o.add || 0, len: o.len || 1, y0: o.y0, f: o.follow, pow: o.pow || 1 }); }
    step(dt, cp) {
      const L = this.L, A = this.A; let n = 0, w = 0; for (let i = 0; i < L.length; i++) { const p = L[i]; p.t += dt; if (p.t >= p.L) continue; L[w++] = p; if (p.t < 0) continue; p.vy -= p.g * dt; if (p.d) { const k = Math.exp(-p.d * dt); p.vx *= k; p.vy *= k; p.vz *= k; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; if (p.y0 !== undefined && p.y < p.y0) { p.y = p.y0; p.vy *= -.3; p.vx *= .5; p.vz *= .5; } const u = p.t / p.L, e = 1 - Math.pow(1 - u, 2), o = n * 12; let x = p.x, y = p.y, z = p.z; if (p.f) { x += p.f.x; y += p.f.y; z += p.f.z; } A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = lerp(p.s0, p.s1, e); A[o + 4] = p.c[0]; A[o + 5] = p.c[1]; A[o + 6] = p.c[2]; A[o + 7] = p.a * Math.pow(1 - u, p.pow) * Math.min(1, u * 12) * (cp ? close(x - cp.x, y - cp.y, z - cp.z) : 1); A[o + 8] = p.i; A[o + 9] = p.r; A[o + 10] = p.len; A[o + 11] = p.k; n++; } L.length = w; this.g.instanceCount = n; this.mesh.visible = n > 0; this.b.needsUpdate = true;
    }
    clear() { this.L.length = 0; }
  }
  /* pieces with a real shape, from the kits. They fall, bounce once or twice and shrink away */
  class Chips {
    constructor(kits) { this.kits = kits; this.B = {}; this.L = []; this.group = new THREE.Group(); this.M = new Float32Array(9); }
    kit(n) { for (const k of this.kits) if (k && k.m[n]) return k.m[n]; return null; }
    add(name, o) { let b = this.B[name]; if (!b) { const m = this.kit(name); if (!m) return false; b = this.B[name] = new TT.Batch(m, 40, { sway: 0, noshade: 1 }); this.group.add(b.mesh); } if (this.L.length > 150) this.L.shift(); this.L.push(Object.assign({ n: name, vx: 0, vy: 0, vz: 0, sc: 1, a: R() * 6, b: R() * 6, va: rr(-9, 9), vb: rr(-9, 9), t: 0, life: 1.4, g: 16, y0: -99, rad: .1, flut: 0, tint: null }, o)); return true; }
    step(dt, cp) {
      const C = {}; for (const n in this.B) C[n] = 0; let w = 0; for (const p of this.L) { p.t += dt; if (p.t > p.life) continue; this.L[w++] = p; p.vy -= p.g * dt; if (p.flut) { const k = Math.exp(-3.2 * dt); p.vx *= k; p.vz *= k; if (p.vy < -p.flut) p.vy = -p.flut; p.x += Math.sin(p.t * 5 + p.a) * dt * .6; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; p.b += p.vb * dt; if (p.y < p.y0 + p.rad && p.vy < 0) { p.y = p.y0 + p.rad; p.vy *= -.38; p.vx *= .62; p.vz *= .62; p.va *= .5; p.vb *= .5; if (p.vy < .7) p.vy = 0; } const b = this.B[p.n], i = C[p.n]; if (i >= b.cap) continue; C[p.n]++; const k = p.sc * Math.min(1, (p.life - p.t) * 4) * (cp ? close(p.x - cp.x, p.y - cp.y, p.z - cp.z) : 1), t = p.tint; TT.turnM(p.a, p.b, 0, this.M); TT.putInst(b.a, i, p.x, p.y, p.z, this.M, k, k, k, t ? t[0] : 1, t ? t[1] : 1, t ? t[2] : 1); } this.L.length = w; for (const n in this.B) this.B[n].count(C[n]);
    }
    clear() { this.L.length = 0; }
    dispose() { for (const n in this.B) this.B[n].dispose(); }
  }
  /* what drifts through the air of a world, worked out on the graphics chip: petals, snow, leaves, seeds, fireflies */
  const AV = `
attribute vec2 qv; attribute vec4 sd; uniform vec3 uBox, uCen, uDrift; uniform vec4 uSz; varying vec2 vU; varying vec3 vW, vN; varying float vS;
void main(){ vec3 b = uBox, p = sd.xyz * b + uDrift * uTime * (.7 + .6 * sd.w); p += vec3(sin(uTime * (.7 + sd.w) + sd.x * 40.0), sin(uTime * 1.3 + sd.y * 30.0) * .4, cos(uTime * (.6 + sd.w) + sd.z * 40.0)) * uSz.z; vec3 w = mod(p - uCen, b) - b * .5 + uCen; vec2 q = qv * uSz.x * (.7 + .6 * sd.w); float a = uTime * uSz.w * (1.0 + sd.w * 2.0) + sd.x * 50.0, e = a * .77 + sd.y * 30.0; vU = qv; vS = sd.w;
  if (uSz.y > .5) { vec3 X = vec3(cos(a), sin(e) * .6, sin(a)), Y = normalize(cross(X, vec3(sin(e), cos(e), .3))); X = normalize(X); w += X * q.x + Y * q.y; vN = normalize(cross(X, Y)); vW = w; gl_Position = projectionMatrix * tView(w); } else { vec4 v = tView(w); v.xy += q; vN = vec3(0.0, 1.0, 0.0); vW = w; gl_Position = projectionMatrix * v; } }`;
  const AF = `
uniform vec3 uColA, uColB; uniform vec4 uSz, uKd; varying vec2 vU; varying vec3 vW, vN; varying float vS;
void main(){ vec2 u = vU * 2.0; float a, d = length(u), near = smoothstep(.5, 1.6, length(vW - cameraPosition)); vec3 c = mix(uColA, uColB, vS);
  if (uKd.x < .5) { float x = u.x / (.62 - .30 * u.y); a = 1.0 - smoothstep(.80, 1.0, length(vec2(x * .72, u.y))); a *= smoothstep(.02, .12, length(u - vec2(0.0, 1.0)) - .10); c *= .86 + .22 * (u.y * .5 + .5); }          /* petal */
  else if (uKd.x < 1.5) { a = smoothstep(1.0, .15, d) * .95; }                                                                                                                          /* snow, seeds */
  else if (uKd.x < 2.5) { float x = u.x / max(.05, .55 * (1.0 - u.y * u.y)); a = 1.0 - smoothstep(.85, 1.0, abs(x)); c *= .8 + .3 * smoothstep(.0, .12, abs(u.x)); }                                      /* leaf */
  else { float t = .5 + .5 * sin(uTime * (2.0 + vS * 3.0) + vS * 60.0); a = (smoothstep(1.0, .0, d) * .5 + smoothstep(.32, .1, d)) * t * t; gl_FragColor = vec4(tTone(c * uKd.y) * a, a * .1) * near; return; }                                          /* firefly */
  if (a < .01) discard; float back = pow(clamp(dot(normalize(vW - cameraPosition), uSun) * .5 + .5, 0.0, 1.0), 2.0); vec3 l = c * (tAmb(vec3(0.0, 1.0, 0.0), 1.0) + uSunC * (.35 + .4 * abs(dot(vN, uSun)) + .5 * back)); vec4 o = tOut(l, vW, 1.0); a *= near * uKd.z; gl_FragColor = vec4(o.rgb * a, a); }`;
  const AIR = { petal: { kd: 0, n: 150, sz: [.15, 1, .5, 1.6], drift: [.9, -.55, .3], a: [.95, .62, .70], b: [1, .82, .86] }, snow: { kd: 1, n: 420, sz: [.085, 0, .35, 0], drift: [.7, -1.25, .3], a: [.95, .97, 1], b: [.86, .92, 1] }, leaf: { kd: 2, n: 110, sz: [.17, 1, .5, 1.8], drift: [1, -.6, .4], a: [.72, .30, .08], b: [.80, .55, .12] }, seed: { kd: 1, n: 110, sz: [.05, 0, .6, 0], drift: [.8, .08, .3], a: [1, .98, .9], b: [1, .95, .8] }, fly: { kd: 3, n: 90, sz: [.16, 0, .9, 0], drift: [.12, .02, .08], a: [1, .85, .35], b: [.8, 1, .45], glow: 1.6 } };
  class Air {
    constructor(kind, k) {
      const A = Object.assign({}, AIR[typeof kind === 'string' ? kind : kind.k] || AIR.petal, typeof kind === 'string' ? {} : kind), n = this.n = A.n, r = TT.rng(11), g = this.g = new THREE.InstancedBufferGeometry(), S = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) S[i] = r(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('qv', new THREE.BufferAttribute(new Float32Array([-.5, -.5, .5, -.5, .5, .5, -.5, .5]), 2)); g.setAttribute('sd', new THREE.InstancedBufferAttribute(S, 4)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = Math.round(n * (k === undefined ? 1 : k));
      const V3 = a => ({ value: new THREE.Vector3(...a) }); this.u = { uBox: V3([26, 13, 34]), uCen: V3([0, 0, 0]), uDrift: V3(A.drift), uSz: { value: new THREE.Vector4(...A.sz) }, uKd: { value: new THREE.Vector4(A.kd, A.glow || 1, A.o || 1, 0) }, uColA: V3(A.a), uColB: V3(A.b) }; this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: this.u, vertexShader: AV, fragmentShader: AF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 38;
    }
    at(cam, fx, fz) { this.u.uCen.value.set(cam.x + fx * 13, cam.y + 2.5, cam.z + fz * 13); }
    dispose() { this.g.dispose(); this.mesh.material.dispose(); }
  }
  TT.Puffs = Puffs; TT.Chips = Chips; TT.Air = Air; TT.rr = rr;
})();
