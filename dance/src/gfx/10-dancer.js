/* The dancers: reads assets/dancer-<id>.*, moves the bones, lets hair and cloth swing, draws them like a cartoon. The files are made by dev/dancer/convert.py. */
(function () {
  'use strict';
  const HUM = 22, FN = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'], CAT = ['skin', 'hair', 'top', 'bottom', 'shoes', 'eyes', 'fixed', 'tips'];
  const { sin, cos, sqrt, abs, min, max, acos, exp } = Math;
  /* ---- turns as (x,y,z,w) in flat arrays */
  const qmul = (o, i, a, j, b, k) => { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3]; o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; };
  const V = [0, 0, 0], rot = (q, i, x, y, z) => { const qx = q[i], qy = q[i + 1], qz = q[i + 2], qw = q[i + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); V[0] = x + qw * tx + qy * tz - qz * ty; V[1] = y + qw * ty + qz * tx - qx * tz; V[2] = z + qw * tz + qx * ty - qy * tx; };
  /* q -> the part of the turn about the axis a (twist) in t, the rest (swing) in s: q = s * t */
  const T4 = new Float32Array(4), S4 = new Float32Array(4), H4 = new Float32Array(4), I4 = new Float32Array([0, 0, 0, 1]);
  const split = (q, i, ax, ay, az) => { const d = q[i] * ax + q[i + 1] * ay + q[i + 2] * az; let w = q[i + 3], n = sqrt(d * d + w * w); if (n < 1e-6) { T4[0] = T4[1] = T4[2] = 0; T4[3] = 1; } else { n = (w < 0 ? -1 : 1) / n; T4[0] = ax * d * n; T4[1] = ay * d * n; T4[2] = az * d * n; T4[3] = w * n; } H4[0] = -T4[0]; H4[1] = -T4[1]; H4[2] = -T4[2]; H4[3] = T4[3]; qmul(S4, 0, q, i, H4, 0); };
  const half = (o, q, i) => { let s = q[i + 3] < 0 ? -1 : 1, x = q[i] * s, y = q[i + 1] * s, z = q[i + 2] * s, w = q[i + 3] * s + 1, n = 1 / sqrt(x * x + y * y + z * z + w * w); o[0] = x * n; o[1] = y * n; o[2] = z * n; o[3] = w * n; };

  /* ---- shapes of the hand: how far each finger bends (radians: first, second, third joint) and how far it spreads */
  const HANDS = {
    relax: { Thumb: [.1, .15, .1, .15], Index: [.22, .3, .2, .05], Middle: [.3, .38, .25, 0], Ring: [.36, .42, .28, -.03], Little: [.4, .45, .3, -.08] },
    open: { Thumb: [-.1, 0, 0, .45], Index: [-.05, .04, .02, .16], Middle: [-.04, .04, .02, .02], Ring: [-.03, .05, .03, -.12], Little: [0, .06, .04, -.28] },
    fist: { Thumb: [.75, .7, .75, -.35], Index: [1.35, 1.6, 1.05, 0], Middle: [1.4, 1.62, 1.05, 0], Ring: [1.42, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] },
    point: { Thumb: [.7, .7, .6, -.3], Index: [-.02, .03, .02, .02], Middle: [1.4, 1.62, 1.05, 0], Ring: [1.42, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] },
    peace: { Thumb: [.75, .8, .7, -.35], Index: [-.03, .03, .02, .2], Middle: [-.02, .03, .02, -.16], Ring: [1.4, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] },
    heart: { Thumb: [.25, .1, .1, -.1], Index: [.75, .55, .35, .02], Middle: [1.35, 1.6, 1, 0], Ring: [1.42, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] },
    thumb: { Thumb: [-.35, -.1, -.15, .35], Index: [1.35, 1.6, 1.05, 0], Middle: [1.4, 1.62, 1.05, 0], Ring: [1.42, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] }
  };
  const HQ = {}; { const e = new THREE.Euler(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new THREE.Vector3();
    for (const n in HANDS) { const L = new Float32Array(60), R = new Float32Array(60);
      for (let f = 0; f < 5; f++) { const h = HANDS[n][FN[f]]; for (let j = 0; j < 3; j++) { for (const [A, s] of [[L, 1], [R, -1]]) {
        if (f) q.setFromEuler(e.set(0, j ? 0 : -h[3] * s, -h[j] * s, 'YZX')); else { q.setFromAxisAngle(v.set(.35, .75 * s, -.55 * s).normalize(), -h[j] * -1 * (s > 0 ? -1 : -1)); if (!j) q.premultiply(q2.setFromAxisAngle(v.set(0, 1, 0), -h[3] * s)); }
        q.toArray(A, (f * 3 + j) * 4); } } }
      HQ[n] = [L, R]; } }

  const OPEN = { a: .55, i: .7, u: .65, e: .6, o: .55 };   // how far each vowel opens at most

  /* ---- drawing */
  const LIGHT = /* glsl */`uniform vec3 uKey, uFill, uRim, uDir; uniform float uGlow;
    vec3 rich(vec3 c, float k) { float g = dot(c, vec3(.3, .59, .11)); return max(vec3(0.), mix(vec3(g), c, k)); }
    /* two soft steps: light, shade, and a little deeper shade where little light gets in */
    vec3 toon(vec3 base, vec3 shadeTone, float ndl, float open, out float lit) { float k = ndl * .5 + .5 + (open - .82) * .55; lit = smoothstep(.47, .545, k); float deep = smoothstep(.16, .3, k); vec3 sh = rich(base, 1.18) * shadeTone; sh *= mix(vec3(.74, .7, .86), vec3(1.), deep); return mix(sh * uFill, base * uKey, lit); }`;
  const VERT = /* glsl */`precision highp float; precision highp int;
    uniform highp sampler2D uBones; uniform highp sampler2D uMorph; uniform vec4 uSc; uniform float uMi[6], uMw[6]; uniform vec2 uMd; uniform vec3 uCol[8], uShade[8];
    attribute vec4 pos4; attribute vec4 nor4; attribute vec4 cat; attribute vec4 ji; attribute vec4 jw;
    varying vec2 vUv; varying vec3 vN, vW, vTint, vTone; varying vec4 vC; varying vec3 vT;
    void place(out vec3 p, out vec3 n) { p = pos4.xyz * uSc.x + uSc.yzw; n = normalize(nor4.xyz);
      if (pos4.w >= 0.) { int id = int(pos4.w + .5), w = int(uMd.x), x = id % w, y = id / w, h = int(uMd.y); for (int k = 0; k < 6; k++) if (uMw[k] > .001) p += texelFetch(uMorph, ivec2(x, y + int(uMi[k]) * h), 0).xyz * uMw[k]; }
      vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.);
      for (int k = 0; k < 4; k++) if (jw[k] > 0.) { int j = int(ji[k] + .5) * 3; a += texelFetch(uBones, ivec2(j, 0), 0) * jw[k]; b += texelFetch(uBones, ivec2(j + 1, 0), 0) * jw[k]; c += texelFetch(uBones, ivec2(j + 2, 0), 0) * jw[k]; }
      vec4 q = vec4(p, 1.); p = vec3(dot(a, q), dot(b, q), dot(c, q)); n = normalize(vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n))); }`;
  const MAIN = VERT + /* glsl */`
    void main() { vec3 p, n; place(p, n); vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); vUv = uv; vC = cat / vec4(1., 255., 255., 255.); int c = int(cat.x + .5); vTint = uCol[c]; vTone = uShade[c]; vT = uCol[7]; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const LINE = VERT + /* glsl */`uniform float uPx;
    void main() { vec3 p, n; place(p, n); vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vUv = uv; vC = cat / vec4(1., 255., 255., 255.); int c = int(cat.x + .5); vTint = uCol[c]; vTone = uShade[c]; vT = uCol[7]; vec4 v = viewMatrix * w; vN = normalize(mat3(viewMatrix) * mat3(modelMatrix) * n);
      float d = max(.3, -v.z), t = min(uPx * d / projectionMatrix[1][1], .0042) * nor4.w * step(.02, nor4.w); v.xyz += normalize(vec3(vN.xy, vN.z * .4 - .15)) * t; v.z -= t * .6; gl_Position = projectionMatrix * v; if (nor4.w < .02) gl_Position = vec4(2., 2., 2., 1.); }`;
  const TINT = /* glsl */`precision highp float; uniform sampler2D map, uMask; uniform vec3 uCol[8]; varying vec2 vUv; varying vec3 vN, vW, vTint, vTone; varying vec4 vC; varying vec3 vT;
    vec4 paint(out vec3 m, out float hair, float solid) { vec4 t = texture2D(map, vUv); m = texture2D(uMask, vUv).rgb; hair = step(.5, vC.x) * step(vC.x, 1.5); vec3 tint = mix(vTint, vT, hair * smoothstep(.05, .95, vC.y)); float d = min(t.g * 1.17, 1.02); m.r = solid * clamp(2. - t.a * 2., 0., 1.);
      vec3 c = tint * d; c = mix(c, c * mix(tint / max(.02, max(tint.r, max(tint.g, tint.b))), vec3(1.), .35), (1. - smoothstep(.2, .85, d)) * .7); t.rgb = mix(t.rgb * mix(vec3(1.), uCol[0], vC.w), c, m.r); return t; }`;
  const FRAG = TINT + LIGHT + /* glsl */`uniform vec3 uHead, uHeadUp;
    void main() { vec3 m; float hair; vec4 t = paint(m, hair, 1.); if (t.a < .3) discard; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 E = normalize(cameraPosition - vW); float eye = max(step(4.5, vC.x) * step(vC.x, 5.5), step(6.5, vC.x)), lit; vec3 base = t.rgb; if (!gl_FrontFacing && vC.x > 1.5 && vC.x < 3.5) base *= vec3(.58, .54, .64);
      float ndl = dot(N, uDir), open = vC.z; vec3 tone = mix(vec3(.62, .58, .84), vTone, max(m.r, 0.)); tone = mix(tone, uCol[0] * 0. + vec3(.93, .73, .73), vC.w * (1. - m.r)); vec3 c = toon(base, tone, ndl, open, lit);
      /* a ring of light on the hair, round the head, broken up by the strands */
      if (hair > .5) { float y = dot(normalize(vW - uHead), uHeadUp) + (t.g - .72) * .5, k = smoothstep(.36, .42, y) * (1. - smoothstep(.50, .58, y)) * smoothstep(-.1, .6, dot(N, E)); c += (rich(base, 1.2) * 1.15 + .09) * uKey * k * (.14 + .46 * lit) * smoothstep(.3, .8, open); }
      /* gloss for leather, metal, rubber */
      if (m.b > .02) { float s = dot(N, normalize(uDir + E)) + (t.g - .9) * .12; c += (smoothstep(.978, .986, s) * .3 + smoothstep(.75, 1., s) * .06) * m.b * uKey * mix(vec3(1.), base, .35); }
      float f = 1. - max(0., dot(N, E)), r = smoothstep(.62, .8, f + (dot(N, uDir) - .2) * .05) * smoothstep(-.55, .35, dot(N, normalize(-uDir * vec3(1., 0., 1.) + vec3(0., .55, 0.)))); c += uRim * r * mix(vec3(1.), base, .35) * open * (1. - eye) * mix(1., .55, vC.w * (1. - m.r));
      c = mix(c, base * mix(vec3(1.), uKey, .35), eye); c = mix(c, base * uGlow, m.g); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`;
  const FACE = TINT + LIGHT + /* glsl */`void main() { vec3 m; float hair; vec4 t = paint(m, hair, 0.); if (t.a < .02) discard; gl_FragColor = vec4(t.rgb * mix(vec3(1.), uKey, .35), t.a);
      #include <colorspace_fragment>
    }`;
  const INK = TINT + LIGHT + /* glsl */`void main() { vec3 m; float hair; vec4 t = paint(m, hair, 1.); if (t.a < .3) discard; vec3 c = rich(t.rgb, 1.35) * mix(vec3(.2, .16, .26), vec3(.42, .17, .16), vC.w * (1. - m.r)); gl_FragColor = vec4(mix(c * (uKey * .5 + .5), t.rgb * uGlow * .5, m.g), 1.);
      #include <colorspace_fragment>
    }`;

  /* ---- files */
  const TY = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array }, stock = {};
  const tex = (im, srgb) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = srgb ? 4 : 1; t.needsUpdate = true; return t; };
  /* fit: one of the dancer's other outfits (DN.DANCERS[…].fits), files dancer-<id>-<fit>.*; an unknown one is the usual one */
  const fitOf = (id, fit) => { const d = DN.DANCERS.find(d => d.id === id); return fit && d && (d.fits || []).some(f => f.id === fit) ? id + '-' + fit : id; };
  /* at most KEEP loaded figures: the ones asked for longest ago that nobody wears go (from the graphics card too; whoever still holds one can go on using it, three.js sends it again) */
  const KEEP = 8, info = {}; let clock = 0;
  const free = a => { a.geo.forEach(g => g.dispose()); a.map.dispose(); a.mask.dispose(); a.morph.dispose(); };
  const trim = () => { const all = Object.keys(info); let n = all.length - KEEP; if (n > 0) for (const k of all.filter(k => info[k].a && !info[k].a.users && info[k].at !== clock).sort((a, b) => info[a].at - info[b].at)) { if (n-- <= 0) break; free(info[k].a); for (const e of ['.bin', '.webp', '-m.webp']) DN.Files.drop('dancer-' + k + e); delete info[k]; delete stock[k]; } };
  const load = (id, fit) => { const key = fitOf(id, fit), I = info[key] || (info[key] = { a: null }); I.at = ++clock; return stock[key] || (stock[key] = (async () => {
    const [b, c, m] = await Promise.all([DN.Files.bin(`dancer-${key}.bin`), DN.Files.image(`dancer-${key}.webp`), DN.Files.image(`dancer-${key}-m.webp`)]);
    const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), arr = k => { const [t, o, c] = h.a[k]; return new TY[t](b, 4 + n + o, c); };
    const at = (k, s, z) => new THREE.BufferAttribute(arr(k), s, z), idx = new THREE.BufferAttribute(arr('idx'), 1), geo = [];
    const A = { position: at('pos', 4, false), pos4: null, nor4: at('nor', 4, true), uv: at('uv', 2, true), ji: at('ji', 4, false), jw: at('jw', 4, true) }; A.pos4 = A.position;
    { const s = arr('cat'), f = new Uint8Array(s.length); f.set(s); A.cat = new THREE.BufferAttribute(f, 4, false); }
    for (const d of h.draw) for (const k of ['solid', 'line']) { const g = new THREE.BufferGeometry(); for (const a in A) if (a !== 'position') g.setAttribute(a, A[a]); g.setIndex(idx); g.setDrawRange(...d[k]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h.top / 2, 0), h.top); g.userData = { tris: d[k][1] / 3 }; geo.push(g); }
    /* the moving points of the face: one block of rows for every expression */
    const W = 256, rows = Math.max(1, Math.ceil(h.nm / W)), names = Object.keys(h.morph), M = new Float32Array(W * rows * names.length * 4), mi = arr('mi'), mv = arr('mv');
    names.forEach((k, r) => { const [o, c, s] = h.morph[k]; for (let i = o; i < o + c; i++) { const q = (r * rows * W + mi[i]) * 4; for (let a = 0; a < 3; a++) M[q + a] = mv[i * 3 + a] / 127 * s; } });
    const mt = new THREE.DataTexture(M, W, rows * names.length, THREE.RGBAFormat, THREE.FloatType); mt.needsUpdate = true;
    const a = { id, key, fit: key === id ? '' : fit, users: 0, h, geo, map: tex(c, true), mask: tex(m, false), morph: mt, rows, names, info: Object.assign({}, DN.DANCERS.find(d => d.id === id), { parts: DN.partsOf ? DN.partsOf(id, fit) : {} }) }; I.a = a; trim(); return a;
  })().catch(e => { delete stock[key]; delete info[key]; throw e; })); };

  /* ---- colours: the shade of a colour is deeper and turned a little to violet */
  const col = c => new THREE.Color(c), LUM = c => c.r * .3 + c.g * .59 + c.b * .11;
  const toneOf = (c, k) => { const l = LUM(c), light = DN.smooth((l - .25) / .6); return k === 0 ? new THREE.Color(.93, .73, .73) : new THREE.Color(.52, .47, .74).lerp(new THREE.Color(.74, .71, .88), light).lerp(new THREE.Color(.84, .58, .5), DN.smooth((c.r - c.b) * 1.5) * light); };

  const STEP = 1 / 90;
  class Dancer {
    constructor(asset, look) {
      const h = asset.h; this.asset = asset; asset.users++; this.id = asset.id; this.info = asset.info; this.height = h.top; this.group = new THREE.Group(); this.group.name = 'dancer ' + asset.id; this.head = new THREE.Vector3();
      const B = h.bones, n = this.n = B.length, all = this.all = n + h.near.length + h.half.length; this.par = Int16Array.from(B, b => b[1]); this.rest = new Float32Array(n * 3); B.forEach((b, i) => this.rest.set(b.slice(2), i * 3));
      this.names = {}; B.forEach((b, i) => { this.names[b[0]] = i; }); this.q = new Float32Array(n * 4); for (let i = 0; i < n; i++) this.q[i * 4 + 3] = 1; this.Q = this.q.slice(); this.X = new Float32Array(n * 3); this.hip = [0, 0, 0]; this.hipH = this.rest[1];
      this.nearOf = new Int16Array(n).fill(-1); h.near.forEach((b, i) => { this.nearOf[b] = i; }); this.nq = new Float32Array(h.near.length * 4);
      const kid = { UpperArm: 'LowerArm', LowerArm: 'Hand', UpperLeg: 'LowerLeg' }; this.axis = h.near.map(b => { const s = B[b][0], e = this.names[s.replace(/(UpperArm|LowerArm|UpperLeg)$/, m => kid[m])], v = [0, 1, 2].map(k => this.rest[e * 3 + k] - this.rest[b * 3 + k]), l = Math.hypot(...v); return v.map(x => x / l); });
      this.bt = new Float32Array(all * 12); this.btex = new THREE.DataTexture(this.bt, all * 3, 1, THREE.RGBAFormat, THREE.FloatType); this.hand = [HQ.relax[0].slice(), HQ.relax[1].slice()]; this.handT = [HQ.relax[0], HQ.relax[1]];
      this.fw = {}; for (const k of asset.names) this.fw[k] = 0; this.ft = { ...this.fw }; this.blinkT = 1 + Math.random() * 3; this.blink = 0;
      const c8 = () => Array.from({ length: 8 }, () => new THREE.Color(1, 1, 1)); this.sh = { uBones: { value: this.btex }, uMorph: { value: asset.morph }, uSc: { value: new THREE.Vector4(...h.sc) }, uMi: { value: new Float32Array(6) }, uMw: { value: new Float32Array(6) }, uMd: { value: new THREE.Vector2(256, asset.rows) }, uCol: { value: c8() }, uShade: { value: c8() }, map: { value: asset.map }, uMask: { value: asset.mask }, uKey: { value: col('#ffffff') }, uFill: { value: col('#ffffff') }, uRim: { value: new THREE.Color(.5, .5, .6) }, uDir: { value: new THREE.Vector3(.35, .55, .75).normalize() }, uGlow: { value: 1.25 }, uHead: { value: new THREE.Vector3() }, uPx: { value: .0026 }, uHeadUp: { value: new THREE.Vector3(0, 1, 0) } };
      this.sh.uSc.value.x /= 32767; const mk = (vertexShader, fragmentShader, o) => new THREE.ShaderMaterial({ uniforms: this.sh, vertexShader, fragmentShader, toneMapped: false, ...o });
      this.mats = { solid: mk(MAIN, FRAG, { side: THREE.DoubleSide }), line: mk(MAIN, FACE, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), ink: mk(LINE, INK, { side: THREE.BackSide }) };
      const mesh = (g, m, o) => { const x = new THREE.Mesh(asset.geo[g], m); x.frustumCulled = false; x.renderOrder = o; this.group.add(x); return x; }; this.solid = mesh(0, this.mats.solid, 0); this.ink = mesh(0, this.mats.ink, 1); this.line = mesh(1, this.mats.line, 2);
      this.springs(); this.acc = {}; this.look(look || {}); this.quality(2); this.pose({ q: null, hip: [0, 0, 0], hands: ['relax', 'relax'], face: {} }); this.time = 0; this.reset();
    }
    /* ---- colours and things worn: {hair, tips, top, bottom, shoes, eyes: '#rrggbb', skinTone, acc: [ids]} */
    look(o) { const p = this.colors = { ...this.info.parts, ...this.colors, ...o }; const C = this.sh.uCol.value, S = this.sh.uShade.value; CAT.forEach((k, i) => { const v = k === 'skin' ? p.skinTone : k === 'tips' ? p.tips || p.hair : p[k]; C[i].set(v || '#ffffff'); S[i].copy(toneOf(C[i], i)); }); if (o.acc) this.wear(o.acc); return this; }
    light(o) { const s = this.sh; if (o.key !== undefined) s.uKey.value.set(o.key); if (o.fill !== undefined) s.uFill.value.set(o.fill); if (o.rim !== undefined) s.uRim.value.set(o.rim); if (o.dir) (o.dir.isVector3 ? s.uDir.value.copy(o.dir) : s.uDir.value.set(...o.dir)).normalize(); if (o.glow !== undefined) s.uGlow.value = o.glow; return this; }
    /* 0 light figure, no outline; 1 light figure with outline; 2 full figure with outline */
    quality(q) { this.ql = q; const l = q < 2 ? 1 : 0, g = this.asset.geo; this.solid.geometry = g[l * 2]; this.ink.geometry = g[l * 2]; this.line.geometry = g[l * 2 + 1]; this.ink.visible = q > 0; for (const k in this.acc) this.acc[k].forEach(m => { if (m.userData.ink) m.visible = q > 0; }); return this; }
    get triangles() { return this.solid.geometry.userData.tris * (this.ink.visible ? 2 : 1) + this.line.geometry.userData.tris; }

    pose(P) { if (P.q) for (let i = 0; i < HUM * 4; i++) this.q[i] = P.q[i]; for (let i = 0; i < 3; i++) this.hip[i] = P.hip ? P.hip[i] : 0; if (P.hands) for (let s = 0; s < 2; s++) this.handT[s] = (HQ[P.hands[s]] || HQ.relax)[s]; for (const k in this.ft) this.ft[k] = P.face && P.face[k] || 0; return this; }
    bones() {
      const { q, Q, X, rest, par, n, nearOf, nq, bt } = this;
      for (let i = 0; i < n; i++) { const p = par[i]; if (p < 0) { for (let k = 0; k < 4; k++) Q[k] = q[k]; for (let k = 0; k < 3; k++) X[k] = rest[k] + this.hip[k] * this.hipH; continue; }
        if (i >= HUM + 30) continue; qmul(Q, i * 4, Q, p * 4, q, i * 4); rot(Q, p * 4, rest[i * 3] - rest[p * 3], rest[i * 3 + 1] - rest[p * 3 + 1], rest[i * 3 + 2] - rest[p * 3 + 2]); X[i * 3] = X[p * 3] + V[0]; X[i * 3 + 1] = X[p * 3 + 1] + V[1]; X[i * 3 + 2] = X[p * 3 + 2] + V[2]; }
    }
    row(k, Q, i, b) { const { bt, rest, X } = this, x = Q[i], y = Q[i + 1], z = Q[i + 2], w = Q[i + 3], o = k * 12, m0 = 1 - 2 * (y * y + z * z), m1 = 2 * (x * y - z * w), m2 = 2 * (x * z + y * w), m3 = 2 * (x * y + z * w), m4 = 1 - 2 * (x * x + z * z), m5 = 2 * (y * z - x * w), m6 = 2 * (x * z - y * w), m7 = 2 * (y * z + x * w), m8 = 1 - 2 * (x * x + y * y), a = rest[b * 3], c = rest[b * 3 + 1], d = rest[b * 3 + 2];
      bt[o] = m0; bt[o + 1] = m1; bt[o + 2] = m2; bt[o + 3] = X[b * 3] - m0 * a - m1 * c - m2 * d; bt[o + 4] = m3; bt[o + 5] = m4; bt[o + 6] = m5; bt[o + 7] = X[b * 3 + 1] - m3 * a - m4 * c - m5 * d; bt[o + 8] = m6; bt[o + 9] = m7; bt[o + 10] = m8; bt[o + 11] = X[b * 3 + 2] - m6 * a - m7 * c - m8 * d; }
    skin() {
      const { q, Q, par, n, nearOf, nq, axis } = this, h = this.asset.h, tmp = this._t || (this._t = new Float32Array(8));
      for (let i = 0; i < n; i++) this.row(i, Q, i * 4, i);
      h.near.forEach((b, i) => { const a = axis[i], p = par[b]; split(q, b * 4, ...a); qmul(nq, i * 4, Q, p * 4, S4, 0); this.row(n + i, nq, i * 4, b); });
      /* the forearm follows the turn of the hand towards the wrist */
      for (const s of ['left', 'right']) { const la = this.names[s + 'LowerArm'], hd = this.names[s + 'Hand'], a = axis[nearOf[la]]; split(q, hd * 4, ...a); qmul(tmp, 0, Q, la * 4, T4, 0); this.row(la, tmp, 0, la); half(H4, S4, 0); qmul(tmp, 4, tmp, 0, H4, 0); this.row(n + h.near.length + h.half.indexOf(hd), tmp, 4, hd); }
      h.half.forEach((b, i) => { const p = par[b]; if (/Hand$/.test(h.bones[b][0])) return; if (nearOf[b] >= 0) { split(q, b * 4, ...axis[nearOf[b]]); half(H4, S4, 0); } else half(H4, q, b * 4); qmul(tmp, 0, Q, p * 4, H4, 0); this.row(n + h.near.length + i, tmp, 0, b); });
      this.btex.needsUpdate = true;
    }

    /* ---- hair, strings, skirts: points on sticks (verlet) that want to go back to their place, drag behind, and stay out of the body */
    springs() {
      const h = this.asset.h, N = this.names, r = this.rest; this.ch = []; for (const c of h.chains) c.b.forEach((b, k) => { const e = k + 1 < c.b.length ? [0, 1, 2].map(i => r[c.b[k + 1] * 3 + i]) : c.tail, v = e.map((x, i) => x - r[b * 3 + i]), l = Math.hypot(...v) || .01; this.ch.push({ b, p: this.par[b], d: v.map(x => x / l), l, cur: [0, 0, 0], pre: [0, 0, 0], c, k, last: k + 1 === c.b.length, r: c.r }); });
      const at = (b, x, y, z, R, e) => ({ b: N[b], o: [x - r[N[b] * 3], y - r[N[b] * 3 + 1], z - r[N[b] * 3 + 2]], r: R, w: [0, 0, 0], e }), J = b => [r[N[b] * 3], r[N[b] * 3 + 1], r[N[b] * 3 + 2]], hd = J('head'), nk = J('neck'), uc = J('upperChest'), ch = J('chest'), sp = J('spine'), hi = J('hips'), K = this.hipH; this.col = { hair: [], skirt: [], string: [] };
      const c = this.asset.info.body || {}, k = c.k || 1, head = at('head', hd[0], hd[1] + .085, hd[2] + .012, .092), neck = at('neck', nk[0], nk[1] + .03, nk[2] + .01, .05 * k), up = at('upperChest', uc[0], uc[1] + .05, uc[2] + .01, .1 * k), mid = at('chest', ch[0], ch[1] + .03, ch[2] + .02, .1 * k), sL = at('upperChest', uc[0] + .085 * k, uc[1] + .085, uc[2], .06 * k * (c.arm || 1)), sR = at('upperChest', uc[0] - .085 * k, uc[1] + .085, uc[2], .06 * k * (c.arm || 1));
      this.col.front = [neck]; this.col.hair = [neck, sL, sR, up, mid]; this.headCol = head; this.col.string = [up, mid, sL, sR]; const lim = [head, neck, up, mid, sL, sR];
      for (const s of ['left', 'right']) { const a = J(s + 'UpperArm'), b = J(s + 'LowerArm'), u = J(s + 'UpperLeg'), v = J(s + 'LowerLeg'), f = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t); for (const t of [.2, .7]) { const x = at(s + 'UpperArm', ...f(a, b, t), .045 * k * (t < .5 && c.arm || 1)); this.col.hair.push(x); lim.push(x); } for (const [t, R] of [[.06, .092], [.24, .088], [.44, .08], [.64, .072], [.86, .066]]) { const x = at(s + 'UpperLeg', ...f(u, v, t), R * (c.leg || 1)); this.col.skirt.push(x); lim.push(x); } }
      { const x = at('hips', hi[0], hi[1] - .03, hi[2] + .005, .125); this.col.skirt.push(x); lim.push(x); } this.lim = lim; this.col.tail = [head, ...this.col.hair]; for (const j of this.ch) if (j.c.kind === 'hair') { const o = j.b * 3, x = r[o] + j.d[0] * j.l - hd[0], y = r[o + 1] + j.d[1] * j.l - hd[1] - .085, z = r[o + 2] + j.d[2] * j.l - hd[2] - .012; j.free = Math.hypot(x, y, z) > .092 + j.r + .012; } this.gm = new THREE.Matrix4(); this.gq = new THREE.Quaternion(); this.gQ = new Float32Array(4); this.wq = new Float32Array(this.n * 4); this.wx = new Float32Array(this.n * 3); this.left = 0; this.last = null;
    }
    reset() { this.jump = true; return this; }
    world(b) { const { gQ, Q, X, wq, wx } = this; qmul(wq, b * 4, gQ, 0, Q, b * 4); const e = this.gm.elements, x = X[b * 3], y = X[b * 3 + 1], z = X[b * 3 + 2]; wx[b * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; wx[b * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; wx[b * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    swing(dt) {
      this.group.updateWorldMatrix(true, false); this.gm.copy(this.group.matrixWorld); this.group.getWorldQuaternion(this.gq); this.gq.toArray(this.gQ); const S = this.gm.getMaxScaleOnAxis(), { wq, wx, Q, X, rest, par, gQ } = this, tmp = this._s || (this._s = new Float32Array(8));
      for (let i = 0; i < HUM; i++) this.world(i); for (const c of this.lim) { rot(wq, c.b * 4, ...c.o); for (let k = 0; k < 3; k++) c.w[k] = wx[c.b * 3 + k] + V[k] * S; c.R = c.r * S; }
      const head = 5 * 3; if (this.last) { const d = Math.hypot(wx[head] - this.last[0], wx[head + 1] - this.last[1], wx[head + 2] - this.last[2]); if (d > .6 * S) this.jump = true; } this.last = [wx[head], wx[head + 1], wx[head + 2]];
      let n = 0; if (this.jump) { n = 24; this.left = 0; } else { this.left += min(dt, .1); n = Math.floor(this.left / STEP); this.left -= n * STEP; } const old = this.old || (this.old = new Float32Array(this.n * 7)), first = this.jump || !this.has; this.has = true;
      /* roots move in small even steps from where they were, so that slow pictures give the same swing */
      this.lift(S); const L = Math.max(1, n); for (let s = 0; s < L; s++) { const f = first ? 1 : (s + 1) / L, move = n > 0;
        for (const j of this.ch) { const { b, p, d, l, c } = j; if (!j.k) { for (let k = 0; k < 3; k++) wx[p * 3 + k] = first ? wx[p * 3 + k] : wx[p * 3 + k]; }
          /* stand of the root */ rot(wq, p * 4, (rest[b * 3] - rest[p * 3]) * S, (rest[b * 3 + 1] - rest[p * 3 + 1]) * S, (rest[b * 3 + 2] - rest[p * 3 + 2]) * S); const hx = wx[p * 3] + V[0], hy = wx[p * 3 + 1] + V[1], hz = wx[p * 3 + 2] + V[2]; let ox = hx, oy = hy, oz = hz; if (!j.k && !first && j.was) { ox = j.was[0] + (hx - j.was[0]) * f; oy = j.was[1] + (hy - j.was[1]) * f; oz = j.was[2] + (hz - j.was[2]) * f; }
          wx[b * 3] = ox; wx[b * 3 + 1] = oy; wx[b * 3 + 2] = oz; const D = j.aim || d; rot(wq, p * 4, D[0], D[1], D[2]); let dx = V[0], dy = V[1], dz = V[2]; const R = l * S; const u = j.cur, v = j.pre;
          if (first && !s) { u[0] = v[0] = ox + dx * R; u[1] = v[1] = oy + dy * R; u[2] = v[2] = oz + dz * R; }
          if (move) { const kd = exp(-(c.kind === 'skirt' ? 13 : c.dr || 4) * STEP), ks = (c.st || 60) * STEP * STEP, g = (c.g || 0) * STEP * STEP; let x = u[0] + (u[0] - v[0]) * kd, y = u[1] + (u[1] - v[1]) * kd - g * S, z = u[2] + (u[2] - v[2]) * kd; x += (ox + dx * R - x) * ks; y += (oy + dy * R - y) * ks; z += (oz + dz * R - z) * ks;
            const cl = j.free ? this.col.tail : this.col[c.kind] || this.col.hair; for (let i = 0; i < cl.length; i++) { const e = cl[i], ex = x - e.w[0], ey = y - e.w[1], ez = z - e.w[2], q = ex * ex + ey * ey + ez * ez, m = e.R + j.r * S; if (q < m * m && q > 1e-9) { const a = m / sqrt(q); x = e.w[0] + ex * a; y = e.w[1] + ey * a; z = e.w[2] + ez * a; } }
            let ax = x - ox, ay = y - oy, az = z - oz, a = R / (sqrt(ax * ax + ay * ay + az * az) || 1); ax *= a; ay *= a; az *= a; /* never bent further than lim from its place */ const cs = (ax * dx + ay * dy + az * dz) / R, lm = c.kind === 'skirt' ? (j.aim ? .975 : j.k ? .945 : .966) : j.k && c.lim2 !== undefined ? c.lim2 : c.lim === undefined ? -.1 : c.lim;   // skirts: 15 and 19 degrees, so 34 at most, away from rest or from the thigh they lie on
             if (cs < lm) { const px = ax / R - dx * cs, py = ay / R - dy * cs, pz = az / R - dz * cs, pl = sqrt(px * px + py * py + pz * pz) || 1, sn = sqrt(1 - lm * lm) / pl; ax = (dx * lm + px * sn) * R; ay = (dy * lm + py * sn) * R; az = (dz * lm + pz * sn) * R; }
            v[0] = u[0]; v[1] = u[1]; v[2] = u[2]; u[0] = ox + ax; u[1] = oy + ay; u[2] = oz + az; }
          if (j.aim) { rot(wq, p * 4, d[0], d[1], d[2]); dx = V[0]; dy = V[1]; dz = V[2]; }
          /* the turn that brings the stick there */ let tx = u[0] - ox, ty = u[1] - oy, tz = u[2] - oz, tl = 1 / (sqrt(tx * tx + ty * ty + tz * tz) || 1); tx *= tl; ty *= tl; tz *= tl; let w = 1 + dx * tx + dy * ty + dz * tz; tmp[0] = dy * tz - dz * ty; tmp[1] = dz * tx - dx * tz; tmp[2] = dx * ty - dy * tx; if (w < 1e-4) { w = 1e-4; tmp[0] = 1; } const nl = 1 / sqrt(tmp[0] * tmp[0] + tmp[1] * tmp[1] + tmp[2] * tmp[2] + w * w); tmp[0] *= nl; tmp[1] *= nl; tmp[2] *= nl; tmp[3] = w * nl; qmul(wq, b * 4, tmp, 0, wq, p * 4);
          if (s === L - 1 && !j.k) j.was = [hx, hy, hz]; } }
      this.jump = false; /* back into the room of the figure */ const inv = this.inv || (this.inv = new THREE.Matrix4()); inv.copy(this.gm).invert(); const e = inv.elements; H4[0] = -gQ[0]; H4[1] = -gQ[1]; H4[2] = -gQ[2]; H4[3] = gQ[3];
      for (const j of this.ch) { const b = j.b, x = wx[b * 3], y = wx[b * 3 + 1], z = wx[b * 3 + 2]; qmul(Q, b * 4, H4, 0, wq, b * 4); X[b * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; X[b * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; X[b * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    }
    /* cloth of a skirt lies on a raised thigh: turn the rest place of every line up to the thigh near it (all in the room of the hips) */
    lift() {
      const { Q, rest, names: N } = this; let any = false; for (const j of this.ch) if (j.c.kind === 'skirt') { any = true; break; } if (!any) return; const T = this.th || (this.th = [new Float32Array(3), new Float32Array(3)]), hq = [-Q[0], -Q[1], -Q[2], Q[3]], hip = N.hips * 3;
      ['left', 'right'].forEach((s, i) => { const u = N[s + 'UpperLeg'], k = N[s + 'LowerLeg'], q = [0, 0, 0, 0]; qmul(q, 0, hq, 0, Q, u * 4); const a = [0, 1, 2].map(e => rest[k * 3 + e] - rest[u * 3 + e]), l = Math.hypot(...a); rot(q, 0, a[0] / l, a[1] / l, a[2] / l); T[i].set(V); });
      let up = 0; for (const j of this.ch) { if (j.c.kind !== 'skirt') continue; const b = j.b * 3, d = j.d; if (!j.k) { const rx = rest[b] - rest[hip], rz = rest[b + 2] - rest[hip + 2], rl = Math.hypot(rx, rz) || 1, ox = rx / rl, oz = rz / rl; up = 0;
          for (let i = 0; i < 2; i++) { const t = T[i], h = Math.hypot(t[0], t[2]), u = N[(i ? 'right' : 'left') + 'UpperLeg'] * 3; if (h < .12) continue; const sx = rest[b] - rest[u], sz = rest[b + 2] - rest[u + 2], lat = (sx * t[2] - sz * t[0]) / h, on = (ox * t[0] + oz * t[2]) / h; if (on < .1) continue; const w = exp(-lat * lat / .02) * DN.smooth((on - .1) / .6), raise = Math.atan2(h * min(1, on + .15), -t[1]), a = raise * (j.c.up || .68) + .1 * DN.smooth(h * 1.6); up = min(1.5, max(up, a * w)); }
          j.R = [ox, oz]; }
        const R = j.k ? j.R = this._lr : (this._lr = j.R); const base = Math.atan2(d[0] * R[0] + d[2] * R[1], -d[1]), a = max(base, j.k ? up * .93 : up), sd = d[0] * -R[1] + d[2] * R[0]; j.aim = a > base + .001 ? (() => { const s = sin(a), c = cos(a), v = [R[0] * s - R[1] * sd, -c, R[1] * s + R[0] * sd], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; })() : null; }
    }
    face(dt) {
      const k = 1 - exp(-dt * 14), f = this.fw, t = this.ft; let shut = 0; for (const n in f) f[n] += (t[n] - f[n]) * k; this.blinkT -= dt; if (this.blinkT < 0) { if (this.blinkT < -.16) this.blinkT = Math.random() < .15 ? .12 : 1.6 + Math.random() * 3.6; else shut = sin(-this.blinkT / .16 * Math.PI); }
      const w = { ...f }; for (const n of ['a', 'i', 'u', 'e', 'o']) w[n] = min(1, Math.pow(max(0, w[n]), .62) * 1.12); for (const n of ['joy', 'fun']) w[n] = min(1, Math.pow(max(0, w[n]), .75) * 1.05);   // small amounts still show from far
       w.blink = max(w.blink, shut * (1 - min(1, w.joy * 1.2 + w.sorrow * .3))); const mouth = w.a + w.i + w.u + w.e + w.o, big = w.joy + w.fun + w.sorrow + w.angry; if (big > 1) for (const n of ['joy', 'fun', 'sorrow', 'angry']) w[n] /= big; const open = min(1, mouth), sad = min(1, w.sorrow + w.angry);
      /* singing: never wide open, and always with some of the smiling mouth, so that the corners go up */
      for (const n in OPEN) w[n] *= OPEN[n] / max(1, mouth) * (1 - .45 * w.joy); w.smile = open * .42 * (1 - w.joy) * (1 - sad); w.joy *= 1 - .15 * open;
      const l = this.asset.names.map((n, i) => [w[n], i]).sort((a, b) => b[0] - a[0]), I = this.sh.uMi.value, W = this.sh.uMw.value; for (let i = 0; i < 6; i++) { I[i] = l[i][1]; W[i] = l[i][0]; }
    }
    update(dt) {
      const { q } = this, k = 1 - exp(-dt * 18); for (let s = 0; s < 2; s++) { const h = this.hand[s], t = this.handT[s], o = (HUM + s * 15) * 4; for (let i = 0; i < 60; i += 4) { let n = 0; for (let a = 0; a < 4; a++) { h[i + a] += (t[i + a] - h[i + a]) * k; n += h[i + a] * h[i + a]; } n = 1 / sqrt(n); for (let a = 0; a < 4; a++) q[o + i + a] = h[i + a] *= n; } }
      this.time += dt; this.face(dt); this.bones(); this.swing(dt); this.skin(); const wx = this.wx, hd = this.headCol; this.sh.uHead.value.set(...hd.w); rot(this.wq, 20, 0, 1, 0); this.sh.uHeadUp.value.set(V[0], V[1], V[2]); this.head.set(hd.w[0], hd.w[1] + .17, hd.w[2]); this.place(); return this;
    }
    /* world place of a bone, for sparks and trails */
    at(name, o = new THREE.Vector3()) { const b = this.names[name] * 3; return o.set(this.wx[b], this.wx[b + 1], this.wx[b + 2]); }
    wear() { return this; } place() {}      // things worn: 12-dancer-things.js
    dispose() { if (this.gone) return; this.gone = true; const a = this.asset; if (!--a.users && (info[a.key] || {}).a !== a) free(a); trim(); this.group.removeFromParent(); this.btex.dispose(); for (const k in this.mats) this.mats[k].dispose(); this.wear([]); }
  }
  Dancer.load = load; Dancer.stock = stock; Dancer.HANDS = Object.keys(HANDS); Dancer.LIGHT = LIGHT; Dancer.rot = (q, i, x, y, z) => { rot(q, i, x, y, z); return V; }; DN.Dancer = Dancer; DN.DANCERS = DN.DANCERS || [];
})();
