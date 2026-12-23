"""Clothes that only the panda has: the astronaut and the hermit from the bamboo wood."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wear_fox import *
WH0, WH1, OR, BL, DK, SI = V(.72, .76, .84), V(.97, .975, .98), V(.98, .42, .10), V(.12, .38, .82), V(.13, .14, .19), V(.78, .81, .86); sil = metal(SI, .55, (.92, .96, 1.08))
def mix_(a, b, t): return a * (1 - t) + b * t
# ---------- the astronaut
def spacehelm():
    c = A([0, -.10, 0]); low = lambda az: (lambda q: mix_(-34., 24., smooth(80, 52, q)))(np.abs((np.asarray(az, float) + 180) % 360 - 180)); r0, r1 = 1.27, 1.42
    o = helm(r1, c, (.95, .82, -.16), 27, low, lambda v, nn: mix(np.broadcast_to(WH0, v.shape), WH1, smooth(-.7, .3, nn[:, 1])), V(.86, .89, .94), w=.075, gloss=.7)
    U, E = np.linspace(-50, 50, 13), np.linspace(27, 74, 7); uu, ee = np.meshgrid(U, E); w = np.clip(1 - np.abs(np.linspace(-1, 1, 7)) ** 4, .55, 1)[:, None]; P = ball_(uu * w / np.maximum(cos(rad(ee)), .30) * .80, ee, r1 + .10, c); sh = smooth(-.2, 1.0, (uu / 50 * .7 + (ee - 50) / 40)); C = mix(mix(np.zeros(P.shape) + V(.93, .42, .06), V(1.0, .82, .34), sh), V(.42, .20, .45), smooth(40, 24, ee) * .8); vz = clean(sheet(P, C, gloss=1.0, sharp=85)); vz.glow += .10; o.append(vz)      # the golden visor, pushed up
    E_ = np.concatenate([P[0], P[1:-1, -1], P[-1][::-1], P[1:-1, 0][::-1], P[:1, 0]]); o.append(clean(tube(E_, .055, SI, 5, caps=False, gloss=.9)).paint(sil))
    s1 = ball_([-26, -12], [66, 58], r1 + .115, c); s2 = ball_([-34, -26], [44, 40], r1 + .115, c); gl = clean(sheet(np.stack([ball_([-30, -30, -28], [40, 50, 60], r1 + .112, c), ball_([-21, -20, -16], [40, 50, 60], r1 + .112, c)], 1), (1, .97, .86), flip=False, gloss=1)); gl.glow += .5; o.append(gl)
    for s_ in (-1, 1):                                                                    # hinges with an earpiece, an orange stripe
        d = turned([(0, -.05), (.30, -.05), (.32, .03), (.29, .10), (.20, .12), (.18, .09), (0, .10)], [WH0, WH0, WH1, SI, SI, OR], 14, gloss=.7); p = ball_(s_ * 92., -4., r1 - .01, c); o.append(aim(d, p, p - c)); a = clean(pipe(np.concatenate([[p + (p - c) * .08], ball_(s_ * A([80., 66.]), A([12., 24.]), r1 + .10, c)]), [.075, .06, .06], 6, 5, SI, gloss=.9)).paint(sil); o.append(a)
    el = np.linspace(80, 205, 12); 
    for x0, x1, cc in ((-.30, -.14, BL), (-.09, .09, OR), (.14, .30, BL)): P = np.stack([np.stack([x + 0 * el, sin(rad(el)) * np.sqrt((r1 + .012) ** 2 - x * x), cos(rad(el)) * np.sqrt((r1 + .012) ** 2 - x * x)], 1) + c for x in (x0, x1)], 1); o.append(clean(sheet(P, cc, gloss=.6)))
    an = A([.62, 1.02, -.90]); an = c + unit(an - c) * (r1 - .02) if 0 else ball_(180 - 34., 38., r1 - .02, c); o += [clean(lathe([(.10, 0), (.10, .05), (.05, .09), (.022, .12), (.022, .46), (0, .46)], SI, 7, sharp=50, gloss=.9)).paint(sil).move(*an), clean(blob(.085, (1.0, .25, .12), tuple(an + A([0, .51, 0])), 1, gloss=.8))]; o[-1].glow += .7
    m = squash(o, c, (1, .97, .95)); m.glow += .06; return wear(m)
def spacering():
    n = 28; o = []; a = np.arange(n + 1) / n * 2 * pi; k = 7                                 # quilted white cloth, a silver lock, an orange line
    P, C = [], []
    for r, y, q in ((1.02, -.10, 0), (1.22, -.12, .02), (1.42, -.22, .05), (1.50, -.36, .06), (1.44, -.48, .05), (1.24, -.50, .03), (1.05, -.42, 0)): w = 1 + q * np.abs(np.sin(a * 7)) ** .7; P.append(np.stack([cos(a) * r * w, a * 0 + y, sin(a) * r * w], 1)); C.append(mix(np.zeros((n + 1, 3)) + WH0, WH1, .25 + .75 * np.abs(np.sin(a * 7)) ** .5))
    o.append(clean(sheet(np.stack(P)[::-1], np.stack(C)[::-1], sharp=80, gloss=.15))); L = turned([(1.0, -.12), (1.24, -.12), (1.27, -.08), (1.27, -.02), (1.23, .0), (1.23, .07), (1.19, .11), (1.10, .13), (1.0, .12)], [SI * .6, SI * .85, SI, SI * 1.15, OR, SI * 1.1, SI * 1.15, SI * .9], n, gloss=.9); L.glow += .08; o.append(L)
    for i, d in enumerate((38, -38, 142, -142)): e = A([sin(rad(d)), 0, cos(rad(d))]); cc = [BL, V(.90, .12, .12), BL, V(.90, .12, .12)][i]; o.append(aim(turned([(.17, 0), (.17, .07), (.13, .09), (.13, .16), (.10, .19), (0, .19)], [SI, SI * 1.1, cc * .7, cc, cc], 10, gloss=.8), e * 1.42 + A([0, -.33, 0]), e))
    b = rcube(.52, .34, .20, .06, 1, WH1, gloss=.5).move(0, -.17, 0); b = join(clean(b), *[clean(dot(.055, q, (x, y, .10), (0, 0, 1), 7, .9, .5)) for x, y, q in ((-.15, .07, V(.95, .15, .12)), (0, .07, V(1.0, .76, .15)), (.15, .07, V(.15, .75, .35)))], clean(sheet(A([[(-.19, -.02, .104), (.19, -.02, .104)], [(-.19, -.11, .104), (.19, -.11, .104)]]), V(.25, .75, .92), gloss=1, glow=.35))); o.append(b.turn(10, 0, 0).move(0, -.52, 1.50))
    m = join(*o); m.glow += .06; return wear(m)
def jetpack():
    o = []; pr = [(0, -.66), (.20, -.66), (.27, -.60), (.31, -.46), (.31, .36), (.285, .50), (.20, .66), (.09, .77), (0, .80)]; fire = []
    for s_ in (-1, 1):
        t = turned(pr, [WH0, WH0, WH1, WH1, WH1, OR, OR, OR][:len(pr) - 1], 14, gloss=.75); bd = clean(lathe([(.313, .22), (.325, .23), (.325, .33), (.313, .34)], BL, 14, sharp=60, gloss=.7)); b2 = clean(lathe([(.313, -.42), (.33, -.40), (.33, -.33), (.313, -.31)], SI, 14, sharp=60, gloss=.9)).paint(sil); nz = clean(lathe([(.12, -.84), (.255, -.94), (.275, -.92), (.17, -.72), (.17, -.64)], SI * .62, 12, sharp=50, gloss=.9)).paint(metal(SI * .62, .5, (1, .95, .95))); hole = clean(lathe([(.25, -.925), (.10, -.80), (0, -.80)][::-1], V(1.0, .55, .12), 12)); hole.glow += .8
        fl = lathe([(0, -1.62), (.07, -1.42), (.17, -1.14), (.205, -1.00), (.16, -.90)], (1, 1, 1), 9, sharp=85); fl.warp(lambda v: v * V(1, 1, 1) + np.stack([.03 * sin(v[:, 1] * 9 + s_), v[:, 1] * 0, .03 * cos(v[:, 1] * 8)], 1)); fl.paint(lambda v, nn: mix(mix(np.broadcast_to(V(1.0, .95, .60), v.shape), V(1.0, .62, .12), smooth(-.95, -1.15, v[:, 1])), V(.98, .26, .06), smooth(-1.15, -1.55, v[:, 1]))); fl = clean(fl); fl.glow += 1.0; fl.swayby(lambda v: .10 * smooth(-.95, -1.6, v[:, 1])); o.append(join(t, bd, b2, nz, hole, fl).move(s_ * .38, 0, 0))
        fn = clean(sheet(A([[(s_ * .66, .02, 0), (s_ * .66, -.52, 0)], [(s_ * .98, -.36, 0), (s_ * .96, -.66, 0)]]), OR, gloss=.6)); fn = join(fn.copy().move(0, 0, .025), flipf(fn.copy()).move(0, 0, -.025), clean(tube([(s_ * .66, .02, 0), (s_ * .98, -.36, 0), (s_ * .96, -.66, 0), (s_ * .66, -.52, 0)], .035, OR * .9, 4))); o.append(fn)
    bx = rcube(.44, .82, .40, .10, 1, SI, gloss=.6).move(0, -.40, .04); o.append(clean(bx)); pn = clean(rcube(.30, .44, .10, .04, 1, BL, gloss=.7)).move(0, -.12, -.20); o.append(pn)
    for y, q in ((.20, V(.20, .90, .45)), (.08, V(1.0, .78, .18)), (-.04, V(.98, .22, .15))): d = clean(dot(.045, q, (0, y, -.255), (0, 0, -1), 7, .9, .5)); d.glow += .45; o.append(d)
    m = join(*o).turn(66, 0, 0).move(0, .47, -.34); s1 = [girth(z, .085, WH0 * .8, WH1, r=1.05) for z in (.10, -.66)]; m = join(m, *s1); m.glow += .06; return wear(m)
# ---------- the hermit from the bamboo wood
G0, G1, G2 = V(.10, .30, .10), V(.30, .56, .16), V(.62, .80, .30); B0, B1 = V(.62, .44, .20), V(.90, .74, .42)
def bleaf(path, w, c0, c1, up=(0, 1, 0), n=5, seed=0, fold=.35):
    """a bamboo leaf: long, pointed, folded along its rib"""
    p = line(path, n); T = unit(np.gradient(p, axis=0)); S_ = unit(np.cross(T, A(up, float))); N = np.cross(S_, T); t = np.linspace(0, 1, n); ww = (w * np.clip(sin(pi * (t * .93 + .07) ** .62), 0, 1) ** .9)[:, None]; k = R(seed).uniform(.90, 1.08); c = mix(np.zeros((n, 3)) + A(c0), A(c1), t) * k; return sheet(np.stack([p - S_ * ww + N * ww * fold * -.6, p + N * 0, p + S_ * ww - N * ww * fold * .6], 1), np.clip(np.stack([c * .92, c * 1.20, c], 1), 0, 1), leaf=.9, sharp=80, gloss=.22, flip=True)
def leafhat():
    q = R(3); o = [clean(lathe([(1.0, .74), (.60, 1.04), (0, 1.42)], G0 * 1.1, 14, sharp=80)), clean(lathe([(0, 1.34), (.58, .98), (.96, .72)], B0 * .8, 14, sharp=80))]; y = lambda r: 1.46 - .66 * r ** .95
    for j, (k, r0, r1, w, c0, c1) in enumerate(((13, .52, 1.40, .215, G0, G1), (11, .26, 1.05, .185, G0 * 1.25, G1 * 1.18), (8, .03, .66, .150, G1 * .9, G2))):
        for i in range(k): t = (i + .5 * (j % 2) + q.uniform(-.12, .12)) / k * 2 * pi; e = A([sin(t), 0, cos(t)]); l = q.uniform(.94, 1.06); dr = q.uniform(.02, .16) * (1 if j == 0 else .3); P = [e * r0 + UP * (y(r0) + .03 * j), e * (r0 + r1 * l) / 2 + UP * (y((r0 + r1) / 2) + .06 + .035 * j), e * r1 * l + UP * (y(r1) - dr + .02 * j)]; o.append(bleaf(P, w, c0, c1, seed=i + 20 * j))
    a = np.arange(23) / 22 * 2 * pi; o.append(clean(tube(np.stack([cos(a) * .70, a * 0 + y(.70) + .115, sin(a) * .70], 1), .030, B1, 4, caps=False, gloss=.4))); st = clean(lathe([(.085, 1.40), (.075, 1.66), (.092, 1.68), (.092, 1.71), (.070, 1.73), (.062, 1.90), (.078, 1.92), (.078, 1.95), (.05, 1.96), (0, 1.95)], V(.50, .70, .22), 8, sharp=50, gloss=.45)); o.append(st)
    for t, l, up in ((.5, .52, .40), (2.6, .46, .46), (4.6, .50, .30)): e = A([sin(t), 0, cos(t)]); o.append(bleaf([UP * 1.92 + e * .03, UP * (1.94 + up * .8) + e * l * .5, UP * (1.92 + up * .75) + e * l], .085, G1, G2 * 1.1, seed=int(t * 9)))
    rk = clean(tube([(cos(z) * .092, 1.60, sin(z) * .092) for z in np.arange(9) / 8 * 2 * pi], .028, V(.86, .16, .12), 4, caps=False)); o.append(rk); m = join(*o); m.glow += .07; return wear(m.turn(-3, 0, 4))
def teapot():
    t = np.arange(33) / 32 * 2 * pi; r = clean(tube(np.stack([cos(t) * 1.07, 0 * t, sin(t) * 1.07], 1), .055, V(.80, .14, .12), 5, caps=False)); r = panel(r, lambda i, mm: np.where((np.floor(np.arctan2(mm[:, 2], mm[:, 0]) / (2 * pi / 32)) % 2 == 0)[:, None], V(.74, .74, .74), V(1.05, 1.05, 1.05))); o = [r]; JA = V(.36, .72, .50)
    for d in (24, 40, 56, 180, 164, 196, 90, 74): 
        for s_ in ((-1, 1) if d < 180 and d > 60 or d < 60 else (1,)): e = A([sin(rad(d * s_)), 0, cos(rad(d * s_))]); o.append(clean(blob(.105 if d in (40, 180, 90) else .082, JA if d not in (24, 90, 180) else B1 * V(.95, .72, .6), tuple(e * 1.10), 1, gloss=.8)))
    W0, W1, IN = V(.80, .85, .92), V(.98, .985, .97), V(.12, .26, .66); n = 18; b = clean(lathe([(0, -.36), (.20, -.36), (.22, -.32), (.37, -.20), (.44, 0), (.40, .17), (.28, .27), (.22, .29)], W1, n, sharp=60, gloss=.95)).paint(lambda v, nn: mix(np.broadcast_to(W0, v.shape), W1, smooth(-.8, .2, nn[:, 1]))); b = b; o_ = turned([(.408, .165), (.404, .18), (.34, .235), (.33, .24)], [IN] * 3, n, gloss=.9); b = join(b, o_, turned([(.21, -.365), (.232, -.355), (.232, -.31), (.22, -.31)], [IN] * 3, n, gloss=.9)); ld = turned([(.25, .28), (.25, .31), (.18, .37), (.06, .41), (.04, .43), (.075, .47), (.06, .52), (0, .54)], [IN, W1, W1, W1, IN, IN, IN], 14, sharp=60, gloss=.95); T = [b, ld, clean(pipe([(.34, -.08, 0), (.56, -.02, 0), (.62, .16, 0), (.76, .30, 0)], [.13, .095, .065, .055], 8, 8, W1, gloss=.95)), clean(tube(line([(-.36, .16, 0), (-.58, .24, 0), (-.72, .04, 0), (-.60, -.17, 0), (-.38, -.16, 0)], 9), .048, IN, 6, gloss=.95))]
    lf = []                                                                              # a twig of bamboo painted in blue
    for x, y, a, l in ((-.02, .02, 40, .17), (.04, .03, -20, .19), (-.10, -.06, 205, .15), (.07, -.09, -70, .15), (-.05, .06, 120, .13)): d = A([cos(rad(a)), sin(rad(a))]); s_ = A([-d[1], d[0]]); lf.append(clean(sheet(np.stack([np.concatenate([(A([x, y]) + d * l * u + s_ * w * v), [0]]) for u in (0, .4, 1) for v, w in ((-1, .040 * (u == .4)), (1, .040 * (u == .4)))]).reshape(3, 2, 3), IN, flip=True, gloss=.9)))
    tl = join(*lf); rr = lambda v: np.sqrt(np.clip(.448 ** 2 - v[:, 0] ** 2 - .75 * v[:, 1] ** 2, .01, 1)); tl.v[:, 2] = rr(tl.v) + .006; T.append(tl); T = join(*T); T.glow += .06; T = T.turn(4, -12, 6).scale(1.02).move(0, -.60, 1.44); o.append(T)
    for x in (-.30, .24): o.append(clean(tube(line([(x * .75, .02, 1.08), (x * .8, -.18, 1.32), (x * .55, -.33, 1.42)], 5), .030, V(.80, .14, .12), 4)))
    m = join(*o); m.glow += .05; return wear(m)
def shoot(h, r, seed=0):
    """a bamboo shoot: brown sheaths laid over each other, green at the tip"""
    n = 10; pr = [(r * .80, 0), (r, h * .16)]; c = []; k = 5
    for i in range(k): t = i / k; y = h * (.16 + .74 * t); rr = r * (1 - t) ** .75 * 1.0 + .02; r2 = r * (1 - (i + 1) / k) ** .75 + .02; pr += [(rr * 1.06, y), (rr * .90 * .6 + r2 * .4, y + h * .148 * .96), (r2 * .90, y + h * .148)]
    pr.append((0, h * 1.02)); m = lathe(pr, (1, 1, 1), n, sharp=60, gloss=.25); S0, S1 = V(.40, .24, .13), V(.80, .62, .38); q = np.repeat(np.arange(len(pr)), n + 1); f = np.where(q < 2, .4, ((q - 2) % 3) / 2.0); y = m.v[:, 1] / h; m.c = np.clip(mix(mix(np.zeros_like(m.v) + S0, S1, f), mix(np.zeros_like(m.v) + V(.24, .42, .14), V(.62, .78, .32), f), smooth(.55, .95, y)), 0, 1).astype(F); m = clean(m); B, D, U = [], [], []
    for i in range(k - 1): t = i / k + .06; y = h * (.16 + .74 * t) + h * .10; a = i * 2.4 + seed; e = A([cos(a), 0, sin(a)]); rr = r * (1 - t) ** .75; B += [e * rr * .98 + UP * (y - .02)]; D.append(e * .55 + UP); U.append(e)
    return join(m, leaflets(B, D, U, h * .20, r * .20, S1 * .9, V(.50, .66, .26), leaf=.6, seed=int(seed * 9)))
def basket():
    n, k = 20, 7; a = np.arange(n + 1) / n * 2 * pi; P, C, H = [], np.zeros((k, n, 3)), .98
    for i in range(k + 1): t = i / k; r = .50 + .17 * t ** .8; w = 1 + .035 * (((np.arange(n + 1) % n) + i) % 2 * 2 - 1); P.append(np.stack([cos(a) * r * 1.08 * w, a * 0 + H * t, sin(a) * r * .92 * w], 1))
    ii, jj = np.meshgrid(np.arange(k), np.arange(n), indexing='ij'); C[:] = np.where(((ii + jj) % 2 == 0)[..., None], B1, B0 * 1.05); C[[2, 5]] = np.where(((ii + jj) % 2 == 0)[[2, 5]][..., None], V(.44, .62, .24), V(.24, .42, .14)); o = [clean(cells(np.stack(P), C, None, mat='plain', gloss=.30, sharp=50))]
    for y, r, w in ((.03, .51, .060), (.98, .685, .070)): o.append(clean(tube([(cos(t) * r * 1.08, y, sin(t) * r * .92) for t in np.arange(21) / 20 * 2 * pi], w, B1 * .95, 6, caps=False, gloss=.4)))
    o.append(clean(lathe([(.66, .80), (0, .82)], V(.20, .13, .08), 12)).scale(1, 1, .9)); S_ = [((-.02, .02), 1.42, .27, 4, -8), ((.36, -.12), 1.05, .20, -18, -10), ((-.37, -.10), 1.12, .21, 18, -12), ((.20, .28), 1.10, .19, -10, 12), ((-.24, .30), .92, .18, 12, 14)]
    for i, ((x, z), h, r, rz, rx_) in enumerate(S_): o.append(shoot(h, r, i * 1.7).turn(rx_, 0, rz).move(x, .62, z))
    for t, l in ((.6, .60), (2.4, .62), (3.7, .66), (5.3, .60)): e = A([sin(t), 0, cos(t)]); o.append(bleaf([e * .40 + UP * .90, e * .66 + UP * 1.18, e * (.40 + l) + UP * 1.02], .115, G1, G2, seed=int(t * 7)))
    m = join(*o).turn(-9, 0, 0).move(0, -.20, -.40); L0, L1 = V(.12, .34, .20), V(.22, .56, .32); m = join(m, girth(-.02, .085, L0, L1, r=1.05), girth(-.80, .085, L0, L1, r=1.05), clean(band([(s2 * .0 + x, y, z) for x, y, z in ((0, .02, .30), (0, .44, .235), (0, .80, .19))], (1, 0, 0), .09, L0, L1, .01, edge=.02, n=3)) if 0 else girth(-.40, .06, L0, L1, r=1.04)); m.glow += .07; return wear(m)
PROPS = dict(panda_spacehelm=spacehelm, panda_spacering=spacering, panda_jetpack=jetpack, panda_leafhat=leafhat, panda_teapot=teapot, panda_basket=basket)
