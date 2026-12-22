"""Snowy Christmas: firs under thick snow, strings of lights, presents, a log cabin, a market stall, penguins."""
from propkit import *
from scipy.spatial import cKDTree
R = np.random.default_rng; A = np.array; sin, cos, pi = np.sin, np.cos, np.pi
SN0, SN1 = (.665, .760, .915), (.930, .935, .945)                                         # snow: in the shade, on top
BARK = (.40, .30, .23); WOOD = (.56, .36, .22); WOOD2 = (.68, .47, .30); DARKW = (.34, .23, .16); CUT = (.88, .70, .50); IRON = (.14, .19, .20)
RED = (.80, .10, .09); CREAM = (.94, .91, .85); GOLD = (.95, .66, .20); GREEN = (.12, .40, .25); BLUE = (.15, .36, .62); PLUM = (.48, .16, .36)
ND0, ND1 = (.10, .21, .16), (.32, .56, .38)                                               # needles: inside, at the tips
BULB = [(1.0, .72, .28), (1.0, .22, .12), (.30, .90, .38), (.34, .60, 1.0)]; WARM = [(1.0, .74, .32)]
FIRE = (1.0, .55, .18)                                                                    # the light of lamps and windows (halo, linear light)
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
# ---------- helpers
def line(pts, n=12):
    """a smooth line of n points through pts"""
    p = A(pts, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 1, n); i = np.minimum(t.astype(int), len(p) - 2); u = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]; return .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (-a + 3 * b - 3 * c + d) * u ** 3)
def along(p, s):
    """points and directions at the lengths s of a line"""
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(p[1:] - p[:-1], axis=1))]); T = unit(np.gradient(p, axis=0)); g = lambda a: np.stack([np.interp(s, L, a[:, i]) for i in range(3)], -1); return g(p), unit(g(T)), L[-1]
def snowcol(v, n): return mix(np.broadcast_to(V(*SN0), v.shape), V(*SN1), smooth(-.45, .72, n[:, 1])) * (.97 + .06 * fbm(v * 2.7, 3, 5))[:, None]
def lump(r, at=(0, 0, 0), n=1, seed=0, rough=.14, cut=-.30):
    """a small soft heap of snow"""
    r = A(r, float) * np.ones(3); m = blob(tuple(r), SN1, (0, 0, 0), n, rough, 1.5, seed, sharp=110); m.v[:, 1] = np.maximum(m.v[:, 1], cut * r[1]); m.f = m.f[~(m.v[m.f][:, :, 1] <= cut * r[1] + 1e-5).all(1)]; m = m.paint(snowcol); m.leaf += F(.35); return m.move(*at)
def lowpoly(m, tris, sharp=44):
    import fast_simplification as fs
    _, i, inv = np.unique(np.round(m.v * 5000).astype(np.int64), axis=0, return_index=True, return_inverse=True); v, f = fs.simplify(m.v[i].astype(F), inv.reshape(-1)[m.f].astype(np.uint32), target_count=tris, agg=4); return Mesh(v, f, m.c[0], 'plain', sharp=sharp)
def snow_on(ms, T=.10, h=.05, up=.5, out=1, tris=400, seed=0, keep=None, vary=.6, soft=1.0, clip=None, under=False, iso=.45, leaf=.35):
    """a soft thick layer of snow on everything that looks up. T = thickness, h = fineness, out = steps it hangs over the edges, keep(x, y, z) = where it may lie, clip = half length of a wall whose copies stand side by side (flat ends)"""
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector; from scipy.ndimage import gaussian_filter, maximum_filter, map_coordinates; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from skimage.measure import marching_cubes; import fast_simplification as fs
    m = ms if isinstance(ms, Mesh) else join(*ms); m.solid(); B = BVHTree.FromPolygons([tuple(map(float, p)) for p in m.v], [tuple(map(int, t)) for t in m.f]); a, b = m.v.min(0), m.v.max(0); pad = T + h * 5; X, Z = np.arange(a[0] - pad, b[0] + pad, h), np.arange(a[2] - pad, b[2] + pad, h); H = np.full((len(X), len(Z)), -99.0); dn = Vector((0, -1, 0))
    for i, x in enumerate(X):
        for j, z in enumerate(Z):
            q = B.ray_cast(Vector((float(x), float(b[1] + 1), float(z))), dn)
            if q[0] is not None and abs(q[1].y) > up and (keep is None or keep(x, q[0].y, z)): H[i, j] = q[0].y
    if out: g = maximum_filter(H, 2 * out + 1); H = np.where(H < -90, g, H)
    xx, zz = np.meshgrid(X, Z, indexing='ij'); fr = .24 / T; nz = fbm(np.stack([xx * fr, zz * fr, xx * 0 + seed * 3.7], -1).reshape(-1, 3).astype(F), 3, seed).reshape(xx.shape); t = T * (1 + vary * (nz - .5) * 2)
    if clip: k = np.where(np.abs(X) <= clip - h * .6)[0]; H = H[np.clip(np.arange(len(X)), k[0], k[-1])]; t = t + (T - t) * smooth(clip - .45, clip - .05, np.abs(xx))
    Y = np.arange(H[H > -90].min() - T - 3 * h, H.max() + T * (1 + vary) + 5 * h, h); vol = np.clip(((H + t)[:, None, :] - Y[None, :, None]) / h + .5, 0, 1) * np.clip((Y[None, :, None] - (H - T * .5 - h)[:, None, :]) / h + .5, 0, 1); vol = gaussian_filter(vol.astype(F), max(.7, soft * T / h * .42))
    if clip: vol[np.abs(X) > clip + h * .3] = 0
    v, f, _, _ = marching_cubes(vol, iso, spacing=(h, h, h)); o0 = A([X[0], Y[0], Z[0]]); n = len(v); _, lab = connected_components(coo_matrix((np.ones(len(f)), (f[:, 0], f[:, 1])), shape=(n, n)) + coo_matrix((np.ones(len(f)), (f[:, 1], f[:, 2])), shape=(n, n)), directed=False); cnt = np.bincount(lab[f[:, 0]], minlength=lab.max() + 1); f = f[cnt[lab[f[:, 0]]] * h * h * .5 > 5 * T * T]; use = np.unique(f); new = np.full(n, -1); new[use] = np.arange(len(use)); v, f = v[use], new[f]
    tt = int(tris / (1.0 if under else .74)); v, f = fs.simplify(v.astype(F), f.astype(np.uint32), target_count=tt, agg=5) if len(f) > tt else (v, f); G = np.gradient(vol); g = -np.stack([map_coordinates(k, (v / h).T, order=1) for k in G], 1); g = unit(g).astype(F); v = (v + o0).astype(F); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); f = f if (fn * g[f].mean(1)).sum() > 0 else f[:, ::-1]; fn = unit(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]))
    if not under:
        c = v[f].mean(1); hid = np.zeros(len(f), bool)
        for i, x in enumerate(c): l, nn, _, _ = B.find_nearest(Vector(map(float, x))); hid[i] = (Vector(map(float, x)) - l).dot(nn) < 0 or (fn[i, 1] < -.2 and x[1] < .03)
        f = f[~hid]
    return Mesh(v, f, snowcol(v, g), 'plain', np.stack([v[:, 0] + v[:, 1] * .5, v[:, 2] + v[:, 1] * .5], 1), g, leaf=leaf)
def disc(p, T, r, n=8, c=CUT, out=1, mat='wood', rings=((.55, 1.04), (1.0, .84)), k0=.84, bulge=.05):
    """the cut end of a log: fits the end of a tube with n sides that runs along T. out = 1 at its far end, -1 at its near end"""
    T = unit(A(T, float)); up = A([0, 0, 1.]) if abs(T[1]) > .8 else A([0, 1., 0]); x = unit(np.cross(up, T)); y = np.cross(T, x); a = np.arange(n) / n * 2 * pi; d = x * cos(a)[:, None] + y * sin(a)[:, None]; v = [A(p, float) + T * out * r * bulge]; co = [A(c) * k0]; uv = [(0, 0)]; f = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)]
    for u, k in rings: v += list(A(p, float) + d * r * u + T * out * r * bulge * (1 - u)); co += [A(c) * k] * n; uv += list(np.stack([cos(a), sin(a)], 1) * r * u)
    for q in range(len(rings) - 1): f += [t for j in range(n) for a0, b0 in ((1 + q * n + j, 1 + q * n + (j + 1) % n),) for t in ((a0, a0 + n, b0 + n), (a0, b0 + n, b0))]
    f = A(f); return Mesh(v, f if out > 0 else f[:, ::-1], A(co), mat, uv, sharp=60)
def stick(a, b, r, c=BARK, n=8, ends=(1, 1), cut=CUT, k=1.0, mat='bark', rings=((.55, 1.06), (1.0, .80))):
    """a piece of round wood from a to b with light cut ends. k = how much thinner it gets"""
    a, b = A(a, float), A(b, float); T = b - a; return join(tube([a, b], [r, r * k], c, n, mat, caps=False), *[disc(p, T, q, n, cut, s, rings=rings) for e, p, q, s in ((ends[0], a, r, -1), (ends[1], b, r * k, 1)) if e])
def candy(path, r, w=.12, n=7, tilt=.85, view=(0, 0, -1), c0=RED, c1=CREAM, round_=(0, 1), m=40, gloss=.6):
    """a stick with slanting red and white stripes, w = width of a stripe, view = from where the stripes should look slanted"""
    p = line(path, m); L = along(p, [0])[2]; k = max(2, int(round(L / w))); sb = np.linspace(0, L, k + 1); a = np.arange(n + 1) / n * 2 * pi; o = []
    def ring(s, kr=1.0, push=0.0):
        P0, T0, _ = along(p, np.full(n + 1, s)); T0 = T0[0]; sd = unit(np.cross(T0, A(view, float))); fw = np.cross(sd, T0); d = sd * cos(a)[:, None] + fw * sin(a)[:, None]; P1, T1, _ = along(p, np.clip(s + tilt * r * cos(a) * (0 < s < L), 0, L)); d = unit(d - T1 * (d * T1).sum(1)[:, None]); return P1 + d * r * kr + T1 * push, unit(d * max(kr, .25) + T1 * np.sign(push) * (1 - kr) * 1.2)
    rows = [(ring(sb[i]), ring(sb[i + 1]), i) for i in range(k)] + [x for e, on in enumerate(round_) if on for g in ((1 if e else -1),) for s in ((L if e else 0),) for x in ((ring(s), ring(s, .74, g * r * .48), k * e - (1 - e)), (ring(s, .74, g * r * .48), ring(s, .02, g * r * .66), k * e - (1 - e)))]
    for (v0, n0), (v1, n1), i in rows: v = np.concatenate([v0, v1]); j = np.arange(n); f = np.concatenate([np.stack([j, j + 1, j + n + 2], 1), np.stack([j, j + n + 2, j + n + 1], 1)]); o.append(Mesh(v, f, c0 if i % 2 == 0 else c1, nn=np.concatenate([n0, n1]), gloss=gloss))
    x = join(*o); fn = np.cross(x.v[x.f[:, 1]] - x.v[x.f[:, 0]], x.v[x.f[:, 2]] - x.v[x.f[:, 0]]); bad = (fn * x.nn[x.f].mean(1)).sum(1) < 0; x.f[bad] = x.f[bad][:, ::-1]; return x
def shiny(c, k=.70):
    """painted reflections: the sky above, a dark line at the horizon, bright snow below"""
    c = V(*c)
    def f(v, n): y = n[:, 1]; t = 1 - k * .60 * np.exp(-((y + .10) / .24) ** 2) + k * .40 * smooth(.15, .85, y) + k * .15 * smooth(-.35, -.9, y); return np.clip(c * t[:, None] + k * .16 * smooth(.50, .95, y)[:, None], 0, .98)
    return f
def ball(r, c, at=(0, 0, 0), n=1, gloss=.9, k=.70): t = np.linspace(0, pi, 8); return (blob(r, c, at, n, gloss=gloss, sharp=120) if n < 4 else lathe([(sin(x) * r, -cos(x) * r) for x in t], c, n, gloss=gloss, sharp=120).move(*at)).paint(shiny(c, k))
def bauble(r, c, at=(0, 0, 0), n=1):
    """a glass ball that hangs from the point at"""
    return join(ball(r, c, (0, -r * 1.22, 0), n), lathe([(r * .27, -r * .34), (r * .27, -r * .12), (r * .10, -r * .06), (0, 0)], GOLD, 6, gloss=.8, sharp=50)).move(*at)
def octa(P, r, C, glow=1.0, long=1.3, gloss=0.0):
    """small round things of eight faces: lights, berries. P (n, 3), C = colours"""
    P = A(P, float).reshape(-1, 3); n = len(P); d = A([(1, 0, 0), (0, 0, 1), (-1, 0, 0), (0, 0, -1), (0, long, 0), (0, -long, 0)], float); f = A([(4, 1, 0), (4, 2, 1), (4, 3, 2), (4, 0, 3), (5, 0, 1), (5, 1, 2), (5, 2, 3), (5, 3, 0)]); rr = np.zeros(n) + r; C = A([C[i % len(C)] for i in range(n)]) if np.ndim(C) > 1 else np.zeros((n, 3)) + A(C); return Mesh((P[:, None] + d * rr[:, None, None]).reshape(-1, 3), (np.arange(n)[:, None, None] * 6 + f).reshape(-1, 3), np.repeat(C, 6, 0), nn=np.tile(unit(d), (n, 1)), glow=glow, gloss=gloss)
def lights(path, n, r=.036, cols=BULB, wire=14, m=30, drop=.035):
    """a string of lights: a thin wire with n bulbs"""
    p = line(path, m); L = along(p, [0])[2]; P = along(p, (np.arange(n) + .5) / n * L)[0]; return join(tube(p[np.linspace(0, m - 1, wire).astype(int)], .009, (.09, .13, .10), 3, caps=False), octa(P - [0, drop, 0], r, cols))
def bow(s=.3, c=RED, tails=1.0):
    """a ribbon bow round the origin, its front looks to -Z; s = half its width"""
    o = []; c = A(c)
    for sx in (-1, 1):
        P = line([(.05, 0, -.03), (.42, .10, -.26), (.84, .16, -.22), (1.0, .15, .02), (.80, .11, .20), (.36, .04, .13), (.05, 0, .05)], 8) * s; W = np.interp(np.arange(8), [0, 1.4, 2.4, 3.3, 4.4, 7], [.09, .29, .37, .27, .33, .09]) * s; v = np.stack([P - W[:, None] * [0, 1, 0], P + W[:, None] * [0, 1, 0]], 1).reshape(-1, 3) * [sx, 1, 1]; i = np.arange(7) * 2; f = np.concatenate([np.stack([i, i + 1, i + 3], 1), np.stack([i, i + 3, i + 2], 1)]); k = np.repeat([.66, .96, 1.12, 1.06, .88, .78, .72, .62], 2); o.append(Mesh(v, f if sx < 0 else f[:, ::-1], np.clip(c * k[:, None], 0, 1), gloss=.35, sharp=85))
        if tails: P = line([(.02, -.04, -.10), (.24, -.42, -.14), (.32, -.86, -.06), (.50, -1.20, -.12)], 4) * s * [1, tails, 1]; v = np.stack([P + A([-.15, -.05, 0]) * s, P + A([0, 0, -.05]) * s, P + A([.15, .05, 0]) * s], 1); v[-1, 1, 1] += .16 * s; v = v.reshape(-1, 3) * [sx, 1, 1]; f = A([t for r_ in range(3) for q in range(2) for a in (r_ * 3 + q,) for t in ((a, a + 1, a + 4), (a, a + 4, a + 3))]); o.append(Mesh(v, f if sx > 0 else f[:, ::-1], np.clip(c * np.repeat([.60, .92, .88, .96], 3)[:, None], 0, 1), gloss=.30, sharp=85))
    return join(*o, blob((.13 * s, .16 * s, .15 * s), tuple(np.clip(c * 1.05, 0, 1)), (0, 0, -.05 * s), 0, gloss=.4, sharp=120))
def dots(P, N, r, c, k=6):
    """flat round spots on a surface"""
    a = np.arange(k) / k * 2 * pi; o = []
    for p, n in zip(A(P, float), A(N, float)): f = S.frame(n); v = A(p) + n * .006 + (f[:, 0] * cos(a)[:, None] + f[:, 1] * sin(a)[:, None]) * r; o.append(Mesh(v, [(0, j, j + 1) for j in range(1, k - 1)], c, nn=np.tile(n, (k, 1)), gloss=.2))
    return join(*o)
def gift(w, h, d, c, rc=GOLD, b=1.0, lid=True, tails=0):
    """a wrapped present with a ribbon and a bow"""
    rw = min(w, d) * .15; bv = .025 if w > .5 else 0; y = h * 1.01 if lid else h; o = [box(w, h * (.80 if lid else 1), d, c, bv, 'plaster', gloss=.16), box(rw, y + .008, d * 1.04 + .016, rc, 0, gloss=.5), box(w * 1.04 + .016, y + .008, rw, rc, 0, gloss=.5)] + ([box(w * 1.04, h * .25, d * 1.04, tuple(np.clip(A(c) * 1.08, 0, 1)), bv, 'plaster', (0, h * .76, 0), gloss=.16)] if lid else [])
    if b: o.append(bow(min(w, d) * .46 * b, rc, tails).turn(-40, 0, 0).move(0, y + min(w, d) * .13 * b, 0))
    return join(*o)
def twigs(B, E, N, nn, c0=ND0, c1=ND1, wide=.95, bend=0.0, sway=.10, seed=0, jit=.13, ao0=.5):
    """fir twigs from B to E (n, 3): each one a card with the picture of a twig; nn = which way they are lit from"""
    q = R(seed + 77); B, E = A(B, float), A(E, float); n = len(B); D = E - B; L = np.linalg.norm(D, axis=1); m = cards((B + E) / 2, N, L, np.ones((n, 3)), 'spray', seed, up=(D / L[:, None]).astype(F), aspect=wide, bend=bend, sway=0); k = len(m.v) // n; t = np.tile(np.repeat(np.linspace(0, 1, k // 2), 2), n); c0, c1 = (np.repeat(np.zeros((n, 3)) + A(x), k, 0) for x in (c0, c1)); m.c = np.clip(mix(c0, c1, smooth(.02, .92, t)) * np.repeat(q.uniform(1 - jit, 1 + jit, (n, 1)), k, 0), 0, 1).astype(F); m.nn = np.repeat(unit(A(nn, float)), k, 0).astype(F); m.ao = (ao0 + (1 - ao0) * t).astype(F); m.sway = (np.repeat(np.zeros(n) + sway, k) * t).astype(F); return m
def garland(path, r=.20, per=11, size=.44, seed=0, c0=ND0, c1=ND1, n=50, core=(18, 5), sway=.02):
    """fir twigs bound along a line; per = twigs for each unit of length"""
    q = R(seed); p = line(path, n); L = along(p, [0])[2]; k = max(4, int(L * per)); P, T, _ = along(p, (np.arange(k) + q.random(k)) / k * L); g = q.normal(size=(k, 3)); rad = unit(g - T * (g * T).sum(1)[:, None]); sg = q.choice([-1, 1], k)[:, None]; D = unit(T * sg * .85 + rad * .75 - [0, .12, 0]); N = unit(rad * .8 - T * sg * .75 + q.normal(size=(k, 3)) * .25); b = P + rad * r * .2; m = twigs(b, b + D * (size * q.uniform(.8, 1.2, k))[:, None], N, rad + N * .3 + [0, .3, 0], c0, c1, seed=seed, sway=sway)
    return join(tube(p[np.linspace(0, n - 1, core[0]).astype(int)], r * .55, tuple(A(c0) * .9), core[1], 'straw', caps=False), m) if core else m
def solidgarland(path, r=.09, n=16, sides=6, c=(.14, .30, .19), seed=0): return tube(line(path, n), r, c, sides, 'straw', caps=False).rough(r * .30, 5, seed).vary(.25, 6, seed)       # the same without cards, for small things
def icicles(P, L, r=.030):
    return join(*[lathe([(0, -l), (r * .62, -l * .42), (r * 1.2, .02)], (.74, .88, .97), 4, gloss=.95, leaf=.45, sharp=120).move(*p) for p, l in zip(P, L)])
def rim(sn, n, x0, x1, seed=0, dy=.0, z0=9):
    """places for icicles along the front edge of a layer of snow"""
    q = R(seed); o = []
    for i in range(n):
        x = x0 + (x1 - x0) * (i + q.uniform(.2, .8)) / n; k = np.where((np.abs(sn.v[:, 0] - x) < (x1 - x0) / n * .9) & (sn.v[:, 2] < z0))[0]
        if len(k): j = k[np.argmin(sn.v[k, 2] + sn.v[k, 1] * .15)]; o.append(sn.v[j] + A([0, dy, .035]))
    return A(o)
def two(**k): return dict(two=1, **k)
def cone_(h=.20, c=(.52, .36, .24)):
    """a fir cone"""
    return lathe([(0, 0), (h * .26, h * .10), (h * .22, h * .22), (h * .33, h * .30), (h * .26, h * .44), (h * .30, h * .52), (h * .20, h * .66), (h * .22, h * .74), (h * .08, h * .92), (0, h)], c, 7, 'bark', sharp=30)
# ---------- things on the road
def rock(seed, r=(.60, .47, .52), c=(.42, .385, .37), T=.16, more=(), ice=0, tris=340, sc=1.0, main=280):
    def f():
        q = R(seed); o = []
        for k, (rr, at) in enumerate([(r, (0, 0, 0)), *more]): m = lowpoly(blob(rr, c, (0, 0, 0), 3, .30, 1.35, seed + k * 3), main if k == 0 else main * .6).move(at[0], rr[1] * .62 + at[1], at[2]); m.v[:, 1] = np.maximum(m.v[:, 1], -.06); o.append(m)
        m = join(*o).paint(lambda v, n: mix(mix(np.broadcast_to(V(*c) * .72, v.shape), V(*c) * 1.35, smooth(.30, .72, fbm(v * 2.6, 4, seed))), V(.56, .50, .33), smooth(.58, .70, fbm(v * 3.4 + 9, 3, seed)) * .55)); m = boxuv(m.set(mat='stone')); sn = snow_on(m, T, .05, .60, 1, tris, seed, vary=.5, keep=lambda x, y, z: y > r[1] * .75 or abs(x) > r[0] * .5 and len(more)); o = [m, sn]
        if ice: P = rim(sn, ice, -r[0] * .85, r[0] * .85, seed, .05); o.append(icicles(P, q.uniform(.14, .36, len(P)), .034))
        o += [lump((q.uniform(.20, .32), .09, q.uniform(.14, .22)), (cos(a) * r[0] * .90, 0, sin(a) * r[2] * .86), 1, k + seed) for k, a in enumerate(q.uniform(-.5, .5, 3) + A([-2.4, -.9, 1.4]))]; return join(*o).scale(sc)
    return f
def woodpile():
    q = R(8); o = []; y = .19
    for row, n in enumerate((5, 4, 5, 4)):
        for i in range(n): r = q.uniform(.168, .200); x = (i - (n - 1) / 2) * .392 + q.normal() * .008; L = q.uniform(.60, .76); birch = q.random() < .22; o.append(stick((x, y + q.normal() * .01, -L), (x + q.normal() * .01, y, q.uniform(.58, .72)), r, (.80, .78, .74) if birch else tuple(A([(.42, .30, .22), (.50, .35, .24), (.36, .27, .21)][i % 3]) * q.uniform(.9, 1.1)), 8, (1, 0), cut=tuple(A(CUT) * q.uniform(.86, 1.05))))
        y += .325
    m = join(*o); st = [stick((s * 1.0, -.1, z), (s * .985, 1.40, z), .055, DARKW, 6, (0, 1)) for s in (-1, 1) for z in (-.42, .42)]; return join(m, *st, box(1.9, 1.2, .04, (.16, .11, .08), 0, at=(0, .05, .66)), snow_on(m, .20, .06, .15, 1, 420, 3, keep=lambda x, y, z: y > .95, vary=.55), lump((.34, .12, .22), (-.92, 0, -.62), 1, 2), lump((.26, .10, .20), (.84, 0, -.70), 1, 5))
def present(w=1.72, h=1.16, d=1.44, c=RED, rc=GOLD, seed=0):
    def f():
        q = R(seed); g = gift(w, h, d, c, rc, 1.12, tails=.8); P, N = [], []
        for n, u, a, b in (((0, 0, -1), (1, 0, 0), w, d), ((1, 0, 0), (0, 0, 1), d, w), ((-1, 0, 0), (0, 0, 1), d, w)):
            for r_ in range(3):
                for k in range(5):
                    x = ((k + .5 * (r_ % 2)) / 4.4 - .5) * a * .92
                    if abs(x) > a * .47 or abs(x) < min(w, d) * .115: continue
                    P.append(A(u) * x + A([0, h * (.14 + .24 * r_), 0]) + A(n) * b / 2); N.append(n)
        lid = box(w * 1.04, h * .25, d * 1.04, c, .03, at=(0, h * .76, 0)); sn = snow_on(lid, .085, .05, .5, 1, 260, 4, keep=lambda x, y, z: fbm(A([[x * 1.7, 3.1, z * 1.7]], F), 3, 2)[0] + (abs(x) / w + abs(z) / d) * .34 > .70, vary=.4)
        return dict(mesh=join(g, dots(P, N, .062, (.95, .90, .80)), sn, *[lump((q.uniform(.22, .34), .10, .17), (x, 0, z), 1, i) for i, (x, z) in enumerate(((-.72, -.70), (.62, -.74), (.92, .1)))]), meta=two())
    return f
def sledge(L=1.0, snow=True, rope=True):
    """a wooden sledge that points to +X, L = half its length"""
    o = []
    for z in (-.33, .33):
        o.append(tube(line([(-L, .055, z), (-.2 * L, .05, z), (.62 * L, .055, z), (.92 * L, .17, z * .98), (1.03 * L, .36, z * .95), (.93 * L, .50, z * .93)], 9), .042, WOOD2, 5, 'wood')); o.append(tube(line([(-L * 1.01, .015, z), (.62 * L, .012, z), (.95 * L, .13, z * .98), (1.075 * L, .36, z * .95)], 7), .020, (.42, .44, .48), 4, gloss=.7))
        o += [box(.055, .34, .05, WOOD, 0, 'wood', (x * L, .05, z)).turn(0, 0, t) for x, t in ((-.72, 4), (-.05, 0), (.56, -4))]
    o += [box(.06, .05, .74, WOOD, 0, 'wood', (x * L, .375, 0), grain='z') for x in (-.70, -.05, .57)] + [box(1.62 * L, .036, .118, tuple(A(WOOD2) * k), .012, 'wood', (-.06 * L, .42, z)) for z, k in ((-.30, 1.0), (-.15, .90), (0, 1.05), (.15, .94), (.30, 1.02))] + [tube([(.95 * L, .47, -.30), (.95 * L, .47, .30)], .030, WOOD, 6, 'wood')]
    if rope: o.append(tube(line([(.97 * L, .47, -.24), (1.22 * L, .20, -.20), (1.36 * L, .05, .02), (1.20 * L, .22, .20), (.97 * L, .47, .24)], 8), .016, RED, 3, 'cloth', caps=False))
    m = join(*o); return join(m, snow_on(m, .07, .05, .6, 0, 220, 7, keep=lambda x, y, z: .35 < y < .5 and x < .7 * L and vnoise(A([[x * 2.6, 1.0, z * 3.0]], F))[0] > .42, vary=.5)) if snow else m
def loaded():
    g = [gift(.72, .52, .64, GREEN, RED).turn(0, 6, 0).move(-.50, .455, .0), gift(.60, .66, .58, BLUE, CREAM).turn(0, -9, 0).move(.27, .455, .02), gift(.52, .34, .48, GOLD, RED, tails=.6).turn(0, 14, 0).move(-.40, .99, .02), gift(.36, .26, .36, PLUM, GOLD).turn(0, -20, 0).move(.27, 1.135, .0), candy([(.70, .44, -.16), (.74, .95, -.18), (.76, 1.12, -.18), (.84, 1.22, -.18), (.94, 1.14, -.18)], .038, .085, 6, m=24)]; m = join(sledge(1.0, False), *g)
    sn = snow_on(join(*g[:4]), .055, .045, .6, 0, 260, 9, keep=lambda x, y, z: y > .9 and vnoise(A([[x * 4.2, y, z * 4.2]], F))[0] > .50, vary=.4); return dict(mesh=join(m, sn, lump((.40, .11, .20), (-.70, 0, -.40), 1, 1), lump((.36, .09, .18), (.45, 0, -.42), 1, 2)), meta=two())
def iceblock():
    q = R(3); C0, C1 = V(.10, .34, .50), V(.50, .80, .92)
    def chunk(w, h, d, sd, tris=300):
        M = S.Model('i'); M.add(S.rbox((0, h / 2, 0), (w / 2, h / 2, d / 2), .06), 'b', 0); M.bump(lambda p: (fbm(p * 1.5 + sd, 2, sd) - .5) * .16); m = sdf(M, tris, .045); e = np.sort(np.abs(m.nn), 1)[:, 1]
        return m.paint(lambda v, n: mix(mix(np.broadcast_to(C0, v.shape), C1, np.clip(smooth(.0, h * 1.05, v[:, 1]) * .60 + .30 * (vnoise(v * 2.6 + sd) - .3), 0, 1)), V(.90, .955, .985), smooth(.22, .55, e) * .85)).set(mat='stone')
    a = chunk(1.22, 1.24, 1.30, 1).turn(0, 7, 0).move(-.36, -.03, .02); b = chunk(.82, .82, 1.0, 4).turn(3, -14, -4).move(.60, -.03, -.10); c = chunk(.46, .40, .44, 7, 110).turn(0, 30, 8).move(.10, -.03, -.66); ck = [Mesh(np.concatenate([p + A([-w, 0, 0]), p + A([w, 0, 0])]), [(i, i + len(p), i + 1 + len(p)) for i in range(len(p) - 1)] + [(i, i + 1 + len(p), i + 1) for i in range(len(p) - 1)], (.86, .95, 1.0), nn=[(0, 0, -1)] * 2 * len(p), glow=.12) for p, w in ((A([(-.78, .98, -.695), (-.62, .70, -.70), (-.66, .52, -.70), (-.44, .20, -.70)]), .011), (A([(-.62, .70, -.70), (-.34, .62, -.70), (-.12, .74, -.69)]), .008), (A([(.40, .60, -.66), (.56, .40, -.67), (.52, .16, -.67)]), .009))]; m = boxuv(join(a, b, c)); m.gloss += F(1.0); m.leaf += F(.42); sn = snow_on(m, .13, .055, .5, 1, 360, 6, vary=.6); P = np.concatenate([rim(sn, 6, -.95, .20, 2, .03), rim(sn, 4, .30, .98, 5, .03)])
    return join(m, *ck, sn, icicles(P, q.uniform(.12, .34, len(P)), .032), lump((.40, .13, .24), (-.78, 0, -.62), 1, 3), lump((.36, .11, .22), (.66, 0, -.62), 1, 8), lump((.3, .1, .3), (.95, 0, .3), 1, 9))
W2 = 1.9
def fence():
    q = R(3); X = (-1.77, 0, 1.77); po = [stick((x, -.08, 0), (x + q.normal() * .012, 1.0 + q.uniform(-.03, .03), q.normal() * .012), .098, WOOD, 7, (0, 1), mat='wood') for x in X]; pl = [box(2 * W2, .185, .062, tuple(A(c) * k), .022, 'wood', (0, y, -.105)).turn(0, 0, t) for y, c, k, t in ((.17, WOOD2, .90, .25), (.445, WOOD, 1.05, -.3), (.72, WOOD2, 1.0, .2))]; m = join(*po, *pl).rough(.012, 1.7, 2).vary(.10, 2.2, 3)
    sn = snow_on(m, .115, .04, .5, 1, 520, 5, clip=W2, vary=.55); li = lights([(-W2, .90, -.15), (-1.77, .97, -.16), (-.9, .60, -.18), (0, .97, -.16), (.9, .60, -.18), (1.77, .97, -.16), (W2, .90, -.15)], 11, .056); b = bow(.17).move(0, .80, -.17)
    return dict(mesh=join(m, sn, li, b, *[lump((q.uniform(.24, .36), .11, .17), (x, 0, q.uniform(-.12, .02)), 1, i) for i, x in enumerate((-1.60, -.12, 1.50))]), meta=two(halo=[(-.9, .60, -.2, .75, (.75, .34, .10)), (.9, .60, -.2, .75, (.75, .34, .10))]))
def stonewall():
    q = R(4); o = [box(2 * W2 - .06, .90, .34, (.17, .17, .20), .02, 'stone')]; y = -.03; C = [(.52, .48, .46), (.42, .39, .39), (.62, .55, .48), (.47, .43, .41)]
    for r_, (h, n) in enumerate(((.36, 5), (.32, 6), (.30, 5))):
        x = np.cumsum(np.concatenate([[0], q.uniform(.75, 1.25, n)])); x = x / x[-1] * 2 * W2 - W2
        for i in range(n): w = x[i + 1] - x[i]; o.append(box(w - .022, h - .012, .50 + q.uniform(-.05, .04), tuple(A(C[(i * 3 + r_ * 5 + int(q.integers(2))) % 4]) * q.uniform(.9, 1.12)), .075, 'stone', ((x[i] + x[i + 1]) / 2, y, q.normal() * .012), sharp=60).rough(.020, 2.4, r_ * 9 + i))
        y += h
    m = join(*o).vary(.14, 3, 4); sn = snow_on(m, .185, .055, .5, 1, 400, 6, clip=W2, vary=.5); P = rim(sn, 9, -1.7, 1.7, 3, .02)[[0, 1, 4, 5, 7]]
    return join(m, sn, icicles(P, q.uniform(.12, .28, len(P)), .030), *[lump((a, .13, .17), (x, 0, -.24), 1, i) for i, (x, a) in enumerate(((-1.35, .52), (.1, .40), (1.35, .54)))], *[lump((.13, .05, .06), (x, y_, -.245), 0, i + 9, cut=-.2) for i, (x, y_) in enumerate(((-.9, .345), (.35, .665), (1.2, .345)))])
def hedge():
    q = R(6); n = 132; x = np.concatenate([q.uniform(-1.80, 1.80, 84), q.uniform(-1.8, 1.8, n - 84)]); z = np.concatenate([np.full(84, -1.0), np.full(n - 84, 1.0)]); y = q.uniform(.02, .88, n); B = np.stack([x, y, z * .13], 1); D = unit(np.stack([q.normal(size=n) * .55, q.uniform(.1, .9, n), z * .9], 1)); L = q.uniform(.30, .42, n); L = np.minimum(L, (W2 + .02 - np.abs(x)) / np.maximum(np.abs(D[:, 0]) * (np.sign(D[:, 0]) == np.sign(x)), .05)).clip(.2); N = unit(np.stack([q.normal(size=n) * .3, D[:, 1] * 0 + .75, z * -.75 + z * 1.2], 1))
    core = lambda: box(2 * W2, .94, .36, (.075, .15, .115), .06, 'straw'); m = twigs(B, B + D * L[:, None], N, np.stack([x * 0, y * 0 + .35, z], 1) + D * .3, (.09, .20, .15), ND1, 1.05, seed=3, sway=.02); top = box(2 * W2, .96, .54, (1, 1, 1), .10); sn = snow_on(top, .20, .055, .5, 1, 380, 4, clip=W2, vary=.6); pat = [lump((q.uniform(.13, .22), .07, .09), (a, b, -.33), 1, i, cut=-.4) for i, (a, b) in enumerate(((-1.62, .42), (-.72, .62), (.58, .34), (1.60, .56), (-.35, .22)))]; bx = (-1.2, 0, 1.2)
    li = octa(np.stack([q.uniform(-1.8, 1.8, 13), q.uniform(.12, .84, 13), np.full(13, -.42)], 1), .034, WARM); far = join(core(), twigs(B[:84:3], (B + D * .62)[:84:3], N[:84:3], np.stack([x * 0, y * 0 + .35, z], 1)[:84:3], (.09, .20, .15), ND1, 1.3, seed=4, sway=0), snow_on(top, .20, .11, .5, 1, 90, 4, clip=W2, vary=.5), *[box(.42, .24, .03, RED, .0, at=(a, .52, -.44)) for a in bx])
    return dict(mesh=join(core(), m, sn, *pat, li, *[bow(.25).move(a, .64, -.45) for a in bx], *[lump((.42, .11, .2), (a, 0, -.2), 1, i + 5) for i, a in enumerate((-1.4, .2, 1.45))]), far=far, meta=two(leafy=1))
def canes():
    o = []; q = R(2)
    for i, x in enumerate((-1.585, -.955, -.315, .315, .955, 1.585)): s = 1 if i % 2 == 0 else -1; k = q.uniform(-.015, .015); o.append(candy([(x, -.08, 0), (x, .4, 0), (x + k, .80, 0), (x + s * .045, .955, 0), (x + s * .15, 1.045, 0), (x + s * .255, .955, 0), (x + s * .275, .82, 0)], .066, .118, 6, m=44, round_=(0, 1)))
    P = [(-W2, .66, -.02)] + [p for a in (-1.27, 0, 1.27) for p in ((a - .315, .58, -.10), (a, .42, -.13), (a + .315, .58, -.10))] + [(W2, .66, -.02)]; g = garland(P, .11, 21, .30, 4, core=(20, 4)); b = [bow(.19).move(a, .56, -.21) for a in (-.63, .63)]; hp = [p for a in (-1.27, 0, 1.27) for p in ((a, .40, -.24),)]; sn = [lump((1.0, .15, .21), (a, 0, .0), 1, i + 3) for i, a in enumerate((-.95, .95))] + [lump((.085, .05, .075), (x + s * .15, 1.115, 0), 0, i) for i, (x, s) in enumerate(((-1.585, 1), (-.955, -1), (-.315, 1), (.315, -1), (.955, 1), (1.585, -1)))]
    can = join(*o); far = join(*[candy([(x, -.05, 0), (x, .85, 0), (x + s * .15, 1.04, 0), (x + s * .27, .84, 0)], .072, .24, 4, m=20, round_=(0, 0)) for x, s in ((-1.585, 1), (-.955, -1), (-.315, 1), (.315, -1), (.955, 1), (1.585, -1))], solidgarland(P, .15, 9, 4), lump((1.8, .13, .22), (0, 0, 0), 1, 3), *[box(.34, .2, .03, RED, 0, at=(a, .46, -.20)) for a in (-.63, .63)])
    return dict(mesh=join(can, g, *b, *sn, *[ball(.085, c, p) for p, c in zip(hp, (GOLD, RED, GOLD))]), far=far, meta=two(leafy=1))
def rail():
    q = R(6); o = [stick((x, -.08, 0), (x, .80, 0), .10, WOOD, 7, (0, 1), mat='wood') for x in (-1.66, 0, 1.66)]; r_ = [candy([(-1.84, y, 0), (-.6, y + .012, 0), (.6, y - .01, 0), (1.84, y, 0)], .082, .23, 6, view=(0, .8, -.6), round_=(1, 1)) for y in (.34, .64)]; m = join(*o, *r_); return dict(mesh=join(m, snow_on(m, .10, .045, .3, 0, 380, 2, vary=.7, keep=lambda x, y, z: abs(z) < .09), *[lump((.26, .10, .18), (x, 0, 0), 1, i) for i, x in enumerate((-1.6, .06, 1.58))], bow(.16).turn(0, 90, 0).move(-1.80, .70, 0)), meta=two())
def firlog():
    r = .225; q = R(5); m = join(tube([[-1.60, r, 0], [-.8, r + .012, .015], [0, r, -.01], [.8, r + .015, .01], [1.60, r, 0]], [r, r * 1.03, r * .97, r * 1.02, r * .96], (.40, .27, .20), 11, 'bark', caps=False).rough(.022, 2.4, 3), *[disc((s * 1.60, r, 0), (1, 0, 0), r * .985, 11, CUT, s, rings=((.35, 1.08), (.62, .84), (.88, 1.02), (1.0, .60))) for s in (-1, 1)], stick((.62, r + .10, -.12), (.74, r + .30, -.27), .055, (.42, .29, .21), 6, (0, 1)), stick((-.95, r + .05, .15), (-1.05, r + .26, .28), .045, (.42, .29, .21), 6, (0, 1)))
    sn = snow_on(m, .105, .045, .62, 0, 420, 4, vary=.8, keep=lambda x, y, z: y > r * 1.55 and vnoise(A([[x * 1.5 + 3, 2.0, 0]], F))[0] > .20); B = A([(-.42, .30, -.20), (-.32, .28, -.21), (-.50, .27, -.21), (1.18, .30, -.2), (1.26, .26, -.2)]); E = B + A([(-.26, .10, -.16), (.14, -.10, -.22), (-.28, -.16, -.12), (.26, .06, -.16), (.10, -.18, -.18)]); tw = twigs(B, E, np.tile([0, .7, -.7], (5, 1)), np.tile([0, .6, -.6], (5, 1)), seed=2, sway=0)
    core = [m, sn, *[lump((q.uniform(.22, .36), .085, .13), (x, 0, z), 1, i) for i, (x, z) in enumerate(((-1.3, -.2), (-.1, -.22), (.95, -.2), (.3, .22)))], octa([(-.40, .335, -.27), (-.33, .30, -.29), (-.46, .30, -.28)], .036, (.86, .10, .08), 0, 1.0, .7)]
    return dict(mesh=join(*core, tw), far=join(tube([[-1.6, r, 0], [1.6, r, 0]], r, (.36, .25, .19), 6, 'bark'), tube(line([(-1.55, r * 1.72, 0), (0, r * 1.86, 0), (1.55, r * 1.74, 0)], 5), .115, SN1, 5, leaf=.3)), meta=two(leafy=1))
def candylog():
    r = .195; vw = (0, .62, -.78); c = candy([(-1.42, r, .12), (-.6, r, .11), (.4, r, .11), (1.02, r, .11), (1.28, r, .04), (1.41, r, -.13), (1.28, r, -.30), (1.08, r, -.36)], r, .30, 11, .9, vw, m=60, round_=(1, 1)); q = R(3); sn = snow_on(c, .07, .045, .72, 0, 200, 8, vary=.8, keep=lambda x, y, z: vnoise(A([[x * 2.1, 5.0, z * 2.0]], F))[0] > .52)
    b = bow(.30, GREEN, .7).turn(-28, 0, 0).move(-.38, .40, -.10); return dict(mesh=join(c, sn, b, tube([(-.38, r + cos(t) * r * 1.06, .11 + sin(t) * r * 1.06) for t in np.linspace(0, 2 * pi, 13)], .035, GREEN, 4, gloss=.3, caps=False), *[lump((q.uniform(.24, .40), .10, .14), (x, 0, z), 1, i) for i, (x, z) in enumerate(((-1.1, -.10), (-.1, .30), (.62, -.12), (1.2, .24)))]), meta=two())
def heap():
    M = S.Model('h'); [M.add(S.ell(c, r), 'b', .16) for c, r in (((0, .22, 0), (.80, .52, .72)), ((-.30, .48, .05), (.42, .36, .42)), ((.28, .40, -.10), (.44, .36, .40)), ((-.05, .72, .08), (.34, .27, .32)), ((.52, .12, -.34), (.32, .22, .28)), ((-.58, .12, -.30), (.30, .24, .28)))]; q = R(5)
    m = sdf(M, 460, .06, color=lambda v, n: mix(np.broadcast_to(V(.60, .705, .885), v.shape), V(*SN1), np.clip(.50 * smooth(-.3, .8, n[:, 1]) + .55 * smooth(.05, .80, v[:, 1]), 0, 1))); m.v += (n_ := m.nn) * ((fbm(m.v * 3.2, 3, 2) - .5) * .10)[:, None]; m.leaf += F(.42)
    tw = [tube(line([a, (A(a) + b) / 2 + [0, .03, 0], b], 4), [.022, .018, .008, .006], (.36, .25, .19), 4, 'bark') for a, b in (((.30, .55, -.35), (.52, .98, -.52)), ((.40, .74, -.42), (.60, .84, -.38)), ((-.45, .50, -.28), (-.78, .82, -.40)))]; B = A([(-.12, .82, -.18), (-.10, .84, -.16), (-.16, .80, -.16)]); E = B + A([(-.24, .20, -.20), (.22, .22, -.16), (-.02, .06, -.32)])
    ex = [*tw, octa([(-.12, .88, -.26), (-.05, .92, -.24), (-.17, .92, -.22)], .042, (.88, .10, .08), 0, 1.0, .7), cone_(.22).turn(-70, 30, 0).move(.18, .72, -.30), cone_(.17).turn(-80, -50, 0).move(.32, .64, -.36)]; return dict(mesh=join(m, *ex, twigs(B, E, np.tile([0, .8, -.5], (3, 1)), np.tile([0, .7, -.5], (3, 1)), seed=1, sway=0)), far=join(lowpoly(m, 110, 120).paint(snowcol).set(leaf=.4), *ex[:3]), meta=two(leafy=1))
def firbush():
    """a small round fir bush with pillows of snow"""
    p = firparts(9, H=1.16, W=.84, y0=.15, pw=.58, cap=(.34, .20, .34), step=.46, n0=7, n1=5, drop=.38, T=.17, lean=0, bare=.08, rmin=.40, far=(.55, .50, 5)); be = np.concatenate([e[::2] * [.86, 1, .86] + [0, .02, 0] for e, *_ in p['tips'][:2]]); g = [lump((.34, .10, .24), (x, 0, z), 1, i) for i, (x, z) in enumerate(((-.50, -.42), (.46, -.44)))]; return dict(mesh=join(*p['o'], p['tw'], octa(be, .042, (.88, .10, .08), .05, 1.0, .7), *g), far=join(*p['fo']), meta=two(leafy=1))

def bucket():
    TIN = (.50, .57, .64); b = lathe([(0, .02), (.215, .0), (.235, .015), (.262, .16), (.272, .17), (.280, .20), (.276, .21), (.315, .46), (.338, .475), (.335, .505), (.300, .50), (.285, .42), (0, .40)], TIN, 14, gloss=.75, sharp=40).paint(shiny(TIN, .45)); h = tube(line([(-.325, .46, 0), (-.30, .36, -.22), (0, .27, -.37), (.30, .36, -.22), (.325, .46, 0)], 9), .014, (.36, .40, .45), 4, gloss=.7); q = R(4)
    c = lathe([(0, -.30), (.02, -.20), (.045, -.05), (.052, .04), (0, .07)], (.96, .47, .13), 7, gloss=.1).turn(62, 0, 40).move(-.12, .665, -.20); mit = join(stick((0, -.12, 0), (0, .36, 0), .022, WOOD2, 6, (0, 0), mat='wood'), tube([(-.075, .37, 0), (.075, .37, 0)], .024, RED, 6, gloss=.4)).turn(-8, 12, -20).move(.10, .62, -.02)
    return join(b, h, lump((.285, .22, .285), (0, .47, 0), 2, 3, .12, -.2), c, mit, octa([(.13, .665, -.16), (.17, .655, -.13), (.10, .66, -.11)], .034, (.88, .10, .08), 0, 1, .7), lump((.22, .08, .15), (-.24, 0, -.22), 1, 1), lump((.2, .07, .15), (.26, 0, -.14), 1, 2))
def lantern(r=.235, h=.52):
    """a lantern with a candle, stands on y = 0"""
    m = [lathe([(r * 1.20, 0), (r * 1.20, .05), (r * 1.02, .085), (0, .085)], IRON, 6, gloss=.4, sharp=30), lathe([(r * .90, .08), (r * .92, h * .34), (r * .94, h * .60), (r * .86, h)], (1.0, .74, .34), 6, glow=.95, sharp=30).paint(lambda v, n: mix(np.broadcast_to(V(1.0, .54, .15), v.shape), V(1.0, .84, .48), smooth(h * .95, h * .30, v[:, 1]))), lathe([(r * 1.26, h), (r * 1.22, h + .045), (r * .70, h + .145), (r * .30, h + .19), (r * .28, h + .23), (0, h + .24)], IRON, 6, gloss=.4, sharp=30)]
    m += [tube([(cos(a) * r * 1.0, .07, sin(a) * r), (cos(a) * r * .97, h + .01, sin(a) * r * .97)], .020, IRON, 4, gloss=.4, caps=False) for a in np.arange(6) / 6 * 2 * pi] + [tube([(cos(t) * .075, h + .29 + sin(t) * .075, 0) for t in np.linspace(0, 2 * pi, 9)], .014, IRON, 4, gloss=.5, caps=False)]; return join(*m)
def potlantern():
    m = lantern(.27, .46); return dict(mesh=join(m, lump((.30, .085, .30), (0, .56, 0), 2, 4, .12, -.1), bow(.15).move(0, .50, -.30), lump((.30, .09, .2), (-.12, 0, -.24), 1, 3), lump((.2, .07, .2), (.28, 0, .02), 1, 5)), meta=two())
def ginger():
    M = S.Model('g'); M.add(S.ball((0, .615, 0), .150), 'b', 0); M.add(S.cone((0, .42, 0), (0, .27, 0), .125, .145), 'b', .05); M.add(S.cone((.08, .42, 0), (.285, .435, 0), .080, .078), 'b', .05, mirror=True); M.add(S.cone((.075, .23, 0), (.160, .095, 0), .092, .090), 'b', .04, mirror=True); B, B1 = V(.52, .27, .10), V(.80, .50, .24)
    m = sdf(M, 430, .030, color=lambda v, n: mix(np.broadcast_to(B, v.shape), B1, smooth(.25, .92, np.abs(n[:, 2])) * (.75 + .5 * fbm(v * 8, 3, 2)))).scale(1, 1, .52); z = -.082; W = (.97, .95, .90); ice = lambda p, r=.013: tube(line(p, max(5, len(p) * 2)), r, W, 4, caps=False, leaf=.2); zz = lambda a, b, k, am: [tuple(A(a) + (A(b) - A(a)) * i / k + A([(b[1] - a[1]), -(b[0] - a[0]), 0]) / np.hypot(b[0] - a[0], b[1] - a[1]) * am * (1 if i % 2 else -1)) for i in range(k + 1)]
    o = [m] + [ice(zz((s * .275, .372, z + .028), (s * .275, .500, z + .028), 4, .018)) for s in (-1, 1)] + [ice(zz((s * .085, .135, z + .012), (s * .225, .115, z + .022), 4, .018)) for s in (-1, 1)] + [ice([(-.065, .572, z - .004), (0, .540, z - .006), (.065, .572, z - .004)], .012)] + [blob((.022, .026, .014), (.12, .07, .05), (s * .058, .650, z), 0, gloss=.6) for s in (-1, 1)] + [ball((.024, .024, .016), c, (0, y, z - .003), 0) for y, c in ((.415, RED), (.335, (.2, .62, .3)), (.255, RED))] + [blob((.026, .014, .008), (.94, .52, .46), (s * .098, .598, z + .012), 0) for s in (-1, 1)] + [bow(.105, RED, 0).move(0, .487, z - .02)]
    return dict(mesh=join(join(*o).turn(4, 0, 0).move(0, .02, 0), lump((.30, .12, .20), (.02, 0, .05), 1, 2), lump((.22, .08, .14), (-.18, 0, -.14), 1, 3)), meta=two())
def snowball():
    q = R(4); m = lowpoly(blob(.83, SN1, (0, 0, 0), 4, .045, 2.6, 5), 560, 120).paint(lambda v, n: mix(mix(np.broadcast_to(V(*SN1), v.shape), V(.64, .74, .90), smooth(.40, .62, fbm(v * 2.6, 4, 3)) * .95), V(.62, .55, .47), smooth(.60, .72, fbm(v * V(5, 1.6, 1.6) + 8, 3, 6)) * .55)); m.leaf += F(.35); o = [m]; d = unit(q.normal(size=(12, 3))); t = unit(np.cross(d, q.normal(size=(12, 3))))
    for i in range(12): L = q.uniform(.06, .13); o.append(tube([d[i] * .80 - t[i] * L, d[i] * .855, d[i] * .84 + t[i] * L], [.017, .015, .008], (.36, .26, .19), 3, 'bark'))
    e = unit(q.normal(size=(26, 3))); o += [leaves(e * .845, e + q.normal(size=e.shape) * .3, .15, A([(.64, .36, .14), (.74, .50, .18), (.46, .28, .16)])[np.arange(26) % 3], 2, fold=.2, aspect=1.7, sway=0)] + [blob(.045, (.36, .36, .40), tuple(x * .83), 0, .2) for x in unit(q.normal(size=(6, 3)))]; return dict(mesh=join(*o), meta=two(ground=False, aofar=.8))
def outside(m, M, d=-.012): k = M.sdf(m.v) > d; m.f = m.f[k[m.f].any(1)]; return m
def scarf(r, y, z=0.0, w=.055, c=RED, c2=CREAM, side=1, back=1, L=.30, squash=1.35):
    """round the neck, with a loose end on one side; stripes at the end"""
    ring = tube([(cos(t) * r, y + sin(t * 2) * .010, z + sin(t) * r) for t in np.linspace(0, 2 * pi, 13)], w, c, 6, 'cloth', caps=False); ring.v[:, 1] = y + (ring.v[:, 1] - y) * squash; e = []; x0 = side * r * .75; z0 = z - back * r * .85
    for i, k in enumerate((0, 1, 2, 3, 4)): e.append(box(w * 2.3, L / 5 + .006, .036, c if i % 2 == 0 else c2, 0, 'cloth', (0, -L * (i + 1) / 5, 0)))
    return join(ring, join(*e).turn(back * 14, 0, side * 8).move(x0, y + .02, z0 - back * .02))
def penguin():
    M = S.Model('p'); M.add(S.ell((0, .43, 0), (.275, .40, .255)), 'b', 0); M.add(S.ball((0, .865, .045), .200), 'b', .16); M.add(S.cone((0, .16, -.20), (0, .07, -.38), .075, .028), 'b', .07); DK, DK2 = V(.105, .135, .205), V(.20, .25, .36)
    b = sdf(M, 500, .032, color=lambda v, n: mix(np.broadcast_to(DK, v.shape), DK2, smooth(.2, 1, n[:, 1] * .6 + fbm(v * 7, 3, 2) * .6))); b.gloss += F(.12); be = outside(blob((.215, .345, .225), (.95, .94, .92), (0, .405, .052), 2), M).paint(lambda v, n: mix(np.broadcast_to(V(.95, .94, .925), v.shape), V(.98, .74, .36), smooth(.58, .76, v[:, 1]) * .85)); fc = [outside(blob((.098, .108, .10), (.95, .945, .93), (s * .072, .880, .150), 2), M, -.004) for s in (-1, 1)]
    o = [b, be, *fc] + [blob(.028, (.04, .035, .04), (s * .088, .905, .234), 1, gloss=1) for s in (-1, 1)] + [blob((.026, .015, .012), (.98, .66, .60), (s * .135, .842, .205), 0) for s in (-1, 1)] + [lathe([(.052, 0), (.040, .05), (0, .13)], (.97, .56, .14), 7, gloss=.3).scale(1.15, 1, .72).turn(97, 0, 0).move(0, .862, .232)] + [blob((.105, .035, .150), (.96, .54, .16), (s * .125, .025, .085), 1, gloss=.2) for s in (-1, 1)]
    o += [blob((.042, .215, .105), tuple(DK * 1.15), (0, -.17, 0), 1, gloss=.12).turn(6, 0, s * 27).move(s * .262, .665, -.01) for s in (-1, 1)] + [scarf(.185, .705, .012, .058)]; return dict(mesh=join(*o), meta=two())
def pchick():
    M = S.Model('c'); M.add(S.ell((0, .265, 0), (.248, .258, .236)), 'b', 0); M.add(S.ball((0, .545, .035), .172), 'b', .12); G, G1 = V(.60, .625, .68), V(.86, .87, .90); q = R(3)
    M.bump(lambda p: (fbm(p * 13, 2, 4) - .5) * .030); b = sdf(M, 460, .028, color=lambda v, n: mix(np.broadcast_to(G, v.shape), G1, np.clip(smooth(-.4, .9, n[:, 2]) * .7 + .4 * smooth(.1, .4, v[:, 1]), 0, 1))); hood = outside(blob((.172, .168, .172), (.16, .17, .21), (0, .560, .022), 2), M, -.004); fc = [outside(blob((.088, .092, .085), (.96, .955, .945), (s * .062, .555, .130), 1), M, .004) for s in (-1, 1)]; b.leaf += F(.40); o = [b, hood, *fc] + [blob(.025, (.04, .035, .04), (s * .074, .595, .196), 1, gloss=1) for s in (-1, 1)] + [lathe([(.036, 0), (0, .082)], (.22, .21, .24), 6, gloss=.3).turn(98, 0, 0).move(0, .562, .192)] + [blob((.075, .028, .105), (.42, .40, .42), (s * .085, .02, .07), 1) for s in (-1, 1)] + [blob((.032, .135, .075), tuple(G * .92), (0, -.10, 0), 1).turn(4, 0, s * 32).move(s * .226, .38, 0) for s in (-1, 1)]
    hat = join(lathe([(.172, 0), (.198, .012), (.202, .052), (.180, .072)], CREAM, 12, 'cloth', sharp=90), lathe([(.184, .060), (.176, .115), (.128, .178), (.055, .212), (0, .218)], RED, 12, 'cloth', sharp=90), blob(.054, CREAM, (0, .245, 0), 1, .10, 6, 2, mat='cloth')).turn(-9, 0, 6).move(0, .605, .020); return join(*o, hat)
def hung(body, top, r=.30, c=RED):
    """a rope from the origin down to top, with a bow and fir twigs where the thing hangs"""
    q = R(2); n = 9; a = np.arange(n) / n * 2 * pi + q.uniform(-.2, .2, n); d = np.stack([cos(a), q.uniform(-.35, .15, n), sin(a)], 1); B = A([[0, top + .05, 0]] * n) + d * .06; tw = twigs(B, B + unit(d) * r * 1.5, unit(np.stack([-d[:, 0] * .2, d[:, 0] * 0 + 1, -d[:, 2] * .2 - .25], 1)), d + [0, .6, 0], seed=3, sway=0); b = [bow(r * 1.05, c).move(0, top + .10, s * -.10 - .02) if s > 0 else bow(r * 1.05, c).turn(0, 180, 0).move(0, top + .10, .12) for s in (1, -1)]; rope = tube([[0, 0, 0], [0, top, 0]], .036, (.86, .72, .46), 6, 'cloth', caps=False, twist=4)
    return dict(mesh=join(rope, body, tw, *b, octa([(.07, top + .02, -.22), (-.06, top - .01, -.23), (.0, top - .05, -.23)], .045, GOLD, 0, 1, .8)), far=join(tube([[0, 0, 0], [0, top, 0]], .036, (.86, .72, .46), 4, 'cloth', caps=False), lowbody(body), box(r * 2, r * .7, .04, c, 0, at=(0, top - .02, -.14))), meta=two(leafy=1, ground=False))
def lowbody(m): x = lowpoly(m, 130, 100); i = cKDTree(m.v).query(x.v)[1]; x.c = m.c[i]; x.gloss = m.gloss[i]; return x
def swingball():
    r = .655; n = 11; t = np.linspace(0, pi, n); pr = [(sin(a) * r, -cos(a) * r) for a in t]; pr[0] = (0, -r); pr[-1] = (0, r); m = lathe(pr, RED, 20, gloss=1.0, sharp=120).paint(shiny(RED, .55)); bands = [lathe([(sin(a) * r * 1.004, -cos(a) * r), (sin(a + w) * r * 1.022, -cos(a + w) * r), (sin(a + 2 * w) * r * 1.004, -cos(a + 2 * w) * r)], GOLD, 20, gloss=.9, sharp=80) for a, w in ((1.20, .045), (1.85, .045))]; k = 12; a = np.arange(k) / k * 2 * pi; st = [starflat(.115 if i % 2 else .07).turn(0, 90 - np.degrees(x), 0).move(cos(x) * r * .997, 0, sin(x) * r * .997) for i, x in enumerate(a)]; cap = lathe([(.17, r * .955), (.175, r * 1.06), (.11, r * 1.12), (0, r * 1.13)], GOLD, 12, gloss=.9, sharp=45); return hung(join(m, *bands, *st, cap).move(0, -2.935, 0), -2.20)
def starflat(r, c=(.98, .90, .72), n=5, k=.45, glow=0):
    """a flat star in the XY plane that looks to +Z, slightly raised in the middle"""
    a = np.arange(2 * n) / (2 * n) * 2 * pi + pi / 2; q = np.where(np.arange(2 * n) % 2 == 0, 1, k) * r; v = np.concatenate([np.stack([cos(a) * q, sin(a) * q, a * 0], 1), [[0, 0, r * .22]]]); return Mesh(v, [(i, (i + 1) % (2 * n), 2 * n) for i in range(2 * n)], c, gloss=.6, glow=glow, sharp=20)
def bell(r=.5, h=.85, n=16, c=GOLD, ring=True):
    """a bell that hangs from the origin; r = half its mouth"""
    pr = [(r * .90, -h), (r, -h * .985), (r * .985, -h * .94), (r * .80, -h * .80), (r * .66, -h * .55), (r * .60, -h * .34), (r * .50, -h * .17), (r * .28, -h * .06), (0, -h * .03)]; m = lathe(pr, c, n, gloss=.95, sharp=75).paint(shiny(c, .85)); o = [m, lathe([(r * .88, -h * .995), (r * .56, -h * .62), (0, -h * .55)], (.42, .26, .08), n)]; o += [ball(r * .19, c, (0, -h * 1.02, 0), 1), lathe([(r * .612, -h * .40), (r * .665, -h * .37), (r * .612, -h * .33)], c, n, gloss=.95, sharp=80)]
    if ring: o.append(tube([(cos(t) * r * .14, r * .06 + sin(t) * r * .14, 0) for t in np.linspace(0, 2 * pi, 9)], r * .045, c, 5, gloss=.9, caps=False))
    return join(*o)
def swingbell(): return hung(bell(.68, 1.18, 18).move(0, -2.30, 0), -2.26)
def frame():
    """what the bauble hangs from: a gate of logs with a garland"""
    W, H = 5.2, 4.6; q = R(4); lg = [stick((s * (W + .03), -.1, 0), (s * W, H + .16, 0), .165, BARK, 9, (0, 1), k=.88) for s in (-1, 1)] + [stick((-W - .6, H, 0), (W + .6, H, 0), .150, BARK, 9)]; m = join(*lg); xs = np.linspace(-W - .2, W + .2, 17); path = [(x, H + .10 * cos(i * pi), -.10 - .06 * sin(i * 1.9)) for i, x in enumerate(xs)]; g = garland(path, .19, 12, .56, 3, core=(34, 5)); sn = snow_on(m, .17, .08, .3, 1, 420, 6, keep=lambda x, y, z: y > 4, vary=.8)
    P = np.stack([np.linspace(-W + .1, W - .1, 18), H + .16 * cos(np.arange(18) * 2.4), np.full(18, -.36)], 1); ft = [lump((q.uniform(.34, .5), .20, .34), (s * W, 0, z), 1, i) for i, (s, z) in enumerate(((-1, -.1), (1, -.12)))]; bows = [bow(.46).move(s * (W - .02), H - .06, -.40) for s in (-1, 1)] + [bow(.36).move(0, H + .02, -.42)]
    far = join(*[tube([[s * W, -.1, 0], [s * W, H + .1, 0]], .165, (.36, .26, .20), 5, 'bark', caps=False) for s in (-1, 1)], solidgarland([(-W - .5, H, 0), (0, H, 0), (W + .5, H, 0)], .27, 8, 5, (.17, .33, .22)), tube(line([(-W - .5, H + .24, 0), (0, H + .26, 0), (W + .5, H + .24, 0)], 7), .13, SN1, 5, leaf=.3), octa(P[::2], .07, WARM), *[box(.7, .4, .05, RED, 0, at=(x, H - .2, -.36)) for x in (-W, 0, W)]); return dict(mesh=join(m, g, sn, octa(P, .055, WARM), *ft, *bows), far=far, meta=two(leafy=1))
def ramp():
    w, L, h = 3.0, 3.0, .85; an = np.degrees(np.arctan2(h, L)); nx, nz = 12, 12; x, z = np.meshgrid(np.linspace(-1.40, 1.40, nx), np.linspace(-1.62, 1.50, nz)); y = (z + 1.5) / L * h + .02 + (fbm(np.stack([x.ravel() * 1.6, z.ravel() * 1.6, x.ravel() * 0], 1).astype(F), 3, 2).reshape(x.shape) - .5) * .05; y[0] = -.06; i = (np.arange(nz - 1)[:, None] * nx + np.arange(nx - 1)).reshape(-1); f = np.concatenate([np.stack([i, i + nx, i + nx + 1], 1), np.stack([i, i + nx + 1, i + 1], 1)]); P = np.stack([x, y, z], 2).reshape(-1, 3)
    top = Mesh(P, f, uv=P[:, [0, 2]], sharp=80).paint(lambda v, n: mix(np.broadcast_to(V(.76, .83, .94), v.shape), V(.93, .94, .955), .35 + .65 * (.5 + .5 * sin(v[:, 0] * 11.8)))); top.leaf += F(.25); bd = [box(.10, .26, L * 1.05, tuple(A(WOOD) * k), .025, 'wood', (0, -.13, 0), grain='z').turn(-an, 0, 0).move(s * 1.46, h / 2 + .02, 0) for s, k in ((-1, 1.0), (1, 1.08))]; bd += [box(2.98, .20, .10, WOOD, .025, 'wood', (0, .66, 1.52))]; sn = snow_on(bd, .075, .05, .4, 0, 320, 5, vary=.8)
    side = Mesh(np.array([(s * 1.44, y_, z_) for s in (-1, 1) for y_, z_ in ((-.05, -1.4), (-.05, 1.5), (.80, 1.5))]), [(0, 1, 2), (3, 5, 4)], DARKW, 'wood', [(z_, y_) for s in (-1, 1) for y_, z_ in ((-.05, -1.4), (-.05, 1.5), (.80, 1.5))]); back = box(2.9, .74, .06, DARKW, .01, 'wood', (0, -.04, 1.50), grain='x'); ch = [box(.78, .014, .17, (.95, .28, .12), .004, 'plain', (sx * .26, 0, 0)).turn(0, sx * 34, 0).move(0, .015, z_) for z_ in (-.80, -.02, .76) for sx in (-1, 1)]; chev = join(*ch).turn(-an, 0, 0).move(0, h / 2 + .055, 0).set(glow=.30)
    fl = [x_ for s in (-1, 1) for x_ in (stick((s * 1.46, .3, 1.40), (s * 1.48, 1.85, 1.42), .030, CREAM, 6, (0, 1), mat='wood'), ball(.055, GOLD, (s * 1.48, 1.89, 1.42), 1), Mesh([(s * 1.48, 1.82, 1.42), (s * 1.48, 1.44, 1.42), (s * 2.06, 1.62, 1.36), (s * 1.76, 1.735, 1.35), (s * 1.76, 1.535, 1.35)], [(0, 1, 4), (0, 4, 3), (3, 4, 2)], RED, 'cloth', [(0, .4), (0, 0), (.6, .2), (.3, .3), (.3, .1)], nn=[(0, .25, -1)] * 5).swayby(lambda v: np.clip(np.abs(v[:, 0]) - 1.48, 0, 1) * .5))]
    return dict(mesh=join(top, side, back, *bd, sn, chev, *fl, *[lump((.24, .13, .50), (s * 1.62, 0, z_), 1, i) for i, (s, z_) in enumerate(((-1, -.7), (1, -.5), (-1, .8), (1, .9)))]), meta=two())
def arch():
    """start and finish: candy poles, a thick garland with snow, bells, baubles and warm lights"""
    q = R(9); W, H = 5.4, 4.5; pt = line([(-W - .46, H - 1.15, -.05), (-W - .18, H - .10, 0), (-W * .55, H + .32, 0), (0, H + .50, 0), (W * .55, H + .32, 0), (W + .18, H - .10, 0), (W + .46, H - 1.15, -.05)], 61); po = [candy([(s * W, -.1, 0), (s * W, 2.2, 0), (s * W, H + .05, 0)], .225, .40, 10, m=24, round_=(0, 0)) for s in (-1, 1)]; g = garland(pt, .35, 19, .84, 3, core=(26, 6)); sp = [garland([(s * W + cos(a) * .29, .50 + a * .30, sin(a) * .29) for a in np.linspace(0, 4 * pi, 22)], .09, 10, .36, 5 + s, core=(22, 4)) for s in (-1, 1)]
    sn = snow_on(tube(pt[7:-7], .36, sharp=100, n=8), .27, .10, .45, 0, 560, 6, vary=.9); LP, _, LL = along(pt, np.linspace(.2, along(pt, [0])[2] - .2, 46)); LP = LP + np.stack([np.zeros(46), .20 * sin(np.arange(46) * 2.1), np.full(46, -.50)], 1); hb = [(-.80, .30, BLUE), (-.64, .62, RED), (-.49, .34, GOLD), (-.34, .70, (.86, .88, .92)), (-.21, .40, RED), (.21, .40, GOLD), (.34, .70, RED), (.49, .34, (.86, .88, .92)), (.64, .62, GOLD), (.80, .30, BLUE)]; hang = []
    for t, l, c in hb: y = H + .50 - .60 * t * t - .34; hang += [tube([(t * W, y, -.12), (t * W, y - l + .02, -.12)], .010, (.80, .70, .46), 3, caps=False), bauble(q.uniform(.165, .20), c, (t * W, y - l, -.12), 12)]
    bl = [bell(.33, .60, 12).turn(0, 0, s * 17).move(s * .20, H + .14, -.30) for s in (-1, 1)]; bw = [bow(1.0).move(0, H + .34, -.58)] + [bow(.72).move(s * (W + .02), H - .06, -.58) for s in (-1, 1)]; ft = [lump((.62, .26, .50), (s * W, 0, -.05), 1, 3 + s) for s in (-1, 1)] + [gift(.62, .50, .54, c, r_, tails=0).turn(0, a, 0).move(x, -.02, z) for x, z, a, c, r_ in ((W + .62, -.28, 14, GREEN, RED), (-W - .60, -.24, -18, BLUE, CREAM), (-W - .10, -.62, 24, GOLD, RED), (W + .06, -.60, -20, PLUM, GOLD))]
    k = np.arange(0, 61, 4); far = join(*[candy([(s * W, -.1, 0), (s * W, 2.2, 0), (s * W, H + .05, 0)], .19, .72, 5, m=12, round_=(0, 0)) for s in (-1, 1)], solidgarland(pt[k], .36, 15, 6, (.17, .34, .23)), tube(pt[8:-8][::4] + [0, .32, 0], .20, SN1, 5, leaf=.3), octa(LP[::3], .10, WARM), octa([(t * W, H + .1 - .6 * t * t - l, -.12) for t, l, c in hb], .18, [c for *_, c in hb], 0, 1.1, .8), *[box(s_ * 1.9, s_ * .8, .06, RED, 0, at=(x, y - s_ * .4, -.46)) for x, y, s_ in ((0, H + .30, .8), (-W, H - .1, .6), (W, H - .1, .6))], box(.7, .5, .3, GOLD, .1, at=(0, H - .4, -.3), gloss=.8))
    return dict(mesh=join(*po, g, *sp, sn, octa(LP, .074, WARM), *hang, *bl, *bw, *ft), far=far, meta=two(leafy=1, halo=[(*map(float, p), 1.15, (.85, .44, .13)) for p in LP[2::5]]))
# ---------- trees
def rings(H, W, y0, step, rmin=.20, p=.96):
    """heights and widths of the rings of branches: their ends lie on a cone and the next ring is as far away as this one is wide, so that a tree is closed up to its tip"""
    o, y = [], y0
    while y < H:
        r = W * max(0, 1 - (y - y0) / (H - y0)) ** p
        if r < rmin: break
        o.append((y, r)); y += step * r
    return o
hang_ = lambda w: np.maximum(w, 0) ** 1.25 + np.minimum(w, 0) * .5
def snowring(cx, y, r, a, rr, dr, T, q, valley=.60, bare=0.0, low=0):
    """the snow on one ring of branches: a round pillow on every branch, the green shows between them. dr = how much the branches hang, low = the light version"""
    n = len(a); big = n > 5 and not low; tt = T * q.uniform(.86, 1.20, n); ll = rr * np.where(q.random(n) < bare, .52, q.uniform(.84, .94, n)) * (.93 if low else 1); cols = ((-.34, .87, .60), (0, 1.0, 1.0), (.34, .87, .60), (.5, 0, .20)) if big else ((0, 1.0, 1.0), (.5, 0, .45)) if low else ((-.20, .95, .92), (.20, .95, .92), (.5, 0, .30)); bands = ((.10, 1.0), (.62, 1.12), (.97, .52), (.955, -.36)) if big else ((.08, 1.0), (.92, .72), (.91, -.36)); rows = [[] for _ in bands]
    for i in range(n):
        for da, kl, kh in cols:
            g = a[i] + da * 2 * pi / n; L = ll[i] * kl if kl else r * valley * q.uniform(.9, 1.1)
            for (u, h), row in zip(bands, rows): z = L * u; row.append((cx + cos(g) * z, y + dr * r * hang_(1 - z / r) + tt[i] * h * kh, sin(g) * z))
    m = len(rows[0]); P = np.concatenate([A(x) for x in rows]); f = []
    for b in range(len(bands) - 1): j = np.arange(m); k = (j + 1) % m; f += [np.stack([b * m + j, b * m + k, (b + 1) * m + k], 1), np.stack([b * m + j, (b + 1) * m + k, (b + 1) * m + j], 1)]
    f = np.concatenate(f); o = Mesh(P, f, sharp=135).solid(); o = o if o.nn[:m].mean(0)[1] > 0 else Mesh(P, f[:, ::-1], sharp=135).solid(); o.uv = o.v[:, [0, 2]].copy(); o = o.paint(snowcol); o.leaf += F(.35); return o
def greencone(cx, y, r, n, a0, k1, k2, dr, dy, c0, c1):
    """the dark inside of a ring of branches (the light version has only this)"""
    m = 2 * n; a = a0 + np.arange(m) / m * 2 * pi; e = np.arange(m) % 2 == 0; z = r * np.where(e, k1, k2); d = np.stack([cos(a), a * 0, sin(a)], 1); v = np.concatenate([A([cx, 0, 0]) + d * z[:, None] + np.outer(y + dr * r * hang_(1 - z / r) - dy * r * np.where(e, 1, .45), [0, 1, 0]), [[cx, y + dr * r * .92, 0]]]); i = np.arange(m)
    return Mesh(v, np.stack([i, np.full(m, m), (i + 1) % m], 1), np.concatenate([np.tile(A(c1), (m, 1)), [A(c0)]]), nn=np.concatenate([unit(d + [0, .45, 0]), [[0, 1, 0]]]), leaf=.6)
def firparts(seed, H=5.2, W=1.65, y0=.42, pw=.96, cap=None, step=.74, n0=7, n1=4, drop=.62, T=.24, c0=ND0, c1=(.40, .64, .47), lean=.08, bare=.06, far=(1.0, .92, 4), rmin=.20, tip=1.0):
    """a fir under deep snow: rings of hanging branches, a pillow of snow on each one"""
    q = R(seed); bark = (.42, .31, .24); o = [tube([[0, -.12, 0], [0, y0 + drop * W * .8, 0]], [W * .125, W * .085], bark, 6, 'bark', caps=False)]; fo = [tube([[0, -.12, 0], [0, y0 + W * .4, 0]], [W * .125, W * .09], bark, 4, 'bark', caps=False)]; M, G = [[] for _ in range(4)], [[] for _ in range(4)]; tips = []; rg = rings(H, W, y0, step, rmin, pw); X = lambda y: lean * (y / H) ** 1.5; dirs = lambda a: np.stack([cos(a), a * 0, sin(a)], 1); up = A([0, 1, 0])
    for y, r in rg:
        t = 1 - r / W; n = max(n1, int(round(n0 * (1 - t) + (n1 - .4) * t))); a = q.uniform(0, 6.28) + (np.arange(n) + q.uniform(-.13, .13, n)) / n * 2 * pi; rr = r * q.uniform(.88, 1.10, n); c = A([X(y), y, 0]); st = pi / n; at = lambda aa, z, dy: c + dirs(aa) * z[:, None] + np.outer(drop * r * hang_(1 - z / r) + dy * r, up); one = np.ones(n)
        for L, x in zip(M, (at(a, rr * .22, .02), at(a, rr * 1.08, .02), unit(dirs(a) * drop + up), dirs(a) * .8 + up * .6)): L.append(x)
        for da, b, e, dy in ((st, .50, 1.0, -.24), (.35 * st, .62, .98, -.34)):
            aa = a + da
            for L, x in zip(G, (at(aa, rr * b, -.02), at(aa, rr * e, dy), unit(dirs(aa) + up * .55), dirs(aa) + up * .30)): L.append(x)
        o += [greencone(c[0], y, r, n, a[0], .90, .74, drop, .16, (.045, .10, .085), (.075, .16, .125)), snowring(c[0], y, r, a, rr, drop, T * (.40 + .60 * r / W), q, bare=bare)]; tips.append((at(a, rr * 1.02, -.02), a, y, r))
    fs, fd, fn = far
    for y, r in rings(H, W, y0, fs, max(.24, rmin * .9), pw): n = fn; a = q.uniform(0, 6.28) + np.arange(n) / n * 2 * pi; fo += [greencone(X(y), y, r, n, a[0], 1.12, .90, fd, .30, (.07, .16, .12), (.15, .30, .20)), snowring(X(y), y, r, a, np.full(n, r), fd, T * (.5 + .6 * r / W), q, .56, low=1)]
    y, r = rg[-1]; yt = y + drop * r * .55; h = max(H + .10 - yt, .3); k = 4; a = np.arange(k) / k * 2 * pi + .5; b = np.tile([X(yt), yt - .02, 0], (k, 1)); L_ = h * .80
    lead = twigs(b + dirs(a) * .02, b + dirs(a) * L_ * .46 + up * L_ * .50, dirs(a) - up * .3, dirs(a) + up * .5, c0, tuple(A(c1) * .8), .60, 0, .10, 5); cone = lambda n: (lambda m: m.set(leaf=.35))(lathe([(.03, 0), (.115 * tip, .05 * h), (.090 * tip, .32 * h), (.045 * tip, .70 * h), (0, h)], SN1, n, sharp=135)).move(X(yt), yt + .02, 0); o += [cone(6) if cap is None else lump(cap, (0, y + drop * r * .8, 0), 1, 3, .06, -.6)]; fo += [cone(4) if cap is None else lump(cap, (0, y + drop * r * .8, 0), 0, 3, .06, -.6)]
    cat = lambda L: [np.concatenate(x) for x in L]; tw = join(twigs(*cat(M), c0, c1, .90, 0, .10, seed), twigs(*cat(G), tuple(A(c0) * .8), tuple(A(c1) * .74), 1.30, 0, .08, seed + 1), lead); return dict(o=o, fo=fo, tw=tw, tips=tips, X=X)
def fir(seed, **k):
    def f(): p = firparts(seed, **k); H = k.get('H', 5.2); m = join(*p['o'], p['tw']).swayby(lambda v: .30 * np.clip(v[:, 1] / H, 0, 1) ** 1.6); return dict(mesh=m, far=join(*p['fo']), meta=two(leafy=1, aofar=2.6))
    return f
def star3(r, k=.46, n=5):
    """a star with raised middle on both sides, every ray with a light and a dark half"""
    m = 2 * n; a = np.arange(m) / m * 2 * pi + pi / 2; q = np.where(np.arange(m) % 2 == 0, 1, k) * r; P = np.stack([cos(a) * q, sin(a) * q, a * 0], 1); v, c = [], []
    for z in (-1, 1):
        for i in range(m): v += [P[i], P[(i + 1) % m], (0, 0, z * r * .26)][::z]; c += [(1.0, .84, .42) if (i + (z > 0)) % 2 else (.93, .56, .13)] * 3
    return Mesh(v, np.arange(len(v)).reshape(-1, 3), A(c), gloss=.5, glow=.62, sharp=10)
def swag(tips, s, sag=.17, pull=.13, k=1.03):
    """points of a string that hangs from branch to branch: s = places between two branches (0 to 1)"""
    o = []
    for e, a, y, r in tips:
        n = len(a); R_ = np.hypot(e[:, 0], e[:, 2])
        for i in range(n):
            j = (i + 1) % n; b = a[j] + (2 * pi if j == 0 else 0)
            for u in s: g = a[i] + (b - a[i]) * u; w = sin(pi * u); z = (R_[i] * (1 - u) + R_[j] * u) * (k - pull * w); o.append((cos(g) * z, e[i, 1] * (1 - u) + e[j, 1] * u - sag * r * w, sin(g) * z))
    return A(o)
def xmas():
    """the big Christmas tree: baubles, a golden ribbon and lights that hang from branch to branch, a star, presents"""
    H = 8.3; p = firparts(21, H=H, W=2.75, y0=.72, step=.68, n0=10, n1=4, drop=.56, T=.25, lean=0, bare=.16, c1=(.36, .62, .42), far=(.92, .84, 6), rmin=.30, tip=1.5); q = R(12); C = [RED, GOLD, (.88, .90, .94), RED, GOLD, BLUE]; o = p['o'] + [p['tw']]; far = p['fo']; BP, BC, j = [], [], 0; tp = p['tips']
    for k, (e, a, y, r) in enumerate(tp[:-1]):
        for i in range(k % 2, len(a), 2):
            b = q.uniform(.17, .215) * (1 - k * .055); z = tuple(e[i] * [.98, 1, .98] - [0, b * .75, 0]); BP.append(z); BC.append(C[j % 6]); o.append(ball(b, C[j % 6], z, 1 if z[2] < .4 and k < 6 else 0)); j += 1
    LP = np.concatenate([swag(tp[:5], (.08, .50)), swag(tp[5:], (.5,))]); o.append(octa(LP - [0, .03, 0], .078, WARM)); far += [octa(LP[::3], .13, WARM), octa(A(BP)[::2], .21, BC[::2], 0, 1, .8)]
    for tq in tp[:-1]:
        w = swag([tq], (0, .33, .67), .20, .16, .97); m = len(w); v = np.stack([w - [0, .045, 0], w + [0, .045, 0]], 1).reshape(-1, 3); i = np.arange(m) * 2; k = (i + 2) % (2 * m); o.append(Mesh(v, np.concatenate([np.stack([i, i + 1, k + 1], 1), np.stack([i, k + 1, k], 1)]), GOLD, gloss=.8, glow=.10, nn=np.repeat(unit(w * [1, 0, 1] + [0, .6 * tq[3], 0]), 2, 0)))
    star = star3(.66).move(0, H + .42, 0); g = [gift(w, h, d, c, r_, tails=0).turn(0, a, 0).move(x, -.03, z) for w, h, d, c, r_, a, x, z in ((.84, .64, .74, RED, GOLD, 12, -1.45, -2.35), (.64, .52, .60, BLUE, CREAM, -20, -.58, -2.75), (.96, .48, .70, GREEN, RED, 6, .42, -2.55), (.60, .80, .58, GOLD, RED, -14, 1.42, -2.40), (.52, .40, .48, PLUM, GOLD, 30, .02, -3.15))]; base = [lump((2.6, .24, 2.6), (0, 0, -.4), 2, 6, .10)]
    return dict(mesh=join(*o, star, *g, *base), far=join(*far, star, base[0], *[box(.8, .6, .6, c, 0, at=(x, 0, -2.5)) for x, c in ((-1.3, RED), (-.4, BLUE), (.5, GREEN), (1.4, GOLD))]), meta=two(leafy=1, aofar=3.0, halo=[(0, H + .42, -.1, 3.8, (1.0, .66, .24))] + [(*map(float, x * [1.04, 1, 1.04]), 1.30, (.80, .42, .13)) for x in LP[1::7]]))
def birch(seed=5, H=5.4):
    """a bare birch: snow along its branches, white frost on its twigs"""
    def f():
        q = R(seed); p = line([(0, -.12, 0), (.06, H * .3, .04), (-.07, H * .64, -.05), (.08, H, .06)], 13); o = [tube(p, np.interp(np.linspace(0, 1, 13), [0, .06, .5, 1], [.20, .150, .105, .020]), (.90, .88, .85), 7, 'bark', caps=False).paint(lambda v, n: mix(np.broadcast_to(V(.95, .93, .90), v.shape), V(.17, .15, .16), smooth(.60, .72, vnoise(v * V(2.2, 5.5, 2.2) + 3)) * .95))]; B, E, D = [], [], []
        for k in range(13):
            t = .26 + .70 * k / 12; b = along(p, [t * H])[0][0]; a = k * 2.4 + q.uniform(-.3, .3); L = H * (.38 - .24 * t) * q.uniform(.9, 1.15); d = A([cos(a), 0, sin(a)]); br = line([b, b + d * L * .42 + [0, L * .44, 0], b + d * L * .80 + [0, L * .80, 0], b + d * L * 1.08 + [0, L * .92, 0]], 5); o += [tube(br, A([.055, .040, .028, .017, .006]) * (1.25 - t), (.40, .32, .30), 3, 'bark', caps=False), tube(br[:4] + [0, .028, 0], A([.046, .044, .034, .010]) * (1.3 - t), SN1, 3, caps=False, leaf=.35)]
            for u in np.linspace(.26, 1.0, 9): x, T_, _ = along(br, [u * along(br, [0])[2]]); e = unit(T_[0] * .9 + q.normal(size=3) * .52 + A([0, .12, 0])); B.append(x[0]); E.append(x[0] + e * q.uniform(.42, .80) * (1.15 - .4 * t)); D.append(unit(np.cross(e, q.normal(size=3))))
        B, E, D = A(B), A(E), A(D); n = len(B); tw = Mesh(np.stack([B - D * .012, B + D * .012, E], 1).reshape(-1, 3), np.arange(n * 3).reshape(-1, 3), (.40, .33, .32), sharp=20)
        fr = lambda i, wd, k: (lambda m: m.set(glow=.30))(twigs(B[i] + (E - B)[i] * .12, B[i] + (E - B)[i] * k, D[i], unit(E[i] - [0, H * .5, 0]) + [0, .45, 0], (.90, .92, 1.0), (1.0, 1.0, 1.0), wd, 0, .3, 3, .05, ao0=.95)); return dict(mesh=join(*o, tw, fr(np.arange(n), .40, 1.10), lump((.40, .12, .36), (0, 0, 0), 1, 3)), far=join(tube(p[::3], np.interp(np.linspace(0, 1, 5), [0, .5, 1], [.17, .11, .02]), (.80, .78, .76), 4, 'bark', caps=False), *o[1:13:3], fr(np.arange(0, n, 4), .95, 1.6)), meta=two(leafy=1))
    return f
# ---------- what stands beside the road
def robin():
    """a small round bird, .24 high, looks to -Z"""
    o = [blob((.088, .088, .108), (.42, .34, .28), (0, .115, .01), 1), blob((.074, .076, .080), (.90, .36, .12), (0, .118, -.040), 1), blob(.066, (.40, .32, .26), (0, .212, -.030), 1), blob((.050, .046, .040), (.90, .38, .14), (0, .200, -.060), 0), box(.045, .016, .13, (.34, .27, .23), .005, at=(0, .105, .10)).turn(-14, 0, 0), lathe([(.013, 0), (0, .042)], (.26, .22, .20), 5).turn(-92, 0, 0).move(0, .214, -.092)]
    return join(*o, *[blob(.0115, (.04, .035, .04), (s * .038, .228, -.080), 0, gloss=1) for s in (-1, 1)], *[tube([(s * .028, .045, 0), (s * .030, -.01, -.01)], .008, (.5, .34, .22), 3, caps=False) for s in (-1, 1)])
def window(w, h, sh=None, n=1):
    """a lit window that looks to -Z, middle of its lower edge at the origin"""
    T = (.92, .89, .83); o = [Mesh([(-w / 2, 0, -.03), (w / 2, 0, -.03), (w / 2, h, -.03), (-w / 2, h, -.03), (0, h * .42, -.03)], [(0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0)], A([(1.0, .56, .17)] * 4 + [(1.0, .84, .48)]), nn=[(0, 0, -1)] * 5, glow=.95)]; o += [box(w + .16, .08, .10, T, 0, at=(0, y, -.02)) for y in (-.08, h)] + [box(.08, h, .10, T, 0, at=(x, 0, -.02)) for x in (-w / 2 - .04, w / 2 + .04)] + [box(.045, h, .06, T, 0, at=(0, 0, -.03)), box(w, .045, .06, T, 0, at=(0, h * .5, -.03))]
    if sh: o += [box(.30, h + .10, .06, sh, .02, 'wood', (x, -.05, -.02), grain='y') for x in (-w / 2 - .25, w / 2 + .25)]
    return join(*o, lump((w * .62, .11, .12), (0, -.02, -.10), 1, n, .1))
def ringwreath(r=.24, w=.07): return join(tube([(cos(t) * r, sin(t) * r, 0) for t in np.linspace(0, 2 * pi, 12)], w, (.15, .32, .20), 5, 'straw', caps=False).rough(w * .3, 7, 2), octa([(cos(t) * r, sin(t) * r, -w * .95) for t in np.arange(6) / 6 * 2 * pi + .3], .030, (.88, .10, .08), 0, 1, .7), bow(.16).move(0, -r, -w * 1.2))
def cabin():
    """a log cabin under deep snow, light in the windows"""
    W, D, RH = 5.4, 6.0, 2.75; q = R(5); r = .158; f = -D / 2; o = [box(W + .5, .44, D + .5, (.40, .40, .45), .06, 'stone', (0, -.06, 0))]; LC = [(.60, .38, .22), (.66, .43, .26), (.54, .33, .20)]; dd = .275; y0 = .38 + r; ye = y0 + 9 * dd - .02; hw = W / 2; cc = lambda i: tuple(A(LC[i % 3]) * q.uniform(.92, 1.08)); rg = ((1.0, .95),)
    for i in range(9):
        for s in (-1, 1): o += [stick((s * hw, y0 + i * dd, f - .34), (s * hw, y0 + i * dd, -f + .34), r, cc(i), 6, rings=rg), stick((-hw - .34, y0 + (i + .5) * dd - .02, s * D / 2), (hw + .34, y0 + (i + .5) * dd - .02, s * D / 2), r, cc(i + 1), 6, rings=rg)]
    for i in range(9): y = ye + (i + .4) * dd; x = hw * (1 - (y - ye) / RH) + .02; o += [stick((-x, y, s * D / 2), (x, y, s * D / 2), r, cc(i + 2), 6, rings=rg) for s in (-1, 1)] if x > .2 else []
    an = np.arctan2(RH, hw); sl = np.hypot(hw, RH) * 1.215; ry = ye + RH + .10; dr = lambda s, t: A([s * cos(an) * sl * t, ry - sin(an) * sl * t, 0]); roof = [box(sl, .12, D + 1.5, DARKW, .02, 'wood', (0, -.06, 0), grain='z').turn(0, 0, -s * np.degrees(an)).move(*dr(s, .5)) for s in (-1, 1)]; sn = snow_on(roof, .50, .14, .25, 1, 800, 3, vary=.34, soft=.9); zf = f - .78
    trim = [box(sl * 1.0, .24, .09, (.70, .14, .11), .02, 'wood', (0, -.12, 0)).turn(0, 0, -s * np.degrees(an)).move(*(dr(s, .5) + [0, -.17, zf])) for s in (-1, 1)]; ice = A([dr(s, t) + [0, -.30, zf] for s in (-1, 1) for t in np.linspace(.12, .97, 9) + q.uniform(-.03, .03, 9)] + [dr(s, .985) + [0, -.06, z] for s in (-1, 1) for z in (-2.9, -1.6, -.5, .9, 2.2)]); bulbs = A([dr(s, t) + [0, -.16 - .05 * (i % 2), zf - .10] for s in (-1, 1) for i, t in enumerate(np.linspace(.05, .97, 12))])
    g = f - r - .03; o += [box(1.24, 2.06, .10, (.92, .89, .83), .02, 'wood', (0, .36, g + .02)), box(.98, 1.88, .14, (.13, .38, .30), .03, 'wood', (0, .38, g), grain='y'), blob(.05, GOLD, (.36, 1.22, g - .10), 0, gloss=.9), ringwreath(.23, .075).move(0, 1.52, g - .14), box(1.6, .20, .70, (.48, .47, .50), .04, 'stone', (0, 0, g - .30)), lump((.86, .10, .34), (0, .20, g - .38), 1, 4)]
    o += [window(.98, .98, (.70, .14, .11), i).move(x, 1.14, g) for i, x in enumerate((-1.72, 1.72))] + [window(.84, .80, None, 3).move(0, ye + .42, g + .01)] + [window(.95, .95, (.70, .14, .11), 5 + s).turn(0, 90 * s, 0).move(s * -(hw + r + .03), 1.14, z) for s in (-1, 1) for z in (-1.0,)]; o += [box(.14, .20, .14, (1.0, .80, .42), .02, at=(.86, 1.78, g - .12), glow=.95), lathe([(.15, 0), (0, .13)], IRON, 4).turn(0, 45, 0).move(.86, 1.98, g - .12)]
    o += [box(.82, 2.5, .82, (.60, .33, .27), .03, 'brick', (1.25, 3.9, .9)), box(1.0, .16, 1.0, (.46, .45, .48), .04, 'stone', (1.25, 6.36, .9)), lump((.54, .34, .54), (1.25, 6.52, .9), 1, 6, .1, -.1)] + [lump((a, b, c), (x, 0, z), 1, i) for i, (a, b, c, x, z) in enumerate(((1.3, .42, .62, -2.0, g - .1), (1.1, .36, .55, 2.1, g - .1), (.6, .44, 1.7, -hw - .5, .3), (.6, .40, 1.9, hw + .5, .1), (.7, .3, .5, -hw - .4, g)))]
    w = (.90, .45, .13); return dict(mesh=join(*o, *roof, *trim, sn, icicles(ice, q.uniform(.22, .62, len(ice)), .055), octa(bulbs, .075, BULB)), meta=two(aofar=3.0, halo=[(-1.72, 1.62, g - .3, 2.4, w), (1.72, 1.62, g - .3, 2.4, w), (0, ye + .85, g - .3, 2.0, w), (.86, 1.88, g - .3, 1.6, w), (-hw - .45, 1.6, -1.0, 2.2, w), (hw + .45, 1.6, -1.0, 2.2, w)]))
def heart(r, c, ic=CREAM):
    """a gingerbread heart that hangs from the origin and looks to -Z"""
    t = np.linspace(0, 2 * pi, 13)[:-1]; p = np.stack([16 * sin(t) ** 3, 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)], 1) / 17 * r + [0, -r * 1.05]; n = 12; F0 = np.column_stack([p, np.full(n, -.03)]); F1 = np.column_stack([p, np.full(n, .03)]); i = np.arange(n); j = (i + 1) % n; o = [Mesh(np.concatenate([F0, [[0, -r * .95, -.045]]]), np.stack([i, j, i * 0 + n], 1), c, 'plaster', nn=[(0, 0, -1)] * 13), Mesh(np.concatenate([F0, F1]), np.concatenate([np.stack([i, i + n, j + n], 1), np.stack([i, j + n, j], 1)]), tuple(A(c) * .8))]
    q = p * .74 + [0, -r * .28]; return join(*o, tube(np.column_stack([q, np.full(n, -.045)])[[*range(n), 0]], .013, ic, 3, caps=False), octa([(0, -r * .95, -.055)], r * .16, RED, 0, 1, .7))
def stall():
    """a stall of the Christmas market"""
    W, D = 3.4, 1.8; z0 = -D / 2; q = R(3); o = [box(.13, y, .13, WOOD, .02, 'wood', (s * W / 2, -.05, z)) for s in (-1, 1) for z, y in ((z0, 2.52), (D / 2, 2.92))] + [box(W / 9 - .012, .90, .06, tuple(A((.62, .40, .25)) * q.uniform(.86, 1.12)), 0, 'wood', (-W / 2 + W * (i + .5) / 9, 0, z0 - .02), grain='y') for i in range(9)] + [box(W + .36, .08, .66, WOOD2, .025, 'wood', (0, .90, z0 + .06)), box(.06, .90, D, WOOD, 0, 'wood', (-W / 2, 0, 0)), box(.06, .90, D, WOOD, 0, 'wood', (W / 2, 0, 0)), box(W, 2.5, .06, (.42, .28, .19), 0, 'wood', (0, 0, D / 2), grain='x'), box(W + .1, .12, .12, WOOD, .02, 'wood', (0, 2.36, z0))]
    an = np.degrees(np.arctan2(.42, D)); roof = box(W + .66, .09, D + .95, DARKW, .02, 'wood', (0, 0, 0), grain='z').turn(-an, 0, 0).move(0, 2.70, 0); sn = snow_on(roof, .30, .09, .4, 1, 380, 4, vary=.5); a0, a1 = A([2.46, z0 - .46]), A([2.06, z0 - .98]); aw = []; k = 11
    for i in range(k):
        x0, x1 = -W / 2 - .33 + (W + .66) * i / k, -W / 2 - .33 + (W + .66) * (i + 1) / k; c = RED if i % 2 == 0 else CREAM; aw.append(Mesh([(x0, *a0), (x1, *a0), (x1, *a1), (x0, *a1)], [(0, 1, 2), (0, 2, 3)], c, 'cloth', [(0, 0), (.3, 0), (.3, .6), (0, .6)], nn=[(0, .75, -.6)] * 4)); t = np.linspace(0, pi, 6); m = (x0 + x1) / 2; h = (x1 - x0) / 2; v = np.column_stack([m - cos(t) * h, a1[0] - .05 - sin(t) * .17, t * 0 + a1[1]]); aw.append(Mesh(np.concatenate([[(x0, a1[0], a1[1]), (x1, a1[0], a1[1])], v]), [(0, 1, 7), (0, 7, 2), *[(2, r_ + 1, r_) for r_ in range(3, 7)]], tuple(A(c) * .94), 'cloth', nn=[(0, .1, -1)] * 8))
    jar = lambda x, c, h=.30: join(lathe([(.10, .0), (.115, .03), (.115, h * .74), (.085, h * .90)], c, 8, gloss=.8, sharp=60), lathe([(.095, h * .88), (.095, h * 1.02), (0, h * 1.04)], RED, 8, sharp=50)).move(x, .98, z0 - .06); li = lights([(-W / 2 - .33, 2.02, z0 - 1.02), (-W / 4, 1.86, z0 - 1.03), (0, 2.0, z0 - 1.02), (W / 4, 1.86, z0 - 1.03), (W / 2 + .33, 2.02, z0 - 1.02)], 13, .050, WARM, 13)
    st = join(starflat(.34, (1.0, .84, .40), glow=.85).turn(0, 180, 0), starflat(.34, (1.0, .84, .40), glow=.85)).move(0, 3.22, -.55); hs = [heart(q.uniform(.15, .19), (.60, .34, .15)).move(x, 2.34 - q.uniform(0, .08), z0 - .02) for x in (-1.25, -.72, -.18, .36)]; lan = lantern(.16, .32).move(1.02, 1.62, z0 + .10); cn = [candy([(x, .98, z), (x + .01, 1.30, z), (x + s * .07, 1.38, z), (x + s * .13, 1.29, z)], .020, .06, 4, m=16, round_=(0, 0)) for x, z, s in ((.10, z0 - .02, 1), (.05, z0 + .05, -1), (.16, z0 + .06, 1))]
    return dict(mesh=join(*o, roof, sn, *aw, jar(-1.38, (.90, .30, .20)), jar(-1.08, (.95, .75, .30), .25), jar(-.80, (.40, .68, .42), .34), lathe([(.09, 0), (.10, .24), (.085, .24), (0, .2)], (.80, .84, .88), 8, gloss=.4).move(.10, .97, z0 + .02), *cn, *hs, gift(.42, .30, .34, GREEN, RED, tails=0).move(.55, .98, z0 + .04), gift(.32, .40, .32, PLUM, GOLD, tails=0).turn(0, 14, 0).move(1.02, .98, z0 + .06), lan, tube([(1.02, 2.0, z0 + .1), (1.02, 2.4, z0 + .1)], .012, IRON, 3, caps=False), li, st, ringwreath(.21, .07).move(0, .46, z0 - .12), lump((1.5, .20, .40), (-.5, 0, z0 - .12), 1, 2), lump((.6, .26, .5), (1.6, 0, z0), 1, 5), lump((.5, .24, .7), (-1.75, 0, .2), 1, 7)), meta=two(aofar=2.4, halo=[(1.02, 1.80, z0 - .15, 2.3, (.95, .48, .14))] + [(x, 1.92, z0 - 1.08, 1.15, (.75, .38, .11)) for x in (-1.45, -.5, .5, 1.45)] + [(0, 3.22, -.6, 1.8, (.85, .55, .18))]))
def snowman():
    M = S.Model('s'); M.add(S.ell((0, .42, 0), (.50, .47, .49)), 'b', 0); M.add(S.ball((0, 1.05, 0), .355), 'b', .07); M.add(S.ball((0, 1.565, 0), .265), 'b', .05); m = sdf(M, 620, .05, color=snowcol); m.leaf += F(.40); K = (.10, .10, .13); q = R(2)
    hat = join(lathe([(.0, .0), (.315, .0), (.325, .035), (.200, .050), (.190, .20), (.212, .36), (0, .37)], (.15, .16, .22), 12, 'cloth', sharp=50), lathe([(.200, .055), (.212, .06), (.208, .125), (.196, .13)], RED, 12, 'cloth'), lump((.20, .075, .20), (0, .37, 0), 1, 3, .1, -.1), lump((.10, .04, .07), (-.22, .045, -.13), 0, 4)).turn(-5, 0, 9).move(.0, 1.745, .01); arm = [tube(line([(s * .30, 1.12, 0), (s * .58, 1.30, -.06), (s * .84, 1.48 if s > 0 else 1.24, -.10)], 4), [.028, .024, .018, .012], (.36, .25, .18), 4, 'bark') for s in (-1, 1)] + [tube([(s * .70, 1.38 if s > 0 else 1.27, -.08), (s * .86, 1.36 if s > 0 else 1.38, -.12)], .012, (.36, .25, .18), 3) for s in (-1, 1)]; mit = [join(blob((.075, .10, .055), RED, (0, .06, 0), 1, mat='cloth'), blob((.03, .05, .03), RED, (.075, .02, 0), 0)).turn(0, 0, -s * 28).move(s * .86, y, -.11) for s, y in ((1, 1.48), (-1, 1.22))]
    face = [blob(.032, K, (s * .088, 1.625, -.248), 0, gloss=.5) for s in (-1, 1)] + [blob(.019, K, (x, 1.478 + 2.3 * x * x, -.246 + 1.2 * x * x), 0) for x in (-.115, -.06, 0, .06, .115)] + [lathe([(.048, 0), (.034, .10), (0, .25)], (.96, .46, .12), 7).turn(-94, 0, 6).move(0, 1.565, -.245)] + [blob(.034, K, (0, y, z), 0, gloss=.5) for y, z in ((1.20, -.325), (1.04, -.360), (.88, -.335))]
    return dict(mesh=join(m, hat, *arm, *mit, *face, scarf(.225, 1.335, 0, .062, (.14, .42, .32), CREAM, 1, 1, .42), lump((.62, .14, .6), (0, 0, 0), 1, 5), lump((.3, .12, .24), (-.40, 0, -.40), 1, 6)), meta=two())
def lamp():
    """a street lamp with a garland and a bow"""
    H = 2.75; post = lathe([(.21, -.06), (.20, .10), (.145, .17), (.115, .44), (.075, .52), (.056, .60), (.050, H - .30), (.080, H - .24), (.050, H - .16), (.055, H - .02), (.14, H + .03), (0, H + .03)], IRON, 7, gloss=.45, sharp=40); bar = tube([(-.34, H - .42, 0), (.34, H - .42, 0)], .020, IRON, 4, gloss=.4); kn = [ball(.042, GOLD, (s * .36, H - .42, 0), 0) for s in (-1, 1)]; g = solidgarland([(cos(a) * .10, .72 + a * .118, sin(a) * .10) for a in np.linspace(0, 4 * pi, 15)], .062, 24, 4); hd = lantern(.215, .46).move(0, H + .02, 0); sn = lump((.275, .125, .275), (0, H + .56, 0), 1, 3, .10, -.1); b = [bow(.28).turn(0, -90, 0).move(.10, H - .50, 0)]
    return dict(mesh=join(post, bar, *kn, g, hd, sn, *b, octa([(cos(a) * .165, .72 + a * .118, sin(a) * .165) for a in np.linspace(.6, 4 * pi - .4, 9)], .032, WARM), lump((.40, .15, .40), (0, 0, 0), 1, 2)), meta=two(halo=[(0, H + .27, 0, 2.7, FIRE)]))
def parcels():
    g = [gift(.86, .62, .74, RED, GOLD, tails=.6).turn(0, 10, 0).move(-.40, -.02, .06), gift(.64, .78, .62, BLUE, CREAM, tails=.6).turn(0, -14, 0).move(.44, -.02, .10), gift(.52, .36, .50, GREEN, RED, tails=0).turn(0, 24, 0).move(-.34, .62, .04), gift(.44, .30, .42, GOLD, RED, tails=0).turn(0, -8, 0).move(.05, -.02, -.52), gift(.34, .34, .34, PLUM, GOLD, tails=0).turn(0, 30, 0).move(.74, -.02, -.44)]; return dict(mesh=join(*g, snow_on(g, .055, .055, .6, 0, 200, 3, keep=lambda x, y, z: y > .55 and vnoise(A([[x * 3.6, y, z * 3.6]], F))[0] > .50, vary=.4), lump((.6, .13, .3), (-.6, 0, -.36), 1, 1), lump((.5, .12, .3), (.45, 0, -.62), 1, 2)), meta=two())
def sign():
    o = [stick((0, -.1, 0), (.02, 1.46, 0), .070, WOOD, 7, (0, 1), mat='wood')]
    for y, s, w, c, a in ((1.12, 1, 1.0, WOOD2, 3), (.74, 1, .82, (.76, .55, .36), -4)): o.append(join(box(w, .30, .07, c, .025, 'wood', (.06, 0, 0)), Mesh([(.06 + w / 2, 0, -.035), (.06 + w / 2 + .24, .15, -.035), (.06 + w / 2, .30, -.035), (.06 + w / 2, 0, .035), (.06 + w / 2 + .24, .15, .035), (.06 + w / 2, .30, .035)], [(0, 2, 1), (3, 4, 5), (0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)], c, 'wood', [(0, 0), (.15, .24), (.3, 0)] * 2)).turn(0, 0, a).move(0, y, -.10))
    m = join(*o); return dict(mesh=join(m, snow_on(m, .11, .045, .4, 1, 240, 3, vary=.6), robin().turn(0, -24, 0).move(-.28, 1.52, -.10), lump((.34, .13, .30), (0, 0, 0), 1, 2), bow(.13).move(0, .62, -.09)), meta=two())
def stump():
    t = lathe([(.60, -.06), (.46, .10), (.41, .36), (.42, .50), (.41, .52)], (.44, .32, .24), 12, 'bark', sharp=60).rough(.05, 2.4, 4); cap = disc((0, .505, 0), (0, 1, 0), .425, 12, CUT, 1, rings=((.4, 1.05), (.7, .86), (.92, 1.0), (1.0, .55))); root = [tube([[cos(a) * .36, .14, sin(a) * .36], [cos(a) * .66, .03, sin(a) * .66], [cos(a) * .86, -.06, sin(a) * .86]], [.16, .10, .03], (.42, .31, .23), 5, 'bark', caps=False) for a in (.4, 1.9, 3.3, 4.9)]; m = join(t, cap, *root); return dict(mesh=join(m, snow_on(m, .20, .06, .5, 0, 260, 5, keep=lambda x, y, z: y > .3 and x - z * .5 > -.16, vary=.5), robin().turn(0, 30, 0).move(-.24, .53, -.12), lump((.4, .14, .3), (-.40, 0, -.36), 1, 1), lump((.42, .12, .3), (.45, 0, -.30), 1, 2), shroom_(.24, .15, 3).move(-.10, .02, -.62), shroom_(.17, .11, 5).move(.10, .02, -.60)), meta=two())
def shroom_(h, r, seed=0, cap=(.84, .17, .11), snow=1):
    o = [lathe([(r * .36, -.03), (r * .27, h * .5), (0, h * .82)], (.95, .91, .83), 7), lathe([(0, h * .70), (r * .97, h * .72), (r * .97, h * .86), (r * .70, h * 1.06), (r * .30, h * 1.18), (0, h * 1.20)], cap, 10, gloss=.3)]; q = R(seed)
    o += [lump((r * .60, r * .20, r * .60), (0, h * 1.16, 0), 0, seed, .1, -.6)] if snow else []; o += [blob((r * .13, r * .06, r * .13), (.97, .95, .90), (cos(a) * r * .82, h * .97, sin(a) * r * .82), 0) for a in q.uniform(0, 6.28, 1) + np.arange(4) * 1.57]; return join(*o).turn(q.normal() * 6, q.uniform(0, 360), q.normal() * 6)
def shroom(): return dict(mesh=join(shroom_(.40, .24, 1), shroom_(.26, .16, 2).move(.30, 0, -.08), lump((.42, .09, .34), (.04, 0, .06), 1, 3)), meta=dict(noshade=1, max=66))
def strip(w, T, d, y=0, n=7, seed=0, lip=.35):
    """a long soft heap of snow along X with flat ends that fit the next piece"""
    x = np.linspace(-w, w, n); c = A([(-d, -lip), (-d * 1.05, .28), (-d * .62, .86), (0, 1), (d * .62, .86), (d * 1.05, .28), (d, -lip)]); m = len(c); k = 1 + (np.array([vnoise(A([[u * 1.3, 3, seed]], F))[0] for u in x]) - .5) * .8 * np.sin((x + w) / (2 * w) * pi); P = np.stack([np.repeat(x, m), y + (c[:, 1] * T * k[:, None]).reshape(-1), (c[:, 0] * (.6 + .4 * k[:, None])).reshape(-1)], 1); i = (np.arange(n - 1)[:, None] * m + np.arange(m - 1)).reshape(-1); f = np.concatenate([np.stack([i, i + 1, i + m + 1], 1), np.stack([i, i + m + 1, i + m], 1)]); o = Mesh(P, f, sharp=140).solid(); o = o if o.nn[:, 1].mean() > 0 else Mesh(P, f[:, ::-1], sharp=140).solid(); o.uv = o.v[:, [0, 2]].copy(); o = o.paint(snowcol); o.leaf += F(.35); return o
def fenced():
    """a light fence with snow and a string of lights from post to post"""
    pl = [box(2 * W2, .19, .07, tuple(A(c) * k), 0, 'wood', (0, y, 0)) for y, c, k in ((.22, WOOD2, .90), (.56, WOOD, 1.05))]; po = [stick((x, -.08, 0), (x, 1.12, 0), .095, WOOD, 6, (0, 1), mat='wood') for x in (-.95, .95)]; pa = line([(-W2, .92, 0), (-.95, 1.10, 0), (0, .88, 0), (.95, 1.10, 0), (W2, .92, 0)], 9); q = line(pa, 17)[1::2]
    return dict(mesh=join(*pl, *po, strip(W2, .15, .085, .77, 8, 1), strip(W2, .15, .30, -.02, 5, 4, .1), *[lump((.13, .09, .13), (x, 1.11, 0), 0, 1, .05, -.3) for x in (-.95, .95)], tube(pa, .010, (.09, .13, .10), 3, caps=False), octa(q - [0, .045, 0], .062, BULB)), meta=two(halo=[(0, .86, 0, .95, (.75, .34, .10))]))
def walled():
    """a light stone wall under snow"""
    q = R(6); o = [box(2 * W2, .84, .34, (.17, .17, .20), 0, 'stone')]; C = [(.52, .48, .46), (.42, .39, .39), (.62, .55, .48), (.47, .43, .41)]; y = -.03
    for r_, (h, n) in enumerate(((.44, 4), (.40, 5))):
        x = np.cumsum(np.concatenate([[0], q.uniform(.75, 1.25, n)])); x = x / x[-1] * 2 * W2 - W2
        for i in range(n): b = box(x[i + 1] - x[i] - .02, h - .012, .50 + q.uniform(-.04, .04), tuple(A(C[(i * 3 + r_ * 5) % 4]) * q.uniform(.9, 1.12)), .075, 'stone', ((x[i] + x[i + 1]) / 2, y, 0), sharp=60).solid(); b.f = b.f[np.abs(np.cross(b.v[b.f[:, 1]] - b.v[b.f[:, 0]], b.v[b.f[:, 2]] - b.v[b.f[:, 0]])[:, 2]) > 1e-5]; o.append(b)
        y += h
    return join(*o, strip(W2, .24, .30, .84, 8, 2), strip(W2, .17, .46, -.02, 5, 7, .1))
def berry(seed=1, n=6):
    """red winter berries on bare twigs"""
    def f():
        q = R(seed); o = [lump((.32, .10, .28), (0, 0, 0), 1, seed)]; P = []
        for i in range(n):
            a = i / n * 6.28 + q.uniform(-.4, .4); L = q.uniform(.55, .85); d = A([cos(a) * .45, 1, sin(a) * .45]); p = line([(cos(a) * .06, -.03, sin(a) * .06), d * L * .55 + [0, .02, 0], d * L * .95 + A([cos(a), 0, sin(a)]) * .10], 3); o.append(tube(p, [.017, .012, .006], (.34, .22, .19), 3, caps=False)); P += [p[-1] + q.normal(size=3) * .035 for _ in range(2)]
            if i % 2 == 0: o.append(lump((.075, .045, .070), tuple(p[-1] + [0, .045, 0]), 0, i, .1, -.8))
        return dict(mesh=join(*o, *[blob(q.uniform(.044, .058), (.86, .08, .07), tuple(x), 0, gloss=.8, glow=.08, sharp=120) for x in P]).swayby(lambda v: np.clip(v[:, 1], 0, 1) * .15), meta=two(noshade=1, max=66))
    return f
def holly():
    q = R(4); n = 17; d = unit(np.stack([q.normal(size=n), np.abs(q.normal(size=n)) * .8 + .1, q.normal(size=n)], 1)); P = d * [.25, .20, .23] + [0, .13, 0]; l = cards(P, d + q.normal(size=(n, 3)) * .3 + [0, .4, -.2], .36, A([(.16, .44, .27)] * n) * q.uniform(.7, 1.3, (n, 1)), 'maple', 2, puff=(0, -.1, 0), sway=.03, leaf=.7); l.gloss += F(.5); b = [(-.10, .35, -.12), (-.04, .38, -.15), (.15, .30, -.18), (.20, .33, -.13), (.03, .22, -.29)]; top = [lump((.15, .07, .13), (.05, .37, .06), 1, 1, .1, -.5), lump((.38, .08, .34), (0, 0, 0), 1, 3)]
    be = [blob(.046, (.86, .08, .07), x, 0, gloss=.8, glow=.08, sharp=120) for x in b]; return dict(mesh=join(l, *be, *top), far=join(cards(P[:5], d[:5] + [0, .4, -.4], .60, A([(.16, .42, .27)] * 5), 'maple', 2, puff=(0, -.1, 0), sway=0, leaf=.7), octa(b[::2], .07, (.86, .08, .07)), lump((.38, .08, .34), (0, 0, 0), 0, 3)), meta=two(leafy=1, noshade=1, max=66))
def tuft():
    """dry stalks with small caps of snow"""
    q = R(7); o = [lump((.30, .085, .28), (0, 0, 0), 1, 7)]; n = 20; a = q.uniform(0, 6.28, n); L = q.uniform(.30, .62, n)
    for i in range(n): d = A([cos(a[i]) * q.uniform(.2, .75), 1, sin(a[i]) * q.uniform(.2, .75)]); s = A([-sin(a[i]), 0, cos(a[i])]) * .016; b = A([cos(a[i]), 0, sin(a[i])]) * .05; c = A([(.80, .62, .34), (.70, .50, .27), (.88, .73, .46)][i % 3]); m_ = b + d * L[i] * .55; e = b + d * L[i] + A([cos(a[i]), -.5, sin(a[i])]) * .10 * L[i] * 2; o.append(Mesh([b - s, b + s, m_ - s * .8, m_ + s * .8, e], [(0, 1, 3), (0, 3, 2), (2, 3, 4)], np.clip(A([c * .6, c * .6, c, c, c * 1.12]), 0, 1), nn=[unit(d * .4 + [0, .8, 0])] * 5, leaf=.8))
    for i in range(4): t = i / 4 * 6.28 + .3; k = q.uniform(.12, .24); h = q.uniform(.50, .74); o += [tube([(cos(t) * .05, -.02, sin(t) * .05), (cos(t) * k * .5, h * .5, sin(t) * k * .5), (cos(t) * k, h, sin(t) * k)], [.012, .010, .008], (.52, .36, .22), 3, caps=False), blob((.036, .050, .036), (.42, .27, .17), (cos(t) * k, h + .02, sin(t) * k), 0), lump((.052, .034, .052), (cos(t) * k, h + .062, sin(t) * k), 0, i, .08, -.8)]
    return dict(mesh=join(*o).swayby(lambda v: np.clip(v[:, 1], 0, 1) * .45), meta=two(noshade=1, max=66))
def mound(): m = lowpoly(blob((1.6, .46, 1.0), SN1, (0, 0, 0), 3, .20, 1.4, 4), 170, 120); m.f = m.f[m.v[m.f][:, :, 1].max(1) > -.05]; m = m.paint(snowcol); m.leaf += F(.35); return dict(mesh=m, meta=dict(noshade=1))
def deerparts(run=0.0, tris=420, seed=0):
    """a reindeer that looks to +Z; run = 1 in full leap"""
    M = S.Model('d'); M.add(S.ell((0, .92, -.04), (.185, .205, .40)), 'b', 0); M.add(S.ell((0, .97, .25), (.170, .220, .200)), 'b', .10); M.add(S.cone((0, 1.04, .33), (0, 1.40, .54), .125, .088), 'b', .10); M.add(S.ell((0, 1.47, .60), (.100, .102, .120)), 'b', .05); M.add(S.cone((0, 1.45, .66), (0, 1.40, .80), .078, .058), 'b', .06); M.add(S.ell((.150, 1.525, .52), (.085, .028, .046), rot(0, 24, 20)), 'b', .02, mirror=True); M.add(S.ell((0, 1.05, -.42), (.055, .085, .06)), 'b', .04)
    for a, b, c, r in (((.095, .84, .28), mix(V(.10, .46, .31), V(.10, .60, .62), run), mix(V(.10, .03, .30), V(.10, .36, .50), run), .068), ((.105, .84, -.28), mix(V(.115, .48, -.36), V(.11, .58, -.60), run), mix(V(.11, .03, -.30), V(.11, .44, -.88), run), .085)): M.add(S.cone(a, tuple(b), r, .044), 'b', .06, mirror=True); M.add(S.cone(tuple(b), tuple(c), .043, .036), 'b', .02, mirror=True)
    B, L = V(.56, .37, .24), V(.90, .80, .68); m = sdf(M, tris, .034, color=lambda v, n: mix(mix(np.broadcast_to(B, v.shape) * (.86 + .28 * fbm(v * 5, 3, 1))[:, None], L, np.clip(smooth(.1, .8, -n[:, 1]) * (v[:, 1] > .6) * .9 + smooth(.70, .82, v[:, 2]) * (v[:, 1] > 1.2) * .8 + smooth(-.40, -.46, v[:, 2]) * (v[:, 1] > .95) + np.exp(-((v[:, 1] - 1.10) / .12) ** 2) * smooth(.36, .50, v[:, 2]) * .8, 0, 1)), V(.20, .14, .12), smooth(.12, .06, v[:, 1]) * (run < .5))); an = (.66, .50, .36); o = [m]
    for s in (-1, 1): o += [tube(line([(s * .055, 1.55, .54), (s * .17, 1.72, .44), (s * .27, 1.92, .46), (s * .27, 2.10, .58)], 5), [.034, .031, .027, .021, .010], an, 4), tube([(s * .15, 1.69, .45), (s * .13, 1.80, .62)], [.024, .009], an, 3), tube([(s * .26, 1.90, .46), (s * .38, 2.04, .40)], [.023, .009], an, 3), blob(.017, (.05, .04, .04), (s * .088, 1.50, .665), 0, gloss=1)]
    return o + [blob((.030, .024, .022), (.16, .11, .10), (0, 1.425, .855), 0, gloss=.7)]
def deer():
    o = join(*deerparts(0, 520), scarf(.135, 1.13, .385, .050, RED, CREAM, 1, -1, .34, 1.2), ball(.052, GOLD, (0, 1.03, .535), 1)); return dict(mesh=join(o.turn(0, 152, 0), lump((.42, .10, .5), (0, 0, 0), 1, 4)), meta=two())
def sleigh():
    """a red sleigh with four reindeer, high up in the evening sky"""
    pr = A([(-1.22, 1.34), (-1.30, 1.0), (-1.20, .62), (-.92, .40), (-.3, .34), (.42, .36), (.74, .52), (.90, .84), (.78, 1.08), (.50, .98), (.22, .80), (-.42, .78), (-.86, .98), (-1.02, 1.30)]); n = len(pr); o = []; w = .42
    for s in (-1, 1): v = np.column_stack([np.full(n, s * w), pr[:, 1], pr[:, 0]]); f = [(3, 4, 11), (4, 10, 11), (4, 5, 10), (5, 6, 10), (6, 9, 10), (6, 7, 9), (7, 8, 9), (3, 11, 12), (2, 3, 12), (1, 2, 12), (1, 12, 13), (0, 1, 13)]; o.append(Mesh(v, f, RED, gloss=.5, nn=[(s, .15, 0)] * n)); o.append(tube(np.column_stack([np.full(8, s * w), pr[[8, 9, 10, 11, 12, 13, 0, 1], 1], pr[[8, 9, 10, 11, 12, 13, 0, 1], 0]]), .030, GOLD, 4, gloss=.9)); o.append(tube(line([(s * .36, .16, -1.25), (s * .36, .10, -.2), (s * .36, .14, .9), (s * .36, .42, 1.25), (s * .36, .56, 1.08)], 9), .030, GOLD, 4, gloss=.9)); o += [tube([(s * .36, .12, z), (s * .36, .42, z)], .024, GOLD, 3, caps=False) for z in (-.8, .5)]
    i = np.arange(8); v = np.concatenate([np.column_stack([np.full(9, s * w), pr[:9, 1], pr[:9, 0]]) for s in (-1, 1)]); o.append(Mesh(v, np.concatenate([np.stack([i, i + 1, i + 10], 1), np.stack([i, i + 10, i + 9], 1)]), tuple(A(RED) * .85), gloss=.4)); o += [blob((.40, .46, .38), (.62, .40, .22), (0, 1.06, -.62), 2, .10, 2, 3, mat='cloth'), gift(.34, .30, .30, GREEN, GOLD, tails=0).turn(10, 20, -12).move(-.12, 1.42, -.60), gift(.26, .28, .26, BLUE, CREAM, tails=0).turn(-8, -30, 14).move(.18, 1.40, -.50), candy([(.02, 1.3, -.42), (.06, 1.72, -.40), (.15, 1.80, -.40), (.22, 1.70, -.40)], .03, .09, 4, m=14, round_=(0, 0))]
    for z, k in ((2.05, 0), (3.75, 1)):
        for s in (-1, 1): d = join(*deerparts(1.0, 230), tube([(cos(t) * .165, 1.10 + sin(t) * .19, .36 - sin(t) * .08) for t in np.linspace(0, 2 * pi, 8)], .026, RED, 4, 'cloth', caps=False), octa([(0, .90, .45), (s * .12, .96, .44)], .045, GOLD, .2, 1, .8)).turn(q_ := (-6 if (k + (s > 0)) % 2 else 5), 0, 0); o.append(d.move(s * .42, .12 + .10 * ((k + (s > 0)) % 2), z))
        o.append(tube([(0, .98, z + .3), (0, .72, .8)], .012, (.35, .20, .14), 3, caps=False)); o += [tube([(s * .25, 1.05, z + .3), (s * .2, 1.0, .5)], .010, (.35, .20, .14), 3, caps=False) for s in (-1, 1)]
    return dict(mesh=join(*o).move(0, 0, -1.2), meta=two(ground=False, noshade=1))
def balloon():
    pr = A([(.42, 0), (.80, .58), (1.60, 1.55), (2.28, 2.75), (2.52, 3.9), (2.32, 5.0), (1.66, 5.92), (.82, 6.42), (0, 6.54)]); C = [(.17, .36, .62), (.95, .93, .89), (.80, .13, .11), (.95, .93, .89)]; o = []; g = 16
    for j in range(g):
        a = (np.arange(3) / 2 + j) / g * 2 * pi; v = np.stack([np.stack([cos(a) * r * (1, 1.035, 1), np.full(3, y), sin(a) * r * (1, 1.035, 1)], 1) for r, y in pr]).reshape(-1, 3); i = (np.arange(len(pr) - 1)[:, None] * 3 + np.arange(2)).reshape(-1); f = np.concatenate([np.stack([i, i + 3, i + 4], 1), np.stack([i, i + 4, i + 1], 1)]); rr = np.repeat(pr, 3, 0); d = np.gradient(pr, axis=0); nn = np.stack([np.tile(cos(a), len(pr)) * np.repeat(d[:, 1], 3), -np.repeat(d[:, 0], 3), np.tile(sin(a), len(pr)) * np.repeat(d[:, 1], 3)], 1); o.append(Mesh(v, f, C[j % 4], 'cloth', np.stack([np.tile([0, .4, .8], len(pr)), rr[:, 1]], 1), unit(nn), gloss=.12, leaf=.25))
    for j in range(8): a = (j * 2 + 1.5) / g * 2 * pi; o.append(join(*[starflat(.40, RED if j % 2 else (.17, .36, .62), 6, .40).turn(0, 90 - np.degrees(a), 0).move(cos(a) * 2.60, 3.9, sin(a) * 2.60)]))
    ga = [(cos(a) * .66, -1.02, sin(a) * .66) for a in np.linspace(0, 2 * pi, 13)]; o += [box(.95, .72, .95, (.66, .44, .26), .08, 'cloth', (0, -1.75, 0)), solidgarland(ga, .10, 17, 5), octa(ga[:-1], .055, WARM), gift(.36, .34, .34, RED, GOLD, tails=0).move(-.16, -1.12, .1), gift(.28, .42, .28, GREEN, CREAM, tails=0).move(.22, -1.12, -.1), *[tube([[sx * .42, -1.05, sz * .42], [sx * .34, .1, sz * .34]], .02, (.60, .50, .40), 4, caps=False) for sx in (-1, 1) for sz in (-1, 1)]]; return dict(mesh=join(*o), meta=dict(ground=False))
PROPS = dict(rock0=rock(3), rock1=rock(8, (.44, .40, .46), more=[((.34, .30, .36), (.40, -.02, -.12))], T=.15), rock2=rock(12, (.62, .44, .50), (.38, .36, .37), T=.18, ice=7), rock3=rock(21, (.46, .52, .44), (.47, .42, .38), more=[((.26, .20, .24), (-.42, 0, -.20))], T=.15),
    block0=woodpile, block1=present(), block2=loaded, block3=iceblock, wall0=fence, wall1=stonewall, wall2=hedge, wall3=canes, fenced=fenced, walled=walled, rail=rail, log0=firlog, log1=candylog, bush0=heap, bush1=firbush,
    pot0=lambda: dict(mesh=join(gift(.70, .56, .64, GREEN, RED, tails=.7), lump((.24, .07, .15), (-.22, 0, -.30), 1, 1), lump((.2, .06, .14), (.26, 0, -.28), 1, 2)), meta=two()), pot1=bucket, pot2=potlantern, pot3=ginger, roller=snowball, penguin=penguin, pchick=pchick, swing=swingball, swing1=swingbell, frame=frame, ramp=ramp, arch=arch,
    firA=fir(1), firB=fir(2, H=6.9, W=1.62, y0=.50, step=.92, n0=7, drop=.84, T=.25, c0=(.08, .18, .15), c1=(.33, .57, .44), lean=.16, bare=.12, far=(1.25, 1.20, 4)), firC=fir(3, H=2.7, W=1.04, y0=.20, step=.80, n0=7, drop=.60, T=.20, c1=(.44, .68, .48), lean=.05), xmas=xmas, birch=birch(),
    cabin=cabin, stall=stall, snowman=snowman, lamp=lamp, parcels=parcels, sled=lambda: dict(mesh=join(sledge(.78), gift(.46, .34, .42, RED, GOLD, tails=0).turn(0, 12, 0).move(-.22, .455, 0)).turn(0, 0, 0), meta=two()), sign=sign, stump=stump, stone=rock(5, (.95, .74, .85), (.42, .39, .38), T=.24, main=220, tris=260), shroom=shroom, berry=berry(), holly=holly, tuft=tuft, mound=mound, deer=deer, sleigh=sleigh, balloon=balloon)
def even(m, fine=.0014):
    """puts points, normals, colours and texture places on coarser steps of the file format: no difference to the eye, but the file packs much better"""
    m.solid(); lo, hi = m.v.min(0), m.v.max(0); half = float((hi - lo).max() / 2) + 1e-6; g = 2 ** max(0, int(np.floor(np.log2(fine / half * 32767)))) * half / 32767; mid = (lo + hi) / 2; ax = int(np.argmax(hi - lo)); e = (m.v[:, ax] == lo[ax]) | (m.v[:, ax] == hi[ax]); v = mid + np.round((m.v - mid) / g) * g; v[e, ax] = m.v[e, ax]; m.v = v
    m.nn = np.round(m.nn * 31.75) * 4 / 127; m.c = np.round(np.clip(m.c, 0, 1) * 63.75) * 4 / 255; st = np.where((m.cell == 0) & (m.mat == 0), 16, 32)[:, None]; m.uv = np.where(m.cell[:, None] > 0, m.uv, np.round(m.uv * st) / st); return m
def packed(f):
    def g(): d = f(); d = d if isinstance(d, dict) else dict(mesh=d); return {k: even(join(*x) if isinstance(x, (list, tuple)) else x) if k in ('mesh', 'far') and x is not None else x for k, x in d.items()}
    return g
PROPS = {k: packed(f) for k, f in PROPS.items()}
