"""Old golden forest: huge mossy trunks, maples and birches in red, orange and gold, toadstools, pumpkins, a hollow tree with a door, a tree house, a rope bridge over the road, squirrels and owls."""
from propkit import *
R = np.random.default_rng; sin, cos, pi, A = np.sin, np.cos, np.pi, np.array
BARK = (.36, .275, .215); BARK2 = (.46, .36, .28); DARK = (.24, .175, .135); CUT = (.84, .66, .43); WOOD = (.62, .44, .28); WOOD2 = (.76, .57, .37); HONEY = (.84, .63, .34); MOSS = (.40, .50, .13); MOSS2 = (.60, .67, .22); STONE = (.60, .60, .585); STONE2 = (.50, .515, .53)
RED = (.82, .15, .10); CREAM = (.96, .90, .78); PUMP = (.95, .47, .08); GOLD = (.97, .72, .20); IRON = (.23, .22, .23); LIT = (1.0, .74, .32); BIRCH = (.90, .875, .82); IVY = (.70, .13, .10); FERN = ((.20, .33, .09), (.50, .62, .19)); FERN2 = ((.52, .30, .09), (.92, .68, .22))
P_RED = [((.46, .07, .05), (.90, .20, .10)), ((.55, .12, .05), (.95, .36, .12)), ((.60, .20, .05), (.98, .54, .16))]; P_ORA = [((.58, .22, .05), (.96, .50, .12)), ((.64, .31, .05), (.99, .67, .18)), ((.52, .13, .05), (.92, .34, .10))]; P_GOLD = [((.62, .40, .06), (.98, .78, .22)), ((.66, .34, .05), (.98, .64, .16)), ((.46, .44, .10), (.84, .80, .28))]
LEAFC = [(.93, .30, .11), (.97, .56, .14), (.98, .76, .24), (.76, .17, .09), (.74, .42, .15)]
# ---------- helpers
def unit(a): a = np.asarray(a, float); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def tone(c, k): return tuple(np.clip(A(c, float) * k, 0, .95))
def line(pts, n=12):
    p = A(pts, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 1, n); i = np.minimum(t.astype(int), len(p) - 2); u = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (-a + 3 * b - 3 * c + d) * u ** 3)
def lay(m, at, n, spin=0):
    """lays a flat shape (made on y = 0) onto a surface that looks along n"""
    m.solid(); m.turn(0, spin, 0); f = S.frame(n); M = np.stack([f[:, 0], f[:, 2], -f[:, 1]], 1); m.v = (m.v @ M.T + V(*at)).astype(F); m.nn = (m.nn @ M.T).astype(F); return m
def dome(r, at, n, c, k=6, up=.6, **o): return lay(lathe([(r, 0), (r * .72, r * up * .7), (0, r * up)], c, k, **o), at, unit(A(n, float)))
def beam(a, b, w, h, c=WOOD, mat='wood', bevel=.0, **k):
    a, b = V(*a), V(*b); d = b - a; T = S.frame(d); m = box(w, float(ln(d)), h, c, bevel, mat, grain='y', **k); m.v = (m.v @ np.stack([T[:, 0], T[:, 2], np.cross(T[:, 0], T[:, 2])], 1).T + a).astype(F); return m
def ngon(n, r, x=0, y=0, ph=0): a = np.arange(n) / n * 2 * pi + ph; return np.stack([x + cos(a) * r, y + sin(a) * r], 1)
def doorway(w, h, n=7): t = np.linspace(0, pi, n); return np.concatenate([[(-w / 2, 0), (w / 2, 0)], np.stack([cos(t) * w / 2, h - w / 2 + sin(t) * w / 2], 1)])
def disc(P2, z, c, mat='plain', **k): p = A(P2, float); n = len(p); v = np.concatenate([p, [p.mean(0)]]); v = np.concatenate([v, np.full((n + 1, 1), z)], 1); return Mesh(v, [((i + 1) % n, i, n) for i in range(n)], c, mat, v[:, :2], nn=[(0, 0, -1)] * (n + 1), **k)
def hoop(P2, t, z, d, c, n=5): p = A(P2, float); return tube(np.stack([np.append(p[:, 0], p[0, 0]), np.append(p[:, 1], p[0, 1]), np.full(len(p) + 1, z)], 1), t, c, n, 'wood', caps=False).scale(1, 1, 1)
def mossy(m, seed=0, a=.30, b=.75, k=.92, f=2.6, side=0, low=0, n=0, size=.11):
    """moss on what looks up (side: also on the side of -X; low: also below this height); n = small tufts of it"""
    m.solid(); t = m.nn[:, 1] + side * -m.nn[:, 0] * .7 + (fbm(m.v * f, 3, seed) - .5) * 1.5 + (1.1 * smooth(low, low * .2, m.v[:, 1]) if low else 0); t = smooth(a, b, t); g = fbm(m.v * f * 2.3, 3, seed + 5); m.c = mix(m.c, mix(np.broadcast_to(V(*MOSS), m.v.shape), V(*MOSS2), smooth(.35, .7, g)), t * k).astype(F)
    if n:
        i = np.where(t > .55)[0]; q = R(seed)
        if len(i): i = q.choice(i, min(n, len(i) * 3)); m = join(m, leaves(m.v[i] + q.normal(size=(len(i), 3)) * .02, m.nn[i] + q.normal(size=(len(i), 3)) * .3, size, A([MOSS2] * len(i)) * q.uniform(.75, 1.15, (len(i), 1)), seed, puff=(0, -2, 0), sway=0))
    return m
def cutend(at, n, r, k=9, c=CUT, seed=0):
    """the sawn end of a log with its rings"""
    p = [(r, 0), (r * .90, .012), (r * .86, .013), (r * .55, .015), (r * .50, .015), (r * .22, .016), (0, .016)]; m = lathe(p, c, k, 'wood', sharp=60); d = np.repeat(np.arange(len(p)), k + 1); m.c = (m.c * A([.62, .86, 1.08, .98, .80, 1.05, .74])[d][:, None]).astype(F); return lay(m, at, unit(A(n, float)))
def pole(pts, rs, c=BARK2, n=9, ends=(1, 1), cut=CUT, moss=0, seed=0, mat='bark', k=1):
    p = A(pts, float); r = np.zeros(len(p)) + A(rs, float); m = tube(p, r, c, n, mat, caps=False).vary(.12, 3, seed); m = mossy(m, seed, .62 - moss * .5, 1.05 - moss * .4) if moss else m; o = [m]
    if ends[0]: o.append(cutend(p[0], p[0] - p[1], r[0] * .99, n, cut))
    if ends[1]: o.append(cutend(p[-1], p[-1] - p[-2], r[-1] * .99, n, cut))
    return join(*o)
def bole(pts, rs, seed=0, c=BARK, n=14, m=10, roots=5, flare=1.3, fh=.8, moss=.6, low=1.2, side=.6, lump=.10, white=False):
    """a tree trunk that grows out of its roots"""
    q = R(seed); L = line(pts, m); t = np.linspace(0, 1, m) ** 1.35; L = A([np.interp(t, np.linspace(0, 1, m), L[:, k]) for k in range(3)]).T; r = np.interp(t, np.linspace(0, 1, len(rs)), rs); o = tube(L, r, c, n, 'bark', caps=False); g = np.repeat(np.arange(m), n + 1); a = np.tile(np.arange(n + 1) / n * 2 * pi, m); ph = q.uniform(0, 6.28); y = np.maximum(L[g, 1], 0); lobe = (.5 + .5 * cos(roots * a + ph + .5 * sin(a * 2 + ph))) ** 1.6
    k = 1 + flare * np.exp(-y / fh * 1.9) * (.18 + lobe) + lump * (sin(a * 3 + ph + y * .55) * .6 + sin(a * 5 + ph * 2 - y * .4) * .4); o.v = (L[g] + (o.v - L[g]) * k[:, None]).astype(F); fl = np.exp(-y / fh * 1.9) * (1 - lobe); o.ao *= (1 - .35 * fl).astype(F); o.c = o.c * (.84 + .32 * fbm(o.v * V(3, .8, 3), 3, seed) + .10 * lobe)[:, None].astype(F)
    if white: b = vnoise(o.v * V(1.3, 5.5, 1.3), seed); o.c = mix(o.c, V(.20, .17, .16), smooth(.66, .78, b) * .85); o.c = mix(o.c, V(.34, .28, .24), smooth(.9, .1, o.v[:, 1]) * .8)
    return mossy(o, seed, .62 - .5 * moss, 1.05 - .35 * moss, side=side, low=low) if moss else o
def recolour(m, pal, q, patch=.6, mid=None, seed=0):
    """every card takes one of the colours, neighbours mostly the same"""
    n = len(m.v) // 4; C = m.v.reshape(n, 4, 3).mean(1); i = np.floor(np.clip((fbm(C * patch, 2, seed) - .5) * 2.2 + .5 + q.normal(size=n) * .22, 0, .999) * len(pal)).astype(int); t = m.c.reshape(n, 4, 3)[:, 0, 0]; P0, P1 = A([p[0] for p in pal])[i], A([p[1] for p in pal])[i]; m.c = np.clip(np.repeat((P0 * (1 - t[:, None]) + P1 * t[:, None]) * q.uniform(.92, 1.08, (n, 1)), 4, 0), 0, 1).astype(F); return m
def autumn(L, count, size, pal, seed=0, cells=('broad', 'maple'), split=.62, up=.3, patch=.6):
    """a crown of autumn leaves: full bunches inside, single maple leaves on the outside"""
    q = R(seed); o = []; LL = [((x, y, z), r) for x, y, z, r in L]
    for k, (cell, sh, grow) in enumerate(zip(cells, (split, 1 - split), (1, 1.07))):
        if count * sh < 1: continue
        o.append(recolour(crown([(c, A(r) * grow * A((1, .82, 1))) for c, r in LL], count * sh, size * (1.12 if cell == 'maple' else 1), (0, 0, 0), (1, 1, 1), seed + k * 9, cell, up=up), pal, q, patch, seed=seed))
    return join(*o)
def bend(m, lo, hi, k): return m.swayby(lambda v: k * np.clip((v[:, 1] - lo) / (hi - lo), 0, 1) ** 1.2)
def strewn(P, N, size, seed=0, cols=LEAFC, sway=0, cell='maple'): n = len(P); q = R(seed); return cards(P, N, size * q.uniform(.8, 1.25, n), A([cols[i] for i in q.integers(0, len(cols), n)]) * q.uniform(.82, 1.06, (n, 1)), cell, seed, puff=(0, -6, 0), sway=sway, leaf=.75)
def litter(n, r0, r1, seed=0, size=.62, y=.035, at=(0, 0), cols=LEAFC): q = R(seed); a = q.uniform(0, 2 * pi, n); d = np.sqrt(q.uniform(r0 ** 2, r1 ** 2, n)); return strewn(np.stack([at[0] + cos(a) * d, y + q.uniform(0, .03, n), at[1] + sin(a) * d], 1), np.stack([q.normal(size=n) * .10, np.ones(n), q.normal(size=n) * .10], 1), size, seed, cols)
def ontop(m, n, size, seed=0, cols=LEAFC, thr=.55, lift=.03):
    """fallen leaves on what looks up"""
    m.solid(); q = R(seed); i = np.where(m.nn[:, 1] > thr)[0]; i = q.choice(i, n); return strewn(m.v[i] + q.normal(size=(n, 3)) * V(.06, 0, .06) + V(0, lift, 0), m.nn[i] + q.normal(size=(n, 3)) * .12, size, seed, cols)
def fern(n=9, L=.8, seed=0, col=FERN, at=(0, 0, 0), up=.75, w=.42, half=0):
    q = R(seed); a = np.arange(n) / n * 2 * pi * (.5 if half else 1) + q.uniform(-.3, .3, n) + half; e = up * q.uniform(.75, 1.25, n); l = L * q.uniform(.75, 1.15, n); d = np.stack([cos(a), a * 0, sin(a)], 1); U = unit(d * cos(e)[:, None] + A((0, 1, 0)) * sin(e)[:, None]); N = unit(-d * sin(e)[:, None] + A((0, 1, 0)) * cos(e)[:, None]); c = mix(np.broadcast_to(V(*col[0]), (n, 3)), V(*col[1]), q.uniform(.3, 1, n)); m = cards(A(at) + d * .03 + U * l[:, None] / 2, N, l, c, 'frond', seed, up=U, aspect=w, bend=.28, sway=.10, leaf=.9); m.nn = unit(m.nn + A((0, .8, 0))).astype(F); m.c = (m.c * np.tile(A([.6, .6, .95, .95, 1.1, 1.1]), n)[:, None]).astype(F); return m
def blades(n, r, h, w, cin, cout, seed, lean=.55):
    q = R(seed); v, f, C, S_ = [], [], [], []
    for i in range(n):
        a = q.uniform(0, 6.28); d = A((cos(a), 0, sin(a))); s = A((-sin(a), 0, cos(a))) * w * q.uniform(.7, 1.2); b = d * q.uniform(min(.02, r), r) + A((0, -.03, 0)); H = h * q.uniform(.65, 1.1); l = lean * q.uniform(.2, 1.0) * H; j = len(v); m = b + d * l * .35 + (0, H * .62, 0); t = b + d * l + (0, H * q.uniform(.86, 1.0), 0); v += [b - s, b + s, m - s * .85, m + s * .85, t]; f += [(j, j + 1, j + 3), (j, j + 3, j + 2), (j + 2, j + 3, j + 4)]; c = mix(A(cin), A(cout), q.random()); C += [c * .62, c * .62, c, c, c * 1.14]; S_ += [0, 0, .06, .06, .18]
    m = Mesh(v, f, np.clip(A(C), 0, 1), nn=[(0, 1, 0)] * len(v), leaf=1); m.sway = A(S_).astype(F); return m
def shroom(h=.4, r=.24, cap=RED, seed=0, spots=6, n=12, stem=CREAM, fat=.30, flat=.62, glow=0, tilt=5, ring=True):
    """a toadstool: round cap, pale gills below, a skirt round the stem"""
    q = R(seed); y = h - r * flat; st = lathe([(r * fat * 1.45, -.03), (r * fat * 1.25, h * .10), (r * fat * .92, h * .42), (r * fat * .85, y + r * .1)], stem, max(6, n * 2 // 3), sharp=80, glow=glow * .35); o = [st]
    if ring: o.append(lathe([(r * fat * .8, y - h * .16), (r * fat * 1.75, y - h * .22), (r * fat * .85, y - h * .10)], tone(stem, .98), max(6, n * 2 // 3), sharp=80))
    t = A([0, .22, .5, .8, 1.10, 1.40, pi / 2]); pr = [(r * fat * .8, y + r * .06), (r * .93, y - r * .02)] + [(r * cos(a) if a < 1.56 else 0, y + r * .06 + sin(a) * r * flat) for a in t]; c = lathe(pr, cap, n, gloss=.35, sharp=75, glow=glow); g = np.repeat(np.arange(len(pr)), n + 1); c.solid(); low = (c.nn[:, 1] < -.25); c.c = np.where(low[:, None], V(*tone(stem, .86)), c.c).astype(F); c.gloss = np.where(low, 0, c.gloss).astype(F); hi = np.clip((c.v[:, 1] - y) / (r * flat), 0, 1); c.c = (c.c * np.where(low, 1, .78 + .28 * hi)[:, None]).astype(F); o.append(c)
    if spots:
        k = np.arange(spots); a = k * 2.4 + q.uniform(0, 6); e = A([1.45] + [(.42, .85, .62)[i % 3] for i in range(spots - 1)]) + q.uniform(-.08, .08, spots)
        for i in range(spots): d = A((cos(a[i]) * cos(e[i]), sin(e[i]), sin(a[i]) * cos(e[i]))); o.append(dome(r * (.15 if i % 2 else .20), d * A((r, r * flat, r)) * .99 + (0, y + r * .06, 0), d / A((1, flat, 1)), CREAM, 6 if n > 10 else 5, .35, glow=glow))
    return join(*o).turn(q.normal() * tilt, 0, q.normal() * tilt)
def pumpkin(r=.4, sq=.76, ribs=9, q=3, c=PUMP, seed=0, stem=True, m=7, green=.0):
    """r = half its width; stands on y = 0"""
    n = ribs * q; a = np.arange(n + 1) / n * 2 * pi; u = np.abs(sin(a * ribs / 2)); t = np.linspace(.0, pi, m + 1); P, C = [], []
    for x in t:
        s, y = sin(x), -cos(x); k = 1 - .15 * (1 - u) ** 1.5 * (.35 + .65 * s); rr = r * (s ** .80 * .99 + .03) * k; yy = r * sq * (y * (1 - .24 * np.exp(-(s / .42) ** 2)) + 1 - .06 * (1 - u)) - r * sq * .06; P += [np.stack([cos(a) * rr, yy + a * 0, sin(a) * rr], 1)]; C.append(A(c)[None] * (.66 + .36 * u ** .7 + .06 * s)[:, None])
    i = (np.arange(m)[:, None] * (n + 1) + np.arange(n)).reshape(-1); w = n + 1; f = np.concatenate([np.stack([i, i + w + 1, i + 1], 1), np.stack([i, i + w, i + w + 1], 1)]); v = np.concatenate(P); o = Mesh(v, f, np.clip(np.concatenate(C), 0, .97), 'plain', None, gloss=.30, sharp=100); o.solid(); o.c = mix(o.c, V(.50, .56, .16), green * smooth(.3, 1, np.sqrt(o.v[:, 0] ** 2 + o.v[:, 2] ** 2) / r * -1 + 1.2)).astype(F)
    if not stem: return o
    h = r * sq * 1.70; g = (.50, .47, .22); return join(o, tube([(0, h * .93, 0), (0, h + r * .12, 0), (r * .06, h + r * .27, 0), (r * .20, h + r * .38, r * .04)], [r * .20, r * .115, r * .095, r * .115], g, 6, 'wood', sharp=70))
def vine(P, seed=0, n=5, size=.34, c=(.40, .53, .18)): L = line(P, 9); q = R(seed); i = q.integers(1, 9, n); return join(tube(L, .018, (.42, .48, .18), 4, caps=False), cards(L[i] + (0, size * .3, 0), q.normal(size=(n, 3)) * .5 + (0, 1, -.4), size, A([c] * n) * q.uniform(.8, 1.2, (n, 1)), 'maple', seed, sway=.03))
def lantern(r=.16, h=.34, c=IRON, n=6, cord=.10):
    """hangs from y = 0"""
    y = -cord; return join(tube([(0, 0, 0), (0, y, 0)], .012, c, 3, caps=False), lathe([(r * 1.25, y - h * .26), (r * .55, y - h * .06), (r * .2, y), (0, y + .01)], c, n, sharp=30), lathe([(r * .82, y - h * .96), (r * .95, y - h * .60), (r * .92, y - h * .24)], LIT, n, glow=.95, sharp=60), lathe([(0, y - h * 1.08), (r * .95, y - h * 1.06), (r * 1.0, y - h * .94), (r * .6, y - h * .93)], c, n, sharp=30), *[tube([(cos(a) * r * .90, y - h * .96, sin(a) * r * .90), (cos(a) * r * 1.0, y - h * .24, sin(a) * r * 1.0)], .014, c, 3, caps=False) for a in np.arange(n // 2) / (n // 2) * 2 * pi + .5])
def warm(x, y, z, s=1.5, k=1.0): return (float(x), float(y), float(z), s, (1.0 * k, .50 * k, .14 * k))
def owl(s=1.0, c=(.55, .38, .24), eye=(1.0, .72, .16), lo=True):
    """a little owl that looks to -Z, about .62 high; sits on y = 0"""
    k = 0 if lo else 1; o = [blob((.20, .27, .17), c, (0, .27, 0), 1 + k, sharp=100).paint(lambda v, n: mix(np.broadcast_to(V(*c), v.shape) * (.86 + .28 * vnoise(v * 16))[:, None], V(.93, .82, .64) * (.84 + .16 * np.sign(sin(v[:, 1] * 70 + np.abs(v[:, 0]) * 30)))[:, None], smooth(.35, .75, -n[:, 2]) * (v[:, 1] < .34))), blob((.205, .165, .165), tone(c, 1.05), (0, .49, -.01), 1 + k, sharp=100)]
    for x in (-1, 1): o += [lay(lathe([(.108, 0), (.098, .025), (.05, .012), (0, .010)], CREAM, 10, sharp=70), (x * .088, .505, -.135), unit((x * .25, .02, -1))), dome(.058, (x * .092, .508, -.150), (x * .25, .02, -1), eye, 8, .5, gloss=.8, glow=.25), dome(.034, (x * .095, .510, -.176), (x * .2, .02, -1), (.05, .04, .04), 6, .6, gloss=1), lathe([(.055, 0), (.03, .07), (0, .15)], tone(c, .8), 5).turn(8, 0, -x * 24).move(x * .12, .60, -.01), blob((.055, .20, .13), tone(c, .72), (0, 0, 0), k).turn(-6, 0, x * 10).move(x * .195, .27, .015)]
    return join(*o, lathe([(.030, 0), (0, .075)], (.96, .66, .20), 5).turn(-150, 0, 0).move(0, .475, -.155), *([] if lo else [blob((.045, .02, .06), (.93, .62, .20), (x * .07, .01, -.10), 0) for x in (-1, 1)])).scale(s)
def meta(**k): return dict(two=1, leafy=1, **k)
def even(m, fine=.0014):
    """coarser steps for points, normals and colours: no difference to the eye, but the file packs much better"""
    m.solid(); lo, hi = m.v.min(0), m.v.max(0); half = float((hi - lo).max() / 2) + 1e-6; fine = max(fine * 1.7, half * .0014); g = 2 ** max(0, int(np.floor(np.log2(fine / half * 32767)))) * half / 32767; mid = (lo + hi) / 2; ax = int(np.argmax(hi - lo)); e = (m.v[:, ax] == lo[ax]) | (m.v[:, ax] == hi[ax]); v = mid + np.round((m.v - mid) / g) * g; v[e, ax] = m.v[e, ax]; m.v = v
    lf = m.cell[:, None] > 0; m.nn = np.where(lf, np.round(m.nn * 7.9) * 16 / 127, np.round(m.nn * 15.875) * 8 / 127); m.c = np.where(lf, np.round(np.clip(m.c, 0, 1) * 21.25) * 12 / 255, np.round(np.clip(m.c, 0, 1) * 42.5) * 6 / 255); m.ao = np.round(m.ao * 16) / 16; m.sway = np.round(m.sway * 24) / 24; st = np.where((m.cell == 0) & (m.mat == 0), 16, 32)[:, None]; m.uv = np.where(m.cell[:, None] > 0, m.uv, np.round(m.uv * st) / st); return m
def packed(f):
    def g(): d = f(); d = d if isinstance(d, dict) else dict(mesh=d); return {k: even(join(*x) if isinstance(x, (list, tuple)) else x) if k in ('mesh', 'far') and x is not None else x for k, x in d.items()}
    return g
def far(f): return lambda: dict(f(), far=f(True)['mesh'])
# ---------- on the road: hard things
def boulder(seed, r, n=3, c=STONE, at=(0, 0, 0), rough=.20, tufts=40, fr=1.2): m = blob(r, c, (at[0], at[1] + r[1] * .66, at[2]), n, rough, fr, seed, mat='stone', sharp=48); m.v[:, 1] = np.maximum(m.v[:, 1], -.05); return mossy(m.vary(.14, 2, seed), seed, .42, .80, n=tufts, size=.10)
def rock0():
    m = boulder(3, (.58, .46, .50), 2, tufts=34); return dict(mesh=join(m, boulder(8, (.24, .19, .22), 2, STONE2, (.42, 0, -.30), tufts=8), fern(6, .50, 2, FERN, (-.42, .02, -.32), .8), shroom(.30, .15, RED, 1, 4, 10).move(-.10, .0, -.52), shroom(.20, .10, RED, 2, 3, 8).move(.08, 0, -.56), ontop(m, 5, .34, 3)), meta=meta())
def stump(r=.46, h=.66, seed=4, door=False):
    q = R(seed); m = bole([(0, -.12, 0), (0, h * .5, 0), (0, h, 0)], [r * 1.05, r * .96, r * .93], seed, BARK2, 18, 7, 5, .55, .34, .55, .28, .3, .05); return join(m, cutend((0, h - .006, 0), (0, 1, 0), r * .955, 18))
def fungi(P, seed=0, r=.13, c=(.93, .66, .30)):
    """shelf mushrooms: P = (x, y, z, direction in degrees)"""
    o = []
    for i, (x, y, z, a) in enumerate(P): k = r * (1 - .13 * (i % 3)); m = lathe([(0, -k * .30), (k * .8, -k * .06), (k, 0), (k * .85, k * .12), (0, k * .26)], c, 9, sharp=70); d = np.sqrt(m.v[:, 0] ** 2 + m.v[:, 2] ** 2) / k; m.c = np.clip(mix(np.broadcast_to(V(*tone(c, .72)), m.v.shape), V(.98, .90, .72), smooth(.55, 1.0, d)), 0, 1).astype(F); o.append(m.turn(0, a, 0).move(x, y, z))
    return join(*o)
def rock1(): return dict(mesh=join(stump(), fungi([(-.40, .30, -.30, 0), (-.30, .43, -.38, 0), (-.46, .47, -.14, 0)]), shroom(.26, .13, (.72, .42, .20), 5, 0, 9).move(.52, 0, -.30), litter(5, .5, .72, 2, .36), ontop(stump(), 2, .30, 5)), meta=meta())
def rock2(): return dict(mesh=join(pumpkin(.56, .80, 10, 3, PUMP, 1), pumpkin(.24, .80, 8, 2, (.93, .66, .22), 2, m=6).move(.50, 0, -.34), vine([(.05, .84, .05), (-.30, .74, -.28), (-.50, .30, -.42), (-.60, .02, -.5)], 3, 4, .30)), meta=meta())
def rock3(): return dict(mesh=join(shroom(.86, .46, RED, 1, 9, 18, fat=.34, flat=.66, tilt=2).move(-.10, 0, .02), shroom(.50, .27, (.88, .28, .12), 4, 6, 13, fat=.34).move(.42, 0, -.20), shroom(.30, .17, RED, 7, 4, 10).move(-.46, 0, -.34), fern(5, .40, 4, FERN, (.12, 0, -.34), .7), litter(4, .1, .5, 5, .34)), meta=meta())
def rock4():
    o = [boulder(11 + i, r, 2, c, at, .13, 14, 1.5) for i, (r, c, at) in enumerate((((.58, .25, .48), STONE2, (0, 0, 0)), ((.42, .21, .36), STONE, (.05, .30, .02)), ((.27, .15, .24), (.68, .66, .62), (-.03, .58, 0))))]; return dict(mesh=join(*o, fern(5, .42, 3, FERN2, (.46, 0, -.32), .8), ontop(o[0], 3, .3, 2)), meta=meta())
def woodpile():
    q = R(3); o = []; r0 = .255; rows = [(0, 4), (1, 3), (2, 4), (3, 3)]
    for j, k in ((0, 4), (1, 3), (2, 2)):
        for i in range(k): x = (i - (k - 1) / 2) * .50 + q.normal() * .01; y = r0 + j * .44; r = r0 * q.uniform(.92, 1.0); d = q.uniform(-.04, .04); o.append(pole([(x, y, -.72 + d), (x + q.normal() * .02, y, 0), (x, y, .72 + d)], [r, r * 1.02, r], [BARK, BARK2, BIRCH, BARK2][int(q.integers(4))], 10, moss=.30 if j < 2 else .7, seed=i + j * 5))
    top = o[-1]; st = [pole([(x * .98, -.05, z), (x * 1.0, 1.02, z)], [.06, .05], BARK, 6, (0, 1)) for x in (-1, 1) for z in (-.45, .45)]
    return dict(mesh=join(*o, *st, *[ontop(m, 2, .40, i) for i, m in enumerate(o[4:])], shroom(.24, .13, RED, 3, 4, 9).move(.27, 1.35, -.30), owl(.66).move(-.24, 1.36, -.42)), meta=meta())
def wheel(r, z, c=WOOD, k=6):
    o = [lathe([(r * .82, -.05), (r, -.05), (r, .05), (r * .82, .05), (r * .82, -.05)], c, 16, 'wood', sharp=40).turn(90, 0, 0), tube([(0, 0, -.09), (0, 0, .09)], .085, DARK, 8, 'wood')] + [box(.06, r * 1.75, .05, tone(c, 1.08), 0, 'wood', (0, -r * .875, 0)).turn(0, 0, i * 180 / 3) for i in range(3)]; return join(*o).move(0, r, z)
def cart():
    q = R(4); o = [box(1.86, .08, 1.02, WOOD, .02, 'wood', (0, .50, 0))]
    for z in (-.50, .50): o += [box(1.92, .15, .06, tone(WOOD2, k), .02, 'wood', (0, y, z)).turn(0, 0, q.normal() * .6) for y, k in ((.52, .95), (.70, 1.06))] + [box(.08, .44, .08, WOOD, .015, 'wood', (x, .46, z * 1.07)) for x in (-.88, 0, .88)]
    for x in (-.93, .93): o += [box(.06, .34, 1.0, tone(WOOD2, 1.0), .02, 'wood', (x, .52, 0))]
    o += [wheel(.40, z).move(.46, 0, 0) for z in (-.64, .64)] + [beam((-.55, .0, z), (-.62, .52, z), .08, .08, WOOD) for z in (-.40, .40)] + [pole([(-.8, .52, z), (-1.10, .60, z)], .04, WOOD, 6) for z in (-.32, .32)]
    for x, y, z, r, c in ((-.58, .60, -.14, .35, PUMP), (.10, .60, -.18, .36, (.93, .38, .06)), (.68, .60, -.10, .29, (.96, .66, .18)), (-.24, .62, .26, .32, (.94, .54, .12)), (.44, .62, .26, .32, PUMP), (-.24, 1.05, .0, .31, (.97, .58, .12)), (.34, 1.04, .02, .27, (.90, .84, .66))): o.append(pumpkin(r, .80, 8, 2, c, int(abs(x) * 90), m=6).turn(q.uniform(-10, 10), q.uniform(0, 360), q.uniform(-14, 14)).move(x, y, z))
    P = A([(x, .80, -.44) for x in np.linspace(-.85, .85, 8)]); return dict(mesh=join(*o, strewn(P + q.normal(size=P.shape) * .04, A([(0, .5, -1)] * 8) + q.normal(size=P.shape) * .3, .34, 2), litter(4, .3, .9, 6, .4)), meta=meta())
def window(r, x, y, z, c=WOOD, n=10, ph=0): P = ngon(n, r, x, y, ph); return join(disc(P, z, LIT, glow=.85), hoop(ngon(n, r * 1.06, x, y, ph), r * .16, z - .01, .1, c), beam((x, y - r, z - .02), (x, y + r, z - .02), r * .13, .03, c), beam((x - r, y, z - .02), (x + r, y, z - .02), .03, r * .13, c))
def door(w, h, x, y, z, c=(.66, .20, .12), fr=WOOD2, lo=False):
    P = doorway(w, h, 4 if lo else 7) + (x, y); o = [disc(P, z, c, 'wood')]
    if not lo: o += [hoop(P, w * .075, z - .01, .1, fr)] + [beam((x + d * w, y + .02, z - .012), (x + d * w, y + h * (.93 - abs(d) * .3), z - .012), w * .025, .012, tone(c, .6)) for d in (-.25, 0, .25)] + [dome(w * .06, (x + w * .30, y + h * .42, z - .01), (0, 0, -1), GOLD, 6, .8, gloss=.7), disc(ngon(8, w * .13, x, y + h * .70), z - .016, LIT, glow=.9)]
    return join(*o)
def gnome():
    """a broad hollow stump where somebody lives"""
    h = 1.24; m = bole([(0, -.12, 0), (0, h * .5, .02), (0, h, .02)], [.76, .69, .67], 6, BARK2, 22, 9, 6, .34, .42, .55, .45, .4, .06); rf = lathe([(.96, 1.14), (.90, 1.24), (.60, 1.48), (.26, 1.68), (0, 1.76)], (.80, .24, .12), 16, 'straw', sharp=60).rough(.03, 3, 2); rf = mossy(rf, 4, .74, 1.0, .85); under = lathe([(.60, 1.20), (.96, 1.14)], DARK, 16)
    return dict(mesh=join(m, rf, under, door(.54, .84, -.08, .02, -.80), beam((-.42, -.02, -.90), (.26, -.02, -.90), .14, .10, STONE, 'stone'), window(.14, .43, .74, -.655), pole([(.42, 1.30, .22), (.44, 1.72, .22)], .085, STONE, 8, (0, 1), DARK, mat='stone'), ontop(rf, 11, .42, 3, thr=.4), shroom(.36, .18, RED, 2, 5, 10).move(.80, 0, -.50), shroom(.22, .11, RED, 4, 3, 8).move(.66, 0, -.70), fern(6, .50, 4, FERN, (-.74, 0, -.52), .8), litter(4, .7, .95, 6, .4)), meta=meta())
def bigrock():
    m = boulder(21, (.96, .84, .70), 3, STONE, rough=.17, tufts=32, fr=1.0); return dict(mesh=join(m, boulder(5, (.38, .30, .34), 2, STONE2, (-.60, 0, -.46), tufts=10), fern(8, .62, 1, FERN, (.10, 1.30, -.10), .7), fern(6, .55, 5, FERN2, (.72, 0, -.50), .8), shroom(.32, .16, RED, 1, 5, 10).move(-.16, .0, -.76), shroom(.22, .11, RED, 6, 3, 8).move(.06, 0, -.78), ontop(m, 9, .42, 3)), meta=meta())
# walls: 3.8 wide, .56 deep, 1.15 high
def redvine(xs, y0, y1, n, seed=0, z=-.16, size=.40, pal=None): q = R(seed); x = q.uniform(*xs, n); return cards(np.stack([x, q.uniform(y0, y1, n), z + q.uniform(-.05, .03, n)], 1), q.normal(size=(n, 3)) * .4 + (0, .3, -1), size * q.uniform(.8, 1.2, n), A([(pal or [(.90, .20, .10), (.95, .40, .12), (.80, .13, .09), (.97, .62, .18)])[i] for i in q.integers(0, 4, n)]), 'maple', seed, sway=.02, leaf=.8)
def wattle():
    q = R(5); X = np.linspace(-1.80, 1.80, 7); o = [pole([(x, -.05, 0), (x + q.normal() * .02, q.uniform(1.10, 1.17), 0)], [.062, .052], BARK, 6, (0, 1)) for x in X]
    for j in range(9): y = .10 + j * .108; xs = np.linspace(-1.88, 1.88, 13); s = 1 if j % 2 else -1; o.append(tube(np.stack([xs, y + q.normal(size=13) * .010, s * .070 * cos((xs - X[0]) / (X[1] - X[0]) * pi)], 1), .056, tone(HONEY, q.uniform(.74, 1.08)), 4, 'wood', caps=True, sharp=80))
    return dict(mesh=join(*o, redvine((-1.7, -.5), .35, 1.12, 17, 3), redvine((.9, 1.75), .75, 1.12, 8, 5, size=.34)), meta=meta())
def splitrail():
    q = R(6); o = [mossy(box(.20, 1.13, .19, tone(WOOD2, .92), .04, 'wood', (x, -.02, 0)).turn(0, q.uniform(-9, 9), q.uniform(-2, 2)).rough(.02, 3, int(x * 9)), 3, .5, .9, low=.25) for x in (-1.72, 0, 1.72)]
    for y, z in ((.24, -.12), (.56, -.13), (.88, -.12)): o.append(mossy(tube(line([(-1.90, y + q.normal() * .03, z), (-.6, y + .02, z), (.7, y - .01, z), (1.90, y + q.normal() * .03, z)], 6), [.075, .085, .082, .086, .080, .072], tone(WOOD2, q.uniform(.95, 1.12)), 6, 'wood', sharp=40).rough(.012, 3, 2), int(y * 9), .62, .95, .8))
    return dict(mesh=join(*o, pumpkin(.21, .8, 8, 2, PUMP, 1, m=6).move(0, 1.08, 0), redvine((1.1, 1.75), .4, 1.05, 11, 8), litter(7, .2, 1.6, 3, .4).scale(1, 1, .16)), meta=meta())
def drystone():
    q = R(8); o = []; y = -.02
    for j, (h, k) in enumerate(((.30, 5), (.27, 6), (.25, 5), (.20, 6))):
        w = q.uniform(.62, 1.35, k); w = w / w.sum() * 3.72; x = -1.86
        for i in range(k): d = .50 - j * .045; o.append(boxuv(box(w[i] * .97, h * .98, d, tone((STONE, STONE2, (.68, .63, .55))[int(q.integers(3))], q.uniform(.86, 1.14)), .055, 'stone', (x + w[i] / 2, y, q.normal() * .012), sharp=75).turn(0, 0, q.normal() * 1.4, (x + w[i] / 2, y + h / 2, 0)).rough(.022, 2.6, i + j * 7))); x += w[i]
        y += h
    m = join(*o); m.v[:, 0] = np.clip(m.v[:, 0], -1.88, 1.88); m = mossy(m, 4, .50, .85, low=.12, n=26, size=.12); return dict(mesh=join(m, fern(6, .46, 3, FERN, (-1.2, .0, -.28), .85), shroom(.20, .10, RED, 2, 3, 8).move(.55, 1.0, -.04), shroom(.15, .08, RED, 5, 3, 8).move(.74, .99, .02), ontop(m, 8, .34, 5, thr=.8)), meta=meta())
def logwall():
    q = R(9); o = [pole(line([(-1.88, y, z), (-.6, y + .015, z), (.6, y - .01, z), (1.88, y, z)], 6), [r, r * 1.04, r, r * 1.02, r * .98, r * .97], c, 11, moss=m, seed=i) for i, (y, z, r, c, m) in enumerate(((.20, 0, .215, BARK, .35), (.575, .01, .195, BIRCH, .15), (.93, 0, .185, BARK2, .75)))]; st = [pole([(x, -.05, z), (x, 1.13, z * .96)], [.065, .055], tone(BARK2, 1.1), 6, (0, 1)) for x in (-1.45, 1.45) for z in (-.235, .235)]
    return dict(mesh=join(*o, *st, fungi([(-.6, .22, -.20, 0), (-.40, .30, -.20, 0), (.5, .92, -.17, 0), (.68, .84, -.17, 0)], r=.12), ontop(o[2], 7, .34, 4), fern(5, .42, 2, FERN2, (.95, 0, -.26), .9)), meta=meta())
def rail():
    o = [pole([(x, -.05, 0), (x, .86, 0)], [.085, .075], BARK2, 8, (0, 1), moss=.3, seed=int(x * 7)) for x in (-1.70, 0, 1.70)]
    for y in (.36, .68): o.append(birchpole([(-1.83, y, -.09), (0, y + .02, -.09), (1.83, y, -.09)], .075, int(y * 10)))
    return dict(mesh=join(*o, redvine((-1.7, -1.2), .4, .85, 7, 3, size=.32), redvine((1.3, 1.75), .3, .8, 6, 4, size=.32)), meta=meta())
def birchpole(pts, r, seed=0, n=8, m=9, ends=(1, 1)):
    L = line(pts, m); o = tube(L, r, BIRCH, n, 'bark', caps=False); o.solid(); d = o.v[:, 0]; b = vnoise(np.stack([o.v[:, 0] * 5.5, o.v[:, 1] * 2.5, o.v[:, 2] * 2.5], 1), seed); o.c = mix(o.c, V(.22, .19, .18), smooth(.62, .74, b) * .9).astype(F); r = np.zeros(m) + A(r); return join(o, *[cutend(L[i], L[i] - L[j], r[i] * .99, n, (.90, .74, .54)) for i, j, e in ((0, 1, ends[0]), (-1, -2, ends[1])) if e])
def log0():
    r = .235; m = pole(line([(-1.62, r, 0), (-.8, r + .012, .02), (0, r, -.01), (.8, r + .015, .01), (1.62, r, 0)], 9), [r, r * 1.04, r, r * 1.03, r * .98, r * 1.03, r, r * 1.02, r * .97], BARK2, 13, moss=.72, seed=2); return dict(mesh=join(m, fungi([(-.95, .30, -.22, 0), (-.78, .22, -.23, 0), (.42, .28, -.22, 0)], r=.13), shroom(.19, .11, RED, 4, 4, 9).move(-.42, .42, -.03), shroom(.13, .08, RED, 5, 3, 8).move(-.25, .43, .04), pole([(.80, .38, -.06), (.88, .54, -.16)], [.065, .05], BARK2, 7, (0, 1)), ontop(m, 9, .32, 4), litter(6, .4, 1.5, 7, .36).scale(1, 1, .2)), meta=meta())
def log1():
    r = .225; m = birchpole([(-1.62, r, 0), (-.5, r + .01, .015), (.6, r, -.01), (1.62, r, 0)], r, 3, 12, 12); return dict(mesh=join(m, birchpole([(-.70, .36, -.05), (-.78, .52, -.14)], .055, 4, 7, 2, (0, 1)), ontop(m, 11, .36, 8), fern(5, .36, 2, FERN, (1.2, 0, -.24), .8), litter(6, .4, 1.5, 9, .36).scale(1, 1, .2)), meta=meta())
# soft things
def leafpile(r=.86, h=.95, seed=5, n=1.0):
    q = R(seed); m = lathe([(r * 1.02, -.03), (r * .96, h * .16), (r * .76, h * .44), (r * .48, h * .72), (r * .20, h * .88), (0, h * .92)], (.72, .32, .10), 14, sharp=100).rough(.07, 1.8, seed); m.solid(); k = int(190 * n); i = q.integers(0, len(m.v), k); t = q.uniform(0, 1, (k, 1)); j = q.integers(0, len(m.f), k); w = q.dirichlet((1, 1, 1), k); P = (m.v[m.f[j]] * w[:, :, None]).sum(1); N = m.nn[m.f[j, 0]]; keep = P[:, 1] > .02; P, N = P[keep], N[keep]; c1 = strewn(P + N * .035, N + q.normal(size=P.shape) * .30, .46, seed, sway=.02); k2 = len(P) // 3; c2 = strewn(P[:k2] + N[:k2] * .015, N[:k2] + q.normal(size=(k2, 3)) * .25, .50, seed + 3, [(.80, .36, .10), (.93, .55, .14), (.66, .20, .08)], .02, 'broad')
    return join(m, c2, c1, litter(8, r * .95, r * 1.12, seed, .34))
def bush0(): return dict(mesh=leafpile(), far=join(lathe([(.88, 0), (.66, .5), (.2, .84), (0, .88)], (.88, .46, .14), 9, sharp=100), leafpile(n=.16)), meta=meta())
def octa(P, r, C, gloss=.6, glow=0):
    v = A([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], float); f = A([(2, 4, 0), (2, 1, 4), (2, 5, 1), (2, 0, 5), (3, 0, 4), (3, 4, 1), (3, 1, 5), (3, 5, 0)]); n = len(P); P = A(P, float); r = np.zeros(n) + r; return Mesh((P[:, None] + v[None] * r[:, None, None]).reshape(-1, 3), (np.arange(n)[:, None, None] * 6 + f[None]).reshape(-1, 3), np.repeat(np.broadcast_to(A(C, float), (n, 3)), 6, 0), nn=np.tile(v, (n, 1)), gloss=gloss, glow=glow)
def berrybush(r=.80, h=.92, seed=7, n=150, k=54, cin=(.13, .25, .08), cout=(.42, .54, .17), bc=(.90, .10, .08), rust=.16):
    q = R(seed); L = [((0, h * .46, 0), (r * .80, h * .52, r * .75))] + [((cos(a) * r * .46, h * .36, sin(a) * r * .42), (r * .50, h * .40, r * .48)) for a in np.arange(4) * pi / 2 + .5]
    def cr(n, s): m = crown(L, n, s, cin, cout, seed, 'round', sway=.08); u = np.repeat(q.uniform(0, 1, len(m.v) // 4) < rust, 4); m.c = np.where(u[:, None], m.c * V(2.0, .85, .5), m.c).clip(0, .95).astype(F); m.v[:, 1] = np.maximum(m.v[:, 1], 0); return m
    m = cr(n, .44); C = m.v.reshape(-1, 4, 3).mean(1); N = m.nn.reshape(-1, 4, 3)[:, 0]; i = np.where((C[:, 2] < .25) & (C[:, 1] > .14) & (np.linalg.norm((C - V(0, h * .4, 0)) / V(r, h * .55, r), axis=1) > .72))[0]; i = q.choice(i, k // 4); d = unit(C[i] - V(0, h * .35, 0)); B = np.concatenate([C[i] + d * .10 + q.normal(size=(len(i), 3)) * .06 for _ in range(3)])
    return dict(mesh=join(m, *[blob(q.uniform(.040, .056), tone(bc, q.uniform(.8, 1.08)), p, 0, gloss=.8, sharp=120) for p in B]), far=join(cr(n // 6, .95), octa(B[::5], .09, bc)), meta=meta())
# light things: .84 wide, .7 high
def basketry(r0, r1, h, c=(.74, .53, .30), n=16):
    k = 6; pr = [(0, .015), (r0, .0)] + [(r0 + (r1 - r0) * (i / k) + .018 * (i % 2), h * (i + .4) / k) for i in range(k)] + [(r1 + .035, h * .97), (r1 + .03, h * 1.06), (r1 - .03, h * 1.05), (r1 - .06, h * .80), (0, h * .78)]; m = lathe(pr, c, n, 'cloth', sharp=50); g = np.arange(len(m.v)); m.solid(); a = np.arctan2(m.v[:, 2], m.v[:, 0]); m.c = (m.c * (.88 + .18 * np.sign(sin(a * n / 2 + np.round(m.v[:, 1] / h * k) * pi)))[:, None]).clip(0, .95).astype(F); return m
def handle(r, y, h, c=WOOD, n=9): return tube([(cos(t) * r, y + sin(t) * h, 0) for t in np.linspace(0, pi, n)], .025, c, 5, 'wood', caps=False)
def apple(r=.13, c=(.86, .14, .09), at=(0, 0, 0), seed=0): m = lathe([(0, .10 * r), (r * .45, 0), (r * .92, r * .55), (r, r * 1.10), (r * .72, r * 1.68), (r * .30, r * 1.76), (0, r * 1.52)], c, 9, gloss=.65, sharp=100); m.c = np.clip(mix(m.c, V(.96, .74, .20), smooth(.45, .75, fbm(m.v * 6 + seed, 2, 1)) * .7), 0, 1).astype(F); return join(m, tube([(0, r * 1.5, 0), (r * .15, r * 2.1, 0)], r * .09, DARK, 3)).turn(R(seed).uniform(-25, 25), R(seed).uniform(0, 360), R(seed + 1).uniform(-25, 25)).move(*at)
def heapof(f, n, r, y, seed): q = R(seed); return [f(i, (cos(i * 2.4) * r * np.sqrt((i + .3) / n), y + .09 * (1 - i / n), sin(i * 2.4) * r * np.sqrt((i + .3) / n))) for i in range(n)]
def pot0(): return dict(mesh=join(pumpkin(.42, .74, 9, 3, PUMP, 1)), meta=dict(two=1))
def pot1(): return dict(mesh=join(basketry(.27, .37, .40), handle(.36, .36, .36), *heapof(lambda i, p: apple(.125, ((.86, .14, .09), (.90, .30, .12), (.80, .70, .20))[i % 3], p, i), 9, .29, .30, 2)), meta=dict(two=1))
def pot2():
    b = lathe([(0, .02), (.29, 0), (.36, .46), (.34, .47), (.31, .40), (0, .38)], WOOD2, 14, 'wood', sharp=45); b.solid(); a = np.floor((np.arctan2(b.v[:, 2], b.v[:, 0]) / 6.2832 + .5) * 14 + .5).astype(int); b.c = (b.c * (.88 + .20 * (a % 3) / 2)[:, None]).clip(0, .95).astype(F); hp = [lathe([(r, y - .03), (r + .018, y - .025), (r + .018, y + .025), (r, y + .03)], IRON, 14, gloss=.4) for r, y in ((.305, .10), (.348, .36))]
    ch = heapof(lambda i, p: join(blob((.11, .095, .10), (.46, .20, .09), p, 1, gloss=.85), blob((.060, .03, .055), (.84, .68, .46), (p[0], p[1] + .072, p[2]), 0)).turn(0, 0, 0), 11, .27, .42, 3); return dict(mesh=join(b, *hp, handle(.35, .42, .30, IRON), *ch), meta=dict(two=1))
def pot3(): return dict(mesh=join(basketry(.25, .34, .30, (.62, .43, .25)), handle(.33, .28, .42), *[shroom(h, r, c, i, 0, 10, fat=.42, ring=False, tilt=14).move(x, .16, z) for i, (x, z, h, r, c) in enumerate(((-.14, -.13, .38, .17, (.62, .34, .16)), (.15, -.10, .42, .19, (.72, .42, .20)), (.02, .13, .44, .18, (.55, .29, .14)), (-.20, .12, .36, .13, (.95, .64, .20)), (.22, .15, .34, .12, (.95, .64, .20)), (.0, -.24, .30, .11, (.95, .68, .24))))]), meta=dict(two=1))
def roller(): m = pumpkin(.85, .90, 11, 3, (.95, .44, .07), 3, False, 12); m.v[:, 1] -= .85 * .90 * .94; g = m.v[:, 1].max(); return dict(mesh=join(m, tube([(0, .60, 0), (0, .80, 0), (.07, .93, 0)], [.16, .10, .12], (.52, .50, .22), 7, 'wood')).turn(0, 0, 90), meta=dict(two=1, ground=False))
def roller2():
    """a giant chestnut: shining brown with its pale foot, a small tip and fine streaks"""
    r = .85; n = 24; pr = [(0, -.70), (.30, -.715), (.50, -.69), (.60, -.63), (.76, -.42), (.85, -.12), (.84, .16), (.72, .44), (.50, .65), (.26, .765), (.10, .82), (.05, .90), (0, .91)]; m = lathe(pr, (.47, .19, .075), n, gloss=.9, sharp=100); m.solid(); a = np.arctan2(m.v[:, 2], m.v[:, 0]); y = m.v[:, 1]; k = .80 + .30 * vnoise(np.stack([cos(a) * 5, sin(a) * 5, y * .8], 1), 3) + .18 * smooth(-.5, .5, y); m.c = np.clip(m.c * k[:, None], 0, .95).astype(F); ft = smooth(-.595, -.66, y); m.c = mix(m.c, V(.86, .70, .46), ft).astype(F); m.gloss = (m.gloss * (1 - .85 * ft)).astype(F); tp = smooth(.76, .82, y); m.c = mix(m.c, V(.90, .80, .60), tp).astype(F)
    q = R(3); t = q.uniform(0, 6.28, 26); d = .50 * np.sqrt(q.uniform(0, 1, 26)); sp = [dome(.020 + .012 * (i % 3), (cos(x) * e, -.700 - .012 * (e < .35), sin(x) * e), (0, -1, 0), (.62, .42, .24), 4, .3) for i, (x, e) in enumerate(zip(t, d))]; return dict(mesh=join(m, *sp).turn(90, 0, 0), meta=dict(two=1, ground=False))
# ---------- walkers and what hangs over the road
def squirrel(young=False):
    C, C2, W_ = (V(.80, .44, .20), V(.62, .30, .14), V(.97, .92, .80)) if young else (V(.66, .27, .10), V(.46, .17, .08), V(.965, .90, .78)); h = 1.12 if young else 1.0; M = S.Model('q'); M.add(S.ell((0, .29, -.03), (.145, .150, .225), rot(-14)), 'b', 0); M.add(S.ell((0, .335, .13), (.115, .13, .12)), 'b', .08); M.add(S.ell((0, .505, .235), tuple(A((.128, .118, .125)) * h)), 'b', .07); M.add(S.ell((0, .475, .335), (.058, .048, .055)), 'b', .05); M.add(S.cone((.070, .60, .215), (.105, .715, .19), .042, .012), 'b', .02, mirror=True)
    M.add(S.ell((.105, .20, -.12), (.070, .115, .125)), 'b', .04, mirror=True); M.add(S.cone((.095, .06, -.12), (.105, .035, .02), .042, .034), 'b', .03, mirror=True); M.add(S.cone((.075, .27, .16), (.085, .04, .20), .046, .032), 'b', .03, mirror=True)
    def col(v, n): t = smooth(.30, .75, -n[:, 1] * .9 + (v[:, 2] > .05) * .25) * (np.abs(v[:, 0]) < .13) * (v[:, 1] > .08) * (v[:, 1] < .46); c = mix(np.broadcast_to(C, v.shape) * (.86 + .28 * fbm(v * 9, 3, 2))[:, None], W_, np.clip(t + smooth(.30, .36, v[:, 2]) * smooth(.50, .46, v[:, 1]), 0, 1)); return mix(c, C2, smooth(.07, .03, v[:, 1]) * .7 + smooth(.62, .70, v[:, 1]) * .9)
    b = sdf(M, 340 if young else 460, .026, color=col); b.leaf += F(.12); T = line([(0, .27, -.22), (0, .34, -.40), (0, .60, -.50), (0, .83, -.40), (0, .84, -.24)], 9) * A((1, 1 if not young else .92, 1)); rr = A([.05, .085, .125, .155, .165, .155, .13, .095, .03]) * (1 if not young else .82); tl = tube(T, rr, tuple(C), 9, sharp=100); tl.solid(); bk = np.linalg.norm(tl.v[:, None] - T[None], axis=2).argmin(1); tl.c = (mix(np.broadcast_to(C, tl.v.shape), C2, .35) * (.8 + .3 * vnoise(tl.v * 9))[:, None]).astype(F); q = R(2); k = 80 if young else 130; i = q.integers(1, 9, k); a = q.uniform(0, 6.28, k); D = unit(np.gradient(T, axis=0))[i]; U = np.cross(D, (1, 0, 0)); N = U * cos(a)[:, None] + A((1, 0, 0)) * sin(a)[:, None]; P = T[i] + N * rr[i][:, None] * .92; ax = unit(N * .75 + D * .8)
    fur = blade(P + ax * .05, ax, np.cross(ax, N) + 1e-4, N, .17, .055, mix(np.broadcast_to(C, (k, 3)), V(.93, .56, .26), q.uniform(0, 1, k) * .8)); o = [b, tl, fur]
    for s in (-1, 1): o += [dome(.036, (s * .086 * h, .531, .235 + .087 * h), (s * .70, .20, .62), (.05, .035, .035), 8, .8, gloss=1), dome(.012, (s * .099 * h, .549, .240 + .100 * h), (s * .7, .4, .6), (1, 1, 1), 4, .4, glow=.5), dome(.026, (s * .088, .472, .322), (s * .8, -.1, .5), (.98, .62, .48), 5, .15), blade(A([(s * .108, .735, .19)]), A([(s * .25, 1, -.1)]), A([(1., 0, 0)]), A([(0, 0, 1.)]), .13, .05, A([C2]))]
    o += [dome(.018, (0, .487, .388), (0, .2, 1), (.18, .09, .08), 6, .8, gloss=.7)]
    if not young: o += [lathe([(.118, -.030), (.142, 0), (.118, .032)], (.30, .52, .30), 12, 'cloth').turn(24, 0, 0).move(0, .405, .165), box(.055, .15, .02, (.30, .52, .30), .0, 'cloth', (0, -.15, 0)).turn(-6, 0, 16).move(.055, .39, .285), box(.055, .13, .02, (.36, .60, .34), .0, 'cloth', (0, -.13, 0)).turn(-6, 0, -14).move(-.02, .39, .295)]
    return dict(mesh=join(*o).move(0, 0, .04).scale(.70 if young else 1.0), meta=dict(two=1))
def blade(P, U, X, N, L, w, C):
    """small pointed tufts: P middle, U direction, X across, N looks"""
    P, U, X, N = [np.asarray(a, float) for a in (P, U, X, N)]; n = len(P); U, X = unit(U), unit(X); L = np.zeros(n) + L; w = np.zeros(n) + w; v = np.stack([P - U * L[:, None] / 2, P + X * w[:, None] / 2 - U * L[:, None] * .1, P + U * L[:, None] / 2, P - X * w[:, None] / 2 - U * L[:, None] * .1], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 4; c = np.repeat(A(C, float), 4, 0); c[2::4] *= 1.15; c[0::4] *= .8; return Mesh(v, np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]), np.clip(c, 0, .95), nn=np.repeat(unit(N), 4, 0), leaf=.4)
def rope(y1, r=.034): return tube([(0, 0, 0), (0, y1 * .5, 0), (0, y1, 0)], r, (.80, .66, .42), 6, 'cloth', caps=False, twist=4)
def star(r, x, y, z, c=LIT, glow=.95): a = np.arange(10) / 10 * 2 * pi + pi / 2; k = np.where(np.arange(10) % 2 == 0, 1, .5) * r; return disc(np.stack([x + cos(a) * k, y + sin(a) * k], 1), z, c, glow=glow)
def swing():
    """a hollow log with cut-out windows, a light inside, under a little roof"""
    r = .56; m = tube([(0, -3.50, 0), (0, -3.20, 0), (0, -2.85, 0), (0, -2.45, 0)], [r * .98, r * 1.02, r, r * .97], BARK2, 18, 'bark', caps=False).rough(.02, 3, 2); m = mossy(m, 3, .75, 1.1, low=0); rf = lathe([(.78, -2.52), (.72, -2.44), (.44, -2.22), (.18, -2.06), (.05, -2.0), (0, -1.98)], (.80, .24, .11), 14, 'straw', sharp=60); rf = mossy(rf, 2, .80, 1.0); o = [m, rf, lathe([(0, -2.47), (.78, -2.52)], DARK, 14), cutend((0, -3.50, 0), (0, -1, 0), r * .97, 18), rope(-2.0), lathe([(.62, -3.54), (.64, -3.47), (.58, -3.42)], WOOD2, 18, 'wood')]
    for k in range(4):
        w = join(disc(ngon(10, .235, 0, -2.98), -r * 1.055, LIT, glow=.9) if k % 2 else star(.30, 0, -2.98, -r * 1.06), *([hoop(ngon(10, .25, 0, -2.98), .035, -r * 1.05, .1, WOOD2)] if k % 2 else [hoop(np.stack([cos(np.arange(10) / 10 * 2 * pi + pi / 2) * np.where(np.arange(10) % 2 == 0, .325, .165), -2.98 + sin(np.arange(10) / 10 * 2 * pi + pi / 2) * np.where(np.arange(10) % 2 == 0, .325, .165)], 1), .026, -r * 1.05, .1, WOOD2, 4)])); o.append(w.turn(0, k * 90, 0))
    q = R(4); a = q.uniform(0, 6.28, 16); return dict(mesh=join(*o, strewn(np.stack([cos(a) * .60, np.full(16, -2.34) + q.uniform(-.06, .06, 16), sin(a) * .60], 1), np.stack([cos(a), a * 0 + 1.1, sin(a)], 1), .36, 3)), meta=meta(ground=False))
def swing1():
    """a straw beehive"""
    n = 9; y0, y1 = -3.55, -2.32; pr = [(0, y0)]
    for i in range(n): t0 = i / n; f = lambda t: .66 * np.sqrt(max(0, 1 - (max(0, t - .12) / .90) ** 2.3)) * (.90 + .10 * min(1, t / .15)); y = y0 + (y1 - y0) * t0; d = (y1 - y0) / n; pr += [(f(t0 + .02) * .955, y + d * .02), (f(t0 + .055) * 1.02, y + d * .5)]
    pr += [(.10, y1 + .01), (0, y1 + .05)]; m = lathe(pr, (.90, .68, .32), 20, 'straw', sharp=70); m.solid(); m.c = (m.c * (.86 + .24 * vnoise(m.v * V(9, 3, 9)))[:, None]).clip(0, .95).astype(F); hn = (.98, .66, .10); o = [m, rope(-2.26), disc(ngon(10, .15, 0, -3.22), -.665, (.14, .08, .05)), hoop(ngon(10, .16, 0, -3.22), .035, -.66, .1, HONEY), lathe([(.30, -2.38), (.34, -2.33), (.22, -2.24), (.06, -2.20)], hn, 12, gloss=.9)] + [blob((.055, .14 + .07 * (i % 3), .045), hn, (cos(a) * .36, -2.45 - .04 * (i % 3), sin(a) * .36), 1, gloss=.9) for i, a in enumerate(np.arange(8) / 8 * 2 * pi)]
    for i, (x, y, z) in enumerate(((.30, -2.95, -.76), (-.42, -3.05, -.70), (-.20, -2.62, -.72), (.62, -3.20, -.46))): o.append(join(blob((.075, .062, .058), (.98, .74, .14), (0, 0, 0), 1).paint(lambda v, n: np.where((np.abs(v[:, :1] - .012) < .016) | (np.abs(v[:, :1] + .045) < .015), V(.12, .08, .06), V(.98, .74, .14))), blob((.04, .012, .06), (.95, .96, .98), (0, .065, -.045), 0), blob((.04, .012, .06), (.95, .96, .98), (0, .065, .045), 0), blob(.035, (.12, .08, .06), (.08, .005, 0), 0)).turn(0, i * 70, 15).scale(1.25).move(x, y, z))
    return dict(mesh=join(*o), meta=meta(ground=False))
def garland(path, n, size, seed=0, spread=.20, cols=None, cell='maple', leafc=None): L = line(path, 40); q = R(seed); t = q.uniform(0, 38.9, n); i = t.astype(int); P = L[i] + (L[i + 1] - L[i]) * (t - i)[:, None]; d = unit(q.normal(size=(n, 3)) + A((0, .15, -.6))); return cards(P + d * spread * q.uniform(.4, 1, (n, 1)), d + q.normal(size=(n, 3)) * .4, size * q.uniform(.75, 1.25, n), A([(cols or LEAFC)[k] for k in q.integers(0, len(cols or LEAFC), n)]) * q.uniform(.86, 1.06, (n, 1)), cell, seed, sway=.05, leaf=.85)
def frame():
    W, H = 5.2, 4.6; o = []
    for s in (-1, 1): o += [bole([(s * (W + .16), -.2, .05), (s * (W + .02), 1.6, -.03), (s * (W + .08), 3.2, .04), (s * W, H + .12, 0)], [.23, .19, .175, .16], 5 + s, BARK2, 10, 8, 4, .7, .4, .55, .7), pole([(s * (W + .02), 3.5, 0), (s * (W - .75), H - .06, 0)], [.085, .075], BARK2, 6, (0, 0))]
    b = pole(line([(-W - .6, H + .02, 0), (-2.6, H + .10, .03), (0, H + .04, 0), (2.6, H + .12, -.02), (W + .6, H, 0)], 11), .165, BARK2, 10, moss=.7, seed=3); g = lambda n, s: join(*[garland([(s_ * (W + .55), H + .15, -.1), (s_ * 3.6, H + .22, -.12), (s_ * 1.7, H + .14, -.12)], n, s, 4 + s_, .17) for s_ in (-1, 1)], garland([(-W, .6, -.2), (-W - .1, 2.2, -.22), (-W, 4.3, -.2)], n // 2, s, 9, .12))
    return dict(mesh=join(*o, b, g(34, .52), lantern(.17, .36).move(-W + .55, H - .20, -.02), lantern(.17, .36).move(W - .55, H - .20, -.02), pumpkin(.27, .8, 8, 2, PUMP, 4, m=6).move(-W - .1, 0, -.52)), far=join(*[tube([(s * (W + .12), -.1, 0), (s * W, H, 0)], [.24, .17], (.40, .34, .19), 5, 'bark', caps=False) for s in (-1, 1)], tube([(-W - .6, H, 0), (0, H + .07, 0), (W + .6, H, 0)], .165, (.44, .44, .18), 5, 'bark'), g(9, 1.0)), meta=meta())
def ramp():
    L, h = 3.0, .85; an = np.degrees(np.arctan2(h, L)); q = R(3); up = lambda m: m.turn(-an, 0, 0).move(0, h / 2, 0); n = 8; w = 2.66 / n; o = [up(join(*[box(w - .02, .09, L * 1.045, tone(WOOD2, q.uniform(.88, 1.14)), .014, 'wood', (-1.33 + w * (i + .5), -.055, 0), grain='z') for i in range(n)]))]; sd = [up(pole([(s * 1.40, .0, -1.56), (s * 1.40, .01, 0), (s * 1.40, 0, 1.56)], .105, BARK2, 9, moss=.55, seed=s + 2)) for s in (-1, 1)]; o += sd + [pole([(-1.5, .60, 1.38), (1.5, .60, 1.38)], .11, BARK, 8, moss=.3), pole([(-1.5, .24, .15), (1.5, .24, .15)], .13, BARK, 8, moss=.3)] + [pole([(x, -.1, 1.40), (x, .70, 1.40)], .11, BARK2, 7, (0, 0)) for x in (-1.25, 0, 1.25)]
    ch = [box(.80, .014, .17, (1.0, .82, .26), .004, at=(s * .27, 0, 0)).turn(0, s * 34, 0).move(0, .042, z) for z in (-.85, -.05, .75) for s in (-1, 1)]; P = A([(s * (1.40 + q.uniform(-.05, .05)), h / 2 + z / L * h + .13, z) for s in (-1, 1) for z in (-1.1, -.2, .8)]); return dict(mesh=join(*o, up(join(*ch)).set(glow=.30), strewn(P, A([(0, 1, -.25)] * 6), .32, 2), fern(5, .42, 2, FERN, (1.62, 0, .7), .8), fern(5, .38, 3, FERN2, (-1.62, 0, .2), .8)), meta=meta())
def arch(lo=False):
    """start and finish: two old trunks grown together over the road, hung with leaves and lanterns; an owl sits in the middle"""
    W, H = 5.4, 4.6; o, hl = [], []; k = 0 if lo else 1; sg = (5, 5) if lo else (10, 11)
    for s in (-1, 1):
        o += [bole([(s * (W + .45), -.3, .1), (s * (W + .10), 1.5, -.12), (s * (W + .22), 3.2, .12), (s * (W - .35), 4.75, 0), (s * 2.9, 5.55, -.1), (s * .2, 5.55, 0)], [.46, .33, .29, .25, .19, .13], 3 + s, BARK2, sg[0], sg[1] + 2, 4, .8, .6, .55, 1.0)]
        if k: o += [tube(line([(s * (W - .25), -.2, -.35), (s * (W + .42), 1.4, -.20), (s * (W - .10), 2.7, -.36), (s * (W + .15), 3.9, -.1), (s * (W - .9), 4.85, -.22), (s * 2.6, 5.15, .12), (s * .1, 5.75, .05)], 15), np.linspace(.17, .07, 15), BARK, 6, 'bark', caps=False), tube([(s * (W + .1), 4.1, 0), (s * (W + .9), 5.2, .1), (s * (W + 1.5), 5.9, 0)], [.17, .11, .05], BARK2, 6, 'bark', caps=False)]
        o += [pumpkin(.44, .8, 9 if k else 6, 2, PUMP, 2, k == 1, 7 if k else 4).move(s * (W - .35), 0, -.95)] + ([pumpkin(.27, .8, 8, 2, (.96, .68, .22), 4, m=6).move(s * (W + .35), 0, -1.15), pumpkin(.22, .8, 8, 2, (.90, .84, .68), 5, m=6).move(s * (W + .05), .0, -1.42), fern(7, .8, 5, FERN, (s * (W + .95), 0, -.4), .8)] if k else [])
        L = [(s * (W + 1.1), 5.9, 0, .95), (s * (W - .2), 5.9, 0, 1.05), (s * (W - 2.0), 6.2, 0, .85), (s * (W + .4), 5.0, .3, .8)]; o.append(bend(autumn(L, 13 if lo else 64, 1.5 if lo else .86, [P_RED, P_ORA][s > 0], 3 + s, up=.2), 4, 8, .25))
        for x, y in ((s * 1.9, 5.36), (s * 3.7, 5.10)): o.append(lantern(.21, .44, n=6 if k else 4, cord=.26).move(x, y, -.10)); hl.append(warm(x, y - .5, -.1, 1.9))
    pt = [(-W + .1, 4.5, -.2), (-3.4, 4.80, -.22), (0, 5.42, -.24), (3.4, 4.80, -.22), (W - .1, 4.5, -.2)]; o += [garland([(-4.6, 5.2, -.12), (-2.4, 5.55, -.15), (0, 5.62, -.15), (2.4, 5.55, -.15), (4.6, 5.2, -.12)], 16 if lo else 86, .95 if lo else .54, 4, .24)]
    if k:
        o += [owl(1.35, lo=False).move(0, 5.66, -.06)]
        for s in (-1, 1):
            X = np.linspace(.55, 5.0, 8) * s; Y = 5.16 - .42 * sin(np.linspace(0, pi, 8)) - np.linspace(0, .5, 8); o.append(tube(np.stack([X, Y, X * 0 - .2], 1), .014, (.80, .66, .42), 3, caps=False)); o.append(cards(np.stack([X[:], Y - .20, X * 0 - .22], 1), A([(0, .1, -1)] * 8), .0 + .52, A([LEAFC[i % 3] for i in range(8)]), 'maple', 3, up=1, sway=.12, leaf=.9))
    return dict(mesh=join(*o), meta=meta(halo=hl))
# ---------- trees
def tree(seed, h, r, lean, lumps, pal, count, size, bark=BARK, roots=5, flare=1.2, moss=.6, low=1.6, n=13, m=10, white=False, cells=('broad', 'maple'), split=.62, fallen=0, fc=.17, fs=2.15, extra=None, side=.6, limb=.42, fh=None):
    """lumps: (x, y, z, radius) from the top of the trunk"""
    def f():
        q = R(seed); tp = A((lean, h, 0.)); path = [(0, -.4, 0), (q.normal() * .10 - lean * .08, h * .32, q.normal() * .10), (lean * .40, h * .66, q.normal() * .12), tuple(tp)]; L = [(tp[0] + x, tp[1] + y, tp[2] + z, rr) for x, y, z, rr in lumps]; hi = max(l[1] + l[3] for l in L); t = [bole(path, [r * 1.12, r * .98, r * .80, r * .62], seed, bark, n, m, roots, flare, fh or r * 1.5, moss, low, side, .09, white)]
        for i, l in enumerate(L): b = A(path[2]) + (tp - A(path[2])) * min(1, .25 + .2 * i); e = A(l[:3]); t.append(tube(line([b, (b + e) / 2 + (0, -.12 * l[3], 0), e], 5), np.linspace(r * limb, r * .10, 5), tone(bark, .92), 5 if r < .4 else 6, 'bark', caps=False))
        o = [bend(join(*t), h * .3, hi, .22), bend(autumn(L, count, size, pal, seed, cells, split), h * .3, hi, .42)]
        if fallen: o.append(litter(fallen, r * 1.6, r * 1.5 + 2.2, seed, .75, .05, cols=[pal[0][1], pal[1][1], pal[2][1]]))
        if extra: o += extra(L)
        fr = bend(tube(line(path, 4), [r * 1.75, r * 1.0, r * .82, r * .5], tone(mix(A(bark), A(MOSS), .30 if moss else 0), .92), 6, 'bark', caps=False), h * .3, hi, .22); return dict(mesh=join(*o), far=join(fr, bend(autumn(L, count * fc, size * fs, pal, seed + 1, ('broad',), 1.0), h * .3, hi, .42)), meta=meta(aofar=3.0))
    return f
def giantx(seed):
    """what lives on a giant: shelf mushrooms, ivy, a little owl hole"""
    def f(L): q = R(seed); n = 26; a = q.uniform(2.6, 5.6, n); y = q.uniform(.5, 4.6, n); r = .78 - .05 * y; P = np.stack([cos(a) * r, y, sin(a) * r], 1); return [cards(P, np.stack([cos(a), a * 0 + .2, sin(a)], 1), .55 * q.uniform(.8, 1.2, n), A([[(.40, .52, .16), (.82, .20, .10), (.55, .60, .20)][i] for i in q.integers(0, 3, n)]), 'maple', seed, sway=.02), fungi([(-.52, 1.5, -.62, 0), (-.40, 1.72, -.66, 0), (-.60, 1.92, -.48, 0)], r=.24), fern(7, .8, seed, FERN, (.62, .10, -.95), .8), shroom(.42, .20, RED, seed, 5, 10).move(-.95, 0, -.85), shroom(.28, .14, RED, seed + 1, 4, 9).move(-.72, 0, -1.05)]
    return f
G_L = [(0, 1.3, 0, 2.1), (2.1, .3, .5, 1.75), (-2.1, .5, -.3, 1.8), (.3, .4, -2.0, 1.7), (-.2, .3, 2.0, 1.7), (.2, 2.8, 0, 1.5)]
G_L2 = [(0, 1.0, 0, 2.0), (2.3, .7, -.3, 1.6), (-2.2, .1, .4, 1.8), (.2, .2, -2.1, 1.7), (.1, .6, 1.9, 1.6), (.6, 2.5, .2, 1.5)]
M_L = [(0, .7, 0, 1.45), (1.25, .15, .35, 1.15), (-1.25, .25, -.2, 1.2), (.2, .2, -1.2, 1.1), (-.1, .2, 1.2, 1.1), (.1, 1.65, 0, 1.0)]
B_L = [(0, -.9, 0, .95), (.45, .1, .2, .90), (-.40, -.2, -.2, .90), (0, 1.0, 0, .75), (.05, 1.75, 0, .5)]
def sapling(seed, pal):
    L = [(0, 1.15, 0, .52), (.34, .88, .1, .40), (-.32, .95, -.08, .42), (.02, 1.52, 0, .36)]
    def f(): return dict(mesh=join(tube(line([(0, -.1, 0), (.04, .5, 0), (0, 1.3, 0)], 4), [.055, .042, .03, .015], BARK, 5, 'bark', caps=False), bend(autumn(L, 52, .52, pal, seed, ('maple', 'broad'), .6), .4, 1.9, .3), litter(4, .1, .7, seed, .5, cols=[pal[0][1], pal[1][1]])), far=join(tube([(0, -.1, 0), (0, 1.1, 0)], .05, BARK, 3, caps=False), bend(autumn(L, 11, 1.0, pal, seed, ('broad',), 1), .4, 1.9, .3)), meta=meta())
    return f
def fir(seed=1, H=8.2, W=1.9):
    """a dark spruce: the calm colour between the bright ones"""
    def mk(rows, per, wide, sd):
        q = R(sd); P, N, U, S_, T_ = [], [], [], [], []
        for i in range(rows):
            t = 1 - (1 - i / (rows - 1)) ** 1.35; y = 1.3 + (H - 1.9) * t; r = W * (1 - t) ** .80 + .34; n = max(5, int(per * (1 - t * .55)))
            for a in np.arange(n) / n * 2 * pi + i * 1.1 + q.uniform(-.15, .15): d = A((cos(a), 0, sin(a))); u = unit(d - A((0, .42 - .25 * t, 0))); P.append(A((0, y, 0)) + u * r * .5); N.append(unit(A((0, 1, 0)) + d * .4)); U.append(u); S_.append(r * 1.08); T_.append(q.uniform(0, 1) * .6 + .4 * t)
        n = len(P); T_ = A(T_); m = cards(A(P), A(N), A(S_), mix(np.broadcast_to(V(.12, .22, .12), (n, 3)), V(.30, .44, .20), T_), 'spray', sd, puff=(0, H * .35, 0), up=A(U), aspect=wide, bend=.10, sway=.15, leaf=.5); return m
    tr = lambda n: tube([(0, -.3, 0), (0, H * .5, 0), (0, H, 0)], [.27, .12, .02], (.16, .19, .10), n, 'bark', caps=False); tip = cards(A([(0, H - .1, 0)] * 2), A([(0, 0, -1.), (1., 0, 0)]), 1.0, A([(.28, .42, .19)] * 2), 'spray', 1, up=1, sway=.15); return dict(mesh=join(tr(7), mk(13, 11, .85, seed), tip), far=join(tr(4), mk(6, 6, 1.35, seed), tip), meta=meta(aofar=2.5))
def fallen():
    """a giant that fell long ago: moss, ferns and mushrooms grow on it"""
    m = tube(line([(-3.2, .52, .3), (-1.4, .60, .05), (.6, .56, -.05), (2.8, .46, .15), (3.4, .44, .2)], 9), [.64, .62, .60, .58, .55, .53, .50, .47, .45], BARK, 13, 'bark', caps=False).rough(.05, 1.4, 3); m = mossy(m, 5, .15, .60, n=36, size=.17); q = R(3); rt = [tube(line([(-3.0, .55, .3), (-3.5, .55 + sin(a) * .5, .3 + cos(a) * .5), (-3.75, .60 + sin(a) * 1.05, .3 + cos(a) * 1.0)], 4), [.26, .17, .10, .03], BARK2, 6, 'bark', caps=False) for a in np.arange(7) / 7 * 6.28 + .3]; return dict(mesh=join(m, cutend((3.4, .44, .2), (1, 0, .1), .45, 13), *rt, fern(8, .85, 1, FERN, (-1.2, 1.08, 0), .75), fern(7, .7, 2, FERN2, (1.5, .95, .05), .75), fern(7, .8, 3, FERN, (.4, 0, -.75), .8), *[shroom(h, r_, RED, i, 5, 10).move(x, y, z) for i, (x, y, z, h, r_) in enumerate(((.1, 1.08, -.1, .42, .20), (.40, 1.04, .06, .30, .15), (-2.1, 0, -.75, .46, .22), (-1.85, 0, -.9, .30, .14)))], fungi([(1.1, .62, -.56, 0), (1.42, .74, -.52, 0), (.85, .80, -.53, 0)], r=.22), ontop(m, 14, .5, 6)), meta=meta())
# ---------- small things on the ground
def small(*m, **k): return dict(mesh=join(*m), meta=meta(noshade=1, max=88, **k))
def fernA(): return small(fern(11, .98, 1, FERN, up=.75), fern(5, .55, 4, FERN, up=1.1))
def fernB(): return small(fern(10, .88, 6, FERN2, up=.7), fern(5, .5, 8, FERN2, up=1.1))
def toads(): return small(shroom(.52, .26, RED, 1, 7, 13), shroom(.36, .19, RED, 2, 5, 10).move(.36, 0, -.12), shroom(.22, .12, RED, 3, 4, 9).move(-.26, 0, -.20), litter(3, .1, .5, 2, .4))
def ceps(): return small(*[shroom(h, r, c, i, 0, 11, fat=.46, ring=False).move(x, 0, z) for i, (x, z, h, r, c) in enumerate(((0, 0, .34, .21, (.60, .33, .16)), (.32, -.10, .24, .15, (.68, .39, .19)), (-.20, -.20, .17, .10, (.54, .29, .14))))], litter(3, .1, .5, 5, .4))
def chanter(): q = R(4); return small(*[lathe([(r * .28, -.02), (r * .30, h * .5), (r * .95, h * .92), (r * 1.05, h), (r * .8, h * .93), (0, h * .70)], tone((.98, .68, .18), k), 9, sharp=80).turn(q.normal() * 8, 0, q.normal() * 8).move(x, 0, z) for x, z, h, r, k in ((0, 0, .28, .15, 1), (.22, -.12, .20, .11, .94), (-.17, -.16, .23, .12, 1.03), (.05, -.27, .15, .08, .97), (-.05, .2, .2, .1, .9))], litter(2, .1, .4, 5, .36))
def drift(): return small(litter(13, 0, 1.1, 3, .72, .04), leafpile(.40, .22, 4, .22))
def goldgrass(): return small(blades(24, .20, .62, .022, (.60, .44, .16), (.92, .76, .36), 2, .75))
def asters():
    q = R(5); o = [blades(12, .22, .42, .024, (.22, .34, .12), (.46, .56, .20), 3, .7)]
    for i in range(9): a = i * 2.4; d = .28 * np.sqrt(i / 9); p = A((cos(a) * d, q.uniform(.34, .54), sin(a) * d)); o += [blades(1, .01, p[1], .010, (.3, .42, .16), (.3, .42, .16), 1, 0).move(p[0], 0, p[2]), lay(lathe([(.085, .02), (.03, .0), (0, .006)], (.60, .42, .82), 8, leaf=.6), p, unit((q.normal() * .3, 1, -.7))), dome(.026, p + (0, .008, -.005), (0, 1, -.7), GOLD, 5)]
    return small(*o)
def berries(): d = berrybush(.62, .80, 9, 84, 48, (.16, .26, .08), (.48, .56, .18), rust=.35); return d
def bramble(): return berrybush(.75, .72, 12, 100, 48, (.42, .10, .06), (.88, .32, .12), (.16, .12, .30), 0)
def patch():
    return dict(mesh=join(pumpkin(.50, .78, 10, 2, PUMP, 1), pumpkin(.34, .8, 9, 2, (.96, .58, .12), 2, m=6).move(.72, 0, -.22), pumpkin(.26, .8, 8, 2, (.92, .86, .68), 3, m=6).move(-.58, 0, -.36), vine([(.0, .8, .1), (.3, .5, .4), (.8, .05, .5), (1.3, .04, .2), (1.2, .04, -.3)], 4, 9, .46), vine([(-.1, .2, .4), (-.6, .05, .3), (-1.1, .05, 0)], 6, 6, .46)), meta=meta())
def stones(): m = [boulder(31 + i, r, 2 if i == 0 else 1, STONE, at, .16, 10, 1.4) for i, (r, at) in enumerate((((.46, .34, .40), (0, 0, 0)), ((.26, .19, .22), (.55, 0, -.16)), ((.17, .12, .15), (-.46, 0, -.24))))]; return dict(mesh=join(*m, fern(6, .46, 3, FERN, (.28, 0, -.36), .8), ontop(m[0], 4, .36, 2)), meta=meta())
def beamspot(kind):
    """a place where the sun falls through the trees: a soft shaft of light over ferns and mushrooms (the light is a row of halos)"""
    def f():
        d = unit(A((-.62, 1.0, .34))); hl = []
        for i in range(12): t = .2 + i * .74; p = d * t; s = 1.05 + .07 * i; k = .30 * (1 - .055 * i); hl.append((float(p[0]), float(p[1]) + .1, float(p[2]), s, (1.0 * k, .70 * k, .32 * k)))
        return dict(mesh=join(*([fern(9, .8, 1, FERN2), shroom(.36, .18, RED, 1, 5, 10).move(.4, 0, -.3), shroom(.24, .12, RED, 2, 4, 9).move(.62, 0, -.18)] if kind else [fern(9, .85, 5, FERN), litter(6, .2, .9, 4, .5)])), meta=meta(noshade=1, halo=hl, max=88))
    return f
# ---------- night things
BLUE = (.36, .86, .92); LILA = (.72, .52, .98); LIME = (.62, .95, .50)
def glower(seed, spec, c, k):
    def f(): return dict(mesh=join(*[shroom(h, r, c, seed + i, 5 if r > .15 else 3, 12 if r > .2 else 9, stem=(.86, .92, .92), glow=.80, fat=.24, flat=.74, ring=False) .move(x, 0, z) for i, (x, z, h, r) in enumerate(spec)], fern(5, .5, seed, FERN, (.1, 0, .22), .8)), meta=meta(noshade=1, halo=[(0., spec[0][2] * .85, 0., 1.7, k), (float(spec[1][0]), spec[1][2] * .8, float(spec[1][1]), 1.1, tuple(x * .7 for x in k))]))
    return f
def face(r, sq, pts, k=1.02):
    """projects a flat outline (x, y) onto the front of a pumpkin"""
    p = A(pts, float); c = p.mean(0); p = np.concatenate([p, [c]]); z = -r * np.sqrt(np.clip(1 - (p[:, 0] / r) ** 2 - ((p[:, 1] - r * sq * .94) / (r * sq * 1.02)) ** 2, .05, 1)) * k; n = len(pts); return Mesh(np.stack([p[:, 0], p[:, 1], z], 1), [((i + 1) % n, i, n) for i in range(n)], (1.0, .78, .28), glow=1.0, nn=[(0, 0, -1)] * (n + 1))
def jackhead(r=.5, sq=.80, seed=0):
    y = r * sq * .94; eye = [face(r, sq, ngon(7, r * .16, s * r * .33, y + r * .20) * A((1, 1))) for s in (-1, 1)]; t = np.linspace(-1, 1, 7); up = [(x * r * .46, y - r * .14 - r * .13 * (1 - x * x)) for x in t]; dn = [(x * r * .40, y - r * .20 - r * .30 * (1 - x * x)) for x in t[::-1]]; mouth = []
    for i in range(6): mouth.append(face(r, sq, [up[i], up[i + 1], dn[5 - i], dn[6 - i]][::-1]))
    return join(pumpkin(r, sq, 10, 2, PUMP, seed), *eye, *mouth, face(r, sq, [(-r * .07, y - r * .02), (r * .07, y - r * .02), (0, y + r * .10)]))
def jack(): return dict(mesh=join(jackhead(.46), pumpkin(.27, .8, 8, 2, (.96, .66, .20), 3, m=6).move(.62, 0, -.1), litter(4, .3, .8, 3, .45)), meta=meta(halo=[(0., .36, -.45, 1.7, (.9, .36, .06))]))
# ---------- things made by somebody
def lamp():
    """a crooked branch stuck in the ground with a lantern"""
    o = [tube(line([(0, -.2, 0), (.05, .9, 0), (-.05, 1.8, .02), (.08, 2.45, 0), (.40, 2.72, 0), (.70, 2.60, 0)], 12), np.linspace(.095, .035, 12), BARK2, 7, 'bark', caps=False), tube([(-.02, 2.0, 0), (-.22, 2.35, .04), (-.24, 2.6, .02)], [.05, .035, .012], BARK2, 5, 'bark', caps=False), lantern(.20, .44, cord=.14).move(.68, 2.60, 0), cards(A([(.10, 2.55, -.06), (-.22, 2.5, 0), (.42, 2.76, 0)]), A([(0, .4, -1), (-.3, .4, -1), (.2, 1, -.5)]), .46, A(LEAFC[:3]), 'maple', 1, sway=.05), boulder(2, (.20, .14, .18), 1, STONE, (.16, 0, -.06), .15, 0), boulder(4, (.17, .12, .15), 1, STONE2, (-.15, 0, -.08), .15, 0), pumpkin(.17, .8, 8, 2, PUMP, 1, m=5).move(-.05, 0, -.30)]; return dict(mesh=join(*o), meta=meta(halo=[warm(.68, 2.18, 0, 1.9)]))
def sign():
    P = [(-.55, 0), (.42, 0), (.66, .17), (.42, .34), (-.55, .34)]; bd = lambda c: join(disc(P, -.035, c, 'wood'), box(.97, .34, .06, c, .01, 'wood', (-.065, 0, 0)), Mesh([(.42, 0, -.03), (.66, .17, -.03), (.42, .34, -.03), (.42, 0, .03), (.66, .17, .03), (.42, .34, .03)], [(0, 2, 1), (3, 4, 5), (0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)], c, 'wood')); return dict(mesh=join(pole([(0, -.15, 0), (.03, .8, 0), (-.02, 1.62, 0)], [.085, .075, .07], BARK2, 8, (0, 1), moss=.4), bd(WOOD2).turn(0, 0, 4).move(.08, 1.08, -.10), bd(HONEY).scale(-.86, .86, 1).turn(0, 0, -5).move(-.06, .66, -.10), owl(.62).move(-.02, 1.61, 0), shroom(.24, .12, RED, 1, 4, 9).move(.24, 0, -.10), fern(6, .42, 2, FERN, (-.18, 0, -.10), .8)), meta=meta())
def plankroof(W, D, y, rise, over=.35, rows=5, c=(.66, .30, .17), seed=0, lo=False):
    """a roof with its ridge along Z: rows of wavy shingles"""
    q = R(seed); o = []; half = W / 2 + over; sl = np.hypot(half, rise); an = np.degrees(np.arctan2(rise, half)); R_ = 2 if lo else rows
    for s in (-1, 1):
        for i in range(R_):
            t = (i + .5) / R_; k = 1 if lo else 4; dw = (D + over * 2) / k
            for j in range(k): o.append(shg(sl / R_ * 1.18, dw * .97, tone(c, q.uniform(.80, 1.16)), s, an, half * t, y + rise * (1 - t) + (.02 * q.random()), -D / 2 - over + dw * (j + .5), lo))
    return join(*o)
def shg(l, w, c, s, an, x, y, z, lo): m = box(l, .07, w, c, 0, 'wood', grain='x'); return m.turn(0, 0, -(an - 5)).move(x, y, z) if s > 0 else m.turn(0, 0, (an - 5)).move(-x, y, z)
def cabin(W, D, H, rise, lo=False, seed=0, wall=WOOD2):
    """a small plank house, its front to -Z, the floor at y = 0"""
    q = R(seed); o = []; n = 2 if lo else 8
    for i in range(n): x = -W / 2 + W * (i + .5) / n; hh = H + rise * (1 - abs(x) / (W / 2 + .35)) - .04; o += [box(W / n * .97, hh, .08, tone(wall, q.uniform(.84, 1.10)), 0, 'wood', (x, 0, z), grain='y') for z in (-D / 2, D / 2)]
    for s in (-1, 1): o += [box(.08, H, D / m_ * .97, tone(wall, q.uniform(.84, 1.06)), 0, 'wood', (s * W / 2, 0, -D / 2 + D * (i + .5) / m_), grain='y') for m_ in ((1,) if lo else (6,)) for i in range(m_)]
    return join(*o, plankroof(W, D, H + .04, rise, .35, 4, (.72, .27, .14), seed, lo))
def rail_(P, h=.55, c=BARK2, lo=False, close=False):
    """a railing of branches along points"""
    P = A(P, float); o = [tube(P + (0, h, 0), .045, c, 3 if lo else 5, 'bark')] + ([] if lo else [tube(P + (0, h * .5, 0), .028, c, 4, 'bark')]) + ([] if lo else [tube([p, p + (0, h + .06, 0)], .05, tone(c, .9), 5, 'bark') for p in P]); return join(*o)
def hollow(lo=False):
    """the old hollow tree: a door between the roots, lit windows, a balcony with an owl"""
    k = 0 if lo else 1; h = 7.4; r = 1.45; path = [(0, -.8, 0), (-.12, 2.4, .05), (.15, 5.0, 0), (.35, h, .1)]; rs = [1.62, 1.40, 1.22, 1.0]; o = [bole(path, rs, 7, (.42, .32, .245), 9 if lo else 26, 6 if lo else 16, 6, .85, 1.05, .52, 1.5, .5, .07)]; tp = A(path[3]); L = [(tp[0] + x, tp[1] + y, tp[2] + z, q_) for x, y, z, q_ in ((0, 1.7, 0, 2.5), (2.7, .5, .5, 2.0), (-2.7, .8, -.2, 2.1), (.2, .4, -2.4, 1.9), (0, .6, 2.4, 1.9), (.3, 3.5, 0, 1.7), (-3.2, -1.7, -.5, 1.2))]
    for i, l in enumerate(L): b = A((.1, 5.0 + .35 * i, 0)); e = A(l[:3]); o.append(tube(line([b, (b + e) / 2 + (0, -.3, 0), e], 3 if lo else 6), np.linspace(.62, .10, 3 if lo else 6), (.40, .30, .23), 4 if lo else 7, 'bark', caps=False))
    o.append(bend(autumn(L, 66 if lo else 340, 2.6 if lo else 1.31, P_ORA, 5, ('broad',) if lo else ('broad', 'maple'), 1.0 if lo else .62), 4, 13, .3)); hl = [warm(0, 1.0, -2.3, 2.4, .8), warm(.55, 3.15, -1.6, 2.0, .8), warm(-.55, 4.5, -1.5, 1.8, .8), warm(-1.05, 1.9, -2.15, 1.7)]
    fz = -1.86; o += [box(1.55, 2.0, .5, DARK, .1, 'bark', (0, -.1, fz + .30)), door(1.05, 1.75, 0, .10, fz - .0, (.30, .50, .40), WOOD2, lo)]
    o += [window(.30, .52, 3.12, -1.42, n=10) if k else disc(ngon(6, .3, .52, 3.12), -1.44, LIT, glow=.85), window(.24, -.50, 4.52, -1.32, n=10) if k else disc(ngon(6, .24, -.5, 4.52), -1.34, LIT, glow=.85), lantern(.19, .42, n=6 if k else 4).move(-1.0, 2.35, -2.12)]
    if k:
        o += [pole([(-.95, 2.30, -1.5), (-1.02, 2.42, -2.22)], [.07, .05], BARK2, 6), tube(line([(-.80, 0, fz - .10), (-.74, 1.2, fz - .12), (-.50, 1.86, fz - .15), (0, 2.12, fz - .18), (.50, 1.86, fz - .15), (.74, 1.2, fz - .12), (.80, 0, fz - .10)], 15), .13, BARK2, 7, 'bark', caps=False)] + [lathe([(.52 - .05 * i, -.2), (.52 - .05 * i, .09 - .02 * i), (.46 - .05 * i, .11 - .02 * i), (0, .11 - .02 * i)], tone(STONE, 1.05 - .06 * i), 9, 'stone', sharp=40).scale(1.2, 1, .7).move(.08 * (-1) ** i, 0, fz - .55 - i * .62) for i in range(3)]
        a = np.linspace(-2.45, -.75, 7); P = np.stack([.52 + cos(a) * .92, a * 0 + 2.52, -.92 + sin(a) * .95], 1); fl = np.concatenate([P, [(.6, 2.52, -.9)]]); o += [Mesh(np.concatenate([fl, fl - (0, .10, 0)]), [(i, 7, i + 1) for i in range(6)] + [(i + 8, i + 9, 15) for i in range(6)] + [t for i in range(6) for t in ((i, i + 1, i + 9), (i, i + 9, i + 8))], WOOD2, 'wood', sharp=30), rail_(P, .46), owl(1.0).move(.96, 3.0, -1.72)]
        o += [shroom(.95, .46, RED, 1, 8, 15).move(1.95, 0, -1.55), shroom(.60, .30, RED, 2, 6, 12).move(2.45, 0, -1.25), shroom(.42, .20, RED, 3, 5, 10).move(1.65, 0, -2.05), fungi([(-1.28, 1.35, -1.05, 0), (-1.18, 1.75, -1.0, 0), (-1.32, 2.1, -.75, 0)], r=.34), fern(9, 1.2, 1, FERN, (-2.0, 0, -1.5), .8), fern(8, 1.0, 2, FERN2, (1.2, 0, -2.2), .8), pumpkin(.36, .8, 9, 2, PUMP, 1).move(-1.15, 0, -2.45), pumpkin(.24, .8, 8, 2, (.96, .68, .22), 2, m=6).move(-1.55, 0, -2.70), litter(16, 1.8, 3.4, 3, .9, .05)]
    return dict(mesh=join(*o), meta=meta(halo=hl, aofar=3.5))
def treehouse(lo=False):
    k = 0 if lo else 1; h = 8.2; path = [(0, -.5, 0), (.12, 2.8, 0), (-.05, 5.4, .1), (.3, h, 0)]; o = [bole(path, [.98, .84, .72, .55], 11, BARK, 7 if lo else 16, 5 if lo else 13, 5, 1.1, .9, .6, 1.8, .6, .08)]; tp = A(path[3]); L = [(tp[0] + x, tp[1] + y, tp[2] + z, q_) for x, y, z, q_ in ((0, 1.3, 0, 2.2), (2.3, .3, .6, 1.75), (-2.3, .5, .3, 1.8), (.2, .9, -1.9, 1.5), (0, .3, 2.1, 1.7), (.2, 2.9, 0, 1.5))]; y = 3.7
    for i, l in enumerate(L): b = A((.05, 6.0 + .3 * i, .05)); e = A(l[:3]); o.append(tube(line([b, (b + e) / 2 + (0, -.2, 0), e], 3 if lo else 5), np.linspace(.36, .08, 3 if lo else 5), BARK, 4 if lo else 6, 'bark', caps=False))
    o += [bend(autumn(L, 60 if lo else 285, 2.35 if lo else 1.24, P_GOLD, 6, ('broad',) if lo else ('broad', 'maple'), 1.0 if lo else .62), 5, 13, .3)]; hz = -1.35; pl = 3.7
    n = 1 if lo else 11; o += [box(pl / n * .96, .10, 3.9, tone(WOOD, R(i).uniform(.86, 1.14)), 0, 'wood', (-pl / 2 + pl * (i + .5) / n, y - .10, -.55), grain='z') for i in range(n)] + [beam((s * 1.55, y - .1, z), (s * .55, y - 1.6, z * .35), .14, .14, BARK2) for s in (-1, 1) for z in (-1.8, .7)][:4 if k else 2] + ([box(pl, .16, .14, WOOD, .02, 'wood', (0, y - .26, z)) for z in (-2.1, .9)] if k else [])
    hs = cabin(2.3, 1.7, 1.55, 1.05, lo, 3); fz = hz - .85 - .05; o += [hs.move(-.42, y, hz + .05), door(.66, 1.22, -.88, y, fz - .03, (.30, .48, .52), WOOD, lo), window(.27, .16, y + .86, fz - .03, WOOD) if k else disc(ngon(6, .27, .16, y + .86), fz - .03, LIT, glow=.85), disc(ngon(8 if k else 5, .17, -.42, y + 1.92), fz - .04, LIT, glow=.85)]
    hl = [warm(.16, y + .86, fz - .2, 1.9, .8), warm(1.62, y + .65, -2.4, 1.9), warm(-1.76, y + .65, -2.4, 1.9)]
    if k:
        o += [rail_([(-1.80, y, -.3), (-1.80, y, -1.4), (-1.80, y, -2.44), (-1.3, y, -2.44)]), rail_([(.05, y, -2.44), (.9, y, -2.44), (1.80, y, -2.44), (1.80, y, -1.2), (1.80, y, .3), (1.80, y, 1.3)]), hoop(ngon(8, .18, -.42, y + 1.92), .03, fz - .05, .1, WOOD)]
        for x in (1.80, -1.80): o += [pole([(x, y, -2.44), (x, y + 1.15, -2.46)], .055, BARK2, 6), pole([(x, y + 1.10, -2.46), (x * .90, y + 1.16, -2.58)], .035, BARK2, 5), lantern(.17, .36).move(x * .92, y + 1.12, -2.58)]
        lx = -.62; o += [tube([(lx + s * .27, y - .02, -2.52), (lx + s * .28, 1.6, -2.60), (lx + s * .30, -.05, -2.72)], .030, (.80, .66, .42), 4, 'cloth', caps=False) for s in (-1, 1)] + [pole([(lx - .33, .30 + i * .42, -2.70 + .021 * i * 1.0), (lx + .33, .30 + i * .42, -2.70 + .021 * i)], .036, WOOD2, 5) for i in range(8)]
        o += [pumpkin(.24, .8, 8, 2, PUMP, 1, m=6).move(1.25, y, -2.1), pumpkin(.17, .8, 8, 2, (.96, .70, .24), 2, m=5).move(.92, y, -2.2), owl(.85).move(-.42, y + 2.64, hz - .75), fern(9, 1.0, 1, FERN, (1.4, 0, -1.2), .8), fern(8, .9, 2, FERN2, (-1.6, 0, -.8), .8), shroom(.55, .27, RED, 1, 6, 12).move(1.0, 0, -1.7), shroom(.36, .18, RED, 2, 5, 10).move(1.32, 0, -1.95), litter(14, 1.2, 3.0, 3, .85, .05), garland([(-1.85, y - .15, -2.46), (-.9, y - .42, -2.48), (.1, y - .16, -2.46), (1.0, y - .42, -2.48), (1.85, y - .15, -2.46)], 34, .40, 6, .08)]
        q = R(7); rfP = A([(-.42 + s * t, y + 1.68 + 1.05 * (1 - t / 1.5) + .10, hz + z) for s, t, z in zip(q.choice([-1, 1], 14), q.uniform(.1, 1.4, 14), q.uniform(-1.0, 1.1, 14))]); o.append(strewn(rfP, A([(0, 1, -.1)] * 14) + q.normal(size=(14, 3)) * .2, .5, 8))
    return dict(mesh=join(*o), meta=meta(halo=hl, aofar=3.0))
def shroomhouse(lo=False):
    """a cottage in a giant toadstool"""
    k = 0 if lo else 1; n = 10 if lo else 26; st = lathe([(1.50, -.4), (1.46, .1), (1.26, .9), (1.10, 1.8), (1.02, 2.5), (1.12, 2.95)], CREAM, n, 'plaster', sharp=80).vary(.06, 2, 2); st.solid(); st.c = mix(st.c, V(*MOSS2), smooth(.55, 0, st.v[:, 1] + (fbm(st.v * 3, 3, 1) - .5) * .9) * .85).astype(F); r, y = 2.55, 2.75; t = A([-.10, .12, .36, .62, .88, 1.14, 1.38, pi / 2]) if k else A([-.1, .3, .8, 1.25, pi / 2]); c = lathe([(1.05, y + .12), (r * .92, y - .16)] + [(r * cos(a) if a < 1.56 else 0, y + .05 + sin(a) * r * .84) for a in t], RED, n, gloss=.35, sharp=75); c.solid(); lw = c.nn[:, 1] < -.2; c.c = np.where(lw[:, None], V(.92, .80, .62), c.c * (.80 + .24 * smooth(y, y + 2, c.v[:, 1]))[:, None]).astype(F); c.gloss = np.where(lw, 0, c.gloss).astype(F); o = [st, c]; q = R(4)
    for i in range(9 if lo else 17): a = i * 2.4 + .4; e = (1.40, .30, .78, .48, 1.05, .22, .68, .94)[i % 8]; d = A((cos(a) * cos(e), sin(e), sin(a) * cos(e))); o.append(dome((.34, .22, .28, .18)[i % 4], d * A((r, r * .84, r)) * .995 + (0, y + .05, 0), d / A((1, .84, 1)), CREAM, 5 if lo else 9, .28))
    fz = -1.33; o += [door(.86, 1.42, -.10, .05, fz - .10, (.34, .46, .24), WOOD, lo)]; hl = [warm(-.1, 1.0, -1.8, 2.0, .7), warm(.78, 1.5, -1.3, 1.7, .8), warm(-.95, 2.0, -1.6, 1.6)]
    o += [(window(.24, 0, 1.62, -1.17, WOOD) if k else disc(ngon(6, .24, 0, 1.62), -1.17, LIT, glow=.85)).turn(0, a, 0) for a in (-36, 62)] + [lantern(.17, .38, n=6 if k else 4).move(-.92, 2.42, -1.55)]
    if k:
        o += [pole([(.95, 4.0, .5), (1.0, 5.35, .5)], [.24, .20], STONE, 9, (0, 1), DARK, mat='stone'), lathe([(.30, 0), (.30, .10), (.22, .10)], STONE2, 9, 'stone', sharp=40).move(1.0, 5.30, .5), pole([(-.75, 2.42, -1.0), (-.93, 2.46, -1.62)], .045, WOOD, 6), beam((-.72, 1.62, fz - .30), (.52, 1.62, fz - .30), .50, .07, (.66, .30, .17)).turn(0, 0, 0), shroom(1.25, .60, (.92, .42, .14), 2, 8, 16).move(1.85, 0, -.7), shroom(.72, .34, RED, 3, 6, 13).move(2.35, 0, -1.25), shroom(.50, .24, RED, 5, 5, 11).move(-1.75, 0, -1.0), fern(9, .95, 3, FERN, (-1.6, 0, -.6), .8), fern(8, .8, 4, FERN2, (1.2, 0, -1.6), .8), pumpkin(.30, .8, 9, 2, PUMP, 2, m=6).move(.62, 0, -1.85)] + [lathe([(.40, -.2), (.40, .07), (.34, .09), (0, .09)], tone(STONE, 1.05 - .05 * i), 8, 'stone', sharp=40).scale(1.2, 1, .75).move(-.1 + .1 * (-1) ** i, 0, fz - .50 - i * .58) for i in range(3)]
        m = c; o += [ontop(c, 18, .62, 5, thr=.72, lift=.04), litter(14, 1.7, 3.2, 6, .85, .05)]
    return dict(mesh=join(*o), meta=meta(halo=hl, aofar=3.0))
def skybridge(lo=False):
    """two giants with a rope bridge between them, high over the road (the road runs along X here)"""
    k = 0 if lo else 1; o, hl = [], []; Z = 7.0; y0 = 6.1; yy = lambda z: 5.55 + .55 * (z / 6.2) ** 2
    for s in (-1, 1):
        path = [(0, -.6, s * (Z + .2)), (.10 * s, 3.2, s * (Z - .05)), (0, 6.4, s * (Z + .1)), (.1, 8.8, s * (Z - .3))]; o.append(bole(path, [.86, .74, .62, .48], 13 + s, BARK, 7 if lo else 15, 5 if lo else 13, 5, 1.1, .85, .62, 2.0, .6, .08)); L = [(x, 9.0 + y, s * (Z + z), r) for x, y, z, r in ((0, .9, -.4, 2.1), (1.9, .2, .2, 1.6), (-1.9, .3, 0, 1.6), (0, .1, -2.3, 1.7), (.2, 2.3, -.3, 1.4))]
        for i, l in enumerate(L): b = A((.03, 7.2 + .25 * i, s * Z)); e = A(l[:3]); o.append(tube(line([b, (b + e) / 2 + (0, -.2, 0), e], 3 if lo else 5), np.linspace(.32, .08, 3 if lo else 5), BARK, 4 if lo else 6, 'bark', caps=False))
        o.append(bend(autumn(L, 42 if lo else 180, 2.3 if lo else 1.24, P_ORA if s > 0 else P_RED, 8 + s, ('broad',) if lo else ('broad', 'maple'), 1.0 if lo else .62), 5, 13, .3)); pf = lathe([(0, y0 - .14), (1.35, y0 - .14), (1.35, y0), (0, y0)], WOOD, 6 if lo else 10, 'wood', sharp=40).move(0, 0, s * Z); o.append(pf)
        if k: o += [beam((x, y0 - .12, s * (Z - .95)), (x * .3, y0 - 1.25, s * (Z - .35)), .11, .11, BARK2) for x in (-.6, .6)] + [fern(9, 1.0, 4 + s, FERN, (-1.0, 0, s * (Z - 1.0)), .8), shroom(.50, .25, RED, 3 + s, 6, 12).move(-1.0, 0, s * (Z - .5)), shroom(.34, .17, RED, 6 + s, 5, 10).move(-1.25, 0, s * (Z - .25)), fungi([(-.62, 2.0, s * (Z - .45), 0), (-.66, 2.3, s * (Z - .2), 0)], r=.24)]
    z = np.linspace(-5.75, 5.75, 9 if lo else 31); o += [box(1.0, .07, 11.5 / 30 * .82, tone(WOOD2, R(i).uniform(.84, 1.14)), 0, 'wood', (0, -.03, 0), grain='x').turn(R(i).normal() * 2, R(i).normal() * 3, 0).move(0, yy(u), u) for i, u in enumerate(z)] if k else [tube(np.stack([z * 0, yy(z), z], 1), .5, WOOD2, 4, 'wood', squash=.10, caps=False)]
    zr = np.linspace(-6.0, 6.0, 5 if lo else 13)
    for x in (-.52, .52):
        o += [tube(np.stack([zr * 0 + x, yy(zr) + .82 - .10 * (1 - (zr / 6) ** 2), zr], 1), .035, (.80, .66, .42), 3 if lo else 5, 'cloth', caps=False)]
        if k: o += [tube(np.stack([zr * 0 + x * .96, yy(zr) + .02, zr], 1), .032, (.80, .66, .42), 4, 'cloth', caps=False)] + [tube([(x * .96, yy(u), u), (x, yy(u) + .78, u)], .016, (.80, .66, .42), 3, 'cloth', caps=False) for u in zr[1:-1]]
    for i, u in enumerate((-4.4, -1.6, 1.6, 4.4)): o.append(lantern(.20, .42, n=6 if k else 4, cord=.22).move(-.50, float(yy(u)) - .02, u)); hl.append(warm(-.5, float(yy(u)) - .42, u, 2.0))
    if k: o += [garland([(-.55, float(yy(u)) + .74, u) for u in np.linspace(-6, 6, 9)], 44, .46, 5, .12), owl(.8).turn(0, 90, 0).move(-.52, float(yy(2.6)) + .72, 2.6)]
    return dict(mesh=join(*o), meta=meta(halo=hl, aofar=3.0))
def canopy(lo=False):
    """two old maples that lean towards each other: the road goes through under their leaves (the road runs along X here)"""
    k = 0 if lo else 1; o = []
    for s in (-1, 1):
        path = [(.0, -.5, s * 6.9), (.15 * s, 2.6, s * 6.75), (-.1, 5.0, s * 5.7), (.05 * s, 6.7, s * 3.8)]; o.append(bole(path, [.56, .46, .36, .22], 23 + s, BARK, 6 if lo else 12, 5 if lo else 11, 5, 1.1, .7, .6, 1.8, .6, .08)); L = [(x, y, s * z, r) for x, y, z, r in ((0, 8.0, 3.9, 1.7), (1.5, 7.5, 5.2, 1.5), (-1.5, 7.6, 5.0, 1.5), (.2, 7.4, 1.9, 1.35), (0, 7.6, 7.0, 1.5), (.1, 9.3, 5.0, 1.4))]
        for i, l in enumerate(L): b = A(path[2]) + (A(path[3]) - A(path[2])) * min(1, .15 * i); e = A(l[:3]); o.append(tube(line([b, (b + e) / 2 + (0, .1, 0), e], 3 if lo else 5), np.linspace(.20, .06, 3 if lo else 5), BARK, 4 if lo else 5, 'bark', caps=False))
        o.append(bend(autumn(L, 38 if lo else 200, 2.1 if lo else 1.08, P_GOLD if s > 0 else P_ORA, 31 + s, ('broad',) if lo else ('broad', 'maple'), 1.0 if lo else .58), 5, 11, .35))
        if k: o += [fern(9, .95, 7 + s, FERN, (-.8, 0, s * 6.3), .8), litter(12, .5, 2.6, 9 + s, .85, .05, (0, s * 7.2))]
    return dict(mesh=join(*o), meta=meta(aofar=3.0))
# ---------- in the air
def goose(q, u=0): return [blob((.16, .14, .40), (.50, .43, .38), (0, 0, 0), 1), tube([(0, .04, .32), (0, .12, .62), (0, .16, .78)], [.085, .055, .06], (.20, .18, .18), 5), Mesh([(0, .05, .16), (0, .05, -.16), (.55, .22 + u, .02), (1.15, .10 + u * 1.7, -.22), (-.55, .22 + u, .02), (-1.15, .10 + u * 1.7, -.22), (.5, .2 + u, -.22), (-.5, .2 + u, -.22)], [(0, 2, 1), (2, 6, 1), (2, 3, 6), (0, 1, 4), (4, 1, 7), (4, 7, 5)], (.40, .35, .32)), Mesh([(0, .02, -.3), (.12, .02, -.55), (-.12, .02, -.55)], [(0, 1, 2)], (.92, .90, .86))]
def geese():
    o = []
    for i, (x, z) in enumerate(((0, 0), (1.5, -1.2), (-1.5, -1.3), (3.0, -2.5), (-3.1, -2.4))): o.append(join(*goose(None, (.12, -.18, .05, .2, -.1, .1, -.15)[i])).move(x, .2 * sin(i * 2.1), z))
    return dict(mesh=join(*o), meta=dict(two=1, ground=False, noshade=1))
def owlfly():
    c = (.58, .40, .25); o = [owl(1.0, c).turn(35, 0, 0).move(0, -.2, .1)]
    for s in (-1, 1):
        for i in range(6): t = i / 5; a = np.radians(8 + t * 62); o.append(blade(A([(s * (.18 + .62 * t + .20 * sin(a)), .20 + .10 * t, .05 + .25 * cos(a))]), A([(s * sin(a), .08, cos(a))]), A([(cos(a), 0, -s * sin(a))]), A([(0, 1., 0)]), .72 - .08 * t, .24, A([tone(c, .8 + .25 * (i % 2))])))
    return dict(mesh=join(*o), meta=dict(two=1, ground=False, noshade=1))
def lampfly():
    """a paper leaf lantern floating up (night)"""
    return dict(mesh=join(lathe([(.16, 0), (.27, .22), (.29, .44), (.20, .64), (0, .74)], (1.0, .60, .20), 7, glow=.95, sharp=80).paint(lambda v, n: mix(np.broadcast_to(V(1.0, .82, .42), v.shape), V(.95, .34, .10), smooth(.05, .7, v[:, 1])))), meta=dict(two=1, ground=False, noshade=1, halo=[(0., .3, 0., 2.0, (1.0, .42, .10))]))
def bit_maple():
    a = np.arange(10) / 10 * 2 * pi + pi / 2; r = A([.115, .05, .105, .045, .075, .03, .075, .045, .105, .05]); v = np.concatenate([np.stack([cos(a) * r, .012 * cos(a * 5), sin(a) * r], 1), [(0, -.008, 0)]]); return dict(mesh=Mesh(v, [((i + 1) % 10, i, 10) for i in range(10)], A([(.95, .42, .12), (.97, .62, .18)] * 5 + [(.86, .26, .10)]), nn=[(0, 1, 0)] * 11), meta=dict(ground=False, aofar=.4, nolod=1, two=1))
PROPS = dict(
    rock0=rock0, rock1=rock1, rock2=rock2, rock3=rock3, rock4=rock4, block0=woodpile, block1=cart, block2=gnome, block3=bigrock, wall0=wattle, wall1=splitrail, wall2=drystone, wall3=logwall, rail=rail, log0=log0, log1=log1, bush0=bush0, bush1=berrybush, pot0=pot0, pot1=pot1, pot2=pot2, pot3=pot3, roller=roller, roller2=roller2,
    squirrel=squirrel, kit=lambda: squirrel(True), swing=swing, swing1=swing1, frame=frame, ramp=ramp, arch=far(arch),
    giantA=tree(1, 6.6, .74, .35, G_L, P_ORA, 300, 1.15, roots=6, moss=.66, low=2.2, n=15, m=12, fallen=12, extra=giantx(1), limb=.40), giantB=tree(2, 7.2, .66, -.45, G_L2, P_GOLD, 290, 1.15, (.42, .335, .26), 5, moss=.62, low=2.0, n=15, m=12, fallen=12, extra=giantx(5), limb=.40),
    mapleR=tree(3, 2.9, .27, .25, M_L, P_RED, 250, .82, fallen=12, low=.8), mapleO=tree(4, 3.3, .29, -.30, M_L, P_ORA, 250, .84, BARK2, fallen=12, low=.8), birch=tree(5, 5.4, .17, .30, B_L, P_GOLD, 190, .68, BIRCH, 4, .8, 0, white=True, n=9, m=12, cells=('round', 'maple'), split=.7, fallen=6, limb=.35), fir=fir,
    sapR=sapling(3, P_RED), sapG=sapling(6, P_GOLD), fallen=fallen, fernA=fernA, fernB=fernB, toads=toads, ceps=ceps, chanter=chanter, drift=drift, goldgrass=goldgrass, asters=asters, berries=berries, bramble=bramble, patch=patch, stones=stones, sunA=beamspot(0), lamp=lamp, sign=sign,
    hollow=far(hollow), treehouse=far(treehouse), shroomhouse=far(shroomhouse), skybridge=far(skybridge), canopy=far(canopy),
    glowA=glower(1, [(0, 0, .62, .27), (.36, -.14, .40, .18), (-.28, -.18, .26, .12)], BLUE, (.10, .55, .70)), glowB=glower(4, [(0, 0, .46, .24), (.32, .06, .30, .15), (-.24, -.16, .34, .15), (.12, -.28, .18, .09)], LILA, (.40, .20, .75)), jack=jack, geese=geese, owlfly=owlfly, lampfly=lampfly, bit_maple=bit_maple)
# light walls, lamp and small things for the distance
def lights(k, f):
    q = {'wall0': lambda: [box(3.74, 1.06, .10, tone(HONEY, .80), 0, 'wood'), redvine((-1.7, -.5), .5, 1.1, 4, 3, size=.75), redvine((.9, 1.7), .8, 1.1, 2, 5, size=.7)], 'wall1': lambda: [box(3.8, .15, .12, WOOD2, 0, 'wood', (0, y - .07, -.12)) for y in (.24, .56, .88)] + [box(.2, 1.12, .19, WOOD2, 0, 'wood', (x, 0, 0)) for x in (-1.72, 0, 1.72)] + [redvine((1.1, 1.7), .5, 1.0, 3, 8, size=.7)], 'wall2': lambda: [box(3.72, .92, .44, (.50, .51, .50), 0, 'stone'), box(3.72, .10, .38, tone(MOSS2, .85), 0, 'stone', (0, .92, 0))], 'wall3': lambda: [box(3.76, .38, .36, c, 0, 'bark', (0, y, 0)) for y, c in ((0, BARK), (.38, BIRCH), (.75, tone(MOSS2, .8)))],
         'lamp': lambda: [tube([(0, -.2, 0), (0, 2.0, 0), (.2, 2.65, 0), (.68, 2.6, 0)], [.09, .06, .05, .04], BARK2, 3, caps=False), box(.34, .30, .34, LIT, 0, at=(.68, 2.06, 0), glow=.95), box(.46, .10, .46, IRON, 0, at=(.68, 2.36, 0))]}.get(k)
    return (lambda: dict(f(), far=join(*q()))) if q else f
PROPS = {k: packed(lights(k, f)) for k, f in PROPS.items()}
