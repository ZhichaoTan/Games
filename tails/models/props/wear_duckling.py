"""What only the duckling wears: the rainy day (sou'wester, raincoat collar, open umbrella) and the sailor (cap with pompom, collar, lifebuoy)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
BRASS = V(.96, .70, .28); STEEL = V(.80, .84, .88); RUB = V(.10, .13, .17)
def evenly(p, k, a=0.0, b=1.0):
    """k places at even steps along a line, with their directions"""
    p = A(p, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(p[1:] - p[:-1], axis=1))]); t = np.linspace(a, b, k) * d[-1]; f = lambda s: np.stack([np.interp(s, d, p[:, i]) for i in range(3)], 1); e = d[-1] * .004; return f(t), unit(f(t + e) - f(t - e))
def stitch(p, N, k, l=.030, w=.011, c=(.97, .90, .74), up=.006, a=.02, b=.98):
    """a seam: k short threads along p on a surface that looks to N"""
    q, T = evenly(p, k, a, b); N = unit(np.zeros((k, 3)) + A(N, float)); S_ = unit(np.cross(N, T)); q = q + N * up; v = np.stack([q - T * l - S_ * w, q + T * l - S_ * w, q + T * l + S_ * w, q - T * l + S_ * w], 1).reshape(-1, 3); i = np.arange(k)[:, None] * 4; return clean(Mesh(v, np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]), c, nn=np.repeat(N, 4, 0)))
def girth(z, w, c, f=100, r=1.022, n=11, bulge=.010, **k):
    """a strap over the back from side to side"""
    g = np.radians(np.linspace(f, -f, n)); r = r - .22 * smooth(np.radians(62), np.radians(f), np.abs(g)); return clean(band(np.stack([sin(g) * r, -1 + cos(g) * r, g * 0 + z], 1), (0, 0, 1), w, V(*c) * .72, c, bulge, n=3, **k))
def bead(r, c, at, k=7, **q):
    f = np.radians([-90, -48, -2, 46, 90]); m = clean(lathe(list(zip(np.maximum(cos(f) * r, 0), sin(f) * r)), c, k, sharp=180, **q)); m.nn = unit(m.v).astype(F); return m.move(*at)
def buckle(w, h, at, ry=0, rx=0, c=BRASS):
    q = roundrect(w, h, min(w, h) * .22, 1); return clean(rings([(q, 0), (q * .95, .035), (q * .64, .035), (q * .60, .0)], [c] * 4, gloss=.95, sharp=50)).turn(rx, ry, 0).move(*at).paint(metal(c, .74))
YE, YD, YL = V(1.0, .70, .05), V(.90, .50, .02), V(1.0, .84, .24); BL = V(.10, .42, .72); NV, WH, RE = V(.09, .18, .42), V(.98, .97, .93), V(.92, .17, .16)
BACK, FITB = (.48, -.17, .18), (.545, -.09, .165, -.5)                                                                    # where the back's own space lies on the duckling (as in FIT): the straps are fitted to its body
def hoop(z, w, c, lean=0.0, n=22, **k):
    """a strap right round the body at z (in the animal's space); lean = how much further forward it runs below"""
    a = np.arange(n + 1) / n * 2 * pi; y0, z0, s_ = BACK; zz = z + lean * (1 - cos(a)) / 2; top = np.interp(zz, [-.25, -.20, -.15, -.12, -.05], [.462, .492, .532, .56, .60]) + .018; bot = np.interp(zz, [-.25, -.20, -.15, -.10, 0], [.232, .204, .189, .176, .161]) - .02; wd = np.interp(zz, [-.25, -.20, -.15, -.10], [.120, .160, .190, .205]); cy, ry = (top + bot) / 2, (top - bot) / 2; P = np.stack([sin(a) * wd / s_, (cy + ry * cos(a) - y0) / s_, (zz - z0) / s_], 1); return clean(band(P, (0, .12, 1), w, V(*c) * .72, c, .012, n=3, **k))
def onback(m):
    """from the upright space BACK, in which the pieces are built, to the leaning one of FIT"""
    m.solid(); m.v = ((m.v * BACK[2] + A([0, BACK[0] - FITB[0], BACK[1] - FITB[1]])) / FITB[2]).astype(F); return m.turn(-np.degrees(FITB[3]), 0, 0)
# ---------- rainy day
def rainhat():
    n = 30; a = np.arange(n + 1) / n * 2 * pi; back = .5 - .5 * sin(a); w = .34 + .30 * back ** 1.5; rg = lambda r, y: np.stack([cos(a) * r, y + a * 0, sin(a) * r], 1); seam = np.where(np.arange(n + 1) % 5 == 0, .985, 1.0); R0 = .72
    rows = [rg(R0 - .05, .70), rg(R0 - .01, .72)] + [np.stack([cos(a) * (R0 + w * t), .74 - .06 * t - .30 * t * t * (.35 + back) + .022 * sin(a * 5 + 1) * t - e, sin(a) * (R0 + w * t)], 1) for t, e in ((.35, .05), (.96, .035), (1.0, .01), (.97, -.012), (.70, -.015), (.35, -.012), (.04, -.02))] + [rg(R0 * .985, .84), rg(R0 * .97 * seam, 1.06), rg(R0 * .90 * seam, 1.26), rg(R0 * .74 * seam, 1.44), rg(R0 * .48 * seam, 1.57), rg(R0 * .20 * seam, 1.625), rg(0, 1.635)]
    cs = [BL * .7, BL * .8, BL * .9, BL, YL, YL, YE, YE, YD * 1.03, YE, YE, YE, YL, YL, YL, YL]; m = clean(sheet(np.stack(rows)[::-1], np.stack([np.zeros((n + 1, 3)) + c for c in cs])[::-1], gloss=.75, sharp=75)); o = [m]
    for i in range(6): p = np.stack(rows)[9:16, i * 5]; e = A([cos(a[i * 5]), .5, sin(a[i * 5])]); o.append(clean(band(p * 1.012, np.cross(e, A([0, 1, 0])), .020, YD * .9, YD, .006, n=3, gloss=.5)))
    for t in (.80, .62): q = np.stack([cos(a) * (R0 + w * t), .74 - .06 * t - .30 * t * t * (.35 + back) + .022 * sin(a * 5 + 1) * t + .016, sin(a) * (R0 + w * t)], 1); o.append(stitch(q, (0, 1, 0), 40, .030, .010, (1.0, .93, .62), up=.010))
    o.append(clean(lathe([(R0 * .985 + .012, .835), (R0 * .985 + .030, .85), (R0 * .975 + .030, .965), (R0 * .97 + .010, .98)], BL, n, gloss=.55, sharp=75))); o.append(bead(.085, BL * 1.15, (0, 1.66, 0), 8, gloss=.8))
    for f in (200, 340): x = np.radians(f + 90); 
    b = join(bow_(.27, .20, .12, 8, BL * .75, V(.32, .66, .92), small=0, kn=.055)).move(0, .92, -.80); o.append(b)
    m = join(*o); m.glow += .09; return wear(m.turn(-2, 0, 4).move(0, .07, 0))
def raincollar():
    n = 36; a = np.arange(n + 1) / n * 2 * pi; W = lambda v: 1.0 + v; o = []; flare = lambda t: .035 * sin(a * 9) * t
    gap = np.exp(-(np.minimum(a, 2 * pi - a) / .10) ** 2); ring = lambda r, y, t=0: np.stack([sin(a) * (r + flare(t)), y - .0 * a, cos(a) * (r + flare(t)) * (1 + .06 * t)], 1)
    rows = [ring(1.02, .10), ring(1.10, .20), ring(1.20, .16), ring(1.24, .02), ring(1.17, -.06), ring(1.30, -.24, .5), ring(1.46, -.50, 1.0), ring(1.57, -.72, 1.4), ring(1.575, -.77, 1.4), ring(1.52, -.755, 1.4), ring(1.28, -.36, .6), ring(1.06, -.08, .2)]; cs = [BL, BL, YE, YL, YD, YE, YE, YL, YD, BL * .8, BL, BL * .8]
    o.append(clean(sheet(np.stack(rows), np.stack([np.zeros((n + 1, 3)) + c for c in cs]), gloss=.72, sharp=48, flip=True)))
    q = ring(1.525, -.61, 1.25) ; o.append(stitch(q, (0, .5, 0), 46, .034, .011, (1.0, .95, .70), up=.0)) if False else None; o = [x for x in o if x is not None]
    nn = unit(np.stack([sin(a), a * 0 + .62, cos(a)], 1)); q = ring(1.535, -.64, 1.3); e_, T_ = evenly(q, 48); k = 48; N = unit(e_ * A([1, 0, 1]) / 1.5 + A([0, .62, 0])); S_ = unit(np.cross(N, T_)); c = e_ + N * .012; v = np.stack([c - T_ * .036 - S_ * .011, c + T_ * .036 - S_ * .011, c + T_ * .036 + S_ * .011, c - T_ * .036 + S_ * .011], 1).reshape(-1, 3); i = np.arange(k)[:, None] * 4; o.append(clean(Mesh(v, np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]), (1.0, .95, .70), nn=np.repeat(N, 4, 0))))
    pl = clean(band([(0, .02, 1.275), (0, -.10, 1.27), (0, -.30, 1.43), (0, -.52, 1.60), (0, -.76, 1.735)], (1, 0, 0), .115, YD, YL, .015, edge=.04, n=3, gloss=.7)); pl = pl if pl.nn is None or pl.nn[:, 2].mean() > 0 else pl; o.append(pl)
    WD = V(.62, .36, .18)
    for y, z in ((-.17, 1.40), (-.50, 1.655)):                                               # wooden toggles on cords
        o.append(clean(pipe([(-.15, y + .015, z), (0, y, z + .03), (.15, y - .015, z)], [.040, .062, .040], 7, 5, WD, V(.74, .46, .24), gloss=.5)));
        for s_ in (-1, 1): o.append(clean(pipe([(0, y, z + .05), (s_ * .16, y + .03, z + .02), (s_ * .30, y - .01, z - .035)], [.016] * 3, 4, 4, WH * .95))); o.append(clean(dot(.055, WH * .92, (s_ * .31, y - .01, z - .045), (s_ * .25, .4, 1), 6, .3, .4)))
    m = join(*o); m.swayby(lambda v: .05 * np.clip((-v[:, 1] - .3) / .5, 0, 1)); m.glow += .08; return wear(m)
def umbrella():
    TQ, T1, CR = V(.05, .58, .66), V(.16, .76, .80), V(1.0, .97, .88); G = 8; sub = 4; n = G * sub; a = np.arange(n + 1) / n * 2 * pi; Rr = 1.42; H = .86; o = []
    u = (np.arange(n + 1) % sub) / sub; dip = 4 * u * (1 - u)                                 # between the ribs the cloth sags inwards and its edge is a bow
    def ring(t, d=0.0): f = t * 1.28; r = Rr * sin(f) / sin(1.28) * (1 - .085 * dip * t ** 2); y = H * (cos(f) - cos(1.28)) / (1 - cos(1.28)) - .055 * dip * t + .13 * dip * t ** 6 + d; return np.stack([cos(a) * r, y, sin(a) * r], 1)
    ts = [0, .16, .36, .56, .76, .92, 1.0]
    for g in range(G):
        j = slice(g * sub, g * sub + sub + 1); c0, c1 = (TQ, T1) if g % 2 == 0 else (CR * .95, CR); P = np.stack([ring(t)[j] for t in ts]); C = np.stack([np.zeros((sub + 1, 3)) + mix(c1, c0, np.array(.75 * t)) for t in ts]); s_ = clean(sheet(P, C, gloss=.55, sharp=85)); s_.leaf += .35; o.append(s_)
        e = np.stack([ring(.93, .010)[j], ring(1.0, .008)[j]]); o.append(clean(sheet(e, V(1.0, .50, .16) if g % 2 == 0 else TQ, gloss=.5, sharp=85)))
        x = a[g * sub]; tip = ring(1.0)[g * sub]; d = A([cos(x), -.35, sin(x)]); o.append(bead(.050, V(1.0, .62, .14), tuple(tip + d * .03), 6, gloss=.8)); rb = [ring(t, -.02)[g * sub] for t in (.05, .5, 1.0)]; o.append(clean(pipe(rb, [.014] * 3, 3, 4, STEEL * .8, gloss=.8))); mid = ring(.55, -.03)[g * sub]; o.append(clean(pipe([(0, .02, 0), mid * .5 + A([0, .03, 0]), mid], [.012] * 3, 3, 3, STEEL * .8)))
    o.append(clean(lathe([(.10, H - .02), (.085, H + .035), (.035, H + .06), (.030, H + .22), (.045, H + .24), (0, H + .29)], V(1.0, .62, .14), 9, gloss=.8, sharp=60)))
    WD, W1 = V(.55, .29, .13), V(.78, .47, .22); o.append(clean(pipe([(0, .82, 0), (0, .0, 0), (0, -.9, 0), (0, -1.28, 0)], [.040, .040, .040, .042], 7, 6, STEEL, gloss=.8)).paint(metal(STEEL, .7, (.92, .96, 1.05)))); f = np.linspace(0, 1.12 * pi, 9); hk = np.concatenate([[(0, -1.10, 0), (0, -1.36, 0)], np.stack([f * 0, -1.50 - .20 * sin(f), -.20 + .20 * cos(f)], 1)]); o.append(clean(pipe(hk, [.062] * 9 + [.066, .058], 8, 15, WD, W1, gloss=.7))); o.append(clean(lathe([(.07, -1.13), (.075, -1.10), (.075, -1.04), (.05, -1.02)], BRASS, 9, gloss=.95)).paint(metal(BRASS, .74)))
    q = R(4)                                                                                 # rain drops that sit on the cloth
    for i in range(11): t = q.uniform(.25, .82); k = int(q.integers(0, n)); p = ring(t, .004)[k]; N = unit(A([p[0] * .75, .95, p[2] * .75])); d_ = clean(dot(q.uniform(.035, .055), (.80, .95, 1.0), p, N, 6, 1.0, .7)); d_.glow += .15; o.append(d_)
    m = join(*o); m.leaf = np.minimum(m.leaf, .4); m = m.scale(.98).turn(-20, 0, 0).turn(0, 0, 7).move(0, 1.80, -.62); m.swayby(lambda v: .035 * np.clip((v[:, 1] - .6) / 1.6, 0, 1))
    LT = V(.14, .40, .66); q_ = clean(rcube(.46, .52, .20, .07, 1, LT, gloss=.4)).turn(-24, 0, 0).move(0, -.06, -.12); tb = clean(lathe([(.085, 0), (.10, .02), (.10, .44), (.085, .46), (.06, .46)], BRASS, 10, gloss=.95, sharp=50)).paint(metal(BRASS, .74)).turn(-20, 0, 7).move(-.02, .02, -.10); g_ = [q_, tb, hoop(-.185, .075, LT, .06, gloss=.4)]
    m = join(m, *g_); m.glow += .08; return wear(onback(m))
# ---------- sailor
def sailorcap():
    n = 28; pr = [(.60, .70), (.70, .70), (.715, .72), (.725, .955), (.71, .98), (.76, 1.00), (.90, 1.06), (.965, 1.15), (.94, 1.23), (.80, 1.29), (.55, 1.32), (.26, 1.325), (0, 1.32)]; cs = [NV * .5, NV, NV, NV * 1.25, NV, WH * .82, WH * .92, WH, WH, WH, WH, WH * .99, WH]; m = lathe(pr, WH, n, 'cloth', sharp=62); m.uv *= 2.4; m.c = np.repeat(A(cs), n + 1, 0).astype(F); o = [m]
    a = np.arange(n + 1) / n * 2 * pi; o.append(clean(lathe([(.728, .795), (.740, .80), (.741, .835), (.730, .84)], WH, n, gloss=.2))); o.append(clean(lathe([(.728, .865), (.740, .87), (.741, .905), (.730, .91)], WH, n, gloss=.2))); T = 40; q = np.stack([cos(np.arange(T + 1) / T * 2 * pi) * .80, np.arange(T + 1) * 0 + 1.296, sin(np.arange(T + 1) / T * 2 * pi) * .80], 1); o.append(stitch(q, (0, 1, 0), 36, .034, .010, NV * 1.4, up=.012))
    pb, pf = pompom((0, 1.44, 0), .235, V(.78, .08, .10), V(1.0, .30, .24), 230, 3, .36, .46, .55); m = bake_ao(join(*o, pb), 40, .5, False)
    tl = []
    for s_ in (-1, 1): t = ribbon([(s_ * .06, .84, -.735), (s_ * .11, .74, -.84), (s_ * .17, .46, -.96), (s_ * .22, .10, -1.06), (s_ * .30, -.26, -1.22)], (1, 0, .25 * s_), [.06, .085, .095, .105, .115], NV * .9, NV * 1.5, notch=.55); t.swayby(lambda v: .16 * np.clip((.8 - v[:, 1]) / 1.1, 0, 1) ** 1.6); tl.append(t); g = dot(.050, V(1.0, .80, .30), (s_ * .262, -.10, -1.155), (0, .35, -1), 7, .8, .2); g = clean(g).swayby(lambda v: v[:, 0] * 0 + .11); tl.append(g)
    kn = clean(rcube(.17, .15, .06, .03, 1, NV * 1.3, gloss=.4)).move(0, .77, -.755); m = join(m, pf, *tl, kn); m.glow += .08; return wear(m.turn(-5, 0, -8), noao=True)
def sailorcollar():
    NB, NL = V(.10, .24, .58), V(.16, .34, .72); o = []; n = 25
    # the big square flap on the back: u over the shoulders, v down. It lies round the neck, then falls outwards
    u = np.array([-1, -.93, -.88, -.80, -.75, -.68, -.63, -.4, -.2, 0, .2, .4, .63, .68, .75, .80, .88, .93, 1]); v = A([0, .12, .3, .5, .66, .74, .79, .86, .91, 1.0]); f = u * np.radians(112)
    def G(u, v, h=0.0): f = u * np.radians(116 - 34 * v); r = 1.08 + (.62 + .22 * np.abs(sin(f)) ** 1.0 * 0) * v; x = sin(f) * r * (1 + .10 * v); z = -cos(f) * r; y = .16 - .02 * v - .62 * v ** 1.35 - .10 * np.abs(u) ** 3 * v; sq = np.minimum(1, .98 / np.maximum(np.abs(u), 1e-3)); N = unit(np.stack([sin(f) * .7, v * 0 + .75, -cos(f) * .7], -1)); return np.stack([x, y + .03 * cos(u * 9) * v, z], -1) + N * (np.zeros(np.shape(x)) + h)[..., None]
    U, Vv = np.meshgrid(u, v); P = G(U, Vv, .03 * (1 - Vv)); st = lambda a, b, c: (c >= a) & (c <= b); fm = lambda f, q: None
    nc = len(u) - 1; ci = lambda f: (f % ((len(v) - 1) * nc)) % nc; ri = lambda f: (f % ((len(v) - 1) * nc)) // nc
    def col(f, q): c, r = ci(f), ri(f); side = np.isin(c, (1, 3 + 0, 14, 16)) if False else np.isin(c, (1, 5 - 2, nc - 2, nc - 4)); low = np.isin(r, (7, 5)); inn = (c >= 1) & (c <= nc - 2); return np.where(((side & (r < 8)) | (low & inn))[:, None], WH, NB)
    fl = panel(sheet(P, np.ones(P.shape), 'cloth', 2.2, True, sharp=80), col); fl.solid(); fl.f = fl.f if fl.nn[:, 1].mean() > 0 else fl.f[:, ::-1]; fl.nn = None; fl.swayby(lambda p: .06 * np.clip((-p[:, 1] - .1) / .5, 0, 1)); o.append(fl); e = G(u, u * 0 + 1.0); o.append(clean(sheet(np.stack([e, e - A([0, .05, 0])]), NB * .7)))
    # front: two lapels that meet at the knot
    for s_ in (-1, 1):
        t = np.linspace(0, 1, 9); f = np.radians(116) * (1 - t) + np.radians(180) * t; inn = np.stack([sin(f) * 1.09 * s_, .15 - .30 * t ** 1.6, -cos(f) * (1.09 + .06 * t)], 1); w = .60 * (1 - t) ** .75 + .035; d = unit(np.stack([sin(f) * s_, t * 0 - .72, -cos(f)], 1)); xs = (0, .55, .66, .80, .90, 1.0); L_ = sheet(np.stack([inn + d * (w * x)[:, None] + A([0, .05, .02]) * sin(pi * min(x, .9)) for x in xs], 1), (1, 1, 1), 'cloth', 2.2, sharp=80); L_ = panel(L_, lambda f, q: np.where((f % (8 * 5) % 5 == 2)[:, None], WH, NB)); L_.solid(); k = (L_.nn * (L_.v * A([1, 0, 1]) + A([0, .6, 0]))).sum(); L_.f = L_.f if k > 0 else L_.f[:, ::-1]; L_.nn = None; o.append(L_)
        o.append(ribbon([(s_ * .03, -.18, 1.24), (s_ * .12, -.40, 1.36), (s_ * .20, -.66, 1.42), (s_ * .25, -.90, 1.40)], (1, 0, -.2 * s_), [.07, .13, .165, .175], V(.70, .08, .10), V(1.0, .28, .24), notch=.5)); lp = bowloop(.40, .30, .17, n=8, c0=(.72, .08, .10), c1=(1.0, .30, .25)).turn(-90, 0, 0).turn(0, 0, 8); lp = lp if s_ > 0 else mirror(lp); o.append(lp.move(0, -.16, 1.27))
    o.append(clean(blob((.085, .095, .075), V(.94, .20, .18), (0, -.17, 1.31), 1, gloss=.45))); m = join(*o); m.glow += .08; return wear(m)
def lifebuoy():
    R0, r = .80, .262; n = 36; k = 10; a = np.arange(n + 1) / n * 2 * pi; o = []; b = np.arange(k + 1) / k * 2 * pi; P = np.stack([np.stack([cos(a) * (R0 + r * cos(x)), sin(a) * (R0 + r * cos(x)), a * 0 + r * .86 * sin(x)], 1) for x in b], 1); t = sheet(P, (1, 1, 1), gloss=.6, sharp=180); t = panel(t, lambda f, q: np.where(((np.floor((f % (n * k)) // k / n * 8 + .5).astype(int)) % 2 == 1)[:, None], RE, WH)); t.solid(); t.f = t.f if (t.nn * A([0, 0, 1]))[:, 2][t.v[:, 2] > .1].mean() > 0 else t.f[:, ::-1]; t.nn = None; o.append(clean(t))
    RP = V(.93, .80, .54)
    for i in range(4):                                                                       # bands that hold the rope, the rope hangs in bows between them
        c = pi / 4 + i * pi / 2; d = A([cos(c), sin(c), 0]); tg = A([-sin(c), cos(c), 0]); x = np.linspace(0, 2 * pi, 11); q = np.stack([d * (R0 + (r + .012) * cos(y)) + A([0, 0, 1]) * (r * .86 + .012) * sin(y) for y in x]); bd = clean(band(q, tg, .060, NV * .9, NV * 1.4, .008, n=3, gloss=.4)); o.append(bd); f = np.linspace(c, c + pi / 2, 10); s_ = sin((f - c) * 2); p = np.stack([cos(f) * (R0 + r + .035 + .06 * s_), sin(f) * (R0 + r + .035 + .06 * s_), f * 0 + .03], 1); rp = clean(pipe(p, [.040] * 10, 5, 13, RP * .85, RP, lobes=lambda an, tt: 1 + .18 * cos(an * 2 + tt * 40), gloss=.1)); o.append(rp); o.append(bead(.062, RP, tuple(d * (R0 + r + .03) + A([0, 0, .03])), 6))
    m = join(*o); m.glow += .09; m = m.turn(0, 180, 0).turn(50, 0, 0).move(0, .52, -.42); LT = NV * 1.2; g_ = [hoop(-.175, .080, LT, .06, gloss=.4)]
    m = join(m, *g_); return wear(onback(m))
PROPS = dict(duckling_rainhat=rainhat, duckling_raincollar=raincollar, duckling_umbrella=umbrella, duckling_sailorcap=sailorcap, duckling_sailorcollar=sailorcollar, duckling_lifebuoy=lifebuoy)
