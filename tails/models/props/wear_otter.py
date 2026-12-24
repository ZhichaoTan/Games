"""What only the otter wears: the diver (mask with snorkel, shells, twin tanks) and the surfer (flower visor, lei, surfboard)."""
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
def frond(at, d, up, L, w, c0, c1, **k): d = unit(A(d, float)); up = A(up, float); at = A(at, float); return blade([at, at + d * L * .5 + up * L * .10, at + d * L - up * L * .10], w, c0, c1, up=up, n=5, **k)
def hibiscus(c, n, r, ph=0.0, tone=((.80, .06, .22), (1.0, .36, .40))):
    """five wide petals, a dark heart and the long yellow stamen"""
    N = unit(A(n, float)); c = A(c, float); T = S.frame(n); s = T[:, 0] * cos(ph) + T[:, 1] * sin(ph); d = N + s * .45; q = [round_(c, n, r, 5, 24, .47, *tone, phase=ph, fold=.18, bend=.10), dot(r * .24, V(*tone[0]) * .62, c + N * r * .10, n, 6, rise=.3), pipe([c, c + d * r * .45, c + d * r * .80], [r * .045, r * .035, r * .03], 4, 3, (1, .86, .60)), blob(r * .085, (1.0, .80, .18), tuple(c + d * r * .82), 0)]; return clean(join(*q))
def plumeria(c, n, r, ph, c1, c0=(1.0, .74, .20)):
    N = unit(A(n, float)); return join(round_(c, n, r, 5, 20, .40, c0, c1, phase=ph, fold=.22, bend=.05, seed=int(ph * 9)), dot(r * .13, V(*c0) * .92, A(c) + N * r * .10, n, 5, rise=.2))
# ---------- diver
def divemask():
    TL, CO = V(.05, .50, .56), V(.98, .42, .16); n = 34; a = np.arange(n) / n * 2 * pi; x = 1.92 * np.sign(cos(a)) * np.abs(cos(a)) ** .80; y = .98 * np.sign(sin(a)) * np.abs(sin(a)) ** .72; y = np.where(y < 0, y * (1 - .52 * np.exp(-(x / .48) ** 2)), y * (1 - .10 * np.exp(-(x / .5) ** 2))); o = []
    Z = lambda x, r: .42 - .115 * x * x + r
    def loop(k, r, dy=0): q = np.stack([x * (1 + (k - 1) * .62), (y - .02) * k + dy], 1); return np.concatenate([q, Z(q[:, 0], r)[:, None]], 1)[list(range(n)) + [0]]
    rim = sheet(np.stack([loop(1.0, -.42), loop(1.18, -.30), loop(1.24, -.02), loop(1.18, .10), loop(1.06, .13), loop(1.0, .08), loop(.93, .02), loop(.90, -.20)]), np.stack([np.zeros((n + 1, 3)) + c for c in (TL * .55, TL * .8, TL, TL * 1.25, TL * 1.1, V(1.0, .60, .14), CO, CO * .6)]), flip=True, sharp=70, gloss=.45); o.append(clean(rim))
    for s_ in (-1, 1):                                                                       # light on the glass, in the corner of the window: the eyes stay free
        for w0, w1, k in ((.78, .845, .30), (.70, .735, .20)):
            f = np.radians(np.linspace(118 if s_ < 0 else 28, 152 if s_ < 0 else 62, 5)); f = f.mean() + (f - f.mean()) * k / .30; q = np.stack([np.stack([1.88 * w * np.sign(cos(f)) * np.abs(cos(f)) ** .8, .96 * w * np.abs(sin(f)) ** .72], 1) for w in (w1, w0)]); g = clean(sheet(np.concatenate([q, Z(q[..., 0], .03)[..., None]], 2), (.90, .97, 1.0), gloss=1.0, flip=True)); g.glow += .35; o.append(g)
        q = clean(rcube(.20, .42, .26, .07, 1, STEEL, gloss=.8)).paint(metal(STEEL, .7, (.92, .96, 1.05))).move(0, -.21, 0).turn(0, 52 * s_, 0).move(s_ * 2.08, .02, -.16); o.append(q)
    g = np.linspace(0, 1, 17); st = line([(2.04, .02, -.10), (2.26, .08, -.80), (2.22, .34, -1.9), (1.50, .74, -3.40), (0, .94, -4.02), (-1.50, .74, -3.40), (-2.22, .34, -1.9), (-2.26, .08, -.80), (-2.04, .02, -.10)], 21); o.append(clean(band(st, unit(-st * A([.42, 0, .22]) * smooth(.3, 1.6, -st[:, 2])[:, None] - A([0, 0, .5]) * smooth(.3, 1.6, -st[:, 2])[:, None] * (st[:, 2:] < -2) * -.0 + A([0, 2.2, 0]) + (st - A([0, 0, -1.8])) * A([-.35, 0, -.35]) * smooth(.3, 1.2, -st[:, 2])[:, None]), .20 + .14 * np.exp(-(np.linspace(-1, 1, 21) / .22) ** 2), TL * .62, TL * 1.0, .03, gloss=.35, n=3)))
    YE = V(1.0, .80, .12); sp = [(.95, -1.42, .62), (1.55, -1.52, .42), (2.12, -1.16, .02), (2.38, -.30, -.28), (2.42, .9, -.52), (2.36, 2.1, -.86), (2.26, 2.95, -1.22)]; tb = clean(pipe(sp, [.13, .17, .19, .19, .185, .185, .185], 9, 15, YE, V(1.0, .84, .20), gloss=.55)); o.append(tb)
    tip = clean(pipe([(2.30, 2.62, -1.07), (2.27, 2.86, -1.18), (2.23, 3.16, -1.34)], [.235, .25, .235], 9, 3, CO, V(1.0, .46, .18), gloss=.5)); hole = dot(.17, (.16, .07, .05), (2.222, 3.225, -1.375), (-.03, .32, -.17), 8, rise=.02); clip_ = clean(pipe([(2.42, -.10, -.32), (2.425, .06, -.36), (2.43, .22, -.40)], [.235, .245, .235], 8, 3, RUB * 1.3, gloss=.4)); o += [tip, hole, clip_]
    m = join(*o); m.glow += .08; return wear(m)
def scallop(r, c0, c1, k=7):
    """a fan shell: ribs from the hinge at the top, looks to +Z, hinge at the origin, hangs down"""
    n = 2 * k + 1; f = np.radians(np.linspace(-66, 66, n)); z = np.arange(n) % 2; rs = A([.10, .45, .80, 1.0]); P = []; C = []
    for i, q in enumerate(rs): rr = q * r * (1 + (.045 * z if i > 1 else 0)); P.append(np.stack([sin(f) * rr * .98, -cos(f) * rr * 1.04, r * (.05 + .30 * sin(pi * min(q * .80 + .10, 1)) - .10 * q + .055 * z * q) * np.cos(f * .75)], 1)); C.append(np.zeros((n, 3)) + mix(V(*c0), V(*c1), np.array(.5 + .5 * cos(q * 11))) * (.86 + .14 * z)[:, None])
    fr = sheet(np.stack(P), np.clip(np.stack(C), 0, 1), gloss=.5, sharp=60); ear = clean(blob((r * .26, r * .10, r * .09), V(*c0) * .95, (0, -r * .05, r * .03), 0, gloss=.4)); return clean(join(fr, ear))
def shells():
    n = 24; a = np.arange(n + 1) / n * 2 * pi; g = lambda f, r=1.07: A([sin(f) * r, -.05 - .10 * cos(f) ** 3 * (cos(f) > 0), cos(f) * r]); o = [clean(tube([g(x) for x in a], .034, (.86, .66, .40), 3, caps=False))]
    kinds = [((.99, .62, .50), (1.0, .90, .80)), ((.98, .95, .88), (.92, .70, .52)), ((.72, .52, .86), (.96, .88, .98)), ((1.0, .80, .42), (1.0, .95, .80))]
    def put(m, f, dy=0.0, r=1.09, tilt=-9): p = g(f, r); return m.turn(tilt, 0, 0).turn(0, np.degrees(f), 0).move(p[0], p[1] + dy, p[2])
    o.append(put(scallop(.62, *kinds[0], k=8), 0, .02, 1.12, -14))
    for i, (d, r) in enumerate(((34, .40), (-34, .40), (64, .33), (-64, .33), (142, .36), (-142, .36), (180, .44))): o.append(put(scallop(r, *kinds[(1, 1, 2, 2, 3, 3, 0)[i]], k=5), np.radians(d), 0, 1.10, -8))
    for i, d in enumerate((17, -17, 50, -50, 80, -80, 96, -96, 112, -112, 126, -126, 160, -160)): p = g(np.radians(d), 1.10); b = bead(.095 if i % 4 < 2 else .080, (.97, .94, .92) if i % 4 < 2 else (.18, .66, .68), tuple(p), gloss=.9); b.glow += .10; o.append(b)
    m = join(*o); m.glow += .07; return wear(m)
def airtank():
    YE, CO = V(1.0, .74, .06), V(.96, .30, .12); r = .335; mt = metal(STEEL, .66, (.92, .96, 1.05)); mb = metal(BRASS, .74); o = []
    pr = [(0, -.02), (.20, .0), (r * .90, .06), (r * 1.06, .17), (r * 1.06, .30), (r, .305), (r, .56), (r, 1.08), (r, 1.085), (r, 1.26), (r * .95, 1.38), (r * .74, 1.50), (r * .42, 1.575), (.10, 1.60), (.10, 1.68)]; cs = [CO * .92] * 5 + [YE] * 3 + [CO] * 3 + [CO] * 2 + [STEEL * .8] * 2; k = 12
    for s_ in (-1, 1):
        t = lathe(pr, YE, k, gloss=.62, sharp=66); t.c = np.repeat(A(cs), k + 1, 0).astype(F); t = clean(t); hi = clean(band([(.0, .40, r + .004), (.0, .72, r + .004), (.0, 1.02, r + .004)], (1, 0, 0), [.030, .034, .030], (1, .93, .62), (1, .95, .70), n=2)).turn(0, -14 * s_, 0); hi.glow += .15; o.append(join(t, hi).move(s_ * .355, 0, 0))
        kn = clean(lathe([(0, 0), (.095, 0), (.105, .03), (.105, .10), (.085, .13), (0, .135)], CO, 8, gloss=.5, sharp=50)).turn(0, 0, -90 * s_).move(s_ * .46, 1.70, 0); o.append(kn); o.append(clean(lathe([(.075, 1.62), (.085, 1.66), (.085, 1.76), (.05, 1.80), (0, 1.80)], BRASS, 9, gloss=.95, sharp=50)).paint(mb).move(s_ * .355, 0, 0))
    o.append(clean(pipe([(-.35, 1.71, 0), (0, 1.71, 0), (.35, 1.71, 0)], [.055] * 3, 7, 3, BRASS, gloss=.95)).paint(mb)); o.append(clean(lathe([(.0, -.09), (.12, -.08), (.13, 0), (.12, .08), (0, .09)], STEEL, 10, gloss=.95, sharp=50)).turn(90, 0, 0).move(0, 1.71, .02).paint(mt))
    for y in (.46, 1.00):                                                                    # the steel belts that hold the two together
        g = np.radians(np.linspace(-90, 90, 8)); R_ = r + .022; q = np.concatenate([np.stack([.355 + cos(g) * R_, sin(g) * R_], 1), np.stack([-.355 - cos(g) * R_, -sin(g) * R_], 1)]); q = np.concatenate([q, q[:1]]); o.append(clean(band(np.stack([q[:, 0], q[:, 0] * 0 + y, q[:, 1]], 1), (0, -1, 0), .058, STEEL * .8, STEEL, .012, edge=.02, n=3, gloss=.9)).paint(mt)); o.append(buckle(.17, .15, (0, y, R_ + .005), c=STEEL))
    bp = clean(box(.92, 1.34, .14, RUB * 1.5, .05, gloss=.25)).move(0, .12, -.36); o.append(bp)
    hs = clean(pipe([(.10, 1.72, .10), (.30, 1.86, .26), (.66, 1.70, .22), (.86, 1.34, .02), (.88, .96, -.16), (.80, .66, -.34)], [.048] * 6, 6, 13, RUB * 1.6, gloss=.4)); gg = clean(lathe([(0, 0), (.13, 0), (.14, .05), (.115, .06), (0, .062)], BRASS, 12, gloss=.9, sharp=45)).paint(mb); fc = dot(.108, (.97, .96, .92), (0, .066, 0), (0, 1, 0), 10, rise=.02); nd = Mesh([(-.012, .072, 0), (.012, .072, 0), (.045, .072, -.085)], [(0, 1, 2)], (.90, .15, .12), nn=[(0, 1, 0)] * 3); G = join(gg, fc, nd).turn(90, 0, 0).move(.88, .92, .02)
    m = join(*o, hs, G).turn(90, 0, 0).turn(0, 0, 180)                                       # lies down: valves to the head, the plate below
    m.move(0, .50, -.98).turn(-30, 0, 0, about=(0, .30, -.6)); vest = clean(blob((.60, .30, .70), V(.10, .26, .38), (0, .10, .02), 1, .03, 2, 3, gloss=.2, mat='cloth')).turn(-16, 0, 0); m = join(m, vest)
    for z in (.44, -.40): m = join(m, girth(z, .085, RUB * 1.9, gloss=.35))
    m.glow += .08; return wear(m)
# ---------- surfer
def visor():
    TQ, WH, CO = V(.10, .66, .68), V(.98, .97, .92), V(.98, .46, .30); n = 34; a = np.arange(n + 1) / n * 2 * pi; o = []
    b = lathe([(.640, .70), (.700, .715), (.722, .80), (.712, .96), (.690, 1.00), (.650, .985), (.655, .85)], TQ, n, 'cloth', sharp=70); b.uv *= 2.4; b = panel(b, lambda f, m: np.where(((m[:, 1] > .80) & (m[:, 1] < .93) & (np.hypot(m[:, 0], m[:, 2]) > .70))[:, None], WH, TQ)); o.append(b)
    u = np.linspace(-1, 1, 19); f = u * np.radians(82); t = A([0, .14, .45, .78, .96, 1.0, .97]); len_ = .82 * np.maximum(cos(f * 1.09), 0) ** .55; G = lambda t, dy: np.stack([sin(f) * (.705 + len_ * t * .92), .775 - .20 * t * t * len_ - .16 * (np.abs(u) ** 2.2) * t + dy, cos(f) * (.705 + len_ * t)], 1)
    P = [G(q, d) for q, d in zip(t, (0, .012, .02, .018, .014, 0, -.03))] + [G(.80, -.028), G(.3, -.02), G(0, -.02)]; cs = [TQ, TQ, TQ * 1.02, TQ, WH, WH, WH * .9, TQ * .7, TQ * .6, TQ * .5]; br = sheet(np.stack(P), np.stack([np.zeros((19, 3)) + c for c in cs]), 'cloth', 2.4, True, sharp=75); o.append(br)
    for q in (.36, .60, .80): p = G(q, .021); o.append(stitch(p, (0, 1, .1), 17, .030, .008, (.86, .97, .95), up=.006, a=.06, b=.94))
    e = lambda d, y, r: A([sin(np.radians(d)) * r, y, cos(np.radians(d)) * r]); f1 = lambda d, y, r, up=.5: (e(d, y, r), e(d, 0, 1) + A([0, up, 0]))
    for d, L, y in ((88, .46, .80), (152, .52, .82), (118, .44, 1.14), (66, .36, 1.00)): o.append(frond(e(d, y, .72), e(d, .30, 1) * .5 + A([cos(np.radians(d)), 0, -sin(np.radians(d))]) * (-1 if d < 90 else 1) * -.9 + A([0, .15, 0]), e(d, .7, 1), L, .11, (.10, .36, .12), (.42, .68, .22), fold=.25))
    c, nn = f1(112, 1.00, .79, .60); o.append(hibiscus(c, nn, .58, .3)); c, nn = f1(160, .92, .77, .5); o.append(plumeria(c, nn, .33, .6, (1.0, .97, .88))); c, nn = f1(72, .95, .77, .6); o.append(plumeria(c, nn, .30, .1, (1.0, .90, .62)))
    m = join(*o); m.glow += .07; return wear(m.turn(-4, 0, 0).move(0, -.09, 0))
def lei():
    o = []; k = 21; C1 = [(1.0, .42, .56), (1.0, .97, .90), (1.0, .60, .20), (1.0, .72, .80)]; C0 = [(.86, .10, .32), (1.0, .76, .20), (.94, .30, .08), (.94, .24, .48)]
    for i in range(k): f = (i + .5) / k * 2 * pi; e = A([sin(f), 0, cos(f)]); up = -.42 if i % 2 else .55; p = e * 1.10 + A([0, -.13 if i % 2 else .09, 0]); o.append(plumeria(p, e + A([0, up, 0]), (.36, .32, .34)[i % 3], i * 1.3, C1[i % 4], C0[i % 4]))
    n = 22; q = R(3); f = (np.arange(n) + .3) / n * 2 * pi; e = np.stack([sin(f), f * 0, cos(f)], 1); sg = np.where(np.arange(n) % 2, 1.0, -1.0)[:, None]; o.append(leaflets(e * 1.06, e * .75 + A([0, 1, 0]) * sg * .75 + np.stack([cos(f), f * 0, -sin(f)], 1) * q.uniform(-.5, .5, (n, 1)), e + A([0, .5, 0]), .36, .085, (.12, .40, .12), (.48, .74, .26), bend=.08, seed=2))
    o.append(clean(lathe([(1.0, -.14), (1.075, -.08), (1.085, .06), (1.0, .13)], (.16, .40, .14), 18))); m = join(*o); m.glow += .08; return wear(m)
def surfboard():
    L = 3.05; SK, CR, CO, NV = V(.12, .66, .74), V(.99, .95, .84), V(.98, .40, .22), V(.06, .24, .40); w = lambda t: .50 * np.clip(sin(pi * np.clip(t, 0, 1) ** .88), 0, 1) ** .50 * (1 - .10 * t) + .004; h = lambda t: .075 * np.clip(sin(pi * np.clip(t, 0, 1)), 0, 1) ** .4 + .004; z = lambda t: .30 * np.clip(t - .55, 0, 1) ** 2 * 1.9 + .10 * np.clip(.25 - t, 0, 1) ** 2 * 6
    b, at = slab(L, w, h, z, 12, 20, CR, cut=(.62, pi - .62), gloss=.75); b.c = np.where((np.tile(np.sort(np.concatenate([np.arange(13) / 12 * 2 * pi, [.608, .632, pi - .632, pi - .608]])), 20)[:, None] - pi / 2).__abs__() < pi / 2 - .62, CR, SK).astype(F) if len(b.v) == 20 * 17 else b.c; o = [b]
    def strip(x0, x1, t0, t1, c, n=13, up=.006): t = np.linspace(t0, t1, n); xs = np.linspace(0, 1, 4); f = lambda q, t: q(t) if callable(q) else t * 0 + q; o.append(clean(sheet(np.stack([at(f(x0, t) * (1 - u) + f(x1, t) * u, t, up) for u in xs], 1), c, gloss=.75, flip=True)))
    strip(-.05, .05, .02, .985, V(.60, .36, .18), 16, .005); [strip(s_ * .16 - .035, s_ * .16 + .035, .03, .97, CO, 15) for s_ in (-1, 1)]
    for t0, t1, c in ((.70, .765, CO), (.785, .81, NV), (.655, .68, NV)): strip(-.90, .90, t0, t1, c, 3, .010)
    hb = hibiscus((0, 0, 0), (0, 0, 1), .42, .3); hb.scale(1, 1, .38); c_ = at(np.array(.0), np.array(.40), .012); o.append(hb.move(*c_)); [o.append(plumeria(at(np.array(x), np.array(t), .015), (0, 0, 1), r, p, (1, .97, .88))) for x, t, r, p in ((-.52, .51, .20, .4), (.55, .30, .19, 1.0))]
    fin = lambda x, k, a: clean(sheet(np.stack([[(x, .30 + .34 * k * (1 - q) + .02 * q - .16 * q * q, -.05 - .30 * k * q), (x + .024 * (1 - q), .30 + .13 * k * (1 - q) - .10 * q, -.05 - .30 * k * q), (x, .30 - .05 * k - .20 * q, -.05 - .30 * k * q), (x - .024 * (1 - q), .30 + .13 * k * (1 - q) - .10 * q, -.05 - .30 * k * q), (x, .30 + .34 * k * (1 - q) + .02 * q - .16 * q * q, -.05 - .30 * k * q)] for q in (0, .4, .75, 1)]), CO, gloss=.6)); o.append(fin(0, 1, 0))
    m = join(*o).move(0, -1.42, 0).turn(0, 180, 0)                                            # deck looks back
    m = m.scale(1.14).turn(63, 0, 0).turn(0, 0, -20).turn(0, 24, 0).move(-.05, .50, -.16); s_ = []
    tw = lathe([(0, -.60), (.10, -.61), (.235, -.60), (.25, -.56), (.25, -.40), (.25, -.24), (.25, -.08), (.25, .08), (.25, .24), (.25, .40), (.25, .56), (.235, .60), (.10, .61), (0, .60)], (1, 1, 1), 11, 'cloth', sharp=60); tw.uv *= 2.2; tw = panel(tw, lambda f, q: np.where((np.floor((q[:, 1] + .08) / .16).astype(int) % 2 == 0)[:, None], V(.99, .95, .86), V(1.0, .66, .22))); s_.append(tw.turn(0, 0, 90).warp(lambda v: v - np.stack([v[:, 0] * 0, .16 * v[:, 0] ** 2, v[:, 0] * 0], 1)).turn(0, 12, 0).move(0, .20, .30))
    for z_ in (.36, -.36): s_.append(girth(z_, .065, V(.90, .74, .48), gloss=.1))
    m = join(m, *s_); m.glow += .08; return wear(m)
PROPS = dict(otter_divemask=divemask, otter_shells=shells, otter_airtank=airtank, otter_visor=visor, otter_lei=lei, otter_surfboard=surfboard)
# ---------- the coral princess (helpers of other files keep their own names here, so that nothing above changes)
import wear_panda as WP, wear_kangaroo as WK, wear_hamster as WHA
UP3, PE0, PE1, AQ0, AQ1 = A([0, 1., 0]), V(.78, .70, .82), V(1.0, .985, .96), V(.02, .36, .42), V(.12, .72, .74); ON3, OB3 = WP.WC.Body('otter', .420, .280, .140, .62), WP.WC.Body('otter', .436, -.02, .137)
def pearl3(r, at, n, k=6, tint=(1, 1, 1), f=(-14, 44, 90)): m = WHA.dome(r, PE0 * V(*tint), PE1 * V(*tint), tuple(at), tuple(n), k, f, gloss=1.0); m.glow += .14; return m
def nacre(v, k=3.2, ph=0.0):
    """mother of pearl: white that shimmers in pink, sea-green and lilac"""
    q = v[:, 0] * .9 + v[:, 1] * 1.3 + ph; w = lambda s_: (.5 + .5 * sin(q * k + s_))[:, None]; return np.clip(V(.965, .945, .960) - w(0) * V(.0, .16, .10) - w(2.1) * V(.20, .02, .04) - w(4.2) * V(.10, .10, .0), 0, 1)
def fan3(R_, k, m, wide, bulge, cols, tone=(.76, 1.02, 1.02), deep=.045, ends=.055, **q):
    """a ribbed scallop shell: its hinge lies at 0, it opens to +Y, its round side looks to +Z; cols = one colour for each growth ring"""
    n = 3 * k + 1; u = np.linspace(-1, 1, n); f = np.radians(wide) * u; j = np.arange(n) % 3; rib = np.where(j == 0, 0.0, 1.0); rib[[0, -1]] = .35; P = []
    for t in np.concatenate([np.linspace(.07, 1, m), [1.0]]): last = len(P) == m; r = R_ * t * (1 - .27 * np.abs(u) ** 2.6) * (1 + ends * (rib - .5) * t ** 4 - (.03 if last else 0)); z = R_ * bulge * np.sin(pi * (.10 + .80 * t)) ** .8 * (1 - .50 * u * u) + R_ * deep * rib * t ** .7 - (.045 * R_ if last else 0); P.append(np.stack([sin(f) * r, cos(f) * r, z], 1))
    C = A([list(c) for c in cols] + [list(A(cols[-1]) * .9)], float)[:, None]; g = clean(WP.cells(np.stack(P), C, A(tone)[j][None], True, mat='plain', sharp=70, **q)); return WP.WC.face(g, (0, R_ * .5, -R_ * 2)), np.stack(P)
def coral():
    CO0, CO1, CO2, PI0, PI1, PI2 = V(.66, .03, .07), V(.97, .20, .14), V(1.0, .62, .50), V(.84, .20, .38), V(1.0, .50, .60), V(1.0, .88, .88); ring = lambda d, h=0.0: A([sin(np.radians(d)) * (.83 + h), .80 + .05 * cos(np.radians(d)) + h * .3, cos(np.radians(d)) * (.82 + h)]); TR = [(180, 1.34, .140, 0), (138, 1.08, .128, 1), (-138, 1.00, .128, 1), (92, .62, .098, 0), (-92, .68, .098, 0), (52, .62, .094, 1), (-52, .56, .094, 1)]; parts = []
    for i, (d, H, r, _) in enumerate(TR):                                                      # each a little tree with a fork and side arms
        e = A([sin(np.radians(d)), 0, cos(np.radians(d))]); t = A([e[2], 0, -e[0]]) * (1 if i % 2 else -1); p = ring(d); l = .20 if i < 3 else .30; a = p - UP3 * .06; b = p + UP3 * H * .40 + t * .07 * H + e * l * .35 * H; c = p + UP3 * H - t * .08 * H + e * l * H; b1 = b + t * .34 * H + UP3 * .26 * H + e * .05 * H; m2 = b * .55 + c * .45; b2 = m2 - t * .30 * H + UP3 * .20 * H + e * .08 * H; a1 = p + UP3 * H * .16; a2 = a1 - t * .30 * H + UP3 * .26 * H + e * .10 * H
        parts += [(S.cone(V(*x), V(*y), r * r0, r * r1), .035) for x, y, r0, r1 in ((a, b, 1.0, .80), (b, c, .80, .56), (b, b1, .70, .56), (b1, b1 + t * .10 * H + UP3 * .24 * H, .60, .50), (m2, b2, .62, .50), (a1, a2, .66, .52))]
    az = np.radians([x[0] for x in TR]); top = A([ring(x[0])[1] + x[1] for x in TR]); hh = A([x[1] for x in TR]); pk = A([x[3] for x in TR])
    def col(v, n): f = np.arctan2(v[:, 0], v[:, 2]); i = np.argmin(np.abs(np.angle(np.exp(1j * (f[:, None] - az[None])))), 1); u = 1 - (top[i] - v[:, 1]) / hh[i]; g = smooth(-.8, .5, n[:, 1] + .35 * np.hypot(n[:, 0], n[:, 2])); w = lambda a, b, c: mix(mix(np.zeros_like(v) + a, b, g), c, smooth(.42, .95, u) * .85); return np.where((pk[i] > 0)[:, None], w(PI0, PI1, PI2), w(CO0, CO1, CO2))
    o = [clean(sdf(model(*parts), 600, .032, color=col, gloss=.55))]; n = 26; a = np.arange(n + 1) / n * 2 * pi; bd = np.stack([np.stack([sin(a) * (.83 + h) * 1, .80 + .05 * cos(a) + y, cos(a) * (.82 + h)], 1) for h, y in ((-.05, -.10), (.035, -.07), (.045, .05), (-.05, .09))]); o.append(clean(WP.WC.face(sheet(bd, GOLD, gloss=.95, sharp=60), (0, .7, 0))).paint(metal(GOLD, .72)))
    for d in (22, -22, 38, -38, 72, -72, 112, -112, 158, -158, 176 - 360 + 180): e = A([sin(np.radians(d)), .28, cos(np.radians(d))]); (o.append(pearl3(.088, ring(d, .035), e)) if abs(d) > 5 else None)
    st = starline(20, .47, .035, .66); s_ = clean(rings([(st, -.03), (inset(st, .045), .055)], [V(.90, .36, .12), V(1.0, .62, .22)], (.150, V(1.0, .80, .42)), sharp=80, gloss=.45)); D = [clean(dot(.026, V(1.0, .94, .80), (sin(b) * r, cos(b) * r, z), (0, 0, 1), 4, .3, .6)) for b in np.arange(5) / 5 * 2 * pi for r, z in ((.13, .115), (.225, .070))]; o.append(join(s_, *D).turn(-33, 0, 0).turn(0, 0, 8).move(0, .885, .885)); m = join(*o); m.glow += .07; return wear(m)
def pearls():
    o = []; ln_ = lambda f, y, g: WP.onneck(ON3, np.degrees(f), y, g); f = np.linspace(0, 2 * pi, 121); k = np.clip(1 - np.abs(np.angle(np.exp(1j * f))) / 1.45, 0, 1) ** 1.25
    for y, g, r0, r1, tn in ((.17 - .05 * k, .170, .128, .146, 1), (-.13 - .40 * k, .195, .126, .184, 0)):
        p = ln_(f, y, g); L = np.concatenate([[0], np.cumsum(np.linalg.norm(p[1:] - p[:-1], axis=1))]); R3 = lambda u: r0 + (r1 - r0) * np.clip(1 - np.minimum(u, L[-1] - u) / 1.9, 0, 1); us = [0.0]
        while us[-1] < L[-1]: us.append(us[-1] + R3(us[-1]) * 1.96)
        us = A(us[:-1]) * L[-1] / us[-1]; Q = np.stack([np.interp(us, L, p[:, i]) for i in range(3)], 1)
        for i, (u, c) in enumerate(zip(us, Q)):
            if tn == 0 and i == 0: continue
            o.append(pearl3(R3(u), c, A([c[0], .25, c[2]]), 7 if c[2] > .3 else 6, [(1, 1, 1), (1.0, .90, .92), (.90, .985, .98)][(i * (1 if i < len(us) / 2 else -1)) % 3], (-8, 46, 90)))
    cols = [V(1, 1, 1)] * 4; sh, P = fan3(.80, 7, 5, 62, .16, cols, (.80, 1.0, 1.0), .05, .07, gloss=1.0); sh.c = np.clip(sh.c * nacre(sh.v, 5.0, .4), 0, 1).astype(F); sh.glow += .16; pd = [sh.turn(0, 0, 180)]; mt = metal(GOLD, .74)
    for s_ in (-1, 1): pd.append(clean(sheet(A([[(s_ * .03, -.02, .05), (s_ * .20, .05, .02)], [(s_ * .06, -.16, .07), (s_ * .24, -.16, .02)]]), V(.97, .86, .90), gloss=1.0)))
    pd += [clean(pipe([(-.21, .02, .03), (0, -.02, .10), (.21, .02, .03)], [.045, .060, .045], 5, 4, GOLD, gloss=.95)).paint(mt), clean(tube([(cos(a) * .065, .10 + sin(a) * .065, .05) for a in np.arange(8) / 7 * 2 * pi], .022, GOLD, 4, caps=False, gloss=.95)).paint(mt), pearl3(.150, (0, -.36, .19), (0, .1, 1), 8, f=(-10, 24, 58, 90)), clean(lathe([(.175, -.03), (.175, .03), (.120, .05)], GOLD, 9, gloss=.95, sharp=60)).paint(mt).turn(90, 0, 0).move(0, -.36, .155)]
    q = ON3.out(ln_(A([0.]), A([-.52]), .235)[0]); o.append(WP.WC.hang(join(*pd), ON3, q[1] - .002, q[2] + .004)); m = join(*o); m.glow += .05; return wear(m)
def scallopfan():
    R_ = 2.30; cols = [V(.90, .30, .25), V(1.0, .47, .37), V(1.0, .66, .52), V(1.0, .53, .45), V(1.0, .77, .63), V(1.0, .91, .82), V(1.0, .985, .95)]; sh, P = fan3(R_, 9, 8, 64, .15, cols, (.74, 1.03, 1.0), .040, .060, gloss=.70); sh.leaf += .15; I = P[[0, 3, 6, 7]] - A([0, 0, .11 * R_ * .5]); inn = clean(WP.WC.face(sheet(I, np.repeat((np.zeros((4, 28)) + np.where(np.arange(28) % 3 == 0, 1.0, .90) * A([.80, .97, 1.0, 1.0])[:, None])[..., None], 3, 2), sharp=85, gloss=1.0), (0, R_ * .5, 9))); inn.c = np.clip(inn.c * nacre(inn.v, 2.6, 1.0) * V(1.0, .94, .93), 0, 1).astype(F); g = [sh, inn]                         # inside it is mother of pearl
    for s_ in (-1, 1): ea = A([[(.10, .06, .10), (.30, .03, .08), (.52, .02, .04), (.76, .05, .0)], [(.22, .30, .16), (.42, .36, .12), (.62, .38, .06), (.84, .36, .0)]]) * A([s_, 1, 1]); g.append(clean(WP.cells(ea, A([V(1.0, .60, .48), V(1.0, .80, .68), V(1.0, .62, .50)])[None], None, s_ > 0, mat='plain', gloss=.7)))
    g = join(*g); g.glow += .05; g.swayby(lambda v: .03 * np.clip(v[:, 1] / R_, 0, 1) ** 2); mt = metal(GOLD, .72); g = [g, clean(pipe([(-.80, .10, .02), (-.36, .02, .17), (0, -.02, .24), (.36, .02, .17), (.80, .10, .02)], [.075, .095, .105, .095, .075], 6, 7, GOLD, gloss=.95)).paint(mt)]
    g += [pearl3(r, (x, y, z), (x * .5, .35, 1), k3, f=f3) for x, y, z, r, k3, f3 in ((0, .16, .40, .27, 10, (-20, 14, 50, 90)), (.40, .12, .30, .17, 7, (-14, 44, 90)), (-.40, .12, .30, .17, 7, (-14, 44, 90)), (.70, .17, .17, .125, 6, (-14, 44, 90)), (-.70, .17, .17, .125, 6, (-14, 44, 90)))]
    o = [join(*g).turn(0, 180, 0).turn(-13, 0, 0).move(0, .10, -.30)]; W0, W1 = V(.03, .30, .20), V(.38, .76, .34)
    for i, (sx, an, L_, w) in enumerate(((1, 40, 1.45, .125), (1, 14, 1.30, .115), (-1, 47, 1.60, .125), (-1, 10, 1.35, .115))):
        u = np.linspace(0, 1, 8); e = A([sx * cos(np.radians(an)), sin(np.radians(an)), 0]); p = A([sx * .36, .05, -.46]) + e * (u * L_)[:, None] + A([-sx * sin(np.radians(an)), cos(np.radians(an)), 0]) * (.13 * sin(u * 8.2 + i) * np.minimum(1, u * 3))[:, None] - A([0, 0, .34]) * u[:, None]; T = unit(np.gradient(p, axis=0)); X = unit(np.cross(T, A([0, .2, -1.]))); N = np.cross(X, T); t = np.linspace(0, 1, 8); ww = (w * np.clip(np.sin(pi * (t * .90 + .08) ** .55), 0, 1) ** .55)[:, None]; wv = .45 * w * cos(t * 8.2 + i)[:, None]; b = clean(sheet(np.stack([p - X * ww + N * wv, p, p + X * ww - N * wv], 1), np.stack([mix(np.zeros((8, 3)) + W0, W1, t * .9 + .1) * q for q in (.92, 1.20, 1.0)], 1).clip(0, 1), flip=True, gloss=.45, leaf=.7, sharp=80)); o.append(b.swayby(lambda v: .20 * np.clip((np.abs(v[:, 0]) - .5) / 1.2, 0, 1) ** 1.3))
    o.append(clean(rcube(1.16, .32, .86, .12, 1, AQ1, 1, gloss=.4)).move(0, -.17, -.34)); o += [WP.overback(OB3, .315, z_, .0150, AQ0, AQ1, .0165, gloss=.5) for z_ in (.030, -.105)]; m = join(*o); m.glow += .06; return wear(m)
PROPS.update(otter_coral=coral, otter_pearls=pearls, otter_scallop=scallopfan)
