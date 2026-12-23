"""Clothes that only the tiger has: the lion dance and the boxing champion."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wear_fox import *
RD0, RD1, YE, FL0, FL1, GR = V(.58, .04, .06), V(.90, .12, .10), V(1.0, .72, .16), V(.86, .80, .66), V(.995, .97, .90), V(.06, .56, .42)
def pom(c, r, c0, c1, n=110, seed=0): b, f = pompom(c, r, V(*c0), V(*c1), n, seed, .44, .42, .75); return join(b, f)
def jingle(r, n=12, slit=True):
    """a round sleigh bell round the origin, its slit below and in front"""
    m = clean(lathe([(0, -r), (.62 * r, -.78 * r), (.96 * r, -.26 * r), (r * 1.0, -.10 * r), (r * 1.10, -.05 * r), (r * 1.10, .06 * r), (r * .98, .10 * r), (.70 * r, .72 * r), (.22 * r, .98 * r), (.20 * r, 1.14 * r), (0, 1.16 * r)], n=n, gloss=.95, sharp=50)).paint(metal(GOLD, .72)); m.glow += .13; o = [m]
    if slit: g = rad(np.linspace(-8, -120, 5)); q = np.stack([g * 0, sin(g), cos(g)], 1) * r * 1.02; w = A([.09 * r, 0, 0]); DK = (.18, .08, .04); o += [clean(sheet(np.stack([q - w, q + w], 1), DK)), dot(.17 * r, DK, q[0] * 1.005, q[0], 6, rise=.01)]
    return join(*o)
def scale_(B, D, U, r, wide, c0, c1, rim, seed=0):
    """round scales: B = middle of the upper edge, D = way down, U = way it looks (n, 3); the lower border has its own colour"""
    B, D, U = A(B, float), unit(A(D, float)), unit(A(U, float)); X = unit(np.cross(D, U)); k = len(B); q = R(seed).uniform(.93, 1.05, (k, 1, 1)); pt = lambda t, x, h: B + D * r * t + X * wide * x + U * h; rows = [[pt(0, -1, 0), pt(0, 0, .02), pt(0, 1, 0)], [pt(.52, -1.0, .035), pt(.60, 0, .085), pt(.52, 1.0, .035)], [pt(.78, -.74, .045), pt(.92, 0, .080), pt(.78, .74, .045)], [pt(.90, -.72, .02), pt(1.12, 0, .045), pt(.90, .72, .02)]]; v = np.stack([p for w in rows for p in w], 1).reshape(-1, 3); i = np.arange(k)[:, None] * 12; f = np.concatenate([i + A(t) for a in range(3) for b in range(2) for t in ((a * 3 + b, a * 3 + b + 3, a * 3 + b + 4), (a * 3 + b, a * 3 + b + 4, a * 3 + b + 1))]); c0, c1, rim = (np.zeros((k, 3)) + A(c, float) for c in (c0, c1, rim)); C = np.stack([c0] * 3 + [c1] * 3 + [(c1 + rim) / 2] * 3 + [rim] * 3, 1) * q; return Mesh(v, f, np.clip(C, 0, 1).reshape(-1, 3), sharp=75, gloss=.28)
# ---------- the lion dance
def lionhead():
    n = 22; a = np.arange(n + 1) / n * 2 * pi; pr = line([(.80, .74), (.86, .92), (.84, 1.12), (.73, 1.34), (.52, 1.50), (.27, 1.58), (0, 1.60)], 9); pr[-1, 0] = 0; P = [np.stack([cos(a) * r, a * 0 + y, sin(a) * r * 1.04], 1) for r, y in pr]; o = [clean(cells(P, RD1, None, gloss=.25))]; f, late = [], []; mt = metal(GOLD, .72)
    for j, (y, k, c) in enumerate(((1.13, 9, YE), (1.33, 8, V(.96, .36, .10)), (1.50, 6, YE))):                              # golden scales on the back of the head
        t = rad(np.linspace(175 + 10 * j, 365 - 10 * j, k)); r = np.interp(y + .10, pr[:, 1], pr[:, 0]) + .012; B = np.stack([cos(t) * r, t * 0 + y + .10, sin(t) * r], 1); e = np.stack([cos(t), t * 0 + .35 + .3 * j, sin(t)], 1); D = np.stack([cos(t) * (.12 + .28 * j), t * 0 - 1, sin(t) * (.12 + .28 * j)], 1); o.append(scale_(B, D, e, .27, .17 - .012 * j, c * V(.86, .62, .5), c, FL1 if j != 1 else YE, j))
    b = clean(tube([(cos(t) * .86, .82, sin(t) * .89) for t in np.arange(17) / 16 * 2 * pi], .115, FL1, 6, caps=False)); b.leaf += .5; o.append(b); q = spread(b, 230, 3, lambda p, nn: (np.hypot(p[:, 0], p[:, 2]) > .84) & (p[:, 1] > .70)); f.append(fluff(q[0], q[1], .115, .085, FL0, FL1, seed=2, wild=.6))
    # the face: a broad golden muzzle with white teeth, big round eyes, brows of fur, a mirror and a horn
    U = np.linspace(-1, 1, 13); lip = lambda k, y, z: np.stack([U * .62 * k, y + .10 * np.abs(U) ** 2.2 + .04 * cos(U * pi * 1.0), .74 + z * (1 - np.abs(U) ** 2.4) ** .55 - .30 * np.abs(U) ** 3], 1); J = sheet(np.stack([lip(.86, 1.16, .10), lip(.98, 1.13, .30), lip(1.04, 1.06, .42), lip(1.06, .98, .46), lip(1.03, .915, .44), lip(.96, .90, .38), lip(.9, .92, .1)])[::-1], A([RD1, YE, YE, YE, RD1, RD1, RD0])[::-1][:, None] * np.ones((1, 13, 1)), gloss=.5, sharp=75); o.append(clean(J)); q = spread(J, 60, 5, lambda p, nn: (p[:, 1] < .95) & (nn[:, 2] > -.2)); f.append(fluff(q[0], q[1] * .4 + A([0, -.55, .5]), .13, .085, FL0, FL1, seed=7, wild=.35))
    o.append(clean(blob((.17, .12, .12), GR, (0, 1.17, 1.14), 1, gloss=.8)).paint(lambda v, nn: mix(np.broadcast_to(GR * .6, v.shape), GR * V(1.6, 1.35, 1.4), smooth(-.4, .8, nn[:, 1]))))
    for s_ in (-1, 1):
        c, nn = A([s_ * .37, 1.34, .72]), unit(A([s_ * .34, .22, 1.0])); o += [clean(dot(.255, GOLD, c - nn * .05, nn, 12, .95, .25)).paint(mt), clean(dot(.215, V(.99, .98, .94), c, nn, 12, .9, .55)), dot(.115, V(.06, .05, .07), c + nn * .085 - A([s_ * .03, .02, 0]), nn, 10, 1.0, .35), dot(.036, V(1, 1, 1), c + nn * .125 + A([.045, .05, 0]), nn, 6, 1, .3)]; o[-1].glow += .6; o[-3].glow += .1
        P = line([c + A([-s_ * .24, .14, .05]), c + A([0, .27, .02]), c + A([s_ * .27, .20, -.10]), c + A([s_ * .36, .04, -.20])], 7); br = clean(tube(P, [.035, .06, .068, .068, .06, .05, .03], GR, 5)); o.append(br); f.append(fluff(P.repeat(5, 0) + R(5).normal(size=(35, 3)) * .02, np.zeros((35, 3)) + A([s_ * .35, .75, .5]), .13, .085, FL0, FL1, seed=11 + s_, wild=.4))
        o.append(clean(blob((.13, .11, .08), V(.98, .50, .55), (s_ * .50, 1.12, .95), 0, sharp=89, gloss=.3)))
    c, nn = A([0, 1.50, .60]), unit(A([0, .55, .85])); o += [clean(dot(.155, GOLD, c - nn * .01, nn, 12, .95, .25)).paint(mt), clean(dot(.105, V(.66, .88, .98), c + nn * .026, nn, 10, 1.0, .2))]; o[-1].glow += .25; o[-2].glow += .1
    hp = line([(0, 1.54, .30), (0, 1.80, .32), (0, 2.02, .22), (0, 2.16, .04)], 9); hr = np.linspace(.17, .03, 9) * A([1, 1.08] * 4 + [1]); h = clean(tube(hp, hr, GOLD, 8, gloss=.9, sharp=80)).paint(mt); h.glow += .12; o.append(h)
    late += [pom((s_ * .30, 1.72, -.02), .135, (.72, .05, .08), (.98, .22, .18), 60, 3 + s_) for s_ in (-1, 1)] + [pom((0, 1.63, -.34), .165, FL0, FL1, 80, 8), pom((0, 1.36, -.70), .15, (.72, .05, .08), (.98, .22, .18), 70, 9)]
    m = bake_ao(join(*o), 40, .6, False); m = join(m, *f, *late); m.glow += .08; return wear(m.turn(-2, 0, 0).move(0, -.10, 0).scale(1.08), noao=True)
def bigbells():
    t = np.arange(41) / 40 * 2 * pi; r = cord(np.stack([cos(t) * 1.09, .02 * sin(6 * t), sin(t) * 1.09], 1), .105, 7, 2.2); r.c = np.clip(mix(np.zeros_like(r.c) + RD0, RD1 * 1.08, smooth(.3, 1, r.c[:, 0])), 0, 1).astype(F); o, l = [r], []; at = lambda d, x=1.20, y=-.05: A([sin(rad(d)) * x, y, cos(rad(d)) * x])
    o.append(jingle(.34, 16).turn(6, 0, 0).move(0, -.46, 1.26)); o.append(clean(tube([(cos(q) * .10, -.10 + sin(q) * .10, 1.22) for q in np.arange(9) / 8 * 2 * pi], .032, GOLD, 5, caps=False)).paint(metal(GOLD, .72)))
    C = [((.72, .05, .08), (.99, .24, .18)), ((.90, .52, .08), (1.0, .84, .30)), ((.03, .38, .30), (.14, .74, .55))]
    for i, d in enumerate((30, 84, 138)):
        for s_ in (-1, 1): p = at(d * s_, 1.21, -.03); l.append(pom(p, .185, *C[i % 3], 75, i * 2 + s_ + 1))
    l.append(pom(at(180, 1.21), .185, *C[1], 75, 33))
    for d in (57, 111, 160):
        for s_ in (-1, 1): p = at(d * s_, 1.23, -.17); o.append(jingle(.155, 9).turn(0, d * s_, 0).move(*p))
    m = bake_ao(join(*o), 40, .6, False); m = join(m, *l); m.glow += .07; return wear(m, noao=True)
def lionback():
    G, P, uu, vv = drape(.58, -1.52, (66, 86), r=1.10, nc=14, nr=10, folds=8.2, amp=.030); sw = lambda v: .26 * np.clip((.3 - v[:, 2]) / 1.9, 0, 1) ** 2; base = clean(cells(P, RD1, 1 - .15 * vv, True, mat='plain', sharp=80)); o, f = [base], []; COL = [YE, V(.97, .38, .10), GR, YE, V(.97, .38, .10), GR, YE]
    for i in range(7):                                                                    # rows of scales like tiles, the last row lies highest
        v0 = .02 + i * .132; k = 9 + (i % 2); u = np.linspace(-1, 1, k) * (.90 if i % 2 == 0 else .985); vv0 = np.full(k, v0); B = G(u, vv0, .035); D = G(u, vv0 + .03, .035) - B; U = np.stack([B[:, 0], B[:, 1] + 1, B[:, 2] * 0], 1); c = COL[i]; o.append(scale_(B, D, U, .36, 1.22 * rad(66 + 20 * v0) / k * 1.0, c * V(.74, .60, .50), c, FL1 if i % 3 else V(1.0, .93, .60), i))
    u = np.linspace(-1, 1, 21); E = np.concatenate([G(np.full(9, -1.0), np.linspace(0, .94, 9)), G(u, np.ones(21)), G(np.full(9, 1.0), np.linspace(.94, 0, 9))]); hm = clean(tube(E, .075, FL1, 5)); hm.leaf += .5; o.append(hm); q = spread(hm, 260, 4); f.append(fluff(q[0], q[1] * .8 + A([0, -.05, -.35]), .13, .10, FL0, FL1, seed=3, wild=.6))
    g = arc(-66, 66, 12, 1.16, .60); o.append(clean(tube(g, .085, GOLD, 6, gloss=.7)).paint(metal(GOLD, .72)))
    for i, (z, r, c0, c1) in enumerate(((.42, .19, (.72, .05, .08), (.99, .22, .18)), (.05, .21, FL0, FL1), (-.34, .20, (.72, .05, .08), (.99, .22, .18)), (-.72, .19, FL0, FL1))): f.append(pom((0, .24 + .4 * r, z), r, c0, c1, 95, i))
    tp = line([(0, .12, -1.10), (0, .42, -1.24), (0, .74, -1.18), (0, .98, -1.02)], 8); tl = clean(tube(tp, [.14, .13, .12, .11, .11, .11, .12, .10], RD1, 7, sharp=80)); tl = panel(tl, lambda i, mm: np.where((np.floor(mm[:, 1] / .13) % 2 == 0)[:, None], V(1.0, 1.0, 1.0), V(1.08, 5.2, 1.4))); o.append(tl); tf = clean(blob((.20, .24, .20), FL1, (0, 1.10, -.98), 1)); tf.leaf += .5; o.append(tf); q = spread(tf, 130, 6); C = np.where((q[0][:, 1:2] > 1.17), V(.99, .24, .16), FL1); f.append(fluff(q[0], q[1] + A([0, .8, .1]), .22, .13, C * .88, C, seed=5, wild=.35))
    m = bake_ao(join(*o), 40, .6, False); m = join(m, *f); m.swayby(sw); m.glow += .07; return wear(m, noao=True)
# ---------- the boxing champion
BL0, BL1, WH, RR0, RR1 = V(.05, .13, .42), V(.12, .32, .80), V(.97, .97, .95), V(.50, .02, .04), V(.90, .09, .09)
def headgear():
    c = A([0, -.12, 0]); low = lambda az: (lambda q: mix_(mix_(-16., -42., smooth(150, 95, q)), 20., smooth(66, 46, q)))(np.abs((np.asarray(az, float) + 180) % 360 - 180)); r = 1.40
    o = helm(r, c, (.95, 1.00, -.06), 28, low, lambda v, nn: mix(np.broadcast_to(BL0, v.shape), BL1, smooth(-.9, .3, nn[:, 1])), BL1 * 1.15, w=.105, gloss=.5); o[0] = o[0]
    o.append(pad(c, r, 0, 31, 37, 13.5, .15, RR1, RR0 * 1.3, 24))                         # cushions: forehead, cheeks, back of the head
    for s_ in (-1, 1): o.append(pad(c, r, s_ * 80, -14, 23, 20, .13, RR1, RR0 * 1.3, 18))
    el = np.linspace(48, 178, 13); P = np.stack([np.stack([x * .24 + 0 * el, sin(rad(el)) * (r + .055 - .06 * x ** 4), cos(rad(el)) * (r + .055 - .06 * x ** 4)], 1) + c for x in (-1, -.6, .6, 1)], 1); C = np.zeros((12, 3, 3)) + A([BL0 * 1.3, WH, BL0 * 1.3]); o.append(clean(cells(P, C, None, False, mat='plain', gloss=.45, sharp=75)))
    st = starline(20, .48, .02, .42); s_ = clean(rings([(st, 0), (inset(st, .03), .05)], [GOLD, GOLD1], (.07, GOLD1), gloss=.95, sharp=50)).turn(-31, 0, 0); s_.move(*ball_(0., 31., r + .15, c)); s_.glow += .20; o.append(s_)
    for y in (26, 12, -2):                                                                # laced up at the back
        for q in (-1, 1): p = ball_([180 - 9 * q, 180, 180 + 9 * q], [y + 4, y, y - 4], A([r + .07, r + .10, r + .07]), c); o.append(clean(tube(p, .034, RR1, 4)))
    m = squash(o, c, (1, .96, .93)); m.glow += .06; return wear(m)
def mix_(a, b, t): return a * (1 - t) + b * t
def medal():
    Bc, Rc = V(.10, .30, .78), V(.90, .12, .12); n = 26; o = []; f = rad(np.linspace(-150, 150, n)); s_ = np.linspace(-1, 1, n)
    for sd in (-1, 1):
        t = np.linspace(0, 1, 16); an = rad(180 - 176 * t); dn = smooth(.55, 1, t); r = 1.09 + .06 * dn; p = np.stack([sd * sin(an) * r * (1 - .10 * dn), .04 - .66 * dn ** 1.3, -(-cos(an)) * r + .10 * dn], 1); e = np.stack([sd * sin(an), 0 * t + .1, cos(an)], 1); T = unit(np.gradient(p, axis=0)); W = unit(np.cross(e, T)) * (1 if sd > 0 else -1); w = np.interp(t, [0, .5, 1], [.17, .18, .13]); xs = [-1, -.62, -.24, .24, .62, 1]; Q = np.stack([p + W * (w * x)[:, None] + unit(e) * .02 * (1 - x * x) for x in xs], 1); C = np.zeros((15, 5, 3)) + A([Bc, WH, Rc, WH, Bc]); g = cells(Q, C, None, sd < 0, mat='cloth', uvk=3, gloss=.2, sharp=85); o.append(g)
    mt = metal(GOLD, .70); L = 30; q = np.arange(L) / L * 2 * pi; ci = np.stack([cos(q), sin(q)], 1); sc = 1 + .025 * cos(q * 15)[:, None]; r = .46; d = clean(rings([(ci * r * .97, -.05), (ci * r * sc, -.015), (ci * r * sc, .03), (ci * r * .92, .065), (ci * r * .82, .065), (ci * r * .78, .035)], [GOLD] * 6, (.035, GOLD), gloss=1, sharp=42)).paint(mt); st = starline(20, .48, .015, .56); s1 = clean(rings([(st, .03), (inset(st, .035), .085)], [GOLD1, GOLD1], (.115, GOLD1), gloss=1, sharp=40)).paint(metal(GOLD1, .8)); lo = []
    for k in range(5): a_ = rad(200 + 0 * k)
    ringk = clean(tube([(cos(z) * .10, r + .06 + sin(z) * .10, 0) for z in np.arange(10) / 9 * 2 * pi], .035, GOLD, 5, caps=False, gloss=1)).paint(mt); bc = clean(rings([(ci * r * .97, 0), (ci * r * .5, .02)], [GOLD * .85] * 2, (.02, GOLD * .85), gloss=1)).turn(0, 180, 0).move(0, 0, -.05); md = join(d, s1, ringk, bc); md.glow += .20; o.append(md.turn(-6, 0, 3).move(0, -1.12, 1.34)); cl = clean(rcube(.30, .15, .09, .03, 1, GOLD, gloss=1)).paint(mt).turn(-6, 0, 0).move(0, -.60, 1.27); cl.glow += .15; o.append(cl); m = join(*o); m.glow += .06; return wear(m)
def glove():
    """one boxing glove: fist down, cuff up, thumb to +X"""
    g = [S.ell((0, -.30, 0), (.40, .43, .36)), S.ell((0, -.02, -.02), (.33, .30, .30)), S.chain([(.30, .06, .08), (.40, -.14, .14), (.34, -.36, .18)], [.115, .135, .12]), S.cone((0, .16, 0), (0, .34, 0), .235, .245)]; f = lambda p: S.smin(S.smin(S.smin(g[0](p), g[1](p), .2), g[2](p), .05), g[3](p), .1); crease = lambda v: np.exp(-((v[:, 1] + .12 + .10 * v[:, 0]) / .035) ** 2) * (v[:, 2] < -.1)
    m = solid_(f, (-.5, -.8, -.45), (.62, .62, .45), .04, 400, lambda v, nn: mix(mix(np.broadcast_to(RR0, v.shape), RR1, smooth(-.7, .3, nn[:, 1] - .3 * nn[:, 2] + .2)), RR0, crease(v) * .8), gloss=.75); cu = clean(lathe([(.245, .28), (.285, .30), (.300, .38), (.300, .54), (.285, .60), (.24, .60), (.20, .42)], WH, 14, sharp=60, gloss=.3)); cu = panel(cu, lambda i, mm: np.where((np.abs(mm[:, 1:2] - .46) < .05) & (np.hypot(mm[:, 0], mm[:, 2]) > .28)[:, None], RR1, V(1, 1, 1))) if 0 else cu; bd = clean(lathe([(.302, .43), (.312, .44), (.312, .49), (.302, .50)], YE, 14, sharp=60, gloss=.8)); return join(m, cu, bd)
def gloves():
    o = []; g = glove(); a = g.copy().turn(0, 150, 0).turn(10, 0, 58).scale(1.22).move(.62, .42, -.42); o += [a, mirror(a)]; w = lambda p: clean(tube(line(p, 9), .036, WH, 5)); c = [(.18, .70, -.42), (.10, .86, -.50), (0, .74, -.58), (-.10, .86, -.50), (-.18, .70, -.42)]; b = bow_(.40, .30, .13, 9, V(.80, .80, .80), WH, small=0, kn=.07).turn(-16, 0, 0).move(0, .82, -.60); o += [w(c), b]
    for s_ in (-1, 1): o.append(clean(tube(line([(s_ * .03, .78, -.62), (s_ * .10, .60, -.80), (s_ * .16, .38, -.92), (s_ * .15, .18, -.98)], 6), .034, WH, 5)).swayby(lambda v: .10 * np.clip((.8 - v[:, 1]) / .6, 0, 1)))
    G, P, uu, vv = drape(.42, -1.22, (60, 74), r=1.10, nc=12, nr=8, folds=6, amp=.02); C = np.zeros((8, 12, 3)) + BL1; C[:, [0, 11]] = V(1.0, .76, .26); C[-1] = V(1.0, .76, .26); C[0] = V(1.0, .76, .26); o.append(cells(P, C, None, True, sharp=80).swayby(lambda v: .15 * np.clip((.2 - v[:, 2]) / 1.4, 0, 1) ** 2)); m = join(*o); m.glow += .07; return wear(m)
PROPS = dict(tiger_lionhead=lionhead, tiger_bigbells=bigbells, tiger_lionback=lionback, tiger_headgear=headgear, tiger_medal=medal, tiger_gloves=gloves)
