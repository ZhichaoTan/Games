#!/usr/bin/env python3
"""Turns models/animals/<name>.py into the game's files: assets/<name>.bin (a light mesh with bones, hair and shade) and one picture per coat, assets/<name>-<look>.webp.
   python bake.py pig [--draft] [--look a] [--only-tex]      needs numpy scipy scikit-image pillow xatlas fast-simplification
An animal file has: model() -> sdfkit.Model, LOOKS = {'a': dict(color=fn(p, n, m) -> rgb 0..1, iris=.., lid=..), ...}. See README.md."""
import numpy as np, json, struct, os, sys, time, importlib.util, zlib
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
from sdfkit import *
OUT = os.path.join(here, '..', 'assets')
def simplify(v, f, target):
    import fast_simplification as fs
    return fs.simplify(v.astype(np.float32), f.astype(np.uint32), target_count=target, agg=4)
class Focus:
    """blows up the space around the face before the mesh is thinned and unfolded, so eyes, nose and mouth get more triangles and more of the picture"""
    def __init__(s, spots): s.s = [(V(*c), float(R), float(M)) for c, R, M in spots]; t = np.linspace(0, 1, 400); s.t = t
    def g(s, R, M): t = s.t; return t * R, t * R * (1 + (M - 1) * (1 - smooth(0, 1, t)))
    def go(s, v, back=False):
        v = v.astype(np.float64).copy()
        for c, R, M in (s.s[::-1] if back else s.s):
            a, b = s.g(R, M); a, b = (b, a) if back else (a, b); d = v - c; r = np.sqrt((d ** 2).sum(1)); k = r < R; v[k] = c + d[k] * (np.interp(r[k], a, b) / np.maximum(r[k], 1e-9))[:, None]
        return v.astype(F)
def sphere_dirs(n):
    i = np.arange(n) + .5; ph = np.arccos(1 - 2 * i / n); th = np.pi * (1 + 5 ** .5) * i
    return np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1).astype(F)
def ao(m, v, n, hs=(.02, .05, .10, .18), dirs=26):
    """how open each point is to its surroundings (0 shut in, 1 open), from the distance function"""
    D = sphere_dirs(dirs * 2); acc = np.zeros(len(v), F); wt = np.zeros(len(v), F)
    for d in D:
        w = np.maximum(n @ d, 0)
        if (w > 0).sum() == 0: continue
        occ = np.ones(len(v), F)
        for h in hs: q = v + n * .004 + d * h; s = np.minimum(m.sdf(q), q[:, 1] + .02); occ = np.minimum(occ, np.clip(.25 + s / h, 0, 1))
        acc += w * occ; wt += w
    return np.clip(acc / np.maximum(wt, 1e-4), 0, 1)
def raster(uv, tri, size, attrs):
    H = W = size; out = [np.zeros((H, W, a.shape[1]), F) for a in attrs]; mask = np.zeros((H, W), bool); P = uv * size - .5
    for t in tri:
        a, b, c = P[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - .7).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + .7).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W - 1), min(y1, H - 1)
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9: continue
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den; w = 1 - u - v
        e = .9 / max(np.linalg.norm(b - a), np.linalg.norm(c - b), np.linalg.norm(a - c), 1.0); ok = (u >= -e) & (v >= -e) & (w >= -e)
        if not ok.any(): continue
        yy, xx = Y[ok], X[ok]; k = np.stack([u[ok], v[ok], w[ok]], 1); put = (k >= 0).all(1) | ~mask[yy, xx]; yy, xx, k = yy[put], xx[put], np.clip(k[put], 0, 1); k = k / k.sum(1, keepdims=True)
        for o, at in zip(out, attrs): o[yy, xx] = k.astype(F) @ at[t]
        mask[yy, xx] = True
    return out, mask
def dilate(img, mask, it=8):
    img = img.copy(); mask = mask.copy()
    for _ in range(it):
        s = np.zeros_like(img); c = np.zeros(mask.shape, F)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): s += np.roll(np.roll(img * mask[..., None], dy, 0), dx, 1); c += np.roll(np.roll(mask, dy, 0), dx, 1)
        new = (~mask) & (c > 0); img[new] = s[new] / c[new][:, None]; mask |= new
    img[~mask] = img[mask].mean(0) if mask.any() else 0; return img
base = lambda b: b.replace('_L', '').replace('_R', '')
def hair_fields(m, v, n, W, names):
    L = W @ np.array([m.fur.get(base(b), 0.0) for b in names], F); q = v.copy(); q[:, 0] = np.abs(q[:, 0])
    if getattr(m, 'furmap', None): L = L * m.furmap(q, n)                                   # any extra shaping: fluffier cheeks, a mane, trousers
    for s in m.bare:                                                                          # (point or list of points, inner radius, fade[, what is left])
        c = s[0]; d = near_line(q, c) if np.ndim(c[0]) else ln(q - V(*c)); L = L * mix(s[3] if len(s) > 3 else 0.0, 1.0, smooth(s[1], s[1] + s[2], d))
    fl = np.zeros((len(names), 3), F)
    for i, b in enumerate(names): a = np.array(m.flow.get(base(b), (0, -.5, -1)), F) * (V(-1, 1, 1) if b.endswith('_R') else 1); fl[i] = a / (np.linalg.norm(a) + 1e-6)
    C = W @ fl
    if getattr(m, 'flowmap', None): C = m.flowmap(v, n, C)
    C = C - n * np.einsum('ij,ij->i', C, n)[:, None]; C = C / np.maximum(ln(C)[:, None], .25)
    G = np.zeros(len(v), F)
    for s in getattr(m, 'gloss', []): c = s[0]; d = near_line(q, c) if np.ndim(c[0]) else ln(q - V(*c)); G = np.maximum(G, (s[3] if len(s) > 3 else 1.0) * (1 - smooth(s[1], s[1] + s[2], d)))      # wet or hard and shiny: nose, hooves
    for b, amt in getattr(m, 'thin', {}).items():                                             # light shines through: ears
        T = sum(W[:, i] for i, x in enumerate(names) if base(x) == b) * amt; G = np.where(G > .02, G, -T)
    return L, C, np.clip(G, -1, 1)
def load(name):
    p = os.path.join(here, 'animals', name + '.py'); s = importlib.util.spec_from_file_location('animal_' + name, p); mod = importlib.util.module_from_spec(s); s.loader.exec_module(mod); return mod
def tour(ft, nv):
    """reorders triangles and points so that neighbours in the file are neighbours on the animal (packs smaller, draws faster)"""
    adj = [[] for _ in range(nv)]
    for i, t in enumerate(ft):
        for x in t: adj[x].append(i)
    done = np.zeros(len(ft), bool); order = []; stack = []
    for s in range(len(ft)):
        if done[s]: continue
        stack.append(s)
        while stack:
            i = stack.pop()
            if done[i]: continue
            done[i] = True; order.append(i)
            for x in ft[i][::-1]:
                for j in adj[x]:
                    if not done[j]: stack.append(j)
    ft = ft[order]; new = np.full(nv, -1); k = 0
    for x in ft.reshape(-1):
        if new[x] < 0: new[x] = k; k += 1
    old = np.empty(nv, int); old[new] = np.arange(nv); return new[ft], old
def bake(name, draft=False, only=None, only_tex=False):
    t0 = time.time(); mod = load(name); m = mod.model(); looks = mod.LOOKS; tris = getattr(mod, 'TRIS', 7600); tex = 512 if draft else 768; h = .009 if draft else getattr(mod, 'STEP', .006); cache = os.path.join(here, '.cache', name + '.npz'); os.makedirs(os.path.dirname(cache), exist_ok=True)
    if only_tex and os.path.exists(cache): z = np.load(cache); pm, nm, mask = z['pm'], z['nm'], z['mask']; tex = mask.shape[0]
    else:
        v, f = m.mesh(h); v0 = len(f); e = m.eyes[0]['c']; fo = Focus(m.meta.pop('focus', None) or [((e[0], e[1], e[2]), .085, 2.3), ((-e[0], e[1], e[2]), .085, 2.3)] + [(c, r, k) for c, r, k in getattr(m, 'focus', [])])
        v, f = simplify(fo.go(v), f, tris); v = m.snap(fo.go(v, True), 5); n = m.grad(v)
        import xatlas
        at = xatlas.Atlas(); at.add_mesh(fo.go(v), f.astype(np.uint32), n); co = xatlas.ChartOptions(); co.max_iterations = 3; co.normal_deviation_weight = 1.2; po = xatlas.PackOptions(); po.padding = 5; po.resolution = tex; po.bilinear = True
        at.generate(co, po); vm, ft, uv = at[0]; ft = ft.astype(int)
        W = m.weights(v, f); names = m.bone_names(); A = laplace(ao(m, v, n)[:, None], f, len(v), 2)[:, 0]; L, C, G = hair_fields(m, v, n, W, names)
        ft, old = tour(ft, len(vm)); vm = vm[old]; uv = uv[old]; V_, N_, W_, A_, L_, C_, G_ = v[vm], n[vm], W[vm], A[vm], L[vm], C[vm], G[vm]
        (pm, nm), mask = raster(uv, ft, tex, [V_, N_]); np.savez_compressed(cache, pm=pm, nm=nm, mask=mask)
        idx = np.argsort(-W_, 1)[:, :4]; w4 = np.take_along_axis(W_, idx, 1); w4 /= w4.sum(1, keepdims=True); wi = np.round(w4 * 255).astype(int); wi[:, 0] += 255 - wi.sum(1)
        lo, hi = V_.min(0), V_.max(0); ext = float((hi - lo).max()); mid = (hi + lo) / 2; pq = np.round((V_ - mid) / (ext / 2) * 32767).astype(np.int16); Lmax = float(max(L_.max(), 1e-4)); nv = len(V_); B = bytearray(); lay = {}
        def put(nm_, arr):
            while len(B) % 4: B.append(0)
            lay[nm_] = [len(B), arr.dtype.name, int(arr.shape[1]) if arr.ndim > 1 else 1]; B.extend(arr.tobytes())
        put('pos', np.concatenate([pq, np.round(L_ / Lmax * 32767).astype(np.int16)[:, None]], 1)); put('nrm', np.concatenate([np.round(N_ * 127), np.round(A_ * 127)[:, None]], 1).astype(np.int8)); put('comb', np.concatenate([np.round(np.clip(C_, -1, 1) * 127), np.round(G_ * 127)[:, None]], 1).astype(np.int8))
        put('uv', np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16)); put('bi', idx.astype(np.uint8)); put('bw', wi.astype(np.uint8)); put('idx', ft.astype(np.uint16).reshape(-1))
        meta = dict(m.meta); meta['looks'] = {k: {a: b for a, b in l.items() if a != 'color'} for k, l in looks.items()}
        head = dict(name=name, nv=nv, ni=int(ft.size), mid=[round(float(x), 5) for x in mid], half=round(ext / 2, 5), fur=Lmax, bones=[[b, names.index(p) if p else -1, [round(float(x), 4) for x in pos]] for b, (p, pos) in m.bones.items()], eyes=m.eyes, head=list(m.head), meta=meta, lay=lay)
        j = json.dumps(head).encode(); j += b' ' * (-len(j) % 4); blob = struct.pack('<4sI', b'ZMA1', len(j)) + j + bytes(B); open(f'{OUT}/{name}.bin', 'wb').write(blob)
        print(name, 'triangles', v0, '->', len(ft), 'points', nv, 'bytes', len(blob), 'packed', len(zlib.compress(blob, 9)), 'charts', at.chart_count, round(time.time() - t0, 1), 's', flush=True)
    from PIL import Image
    P, NN = pm[mask], nm[mask]; NN = NN / (ln(NN)[:, None] + 1e-9)
    for key, l in looks.items():
        if only and key != only: continue
        img = np.zeros((tex, tex, 3), F); img[mask] = np.clip(l['color'](P, NN, m), 0, 1); img = dilate(img, mask, 12); p = f'{OUT}/{name}-{key}.webp'; Image.fromarray((img * 255 + .5).astype(np.uint8)).save(p, quality=84, method=6); print(' coat', key, os.path.getsize(p), 'bytes')
    print(name, 'done', round(time.time() - t0, 1), 's', flush=True)
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; look = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None
    for n in a:
        if n != look: bake(n, '--draft' in sys.argv, look, '--only-tex' in sys.argv)
