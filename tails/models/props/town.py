"""Water town: white houses with black roofs along a canal, peach blossom and willows, red lanterns, a moon bridge, a pavilion, a pagoda, black-awning boats."""
from propkit import *
R = np.random.default_rng; sin, cos, pi, A = np.sin, np.cos, np.pi, np.array
WHITE = (.97, .955, .92); TILE = (.245, .27, .325); TILE2 = (.345, .375, .435); TILED = (.17, .185, .225); RW = (.52, .225, .15); RW2 = (.38, .165, .12); RWL = (.68, .36, .23); OAK = (.70, .50, .32); STONE = (.83, .805, .735); STONE2 = (.60, .62, .625); LANT = (.91, .11, .075); HOT = (1.0, .38, .10); GOLD = (.97, .74, .26); PAPER = (.99, .81, .48); CREAM = (.95, .91, .82)
INDIGO = (.15, .25, .50); BLUE = (.16, .29, .63); CELA = (.52, .74, .64); MOSS = (.42, .55, .20); BAM = (.53, .67, .26); BAM2 = (.77, .77, .43); STRAW = (.88, .75, .47); PINK = (.96, .56, .67); PLUM = (.84, .20, .38); ORANGE = (.97, .50, .11); CLAY = (.66, .38, .22); GLAZE = (.45, .245, .145); INK = (.16, .16, .19)
# ---------- helpers
def unit(a): a = np.asarray(a, float); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def tone(c, k): return tuple(np.clip(A(c, float) * k, 0, .95))
def line(pts, n=12):
    """a smooth line of n points through pts"""
    p = A(pts, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 1, n); i = np.minimum(t.astype(int), len(p) - 2); u = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (-a + 3 * b - 3 * c + d) * u ** 3)
def gridn(P):
    """normals of a grid of points: (down the rows) x (across the columns); a grid that closes to a ring has no seam"""
    w = P.shape[1] > 3 and np.allclose(P[:, 0], P[:, -1], atol=1e-5); Q = np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1) if w else P; N = np.cross(np.gradient(Q, axis=0), np.gradient(Q, axis=1)); N = N[:, 1:-1] if w else N; l = np.linalg.norm(N, axis=2).max(1); N = unit(N)
    for r in np.where(l < 1e-7)[0]: N[r] = unit(N[r + 1 if r == 0 else r - 1].mean(0))
    return N
def fine(m, k=2.3): m.uv = m.uv * k; return m
def _uv(P): L = lambda q: np.concatenate([[0], np.cumsum(q)]); U, W = L(np.linalg.norm(P[1:] - P[:-1], axis=2).mean(1)), L(np.linalg.norm(P[:, 1:] - P[:, :-1], axis=2).mean(0)); return np.stack(np.meshgrid(W, U), 2)
def sheet(P, c=(.8, .8, .8), mat='plain', nn=None, **k):
    """a surface through rows x columns of points; its front looks along (down the rows) x (across the columns). nn='flat': edges stay sharp"""
    P = A(P, float); m, n = P.shape[:2]; i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).reshape(-1); f = np.concatenate([np.stack([i, i + n, i + n + 1], 1), np.stack([i, i + n + 1, i + 1], 1)]); p = P.reshape(-1, 3); f = f[np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-8]
    N = None if isinstance(nn, str) else (gridn(P) if nn is None else np.broadcast_to(nn, P.shape)).reshape(-1, 3); c = np.asarray(c, F); return Mesh(p, f, c.reshape(-1, 3) if c.ndim > 1 else c, mat, _uv(P).reshape(-1, 2) * (2.3 if mat == 'cloth' else 1), N, sharp=k.pop('sharp', 30), **k)
def tiles(P, C, mat='plain', nn=None, **k):
    """like sheet, but every field between the points has its own flat colour C[row, column]"""
    P = A(P, float); m, n = P.shape[:2]; C = np.broadcast_to(A(C, float), (m - 1, n - 1, 3)); N = gridn(P) if nn is None else np.broadcast_to(nn, P.shape); T = _uv(P); q = lambda x: np.stack([x[:-1, :-1], x[1:, :-1], x[1:, 1:], x[:-1, 1:]], 2).reshape(-1, x.shape[2]); p = q(P); i = np.arange(len(p) // 4)[:, None] * 4; f = np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]); f = f[np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-8]
    return Mesh(p, f, np.repeat(C.reshape(-1, 3), 4, 0), mat, q(T) * (2.3 if mat == 'cloth' else 1), q(N), **k)
def rows_(cols, n): return A([cols[i % len(cols)] for i in range(n)], float)
def bands(prof, cols, n=16, mat='plain', **k):
    """turned on a wheel (bottom to top), with one flat colour for every step of the outline"""
    p = A(prof, float); a = np.linspace(0, 2 * pi, n + 1); return tiles(np.stack([cos(a) * p[:, :1], np.repeat(p[:, 1:2], n + 1, 1), sin(a) * p[:, :1]], 2), rows_(cols, len(p) - 1)[:, None], mat, **k)
def beam(a, b, w, h, c=RW, mat='wood', bevel=.0, **k):
    """a straight timber from a to b, w wide, h thick"""
    a, b = V(*a), V(*b); d = b - a; T = S.frame(d); m = box(w, float(ln(d)), h, c, bevel, mat, grain='y', **k); m.v = (m.v @ np.stack([T[:, 0], T[:, 2], np.cross(T[:, 0], T[:, 2])], 1).T + a).astype(F); return m
def rope(pts, r=.028, n=0, c=STRAW, k=5): return tube(line(pts, n) if n else pts, r, c, k, 'cloth')
def lay(m, at, n, spin=0):
    """lays a flat shape (made on y = 0) onto a surface that looks along n"""
    m.solid(); m.turn(0, spin, 0); f = S.frame(n); M = np.stack([f[:, 0], f[:, 2], -f[:, 1]], 1); m.v = (m.v @ M.T + V(*at)).astype(F); m.nn = (m.nn @ M.T).astype(F); return m
def dome(r, at, n, c, k=6, up=.6, **o): return lay(lathe([(r, 0), (r * .72, r * up * .7), (0, r * up)], c, k, **o), at, unit(A(n, float)))
def back(m): return m.copy().turn(0, 180, 0)
def rect(x0, x1, y0, y1, z=0, c=WHITE, mat='plain', **k): return sheet([[(x0, y0, z), (x1, y0, z)], [(x0, y1, z), (x1, y1, z)]], c, mat, nn=(0, 0, -1), **k)
def bar(a, b, w, z=0, c=RW, mat='plain', **k):
    """a flat bar from a to b (x, y) that looks to -Z"""
    a, b = A(a, float), A(b, float); d = unit(b - a); e = A((d[1], -d[0])) * w / 2; q = lambda p: (p[0], p[1], z); return sheet([[q(a - e), q(a + e)], [q(b - e), q(b + e)]], c, mat, nn=(0, 0, -1), **k)
def quad4(w, h, y=0, x=0): return [(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)]
def ngon(n, r, x=0, y=0, ph=0): a = np.arange(n) / n * 2 * pi + ph; return np.stack([x + cos(a) * r, y + sin(a) * r], 1)
def hoop(P2, t, d, c, mat='wood', z=0, **k):
    """a frame along a closed outline (x, y), t wide, d deep; looks to -Z"""
    p = A(P2, float); ce = (p.max(0) + p.min(0)) / 2; s = (p.max(0) - p.min(0)) / 2; q = ce + (p - ce) * (1 - t / s); p, q = [np.concatenate([x, x[:1]]) for x in (p, q)]; l = lambda a, zz: np.concatenate([a, np.full((len(a), 1), zz)], 1); return sheet([l(p, z), l(p, z - d), l(q, z - d), l(q, z)], c, mat, nn='flat', **k)
def disc(P2, z, c, mat='plain', **k): p = A(P2, float); n = len(p); v = np.concatenate([p, [p.mean(0)]]); v = np.concatenate([v, np.full((n + 1, 1), z)], 1); return Mesh(v, [((i + 1) % n, i, n) for i in range(n)], c, mat, v[:, :2], nn=[(0, 0, -1)] * (n + 1), **k)
def tag(s, c=LANT, c2=GOLD):
    """a square of red paper with a gold edge, lying on y = 0 (no words on it, only a little flower)"""
    q = lambda r, y, c: Mesh([(r, y, 0), (0, y, r), (-r, y, 0), (0, y, -r)], [(0, 2, 1), (0, 3, 2)], c, nn=[(0, 1, 0)] * 4); return join(q(s, 0, c2), q(s * .84, .004, c), *[q(s * .16, .008, c2).move(cos(a) * s * .24, 0, sin(a) * s * .24) for a in np.arange(5) / 5 * 2 * pi])
def flower(r, c, core=GOLD, n=5, tilt=.25, k=1):
    """a small open flower that looks up"""
    v, f, C = [], [], []
    for i in range(n): a = i / n * 2 * pi; d = A((cos(a), 0, sin(a))); p = A((-sin(a), 0, cos(a))); j = len(v); v += [d * r * .10, d * r * .68 + p * r * .42 + (0, r * tilt * .7, 0), d * r * 1.02 + (0, r * tilt, 0), d * r * .68 - p * r * .42 + (0, r * tilt * .7, 0)]; f += [(j, j + 1, j + 2), (j, j + 2, j + 3)]; C += [tone(c, .72), c, tone(c, 1.08), c]
    return join(Mesh(v, f, A(C), nn=np.tile(V(0, 1, 0), (len(v), 1)), leaf=.8), *([lathe([(r * .26, r * .03), (0, r * .20)], core, 5, sharp=80)] if k else []))
def flowers(P, N, r, cols, seed=0, **k): q = R(seed); return join(*[lay(flower(r * q.uniform(.8, 1.2), cols[i % len(cols)], **k), p, unit(n), q.uniform(0, 360)) for i, (p, n) in enumerate(zip(P, N))])
def foliage(n, c, r, size, cin, cout, seed=0, aspect=1.8, up=.4, sway=.12, half=True):
    """leaves all over a soft ball at c with radius r (x, y, z)"""
    q = R(seed); d = unit(q.normal(size=(n, 3))); d[:, 1] = np.abs(d[:, 1]) if half else d[:, 1]; t = q.uniform(.72, 1.02, n)[:, None]; P = A(c) + d * A(r) * t; k = np.clip((t[:, 0] - .72) * 1.6 + .5 * (d[:, 1] * .5 + .5), 0, 1); o = leaves(P, d + q.normal(size=(n, 3)) * .5 + A((0, up, 0)), size * q.uniform(.75, 1.25, n), mix(np.broadcast_to(V(*cin), (n, 3)), V(*cout), k) * q.uniform(.9, 1.1, (n, 1)), seed, puff=tuple(A(c) - (0, r[1] * .4, 0)), aspect=aspect, sway=sway); o.ao = np.repeat(np.clip(.5 + .5 * k, 0, 1), 4).astype(F); return o
def mossy(m, seed=0, a=.45, b=.9, n=40, size=.09, c=MOSS):
    """moss on everything that looks up"""
    m.solid(); t = smooth(a, b, m.nn[:, 1] + (fbm(m.v * 4, 3, seed) - .5) * .9); m.c = mix(m.c, V(*c), t * .85); q = R(seed); i = np.where((t > .6) & (m.v[:, 1] > .05))[0]
    if not len(i) or not n: return m
    i = q.choice(i, n, replace=len(i) < n); return join(m, leaves(m.v[i] + q.normal(size=(n, 3)) * .02 * V(1, 0, 1), m.nn[i], size, A([tone(c, 1.2)] * n) * q.uniform(.8, 1.2, (n, 1)), seed, puff=(0, -1, 0), sway=0))
def limewash(P, y0=0):
    """white plaster, grey-green with damp at the foot"""
    P = A(P, float); q = P.reshape(-1, 3).astype(F); k = fbm(q * V(1.7, .5, 1.7) + 3.1, 3, 4); t = smooth(y0 + .95, y0 - .05, q[:, 1] + (k - .5) * .8); c = mix(np.broadcast_to(V(*WHITE), q.shape) * (.97 + .05 * k)[:, None], V(.74, .765, .66), t * .55); return np.clip(c, 0, .95).reshape(P.shape)
def limebox(w, y0, y1, d, x=0, z=0, ys=(), c=None, mat='plain', top=True, foot=0):
    """four upright sides and a lid; without a colour it is a white wall"""
    a, b = w / 2, d / 2; P = A([[(x + p, y, z + q) for p, q in ((a, -b), (a, b), (-a, b), (-a, -b), (a, -b))] for y in (y0, *ys, y1)]); o = [sheet(P, limewash(P, foot) if c is None else c, mat, nn='flat')]
    if top: o.append(sheet([[(x - a, y1, z - b), (x + a, y1, z - b)], [(x - a, y1, z + b), (x + a, y1, z + b)]], WHITE if c is None else c, mat, nn=(0, 1, 0)))
    return join(*o)
def slope(H, L, n=5, k=1.35): t = np.linspace(0, 1, n); return np.stack([t * L, H * (1 - t) ** k], 1)
def eave(W, H, L, rib=.46, rows=5, lo=False, c=TILE, seed=0, under=RW2, nx=2):
    """one side of a tiled roof: from the ridge (z = 0, y = H) out to z = -L, y = 0; rows of round tiles run down it"""
    q = R(seed); p = slope(H, L, 3 if lo else rows); P = A([[(x, y, -z) for x in np.linspace(W / 2, -W / 2, nx)] for z, y in p]); C = A([[tone(c, .86 + .22 * i / len(p))] * nx for i in range(len(p))]); th = min(.10, L * .16); o = [sheet(P, C, 'brick'), sheet(P[-2:, ::-1] - A((0, th, 0)), under, 'wood'), sheet([P[-1], P[-1] - A((0, th, 0))], tone(TILE2, .8), nn=(0, 0, -1))]
    n = max(2, int(round(W / rib / (2 if lo else 1)))); r = rib * (.17 if not lo else .30); ps = p[[0, len(p) // 2, -1]] if len(p) > 2 else p
    for i in range(n):
        x = -W / 2 + W * (i + .5) / n; cc = tone(TILE2, q.uniform(.86, 1.12)); cc = tuple(mix(A(cc), A((.36, .44, .30)), .55)) if q.random() < .16 else cc; o.append(sheet([[(x + d, y + h, -z) for d, h in ((r, 0), (0, r * 1.15), (-r, 0))] for z, y in ps], cc, 'stone'))
        if not lo: o.append(disc(ngon(6, r * 1.15, x, r * .25), -L - .012, tone(TILE2, 1.12)))
    return join(*o)
def roof(W, H, L, rib=.46, rows=5, lo=False, c=TILE, ridge=.11, up=0, ends=False, seed=0, nx=2):
    """a saddle roof, its ridge along X at height H, eaves at z = +-L on y = 0. up = how far the ends of the ridge turn up"""
    o = [eave(W, H, L, rib, rows, lo, c, seed, nx=nx), back(eave(W, H, L, rib, rows, lo, c, seed + 1, nx=nx))]; w = W / 2
    if ridge: o.append(tube(line([(-w - up * .5, H + up, 0), (-w * .72, H + ridge * .4, 0), (0, H + ridge * .3, 0), (w * .72, H + ridge * .4, 0), (w + up * .5, H + up, 0)], 9 if up and not lo else 5) if up else [(-w, H + ridge * .4, 0), (w, H + ridge * .4, 0)], ridge, TILED, 6 if not lo else 4, 'stone', sharp=30))
    if ends:
        p = slope(H, L, 3 if lo else rows); pr = np.concatenate([np.stack([p[::-1, 0] * -1, p[::-1, 1]], 1), p[1:]])
        for s in (-1, 1): v = [(s * w, y, z) for z, y in pr] + [(s * w, 0, 0)]; n = len(pr); f = [(i, i + 1, n) if s < 0 else (i + 1, i, n) for i in range(n - 1)]; o.append(Mesh(v, f, tone(WHITE, .95), 'plaster', [(z, y) for _, y, z in v], nn=[(s, 0, 0)] * (n + 1)))
    return join(*o)
def tent(n, Rr, H, up, seg=3, rows=5, c=TILE, k=1.7, lo=False, hips=.05, under=RW2, hc=TILED):
    """a roof with n sides around a point, its corners turned up; its lower edge at y = 0"""
    seg = 1 if lo else seg; rows = 3 if lo else rows; m = n * seg; a = np.arange(m, -1, -1) / m * 2 * pi; w = 2 * pi / n; u = np.abs((a % w) / w * 2 - 1); u = np.where(np.isclose(a % w, 0) | np.isclose(a % w, w), 1, u); rr = Rr * cos(pi / n) / cos((1 - u) * 0 + (np.minimum(a % w, w - a % w) - w / 2)); t = np.linspace(.02, 1, rows)[:, None]; rad = t * rr * (1 + .07 * u ** 4 * t ** 2); y = H * (1 - t) ** k + up * u ** 3 * t ** 3; P = np.stack([cos(a) * rad, y, sin(a) * rad], 2)
    C = A([[tone(c, .84 + .20 * i / rows + .10 * x ** 6) for x in u] for i in range(rows)]); o = [sheet(P, C, 'brick', sharp=60), sheet(P[-2:, ::-1] - A((0, .07, 0)), under, 'wood'), sheet([P[-1], P[-1] - A((0, .08, 0))], tone(hc if hc != TILED else TILE2, .95), nn='flat')]
    if hips: o += [tube(P[:, i * seg] + A((0, hips * .7, 0)), np.linspace(hips, hips * 1.25, rows), hc, 4 if lo else 5, 'stone') for i in range(n)]
    return join(*o)
def lantern(r=.25, h=.44, q=1, cord=.14, tas=.24, c=LANT, glow=.85):
    """a red silk lantern that hangs from the origin. q: 0 far away, 1 small, 2 big"""
    n, m = ((5, 3), (8, 4), (14, 7))[q]; y1 = -cord - .04; t = np.linspace(.40, pi - .40, m)[:, None]; a = np.linspace(0, 2 * pi, n + 1); rr = r * sin(t) ** .72; y = y1 - h / 2 - h / 2 * cos(t) / cos(.40); hot = np.exp(-((t - 1.75) / .62) ** 2)[:, :, None]; C = (A(c) * (1 - hot * .72) + (A(HOT) if c[1] < .3 else A((1.0, .72, .26))) * hot * .72) * np.where(np.arange(n + 1) % 2 == 1, 1.0, .80)[None, :, None]; o = [sheet(np.stack([cos(a) * rr, y + 0 * a, sin(a) * rr], 2), C, glow=glow)]; yb = y1 - h; k = max(5, n // 2)
    if q == 0: return o[0]
    o += [lathe([(r * .46, y1 - .012), (r * .48, y1 + .03), (0, y1 + .05)], GOLD, k, sharp=40, glow=.25), lathe([(0, yb - .045), (r * .46, yb - .035), (r * .46, yb + .012)], GOLD, k, sharp=40, glow=.25), lathe([(0, yb - .06 - tas), (r * .24, yb - .04 - tas), (r * .13, yb - .10), (r * .10, yb - .04)], (.93, .50, .12), 5, 'straw', sway=.15), tube([[0, y1 + .04, 0], [0, 0, 0]], .012, (.80, .24, .14), 3, caps=False)]; return join(*o)
def warm(x, y, z, s=1.5, k=1.0): return (float(x), float(y), float(z), s, (1.0 * k, .36 * k, .085 * k))
def lattice(w, h, pat='grid', x=0, y=0, z=0, c=RW, paper=PAPER, glow=.5, nx=3, ny=4, t=.032, fr=.06, lo=False):
    """a wooden lattice window with lit paper behind it: stands on (x, y), looks to -Z"""
    o = [rect(x - w / 2, x + w / 2, y, y + h, z - .005, paper, glow=glow)]; X = lambda p: (x - w / 2 + w * p[0], y + h * p[1])
    if lo: return join(o[0], bar(X((.5, 0)), X((.5, 1)), .09, z - .03, c), bar(X((0, .5)), X((1, .5)), .08, z - .03, c), *[bar(X(p), X(q), .10, z - .035, c) for p, q in (((0, 0), (1, 0)), ((0, 1), (1, 1)), ((0, 0), (0, 1)), ((1, 0), (1, 1)))])
    if pat == 'grid': b = [((u, 0), (u, 1)) for u in np.arange(1, nx) / nx] + [((0, v), (1, v)) for v in np.arange(1, ny) / ny]
    elif pat == 'step': b = [((.24, .20), (.76, .20)), ((.24, .80), (.76, .80)), ((.24, .20), (.24, .80)), ((.76, .20), (.76, .80)), ((.5, 0), (.5, .20)), ((.5, .80), (.5, 1)), ((0, .5), (.24, .5)), ((.76, .5), (1, .5)), ((.38, .36), (.62, .36)), ((.38, .64), (.62, .64)), ((.38, .20), (.38, .80)), ((.62, .20), (.62, .80))]
    else: b = [((0, .5), (.5, 1)), ((.5, 1), (1, .5)), ((1, .5), (.5, 0)), ((.5, 0), (0, .5)), ((.25, .5), (.5, .75)), ((.5, .75), (.75, .5)), ((.75, .5), (.5, .25)), ((.5, .25), (.25, .5)), ((.5, 0), (.5, 1)), ((0, .5), (1, .5))]
    return join(*o, hoop(quad4(w + .04, h + .04, y - .02, x), fr, .085, c, 'wood', z + .01), *[bar(X(p), X(q), t, z - .03, c) for p, q in b])
def doors(n, w, h, x=0, y=0, z=0, c=RW, glow=.42, lo=False):
    """n narrow door leaves side by side: wood below, lattice above"""
    o = [rect(x - n * w / 2, x + n * w / 2, y + h * .42, y + h, z - .005, PAPER, glow=glow), rect(x - n * w / 2, x + n * w / 2, y, y + h * .42, z - .005, tone(c, .82), 'wood')]
    if lo: return join(*o, *[bar((x - n * w / 2 + w * i, y), (x - n * w / 2 + w * i, y + h), .10, z - .03, c) for i in range(n + 1)], bar((x - n * w / 2, y + h * .72), (x + n * w / 2, y + h * .72), .07, z - .03, c), bar((x - n * w / 2, y + h * .42), (x + n * w / 2, y + h * .42), .10, z - .032, c))
    for i in range(n):
        cx = x - n * w / 2 + w * (i + .5); a = w / 2 - .05; o += [hoop(quad4(w * .985, h, y, cx), .055, .075, tone(c, 1 + .06 * (i % 2)), 'wood', z + .01), rect(cx - w * .27, cx + w * .27, y + h * .07, y + h * .33, z - .022, tone(c, 1.22), 'wood'), bar((cx - a, y + h * .42), (cx + a, y + h * .42), .08, z - .05, c)] + [bar(p, q_, .028, z - .03, c) for p, q_ in (((cx - w * .17, y + h * .44), (cx - w * .17, y + h * .97)), ((cx + w * .17, y + h * .44), (cx + w * .17, y + h * .97)), ((cx - a, y + h * .60), (cx + a, y + h * .60)), ((cx - a, y + h * .72), (cx + a, y + h * .72)), ((cx - a, y + h * .84), (cx + a, y + h * .84)))]
    return join(*o)
def jar(r, h, c=GLAZE, c2=CLAY, n=14, cloth=LANT, tags=(270,), s=.0, lip=1.0):
    """a wine jar: glaze above, bare clay below, its mouth tied up with red cloth"""
    p = [(.56, -.02), (.62, .03), (.88, .28), (.96, .42), (1.0, .57), (.94, .74), (.76, .87), (.56, .93)]; C = [c2, c2, tone(c2, 1.08), c, tone(c, 1.12), tone(c, 1.05), c]; o = [bands([(a * r, b * h) for a, b in p], C, n, 'plaster', gloss=.45)]
    if cloth: o += [lathe([(r * .80, h * .86), (r * .62, h * .93), (r * .60, h * .98), (r * .40, h * 1.05), (0, h * 1.07)], cloth, n, 'cloth', sharp=60), lathe([(r * .60, h * .91), (r * .68, h * .937), (r * .60, h * .965)], GOLD, 8, 'cloth', sharp=80)]
    for g in tags: b = np.radians(g); o.append(lay(tag(s or r * .36), (cos(b) * r * 1.0, h * .54, sin(b) * r * 1.0), (cos(b), .02, sin(b)), 0))
    return join(*o)
# ---------- what lies in the way
def rock0():
    """a scholar's rock: pale stone, eaten full of holes by water, on a dark carved foot"""
    M = S.Model('r'); [M.add(S.ell(c, r), 'b', .10) for c, r in (((-.27, .30, .02), (.27, .34, .31)), ((.23, .27, .03), (.32, .29, .33)), ((-.24, .62, .0), (.20, .23, .21)), ((.30, .54, .05), (.19, .24, .19)), ((.02, .50, .12), (.24, .19, .16)), ((-.45, .22, -.08), (.15, .22, .20)), ((.47, .23, -.06), (.14, .20, .18)))]; H = [(-.01, .31, .125), (-.31, .53, .085), (.31, .42, .095), (.10, .66, .06), (-.40, .27, .070), (.48, .30, .05), (.20, .17, .06), (-.20, .74, .045)]; [M.cut(S.cone((x, y, -.7), (x * .7 + .05, y + .06, .7), r, r), .035) for x, y, r in H]; q = R(4); B = [(q.uniform(-.55, .55), q.uniform(.12, .8), -.34 + .10 * q.random(), q.uniform(.05, .09)) for _ in range(9)]; [M.cut(S.ball(b[:3], b[3]), .03) for b in B]
    def col(v, n): d = np.min([np.hypot(v[:, 0] - x, v[:, 1] - y) / r for x, y, r in H], 0); k = fbm(v * 5, 3, 2); c = mix(np.broadcast_to(V(.70, .70, .68), v.shape), V(.95, .925, .855), smooth(.25, .75, k * .6 + n[:, 1] * .3 + v[:, 1] * .2)); c = mix(c, V(.42, .47, .52), smooth(1.35, .95, d) * .75); return mix(c, V(*MOSS), smooth(.26, .08, v[:, 1] + (k - .5) * .3) * .8)
    q = R(3); P = A([(.46, .14, -.42), (.36, .20, -.47), (.54, .20, -.36), (.44, .27, -.43), (.30, .12, -.50)]); return dict(mesh=join(sdf(M, 980, .030, color=col, mat='stone').move(0, .06, 0), box(1.18, .13, .96, (.33, .30, .31), .035, 'stone', (0, -.03, 0)), foliage(26, (.43, .10, -.40), (.17, .15, .12), .13, (.16, .30, .10), (.46, .62, .22), 2), flowers(P, P - A((.43, .05, -.30)), .065, [PLUM, (.95, .36, .50)], 1), foliage(16, (-.44, .08, -.42), (.15, .10, .10), .12, (.22, .36, .10), (.56, .68, .26), 5)), meta=dict(two=1))
def rock1():
    """a boulder grown over with moss, small ferns and white flowers"""
    M = S.Model('m'); [M.add(S.ell(c, r), 'b', .10) for c, r in (((0, .28, 0), (.58, .42, .50)), ((-.26, .46, .05), (.30, .30, .34)), ((.30, .36, -.06), (.30, .30, .36)), ((.02, .20, -.26), (.40, .26, .26)))]
    def col(v, n): k = fbm(v * 4.5, 3, 6); c = mix(np.broadcast_to(V(.46, .48, .49), v.shape), V(.74, .74, .70), smooth(.3, .7, k)); return mix(c, mix(np.broadcast_to(V(.30, .45, .14), v.shape), V(.60, .72, .28), smooth(.3, .7, fbm(v * 9, 2, 3))), smooth(.05, .55, n[:, 1] + (k - .5) * 1.1 + (v[:, 1] - .4) * .4))
    m = sdf(M, 620, .035, color=col, mat='stone'); q = R(7); i = q.choice(np.where((m.nn[:, 1] > .35) & (m.v[:, 1] > .35))[0], 60); t = leaves(m.v[i], m.nn[i], .10, A([(.56, .70, .26)] * 60) * q.uniform(.8, 1.2, (60, 1)), 2, puff=(0, -1, 0), sway=0); j = q.choice(np.where((m.nn[:, 1] > .1) & (m.v[:, 2] < .1) & (m.v[:, 1] > .3))[0], 9); fern = join(*[leaves(A([(x + cos(a) * k * .05, y + .03 + .05 * k - .006 * k * k, z + sin(a) * k * .05) for k in range(5)]), A([(sin(a) * .2, 1, -cos(a) * .2)] * 5), .11, A([(.36, .56, .16)] * 5) * (.8 + .1 * np.arange(5))[:, None], int(a * 9), aspect=2.6, sway=.1) for x, y, z in ((-.46, .06, -.40), (.50, .05, -.34)) for a in np.arange(7) / 7 * 6.28]); return dict(mesh=join(m, t, flowers(m.v[j] + m.nn[j] * .02, m.nn[j] + (0, .3, -.3), .062, [(.96, .95, .90), (.97, .80, .86)], 4), fern), meta=dict(two=1))
def rock2():
    """a stone lantern: carved foot, a chamber with light in it, a roof with turned-up corners"""
    c = (.87, .84, .76); o = [lathe([(.56, -.04), (.56, .06), (.50, .09), (.30, .10), (.22, .14), (.22, .18), (.34, .215), (.50, .235), (.50, .285), (0, .29)], c, 6, 'stone', sharp=25), lathe([(.335, .28), (.335, .56)], tone(c, .96), 6, 'stone', sharp=25), tent(6, .62, .22, .085, 2, 4, tone(c, .95), 1.5, hips=.026, under=tone(c, .7), hc=tone(c, .86)).move(0, .555, 0), lathe([(.10, .74), (.10, .77), (.06, .78), (.075, .82), (.045, .86), (0, .88)], c, 8, 'stone', sharp=50)]; o = [mossy(join(*o), 3, 1.02, 1.42, 26, .07)]
    for i in range(6): o.append(join(rect(-.115, .115, .315, .525, -.296, (1.0, .74, .32), glow=.92), hoop(quad4(.27, .25, .295), .038, .026, tone(c, .82), 'stone', -.286), bar((0, .31), (0, .53), .022, -.302, tone(c, .8)), bar((-.12, .42), (.12, .42), .022, -.302, tone(c, .8))).turn(0, i * 60, 0))
    return dict(mesh=join(*o, foliage(22, (-.44, .03, -.36), (.16, .13, .12), .12, (.22, .36, .10), (.54, .68, .26), 3)), meta=dict(two=1))
def rock3():
    """a carved drum of stone, as it stands beside old gates, tied with a red silk ribbon"""
    c = (.88, .845, .765); y = .485; dr = lathe([(0, -.27), (.23, -.27), (.24, -.30), (.30, -.30), (.315, -.26), (.345, -.20), (.36, 0), (.345, .20), (.315, .26), (.30, .30), (.24, .30), (.23, .27), (0, .27)], c, 20, 'stone', sharp=35).turn(90, 0, 0).move(0, y, 0); o = [dr, box(1.20, .13, .98, tone(c, .84), .03, 'stone', (0, -.03, 0)), box(1.02, .08, .84, tone(c, .95), .02, 'stone', (0, .09, 0))]
    for s in (-1, 1): o += [tube(line([(s * .50, .16, z), (s * .47, .34, z), (s * .36, .32, z)], 5), [.10, .095, .07, .055, .03], tone(c, .97), 7, 'stone') for z in (-.20, .20)] + [box(.24, .20, .62, tone(c, .92), .04, 'stone', (s * .36, .15, 0))]
    pet = lambda r, w, h: Mesh([(0, 0, 0), (w, h, r * .55), (0, h * .4, r), (-w, h, r * .55)], [(0, 1, 2), (0, 2, 3)], tone(c, 1.07), 'stone', sharp=20)
    o += [lay(pet(.20, .055, .022), (0, y, -.272), (0, 0, -1), k * 45) for k in range(8)] + [lay(lathe([(.055, 0), (.04, .025), (0, .03)], c, 8, 'stone'), (0, y, -.275), (0, 0, -1))]
    rb = [tube([[cos(t) * .372, y + sin(t) * .372, 0] for t in np.linspace(-.35, pi + .35, 17)], .055, LANT, 5, 'cloth', squash=.3)]; w = lambda s: sheet([[(s * x, y + .37 + dy + h, -.06 + z) for h in (-.055 * k, .055 * k)] for x, dy, z, k in ((.02, .02, 0, .5), (.12, .09, -.03, 1.3), (.24, .10, -.02, 1.5), (.25, .02, .03, 1.2), (.10, -.01, .02, .6))], tone(LANT, 1.02), 'cloth'); rb += [w(-1), w(1), blob((.055, .05, .06), (.96, .24, .15), (0, y + .385, -.06), 0, mat='cloth')] + [sheet([[(s * (.05 + .30 * t ** .6) + s_ * .034, y + .37 - .36 * t ** 1.6, -.10 - .16 * t) for s_ in (-1, 1)] for t in (0, .3, .6, 1.0)], LANT, 'cloth') for s in (-1, 1)]
    return dict(mesh=join(*o, *rb), meta=dict(two=1))
def steamer(r, k, y, lid=True, c=(.89, .73, .45), buns=0):
    """k bamboo steamers one on the other"""
    o = []; h = .165
    for i in range(k): yy = y + i * h; t = tone(c, .95 + .06 * (i % 2)); o.append(bands([(r, yy), (r, yy + .036), (r * .965, yy + .042), (r * .965, yy + .124), (r, yy + .13), (r, yy + h), (r * .93, yy + h)], [tone(c, .72), tone(c, .60), t, tone(c, .74), tone(c, .78), tone(c, 1.05)], 15 if r > .35 else 12, 'cloth'))
    yy = y + k * h
    if lid: L = lathe([(r * 1.01, yy), (r * 1.01, yy + .05), (r * .90, yy + .085), (r * .5, yy + .15), (0, yy + .175)], c, 15, 'cloth', sharp=50); L.c = np.where((np.floor(L.v[:, 0:1] / .09) + np.floor(L.v[:, 2:3] / .09)) % 2 > 0, V(*tone(c, .86)), V(*tone(c, 1.06))).astype(F); o += [L, tube([[-.07, yy + .16, 0], [-.05, yy + .215, 0], [.05, yy + .215, 0], [.07, yy + .16, 0]], .016, tone(c, .6), 4)]
    else: o.append(lathe([(r * .93, yy - .05), (0, yy - .05)], (.80, .80, .60), 14, 'straw'))
    if buns: 
        for i in range(buns): a = i / (buns - 1) * 2 * pi if i else 0; d = r * .57 if i else 0; b = lathe([(.0, 0), (r * .27, .0), (r * .30, .05), (r * .22, .12), (0, .155)], (.95, .94, .90), 8, gloss=.15, sharp=80); b.c = np.where((np.arange(len(b.v)) % 2 == 0)[:, None] & (b.v[:, 1:2] > .10), V(.86, .83, .77), b.c).astype(F); o.append(b.move(cos(a) * d, yy - .045, sin(a) * d))
    return join(*o)
def block0():
    """a low table with bamboo steamers, white buns and a basket"""
    c = RW; o = [box(1.94, .10, 1.50, tone(c, 1.12), .03, 'wood', (0, .44, 0)), box(1.80, .14, 1.36, RW2, .0, 'wood', (0, .31, 0))] + [box(.17, .46, .17, RW, .02, 'wood', (sx * .84, -.03, sz * .62)) for sx in (-1, 1) for sz in (-1, 1)] + [beam((-.84, .14, sz * .62), (.84, .14, sz * .62), .08, .08, RW2) for sz in (-1, 1)] + [hoop(quad4(.46, .15, .30, x), .03, .02, RWL, 'wood', -.68) for x in (-.52, 0, .52)]
    o += [steamer(.43, 4, .54).move(-.46, 0, .10), steamer(.40, 2, .54, False, (.92, .78, .50), 6).move(.48, 0, -.16), steamer(.30, 3, .54, True, (.84, .66, .40)).move(.46, 0, .50).scale(1, 1, 1)]
    o += [lathe([(0, .55), (.13, .55), (.17, .63), (.16, .65), (.12, .58), (0, .57)], (.93, .93, .90), 10, gloss=.6, sharp=40).move(-.12, 0, -.56), lathe([(.11, .60), (0, .64)], (.62, .30, .14), 8).move(-.12, 0, -.56), lathe([(0, .54), (.14, .55), (.19, .64), (.155, .74), (.07, .78), (.05, .81), (0, .82)], CELA, 12, gloss=.8, sharp=60).move(-.74, 0, -.52), tube(line([(-.60, .64, -.56), (-.50, .68, -.60), (-.46, .76, -.62)], 4), [.035, .026, .022, .018], CELA, 5, gloss=.8), tube([[-.74 + cos(t) * .12, .75 + sin(t) * .15, -.52] for t in np.linspace(.3, pi - .3, 6)], .016, (.60, .42, .24), 4)]; return dict(mesh=join(*o), meta=dict(two=1))
def lotusleaf(r, c=(.36, .60, .32), n=10, cup=.12, seed=0):
    """a round leaf with a wavy edge, its middle at the origin"""
    q = R(seed); a = np.arange(n) / n * 2 * pi; v = [(0, -.02, 0)]; C = [tone(c, 1.35)]
    for t, y, k in ((.55, cup * .35, 1.06), (1.0, cup, .92)): v += [(cos(x) * r * t, y * r / .4 + (q.uniform(-.05, .05) * r if t == 1 else 0), sin(x) * r * t) for x in a]; C += [tone(c, k * (1.10 if i % 2 else .94)) for i in range(n)]
    f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [z for i in range(n) for p, u in [(1 + i, 1 + (i + 1) % n)] for z in ((p, u, u + n), (p, u + n, p + n))]; return Mesh(v, f, A(C), sharp=80, leaf=.55, gloss=.2)
def lotus(r=.22, c=(.97, .60, .70), n=8, open_=1.0, core=True, glow=0):
    """a lotus flower that looks up: two rounds of pointed petals"""
    o = []
    for k, (el, l, m, y) in enumerate(((22, 1.0, n, 0), (52, .88, n - 2, .02))):
        e = np.radians(el * (2 - open_))
        for i in range(m): a = (i + .5 * k) / m * 2 * pi; d = A((cos(a) * cos(e), sin(e), sin(a) * cos(e))); u = A((-cos(a) * sin(e), cos(e), -sin(a) * sin(e))); p = A((-sin(a), 0, cos(a))); L = r * l; o.append(Mesh([d * L * .08, d * L * .55 + p * L * .27 + u * L * .10, d * L + u * L * .16, d * L * .55 - p * L * .27 + u * L * .10], [(0, 1, 2), (0, 2, 3)], A([tone(c, 1.12), mix(A(c), A((.99, .90, .90)), .5), c, mix(A(c), A((.99, .90, .90)), .5)]), nn=[unit(u + (0, .5, 0))] * 4, leaf=.8, glow=glow))
    if core: o.append(lathe([(r * .10, r * .05), (r * .20, r * .28), (0, r * .30)], (.88, .80, .26), 7, sharp=50))
    return join(*o)
def block1():
    """a big glazed water vat with lotus growing in it"""
    pr = [(0, 0), (.60, 0), (.66, .04), (.84, .24), (.95, .50), (.97, .68), (.92, .80), (.93, .84), (1.0, .86), (1.0, .93), (.90, .94), (.88, .86)]; m = lathe(pr, GLAZE, 22, 'plaster', gloss=.6, sharp=50)
    def col(v, n): a = np.arctan2(v[:, 2], v[:, 0]); k = fbm(np.stack([cos(a) * 3, a * 0, sin(a) * 3], 1).astype(F), 3, 5); d = v[:, 1] - .30 - (k - .5) * .55; c = mix(np.broadcast_to(V(.40, .21, .12), v.shape), V(.10, .42, .46), smooth(-.04, .10, d)); c = mix(c, V(.30, .66, .62), smooth(.32, .60, d)); return np.where((v[:, 1:2] > .845), V(.93, .80, .50), c)
    m = m.paint(col); q = R(2); st = lambda x, z, X, Y, Z: tube(line([(x, .7, z), ((x + X) / 2 * .9, (Y + .8) / 2, (z + Z) / 2 * .9), (X, Y, Z)], 4), .017, (.42, .60, .28), 4, caps=False); o = [m.scale(1, 1, .86), lathe([(.90, .84), (.5, .845), (0, .845)], (.05, .20, .20), 18, gloss=1).scale(1, 1, .86)]
    for i, (x, y, z, r, tx, tz) in enumerate(((-.52, 1.10, -.36, .36, -16, -14), (.10, 1.02, -.50, .30, -26, 4), (.62, 1.16, -.10, .34, -12, 16), (-.20, 1.28, .28, .38, -8, -6), (.36, 1.34, .36, .32, -10, 10), (-.66, .98, .28, .28, 0, -20), (.62, .92, -.42, .26, -22, 14))): o += [lotusleaf(r, tone((.34, .60, .30), q.uniform(.88, 1.15)), 11, .10, i).turn(tx, q.uniform(0, 360), tz).move(x, y, z), st(x * .5, z * .5, x, y - .02, z)]
    for x, y, z, r, t in ((-.12, 1.36, -.22, .27, -26), (.44, 1.26, -.34, .20, -30)): o += [lotus(r).turn(t, 20, 6).move(x, y, z), st(x * .4, z * .4, x, y, z)]
    o += [lathe([(0, -.13), (.055, -.05), (.05, .03), (0, .12)], PINK, 7, leaf=.6, sharp=80).move(-.50, 1.30, .02), st(-.2, 0, -.50, 1.2, .02)]; return dict(mesh=join(*o), meta=dict(two=1))
def block2():
    """wine jars in a heap, tied up with red cloth"""
    o = [jar(.40, .74, tags=(268,), n=13).move(-.58, 0, -.30), jar(.42, .78, (.52, .29, .15), n=13, tags=(275,)).move(.20, 0, -.40), jar(.36, .68, (.36, .20, .13), n=11, tags=()).move(.72, 0, .16), jar(.41, .76, n=9, tags=()).move(-.22, 0, .40), jar(.38, .70, (.56, .33, .18), n=9, tags=()).move(-.76, 0, .42)]; o += [jar(.37, .68, (.48, .26, .14), n=13, tags=(268,)).move(-.20, .75, -.04), jar(.24, .42, (.60, .38, .20), n=10, tags=(262,), s=.10).move(.76, 0, -.52)]; b = rope([(-.98, .05, -.62), (-.6, .06, -.72), (-.2, .05, -.76), (.14, .06, -.80), (.40, .05, -.74)], .03, 9); lad = join(tube(line([(.34, .86, -.30), (.52, .98, -.36), (.76, 1.08, -.42)], 4), .022, OAK, 5, 'wood'), lathe([(0, 0), (.09, .01), (.12, .09), (.10, .09), (0, .03)], OAK, 9, 'wood').move(.30, .79, -.28)); return dict(mesh=join(*o, b, lad), meta=dict(two=1))
def roll(r, l, c, x=0, y=0, z=0, seed=0):
    """a roll of cloth that lies along X"""
    m = lathe([(r * .30, -l / 2 + .012), (r * .97, -l / 2), (r, -l / 2 + .02), (r, l / 2 - .02), (r * .97, l / 2), (r * .30, l / 2 - .012)], c, 11, 'cloth', sharp=50); m.uv *= 2.2; o = [m, lathe([(r * .32, -l / 2 - .05), (r * .32, -l / 2 + .05)], OAK, 6, 'wood'), lathe([(r * .32, l / 2 - .05), (r * .32, l / 2 + .05)], OAK, 6, 'wood')] + [lathe([(0, s * (l / 2 + .05)), (r * .32, s * (l / 2 + .05))][::-s], tone(OAK, .8), 6) for s in (-1, 1)]; return join(*o).turn(0, 0, 90).turn(seed * 40, 0, 0).move(x, y, z)
def wheel(r, w=.07, c=RW2, k=8, n=16): o = [lathe([(r * .88, -w), (r, -w), (r, w), (r * .88, w), (r * .88, -w)], c, n, 'wood', sharp=40), lathe([(0, -w * 1.7), (.09, -w * 1.7), (.10, 0), (.09, w * 1.7), (0, w * 1.7)], OAK, 8, 'wood', sharp=40)] + [box(.05, r * .92, .05, tone(c, 1.25), 0, 'wood', (0, 0, 0)).turn(90, 0, 0).turn(0, i / k * 360, 0) for i in range(k)]; return join(*o)
def block3():
    """a handcart full of rolls of cloth"""
    o = [box(1.56, .09, 1.46, OAK, .02, 'wood', (0, .50, .02)), box(1.60, .20, .06, RW, .015, 'wood', (0, .50, -.72)), box(1.60, .20, .06, RW, .015, 'wood', (0, .50, .76))] + [wheel(.46).turn(0, 0, 90).move(s * .90, .46, .08) for s in (-1, 1)] + [beam((s * .70, .46, .7), (s * .62, .30, -.90), .07, .07, OAK) for s in (-1, 1)] + [box(.09, .34, .09, RW2, 0, 'wood', (s * .60, -.02, -.56)) for s in (-1, 1)] + [beam((s * .74, .58, z), (s * .78, 1.10, z), .06, .06, RW) for s in (-1, 1) for z in (-.62, .62)] + [tube([[-.92, .46, .08], [.92, .46, .08]], .045, RW2, 6, 'wood')]
    C = [(.86, .16, .20), (.98, .80, .36), (.20, .50, .62), (.95, .90, .80), (.90, .42, .54), (.24, .32, .62), (.46, .68, .44), (.93, .52, .22), (.62, .24, .46)]; r = .195; k = 0
    for j, (n, y) in enumerate(((4, .785), (3, 1.10), (2, 1.40))):
        for i in range(n): o.append(roll(r, 1.42 - .05 * j, C[k], .015 * ((i * 7) % 3 - 1), y, (i - (n - 1) / 2) * .375 - .02, k)); k += 1
    a = np.radians(np.linspace(180, 98, 6)); L = [(-.812, .34), (-.806, .56)] + [(-.5825 + cos(b) * .222, .785 + sin(b) * .222) for b in a]; cl = [sheet([[(x, y, z) for x in (.06, .56)] for z, y in L], (.95, .92, .86), 'cloth'), sheet([[(x, y, -.815) for x in (.06, .56)] for y in (.34, .40)], (.86, .30, .30), 'cloth')] + [lay(flower(.055, (.86, .28, .30), GOLD, 5, .02, 0), (x, .50, -.818), (0, 0, -1), 18) for x in (.16, .31, .46)]; return dict(mesh=join(*o, *cl), meta=dict(two=1))
def coping(w, y, hw=.31, h=.17, rib=.27, ends=True): return roof(w, h, hw, rib, 2, ridge=.05, ends=ends).move(0, y, 0)
def wall0():
    """a low white wall with a tiled top and three shaped windows"""
    o = [limebox(3.8, -.06, .92, .30, ys=(.34,), foot=-.1), coping(3.8, .90), box(3.8, .15, .40, STONE2, 0, 'stone', (0, -.06, 0))]; W = (.93, .91, .87); z = -.152
    for x, n, r, y in ((-1.22, 6, .26, .50), (0, 8, .30, .51), (1.22, 6, .26, .50)):
        P = ngon(n, r, x, y, pi / n); o += [disc(P, z - .002, (.17, .24, .25)), hoop(P, .052, .05, TILE2, 'stone', z)]; I = ngon(n, r * .44, x, y, 0); O = ngon(n, r * .84, x, y, 0); o += [bar(I[i], I[(i + 1) % n], .034, z - .016, W) for i in range(n)] + [bar(I[i], O[i], .034, z - .016, W) for i in range(n)]
        if n == 8: o.append(lay(flower(r * .30, PINK, GOLD), (x, y, z - .02), (0, 0, -1)))
    q = R(2); P = np.stack([-1.9 + .62 * q.uniform(0, 1, 34) ** 1.5, q.uniform(.30, 1.12, 34), q.uniform(-.34, -.17, 34)], 1); o.append(leaves(P, A([(0, .3, -1)] * 34) + q.normal(size=(34, 3)) * .4, .13, A([(.40, .58, .20)] * 34) * q.uniform(.75, 1.25, (34, 1)), 3, puff=(-1.6, .6, .5), sway=.05)); j = A([(-1.72, 1.00, -.36), (-1.52, .80, -.24), (-1.80, .62, -.22), (-1.42, 1.10, -.30)]); o.append(flowers(j, A([(0, .5, -1)] * 4), .075, [(.98, .72, .26), ORANGE], 2)); return dict(mesh=join(*o), meta=dict(two=1))
def cane(p, q_, r, c=BAM2, n=5, nodes=(.36, .74)):
    """a piece of bamboo from p to q with its rings"""
    p, q_ = A(p, float), A(q_, float); t = [0]; k = [1.0]; L = np.linalg.norm(q_ - p); e = .022 / L
    for u in nodes: t += [u - e, u, u + e]; k += [1, 1.17, 1]
    t.append(1); k.append(1); m = tube([p + (q_ - p) * u for u in t], r * A(k), c, n, 'plaster', sharp=70, gloss=.3); d = A([0] + [0, 1, 0] * len(nodes) + [0]); m.c = m.c.copy(); i = np.arange((n + 1) * len(t)); m.c[i] = (m.c[i] * np.where(np.repeat(d, n + 1)[:, None] > 0, .66, 1)).astype(F); return m
def trumpet(r, c, c2=(.97, .93, .95)): return lathe([(r * .10, 0), (r * .36, r * .80), (r, r * 1.05)], c, 7, leaf=.7, sharp=80).paint(lambda v, n: mix(np.broadcast_to(V(*c2), v.shape), V(*c), smooth(r * .25, r * .8, np.hypot(v[:, 0], v[:, 2]))))
def wall1():
    """a bamboo fence with morning glory climbing on it"""
    q = R(5); o = []; n = 15
    for i in range(n): x = -1.9 + 3.8 * (i + .5) / n; h = 1.12 if i % 2 else 1.02; o.append(cane((x, -.06, .0), (x + q.uniform(-.02, .02), h + q.uniform(-.03, .03), .0), q.uniform(.058, .070), tone(BAM2 if i % 3 else BAM, q.uniform(.92, 1.08)), 5, (q.uniform(.40, .62),)))
    o += [cane((-1.9, y, -.10), (1.9, y, -.10), .048, tone(BAM2, .86), 5, (.13, .38, .62, .88)) for y in (.34, .84)] + [tube([[x, y - .06, -.15], [x, y + .06, -.15]], .03, (.60, .42, .22), 4, 'cloth') for x in (-1.52, -.76, 0, .76, 1.52) for y in (.34, .84)]
    v = [line([(-1.7, 0, -.16), (-1.45, .40, -.19), (-1.62, .76, -.18), (-1.1, .98, -.19), (-.5, .90, -.20), (0, 1.02, -.19), (.4, .84, -.2)], 24), line([(1.1, 0, -.16), (1.3, .40, -.19), (1.0, .70, -.19), (1.45, .95, -.19), (1.78, .80, -.18)], 18)]; o += [tube(p[::2], .013, (.36, .52, .20), 3, caps=False) for p in v]; P = np.concatenate([p + q.normal(size=p.shape) * A((.07, .06, .02)) for p in v] * 2); k = len(P); o.append(leaves(P, A([(0, .4, -1)] * k) + q.normal(size=(k, 3)) * .4, .15 * q.uniform(.8, 1.2, k), A([(.36, .56, .20)] * k) * q.uniform(.75, 1.25, (k, 1)), 6, aspect=1.25, puff=(0, .3, .8), sway=.06))
    for i, p in enumerate(np.concatenate([v[0][5::3], v[1][4::3]])): o.append(lay(trumpet(.105, [(.36, .40, .90), (.62, .36, .86), (.93, .44, .66)][i % 3]), p + (q.uniform(-.06, .06), q.uniform(-.04, .06), -.03), unit((q.uniform(-.4, .4), .25, -1))))
    return dict(mesh=join(*o), meta=dict(two=1))
def bud(r, h, c, y=0, n=8, mat='stone'): return lathe([(r * .75, y), (r * .95, y + h * .10), (r * .6, y + h * .18), (r, y + h * .42), (r * .9, y + h * .66), (r * .35, y + h * .92), (0, y + h)], c, n, mat, sharp=60)
def wall2():
    """a carved railing of dark red wood"""
    o = [box(3.8, .10, .20, RW, .02, 'wood', (0, .94, 0)), box(3.8, .075, .13, RW, .015, 'wood', (0, .70, 0)), box(3.8, .11, .17, RW2, .015, 'wood', (0, .06, 0))]
    for x in (-1.81, -.605, .605, 1.81): o += [box(.17, 1.02, .17, RW2, .025, 'wood', (x, -.05, 0)), bud(.075, .20, GOLD, .97, 7, 'plain').set(gloss=.5).move(x, 0, 0)]
    for cx in (-1.2075, 0, 1.2075):
        w = 1.02; B = [((-.5, .5), (-.18, .5)), ((.18, .5), (.5, .5)), ((-.18, .16), (.18, .16)), ((-.18, .84), (.18, .84)), ((-.18, .16), (-.18, .84)), ((.18, .16), (.18, .84)), ((-.34, 0), (-.34, 1)), ((.34, 0), (.34, 1)), ((0, 0), (0, .16)), ((0, .84), (0, 1))]; Y = lambda v: .17 + .53 * v; o += [beam((cx + a[0] * w, Y(a[1]), 0), (cx + b[0] * w, Y(b[1]), 0), .055, .05, RWL) for a, b in B]
        o += [lay(join(lathe([(.13, 0), (.115, .03), (0, .035)], GOLD, 10, gloss=.4), flower(.10, (.95, .30, .24), GOLD).move(0, .03, 0)), (cx, .435, -.03), (0, 0, -1))] + [beam((cx + u * w, .775, 0), (cx + u * w, .94, 0), .06, .06, RWL) for u in (-.3, -.1, .1, .3)]
    return dict(mesh=join(*o), meta=dict(two=1))
def potted(r, h, kind, c=0, seed=0, top=.5):
    """a flower pot with something in bloom"""
    q = R(seed); T = [[(.95, .94, .91), BLUE, (.95, .94, .91), BLUE], [CELA, tone(CELA, 1.15), CELA, tone(CELA, .8)], [(.72, .40, .25), (.80, .48, .31), (.72, .40, .25), (.62, .33, .20)], [(.93, .74, .30), (.97, .82, .42), (.93, .74, .30), (.80, .52, .16)]][c]; o = [bands([(r * .66, 0), (r * .74, h * .10), (r * .92, h * .55), (r * .96, h * .80), (r * 1.10, h * .84), (r * 1.10, h), (r * .90, h)], [T[3], T[1], T[0], T[1], T[2], T[2]], 10, 'plaster', gloss=.55), lathe([(r * .92, h * .90), (0, h * .92)], (.26, .19, .13), 6)]
    if kind == 'bloom': C = [[PLUM, (.95, .38, .52)], [(.98, .84, .86), PINK], [(.98, .80, .26), (.97, .62, .16)], [(.95, .93, .88), (.93, .88, .98)], [LANT, (.96, .30, .20)]][seed % 5]; R_ = (r * 1.25, top * .62, r * 1.2); o.append(foliage(30, (0, h + top * .22, 0), R_, .15, (.16, .32, .10), (.46, .64, .24), seed)); n = 13; d = unit(q.normal(size=(n, 3)) + A((0, .7, -.7))); d[:, 1] = np.abs(d[:, 1]); o.append(flowers(A((0, h + top * .22, 0)) + d * A(R_) * 1.02, d, .082, C, seed, k=0))
    else: a = q.uniform(0, 6.28, 13); L = top * q.uniform(.8, 1.15, 13); o.append(join(*[sheet([[(cos(b) * (.03 + k * l * t ** 1.7) - sin(b) * w * (1 - t ** 2), h + l * t * (1 - .35 * t * k), sin(b) * (.03 + k * l * t ** 1.7) + cos(b) * w * (1 - t ** 2)) for w in (-.016, .016)] for t in (0, .4, .75, 1)], tone((.34, .54, .22), q.uniform(.8, 1.2)), nn=(0, 1, 0), leaf=.8, sway=.1) for b, l, k in zip(a, L, q.uniform(.5, 1.0, 13))])); P = A([(cos(b) * .10, h + top * q.uniform(.75, 1.05), sin(b) * .10 - .05) for b in np.arange(5) * 1.3]); o.append(flowers(P, A([(0, .5, -1)] * 5), .07, [(.80, .62, .93), (.95, .90, .97)], seed))
    return join(*o)
def wall3():
    """pots with flowers on a long stone bench"""
    c = STONE; o = [box(3.8, .11, .54, c, .025, 'stone', (0, .40, 0))] + [box(.26, .42, .40, tone(c, .86), .02, 'stone', (x, -.02, 0)) for x in (-1.66, 0, 1.66)] + [box(3.8, .09, .30, tone(c, .78), 0, 'stone', (0, .08, .04))]
    for i, (x, r, h, k, cc, t) in enumerate(((-1.60, .20, .26, 'bloom', 0, .36), (-.98, .22, .20, 'bloom', 2, .40), (-.36, .18, .28, 'grass', 1, .38), (.28, .22, .22, 'bloom', 3, .40), (.92, .19, .28, 'bloom', 0, .36), (1.56, .21, .24, 'bloom', 1, .36))): o.append(potted(r, h, k, cc, i, t).move(x, .50, -.02))
    o += [jar(.17, .30, (.24, .44, .44), CLAY, 10, None, ()).move(-.80, 0, -.06), jar(.15, .26, (.70, .46, .22), CLAY, 10, None, ()).move(.94, 0, -.08)]; return dict(mesh=join(*o), meta=dict(two=1))
def rail():
    """a low railing of pale stone; it runs along the road"""
    c = STONE; o = [mossy(box(3.68, .15, .44, tone(c, .82), .02, 'stone', (0, -.04, 0)), 2, .7, 1.2, 16, .07), box(3.68, .12, .22, c, .035, 'stone', (0, .58, 0))]
    for x in (-1.72, 0, 1.72): o += [box(.22, .68, .26, tone(c, 1.04), .03, 'stone', (x, .0, 0)), bud(.105, .22, tone(c, 1.06), .66, 8).move(x, 0, 0)]
    for x in (-.86, .86):
        o += [box(1.50, .40, .12, tone(c, .93), .0, 'stone', (x, .12, 0))]
        for s in (-1, 1): f = [disc(ngon(12, .5, 0, 0) * A((1.02, .24)) + A((-s * x, .33)), -.064, tone(STONE2, .62), 'stone'), lay(flower(.13, tone(c, 1.12), c), (-s * x, .33, -.07), (0, 0, -1)), hoop(ngon(12, .5, 0, 0) * A((1.10, .28)) + A((-s * x, .33)), .035, .03, tone(c, 1.06), 'stone', -.06)]; o += [m if s < 0 else back(m) for m in [join(*f)]]
    return dict(mesh=join(*o), meta=dict(two=1))
def log0():
    """green bamboo poles, tied together"""
    q = R(3); r = .092; o = []; Y = [(-.19, .09), (0, .09), (.19, .09), (-.10, .25), (.09, .25), (0, .405)]
    for i, (z, y) in enumerate(Y):
        a, b = -1.62 + q.uniform(0, .05), 1.62 - q.uniform(0, .05); c = tone([BAM, (.44, .62, .22), (.66, .74, .32)][i % 3], q.uniform(.92, 1.1)); rr = r * q.uniform(.94, 1.04); o.append(cane((a, y, z), (b, y + q.uniform(-.01, .01), z), rr, c, 6, np.sort(q.uniform(-.05, .05, 4) + A((.14, .38, .62, .86)))))
        o += [lay(join(bands([(rr * .98, .003), (rr * .60, .004)], [(.93, .90, .70)], 6), lathe([(rr * .62, .003), (0, .002)], (.24, .22, .12), 6)), (x, y, z), (s, 0, 0)) for x, s in ((a, -1), (b, 1))]
    for x in (-1.05, .02, 1.08): t = np.linspace(0, 2 * pi, 12); o += [tube([[x + dx, .225 + .245 * sin(b) * (1 + .12 * (sin(b) < 0)), .275 * cos(b) * (1 - .40 * max(0, sin(b)))] for b in t], .036, STRAW, 4, 'cloth', caps=False) for dx in (0,)]
    P = A([(-1.3, .40, -.12), (-1.38, .46, -.06), (-1.24, .48, -.02), (1.36, .42, -.10), (1.42, .48, -.04)]); return dict(mesh=join(*o, leaves(P, A([(0, .5, -1)] * 5), .30, A([(.44, .66, .22)] * 5), 2, aspect=4.2, sway=.05)), meta=dict(two=1))
def log1():
    """the threshold of an old gate: a low carved stone beam, a red cloth tied around its middle"""
    c = (.90, .86, .775); o = [box(3.20, .30, .38, c, .035, 'stone', (0, .12, 0)), box(3.24, .06, .44, tone(c, .9), .015, 'stone', (0, .40, 0))] + [box(.46, .20, .60, tone(c, .84), .03, 'stone', (x, -.04, 0)) for x in (-1.28, 1.28)] + [box(.40, .47, .50, tone(c, 1.03), .04, 'stone', (x, .0, 0)) for x in (-1.40, 1.40)]
    for x in (-.88, -.50, .50, .88): o.append(lay(flower(.105, tone(c, 1.10), tone(c, .9), 6, .12), (x, .27, -.195), (0, 0, -1)))
    o += [disc(ngon(4, .13, x, .25, 0), -.254, tone(c, .74), 'stone') for x in (-1.40, 1.40)] + [bar((-1.12, y), (1.12, y), .022, -.192, tone(c, .68)) for y in (.155, .385)]
    o += [limebox(.42, .10, .475, .47, c=LANT, mat='cloth'), rect(-.20, -.17, .10, .475, -.238, GOLD), rect(.17, .20, .10, .475, -.238, GOLD), lay(flower(.12, GOLD, (.98, .92, .60), 5, .2), (0, .29, -.245), (0, 0, -1))]; return dict(mesh=join(*o), meta=dict(two=1))
def bush0():
    """a soft heap of fallen peach blossom with a few branches"""
    q = R(8); m = blob((.80, .72, .74), (.93, .60, .69), (0, .10, 0), 2, .13, 1.6, 3); m.v[:, 1] = np.maximum(m.v[:, 1], -.03); m = m.paint(lambda v, n: mix(np.broadcast_to(V(.80, .38, .50), v.shape), V(.97, .74, .80), smooth(.0, .7, v[:, 1] + (fbm(v * 6, 2, 3) - .5) * .6))); m.leaf += .5; n = 62; d = unit(q.normal(size=(n, 3))); d[:, 1] = np.abs(d[:, 1]) * .95 + .03; P = A((0, .08, 0)) + d * A((.80, .72, .74)); C = mix(np.broadcast_to(V(.93, .52, .63), (n, 3)), V(.99, .82, .86), smooth(.0, .9, d[:, 1])) * q.uniform(.92, 1.06, (n, 1)); ca = cards(P, d + q.normal(size=(n, 3)) * .25, .50 * q.uniform(.8, 1.2, n), C, 'blossom', 2, puff=(0, -.3, 0), sway=.06)
    br = [tube(line([p, (A(p) + A(e)) / 2 + (0, .10, 0), e], 5), [.035, .03, .024, .018, .010], (.36, .24, .20), 5, 'bark') for p, e in (((-.3, .5, -.2), (-.86, 1.02, -.30)), ((.2, .6, -.2), (.72, 1.10, -.22)), ((.1, .6, .2), (.10, 1.20, .30)))]; T = A([(-.86, 1.02, -.30), (-.62, .92, -.30), (.72, 1.10, -.22), (.52, 1.00, -.24), (.10, 1.20, .30)]); tw = cards(T, A([(0, .3, -1)] * 5), .34, A([(.98, .72, .79)] * 5), 'blossom', 3, sway=.1); k = 30; a = q.uniform(0, 6.28, k); rr = q.uniform(.74, 1.0, k); g = leaves(np.stack([cos(a) * rr, a * 0 + .02, sin(a) * rr], 1), np.stack([q.normal(size=k) * .2, a * 0 + 1, q.normal(size=k) * .2], 1), .13, A([(.97, .76, .82)] * k), 4, aspect=1.3, sway=0); return dict(mesh=join(m, ca, *br, tw, g), meta=dict(two=1, leafy=1))
def bush1():
    """fresh tea leaves in a heap on a flat basket, with white tea flowers"""
    q = R(4); tr = [bands([(0, .0), (.74, .0), (.86, .05), (.90, .16), (.86, .165), (.80, .08), (0, .07)], [tone(STRAW, .7), tone(STRAW, .8), STRAW, tone(STRAW, 1.08), STRAW, tone(STRAW, .8)], 20, 'cloth').scale(1, 1, .92)]; m = blob((.70, .54, .62), (.34, .48, .15), (0, .16, 0), 1, .06, 1.7, 6); m.v[:, 1] = np.maximum(m.v[:, 1], .06); m = m.paint(lambda v, n: mix(np.broadcast_to(V(.22, .36, .10), v.shape), V(.52, .66, .22), smooth(.1, .8, v[:, 1]))); n = 84; d = unit(q.normal(size=(n, 3))); d[:, 1] = np.abs(d[:, 1]) * .95 + .05; k = np.clip(d[:, 1] * .8 + q.uniform(-.1, .3, n), 0, 1); ca = cards(A((0, .12, 0)) + d * A((.76, .60, .68)), d + q.normal(size=(n, 3)) * .4, .42 * q.uniform(.8, 1.2, n), mix(np.broadcast_to(V(.24, .42, .11), (n, 3)), V(.72, .84, .36), k), 'broad', 5, puff=(0, -.3, 0), sway=.05); f = join(ca, foliage(80, (0, .14, 0), (.84, .70, .75), .20, (.30, .48, .12), (.76, .86, .40), 3, 2.6, .3, .04)); d = unit(q.normal(size=(9, 3)) + A((0, .6, -.8))); fl = flowers(A((0, .16, 0)) + d * A((.86, .72, .78)), d, .105, [(.96, .95, .91)], 3); sc = join(lathe([(.02, 0), (.12, .02), (.15, .10), (.13, .10), (0, .04)], tone(STRAW, .9), 9, 'cloth'), tube([[.10, .06, 0], [.34, .14, 0]], .022, OAK, 5, 'wood')).turn(10, 30, 16).move(-.20, .74, -.14); return dict(mesh=join(*tr, m, f, fl, sc), meta=dict(two=1, leafy=1))
def pot0():
    """a white vase with blue painting, a peach twig in it"""
    W, L = (.95, .945, .925), (.40, .54, .84); pr = [(.15, 0), (.172, .02), (.165, .05), (.20, .10), (.285, .22), (.325, .34), (.30, .44), (.225, .52), (.135, .575), (.105, .61), (.115, .66), (.155, .70)]; n = 18; m = bands(pr, [BLUE, W, L, W, W, W, W, BLUE, W, L, BLUE], n, 'plain', gloss=.8); up = lambda a, y, r, k: lay(k, (cos(a) * r, y, sin(a) * r), (cos(a), .12, sin(a)), 0); de = []
    for a in np.arange(4) / 4 * 2 * pi - pi / 2: de += [up(a, .335, .322, flower(.108, BLUE, (.95, .94, .90), 6, .06)), up(a + .42, .40, .305, flower(.052, L, W, 5, .06, 0)), up(a - .40, .27, .300, flower(.056, (.24, .38, .74), W, 5, .06, 0)), up(a + .30, .225, .283, leaves(A([(0, .004, 0)]), A([(0, 1, 0)]), .15, A([BLUE]), int(a * 3) + 9, aspect=3, sway=0)), up(a + .78, .335, .322, leaves(A([(0, .004, .03), (0, .004, -.03)]), A([(0, 1, 0)] * 2), .15, A([(.30, .44, .80)] * 2), int(a * 3) + 5, aspect=3, sway=0))]
    tw = [tube(line([(0, .5, 0), (-.05, .78, -.03), (-.20, .96, -.06)], 5), [.016, .014, .012, .010, .006], (.40, .27, .22), 4), tube(line([(-.03, .70, -.02), (.10, .86, -.05), (.17, .92, -.04)], 4), .009, (.40, .27, .22), 3)]; q = R(3); T = A([(-.20, .96, -.07), (-.15, .90, -.08), (-.07, .80, -.07), (.17, .92, -.07), (.09, .85, -.09), (-.10, .87, .0), (.02, .74, -.06)]); return dict(mesh=join(m, *de, lathe([(.10, .62), (0, .62)], (.10, .10, .14), 8), *tw, flowers(T, A([(0, .5, -1)] * 7) + q.normal(size=(7, 3)) * .5, .062, [PINK, (.98, .78, .83)], 2, core=(.80, .20, .30))), meta=dict(two=1))
def pot1(): return dict(mesh=join(jar(.38, .62, (.58, .30, .14), (.76, .50, .30), 15, tags=(270, 30, 150))), meta=dict(two=1))
def pot2():
    """a wicker basket full of oranges"""
    n = 18; pr = A([(0, .01), (.26, 0), (.33, .12), (.37, .26), (.39, .36), (.41, .38), (.40, .43), (.36, .42), (.34, .30)]); a = np.linspace(0, 2 * pi, n + 1); w = A((.80, .60, .36)); C = A([[w * (1.06 if (i + j) % 2 else .86) for j in range(n)] for i in range(8)]); C[4:6] = w * .95; o = [tiles(np.stack([cos(a) * pr[:, :1], np.repeat(pr[:, 1:2], n + 1, 1), sin(a) * pr[:, :1]], 2), np.clip(C, 0, .95), 'cloth'), tube([[cos(t) * .38, .38 + sin(t) * .34, 0] for t in np.linspace(0, pi, 10)], .024, tone(w, .85), 5, 'wood')]; q = R(4)
    for i, (x, y, z) in enumerate(((-.19, .42, -.16), (.06, .44, -.24), (.24, .42, -.06), (-.20, .43, .12), (.08, .43, .20), (.02, .56, -.04), (-.06, .46, .0))): o.append(blob(.128, tone(ORANGE, q.uniform(.93, 1.06)), (x, y, z), 1, .03, 3, i, gloss=.35)); o.append(leaves(A([(x + .02, y + .13, z)] * 2), A([(.3, 1, -.3), (-.4, 1, .2)]), .15, A([(.30, .52, .16)] * 2), i, aspect=2.2, sway=0)) if i in (0, 2, 5) else None
    return dict(mesh=join(*[x for x in o if x is not None]), meta=dict(two=1))
def brolly(rad, drop, c, c2, n=10):
    """a paper umbrella, its top at the origin"""
    m = n * 2; a = np.arange(m, -1, -1) / m * 2 * pi; b = np.abs(sin(pi * np.arange(m, -1, -1) / 2)); T = [0.02, .30, .52, .66, 1.0]; P = A([np.stack([cos(a) * rad * t * (1 - .03 * b * t), -drop * (.55 * t + .45 * t * t) - .02 * b * t, sin(a) * rad * t * (1 - .03 * b * t)], 1) for t in T]); C = A([[tone(x, 1.0 if j % 2 else .90) for j in range(m)] for x in (c, c, c2, c)]); return join(tiles(P, C, 'cloth', leaf=.45), tube([[0, .05, 0], [0, -drop * 2.4, 0]], .016, BAM2, 5), blob((.035, .04, .035), INK, (0, .02, 0), 0), *[beam((0, -drop * 1.55, 0), (cos(t) * rad * .62, -drop * .80, sin(t) * rad * .62), .012, .012, BAM2) for t in np.arange(5) / 5 * 2 * pi])
def pot3(): m = brolly(.47, .20, (.90, .20, .16), (.98, .88, .66)); fl = [lay(flower(.085, (.98, .86, .88), (.93, .50, .56), 5, .1), (cos(a) * .27, -.075, sin(a) * .27), (cos(a) * .38, 1, sin(a) * .38)) for a in np.arange(5) / 5 * 6.28 + .3]; return dict(mesh=join(m, *fl).turn(-52, 0, 14).move(.03, .44, -.10), meta=dict(two=1))
def roller():
    """a big wine jar that rolls: it lies on its side, the axle in X"""
    p = [(0, -.92), (.50, -.92), (.56, -.86), (.76, -.52), (.845, -.12), (.85, .10), (.80, .38), (.62, .66), (.47, .74), (.44, .80)]; C = [(.60, .36, .22), (.60, .36, .22), (.74, .47, .28), (.80, .53, .32), (.52, .22, .12), (.60, .28, .14), (.52, .22, .12), (.42, .17, .10), (.42, .17, .10)]; o = [bands(p, C, 22, 'plaster', gloss=.5), lathe([(.56, .70), (.48, .76), (.47, .84), (.36, .91), (0, .94)], LANT, 18, 'cloth', sharp=60), lathe([(.47, .755), (.525, .775), (.47, .80)], GOLD, 18, 'cloth', sharp=80), lathe([(.846, -.16), (.862, -.15), (.862, -.11), (.848, -.10)], GOLD, 22, gloss=.3)]
    o += [lay(tag(.30), (cos(b) * .845, .11, sin(b) * .845), (cos(b), .10, sin(b))) for b in np.arange(4) / 4 * 2 * pi + .4]; return join(*o).turn(0, 0, 90)
def roller2():
    """a wine barrel with bamboo hoops and a red flower on both ends"""
    n = 20; pr = [(.70, -.80), (.735, -.74), (.80, -.40), (.835, 0), (.80, .40), (.735, .74), (.70, .80)]; m = lathe(pr, (.72, .45, .26), n, 'wood', sharp=60); k = np.floor((np.arctan2(m.v[:, 0], m.v[:, 2]) / 6.2832 + .5) * n + .5) % n; m.c = m.c * (.84 + .30 * ((k * 7) % 5) / 5)[:, None].astype(F); o = [m] + [lathe([(r, y - .05), (r + .022, y - .045), (r + .022, y + .045), (r, y + .05)], c, n, 'cloth', sharp=50) for r, y, c in ((.742, -.66, BAM2), (.742, .66, BAM2), (.822, -.20, LANT), (.822, .20, LANT))]
    for s in (-1, 1): d = join(lathe([(.70, .80), (.64, .80), (.64, .74), (0, .74)], (.80, .55, .33), n, 'wood', sharp=40), lathe([(.44, .745), (.44, .765), (0, .77)], LANT, 18, sharp=50), flower(.32, GOLD, (.98, .92, .66), 5, .05).move(0, .775, 0)); o.append(d if s > 0 else d.turn(180, 0, 0))
    return dict(mesh=join(*o).turn(0, 0, 90), meta=dict(two=1))
# ---------- animals that cross the road (they look to +Z)
def duck(young=False):
    M = S.Model('d'); c = (.99, .82, .30) if young else (.97, .955, .92); [M.add(f, 'b', k) for f, k in (((S.ell((0, .28, -.04), (.20, .19, .24)), 0), (S.ball((0, .55, .10), .175), .08), (S.cone((0, .33, -.22), (0, .44, -.35), .08, .025), .07)) if young else ((S.ell((0, .335, -.05), (.205, .195, .335)), 0), (S.cone((0, .40, .17), (0, .62, .25), .125, .085), .09), (S.ball((0, .665, .265), .118), .04), (S.cone((0, .38, -.30), (0, .55, -.47), .11, .035), .09)))]
    b = sdf(M, 340 if young else 500, .026, c); q = R(4); i = q.integers(0, len(b.v), 260); v = b.v[i]; i = i[(v[:, 1] < .50) & (v[:, 1] > .16) & (v[:, 2] < .14)][:70 if young else 120]; o = [b, cards(b.v[i] + b.nn[i] * .010, b.nn[i], .17 if young else .20, b.c[i] * q.uniform(.90, 1.04, (len(i), 1)), 'feather', 4, puff=(0, .30, -.05), up=V(0, .45, .9) + b.nn[i] * -.4, sway=0, leaf=.15)]
    hy, hz, hr = (.55, .10, .175) if young else (.665, .265, .118); by, bz = hy - .03, hz + hr; F_ = (.96, .53, .12); o += [blob((.062, .026, .085), F_, (0, by, bz + .025), 1, gloss=.3), lathe([(0, -.01), (.045, 0), (0, .02)], tone(F_, .72), 6, sharp=80).scale(1, 1, 1.3).move(0, by - .026, bz + .008)]
    for s in (-1, 1):
        o += [blob((.05, .115, .21 if not young else .14), tone(c, .93), (0, 0, 0), 1).turn(-14, 0, s * 8).move(s * (.198 if not young else .185), .36 if not young else .30, -.10), dome(hr * .23, A((s * .80, .20, .57)) * hr * .97 + (0, hy, hz), (s * .80, .20, .57), (.05, .035, .04), 8, .8, gloss=1), dome(hr * .08, A((s * .86, .34, .58)) * hr * 1.13 + (0, hy, hz), (s * .8, .3, .57), (1, 1, 1), 4, .3, glow=.4), dome(hr * .22, A((s * .88, -.20, .42)) * hr * .98 + (0, hy, hz), (s * .88, -.2, .42), (.99, .58, .48), 6, .10), tube([[s * .085, .17, 0], [s * .085, .03, .015]], .020, F_, 5, caps=False), Mesh([(s * .085 + x, y, z) for x, y, z in ((0, .037, -.035), (-.064, .012, .10), (-.022, .014, .085), (0, .016, .125), (.022, .014, .085), (.064, .012, .10))], [(0, k, k + 1) for k in range(1, 5)], F_)]
    if not young: o += [lathe([(.128, -.026), (.150, 0), (.128, .026)], LANT, 12, 'cloth').turn(20, 0, 0).move(0, .515, .212), dome(.040, (0, .475, .350), (0, -.2, 1), GOLD, 7, 1.2, gloss=.7)]
    else: o += [cards(A([(0, .73, .10)] * 3) + A([(-.03, 0, 0), (.03, .01, 0), (0, .02, .02)]), A([(0, .3, -1), (.2, .3, 1), (1, .2, 0)]), .12, A([(1, .88, .45)] * 3), 'feather', 1, sway=0, up=1, leaf=.3)]
    return dict(mesh=join(*o), meta=dict(two=1, leafy=1))
# ---------- things over the road
def sweep(p, w, h, c=RW, mat='wood', z=0):
    """a timber along a line of points (x, y), w deep, h high"""
    p = A(p, float); d = unit(np.gradient(p, axis=0)); n = np.stack([-d[:, 1], d[:, 0]], 1); q = lambda a, b: np.concatenate([p + n * a * h / 2, np.full((len(p), 1), z + b * w / 2)], 1); m = sheet([q(-1, 1), q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], c, mat, nn='flat'); m.uv = m.uv[:, ::-1].copy(); return m
def swing():
    """a big silk lantern on a rope: hangs from the origin"""
    o = [lantern(.70, 1.12, 2, 2.03, .30), tube([[0, 0, 0], [0, -1.96, 0]], .036, (.80, .22, .15), 6, 'cloth')]; o += [lathe([(.24, -2.10), (.37, -2.08), (.40, -2.02), (.37, -1.97), (.12, -1.93), (.05, -1.86)], GOLD, 14, 'cloth', sharp=50, glow=.22), lathe([(.05, -3.34), (.12, -3.29), (.37, -3.26), (.40, -3.20), (.37, -3.14), (.24, -3.12)], GOLD, 14, 'cloth', sharp=50, glow=.22), lathe([(0, -3.62), (.17, -3.60), (.13, -3.42), (.06, -3.32)], (.96, .62, .16), 9, 'straw'), blob(.085, GOLD, (0, -1.78, 0), 1, gloss=.5), blob(.06, LANT, (0, -1.66, 0), 1), blob(.045, GOLD, (0, -1.57, 0), 1)]
    for i in range(6): a = i / 6 * 2 * pi - pi / 2; d = A((cos(a), 0, sin(a))); o.append(lay(flower(.20, GOLD, (1.0, .90, .55), 5, .10).set(glow=.35), d * .705 + (0, -2.62, 0), d, 18)); o += [lathe([(0, -3.46), (.035, -3.45), (.022, -3.24)], (.96, .62, .16), 5, 'straw').move(d[0] * .36, 0, d[2] * .36)] if i % 2 else []
    return dict(mesh=join(*o), meta=dict(two=1, ground=False))
def lift(m, W, k=.45, y0=4.4, e=2.6): return m.warp(lambda v: np.stack([v[:, 0], v[:, 1] + np.where(v[:, 1] > y0, k * np.clip(np.abs(v[:, 0]) / W, 0, 1.2) ** e, 0), v[:, 2]], 1))
def frame():
    W = 5.2; xs = np.linspace(-5.75, 5.75, 11); o = [lift(join(roof(11.9, .36, .50, .52, 2, ridge=.075, up=.01, ends=True, nx=11).move(0, 4.80, 0), sweep(np.stack([xs, xs * 0 + 4.62], 1), .22, .30, RW), sweep(np.stack([xs, xs * 0 + 4.80], 1), .34, .06, GOLD, 'plain')), 5.9, .42)]
    for s in (-1, 1): o += [tube([[s * W, .2, 0], [s * W, 4.9, 0]], .175, RW, 10, 'wood', caps=False), lathe([(.36, -.1), (.38, .04), (.31, .09), (.36, .22), (.27, .36), (0, .37)], STONE, 10, 'stone', sharp=40).move(s * W, 0, 0), lathe([(.185, 4.22), (.215, 4.25), (.215, 4.36), (.185, 4.39)], GOLD, 10).move(s * W, 0, 0), beam((s * (W + .15), 4.05, 0), (s * (W + .62), 4.55, 0), .09, .11, RW2), lantern(.21, .36, 1, .06, .20).move(s * (W + .52), 4.50, 0)]
    return dict(mesh=join(*o), meta=dict(two=1))
def ramp():
    """the end of a stone bridge with a plank way over it"""
    L, h = 3.0, .85; q = R(4); a = np.degrees(np.arctan2(h, L)); up = lambda m: m.turn(-a, 0, 0).move(0, h / 2, 0); n = 7; w = 2.42 / n; o = [up(join(*[box(w - .018, .09, L * 1.045, tone(OAK, q.uniform(.90, 1.18)), .012, 'wood', (-1.21 + w * (i + .5), -.05, 0), grain='z') for i in range(n)], *[box(.30, .24, L * 1.05, tone(STONE, 1.04), .03, 'stone', (s * 1.36, -.10, 0)) for s in (-1, 1)]))]
    for s in (-1, 1): o += [Mesh([(s * 1.49, -.15, -1.5), (s * 1.49, -.15, 1.5), (s * 1.49, h, 1.5), (s * 1.49, .02, -1.5)], [(0, 1, 2), (0, 2, 3)] if s < 0 else [(0, 2, 1), (0, 3, 2)], tone(STONE, .86), 'brick', [(-1.5, 0), (1.5, 0), (1.5, 1), (-1.5, .15)], nn=[(s, 0, 0)] * 4), lathe([(.17, -.05), (.19, .10), (.19, .28), (.12, .34), (.15, .40), (.13, .48), (0, .53)], tone(STONE, 1.05), 9, 'stone', sharp=40).move(s * 1.36, 0, -1.50)]
    o.append(sheet([[(1.49, -.1, 1.5), (-1.49, -.1, 1.5)], [(1.49, h, 1.5), (-1.49, h, 1.5)]], tone(STONE, .8), 'brick', nn=(0, 0, 1))); ch = [box(.80, .014, .17, (1.0, .80, .22), .004, at=(s * .27, 0, 0)).turn(0, s * 34, 0).move(0, .042, z) for z in (-.85, -.05, .75) for s in (-1, 1)]; return dict(mesh=join(*o, up(join(*ch)).set(glow=.30)), meta=dict(ground=True))
def silk(p0, p1, sag, w=.24, z=-.17, c=LANT, n=9):
    """a cloth that hangs between two points"""
    t = np.linspace(0, 1, n); k = 4 * t * (1 - t); x = p0[0] + (p1[0] - p0[0]) * t; y = p0[1] + (p1[1] - p0[1]) * t; f = .03 * sin(t * 19); C = np.stack([mix(np.broadcast_to(A(tone(c, .80)), (n, 3)), A(tone(c, 1.12)), .5 + .5 * sin(t * 19 + j)) for j in (0, 1, 2)]); C = np.concatenate([np.broadcast_to(A(GOLD), (1, n, 3)), C]); return sheet([np.stack([x, y - w * a - sag * k * b, z - .05 * k * a + f * (1 - a) * 0 - .02 * a], 1) for a, b in ((1.12, 1.03), (1.0, 1.0), (.5, .80), (0, .62))], C if x[1] > x[0] else C, 'cloth')
def bough(P, seed, n=40, size=.52, spread=.45, r=.07):
    """a peach branch along P with blossom on its outer part"""
    q = R(seed); L = line(P, 9); i = q.uniform(3, 8, n); a = L[i.astype(int)] + (L[np.minimum(i.astype(int) + 1, 8)] - L[i.astype(int)]) * (i % 1)[:, None]; p = a + q.normal(size=(n, 3)) * spread * .5; k = q.uniform(0, 1, n); return join(tube(L, np.linspace(r, r * .3, 9), (.30, .22, .19), 5, 'bark'), cards(p, q.normal(size=(n, 3)) + A((0, .3, -.6)), size * q.uniform(.8, 1.2, n), mix(np.broadcast_to(V(.86, .42, .55), (n, 3)), V(.98, .78, .84), k), 'blossom', seed, puff=tuple(L[6] - (0, .4, 0)), sway=.05))
def arch(lo=False):
    """start and finish: a festive wooden gate with a tiled roof, red silk, lanterns and peach branches"""
    W = 5.4; q_ = 0 if lo else 1; nx = 5 if lo else 11; xs = np.linspace(-5.9, 5.9, nx); ln_ = lambda y: np.stack([xs, xs * 0 + y], 1); o = [lift(join(roof(12.4, .98, 1.15, .56, 3 if lo else 4, lo, ridge=.12, up=.01, ends=True, seed=3, nx=nx).move(0, 5.86, 0)), 6.2, .62), sweep([(-W, 4.74), (W, 4.74)], .28, .28, RW), sweep([(-W, 5.46), (W, 5.46)], .26, .24, RW), blob(.20, GOLD, (0, 7.02, 0), 1, gloss=.6, glow=.1)]; hl = []
    for s in (-1, 1):
        n = 5 if lo else 10; o += [tube([[s * W, .3, 0], [s * W, 5.9, 0]], .21, RW, n, 'wood', caps=False), lathe([(.44, -1.6), (.46, .05), (.38, .11), (.44, .28), (.33, .46), (0, .47)], STONE, n, 'stone', sharp=40).move(s * W, 0, 0), tube([[s * 6.75, .2, 0], [s * 6.75, 4.0, 0]], .14, RW, 5 if lo else 8, 'wood', caps=False), lathe([(.28, -1.6), (.30, .06), (.24, .30), (0, .31)], STONE, 5 if lo else 8, 'stone', sharp=40).move(s * 6.75, 0, 0), sweep([(s * 6.0 - .85, 3.86), (s * 6.0 + .85, 3.86)], .18, .22, RW2), lift(roof(2.3, .50, .70, .46, 3, lo, ridge=.08, up=.01, ends=True, seed=5, nx=3).move(s * 6.25, 4.02, 0), 7.4, .42, 3.9, 9)]
        for x, y, r, h in ((s * 2.65, 4.60, .24, .40), (s * 4.75, 4.60, .24, .40), (s * 6.08, 3.76, .30, .52)): o.append(lantern(r, h, q_, .05, .17).move(x, y, -.05)); hl.append(warm(x, y - .30, -.05, 1.7))
        o += [silk((0, 4.70) if s > 0 else (-2.65, 4.70), (2.65, 4.70) if s > 0 else (0, 4.70), .34, .22, n=4 if lo else 9), silk((2.65, 4.70) if s > 0 else (-5.2, 4.70), (5.2, 4.70) if s > 0 else (-2.65, 4.70), .30, .22, n=4 if lo else 9), bough([(s * 6.0, -.4, .55), (s * 6.1, 1.8, .45), (s * 5.75, 3.6, .25), (s * 5.7, 5.0, -.1), (s * 6.3, 5.9, -.35)], 3 + s, 14 if lo else 42, .95 if lo else .60, .62, .10)] + ([] if lo else [bough([(s * 6.1, 1.8, .45), (s * 6.7, 2.7, .1), (s * 7.3, 3.2, -.3)], 8 + s, 20, .55, .45, .06)])
    o += [disc(ngon(14, .50, 0, 5.10), -.16, LANT, glow=.25), hoop(ngon(14, .58, 0, 5.10), .10, .16, GOLD, 'plain', -.12, glow=.2), lay(flower(.36, GOLD, (1.0, .92, .60), 5, .08).set(glow=.3), (0, 5.10, -.18), (0, 0, -1), 18)]
    if lo: o.append(rect(-W, W, 4.88, 5.34, 0, (.30, .42, .42)))
    else:
        X = np.linspace(-W + .1, W - .1, 13)
        for i in range(12):
            a, b = X[i], X[i + 1]; m = (a + b) / 2
            if abs(m) > .6: o += [bar((a, 5.10), (m, 5.34), .045, -.04, CELA), bar((m, 5.34), (b, 5.10), .045, -.04, CELA), bar((b, 5.10), (m, 4.87), .045, -.04, CELA), bar((m, 4.87), (a, 5.10), .045, -.04, CELA), lay(flower(.085, GOLD, GOLD, 5, .05, 0), (m, 5.10, -.06), (0, 0, -1), 18)]
        for i, x in enumerate(np.linspace(-W + .15, W - .15, 13)): c = (BLUE, (.24, .52, .46))[i % 2]; o += [bar((x, 4.86), (x, 5.36), .07, -.05, RW), box(.20, .13, .42, c, 0, at=(x, 5.57, 0)), box(.44, .12, .72, tone(c, 1.25), 0, at=(x, 5.70, 0))]
        q = R(2); n = 34; d = unit(q.normal(size=(n, 3))); P = A((0, 4.58, -.36)) + d * .30; o += [blob(.29, tone(LANT, .8), (0, 4.58, -.36), 1), leaves(P, d + q.normal(size=(n, 3)) * .5, .30, A([LANT] * n) * q.uniform(.8, 1.25, (n, 1)), 3, aspect=1.1, puff=(0, 4.5, -.3), sway=.03), blob(.09, GOLD, (0, 4.58, -.70), 1, glow=.2)] + [sheet([[(x + s * .10 * t - .06, 4.36 - .55 * t, -.40 - .03 * t), (x + s * .10 * t + .06, 4.36 - .55 * t, -.40 - .03 * t)][::-1] for t in (0, .4, .8, 1.0)], A([[LANT] * 2, [LANT] * 2, [LANT] * 2, [GOLD] * 2]), 'cloth', sway=.1) for x, s in ((-.08, -1), (.08, 1))]
    return dict(mesh=join(*o), meta=dict(two=1, halo=hl, leafy=1))
# ---------- houses: white walls, black tiles, stepped gables
def cap(z0, z1, a=0, b=0, lo=False):
    """the little tiled roof on top of a wall that runs along Z; a, b: its end turns up like a horse's head"""
    pr = [(-.26, -.04), (-.26, .05), (0, .20), (.26, .05), (.26, -.04)]; c = tone(TILE, 1.12); o = [sheet([[(x, y, z) for x, y in pr] for z in (z0, z1)], c, 'brick', nn='flat')] + ([] if lo else [sheet([[(.26, -.04, z), (-.26, -.04, z)] for z in (z0, z1)], (.55, .55, .55))]) + [disc(pr[::-1], z0, tone(TILE2, 1.1)), back(disc(pr[::-1], -z1, tone(TILE2, 1.1)))]
    if not lo: o.append(tube([[0, .24 + .24 * a, z0 - .10 * a], [0, .215, z0 + .20 * (z1 - z0) * a + .001], [0, .215, z1 - .20 * (z1 - z0) * b], [0, .24 + .24 * b, z1 + .10 * b]], .072, TILED, 4, 'stone', caps=True, sharp=80))
    return join(*o)
def side(m, s): return m.turn(0, -90 * s, 0)                                                   # what looks to -Z now looks to s * X
def hood(w, x, y, z, lo=False, d=.42, h=.24): return eave(w, h, d, .32, 2, lo).move(x, y, z)
def shell(W, D, H, RH, lo=False, seed=0, over=.62, foot=-2.4, rib=.47, win=(1.32,)):
    """walls, roof and the two stepped gables at x = +-W/2. Gives the shape and (height of the eaves, their distance from the middle)"""
    h = D / 2; L = h + over; p = lambda z: RH * (1 - abs(z) / L) ** 1.35; y = H - p(h); zl = h + .34; Z = (.36 * zl, .70 * zl, zl); T = (y + RH + .50, y + p(Z[0]) + .42, y + p(Z[1]) + .38); o = [limebox(W, 0, H, D, ys=(.9,), top=False), limebox(W + .20, foot, .28, D + .20, c=STONE2, mat='brick'), roof(W - .28, RH, L, rib, 3 if lo else 5, lo, seed=seed, ridge=.12).move(0, y, 0)]
    for s in (-1, 1):
        x = s * W / 2; o += [limebox(.30, 0, T[2], 2 * Z[2], x, ys=(.9,), top=False), limebox(.30, T[2], T[1], 2 * Z[1], x, top=False), limebox(.30, T[1], T[0], 2 * Z[0], x, top=False), limebox(.36, foot, .28, 2 * Z[2] + .06, x, c=STONE2, mat='brick'), cap(-Z[0] - .06, Z[0] + .06, 1, 1, lo).move(x, T[0], 0)]
        for a in (0, 1): o += [cap(-Z[a + 1] - .06, -Z[a] + .02, 1, 0, lo).move(x, T[a + 1], 0), cap(Z[a] - .02, Z[a + 1] + .06, 0, 1, lo).move(x, T[a + 1], 0)]
        e = [join(lattice(.84, 1.0, 'step' if v > 3 else 'grid', 0, v, -.17, nx=4, ny=4, lo=lo, glow=.66), hood(1.24, 0, v + 1.07, -.15, lo)) for v in win]; g = (.50, .54, .58); e += [bar((a, y_ - .13), (b_, y_ - .13), .075, -.156, g) for a, b_, y_ in ((-Z[0], Z[0], T[0]), (-Z[1], -Z[0], T[1]), (Z[0], Z[1], T[1]), (-Z[2], -Z[1], T[2]), (Z[1], Z[2], T[2]))]
        if not lo:
            q = R(seed * 7 + s + 1); n = 40; c0 = q.choice((-1, 1)) * zl * .62; u = q.uniform(0, 1, n) ** 1.5; P = np.stack([c0 + q.normal(size=n) * .55 * (1.15 - u), u * (2.7 if s < 0 else 2.0) + .05, -.17 - q.uniform(0, .10, n)], 1); e.append(leaves(P, A([(0, .35, -1)] * n) + q.normal(size=(n, 3)) * .5, .31, mix(np.broadcast_to(V(.20, .35, .10), (n, 3)), V(.52, .67, .24), q.uniform(0, 1, n)), 5, sway=.03))
            if s < 0: i = q.choice(n, 9, False); e.append(flowers(P[i] - A((0, 0, .07)), A([(0, .25, -1)] * 9), .125, [PINK, (.99, .84, .88), (.94, .40, .52)], 6, k=0))
        o.append(side(join(*e), s).move(x, 0, 0))
    return join(*o), y, L
def pots(x, z, seed=0, c=(.96, .50, .62), y=0, s=1.0, c0=(.46, .60, .66)):
    """a cheap flower pot for front doors"""
    q = R(seed); n = 6; a = np.arange(n) * 2.4 + q.uniform(0, 1, n); d = np.sqrt(q.uniform(.15, 1, n)) * .20; P = np.stack([cos(a) * d, .52 + q.uniform(-.05, .10, n), sin(a) * d], 1); return join(lathe([(.12, 0), (.20, .24), (.19, .28), (0, .26)], c0, 7, 'plaster', gloss=.4), foliage(14, (0, .32, 0), (.25, .22, .25), .24, (.18, .32, .09), (.46, .62, .22), seed), flowers(P, unit(P - A((0, .25, 0))), .105, [c, tone(c, 1.12), (.98, .90, .92)], seed, k=0)).scale(s, s, s).move(x, y, z)
def curtain(w, x, y, z, n=3, h=.62, c=INDIGO):
    o = []; k = w / n
    for i in range(n): a = x - w / 2 + k * (i + .5); o += [sheet([[(a + u * k * .47, y - v * h, z - .03 * sin(v * 3 + i)) for u in (-1, 1)] for v in (1, .5, 0)], A([[tone(c, .86)] * 2, [c] * 2, [tone(c, 1.1)] * 2]), 'cloth', sway=.02), lay(flower(.12, (.93, .93, .90), WHITE, 5, .02, 0), (a, y - h * .55, z - .045), (0, 0, -1), 18)]
    return join(*o)
def windowbox(w, x, y, z, seed, cols): q = R(seed); n = 7; P = np.stack([x + (np.arange(n) / (n - 1) - .5) * w * .96, y + q.uniform(.12, .30, n), z - q.uniform(.02, .16, n)], 1); return join(box(w, .15, .22, RW2, 0, 'wood', (x, y - .05, z)), foliage(18, (x, y + .06, z - .03), (w * .54, .20, .17), .22, (.18, .32, .09), (.48, .64, .22), seed), flowers(P, A([(0, .6, -1)] * n), .095, cols, seed, k=0))
def houseA(lo=False):
    """a shop on one floor: door leaves, lattice windows, an indigo half curtain"""
    D = 4.6; b, y, L = shell(6.4, D, 3.1, 1.75, lo, 1); z = -D / 2; q = 0 if lo else 1; o = [b, doors(4, .64, 2.24, 0, .14, z - .03, lo=lo), lattice(1.02, 1.10, 'diamond', -2.22, 1.06, z - .03, lo=lo, glow=.6), lattice(1.02, 1.10, 'diamond', 2.22, 1.06, z - .03, lo=lo, glow=.6), beam((-3.02, 2.56, z - .06), (3.02, 2.56, z - .06), .17, .22, RW2), box(3.2, .14, .80, tone(STONE, .95), 0, 'stone', (0, 0, z - .40))] + [lantern(.26, .46, q, .10).move(s * 1.75, y - .06, -L + .30) for s in (-1, 1)]
    if not lo: o += [beam((x, 1.98, z - .02), (x, y - .03, -L + .16), .09, .11, RW2) for x in (-2.95, -1.46, 1.46, 2.95)] + [curtain(2.5, 0, 2.42, z - .20, 4), windowbox(1.15, -2.22, .84, z - .14, 1, [PINK, (.98, .86, .90)]), windowbox(1.15, 2.22, .84, z - .14, 2, [(.95, .30, .30), (.99, .80, .36)]), pots(-1.62, z - .62, 3), pots(1.66, z - .66, 4, (.93, .34, .40), s=1.2)]
    return dict(mesh=join(*o), meta=dict(two=1, halo=[warm(s * 1.75, y - .42, -L + .30, 1.8) for s in (-1, 1)] + [warm(0, 1.7, z - .3, 3.4, .22)]))
def houseB(lo=False):
    """two floors, a tiled skirt roof between them, a row of lit windows above"""
    D = 4.4; b, y, L = shell(5.6, D, 5.25, 1.6, lo, 2, win=(1.30, 3.70)); z = -D / 2; q = 0 if lo else 1; o = [b, eave(5.3, .62, .95, .47, 2 if lo else 3, lo).move(0, 2.74, z), doors(3, .64, 2.2, -.95, .14, z - .03, lo=lo), lattice(1.50, 1.14, 'grid', 1.45, 1.02, z - .03, nx=5, ny=4, lo=lo, glow=.6), beam((-2.66, 3.62, z - .05), (2.66, 3.62, z - .05), .14, .16, RW2), beam((-2.66, 4.92, z - .05), (2.66, 4.92, z - .05), .14, .18, RW2), box(2.4, .14, .7, tone(STONE, .95), 0, 'stone', (-.95, 0, z - .35))] + [lattice(1.56, 1.12, 'step' if i == 1 else 'grid', x, 3.74, z - .03, nx=4, ny=3, lo=lo, glow=.72) for i, x in enumerate((-1.72, 0, 1.72))] + [lantern(.25, .44, q, .10).move(x, 2.70, z - .72) for x in (-2.0, .12, 2.1)]
    if not lo: o += [windowbox(1.7, 1.45, .80, z - .14, 5, [(.99, .84, .40), PINK]), windowbox(1.5, 0, 3.52, z - .24, 6, [(.95, .34, .42), (.98, .84, .88)]), pots(-2.20, z - .6, 7, (.98, .82, .38), s=1.15), pots(.30, z - .55, 8, s=.95)]
    return dict(mesh=join(*o), meta=dict(two=1, halo=[warm(x, 2.34, z - .72, 1.7) for x in (-2.0, 2.1)] + [warm(0, 4.3, z - .3, 3.6, .24)]))
def houseC(lo=False):
    """narrow, its stepped gable to the front, with a moon window and a climbing rose"""
    b, y, L = shell(5.2, 4.2, 3.9, 1.5, lo, 3, win=()); sd = join(*[join(lattice(.84, 1.0, 'grid', x, 1.30, -2.13, nx=4, ny=4, lo=lo, glow=.66), hood(1.24, x, 2.37, -2.11, lo)) for x in (-1.25, 1.25)]); b = join(b, sd, back(sd)); z = -5.2 / 2 - .15; q = 0 if lo else 1; y0 = 3.74; o = [b.turn(0, 90, 0), disc(ngon(8 if lo else 14, .58, 0, y0), z - .02, PAPER, glow=.72), hoop(ngon(8 if lo else 14, .70, 0, y0), .13, .12, TILE2, 'stone', z + .02), doors(2, .62, 2.14, 0, .14, z - .03, lo=lo), hoop(quad4(1.52, 2.34, .10), .13, .13, STONE, 'stone', z + .02), hood(2.1, 0, 2.52, z, lo, .66, .36), box(1.9, .14, .7, tone(STONE, .95), 0, 'stone', (0, 0, z - .35))] + [bar((x, y0 - k), (x, y0 + k), .045, z - .05, RW) for x, k in ((-.19, .52), (.19, .52))] + [bar((-k, y0 + v), (k, y0 + v), .045, z - .05, RW) for v, k in ((-.19, .52), (.19, .52))] + [lantern(.24, .42, q, .08).move(s * .88, 2.50, z - .52) for s in (-1, 1)]
    if not lo:
        for s in (-1, 1): o += [lattice(.62, .82, 'grid', s * 1.55, 1.22, z - .03, nx=3, ny=3, glow=.6), hood(.96, s * 1.55, 2.08, z)]
        r = R(8); n = 74; t = r.uniform(0, 1, n) ** .8; P = np.stack([1.62 + .55 * sin(t * 4) * t + r.normal(size=n) * .20, t * 4.0 + .1, z - .06 - r.uniform(0, .12, n)], 1); P[:, 0] = np.where((P[:, 1] > 1.1) & (P[:, 1] < 2.3), 2.10 + r.uniform(-.05, .3, n), P[:, 0]); i = r.choice(n, 17, False); o += [leaves(P, A([(0, .3, -1)] * n) + r.normal(size=(n, 3)) * .5, .27, mix(np.broadcast_to(V(.20, .34, .10), (n, 3)), V(.52, .66, .24), r.uniform(0, 1, n)), 5, sway=.03), flowers(P[i] - A((0, 0, .06)), A([(0, .2, -1)] * 17), .115, [PINK, (.99, .82, .87), (.93, .36, .48)], 6, k=0), pots(-1.05, z - .5, 9, (.92, .30, .36), s=1.1)]
    return dict(mesh=join(*o), meta=dict(two=1, halo=[warm(s * .88, 2.16, z - .52, 1.6) for s in (-1, 1)] + [warm(0, y0, z - .3, 2.4, .35)]))
def far(f): return lambda: dict(f(), far=f(True)['mesh'])
# ---------- landmarks
def pavilion(lo=False):
    """six red posts and a roof whose corners fly up"""
    a = np.arange(6) / 6 * 2 * pi; C = np.stack([cos(a) * 2.2, a * 0, sin(a) * 2.2], 1); up = lambda i, y: C[i % 6] + (0, y, 0); yb, yt = .46, 3.2; o = [lathe([(3.0, -.6), (3.0, .22), (2.68, .22), (2.68, .46), (0, .46)], tone(STONE, .97), 6, 'stone', sharp=20), tent(6, 3.25, 1.95, .70, 4, 6, lo=lo, hips=.075).move(0, yt, 0), lathe([(.20, 0), (.26, .12), (.10, .22), (.19, .40), (.06, .62), (0, .86)], GOLD, 5 if lo else 8, glow=.15, gloss=.5).move(0, yt + 1.86, 0)]
    for i in range(6):
        o += [tube([up(i, yb), up(i, yt + .05)], .13, RW, 4 if lo else 8, 'wood', caps=False), beam(up(i, yt - .14), up(i + 1, yt - .14), .15, .24, RW2)]
        if lo: continue
        o.append(lathe([(.21, yb), (.22, yb + .08), (.14, yb + .16)], tone(STONE, .9), 8, 'stone').move(*C[i])); d = up(i + 1, 0) - up(i, 0); o += [beam(up(i, yt - .62) + d * .05, up(i, yt - .28) + d * .17, .06, .07, RWL), beam(up(i + 1, yt - .62) - d * .05, up(i + 1, yt - .28) - d * .17, .06, .07, RWL), beam(up(i, yt - .36), up(i + 1, yt - .36), .05, .06, RWL)]
        if i != 4: o += [beam(up(i, .86), up(i + 1, .86), .36, .07, RWL), beam(up(i, 1.32) * A((1.06, 1, 1.06)), up(i + 1, 1.32) * A((1.06, 1, 1.06)), .08, .08, RW)] + [beam(up(i, .88) + d * t, (up(i, 1.32) + d * t) * A((1.06, 1, 1.06)), .05, .05, RW) for t in (.2, .4, .6, .8)]
    P = [(-1.40, yt + .12, -2.42), (1.40, yt + .12, -2.42), (0, yt + .3, 0)]; o += [lantern(.27 if i < 2 else .34, .46 if i < 2 else .6, 0 if lo else 1, .12).move(*p) for i, p in enumerate(P)]
    if not lo: o += [lathe([(.18, .46), (.14, .80), (.52, 1.06), (.54, 1.13), (0, 1.14)], STONE, 9, 'stone', sharp=40)] + [lathe([(.20, .46), (.25, .66), (.20, .86), (0, .87)], (.46, .62, .66), 8, 'plaster', gloss=.5).move(x, 0, z) for x, z in ((-.95, -.1), (.90, .3))] + [lathe([(.10, 1.14), (.15, 1.22), (.10, 1.31), (.03, 1.33), (0, 1.37)], (.92, .93, .92), 8, gloss=.8).move(.05, 0, 0), beam((0, .10, -2.75), (0, .11, -3.3), 1.5, .22, tone(STONE, .92), 'stone')]
    return dict(mesh=join(*o), meta=dict(two=1, halo=[warm(x, y - .40, z, 1.8) for x, y, z in P[:2]] + [warm(0, 2.6, 0, 4.0, .40)]))
def bridge(lo=False):
    """a high stone moon bridge along X. It stands on the bed of the canal: water at y = 1.70, the banks at 2.24"""
    X0, wl, g, w, r = 4.2, 1.66, 2.24, 1.15, 1.95; f = lambda x: g - .03 + 2.15 * (.5 + .5 * cos(pi * np.minimum(np.abs(x) / X0, 1))) ** .9; o = []; q = R(5); wet = lambda P: np.where((P[..., 1:2] < wl + .28), A((.40, .47, .33)), np.where(P[..., 1:2] < wl + .9, A((.70, .70, .61)), A((.84, .825, .765)))) * (.92 + .14 * fbm(P.reshape(-1, 3).astype(F) * 1.3, 3, 2).reshape(P.shape[:-1])[..., None])
    t = np.linspace(pi, 0, 7 if lo else 15); xa = cos(t) * r; ya = wl + sin(t) * r
    for s in (-1, 1):
        S_ = lambda P: sheet(P if s < 0 else P[:, ::-1], wet(P if s < 0 else P[:, ::-1]), 'brick', nn=(0, 0, s))
        for xs in (np.linspace(-5, -r, 3 if lo else 6), np.linspace(r, 5, 3 if lo else 6)): o.append(S_(A([[(x, yy(x), s * w) for x in xs] for yy in (lambda x: -.1, lambda x: wl + .2, lambda x: wl + .60, f)])))
        o.append(S_(A([[(x, y, s * w) for x, y in zip(xa, ya)], [(x, max(f(x), y + .05), s * w) for x, y in zip(xa, ya)]]))); e = np.linspace(-X0, X0, 7 if lo else 13); o.append(sweep(np.stack([e, f(e) + .02], 1), .26, .22, tone(STONE, 1.06), 'stone', s * w))
        if lo: o.append(sweep(np.stack([e, f(e) + .62], 1), .14, .14, STONE, 'stone', s * w)); continue
        if s < 0: k = 13; tt = np.linspace(pi, 0, k + 1); o.append(tiles([[(cos(u) * rr, wl + sin(u) * rr, -w - .035) for u in tt] for rr in (r, r + .32)], A([[tone(STONE, (1.10, .93)[i % 2] * q.uniform(.96, 1.04)) for i in range(k)]]), 'stone', nn=(0, 0, -1)))
        px = A((-4.05, -2.75, -1.40, 0, 1.40, 2.75, 4.05))
        for i, x in enumerate(px):
            y = float(f(x)); o += [box(.18, .66, .18, tone(STONE, 1.02), 0, 'stone', (x, y + .08, s * w)), lathe([(.12, 0), (.13, .09), (.06, .15), (.115, .25), (0, .38)], tone(STONE, 1.08), 6, 'stone', sharp=50).move(x, y + .74, s * w)]
            if i: x0 = px[i - 1]; y0 = float(f(x0)); o += [beam((x0, y0 + .62, s * w), (x, y + .62, s * w), .13, .12, tone(STONE, 1.05), 'stone'), sheet([[(x0, y0 + .20, s * w), (x, y + .20, s * w)], [(x0, y0 + .50, s * w), (x, y + .50, s * w)]], tone(STONE, .92), 'stone', nn=(0, 0, -1))]
    o.append(sheet([[(x, y, z) for z in (w + .035, -w - .035)] for x, y in zip(xa[::-1], ya[::-1])], (.50, .50, .46), 'brick')); n = 5 if lo else 10; e = np.linspace(-X0, X0, n * 2 + 1); st = [(-5.0, float(g - .03))] + [(x, float(f((e[i] + e[i + 1]) / 2))) for i in range(2 * n) for x in (e[i], e[i + 1])] + [(5.0, float(g - .03))]; o.append(sheet([[(x, y, z) for x, y in st] for z in (-w, w)], tone(STONE, 1.03), 'stone', nn='flat'))
    if not lo:
        n = 130; x = q.uniform(-4.2, 4.2, n); d = q.uniform(0, 1, n) ** 1.6 * (.25 + .9 * smooth(.45, .62, fbm(np.stack([x * .8, x * 0, x * 0 + 2], 1).astype(F), 2, 3))); P = np.stack([x, f(x) + .02 - d * .95, np.full(n, -w - .10)], 1); P = P[(P[:, 1] > wl) & ((np.abs(x) > r) | (P[:, 1] > wl + np.sqrt(np.maximum(0, (r + .1) ** 2 - x ** 2))))]; n = len(P); o += [leaves(P, A([(0, .4, -1)] * n) + q.normal(size=(n, 3)) * .4, .22, mix(np.broadcast_to(V(.22, .37, .11), (n, 3)), V(.54, .68, .26), q.uniform(0, 1, n)), 3, sway=.04)] + [lantern(.21, .36, 1, .05, .18).move(x, float(f(x)) + .66, -w - .24) for x in (-1.40, 1.40)] + [beam((x, float(f(x)) + .66, -w), (x, float(f(x)) + .68, -w - .27), .04, .04, RW2) for x in (-1.40, 1.40)]
    return dict(mesh=join(*o), meta=dict(two=1, halo=[warm(x, float(f(x)) + .36, -w - .24, 1.5) for x in (-1.40, 1.40)]))
def pagoda(lo=False):
    """a slender tower of six floors far behind the houses"""
    o = [lathe([(3.1, -.8), (3.1, .5), (2.75, .5), (2.75, .95), (0, .95)], STONE, 8, 'stone', sharp=20)]; y = .95; hl = []
    for i in range(6):
        r = 2.05 * (1 - .085 * i); h = 1.72 * (1 - .055 * i); o += [lathe([(r, y), (r, y + h)], (.93, .86, .76), 8, 'plaster', sharp=20), tent(8, r + .95, .62 if i < 5 else 1.35, .34, 1, 3, lo=lo, hips=0 if lo else .055).move(0, y + h - .04, 0)]; ca = r * cos(pi / 8)
        for k in range(8): m = join(rect(-r * .19, r * .19, y + h * .18, y + h * .76, -ca - .02, PAPER, glow=.85), *([] if lo else [bar((-r * .36, y + h * .83), (r * .36, y + h * .83), .10, -ca - .05, RW), bar((-r * .36, y), (-r * .36, y + h), .12, -ca - .03, RW), bar((r * .36, y), (r * .36, y + h), .12, -ca - .03, RW)])); o.append(m.turn(0, 22.5 + 45 * k, 0))
        if i % 2 == 0: hl.append(warm(0, y + h * .5, -r, 3.4, .5))
        y += h + .30
    o.append(lathe([(.22, 0), (.26, .16), (.10, .28), (.22, .46), (.08, .62), (.17, .80), (.06, .98), (.12, 1.14), (.03, 1.32), (0, 2.1)], GOLD, 5 if lo else 8, glow=.15, gloss=.5).move(0, y + .98, 0)); return dict(mesh=join(*o).turn(0, 22.5, 0), meta=dict(two=1, halo=hl))
def moongate():
    """a white garden wall with a round door in it"""
    W, H, r, y0, n = 3.1, 2.75, 1.22, 1.20, 24; a = np.linspace(0, 2 * pi, n + 1); I = np.stack([cos(a) * r, y0 + sin(a) * r], 1); k = np.minimum(W / np.maximum(np.abs(cos(a)), 1e-6), np.where(sin(a) > 0, (H - y0), y0 + .4) / np.maximum(np.abs(sin(a)), 1e-6)); O = np.stack([cos(a) * k, y0 + sin(a) * k], 1); o = []
    for s in (-1, 1): z = s * .2; P = A([[(x, y, z) for x, y in I], [(x, y, z) for x, y in O]]); P = P[:, ::-1] if s < 0 else P; o.append(sheet(P, limewash(P), 'plaster', nn=(0, 0, s)))
    o += [sheet([[(x, y, z) for x, y in I[::-1]] for z in (-.2, .2)][::-1], (.80, .78, .72), 'plaster'), hoop(np.stack([cos(a[:-1]) * (r + .13), y0 + sin(a[:-1]) * (r + .13)], 1), .13, .10, TILE2, 'stone', -.18), coping(2 * W + .1, H, .40, .26, .34)] + [sheet([[(s * W, y, -.2 * s_) for s_ in ((1, -1) if s > 0 else (-1, 1))] for y in (-.4, H)], WHITE, 'plaster', nn=(s, 0, 0)) for s in (-1, 1)]
    for s in (-1, 1): o += [lattice(.66, .66, 'step', s * 2.2, 1.25, -.21, paper=(.20, .27, .24), glow=0, c=TILE2, t=.045), foliage(34, (s * 2.2, .0, -.55), (.85, .60, .35), .30, (.20, .34, .10), (.52, .66, .24), 4 + s)]; q = R(6 + s); n = 14; P = np.stack([s * 2.2 + q.uniform(-.75, .75, n), q.uniform(.25, .62, n), -.60 - q.uniform(.05, .28, n)], 1); o.append(flowers(P, A([(0, .7, -1)] * n), .12, [PINK, (.99, .84, .88), (.92, .34, .46)], 3, k=0))
    return dict(mesh=join(*o), meta=dict(two=1))
def boat(lo=False):
    """a black-awning boat; stands on the bed of the canal, its waterline is at y = 1.66"""
    wl, L = 1.66, 2.45; t = np.linspace(-1, 1, 5 if lo else 11); k = np.abs(t); w = .20 + .50 * (1 - k ** 3.2) ** .8; g = wl + .34 + .34 * k ** 3; b = wl - .55 + .72 * k ** 3.4; z = t * L; n = len(t); H = [[(w[i] * a, g[i] * v + b[i] * (1 - v), z[i]) for a, v in ((1.0, 1), (.90, .50), (.52, 0), (-.52, 0), (-.90, .50), (-1.0, 1))] for i in range(n)]; hc = (.30, .22, .17); o = [sheet(H, A([[tone(hc, 1.3), hc, tone(hc, .7), tone(hc, .7), hc, tone(hc, 1.3)]] * n), 'wood'), sheet([[(-w[i] * .94, g[i] - .07, z[i]), (w[i] * .94, g[i] - .07, z[i])] for i in range(n)], tone(OAK, .92), 'wood', nn=(0, 1, 0))]
    o += [sheet([[(s * (w[i] - .03) - .055, g[i] + .02, z[i]), (s * (w[i] - .03) + .055, g[i] + .02, z[i])] for i in range(n)], tone(RWL, 1.05), 'wood', nn=(0, 1, 0)) for s in (-1, 1)] + [sheet([[(s_ * (-.20), g[e] - .30, s_ * L * 1.005), (s_ * .20, g[e] - .30, s_ * L * 1.005)][::-1 if s_ > 0 else 1][::1], [(s_ * (-.21), g[e] + .02, s_ * L * 1.005), (s_ * .21, g[e] + .02, s_ * L * 1.005)][::-1 if s_ > 0 else 1]], tone(hc, 1.2), 'wood', nn=(0, 0, s_)) for e, s_ in ((0, -1), (n - 1, 1))]
    for zc, l, r, h in ((-.78, .80, .60, .66), (.10, .98, .665, .80), (.98, .80, .60, .66)):
        th = np.linspace(pi, 0, 5 if lo else 9); arc = lambda k, z: [(cos(u) * r * k, wl + .30 + (sin(u) ** .8) * h * k, z) for u in th]; o += [sheet([arc(1, zc - l / 2), arc(1, zc + l / 2)], (.20, .20, .215), 'straw'), sheet([arc(.97, zc - l / 2)[::-1], arc(.97, zc + l / 2)[::-1]], (.42, .31, .21), 'straw')]
        if not lo: o += [sheet([arc(.95, zz), arc(1.045, zz)], BAM2, 'plain', nn=(0, 0, -1)) for zz in (zc - l / 2 - .01,)] + [sheet([arc(1.012, zz - .025), arc(1.012, zz + .025)], tone(BAM2, .92), 'plain') for zz in (zc - l / 2 + .03, zc + l / 2 - .03, zc)]
    o.append(lantern(.18, .30, 0 if lo else 1, .05, .14).move(0, wl + 1.02, -1.30))
    if not lo: o += [tube([[.50, wl + .95, 1.55], [.80, wl - .10, 2.9]], .03, OAK, 5, 'wood'), box(.18, .55, .05, tone(OAK, .9), .01, 'wood', (.80, wl - .52, 2.92)).turn(-14, 0, 0, (.80, wl, 2.92)), lathe([(.17, 0), (.22, .20), (.23, .24), (0, .20)], STRAW, 8, 'straw').move(-.10, wl + .32, -1.78), foliage(16, (-.10, wl + .56, -1.78), (.22, .20, .22), .18, (.22, .36, .10), (.52, .66, .24), 2), flowers(A([(-.2, wl + .74, -1.85), (0, wl + .78, -1.80), (-.1, wl + .72, -1.95), (.06, wl + .70, -1.92), (-.24, wl + .66, -1.92)]), A([(0, 1, -.6)] * 5), .09, [PINK, (.99, .86, .90)], 2, k=0)]
    return dict(mesh=join(*o), meta=dict(two=1, halo=[warm(0, wl + .78, -1.30, 1.5)]))
# ---------- trees and plants
def trunk(h, r, seed=1, lean=.3, branches=3, c=(.36, .31, .25), top=.45, spread=1.2, n=8, tw=.10):
    q = R(seed); p = A([[0, -.35, 0], [q.normal() * tw - lean * .10, h * .30, q.normal() * tw], [lean * .42, h * .64, q.normal() * tw], [lean, h, q.normal() * tw * 1.4]]); m = [tube(line(p, 8), np.interp(np.linspace(0, 1, 8), [0, .3, .64, 1], [r * 1.4, r * .94, r * .74, r * top]), c, n, 'bark')]
    for k in range(4): a = k / 4 * 6.28 + q.uniform(-.3, .3); m.append(tube([[cos(a) * r * .4, .20, sin(a) * r * .4], [cos(a) * r * 1.5, .03, sin(a) * r * 1.5], [cos(a) * r * 2.2, -.10, sin(a) * r * 2.2]], [r * .55, r * .38, r * .1], c, 5, 'bark', caps=False))
    for k in range(branches): a = k / branches * 6.28 + q.uniform(-.4, .4); b = p[2] + (p[3] - p[2]) * q.uniform(-.1, .7); e = b + A([cos(a) * spread, h * q.uniform(.24, .40), sin(a) * spread]); m.append(tube([b, (b + e) / 2 + [0, -.10, 0], e], [r * .5, r * .34, r * .14], c, 5, 'bark', caps=False))
    return join(*m), p[3]
def bend(m, lo, hi, k): return m.swayby(lambda v: k * np.clip((v[:, 1] - lo) / (hi - lo), 0, 1) ** 1.2)
def thin(h, r, lean, c): return tube([[0, -.3, 0], [lean * .42, h * .62, 0], [lean, h + .5, 0]], [r * 1.2, r * .8, r * .4], c, 5, 'bark', caps=False)
def fronds(seed, n, L, long, w, cin, cout, floor_, wide=1.0):
    """willow: long thin branches that hang down from the lumps of the crown. floor_(x, z) = how low they may reach"""
    q = R(seed); ar = A([l[3] ** 2 for l in L]); i = q.choice(len(L), n, p=ar / ar.sum()); C = A([l[:3] for l in L])[i]; r_ = A([l[3] for l in L])[i]; a = q.uniform(0, 2 * pi, n); d = np.stack([cos(a), a * 0, sin(a)], 1); u = np.sqrt(q.uniform(.12, 1, n)); p0 = C + d * (u * r_)[:, None] + np.stack([a * 0, r_ * .80 * np.sqrt(1.02 - u ** 2), a * 0], 1); l = q.uniform(*long, n) * (.55 + .45 * u); p1 = p0 + d * (.20 + .22 * u)[:, None] - A((0, 1, 0)) * (.10 * l)[:, None]; end = p1 + d * .14 - A((0, 1, 0)) * l[:, None]; end[:, 1] = np.maximum(end[:, 1], floor_(end[:, 0], end[:, 2]) + q.uniform(0, .5, n)); p2 = p1 * .52 + end * .48 + d * .10; b = np.stack([-sin(a), a * 0, cos(a)], 1) * cos(q.uniform(-.7, .7, n))[:, None] + d * .35 * q.uniform(-1, 1, n)[:, None]; ww = w * wide * q.uniform(.8, 1.2, n)
    V_ = np.stack([p0 - b * ww[:, None] * .40, p0 + b * ww[:, None] * .40, p1 - b * ww[:, None] * .5, p1 + b * ww[:, None] * .5, p2 - b * ww[:, None] * .46, p2 + b * ww[:, None] * .46, end - b * ww[:, None] * .16, end + b * ww[:, None] * .16], 1).reshape(-1, 3); j = np.arange(n)[:, None] * 8; f = np.concatenate([j + A(t_) for t_ in ((0, 1, 3), (0, 3, 2), (2, 3, 5), (2, 5, 4), (4, 5, 7), (4, 7, 6))]); k = np.clip(u * .75 + q.uniform(-.2, .35, n), 0, 1); ro = A((.0, .30, .65, 1.0)); c = mix(np.broadcast_to(V(*cin), (n, 3)), V(*cout), k)[:, None] * (.90 + .16 * ro)[None, :, None]
    mid = C.mean(0) - (0, .6, 0); N = unit(unit(V_ - mid) + A((0, .35, 0))); m = Mesh(V_, f, np.repeat(c, 2, 1).reshape(-1, 3), 'plain', np.tile(A([(x, y) for y in (.02, .34, .68, .995) for x in (.05, .95)]), (n, 1)), N, leaf=1); m.cell[:] = 7; m.sway = np.tile(np.repeat(.22 + .75 * ro ** 1.5, 2), n).astype(F); m.ao = np.repeat(np.clip(.45 + .30 * k[:, None] + .30 * ro[None] * u[:, None], 0, 1), 2, 1).reshape(-1).astype(F); return m
def willow(seed, h, r, lean, lumps, n=165, long=(1.3, 2.9), w=.29, low=lambda x, z: 0 * x + .55):
    def f():
        c = (.37, .32, .25); t, top = trunk(h, r, seed, lean, 4, c, .5, 1.0); L = [(top[0] + x, top[1] + y, top[2] + z, rr) for x, y, z, rr in lumps]; cin, cout = (.27, .43, .12), (.66, .80, .33); hi = max(l[1] + l[3] for l in L); cr = lambda k, s: crown([(l[:3], (l[3] * .98, l[3] * .80, l[3] * .98)) for l in L], k, s, (.34, .50, .15), (.74, .86, .38), seed, 'slender', up=.15)
        return dict(mesh=join(bend(t, 1, hi, .35), bend(cr(78, 1.0), 1, hi, .5), fronds(seed, n, L, long, w, cin, cout, low)), far=join(thin(h, r, lean, c), bend(cr(22, 1.7), 1, hi, .5), fronds(seed + 1, n // 4, L, long, w, cin, cout, low, 3.0)), meta=dict(leafy=1, two=1, aofar=2.6))
    return f
def peach(seed, h, r, lean, lumps, count=440, size=.80, cin=(.80, .36, .49), cout=(.985, .78, .84), fallen=(0, 0, 2.4), deep=(.95, .60, .70)):
    def f():
        c = (.29, .22, .195); t, top = trunk(h, r, seed, lean, 5, c, .55, 1.15, tw=.16); L = [((top[0] + x, top[1] + y, top[2] + z), rr) for x, y, z, rr in lumps]; hi = max(l[0][1] + l[1] for l in L); q = R(seed)
        def cr(k, s, sd):
            m = crown(L, k, s, cin, cout, sd, 'blossom'); nn = len(m.v) // 4; w = q.uniform(0, 1, nn) < .26; g = q.uniform(0, 1, nn) < .05; m.c = np.where(np.repeat(w, 4)[:, None], V(*deep) * (.8 + .3 * np.repeat(q.uniform(0, 1, nn), 4)[:, None]), m.c).astype(F); m.c = np.where(np.repeat(g, 4)[:, None], V(.99, .90, .92), m.c).astype(F); return bend(m, 1.2, hi, .42)
        n = 54; a = q.uniform(0, 6.28, n); d = np.sqrt(q.uniform(0, 1, n)) * fallen[2]; P = np.stack([fallen[0] + cos(a) * d, np.full(n, .035), fallen[1] + sin(a) * d], 1); pe = leaves(P, np.stack([q.normal(size=n) * .2, np.ones(n), q.normal(size=n) * .2], 1), .17, A([(.97, .72, .79)] * n) * q.uniform(.9, 1.05, (n, 1)), 3, sway=0)
        return dict(mesh=join(bend(t, 1, hi, .3), cr(count, size, seed), pe), far=join(thin(h, r, lean, c), cr(int(count * .19), size * 2.1, seed + 1)), meta=dict(leafy=1, aofar=3.0))
    return f
def bamboo():
    q = R(6); o, g, P, N = [], [], [], []; n = 9
    for i in range(n):
        a = i * 2.4; d = .28 + .72 * (i / n) ** .6; h = q.uniform(4.2, 6.0); b = A((cos(a) * d, 0, sin(a) * d)); out = A((cos(a), 0, sin(a))) * q.uniform(.4, 1.1); p = line([b - (0, .2, 0), b + out * .12 + (0, h * .5, 0), b + out * .55 + (0, h * .85, 0), b + out * 1.15 + (0, h * .97, 0)], 6); c = tone(BAM if i % 3 else (.68, .72, .32), q.uniform(.85, 1.1)); o.append(tube(p, [.075, .072, .064, .05, .034, .015], c, 5, 'plain', caps=False, gloss=.25)); o += [lathe([(.080, -.02), (.088, 0), (.080, .02)], tone(c, .62), 5).move(*(p[0] + (p[2] - p[0]) * t)) for t in (.28, .52, .78)]; g += [tube(p[[0, 2, 5]], [.09, .07, .02], c, 3, caps=False)] if i % 2 == 0 else []
        for t in q.uniform(.36, 1.0, 13): j = t * 5; k = min(int(j), 4); c0 = p[k] + (p[k + 1] - p[k]) * (j - k); e = unit(q.normal(size=3) * (1, .3, 1)); P.append(c0 + e * q.uniform(.15, .5)); N.append(e + (0, .5, 0))
    P, N = A(P), A(N); k = np.clip((P[:, 1] - 1.8) / 4, 0, 1) * .7 + q.uniform(0, .3, len(P)); C = mix(np.broadcast_to(V(.26, .42, .12), P.shape), V(.66, .80, .32), k); up = unit(N * (1, 0, 1) + A((0, -.55, 0))); mk = lambda i, s: bend(cards(P[i], N[i], s * q.uniform(.8, 1.2, len(i)), C[i], 'slender', 3, puff=(0, 2.6, 0), up=up[i]), .8, 6, .55); m = mk(np.arange(len(P)), .98); m.ao = np.repeat(.5 + .5 * k, 4).astype(F); return dict(mesh=join(bend(join(*o), .8, 6, .5), m), far=join(bend(join(*g), .8, 6, .5), mk(np.arange(0, len(P), 4), 1.7)), meta=dict(leafy=1, aofar=2.4))
def shrub(seed, lumps, n, size, cin, cout, cell='broad', fl=0, fs=.30, cols=(PINK,), blade=0):
    """a round garden bush; fl = how many bunches of flowers sit on it"""
    def f():
        m = bend(crown(lumps, n, size, cin, cout, seed, cell), 0, 1.4, .16); o = [m]
        if fl:
            q = R(seed); C = A([l[0] for l in lumps], float); r_ = A([np.ones(3) * l[1] for l in lumps]); i = q.integers(0, len(lumps), fl * 3); d = unit(q.normal(size=(fl * 3, 3)) * (1, 1, 1.1) + A((0, .35, -.25))); P = C[i] + d * r_[i] * .98; ok = (P[:, 1] > .12) & np.all(A([np.linalg.norm((P - C[j]) / r_[j], axis=1) > .93 for j in range(len(lumps))]), 0); P, d = P[ok][:fl], d[ok][:fl]; o.append(bend(cards(P, d + A((0, .15, -.15)), fs * q.uniform(.75, 1.25, len(P)), A([cols[k % len(cols)] for k in range(len(P))]) * q.uniform(.9, 1.06, (len(P), 1)), 'blossom', seed, puff=(0, -.2, 0), sway=0), 0, 1.4, .16))
        return dict(mesh=join(*o), meta=dict(leafy=1, aofar=1.0))
    return f
def blades(n, r, h, w, cin, cout, seed, lean=.55):
    """long narrow leaves from one root"""
    q = R(seed); v, f, C, S_ = [], [], [], []
    for i in range(n):
        a = q.uniform(0, 6.28); d = A((cos(a), 0, sin(a))); s = A((-sin(a), 0, cos(a))) * w * q.uniform(.7, 1.2); b = d * q.uniform(min(.02, r), r) + A((0, -.03, 0)); H = h * q.uniform(.65, 1.1); l = lean * q.uniform(.2, 1.0) * H; j = len(v); m = b + d * l * .35 + (0, H * .62, 0); t = b + d * l + (0, H * q.uniform(.86, 1.0), 0); v += [b - s, b + s, m - s * .85, m + s * .85, t]; f += [(j, j + 1, j + 3), (j, j + 3, j + 2), (j + 2, j + 3, j + 4)]; c = mix(A(cin), A(cout), q.random()); C += [c * .62, c * .62, c, c, c * 1.14]; S_ += [0, 0, .06, .06, .18]
    m = Mesh(v, f, np.clip(A(C), 0, 1), nn=[(0, 1, 0)] * len(v), leaf=1); m.sway = A(S_).astype(F); return m
def iris():
    q = R(3); o = [blades(17, .20, .78, .030, (.20, .36, .13), (.46, .62, .26), 3)]
    for x, y, z, c in ((-.10, .80, -.06, (.42, .32, .78)), (.14, .70, .04, (.55, .42, .86)), (.02, .60, -.18, (.38, .28, .72)), (-.20, .62, .12, (.60, .50, .90))): o += [blades(1, .01, y, .010, (.3, .48, .18), (.3, .48, .18), 1, 0).move(x, 0, z), lay(flower(.13, c, GOLD, 3, -.45, 0), (x, y, z), (0, 1, -.35), q.uniform(0, 120)), lay(flower(.09, tone(c, 1.2), GOLD, 3, .9), (x, y + .015, z), (0, 1, -.35), q.uniform(0, 120))]
    return dict(mesh=join(*o), meta=dict(two=1, noshade=1, max=88))
def tuft(seed, cols):
    def f(): q = R(seed); n = 7; a = q.uniform(0, 6.28, n); d = q.uniform(.05, .26, n); y = q.uniform(.16, .30, n); P = np.stack([cos(a) * d, y, sin(a) * d], 1); return dict(mesh=join(blades(20, .20, .34, .022, (.24, .40, .12), (.54, .70, .24), seed, .8), flowers(P, A([(0, 1, -.5)] * n), .062, cols, seed, tilt=.1)), meta=dict(two=1, noshade=1, max=88))
    return f
def lilypads(seed, spec, fl):
    """lotus on the canal: leaves on stalks from just over the water (y = 1.66) to knee height, so that they look right at any water level"""
    def f():
        q = R(seed); o = []
        for x, y, z, r in spec: c = mix(A((.26, .50, .22)), A((.48, .70, .34)), q.random()); o += [lotusleaf(r, tuple(c), 9, .10 + .10 * (y > .25), int(q.integers(99))).turn(q.uniform(-12, 6), 0, q.uniform(-10, 10)).move(x, 1.66 + y, z)] + ([tube([[x, .9, z], [x, 1.66 + y, z]], .018, (.36, .52, .24), 3, caps=False)] if y > .12 else [])
        for x, y, z, r, k in fl: o += [lotus(r, (.97, .58, .70) if k else (.98, .90, .92), 8, 1.0 if r > .15 else .3, r > .15).move(x, 1.66 + y, z), tube([[x, .9, z], [x, 1.68 + y, z]], .016, (.40, .56, .26), 3, caps=False)]
        return dict(mesh=join(*o), meta=dict(two=1, max=88, ground=False, noshade=1))
    return f
LA = lilypads(1, [(0, .06, 0, .42), (.62, .10, .28, .36), (-.58, .05, .35, .40), (.30, .30, -.55, .38), (-.35, .46, -.42, .34), (.95, .06, -.42, .30), (-1.0, .10, -.20, .33), (.10, .62, .62, .32)], [(.10, .72, -.18, .24, 1), (-.72, .60, .02, .20, 1), (.62, .52, -.10, .10, 1)]); LB = lilypads(2, [(0, .05, 0, .38), (.55, .06, .20, .32), (-.50, .08, .10, .34), (.18, .24, -.48, .30), (-.25, .05, .60, .30)], [(.22, .46, .10, .20, 0), (-.34, .34, -.22, .10, 0)])
def pebbles(): return dict(mesh=join(*[mossy(blob((a, b, c_), tone(STONE2, k), (x, b * .45, z), 1, .10, 1.6, i, mat='stone'), i, .5, 1.0, 5, .07) for i, (x, z, a, b, c_, k) in enumerate(((0, 0, .34, .24, .27, 1.05), (.44, .12, .19, .13, .17, 1.2), (-.36, -.16, .15, .10, .14, .95)))]), meta=dict(max=88, noshade=1))
def steps(): q = R(2); return dict(mesh=join(*[lathe([(r, -.1), (r, .045), (r * .86, .075), (0, .08)], tone(STONE, k), 7, 'stone', sharp=30).scale(1, 1, .8).turn(0, q.uniform(0, 60), 0).move(x, 0, z) for x, z, r, k in ((0, -1.35, .36, 1.0), (.16, -.62, .40, .92), (-.10, .12, .37, 1.04), (.14, .84, .39, .95), (-.06, 1.55, .35, 1.0))]), meta=dict(noshade=1, max=88))
# ---------- small things of the town
def lamp():
    """a post with a little roofed lamp"""
    o = [lathe([(.26, -.2), (.27, .05), (.21, .10), (.23, .22), (.15, .30), (0, .31)], STONE, 8, 'stone', sharp=40), tube([[0, .28, 0], [0, 2.12, 0]], .070, RW2, 6, 'wood', caps=False), lathe([(.07, 2.02), (.26, 2.14), (.27, 2.19), (0, 2.20)], RW, 6, 'wood', sharp=30), lathe([(.17, 2.19), (.225, 2.44), (.20, 2.66)], PAPER, 6, glow=.95, sharp=25), tent(6, .50, .30, .10, 2, 4, hips=.022).move(0, 2.68, 0), lathe([(.05, 0), (.065, .05), (.025, .10), (0, .20)], GOLD, 6, glow=.2).move(0, 2.96, 0)]; o += [tube([[cos(a) * .185, 2.18, sin(a) * .185], [cos(a) * .245, 2.44, sin(a) * .245], [cos(a) * .215, 2.70, sin(a) * .215]], .018, RW2, 3, caps=False) for a in np.arange(6) / 6 * 2 * pi]
    return dict(mesh=join(*o), meta=dict(two=1, halo=[warm(0, 2.44, 0, 1.7, 1.1)]))
def stall():
    """a tea stall: striped cloth roof on bamboo, steamers, a pot of tea, two stools"""
    q = R(3); o = [tube([[x, -.1, z], [x * .98, h, z]], .055, BAM2, 6, 'plain', caps=False) for x in (-1.75, 1.75) for z, h in ((-1.0, 2.52), (1.0, 3.05))]; n = 10; xs = np.linspace(-2.05, 2.05, n + 1); prof = [(-1.45, 2.36), (-.9, 2.50), (-.1, 2.70), (.6, 2.95), (1.25, 3.22)]; st = [(.90, .20, .16), (.97, .92, .80)]; P = A([[(x, y - .10 * (1 - (x / 2.05) ** 2) * sin(pi * i / 4) - .02 * (j % 2), z) for j, x in enumerate(xs)] for i, (z, y) in enumerate(prof)]); C = A([[st[j % 2] for j in range(n)]] * 4) * A((1.0, 1.03, .98, .95))[:, None, None]; o += [tiles(P, C, 'cloth', sway=.03), tiles([[(x, 2.36 - .34 * (.62 if j % 2 == 0 else 1), -1.50) for j, x in enumerate(np.linspace(-2.05, 2.05, 2 * n + 1))], [(x, 2.37, -1.45) for x in np.linspace(-2.05, 2.05, 2 * n + 1)]], A([[st[(j // 2) % 2] for j in range(2 * n)]]), 'cloth', nn=(0, 0, -1), sway=.06)]
    o += [box(3.0, .84, .74, OAK, .02, 'wood', (0, 0, -.55), grain='x'), box(3.2, .07, .90, tone(OAK, 1.18), .02, 'wood', (0, .84, -.55), grain='x'), curtain(2.6, 0, .82, -.95, 4, .52), steamer(.30, 2, .91).move(-1.05, 0, -.55), steamer(.25, 1, .91).move(-.42, 0, -.45), join(lathe([(.12, 0), (.19, .10), (.17, .22), (.08, .28), (.10, .30), (.03, .33), (0, .37)], CELA, 9, gloss=.8), tube([[.15, .10, 0], [.26, .16, 0], [.31, .27, 0]], [.035, .026, .018], CELA, 5, gloss=.8), tube(line([(-.14, .22, 0), (-.28, .22, 0), (-.27, .10, 0), (-.16, .08, 0)], 6), .018, OAK, 4)).turn(0, 40, 0).move(.32, .91, -.62)] + [lathe([(.045, 0), (.075, .09), (.05, .07), (0, .05)], (.95, .95, .92), 7, gloss=.7).move(x, .91, z) for x, z in ((.62, -.78), (.82, -.68))] + [jar(.20, .40, n=8, tags=()).move(1.22, .91, -.48), jar(.36, .70, n=9, tags=(262,)).move(1.95, 0, .3)] + [join(lathe([(.21, .40), (.22, .47), (0, .48)], tone(OAK, 1.1), 9, 'wood', sharp=40), *[beam((cos(a) * .19, -.02, sin(a) * .19), (cos(a) * .12, .42, sin(a) * .12), .05, .05, OAK) for a in (.6, 2.7, 4.8)]).move(x, 0, z) for x, z in ((-.85, -1.55), (.75, -1.65))] + [lantern(.22, .38, 1, .08).move(x, 2.40, -1.38) for x in (-1.72, 1.72)]
    return dict(mesh=join(*o), meta=dict(two=1, halo=[warm(x, 2.10, -1.38, 1.6) for x in (-1.72, 1.72)] + [warm(0, 1.7, -.6, 2.8, .25)]))
def lion():
    """a small stone lion on a block"""
    M = S.Model('l'); c = tone(STONE, .98); [M.add(f, 'b', k) for f, k in ((S.ell((0, .80, .10), (.24, .32, .28)), 0), (S.ell((0, .95, -.10), (.23, .26, .20)), .10), (S.ball((0, 1.30, -.16), .215), .06), (S.ell((0, 1.235, -.345), (.135, .105, .11)), .05), (S.ell((0, 1.265, -.44), (.055, .035, .04)), .02), (S.cone((0, .62, .34), (0, .98, .44), .07, .10), .06), (S.ball((-.17, .60, -.30), .13), .02))]; [M.add(f, 'b', k, mirror=True) for f, k in ((S.cone((.135, .50, -.22), (.12, .92, -.12), .078, .10), .05), (S.ell((.135, .50, -.27), (.085, .055, .12)), .03), (S.ell((.21, .62, .16), (.12, .19, .21)), .05), (S.ell((.17, 1.47, -.12), (.055, .085, .04)), .03))]
    for i in range(11): a = i / 11 * 2 * pi; M.add(S.ball((cos(a) * .205, 1.27 + sin(a) * .20, -.05 + .05 * abs(sin(a))), .082), 'b', .02)
    [M.add(S.ball((x, 1.12, .02), .085), 'b', .02) for x in (-.16, 0, .16)]; m = sdf(M, 760, .026, c, 'stone'); m = m.paint(lambda v, n: mix(np.broadcast_to(V(*c), v.shape) * (.86 + .22 * fbm(v * 5, 3, 1))[:, None], V(.50, .56, .36), smooth(.62, .35, v[:, 1]) * .4)); o = [m, box(.78, .34, .98, tone(STONE, .92), .03, 'stone', (0, 0, .02)), box(.88, .12, 1.08, tone(STONE, 1.03), .03, 'stone', (0, .34, .02))] + [blob(.030, (.10, .09, .09), (s * .085, 1.345, -.345), 1, gloss=.9) for s in (-1, 1)] + [rect(-.24, .24, .08, .28, -.49, tone(STONE, .80), 'stone')]
    return dict(mesh=join(*o), meta=dict(two=1))
def clothline():
    """dyed cloth drying on bamboo poles"""
    q = R(5); o = [tube([[-2.15, 2.18, 0], [2.15, 2.22, 0]], .040, BAM2, 6)]
    for s in (-1, 1): o += [tube([[s * 1.95 + d * .30, -.1, d * .55], [s * 1.95 - d * .07, 2.42, -d * .14]], .036, BAM, 5) for d in (-1, 1)]
    for x, w, h, c, k in ((-1.28, .92, 1.50, INDIGO, 0), (-.18, 1.08, 1.68, (.93, .92, .87), 1), (.92, .84, 1.36, (.86, .30, .34), 2), (1.62, .40, 1.05, (.20, .36, .62), 0)):
        P = A([[(x + u * w / 2, 2.20 - v * h, -.05 + .07 * sin(u * 4 + x * 3) * v + .05 * v) for u in np.linspace(-1, 1, 5)] for v in (1, .75, .5, .25, .0)]); m = sheet(P, A([[tone(c, t)] * 5 for t in (.88, .94, 1.0, 1.05, 1.1)]), 'cloth'); m.sway = np.repeat((.16, .11, .07, .03, 0), 5).astype(F); f2 = (.94, .94, .90) if k != 1 else INDIGO; o += [m] + [lay(flower(r, f2, f2, 5 if k != 2 else 6, .02, 0).set(sway=.09), (x + a * w, 2.20 - b * h, -.10 - .03 * b + .07 * sin(a * 8 + x * 3) * b), (0, 0, -1), q.uniform(0, 72)) for a, b, r in (((0, .30, .17), (-.24, .62, .12), (.24, .66, .12), (.0, .86, .11)) if w > .5 else ((0, .3, .10), (0, .7, .10)))]
    return dict(mesh=join(*o, lathe([(.26, 0), (.34, .24), (.36, .27), (.30, .24), (0, .20)], STRAW, 10, 'straw').move(-.4, 0, -.65)), meta=dict(two=1))
def sign():
    """arrow boards on a post, a small tiled roof on top; no words"""
    ar = lambda w, y, s, c: join(Mesh([(s * a, y + b, z) for z in (-.13, -.05) for a, b in ((-.42, -.15), (w, -.15), (w + .24, 0), (w, .15), (-.42, .15), (-.26, 0))], [(k, k + 1, 5) if s < 0 else (k + 1, k, 5) for k in range(4)] + [t for k in range(6) for t in ((k, (k + 1) % 6, (k + 1) % 6 + 6), (k, (k + 1) % 6 + 6, k + 6))], c, 'wood'), lay(flower(.085, GOLD, (.98, .9, .6), 5, .05), (s * .08, y, -.14), (0, 0, -1), 18)); return dict(mesh=join(box(.13, 1.62, .13, RW2, .015, 'wood', (0, -.1, 0)), ar(.42, 1.22, 1, OAK), ar(.36, .82, -1, tone(RWL, 1.05)), roof(.66, .16, .30, .24, 2, ridge=.035).move(0, 1.52, 0), lathe([(.20, -.05), (.20, .10), (.13, .16)], STONE, 7, 'stone')), meta=dict(two=1))
def swallows():
    """five swallows"""
    q = R(4); o = []
    for x, y, z, w, a in ((0, 0, 0, .35, 10), (.95, .30, .5, -.10, 25), (-.85, .22, .7, .50, -15), (.40, -.35, 1.3, .15, 5), (-1.5, .60, -.3, .25, -30)):
        k = (.10, .13, .24); b = [lathe([(0, -.22), (.045, -.12), (.062, .02), (.050, .13), (0, .20)], k, 6).turn(90, 0, 0).paint(lambda v, n: np.where((v[:, 1:2] < -.012), np.where(v[:, 2:3] > .11, V(.74, .26, .16), V(.94, .91, .86)), V(*k)))] + [Mesh([(s * .03, 0, .08), (s * .03, 0, -.07), (s * .24, w * .22, .05), (s * .22, w * .20, -.10), (s * .52, w * .30, -.16)], [(0, 2, 3), (0, 3, 1), (2, 4, 3)] if s > 0 else [(0, 3, 2), (0, 1, 3), (2, 3, 4)], k) for s in (-1, 1)] + [Mesh([(s * .012, 0, -.16), (s * .045, 0, -.18), (s * .10, .01, -.42)], [(0, 1, 2)], k) for s in (-1, 1)]; o.append(join(*b).scale(1.25, 1.25, 1.25).turn(q.uniform(-10, 10), a, q.uniform(-14, 14)).move(x, y, z))
    return dict(mesh=join(*o), meta=dict(two=1, ground=False, noshade=1))
def kite():
    """a kite shaped like a swallow, with a painted pattern"""
    K = (.12, .17, .36); Rd = (.92, .22, .16); Y = (.99, .76, .24); T_ = (.20, .60, .62); Wh = (.98, .95, .88); o = []
    for s in (-1, 1):
        a = np.linspace(0, 1, 6); top = np.stack([s * (.16 + .98 * a), .42 + .30 * sin(a * 2.2) - .10 * a, -.06 + .16 * a ** 2], 1); low = np.stack([s * (.16 + .86 * a), -.02 + .34 * a ** 1.4, .02 + .16 * a ** 2], 1); W_ = A([low * (1 - t) + top * t for t in (0, .22, .50, .78, 1)]); C = A([[K, K, K, K, K], [Rd, T_, Y, T_, Rd], [Y, Rd, Wh, Rd, Y], [K, T_, K, T_, K]]); o.append(tiles(W_ if s > 0 else W_[:, ::-1], C if s > 0 else C[:, ::-1], 'plain', nn=(0, .15, -1))); a = np.linspace(0, 1, 5); l_, r_ = [np.stack([s * (.05 + .10 * a + w * (1 - .3 * a) + .20 * a ** 2), -.42 - .95 * a, .05 + .1 * a], 1) for w in (0, .20)]; o.append(tiles([(l_[i], r_[i]) if s > 0 else (r_[i], l_[i]) for i in range(4, -1, -1)], A([[K], [Y], [K], [Rd]]), 'plain', nn=(0, .1, -1), sway=.25))
    P = lambda k, z, c: disc([(cos(t) * .23 * k, (-.02 if k > .5 else -.08) + sin(t) * .52 * k, z) [:2] for t in np.arange(12) / 12 * 2 * pi], z, c); o += [P(1.0, -.07, K), P(.72, -.085, Wh), P(.40, -.10, Rd), disc(ngon(12, .19, 0, .56), -.09, K), *[disc(ngon(10, .070, s * .085, .60), -.105, Wh) for s in (-1, 1)], *[disc(ngon(8, .036, s * .085, .60), -.115, K) for s in (-1, 1)], disc([(-.05, .50), (0, .40), (.05, .50)], -.11, Y), tube(line([(0, .1, -.10), (.1, -1.6, -.9), (.5, -4.2, -1.6), (1.2, -7.0, -1.9)], 7), .010, (.95, .93, .88), 3, caps=False)]; return dict(mesh=join(*o).turn(-18, 0, 8), meta=dict(two=1, ground=False, noshade=1))
def quay(rail=False):
    """the stone edge along the canal: 3.8 long, its wall goes down into the water on the -Z side"""
    def f():
        q = R(7 + rail); o = []; X = (-1.9, -.98, .06, .92, 1.9)
        for x0, x1 in zip(X[:-1], X[1:]): d = q.uniform(-.012, .012); k = q.uniform(.92, 1.06); c = tone((.86, .84, .775), k); g = .012; w_ = (.36, .43, .33); o.append(sheet([[(x, y + d, z) for x in (x0 + g, x1 - g)] for z, y in ((-.21, -1.6), (-.21, -.45), (-.21, .115), (-.175, .15), (.175, .15), (.21, .115), (.21, -.22))], A([[w_] * 2, [tone(c, .72)] * 2, [tone(c, .95)] * 2, [c] * 2, [c] * 2, [tone(c, .92)] * 2, [(.50, .56, .40)] * 2]), 'stone', nn='flat'))
        P = np.stack([q.uniform(-1.9, 1.9, 9), np.full(9, .02), np.full(9, .23)], 1); o.append(leaves(P, A([(0, .8, 1)] * 9), .13, A([tone(MOSS, 1.1)] * 9) * q.uniform(.8, 1.2, (9, 1)), 2, sway=0))
        if rail: o += [box(.17, .56, .17, STONE, 0, 'stone', (x, .14, 0)) for x in (-1.80, 0, 1.80)] + [lathe([(.115, 0), (.125, .07), (.06, .12), (.11, .20), (0, .31)], tone(STONE, 1.06), 6, 'stone', sharp=50).move(x, .70, 0) for x in (-1.80, 0, 1.80)] + [beam((-1.9, y, 0), (1.9, y, 0), .11, .10, tone(STONE, k), 'stone') for y, k in ((.62, 1.05), (.34, .95))]
        return dict(mesh=join(*o), meta=dict(two=1, noshade=0 if rail else 1, max=0 if not rail else 0))
    return f
def lampline(lo=False):
    """lanterns on a rope across the road (the road runs along X here)"""
    o = []; y = lambda z: 4.72 + .62 * (z / 5.35) ** 2; z = np.linspace(-5.35, 5.35, 7 if lo else 13); o.append(tube(np.stack([z * 0, y(z), z], 1), .020, (.42, .24, .16), 3, caps=False)); hl = []
    for s in (-1, 1): o += [tube([[0, -1.6, s * 5.42], [0, 5.62, s * 5.38]], [.085, .065], RW2, 4 if lo else 6, 'wood')] + ([] if lo else [lathe([(.10, 5.60), (.12, 5.66), (.05, 5.74), (0, 5.84)], GOLD, 6).move(0, 0, s * 5.38), lathe([(.19, -.2), (.19, .10), (.10, .20)], STONE, 7, 'stone').move(0, 0, s * 5.42)])
    for i, u in enumerate(np.linspace(-4.05, 4.05, 7)): c = (LANT, (.98, .56, .10), LANT, (.93, .24, .34), LANT, (.98, .56, .10), LANT)[i]; o.append(lantern(.205, .34, 0 if lo else 1, .07, .15, c).move(0, float(y(u)), u)); hl += [warm(0, float(y(u)) - .30, u, 1.6, .62)] if i % 2 == 0 else []
    return dict(mesh=join(*o), meta=dict(two=1, noshade=1, halo=hl))
def skylamp(): return dict(mesh=join(lathe([(.20, 0), (.30, .28), (.34, .56), (.28, .78), (.12, .88), (0, .90)], (1.0, .62, .24), 8, glow=.95).paint(lambda v, n: mix(np.broadcast_to(V(1.0, .84, .46), v.shape), V(.96, .36, .12), smooth(.05, .85, v[:, 1]))), lathe([(.215, -.03), (.215, .03)], RW2, 8)), meta=dict(two=1, ground=False, noshade=1, halo=[(0., .35, 0., 2.4, (1.0, .42, .10))]))
def floatlamp(): return dict(mesh=join(lotusleaf(.40, (.34, .56, .28), 9, .05, 3).move(0, 1.72, 0), tube([[0, .9, 0], [0, 1.72, 0]], .016, (.36, .52, .24), 3, caps=False), lotus(.26, (1.0, .52, .58), 8, 1.0, False, .55).move(0, 1.76, 0), lathe([(.07, 1.78), (.07, 1.90), (0, 1.99)], (1.0, .84, .44), 6, glow=1)), meta=dict(two=1, ground=False, noshade=1, halo=[(0., 2.0, 0., 1.5, (1.0, .40, .16))]))
def bit_petal(): c = (.98, .70, .78); return dict(mesh=Mesh([(0, 0, -.10), (.065, .018, .01), (.022, .006, .10), (0, .0, .075), (-.022, .006, .10), (-.065, .018, .01), (0, -.012, 0)], [(6, 1, 0), (6, 2, 1), (6, 3, 2), (6, 4, 3), (6, 5, 4), (6, 0, 5)], A([tone(c, .84)] + [c] * 5 + [tone(c, .95)]), nn=[(0, 1, 0)] * 7), meta=dict(ground=False, aofar=.4, nolod=1, two=1))
G1 = ((.17, .31, .09), (.50, .66, .22)); G2 = ((.15, .29, .10), (.42, .60, .22)); high = lambda x, z: np.where(x > -.7, 3.0, np.where(x > -1.3, 1.9, .3))
PROPS = dict(
    rock0=rock0, rock1=rock1, rock2=rock2, rock3=rock3, block0=block0, block1=block1, block2=block2, block3=block3, wall0=wall0, wall1=wall1, wall2=wall2, wall3=wall3, rail=rail, log0=log0, log1=log1, bush0=bush0, bush1=bush1, pot0=pot0, pot1=pot1, pot2=pot2, pot3=pot3, roller=roller, roller2=roller2,
    duck=duck, duckling=lambda: duck(True), swing=swing, frame=frame, ramp=ramp, arch=far(arch), houseA=far(houseA), houseB=far(houseB), houseC=far(houseC), pavilion=far(pavilion), bridge=far(bridge), pagoda=far(pagoda), moongate=moongate, boat=far(boat),
    willowA=willow(1, 3.1, .27, .35, [(0, .55, 0, 1.45), (1.05, .15, .35, 1.05), (-1.0, .25, -.30, 1.10), (.1, .20, -1.05, 1.0), (0, .15, 1.05, 1.0)]), willowB=willow(2, 3.3, .25, -1.45, [(-.2, .50, 0, 1.30), (-1.25, .10, .25, 1.05), (.75, .30, -.2, .95), (-.3, .15, -1.05, .95), (-.4, .10, 1.05, .95)], 155, low=high),
    peachA=peach(3, 2.1, .24, .30, [(0, .75, 0, 1.40), (1.20, .35, .30, 1.10), (-1.20, .45, -.2, 1.15), (.2, .40, 1.10, 1.05), (-.1, .40, -1.15, 1.05), (.1, 1.60, .1, .95)]), peachB=peach(5, 2.9, .20, -1.30, [(-.1, .55, 0, 1.15), (-1.15, .10, .3, 1.0), (.75, .55, -.2, .85), (-.3, .25, -.95, .90), (-.3, .25, .95, .90)], 340, .78, fallen=(-.3, 0, 1.6)), bamboo=bamboo,
    shrub=shrub(1, [((0, .38, 0), (.62, .46, .58)), ((.42, .28, .12), (.40, .34, .40))], 62, .52, *G1), azalea=shrub(2, [((0, .34, 0), (.60, .42, .52)), ((-.42, .24, .08), (.36, .30, .36))], 40, .46, *G2, fl=46, fs=.34, cols=[(.95, .40, .58), (.97, .56, .70), (.90, .30, .50)]), azalea2=shrub(3, [((0, .32, 0), (.52, .40, .50)), ((.36, .22, -.05), (.34, .28, .34))], 36, .44, *G2, fl=40, fs=.32, cols=[(.98, .92, .93), (.97, .84, .88), (.98, .95, .92)]), iris=iris, tuft=tuft(1, [(.98, .96, .90), (.99, .82, .34)]), tuft2=tuft(4, [(.97, .62, .74), (.98, .86, .90)]), lotusA=LA, lotusB=LB, pebbles=pebbles, steps=steps,
    lamp=lamp, stall=stall, lion=lion, clothline=clothline, sign=sign, swallows=swallows, kite=kite, quay=quay(), quayrail=quay(True), lampline=far(lampline), skylamp=skylamp, floatlamp=floatlamp, bit_petal=bit_petal)
