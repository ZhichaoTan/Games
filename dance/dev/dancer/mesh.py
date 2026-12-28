"""The mesh part used by the converter, and small tools: cut, weld, reduce, inflate, hide what cannot be seen."""
import json, os, subprocess, tempfile, numpy as np
from numba import njit, prange
PKG = os.environ.get('MESHOPT', '/home/claude/work/A/npm/package')
class Part:
    """P positions, N normals, U uv, J bone numbers (n,4), W weights (n,4), T triangles, img colour picture (float rgba 0..1, h,w,4), mask picture (h,w,3: tint amount, glow, gloss), cat colour group, D {name: deltas}"""
    def __init__(s, name, P, N, U, J, W, T, img=None, mask=None, cat=0, D=None, **k):
        s.name, s.P, s.N, s.U, s.J, s.W, s.T, s.img, s.mask, s.cat, s.D = name, P.astype('f8'), N.astype('f8'), U.astype('f8'), J.astype('i4'), W.astype('f8'), T.astype('i4'), img, mask, cat, D or {}
        s.scale, s.ratio, s.line, s.group, s.vcat, s.outline, s.cut = 0.25, 1.0, False, 'solid', None, 1.0, None
        for a, b in k.items(): setattr(s, a, b)
    def take(s, keep):
        """keep these triangles (mask) and drop unused points"""
        T = s.T[keep]; u, inv = np.unique(T, return_inverse=True)
        s.P, s.N, s.U, s.J, s.W = s.P[u], s.N[u], s.U[u], s.J[u], s.W[u]; s.T = inv.reshape(-1, 3).astype('i4')
        s.D = {k: d[u] for k, d in s.D.items()}
        if s.vcat is not None: s.vcat = s.vcat[u]
        if isinstance(s.outline, np.ndarray): s.outline = s.outline[u]
        if getattr(s, 'lock', None) is not None: s.lock = s.lock[u]
        return s
    def copy(s, name=None):
        import copy; c = copy.copy(s)
        for k in 'P N U J W T'.split(): setattr(c, k, getattr(s, k).copy())
        c.D = dict(s.D); c.name = name or s.name; return c
    def tri(s, a): return a[s.T].mean(1)
def join(name, parts, **k):
    o = 0; T = []
    for p in parts: T.append(p.T + o); o += len(p.P)
    c = lambda a: np.concatenate([getattr(p, a) for p in parts])
    r = Part(name, c('P'), c('N'), c('U'), c('J'), c('W'), np.concatenate(T), parts[0].img, parts[0].mask, parts[0].cat, None, **k); return r
def weld_ids(P, eps=1e-5):
    _, i = np.unique(np.round(P / eps).astype('i8'), axis=0, return_inverse=True); return i.ravel()
def smooth_normals(P, T, ids=None):
    ids = weld_ids(P) if ids is None else ids; a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; n = np.cross(b - a, c - a); S = np.zeros((ids.max() + 1, 3))
    for k in range(3): np.add.at(S, ids[T[:, k]], n)
    S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-12; return S[ids]
def reduce(jobs):
    """jobs: list of (name, P, T, attributes, weights, target triangles, error, lock or None, flags) -> list of T"""
    with tempfile.TemporaryDirectory() as d:
        J = []
        for i, (n, P, T, A, w, target, err, lock, flags) in enumerate(jobs):
            f = lambda k: f'{i}.{k}'; T.astype('<u4').tofile(f'{d}/{f("i")}'); P.astype('<f4').tofile(f'{d}/{f("p")}'); A.astype('<f4').tofile(f'{d}/{f("a")}')
            if lock is not None: lock.astype('u1').tofile(f'{d}/{f("l")}')
            J.append(dict(name=n, idx=f('i'), pos=f('p'), att=f('a'), w=list(map(float, w)), lock=f('l') if lock is not None else None, target=int(target), err=err, out=f('o'), flags=flags))
        json.dump(J, open(f'{d}/job.json', 'w')); subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'simplify.mjs'), PKG, f'{d}/job.json'], check=True)
        return [np.fromfile(f'{d}/{j["out"]}', '<u4').astype('i4').reshape(-1, 3) for j in J]
@njit(parallel=True, cache=True)
def _ray(O, D, A, E1, E2, maxd, mind):
    n = len(O); hit = np.full(n, -1); dist = np.full(n, 1e9); U = np.zeros(n); V = np.zeros(n)
    for i in prange(n):
        ox, oy, oz = O[i]; dx, dy, dz = D[i]
        for t in range(len(A)):
            e1, e2 = E1[t], E2[t]; px = dy * e2[2] - dz * e2[1]; py = dz * e2[0] - dx * e2[2]; pz = dx * e2[1] - dy * e2[0]
            det = e1[0] * px + e1[1] * py + e1[2] * pz
            if abs(det) < 1e-14: continue
            f = 1 / det; sx = ox - A[t, 0]; sy = oy - A[t, 1]; sz = oz - A[t, 2]; u = f * (sx * px + sy * py + sz * pz)
            if u < 0 or u > 1: continue
            qx = sy * e1[2] - sz * e1[1]; qy = sz * e1[0] - sx * e1[2]; qz = sx * e1[1] - sy * e1[0]; v = f * (dx * qx + dy * qy + dz * qz)
            if v < 0 or u + v > 1: continue
            d = f * (e2[0] * qx + e2[1] * qy + e2[2] * qz)
            if d > mind and d < maxd and d < dist[i]: dist[i] = d; hit[i] = t; U[i] = u; V[i] = v
    return hit, dist, U, V
def sample(img, uv, wrap=True):
    h, w = img.shape[:2]; x = uv[:, 0] * w - .5; y = uv[:, 1] * h - .5; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
    g = lambda yy, xx: img[yy % h, xx % w] if wrap else img[np.clip(yy, 0, h - 1), np.clip(xx, 0, w - 1)]
    a = g(y0, x0) * (1 - fx) + g(y0, x0 + 1) * fx; b = g(y0 + 1, x0) * (1 - fx) + g(y0 + 1, x0 + 1) * fx; return a * (1 - fy) + b * fy
def covered(P, N, covers, maxd=.05, mind=-.004):
    """which points have an opaque part of `covers` in front of them, along their normal"""
    r = np.zeros(len(P), bool)
    for c in covers:
        A, B, C = c.P[c.T[:, 0]], c.P[c.T[:, 1]], c.P[c.T[:, 2]]; h, d, u, v = _ray(P, N, A, B - A, C - A, maxd, mind); ok = h >= 0; i = np.where(ok)[0]
        if len(i): t = c.T[h[i]]; uv = c.U[t[:, 0]] * (1 - u[i] - v[i])[:, None] + c.U[t[:, 1]] * u[i][:, None] + c.U[t[:, 2]] * v[i][:, None]; r[i[sample(c.img, uv)[:, 3] > .5]] = True
    return r
def hide(p, covers, maxd=.05, rings=1):
    """drop triangles of p that lie wholly under `covers`; `rings` rows of triangles next to the open edge stay"""
    if not covers: return p
    ids = weld_ids(p.P); v = covered(p.P, p.N, covers, maxd); w = np.ones(ids.max() + 1, bool); np.logical_and.at(w, ids, v); c = covered(p.P[p.T].mean(1), p.N[p.T].mean(1), covers, maxd)
    for _ in range(rings):
        t = w[ids[p.T]].all(1) & c; o = np.zeros(ids.max() + 1, bool); o[ids[p.T[~t]].ravel()] = True; w &= ~o
    t = w[ids[p.T]].any(1) & c if rings == 0 else w[ids[p.T]].all(1) & c
    return p.take(~t)
def drop_clear(p, lim=.02):
    """drop triangles whose picture is fully transparent"""
    B = np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [.5, 0, .5], [0, .5, .5], [1 / 3] * 3, [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]]); m = np.zeros(len(p.T)); from_ = __import__('scipy.ndimage', fromlist=['x']).maximum_filter(p.img[..., 3], max(3, p.img.shape[1] // 60))[..., None]; pic = np.repeat(from_, 4, 2)
    for b in B: m = np.maximum(m, sample(pic, (p.U[p.T] * b[None, :, None]).sum(1))[:, 3])
    return p.take(m > lim)
