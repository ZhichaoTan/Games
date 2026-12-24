"""Clothes that only the piglet has: the little chef and the sky pilot. The first part (helpers that lay cloth, leather and straps closely on an animal) is shared with wear_shiba, wear_corgi and wear_cat."""
import os, sys, re, json, struct, zlib
_here = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, p) for p in (_here, os.path.dirname(_here)) if p not in sys.path]
from common import *
rad = np.radians; UP = A([0, 1, 0.]); DARK = V(.17, .10, .07)
BRASS, COPPER, STEEL, IRON = metal(V(1.0, .70, .24), .74), metal(V(.90, .44, .27), .60, (1, .78, .66)), metal(V(.82, .86, .92), .58, (.86, .92, 1.05)), metal(V(.17, .175, .20), .60, (.9, .95, 1.1))
# ---------- the animal under the clothes
def _animal(kind):
    b = open(os.path.join(_here, '..', '..', 'assets', kind + '.bin'), 'rb').read(); jl = struct.unpack('<I', b[4:8])[0]; H = json.loads(b[8:8 + jl]); D = np.frombuffer(zlib.decompress(b[8 + jl:], -15), np.uint8); o = {}
    for key, (at, ty, dim) in H['lay'].items():
        n = sum(H['lods']) if key == 'idx' else H['nv']; N = n * dim; w = np.dtype(ty).itemsize; q = D[at:at + N].astype(np.uint32)
        if w == 2: q = q | D[at + N:at + 2 * N].astype(np.uint32) << 8
        q = q.reshape(dim, n).T; q = q if key in ('bi', 'bw') else np.cumsum(q, 0); o[key] = (q & (2 ** (8 * w) - 1)).astype([np.uint8, np.uint16][w - 1]).view(ty)
    return H, o
_mem = {}
def skin(kind, place, fur=.6, drop=()):
    """the surface of the animal (with that part of its hair) in the space of a place: f(from, direction) -> how far out it lies (nan = nothing there). drop = beginnings of names of bones that are left out"""
    key = (kind, place, fur, tuple(drop))
    if key in _mem: return _mem[key]
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    H, a = _animal(kind); s = open(os.path.join(_here, '..', '..', 'src', 'gfx', '66-wear.js')).read(); ln_ = re.search(r'^\s+%s: \{ hat.*$' % kind, s, re.M).group(0); q = [float(x) for x in re.search(dict(face='eyes').get(place, place) + r': \[([^\]]*)\]', ln_).group(1).split(',')]
    p = a['pos'].astype(float); n = unit(a['nrm'][:, :3].astype(float)); v = p[:, :3] / 32767 * H['half'] + A(H['mid']) + n * (np.maximum(p[:, 3:], 0) / 32767 * H['fur'] * fur); t = dict(hat=-q[-1], neck=q[-1], face=-.07, back=0)[place]; M_ = A([[1, 0, 0], [0, cos(t), -sin(t)], [0, sin(t), cos(t)]]); v = (v - A([0, q[0], q[1]])) @ M_ / q[2]
    f = a['idx'][:H['lods'][0]].astype(np.uint16).reshape(-1, 3)
    if drop: nm = [x if isinstance(x, str) else x.get('name', x.get('n')) if isinstance(x, dict) else x[0] for x in H['bones']]; bad = np.isin(a['bi'][np.arange(len(v)), a['bw'].argmax(1)], [i for i, x in enumerate(nm) if any(x.startswith(d) for d in drop)]); f = f[~bad[f].any(1)]
    T = BVHTree.FromPolygons([tuple(map(float, x)) for x in v], [tuple(map(int, x)) for x in f])
    def cast(C, D, far=5.0):
        C, D = np.broadcast_arrays(A(C, float), unit(A(D, float))); o = np.full(C.shape[:-1], np.nan)
        for i in np.ndindex(*o.shape):
            h = T.ray_cast(Vector(C[i] + D[i] * far), Vector(-D[i]), far)
            if h[0] is not None: o[i] = far - h[3]
        return o
    _mem[key] = cast; return cast
def calm(R_, n=2, wrap=False, fill=True):
    """fills holes in a grid of numbers and smooths it"""
    r = R_.copy(); bad = np.isnan(r); r[bad] = np.nanmean(r) if bad.any() else 0
    def near(x): up = np.concatenate([x[:1], x[:-1]]); dn = np.concatenate([x[1:], x[-1:]]); lf = np.roll(x, 1, 1) if wrap else np.concatenate([x[:, :1], x[:, :-1]], 1); rt = np.roll(x, -1, 1) if wrap else np.concatenate([x[:, 1:], x[:, -1:]], 1); return (up + dn + lf + rt) / 4
    for _ in range(80 if bad.any() else 0): r[bad] = near(r)[bad]
    for _ in range(n): r = (r + near(r)) / 2
    return r
def head(kind, az, el, h=.04, soft=2, wrap=False, fur=.6):
    """points on the head without its ears, h above the hair: az = 0 at the front, 90 at its left, el = 90 at the top (degrees, grids)"""
    az, el = np.broadcast_arrays(A(az, float), A(el, float)); d = np.stack([sin(rad(az)) * cos(rad(el)), sin(rad(el)), cos(rad(az)) * cos(rad(el))], -1); r = skin(kind, 'hat', fur, ('ear',))((0, 0, 0), d); r = np.where(r < .5, np.nan, np.minimum(r, 1.45)); return d * (calm(r, soft, wrap) + h)[..., None]
def drape(kind, f, z, h=.05, soft=3, lim=1.30, fur=.6, drop=('tail', 'ear', 'head', 'farm', 'fleg'), stiff=6):
    """points on the body, h above the hair: f = degrees from the top of the back (+ = its left), z along the spine (grids). Cloth: it spans hollows"""
    f, z = np.broadcast_arrays(A(f, float), A(z, float)); d = np.stack([sin(rad(f)), cos(rad(f)), f * 0], -1); r = skin(kind, 'back', fur, drop)(np.stack([f * 0, f * 0 - 1, z], -1), d); r = np.where(r < .3, np.nan, np.minimum(r, lim)); r = calm(r, 0); q = r
    for _ in range(stiff): q = np.maximum(r, calm(q, 1))
    q = calm(q, soft) + h; return np.stack([f * 0, f * 0 - 1, z], -1) + d * q[..., None]
def outward(m, c=(0, 0, 0)):
    """turns the skin of a shape round if it looks towards c"""
    m.solid()
    if np.sum(np.einsum('ij,ij->i', m.v - A(c), m.nn)) < 0: m.f = m.f[:, ::-1]; m.nn = -m.nn
    return m
def normals(P):
    """normals of a grid of points"""
    return unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)))
def sew(p, N, c=(.99, .92, .78), L=.055, gap=.050, w=.012, h=.012):
    """a seam: small stitches along the line p that lies on something that looks to N (one for each point)"""
    p = A(p, float); N = unit(np.zeros_like(p) + A(N, float)); s = np.concatenate([[0], np.cumsum(np.linalg.norm(p[1:] - p[:-1], axis=1))]); k = max(1, int(s[-1] / (L + gap))); at = (np.arange(k) + .5) / k * s[-1]; g = lambda x, a: np.stack([np.interp(x, s, a[:, i]) for i in range(3)], 1); n = unit(g(at, N)); a, b = g(at - L / 2, p) + n * h, g(at + L / 2, p) + n * h; W = unit(np.cross(n, b - a)) * w
    v = np.stack([a - W, a + W, b + W, b - W], 1).reshape(-1, 3); i = np.arange(k)[:, None] * 4; return clean(Mesh(v, np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]), c, nn=np.repeat(n, 4, 0)))
def girth(kind, z, w, f=180, c0=(.42, .22, .10), c1=(.66, .37, .18), h=.03, n=25, z1=None, seam=True, gloss=.35, f0=None, mat='plain'):
    """a strap over the back at z, w half wide, down to f degrees on both sides"""
    a = np.linspace(-f if f0 is None else f0, f, n); zz = np.linspace(0, 1, n) * 0 + z if z1 is None else np.interp(np.abs(a), [0, f], [z, z1]); P = drape(kind, a[:, None] + 0, zz[:, None] + A([-w, 0, w]), h, 1, 2.4, stiff=2); N = unit(P[:, 1] - A([0, -1, 0]) - A([0, 0, 1]) * P[:, 1, 2:]); m = sheet(P, A([c0, c1, c0]) * np.ones((n, 1, 1)), mat, gloss=gloss, sharp=80); m = outward(m if mat != 'plain' else clean(m), (0, -1, z)); o = [m]
    if seam: o += [sew(P[:, 1] + (P[:, k] - P[:, 1]) * .70, N, w=.010) for k in (0, 2)]
    return join(*o)
def buckle(at, n, w=.13, h=.12, mt=None, spin=0):
    q = roundrect(w, h, .03, 1); b = clean(rings([(q, 0), (q * .94, .028), (q * .62, .028), (q * .56, .0)], [GOLD] * 4, gloss=.95, sharp=50)); b = join(b, clean(pipe([(-w * .1, 0, .03), (w * .55, 0, .036)], [.014, .012], 5, 2, gloss=.95))).paint(mt or BRASS); b.turn(0, 0, spin).solid(); T = S.frame(n); b.v = b.v @ T.T + A(at); b.nn = b.nn @ T.T; b.glow += .14; return b
def knob(r, at, mt=BRASS, n=1, flat=1.0, c=(1, 1, 1)): b = clean(blob(r, c, (0, 0, 0), n, gloss=.95)); b.v[:, 1] *= flat; b.nn = None; b = b.paint(mt) if mt else b; b.glow += .10; return b.move(*at)
def grid(P, c, mat='plain', uvk=1.0, about=(0, 0, 0), **k): return outward(sheet(P, c, mat, uvk, **k), about)
def tone(C, k): return np.clip(A(C, float) * np.asarray(k)[..., None], 0, 1)
def polish(m, amt=.38, k=2, ph=.6):
    """what a round shiny thing mirrors: lighter and darker stripes from top to bottom (for pots and rings that stand upright)"""
    m.solid(); a = np.arctan2(m.nn[:, 0], m.nn[:, 2]); s_ = 1 - np.abs(m.nn[:, 1]) ** 2; g = cos(k * a + ph) * .6 + cos(3 * k * a + 2 * ph) * .4; m.c = np.clip(m.c * (1 + amt * g * s_)[:, None] + (np.maximum(g, 0) ** 3 * s_ * amt * .5)[:, None], 0, 1).astype(F); return m
def world(kind, place, x, up, back):
    """a direction or a step in the animal's own space (left, up, to the tail) -> the space of a place"""
    s_ = open(os.path.join(_here, '..', '..', 'src', 'gfx', '66-wear.js')).read(); t = float(re.search(r'^\s+%s: \{.*?%s: \[([^\]]*)\]' % (kind, place), s_, re.M).group(1).split(',')[-1]) * (-1 if place == 'hat' else 1); return A([x, cos(t) * up - sin(t) * back, -sin(t) * up - cos(t) * back])
def curls(p, r, c0, c1, n=6, seed=0, amt=.34, steps=60, tufts=420):
    """a roll of sheepskin along a closed line: bumpy, with small curls"""
    p = A(p, float); p = loop2(p[:-1] if np.linalg.norm(p[0] - p[-1]) < 1e-6 else p, steps)
    for _ in range(2): p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
    T = unit(np.roll(p, -1, 0) - np.roll(p, 1, 0)); N = unit(p - T * np.sum(p * T, 1, keepdims=True)); W = np.cross(T, N); q = R(seed); g = q.uniform(-1, 1, (steps, n)); a = np.arange(n) / n * 2 * pi; G = p[:, None] + (N[:, None] * cos(a)[None, :, None] + W[:, None] * sin(a)[None, :, None]) * (r * (1 + amt * g))[..., None]; G = np.concatenate([G, G[:, :1]], 1); G = np.concatenate([G, G[:1]]); g = np.concatenate([g, g[:, :1]], 1); g = np.concatenate([g, g[:1]]); c = mix(np.zeros(G.shape) + V(*c0), V(*c1), .55 + .45 * g); b = sheet(G, c, sharp=89, leaf=.35); b.solid(); d = np.sum((b.v - p[np.argmin(np.linalg.norm(b.v[:, None] - p[None], axis=2), 1)]) * b.nn)
    if d < 0: b.f = b.f[:, ::-1]; b.nn = -b.nn
    b = clean(b); P, N_, _ = spread(b, tufts, seed); return join(b, fluff(P, N_, r * .75, r * .60, c0, c1, seed=seed, wild=.8))
def lay(m, P, at, h=0.0, k=1.0, spin=0, flip=False):
    """lays a flat relief (it looks to +Z, its top is +Y) on a cloth P (rows from the neck to the tail, columns from right to left): at = (row, column) of its middle in parts 0..1, seen from behind and above it stands upright"""
    m = m.copy().solid(); m.turn(0, 0, spin); M_, N_ = P.shape[:2]; nn = normals(P); mid = P.mean((0, 1)) - A([0, 1.0, 0]); nn = nn * np.sign(np.sum((P - mid) * nn, -1, keepdims=True)); r0, c0 = at[0] * (M_ - 1), at[1] * (N_ - 1); ri, ci = int(round(r0)), int(round(c0)); S_ = lambda q: np.concatenate([[0], np.cumsum(np.linalg.norm(q[1:] - q[:-1], axis=1))])
    a, b = S_(P[:, ci]), S_(P[ri]); hd = np.sign(np.mean(np.sum(np.cross(np.gradient(P, axis=1), -np.gradient(P, axis=0)) * nn, -1))) * (-1 if flip else 1); x = m.v[:, 0] * k * hd; y = m.v[:, 1] * k; R_ = np.clip(np.interp(np.interp(r0, np.arange(M_), a) - y, a, np.arange(M_)), 0, M_ - 1.001); C_ = np.clip(np.interp(np.interp(c0, np.arange(N_), b) + x, b, np.arange(N_)), 0, N_ - 1.001); i, j = R_.astype(int), C_.astype(int); u, w = (R_ - i)[:, None], (C_ - j)[:, None]; g = lambda Q: (Q[i, j] * (1 - w) + Q[i, j + 1] * w) * (1 - u) + (Q[i + 1, j] * (1 - w) + Q[i + 1, j + 1] * w) * u
    n = unit(g(nn)); X = unit(g(np.gradient(P, axis=1))); Y = -unit(g(np.gradient(P, axis=0))); q = m.nn; m.v = (g(P) + n * (m.v[:, 2] * k + h)[:, None]).astype(F); m.nn = unit(X * q[:, :1] * hd + Y * q[:, 1:2] + n * q[:, 2:]).astype(F); return m
def flat(o, h, c, c1=None, e=.75, **k):
    """a flat badge cut along the outline o (n, 2), h thick, edges in c, face in c1"""
    c1 = c if c1 is None else c1; return clean(rings([(o, 0), (o, h * .7), (inset(o, h * e), h)], [A(c) * .8, c, c1], (h * 1.05, c1), sharp=60, **k))
def circle(r, n=20): a = np.arange(n) / n * 2 * pi; return np.stack([cos(a) * r, sin(a) * r], 1)
def tassel(p, d, L, r, c0, c1, k=9, cap=GOLD):
    """a tassel hanging from p along d"""
    d = unit(A(d, float)); X = unit(np.cross(d, A([.3, .2, 1]))); Y = np.cross(d, X); pr = [(0, 0), (.55, .02), (.75, .10), (.45, .22), (.62, .30), (.95, .70), (1.0, 1.0), (0, .94)]; a = np.arange(k + 1) / k * 2 * pi; w = A([1, .86])[np.arange(k + 1) % 2]; w[-1] = w[0]; G = np.stack([A(p) + d * L * t + (X * cos(a)[:, None] + Y * sin(a)[:, None]) * (r * q * (w if t > .25 else 1 + 0 * w))[:, None] for q, t in pr]); C = np.zeros(G.shape) + mix(np.zeros(G.shape) + A(c0), A(c1), np.broadcast_to(np.arange(k + 1) % 2 * 1.0, G.shape[:2])); C[:3] = A(cap); return clean(outward(sheet(G, C, sharp=55, leaf=.15), A(p) + d * L * .5))
def twine(p, r, cols, k=2, turns=8, n=8, closed=True, depth=.16, dark=.72):
    """strands twisted round each other along the points p: r = one radius or one for each point, cols = a colour for each strand"""
    p = A(p, float); m = len(p); T = np.gradient(p, axis=0)
    if closed: T[0] = T[-1] = p[1] - p[-2]
    T = unit(T); mid = p.mean(0); X = unit((p - mid) - T * np.sum((p - mid) * T, 1, keepdims=True)); Y = np.cross(T, X); s = np.concatenate([[0], np.cumsum(np.linalg.norm(p[1:] - p[:-1], axis=1))]); s = s / s[-1]; k = len(cols); a = np.arange(n + 1) / n * 2 * pi; q = a[None] * k - 2 * pi * turns * s[:, None] * 1.0; u = q / (2 * pi); fr = u % 1; w = np.abs(sin(pi * fr)) ** .6; rr_ = (np.zeros(m) + r)[:, None] * (1 - depth + depth * 1.6 * w); G = p[:, None] + (X[:, None] * cos(a)[None, :, None] + Y[:, None] * sin(a)[None, :, None]) * rr_[..., None]; C = A(cols, float)[np.floor(u).astype(int) % k] * (dark + (1 - dark) * w)[..., None]; return clean(outward(sheet(G, C, sharp=89), G.mean((0, 1)))) if not closed else clean(_tubeout(sheet(G, C, sharp=89), p))
def _tubeout(m, p):
    m.solid(); i = np.argmin(np.linalg.norm(m.v[:, None] - p[None], axis=2), 1)
    if np.sum((m.v - p[i]) * m.nn) < 0: m.f = m.f[:, ::-1]; m.nn = -m.nn
    return m
def conv(kind, a, b, p):
    """points in the space of place a -> the space of place b (animal at rest)"""
    s_ = open(os.path.join(_here, '..', '..', 'src', 'gfx', '66-wear.js')).read(); ln_ = re.search(r'^\s+%s: \{ hat.*$' % kind, s_, re.M).group(0); o = A(p, float)
    for pl, inv in ((a, 0), (b, 1)):
        q = [float(x) for x in re.search(dict(face='eyes').get(pl, pl) + r': \[([^\]]*)\]', ln_).group(1).split(',')]; t = dict(hat=-q[-1], neck=q[-1], face=-.07, back=0)[pl]; M_ = A([[1, 0, 0], [0, cos(t), -sin(t)], [0, sin(t), cos(t)]]); c = A([0, q[0], q[1]]); o = (o - c) @ M_ / q[2] if inv else o @ M_.T * q[2] + c
    return o
def around(kind, az, y, h=.05, soft=2, fur=.6, lo=.8, hi=1.6):
    """points round the neck in the space of the neck piece: az = degrees from the chest, y = height (grids)"""
    az, y = np.broadcast_arrays(A(az, float), A(y, float)); d = np.stack([sin(rad(az)), az * 0, cos(rad(az))], -1); c = np.stack([az * 0, y, az * 0], -1); r_ = skin(kind, 'neck', fur, ('ear', 'head', 'jaw'))(c, d); r_ = np.where(r_ < .4, np.nan, np.clip(r_, lo, hi)); return c + d * (calm(r_, soft) + h)[..., None]
# ---------- the little chef
def toque():
    W0, W1, RD = V(.80, .80, .86), V(.995, .99, .97), V(.90, .20, .17); n = 48; a = np.arange(n + 1) / n * 2 * pi; fold = cos(12 * a)
    pr = A([(.60, 1.13), (.665, 1.19), (.80, 1.27), (.935, 1.41), (.965, 1.57), (.89, 1.73), (.70, 1.85), (.42, 1.90), (.16, 1.875), (0, 1.86)]); P, C = [], []
    for i, (r, y) in enumerate(pr): k = [.035, .075, .085, .060, .040, .035, .045, .05, .02, 0][i]; q = r * (1 + k * fold + .05 * cos(3 * a + .7) * smooth(1.2, 1.5, y) + .035 * sin(5 * a + i * .25) * smooth(1.2, 1.5, y)); P.append(np.stack([cos(a) * q, y + .035 * sin(2 * a + 1) * smooth(1.2, 1.6, y) + 0 * a, sin(a) * q], 1)); C.append(mix(np.zeros((n + 1, 3)) + W0, W1, .5 + .5 * fold * min(1, k * 14) + .30 * (i > 2)))
    top = grid(np.stack(P), np.clip(np.stack(C), 0, 1), 'cloth', 3.4, (0, 1.4, 0), sharp=80); top.warp(lambda v: v + np.stack([.10 * smooth(1.2, 1.9, v[:, 1]), v[:, 1] * 0, -.10 * smooth(1.2, 1.9, v[:, 1])], 1))
    bn = lathe([(.585, .74), (.625, .735), (.632, .76), (.640, 1.10), (.625, 1.15), (.57, 1.15)], W1, 28, 'cloth', sharp=60); bn.uv *= 3.4; o = [top, bn]
    for y in (.795, 1.095): o.append(clean(lathe([(.634, y - .022), (.654, y - .012), (.654, y + .012), (.634, y + .022)], RD, 28, sharp=80, gloss=.25)))
    b = [clean(citrus_(.150, V(.80, .10, .07), V(1.0, .32, .18)).move(-.08, .95, .73)), clean(citrus_(.125, V(.80, .10, .07), V(1.0, .36, .20)).move(.17, .93, .71))]                                                           # two cherry tomatoes and basil, pinned to the front
    for ang, L, w in ((62, .33, .13), (108, .36, .14), (150, .28, .11), (25, .27, .10)): d = A([cos(rad(ang)), sin(rad(ang)), 0]); c = A([.04, 1.02, .665]); b.append(blade([c, c + d * L * .4 + A([0, 0, .07]), c + d * L * .8 + A([0, 0, .07]), c + d * L + A([0, 0, .02])], w, (.16, .40, .10), (.44, .72, .22), up=(0, 0, 1), n=5, fold=.3, leaf=.5, gloss=.25))
    m = join(*o, *b); m.glow += .09; return wear(m.turn(-4, 0, -7))
def citrus_(r, c0, c1): m = blob((r, r * .92, r), c1, (0, 0, 0), 1, gloss=.85); return m.paint(lambda v, n: mix(np.broadcast_to(c0, v.shape), c1, smooth(-.7, .6, n[:, 1])))
def ging(i, j, a, b): return np.where((i % 2 == 0) & (j % 2 == 0), 2, np.where((i % 2 == 0) | (j % 2 == 0), 1, 0))
def kerchief():
    RD, PK, CR = V(.86, .12, .12), V(.96, .50, .46), V(.99, .965, .92); pal = A([CR, PK, RD]); n, k = 48, 7; a = np.arange(n + 1) / n * 2 * pi; o = []
    b = np.linspace(-1, 1, k + 1); P = np.stack([np.stack([sin(a) * q, y + .035 * sin(3 * a + 1.0) * (1 - abs(x)) + a * 0, cos(a) * q], 1) for x, y, q in ((x, .235 * x, 1.045 + .115 * cos(x * pi / 2) ** .7 + .018 * cos(9 * a + x * 3)) for x in b)], 1); r = sheet(P, (1, 1, 1), 'cloth', 2.0, sharp=80)
    o.append(outward(panel(r, lambda f, m: pal[ging((f % (n * k)) // k, (f % (n * k)) % k, 0, 0)])))
    # the big corner of the cloth lies on the shoulders, where the runners behind see it
    m_, w_ = 9, 14; X, T_ = np.meshgrid(np.linspace(-1, 1, w_ + 1), np.linspace(0, 1, m_ + 1)); az = 180 + X * 62 * (1 - T_) ** .85; y = -.12 - .98 * T_ * (1 - .25 * np.abs(X)); d = np.stack([sin(rad(az)), az * 0, cos(rad(az))], -1); rr_ = skin('pig', 'neck', .6, ('ear', 'head'))(np.stack([y * 0, y, y * 0], -1), d); G = np.stack([y * 0, y, y * 0], -1) + d * (np.maximum(calm(rr_, 2), 1.12 - .02 * T_) + .055 + .022 * cos(X * 9) * T_)[..., None]
    tri = sheet(G, (1, 1, 1), 'cloth', 2.0, sharp=80); q = lambda f, m: pal[ging((f % (m_ * w_)) // w_, (f % (m_ * w_)) % w_, 0, 0)]; tri = outward(panel(tri, q), (0, .5, 0)); o.append(tri)
    kn = clean(blob((.15, .15, .12), RD, (0, -.02, 1.20), 1, .06, 3, 2)); kn.set(mat='cloth'); o.append(kn)
    for s_ in (-1, 1):
        p = line([(s_ * .05, -.03, 1.20), (s_ * .24, -.13, 1.33), (s_ * .38, -.40, 1.38), (s_ * .47, -.66, 1.32)], 8); w = A([.06, .13, .165, .18, .185, .18, .12, .015]); T = unit(np.gradient(p, axis=0)); W = unit(np.cross(T, A([s_ * .3, .25, 1]))); X = np.linspace(-1, 1, 5); g = sheet(np.stack([p + W * (w * x)[:, None] + A([0, 0, .03]) * (1 - x * x) for x in X], 1), (1, 1, 1), 'cloth', 2.0, sharp=80); o.append(outward(panel(g, lambda f, m: pal[ging((f % 28) // 4, (f % 28) % 4, 0, 0)]), (0, -.2, 0)))
    m = join(*o); m.glow += .07; return wear(m)
def pans():
    LT0, LT1 = V(.40, .21, .10), V(.68, .39, .19); o = [girth('pig', .34, .085), girth('pig', -.40, .085)]
    pot = clean(lathe([(0, -.10), (.44, -.10), (.475, -.06), (.485, .02), (.490, .56), (.515, .575), (.520, .605), (.500, .620), (.462, .60), (.455, .40), (0, .40)], n=26, sharp=48, gloss=.95)).paint(COPPER); polish(pot); ins = (np.hypot(pot.v[:, 0], pot.v[:, 2]) < .47) & (pot.v[:, 1] > .3); pot.c[ins] = (.52, .44, .38); pot.move(0, .05, .02); o.append(pot); o.append(clean(lathe([(.488, .40), (.505, .405), (.505, .445), (.488, .45)], n=26, sharp=60, gloss=.95)).paint(COPPER).move(0, .05, .02))
    for s_ in (-1, 1):
        o.append(clean(pipe([(s_ * .48, .47, -.15), (s_ * .60, .49, -.13), (s_ * .66, .50, .02), (s_ * .60, .49, .17), (s_ * .48, .47, .19)], [.030, .032, .034, .032, .030], 7, 9, gloss=.95)).paint(BRASS)); o += [knob(.045, (s_ * .485, .47, z), n=0) for z in (-.15, .19)]
    # a frying pan with an egg looks back at the runners behind
    pan = clean(lathe([(0, 0), (.40, 0), (.455, .025), (.525, .125), (.545, .130), (.540, .150), (.505, .145), (.430, .050), (.38, .035), (0, .030)], n=28, sharp=50, gloss=.35)).paint(IRON); h = join(clean(pipe([(0, .10, .50), (0, .155, .68), (0, .17, .80)], [.050, .040, .045], 6, 4, gloss=.7, flat=.6, side=UP)).paint(IRON), pipe([(0, .165, .76), (0, .19, .98), (0, .175, 1.20)], [.056, .068, .058], 8, 6, (.60, .33, .15), (.80, .50, .26), flat=.7, side=UP, gloss=.35), knob(.024, (0, .235, .90), n=0), knob(.024, (0, .225, 1.09), n=0))
    g = np.arange(24) / 24 * 2 * pi; er = .305 * (1 + .13 * cos(3 * g + .6) + .08 * cos(5 * g + 2)); q = np.stack([cos(g) * er, sin(g) * er], 1); egg = clean(rings([(q, .034), (q * .97, .062), (q * .80, .075), (q * .45, .085)], [V(.93, .80, .60), V(.985, .96, .90), V(1, .99, .97), V(1, .99, .97)], (.09, V(1, .99, .97)), gloss=.75, sharp=80)).turn(-90, 0, 0); yk = clean(blob((.142, .095, .142), (1.0, .66, .08), (.03, .095, .02), 2, gloss=1.0)).paint(lambda v, n: mix(np.broadcast_to(V(.98, .52, .03), v.shape), V(1.0, .78, .18), smooth(-.1, .9, n[:, 1]))); yk.glow += .14; egg.glow += .10
    p = join(pan, h.turn(0, 142, 0), egg, yk).turn(-74, 0, 0).move(.02, .50, -.60); p.nn = None if False else p.nn; o.append(p)
    # what looks out of the pot: whisk, ladle, wooden spoon, a leek
    wh = [clean(pipe([(0, 0, 0), (0, .34, 0)], [.040, .036], 7, 3, gloss=.95)).paint(STEEL), knob(.043, (0, .35, 0), STEEL, 0)]
    for k in range(4): d = A([cos(k * pi / 4), 0, sin(k * pi / 4)]); wh.append(clean(tube(line([d * .025 + UP * .33, d * .15 + UP * .56, d * .165 + UP * .74, UP * .86, -d * .165 + UP * .74, -d * .15 + UP * .56, -d * .025 + UP * .33], 11), .015, n=3, caps=False, gloss=.95, sharp=89)).paint(STEEL))
    o.append(join(*wh).turn(8, 30, -20).move(.20, .52, -.04))
    ld = join(clean(pipe([(0, 0, 0), (0, .45, 0), (0, .80, .02), (0, .90, .06)], [.028, .028, .026, .024], 6, 7, gloss=.95)).paint(STEEL), clean(lathe([(0, -.15), (.09, -.13), (.150, -.06), (.170, .02), (.155, .02), (.13, -.05), (.07, -.10), (0, -.11)], n=14, sharp=70, gloss=.95)).paint(STEEL).turn(24, 0, 0).move(0, .93, .17)); o.append(ld.turn(-6, 200, 24).move(-.18, .50, .02))
    sp = pipe([(0, 0, 0), (0, .55, 0), (0, .68, 0)], [.030, .032, .05], 6, 5, (.66, .42, .20), (.86, .62, .34), mat='wood'); sb = blob((.125, .17, .045), (.88, .64, .36), (0, .80, 0), 2, mat='wood'); o.append(join(sp, sb).turn(4, 15, 4).move(.0, .50, .14))
    for i, (x, y, dz) in enumerate(((-.30, .36, .10), (-.12, .50, .22), (.10, .42, .28))): o.append(blade([(-.02 + x * .15, .42, .22), (x * .5, .80, .25), (x * 1.1, .72 + y * .75, .25 + dz * .6), (x * 1.9, .60 + y * .8, .25 + dz * 1.3)], .085, (.62, .78, .34), (.20, .48, .18), up=(0, .2, -1), n=6, fold=.4, prof=lambda t: (1 - t ** 3) * .9 + .02, leaf=.4))
    for z in (.34, -.40):                                                                  # leather loops hold the pot
        for s_ in (-1, 1): o.append(clean(band(line([(s_ * .66, -.17, z), (s_ * .57, .03, z * .75), (s_ * .505, .25, z * .42)], 5), (0, 0, 1), .080, LT0, LT1, .01, n=3, gloss=.35)))
    o.append(clean(lathe([(.492, .20), (.508, .20), (.512, .25), (.508, .30), (.492, .30)], LT1, 26, gloss=.35, sharp=80)).move(0, .05, .02)); m = join(*o); m.glow += .07; return wear(m)
# ---------- the sky pilot
def helm():
    L0, L1, FUR0, FUR1 = V(.36, .18, .085), V(.62, .34, .16), V(.88, .78, .62), V(.995, .95, .86); K = 'pig'; n = 40; az = np.arange(n + 1) / n * 360
    fl = lambda a: np.exp(-np.abs((np.abs((a + 180) % 360 - 180) - 98) / 23.0) ** 3); low = lambda a: 31 - 13 * smooth(60, 150, np.abs((a + 180) % 360 - 180)) - 47 * fl(a)
    E = A([0, .04, .16, .30, .46, .64, .82, 1.0]); el = low(az)[None] + (90 - low(az)[None]) * E[:, None]; P = head(K, az[None], el, .055, 3, False); P[:, -1] = P[:, 0]; P[-1] = P[-1].mean(0); C = np.zeros(P.shape) + mix(np.zeros(P.shape) + L0, L1, np.repeat(smooth(0, .5, E)[:, None], n + 1, 1)); m = grid(P, C, 'plaster', 1.6, sharp=80, gloss=.30); m.vary(.22, 2.6, 4); o = [m]; N = -normals(P); N = N * np.sign(np.sum(N * P, -1, keepdims=True))
    e = P[0]; o.append(curls(e * 1.02, .088, FUR0, FUR1, 6, 3))
    for s_ in (-1, 1):                                                                     # two seams from the forehead to the neck, a ring of leather where the ear comes through
        g = np.linspace(-1, 1, 13); d = np.stack([s_ * (.36 - .06 * g * g), 1.0 - np.abs(g) ** 2.2 * np.where(g < 0, .30, .52), -g * np.where(g < 0, .82, .98)], 1); az_ = np.degrees(np.arctan2(d[:, 0], d[:, 2])); el_ = np.degrees(np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2]))); pp = head(K, az_[None], el_[None], .066, 0)[0]; pp = line(pp[::2], 17); o.append(clean(tube(pp, .022, L0 * .9, 4, caps=False, gloss=.3, sharp=89)))
        for off in (-.055, .055): o.append(sew(pp + A([off, 0, 0]), unit(pp), w=.011, L=.06, gap=.055, h=.010))
    # goggles pushed up on the forehead
    gz = []
    for s_ in (-1, 1):
        c = head(K, A([[s_ * 27.]]), A([[58.]]), .10, 0)[0, 0]; nn = unit(c + A([0, .05, .35])); a = np.arange(20) / 20 * 2 * pi; q = np.stack([cos(a) * .265, sin(a) * .225], 1); b = clean(rings([(q * 1.10, -.07), (q * 1.14, .02), (q * 1.08, .075), (q * .90, .085), (q * .86, .055)], [GOLD] * 5, gloss=.95, sharp=55)).paint(BRASS); b.glow += .12
        gl = clean(rings([(q * .88, .058), (q * .55, .085)], [V(.12, .42, .52), V(.28, .68, .74)], (.095, V(.42, .80, .82)), gloss=1.0, sharp=89)); st = clean(rings([(np.stack([cos(a) * .035 - .10, sin(a) * .085 + .05], 1), .090)], [V(.92, 1, 1)], (.096, V(.95, 1, 1)), gloss=1)); st.glow += .3; g = join(b, gl, st); g.solid(); T = S.frame(nn); T = T if T[1, 1] > 0 else T * A([-1, -1, 1]); g.v = g.v @ T.T + c; g.nn = g.nn @ T.T; gz.append((c, g))
    o += [g for _, g in gz]; c0, c1 = gz[0][0], gz[1][0]; o.append(clean(pipe([c0 + A([.20, .05, .03]), (c0 + c1) / 2 + A([0, .03, .07]), c1 + A([-.20, .05, .03])], [.040, .036, .040], 6, 5, gloss=.95)).paint(BRASS)); a = np.concatenate([np.linspace(46, 314, 25)]); el_ = 52 - 14 * smooth(40, 150, np.abs((a + 180) % 360 - 180)); sp = np.stack([head(K, a[None], (el_ + d)[None], .072, 0)[0] for d in (-5, 0, 5)], 1); sb = grid(sp, A([DARK, DARK * 1.6, DARK]) * np.ones((25, 1, 1)), sharp=80, gloss=.35); o.append(clean(sb)); pb = sp[12, 1]; o.append(buckle(pb * 1.02, unit(pb), .19, .19))
    for s_ in (-1, 1): p = head(K, A([[s_ * 97.]]), A([[-8.]]), .075, 0)[0, 0]; o.append(knob(.055, p, flat=1)); 
    m = join(*o); m.glow += .06; return wear(m)
def silk():
    W0, W1 = V(.66, .70, .84), V(.995, .985, .96); n = 44; a = np.arange(n + 1) / n * 2 * pi; k = 11; b = np.linspace(-150, 150, k); P, C = [], []
    for i in range(k): fo = cos(rad(b[i]) * 4 + 1.5 * sin(a * 2) + 2 * a); q = 1.075 + .115 * cos(rad(b[i])) * (1 + .5 * fo); P.append(np.stack([sin(a) * q, .235 * sin(rad(b[i])) * (1 + .16 * cos(3 * a + 1)) + .04 * sin(2 * a), cos(a) * q], 1)); C.append(mix(np.zeros((n + 1, 3)) + W0, W1, .5 + .5 * fo))
    o = [grid(np.stack(P), np.stack(C), sharp=89, gloss=.42)]; o[0].nn = None; o[0].solid(); o[0] = clean(outward(o[0])); 
    at = lambda L: [A([-.42, .0, -1.12]) + world('pig', 'neck', *q) for q in L]
    for i, (p, w0) in enumerate(((at([(0, 0, 0), (-.14, .24, .22), (-.36, .50, .56), (-.64, .70, .94), (-.90, .98, 1.26), (-1.24, 1.10, 1.60)]), .29), (at([(-.10, -.02, 0), (-.42, -.10, .24), (-.80, -.26, .56), (-1.12, -.34, .96), (-1.42, -.46, 1.36)]), .26))):
        m_ = 24; p = line(p, m_); t = np.linspace(0, 1, m_); T = unit(np.gradient(p, axis=0)); X = np.linspace(-1, 1, 7); N0 = unit(world('pig', 'neck', -.45 if i else .25, 1, .25 if i else .9)); W = unit(np.cross(T, N0)); N = np.cross(W, T); w = w0 * (.50 + .50 * smooth(0, .4, t)); f = .045 * cos(X[None] * 6 + t[:, None] * 3 + i) * (1 - .4 * t[:, None]) * (1 - .7 * X[None] ** 4); G = p[:, None] + W[:, None] * (X[None] * w[:, None])[..., None] + N[:, None] * f[..., None]; c = mix(np.zeros(G.shape) + W0, W1, .5 + f / .09); m = clean(sheet(G, c, sharp=89, gloss=.42)); m.leaf += .35; e = G[-1]; ee = np.stack([np.interp(np.linspace(0, 6, 18), np.arange(7), e[:, j]) for j in range(3)], 1); fr = fluff(ee, np.zeros((18, 3)) + T[-1], .12, .055, W0, W1, wild=.08, seed=i, soft=.4); fr.nn = np.zeros_like(fr.v) + N[-1].astype(F); g0 = p[0]; sw = lambda v, g0=g0: .42 * np.clip(np.linalg.norm(v - g0, axis=1) / 2.0, 0, 1) ** 1.6; o += [m.swayby(sw), fr.swayby(sw)]
        ln2 = clean(sheet(np.stack([G[-3] + N[-3] * .012, G[-2] + N[-2] * .012]), (.93, .30, .24), sharp=89, gloss=.4)); o.append(ln2.swayby(sw))
    kn = clean(blob((.21, .20, .17), W1, (-.46, .01, -1.12), 2, .10, 3, 4, gloss=.4)); o.append(kn); m = join(*o); m.glow += .08; return wear(m)
def prop():
    RD, CR = V(.90, .16, .13), V(.99, .95, .85); o = [girth('pig', .40, .085), girth('pig', -.28, .085)]; ax = lambda m: m.turn(-90, 0, 0)                      # +Y of a turned thing now looks to -Z
    body = lathe([(0, -.62), (.12, -.61), (.27, -.54), (.375, -.40), (.425, -.20), (.435, -.05), (.435, .22), (.435, .30), (.425, .36), (.36, .385), (.33, .30), (0, .30)], (1, 1, 1), 26, sharp=50, gloss=.90); body = clean(panel(body, lambda f, m: np.where(((m[:, 1] > -.05) & (m[:, 1] < .22))[:, None], CR, np.where((m[:, 1] >= .295)[:, None] & (np.hypot(m[:, 0], m[:, 2]) < .35)[:, None], V(.20, .19, .21), RD)))); o.append(ax(body).move(0, .50, .02))
    pw = paw(.25, .016, RD, n=(10, 7), gloss=.8)
    for s_ in (-1, 1): q = pw.copy().turn(0, s_ * 90, 0).move(s_ * .436, .50, -.065); o.append(q)
    rg = clean(lathe([(.425, .335), (.455, .345), (.462, .375), (.440, .400), (.40, .400), (.385, .37)], n=26, sharp=70, gloss=.95)).paint(BRASS); o.append(ax(rg).move(0, .50, .02))
    for k in range(7):                                                                    # the cylinders of the engine look out of the ring
        g = k / 7 * 2 * pi + pi / 2; o.append(clean(pipe([(cos(g) * .15, .50 + sin(g) * .15, -.33), (cos(g) * .325, .50 + sin(g) * .325, -.33)], [.070, .078], 7, 3, gloss=.95)).paint(STEEL))
    for s_ in (-1, 1): o.append(clean(pipe([(s_ * .20, .30, -.20), (s_ * .40, .16, -.28), (s_ * .50, .14, -.50), (s_ * .54, .20, -.72)], [.050, .058, .060, .066], 8, 7, gloss=.95)).paint(COPPER)); o.append(clean(dot(.050, (.12, .09, .08), (s_ * .546, .213, -.748), (s_ * .1, .2, -1), 8, rise=.02)))
    m_ = 15; t = np.linspace(0, 1, m_); blades = []
    for s_ in (0, 180):                                                                   # a carved propeller of light and dark wood, brass on its tips
        r = .02 + t * 1.10; w = .115 + .085 * sin(pi * np.clip(t * .95 + .05, 0, 1)) ** 1.0 - .02 * t; w = w * np.sqrt(np.clip(1 - ((t - .86) / .14).clip(0) ** 2, .02, 1)); tw = rad(52 - 36 * t); X = np.linspace(-1, 1, 6); th = .055 * (1 - .6 * t); ring_ = [(x, (1 - x * x) ** .5) for x in X] + [(x, -.35 * (1 - x * x) ** .5) for x in X[::-1][1:]]; G = np.stack([np.stack([w * x * cos(tw) - th * h * sin(tw), r, w * x * sin(tw) + th * h * cos(tw)], 1) for x, h in ring_], 1); b = sheet(G, (1, 1, 1), 'wood', 2.2, sharp=75, gloss=.55); b = outward(b, (0, .6, 0)); nc = len(ring_) - 1; D0, D1 = V(.50, .26, .11), V(.86, .56, .28); b = panel(b, lambda f, q: np.where(((f % ((m_ - 1) * nc)) // nc >= m_ - 4)[:, None], V(1.0, .74, .28), np.where((((f % ((m_ - 1) * nc)) % nc) % 3 == 1)[:, None], D0, D1))); blades.append(b.turn(0, 0, s_))
    pr = join(*blades, clean(ax(lathe([(.12, -.07), (.135, -.03), (.13, .04), (0, .05)], (.7, .42, .2), 16, gloss=.5, sharp=50))), clean(ax(lathe([(.135, .03), (.150, .05), (.128, .15), (.075, .235), (0, .27)], RD, 16, gloss=.95, sharp=60))), clean(ax(lathe([(.138, .02), (.160, .03), (.160, .055), (.138, .065)], n=16, gloss=.95, sharp=70))).paint(BRASS)); o.append(pr.turn(0, 0, 68).move(0, .50, -.56))
    for z in (.40, -.28):
        for s_ in (-1, 1): o.append(clean(band(line([(s_ * .62, -.15, z), (s_ * .56, .08, z), (s_ * .42, .42, z)], 5), (0, 0, 1), .070, V(.40, .21, .10), V(.68, .39, .19), .01, n=3, gloss=.35)))
        f = np.linspace(-.1, pi + .1, 13); o.append(clean(band(np.stack([cos(f) * .448, .50 + sin(f) * .448, f * 0 + z], 1), (0, 0, 1), .070, V(.40, .21, .10), V(.68, .39, .19), .006, n=3, gloss=.35)))
    o.append(clean(rcube(.80, .20, .82, .08, 1, V(.52, .28, .13), gloss=.35)).move(0, -.08, .06)); m = join(*o); m.glow += .07; return wear(m)
PROPS = dict(pig_toque=toque, pig_kerchief=kerchief, pig_pans=pans, pig_helm=helm, pig_silk=silk, pig_prop=prop)
# ---------- the third set: the lucky pig. Its helpers also serve the third sets of wear_shiba, wear_corgi, wear_cat and wear_bunny
from wear_calf import Body, face, strap, hang, rays, star5
from wear_fox import cells, turned, gemstone, ball_
_PN, _PB = Body('pig', .556, .312, .212, 1.02), Body('pig', .722, -.03, .205)
def gilt(m, c=GOLD, dark=.66, amt=.0, glow=.12): m = clean(m).paint(metal(c, dark)); m = polish(m, amt) if amt else m; m.glow += glow; return m
def loop3(pr, c, n=18, **k):
    """a cord round a hat: three-sided, pr = (radius, height, how thick)"""
    r, y, w = pr; return lathe([(r, y - w), (r + w * 1.5, y), (r, y + w)], c, n, sharp=89, **k)
def glint(r, m, d, c=(0, 0, 0), h=.012):
    """a small four-pointed sparkle on the skin of m, seen from c along d"""
    m.solid(); d = unit(A(d, float)); i = np.argmax(unit(m.v - A(c)) @ d); p, nn = m.v[i], unit(m.nn[i]); T = S.frame(nn); a = np.arange(8) / 8 * 2 * pi; q = np.where(np.arange(8) % 2, .20, 1.0) * r * np.where(np.arange(8) % 4 == 0, .72, 1); v = np.concatenate([np.stack([cos(a) * q, sin(a) * q, a * 0], 1), [[0, 0, r * .10]]]) @ T.T + p + nn * h; return Mesh(v, [(i, (i + 1) % 8, 8) for i in range(8)], (1, .99, .90), nn=np.zeros((9, 3)) + nn, gloss=.9, glow=.80)
def holed(r, two=False, h=.15, k=12, c=(.99, .71, .20)):
    """an old coin with a square hole, looks to +Z (two = its back as well)"""
    a = pi / 4 + np.arange(k) / k * 2 * pi; q = np.stack([cos(a), sin(a)], 1) * r; sq = q / np.abs(q / r).max(1)[:, None]; c = V(*c); D, M_, H_ = c * V(.66, .50, .36), c * V(.88, .76, .56), np.minimum(c * 1.10 + V(0, .08, .14), 1); f = [(q, 0), (q * .94, h * r), (sq * .46, h * r * .55), (sq * .28, h * r)]; C = [D, H_, M_, H_]
    if two: f = [(sq * .36, -h * r), (q, -h * r), (q, h * r), (sq * .36, h * r)]; C = [D * .85, H_, H_, D * .85]
    m = clean(rings(f, C, gloss=.95, sharp=45)).solid(); m.glow += .14; return m
def onpot(m, prof, az, s0, h=.0):
    """lays a flat relief that looks to +Z on a turned pot: prof = its outline from bottom to top, az = degrees from the front, s0 = way along the outline of its middle"""
    m.solid(); q = line(A(prof, float), 60); s = np.concatenate([[0], np.cumsum(np.linalg.norm(q[1:] - q[:-1], axis=1))]); T = unit(np.gradient(q, axis=0)); g = lambda x, a: np.interp(x, s, a); x = s0 + m.v[:, 1]; r, y, nr, ny = g(x, q[:, 0]), g(x, q[:, 1]), g(x, T[:, 1]), -g(x, T[:, 0]); f = rad(az) + m.v[:, 0] / np.maximum(r, .25); H = m.v[:, 2] + h; R_ = r + nr * H; m.v = np.stack([sin(f) * R_, y + ny * H, cos(f) * R_], 1).astype(F); m.nn = unit(np.stack([sin(f) * nr, ny, cos(f) * nr], 1)).astype(F); return m
def ribb(p, w, c, z=0.0, k=2):
    """a flat ribbon along the line p (n, 2) in the XY plane, looks to +Z"""
    p = A(p, float); T = unit(np.gradient(p, axis=0)); N = np.stack([-T[:, 1], T[:, 0]], 1); w = (np.zeros(len(p)) + w)[:, None]; P = np.stack([np.concatenate([p + N * w * x, np.zeros((len(p), 1)) + z + (.35 * w * (1 - abs(x)) if k > 2 else 0 * w)], 1) for x in np.linspace(-1, 1, k)], 1); m = clean(sheet(P, c, gloss=.7, sharp=80)).solid()
    if m.nn[:, 2].mean() < 0: m.f = m.f[:, ::-1]; m.nn = -m.nn
    return m
def braid(p, r, cols, turns, **k):
    """a closed cord of strands wound round each other: as many sides as colours, each strand keeps its own clear colour"""
    p = A(p, float); m, n = len(p), len(cols); T = np.gradient(p, axis=0); T[0] = T[-1] = p[1] - p[-2]; T = unit(T); X = unit((p - p[:-1].mean(0)) - T * np.sum((p - p[:-1].mean(0)) * T, 1, keepdims=True)); Y = np.cross(T, X); a = np.arange(n + 1) / n * 2 * pi + np.arange(m)[:, None] / (m - 1) * 2 * pi * turns; k.setdefault('sharp', 62)
    return clean(_tubeout(cells(p[:, None] + (X[:, None] * cos(a)[..., None] + Y[:, None] * sin(a)[..., None]) * r, np.zeros((m - 1, 1, 1)) + A([list(c) for c in cols], float)[None], None, mat='plain', **k), p))
def cloudlet(s_, c=GOLD1, w=.050, n=8, tn=1.15):
    """a lucky cloud: three curls on a long wisp, s_ = size"""
    def curl_(x, y, r, a0, d): t = np.linspace(0, 1, n); R_ = r * (1 - .80 * t); a = rad(a0) + d * 2 * pi * tn * t; return np.stack([x + cos(a) * R_, y + sin(a) * R_], 1)
    o = [ribb(curl_(-.30, .04, .25, 270, -1) * s_, w * s_, c), ribb(curl_(.32, .04, .25, 270, 1) * s_, w * s_, c), ribb(curl_(.0, .30, .28, 200, -1) * s_, w * s_, c, .006), ribb(line([(-.84, -.10), (-.62, -.25), (-.30, -.22), (.30, -.22), (.62, -.25), (.84, -.10)], 9) * s_, w * s_ * A([.3, .8, 1, 1, 1, 1, 1, .8, .3]), c, .003)]; return join(*o)
def casque(r, c, ear, low, color, dots=120, m_=32, hn=12, **kw):
    """a round helmet: radius r round c, open below the line low(azimuth in degrees), with an oval hole for each ear: ear = (its direction, the direction of its long side, half angles along and across) for the left one. Gives the shell, the line of its border and the lines of both holes (points)"""
    from scipy.spatial import ConvexHull
    c = A(c, float); az = np.arange(1441) / 4 - 180; L = ball_(az, low(az), 1.0); d = np.concatenate([[0], np.cumsum(np.linalg.norm(L[1:] - L[:-1], axis=1))]); L = unit(np.stack([np.interp(np.linspace(0, d[-1], m_ + 1), d, L[:, i]) for i in range(3)], 1)); t = np.arange(hn + 1) / hn * 2 * pi; H, E = [], []
    for s_ in (1, -1): e, x = unit(A(ear[0], float)) * [s_, 1, 1], A(ear[1], float) * [s_, 1, 1]; x = unit(x - e * (x @ e)); y = np.cross(e, x); E.append((e, x, y)); H.append(unit(e + x * np.tan(rad(ear[2] * cos(t)))[:, None] + y * np.tan(rad(ear[3] * sin(t)))[:, None]))
    def inside(q):
        g = np.degrees(np.arcsin(np.clip(q[:, 1], -1, 1))) > low(np.degrees(np.arctan2(q[:, 0], q[:, 2])))
        for e, x, y in E: g &= (q @ e < 0) | ((np.degrees(np.arctan2(q @ x, q @ e)) / ear[2]) ** 2 + (np.degrees(np.arctan2(q @ y, q @ e)) / ear[3]) ** 2 > .93)
        return g
    i = np.arange(dots) + .5; ph = np.arccos(1 - 2 * i / dots); th = pi * (1 + 5 ** .5) * i; F_ = np.stack([cos(th) * sin(ph), cos(ph), sin(th) * sin(ph)], 1); B = np.concatenate([L[:-1]] + [h[:-1] for h in H]); F_ = F_[np.min(np.linalg.norm(F_[:, None] - B[None], axis=2), 1) > .15]; q = np.concatenate([B, F_]); f = ConvexHull(q).simplices; n = np.cross(q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]]); f = np.where((np.sum(n * q[f].mean(1), 1) > 0)[:, None], f, f[:, ::-1]); f = f[inside(unit(q[f].mean(1)))]
    m = Mesh(c + q * r, f, (1, 1, 1), nn=q, **kw); m.c = np.clip(color(m.v, m.nn), 0, 1).astype(F); return clean(m), c + L * r, [c + h * r for h in H]
def tilted(r, y0, k):
    """the border of a helmet cut by a sloping plane y = y0 + k * z: low(azimuth) for casque"""
    def low(az):
        z = cos(rad(np.asarray(az, float))); e = z * 0 + .2
        for _ in range(12): e = np.arcsin(np.clip((y0 + k * r * cos(e) * z) / r, -.99, .99))
        return np.degrees(e)
    return low
def box6(w, h, d, c, c1=None, **k):
    """a plain box standing on the origin, 12 triangles; c1 = colour of its top"""
    x, z = w / 2, d / 2; v = A([(-x, 0, z), (x, 0, z), (x, h, z), (-x, h, z), (-x, 0, -z), (x, 0, -z), (x, h, -z), (-x, h, -z)], float); f = [(0, 1, 2), (0, 2, 3), (5, 4, 7), (5, 7, 6), (1, 5, 6), (1, 6, 2), (4, 0, 3), (4, 3, 7), (3, 2, 6), (3, 6, 7), (4, 5, 1), (4, 1, 0)]; k.setdefault('sharp', 30); m = clean(Mesh(v, f, c, **k))
    if c1 is not None: m.paint(lambda v, n: mix(np.broadcast_to(A(c, float), v.shape), A(c1, float), np.clip(v[:, 1] / h, 0, 1)))
    return m.solid()
def socle(kind, x, y0, z0, z1, c, n=7, **k):
    """fills the room between the flat bottom of a load (half width x, height y0, from z0 to z1) and the round back under it"""
    f = np.linspace(-1, 1, n); X = f * x; o = []
    for z in (z0, z1): r = skin(kind, 'back', .3, ('tail', 'ear', 'head', 'farm', 'fleg'))(np.stack([X, X * 0 - 1, X * 0 + z], 1), np.stack([X * 0, X * 0 + 1, X * 0], 1)); o.append(np.stack([X, np.minimum(np.nan_to_num(r, nan=.6) - 1 - .03, y0 - .02), X * 0 + z], 1))
    up = [np.stack([X * 1.0, X * 0 + y0, X * 0 + z], 1) for z in (z0, z1)]; ring_ = lambda a, b: np.concatenate([a, b[::-1], a[:1]]); m = clean(sheet(np.stack([ring_(*o), ring_(*up)]), c, sharp=50, **k)).solid(); return face(m, (0, y0 - .1, (z0 + z1) / 2))
def ingot():
    RD0, RD1, JA = V(.46, .015, .05), V(.88, .07, .10), V(.10, .62, .42); n = 18; o = []
    b = clean(lathe([(.60, .69), (.665, .72), (.705, .84), (.70, .98), (.635, 1.09), (.50, 1.12), (0, 1.02)], RD1, n, sharp=80, gloss=.2)); b.paint(lambda v, nn: mix(np.broadcast_to(RD0, v.shape), RD1, smooth(-.5, .75, nn[:, 1] + .45 * cos(np.arctan2(v[:, 0], v[:, 2]) * 9)))); o.append(b); o += [gilt(loop3(q, GOLD, n, gloss=.95)) for q in ((.672, .735, .036), (.668, 1.065, .034))]
    m_ = 22; a = np.arange(m_ + 1) / m_ * 2 * pi; c, s_ = cos(a), sin(a); k = np.abs(c) ** 2.3; L = [(0, 0, 0, 0), (.42, .30, 0, 0), (.60, .39, .07, .02), (.86, .50, .26, .10), (1.03, .55, .45, .31), (1.10, .55, .56, .47), (1.07, .50, .62, .52), (.95, .44, .57, .42), (.68, .40, .46, .13), (.50, .385, .44, 0), (.475, .365, .62, 0), (.34, .26, .83, 0), (0, 0, .91, 0)]
    g = grid(np.stack([np.stack([c * x, y + h * k, s_ * z], 1) for x, z, y, h in L]) * 1.08, GOLD, about=(0, .40, 0), sharp=62, gloss=1.0); g = gilt(g, GOLD, .62, .20, .10); o += [glint(r, g, d, q) for r, d, q in ((.20, (-.45, .75, .60), (0, .62, 0)), (.15, (1, .30, .42), (.7, .60, 0)), (.20, (.50, .72, -.62), (0, .62, 0)), (.15, (-1, .25, -.5), (-.7, .60, 0)))]; [x.move(0, 1.045, -.02) for x in o[3:]]; o.append(g.move(0, 1.045, -.02))
    for f in (0, 180): e = A([sin(rad(f)), .06, cos(rad(f))]); q = e * .712 + UP * .86; o += [gilt(dot(.165, GOLD, q, e, 9, .95, .22), glow=.14), clean(dot(.112, JA, q + e * .025, e, 9, 1.0, .55))]; o[-1].glow += .18
    for f in (38, 76, 104, 142, 218, 256, 284, 322): e = A([sin(rad(f)), .05, cos(rad(f))]); o.append(gilt(dot(.055, GOLD, e * .708 + UP * .88, e, 5, .95, .8)))
    m = join(*o); m.glow += .05; return wear(m.turn(-4, 0, -5))
def knot():
    RD0, RD1, JA = V(.60, .02, .05), V(.95, .10, .11), V(.10, .62, .42); n = 30; a = np.linspace(0, 360, n + 1); p = around('pig', a[None], np.full((1, n + 1), -.03), .062, 3)[0]; p[-1] = p[0]; o = [braid(p, .104, [RD1, V(.70, .02, .06), RD1, V(.70, .02, .06), GOLD1], 7, gloss=.35)]
    for f, r in ((31, .30), (-31, .30), (61, .255), (-61, .255), (180, .27)):                # they hang from the cord and lie on the pig
        y = -.03 - .06 - r; c, q = (around('pig', A([[float(f)]]), A([[x]]), .07, 0)[0, 0] for x in (y, y + .15)); up = unit(q - c); e = A([sin(rad(f)), 0, cos(rad(f))]); nn = unit(e - up * (e @ up)); m = holed(r, k=10 if r > .28 else 8); T = np.stack([np.cross(up, nn), up, nn], 1); m.v = (m.v @ T.T + c).astype(F); m.nn = (m.nn @ T.T).astype(F); o.append(m); lp = c + up * (r * .62) + nn * .03; o.append(clean(tube([c + up * r * .30 + nn * .055, c + up * (r * .75) + nn * .075, c + up * (r + .10) + nn * .03], .032, RD1, 3, caps=False)))
    k = 4; g = []; s_ = .30 / k * 2; at = lambda i, j: A([(i - j) * s_ * .7071, (i + j - k) * s_ * .7071])      # the woven diamond: strands go over and under
    for i in range(k):
        for j in range(k):
            q = A([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]); m_ = q.mean(0); w = (i + j) % 2; lo = [(*x, .045) for x in m_ + (q - m_) * .97]; e0, e1 = (q[0] + q[3]) / 2, (q[1] + q[2]) / 2
            if w: e0, e1 = (q[0] + q[1]) / 2, (q[2] + q[3]) / 2
            t0, t1 = (*(m_ + (e0 - m_) * .72), .10), (*(m_ + (e1 - m_) * .72), .10); f = [(0, 1, 5), (0, 5, 4), (1, 2, 5), (2, 3, 4), (2, 4, 5), (3, 0, 4)] if not w else [(1, 2, 5), (1, 5, 4), (0, 1, 4), (2, 3, 5), (3, 0, 4), (3, 4, 5)]; g.append(face(clean(Mesh(lo + [t0, t1], f, RD1 * V(.96, .9, .9) if w else RD1 * V(.74, .5, .6), sharp=50, gloss=.06)), (*m_, -.3)))
    d = .30 * 1.4142; o_ = lambda x, y, r, a0, z=.06: ribb(np.stack([x + cos(rad(np.linspace(a0 - 128, a0 + 128, 7))) * r, y + sin(rad(np.linspace(a0 - 128, a0 + 128, 7))) * r], 1), .030, RD1, z, 3)
    for sx in (-1, 1): g += [o_(sx * d * u, sy * d * (1 - u) * 1.0, .085, np.degrees(np.arctan2(sy, sx)) + (0 if u < .9 else -45 * sy * sx * 0)) for u, sy in ((.30, 1), (.70, 1), (.30, -1), (.70, -1))] + [o_(sx * (d + .055), 0, .105, 0 if sx > 0 else 180)]
    g += [gilt(blob(.062, GOLD, (0, d + .05, .05), 0, sharp=180, gloss=.95)), clean(blob((.085, .070, .085), JA, (0, -d - .07, .05), 0, sharp=180, gloss=1.0)), tassel((0, -d - .12, .05), (0, -1, 0), .34, .105, RD0, RD1, 6)]; g[-2].glow += .16; h = _PN.out(p[0]); kn = join(*g).move(0, -d - .09, .05).scale(.82); kn.swayby(lambda v: .05 * np.clip(-v[:, 1] - .3, 0, 1)); o.append(hang(kn, _PN, h[1], h[2])); m = join(*o); m.glow += .06; return wear(m)
def fubag():
    RD0, RD1, GO, GG = V(.52, .015, .05), V(.90, .07, .09), V(1.0, .82, .38), V(1.0, .74, .24); pr = [(0, 0), (.46, .0), (.76, .12), (.94, .38), (.96, .66), (.82, .96), (.52, 1.18), (.29, 1.30), (.28, 1.39)]; n = 16; a = np.arange(n + 1) / n * 2 * pi; P = []
    for i, (r, y) in enumerate(pr): P.append(np.stack([sin(a) * r * (1 + (.0, 0, 0, 0, 0, .025, .06, .14, .14)[i] * cos(8 * a)), y + a * 0, cos(a) * r * (1 + (.0, 0, 0, 0, 0, .025, .06, .14, .14)[i] * cos(8 * a))], 1))
    bg = sheet(np.stack(P), RD1, 'cloth', 2.7, sharp=85, gloss=.38); bg = outward(bg, (0, .6, 0)); bg.paint(lambda v, nn: mix(np.broadcast_to(RD0, v.shape), RD1, smooth(-.55, .55, nn[:, 1] + .25 * nn[:, 2] * -1))); o = [bg]; rf = []
    for r, y, k in ((.28, 1.39, .14), (.44, 1.56, .12), (.60, 1.69, .14), (.67, 1.75, .15), (.62, 1.76, .15), (.36, 1.54, .10)): rf.append(np.stack([sin(a) * r * (1 + k * cos(8 * a)), y + k * .55 * cos(8 * a + pi) * (y > 1.6), cos(a) * r * (1 + k * cos(8 * a))], 1))
    rf = clean(sheet(np.stack(rf), A([RD0, RD1, RD1, GG, GG, RD0 * .8])[:, None] * np.ones((1, n + 1, 1)), sharp=70, gloss=.4)); o.append(face(rf, (0, 1.95, 0))); o[-1].f = o[-1].f[:, ::-1]; o[-1].nn = -o[-1].nn
    for az, k, s0, q in ((180, .92, 1.16, 13), (68, .72, 1.26, 8), (-68, .72, 1.26, 8)): c = onpot(cloudlet(k, n=q), pr, az, s0, .022); c.gloss[:] = .8; c.glow += .16; o.append(c)
    cd = twine(np.stack([sin(a[::1]) * .36, 1.34 + a * 0, cos(a[::1]) * .36], 1), .085, [GO, GOLD * V(.86, .72, .6)], turns=6, n=3, dark=.66, depth=.1); cd.gloss += .6; cd.glow += .10; o.append(cd)
    for s_ in (-1, 1):                                                                       # the bow of the cord with its tassels, on the side of the runners behind
        L = line([(s_ * .03, 1.33, -.45), (s_ * .28, 1.54, -.56), (s_ * .58, 1.44, -.62), (s_ * .50, 1.22, -.66), (s_ * .06, 1.29, -.48)], 9); q = clean(tube(L, .055, GO, 3, caps=False, gloss=.6, sharp=89)); q.glow += .1; o.append(q); e = A([s_ * .66, .93, -.70]); t = clean(tube(line([(s_ * .02, 1.30, -.46), (s_ * .34, 1.17, -.56), tuple(e)], 5), .042, GO, 3, caps=False, gloss=.6, sharp=89)); ts = tassel(e, (s_ * .28, -.95, -.16), .42, .115, V(.80, .42, .08), GO, 4, V(.98, .93, .80)); o += [t, ts]
    for x, y, z, r, tx, ty, tz in ((.06, 1.92, .02, .40, -6, 8, 12), (-.36, 1.72, -.12, .30, 14, 34, 40), (.38, 1.70, .10, .30, -12, -42, -30)): o.append(holed(r, True, .13).turn(0, 0, tz).turn(tx, ty, 0).move(x, y, z))
    m = join(*o).scale(.90).turn(-5, 0, 4).move(0, .0, -.32); m = join(m, strap(_PB, .52, -.09, 0, .034, GO, RD1, .020, 22, 5, gloss=.4)); m.glow += .06; return wear(m)
PROPS.update(pig_ingot=ingot, pig_knot=knot, pig_fubag=fubag)
