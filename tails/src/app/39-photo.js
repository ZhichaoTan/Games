/* Photos of the animals: a small studio (poses, places, friends, frames), photos from the middle of a race, and the prints that are kept.
   In this file, one after the other: the lens, the places, the studio, the frames, the box with the prints, the page, and the doors that other files use. */
(function () {
  'use strict';
  const { clamp, lerp, damp, sstep } = TT, G = TT.G, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const P = TT.Photo = {};
  /* ---- the lens: turns round the animals, draws the picture for the view finder and the big one */
  const LONG = .27;                                    // half of the photo's long side, one step away: a lens for portraits
  const QV = 'varying vec2 vU; uniform float uFlip; void main(){ vU = position.xy * .5 + .5; if (uFlip > .5) vU.y = 1.0 - vU.y; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  /* what is further away or nearer than the animals gets soft, like with a good camera. uP = near, far, one dot; uF = where it is sharp (from, to), widest blur in dots, darker corners */
  const QF = `
uniform sampler2D uC, uD; uniform vec4 uP, uF; varying vec2 vU;
float zAt(vec2 u){ return uP.x * uP.y / (uP.y - texture2D(uD, u).r * (uP.y - uP.x)); }
float soft(float z){ return z > uF.y ? 1.0 - uF.y / z : z < uF.x ? min(1.0, (uF.x / max(z, .05) - 1.0) * 1.4) : 0.0; }
void main(){
  vec2 p = uP.zw, a = vec2(1.5, 0.0) * p, b = vec2(0.0, 1.5) * p; float z0 = min(zAt(vU), min(min(zAt(vU + a), zAt(vU - a)), min(zAt(vU + b), zAt(vU - b)))), c0 = soft(z0) * uF.z, n = 1.0; vec3 s = pow(texture2D(uC, vU).rgb, vec3(2.2));
  for (int i = 1; i <= TAPS; i++) { float r = sqrt(float(i) / float(TAPS)) * uF.z, t = float(i) * 2.39996; vec2 u = vU + r * vec2(cos(t), sin(t)) * p; float z = zAt(u), c = soft(z) * uF.z; if (z > z0) c = min(c, c0 * 2.0); s += mix(s / n, pow(texture2D(uC, u).rgb, vec3(2.2)), smoothstep(r - .7, r + .7, c)); n += 1.0; }
  vec2 q = vU * 2.0 - 1.0; gl_FragColor = vec4(pow(s / n, vec3(1.0 / 2.2)) * (1.0 - uF.w * smoothstep(.55, 2.0, dot(q, q))), 1.0);
}`, QC = 'uniform sampler2D uC; varying vec2 vU; void main(){ gl_FragColor = texture2D(uC, vU); }';
  /* fur has fine gaps. C = all of it, sharp; B and S = the same without the animals, soft and sharp; M = 1 where no animal is: in the gaps the soft picture takes the place of the sharp one */
  const QJ = 'uniform sampler2D uC, uB, uS, uM; uniform float uW; varying vec2 vU; void main(){ vec3 c = texture2D(uC, vU).rgb + texture2D(uM, vU).r * (texture2D(uB, vU).rgb - texture2D(uS, vU).rgb); vec2 q = vU * 2.0 - 1.0; gl_FragColor = vec4(max(c, 0.0) * (1.0 - uW * smoothstep(.55, 2.0, dot(q, q))), 1.0); }';
  class Lens {
    constructor(view) { this.V = G.V; this.f = { x: 0, y: .6, z: 0 }; this.at = { yaw: 0, pit: .08, zoom: 1 }; this.to = { yaw: 0, pit: .08, zoom: 1 }; this.home = { yaw: 0, pit: .08, zoom: 1 }; this.lim = { yaw: 1.9, lo: -.10, hi: .85, zin: .5, zout: 1.7 }; this.head = 0; this.need = [1.3, 1.9]; this.rad = .7; this.view = view; }
    /* half of the picture sideways and up, one step away */
    tan() { const v = this.big || this.view, a = v.w / v.h; return a < 1 ? [LONG * a, LONG] : [LONG, LONG / a]; }
    dist() { const [x, y] = this.tan(); return Math.max(this.need[0] / 2 / x, this.need[1] / 2 / y); }
    back() { Object.assign(this.to, this.home); }
    turn(dx, dy) { const L = this.lim, b = this.to; b.yaw = clamp(b.yaw - dx, -L.yaw, L.yaw); b.pit = clamp(b.pit + dy, L.lo, L.hi); }
    zoom(k) { this.to.zoom = clamp(this.to.zoom * k, this.lim.zin, this.lim.zout); }
    /* takes over the view: whoever draws from now on draws through this lens */
    take(camS) {
      const V = this.V, F = TT.View.prototype.frame; this.camS = camS; this.was = { vig: V.ovU.uVig.value, aspect: V.cam.aspect, sun: V.sun.right };
      const eye = (c, v, dt) => this.look(c, dt); V.frame = (race, a, dt, o) => F.call(V, race, a, dt, Object.assign({}, o, { camera: eye, clear: 0 }, this.camS === undefined ? null : { camS: this.camS })); V.render = () => this.render(); V.ovU.uVig.value = 0;
    }
    give() { const V = this.V, L = V.sun, w = this.was; if (!w) return; this.was = null; delete V.frame; delete V.render; V.off[0] = V.off[1] = 0; V.cam.aspect = V.asp; V.ovU.uVig.value = w.vig; L.left = L.bottom = -w.sun; L.right = L.top = w.sun; for (const k in this.mats) this.mats[k].dispose(); this.mats = null; if (this.quad) { this.quad.geometry.dispose(); this.quad = null; } }
    /* the camera for this picture */
    look(c, dt) {
      const V = this.V, a = this.at, b = this.to, f = this.f; for (const k in a) a[k] = damp(a[k], b[k], 9, dt); const y = this.head + a.yaw, d = this.d = Math.max(this.dist() * a.zoom, this.rad + 1), cp = cos(a.pit), [tx, ty] = this.tan();
      const px = f.x - sin(y) * cp * d, pz = f.z - cos(y) * cp * d; let py = f.y + sin(a.pit) * d; if (this.floor) py = Math.max(py, this.floor(px, pz) + .22); c.position.set(px, py, pz); c.up.set(0, 1, 0); c.lookAt(f.x, f.y, f.z);
      if (this.big) { V.off[0] = V.off[1] = 0; c.aspect = this.big.w / this.big.h; c.fov = 2 * Math.atan(ty) / PI * 180; } else { const v = this.view; V.off[0] = (v.x + v.w / 2) / V.w * 2 - 1; V.off[1] = 1 - (v.y + v.h / 2) / V.h * 2; c.aspect = V.asp; c.fov = 2 * Math.atan(ty * V.h / v.h) / PI * 180; }
    }
    /* the shadows, sharper than in a race because they only have to reach a few steps */
    shade(rt, n) {
      const V = this.V, r = V.r, U = TT.U, L = V.sun, d = U.uSun.value, f = this.f, e = 15, tx = 2 * e / n; L.left = L.bottom = -e; L.right = L.top = e; const fx = f.x + sin(this.head) * 4, fz = f.z + cos(this.head) * 4; L.up.set(0, 0, 1); L.position.set(d.x * 80, d.y * 80, d.z * 80); L.lookAt(0, 0, 0); L.updateMatrixWorld(true); const m = L.matrixWorld.elements, q = fx * m[0] + f.y * m[1] + fz * m[2], w = fx * m[4] + f.y * m[5] + fz * m[6], dx = Math.round(q / tx) * tx - q, dy = Math.round(w / tx) * tx - w;
      L.position.set(fx + d.x * 80 + m[0] * dx + m[4] * dy, f.y + d.y * 80 + m[1] * dx + m[5] * dy, fz + d.z * 80 + m[2] * dx + m[6] * dy); L.updateMatrixWorld(true); L.updateProjectionMatrix(); U.uShM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(L.projectionMatrix).multiply(L.matrixWorldInverse); r.setRenderTarget(rt); r.clear(true, true, false); r.render(V.shadows, L); r.setRenderTarget(null);
    }
    render() {
      const V = this.V, r = V.r, b = this.big, U = TT.U; r.info.reset(); const rt = b && b.sh || V.rt; if (rt) { this.shade(rt, rt.width); U.uShT.value = rt.depthTexture; U.uShP.value.set(1 / rt.width, .0004, 1, 1); }
      const all = () => { r.clear(true, true, false); r.render(V.scene, V.cam); }; if (!b) return all(); const wide = b.h * .0105 * (this.soft === undefined ? 1 : this.soft), D = V.cam.getWorldDirection(this.v || (this.v = new THREE.Vector3())), p = V.cam.position;
      const A = b.keep ? V.actors.filter(a => a.root.visible && Math.abs((a.wx - p.x) * D.x + (a.wy + .4 - p.y) * D.y + (a.wz - p.z) * D.z - this.d) < this.rad + .7) : [], to = (t, f) => { r.setRenderTarget(t); f(); }; if (!A.length) { to(b.rt, all); return this.blur(b.rt, b.out, wide, b.keep ? 64 : 32, .30, 1); }
      for (const a of A) a.root.visible = false; to(b.rt, all); this.blur(b.rt, b.soft, wide, 64, 0); this.pass('copy', QC, { uC: b.rt.texture }, b.keep);
      const c = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), own = []; for (const a of A) { a.root.visible = true; a.root.traverse(o => { const m = o.material; if (!m || !o.visible) return; if (m.transparent || Array.isArray(m)) { o.visible = false; own.push(() => { o.visible = true; }); } else if (m.blending === THREE.NormalBlending) { m.blending = THREE.CustomBlending; m.blendSrc = m.blendDst = THREE.ZeroFactor; own.push(() => { m.blending = THREE.NormalBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; }); } }); }
      to(b.rt, () => { r.setClearColor(0xffffff, 1); r.clear(true, true, false); for (const a of A) r.render(a.root, V.cam); r.setClearColor(c, al); }); for (const f of own) f(); this.pass('copy', QC, { uC: b.rt.texture }, b.mask);
      to(b.rt, all); this.pass('join', QJ, { uC: b.rt.texture, uB: b.soft.texture, uS: b.keep.texture, uM: b.mask.texture, uW: .30 }, b.out, 1);
    }
    blur(rt, out, wide, taps, dark, flip) { const c = this.V.cam; this.pass('blur' + taps, QF, { uC: rt.texture, uD: rt.depthTexture, uP: new THREE.Vector4(c.near, c.far, 1 / rt.width, 1 / rt.height), uF: new THREE.Vector4(this.d - this.rad - .35, this.d + this.rad + .5, wide, dark) }, out, flip, { TAPS: taps }); }
    /* one drawing over the whole picture */
    pass(name, frag, set, out, flip, defines) {
      const r = this.V.r, all = this.mats || (this.mats = {}); let m = all[name]; if (!m) { const u = { uFlip: { value: 0 } }; for (const k in set) u[k] = { value: null }; m = all[name] = new THREE.ShaderMaterial({ uniforms: u, vertexShader: QV, fragmentShader: 'precision highp float; ' + frag, defines: defines || {}, depthTest: false, depthWrite: false }); }
      if (!this.quad) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new THREE.Mesh(g, m); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); }
      this.quad.material = m; for (const k in set) m.uniforms[k].value = set[k]; m.uniforms.uFlip.value = flip ? 1 : 0; r.setRenderTarget(out); r.render(this.qs, this.V.cam); r.setRenderTarget(null);
    }
    /* the big picture, as a canvas. draw = lets the scene draw itself once while no time passes */
    shot(w, h, draw, light) {
      const V = this.V, r = V.r, gl = r.getContext(), U = TT.U, mx = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_TEXTURE_SIZE)), k = Math.min(1, mx / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), own = [];
      const target = (a, b, n, color) => { const d = new THREE.DepthTexture(a, b, THREE.UnsignedIntType); if (!color) { d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; } const t = new THREE.WebGLRenderTarget(a, b, { samples: n, depthTexture: d }); own.push(t, d); return t; };
      try {
        const rt = target(w, h, light ? 0 : Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), 1), flat = o => { const t = new THREE.WebGLRenderTarget(w, h, Object.assign({ depthBuffer: false }, o)); own.push(t); return t; }, out = flat(); this.big = { w, h, rt, out, light, sh: !light && (!V.rt || V.rt.width < 2048) ? target(2048, 2048, 0) : null }; if (!light) Object.assign(this.big, { soft: flat(), keep: flat(), mask: flat({ format: THREE.RedFormat }) }); draw(); const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(out, 0, 0, w, h, px); x.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0);
      } finally { this.big = null; r.setRenderTarget(null); for (const t of own) t.dispose(); if (V.rt) { U.uShT.value = V.rt.depthTexture; U.uShP.value.set(1 / V.rt.width, .0004, 1, 1); } else { U.uShT.value = TT.NOSH; U.uShP.value.z = 0; } }
      return cv;
    }
  }
  P.Lens = Lens;

  /* ---- the places. seed = which scenery, sun = from which side it shines (0 = from behind the camera), wide = the path, put = what is set up for the photo: [shape, to the right, further back, size, turn, higher] */
  const S0 = 26, SETS = P.SETS = {
    farm: { seed: 5, sun: .85, wide: 1.7, put: [['barn', 5.2, 28, .82, .45], ['mill', -5.6, 36, .85, .35], ['scarecrow', 3.0, 8, .9, -.3], ['block0', -2.2, 3.4, .9, .3], ['hen', 1.45, 1.9, .85, -2.4], ['chick', 1.15, 1.35, .8, -2.0], ['tulip', -1.35, 1.0, .6], ['tulip', 1.7, .7, .55, 1], ['poppy', -1.7, 1.9, .7], ['daisy', 1.9, 2.6, .7], ['daisy', -1.25, -.3, .5, 2]] },
    beach: { seed: 5, sun: .85, wide: 2.2, put: [['lighthouse', -5.2, 34, .72, .3], ['boat', 4.4, 13, .8, .7], ['umbB', 2.7, 5.2, .8], ['chair', 2.0, 4.2, .8, .5], ['palmA', -4.4, 11, .9], ['shells', .95, -.35, .6], ['starfish', -.95, -.30, .6, 1]] },
    snow: { seed: 5, sun: .85, wide: 2.2, put: [['cabin', 4.6, 21, .78, .4], ['xmas', -3.5, 13, .75], ['snowman', 1.9, 3.8, .75, .3], ['parcels', -1.7, 2.4, .7, .2], ['lamp', -2.7, 6.5, .9]] },
    town: { seed: 5, sun: .85, wide: 3.4, put: [['moongate', 0, 6.4, 1.25], ['peachA', -3.6, 5.2], ['peachB', 3.9, 6.2], ['pagoda', -7, 44, .9, .3], ['lion', -2.0, 5.0, .9, .3], ['lion', 2.0, 5.0, .9, -.3]] },
    forest: { seed: 5, sun: .85, wide: 1.9, put: [['treehouse', 4.6, 22, .75, .4], ['shroomhouse', -3.9, 14, .78, -.5], ['toads', 1.35, 1.7, .8], ['asters', -1.3, 1.3, .6], ['stones', -1.7, 2.6]] },
    bamboo: { seed: 5, sun: .85, wide: 2.2, put: [['bigpanda', 3.5, 13, .8, .35], ['teahouse', -4.9, 22, .75, -.4], ['stonelamp', -1.9, 3.6, .8], ['orchids', 1.4, 1.5, .6]] },
    candy: { seed: 5, sun: .85, wide: 2.6, put: [['cake', 4.4, 21, .72, .4], ['house', -4.7, 22, .75, -.4], ['lollyA', -2.3, 5.2, .7], ['lollyC', 2.4, 5.4, .8], ['kisses', -1.5, 1.5, .6], ['roses', 1.5, 1.7, .5]] },
    moon: { seed: 5, sun: .85, wide: 2.4, put: [['rocket', 4.2, 23, .8, .3], ['habitat', -5.0, 24, .75, -.4], ['flag', -1.9, 3.8, .8], ['crysB', 2.3, 4.6, .7], ['buds', 1.4, 1.5, .6]] },
  };
  P.S0 = S0;
  /* at night a warmer light than the moon alone falls on the animals: fur keeps its colours */
  const setUp = P.setUp = (A, q, night) => {
    const W0 = night ? TT.nightOf(A.W) : A.W, L = W0.light.sun, N = W0.light.sunC, W = Object.assign({}, W0, q.world, night ? { light: Object.assign({}, W0.light, { sunC: N.map((v, i) => v * .35 + [1.02, .84, .62][i]), sky: W0.light.sky.map((v, i) => v * 1.1 + [.05, .04, .03][i]) }) } : null), T = new TT.Track({ id: 'stage', world: 'photo', seed: q.seed, yaw0: Math.atan2(L[0], L[2]) + q.sun - PI, width: q.wide, path: q.path || [[60, 0, 0], [60, 34, 1], [60, -30, 2]] }).done(), dress = TT.dress, o = {}, M = new Float32Array(9), sh = Math.hypot(L[0], L[2]) || 1, sx = L[0] / sh, sz = L[2] / sh, lean = sh / Math.max(.2, L[1]);
    TT.dress = (T, W, props) => {
      const d = dress(T, W, props), all = [].concat(q.put, night ? q.nput || [] : q.dput || []), view = all.map(([n, x, ds, sc]) => [x, ds, (props.kit.m[n] || { half: 0 }).half * (sc || 1) * .75]).filter(v => v[2] > 1.2), mine = [], c = T.pos(S0, 0, 0, {}), f = T.val(T.yaw, S0), out = (x, z, r) => { const dx = x - c.x, dz = z - c.z, a = dx * sin(f) + dz * cos(f), b = -dx * cos(f) + dz * sin(f), t = dx * sx + dz * sz; return r > .75 && t > 0 && t < r * 2.3 * lean + 2 && Math.abs(dx * sz - dz * sx) < r + 1.4 || r > .75 && a > -11 && a < 4.5 + r && Math.abs(b) < 4.2 + r || view.some(v => { const k = (a + 4) / (v[1] + 4); return r > .5 && k > .2 && k < 1 + v[2] / (v[1] + 4) && Math.abs(b - v[0] * k) < r * .8 + v[2] * k; }) || (q.out && q.out(b, a, r)); };
      for (const n in props.sets) props.sets[n].list = props.sets[n].list.filter(p => !out(p.x, p.z, p.r)); props.lamps = props.lamps.filter(p => !out(p.x, p.z, 1));
      for (const [n, x, ds, sc, yaw, y] of all) { TT.sidePos(T, W, S0 + ds, x, o); TT.turnM(T.val(T.yaw, S0 + ds) + (yaw || 0), 0, 0, M); props.add(n, S0 + ds, o.x, o.y + (y || 0) - .02, o.z, M, sc || 1); const m = props.kit.m[n]; if (m && m.half > .8) mine.push([S0 + ds, x, m.half * .7]); if (n === 'mill') d.spin.push({ n: 'sails', s: S0 + ds, x: o.x + (M[0] * 0 + M[2] * -2.15) * sc, y: o.y + 5.9 * sc - .1, z: o.z + (M[8] * -2.15) * sc, yaw: T.val(T.yaw, S0 + ds) + yaw, sc, rate: .5 }); }
      return { spin: d.spin, shade: d.shade, free: (s, x) => d.free(s, x) && !mine.some(q => (q[0] - s) ** 2 + (q[1] - x) ** 2 < q[2] * q[2]) };
    };
    try { G.V.world(Object.assign({}, A, { W }), T, { noArch: 1 }); } finally { TT.dress = dress; } return T;
  };
})();

/* ---- the studio: up to four animals in front of the lens */
(function () {
  'use strict';
  const { clamp, lerp, damp, sstep, rr } = TT, T = TT.T, St = TT.Store, G = TT.G, P = TT.Photo, S0 = P.S0, PI = Math.PI, SC = 1.14, sin = Math.sin, cos = Math.cos, R = Math.random, wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  /* what an animal does. turn = how far the body is turned away from the camera, look = head up (-) or down, slow = slower than life, calm = the head does not follow the camera */
  const POSE = P.POSE = {
    stand: { turn: .40, wag: .5 }, sit: { sit: 1, turn: .22, wag: .5 }, lie: { lie: 1, turn: .55, wag: .35 }, tilt: { sit: 1, cock: .40, turn: .12, wag: .3 }, wave: { sit: 1, paw: 1.6, turn: .10, happy: .4, mouth: .5, wag: .8 }, happy: { happy: .5, pant: .8, mouth: .7, look: -.10, turn: .30, wag: 1 },
    jump: { y: .40, happy: .3, mouth: .6, turn: .62, tip: -.22, vy: 3.2, slow: .30 }, run: { v: .92, happy: .3, mouth: .5, turn: .92, slow: .30 }, up: { sit: 1, look: -.62, turn: .50, calm: .5, happy: .3 }, dream: { sit: 1, mouth: .5, eyes: .97, look: -.20, cock: .12, turn: .24, wag: .3 }, sleep: { lie: 1, rest: 1, eyes: 1, turn: .62, calm: .35, wag: .02 }, back: { turn: 2.0, wag: .8, happy: .3 },
  };
  const HOOF = { deer: 1, calf: 1, lamb: 1, pig: 1 };
  P.POSES = ['stand', 'sit', 'lie', 'tilt', 'wave', 'happy', 'jump', 'run', 'up', 'dream', 'sleep', 'back'];
  /* measured once for every kind, in the animal's own size: half its width, front, back and top, how far the body comes down when it lies, how far the neck goes down until the chin is on the ground */
  const SIZE = {}, sizeOf = P.sizeOf = (kind, an) => {
    if (SIZE[kind]) return SIZE[kind]; const H = an.H, g = an.data.geo.attributes, A = g.pos4.array, bi = g.bi.array, bw = g.bw.array, B = an.rig.B, q = an.rig.q, k = H.half / 32767, n = A.length / 4, o = { w: 0, top: 0, front: -9, back: 9, low: 0, rest: 0 }, hd = [], mid = [B.hips, B.spine, B.chest]; let belly = 9;
    for (let i = 0; i < n; i++) { const x = A[i * 4] * k + H.mid[0], y = A[i * 4 + 1] * k + H.mid[1], z = A[i * 4 + 2] * k + H.mid[2]; o.w = Math.max(o.w, Math.abs(x)); o.top = Math.max(o.top, y); o.front = Math.max(o.front, z); o.back = Math.min(o.back, z); let b = 0, m = 0; for (let j = 0; j < 4; j++) if (bw[i * 4 + j] > m) { m = bw[i * 4 + j]; b = bi[i * 4 + j]; } if (mid.includes(b) && m > 150) belly = Math.min(belly, y); if (b === B.head && m > 190) hd.push(x, y, z); }
    if (!an.rig.g.bird && !an.rig.g.roo && belly < 9) { o.low = clamp(belly + .02, 0, .8 * q[B.hips * 3 + 1]); const rig = new TT.Rig(H), d = B.head * 12; for (let a = 0; a <= 1.2; a += .08) { rig.pose(0, { lie: 1, low: o.low, rest: a, still: 1 }); const M = rig.P; let lo = 9; for (let i = 0; i < hd.length; i += 3) lo = Math.min(lo, M[d + 4] * hd[i] + M[d + 5] * hd[i + 1] + M[d + 6] * hd[i + 2] + M[d + 7]); o.rest = a; if (lo < .015) break; } }
    return SIZE[kind] = o;
  };
  class Studio {
    constructor() { this.R = []; this.t = 0; this.sel = -1; this.photo = 1; this.mixed = 1; }
    async load(o) {
      const V = G.V; TT.In.on = false; this.wide = o.view.w > o.view.h; this.lens = new P.Lens(o.view); this.lens.floor = (x, z) => { const T = this.T, c = this.c, dx = x - c.x, dz = z - c.z, f = c.f; return TT.sidePos(T, V.W, S0 + dx * sin(f) + dz * cos(f), -dx * cos(f) + dz * sin(f), this.o || (this.o = {})).y; }; this.lens.take(S0 - 12); V.cast([]); V.me = 0;
      await this.place(o.world, o.night, 1); await Promise.all(o.kinds.map(k => this.add(k, 1))); this.arrange(1); this.settle();
    }
    /* another place around the same animals */
    async place(w, night, first) {
      const V = G.V, A = await G.world(w), q = P.SETS[w]; this.world = w; this.night = night ? 1 : 0; const T = this.T = P.setUp(A, q, this.night), c = this.c = T.pos(S0, 0, 0, {}); c.f = T.val(T.yaw, S0); this.sun = q.sun; const L = this.lens; L.head = c.f; Object.assign(L.home, { yaw: q.yaw || 0, pit: q.pit || .09, zoom: 1 }); L.back(); Object.assign(L.at, L.home); V.off[0] = V.off[1] = 0; if (!first) { this.arrange(1); this.settle(); }
    }
    has(k) { return this.R.some(r => r.kind === k); }
    async add(kind, quiet) {
      const [an] = await Promise.all([TT.Files.animal(kind, St.coat(kind)), TT.Files.wear(kind).catch(() => {})]); if (this.gone || this.has(kind) || this.R.length >= 4) return; const V = G.V, r = new TT.Runner({ kind, coat: an.coat, s: S0, x: 0 }); r.id = this.R.length; r.show = { turn: PI, look: [0, 0], happy: 0, y: 0 }; r.more = { cock: 0, lie: 0, rest: 0, paw: 0, tip: 0, slow: 1 }; r.t = R() * 9; r.pose = 'stand';
      const a = V.join(Object.assign({}, an, { shells: 24 })), g = a.an.rig.g; a.r = r; r.actor = a; r.size = sizeOf(kind, a.an); r.bird = !!g.bird; r.roo = !!g.roo; TT.dressUp(a, kind, St.wear(kind)); this.R.push(r); this.rig(r); if (!quiet) { r.fresh = 1; r.in = .55; } return r;
    }
    /* poses that a race does not know go in between the actor and its bones */
    rig(r) {
      const a = r.actor, an = a.an, L = this.lens, self = this, m = r.more; an.pose = (dt, s) => { s.cock = m.cock; s.lie = r.bird || r.roo ? 0 : m.lie; s.low = r.size.low; s.fold = HOOF[r.kind]; s.rest = m.rest * r.size.rest; s.paw = m.paw > .02 ? m.paw : 0; s.pawSide = r.x > .1 ? -1 : 1; s.gaze = r.gaze; s.slide = r.kind === 'penguin' ? m.lie : 0; if (m.tip) { a.root.rotation.x += m.tip; a.root.position.y -= m.tip * .1; } an.rig.pose(dt * m.slow, s); };
      a.detail = function (d, k, me, posed) { if (L.big && !L.big.light) { this.an.setLod(0); if (this.shells !== 24) { this.shells = 24; this.an.setShells(24); } } else TT.Actor.prototype.detail.call(this, d, k, self.R.length < 3 || !!(L.big && L.big.light), posed); };
    }
    drop(kind) { const i = this.R.findIndex(r => r.kind === kind); if (i < 0) return; const r = this.R[i]; G.V.part(r.actor); this.R.splice(i, 1); this.R.forEach((q, j) => { q.id = j; }); this.sel = -1; this.arrange(); }
    /* everybody the same, only the chosen one, or (no name) everybody something else */
    pose(name) { this.mixed = name ? 0 : 1; if (name) for (const [i, r] of this.R.entries()) if (this.sel < 0 || this.sel === i) { r.pose = name; r.pt = 0; } this.arrange(); }
    /* who stands where: the small ones in front, side by side and close together, like for a photo with friends */
    arrange(now) {
      const L = this.R.slice().sort((a, b) => a.size.top - b.size.top || a.id - b.id), n = L.length, por = !this.wide, V = G.V; if (!n) return; let F = L, B = []; if (n === 3) { F = por ? L.slice(0, 2) : [L[0], L[2], L[1]]; B = por ? L.slice(2) : []; } if (n === 4) { F = por ? L.slice(0, 2) : [L[2], L[0], L[1], L[3]]; B = por ? L.slice(2) : []; }
      const mix = n === 1 ? ['stand'] : n === 2 ? ['sit', 'stand'] : n === 3 ? por ? ['sit', 'lie', 'stand'] : ['sit', 'lie', 'stand'] : por ? ['lie', 'sit', 'stand', 'tilt'] : ['stand', 'lie', 'sit', 'stand']; if (this.mixed) F.concat(B).forEach((r, i) => { r.pose = mix[i]; });
      const side = (r, i, m) => { const t = POSE[r.pose].turn; return n === 1 ? -t : (i < (m - 1) / 2 ? 1 : i > (m - 1) / 2 ? -1 : -.5) * t; }, edge = r => { const q = r.size, p = POSE[r.pose], c = cos(r.face), s = sin(r.face), k = p.sit ? .55 : 1; let lo = 9, hi = -9; for (const x of [-q.w, q.w]) for (const z of [q.back * k * (r.bird ? .8 : 1), q.front * k]) { const v = (x * c + z * s) * SC * .94; lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; };
      let lo = 9, hi = -9, tall = 0; const row = (Q, back, gap) => { let at = 0; const E = Q.map((r, i) => { r.face = side(r, i, Q.length); const e = edge(r), x = at - e[0]; at = x + e[1] + gap; return [r, x, e]; }), mid = (at - gap) / 2; for (const [r, x, e] of E) { r.at = [x - mid, back]; lo = Math.min(lo, r.at[0] + e[0]); hi = Math.max(hi, r.at[0] + e[1]); } };
      row(F, 0, n > 2 ? por ? -.04 : -.17 : -.10); if (B.length) { const w = Math.max(...F.map(r => Math.abs(r.at[0]))); row(B, .82, B.length > 1 ? .10 : 0); if (B.length > 1) B.forEach((r, i) => { r.at[0] = (i ? 1 : -1) * Math.max(Math.abs(r.at[0]), w + .30); lo = Math.min(lo, r.at[0] - r.size.w * SC); hi = Math.max(hi, r.at[0] + r.size.w * SC); }); }
      if (n > 2 && !por) F.forEach((r, i) => { r.at[1] = i > 0 && i < n - 1 ? -.22 : .22; });
      for (const r of this.R) { const p = POSE[r.pose], h = r.size.top * SC * (p.lie ? .74 : 1) + (p.y || 0) * .55 + r.at[1] * .12; tall = Math.max(tall, h); if (now || r.fresh) { r.x = r.px = r.at[0]; r.s = r.ps = S0 + r.at[1]; r.fresh = 0; } }
      const wide = Math.max(hi - lo, .8), a = (this.lens.view || { w: 3, h: 4 }), asp = a.w / a.h, H = Math.max(tall / .60, (wide + (n > 2 ? .30 : .46)) / asp), up = n === 1 ? this.R[0] : null, L2 = this.lens; L2.need = [H * asp, H]; this.goal = { y: clamp(.28 * H, tall * .55, tall * .98) + (up && POSE[up.pose].y ? .14 : 0), x: (lo + hi) / 2, z: B.length ? .35 : .05 }; L2.rad = Math.max(wide / 2, .55) * .8; if (now) this.aim(1);
    }
    /* the middle of the picture glides to where the animals are */
    aim(k) { const g = this.goal, f = this.lens.f, c = this.c, q = this.g || (this.g = { x: g.x, y: g.y, z: g.z, h: this.lens.need[1] }); for (const i in g) q[i] = lerp(q[i], g[i], k);
      /* the closer, the more the picture is about the face of the chosen animal (or of the only one) */
      const n = clamp((1 - this.lens.at.zoom) / .5, 0, 1), r = this.R[this.sel] || (this.R.length === 1 ? this.R[0] : null), h = r ? { x: r.x + sin(r.face) * -.10, y: r.size.top * SC * (POSE[r.pose].lie ? r.bird ? .8 : .52 : .74) + (r.show.y || 0), z: r.s - S0 } : { x: q.x, y: q.y * 1.12, z: q.z }, x = lerp(q.x, h.x, n), z = lerp(q.z, h.z, n);
      f.x = c.x - cos(c.f) * x + sin(c.f) * z; f.z = c.z + sin(c.f) * x + cos(c.f) * z; f.y = c.y + lerp(q.y, h.y, n); }
    act(r, dt) {
      const q = r.show, p = POSE[r.pose], m = r.more, a = r.actor, k = 6, to = (o, n, v, s) => { o[n] = damp(o[n] || 0, v || 0, s || k, dt); if (Math.abs(o[n]) < .004 && !v) o[n] = 0; }; r.t += dt; r.ps = r.s; r.px = r.x; r.x = damp(r.x, r.at[0], 5, dt); r.s = damp(r.s, S0 + r.at[1], 5, dt);
      const sit = p.sit || (p.lie && (r.bird && r.kind !== 'penguin' || r.roo) ? 1 : 0), yn = p.mouth ? .82 + .18 * sin(r.t * 1.3) : 0; to(q, 'sit', sit); to(q, 'happy', r.bird || r.roo ? (p.happy > .35 ? 1 : 0) : Math.max(p.happy || 0, .15)); to(q, 'pant', p.pant); to(q, 'v', p.v, 5); to(q, 'mouth', (p.mouth || 0) * yn); to(m, 'cock', (p.cock || 0) * (r.x > .1 ? -1 : 1) * (1 + .06 * sin(r.t * 1.1))); to(m, 'lie', p.lie); to(m, 'rest', p.rest, 4); to(m, 'paw', p.paw); to(m, 'tip', p.tip); m.slow = damp(m.slow, p.slow || 1, 5, dt); q.wag = p.wag; r.e = damp(r.e || 0, p.eyes || 0, 5, dt); q.eyes = r.e > .02 ? r.e : undefined; r.vy = p.vy || 0;
      if (r.in > 0) { r.in = Math.max(0, r.in - dt * 2.4); if (!r.in) { r.actor.ps.kick = 9; if (G.V.dust) G.V.dust({ x: a.wx, y: a.wy + .04, z: a.wz }, 6, { k: 1 }); } } q.y = damp(q.y, (p.y || 0) * (1 + .07 * sin(r.t * 1.5)), 5, dt); if (!p.y && q.y < .02) q.y = 0; if (r.in > 0) q.y = Math.max(q.y, r.in * r.in * 3.4);
      q.turn = r.turn = damp(r.turn === undefined ? PI + r.face : r.turn, PI + r.face, 5, dt);
      /* the head follows the camera as far as a neck can turn, the eyes go on a little further */
      const c = G.V.cam.position, hd = this.c.f + q.turn, S = r.size, hx = (a.wx || 0) + sin(hd) * .3, hz = (a.wz || 0) + cos(hd) * .3, hy = (a.wy || 0) + S.top * SC * .82 * (1 - .5 * m.lie) + q.y, ya = wrap(Math.atan2(c.x - hx, c.z - hz) - hd), pi = -Math.atan2(c.y - hy, Math.hypot(c.x - hx, c.z - hz) + .2), lim = r.bird ? 1.5 : 1.38, f = 1 - (p.calm || 0), y1 = clamp(ya, -lim, lim) * f, p1 = clamp(pi, -.7, .45) * f + (p.look || 0) * (r.bird ? .8 : 1); q.look = [y1 + (p.lie ? 0 : .03 * sin(r.t * .7)), p1]; const gz = r.gaze || (r.gaze = [0, 0]); gz[0] = clamp(wrap(ya - y1), -.42, .42) * f; gz[1] = clamp(-(pi - clamp(pi, -.7, .45)), -.3, .3);
    }
    frame(dt) { if (this.gone || !this.R.length) return; this.t += dt; if (dt) { for (const r of this.R) this.act(r, dt); this.aim(1 - Math.exp(-5 * dt)); } G.V.frame(null, 1, dt, { runners: this.R }); }
    /* lets some time pass without drawing, so that nobody is seen getting into place */
    settle() { const V = G.V, r = V.render; V.render = () => {}; for (let i = 0; i < 36; i++) this.frame(1 / 20); V.render = r; }
    /* nobody blinks in the photo */
    ready() { for (const r of this.R) r.actor.an.rig.blinkT = -1; }
    leave() { if (this.gone) return; this.gone = 1; if (this.page) this.page.gone(); this.lens.give(); G.V.cast([]); }
    fit() { if (this.page) this.page.fit(); }
  }
  P.Studio = Studio;
})();
