"""Bamboo hills: tall bamboo in the morning mist, mossy karst rocks, tea terraces, red lacquer, paper lanterns and paper parasols; a tea house on a rock, a waterfall, a round moon gate, a water wheel."""
from propkit import *
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forest import unit, tone, line, lay, dome, beam, ngon, disc, blades
from town import sheet, tiles, bands, rect, bar, hoop, tent, lattice, flower, flowers, quad4, tag
R = np.random.default_rng; sin, cos, pi, A = np.sin, np.cos, np.pi, np.array
CANE = (.40, .58, .20); CANE2 = (.56, .69, .27); OLD = (.45, .53, .29); INK = (.27, .17, .22); DRY = (.86, .74, .42); DRY2 = (.76, .62, .33); FRESH = (.52, .67, .25); ROPE = (.62, .45, .27)
LAC = (.74, .13, .09); LAC2 = (.50, .085, .07); LANT = (.94, .15, .08); HOT = (1.0, .46, .14); PAPER = (1.0, .85, .54); GOLD = (.97, .74, .26); CREAM = (.96, .91, .79); STONE = (.785, .795, .745); STONE2 = (.60, .625, .605); MOSS = (.20, .36, .12); MOSS2 = (.44, .59, .20); SOIL = (.36, .285, .205); ROOF = (.18, .285, .29); ROOF2 = (.29, .42, .41); WOOD = (.56, .38, .24); TEA = ((.13, .29, .10), (.50, .69, .22)); INKB = (.13, .12, .12)
LEAF = [((.11, .26, .12), (.42, .64, .24)), ((.14, .31, .12), (.52, .72, .27)), ((.10, .23, .13), (.36, .57, .26))]; YOUNG = [((.24, .40, .12), (.66, .82, .32)), ((.30, .44, .12), (.76, .86, .38))]; DARKL = [((.08, .21, .13), (.31, .53, .27)), ((.10, .24, .15), (.40, .60, .32))]
# ---------- helpers
def cane(p, r, c, gap=.7, n=4, at=0., gloss=.22, caps=(0, 0), **k):
    """a bamboo stem. Its rings are the joints of the brick picture, laid on so that one row is one piece of the stem: they cost no triangles. gap = from ring to ring, at = where the first one is"""
    p = A(p, float); m = tube(p, r, c, n, 'brick', caps=False, gloss=gloss, sharp=130, **k); L = np.concatenate([[0], np.cumsum(np.linalg.norm(p[1:] - p[:-1], axis=1))]); m.uv = np.stack([np.tile(.0625 + .11 * np.abs(np.arange(n + 1) / n * 2 - 1), len(p)), np.repeat(L / gap + at, n + 1) * .22727], 1).astype(F); r = np.zeros(len(p)) + r
    e = [lay(lathe([(r[i], 0), (r[i] * .62, .004), (r[i] * .52, -r[i] * .8), (0, -r[i] * .8)], tone(DRY, 1.08) if c is not DRY else CREAM, max(5, n), sharp=30), p[i], unit(p[i] - p[j])) for i, j, on in ((0, 1, caps[0]), (-1, -2, caps[1])) if on]; return join(m, *e) if e else m
def bend(m, lo, hi, k): return m.swayby(lambda v: k * np.clip((v[:, 1] - lo) / (hi - lo), 0, 1) ** 1.3)
def meta(**k): return dict(two=1, leafy=1, **k)
def far(f): return lambda: dict(f(), far=f(True)['mesh'])
def fans(P, D, N, size, col, seed=0, puff=None, sway=.3, wide=.74, long=.66, ao=None, lean=.30, cut=(.80, 1.10)):
    """hanging bunches of long leaves: half of the leaf star, fixed at its middle (P); the leaves point along D and a little to both sides. Twice as much leaf for the same picture area, and never a star"""
    q = R(seed); n = len(P); P, D = A(P, float), unit(A(D, float)); N = unit(A(N, float)); B = unit(np.cross(D, N)); N = np.cross(B, D); s = (np.zeros(n) + size)[:, None]; k = q.integers(0, 4, n) * pi / 2; m = q.choice([-1, 1], n); vs, uv = [], []
    for x, t in ((-1, 0), (1, 0), (-1, 1), (1, 1)): vs.append(P + B * s * x * .5 * wide + D * s * long * t - N * s * .10 * t); a, b = x * m * .5, -(t * .53 - .05); uv.append(np.stack([.5 + a * cos(k) - b * sin(k), .54 + a * sin(k) + b * cos(k)], 1))
    v = np.stack(vs, 1).reshape(-1, 3); i = np.arange(n)[:, None] * 4; nn = N if puff is None else unit(unit(P - A(puff)) + N * lean); o = Mesh(v, np.concatenate([i + A((0, 1, 3)), i + A((0, 3, 2))]), (1, 1, 1), 'plain', np.clip(np.stack(uv, 1).reshape(-1, 2), .01, .99), np.repeat(nn, 4, 0), leaf=1); o.c = np.clip(np.repeat(A(col, float) * np.ones((n, 1)), 4, 0) * np.tile(A((cut[0], cut[0], cut[1], cut[1])), n)[:, None], 0, 1).astype(F); o.sway = np.repeat(np.zeros(n) + sway, 4).astype(F); o.cell[:] = 3
    if ao is not None: o.ao = np.repeat(np.zeros(n) + ao, 4).astype(F)
    return o
def leafcol(C, T, pal, q, seed=0, patch=.5): i = np.floor(np.clip((fbm(C * patch, 2, seed) - .5) * 2 + .5 + q.normal(size=len(C)) * .2, 0, .999) * len(pal)).astype(int); T = np.clip(T, 0, 1)[:, None]; return (A([x[0] for x in pal])[i] * (1 - T) + A([x[1] for x in pal])[i] * T) * q.uniform(.9, 1.1, (len(C), 1))
def culm(b, a, H, bow, m, lean=.02):
    """the line of a stem that grows up from b and hangs over towards a (degrees) at its top"""
    s = np.linspace(0, 1, 60); th = lean + bow * s ** 3.2; X = np.concatenate([[0], np.cumsum(sin(th[1:]))]) * H / 59; Y = np.concatenate([[0], np.cumsum(cos(th[1:]))]) * H / 59; d = A((sin(np.radians(a)), 0, cos(np.radians(a)))); P = A(b)[None] + d[None] * X[:, None] + A((0, 1., 0))[None] * Y[:, None]; k = np.linspace(0, 1, m) ** .80; return P, A([np.interp(k, s, P[:, j]) for j in range(3)]).T, k, d
def stand(seed, spots, h, r, bow, cols, leafc, per=20, size=1.1, s0=.38, gap=.75, n=3, m=6, wide=.8, lo=0, sway=.75, thin=5, grow=2.0, keep=2, low=-.25, lean=(.0, .05), lift=.0):
    """bamboo: spots = (x, z, direction in which it hangs over). lo = the light version: fewer sides, every `thin`th bunch of leaves, but larger"""
    q = R(seed); o, C, N, U, T = [], [], [], [], []; hi = h[1]
    for i, (x, z, a) in enumerate(spots):
        H, rr, bw, ln_, c = q.uniform(*h), q.uniform(*r), q.uniform(*bow), q.uniform(*lean), tone(cols[i % len(cols)], q.uniform(.86, 1.12)); P, p, k, d = culm((x, low, z), a, H, bw, 4 if lo else m, ln_)
        if not lo or i % keep == 0 or len(spots) < 5: w = cane(p, rr * (1.25 if lo else 1) * (1 - .88 * k ** 1.7), c, gap * q.uniform(.9, 1.15), 3 if lo else n, q.random()); w.c = (w.c * (.62 + .46 * smooth(0, H * .35, w.v[:, 1]))[:, None]).astype(F); o.append(w)
        t = s0 + (1.0 - s0) * ((np.arange(per) + q.uniform(0, 1, per)) / per) ** .80; j = np.clip((t * 59).astype(int), 0, 59); e = unit(q.normal(size=(per, 3)) * A((1, .2, 1)) + d * .5 * t[:, None]); f = 1 - np.abs(t - .62) * 1.3; C.append(P[j] + e * (wide * q.uniform(.1, 1.0, per) * np.clip(f, .25, 1))[:, None] + A((0, .12, 0))); N.append(e + A((0, .45, 0)) + q.normal(size=(per, 3)) * .3); U.append(e * A((.75, 0, .75)) + A((0, -.75, 0)) + d * .25 + q.normal(size=(per, 3)) * .24); T.append(t * .80 + q.uniform(-.15, .30, per))
    C, N, U, T = [np.concatenate(x) for x in (C, N, U, T)]; sz = size * q.uniform(.75, 1.25, len(C)); col = leafcol(C, T, leafc, q, seed); s = slice(None, None, thin) if lo else slice(None)
    mid = A([[x, z] for x, z, _ in spots]).mean(0); g = fans(C[s], U[s], N[s], sz[s] * (grow if lo else 1), col[s], seed, (mid[0], hi * .50, mid[1]), ao=np.clip(.50 + .52 * T[s], 0, 1)); return [bend(join(*o), hi * .15, hi, sway), bend(g, hi * .15, hi, sway)]
def ring(n, r, seed=0, grow=.62): q = R(seed); return [(sin(i * 2.4 + .5) * r * ((i + .4) / n) ** grow, cos(i * 2.4 + .5) * r * ((i + .4) / n) ** grow, np.degrees(i * 2.4 + .5) + q.normal() * 22) for i in range(n)]
def clump(seed, k, spread, *a, **o): return lambda: dict(mesh=join(*stand(seed, ring(k, spread, seed), *a, **o)), far=join(*stand(seed, ring(k, spread, seed), *a, **dict(o, lo=1))), meta=meta(aofar=2.5, noao=1))
def curtain(seed, W, h, pal, stem, n=11, k=66, size=2.1):
    """a whole wall of bamboo as one light shape for the background; it looks to -Z"""
    def f():
        q = R(seed); o = []; X = np.linspace(-W / 2, W / 2, n) + q.uniform(-.5, .5, n)
        for i, x in enumerate(X):
            H = q.uniform(*h); a = q.choice([-1, 1]) * q.uniform(.5, 1.4); z = q.uniform(-.9, .9); r = q.uniform(.07, .12); P = A([(x, -.6, z), (x + a * .10, H * .55, z), (x + a * .55, H * .86, z - .1)]); c = tone(stem, q.uniform(.75, 1.1)); v = A([p + (s * r * w, 0, 0) for p, w in zip(P, (1, .85, .35)) for s in (-1, 1)]); o.append(Mesh(v, [(0, 3, 1), (0, 2, 3), (2, 5, 3), (2, 4, 5)], c, 'brick', A([(.12, y / .9 * .22727) for y in v[:, 1]]), nn=[(0, .3, -1)] * 6))
            C = np.stack([x + a * .5 * np.linspace(0, 1, k // n) ** 2 + q.normal(size=k // n) * .62, H * np.linspace(.34, 1.0, k // n), z + q.uniform(-.8, .4, k // n)], 1); T = np.linspace(0, .9, k // n) + q.uniform(-.1, .2, k // n); m = len(C); g = fans(C, np.stack([q.normal(size=m) * .55 + a * .2, -np.ones(m) * .8, q.normal(size=m) * .2 - .15], 1), np.stack([q.normal(size=m) * .35, np.full(m, .5), -np.ones(m)], 1), size * q.uniform(.8, 1.2, m), leafcol(C, T, pal, q, seed), seed + i, ao=np.clip(.5 + .5 * T, 0, 1)); g.nn = unit(g.nn + A((0, .4, -.4))).astype(F); o.append(g)
        return dict(mesh=bend(join(*o), h[1] * .15, h[1], .6), meta=meta(noao=1, noshade=1, nolod=1))
    return f
def canopy(lo=False):
    """bamboo that leans over the road from both sides: a green tunnel (the road runs along X here)"""
    q = R(12); sp = [(x + q.uniform(-.3, .3), s * (6.0 + q.uniform(-.3, .7)), (180 if s > 0 else 0) + q.normal() * 14) for s in (-1, 1) for x in (-3.6, -1.9, -.2, 1.6, 3.4)]; return dict(mesh=join(*stand(12, sp, (10.2, 12.4), (.085, .125), (1.15, 1.55), [CANE, OLD, CANE2], LEAF, 34, 1.35, s0=.40, gap=.9, n=4, m=8, wide=1.15, lean=(.12, .2), keep=1, thin=4, lo=1 if lo else 0)), meta=meta(aofar=3.0, noao=1))
def tower(r0, r1, y0, y1, n=3, d=.12, top=.5):
    """the outline of a limestone tower: every storey bulges and steps back (third number), so moss and ferns find a ledge"""
    o = []; Y = np.linspace(y0, y1, n + 1)
    for i in range(n): r = r0 + (r1 - r0) * (i / max(1, n - 1)) ** .8; h = Y[i + 1] - Y[i]; o += [(r, Y[i] + h * .10 * (i > 0), -d * (i > 0)), (r, Y[i] + h * .72, d * .5)]
    return o + [(r1 * top, y1, 0)]
def karst(seed, prof, n=11, c=STONE, flute=.20, rough=.17, tilt=.34, sx=1., sz=1., at=(0, 0, 0), bow=(0, 0), moss=.45, grass=.5, f=1.0, green=(MOSS, MOSS2), sharp=34, foot=.0):
    """a tower of limestone as rain has cut it: steep ribbed sides, a round top, green wherever something can grow. prof = (radius, height[, step]) from below"""
    q = R(seed); p = A([(*x, 0)[:3] for x in prof], float); m = len(p); H = p[:, 1].max(); a = np.arange(n) / n * 2 * pi + q.uniform(-.25, .25, n) * 2 * pi / n; w = q.uniform(-1, 1, 4); rb = np.stack([sin(a * k + w[i] * 6) * v for i, (k, v) in enumerate(((2, .5), (3, .6), (5, .5), (7, .3)))]).sum(0); P = []; sh = (H - p[0, 1]) / m * 2; ph = np.repeat(q.uniform(0, 6.28, m), 2)[:m]
    for i, (r, y, d) in enumerate(p): t = np.clip(y / H, 0, 1); j = fbm(np.stack([cos(a) * 1.3 * f, np.full(n, y / max(r, .1) * .45 * f), sin(a) * 1.3 * f], 1) + seed * 3.1, 3, seed) - .5; k = r * (1 + flute * rb * (1 - .4 * t) + rough * 2 * j + d * (1 + 1.3 * sin(a + ph[i]))); P.append(np.stack([cos(a) * k * sx + bow[0] * t * t, y + sh * tilt * (.65 * sin(a + ph[i]) + .45 * sin(2 * a + ph[i] * 2.7)) * (i > 0) * (1 - .5 * (i == m - 1)), sin(a) * k * sz + bow[1] * t * t], 1))
    P = np.stack(P); top = P[-1].mean(0) + (0, p[-1, 0] * .28, 0); v = np.concatenate([P[:, np.r_[0:n, 0]].reshape(-1, 3), [top]]); u = np.concatenate([[0], np.cumsum(np.linalg.norm(P[:, 1:] - P[:, :-1], axis=2).mean(0))]); u = np.append(u, u[-1] * n / (n - 1)); uv = np.concatenate([np.stack([np.tile(u, m), np.repeat(np.concatenate([[0], np.cumsum(np.hypot(p[1:, 0] - p[:-1, 0], p[1:, 1] - p[:-1, 1]))]), n + 1)], 1), [[0, 0]]]); g = n + 1; i = (np.arange(m - 1)[:, None] * g + np.arange(n)).reshape(-1); L = (m - 1) * g; fs = np.concatenate([np.stack([i, i + g + 1, i + 1], 1), np.stack([i, i + g, i + g + 1], 1), A([(L + j, len(v) - 1, L + j + 1) for j in range(n)])]); o = Mesh(v, fs, c, 'stone', uv, sharp=sharp).solid(); return stoned(o, seed, moss, grass, green, H, c, foot).move(*at)
def stoned(o, seed=0, moss=.55, grass=.5, green=(MOSS, MOSS2), H=1., c=STONE, foot=0.):
    """the colours of old limestone: pale faces, dark streaks of water, moss on what looks up"""
    o.solid(); v = o.v / H; k = fbm(v * A((3.2, 1.1, 3.2)) * 1.5 + 9, 3, seed); s = fbm(v * A((7., .7, 7.)) + 3, 3, seed + 2); C = A(c) * (.74 + .52 * k)[:, None]; C = C * (1 - .40 * smooth(.50, .68, s) * (1 - np.abs(o.nn[:, 1])))[:, None]; t = smooth(.72 - moss * .75, 1.05 - moss * .75, o.nn[:, 1] + (fbm(v * 3.7, 3, seed + 4) - .5) * 1.25 + foot * smooth(.25, .0, v[:, 1])); g = fbm(v * 7, 2, seed + 7); o.c = np.clip(mix(C.astype(F), mix(np.broadcast_to(V(*green[0]), v.shape), V(*green[1]), smooth(.30, .72, g * .7 + o.nn[:, 1] * .3)), t * (.55 + .45 * grass)), 0, 1).astype(F); return o
def peak(seed, prof, n=10, tops=5, size=3.0, bow=(0, 0), **k):
    """one of the steep green mountains, near enough to stand beside the valley"""
    def f():
        q = R(seed); g = ((.17, .32, .17), (.40, .56, .27)); m = karst(seed, prof, n, (.70, .74, .70), .22, .20, .30, bow=bow, moss=.60, grass=.9, green=g, foot=.9, **k); m.solid(); i = np.where((m.nn[:, 1] > .35) & (m.v[:, 1] > prof[-1][1] * .35))[0]; i = q.choice(i, tops); C = m.v[i] + m.nn[i] * .3 + A((0, size * .35, 0)); t = cards(C, m.nn[i] * A((1, .2, 1)) + (0, .3, -.6), size * q.uniform(.7, 1.2, tops), A([(.27, .43, .20)] * tops) * q.uniform(.8, 1.25, (tops, 1)), 'broad', seed, up=.85, aspect=1.25, sway=.05); t.nn = unit(t.nn + A((0, .9, 0))).astype(F); return dict(mesh=join(m, t), meta=meta(noao=1, noshade=1, nolod=1))
    return f
def pads(L, k, size, pal, seed=0, flat=.30, cell='spray', up=.0):
    """flat clouds of needles, as pines on high rocks have them: L = (x, y, z, radius)"""
    q = R(seed); o = []
    for x, y, z, r in L: n = max(3, int(k * r * r)); a = np.arange(n) * 2.4 + q.uniform(0, 6); d = np.sqrt((np.arange(n) + .5) / n); h = 1 - d ** 2; P = np.stack([x + cos(a) * d * r, y + h * r * flat + q.normal(size=n) * .03, z + sin(a) * d * r], 1); N = np.stack([cos(a) * d * .9, .9 + h * .4, sin(a) * d * .9], 1) + q.normal(size=(n, 3)) * .16; T = .25 + .75 * h + q.uniform(-.2, .15, n); c = cards(P, N, size * q.uniform(.8, 1.2, n), leafcol(P, T, pal, q, seed), cell, seed + len(o), puff=(x, y - r * 1.2, z), up=np.stack([cos(a), a * 0 + .15, sin(a)], 1), sway=.12); c.ao = np.repeat(np.clip(.6 + .4 * T, 0, 1), 4).astype(F); o.append(c)
    return join(*o)
PINE = [((.075, .20, .13), (.27, .47, .22)), ((.09, .23, .14), (.35, .53, .24))]; PINEB = (.42, .27, .20)
def pine(lo=False):
    """an old crooked pine on a rock"""
    k = 0 if lo else 1; T = line([(.1, 1.0, .1), (-.35, 1.9, .05), (.25, 2.9, -.1), (.05, 3.9, .05), (.75, 4.8, 0)], 6 if lo else 12); o = [karst(5, [(1.6, -.4), (1.45, .30, .08), (1.10, .80), (.62, 1.25)], 7 if lo else 12, foot=.3, sz=.85), tube(T, np.linspace(.27, .10, len(T)), PINEB, 4 if lo else 7, 'bark', caps=False)]; L = [(1.9, 5.15, 0, 1.45), (.2, 5.65, .1, 1.35), (-1.5, 3.75, -.15, 1.35), (1.75, 3.55, -.3, 1.15), (-.95, 4.75, .5, 1.05), (-2.5, 2.9, .2, .95)]
    for b, e in (((.05, 3.9, .05), L[0]), ((.2, 3.0, -.1), L[3]), ((-.1, 2.5, 0), L[2]), ((.05, 3.9, .05), L[4]), ((-.9, 3.05, -.1), L[5])): o.append(tube(line([b, (A(b) + A(e[:3])) / 2 + (0, -.12, 0), A(e[:3]) + (0, .05, 0)], 3 if lo else 5), np.linspace(.11, .035, 3 if lo else 5), PINEB, 3 if lo else 5, 'bark', caps=False))
    g = pads(L, 3.0 if lo else 13, 1.7 if lo else .82, PINE, 5); return dict(mesh=join(*o, bend(g, 2, 6, .3), *([fern(7, .7, 2, FERN, (-1.05, .55, -.85), .7), fern(6, .6, 3, FERN, (1.0, .7, -.75), .7)] if k else [])), meta=meta(aofar=2.5))
FERN = ((.13, .30, .11), (.42, .64, .22))
def bloom(seed, H, T, Br, L, count, size, pal, bark, cell='blossom'):
    """a small tree that flowers on bare dark branches"""
    def f(lo=False):
        q = R(seed); t = line(T, 5 if lo else 11); o = [tube(t, np.linspace(.23, .07, len(t)) * (1 + .12 * sin(np.arange(len(t)) * 2.1)), bark, 4 if lo else 7, 'bark', caps=False)]; tw = []
        for b, e in Br:
            b, e = A(b, float), A(e, float); w = line([b, (b + e) / 2 + A((q.normal() * .15, .22, q.normal() * .15)), e], 3 if lo else 5); o.append(tube(w, np.linspace(.095, .022, len(w)), bark, 3 if lo else 5, 'bark', caps=False)); tw += [*w[1:]]
            if not lo: s = w[2] + unit(q.normal(size=3) + (0, 1.0, 0)) * q.uniform(.6, 1.0); o.append(tube([w[2], s], [.035, .012], bark, 3, 'bark', caps=False)); tw += [s, (w[2] + s) / 2]
        n = count // 4 if lo else count; tw = A(tw + [x for x in t[-3:]]); C = tw[q.integers(0, len(tw), n)] + q.normal(size=(n, 3)) * A((.30, .24, .30)); N = unit(C - A((T[-1][0], H * .5, T[-1][2]))) + q.normal(size=(n, 3)) * .4; m = cards(C, N, size * (1.75 if lo else 1) * q.uniform(.75, 1.25, n), leafcol(C, .2 + .7 * (C[:, 1] / H) + q.uniform(-.2, .2, n), pal, q, seed), cell, seed, puff=(T[-1][0], H * .5, T[-1][2]), up=.2, sway=.3); return dict(mesh=join(*o, m, *([] if lo else [litter(14, .5, 1.7, seed, .24, pal)])), meta=meta(aofar=2.5))
    return far(f)
def litter(n, r0, r1, seed, size, pal, y=.03, at=(0, 0)): q = R(seed); a = q.uniform(0, 2 * pi, n); d = np.sqrt(q.uniform(r0 ** 2, r1 ** 2, n)); P = np.stack([at[0] + cos(a) * d, y + q.uniform(0, .03, n), at[1] + sin(a) * d], 1); return cards(P, np.stack([q.normal(size=n) * .1, np.ones(n), q.normal(size=n) * .1], 1), size, leafcol(P, np.full(n, .8), pal, q, seed), 'blossom', seed, puff=(0, -6, 0), sway=0)
def fern(n=9, L=.8, seed=0, col=FERN, at=(0, 0, 0), up=.75, w=.42):
    q = R(seed); a = np.arange(n) / n * 2 * pi + q.uniform(-.3, .3, n); e = up * q.uniform(.75, 1.25, n); l = L * q.uniform(.75, 1.15, n); d = np.stack([cos(a), a * 0, sin(a)], 1); U = unit(d * cos(e)[:, None] + A((0, 1, 0)) * sin(e)[:, None]); N = unit(-d * sin(e)[:, None] + A((0, 1, 0)) * cos(e)[:, None]); c = mix(np.broadcast_to(V(*col[0]), (n, 3)), V(*col[1]), q.uniform(.3, 1, n)); m = cards(A(at) + d * .03 + U * l[:, None] / 2, N, l, c, 'frond', seed, up=U, aspect=w, bend=.28, sway=.10, leaf=.9); m.nn = unit(m.nn + A((0, .8, 0))).astype(F); m.c = (m.c * np.tile(A([.6, .6, .95, .95, 1.1, 1.1]), n)[:, None]).astype(F); return m
PLUM = [((.52, .06, .16), (.92, .30, .42)), ((.66, .16, .28), (.98, .58, .66)), ((.46, .03, .11), (.84, .15, .27))]
def lamp_(r=.2, h=.34, c=LANT, c2=HOT, n=8, m=4, q=1, glow=.92, tas=.2, cord=.10, cap=GOLD, up=.40):
    """a round paper lantern with ribs; hangs from the origin. q = 0: only the light body"""
    n, m = (n, m) if q else (5, 3); y1 = -cord; t = np.linspace(up, pi - up, m)[:, None]; a = np.linspace(0, 2 * pi, n + 1); rr = r * sin(t) ** .70; y = y1 - h / 2 - h / 2 * cos(t) / cos(up); hot = np.exp(-((t - 1.75) / .62) ** 2)[:, :, None]; C = (A(c) * (1 - hot * .72) + A(c2) * hot * .72) * np.where(np.arange(n + 1) % 2 == 1, 1.0, .82)[None, :, None]; o = [sheet(np.stack([cos(a) * rr, y + 0 * a, sin(a) * rr], 2), C, glow=glow)]; yb = y1 - h
    if not q: return o[0]
    k = max(5, n // 2); o += [lathe([(r * .46, y1 - .01), (r * .46, y1 + .025), (0, y1 + .04)], cap, k, sharp=40, glow=.2), lathe([(0, yb - .035), (r * .44, yb - .03), (r * .44, yb + .01)], cap, k, sharp=40, glow=.2), tube([[0, y1 + .03, 0], [0, 0, 0]], .012, (.45, .16, .10), 3, caps=False)]
    return join(*o, *([lathe([(0, yb - .05 - tas), (r * .20, yb - .03 - tas), (r * .08, yb - .06)], (.95, .55, .14), 5, 'straw', sway=.15)] if tas else []))
def warm(x, y, z, s=1.5, k=1.0): return (float(x), float(y), float(z), s, (1.0 * k, .42 * k, .11 * k))
def skybridge(lo=False):
    """a bamboo rope bridge from rock to rock, high over the road, with lanterns (the road runs along X here)"""
    k = 0 if lo else 1; o, hl = [], []; Z = 7.3; yy = lambda z: 5.75 + .75 * (z / 6) ** 2
    for s in (-1, 1): o += [karst(30 + s, [(1.8, -.5), (1.7, .9, .05), (1.4, 1.7, -.06), (1.4, 3.2, .06), (1.15, 4.0, -.08), (1.25, 5.6, .06), (.6, 6.7)] if k else [(1.75, -.5), (1.3, 3.0), (1.2, 6.0), (.5, 6.75)], 13 if k else 7, foot=.4, at=(0, 0, s * Z), bow=(.1, -s * .1)), *stand(33 + s, [(x, s * (Z + z), a) for x, z, a in ((-.5, .2, 200), (.4, .5, 60), (.1, -.3, 90 + s * 90))][:3 if k else 2], (4.2, 5.6), (.05, .07), (.9, 1.5), [CANE, CANE2], LEAF, 16 if k else 5, 1.15 if k else 2.0, low=6.3, n=3, m=5, keep=1)]
    z = np.linspace(-6.1, 6.1, 9 if lo else 33); o += [cane([(-.62, yy(u), u), (.62, yy(u), u)], .085, tone((DRY, DRY2, CANE2)[i % 3], .8 + .3 * R(i).random()), .9, 5, i * .37) for i, u in enumerate(z)] if k else [tube(np.stack([z * 0, yy(z), z], 1), .60, DRY2, 4, 'straw', squash=.12, caps=False)]
    w = np.linspace(-6.4, 6.4, 5 if lo else 11)
    for x in (-.66, .66):
        o.append(tube(np.stack([w * 0 + x, yy(w) + 1.0 - .10 * cos(w * .5), w], 1), .05, ROPE, 3 if lo else 4, 'cloth', caps=False))
        if k: o += [tube(np.stack([w * 0 + x, yy(w) + .02, w], 1), .05, ROPE, 4, 'cloth', caps=False)] + [tube([(x, yy(u) + .9, u), (x, yy(u + d) + .04, u + d)], .022, ROPE, 3, 'cloth', caps=False) for u in np.linspace(-5.4, 5.4, 10) for d in (-.5, .5)]
    for i, u in enumerate((-3.6, -1.2, 1.2, 3.6)): x = -.72; o.append(lamp_(.27, .42, *((LANT, HOT) if i % 2 else ((1.0, .62, .20), (1.0, .85, .45))), 8, 4, k, cord=.22, tas=.24).move(x, yy(u) + .02, u)); hl.append(warm(x, yy(u) - .5, u, 2.0))
    return dict(mesh=join(*o), meta=meta(aofar=3.0, halo=hl))
def tufts(m, n, size, seed=0, thr=.45, pal=LEAF, cell='broad', up=.6, lift=.25, y0=.1, sway=.06, asp=1.):
    """bunches of leaves wherever a stone looks up"""
    m.solid(); q = R(seed); i = np.where((m.nn[:, 1] > thr) & (m.v[:, 1] > y0))[0]; i = q.choice(i, n); N = m.nn[i]; P = m.v[i] + N * size * lift * .5 + A((0, size * lift, 0)); c = cards(P, N * A((1, .4, 1)) + q.normal(size=(n, 3)) * .35 + (0, .15, -.25), size * q.uniform(.75, 1.25, n), leafcol(P, q.uniform(.35, 1, n), pal, q, seed), cell, seed, up=up, sway=sway, aspect=asp); c.nn = unit(c.nn + A((0, .9, 0))).astype(F); return c
def pebble(r, at, seed=0, c=STONE, n=1, moss=.5, rough=.10): m = blob(r, c, at, n, rough, 1.6, seed, mat='plain', sharp=60).solid(); m.uv = np.stack([m.v[:, 0] + m.v[:, 2] * .6, m.v[:, 1] + m.v[:, 2] * .4], 1).astype(F); m.mat[:] = MAT['stone']; m.v[:, 1] = np.maximum(m.v[:, 1], -.06); return stoned(m, seed, moss, .8, H=max(r[1] * 2, .3), c=c)
WHITE = (.97, .95, .90); CELA = (.50, .70, .62); INKJ = (.16, .20, .22); CLAY = (.62, .34, .21); TAN = (.93, .75, .47); STRAWC = (.88, .75, .47)
# ---------- on the road: hard things
def rock0():
    """three little limestone peaks, like the mountains behind"""
    a, b, c = karst(51, [(.36, -.05), (.33, .20, .06), (.26, .42, -.06), (.25, .62, .06), (.15, .80, -.05)], 10, at=(-.20, 0, .12), foot=.6), karst(54, [(.30, -.05), (.27, .20, .08), (.20, .38, -.05), (.12, .55)], 9, at=(.31, 0, .02), foot=.6), karst(53, [(.29, -.05), (.24, .16, .08), (.11, .32)], 8, at=(.02, 0, -.30), foot=.6); return dict(mesh=join(a, b, c, tufts(join(a, b), 5, .24, 3, .4, y0=.35, pal=DARKL), fern(6, .42, 2, FERN, (-.46, .0, -.32), .75), fern(5, .36, 5, FERN, (.50, .0, -.36), .75), flowers(A([(-.10, .28, -.52), (.10, .20, -.55), (.02, .36, -.40)]), A([(0, .8, -1)] * 3), .07, [LANT, (.96, .40, .26)], 2)), meta=meta())
def rock1():
    """a round mossy stone with a small pile of pebbles and white flowers"""
    m = pebble((.58, .40, .50), (0, .24, 0), 4, STONE, 2, .62, .12); q = R(7); m.solid(); j = q.choice(np.where((m.nn[:, 1] > .05) & (m.nn[:, 2] < -.2) & (m.v[:, 1] > .12))[0], 8); return dict(mesh=join(m, pebble((.25, .10, .21), (.10, .67, .02), 2, (.74, .73, .68), 1, .1), pebble((.18, .085, .16), (.07, .815, .0), 3, (.50, .52, .53), 1, .0), pebble((.11, .07, .10), (.10, .935, .01), 5, (.84, .78, .68), 0, .0), flowers(m.v[j] + m.nn[j] * .02, m.nn[j] + (0, .4, -.3), .085, [WHITE, (.98, .86, .88)], 4), fern(6, .40, 3, FERN, (.50, 0, -.36), .7)), meta=meta())
def shoot(h, r, seed=0, k=6, n=8):
    """a young bamboo shoot in its brown sheaths"""
    q = R(seed); rr = lambda t: r * (1 - min(t, 1) ** 1.7) ** .85; P, C = [], []
    for i in range(k): t = i / k; e = i == k - 1; P += [(rr(t) * 1.05, h * t), (rr(t + 1 / k) * .93 if not e else 0, h * (t + (1 if not e else 1.25) / k))]; g = tuple(mix(A((.52, .31, .23)), A((.62, .66, .28)), min(1, t * 1.1))); C += [tone(g, q.uniform(.92, 1.10)), tone((.33, .21, .15), .9 + t * .6)][:2 if not e else 1]
    o = [bands(P, C, n, 'straw', sharp=50)]; o[0].c = (o[0].c * (.74 + .42 * (np.tile(A((0, 1, 1, 0)), len(o[0].v) // 4 + 1)[:len(o[0].v)]))[:, None]).astype(F)
    for i in range(1, k):
        t = i / k
        for j in range(2): a = i * 1.9 + j * pi + .5; d = A((cos(a), 0, sin(a))); e = A((-sin(a), 0, cos(a))); R0 = rr(t); b = d * R0 * .90 + (0, h * t - h * .10, 0); l = h * (.20 + .05 * q.random()); w = R0 * .62; g = tuple(mix(A((.50, .40, .22)), A((.70, .80, .32)), t)); o.append(Mesh([b - e * w, b + e * w, b + d * l * .16 + (0, l * .55, 0) - e * w * .55, b + d * l * .16 + (0, l * .55, 0) + e * w * .55, b + d * l * .62 + (0, l * 1.02, 0)], [(0, 1, 3), (0, 3, 2), (2, 3, 4)], A([tone(g, .75), tone(g, .75), g, g, tone(g, 1.25)]), nn=[unit(d + (0, .4, 0))] * 5, leaf=.5))
    return join(*o)
def mound(r, h, seed=0, c=SOIL, n=10, moss=.5): m = lathe([(r * 1.06, -.05), (r * .82, h * .55), (r * .4, h * .95), (0, h)], c, n, 'straw', sharp=80).rough(r * .06, 3 / r, seed); return stoned(m, seed, moss, .9, H=max(h, .3), c=c)
def rock2(): q = R(3); return dict(mesh=join(mound(.60, .14, 3).scale(1, 1, .9), shoot(.96, .27, 1, 7, 10).turn(3, 20, 4).move(-.10, -.04, .06), shoot(.60, .20, 2, 6).turn(-4, 70, -8).move(.36, -.02, -.10), shoot(.40, .15, 3, 5).turn(-6, 10, 7).move(-.42, -.02, -.28), fern(5, .34, 3, FERN, (.10, .05, -.42), .7)), meta=meta())
def rock3():
    """a stone basin with a bamboo spout"""
    w = lathe([(.44, -.05), (.55, .06), (.58, .30), (.54, .45), (.43, .475), (.385, .40), (.36, .34)], STONE, 12, 'stone', sharp=45).rough(.035, 2.6, 3); o = [stoned(w, 5, .45, .8, H=.5, foot=.5), lathe([(.42, .405), (0, .405)], (.13, .31, .30), 12, gloss=1.0).paint(lambda v, n: mix(np.broadcast_to(V(.10, .27, .27), v.shape), V(.30, .55, .50), smooth(.15, .4, np.hypot(v[:, 0], v[:, 2]))))]
    o += [cane([(-.46, -.05, .36), (-.47, .90, .34)], .062, CANE, .34, 6, .3, caps=(0, 1)), cane([(-.68, .84, .46), (-.02, .655, .06)], .058, CANE2, .36, 7, .2, caps=(1, 0)), lay(disc(ngon(7, .046), 0, INKB).turn(90, 0, 0), (-.018, .655, .058), (.83, -.23, -.50)), tube([(-.03, .64, .05), (.02, .53, .02), (.03, .40, .01)], [.028, .022, .030], (.80, .93, .92), 4, caps=False, gloss=.9), blob((.09, .012, .09), (.88, .96, .95), (.03, .412, .01), 0, gloss=.8), cane([(-.16, .50, -.50), (.46, .53, -.05)], .020, DRY, .22, 4), lathe([(.070, 0), (.078, .10), (.066, .10), (.055, .02), (0, .02)], DRY2, 7, sharp=40).turn(10, 0, -60).move(-.12, .52, -.47), fern(6, .42, 3, FERN, (.54, 0, -.30), .75), fern(5, .32, 4, FERN, (-.50, 0, -.30), .75)]; return dict(mesh=join(*o), meta=meta())
def rock4():
    """an old stone tortoise, moss on its back"""
    c = tone(STONE, .96); ce = A((0, .20, .06)); r = A((.53, .46, .49)); o = [stoned(lathe([(.46, .11), (.60, .17), (.60, .23), (.52, .27), (.50, .30)], c, 14, 'stone', sharp=30).scale(1, 1, .92).move(0, 0, .06), 3, .2, .8, H=.6, c=c)]
    pl = [((0, 1, 0), .27)] + [((cos(a) * .80, .62, sin(a) * .80), .235) for a in np.arange(6) / 6 * 2 * pi + pi / 6] + [((cos(a), .16, sin(a)), .205) for a in np.arange(9) / 9 * 2 * pi]
    for i, (d, k) in enumerate(pl): d = unit(A(d)); m = lay(lathe([(k * 1.10, -.05), (k, .012), (k * .55, .045), (0, .05)], tone(STONE, (.92, 1.06, .84)[i % 3]), 6, 'stone', sharp=24), ce + d * r, unit(d / r), 30 if i == 0 else i * 60); o.append(stoned(m, 6 + i, .44, .9, H=.7, c=tone(STONE, (.92, 1.06, .84)[i % 3])))
    o += [blob(r * .95, STONE2, ce, 1, sharp=120)] + [stoned(blob(k, c, at, 1 if i < 1 else 0, sharp=120, mat='plain'), i, .12, .8, H=.6, c=c) for i, (k, at) in enumerate((((.135, .125, .15), (0, .47, -.60)), ((.10, .16, .13), (0, .34, -.48)), ((.14, .13, .17), (.42, .08, -.32)), ((.14, .13, .17), (-.42, .08, -.32))))]
    for x in (-1, 1): o += [dome(.034, (x * .095, .50, -.700), (x * .75, .25, -1), (.96, .95, .90), 7, .6), dome(.022, (x * .100, .503, -.722), (x * .7, .25, -1), (.09, .08, .08), 6, .6, gloss=1)] + [bar((0, .425), (x * .06, .440), .012, -.748 + .012 * 0, (.36, .36, .34))]
    return dict(mesh=join(*o, flowers(A([(.14, .705, -.12), (-.12, .71, .04), (.02, .70, -.26)]), A([(.2, 1, -.3), (-.2, 1, 0), (0, 1, -.5)]), .09, [(.93, .30, .40), WHITE], 3), fern(5, .34, 3, FERN, (.56, 0, -.16), .7)), meta=meta())
def crate(w, h, d, seed=0, c=TAN, open_=0):
    """a tea chest: boards, a frame of darker strips, a square of red paper"""
    q = R(seed); z = -d / 2; e = tone(c, .66); t = .075; o = [box(w, h, d, tone(c, q.uniform(.92, 1.08)), .015, 'wood', grain='x').vary(.16, 3, seed)]
    o += [box(t, h + .012, .03, e, 0, 'wood', (x * (w / 2 - t / 2), 0, z - .008)) for x in (-1, 1)] + [box(w - t * 2, t, .026, e, 0, 'wood', (0, y, z - .006)) for y in (.0, h - t)] + [box(.03, t, d + .03, e, 0, 'wood', (x * w / 2, y, 0)) for x in (-1, 1) for y in (0, h - t)]
    return join(*o, lay(tag(min(w, h) * .33), (0, h * .5, z - .018), (0, 0, -1), 0))
def tealeaves(n, r, y, at=(0, 0), seed=0, size=.30, h=.12): q = R(seed); a = np.arange(n) * 2.4; d = np.sqrt((np.arange(n) + .5) / n); P = np.stack([at[0] + cos(a) * d * r[0], y + h * (1 - d ** 2), at[1] + sin(a) * d * r[1]], 1); c = cards(P, np.stack([cos(a) * d * .8, a * 0 + 1, sin(a) * d * .8], 1) + q.normal(size=(n, 3)) * .35, size * q.uniform(.8, 1.2, n), leafcol(P, q.uniform(.2, 1, n), [((.20, .38, .12), (.56, .74, .26)), ((.26, .44, .12), (.66, .80, .32))], q, seed), 'broad', seed, puff=(at[0], y - 1, at[1]), sway=0, leaf=.6); return c
def block0():
    q = R(5); o = [crate(1.0, .74, 1.52, 1).move(-.49, 0, 0), crate(.95, .68, 1.46, 2, (.72, .52, .30)).turn(0, -4, 0).move(.50, 0, .02), crate(.92, .60, 1.14, 3, (.84, .67, .40)).turn(0, 9, 0).move(-.42, .74, .04)]
    can = lambda r, h, c: join(lathe([(r, 0), (r, h * .74)], c, 10, gloss=.45), lathe([(r * 1.05, h * .74), (r * 1.05, h * .96), (r * .9, h), (0, h)], tone(c, .82), 10, sharp=30, gloss=.45), lathe([(r * 1.012, h * .10), (r * 1.012, h * .16)], GOLD, 10), lathe([(r * 1.012, h * .62), (r * 1.012, h * .68)], GOLD, 10), lathe([(r * .30, h), (r * .34, h * 1.06), (0, h * 1.10)], GOLD, 6, gloss=.5)); o += [can(.27, .66, LAC).move(.40, .68, -.30), can(.21, .46, (.10, .30, .24)).move(.80, .68, -.10), can(.23, .52, (.16, .15, .17)).move(.50, .68, .34)]
    o += [tube([(-.88, .74 + y, -.56 + z) for y, z in ((.0, .0), (.62, .0), (.62, .55))], .022, ROPE, 4, 'cloth')]; return dict(mesh=join(*o, tealeaves(9, (.34, .30), 1.36, (-.42, .02), 2, .34)), meta=meta())
def lion_(c=(.735, .745, .70)):
    """a chubby stone lion lies on its plinth and holds a ball of light"""
    M = S.Model('r'); E = lambda c_, r, k=.10: M.add(S.ell(c_, r), 'b', k); E((.24, .74, .16), (.56, .36, .40)); E((.58, .72, .10), (.36, .36, .40)); E((-.30, .80, .02), (.36, .40, .38)); E((-.34, 1.10, -.16), (.37, .33, .34), .06); E((-.34, 1.00, -.42), (.20, .15, .16), .05); E((-.34, .90, -.38), (.17, .09, .15), .04); [E((x, .50, -.44), (.13, .12, .30), .06) for x in (-.62, -.02)]; [E((x, .47, -.68), (.15, .105, .13), .04) for x in (-.62, -.02)]; E((.66, .47, -.28), (.18, .115, .30), .06); [E((x, 1.38, -.14), (.10, .11, .07), .03) for x in (-.60, -.08)]
    def col(v, n): k = fbm(v * 4, 3, 3); q = mix(np.broadcast_to(V(*tone(c, .78)), v.shape), V(*tone(c, 1.12)), smooth(.3, .7, k * .6 + n[:, 1] * .25 + .1)); return mix(q, V(*MOSS), smooth(.62, 1.0, n[:, 1] + (k - .5) * 1.1) * .62)
    o = [sdf(M, 720, .036, color=col, mat='plain')]; o[0].mat[:] = MAT['stone']; q = R(2)
    for i in range(15): a = i / 15 * 2 * pi; d = A((cos(a) * .37, sin(a) * .34, 0)); o.append(blob((.105, .105, .09), tone(c, .90 + .16 * (i % 2)), d + (-.34, 1.09, -.20 + .05 * (i % 2)), 0, sharp=120))
    o += [blob((.10, .10, .08), tone(c, .95 + .1 * (i % 2)), (x, y, .02), 0, sharp=120) for i, (x, y) in enumerate(((-.64, 1.18), (-.04, 1.18), (-.34, 1.44), (-.16, 1.36), (-.52, 1.36)))]
    for x in (-1, 1): o += [dome(.062, (-.34 + x * .15, 1.155, -.475), (x * .35, .10, -1), (.94, .92, .84), 8, .5), dome(.034, (-.34 + x * .155, 1.155, -.505), (x * .35, .10, -1), (.10, .09, .09), 6, .6, gloss=1)]
    o += [blob((.062, .045, .05), tone(c, .62), (-.34, 1.045, -.575), 1, sharp=120)] + [y for x in (-1, 1) for y in (bar((-.34, .972), (-.34 + x * .065, .966), .018, -.588, tone(c, .45)), bar((-.34 + x * .06, .966), (-.34 + x * .115, .998), .018, -.575, tone(c, .45)))] + [tube(line([(.92, .60, .20), (1.02, .86, .16), (.90, 1.12, .12), (1.0, 1.30, .10)], 7), [.09, .12, .13, .14, .13, .09, .02], tone(c, .96), 6, 'stone')]; return o
def lightball(r, at, c=(1.0, .72, .30), fr=LAC): return join(blob((r, r, r), c, at, 1, sharp=120, glow=.95), *[lathe([(r * 1.03, -r * .10), (r * 1.06, 0), (r * 1.03, r * .10)], fr, 10).turn(90, a, 0).move(*at) for a in (0, 60, 120)])
def block1():
    o = [stoned(box(1.94, .26, 1.60, STONE2, .05, 'stone', (0, -.03, 0)), 3, .3, .8, H=.6, c=STONE2), stoned(box(1.80, .18, 1.46, STONE, .035, 'stone', (0, .22, 0)), 5, .2, .8, H=.6)]; P = [(-.34, .58, -.66)]; return dict(mesh=join(*o, *lion_(), lightball(.20, P[0]), tufts(o[0], 5, .24, 3, .6, y0=.15), fern(5, .36, 3, FERN, (.92, 0, -.72), .75)), meta=meta(halo=[warm(*P[0], 1.7)]))
def jarx(r, h, c, c2=CLAY, n=10, lid=LAC, gloss=.55): p = [(.60, 0), (.80, .16), (.98, .42), (1.0, .56), (.84, .76), (.58, .88), (.62, .96)]; o = [bands([(a * r, b * h) for a, b in p], [c2, tone(c, .84), c, tone(c, 1.12), tone(c, 1.04), tone(c, .9)], n, 'plaster', gloss=gloss)]; return join(*o, lathe([(r * .74, h * .90), (r * .70, h * .97), (r * .36, h * 1.05), (0, h * 1.07)], lid, n, 'cloth', sharp=60), lathe([(r * .64, h * .885), (r * .69, h * .91), (r * .64, h * .935)], GOLD, 6, 'cloth', sharp=80))
def lash(at, r, ax='y', c=ROPE, w=.05, n=6): m = lathe([(r, -w), (r * 1.14, 0), (r, w)], c, n, 'cloth', sharp=70); m = m.turn(0, 0, 90) if ax == 'x' else m.turn(90, 0, 0) if ax == 'z' else m; return m.move(*at)
def block2():
    """big glazed jars in a bamboo rack"""
    o = []; X = (-.94, .94); C = [(.18, .42, .40), (.58, .28, .14), (.50, .70, .62), (.17, .22, .38), (.80, .56, .24), (.24, .46, .34)]
    o += [cane([(x, -.05, z), (x, 1.50, z)], .062, CANE if z < 0 else OLD, .42, 6, x, caps=(0, 1)) for x in X for z in (-.66, .66)] + [cane([(-1.02, y, z), (1.02, y, z)], .048, DRY, .5, 5, y, caps=(1, 1)) for y in (.10, .80) for z in (-.66, .60)] + [box(1.84, .05, 1.26, tone(DRY2, 1.05), .0, 'wood', (0, y + .035, -.02)) for y in (.10, .80)]
    o += [lash((x, y, -.66), .068, 'y') for x in X for y in (.10, .80)] + [jarx(.30, .60, C[i], lid=(LAC, TAN, LAC)[i]).move(-.60 + .60 * i, .18, -.33) for i in range(3)] + [jarx(.27, .52, C[3 + i], lid=(TAN, LAC, TAN)[i], n=10).move(-.58 + .58 * i, .88, -.30) for i in range(3)] + [stoned(box(1.70, .50, .60, (.60, .46, .30), .02, 'straw', (0, .18, .30)), 3, .0, .5, H=1, c=(.66, .51, .32))]; return dict(mesh=join(*o, tube(line([(-.94, 1.40, -.72), (-.30, 1.22, -.74), (.35, 1.22, -.74), (.94, 1.40, -.72)], 7), .022, LAC, 4, 'cloth', caps=False), *[Mesh([(x - .07, y, -.745), (x + .07, y, -.745), (x, y - .20, -.75)], [(0, 1, 2)], c, nn=[(0, 0, -1)] * 3, sway=.1) for x, y, c in ((-.6, 1.31, LANT), (-.3, 1.235, GOLD), (0, 1.21, LANT), (.3, 1.23, GOLD), (.6, 1.30, LANT))]), meta=meta())
def block3():
    """a small mountain: limestone, a crooked little pine, ferns"""
    a = karst(61, [(.82, -.05), (.80, .30, .05), (.66, .52, -.08), (.62, .84, .05), (.46, 1.02, -.06), (.24, 1.24)], 13, at=(-.12, 0, .10), sz=.88, foot=.4); b = karst(66, [(.50, -.05), (.46, .34, .06), (.34, .56, -.08), (.16, .80)], 10, at=(.55, 0, -.34), sz=.9, foot=.5); c = karst(63, [(.40, -.05), (.34, .24, .08), (.16, .50)], 9, at=(-.62, 0, -.46), foot=.5)
    T = line([(-.12, 1.10, .02), (-.34, 1.32, -.02), (.02, 1.46, -.10), (-.10, 1.62, -.06)], 7); pn = join(tube(T, np.linspace(.085, .035, 7), PINEB, 5, 'bark', caps=False), pads([(-.42, 1.50, -.06, .32), (.24, 1.60, -.12, .34), (-.10, 1.76, -.02, .30)], 120, .24, PINE, 4)); return dict(mesh=join(a, b, c, pn, tufts(join(a, b, c), 9, .34, 4, .4, y0=.3, pal=DARKL), fern(7, .55, 3, FERN, (.06, 0, -.78), .7), fern(6, .46, 5, FERN, (.92, 0, -.58), .7), flowers(A([(-.55, .42, -.78), (-.40, .52, -.72), (.52, .62, -.70), (.66, .50, -.72)]), A([(0, .8, -1)] * 4), .085, [LANT, (.96, .40, .26)], 2)), meta=meta())
# walls: 3.8 wide, .56 deep, 1.15 high
def wall0():
    """a lattice of green bamboo, red flowers climb through it"""
    q = R(4); o = [cane([(x, -.05, 0), (x, 1.20, 0)], .068, CANE, .40, 6, x, caps=(0, 1)) for x in (-1.80, 0, 1.80)] + [cane([(-1.90, y, z), (1.90, y, z)], .048, CANE2, .62, 5, y, caps=(1, 1)) for y, z in ((.20, -.05), (1.02, -.05))]
    for d in (-1, 1): o += [cane([(x - d * .30, .20, -.03 * d - .05), (x + d * .30, 1.02, -.03 * d - .05)], .026, tone(CANE if d > 0 else CANE2, q.uniform(.85, 1.1)), .36, 3, q.random()) for x in np.linspace(-1.5, 1.5, 11)]
    o += [lash((x, y, -.02), .078, 'y') for x in (-1.80, 0, 1.80) for y in (.20, 1.02)]; P = np.stack([np.concatenate([q.uniform(-1.75, -.55, 13), q.uniform(.7, 1.75, 11)]), np.concatenate([q.uniform(.25, 1.2, 13), q.uniform(.5, 1.25, 11)]), q.uniform(-.17, -.08, 24)], 1); N = q.normal(size=(24, 3)) * .4 + (0, .25, -1); g = cards(P, N, .30 * q.uniform(.8, 1.2, 24), leafcol(P, q.uniform(.3, 1, 24), LEAF, q, 3), 'broad', 3, sway=.02); f = [i for i in range(24) if i % 2 == 0]; return dict(mesh=join(*o, g, flowers(P[f] + (0, .03, -.07), N[f] + (0, 0, -.5), .095, [LANT, (.96, .36, .22)], 2)), meta=meta())
def wall1():
    """a palisade of golden poles, tied with rope"""
    q = R(6); X = np.linspace(-1.77, 1.77, 15); o = []
    for i, x in enumerate(X): h = 1.02 + .13 * ((i * 7) % 3) / 2 + q.uniform(-.02, .02); o.append(cane([(x, -.05, 0), (x + q.normal() * .012, h, 0)], .122, tone((DRY, DRY2, STRAWC)[i % 3], q.uniform(.88, 1.1)), .44, 7, q.random(), caps=(0, 1)))
    for y in (.30, .78): xs = np.linspace(-1.90, 1.90, 16); o += [tube(np.stack([xs, y + q.normal(size=16) * .012, np.full(16, s * .135)], 1), .035, ROPE, 4, 'cloth', caps=True) for s in (-1, 1)] + [lash((x, y, -.02), .15, 'y', LAC, .045, 7) for x in (X[2], X[7], X[12])]
    return dict(mesh=join(*o, fern(5, .40, 2, FERN, (-1.4, 0, -.20), .8), fern(5, .36, 3, FERN, (1.25, 0, -.20), .8)), meta=meta())
def wall2():
    """a low wall of field stones, soft with moss"""
    q = R(8); o = []; y = -.03
    for j, (h, k) in enumerate(((.42, 5), (.36, 6), (.30, 5))):
        w = q.uniform(.7, 1.3, k); w = w / w.sum() * 3.74; x = -1.87
        for i in range(k): b = box(w[i] * .985, h * 1.02, .52 - j * .05, (1, 1, 1), min(.10, h * .28), 'stone', (x + w[i] / 2, y, q.normal() * .015), sharp=80).rough(.022, 3, i + j * 7); o.append(stoned(b, i + 9 * j, .34 + .16 * j, .9, H=1.1, c=tone((STONE, STONE2, (.70, .66, .57))[int(q.integers(3))], q.uniform(.88, 1.10)))); x += w[i]
        y += h
    m = join(*o); return dict(mesh=join(m, tufts(m, 9, .26, 5, .7, y0=.95, pal=[((.24, .38, .12), (.56, .70, .26))]), fern(5, .42, 2, FERN, (-1.2, .0, -.28), .75), fern(6, .40, 5, FERN, (.95, 0, -.28), .75), flowers(A([(-.4, 1.08, -.16), (-.25, 1.09, -.12), (1.45, 1.08, -.14), (-1.55, 1.08, -.10)]), A([(0, 1, -.6)] * 4), .08, [WHITE, (.98, .84, .5)], 3)), meta=meta())
def weave(w, h, x=0, y=0, z=0, nx=9, ny=6, c=DRY, seed=0):
    """a panel of woven bamboo strips: bright and dark strips change like on a chess board"""
    q = R(seed); X, Y = np.linspace(x + w / 2, x - w / 2, nx + 1), np.linspace(y, y + h, ny + 1); P = np.stack([np.broadcast_to(X, (ny + 1, nx + 1)), np.broadcast_to(Y[:, None], (ny + 1, nx + 1)), np.full((ny + 1, nx + 1), z)], 2)[:, ::-1]; C = A([[tone(c, (1.08 if (i + j) % 2 else .74) * q.uniform(.94, 1.05)) for i in range(nx)] for j in range(ny)]); m = tiles(P, C, 'straw', nn=(0, 0, -1)); return m
def wall3():
    """woven panels in a frame of red lacquer"""
    o = [join(box(.15, 1.14, .16, LAC, .02, 'wood', (x, -.04, 0), gloss=.35), box(.20, .06, .21, GOLD, .015, at=(x, 1.10, 0), gloss=.4), dome(.07, (x, 1.16, 0), (0, 1, 0), GOLD, 6, .9, gloss=.4), box(.20, .10, .22, STONE2, .02, 'stone', (x, -.05, 0))) for x in (-1.80, 0, 1.80)]; o += [box(1.66, .085, .10, LAC, .012, 'wood', (x, y, 0), gloss=.35) for x in (-.90, .90) for y in (.12, .98)]
    for i, x in enumerate((-.90, .90)): o += [weave(1.62, .80, x, .19, -.02, 10, 6, (DRY, STRAWC)[i], i), rect(x - .81, x + .81, .19, .99, .02, tone(DRY2, .8), 'straw')]; P = ngon(12, .235, x, .59); o += [hoop(P, .045, .05, LAC, 'wood', -.035), disc(ngon(12, .20, x, .59), -.04, CREAM), lay(flower(.165, LANT, GOLD, 5, .06), (x, .59, -.045), (0, 0, -1), 18)]
    return dict(mesh=join(*o), meta=dict(two=1))
def rail():
    """a long bamboo pole on crossed legs"""
    o = [cane([(-1.84, .76, 0), (1.84, .76, 0)], .102, STRAWC, .62, 8, .2, .35, (1, 1)), cane([(-1.80, .38, -.12), (1.80, .38, -.12)], .052, CANE2, .5, 5, .5, caps=(1, 1))]
    for x in (-1.50, 0, 1.50): o += [cane([(x + d * .02, -.05, -d * .24), (x - d * .02, .88, d * .15)], .050, CANE, .34, 5, x, caps=(0, 1)) for d in (-1, 1)] + [lash((x, .70, 0), .115, 'x', LAC if x else ROPE, .06, 7)]
    rb = lambda x, s: Mesh([(x, .68, -.13), (x + s * .05, .69, -.13), (x + s * .15, .44, -.16), (x + s * .06, .42, -.16)], [(0, 1, 2), (0, 2, 3)], LANT, nn=[(0, 0, -1)] * 4, sway=.12); return dict(mesh=join(*o, *[rb(x, s) for x in (-1.5, 1.5) for s in (-1, 1)], fern(5, .36, 3, FERN, (-1.5, 0, -.28), .8), fern(5, .34, 6, FERN, (1.45, 0, -.26), .8)), meta=meta())
def log0():
    """a bundle of fresh poles with a red ribbon"""
    q = R(2); o = []; r = .098
    for i, (y, z) in enumerate([(.095, (k - 1) * .20) for k in range(3)] + [(.265, (k - .5) * .20) for k in range(2)] + [(.43, 0.)]): e = q.uniform(-.06, .06); o.append(cane([(-1.60 + e, y, z), (1.60 + e, y + q.normal() * .008, z)], r * q.uniform(.94, 1.04), tone((CANE, CANE2, (.34, .53, .22), CANE2, CANE, FRESH)[i], q.uniform(.92, 1.1)), .52, 7, q.random(), .35, (1, 1)))
    for x, c in ((-1.05, ROPE), (0, LANT), (1.05, ROPE)): P = A([(-.33, .10), (-.30, -.02), (.30, -.02), (.33, .10), (.13, .50), (0, .56), (-.13, .50), (-.33, .10)]); o.append(tube(np.stack([P[:, 0] * 0 + x, P[:, 1], P[:, 0]], 1), .045 if c == LANT else .030, c, 4, 'cloth', caps=False))
    for s in (-1, 1): o += [sheet([[(s * a, .50 + b + h * .06, -.13 + z) for h in (-1, 1)] for a, b, z in ((.02, .0, 0), (.14, .07, -.03), (.25, .05, -.03), (.24, -.05, -.03), (.03, -.01, 0))], LANT, 'cloth'), Mesh([(0, .48, -.16), (s * .07, .49, -.16), (s * .20, .22, -.27), (s * .10, .19, -.27)], [(0, 1, 2), (0, 2, 3)], tone(LANT, .9), nn=[(0, .3, -1)] * 4)]
    return dict(mesh=join(*o), meta=dict(two=1))
def log1():
    """a long low step of stone, moss in its joints"""
    q = R(9); o = []; x = -1.62
    for i, w in enumerate((1.12, .94, 1.18)): b = box(w * .985, .46, .62, (1, 1, 1), .085, 'stone', (x + w / 2, -.05, q.normal() * .01), sharp=80).rough(.018, 3, i); o.append(stoned(b, 12 + i, .30, .9, H=.55, c=tone((STONE, (.72, .69, .60), STONE)[i], (1.02, .98, .92)[i]), foot=.7)); x += w
    m = join(*o); return dict(mesh=join(m, tufts(m, 6, .20, 2, .8, y0=.3, pal=[((.24, .38, .12), (.56, .70, .26))], lift=.12), fern(6, .36, 2, FERN, (-1.35, 0, -.34), .7), fern(5, .32, 3, FERN, (1.30, 0, -.34), .7), flowers(A([(-.56, .06, -.36), (-.42, .10, -.36), (.36, .05, -.36), (.48, .12, -.35), (.50, .42, -.16)]), A([(0, .5, -1)] * 5), .07, [WHITE, (.98, .84, .45)], 3)), meta=meta())
# ---------- on the road: soft and light things, things that move
TEAP = [((.12, .28, .09), (.38, .60, .18)), ((.14, .32, .10), (.46, .68, .20))]; TIPS = [((.42, .62, .18), (.74, .87, .34)), ((.36, .56, .16), (.66, .80, .28))]
def hedge(L, n, size, seed=0, tips=40, fl=6, cell='broad', up=.35):
    """clipped tea: a cushion of dark leaves with fresh tips on top"""
    q = R(seed); g = crown(L, n, size, (0, 0, 0), (1, 1, 1), seed, cell, up=up); C = g.v.reshape(-1, 4, 3).mean(1); t = g.c.reshape(-1, 4, 3)[:, 0, 0]; g.c = np.repeat(np.clip(leafcol(C, t, TEAP, q, seed), 0, 1), 4, 0).astype(F); g.sway = np.repeat(np.clip(C[:, 1] * .08, 0, .1), 4).astype(F); o = [g]; hi = C[:, 1].max()
    if tips: i = q.choice(np.where(C[:, 1] > hi * .42)[0], tips); mid = C.mean(0); P = C[i] + unit(C[i] - mid) * size * .22 + q.normal(size=(tips, 3)) * size * .28; o.append(cards(P, unit(P - mid) + q.normal(size=(tips, 3)) * .4 + (0, .5, 0), size * .62 * q.uniform(.8, 1.2, tips), leafcol(P, q.uniform(.3, 1, tips), TIPS, q, 1), cell, seed + 1, puff=tuple(mid), up=.5, sway=.1))
    if fl: j = q.choice(np.where((C[:, 2] < 0) & (C[:, 1] > hi * .3))[0], fl, replace=False); mid = C.mean(0); N = unit(C[j] - mid); o.append(flowers(C[j] + N * size * .30, N + (0, .3, -.3), .085, [WHITE, (.98, .93, .78)], seed))
    return join(*o)
def bush0(): return dict(mesh=join(lathe([(.62, -.03), (.72, .25), (.60, .62), (0, .80)], (.19, .36, .12), 9, sharp=90), hedge([((0, .22, 0), (.78, .30, .72)), ((0, .46, 0), (.74, .48, .70)), ((-.30, .60, -.05), (.44, .40, .46)), ((.34, .58, .05), (.42, .42, .46))], 128, .48, 3, 34, 8)), meta=meta())
def bush1():
    """a soft heap of bamboo leaves, a straw hat forgotten on it"""
    q = R(6); n = 62; a = np.arange(n) * 2.4; d = np.sqrt((np.arange(n) + .5) / n); H = .86; P = np.stack([cos(a) * d * .80, H * (1 - d ** 2.1) + .05, sin(a) * d * .74], 1); N = np.stack([cos(a) * d * 1.5, .45 + (1 - d), sin(a) * d * 1.5], 1) + q.normal(size=(n, 3)) * .30; pal = [((.36, .46, .13), (.70, .76, .28)), ((.52, .47, .16), (.90, .82, .38)), ((.26, .42, .13), (.56, .70, .24))]; g = cards(P, N, .56 * q.uniform(.8, 1.2, n), leafcol(P, q.uniform(.2, 1, n), pal, q, 2, 1.5), 'slender', 6, puff=(0, -.3, 0), up=.1, sway=.03)
    m = 26; b = q.uniform(0, 6.28, m); Q = np.stack([cos(b) * .84, q.uniform(.03, .3, m), sin(b) * .78], 1); l = leaves(Q, np.stack([cos(b) * .5, b * 0 + 1, sin(b) * .5], 1), .34, A([((.80, .80, .32), (.62, .74, .26))[i % 2] for i in range(m)]), 3, aspect=5, sway=.03, droop=.3); hat = lathe([(.36, 0), (.345, .015), (.18, .13), (.03, .24), (0, .245)], STRAWC, 12, 'straw', sharp=50); hat.c = (hat.c * (.86 + .22 * (np.arange(len(hat.v)) % 2))[:, None]).astype(F); return dict(mesh=join(lathe([(.72, -.03), (.66, .24), (.44, .56), (0, .78)], (.42, .46, .16), 10, 'straw', sharp=90), g, l, hat.turn(-26, 0, 14).move(.14, .82, -.16), lathe([(.29, .062), (.285, .085)], LAC, 12).turn(-26, 0, 14).move(.14, .822, -.16)), meta=meta())
def basket(r, h, n=12, k=5, c=DRY, belly=.10, seed=0, rim=True):
    """woven from bamboo strips"""
    q = R(seed); t = np.linspace(0, 1, k + 1); rr = r * (.74 + .26 * t + belly * sin(t * pi)); a = np.linspace(0, 2 * pi, n + 1); P = np.stack([cos(a) * rr[:, None], np.repeat((t * h)[:, None], n + 1, 1), sin(a) * rr[:, None]], 2); o = [tiles(P, A([[tone(c, (1.10 if (i + j) % 2 else .72) * q.uniform(.95, 1.05)) for i in range(n)] for j in range(k)]), 'straw')]
    return join(*o, *([lathe([(r * 1.0, h - .03), (r * 1.09, h - .01), (r * 1.09, h + .03), (r * .94, h + .045), (r * .90, h - .02)], tone(c, .84), n, 'straw', sharp=50), lathe([(r * .80, -.02), (r * .80, .05), (r * .72, .05)], tone(c, .7), n, 'straw')] if rim else []))
def pot0(): return dict(mesh=join(basket(.40, .46), tealeaves(12, (.33, .33), .45, seed=3, size=.30, h=.16), *[tube([(s * .41, .34, -.10), (s * .50, .43, -.06), (s * .50, .43, .06), (s * .41, .34, .10)], .024, DRY2, 4, 'straw', caps=False) for s in (-1, 1)], *[lay(tag(.12), (0, .24, -.395), (0, .12, -1), 0)]), meta=meta())
def arcs(n, L, w, c0, c1, seed=0, at=(0, 0, 0), up=1.05, droop=1.6, m=4):
    """long arching leaves (orchids, grass)"""
    q = R(seed); v, f, C, S_ = [], [], [], []
    for i in range(n):
        a = i * 2.4 + q.uniform(-.3, .3); d = A((cos(a), 0, sin(a))); e = A((-sin(a), 0, cos(a))); l = L * q.uniform(.7, 1.1); th = up * q.uniform(.85, 1.2); p = A(at, float) + d * .02; j = len(v); c = mix(A(c0), A(c1), q.random())
        for k in range(m + 1): t = k / m; ww = w * (1 - t) ** .6 * (.6 + 1.6 * t * (1 - t) + .4 * (1 - t)); v += [p - e * ww, p + e * ww] if k < m else [p]; C += [c * (.60 + .5 * t)] * (2 if k < m else 1); S_ += [t * .12] * (2 if k < m else 1); p = p + (d * cos(th) + A((0, 1, 0)) * sin(th)) * l / m; th -= droop / m
        for k in range(m - 1): f += [(j + 2 * k, j + 2 * k + 1, j + 2 * k + 3), (j + 2 * k, j + 2 * k + 3, j + 2 * k + 2)]
        f.append((j + 2 * m - 2, j + 2 * m - 1, j + 2 * m))
    o = Mesh(v, f, np.clip(A(C), 0, 1), nn=[(0, 1, -.15)] * len(v), leaf=1); o.sway = A(S_).astype(F); return o
def orchid(h, seed=0, c=(.86, .42, .66), n=9, L=.62, at=(0, 0, 0), k=3):
    q = R(seed); o = [arcs(n, L, .026, (.16, .36, .14), (.40, .62, .24), seed, at)]
    for i in range(k): a = q.uniform(0, 6.28); b = A(at) + (0, 0, 0); e = b + A((cos(a) * .16, h * q.uniform(.85, 1.05), sin(a) * .16 - .06)); o += [tube(line([b, (b + e) / 2 + (0, .05, 0), e], 4), .010, (.45, .56, .26), 3, caps=False, sway=.1)] + [lay(flower(.085, c, (.98, .86, .36), 5, .2), p, unit((cos(a) * .5, .3, -1)), q.uniform(0, 72)).set(sway=.1) for p in (e, e * .82 + b * .18 + (.03, 0, -.02))]
    return join(*o)
def pot1(): p = [(.20, 0), (.29, .03), (.36, .16), (.375, .27), (.33, .36), (.36, .39), (.33, .40), (.29, .34)]; return dict(mesh=join(bands(p, [tone(CELA, .7), tone(CELA, .92), tone(CELA, 1.12), tone(CELA, 1.05), tone(CELA, .9), tone(CELA, 1.2), CELA], 14, 'plaster', gloss=.6), lathe([(.31, .34), (0, .36)], SOIL, 10, 'straw'), *[lay(flower(.09, WHITE, GOLD, 5, .04), (cos(a) * .372, .21, sin(a) * .372), (cos(a), .05, sin(a)), 20) for a in (-pi / 2, -pi / 2 + 1, -pi / 2 - 1)], orchid(.52, 4, (.95, .45, .62), 11, .58, (0, .35, 0), 3)), meta=meta())
def pot2(): return dict(mesh=join(lamp_(.39, .58, n=12, m=6, tas=0, cord=.0).move(0, .66, 0), lathe([(.23, -.02), (.23, .07), (.16, .09)], INKB, 10, gloss=.4), lathe([(.20, .64), (.20, .70), (.12, .715), (.12, .64)], INKB, 10, gloss=.4), tube(line([(-.16, .69, 0), (-.13, .86, 0), (.13, .86, 0), (.16, .69, 0)], 6), .017, INKB, 4, caps=False), *[lay(flower(.13, GOLD, (1.0, .92, .6), 5, .04).set(glow=.4), (cos(a) * .398, .37, sin(a) * .398), (cos(a), 0, sin(a)), 18) for a in (-pi / 2, pi / 6, pi * 5 / 6)]), meta=meta(halo=[warm(0, .38, 0, 1.5)]))
def pot3():
    """a round teapot of red clay"""
    c = (.70, .33, .20); return dict(mesh=join(lathe([(.20, 0), (.24, .03), (.36, .15), (.385, .27), (.33, .41), (.21, .48)], c, 14, 'plaster', sharp=70, gloss=.4), lathe([(.24, .465), (.235, .50), (.14, .545), (.045, .56), (.05, .60), (.03, .63), (0, .635)], tone(c, 1.1), 12, 'plaster', sharp=50, gloss=.4), tube(line([(.30, .20, 0), (.44, .26, 0), (.47, .40, 0), (.56, .47, 0)], 6), [.085, .07, .052, .046, .042, .040], c, 7, 'plaster', gloss=.4), tube(line([(-.31, .38, 0), (-.50, .42, 0), (-.54, .25, 0), (-.36, .14, 0)], 7), .038, tone(c, .9), 6, 'plaster', gloss=.4, caps=False), *[lay(flower(r, (.96, .84, .62), GOLD, 5, .04), p, (p[0], .02, p[2]), 10) for r, p in ((.11, (.02, .27, -.39)), (.075, (-.15, .34, -.345)), (.075, (.17, .19, -.35)))]).turn(0, 14, 0), meta=meta())
def roller():
    """a big ball woven from bamboo strips"""
    g = (1 + 5 ** .5) / 2; o = [blob((.775,) * 3, (.33, .24, .13), (0, 0, 0), 1, sharp=120)]; q = R(1)
    for i, ax in enumerate(((0, 1, g), (0, 1, -g), (1, g, 0), (1, -g, 0), (g, 0, 1), (g, 0, -1))):
        n = 20; a = np.linspace(0, 2 * pi, n + 1); w = np.linspace(-.17, .17, 4); up = .030 * cos(a * 5); P = np.stack([np.stack([cos(a) * (sqrt_(.835 ** 2 - x * x) + up), a * 0 + x, sin(a) * (sqrt_(.835 ** 2 - x * x) + up)], 1) for x in w]); c = (DRY, STRAWC, DRY2)[i % 3]; m = tiles(P, A([[tone(c, k * (1.06 if j % 2 else .96)) for j in range(n)] for k in (.86, 1.08, .92)]), 'straw'); o.append(lay(m, (0, 0, 0), unit(ax)))
    return dict(mesh=join(*o), meta=dict(two=1, ground=False))
sqrt_ = np.sqrt
def roller2():
    """a red lacquer tea drum on its way down the hill (axle along X)"""
    r = .85; p = [(0, -.72), (.66, -.72), (.70, -.78), (.76, -.74), (.80, -.52), (.83, -.46), (r, -.22), (r, .22), (.83, .46), (.80, .52), (.76, .74), (.70, .78), (.66, .72), (0, .72)]; m = bands(p, [CREAM, GOLD, GOLD, LAC, GOLD, LAC, tone(LAC, 1.1), LAC, GOLD, LAC, GOLD, GOLD, CREAM], 18, 'plain', gloss=.35); o = [m]
    st = lambda y, k: [lathe([(.035, 0), (0, .035)], GOLD, 4, gloss=.5).turn(0, 0, -90).move(.79, y, 0).turn(0, i * 360 / k + 10, 0) for i in range(k)]; o += st(-.64, 12) + st(.64, 12) + [lay(flower(.24, GOLD, CREAM, 5, .03, 0), (cos(a) * .855, 0, sin(a) * .855), (cos(a), 0, sin(a)), 18) for a in np.arange(6) / 6 * 2 * pi]
    for s in (-1, 1): o += [lay(flower(.34, LAC, GOLD, 5, .02), (0, s * .725, 0), (0, s, 0)), *[lay(flower(.13, tone(CANE, .9), GOLD, 5, .02, 0), (cos(a) * .47, s * .725, sin(a) * .47), (0, s, 0)) for a in np.arange(5) / 5 * 2 * pi + .6]]
    return dict(mesh=join(*o).turn(0, 0, 90), meta=dict(two=1, ground=False))
def bird(young=False):
    """a golden pheasant that walks to +Z, and its chick"""
    if young:
        c = (.95, .80, .46); b = lambda r, at, col, n=1: blob(r, col, at, n, sharp=120); o = [b((.15, .14, .19), (0, .22, -.01), c), b((.105, .10, .105), (0, .40, .14), tone(c, 1.04)), lathe([(.030, 0), (0, .07)], (.95, .58, .22), 5).turn(90, 0, 0).move(0, .395, .235), b((.05, .02, .15), (0, .36, -.02), (.52, .34, .20), 0)]
        for x in (-1, 1): o += [dome(.020, (x * .085, .425, .185), (x, .3, .6), (.08, .06, .06), 5, .8, gloss=1), blob((.035, .085, .12), tone(c, .84), (x * .135, .23, -.03), 0, sharp=120), tube([(x * .05, .10, 0), (x * .05, .0, .01)], .012, (.93, .60, .26), 3), blob((.032, .010, .05), (.93, .60, .26), (x * .05, .01, .03), 0)]
        return dict(mesh=join(*o), meta=dict(two=1))
    RD = (.86, .16, .08); GD = (.99, .76, .22); OR = (.97, .52, .12); BL = (.10, .27, .42); GR = (.12, .36, .24); o = [tube(line([(0, .30, -.30), (0, .34, -.16), (0, .36, .02), (0, .40, .16), (0, .52, .25)], 8), [.07, .13, .165, .175, .165, .135, .10, .07], RD, 9, sharp=100).paint(lambda v, n: mix(mix(np.broadcast_to(V(*RD), v.shape), V(*GD), smooth(.45, .75, n[:, 1]) * (v[:, 2] < .04)), V(*GR), smooth(.45, .75, n[:, 1]) * (v[:, 2] >= .04)))]
    o += [blob((.082, .080, .095), (.98, .80, .34), (0, .60, .30), 1, sharp=120).paint(lambda v, n: mix(np.broadcast_to(V(.97, .70, .34), v.shape), V(*GD), smooth(.0, .4, n[:, 1]))), lathe([(.028, 0), (0, .075)], (.93, .84, .58), 5).turn(96, 0, 0).move(0, .59, .375), tube(line([(0, .665, .32), (0, .685, .22), (0, .62, .12), (0, .55, .09)], 6), [.045, .062, .060, .052, .035, .010], GD, 5, squash=.8)]
    cp = lathe([(.085, .0), (.150, -.12), (.165, -.18)], OR, 12, sharp=80); cp = bands([(.165, -.19), (.150, -.13), (.125, -.07), (.078, .0)], [INKB, OR, INKB], 12); o.append(cp.turn(38, 0, 0).move(0, .575, .235))
    for x in (-1, 1): o += [dome(.018, (x * .070, .62, .345), (x, .2, .5), (.07, .05, .05), 5, .8, gloss=1), blob((.045, .095, .16), (.62, .27, .14), (x * .155, .36, -.02), 0, sharp=120), blob((.040, .070, .09), BL, (x * .172, .375, .05), 0, sharp=120), tube([(x * .07, .22, .02), (x * .075, .10, -.02), (x * .075, .0, .02)], .017, (.80, .62, .34), 4, caps=False), Mesh([(x * .075, .012, .10), (x * .075 - .04, .012, .07), (x * .075, .02, -.02), (x * .075 + .04, .012, .07)], [(0, 1, 2), (0, 2, 3)], (.80, .62, .34), nn=[(0, 1, 0)] * 4)]
    for k, (x, y, l, w) in enumerate(((0, .05, .62, .055), (-.05, 0, .52, .045), (.05, 0, .52, .045))): m = 7; t = np.linspace(0, 1, m + 1); ww = w * (1 - t) ** .4 * (.7 + .5 * t); P = np.stack([np.stack([x + s * ww + x * t * 1.2, .33 + y + .16 * sin(t * 2.2) - .30 * t * t - abs(s) * .012, -.24 - l * t], 1) for s in (-1, 0, 1)], 1); o.append(tiles(P[:, ::-1], A([[tone((.72, .47, .25) if j % 2 else (.32, .20, .13), 1.05)] * 2 for j in range(m)]), nn=(0, 1, 0)))
    o += [Mesh([(x * .05, .36, -.22), (x * .13, .34, -.24), (x * .16, .24, -.44), (x * .10, .27, -.42)], [(0, 1, 2), (0, 2, 3)], RD, nn=[(x * .3, 1, 0)] * 4) for x in (-1, 1)]; return dict(mesh=join(*o), meta=dict(two=1))
def hang(r, y, c=ROPE): return tube([(0, 0, 0), (0, y, 0)], r, c, 6, 'cloth', caps=False)
def swing():
    """a big paper lantern with painted plum flowers, on a rope"""
    o = [lamp_(.70, 1.16, CREAM, (1.0, .70, .30), 14, 7, tas=.30, cord=.0, cap=LAC, up=.42).move(0, -2.02, 0), hang(.036, -1.95), lathe([(.33, -2.09), (.36, -2.05), (.30, -1.98), (.08, -1.92), (.05, -1.84)], LAC, 12, sharp=50, gloss=.4), lathe([(.10, -3.28), (.32, -3.24), (.36, -3.17), (.33, -3.12)], LAC, 12, sharp=50, gloss=.4), blob((.075,) * 3, GOLD, (0, -1.80, 0), 0, sharp=120, gloss=.5)]
    for i in range(6): a = i / 6 * 2 * pi - pi / 2; d = A((cos(a), 0, sin(a))); y = -2.60 + (.16 if i % 2 else -.10); k = .985 if i % 2 else 1.0; o += [lay(flower(.20 if i % 2 else .24, LANT, GOLD, 5, .06).set(glow=.35), d * .712 * k + (0, y, 0), d + (0, .15 if i % 2 else -.1, 0), 18 + i * 31)] + ([lay(flower(.12, (.96, .40, .26), GOLD, 5, .06, 0).set(glow=.35), A((cos(a + .42), 0, sin(a + .42))) * .69 + (0, y - .30, 0), (cos(a + .42), -.25, sin(a + .42)))] if i % 2 else [])
    return dict(mesh=join(*o), meta=dict(two=1, ground=False))
def swing1():
    """a bundle of poles on a rope"""
    r = .195; q = R(4); C = [(0, 0)] + [(cos(a) * r * 2.02, sin(a) * r * 2.02) for a in np.arange(6) / 6 * 2 * pi]; o = []
    for i, (z, y) in enumerate(C): e = q.uniform(-.05, .05); o.append(cane([(-.70 + e, y - 2.98, z), (.70 + e, y - 2.98, z)], r, tone((CANE2, CANE, DRY, FRESH, CANE, STRAWC, CANE2)[i], q.uniform(.92, 1.08)), .46, 8, q.random(), .3, (1, 1)))
    ph = np.arange(7) / 6 * 2 * pi + pi / 6
    for x in (-.42, .42): o += [tube(np.stack([ph * 0 + x, -2.98 + sin(ph) * .625, cos(ph) * .625], 1), .036, LANT, 4, 'cloth', caps=False), tube([(x, -2.40, 0), (x * .1, -1.78, 0)], .030, ROPE, 5, 'cloth', caps=False)]
    return dict(mesh=join(*o, hang(.036, -1.74), blob((.08, .10, .08), ROPE, (0, -1.76, 0), 0, sharp=120, mat='plain'), *[tube(line([(.42, -2.42, -.18), (.42 + s * .13, -2.52, -.42), (.42 + s * .10, -2.86, -.60)], 4), [.045, .05, .03, .01], LANT, 4, 'cloth', caps=False) for s in (-1, 1)]), meta=dict(two=1, ground=False))
def frame():
    """the bamboo gate that something swings from"""
    W = 5.2; o = []
    for s in (-1, 1):
        o += [cane([(s * (W + a), -.1, z), (s * (W + a * .8), h, z * .7)], r, c, .72, 7, a + z, caps=(0, 1)) for a, z, r, h, c in ((0, 0, .165, 5.15, CANE), (.30, -.10, .12, 4.4, CANE2), (.20, .22, .11, 4.0, OLD))] + [lash((s * (W + .12), y, .02), .30, 'y', c, .09, 9) for y, c in ((.9, ROPE), (2.4, LAC), (3.8, ROPE))] + [stoned(lathe([(.62, -.1), (.55, .16), (.30, .30), (0, .30)], STONE, 8, 'stone', sharp=30).move(s * (W + .12), 0, .02), 3, .5, .9, H=.6), cane([(s * (W + .16), 3.55, 0), (s * (W + 1.0), 4.80, 0)], .075, DRY, .5, 5)]
        o += [fans(A([(s * (W + .1 + .25 * i), 5.2 - .12 * i, -.05) for i in range(5)]), A([(s * (.4 + .2 * i), -.5, -.2) for i in range(5)]), A([(0, .5, -1)] * 5), .95, leafcol(A([(i, 0., 0) for i in range(5)]), A([.5, .7, .9, .6, .8]), LEAF, R(3), 1), 3)]
    xs = np.linspace(-6.0, 6.0, 9); y = lambda x, b: b + .25 * (np.abs(x) / 6) ** 2.4; o += [cane(np.stack([xs, y(xs, 4.72), xs * 0], 1), .135, STRAWC, .8, 7, .2, .35, (1, 1)), cane(np.stack([xs * .95, y(xs, 5.04), xs * 0 + .02], 1), .085, DRY, .6, 5, .2, caps=(1, 1))] + [lash((s * W, 4.86, 0), .23, 'y', LAC, .14, 8) for s in (-1, 1)] + [lash((x, 4.75 + .04, .0), .16, 'x', LAC, .05, 7) for x in (-2.6, 0, 2.6)]; return dict(mesh=join(*o), meta=meta())
def chevs(L, y0, y1, zs, w=.80): an = np.degrees(np.arctan2(y1 - y0, L)); return join(*[box(w, .014, .17, (1.0, .82, .26), .0, at=(s * .27, 0, 0)).turn(0, s * 34, 0).move(0, .030, z) for z in zs for s in (-1, 1)]).turn(-an, 0, 0).move(0, (y0 + y1) / 2, 0).set(glow=.30)
def polefloor(z0, z1, y, n, hw=1.5, cols=(DRY, STRAWC, DRY2), seed=0, r=None, along='x'):
    """a floor of poles that lie side by side across the way: only their upper half is there. y = height of the top as a function of z"""
    q = R(seed); d = (z1 - z0) / n; r = r or d * .5; o = []; a = A((0, pi / 3, 2 * pi / 3, pi)); h = .55
    for i in range(n): zc = z0 + d * (i + .5); P = [[(x, y(zc) - r * h * (1 - sin(t)) - (0 if t not in (0, pi) else .02), zc - cos(t) * r) for x in (hw, -hw)] for t in a]; c = tone(cols[int(q.integers(len(cols)))], q.uniform(.88, 1.10)); m = sheet(P, c, 'brick', A([[(0, .45 - .1, -cos(t)) if t in (0, pi) else (0, 1, -cos(t) * .8) for _ in (0, 1)] for t in a])); m.nn = unit(m.nn).astype(F); k = q.random(); m.uv = np.stack([np.tile((.0625, .1725), 4), np.tile((k, k + 2 * hw / .62), 4) * .22727], 1).astype(F); m.c = (m.c * np.repeat(A((.62, 1.0, 1.04, .74)), 2)[:, None]).astype(F); o.append(m)
    return join(*o)
def ramp():
    L, h = 3.0, .85; f = lambda z: h * (z + 1.5) / 3; o = [polefloor(-1.5, 1.5, f, 19, 1.40, seed=3), sheet([[(1.4, f(-1.5) - .06, -1.5), (-1.4, f(-1.5) - .06, -1.5)], [(1.4, h - .06, 1.5), (-1.4, h - .06, 1.5)]], tone(DRY2, .6), 'wood')] + [cane([(s * 1.44, f(-1.5) + .02, -1.56), (s * 1.44, h + .02, 1.54)], .085, CANE, .5, 7, .3, .3, (1, 1)) for s in (-1, 1)] + [cane([(x, -.05, 1.38), (x, .80, 1.38)], .085, OLD, .4, 6) for x in (-1.3, 0, 1.3)] + [cane([(-1.48, .62, 1.38), (1.48, .62, 1.38)], .07, CANE2, .5, 6), cane([(-1.45, .22, 0), (1.45, .22, 0)], .09, OLD, .5, 6)] + [lash((s * 1.44, f(z) + .02, z), .10, 'z', LAC, .05, 7) for s in (-1, 1) for z in (-1.1, 1.1)]
    return dict(mesh=join(*o, chevs(L, 0, h, (-.85, -.05, .75)), fern(5, .42, 2, FERN, (1.64, 0, .7), .8), fern(5, .38, 3, FERN, (-1.62, 0, .3), .8)), meta=meta())
def brolly(r, h, c, c2, n=12, k=1, handle=1.0, rib=True):
    """an open paper parasol: its middle on top at y = 0, the edge at y = -h"""
    a = np.linspace(0, 2 * pi, n + 1); rr = r * (1 - .06 * (np.arange(n + 1) % 2)); t = A((.0, .45, .72, .90, 1.0) if k else (0, .72, 1)); P = np.stack([cos(a) * rr * t[:, None], -h * t[:, None] ** 1.25 * np.ones(n + 1), sin(a) * rr * t[:, None]], 2)[::-1]; C = A([tone(c, .94), c2, tone(c, 1.0), tone(c, 1.06)] if k else [c, tone(c, 1.05)])[:, None] * A([1.0 if j % 2 else .88 for j in range(n)])[None, :, None]; o = [tiles(P, C, 'cloth')]; o[0].leaf[:] = .6
    if k: o += [lathe([(.05 * r / .8, -.03), (.035, .05), (0, .09)], INKB, 6)]
    if handle: o += [tube([(0, 0, 0), (0, -handle, 0)], .022, DRY2, 4, 'straw')]
    return join(*o)
PARA = [((.87, .15, .10), (.98, .90, .70)), ((.98, .90, .72), (.87, .20, .13)), ((.10, .42, .42), (.97, .90, .70)), ((.98, .62, .16), (.98, .92, .74)), ((.95, .50, .56), (.98, .94, .86))]
def sweepbox(p, w, h, c=LAC, mat='wood', z=0, **k):
    """a curved timber along points (x, y): w deep (z), h high"""
    p = A(p, float); q = [np.stack([p[:, 0], p[:, 1] + dy, np.full(len(p), z + dz)], 1) for dy, dz in ((h / 2, -w / 2), (-h / 2, -w / 2), (-h / 2, w / 2), (h / 2, w / 2), (h / 2, -w / 2))]; return sheet(np.stack(q, 0), c, mat, 'flat', **k)
def arch(lo=False):
    """start and finish: a gate of thick bamboo and red lacquer, a row of paper parasols dances on top"""
    k = 0 if lo else 1; W = 5.4; o, hl = [], []; cv = lambda x, y, u=.55: y + u * (np.abs(x) / 6.6) ** 2.6
    for s in (-1, 1):
        for i, (a, z, r, h, c) in enumerate(((-.02, 0, .20, 6.1, CANE), (.36, -.14, .16, 5.6, CANE2), (.34, .22, .15, 5.2, OLD), (.70, .04, .13, 4.2, CANE))[:4 if k else 2]): o.append(cane([(s * (W + a), -.15, z), (s * (W + a * .8), h, z)], r, c, .78, 8 if k else 4, a * 3, .3, (0, k)))
        if k: o += [lash((s * (W + .28), y, .03), .46, 'y', c, .13, 10) for y, c in ((.95, LAC), (2.5, GOLD), (2.72, LAC), (4.0, LAC))] + [karst(70 + s, [(.95, -.15), (.88, .22, .06), (.62, .50)], 10, at=(s * (W + .30), 0, .02), foot=.4), fern(7, .62, 4 + s, FERN, (s * (W + .75), .05, -.75), .7), fern(6, .50, 7 + s, FERN, (s * (W - .15), .05, -.82), .7), lay(flower(.26, GOLD, LAC, 5, .1), (s * (W + .28), 3.35, -.30), (0, 0, -1), 18)]
        P = A([(s * (W + .3 * j - .3), 5.9 - .22 * j + .5 * (j % 2), -.15 + .1 * (j % 3)) for j in range(8 if k else 3)]); o.append(fans(P, np.stack([s * (.5 + .1 * np.arange(len(P))), -.6 * np.ones(len(P)), -.25 * np.ones(len(P))], 1), A([(0, .5, -1)] * len(P)), 1.15 if k else 1.9, leafcol(P, np.linspace(.3, 1, len(P)), LEAF, R(5), 2), 3))
        if k: o.append(cane([(s * (W + .95), .2, .1), (s * (W + .25), 3.6, .05)], .10, DRY, .6, 6))
    xs = np.linspace(-6.7, 6.7, 15 if k else 7); o += [sweepbox(np.stack([xs, cv(xs, 5.42, .75)], 1), .40, .26, LAC, gloss=.3), sweepbox(np.stack([xs * .93, cv(xs, 4.78, .45)], 1), .30, .22, LAC, gloss=.3), sweepbox(np.stack([xs * 1.01, cv(xs, 5.575, .77)], 1), .48, .06, GOLD, 'plain', gloss=.4)]
    if k:
        o += [box(.09, .50, .12, LAC2, 0, 'wood', (x, cv(x, 4.86, .5), 0)) for x in (-4.3, -3.4, -2.5, -1.6, 1.6, 2.5, 3.4, 4.3)] + [rect(-1.45, 1.45, 4.90, 5.30, -.03, PAPER, glow=.45), *[bar((x, 4.88), (x + .33, 5.32), .05, -.06, LAC) for x in np.linspace(-1.45, 1.12, 8)], *[bar((x + .33, 4.88), (x, 5.32), .05, -.065, LAC) for x in np.linspace(-1.45, 1.12, 8)]]
        o += [join(box(.10, .34, .46, GOLD, .02, at=(s * 6.72, cv(6.7, 5.42, .75) - .17, 0), gloss=.4), box(.08, .28, .36, GOLD, .02, at=(s * 6.24, cv(6.7, 4.78, .45) - .14, 0), gloss=.4)) for s in (-1, 1)] + [lay(flower(.42, GOLD, LAC, 5, .1), (0, 5.42, -.24), (0, 0, -1), 0)]
    for i, x in enumerate((-4.35, -2.9, -1.45, 0, 1.45, 2.9, 4.35)): c = PARA[(1, 2, 3, 0, 3, 2, 1)[i]]; r = .98 if x == 0 else .80; o.append(brolly(r, .40, *c, 12 if k else 7, k, .75 if k else 0).turn(-62 if k else -66, 0, 0).turn(0, 0, -x * 5).move(x, cv(x, 5.62, .77) + (.70 if x == 0 else .52), -.12))
    for i, x in enumerate((-4.3, -3.0, -1.7, 1.7, 3.0, 4.3)): o.append(lamp_(.24, .38, *((LANT, HOT) if i % 2 else ((1.0, .62, .20), (1.0, .85, .45))), 9, 5, k, cord=.10, tas=.20 if abs(x) > 2 else 0).move(x, cv(x, 4.70, .45), -.02)); hl.append(warm(x, cv(x, 4.40, .45), -.05, 1.7))
    return dict(mesh=join(*o), meta=meta(aofar=3., halo=hl))
# ---------- ways up: scaffolding of poles, and the raft
def scaff(z0, z1, top, posts, floor_n, seed, edge=True, brace=True):
    """bamboo scaffolding: a floor of cross poles on posts with rope lashings"""
    o = [polefloor(z0, z1, top, floor_n, 1.44, seed=seed), sheet([[(1.44, top(z0) - .10, z0), (-1.44, top(z0) - .10, z0)], [(1.44, top(z1) - .10, z1), (-1.44, top(z1) - .10, z1)]], tone(DRY2, .55), 'wood')]
    for s in (-1, 1):
        o.append(cane([(s * 1.45, top(z0) + .02, z0), (s * 1.45, top(z1) + .02, z1)], .058, CANE, .5, 6, 0, .3)); o.append(cane([(s * 1.36, top(z0) - .16, z0), (s * 1.36, top(z1) - .16, z1)], .062, OLD, .5, 5, .4))
        for z in posts: h = top(z); o += [cane([(s * 1.40, -.08, z), (s * 1.40, h - .02, z)], .075, tone(CANE, .96), .46, 6, z, .25)] + [lash((s * 1.40, h - .15, z), .115, 'y', ROPE, .055, 6)]
    for z in posts:
        h = top(z)
        if h > .8: o += [cane([(-1.40, .15, z - .07), (1.40, h - .22, z - .07)], .038, DRY, .5, 4), cane([(1.40, .15, z + .07), (-1.40, h - .22, z + .07)], .038, DRY2, .5, 4)]
        elif h > .3: o.append(cane([(-1.5, h * .4, z - .07), (1.5, h * .4, z - .07)], .042, DRY, .5, 4))
    return o
def flags(P, seed=0, cols=(LANT, GOLD, (.16, .46, .44), CREAM), w=.12, h=.20): return [Mesh([(p[0] - w * d[0] / 2, p[1], p[2] - w * d[1] / 2), (p[0] + w * d[0] / 2, p[1], p[2] + w * d[1] / 2), (p[0], p[1] - h, p[2])], [(0, 1, 2)], cols[i % len(cols)], nn=[(0, .3, -1)] * 3, sway=.12) for i, (p, d) in enumerate(P)]
def deck_a(): t = lambda z: 1.4 * (z + 2.5) / 5; o = scaff(-2.5, 2.5, t, (-.4, 1.0, 2.36), 32, 1) + [chevs(5, 0, 1.4, (-1.7, -.2, 1.3)), *[cane([(s * 1.36, .12, .9), (s * 1.36, .98, 2.3)], .040, DRY, .5, 4) for s in (-1, 1)], *[lash((s * 1.45, t(z) + .02, z), .075, 'z', LAC, .05, 6) for s in (-1, 1) for z in (-1.6, .3, 2.0)]]; return dict(mesh=join(*o), meta=dict(two=1))
def deck_m(): t = lambda z: 1.4; o = scaff(-2, 2, t, (-1, 1), 25, 2) + [cane([(s * 1.40, y0, -1.96), (s * 1.40, y1, 1.96)], .040, c, .5, 4) for s in (-1, 1) for y0, y1, c in ((.18, 1.14, DRY), (1.14, .18, DRY2))] + [lash((s * 1.45, 1.42, z), .075, 'z', LAC, .05, 6) for s in (-1, 1) for z in (-1, 1)]; return dict(mesh=join(*o), meta=dict(two=1))
def deck_b():
    t = lambda z: 1.4; o = scaff(-1, 1, t, (-.55, .80), 12, 3); hl = []
    for s in (-1, 1): o += [cane([(s * 1.45, 1.3, .86), (s * 1.45, 2.36, .86)], .040, CANE2, .34, 5, .2, .25, (0, 1)), tube([(s * 1.45, 2.26, .86), (s * 1.60, 2.33, .84), (s * 1.70, 2.28, .82)], .018, CANE2, 3, caps=False), lamp_(.145, .24, n=7, m=4, tas=.10, cord=.05).move(s * 1.70, 2.29, .82), cane([(s * 1.45, 1.3, -.86), (s * 1.45, 1.98, -.86)], .032, CANE2, .34, 4, .2, .25, (0, 1)), lash((s * 1.45, 1.55, .86), .055, 'y', LAC, .05, 6), tube(line([(s * 1.45, 2.22, .86), (s * 1.47, 1.92, 0), (s * 1.45, 1.92, -.86)], 6), .012, ROPE, 3, 'cloth', caps=False)] + flags([((s * 1.465, 2.08 - .06 * i, .52 - .30 * i), (0, 1)) for i in range(4)]); hl.append(warm(s * 1.70, 2.10, .82, 1.2))
    return dict(mesh=join(*o), meta=dict(two=1, halo=hl))
def raft():
    """seven poles tied together, bent up in front; a little lantern at the back corner"""
    o = []; q = R(5); r = .080
    for i in range(7): x = (i - 3) * .158; e = q.uniform(-.03, .03); y = -r; o.append(cane([(x, y, -.84 + e), (x, y, .42), (x, y + .035, .66), (x, y + .115, .85 + e)], [r, r, r * .95, r * .85], tone((CANE2, CANE, FRESH, STRAWC, CANE, CANE2, FRESH)[i], q.uniform(.94, 1.08)), .34, 5, q.random(), .4)); o += [lay(lathe([(rr, 0), (0, .004)], tone(DRY, 1.1), 5), p, d) for p, d, rr in (((x, y, -.842 + e), (0, 0, -1), r), ((x, y + .117, .852 + e), (0, .4, 1), r * .85))]
    o += [box(1.15, .035, .075, OLD, .0, 'straw', (0, -.012, z)) for z in (-.55, .34)] + [box(1.10, .14, .16, tone(OLD, .7), .0, 'straw', (0, -.30, z)) for z in (-.45, .30)] + [cane([(.50, -.05, -.74), (.50, .66, -.74)], .022, DRY, .2, 4), tube([(.50, .64, -.74), (.42, .69, -.74), (.35, .66, -.74)], .014, DRY, 3, caps=False), lamp_(.105, .17, q=0, cord=.04).move(.35, .66, -.74), lathe([(.055, .625), (0, .65)], GOLD, 5).move(.35, 0, -.74), Mesh([(.50, .56, -.74), (.50, .44, -.74), (.62, .49, -.80)], [(0, 1, 2)], LANT, nn=[(0, .3, -1)] * 3, sway=.12)]
    return dict(mesh=join(*o), meta=dict(two=1, halo=[warm(.35, .54, -.74, .9)]))
# ---------- landmarks beside the path
def steps(n, y1, z0, z1, w=1.3, x=0, seed=0): return [stoned(box(w * (1.12 - .10 * i / n), y1 / n + .10, abs(z1 - z0) / n * 1.25, tone(STONE2, 1.1), .02, 'stone', (x + .06 * (-1) ** i, y1 * i / n - .10, z0 + (z1 - z0) * (i + .5) / n)), seed + i, .35, .8, H=1.0, c=tone(STONE, .95)) for i in range(n)]
def teahouse(lo=False):
    """a tea house on a rock: red posts, paper windows, a blue roof with flying corners, lanterns, bamboo behind it"""
    k = 0 if lo else 1; o, hl = [], []; y = 2.30; hw, hd = 1.55, 1.35
    o += [karst(51, [(3.0, -.6), (2.95, .5, .06), (2.62, .9, -.06), (2.60, 1.25, .05), (2.45, 1.56)], 15 if k else 8, foot=.35, sx=1.12, moss=.55, at=(0, 0, .2)), box(4.7, .14, 4.2, tone(WOOD, .9), 0, 'wood', (0, y, 0)), box(hw * 2 - .1, 2.1, hd * 2 - .1, (.26, .16, .11), 0, 'wood', (0, y + .1, .15))]
    for i in range(4):
        W = (hw if i % 2 == 0 else hd) * 2 - .16; D = (hd if i % 2 == 0 else hw); m = [lattice(W, 1.72, 'grid', 0, .34, -D, c=LAC, paper=PAPER, glow=.72, nx=4, ny=3, lo=lo), rect(-W / 2, W / 2, .06, .36, -D - .01, LAC2, 'wood')]; o.append(join(*m).turn(0, 90 * i, 0).move(0, y + .1, .15))
    for x in (-1, 1):
        for z in (-1, 1): o += [beam((x * 2.05, y, z * 1.80), (x * 2.05, y + 2.42, z * 1.80), .17, .17, LAC), *([lathe([(.17, 0), (.15, .10), (.10, .10)], STONE, 7, 'stone').move(x * 2.05, y + .14, z * 1.80)] if k else [])]
    o += [tent(4, 4.05, 1.25, .72 if k else .12, 4, 5, ROOF, lo=lo, hips=.085, under=LAC2, hc=ROOF2).turn(0, 45, 0).move(0, y + 2.40, 0), box(1.75, .62, 1.60, PAPER, 0, 'plain', (0, y + 3.05, 0), glow=.75), tent(4, 2.40, 1.35, .52 if k else .08, 3, 5, ROOF, lo=lo, hips=.075, under=LAC2, hc=ROOF2).turn(0, 45, 0).move(0, y + 3.72, 0), lathe([(.16, 0), (.22, .10), (.09, .20), (.17, .36), (.05, .55), (0, .80)], GOLD, 5 if lo else 8, glow=.15, gloss=.5).move(0, y + 5.02, 0)]
    if k:
        o += [bar((x, y + 3.05), (x, y + 3.70), .07, -.82, LAC) for x in (-.84, -.42, 0, .42, .84)] + [join(*[beam((-2.05, yy, -1.80), (2.05, yy, -1.80), .09, .10, LAC) for yy in (y + 2.20,)], *[beam((s * 2.05, y + .62, -1.80), (s * 2.05, y + .62, 1.80), .07, .07, LAC) for s in (-1, 1)], *[beam((s * 2.05, y + .62, -1.80), (s * .75, y + .62, -1.80), .07, .07, LAC) for s in (-1, 1)], *[beam((s * x, y + .1, -1.80), (s * x, y + .62, -1.80), .05, .05, LAC) for s in (-1, 1) for x in (.75, 1.18, 1.61)])]
        o += steps(7, y + .05, -4.35, -2.0, 1.35, 0, 3) + stand(52, [(-2.0, 1.9, 200), (1.7, 2.2, 20), (2.5, 1.3, 60)], (5.6, 7.4), (.055, .08), (.7, 1.2), [CANE, CANE2, OLD], LEAF, 17, 1.05, s0=.35, gap=.6, n=3, m=6, low=1.7) + [brolly(1.05, .42, *PARA[0], 12, 1, 1.75).move(-2.15, y + 1.85, -2.55), fern(8, .9, 3, FERN, (1.9, .1, -3.2), .8), fern(8, .8, 5, FERN, (-1.8, .1, -3.3), .8), lathe([(.42, 0), (.46, .28), (.38, .34), (0, .34)], WOOD, 9, 'wood').move(-2.15, y + .12, -2.35)]
    else: o += [box(1.3, 1.2, 1.8, STONE2, 0, 'stone', (0, 0, -3.1))]
    for i, (x, z) in enumerate(((-2.35, -2.35), (2.35, -2.35), (-.80, -2.20), (.80, -2.20))): o.append(lamp_(.25, .40, *((LANT, HOT) if i < 2 else ((1.0, .62, .20), (1.0, .85, .45))), 8, 4, k, cord=.16, tas=.22).move(x, y + (2.74 if i < 2 else 2.36), z)); hl.append(warm(x, y + (2.35 if i < 2 else 1.95), z, 2.0))
    return dict(mesh=join(*o), meta=meta(aofar=3.0, halo=hl + [warm(0, y + 1.2, -1.7, 3.6, .30), warm(0, y + 3.4, -1.0, 2.6, .30)]))
def falls(lo=False):
    """a waterfall between two rocks; foam, a round pool, a small red bridge in front"""
    k = 0 if lo else 1; q = R(8); n = 13 if k else 7; o = [karst(54, [(2.5, -.5), (2.4, 1.4, .06), (2.15, 3.0, -.08), (2.05, 5.0, .07), (1.75, 6.6, -.06), (1.1, 8.0)], n, at=(-2.55, 0, .7), bow=(-.4, 0)), karst(55, [(2.4, -.5), (2.3, 1.8, .06), (2.1, 3.9, -.08), (1.9, 6.0, .07), (1.5, 7.9, -.06), (.9, 9.6)], n, at=(2.6, 0, .9), bow=(.3, 0)), karst(56, [(1.9, -.5), (1.85, 2.8, .05), (1.6, 5.6)], n - 3, at=(0, 0, 1.75), moss=.3)]; o += [wall_ for wall_ in ([*stand(57, [(-4.6, .4, 230), (-3.9, 1.6, 200), (4.7, .6, 40), (4.1, 1.9, 20)], (8.0, 10.5), (.07, .10), (.8, 1.3), [CANE, OLD, CANE2], LEAF, 17, 1.35, s0=.30, gap=.8, n=3, m=6, wide=1.1)] if k else [])]
    m = 13 if k else 5; t = np.linspace(0, 1, m)[:, None]; u = np.linspace(-1, 1, 15 if k else 6)[None]; w = .72 + .42 * t; X = u * w + .05 * sin(t * 9 + u * 7); Y = 5.75 - 5.62 * t ** 1.35 - .10 * u ** 2; Z = .60 - 1.25 * t ** .55 + .16 * u ** 2 + .05 * sin(u * 9 + t * 5); gg = fbm(np.stack([X * 3.4, Y * .30, X * 0 + 2.0], 2).reshape(-1, 3), 3, 6).reshape(X.shape); gg = np.clip((gg - .5) * 3.2 + .42 + .30 * t ** 2 + .28 * np.abs(u) ** 3, 0, 1)[:, :, None]; wt = sheet(np.stack([X, Y, Z * np.ones_like(X)], 2), A((.50, .78, .80)) * (1 - gg) + A((.94, .99, .98)) * gg, gloss=.55, glow=.14); o.append(wt.swayby(lambda v: .10 * np.clip((5.6 - v[:, 1]) / 5.6, 0, 1)))
    o += [disc(ngon(16 if k else 8, 2.35), 0, (.20, .52, .50), gloss=.95).turn(90, 0, 0).scale(1.15, 1, .78).move(0, .07, -2.2).paint(lambda v, nn: mix(np.broadcast_to(V(.80, .95, .93), v.shape), V(.10, .40, .40), smooth(.3, 1.9, np.hypot(v[:, 0], v[:, 2] + 1.0))))]
    o += [blob((.34 + .16 * q.random(), .20 + .12 * q.random(), .30), (.94, .98, .97), (cos(a) * r, .10, -1.0 + sin(a) * r * .5), 1 if k else 0, .10, 3, i, glow=.08) for i, (a, r) in enumerate(((0, .9), (.8, .7), (2.3, .7), (3.14, .95), (3.9, .6), (5.4, .6), (4.7, .35))[:7 if k else 3])]
    a = np.linspace(.1, 2 * pi - .1, 15 if k else 7); o += [pebble((.38 + .16 * q.random(), .26 + .12 * q.random(), .34), (cos(b) * 2.75, .08, -2.2 + sin(b) * 1.95), i, tone(STONE, q.uniform(.85, 1.08)), 1 if k else 0, .6) for i, b in enumerate(a) if sin(b) < .55]
    if k:
        x = np.linspace(-2.2, 2.2, 13); yb = lambda x: .42 + .72 * np.cos(x / 2.2 * 1.35); o += [sheet(np.stack([np.stack([x, yb(x), np.full(13, z)], 1) for z in (-2.45, -3.45)]), tone(DRY2, .95), 'wood'), sheet(np.stack([np.stack([x, yb(x) - d, np.full(13, -3.45)], 1) for d in (.14, 0)])[::-1], LAC2, 'wood')]
        for z in (-3.42, -2.48): o += [sweepbox(np.stack([x, yb(x) + .55], 1), .09, .09, LAC, z=z), *[box(.08, .62, .08, LAC, 0, 'wood', (v, yb(v) - .04, z)) for v in (-2.0, -1.0, 0, 1.0, 2.0)], *[blob(.085, GOLD, (v, yb(v) + .66, z), 0) for v in (-2.0, 0, 2.0)]]
        o += [fern(9, 1.0, 3, FERN, (-2.9, .2, -2.0), .8), fern(9, .9, 4, FERN, (3.0, .2, -1.9), .8), fern(8, .8, 6, FERN, (-1.5, 2.6, -1.0), .5), fern(8, .7, 7, FERN, (1.6, 3.6, -.9), .5), pads([(-2.7, 8.2, .6, 1.25), (-1.7, 7.3, .1, .8), (2.8, 9.7, .8, 1.05), (3.6, 8.5, .4, .75)], 14, .85, PINE, 4)] + [tufts(join(o[0], o[1]), 26, .85, 5, .42, y0=1.4, pal=DARKL)]
    else: o += [pads([(-2.7, 8.2, .6, 1.25), (2.8, 9.7, .8, 1.05)], 4, 1.6, PINE, 4), box(4.2, .14, 1.0, LAC, 0, 'wood', (0, .95, -2.95))]
    return dict(mesh=join(*o), meta=meta(aofar=3.0))
def bigpanda(lo=False):
    """a giant of stone sits among the bamboo and has its lunch, flowers on its head, moss on its shoulders"""
    k = 0 if lo else 1; W_ = (.86, .87, .82); D_ = (.27, .29, .30); M = S.Model('r'); E = lambda c_, r, kk=.12: M.add(S.ell(c_, r), 'b', kk)
    E((0, 1.55, .10), (1.28, 1.45, 1.10)); E((0, 3.35, -.18), (1.12, .98, .98), .10); E((0, 3.02, -.92), (.46, .34, .36), .12)
    [E((x * .82, 4.18, .02), (.34, .36, .22), .05) for x in (-1, 1)]; [E((x * .86, .52, -.98), (.46, .44, .78), .06) for x in (-1, 1)]; [E((x * .88, .72, -1.62), (.44, .52, .26), .05) for x in (-1, 1)]; [E((x * 1.10, 1.98, -.42), (.36, .62, .42), .08) for x in (-1, 1)]; E((.62, 1.72, -1.02), (.30, .28, .52), .06); E((-.72, 2.16, -1.02), (.30, .28, .50), .06)
    def col(v, n):
        g = fbm(v * 1.6, 3, 3); x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; ear = smooth(.02, .10, y - 3.86) * smooth(.40, .50, x) * smooth(4.35, 4.15, y - (x > .5) * .3 + .0) * (x > .5); limb = np.maximum(smooth(.42, .56, x - .10 * (y - 1)) * (y < 1.30) * smooth(-.55, -.75, z), smooth(.78, .92, x + np.maximum(0, -z - .35) * .9) * smooth(1.25, 1.42, y) * smooth(2.74, 2.58, y)); yoke = smooth(2.02, 2.18, y) * smooth(2.62, 2.48, y) * smooth(-.95, -.55, z + x * .2) * (x < 1.6); d = np.clip(np.maximum(np.maximum(ear, limb), yoke * .96), 0, 1)
        eye = smooth(1.12, .92, np.hypot((x - .43 - (y - 3.42) * -.35) / .27, (y - 3.42) / .33)) * (z < -.70) * (y > 2.9); d = np.maximum(d, eye); c = mix(np.broadcast_to(V(*W_), v.shape), V(*D_), d); c = c * (.80 + .36 * g)[:, None]; st = fbm(v * A((2.6, .45, 2.6)), 3, 7); c = c * (1 - .22 * smooth(.50, .70, st) * (1 - np.abs(n[:, 1])))[:, None]; return mix(c, mix(np.broadcast_to(V(*MOSS), v.shape), V(*MOSS2), fbm(v * 3, 2, 5)), smooth(.60, 1.0, n[:, 1] + (g - .5) * 1.1) * .80 * (d < .85))
    b = sdf(M, 1900 if k else 420, .085 if k else .12, color=col, mat='plain'); b.mat[:] = MAT['stone']; o = [b, karst(58, [(2.35, -.5), (2.30, .22, .05), (1.9, .40)], 13 if k else 7, at=(0, 0, -.35), foot=.4)]; o[0].move(0, .28, 0)
    y = .28
    for x in (-1, 1): a_ = np.linspace(.12, pi - .12, 7 if k else 4); o += [tube(np.stack([x * .435 + cos(a_) * .175, 3.36 + y + sin(a_) * .17, -1.085 - .03 * sin(a_) + np.abs(x * .435 + cos(a_) * .175) * .16 - .07], 1), .040, (.96, .95, .90), 4 if k else 3, caps=False)]
    o += [blob((.17, .115, .12), (.14, .14, .15), (0, 3.16 + y, -1.27), 1, sharp=120, gloss=.3)]
    if k: o += [tube([(0, 2.93 + y, -1.285), (s * .10, 2.90 + y, -1.28), (s * .20, 2.98 + y, -1.24)], .024, (.16, .16, .17), 4, caps=False) for s in (-1, 1)] + [lay(disc(ngon(9, .27), 0, (.80, .64, .58), 'stone').turn(90, 0, 0), (x * .88, .78 + y, -1.890), (0, 0, -1)) for x in (-1, 1)] + [lay(disc(ngon(6, .075), 0, (.80, .64, .58), 'stone').turn(90, 0, 0), (x * .88 + dx, 1.10 + y - abs(dx) * .35, -1.868), (0, .12, -1)) for x in (-1, 1) for dx in (-.21, 0, .21)]
    st = [(.95, 1.35 + y, -1.42), (.10, 2.15 + y, -1.62), (-1.05, 3.05 + y, -1.50)]; o += [cane(st, .115, CANE, .46, 7 if k else 4, caps=(1, 1)), fans(A([(-1.05, 3.05 + y, -1.5), (-1.0, 3.0 + y, -1.55), (-.85, 2.92 + y, -1.55), (-1.1, 3.1 + y, -1.45), (-.75, 2.85 + y, -1.6), (-1.05, 3.12 + y, -1.55)]), A([(-1, .5, -.2), (-.6, -.7, -.3), (-.1, -1, -.3), (-.4, 1, .1), (.3, 1, -.3), (-1, -.2, .3)]), A([(0, .3, -1)] * 6), .95 if k else 1.3, A([(.44, .64, .24), (.36, .56, .2), (.52, .72, .28)] * 2), 4)]
    a = np.arange(15 if k else 7) / (15 if k else 7) * 2 * pi; wr = np.stack([cos(a) * .62, 4.22 + y + .03 * sin(a * 3), -.12 + sin(a) * .56], 1); o += [tube(np.concatenate([wr, wr[:1]]), .07, (.30, .46, .16), 4 if k else 3, 'straw', caps=False), flowers(wr + A((0, .06, 0)), unit(wr - A((0, 3.6, -.1))), .19, [LANT, (1.0, .72, .24), (.98, .92, .82), (.95, .50, .58)], 3)]
    if k: o += [tufts(b, 7, .40, 4, .60, y0=1.2, lift=.05), fern(9, 1.0, 3, FERN, (1.9, .25, -1.7), .8), fern(9, .9, 4, FERN, (-1.95, .25, -1.5), .8), shoot(1.05, .27, 5, 6).move(-1.7, .2, -2.0), shoot(.7, .20, 6, 5).move(-1.35, .2, -2.25), basket(.44, .52, 10, 4, seed=2).move(1.35, .30, -2.15), *[shoot(.5, .13, 7 + i, 4, 6).turn(12 * (i - 1), 0, 14 * (1 - i)).move(1.35 + .16 * (i - 1), .62, -2.15 + .1 * (i % 2)) for i in range(3)]]
    return dict(mesh=join(*o), meta=meta(aofar=3.0))
def stonelamp(lo=False):
    """an old garden lantern of stone, a warm light in its window"""
    k = 0 if lo else 1; n = 8 if k else 5; ST = tone(STONE, .96); o = [stoned(lathe([(.36, -.08), (.36, .10), (.24, .17), (.145, .24), (.135, .74), (.22, .84), (.34, .90), (.34, .99), (0, .99)], ST, n, 'stone', sharp=28), 3, .4, .8, H=1.2, foot=.5), box(.36, .36, .36, (1.0, .80, .46), 0, 'plain', (0, .98, 0), glow=.95)]
    o += [box(.085, .38, .085, ST, 0, 'stone', (x * .18, .98, z * .18)) for x in (-1, 1) for z in (-1, 1)] + [stoned(tent(4, .60, .26, .12, 2, 3, STONE, lo=lo, hips=0, under=STONE2, hc=STONE2).turn(0, 45, 0).move(0, 1.37, 0), 5, .62, .8, H=1.0), stoned(lathe([(.09, 0), (.12, .07), (.05, .16), (0, .22)], ST, 6, 'stone').move(0, 1.60, 0), 6, .3)] + ([fern(6, .42, 3, FERN, (.26, 0, -.24), .8), fern(5, .36, 4, FERN, (-.28, 0, -.16), .8)] if k else [])
    return dict(mesh=join(*o), meta=meta(halo=[warm(0, 1.16, 0, 2.0)]))
def ferns(): return dict(mesh=join(fern(10, .95, 1, FERN, (0, 0, 0), .8), fern(8, .72, 2, ((.18, .36, .11), (.52, .70, .24)), (.55, 0, -.30), .8), fern(7, .60, 3, FERN, (-.50, 0, -.22), .85)), meta=meta(noshade=1, max=70))
def shoots(): return dict(mesh=join(shoot(1.05, .22, 11, 6).turn(2, 20, 4), shoot(.68, .17, 12, 5).turn(-4, 70, -7).move(.36, 0, -.12), shoot(.44, .13, 13, 4).turn(-6, 10, 8).move(-.32, 0, -.20), shoot(.30, .10, 14, 4).move(.12, 0, -.40), fern(6, .46, 3, FERN, (-.12, 0, .1), .8)), meta=meta(max=80))
def orchids():
    """white and pink orchids between long leaves"""
    q = R(9); o = [blades(16, .30, .58, .055, (.16, .36, .14), (.44, .66, .26), 4, .75)]
    for i in range(7): a = i * 2.4; b = A((cos(a) * .12, 0, sin(a) * .12)); t = b + A((cos(a) * .32, .62 + .22 * q.random(), sin(a) * .32)); o += [tube([b, (b + t) / 2 + (0, .10, 0), t], [.014, .011, .008], (.36, .52, .20), 3, caps=False), flowers(A([t, t + A((cos(a) * .06, -.13, sin(a) * .06))]), A([(cos(a), .5, sin(a) - .5)] * 2), .105, [((.99, .94, .95), (.96, .52, .66), (.99, .80, .87))[i % 3]], i)]
    return dict(mesh=join(*o), meta=dict(two=1, noshade=1, max=60))
def mossy(): return dict(mesh=join(pebble((.42, .28, .36), (0, .14, 0), 3, moss=.75), pebble((.24, .17, .22), (.46, .08, -.18), 4, moss=.6), pebble((.17, .12, .15), (-.36, .06, -.24), 5, moss=.4), fern(6, .44, 3, FERN, (-.30, 0, .10), .8), flowers(A([(.10, .02, -.42), (.24, .02, -.46), (-.08, .02, -.50)]), A([(0, 1, -.4)] * 3), .085, [(.99, .92, .62), WHITE], 2)), meta=meta(max=80))
def tearow(lo=False):
    """a row of clipped tea, as it stands on the terraces"""
    q = R(4); L = [((x, .34, .10 * sin(x * 1.3)), (.86, .40, .50)) for x in (-2.4, -1.2, 0, 1.2, 2.4)]
    if lo: return dict(mesh=join(*[blob(r, tone((.36, .56, .20), .9 + .1 * (i % 2)), c, 1) for i, (c, r) in enumerate(L)]))
    return dict(mesh=join(*[blob((r[0] * .95, r[1] * .90, r[2] * .92), (.27, .45, .15), c, 1) for c, r in L], hedge(L, 130, .50, 5, 60, 6)), meta=meta())
def crane_(u=.2, k=1.0):
    W_ = (.97, .97, .94); K = (.13, .13, .16); o = [blob((.15, .15, .42), W_, (0, 0, 0), 1), tube([(0, .02, .32), (0, .10, .68), (0, .15, 1.02)], [.085, .050, .045], K, 5), blob((.065, .065, .095), W_, (0, .155, 1.08), 1), dome(.048, (0, .205, 1.07), (0, 1, .1), (.86, .16, .10), 6, .4), tube([(0, .150, 1.14), (0, .135, 1.42)], [.026, .008], (.72, .66, .42), 4)]
    o += [tube([(s * .05, -.05, -.34), (s * .05, -.03, -1.05)], [.020, .014], K, 3) for s in (-1, 1)] + [Mesh([(0, .03, -.32), (.13, .03, -.62), (-.13, .03, -.62)], [(0, 1, 2)], K)]
    for s in (-1, 1): P = A([[(s * .08, .06, .22), (s * .62, .06 + u * .6, .30), (s * 1.20, .06 + u * 1.2, .16), (s * 1.62, .06 + u * 1.25, -.02)], [(s * .08, .05, -.02), (s * .62, .05 + u * .6, .02), (s * 1.15, .05 + u * 1.2, -.08), (s * 1.70, .05 + u * 1.25, -.16)], [(s * .08, .04, -.26), (s * .60, .04 + u * .6, -.34), (s * 1.10, .04 + u * 1.15, -.46), (s * 1.60, .04 + u * 1.2, -.44)]]); C = A([[W_, W_, W_], [W_, tone(W_, .9), K]]); o.append(tiles(P if s > 0 else P[:, ::-1], C if s > 0 else C[:, ::-1]))
    return join(*o).scale(k)
def cranes(): return dict(mesh=join(crane_(.30, 1.1), crane_(-.14, 1.0).move(2.3, -.5, -1.7), crane_(.12, .95).move(-2.1, .4, -2.2)), meta=dict(two=1, ground=False, noshade=1))
def skylamp():
    """a paper lantern that has flown away (night)"""
    m = lathe([(.17, 0), (.30, .26), (.33, .52), (.24, .74), (0, .86)], (1.0, .60, .20), 7, glow=.95, sharp=80).paint(lambda v, n: mix(np.broadcast_to(V(1.0, .86, .48), v.shape), V(.95, .30, .12), smooth(.05, .8, v[:, 1]))); return dict(mesh=join(m, lathe([(.175, 0), (.175, .03)], (.55, .35, .18), 7)), meta=dict(two=1, ground=False, noshade=1, halo=[(0., .34, 0., 2.2, (1.0, .42, .10))]))
PROPS = dict(
    bambooA=clump(1, 9, 1.15, (9.2, 12.4), (.060, .088), (.8, 1.35), [CANE, CANE2, CANE, OLD], LEAF, 21, 1.12),
    bambooB=clump(2, 5, 1.05, (11.0, 14.0), (.125, .165), (.6, 1.05), [OLD, CANE, (.38, .50, .24)], LEAF, 30, 1.25, s0=.42, gap=.95, n=6, m=7, keep=1, wide=1.05),
    bambooC=clump(3, 11, .85, (4.8, 7.2), (.034, .050), (.9, 1.5), [CANE2, (.68, .78, .34)], YOUNG, 14, .88, s0=.20, gap=.52, n=3, m=5, wide=.55, keep=3),
    bambooD=clump(4, 8, 1.0, (7.2, 9.8), (.048, .070), (.8, 1.45), [INK, (.33, .20, .25), (.20, .15, .19)], DARKL, 18, 1.05, gap=.62, wide=.75),
    curtainA=curtain(5, 11, (8.5, 13), LEAF, CANE), curtainB=curtain(6, 12, (9, 15), DARKL, (.34, .47, .26)), canopy=far(canopy), skybridge=far(skybridge),
    pine=far(pine), plum=bloom(7, 4.4, [(0, -.3, 0), (.10, .7, .05), (-.28, 1.4, 0), (.15, 2.2, -.1), (-.2, 3.0, 0)], [((-.25, 1.4, 0), (-1.75, 2.7, -.2)), ((.1, 2.1, -.1), (1.7, 3.0, .2)), ((-.05, 2.6, -.05), (-1.2, 4.0, .4)), ((-.2, 3.0, 0), (.6, 4.4, -.3)), ((0, 2.4, 0), (.3, 3.3, -1.3)), ((-.1, 1.8, 0), (-.3, 2.9, 1.3))], 0, 215, .37, PLUM, (.20, .145, .135)),
    peakA=peak(41, [(6.2, -2), (5.0, 3), (4.0, 8), (3.6, 13), (2.9, 17), (1.6, 20)], 11), peakB=peak(42, [(8.5, -2), (7.0, 2.5), (5.6, 6), (4.8, 10), (3.2, 13)], 11, 6, bow=(1.5, 0)), peakC=peak(43, [(4.4, -2), (3.5, 5), (2.9, 11), (2.7, 17), (2.2, 22), (1.2, 25)], 9, 4, 2.6, bow=(-1.2, .5)),
    rock0=rock0, rock1=rock1, rock2=rock2, rock3=rock3, rock4=rock4, block0=block0, block1=block1, block2=block2, block3=block3, wall0=wall0, wall1=wall1, wall2=wall2, wall3=wall3, rail=rail, log0=log0, log1=log1,
    bush0=bush0, bush1=bush1, pot0=pot0, pot1=pot1, pot2=pot2, pot3=pot3, roller=roller, roller2=roller2, pheasant=bird, chick=lambda: bird(True), swing=swing, swing1=swing1, frame=frame, ramp=ramp, arch=far(arch), deck_a=deck_a, deck_m=deck_m, deck_b=deck_b, raft=raft,
    teahouse=far(teahouse), falls=far(falls), bigpanda=far(bigpanda), stonelamp=far(stonelamp), ferns=ferns, shoots=shoots, orchids=orchids, mossy=mossy, tearow=far(tearow), cranes=cranes, skylamp=skylamp)
