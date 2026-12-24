/* Numbers used by the rules and by the pictures. Everything in core/ also runs without a browser (tests, sims). */
(function (g) {
  'use strict';
  const TT = g.TT = g.TT || {};
  TT.clamp = (x, a, b) => x < a ? a : x > b ? b : x; TT.lerp = (a, b, t) => a + (b - a) * t;
  TT.sstep = (a, b, x) => { x = TT.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  TT.damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
  /* a value out of a list of levels; in between two levels when l is not whole */
  TT.lv = (a, l) => { const n = a.length - 1, q = TT.clamp(l, 0, n), i = Math.min(n - 1, Math.floor(q)); return a[i] + (a[i + 1] - a[i]) * (q - i); };
  /* a repeatable stream of random numbers */
  TT.rng = seed => { let a = (seed * 2654435761 ^ 0x9e3779b9) >>> 0; const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (lo, hi) => lo + (hi - lo) * f(); f.i = (lo, hi) => Math.floor(f.r(lo, hi + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.sign = () => f() < .5 ? -1 : 1; return f; };
  const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  TT.noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  TT.fbm = (x, y, o) => { let s = 0, a = .5, t = 0; for (let k = 0; k < (o || 3); k++) { s += a * TT.noise(x + k * 17.3, y - k * 9.1); t += a; a *= .5; x *= 2.03; y *= 2.03; } return s / t; };
  TT.hash = h2;
})(typeof window !== 'undefined' ? window : globalThis);
