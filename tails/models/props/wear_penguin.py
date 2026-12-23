"""What only the penguin wears: the little gentleman (bowler, moustache, pocket watch) and the ski trip (pompom beanie, goggles, skis)."""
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
def slab(L, w, h, z=None, m=14, n=20, c=(.9, .9, .9), e=.62, cut=(), **k):
    """a board along Y from 0 to L: w(t) = half its width, h(t) = half its thickness, z(t) = how it bends; its deck looks to +Z. Returns mesh, and a function that finds places on the deck"""
    t = .5 - .5 * cos(np.linspace(0, pi, n)); a = np.arange(m + 1) / m * 2 * pi; a = np.sort(np.concatenate([a] + [[x - .012, x + .012] for x in cut])); m = len(a) - 1; cs = lambda q: np.sign(q) * np.abs(q) ** e; z = z or (lambda t: t * 0); P = np.stack([w(t)[:, None] * cs(cos(a)), (t * L)[:, None] + a * 0, z(t)[:, None] + h(t)[:, None] * cs(sin(a))], 2)
    return clean(sheet(P, c, sharp=80, **k)), lambda x, tt, up=.004: np.stack([x * w(tt), tt * L, z(tt) + h(tt) * np.maximum(1 - np.abs(x) ** (2 / e), 0) ** (e / 2) + up], -1)
WI0, WI1 = V(.42, .07, .13), V(.66, .14, .20); GM = metal(GOLD, .74); CR = V(.99, .95, .86)
BACK = (.560, -.13, .170, -1.1)                                                                  # where the back's own space lies on the penguin (as in FIT): skis and straps are fitted to its body
W2 = lambda p: (A(p, float) - A([0, BACK[0], BACK[1]])) / BACK[2]
# ---------- gentleman
def bowler():
    n = 28; pr = [(.66, .74), (.70, .80), (.98, .80), (1.035, .835), (1.045, .875), (1.02, .905), (.97, .895), (.86, .855), (.745, .860), (.735, .90), (.745, 1.14), (.735, 1.30), (.655, 1.47), (.50, 1.60), (.28, 1.67), (0, 1.69)]; cs = [WI0 * .6, WI0 * .7, WI0 * .8, GOLD0, GOLD, GOLD, WI1 * .95] + [WI1] * 9
    m = lathe(pr, WI1, n, 'cloth', sharp=62); m.uv *= 2.2; m.c = np.repeat(A(cs), n + 1, 0).astype(F); m.warp(lambda v: v + np.stack([v[:, 0] * 0, .16 * np.clip((np.hypot(v[:, 0], v[:, 2]) - .74) / .3, 0, 1) ** 1.3 * (np.abs(v[:, 0]) / 1.04) ** 2 - .03 * (np.abs(v[:, 2]) / 1.04) ** 2 * (np.hypot(v[:, 0], v[:, 2]) > .8), v[:, 2] * 0], 1)); m.vary(.06, 5, 2)
    rb = clean(lathe([(.745, .885), (.768, .895), (.770, 1.115), (.750, 1.13)], CR, n, sharp=75, gloss=.35)); ln2 = clean(lathe([(.772, .985), (.780, .99), (.780, 1.02), (.772, 1.025)], GOLD, n, gloss=.7)); o = [m, rb, ln2, bow_(.24, .19, .125, 8, CR * .80, CR, small=0, kn=.055).turn(0, 90, 0).move(.80, 1.005, -.10)]
    for p, w, c0, c1, s in (([(.79, 1.0, -.16), (.84, 1.32, -.30), (.82, 1.70, -.48), (.70, 2.02, -.72)], .125, (.08, .36, .42), (.20, .72, .70), 1), ([(.80, 1.0, -.08), (.90, 1.24, -.14), (.94, 1.50, -.26), (.90, 1.74, -.42)], .095, (.86, .46, .10), (1.0, .82, .34), 2)): o.append(blade(p, w, c0, c1, up=(1, .1, .3), n=9, fold=.18, wave=.12, seed=s, prof=slim, leaf=.5))
    m = join(*o); m.glow += .10; return wear(m.turn(-3, 0, -5))
def moustache():
    B0, B1 = V(.34, .16, .06), V(.72, .40, .16); lob = lambda a, t: 1 + .13 * cos(6 * a + 5 * t); o = []
    for s_ in (-1, 1):
        g = [(0, -.80, .50), (.30, -.92, .54), (.66, -.98, .44), (1.00, -.84, .24), (1.22, -.58, .06), (1.20, -.36, .02), (1.04, -.32, .10), (1.00, -.45, .15)]; o.append(clean(pipe([(s_ * x, y, z) for x, y, z in g], [.13, .235, .215, .150, .095, .070, .050, .022], 9, 17, B0 * 1.25, B1, lobes=lob, gloss=.45)))
    o.append(clean(blob((.13, .13, .11), B0 * 1.2, (0, -.80, .54), 1, gloss=.4))); m = join(*o); m.glow += .10; return wear(m)
def watch():
    n = 34; a = np.arange(n + 1) / n * 2 * pi; o = [clean(lathe([(1.0, -.10), (1.07, -.09), (1.09, .02), (1.055, .15), (1.0, .16)], V(.98, .97, .94), n, gloss=.2, sharp=75))]
    for s_ in (-1, 1):                                                                       # the wings of the collar and the silk bow tie
        o.append(clean(Mesh([(s_ * .03, .15, 1.075), (s_ * .42, .15, 1.0), (s_ * .40, -.10, 1.10), (s_ * .10, -.19, 1.17), (s_ * .24, .03, 1.14)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], (.97, .96, .93))))
    o.append(bow_(.36, .25, .15, 9, WI0, WI1 * 1.25, small=0, kn=.075).move(0, -.02, 1.20))
    k = 40; f = np.arange(k) / k * 2 * pi; e = np.stack([sin(f), f * 0, cos(f)], 1); fr = np.clip(cos(f), 0, 1); P = e * (1.12 + .10 * fr ** 2)[:, None] + A([0, 1, 0]) * (-.10 - .34 * fr ** 2.2)[:, None]; T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0))
    for i in range(k): N = unit(e[i] + A([0, .35, 0])); N = unit(N - T[i] * (N @ T[i])); S_ = np.cross(T[i], N); q = S_ if i % 2 else N; t = np.arange(7) / 6 * 2 * pi; o.append(clean(tube(P[i] + T[i] * (cos(t) * .112)[:, None] + q * (sin(t) * .056)[:, None], .023, GOLD, 3, caps=False, gloss=.95)).paint(GM))
    r = .37; bd = clean(rings([(np.stack([cos(t_) * q, sin(t_) * q], 1), z) for q, z in ((.02, -.09), (r * .9, -.07), (r, -.02), (r, .03), (r * .94, .075), (r * .84, .080), (r * .80, .050)) for t_ in [np.arange(24) / 24 * 2 * pi]], [GOLD] * 7, gloss=.95, sharp=50)).paint(GM); dl = dot(r * .81, (.99, .97, .92), (0, 0, .052), (0, 0, 1), 20, .5, .02); o2 = [bd, dl]
    for i in range(12): x = i / 12 * 2 * pi; d, s = A([sin(x), cos(x), 0]), A([cos(x), -sin(x), 0]); L, w = (.075, .014) if i % 3 == 0 else (.040, .009); c = d * r * .68 + A([0, 0, .064]); o2.append(Mesh([c - s * w - d * L / 2, c + s * w - d * L / 2, c + s * w + d * L / 2, c - s * w + d * L / 2], [(0, 1, 2), (0, 2, 3)], BLK_, nn=[(0, 0, 1)] * 4))
    for x, L, w in ((-.95, .15, .020), (1.05, .215, .014)): d, s = A([sin(x), cos(x), 0]), A([cos(x), -sin(x), 0]); c = A([0, 0, .070]); o2.append(Mesh([c - s * w - d * .04, c + s * w - d * .04, c + d * L], [(0, 1, 2)], V(.12, .20, .42), nn=[(0, 0, 1)] * 3))
    o2.append(clean(dot(.026, GOLD, (0, 0, .070), (0, 0, 1), 6, .9))); o2.append(clean(lathe([(.045, 0), (.045, .06), (.075, .065), (.075, .13), (0, .15)], GOLD, 8, gloss=.95, sharp=45)).paint(GM).move(0, r - .01, 0)); t = np.arange(11) / 10 * 2 * pi; o2.append(clean(tube(np.stack([cos(t) * .085, sin(t) * .085, t * 0], 1), .020, n=4, caps=False, gloss=.95)).paint(GM).move(0, r + .17, 0))
    w = join(*[x.solid() for x in o2]); w = clean(w); w.glow += .10; o.append(w.turn(-10, 0, 0).move(0, -.93, 1.36)); m = join(*o); m.glow += .09; return wear(m)
BLK_ = V(.14, .11, .11)
# ---------- ski trip
def beanie():
    RD, TL = V(.93, .20, .14), V(.07, .42, .52); n = 60; a = np.arange(n + 1) / n * 2 * pi; z = np.arange(n + 1) % 2; ro = lambda r, y, k: np.stack([cos(a) * r * (1 + k * z), y + a * 0, sin(a) * r * (1 + k * z)], 1); S0 = lambda c, d=.20: V(*c) * (1 - d + d * z)[:, None]
    cuff = sheet(np.stack([ro(.80, .50, 0), ro(.90, .48, .02), ro(.965, .56, .045), ro(.975, .70, .045), ro(.945, .84, .045), ro(.88, .87, .02), ro(.84, .82, 0)]), np.stack([S0(CR) * k for k in (.7, .85, 1, 1, 1, .9, .7)]), 'cloth', 2.2, True, sharp=75)
    ys = [.78, .86, .94, 1.02, 1.10, 1.18, 1.26, 1.36, 1.47, 1.57, 1.64, 1.68]; rs = [.86, .875, .872, .86, .835, .80, .75, .665, .53, .36, .18, .02]; body = panel(sheet(np.stack([ro(r, y, .030) for r, y in zip(rs, ys)]), np.stack([S0((1, 1, 1), .16)] * 12), 'cloth', 2.2, True, sharp=75), None or (lambda f, m: (lambda r, c: np.where((((r == 2) & (c % 4 < 2)) | ((r == 3) & (c % 4 >= 2)) | ((r == 4) & (c % 4 < 2)))[:, None], CR, np.where(np.isin(r, (1, 2, 3, 4, 5))[:, None], TL, RD)))((f % (11 * n)) // n, f % n)))
    pb, pf = pompom((0, 1.90, 0), .37, CR * .86, V(1, .985, .95), 330, 4, .36, .34, .55); m = bake_ao(join(cuff, body, pb), 40, .5, False); m = join(m, pf); m.glow += .09; return wear(m.turn(-7, 0, -4), noao=True)
def goggles():
    n = 34; a = np.arange(n) / n * 2 * pi; X = 1.60 * np.sign(cos(a)) * np.abs(cos(a)) ** .72; Y = .80 * np.sign(sin(a)) * np.abs(sin(a)) ** .72 + .08; Y = np.where(Y < 0, Y * (1 - .55 * np.exp(-(X / .42) ** 2)), Y * (1 - .06 * np.exp(-(X / .5) ** 2))); Z = lambda x: .66 - .285 * x * x; OR = V(1.0, .48, .10); WH = V(.97, .97, .96)
    def lp(k, r): q = np.stack([X * (1 + (k - 1) * .6), (Y - .06) * k + .06], 1); return np.concatenate([q, (Z(q[:, 0]) + r)[:, None]], 1)[list(range(n)) + [0]]
    fr = sheet(np.stack([lp(1.02, -.50), lp(1.10, -.34), lp(1.17, -.10), lp(1.15, .05), lp(1.02, .09), lp(.90, .05)]), np.stack([np.zeros((n + 1, 3)) + c for c in (BLK_, BLK_ * 1.2, WH * .92, WH, WH, OR)]), flip=True, gloss=.5, sharp=65)
    y01 = lambda P: smooth(-.45, .80, P[:, 1]); lc = lambda P: mix(mix(np.zeros((len(P), 3)) + V(1.0, .72, .16), V(.94, .22, .42), smooth(0, .55, y01(P))), V(.24, .20, .78), smooth(.45, 1, y01(P))); L = [lp(k, r) for k, r in ((.90, .055), (.62, .085), (.30, .10), (.0, .105))]; gl = sheet(np.stack(L), np.stack([lc(P) for P in L]), flip=True, gloss=1.0, sharp=89); gl.glow += .16; o = [clean(fr), clean(gl)]
    for x0, w in ((-.98, .13), (-.76, .055)): t = np.linspace(0, 1, 5); q = [np.stack([x0 + d + .34 * t, -.12 + .66 * t, Z(x0 + d + .34 * t) + .112], 1) for d in (w, 0)]; g = clean(sheet(np.stack(q), (1.0, .90, .88), gloss=1.0)); g.glow += .3; o.append(g)
    f = np.linspace(.60 * pi, -.60 * pi, 23)[::-1]; c = np.stack([sin(f * 1.0 + 0) * 0, f * 0, f * 0], 1); th = np.linspace(np.radians(58), np.radians(302), 25); st = np.stack([1.80 * sin(th), .10 + .10 * sin(th / 2) ** 2, -1.50 + 1.92 * cos(th)], 1); N = unit(np.stack([sin(th), th * 0 + .08, cos(th)], 1)); T = unit(np.gradient(st, axis=0)); xs = np.linspace(-1, 1, 6); S_ = np.cross(T, N); S_ = S_ * np.sign(S_[:, 1:2]); b = sheet(np.stack([st + S_ * .27 * x + N * .03 for x in xs], 1), (1, 1, 1), 'cloth', 2.0, sharp=80); b = panel(b, lambda f, m: np.where(np.isin(f % 5, (2,))[:, None], WH, np.where(np.isin(f % 5, (1, 3))[:, None], OR, V(.10, .30, .44)))); b.solid(); b.f = b.f if (b.nn * (b.v + A([0, 0, 1.5])))[:, [0, 2]].sum() > 0 else b.f[:, ::-1]; b.nn = None; o.append(b)
    m = join(*o); m.glow += .06; return wear(m)
def skis():
    RD, TL = V(.94, .20, .14), V(.07, .46, .56); L = 3.75; w = lambda t: .165 * np.clip(sin(pi * np.clip(t * .97 + .015, 0, 1)), 0, 1) ** .30 * (1 + .10 * np.cos(2 * pi * t)); h = lambda t: .038 * np.clip(sin(pi * np.clip(t, .02, .98)), 0, 1) ** .3; z = lambda t: 5.2 * np.clip(t - .84, 0, 1) ** 2 * 3.4 + .9 * np.clip(.07 - t, 0, 1); o = []
    for s_ in (-1, 1):
        b, at = slab(L, w, h, z, 8, 20, RD, gloss=.8); q = [b.paint(lambda v, nn: np.where((nn[:, 2:] < -.4), CR * .9, RD))]
        def st(x0, x1, t0, t1, c, n=8, up=.006): t = np.linspace(t0, t1, n); q.append(clean(sheet(np.stack([at(t * 0 + x0 * (1 - u) + x1 * u, t, up) for u in (0, .5, 1)], 1), c, gloss=.8, flip=True)))
        st(-.22, .22, .06, .93, CR, 14); [st(-.86, .86, t0, t1, c, 3, .010) for t0, t1, c in ((.70, .745, TL), (.20, .245, TL))]
        for y, hh, d in ((1.42, .26, .11), (1.92, .20, .15)): q.append(clean(box(.24, hh, d, BLK_ * 1.6, .03, gloss=.4)).move(0, y, .08))
        q.append(clean(box(.25, .08, .06, STEEL, .02, gloss=.9)).paint(metal(STEEL, .7, (.92, .96, 1.05))).move(0, 1.98, .21))
        o.append(join(*q).move(0, -L * .47, .055 * s_ + .02).turn(0, 0, 19 * s_))
    m = join(*o); th = np.linspace(0, 2 * pi, 15); m = join(m, clean(band(np.stack([cos(th) * .30, th * 0, sin(th) * .19 + .03], 1), (0, 1, 0), .085, V(.62, .34, .17) * .75, V(.62, .34, .17) * 1.15, .012, n=3, gloss=.4)))
    c = W2((0, .475, -.238)); m = m.turn(0, 180, 0).turn(9, 0, 0).move(*c); LT = V(.62, .34, .17)
    for s_ in (-1, 1):
        p = line([(.035, .47, -.235), (.075, .565, -.190), (.130, .592, -.085), (.158, .585, .010), (.150, .545, .125), (.150, .480, .172), (.185, .420, .130), (.225, .375, .020), (.190, .370, -.125), (.090, .400, -.215), (.030, .450, -.240)], 26); q = W2(p * A([s_, 1, 1])); N = unit(p * A([s_, 1, 1]) - A([0, .47, -.01])); m = join(m, clean(cloth(q, N, .080, LT * .72, LT * 1.1, .012, n=3, gloss=.4)))
    m.glow += .08; return wear(m.turn(-np.degrees(BACK[3]), 0, 0))                       # the back's own space leans back: upright again
PROPS = dict(penguin_bowler=bowler, penguin_moustache=moustache, penguin_watch=watch, penguin_beanie=beanie, penguin_goggles=goggles, penguin_skis=skis)
