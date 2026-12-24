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
# ---------- the ballet dancer
import wear_pig as W_
_BN = W_.Body('bunny', .464, .168, .148, .52); rad = W_.rad; UP_ = A([0, 1., 0])
PK0, PK1, PK2 = V(.84, .26, .47), V(1.0, .58, .75), V(1.0, .86, .92); SV, ICE = V(.74, .80, .92), V(.60, .88, 1.0)
def icy(r, h, c, at, k=4, glow=.42):
    """a cut drop of crystal: two points, sharp facets"""
    m = clean(lathe([(0, -h), (r, -h * .15), (0, h * .75)], c, k, sharp=8, gloss=1.0)).solid(); t = .74 + .40 * ((np.arange(len(m.v)) * 7 % 5) / 4); m.c = np.clip(m.c * t[:, None] + .10 * (t[:, None] > 1.0), 0, 1).astype(F); m.glow += glow; return m.move(*at)
def silver(m, amt=.0): return W_.gilt(m, SV, .42, amt, .10)
def tiara():
    n = 36; az = np.linspace(-180, 180, n + 1); d = np.abs(az); el = np.where(d < 105, 50 - 25 * (d / 105) ** 2, 25 + 11 * smooth(105, 165, d)); p = W_.head('bunny', az[None], el[None], .035, 3)[0]; p[-1] = p[0]; o_ = unit(p * [1, .25, 1]); up = unit(UP_ - o_ * o_[:, 1:2]); P = np.stack([p - up * .055, p - up * .062 + o_ * .040, p + up * .062 + o_ * .048, p + up * .055], 0); o = [W_.face(silver(sheet(P, SV, sharp=50, gloss=1.0), .22), (0, .7, 0))]
    at = lambda f, h=0.0, k=0.0: A([np.interp(f, az, p[:, i]) + np.interp(f, az, up[:, i]) * h + np.interp(f, az, o_[:, i]) * k for i in range(3)])
    for i, (f, H, w) in enumerate(((0, 1.02, 15), (-29, .74, 13), (29, .74, 13), (-54, .54, 11), (54, .54, 11), (-76, .38, 9.5), (76, .38, 9.5))):      # open pointed arches, a drop hangs in each one
        T = at(f, H, .10); ar = [at(f - w, .05, .01), at(f - w * .98, H * .36, .05), at(f - w * .50, H * .74, .08), T, at(f + w * .50, H * .74, .08), at(f + w * .98, H * .36, .05), at(f + w, .05, .01)]; o.append(silver(tube(ar, [.030, .036, .034, .040, .034, .036, .030], SV, 3, caps=False, gloss=1.0, sharp=89))); o.append(icy(.066 + .02 * (i == 0), .125 + .03 * (i == 0), ICE if i % 2 == 0 and i else PK1, T + UP_ * .10)); r = .060 + .075 * H
        o.append(icy(r, r * 2.0, PK1 if i == 0 else ICE if i < 3 else V(1.0, .70, .84), at(f, H * .42, .06), 5 if i < 3 else 4)); o.append(W_.gemstone(.085 if i else .125, PK1 if i % 2 else ICE, tuple(at(f, .0, .045)), at(f, 0, 1.) - at(f, 0, 0), 5, 1.0, .30))
    for f in (-15, 15, -42, 42, -65, 65): x = at(f, .02, .05); q = clean(dot(.046, V(.94, .97, 1.0), x, at(f, 0, 1.) - at(f, 0, 0), 5, 1.0, .7)); q.glow += .35; o.append(q)
    B = at(179.9, 0, .06); o.append(W_.gemstone(.135, PK1, tuple(B), (0, .15, -1), 6, 1.0, .30))             # behind the ears: a stone with three strings of drops
    for f, L in ((180, .52), (163, .34), (-163, .34)): b = at(min(f, 179.9), -.05, .05); e = b + unit(b * [1, 0, 1]) * .16 - UP_ * L * .55; o.append(silver(tube([b, (b + e) / 2 - UP_ * .03, e], .017, SV, 3, caps=False, gloss=1.0))); o.append(icy(.080, .16, ICE if f != 180 else PK1, e - UP_ * .08))
    m = join(*o); m.glow += .06; return wear(m)
def satin(P, t, c0=PK0, c1=PK1, c2=PK2, **k):
    """a satin cloth: t = 0 in its folds, 1 where it shines"""
    t = np.clip(t, 0, 1); return clean(sheet(P, np.where((t < .6)[..., None], mix(np.zeros(t.shape + (3,)) + c0, c1, np.clip(t / .6, 0, 1)), mix(np.zeros(t.shape + (3,)) + c1, c2, np.clip((t - .6) / .4, 0, 1))), gloss=.55, sharp=85, **k))
def ballet():
    n = 34; az = np.linspace(-180, 180, n + 1); a = rad(az); yc = .015 + .17 * smooth(50, 175, np.abs(az)) - .05 * np.exp(-(az / 40.0) ** 2); ys, hs = A([.155, .165, .085, .0, -.085, -.165, -.155]), A([.02, .070, .085, .075, .088, .070, .02]); fo = lambda i: .016 * cos(5 * a + i * 2.1); P = np.stack([W_.around('bunny', az[None], (yc + y * (1 + .10 * sin(2 * a + 1)))[None], (h + fo(i) * (0 < i < 6))[None], 2)[0] for i, (y, h) in enumerate(zip(ys, hs))]); P[:, -1] = P[:, 0]; T_ = A([.30, .95, .45, .75, .38, .90, .25])[:, None] + np.stack([12 * fo(i) for i in range(7)]); T_[:, -1] = T_[:, 0]; o = [W_.face(satin(P, T_), (0, .05, 0))]
    c = W_.around('bunny', A([[0.]]), A([[-.10]]), .19, 0)[0, 0]; w = _BN.out(c); b = bow_(.86, .62, .235, 9, tuple(PK0), tuple(PK1), small=.72, kn=.125); b.glow += .04; tl = []          # the big bow stands upright on the chest
    for s_, L in ((-1, .98), (1, .84)): q = line([(s_ * .03, -.02, .03), (s_ * .16, -.30 * L, .11), (s_ * .27, -.68 * L, .08), (s_ * .40, -1.10 * L, .13)], 8); v = np.linspace(0, 1, 8); w_ = .075 + .125 * smooth(0, .7, v); X = unit(A([1., .30 * s_, 0])); U = np.linspace(-1, 1, 5); Q = np.stack([q + X * (w_ * u)[:, None] + A([0, 0, 1.]) * (.030 * cos(u * 3.4 + v * 3 + s_))[:, None] - UP_ * ((v > .99) * -.13 * (1 - abs(u)))[:, None] for u in U], 1); e = W_.face(satin(Q, .55 + .38 * cos(U[None] * 3.4 + v[:, None] * 3 + s_)), (0, -.4, -3)); e.swayby(lambda p: .10 * np.clip(-p[:, 1] - .15, 0, 1)); tl.append(e)
    o.append(W_.hang(join(b, *tl), _BN, w[1], w[2])); nk = W_.around('bunny', A([[180.]]), A([[.20]]), .11, 0)[0, 0]; k = clean(blob((.20, .15, .13), PK1, tuple(nk), 1, .06, 3, 3)); k.gloss[:] = .5; o.append(k)
    for s_ in (-1, 1):                                                                       # from the knot in the neck two long ends run over the shoulders and hang down at the sides
        f = A([22, 44, 66, 86, 104, 118]) * s_; z = A([.40, .34, .26, .16, .04, -.10]); h = A([.10, .13, .16, .22, .32, .46]); D = W_.drape('bunny', f[None], z[None], 0.0, 2, 1.5)[0]; ax = np.stack([0 * z, 0 * z - 1, z], 1); D = D + unit(D - ax) * h[:, None]; q = line(np.concatenate([[nk + A([s_ * .06, .0, 0])], W_.conv('bunny', 'back', 'neck', D)]), 13); v = np.linspace(0, 1, 13); T = unit(np.gradient(q, axis=0)); cn = W_.conv('bunny', 'back', 'neck', A([[0, -1., .2]]))[0]; N = unit(q - cn); N = unit(N - T * np.sum(N * T, 1, keepdims=True)); X = np.cross(T, N); w_ = .085 + .105 * smooth(0, .35, v); U = np.linspace(-1, 1, 5); Q = np.stack([q + X * (w_ * u)[:, None] + N * (.028 * cos(u * 3.4 + v * 5) + .05 * sin(v * 9) * v * (1 + .5 * u))[:, None] - T * ((v > .99) * .16 * (1 - abs(u)))[:, None] for u in U], 1); e = W_.face(satin(Q, .55 + .38 * cos(U[None] * 3.4 + v[:, None] * 5) + .15 * sin(v * 9)[:, None]), cn); q0 = q[4]; e.swayby(lambda p: .13 * np.clip((np.linalg.norm(p - q[0], axis=1) - .8) / 1.4, 0, 1)); o.append(e)
    m = join(*o); m.glow += .08; return wear(m)
def tutu():
    n = 46; f = np.linspace(-124, 124, n + 1); a = rad(f); d = np.stack([sin(a), cos(a), 0 * a], 1); j = np.arange(n + 1) % 2 * 2 - 1.0; ez = A([0, 0, 1.]); sd = 1 - .16 * smooth(84, 124, np.abs(f)); o = []; keep = None
    for z0, dz, R0, c0, c1, ph in ((-.42, -.16, 2.14, V(1.0, .74, .85), V(1.0, .985, .99), .3), (-.52, -.42, 1.96, V(.99, .58, .75), V(1.0, .87, .94), 1.7), (-.62, -.66, 1.75, V(.96, .42, .64), V(1.0, .73, .85), 3.1), (-.72, -.90, 1.50, V(.86, .24, .50), V(1.0, .56, .74), 4.4)):
        p0 = W_.drape('bunny', f[None], np.full((1, n + 1), z0), .02, 2, 1.5)[0]; ax = A([0, -1., z0]); r0 = np.linalg.norm((p0 - ax)[:, :2], axis=1); wv = .055 * sin(5 * a + ph) + .035 * sin(8 * a - ph); R_ = np.maximum(R0 * sd * (1 + .022 * j + .02 * sin(6 * a + ph)), r0 + .12); rows = [p0]
        for t, am in ((.52, .030), (1.0, .075)): rows.append(ax + d * (r0 + (R_ - r0) * t)[:, None] + ez * (dz * t ** 1.5 + am * j + wv * t)[:, None])
        C = np.stack([mix(np.zeros((n + 1, 3)) + c0, c1, np.clip(np.zeros(n + 1) + t + .10 * j * (t > 0), 0, 1)) for t in (.0, .45, 1.0)]); m = clean(sheet(np.stack(rows), C, sharp=89)); m.leaf += .62; m = W_.face(m, (0, -1, 3)); m.swayby(lambda v: .10 * np.clip(np.linalg.norm(v - ax, axis=1) - 1.2, 0, 1)); m.glow += .24; o.append(m); keep = keep or (rows, dz)
    rows = keep[0]; q = R(3)
    for i in range(2, n - 1, 3):                                                             # small stones that sparkle near the white edge and on the folds
        for t, r, c in ((.90, .046, V(1.0, .97, .99)),) if i % 2 else ((.70, .040, ICE),): x = rows[1][i] * (1 - t) * 2 + rows[2][i] * (2 * t - 1) if t > .5 else rows[1][i]; s = clean(dot(r, c, x - ez * .035, (d[i][0] * .1, d[i][1] * .1, -1), 5, 1.0, .8)); s.glow += .60; o.append(s)
    sb = W_.drape('bunny', np.linspace(-116, 116, 19)[None], np.full((1, 19), -.31), .050, 2, 1.5)[0]; o.append(clean(W_.face(band(sb, (0, 0, 1.), .225, PK2 * .98, PK0, .02, n=5, gloss=.6), (0, -1, -.31)))); b0 = W_.drape('bunny', A([[-72., -48, -24, 0, 24, 48, 72]]), np.full((1, 7), -.31), .115, 0, 1.5)[0]
    for i, x in enumerate(b0): g = clean(dot(.085 if i % 2 else .062, ICE if i % 2 else V(1.0, .97, 1.0), x, x - A([0, -1, -.31]), 6, 1.0, .7)); g.glow += .34; o.append(g)
    bw = bow_(.62, .52, .19, 7, tuple(PK0 * V(1, 1.3, 1.2)), tuple(PK1), small=0, kn=.10); bw.glow += .16; o.append(bw.turn(38, 0, 0).move(0, .27, -1.02))
    for s_ in (-1, 1): e = ribbon([(s_ * .05, .22, -1.05), (s_ * .20, .16, -1.26), (s_ * .33, .07, -1.52), (s_ * .42, -.10, -1.80)], (1, 0, .2 * s_), [.06, .10, .12, .13], tuple(PK0 * V(1, 1.3, 1.2)), tuple(PK1)); e.glow += .14; o.append(e.swayby(lambda v: .08 * np.clip(-v[:, 2] - 1.1, 0, 1)))
    m = join(*o); m.glow += .06; return wear(m)
PROPS.update(bunny_tiara=tiara, bunny_ribbon=ballet, bunny_tutu=tutu)
