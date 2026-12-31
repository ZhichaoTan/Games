#!/usr/bin/env python3
"""Paints the fourth coat, 'd' (星河 / Galaxy), of the animals: a night sky that lies on the animal, painted in the animal's own space.
   python star.py [pig shiba ...]      writes assets/<name>-d.webp and src/gfx/21-starlook.js (the colour of the eyelids that goes with it)
   Needs numpy and Pillow only. The shapes are not touched: the script reads the baked files (assets/<name>.bin), works out where on the body every
   point of the picture lies, and paints there. The markings of every animal stay its own: they come from one of its other coats (see KIND).
   STAR_CACHE=<folder> keeps the worked out positions, which makes a second run much faster; STAR_OUT=<folder> writes somewhere else."""
import numpy as np, json, struct, sys, os, zlib, io
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ASSETS = os.path.join(HERE, '..', 'assets'); F = np.float32; SIZE = 768
V = lambda *a: np.array(a, F)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t
def hexc(s): return V(*(int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)))
# ---------------------------------------------------------------- the baked files
def read(kind):
    b = open(f'{ASSETS}/{kind}.bin', 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; H = json.loads(b[8:8 + n]); D = np.frombuffer(zlib.decompress(b[8 + n:], -15), np.uint8); A = {}
    for k, (at, ty, dim) in H['lay'].items():
        num = sum(H['lods']) if k == 'idx' else H['nv']; w = np.dtype(ty).itemsize; N = num * dim
        q = D[at:at + N].astype(np.int64) if w == 1 else D[at:at + N].astype(np.int64) | D[at + N:at + 2 * N].astype(np.int64) << 8
        q = q.reshape(dim, num); q = np.cumsum(q, 1) if k not in ('bi', 'bw') else q; A[k] = (q & (2 ** (8 * w) - 1)).astype(np.uint16 if w == 2 else np.uint8).astype(ty).T
    g = dict(H=H, tri=A['idx'][:H['lods'][0], 0].reshape(-1, 3).astype(np.int64), p=A['pos'][:, :3] / F(32767) * H['half'] + V(*H['mid']), fur=np.maximum(A['pos'][:, 3], 0) / F(32767) * H['fur'], n=A['nrm'][:, :3] / F(127), ao=A['nrm'][:, 3] / F(127), uv=A['uv'] / F(65535))
    names = [b[0] for b in H['bones']]; W = np.zeros((H['nv'], len(names)), F)
    for i in range(4): np.add.at(W, (np.arange(H['nv']), A['bi'][:, i]), A['bw'][:, i] / F(255))
    pick = lambda *w: sum((W[:, i] for i, nm in enumerate(names) if any(nm.split('_')[0].startswith(x) for x in w)), np.zeros(H['nv'], F))
    g['mask'] = np.stack([pick('head', 'jaw', 'ear', 'trunk'), pick('ear'), pick('tail'), pick('fpaw', 'hpaw', 'hock', 'foot', 'toe', 'hand'), pick('farm', 'fleg', 'thigh', 'shank', 'fpaw', 'hpaw', 'hock', 'arm', 'hand', 'wing'), pick('farm', 'thigh') * .2 + pick('fleg', 'fpaw', 'shank', 'hock', 'hpaw', 'arm', 'hand', 'wing', 'toe', 'foot') + pick('head', 'jaw', 'ear', 'trunk', 'cheek', 'tail')], 1); return g
def raster(uv, tri, size, at):
    out = np.zeros((size, size, at.shape[1]), F); mask = np.zeros((size, size), bool); P = uv * size - .5
    for t in tri:
        a, b, c = P[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - .7).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + .7).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, size - 1), min(y1, size - 1)
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9: continue
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den; w = 1 - u - v
        e = .9 / max(np.linalg.norm(b - a), np.linalg.norm(c - b), np.linalg.norm(a - c), 1.0); ok = (u >= -e) & (v >= -e) & (w >= -e)
        if not ok.any(): continue
        yy, xx = Y[ok], X[ok]; k = np.stack([u[ok], v[ok], w[ok]], 1); put = (k >= 0).all(1) | ~mask[yy, xx]; yy, xx, k = yy[put], xx[put], np.clip(k[put], 0, 1); k = k / k.sum(1, keepdims=True); out[yy, xx] = k.astype(F) @ at[t]; mask[yy, xx] = True
    return out, mask
def grow(img, mask, it=6):
    img = img.copy(); mask = mask.copy()
    for _ in range(it):
        s = np.zeros_like(img); c = np.zeros(mask.shape, F); m = img * mask[..., None]
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): s += np.roll(np.roll(m, dy, 0), dx, 1); c += np.roll(np.roll(mask, dy, 0), dx, 1)
        new = (~mask) & (c > 0); img[new] = s[new] / c[new][:, None]; mask |= new
    img[~mask] = img[mask].mean(0); return img
def unfold(kind):
    """for every point of the picture: place, normal, body part, and which points are skin at all"""
    c = os.environ.get('STAR_CACHE'); f = c and f'{c}/{kind}.npz'
    if f and os.path.exists(f): z = np.load(f); return z['a'], z['m']
    g = read(kind); a, m = raster(g['uv'], g['tri'], SIZE, np.concatenate([g['p'], g['n'], g['mask'][:, :5], g['ao'][:, None], g['fur'][:, None]], 1).astype(F))
    if f: np.savez(f, a=a, m=m)
    return a, m
# ---------------------------------------------------------------- clouds: smooth random numbers in space, so that no seam of the unfolded skin shows
RNG = np.random.default_rng(20261231); LAT = RNG.random((32, 32, 32, 3)).astype(F)
def noise(p, ch=0):
    i = np.floor(p).astype(int); f = p - i; f = f * f * f * (f * (f * 6 - 15) + 10); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): r = r + LAT[(i[:, 0] + dx) & 31, (i[:, 1] + dy) & 31, (i[:, 2] + dz) & 31, ch] * (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
    return r.astype(F)
def fbm(p, ch=0, o=4):
    r, a, t = 0, .5, 0
    for k in range(o): r = r + a * noise(p * 2.03 ** k + 7.3 * k, ch); t += a; a *= .52
    return r / t
def ridge(p, ch=0, o=4):
    r, a, t = 0, .5, 0
    for k in range(o): r = r + a * (1 - np.abs(noise(p * 2.07 ** k + 3.1 * k, ch) * 2 - 1)); t += a; a *= .5
    return r / t
def ramp(t, stops):
    t = np.clip(t, 0, 1); r = np.zeros((len(t), 3), F); xs = [s[0] for s in stops]; cs = np.stack([hexc(s[1]) for s in stops])
    for k in range(3): r[:, k] = np.interp(t, xs, cs[:, k])
    return r
NIGHT = [(0, '0d0a38'), (.22, '1b1466'), (.42, '3a21a0'), (.60, '6b2fc6'), (.76, 'c24fd6'), (.90, 'ff8fca'), (1, 'ffd0e4')]
PEARL = [(0, 'f3eefc'), (.5, 'f0e6fb'), (.8, 'fbdcee'), (1, 'd8f4ff')]
exec(open(os.path.join(HERE, 'starkinds.py')).read())
if __name__ == '__main__':
    LOOK = os.path.join(HERE, '..', 'src', 'gfx', '21-starlook.js'); old = open(LOOK).read() if os.path.exists(LOOK) else ''; get = lambda k: json.loads(old.split(f'TT.{k} = ')[1].split(';')[0]) if f'TT.{k} = ' in old else {}; T, G, B = get('STARLID'), get('STARGEM'), get('STARBACK')
    for k in sys.argv[1:] or list(KIND): size, T[k], G[k], B[k] = paint(k); print(k, size, T[k], G[k], B[k], flush=True)
    js = lambda x: json.dumps(x, separators=(',', ':'))
    open(LOOK, 'w').write('/* made by models/star.py, for the Galaxy coat: the colour of the eyelids, the place of the jewel on the forehead [height, z, how far it leans back, size], and the place of the constellation on the back [height, z, half its width] */\nTT.STARLID = ' + js(T) + ';\nTT.STARGEM = ' + js(G) + ';\nTT.STARBACK = ' + js(B) + ';\n')
