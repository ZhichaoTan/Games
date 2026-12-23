"""Clothes that only the crocodile has: the little dentist (head mirror, string of teeth, toothbrush and toothpaste), the child of the Nile (striped head cloth, wide gold collar, winged scarab) and the disc jockey (headphones, pixel glasses, light beads, boombox). Spaces: see common.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from wear_bunny import flat, straps, loopy, MG
def glow(m, k): m.glow = m.glow + F(k); return m
def hoop(r, y, w, c, n=30, m=5, a0=0, a1=360, z=1.0, **k): a = np.radians(np.linspace(a0, a1, n)); return clean(tube(np.stack([cos(a) * r, a * 0 + y, sin(a) * r * z], 1), w, c, m, caps=a1 - a0 < 359, sharp=89, **k))
MINT0, MINT1, WHITE = V(.10, .58, .54), V(.30, .84, .76), V(.95, .97, .98); STEEL = metal((.84, .90, .96), .60, (.92, .98, 1)); PEARL = V(.99, .97, .92)
def disc(r, h, c, n=20, **k): return clean(lathe([(0, -h), (r * .9, -h), (r, -h * .4), (r, h * .4), (r * .9, h), (0, h)], c, n, sharp=50, **k)).turn(90, 0, 0)
def tooth(s, q=1, c0=(.86, .86, .84), c1=PEARL):
    """a milk tooth with two roots, s high, looks to +Z"""
    b = [clean(blob((.42, .34, .30), c1, (0, .16, 0), q, sharp=89, gloss=.95)), clean(blob((.20, .18, .17), c1, (-.19, .40, .02), q - 1, sharp=89, gloss=.95)), clean(blob((.20, .18, .17), c1, (.19, .40, .02), q - 1, sharp=89, gloss=.95))]
    b += [clean(pipe([(s_ * .17, .12, 0), (s_ * .22, -.16, 0), (s_ * .19, -.46, -.02)], [.20, .15, .035], 4 + 2 * q, 2 + 2 * q, gloss=.95)) for s_ in (-1, 1)]; m = join(*b); m.paint(lambda v, n: mix(np.zeros_like(v) + V(*c0), V(*c1), smooth(-.5, .1, v[:, 1]))); return glow(m.scale(s), .10)
# ---------- the little dentist
def headmirror():
    y = .60; o = [hoop(.80, y, .088, MINT1, 34, 6, gloss=.5), hoop(.88, y, .022, WHITE, 34, 3)]; o.append(clean(rcube(.26, .24, .16, .05, 1, MINT0, gloss=.6)).move(0, y - .12, .84)); arm = clean(pipe([(.0, y + .02, .92), (.05, y + .20, 1.02), (.10, y + .40, 1.00)], [.05, .045, .05], 6, 6, gloss=.9)).paint(STEEL); o.append(arm)
    n = 30; dish = clean(lathe([(0, .035), (.14, .040), (.30, .070), (.43, .125), (.475, .145), (.49, .10), (.43, .03), (.25, -.05), (0, -.075)], WHITE, n, sharp=60, gloss=1.0)); dish.paint(lambda v, nn: STEEL(v, nn)); dish = glow(dish, .16).turn(90, 0, 0)
    rim = glow(clean(tube(np.stack([cos(np.linspace(0, 2 * pi, n)) * .485, sin(np.linspace(0, 2 * pi, n)) * .485, np.zeros(n) + .12], 1), .034, GOLD, 5, caps=False)).paint(MG), .14); hole = disc(.085, .02, V(.10, .22, .26)).move(0, 0, .05); st = [glow(blade([(-.22, .20, .16), (-.10, .27, .165), (.04, .30, .16)], .035, WHITE, WHITE, up=(0, 0, 1), n=5, fold=0, leaf=0, gloss=1), .5)]
    o.append(join(dish, rim, hole, *st).turn(-12, 8, 0).move(.12, y + .52, 1.04)); m = join(*o); m.v[:, 2] = m.v[:, 2] * .80 + .16; m.v[:, 0] *= .84; return wear(glow(m.turn(7, 0, 0), .05))
def teethring():
    n = 15; o = [hoop(1.12, .02, .036, MINT0, 40, 4)]; at = lambda a: A([sin(a) * 1.15, -.02, cos(a) * 1.15])
    for i in range(1, n):
        a = i / n * 2 * pi; s = .40 + .05 * cos(a)
        o.append(tooth(s, 1).move(0, -.12, 0).turn(-14, np.degrees(a), 0).move(*at(a)))
        b = (i + .5) / n * 2 * pi; o.append(clean(blob(.085, MINT1 if i % 2 else V(.98, .52, .56), tuple(at(b)), 0, sharp=89, gloss=.9)))
    big_ = tooth(.98, 2).move(0, -.36, 0).turn(-16, 0, 0).move(0, -.08, 1.22); o += [big_, glow(clean(blob((.10, .10, .08), GOLD, (0, .04, 1.26), 1, gloss=.95)).paint(MG), .1)]; k = V(.18, .16, .22)
    o += [clean(blob((.050, .060, .03), k, (s_ * .16, -.24, 1.535), 1, gloss=1)) for s_ in (-1, 1)] + [clean(tube([(-.075, -.335, 1.535), (0, -.375, 1.54), (.075, -.335, 1.535)], .018, k, 4)), *[clean(blob((.05, .032, .02), V(1, .62, .66), (s_ * .27, -.31, 1.50), 1)) for s_ in (-1, 1)]]
    m = join(*o); return wear(glow(m, .08))
def toothbrush():
    L = 1.75; H = []; body = clean(pipe([(-L, 0, 0), (-L * .82, .02, 0), (-.5, .06, 0), (.15, -.02, 0), (.55, .0, 0), (.95, .03, 0), (L, .03, 0)], [.10, .150, .165, .125, .070, .115, .10], 10, 16, flat=.72, gloss=.85)); body.paint(lambda v, n: mix(np.zeros_like(v) + MINT0, MINT1, smooth(-.6, .8, n[:, 1]))); H.append(body)
    H += [clean(pipe([(-1.30, .175, 0), (-.95, .195, 0), (-.55, .19, 0)], [.03, .055, .03], 6, 6, gloss=.6)).paint(lambda v, n: np.zeros_like(v) + WHITE)]
    rng = np.random.default_rng(3); C = (V(.98, .99, 1), V(.38, .74, .98), V(.98, .99, 1))
    for i, x in enumerate(np.linspace(.92, L - .06, 7)):
        for j, z in enumerate((-.085, 0, .085)): h = .36 + .05 * (i % 2) + (.07 if i in (0, 6) else 0); q = clean(lathe([(.050, 0), (.062, h * .8), (.050, h), (0, h + .012)], C[(i + j) % 2 * 1], 6, sharp=60)); H.append(glow(q.turn(rng.uniform(-3, 3), 0, rng.uniform(-3, 3)).move(x, .08, z), .14))
    p = [(L * .62, .50, .0), (L * .70, .56, .03), (L * .80, .575, -.03), (L * .90, .56, .03), (L * .98, .60, 0)]; pa = clean(pipe(p, [.07, .13, .14, .12, .02], 8, 10, gloss=.9)); pa.paint(lambda v, n: np.where((np.floor(np.arctan2(n[:, 1], n[:, 2]) * 2.4 + v[:, 0] * 5) % 3 == 0)[:, None], V(.96, .28, .34), PEARL)); H.append(glow(pa, .16)); br = join(*H).turn(0, 34, 0).turn(0, 0, 7).move(.06, .40, .30)
    # the tube of toothpaste, rolled up at its end
    n = 22; a = np.arange(n + 1) / n * 2 * pi; P = [np.stack([cos(a) * w, sin(a) * h, a * 0 + z], 1) for z, w, h in ((.72, .20, .20), (.60, .36, .33), (.30, .39, .30), (-.10, .42, .22), (-.45, .44, .10), (-.62, .44, .045))]; T = clean(sheet(np.stack(P), WHITE, gloss=.8)); T.paint(lambda v, nn: np.where((v[:, 2] > .52)[:, None], MINT1, np.where((np.abs(v[:, 2] - .08 - .10 * sin(v[:, 0] * 6)) < .13)[:, None], V(.97, .32, .36), WHITE)))
    cap = clean(lathe([(0, .78), (.13, .78), (.15, .95), (.13, 1.0), (0, 1.0)], V(.97, .32, .36), 12, sharp=50, gloss=.7)).turn(90, 0, 0).scale(1, 1, 1); roll = clean(lathe([(0, -.45), (.10, -.45), (.10, .45), (0, .45)], V(.86, .90, .93), 9, sharp=50, gloss=.7)).turn(0, 0, 90).move(0, .03, -.66)
    neck = clean(lathe([(.20, .70), (.13, .74), (.13, .80)], WHITE, 12)).turn(90, 0, 0); tb = glow(join(T, cap, neck, roll), .08).turn(0, -58, 0).move(-.12, .30, -.52); pad = clean(rcube(1.05, .13, 1.2, .06, 1, WHITE, gloss=.3)).move(0, -.02, -.05); return wear(glow(join(br, tb, pad, *straps((0,), (.30, -.36), MINT1, .085, 10, r=1.17)), .05))
# ---------- the child of the Nile
LAP0, LAP1, TURQ, CARN = V(.045, .10, .42), V(.10, .24, .72), V(.06, .66, .66), V(.86, .22, .10)
def nemes():
    m = 45                               # open in front; a = 90 degrees is the back
    rows = []
    for t in np.linspace(0, 1, 12):                                                         # from the top of the head down
        if t < .5: f = t / .5; y = 1.10 * cos(f * 1.05); r = 1.10 * sin(f * 1.05); w = 0
        else: f = (t - .5) / .5; w = f; y = 1.10 * cos(1.05) - f * 1.05; r = 1.10 * sin(1.05) + .20 * sin(f * pi * .60)
        g = 4 + 44 * smooth(.30, .44, np.array(t)); a = np.radians(np.linspace(-90 + g, 270 - g, m)); s_, c_ = sin(a), cos(a); side = np.clip(np.abs(c_), 0, 1) ** 2 * np.clip(-s_ + .75, 0, 1); rows.append(np.stack([c_ * (r + side * w * .22), y + a * 0, -s_ * (r + .02 * w)], 1))
    P = np.stack(rows); n = len(rows)
    idx = np.arange(n); col = np.where((idx % 2 == 0)[:, None, None], GOLD1 * .98, LAP1) * np.ones((n, m, 3)); q = np.repeat(P, 2, 0)[1:-1]; c = np.concatenate([np.stack([np.zeros((m, 3)) + (V(1.0, .76, .28) if i % 2 == 0 else LAP1)] * 2) for i in range(n - 1)]); th = clean(sheet(q, c, flip=False, gloss=.55, sharp=60)); inn = clean(sheet(P * V(.965, .985, .965), LAP0, flip=True))
    o = [th, inn]
    for e in (0, m - 1): o.append(glow(clean(tube(P[2:, e], .045, GOLD, 4)).paint(MG), .12))
    o.append(glow(clean(tube(P[-1], .045, GOLD, 4)).paint(MG), .12))
    g = np.radians(np.linspace(-150, -30, 15)); fb = lambda y, r: np.stack([cos(g) * r, y + 0 * g, -sin(g) * r], 1); o.append(glow(clean(sheet(np.stack([fb(.62, .985), fb(.70, 1.01), fb(.80, .97), fb(.86, .92)]), GOLD, gloss=.95)).paint(MG), .14))
    # a small golden cobra that smiles, above the brow
    sn = line([(0, .74, 1.02), (0, .92, 1.10), (0, 1.10, 1.02), (0, 1.27, 1.06), (0, 1.36, 1.16)], 14); body = clean(pipe(sn, [.055, .09, .15, .14, .12, .09, .085, .05], 8, 14, gloss=.95)).paint(MG); hd = clean(blob((.105, .085, .13), GOLD, (0, 1.37, 1.17), 1, sharp=89, gloss=.95)).paint(MG); ey = [clean(blob(.026, V(.05, .04, .08), (s * .062, 1.40, 1.27), 1, gloss=1)) for s in (-1, 1)]; ge = clean(blob((.055, .085, .03), CARN, (0, 1.08, 1.16), 1, gloss=1))
    o += [glow(join(body, hd, ge), .14), *ey, glow(clean(lathe([(0, 1.44), (.06, 1.45), (.075, 1.50), (.04, 1.545), (0, 1.55)], CARN, 9, gloss=1)).move(0, 0, 1.14), .2)]
    for s in (-1, 1): o.append(join(*[hoop(.10, 0, .02, GOLD, 9, 3)]).turn(90, 0, 0).move(s * .5, .74, .84))
    return wear(glow(join(*o), .09))
def goldbib():
    n = 48; a = np.arange(n + 1) / n * 2 * pi; f = np.clip(cos(a), 0, 1); C = [(GOLD, .0), (TURQ, .16), (GOLD1, .26), (LAP1, .36), (GOLD1, .50), (CARN, .58), (GOLD, .72), (GOLD, .80)]; R_ = lambda d: np.stack([sin(a) * (1.02 + d * (.62 + .10 * f)), .20 - d * (.60 + .40 * f), cos(a) * (1.02 + d * (.62 + .10 * f))], 1); o = []
    for (c, d0), (_, d1) in zip(C[:-1], C[1:]): q = sheet(np.stack([R_(d0) + A([0, .012, 0]), R_((d0 + d1) / 2) + A([0, .035, 0]), R_(d1) + A([0, .012, 0])]), c, gloss=.95, sharp=30); q = clean(q); q = q.paint(MG) if c is GOLD else panel(q, lambda i, p: np.where(((np.floor(np.arctan2(p[:, 0], p[:, 2]) / (2 * pi) * n * .5 + 100) % 2) == 0)[:, None], V(1, 1, 1), V(.80, .84, .90))); o.append(glow(q, .12))
    o.append(clean(sheet(np.stack([R_(.80), R_(.40) - A([0, .06, 0]), R_(0) - A([0, .05, 0])]), LAP0)))
    for i in range(24):
        b = i / 24 * 2 * pi; k = max(0, cos(b)); r = 1.02 + .83 * (.62 + .10 * k); y = .20 - .83 * (.60 + .40 * k); d = clean(lathe([(0, -.17), (.050, -.13), (.055, -.07), (.03, 0), (0, .01)], TURQ if i % 2 else CARN, 6, gloss=1)); o.append(glow(d.move(sin(b) * r, y, cos(b) * r), .14))
    return wear(glow(join(*o), .06))
def scarab():
    o = []; B = clean(blob((.42, .24, .52), LAP1, (0, .30, -.10), 2, sharp=89, gloss=1.0)); B.paint(lambda v, n: np.where((np.abs(v[:, 0]) < .022)[:, None], LAP0, mix(np.zeros_like(v) + LAP0, V(.14, .46, .86), smooth(-.2, .9, n[:, 1])))); hd = clean(blob((.26, .17, .18), TURQ, (0, .28, .42), 1, sharp=89, gloss=1)); pr = clean(blob((.36, .20, .17), LAP1 * .8, (0, .30, .26), 1, sharp=89, gloss=1)); o += [glow(B, .10), glow(hd, .1), pr]
    o += [clean(blob(.045, V(.98, .97, .92), (s * .13, .36, .555), 1, gloss=1)) for s in (-1, 1)] + [clean(blob(.026, V(.05, .04, .08), (s * .13, .372, .592), 1, gloss=1)) for s in (-1, 1)]; o.append(glow(hoop(.45, .24, .035, GOLD, 26, 4, z=1.2).paint(MG).move(0, 0, -.09), .12)); sun = glow(clean(blob((.20, .20, .11), CARN, (0, .52, .82), 2, sharp=89, gloss=1)), .22); o += [sun, glow(clean(tube(np.stack([cos(np.linspace(0, 2 * pi, 20)) * .21, .52 + sin(np.linspace(0, 2 * pi, 20)) * .21, np.zeros(20) + .82], 1), .032, GOLD, 4, caps=False)).paint(MG), .15)]
    for s in (-1, 1): o.append(clean(tube([(s * .20, .26, .52), (s * .30, .33, .72), (s * .16, .44, .84)], [.05, .042, .03], GOLD, 5)).paint(MG)); o += [clean(tube([(s * .34, .22, z), (s * .58, .22, z - .06), (s * .66, .02, z - .12)], [.04, .034, .02], GOLD, 5)).paint(MG) for z in (.20, -.12, -.42)]
    # wings: three rows of long feathers
    for s in (-1, 1):
        for r, (k, L0, w, c0, c1, h) in enumerate(((9, 1.62, .115, LAP0, LAP1, 0), (7, 1.18, .11, V(.03, .40, .42), TURQ, .03), (5, .78, .11, V(.62, .10, .05), CARN, .06))):
            for i in range(k):
                f = i / (k - 1); g = np.radians(12 + 64 * f); L = L0 * (1 - .28 * f); d = A([s * cos(g), .55 * cos(g) + .06, -sin(g)]); R0 = A([s * .30, .42 + h, .10 - .42 * f]); p = line([R0, R0 + d * L * .55 + A([0, .10, 0]), R0 + d * L], 6); o.append(glow(blade(p, w, c0, c1, up=(0, 1, 0), n=6, fold=.12, leaf=0, gloss=.7, prof=lambda t: np.interp(t, [0, .2, .8, .94, 1], [.7, .9, 1, .75, .12])), .10)); o.append(glow(clean(blob((.055, .03, .055), GOLD, tuple(R0 + d * L * .93), 1, sharp=89, gloss=.95)), .12))
        e = line([(s * .22, .46, .30), (s * .75, .80, .28), (s * 1.30, 1.12, .10), (s * 1.78, 1.32, -.16)], 10); o.append(glow(clean(pipe(e, [.09, .11, .10, .07, .03], 7, 10, gloss=.95)).paint(MG), .14))
    m = join(*o).turn(-8, 0, 0); return wear(glow(join(m, clean(blob((.55, .10, .55), GOLD, (0, .02, -.05), 1)).paint(MG), *straps((0,), (.10,), GOLD, .10, 10, r=1.17)), .06))
# ---------- the disc jockey
PINK, CYAN, DARK = V(1.0, .16, .52), V(.10, .86, 1.0), V(.075, .070, .13)
def headphones():
    f = np.radians(np.linspace(-6, 186, 19)); q = np.stack([cos(f) * 1.14, .10 + sin(f) * 1.02, f * 0 - .04], 1); o = [clean(pipe(q, [.085, .085], 8, 19, flat=1.7, side=(0, 0, 1), gloss=.8)).paint(lambda v, n: np.zeros_like(v) + DARK), glow(clean(tube(q * V(1.075, 1.07, 1) + V(0, .015, 0), .034, CYAN, 4, sharp=89)), .75)]; o.append(clean(pipe(q[5:14] * V(.95, .95, 1), [.10, .10], 7, 9, flat=1.6, side=(0, 0, 1))).paint(lambda v, n: np.zeros_like(v) + V(.36, .30, .52)))
    for s in (-1, 1):
        c = [glow(clean(lathe([(0, .30), (.20, .30), (.24, .27), (.40, .25), (.44, .20), (.44, .02), (.40, -.02)], V(.96, .95, 1.0), 22, sharp=50, gloss=.9)), .06), clean(lathe([(.47, .0), (.49, -.06), (.46, -.15), (.34, -.20), (0, -.16)], V(.30, .24, .44), 20)), glow(clean(lathe([(.30, .262), (.345, .285), (.385, .262)], PINK, 22, sharp=89)), .8)]; c[0].f = c[0].f; g = join(*c); g.f = g.f
        for i in range(5): h = (.10, .20, .26, .16, .09)[i]; g = join(g, glow(clean(rcube(.045, .02, h, .008, 1, (CYAN, CYAN, PINK, PINK, CYAN)[i])).move((i - 2) * .075, .30, 0), .8))
        o.append(g.turn(0, 90, 0).turn(0, 0, -90 * s).move(s * 1.12, .04, -.04))
    return wear(glow(join(*o), .04))
def pixels():
    MAP = ["1111111111", "0122211222", "0112101121", "0011000110"]; u = .345; o = []; cols = {'1': V(.05, .045, .09), '2': V(.80, .90, 1.0)}
    for s in (-1, 1):
        for y, row in enumerate(["1111111", "1122111", "1211111", ".11111.", "..111.."]):
            for x, ch in enumerate(row):
                if ch == '.': continue
                b = clean(rcube(u, u, .20, .02, 1, cols[ch] if ch == '2' else mix(V(.05, .045, .09), (PINK if s < 0 else CYAN) * .55, y / 5), gloss=1.0)).move((x - 3) * u * .80 * (1 if s > 0 else 1), .62 - y * u * .80 - .30, .30); b.v = b.v * V(1, .80 / 1.0, 1) + V(0, .06, 0); b.v[:, 0] *= .92; o.append(glow(b.move(s * 1.0, 0, 0), .45 if ch == '2' else .04))
        o.append(clean(pipe([(s * 1.80, .30, .24), (s * 1.95, .30, .0), (s * 2.0, .24, -.9), (s * 1.92, .0, -1.5)], [.07, .07], 6, 7, flat=1.4, gloss=.9)).paint(lambda v, n: np.zeros_like(v) + V(.05, .045, .09)))
    o.append(clean(rcube(.5, .20, .18, .02, 1, V(.05, .045, .09), gloss=1)).move(0, .18, .30)); return wear(join(*o))
def lightbeads():
    o = []; n = 22; Cs = (PINK, CYAN, V(.72, 1.0, .16), V(1.0, .72, .10), V(.62, .34, 1.0))
    for i in range(n): a = (i + .5) / n * 2 * pi; dr = .22 * max(0, cos(a)) ** 3; p = (sin(a) * 1.15, .02 - dr, cos(a) * (1.13 + dr * .4)); o.append(glow(clean(blob(.145, Cs[i % 5], p, 1, sharp=89, gloss=.9)), .55))
    r = disc(.40, .07, V(.06, .055, .10), 26, gloss=1.0); g = [disc(.17, .085, V(1.0, .72, .10), 18), disc(.045, .095, V(.06, .05, .10), 8)] + [clean(tube(np.stack([cos(np.linspace(0, 2 * pi, 22)) * q, sin(np.linspace(0, 2 * pi, 22)) * q, np.zeros(22) + .074], 1), .010, V(.30, .28, .42), 3, caps=False)) for q in (.23, .29, .35)]; g[0] = glow(g[0], .3); o.append(join(r, *g).turn(-14, 0, 8).move(0, -.52, 1.30)); o.append(clean(tube([(0, -.16, 1.24), (0, -.30, 1.29)], .03, GOLD, 5)).paint(MG)); return wear(join(*o))
def boombox():
    W, H_ = 2.05, 1.02; B = clean(rcube(W, H_, .62, .10, 2, V(.98, .36, .20), gloss=.8)); B.paint(lambda v, n: mix(np.zeros_like(v) + V(.88, .16, .36), V(1.0, .56, .16), smooth(0, H_, v[:, 1]))); o = [glow(B, .06)]
    for sg in (1, -1):
        L = [clean(rcube(W * .90, H_ * .80, .04, .015, 1, DARK, gloss=.6)).move(0, .10, .31)]
        for s in (-1, 1):
            c = [glow(clean(lathe([(.30, 0), (.36, .03), (.36, .07), (.31, .085)], CYAN if s < 0 else PINK, 24, sharp=60)), .55), clean(lathe([(.31, .06), (.20, .02), (.12, .01), (.115, .055), (0, .07)], V(.24, .22, .34), 22, sharp=50, gloss=.6)), glow(clean(lathe([(.205, .034), (.225, .045), (.245, .036)], WHITE, 20)), .2)]; L.append(join(*c).turn(90, 0, 0).move(s * .60, .44, .335))
        for i in range(6): h = (.14, .26, .20, .32, .22, .12)[i]; L.append(glow(clean(rcube(.040, h, .02, .006, 1, mix(CYAN, PINK, i / 5))).move((i - 2.5) * .056, .30, .345), .7))
        L += [glow(clean(blob((.034, .034, .02), V(1, .84, .2), ((i - 1) * .10, .76, .335), 1)), .4) for i in range(3)]; o.append(join(*L) if sg > 0 else join(*L).turn(0, 180, 0))
    o.append(clean(pipe([(-.72, .98, 0), (-.72, 1.22, 0), (-.60, 1.32, 0), (.60, 1.32, 0), (.72, 1.22, 0), (.72, .98, 0)], [.055, .055], 7, 14, gloss=.9)).paint(STEEL)); an = clean(tube([(.82, .98, -.16), (1.22, 1.72, -.20)], [.022, .014], WHITE, 5)).paint(STEEL); o += [an, glow(clean(blob(.06, PINK, (1.23, 1.74, -.20), 1, gloss=1)), .5)]
    m = join(*o).turn(0, 0, 0).move(0, .06, -.02); return wear(glow(join(m, clean(rcube(1.2, .12, .74, .05, 1, DARK)).move(0, -.03, 0), *straps((0,), (.20, -.20), V(.30, .24, .44), .08, 10, r=1.17)), .04))
PROPS = dict(croc_headmirror=headmirror, croc_teethring=teethring, croc_toothbrush=toothbrush, croc_nemes=nemes, croc_goldbib=goldbib, croc_scarab=scarab, croc_headphones=headphones, croc_pixels=pixels, croc_lightbeads=lightbeads, croc_boombox=boombox)
