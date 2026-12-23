"""What only the hedgehog wears: the rock star (rainbow mohawk, star glasses, studs, electric guitar) and the gardener (flowerpot, ladybird scarf, basket of apples)."""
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
BLK = V(.115, .105, .125); SI = metal(STEEL, .62, (.92, .96, 1.05)); RED0, RED1 = V(.62, .03, .06), V(.93, .13, .10)
def solid2(o, h, c, e=.03, top=None, **k):
    """a flat thing with the outline o, 2 h thick, its front looks to +Z, edges cut by e"""
    top = c if top is None else top; return clean(rings([(o * .02, -h), (inset(o, e), -h), (o, -h + e), (o, h - e), (inset(o, e), h)], [V(*c) * .6, V(*c) * .6, V(*c) * .75, c, top], (h, top), sharp=k.pop('sharp', 50), **k))
def smoothline(p, n): p = A(p, float); q = np.concatenate([p[-2:], p, p[:3]]); return loop2(line(q, 40 * len(q))[80:80 + 40 * len(p)] if False else np.concatenate([.5 * (2 * q[i] + (q[i + 1] - q[i - 1]) * u + (2 * q[i - 1] - 5 * q[i] + 4 * q[i + 1] - q[i + 2]) * u ** 2 + (-q[i - 1] + 3 * q[i] - 3 * q[i + 1] + q[i + 2]) * u ** 3) for i in range(2, len(p) + 2) for u in [np.linspace(0, 1, 30, endpoint=False)[:, None]]]), n)
# ---------- rock star
def mohawk():
    COL = [(.96, .16, .20), (1.0, .46, .10), (1.0, .82, .14), (.28, .78, .26), (.08, .70, .82), (.20, .36, .92), (.62, .22, .86)]; o = []; g = lambda f, r=1.0: A([0, cos(f) * r, sin(f) * r])
    f = np.radians(np.linspace(50, -72, 11)); o.append(clean(band(np.stack([g(x, .985) for x in f]), (1, 0, 0), .23, BLK * .8, BLK * 1.5, .035, edge=.06, gloss=.45)))
    for x in np.radians(np.linspace(46, -68, 8)):
        for s_ in (-1, 1): p = g(x, 1.0) + A([s_ * .185, 0, 0]); d = unit(g(x) + A([s_ * .5, 0, 0])); o.append(clean(dot(.045, STEEL, p, d, 6, .95, .9)).paint(SI))
    lob = lambda a, t: 1 + .16 * cos(3 * a + 1) * (1 - t) + .08 * sin(5 * a)
    for i, d in enumerate(np.linspace(42, -44, 7)):
        fr = np.radians(d); L = [1.10, 1.55, 1.85, 1.98, 1.95, 1.75, 1.35][i]; b = g(fr, .96); u = unit(g(np.radians(d * .72 - 6))); back = A([0, -.05, -.30]); C = V(*COL[i])
        o.append(clean(pipe([b, b + u * L * .34, b + u * L * .70 + back * .18 * L, b + u * L + back * .52 * L], [.150, .185, .125, .012], 7, 5, C * .62, np.minimum(C * 1.08 + .05, 1), side=(1, 0, 0), flat=1.05, lobes=lob, gloss=.35)))
        for s_, k in ((-1, .74), (1, .82)): q = A([s_ * .12, 0, .06]); w = unit(u + A([s_ * .34, 0, .05 * s_])); o.append(clean(pipe([b + q, b + q + w * L * k * .45, b + q + w * L * k + back * .35 * L], [.105, .115, .010], 5, 4, C * .58, np.minimum(C * 1.0 + .03, 1), side=(1, 0, 0), lobes=lob, gloss=.35)))
    m = join(*o); m.swayby(lambda v: .05 * np.clip((np.hypot(v[:, 1], v[:, 2]) - 1.3) / 1.2, 0, 1)); m.glow += .12; return wear(m)
def starshades():
    PK, P1 = V(1.0, .20, .52), V(1.0, .52, .74); o = []; s0 = starline(30, .58, .026, 1.98); L = [(s0, -.02), (inset(s0, .012), .07), (inset(s0, .075), .115), (inset(s0, .135), .085), (inset(s0, .150), .02)]; lens = inset(s0, .145); lc = lambda y: mix(np.zeros((len(y), 3)) + V(.98, .46, .30), V(.16, .05, .34), smooth(-.62, .30, y))
    for s_ in (-1, 1):
        fr = clean(rings(L, [PK * .6, PK * .9, P1, PK, PK * .55], gloss=.7, sharp=62)); g = clean(rings([(lens, .03), (lens * .5, .045)], [lc(lens[:, 1]), lc(lens[:, 1] * .5)], (.05, lc(np.zeros(1))[0]), gloss=1.0, sharp=88)); st = clean(Mesh([(-.40, .06, .062), (-.29, .06, .062), (.05, .50, .062), (-.02, .50, .062), (-.20, .02, .062), (-.15, .02, .062), (.16, .42, .062), (.12, .42, .062)], [(0, 1, 2), (0, 2, 3), (4, 5, 6), (4, 6, 7)], (.86, .80, 1.0), gloss=1.0)); st.glow += .3; q = join(fr, g, st).turn(0, 0, 6 * -s_).turn(0, 12 * s_, 0).move(s_ * 1.02, .06, .38); o.append(q)
        for t in np.arange(5) * 2 * pi / 5 + pi / 2: p = rot(0, 12 * s_, 6 * -s_) @ A([cos(t) * .84, sin(t) * .84 - .04, .115]) + A([s_ * 1.02, .06, .38]); b = clean(dot(.060, (1, .94, .80), tuple(p), rot(0, 12 * s_, 0) @ A([0, 0, 1]), 6, 1.0, .5)); b.glow += .3; o.append(b)
        o.append(clean(pipe([(s_ * 1.80, .30, .20), (s_ * 1.96, .25, .02), (s_ * 2.02, .24, -.50), (s_ * 2.02, .20, -1.2), (s_ * 1.96, -.10, -1.7)], [.075, .085, .070, .065, .060], 6, 8, PK * .9, PK, gloss=.7)))
    o.append(clean(pipe([(-.24, .24, .42), (0, .31, .48), (.24, .24, .42)], [.060, .065, .060], 6, 5, PK, gloss=.7))); m = join(*o); m.glow += .10; return wear(m)
def studs():
    n = 30; m = clean(lathe([(1.0, -.165), (1.060, -.155), (1.085, 0), (1.060, .155), (1.0, .165)], BLK, n, gloss=.55, sharp=80)); m.c = np.repeat(A([BLK * .7, BLK * 1.3, BLK * 1.5, BLK * 1.7, BLK * .9]), n + 1, 0).astype(F); o = [m]
    for y in (-.125, .125): a = np.arange(n + 1) / n * 2 * pi; o.append(stitch(np.stack([sin(a) * 1.066, a * 0 + y, cos(a) * 1.066], 1), (0, 1, 0), 1)) if False else None
    o = [x for x in o if x is not None]; k = 16
    for i in range(k):
        f = (i + .5) / k * 2 * pi; e = A([sin(f), 0, cos(f)]); c = clean(lathe([(.112, 0), (.108, .035), (.078, .05), (.0, .26)], STEEL, 7, gloss=.95, sharp=40)).turn(90, 0, 0).turn(0, np.degrees(f), 0).move(*(e * 1.07)); c.paint(SI); o.append(c)
        for y in (-.115, .115): p = A([sin(f + .196), 0, cos(f + .196)]); o.append(clean(dot(.032, STEEL, p * 1.070 + A([0, y, 0]), p, 5, .95, .8)).paint(SI))
    g = np.arange(11) / 10 * 2 * pi; ring_ = clean(tube(np.stack([cos(g) * .15, sin(g) * .15, g * 0], 1), .028, n=5, caps=False, gloss=.95)).paint(SI).move(0, -.24, 1.12); t = np.arange(24) / 24 * 2 * pi; r = .30 * (1 + .13 * cos(3 * (t + pi / 2))); pk = np.stack([cos(t) * r, sin(t) * r], 1); pick = solid2(pk, .035, (1.0, .30, .56), .02, (1.0, .52, .70), gloss=.85); st = clean(rings([(starline(20, .45, .02, .27), .036)], [(1, .95, .82)], (.050, (1, .97, .88)), gloss=.6)); pd = join(pick, st).turn(-14, 0, 0).move(0, -.62, 1.22); pd.glow += .1; o += [ring_, pd]
    m = join(*o); m.glow += .09; return wear(m)
def guitar():
    MP, RW, CR = V(.93, .70, .38), V(.24, .12, .08), V(.98, .95, .86)
    q = smoothline([(.0, .47), (.10, .44), (.17, .52), (.30, .78), (.43, .74), (.42, .50), (.37, .26), (.40, .02), (.53, -.26), (.50, -.55), (.24, -.72), (-.10, -.74), (-.42, -.62), (-.58, -.34), (-.50, -.02), (-.40, .22), (-.46, .50), (-.54, .80), (-.41, .90), (-.24, .70), (-.13, .46)], 40)[::-1]
    if np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]) < 0: q = q[::-1]
    H = .12; b = clean(rings([(q * .02, -H), (inset(q, .05), -H), (q, -H + .05), (q, H - .05), (inset(q, .030), H - .012), (inset(q, .055), H), (inset(q, .20), H + .012)], [RED0 * .6, RED0 * .7, RED0, RED0, V(.99, .96, .88), V(.70, .03, .10), V(1.0, .22, .26)], (H + .015, V(1.0, .40, .34)), gloss=.9, sharp=60)); o = [b]
    pg = smoothline([(-.02, .40), (.14, .36), (.26, .52), (.33, .44), (.29, .14), (.33, -.12), (.43, -.36), (.34, -.52), (.20, -.40), (.12, -.20), (-.10, -.16), (-.24, .02), (-.22, .28), (-.20, .42)], 22); pg = pg[::-1] if np.sum(pg[:, 0] * np.roll(pg[:, 1], -1) - np.roll(pg[:, 0], -1) * pg[:, 1]) < 0 else pg; o.append(clean(rings([(pg, H + .004), (pg * .97, H + .028)], [CR * .8, CR], (H + .030, CR), gloss=.5)))
    B = lambda w, h, d, c, x, y, z, bev=.02, **k: clean(box(w, h, d, c, bev, **k)).move(x, y, z)
    nk = B(.17, 1.52, .10, MP, 0, .22, H + .03, .03, gloss=.5); fb = B(.175, 1.46, .035, RW, 0, .28, H + .085, .012, gloss=.35); o += [nk, fb]
    for i in range(9): y = .36 + 1.36 * (1 - 2 ** (-i / 6.2)) / (1 - 2 ** (-8.4 / 6.2)); o.append(clean(Mesh([(-.086, y - .010, H + .106), (.086, y - .010, H + .106), (.086, y + .010, H + .106), (-.086, y + .010, H + .106)], [(0, 1, 2), (0, 2, 3)], STEEL, gloss=.9)))
    for y in (.50, .78, 1.03, 1.24, 1.42): o.append(clean(dot(.026, CR, (0, y, H + .105), (0, 0, 1), 6, .5, .1)))
    hd = smoothline([(-.09, 1.72), (.09, 1.72), (.12, 1.84), (.15, 2.02), (.13, 2.20), (.03, 2.30), (-.05, 2.22), (-.14, 2.24), (-.17, 2.04), (-.13, 1.84)], 18); hd = hd[::-1] if np.sum(hd[:, 0] * np.roll(hd[:, 1], -1) - np.roll(hd[:, 0], -1) * hd[:, 1]) < 0 else hd; c0 = hd.mean(0); o.append(solid2(hd - c0, .045, RED1 * .9, .015, RED1, gloss=.8).move(c0[0], c0[1], H + .04)); o.append(B(.18, .035, .06, CR, 0, 1.715, H + .08, .01))
    for i in range(3):
        for s_ in (-1, 1): y = 1.88 + .125 * i; o.append(clean(pipe([(s_ * .11, y, H + .04), (s_ * .20, y, H + .04), (s_ * .27, y, H + .04)], [.018, .022, .048], 5, 3, STEEL, gloss=.95)).paint(SI)); o.append(clean(dot(.024, STEEL, (s_ * .07, y, H + .085), (0, 0, 1), 5, .95, .8)))
    for y, c in ((.20, BLK * 1.3), (-.12, BLK * 1.3)): o.append(B(.30, .125, .05, CR * .95, 0, y - .06, H + .05, .02, gloss=.5)); o.append(B(.25, .080, .03, c, 0, y - .038, H + .085, .015, gloss=.6))
    o.append(B(.30, .11, .06, STEEL, 0, -.42, H + .05, .02, gloss=.95).paint(SI))
    for x, y in ((.30, -.28), (.36, -.42), (.24, -.50)): o.append(clean(lathe([(.050, 0), (.048, .06), (.040, .07), (0, .072)], BRASS, 7, gloss=.95, sharp=45)).turn(90, 0, 0).move(x, y, H + .025).paint(metal(BRASS, .74)))
    for x in (-.055, -.018, .018, .055): o.append(clean(Mesh([(x - .006, -.36, H + .118), (x + .006, -.36, H + .118), (x * .8 + .005, 1.73, H + .122), (x * .8 - .005, 1.73, H + .122)], [(0, 1, 2), (0, 2, 3)], (.92, .90, .84), gloss=.9)))
    m = join(*o).move(0, -.55, 0).scale(1.12).turn(0, 180, 0).turn(57, 0, 0).turn(0, 0, -30).turn(0, 18, 0).move(-.06, .70, -.30); g_ = []
    g_.append(girth(.30, .095, BLK * 1.5, r=1.13, f=96, gloss=.45))
    for f in (-70, -50, -30, 30, 50, 70): x = np.radians(f); e = A([sin(x), cos(x), 0]); g_.append(clean(dot(.05, STEEL, e * 1.142 + A([0, -1, .30]), e, 6, .95, .9)).paint(SI))
    m = join(m, *g_); m.glow += .09; return wear(m)
# ---------- gardener
def flowerpot():
    TC, LT = V(.80, .38, .22), V(.93, .56, .36); pr = [(.30, .80), (.52, .74), (.545, .775), (.60, 1.02), (.655, 1.28), (.665, 1.30), (.765, 1.305), (.785, 1.335), (.795, 1.53), (.770, 1.565), (.705, 1.565), (.685, 1.53), (.675, 1.45)]; n = 22; m = lathe(pr, TC, n, 'plaster', sharp=42); m.uv *= 1.6; m.vary(.12, 4, 3); m.c = mix(m.c, np.zeros_like(m.c) + LT, .55 * smooth(.45, .75, fbm(m.v * 3.1, 3, 5)) + .35 * smooth(1.33, 1.56, m.v[:, 1])); o = [m]
    a = np.arange(n * 2 + 1) / (n * 2) * 2 * pi; R_ = lambda y: .545 + (y - .775) * .218; zz = 1.05 + .055 * sin(a * 8); o.append(clean(sheet([np.stack([cos(a) * (R_(y) + .010), y, sin(a) * (R_(y) + .010)], 1) for y in (zz - .040, zz + .040)], (.99, .95, .86), flip=True, gloss=.1))); o += [clean(dot(.034, (.99, .95, .86), (cos(b) * (R_(y) + .008), y, sin(b) * (R_(y) + .008)), (cos(b), 0, sin(b)), 6, rise=.1)) for i in range(8) for b, y in [((i + .75) / 8 * 2 * pi, 1.20), ]]
    so = lathe([(.69, 1.44), (.5, 1.50), (.22, 1.56), (0, 1.58)], (.26, .15, .09), 14, 'stone').rough(.03, 5, 2).vary(.25, 9, 1); so.uv *= 2; o.append(so); q = R(5)
    def stem(p, c0=(.24, .46, .12), c1=(.40, .64, .20), r=.045): return clean(pipe(p, [r * 1.15, r, r * .85, r * .95], 6, 7, c0, c1))
    def sunflower(c, nn, r, ph=0): N = unit(A(nn, float)); c = A(c, float); return join(petals(c, nn, r, 13, 14, .20, (.98, .52, .06), (1.0, .82, .14), phase=ph, fold=.15, bend=.08), petals(c, nn, r * .86, 13, 30, .19, (.96, .46, .04), (1.0, .76, .10), .03, phase=ph + .24, fold=.15, bend=.06), clean(dot(r * .40, (.36, .19, .08), c + N * r * .04, nn, 12, rise=.45)), clean(dot(r * .21, (.24, .13, .06), c + N * r * .185, nn, 8, rise=.25)), petals(c - N * .03, nn, r * .62, 8, -14, .22, (.22, .44, .12), (.42, .66, .22), phase=ph))
    c1 = A([-.12, 2.62, -.16]); o += [stem([(.02, 1.52, 0), (.06, 1.86, .02), (.02, 2.25, -.02), c1]), sunflower(c1, (-.10, .62, -.78), .60)]; c2 = A([.42, 2.12, .20]); o += [stem([(.12, 1.52, .06), (.24, 1.70, .10), (.36, 1.90, .14), c2], r=.036), sunflower(c2, (.30, .45, .84), .40, .2)]
    L0, L1 = (.18, .42, .10), (.50, .74, .24)
    for p, w, s in (([(.0, 1.70, 0), (-.30, 1.92, -.10), (-.62, 1.92, -.20), (-.86, 1.74, -.28)], .20, 1), ([(.05, 1.84, 0), (.30, 2.02, -.20), (.60, 1.98, -.36), (.80, 1.80, -.46)], .19, 2), ([(.0, 1.56, .1), (-.22, 1.84, .28), (-.42, 1.90, .50), (-.56, 1.76, .70)], .17, 3)): o.append(blade(p, w, L0, L1, n=8, fold=.30, wave=.10, seed=s, prof=heartleaf))
    m = join(*o); m.swayby(lambda v: .07 * np.clip((v[:, 1] - 1.6) / 1.1, 0, 1) ** 1.5); m.glow += .07; return wear(m.turn(-3, 0, 6).move(0, -.02, -.04))
def ladybird(s=1.0):
    """walks along +Y, its back looks to +Z"""
    e = clean(lathe([(.150, 0), (.142, .052), (.092, .108), (0, .130)], RED1, 9, sharp=180, gloss=.95)).turn(90, 0, 0).paint(lambda v, n: mix(np.broadcast_to(RED0, v.shape), V(.98, .20, .12), smooth(-.2, .9, n[:, 2]))); o = [e]; ez = lambda x, y: .130 * np.sqrt(max(1 - (x * x + y * y) / .0225, 0)) + .003
    for x, y, r in ((.066, .055, .030), (-.066, .055, .030), (.082, -.045, .027), (-.082, -.045, .027), (0, .10, .026)): o.append(dot(r, BLK, (x, y, ez(x, y)), unit(A([x, y, .10])), 5, .8, .06))
    ys = np.linspace(.10, -.135, 5); o.append(clean(sheet(np.stack([np.stack([ys * 0 + s_ * .008, ys, [ez(0, y) + .003 for y in ys]], 1) for s_ in (-1, 1)]), BLK, gloss=.6))); hd = clean(blob((.080, .062, .062), BLK * 1.1, (0, .150, .045), 0, gloss=.8, sharp=180)); o.append(hd); o += [clean(dot(.020, (.98, .97, .92), (x, .185, .085), (x * 5, .5, .8), 5, rise=.4)) for x in (-.040, .040)]; o += [clean(Mesh([(x * .6 - .006, .195, .06), (x * .6 + .006, .195, .06), (x * 1.6, .275, .10)], [(0, 1, 2)], BLK)) for x in (-.05, .05)]
    return join(*o).scale(s)
def ladybirds():
    G0, G1 = V(.24, .50, .16), V(.52, .76, .26); n = 34; a = np.arange(n + 1) / n * 2 * pi; b = np.radians(np.linspace(-130, 120, 8)); P, C = [], []
    for i in range(n + 1): fold = 1 + .10 * sin(a[i] * 9 + 2.2 * b) + .05 * sin(a[i] * 17 + 1.4 * b); x = 1.085 + .115 * fold * cos(b); P.append(np.stack([sin(a[i]) * x, .195 * fold * sin(b), cos(a[i]) * x], 1)); C.append(mix(np.broadcast_to(G0, (8, 3)), G1, np.clip((fold - .84) / .30, 0, 1)))
    o = [sheet(np.stack(P), np.stack(C), 'cloth', 2.2, False, sharp=80)]; o[0].f = o[0].f if (o[0].solid().nn * o[0].v)[:, [0, 2]].sum() > 0 else o[0].f[:, ::-1]; o[0].nn = None
    U, Vv = np.linspace(-1, 1, 11), A([0, .16, .36, .58, .80, 1.0]); f = U * np.radians(66); hang = np.stack([np.stack([sin(f) * (1.13 - .12 * v) * (1 - v ** 1.3) + 0 * f, -.05 - (.92 * v) + .02 * cos(f * 5), cos(f) * (1.14) * (1 - .0 * v) + .10 * sin(pi * v) + (1.16 - cos(f) * 1.14) * v], 1) for v in Vv]); fr = sheet(hang, np.clip(np.stack([np.stack([mix(G0, G1, np.array(.62 + .3 * cos(8 * u) * (1 - v))) for u in U]) for v in Vv]), 0, 1), 'cloth', 2.2, sharp=80); o.append(fr)
    ed = np.concatenate([hang[:, 0], hang[::-1, -1][1:]]); o.append(stitch(ed * A([.94, .98, 1.0]), (0, .1, 1), 22, .034, .011, (.95, .98, .80), up=.022, a=.04, b=.96))
    o.append(clean(blob((.17, .16, .13), G1 * .92, (0, .02, -1.20), 1, .06, 3, 2)))
    for s_ in (-1, 1): lf = blade([(s_ * .04, .02, -1.22), (s_ * .30, .10, -1.42), (s_ * .58, -.08, -1.62), (s_ * .74, -.38, -1.76)], .25, G0 * 1.1, G1 * 1.12, up=(s_ * .2, .8, -.6), n=8, fold=.16, prof=heartleaf, leaf=.5); o.append(lf.swayby(lambda v: .07 * np.clip((-v[:, 2] - 1.2) / .5, 0, 1) ** 2))
    def on(d, y, sp, s=1.0): t = np.radians(d); return ladybird(s * 1.12).turn(0, 0, sp).turn(-np.degrees(y) * .5 if False else -y * 160, 0, 0).turn(0, d, 0).move(sin(t) * (1.185 - abs(y) * .3), y, cos(t) * (1.185 - abs(y) * .3))
    o += [on(38, .06, 70), on(-44, .04, -40), on(88, .10, 100, .9), on(-96, .10, -80), on(140, .10, 60, 1.1), on(-138, .10, -100, 1.0), ladybird(1.5).turn(0, 0, 24).turn(4, 0, 0).move(.06, -.42, 1.255)]
    m = join(*o); m.glow += .08; return wear(m)
def apple1(r, c, tilt=(0, 0), leaf=True, c0=RED0, c1=RED1, blush=(.98, .72, .20), seed=0):
    m = lathe([(r * .40, -r * .86), (r * .82, -r * .52), (r * 1.0, r * .04), (r * .93, r * .48), (r * .55, r * .80), (r * .20, r * .76), (0, r * .56)], c1, 9, sharp=180, gloss=.8); m = clean(m).paint(lambda v, n: mix(mix(np.broadcast_to(V(*c0), v.shape), V(*c1), smooth(-.8, .3, v[:, 1] / r)), V(*blush), smooth(.45, .85, .5 + .5 * sin(np.arctan2(v[:, 2], v[:, 0]) + seed)) * .55 * smooth(-.3, .8, v[:, 1] / r))); o = [m, clean(pipe([(0, r * .55, 0), (r * .03, r * .9, 0), (r * .12, r * 1.18, 0)], [r * .07, r * .055, r * .075], 4, 3, (.34, .20, .10)))]
    if leaf: o.append(blade([(r * .03, r * .86, 0), (r * .38, r * 1.12, r * .10), (r * .80, r * 1.02, r * .18)], r * .24, n=5, fold=.25))
    return join(*o).turn(tilt[0], seed * 60, tilt[1]).move(*c)
def apples():
    S0, S1 = V(.62, .40, .18), V(.93, .73, .42); k = 32; a = np.arange(k + 1) / k * 2 * pi; ys = np.linspace(.0, .74, 8); P, C = [], []
    for i, y in enumerate(ys): e = np.where((np.arange(k + 1) + (i % 2) * 2) % 4 < 2, 1.0, -1.0); r = .50 + .155 * (y / .74) ** .8 + .020 * e; P.append(np.stack([sin(a) * r * 1.16, y + a * 0, cos(a) * r * .94], 1)); C.append(np.where(e[:, None] > 0, S1, S0) * (.96 + .04 * (i % 2)))
    w = sheet(np.stack(P), np.stack(C), 'straw', 2.4, False, sharp=50); w.f = w.f if (w.solid().nn * w.v)[:, [0, 2]].sum() > 0 else w.f[:, ::-1]; w.nn = None; o = [w]
    el = lambda t, r, y: A([sin(t) * r * 1.16, y, cos(t) * r * .94])
    for ph in (0, pi):                                                                       # the plaited rim
        t = np.arange(37) / 36 * 2 * pi; o.append(clean(tube([el(x, .665 + .030 * cos(x * 9 + ph), .755 + .034 * sin(x * 9 + ph)) for x in t], .046, S1 if ph else S0 * 1.25, 3, caps=False)))
    o.append(clean(lathe([(.66, .56), (0, .56)], (.22, .11, .07), 12)).scale(1.14, 1, .92)); g = np.radians(np.linspace(-90, 90, 17))
    for ph in (0, pi): o.append(clean(tube([(sin(x) * (.79 + .02 * cos(9 * x + ph)), .66 + cos(x) * .86, .032 * sin(9 * x + ph)) for x in g], .046, S1 if ph else S0 * 1.25, 3, caps=False)))
    GR = dict(c0=(.34, .52, .08), c1=(.66, .80, .20), blush=(.96, .52, .24))
    for i, (x, y, z, r) in enumerate(((-.40, .80, -.24, .255), (.05, .82, -.36, .26), (.45, .80, -.20, .25), (-.44, .80, .20, .25), (.02, .80, .34, .25), (.46, .79, .22, .24), (-.16, 1.08, -.06, .26), (.24, 1.06, .04, .25))): o.append(apple1(r, (x, y, z), ((i * 37) % 40 - 26, (i * 53) % 44 - 22), i in (1, 6, 7, 0), seed=i * 1.3, **(GR if i in (2, 3) else {})))
    m = join(*o).scale(.98).move(0, .07, -.12); LT = V(.62, .34, .17); g_ = [girth(z, .08, LT, r=1.12, f=96, gloss=.4) for z in (.34, -.40)]
    for s_ in (-1, 1): g_.append(clean(band([(s_ * .60, .0, -.08), (s_ * .64, .20, -.09), (s_ * .705, .46, -.10), (s_ * .755, .76, -.12)], (0, 0, 1), .070, LT * .75, LT * 1.1, .01, n=3, gloss=.4)))
    m = join(m, *g_); m.glow += .07; return wear(m)
PROPS = dict(hedgehog_mohawk=mohawk, hedgehog_starshades=starshades, hedgehog_studs=studs, hedgehog_guitar=guitar, hedgehog_flowerpot=flowerpot, hedgehog_ladybirds=ladybirds, hedgehog_apples=apples)
