"""What only the calf wears: the milk round (cap, big cowbell, crate of bottles), the flamenco dancer (roses and comb, ruffles, giant fan) and the unicorn (golden horn, rainbow mane, cloud wings).
Body, strap, hang, rays, star5 and the other small helpers at the top are used by wear_hamster.py as well."""
import os, sys, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
BRASS = V(.96, .70, .28)
class Body:
    """the skin of the animal seen from the space of its clothes: y, z, r, turn = its numbers in FIT (src/gfx/66-wear.js); if they or the animal change much, bake the clothes again"""
    def __init__(s, kind, y, z, r, turn=0.0): s.kind, s.o, s.r, s.T, s.m = kind, A([0, y, z]), r, rot(np.degrees(turn), 0, 0).astype(float), None
    def out(s, p): return A(p, float) * s.r @ s.T.T + s.o                                                                          # from the piece to the animal
    def into(s, p): return (A(p, float) - s.o) @ s.T / s.r                                                                         # and back
    def skin(s, c, d, far=.55, k=55):
        """how far the skin is from c along the directions d (all in the animal's own space)"""
        s.m = s.m or importlib.import_module('animals.' + s.kind).model(); d = unit(A(d, float)); c = np.zeros_like(d) + A(c, float); g = lambda t: s.m.sdf((c + d * t[:, None]).astype(F)) < 0; t = np.zeros(len(d)); on = np.ones(len(d), bool); h = far / k
        for i in range(k): on &= g(t + h); t = np.where(on, t + h, t)
        a, b = t, t + h
        for i in range(8): m = (a + b) / 2; q = g(m); a, b = np.where(q, m, a), np.where(q, b, m)
        return (a + b) / 2
def face(m, c=(0, 0, 0)):
    """turns a skin so that it looks away from c"""
    m.solid()
    if (m.nn * (m.v - A(c))).sum(1).mean() < 0: m.f = m.f[:, ::-1]; m.nn = -m.nn
    return m
def strap(B, y, z, lean, w, c0, c1, gap, n=24, k=3, top=None, **q):
    """a belt all the way round the body: its plane goes through (0, y, z) and leans back by `lean` degrees; w = half width, gap = height above the skin (in the animal's space); top(d, r) may lift it over something"""
    a = pi + np.arange(n + 1) / n * 2 * pi; l = np.radians(lean); N = A([0, sin(l), cos(l)]); d = sin(a)[:, None] * A([1., 0, 0]) + cos(a)[:, None] * A([0, cos(l), -sin(l)]); r = B.skin((0, y, z), d) + gap; r = r if top is None else top(d, r); p = B.into(A([0, y, z]) + d * r[:, None]); return clean(face(band(p, N @ B.T, w / B.r, c0, c1, n=k, **q), p.mean(0)))
def hang(m, B, y, z, x=0.0):
    """a thing made upright (its Y = up in the world) at a place of the animal: it hangs or stands straight there, whatever the ring does"""
    m.solid(); m.v = (m.v @ B.T + B.into((x, y, z))).astype(F); m.nn = (m.nn @ B.T).astype(F); return m
def rays(B, D, U, L, W, c0, c1, fold=.18, bend=.0, seed=0, leaf=.7, w=(.74, 1.0), at=(.28, .66), cm=None, **k):
    """broad petals or leaves with a fine outline, 8 triangles each: B = where they start, D = where they grow, U = the side they show, bend = how far the tip comes up"""
    q = R(seed); B, D = A(B, float), unit(A(D, float)); n = len(B); X = unit(np.cross(D, A(U, float) + 1e-6)); N = np.cross(X, D); L, W, b = ((np.zeros(n) + x)[:, None] for x in (L, W, bend)); pt = lambda t, x, y: B + D * L * t + X * W * x + N * (L * b * t * t + W * fold * y)
    v = np.stack([pt(0, 0, 0)] + [pt(t, x * j, abs(j)) for t, x in zip(at, w) for j in (1, 0, -1)] + [pt(1, 0, .3)], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 8; f = np.concatenate([i + A(t) for t in ((0, 1, 2), (0, 2, 3), (1, 4, 5), (1, 5, 2), (2, 5, 6), (2, 6, 3), (4, 7, 5), (5, 7, 6))])
    c0, c1 = np.zeros((n, 3)) + A(c0), np.zeros((n, 3)) + A(c1); cm = c0 * .45 + c1 * .55 if cm is None else np.zeros((n, 3)) + A(cm); t = q.uniform(.94, 1.06, (n, 1)); c = np.stack([c0, cm * .96, c0 * .5 + cm * .5, cm * .92, c1, cm * 1.05, c1 * .96, c1], 1) * t[:, None]; return Mesh(v, f, np.clip(c, 0, 1).reshape(-1, 3), leaf=leaf, sharp=60, **k)
def star5(r, h, c=GOLD, inner=.46, tips=5):
    """a little star with ridges, the same from both sides, looks to +Z"""
    a = pi / 2 + np.arange(tips * 2) * pi / tips; q = np.where(np.arange(tips * 2) % 2, inner, 1.0) * r; v = np.concatenate([np.stack([cos(a) * q, sin(a) * q, a * 0], 1), [[0, 0, h], [0, 0, -h]]]); k = tips * 2; m = clean(Mesh(v, [(i, (i + 1) % k, k) for i in range(k)] + [((i + 1) % k, i, k + 1) for i in range(k)], c, gloss=.9, sharp=20)); return m.paint(metal(c, .78))
def tris(m): return len(m.f)
def ring_(r, w, c0, c1, n=26, th=.075, y=0.0, **k):
    """a flat collar round the neck: r = where it lies, w = half width"""
    return clean(lathe([(r - th, y - w), (r - th * .28, y - w * .92), (r, y), (r - th * .28, y + w * .92), (r - th, y + w)], c1, n, sharp=80, **k)).paint(lambda v, nn: mix(np.broadcast_to(V(*c0), v.shape), V(*c1), smooth(.98, .70, np.abs(v[:, 1] - y) / w)))
BACK, NECK = Body('calf', .700, -.03, .158), Body('calf', .690, .216, .120, .62)
# ---------- the milk round
SKY, MILK, NAVY = V(.26, .60, .92), V(.985, .975, .945), V(.06, .11, .27)
def milkcap():
    n = 20; pr = [(.655, .69), (.672, .72), (.672, 1.00), (.70, 1.03), (.84, 1.12), (.955, 1.25), (.99, 1.275), (.99, 1.325), (.95, 1.35), (.80, 1.43), (.45, 1.485), (0, 1.50)]; COL = [NAVY * 1.4, SKY, MILK, MILK, MILK, SKY, SKY, SKY, MILK, MILK, MILK]; tilt = lambda v: v + np.stack([v[:, 0] * 0, .30 * v[:, 2] * smooth(1.0, 1.36, v[:, 1]), v[:, 0] * 0], 1)
    def puff(v): a = np.arctan2(v[:, 0], v[:, 2]); k = 1 + .030 * cos(8 * a) * smooth(1.02, 1.14, v[:, 1]) * smooth(1.44, 1.30, v[:, 1]); return tilt(v * np.stack([k, k * 0 + 1, k], 1))
    m = panel(clean(lathe(pr, (1, 1, 1), n, sharp=62).warp(puff)), lambda f, c: A(COL)[np.minimum(f // (2 * n), 10)]); o = [m]
    q = R(8)
    def patch(x, z, r, seed, side=False):
        """a black patch of a cow: on top (x, z) or on the side (angle, height)"""
        k = 10; a = np.arange(k) / k * 2 * pi; w = r * (1 + .26 * sin(2 * a + seed) + .16 * sin(3 * a + seed * 2.3)); P = []
        for s_ in (1, .55, 0): P.append(np.stack([x + cos(a) * w * s_ * (1.25 if side else 1), z + sin(a) * w * s_], 1))
        P = np.concatenate([P[0], P[1], P[2][:1]])
        if side: y = np.clip(P[:, 1], 1.045, 1.245); rr = np.interp(y, [1.03, 1.12, 1.25], [.70, .84, .955]) + .016; p = np.stack([sin(P[:, 0]) * rr, y, cos(P[:, 0]) * rr], 1)
        else: rr = np.hypot(P[:, 0], P[:, 1]); s_ = np.minimum(1, .93 / np.maximum(rr, .01)); P = P * s_[:, None]; rr = rr * s_; p = np.stack([P[:, 0], np.interp(rr, [0, .45, .80, .95], [1.50, 1.485, 1.43, 1.35]) + .016, P[:, 1]], 1)
        f = [t for i in range(k) for t in ((i, (i + 1) % k, k + (i + 1) % k), (i, k + (i + 1) % k, k + i), (k + i, k + (i + 1) % k, 2 * k))]; g = clean(Mesh(puff(p), f, (.085, .075, .085), sharp=80)); return face(g, (0, .9, 0))
    o += [patch(.42, -.46, .30, 1), patch(-.44, -.10, .27, 2.2), patch(.20, .50, .20, 4), patch(-.30, -.74, .17, 5)] + [patch(np.radians(a), 1.14, .105, s_, True) for a, s_ in ((172, .5), (-128, 2), (104, 3.4))]
    f = np.radians(np.linspace(-66, 66, 11)); ext = .60 * np.maximum(cos(f / np.radians(66) * pi / 2), 0) ** .55; pk = [np.stack([sin(f) * (.66 + ext * t), f * 0 + .80 - .02 * t - .20 * t * t + d, cos(f) * (.66 + ext * t)], 1) for t, d in ((0, 0), (.45, .012), (.92, 0), (1, -.02), (.97, -.05))]; o.append(face(clean(sheet(np.stack(pk), NAVY, gloss=1.0, sharp=50)), (0, -2, 0))); o[-1].paint(lambda v, nn: mix(np.broadcast_to(NAVY, v.shape), V(.22, .36, .66), smooth(.93, 1.0, nn[:, 1]) * .8))
    g = np.radians(np.linspace(-62, 62, 9)); o.append(clean(pipe(np.stack([sin(g) * .715, .835 + .035 * cos(g * 1.4), cos(g) * .715], 1), [.036] * 9, 4, 9, GOLD, gloss=.9)).paint(metal(GOLD, .8))); o += [clean(dot(.075, GOLD, (sin(s_ * 1.13) * .70, .84, cos(s_ * 1.13) * .70), (s_ * .9, .1, .42), 7, .95, .5)) for s_ in (-1, 1)]
    k = 12; a = np.arange(k) / k * 2 * pi; c = np.stack([cos(a), sin(a)], 1); bd = clean(rings([(c * .205, -.02), (c * .200, .030), (c * .155, .034)], [GOLD * .7, GOLD, GOLD], (.040, SKY * .72), gloss=.95, sharp=40)); a = np.arange(9) / 9 * 2 * pi; dr = np.stack([sin(a) * .078 * (1 - .55 * np.maximum(cos(a), 0)), -.022 + cos(a) * np.where(cos(a) > 0, .125, .082)], 1)[::-1]; bd = join(bd, clean(rings([(dr, .036)], [MILK], (.070, (1, 1, 1)), gloss=1.0))); bd.glow += .10; o.append(bd.turn(-14, 0, 0).move(0, 1.085, .800)); o.append(clean(dot(.075, SKY, tuple(tilt(A([[0, 1.50, 0]]))[0]), (0, 1, -.25), 7, .3, .5)))
    m = join(*o); m.glow += .06; return wear(m.turn(-2, 0, 5))
def bigbell():
    RD, DK = V(.70, .10, .12), V(.22, .06, .07); o = [ring_(1.10, .27, DK, RD, 26, .09, gloss=.35)]
    for y in (-.205, .205): k = 26; a = (np.arange(k) + .5) / k * 2 * pi; e = np.stack([sin(a), a * 0, cos(a)], 1); t = np.stack([cos(a), a * 0, -sin(a)], 1); c = e * 1.088 + A([0, y, 0]); up = A([0, .013, 0]); v = np.stack([c - t * .070 - up, c + t * .070 - up, c + t * .070 + up, c - t * .070 + up], 1).reshape(-1, 3); i = np.arange(k)[:, None] * 4; o.append(clean(Mesh(v, np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]), (1.0, .90, .66), nn=np.repeat(e, 4, 0))))
    k = 26; a = np.arange(k) / k * 2 * pi; P = lambda a, r, y: np.stack([sin(a) * r, a * 0 + y, cos(a) * r], 1); h = pi / k; v = np.stack([P(a - h, 1.055, -.24), P(a, 1.13, -.40), P(a + h, 1.055, -.24)], 1).reshape(-1, 3); o.append(face(clean(Mesh(v, np.arange(k * 3).reshape(-1, 3), (1.0, .76, .26))), (0, 0, 0)))                      # a row of felt points
    def edelweiss(c, n, r, ph): N = unit(A(n, float)); return join(petals(c, n, r, 7, 10, .20, (.84, .88, .80), (1, 1, .97), phase=ph, fold=.12, bend=.05), dot(r * .32, (1.0, .80, .22), A(c) + N * r * .07, n, 6, rise=.6))
    for i, d in enumerate((38, 90, 142, 218, 270, 322)): f = np.radians(d); e = A([sin(f), 0, cos(f)]); o.append(edelweiss(e * 1.105, e, .185, i * .4))
    for d in (64, 116, 180, 244, 296): f = np.radians(d); e = A([sin(f), 0, cos(f)]); o.append(clean(dot(.055, BRASS, e * 1.10, e, 6, .95, .7)).paint(metal(BRASS, .75)))
    BZ = V(.90, .53, .15); mt = metal(BZ, .52); m = 14; a = np.arange(m + 1) / m * 2 * pi; sq = lambda x: np.sign(x) * np.abs(x) ** .62; L = [(.02, 0), (.30, -.015), (.375, -.07), (.43, -.26), (.535, -.62), (.575, -.655), (.60, -.72), (.585, -.76), (.655, -1.02), (.735, -1.10), (.715, -1.15), (.62, -1.08)]
    bl = face(clean(sheet(np.stack([np.stack([sq(sin(a)) * w, a * 0 + y, sq(cos(a)) * w * (.70 if w > .1 else 1)], 1) for w, y in L]), BZ, gloss=.95, sharp=48)), (0, -.6, 0)).paint(mt); q = mix(np.ones((len(bl.v), 1)) * V(1, 1, 1), V(.40, .22, .10), smooth(-1.06, -1.09, bl.v[:, 1]) * (np.abs(bl.v[:, 0]) < .64) * (bl.nn[:, 1] < -.2)); bl.c = np.clip(bl.c * q, 0, 1).astype(F); fl = petals((0, -.40, .345), (0, .20, 1), .20, 7, 8, .20, (1.0, .80, .40), (1.0, .92, .66), fold=.1, bend=.05); fl.gloss += .9; fl = join(fl, dot(.06, GOLD1, (0, -.395, .362), (0, .2, 1), 6, .95, .6)); f = np.radians([-90, -40, 5, 50, 90])
    cl = clean(lathe(list(zip(np.maximum(cos(f) * .15, 0), sin(f) * .15)), BZ * .8, 7, sharp=180, gloss=.9)).paint(metal(BZ * .8, .6)).move(0, -1.17, 0); g = np.radians(np.linspace(-10, 190, 6)); st = clean(pipe(np.stack([cos(g) * .15, -.02 + sin(g) * .17, g * 0], 1), [.040] * 6, 4, 6, BZ, gloss=.95)).paint(mt)
    b = join(bl, fl, cl, st); b.glow += .10; b.swayby(lambda v: .05 * np.clip(-v[:, 1], 0, 1.2)); f0 = NECK.out((0, -.12, 1.12)); o.append(hang(b.scale(1.02), NECK, f0[1] - .010, f0[2] + .012)); m = join(*o); m.glow += .06; return wear(m)
def bottles():
    WD = V(.86, .62, .34); LT = V(.60, .33, .16); o = []; W, D, Y0, Y1 = 1.60, 1.10, .05, .66
    def loft(L, c, **k): return sheet(np.stack([np.stack([q[:, 0], q[:, 0] * 0 + y, q[:, 1]], 1) for q, y in ((np.concatenate([q, q[:1]]), y) for q, y in L)]), c, **k)
    r = lambda d: roundrect(W - 2 * d, D - 2 * d, .055, 2); m = loft([(r(0), Y0), (r(0), .32), (r(.035), .335), (r(.035), .375), (r(0), .39), (r(0), Y1), (r(.02), Y1 + .02), (r(.085), Y1 + .02), (r(.085), .30)], WD, mat='wood', sharp=40); m.uv = m.uv[:, ::-1] * 1.4; m = face(m, (0, .3, 0)); m = panel(m.vary(.10, 5, 2), lambda f, c: np.where(((f // 16 == 2) | (f // 16 == 7))[:, None], V(.34, .27, .22), 1.0)); o.append(m); o.append(clean(Mesh([(-W * .46, .42, -D * .44), (W * .46, .42, -D * .44), (W * .46, .42, D * .44), (-W * .46, .42, D * .44)], [(0, 2, 1), (0, 3, 2)], V(.30, .18, .09))))
    for sx in (-1, 1):
        for sz in (-1, 1): p = box(.13, .66, .13, WD * .86, 0, 'wood').move(sx * (W / 2 - .045), Y0 - .01, sz * (D / 2 - .045)); p.uv *= 1.4; o.append(p); o += [clean(dot(.026, (.80, .82, .86), (sx * (W / 2 - .045), y, sz * (D / 2 + .022)), (0, 0, sz), 5, .9, .6)) for y in (.20, .52)]
        o.append(clean(dot(.13, (.20, .11, .06), (sx * (W / 2 + .004), .53, 0), (sx, 0, 0), 8, 0, .02)).warp(lambda v: v * V(1, .55, 1.4) + V(0, .53 * .45, 0)))                # hand holes
        pad = pipe([(sx * .55, -.13, -.60), (sx * .55, -.125, -.30), (sx * .55, -.125, .30), (sx * .55, -.13, .60)], [.165, .19, .19, .165], 7, 5, SKY * .9, SKY * .9, mat='cloth', uvk=2.0); o.append(panel(pad, lambda f, c: np.where(((f // 14) % 2 == 0)[:, None], MILK, SKY)))
    CAP = [(.93, .20, .20), (1.0, .76, .24), (.20, .52, .90), (.24, .66, .34), (.93, .20, .20), (.20, .52, .90)]; n = 8; GL = V(.66, .82, .92)
    for i in range(6):
        x, z = (-.475, 0, .475)[i % 3], (-.245, .245)[i // 3]; k = 1.0 + .015 * ((i * 7) % 3 - 1); b = lathe([(.225, .36), (.225, .93), (.205, 1.03), (.125, 1.21), (.108, 1.37)], MILK, n, sharp=80, gloss=1.0); lv = [1.0, 1.0, 1.0, .50, 0]; b.c = np.repeat(A([mix(GL, MILK, np.array(t)) for t in lv]), n + 1, 0).astype(F); c = lathe([(.140, 1.35), (.134, 1.46), (0, 1.49)], CAP[i], n, sharp=60, gloss=.85); c.c = np.clip(c.c * np.where(np.arange(len(c.v)) % 2 == 0, 1.0, .86)[:, None], 0, 1).astype(F)
        g = np.radians([196, 208]); hl = lambda y0, y1, r0, r1: Mesh([(sin(g[0]) * r0, y0, cos(g[0]) * r0), (sin(g[1]) * r0, y0, cos(g[1]) * r0), (sin(g[1]) * r1, y1, cos(g[1]) * r1), (sin(g[0]) * r1, y1, cos(g[0]) * r1)], [(0, 1, 2), (0, 2, 3)], (1, 1, 1), gloss=1.0, glow=.5); b = clean(join(b, c, face(hl(.70, .98, .232, .222), (0, .8, 0)))); b.glow += .14; o.append(b.turn(0, i * 40, 0).turn((i % 3 - 1) * 1.5, 0, (1 - i % 3) * 2.0).scale(1, k, 1).move(x, 0, z))
    st = pipe([(.475, 1.45, -.245), (.49, 1.68, -.265), (.52, 1.86, -.30), (.63, 1.94, -.37)], [.032] * 4, 5, 7, (1, 1, 1), cap=False); o.append(clean(panel(st, lambda f, c: np.where(((f // 10) % 2 == 0)[:, None], V(.93, .22, .24), V(1, .98, .95)))))                                # one is being drunk already
    pw = paw(.50, .030, MILK, n=(10, 7), gloss=.3).turn(0, 180, 0).move(0, .365, -D / 2 - .004); pw.glow += .08; o.append(pw); o += [strap(BACK, .56, z, 0, .0115, LT * .75, LT * 1.1, .016, 18, 2, gloss=.4) for z in (.015, -.090)]
    m = join(*o); m.glow += .06; return wear(m)
# ---------- the flamenco dancer
RED, DARK = V(.90, .07, .11), V(.10, .06, .08)
def bigrose(c, n, r, ph=0.0, w=1.0): return join(rose(c, n, r, ph, (1.0 * w, .34 * w, .40 * w)), dot(r * .12, (.55, .03, .08), A(c) + unit(A(n, float)) * r * .36, n, 5, rise=.6))
def rosecomb():
    """the high comb: five open loops of tortoise shell on a solid foot, bent round the back of the head"""
    TS0, TS1 = V(.17, .06, .035), V(.86, .42, .11); lean = np.radians(9); at = lambda q, z: np.stack([q[..., 0], .60 + q[..., 1] * cos(lean), -.50 - q[..., 1] * sin(lean) + .20 * q[..., 0] ** 2 + z], -1); tort = lambda m: m.paint(lambda v, nn: mix(np.broadcast_to(TS0, v.shape), TS1, smooth(.44, .66, fbm(v * 2.3, 2, 4)) * .95)); o = []
    x = np.linspace(-1, 1, 9); y0, y1 = .10 + .16 * (1 - x * x), .60 + .16 * (1 - x * x) ** .8; foot = [np.stack([x * w, y], 1) for w, y in ((.56, y0), (.74, y1))]; o.append(tort(clean(face(sheet(np.stack([at(foot[0], .06), at(foot[1], .05), at(foot[1], -.05), at(foot[0], -.06)]), TS1, gloss=1.0, sharp=40), (0, 1, -.5)))))
    k = 11; g = np.arange(k) / (k - 1) * 2 * pi
    for i, d in enumerate((-50, -25, 0, 25, 50)):
        L = 1.13 - .13 * abs(i - 2) * .9; W = .285; b = A([.50 * sin(np.radians(d)) * 1.10, .62 + .13 * cos(np.radians(d * 1.6))]); e, x_ = A([sin(np.radians(d)), cos(np.radians(d))]), A([cos(np.radians(d)), -sin(np.radians(d))]); v = .5 - .5 * cos(g); out = np.stack([W * sin(g) * (.50 + .60 * v), L * v], 1); inn = (out - A([0, .56 * L])) * A([.60, .70]) + A([0, .56 * L]); T = lambda q: b + q[:, :1] * x_ + q[:, 1:] * e; z = .010 * (1 if i % 2 else -1)
        o.append(tort(clean(face(sheet(np.stack([at(T(inn), .030 + z), at(T(out), .042 + z), at(T(out), -.042 + z), at(T(inn), -.030 + z)]), TS1, gloss=1.0, sharp=45), (0, 1.2, -.6))))); o.append(bead5(.095, GOLD, at(T(A([[0, .60 * L]])), z)[0])); o.append(bead5(.062, GOLD, at(T(A([[0, L * 1.02]])), z)[0]))
    m = join(*o); m.glow += .07; o = [m]; L0, L1 = (.10, .32, .10), (.36, .62, .20)
    for p, w, s_ in (([(-.62, .84, .24), (-.95, 1.02, .34), (-1.25, .98, .36)], .19, 1), ([(-.52, .78, .46), (-.80, .80, .74), (-.98, .66, .92)], .17, 2), ([(-.36, .92, -.62), (-.70, 1.06, -.80), (-1.02, .94, -.90)], .19, 3), ([(.24, .90, -.66), (.56, 1.00, -.84), (.86, .84, -.94)], .18, 4)): o.append(blade(p, w, L0, L1, n=5, fold=.25, wave=.06, seed=s_, prof=heartleaf))
    o += [bigrose((-.55, .92, .36), (-.50, .72, .48), .56, .2), bigrose((-.08, .98, -.66), (-.08, .55, -.84), .58, .9), bigrose((-.74, .86, -.18), (-.85, .60, -.10), .36, .4, 1.06)]; m = join(*o); m.glow += .06; return wear(m)
def bead5(r, c, at): return clean(blob(r, c, tuple(at), 0, sharp=180, gloss=.95)).paint(metal(c, .8))
def flounce(r0, r1, y0, y1, amp, waves, c, trim, ph=0.0, per=4, rows=(0, .42, .84, 1.0), lean=.0):
    """a gathered frill: smooth at the neck, in waves at its hem"""
    n = waves * per; a = np.arange(n + 1) / n * 2 * pi; g = a * waves + ph; P, C = [], []
    for t in rows: w = amp * t ** 1.2; b = a + .30 / waves * sin(2 * g) * t; r = r0 + (r1 - r0) * t + lean * w * cos(g); P.append(np.stack([sin(b) * r, y0 + (y1 - y0) * t + w * cos(g), cos(b) * r], 1)); C.append(np.zeros((n + 1, 3)) + (.80 + .20 * t + .10 * t * cos(g))[:, None])
    m = sheet(np.stack(P), np.stack(C), sharp=85, gloss=.12); k = 2 * n; m = clean(panel(m, lambda f, q: np.where((f % (n) >= 0)[:, None] & ((f % (n * (len(rows) - 1))) // n == len(rows) - 2)[:, None], trim, c))); m.leaf += .35; return face(m, (0, -3, 0)), np.stack(P)
def ruffles():
    o = []; WH = V(.99, .96, .92); D = []
    for i, (r0, r1, y0, y1, amp, wv, ph) in enumerate(((1.04, 1.86, -.10, -.42, .15, 13, 0), (1.03, 1.56, .10, .04, .13, 11, 1.4))):
        m, P = flounce(r0, r1, y0, y1, amp, wv, RED * (1.0 if i == 0 else 1.06), DARK, ph, lean=.35); o.append(m); n = P.shape[1] - 1; j = np.arange(1, n, 3 if i == 0 else 4); s_ = P[1] * .45 + P[2] * .55 if i == 0 else P[1] * .5 + P[2] * .5
        for q in j: p = s_[q]; T = s_[(q + 1) % n] - s_[(q - 1) % n]; N = unit(np.cross(P[2][q] - P[1][q], T)); N = N if N[1] > 0 else -N; D.append(clean(dot(.070, WH, p + N * .014, N, 8, 0, .04)))
    o += D; o.append(ring_(1.09, .12, DARK * .8, DARK * 1.5, 24, .06, .06, gloss=.5)); a = np.arange(10) / 10 * 2 * pi; c = np.stack([cos(a) * .15, sin(a) * .19], 1); br = clean(rings([(c, 0), (c * .95, .05), (c * .72, .055)], [GOLD * .7, GOLD, GOLD], (.075, (.96, .20, .26)), gloss=1.0, sharp=45)); br.glow += .14; o.append(br.move(0, .06, 1.075)); m = join(*o); m.swayby(lambda v: .07 * np.clip((np.hypot(v[:, 0], v[:, 2]) - 1.15) / .7, 0, 1)); m.glow += .08; return wear(m)
def fan():
    k = 16; n = 2 * k + 1; a = np.radians(np.linspace(-82, 82, n)); zz = .080 * np.where(np.arange(n) % 2, 1, -1); R1 = 2.42; P = []
    for r, q in ((1.00, .8), (1.07, .85), (1.98, 1.0), (2.06, 1.0), (2.30, 1.0), (R1, 1.0)): rr = r + (np.where(np.arange(n) % 2, .07, -.05) if r == R1 else 0); P.append(np.stack([sin(a) * rr, cos(a) * rr, zz * q * (.55 + .45 * r / R1)], 1))
    P = np.stack(P); m = sheet(P, (1, 1, 1), sharp=20, gloss=.22); w = 2 * k; COL = [GOLD1, RED, GOLD1, DARK * 1.2, V(.99, .93, .84)]; m = clean(panel(m, lambda f, c: A(COL)[(f % (w * 5)) // w] * np.where((f % w) % 2 == 0, 1.06, .80)[:, None])); m.leaf += .25; o = [m]; WH = V(.99, .96, .92)
    for r, js in ((1.34, range(3, w, 5)), (1.70, range(1, w, 4))):                                # white dots on the silk, on both sides
        for j in js:
            t = (r - 1.07) / (1.98 - 1.07); e = lambda i: P[1, i] * (1 - t) + P[2, i] * t; p, q = e(j), e(j + 1); N = unit(np.cross(q - p, P[2, j] - P[1, j])); o += [clean(dot(.070, WH, (p + q) / 2 + N * s_ * .012, N * s_, 7, 0, .03)) for s_ in (-1, 1)]
    WD = V(.30, .11, .06)
    for j in range(1, n - 1, 2): f = a[j]; d, s_ = A([sin(f), cos(f), 0]), A([cos(f), -sin(f), 0]); z = A([0, 0, .035 * (1 if (j // 2) % 2 else -1)]); o.append(clean(Mesh([d * .06 - s_ * .035 + z, d * .06 + s_ * .035 + z, d * 1.05 + s_ * .075 + z, d * 1.05 - s_ * .075 + z], [(0, 1, 2), (0, 2, 3)], [WD, WD, WD * 1.9, WD * 1.9], gloss=.7)))
    for s_ in (-1, 1): b = clean(box(.115, 2.36, .075, WD * 1.3, .02, gloss=.7)).move(0, .04, 0); o.append(b.turn(0, 0, -s_ * 84)); o += [clean(dot(.036, GOLD, A([sin(s_ * np.radians(84)) * r, cos(np.radians(84)) * r, -.042]), (0, 0, -1), 5, .9, .5)) for r in (.5, .95, 1.4, 1.85)]
    pv = clean(lathe([(0, -.12), (.10, -.115), (.13, -.09), (.13, .09), (.10, .115), (0, .12)], GOLD, 9, gloss=.95, sharp=50)).turn(90, 0, 0).paint(metal(GOLD, .8)); o.append(pv); m = join(*o).move(0, .06, 0).turn(-13, 0, 0).move(0, .17, -.34); m.swayby(lambda v: .05 * np.clip((v[:, 1] - 1.2) / 1.4, 0, 1)); o = [m]
    o.append(rcube(.86, .30, .52, .10, 1, DARK * 1.3, 1, gloss=.4).move(0, -.09, -.32)); o[-1] = clean(o[-1]); o.append(bigrose((0, .20, -.62), (0, .42, -.9), .40, .3)); o += [blade(p, .15, (.10, .30, .10), (.34, .58, .20), n=5, fold=.25, prof=heartleaf, seed=i) for i, p in enumerate(([(.22, .18, -.56), (.48, .24, -.66), (.72, .14, -.68)], [(-.22, .18, -.56), (-.48, .24, -.66), (-.72, .14, -.68)]))]
    o += [strap(BACK, .56, -.07, 0, .026, RED * .62, RED * 1.02, .015, 28, gloss=.5, bulge=.03)]
    for s_, L in ((1, .52), (1.35, .40)): x = s_ * .30; c = clean(pipe([(x * .4, .08, -.62), (x, -.02, -.66), (x * 1.15, -.02 - L * .55, -.70)], [.026] * 3, 4, 4, GOLD, gloss=.6)); t = clean(lathe([(.02, -.36), (.105, -.34), (.085, -.10), (.045, -.05), (.060, .0), (0, .04)], RED * .95, 7, sharp=50, gloss=.3)).move(x * 1.15, -.02 - L * .55, -.70); q = join(c, t); q.swayby(lambda v: .16 * np.clip(.1 - v[:, 1], 0, .6)); o.append(q)
    m = join(*o); m.glow += .09; return wear(m)
# ---------- the unicorn
BOW = [V(.97, .28, .36), V(1.0, .56, .20), V(1.0, .84, .26), V(.44, .82, .36), V(.24, .74, .93), V(.38, .47, .96), V(.74, .44, .94)]
def lock(p, w, c, m=4, n=6, flat=.50, side=(1, 0, 0), sway=.10):
    """a thick shining strand of hair, darker at the root"""
    g = clean(pipe(p, w * A([.50, 1.0, 1.02, .70, .06]), m, n, V(*c) * .78, np.minimum(V(*c) * 1.10 + .06, 1), flat=flat, side=side, cap=False, gloss=.55, sharp=180)); y = A(p[0], float); L = np.linalg.norm(A(p[-1], float) - y); g.swayby(lambda v: sway * np.clip(np.linalg.norm(v - y, axis=1) / L, 0, 1) ** 1.6); return g
def horn():
    k, m, L, r0 = 22, 10, 1.90, .285; a = np.arange(m + 1) / m * 2 * pi; P, C = [], []
    for x in np.linspace(0, 1, k): g = np.abs(cos(a + x * 13.5)) ** .8; r = (r0 * (1 - x) ** .88 + .014) * (.80 + .30 * g); P.append(np.stack([cos(a) * r, a * 0 + x * L, sin(a) * r], 1)); C.append(mix(np.broadcast_to(V(.80, .36, .09), (m + 1, 3)), mix(V(1.0, .76, .26), V(1.0, .94, .72), np.array(x * .9)), smooth(.15, .80, g)))
    h = face(clean(sheet(np.stack(P), np.stack(C), gloss=.95, sharp=80)), (0, .7, 0)); h.glow += .20; h = h.turn(17, 0, 0).move(0, .90, .26); o = [h]
    o += [lock([(x, 1.02, .02), (x * 1.3, 1.16, -.26), (x * 1.8, 1.05, -.66), (x * 2.2, .74, -.98), (x * 2.5, .42, -1.12)], .20, BOW[j], 4, 6) for x, j in ((-.36, 0), (-.18, 2), (0, 3), (.18, 4), (.36, 6))]
    FL = [((.98, .40, .60), (1.0, .72, .82)), ((.55, .42, .96), (.80, .72, 1.0)), ((1.0, .62, .20), (1.0, .88, .50)), ((.30, .70, .92), (.68, .92, 1.0))]
    for i, d in enumerate((0, 52, 104, 156, 204, 256, 308)):
        f = np.radians(d); n = unit(A([sin(f) * .9, .75, cos(f) * .9])); r = .27 if i % 2 == 0 else .23; c = A([sin(f) * .42, 1.07 - .16 * abs(sin(f)) - .10 * max(cos(f), 0), cos(f) * .42 + .24]); o += [round_(c, n, r, 5, 16, .44, *FL[i % 4], phase=i, bend=.06), dot(r * .25, (1.0, .88, .40), c + n * r * .12, n, 6, .3, .7)]
    f = np.radians(np.linspace(-82, 82, 13)); o.append(clean(face(band(np.stack([sin(f) * 1.045, cos(f) * 1.045, f * 0 + .16 - .10 * np.abs(sin(f))], 1), (0, 0, 1), .075, V(.90, .42, .62), V(1.0, .66, .80), .015, n=3, gloss=.6)))); s_ = [star5(.19, .06).turn(0, q * 62, 0).move(q * 1.02, .60, .18) for q in (-1, 1)]; [setattr(x, 'glow', x.glow + .2) for x in s_]; o += s_
    m = join(*o); m.glow += .08; return wear(m)
def rainbowmane():
    o = []; T, k = np.linspace(.10, 1.0, 7), unit(A([0, .24, .21])); N = A([0, k[2], -k[1]]); c = A([0, .855, .300]) * (1 - T)[:, None] + A([0, .640, .085]) * T[:, None]; top = c + N * (NECK.skin(c, np.zeros((7, 3)) + N) + .004)[:, None]; I = NECK.into; dn = unit(A([0, -.95, -.22]))
    for i in range(7):
        C, p = BOW[i], top[i]; L = 1.0 + .12 * sin(i * 2.1); h = .046 + .008 * (i % 2); o.append(lock(I([p - N * .012, p + N * h * .8 + k * .006, p + N * h * 1.2 - k * .034, p + N * h * .8 - k * .082, p + N * h * .2 - k * .118]), .250, C, 5, 5, .62))
        for s_ in (-1, 1):
            w = float(np.clip(NECK.skin(p - N * .060, A([[s_, 0, 0]]))[0], .050, .088)); g = A([s_ * 1., 0, 0]); o.append(lock(I([p + g * .004 - N * .008, p + g * w * .60 + N * .016 - k * .008, p + g * (w + .024) - N * .034 - k * .018, p + g * (w + .027) - N * .040 + dn * .066 * L, p + g * (w + .052) - N * .040 + dn * .122 * L]), .345, C * (.96 + .06 * (i % 2)), 5, 6, .40, side=(0, 1, 0)))
    o.append(ring_(1.07, .085, V(.90, .42, .62), V(1.0, .68, .82), 20, .06, gloss=.6)); s_ = star5(.32, .09); s_.glow += .22; f0 = NECK.out((0, 0, 1.12)); o.append(hang(s_, NECK, f0[1] - .038, f0[2] + .010)); o += [clean(dot(.055, BOW[(i * 2) % 7], (sin(f) * 1.07, 0, cos(f) * 1.07), (sin(f), 0, cos(f)), 6, .9, .7)) for i, f in enumerate(np.radians([28, 58, 88, -28, -58, -88]))]; m = join(*o); m.glow += .10; return wear(m)
def puffs(E, white=V(1.0, .995, .985), sky=.0):
    """soft clouds: balls and eggs [(x, y, z, (rx, ry, rz), degrees, colour from below), ...] without the parts that are inside another one"""
    T = [(A(e[:3], float), A(e[3], float), rot(0, 0, e[4]).astype(float)) for e in E]; o = []
    for i, e in enumerate(E):
        g = blob(e[3], white, n=1, sharp=180).turn(0, 0, e[4]).move(*e[:3]).solid(); keep = np.ones(len(g.f), bool); c = V(*e[5]); y = (g.v[:, 1] - e[1]) / e[3][1]; g.c = mix(np.broadcast_to(c, g.v.shape), white, smooth(-.75, .55, y * .6 + g.nn[:, 1] * .5)).astype(F)
        for j, (ce, r, M) in enumerate(T):
            if j != i: q = np.linalg.norm((g.v - ce) @ M / r, axis=1) < (.985 if np.prod(r) > np.prod(T[i][1]) or (np.prod(r) == np.prod(T[i][1]) and j < i) else .92); keep &= ~q[g.f].all(1)
        g.f = g.f[keep]; o.append(g)
    return clean(join(*o))
def cloudwings():
    PK, LI, BLU, PE = (1.0, .62, .78), (.76, .64, 1.0), (.50, .78, 1.0), (1.0, .78, .62)
    w = puffs([(.34, .26, 0, (.36, .32, .28), 20, PK), (.80, .76, .02, (.44, .40, .31), 30, PK), (1.34, 1.24, .02, (.48, .42, .31), 30, LI), (1.90, 1.60, 0, (.46, .36, .27), 26, BLU), (2.40, 1.84, 0, (.36, .24, .20), 24, BLU), (2.14, 1.20, -.03, (.50, .245, .21), 6, BLU), (1.78, .82, -.03, (.50, .245, .21), -4, LI), (1.30, .46, -.03, (.46, .235, .20), -12, PK), (.82, .14, -.03, (.38, .20, .18), -18, PE)])
    st = [star5(r, .06).turn(0, 0, a).move(x, y, z * s_) for x, y, z, r, a in ((1.36, 1.10, .33, .19, 10), (1.96, 1.46, .27, .15, -14)) for s_ in (-1, 1)]; [setattr(x, 'glow', x.glow + .25) for x in st]; w = join(w, *st).turn(0, 24, 0).move(.06, .02, -.16); w.swayby(lambda v: .16 * np.clip((v[:, 0] - .5) / 1.8, 0, 1) ** 1.6); o = [w, mirror(w)]
    o.append(puffs([(0, .10, -.20, (.30, .24, .26), 0, PK), (.02, .02, .06, (.22, .17, .20), 0, PK)])); o.append(strap(BACK, .56, -.05, 0, .013, V(.90, .42, .62), V(1.0, .66, .80), .017, 18, 2, gloss=.6)); m = join(*o); m.glow += .14; return wear(m)
PROPS = dict(calf_milkcap=milkcap, calf_bigbell=bigbell, calf_bottles=bottles, calf_rose=rosecomb, calf_ruffles=ruffles, calf_fan=fan, calf_horn=horn, calf_rainbowmane=rainbowmane, calf_cloudwings=cloudwings)
def count(P):
    """python wear_calf.py: only counts the triangles (PYTHONPATH=.. is needed)"""
    import traceback
    for k, f in P.items():
        try: m = f()['mesh']; print('%-20s %5d  %s .. %s' % (k, tris(m), m.v.min(0).round(2), m.v.max(0).round(2)))
        except Exception: print('%-20s FAILED %s' % (k, traceback.format_exc(limit=-3)[-600:]))
if __name__ == '__main__': count(PROPS)
