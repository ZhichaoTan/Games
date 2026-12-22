"""Kit for everything that is not an animal: trees, fences, houses, stones, obstacles. A prop is a Mesh: points, triangles, a colour, a material and a few numbers per point.
Space: Y up, the prop stands on y = 0, its front looks to +Z (towards the runners' camera is -Z... see README). 1 unit = the length of a puppy."""
import numpy as np, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sdfkit as S
from sdfkit import V, ln, norm, rot, fbm, vnoise, smooth, mix, F
import warnings; warnings.filterwarnings("ignore")
MAT = dict(plain=0, wood=1, stone=2, straw=3, bark=4, cloth=5, brick=6, plaster=7)
def lin(c): c = np.asarray(c, F); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(F)
class Mesh:
    """v points (n,3), f triangles (m,3), c screen colour 0..1 (n,3), ao (n), sway, gloss, glow, leaf (n), uv in units (n,2), mat (n), nn = given normals or None (then worked out, sharp above `sharp` degrees)"""
    def __init__(s, v=None, f=None, c=(.8, .8, .8), mat='plain', uv=None, nn=None, sway=0, gloss=0, glow=0, leaf=0, sharp=42):
        s.v = np.zeros((0, 3), F) if v is None else np.asarray(v, F).reshape(-1, 3); n = len(s.v); s.f = np.zeros((0, 3), int) if f is None else np.asarray(f, int).reshape(-1, 3)
        s.c = np.zeros((n, 3), F) + np.asarray(c, F); s.ao = np.ones(n, F); s.sway = np.zeros(n, F) + sway; s.gloss = np.zeros(n, F) + gloss; s.glow = np.zeros(n, F) + glow; s.leaf = np.zeros(n, F) + leaf
        s.uv = np.zeros((n, 2), F) if uv is None else np.asarray(uv, F); s.mat = np.zeros(n, int) + (MAT[mat] if isinstance(mat, str) else mat); s.cell = np.zeros(n, int); s.nn = None if nn is None else np.asarray(nn, F); s.sharp = sharp
    K = ('v', 'c', 'ao', 'sway', 'gloss', 'glow', 'leaf', 'uv', 'mat', 'nn', 'cell')
    def copy(s): m = Mesh(); [setattr(m, k, None if getattr(s, k) is None else getattr(s, k).copy()) for k in s.K + ('f',)]; m.sharp = s.sharp; return m
    def solid(s):
        """fixes the normals now (needed before joining parts that have different kinds)"""
        if s.nn is None: s._normals()
        return s
    def _normals(s):
        v, f = s.v, s.f; a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; fn = np.cross(b - a, c - a); L = ln(fn)[:, None]; fu = fn / np.maximum(L, 1e-12); key = np.round(v * 20000).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
        from collections import defaultdict
        at = defaultdict(list); ang = np.stack([np.arccos(np.clip(np.einsum('ij,ij->i', norm_(p - o), norm_(q - o)), -1, 1)) for o, p, q in ((a, b, c), (b, c, a), (c, a, b))], 1)
        for i, t in enumerate(f):
            for k in range(3): at[inv[t[k]]].append((i, k))
        cs = np.cos(np.radians(s.sharp)); nv, nf, src, nrm = [], np.zeros_like(f), [], []
        for g, lst in at.items():
            left = list(lst); 
            while left:
                i0, k0 = left[0]; grp = [x for x in left if fu[x[0]] @ fu[i0] >= cs]; n = sum(fu[i] * ang[i, k] for i, k in grp); n = n / (np.linalg.norm(n) + 1e-9); sub = {}
                for i, k in grp:
                    o = f[i, k]
                    if o not in sub: sub[o] = len(src); src.append(o); nrm.append(n)
                    nf[i, k] = sub[o]
                left = [x for x in left if x not in grp]
        src = np.array(src, int); 
        for k in s.K:
            if k != 'nn': setattr(s, k, getattr(s, k)[src])
        s.f = nf; s.nn = np.array(nrm, F)
    def __add__(s, o): return join(s, o)
    # ---- moving about
    def move(s, x=0, y=0, z=0): s.v = s.v + V(x, y, z); return s
    def turn(s, rx=0, ry=0, rz=0, about=(0, 0, 0)):
        R = rot(rx, ry, rz); s.v = (s.v - V(*about)) @ R.T + V(*about); s.nn = None if s.nn is None else s.nn @ R.T; return s
    def scale(s, x=1, y=None, z=None):
        y = x if y is None else y; z = x if z is None else z; s.v = s.v * V(x, y, z)
        if s.nn is not None: n = s.nn / V(x, y, z); s.nn = n / (ln(n)[:, None] + 1e-9)
        if x * y * z < 0: s.f = s.f[:, ::-1]
        return s
    def warp(s, fn): s.v = np.asarray(fn(s.v), F); s.nn = None if s.nn is None else s.nn; return s                       # fn(points) -> points
    def rough(s, amp=.02, freq=3, seed=0):
        """uneven, handmade: pushes points about a little, the same way for points in the same place"""
        q = s.v * freq; d = np.stack([fbm(q, 3, seed), fbm(q + 31, 3, seed), fbm(q + 77, 3, seed)], 1) - .5; s.v = s.v + d * 2 * amp; return s
    # ---- looks
    def paint(s, fn): s.solid(); s.c = np.clip(np.asarray(fn(s.v, s.nn), F), 0, 1) * np.ones((len(s.v), 1), F); return s                                      # fn(points, normals) -> colours
    def tint(s, k): s.c = np.clip(s.c * np.asarray(k, F), 0, 1); return s
    def vary(s, amt=.08, freq=2.5, seed=0): s.c = np.clip(s.c * (1 + (fbm(s.v * freq, 3, seed)[:, None] - .5) * 2 * amt), 0, 1); return s
    def grad(s, y0, c0, y1, c1): s.c = mix(np.broadcast_to(V(*c0), s.c.shape), V(*c1), smooth(y0, y1, s.v[:, 1])); return s
    def shade_low(s, y1=.5, k=.6): s.ao = s.ao * mix(k, 1.0, smooth(0, y1, s.v[:, 1])); return s                            # darker near the ground
    def set(s, **k):
        for a, b in k.items(): setattr(s, a, np.zeros(len(s.v), F if a != 'mat' else int) + (MAT[b] if a == 'mat' and isinstance(b, str) else b))
        return s
    def swayby(s, fn): s.sway = np.asarray(fn(s.v), F); return s
def norm_(a): return a / np.maximum(ln(a)[:, None], 1e-12)
def join(*ms):
    ms = [m.solid() for x in ms for m in (x if isinstance(x, (list, tuple)) else [x]) if len(m.v)]; o = Mesh(); k0 = 0; fs = []
    for m in ms: fs.append(m.f + k0); k0 += len(m.v)
    o.f = np.concatenate(fs)
    for k in Mesh.K: setattr(o, k, np.concatenate([getattr(m, k) for m in ms]))
    return o
# ---------- shapes
def box(w, h, d, c=(.8, .8, .8), bevel=.03, mat='plain', at=(0, 0, 0), grain=None, **k):
    """w x h x d, standing on at; bevel = cut edges. grain 'x','y','z' = the way the wood runs (default: the longest side)"""
    b = min(bevel, w * .45, h * .45, d * .45); H = V(w, h, d) / 2; P = []; f = []; uv = []; ax = 'xyz'.index(grain) if grain else int(np.argmax([w, h, d]))
    def face(i, sg):
        j, l = (i + 1) % 3, (i + 2) % 3; n0 = len(P)
        for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = np.zeros(3); p[i] = sg * H[i]; p[j] = a * (H[j] - b); p[l] = e * (H[l] - b); P.append(p); o = [q for q in (j, l) if q != ax]; uv.append((p[o[0]] + H[i] * .7, p[ax] if ax != i else p[o[-1]]))
        f.extend([(n0, n0 + 1, n0 + 2), (n0, n0 + 2, n0 + 3)] if sg > 0 else [(n0, n0 + 2, n0 + 1), (n0, n0 + 3, n0 + 2)]); return n0
    I = {(i, sg): face(i, sg) for i in range(3) for sg in (-1, 1)}
    if b > 1e-5:
        def corner(i, sg, a, e): return I[(i, sg)] + [(-1, -1), (1, -1), (1, 1), (-1, 1)].index((a, e))
        def vert(i, s_):  # index of the point on face i nearest to the corner with signs s_
            j, l = (i + 1) % 3, (i + 2) % 3; return corner(i, s_[i], s_[j], s_[l])
        for i in range(3):
            j, l = (i + 1) % 3, (i + 2) % 3
            for sj in (-1, 1):
                for sl in (-1, 1):
                    s0, s1 = [0] * 3, [0] * 3; s0[i], s1[i] = -1, 1; s0[j] = s1[j] = sj; s0[l] = s1[l] = sl; a, b_, c_, d_ = vert(j, s0), vert(j, s1), vert(l, s1), vert(l, s0); q = [(a, b_, c_), (a, c_, d_)]; f.extend(q if sj * sl < 0 else [t[::-1] for t in q])
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1): t = (vert(0, (sx, sy, sz)), vert(1, (sx, sy, sz)), vert(2, (sx, sy, sz))); f.append(t if sx * sy * sz > 0 else t[::-1])
    m = Mesh(np.array(P) + V(0, h / 2, 0), f, c, mat, uv, sharp=k.pop('sharp', 50), **k); return m.move(*at)
def tube(pts, rs, c=(.8, .8, .8), n=10, mat='plain', caps=True, twist=0, squash=1.0, **k):
    """a round thing along points (trunk, post, rope, log). rs = one radius or one for each point"""
    p = np.array(pts, F); m = len(p); r = np.zeros(m, F) + np.asarray(rs, F); T = np.gradient(p, axis=0); T = T / np.maximum(ln(T)[:, None], 1e-9); up = V(0, 0, 1) if abs(T[0, 1]) > .8 else V(0, 1, 0); x = np.cross(up, T[0]); x /= np.linalg.norm(x); P, uv, f = [], [], []; L = np.concatenate([[0], np.cumsum(ln(p[1:] - p[:-1]))])
    for i in range(m):
        x = x - T[i] * (x @ T[i]); x /= np.linalg.norm(x) + 1e-9; y = np.cross(T[i], x)
        for j in range(n + 1): a = 2 * np.pi * j / n + twist * L[i]; P.append(p[i] + (x * np.cos(a) + y * np.sin(a) * squash) * r[i]); uv.append((j / n * 2 * np.pi * r.mean(), L[i]))
    for i in range(m - 1):
        for j in range(n): a = i * (n + 1) + j; f += [(a, a + 1, a + n + 2), (a, a + n + 2, a + n + 1)]
    o = Mesh(P, f, c, mat, uv, **k)
    if caps:
        for i, sg in ((0, -1), (m - 1, 1)):
            q = np.array(P[i * (n + 1):i * (n + 1) + n]); ce = q.mean(0); vv = np.concatenate([q, [ce]]); ff = [(j, (j + 1) % n, n) if sg > 0 else ((j + 1) % n, j, n) for j in range(n)]; o = join(o, Mesh(vv, ff, c, mat, (vv - ce)[:, [0, 2 if abs(T[i, 1]) > .5 else 1]], **k))
    return o
def lathe(prof, c=(.8, .8, .8), n=16, mat='plain', **k):
    """turned on a wheel: prof = [(radius, height), ...] from bottom to top"""
    pr = np.array(prof, F); P, uv, f = [], [], []; L = np.concatenate([[0], np.cumsum(np.sqrt(((pr[1:] - pr[:-1]) ** 2).sum(1)))])
    for i, (r, y) in enumerate(pr):
        for j in range(n + 1): a = 2 * np.pi * j / n; P.append((np.cos(a) * r, y, np.sin(a) * r)); uv.append((a * max(pr[:, 0].mean(), .05), L[i]))
    for i in range(len(pr) - 1):
        for j in range(n):
            a = i * (n + 1) + j
            if pr[i, 0] > 1e-6: f.append((a, a + n + 2, a + 1))
            if pr[i + 1, 0] > 1e-6: f.append((a, a + n + 1, a + n + 2))
    return Mesh(P, f, c, mat, uv, **k)
def blob(r, c=(.8, .8, .8), at=(0, 0, 0), n=1, rough=0, freq=2, seed=0, **k):
    """a lump: r = radius or (x, y, z); n = fineness 1..4; rough = unevenness"""
    t = (1 + 5 ** .5) / 2; v = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]; v = [np.array(x) / np.linalg.norm(x) for x in v]; f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(n):
        cache = {}; g = []
        def mid(a, b):
            key = (min(a, b), max(a, b))
            if key not in cache: m = v[a] + v[b]; v.append(m / np.linalg.norm(m)); cache[key] = len(v) - 1
            return cache[key]
        for a, b, d in f: x, y, z = mid(a, b), mid(b, d), mid(d, a); g += [(a, x, z), (b, y, x), (d, z, y), (x, y, z)]
        f = g
    p = np.array(v, F); 
    if rough: p = p * (1 + (fbm(p * freq + seed * 7.7, 3, seed) - .5) * 2 * rough)[:, None]
    mt = k.pop('mat', 'plain'); m = Mesh(p * np.asarray(r, F), f, c, mt, None, sharp=k.pop('sharp', 75), **k); return (boxuv(m) if mt != 'plain' else m).move(*at)
def sdf(model, tris=800, h=.03, c=(.8, .8, .8), mat='plain', color=None, **k):
    """a soft shape from sdfkit parts (rocks, snowmen, fruit): model = sdfkit.Model"""
    import fast_simplification as fs
    v, f = model.mesh(h); v, f = fs.simplify(v.astype(F), f.astype(np.uint32), target_count=tris, agg=5) if len(f) > tris else (v, f); v = model.snap(v.astype(F), 3); n = model.grad(v); o = Mesh(v, f, c, mat, np.stack([v[:, 0] + v[:, 2] * .7, v[:, 1]], 1), n, **k)
    if color is not None: o.c = np.clip(np.asarray(color(v, n), F), 0, 1)
    return boxuv(o) if mat != 'plain' else o
def leaves(centers, normals, size, colors, seed=0, fold=.35, puff=None, aspect=1.6, sway=.5, droop=0.0, kind='leaf'):
    """many small leaves: each is two triangles folded along the middle. centers (n,3), normals = the way each faces, size = length (one or n), colors (n,3).
    puff = centre of the crown: light then falls on the crown as on a soft ball (much calmer than single leaves)"""
    r = np.random.default_rng(seed); n = len(centers); C = np.asarray(centers, F); N = norm_(np.asarray(normals, F)); sz = np.zeros(n, F) + np.asarray(size, F); q = r.normal(size=(n, 3)).astype(F); q[:, 1] -= droop * 3; A = q - N * np.einsum('ij,ij->i', q, N)[:, None]; A = norm_(A); B = np.cross(N, A); w = sz / aspect / 2
    a = C - A * (sz / 2)[:, None]; b = C + A * (sz / 2)[:, None]; m1 = C + B * w[:, None] + N * (w * fold)[:, None] - A * (sz * .06)[:, None]; m2 = C - B * w[:, None] + N * (w * fold)[:, None] - A * (sz * .06)[:, None]; v = np.stack([a, m1, b, m2], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 4; f = np.concatenate([i + V(0, 1, 2).astype(int), i + V(0, 2, 3).astype(int)], 0)
    nn = N if puff is None else norm_(norm_(C - V(*puff)) * 1.0 + N * .38); nn = np.repeat(nn, 4, 0); c = np.repeat(np.asarray(colors, F) * np.ones((n, 1), F), 4, 0); c[2::4] *= 1.07; c[0::4] *= .90; o = Mesh(v, f, np.clip(c, 0, 1), 'plain', None, nn, leaf=1.0); o.sway = np.repeat(np.zeros(n, F) + sway, 4); return o
CELL = dict(blossom=1, broad=2, slender=3, spray=4, feather=5, round=6, frond=7, maple=8)
def cards(centers, normals, size, colors, cell, seed=0, puff=None, sway=.5, up=0.0, aspect=1.0, leaf=1.0, bend=0.0):
    """leaf cards: squares with a see-through picture of a bunch of leaves (see leafatlas.py). cell = 'blossom', 'broad', 'slender', 'spray', 'feather', 'round', 'frond', 'maple'.
    up = 1 keeps the picture's top pointing up, 0 turns it freely; up may also be directions (n,3) for the top. bend > 0 lets the top curve towards the back"""
    r = np.random.default_rng(seed); n = len(centers); C = np.asarray(centers, F); N = norm_(np.asarray(normals, F)); sz = np.zeros(n, F) + np.asarray(size, F); q = norm_(r.normal(size=(n, 3)).astype(F))
    q = np.asarray(up, F) if np.ndim(up) == 2 else q * (1 - up) + V(0, 1, 0) * up; A = norm_(q - N * np.einsum('ij,ij->i', q, N)[:, None]); B = np.cross(A, N); h = sz[:, None] / 2; w = h * aspect; rows = [0, .5, 1] if bend else [0, 1]; vs = []; uv = []
    for t in rows:
        for x in (-1, 1): vs.append(C + A * h * (t * 2 - 1) + B * w * x - N * (bend * sz[:, None] * t * t)); uv.append(((x + 1) / 2, t))
    m = len(vs); v = np.stack(vs, 1).reshape(-1, 3); i = np.arange(n)[:, None] * m; f = np.concatenate([i + np.array(t) for k in range(len(rows) - 1) for t in ((2 * k, 2 * k + 1, 2 * k + 3), (2 * k, 2 * k + 3, 2 * k + 2))], 0); nn = N if puff is None else norm_(norm_(C - V(*puff)) + N * .30)
    o = Mesh(v, f, (1, 1, 1), 'plain', np.tile(np.array(uv, F), (n, 1)), np.repeat(nn, m, 0), leaf=leaf); o.c = np.clip(np.repeat(np.asarray(colors, F) * np.ones((n, 1), F), m, 0), 0, 1); o.sway = np.repeat(np.zeros(n, F) + sway, m); o.cell[:] = CELL[cell] if isinstance(cell, str) else cell; return o
def boxuv(m):
    """lays the surface picture on from three sides (stones, soft shapes): no stretched places. Do it last"""
    m.solid(); a, b, c = m.v[m.f[:, 0]], m.v[m.f[:, 1]], m.v[m.f[:, 2]]; ax = np.argmax(np.abs(np.cross(b - a, c - a)), 1); o = Mesh(); i = m.f.reshape(-1)
    for k in Mesh.K: setattr(o, k, getattr(m, k)[i])
    o.f = np.arange(len(i)).reshape(-1, 3); x = np.repeat(ax, 3); o.uv = np.stack([np.where(x == 0, o.v[:, 2], o.v[:, 0]), np.where(x == 1, o.v[:, 2], o.v[:, 1])], 1); return o
def crown(lumps, count, size, col_in, col_out, seed=0, cell=None, up=.35, **k):
    """a crown of leaves on lumps [(centre, radius), ...]; darker inside and below, lighter outside and on top"""
    r = np.random.default_rng(seed); L = [(V(*c), np.asarray(rr, F) * np.ones(3, F)) for c, rr in lumps]; ar = np.array([np.prod(x[1]) ** (2 / 3) for x in L]); ar = ar / ar.sum(); P, N, D = [], [], []
    for (c, rr), a in zip(L, ar):
        n = max(3, int(round(count * a * 1.5))); d = r.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; dep = r.uniform(0, 1, n) ** 2.2; p = c + d * rr * (1 - .42 * dep)[:, None]; ok = np.ones(n, bool)
        for c2, r2 in L:
            if c2 is c: continue
            ok &= ln((p - c2) / r2) > .80
        P.append(p[ok]); N.append(norm_(d / rr)[ok]); D.append(dep[ok])
    P, N, D = np.concatenate(P).astype(F), np.concatenate(N).astype(F), np.concatenate(D); mid = P.mean(0); lo, hi = P[:, 1].min(), P[:, 1].max(); t = np.clip((1 - D) * .55 + .45 * (P[:, 1] - lo) / (hi - lo + 1e-6), 0, 1); c = mix(np.broadcast_to(V(*col_in), P.shape), V(*col_out), t) * r.uniform(.90, 1.10, (len(P), 1)); j = r.normal(size=N.shape) * (.45 if cell is None else .55)
    if cell is not None: o = cards(P, N + j, size * r.uniform(.8, 1.25, len(P)), c, cell, seed, puff=mid, up=up, **k); o.ao = np.repeat(np.clip(.42 + .58 * t, 0, 1), 4).astype(F); return o
    o = leaves(P, N + j, size * r.uniform(.8, 1.25, len(P)), c, seed, puff=mid, **k); o.ao = np.repeat(np.clip(.45 + .55 * t, 0, 1), 4).astype(F); return o
# ---------- shade: how open every point is to the sky and to its surroundings
def bake_ao(m, rays=40, far=2.2, ground=True, keep=.0, leafy=.55):
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    m.solid(); vs = [tuple(map(float, p)) for p in m.v]; fs = [tuple(map(int, t)) for t in m.f]
    if ground: b = 30.0; k = len(vs); vs += [(-b, 0, -b), (b, 0, -b), (b, 0, b), (-b, 0, b)]; fs += [(k, k + 2, k + 1), (k, k + 3, k + 2)]
    T = BVHTree.FromPolygons(vs, fs); i = np.arange(rays) + .5; ph = np.arccos(1 - 2 * i / rays); th = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1); key = {}; o = np.zeros(len(m.v), F); lf = m.leaf
    for a in range(len(m.v)):
        n = m.nn[a]; kk = (tuple(np.round(m.v[a] * 200)), tuple(np.round(n * 6)))
        if kk in key: o[a] = key[kk]; continue
        w = D @ n; s = t = 0.0; p = m.v[a] + n * .012
        for d, x in zip(D, w):
            if x <= .05: continue
            h = T.ray_cast(Vector(map(float, p)), Vector(map(float, d)), far); t += x; s += x * (1.0 if h[0] is None else min(1, h[3] / far) ** .8 * .75)
        o[a] = key[kk] = s / max(t, 1e-6)
    o = np.clip(o * 1.12, 0, 1); m.ao = m.ao * mix(o, np.ones_like(o), np.clip(lf * leafy + keep, 0, 1)); return m
