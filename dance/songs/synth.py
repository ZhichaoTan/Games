"""The instruments: every sound is made here from nothing. A patch is f(m, dur, vel, p, c) -> array (2, n): midi note, length in seconds, 0..1.1, settings of the track, c = where the note stands (previous note, beat length, number of the note)."""
import numpy as np
from numba import njit
from scipy.signal import butter, sosfilt, lfilter
SR = 44100; TAU = 2 * np.pi
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def T(d): return np.arange(int(d * SR)) / SR
_ns = np.random.default_rng(7).standard_normal(SR * 12).astype(np.float64)
def noise(n, seed=0): o = (seed * 7919 + 13) % (SR * 5); return _ns[o:o + n].copy() if n < SR * 6 else np.resize(_ns[o:], n)
def bp(x, lo, hi, k=2): return sosfilt(butter(k, [lo, min(hi, SR * .49)], 'band', fs=SR, output='sos'), x)
def hp(x, f, k=2): return sosfilt(butter(k, f, 'high', fs=SR, output='sos'), x)
def lp(x, f, k=2): return sosfilt(butter(k, min(f, SR * .49), 'low', fs=SR, output='sos'), x)
def st(l, r=None): return np.stack([l, l if r is None else r])
def fade(y, a=.0005, r=.004):
    """no clicks at the edges"""
    n = y.shape[-1]; i, j = min(int(a * SR), n), min(int(r * SR), n)
    if i: y[..., :i] *= np.linspace(0, 1, i)
    if j: y[..., n - j:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, j))
    return y

# ---- waves without mirror frequencies: one table for every number of partials
_tab = {}; TS = 8192
def table(kind, f):
    nh = max(1, int(19500 / f)); nh = nh if nh < 24 else int(24 * 1.06 ** int(np.log(nh / 24) / np.log(1.06))); k = (kind, nh)
    if k not in _tab:
        h = np.arange(1, nh + 1); s = np.zeros(TS // 2 + 1, complex); w = np.sinc(h / (nh + 1)) ** .6
        a = {'saw': 1 / h, 'sqr': (h % 2) / h * 1.27, 'tri': (h % 2) * (-1.) ** ((h - 1) // 2) / h ** 2, 'pulse': np.sin(np.pi * h * .22) / h * 1.3}[kind]
        s[1:nh + 1] = -1j * a * w * TS / 2 * .64; _tab[k] = np.append(np.fft.irfft(s, TS), 0); _tab[k][-1] = _tab[k][0]
    return _tab[k]
@njit(cache=True, fastmath=True)
def _osc(tb, f, ph, out, g):
    n = len(tb) - 1; p = ph
    for i in range(len(f)):
        x = p * n; j = int(x); a = x - j; out[i] += g * (tb[j] + a * (tb[j + 1] - tb[j])); p += f[i] / 44100.
        p -= int(p)
def osc(kind, f, n=None, ph=0., g=1.):
    f = np.full(n, float(f)) if np.isscalar(f) else f; out = np.zeros(len(f)); _osc(table(kind, f.max()), f, ph, out, g); return out
def uni(kind, f, n, voices, cents, seed=1, w=1.):
    """several voices slightly apart in pitch, spread left to right"""
    f = np.full(n, float(f)) if np.isscalar(f) else f; r = np.random.default_rng(seed); L, R = np.zeros(len(f)), np.zeros(len(f))
    for v in range(voices):
        x = 0 if voices == 1 else 2 * v / (voices - 1) - 1; d = np.sign(x) * abs(x) ** 1.2 * cents; pan = x * w * (-1) ** v * .85; pan = max(-1, min(1, pan)); g = 1 if abs(x) < .01 else .8
        a = osc(kind, f * 2 ** (d / 1200), ph=r.random(), g=g / voices ** .5); L += a * np.cos((pan + 1) * np.pi / 4); R += a * np.sin((pan + 1) * np.pi / 4)
    return st(L, R) * 1.2
@njit(cache=True, fastmath=True)
def _svf(x, fc, q, mode, out):
    a = b = 0.; k = 1 / q
    for i in range(len(x)):
        g = np.tan(np.pi * min(max(fc[i], 20.), 20000.) / 44100.); d = 1 / (1 + g * (g + k)); h = (x[i] - (g + k) * a - b) * d; bd = g * h + a; a = g * h + bd; lo = g * bd + b; b = g * bd + lo
        out[i] = lo if mode == 0 else h if mode == 1 else bd * k
def svf(x, fc, q=.75, mode='lp', stages=1):
    fc = np.full(x.shape[-1], float(fc)) if np.isscalar(fc) else np.asarray(fc, float)
    if x.ndim == 2: return st(svf(x[0], fc, q, mode, stages), svf(x[1], fc, q, mode, stages))
    for s in range(stages): out = np.zeros(len(x)); _svf(np.ascontiguousarray(x), fc, q if s == 0 else .62, {'lp': 0, 'hp': 1, 'bp': 2}[mode], out); x = out
    return x
def env(N, dur, a, d, s, r, curve=4.):
    """attack, decay to s, release after dur"""
    n = int((dur + r) * SR); t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)); e = np.where(t > a, s + (1 - s) * np.exp(-(t - a) * curve / max(d, 1e-4)), e); i = min(int(dur * SR), n - 1)
    k = np.clip((t[i:] - t[i]) / r, 0, 1); e[i:] = e[i] * (np.exp(-4 * k) - np.exp(-4)) / (1 - np.exp(-4)); return e[:N] if n >= N else np.append(e, np.zeros(N - n))
def vib(n, rate, cents, delay, seed=0, jit=3):
    t = np.arange(n) / SR; j = lfilter([.0006], [1, -.9994], noise(n, seed)) * 40 * jit; return 2 ** ((np.sin(TAU * rate * t + seed) * cents * np.clip((t - delay) / .2, 0, 1) + np.clip(j, -9, 9)) / 1200)
def glide(m, c, n, tm, scoop=0.):
    """from the note before, when it is tied to this one, or a small slide from below"""
    d = (c['prev'] - m) if c.get('tied') else -scoop; d = max(-12, min(12, d)); return hz(m) * 2 ** (d * np.exp(-np.arange(n) / SR / tm) / 12)
def sat(x, k): return np.tanh(x * k) / np.tanh(k)

# ---- strings that are plucked (Karplus-Strong with a moving, interpolated delay)
@njit(cache=True, fastmath=True)
def _ks(ex, f, damp, fb, out):
    N = 4096; buf = np.zeros(N); w = 0; z = 0.
    for i in range(len(out)):
        d = 44100. / f[i] - damp - 0.0; r = w - d + N; j = int(r); a = r - j; x0, x1, x2, x3 = buf[(j - 1) % N], buf[j % N], buf[(j + 1) % N], buf[(j + 2) % N]
        y = x1 + .5 * a * (x2 - x0 + a * (2 * x0 - 5 * x1 + 4 * x2 - x3 + a * (3 * (x1 - x2) + x3 - x0))); z = (1 - damp) * y + damp * z; v = z * fb + (ex[i] if i < len(ex) else 0.); buf[w] = v; w = (w + 1) % N; out[i] = v
def ks(f, n, bright, dec, pick=.18, seed=0, damp=.35):
    f0 = f if np.isscalar(f) else f[-1]; P = int(SR / f0); ex = noise(P, seed); ex = lfilter([bright], [1, bright - 1], ex); ex -= ex.mean(); q = max(1, int(P * pick)); ex = ex - np.roll(ex, q) * .8; ex = np.append(ex, np.zeros(2)); ex /= np.abs(ex).max() + 1e-9
    f = np.full(n, float(f)) if np.isscalar(f) else f; out = np.zeros(n); _ks(ex, f, damp * min(1, .45 + 200 / f0 * .4), 10 ** (-3 / (f0 * dec)), out); return out
def body(x, peaks):
    y = x.copy()
    for f, q, g in peaks: y += svf(x, f, q, 'bp') * g
    return y

# ---- drums
def _sweep(f, ph=0.): return np.sin(TAU * np.cumsum(f) / SR + ph)
def kick(m, dur, vel, p, c):
    k = p.get('kind', 'punch'); f0, top, tau, dec, clk, drv, kn = {'punch': (49, 190, .022, .30, .5, 1.9, .5), 'house': (47, 230, .02, .34, .55, 2.1, .5), 'disco': (56, 150, .018, .2, .5, 1.5, .6), 'soft': (54, 140, .02, .2, .32, 1.4, .5), 'dnb': (55, 260, .015, .2, .7, 2.3, .8), 'lofi': (51, 125, .022, .24, .22, 1.35, .4)}[k]
    t = T(dec * 2.2); f = f0 + (top - f0) * np.exp(-t / tau) + 900 * np.exp(-t / .0022); e = np.minimum(1, t / .0006) * np.exp(-(t / dec) ** 1.6 * 2.2)
    y = sat(_sweep(f, .35) * e * 1.05, drv) + kn * .45 * np.sin(TAU * f0 * 3.4 * t) * np.exp(-t / .028); c1 = bp(noise(len(t), 3), 1800, 7500) * np.exp(-t / .0035) * clk * 1.1; y = y + c1 + clk * .35 * bp(noise(len(t), 5), 300, 1200) * np.exp(-t / .012)
    return st(fade(y * .9, .0002, .02))
def snare(m, dur, vel, p, c):
    k = p.get('kind', 'pop'); f0, tone, nd, bright, crack, tail = {'pop': (186, .8, .11, 1.0, 1.0, .35), 'funk': (205, .95, .075, .8, .9, .18), 'dnb': (215, 1.0, .085, 1.25, 1.3, .25), 'big': (176, .9, .17, 1.1, 1.1, .8), 'tight': (262, 1.0, .06, .8, 1.1, .15), 'lofi': (182, .85, .1, .62, .75, .3)}[k]
    i = c.get('i', 0) % 4; t = T(.42 + tail * .5); f0 *= 1 + (i - 1.5) * .004; f = f0 * (1 + .9 * np.exp(-t / .008)); b = (_sweep(f) * np.exp(-t / .055) + .55 * _sweep(f * 1.68, 1) * np.exp(-t / .038)) * tone
    n = noise(len(t), 11 + i); s = bp(n, 1500, 9500, 1) * np.exp(-t / nd) * .62 * bright + hp(n, 6500) * np.exp(-t / (nd * .7)) * .35 * bright; cr = bp(n, 2200, 8000) * np.exp(-t / .006) * .9 * crack
    L = sat((b + s + cr) * .9, 1.6); w = [bp(noise(len(t), 31 + i + q), 500, 6000, 1) * np.exp(-t / (.06 + .1 * tail)) * np.minimum(1, t / .008) * .3 * tail for q in (0, 9)]; g = 1 if vel > .5 else .8
    return fade(st(L + w[0], L + w[1]) * g, .0002, .03)
def clap(m, dur, vel, p, c):
    i = c.get('i', 0) % 3; t = T(.4); e = sum(np.where(t >= o, np.exp(-(t - o) / .0055), 0) * g for o, g in ((0, .8), (.0095, .85), (.0185, 1))) + np.where(t >= .0265, np.exp(-(t - .0265) / .075), 0) * .9
    ys = [bp(noise(len(t), 41 + i + q), 900, 3600, 1) * .75 + bp(noise(len(t), 43 + i + q), 3500, 9500, 1) * .35 for q in (0, 5)]; m_ = (ys[0] + ys[1]) * .5; return fade(st(m_ * .6 + ys[0] * .6, m_ * .6 + ys[1] * .6) * e * 1.1, .0003, .02)
_m808 = np.array([205.3, 304.4, 369.6, 522.7, 540., 800.])
def _metal(t, k, seed): r = np.random.default_rng(seed); return sum(np.sign(np.sin(TAU * f * k * t + r.random() * 6.28)) for f in _m808) / 6
def hat(m, dur, vel, p, c):
    i = c.get('i', 0) % 5; k = p.get('kind', 'tight'); d = {'tight': .026, 'trap': .018}.get(k, .03) * (1 + .12 * (i - 2)) * (1.25 if vel > .7 else .85); t = T(.16); n = hp(_metal(t, 1.72 + .02 * i, 3) * .55 + noise(len(t), 51 + i) * .4, 7200 if k == 'tight' else 8200, 3); y = n * np.exp(-t / d) + bp(noise(len(t), 57 + i), 3500, 9000) * np.exp(-t / .0025) * .4; return st(fade(y, .0002, .01))
def ohat(m, dur, vel, p, c):
    i = c.get('i', 0) % 3; t = T(.34); n = hp(_metal(t, 1.66, 5) * .5 + noise(len(t), 61 + i) * .45, 6200, 3); return fade(st(n * np.exp(-t / .1) * np.clip((.3 - t) / .06, 0, 1)), .0003, .02)
def shaker(m, dur, vel, p, c): i = c.get('i', 0) % 7; t = T(.12); return st(fade(bp(noise(len(t), 71 + i), 5200, 12500) * np.minimum(1, t / .012) * np.exp(-np.maximum(0, t - .012) / .024)))
def tamb(m, dur, vel, p, c): i = c.get('i', 0) % 4; t = T(.25); y = sum(np.sin(TAU * f * (1 + .003 * i) * t + f) * g for f, g in ((6150, .5), (7420, .6), (8870, .5), (10300, .4), (12100, .3))) * .35 + hp(noise(len(t), 81 + i), 7000) * .3; return st(fade(y * (np.exp(-t / .045) + .35 * np.where(t > .022, np.exp(-(t - .022) / .05), 0))))
def _cym(d, lo, seed, tone):
    t = T(d * 3.2); r = np.random.default_rng(seed); fs = 340 * np.exp(r.random(46) * 3.4); a = sum(np.sin(TAU * f * t + r.random() * 6.28) * np.exp(-t / (d * (1.3 - .25 * np.log(f / 340)))) * r.random() for f in fs) / 9
    f = lambda s: hp(a * tone + noise(len(t), s) * .5 * (np.exp(-t / (d * .75)) * .7 + .5 * np.exp(-t / .05)), lo); return fade(st(f(seed), f(seed + 4)), .0005, .1)
def crash(m, dur, vel, p, c): return _cym(.62, 1800, 91 + c.get('i', 0) % 2, .8) * .8
def ride(m, dur, vel, p, c): t = T(.6); y = sum(np.sin(TAU * f * t + f) * g for f, g in ((3120, .5), (4270, .6), (5480, .5), (6890, .4), (8420, .35), (10150, .25))) * .3 * np.exp(-t / .16) + hp(noise(len(t), 95), 6500) * np.exp(-t / .05) * .3; return st(fade(y, .0003, .05))
def smallcym(m, dur, vel, p, c): t = T(.5); r = 1 + .035 * (1 - np.exp(-t / .05)); y = sum(np.sin(TAU * np.cumsum(f * r) / SR) * g for f, g in ((1480, .5), (2210, .6), (3390, .6), (4870, .5), (6640, .4), (8900, .3))) * np.exp(-t / .1) * .4 + hp(noise(len(t), 97), 5000) * np.exp(-t / .03) * .4; return st(fade(y, .0004, .05))
def snap(m, dur, vel, p, c): t = T(.2); y = bp(noise(len(t), 101), 1500, 3600) * (np.exp(-t / .007) + .5 * np.where(t > .012, np.exp(-(t - .012) / .014), 0)) * 1.4 + bp(noise(len(t), 102), 3500, 9000) * np.exp(-t / .004) * .6; return st(fade(y))
def rim(m, dur, vel, p, c): t = T(.1); return st(fade((np.sin(TAU * 1720 * t) * .7 + np.sin(TAU * 910 * t) * .5) * np.exp(-t / .011) + bp(noise(len(t), 105), 2500, 8000) * np.exp(-t / .003) * .6, .0002))
def wood(m, dur, vel, p, c): t = T(.14); f = 860 if vel > .7 else 1180; return st(fade((np.sin(TAU * f * t) + .4 * np.sin(TAU * f * 2.42 * t)) * np.exp(-t / .021) + bp(noise(len(t), 106), 1500, 5000) * np.exp(-t / .003) * .4, .0003))
def conga(m, dur, vel, p, c): t = T(.4); f = hz(m + 6) * (1 + .12 * np.exp(-t / .012)); hi = m % 5 == 0; return st(fade(_sweep(f) * np.exp(-t / .09) * .9 + .35 * _sweep(f * 1.52) * np.exp(-t / .04) + bp(noise(len(t), 111 + c.get('i', 0) % 3), 700, 4200) * np.exp(-t / .008) * (.7 if hi else .4), .0004, .03))
def timbale(m, dur, vel, p, c): t = T(.5); f = hz(m + 5); return st(fade(sum(np.sin(TAU * f * r * t + r) * np.exp(-t / d) * g for r, d, g in ((1, .12, .8), (1.59, .1, .6), (2.14, .07, .5), (2.65, .06, .4), (3.5, .04, .4), (5.1, .03, .3))) + bp(noise(len(t), 115), 2000, 7000) * np.exp(-t / .006) * .6, .0003, .03) * .7)
def tom(m, dur, vel, p, c): t = T(.55); f = hz(m) * (1 + .5 * np.exp(-t / .03)); return st(fade(sat(_sweep(f) * np.exp(-t / .16) * 1.1, 1.5) + bp(noise(len(t), 117), 400, 3500) * np.exp(-t / .012) * .5, .0003, .05))
def cowbell(m, dur, vel, p, c): t = T(.3); y = osc('sqr', 562, len(t)) + osc('sqr', 845, len(t)); return st(fade(bp(y, 600, 3600) * (np.exp(-t / .012) * .6 + np.exp(-t / .07) * .4), .0003))
def taiko(m, dur, vel, p, c): t = T(1.); f = 68 * (1 + .55 * np.exp(-t / .025)); n = noise(len(t), 121 + c.get('i', 0) % 3); y = sat(_sweep(f) * np.exp(-t / .21) * 1.2, 1.7) + .45 * _sweep(f * 1.6) * np.exp(-t / .12) + .3 * _sweep(f * 2.3) * np.exp(-t / .07) + bp(n, 250, 2400) * np.exp(-t / .022) * .75 + bp(n, 2500, 7000) * np.exp(-t / .005) * .5; return st(fade(y * .8, .0003, .1))
def gong(m, dur, vel, p, c):
    t = T(4.); r = np.random.default_rng(5); y = np.zeros((2, len(t)))
    for k in range(38):
        f = 92 * 1.085 ** k * (1 + .02 * r.random()); a = np.exp(-k * .055) * np.minimum(1, t / (.004 + .012 * k)) * np.exp(-t / (1.7 / (1 + k * .06))); s = np.sin(TAU * f * t * (1 + 0 * k) + r.random() * 6.28) * a; q = r.random(); y += st(s * (1 - q), s * q)
    return fade(y * .3, .001, .4)

# ---- noises that tie the sections together
def riser(m, dur, vel, p, c):
    t = T(dur); n = len(t); k = t / dur; f = 350 * (9500 / 350) ** (k ** 1.3); y = st(*[svf(noise(n, s), f, 1.4, 'bp') for s in (3, 23)]) * 1.5; b = c['beat']; tr = .75 + .25 * np.sin(TAU * np.cumsum(np.where(k < .5, 2, 4) / b) / SR)
    s = uni('saw', 220 * 2 ** (2 * k ** 1.5), n, 5, 22, 4); s = svf(s, 500 + 6500 * k ** 2, .8) * .22; return fade((y * tr + s) * k ** 1.7, .01, .006)
def down(m, dur, vel, p, c): d = 1.6; t = T(d); f = 9000 * np.exp(-t * 2.4) + 200; return fade(st(*[svf(noise(len(t), s), f, .8, 'lp') for s in (8, 28)]) * np.exp(-t / .5) * .6, .002, .2)
def impact(m, dur, vel, p, c): t = T(1.8); y = sat(_sweep(42 + 75 * np.exp(-t / .06)) * np.exp(-t / .42) * 1.2, 1.5); n = [lp(noise(len(t), s), 2600) * np.exp(-t / .16) * .7 + hp(noise(len(t), s + 1), 3000) * np.exp(-t / .3) * .16 for s in (12, 32)]; return fade(st(y + n[0], y + n[1]), .0005, .3)
def revcym(m, dur, vel, p, c): y = _cym(.5, 1500, 93, .8)[:, ::-1]; n = int(dur * SR); y = y[:, -n:] if y.shape[1] > n else y; return fade(y * .8, .05, .003)
def subdrop(m, dur, vel, p, c): t = T(1.3); return st(fade(sat(_sweep(32 + 62 * np.exp(-t / .3)) * np.exp(-t / .55), 1.4), .002, .2))

# ---- bass
def bass_808(m, dur, vel, p, c):
    n = int((dur + .09) * SR); t = np.arange(n) / SR; f = glide(m, c, n, .03) * (1 + 1.6 * np.exp(-t / .012)); s = _sweep(f); e = env(n, dur, .002, 1.5, .25, .09, 2); y = sat(s * 1.05, p.get('drive', 1.7)) * e; y = y + .34 * lp(sat(s, 7), 1500) * e + bp(noise(n, 9), 400, 2500) * np.exp(-t / .006) * .25; return st(fade(y, .001, .02))
def bass_saw(m, dur, vel, p, c):
    d = max(.05, dur * .92); n = int((d + .05) * SR); t = np.arange(n) / SR; f = hz(m); y = osc('saw', f * 1.003, n, .1) * .5 + osc('saw', f * .997, n, .6) * .5 + osc('sqr', f, n, .3) * .3; y = svf(y, 260 + (900 + 1900 * vel) * np.exp(-t / .09) + f * 2, 1.1, stages=2); e = env(n, d, .002, .4, .72, .05); s = np.sin(TAU * f * t) * .75; return st(fade(sat(y * 1.1, 1.8) * e * .9 + s * e, .001, .01))
def bass_slap(m, dur, vel, p, c):
    d = max(.06, dur * .88); n = int((d + .06) * SR); t = np.arange(n) / SR; f = hz(m); pop = m > 45; k = ks(f, n, .55 if pop else .4, 2.2, .12, c.get('i', 0) % 4, .3); y = osc('saw', f, n, .2); y = svf(y, 200 + (1500 if pop else 900) * np.exp(-t / .07) + f * 3, .9, stages=2)
    e = env(n, d, .0015, .5, .6, .06); y = k * .6 + y * .75 + np.sin(TAU * f * t) * .65 + bp(noise(n, 14), 1500, 6000) * np.exp(-t / .004) * (.5 if pop else .22); return st(fade(sat(y * .9, 1.5) * e, .0008, .015))
def bass_disco(m, dur, vel, p, c):
    d = max(.06, dur * .8); n = int((d + .05) * SR); t = np.arange(n) / SR; f = hz(m); y = svf(osc('saw', f, n, .2) * .7 + osc('sqr', f, n) * .3, 180 + 1100 * np.exp(-t / .06) + f * 3, .85, stages=2); k = ks(f, n, .3, 1.6, .2, 2, .45); return st(fade(sat(y * .9 + k * .4 + np.sin(TAU * f * t) * .7, 1.4) * env(n, d, .002, .35, .65, .05), .001, .015))
def bass_house(m, dur, vel, p, c):
    d = max(.07, dur * .85); n = int((d + .06) * SR); t = np.arange(n) / SR; f = hz(m); i = 2.6 * np.exp(-t / .07) + .5; y = np.sin(TAU * f * t + i * np.sin(TAU * f * t) + .5 * i * np.sin(TAU * f * 2 * t)); y2 = svf(osc('sqr', f, n), 300 + 1400 * np.exp(-t / .05), 1.2, stages=2) * .4; return st(fade(sat((y * .75 + y2 + .45 * np.sin(TAU * f * t)), 1.5) * env(n, d, .002, .3, .6, .06), .001, .015))
def bass_reese(m, dur, vel, p, c):
    n = int((dur + .05) * SR); t = np.arange(n) / SR; f = glide(m, c, n, .025); y = uni('saw', f, n, 4, 24, 6 + c.get('i', 0) % 3, .7) + osc('sqr', f * .5 if m > 40 else f, n) * .25; lf = 650 + 420 * np.sin(TAU * t / (c['beat'] * 2) + .6) + 1300 * np.exp(-t / .08); y = svf(y, lf, 1.5, stages=2); y = sat(y * 1.5, 2.2); y = svf(y, 3600, .7); return fade(hp(y, 75) * env(n, dur, .003, .6, .8, .05), .001, .01)
def sub(m, dur, vel, p, c): n = int((dur + .06) * SR); t = np.arange(n) / SR; f = glide(m, c, n, .02); s = _sweep(f); return st(fade((s + .16 * _sweep(f * 2) + .07 * _sweep(f * 3)) * env(n, dur, .004, 1, .8, .06), .002, .02))
def acid(m, dur, vel, p, c): d = dur * .85; n = int((d + .05) * SR); t = np.arange(n) / SR; f = glide(m, c, n, .03); y = osc('saw', f); return st(fade(sat(svf(y, 260 + (900 + 2600 * vel) * np.exp(-t / .1), 5, stages=2) * 1.1, 2) * env(n, d, .002, .3, .5, .05), .001, .01))

# ---- keys and plucked things
def piano(m, dur, vel, p, c):
    d = min(dur + .05, 2.5); n = int((d + .14) * SR); t = np.arange(n) / SR; f = hz(m); B = .00035 * 2 ** ((m - 60) / 14); r = np.random.default_rng(m); L, R = np.zeros(n), np.zeros(n); K = min(34, int(17000 / f)); br = .55 + .75 * vel
    for k in range(1, K + 1):
        fk = f * k * np.sqrt(1 + B * k * k); a = (1 / k ** (2.05 - br * .75)) * (.35 + abs(np.sin(np.pi * k * .121))) * np.exp(-k * .028 / br); tau = 1.9 / (1 + .24 * k) * 2 ** ((60 - m) / 22) + .03
        for q, (dc, pan) in enumerate(((-.9, .3), (.8, .72))): s = np.sin(TAU * fk * 2 ** (dc / 1200) * t + r.random() * 6.28) * a * (.75 * np.exp(-t / tau) + .25 * np.exp(-t / (tau * .22))); L += s * (1 - pan); R += s * pan
    h = bp(noise(n, m % 9), 700, 4500) * np.exp(-t / .006) * .2 * vel + bp(noise(n, 3), 120, 500) * np.exp(-t / .02) * .12; e = env(n, d, .0012, 9, .0, .13, .8); return fade(st(L + h, R + h) * e * 1.1, .0004, .02)
def ep(m, dur, vel, p, c):
    d = min(dur + .06, 5); n = int((d + .16) * SR); t = np.arange(n) / SR; f = hz(m); hi = 2 ** ((60 - m) / 30); i = (.55 + 1.25 * vel) * hi * np.exp(-t / .55) + .15; ti = .32 * vel * hi * np.exp(-t / .07)
    a = lambda dt: np.sin(TAU * f * dt * t + i * np.sin(TAU * f * dt * t)) * .8 + np.sin(TAU * f * dt * t + ti * 2.2 * np.sin(TAU * f * 14 * t)) * .3; e = env(n, d, .002, 3.2, .22, .16, 2); tr = .13 * np.sin(TAU * 4.6 * (t + c.get('at', 0))); y = sat(a(1.0006) * .9, 1.15), sat(a(.9994) * .9, 1.15); return fade(st(y[0] * (1 + tr), y[1] * (1 - tr)) * e * .8, .0008, .02)
def organ(m, dur, vel, p, c): d = max(.06, dur * .85); n = int((d + .05) * SR); t = np.arange(n) / SR; f = hz(m); y = sum(np.sin(TAU * f * h * t + h) * g for h, g in ((.5, .4), (1, .9), (2, .55), (3, .35), (4, .28), (6, .12), (8, .1)) if f * h < 16000) + np.sin(TAU * f * 3 * t) * np.exp(-t / .05) * .7 + bp(noise(n, 2), 1500, 6000) * np.exp(-t / .003) * .2; r = .1 * np.sin(TAU * 6.2 * (t + c.get('at', 0))); return fade(st(y * (1 + r), y * (1 - r)) * env(n, d, .002, .2, .65, .05) * .45, .001, .015)
def marimba(m, dur, vel, p, c): t = T(.75); f = hz(m); d = .24 * 2 ** ((72 - m) / 24); return st(fade(np.sin(TAU * f * t) * np.exp(-t / d) + .42 * vel * np.sin(TAU * f * 3.93 * t) * np.exp(-t / (d * .22)) + .16 * vel * np.sin(TAU * f * 9.4 * t) * np.exp(-t / .012) + bp(noise(len(t), 7), 900, 4000) * np.exp(-t / .004) * .3 * vel, .0006, .06))
def bell(m, dur, vel, p, c):
    t = T(1.7); f = hz(m); i = 1.7 * vel * np.exp(-t / .22); a = lambda d, q: np.sin(TAU * f * d * t + i * np.sin(TAU * f * 3.5 * d * t + q)) * np.exp(-t / .5) * .6 + np.sin(TAU * f * 2 * d * t) * np.exp(-t / .3) * .28 + np.sin(TAU * f * 5.4 * d * t) * np.exp(-t / .06) * .2 * vel; return fade(st(a(1.0008, 0), a(.9992, 1)), .0008, .2)
def pluck(m, dur, vel, p, c):
    d = max(.09, min(dur, .5)); n = int((d + .22) * SR); t = np.arange(n) / SR; f = hz(m); y = uni('saw', f, n, 5, 13, 2 + c.get('i', 0) % 4, .9) + st(osc('sqr', f * .5, n)) * .16; fc = 260 + p.get('cut', 4000) * (.55 + .7 * vel) * np.exp(-t / .085) + f * .9; return fade(svf(y, fc, 1.15, stages=2) * env(n, d, .0015, .34, .28, .2) * 1.1, .0008, .03)
def _strum(m, dur, vel, p, c, bright, dec, peaks, mute=.05, damp=.35, n_=1.): d = dur; n = int((d + mute) * SR); y = body(ks(hz(m), n, bright * (.6 + .5 * vel), dec, .15, m + c.get('i', 0) % 3, damp), peaks); return fade(y * env(n, d, .0008, 9, .5, mute), .0004, .01)
def nylon(m, dur, vel, p, c): return st(_strum(m, dur, vel, p, c, .32, 1.6, ((110, 2, .5), (220, 2, .5), (420, 3, .4)), .09, .5))
def chank(m, dur, vel, p, c): y = _strum(m, min(dur * .11 * .9, .1) if dur < .3 else .16, vel, p, c, .85, 1.0, ((900, 1.2, .8), (2400, 1.4, .9)), .03, .2); return st(hp(sat(y * 1.2, 1.4), 320))
def zheng(m, dur, vel, p, c):
    d = max(dur, .35) + .25; n = int((d + .3) * SR); t = np.arange(n) / SR; long = dur > .33; f = hz(m) * 2 ** ((.22 * np.exp(-t / .018) + (.24 * np.sin(TAU * 5.6 * t) * np.clip((t - .16) / .15, 0, 1) * np.exp(-t / .8) if long else 0)) / 12)
    y = ks(f, n, .62 + .3 * vel, 2.4, .1, m + c.get('i', 0) % 3, .1) + .35 * ks(f * 1.0015, n, .5, 2, .3, m + 5, .16); y = body(y, ((330, 2, .5), (780, 2.5, .45), (1900, 2, .5), (3400, 2, .5))); nl = bp(noise(n, 5), 2500, 9000) * np.exp(-t / .003) * .5 * vel; y = (y * .7 + nl) * env(n, d, .0006, 6, .4, .3); w = int(.0007 * SR); return fade(st(y, np.append(np.zeros(w), y[:-w]) * .95), .0003, .05)
def pipa(m, dur, vel, p, c): d = max(dur, .12); n = int((d + .12) * SR); t = np.arange(n) / SR; f = hz(m) * 2 ** (.35 * np.exp(-t / .012) / 12); y = body(ks(f, n, .95, .9, .07, m + c.get('i', 0) % 4, .09), ((620, 3, .8), (1350, 3, .8), (2900, 2.5, .7))); return st(fade(y * env(n, d, .0005, 3, .2, .12) * .7, .0003, .02))

# ---- wide and long
def ssaw(m, dur, vel, p, c):
    w = p.get('wob'); d = dur * (.97 if w else .9); n = int((d + .07) * SR); t = np.arange(n) / SR; f = hz(m); y = uni('saw', f, n, p.get('n', 5), 21, 20 + m, 1.) + st(osc('sqr', f * .5, n)) * .1; cut = p.get('cut', 7000); e = env(n, d, .003, .5, .75, .07)
    if w:                                          # the volume and the filter breathe in time
        ph = (t / (c['beat'] / 4 if dur < c['beat'] * .8 else c['beat'] / 3)); lf = .5 - .5 * np.cos(TAU * ph); g = .3 + .7 * np.sqrt(lf + .02) if dur > c['beat'] * .6 else 1; fc = 500 + cut * (.18 + .82 * (lf if dur > c['beat'] * .6 else np.exp(-t / .12))) ; e = e * g
    else: fc = 300 + cut * (.4 + .6 * vel) * (.35 + .65 * np.exp(-t / .16))
    y = svf(y, fc + f, .8, stages=2 if not w else 1); return fade(hp(y, 150) * e, .001, .02)
def pad(m, dur, vel, p, c): r = .45; n = int((dur + r) * SR); t = np.arange(n) / SR; f = hz(m) * vib(n, 4.8, 3, .3, m % 5, 1); y = uni('saw', f, n, 6, 17, 40 + m, 1.) * .8 + uni('tri', f, n, 2, 8, 50 + m, 1.) * .5; fc = 900 + 1500 * vel + 500 * np.sin(TAU * t / (c['beat'] * 8) + c.get('at', 0)) + f; return fade(svf(y, fc, .7, stages=2) * env(n, dur, min(.16, dur * .4), 2, .9, r), .004, .05)
def strings(m, dur, vel, p, c): r = .3; n = int((dur + r) * SR); f = hz(m) * vib(n, 5.4, 9, .18, m % 7, 3); y = uni('saw', f, n, 6, 15, 60 + m, 1.); y = svf(y, 1800 + 3600 * vel, .7); y = y + svf(y, 2600, 1.2, 'bp') * .3; return fade(hp(y, 200) * env(n, dur, min(.07, dur * .4), 1.5, .85, r), .003, .04)

# ---- voices of the melody
def lead(m, dur, vel, p, c):
    soft = p.get('kind') == 'soft'; n = int((dur + .1) * SR); t = np.arange(n) / SR; f = glide(m, c, n, .022, .3) * vib(n, 5.6, 16, .2, c.get('i', 0) % 5, 2); y = uni('saw', f, n, 5 if not soft else 3, 15 if not soft else 8, 9, .8) * (.8 if not soft else .5) + st(osc('sqr' if soft else 'pulse', f)) * (.4 if soft else .25); fc = 500 + p.get('cut', 6000) * (.5 + .5 * np.exp(-t / .2)) * (.6 + .4 * vel) + f; return fade(svf(y, fc, .95, stages=2) * env(n, dur * .95, .004, .5, .75, .1), .001, .03)
def brass(m, dur, vel, p, c):
    syn = p.get('kind') == 'synth'; d = dur * .92; n = int((d + .08) * SR); t = np.arange(n) / SR; f = hz(m) * 2 ** (-.7 * np.exp(-t / .02) / 12) * vib(n, 5.3, 10, .25, c.get('i', 0) % 5, 4); y = uni('saw', f, n, 4, 11, 70 + m % 7, .9); at = .012 if syn else .03; o = np.clip(t / at, 0, 1); fc = 350 + f + (1500 + 5200 * vel) * o * (.45 + .55 * np.exp(-np.maximum(0, t - at) / .16)); y = svf(y, fc, .9, stages=2); y = y + svf(y, 1250, 1.5, 'bp') * .45; return fade(sat(y * .9, 1.3) * env(n, d, at * .6, .5, .8, .08), .001, .02)
def mutetp(m, dur, vel, p, c): d = dur * .93; n = int((d + .07) * SR); f = glide(m, c, n, .02, .5) * vib(n, 5.7, 18, .18, c.get('i', 0) % 5, 5); y = osc('saw', f); b = noise(n, 4) * .05; y = svf(y + b, 1450, 2.2, 'bp') + svf(y, 2900, 2.4, 'bp') * .7 + svf(y, 5200, 2, 'bp') * .25 + svf(y, 700, 1, 'bp') * .3; return st(fade(sat(y * 1.1, 1.4) * env(n, d, .012, .4, .8, .07), .001, .02))
def _add(f, amps, n):
    y = np.zeros(n); ph = np.cumsum(f) / SR
    for h, a in amps:
        if f.max() * h < 18000: y += a * np.sin(TAU * ph * h + h)
    return y
def clarinet(m, dur, vel, p, c): d = dur * .95; n = int((d + .07) * SR); f = glide(m, c, n, .018, .25) * vib(n, 5.2, 9, .2, c.get('i', 0) % 5, 4); a = _add(f, ((1, 1), (2, .06), (3, .52), (4, .07), (5, .3), (6, .08), (7, .17), (8, .06), (9, .1), (11, .05)), n); return st(fade((a * .6 + bp(noise(n, 8), 1500, 5000) * .03) * env(n, d, .018, .6, .85, .07), .002, .02))
def dizi(m, dur, vel, p, c):
    d = dur * .97; n = int((d + .09) * SR); t = np.arange(n) / SR; v = vib(n, 5.7, 19, .16, c.get('i', 0) % 5, 5); f = glide(m, c, n, .012, .6)
    if dur > .4 and not c.get('i', 0) % 2: f = f * 2 ** (np.where((t > .0) & (t < .045), 2., 0) / 12)          # a quick note above first, as flute players do
    k = np.hanning(200); f = np.convolve(np.pad(f, 100, 'edge'), k / k.sum(), 'same')[100:-100] * v
    a = _add(f, ((1, 1), (2, .55), (3, .42), (4, .2), (5, .22), (6, .13), (7, .12), (8, .07)), n); buzz = sat(a * 1.2, 3); buzz = bp(buzz, 3500, 9500) * .3; br = svf(noise(n, c.get('i', 0) % 9), np.minimum(f * 2, 9000), 2.2, 'bp') * .14 + bp(noise(n, 6), 2500, 8000) * (.03 + .16 * np.exp(-t / .03)); tr = 1 + .1 * np.sin(TAU * 5.7 * t) * np.clip((t - .16) / .2, 0, 1); e = env(n, d, .02, .5, .85, .09); y = (a * .5 + buzz + br) * tr * e; return st(fade(y, .002, .02))
def flute(m, dur, vel, p, c):
    d = dur * .95; n = int((d + .1) * SR); t = np.arange(n) / SR; f = glide(m, c, n, .016, .35) * vib(n, 5.2, 14, .22, c.get('i', 0) % 5, 4); a = _add(f, ((1, 1), (2, .42), (3, .2), (4, .1), (5, .06), (6, .03)), n); br = svf(noise(n, c.get('i', 0) % 9), np.minimum(f * 1.5, 9000), 1.4, 'bp') * .12 + bp(noise(n, 6), 2000, 7000) * (.025 + .12 * np.exp(-t / .03)); tr = 1 + .13 * np.sin(TAU * 5.2 * t) * np.clip((t - .2) / .2, 0, 1); return st(fade((a * .6 + br) * tr * env(n, d, .03, .7, .85, .1), .002, .02))
def erhu(m, dur, vel, p, c):
    d = dur * .98; n = int((d + .1) * SR); f = glide(m, c, n, .045, 1.2) * vib(n, 5.9, 32, .14, c.get('i', 0) % 5, 6); y = osc('saw', f) + noise(n, 3) * .025; z = y * .12
    for fc, q, g in ((520, 2.5, .8), (1150, 3, .9), (2350, 3.5, .7), (3300, 3.5, .5), (5200, 2.5, .22)): z += svf(y, fc, q, 'bp') * g
    return st(fade(z * env(n, d, .045, .8, .85, .1), .002, .03))

# ---- a wordless singer: a buzz through the five resonances of a mouth that moves from vowel to vowel
VOW = {'a': (830, 1290, 2820, 3750, 4900), 'e': (510, 2080, 2880, 3850, 4900), 'i': (330, 2550, 3250, 3950, 4900), 'o': (500, 900, 2700, 3700, 4900), 'u': (370, 780, 2600, 3700, 4900), 'n': (270, 1050, 2400, 3500, 4700), 'E': (640, 1850, 2850, 3800, 4900)}
GA = {'a': (1, .8, .55, .42, .24), 'e': (1, .62, .62, .46, .25), 'i': (1, .5, .62, .5, .27), 'o': (1, .68, .34, .27, .14), 'u': (1, .45, .24, .18, .1), 'n': (.7, .08, .05, .04, .02), 'E': (1, .7, .62, .46, .25)}
SYL = {'ah': 'a', 'oh': 'o', 'eh': 'E', 'ye': 'iE', 'na': 'na', 'wa': 'ua', 'doo': '.u', 'da': '.a', 'ba': '.a', 'oo': 'u'}
@njit(cache=True, fastmath=True)
def _formant(x, F, G, bw, step, out):
    n = len(x)
    for k in range(5):
        a = b = 0.; q = 0.; g = 0.; d = 0.; am = 0.
        for i in range(n):
            if i % step == 0:
                j = i // step; f = F[k, j]; q = bw[k] / f; g = np.tan(np.pi * f / 44100.); d = 1 / (1 + g * (g + q)); am = G[k, j] * (1. if k % 2 == 0 else -1.)
            h = (x[i] - (g + q) * a - b) * d; bd = g * h + a; a = g * h + bd; lo = g * bd + b; b = g * bd + lo; out[i] += bd * q * am
def vox(m, dur, vel, p, c):
    ss = p.get('syl', 'ah').split(); s = SYL[ss[c.get('i', 0) % len(ss)]]; d = max(.07, dur * .94); r = .09; n = int((d + r) * SR); t = np.arange(n) / SR; step = 16; J = n // step + 1; tj = np.arange(J) * step / SR
    tied = c.get('tied'); f = glide(m, c, n, .03, 1.1) * vib(n, 5.5, 20, .22, c.get('i', 0) % 7, 5); a, b = (s[0], s[1]) if len(s) == 2 and s[0] != '.' else (s[-1], s[-1]); tm, tt = (.045, .012) if a == 'n' else (.05, .03); k = 1 / (1 + np.exp(-(tj - tm) / tt)); sh = 2 ** ((m - 74) / 60)
    F = np.array([VOW[a][q] * (1 - k) + VOW[b][q] * k for q in range(5)]) * sh; F[0] = np.maximum(F[0], hz(m) * 1.02); G = np.array([GA[a][q] * (1 - k) + GA[b][q] * k for q in range(5)]); bw = np.array([95., 110., 170., 240., 330.]); outs = []
    for q, (ct, dl) in enumerate(((0, 0), (-9, .011), (10, .017))):
        fq = f * 2 ** (ct / 1200) * (vib(n, 5.1, 6, .1, q + 11, 4) if q else 1); y = osc('saw', fq, ph=.31 * q); br = noise(n, 17 + q + c.get('i', 0) % 5); pu = .55 + .45 * np.sin(TAU * np.cumsum(fq) / SR); y = y + hp(br, 1200) * pu * .09; o = np.zeros(n); _formant(y, F, G, bw, step, o); w = int(dl * SR); outs.append(np.append(np.zeros(w), o[:n - w]) if w else o)
    e = env(n, d, .012 if s[0] != '.' else .004, .6, .82, r); y = st(outs[0] + .72 * outs[1], outs[0] + .72 * outs[2]) * e; y += st(hp(noise(n, 5), 5000)) * .02 * e
    if s[0] == '.': y += st(bp(noise(n, 19), 600 if 'b' in ss[c.get('i', 0) % len(ss)] else 2500, 5500) * np.exp(-t / .006) * .25)
    return fade(sat(y * .9, 1.25), .001, .02)
# ---- the four songs that came later: a whistler, a game console, winter bells, a train
def whistle(m, dur, vel, p, c):
    d = dur * .96; n = int((d + .1) * SR); t = np.arange(n) / SR; f = glide(m, c, n, .03, .7) * vib(n, 5.1, 17, .2, c.get('i', 0) % 5, 5); a = _add(f, ((1, 1), (2, .13), (3, .035)), n); br = svf(noise(n, c.get('i', 0) % 9), np.minimum(f, 9000), 5, 'bp') * .3 + bp(noise(n, 6), 2500, 7000) * (.012 + .09 * np.exp(-t / .03)); tr = 1 + .1 * np.sin(TAU * 5.1 * t) * np.clip((t - .2) / .2, 0, 1); return st(fade((a * .7 + br) * tr * env(n, d, .03, .7, .86, .1), .003, .03))
def jazz(m, dur, vel, p, c): y = _strum(m, dur, vel, p, c, .3, 1.5, ((160, 1.5, .5), (380, 2, .5)), .1, .45); return st(lp(y, 2900, 2))
def vibes(m, dur, vel, p, c): t = T(1.9); f = hz(m); tr = .3 * np.sin(TAU * 4.2 * (t + c.get('at', 0))); a = np.sin(TAU * f * t) * np.exp(-t / .75) + .3 * vel * np.sin(TAU * f * 4.02 * t) * np.exp(-t / .16) + .12 * vel * np.sin(TAU * f * 10.1 * t) * np.exp(-t / .02) + bp(noise(len(t), 7), 700, 3000) * np.exp(-t / .005) * .2 * vel; return fade(st(a * (1 + tr), a * (1 - tr)) * .8, .0008, .3)
def bass_soft(m, dur, vel, p, c): d = max(.08, dur * .93); n = int((d + .09) * SR); t = np.arange(n) / SR; f = glide(m, c, n, .025, .5); y = _sweep(f) + .3 * np.exp(-t / .25) * _sweep(f * 2) + .16 * np.exp(-t / .12) * _sweep(f * 3) + .3 * svf(osc('saw', f), 260 + 700 * np.exp(-t / .06), .8, stages=2) + bp(noise(n, 9), 500, 2200) * np.exp(-t / .007) * .18; return st(fade(sat(y * .85, 1.35) * env(n, d, .004, 1., .6, .09, 2), .001, .02))
def vinyl(m, dur, vel, p, c):
    """dust in the groove of a record: small clicks, now and then a big one, a low rumble"""
    n = int(dur * SR); r = np.random.default_rng(12); L = np.zeros((2, n)); k = int(dur * 26)
    for i in range(k): j = int(r.random() * (n - 90)); g = r.random() ** 5 * 1.4 + .06; w = np.exp(-np.arange(80) / (4 + 14 * r.random())) * np.cos(np.arange(80) * (.3 + r.random())); q = r.random() * .6 + .2; L[0, j:j + 80] += w * g * (1 - q); L[1, j:j + 80] += w * g * q
    return fade(L + st(bp(np.resize(_ns, n), 900, 7000, 1), bp(np.resize(_ns[50000:], n), 900, 7000, 1)) * .012, .3, .4)
def _pw(f, n, duty): k = np.zeros(n); _osc(table('saw', f.max()), f, 0., k, 1.); q = np.zeros(n); _osc(table('saw', f.max()), f, duty, q, 1.); return k - q
def chip(m, dur, vel, p, c):
    """a pulse wave as in an old console: volume in 15 steps, the shaking of the pitch comes late, no filter"""
    d = max(.05, dur * p.get('len', .9)); n = int((d + .012) * SR); t = np.arange(n) / SR; tick = np.floor(t * 60) / 60; f = hz(m) * 2 ** (np.where(tick > .2, np.sin(TAU * 6.5 * tick) * 22, 0) / 1200); y = _pw(f, n, p.get('duty', .25)); e = np.maximum(p.get('low', .55), np.exp(-tick / p.get('dec', .16))) * np.where(t < d, 1, 0); e = np.ceil(e * 15 * min(1, vel + .1)) / 15; e = lfilter([.25], [1, -.75], e); return st(fade(y * e * .8, .0004, .004))
def bass_chip(m, dur, vel, p, c): d = max(.05, dur * .9); n = int((d + .015) * SR); t = np.arange(n) / SR; f = np.full(n, hz(m)); a = osc('tri', f) / .64; q = np.round(a * 7.5) / 7.5; y = lp(q, 9000) * .85 + _pw(f, n, .5) * .22 * np.exp(-t / .09) + .35 * np.sin(TAU * hz(m) * t); return st(fade(y * env(n, d, .001, 2, .8, .012), .0006, .008))
def cnoise(m, dur, vel, p, c): d, rate = ((.05, 15000), (.1, 9000), (.16, 5200), (.3, 11000))[(m - 60) % 4]; t = T(d * 2.4); j = (np.arange(len(t)) * rate / SR).astype(int); y = np.sign(noise(j[-1] + 2, 33 + m % 4))[j]; e = np.ceil(np.exp(-np.floor(t * 60) / 60 / (d * .5)) * 15) / 15 - 1 / 15; return st(fade(y * lfilter([.3], [1, -.7], e) * .5, .0003, .01))
def coin(m, dur, vel, p, c): d = 1.1; t = T(d); f = np.where(t < .075, hz(m), hz(m + 7)); return st(fade((_pw(f, len(t), .5) * .5 + np.sin(TAU * np.cumsum(f) / SR) * .4 + .25 * np.sin(TAU * np.cumsum(f * 3.01) / SR) * np.exp(-t / .1)) * np.where(t < .075, .8, np.exp(-(t - .075) / .26)), .0006, .1))
def sleigh(m, dur, vel, p, c):
    i = c.get('i', 0) % 5; t = T(.26); r = np.random.default_rng(200 + i); y = np.zeros((2, len(t)))
    for k in range(16): o = r.random() ** 1.6 * .055; f = 3600 + 7800 * r.random(); a = np.where(t >= o, np.exp(-np.maximum(0, t - o) / (.018 + .04 * r.random())), 0) * np.sin(TAU * f * t + r.random() * 6) * (.4 + r.random()); q = r.random(); y += st(a * (1 - q), a * q)
    return fade(y * .35 + st(hp(noise(len(t), 88 + i), 7500) * np.exp(-t / .03) * .12), .0005, .03)
def glock(m, dur, vel, p, c): t = T(1.6); f = hz(m); a = lambda d: np.sin(TAU * f * d * t) * np.exp(-t / .5) + .42 * vel * np.sin(TAU * f * 2.756 * d * t) * np.exp(-t / .17) + .2 * vel * np.sin(TAU * f * 5.404 * d * t) * np.exp(-t / .05) * (f * 5.4 < 17000) + .22 * np.sin(TAU * f * 2 * d * t) * np.exp(-t / .22) + bp(noise(len(t), 4), 3000, 9000) * np.exp(-t / .003) * .25 * vel; return fade(st(a(1.0007), a(.9993)) * .8, .0006, .25)
def tower(m, dur, vel, p, c):
    """a big bell far away over the roofs"""
    t = T(4.2); f = hz(m); r = np.random.default_rng(3); y = np.zeros((2, len(t)))
    for h, g, d in ((.5, .55, 1.9), (1, .8, 1.3), (1.189, .5, .95), (1.5, .32, .8), (2, .6, .7), (2.52, .3, .45), (3.01, .28, .36), (4.1, .22, .25), (5.4, .16, .15), (6.8, .1, .1)):
        for b in (-.35, .35): s = np.sin(TAU * (f * h + b) * t + r.random() * 6) * np.exp(-t / d) * g; q = r.random(); y += st(s * (1 - q), s * q)
    return fade(y * .5, .003, .5)
def rocket(m, dur, vel, p, c): t = T(dur); k = t / dur; f = 900 * 2 ** (1.5 * k ** .7) * (1 + .012 * np.sin(TAU * 17 * t)); y = np.sin(TAU * np.cumsum(f) / SR) * (.5 + .3 * np.sin(TAU * 31 * t)) * .5 + svf(noise(len(t), 8), f * 1.6, 2.5, 'bp') * .5; w = .5 - .3 * k; return fade(st(y * w, y * (1 - w)) * np.sin(np.pi * np.minimum(1, k * 1.02)) ** .6, .02, .03)
def burst(m, dur, vel, p, c):
    """fireworks: a soft bang, then many small sparks"""
    t = T(2.); r = np.random.default_rng(40 + c.get('i', 0) % 4); y = st(sat(_sweep(50 + 60 * np.exp(-t / .03)) * np.exp(-t / .16), 1.4) * .7 + bp(noise(len(t), 141), 150, 2200, 1) * np.exp(-t / .09) * .9)
    for k in range(110): o = int((.12 + 1.5 * r.random() ** 1.3) * SR); L = int((.004 + .02 * r.random()) * SR); q = r.random(); s = _ns[k * 977:k * 977 + L * 5] * np.exp(-np.arange(L * 5) / L) * (.1 + .5 * r.random()) * (1 - o / len(t)); y[:, o:o + L * 5] += st(s * (1 - q), s * q)[:, :len(t) - o]
    return fade(st(y[0] * .5 + hp(y[0], 180) * .5, y[1] * .5 + hp(y[1], 180) * .5), .0008, .3)
def choir(m, dur, vel, p, c):
    """many people on one vowel, for chords"""
    r = .38; n = int((dur + r) * SR); t = np.arange(n) / SR; f = hz(m) * vib(n, 5.0, 8, .25, m % 7, 4); s = uni('saw', f, n, 6, 19, 80 + m, 1.); V = VOW[p.get('syl', 'a')]; g = GA[p.get('syl', 'a')]; y = s * .05 + st(hp(noise(n, m % 6), 2500)) * .008
    for k in range(4): y = y + svf(s, V[k] * 2 ** ((m - 70) / 60), V[k] / (130 + 50 * k), 'bp') * g[k] * (.9 if k else .75)
    return fade(y * env(n, dur, min(.14, dur * .4), 2, .9, r), .004, .05)
def clack(m, dur, vel, p, c): t = T(.2); i = c.get('i', 0) % 4; y = sum(np.where(t >= o, np.exp(-np.maximum(0, t - o) / .009), 0) * g * (bp(noise(len(t), 151 + i + q), 700, 3800) + .8 * np.sin(TAU * 310 * t)) for q, (o, g) in enumerate(((0, .8), (.052, 1)))) + sat(_sweep(72 + 40 * np.exp(-t / .01)) * np.exp(-t / .045), 1.3) * .6; return st(fade(y, .0004, .02))
def whoosh(m, dur, vel, p, c):
    """a train that goes past: from left to right, the pitch falls in the middle"""
    t = T(dur); k = t / dur; n = len(t); g = np.exp(-((k - .5) / .19) ** 2); dp = 1 / (1 + np.exp((k - .5) * 16)); f = 500 + 700 * dp; y = svf(noise(n, 18), f * (1 + 2.5 * g), .8, 'bp') * 1.2 + .22 * uni('saw', 92 + 26 * dp, n, 4, 30, 3)[0]; y *= 1 + .3 * np.sin(TAU * 13 * t); q = 1 / (1 + np.exp(-(k - .5) * 11)); return fade(st(y * np.cos(q * np.pi / 2), y * np.sin(q * np.pi / 2)) * g, .05, .08)
PATCH = {k: v for k, v in list(globals().items()) if k[0] != '_' and callable(v) and getattr(v, '__code__', None) and v.__code__.co_varnames[:5] == ('m', 'dur', 'vel', 'p', 'c')}
DRUMS = {'kick', 'snare', 'clap', 'hat', 'ohat', 'crash', 'ride', 'shaker', 'tamb', 'snap', 'rim', 'conga', 'timbale', 'tom', 'cowbell', 'wood', 'taiko', 'smallcym', 'gong', 'impact', 'subdrop', 'down', 'cnoise', 'sleigh', 'burst', 'clack'}
MONO = {'lead', 'vox', 'dizi', 'erhu', 'clarinet', 'mutetp', 'bass_808', 'bass_reese', 'sub', 'acid', 'whistle', 'bass_soft'}
