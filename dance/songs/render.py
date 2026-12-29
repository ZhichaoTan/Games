"""Mixes a score: tracks -> levels -> echo and room -> buses -> master -> mp3. The mix is set by measured loudness, because nobody was there to turn the knobs by ear."""
import os, subprocess, sys, time
import numpy as np
from numba import njit
from scipy.signal import oaconvolve, butter, sosfilt, sosfiltfilt, resample_poly, lfilter, firwin2, welch
import synth
from synth import SR, st, svf, hp, lp, noise, PATCH, DRUMS, MONO
MARK, LEAD = .1, .6                     # seconds in the file: the marker click, beat 0
HP = dict(kick=25, snare=110, clap=300, hat=5000, ohat=4000, shaker=3000, crash=900, ride=2500, pad=190, strings=230, ssaw=170, ep=130, piano=130, organ=130, chank=280, nylon=140, pluck=200, marimba=180, bell=350, lead=220, vox=170, brass=170, mutetp=250, clarinet=170, dizi=300, flute=300, erhu=250, zheng=140, pipa=250, acid=200, riser=300, down=250, revcym=500, conga=120, taiko=40, tom=60, gong=70, tamb=4000,
          whistle=350, jazz=110, vibes=170, vinyl=500, chip=180, cnoise=700, coin=400, sleigh=2500, glock=400, tower=60, rocket=500, choir=200, clack=60, whoosh=120)
TRIM = dict(riser=5, pad=.8, strings=-1.4, bass_808=.6, bass_saw=.7, bass_slap=.7, bass_disco=.7, bass_house=.7, bass_reese=.7, sub=.5, vox=3, hat=-3, ohat=-3, shaker=-3, tamb=-3, ride=-3, crash=-1.5, chank=.5)          # what the pictures of the first mixes said
SHELF = dict(vox=1.5, piano=1.5, ep=1, strings=1.5, pad=1)

# ---- loudness as in ITU-R BS.1770
_k = [(np.array([1.53512485958697, -2.69169618940638, 1.19839281085285]), np.array([1, -1.69065929318241, .73248077421585])), (np.array([1., -2, 1]), np.array([1, -1.99004745483398, .99007225036621]))]
def kw(x):
    for b, a in _k: x = lfilter(b, a, x)
    return x
def blocks(x, w=.4, h=.1):
    y = (kw(x) ** 2).sum(0); c = np.cumsum(np.append(0, y)); n, s = int(w * SR), int(h * SR); i = np.arange(0, max(1, len(y) - n), s); return (c[i + n] - c[i]) / n + 1e-12
def lufs(x, w=.4, rel=10.):
    b = blocks(x, w); l = -.691 + 10 * np.log10(b); g = b[l > -70]
    if not len(g): return -99.
    t = -.691 + 10 * np.log10(g.mean()) - rel; return -.691 + 10 * np.log10(b[l > max(t, -70)].mean())

@njit(cache=True, fastmath=True)
def _comp(det, thr, ratio, a, r, out):
    g = 0.
    for i in range(len(det)):
        l = 10 * np.log10(det[i] + 1e-12); o = l - thr; t = 0. if o < -4 else (o * (1 - 1 / ratio) if o > 4 else (o + 4) ** 2 / 16 * (1 - 1 / ratio)); g += (t - g) * (a if t > g else r); out[i] = 10 ** (-g / 20)
def comp(x, thr, ratio=2., att=.015, rel=.12, mk=0., rms=.01):
    k = np.exp(-1 / (rms * SR)); d = lfilter([1 - k], [1, -k], (hp(x, 90) ** 2).mean(0)); g = np.zeros(len(d)); _comp(d, thr, ratio, 1 - np.exp(-1 / (att * SR)), 1 - np.exp(-1 / (rel * SR)), g); return x * g * 10 ** (mk / 20), g
@njit(cache=True, fastmath=True)
def _lim(p, w, rel, out):
    n = len(p); g = 1.; hold = np.ones(n)
    for i in range(n): hold[i] = min(1., 1. / p[i] if p[i] > 1 else 1.)
    # smallest gain needed in the next w samples, then a slow way back
    dq = np.zeros(n, np.int64); a = b = 0; m = np.ones(n)
    for i in range(n + w):
        if i < n:
            while b > a and hold[dq[b - 1]] >= hold[i]: b -= 1
            dq[b] = i; b += 1
        j = i - w
        if j >= 0:
            while dq[a] < j: a += 1
            m[j] = hold[dq[a]]
    for i in range(n): g = m[i] if m[i] < g else g + (m[i] - g) * rel; out[i] = g
def limit(x, ceil=.89, look=.003, rel=.06):
    up = np.maximum(np.abs(resample_poly(x[0], 4, 1)).reshape(-1, 4).max(1), np.abs(resample_poly(x[1], 4, 1)).reshape(-1, 4).max(1)) / ceil; w = int(look * SR); g = np.zeros(len(up)); _lim(up, w, 1 - np.exp(-1 / (rel * SR)), g); g = lfilter(np.ones(w) / w, 1, np.concatenate([np.full(w, g[0]), g]))[w:]; return x * g, g
def clip(x, k=1.):
    """rounds the highest peaks, at four times the rate"""
    u = resample_poly(x, 4, 1, axis=1); a = np.abs(u) / k; u = np.where(a < .7, u, np.sign(u) * k * (.7 + .3 * np.tanh((a - .7) / .3))); return resample_poly(u, 1, 4, axis=1)
def ir(d, pre, lo, hi, seed, early=1.):
    """a room: many echoes, the high ones die first"""
    n = int(d * 1.3 * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); out = []
    for q in (0, 1):
        x = r.standard_normal(n); y = np.zeros(n)
        for a, b, k in ((lo, 500, 1.05), (500, 2000, 1.), (2000, 5000, .72), (5000, hi, .42)): y += sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x) * np.exp(-6.9 * t / (d * k))
        y *= 1 - np.exp(-t / .012)
        for k in range(9): j = int((.004 + .055 * r.random() ** 1.3) * SR); y[j] += early * (r.random() - .5) * 9 * (1 - j / SR / .08)
        out.append(np.append(np.zeros(int(pre * SR)), y))
    o = np.stack(out); return o / np.sqrt((o ** 2).sum(1).mean())
_ir = {}
def rev(x, kind):
    if kind not in _ir: _ir[kind] = ir(*((1.9, .02, 220, 11000, 1, .5) if kind == 'hall' else (.55, .004, 200, 12000, 2, 1.)))
    return np.stack([oaconvolve(x[c], _ir[kind][c])[:x.shape[1]] for c in (0, 1)])
def echo(x, tm, fb=.42):
    """left, right, left ... darker each time"""
    n = x.shape[1]; out = np.zeros_like(x); d = int(tm * SR); s = hp(lp(x.mean(0), 5200), 350); g = 1.
    for k in range(1, 7):
        if d * k >= n: break
        out[k % 2, d * k:] += s[:n - d * k] * g; out[1 - k % 2, d * k:] += s[:n - d * k] * g * .25; s = lp(s, 4200, 1); g *= fb
    return out

def track(S, name, N, t0, cache):
    p = S.tr[name]; pt = p['patch']; f = PATCH[pt]; buf = np.zeros((2, N)); evs = sorted(S.ev[name], key=lambda e: (e[0], -e[3])); beat = 60 / S.bpm; seen = {}; drum = pt in DRUMS; prev = None; r = np.random.default_rng(len(name)); hum = 0 if drum or pt.startswith('bass') or pt in ('sub', 'vox', 'lead', 'dizi', 'pluck', 'zheng') else .003
    k = 0
    for at, ln, m, v, o in evs:
        if (at, m if not drum or pt in ('conga', 'timbale', 'tom') else 0) in seen: continue
        seen[(at, m if not drum or pt in ('conga', 'timbale', 'tom') else 0)] = 1; ts = S.sec_t(at); dur = S.sec_t(at + ln) - ts; c = dict(i=k, beat=beat, at=round(ts % 7, 2)); k += 1
        if pt in MONO: c['tied'] = bool(prev and abs(prev[0] - at) < .01 and prev[1] != m and prev[2]); c['prev'] = prev[1] if prev else m; prev = (at + ln, m, pt != 'vox' or ln <= 2)
        rr = {'vox': 35, 'hat': 5}.get(pt, 12); tr = pt in ('ep', 'organ', 'pad'); key = (name, m, round(dur, 3), round(v, 2), k % rr, c.get('tied') and c['prev'], c['at'] if tr and dur > .3 else 0)
        if key not in cache: cache[key] = f(m, dur, min(v, 1.1), p, c).astype(np.float32)
        y = cache[key]; g = v ** 1.5; i = int(round((t0 + ts + o.get('late', 0) + (r.random() * hum)) * SR)); e = min(N, i + y.shape[1]); buf[:, i:e] += y[:, :e - i] * g
    return buf
def curve(S, pts, N, t0, log=True):
    x = [int((t0 + S.sec_t(a)) * SR) for a, v in pts]; y = [v for a, v in pts]; i = np.arange(0, N + 64, 64); c = np.interp(i, x, np.log(y) if log else y); return np.interp(np.arange(N), i, np.exp(c) if log else c)
def duck(S, N, t0):
    g = np.zeros(N); rel = min(.24, 60 / S.bpm * .52); t = np.arange(int(.42 * SR)) / SR; sh = np.minimum(1, (t + .001) / .003) * np.where(t < .03, 1, np.exp(-(np.maximum(0, t - .03) / rel) ** 1.4 * 2.6))
    for at, ln, m, v, o in S.ev['kick']:
        i = int((t0 + S.sec_t(at)) * SR); e = min(N, i + len(sh)); g[i:e] = np.maximum(g[i:e], sh[:e - i] * min(1, v))
    return g
REF = np.array([[31, -9], [40, -3], [50, 0], [63, .8], [80, .3], [100, -1.], [160, -3.6], [250, -5.6], [400, -7.4], [630, -9.2], [1000, -11], [1600, -13], [2500, -15], [4000, -17.4], [6300, -20], [8000, -21.6], [10000, -23.6], [12500, -27], [16000, -34]])      # third-octave bands of loud pop records, dB
def bands(x):
    f, p = welch(x, SR, nperseg=16384); p = p.sum(0) if p.ndim > 1 else p; c = 1000 * 2 ** (np.arange(-15, 13) / 3); return c, np.array([10 * np.log10(p[(f >= a / 2 ** (1 / 6)) & (f < a * 2 ** (1 / 6))].sum() * (f[1]) + 1e-15) for a in c])
def match(x, amount=.65, lim=4.5):
    """leans the balance of the whole mix towards that of finished records, a few dB at most"""
    c, b = bands(x); r = np.interp(np.log(c), np.log(REF[:, 0]), REF[:, 1]); d = r - b; w = (c > 45) & (c < 12000); d -= d[w].mean(); d = np.convolve(np.pad(d, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid') * amount; d = np.clip(d, np.where(c > 11000, -11, np.where(c > 7000, -6.5, -lim)), lim); d[c > 12000] -= 4; d[c < 36] = np.minimum(d[c < 36], 0)
    fr = np.concatenate([[0, 15], c, [SR / 2]]); g = 10 ** (np.concatenate([[-20, -8], d, [min(d[-1], 0)]]) / 20); h = firwin2(8191, fr, g, fs=SR); return np.stack([oaconvolve(q, h, 'full')[4095:4095 + x.shape[1]] for q in x]), dict(zip(c.round().astype(int).tolist(), d.round(1).tolist()))
def wide(x, w): m, s = x.mean(0), (x[0] - x[1]) / 2; return st(m + s * w, m - s * w)
def mono_low(x, f=130): m = x.mean(0); s = (x[0] - x[1]) / 2; s = sosfiltfilt(butter(2, f, 'high', fs=SR, output='sos'), s); return st(m + s, m - s)

def mix(S, log=print, stems=None, loud=-10.3):
    t0 = LEAD; N = int((t0 + S.bars * 240 / S.bpm + S.end) * SR); cache = {}; dk = duck(S, N, t0); bus = {k: np.zeros((2, N)) for k in ('drum', 'low', 'music', 'lead', 'fx')}; hall, room, ech = (np.zeros((2, N)) for _ in range(3)); mains = {'vox', 'lead', 'brass', 'dizi', 'zheng', 'mute', 'clar', 'flute', 'pluck', 'mar', 'bell', 'erhu'}
    for name, p in S.tr.items():
        if not S.ev[name]: continue
        x = track(S, name, N, t0, cache); pt = p['patch']; a = S.autos.get(name, {})
        if 'cut' in a: x = svf(x, curve(S, a['cut'], N, t0), .8, stages=2)
        f = p.get('hp', HP.get(pt, 0)); x = sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x) if f else x
        if SHELF.get(pt): x = x + hp(x, 5000, 1) * (10 ** (SHELF[pt] / 20) - 1)
        if p.get('cho'): t = np.arange(N) / SR; x = x + np.stack([np.interp(t * SR - (420 + 90 * np.sin(6.283 * .7 * t + q)), np.arange(N), x[q]) for q in (0, 1)]) * p['cho']
        if pt in ('vox', 'lead', 'dizi', 'zheng', 'brass', 'chank', 'erhu', 'bass_slap', 'bass_disco', 'piano', 'marimba', 'whistle', 'chip', 'jazz'): x *= 10 ** ((-20 - lufs(x)) / 20); x, _ = comp(x, -20, 3, .006, .1)
        w = p.get('w', 1)
        if w != 1: m, s = x.mean(0), (x[0] - x[1]) / 2; x = st(m + s * w, m - s * w)
        if p.get('wow'): t = np.arange(N) / SR; w_ = t * SR - 60 - p['wow'] * SR / 1731 * (np.sin(6.283 * .55 * t) / 3.46 + .25 * np.sin(6.283 * 1.7 * t + 1) / 10.7); x = np.stack([np.interp(w_, np.arange(N), q) for q in x])          # an old tape: wow = cents up and down
        pan = p.get('pan', 0)
        if pan: x = st(x[0] * np.cos((pan + 1) * np.pi / 4) * 1.414, x[1] * np.sin((pan + 1) * np.pi / 4) * 1.414)
        if p.get('sc'): x = x * (1 - p['sc'] * dk)
        l = lufs(x); x *= 10 ** ((p['lvl'] + TRIM.get(pt, 0) + (1.2 if name in mains and pt != 'vox' else -.8 if name in ('vox2', 'chop') else 0) - l) / 20)
        b = p.get('bus') or ('low' if pt.startswith('bass') or pt == 'sub' else 'lead' if name in mains else 'music')
        if p.get('rev'): (room if b == 'drum' else hall).__iadd__(x * p['rev'])
        if p.get('dly'): ech += x * p['dly']
        if stems: np.save(os.path.join(stems, name), x.astype(np.float32))
        bus[b] += x; del x; cache.clear()
    e = echo(ech, 45 / S.bpm if S.bpm > 110 else 30 / S.bpm * 1.5); hall += e * .3; h = rev(hall, 'hall') * 1.1; h *= 1 - .45 * dk; h = wide(h, 1.7); bus['music'] = wide(bus['music'], 1.8)
    # the backing makes room for the melody around 2 kHz when the melody sounds
    le = np.sqrt(lfilter([.0004], [1, -.9996], (bus['lead'] ** 2).mean(0))); le = np.clip(le / (np.percentile(le, 90) + 1e-9), 0, 1); mid = np.stack([synth.bp(q, 500, 4500, 1) for q in bus['music']]); bus['music'] -= mid * le * .5
    d = bus['drum'] + rev(room, 'room') * .9; d = d + clip(d * 2.2, .5) * .22; mu = bus['music']; mu, _ = comp(mu, -24, 1.8, .02, .15)
    lo = bus['low']; lo = lo + synth.bp(np.tanh(hp(lo, 45) * 14), 110, 1100, 1) * .08          # overtones of the bass, so that a phone speaker shows which note it is
    x = d + lo + mu + bus['lead'] + e * .8 + h + bus['fx']; x = hp(x, 28); x = mono_low(x)
    for a, n_ in S.tape:                                 # the tape is stopped by hand: the last n_ 16ths before a slow down to nothing
        j = int((t0 + S.sec_t(a)) * SR); L = int((S.sec_t(a) - S.sec_t(a - n_)) * SR); u = np.arange(L) / L; w_ = j - L + (u - u ** 2.4 / 2.4) * L; x[:, j - L:j] = np.stack([np.interp(w_, np.arange(N), q) for q in x]) * np.minimum(1, (1 - u) * 5) ** .7
    en = curve(S, [(a * 4, .66 + .34 * e_) for a, n, k, e_ in S.secs for a, e_ in ((a + .01, e_), (a + n - .02, e_))] + [(S.bars * 16 + 1, 1)], N, t0, False); x *= en
    x, eqd = match(x); x *= 10 ** ((-16 - lufs(x)) / 20); x, g = comp(x, -17, 2, .02, .14); gr = -20 * np.log10(g[int(SR):]).min(), 
    y = x; gain = 6.
    for _ in range(5): y, lg = limit(clip(x * 10 ** (gain / 20), 1.05), .88); l = lufs(y); gain += (loud - l) * 1.15
    tail = int(.5 * SR); y[:, -tail:] *= np.linspace(1, 0, tail) ** 1.5; j = int((t0 - .12) * SR); y[:, :j] = 0; y[:, j:j + 400] *= np.linspace(0, 1, 400)
    # the marker: one very short tone burst, exactly symmetric around MARK
    q = (np.arange(N) / SR - MARK); mk = .55 * np.cos(2 * np.pi * 3000 * q) * np.exp(-(q / .00035) ** 2); y = y + mk
    cr = 100 * (np.abs(x * 10 ** (gain / 20)) > .9).mean(); log(f'{S.id}: rounded peaks {cr:.2f} % of the time, {l:.1f} LUFS, limiter at most {-20 * np.log10(lg.min()):.1f} dB, glue {-20 * np.log10(np.percentile(g, 5)):.1f} dB, eq {eqd}'); return y.astype(np.float32)
def save(y, path):
    p = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k' if 'lobby' in path else '128k', '-joint_stereo', '1', '-compression_level', '0', '-map_metadata', '-1', path], input=y.T.tobytes()); assert p.returncode == 0
def loop(S, y):
    """the second of three rounds, with a bit of the round before and after it"""
    a = LEAD + S.sec_t(S.bars * 16 / 3); b = LEAD + S.sec_t(S.bars * 32 / 3); mk = y[:, :int(.2 * SR)].copy(); i = int(round((a - LEAD) * SR)); z = y[:, i:int((b + .35) * SR)].copy(); k = int((LEAD - .15) * SR); z[:, :k] = 0; z[:, k:k + 2000] *= np.linspace(0, 1, 2000); z[:, :mk.shape[1]] += mk
    n = int(.06 * SR); s, e = int(LEAD * SR), int(round((LEAD + b - a) * SR)); w = np.linspace(0, 1, n); z[:, e - n:e] = z[:, e - n:e] * (1 - w) + z[:, s - n:s] * w; return z                  # the end runs into what came before the start
def one(f, out, keep=None):
    t = time.time(); S = f(); st_ = keep and os.path.join(keep, S.id); st_ and os.makedirs(st_, exist_ok=True); y = mix(S, stems=st_, loud=-16 if S.id == 'lobby' else -10.3); y = loop(S, y) if S.id == 'lobby' else y; save(y, os.path.join(out, S.id + '.mp3')); print(S.id, round(time.time() - t), 's', os.path.getsize(os.path.join(out, S.id + '.mp3')) // 1024, 'KB', flush=True)
    if keep: np.save(os.path.join(st_, 'mix'), y)
def main(fs, out):
    from concurrent.futures import ProcessPoolExecutor
    keep = os.environ.get('STEMS'); os.makedirs(out, exist_ok=True)
    if len(fs) == 1: return one(fs[0], out, keep)
    with ProcessPoolExecutor(int(os.environ.get('JOBS', 2))) as ex: [r.result() for r in [ex.submit(one, f, out, keep) for f in fs]]
