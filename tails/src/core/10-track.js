/* A track: a line through the world, everything that lies on it, and the maths between the two spaces.
   Track space: s = way along the middle line from the start line, x = to the side (right +), y = height above the ground. World space: Y up.
   Heading yaw: forward = (sin yaw, 0, cos yaw), right = (-cos yaw, 0, sin yaw). */
(function (g) {
  'use strict';
  const TT = g.TT, DS = .5, PRE = 30, POST = 90, { clamp, lerp } = TT, sin = Math.sin, cos = Math.cos;
  /* what the things on a track are. cls: hard = you fall over, soft = it bursts and slows you, light = you knock it away, area = lies on the ground, pick = collect it.
     hw/hl = half size across/along, h = height (jump over it when low) */
  const K = TT.KINDS = {
    rock: { cls: 'hard', hw: .62, hl: .55, h: .85 }, block: { cls: 'hard', hw: 1.0, hl: .85, h: 1.5 }, wall: { cls: 'hard', hw: 1.9, hl: .28, h: 1.15 }, log: { cls: 'hard', hw: 1.6, hl: .32, h: .48, low: 1 },
    bush: { cls: 'soft', hw: .85, hl: .8, h: .9 }, pot: { cls: 'light', hw: .42, hl: .42, h: .7 },
    roller: { cls: 'hard', hw: .85, hl: .8, h: 1.55, move: 1 }, walker: { cls: 'soft', hw: .45, hl: .4, h: .7, move: 1, live: 1 }, swing: { cls: 'hard', hw: .7, hl: .6, h: 1.5, move: 1 },
    mud: { cls: 'area', hw: 1.7, hl: 2.4, area: 'mud' }, ice: { cls: 'area', hw: 2.2, hl: 3.4, area: 'ice' }, water: { cls: 'area', hw: 2.2, hl: 3, area: 'water' }, boost: { cls: 'area', hw: 1.15, hl: 1.7, area: 'boost' },
    ramp: { cls: 'ramp', hw: 1.5, hl: 1.5, h: .85 }, gap: { cls: 'gap', hw: 9, hl: 1.5 },
    tramp: { cls: 'fling', hw: 1.2, hl: 1.2, h: .38 }, cannon: { cls: 'fling', hw: 1.1, hl: 1.3, h: 1.6 }, hoop: { cls: 'ring', hw: 1.05, hl: .4, h: 2 }, spinner: { cls: 'spin', hw: 3.1, hl: 3.1, h: .5, move: 1 }, dropnut: { cls: 'hard', hw: .72, hl: .7, h: 1.4, move: 1 }, belt: { cls: 'area', hw: 4, hl: 3, area: 'belt' }, wind: { cls: 'area', hw: 6, hl: 7, area: 'wind' },
    deck: { cls: 'deck', hw: 1.5, hl: 9.5, h: 1.4 }, zip: { cls: 'zip', hw: 1.3, hl: 18, h: 4 }, river: { cls: 'area', hw: 9, hl: 20, area: 'river' }, rapid: { cls: 'area', hw: 1.35, hl: 3.4, area: 'rapid' }, pawcoin: { cls: 'pick', hw: .6, hl: .55, h: 1.2 },
    snack: { cls: 'pick', hw: .55, hl: .5, h: 1.2 }, big: { cls: 'pick', hw: .7, hl: .6, h: 1.3 }, box: { cls: 'pick', hw: .75, hl: .6, h: 1.5 },
  };
  function smooth(a, w) { const n = a.length, o = new Float64Array(n), r = Math.max(1, Math.round(w / DS / 2)); for (let pass = 0; pass < 2; pass++) { let sum = 0, c = 0; const p = new Float64Array(n + 1); for (let i = 0; i < n; i++) p[i + 1] = p[i] + a[i]; for (let i = 0; i < n; i++) { const lo = Math.max(0, i - r), hi = Math.min(n, i + r + 1); o[i] = (p[hi] - p[lo]) / (hi - lo); } a = Float64Array.from(o); } return a; }
  class Track {
    /* def: { id, world, seed, path: [[length, turn in degrees (right +), climb, width], ...], plan: [...], marks: [...] } */
    constructor(def) {
      this.def = def; const P = def.path, L = this.len = P.reduce((a, p) => a + p[0], 0), n = this.n = Math.round((L + PRE + POST) / DS) + 1; let kap = new Float64Array(n), sl = new Float64Array(n), wd = new Float64Array(n), W = def.width || 8.6; wd.fill(W); let at = 0;
      for (const [len, turn, climb, w] of P) { const a = Math.round((at + PRE) / DS), b = Math.round((at + len + PRE) / DS); if (w) W = w; for (let i = a; i < b; i++) { kap[i] = (turn || 0) * Math.PI / 180 / len; sl[i] = (climb || 0) / len; } for (let i = a; i < n; i++) wd[i] = W; at += len; }
      const end = Math.round((L + PRE) / DS); for (let i = end; i < n; i++) wd[i] = def.width || 8.6;
      kap = smooth(kap, 11); sl = smooth(sl, 13); wd = smooth(wd, 10); this.kap = Float32Array.from(kap); this.sl = Float32Array.from(sl); this.hw = Float32Array.from(wd, x => x / 2); this.bank = Float32Array.from(kap, k => clamp(k * 5.2, -.20, .20));
      const X = this.X = new Float32Array(n), Y = this.Y = new Float32Array(n), Z = this.Z = new Float32Array(n), A = this.yaw = new Float32Array(n); let x = 0, y = 0, z = 0, a = def.yaw0 || 0;
      for (let i = 0; i < n; i++) { X[i] = x; Y[i] = y; Z[i] = z; A[i] = a; const m = a - kap[i] * DS / 2; x += sin(m) * DS; z += cos(m) * DS; y += sl[i] * DS; a -= kap[i] * DS; }
      this.things = []; this.marks = def.marks || []; this.seed = def.seed || 1; this.s0 = -PRE; this.s1 = L + POST; this.nid = 0;
    }
    /* the values of the middle line at s */
    val(a, s) { let t = (s + PRE) / DS; t = t < 0 ? 0 : t > this.n - 1.001 ? this.n - 1.001 : t; const i = t | 0; return a[i] + (a[i + 1] - a[i]) * (t - i); }
    frame(s, o) {
      let t = (s + PRE) / DS; t = t < 0 ? 0 : t > this.n - 1.001 ? this.n - 1.001 : t; const i = t | 0, f = t - i, j = i + 1; o = o || {}; const q = a => a[i] + (a[j] - a[i]) * f;
      o.x = q(this.X); o.y = q(this.Y); o.z = q(this.Z); o.yaw = q(this.yaw); o.slope = q(this.sl); o.bank = q(this.bank); o.kap = q(this.kap); o.hw = q(this.hw); return o;
    }
    /* track space -> world. o gets x, y, z; extra: rx.. = right, ux.. = up, fx.. = forward when full */
    pos(s, x, y, o) { const F = this.frame(s, this._f || (this._f = {})), sy = sin(F.yaw), cy = cos(F.yaw), sb = sin(F.bank), cb = cos(F.bank), k = 1 / Math.sqrt(1 + F.slope * F.slope), h = F.slope * k; o = o || {}; const ex = -cy * cb, ey = -sb, ez = sy * cb, ux = -sy * h * cb - cy * sb, uy = k * cb, uz = -cy * h * cb + sy * sb; o.x = F.x + ex * x + ux * y; o.y = F.y + ey * x + uy * y; o.z = F.z + ez * x + uz * y; return o; }
    add(kind, s, x, o) { const k = K[kind], t = Object.assign({ id: this.nid++, kind, s, x, hw: k.hw, hl: k.hl, h: k.h || 0, y: 0, yaw: 0, sc: 1 }, o || {}); if (o && o.sc && !o.hw) { t.hw = k.hw * o.sc; t.hl = k.hl * o.sc; t.h = (k.h || 0) * o.sc; } this.things.push(t); return t; }
    /* sorts everything and prepares quick look-up by s */
    done() { const T = this.things; T.sort((a, b) => a.s - b.s || a.id - b.id); T.forEach((t, i) => { t.id = i; }); const B = this.BIN = 8, n = Math.ceil((this.s1 - this.s0) / B) + 1; this.bins = Array.from({ length: n }, () => []); for (const t of T) { const r = t.hl + (t.mv && t.mv.k === 's' ? t.mv.a : 0) + .6, a = Math.max(0, Math.floor((t.s - r - this.s0) / B)), b = Math.min(n - 1, Math.floor((t.s + r - this.s0) / B)); for (let i = a; i <= b; i++) this.bins[i].push(t); } return this; }
    near(s) { return this.bins[clamp(Math.floor((s - this.s0) / this.BIN), 0, this.bins.length - 1)]; }
    /* where a moving thing is at race time t. Writes t.cs, t.cx (and t.cy for hoppers) */
    at(o, t) {
      const m = o.mv; if (!m) { o.cs = o.s; o.cx = o.x; o.cy = o.y; return o; } const u = t / m.T + (m.ph || 0), f = u - Math.floor(u); o.cs = o.s; o.cx = o.x; o.cy = o.y;
      if (m.k === 'x') { const c = cos(f * Math.PI * 2); o.cx = o.x + m.a * c; o.dir = -sin(f * Math.PI * 2); }                                    /* to and fro across the road */
      else if (m.k === 'walk') { const q = f < .5 ? f * 2 : 2 - f * 2, e = clamp((q - .06) / .88, 0, 1); o.cx = o.x + m.a * (e * 2 - 1); o.dir = f < .5 ? 1 : -1; o.rest = q < .06 || q > .94 ? 1 : 0; } /* walks over, waits, walks back */
      else if (m.k === 's') { o.cs = o.s + m.a * (1 - 2 * f); o.cx = o.x + (m.w || 0) * sin(f * Math.PI * 4); o.dir = -1; o.on = f > .02 && f < .98 ? 1 : 0; }           /* rolls towards the runners along the road, then starts again */
      else if (m.k === 'roll') { const e = f; o.cx = o.x + m.a * (e * 2 - 1); o.dir = Math.sign(m.a); o.on = f > .01 && f < .99 ? 1 : 0; }                              /* rolls across and is gone */
      else if (m.k === 'swing') { const c = sin(f * Math.PI * 2); o.ang = c * m.g; o.cx = o.x + sin(o.ang) * m.a; o.cy = (1 - cos(o.ang)) * m.a; }                   /* hangs from an arch */
      else if (m.k === 'spin') { o.ang = f * Math.PI * 2 * (m.dir || 1); }                                                                                        /* a turnstile */
      else if (m.k === 'drop') { const q = clamp((f - .52) / .12, 0, 1); o.cy = f < .52 ? 9 : 9 * (1 - q * q) + (f > .64 ? Math.abs(sin((f - .64) * 26)) * .5 * Math.max(0, 1 - (f - .64) * 7) : 0); o.on = f > .5 && f < .97 ? 1 : 0; o.warn = f < .64 ? clamp(f / .52, .15, 1) : 0; }   /* falls from above: first only its shadow, growing */
      return o;
    }
  }
  TT.Track = Track; Track.DS = DS; Track.PRE = PRE; Track.POST = POST;
})(typeof window !== 'undefined' ? window : globalThis);
