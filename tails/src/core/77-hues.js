/* The colours of the Galaxy coat (星河, coat 'd'). The coat is painted once for each animal (models/star.py); every other colour is worked out from that picture, so that it can be changed at any moment and no phone has to fetch more.
   f = what becomes of thirteen colours of the painted coat (SRC: night from deep to light, blue from deep to light, pearl). From them comes one table of twelve numbers that carries over every colour in between. m = the metal of the moon, the jewel and the beak, in linear light.
   s = its night: the sky overhead, half way up and over the hills, the light of the moon and the light from the sky; a = how strong the northern lights are in it.
   The last one, 流光, has no colour of its own: it wanders through the others. */
(function (g) {
  'use strict';
  const TT = g.TT, F32 = Float32Array, hx = s => [0, 2, 4].map(i => parseInt(s.substr(i, 2), 16) / 255), lin = x => x <= 0 ? 0 : x * (x * (x * .305306 + .682171) + .012523), scr = x => x <= 0 ? 0 : x >= 1 ? 1 : 1.055 * Math.pow(x, 1 / 2.4) - .055;
  const SRC = '0d0a38 1b1466 3a21a0 6b2fc6 c24fd6 ff8fca ffd0e4 2140d8 1f86ff 7fe0ff f3eefc fbdcee d8f4ff', WT = [3, 3, 3, 3, 2.5, 2, 1.5, 2, 2, 2, 3, 1.5, 1.5];
  const L = TT.HUES = [
    { k: 'galaxy', n: ['星夜', 'Night'], f: SRC, m: [1.30, .80, .22], s: [[.007, .009, .050], [.032, .030, .160], [.27, .125, .37], [.44, .52, 1.02], [.17, .19, .47]], a: 0 },
    { k: 'aurora', n: ['极光', 'Aurora'], f: '041a26 063846 07625e 0aa078 30e092 9df5b6 dffce4 4a35c8 7f6bff c9bcff f2fbf6 dcf7ea e6e4ff', m: [1.10, .98, .52], s: [[.003, .012, .036], [.007, .046, .088], [.040, .215, .190], [.40, .62, .74], [.13, .25, .33]], a: 1 },
    { k: 'dusk', n: ['晚霞', 'Sunset'], f: '1c0a34 3c1258 86245c d8482c ff8630 ffc468 ffe6e0 c44234 ff7c2c ffc0a4 ffeaf8 ffe0e8 ffe4f4', m: [1.35, .74, .26], s: [[.020, .009, .066], [.115, .026, .135], [.64, .20, .105], [.84, .50, .58], [.30, .18, .33]], a: 0 },
    { k: 'sakura', n: ['樱花', 'Sakura'], f: '360826 641240 a42664 de4c88 ff84ae ffb6ce ffe4ec b83c94 f48cc0 ffd2e6 fff4f6 ffe0e8 fdeaf6', m: [1.30, .72, .58], s: [[.020, .006, .036], [.090, .026, .098], [.44, .175, .29], [.74, .54, .68], [.27, .19, .32]], a: 0 },
    { k: 'ocean', n: ['沧海', 'Ocean'], f: '030f34 052664 094aa2 0d82c4 2dbedc 84e6ea d8fbf6 0a60cc 1cace8 b0fbf0 f0fbff d6f4f8 d2fbf4', m: [.95, 1.04, 1.16], s: [[.002, .009, .050], [.005, .044, .165], [.028, .220, .400], [.36, .60, .98], [.12, .23, .44]], a: 0 },
    { k: 'silver', n: ['银月', 'Silver'], f: '10131e 282e42 485270 7a86a6 b2bdd6 dee5f3 f8faff 56709f 98b4e4 e4f2ff f8faff eaeef8 e2eefc', m: [1.02, 1.06, 1.16], s: [[.007, .009, .020], [.032, .040, .078], [.20, .24, .35], [.60, .66, .88], [.21, .24, .35]], a: 0 },
    { k: 'gold', n: ['鎏金', 'Gold'], f: '120a04 2e1a08 5e3a0e a06a1a e0a83a ffd67a fff2c8 7a3a10 d07a20 ffc25a fff7e6 fdebc8 ffeed0', m: [1.45, .92, .26], s: [[.013, .008, .010], [.078, .038, .020], [.50, .27, .085], [.84, .64, .46], [.29, .22, .21]], a: 0 },
    { k: 'flame', n: ['赤焰', 'Flame'], f: '1c0308 48060c 880c12 ce201a ff581e ffa43a ffe09a a80e34 ff3a4c ffb29c fff4e8 ffdcc4 ffe4dc', m: [1.45, .84, .22], s: [[.020, .004, .012], [.115, .014, .022], [.60, .125, .045], [.86, .50, .46], [.30, .165, .19]], a: 0 },
  ];
  /* a coat is one letter; after the d of the Galaxy coat stands the number of its colour: d = 星夜 (the painted one), d1 = 极光 and so on */
  TT.isGx = c => typeof c === 'string' && c[0] === 'd'; TT.gxHue = c => TT.isGx(c) && H.is(+c.slice(1)) ? +c.slice(1) : 0; TT.gxCoat = i => 'd' + (H.is(i) && i ? i : '');
  /* the table of twelve numbers: the smallest sum of squares over the thirteen pairs */
  const X = SRC.split(' ').map(s => [...hx(s), 1]), fit = (() => {
    const A = [0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => X.reduce((s, x, k) => s + WT[k] * x[i] * x[j], 0))), I = [0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => +(i === j)));
    for (let i = 0; i < 4; i++) { const p = A[i][i]; for (let j = 0; j < 4; j++) { A[i][j] /= p; I[i][j] /= p; } for (let r = 0; r < 4; r++) if (r !== i) { const q = A[r][i]; for (let j = 0; j < 4; j++) { A[r][j] -= q * A[i][j]; I[r][j] -= q * I[i][j]; } } }
    return f => { const Y = f.split(' ').map(hx), o = []; for (let c = 0; c < 3; c++) { const b = [0, 1, 2, 3].map(i => X.reduce((s, x, k) => s + WT[k] * x[i] * Y[k][c], 0)); for (let i = 0; i < 4; i++) o.push(I[i].reduce((s, v, j) => s + v * b[j], 0)); } return o; };
  })();
  /* a colour as it is on the screen (0..1), by the table M */
  const turn = (M, c) => [0, 4, 8].map(i => Math.min(1, Math.max(0, M[i] * c[0] + M[i + 1] * c[1] + M[i + 2] * c[2] + M[i + 3])));
  /* a light (linear, also brighter than 1): its tint is turned, its strength stays */
  const glow = (M, c) => { const k = Math.max(c[0], c[1], c[2], 1e-5); return turn(M, c.map(x => scr(x / k))).map(x => lin(x) * k); };
  /* everything a picture needs to know about one colour, in one list of numbers, so that two of them can be mixed:
     0 the table; 12 what white, red, yellow, green, cyan, blue and magenta light turn into (see G in HUEGL); 33 the tint of the coat's own light; 36, 39 the same for the pearl parts; 42 the metal; 45 its light part;
     48 the sky of its night overhead, 51 half way up, 54 over the hills; 57 the light of the moon, 60 from the sky, 63 from the ground; 66 the haze, 69 the glow in it; 72, 75 what the far hills are multiplied with and what is added; 78 northern lights */
  const N = 79, KEY = ['ffffff', 'ff7aa8', 'ffd98a', '7fe0ff', '62ccff', '3a50ff', 'd862ff'], all = L.map((q, n) => {
    const a = new F32(N), M = fit(q.f); a.set(M); if (!n) a.set([1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1.05, .95, 1.25, .62, .60, .72, .60, .57, .80], 12);
    else { const W = turn(M, [1, 1, 1]).map(lin), w = Math.max(...W); KEY.forEach((s, i) => { const c = turn(M, hx(s)).map(lin), k = Math.max(...c, .01); a.set(c.map(x => x / k), 12 + i * 3); }); a.set(q.m.map(x => x / q.m[0]), 18); a.set(W.map(x => x / w * 1.10), 33); a.set(W.map(x => x / w * .66), 36); a.set(W.map(x => x / w * .68), 39); }
    a.set(q.m, 42); a.set(n ? q.m.map(x => x * .55 + .55) : [1.25, 1.08, .74], 45);
    const [top, mid, low, sun, sky] = q.s, hill = n ? mid.map((x, i) => x * .26 + low[i] * .04) : [.020, .012, .050]; [top, mid, low, sun, sky, n ? sky.map(x => x * .41) : [.08, .08, .19], n ? mid.map((x, i) => (x + low[i]) * .55) : [.15, .14, .36], n ? low.map(x => x * 1.1) : [.40, .25, .58], n ? hill.map(x => x * 4.2 + .012) : [.085, .080, .200], hill, [q.a]].forEach((c, i) => a.set(c, 48 + i * 3)); return a;
  });
  L.push({ k: 'prism', n: ['流光', 'Prism'], m: [1.25, 1.0, .74] }); /* only neighbours that mix well: green into gold would be olive on the way, and gold itself is too brown beside the others */ const WAY = [0, 4, 1, 4, 0, 3, 2, 3], TURN = 24;
  const H = TT.Hue = {
    N, TURN, PRISM: L.length - 1, is: i => Number.isInteger(i) && i >= 0 && i < L.length, all,
    /* the numbers of colour i at the time t (only 流光 looks at the time), written into o */
    at(i, t, o) { o = o || new F32(N); if (i !== H.PRISM) { o.set(all[i] || all[0]); return o; } const u = ((t || 0) / TURN % 1 + 1) % 1 * WAY.length, j = Math.floor(u), k = u - j, e = k * k * (3 - 2 * k), a = all[WAY[j]], b = all[WAY[(j + 1) % WAY.length]]; for (let n = 0; n < N; n++) o[n] = a[n] + (b[n] - a[n]) * e; /* half way between two colours lies a dull one: a little more colour there */ const s = 1 + 1.2 * e * (1 - e); for (let n = 0; n < 4; n++) { const y = .3 * o[n] + .59 * o[n + 4] + .11 * o[n + 8]; for (let c = n; c < 12; c += 4) o[c] = y + (o[c] - y) * s; } o[78] = Math.max(.55, o[78]); return o; },
    /* what light c turns into */
    light(a, c) { /* a = the numbers of a colour */ const w = Math.min(c[0], c[1], c[2]), r = c[0] - w, q = c[1] - w, b = c[2] - w, y = Math.min(r, q), k = Math.min(q, b), m = Math.min(b, r), v = [w, r - y - m, y, q - y - k, k, b - k - m, m]; return [0, 1, 2].map(i => { let s = 0; for (let n = 0; n < 7; n++) s += v[n] * a[12 + n * 3 + i]; return s; }); },
    turn, glow, hx, lin, scr,
  };
  /* for the shaders: G turns a light in the original colours into the colour that is worn. White stays nearly white */
  TT.HUEGL = `uniform vec3 uHu[7];
vec3 G(vec3 c){ float w = min(c.r, min(c.g, c.b)); c -= w; float y = min(c.r, c.g), k = min(c.g, c.b), m = min(c.b, c.r); return uHu[0] * w + uHu[1] * (c.r - y - m) + uHu[2] * y + uHu[3] * (c.g - y - k) + uHu[4] * k + uHu[5] * (c.b - k - m) + uHu[6] * m; }`;
  /* ---- the colour of one animal: the numbers that its fur, its eyes and everything round it look at, and the change from one colour to the next */
  TT.Dye = class {
    /* lid = the colour of its eyelids as painted, lidT = where the colour of the lids goes */
    constructor(i, lid, lidT) {
      this.i = H.is(i) ? i : 0; this.t = 0; this.k = 1; this.a = H.at(this.i, 0); this.b = new F32(N); this.o = new F32(N); this.fm = new F32(24); this.gx = new F32(30); this.lid = lid; this.lidT = lidT; const v = x => ({ value: x }), a = this.a;
      this.u = { uFm: v(this.fm), uWv: v([1, 0]), uGx: v(this.gx), uHu: v(a.subarray(12, 33)), uMt: v(a.subarray(42, 45)), uMs: v(a.subarray(45, 48)) }; this.set();
    }
    /* another colour: it runs up the animal like a wave. now = at once */
    to(i, now) { if (!H.is(i) || i === this.i && !now) return; this.o.set(this.a); this.i = i; this.k = now ? 1 : 0; this.set(); }
    step(dt) { if (this.k >= 1 && this.i !== H.PRISM) return; this.t += dt; this.k = Math.min(1, this.k + dt / 1.15); this.set(); }
    set() {
      const a = this.a, b = this.b, k = this.k, e = k * k * (3 - 2 * k), pr = this.i === H.PRISM, fm = this.fm; H.at(this.i, this.t, b); if (k < 1) for (let n = 0; n < N; n++) a[n] = this.o[n] + (b[n] - this.o[n]) * e; else a.set(b);
      for (let n = 0; n < 12; n++) fm[n] = b[n]; if (k < 1) for (let n = 0; n < 12; n++) fm[12 + n] = this.o[n]; else if (pr) { H.at(this.i, this.t + 4.2, this.o); for (let n = 0; n < 12; n++) fm[12 + n] = this.o[n]; }
      this.u.uWv.value[0] = k; this.u.uWv.value[1] = k >= 1 && pr ? 1 : 0; [[1.9, 1.9, 2.3], [1, .75, 1.6], [.7, 1.1, 1.7], [.12, .62, 1], [.42, .22, 1], [1, .28, .8]].forEach((c, i) => this.gx.set(H.light(a, c), i * 3)); this.gx.set(a.subarray(33, 42), 18); for (let i = 0; i < 3; i++) this.gx[27 + i] = a[42 + i] / L[0].m[i];
      if (this.lid && this.lidT) { const c = turn(a, this.lid.map(x => scr(x / .72))).map(x => lin(x) * .72); this.lidT.setRGB(...c); }
    }
    /* a light in the original colours, as it is now (for sparks, dust and the like) */
    light(c) { return H.light(this.a, c); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
