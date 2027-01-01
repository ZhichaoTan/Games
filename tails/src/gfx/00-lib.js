/* Shared by everything that is drawn: one set of light, fog and shadow values, and the shader pieces that use them.
   Space: X = right of nothing in particular, Y up. An animal's own space: nose at +Z, its left at +X, 1 = about one body length. */
var TT = window.TT || (window.TT = {});
(function () {
  'use strict';
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), col = (r, g, b) => new THREE.Color(r, g, b);
  THREE.ColorManagement.enabled = false;               // every colour here is already linear light; the shaders turn it into screen colour
  const empty = new THREE.DepthTexture(1, 1); empty.compareFunction = THREE.LessEqualCompare; empty.needsUpdate = true; TT.NOSH = empty;
  TT.U = {
    uTime: { value: 0 }, uExpo: { value: .84 }, uSun: { value: v3(.45, .75, .5).normalize() }, uSunC: { value: col(1.34, 1.13, .87) }, uSky: { value: col(.42, .52, .68) }, uGround: { value: col(.26, .25, .16) },
    uFogC: { value: col(.62, .76, .9) }, uFogS: { value: col(1, .9, .72) }, uFogP: { value: new THREE.Vector4(.0065, 10, 5, 1) }, uBend: { value: new THREE.Vector2(.0007, 0) },
    uShT: { value: empty }, uShM: { value: new THREE.Matrix4() }, uShP: { value: new THREE.Vector4(1 / 1024, .0016, 0, 1) }, uWindV: { value: v3(.6, 0, .3) }, uDusk: { value: 0 }, uDuskM: { value: v3(.085, .080, .200) }, uDuskA: { value: v3(.020, .012, .050) },
  };
  const tone = `
vec3 tTone(vec3 x){ x = max(x, 0.0); x = clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0.0, 1.0); return pow(x, vec3(.4545)); }`;
  const uni = `
uniform float uTime, uExpo; uniform vec3 uSun, uSunC, uSky, uGround, uFogC, uFogS, uWindV; uniform vec4 uFogP; uniform vec2 uBend;`;
  TT.GLSL = {
    /* vertex: tView(world position) is where a point is seen from, with the far road bending down */
    vert: `precision highp float; precision highp int;` + uni + `
vec4 tView(vec3 w){ vec4 v = viewMatrix * vec4(w, 1.0); float d = max(-v.z - 4.0, 0.0); v.y -= d * d * uBend.x; v.x += d * d * uBend.y; return v; }
vec3 tLin(vec3 c){ return c * c * (c * .305306 + .682171) + c * .012523; }`,
    /* fragment: tShadow, tLight, tOut (fog, tone, screen colour) */
    frag: `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;` + uni + `
uniform sampler2DShadow uShT; uniform mat4 uShM; uniform vec4 uShP;
float tShadow(vec3 w){
#ifdef NOSHADOW
  return 1.0;
#else
  if (uShP.z < .5) return 1.0;
  vec3 c = (uShM * vec4(w, 1.0)).xyz; vec2 e = abs(c.xy - .5) * 2.0; float edge = smoothstep(1.0, .86, max(e.x, e.y)); if (edge <= 0.0 || c.z > 1.0) return 1.0;
  float t = uShP.x, z = c.z - uShP.y, s = texture(uShT, vec3(c.xy + vec2(-.6, -1.3) * t, z)) + texture(uShT, vec3(c.xy + vec2(1.3, -.6) * t, z)) + texture(uShT, vec3(c.xy + vec2(.6, 1.3) * t, z)) + texture(uShT, vec3(c.xy + vec2(-1.3, .6) * t, z));
  return mix(1.0, s * .25, edge * uShP.w);
#endif
}
/* the same with a single look: enough for hair, where many layers lie over each other */
float tShadow1(vec3 w){
#ifdef NOSHADOW
  return 1.0;
#else
  if (uShP.z < .5) return 1.0;
  vec3 c = (uShM * vec4(w, 1.0)).xyz; vec2 e = abs(c.xy - .5) * 2.0; float edge = smoothstep(1.0, .86, max(e.x, e.y)); if (edge <= 0.0 || c.z > 1.0) return 1.0; return mix(1.0, texture(uShT, vec3(c.xy, c.z - uShP.y)), edge * uShP.w);
#endif
}
vec3 tAmb(vec3 N, float ao){ return mix(uGround, uSky, N.y * .5 + .5) * mix(.32, 1.0, ao); }
vec3 tLight(vec3 alb, vec3 N, float ao, float wrap, float sh){ float k = clamp((dot(N, uSun) + wrap) / (1.0 + wrap), 0.0, 1.0); return alb * (tAmb(N, ao) + uSunC * k * sh * mix(.6, 1.0, ao)); }` + tone + `
vec3 tFog(vec3 c, vec3 w){ vec3 q = w - cameraPosition; float d = length(q), f = 1.0 - exp(-pow(max(d - uFogP.y, 0.0) * uFogP.x, 1.5)); return mix(c, mix(uFogC, uFogS, pow(clamp(dot(q / d, uSun), 0.0, 1.0), uFogP.z)), f * uFogP.w); }
vec4 tOut(vec3 c, vec3 w, float a){ return vec4(tTone(tFog(c, w) * uExpo), a); }`,
    tone,
  };
  /* a material that uses the shared pieces */
  TT.mat = function (o) {
    const m = new THREE.ShaderMaterial(Object.assign({}, o, { uniforms: Object.assign({}, TT.U, o.uniforms || {}), vertexShader: TT.GLSL.vert + '\n' + o.vertexShader, fragmentShader: TT.GLSL.frag + '\n' + o.fragmentShader }));
    return m;
  };
  /* its partner for the shadow picture: the same vertex work, nothing painted. cut = extra fragment code that may discard */
  TT.depthMat = function (o) { const cut = o.cut || '', cm = o.cutMain || ''; o = Object.assign({}, o); delete o.cut; delete o.cutMain; return new THREE.ShaderMaterial(Object.assign(o, { uniforms: Object.assign({}, TT.U, o.uniforms || {}), vertexShader: TT.GLSL.vert + '\n' + o.vertexShader, fragmentShader: 'precision highp float; ' + cut + ' void main(){ ' + cm + ' gl_FragColor = vec4(1.0); }', defines: Object.assign({ DEPTH: 1 }, o.defines || {}) })); };
  /* a picture as a texture. o: { srgb: decode to linear in hardware, repeat, aniso, flip } */
  TT.loadTex = (url, o) => new Promise((ok, no) => { o = o || {}; const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.flipY = !!o.flip; t.anisotropy = o.aniso || 4; if (o.srgb) t.colorSpace = THREE.SRGBColorSpace; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; ok(t); }; im.onerror = () => no(new Error('picture ' + String(url).slice(0, 80))); im.src = url; });
  /* sets sun, sky and fog for a world. light: { ..., glow: how bright lamps are, halo: how strong the light around them, pool: light on the ground below them, fill: light from the camera's side } */
  TT.light = function (W, k) { const L = W.light, U = TT.U; U.uSun.value.set(...L.sun).normalize(); U.uSunC.value.setRGB(...L.sunC); U.uSky.value.setRGB(...L.sky); U.uGround.value.setRGB(...L.ground); U.uExpo.value = L.expo; U.uFogC.value.setRGB(...L.fogC); U.uFogS.value.setRGB(...L.fogS); U.uFogP.value.set(...L.fogP); U.uWindV.value.set(L.wind[0], 0, L.wind[1]); U.uBend.value.set(L.bend || .0006, 0); if (TT.GLOWK) { TT.GLOWK.value = L.glow || 1.2; TT.HALOK.value = L.halo === undefined ? 1 : L.halo; TT.POOL.value = L.pool || 0; } if (TT.FILL) TT.FILL.value = L.fill === undefined ? .15 : L.fill; };
  /* the same world after dark: W.night holds only what is different */
  TT.nightOf = W => { if (!W.night) return W; const o = Object.assign({}, W); for (const k in W.night) { const v = W.night[k]; o[k] = v && typeof v === 'object' && !Array.isArray(v) && W[k] && typeof W[k] === 'object' ? Object.assign({}, W[k], v) : v; } return o; };
  /* the drawing surface. The canvas has no see-through channel of its own: hair and leaves write a coverage value there, and the page would shine through them */
  TT.makeRenderer = function (cv, o) {
    o = o || {}; const at = { alpha: false, antialias: o.aa !== false, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: o.calm ? 'default' : 'high-performance', preserveDrawingBuffer: !!o.keep }, gl = cv.getContext('webgl2', at); if (!gl) return null;
    TT.MSAA = gl.getParameter(gl.SAMPLES) > 1; // smooth see-through edges need several samples per point
    const r = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: at.antialias, alpha: false, stencil: false, preserveDrawingBuffer: at.preserveDrawingBuffer }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; TT.R = r; return r;
  };
  /* sends only the first n numbers of a list that changes with every picture to the graphics chip */
  TT.send = (b, n) => { if (!n) return; b.clearUpdateRanges(); b.addUpdateRange(0, n); b.needsUpdate = true; };
  TT.clamp = (x, a, b) => x < a ? a : x > b ? b : x; TT.lerp = (a, b, t) => a + (b - a) * t; TT.sstep = (a, b, x) => { x = TT.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  TT.damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
})();
