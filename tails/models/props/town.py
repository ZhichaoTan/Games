"""Water town: white houses with black roofs along a canal, peach blossom and willows, red lanterns, a moon bridge, a pavilion, a pagoda, black-awning boats."""
from propkit import *
R = np.random.default_rng; sin, cos, pi, A = np.sin, np.cos, np.pi, np.array
WHITE = (.94, .925, .885); TILE = (.245, .27, .325); TILE2 = (.345, .375, .435); TILED = (.17, .185, .225); RW = (.52, .225, .15); RW2 = (.38, .165, .12); RWL = (.68, .36, .23); OAK = (.70, .50, .32); STONE = (.83, .805, .735); STONE2 = (.60, .62, .625); LANT = (.91, .11, .075); HOT = (1.0, .50, .15); GOLD = (.97, .74, .26); PAPER = (.99, .81, .48); CREAM = (.95, .91, .82)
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
    P = A(P, float); q = P.reshape(-1, 3).astype(F); k = fbm(q * V(1.7, .5, 1.7) + 3.1, 3, 4); t = smooth(y0 + .95, y0 - .05, q[:, 1] + (k - .5) * .8); c = mix(np.broadcast_to(V(*WHITE), q.shape) * (.93 + .12 * k)[:, None], V(.63, .665, .57), t * .75); return np.clip(c, 0, .95).reshape(P.shape)
def limebox(w, y0, y1, d, x=0, z=0, ys=(), c=None, mat='plaster', top=True, foot=0):
    """four upright sides and a lid; without a colour it is a white wall"""
    a, b = w / 2, d / 2; P = A([[(x + p, y, z + q) for p, q in ((a, -b), (a, b), (-a, b), (-a, -b), (a, -b))] for y in (y0, *ys, y1)]); o = [sheet(P, limewash(P, foot) if c is None else c, mat, nn='flat')]
    if top: o.append(sheet([[(x - a, y1, z - b), (x + a, y1, z - b)], [(x - a, y1, z + b), (x + a, y1, z + b)]], WHITE if c is None else c, mat, nn=(0, 1, 0)))
    return join(*o)
def slope(H, L, n=5, k=1.35): t = np.linspace(0, 1, n); return np.stack([t * L, H * (1 - t) ** k], 1)
def eave(W, H, L, rib=.46, rows=5, lo=False, c=TILE, seed=0, under=RW2):
    """one side of a tiled roof: from the ridge (z = 0, y = H) out to z = -L, y = 0; rows of round tiles run down it"""
    q = R(seed); p = slope(H, L, 3 if lo else rows); P = A([[(x, y, -z) for x in (W / 2, -W / 2)] for z, y in p]); C = A([[tone(c, .86 + .22 * i / len(p))] * 2 for i in range(len(p))]); th = min(.10, L * .16); o = [sheet(P, C, 'brick'), sheet(P[-2:, ::-1] - A((0, th, 0)), under, 'wood'), sheet([P[-1], P[-1] - A((0, th, 0))], tone(TILE2, .8), nn=(0, 0, -1))]
    n = max(2, int(round(W / rib / (2 if lo else 1)))); r = rib * (.17 if not lo else .30); ps = p[[0, len(p) // 2, -1]] if len(p) > 2 else p
    for i in range(n):
        x = -W / 2 + W * (i + .5) / n; cc = tone(TILE2, q.uniform(.86, 1.12)); cc = tuple(mix(A(cc), A((.36, .44, .30)), .55)) if q.random() < .16 else cc; o.append(sheet([[(x + d, y + h, -z) for d, h in ((r, 0), (0, r * 1.15), (-r, 0))] for z, y in ps], cc, 'stone'))
        if not lo: o.append(disc(ngon(6, r * 1.15, x, r * .25), -L - .012, tone(TILE2, 1.12)))
    return join(*o)
def roof(W, H, L, rib=.46, rows=5, lo=False, c=TILE, ridge=.11, up=0, ends=False, seed=0):
    """a saddle roof, its ridge along X at height H, eaves at z = +-L on y = 0. up = how far the ends of the ridge turn up"""
    o = [eave(W, H, L, rib, rows, lo, c, seed), back(eave(W, H, L, rib, rows, lo, c, seed + 1))]; w = W / 2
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
    n, m = ((5, 3), (8, 5), (14, 7))[q]; y1 = -cord - .04; t = np.linspace(.40, pi - .40, m)[:, None]; a = np.linspace(0, 2 * pi, n + 1); rr = r * sin(t) ** .72; y = y1 - h / 2 - h / 2 * cos(t) / cos(.40); hot = np.exp(-((t - 1.75) / .62) ** 2)[:, :, None]; C = (A(c) * (1 - hot * .85) + A(HOT) * hot * .85) * np.where(np.arange(n + 1) % 2 == 1, 1.0, .80)[None, :, None]; o = [sheet(np.stack([cos(a) * rr, y + 0 * a, sin(a) * rr], 2), C, glow=glow)]; yb = y1 - h; k = max(5, n // 2)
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
    P = [[(x, y + .012, z) for x in np.linspace(.10, .52, 4)] for z, y in ((-.62, .62), (-.785, .74), (-.80, .86), (-.64, .98), (-.54, 1.10), (-.44, 1.27))]; return dict(mesh=join(*o, sheet([[(x, y + .01 * sin(x * 30), z - .02) for x in np.linspace(.08, .54, 6)] for z, y in ((-.79, .36), (-.80, .62), (-.785, .80), (-.62, .985))], (.93, .90, .84), 'cloth')), meta=dict(two=1))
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
    for x in (-1.81, -.605, .605, 1.81): o += [box(.17, 1.02, .17, RW2, .025, 'wood', (x, -.05, 0)), bud(.075, .20, GOLD, .97, 7, 'plain').set(gloss=.5)]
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
    for x in (-1.72, 0, 1.72): o += [box(.22, .68, .26, tone(c, 1.04), .03, 'stone', (x, .0, 0)), bud(.105, .22, tone(c, 1.06), .66, 8)]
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
    q = R(4); tr = [bands([(0, .0), (.74, .0), (.86, .05), (.90, .16), (.86, .165), (.80, .08), (0, .07)], [tone(STRAW, .7), tone(STRAW, .8), STRAW, tone(STRAW, 1.08), STRAW, tone(STRAW, .8)], 20, 'cloth').scale(1, 1, .92)]; m = blob((.76, .60, .68), (.34, .48, .15), (0, .16, 0), 2, .10, 1.7, 6); m.v[:, 1] = np.maximum(m.v[:, 1], .06); m = m.paint(lambda v, n: mix(np.broadcast_to(V(.22, .36, .10), v.shape), V(.52, .66, .22), smooth(.1, .8, v[:, 1]))); f = foliage(270, (0, .14, 0), (.80, .68, .72), .21, (.24, .40, .10), (.66, .78, .30), 3, 2.6, .3, .04); d = unit(q.normal(size=(9, 3)) + A((0, .6, -.8))); fl = flowers(A((0, .16, 0)) + d * A((.80, .68, .72)), d, .085, [(.96, .95, .91)], 3); sc = join(lathe([(.02, 0), (.12, .02), (.15, .10), (.13, .10), (0, .04)], tone(STRAW, .9), 9, 'cloth'), tube([[.10, .06, 0], [.34, .14, 0]], .022, OAK, 5, 'wood')).turn(10, 30, 16).move(-.20, .74, -.14); return dict(mesh=join(*tr, m, f, fl, sc), meta=dict(two=1))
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
PROPS = dict(rock0=rock0, rock1=rock1, rock2=rock2, rock3=rock3, block0=block0, block1=block1, block2=block2, block3=block3, wall0=wall0, wall1=wall1, wall2=wall2, wall3=wall3, rail=rail, log0=log0, log1=log1, bush0=bush0, bush1=bush1, pot0=pot0, pot1=pot1, pot2=pot2, pot3=pot3, roller=roller, roller2=roller2)
