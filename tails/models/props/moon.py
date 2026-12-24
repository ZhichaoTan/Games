"""Moon base: a cosy little station built by gentle people for small animals. White enamel domes with yellow windows, brass, orange cloth, greenhouses full of plants, glowing crystals and mushrooms, a rocket, an observatory."""
from propkit import *
R = np.random.default_rng; sin, cos, pi, A = np.sin, np.cos, np.pi, np.array
WHITE = (.94, .925, .885); SHELL = (.80, .79, .775); STEEL = (.56, .58, .635); DARK = (.20, .205, .25); ORANGE = (.95, .43, .08); RUST = (.72, .26, .06); TEAL = (.12, .47, .50); CREAM = (.97, .89, .72); BRASS = (.86, .58, .24); LIT = (1.0, .78, .36); GOLD = (1.0, .70, .22)
DUST = (.66, .66, .71); ROCK = (.27, .265, .325); ROCK2 = (.36, .355, .42); LEAF = ((.16, .34, .10), (.50, .70, .24)); SOIL = (.23, .165, .125); CLOTH = [ORANGE, CREAM, TEAL]
CYAN = ((.03, .30, .46), (.56, .97, 1.0)); VIOLET = ((.25, .11, .56), (.88, .70, 1.0)); LUNA = ((.16, .27, .58), (.72, .88, 1.0))
# ---------- helpers
def unit(a): a = np.asarray(a, float); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def tone(c, k): return tuple(np.clip(A(c, float) * k, 0, .96))
def line(pts, n=12):
    """a smooth line of n points through pts"""
    p = A(pts, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 1, n); i = np.minimum(t.astype(int), len(p) - 2); u = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (-a + 3 * b - 3 * c + d) * u ** 3)
def lay(m, at, n, spin=0):
    """lays a shape (made on y = 0) onto a surface that looks along n"""
    m.solid(); m.turn(0, spin, 0); f = S.frame(n); M = np.stack([f[:, 0], f[:, 2], -f[:, 1]], 1); m.v = (m.v @ M.T + V(*at)).astype(F); m.nn = (m.nn @ M.T).astype(F); return m
def facing(m, d):
    """turns the front of every triangle towards d"""
    a, b, c = (m.v[m.f[:, i]] for i in range(3)); k = np.cross(b - a, c - a) @ V(*d) < 0; m.f[k] = m.f[k][:, ::-1]; return m
def beam(a, b, w, h=None, c=STEEL, bevel=.0, mat='plain', **k):
    """a straight bar from a to b, w wide, h thick"""
    a, b = V(*a), V(*b); d = b - a; T = S.frame(d); m = box(w, float(ln(d)), h or w, c, bevel, mat, grain='y', **k); m.v = (m.v @ np.stack([T[:, 0], T[:, 2], np.cross(T[:, 0], T[:, 2])], 1).T + a).astype(F); return m
def rod(a, b, r, c=STEEL, n=5, caps=False, **k): return tube([a, b], r, c, n, caps=caps, **k)
def fields(P, C, mat='plain', sharp=38, uv=1.0, **k):
    """a skin over rows x columns of points; each field has its own colour C[row, column]. Its front looks along (down the rows) x (across the columns)"""
    P = A(P, float); m, n = P.shape[:2]; C = np.broadcast_to(A(C, float), (m - 1, n - 1, 3)); L = lambda q: np.concatenate([[0], np.cumsum(q)]); U, W = L(np.linalg.norm(P[1:] - P[:-1], axis=2).mean(1)), L(np.linalg.norm(P[:, 1:] - P[:, :-1], axis=2).mean(0)); T = np.stack(np.meshgrid(W, U), 2) * uv
    q = lambda x: np.stack([x[:-1, :-1], x[1:, :-1], x[1:, 1:], x[:-1, 1:]], 2).reshape(-1, x.shape[2]); p = q(P); i = np.arange(len(p) // 4)[:, None] * 4; f = np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]); f = f[np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-8]
    return Mesh(p, f, np.repeat(C.reshape(-1, 3), 4, 0), mat, q(T), sharp=sharp, **k)
def shell(prof, n=20, ribs=0, rw=.014, vary=.035, seed=0, arc=None, each=None, **k):
    """turned on a wheel, from bottom to top: prof = (radius, height, colour of the band above). ribs = number of fine upright seams, rw = half their width; each(row, panel) = other colour for one panel"""
    q = R(seed); r, y = A([p[0] for p in prof], float), A([p[1] for p in prof], float); col = []; c = WHITE
    for p in prof: c = p[2] if len(p) > 2 else c; col.append(c)
    a0, a1 = arc or (0, 2 * pi)
    if ribs:
        st = (a1 - a0) / ribs; s = max(1, int(round(n / ribs))); w = rw / r.max(); a, own = [], []
        for j in range(ribs): c = a0 + j * st; a += [c - w, c + w] + [c + w + (st - 2 * w) * i / s for i in range(1, s)]; own += [-1] + [j] * s
        a.append(a1 - w)
    else: a = list(np.linspace(a0, a1, n + 1)); own = [0] * n
    a = A(a); P = np.stack([cos(a) * r[:, None], np.repeat(y[:, None], len(a), 1), sin(a) * r[:, None]], 2)
    if not arc: P[:, -1] = P[:, 0]
    C = np.zeros((len(r) - 1, len(own), 3)); t = q.uniform(1 - vary, 1 + vary, (len(r), max(own) + 1))
    for i in range(len(r) - 1):
        for j, o in enumerate(own): C[i, j] = A(col[i]) * .52 if o < 0 else A((each and each(i, o)) or col[i]) * (t[i, o] if ribs else 1)
    return fields(P, np.clip(C, 0, .97), **k)
def bay(path, xs, C, **k): p = A(path, float); x = A(xs, float); return fields(np.stack([np.repeat(x[None], len(p), 0), np.repeat(p[:, 1:2], len(x), 1), np.repeat(p[:, :1], len(x), 1)], 2), C, **k)      # a body along X: path = (z, y) from its front foot over the top to its back foot
def capx(path, x, c, **k): p = A(path, float); n = len(p); v = np.concatenate([p, [p.mean(0)]]); return facing(Mesh(np.stack([np.full(n + 1, x), v[:, 1], v[:, 0]], 1), [(i, (i + 1) % n, n) for i in range(n)], c, 'plain', v, **k), (x, 0, 0))
def torus(r0, r, c, n=18, m=6, at=(0, 0, 0), squash=1.0, **k):
    a, b = np.linspace(0, 2 * pi, n + 1), np.linspace(0, 2 * pi, m + 1)[:, None]; w = r0 + r * cos(b); P = np.stack([cos(a) * w, np.repeat(r * squash * sin(b), n + 1, 1), sin(a) * w], 2); P[:, -1] = P[:, 0]; P[-1] = P[0]; return fields(P + A(at), c, sharp=80, **k)
def plain(m): m.set(mat='plain'); m.uv = np.zeros((len(m.v), 2), F) + V(1.147, 1.701); return m                                            # polished: no surface picture
def metal(m, c=BRASS, d=.42, gloss=.9):
    """polished metal: the light and dark of the surroundings painted on, following the way the surface looks"""
    def f(v, n): e = n[:, 1] * .80 - n[:, 2] * .34 - n[:, 0] * .20 + .10 * sin(v[:, 0] * 5 + v[:, 1] * 9); t = d + (1.0 - d) * smooth(-.65, .65, e) - .34 * np.exp(-((e - .12) / .12) ** 2); return A(c) * t[:, None] + A((1.0, .93, .76)) * (.42 * np.exp(-((e - .66) / .15) ** 2))[:, None] * (.35 + .65 * A(c))
    m = plain(m).paint(f); m.gloss = np.zeros(len(m.v), F) + gloss; return m
def dusty(m, h=.28, k=.62, up=.30, seed=0, c=DUST):
    """moon dust: thick at the foot, thin on what looks up"""
    m.solid(); n = fbm(m.v * 3.3, 3, seed); t = k * smooth(h * (.35 + 1.3 * n), 0, m.v[:, 1]); t = np.maximum(t, up * smooth(.6, .97, m.nn[:, 1]) * smooth(.36, .62, n)) * (m.glow < .1); m.c = mix(m.c, V(*c), t.astype(F)).astype(F); return m
def rivets(P, N, r=.02, c=(.70, .70, .73)):
    """small round heads"""
    P = A(P, float).reshape(-1, 3); N = unit(np.zeros_like(P) + A(N, float)); X = unit(np.cross(N, A((.31, .77, .55)))); Y = np.cross(N, X); v = np.stack([P + X * r, P + Y * r, P - X * r, P - Y * r, P + N * r * .7], 1).reshape(-1, 3); nn = unit(np.stack([N * .45 + X, N * .45 + Y, N * .45 - X, N * .45 - Y, N], 1)).reshape(-1, 3); i = np.arange(len(P))[:, None] * 5; return Mesh(v, np.concatenate([i + A(t) for t in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4))]), c, nn=nn, gloss=.4)
def around(r, y, n, a0=0): a = np.arange(n) / n * 2 * pi + a0; return np.stack([cos(a) * r, a * 0 + y, sin(a) * r], 1), np.stack([cos(a), a * 0, sin(a)], 1)
def dome(r, at, n=(0, 1, 0), c=WHITE, k=8, up=.6, **o): return lay(shell([(r, 0, c), (r * .74, r * up * .68), (0, r * up)], k, sharp=75, **o), at, unit(A(n, float)))
def bulb(r, at, n=(0, 1, 0), c=LIT, base=BRASS, k=8, up=1.0): return join(metal(lay(shell([(r * 1.35, 0), (r * 1.30, r * .35), (r * .9, r * .42)], k), at, n), base), lay(plain(shell([(r * .95, r * .36, c), (r * .80, r * (.36 + up * .62)), (0, r * (.36 + up))], k, sharp=80, glow=.95)), at, n))       # a small lamp on its socket
def warm(x, y, z, s=1.4, k=1.0, c=(1.0, .56, .18)): return (float(x), float(y), float(z), s, tuple(float(k * q) for q in c))
def cool(x, y, z, s=1.6, k=.55, c=(.20, .80, 1.0)): return warm(x, y, z, s, k, c)
def porthole(r, at, n=(0, 0, -1), k=14, frame=BRASS, c=LIT, bars=True, spin=0):
    """a round window with a thick frame and warm light behind it"""
    o = [metal(shell([(r * 1.24, -r * .05), (r * 1.26, r * .16), (r * 1.08, r * .27), (r * .93, r * .18), (r * .92, r * .03)], k, sharp=50), frame), plain(shell([(r * .95, r * .05, tone(c, .86)), (r * .52, r * .05, c), (0, r * .05)], k, glow=.94).paint(lambda v, q: mix(np.broadcast_to(V(*c), v.shape), V(*A(c) * (.98, .74, .52)), smooth(.30, 1.0, np.hypot(v[:, 0], v[:, 2] + r * .25) / r))))]
    if bars: o += [metal(box(r * .10, r * .06, r * 1.86, at=(0, r * .07, 0), bevel=0), frame), metal(box(r * 1.86, r * .06, r * .10, at=(0, r * .07, 0), bevel=0), frame)]
    return lay(join(*o), at, unit(A(n, float)), spin)
def crystal(at, d, L, r, pal=CYAN, seed=0, n=6, glow=.34):
    """one crystal: six sides, a slanting point; light from inside"""
    q = R(seed); a = (np.arange(n + 1) + q.uniform()) / n * 2 * pi; j = q.uniform(.84, 1.12, n); j = np.append(j, j[0]); b = q.uniform(0, 6.28); w = lambda k, h: np.stack([cos(a) * r * k * j, sin(a) * r * k * j, h], 1); p0, p1, p2 = w(.74, a * 0 - .05 * L), w(1.0, a * 0 + L * .20), w(.90, L * (.70 + .10 * cos(a - b))); tip = A((cos(b) * r * -.30, sin(b) * r * -.30, L)); T = S.frame(unit(A(d, float))); c0, c1 = V(*pal[0]), V(*pal[1]); v, f, c, g = [], [], [], []
    for i in range(n): k = len(v); v += [p0[i], p0[i + 1], p1[i], p1[i + 1], p2[i], p2[i + 1], tip]; f += [(k, k + 1, k + 3), (k, k + 3, k + 2), (k + 2, k + 3, k + 5), (k + 2, k + 5, k + 4), (k + 4, k + 5, k + 6)]; t = q.uniform(.74, 1.16); c += [np.clip(mix(c0, c1, x) * t, 0, .97) for x in (0, 0, .22, .22, .66, .66, 1)]; g += [glow * x for x in (.3, .3, .55, .55, 1.0, 1.0, 1.35)]
    m = Mesh(A(v) @ T.T.astype(float) + A(at), f, A(c), glow=0, gloss=.95, leaf=.55, sharp=6); m.glow = A(g).astype(F); return plain(m)
def cluster(L, seed=0, **k): return join(*[crystal((x, y, z), (tx, 1, tz), h, r, p, seed + i * 3, **k) for i, (x, y, z, tx, tz, h, r, p) in enumerate(L)])
def moonrock(r, seed=0, tris=420, pits=5, c=ROCK, amp=.10, facets=9, cut=(.70, .93), at=(0, 0, 0), sink=.25, allround=False, pale=.55, front=.75, h=None, uv=1.5, soft=.06):
    """a moon rock: broken faces, small craters with bright rims, pale dust on top"""
    q = R(seed); r = V(*r); m = float(r.min()); D = unit(q.normal(size=(facets, 3))).astype(F); H = q.uniform(*cut, facets); C = []; ce = V(0, r[1] * (1.3 if allround else 1 - sink), 0)
    for i in range(pits): d = unit(q.normal(size=3) + (0 if allround else A((0, .5, -front)))); C.append(((d * r * .92).astype(F), m * q.uniform(.24, .40) * (1.35 if i < 2 else .85)))
    def f(p):
        p = p - ce; u = p / r; k0 = ln(u); d = k0 * (k0 - 1) / np.maximum(ln(p / (r * r)), 1e-6)
        for a, b in zip(D, H): d = S.smax(d, (u @ a - b) * m, soft * m)
        d = d + (fbm(p * (1.9 / m) + seed * 3.7, 3, seed) - .5) * 2 * amp * m
        for o, w in C: x = ln(p - o) / w; d = d + w * (.52 * (1 - smooth(.1, 1.0, x)) - .15 * np.exp(-((x - 1.04) / .24) ** 2))
        return d * .8
    f.box = (ce - r * 1.2, ce + r * 1.2); M = S.Model('m'); M.add(f, 'b', 0)
    def col(v, n):
        g = fbm(v * (2.6 / m), 3, seed + 5); k = mix(np.broadcast_to(V(*c), v.shape) * .74, V(*c) * 1.34, smooth(.30, .70, g)); e = np.zeros(len(v))
        for o, w in C: x = ln(v - ce - o) / w; e = np.maximum(e, np.exp(-((x - 1.02) / .17) ** 2)); k = k * (1 - .22 * (1 - smooth(.3, .95, x)))[:, None]
        k = mix(k, V(*DUST) * 1.02, (.40 * e).astype(F)); return mix(k, V(*DUST) * .96, (pale * smooth(.42, .88, n[:, 1] + (g - .5) * .9)).astype(F))
    o = sdf(M, tris, h or m / 11, c, 'stone', col); o.uv = o.uv * uv; return o.move(0, -float(ce[1]) if allround else 0, 0).move(*at)
def sheet(P, c, mat='cloth', uv=2.3, **k):
    """a cloth through rows x columns of points"""
    P = A(P, float); m, n = P.shape[:2]; i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).reshape(-1); f = np.concatenate([np.stack([i, i + n, i + n + 1], 1), np.stack([i, i + n + 1, i + 1], 1)]); L = lambda q: np.concatenate([[0], np.cumsum(q)]); U, W = L(np.linalg.norm(P[1:] - P[:-1], axis=2).mean(1)), L(np.linalg.norm(P[:, 1:] - P[:, :-1], axis=2).mean(0)); c = np.asarray(c, F); return Mesh(P.reshape(-1, 3), f, c.reshape(-1, 3) if c.ndim > 1 else c, mat, np.stack(np.meshgrid(W, U), 2).reshape(-1, 2) * uv, sharp=k.pop('sharp', 80), **k)
def strap(pts, w, c=ORANGE, **k): p = A(pts, float); return sheet(np.stack([p - (w / 2, 0, 0), p + (w / 2, 0, 0)], 1), c, sharp=30, **k)            # a belt that lies on things: pts from the front foot over the top to the back
def leaflets(B, D, U, L, W, c0, c1, fold=.25, seed=0, mid=.45, bend=.0, leaf=1.0, sway=0, glow=0):
    """many small leaves or petals of four triangles: B = where they start, D = which way they grow, U = which way they look; L long, W half wide"""
    q = R(seed); B, D = A(B, float), unit(A(D, float)); n = len(B); S_ = unit(np.cross(D, A(U, float) + 1e-6)); N = np.cross(S_, D); L = (np.zeros(n) + L)[:, None]; W = (np.zeros(n) + W)[:, None]; m = B + D * L * mid + N * bend * L; v = np.stack([B, m + S_ * W + N * W * fold, m, m - S_ * W + N * W * fold, B + D * L], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 5; f = np.concatenate([i + A(t) for t in ((0, 1, 2), (2, 1, 4), (0, 2, 3), (2, 4, 3))]); c0, c1 = np.zeros((n, 3)) + A(c0), np.zeros((n, 3)) + A(c1); k = q.uniform(.90, 1.10, (n, 1)); c = np.stack([c0, c0 * .4 + c1 * .6, (c0 + c1) / 2 * 1.10, (c0 * .4 + c1 * .6) * .94, c1], 1) * k[:, None]; o = Mesh(v, f, np.clip(c, 0, .97).reshape(-1, 3), leaf=leaf, sharp=60, glow=glow); o.sway = np.tile(A([0, .5, .5, .5, 1]) * sway, n).astype(F); return o
def cut(P2, z0, z1, c, side=None, **k):
    """a flat shape cut out along the outline P2 (x, y), from z0 (front, looks to -Z) to z1"""
    p = A(P2, float); n = len(p); ar = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]); p = p if ar > 0 else p[::-1]; q = lambda z: np.concatenate([p, np.full((n, 1), z)], 1); r = np.concatenate([q(z1), q(z0)]); s = fields(np.stack([np.append(q(z1), q(z1)[:1], 0), np.append(q(z0), q(z0)[:1], 0)]), side or c, sharp=30, **k); return facing(s, (0, 0, 0)) if 0 else s
def even(m, fine=.0014):
    """coarser steps for points, normals and colours: no difference to the eye, but the file packs much better"""
    m.solid(); lo, hi = m.v.min(0), m.v.max(0); half = float((hi - lo).max() / 2) + 1e-6; fine = max(fine * 1.7, half * .0014); g = 2 ** max(0, int(np.floor(np.log2(fine / half * 32767)))) * half / 32767; mid = (lo + hi) / 2; ax = int(np.argmax(hi - lo)); e = (m.v[:, ax] == lo[ax]) | (m.v[:, ax] == hi[ax]); v = mid + np.round((m.v - mid) / g) * g; v[e, ax] = m.v[e, ax]; m.v = v
    lf = m.cell[:, None] > 0; m.nn = np.where(lf, np.round(m.nn * 7.9) * 16 / 127, np.round(m.nn * 15.875) * 8 / 127); m.c = np.where(lf, np.round(np.clip(m.c, 0, 1) * 21.25) * 12 / 255, np.round(np.clip(m.c, 0, 1) * 42.5) * 6 / 255); m.ao = np.round(m.ao * 16) / 16; m.sway = np.round(m.sway * 24) / 24; st = np.where((m.cell == 0) & (m.mat == 0), 16, 32)[:, None]; m.uv = np.where(m.cell[:, None] > 0, m.uv, np.round(m.uv * st) / st); return m
def packed(f):
    def g(): d = f(); d = d if isinstance(d, dict) else dict(mesh=d); return {k: even(join(*x) if isinstance(x, (list, tuple)) else x) if k in ('mesh', 'far') and x is not None else x for k, x in d.items()}
    return g
def far(f): return lambda: dict(f(), far=f(True)['mesh'])
def meta(**k): return dict(two=1, **k)
def bx(w, h, d, c=WHITE, bevel=.03, mat='plain', at=(0, 0, 0), **k):
    """a box with softly rounded edges: the big faces stay flat, the light runs round the edges"""
    m = box(w, h, d, c, bevel, mat, at, **k); N = np.zeros((24, 3), F)
    for i in range(24): N[i, i // 8] = -1 if (i // 4) % 2 == 0 else 1
    m.nn = N; return m
def along(m): return m.turn(0, 0, -90)                                                                    # what stood upright now lies along X
def forward(m): return m.turn(90, 0, 0)                                                                   # ... along Z
def stripes(x0, x1, prof, w, lean, cols, sh=0, **k):
    """a front along X with slanting stripes: prof = [(z, y), ...] from its foot to its top"""
    p = A(prof, float); y = p[:, 1] - p[0, 1]; a = np.arange(int(np.ceil((x1 - x0 + lean * y[-1]) / w)) + 2) * w; X = np.clip(x0 - lean * y[-1] + a[None] + lean * y[:, None] - sh, x0, x1); return fields(np.stack([X, np.repeat(p[:, 1:2], len(a), 1), np.repeat(p[:, :1], len(a), 1)], 2), A([cols[i % len(cols)] for i in range(len(a) - 1)])[None], **k)
def chevrons(w, L, n, y, cols=(ORANGE, CREAM), t=.16, lean=.5):
    """arrows painted on a floor that point to +Z"""
    o = []
    for i in range(n):
        z = -L / 2 + L * (i + .5) / n
        for s in (-1, 1): p = [(0, y, z + lean * w / 2 * .5), (s * w / 2, y, z - lean * w / 2 * .5), (s * w / 2, y, z - lean * w / 2 * .5 - t), (0, y, z + lean * w / 2 * .5 - t)]; o.append(facing(Mesh(p, [(0, 1, 2), (0, 2, 3)], cols[i % len(cols)], nn=[(0, 1, 0)] * 4), (0, 1, 0)))
    return join(*o)
def fluff(P, N, L, w, c0, c1, wild=.35, seed=0, glow=0):
    """down: one thin pointed triangle for each tuft, lit like the ball below it"""
    q = R(seed); n = len(P); P, N = A(P, float), unit(A(N, float)); D = unit(N + q.normal(size=(n, 3)) * wild); B = unit(np.cross(D, q.normal(size=(n, 3)))); l = (np.zeros(n) + L) * q.uniform(.7, 1.3, n); r = P - N * .15 * l[:, None]; v = np.stack([r - B * w / 2, r + B * w / 2, r + D * l[:, None]], 1).reshape(-1, 3); k = q.uniform(.93, 1.05, (n, 1)); return Mesh(v, np.arange(n * 3).reshape(-1, 3), np.clip(np.stack([A(c0) * k, A(c0) * k, A(c1) * k], 1).reshape(-1, 3), 0, .97), nn=np.repeat(N, 3, 0), leaf=1, glow=np.tile(A([0, 0, glow]), n))
def fib(n, a=0): i = np.arange(n) + .5; p = np.arccos(1 - 2 * i / n); t = pi * (1 + 5 ** .5) * i + a; return np.stack([cos(t) * sin(p), cos(p), sin(t) * sin(p)], 1)
# ---------- on the road: hard things
def rock0(): return dict(mesh=join(moonrock((.62, .50, .55), 3, 430, 7), moonrock((.20, .15, .18), 8, 70, 1, ROCK2, at=(.46, 0, -.36)), moonrock((.15, .11, .14), 12, 50, 0, ROCK2, at=(-.50, 0, -.36))), meta=dict())
def rock1():
    L = [(0, .22, .04, .02, .02, .72, .17, CYAN), (-.24, .18, -.06, -.42, -.12, .56, .13, CYAN), (.24, .16, -.04, .46, -.16, .54, .13, CYAN), (.09, .18, -.26, .16, -.55, .46, .11, VIOLET), (-.13, .16, -.28, -.24, -.62, .36, .09, CYAN), (-.05, .18, .24, -.10, .5, .5, .12, VIOLET), (.42, .10, -.20, .75, -.35, .32, .08, VIOLET), (-.42, .08, -.18, -.8, -.4, .30, .08, VIOLET)]
    return dict(mesh=join(moonrock((.60, .27, .52), 21, 190, 3, tone(ROCK, .92), sink=.35), cluster(L, 2)), meta=dict(halo=[cool(0, .5, -.1, 2.0, .35)]))
def rock2():
    """a geode: a dark round stone, cut open; violet crystals inside"""
    d = unit(A((.10, .42, -.90))).astype(F); c0 = V(0, .43, .06); R0 = .53
    def f(p): q = p - c0; r = ln(q); n = (fbm(p * 5, 3, 4) - .5) * .11; return np.maximum(np.maximum(r - R0 + n, q @ d - .13 + (fbm(p * 9, 2, 9) - .5) * .03), .385 + n * .5 - ln(q - d * .10)) * .9
    f.box = (c0 - .6, c0 + .6); M = S.Model('m'); M.add(f, 'b', 0)
    def col(v, n): r = ln(v - c0 - d * .02); g = fbm(v * 6, 3, 2); w = r + (g - .5) * .05; c = mix(np.broadcast_to(V(.30, .13, .55), v.shape), V(.62, .40, .92), smooth(.30, .385, w)); c = mix(c, V(.90, .90, .97), smooth(.385, .40, w)); c = mix(c, V(.45, .66, .80), smooth(.425, .435, w)); c = mix(c, V(.86, .88, .93), smooth(.455, .465, w)); return mix(c, V(*ROCK) * (.75 + .6 * g)[:, None], np.maximum(smooth(.48, .49, w), smooth(.55, .35, n @ d) * smooth(.40, .46, w)))
    m = sdf(M, 420, .035, ROCK, 'stone', col); m.glow = (smooth(.42, .36, ln(m.v - c0 - d * .02)) * .30).astype(F); q = R(5); P = fib(60); P = P[(P @ d) < .12][:26]; o = [crystal(c0 + d * .06 + p * .40, -p + q.normal(size=3) * .28, q.uniform(.15, .27), q.uniform(.045, .075), VIOLET if i % 4 else CYAN, i, 4, .5) for i, p in enumerate(P)]
    return dict(mesh=join(m, *o, moonrock((.17, .12, .15), 5, 60, 0, ROCK2, at=(.47, 0, -.30)), crystal((-.44, -.03, -.36), (-.3, 1, -.3), .26, .06, VIOLET, 3)), meta=dict(halo=[(0., .5, -.3, 1.7, (.42, .22, .80))]))
def rock3():
    a = moonrock((.36, .62, .40), 31, 260, 4, ROCK, facets=12, cut=(.62, .85), sink=.42).turn(0, 20, -14).move(-.20, 0, .06); b = moonrock((.36, .44, .38), 36, 200, 3, ROCK2, facets=12, cut=(.62, .86), sink=.35).turn(0, 0, 16).move(.30, 0, -.04)
    return dict(mesh=join(a, b, moonrock((.21, .15, .20), 40, 80, 1, ROCK, at=(.02, 0, -.40)), cluster([(.10, .02, -.30, .3, -.5, .30, .06, CYAN), (.18, .0, -.36, .7, -.4, .20, .05, CYAN)], 5)), meta=dict())
def crate(w, h, d, c, trim=STEEL, seed=0, light=None):
    """a cargo box: metal edges, a lid, latches; its front looks to -Z"""
    e = .085; f = -d / 2; o = [bx(w, h, d, c, .04), box(w + .010, .035, d + .010, tone(c, .45), 0, at=(0, h * .74, 0)), bx(w * .50, h * .34, .03, tone(c, 1.10), .012, at=(0, h * .20, f - .004))] + [metal(bx(e, h + .016, e, trim, .018, at=(x * (w / 2 - e * .40), -.008, z * (d / 2 - e * .40))), trim, .5, .5) for x in (-1, 1) for z in (-1, 1)] + [metal(bx(.10, .15, .05, BRASS, .015, at=(x * w * .30, h * .66, f - .02))) for x in (-1, 1)]
    return join(*o, *([bulb(.045, (0, h * .37, f - .02), (0, 0, -1), light, STEEL, 6)] if light else []))
def block0():
    A1 = crate(1.06, .74, 1.52, WHITE, seed=1).move(-.45, .09, 0); B1 = crate(.86, .74, 1.50, ORANGE, seed=2, light=(.45, .95, 1.0)).move(.54, .09, .01); C1 = crate(1.02, .60, 1.06, TEAL, seed=3).turn(0, 7, 0).move(-.18, .84, .02)
    o = [dusty(join(A1, B1), .34, .5, .22), C1] + [box(1.96, .09, .20, (.42, .33, .25), 0, 'wood', (0, 0, z)) for z in (-.60, 0, .60)]
    o += [strap([(-.18, .84, -.545), (-.18, 1.455, -.545), (-.18, 1.455, .57)], .11, ORANGE).turn(0, 7, 0, (-.18, 0, .02)), strap([(-.72, .10, -.775), (-.72, .845, -.775), (-.72, .845, -.5)], .11, ORANGE)] + [metal(bx(.17, .13, .03, BRASS, .012, at=(-.12, 1.02, -.565)))]
    pot = shell([(.10, .84, (.82, .42, .24)), (.14, 1.03, (.90, .52, .32)), (.155, 1.03, (.90, .52, .32)), (.155, 1.09), (.12, 1.09, SOIL), (0, 1.09)], 9).move(.66, 0, -.42); a = np.arange(9) * 2.4; return dict(mesh=join(*o, pot, leaflets([(.66, 1.08, -.42)] * 9, np.stack([cos(a) * .75, .9 + (np.arange(9) % 3) * .4, sin(a) * .75], 1), np.stack([-cos(a), a * 0 + .8, -sin(a)], 1), .30, .085, LEAF[0], LEAF[1], seed=2)), meta=meta(halo=[cool(.54, .37, -.80, .8, .4)]))
def tank(r, L, band, body=WHITE, n=14):
    """a pressure tank that lies along X"""
    k = L / 2 - r * .60; e = [(sin(t) * r, -k - cos(t) * r * .60) for t in np.radians([0, 32, 60, 80])]; b = tone(body, .985); p = [(e[0][0], e[0][1], band), (e[1][0], e[1][1], band), (e[2][0], e[2][1], body), (e[3][0], e[3][1], body), (r, -k * .94, body), (r, -k * .52, band), (r, -k * .34, body), (r, k * .34, band), (r, k * .52, body), (r, k * .94, body)] + [(x, -y, band if i > 0 else body) for i, (x, y) in enumerate(e[::-1])]
    o = [along(shell(p, n, gloss=.35))]; a = np.radians(np.arange(0, 360, 45))
    for x in (-k * .94, k * .94): o.append(rivets(np.stack([a * 0 + x, cos(a) * r, sin(a) * r], 1), np.stack([a * 0, cos(a), sin(a)], 1), .024))
    return join(*o)
def valve(at, n=(0, 1, 0), r=.10, c=ORANGE): return join(metal(lay(shell([(r * .55, 0), (r * .5, r * .5), (r * .28, r * .6), (r * .26, r * 1.2), (0, r * 1.25)], 7), at, n)), lay(join(torus(r, r * .20, c, 10, 4, (0, r * 1.15, 0), gloss=.5), box(r * 1.9, r * .16, r * .22, c, 0, at=(0, r * 1.05, 0)), box(r * .22, r * .16, r * 1.9, c, 0, at=(0, r * 1.05, 0))), at, n, 20))
def block1():
    o = [tank(.39, 1.96, TEAL).move(0, .47, -.41), tank(.39, 1.96, ORANGE).move(0, .47, .41), tank(.39, 1.96, TEAL, ORANGE).move(0, 1.115, 0)]; o[0] = dusty(o[0], .30, .5, 0)
    for x in (-.62, .62): o += [metal(bx(.13, .13, 1.66, STEEL, .02, at=(x, -.01, 0)), STEEL, .45, .5)] + [metal(bx(.13, .95, .08, STEEL, .02, at=(x, 0, z * .81)), STEEL, .45, .5) for z in (-1, 1)] + [strap([(x, .90, -.80)] + [(x, 1.115 + cos(a) * .402, sin(a) * .402) for a in np.radians((-104, -76, -48, -18, 18, 48, 76, 104))] + [(x, .90, .80)], .09, CREAM, uv=4)]
    return dict(mesh=join(*o, valve((0, .60, -.77), (0, .25, -1), .13, CREAM), valve((-.30, 1.24, -.37), (0, .3, -1), .10, CREAM), bulb(.05, (.32, .62, -.77), (0, .3, -1), (.45, .95, 1.0), STEEL, 6), bulb(.05, (-.32, .62, -.77), (0, .3, -1), LIT, STEEL, 6)), meta=meta())
def dial(r, at, n=(0, 0, -1), a=.6): return join(metal(lay(shell([(r * 1.15, 0), (r * 1.12, r * .22), (r * .95, r * .24), (r * .92, r * .08)], 10), at, n)), lay(join(shell([(r * .95, r * .09, (.97, .93, .84)), (0, r * .09)], 10), box(r * .10, r * .03, r * 1.0, (.75, .16, .08), 0, at=(0, r * .11, r * .30)).turn(0, np.degrees(a), 0)), at, n))
def block2():
    """a kind machine that washes the dust off things: a big round window with a swirl of light, pipes, dials, a little chimney"""
    o = [dusty(bx(1.84, 1.02, 1.40, WHITE, .11, at=(0, .12, 0)), .42, .6, .12), bx(1.72, .16, 1.30, DARK, .03, at=(0, -.02, 0)), box(1.852, .10, 1.412, ORANGE, 0, at=(0, .30, 0))]; c = (-.44, .68, -.70); r = .36
    o += [porthole(r, c, k=16, c=(.36, .86, .96), bars=False)] + [lay(sheet(np.stack([np.stack([cos(t * 2.6 + a) * r * .86 * (1 - t * .75 + w), t * 0 + .035, sin(t * 2.6 + a) * r * .86 * (1 - t * .75 + w)], 1) for w in (-.10, .10)], 1), (.88, 1.0, 1.0), 'plain', glow=.95), c, (0, 0, -1)) for a in (0, 2.1, 4.2) for t in [np.linspace(0, 1, 5)]]
    o += [metal(bx(.80, .56, .04, BRASS, .015, at=(.47, .42, -.70))), bx(.72, .48, .04, (.30, .36, .42), .012, at=(.47, .46, -.715)), dial(.125, (.27, .76, -.735)), dial(.125, (.62, .76, -.735), a=-.7)] + [bulb(.050, (.22 + i * .165, .545, -.735), (0, 0, -1), col, STEEL, 6) for i, col in enumerate((LIT, (.45, .95, 1.0), (1.0, .50, .20), LIT))]
    o += [metal(shell([(.30, 1.12), (.30, 1.17), (.25, 1.20), (.25, 1.30), (.19, 1.40), (.09, 1.46), (0, 1.47)], 12).move(-.44, 0, .02)), metal(tube(line([(-.10, 1.10, .1), (-.10, 1.34, .1), (.02, 1.42, .1), (.34, 1.42, .1), (.46, 1.34, .1), (.46, 1.10, .1)], 9), .062, BRASS, 7, caps=False)), shell([(.10, 1.12, STEEL), (.10, 1.36, ORANGE), (.105, 1.36), (.105, 1.42, DARK), (.07, 1.42), (.07, 1.38), (0, 1.38)], 8).move(.72, 0, .30)] + [metal(torus(.085, .03, BRASS, 8, 4).turn(0, 0, 90).move(x, 1.42, .1)) for x in (.12, .26)]
    o += [tube(line([(.92, .80, -.2), (1.0, .72, -.3), (1.0, .30, -.36), (.96, .06, -.50), (.80, .02, -.74)], 8), .05, ORANGE, 6, mat='cloth')]; x = np.linspace(-.80, .80, 7); o += [rivets(np.stack([x, x * 0 + 1.05, x * 0 - .70], 1), (0, 0, -1), .020)]; return dict(mesh=join(*o), meta=meta(halo=[cool(-.44, .68, -.82, 2.0, .5), warm(.47, .55, -.85, .9, .5)]))
def block3(lo=False):
    """a small hothouse on the road: lettuce, tomatoes and flowers under white hoops"""
    q = R(6); tub = [dusty(bx(1.96, .50, 1.62, WHITE, .07, at=(0, -.02, 0)), .34, .6, 0), box(1.972, .09, 1.632, ORANGE, 0, at=(0, .30, 0)), box(1.80, .02, 1.46, SOIL, 0, 'stone', (0, .47, 0))]; t = np.linspace(0, pi, 5 if lo else 9); arc = lambda x, k=1.0: np.stack([t * 0 + x, .46 + sin(t) * .99 * k, -cos(t) * .74 * k], 1); o = list(tub)
    o += [tube(arc(x), .030 if abs(x) > .8 else .022, (.90, .89, .86), 3 if lo else 5, caps=False) for x in ((-.90, 0, .90) if lo else (-.90, -.45, 0, .45, .90))] + [rod((-.90, 1.45, 0), (.90, 1.45, 0), .030, (.90, .89, .86), 4), rod((-.90, 1.02, -.60), (.90, 1.02, -.60), .020, (.90, .89, .86), 3)]
    if not lo:                                                                                              # light on the glass
        for x, a, b, w in ((-.80, .08, .36, .05), (-.70, .08, .38, .015), (-.34, .22, .50, .05), (.12, .06, .30, .05), (.22, .06, .34, .015), (.58, .16, .46, .05)): u = np.linspace(a, b, 4); o.append(sheet(np.stack([np.stack([x + (u - a) * .62 + e, .46 + sin(u * pi) * 1.0, -cos(u * pi) * .75], 1) for e in (-w, w)], 1), (.62, .76, .88), 'plain', glow=.22, gloss=.8))
    n = 14 if lo else 40; P = np.stack([q.uniform(-.80, .80, n), q.uniform(.55, .82, n), q.uniform(-.60, .55, n)], 1); C = mix(np.broadcast_to(V(.20, .42, .10), (n, 3)), V(.60, .82, .28), q.uniform(0, 1, n)); o.append(cards(P, q.normal(size=(n, 3)) * .5 + (0, .7, -.7), (.62 if lo else .44) * q.uniform(.8, 1.2, n), C, 'broad', 3, puff=(0, .1, .3), up=.5, sway=.02))
    B = [(-.62, .66, -.58), (-.40, .78, -.50), (.05, .64, -.62), (.32, .82, -.46), (.60, .66, -.58), (.74, .80, -.34), (-.15, .84, -.40)]; o += [blob(.075, (.93, .20, .08), b, 0 if lo else 1, gloss=.6) for b in (B[::2] if lo else B)]
    o += [rod((0, 1.44, 0), (0, 1.27, 0), .012, DARK, 3), join(metal(shell([(.17, 1.17), (.06, 1.29), (0, 1.30)], 8)), blob((.095, .085, .095), LIT, (0, 1.16, 0), 0 if lo else 1, glow=.95))]; return dict(mesh=join(*o), meta=meta(leafy=1, halo=[warm(0, 1.14, 0, 1.8, .8)]))
def paw(r, at, n, c=CREAM, spin=0, k=8, **o):
    """the sign of the base: the print of a paw, painted flat"""
    a = np.arange(k) / k * 2 * pi; m = []
    for x, y, u, w in ((0, -.22, .46, .36), (-.52, .16, .16, .22), (-.19, .48, .17, .24), (.19, .48, .17, .24), (.52, .16, .16, .22)): m.append(Mesh(np.stack([(x + cos(a) * u) * r, a * 0, -(y + sin(a) * w) * r], 1), [(0, i, i + 1) for i in range(1, k - 1)], c, nn=[(0, 1, 0)] * k, **o))
    return lay(join(*m), at, unit(A(n, float)), spin)
def wall0():
    """a barrier with slanting orange stripes and two lamps"""
    f = [(-.275, .12), (-.20, .30), (-.155, .60), (-.130, .90)]; o = [dusty(stripes(-1.9, 1.9, f, .475, .60, [ORANGE, WHITE]), .30, .5, 0), bay([(-.275, -.05), (-.275, .12)], [-1.9, -1.35, -.75, .75, 1.35, 1.9], A([DARK, (.09, .09, .11), DARK, (.09, .09, .11), DARK])[None]), bay([(-.130, .90), (-.095, .965), (.095, .965), (.130, .90)], [-1.9, 1.9], WHITE), bay([(.130, .90), (.20, .30), (.275, .12), (.275, -.05)], [-1.9, 1.9], SHELL)]
    path = f + [(-.095, .965), (.095, .965), (.130, .90), (.20, .30), (.275, .12), (.275, -.05), (-.275, -.05)]; o += [capx(path, x, SHELL) for x in (-1.9, 1.9)] + [metal(rod((-1.86, 1.045, .02), (1.86, 1.045, .02), .032, BRASS, 6, True))] + [metal(box(.05, .09, .05, BRASS, 0, at=(x, .96, .02))) for x in (-1.75, -.6, .6, 1.75)]; x = np.linspace(-1.8, 1.8, 10); o.append(rivets(np.stack([x, x * 0 + .865, x * 0 - .134], 1), (0, .1, -1), .019))
    return dict(mesh=join(*o, *[bulb(.095, (x, .955, -.03), (0, 1, 0), LIT, STEEL, 8) for x in (-1.18, 1.18)]), meta=dict(halo=[warm(x, 1.05, -.05, 1.0, .75) for x in (-1.18, 1.18)]))
def wall1():
    """a low corridor between two houses, with round yellow windows"""
    p = [(-.265, -.05), (-.265, .13), (-.265, .22), (-.265, .66), (-.232, .82), (-.15, .945), (0, .995), (.15, .945), (.232, .82), (.265, .66), (.265, -.05)]; e = .014; xs = [-1.9, -1.9 + e * .5, -.6333 - e, -.6333 + e, .6333 - e, .6333 + e, 1.9 - e * .5, 1.9]; C = np.zeros((10, 7, 3)); q = R(2)
    for i in range(10):
        for j in range(7): C[i, j] = A(ORANGE if i == 1 else SHELL if i in (0, 9) else WHITE) * (.55 if j % 2 == 0 else q.uniform(.97, 1.03))
    o = [dusty(bay(p, xs, C), .26, .6, .22)] + [capx(p, x, SHELL) for x in (-1.9, 1.9)] + [porthole(.205, (x, .485, -.262), k=12) for x in (-1.2667, 0, 1.2667)]
    for x in (-.6333, .6333): o.append(metal(tube([(x, a[1], a[0] * 1.03) for a in p[2:10]], .026, BRASS, 5, caps=False)))
    o += [shell([(.075, .98, STEEL), (.075, 1.08, STEEL), (.11, 1.08, ORANGE), (.11, 1.115, ORANGE), (0, 1.14)], 8).move(-.32, 0, .02), bulb(.055, (.33, .985, -.02), (0, 1, 0), (.45, .95, 1.0), STEEL, 6)]; x = A([-1.72, -.82, -.44, .44, .82, 1.72]); return dict(mesh=join(*o, rivets(np.stack([x, x * 0 + .74, x * 0 - .252], 1), (0, .2, -1), .018)), meta=dict(halo=[warm(x, .49, -.42, 1.05, .6) for x in (-1.2667, 0, 1.2667)]))
def cells(w, h, nx, ny, gap=.02, seed=0, c0=(.05, .11, .34), c1=(.10, .24, .58)):
    """dark blue glass cells of a solar panel, flat on y = 0; w along X, h along Z"""
    q = R(seed); o = []; a, b = w / nx, h / ny; v, f, c = [], [], []
    for i in range(nx):
        for j in range(ny): x, z = -w / 2 + a * (i + .5), -h / 2 + b * (j + .5); u, t = a / 2 - gap / 2, b / 2 - gap / 2; k = len(v); v += [(x - u, 0, z - t), (x + u, 0, z - t), (x + u, 0, z + t), (x - u, 0, z + t)]; f += [(k, k + 2, k + 1), (k, k + 3, k + 2)]; m = A(c0) + (A(c1) - A(c0)) * q.uniform(.1, .9); c += [m * .85, m * 1.05, m * 1.35, m * 1.1]
    return plain(Mesh(v, f, np.clip(A(c), 0, .97), nn=[(0, 1, 0)] * len(v), gloss=.9))
def wall2():
    """a row of solar panels that look at the sun"""
    n = unit(A((0, .36, -.93))); o = [dusty(bx(3.8, .18, .46, WHITE, .03, at=(0, -.02, .02)), .22, .55, .2), box(3.806, .05, .468, ORANGE, 0, at=(0, .075, .02))]
    for i in range(4): x = -1.425 + i * .95; o += [lay(bx(.915, .045, .94, (.86, .87, .90), .015), (x, .62, -.02), n), lay(cells(.85, .87, 3, 3, .025, i).move(0, .051, 0), (x, .62, -.02), n)]
    for x in (-1.9 + .02, -.95, 0, .95, 1.9 - .02): o += [metal(beam((x, .14, -.17), (x, 1.10, .20), .05, .06, STEEL), STEEL, .5, .5)] + ([bulb(.045, (x, 1.075, .185), (0, 1, -.2), (.45, .95, 1.0), STEEL, 6)] if abs(x) < 1 else [])
    o += [beam((x, .12, .19), (x, .74, .10), .05, .05, STEEL) for x in (-1.40, -.475, .475, 1.40)]; return dict(mesh=join(*o), meta=dict())
def wall3():
    """moon bricks baked from dust, with a cloth, a lamp in a niche and a pot on top"""
    q = R(3); c = (.47, .44, .52); o = [dusty(box(3.74, .86, .38, c, 0, 'brick', (0, -.02, 0)), .3, .5, 0), dusty(bx(3.8, .14, .52, tone(c, .85), .03, 'stone', (0, -.05, 0)), .2, .6, .3)]; x = -1.9
    for i in range(7): w = 3.8 / 7; o.append(dusty(bx(w - .012, .115, .54, tone((.62, .60, .67), q.uniform(.90, 1.08)), .035, 'stone', (x + w / 2, .835 + q.uniform(-.006, .010), 0)), .01, 0, .5, i)); x += w
    u, v = np.linspace(0, 1, 6), np.linspace(-1, 1, 9); P = A([[(-.62 + w * .46 + .01 * sin(t * 9), .955 - t * .80 + (.02 * sin(w * 4) if t > .9 else 0), -.285 + (.018 * sin(w * 9.5 + .6) - .008) * (.3 + t)) for w in v] for t in u[1:]]); P = np.concatenate([[[(-.62 + w * .46, .962, .05) for w in v]], P * (1, 1, 1)]); m = sheet(P[::-1], ORANGE, uv=4, sharp=60).paint(lambda p, n: mix(np.broadcast_to(V(*ORANGE), p.shape) * (.80 + .25 * smooth(-.9, -.2, n[:, 0] * 3 + n[:, 1]))[:, None], V(*CREAM), (np.abs(p[:, 1] - .235) < .07) & (p[:, 2] < -.1)))
    o += [m, paw(.235, (-.62, .62, -.322), (0, 0, -1), CREAM), dusty(bx(.40, .44, .06, (.62, .60, .67), .03, 'stone', (.95, .28, -.18)), .1, 0, .3), box(.26, .30, .02, (.13, .12, .16), 0, at=(.95, .35, -.205))] + [metal(shell([(.085, .36), (.09, .39), (.03, .40)], 7).move(.95, 0, -.235)), plain(shell([(.06, .40, LIT), (.075, .46, LIT), (.05, .54), (0, .55)], 7, glow=.95)).move(.95, 0, -.235), metal(shell([(.085, .54), (.02, .60), (0, .605)], 7).move(.95, 0, -.235))]
    a = np.arange(11) * 2.4; o += [shell([(.095, .95, (.12, .46, .49)), (.135, 1.08), (.15, 1.08, (.20, .60, .62)), (.15, 1.13), (.11, 1.13, SOIL), (0, 1.13)], 9).move(1.55, 0, 0)]; h = leaflets([(1.55, 1.11, 0)] * 11, np.stack([cos(a), .35 + (np.arange(11) % 3) * .4, sin(a)], 1), np.stack([-cos(a) * .4, a * 0 + 1, -sin(a) * .4], 1), .22, .055, LEAF[0], LEAF[1], seed=2); h.v[:, 1] = np.minimum(h.v[:, 1], 1.28); return dict(mesh=join(*o, h), meta=meta(halo=[warm(.95, .48, -.34, 1.1, .7)]))
def flange(x, y, z, r, w=.07): return metal(along(shell([(r * .8, -w / 2), (r, -w / 2 + .008), (r, w / 2 - .008), (r * .8, w / 2)], 12, sharp=50)).move(x, y, z))
def rail():
    """a white pipeline on legs, with a small brass pipe beside it and a wheel to turn"""
    L = 1.84; y = .60; r = .165; p = along(shell([(r, -L, WHITE), (r, -.95, WHITE), (r, -.36, ORANGE), (r, .36, WHITE), (r, .95, WHITE), (r, L)], 12, gloss=.3)).move(0, y, 0); o = [p, metal(rod((-L, .37, -.15), (L, .37, -.15), .042, BRASS, 6, True))] + [flange(x, y, 0, .225, w) for x, w in ((-L + .025, .05), (L - .025, .05), (-.92, .09), (.92, .09))]
    o += [capx([(cos(a) * r, y + sin(a) * r) for a in np.arange(12) / 12 * 2 * pi], x, DARK) for x in (-L, L)]
    for x in (-.92, .92): o += [beam((x, .55, z * .10), (x, -.03, z * .22), .07, .06, STEEL) for z in (-1, 1)] + [dusty(bx(.22, .05, .52, STEEL, .015, at=(x, -.01, 0)), .1, .6, .3), box(.08, .05, .36, STEEL, 0, at=(x, .26, 0))]
    o += [valve((0, y + r - .02, 0), (0, 1, 0), .13, ORANGE), dial(.075, (.50, y + .03, -r - .01), (0, .15, -1))]; a = np.arange(8) / 8 * 2 * pi; o += [rivets(np.stack([a * 0 + x + s * .047, y + cos(a) * .195, sin(a) * .195], 1), (s, 0, 0), .016) for x in (-.92, .92) for s in (-1, 1)]; return dict(mesh=join(*o), meta=dict())
def log0():
    """a striped pipe that lies low across the road"""
    r = .185; y = .285; n = 9; e = np.linspace(-1.50, 1.50, n + 1); q = [(r, e[i], (ORANGE, WHITE)[i % 2]) for i in range(n)] + [(r, e[n])]; o = [along(shell(q, 12, gloss=.3)).move(0, y, 0)]
    for s in (-1, 1): o += [metal(along(shell([(r * 1.12, 0), (r * 1.14, .05), (r * .95, .09), (r * .50, .115), (0, .12)] if s > 0 else [(0, -.12), (r * .50, -.115), (r * .95, -.09), (r * 1.14, -.05), (r * 1.12, 0)], 12)).move(s * 1.50, y, 0))]
    for x in (-1.12, 0, 1.12): o += [dusty(bx(.20, .16, .62, STEEL, .03, at=(x, -.03, 0)), .12, .6, .25), metal(along(shell([(r * 1.10, -.05), (r * 1.10, .05)], 12)).move(x, y, 0))]
    return dict(mesh=join(*o, *[bulb(.055, (x, y + r + .005, 0), (0, 1, 0), LIT, STEEL, 6) for x in (-.56, .56)]), meta=dict(halo=[warm(x, .55, 0, .8, .6) for x in (-.56, .56)]))
def log1():
    """a pipe with glass windows: the coolant in it shines"""
    y = .28; o = []; q = R(4)
    for a, b in ((-1.10, -.42), (.42, 1.10)): m = plain(along(shell([(.165, a, (.10, .78, .92)), (.172, (a + b) / 2, (.10, .78, .92)), (.165, b)], 12, glow=.70, gloss=.9)).move(0, y, 0)); o += [m.paint(lambda v, n: mix(np.broadcast_to(V(.04, .52, .72), v.shape), V(.62, 1.0, 1.0), smooth(-.3, .9, n[:, 1] - n[:, 2] * .3)))] + [dome(.030 * q.uniform(.6, 1.4), (q.uniform(a + .1, b - .1), y + sin(t) * .166, -cos(t) * .166), (0, sin(t), -cos(t)), (.90, 1.0, 1.0), 5, .5, glow=.9) for t in q.uniform(-.2, 1.2, 4)]
    for a, b, c in ((-1.52, -1.10, WHITE), (-.42, .42, WHITE), (1.10, 1.52, WHITE)): o.append(along(shell([(.18, a, c), (.18, a + (b - a) * .3, ORANGE), (.18, b - (b - a) * .3, c), (.18, b)], 12, gloss=.3)).move(0, y, 0))
    for x in (-1.10, -.42, .42, 1.10): o.append(flange(x, y, 0, .225, .075))
    for s in (-1, 1): o.append(metal(along(shell([(.20, 0), (.20, .05), (.12, .09), (0, .10)] if s > 0 else [(0, -.10), (.12, -.09), (.20, -.05), (.20, 0)], 12)).move(s * 1.52, y, 0)))
    for x in (-1.31, 0, 1.31): o.append(dusty(bx(.20, .15, .62, STEEL, .03, at=(x, -.03, 0)), .12, .6, .25))
    return dict(mesh=join(*o), meta=dict(halo=[cool(-.76, .3, -.2, 1.3, .45), cool(.76, .3, -.2, 1.3, .45)]))
# ---------- soft things
def pouf(r, h, ribs, cols, each=3, rows=6, sq=.95):
    """a stitched cushion: fat wedges with deep seams, a button in the middle"""
    o = []; e = np.concatenate([np.linspace(-.95, .80, rows - 1), [1.15, 1.45]]); rad = np.maximum(cos(e), 0) ** .55 * r; y = h / 2 + np.sign(sin(e)) * np.abs(sin(e)) ** .80 * h / 2; y = y - h * .15 * np.exp(-(rad / (r * .34)) ** 2) * (e > .5)
    for i in range(ribs): u = np.linspace(0, 1, each + 1); a = (i + u) / ribs * 2 * pi; b = np.abs(sin(u * pi)) ** .55; k = 1 - .085 * (1 - b); P = np.stack([cos(a) * rad[:, None] * k, y[:, None] * (1 - .05 * (1 - b)), sin(a) * rad[:, None] * k * sq], 2); c = A(cols[i % len(cols)]) * (.70 + .32 * b[None] * (.75 + .25 * smooth(-.9, .6, e))[:, None])[:, :, None]; o.append(sheet(P, np.clip(c, 0, .97), uv=3.5))
    return join(*o, dome(r * .13, (0, h * .80, 0), (0, 1, 0), tone(cols[0], .8), 8, .6, mat='cloth'))
def bush0():
    P = lambda *a, **k: pouf(*a, **k); return dict(mesh=join(P(.82, .60, 12, [ORANGE, tone(ORANGE, .90)]), P(.58, .44, 10, [CREAM, (.95, .60, .26)], rows=5).turn(3, 20, -5).move(.05, .50, .04)), meta=dict())
def puff(r, at, n, seed, c0, c1, glow=0): d = fib(n, seed); return join(blob(r * .80, tone(c0, .92), at, 1, leaf=.6), fluff(A(at) + d * r * .72, d, r * .46, r * .30, c0, c1, .42, seed, glow))
def bush1():
    """moon down: three big balls of silver-pink fluff, soft as a kitten"""
    a, b = (.60, .40, .80), (.99, .88, 1.0); g = (.50, .60, .72); q = R(3); o = [puff(.50, (-.26, .47, .04), 210, 1, a, b, .12), puff(.42, (.36, .42, -.10), 170, 2, (.44, .46, .84), (.86, .93, 1.0), .12), puff(.30, (.02, .30, -.46), 110, 3, (.80, .44, .66), (1.0, .88, .92), .12), puff(.27, (.20, .86, .16), 90, 4, a, b, .12)]; t = np.arange(12) * 2.4
    return dict(mesh=join(*o, leaflets(np.stack([cos(t) * .45, t * 0, sin(t) * .42], 1), np.stack([cos(t), .35 + .3 * (np.arange(12) % 2), sin(t)], 1), np.stack([-cos(t), t * 0 + 1, -sin(t)], 1), .42, .075, (.22, .36, .42), (.60, .78, .82), seed=2)), meta=meta())
# ---------- light things
def helmet(k=1.0):
    r = .355; a = np.radians([-62, -40, -15, 12, 40, 64, 90]); o = [shell([(.25, .0, STEEL), (.30, .04, ORANGE), (.30, .11, WHITE)] + [(max(0, cos(t)) * r, .40 + sin(t) * r * .92, WHITE) for t in a[1:]], 16, gloss=.5)]
    u, v = np.linspace(-1, 1, 9), np.linspace(-1, 1, 6); q = lambda e: A([[(sin(x * 1.02) * cos(y * .62 + .02) * (r + e), .41 + sin(y * .62 + .02) * (r + e) * .92, -cos(x * 1.02) * cos(y * .62 + .02) * (r + e)) for x in u * np.sqrt(max(0, 1 - (y * .62) ** 2)) ** .5] for y in v]); vz = fields(q(.018), (.13, .16, .30), gloss=1); vz.paint(lambda p, n: mix(np.broadcast_to(V(.10, .13, .30), p.shape), V(.98, .70, .30), smooth(-.1, .9, n[:, 1] + n[:, 0] * .35)) + np.exp(-((n[:, 1] - .45) / .08) ** 2)[:, None] * .25); o.append(facing(plain(vz), (0, .4, 0)))
    b = np.concatenate([q(.03)[0], q(.03)[1:-1, -1], q(.03)[-1][::-1], q(.03)[1:-1, 0][::-1], q(.03)[:1, 0]]); o.append(metal(tube(b, .026, BRASS, 5, caps=False)))
    for x in (-1, 1): o += [metal(along(shell([(.115, -.03), (.125, 0), (.105, .05), (0, .06)] if x > 0 else [(0, -.06), (.105, -.05), (.125, 0), (.115, .03)], 9)).move(x * .345, .40, .02), ORANGE, .5, .5)]
    return join(*o, rod((.36, .46, .02), (.40, .80, .06), .012, STEEL, 3), blob((.032, .032, .032), (1.0, .35, .15), (.40, .82, .06), 0, glow=.9)).scale(k)
def pot0(): return dict(mesh=helmet(1.0).turn(0, 14, 0), meta=meta())
def pot1():
    a = np.arange(14) * 2.4; tub = [shell([(.27, .0, WHITE), (.31, .08, ORANGE), (.325, .16, WHITE), (.36, .36, WHITE), (.385, .37, ORANGE), (.385, .43), (.32, .43, SOIL), (0, .43)], 13, gloss=.3)]; st = np.stack([cos(a) * .18, a * 0 + .42, sin(a) * .18], 1); o = tub + [leaflets(st, np.stack([cos(a), .7 + (np.arange(14) % 3) * .5, sin(a)], 1), np.stack([-cos(a), a * 0 + .7, -sin(a)], 1), .36, .085, LEAF[0], LEAF[1], seed=3)]
    for i, (x, z, h) in enumerate(((-.12, -.10, .30), (.15, .02, .36), (.0, .14, .24))): b = np.arange(6) / 6 * 2 * pi; c = (x * 1.5, .43 + h, z * 1.5); o += [rod((x, .42, z), c, .011, LEAF[1], 3), leaflets([c] * 6, np.stack([cos(b), b * 0 + .5, sin(b)], 1), np.stack([-cos(b) * .5, b * 0 + 1, -sin(b) * .5], 1), .13, .05, (.86, .40, .68), (1.0, .82, .92), seed=i, glow=.25), blob((.034, .034, .034), (1.0, .85, .40), (c[0], c[1] + .02, c[2]), 0, glow=.6)]
    return dict(mesh=join(*o), meta=meta())
def pot2():
    o = [metal(shell([(.27, 0), (.30, .02), (.365, .40), (.395, .41), (.395, .45), (.35, .45), (.31, .30)], 14, sharp=40), STEEL, .5, .6), torus(.318, .022, ORANGE, 14, 4, (0, .14, 0)), torus(.350, .022, ORANGE, 14, 4, (0, .31, 0)), shell([(.32, .34, DARK), (0, .36)], 10)]
    o += [cluster([(-.12, .30, -.06, -.35, -.2, .46, .085, CYAN), (.10, .30, -.10, .25, -.35, .40, .080, VIOLET), (.02, .30, .10, .05, .2, .52, .090, CYAN), (-.05, .30, -.20, -.1, -.6, .30, .060, VIOLET), (.20, .30, .06, .55, .1, .34, .065, CYAN)], 3), metal(tube([(-.385, .42, 0), (-.41, .62, -.10), (-.22, .76, -.18), (.22, .76, -.18), (.41, .62, -.10), (.385, .42, 0)], .018, BRASS, 4, caps=False))]
    return dict(mesh=join(*o), meta=meta(halo=[cool(0, .62, -.05, 1.3, .5)]))
def pot3():
    o = [dusty(bx(.76, .07, .76, DARK, .025, at=(0, 0, 0)), .06, .4, .2), shell([(.285, .07, ORANGE), (.235, .20, CREAM), (.185, .33, ORANGE), (.135, .46, CREAM), (.095, .56, ORANGE), (.085, .585), (0, .59)], 13, gloss=.25), bulb(.075, (0, .585, 0), (0, 1, 0), LIT, STEEL, 8)]; return dict(mesh=join(*o), meta=meta(halo=[warm(0, .67, 0, 1.3, .8)]))
# ---------- things that move
def roller():
    m = moonrock((.85, .85, .85), 21, 620, 11, ROCK2, .07, 12, (.90, 1.0), allround=True); m.v -= (m.v.max(0) + m.v.min(0)) / 2; q = R(4); d = fib(11, 1.3); return dict(mesh=join(m, *[crystal(e * .70, e, .30 * q.uniform(.8, 1.1), .085, (CYAN, VIOLET)[i % 2], i, 5, .4) for i, e in enumerate(d)]), meta=meta(ground=False))
def roller2():
    o = [tank(.84, 1.70, ORANGE, WHITE, 18)]
    for x in (-1, 1): o += [lay(join(metal(shell([(.30, 0), (.29, .05), (.22, .07), (0, .08)], 10)), torus(.17, .03, ORANGE, 10, 4, (0, .13, 0)), box(.33, .03, .05, ORANGE, 0, at=(0, .11, 0)), box(.05, .03, .33, ORANGE, 0, at=(0, .11, 0))), (x * .85, 0, 0), (x, 0, 0))]
    o += [lay(paw(.40, (0, 0, 0), (0, 1, 0), TEAL), (0, cos(t) * .853, sin(t) * .853), (0, cos(t), sin(t))) for t in (0, 2.09, 4.19)]; return dict(mesh=join(*o), meta=meta(ground=False))
def bot(c=ORANGE, k=1.0, face=((.30, .95, 1.0), (.10, .14, .22))):
    """a small robot: a round body on soft tyres, a screen for a face, an aerial"""
    o = [bx(.42, .24, .62, WHITE, .09, at=(0, .20, -.03)), box(.428, .055, .628, c, 0, at=(0, .27, -.03)), bx(.34, .30, .26, WHITE, .085, at=(0, .38, .27)), bx(.27, .20, .03, face[1], .02, at=(0, .43, .395)), bx(.24, .10, .30, tone(c, .95), .04, at=(0, .43, -.16))]
    for s in (-1, 1): o += [lay(plain(shell([(.040, 0, face[0]), (.030, .012), (0, .016)], 8, glow=.95)), (s * .068, .545, .410), (0, 0, 1)), metal(along(shell([(.055, -.015), (.05, .02), (0, .025)] if s > 0 else [(0, -.025), (.05, -.02), (.055, .015)], 8)).move(s * .175, .53, .27), c, .5, .5)]
    sm = np.linspace(-1, 1, 5); o.append(plain(tube(np.stack([sm * .045, .475 - .016 * (1 - sm ** 2), sm * 0 + .414], 1), .008, face[0], 3, caps=False, glow=.9)))
    for s in (-1, 1):
        for z in (-.25, -.02, .21): o += [along(shell([(.075, -.055, DARK), (.115, -.045, DARK), (.125, 0, DARK), (.115, .045, DARK), (.075, .055)], 10)).move(s * .235, .125, z), along(shell([(.0, -.058, c), (.07, -.056, c), (.07, .056, c), (0, .058)], 7)).move(s * .235, .125, z)]
    o += [rod((.10, .67, .20), (.13, .84, .16), .010, STEEL, 3), blob((.030, .030, .030), (1.0, .45, .15), (.13, .86, .16), 0, glow=.95), rod((-.12, .52, -.24), (-.12, .72, -.26), .016, STEEL, 4), box(.10, .07, .02, (.95, .93, .88), 0, at=(-.07, .65, -.26))]; return join(*o).scale(k)
def robot(): return dict(mesh=bot(), meta=meta())
def kidbot(): return dict(mesh=bot(TEAL, .64, ((1.0, .80, .35), (.10, .14, .22))), meta=meta())
def cable(y1, r=.030): return join(tube([(0, 0, 0), (0, y1, 0)], r, DARK, 5, caps=False), metal(torus(.07, .022, BRASS, 8, 4).turn(90, 0, 0).move(0, y1 - .04, 0)))
def swing():
    """a buoy with a light in every side"""
    c = -2.90; r = .60; o = [cable(-2.20), metal(shell([(.16, c + r * .92), (.15, c + r * 1.10), (.05, c + r * 1.2), (0, c + r * 1.2)], 9)), shell([(max(0, cos(t)) * r, c + sin(t) * r, ORANGE if abs(t) < .30 else WHITE) for t in np.radians([-90, -62, -38, -16, 16, 38, 62, 90])], 18, gloss=.4)]; o[-1] = shell([(max(0, cos(t)) * r, c + sin(t) * r, (WHITE, WHITE, WHITE, ORANGE, WHITE, WHITE, WHITE, WHITE)[i]) for i, t in enumerate(np.radians([-90, -62, -38, -16, 16, 38, 62, 90]))], 18, gloss=.4)
    for i in range(4): a = i * pi / 2 + pi / 4; d = A((cos(a), .0, sin(a))); o.append(porthole(.17, (d[0] * r * .985, c, d[2] * r * .985), d, 10, bars=False, c=(.45, .95, 1.0) if i % 2 else LIT))
    for i in range(4): a = i * pi / 2; o += [metal(rod((cos(a) * .22, c - r * .86, sin(a) * .22), (cos(a) * .34, c - r * 1.22, sin(a) * .34), .035, STEEL, 5, True), STEEL)]
    return dict(mesh=join(*o), meta=meta(ground=False, halo=[warm(0, c, -.55, 2.2, .6)]))
def swing1():
    """a cargo box in four ropes"""
    y = -3.42; b = crate(1.16, .92, 1.10, TEAL, seed=2, light=(.45, .95, 1.0)).move(0, y, 0); o = [cable(-1.62), b] + [rod((x * .54, y + .92, z * .50), (0, -1.66, 0), .022, ORANGE, 4) for x in (-1, 1) for z in (-1, 1)] + [strap([(x, y + .02, -.565), (x, y + .935, -.565), (x, y + .935, .565), (x, y + .02, .565)], .12, ORANGE) for x in (-.36, .36)]
    return dict(mesh=join(*o, paw(.20, (0, y + .56, -.575), (0, 0, -1), CREAM)), meta=meta(ground=False))
def truss(a, b, w=.32, n=8, r=.030, c=STEEL, d=.022, up=(0, 1, 0)):
    """a beam of three long rods and slanting struts"""
    a, b = A(a, float), A(b, float); t = unit(b - a); x = unit(np.cross(up, t)); y = np.cross(t, x); K = [a * 0 + x * cos(q) * w * .58 + y * sin(q) * w * .58 for q in (pi / 2, pi / 2 + 2.094, pi / 2 + 4.189)]; o = [tube([a + k, b + k], r, c, 4, caps=False) for k in K]
    for i in range(n): u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; o += [tube([u + K[j], v + K[(j + 1) % 3]] if i % 2 else [u + K[(j + 1) % 3], v + K[j]], d, c, 3, caps=False) for j in range(3)]
    return join(*o)
def frame(lo=False):
    """a crane over the road: two legs, a lattice beam, lamps"""
    W, H = 5.2, 4.6; k = 0 if lo else 1; o, hl = [], []
    for s in (-1, 1):
        o += [truss((s * W, 0, z), (s * W, H + .05, z * .25), .24, 7, .030, WHITE, .018, (1, 0, 0)) if k else rod((s * W, 0, z), (s * W, H, z * .25), .07, WHITE, 3) for z in (-.62, .62)] + [dusty(bx(.62, .22, 1.9, ORANGE if s > 0 else TEAL, .05, at=(s * W, -.05, 0)), .14, .5, .3), bx(.50, .42, .60, ORANGE if s > 0 else TEAL, .06, at=(s * W, H - .12, 0))]
        if k: o += [bulb(.10, (s * W, H + .30, 0), (0, 1, 0), LIT, STEEL, 8), *[rod((s * W, y, -.62 * (1 - .75 * y / H)), (s * W, y, .62 * (1 - .75 * y / H)), .026, STEEL, 4) for y in (1.3, 2.6, 3.7)]]
        hl.append(warm(s * W, H + .40, 0, 1.6, .8))
    o += [truss((-W, H + .10, 0), (W, H + .10, 0), .40, 18, .034, WHITE, .020) if k else rod((-W, H + .1, 0), (W, H + .1, 0), .13, WHITE, 3)]
    if k: o += [bx(.46, .30, .46, ORANGE, .05, at=(0, H - .28, 0)), metal(tube([(0, H - .28, 0), (0, 3.86, 0)], .040, BRASS, 6, caps=False)), metal(torus(.10, .030, BRASS, 9, 4).turn(90, 0, 0).move(0, 3.78, 0))] + [x for x_ in (-3.4, -1.7, 1.7, 3.4) for x in (bulb(.065, (x_, H - .14, 0), (0, -1, 0), (.45, .95, 1.0), STEEL, 6),)]
    return dict(mesh=join(*o), meta=meta(halo=hl + [cool(x, H - .24, 0, .9, .4) for x in (-3.4, 3.4)]))
def deckplate(L, y=0, edge=1):
    """a floor of metal plates with raised ribs, orange edges and small lights"""
    n = int(round(L / .5)); o = [dusty(box(2.94, .10, L, (.55, .565, .61), 0, at=(0, y - .10, 0)), -9, 0, .10)]; o += [box(2.70, .022, .10, (.71, .72, .755), 0, at=(0, y, -L / 2 + (i + .5) * L / n)) for i in range(n)]
    for s in (-1, 1): m = max(1, int(round(L / 1.0))); o += [box(.10, .26, L / m, (ORANGE, WHITE)[(i + (s > 0)) % 2], 0, at=(s * 1.47, y - .17, -L / 2 + (i + .5) * L / m)) for i in range(m)]
    return join(*o)
def legs(z, h): return [x for s in (-1, 1) for x in (metal(beam((s * 1.20, -.05, z), (s * 1.20, h, z), .13, .13, STEEL), STEEL, .45, .5), dusty(bx(.40, .09, .40, STEEL, .02, at=(s * 1.20, -.03, z)), .1, .5, .3))] + [beam((-1.2, h * .12, z), (1.2, h * .92, z), .06, .06, WHITE), beam((1.2, h * .12, z), (-1.2, h * .92, z), .06, .06, WHITE)]
def shear(m, k, y0): return m.warp(lambda v: np.stack([v[:, 0], v[:, 1] + v[:, 2] * k + y0, v[:, 2]], 1))
def ledge(L, y): return [plain(box(.045, .045, L * .96, (.45, .95, 1.0), 0, at=(s * 1.53, y - .14, 0), glow=.85)) for s in (-1, 1)]
def deck_a(): return dict(mesh=join(shear(join(deckplate(5.0), *ledge(5.0, 0), chevrons(1.5, 4.0, 3, .030, (ORANGE, CREAM), .30)), 1.40 / 5, .70), *legs(1.7, 1.08), *[beam((s * 1.2, -.05, -.2), (s * 1.2, .56, -.2), .12, .12, STEEL) for s in (-1, 1)]), meta=meta())
def deck_m(): return dict(mesh=join(deckplate(4.0, 1.40), *ledge(4.0, 1.40), *legs(-1, 1.28), *legs(1, 1.28)), meta=meta())
def deck_b(): return dict(mesh=join(deckplate(2.0, 1.40), *ledge(2.0, 1.40), *legs(0, 1.28), chevrons(1.7, 1.2, 1, 1.43, (ORANGE,), .34), *[x for s in (-1, 1) for x in (metal(rod((s * 1.44, 1.35, .86), (s * 1.44, 2.05, .86), .032, STEEL, 5), STEEL), bulb(.10, (s * 1.44, 2.04, .86), (0, 1, 0), LIT, BRASS, 8), sheet([[(s * 1.44, 1.98, .84), (s * 1.44, 1.72, .84)], [(s * 1.62, 1.95, .70), (s * 1.62, 1.70, .70)], [(s * 1.86, 1.90, .72), (s * 1.86, 1.74, .72)]], ORANGE))]), meta=meta(halo=[warm(s * 1.44, 2.16, .86, 1.4, .8) for s in (-1, 1)]))
def ramp():
    L, h = 3.0, .85; an = np.degrees(np.arctan2(h, L)); up = lambda m: m.turn(-an, 0, 0).move(0, h / 2, 0); o = [up(join(deckplate(L * 1.045), chevrons(1.7, 2.7, 3, .030, (ORANGE, CREAM), .28)))] + [metal(beam((s * 1.2, -.05, z), (s * 1.2, y, z), .12, .12, STEEL), STEEL, .45, .5) for s in (-1, 1) for z, y in ((1.25, .72), (.1, .40))] + [x for s in (-1, 1) for x in (rod((s * 1.52, .5, 1.42), (s * 1.52, 1.18, 1.42), .030, STEEL, 5), bulb(.085, (s * 1.52, 1.17, 1.42), (0, 1, 0), LIT, BRASS, 7))]; return dict(mesh=join(*o), meta=meta(halo=[warm(s * 1.52, 1.27, 1.42, 1.2, .7) for s in (-1, 1)]))
def raft():
    """a small inflated boat with a metal floor and a lamp"""
    W, L, r = .425, .70, .150; c = .30; P = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)): P += [(sx * (W - c) + cos(np.radians(a0 + e)) * c, -.02, sz * (L - c) + sin(np.radians(a0 + e)) * c) for e in (0, 30, 60, 90)]
    P = A(P + [P[0]]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); u = np.linspace(0, s[-1], 25); Q = np.stack([np.interp(u, s, P[:, i]) for i in range(3)], 1); d = unit(np.roll(Q[:-1], -1, 0) - np.roll(Q[:-1], 1, 0)); d = np.concatenate([d, d[:1]]); n = np.stack([d[:, 2], d[:, 0] * 0, -d[:, 0]], 1); t = np.arange(8) / 7 * 2 * pi
    G = A([Q + n * cos(a) * r + A((0, 1, 0)) * sin(a) * r for a in t]); C = A([[ORANGE if (j // 3) % 2 == 0 else WHITE for j in range(24)] for _ in t[1:]]); o = [facing(fields(G, C, gloss=.35), (0, 0, 0)), dusty(box(.80, .06, 1.36, (.55, .565, .61), 0, at=(0, -.07, 0)), -9, 0, .1)]
    if ((o[0].v[o[0].f[0]].mean(0) - A((0, -.02, 0))) @ np.cross(o[0].v[o[0].f[0][1]] - o[0].v[o[0].f[0][0]], o[0].v[o[0].f[0][2]] - o[0].v[o[0].f[0][0]])) < 0: o[0].f = o[0].f[:, ::-1]
    o += [box(.70, .018, .07, (.74, .75, .78), 0, at=(0, -.012, z)) for z in (-.45, -.15, .15, .45)] + [rod((-.40, .08, .66), (-.40, .52, .66), .017, STEEL, 4), bulb(.062, (-.40, .51, .66), (0, 1, 0), LIT, BRASS, 7), along(shell([(.0, -.02, STEEL), (.10, -.02, DARK), (.10, .10, DARK), (.0, .11)], 7)).turn(0, 90, 0).move(.26, .04, .82)] + [plain(box(.05, .05, 1.1, (.45, .95, 1.0), 0, at=(sx * .30, -.20, 0), glow=.9)) for sx in (-1, 1)]
    return dict(mesh=join(*o), meta=meta(halo=[warm(-.40, .60, .66, 1.1, .7), cool(0, -.22, 0, 1.8, .35)]))
# ---------- start and finish
def tower(x, H, r, k, c, n=14):
    """a round white tower with bands, windows and a dome"""
    o = [shell([(r * 1.25, -.1, DARK), (r * 1.25, .12, STEEL), (r * 1.10, .30, WHITE), (r, .9, c), (r, 1.25, WHITE), (r * .96, H * .55, c), (r * .96, H * .55 + .22, WHITE), (r * .92, H - .4, STEEL), (r * 1.14, H - .28, WHITE), (r * 1.14, H, c), (r * .95, H + .06, c), (r * .80, H + .34, c), (r * .42, H + .56, c), (0, H + .64)], n if k else 6, ribs=7 if k else 0, gloss=.3)]
    if k: o += [porthole(r * .42, (0, y, -r * .97), (0, 0, -1), 11, bars=False, c=q) for y, q in ((2.1, LIT), (H - .95, (.45, .95, 1.0)))] + [bulb(.10, (0, H + .62, 0), (0, 1, 0), (1.0, .45, .20), STEEL, 7)]
    return join(*o).move(x, 0, 0)
def arch(lo=False):
    """two white towers carry a bent bridge with round windows, lamps and the paw of the base"""
    k = 0 if lo else 1; W = 5.4; o, hl = [], []; y0 = lambda x: 4.62 + .70 * (1 - (x / W) ** 2); xs = np.linspace(-W, W, 13 if k else 5)
    o += [tower(s * W, 5.1, .56, k, ORANGE if s < 0 else TEAL) for s in (-1, 1)]
    P = A([[(x, y0(x) + y, z) for x in xs] for z, y in ((-.42, .10), (-.42, .60), (-.30, .82), (.30, .82), (.42, .60), (.42, .10), (.30, 0), (-.30, 0), (-.42, .10))]); C = A([[WHITE if i != 0 else (ORANGE if j % 2 else WHITE) for j in range(len(xs) - 1)] for i in range(8)]) * .98; C[0] = A(WHITE); C[6] = A(STEEL); o.append(fields(P, C, gloss=.3))
    for q in ((.07, -.44), (.63, -.44)): o.append(metal(tube([(x, y0(x) + q[0], q[1]) for x in xs], .030, BRASS, 5 if k else 3, caps=False)))
    if k:
        for x in (-4.1, -3.05, -2.0, 2.0, 3.05, 4.1): o.append(porthole(.20, (x, y0(x) + .35, -.42), (0, 0, -1), 10, bars=False, c=LIT if abs(x) != 3.05 else (.45, .95, 1.0)))
        for x in (-4.5, -3.6, -2.7, -1.8, 1.8, 2.7, 3.6, 4.5): o.append(bulb(.085, (x, y0(x) + .82, 0), (0, 1, 0), LIT if round(abs(x) * 10) % 2 else (.45, .95, 1.0), STEEL, 6))
        o += [truss((s * W, 3.2, 0), (s * 4.1, y0(4.1) + .05, 0), .20, 4, .026, STEEL, .016) for s in (-1, 1)] + [metal(tube(line([(-1.0, y0(0) + .82, 0), (-.70, y0(0) + 1.75, 0), (0, y0(0) + 2.10, 0), (.70, y0(0) + 1.75, 0), (1.0, y0(0) + .82, 0)], 11), .035, BRASS, 5, caps=False))]
    c = (0, y0(0) + .62, -.50); o += [lay(join(metal(shell([(1.02, -.06), (1.04, .04), (.94, .09), (.90, .05)], 22 if k else 9)), shell([(.92, .03, TEAL), (0, .05)], 22 if k else 9)), c, (0, 0, -1)), paw(.80, (c[0], c[1], c[2] - .062), (0, 0, -1), CREAM, k=10 if k else 6, glow=.35)]
    if k: b = np.arange(12) / 12 * 2 * pi; o += [bulb(.050, (cos(a) * .97, c[1] + sin(a) * .97, c[2] - .08), (0, 0, -1), LIT, STEEL, 5) for a in b]
    hl += [warm(0, c[1], -.75, 3.0, .7)] + [warm(s * x, y0(x) + .9, 0, 1.3, .7) for s in (-1, 1) for x in (1.8, 3.6)] + [warm(s * W, 2.1, -.70, 1.3, .6) for s in (-1, 1)]; return dict(mesh=join(*o), meta=meta(halo=hl))
# ---------- beside the road
def crysA(lo=False):
    L = [(0, 0, 0, .06, .04, 3.3, .40, CYAN), (.55, 0, .1, .30, .05, 2.2, .30, VIOLET), (-.50, 0, .15, -.28, .10, 2.5, .32, CYAN), (.12, 0, -.50, .10, -.35, 1.7, .26, VIOLET), (-.35, 0, -.45, -.40, -.45, 1.2, .20, CYAN), (.70, 0, -.42, .70, -.30, 1.0, .17, CYAN), (-.95, 0, -.10, -.85, .0, 1.1, .18, VIOLET)]; return dict(mesh=cluster(L[:3] if lo else L, 2, n=4 if lo else 6), meta=meta(halo=[cool(0, 1.5, -.2, 4.2, .34)]))
def crysB(lo=False):
    L = [(0, 0, 0, -.10, .06, 2.4, .36, VIOLET), (.48, 0, .05, .42, .0, 1.6, .26, VIOLET), (-.42, 0, -.12, -.45, -.2, 1.5, .24, CYAN), (.10, 0, -.45, .15, -.5, 1.05, .20, CYAN), (.80, 0, -.2, .9, -.2, .8, .15, VIOLET)]; return dict(mesh=cluster(L[:2] if lo else L, 9, n=4 if lo else 6), meta=meta(halo=[(0., 1.1, -.2, 3.6, (.30, .16, .52))]))
def down(H, L, seed, c0, c1, lo=False):
    """moon down: silver stalks with balls of soft fluff"""
    o = []
    for i, (x, z, h, r) in enumerate(L): t = A((x, H * h, z)); o.append(tube(line([(x * .12, -.1, z * .12), (x * .30, H * h * .5, z * .25), t], 3 if lo else 6), np.linspace(.055, .028, 3 if lo else 6), (.62, .66, .74), 3 if lo else 5, caps=False)); o.append(blob(r * .95, mixc(c0, c1, .55), t, 1, leaf=.6, glow=.10) if lo else puff(r, tuple(t), int(150 * r / .6), seed + i, c0, c1, .14))
    if not lo: a = np.arange(8) * 2.4; o.append(leaflets(np.stack([cos(a) * .10, a * 0, sin(a) * .10], 1), np.stack([cos(a), .5 + .5 * (np.arange(8) % 2), sin(a)], 1), np.stack([-cos(a), a * 0 + 1, -sin(a)], 1), .85, .11, (.20, .34, .42), (.56, .76, .80), seed=2, sway=.05))
    return dict(mesh=join(*o), meta=meta())
def mixc(a, b, t): return tuple(A(a, float) * (1 - t) + A(b, float) * t)
def downA(lo=False): return down(3.1, [(.25, .0, 1.0, .72), (-.75, .15, .74, .52), (.95, -.25, .62, .42)], 4, (.58, .38, .80), (.99, .88, 1.0), lo)
def downB(lo=False): return down(2.5, [(-.15, .0, 1.0, .62), (.72, .10, .72, .46), (-.70, -.2, .58, .36)], 9, (.36, .46, .86), (.86, .95, 1.0), lo)
def boulder(lo=False): return dict(mesh=join(moonrock((1.55, 1.15, 1.35), 31, 90 if lo else 520, 0 if lo else 8, ROCK), *([] if lo else [moonrock((.55, .40, .50), 33, 110, 2, ROCK2, at=(1.45, 0, -.65)), moonrock((.34, .26, .30), 35, 60, 0, ROCK2, at=(-1.35, 0, -.75))])), meta=dict())
def spire(lo=False): return dict(mesh=join(moonrock((1.9, 4.3, 1.7), 41, 90 if lo else 480, 0, (.30, .29, .36), .16, 14, (.55, .92), sink=.35), moonrock((1.3, 2.4, 1.2), 43, 60 if lo else 260, 0, ROCK2, .14, 11, (.6, .92), at=(1.7, 0, .3), sink=.35)), meta=dict())
def lamp(lo=False):
    """a street lamp of the base: a bent pole with a glass ball"""
    if lo: return dict(mesh=join(rod((0, -.1, 0), (0, 2.9, 0), .05, WHITE, 3), blob((.20, .20, .20), LIT, (.55, 2.75, 0), 0, glow=.95)))
    o = [shell([(.24, -.05, DARK), (.24, .10, ORANGE), (.15, .22, STEEL), (.09, .34)], 9), tube(line([(0, .3, 0), (0, 2.2, 0), (.10, 2.85, 0), (.40, 3.10, 0), (.58, 3.02, 0)], 11), .050, WHITE, 6, caps=False, gloss=.3), metal(shell([(.23, 2.88), (.20, 2.96), (.07, 3.05), (0, 3.06)], 9).move(.58, 0, 0)), plain(shell([(0, 2.50, LIT), (.14, 2.54, LIT), (.21, 2.68, LIT), (.20, 2.82, LIT), (.14, 2.90)], 9, glow=.95)).move(.58, 0, 0), torus(.062, .022, ORANGE, 7, 4, (0, 1.2, 0)), torus(.062, .022, ORANGE, 7, 4, (0, 1.32, 0))]; return dict(mesh=join(*o), meta=meta(halo=[warm(.58, 2.68, 0, 2.0)]))
def beacon():
    """a small light at the edge of the road"""
    return dict(mesh=join(shell([(.11, -.05, WHITE), (.10, .16, ORANGE), (.085, .22, WHITE), (.08, .34)], 7), plain(shell([(.075, .34, (.45, .95, 1.0)), (.085, .40, (.45, .95, 1.0)), (.05, .47), (0, .49)], 7, glow=.95))), meta=meta(noshade=1, max=90))
def flag():
    u, v = np.linspace(0, 1, 7), np.linspace(0, 1, 4); P = A([[(a * 1.25 + .03, 2.55 - b * .78 - .05 * a + .04 * sin(a * 7), .13 * sin(a * 5.5 + b)) for a in u] for b in v]); m = sheet(P, ORANGE, sharp=70).paint(lambda p, n: mix(np.broadcast_to(V(*ORANGE), p.shape) * (.80 + .30 * smooth(-1, 1, n[:, 0] * 3 + n[:, 1] + n[:, 2] * .2))[:, None], V(*CREAM), (p[:, 1] < 1.92 - .05 * p[:, 0]) * 1.0)); m.sway = (np.clip(m.v[:, 0], 0, 1.3) * .10).astype(F)
    return dict(mesh=join(metal(rod((0, -.1, 0), (0, 2.66, 0), .032, STEEL, 5), STEEL), blob((.06, .06, .06), BRASS, (0, 2.70, 0), 1, gloss=.8), dusty(shell([(.30, -.06, ROCK2), (.24, .10), (.08, .20)], 8), .1, .5, .3), m, paw(.25, (.62, 2.28, -.12), (0, 0, -1), CREAM), paw(.25, (.62, 2.28, .13), (0, 0, 1), CREAM)), meta=meta())
def solar(lo=False):
    """a large panel that follows the sun"""
    n = unit(A((.10, .62, -.78))); o = [metal(tube([(0, -.1, .2), (0, 1.75, .15)], .10, STEEL, 4 if lo else 7, caps=False), STEEL), lay(bx(4.3, .10, 2.5, (.86, .87, .90), .02), (0, 1.95, 0), n), lay(cells(4.1, 2.3, 3 if lo else 8, 2 if lo else 5, .05, 3).move(0, .108, 0), (0, 1.95, 0), n)]
    if not lo: o += [dusty(shell([(.60, -.08, WHITE), (.56, .12, ORANGE), (.52, .20, WHITE), (.18, .32)], 11), .12, .5, .3), bulb(.07, (2.0, 2.98, .72), (0, 1, 0), (.45, .95, 1.0), STEEL, 6), beam((-1.4, 1.2, .55), (0, .9, .18), .07, .07, STEEL), beam((1.4, 1.2, .55), (0, .9, .18), .07, .07, STEEL)]
    return dict(mesh=join(*o), meta=meta())
def mast(lo=False):
    """a tall aerial with red lamps"""
    o = [truss((0, 0, 0), (0, 8.6, 0), .62, 5 if lo else 15, .045 if not lo else .06, WHITE, .026, (0, 0, 1)), rod((0, 8.6, 0), (0, 10.6, 0), .045, ORANGE, 3 if lo else 5), blob((.13, .13, .13), (1.0, .32, .14), (0, 10.7, 0), 0 if lo else 1, glow=.95)]
    if not lo: o += [dusty(bx(1.3, .24, 1.3, STEEL, .04, at=(0, -.05, 0)), .14, .5, .3)] + [lay(join(shell([(.10, 0, WHITE), (.42, .10, WHITE), (.60, .26, WHITE), (.58, .27), (.40, .12), (0, .04)], 11), rod((0, .04, 0), (0, .42, 0), .018, STEEL, 3), blob(.045, ORANGE, (0, .44, 0), 0)), (cos(a) * .35, y, sin(a) * .35), (cos(a), .25, sin(a))) for a, y in ((-1.2, 6.2), (.9, 7.2), (-2.6, 7.8))] + [torus(.40, .030, ORANGE, 9, 4, (0, y, 0)) for y in (3.0, 5.6)]
    return dict(mesh=join(*o), meta=meta(halo=[(0., 10.7, 0., 2.0, (1.0, .22, .07))]))
def stones(): return dict(mesh=join(moonrock((.30, .20, .26), 51, 90, 1, ROCK2), moonrock((.17, .12, .15), 52, 50, 0, ROCK, at=(.40, 0, -.18)), moonrock((.11, .08, .10), 53, 36, 0, ROCK2, at=(-.32, 0, -.22))), meta=dict(max=70, noshade=1))
def shards(): return dict(mesh=cluster([(0, 0, 0, .10, -.10, .62, .085, CYAN), (.18, 0, -.05, .45, -.1, .42, .066, VIOLET), (-.16, 0, .02, -.40, .0, .46, .070, CYAN), (.02, 0, -.18, .0, -.6, .30, .050, VIOLET)], 6, n=5, glow=.45), meta=meta(max=80, noshade=1))
def buds():
    """small bells that shine"""
    q = R(7); o = []
    for i in range(6): a = i * 2.4; h = .34 + .22 * q.random(); b = A((cos(a) * .10, 0, sin(a) * .10)); t = b + A((cos(a) * .16, h, sin(a) * .16)); e = t + A((cos(a) * .10, -.04, sin(a) * .10)); o += [tube([b, t, e], [.013, .010, .007], (.36, .56, .52), 3, caps=False), plain(shell([(.052, -.10, (.80, .96, 1.0)), (.048, -.05, (.50, .84, 1.0)), (.024, -.005, (.40, .60, .95)), (0, 0)], 5, glow=.7)).move(*e)]
    b = np.arange(7) * 2.4; return dict(mesh=join(*o, leaflets(np.stack([cos(b) * .06, b * 0, sin(b) * .06], 1), np.stack([cos(b), b * 0 + .5, sin(b)], 1), np.stack([-cos(b), b * 0 + 1, -sin(b)], 1), .30, .05, (.18, .34, .34), (.50, .76, .70), seed=3)), meta=meta(max=60, noshade=1))
# ---------- landmarks
def rocket(lo=False):
    """a round old rocket on three legs, its hatch open, a ladder down to the ground"""
    k = 0 if lo else 1; n = 18 if k else 8; y = 1.45; pr = [(.62, y, DARK), (.95, y + .12, ORANGE), (1.22, y + .75, WHITE), (1.50, y + 2.0, WHITE), (1.55, y + 3.1, ORANGE), (1.53, y + 3.5, WHITE), (1.38, y + 4.6, WHITE), (1.05, y + 5.7, ORANGE), (.62, y + 6.6, ORANGE), (.22, y + 7.25, BRASS), (.08, y + 7.6, BRASS), (0, y + 8.3)]; o = [shell(pr, n, ribs=9 if k else 0, gloss=.35)]
    o += [metal(shell([(.72, .72), (.60, 1.0), (.42, 1.30), (.50, y + .02)], n // 2 + 3), STEEL, .4)]
    for i in range(3):
        a = i * 2 * pi / 3 + .5; d = A((cos(a), 0, sin(a))); f = [(1.10, y + 1.7), (1.50, y + 1.4), (2.15, .75), (2.35, .05), (2.05, .02), (1.75, .75), (1.15, y + .35)]; u = A((-sin(a), 0, cos(a))); v = [d * r + (0, h, 0) for r, h in f]; C_ = tone(ORANGE, .97)
        for s in (-1, 1): m = Mesh(A([p + u * s * .10 for p in v] + [d * 1.6 + (0, 1.25, 0) + u * s * .14]), [(j, (j + 1) % 7, 7) for j in range(7)], C_, gloss=.35); o.append(facing(m, d * 1.6 + A((0, 1.25, 0)) - u * s))
        o += [dusty(shell([(.42, -.06, STEEL), (.40, .06, STEEL), (.14, .16)], 9 if k else 5), .1, .5, .3).move(*(d * 2.2))]
    for yy, r, c in ((y + 4.05, .40, LIT), (y + 2.55, .30, (.45, .95, 1.0))): rr = np.interp(yy, [p[1] for p in pr], [p[0] for p in pr]); o.append(porthole(r, (0, yy, -rr * .985), (0, .10, -1), 13 if k else 6, bars=False, c=c))
    if k:
        o += [porthole(.30, (sin(a) * 1.42, y + 4.05, -cos(a) * 1.42), (sin(a), .1, -cos(a)), 11, bars=False) for a in (-1.2, 1.2)] + [paw(.52, (sin(a) * 1.575, y + 3.30, -cos(a) * 1.575), (sin(a), 0, -cos(a)), CREAM, k=8) for a in (1.25,)]
        a = .72; d = A((sin(a), 0, -cos(a))); u = A((cos(a), 0, sin(a))); o += [lay(join(metal(shell([(.56, -.05), (.58, .07), (.48, .10)], 14)), plain(shell([(.50, .02, LIT), (0, .03, LIT)], 14, glow=.85))), d * 1.40 + (0, y + 1.55, 0), d)]; b0, b1 = d * 1.62 + (0, y + 1.0, 0), d * 2.75 + (0, -.05, 0); o += [rod(b0 + u * s * .25, b1 + u * s * .25, .035, BRASS, 4) for s in (-1, 1)] + [rod(b0 + (b1 - b0) * t + u * .25, b0 + (b1 - b0) * t - u * .25, .026, BRASS, 3) for t in np.linspace(.06, .94, 8)]
        o += [crate(.90, .60, .80, TEAL, seed=1).turn(0, 20, 0).move(-2.3, 0, -1.5), crate(.62, .46, .60, WHITE, seed=2).turn(0, -14, 0).move(-1.55, 0, -2.0), helmet(.85).move(-2.32, .60, -1.5)]
    return dict(mesh=join(*o), meta=meta(aofar=3.0, halo=[warm(0, y + 4.05, -1.7, 2.6, .7), cool(0, y + 2.55, -1.8, 2.0, .45), warm(1.05, y + 1.55, -1.25, 2.4, .6)]))
def habitat(lo=False):
    """a round house with a warm door, windows and a little garden on its roof"""
    k = 0 if lo else 1; n = 24 if k else 9; r = 2.7; e = np.radians([0, 14, 30, 48, 66, 82, 90]); o = [shell([(r * 1.06, -.15, DARK), (r * 1.06, .16, ORANGE), (r * 1.02, .42, WHITE), (r, .62, WHITE)] + [(max(0, cos(t)) * r, .62 + sin(t) * 2.35, WHITE if i not in (3,) else (.90, .87, .80)) for i, t in enumerate(e[1:])], n, ribs=12 if k else 0, gloss=.25)]
    P = [(-1.0, -.05), (-1.0, 1.15), (-.74, 1.72), (0, 1.98), (.74, 1.72), (1.0, 1.15), (1.0, -.05)]; z0, z1 = -r - 1.15, -r * .70; pr = A([[(x, y, z) for z in (z1, z0)] for x, y in P]); o += [facing(fields(pr[::-1], WHITE), (0, .8, -2.6)), fields(A([[(x * u, .9 + (y - .9) * u, z0 - .02) for x, y in P] for u in (1.05, .80)]), ORANGE), Mesh([(x * .82, .9 + (y - .9) * .82, z0 + .10) for x, y in P] + [(0, .9, z0 + .10)], [(i + 1, i, 7) for i in range(6)], (.98, .74, .36), glow=.80)]
    if k:
        o += [metal(tube([(x * 1.03, y + .01, z0 - .03) for x, y in P], .045, BRASS, 5, caps=False)), box(.05, 1.55, .03, tone(BRASS, .8), 0, at=(0, 0, z0 + .06)), paw(.24, (0, 1.72, z0 - .055), (0, 0, -1), CREAM, k=7)] + [dusty(bx(2.3 - .4 * i, .12, .5, STEEL, .02, at=(0, .10 * i - .06, z0 - .85 + .42 * i)), .1, .5, .2) for i in range(2)]
        for a, y in ((-.95, 1.45), (.95, 1.45), (-1.75, 1.45), (1.75, 1.45), (.55, 2.45), (-.55, 2.45)): t = np.arcsin(np.clip((y - .62) / 2.35, 0, 1)); d = A((sin(a) * cos(t) / r, sin(t) / 2.35, -cos(a) * cos(t) / r)); o.append(porthole(.34 if y < 2 else .24, (sin(a) * cos(t) * r * .985, y, -cos(a) * cos(t) * r * .985), d, 12, c=LIT if a != .55 else (.45, .95, 1.0)))
        q = R(3); a = q.uniform(0, 2 * pi, 26); d = np.sqrt(q.uniform(0, 1, 26)) * .85; o += [shell([(.98, 2.78, STEEL), (.98, 3.10, ORANGE), (.90, 3.10, SOIL), (0, 3.12)], 14), cards(np.stack([cos(a) * d, 3.30 + q.uniform(0, .25, 26), sin(a) * d], 1), np.stack([cos(a) * d, a * 0 + 1, sin(a) * d], 1), .62, mix(np.broadcast_to(V(.20, .42, .10), (26, 3)), V(.60, .82, .28), q.uniform(0, 1, 26)), 'broad', 3, up=.5, sway=.02)] + [blob(.09, (.95, .24, .10), (cos(b) * .8, 3.32, sin(b) * .8), 0, gloss=.6) for b in np.arange(6) * 1.05]
        o += [rod((1.5, 2.2, .6), (1.5, 4.6, .6), .035, STEEL, 4), blob(.09, (1.0, .35, .15), (1.5, 4.65, .6), 0, glow=.95), lay(shell([(.08, 0, WHITE), (.45, .10, WHITE), (.62, .26, WHITE), (.60, .27), (.40, .12), (0, .04)], 12), (-1.3, 2.75, .2), (-.5, .7, -.6))] + [lamp()['mesh'].scale(.72).turn(0, 200, 0).move(-1.75, 0, z0 - .1), pot1()['mesh'].scale(1.2).move(1.45, 0, z0 + .05)]
    return dict(mesh=join(*o), meta=meta(leafy=1, aofar=3.0, halo=[warm(0, .95, z0 - .25, 3.2, .75)] + [warm(sin(a) * 2.6, 1.45, -cos(a) * 2.6, 1.5, .55) for a in (-.95, .95)]))
def green(lo=False):
    """the garden of the base: trees and flowers under white hoops"""
    k = 0 if lo else 1; r = 3.0; q = R(5); n = 22 if k else 9; W_ = (.92, .91, .88); o = [shell([(r * 1.05, -.12, WHITE), (r * 1.05, .22, ORANGE), (r * 1.05, .38, WHITE), (r * 1.05, .62, WHITE), (r * .97, .62), (r * .97, .45, SOIL), (0, .47)], n, gloss=.25)]
    t = np.linspace(0, pi, 6 if lo else 11); o += [tube(np.stack([cos(t) * r * cos(a), .55 + sin(t) * r * .98, cos(t) * r * sin(a)], 1), .055 if k else .075, W_, 4 if k else 3, caps=False) for a in np.arange(4 if k else 3) / (4 if k else 3) * pi]
    for e in (.35, .75) if k else (.55,): b = np.linspace(0, 2 * pi, 19 if k else 9); o.append(tube(np.stack([cos(b) * r * cos(e), b * 0 + .55 + sin(e) * r * .98, sin(b) * r * cos(e)], 1), .040, W_, 3, caps=False))
    if k:
        for a0, e0, w in ((3.6, .35, .16), (3.75, .35, .05), (5.1, .55, .14), (5.55, .40, .05), (4.4, .90, .12)): u = np.linspace(0, .42, 5); o.append(sheet(np.stack([np.stack([cos(a0 + u * .5 + s * w * .5) * cos(e0 + u) * r * 1.005, .55 + sin(e0 + u) * r * .985, sin(a0 + u * .5 + s * w * .5) * cos(e0 + u) * r * 1.005], 1) for s in (-1, 1)], 1), (.62, .78, .92), 'plain', glow=.22, gloss=.8))
    for i, (x, z, h, w, pal) in enumerate(((-.9, .3, 1.75, .95, ((.18, .40, .10), (.55, .80, .26))), (1.05, .5, 1.45, .80, ((.62, .24, .40), (.98, .70, .80))), (.1, -1.0, .95, .62, ((.20, .42, .12), (.64, .84, .30))))):
        o.append(tube([(x, .4, z), (x + .05, h * .6 + .4, z), (x, h + .5, z)], [.12, .09, .06], (.46, .32, .22), 4 if lo else 6, 'bark', caps=False)); m = 9 if lo else 46; d = unit(q.normal(size=(m, 3))); C = A((x, h + .75, z)) + d * w * q.uniform(.55, 1, (m, 1)) * A((1, .8, 1)); o.append(cards(C, d, (.95 if lo else .52) * q.uniform(.8, 1.2, m), mix(np.broadcast_to(V(*pal[0]), (m, 3)), V(*pal[1]), np.clip(.5 + .5 * d[:, 1] + q.uniform(-.2, .2, m), 0, 1)), 'broad' if i != 1 else 'blossom', i, puff=(x, h + .6, z), up=.3, sway=.02))
    if k:
        a = q.uniform(0, 2 * pi, 34); d = q.uniform(1.4, 2.7, 34); o.append(leaflets(np.stack([cos(a) * d, a * 0 + .47, sin(a) * d], 1), np.stack([q.normal(size=34) * .3, a * 0 + 1, q.normal(size=34) * .3], 1), np.stack([cos(a), a * 0 + .4, sin(a)], 1), .52, .09, (.20, .40, .12), (.58, .80, .28), seed=4)); F_ = [(.98, .40, .34), (1.0, .80, .34), (.98, .90, .84), (.86, .52, .92)]; o += [blob((.10, .08, .10), F_[i % 4], (cos(b) * e, .84 + .14 * (i % 3), sin(b) * e), 0, glow=.12) for i, (b, e) in enumerate(zip(np.arange(16) * 2.4, q.uniform(1.6, 2.7, 16)))]
        o += [rod((0, .55 + r * .97, 0), (0, 2.95, 0), .018, DARK, 3), blob((.18, .16, .18), LIT, (0, 2.85, 0), 1, glow=.95), blob((.22, .22, .22), BRASS, (0, .60 + r * .98, 0), 1, gloss=.8)]
    return dict(mesh=join(*o), meta=meta(leafy=1, aofar=3.0, halo=[warm(0, 2.6, 0, 5.0, .55)]))
def dish(lo=False):
    """a large ear that listens to the stars"""
    k = 0 if lo else 1; n = 24 if k else 9; r = 2.7; o = [dusty(shell([(1.45, -.12, WHITE), (1.40, .30, ORANGE), (1.35, .46, WHITE), (.72, .62, WHITE), (.60, 2.3, STEEL), (.80, 2.4, WHITE), (.78, 2.75), (0, 2.8)], 13 if k else 7, gloss=.25), .2, .5, .3)]
    a = np.linspace(0, 1, 6 if k else 3); D = [(max(.02, x) * r, x ** 2 * .95, WHITE) for x in a]; b = join(shell(D, n, ribs=8 if k else 0, gloss=.3), shell([(r, .95, ORANGE), (r * 1.03, 1.0, ORANGE), (r * .98, 1.02)] + [(max(0, x) * r * .97, x ** 2 * .95 + .05, (.86, .87, .90)) for x in a[::-1]], n), *([rod((cos(t) * r * .92, .84, sin(t) * r * .92), (0, 2.25, 0), .030, STEEL, 4) for t in np.arange(3) * 2.094 + .5] + [metal(shell([(.10, 2.05), (.22, 2.18), (.20, 2.42), (0, 2.5)], 9)), blob(.09, (1.0, .35, .15), (0, 2.56, 0), 0, glow=.95)] if k else [rod((0, 0, 0), (0, 2.3, 0), .06, STEEL, 3)])); o.append(lay(b, (0, 3.05, -.10), unit(A((.22, .80, -.62)))))
    if k: o += [metal(bx(.30, 1.0, .5, STEEL, .04, at=(x, 2.55, .0)), STEEL, .45, .5) for x in (-.62, .62)] + [porthole(.24, (0, 1.45, -.665), (0, .06, -1), 11, bars=False), crate(.80, .55, .70, ORANGE, seed=3).turn(0, 24, 0).move(1.9, 0, -.8), bulb(.09, (-1.1, .52, -.72), (0, 1, 0), (.45, .95, 1.0), STEEL, 7)]
    return dict(mesh=join(*o), meta=meta(aofar=3.0, halo=[warm(0, 1.45, -.95, 1.8, .6)]))
# ---------- high over the road (the road runs along X here)
def tubeway(lo=False):
    """a white corridor from tower to tower, warm light in its windows"""
    k = 0 if lo else 1; o, hl = [], []; Z = 6.9
    for s in (-1, 1): o += [shell([(1.25, -.2, DARK), (1.25, .2, ORANGE), (1.10, .45, WHITE), (.95, 2.2, WHITE), (.92, 4.6, STEEL), (1.30, 4.85, WHITE), (1.34, 6.5, ORANGE), (1.25, 6.75, ORANGE), (.95, 7.2, ORANGE), (.4, 7.5, ORANGE), (0, 7.55)], 15 if k else 7, ribs=10 if k else 0, gloss=.3).move(0, 0, s * Z)]
    y, r = 5.65, .82; t = np.arange(13 if k else 7) / (12 if k else 6) * 2 * pi; zs = np.linspace(-Z + 1.1, Z - 1.1, 9 if k else 3); P = np.stack([np.stack([cos(t) * r, y + sin(t) * r * .92, t * 0 + z], 1) for z in zs]); o.append(facing(fields(P, A([[ORANGE if (k and i in (0, 7)) else WHITE] * (len(t) - 1) for i in range(len(zs) - 1)]), gloss=.3), (0, y, 0)))
    for x in (-1, 1): o += [porthole(.36, (x * r * .985, y + .05, z), (x, 0, 0), 11 if k else 6, bars=bool(k), c=LIT) for z in ((-3.6, -1.8, 0, 1.8, 3.6) if k else (-3, 0, 3))]
    if k:
        o += [torus(r * 1.04, .06, STEEL, 13, 4).turn(90, 0, 0).move(0, y, z) for z in (-4.5, -2.7, 2.7, 4.5)] + [bulb(.11, (0, y - r * .90, z), (0, -1, 0), (.45, .95, 1.0), STEEL, 7) for z in (-2.7, 0, 2.7)] + [porthole(.30, (x * 1.0, 3.2, s * Z), (x, 0, 0), 10, bars=False) for s in (-1, 1) for x in (-1, 1)] + [rod((0, 7.5, s * Z), (0, 9.0, s * Z), .03, STEEL, 4) for s in (-1, 1)] + [blob(.10, (1.0, .35, .15), (0, 9.05, s * Z), 0, glow=.95) for s in (-1, 1)]
    hl = [warm(x * 1.05, y, z, 2.0, .55) for x in (-1,) for z in (-3.6, 0, 3.6)] + [warm(1.05, y, z, 2.0, .55) for z in (-1.8, 1.8)] + [cool(0, y - 1.0, 0, 2.0, .4)]; return dict(mesh=join(*o), meta=meta(aofar=3.0, halo=hl))
def rings(lo=False):
    """a hoop of light over the road"""
    k = 0 if lo else 1; R0 = 6.35; y = .6; a = np.linspace(-.12, pi + .12, 25 if k else 10); o, hl = [], []; L = np.stack([a * 0, y + sin(a) * R0, cos(a) * R0], 1); w, h = .34, .22
    q = lambda e, x: np.stack([a * 0 + x, y + sin(a) * (R0 + e), cos(a) * (R0 + e)], 1); P = A([q(-h, -w), q(h, -w), q(h * 1.3, 0), q(h, w), q(-h, w), q(-h * .8, 0), q(-h, -w)]); C = A([[ORANGE if (j // 2) % 3 == 0 and i in (0, 3) else (WHITE if i < 4 else STEEL) for j in range(len(a) - 1)] for i in range(6)]); o.append(facing(fields(P, C, gloss=.3), (0, y + R0 * .6, 0)) if 0 else fields(P, C, gloss=.3))
    for x in (-w - .02, w + .02): o.append(plain(tube(np.stack([a * 0 + x, y + sin(a) * (R0 - h * .35), cos(a) * (R0 - h * .35)], 1), .050, (.45, .95, 1.0), 4 if k else 3, caps=False, glow=.95)))
    for s in (-1, 1): o += [dusty(bx(1.3, .8, 1.0, WHITE, .08, at=(0, -.1, s * (R0 + .02))), .3, .5, .3), box(1.31, .12, 1.01, ORANGE, 0, at=(0, .42, s * (R0 + .02)))]
    hl = [cool(-.4, y + sin(b) * R0 * .96, cos(b) * R0 * .96, 2.0, .42) for b in (.5, 1.15, pi / 2 + .42, 2.64)]; return dict(mesh=join(*o), meta=meta(halo=hl))
# ---------- in the sky
def sat():
    o = [bx(.62, .80, .62, (.94, .72, .30), .05, 'plain', (0, -.4, 0), gloss=.8), metal(shell([(.10, .40), (.36, .52), (.50, .70), (.48, .71), (.30, .55), (0, .46)], 12), WHITE, .7, .3), rod((0, .46, 0), (0, .88, 0), .015, STEEL, 3), blob(.05, (1.0, .35, .15), (0, .90, 0), 0, glow=.95)]
    for s in (-1, 1): o += [rod((s * .3, 0, 0), (s * .7, 0, 0), .03, STEEL, 4), bx(1.62, .04, .80, (.86, .87, .90), .01, at=(s * 1.50, -.02, 0)), cells(1.52, .72, 5, 2, .03, 2).move(s * 1.50, .028, 0), cells(1.52, .72, 5, 2, .03, 4).turn(180, 0, 0).move(s * 1.50, -.030, 0)]
    return dict(mesh=join(*o).turn(24, 0, 14), meta=meta(ground=False, noshade=1))
def ufo():
    """a small friendly saucer, a bear cub's round eyes behind the glass"""
    b = np.arange(10) / 10 * 2 * pi; o = [shell([(0, -.42, STEEL), (.34, -.38, (.45, .95, 1.0)), (.50, -.26, TEAL), (1.10, -.05, ORANGE), (1.28, .05, ORANGE), (1.20, .13, WHITE), (.66, .30, WHITE), (.60, .32)], 20, gloss=.5), plain(shell([(.60, .32, (.56, .86, .96)), (.56, .60, (.62, .90, .98)), (.38, .84, (.80, .97, 1.0)), (0, .94)], 14, glow=.30, gloss=1))] + [plain(blob((.075, .055, .075), (LIT, (.45, .95, 1.0))[i % 2], (cos(t) * 1.06, .16, sin(t) * 1.06), 0, glow=.95)) for i, t in enumerate(b)]
    o += [x for s in (-1, 1) for x in (lay(plain(shell([(.10, 0, (.10, .12, .18)), (.07, .03), (0, .04)], 9, gloss=1)), (s * .20, .60, -.52), (s * .30, .15, -1)), blob((.13, .13, .08), WHITE, (s * .30, .98, -.02), 1), rod((s * .22, .80, 0), (s * .30, .96, -.02), .02, STEEL, 3))]; return dict(mesh=join(*o), meta=meta(ground=False, noshade=1, halo=[cool(0, -.55, 0, 2.6, .5)]))
def comet():
    q = R(2); c = moonrock((.42, .40, .42), 61, 130, 2, ROCK2, allround=True); c.v -= (c.v.max(0) + c.v.min(0)) / 2; a = np.linspace(0, 1, 5); o = [c]
    for i in range(7): t = q.uniform(0, 6.28); d = A((cos(t), sin(t))) * .30; L = q.uniform(2.0, 4.2); o.append(plain(tube(np.stack([d[0] * (1 - a * .4), d[1] * (1 - a * .4) + a * .4, .1 + a * L], 1), np.linspace(.10, .004, 5), mixc((.50, .95, 1.0), (1.0, .85, .55), i % 2 * .7), 4, caps=False, glow=.85)))
    return dict(mesh=join(*o), meta=meta(ground=False, noshade=1, halo=[cool(0, 0, .3, 2.6, .6)]))
PROPS = dict(rock0=rock0, rock1=rock1, rock2=rock2, rock3=rock3, block0=block0, block1=block1, block2=block2, block3=far(block3), wall0=wall0, wall1=wall1, wall2=wall2, wall3=wall3, rail=rail, log0=log0, log1=log1, bush0=bush0, bush1=bush1,
    pot0=pot0, pot1=pot1, pot2=pot2, pot3=pot3, roller=roller, roller2=roller2, robot=robot, kidbot=kidbot, swing=swing, swing1=swing1, frame=far(frame), ramp=ramp, deck_a=deck_a, deck_m=deck_m, deck_b=deck_b, raft=raft, arch=far(arch),
    crysA=far(crysA), crysB=far(crysB), downA=far(downA), downB=far(downB), boulder=far(boulder), spire=far(spire), lamp=far(lamp), beacon=beacon, flag=flag, solar=far(solar), mast=far(mast), stones=stones, shards=shards, buds=buds,
    rocket=far(rocket), habitat=far(habitat), green=far(green), dish=far(dish), tubeway=far(tubeway), rings=far(rings), sat=sat, ufo=ufo, comet=comet)
PROPS = {k: packed(f) for k, f in PROPS.items()}
