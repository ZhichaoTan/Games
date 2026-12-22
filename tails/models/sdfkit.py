"""Little SDF modelling kit for the animals.
Space: X = the animal's left (+) / right (-), Y up, Z forward (nose at +Z). Units: about 1 = body length.
A model is an ordered list of parts. Each part has a signed distance function, a bone, a blend radius and an operation."""
import numpy as np
from collections import OrderedDict
F = np.float32

def V(*a): return np.array(a, dtype=F)
def norm(v): v = np.asarray(v, dtype=F); return v / (np.linalg.norm(v) + 1e-9)
def ln(v): return np.sqrt(np.einsum('...i,...i->...', v, v))

def rot(rx=0, ry=0, rz=0):
    """degrees, applied X then Y then Z; columns are the part's own axes in model space"""
    a, b, c = np.radians([rx, ry, rz])
    X = np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])
    Y = np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]])
    Z = np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]])
    return (Z @ Y @ X).astype(F)

def frame(z, up=(0,1,0)):
    """a rotation whose third axis is z"""
    z = norm(z); x = np.cross(up, z); x = norm(x if np.linalg.norm(x) > 1e-5 else np.cross((0,0,1), z)); y = np.cross(z, x)
    return np.stack([x, y, z], 1).astype(F)

# ---------- shapes: each returns f(p) -> distance, p is (N,3)
def ell(c, r, R=None):
    c = V(*c); r = V(*(r if hasattr(r, '__len__') else (r, r, r)))
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        k0 = ln(q / r); k1 = ln(q / (r * r))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    f.box = (c - r.max(), c + r.max()); return f

def ball(c, r):
    c = V(*c)
    def f(p): return ln(p - c) - r
    f.box = (c - r, c + r); return f

def cone(a, b, r1, r2):
    """round cone between two points"""
    a, b = V(*a), V(*b); ba = b - a; l2 = float(ba @ ba); rr = r1 - r2; a2 = l2 - rr * rr; il2 = 1 / l2
    def f(p):
        pa = p - a; y = pa @ ba; z = y - l2
        x = pa * l2 - y[..., None] * ba; x2 = np.einsum('...i,...i->...', x, x); y2 = y * y * l2; z2 = z * z * l2
        k = np.sign(rr) * rr * rr * x2
        d1 = np.sqrt(x2 + z2) * il2 - r2; d2 = np.sqrt(x2 + y2) * il2 - r1
        d3 = (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1
        return np.where(np.sign(z) * a2 * z2 > k, d1, np.where(np.sign(y) * a2 * y2 < k, d2, d3))
    r = max(r1, r2); f.box = (np.minimum(a, b) - r, np.maximum(a, b) + r); return f

def chain(pts, rs, k=0.0):
    """round cones along a list of points"""
    fs = [cone(pts[i], pts[i+1], rs[i], rs[i+1]) for i in range(len(pts)-1)]
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = smin(d, g(p), k) if k > 0 else np.minimum(d, g(p))
        return d
    f.box = (np.min([g.box[0] for g in fs], 0), np.max([g.box[1] for g in fs], 0)); return f

def disc(c, axis, r, h, e=0.01, sx=1.0, up=(0,1,0)):
    """a rounded cylinder (snout, hoof): radius r, half height h, edge radius e; sx squashes it along its own x"""
    c = V(*c); R = frame(axis, up)
    def f(p):
        q = (p - c) @ R; q = q / V(sx, 1, 1)
        d0 = np.sqrt(q[..., 0]**2 + q[..., 1]**2) - r + e; d1 = np.abs(q[..., 2]) - h + e
        return (np.minimum(np.maximum(d0, d1), 0) + np.sqrt(np.maximum(d0, 0)**2 + np.maximum(d1, 0)**2) - e) * min(sx, 1.0)
    m = max(r * max(1, sx), h) * 1.2; f.box = (c - m, c + m); return f

def rbox(c, h, e, R=None):
    c = V(*c); h = V(*h)
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        q = np.abs(q) - h + e
        return ln(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - e
    m = float(np.linalg.norm(h)); f.box = (c - m, c + m); return f

def leaf(base, tip, side, w, t, cup=0.0, bend=0.0, prof=None, round_=0.35):
    """an ear: a thin leaf from base to tip. side = direction of its width, w = half width, t = half thickness,
    cup > 0 curls the edges toward the front (front = tip-axis x side), bend curls the tip toward the front.
    prof(u) gives the half width along the length, 0..1 -> 0..1"""
    base, tip = V(*base), V(*tip); L = float(np.linalg.norm(tip - base)); ay = norm(tip - base)
    ax = norm(V(*side) - ay * float(ay @ V(*side))); az = np.cross(ax, ay)
    R = np.stack([ax, ay, az], 1).astype(F)
    if prof is None: prof = lambda u: np.sin(np.clip(u, 0, 1) ** 0.72 * np.pi * 0.86 + 0.14 * np.pi * 0.9) ** 0.8
    def f(p):
        q = (p - base) @ R; u = q[..., 1] / L; uc = np.clip(u, 0, 1)
        ww = w * np.maximum(prof(uc), 0.02)
        z = q[..., 2] - bend * L * uc * uc - cup * (q[..., 0] / np.maximum(w, 1e-4)) ** 2 * w
        dx = np.abs(q[..., 0]) - ww; dy = np.maximum(-q[..., 1], q[..., 1] - L)
        th = t * (1 - 0.45 * uc) * (1 - 0.4 * np.clip(np.abs(q[..., 0]) / ww, 0, 1) ** 2)
        dz = np.abs(z) - th
        ex, ey, ez = np.maximum(dx, 0), np.maximum(dy, 0), np.maximum(dz, 0)
        out = np.sqrt(ex * ex + ey * ey + ez * ez); ins = np.minimum(np.maximum(np.maximum(dx, dy), dz), 0)
        return (out + ins) * 0.75 - t * round_ * 0.3
    m = L * (1.15 + abs(bend)) + w; f.box = (base - m, base + m); return f

def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25
def smax(a, b, k): return -smin(-a, -b, k)

# ---------- noise (for colours and small bumps)
def _hash(i, j, k, s=0):
    h = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + k.astype(np.int64) * 2147483647 + s * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffff).astype(F) / 65535.0
def vnoise(p, s=0):
    i = np.floor(p).astype(np.int64); f = (p - i).astype(F); f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
                r = r + w * _hash(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c, s)
    return r
def fbm(p, o=4, s=0):
    r, a, t = 0, 0.5, 0
    for k in range(o): r = r + a * vnoise(p * (2 ** k) + 17.3 * k, s + k); t += a; a *= 0.5
    return r / t
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): t = np.asarray(t)[..., None] if np.ndim(a) and np.ndim(t) and np.shape(a)[-1:] == (3,) else t; return a * (1 - t) + b * t

def near_line(q, pts):
    """distance from q to a line through the points"""
    d = None
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = V(*a), V(*b); ba = b - a; t = np.clip((q - a) @ ba / max(float(ba @ ba), 1e-9), 0, 1); x = ln(q - a - t[..., None] * ba); d = x if d is None else np.minimum(d, x)
    return d

class Model:
    def __init__(s, name): s.name = name; s.bones = OrderedDict(); s.parts = []; s.eyes = []; s.meta = {}; s.fur = {}; s.flow = {}; s.bare = []; s.gloss = []; s.thin = {}; s.furmap = None; s.flowmap = None; s.focus = []; s.head = (0, .6, .5)
    def bone(s, name, parent, pos, mirror=False):
        if mirror:
            x, y, z = pos; pl = parent + '_L' if parent + '_L' in s.bones else parent; pr = parent + '_R' if parent + '_R' in s.bones else parent
            s.bones[name + '_L'] = (pl, V(x, y, z)); s.bones[name + '_R'] = (pr, V(-x, y, z))
        else: s.bones[name] = (parent, V(*pos))
    def add(s, f, bone, k=0.04, mirror=False, op='+', tag=None): s.parts.append(dict(f=f, bone=bone, k=k, m=mirror, op=op, tag=tag))
    def cut(s, f, k=0.01, mirror=False, tag=None): s.parts.append(dict(f=f, bone=None, k=k, m=mirror, op='-', tag=tag))
    def bump(s, f, tag=None): s.parts.append(dict(f=f, bone=None, k=0, m=False, op='~', tag=tag))
    def sdf(s, p, upto=None):
        p = np.asarray(p, dtype=F); pm = p.copy(); pm[..., 0] = np.abs(pm[..., 0]); d = None
        for q in s.parts[:upto]:
            x = q['f'](pm if q['m'] else p)
            if q['op'] == '+': d = x if d is None else smin(d, x, q['k'])
            elif q['op'] == '-': d = smax(d, -x, q['k'])
            else: d = d + x
        return d
    def grad(s, p, e=0.0015):
        g = np.stack([s.sdf(p + V(*[e if i == j else 0 for j in range(3)])) - s.sdf(p - V(*[e if i == j else 0 for j in range(3)])) for i in range(3)], -1)
        return g / (ln(g)[..., None] + 1e-9)
    def box(s, pad=0.04):
        lo = np.array([9.,9.,9.]); hi = -lo
        for q in s.parts:
            if q['op'] != '+' or not hasattr(q['f'], 'box'): continue
            a, b = q['f'].box; a, b = np.array(a, float), np.array(b, float)
            if q['m']: a[0], b[0] = min(a[0], -b[0]), max(b[0], -a[0])
            lo = np.minimum(lo, a); hi = np.maximum(hi, b)
        lo[1] = max(lo[1], -0.02); return lo - pad, hi + pad

    # ---------- meshing: coarse pass to find the blocks near the surface, then fine blocks
    def mesh(s, h=0.01):
        from skimage.measure import marching_cubes
        lo, hi = s.box(); B = 12; n = np.ceil((hi - lo) / h / B).astype(int); N = n * B + 1
        vol = np.full(N, 1.0, dtype=F)
        bc = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3)
        cen = (lo + (bc * B + B / 2) * h).astype(F); d = s.sdf(cen); near = np.abs(d) < B * h * 1.35
        g = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing='ij'), -1).reshape(-1, 3)
        for c, dd in zip(bc[~near], d[~near]):
            i = c * B; vol[i[0]:i[0]+B+1, i[1]:i[1]+B+1, i[2]:i[2]+B+1] = np.sign(dd)
        bl = bc[near]; CH = 400
        for a in range(0, len(bl), CH):
            part = bl[a:a+CH]; idx = (part[:, None, :] * B + g[None]).reshape(-1, 3)
            v = s.sdf((lo + idx * h).astype(F)); vol[idx[:, 0], idx[:, 1], idx[:, 2]] = v
        v, f, _, _ = marching_cubes(vol, 0.0, spacing=(h, h, h)); v = v + lo
        v = v.astype(F); f = f.astype(np.int32)
        k = np.linspace(0, len(f) - 1, 400).astype(int); fn = np.cross(v[f[k, 1]] - v[f[k, 0]], v[f[k, 2]] - v[f[k, 0]]); g = s.grad(v[f[k, 0]])
        if (fn * g).sum() < 0: f = f[:, ::-1].copy()
        return v, f

    def snap(s, v, it=3):
        for _ in range(it):
            d = s.sdf(v); g = s.grad(v); v = v - g * np.clip(d, -0.01, 0.01)[:, None]
        return v

    def line(s, pts, step=.004, bend=True):
        """a smooth line through the points, laid onto the surface: for mouths and folds, to use with near_line"""
        p = np.array(pts, F)
        if bend and len(p) > 2:
            q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); out = []
            for i in range(1, len(q) - 2):
                a, b, c, d = q[i - 1:i + 3]; n = max(2, int(np.linalg.norm(c - b) / step))
                for t in np.arange(n) / n: out.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
            p = np.array(out + [p[-1]], F)
        return s.snap(p.astype(F), 12)

    def bone_names(s): return list(s.bones)
    def weights(s, v, f, sigma=0.03, smooth_it=6):
        """skin weights from how close each bone's own parts are, then smoothed over the mesh"""
        names = s.bone_names(); D = np.full((len(v), len(names)), 9.0, dtype=F)
        pm = v.copy(); pm[:, 0] = np.abs(pm[:, 0]); L = v[:, 0] >= 0
        for q in s.parts:
            if q['op'] != '+' or q['bone'] is None: continue
            if q['m']:
                x = q['f'](pm)
                for suf, sel in (('_L', L), ('_R', ~L)):
                    b = q['bone'] + suf if q['bone'] + suf in s.bones else q['bone']; j = names.index(b); D[sel, j] = np.minimum(D[sel, j], x[sel])
            else: j = names.index(q['bone']); D[:, j] = np.minimum(D[:, j], q['f'](v))
        W = np.exp(-(D - D.min(1, keepdims=True)) / sigma); W[W < 0.004] = 0; W /= W.sum(1, keepdims=True)
        W = laplace(W, f, len(v), smooth_it); return W

def laplace(A, f, n, it, keep=0.5):
    import scipy.sparse as sp
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    M = sp.csr_matrix((np.ones(len(e), dtype=F), (e[:, 0], e[:, 1])), shape=(n, n)); M.data[:] = 1
    M = sp.diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M
    for _ in range(it): A = keep * A + (1 - keep) * (M @ A)
    return A
