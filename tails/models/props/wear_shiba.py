"""Clothes that only the shiba has: the summer festival and the little samurai. Helpers are in wear_pig.py."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wear_pig import *
from wear_pig import _tubeout
K = 'shiba'; RED, RED1, WHITE, INDIGO = V(.86, .13, .10), V(.97, .26, .18), V(.99, .975, .94), V(.13, .19, .50); NAVY, NAVY1 = V(.085, .10, .18), V(.17, .21, .36)
wrapd = lambda a: np.abs((a + 180) % 360 - 180)
# ---------- summer festival
def hachi():
    n = 72; az = np.linspace(0, 360, n + 1); d = wrapd(az); el = 31 - 5 * smooth(0, 80, d) + 24 * smooth(100, 178, d); p = head(K, az[None], el[None], .015, 4, fur=.35)[0]; p[-1] = p[0]
    for _ in range(4): q = (np.roll(p[:-1], 1, 0) + 2 * p[:-1] + np.roll(p[:-1], -1, 0)) / 4; p = np.concatenate([q, q[:1]])
    o = [twine(p, .140, [WHITE, RED1, WHITE], turns=13, n=9)]; B = p[n // 2]
    kn = clean(blob((.19, .17, .15), WHITE, tuple(B + A([0, .03, -.03])), 2, .07, 3, 3)); wrap_ = clean(tube([B + A([-.02, .20, .02]), B + A([.0, .16, -.13]), B + A([.02, .02, -.18]), B + A([.0, -.12, -.10])], .075, RED1, 6)); o += [kn, wrap_]
    for s_ in (-1, 1):                                                                     # two stiff ends stand up like a second pair of ears
        q = line([B + A([s_ * .06, .06, -.02]), B + A([s_ * .26, .22, -.08]), B + A([s_ * .44, .46, -.07]), B + A([s_ * .54, .74, -.0])], 7); w = A([.07, .13, .17, .19, .19, .17, .15]); g = band(q, unit(A([.75, -.45 * s_, .1 * s_])), w, WHITE * .92, WHITE, .05, n=5); g = panel(g, lambda f, m: np.where(np.isin((f % 24) // 4, (4,))[:, None], RED1, V(1, 1, 1))); o.append(clean(outward(g, B)))
    # a paper windmill is stuck behind the band
    a0 = p[int(n * 238 / 360)]; c = a0 + A([-.26, 1.02, -.06]); o.append(clean(pipe([a0 + A([.04, -.12, .0]), a0 + A([-.08, .4, .0]), c + A([0, -.02, .04])], [.030, .030, .026], 6, 5, (.80, .62, .30), (.93, .80, .46), gloss=.3))); wm = []
    for i, (c0, c1) in enumerate(((RED1, V(1, .62, .50)), (V(1.0, .74, .16), V(1, .90, .55)), (V(.16, .52, .84), V(.62, .84, 1.0)), (V(.98, .97, .94), V(1.0, .70, .76)))):
        R0 = .50; e = lambda x, y, z: A([x * R0, y * R0, z * R0]); pts = [e(0, 0, .02), e(.05, 1, .02), e(1, 1, .02), e(1.02, .50, .16), e(.62, .10, .34), e(.0, .0, .30)]; m = clean(Mesh([pts[0], pts[1], pts[2], pts[0], pts[2], pts[3], pts[0], pts[3], pts[4]], [(0, 1, 2), (3, 4, 5), (6, 7, 8)], c0, sharp=20)); f = clean(Mesh([pts[2], pts[3], pts[4], pts[2], pts[4], pts[5]], [(0, 1, 2), (3, 4, 5)], c1, sharp=20)); q = join(m, f); q.leaf += .25; wm.append(q.turn(0, 0, 90 * i))
    wm.append(knob(.075, (0, 0, .17), c=GOLD, n=1)); w = join(*wm).turn(0, 180, 14).turn(-8, 14, 0); o.append(w.move(*c)); m = join(*o); m.glow += .08; return wear(m)
def rope():
    S0, S1 = V(.72, .47, .20), V(.98, .77, .42); n = 60; a = np.linspace(0, 2 * pi, n + 1); th = .150 + .055 * (.5 + .5 * cos(a)) ** 2; p = np.stack([sin(a) * (1.10 + th * .55), -.03 - .10 * (.5 + .5 * cos(a)), cos(a) * (1.10 + th * .55)], 1); o = [twine(p, th, [S1, S1 * .93, S1 * .97], turns=11, n=9, depth=.24, dark=.50)]; f = p[0]
    for g in (52, -52, 128, -128): q = rad(g); c = A([np.interp(q % (2 * pi), a, p[:, j]) for j in range(3)]); t = unit(A([cos(q), 0, -sin(q)])); r_ = np.interp(q % (2 * pi), a, th) * 1.17; X = A([sin(q), 0, cos(q)]); b = np.linspace(0, 2 * pi, 11); o.append(clean(_tubeout(sheet(np.stack([c + t * e + (X * cos(b)[:, None] + UP * sin(b)[:, None]) * r_ for e in (-.055, .055)]), RED1, sharp=80, gloss=.3), c[None])))
    lp = np.linspace(0, 2 * pi, 17)                                                        # the big knot on the chest: two loops and two brushes of straw
    for s_ in (-1, 1): L = f + np.stack([s_ * (.04 + .20 * (1 - cos(lp))), .02 + .17 * sin(lp) + .05 * (1 - cos(lp)), .13 + .05 * sin(lp * .5)], 1); o.append(twine(L, .082, [S1, S1 * .92], turns=6, n=6, depth=.24, dark=.5))
    o.append(clean(blob((.13, .15, .12), RED1, tuple(f + A([0, .0, .20])), 1)))
    for s_ in (-1, 1):
        q = line([f + A([s_ * .05, -.05, .16]), f + A([s_ * .16, -.26, .20]), f + A([s_ * .21, -.44, .17])], 9); o.append(twine(q, .080, [S1, S1 * .92], turns=1.6, n=6, closed=False, depth=.24, dark=.5)); T = unit(q[-1] - q[-2]); o.append(clean(blob((.095, .06, .095), RED1, tuple(q[-1]), 1))); r = R(5 + s_); k = 34; e = np.stack([r.normal(size=k), r.normal(size=k), r.normal(size=k)], 1) * .28; o.append(fluff(q[-1] + e * .16, T + e, .40, .055, S0, S1, wild=.05, seed=3, soft=.3)); o[-1].nn = unit(e + A([0, .1, .8]) + 1e-6).repeat(3, 0).astype(F)
    m = join(*o); m.glow += .07; return wear(m)
def swirl(r, k=3):
    """three commas chase each other: the sign on festival drums"""
    o = []
    for i in range(k):
        t = np.linspace(0, 1, 9); a = -t * 2.5; R_ = r * (.50 + .40 * t ** .8); w = r * .25 * (1 - t) ** .9 + .004; c = np.stack([cos(a) * R_, sin(a) * R_], 1); d = np.stack([cos(a), sin(a)], 1); hd = [c[0] + r * .25 * A([cos(x), sin(x)]) for x in np.linspace(pi, 0, 7)[1:-1]]; L = np.concatenate([(c + d * w[:, None]), (c - d * w[:, None])[::-1][1:], A(hd)]); g = np.concatenate([L, L[:1]]); area = np.sum(g[:-1, 0] * g[1:, 1] - g[1:, 0] * g[:-1, 1]); mid = [np.stack([c[j] + d[j] * w[j], c[j] - d[j] * w[j]]) for j in range(9)]; b = sheet(np.concatenate([np.stack(mid), np.zeros((2, 9)).T[..., None] + .0], 2), WHITE); fan = Mesh(np.concatenate([A([[*c[0], 0]]), np.concatenate([[c[0] + r * .25 * A([cos(x), sin(x)]) for x in np.linspace(pi, 0, 7)], np.zeros((7, 1))], 1)]), [(0, j + 1, j + 2) for j in range(6)], WHITE); m = join(b, fan); t3 = m.v[m.f]; bad = np.cross(t3[:, 1] - t3[:, 0], t3[:, 2] - t3[:, 0])[:, 2] < 0; m.f[bad] = m.f[bad][:, ::-1]; m.nn = np.zeros_like(m.v) + V(0, 0, 1); o.append(clean(m).turn(0, 0, 120 * i))
    return join(*o)
def happi():
    U = np.concatenate([[-1, -.945], np.linspace(-.88, .88, 21), [.945, 1]]); W = np.concatenate([np.linspace(0, .70, 8), [.76, .82, .88, .94, 1.0]]); u, w = np.meshgrid(U, W); z = .62 - 1.72 * w - .10 * np.abs(u) ** 3 * (1 - w); f = u * (112 - 12 * w); P = drape(K, f, z, .055, 3, 1.38); n_ = unit(P - A([0, -1.0, 0]) * 1 - A([0, 0, 1]) * P[..., 2:]); fo = (.5 + .5 * cos(u * 15)) * smooth(.35, 1, w); P = P + n_ * (.075 * smooth(.55, 1, w) + .050 * fo)[..., None] + UP * (.03 * smooth(.8, 1, w))[..., None]
    nc = len(U) - 1; nr = len(W) - 1; IN = INDIGO; t = .84 + .16 * fo + .05 * (1 - w); m = sheet(P, np.clip(np.repeat(t[..., None], 3, 2), 0, 1), 'cloth', 2.4, sharp=80)
    def col(f_, q):
        r, c = (f_ % (nr * nc)) // nc, (f_ % (nr * nc)) % nc; up = f_ < nr * nc; k = np.where((r >= nr - 2) & (((c + (r == nr - 1)) % 2) == 0), 1, 0); k = np.where(r == nr - 3, 2, k); k = np.where((c == 0) | (c == nc - 1), 2, k); return A([IN, WHITE, RED1])[k]
    m = outward(panel(m, col), (0, -1, -.3)); m.leaf += .12; o = [m]
    e = P[0] + n_[0] * .03; col_ = band(e, A([0, 0, 1.0]) + n_[0] * .55, .115, RED * .9, RED1, .035, edge=.02, n=5, mat='cloth', uvk=2.2); col_ = panel(col_, lambda f_, q: np.where(((f_ % (nc * 6)) % nc % 4 == 3)[:, None] if False else np.zeros((len(f_), 1), bool), WHITE, V(1, 1, 1))); o.append(outward(col_, (0, -1, .6)))
    dk = clean(join(rings([(circle(.50, 30), 0), (circle(.50, 30), .016), (circle(.415, 30), .018)], [WHITE] * 3), rings([(circle(.415, 30), .019), (circle(.2, 30), .021)], [RED1, RED1], (.022, RED1)))); sw = swirl(.36).move(0, 0, .034); o.append(lay(join(dk, sw), P, (.40, .5), .004))
    for s_ in (-1, 1):                                                                     # short wide sleeves
        c = A([s_ * .80, -.66, .20]); d = unit(A([s_ * .86, -.50, .10])); X = A([0, 0, 1.0]); Y = unit(np.cross(d, X)); b = np.linspace(0, 2 * pi, 15); G = [c + d * L + X * (cos(b) * r1)[:, None] + Y * (sin(b) * r2 * (1 + .06 * cos(3 * b)))[:, None] for L, r1, r2 in ((-.12, .32, .25), (.28, .38, .27), (.52, .43, .29), (.61, .445, .295), (.70, .455, .30), (.705, .40, .25), (.35, .35, .22))]; g = sheet(np.stack(G), (1, 1, 1), 'cloth', 2.4, sharp=70); g = panel(g, lambda f_, q: A([IN, IN, WHITE, RED1, RED1, IN * .5])[(f_ % (6 * 14)) // 14]); o.append(outward(g, c + d * .1))
    m = join(*o); m.swayby(lambda v: .16 * np.clip((-v[:, 2] - .3) / .8, 0, 1) ** 2); m.glow += .07; return wear(m)
# ---------- the little samurai
def lame(T, B, seed=0, gold=True, base=NAVY1):
    """one plate of armour between the lines T (top) and B (lower edge): red silk lacing above, black lacquer below, a gold rim"""
    n = len(T); w = B - T; N = normals(np.stack([T, (T + B) / 2, B])); bul = N[1] * np.sign(np.sum(N[1] * (B - B.mean(0)), 1, keepdims=True)); G = np.stack([T, T + w * .30 + bul * .035, T + w * .62 + bul * .045, T + w * .86 + bul * .030, B + bul * .012, B - bul * .02 - w * .02]); nc = n - 1; m = clean(sheet(G, (1, 1, 1), sharp=55, gloss=.75))
    m = panel(m, lambda f, q: np.where(((f % (5 * nc)) // nc < 2)[:, None], np.where(((f % nc) % 2 == 0)[:, None], RED1, RED * .72), np.where(((f % (5 * nc)) // nc >= 3)[:, None], GOLD if gold else base, base))); lac = np.all(np.abs(m.c - RED1) < .02, 1) | np.all(np.abs(m.c - RED * .72) < .02, 1); m.gloss[lac] = .12; m.glow[~lac] += .05; return m
def kabuto():
    n = 64; az = np.linspace(0, 360, n + 1); d = wrapd(az); low = 33 - 5 * smooth(30, 80, d) + 22 * smooth(105, 170, d); E = A([0, .10, .26, .46, .66, .84, .96]); el = low[None] + (90 - low[None]) * E[:, None]; P = head(K, az[None], el, .075, 5); P[:, -1] = P[:, 0]; k = np.arange(n + 1) % 4 == 0; P = P * (1 + .045 * k[None] * (E < .9)[:, None])[..., None]; C = np.where(k[None, :, None], V(.40, .32, .22), NAVY1 * .9) * np.ones(P.shape); C[-1] = GOLD; o = [clean(grid(P, C, sharp=65, gloss=.9))]
    top = P[-1].mean(0); o.append(clean(lathe([(.20, -.05), (.215, 0), (.17, .035), (.13, .04), (.12, .09), (.075, .12), (.05, .17), (.02, .21), (0, .22)], GOLD, 14, sharp=55, gloss=.95)).paint(BRASS).move(*top))
    e = P[0]; o.append(clean(_tubeout(tube(e * 1.02, .050, GOLD, 6, caps=False, gloss=.95, sharp=89), e)).paint(BRASS))
    # the peak over the brow
    i = np.r_[n - 13:n, 0:14]; t = np.linspace(-1, 1, 27); a, b = P[0][i] * 1.02, P[0][i] * (1.02 + .24 * (1 - t ** 2) ** .7)[:, None] - UP * (.10 * (1 - t ** 2))[:, None]; pk = clean(sheet(np.stack([a, (a + b) / 2 + UP * .035, b, b - UP * .035, a - UP * .04]), A([RED, RED1, GOLD, GOLD, RED * .5])[:, None] * np.ones((1, 27, 1)), sharp=50, gloss=.9)); o.append(pk)
    # neck guard: three plates that flare, high over the neck, lower at the sides
    g = np.linspace(66, 294, 41); dd = wrapd(g); bk = smooth(100, 165, dd); dr = np.stack([sin(rad(g)), g * 0, cos(rad(g))], 1)
    for j in range(3):
        rt = 1.02 + .155 * j - .10 * bk + .06 * bk * j; yt = .52 - .22 * j + bk * (.24 + .13 * j); T = dr * rt[:, None] + UP * yt[:, None]; B = dr * (rt + .20 + .08 * bk)[:, None] + UP * (yt - .29 + .10 * bk)[:, None]; o.append(lame(T, B, j))
    for s_ in (-1, 1):                                                                     # turned-back wings at its front ends
        q = line([(s_ * .98, .46, .42), (s_ * 1.12, .52, .58), (s_ * 1.30, .56, .52), (s_ * 1.38, .56, .32)], 7); w = A([.20, .23, .25, .26, .26, .25, .22]); m = clean(band(q, UP, w, GOLD, RED1, .02, edge=.02, n=5, gloss=.8)); o.append(m)
        t = np.linspace(0, 1, 12); c = line([(s_ * .05, .70, 1.00), (s_ * .36, .92, 1.02), (s_ * .62, 1.30, .98), (s_ * .66, 1.76, .88), (s_ * .50, 2.12, .78)], 12); w = .135 * (1 - t ** 6 * .55) * (.75 + .35 * sin(pi * t)); T_ = unit(np.gradient(c, axis=0)); S_ = unit(np.cross(T_, A([0, .25, 1]))); N = A([0, .2, 1.0]); ho = [c - S_ * w[:, None], c + N * .035, c + S_ * w[:, None], c - N * .035]; h = clean(sheet(np.stack(ho + ho[:1], 1), GOLD, gloss=.95, sharp=40)); h = _tubeout(h, c).paint(BRASS); h.glow += .10; o.append(h)
    ds = flat(circle(.20, 18), .07, GOLD, gloss=.95).paint(BRASS); pw = paw(.26, .03, RED1, n=(9, 6), gloss=.6).move(0, 0, .07); o.append(join(ds, pw).turn(-14, 0, 0).move(0, .76, 1.05))
    B = A([0, .90, -1.02]); q = [bowloop(.30, .20, .085, n=7, c0=RED, c1=RED1).turn(0, 0, r).move(0, 0, 0) for r in (12,)]; bw = join(q[0], mirror(q[0]), clean(blob((.075, .075, .07), RED1, (0, 0, 0), 1))).turn(-35, 0, 0).move(*B); o.append(bw); o += [tassel(B + A([s_ * .05, -.03, -.04]), (s_ * .35, -.45, -.65), .42, .075, RED, RED1, 7) for s_ in (-1, 1)]
    m = join(*o); m.glow += .06; return wear(m)
def gorget():
    o = []; n = 48; a = np.linspace(0, 2 * pi, n + 1); e = lambda r, y: np.stack([sin(a) * r, y + 0 * a, cos(a) * r], 1); pr = [(1.03, -.16), (1.10, -.17), (1.12, -.12), (1.10, .10), (1.12, .15), (1.08, .18), (1.02, .15)]; ring_ = clean(sheet(np.stack([e(r, y) for r, y in pr]), (1, 1, 1), sharp=50, gloss=.8)); ring_ = panel(ring_, lambda f, q: np.where(np.isin((f % (6 * n)) // n, (2,))[:, None], np.where(((f % n) % 2 == 0)[:, None], RED1, RED * .75), GOLD)); o.append(outward(ring_))
    g = np.linspace(-1, 1, 25)
    for j in range(3):
        f = rad(82 - 13 * j) * g; rt = 1.10 + .10 * j; yt = -.12 - .23 * j - .05 * (1 - g * g) * j; T = np.stack([sin(f) * rt, yt, cos(f) * rt], 1); B = np.stack([sin(f) * (rt + .13), yt - .30, cos(f) * (rt + .13)], 1); o.append(lame(T, B, j))
    c = A([0, -.02, 1.14]); q = bowloop(.27, .20, .09, n=7, c0=V(.86, .52, .10), c1=GOLD1).turn(0, 0, -8); o.append(join(q, mirror(q), clean(blob((.075, .08, .07), GOLD, (0, 0, 0), 1))).turn(0, 0, 0).move(*(c + A([0, 0, .05])))); o += [tassel(c + A([s_ * .05, -.04, .06]), (s_ * .28, -.85, .30), .50, .075, V(.86, .52, .10), GOLD1, 7, RED1) for s_ in (-1, 1)]
    m = join(*o); m.glow += .06; return wear(m)
def banner():
    o = [girth(K, .12, .075, c0=RED * .7, c1=RED1, seam=False), girth(K, -.62, .075, c0=RED * .7, c1=RED1, seam=False)]; g = np.linspace(-72, 72, 27)
    for j in range(3): z = .42 - .40 * j; T = drape(K, g[None], np.full((1, 27), z), .07 + .0 * j, 1, 1.4)[0]; B = drape(K, g[None], np.full((1, 27), z - .47), .10, 1, 1.4)[0]; d = drape(K, g[None], np.full((1, 27), z - .25), .10, 1, 1.4)[0]; m = lame(T, B, j); o.append(m)
    bx = clean(rcube(.62, .30, .34, .06, 1, NAVY1, gloss=.85)); bx.move(0, .06, -.10); o.append(bx); o.append(clean(rcube(.66, .06, .38, .025, 1, GOLD, gloss=.95)).paint(BRASS).move(0, .27, -.10)); pw = paw(.24, .02, GOLD, n=(9, 6), gloss=.8).turn(0, 180, 0).move(0, .19, -.272); o.append(pw)
    for s_, C0, C1 in ((-1, RED1, WHITE), (1, WHITE, RED1)):
        H = 2.05; pole = [clean(pipe([(0, 0, 0), (0, H * .5, 0), (0, H, 0)], [.040, .036, .032], 7, 7, NAVY1, NAVY1 * 1.1, gloss=.8)), knob(.075, (0, H + .05, 0), n=1), clean(pipe([(-s_ * .02, H - .07, 0), (s_ * .66, H - .07, 0)], [.028, .024], 6, 2, NAVY1, gloss=.8)), knob(.045, (s_ * .67, H - .07, 0), n=0)]; pole += [clean(lathe([(.045, y - .025), (.055, y), (.045, y + .025)], n=8, gloss=.95)).paint(BRASS) for y in (.35, H - .07)]
        x = np.linspace(0, 1, 9); y = np.concatenate([[0, .05], np.linspace(.10, .88, 9), [.94, 1.0]]); X, Y = np.meshgrid(x, y); Z = -.060 * sin(X * 5 + Y * 3.2) * (.25 + .75 * X) * np.minimum(1, Y * 4); P = np.stack([s_ * (.055 + .56 * X), H - .11 - 1.36 * Y, Z], -1); nc, nr = 8, len(y) - 1; cl = sheet(P, (1, 1, 1), 'cloth', 2.2, sharp=85); cl = panel(cl, lambda f, q: np.where(np.isin((f % (nc * nr)) // nc, (0, nr - 1, nr - 3))[:, None], C1, C0)); cl.leaf += .2
        bd = clean(rings([(circle(.205, 22), 0), (circle(.12, 22), .001)], [C1] * 2, (.001, C1))); pw = paw(.25, .012, C0 * .98, n=(9, 7), sink=.1, gloss=.2).move(0, 0, .010); bd = join(bd, pw); L = []
        for sd in (-1, 1):
            q = bd.copy(); q.turn(0, 180 if sd < 0 else 0, 0); cx, cy = .335, .46; qx = np.clip((s_ * q.v[:, 0] + cx - .055) / .56, 0, 1); qy = np.clip(cy - q.v[:, 1] / 1.36, 0, 1); zz = -.060 * sin(qx * 5 + qy * 3.2) * (.25 + .75 * qx) * np.minimum(1, qy * 4); q.v = np.stack([q.v[:, 0] + s_ * cx, H - .11 - 1.36 * cy + q.v[:, 1], q.v[:, 2] + zz + sd * .010], 1).astype(F); L.append(q)
        fl = join(cl, *L); fl.swayby(lambda v: .20 * np.clip(np.abs(v[:, 0]) / .6, 0, 1) ** 1.5 * np.clip((H - v[:, 1]) / 1.4, 0, 1) ** .7); lp = [clean(tube(np.stack([s_ * .005 + cos(b) * .055, 0 * b + yy, sin(b) * .055], 1), .014, C1, 4, caps=False)) for yy in (H - .35, H - .70, H - 1.05, H - 1.4) for b in [np.linspace(0, 2 * pi, 8)]]; o.append(join(*pole, fl, *lp).turn(-9, 0, -s_ * 19).move(s_ * .19, .16, -.10))
    m = join(*o); m.glow += .07; return wear(m)
PROPS = dict(shiba_hachi=hachi, shiba_rope=rope, shiba_happi=happi, shiba_kabuto=kabuto, shiba_gorget=gorget, shiba_banner=banner)
# ---------- the little builder
_SN, _SB = Body(K, .655, .262, .158, .59), Body(K, .640, -.02, .165)
def hardhat():
    Y0, Y1 = V(.93, .56, .02), V(1.0, .80, .10); c, r = A([0, 0, -.03]), 1.185; low = tilted(r, .27, .37); sh, L, H = casque(r, c, ((.73, .68, -.02), (.65, -.67, -.35), 29, 13.5), low, lambda v, nn: mix(np.broadcast_to(Y0, v.shape), Y1, smooth(-.3, .75, nn[:, 1])), 110, 32, gloss=.85); o = [sh]
    o += [clean(tube(h * 1.004, .040, V(.80, .47, .03), 3, caps=False, gloss=.5, sharp=89)) for h in H]
    q = unit((L - c) * [1, 0, 1]); up = unit(A([0, 1, -.37])); q = unit(q - up * (q @ up)[:, None]); pk = 1 - smooth(18, 74, np.abs(np.degrees(np.arctan2(q[:, 0], q[:, 2])))); w = (.135 + .235 * pk)[:, None]; dn = (.035 + .055 * pk)[:, None]; B = np.stack([L - q * .02 + up * .035, L + q * w * .55 + up * (.03 - dn * .25), L + q * w - up * dn, L + q * (w - .015) - up * (dn + .055), L - q * .03 - up * .045]); m = clean(sheet(B, A([Y0 * .85, Y1, Y1, Y0 * .9, Y0 * .55])[:, None] * np.ones((1, len(L), 1)), sharp=70, gloss=.85)).solid(); o.append(outward(m, (0, -3, 0)) if (m.nn[:len(L), 1]).mean() < 0 else m)
    el = np.linspace(43, 178, 12)                                                         # three ridges from the brow to the neck
    for x, w, h, a, b in ((0, .105, .085, 0, 12), (.255, .050, .050, 1, 11), (-.255, .050, .050, 1, 11)):
        e = el[a:b]; tp = smooth(0, .16, np.linspace(0, 1, len(e))) * smooth(1, .84, np.linspace(0, 1, len(e))); P = []
        for dx, dh in ((-w, -.012), (-w * .62, h), (w * .62, h), (w, -.012)): X = x + dx; rr = np.sqrt(r * r - X * X) + (dh * tp if dh > 0 else dh); P.append(np.stack([X + 0 * e, sin(rad(e)) * rr, cos(rad(e)) * rr], 1) + c)
        o.append(outward(clean(sheet(np.stack(P, 1), Y1 * V(1, 1.05, 1.6), sharp=50, gloss=.9)), c))
    lp = [clean(rcube(.30, .20, .10, .03, 1, V(.10, .10, .12), gloss=.4)), turned([(.165, .04), (.180, .15), (.180, .20), (.140, .205), (.125, .16)], [V(.13, .13, .15), V(.13, .13, .15), V(.86, .88, .92), V(.55, .57, .62)], 12, gloss=.9).turn(90, 0, 0), clean(dot(.130, V(1.0, .97, .74), (0, 0, .165), (0, 0, 1), 10, 1.0, .30))]; lp[-1].glow += .75; hd = join(*lp).turn(-26, 0, 0); o.append(hd.move(*(c + (r + .075) * A([0, sin(rad(47)), cos(rad(47))])))); m = join(*o); m.glow += .06; return wear(m)
def vest():
    O0, O1, LI, SI, DK = V(.93, .27, .02), V(1.0, .42, .05), V(.80, .96, .14), V(.86, .89, .93), V(.13, .13, .16); n = 36; az = np.linspace(-180, 180, n + 1); ys = A([.14, .085, -.09, -.215, -.255, -.395, -.435, -.575, -.625]); sag = .12 * smooth(70, 0, np.abs(az)); P = around(K, az[None], ys[:, None] - sag[None] * np.linspace(0, 1, 9)[:, None], A([.05, .075, .075, .08, .08, .08, .08, .085, .06])[:, None], 2); P[:, -1] = P[:, 0]; C = np.zeros((8, n, 3)) + O1; mid = (np.arange(n) + .5) * 10 - 180; C[:, np.abs(mid) > 172] = O1
    for i, c in ((0, LI), (3, LI), (4, SI), (5, LI), (7, LI)): C[i] = c
    v = np.isin(np.abs(mid), (45, 135)); C[1:4, v] = SI; C[2:3, v] = SI; e = np.isin(np.abs(mid), (35, 55, 125, 145)); C[1:3, e] = np.where(np.arange(n)[e][None, :, None] >= 0, O1, O1); m = face(cells(P, C, 1 , mat='cloth', uvk=2.4, sharp=80), (0, -.25, 0)); s_ = np.linalg.norm(m.c - SI, axis=1) < .02; m.gloss[s_] = 1.0; m.glow[s_] += .22; m.glow[~s_] += .10; o = [m]
    fr = around(K, A([[0.0]]), (ys - .12 * np.linspace(0, 1, 9))[:, None], .095, 0)[:, 0]; z = clean(sheet(np.stack([fr + A([x, 0, h]) for x, h in ((-.055, -.02), (0, .012), (.055, -.02))], 1), DK, gloss=.5, sharp=80)); o.append(face(z, (0, -.3, 0)))              # the zip with its puller
    tk = rcube(.32, .15, .09, .03, 1, DK, gloss=.6); o.append(clean(tk).turn(18, 0, 0).move(*(fr[5] * .5 + fr[4] * .5 + A([0, 0, .03]))))
    BL0, BL1 = V(.03, .20, .66), V(.10, .46, 1.0); a, b = _SN.out(P[0, n // 2 + 5] * [1.03, 1, 1.03]), _SN.out(P[0, n // 2 - 5] * [1.03, 1, 1.03]); lo = _SN.out(fr[6] + A([0, -.02, .10])); q = _SN.into(line([a, a * .45 + lo * .55 + A([.012, -.010, .012]), lo, b * .45 + lo * .55 + A([-.012, -.010, .012]), b], 11)); o.append(clean(tube(q, .026, V(.98, .97, .93), 3, caps=False, sharp=89)))
    w = [turned([(0, -.115), (.150, -.115), (.165, -.09), (.165, .09), (.150, .115), (0, .115)], [BL1, BL1, BL0 * .4 + BL1 * .6, BL1, BL1], 12, gloss=.9).turn(0, 0, 90), clean(box6(.215, .105, .30, BL0, BL1, gloss=.9)).move(0, .055, .24), clean(box6(.15, .012, .085, DK)).move(0, .156, .175), gilt(tube([(sin(x) * .06, .20 + cos(x) * .06, -.03) for x in np.linspace(0, 2 * pi, 8)], .018, V(.9, .92, .95), 3, caps=False, gloss=.95), V(.9, .92, .95))]; o.append(hang(join(*w).turn(0, 62, 0).scale(1.10), _SN, *(lo[1:] + A([-.034, .008])))); return wear(join(*o))
def toolbox():
    R0, R1, DK, YE, ST = V(.60, .03, .03), V(.93, .10, .07), V(.12, .12, .14), V(1.0, .78, .06), V(.86, .89, .94); W, D, z0 = 1.44, .68, -.12; y0, y1 = -.10, .62; o = []
    def loop_(w, d, y, k=.07): p = A([(w - k, d), (w, d - k), (w, -d + k), (w - k, -d), (-w + k, -d), (-w, -d + k), (-w, d - k), (-w + k, d)]); p = np.concatenate([p, p[:1]]); return np.stack([p[:, 0], p[:, 0] * 0 + y, p[:, 1] + z0], 1)
    b = cells(np.stack([loop_(W / 2 - .05, D / 2 - .04, y0), loop_(W / 2, D / 2, y1), loop_(W / 2 + .035, D / 2 + .035, y1 + .02), loop_(W / 2 + .035, D / 2 + .035, y1 + .09), loop_(W / 2 - .045, D / 2 - .045, y1 + .09), loop_(W / 2 - .07, D / 2 - .07, .22)]), A([R1, R1, R1 * V(1, 1.6, 1.6), R1 * V(1, 1.6, 1.6), R0 * .6])[:, None], None, mat='plain', gloss=.80, sharp=40); b = clean(b).solid(); b.f[:] = b.f if (b.nn[:8] * (b.v[:8] - A([0, .3, z0]))).sum() > 0 else b.f[:, ::-1]; b.nn = None; b.solid(); o.append(b)
    o.append(clean(Mesh(np.concatenate([loop_(W / 2 - .07, D / 2 - .07, .24)[:-1], [(0, .24, z0)]]), [((i + 1) % 8, i, 8) for i in range(8)], DK * .7)))
    for s_, x0, L_ in ((-1, 0, W - .16),):                                                # black and yellow stripes on the side of the runners
        N = 11; u = np.linspace(-L_ / 2, L_ / 2, N + 1); q = [np.stack([np.clip(u + d, -L_ / 2, L_ / 2), u * 0 + y, u * 0 + z0 - D / 2 - .012 + (y1 - y) * .045], 1) for d, y in ((-.05, .13), (.05, .32))]; m = cells(np.stack(q), np.where((np.arange(N) % 2 == 0)[None, :, None], YE, DK), None, mat='plain', gloss=.6); o.append(clean(face(m, (0, .2, 0))))
        for sx in (-1, 1): o.append(clean(box6(.13, .21, .05, ST, gloss=.95)).paint(STEEL).move(sx * .46, y1 - .10, z0 - D / 2 - .05)); m = cells(np.stack([[(sx * (W / 2 + .012 - (y1 - y) * .06), y, z0 + z) for z in np.linspace(-D / 2 + .08, D / 2 - .08, 6)] for y in (.13, .32)]), np.where((np.arange(5) % 2 == 0)[None, :, None], YE, DK), None, mat='plain', gloss=.6); o.append(clean(face(m, (0, .2, z0))))
    o.append(socle(K, W / 2 - .045, y0 + .02, z0 - D / 2 + .035, z0 + D / 2 - .035, R0 * .9, gloss=.5)); o.append(clean(tube([(-W / 2 - .02, .50, z0), (-W / 2 - .02, .98, z0), (-W / 2 + .14, 1.14, z0), (W / 2 - .14, 1.14, z0), (W / 2 + .02, .98, z0), (W / 2 + .02, .50, z0)], .048, ST, 5, caps=False, gloss=.9, sharp=60)).paint(STEEL)); o.append(clean(tube([(-.30, 1.14, z0), (.30, 1.14, z0)], .078, DK, 6, gloss=.4)))
    # the hammer
    WD0, WD1 = V(.66, .38, .14), V(.95, .68, .34); h = [pipe([(0, 0, 0), (0, .55, 0), (0, 1.25, 0)], [.060, .052, .062], 6, 4, WD0, WD1, gloss=.35), clean(box6(.20, .20, .17, ST, gloss=.95)).move(0, 1.16, 0), clean(lathe([(.075, 0), (.070, .10), (.115, .13), (.115, .23), (.09, .25), (0, .25)], ST, 8, sharp=45, gloss=.95)).turn(0, 0, 90).move(-.08, 1.265, 0)]
    for s_ in (-1, 1): h.append(clean(blade(line([(.09, 1.285, s_ * .035), (.24, 1.30, s_ * .055), (.36, 1.22, s_ * .075), (.42, 1.10, s_ * .085)], 5), .055, ST * .8, ST, up=(0, 1, 0), n=5, leaf=0, gloss=.95, prof=lambda t: 1 - .55 * t)))
    for x in h[1:]: x.paint(STEEL)
    o.append(join(*h).turn(6, 8, 13).move(-.40, .30, z0 + .10))
    # the wrench
    a = rad(np.linspace(38, 322, 9)); C_ = np.stack([np.stack([sin(a) * r_ , cos(a) * r_ * 1.0, a * 0 + z], 1) for r_, z in ((.10, .045), (.235, .045), (.235, -.045), (.10, -.045), (.10, .045))]); jw = clean(sheet(C_, ST, gloss=.95, sharp=40)).solid(); jw = face(jw, (0, -.17, 0)); wr = join(clean(box6(.135, 1.05, .06, ST * .92, gloss=.95)).move(0, -1.22, 0), jw).paint(STEEL); o.append(wr.turn(0, -14, 0).turn(-4, 0, -9).move(.02, 1.66, z0 + .14))
    # the folding ruler
    q = A([(0, .25, 0), (.10, 1.18, .0), (.36, .66, .05), (.52, 1.44, .10)]) + A([.16, 0, z0 - .10]); 
    for i in range(3):
        a_, b_ = q[i], q[i + 1]; L_ = np.linalg.norm(b_ - a_); m = [box6(.115, L_ + .08, .035, YE * V(1, .92, .6), V(1.0, .88, .22), gloss=.5).move(0, -.04, 0)] + [clean(sheet(A([[(-.055, y - .012, z), (0, y - .012, z)], [(-.055, y + .012, z), (0, y + .012, z)]]), DK)) for z in (-.022,) for y in np.linspace(.12, L_ - .08, int(L_ / .13))]; m[1:] = [face(x, (0, x.v[0, 1], 0)) for x in m[1:]]; m = join(*m); d = b_ - a_; o.append(m.turn(0, 0, np.degrees(np.arctan2(-d[0], d[1]))).move(*a_)); o.append(gilt(dot(.045, GOLD, b_ + A([0, 0, -.025]), (0, 0, -1), 6, .95), glow=.1)) if i < 2 else None
    # the spirit level
    GN = V(.05, .42, .82); lv = [clean(box6(.19, 1.12, .095, GN, GN * V(1, 1.3, 1.1), gloss=.7)), box6(.205, .05, .11, DK).move(0, 1.10, 0)]
    for y in (.52, .88): g = clean(face(sheet(A([[(x, y + d, z) for x in (-.075, .075)] for z, d in ((-.052, -.085), (-.062, 0), (-.052, .085))]), V(.62, 1.0, .20), sharp=80, gloss=1.0), (0, y, 0))); g.glow += .45; bb = dot(.034, V(.98, 1, .92), (.02, y + .01, -.066), (0, 0, -1), 6, 1.0); bb.glow += .5; lv += [g, clean(bb)]
    o.append(join(*lv).turn(0, 0, -24).turn(-3, 0, 0).move(.36, .30, z0 + .02)); o.append(strap(_SB, .455, -.040, 0, .036, YE, DK * 1.3, .036, 20, 5, gloss=.3)); m = join(*o); m.glow += .06; return wear(m)
PROPS.update(shiba_hardhat=hardhat, shiba_vest=vest, shiba_toolbox=toolbox)
