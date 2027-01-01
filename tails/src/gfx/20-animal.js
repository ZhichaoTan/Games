/* One animal: skin, coat (shells), eyes with lids, and its shadow. The shape comes from models/ (see models/README.md). */
(function () {
  'use strict';
  TT.FILL = { value: .15 };                            // light from where the camera stands: backs stay readable when the sun is in front
  TT.parseAnimal = function (buf) {
    const dv = new DataView(buf), jl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl))), o = 8 + jl, T = { int16: Int16Array, int8: Int8Array, uint8: Uint8Array, uint16: Uint16Array }, A = {}, two = dv.getUint8(3) === 50, D = two ? TT.inflate(new Uint8Array(buf, o), H.size) : null, sum = two ? H.lods.reduce((a, b) => a + b, 0) : H.ni;
    /* packed files (models/pack.py) hold every column as differences, low bytes before high bytes */
    for (const k in H.lay) { const L = H.lay[k], n = k === 'idx' ? sum : H.nv, dim = L[2], C = T[L[1]]; if (!two) { A[k] = new C(buf, o + L[0], n * dim); continue; } const a = A[k] = new C(n * dim), w = C.BYTES_PER_ELEMENT, df = k !== 'bi' && k !== 'bw', at = L[0], N = n * dim; for (let d = 0, q = 0; d < dim; d++) { let v = 0; for (let i = 0; i < n; i++, q++) { const x = w === 2 ? D[at + q] | D[at + N + q] << 8 : D[at + q]; v = df ? v + x : x; a[i * dim + d] = v; } } }
    const at = (k, n, norm) => new THREE.BufferAttribute(A[k], n, norm), at6 = { pos4: at('pos', 4, true), nrm4: at('nrm', 4, true), comb4: at('comb', 4, true), uv: at('uv', 2, true), bi: at('bi', 4, false), bw: at('bw', 4, true) }, geos = []; let q = 0;
    for (const n of two ? H.lods : [H.ni]) { const g = new THREE.BufferGeometry(); for (const k in at6) g.setAttribute(k, at6[k]); g.setAttribute('position', at6.pos4); g.setIndex(new THREE.BufferAttribute(A.idx.subarray(q, q + n), 1)); q += n; geos.push(g); }
    return { H, geo: geos[0], geos };
  };
  const SKIN = `
attribute vec4 pos4, nrm4, comb4, bi, bw; uniform vec4 uB[NB3]; uniform vec3 uMid; uniform float uHalf, uFur, uShells, uLean;
void bones(out vec4 r0, out vec4 r1, out vec4 r2){ ivec4 k = ivec4(bi + .5) * 3; r0 = uB[k.x]*bw.x + uB[k.y]*bw.y + uB[k.z]*bw.z + uB[k.w]*bw.w; r1 = uB[k.x+1]*bw.x + uB[k.y+1]*bw.y + uB[k.z+1]*bw.z + uB[k.w+1]*bw.w; r2 = uB[k.x+2]*bw.x + uB[k.y+2]*bw.y + uB[k.z+2]*bw.z + uB[k.w+2]*bw.w; }`;
  const VS = SKIN + `
invariant gl_Position; uniform vec3 uDrag; varying vec3 vN, vW, vB, vT; varying vec2 vUv2; varying float vH, vAO, vL, vG;
#ifdef STAR
uniform float uStarH; varying vec2 vSp;
#endif
void main(){
  vec3 p = pos4.xyz * uHalf + uMid, n = normalize(nrm4.xyz), c = comb4.xyz; float L = max(pos4.w, 0.0) * uFur; vB = p; vUv2 = uv; vAO = max(nrm4.w, 0.0); vL = L; vG = comb4.w;
#ifdef SHELL
  float h = (uShells - float(gl_InstanceID)) / uShells;
#else
  float h = 0.0;
#endif
  vH = h; float cl = length(c); vec3 off = n * h * (1.0 - .38 * h * cl) + c * uLean * h * h * .9, tg = n * (1.0 - .6 * h * cl) + c * uLean * 1.6 * h + 1e-4, q = p + off * L;
  vec4 r0, r1, r2; bones(r0, r1, r2); vec4 q4 = vec4(q, 1.0); vec3 s = vec3(dot(r0, q4), dot(r1, q4), dot(r2, q4));
  mat3 m3 = mat3(modelMatrix); vN = m3 * vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); vT = m3 * vec3(dot(r0.xyz, tg), dot(r1.xyz, tg), dot(r2.xyz, tg));
  vec3 w = (modelMatrix * vec4(s, 1.0)).xyz + uDrag * L * h * h; vW = w; gl_Position = projectionMatrix * tView(w);
#ifdef STAR
  vec4 cv = viewMatrix * vec4(modelMatrix[3].xyz + modelMatrix[1].xyz * uStarH, 1.0), pv = viewMatrix * vec4(w, 1.0); vSp = (pv.xy * (cv.z / pv.z) - cv.xy) / length(modelMatrix[1].xyz);
#endif
}`;
  const FS = `
uniform sampler2D uTex, uFurT; uniform sampler3D uHair; uniform float uFuzz, uPlush, uFill, uFade; uniform vec4 uStain, uGlow;
varying vec3 vN, vW, vB, vT; varying vec2 vUv2; varying float vH, vAO, vL, vG;
#ifdef STAR
/* uFm = the table of the colour that is worn, and a second one for the moment in which it changes (see core/77-hues.js); uWv = how far the new one has come, how much the two flow through each other; uGx = tints of its lights */
uniform sampler2D uStarT; uniform vec4 uStarV, uStarK, uFm[6]; uniform vec2 uWv; uniform vec3 uGx[10]; varying vec2 vSp;
#endif
void main(){
  float a = 1.0, id = .5, tuft = .5, plush = smoothstep(.007, .022, vL) * uPlush; vec3 col = texture2D(uTex, vUv2).rgb; vec4 f = texture2D(uFurT, vUv2);
#ifdef STAR
  /* as it is painted the picture tells night from pearl; what is seen is the same picture in the colour that is worn */
  vec3 was = col * (col * (col * .305306 + .682171) + .012523) * .72; vec4 tc = vec4(col, 1.0); float front = 0.0; col = vec3(dot(uFm[0], tc), dot(uFm[1], tc), dot(uFm[2], tc));
  if (uWv.x < 1.0 || uWv.y > 0.0) { vec3 o2 = vec3(dot(uFm[3], tc), dot(uFm[4], tc), dot(uFm[5], tc)); float h = vB.y + vB.z * .22 + (texture(uHair, vB * .30).r - .5) * .34, e = uWv.x * 1.75 - .30 - h; front = uWv.x < 1.0 ? exp(-e * e * 90.0) : 0.0; col = mix(col, o2, max(uWv.y * (.5 + .5 * sin(vB.y * 5.2 + vB.z * 3.1 + sin(vB.x * 6.0 + uTime * .5) * .6 - uTime * .9)), uWv.x < 1.0 ? smoothstep(.06, -.06, e) : 0.0)); }
  col = clamp(col, 0.0, 1.0);
#endif
  col = col * (col * (col * .305306 + .682171) + .012523) * .72;
#ifdef SHELL
  if (vL < .0010) discard;
  id = f.g; tuft = f.b; float top = (.24 + .76 * f.r) * mix(.62, 1.0, tuft) * uFuzz * 1.06; top = mix(top * .85, max(top, .26), plush); float w = max(fwidth(top), .05) * .8; a = smoothstep(vH - w, vH + w, top); if (a < .08) discard;
#endif
  if (uStain.a > .003) { float m = texture(uHair, vB * .16 + .11).r * .55 + texture(uHair, vB * .45).g * .45; m = smoothstep(1.02, .72, m + 1.05 - uStain.a * 1.15 + max(vB.y - .30, 0.0) * 1.4); col = mix(col, uStain.rgb * (.8 + .4 * id), m);
#ifdef STAR
    was = mix(was, uStain.rgb * (.8 + .4 * id), m);
#endif
  }
#ifdef STAR
  float nt = 1.0 - smoothstep(.09, .30, was.g), gd = smoothstep(.10, .28, min(was.r, was.g) - was.b); col = mix(col, was * uGx[9], gd); vec3 raw = col;
#endif
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = uSun; float ao = vAO, lum = dot(col, vec3(.3, .55, .15));
#ifdef SHELL
  float hh = clamp((vH - .12) / .88, 0.0, 1.0), dk = mix(.34, .66, sqrt(lum)); 
  col *= mix(1.0, mix(dk, 1.0, pow(hh, .62)) * (.80 + .36 * id) * mix(.86, 1.08, tuft), plush); col = pow(max(col, 0.0), vec3(mix(1.0, mix(1.22, .97, hh), plush))); N = normalize(N + (vec3(f.r, id, tuft) - .5) * .55 * plush);
#else
  col *= mix(1.0, .50, plush);
#endif
#ifdef SHELL
  float sh = tShadow1(vW + N * .05);
#else
  float sh = tShadow(vW + N * .05);
#endif
  float nl = dot(N, L); vec3 wr = mix(vec3(.38, .24, .20), vec3(.36, .30, .27), plush), k = clamp((nl + wr) / (1.0 + wr), 0.0, 1.0); k = k * mix(k, vec3(1.0), .35) * 1.06;
  float nv = clamp(dot(N, V), 0.0, 1.0); vec3 c = col * (tAmb(N, ao) * vec3(1.20, 1.12, 1.0) + uSunC * (k * sh * mix(.6, 1.0, ao) + uFill * nv * mix(.4, 1.0, ao))); float fres = pow(1.0 - nv, 3.0), back = pow(clamp(dot(-V, L) * .5 + .5, 0.0, 1.0), 2.0); vec3 HH = normalize(L + V);
#ifdef SHELL
  vec3 T = normalize(vT); float th = dot(T, HH), sn = sqrt(max(0.0, 1.0 - th * th)), lit = clamp(nl * 1.4 + .3, 0.0, 1.0);
  c += uSunC * (pow(sn, 90.0) * .10 * (.3 + 1.2 * id) + pow(sn, 18.0) * .045) * lit * sh * vH * (.25 + col) * plush; c += (uSunC * back * .85 * mix(.35, 1.0, sh) + uSky * .22) * fres * mix(.75, vH, plush) * (.25 + col) * ao;
#else
  float gl = max(vG, 0.0); c += uSky * fres * mix(.22, .7, gl) * ao; c += uSunC * sh * (pow(max(dot(N, HH), 0.0), mix(22.0, 90.0, gl)) * mix(.07, .8, gl)) * step(0.0, nl); c += uSky * gl * .16 * smoothstep(.2, .8, reflect(-V, N).y);
#endif
  float thin = max(-vG, 0.0); c += col * uSunC * thin * back * clamp(.35 - nl, 0.0, 1.0) * vec3(1.5, .55, .4) * sh;
#ifdef STAR
  /* the night coat (星河): part of its colour is its own light, behind it lie stars that do not turn with the animal, and a cool light runs along its outline */
#ifdef SHELL
  float tip = mix(.80, .42 + .70 * hh, plush);
#else
  float tip = mix(.80, .40, plush);
#endif
  c = mix(c, c * .50 + raw * uGx[6] * tip * mix(.62, 1.0, ao), nt * uStarK.x);
  c = mix(c, c * uGx[7] + raw * uGx[8] * tip * mix(.55, 1.0, ao), (1.0 - nt) * (1.0 - gd) * uStarK.x);
  vec2 sq = vec2(vSp.x, vSp.y * uStarV.z); vec4 s1 = texture2D(uStarT, sq * .92 + uStarV.xy), s2 = texture2D(uStarT, vec2(sq.y, -sq.x) * 1.55 + uStarV.yx * 1.7 + .37);
  float t1 = .62 + .38 * sin(uTime * 2.1 + s1.b * 44.0), t2 = .55 + .45 * sin(uTime * 3.1 + s2.b * 60.0);
  c += nt * uStarK.y * (s1.r * t1 * uGx[0] + s2.g * t2 * mix(uGx[1], uGx[2], s2.b));
  float ph = vB.y * 1.7 + vB.z * 1.1 + vB.x * .8 - uTime * .22; vec3 aur = mix(mix(uGx[3], uGx[4], .5 + .5 * sin(ph * 3.0)), uGx[5], smoothstep(.1, 1.0, sin(ph * 2.1 + 1.7)));
  c += aur * uStarK.z * fres * (.55 + .45 * ao) * mix(.45, 1.15, nt);
  c = mix(c, raw * vec3(1.9, 1.75, 1.5) * (.85 + .15 * sin(uTime * 1.6 + vB.x * 9.0 + vB.z * 7.0)), gd * uStarK.w); c += uGx[0] * front * .55 * (.4 + .6 * vH);
#endif
  c = mix(c, uGlow.rgb, uGlow.a * (.25 + .75 * fres));
  gl_FragColor = tOut(c, vW, uFade < .995 ? uFade : a);
}`;
  const DVS = SKIN + `
void main(){ vec3 p = pos4.xyz * uHalf + uMid + normalize(nrm4.xyz) * max(pos4.w, 0.0) * uFur * .55; vec4 r0, r1, r2; bones(r0, r1, r2); vec4 q4 = vec4(p, 1.0); gl_Position = projectionMatrix * viewMatrix * (modelMatrix * vec4(dot(r0, q4), dot(r1, q4), dot(r2, q4), 1.0)); }`;
  /* eyes: two balls, two upper and two lower lids in one drawing. eid: 0/1 ball, 2/3 upper lid, 4/5 lower lid (even = the animal's left) */
  const EVS = `
invariant gl_Position; attribute float eid; uniform vec4 uHd[3]; uniform vec3 uEyeC, uEyeF; uniform float uEyeR; uniform vec3 uLids; varying vec3 vN, vW, vO; varying float vK;
void main(){
  float k = floor(eid * .5 + .01), sd = 1.0 - 2.0 * mod(eid, 2.0); vec3 q = position; float r = uEyeR; vK = k;
  if (k > .5) { float a = k < 1.5 ? uLids.x : -uLids.y, y = q.y, z = q.z, ca = cos(a), sa = sin(a); vO = q; q.y = y * ca - z * sa; q.z = y * sa + z * ca; r *= k < 1.5 ? 1.075 : 1.05; } else vO = q;
  vec3 f = normalize(uEyeF * vec3(sd, 1.0, 1.0)), x = normalize(cross(vec3(0., 1., 0.), f)), y = cross(f, x); mat3 M = mat3(x, y, f); vec3 n = M * q; vec4 p = vec4(uEyeC * vec3(sd, 1.0, 1.0) + n * r, 1.0);
  vec3 s = vec3(dot(uHd[0], p), dot(uHd[1], p), dot(uHd[2], p)); vN = mat3(modelMatrix) * vec3(dot(uHd[0].xyz, n), dot(uHd[1].xyz, n), dot(uHd[2].xyz, n)); vec3 w = (modelMatrix * vec4(s, 1.0)).xyz; vW = w; gl_Position = projectionMatrix * tView(w);
}`;
  const EFS = `
uniform vec3 uIris, uLid; uniform vec2 uGaze; uniform float uPupil, uEyeLit, uFade; varying vec3 vN, vW, vO; varying float vK;
#ifdef STAR
` + TT.HUEGL + `
/* a light with four points */
float glint(vec2 q, float r){ q = abs(q) / r; float k = sqrt(q.x) + sqrt(q.y); return max(smoothstep(1.0, .72, k), smoothstep(.42, .30, length(q))); }
#endif
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), o = normalize(vO); float sh = tShadow(vW + N * .06), nl = dot(N, uSun); vec3 c;
  if (vK > .5) { float e = abs(o.y); vec3 lid = mix(vec3(.02, .014, .012), uLid, smoothstep(.06, .24, e)); c = lid * (tAmb(N, .75) + uSunC * clamp(nl * .75 + .25, 0.0, 1.0) * sh); }
  else {
    vec3 g = normalize(vec3(uGaze, 1.0)); float d = acos(clamp(dot(o, g), -1.0, 1.0)); vec3 dark = vec3(.010, .006, .005); float low = clamp(-(o.y - g.y) * 1.6 + .35, 0.0, 1.0);
#ifdef STAR
    vec3 gal = mix(vec3(.02, .02, .16), mix(vec3(.30, .06, .62), vec3(.10, .62, .95), smoothstep(.35, 1.0, low)), smoothstep(.05, .75, low)); gal = G(gal); c = mix(gal, G(vec3(.012, .008, .05)), smoothstep(uPupil + .06, uPupil - .16, d) * .92); c = mix(c, G(vec3(.010, .006, .04)), smoothstep(.74, 1.0, d));
#else
    c = mix(uIris * (.25 + 1.5 * low), dark, smoothstep(uPupil + .10, uPupil - .12, d)); c = mix(c, dark, smoothstep(.72, 1.0, d));
#endif
    c = c * (tAmb(N, .9) * .9 + uSunC * clamp(nl * .7 + .3, 0.0, 1.0) * mix(.4, 1.0, sh)); vec3 R = reflect(-V, N); c += mix(uGround * .4, uSky * 1.2, smoothstep(-.1, .4, R.y)) * (.025 + .5 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0));
#ifdef STAR
    c += gal * .55 * smoothstep(uPupil - .10, uPupil + .10, d) * smoothstep(1.0, .75, d); vec2 e1 = o.xy - normalize(vec3(.20, .34, 1.0)).xy, e2 = o.xy - normalize(vec3(-.30, -.34, 1.0)).xy, e3 = o.xy - normalize(vec3(-.36, .22, 1.0)).xy;
    c += (vec3(1.05, 1.02, 1.0) * glint(e1, .44) + G(vec3(.70, .90, 1.0)) * glint(e2, .20) * .75 + G(vec3(1.0, .75, 1.0)) * glint(e3, .15) * .6) * uEyeLit;
#else
    c += (vec3(1.0, .97, .92) * smoothstep(.30, .22, length(o - normalize(vec3(.20, .36, 1.0)))) * .95 + vec3(.75, .85, 1.0) * smoothstep(.15, .10, length(o - normalize(vec3(-.22, -.32, 1.0)))) * .35) * uEyeLit;
#endif
  }
  gl_FragColor = tOut(c, vW, uFade);
}`;
  /* the stars behind the night coat, one picture that repeats: R = large ones with four points, G = small ones, B = a number for each of them (they do not twinkle together) */
  let tile = null;
  TT.starTile = function () {
    if (tile) return tile; const N = 512, D = new Uint8Array(N * N * 4); let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const put = (ch, x, y, r, a, arm) => { const R = Math.ceil(arm ? arm : r * 2.6), id = Math.floor(rnd() * 255); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const px = (Math.floor(x) + i + N) % N, py = (Math.floor(y) + j + N) % N, u = i - x % 1 + .5, v = j - y % 1 + .5, d = Math.hypot(u, v); let k = Math.exp(-d * d / (r * r)); if (arm) { const au = Math.abs(u), av = Math.abs(v), f = 1 - d / arm; if (f > 0) k = Math.max(k, f * f * Math.exp(-Math.min(au, av) * Math.min(au, av) / (r * r * .16 * (f + .15)))); k += .20 * Math.exp(-d * d / (r * r * 6)); } const o = (py * N + px) * 4, z = Math.min(255, k * a * 255); if (z > D[o + ch]) D[o + ch] = z; if (d < R * .9 && z > 3) D[o + 2] = id; } };
    const far = [], ok = (x, y, m) => { for (const [a, b, r] of far) { const u = Math.abs(a - x), v = Math.abs(b - y); if (Math.hypot(Math.min(u, N - u), Math.min(v, N - v)) < m + r) return false; } far.push([x, y, m]); return true; };
    for (let i = 0, n = 0; n < 15 && i < 400; i++) { const x = rnd() * N, y = rnd() * N; if (ok(x, y, 34)) { const b = n < 5 ? 1 : .55 + rnd() * .3; put(0, x, y, 4.2 * (.6 + .4 * b), b, 34 * b); n++; } }
    for (let i = 0, n = 0; n < 150 && i < 4000; i++) { const x = rnd() * N, y = rnd() * N; if (ok(x, y, 5)) { put(1, x, y, 1.5 + rnd() * 1.5, .35 + rnd() * .65); n++; } }
    tile = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.magFilter = THREE.LinearFilter; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.anisotropy = 2; tile.needsUpdate = true; return tile;
  };
  let eyeG = {};
  function eyeGeo(hi) {
    const key = hi ? 1 : 0; if (eyeG[key]) return eyeG[key]; const P = [], E = [], I = []; const add = (id, nu, nv, th) => { const b = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv * th, a = i / nu * Math.PI * 2, s = Math.sin(t); if (id < 2) P.push(s * Math.cos(a), s * Math.sin(a), Math.cos(t)); else { const sg = id < 4 ? 1 : -1; P.push(s * Math.cos(a), Math.cos(t) * sg, s * Math.sin(a) * sg); } E.push(id); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b + j * (nu + 1) + i; if (id < 2) I.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); else I.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } };
    const n = hi ? 24 : 12, m = hi ? 12 : 7; add(0, n, m, 2.2); add(1, n, m, 2.2); if (hi) for (const i of [2, 3, 4, 5]) add(i, 20, 8, Math.PI / 2 + .02);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('eid', new THREE.BufferAttribute(new Float32Array(E), 1)); g.setIndex(I); return eyeG[key] = g;
  }
  class Animal extends THREE.Object3D {
    /* data = TT.parseAnimal(...), tex = the coat's picture, o: { shells, iris:[r,g,b], lid:[r,g,b], dense, lean, curl, fuzz, pupil } */
    constructor(data, tex, o) {
      super(); o = Object.assign({}, data.H.meta.look || {}, o || {}); const H = data.H, nb = H.bones.length, v = x => ({ value: x }); this.H = H; this.look = o; this.rig = new TT.Rig(H); const e = H.eyes[0];
      const U = this.u = { uB: v(this.rig.P), uTex: v(tex), uHair: v(TT.noise3()), uFurT: v(TT.furMap(data)), uPlush: v(o.plush === undefined ? 1 : o.plush), uMid: v(new THREE.Vector3(...H.mid)), uHalf: v(H.half), uFur: v(H.fur), uShells: v(24), uLean: v(o.lean === undefined ? .7 : o.lean), uFuzz: v(o.fuzz || 1), uFill: TT.FILL, uFade: v(1), uDrag: v(new THREE.Vector3()),
        uStain: v(new THREE.Vector4(.16, .10, .055, 0)), uGlow: v(new THREE.Vector4(1, .9, .6, 0)), uHd: v(this.rig.headRows), uEyeC: v(new THREE.Vector3(...e.c)), uEyeF: v(new THREE.Vector3(...e.look)), uEyeR: v(e.r), uLids: v(this.rig.lids), uGaze: v(this.rig.gaze), uIris: v(new THREE.Color(...(o.iris || [.16, .075, .03]))), uLid: v(new THREE.Color(...(o.lid || [.5, .25, .12]))), uPupil: v(o.pupil || .5), uEyeLit: v(1) };
      const D = { NB3: nb * 3 }; if (o.star) { D.STAR = 1; Object.assign(U, { uStarT: v(TT.starTile()), uStarH: v(H.eyes[0].c[1] * .72), uStarV: v(new THREE.Vector4(0, 0, 1, 0)), uStarK: v(new THREE.Vector4(.85, 1, .9, .9)) }); this.hue = new TT.Dye(o.hue, o.lid, U.uLid.value); Object.assign(U, this.hue.u); } const one = { uFade: v(1) }; this.glass = null; this.kit = [];
      /* kit = what is needed to draw the same mesh again as glass (see fade) */
      const add = (g, m, ord) => { const x = new THREE.Mesh(g, TT.mat(Object.assign({}, m, { uniforms: Object.assign({}, U, one) }))); x.frustumCulled = false; x.renderOrder = ord; this.add(x); this.kit.push([x, m]); return x; };
      this.skin = add(data.geo, { vertexShader: VS, fragmentShader: FS, defines: D }, 2);
      this.data = data; this.lod = 0; this.cg = data.geos.map(g => { const ig = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); ig.setIndex(g.index); return ig; }); const ig = this.coatGeo = this.cg[0];
      this.coat = add(ig, { vertexShader: VS, fragmentShader: FS, defines: Object.assign({ SHELL: 1 }, D), alphaToCoverage: true }, 3);
      this.eyes = add(eyeGeo(!o.low), { vertexShader: EVS, fragmentShader: EFS, side: THREE.DoubleSide, defines: o.star ? { STAR: 1 } : {} }, 2);
      this.shade = new THREE.Mesh(data.geos[data.geos.length > 1 ? 1 : 0], TT.depthMat({ uniforms: U, vertexShader: DVS, defines: D })); this.shade.frustumCulled = false; this.shade.matrixAutoUpdate = false; this.setShells(o.shells === undefined ? 24 : o.shells);
    }
    setShells(n) { n = Math.max(0, Math.round(n * (this.look.shellK || 1))); this.coat.visible = n > 0; this.coatGeo.instanceCount = n; this.u.uShells.value = Math.max(1, n); }
    /* 0 = all triangles, 1 and 2 = lighter shapes for animals further away */
    setLod(l) { l = Math.min(l, this.cg.length - 1); if (l === this.lod) return; this.lod = l; this.skin.geometry = this.data.geos[l]; this.coatGeo = this.coat.geometry = this.cg[l]; this.coatGeo.instanceCount = this.u.uShells.value; }
    setLook(tex, o) { this.u.uTex.value = tex; if (o.iris) this.u.uIris.value.setRGB(...o.iris); if (o.lid) this.u.uLid.value.setRGB(...o.lid); }
    /* see-through, 1 = not at all. When everything else is painted, first the animal's depth alone, then its colours just once for each point: no hair or leg shines through another */
    fade(k) {
      const on = k < .99; if (!on && !this.glass) return; this.u.uFade.value = on ? k : 1;
      if (!this.glass) this.glass = this.kit.map(([b, m]) => [{ uniforms: b.material.uniforms, transparent: true, colorWrite: false }, { uniforms: this.u, transparent: true, depthWrite: false, depthFunc: 4 /* equal */, alphaToCoverage: false }].map((q, i) => { const x = new THREE.Mesh(b.geometry, TT.mat(Object.assign({}, m, q))); x.frustumCulled = false; x.renderOrder = 60 + i; this.add(x); return x; }));
      this.kit.forEach(([b], i) => { b.material.visible = !on; for (const x of this.glass[i]) { x.visible = on && k > .015 && b.visible; x.geometry = b.geometry; } });
    }
    /* dt in seconds, s = what the animal is doing (see 25-rig.js) */
    pose(dt, s) { this.rig.pose(dt, s); }
    dispose() { for (const m of [this.skin, this.coat, this.eyes, this.shade].concat(...(this.glass || []))) m.material.dispose(); for (const g of this.cg) g.dispose(); }
  }
  TT.Animal = Animal;
})();
