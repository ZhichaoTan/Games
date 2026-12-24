"""Clothes that only the capybara has: the hot spring (folded towel, ring of yuzu, wooden tub) and gone fishing (bucket hat, string of fish, rod and creel). Spaces: see common.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from wear_bunny import flat, straps, loopy, MG
def glow(m, k): m.glow = m.glow + F(k); return m
WH, BL, BL0 = V(.985, .98, .955), V(.18, .46, .86), V(.12, .32, .68)
Y0, Y1 = V(.90, .50, .03), V(1.0, .77, .13); G0, G1 = V(.16, .38, .10), V(.44, .66, .20)
def fold_(w, d, y, t, turn=1, sag=.03, m=9):
    """one fold of a thick cloth lying on y: closed round at the side `turn` (1 = +X), a flat rounded pad w wide, d deep, t thick"""
    k = 14; a = np.arange(k + 1) / k * 2 * pi; P = []; Z = np.array([-1, -.97, -.80, -.46, .46, .80, .97, 1.0]) * d / 2
    sq = lambda q, e: np.sign(q) * np.abs(q) ** e
    for i, z in enumerate(Z): e = .72 if i in (0, 7) else 1; X = sq(cos(a), .38) * (w / 2 - (0 if e == 1 else .03)); Y = sq(sin(a), .8) * t / 2 * e; P.append(np.stack([X, y + Y - sag * (X / (w / 2)) ** 2, a * 0 + z], 1))
    n = len(Z) - 1; m_ = sheet(np.stack(P), np.ones((len(Z), k + 1, 3)), 'cloth', 2.6, sharp=62); m_ = panel(m_, lambda f, q: np.where(np.isin((f % (n * k)) // k, (0, 2, 4, 6))[:, None], BL, WH)); return join(m_, *[sheet(np.stack([P[j], np.zeros((k + 1, 3)) + P[j].mean(0)]), WH * .92, 'cloth', 2.6, flip=j == 0) for j in (0, 7)])
def towel():
    o = [fold_(1.42, 1.06, .965, .235, sag=.09), fold_(1.40, 1.05, 1.170, .23, sag=.08), fold_(1.40, 1.04, 1.370, .22, sag=.07)]
    for s_, y in ((1, 1.0), (-1, 1.205)):                                                         # one long cloth: it turns round at the sides
        zs = A([-1, -.97, -.80, -.46, .46, .80, .97, 1.0]) * .525; g = np.linspace(-pi / 2, pi / 2, 7); q = panel(sheet([np.stack([s_ * (.60 + cos(g) * .17), y + sin(g) * .215 * (1 if abs(z) < .52 else .9), g * 0 + z], 1) for z in zs], np.ones((8, 7, 3)), 'cloth', 2.6, s_ < 0, sharp=80), lambda f, m: np.where(np.isin((f % 42) // 6, (2, 4))[:, None], BL, WH)); o.append(q)
    m = join(*o); m.leaf += .15; P, N, C = spread(m, 150, 3); f = fluff(P, N, .05, .040, WH * .95, WH, seed=2, wild=.7); f.c = np.repeat(C, 3, 0).astype(F)                                   # terry loops
    return wear(glow(join(bake_ao(m, 40, .6, False), f), .14).turn(-4, 6, 3), noao=True)
def yuzufruit(r, n=1, seed=0):
    m = lathe([(0, -.86 * r), (.62 * r, -.68 * r), (.99 * r, -.12 * r), (.88 * r, .42 * r), (.42 * r, .82 * r), (0, .80 * r)], Y1, 10, sharp=89, gloss=.40).rough(.05 * r, 2.2 / r, seed); q = np.hypot(m.v[:, 0], m.v[:, 2]); m.v[:, 1] -= (r * .16 * np.exp(-(q / (r * .28)) ** 2) * (m.v[:, 1] > 0)).astype(F); m.nn = None; m = clean(m).paint(lambda v, nn: mix(np.broadcast_to(Y0, v.shape), Y1, smooth(-.7, .4, nn[:, 1] + .3 * nn[:, 2]))); k = clean(dot(r * .20, (.40, .52, .16), (0, r * .74, 0), (0, 1, 0), 5, rise=.5)); return glow(join(m, k), .12)
def yuzuring():
    k = 11; q = R(4); g = np.linspace(0, 2 * pi, 23); o = [clean(tube(np.stack([sin(g) * 1.10, -.05 - .05 * cos(g), cos(g) * 1.10], 1), .055, (.60, .42, .20), 4, caps=False, sharp=89))]
    for i in range(k):
        a = i / k * 2 * pi; r = .275 * q.uniform(.92, 1.06); e = A([sin(a), 0, cos(a)]); c = e * 1.20 + A([0, -.05 - .06 * cos(a), 0]); o.append(yuzufruit(r, 1, i).turn(q.uniform(35, 75), 0, 0).turn(0, np.degrees(a) + q.uniform(-25, 25), 0).move(*c)); b = a + pi / k; e = A([sin(b), 0, cos(b)]); s_ = A([cos(b), 0, -sin(b)])
        for sg in (-1, 1): p = e * 1.17 + A([0, -.02 - .06 * cos(b), 0]); o.append(blade([p, p + e * .15 + A([0, .13 * sg, 0]) + s_ * .04 * sg, p + e * .24 + A([0, .30 * sg, 0]) + s_ * .10 * sg], .105, G0, G1, n=3, fold=.25, seed=i, leaf=.4, gloss=.3))
        if i % 3 == 1: p = e * 1.30 + A([0, -.03 - .06 * cos(b), 0]); o += [petals(p, e + A([0, .3, 0]), .15, 5, 18, .36, (.95, .93, .86), (.995, .99, .97), phase=i), dot(.045, (1.0, .80, .25), p + e * .03, e, 5, rise=.6)]
    m = join(*o); m.warp(lambda v: v * np.stack([v[:, 0] * 0 + 1, v[:, 0] * 0 + 1, np.where(v[:, 2] > 0, .93, 1.0)], 1)); return wear(glow(m, .06))
def tub():
    n = 18; W0, W1 = V(.74, .48, .24), V(.95, .74, .45); o = []; r0, r1, y0, y1 = .68, .80, .02, .82; hd = {4: .24, 13: .24}                                                                    # staves, two of them longer: the handles
    for i in range(n):
        a0, a1 = i / n * 2 * pi + .012, (i + 1) / n * 2 * pi - .012; t = R(i).uniform(.88, 1.06); h = y1 + hd.get(i, 0); P = []
        for r, y in ((r0, y0), (r1, y1), (r1 + (h - y1) * .1, h), (r1 - .085, h), (r0 - .02, .35)): P.append([(cos(a) * r, y, sin(a) * r) for a in (a0, a1)])
        m = sheet(P, np.clip(W1 * t, 0, 1), 'wood', 1.0, True, sharp=40); m.uv = m.uv * V(1.4, 1.4); o.append(m)
    bot = clean(lathe([(0, .02), (.68, .02)], W0 * .8, n)); wt = clean(lathe([(.755, .62), (.40, .625), (0, .63)], V(.30, .72, .80), n, sharp=89, gloss=1.0)); wt.c = mix(np.broadcast_to(V(.30, .70, .80), wt.v.shape), V(.66, .92, .94), smooth(.3, .76, np.hypot(wt.v[:, 0], wt.v[:, 2]))).astype(F); o += [bot, glow(wt, .22)]; CU = metal(V(.86, .48, .24), .62, (1, .7, .5))
    for y, w in ((.20, .045), (.60, .045)): r = r0 + (r1 - r0) * (y - y0) / (y1 - y0) + .004; o.append(glow(clean(lathe([(r - .01, y - w * 1.2), (r + .030, y - w), (r + .036, y + w), (r - .004, y + w * 1.2)], V(.86, .48, .24), n + 4, sharp=60, gloss=.9)).paint(CU), .10))
    for x, z, r, s_ in ((-.30, -.26, .25, 1), (.26, -.34, .22, 2), (.12, .22, .25, 3)): o.append(yuzufruit(r, 1, s_).turn(20 * s_, 0, 14 * s_).move(x, .70, z)); o.append(clean(sheet([[(x + cos(a) * r * q, .637, z + sin(a) * r * q) for a in np.linspace(0, 2 * pi, 9)] for q in (.9, 1.22)], V(.86, .98, .98), flip=True, gloss=1.0)))
    o.append(blade([(-.24, .90, -.30), (-.10, .98, -.38), (.06, .92, -.46)], .085, G0, G1, n=4, leaf=.4))
    th = np.linspace(-.26, .26, 5); tp = lambda a, r, y: (cos(a) * r, y, sin(a) * r); rows = [(.64, .70), (.70, .86), (.80, .885), (.885, .84), (.875, .58), (.850, .30), (.835, .10)]; tw = sheet([[tp(a - .95, r + .010 * cos(i * 2.2), y - .02 * cos(a * 5)) for i, a in enumerate(th)] for r, y in rows], np.ones((7, 5, 3)), 'cloth', 2.4, True, sharp=80); nq = 4; tw = panel(tw, lambda f, q: np.where(np.isin((f % (6 * nq)) // nq, (4,))[:, None], BL, WH)); tw.leaf += .2; o.append(glow(tw, .12))       # a little towel over the edge
    L0, L1 = V(.66, .40, .18), V(.90, .66, .36); hx = clean(tube([(.36, .72, .10), (.60, .98, .20), (1.02, 1.36, .34)], [.045, .042, .050], L1, 6, sharp=89)); o.append(hx)                                      # the handle of the ladle
    m = join(*o); st = [clean(pipe(line([(x, .72, z), (x + .10, .98, z), (x - .08, 1.26, z - .04), (x + .06, 1.56, z - .06), (x + .0, 1.78, z - .08)], 9), [.0, .055, .075, .055, .0], 4, 11, WH, WH, cap=False, sharp=89)) for x, z in ((-.10, -.05), (.34, .02), (-.42, .05))]
    for s_ in st: s_.leaf += .5; s_.glow += .55; s_.swayby(lambda v: .30 * np.clip((v[:, 1] - .8) / 1.0, 0, 1))
    ro = V(.80, .62, .36); g = [cord(np.stack([cos(a_) * .72, .035 + a_ * 0, sin(a_) * .72], 1), .055, 4, 1.0) for a_ in (np.linspace(0, 2 * pi, 19),)]; return wear(glow(join(m, *g, *straps((0,), (.24, -.20), ro, .060, 30)), .06) + join(*st), max=88)
# ---------- gone fishing
def fishy(L, c0, c1, belly=(.95, .96, .94)):
    """a small fish that hangs head up from (0, 0, 0); its flank looks to +Z"""
    y = -L * A([.06, .16, .34, .55, .74, .86]); hw = L * A([.03, .13, .185, .16, .075, .035]); k = 7; a = np.arange(k + 1) / k * 2 * pi; m = clean(sheet(np.stack([np.stack([cos(a) * w, a * 0 + q, sin(a) * w * .52], 1) for q, w in zip(y, hw)]), c0, sharp=89, gloss=.85)); m.paint(lambda v, n: mix(mix(np.broadcast_to(V(*belly), v.shape), V(*c1), smooth(-.75, -.05, v[:, 0] / (L * .18))), V(*c0), smooth(.05, .75, v[:, 0] / (L * .18))))
    tl = clean(Mesh([(0, -L * .82, 0), (-L * .17, -L * 1.12, .012), (0, -L * 1.0, 0), (L * .17, -L * 1.12, .012)], [(0, 1, 2), (0, 2, 3)], V(*c0) * 1.05)); df = clean(Mesh([(L * .16, -L * .30, 0), (L * .29, -L * .50, 0), (L * .13, -L * .66, 0)], [(0, 1, 2)], V(*c0) * .9)); o = [m, tl, df]
    for s_ in (-1, 1): p = (L * .02, -L * .20, s_ * L * .072); o += [dot(L * .052, (.99, .98, .92), p, (0, 0, s_), 6, rise=.2), dot(L * .030, (.05, .05, .08), (p[0], p[1], p[2] + s_ * L * .014), (0, 0, s_), 5, rise=.2)]
    return glow(join(*o), .10)
def fishline():
    g = np.linspace(0, 2 * pi, 25); r = lambda a: 1.13; o = [clean(cord(np.stack([sin(g) * 1.12, .02 - .06 * cos(g), cos(g) * 1.12], 1), .050, 5, .8))]; K = [((.16, .44, .70), (.52, .80, .92)), ((.94, .40, .14), (1.0, .72, .34)), ((.12, .52, .48), (.52, .84, .72)), ((.40, .42, .62), (.76, .80, .92))]
    for i, (d, L) in enumerate(((0, .80), (30, .66), (-30, .68), (60, .60), (-60, .58), (94, .56), (-94, .58), (150, .54), (-150, .54))): f = fishy(L, *K[(0, 1, 2, 3, 1, 2, 0, 1, 3)[i]]); f.turn(-14, 0, (3, -9, 8, -6, 7, -5, 6, -4, 5)[i]).move(0, -.03 - .06 * cos(np.radians(d)), 1.19).turn(0, d, 0); f.sway = (.06 * np.clip((-.1 - f.v[:, 1]) / .6, 0, 1)).astype(F); o.append(f)
    for i, d in enumerate((15, -15, 45, -45, 77, -77, 122, -122, 180)): a = np.radians(d); o.append(glow(clean(blob(.085, ((.93, .18, .14), WH)[i % 2], (sin(a) * 1.13, .02 - .06 * cos(a), cos(a) * 1.13), 0, sharp=89, gloss=.8)), .12))
    m = join(*o); m.warp(lambda v: np.stack([v[:, 0], v[:, 1] - .12 * np.clip(v[:, 2], 0, 1.2) ** 2, np.where(v[:, 2] > 0, v[:, 2] * .86, v[:, 2])], 1)); return wear(glow(m, .06))
def buckethat():
    C0, C1, OR = V(.38, .50, .34), V(.60, .72, .48), V(.96, .46, .13); n = 26; a = np.arange(n + 1) / n * 2 * pi; wv = .035 * cos(3 * a + .6) + .025 * sin(2 * a); pr = [(.66, .92, 0), (1.13, .735, 1), (1.165, .74, 1), (1.155, .775, 1), (1.02, .845, .7), (.88, .915, .3), (.735, .975, 0), (.725, 1.05, 0), (.700, 1.26, 0), (.655, 1.44, 0), (.625, 1.475, 0), (.60, 1.49, 0), (.34, 1.525, 0), (0, 1.54, 0)]
    P = [np.stack([cos(a) * r * (1 + .012 * cos(5 * a) * (y > 1)), y + wv * w, sin(a) * r], 1) for r, y, w in pr]; m = sheet(np.stack(P), np.stack([np.zeros((n + 1, 3)) + (C0 * .9 if i < 2 else C1 * (.86 if i == 10 else 1)) for i in range(len(pr))]), 'cloth', 2.6, True, sharp=60).vary(.09, 4, 2); o = [m]; ST = V(.97, .94, .82)
    for r, y, w in ((1.09, .812, .85), (.98, .866, .55), (.85, .932, .2)):                                                            # rows of stitches on the brim
        k = 26; b = np.arange(k) / k * 2 * pi; b1 = b + .13; Wv = lambda x: .035 * cos(3 * x + .6) + .025 * sin(2 * x); q = [np.stack([cos(x) * (r + d), y + .012 - d * .45 + Wv(x) * w, sin(x) * (r + d)], 1) for x, d in ((b, -.011), (b1, -.011), (b1, .011), (b, .011))]; v = np.stack(q, 1).reshape(-1, 3); i = np.arange(k)[:, None] * 4; o.append(Mesh(v, np.concatenate([i + A((0, 2, 1)), i + A((0, 3, 2))]), ST, nn=np.repeat(unit(np.stack([cos(b) * .6, b * 0 + .8, sin(b) * .6], 1)), 4, 0)))
    o.append(glow(clean(lathe([(.735, .985), (.752, .995), (.735, 1.16), (.715, 1.17)], OR, n, sharp=70, gloss=.3)), .10))
    for s_ in (-1, 1): o += [clean(rings([(np.stack([cos(t) * q, sin(t) * q], 1), z) for q, z in ((.055, 0), (.045, .02), (.026, .01))], [GOLD, GOLD, (.10, .08, .06)], (.0, (.06, .05, .05)), gloss=.9)).move(s_ * .10, 1.30, .705).turn(0, 90 * k, 0) for t in (np.arange(8) / 8 * 2 * pi,) for k in (1, 3)]                     # air holes
    def fly(c, c1, c2, ang, seed):                                                                                              # a tied fly: feathers, a red head, a hook
        f = [blade([(0, 0, 0), (-.10, .16 + .05 * i, .03), (-.16 - .10 * i, .34 + .03 * i, .0)], .060, c1, c2, n=5, fold=.1, seed=i, leaf=.4, up=(0, 0, 1)) for i in (0, 1, 2)]; h = glow(clean(blob((.065, .085, .06), c, (.01, -.03, .03), 1, sharp=89, gloss=.8)), .12); g = np.radians(np.linspace(170, 400, 7)); k = clean(tube(np.stack([.075 + cos(g) * .075, -.14 + sin(g) * .075, g * 0 + .04], 1), .014, (.85, .87, .90), 4, gloss=.9)); return join(*f, h, k).scale(1.35).move(0, 1.12, .755).turn(0, ang, 0)
    o += [glow(fly((.92, .16, .13), (.16, .52, .80), (.60, .90, .98), 48, 1), .06), glow(fly((.12, .42, .60), (.95, .76, .20), (1.0, .95, .66), 205, 2), .06)]; return wear(glow(join(*o), .07).turn(2, 0, -4))
def rod():
    W0, W1 = V(.58, .36, .15), V(.88, .64, .33); LT, LT1 = V(.40, .19, .09), V(.62, .32, .16); w, d, h = .70, .44, .74; ol = lambda k: roundrect(w * 2 * k, d * 2 * k, .22 * k, 4)[::-1]; q = [(.86, 0), (.95, .10), (1.0, .30), (.96, .55), (.90, h)]; n = len(ol(1)); P = [np.concatenate([(lambda o: np.stack([o[:, 0], o[:, 0] * 0 + y, o[:, 1]], 1))(np.concatenate([ol(k), ol(k)[:1]]))]) for k, y in q]
    b = sheet(np.stack(P), np.ones((5, n + 1, 3)), 'straw', 2.6, sharp=60); b = panel(b, lambda f, m: np.where((((f % (4 * n)) // n + (f % (4 * n)) % n) % 2 == 0)[:, None], W1, W0 * .5 + W1 * .5)); o = [b]
    lid = [(.98, h - .02), (1.02, h + .03), (.98, h + .10), (.60, h + .17), (.0, h + .19)]; PL = [(lambda o_: np.stack([o_[:, 0], o_[:, 0] * 0 + y, o_[:, 1]], 1))(np.concatenate([ol(max(k, .01)), ol(max(k, .01))[:1]])) for k, y in lid]; o.append(sheet(np.stack(PL), W1 * .92, 'straw', 2.6, sharp=50))
    for k, y in ((.985, h - .02), (.90, .03)): z = np.concatenate([ol(k), ol(k)[:1]]); o.append(clean(tube(np.stack([z[:, 0], z[:, 0] * 0 + y, z[:, 1]], 1), .040, LT1, 4, caps=False, sharp=89)))
    o.append(clean(band([(0, h + .20, .10), (0, h + .20, -.20), (0, h + .11, -.44), (0, h - .10, -.462), (0, .30, -.475)], (1, 0, 0), .095, LT, LT1, .012, edge=.02, n=3, gloss=.4))); w_ = roundrect(.27, .22, .05, 2); o.append(glow(clean(rings([(w_, 0), (w_ * .95, .04), (w_ * .64, .04), (w_ * .58, 0)], [GOLD] * 4, gloss=.95, sharp=50)).turn(0, 180, 0).move(0, .46, -.485).paint(MG), .16))
    f = fishy(.92, (.16, .44, .70), (.52, .80, .92)); f.turn(0, 0, 180).turn(0, 0, 24).move(0, 0, 0); fy = f.v[:, 1].max(); o.append(f.move(-.34 - f.v[:, 0].min() * 0 + .10, 1.52 - fy, -.02))                                                                                        # a tail looks out of the lid
    R0 = V(.13, .34, .30); pr = line([(.52, -.10, .20), (.70, .70, .12), (.92, 1.60, -.04), (1.10, 2.35, -.34), (1.16, 2.88, -.86)], 13); o.append(clean(tube(pr, line([.052, .046, .036, .026, .014], 13), V(.80, .50, .20), 6, sharp=89, gloss=.6))); gr = clean(tube(line([(.49, -.24, .215), (.60, .26, .165), (.665, .55, .135)], 4), [.080, .074, .066, .060], V(.88, .66, .40), 7, sharp=60)); o.append(gr)
    for i in (5, 8, 11): T = unit(pr[i + 1] - pr[i - 1]); o.append(glow(clean(tube([pr[i] - T * .045, pr[i] + T * .045], .050 - .002 * i, (.90, .16, .12), 6, sharp=60, gloss=.6)), .10))
    c = pr[3] + A([.02, -.02, -.13]); rl = clean(lathe([(0, -.085), (.15, -.085), (.165, -.06), (.10, -.045), (.10, .045), (.165, .06), (.15, .085), (0, .085)], GOLD, 12, sharp=50, gloss=.95)).turn(0, 0, 90).move(*c).paint(MG); o += [glow(rl, .14), clean(tube([c + A([.08, 0, 0]), c + A([.17, 0, 0]), c + A([.17, .10, -.04]), c + A([.24, .10, -.04])], .022, (.86, .88, .92), 4, gloss=.9))]
    tip = pr[-1]; ln_ = clean(tube(line([tip, tip + A([.0, -.55, -.05]), tip + A([.02, -1.02, -.02])], 5), .012, (.97, .97, .94), 3, sharp=89)); fl = clean(lathe([(0, -.21), (.03, -.20), (.12, -.10), (.150, 0), (.12, .10), (.035, .17), (.030, .30), (0, .31)], (1, 1, 1), 10, sharp=80, gloss=.9)); fl = panel(fl, lambda i, m: np.where((m[:, 1] > 0)[:, None], V(.93, .13, .11), WH)).move(*(tip + A([.02, -1.20, -.02]))); dn = glow(join(ln_, fl), .16); dn.swayby(lambda v: .30 * np.clip((tip[1] - v[:, 1]) / 1.3, 0, 1)); o.append(dn)
    return wear(glow(join(*o, *straps((0,), (.24, -.20), LT1, .070, 26)), .07))
PROPS = dict(capybara_towel=towel, capybara_yuzuring=yuzuring, capybara_tub=tub, capybara_buckethat=buckethat, capybara_fishline=fishline, capybara_rod=rod)
# ---------- the fruit seller: half a melon as a hat, a garland of fruit, a crate with an awning
import wear_kangaroo as _K
from wear_calf import rays as _rays
from wear_lamb import _dangle
from wear_redpanda import _knit
_UPC = A([0, .887, -.462])
_onc = _K.body([[.93, .94, .96, .98, 1.01, 1.05, 1.10, 1.17, 1.24], [1.00, 1.01, 1.02, 1.03, 1.06, 1.09, 1.14, 1.20, 1.29], [1.04, 1.04, 1.04, 1.04, 1.06, 1.09, 1.13, 1.19, 1.29], [1.05, 1.05, 1.05, 1.05, 1.05, 1.07, 1.09, 1.13, 1.19], [1.04, 1.04, 1.04, 1.04, 1.05, 1.07, 1.08, 1.11, 1.13], [1.03, 1.03, 1.03, 1.04, 1.05, 1.06, 1.08, 1.11, 1.13], [1.11, 1.11, 1.11, 1.10, 1.10, 1.10, 1.11, 1.12, 1.14], [1.24, 1.23, 1.19, 1.16, 1.15, 1.14, 1.14, 1.14, 1.16], [1.43, 1.38, 1.29, 1.21, 1.16, 1.15, 1.14, 1.15, 1.20]], .03)
_G0, _G1, _FL0, _FL1 = V(.06, .27, .09), V(.50, .74, .22), V(.80, .07, .10), V(.97, .20, .20)
def melonhat():
    n = 36; el = np.radians([0, 16, 33, 50, 67, 83]); q = R(5); jit = q.uniform(-.09, .09, 99)
    g = _knit([(cos(e) * .955, .88 + sin(e) * .80) for e in el] + [(.0, 1.69)], n, [((1, 1, 1), (1, 1, 1))] * 6); th = lambda m: (np.arctan2(m[:, 2], m[:, 0]) / (2 * pi) * 9) % 1
    g = clean(panel(g, lambda f, m: np.where((np.abs(th(m) - .5 + .10 * sin(m[:, 1] * 19)) < .235 + jit[f % 99] * .8)[:, None], _G0, np.where((np.abs(np.abs(th(m) - .5) - .5) < .10)[:, None], _G1 * V(1.24, 1.10, 1.5), _G1)))); g.gloss += .60
    a = np.arange(n + 1) / n * 2 * pi; rw = [(.962, .89), (.955, .815), (.915, .80), (.880, .615)]; rim = clean(_K.cells([np.stack([cos(a) * r, a * 0 + y, sin(a) * r], 1) for r, y in rw], A([[.93, .97, .78], list(_FL0 * 1.05), list(_FL1)])[:, None], None, True, mat='plain', gloss=.35, sharp=60)); rim.glow += .06; o = [g, rim]
    for i in range(18):                                                                   # seeds in the red edge
        f = (i + .5) / 18 * 2 * pi; y = .73 - .05 * (i % 2); e = A([cos(f), .06, sin(f)]); s_ = dot(.040, (.10, .05, .05), (0, 0, 0), (0, 0, 1), 5, .8, .4); s_.v = s_.v * V(.75, 1.35, 1); s_.nn = None; o.append(clean(s_).turn(0, 90 - np.degrees(f), 0).move(cos(f) * (.905 + (y - .73) * .16), y, sin(f) * (.905 + (y - .73) * .16)))
    o.append(clean(pipe([(0, 1.66, 0), (.02, 1.80, -.02), (.10, 1.93, -.05), (.24, 1.94, -.06), (.28, 1.83, -.03), (.20, 1.77, .02), (.13, 1.83, .05)], [.085, .058, .050, .046, .042, .038, .026], 4, 11, V(.34, .50, .14), V(.62, .70, .28), sharp=89, gloss=.2))); o.append(clean(lathe([(.17, 1.66), (.10, 1.70), (.05, 1.72)], V(.40, .56, .16), 7, sharp=80)))
    o.append(blade([(.02, 1.72, .0), (-.14, 1.84, -.03), (-.33, 1.86, -.05), (-.50, 1.74, -.04)], .15, V(.18, .44, .12), V(.50, .74, .26), n=5, fold=.25, wave=.16, leaf=.5, gloss=.25))
    def notch(v): az = np.degrees(np.abs(np.arctan2(v[:, 0], v[:, 2]))); k = np.exp(-(np.abs(az - 127) / 21) ** 2.6); return np.stack([v[:, 0] * .93, v[:, 1] + .36 * k * smooth(1.45, .88, v[:, 1]), v[:, 2] * 1.0 + .04], 1)
    m = join(*o); m.warp(notch); m.nn = None; return wear(glow(m, .07).turn(6.5, 0, -4).move(0, .03, -.02))
def _lemon(r, k=7): m = clean(lathe([(0, -1.50 * r), (.30 * r, -1.30 * r), (.84 * r, -.68 * r), (1.0 * r, .05 * r), (.78 * r, .78 * r), (.26 * r, 1.26 * r), (0, 1.48 * r)], (1, .84, .14), k, sharp=180, gloss=.45)); return glow(m.paint(lambda v, n: mix(np.zeros_like(v) + V(.96, .62, .04), V(1.0, .90, .24), smooth(-.8, .5, n[:, 2]))), .10)
def _berry(r, k=7):
    """a strawberry that hangs from (0, 0, 0)"""
    pr = [(0, -2.35), (.42, -2.02), (.86, -1.30), (1.0, -.62), (.74, -.16), (0, -.05)]; m = clean(lathe([(a * r, b * r) for a, b in pr], (1, 1, 1), k, sharp=180, gloss=.7)).paint(lambda v, n: mix(np.zeros_like(v) + V(.74, .02, .06), V(.98, .13, .13), smooth(-.7, .6, n[:, 2]))); o = [glow(m, .10)]
    for y, d0, c in ((-.62, (-62, -8, 46), 1), (-1.15, (-36, 20, 74), .90), (-1.68, (-58, 0, 50), .64)):
        for d in d0: f = np.radians(d); e = A([sin(f), -.25, cos(f)]); o.append(clean(dot(r * .105, (1.0, .84, .36), (sin(f) * r * c * 1.0, y * r, cos(f) * r * c), e, 3, rise=.35)))
    return join(*o, petals((0, -.03 * r, 0), (0, 1, 0), r * 1.35, 6, -16, .30, V(.16, .40, .10), V(.46, .74, .22), fold=.1, bend=.1))
def _grapes(r, c0=V(.30, .10, .42), c1=V(.62, .30, .74), seed=0):
    """a bunch of grapes that hangs from (0, 0, 0)"""
    P = [(-1.5, -1.0, .1), (.1, -.8, .7), (1.5, -1.1, .1), (-.85, -2.3, .6), (.85, -2.4, .55), (0, -2.0, 1.3), (.0, -3.7, .6)]; m = heap([(x * r, y * r, z * r, r, 0) for x, y, z in P], c1, 0, sharp=180, gloss=.85); m.nn = None; m.solid(); q = m.v[m.f].mean(1); k = np.argmin(np.linalg.norm(m.v[:, None] - A(P)[None] * r, axis=2), 1); m.nn = unit(m.v - A(P)[k] * r).astype(F); return glow(m.paint(lambda v, n: mix(np.zeros_like(v) + c0, c1, smooth(-.7, .6, n[:, 2] * .6 + n[:, 1] * .4))), .10)
def fruits():
    D = A([0, 45, 90, 135, 180]); at = lambda d, o=0.0: A([sin(np.radians(d)) * (np.interp(abs(d), D, [.98, 1.03, 1.09, 1.20, 1.30]) + o), np.interp(abs(d), D, [-.30, -.23, -.12, -.03, .0]), cos(np.radians(d)) * (np.interp(abs(d), D, [.98, 1.03, 1.09, 1.20, 1.30]) + o)]); o = [clean(tube(np.stack([at(x) for x in np.linspace(-180, 180, 21)]), .040, V(.36, .50, .18), 3, caps=False, sharp=89))]; put = lambda m, d, out=.10: o.append(_dangle(m, at(d), np.radians(d), out, _UPC))
    put(_berry(.215), 0, .16); [put(_berry(.175), d, .14) for d in (70, -70)]
    for d in (25, -25, 101, -101): put(_lemon(.170 if abs(d) < 90 else .160).turn(0, 0, 58 * np.sign(d)).move(.0, -.17, 0), d, .15)
    for d in (47, -47): put(_grapes(.100).move(0, .04, 0), d, .08)
    q = R(3); d = np.concatenate([[8, -8, 15, -15, 36, -36, 58, -58, 84, -84, 116, -116, 128, -128, 158, -158, 172, -172], [-120, 122]]); n = len(d); B = np.stack([at(x, .03) for x in d]); e = np.stack([sin(np.radians(d)), d * 0, cos(np.radians(d))], 1); t = np.stack([cos(np.radians(d)), d * 0, -sin(np.radians(d))], 1); up = np.where(np.arange(n) % 2 == 0, 1, -1) * np.where(np.abs(d) < 40, -1, 1); lv = _rays(B, e * .75 + t * q.uniform(-.8, .8, (n, 1)) + _UPC * (up * .9)[:, None], _UPC * .35 + e, q.uniform(.30, .40, n), .120, V(.14, .40, .10), V(.52, .78, .26), fold=.25, bend=-.12, seed=2, leaf=.5, gloss=.25); o.append(clean(lv)); return wear(glow(join(*o), .06))
def _pineapple(r=.27, h=.74):
    pr = [(.62, 0), (.90, .12), (1.0, .32), (1.0, .55), (.88, .78), (.60, .96), (.18, 1.0)]; b = clean(_knit([(x * r, y * h) for x, y in pr], 9, [(V(.98, .62, .10), V(.70, .34, .06)) if i % 2 else (V(1.0, .72, .16), V(.62, .30, .07)) for i in range(6)])); b.gloss += .25; n = 13; a = np.arange(n) * 2.4; k = np.arange(n) / (n - 1); e = np.stack([cos(a), a * 0, sin(a)], 1); up = A([[0, 1.0, 0]]); L = _rays(e * r * .16 + up * (h * .96), e * (1.05 - .95 * k)[:, None] + up * (.45 + .8 * k)[:, None], up - e * .2, .44 - .06 * k, .070, V(.10, .34, .14), V(.40, .68, .30), fold=.45, bend=-.22, seed=4, leaf=.3, w=(1.0, .72), at=(.25, .62)); return glow(join(b, clean(L)), .06)
def crate():
    W0, W1, RD, WH_ = V(.62, .40, .20), V(.90, .66, .38), V(.90, .14, .16), V(.99, .96, .90); o = []; X, Zz, Y_ = .98, .60, -.20; q = R(7)
    for i, y in enumerate((Y_, Y_ + .235, Y_ + .47)):                                                    # slats, corner posts
        t = lambda: np.clip(W1 * q.uniform(.86, 1.04), 0, 1); o += [box(2 * X, .185, .055, t(), 0, 'wood', (0, y, s_ * Zz)) for s_ in (-1, 1)] + [box(.055, .185, 2 * Zz - .06, t(), 0, 'wood', (s_ * X, y + .01, 0)) for s_ in (-1, 1)]
    for s_ in (-1, 1): o += [box(.15, .74, .055, W0 * 1.06, 0, 'wood', (s_ * (X - .08), Y_ - .02, z * (Zz + .052))) for z in (-1, 1)]
    for s_ in (-1, 1): o += [clean(dot(.026, V(.45, .42, .40), (s_ * (X - .08), Y_ + .09 + .235 * i, -Zz - .082), (0, 0, -1), 4, .8, .4)) for i in range(3)]
    o.append(clean(box(2 * X - .06, .02, 2 * Zz - .06, V(.16, .30, .10), 0, 'plain', (0, .33, 0))))
    f0 = np.radians([-28, 12, 48, 90]); ob = clean(lathe([(max(0, cos(f)), sin(f)) for f in f0], (1, 1, 1), 8, sharp=180, gloss=.4)).paint(lambda v, n: mix(np.zeros_like(v) + V(.93, .40, .03), V(1.0, .62, .13), smooth(-.4, .9, n[:, 1]))); ob.nn = unit(ob.v).astype(F)
    for x, y, z, r, a in ((-.70, .47, -.36, .225, 9), (-.26, .46, -.38, .220, -12), (-.48, .66, -.14, .225, 14), (-.72, .46, .10, .22, 0), (-.34, .47, .32, .22, 5)): o.append(glow(ob.copy().scale(r).turn(a, 0, a).move(x, y, z), .12)); u = unit(A([sin(np.radians(-a)), 1, sin(np.radians(a))])); o.append(clean(dot(.034, V(.28, .46, .12), A([x, y, z]) + u * r * .99, u, 5, rise=.6)))
    o.append(_pineapple(.27, .68).turn(-10, 0, -4).move(.04, .28, -.27)); bn = []                                                 # a hand of bananas
    for i in range(4): t = (i - 1.5) / 1.5; bn.append(clean(pipe([(0, .06, 0), (.10 + .02 * i, .20, -.05), (.30, .22 - .02 * abs(t), -.10), (.50, .10, -.10), (.60, -.06, -.08)], [.040, .085, .105, .090, .028], 4, 6, V(1.0, .82, .14), sharp=60, gloss=.35).paint(lambda v, n: mix(mix(np.zeros_like(v) + V(.96, .66, .05), V(1.0, .88, .24), smooth(-.5, .6, n[:, 1])), V(.36, .24, .08), np.maximum(smooth(.555, .60, v[:, 0]), smooth(.05, .02, v[:, 0]))))).turn(0, 78 - 26 * i, 0).turn(0, 0, 0))
    o.append(glow(join(*bn), .10).turn(0, 28, 0).scale(1.18).move(.44, .47, .10))
    n = 18; xs = np.linspace(-1.17, 1.17, n + 1); sg = np.arange(n) // 2 % 2; zy = [(.60, 1.38), (.41, 1.34), (.23, 1.26), (.08, 1.15), (.05, 1.00)]; sc = np.where(np.arange(n + 1) % 2, -.10, .0); AW = np.stack([np.stack([xs, xs * 0 + y - .04 * (1 - (xs / 1.17) ** 2) * (0 < i < 3) + (sc if i == 4 else 0), xs * 0 + z], 1) for i, (z, y) in enumerate(zy)]); aw = _K.cells(AW, np.where((sg == 0)[None, :, None], RD, WH_) * np.where(np.arange(4) == 3, .92, 1)[:, None, None], None, False, uvk=1.6, sharp=50); aw.leaf += .35; o.append(glow(aw, .10).swayby(lambda v: .05 * smooth(.09, .06, v[:, 2]) * smooth(1.07, .90, v[:, 1])))
    for s_ in (-1, 1): o += [clean(tube([(s_ * 1.045, .02, z), (s_ * 1.075, y, z)], .042, W1 * .95, 5, caps=False, sharp=89)) for z, y in ((.53, 1.36), (.14, 1.18))]
    m = join(*o).move(0, 0, -.10); P = _K.saddle(_onc, 62, .62, -.86, V(.12, .42, .36), V(.16, .52, .44), V(.99, .90, .66), .035, 6, 2, .10); S_ = [_K.strap(_onc, [(-112, z), (-72, z + .02), (72, z + .02), (112, z)], .085, _K.LT0, _K.LT1, 12, .075) for z in (.28, -.52)]; return wear(glow(join(m, P, *S_), .06))
PROPS.update(capybara_melon=melonhat, capybara_fruits=fruits, capybara_crate=crate)
