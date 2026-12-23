"""Clothes that only the fox has: the little detective and the phantom thief. (The other wear_ files take a few helpers from here.)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
UP = A([0, 1, 0]); rad = np.radians
# ---------- helpers for clothes
def cells(P, C, tone=None, flip=False, mat='cloth', uvk=2.2, **k):
    """a cloth of points P (rows, columns, 3) where every square has its own colour C (rows - 1, columns - 1, 3): checks, stripes, scales. tone = light and dark of the points"""
    P = A(P, float); m, n = P.shape[:2]; t = np.ones((m, n)) if tone is None else np.zeros((m, n)) + tone; s_ = sheet(P, np.repeat(t[..., None], 3, 2), mat, uvk, flip, **k); i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).reshape(-1); f = np.concatenate([np.stack([i, i + n, i + n + 1], 1), np.stack([i, i + n + 1, i + 1], 1)]); p = P.reshape(-1, 3); ok = np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-7; c = np.tile((np.zeros((m - 1, n - 1, 3)) + A(C)).reshape(-1, 3), (2, 1))[ok]; return panel(s_, lambda q, mid: c)
def check(m, n, a, b, d, k=3, o=(0, 0)):
    """a tweed check of m x n squares: ground a, bars b, their crossings d"""
    i, j = (np.arange(m)[:, None] + o[0]) % k == 0, (np.arange(n)[None] + o[1]) % k == 0; return np.where((i & j)[..., None], A(d, float), np.where((i | j)[..., None], A(b, float), A(a, float)))
def arc(f0, f1, n, r=1.03, z=0.0, y=-1.0): f = rad(np.linspace(f0, f1, n)); return np.stack([sin(f) * r, y + cos(f) * r, f * 0 + z], 1)     # over the back, from its right side to its left
def girth(z, w=.095, c0=(.42, .22, .10), c1=(.66, .38, .18), f=84, r=1.035, n=11, **k): return clean(band(arc(-f, f, n, r * (1 - .16 * smooth(46, 86, np.abs(np.linspace(-f, f, n)))), z), (0, 0, 1), w, c0, c1, .010, edge=.02, n=3, gloss=.40, **k))
def curl(p, w, c0, c1, n=5, gold=.95, **k): return clean(tube(line(p, n), w, n=k.pop('m', 6), gloss=gold, **k)).paint(metal(c1, .72))
def world(p, a=.59): p = A(p, float); return np.stack([p[..., 0], cos(a) * p[..., 1] + sin(a) * p[..., 2], -sin(a) * p[..., 1] + cos(a) * p[..., 2]], -1)      # neck pieces: from upright space into the leaning ring
def gemstone(r, c, at, n, k=7, tall=1.0, glow=.22):
    """a cut stone: table, crown, girdle and point, every facet flat"""
    m = lathe([(0, -.72 * tall), (.62, -.20 * tall), (1.0, .06 * tall), (.93, .16 * tall), (.58, .42 * tall), (0, .44 * tall)], c, k, sharp=8, gloss=1.0); m.v *= r; q = R(int(r * 1000) + k); m = clean(m); m.solid(); g = np.floor(np.arctan2(m.nn[:, 2], m.nn[:, 0]) / (2 * pi / k) * 2 + .5); t = .74 + .36 * smooth(-.3, .9, m.nn[:, 1]) + .20 * ((g * 7919) % 5 / 4 - .5); m.c = np.clip(V(*c) * t[:, None] + np.clip(t - .95, 0, 1)[:, None] * .75, .02, .97).astype(F); m.glow += glow; return aim(m, at, n, q.uniform(0, 50))
def coin(r, at, n):
    m = clean(lathe([(0, -.10), (.96, -.10), (1, -.05), (1, .05), (.94, .10), (.78, .10), (.74, .06), (0, .06)], GOLD, 12, sharp=40, gloss=.95)); m.v *= r; m.paint(metal(GOLD, .72)); m.glow += .14; return aim(m, at, n)
def solid_(f, lo, hi, h, tris, color, **k):
    """a soft shape from any distance function f(p) in the box lo..hi"""
    import fast_simplification as fs; from skimage.measure import marching_cubes
    ax = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(F); v, t, _, _ = marching_cubes(f(g.reshape(-1, 3)).reshape(g.shape[:3]), 0); v = (v * h + A(lo)).astype(F); t = t[:, ::-1]
    v, t = fs.simplify(v, t.astype(np.uint32), target_count=tris, agg=8); e = np.eye(3, dtype=F) * .004; G = lambda v: np.stack([f(v + e[i]) - f(v - e[i]) for i in range(3)], -1) / .008
    for _ in range(4): q = G(v); v = (v - q * np.clip(f(v) / np.maximum((q * q).sum(1), .2), -.02, .02)[:, None]).astype(F)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = unit(G(v)); t = t if np.mean(np.sum(np.cross(b - a, c - a) * n[t[:, 0]], 1)) > 0 else t[:, ::-1]; m = Mesh(v, t, (1, 1, 1), nn=n.astype(F), **k); m.c = np.clip(color(v, n), 0, 1).astype(F); return clean(m)
def ball_(az, el, r, c=(0, 0, 0)): az, el = np.broadcast_arrays(rad(az), rad(el)); return A(c, float) + np.stack([sin(az) * cos(el), sin(el), cos(az) * cos(el)], -1) * (r[..., None] if np.ndim(r) else r)
def turned(pr, cols, n=16, **k):
    """like lathe, with one clear colour for each step of the outline"""
    a = np.arange(n + 1) / n * 2 * pi; k.setdefault('sharp', 48); return clean(cells([np.stack([cos(a) * r, a * 0 + y, sin(a) * r], 1) for r, y in pr], A([list(c) for c in cols], float)[:, None], None, mat='plain', **k))
def helm(r, c, ear, ang, low, color, trim, w=.09, dots=230, sq=(1, 1, 1), m_=60, **kw):
    """a round shell over the head (radius r round c), open below the line low(azimuth) in degrees, with holes for the ears (direction ear, half angle ang); w = how thick its padded borders are, trim their colour, sq = stretched. Returns shell and borders"""
    from scipy.spatial import ConvexHull
    c = A(c, float); E = [unit(A([s_ * ear[0], ear[1], ear[2]], float)) for s_ in (-1, 1)]; az = np.arange(1441) / 4 - 180; L = ball_(az, low(az), 1.0); d = np.concatenate([[0], np.cumsum(np.linalg.norm(L[1:] - L[:-1], axis=1))]); L = unit(np.stack([np.interp(np.linspace(0, d[-1], m_ + 1), d, L[:, i]) for i in range(3)], 1)); t = np.arange(19) / 18 * 2 * pi; H = []
    for e in E: T = S.frame(e); H.append(e * cos(rad(ang)) + (T[:, 0] * cos(t)[:, None] + T[:, 1] * sin(t)[:, None]) * sin(rad(ang)))
    def inside(q, g=0.0): return (np.degrees(np.arcsin(np.clip(q[:, 1], -1, 1))) > low(np.degrees(np.arctan2(q[:, 0], q[:, 2])))) & np.all([np.degrees(np.arccos(np.clip(q @ e, -1, 1))) > ang for e in E], 0)
    i = np.arange(dots) + .5; ph = np.arccos(1 - 2 * i / dots); th = pi * (1 + 5 ** .5) * i; F_ = np.stack([cos(th) * sin(ph), cos(ph), sin(th) * sin(ph)], 1); B = np.concatenate([L[:-1]] + [h[:-1] for h in H]); F_ = F_[np.min(np.linalg.norm(F_[:, None] - B[None], axis=2), 1) > .12]; q = np.concatenate([B, F_]); f = ConvexHull(q).simplices; n = np.cross(q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]]); f = np.where((np.sum(n * q[f].mean(1), 1) > 0)[:, None], f, f[:, ::-1]); f = f[inside(unit(q[f].mean(1)))]
    m = Mesh(c + q * r, f, (1, 1, 1), nn=q, **kw); m.c = np.clip(color(m.v, m.nn), 0, 1).astype(F); o = [clean(m), clean(tube(c + L * r, w, trim, 5, caps=False, gloss=.4, sharp=80))] + [clean(tube(c + h * r, w, trim, 5, caps=False, gloss=.4, sharp=80)) for h in H]; return o
def squash(o, c, sq): m = join(*o).move(*(-A(c))).scale(*sq); return m.move(*c)
def pad(c, r, az, el, a, b, h, col, edge, n=20, p=2.6, gloss=.5):
    """a soft leather cushion on a ball: middle (az, el), half as wide a and as high b (degrees), h = how thick"""
    t = np.arange(n) / n * 2 * pi; u = np.stack([np.sign(cos(t)) * np.abs(cos(t)) ** (2 / p) * a, np.sign(sin(t)) * np.abs(sin(t)) ** (2 / p) * b], 1); P = []; 
    for k, hh in ((1.0, -.02), (1.0, h * .45), (.90, h * .85), (.62, h), (0, h * 1.08)): e = el + u[:, 1] * k; q = ball_(az + u[:, 0] * k / np.maximum(cos(rad(e)), .4), e, r + hh, c); P.append(np.concatenate([q, q[:1]]))
    C = A([edge * .8, edge, col, col, col])[:, None] * np.ones((1, n + 1, 1)); return clean(sheet(np.stack(P), np.clip(C, 0, 1), flip=True, sharp=80, gloss=gloss))
# ---------- the little detective
TW, TB, TD, LE0, LE1 = V(.86, .75, .55), V(.55, .37, .22), V(.27, .15, .10), V(.36, .15, .09), V(.62, .29, .15)
def visor(f0, L, drop, wide=62, n=13):
    """a peak of the cap that looks along the angle f0 (90 = forward)"""
    s_ = np.linspace(-1, 1, n); f = rad(f0 + s_ * wide); k = (1 - np.abs(s_) ** 2.6) ** .6; e = np.stack([cos(f), f * 0, sin(f) * 1.10], 1); q = lambda t, up: e * (.635 + L * k * t)[:, None] + UP * (.835 - drop * (t * k) ** 1.6 + .10 * s_ ** 2 * t * k + up)[:, None]; P = [q(0, 0 * f + .02), q(.34, .02 * k), q(.68, .02 * k), q(1, .015 * k), q(1.05, -.012 * k), q(1, -.04 * k), q(.4, -.035 * k), q(0, 0 * f - .02)][::-1]; C = check(7, n - 1, TW, TB, TD, 3, (0, 1)); C[2:4] = LE1; C[:2] = TB * .8; m = cells(P, C, sharp=60); return m
def deerstalker():
    n = 24; a = np.arange(n + 1) / n * 2 * pi; pr = line([(.635, .765), (.665, .90), (.655, 1.04), (.585, 1.19), (.44, 1.305), (.24, 1.365), (0, 1.38)], 10); pr[-1, 0] = 0; sq = 1 + .022 * np.cos(8 * a); P = [np.stack([cos(a) * r * sq, a * 0 + y, sin(a) * r * 1.10 * sq], 1) for r, y in pr]; o = [cells(P, check(9, n, TW, TB, TD, 3, (1, 0)), 1 - .10 * (.5 - .5 * np.cos(8 * a)))[None] if 0 else cells(P, check(9, n, TW, TB, TD, 3, (1, 0)), (1 - .12 * (.5 - .5 * np.cos(8 * a)))[None])]
    o += [visor(90, .47, .20), visor(-90, .47, .26)]; bd = clean(lathe([(.655, .815), (.684, .83), (.690, .885), (.672, .90)], LE1, n, sharp=70, gloss=.4)); bd.v[:, 2] *= 1.10; o.append(bd)
    for s_ in (-1, 1):                                                                     # the ear flaps are turned up and tied together on top
        t = np.linspace(0, 1, 9); f = rad(np.linspace(-1, 1, 7)); w = 44 * (1 - .10 * t) * np.sqrt(np.clip(1 - np.clip((t - .55) / .47, 0, 1) ** 2, 0, 1)) * np.sqrt(np.clip(.62 + t * 2, 0, 1)); y = np.linspace(.84, 1.375, 9); rr = np.interp(y, pr[:, 1], pr[:, 0]) + .045 + .035 * sin(pi * t) + .03 * t; X = np.linspace(-1, 1, 9); P = []
        for i in range(9): g = rad(w[i] * X); edge = np.array([-.045, 0, 0, 0, 0, 0, 0, 0, -.045]); P.append(np.stack([cos(g) * (rr[i] + edge), g * 0 + y[i], sin(g) * (rr[i] + edge) * 1.10 * s_], 1) * V(s_, 1, 1))
        C = check(8, 8, TW * 1.03, TB, TD, 3, (0, 1)); C[:, [0, 7]] = LE1; C[-1:] = LE1; o.append(cells(P, C, sharp=70))
    b = bow_(.31, .25, .13, 9, LE0, V(.80, .38, .20), small=0, kn=.065).turn(-62, 0, 0).move(0, 1.465, -.05); o.append(b)
    for s_ in (-1, 1): o.append(ribbon([(s_ * .03, 1.44, -.06), (s_ * .12, 1.43, -.20), (s_ * .20, 1.35, -.37), (s_ * .25, 1.20, -.54)], (1, 0, .2 * s_), [.035, .055, .065, .07], LE0, V(.80, .38, .20)))
    m = join(*o); m.glow += .06; return wear(m.turn(-3, 0, 4))
def checktie():
    n = 32; a = np.arange(n + 1) / n * 2 * pi; W0, W1 = V(.80, .82, .88), V(.985, .98, .96); m = clean(lathe([(1.0, -.13), (1.085, -.15), (1.115, -.02), (1.075, .12), (1.0, .15)], W1, n, sharp=80)); m.c = np.repeat(A([W0, W0 * 1.05, W1, W1, W0]), n + 1, 0).astype(F); o = [m]
    for s_ in (-1, 1):                                                                     # the two points of a shirt collar
        P = []
        for t in np.linspace(0, 1, 5): f = np.linspace(.04 + .10 * t, 1.0 - .50 * t, 6) * s_; r = 1.125 + .09 * t; P.append(np.stack([sin(f) * r, f * 0 + .125 - .43 * t * (1 - .30 * np.linspace(0, 1, 6)), cos(f) * r], 1))
        g = sheet(P, W1, flip=s_ > 0, sharp=70); g.c = np.clip(g.c * (1 - .10 * (g.v[:, 1:2] < -.15)), 0, 1); o.append(clean(g))
    RD = V(.80, .20, .13); base = lambda h, k: panel(h, lambda f, q: check(k - 1, 4, V(1.0, .86, .62), V(.86, .34, .20), V(.46, .13, .10), 2)[(f % ((k - 1) * 4)) // 4, f % 4]); L = []
    for q, z, r in ((1.0, 0, 4), (.80, -.13, 12)): k = 13 if q == 1 else 11; h = base(bowloop(.66 * q, .56 * q, .30, n=k, c0=(.80, .80, .80), c1=(1, 1, 1)), k); h.set(mat='cloth'); h = h.turn(-90, 0, 0).turn(0, 0, r).move(0, 0, z); L += [h, mirror(h)]
    kn = clean(blob((.135, .165, .125), RD, (0, 0, .03), 1, gloss=.25)); b = join(*L, kn).turn(14, 0, 0).move(0, -.11, 1.34); o.append(b); bt = [clean(dot(.05, LE1, (sin(f) * 1.11, -.01, cos(f) * 1.11), (sin(f), 0, cos(f)), 8, .7, .5)) for f in (pi,)]; m = join(*o, *bt); m.glow += .07; return wear(m)
def drape(z0, z1, top, r=1.12, nc=20, nr=12, flare=.05, folds=9, amp=.045, h=0.0, cut=.20):
    """cloth over the back: returns G(u -1..1, v 0..1) and the points"""
    def G(u, v, up=0.0): f = u * rad(top[0] + (top[1] - top[0]) * v); q = r + flare * v ** 2.5 + amp * cos(u * folds + pi) * v ** 1.2 + h + up; return np.stack([sin(f) * q, -1 + cos(f) * q, z0 + (z1 - z0) * v + cut * v * np.abs(u) ** 4], -1)
    uu, vv = np.meshgrid(np.linspace(-1, 1, nc + 1), np.linspace(0, 1, nr + 1)); return G, G(uu, vv), uu, vv
def hem(p, w, c, n=5): return clean(tube(p, w, c, n=n, caps=True, gloss=.35, sharp=80))
def capelet():
    o = []; sw = lambda z0, k: (lambda v: k * np.clip((z0 - v[:, 2]) / 1.9, 0, 1) ** 2)
    for z0, z1, top, nc, nr, h, ph in ((.50, -1.38, (62, 84), 21, 12, 0, 0), (.58, -.52, (60, 74), 18, 7, .055, 1)):
        G, P, uu, vv = drape(z0, z1, top, nc=nc, nr=nr, h=h, folds=9.4 if ph else 8.6); tone = 1 - .24 * (.5 - .5 * cos(uu * (9.4 if ph else 8.6) + pi)) * np.clip(vv * 1.6, 0, 1); m = cells(P, check(nr, nc, TW, TB, TD, 3, (1, 1)), tone, True, sharp=80); m.leaf += .2; o.append(m.swayby(sw(.4, .26))); u = np.linspace(-1, 1, 19); e = np.concatenate([G(np.full(5, -1.0), np.linspace(.0, .8, 5)), G(u, np.ones(19)), G(np.full(5, 1.0), np.linspace(.8, 0, 5))]); o.append(hem(e, .036, LE1).swayby(sw(.4, .26)))
    g = arc(-64, 64, 13, 1.17, .60); col = pipe(g + A([[0, 0, .02]]), [.10] * 13, 7, 13, LE0 * 1.1, LE1, gloss=.35); o.append(clean(col)); mt = metal(GOLD, .72)
    for s_ in (-1, 1): b = clean(blob((.10, .10, .08), GOLD, tuple(arc(66 * s_, 66 * s_, 1, 1.19, .62)[0]), 1, gloss=.95)).paint(mt); b.glow += .12; o.append(b)
    # a big magnifying glass, tucked into a leather sheath
    n = 20; q = np.arange(n + 1) / n * 2 * pi; rim = clean(tube(np.stack([cos(q) * .46, sin(q) * .46, q * 0], 1), .075, n=6, caps=False, gloss=.95)).paint(mt); rim.glow += .12; sh = lambda v, n: mix(np.broadcast_to(V(.36, .70, .86), v.shape), V(.90, .98, 1.0), smooth(-.25, .42, v[:, 1] * .8 + v[:, 0] * .5)); gl = both(clean(lathe([(.45, .0), (.30, .050), (0, .075)], (.62, .86, .95), n, sharp=80, gloss=1.0)).turn(90, 0, 0)).paint(sh); gl.glow += .22; st = []
    for x, w, l in ((-.02, .045, .24), (.10, .02, .17)): st.append(clean(sheet(A([[(x - .10 + t * .20 + y * .8, .12 - x * .5 + (t - .5) * l * 1.6 - y * .5, -.082) for y in (-w, w)] for t in (0, 1)]), (.98, 1, 1), flip=True, gloss=1)))
    for x in st: x.glow += .4
    hd = lathe([(.11, -.98), (.115, -.80), (.085, -.66), (.060, -.61), (.085, -.59), (.085, -.53), (.055, -.49)], LE1, 9, sharp=60, gloss=.7).paint(lambda v, n: np.where(v[:, 1:2] > -.63, mt(v, n), np.broadcast_to(V(.50, .17, .10), v.shape))); mg = join(rim, gl, clean(hd), *st).turn(0, 0, -14).turn(-8, 0, 0).move(.10, 1.06, -.50); o.append(mg)
    ho = rcube(.46, .56, .26, .10, 1, LE1, gloss=.4).paint(lambda v, n: mix(np.broadcast_to(LE0, v.shape), LE1 * 1.05, smooth(.05, .5, v[:, 1]))); fp = clean(band([(0, .30, -.150), (0, .52, -.155), (0, .60, -.06), (0, .60, .08)], (1, 0, 0), [.10, .19, .24, .24], LE0 * 1.2, LE1 * 1.15, .01, edge=.03, gloss=.4)); bt = clean(blob((.05, .05, .03), GOLD, (0, .36, -.175), 0, gloss=.95)).paint(mt); o.append(join(clean(ho), fp, bt).turn(-6, 0, -8).move(0, -.02, -.42)); lp = girth(-.42, .07, LE0, LE1, f=66, r=1.255, n=11); o.append(lp)
    m = join(*o); m.glow += .06; return wear(m)
# ---------- the phantom thief
def mask():
    BK0, BK1 = V(.065, .055, .075), V(.125, .105, .145); mt = metal(GOLD, .72); surf = lambda x, y: 1.02 - .60 * np.abs(x) ** 1.0 - .10 * np.clip(np.abs(x) - 1.2, 0, 9) ** 2 + .16 * exp_(x) - .10 * y * (y > 0); o = []; n = 26
    ol = loop2(A([(0, .30), (.42, .52), (1.0, .74), (1.60, .80), (2.22, 1.02), (2.16, .50), (1.98, .02), (1.66, -.42), (1.15, -.64), (.62, -.56), (.26, -.18), (0, -.06)]), 400); th = np.arange(n) / n * 2 * pi; d = ol - A([1.0, .0]); an = np.arctan2(d[:, 1], d[:, 0]) % (2 * pi); k = np.argsort(an); L = np.interp(th, an[k], np.hypot(*d[k].T), period=2 * pi); u = np.stack([cos(th), sin(th)], 1); hole = u * A([.60, .50]) * (1 + .10 * cos(2 * (th - .5)))[:, None]; out = u * L[:, None]; z = lambda q, h: np.concatenate([q + A([1.0, 0]), (surf(q[:, 0] + 1.0, q[:, 1]) + h)[:, None]], 1)
    for s_ in (1, -1):
        R_ = [z(out, -.05), z(out, .03), z(out * .72 + hole * .28, .10), z(out * .30 + hole * .70, .10), z(hole, .05), z(hole * .97, -.05)]; P = np.stack([np.concatenate([r, r[:1]]) for r in R_]); C = A([BK0, BK1, BK1 * .9, BK1 * 1.1, BK1 * 1.5, BK0])[:, None] * np.ones((1, n + 1, 1)); m = clean(sheet(P, C, flip=True, sharp=70, gloss=.55)); t = np.concatenate([z(out, .035), z(out, .035)[:1]]); e = clean(tube(t, .030, n=4, caps=False, gloss=.95)).paint(mt); e.glow += .15; m = join(m, e); o.append(m if s_ > 0 else mirror(m))
    f = rad(np.linspace(68, 180, 9)); 
    for s_ in (-1, 1): p = np.stack([s_ * sin(f) * 2.42, .52 + .16 * (1 - cos(f + pi)) * 0 + 0 * f + .10 * (f - f[0]), -1.55 + cos(f) * 2.32], 1); g = clean(band(p, UP, [.24] + [.17] * 7 + [.12], BK0, BK1 * 1.2, .02, n=3, gloss=.5)); o.append(g if s_ > 0 else flipf(g))
    kn = (0, .72, -3.93); b = bow_(.95, .62, .34, 9, BK0 * 1.1, BK1 * 1.5, small=0, kn=.18).move(*kn); o.append(b)
    for s_ in (-1, 1): p = line([(s_ * .06, .70, -3.95), (s_ * .38, .50, -4.35), (s_ * .66, -.05, -4.75), (s_ * .92, -.75, -4.95), (s_ * 1.02, -1.45, -5.30)], 8); r = ribbon(p, (1, 0, .3 * s_), [.10, .20, .25, .27, .28, .29, .30, .30], BK0 * 1.1, BK1 * 1.5); o.append(r.swayby(lambda v: .25 * np.clip((-3.9 - v[:, 2]) / 1.4, 0, 1) ** 2))
    m = join(*o); m.glow += .04; return wear(m)
def exp_(x): return np.exp(-(np.asarray(x) / .45) ** 2)
def flipf(m): m = m.copy(); m.solid(); m.f = m.f[:, ::-1]; m.nn = -m.nn; return m
def longscarf():
    R0, R1 = V(.56, .03, .07), V(.93, .10, .13); n = 36; a = np.arange(n + 1) / n * 2 * pi; b = rad(np.linspace(-150, 130, 13)); P, C = [], []
    for i in range(n + 1): w = 1 + .12 * sin(3 * a[i] + 1); f = .062 * cos(b * 4 + a[i] * 1.0 + .8 * sin(a[i] * 2)); x = 1.13 + (.17 * w + f) * cos(b); P.append(np.stack([cos(a[i]) * x, .27 * w * sin(b) + .05 * sin(2 * a[i]) + f * .6 * sin(b) - .06, sin(a[i]) * x], 1)); C.append(mix(np.zeros((13, 3)) + R0, R1, np.clip(.52 + f * 8.5, 0, 1)))
    o = [clean(sheet(np.stack(P), np.stack(C), flip=True, sharp=80, gloss=.12))]; f0 = rad(-58); kn = clean(blob((.20, .26, .19), R1, (cos(f0) * 1.27, .02, sin(f0) * 1.27), 2, .10, 3, 4, gloss=.3)); o.append(kn.paint(lambda v, nn: mix(np.zeros_like(v) + R0, R1, smooth(-.7, .5, nn[:, 1]))))
    for i, (pts, w1) in enumerate((([(.72, .16, -1.08), (1.10, .40, -1.45), (1.48, .50, -2.0), (1.62, .28, -2.7), (1.72, .46, -3.4), (1.98, .30, -4.1), (2.06, .44, -4.75)], .36), ([(.76, .02, -1.02), (1.22, .02, -1.42), (1.62, -.10, -1.95), (1.92, -.30, -2.5), (1.98, -.20, -3.1), (2.22, -.42, -3.65)], .33))):
        m_ = 22 if i == 0 else 18; p = line(pts, m_); t = np.linspace(0, 1, m_); T = unit(np.gradient(p, axis=0)); S_ = unit(np.stack([.55 + 0 * t, .75 + .15 * sin(t * 7), 0 * t], 1)); S_ = unit(S_ - T * np.sum(S_ * T, 1)[:, None]); N = np.cross(S_, T); xs = np.linspace(-1, 1, 7); w = w1 * np.interp(t, [0, .12, .35, 1], [.35, .62, .92, 1.06]); P = [p + S_ * (w * x)[:, None] + N * (.055 * cos(x * 7 + 2.5 * t) * (1 - .4 * t))[:, None] for x in xs]; P = world(np.stack(P, 1)); tone = .76 + .24 * (.5 + .5 * cos(xs[None] * 7 + 2.5 * t[:, None])); C = np.zeros((m_ - 1, 6, 3)) + R1; C[-3] = V(1.0, .76, .28); C[-1] = V(1.0, .76, .28); g = cells(P, C, tone, True, mat='plain', gloss=.14, sharp=85); g.leaf += .35; o.append(clean(g).swayby(lambda v, q=len(o): .42 * np.clip((-v[:, 2] - 1.1) / 3.0, 0, 1) ** 1.6))
    m = join(*o); m.glow += .07; return wear(m)
def sack():
    V0, V1 = V(.24, .10, .42), V(.55, .28, .80); n = 26; a = np.arange(n + 1) / n * 2 * pi; pr = line([(0, -.10), (.42, -.10), (.72, .06), (.86, .34), (.80, .66), (.58, .92), (.36, 1.08), (.30, 1.17), (.40, 1.30), (.60, 1.42)], 17); pr[0, 0] = 0; ft = lambda y: smooth(.45, 1.12, y); P, C = [], []
    for r, y in pr: w = .13 * cos(9 * a + .5 * sin(2 * a)) * ft(y) + .045 * cos(4 * a + 1.3) * (1 - ft(y)); q = 1 + w * (1.0 if y < 1.25 else .8); P.append(np.stack([cos(a) * r * q * 1.05, y + .02 * cos(9 * a) * ft(y), sin(a) * r * q * .92], 1)); C.append(mix(np.zeros((n + 1, 3)) + V0, V1, np.clip(.30 + .35 * smooth(-.1, .8, y) + 2.4 * w, 0, 1)))
    b = sheet(np.stack(P), np.stack(C), 'cloth', 2.4, sharp=85); inn = [sheet(np.stack([np.stack([cos(a) * r, a * 0 + y, sin(a) * r * .92], 1) for r, y in ((.60, 1.42), (.33, 1.24), (0, 1.22))]), V(.36, .16, .56), 'cloth', 2)]; inn[0].v[:n + 1] = P[-1]; o = [b, *inn]; mt = metal(GOLD, .72)
    o += [ropy(clean(tube([(cos(t) * .355, 1.13 + .02 * sin(t), sin(t) * .33) for t in np.arange(15) / 14 * 2 * pi], .062, n=6, caps=False))), clean(blob((.10, .10, .08), GOLD, (.14, 1.12, -.36), 1))]
    for s_ in (-1, 1): p = [(.14, 1.12, -.36), (.14 + .14 * s_, 1.02, -.50), (.14 + .20 * s_, .84, -.66), (.14 + .22 * s_, .66, -.78)]; o.append(clean(tube(line(p, 5), .036, GOLD, 5))); o.append(clean(lathe([(.03, .0), (.055, -.04), (.07, -.17), (0, -.18)], GOLD, 7)).move(*p[-1]))
    for q in o[2:]: q.solid(); q.c = np.clip(mix(np.zeros_like(q.c) + V(.80, .50, .12), V(1.0, .82, .38), smooth(-.4, .8, q.nn[:, 1])), 0, 1).astype(F); q.glow += .1
    G = [(.33, (.20, .78, .95), (-.04, 1.60, -.04), (-.15, .85, -.55), 8), (.22, (.95, .10, .22), (.34, 1.46, -.16), (.6, .8, -.5), 7), (.21, (.10, .75, .35), (-.38, 1.45, -.06), (-.7, .8, -.3), 6), (.17, (1.0, .70, .12), (.12, 1.44, -.36), (.1, .7, -.8), 6), (.17, (.95, .45, .85), (-.20, 1.44, .30), (-.2, .9, .5), 6), (.19, (.95, .16, .25), (.24, 1.50, .24), (.5, .8, .6), 7)]
    o += [gemstone(*g[:4], k=g[4]) for g in G] + [coin(.17, (-.24, 1.43, -.36), (-.3, .8, -.6)), coin(.16, (.44, 1.42, .12), (.7, .7, .1))]
    dm = [(0, .26), (.22, .08), (0, -.24), (-.22, .08)]; em = clean(rings([(loop2(A(dm, float), 16) * q, z) for q, z in ((1, 0), (.94, .03), (.72, .03), (.68, .015))], [GOLD, GOLD1, GOLD1, V(.45, .20, .68)], (.02, V(.45, .20, .68)), sharp=60, gloss=.6)); em.glow += .12; em = em.scale(1.25).turn(0, 180, 0).turn(-6, 0, 0).move(0, .40, -.845); o.append(em)
    m = join(*o).turn(-7, 0, 0).move(0, .02, -.22); m = join(m, girth(.12, .09, LE0, LE1), girth(-.55, .09, LE0, LE1)); m.glow += .06; return wear(m)
PROPS = dict(fox_deerstalker=deerstalker, fox_checktie=checktie, fox_capelet=capelet, fox_mask=mask, fox_longscarf=longscarf, fox_sack=sack)
