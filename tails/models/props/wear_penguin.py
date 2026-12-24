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
# ---------- the ice hockey player (helpers of other files keep their own names here, so that nothing above changes)
import wear_panda as WP, wear_kangaroo as WK
UP3, HB0, HB1, HW0, HW1, HR1, HK1, WO0, WO1 = A([0, 1., 0]), V(.02, .10, .36), V(.05, .30, .84), V(.72, .79, .90), V(.985, .99, 1.0), V(.93, .14, .16), V(.055, .065, .09), V(.70, .44, .18), V(1.0, .80, .46); PN3 = WP.WC.Body('penguin', .585, .010, .152, .06); st3 = metal(V(.84, .89, .95), .60, (.92, .96, 1.05))
def flat3(o, h, c, top=None, **k): return clean(rings([(o, -h), (o, h)], [V(*c) * .72, V(*c)], (h, c if top is None else top), sharp=40, **k))
def icehelm():
    c = A([0, -.02, -.02]); comb = lambda l: np.interp(np.abs(l), [0, 9, 20, 32, 46, 80], [.050, .050, .070, .022, .0, .0])
    def on(l, f, h=0.0):
        """a place on the helmet: l = degrees to the side, f = degrees from the forehead over the top to the nape"""
        l, f = np.broadcast_arrays(A(l, float), A(f, float)); a, b = np.radians(l), np.radians(f); d = np.stack([sin(a), cos(a) * sin(b), cos(a) * cos(b)], -1); r = 1.115 + comb(l) + .060 * smooth(.45, .95, np.abs(d[..., 0])) + h; return c + d * r[..., None] * A([1, 1, 1.03])
    L = A([-82, -64, -46, -32, -20, -9, 9, 20, 32, 46, 64, 82.]); T = A([34, 37, 52, 70, 88, 106, 124, 142, 158, 172, 188, 204.]); W, B = HW1, HB1; C = np.zeros((11, 11, 3)) + A([W, W, B, W, W, B, W, W, B, W, W]); C[0] = HB0; C[-2:] = B; C[-3, [0, 1, 2, 8, 9, 10]] = B; P = on(L[None], T[:, None]); t = A([.86, .90, .95, 1.0, 1.03, 1.03, 1.02, 1.0, .97, .94, .90, .84])[:, None]; o = [WP.WC.face(clean(WP.cells(P, C, t, True, mat='plain', gloss=.85, sharp=62)), tuple(c))]; o += [clean(tube(P[i], .050, HK1 * 1.6, 3, caps=False, sharp=89, gloss=.3)) for i in (0, -1)]
    for l, f, dl, df in [(s_ * 26, f, 3.6, 7.5) for s_ in (-1, 1) for f in (66, 92, 118, 146)] + [(s_ * 55, f, 4.0, 9) for s_ in (-1, 1) for f in (76, 108)]: h = A([(-1, -.6), (0, -1), (1, -.6), (1, .6), (0, 1), (-1, .6)]) * [dl, df] + [l, f]; o.append(WP.WC.face(clean(Mesh(on(h[:, 0], h[:, 1], .014), [(0, 1, 2), (0, 2, 3), (0, 3, 5), (3, 4, 5)], HK1, sharp=89)), tuple(c)))      # vents
    cg = lambda l, f: on(l, f, .115 + .40 * np.clip((A(f, float) - 38) / 52, 0, 1) ** 1.15 - comb(l) * .9); o_ = []; CW = V(.95, .97, 1.0)                                    # the cage is pushed up
    for l in (-40, -24, -8, 8, 24, 40): q = cg(l, np.linspace(39, 90, 5)); o_.append(cloth(q, q - c, .026, CW * .9, CW, .0, n=2, gloss=.9))
    for f in (52, 65, 78): q = cg(np.linspace(-51, 51, 9), f); o_.append(cloth(q, q - c, .026, CW * .9, CW, .0, n=2, gloss=.9))
    u = np.linspace(-52, 52, 7); E_ = np.concatenate([cg(u, 39), cg(52, [52, 65, 78]), cg(u[::-1], 90), cg(-52, [78, 65, 52]), cg(u[:1], 39)]); o_.append(tube(E_, .048, CW, 4, caps=False, sharp=89, gloss=.9)); o_ = clean(join(*[clean(x) for x in o_])); o_.glow += .14; o.append(o_)
    for s_ in (-1, 1):                                                                         # ear shells, the arm of the cage, the chin strap
        o.append(aim(WP.turned([(.40, -.14), (.425, .0), (.36, .075), (.20, .085), (.17, .03), (0, .03)], [HB0, HB1, HB1, HW1, HK1 * 1.6], 11, gloss=.85), tuple(c + A([s_ * 1.145, -.13, .06])), (s_, -.06, .06))); q = np.stack([c + A([s_ * 1.255, -.02, .10]), cg(s_ * 66, 22.), cg(s_ * 52, 39.)]); o.append(clean(cloth(q, q - c, .045, HW0, CW, .0, n=2, gloss=.8)))
        q = line(A([(s_ * 1.17, -.40, .16), (s_ * 1.02, -.62, .54), (s_ * .56, -.72, .90), (0, -.74, 1.02)]), 6); o.append(clean(cloth(q, q - c, .052, HK1 * 1.5, HK1 * 2.4, .0, n=2, gloss=.3)))
    o.append(clean(blob((.17, .10, .085), HB1, (0, -.725, 1.03), 0, sharp=180, gloss=.6))); fl = []
    for i in range(6):                                                                         # a snowflake on the back
        g = [clean(Mesh([(-.021, .03, 0), (.021, .03, 0), (.021, .27, 0), (-.021, .27, 0)], [(0, 1, 2), (0, 2, 3)], HW1))] + [clean(Mesh([(0, .13, .001), (0, .175, .001), (s_ * .085, .245, .001), (s_ * .095, .205, .001)], [(0, 1, 2), (0, 2, 3)] if s_ < 0 else [(0, 2, 1), (0, 3, 2)], HW1)) for s_ in (-1, 1)]; fl.append(join(*g).turn(0, 0, i * 60))
    fl = join(*fl); fl.glow += .30; o.append(fl.turn(0, 180, 0).turn(-7, 0, 0).move(*(on(0, 186, .022)))); m = join(*o); m.glow += .07; return wear(m)
def jersey():
    n = 42; az = np.arange(n + 1) / n * 360 - 180.; z = np.arange(n + 1) % 2; cz = np.cos(np.radians(az)); T = A([0, .045, .30, .47, .61, .77, .95, 1.0])[:, None]; y0, y1 = .22, -.34 - .30 * np.abs(cz) ** 1.4 - .10 * np.clip(cz, 0, 1) ** 2; Y = y0 + (y1 - y0) * T; g = A([.10, .185, .190, .175, .180, .185, .190, .125])[:, None] + .024 * z; P = WP.onneck(PN3, az[None], Y, g); C = A([HB0 * 1.3, HB1, HW1, HR1, HW1, HB1, HB0 * 1.3])[:, None]; t = (.80 + .22 * z)[None] * A([.8, 1, 1, .98, 1, 1, .95, .8])[:, None]
    m = WP.cells(P, C, t, False, mat='cloth', uvk=3.0, sharp=80); o = [WP.WC.face(m, (0, -.1, 0))]; ft = lambda a, y, h=.0: WP.onneck(PN3, A(a, float), A(y, float), .215 + h)      # the slit at the front with its laces
    a, y = A([10.5, 9.5, 7.5, 1.5]), A([.235, .02, -.20, -.43]); o.append(clean(WP.WC.face(sheet(np.stack([ft(a * k, y, .012) for k in (-1, 0, 1)], 1), HB0 * .7, sharp=89), (0, -.1, 0)))); ey = A([.17, .01, -.15, -.31]); ea = A([15.5, 14.5, 13.0, 10.5])
    for i in range(4): o += [clean(dot(.036, HW1, tuple(ft([s_ * ea[i]], [ey[i]], .012)[0]), (s_ * .3, 0, 1), 6, .6, .5)) for s_ in (-1, 1)]
    for i in range(3):
        for s_ in (-1, 1): q = np.stack([ft([s_ * ea[i]], [ey[i]], .03)[0], ft([0], [(ey[i] + ey[i + 1]) / 2], .055 + .012 * s_)[0], ft([-s_ * ea[i + 1]], [ey[i + 1]], .03)[0]]); o.append(clean(cloth(q, (0, 0, 1), .027, HW1 * .92, HW1, .0, n=2, gloss=.3)))
    k = ft([0], [.15], .07)[0]; o.append(clean(blob((.060, .050, .045), HW1, tuple(k), 0, sharp=180)))
    for s_ in (-1, 1):
        o.append(clean(tube(line(k + A([(0, 0, 0), (s_ * .17, .10, .05), (s_ * .33, .02, .06), (s_ * .27, -.10, .06), (0, -.01, .02)]), 9), .026, HW1, 3, caps=False, sharp=89))); e = k + A([(0, 0, .02), (s_ * .10, -.16, .10), (s_ * .13, -.34, .10), (s_ * .20, -.52 - .05 * s_, .08)]); o.append(join(clean(tube(line(e, 6), .026, HW1, 3, caps=False, sharp=89)), clean(tube([e[-1] + A([-s_ * .008, .02, 0]), e[-1] + A([s_ * .03, -.10, 0])], .034, HR1, 4, gloss=.7))).swayby(lambda v: .12 * np.clip(k[1] - v[:, 1], 0, .6)))
    m = join(*o); m.glow += .07; return wear(m)
def sticks():
    q = A([(0, -1.46), (0, -1.40), (0, -.98), (0, -.90), (0, -.30), (0, -.18), (0, .62), (0, .74), (0, .86), (0, .98), (0, 1.26), (.055, 1.44), (.19, 1.58), (.42, 1.735), (.62, 1.87), (.80, 1.99), (.875, 2.04)]); hh = A([.055, .070, .070, .060, .060, .060, .060, .060, .060, .060, .060, .082, .118, .150, .152, .120, .045]); th = A([.03, .046, .046, .040, .040, .040, .040, .040, .040, .040, .040, .040, .036, .032, .030, .026, .012]); zb = .20 * np.clip((q[:, 0] - .1) / .78, 0, 1) ** 1.4; T = unit(np.gradient(q, axis=0)); N = np.stack([-T[:, 1], T[:, 0]], 1); o = []
    col = [HK1 * 1.6, HW1, HW1, WO1, HB1, WO1, HB1, HW1, HB1, WO1, WO1, WO1 * .97, HW1, HB1 * 1.0, HW1, HW1]
    for s_ in (-1, 1):
        P = np.stack([np.concatenate([q + N * (hh * a)[:, None], (zb + th * b)[:, None]], 1) for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1), (-1, -1))], 1); k = WP.WC.face(clean(WP.cells(P, A([list(x) for x in col])[:, None], None, True, mat='plain', gloss=.6, sharp=35)), (.1, .3, 0)); k = k if s_ > 0 else mirror(k); o.append(k.turn(0, 0, -34 * s_).move(0, 0, .055 * s_ + .01))      # wide apart: the helmet must not touch the blades when the head nods back in a sprint
    th2 = np.linspace(0, 2 * pi, 13); o.append(clean(band(np.stack([cos(th2) * .27, th2 * 0, sin(th2) * .175 + .02], 1), (0, 1, 0), .105, HB0, HB1, .012, n=3, gloss=.4))); o.append(clean(flat3(roundrect(.26, .19, .05, 2), .03, HW1, gloss=.8)).move(0, 0, .22))
    bq = A([(-.055, .72), (-.055, .78), (-.055, .70), (-.055, .60), (-.050, .50), (-.040, .36), (-.015, .225), (.080, .150), (.21, .130), (.33, .130), (.43, .130), (.485, .130)]); br = A([.02, .135, .172, .165, .158, .150, .165, .172, .150, .138, .105, .03]); bT = unit(np.gradient(bq, axis=0)); bT[:3] = (0, -1); bN = np.stack([-bT[:, 1], bT[:, 0]], 1); f = np.arange(9) / 8 * 2 * pi      # a skate, seen from its side
    bP = np.stack([np.stack([bq[:, 0] + bN[:, 0] * br * cos(x), bq[:, 1] + bN[:, 1] * br * cos(x), br * .84 * sin(x)], 1) for x in f], 1); b = WP.WC.face(clean(WP.cells(bP, A([list(x) for x in (HK1 * 2, HB1, HW1, HR1, HW1, HW1, HW1, HW1, HB1, HB1, HB1)])[:, None], (.92 + .10 * sin(f + .6))[None], True, mat='plain', gloss=.6, sharp=80)), (.05, .3, 0)); b = join(b, clean(blob((.165, .165, .140), HB1, (-.085, .150, 0), 0, sharp=180, gloss=.6))); so = A([(-.27, .02), (-.22, -.13), (-.12, -.13), (-.07, -.03), (.16, -.03), (.20, -.13), (.32, -.13), (.42, .02)]); ru = A([(-.33, -.11), (-.30, -.20), (.34, -.20), (.46, -.13), (.50, -.03), (.45, -.03), (.38, -.115)])
    b = join(b, clean(flat3(so, .055, HK1 * 1.8, gloss=.5)), clean(flat3(ru, .022, V(.86, .90, .96), gloss=1.0)).paint(st3))
    for s_, x, y, r in ((1, .58, -.90, -14), (-1, -.62, -.70, 10)):                               # the pair hangs over the crossing by its laces
        k = b.copy() if s_ > 0 else mirror(b); k = k.scale(1.18).turn(0, 0, r).move(x, y - .36, .22); tp = rot(0, 0, r).astype(float) @ (A([-.05 * s_, .74, 0]) * 1.18) + A([x, y - .36, .22]); lc = clean(tube(line([(0, .12, .16), (s_ * .16, .04, .23), tuple(tp * .5 + A([s_ * .02, -.02, .13])), tuple(tp - A([0, .06, 0]))], 6), .028, HW1, 3, caps=False, sharp=89)); o.append(join(k, lc).swayby(lambda v: .05 * np.clip(.1 - v[:, 1], 0, 1.4)))
    f = np.arange(14) / 14 * 2 * pi; c2 = np.stack([cos(f), sin(f)], 1); R_ = .345; pk = clean(rings([(c2 * R_ * .96, -.10), (c2 * R_, -.07), (c2 * R_, .07), (c2 * R_ * .92, .10)], [HK1, HK1 * 1.4, HK1 * 1.8, HK1 * 2.6], (.10, HK1 * 2.2), sharp=50, gloss=.6)); nt = [pk]; NT = V(1.0, .98, .90)
    for a in (35, -35):                                                                        # the puck in its net
        d = A([cos(np.radians(a)), sin(np.radians(a))]); e = A([-d[1], d[0]])
        for u in (-.62, -.21, .21, .62): w = np.sqrt(1 - u * u) * 1.03; g = [e * u * R_ + d * R_ * v for v in (-w, w)]; nt.append(clean(tube([(*g[0], .02), (*(g[0] * .93), .112), (*(g[1] * .93), .112), (*g[1], .02)], .016, NT, 3, caps=False, sharp=89)))
    for a in (30, 62, 90, 118, 150): g = A([cos(np.radians(a)), sin(np.radians(a))]) * R_; nt.append(clean(tube([(g[0], g[1], .045), (g[0] * .32, R_ + .17, .03), (g[0] * .10, R_ + .30, .02)], .017, NT, 3, caps=False, sharp=89)))
    nt.append(clean(blob((.075, .065, .065), HR1, (0, R_ + .30, .02), 0, sharp=180, gloss=.4))); nt.append(clean(tube([(0, R_ + .30, .02), (0, .74, .0)], .024, NT, 3, caps=False, sharp=89))); o.append(join(*nt).move(0, -.80, .20).swayby(lambda v: .05 * np.clip(-v[:, 1], 0, 1.2)))
    m = join(*o); m = m.turn(0, 180, 0).turn(4, 0, 0).move(*W2((0, .470, -.246))); c = A([0, .47, -.01])
    p = line([(.035, .47, -.235), (.075, .565, -.190), (.130, .592, -.085), (.158, .585, .010), (.150, .545, .125), (.150, .480, .172), (.185, .420, .130), (.225, .375, .020), (.190, .370, -.125), (.090, .400, -.215), (.030, .450, -.240)], 22); u = unit(p - c); r = np.linalg.norm(p - c, axis=1); az = cos(np.arctan2(p[:, 0], p[:, 2])); ye = .585 - .152 * (.34 + .30 * np.abs(az) ** 1.4 + .10 * np.clip(az, 0, 1) ** 2); j = smooth(ye - .014, ye + .014, p[:, 1])
    g = PN3.skin(c, u) + .021 + .021 * j; r = r + (np.where(j > .5, g, np.minimum(r, g)) - r) * smooth(.045, .105, p[:, 0])                                     # the straps lie on the real skin and over the jersey, and run to the sticks behind
    for s_ in (-1, 1): d = u * A([s_, 1, 1]); m = join(m, clean(cloth(W2(c + d * r[:, None]), d, .080, HB0, HB1, .012, n=3, gloss=.4)))
    m.glow += .08; return wear(m.turn(-np.degrees(BACK[3]), 0, 0))
PROPS.update(penguin_icehelm=icehelm, penguin_jersey=jersey, penguin_sticks=sticks)
