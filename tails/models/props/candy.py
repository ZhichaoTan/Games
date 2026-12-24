"""Candy valley: a landscape a pastry chef built. Lollipops, candyfloss trees, iced cone firs, a gingerbread house, a cake as high as a hill, a chocolate fountain, a teacup, a doughnut over the road. Everything is food: baked edges, crumbs, gloss, sugar."""
from propkit import *
R = np.random.default_rng; sin, cos, pi, A = np.sin, np.cos, np.pi, np.array; TAU = 2 * pi
WHITE = (.95, .935, .91); CREAM = (.95, .895, .79); PINK = (.95, .68, .69); ROSE = (.90, .41, .47); RED = (.80, .085, .13); CHERRY = (.70, .045, .095); MINT = (.62, .86, .74); LEAFM = (.36, .70, .55); LEMON = (.95, .82, .36); BLUE = (.70, .85, .94)
CARA = (.80, .49, .19); TOFF = (.60, .335, .14); BISC = (.875, .70, .46); BAKE = (.66, .42, .21); GING = (.64, .385, .205); WAF = (.90, .745, .52); DARK = (.245, .125, .075); MILK = (.47, .275, .165); GOLD = (.90, .68, .28); LIT = (1.0, .74, .34)
SPR = [PINK, WHITE, RED, LEMON, ROSE, LEAFM]; SPR2 = [WHITE, LEMON, RED, MINT, WHITE]
# ---------- helpers
def unit(a): a = np.asarray(a, float); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def tone(c, k): return tuple(np.clip(A(c, float) * k, 0, .96))
def mixc(a, b, t): return tuple(A(a, float) * (1 - t) + A(b, float) * t)
def line(pts, n=12):
    p = A(pts, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 1, n); i = np.minimum(t.astype(int), len(p) - 2); u = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (-a + 3 * b - 3 * c + d) * u ** 3)
def lay(m, at, n, spin=0):
    """lays a flat shape (made on y = 0) onto a surface that looks along n"""
    m.solid(); m.turn(0, spin, 0); f = S.frame(n); M = np.stack([f[:, 0], f[:, 2], -f[:, 1]], 1); m.v = (m.v @ M.T + V(*at)).astype(F); m.nn = (m.nn @ M.T).astype(F); return m
def dome(r, at, n, c, k=6, up=.6, **o): return lay(lathe([(r, 0), (r * .72, r * up * .7), (0, r * up)], c, k, **o), at, unit(A(n, float)))
def beam(a, b, w, h, c=BISC, mat='plain', bevel=.0, **k):
    a, b = V(*a), V(*b); d = b - a; T = S.frame(d); m = box(w, float(ln(d)), h, c, bevel, mat, grain='y', **k); m.v = (m.v @ np.stack([T[:, 0], T[:, 2], np.cross(T[:, 0], T[:, 2])], 1).T + a).astype(F); return m
def surf(P, c=(.8, .8, .8), N=None, rows=None, cols=None, inward=False, mat='plain', **k):
    """a skin over a net of points P[m][n]. c = one colour or one for every point; rows / cols = one colour for every strip between two rows / columns, with sharp edges between the colours"""
    P = A(P, float); m, n = P.shape[:2]; wrap = np.abs(P[:, 0] - P[:, -1]).max() < 1e-6
    if N is None:
        du = np.gradient(P, axis=0)
        if wrap: Q = np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1); dv = (Q[:, 2:] - Q[:, :-2]) / 2
        else: dv = np.gradient(P, axis=1)
        N = np.cross(du, dv); l = np.linalg.norm(N, axis=2); N = unit(N)
        for i in range(m):
            if l[i].max() < 1e-7: N[i] = unit(N[1 if i == 0 else i - 1].mean(0) if i in (0, m - 1) else N[i - 1])
        if (N * (P - P.mean((0, 1)))).sum() < 0: N = -N
        if inward: N = -N
    C = np.broadcast_to(A(c, float), (m, n, 3)); q = lambda X: np.stack([X[:-1, :-1], X[:-1, 1:], X[1:, 1:], X[1:, :-1]], 2).reshape(-1, 4, X.shape[-1]); v, nn, cc = q(P), q(N), q(C).copy()
    if rows is not None: cc[:] = np.repeat(A(rows, float), n - 1, 0)[:, None]
    if cols is not None: cc[:] = np.tile(A(cols, float), (m - 1, 1))[:, None]
    s = (np.linalg.norm(v[:, 0] - v[:, 2], axis=1) > np.linalg.norm(v[:, 1] - v[:, 3], axis=1) + 1e-6)[:, None, None]; i = np.arange(len(v))[:, None] * 4; f = np.where(s, i[:, None] + A([[0, 1, 3], [1, 2, 3]]), i[:, None] + A([[0, 1, 2], [0, 2, 3]])).reshape(-1, 3); v = v.reshape(-1, 3); g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); f = f[np.linalg.norm(g, axis=1) > 1e-8]; nn = nn.reshape(-1, 3)
    g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); f = f if (g * nn[f[:, 0]]).sum() > 0 else f[:, ::-1]; return Mesh(v, f, np.clip(cc.reshape(-1, 3), 0, .97), mat, None, nn, **k)
def turned(pr, n=14, c=(.8, .8, .8), rows=None, wob=0, seed=0, at=None, **k):
    """turned on a wheel like lathe, but always with soft edges; wob = uneven by this much (one or one for every ring)"""
    pr = A(pr, float); a = np.arange(n + 1) / n * TAU; q = R(seed); w = np.broadcast_to(A(wob, float), (len(pr),)); j = q.normal(size=(len(pr), n)); j = 1 + np.concatenate([j, j[:, :1]], 1) * w[:, None]; r = pr[:, :1] * j; m = surf(np.stack([r * cos(a), np.repeat(pr[:, 1:2], n + 1, 1), r * sin(a)], 2), c, rows=rows, **k); return m if at is None else m.move(*at)
def frames(L):
    T = unit(np.gradient(L, axis=0)); x = np.cross((0, 0, 1) if abs(T[0, 2]) < .8 else (0, 1, 0), T[0]); X = []
    for t in T: x = x - t * (x @ t); x = unit(x); X.append(x)
    X = A(X); return T, X, np.cross(T, X)
def cane(pts, r, cols=(RED, WHITE), w=(1, 1), band=.2, climb=2, n=8, ends=(1, 1), raw=False, m=60, **k):
    """a stick with stripes that wind round it. cols, w = colours of the stripes and how wide each is; band = the length of w = 1 along the stick; climb = how many times the pattern moves on in one turn"""
    L = A(pts, float) if raw else line(pts, m); s = np.concatenate([[0], np.cumsum(np.linalg.norm(L[1:] - L[:-1], axis=1))]); T, X, Y = frames(L); g = lambda B, t: np.stack([np.interp(t, s, B[:, i]) for i in range(3)], -1); rr = np.interp(np.linspace(0, 1, len(L)), np.linspace(0, 1, np.size(r)), np.atleast_1d(r).astype(float)); p = band * sum(w); e = np.concatenate([[0], np.cumsum(w)[:-1]]) * band; sh = climb * p
    B = np.concatenate([e + p * i for i in range(-climb, int(np.ceil(s[-1] / p)) + 1)]); col = [cols[i % len(cols)] for i in range(len(B) - 1)]; a = np.arange(n + 1) / n * TAU; t = np.clip(B[:, None] + sh * np.arange(n + 1) / n, 0, s[-1]); o = dict(gloss=.75); o.update(k); N = g(X, t) * cos(a)[None, :, None] + g(Y, t) * sin(a)[None, :, None]; q = [surf(g(L, t) + N * np.interp(t, s, rr)[..., None], N=unit(N), rows=col, **o)]
    for i, on_ in ((0, ends[0]), (-1, ends[1])):
        if on_: q.append(lay(turned([(rr[i], 0), (rr[i] * .75, rr[i] * .5), (0, rr[i] * .72)], n, cols[-1], **o), L[i], T[i] * (1 if i else -1)))
    return join(*q)
def on(m, n, seed=0, up=-9, ok=None):
    """n places on the skin of a shape: points, and the way the skin looks there"""
    m.solid(); q = R(seed); v = m.v[m.f]; ar = np.linalg.norm(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]), axis=1); N = m.nn[m.f].mean(1); ar = ar * (N[:, 1] > up) * (1 if ok is None else ok(v.mean(1), N)); i = q.choice(len(ar), n, p=ar / ar.sum()); w = q.dirichlet((1, 1, 1), n)[:, :, None]; return (v[i] * w).sum(1), unit((m.nn[m.f[i]] * w).sum(1))
def rods(P, N, l=.09, w=.016, cols=SPR, seed=0, ends=False):
    """sugar sprinkles that lie on a surface"""
    q = R(seed); n = len(P); D = unit(np.cross(N, q.normal(size=(n, 3)))) * (l * q.uniform(.8, 1.15, n) / 2)[:, None]; B = unit(np.cross(N, D)); w = np.zeros(n) + w; W = B * w[:, None]; U = N * w[:, None] * 1.6; v = np.stack([P - D - W, P + D - W, P + D + U, P - D + U, P + D + W, P - D + W], 1).reshape(-1, 3); nn = np.stack([N * .4 - B] * 2 + [N * 1.0] * 2 + [N * .4 + B] * 2, 1).reshape(-1, 3); f = [(0, 1, 2), (0, 2, 3), (3, 2, 4), (3, 4, 5)] + ([(1, 4, 2), (0, 3, 5)] if ends else []); f = (np.arange(n)[:, None, None] * 6 + A(f)[None]).reshape(-1, 3); g = np.cross(v[f[0, 1]] - v[f[0, 0]], v[f[0, 2]] - v[f[0, 0]]) @ unit(nn[f[0, 0]]); return Mesh(v, f if g > 0 else f[:, ::-1], np.repeat(A([cols[i] for i in q.integers(0, len(cols), n)]) * q.uniform(.94, 1.03, (n, 1)), 6, 0).clip(0, .96), nn=unit(nn), gloss=.35)
def grains(P, N, r=.02, c=WHITE, seed=0, gloss=.9):
    """sugar, salt, nuts: little pyramids"""
    q = R(seed); n = len(P); D = unit(np.cross(N, q.normal(size=(n, 3)))); B = np.cross(N, D); k = (r * q.uniform(.7, 1.3, n))[:, None]; a = [i * TAU / 3 for i in range(3)]; b = [P + (D * cos(x) + B * sin(x)) * k * 1.1 - N * k * .2 for x in a]; t = P + N * k * 1.3 + D * k * .3; v, nn = [], []
    for i in range(3): p, s, u = b[i], b[(i + 1) % 3], t; v += [p, s, u]; g = unit(np.cross(s - p, u - p)); g = g * np.sign((g * N).sum(1))[:, None]; nn += [unit(g + N * .3)] * 3
    v = np.stack(v, 1); nn = np.stack(nn, 1); f = np.arange(n * 9).reshape(-1, 3); x = np.cross(v[0, 1] - v[0, 0], v[0, 2] - v[0, 0]) @ nn[0, 0]; return Mesh(v.reshape(-1, 3), f if x > 0 else f[:, ::-1], np.repeat(np.broadcast_to(A(c, float), (n, 3)) * q.uniform(.92, 1.04, (n, 1)), 9, 0).clip(0, .96), nn=nn.reshape(-1, 3), gloss=gloss)
def coat(m, n, r=.02, seed=0, up=-.2, c=WHITE, **k): return join(m, grains(*on(m, n, seed, up, **k), r, c, seed))
def baked(m, c=BISC, edge=BAKE, k=.5, f=5, seed=0, y0=0, y1=.1):
    """the colour of something from the oven: uneven, darker towards the edge (k: a function of the points, 0 = pale .. 1 = dark)"""
    m.solid(); t = np.clip((k(m.v) if callable(k) else k) + (fbm(m.v * f, 3, seed) - .5) * .7, 0, 1); m.c = np.clip(mix(np.broadcast_to(V(*c), m.v.shape), V(*edge), t), 0, .96).astype(F); return m
def meta(**k): return dict(k)
def even(m, fine=.0014):
    """coarser steps for points, normals and colours: no difference to the eye, but the file packs much better"""
    m.solid(); lo, hi = m.v.min(0), m.v.max(0); half = float((hi - lo).max() / 2) + 1e-6; fine = max(fine * 1.7, half * .0014); g = 2 ** max(0, int(np.floor(np.log2(fine / half * 32767)))) * half / 32767; mid = (lo + hi) / 2; ax = int(np.argmax(hi - lo)); e = (m.v[:, ax] == lo[ax]) | (m.v[:, ax] == hi[ax]); v = mid + np.round((m.v - mid) / g) * g; v[e, ax] = m.v[e, ax]; m.v = v
    m.nn = np.round(m.nn * 15.875) * 8 / 127; m.c = np.round(np.clip(m.c, 0, 1) * 42.5) * 6 / 255; m.ao = np.round(m.ao * 16) / 16; m.sway = np.round(m.sway * 24) / 24; m.uv = np.round(m.uv * 24) / 24; return m
def packed(f):
    def g(): d = f(); d = d if isinstance(d, dict) else dict(mesh=d); return {k: even(join(*x) if isinstance(x, (list, tuple)) else x) if k in ('mesh', 'far') and x is not None else x for k, x in d.items()}
    return g
def far(f): return lambda: dict(f(), far=f(True)['mesh'])
# ---------- sweets
def cream(r, h, c=WHITE, ribs=8, rows=7, tw=.42, dep=.20, seed=0, fat=.62, curl=.10, shade=.80, **k):
    """a rosette of cream from a star nozzle; stands on y = 0"""
    n = ribs * 2; t = np.linspace(0, 1, rows); q = R(seed); ph = q.uniform(0, 6); rad = r * np.where(t < .16, .84 + 1.0 * t, (1 - ((t - .16) / .84)) ** fat); rad[-1] = 0; a = np.arange(n + 1) / n * TAU; g = 1 - dep * (np.arange(n + 1) % 2) * (1 - .4 * t[:, None]); y = h * t ** 1.12; ang = a[None] + ph + tw * TAU * t[:, None]; cx = curl * r * t ** 4; P = np.stack([rad[:, None] * g * cos(ang) + cx[:, None], np.repeat(y[:, None], n + 1, 1), rad[:, None] * g * sin(ang)], 2); C = A(c, float) * A([1.01, 1.0, .965]) * (1 - (1 - shade) * (np.arange(n + 1) % 2)[None, :, None] * A([.62, .95, 1.35])) * (.93 + .08 * t[:, None, None]); o = dict(leaf=.35, gloss=.12); o.update(k); return surf(P, C, **o)
def serve(r, h, turns=3, n=12, c=WHITE, c2=None, seed=0, fat=.75, bulge=.22, curl=.2, shade=.80, **k):
    """soft ice cream or buttercream that was turned in a spiral; stands on y = 0. c2 = colour of the second strand"""
    K = turns * 3; a = np.arange(n + 1) / n * TAU; t = np.clip((np.arange(-3, K + 1)[:, None] + 3 * np.arange(n + 1)[None] / n) / K, 0, 1); ph = np.arange(-3, K + 1) % 3; b = A([1.0 - bulge, 1.0, .985])[ph][:, None]; env = r * (1 - t ** 1.15) ** fat * b; env = np.where(t >= 1, 0, env); ph0 = R(seed).uniform(0, 6); y = h * t ** .94; x = curl * r * t ** 5
    P = np.stack([env * cos(a + ph0) + x, y, env * sin(a + ph0)], 2); C = np.broadcast_to(A(c, float), P.shape) if c2 is None else np.where(((a + ph0) % TAU < pi)[None, :, None], A(c, float), A(c2, float)); C = C * np.where(ph == 0, shade, np.where(ph == 1, 1.0, .97))[:, None, None]; o = dict(leaf=.35, gloss=.18); o.update(k); return surf(P, C, **o)
def cherry(r=.10, at=(0, 0, 0), seed=0, stem=True, n=9):
    m = turned([(0, 0), (r * .62, r * .16), (r, r * .85), (r * .78, r * 1.52), (r * .34, r * 1.74), (0, r * 1.60)], n, CHERRY, gloss=1, leaf=.55); m.c = np.clip(m.c * (1.5 - .7 * smooth(0, r * 1.7, m.v[:, 1]))[:, None], 0, .95).astype(F); q = R(seed); o = [m]
    if stem: e = q.uniform(-.8, .8); o.append(tube([(0, r * 1.6, 0), (r * .25 * e, r * 2.7, 0), (r * 1.1 * e, r * 3.5, r * .2)], r * .10, (.34, .42, .16), 3, caps=False))
    return join(*o).turn(q.uniform(-14, 14), 0, q.uniform(-14, 14)).move(*at)
def berry(r=.13, at=(0, 0, 0), seed=0, tip=True, n=8, turn=(0, 0, 0)):
    """a strawberry; stands on its wide end, the point up"""
    m = turned([(0, 0), (r * .70, r * .02), (r, r * .55), (r * .80, r * 1.35), (r * .40, r * 1.95), (0, r * 2.10)], n, (.84, .09, .12), wob=.03, seed=seed, gloss=.8, leaf=.5); m.c = np.clip(mix(m.c, V(.96, .72, .60), smooth(r * .45, 0, m.v[:, 1]) * .8), 0, .96).astype(F); P, N = on(m, 14, seed, ok=lambda p, u: p[:, 1] > r * .4); o = [m, grains(P, N, r * .055, (.96, .80, .40), seed)]
    if not tip: o.append(join(*[Mesh([(0, r * .02, 0), (cos(a) * r * .5 - sin(a) * r * .22, -r * .02, sin(a) * r * .5 + cos(a) * r * .22), (cos(a) * r * 1.1, -r * .12, sin(a) * r * 1.1), (cos(a) * r * .5 + sin(a) * r * .22, -r * .02, sin(a) * r * .5 - cos(a) * r * .22)], [(0, 1, 2), (0, 2, 3), (0, 2, 1), (0, 3, 2)], (.34, .56, .20)) for a in np.arange(5) * TAU / 5]))
    return join(*o).turn(*turn).move(*at)
MAC = A([(0, .0), (.78, .0), (.985, .13), (1.0, .27), (1.045, .32), (1.02, .415), (.93, .43), (.93, .57), (1.02, .585), (1.045, .68), (1.0, .73), (.985, .87), (.78, 1.0), (0, 1.03)])
def macaron(r, h, c=PINK, fill=CREAM, n=14, seed=0, lo=False):
    """lies flat on y = 0: two smooth shells with their crinkled feet, cream between them"""
    p = MAC[[0, 1, 2, 5, 6, 7, 8, 11, 12, 13]] if lo else MAC; k = len(p); w = np.zeros(k); w[A([3, 6]) if lo else A([4, 5, 8, 9])] = .022; foot = tone(mixc(c, WHITE, .22), .97); a = [c] * (k - 1)
    for i in ((2, 3, 5, 6) if lo else (3, 4, 5, 7, 8, 9)): a[i] = foot
    a[len(a) // 2] = tone(fill, .90); return turned(p * A([r, h]), n, rows=a, wob=w, seed=seed, gloss=.22)
def doughnut(Q, r, ice=PINK, seed=0, n=24, spr=60, cols=SPR, sl=.10, sw=.017, m=(5, 6), dough=(.86, .60, .31), run=.30, up=1.0, gl=.75):
    """lies on y = 0, the iced side up. Q = radius of the ring, r = thickness of the dough. run = how far the icing has run down"""
    q = R(seed); a = np.arange(n + 1) / n * TAU; k = q.integers(3, 6); ph = q.uniform(0, 6, 4); wave = lambda s: .5 + .30 * sin(a * k + ph[s]) + .20 * sin(a * (2 * k + 1) + ph[s + 2]); e0 = .34 - run * wave(0) * 1.5; e1 = pi - .30 + run * wave(1) * 1.2; bump = 1 + .025 * sin(a * 3 + ph[1])
    def ring(p, rr): return np.stack([(Q + rr * cos(p)) * cos(a) * bump, r * up + rr * sin(p) * up, (Q + rr * cos(p)) * sin(a) * bump], 2)
    t = np.linspace(0, 1, m[0] + 1)[:, None]; p = (e1 - .06) + (TAU + e0 + .06 - e1 + .06) * t; D = A(dough, float) * (.70 + .38 * np.exp(-(np.minimum(np.abs(p - pi), np.abs(p - TAU)) / .42) ** 2))[..., None]; D = mix(D, V(.95, .80, .55), (np.exp(-(np.minimum(np.abs(p - pi - .10), np.abs(p - TAU + .10)) / .15) ** 2) * .75))
    u = np.concatenate([[0, .012], np.linspace(.10, .90, m[1] - 1), [.988, 1]])[:, None]; pi_ = e0 + (e1 - e0) * u; th = r * np.concatenate([[.99, 1.05], np.full(m[1] - 1, 1.075), [1.05, .99]])[:, None]; ic = surf(ring(pi_, th), ice, gloss=gl); o = [surf(ring(p, r), D, mat='plain'), ic]; o[0] = o[0].vary(.10, 6 / r * .3, seed)
    if spr: o.append(rods(*on(ic, spr, seed, .25), sl, sw, cols, seed))
    return join(*o)
def biscuit(r=.4, th=.10, seed=0, n=16, chips=9, c=BISC, edge=BAKE, holes=0, chip=DARK):
    """a cookie that lies on y = 0"""
    m = turned([(r * .92, 0), (r, th * .32), (r * .97, th * .68), (r * .80, th * .95), (r * .42, th * 1.06), (0, th * 1.02)], n, c, wob=[.02, .025, .025, .02, .02, 0], seed=seed); m = baked(m, c, edge, lambda v: smooth(r * .62, r * 1.0, np.hypot(v[:, 0], v[:, 2])) * .85 + .10, 3 / r, seed); q = R(seed + 1); o = [m]
    if chips: P, N = on(m, chips, seed, .7); o += [dome(r * q.uniform(.09, .15), p - u * r * .02, u + q.normal(size=3) * .2, chip, 5, .75, gloss=.7) for p, u in zip(P, N)]
    for i in range(holes): a = i / holes * TAU; o.append(dome(r * .045, (cos(a) * r * .52, th * 1.035, sin(a) * r * .52), (0, 1, 0), BAKE, 5, .1))
    return join(*o)
def drip(r, y, dn, n=40, c=PINK, seed=0, th=.05, k=9, up=.0, r0=0, inner=True, gloss=.8, soft=.55):
    """icing that has run over the edge of a round cake: r = the cake, y = its top, dn = how far the icing runs down, k = number of drips, r0 = it leaves the middle free"""
    q = R(seed); a = np.arange(n + 1) / n * TAU; w = (np.arange(k) + q.uniform(-.25, .25, k)) / k * TAU; dp = q.uniform(.35, 1.0, k); wd = q.uniform(.55, .85, k) * pi / k; u = np.abs((a[:, None] - w[None] + pi) % TAU - pi); d = dn * (.26 + .74 * (dp[None] * np.exp(-(u / wd[None]) ** 4)).max(1)); d[-1] = d[0]; full = np.ones(n + 1)
    pr = ([(r0 * full, y + up + th * .9), (r * .55 * full, y + up * .7 + th)] if inner else []) + [((r - th * .6) * full, y + th), ((r + th * .55) * full, y + th * .45), ((r + th) * full, y - d * soft), ((r + th * 1.12) * full, y - d + th * .5), ((r + th * .62) * full, y - d - th * .25), ((r - th * .3) * full, y - d)]
    return surf(A([np.stack([x * cos(a), np.zeros(n + 1) + h, x * sin(a)], 1) for x, h in pr]), c, gloss=gloss)
def case(r0, r1, h, c=PINK, k=14, c2=None, inside=True):
    """a pleated paper case"""
    n = k * 2; a = np.arange(n + 1) / n * TAU; z = 1 - .075 * (np.arange(n + 1) % 2); g = lambda r, y: np.stack([r * z * cos(a), np.full(n + 1, y), r * z * sin(a)], 1); P = A([g(r0, 0), g(r1, h)]); N = unit(np.stack([cos(a), a * 0, sin(a)], 1)); m = surf(P, N=np.stack([N, N]), cols=[(tone(c, 1.03 if i % 2 else .80) if c2 is None else (c if i % 4 < 2 else tone(c2, .96))) for i in range(n)]); o = [m]
    if inside: o.append(lathe([(r1 * .93, h * .97), (r0 * .9, h * .6), (0, h * .6)][::-1], tone(c, .7), k))
    return join(*o)
def wisps(P, N, l, w, c, seed=0, lean=.55):
    """loose threads of candyfloss"""
    q = R(seed); n = len(P); D = unit(np.cross(N, q.normal(size=(n, 3)))); D = unit(D * (1 - lean) + N * lean * q.uniform(.4, 1.2, (n, 1))); B = unit(np.cross(D, N)); l = l * q.uniform(.7, 1.3, (n, 1)); v = np.stack([P - B * w - N * w, P + B * w - N * w, P + D * l], 1).reshape(-1, 3); f = np.arange(n * 3).reshape(-1, 3); return Mesh(v, f, np.repeat(A(c, float) * q.uniform(.93, 1.04, (n, 1)), 3, 0).clip(0, .96), nn=np.repeat(unit(N + D * .3), 3, 0), leaf=.8)
def floss(L, tris=460, c=(.95, .70, .77), deep=(.84, .43, .55), seed=0, h=.09, amp=.20, fr=2.6, wn=130, wl=.30, blend=.25, sway=None, flat=None):
    """candyfloss: soft lumps [(x, y, z, r)] with folds and loose threads"""
    M = S.Model('f'); [M.add(S.ell((x, y, z), r if np.ndim(r) else (r, r * .90, r)), 'b', blend) for x, y, z, r in L]; f = lambda p: (fbm(p * V(fr, fr * 1.5, fr), 3, seed) - .5) * -2 * amp; f.box = M.box(); M.bump(f)
    if flat is not None: b = lambda p: flat - p[..., 1]; M.parts.append(dict(f=lambda p: p[..., 1] - 0 if False else -(flat - p[..., 1]) * -1, bone=None, k=.12, m=False, op='-', tag=None)) if False else None
    m = sdf(M, tris, h); g = fbm(m.v * V(fr, fr * 1.5, fr), 3, seed); lo, hi = m.v[:, 1].min(), m.v[:, 1].max(); t = np.clip((g - .34) * 2.6 + .30 * (m.v[:, 1] - lo) / (hi - lo) + .10, 0, 1); m.c = mix(np.broadcast_to(V(*deep), m.v.shape), V(*c), t).clip(0, .96).astype(F); m.leaf[:] = .49; m.set(mat='straw'); m = boxuv(m); m.uv *= 1.4; o = [m]
    if wn: P, N = on(m, wn, seed); o.append(wisps(P, N, wl, .028, mixc(c, WHITE, .12), seed))
    m = join(*o); return m
def crystal(p, d, r, l, c, c2, n=6, **k):
    """a six-sided piece of rock sugar that grows out of p along d"""
    T = S.frame(unit(d)); a = np.arange(n) / n * TAU; o = dict(gloss=1, leaf=.75, glow=.10); o.update(k); g = lambda s, h: A(p, float) + (T[:, 0][None] * cos(a)[:, None] + T[:, 1][None] * sin(a)[:, None]) * s + T[:, 2][None] * h; b, t = g(r, 0), g(r * .94, l * .80); e = A(p, float) + T[:, 2] * l + T[:, 0] * r * .2; v, f, C = [], [], []
    for i in range(n): j = (i + 1) % n; k0 = len(v); v += [b[i], b[j], t[j], t[i], t[i], t[j], e]; f += [(k0, k0 + 1, k0 + 2), (k0, k0 + 2, k0 + 3), (k0 + 4, k0 + 5, k0 + 6)]; s = .90 + .16 * ((i * 5) % 3) / 2; C += [tone(c, s)] * 2 + [tone(mixc(c, c2, .75), s)] * 2 + [tone(c2, s * 1.02)] * 3
    return Mesh(v, f, C, sharp=12, **o)
def gum(r, h, c, n=10, seed=0, sugar=26, at=(0, 0, 0), glow=.0):
    """a gumdrop rolled in sugar"""
    m = turned([(r * .93, 0), (r, h * .13), (r * .84, h * .58), (r * .58, h * .88), (r * .28, h * .99), (0, h)], n, c, wob=[.02, .02, .02, .02, .02, 0], seed=seed, leaf=.75, gloss=.35, glow=glow); m.c = np.clip(m.c * (1.16 - .26 * smooth(0, h, m.v[:, 1]))[:, None], 0, .96).astype(F); m = coat(m, sugar, r * .055, seed, -.2, mixc(c, WHITE, .75)) if sugar else m; return m.move(*at)
def mallow(r, h, c=WHITE, n=10, seed=0, turn=(0, 0, 0), at=(0, 0, 0), low=True):
    """a marshmallow; stands on y = 0"""
    p = [(0, h * .015), (r * .84, 0), (r * .985, h * .10), (r * 1.03, h * .5), (r * .985, h * .90), (r * .84, h), (0, h * .985)]; p = p if low else p[1:]; return turned(p, n, c, wob=.012, seed=seed, leaf=.40).move(0, -h / 2, 0).turn(*turn).move(at[0], at[1] + h / 2, at[2])
def bow(r=.2, c=ROSE, at=(0, 0, 0), n=(0, 0, -1), tails=1.0, spin=0):
    """a ribbon bow that looks along n"""
    o = []
    for s in (-1, 1):
        t = np.linspace(0, TAU, 9); x = s * r * (1 - cos(t)) * .60; y = r * (.42 * sin(t) + .16 * (1 - cos(t))); w = r * (.16 + .16 * (1 - cos(t))); o.append(surf(np.stack([np.stack([x, y - 0 * w, -w * .9 - .02 * r], 1), np.stack([x, y, w * .9], 1)]), tone(c, 1.0), gloss=.35));
        if tails: o.append(Mesh([(0, 0, -.03 * r), (s * r * .22, .0, -.03 * r), (s * r * .85, -r * 1.05 * tails, -.12 * r), (s * r * .40, -r * 1.2 * tails, -.12 * r)], [(0, 1, 2), (0, 2, 3)], tone(c, .86), nn=[(0, 0, -1)] * 4, gloss=.3))
    o.append(blob((r * .17, r * .19, r * .20), tone(c, 1.05), (0, 0, -.04 * r), 1, gloss=.35)); m = join(*o); m.turn(0, 0, spin);
    if tuple(n) != (0, 0, -1): f = S.frame(unit(-A(n, float))); m.v = (m.v @ f.T).astype(F); m.nn = (m.nn @ f.T).astype(F)
    return m.move(*at)
def squares(nx, ny, w, h, th, c=DARK, seed=0, gap=.10, skip=(), at=(0, 0, 0), gloss=.7):
    """the raised pieces of a bar of chocolate, in the plane z = 0, looking to -Z"""
    a, b = w / nx, h / ny; o = []; q = R(seed); V8, F8 = [], []
    for i in range(nx):
        for j in range(ny):
            if (i, j) in skip: continue
            x, y = -w / 2 + a * (i + .5), b * (j + .5); s0 = A((a / 2 * .985, b / 2 * .985)); s1 = s0 - gap * min(a, b); k = len(V8); V8 += [(x + sx * s0[0], y + sy * s0[1], 0) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(x + sx * s1[0], y + sy * s1[1], -th) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; F8 += [(k + 4, k + 6, k + 5), (k + 4, k + 7, k + 6)] + [t for e in range(4) for g in ((e + 1) % 4,) for t in ((k + e, k + 4 + e, k + 4 + g), (k + e, k + 4 + g, k + g))]
    return Mesh(V8, F8, c, sharp=20, gloss=gloss).vary(.06, 2, seed).move(*at)
def salt(P, N, r=.022, seed=0): return grains(P, N, r, WHITE, seed, .8)
def strand(pts, r, c, n=7, m=24, **k):
    """a rope of dough or liquorice along points; r may change along it"""
    L = line(pts, m); rr = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, np.size(r)), np.atleast_1d(r).astype(float)); T, X, Y = frames(L); a = np.arange(n + 1) / n * TAU; N = X[:, None] * cos(a)[None, :, None] + Y[:, None] * sin(a)[None, :, None]; return surf(L[:, None] + N * rr[:, None, None], c, N=unit(N), **k)
def bitten(w, h, n=5, bites=(), r=.05, seed=0):
    """outline of a plate (x, y) from (-w/2, 0) to (w/2, h) with bites (x, radius) along its upper edge; from the upper right corner to the left"""
    xs = np.linspace(w / 2, -w / 2, n); y = np.full(n, h)
    for x, s in bites: d = np.abs(xs - x) / s; y = np.where(d < 1, h - s * np.sqrt(np.clip(1 - d ** 2, 0, 1)) * (.86 + .14 * np.abs(cos(d * 6))), y)
    return xs, y
# ---------- on the road: hard things. rock 1.24 x 1.1 x .85
def rock0():
    """rock sugar, rose and clear"""
    q = R(4); a, b = (.90, .36, .50), (.95, .84, .88); w0, w1 = (.88, .80, .84), (.96, .95, .95); o = [coat(blob((.52, .20, .44), (.94, .78, .82), (0, .04, 0), 1, .22, 2, 3, leaf=.4), 40, .035, 2)]
    for x, z, dx, dz, r, l, k in ((-.02, .04, -.05, .10, .175, .84, 0), (.20, -.10, .34, -.20, .150, .70, 1), (-.24, -.08, -.42, -.22, .150, .66, 0), (.04, -.26, .06, -.55, .125, .58, 1), (.30, .16, .62, .30, .120, .58, 0), (-.28, .20, -.60, .36, .120, .56, 1), (.40, -.14, .95, -.25, .085, .36, 1), (-.40, -.22, -.9, -.5, .080, .34, 1), (.18, -.36, .35, -1.0, .080, .34, 0), (-.16, -.36, -.35, -1.0, .075, .32, 0)): o.append(crystal((x, .02, z), (dx, 1.0, dz), r, l, *((a, b) if k == 0 else (w0, w1))))
    return dict(mesh=join(*o), meta=meta())
def chunk(r, c, seed, at=(0, 0, 0), n=15, **k):
    """a broken lump with flat faces"""
    from scipy.spatial import ConvexHull
    q = R(seed); p = q.normal(size=(n, 3)); p = unit(p) * A(r); h = ConvexHull(p); f = h.simplices.copy(); g = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); f = np.where(((g * h.equations[:, :3]).sum(1) < 0)[:, None], f[:, ::-1], f); return Mesh(p, f, c, sharp=16, gloss=.55, **k).vary(.10, 3, seed).move(*at)
def nut(r, at, seed=0): m = turned([(0, 0), (r * .7, r * .12), (r, r * .9), (r * .62, r * 1.6), (0, r * 2.0)], 7, (.70, .42, .19), gloss=.5); m.c = np.where((m.v[:, 1] < r * .30)[:, None], V(.90, .76, .54), m.c).astype(F); q = R(seed); return m.turn(q.uniform(-70, 70), 0, q.uniform(-70, 70)).move(*at)
def piece(nx, ny, s, th, c, inner=None, seed=0):
    """a piece of a chocolate bar, flat on y = 0"""
    w, d = nx * s, ny * s; m = join(box(w, th, d, c, .015, gloss=.6), squares(nx, ny, w, d, th * .55, c, seed).turn(90, 0, 0).move(0, th, -d / 2)); return m
def rock1():
    o = [chunk((.44, .40, .40), DARK, 5, (-.16, .30, .08), 13), chunk((.34, .27, .32), MILK, 8, (.30, .20, -.14), 12), chunk((.22, .17, .20), (.93, .85, .70), 3, (-.38, .12, -.36), 11), chunk((.15, .12, .14), DARK, 12, (.10, .08, -.46), 10), piece(2, 2, .24, .10, MILK, seed=2).turn(-58, 24, 8).move(.02, .56, -.26), nut(.085, (.47, .0, -.44), 2), nut(.08, (-.12, .0, -.52), 3), nut(.075, (-.50, .22, -.26), 4), nut(.08, (.34, .42, -.10), 5)]; return dict(mesh=join(*o), meta=meta())
def rock2():
    o = [macaron(.38, .37, PINK, CREAM, 18, 1, True).turn(3, 0, -4).move(-.24, .01, .12), macaron(.36, .35, MINT, (.40, .25, .16), 18, 2, True).turn(-4, 0, 5).move(.27, .0, -.02), macaron(.37, .36, (.50, .30, .19), CREAM, 18, 3, True).turn(-9, 0, 7).move(.02, .38, .06), macaron(.27, .28, LEMON, WHITE, 16, 4, True).turn(0, 0, -62).turn(0, -38, 0).move(-.36, .26, -.34)]; return dict(mesh=join(*o), meta=meta())
def truffle(r, c, seed=0, kind=0, at=(0, 0, 0)):
    """kind 0 = icing threads, 1 = cocoa, 2 = chopped nuts"""
    m = blob(r, c, (0, r * .96, 0), 2, .03, 2, seed, gloss=.75 if kind == 0 else .05); o = [m]
    if kind == 0:
        t = np.linspace(-1, 1, 64); a = (np.abs(((t * 4.5 + 20) % 2) - 1) * 2 - 1) * np.sqrt(1 - (t * .86) ** 2) * .80; d = unit(np.stack([t * .86, np.sqrt(np.clip(1 - (t * .86) ** 2 - a ** 2, .04, 1)), a], 1)); B = unit(np.cross(d, np.gradient(d, axis=0))) * r * .055; Q = d * r * 1.022 + (0, r * .96, 0); o.append(surf(A([Q - B - d * r * .03, Q + d * r * .035, Q + B - d * r * .03]), WHITE if sum(c) < 1.5 else ROSE, N=A([d, d, d]), gloss=.5))
    if kind == 1: m.vary(.35, 14 * .3 / r, seed)
    if kind == 2: P, N = on(m, 62, seed, -.3); q = R(seed); o.append(grains(P, unit(N + q.normal(size=N.shape) * .5) * 1.0, r * .085, A([(.90, .74, .47), (.72, .47, .23), (.84, .62, .34)])[q.integers(0, 3, 62)], seed, .1))
    return join(*o).turn(0, seed * 50, 0).move(*at)
def rock3(): return dict(mesh=join(truffle(.315, DARK, 1, 0, (-.29, 0, -.08)), truffle(.30, (.90, .80, .62), 2, 0, (.30, 0, -.14)), truffle(.29, (.42, .27, .18), 3, 1, (.03, 0, .32)), truffle(.29, (.62, .40, .22), 4, 2, (.0, .40, -.03))), meta=meta())
# block 2.0 x 1.7 x 1.5
def waffle(w, d, th, nx, nz, c=(.93, .69, .35), seed=0, both=True):
    """a crisp waffle: bars crossing over a thin sheet; lies on y = 0"""
    q = R(seed); o = [box(w * .985, th * .40, d * .985, tone(c, .80), .0, at=(0, th * .30, 0))]; bw = .30 * w / nx
    for y, s in ((th * .66, 1),) + (((th * .34, -1),) if both else ()):
        for k, n, L in ((0, nx, d), (1, nz, w)):
            for i in range(n + 1):
                x = (i / n - .5) * ((w if k == 0 else d) - bw); a, b = bw * .55, bw * .34; h = th * .34; P = A([(-a, 0), (-b, h), (b, h), (a, 0)]); Z = A([-L / 2, L / 2]); e = .02
                v = [(x + p[0], y + s * p[1], z * (1 - e * (j in (1, 2)))) for z in Z for j, p in enumerate(P)]; f = [(0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7)]; m = Mesh(v, f if s < 0 else [t[::-1] for t in f], tone(c, q.uniform(.96, 1.08)), sharp=30)
                if k: m.turn(0, 90, 0)
                o.append(m)
    m = join(*o); m.solid(); m.c = np.clip(m.c * (.86 + .26 * fbm(m.v * 3, 2, seed))[:, None] * mix(V(1, 1, 1), V(.86, .74, .62), smooth(.62, 1.0, np.maximum(np.abs(m.v[:, 0]) / w * 2, np.abs(m.v[:, 2]) / d * 2) ** 3)), 0, .96).astype(F); return m
def block0():
    q = R(2); o = []; y = 0
    for i in range(4): o.append(waffle(1.86 - i * .03, 1.58 - i * .02, .275, 5, 4, seed=i, both=i > 0).turn(0, (-4, 5, -2, 4)[i], 0).move((.02, -.03, .02, 0)[i], y, 0)); y += .262
    a = np.arange(27) / 26 * TAU; rx, rz = .72 + .10 * sin(a * 3 + 1), .60 + .09 * sin(a * 4); dn = np.maximum(0, sin(a * 5 + .7)) ** 2; sy = lambda f, k: np.stack([cos(a) * rx * f, a * 0 + y + k, sin(a) * rz * f], 1); syr = (.50, .20, .035); o.append(surf(A([sy(0, .045), sy(.6, .045), sy(.95, .035), sy(1.06, -.015)]), syr, gloss=1, leaf=.30))
    for x, s, l in ((-.52, 1, .55), (.10, 1, .82), (.58, 1, .40)): o.append(strand([(x, y + .02, -.55), (x + .01, y + .0, -.80), (x, y - .12, -.845), (x + .02, y - l * .6, -.86), (x + .01, y - l, -.85)], [.07, .07, .05, .045, .075], syr, 6, 9, gloss=1, leaf=.30))
    o += [cream(.36, .40, WHITE, 8, 7, seed=1).move(.02, y + .03, -.02), berry(.135, (.02, y + .28, -.03), 1), berry(.13, (-.46, y + .05, -.24), 2, turn=(0, 0, 78)), berry(.12, (.52, y + .05, -.30), 3, turn=(-20, 0, -80))]; return dict(mesh=join(*o), meta=meta())
def block1():
    o = [macaron(.93, .50, PINK, CREAM, 22, 1), macaron(.92, .50, (.93, .87, .74), ROSE, 22, 2).turn(1.5, 0, -2).move(.05, .50, -.02), macaron(.86, .47, MINT, (.42, .26, .17), 22, 3).turn(-2, 0, 3).move(-.05, 1.0, .02)]; return dict(mesh=join(*o), meta=meta())
def foil(P, c=GOLD, amp=.03, seed=0, gloss=.85):
    """crumpled foil over a net of points"""
    P = A(P, float); q = R(seed); P = P + q.normal(size=P.shape) * amp; m, n = P.shape[:2]; v = P.reshape(-1, 3); i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).reshape(-1); f = np.concatenate([np.stack([i, i + 1, i + n + 1], 1), np.stack([i, i + n + 1, i + n], 1)]); w = v[f]; g = np.cross(w[:, 1] - w[:, 0], w[:, 2] - w[:, 0]); f = f if (g * (w.mean(1) - v.mean(0))).sum() > 0 else f[:, ::-1]; k = q.uniform(.80, 1.16, len(f)); return Mesh(w.reshape(-1, 3) if (f == f).all() and False else v[f].reshape(-1, 3), np.arange(len(f) * 3).reshape(-1, 3), np.repeat(np.clip(A(c, float) * k[:, None], 0, .96), 3, 0), sharp=5, gloss=gloss)
def block2():
    """three thick bars of chocolate, the upper one still half in its foil"""
    q = R(6); o = []; y = 0; H = .43
    for i, (c, a) in enumerate(((DARK, 3), ((.94, .86, .72), -4), (MILK, 2))):
        w, d = 1.88, 1.56; b = join(box(w, H * .62, d, c, .03, gloss=.6), squares(5, 4, w * .97, d * .97, H * .36, c, i, .11).turn(90, 0, 0).move(0, H * .60, -d * .485)) if i == 2 else join(box(w, H * .97, d, c, .045, gloss=.6), *[box(.035, H * .5, d * 1.004, tone(c, .55), 0, at=(x, H * .45, 0)) for x in A([-.6, -.2, .2, .6]) * w / 2 * 1.0], box(w * 1.004, H * .5, .035, tone(c, .55), 0, at=(0, H * .45, 0)))
        if i == 1: b = join(b, grains(*on(b, 34, 3, -.5), .035, (.86, .20, .30), 3, .4))
        o.append(b.turn(0, a, 0).move((.0, .03, -.02)[i], y, 0)); y += H
    w, d = 1.93, 1.62; z = np.linspace(-1, 1, 9); e = .16 + .16 * q.uniform(-1, 1, 9); r = lambda x, yy, zz: np.stack([np.broadcast_to(x, 9), np.broadcast_to(yy, 9), np.broadcast_to(zz, 9)], 1); f = foil(A([r(e, .02, z * d / 2), r(e, H * .5, z * d / 2 * 1.0), r(e + .04, H * 1.03, z * d / 2 * .96), r(w * .25, H * 1.06, z * d / 2 * .98), r(w * .49, H * 1.03, z * d / 2 * .97), r(w * .51, H * .5, z * d / 2), r(w * .5, .0, z * d / 2)])[2:], GOLD, .018, 3); sd = [foil(A([np.stack([np.linspace(.16 + .12 * (j % 2), w * .5, 6), np.full(6, H * h), np.full(6, s * d * .515)], 1) for j, h in enumerate((0, .5, 1.02))]), GOLD, .018, 5 + s) for s in (-1, 1)]; o.append(join(f, *sd).turn(0, 2, 0).move(-.02, y - H, 0)); o += [nut(.10, (-.55, y + .10, -.35), 1), nut(.095, (-.38, y + .10, -.52), 3), nut(.09, (-.62, y + .10, -.58), 5)]; return dict(mesh=join(*o), meta=meta())
def rrect(w, d, r, n=4): return A([(sx * (w / 2 - r) + cos(a) * r, sz * (d / 2 - r) + sin(a) * r) for k, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for a in np.linspace(k * pi / 2, (k + 1) * pi / 2, n)])
def tin(w, d, r, rows, n=4, inward=False, **k):
    """a round-cornered box from outlines: rows = [(grow, y, colour of the strip up to the next)]"""
    o = [];
    P = [np.concatenate([q, q[:1]]) for q in (rrect(w + 2 * g, d + 2 * g, max(r + g, .01), n) for g, y, c in rows)]; net = A([np.stack([p[:, 0], np.full(len(p), y), p[:, 1]], 1) for p, (g, y, c) in zip(P, rows)]); return surf(net, rows=[c for g, y, c in rows[:-1]], inward=inward, **k)
def swirlcookie(r, h=.11, seed=0, c=(.90, .72, .44), dot=CHERRY):
    n = 9; a = np.arange(n * 2 + 1) / (n * 2) * TAU; z = 1 - .13 * (np.arange(n * 2 + 1) % 2); pr = [(1.0, 0), (1.02, .4), (.80, .95), (.45, 1.0), (.22, .55), (0, .5)]; P = A([np.stack([cos(a + i * .22) * r * x * (z if x > .3 else 1), np.full(n * 2 + 1, h * y), sin(a + i * .22) * r * x * (z if x > .3 else 1)], 1) for i, (x, y) in enumerate(pr)]); m = surf(P, A([[tone(c, (.72 if j % 2 else 1.02) * (.86 if i < 2 else 1))] for i in range(6) for j in range(n * 2 + 1)]).reshape(6, n * 2 + 1, 3)); return join(m, dome(r * .24, (0, h * .5, 0), (0, 1, 0), dot, 7, .6, gloss=1, leaf=.6))
def block3():
    """a tin of butter biscuits, its lid leans on it"""
    M2, G = (.44, .74, .66), GOLD; w, d, h = 1.80, 1.54, .94; q = R(3); o = [tin(w, d, .26, [(-.03, 0, G), (.02, .02, G), (.03, .07, G), (0, .10, M2), (.0, .30, CREAM), (0, .62, M2), (0, h - .10, G), (.035, h - .06, G), (.03, h, G), (-.03, h, G), (-.05, h - .12, G)], 5, gloss=.7), tin(w - .1, d - .1, .22, [(0, h - .16, TOFF), (-.6, h - .15, TOFF)], 4)]
    for i in range(12): x = -w / 2 + .32 + i * (w - .64) / 11; o.append(dome(.045 if i % 2 else .065, (x, .46, -d / 2 - .002), (0, 0, -1), [ROSE, PINK][i % 2], 6, .25, gloss=.5))
    for s in (-1, 1): o += [dome(.055, (s * (w / 2 + .002), .46, z), (s, 0, 0), ROSE, 6, .25, gloss=.5) for z in (-.36, 0, .36)]
    for i, (x, z, r, tx, tz) in enumerate(((-.50, -.36, .31, -12, 14), (.10, -.42, .31, -16, -4), (.56, -.18, .29, -6, -16), (-.52, .26, .31, 10, 12), (.10, .16, .32, 4, 4), (.50, .42, .28, 14, -14))): o.append((swirlcookie(r, .13, i) if i % 3 != 1 else biscuit(r, .11, i, 12, 6)).turn(tx, i * 40, tz).move(x, h + (.02 if i != 4 else .15), z))
    o.append(swirlcookie(.27, .12, 9).turn(-58, 0, 18).move(-.28, h + .20, -.30)); return dict(mesh=join(*o), meta=meta())
# wall 3.8 x .56 x 1.15
def wall0():
    """a bar of chocolate on its long edge, its foot still in foil, somebody has had two bites"""
    W, H, th = 3.76, 1.12, .27; bt = ((-1.12, .27), (-.72, .20), (1.30, .30)); n = 45; xs, y = bitten(W, H, n, bt); C = MILK; o = []; z0, z1 = -th / 2, th / 2; q = R(1)
    lo = np.stack([xs, xs * 0, xs * 0 + z0], 1); hi = np.stack([xs, y, xs * 0 + z0], 1); o += [surf(A([lo, hi]), C, N=np.broadcast_to(A((0, 0, -1.)), (2, n, 3)), gloss=.6), surf(A([lo, hi]) + (0, 0, th), C, N=np.broadcast_to(A((0, 0, 1.)), (2, n, 3)), gloss=.6)]; bi = np.stack([y < H - .01] * 2)[..., None]; g = np.gradient(y) / np.gradient(xs); N = unit(np.stack([-g, g * 0 + 1, g * 0], 1)); o.append(surf(A([hi, hi + (0, 0, th)]), np.where(bi, A((.88, .70, .50)), A(C, float)), N=np.stack([N, N]), gloss=.3)); o += [box(.02, H, th, C, 0, at=(s * (W / 2 - .01), 0, 0), gloss=.6) for s in (-1, 1)]
    a = W / 9; sk = [(i, 2) for i in range(9) if any(abs(-W / 2 + a * (i + .5) - x) < s + .10 for x, s in bt)]; sk = [(8 - i, j) for i, j in sk]; o += [squares(9, 3, W * .99, H * .97, .075, C, 1, .11, [(8 - i, j) for i, j in sk], (0, .015, z0)), squares(9, 3, W * .99, H * .97, .075, C, 2, .11, sk).turn(0, 180, 0).move(0, .015, z1)]
    x = np.linspace(-1.9, 1.9, 21); e = .36 + .10 * q.uniform(-1, 1, 21) + .05 * sin(x * 3); e[[0, -1]] = .38; rr = lambda yy, zz: np.stack([x, np.broadcast_to(yy, 21), np.broadcast_to(zz, 21)], 1)
    f = foil(A([rr(e, -.22), rr(e * .55, -.245), rr(.0, -.25)]), (.93, .72, .30), .012, 2); b = foil(A([rr(e, .22), rr(e * .55, .245), rr(.0, .25)]), (.93, .72, .30), .012, 3); return dict(mesh=join(*o, f, b, foil(A([rr(.30, -.25), rr(.30 * .5, -.268), rr(.02, -.262)]) * A((1.0, 1, 1)), ROSE, .004, 4, .4), *[box(.02, .30, .48, ROSE, 0, at=(s * 1.89, 0, 0)) for s in (-1, 1)]), meta=meta())
def finger(w, h, d, seed=0, c=(.93, .78, .53), n=9):
    """a ladyfinger biscuit, stands on y = 0"""
    t = A([0, .05, .16, .38, .62, .84, .95, 1.0]); k = A([.55, .86, 1.0, .97, .97, 1.0, .84, .0]); a = np.arange(n + 1) / n * TAU; P = np.stack([w / 2 * k[:, None] * np.sign(cos(a)) * np.abs(cos(a)) ** .8, np.repeat(h * t[:, None], n + 1, 1), d / 2 * k[:, None] ** .8 * np.sign(sin(a)) * np.abs(sin(a)) ** .8], 2); m = surf(P, c); m = baked(m, c, (.80, .55, .28), lambda v: smooth(.15, .95, np.abs(v[:, 0]) / w * 2) * .55 + .05, 7, seed); m.set(mat='stone'); s = fbm(m.v * V(9, 5, 9) + seed * 5, 3, seed); m.c = mix(m.c, V(.95, .90, .80), smooth(.46, .62, s) * smooth(.3, -.4, m.nn[:, 2]) * .8).astype(F); return boxuv(m)
def wall1():
    q = R(3); n = 11; w = 3.78 / n; o = [finger(w * 1.02, 1.10 + .05 * q.uniform(-1, 1), .30, i).turn(q.normal() * 1.2, 0, q.normal() * 1.0).move(-1.89 + w * (i + .5), -.02, .02 * (-1) ** i) for i in range(n)]
    xs = -1.89 + w * np.linspace(0, n, n * 2 + 1); z = np.where(np.arange(n * 2 + 1) % 2 == 1, .175, .145); rb = lambda s: surf(A([np.stack([xs, np.full(len(xs), y), s * z], 1) for y in (.44, .60)]), PINK, N=np.broadcast_to(A((0, 0, float(s))), (2, len(xs), 3)), gloss=.35); return dict(mesh=join(*o, rb(-1), rb(1), bow(.27, ROSE, (0, .53, -.21)), *[box(.012, .16, .32, PINK, 0, at=(s * 1.893, .44, 0)) for s in (-1, 1)]), meta=meta())
def wafer(w, h, d, layers=5, c=WAF, fill=PINK, seed=0, at=(0, 0, 0), top=True, inset=.02):
    """crisp wafers with cream between them: a flat block that stands on at"""
    q = R(seed); t = A([1.0 if i % 2 == 0 else .85 for i in range(layers)]); t = t / t.sum() * h; y = 0; o = []
    for i in range(layers):
        e = 0 if i % 2 == 0 else inset; b = box(w - 2 * e, t[i], d - 2 * e, tone(c, q.uniform(.95, 1.05)) if i % 2 == 0 else fill, 0, 'cloth' if i % 2 == 0 else 'plain', (0, y, 0)); f = b.solid(); keep = np.abs(f.nn[f.f[:, 0], 1]) < .5; keep |= (i == layers - 1) & (f.nn[f.f[:, 0], 1] > .5) & top; b.f = b.f[keep]; b.uv = b.uv * .42; o.append(b); y += t[i]
    return join(*o).move(*at)
def wall2():
    q = R(5); o = []; y = 0; H = (.39, .38, .37)
    for j, h in enumerate(H):
        cut = [-1.89, -.98, .02, .93, 1.89] if j % 2 == 0 else [-1.89, -1.40, -.46, .50, 1.44, 1.89]
        for i in range(len(cut) - 1): a, b = cut[i], cut[i + 1]; o.append(wafer(b - a - .02, h, .52 - .02 * j, 5, tone(WAF, q.uniform(.92, 1.05)), (PINK, (.46, .27, .17))[(i + j) % 2], i + j * 7).turn(0, q.normal() * .8, 0).move((a + b) / 2, y, q.normal() * .008))
        y += h
    return dict(mesh=join(*o, *[cream(.12, .12, WHITE, 6, 4, seed=i).move(x, y - .01, -.04) for i, x in enumerate((-1.45, -.52, .56, 1.42))], cherry(.06, (-.52, y + .06, -.04), 1, False), cherry(.06, (1.42, y + .06, -.04), 2, False)), meta=meta())
def cube(s, c, seed, at): q = R(seed); m = box(s, s, s, tone(c, q.uniform(.95, 1.02)), s * .10, 'stone', sharp=60); m.uv = m.uv * 1.5; return m.rough(.010, 5, seed).turn(q.normal() * 1.5, q.normal() * 3, q.normal() * 1.5, (0, s / 2, 0)).move(*at)
def wall3():
    """sugar cubes, white and brown"""
    q = R(8); o = []; s = .405; n = 9; w = 3.76 / n
    for j in range(3):
        for i in range(n):
            if j == 2 and i in (2, 3, 7): continue
            x = -1.88 + w * (i + .5); o.append(cube(s if j < 2 else s * .95, (.80, .55, .30) if (i * 3 + j * 5) % 7 in (0, 3) else (.95, .94, .915), i + j * 11, (x, j * .39 - .01, q.normal() * .015)))
    m = join(*o); return dict(mesh=join(m, grains(*on(m, 46, 2, -.5), .018, WHITE, 3)), meta=meta())
# rail 3.68 x .5 x .85, logs 3.24 x .64, low
def rail():
    o = [cane([(-1.84, .72, 0), (1.45, .72, 0), (1.70, .68, 0), (1.80, .54, 0), (1.72, .42, 0)], .09, (RED, WHITE), (1.15, 1), .135, 2, 7), cane([(-1.80, .36, 0), (1.40, .36, 0)], .055, (LEAFM, WHITE), (1, 1), .16, 2, 5)]
    for x in (-1.50, 0, 1.40): o += [cane([(x, .10, .0), (x, .66, .0)], .07, (WHITE, PINK), (1, 1), .12, 2, 6, (0, 0)), gum(.17, .22, (ROSE, LEMON, ROSE)[int(x > -1) + int(x > 1)], 8, 2, 8)]
    return dict(mesh=join(*o), far=join(cane([(-1.84, .70, 0), (1.45, .70, 0), (1.76, .60, 0)], .085, (RED, WHITE), (1, .8), .22, 1, 4, (0, 0)), tube([(-1.8, .36, 0), (1.4, .36, 0)], .055, MINT, 3), *[box(.14, .66, .14, PINK, 0, at=(x, 0, 0)) for x in (-1.5, 0, 1.4)]), meta=meta())
def spiral(r, turns, c1, c2, w=.68, n=14, m0=.06):
    """the end of a rolled cake: looks to +X"""
    a = np.arange(n + 1) / n * TAU; K = turns; d = r / (K + .0); B, col = [], []
    for k in range(-1, K): B += [k, k + w]; col += [c1, c2]
    B.append(K); t = np.clip(A(B)[:, None] + np.arange(n + 1) / n, 0, K) * d; return surf(np.stack([t * 0, t * cos(a), t * sin(a)], 2), N=np.broadcast_to(A((1., 0, 0)), t.shape + (3,)), rows=col)
def log0():
    """a chocolate roll"""
    r, L = .235, 3.20; n = 14; a = np.arange(n + 1) / n * TAU; x = np.linspace(-L / 2, L / 2, 9); SP = (.42, .245, .15); q = R(2); b = surf(np.stack([np.stack([np.full(n + 1, u), r * .97 + r * .97 * cos(a), r * .97 * sin(a)], 1) for u in x]), SP, mat='stone'); b = boxuv(b.vary(.22, 6, 1)); o = [b]
    for s in (-1, 1): e = spiral(r * .97, 3, SP, (.95, .89, .79)); o.append((e if s > 0 else e.turn(0, 180, 0)).move(s * L / 2, r * .97, 0))
    m = 33; u = np.linspace(-L / 2 + .02, L / 2 - .02, m); w = .75 + .42 * (.5 + .5 * sin(u * 7.3 + 1)) * (.5 + .5 * sin(u * 3.1)) + .22 * q.uniform(-1, 1, m); w2 = .75 + .42 * (.5 + .5 * sin(u * 6.1 + 4)) + .22 * q.uniform(-1, 1, m); th = np.stack([-w * 1.25, -w * 1.0, -w * .4, w2 * 0, w2 * .5, w2 * 1.0, w2 * 1.25]); rr = r * A([.98, 1.10, 1.10, 1.10, 1.10, 1.10, .98])[:, None]; ic = surf(np.stack([np.broadcast_to(u, th.shape), r * .97 + rr * cos(th), rr * sin(th)], 2), DARK, gloss=.85); ic.c = mix(ic.c, V(.93, .91, .88), (smooth(.45, .62, fbm(ic.v * V(5, 5, 9), 3, 3)) * smooth(.55, 1, ic.nn[:, 1]) * .75)).astype(F); o.append(ic)
    for i, u in enumerate((-1.2, -.6, 0, .6, 1.2)): o.append(cream(.095, .075, WHITE, 6, 4, seed=i, curl=0).move(u, r * 2.03, 0))
    return dict(mesh=join(*o), meta=meta())
def log1():
    """pretzel sticks in a ribbon"""
    q = R(7); o = []; r = .098; C = (.66, .355, .13)
    for i, (y, z) in enumerate(((r, -.20), (r, .0), (r, .20), (r * 2.74, -.10), (r * 2.74, .10))):
        d = q.uniform(-.05, .05); m = strand([(-1.60 + d, y, z), (-.5, y + q.normal() * .008, z + q.normal() * .012), (.5, y, z + q.normal() * .012), (1.60 + d, y, z)], [r * .80, r * 1.0, r * .97, r * 1.02, r * .98, r * .80], C, 8, 9, gloss=.65).vary(.22, 4, i); m.c = mix(m.c, V(.86, .60, .32), smooth(.66, .80, fbm(m.v * V(3, 9, 9), 2, i + 3)) * .7).astype(F); o += [m] + [dome(r * .8, (s * 1.60 + d, y, z), (s, 0, 0), (.85, .64, .38), 8, .35) for s in (-1, 1)]; o.append(salt(*on(m, 17 if y > .2 else 10, i, .25), .024, i))
    for x in (-.80, .80): p = A([(x, .012, -.31), (x, .20, -.30), (x, .385, -.13), (x, .40, 0), (x, .385, .13), (x, .20, .30), (x, .012, .31)]); o.append(surf(A([p - (.06, 0, 0), p + (.06, 0, 0)]), ROSE, gloss=.4))
    return dict(mesh=join(*o, bow(.17, ROSE, (-.80, .36, -.21), (0, .55, -1)), bow(.17, ROSE, (.80, .36, -.21), (0, .55, -1))), meta=meta(two=1))
# soft things: 1.7 x 1.6 x .9 to 1.2
def bush0():
    """a heap of whipped cream"""
    o = [cream(.72, .84, WHITE, 9, 9, .55, .19, 3, .70, .06)]; q = R(5)
    for i in range(6): a = i / 6 * TAU + .3; o.append(cream(.37, .40 + .06 * (i % 2), WHITE, 7, 6, .4, .20, i).move(cos(a) * .52, 0, sin(a) * .47))
    m = join(*o); return dict(mesh=join(m, rods(*on(m, 34, 2, .15), .085, .016, [PINK, RED, LEMON, ROSE], 3), cherry(.10, (.0, .78, -.02), 2)), meta=meta())
def bush1(): m = floss([(0, .40, 0, .50), (.42, .32, .06, .36), (-.42, .34, .02, .38), (.10, .32, -.34, .36), (-.12, .32, .34, .34), (.05, .68, .0, .30)], 560, seed=3, h=.07, amp=.17, fr=3.2, wn=170, wl=.24); m.v[:, 1] = np.maximum(m.v[:, 1], -.03); return dict(mesh=m, meta=meta(two=1))
def bush2():
    """marshmallows"""
    q = R(6); o = []; C = [WHITE, PINK, WHITE, (.95, .80, .82)]
    for i, (x, y, z, tx, ry, tz) in enumerate(((-.52, 0, -.12, 0, 0, 3), (.0, .03, -.36, 90, 62, 0), (.55, 0, -.14, 0, 0, -4), (.40, 0, .40, 0, 0, 3), (-.16, 0, .36, 0, 0, -3), (-.60, .03, .44, 90, 60, 0), (-.27, .43, .02, 7, 0, 9), (.32, .46, .02, 90, -52, 6), (.02, .84, .04, 5, 0, -8))): o.append(mallow(.255, .43, C[i % 4], 12, i, (tx, ry, tz), (x, y, z)))
    m = join(*o); return dict(mesh=join(m, grains(*on(m, 40, 3, .1), .016, WHITE, 2, .3)), meta=meta())
# light things: .84 wide, .7 high
def pot0(): return dict(mesh=join(case(.27, .385, .30, PINK, 15, inside=False), turned([(.37, .29), (.40, .34), (.33, .41), (0, .44)], 14, MILK), serve(.345, .36, 3, 13, (.66, .88, .77), seed=1).move(0, .36, 0), rods(*on(serve(.345, .36, 3, 13, WHITE, seed=1).move(0, .36, 0), 18, 2, .1), .07, .013, [WHITE, RED, LEMON, WHITE], 3), cherry(.075, (.015, .62, -.01), 3)), meta=meta())
def jello(r, h, c, deep, fl=9, n=3, rows=(0, .06, .30, .62, .84, .95, 1.0), seed=0, tp=.62, glow=.16):
    """a turned-out jelly with flutes: light shines through it"""
    k = fl * n; a = np.arange(k + 1) / k * TAU; t = A(rows, float); w = r * (1 - (1 - tp) * t ** 1.4); w[0] = r * .97; w[-2] = r * tp * .84; w[-1] = 0; z = 1 - .11 * (1 - np.abs(cos(a * fl / 2))) ** 1.0 * np.clip((1.0 - t) * 5, 0, 1)[:, None]; P = np.stack([w[:, None] * z * cos(a), np.repeat(h * t[:, None], k + 1, 1), w[:, None] * z * sin(a)], 2); P[-1, :, 1] = h * .985; C = mix(np.broadcast_to(V(*c), P.shape), V(*deep), (smooth(.15, .95, t)[:, None] * .75 + .25 * (1 - np.abs(cos(a * fl / 2)))[None]) * np.ones(P.shape[:2])); C[0] = mixc(c, WHITE, .35); return surf(P, C, gloss=1, leaf=.95, glow=glow)
def plate(r, c=WHITE, rim=ROSE, n=18, h=.05): return turned([(r * .55, 0), (r * .72, h * .2), (r, h), (r * .985, h * 1.25), (r * .70, h * .55), (0, h * .5)], n, rows=[tone(c, .9), c, rim, c, c], gloss=.6)
def pot1(): return dict(mesh=join(plate(.42), jello(.335, .46, (.96, .42, .38), (.74, .06, .12), 9).move(0, .03, 0), cream(.13, .13, WHITE, 7, 5, seed=2).move(0, .475, 0), cherry(.062, (.0, .56, 0), 2)), meta=meta())
def pot2():
    b = turned([(.31, .20), (.34, .30), (.335, .44), (.25, .56), (0, .60)], 14, DARK, gloss=.85); t = np.linspace(0, 1, 16); sp = np.stack([cos(t * 11) * .20 * (1 - t), .565 + .045 * t + .02 * (1 - (1 - t) ** 2), sin(t * 11) * .20 * (1 - t)], 1); return dict(mesh=join(case(.27, .41, .32, (.88, .66, .30), 16, inside=False), b, tube(sp, .022, (.95, .84, .68), 5, caps=False, gloss=.5), grains(*on(b, 26, 2, .3, lambda p, u: np.hypot(p[:, 0], p[:, 2]) > .20), .026, (.62, .74, .32), 1, .2)), meta=meta())
def pot3():
    """caramel pudding"""
    p = turned([(.355, .0), (.37, .03), (.315, .34), (.295, .39), (0, .40)], 18, (.96, .81, .47), gloss=.55, leaf=.6); p.c = np.clip(p.c * (.90 + .14 * smooth(.35, 0, p.v[:, 1]))[:, None], 0, .96).astype(F); return dict(mesh=join(plate(.42, WHITE, GOLD), p.move(0, .025, 0), drip(.295, .405, .15, 27, (.52, .22, .05), 3, .022, 8, gloss=1), cream(.13, .14, WHITE, 7, 5, seed=4).move(0, .43, 0), cherry(.062, (.0, .52, 0), 4)), meta=meta())
# rollers: radius .85 round their own middle, X = axle
def roller():
    """two fat doughnuts, back to back, with cream between them"""
    r = .375; o = []
    for s, c, sp in ((1, PINK, SPR2), (-1, (.30, .155, .095), [PINK, WHITE, LEMON, MINT])): d = doughnut(.475, r, c, 3 + s, 22, 46, sp, .13, .021, up=.98); o.append(d.move(0, .02, 0).turn(0, 0, -90 * s))
    return dict(mesh=join(*o, turned([(.0, -.10), (.70, -.10), (.80, -.02), (.80, .02), (.70, .10), (.0, .10)], 16, CREAM).turn(0, 0, 90)), meta=meta(ground=False))
def roller2():
    """a gobstopper: bands of colour, and a chip that shows the layers inside"""
    r = .85; m = blob(r, WHITE, (0, 0, 0), 3, gloss=1, sharp=170); p = m.v / r; w = p[:, 1] * 1.0 + .34 * sin(p[:, 0] * 2.6 + 1) + .22 * (fbm(p * 1.7, 2, 4) - .5) * 2;
    def col(v, n):
        q = v / r; w = q[:, 1] + .30 * sin(q[:, 0] * 2.4 + 1) + .20 * sin(q[:, 2] * 3.1); k = (w * 2.1 + 9) % 3.0; e = .10; c = np.broadcast_to(V(.95, .93, .90), v.shape); c = mix(c, V(.92, .50, .60), smooth(0, e, k) * smooth(.95, .95 - e, k)); c = mix(c, V(.55, .82, .70), smooth(1.5, 1.5 + e, k) * smooth(2.1, 2.1 - e, k)); return c
    m = m.paint(col); d = unit(A((.45, .55, -.72))); o = [m]
    for i, (s, c) in enumerate(((.36, (.95, .80, .34)), (.27, (.90, .42, .52)), (.18, (.60, .84, .74)), (.09, WHITE))): h = np.sqrt(1 - s ** 2); o.append(lay(turned([(s * r, 0), (s * r * .72, .006), (0, .008)], 14, c, gloss=.8), d * (r * (h + .006 + .004 * i)), d))
    return dict(mesh=join(*o), meta=meta(ground=False))
# swings, their gate, the start, ramp
LIQ = (.15, .10, .105)
def rope(y1, y0=0, r=.042, band=.10): return cane([(0, y0, 0), (0, y1, 0)], r, (LIQ, (.78, .11, .17)), (2.0, .8), band, 2, 6, (0, 0), m=12)
def pretzel(k=1.0, r=.105, m=44, n=8, nsalt=46):
    """in the plane z = 0, about 1.5 k wide; two loops above, the thick belly below"""
    P = A([(-.36, -.47, -.10), (-.16, -.16, -.13), (.04, .10, -.10), (.30, .42, -.02), (.60, .44, 0), (.745, .12, 0), (.62, -.30, 0), (.32, -.56, 0), (0, -.63, 0), (-.32, -.56, 0), (-.62, -.30, 0), (-.745, .12, 0), (-.60, .44, 0), (-.30, .42, 0), (-.04, .10, .02), (.16, -.16, -.07), (.36, -.47, -.10)]) * k
    rr = r * k * A([.62, .66, .70, .82, .94, 1.0, 1.10, 1.22, 1.28, 1.22, 1.10, 1.0, .94, .82, .70, .66, .62]); b = strand(P, rr, (.60, .305, .105), n, m, gloss=.75); b.c = mix(b.c, V(.90, .66, .38), smooth(.60, .74, fbm(b.v * V(4, 9, 9) / k, 2, 5)) * smooth(-.35, -.62, b.v[:, 1] / k) * .9).astype(F); b.vary(.22, 4, 2); e = [dome(r * k * .60, P[i] + (0, -.0, 0), P[i] - P[j], (.52, .26, .09), 7, .6, gloss=.7) for i, j in ((0, 1), (-1, -2))]; return join(b, *e, salt(*on(b, nsalt, 3, -.6, lambda p, u: u[:, 2] < .25), .026 * k, 2))
def swing(): return dict(mesh=join(rope(-2.86), pretzel(.93, .122).move(0, -2.93, 0), bow(.24, ROSE, (0, -2.80, -.24)), bow(.24, ROSE, (0, -2.80, .12), (0, 0, 1))), meta=meta(two=1, ground=False))
def sugarlamp(r=.30, h=.52, c=(1.0, .62, .20), deep=(.90, .30, .05), glow=.42, n=10, ribs=5, cap=GING, q=1, cols=(RED, WHITE)):
    """a lantern of boiled sugar between two biscuits; hangs down from y = 0"""
    pr = A([(.70, -.22), (.97, -.42), (1.0, -.66), (.82, -.88), (.58, -.98)]) * A([r, h]); g = turned(pr, n, c, gloss=1, leaf=1, glow=glow); t = smooth(-h * .35, -h * .9, g.v[:, 1]); g.c = np.clip(mix(np.broadcast_to(V(*deep), g.v.shape), V(*c), .35 + .65 * t), 0, .97).astype(F); o = [g, turned(A([(1.02, -.235), (1.08, -.19), (.98, -.13), (.55, -.05), (.16, 0), (0, 0)]) * A([r, h]), n, cap, mat='stone'), turned(A([(0, -1.07), (.50, -1.06), (.70, -1.0), (.64, -.94), (0, -.94)]) * A([r, h]), n, cap, mat='stone')]
    if q: o.append(surf(A([np.stack([cos(a) * r * k, a * 0 + h * y - (.055 * h * (1 + sin(a * 7)) if i == 0 else 0), sin(a) * r * k], 1) for a in (np.arange(22) / 21 * TAU,) for i, (k, y) in enumerate(((1.12, -.20), (1.05, -.115), (.60, -.02), (.0, .03)))]), WHITE, gloss=.5))
    for i in range(ribs): a = (i + .5) / ribs * TAU; L = [(cos(a) * r * k * 1.05, h * y, sin(a) * r * k * 1.05) for k, y in ((.74, -.22), (.98, -.42), (1.01, -.66), (.84, -.88), (.60, -.99))]; o.append(cane(L, r * .055, cols, (1, 1), h * .11, 2, 4, (0, 0), m=9) if q else tube(L[::2], r * .06, WHITE, 3, caps=False))
    return join(*o)
def swing1(): r, h = .64, 1.36; return dict(mesh=join(rope(-2.22), sugarlamp(r, h, n=14, ribs=6).move(0, -2.20, 0), *[gum(.085, .11, (ROSE, LEMON, MINT)[i % 3], 7, i, 0).move(cos(a) * r * .86, -2.20 - h * .10, sin(a) * r * .86) for i, a in enumerate(np.arange(9) / 9 * TAU)], cherry(.10, (0, -2.22, 0), 3, False)), meta=meta(two=1, ground=False, halo=[(0, -2.95, 0, 2.6, (.80, .36, .10))]))
def frame():
    W, H = 5.2, 4.6; o = []
    for s in (-1, 1): o += [cane([(s * W, .2, 0), (s * W, H - .02, 0)], .175, (RED, WHITE), (1, 1), .30, 2, 9, (0, 1)), gum(.46, .50, (ROSE, LEAFM)[s > 0], 11, 3 + s, 24, (s * W, -.02, 0)), bow(.42, ROSE, (s * (W - .02), H - .12, -.27))]
    o.append(cane([(-W - .55, H, 0), (W + .55, H, 0)], .155, (WHITE, PINK), (1, 1), .34, 2, 8)); o += [cane([(s * .42, H, 0), (s * .22, H - .42, 0), (0, 3.76, 0)], .036, (LIQ, (.78, .11, .17)), (2, .8), .10, 2, 5, (0, 0), m=9) for s in (-1, 1)] + [blob(.075, GOLD, (0, 3.76, 0), 1, gloss=.8)]
    for i, x in enumerate((-4.1, -3.0, -1.9, -.75, .75, 1.9, 3.0, 4.1)): o.append(cream(.21, .27, WHITE, 6, 5, seed=i).move(x, H + .12, 0) if i % 2 else gum(.17, .22, (MINT, LEMON, ROSE, PINK)[i // 2], 8, i, 8, (x, H + .13, 0)))
    f = [tube([(s * W, 0, 0), (s * W, H, 0)], .175, c, 4, caps=False) for s, c in ()]; f += [cane([(s * W, .2, 0), (s * W, H, 0)], .175, (RED, WHITE), (1, 1), .46, 1, 4, (0, 0)) for s in (-1, 1)] + [cane([(-W - .5, H, 0), (W + .5, H, 0)], .155, (WHITE, PINK), (1, 1), .75, 1, 3, (0, 0))] + [box(.6, .4, .6, c, .1, at=(s * W, 0, 0)) for s, c in ((-1, ROSE), (1, LEAFM))]; return dict(mesh=join(*o), far=join(*f), meta=meta(two=1))
def slab(P, z0, z1, c, side=None, back=True, mat='plain', **k):
    """an outline (x, y) as a flat biscuit between z0 (in front) and z1"""
    P = A(P, float); x, y = P.T; P = P if (x * np.roll(y, -1) - y * np.roll(x, -1)).sum() > 0 else P[::-1]; n = len(P); m = P.mean(0); i = np.arange(n); j = (i + 1) % n; o = [Mesh([(*p, z0) for p in P] + [(*m, z0)], np.stack([j, i, np.full(n, n)], 1), c, mat, nn=[(0, 0, -1)] * (n + 1), **k)]
    if back: o.append(Mesh([(*p, z1) for p in P] + [(*m, z1)], np.stack([i, j, np.full(n, n)], 1), c, mat, nn=[(0, 0, 1)] * (n + 1), **k))
    v = [(*P[a], z) for a in range(n) for z in (z0, z1)]; f = [t for a in range(n) for b in ((a + 1) % n,) for t in ((2 * a, 2 * b, 2 * b + 1), (2 * a, 2 * b + 1, 2 * a + 1))]; o.append(Mesh(v, f, side or c, mat, sharp=40, **k)); return boxuv(join(*o)) if mat != 'plain' else join(*o)
def pipe(pts, r=.05, c=WHITE, step=.0, n=5, k=.16, m=None, **o):
    """a line of piped icing, a little uneven"""
    p = A(pts, float); l = np.linalg.norm(p[1:] - p[:-1], axis=1).sum(); m = m or max(3, int(l / (step or r * 5))); L = line(p, m); rr = r * (1 + k * sin(np.arange(m) * 2.2)); return strand(L, rr, c, n, m, gloss=.35, leaf=.2, **o)
def swirl(R_, th, cols, sub=2, turns=.42, rows=(0, .22, .46, .68, .85, .96, 1.0), back=True, inv=False, **k):
    """a flat round sweet with colours that wind round its middle, in the plane z = 0; looks to -Z (and +Z)"""
    n = len(cols) * sub; rh = A(rows, float); ang = (np.arange(n + 1) / n)[None] * TAU + (turns * TAU * rh)[:, None] * (-1 if inv else 1); dm = np.sqrt(np.clip(1 - rh ** 5, 0, 1)) * (.72 + .28 * (1 - rh ** 2)); o = dict(gloss=1); o.update(k); q = []
    for s in (-1, 1) if back else (-1,):
        P = np.stack([cos(ang) * R_ * rh[:, None], sin(ang) * R_ * rh[:, None], np.repeat((s * th / 2 * dm)[:, None], n + 1, 1)], 2); g = np.gradient(dm * th / 2, rh * R_); N = unit(np.stack([-cos(ang) * g[:, None], -sin(ang) * g[:, None], np.full(ang.shape, float(s))], 2)); q.append(surf(P, N=N, cols=[cols[i // sub] for i in range(n)], **o))
    return join(*q)
def stack(h, r=.30, lay_=5, n=9, c=BISC, fill=(WHITE, PINK), seed=0):
    """a pillar of round biscuits with cream between them; stands on y = 0"""
    q = R(seed); H = h / lay_; P, C = [], []
    for i in range(lay_): y = i * H; e = r * q.uniform(.95, 1.04); P += [(e, y + H * .04), (e * 1.02, y + H * .62), (e * .84, y + H * .72)]; C += [tone(c, q.uniform(.90, 1.06)), tone(fill[i % len(fill)], .97), fill[i % len(fill)]]
    return turned(P + [(r * .84, h)], n, rows=C)
def plank(L, w=3.0, top=0, th=.29, step=.5, ends=(0, 0), edge=True, q=1):
    """a way of wafers: top at y = top, z from -L/2 to L/2. Cross strips of chocolate, sugar canes along both edges"""
    t = A([.075, .05, .065, .045, .055]) * th / .29; o = []; y = top
    for i, h in enumerate(t):
        e = 0 if i % 2 == 0 else .025; c = tone(WAF, (1.0, 1, .94, 1, .90)[i]) if i % 2 == 0 else (PINK, MILK)[i // 2]; b = box(w - 2 * e, h, L, c, 0, 'cloth' if i % 2 == 0 else 'plain', (0, y - h, 0)).solid(); N = b.nn[b.f[:, 0]]; b.f = b.f[(np.abs(N[:, 0]) > .5) | ((N[:, 1] > .5) & (i == 0)) | ((N[:, 1] < -.5) & (i == 4)) | ((N[:, 2] < -.5) & bool(ends[0])) | ((N[:, 2] > .5) & bool(ends[1]))]; b.uv = b.uv * .40; o.append(b); y -= h
    if q:
        n = int(round(L / step)); o += [box(w - .32, .026, .085, MILK, 0, at=(0, top, -L / 2 + step * (i + .5)), gloss=.4) for i in range(n)]
        if edge: o += [cane([(s * (w / 2 - .055), top + .035, -L / 2), (s * (w / 2 - .055), top + .035, L / 2)], .055, (RED, WHITE), (1, 1), .25, 1, 5, ends, m=5) for s in (-1, 1)]
    elif edge: o += [box(.10, .09, L, ROSE, 0, at=(s * (w / 2 - .055), top, 0)) for s in (-1, 1)]
    return join(*o)
def chevron(z, c=(.95, .20, .33), y=.03, k=1.0): return [box(.80 * k, .016, .17 * k, c, 0, at=(s * .27 * k, 0, 0)).turn(0, s * 34, 0).move(0, y, z).set(glow=.30) for s in (-1, 1)]
def lollypost(x, z, y0, y1, cols, R_=.21, seed=0): return [cane([(x, y0, z), (x, y1, z)], .035, (WHITE, PINK), (1, 1), .16, 1, 5, (0, 0), m=4), swirl(R_, .09, cols, 1, .35, (0, .45, .85, 1.0)).move(x, y1 + R_ * .8, z), bow(.12, ROSE, (x, y1 - .03, z - .05))]
def ramp():
    L, h = 3.0, .85; an = np.degrees(np.arctan2(h, L)); up = lambda m: m.turn(-an, 0, 0).move(0, h / 2, 0); o = [up(join(plank(L * 1.045, 2.96, 0, .25, .52, (1, 1)), *[c for z in (-.90, -.08, .74) for c in chevron(z, y=.032)]))]; o += [stack(H, .27, k, 9, seed=i).move(x, -.02, z) for i, (x, z, H, k) in enumerate(((-1.12, 1.14, .52, 3), (1.12, 1.14, .52, 3), (-1.12, .05, .22, 1), (1.12, .05, .22, 1)))]; o += lollypost(-1.50, 1.42, .1, 1.45, [ROSE, WHITE] * 4) + lollypost(1.50, 1.42, .1, 1.45, [LEAFM, WHITE] * 4); return dict(mesh=join(*o), meta=meta(two=1))
def shear(m, k, y0): return m.warp(lambda v: np.stack([v[:, 0], v[:, 1] + v[:, 2] * k + y0, v[:, 2]], 1))
def foot(z, h, k=5): return [stack(h, .29, k, 9, seed=int(z * 3) + i + 9).move(x, 0, z) for i, x in enumerate((-1.12, 1.12))] + [strand([(-1.45, h + .02, z), (1.45, h + .02, z)], .065, (.62, .33, .12), 6, 2, gloss=.5)]
def deck_a(): m = shear(plank(5.0, 3.0, 0, .29, .5, (0, 0)), 1.40 / 5, .70); return dict(mesh=join(m, *foot(1.5, .80, 4), *foot(-.5, .24, 1), *[shear(c, 1.40 / 5, .70) for z in (-1.55, .45) for c in chevron(z, y=.034)]), meta=meta(two=1))
def deck_m(): return dict(mesh=join(plank(4.0, 3.0, 1.40), *foot(-1, 1.09), *foot(1, 1.09)), meta=meta(two=1))
def deck_b(): return dict(mesh=join(plank(2.0, 3.0, 1.40, .29, .5, (0, 1)), *foot(0, 1.09), *chevron(.15, y=1.434), *lollypost(-1.43, .86, 1.40, 2.02, [ROSE, WHITE] * 4), *lollypost(1.43, .86, 1.40, 2.02, [ROSE, WHITE] * 4), *[gum(.13, .17, c, 8, 2, 0, (x, 1.40, -.80)) for x, c in ((-1.40, LEMON), (1.40, MINT))]), meta=meta(two=1))
def raft():
    """a waffle on marshmallows, with a cocktail flag"""
    w = waffle(1.02, 1.66, .20, 4, 6, seed=2, both=False).move(0, -.166, 0); fl = [mallow(.155, .52, (WHITE, PINK, WHITE)[i], 7, i).turn(90, 0, 0, (0, .26, 0)).move(s * .42, -.45, (i - 1) * .55) for s in (-1, 1) for i in range(3)]; q = tube([(.44, -.05, .74), (.44, .68, .74)], .014, (.93, .83, .62), 3, caps=False); f = [Mesh([(.44, .66, .74), (.44, .42, .74), (.05, .54 + .0, .70), (.24, .62, .77), (.24, .47, .77)], [(0, 1, 4), (0, 4, 3), (3, 4, 2)] if s else [(0, 4, 1), (0, 3, 4), (3, 2, 4)], c) for s, c in ((0, ROSE), (1, ROSE))]; return dict(mesh=join(w, *fl, q, *f, blob(.075, CHERRY, (.44, .05, .74), 0, gloss=1)), meta=meta(two=1))
# a lamb of marshmallows and its child; they look to +Z
def mini(r, h, c, turn=(0, 0, 0), at=(0, 0, 0), seed=0, n=7): return turned([(0, h), (r * .92, h * .92), (r, h * .10), (0, 0)][::-1], n, c, wob=.02, seed=seed, leaf=.40).move(0, -h / 2, 0).turn(*turn).move(*at)
def lamb(kid=False):
    q = R(5 if kid else 2); wool = PINK if kid else WHITE; CH = (.30, .165, .105); k = .60 if kid else 1.0; B, r3 = A((0, .37, -.06)), A((.20, .185, .30)); o = [blob(tuple(r3 * .93), tone(wool, .90), tuple(B), 1, leaf=.3)]; n = 24; i = np.arange(n) + .5; ph = np.arccos(1 - 2 * i / n); th = pi * (1 + 5 ** .5) * i; d = np.stack([cos(th) * sin(ph), cos(ph) * 1.0, sin(th) * sin(ph)], 1)
    for j, e in enumerate(d):
        if e[1] < -.80: continue
        T = S.frame(unit(e / r3)); m = mini(.088, .085, tone(wool, q.uniform(.94, 1.03)), seed=j); m.v = (m.v @ np.stack([T[:, 0], T[:, 2], -T[:, 1]], 1).T).astype(F); m.nn = (m.nn @ np.stack([T[:, 0], T[:, 2], -T[:, 1]], 1).T).astype(F); o.append(m.move(*(B + e * r3 * 1.0)))
    hz, hy, hs = .34, .53, 1.22 if kid else 1.0; hd = [blob((.112, .125, .135), CH, (0, 0, 0), 2, gloss=.45), blob((.078, .068, .078), (.40, .235, .155), (0, -.035, .105), 1, gloss=.4), blob((.026, .018, .016), ROSE, (0, -.008, .180), 1, gloss=.6)]
    for s in (-1, 1): hd += [dome(.036, (s * .068, .030, .108), (s * .52, .22, .82), (.96, .95, .92), 8, .35, gloss=.8), dome(.022, (s * .073, .031, .121), (s * .5, .2, .84), (.05, .03, .03), 7, .5, gloss=1), dome(.008, (s * .072, .042, .133), (s * .5, .2, .84), (1, 1, 1), 4, .4, glow=.4), blob((.030, .075, .045), CH, (0, 0, 0), 1, gloss=.3).move(0, -.06, 0).turn(0, 0, s * 68).move(s * .098, .045, -.02), blob((.017, .045, .024), PINK, (0, 0, 0), 1).move(0, -.062, .022).turn(0, 0, s * 68).move(s * .100, .047, -.018)]
    hd += [mini(.066, .070, tone(wool, 1.02), (q.uniform(-20, 20), 0, q.uniform(-20, 20)), p, i) for i, p in enumerate(((0, .125, .02), (-.075, .105, -.02), (.075, .105, -.02), (0, .11, -.075)))]; o.append(join(*hd).scale(hs).turn(4, 0, 0).move(0, hy, hz)); o += [bow(.10, CHERRY if not kid else LEAFM, (0, .385, .30), (0, .1, 1)), mini(.055, .07, wool, (70, 0, 0), (0, .42, -.40), 3)]
    for sx in (-1, 1):
        for z in (-.24, .12): o += [tube([(sx * .105, .26, z), (sx * .105, .035, z)], [.036, .034], CH, 6, gloss=.4), blob((.043, .030, .050), tone(CH, .6), (sx * .105, .028, z + .008), 1, gloss=.5)]
    return dict(mesh=join(*o).scale(k), meta=meta(two=1))
def mlamb(): return lamb()
def mkid(): return lamb(True)
# ---------- the start and finish
def arch(lo=False):
    """columns of candy cane between doughnuts, a biscuit beam with run-over icing, sweets on top, sugar lamps below"""
    W, H = 5.4, 4.6; o, hl = [], []; k = 0 if lo else 1; rise = lambda x: .62 * (1 - (x / 5.9) ** 2)
    xs = np.linspace(-5.95, 5.95, 7 if lo else 25); up = np.stack([xs, H + .62 + rise(xs)], 1); dn = np.stack([xs, H - .02 + rise(xs) * .72], 1)
    fr = surf(A([[(x, y, -.20) for x, y in dn], [(x, y, -.20) for x, y in up]]), GING, N=np.broadcast_to(A((0, 0, -1.)), (2, len(xs), 3)), mat='stone'); bk = surf(A([[(x, y, .20) for x, y in dn], [(x, y, .20) for x, y in up]]), GING, N=np.broadcast_to(A((0, 0, 1.)), (2, len(xs), 3)), mat='stone'); un = surf(A([[(x, y, -.20) for x, y in dn], [(x, y, .20) for x, y in dn]]), tone(GING, .7), N=np.broadcast_to(A((0, -1., 0)), (2, len(xs), 3))); o += [boxuv(fr), boxuv(bk), un] + [box(.02, .64, .40, tone(GING, .8), 0, at=(s * 5.95, H - .02, 0)) for s in (-1, 1)]
    q = R(3); X = np.linspace(-6.02, 6.02, 9 if lo else 49); Y = H + .62 + rise(X); d = lambda s: .16 + .17 * np.maximum(0, sin(X * 3.1 + s)) ** 2 + .10 * np.maximum(0, sin(X * 7.7 + s * 2)) ** 2 + (0 if lo else q.uniform(0, .05, len(X))); d1, d2 = d(1), d(4); r_ = lambda y, z: np.stack([X, y, np.broadcast_to(z, X.shape)], 1); o.append(surf(A([r_(Y - d1, -.21), r_(Y - d1 + .02, -.275), r_(Y - .03, -.265), r_(Y + .085, -.12), r_(Y + .085, .12), r_(Y - .03, .265), r_(Y - d2 + .02, .275), r_(Y - d2, .21)] if not lo else [r_(Y - .22, -.24), r_(Y + .07, -.15), r_(Y + .07, .15), r_(Y - .22, .24)]), WHITE, gloss=.55, leaf=.2))
    for s in (-1, 1):
        o.append(cane([(s * W, .3, 0), (s * W, H, 0)], .25, (RED, WHITE), (1.1, 1), .40 if k else .75, 2 if k else 1, 11 if k else 5, (0, 0))); o += [doughnut(.33, .21, (PINK, MILK)[0], 2 + s, 18, 26, SPR2, .10, .018).move(s * W, 0, 0), doughnut(.27, .155, MILK, 5 + s, 16, 16, SPR, .08, .015).move(s * W, H - .34, 0)] if k else [turned([(.54, 0), (.55, .3), (.3, .44)], 7, PINK).move(s * W, 0, 0), turned([(.40, 0), (.42, .2), (.2, .31)], 6, MILK).move(s * W, H - .34, 0)]
        y = H + .62 + rise(W) + .03; o += [serve(.50, .82, 3, 14 if k else 6, WHITE, PINK, seed=2 + s).move(s * W, y, 0), cherry(.13, (s * (W + .03), y + .72, 0), 3 + s, bool(k), 9 if k else 5)]
        for x, c in ((s * 3.35, [LEAFM, WHITE] * 5), (s * 1.72, [ROSE, WHITE] * 5)): y = H + .62 + rise(x); R_ = .43 if abs(x) > 2 else .52; o.append(tube([(x, y, 0), (x, y + .5, 0)], .035, WHITE, 4, caps=False)); o.append(swirl(R_, .16, c, 1, .40, (0, .3, .6, .88, 1.0) if k else (0, .55, 1.0), inv=s > 0).move(x, y + .36 + R_, 0))
        if k: o += [macaron(.23, .20, c, WHITE, 10, i, True).turn(90, 0, 0).move(s * x, H + .29 + rise(x) * .86, -.13) for i, (x, c) in enumerate(((.95, MINT), (2.5, PINK), (4.15, LEMON)))]; o += [cream(.20, .26, PINK, 6, 5, seed=i).move(s * x, H + .69 + rise(x), 0) for i, x in enumerate((2.52, 4.15))]
        for x in (1.45, 2.95, 4.35): y = H - .02 + rise(x) * .72; o.append((sugarlamp(.17, .34, n=6, ribs=3, q=0) if k else blob((.17, .15, .17), (1, .66, .25), (0, -.2, 0), 0, glow=.45)).move(s * x, y - .10, 0)); o += [tube([(s * x, y, 0), (s * x, y - .12, 0)], .016, LIQ, 3, caps=False)] if k else []; hl.append((s * x, y - .32, -.05, 1.5, (.85, .40, .12)))
    y = H + .62 + .62; hrt = lambda r, n: A([(r * 1.04 * sin(t) ** 3, r * (.86 * cos(t) - .32 * cos(2 * t) - .12 * cos(3 * t) - .05 * cos(4 * t))) for t in np.arange(n) / n * TAU]); n = 26 if k else 10; o += [slab(hrt(.80, n) + (0, y - .02), -.36, -.20, GING, BAKE, False, 'stone' if k else 'plain'), slab(hrt(.67, n) + (0, y), -.41, -.36, ROSE, tone(ROSE, .92), False, gloss=.8)]
    if k: P = np.concatenate([hrt(.67, 27), hrt(.67, 27)[:1]]); o += [pipe(np.concatenate([P + (0, y), np.full((28, 1), -.415)], 1), .038, WHITE, m=40), *[dome(.045, (p[0], p[1] + y, -.41), (0, 0, -1), WHITE, 6, .7, gloss=.6) for p in hrt(.44, 12)], blob((.13, .12, .07), WHITE, (0, y + .03, -.42), 1, gloss=.5), dome(.07, (0, y + .03, -.47), (0, 0, -1), CHERRY, 8, .8, gloss=1)]
    return dict(mesh=join(*o), meta=meta(two=1, halo=hl))
# ---------- trees
def flosstree(seed, L, H, c, deep, tri=560, wn=110, lo=False, amp=.42, fr=1.05):
    """candyfloss on a rolled wafer"""
    if lo: return dict(mesh=join(tube([(0, -.1, 0), (0, H, 0)], [.17, .12], tone(WAF, .92), 4, caps=False), floss(L, 120, c, deep, seed, .30, amp * .8, fr, 0, blend=.5)))
    f = floss(L, tri, c, deep, seed, .17, amp, fr, wn, .52, .5); w = cane([(0, -.12, 0), (.02, H * .5, 0), (0, H + .3, 0)], [.17, .15, .12], (WAF, tone(WAF, .80), WAF, BAKE), (1, .12, 1, .16), .16, 3, 8, (0, 0), gloss=.05); return dict(mesh=join(w, f), meta=meta(two=1))
def flossA(lo=False): return flosstree(3, [(0, 2.9, 0, 1.10), (.80, 2.55, .15, .78), (-.82, 2.65, -.1, .82), (.10, 2.55, -.75, .72), (-.15, 2.6, .75, .70), (.38, 3.65, .05, .80), (-.35, 3.95, 0, .66)], 2.1, (.965, .715, .755), (.86, .44, .54), lo=lo)
def flossB(lo=False): return flosstree(8, [(0, 3.1, 0, 1.0), (.62, 2.85, .2, .70), (-.66, 2.75, -.1, .72), (0, 2.7, -.65, .64), (.1, 4.05, 0, .82), (-.28, 4.85, .05, .52)], 2.2, (.76, .885, .955), (.47, .66, .82), lo=lo)
def lollytree(h, r, disc_, ribbon, lo=False, lean=0): y = h + r; st = tube([(0, -.1, 0), (0, h + .12, 0)], .055 if not lo else .06, WHITE, 6 if not lo else 3, caps=False, gloss=.4); return join(st, disc_.move(0, y, 0), *([] if lo else [bow(.21, ribbon, (0, h - .02, -.09)), turned([(.30, -.05), (.26, .05), (.12, .11), (0, .12)], 9, WHITE, wob=.05, gloss=.2, leaf=.2)])).turn(0, 0, lean)
def swirltree(h, r, cols, ribbon, lo, inv=False, lean=0): return dict(mesh=lollytree(h, r, swirl(r, r * .30, cols, 2, .46, inv=inv) if not lo else swirl(r, r * .30, cols[:6], 1, .30, (0, .6, 1.0), inv=inv), ribbon, lo, lean), meta=meta(two=1))
def lollyA(lo=False): return swirltree(1.75, .92, [ROSE, WHITE, PINK, WHITE] * 3 if not lo else [ROSE, WHITE] * 3, LEAFM, lo)
def lollyC(lo=False): return swirltree(1.35, .74, [(.46, .80, .65), WHITE, (.95, .85, .50), WHITE] * 3 if not lo else [(.46, .80, .65), WHITE] * 3, ROSE, lo, True)
def clear(r, th, c, deep, n=20, glow=.24, lo=False):
    """a disc of boiled sugar that lets the light through: pressed rings, darker at the rim"""
    rh = A([0, .30, .52, .60, .72, .90, .98, 1.0]) if not lo else A([0, .6, 1.0]); z = A([.42, .44, .40, .30, .46, .40, .22, 0]) if not lo else A([.42, .44, 0]); m = 9 if lo else n; a = np.arange(m + 1) / m * TAU; q = []
    for s in (-1, 1): P = np.stack([cos(a)[None] * r * rh[:, None], sin(a)[None] * r * rh[:, None], np.repeat((s * z * th)[:, None], m + 1, 1)], 2); g = np.gradient(z * th, rh * r); N = unit(np.stack([-cos(a)[None] * g[:, None], -sin(a)[None] * g[:, None], np.full((len(rh), m + 1), float(s))], 2)); t = np.clip(rh[:, None] ** 2.2 * .85 + .22 * sin(a)[None] * rh[:, None] + .10, 0, 1); C = mix(np.broadcast_to(V(*c), P.shape), V(*deep), t); q.append(surf(P, C, N=N, gloss=1, leaf=1, glow=glow))
    return join(*q)
def lollyB(lo=False): return dict(mesh=lollytree(2.0, .82, clear(.82, .26, (1.0, .74, .30), (.86, .36, .06), 22, lo=lo), ROSE, lo), meta=meta(two=1, halo=[(0, 2.82, -.05, 2.4, (.50, .24, .06))]))
def lollyD(lo=False):
    r = .56; b = blob(r, (.86, .10, .18), (0, 0, 0), 2 if not lo else 1, gloss=1, leaf=1, glow=.17); b.c = mix(np.broadcast_to(V(.72, .045, .11), b.v.shape), V(1.0, .42, .40), smooth(.35, -.9, b.v[:, 1] / r + .35 * b.v[:, 2] / r)).astype(F); return dict(mesh=lollytree(1.5, r, b, MINT, lo), meta=meta(two=1, halo=[(0, 2.05, -.05, 1.8, (.50, .09, .10))]))
def firA(lo=False):
    """a fir of piped mint icing"""
    H, W = 3.7, 1.12; k = 6 if not lo else 4; ribs = 10 if not lo else 4; n = ribs * 2; a = np.arange(n + 1) / n * TAU; P, C = [], []; g0, g1, g2 = (.40, .70, .55), (.60, .86, .73), (.88, .96, .90)
    for i in range(k):
        t, u = i / k, (i + 1) / k; y = .42 + (H - .62) * t ** .92; y2 = .42 + (H - .62) * u ** .92; r = W * (1 - t) ** .86 * 1.02 + .05; r2 = W * (1 - u) ** .86 + .03; ph = pi / ribs * (i % 2); z = np.arange(n + 1) % 2 == 0; f = lambda rr, dep, yy, sag: np.stack([cos(a + ph) * rr * (1 - dep * ~z), yy - sag * z, sin(a + ph) * rr * (1 - dep * ~z)], 1); col = lambda c, d: np.where(z[:, None], A(c), A(c) * d)
        P += ([f(r * .55, .10, y + .02 + 0 * a, 0)] if i == 0 else []) + [f(r * .96, .22, y - .03 + 0 * a, .10 * r), f(r, .20, y + .10 + 0 * a, .08 * r), f(mix(r, r2, .55) * .80, .16, mix(y, y2, .62) + 0 * a, 0)][(1 if lo else 0):]; C += ([col(tone(g0, .7), .8)] if i == 0 else []) + [col(g0, .78), col(g2, .80), col(g1, .80)][(1 if lo else 0):]
    P.append(np.stack([a * 0, a * 0 + H - .12, a * 0], 1)); C.append(np.broadcast_to(A(g2), (n + 1, 3))); b = surf(A(P), A(C), leaf=.35, gloss=.15); o = [b, tube([(0, -.1, 0), (0, .55, 0)], [.17, .15], (.62, .34, .13), 6 if not lo else 3, caps=False, gloss=.4)]
    if not lo: st = A([(cos(t) * r_, sin(t) * r_) for t, r_ in zip(np.arange(10) / 10 * TAU + pi / 2, [.27, .13] * 5)]); o += [rods(*on(b, 40, 3, -.1), .15, .026, [RED, LEMON, WHITE, PINK], 3), slab(st + (0, H + .02), -.045, .045, (.96, .78, .40), BAKE)]
    else: o.append(blob(.17, (.96, .78, .40), (0, H + .02, 0), 0))
    return dict(mesh=join(*o), meta=meta(two=1))
def firB(lo=False):
    """a sugar cone turned upside down, icing poured over it"""
    H, W = 3.1, .96; n = 16 if not lo else 6; c = lathe([(W, .0), (W * .66, H * .34), (W * .33, H * .67), (.02, H)], (.88, .64, .34), n, 'cloth'); c.uv = np.stack([np.arctan2(c.v[:, 0], c.v[:, 2]) * 1.0 + c.v[:, 1] * .55, c.v[:, 1] * .9 - np.arctan2(c.v[:, 0], c.v[:, 2]) * .6], 1).astype(F) * .75; q = R(4); m = 32 if not lo else 8; a = np.arange(m + 1) / m * TAU; w = np.arange(7) / 7 * TAU + q.uniform(-.2, .2, 7); dp = q.uniform(.35, 1, 7); u = np.abs((a[:, None] - w[None] + pi) % TAU - pi); d = (.40 + .34 * (dp[None] * np.exp(-(u / .30) ** 4)).max(1)) if not lo else np.full(m + 1, .56); d[-1] = d[0]; rad = lambda t: W * t
    ring = lambda t, th: np.stack([cos(a) * (rad(t) + th), H * (1 - t) + th * .5, sin(a) * (rad(t) + th)], 1); P = [ring(d, .0), ring(d - .012, .065), ring(d * .72, .075), ring(d * .38, .07), ring(d * .10, .065), np.stack([a * 0, a * 0 + H + .10, a * 0], 1)] if not lo else [ring(d, .02), ring(d * .5, .07), np.stack([a * 0, a * 0 + H + .10, a * 0], 1)]; ic = surf(A(P), (.97, .80, .815), gloss=.75, leaf=.2); o = [c, ic, turned([(W * .96, -.03), (W * 1.07, .02), (W * 1.07, .15), (W * .96, .20)], n, (.80, .54, .26)), cherry(.16, (0, H + .04, 0), 3, not lo, 9 if not lo else 5)]
    if not lo: o.append(rods(*on(ic, 30, 2), .14, .024, [RED, LEMON, WHITE, LEAFM], 2))
    return dict(mesh=join(*o), meta=meta(two=1))
def canetree(cols, w, ribbon, lo, h=2.15, r=.135, s=1):
    L = [(0, -.1, 0), (0, h * .6, 0), (0, h, 0), (s * .11, h + .40, 0), (s * .44, h + .58, 0), (s * .77, h + .40, 0), (s * .87, h + .05, 0)]; return dict(mesh=join(cane(L, r, cols[:2], (1, 1), .34, 1, 4, (0, 0), m=14)) if lo else join(cane(L, r, cols, w, .15, 2, 8, (0, 1)), bow(.24, ribbon, (0, h - .25, -.16)), turned([(.40, -.05), (.34, .07), (.16, .15), (0, .16)], 10, WHITE, wob=.05, gloss=.2, leaf=.2)), meta=meta(two=1))
def cane_(lo=False): return canetree((RED, WHITE), (1.1, 1), LEAFM, lo)
def cane2(lo=False): return canetree((LEAFM, WHITE, (.90, .30, .38), WHITE), (1.1, .5, .28, .5), ROSE, lo, 1.8, .12, -1)
# ---------- middle size
def gums(): return dict(mesh=join(gum(.50, .82, (.90, .30, .42), 12, 1, 34, (-.10, -.03, .16), .05), gum(.38, .60, (.98, .80, .32), 11, 2, 24, (.52, -.03, -.16), .05), gum(.32, .48, (.52, .84, .66), 11, 3, 20, (-.48, -.03, -.34), .05)), meta=meta())
def gums2(): return dict(mesh=join(gum(.44, .70, (.62, .88, .74), 12, 4, 30, (.22, -.03, .12), .05), gum(.40, .62, (.97, .62, .66), 11, 5, 26, (-.42, -.03, .02), .05), gum(.27, .40, (.93, .90, .84), 10, 6, 14, (.06, -.03, -.46), .05)), meta=meta())
def jelly(): return dict(mesh=join(jello(.92, 1.10, (1.0, .46, .40), (.80, .07, .15), 10, 3, seed=1, glow=.14).move(0, .06, 0), plate(1.12, WHITE, GOLD, 24, .10), cream(.32, .36, WHITE, 8, 6, seed=2).move(0, 1.12, 0), berry(.15, (0, 1.36, 0), 3)), meta=meta())
def jelly2(): lo_, up_ = jello(.86, .62, (.70, .93, .72), (.30, .68, .46), 10, 3, (0, .10, .55, .92, 1.0), 2, .80, .12), jello(.62, .58, (1.0, .86, .46), (.94, .60, .10), 10, 3, (0, .12, .55, .90, 1.0), 3, .66, .14); return dict(mesh=join(plate(1.06, WHITE, ROSE, 24, .10), lo_.move(0, .06, 0), turned([(.70, .0), (.71, .06), (.63, .09)], 20, WHITE, gloss=.4, leaf=.3).move(0, .64, 0), up_.move(0, .71, 0), cream(.22, .25, WHITE, 7, 5, seed=5).move(0, 1.27, 0), cherry(.10, (0, 1.42, 0), 2)), meta=meta())
def sign():
    """biscuit arrows on a candy cane"""
    ar = A([(-.62, -.17), (.36, -.17), (.36, -.29), (.72, 0), (.36, .29), (.36, .17), (-.62, .17), (-.54, 0)]); f = lambda s, y, c, t: join(slab(ar, -.12, -.03, GING, BAKE, True, 'stone'), pipe(np.concatenate([ar * (.88, .80), np.full((8, 1), -.125)], 1)[[0, 1, 2, 3, 4, 5, 6, 7, 0]], .022, WHITE, m=30, n=4), dome(.075, (-.26, 0, -.12), (0, 0, -1), c, 7, .7, gloss=.8), dome(.06, (0, 0, -.12), (0, 0, -1), WHITE, 7, .7, gloss=.8), dome(.075, (.26, 0, -.12), (0, 0, -1), c, 7, .7, gloss=.8)).scale(s, 1, 1).turn(0, s * 8, t).move(s * .12, y, -.05)
    return dict(mesh=join(cane([(0, -.1, 0), (0, 2.05, 0)], .09, (RED, WHITE), (1, 1), .16, 2, 8, (0, 1)), f(1, 1.62, ROSE, 5), f(-1, 1.02, LEAFM, -4), gum(.24, .22, WHITE, 9, 3, 12)), meta=meta())
def lamp(lo=False):
    L = [(0, -.1, 0), (0, 1.5, 0), (0, 2.25, 0), (0, 2.62, -.10), (0, 2.78, -.38), (0, 2.68, -.64), (0, 2.50, -.70)]; o = [cane(L, .075, (WHITE, ROSE), (1, 1), .16 if not lo else .5, 2 if not lo else 1, 7 if not lo else 3, (0, 1) if not lo else (0, 0))]; o += [sugarlamp(.21, .44, n=9, ribs=4).move(0, 2.44, -.70), gum(.26, .26, WHITE, 9, 3, 12), bow(.17, LEAFM, (0, 1.95, -.09))] if not lo else [turned([(.11, -.40), (.21, -.25), (.13, -.09), (0, -.02)], 5, (1.0, .66, .24), glow=.42, leaf=1).move(0, 2.44, -.70)]
    return dict(mesh=join(*o), meta=meta(two=1, halo=[(0, 2.17, -.72, 2.0, (.80, .38, .11))]))
# ---------- small things on the icing
def rosette(r, c, seed=0): m = serve(r, r * .62, 2, 9, c, seed=seed, fat=.55, bulge=.30, curl=.05, shade=.70); return m
def leaf_(l, a, at, c=LEAFM): return Mesh([(0, .01, 0), (l * .45, .05, l * .24), (l, .02, 0), (l * .45, .05, -l * .24), (l * .5, .015, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], [tone(c, .8), c, tone(c, 1.1), c, tone(c, .72)], nn=[(0, 1, 0)] * 5, gloss=.2).turn(0, a, 0).move(*at)
def roses(): return dict(mesh=join(rosette(.21, ROSE, 1).move(-.06, .0, .05), rosette(.17, (.97, .87, .74), 2).move(.28, .0, -.08), rosette(.13, PINK, 3).move(-.22, .0, -.24), *[leaf_(.24, a, p) for a, p in ((30, (.06, 0, .20)), (200, (-.22, 0, .08)), (110, (.18, 0, -.24)), (250, (-.02, 0, -.20)))]), meta=meta(noshade=1))
def kisses(): return dict(mesh=join(*[cream(r, r * 1.35, c, 6, 4, seed=i, fat=.75).move(x, -.01, z) for i, (x, z, r, c) in enumerate(((-.10, .10, .19, WHITE), (.24, -.04, .16, PINK), (-.26, -.18, .13, MINT), (.06, -.26, .12, WHITE)))]), meta=meta(noshade=1))
def beans(): q = R(4); return dict(mesh=join(*[turned([(0, -.13), (.055, -.11), (.082, -.02), (.058, .10), (0, .13)], 6, c, gloss=.95, leaf=.5).turn(90, 0, 0).turn(0, q.uniform(0, 360), 0).move(x, .072, z) for x, z, c in ((-.24, .12, CHERRY), (.02, .22, LEMON), (.24, .05, MINT), (-.05, -.08, PINK), (.17, -.22, CHERRY), (-.30, -.20, (.93, .60, .30)))]), meta=meta(noshade=1))
def mint_(r, c, at, tilt=0, a=0): return join(swirl(r, r * .42, [c, WHITE] * 5, 1, .16, (0, .5, .86, 1.0), False).turn(90, 0, 0), turned([(r * .8, -r * .2), (r, 0)], 10, tone(WHITE, .85))).move(0, r * .2, 0).turn(0, a, tilt).move(*at)
def mints(): return dict(mesh=join(mint_(.20, RED, (-.12, 0, .08), 0, 10), mint_(.18, LEAFM, (.24, 0, -.06), 0, 40), mint_(.18, RED, (-.02, .06, -.20), 24, 70)), meta=meta(noshade=1))
def minis(): q = R(6); return dict(mesh=join(*[mini(.095, .13, c, (90 * (i % 2), q.uniform(0, 360), 0), (x, .065 if i % 2 == 0 else .092, z), i) for i, (x, z, c) in enumerate(((-.20, .10, WHITE), (.04, .20, PINK), (.22, .02, WHITE), (-.04, -.06, (.76, .90, .82)), (.12, -.24, PINK), (-.26, -.20, WHITE)))]), meta=meta(noshade=1))
def cubes(): return dict(mesh=join(*[cube(.19, c, i, (x, y, z)).turn(0, 0, 0) for i, (x, y, z, c) in enumerate(((-.16, 0, .08, WHITE), (.10, 0, .02, (.80, .55, .30)), (-.04, .19, .05, WHITE), (.26, 0, -.20, WHITE)))]), meta=meta(noshade=1))
def shells(c, c2=None, lo=False, top=None):
    """a border of piped cream along X, 3.8 long"""
    k = 8; per = (3 if not lo else 1); n = k * per + 1; x = np.linspace(-1.9, 1.9, n) + 0; t = np.arange(n) / per % 1; e = np.where(t < .01, .70, np.where(t < .5, 1.0, .92)) if not lo else np.full(n, .92); m = 7 if not lo else 3; a = np.linspace(-.12, pi + .12, m); z = np.arange(m) % 2 == 0; rb = np.where(z, 1.0, .84) if not lo else np.ones(m); P = np.stack([np.repeat((x - .0)[:, None], m, 1) + (.05 * sin(a)[None] * (e[:, None] > .95) if not lo else 0), .02 + .20 * e[:, None] * sin(a)[None] * rb[None], .20 * e[:, None] * cos(a)[None] * rb[None]], 2); C = A(c)[None, None] * np.where(e < .8, .80, 1.0)[:, None, None] * np.where(z, 1, .88)[None, :, None] * np.ones(P.shape); o = [surf(P, C, leaf=.35, gloss=.15)]
    if top: o += [top(i).move(-1.9 + 3.8 / k * (i + .5), .19, 0) for i in range(1, k, 2)]
    return join(*o)
def piping(lo=False): return dict(mesh=shells(WHITE, lo=lo), meta=meta(noshade=1))
def piping2(lo=False): return dict(mesh=shells(PINK, lo=lo, top=None if lo else lambda i: blob(.062, (.95, .93, .88), (0, .02, 0), 1, gloss=1) if i % 4 == 1 else turned([(0, -.02), (.055, .0), (.07, .05), (.045, .10), (0, .115)], 7, CHERRY, gloss=1, leaf=.5)), meta=meta(noshade=1))
# ---------- landmarks
def fringe(P, d=.28, k=.30, out=(0, 0, -1), c=WHITE, seed=0, n=0, th=.07):
    """icing that hangs down along an edge P (points from one end to the other), its lower rim in soft drips"""
    P = A(P, float); q = R(seed); s = np.concatenate([[0], np.cumsum(np.linalg.norm(P[1:] - P[:-1], axis=1))]); n = n or max(4, int(s[-1] / (k * .5))); u = np.linspace(0, s[-1], n); L = np.stack([np.interp(u, s, P[:, i]) for i in range(3)], 1); O = unit(A(out, float)); w = d * np.where(np.arange(n) % 2 == 0, q.uniform(.75, 1.25, n), q.uniform(.22, .40, n)); dn = A((0, -1., 0)) * w[:, None]
    return surf(A([L - O * .02 + (0, th * .4, 0), L + O * th * .8 + (0, th * .2, 0), L + O * th + dn * .55, L + O * th * .7 + dn, L - O * .01 + dn * 1.02]), c, N=np.broadcast_to(O + A((0, .25, 0)), (5, n, 3)), gloss=.5, leaf=.15)
def house(lo=False):
    """a gingerbread house: striped roof, icing along every edge, windows of boiled sugar, candyfloss from the chimney"""
    k = 0 if lo else 1; W, H, D, G = 4.3, 2.55, 3.5, 2.15; z = -D / 2; q = R(4); o = [slab([(-W / 2, -.1), (W / 2, -.1), (W / 2, H), (0, H + G), (-W / 2, H)], z, -z, GING, tone(GING, .84), True, 'stone' if k else 'plain')]; hl = []
    e, r0 = W / 2 + .52, H + G + .10; ey = H - .42; rows_ = 7 if k else 2; dz = D / 2 + .42
    for s in (-1, 1):
        P, C = [], []
        for i in range(rows_): t0, t1 = i / rows_, (i + 1) / rows_; a, b = A((s * e * t0, r0 + (ey - r0) * t0)), A((s * e * t1, r0 + (ey - r0) * t1)); nn = unit(A((s * (r0 - ey), e))); P += [a + nn * .10, b + nn * .19] if k else [a + nn * .12, b + nn * .15]; C += [(PINK, (.985, .87, .84))[i % 2], tone(ROSE, .9)]
        zz = np.linspace(-dz, dz, 2); o.append(surf(A([[(x, y, v) for v in zz] for x, y in P]), rows=C[:-1], mat='plain', gloss=.25)); a, b = A((0, r0)), A((s * e, ey)); m = box(float(np.linalg.norm(b - a)), .16, dz * 2, tone(GING, .82), 0, 'stone' if k else 'plain').turn(0, 0, float(np.degrees(np.arctan2((b - a)[1] * s, (b - a)[0] * s)))); o.append(m.move(*((a + b) / 2 - (0, .10)), 0))
        g = np.linspace(0, 1, 9 if k else 3)[:, None]; L = A((0, r0 + .12, -dz - .02)) * (1 - g) + A((s * (e + .08), ey + .02, -dz - .02)) * g; o.append(fringe(L, .34 if k else .22, .46, seed=3 + s)); o.append(fringe([(s * (e + .10), ey + .08, -dz), (s * (e + .10), ey + .08, dz)], .32, .50 if k else 2.0, (s, 0, 0), seed=5 + s))
    o.append(turned([(0, -.02), (3.1, -.02), (3.0, .08), (2.6, .13), (0, .14)], 20 if k else 8, WHITE, wob=[0, .05, .05, .02, 0], seed=3, gloss=.25, leaf=.15).scale(1.05, 1, .98))
    # door, windows
    dr = np.concatenate([[(-.52, .10), (.52, .10)], np.stack([cos(a := np.linspace(0, pi, 9 if k else 5)) * .52, 1.32 + sin(a) * .56], 1)]); o += [slab(dr, z - .10, z, MILK, DARK, False, gloss=.5)] + ([pipe(np.concatenate([np.concatenate([dr[1:], dr[:1]]), np.full((len(dr), 1), z - .11)], 1), .055, WHITE, m=26), dome(.075, (.30, .92, z - .11), (0, 0, -1), CHERRY, 7, .8, gloss=1), *[slab(A([(-.17, 0), (.17, 0), (.17, .34), (-.17, .34)]) + (dx, dy), z - .125, z - .10, tone(MILK, 1.25), None, False) for dx in (-.22, .22) for dy in (.30, .78, 1.24)]] if k else [])
    for x in (-1.42, 1.42):
        w = A([(-.40, 0), (.40, 0), (.40, .78), (-.40, .78)]) + (x, .86); o.append(slab(w, z - .05, z, LIT, None, False, glow=.62, gloss=.8)); hl.append((x, 1.25, z - .3, 2.0, (.80, .42, .12)))
        if k: o += [pipe([(x + a * .43, 1.25 + b * .42, z - .07) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))], .05, WHITE, m=20), pipe([(x, .86, z - .07), (x, 1.64, z - .07)], .032, WHITE, m=4), pipe([(x - .40, 1.25, z - .07), (x + .40, 1.25, z - .07)], .032, WHITE, m=4), box(1.0, .14, .26, WAF, .02, at=(x, .66, z - .10)), *[gum(.10, .15, (ROSE, LEMON, MINT, LEMON, ROSE)[i], 5, i, 0).move(x + (i - 2) * .20, .79, z - .12) for i in range(5)]]
    y = H + .62; o += [swirl(.46, .16, [ROSE, WHITE] * (6 if k else 3), 2 if k else 1, .42, **({} if k else dict(rows=(0, .6, 1.0), back=False))).move(0, y, z - .06)]
    if k: a = np.linspace(0, TAU, 25); o += [pipe(np.stack([cos(a) * .53, y + sin(a) * .53, a * 0 + z - .08], 1), .055, WHITE, m=25)] + [dome(.075, (sx * (.35 + .38 * i), H + G - .46 - .38 * i * (G / (W / 2)) - .22, z - .01), (0, 0, -1), SPR[(i + (sx > 0)) % 6], 6, .7, gloss=.7) for i in range(1, 4) for sx in (-1, 1)]
    # corners of candy cane, sweets on the ridge, chimney
    o += [cane([(s * (W / 2 + .02), 0, z - .06), (s * (W / 2 + .02), H - .18, z - .06)], .15, (RED, WHITE), (1.1, 1), .26 if k else .7, 2 if k else 1, 9 if k else 4, (0, 0)) for s in (-1, 1)]
    if k: o += [gum(.19, .30, (ROSE, MINT, LEMON, (.98, .66, .38), PINK, (.70, .62, .88))[i % 6], 7, i, 0).move(0, r0 + .10, v) for i, v in enumerate(np.linspace(-dz + .18, dz - .18, 9))]
    cx, cz = 1.15, .55; o += [box(.62, 1.55, .62, WAF, .02, 'straw', (cx, H + .55, cz)), turned([(.50, 0), (.52, .10), (.42, .18), (0, .18)], 9 if k else 5, WHITE, gloss=.4).move(cx, H + 2.06, cz), floss([(cx, H + 2.62, cz, .42), (cx + .34, H + 3.12, cz + .1, .52), (cx + .02, H + 3.70, cz, .60), (cx + .55, H + 4.15, cz + .1, .44)], 330 if k else 70, (.97, .80, .84), (.88, .56, .64), 5, .12 if k else .3, .24, 1.5, 60 if k else 0, .40, .3)]
    # by the path
    if k:
        o += [swirltree(.95, .46, [LEAFM, WHITE] * 4, ROSE, False)['mesh'].move(-1.02, 0, z - .95), swirltree(.80, .42, [ROSE, WHITE] * 4, LEAFM, False, True)['mesh'].move(1.02, 0, z - .95), *[gum(.17, .25, (ROSE, LEMON, MINT, (.98, .66, .38))[i % 4], 8, i, 10).move(s * (.78 + .10 * j), .02, z - .45 - .62 * j - (.25 if j else 0)) for i, (s, j) in enumerate(((-1, 0), (1, 0), (-1, 2), (1, 2)))], biscuit(.42, .10, 2, 13, 5).move(.05, .10, z - .55), biscuit(.36, .10, 3, 13, 5).move(-.12, .06, z - 1.30), cream(.42, .52, WHITE, 7, 6, seed=2).move(-2.35, .0, z + .1), cream(.34, .40, PINK, 7, 6, seed=3).move(2.45, .0, z + .2), cherry(.09, (-2.33, .48, z + .1), 2, False)]
    return dict(mesh=join(*o), meta=meta(two=1, halo=hl + [(0, y, z - .4, 1.6, (.45, .20, .16))]))
def flame(x, y, z, s=1.0): return turned([(0, 0), (.07 * s, .07 * s), (.055 * s, .16 * s), (0, .32 * s)], 5, (1.0, .80, .36), glow=1.0).move(x, y, z)
def cake(lo=False):
    """a cake of three storeys on its stand: sponge and cream, pink glaze, chocolate; berries, and candles that burn"""
    k = 0 if lo else 1; n = 26 if k else 9; o, hl = [], []; q = R(3)
    o.append(turned([(1.5, -.1), (1.35, .10), (.62, .30), (.55, .52), (1.0, .72), (3.05, .84), (3.12, .92), (3.0, .97), (0, .97)], n, rows=[tone(MINT, .9), MINT, tone(MINT, .9), MINT, tone(MINT, 1.03), WHITE, WHITE, tone(WHITE, .97)], gloss=.7)); y = .97
    sp, cr = (.90, .72, .44), (.955, .90, .82); o.append(turned([(2.50, y), (2.52, y + .30), (2.46, y + .34), (2.46, y + .46), (2.52, y + .50), (2.52, y + .82), (2.46, y + .86), (2.46, y + .98), (2.52, y + 1.02), (2.50, y + 1.34)], n, rows=[sp, cr, cr, cr, tone(sp, .97), ROSE, ROSE, ROSE, sp], wob=.006 if k else 0)); y1 = y + 1.34; o.append(drip(2.52, y1, .52, 48 if k else 12, WHITE, 2, .075, 13 if k else 5, r0=1.2))
    y2 = y1 + 1.22; o.append(turned([(1.80, y1), (1.82, y1 + .2), (1.80, y2)], n, (.965, .70, .72), gloss=.45, leaf=.2)); o.append(drip(1.80, y2, .40, 40 if k else 11, (.86, .34, .42), 4, .065, 11 if k else 5, r0=.8))
    y3 = y2 + 1.08; o.append(turned([(1.12, y2), (1.14, y2 + .2), (1.12, y3)], n - 6 if k else 7, MILK, gloss=.55)); o.append(drip(1.12, y3, .36, 30 if k else 9, WHITE, 6, .06, 9 if k else 4))
    for r, yy, m, c, s in ((2.72, .97, 17, PINK, .25), (1.98, y1 + .07, 14, WHITE, .21), (1.28, y2 + .06, 10, (.965, .80, .56), .19)):
        a = np.arange(m) / m * TAU
        if k: o += [cream(s, s * 1.15, c, 5, 3, seed=i).move(cos(b) * r, yy, sin(b) * r) for i, b in enumerate(a)]
        else: o.append(turned([(r - s, yy), (r + s * .6, yy + .03), (r + s * .3, yy + s), (r - s, yy + s)], 9, c))
    if k:
        a = np.arange(24) / 24 * TAU; P = np.stack([cos(a) * 1.815, y1 + .56 + .13 * np.abs(sin(a * 6)) * 0 - .16 * np.abs(sin(a * 4)), sin(a) * 1.815], 1); o += [pipe(np.concatenate([P, P[:1]]), .045, WHITE, m=49)] + [lay(turned([(0, 0), (.11, .01), (.09, .05), (0, .07)], 6, (.86, .10, .16) if i % 2 else LEMON, gloss=.7), (cos(b) * 1.815, y1 + .56, sin(b) * 1.815), (cos(b), 0, sin(b))) for i, b in enumerate(np.arange(8) / 8 * TAU)]
        o += [rods(np.stack([cos(b) * 2.0, b * 0 + y1 + .095, sin(b) * 2.0], 1) * A((1, 1, 1)) + 0, np.broadcast_to(A((0, 1., 0)), (40, 3)), .15, .026, SPR, 5) for b in (q.uniform(0, TAU, 40),)]
    for i, b in enumerate(np.arange(7) / 7 * TAU + .3): o.append(berry(.20, (cos(b) * 2.16, y1 + .06, sin(b) * 2.16), i, n=8) if k and i % 2 else turned([(0, 0), (.20, .16), (.12, .36), (0, .40)], 5, (.84, .09, .12), gloss=.7).move(cos(b) * 2.16, y1 + .06, sin(b) * 2.16) if not k else macaron(.24, .20, (MINT, LEMON, PINK, (.80, .70, .92))[i % 4], WHITE, 11, i, True).turn(68, 0, 0).turn(0, -float(np.degrees(b)) + 90, 0).move(cos(b) * 2.14, y1 + .28, sin(b) * 2.14))
    o += [serve(.42, .56, 3, 12 if k else 6, WHITE, PINK, seed=2).move(0, y3 + .05, 0), (berry(.23, (0, y3 + .50, 0), 3, n=9) if k else blob(.2, (.84, .09, .12), (0, y3 + .7, 0), 0))]
    for i, b in enumerate(np.arange(6) / 6 * TAU + .2): x, zz = cos(b) * .80, sin(b) * .80; o += [cane([(x, y3 + .04, zz), (x, y3 + .74, zz)], .052, ((ROSE, LEAFM, LEMON)[i % 3], WHITE), (1, 1), .16 if k else .4, 2 if k else 1, 5 if k else 3, (0, 0)), flame(x, y3 + .76, zz, 1.0 if k else 1.3)]; hl += [(x, y3 + .92, zz, 1.5, (1.0, .50, .15))] if i % 2 else []
    return dict(mesh=join(*o), meta=meta(two=1, halo=hl))
def fountain(lo=False):
    """a chocolate fountain: it runs from bowl to bowl into a round pool with berries and marshmallows"""
    k = 0 if lo else 1; n = 24 if k else 9; ch = (.40, .21, .115); q = R(5); o = [turned([(2.45, -.1), (2.55, .10), (2.50, .50), (2.36, .60), (2.18, .52), (2.12, .34)], n, rows=[tone(CREAM, .95), CREAM, WHITE, WHITE, CREAM], gloss=.6), turned([(2.16, .38), (1.2, .41), (0, .42)], n, ch, gloss=1).vary(.10, 1.5, 2)]
    B = ((1.36, 1.55), (.88, 2.55), (.46, 3.35)); o += [turned([(.42, .38), (.24, .60), (.20, 1.4), (.30, 1.55), (.18, 1.75), (.17, 2.4), (.24, 2.56), (.13, 2.72), (.12, 3.3)], 10 if k else 5, CREAM, gloss=.6)]
    for i, (r, y) in enumerate(B):
        o += [turned([(.20, y - .22), (r * .75, y - .10), (r, y + .06), (r * .95, y + .12), (r * .80, y + .07), (0, y + .06)], n if i < 1 else (n * 3) // 4, rows=[tone(CREAM, .86), CREAM, WHITE, ch, ch], gloss=.7)]; y0 = .40 if i == 0 else B[i - 1][1] + .08; m = n if i < 1 else (n * 3) // 4; r2 = r * 1.10; cc = (.45, .245, .135); o.append(drip(r, y + .06, .30, 26 if k else 8, cc, i, .07, (9, 7, 5)[i], r0=r * .6, gloss=1))
        for j, b in enumerate((np.arange((9, 7, 5)[i]) + .3 * i) / (9, 7, 5)[i] * TAU): w = (.15, .12, .09)[i] * (1 + .3 * sin(j * 5.1)) * (1 if k else 1.5); d = A((cos(b), 0, sin(b))); o += [tube([d * r * 1.02 + (0, y + .02, 0), d * r * 1.09 + (0, y - .22, 0), d * r2 * 1.02 + (0, (y + y0) / 2, 0), d * r2 * 1.03 + (0, y0, 0)][::1 if k else 3], [w * 1.25, w, w * .8, w * 1.15][::1 if k else 3], cc, 5 if k else 3, caps=False, gloss=1)] + ([dome(w * 2.1, d * r2 * 1.03 + (0, y0 - .02, 0), (0, 1, 0), tone(cc, 1.12), 7, .35, gloss=1)] if k else [])
    o += [serve(.26, .55, 3, 10 if k else 5, ch, None, seed=1, gloss=1).move(0, 3.45, 0), cherry(.13, (0, 3.92, 0), 2, bool(k), 8 if k else 5)]
    if k:
        o += [m for i, b in enumerate(np.arange(8) / 8 * TAU + .25) for m in ([berry(.19, (0, 0, 0), i, n=7).turn(q.uniform(-24, 24), 0, q.uniform(-24, 24)).move(cos(b) * 1.72, .36, sin(b) * 1.72)] if i % 2 else [mallow(.18, .26, (WHITE, PINK)[i // 2 % 2], 8, i, (q.uniform(-30, 30), 0, q.uniform(-30, 30)), (cos(b) * 1.70, .32, sin(b) * 1.70))])]
        a = np.arange(16) / 16 * TAU; o += [dome(.13, (cos(b) * 2.545, .28, sin(b) * 2.545), (cos(b), 0, sin(b)), (ROSE, LEMON, MINT, (.80, .70, .92))[i % 4], 7, .55, gloss=.7) for i, b in enumerate(a)] + [cream(.24, .28, WHITE, 6, 4, seed=i).move(cos(b) * 2.72, -.02, sin(b) * 2.72) for i, b in enumerate(np.arange(11) / 11 * TAU + .1)]
        for s, x in ((1, 2.95), (-1, -2.9)): o += [strand([(x, -.05, -.9), (x - s * .55, 1.55, -.75)], .030, (.88, .72, .46), 4, 2)] + [(mallow(.20, .24, WHITE, 8, i) if i % 2 else berry(.20, (0, 0, 0), i, n=7)).turn(0, 0, s * 19).move(x - s * (.24 + .11 * i), .62 + .31 * i, -.84 + .03 * i) for i in range(3)]
    return dict(mesh=join(*o), meta=meta(two=1))
def teacup(lo=False):
    """a cup of cocoa as big as a house, with cream, a rolled wafer and sweets on its saucer"""
    k = 0 if lo else 1; n = 26 if k else 10; r, h = 1.95, 2.25; o = [turned([(1.1, -.05), (1.0, .06), (1.9, .10), (3.0, .34), (3.02, .42), (2.0, .20), (0, .18)], n, rows=[tone(WHITE, .9), WHITE, tone(WHITE, .96), ROSE, WHITE, tone(WHITE, .97)], gloss=.8)]; y = .20
    pr = [(.95, 0), (1.0, .12), (1.45, .42), (1.80, 1.05), (1.94, 1.55), (1.955, 1.72), (1.965, 1.86), (2.02, h), (1.94, h + .02), (1.86, h - .10), (1.80, h - .42)]; bl = (.55, .80, .84); o.append(turned([(a, b + y) for a, b in pr], n, rows=[tone(WHITE, .9), WHITE, WHITE, WHITE, ROSE, WHITE, bl, ROSE, WHITE, tone(WHITE, .9)], gloss=.8, leaf=.1))
    o.append(turned([(1.83, y + h - .36), (1.0, y + h - .33), (0, y + h - .33)], n, (.50, .29, .17), gloss=.9)); H = tube(line([(1.72, y + 1.72, 0), (2.45, y + 1.95, 0), (2.85, y + 1.45, 0), (2.50, y + .85, 0), (1.66, y + .72, 0)], 13 if k else 6), .17 if k else .19, WHITE, 8 if k else 4, caps=False, gloss=.8); o.append(H.turn(0, 24, 0))
    o += [serve(1.25, 1.30, 4 if k else 3, 16 if k else 7, WHITE, None, seed=3, fat=.62).move(-.10, y + h - .34, .05), cane([(.75, y + h - .6, -.35), (1.45, y + h + 1.65, -.55)], .19, (WAF, BAKE), (1, .26), .30 if k else 1.0, 3 if k else 1, 9 if k else 5, (0, 0), gloss=.1), (cherry(.23, (-.02, y + h + .78, .02), 3, True, 10) if k else blob(.22, CHERRY, (0, y + h + 1.0, 0), 0, gloss=.8))]
    if k:
        q = R(6); sv = serve(1.25, 1.30, 4, 16, WHITE, None, seed=3, fat=.62).move(-.10, y + h - .34, .05); P, N = on(sv, 34, 3, .05); o += [rods(P + N * .02, N, .20, .034, SPR, 4), grains(*on(sv, 40, 5, .1), .045, DARK, 6)]
        for i, a in enumerate(np.arange(8) / 8 * TAU + .2): d = A((cos(a), 0, sin(a))); c = d * 1.70 + (0, y + .95, 0); nn = unit(d + (0, -.28, 0)); o += [lay(turned([(0, 0), (.155, .012), (.135, .05), (0, .065)], 9, (ROSE, LEMON, bl, PINK)[i % 4], gloss=.7), c, nn)]
        o += [macaron(.42, .34, MINT, WHITE, 13, 1, True).move(-2.15, .30, -1.25), macaron(.40, .32, PINK, WHITE, 13, 2, True).turn(62, 30, 0).move(-1.75, .55, -1.80), cube(.42, (.95, .93, .89), 3, (1.75, .30, -1.75)), cube(.38, (.72, .46, .24), 4, (2.15, .30, -1.40)).turn(0, 0, 0), biscuit(.46, .12, 4, 14, 6).turn(-58, -20, 0).move(.55, .62, -2.35)]
        o += [tube(line([(-.9, .34, -2.45), (-2.2, .42, -2.55), (-3.0, .62, -2.35)], 7), [.05, .05, .055, .06, .065, .07, .08], (.93, .80, .48), 6, gloss=.9), blob((.36, .07, .24), (.93, .80, .48), (-.62, .32, -2.40), 1, gloss=.9)]
    return dict(mesh=join(*o).turn(0, 8, 0), meta=meta(two=1))
# ---------- high over the road (the road runs along X here)
def canes(lo=False):
    """two giant candy canes bow to each other over the road"""
    k = 0 if lo else 1; o = []
    for s in (-1, 1):
        x = s * .55; L = [(x, -.2, s * 6.3), (x, 3.0, s * 6.25), (x, 5.6, s * 5.5), (x, 7.35, s * 3.6), (x, 7.55, s * 1.3), (x, 6.3, -s * .10), (x, 5.35, s * .15)]; o.append(cane(L, .40, (RED, WHITE) if s > 0 else ((.40, .74, .60), WHITE), (1.1, 1), .62 if k else 1.6, 2 if k else 1, 11 if k else 5, (0, 1), m=60 if k else 26)); o.append(turned([(1.0, -.12), (.95, .12), (.62, .34), (.38, .42)], 12 if k else 6, WHITE, wob=.05 if k else 0, seed=s + 2, gloss=.3, leaf=.15).move(x, 0, s * 6.3))
        if k: o += [bow(.85, ROSE if s < 0 else LEAFM, (x + .30, 3.9, s * 6.12), (1, 0, 0), .9), bow(.85, ROSE if s < 0 else LEAFM, (x - .30, 3.9, s * 6.12), (-1, 0, 0), .9), *[gum(.30, .44, (ROSE, LEMON, MINT, (.98, .66, .38))[(i + s) % 4], 9, i, 16).move(x + dx, 0, s * (6.3 + dz)) for i, (dx, dz) in enumerate(((-1.05, -.25), (.95, -.35), (.45, .95)))]]
    return dict(mesh=join(*o), meta=meta(two=1))
def dough(lo=False):
    """a doughnut so large that everybody runs through its hole"""
    k = 0 if lo else 1; m = doughnut(6.95, 1.12, (.95, .60, .67), 4, 44 if k else 18, 130 if k else 0, SPR2 + [RED], .62, .085, (4, 6) if k else (2, 3)); m = m.turn(0, 0, -90).move(-1.0, 2.0, 0); m.v[:, 1] = np.maximum(m.v[:, 1], -.35)
    return dict(mesh=m, meta=meta(two=1))
def lights(lo=False):
    """strings of coloured lamps from pole to pole over the road"""
    k = 0 if lo else 1; o, hl = [], []; C = [(1.0, .34, .36), (1.0, .80, .34), (.50, .92, .68), (1.0, .60, .76), (.98, .94, .86)]
    for x in (-5.6, 5.6):
        for s in (-1, 1): o += [cane([(x, -.1, s * 5.9), (x, 5.7, s * 5.9)], .13, (ROSE, WHITE), (1, 1), .34 if k else 1.4, 2 if k else 1, 7 if k else 4, (0, 0)), blob(.24, GOLD, (x, 5.85, s * 5.9), 1 if k else 0, gloss=.8), turned([(.42, -.05), (.36, .16), (.16, .26)], 8 if k else 5, WHITE, gloss=.3).move(x, 0, s * 5.9)]
    J = [((-5.6, 5.6, -5.9), (-5.6, 5.6, 5.9), .95), ((5.6, 5.6, -5.9), (5.6, 5.6, 5.9), .95), ((-5.6, 5.6, -5.9), (5.6, 5.6, 5.9), 1.1), ((-5.6, 5.6, 5.9), (5.6, 5.6, -5.9), 1.1)]
    for j, (a, b, d) in enumerate(J):
        a, b = A(a, float), A(b, float); f = lambda t: a + (b - a) * t + A((0, -d * 4 * t * (1 - t), 0)); t = np.linspace(0, 1, 11 if k else 5); o.append(tube(A([f(u) for u in t]), .024, LIQ, 3, caps=False)); m = (11 if j < 2 else 13)
        for i in range(m): u = (i + 1) / (m + 1); p = f(u); o.append(blob((.12, .16, .12), C[(i + j) % 5], p - A((0, .17, 0)), 0, glow=.88, gloss=.5)); hl += [(*(p - A((0, .17, 0))), 1.3, tuple(A(C[(i + j) % 5]) * A((.75, .55, .45))))] if (i + j) % 3 == 0 else []
    return dict(mesh=join(*o), meta=meta(two=1, halo=hl))
# ---------- in the air
def cloud(lo=False):
    """a cloud of candyfloss"""
    return dict(mesh=floss([(0, 0, 0, .95), (1.05, -.12, .1, .74), (-1.05, -.10, -.05, .78), (.42, .42, .15, .70), (-.45, .36, .1, .66), (1.75, -.25, 0, .46), (-1.80, -.22, .05, .50)], 260 if not lo else 70, (.985, .86, .88), (.90, .64, .72), 4, .17 if not lo else .34, .30, 1.25, 26 if not lo else 0, .42, .45), meta=meta(two=1, ground=False, noshade=1))
def scoop():
    """an airship of ice cream; its basket is a wafer cone"""
    b = blob((1.30, 1.18, 1.30), (.97, .70, .74), (0, 2.3, 0), 2, .10, 1.8, 3, gloss=.2, leaf=.3).vary(.06, 2, 1); d = drip(.92, 3.10, .75, 30, (.42, .22, .13), 3, .08, 8, up=.40); o = [b, turned([(1.02, 1.42), (1.30, 1.60), (1.26, 1.86), (1.0, 1.95)], 18, (.98, .78, .80), wob=.05, seed=2, gloss=.2), d, cherry(.24, (0, 3.52, 0), 2, True, 9), rods(*on(d, 20, 3, .1), .24, .04, SPR2, 3)]
    o += [turned([(0, -.95), (.30, -.42), (.60, .12), (.63, .20), (.52, .20)], 12, rows=[WAF, tone(WAF, .92), tone(WAF, 1.05), tone(WAF, .6)], mat='straw'), *[strand([(cos(a) * .58, .16, sin(a) * .58), (cos(a) * .96, 1.55, sin(a) * .96)], .020, (.62, .33, .12), 3, 2) for a in np.arange(5) / 5 * TAU], *[strand([(cos(a) * .61, .14, sin(a) * .61), (cos(a + 1.5) * .32, -.42, sin(a + 1.5) * .32)], .018, BAKE, 3, 3) for a in np.arange(7) / 7 * TAU]]
    return dict(mesh=join(*o), meta=meta(two=1, ground=False, noshade=1))
def balloons():
    """a bunch of balloons that pull a wrapped sweet up"""
    o = []; C = [(.95, .42, .48), (.98, .82, .40), (.56, .84, .72), (.98, .70, .78), (.70, .76, .95)]
    for i, (x, y, z, r) in enumerate(((0, 2.25, 0, .46), (.62, 1.85, .1, .42), (-.62, 1.90, -.05, .43), (.28, 1.60, -.45, .40), (-.25, 1.55, .45, .40))): o += [turned([(0, 0), (.05, -.04), (.0, .03), (r * .45, r * .35), (r * .92, r * 1.0), (r * .98, r * 1.40), (r * .62, r * 2.05), (0, r * 2.25)], 10, C[i], gloss=1, leaf=.6).move(x, y - r, z), strand([(x, y - r, z), (x * .35, y * .5, z * .35), (0, .30, 0)], .010, WHITE, 3, 4)]
    o += [turned([(0, -.26), (.13, -.18), (.20, 0), (.13, .18), (0, .26)], 9, rows=[ROSE, WHITE, WHITE, ROSE], gloss=.8).turn(0, 0, 90).move(0, .16, 0)] + [Mesh([(s * .24, .16, 0), (s * .46, .34, .10), (s * .50, .16, -.10), (s * .46, -.02, .10)], [(0, 1, 2), (0, 2, 3)], (.96, .72, .76), gloss=.7) for s in (-1, 1)]; return dict(mesh=join(*o), meta=meta(two=1, ground=False, noshade=1))
def glowball():
    """a round lamp that floats over the valley (night)"""
    m = blob((.34, .36, .34), (1.0, .72, .42), (0, .36, 0), 1, glow=.95); m.c = mix(np.broadcast_to(V(1.0, .46, .56), m.v.shape), V(1.0, .88, .52), smooth(.62, .15, m.v[:, 1])).astype(F); return dict(mesh=join(m, turned([(.10, .69), (.12, .73), (0, .76)], 6, GOLD)), meta=dict(two=1, ground=False, noshade=1, halo=[(0., .36, 0., 2.1, (1.0, .42, .30))]))
# ---------- bits that fly off
def bit_choc(): return dict(mesh=box(.11, .045, .085, MILK, .012, gloss=.7), meta=dict(ground=False, aofar=.4, nolod=1))
def bit_crumb(): return dict(mesh=join(blob((.055, .035, .045), BISC, (0, 0, 0), 0, .10, 9, 2), blob((.03, .022, .03), BAKE, (.05, .01, .02), 0)), meta=dict(ground=False, aofar=.4, nolod=1))
def bit_candy(): return dict(mesh=turned([(0, -.028), (.05, -.022), (.062, 0), (.05, .022), (0, .028)], 7, rows=[ROSE, WHITE, WHITE, ROSE], gloss=1), meta=dict(ground=False, aofar=.4, nolod=1))
def bit_mallow(): return dict(mesh=turned([(0, -.04), (.045, -.036), (.05, 0), (.045, .036), (0, .04)], 7, (.96, .88, .88), leaf=.4), meta=dict(ground=False, aofar=.4, nolod=1))
PROPS = dict(rock0=rock0, rock1=rock1, rock2=rock2, rock3=rock3, block0=block0, block1=block1, block2=block2, block3=block3, wall0=wall0, wall1=wall1, wall2=wall2, wall3=wall3, rail=rail, log0=log0, log1=log1, bush0=bush0, bush1=bush1, bush2=bush2, pot0=pot0, pot1=pot1, pot2=pot2, pot3=pot3, roller=roller, roller2=roller2, swing=swing, swing1=swing1, frame=frame, ramp=ramp, deck_a=deck_a, deck_m=deck_m, deck_b=deck_b, raft=raft, mlamb=mlamb, mkid=mkid, arch=far(arch),
    flossA=far(flossA), flossB=far(flossB), lollyA=far(lollyA), lollyB=far(lollyB), lollyC=far(lollyC), lollyD=far(lollyD), firA=far(firA), firB=far(firB), cane=far(cane_), cane2=far(cane2), gums=gums, gums2=gums2, jelly=jelly, jelly2=jelly2, sign=sign, lamp=far(lamp), roses=roses, kisses=kisses, beans=beans, mints=mints, minis=minis, cubes=cubes, piping=far(piping), piping2=far(piping2),
    house=far(house), cake=far(cake), fountain=far(fountain), teacup=far(teacup), canes=far(canes), dough=far(dough), lights=far(lights), cloud=far(cloud), scoop=scoop, balloons=balloons, glowball=glowball, bit_choc=bit_choc, bit_crumb=bit_crumb, bit_candy=bit_candy, bit_mallow=bit_mallow)
PROPS = {k: packed(f) for k, f in PROPS.items()}
