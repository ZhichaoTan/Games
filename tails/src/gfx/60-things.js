/* What lies, rolls, walks and swings on the track, drawn where the rules say it is. Also the snacks, the boxes and the things that runners throw. */
(function () {
  'use strict';
  const { clamp, lerp, sstep, damp } = TT, PI = Math.PI;
  /* shape sizes the rules expect: a shape is stretched sideways to the real width */
  const BASE = { wall: 1.9, log: 1.62, ramp: 1.5, boost: 1.15, mud: 1.7, ice: 2.2, water: 2.2 };
  /* speed strips: arrows of light that run forward. They look alike in every world, so that a player knows them at once */
  const PV = `attribute vec2 pq; attribute vec4 m0, m1, m2; varying vec2 vQ; varying vec3 vW; void main(){ vQ = pq; vec4 p = vec4(pq.x, 0.0, pq.y, 1.0); vec3 w = vec3(dot(m0, p), dot(m1, p), dot(m2, p)); vW = w; vec4 v = tView(w); v.z += .03; gl_Position = projectionMatrix * v; }`;
  const PF = `uniform vec3 uPA, uPB; uniform sampler3D uHair; varying vec2 vQ; varying vec3 vW; void main(){ vec2 q = vQ; float ax = abs(q.x), ed = max(smoothstep(.80, 1.0, ax), smoothstep(.90, 1.0, abs(q.y))), f = fract(q.y * 1.5 + ax * .62 - uTime * 1.9), ch = smoothstep(.0, .10, f) * smoothstep(.56, .44, f) * smoothstep(.86, .78, ax), rim = smoothstep(.80, .87, ax) * smoothstep(1.0, .93, ax); float n = texture(uHair, vec3(vW.xz * .4, uTime * .2)).r, fd = smoothstep(1.0, .80, abs(q.y)); vec3 c = mix(uPA * .55, uPB, max(ch, rim * .85)) * (1.0 + .25 * sin(uTime * 7.0)) * (.85 + .3 * n); float a = (max(max(ch * .96, rim * .9), .50) * smoothstep(1.0, .95, ax)) * fd; vec4 o = tOut(c, vW, 1.0); gl_FragColor = vec4(o.rgb * a, a * mix(.80, .35, max(ch, rim))); }`;
  class Pads {
    constructor(c) { c = c || {}; const N = 12, g = this.g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= 4; i++) P.push(-1, i / 2 - 1, 1, i / 2 - 1); for (let i = 0; i < 4; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('pq', new THREE.BufferAttribute(new Float32Array(P), 2)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30), 3)); g.setIndex(I); this.a = new Float32Array(N * 16); this.b = new THREE.InstancedInterleavedBuffer(this.a, 16); this.b.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 3; i++) g.setAttribute('m' + i, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4)); this.N = N; this.k = 0; this.M = new Float32Array(9); const V3 = a => ({ value: new THREE.Vector3(...a) }); this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: { uPA: V3(c.a || [.80, .22, .03]), uPB: V3(c.b || [1.35, .78, .12]), uHair: { value: TT.noise3() } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; }
    put(T, q) { if (this.k >= this.N) return; const F = T.frame(q.s, this.F || (this.F = {})), o = T.pos(q.s, q.x, .03, this.o || (this.o = {})); TT.turnM(F.yaw, -Math.atan(F.slope), F.bank, this.M); TT.putInst(this.a, this.k++, o.x, o.y, o.z, this.M, q.hw * 1.05, 1, q.hl, 1, 1, 1); }
    end() { this.g.instanceCount = this.k; this.mesh.visible = this.k > 0; this.k = 0; this.b.needsUpdate = true; }
    dispose() { this.g.dispose(); this.mesh.material.dispose(); }
  }
  class Things {
    /* kits: [the world's, the common one]; o: { snack: shape of the snacks } */
    constructor(T, W, kits, o) {
      o = o || {}; this.T = T; this.W = W; this.kits = kits; this.group = new THREE.Group(); this.shade = new THREE.Group(); this.pads = new Pads(W.pad); this.group.add(this.pads.mesh); this.B = {}; this.o = {}; this.M = new Float32Array(9); this.M2 = new Float32Array(9); this.snack = o.snack || 'snack_pig'; this.st = new Map(); this.t = 0; this.fars = {}; this.farK = 0;
      const roles = Object.assign({ snack: [this.snack], big: ['big'], box: ['box'] }, W.roles); this.roles = roles; const L = this.L = T.things; this.S = L.map(q => q.s); for (const q of L) { q.shape = null; const r = roles[q.kind]; if (!r || q.kind === 'gap') continue; q.shape = q.along && roles.rail ? roles.rail[(q.v || 0) % roles.rail.length] : q.kind === 'walker' ? r[Math.min(q.v || 0, r.length - 1)] : r[(q.v || 0) % r.length]; if (q.kind === 'swing') q.frame = (roles.frame || [])[0]; }
    }
    mesh(n) { for (const k of this.kits) if (k && k.m[n]) return k.m[n]; return null; }
    batch(n, cap) { let b = this.B[n]; if (b === undefined) { const m = this.mesh(n); if (!m) { console.log('no shape ' + n); this.B[n] = null; return null; } let c = cap || 0; if (!c) { c = 26; if (n === this.snack || n === this.snack + '.far') c = 60; } b = this.B[n] = new TT.Batch(m, c, { sway: 1 }); this.group.add(b.mesh); if (b.shade) this.shade.add(b.shade); } return b; }
    /* puts one copy down: place, turn matrix, size */
    put(n, x, y, z, M, sx, sy, sz, t) { if (this.farK) { const f = this.fars[n]; if (f === undefined) this.fars[n] = this.mesh(n + '.far') ? n + '.far' : n; n = this.fars[n]; } const b = this.batch(n); if (!b) return; const i = b.k || 0; if (i >= b.cap) return; b.k = i + 1; TT.putInst(b.a, i, x, y, z, M, sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz, t ? t[0] : 1, t ? t[1] : 1, t ? t[2] : 1); }
    /* time = race time shown, s = where the camera looks from */
    draw(time, race, s, ahead, dt) {
      const T = this.T, o = this.o, M = this.M, tm = this.t += dt; for (const n in this.B) if (this.B[n]) this.B[n].k = 0; let i = this.lo || 0; const S = this.S; while (i > 0 && S[i - 1] > s - 36) i--; while (i < S.length && S[i] < s - 36) i++; this.lo = i;
      for (; i < S.length && S[i] < s + ahead + 28; i++) {
        const q = this.L[i]; if (!q.shape) continue; const gone = race && race.gone.size && race.isGone(q); if (q.mv) T.at(q, time); else { q.cs = q.s; q.cx = q.x; q.cy = q.y; } let st = 1; if (gone) { this.st.set(q.id, 0); continue; } if (this.st.size && this.st.has(q.id)) { st = Math.min(1, this.st.get(q.id) + dt * 3.2); if (st >= 1) this.st.delete(q.id); else this.st.set(q.id, st); st = 1 - Math.pow(1 - st, 3) * Math.cos(st * 8); }
        if (q.cs < s - 9 || q.cs > s + ahead) continue; this.farK = q.cs > s + 24 ? 1 : 0; const F = T.frame(q.cs, this.F || (this.F = {})), k = q.kind, pit = -Math.atan(F.slope), roll = F.bank, sc = q.sc * st; let x = q.cx, y = 0;
        if (k === 'snack' || k === 'big' || k === 'box') {
          if (race && race.mag && race.mag(q, o)) { TT.turnM(tm * 6, 0, 0, M); this.put(q.shape, o.x, o.y, o.z, M, sc * .8); continue; } const bob = Math.sin(tm * 2.6 + q.s * .7) * .06; y = q.cy + (k === 'box' ? .26 : .34) + bob; T.pos(q.cs, x, y, o); TT.turnM(F.yaw + tm * (k === 'box' ? 1.1 : 1.9) + q.s * .22, 0, k === 'box' ? Math.sin(tm * 1.7 + q.s) * .07 : .16, M); this.put(q.shape, o.x, o.y, o.z, M, sc); continue;
        }
        if (k === 'roller') { if (q.on === 0) continue; const m = q.mv || { k: '' }, r = .85 * q.sc, f = time / (m.T || 1) + (m.ph || 0), u = f - Math.floor(f), pop = m.k === 's' || m.k === 'roll' ? sstep(0, .035, u) * (1 - sstep(.975, 1, u)) : 1; T.pos(q.cs, x, r, o); if (m.k === 'roll') TT.turnM(F.yaw - Math.sign(m.a) * PI / 2, Math.abs(q.cx - q.x + m.a) / r, 0, M); else TT.turnM(F.yaw, (q.cs - q.s) / r, 0, M); this.put(q.shape, o.x, o.y, o.z, M, sc * pop); continue; }
        if (k === 'walker') { let d = q.vd === undefined ? q.dir : q.vd; d = q.vd = damp(d, q.dir, 7, dt); const g = q.rest ? 0 : 1, h = Math.abs(Math.sin(tm * 9.5 + q.id)) * .10 * g; T.pos(q.cs, x, h * q.sc, o); TT.turnM(F.yaw - d * PI / 2 + (q.rest ? Math.sin(tm * 2 + q.id) * .25 : 0), q.rest ? .12 + .12 * Math.sin(tm * 6 + q.id) : Math.sin(tm * 9.5 + q.id) * .06, Math.sin(tm * 9.5 + q.id) * .10 * g, M); this.put(q.shape, o.x, o.y, o.z, M, sc); continue; }
        if (k === 'swing') { T.pos(q.cs, q.x, 3.75, o); TT.turnM(F.yaw, 0, q.ang, M); this.put(q.shape, o.x, o.y, o.z, M, sc); if (q.frame) { T.pos(q.cs, q.x, 0, o); TT.turnM(F.yaw, 0, 0, M); this.put(q.frame, o.x, o.y, o.z, M, (F.hw + .9) / 5.2, 1, 1); } continue; }
        if (k === 'boost') { this.pads.put(T, q); continue; }
        const c = TT.KINDS[k].cls, b = BASE[k], sx = b ? q.hw / b : sc; if (c === 'area') { T.pos(q.cs, x, .006, o); TT.turnM(F.yaw + q.yaw, pit, roll, M); this.put(q.shape, o.x, o.y, o.z, M, sx * st, st, (q.hl / TT.KINDS[k].hl) * st); continue; }
        T.pos(q.cs, x, y, o); if (q.along) TT.turnM(F.yaw + PI / 2, 0, pit, M); else TT.turnM(F.yaw + q.yaw, k === 'ramp' ? pit : pit * .6, roll, M); const wob = q.hitT && q.hitT > time ? Math.sin((q.hitT - time) * 26) * .06 * (q.hitT - time) : 0; if (wob) M[1] += wob; this.put(q.shape, o.x, o.y - (c === 'hard' ? .01 : 0), o.z, M, q.along ? q.hl / 1.84 : b ? sx * st : sc, b ? st : sc, b ? st : sc);
      }
      this.farK = 0; if (race) this.shots(race, tm, dt);
    }
    shots(race, tm) {
      const T = this.T, o = this.o, M = this.M; for (const q of race.shots) { const F = T.frame(q.s, this.F); if (q.k === 'soap') { T.pos(q.s, q.x, .02 + Math.max(0, .5 - q.t) * 1.2, o); TT.turnM(F.yaw + q.id, 0, 0, M); this.put('soap', o.x, o.y, o.z, M, Math.min(1, q.t * 5 + .2)); } else if (q.k === 'pumpkin') { const h = Math.abs(Math.sin(q.t * 7)) * .22; T.pos(q.s, q.x, .8 + h, o); TT.turnM(F.yaw, q.t * q.v / .8, 0, M); this.put('pumpkin', o.x, o.y, o.z, M, Math.min(1, q.t * 5 + .3)); } else if (q.k === 'mudball') { T.pos(q.s, q.x, q.y, o); TT.turnM(tm * 9, tm * 7, 0, M); this.put('mudball', o.x, o.y, o.z, M, .8); } }
    }
    end() { this.pads.end(); for (const n in this.B) { const b = this.B[n]; if (b) b.count(b.k || 0); } }
    dispose() { this.pads.dispose(); for (const n in this.B) if (this.B[n]) this.B[n].dispose(); }
  }
  TT.Things = Things;
})();
