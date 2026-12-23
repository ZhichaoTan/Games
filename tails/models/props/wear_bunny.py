"""Clothes that only the bunny has: the magician (top hat, red bow tie, fan of cards) and the flower fairy (bellflower cap, petal collar, butterfly wings). Spaces: see common.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
MG = metal(GOLD, .78)
def loopy(p, n):
    """a smooth closed line of n points through p"""
    p = A(p, float); k = len(p); q = np.concatenate([p[-3:], p, p[:3]]); s = line(q, (k + 5) * 12 + 1)[36:36 + k * 12]; return loop2(s, n)
def flat(o, z, c, c1=None, **k):
    """a flat piece with the outline o that looks to +Z; c1 = colour in its middle"""
    m = A(o).mean(0); return clean(rings([(A(o), z)], [c], (z, c if c1 is None else c1), **k))
def straps(xs, zs, c, w=.062, a0=18, a1=86, n=6, r=1.065, **k):
    """belts from a thing on the back down both flanks"""
    o = []
    for s_ in (-1, 1):
        for z in zs: f = np.radians(np.linspace(a0, a1, n))[::s_]; o.append(clean(band(np.stack([s_ * sin(f) * r, -1 + cos(f) * r, f * 0 + z], 1), (0, 0, 1), w, V(*c) * .76, V(*c) * 1.08, .010, n=3, gloss=.40, **k)))
    return o
# ---------- the magician
def suit(kind, s):
    """heart, spade, diamond or club, s high, looks to +Z"""
    RD, BK = (.88, .09, .12), (.11, .10, .15); t = np.arange(18) / 18 * 2 * pi; H = np.stack([.52 * sin(t) ** 3 * 1.0, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 32], 1) * s
    if kind == 'heart': return flat(H[::-1], 0, RD, gloss=.4)
    if kind == 'dia': return flat(A([(0, .54), (-.20, .24), (-.40, 0), (-.20, -.24), (0, -.54), (.20, -.24), (.40, 0), (.20, .24)]) * s, 0, RD, gloss=.4)
    st = flat(A([(0, .1), (-.05, -.2), (-.20, -.52), (.20, -.52), (.05, -.2)]) * s, -.002, BK, gloss=.4)
    if kind == 'spade': return join(flat((H * [.94, -.86] + [0, .06 * s]), 0, BK, gloss=.4), st)
    d = np.arange(10) / 10 * 2 * pi; return join(st, *[flat(np.stack([cos(d) * .235 + x, sin(d) * .235 + y], 1) * s, .001 * i, BK, gloss=.4) for i, (x, y) in enumerate(((0, .27), (-.25, -.09), (.25, -.09)))])
def tophat():
    B0, B1 = V(.085, .080, .135), V(.17, .155, .25); n = 22; pr = [(.50, .80), (.545, .795), (.90, .800), (1.005, .850), (1.035, .895), (1.010, .925), (.95, .900), (.66, .850), (.605, .870), (.585, 1.05), (.592, 1.40), (.620, 1.75), (.690, 2.13), (.716, 2.19), (.700, 2.24), (.640, 2.250), (0, 2.22)]
    m = clean(lathe(pr, B1, n, sharp=52, gloss=.62)); a = np.arctan2(m.v[:, 2], m.v[:, 0]); r = np.hypot(m.v[:, 0], m.v[:, 2]); sh = .5 + .5 * cos(2 * a + .5); m.c = np.clip(mix(np.broadcast_to(B0, m.v.shape), B1 * 1.25, sh * .8 * smooth(.8, 2.1, m.v[:, 1]) + .2), 0, 1).astype(F); m.c[(r > .99)] = V(.30, .27, .42)
    m.warp(lambda v: v + np.stack([v[:, 0] * 0, np.where(v[:, 1] < .95, np.clip((np.hypot(v[:, 0], v[:, 2]) - .62) / .4, 0, 1) ** 1.5 * (.13 * cos(2 * np.arctan2(v[:, 2], v[:, 0])) - .02), 0), v[:, 2] * 0], 1))
    rb = clean(lathe([(.600, .858), (.628, .875), (.622, 1.10), (.610, 1.165), (.590, 1.175)], (.90, .12, .14), n, sharp=75, gloss=.55)); rb.c *= (.88 + .16 * sin(np.arctan2(rb.v[:, 2], rb.v[:, 0]) * 3 + 1)[:, None] ** 2); rb.c = np.clip(rb.c, 0, 1).astype(F); rb.glow += .10; o = [m, rb]
    for y in (.868, 1.168): g = clean(lathe([(.612, y - .018), (.640, y), (.612, y + .018)], GOLD, n, sharp=89, gloss=.9)).paint(MG); g.glow += .12; o.append(g)
    b = bow_(.24, .19, .12, 8, small=0, kn=.05).move(0, 1.02, -.67); b.glow += .10; o.append(b)                 # a bow at the back, a card in the band at the side
    w = roundrect(.40, .58, .06, 3); cd = [flat(w, .012, (.99, .975, .93)), flat(w[::-1] * [1, 1], -.012, (.99, .975, .93)), suit('heart', .27).move(0, .06, .02), suit('heart', .27).turn(0, 180, 0).move(0, .06, -.02)]
    c = join(*cd); c.glow += .08; o.append(c.turn(0, 0, -16).turn(4, 0, 0).move(0, 1.36, .715).turn(0, 52, 0)); m = join(*o); m.glow += .04; return wear(m.turn(6, 0, -7))
def bowtie():
    n = 30; a = np.arange(n + 1) / n * 2 * pi; W0, W1 = V(.82, .82, .86), V(.985, .98, .96); BK = V(.11, .10, .15); fl = np.clip(cos(a - pi / 2), 0, 1) ** 6                      # stiff white collar, open in front, black satin band round it
    rows = [np.stack([cos(a) * r, y + a * 0 + k * fl, sin(a) * r], 1) for r, y, k in ((1.0, -.15, 0), (1.075, -.17, 0), (1.085, .02, 0), (1.09, .16, .02), (1.055, .175, .02), (1.02, .10, 0))]; col = clean(sheet(np.stack(rows), np.stack([np.zeros((n + 1, 3)) + c for c in (W0 * .9, W0, W1, W1, W1, W0)]), flip=True, gloss=.25, sharp=60)); bd = clean(lathe([(1.082, -.112), (1.108, -.098), (1.112, .040), (1.088, .056)], BK, n, gloss=.55, sharp=80)); o = [col, bd]
    for s_ in (-1, 1):                                                                       # the two points of the collar
        f = A([.10, .30, .50]) * s_; P = [[(sin(x) * 1.105, .15, cos(x) * 1.105) for x in f], [(sin(x) * 1.16, .00 - .10 * (1 - abs(abs(x) - .28) / .25), cos(x) * 1.17) for x in f * [1.1, 1, .9]]]; q = clean(sheet(P, W1, gloss=.25)); q.glow += .04; o.append(q)
    b = bow_(.68, .46, .34, 13, V(.70, .06, .09), V(.97, .20, .19), small=.80, kn=.125).turn(-4, 0, 0).move(0, -.10, 1.27); b.glow += .20; o.append(b)
    w = roundrect(.26, .27, .06, 2); bk = clean(rings([(w, 0), (w * .96, .045), (w * .66, .045), (w * .62, 0)], [GOLD] * 4, gloss=.95, sharp=50)).turn(0, 180, 0).move(0, -.03, -1.100).paint(MG); bk.glow += .14; o.append(bk); m = join(*o).scale(1.045); m.glow += .05; return wear(m)
def cards():
    IV, RD, GO = V(.985, .965, .91), V(.80, .10, .14), GOLD; w = roundrect(.80, 1.16, .11, 3); o = []; K = [(0, 'heart', 0), (-1, 'spade', 1), (1, 'club', 1), (-2, 'dia', 2), (2, 'heart', 2)]
    for i, kd, z in K:
        c = [flat(w, .018, RD, RD * 1.05, gloss=.45), flat(w * [.86, .90], .024, IV), flat(w * [.80, .855], .029, RD, RD * 1.08, gloss=.45), flat(A([(0, .40), (-.24, 0), (0, -.40), (.24, 0)]), .036, IV), flat(A([(0, .24), (-.14, 0), (0, -.24), (.14, 0)]), .042, RD)]      # its back looks to the head
        q = clean(rings([(w, -.018), (w, .018)], [IV * .86] * 2, sharp=30)); f = [flat(w, .018, IV * .97, IV, gloss=.3)]
        if i == 0: f += [suit(kd, .66).move(0, .06, .026)]
        else: x = -np.sign(i) * -1; f += [suit(kd, .40).move(-x * .16 if 0 else x * -.13, .27, .026), suit(kd, .17).move(x * -.13, -.10, .026)]
        b = join(*c, q, join(*f).turn(0, 180, 0)); o.append(b.move(0, 1.04, 0).turn(0, 0, -i * 25).move(0, -.02 - .02 * abs(i), .062 * z))
    fan = join(*o); fan.glow += .20; fan.turn(-10, 0, 0).move(0, .0, -.03)
    VL = V(.16, .14, .24); hd = clean(rcube(.86, .42, .46, .12, 1, VL, 1, gloss=.35)).move(0, -.10, 0); t = clean(rcube(.94, .10, .54, .04, 1, GO, gloss=.95)).move(0, .26, 0).paint(MG); t.glow += .12; g = clean(suit('dia', .30)); g.c = (g.c * 0 + V(*GO)).astype(F); g.glow += .25; g.turn(0, 180, 0).move(0, .085, -.236); m = join(fan, hd, t, g, *straps((0,), (.0,), (.80, .11, .15), .11, 20)); m.glow += .05; return wear(m)
# ---------- the flower fairy
def bluebell():
    V0, V1, V2 = V(.30, .22, .74), V(.47, .40, .95), V(.84, .80, 1.0); L, k = 6, 6; n = L * k; a = np.arange(n + 1) / n * 2 * pi + .3; u = np.abs(((np.arange(n + 1) / k) % 1) * 2 - 1); tip = 1 - u                        # tip = 1 in the middle of a lobe
    pr = [(.10, 1.66, 0), (.33, 1.615, 0), (.49, 1.46, .1), (.555, 1.24, .25), (.585, 1.03, .5), (.68, .87, 1), (.86, .80, 1), (1.02, .835, 1)]; P, C = [], []
    for i, (r, y, w) in enumerate(pr): q = max(0, i - 4) / 3; e = 1 - q * .27 * (1 - tip ** .7) + .035 * cos(np.arange(n + 1) / k * 2 * pi + pi) * w * (i < 6); P.append(np.stack([cos(a) * r * e, y + q * .07 * (1 - tip) + 0 * a - .10 * q ** 2 * (tip > .9), sin(a) * r * e], 1)); c = mix(np.broadcast_to(V0, (n + 1, 3)), V1, np.zeros(n + 1) + smooth(1.7, 1.1, np.array(y))) if 0 else np.zeros((n + 1, 3)) + (V0 * (1 - i / 7) + V1 * (i / 7)); c = mix(c, V2, np.clip(q ** 1.3 * .75, 0, 1) * np.ones(n + 1)); c = c * (1 - .16 * (u > .95) * w)[:, None] * (1 + .08 * (tip > .95))[:, None]; C.append(np.clip(c, 0, 1))
    m = clean(sheet(np.stack(P), np.stack(C), gloss=.22, sharp=75)); m.leaf += .35; m.glow += .10; ins = clean(lathe([(.565, 1.10), (.56, .84)], V(.60, .54, .96), 18)); o = [m, ins]
    G0, G1 = V(.20, .44, .13), V(.50, .74, .26)
    for i in range(6): b = i * pi / 3 + .1; e = A([cos(b), 0, sin(b)]); o.append(blade([e * .05 + A([0, 1.69, 0]), e * .24 + A([0, 1.70, 0]), e * .43 + A([0, 1.56, 0]), e * .62 + A([0, 1.42, 0]), e * .74 + A([0, 1.44, 0])], .125, G0, G1, n=6, fold=.2, leaf=.4, seed=i))
    st = clean(pipe([(0, 1.62, 0), (.02, 1.86, -.02), (-.06, 2.08, -.08), (-.26, 2.20, -.16), (-.46, 2.12, -.20), (-.52, 1.98, -.20)], [.085, .055, .048, .042, .036, .030], 6, 11, G0, G1, gloss=.2)); o.append(st)
    bd = clean(lathe([(.03, .17), (.085, .13), (.105, .02), (.115, -.09), (.175, -.17), (.10, -.12), (0, -.05)], V1, 10, sharp=70, gloss=.2)); bd.c = mix(np.broadcast_to(V1, bd.v.shape), V2, smooth(-.02, -.17, bd.v[:, 1])).astype(F); bd.glow += .12; o += [bd.turn(0, 0, 8).move(-.54, 1.86, -.20), clean(blob((.075, .05, .075), G1, (-.53, 2.0, -.20), 0)), clean(blob(.040, (1.0, .84, .36), (-.54, 1.75, -.20), 0))]
    o.append(blade([(0, 1.88, -.02), (.18, 2.04, .02), (.36, 2.08, .04), (.56, 1.98, .04)], .12, G0, G1, n=6, fold=.25, leaf=.4))
    for x, y, r in ((.6, 1.33, .034), (2.3, 1.13, .042), (4.5, 1.36, .040), (5.4, 1.10, .034), (3.5, 1.22, .03)): rr = np.interp(y, [1.03, 1.24, 1.46], [.590, .560, .495]); e = A([cos(x), .15, sin(x)]); d = clean(blob((r, r * 1.2, r), (.93, .95, 1.0), tuple(A([cos(x) * rr, y, sin(x) * rr])), 0, gloss=1.0, sharp=89)); d.glow += .25; o.append(d)
    m = join(*o); m.glow += .05; return wear(m.turn(5, 0, -8))
def petalring(k, r0, y0, L, W, dn, c0, c1, ph=0.0, cup=.10, seed=0, n=4):
    """a round of k broad soft petals that lie on the shoulders: they start on the ring r0 at y0 and go outwards and down by dn"""
    q = R(seed); o = []
    for i in range(k):
        a = (i + ph) / k * 2 * pi + q.normal() * .03; l = L * q.uniform(.92, 1.08); T = np.linspace(0, 1, n); w = W * A([.50, .96, 1.0, .52] if n == 4 else [.42, .88, 1.0, .74, .12]); e = A([sin(a), 0, cos(a)]); s_ = A([cos(a), 0, -sin(a)]); P, C = [], []; tw = q.uniform(-.06, .06)
        for t, ww in zip(T, w):
            c = e * (r0 + l * (t * .80)) + A([0, y0 + .10 * sin(pi * t) - dn * t ** 1.5, 0]); up = A([0, 1, 0]) * .8 + e * .5
            P.append([c + s_ * ww * x + up * (cup * (abs(x) ** 2 - .4) * (1 - .5 * t) + tw * x * t) - e * .10 * L * (abs(x) > .9) * (t > .8) for x in (-1, -.5, 0, .5, 1)]); C.append([np.clip((V(*c0) * (1 - t ** .8) + V(*c1) * t ** .8) * (1.05 if x == 0 else 1 - .05 * abs(x)), 0, 1) for x in (-1, -.5, 0, .5, 1)])
        o.append(sheet(P, A(C), sharp=80))
    m = clean(join(*o)); m.leaf += .40; return m
def petals_():
    o = [petalring(9, 1.04, -.06, .66, .42, .30, (.86, .20, .42), (1.0, .66, .74), .5, seed=1), petalring(9, 1.03, .05, .47, .35, .06, (.93, .32, .46), (1.0, .82, .80), 0, seed=2)]; G0, G1 = V(.20, .44, .13), V(.50, .74, .26)
    for i in range(9): a = (i + .02) / 9 * 2 * pi; e = A([sin(a), 0, cos(a)]); o.append(blade([e * 1.05 + A([0, -.13, 0]), e * 1.38 + A([0, -.20, 0]), e * 1.72 + A([0, -.46, 0])], .16, G0, G1, n=5, fold=.2, leaf=.4, seed=i))
    ring = clean(lathe([(1.0, -.10), (1.075, -.08), (1.09, .04), (1.05, .13), (1.0, .14)], G1 * .9, 26, sharp=80)); o.append(ring); k = 18
    for i in range(k): a = i / k * 2 * pi; r = .062 if i % 2 else .078; b = clean(blob(r, (1.0, .80, .30) if i % 2 else (1.0, .93, .74), (sin(a) * 1.10, .125, cos(a) * 1.10), 0, sharp=89, gloss=.7)); b.glow += .12; o.append(b)
    m = join(*o); m.glow += .10; m.swayby(lambda v: .05 * np.clip((np.hypot(v[:, 0], v[:, 2]) - 1.15) / .5, 0, 1)); return wear(m.scale(1.05))
def wing(o, root, C, spots, veins, cup=.16):
    """a butterfly's wing in the XY plane: thin sheet, dark rim with light spots, veins"""
    root = A(root, float); n = len(o); z = lambda q: cup * np.sum((q - root) ** 2, 1) / 2.4 - .0; S_ = [1.0, .835, .80, .45]; P, K = [], []
    for s_, c in zip(S_, C): q = root + (o - root) * s_; q = np.concatenate([q, q[:1]]); P.append(np.stack([q[:, 0], q[:, 1], z(q)], 1)); K.append(np.zeros((n + 1, 3)) + A(c))
    P.append(np.zeros((n + 1, 3)) + A([*root, 0])); K.append(np.zeros((n + 1, 3)) + A(C[-1])); m = clean(sheet(np.stack(P), np.stack(K), flip=True, gloss=.30, sharp=85)); m.leaf += .42; m.glow += .20; L = [m]; DK = A(C[0])
    for i, r in spots:
        q = root + (o[i] - root) * .905; zq = float(z(q[None])[0])
        for s_ in (-1, 1): d = dot(r, (1.0, .96, .86), (q[0], q[1], zq + s_ * .014), (0, 0, s_), 6, rise=.0); d.glow += .25; L.append(d)
    for i in veins:
        t = A([.10, .45, .84]); q = root + (o[i] - root) * t[:, None]; q[1] += A([-(o[i] - root)[1], (o[i] - root)[0]]) * .035; L.append(clean(tube(np.stack([q[:, 0], q[:, 1], z(q)], 1), [.026, .019, .012], DK * 1.3, 3, caps=False, sharp=89)))
    return join(*L)
def wings():
    DK = (.13, .09, .34); u = loopy([(0, 0), (.06, .42), (.34, .98), (.80, 1.42), (1.30, 1.62), (1.66, 1.52), (1.70, 1.16), (1.48, .78), (1.22, .48), (.80, .20), (.36, .02)], 26); l = loopy([(0, .06), (.36, .16), (.82, .22), (1.18, .10), (1.36, -.18), (1.26, -.50), (1.02, -.70), (.84, -.60), (.70, -.66), (.44, -.44), (.16, -.12)], 22)
    C1 = [DK, (.15, .11, .40), (.24, .44, .95), (.34, .84, .98), (.74, .96, .98)]; C2 = [DK, (.20, .11, .44), (.62, .32, .92), (.95, .52, .86), (1.0, .82, .88)]; iu = [int(np.argmin(np.linalg.norm(u - A(p), axis=1))) for p in ((.62, 1.28), (1.05, 1.53), (1.45, 1.61), (1.70, 1.36), (1.62, .98), (1.38, .66))]; il = [int(np.argmin(np.linalg.norm(l - A(p), axis=1))) for p in ((1.05, .16), (1.32, -.03), (1.34, -.34), (1.14, -.63))]
    a = wing(u, (0, 0), C1, list(zip(iu, (.055, .070, .085, .085, .070, .055))), [iu[0], iu[2], iu[5]]).turn(0, 0, 3); b = wing(l, (0, .06), C2, list(zip(il, (.055, .070, .070, .055))), il[1:3]).move(0, .02, .05); h = join(a, b); h.turn(0, 26, 0).turn(-13, 0, 0).move(.09, .30, 0); m = join(h, mirror(h)); m.swayby(lambda v: .22 * np.clip((np.hypot(v[:, 0], v[:, 1] - .3) - .3) / 1.6, 0, 1) ** 1.5)
    bd = clean(pipe([(0, .20, .34), (0, .26, .10), (0, .22, -.18), (0, .12, -.46)], [.07, .125, .115, .05], 8, 9, (1.0, .84, .42), (1.0, .70, .42), gloss=.5)); bd.glow += .12; pad = clean(blob((.36, .13, .42), (1.0, .62, .74), (0, .03, 0), 1, sharp=89, gloss=.2)); pad.glow += .06
    fl = [round_((0, .36, -.02), (0, .55, -.8), .27, 6, 22, .50, (.93, .32, .50), (1.0, .84, .86)), dot(.085, (1.0, .80, .28), (0, .40, -.075), (0, .55, -.8), 7, rise=.6)]; m = join(m, bd, pad, *fl, *straps((0,), (.0,), (.98, .58, .72), .085, 16)); m.glow += .05; return wear(m)
PROPS = dict(bunny_tophat=tophat, bunny_bowtie=bowtie, bunny_cards=cards, bunny_bluebell=bluebell, bunny_petals=petals_, bunny_wings=wings)
