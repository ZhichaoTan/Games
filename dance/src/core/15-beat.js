/* Finds the beat of any song: DN.Beat.analyse(mono samples, rate, progress?) -> features (plain numbers and typed arrays, go through postMessage), DN.Beat.plan(features, { mul, beat, ms, whole }) -> what a song needs: { bpm, beats, len, secs, grid, lv, root, cut, fit, warn }.
   cut = { t0: where beat 0 lies in the file, spb: seconds a beat takes in the file, beats, tail, natural (the song ends by itself), warp: null | [seconds that every 4th beat lies off the straight line] }.
   DN.Beat.src(cut, beat) -> second in the file; the page lays the sound on 60 / bpm (one digit after the point) with it.
   Everything is inside make(), so that its own text can run in a worker: '(' + DN.Beat.make + ')()'. Tempo is one number for the whole song; where the players drift a little, the page bends the sound to the straight line (warp). */
(function (g) {
  'use strict';
  const DN = g.DN = g.DN || {};
  const make = function () {
    'use strict';
    const H = 256, NB = 5, P0 = 50, NP = 42, PI2 = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, SR = 22050, FPS = SR / H;
    /* ---- a real FFT of n points (n a power of 2): f.run(input from o, window) -> f.mag, n/2 + 1 magnitudes */
    const fft = n => {
      const m = n >> 1, re = new Float32Array(m), im = new Float32Array(m), mag = new Float32Array(m + 1), rev = new Uint16Array(m), cs = new Float32Array(m), sn = new Float32Array(m), win = new Float32Array(n); let b = 0; while (1 << b < m) b++;
      for (let i = 0; i < m; i++) { let r = 0; for (let k = 0; k < b; k++) if (i >> k & 1) r |= 1 << b - 1 - k; rev[i] = r; cs[i] = Math.cos(PI2 * i / n); sn[i] = Math.sin(PI2 * i / n); } for (let i = 0; i < n; i++) win[i] = .5 - .5 * Math.cos(PI2 * (i + .5) / n);
      return { mag, run(x, o) {
        for (let i = 0; i < m; i++) { const j = rev[i], a = o + 2 * i, u = a >= 0 && a < x.length ? x[a] : 0, v = a + 1 >= 0 && a + 1 < x.length ? x[a + 1] : 0; re[j] = u * win[2 * i]; im[j] = v * win[2 * i + 1]; }
        for (let s = 2; s <= m; s <<= 1) { const h = s >> 1, st = n / s; for (let k = 0; k < h; k++) { const c = cs[k * st], d = -sn[k * st]; for (let i = k; i < m; i += s) { const j = i + h, xr = re[j] * c - im[j] * d, xi = re[j] * d + im[j] * c; re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi; } } }
        for (let i = 0; i <= m; i++) { const a = i % m, j = (m - i) % m, er = (re[a] + re[j]) / 2, ei = (im[a] - im[j]) / 2, or = (im[a] + im[j]) / 2, oi = (re[j] - re[a]) / 2, c = i < m ? cs[i] : -1, d = i < m ? -sn[i] : 0; mag[i] = Math.hypot(er + or * c - oi * d, ei + or * d + oi * c); }
        return mag; } };
    };
    const quant = (a, q) => { const b = Array.from(a).filter(v => v === v).sort((x, y) => x - y); return b.length ? b[clamp(Math.floor(q * b.length), 0, b.length - 1)] : 0; };
    const at = (a, i) => { if (i < 0 || i >= a.length - 1) return 0; const k = Math.floor(i), f = i - k; return a[k] * (1 - f) + a[k + 1] * f; };

    /* ---- step 1: from sound to curves. A generator: gives back how far it is (0..1), so that the page can also run it in small bites */
    function* steps(x) {
      const F = Math.max(1, Math.floor(x.length / H)), W = 1024, f1 = fft(W), hz = SR / W; let peak = 1e-9; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > peak) peak = v; } const gain = 1 / peak;
      /* 40 bands; the rise of each against the loudest neighbour two frames ago */
      const edge = []; for (let i = 0; i <= 40; i++) edge.push(32 * Math.pow(10400 / 32, i / 40)); const lo = edge.map((e, i) => Math.max(1, Math.round(e / hz))); for (let i = 1; i <= 40; i++) if (lo[i] <= lo[i - 1]) lo[i] = lo[i - 1] + 1; const nb = 40;
      const grp = i => { const c = (lo[i] + lo[i + 1]) / 2 * hz; return c < 140 ? 0 : c < 450 ? 1 : c < 1900 ? 2 : c < 5500 ? 3 : 4; }, G = Array.from({ length: nb }, (_, i) => grp(i)), cnt = [0, 0, 0, 0, 0]; G.forEach(v => cnt[v]++);
      const flux = new Float32Array(F * NB), en = new Float32Array(F), low = new Float32Array(F), hist = [new Float32Array(nb), new Float32Array(nb), new Float32Array(nb)];
      for (let f = 0; f < F; f++) {
        const m = f1.run(x, f * H - W / 2), cur = hist[f % 3], old = hist[(f + 1) % 3]; let e = 0, l = 0;
        for (let i = 0; i < nb; i++) { let s = 0; const b = Math.min(lo[i + 1], m.length); for (let k = lo[i]; k < b; k++) s += m[k] * m[k]; s /= lo[i + 1] - lo[i]; const c = i < 6 ? .35 : 1; e += s * c * (lo[i + 1] - lo[i]); if (G[i] === 0) l += s; cur[i] = Math.log1p(12 * gain * Math.sqrt(s)); }
        if (f > 1) for (let i = 0; i < nb; i++) { const p = Math.max(old[i], i ? old[i - 1] : 0, i < nb - 1 ? old[i + 1] : 0), d = cur[i] - (G[i] === 0 ? old[i] : p); if (d > 0) flux[f * NB + G[i]] += d / cnt[G[i]]; }
        en[f] = Math.sqrt(e) * gain; low[f] = Math.sqrt(l) * gain; if (f % 400 === 399) yield .5 * f / F;
      }
      /* pitch: how strongly each half tone from D3 up sounds (with its overtones), every 1024 samples */
      const N = 4096, f2 = fft(N), hp = 1024, K = Math.max(1, Math.floor(x.length / hp)), pit = new Uint8Array(K * NP), chr = new Float32Array(K * 12), bas = new Float32Array(K * 12), h2 = SR / N, wh = new Float32Array(N / 2 + 1), bin = Array.from({ length: NP + 30 }, (_, i) => 440 * Math.pow(2, (P0 + i - 69) / 12) / h2), sal = new Float32Array(NP);
      for (let k = 0; k < K; k++) {
        const m = f2.run(x, k * hp - N / 2); let run = 0; const R = 24; for (let i = 0; i < R; i++) run += m[i]; for (let i = 0; i <= N / 2; i++) { run += (i + R < m.length ? m[i + R] : 0) - (i - R - 1 >= 0 ? m[i - R - 1] : 0); wh[i] = Math.max(0, m[i] / (run / (2 * R + 1) + .02 * peak * 8) - .9); }
        const top = b => { const i = Math.round(b); return i < 2 || i > 2000 ? 0 : Math.max(wh[i - 1] * .7, wh[i], wh[i + 1] * .7); };
        for (let p = 0; p < NP; p++) { const b = bin[p]; let s = 0; for (let h = 1; h <= 5; h++) s += top(b * h) * [0, 1, .7, .5, .35, .25][h]; sal[p] = top(b) > .15 ? s : s * .4; chr[k * 12 + (p + P0) % 12] += Math.sqrt(top(b)); }
        for (let p = 0; p < NP; p++) pit[k * NP + p] = clamp(sal[p] * 22, 0, 255);
        for (let p = 28; p < 52; p++) { const b = 440 * Math.pow(2, (p - 69) / 12) / h2, i = Math.floor(b); bas[k * 12 + p % 12] += (m[i] * (1 - b + i) + m[i + 1] * (b - i)) * gain / 50; }
        if (k % 100 === 99) yield .5 + .42 * k / K;
      }
      /* a fine curve of attacks, 2.9 ms a step, for the exact place of the beat */
      const Q = 64, n = Math.floor(x.length / Q), fine = new Float32Array(n), ea = new Float32Array(n), eb = new Float32Array(n); let lp = 0, l2 = 0, pv = 0; const a = 1 - Math.exp(-PI2 * 160 / SR);
      for (let i = 0; i < n; i++) { let s = 0, t = 0; for (let j = i * Q; j < i * Q + Q; j++) { const v = x[j] * gain; lp += (v - lp) * a; l2 += (lp - l2) * a; const d = v - pv; pv = v; s += l2 * l2; t += d * d; } ea[i] = Math.log(1e-6 + s / Q); eb[i] = Math.log(1e-7 + t / Q); }
      const rise = (e, i) => Math.max(0, (e[i] + e[i + 1] + e[i + 2]) / 3 - Math.max((e[i - 1] + e[i - 2] + e[i - 3]) / 3, e[i - 1] - .1) - .15);
      for (let i = 3; i < n - 3; i++) fine[i] = Math.min(4, rise(eb, i)) + .8 * Math.min(4, rise(ea, i));
      yield .95; const o = beats(flux, en, F, fine); o.dur = x.length / SR; o.flux = flux; o.en = en; o.low = low; o.pit = pit; o.chr = chr; o.bas = bas; o.F = F; o.K = K; o.v = 1; o.fine = null; return o;
    }

    /* ---- step 2: tempo and beats from the curves */
    const LAG = 1.1 / FPS;                    // the curves say "now" a little later than the sound
    function curve(flux, F) {
      /* one curve from the five bands: each against its own usual height, then the slow part taken away */
      const D = new Float32Array(F), w = [1.3, .7, .9, 1, .6]; for (let b = 0; b < NB; b++) { let s = 0, m = 0; for (let f = 0; f < F; f++) { const v = flux[f * NB + b]; s += v * v; } s = Math.sqrt(s / F) + 1e-6; for (let f = 0; f < F; f++) { m = Math.min(4, flux[f * NB + b] / s); D[f] += w[b] * m; } }
      const R = Math.round(FPS * .4), o = new Float32Array(F); let r = 0; for (let f = 0; f < Math.min(F, R); f++) r += D[f]; for (let f = 0; f < F; f++) { if (f + R < F) r += D[f + R]; if (f - R - 1 >= 0) r -= D[f - R - 1]; o[f] = Math.max(0, D[f] - 1.05 * r / (Math.min(F, f + R + 1) - Math.max(0, f - R))); } return o;
    }
    function beats(flux, en, F, fine) {
      const D = curve(flux, F), ref = quant(en, .9); let a = 0, z = F - 1; while (a < z && en[a] < ref * .02) a++; while (z > a && en[z] < ref * .015) z--; const n = z - a + 1; if (n < FPS * 8) return { bpm: 0, fit: 0, a: a / FPS, z: z / FPS };
      let pw = 0; for (let f = a; f <= z; f++) pw += D[f] * D[f]; pw = pw / n + 1e-9;
      const L = Math.min(n - 1, Math.ceil(FPS * 17)), ac = new Float32Array(L + 1); for (let l = 1; l <= L; l++) { let s = 0; for (let f = a; f <= z - l; f++) s += D[f] * D[f + l]; ac[l] = s / (n - l * .5) / pw; } let base = 0; for (let l = 40; l <= L; l++) base += ac[l]; base /= L - 39;
      const near = l => { let v = 0; for (let d = -1.2; d <= 1.2; d += .4) v = Math.max(v, at(ac, l + d * Math.min(1, l / 60)) - Math.abs(d) * .004); return v - base; };
      /* a tempo is good when the song repeats after 1, 2, 4, 8 and 16 of its beats */
      const comb = bpm => { const l = FPS * 60 / bpm; return near(l) * .8 + near(2 * l) + near(4 * l) * 1.5 + near(8 * l) * 1.2 + (16 * l < L ? near(16 * l) * 1.1 : 0) + near(l / 2) * .35 - near(l * 1.5) * .3; }, prior = b => Math.exp(-.5 * Math.pow(Math.log2(b / 118) / .85, 2)), C = [];
      for (let b = 78; b <= 176; b *= 1.0025) C.push([b, comb(b) * prior(b)]);
      const peaks = C.filter((c, i) => c[1] > 0 && (!i || c[1] >= C[i - 1][1]) && (i === C.length - 1 || c[1] >= C[i + 1][1])).sort((p, q) => q[1] - p[1]).slice(0, 8); if (!peaks.length) return { bpm: 0, fit: 0, a: a / FPS, z: z / FPS };
      /* all the beats of the song as one long wave: the exact tempo is where the waves of the beat, its half and its quarter add up most */
      const wave = (T, h, f0, f1) => { let re = 0, im = 0; const w = PI2 * h / T; for (let f = f0; f <= f1; f++) if (D[f] > 0) { re += D[f] * Math.cos(w * f); im += D[f] * Math.sin(w * f); } return [re, im]; }, pow = (T, f0, f1) => { let s = 0; for (const [h, w] of [[1, 1], [2, .8], [4, .6]]) { const v = wave(T, h, f0, f1); s += w * Math.hypot(v[0], v[1]); } return s; };
      const fineT = b => { let T = FPS * 60 / b, st = T * T / n / 4, best = 0, bt = T, r = Math.min(16, Math.ceil(T * .012 / st)); for (let i = -r; i <= r; i++) { const v = pow(T + i * st, a, z); if (v > best) { best = v; bt = T + i * st; } } for (let s = st / 2; s > T * T / n / 400; s /= 2) for (const t of [bt - s, bt + s]) { const v = pow(t, a, z); if (v > best) { best = v; bt = t; } } return [bt, best]; };
      let bpm = peaks[0][0];
      /* slow or twice as fast? twice, when the quarter beats are as busy as only half beats are */
      for (const m of [2, .5]) { const o = peaks[0][0] * m; if (o < 78 || o > 176) continue; const s = m === 2 ? peaks[0][0] : o, T = FPS * 60 / s, q = eighth(D, T, a, z); if (m === 2 ? q > .5 || backbeat(flux, D, T, a, z) : q < .3 && !backbeat(flux, D, T, a, z)) bpm = o; }
      let [T] = fineT(bpm);
      const best = track(D, T, a, z), line = fitLine(best, T), Dm = soft(D), val = f => at(Dm, f); let qs = 0, qd = 0, N = 0; const T1 = T;
      const lineAt = (T, ph) => { let s = 0, c = 0; for (let f = ph; f <= z; f += T) if (f >= a) { s += val(f); c++; } return s / Math.max(1, c); };
      let ph = phase(D, T, a, z); qs = lineAt(T, ph); for (const f of best) { qd += val(f); N++; } qd /= Math.max(1, N);
      /* the straight line may be a hair wrong; also try the line through the tracked beats */
      if (line && Math.abs(line.T / T - 1) < .01) { const p2 = phase(D, line.T, a, z), q2 = lineAt(line.T, p2); if (q2 > qs * 1.03) { T = line.T; ph = p2; qs = q2; } }
      let mean = 0; for (let f = a; f <= z; f++) mean += Dm[f]; mean = mean / n + 1e-6;
      const off = drift(D, T, ph, a, z), steady = qs >= .93 * qd || qs >= .8 * qd && off.max < .03 || qs >= .6 * qd && off.max < .012 && qs > 2.5 * mean, o = { a: a / FPS, z: z / FPS, steady, q: [qs / mean, qd / mean], off: off.max };
      if (steady) { let b = 60 * FPS / T; const r = Math.round(b), err = Math.abs(60 / b - 60 / r) * (n / T); if (err < .012) { b = r; T = 60 * FPS / b; ph = phase(D, T, a, z); } o.bpm = b; o.t = ph / FPS - LAG; o.warp = null; o.fit = qs / mean; const sh = exact(fine, o.t, 60 / b, o.a, o.z, 8); o.t += sh; }
      else {
        /* the players breathe: follow them, smoothed over two bars */
        const B = best.slice(); while (B.length > 4 && val(B[0]) < mean) B.shift(); const s = smooth(B, D, Math.max(4, Math.round(5 * .5 / (T / FPS)))), tt = s.map(f => f / FPS - LAG); const l2 = fitLine(s, T1); o.bpm = 60 * FPS / l2.T; o.t = tt[0]; o.warp = tt; let q = 0; for (const f of s) q += val(f); o.fit = q / s.length / mean;
        const sh = exactW(fine, tt); for (let i = 0; i < tt.length; i++) tt[i] += sh; o.t = tt[0]; let mx = 0; for (let i = 8; i < tt.length; i++) mx = Math.max(mx, Math.abs((tt[i] - tt[i - 8]) / 8 * o.bpm / 60 - 1)); o.bend = mx;
      }
      return o;
    }
    const soft = D => { const o = new Float32Array(D.length); for (let i = 1; i < D.length - 1; i++) o[i] = Math.max(D[i], .85 * D[i - 1], .85 * D[i + 1]); return o; };
    /* how much happens on the quarters of a beat, against its half and whole */
    function eighth(D, T, a, z) { const ph = phase(D, T, a, z), s = [0, 0, 0, 0], M = soft(D); let n = 0; for (let f = ph; f + T <= z; f += T) { for (let k = 0; k < 4; k++) s[k] += at(M, f + k * T / 4); n++; } const on = Math.max(s[0], s[2]) + 1e-6; return (s[1] + s[3]) / 2 / on; }
    /* a snare on every beat of the slow count, and none between: the song is counted twice as fast */
    function backbeat(flux, D, T, a, z) { const ph = phase(D, T, a, z), s = [0, 0, 0, 0], l = [0, 0, 0, 0]; for (let f = ph; f + 2 * T <= z; f += 2 * T) for (let k = 0; k < 4; k++) { let v = 0, w = 0; for (let d = -1; d <= 1; d++) { const i = Math.round(f + k * T / 2) + d; if (i >= 0) { v = Math.max(v, Math.min(flux[i * NB + 2], flux[i * NB + 3])); w = Math.max(w, flux[i * NB]); } } s[k] += v; l[k] += w; } const lm = Math.max(...l) + 1e-6; for (let i = 0; i < 4; i++) s[i] *= 1 - .95 * l[i] / lm; const k = s[0] + s[2] > s[1] + s[3] ? 0 : 1, u = Math.min(s[k], s[k + 2]), w = Math.max(s[k], s[k + 2]), o = (s[1 - k] + s[3 - k]) / 2; return u > .7 * w && u > 1.7 * o; }
    function phase(D, T, a, z) { const M = soft(D), N = 48; let best = -1, bp = 0; for (let i = 0; i < N; i++) { const p = i * T / N; let s = 0; for (let f = a - (a % T) + p; f <= z; f += T) if (f >= a) s += at(M, f) + .35 * at(M, f + T / 2) + .12 * (at(M, f + T / 4) + at(M, f + 3 * T / 4)); if (s > best) { best = s; bp = a - (a % T) + p; } } let p = bp, st = T / N; for (let r = 0; r < 4; r++) { st /= 2; for (const q of [bp - st, bp + st]) { let s = 0; for (let f = q; f <= z; f += T) if (f >= a) s += at(D, f) + .35 * at(D, f + T / 2); if (s > best * 1.0001 && r > 1) { p = q; best = s; } } } while (p < a - T / 4) p += T; return p; }
    /* dynamic programming (Ellis 2007): the row of beats that hits the most attacks and keeps its steps even */
    function track(D, T, a, z) {
      const n = z - a + 1, C = new Float32Array(n), B = new Int32Array(n), d0 = Math.round(T * .55), d1 = Math.round(T * 1.8), pen = new Float32Array(d1 + 1); let sd = 0; for (let f = a; f <= z; f++) sd += D[f] * D[f]; sd = Math.sqrt(sd / n) + 1e-6; for (let d = d0; d <= d1; d++) { const l = Math.log(d / T); pen[d] = -90 * l * l; }
      for (let i = 0; i < n; i++) { let v = -1e9, k = -1; for (let d = d0; d <= d1 && d <= i; d++) { const s = C[i - d] + pen[d]; if (s > v) { v = s; k = i - d; } } const own = D[a + i] / sd + .5 * ((D[a + i - 1] || 0) + (D[a + i + 1] || 0)) / sd; if (v > 0) { C[i] = v + own; B[i] = k; } else { C[i] = own; B[i] = -1; } }
      let e = n - 1; for (let i = Math.max(0, n - d1); i < n; i++) if (C[i] > C[e]) e = i; const o = []; while (e >= 0) { o.push(e + a); e = B[e]; } return o.reverse();
    }
    function fitLine(b, T0) { const n = b.length; if (n < 8) return null; const w = new Float32Array(n).fill(1); let T = T0, c = b[0]; for (let it = 0; it < 6; it++) { let sw = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (let i = 0; i < n; i++) { sw += w[i]; sx += w[i] * i; sy += w[i] * b[i]; xx += w[i] * i * i; xy += w[i] * i * b[i]; } T = (sw * xy - sx * sy) / (sw * xx - sx * sx); c = (sy - T * sx) / sw; for (let i = 0; i < n; i++) { const r = Math.abs(b[i] - c - T * i); w[i] = 1 / (1 + Math.pow(r / 2, 2)); } } return { T, c }; }
    /* how far the song wanders from the straight line: the place of the attacks in windows of 24 beats */
    function drift(D, T, ph, a, z) { let max = 0, d = 0; const W = 24 * T, out = []; for (let s = ph; s + W <= z; s += W / 2) { let bv = -1, bd = d; for (let q = d - T / 8; q <= d + T / 8; q += .5) { let v = 0; for (let f = s + q; f < s + W; f += T) v += at(D, f) + .5 * at(D, f + T / 2) + .2 * (at(D, f + T / 4) + at(D, f + T * .75)); v *= 1 - .04 * Math.abs(q - d); if (v > bv) { bv = v; bd = q; } } d = bd; out.push(d / FPS); } if (out.length) { const m = quant(out, .5); for (const v of out) max = Math.max(max, Math.abs(v - m)); } return { max, out }; }
    function smooth(b, D, R) {
      /* a straight line through the 2R + 1 beats around each beat, the clear ones count more */
      const n = b.length, o = []; for (let i = 0; i < n; i++) { let sw = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) { const u = (j - i) / (R + 1), w = (1 - u * u) * (1 - u * u) * (.15 + Math.min(3, D[Math.round(b[j])] || 0)), y = b[j]; sw += w; sx += w * (j - i); sy += w * y; xx += w * (j - i) * (j - i); xy += w * (j - i) * y; } const k = sw * xx - sx * sx; o.push(k > 1e-6 ? (sy * xx - sx * xy) / k : sy / sw); } return o;
    }
    /* folds the fine curve over all beats and looks for the start of the attack near the place found so far. at most `lim` hundredths of a second away */
    const FQ = SR / 64, EARLY = -.0020;
    function edgeOf(h, R) { let m = 0, k = R; const s = h.map((v, i) => (h[Math.max(0, i - 1)] + 2 * v + h[Math.min(h.length - 1, i + 1)]) / 4); for (let i = 0; i < s.length; i++) { const w = s[i] * (1 - .35 * Math.abs(i - R) / R); if (w > m) { m = w; k = i; } } const lo = quant(s, .3); let i = k; while (i > 0 && s[i - 1] > lo + (s[k] - lo) * .5) i--; const p = i > 0 ? i - (s[i] - lo - (s[k] - lo) * .5) / Math.max(1e-6, s[i] - s[i - 1]) : i; return (p - R) / FQ + 1.5 / FQ - EARLY; }
    function exact(fine, t, T, a, z) { const R = Math.round(Math.min(.045, T / 9) * FQ), h = new Array(2 * R + 1).fill(0); for (let k = Math.ceil((a - t) / T); t + k * T < z; k++) for (const [o, w] of [[0, 1], [.5, .4]]) { const c = (t + (k + o) * T) * FQ; for (let i = -R; i <= R; i++) h[i + R] += w * at(fine, c + i); } return edgeOf(h, R); }
    function exactW(fine, tt) { const R = Math.round(.045 * FQ), h = new Array(2 * R + 1).fill(0); for (const t of tt) for (let i = -R; i <= R; i++) h[i + R] += at(fine, t * FQ + i); return edgeOf(h, R); }

    /* ---- step 3: what the game needs, for the tempo and the bar line that the player has settled on. Quick, may be called on every tap */
    /* o: { mul: 1 | 2 | .5, beat: move the bar line by so many beats, half: and by half a beat, ms: move everything, max: most seconds, whole } */
    function plan(an, o) {
      o = o || {}; const mul = o.mul || 1, bpm = an.bpm * mul, T = 60 / bpm, ms = (o.ms || 0) / 1000, F = an.F, W = an.warp, fl = an.flux; if (!an.bpm) return null;
      /* seconds in the file of beat i (of the tempo found, not of the tempo chosen) */
      const T1 = 60 / an.bpm, raw = W ? i => { const n = W.length - 1; if (i <= 0) return W[0] + i * T1; if (i >= n) return W[n] + (i - n) * T1; const k = Math.floor(i); return W[k] + (W[k + 1] - W[k]) * (i - k); } : i => an.t + i * T1;
      const pk = (b, t) => { const c = (t + LAG) * FPS, i = Math.round(c); let v = 0; for (let d = -1; d <= 1; d++) { const j = i + d; if (j < 0 || j >= F) continue; const q = fl[j * NB + b] * (1 - .12 * Math.abs(j - c)); if (q > v) v = q; } return v; };
      /* ---- where the bar begins: eight half beats, eight guesses */
      const t0 = i => raw(i / mul), nB = Math.floor((an.z - an.t) / T), first = -Math.floor(Math.max(0, an.t - an.a) / T + .15), S = [], ref = []; for (let b = 0; b < NB; b++) { const v = []; for (let j = first * 2; j < nB * 2; j++) v.push(pk(b, t0(j / 2))); S.push(v); ref.push(quant(v, .9) + 1e-6); }
      const M = S[0].length, E = v => (v - 0) , kick = [], snare = [], all = []; for (let j = 0; j < M; j++) { const n = b => Math.min(1.4, S[b][j] / ref[b]); kick.push(n(0)); snare.push(Math.sqrt(n(2) * n(3)) * (1 - .35 * n(0))); all.push(.5 * n(0) + .3 * n(1) + .3 * n(2) + .3 * n(3) + .1 * n(4)); }
      const hop = 1024 / SR, chro = (a, t0, t1, src) => { const i0 = Math.max(0, Math.round(t0 / hop)), i1 = Math.min(an.K - 1, Math.max(i0, Math.round(t1 / hop))); for (let k = i0; k <= i1; k++) for (let p = 0; p < 12; p++) a[p] += src[k * 12 + p]; let s = 0; for (const v of a) s += v * v; s = Math.sqrt(s) + 1e-9; for (let p = 0; p < 12; p++) a[p] /= s; return a; }, cos = (a, b) => { let s = 0; for (let p = 0; p < a.length; p++) s += a[p] * b[p]; return s; };
      const H1 = [], B1 = []; for (let j = 0; j < M; j++) { const t = t0(first + j / 2), u = t0(first + j / 2 + .5); H1.push(chro(new Float32Array(12), t + .03, u, an.chr)); B1.push(chro(new Float32Array(12), t + .03, u, an.bas)); }
      const chg = H1.map((v, j) => j < 2 || j > M - 2 ? 0 : (1 - cos(H1[j - 1], v)) * .5 + (1 - cos(H1[j - 2], H1[Math.min(M - 1, j + 1)])) * .5 + .7 * (1 - cos(B1[j - 1], v === v ? B1[j] : v)) * .5 + .7 * (1 - cos(B1[j - 2], B1[Math.min(M - 1, j + 1)])) * .5);
      /* how much the song changes around each beat: the 8 beats before against the 8 after */
      const nb = M >> 1, V = []; for (let i = 0; i < nb; i++) { const a = Math.max(0, Math.round((t0(first + i)) * FPS)), z = Math.min(F - 1, Math.round(t0(first + i + 1) * FPS)); let e = 0, l = 0, n = 0; const q = [0, 0, 0, 0, 0]; for (let f = a; f < z; f++) { e += an.en[f] * an.en[f]; l += an.low[f] * an.low[f]; for (let b = 0; b < NB; b++) q[b] += fl[f * NB + b]; n++; } n = n || 1; V.push([Math.log10(1e-5 + e / n) * .55, Math.log10(1e-6 + l / n) * .35, ...q.map((v, b) => v / n / ref[b] * 3), ...Array.from(H1[2 * i], (v, p) => (v + H1[2 * i + 1][p]) * .4)]); }
      const mv = (a, z) => { const o = new Float32Array(V[0] ? V[0].length : 1); a = Math.max(0, a); z = Math.min(nb, z); for (let i = a; i < z; i++) for (let d = 0; d < o.length; d++) o[d] += V[i][d] / (z - a); return o; }, nov = []; for (let i = 0; i < nb; i++) { if (i < 8 || i > nb - 8) { nov.push(0); continue; } let s = 0; for (const w of [4, 8, 16]) { const a = mv(i - w, i), b = mv(i, i + w); let d = 0; for (let k = 0; k < a.length; k++) d += (a[k] - b[k]) * (a[k] - b[k]); s += Math.sqrt(d) * w / 9; } nov.push(s / 3); }
      const prof = (v, m) => { const s = new Float32Array(m), c = new Float32Array(m); for (let j = 0; j < v.length; j++) { s[j % m] += v[j]; c[j % m]++; } let me = 0; for (let k = 0; k < m; k++) { s[k] /= c[k] || 1; me += s[k] / m; } for (let k = 0; k < m; k++) s[k] = s[k] / (me + 1e-6) - 1; return s; };
      const pK = prof(kick, 8), pS = prof(snare, 8), pA = prof(all, 8), pC = prof(chg, 8), P = v => v, score = []; for (let s = 0; s < 8; s++) { const g = (p, k) => p[(k + s) % 8]; score.push(.9 * g(pK, 0) + .35 * g(pK, 4) - .25 * (g(pK, 2) + g(pK, 6)) + Math.max(.55 * (g(pS, 2) + g(pS, 6)) - .45 * (g(pS, 0) + g(pS, 4)), .7 * g(pS, 4) - .5 * g(pS, 0) - .3 * (g(pS, 2) + g(pS, 6))) + 1.1 * g(pC, 0) + .25 * g(pC, 4) - .35 * (g(pC, 2) + g(pC, 6)) + (s & 1 && mul !== .5 ? -.5 : 0) + .7 * (g(pA, 0) + g(pA, 2) + g(pA, 4) + g(pA, 6)) / 2); }
      /* sections change on the first beat of a phrase of 16; the peaks of the change curve vote with the square of their height */
      const n16 = new Float32Array(16); { const m = quant(nov, .5); for (let i = 1; i < nb - 1; i++) if (nov[i] >= nov[i - 1] && nov[i] >= nov[i + 1]) n16[i % 16] += Math.pow(clamp(nov[i] / (m + 1e-6) - 1, 0, 1.6), 1.6); } let sn = 1e-6; for (const v of n16) sn += v; const w0 = Math.max(0, -first); n16[w0 % 16] += .22 * sn; n16[(w0 + 8) % 16] += .08 * sn; sn *= 1.3;   // most songs begin on the first beat of a phrase
      let off = 0, bs = -1e9, half = 0; for (let s = 0; s < 8; s++) for (let q = 0; q < 4; q++) { const i = (s >> 1) + 4 * q, v = score[s] + (s & 1 ? 0 : 2.2 * n16[i] / sn + .5 * (n16[(i + 8) % 16]) / sn) + (s & 1 ? 0 : 2 * (n16[s >> 1] + n16[(s >> 1) + 4] + n16[(s >> 1) + 8] + n16[(s >> 1) + 12]) / sn * .8); if (v > bs + 1e-9) { bs = v; off = i; half = s & 1; } }
      const conf = score.filter((v, i) => !(i & 1)).sort((a, b) => b - a); let zero = first + off + half / 2 + (o.half ? .5 : 0) + (o.beat || 0); while (zero - 16 >= first - .01) zero -= 16; while (t0(zero) < an.a - .3 * T) zero += 4;
      /* ---- the whole song in units of 16 beats */
      const bt = i => t0(zero + i) + ms, room = Math.floor(((an.z - ms - bt(0)) / T + 1) / 16 + .02), U = []; if (room < 1) return null;
      for (let u = 0; u < room; u++) { const a = Math.round(bt(u * 16) * FPS), z = Math.min(F, Math.round(bt(u * 16 + 16) * FPS)); let e = 0, l = 0, d = 0, n = 0; for (let f = Math.max(0, a); f < z; f++) { e += an.en[f] * an.en[f]; l += an.low[f] * an.low[f]; for (let b = 0; b < NB; b++) d += fl[f * NB + b] / ref[b] / NB; n++; } n = n || 1; const i = zero - first + u * 16, m = mv(Math.round(i), Math.round(i + 16)); U.push({ db: 10 * Math.log10(1e-5 + e / n), low: 10 * Math.log10(1e-6 + l / n), den: d / n, v: m }); }
      const nz = k => { const a = U.map(u => u[k]), hi = quant(a, .95), lo = Math.min(...a), r = Math.max(k === 'den' ? hi * .25 : 5, hi - lo); return a.map(v => clamp(1 - (hi - v) / r, 0, 1)); }, n1 = nz('db'), n2 = nz('den'), n3 = nz('low'); U.forEach((u, i) => { u.e = .78 * n1[i] + .1 * n2[i] + .12 * n3[i]; });
      /* ---- which part is played */
      const most = o.max || (o.whole ? 300 : 150), fitU = Math.max(1, Math.floor((most - 2) / T / 16)); let u0 = 0, n = Math.min(room, fitU); const kinds = label(U);
      let from = 0, till = room; if (W && an.bend > .06 && !o.whole) { /* the steadiest stretch */ const ok = U.map((_, u) => { let m = 0; for (let i = u * 16; i + 8 <= u * 16 + 16; i += 4) m = Math.max(m, Math.abs((bt(i + 8) - bt(i)) / 8 / T - 1)); return m; }); let best = [0, 0], a = -1; ok.concat(9).forEach((m, u) => { if (m < .06) { if (a < 0) a = u; } else { if (a >= 0 && u - a > best[1] - best[0]) best = [a, u]; a = -1; } }); if ((best[1] - best[0]) * 16 * T >= 28) { [from, till] = best; } }
      if (till - from > fitU || from) { let bv = -1e9; const top = Math.min(fitU, till - from); for (let m = Math.max(1, Math.ceil(top * .8), top - 3); m <= top; m++) for (let u = from; u + m <= till; u++) { let v = 0; for (let i = u; i < u + m; i++) v += kinds[i] === 'chorus' ? 1.15 : .4 + .2 * U[i].e; const cut = i => i <= 0 || i >= room || kinds[i] !== kinds[i - 1]; v += (cut(u) ? .7 : 0) + (u === 0 ? .5 : 0) + (kinds[u] !== 'chorus' ? .8 : 0) + (cut(u + m) ? .6 : 0) + (kinds[u + m - 1] === 'chorus' || kinds[u + m - 1] === 'outro' ? .5 : 0); if (v > bv) { bv = v; u0 = u; n = m; } } }
      const Z = u0 * 16, beats = n * 16, b0 = i => bt(Z + i), end = b0(beats), natural = an.dur - end < 6 && u0 + n >= room, part = U.slice(u0, u0 + n), secs = [], K = label(part); part.forEach((u, i) => { const l = secs[secs.length - 1], far = l && l.kind === K[i] && l.n < (K[i] === 'chorus' ? 32 : 32); if (far) { l.n += 16; l.s += u.e; } else secs.push({ at: i * 16, n: 16, kind: K[i], s: u.e }); });
      const emax = Math.max(...secs.map(s => s.s / (s.n / 16))); for (const s of secs) { const e = s.s / (s.n / 16) / (emax || 1); const [lo, hi] = { intro: [.35, .5], verse: [.48, .65], pre: [.62, .75], chorus: [.88, 1], break: [.4, .62], bridge: [.5, .7], outro: [.5, .75] }[s.kind]; s.e = Math.round(100 * (lo + (hi - lo) * clamp((e - .25) / .75, 0, 1))) / 100; delete s.s; }
      const grid = grids(an, b0, beats, T, secs), hits = Array.from(grid.k + grid.s).filter(c => c === 'x').length / beats + Array.from(grid.m).filter(c => c >= 'a').length / beats * .5;
      const h = clamp(hits - 2.1, -1, 1) * .6, d = bpm - 96, lv = [clamp(Math.round(1.2 + d / 21 + h), 1, 5), 0, 0]; lv[1] = clamp(Math.round(3 + d / 16 + h), lv[0] + 1, 8); lv[2] = clamp(Math.round(5.3 + d / 13.5 + h), lv[1] + 1, 10);
      let warp = null; if (W) { warp = []; for (let i = -4; i <= beats + 8; i += 4) warp.push(Math.round((b0(i) - b0(0) - i * T) * 1e5) / 1e5); }
      const rest = natural ? Math.max(0, an.dur - end) : 0, tail = natural ? clamp(rest, .8, 3.2) : 1.8, warn = []; if (an.fit < 2.6) warn.push('weak'); if (W && (an.bend > .06)) warn.push('drift');
      const out = Math.round(bpm * 10) / 10; return { bpm: out, beats, len: Math.round((beats * 60 / out + tail) * 1000) / 1000, secs, grid, lv, root: key(an, b0(0), end), cut: { t0: b0(0), spb: T, beats, tail, natural, warp }, all: { at: Z, units: room, kinds, e: U.map(u => Math.round(u.e * 100) / 100), dur: an.dur, t0: bt(0) }, long: room > fitU || Math.max(0, an.z - an.a) > 150, fit: an.fit, conf: conf[0] - conf[1], warn };
    }
    const src = (c, i) => { let d = 0; if (c.warp) { const w = c.warp, j = clamp(i / 4 + 1, 0, w.length - 1.0001), k = Math.floor(j); d = w[k] + (w[k + 1] - w[k]) * (j - k); } return c.t0 + i * c.spb + d; };
    /* names for the units: the loud and busy ones are choruses, what leads up to them is a pre, what falls away a break */
    function label(U) {
      const n = U.length, e = U.map(u => u.e), k = new Array(n).fill('verse'); if (n === 1) return ['chorus']; const s = e.slice().sort((a, b) => b - a), thr = Math.max(s[0] - .13, s[Math.min(n - 1, Math.max(0, Math.round(n * .5) - 1))]); for (let i = 0; i < n; i++) if (e[i] >= thr) k[i] = 'chorus';
      if (n > 3 && k[0] === 'chorus') k[0] = 'verse'; for (let i = 1; i < n - 1; i++) if (k[i] !== 'chorus' && k[i - 1] === 'chorus' && k[i + 1] === 'chorus' && e[i] > thr - .06) k[i] = 'chorus';
      const c0 = k.indexOf('chorus'), c1 = k.lastIndexOf('chorus'); if (n > 3 && c0 !== 0) k[0] = 'intro'; for (let i = 1; i < n; i++) if (k[i] !== 'chorus') { if (k[i + 1] === 'chorus' && k[i - 1] !== 'chorus' && e[i] >= (e[i - 1] || 0) - .03) k[i] = 'pre'; else if (i > c1) k[i] = i === n - 1 ? 'outro' : 'break'; else if (i > c0 && e[i] < thr - .25) k[i] = 'break'; }
      if (n > 4 && k[1] === 'chorus' && k[2] !== 'chorus' && c1 > 1) k[1] = 'verse'; if (n > 4 && k[n - 1] === 'chorus' && k[n - 2] === 'chorus' && k[n - 3] === 'chorus' && e[n - 1] < Math.max(e[n - 2], e[n - 3]) - .04) k[n - 1] = 'outro'; return k;
    }
    /* the player's sounds are tuned to the song: the root of the major key whose five main notes fit best */
    function key(an, a, z) { const c = new Float32Array(12), d = new Float32Array(12); let sc = 0, sd = 0; for (let k = Math.max(0, Math.round(a * SR / 1024)); k < Math.min(an.K, z * SR / 1024); k++) for (let p = 0; p < 12; p++) { const u = an.chr[k * 12 + p], v = an.bas[k * 12 + p]; c[p] += u; d[p] += v; sc += u; sd += v; } const c0 = c.slice(); for (let p = 0; p < 12; p++) c[p] = Math.max(0, c0[p] - .45 * c0[(p + 5) % 12]); let b = 0, bv = -1; for (let r = 0; r < 12; r++) { let v = 0; [0, 2, 4, 7, 9].forEach((d, i) => v += c[(r + d) % 12] * [1.1, .95, 1, 1.05, 1.05][i]); v += .45 * (c[(r + 5) % 12] + c[(r + 11) % 12]); const q = i => d[(r + i) % 12]; v = v / (sc + 1e-9) + .15 * (q(0) + .8 * q(9) + .8 * q(5) + .7 * q(7) + .3 * q(2)) / (sd + 1e-9); if (v > bv) { bv = v; b = r; } } return b; }
    /* ---- four rows of 16ths */
    function grids(an, b0, beats, T, secs) {
      const N = beats * 4, F = an.F, fl = an.flux, ct = i => (b0(i / 4) + LAG) * FPS;
      /* peaks of a band go to the 16th that they are nearest to */
      const row = f => { const v = new Float32Array(N), c = (i) => f(i); let i = 0; for (let n = 0; n < N; n++) { const t = ct(n), h = (ct(n + 1) - t) / 2, a = Math.max(1, Math.ceil(t - h * .8)), z = Math.min(F - 2, Math.floor(t + h * .8)); for (i = a; i <= z; i++) { const x = c(i); if (x > c(i - 1) && x >= c(i + 1)) v[n] = Math.max(v[n], x * (1 - .35 * Math.abs(i - t) / h)); } } return v; };
      const g = b => i => fl[i * NB + b], R = [0, 1, 2, 3, 4].map(b => row(g(b))), rel = v => { const nz = Array.from(v).filter(x => x > 0), q = quant(nz, .92) + 1e-6; return v.map(x => x / q); }, [L, B, M, U, H] = R.map(rel);
      const every = (v, i) => { let s = 0, c = 0; for (const d of [-64, -48, -32, -16, 16, 32, 48, 64]) if (i + d >= 0 && i + d < N) { s += Math.min(1, v[i + d]); c++; } return c ? s / c : v[i]; };
      const put = (v, x, o, w) => { let s = ''; for (let i = 0; i < N; i++) { const q = (.7 * v[i] + .3 * every(v, i)) * w(i) * (v[i] > .08 ? 1 : 0); s += q > x ? 'x' : q > o ? 'o' : '.'; } return s; };
      const sn = L.map((_, i) => Math.sqrt(Math.min(1.5, M[i]) * Math.min(1.5, U[i])) * (1 - .45 * Math.min(1, L[i])));
      const k = put(L, .58, .44, i => i % 4 === 0 ? 1.12 : i % 2 ? .8 : .93), s = put(rel(sn), .56, .42, i => i % 8 === 4 ? 1.2 : i % 4 === 0 ? .8 : .92), h = put(H, .5, .26, i => i % 2 ? .85 : 1);
      return { k, s, h, m: lead(an, b0, N, T, secs, { L, B, M, U }) };
    }
    /* the lead: the strongest line through the pitches (Viterbi), notes begin where the pitch changes or is struck again; only the clearest ones stay */
    function lead(an, b0, N, T, secs, on) {
      const hop = 1024 / SR, X = new Float32Array(N * NP), R = NP + 1; for (let n = 0; n < N; n++) { const t = b0(n / 4), u = b0((n + 1) / 4), a = Math.max(0, Math.round((t + .015) / hop)), z = Math.min(an.K - 1, Math.max(a, Math.round((u - .01) / hop))); let c = 0; for (let k = a; k <= z; k++, c++) for (let p = 0; p < NP; p++) X[n * NP + p] += an.pit[k * NP + p]; if (c) for (let p = 0; p < NP; p++) X[n * NP + p] /= c; }
      const tops = []; for (let n = 0; n < N; n++) { let m = 0; for (let p = 0; p < NP; p++) m = Math.max(m, X[n * NP + p]); tops.push(m); } const ref = quant(tops, .7) + 1; for (let i = 0; i < X.length; i++) X[i] /= ref;
      /* leads lie in the middle of the voice; higher ones stand out more */
      const wt = Array.from({ length: NP }, (_, p) => Math.exp(-.5 * Math.pow((p + P0 - 72) / 11, 2))), C = new Float32Array(N * R).fill(-1e9), P = new Int16Array(N * R), hit = n => Math.min(1.2, .6 * on.M[n] + .4 * on.B[n] + .3 * on.U[n]);
      for (let n = 0; n < N; n++) for (let p = 0; p < R; p++) { const e = p === NP ? .42 : X[n * NP + p] * wt[p]; if (!n) { C[p] = e; continue; } let b = -1e9, bi = 0; for (let q = 0; q < R; q++) { const j = p === q ? 0 : p === NP || q === NP ? .28 : .3 + .018 * Math.abs(p - q) - .2 * Math.min(1, hit(n)), v = C[(n - 1) * R + q] - j; if (v > b) { b = v; bi = q; } } C[n * R + p] = b + e; P[n * R + p] = bi; }
      const path = new Int16Array(N); let b = 0; for (let p = 0; p < R; p++) if (C[(N - 1) * R + p] > C[(N - 1) * R + b]) b = p; for (let n = N - 1; n >= 0; n--) { path[n] = b; b = P[n * R + b]; }
      const notes = []; for (let n = 0; n < N; n++) { const p = path[n]; if (p === NP) continue; const l = notes[notes.length - 1], again = l && l.at + l.n === n && l.p === p && !(hit(n) > .62 && X[n * NP + p] > X[(n - 1) * NP + p] * 1.04 && n - l.at > 1); if (again) l.n++; else notes.push({ at: n, n: 1, p, w: X[n * NP + p] * wt[p] + .8 * hit(n) + (n % 4 === 0 ? .35 : n % 2 === 0 ? .15 : 0) }); }
      /* at most about six notes in a bar, more in a chorus */
      const bars = {}; for (const q of notes) (bars[q.at >> 4] = bars[q.at >> 4] || []).push(q); const keep = []; for (const k in bars) { let e = .6; for (const s of secs) if (s.at <= k * 4) e = s.e; const m = Math.round((e > .8 ? 7 : e > .55 ? 6 : 5) * clamp(T / .48, .72, 1.25)); keep.push(...bars[k].sort((x, y) => y.w - x.w).slice(0, m).filter(q => q.w > .5)); } keep.sort((x, y) => x.at - y.at);
      const ps = keep.map(q => q.p), lo = quant(ps, .03), hi = quant(ps, .97), out = new Array(N).fill('.'), sp = Math.max(1, (hi - lo) / 25); keep.forEach((q, i) => { const to = Math.min(i + 1 < keep.length ? keep[i + 1].at : N, q.at + q.n, q.at + 12); out[q.at] = String.fromCharCode(97 + clamp(Math.round((q.p - lo) / sp), 0, 25)); for (let j = q.at + 1; j < to; j++) out[j] = '-'; }); return out.join('');
    }

    return { steps, SR, FPS, plan, src, analyse(x, say) { const it = steps(x); let r = it.next(); while (!r.done) { if (say) say(r.value); r = it.next(); } return r.value; } };
  };
  DN.Beat = make(); DN.Beat.make = make;
})(typeof globalThis !== 'undefined' ? globalThis : window);
