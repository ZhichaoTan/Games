"""Clothes that only the lamb has: the pyjama party (nightcap, sleep mask, pillow with a rolled blanket) and the candy house (cupcake hat, candy necklace, lollipops). Spaces: see common.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from wear_bunny import flat, straps, loopy, MG
BL, BL1, CR, YE, PK = V(.33, .42, .86), V(.52, .62, .98), V(.985, .96, .90), V(1.0, .80, .30), V(.97, .52, .64)
def glow(m, k): m.glow = m.glow + F(k); return m
# ---------- the pyjama party
def nightcap():
    n = 30; a = np.arange(n + 1) / n * 2 * pi; g = np.arange(n + 1) % 2; Y0, Y1 = V(.90, .64, .20), V(1.0, .85, .42)                                       # ribbed knitted cuff, soft striped cap with a long tip, a pompom at its end
    pr = [(.60, .74), (.70, .70), (.79, .76), (.815, .87), (.78, .98), (.69, 1.03), (.60, 1.0)]; P = [np.stack([cos(a) * r * (1 + .045 * g * (0 < i < 6)), y + .015 * sin(3 * a), sin(a) * r * (1 + .045 * g * (0 < i < 6))], 1) for i, (r, y) in enumerate(pr)]; C = [(Y0 + (Y1 - Y0) * g[:, None]) * (.86 if i in (0, 6) else 1) for i in range(7)]; cuff = sheet(np.stack(P), np.stack(C), 'cloth', 2.0, True, sharp=60)
    pth = [(0, .90, 0), (0, 1.16, -.02), (.05, 1.44, -.10), (.24, 1.66, -.26), (.58, 1.68, -.44), (.92, 1.42, -.60), (1.10, 1.02, -.72), (1.14, .60, -.80)]; k = 23; fold = lambda x, t: 1 + .055 * sin(t * 24 + .8 * sin(x)) * smooth(.25, .5, t) + .05 * cos(2 * x + 5 * t) * smooth(.1, .4, t)
    b = pipe(pth, [.640, .600, .500, .375, .270, .185, .125, .080], 14, k, (1, 1, 1), cap=False, lobes=fold, mat='cloth', uvk=2.6, sharp=85); b = panel(b, lambda f, m: np.where(((((f % (14 * (k - 1))) // 14) // 2) % 2)[:, None] == 1, BL, CR)); b.vary(.07, 3, 5); b.leaf += .2; pb, pf = pompom((1.15, .44, -.83), .225, V(.94, .70, .26), V(1.0, .90, .55), 120, 1, .46, .34, .8)
    m = bake_ao(join(b, cuff, pb), 40, .6, False); m = join(m, pf); m.swayby(lambda v: .10 * np.clip((v[:, 0] - .7) / .5, 0, 1) ** 1.5); glow(m, .10); return wear(m, noao=True)
def sleepmask():
    """pushed up on the forehead: eyes at y = 0, the skull is a ball of radius 1.6 round (0, -.08, -1.34)"""
    R0 = 1.72; e0 = 36
    def on(q, h): x, y = q[..., 0], q[..., 1]; el = np.radians(e0) + y / R0; az = x / (R0 * .86); r = R0 + h; return np.stack([sin(az) * cos(el) * r, -.10 + sin(el) * r, -1.36 + cos(az) * cos(el) * r], -1)
    S0, S1, E = V(.86, .36, .58), V(1.0, .60, .76), V(.99, .93, .86); half = [(0, .40), (.40, .50), (.86, .48), (1.22, .30), (1.34, 0), (1.20, -.34), (.84, -.52), (.48, -.46), (.24, -.22)]; o = loopy(half + [(-x, y) for x, y in half[:0:-1]] + [(0, -.12)], 34); mid = A([0, .06]); L = []
    for s_, h, c in ((1.0, -.02, S0), (1.0, .07, S0), (.90, .115, S1), (.55, .15, S1 * V(1, 1.04, 1.03))): L.append((mid + (o - mid) * s_, h, c))
    P = [on(np.concatenate([q, q[:1]]), h) for q, h, c in L] + [on(np.zeros((35, 2)) + mid, .155)]; C = [np.zeros((35, 3)) + np.minimum(c, 1) for _, _, c in L] + [np.zeros((35, 3)) + np.minimum(S1 * 1.04, 1)]; m = clean(sheet(np.stack(P), np.stack(C), flip=True, gloss=.40, sharp=80)); a = [m]
    q = np.concatenate([o, o[:1]]); a.append(clean(tube(on(q, .065), .042, E, 4, caps=False, sharp=89)))                                                      # piping, sleeping eyes in thread
    for s_ in (-1, 1):
        g = np.radians(np.linspace(200, 340, 7)); arc = np.stack([s_ * .70 + cos(g) * .34, .14 + sin(g) * .30], 1); a.append(clean(tube(on(arc, .165), .038, (.27, .12, .30), 4, sharp=89)))
        for f in (215, 252, 288, 325): f = np.radians(f); d = A([cos(f), sin(f) * .9]); c = A([s_ * .70, .14]); a.append(clean(tube(on(np.stack([c + d * .32, c + d * .50]), .160), [.034, .018], (.27, .12, .30), 3, sharp=89)))
    f = np.radians(np.linspace(58, 302, 15)); el = np.radians(38 - 10 * (1 - cos(f)) / 2 * 0); st = np.stack([sin(f) * cos(el) * 1.70, -.10 + sin(el) * 1.74 + f * 0, -1.36 + cos(f) * cos(el) * 1.70], 1); a.append(clean(band(st, (0, 1, 0), .085, S0 * .8, S0 * 1.02, .015, n=3, gloss=.3)))
    return wear(glow(join(*a), .10))
def star(r, c, inner=.5, n=20): return clean(rings([(starline(n, inner, .02, r * 2), 0), (starline(n, inner, .02, r * 1.7), .030)], [V(*c) * .82, V(*c)], (.05, np.minimum(V(*c) * 1.06, 1)), gloss=.35, sharp=80))
def moonshape(r):
    a = np.radians(np.linspace(48, 312, 13)); p = np.stack([cos(a), sin(a)], 1) * r; b = np.radians(np.linspace(-76, 76, 13)) + pi; q = np.stack([cos(b) * r * .95 + r * .50, sin(b) * r * .908], 1); q[0], q[-1] = p[0], p[-1]; md = (p + q) / 2; z = lambda k, h: np.stack([k[:, 0], k[:, 1], np.zeros(13) + h], 1); return clean(sheet(np.stack([z(p, 0), z(p * .75 + md * .25, .045), z(md, .065), z(q * .75 + md * .25, .045), z(q, 0)]), YE, gloss=.35, sharp=80))
def cushion(w, h, t, c0, c1, k=9):
    """a stuffed pillow with pulled-out corners in the XY plane"""
    u = sin(np.linspace(-pi / 2, pi / 2, k)); U, W = np.meshgrid(u, u); x = w * U * (1 - .13 * (1 - W ** 2)); y = h * W * (1 - .13 * (1 - U ** 2)); z = t * np.sqrt(np.clip((1 - U ** 2) * (1 - W ** 2), 0, 1)) ** .75; z = z + .02 * sin(U * 7 + W * 3) * (z > .02); e = np.maximum(abs(U), abs(W)); c = mix(np.broadcast_to(V(*c1), (k, k, 3)), V(*c0), smooth(.55, 1, e)); return join(*[sheet(np.stack([x, y, z * s_], -1), c, 'cloth', 1.5, flip=s_ > 0, sharp=85) for s_ in (-1, 1)])
def pillow():
    VI0, VI1 = V(.38, .32, .80), V(.56, .52, .96); p = cushion(.96, .70, .40, VI0, VI1); n = 56; a = np.arange(n + 1) / n * 2 * pi; sq = lambda q: np.sign(q) * np.abs(q) ** .55; X, Y = sq(cos(a)), sq(sin(a)); X, Y = X / np.maximum(1, np.maximum(abs(X), abs(Y))), Y; ex = lambda k: np.stack([.96 * k * X * (1 - .10 * (1 - Y ** 2)), .70 * (k * 1.03) * Y * (1 - .10 * (1 - X ** 2))], 1); wv = .045 * cos(np.arange(n + 1) * pi)      # a frill all round
    fr = clean(sheet(np.stack([np.concatenate([ex(.93), wv[:, None] * 0], 1), np.concatenate([ex(1.16), wv[:, None]], 1)]), [np.zeros((n + 1, 3)) + CR * .86, np.zeros((n + 1, 3)) + CR], sharp=50)); fr.leaf += .3; o = [p, fr]; mo = moonshape(.42).turn(0, 0, 18).move(-.12, .06, .395); de = [mo, star(.13, CR).move(.34, .26, .335), star(.10, CR).move(.52, -.10, .30)]
    d = glow(join(*de), .22).turn(0, 180, 0); pl = join(*o, d).turn(0, 0, 7).turn(14, 0, 0).move(0, .92, .10)
    r = .30; ys = [-.92, -.93, -.92, -.88, -.60, -.30, 0, .30, .60, .88, .92, .93, .92]; rs = [0, .13, .24, r, r, r, r, r, r, r, .24, .13, 0]; roll = lathe(list(zip(rs, ys)), (1, 1, 1), 12, 'cloth', sharp=62); roll.uv *= 1.8; roll = panel(roll, lambda f, m: np.where(((np.abs(np.abs(m[:, 1]) - .45) < .16) | ((np.hypot(m[:, 0], m[:, 2]) > .10) & (np.hypot(m[:, 0], m[:, 2]) < .20) & (abs(m[:, 1]) > .9)))[:, None], CR, PK)); roll.turn(0, 0, 90).move(0, .24, -.32); o = [pl, roll]           # the blanket below it
    for x in (-.30, .30):
        f = np.radians(np.linspace(-60, 210, 9)); o.append(clean(band(np.stack([f * 0 + x, .24 + cos(f) * .325, -.32 - sin(f) * .325], 1), (1, 0, 0), .055, YE * .8, YE, .012, n=3, gloss=.4)))
    b = glow(bow_(.34, .26, .15, 8, YE * V(.86, .72, .6), V(1.0, .86, .42), small=0, kn=.07), .10).move(0, .30, -.70); o += [b, *straps((0,), (.10,), YE, .075, 24)]; m = join(*o); return wear(glow(m, .08))
# ---------- the candy house
SPR = [(.98, .28, .34), (1.0, .82, .26), (.28, .70, .95), (.99, .97, .92), (.42, .80, .42), (.62, .42, .92)]
def cupcake():
    TL, WH = V(.16, .66, .70), V(.97, .98, .95); n = 40; a = np.arange(n + 1) / n * 2 * pi; g = np.arange(n + 1) % 2; P = [np.stack([cos(a) * r * (1 + .06 * g), y + .035 * g * (i == 2), sin(a) * r * (1 + .06 * g)], 1) for i, (r, y) in enumerate(((.56, .74), (.69, 1.02), (.83, 1.32)))]; cup = panel(clean(sheet(np.stack(P), np.ones((3, n + 1, 3)), flip=True, sharp=30, gloss=.15)), lambda f, m: np.where((((f % n) // 2) % 2 == 0)[:, None], TL, WH)); cup.leaf += .2
    F0, F1 = V(.93, .42, .58), V(1.0, .72, .80); T = np.linspace(0, 1, 40); an = -T * 2 * pi * 2.9; R_ = .60 * (1 - T) ** .85 * (.80 + .20 * smooth(0, .12, T)); hx = np.stack([cos(an) * R_, 1.36 + .74 * T ** .92, sin(an) * R_], 1); fr = clean(pipe(hx, (.30 - .19 * T ** 1.2) * smooth(-.10, .10, T), 8, 40, F0, F1, side=(0, 1, 0), gloss=.42, sharp=89)).solid(); fr.c = np.clip(fr.c * (.93 + .12 * smooth(-.6, .8, fr.solid().nn[:, 1]))[:, None], 0, 1).astype(F); fr.glow += .06
    core = clean(lathe([(.80, 1.24), (.60, 1.52), (.30, 1.90), (0, 2.05)], F0 * .9, 12, sharp=89)); ch = clean(blob(.215, (.90, .07, .13), (.01, 2.27, 0), 2, sharp=89, gloss=1.0)); ch.v[:, 1] -= (.05 * np.exp(-(np.hypot(ch.v[:, 0], ch.v[:, 2]) / .06) ** 2) * (ch.v[:, 1] > 2.3)).astype(F); ch.glow += .14; st = clean(pipe([(0, 2.42, 0), (.03, 2.58, -.02), (.12, 2.72, -.06)], [.022, .020, .030], 5, 5, (.36, .50, .16), (.50, .34, .16))); o = [cup, core, fr, ch, st]
    pt, nn, _ = spread(fr, 30, 5, lambda p, n: (n[:, 1] > .1) & (p[:, 1] > 1.45) & (np.hypot(p[:, 0], p[:, 2]) > .22)); q = R(6)
    for i, (c, d) in enumerate(zip(pt, nn)): t = np.cross(d, q.normal(size=3)); t /= np.linalg.norm(t); s_ = clean(tube([c - t * .075 + d * .018, c + t * .075 + d * .018],   .034, SPR[i % 6], 4, sharp=89, gloss=.5)); s_.glow += .12; o.append(s_)
    m = join(*o); return wear(glow(m, .07).turn(0, 0, -5))
def sweet(r, c, c1, seed=0):
    """a wrapped candy that lies along X"""
    n = 8; b = clean(lathe([(r * .18, -r * .98), (r * .62, -r * .80), (r * .97, -r * .30), (r * .97, r * .30), (r * .62, r * .80), (r * .18, r * .98)], (1, 1, 1), n, sharp=89, gloss=.9)); b.v = b.v @ np.eye(3, dtype=F); b = panel(b, lambda f, m: np.where((((np.arctan2(m[:, 2], m[:, 0]) + m[:, 1] / r * .30) / (2 * pi) * 4 + 20) % 1 < .5)[:, None], V(*c), V(*c1))); o = [b]; k = 8; a = np.arange(k + 1) / k * 2 * pi; g = np.arange(k + 1) % 2
    for s_ in (-1, 1): o.append(clean(sheet(np.stack([np.stack([cos(a) * q * (1 + .22 * g), a * 0 + y * s_, sin(a) * q * (1 + .22 * g)], 1) for q, y in ((r * .20, r * .90), (r * .24, r * 1.10), (r * .74, r * 1.72))]), [np.zeros((k + 1, 3)) + V(*c) * .8, np.zeros((k + 1, 3)) + V(*c), mix(np.zeros((k + 1, 3)) + V(*c), V(*c1), .75)], flip=s_ > 0, gloss=.6, sharp=40)))
    m = join(*o).turn(0, 0, 90); m.glow += .16; return m
def candies():
    K = [((.93, .20, .26), CR), ((.16, .66, .72), CR), ((1.0, .72, .18), (1.0, .95, .74)), ((.60, .38, .90), CR)]; o = []; g = np.linspace(0, 2 * pi, 23); o.append(clean(tube(np.stack([sin(g) * 1.09, -.02 - .05 * cos(g), cos(g) * 1.09], 1), .045, PK * .92, 4, caps=False, sharp=89, gloss=.4)))
    for i, a in enumerate((0, 44, -44, 88, -88, 134, -134, 180)): r = .235 if i == 0 else .205 if i < 3 else .185; f = np.radians(a); o.append(sweet(r, *K[(0, 1, 2, 3, 0, 2, 1, 3)[i]]).turn(0, 0, (0, 12, -12, 8, -8, 5, -5, 0)[i]).turn(14, 0, 0).move(0, -.10 - .07 * cos(f), 1.20 + .04 * (i < 3)).turn(0, a, 0))
    for i, a in enumerate((22, -22, 66, -66, 111, -111, 157, -157)): f = np.radians(a); b = clean(blob(.105, SPR[(1, 2, 4, 0, 3, 1, 0, 4)[i]], (sin(f) * 1.15, -.04 - .05 * cos(f), cos(f) * 1.15), 0, sharp=89, gloss=.9)); b.glow += .14; o.append(b)
    return wear(glow(join(*o), .05))
def lolly(r, t, c, c1, k=16, tw=1.35, rows=4):
    """a round lollipop with a swirl, in the XY plane"""
    o = []; T = np.linspace(1, 0, rows + 1); pr = [(1.0, 0), (.93, .72)] + [(x * .80, 1.0) for x in T]
    for s_ in (-1, 1):
        P = []
        for q, z in pr: a = np.arange(k + 1) / k * 2 * pi + tw * (1 - q) * 1.7; P.append(np.stack([cos(a) * r * q, sin(a) * r * q, np.zeros(k + 1) + s_ * t * z], 1))
        m = clean(sheet(np.stack(P), (1, 1, 1), flip=s_ > 0, gloss=.95, sharp=60)); j = np.arange(len(m.f)); vi = m.f[:, :].min(1) % (k + 1); o.append(panel(m, lambda f, q, vi=vi: np.where(((vi // 2) % 2 == 0)[:, None], V(*c), V(*c1))))
    m = join(*o); m.glow += .30; return m
def lollies():
    RD, WH = (.95, .22, .36), (1.0, .97, .93); o = []
    for x, y, z, r, t, tl, c, c1, k in ((0, 1.66, -.06, .60, .10, 3, RD, WH, 16), (-.86, 1.10, .08, .42, .085, 32, (.14, .68, .76), (.98, .98, .90), 12), (.84, 1.14, .04, .42, .085, -31, (1.0, .70, .14), (1.0, .96, .72), 12)):
        L = lolly(r, t, c, c1, k, rows=3 if k > 12 else 2).turn(0, 0, 10).move(x, y, z); b = A([x * .28, .16, 0]); d = A([x, y, z]) - b; e = b + d * (1 - r * .9 / np.linalg.norm(d)); o += [L, clean(tube([b, e], .050, (.98, .96, .92), 6, sharp=89, gloss=.3))]; bw = bow_(.24 if k > 12 else .19, .19, .10, 7, small=0, kn=.045, c0=V(*c) * .8, c1=np.minimum(V(*c) * 1.12 + .06, 1)).turn(0, 0, tl * .8).move(*(e - unit(d) * .05 + A([0, 0, -.07]))); bw.glow += .12; o += [bw] if k > 12 else []
    n = 20; J = panel(clean(lathe([(0, -.06), (.44, -.06), (.50, .0), (.56, .42)], (1, 1, 1), n, sharp=60, gloss=.35)), lambda f, m: np.where((np.floor((np.arctan2(m[:, 2], m[:, 0]) / (2 * pi) + 1) * 10) % 2 == 0)[:, None], PK, V(*WH))); rim = clean(lathe([(.55, .36), (.64, .40), (.61, .50), (.52, .47)], V(1.0, .82, .40), n, sharp=80, gloss=.7)); rim.glow += .10; o += [J, rim, *[glow(clean(blob(.20, SPR[c], (x, .42, z), 1, sharp=89, gloss=.8)), .15) for x, z, c in ((.30, -.20, 1), (-.02, -.34, 4), (-.32, -.16, 5), (.05, .28, 2))]]
    m = join(*o, *straps((0,), (0,), (.16, .66, .70), .10, 22)); return wear(glow(m, .06))
PROPS = dict(lamb_nightcap=nightcap, lamb_sleepmask=sleepmask, lamb_pillow=pillow, lamb_cupcake=cupcake, lamb_candies=candies, lamb_lollies=lollies)
# ---------- the little angel: a halo on a golden wire, a string of enamel stars, wings of white feathers
import wear_kangaroo as _K
from wear_calf import star5 as _star5
_on = _K.body([[.77, .78, .78, .78, .84, .87, .92, 1.02, 1.13], [.90, .91, .91, .92, .96, .99, 1.04, 1.11, 1.21], [.95, .96, .96, .98, 1.01, 1.04, 1.08, 1.14, 1.26], [.96, .97, .97, .97, 1.00, 1.03, 1.07, 1.12, 1.24], [.94, .94, .95, .96, .98, 1.01, 1.04, 1.07, 1.13], [.90, .91, .91, .93, .95, .98, 1.00, 1.03, 1.05], [.97, .97, .98, .97, .97, .99, 1.00, 1.04, 1.06], [1.12, 1.13, 1.08, 1.05, 1.02, 1.01, 1.03, 1.06, 1.13], [1.38, 1.33, 1.21, 1.11, 1.06, 1.03, 1.04, 1.09, 1.19]], .03)
_SAT, _SKY = V(.985, .985, 1.0), V(.60, .78, .98)
def _gold(m, k=.12): return glow(clean(m).paint(metal(GOLD, .78)), k)
def halo():
    t = np.radians(np.linspace(-77, 77, 15)); e = np.stack([sin(t), cos(t), t * 0], 1); p = e * 1.03 + A([0, .06, -.06]); w = .17 * (1 - .42 * smooth(.5, 1, np.abs(t) / t[-1]))[:, None]; Z = A([0, 0, 1.0])                                  # a padded satin band with golden borders
    P = np.stack([p + e * h + Z * w * x for x, h in ((-1, -.03), (-.70, .058), (0, .088), (.70, .058), (1, -.03))], 1); hb = clean(_K.cells(P, A([list(GOLD), list(_SAT), list(_SAT), list(GOLD)])[None], None, True, mat='plain', gloss=.55, sharp=80)); hb.glow += .05
    n = 30; a = np.arange(n + 1) / n * 2 * pi; g = clean(tube(np.stack([cos(a) * .66, a * 0, sin(a) * .66], 1), .092, n=7, caps=False, gloss=.5, sharp=89)).paint(lambda v, nn: mix(np.zeros_like(v) + V(1.0, .72, .24), V(1.0, .97, .74), smooth(-.8, .5, nn[:, 1]))); g.glow += .74; g.turn(-15, 0, 0).turn(0, 0, 5).move(0, 1.86, -.12)
    s_ = np.linspace(0, 1, 19); sp = np.stack([cos(s_ * 5 * pi) * .070, 1.13 + s_ * .24, -.10 + sin(s_ * 5 * pi) * .070], 1); wr = np.concatenate([sp, line([sp[-1], (0, 1.42, -.42), (0, 1.55, -.68), (0, 1.70, -.76)], 7)[1:]]); o = [hb, g, _gold(tube(wr, .030, n=4, caps=False, gloss=.95, sharp=89))]
    for q in (-1, 1):                                                                     # two little stars on wires
        f = np.radians(37 * q); d = A([sin(f), cos(f), 0]); b = d * 1.10 + A([0, .06, -.06]); o += [_gold(tube(line([b, b + d * .13 + A([0, 0, .03]), b + d * .20 + A([.03 * q, .10, 0])], 4), .024, n=3, caps=False, gloss=.95)), glow(_star5(.19, .062, V(1.0, .80, .34)), .30).turn(0, 0, -22 * q).move(*(b + d * .30 + A([.05 * q, .16, 0])))]
    return wear(glow(join(*o).swayby(lambda v: .06 * smooth(1.2, 1.9, v[:, 1]) + .02 * smooth(1.15, 1.3, v[:, 1])), .05))
_UP = A([0, .858, -.514])                                                                  # up in the world, seen from the lamb's leaning neck
def _dangle(m, p, a, out=0.0, up=_UP):
    """hangs a thing that looks to +Z (its Y = up) at p of a necklace, straight down whatever the neck does; a = where round the neck, up = up in the world (wear_redpanda.py, wear_capybara.py and wear_tiger.py use it too)"""
    e = A([sin(a), 0, cos(a)]); N = unit(e - up * (e @ up)); X = np.cross(up, N); T = np.stack([X, up, N], 1); m.solid(); m.v = (m.v @ T.T + A(p) + N * out).astype(F); m.nn = (m.nn @ T.T).astype(F); return m
def _enamel(r, c):
    """a star of enamel in a golden frame"""
    q = lambda k: starline(10, .60, .012, 2 * r * k); c = V(*c); return clean(rings([(q(1), -.10 * r), (q(1), .16 * r), (q(.80), .24 * r), (q(.74), .14 * r)], [GOLD * .72, GOLD1, GOLD, c * .94], (.26 * r, np.minimum(c * 1.06 + .03, 1)), gloss=.95, sharp=50))
def starstring():
    PA = [(1.0, .58, .72), (.52, .80, 1.0), (1.0, .84, .42), (.56, .88, .66), (.76, .64, 1.0), (1.0, .68, .48)]; n = 32; a = np.linspace(-pi, pi, n + 1); k = lambda a: np.clip(1 - np.abs(a) / 1.5, 0, 1) ** 1.2; at = lambda a: np.stack([sin(a) * (1.0 + .015 * (1 - cos(a)) + .07 * k(a)), -.02 - .22 * k(a), cos(a) * (1.0 + .015 * (1 - cos(a)) + .07 * k(a))], -1); o = [clean(tube(at(a), .042, V(.99, .90, .72), 3, caps=False, sharp=89, gloss=.3))]
    for i, d in enumerate((33, -33, 65, -65, 98, -98, 137, -137)): f = np.radians(d); r = .255 if i < 2 else .230 if i < 6 else .200; m = glow(_enamel(r, PA[(0, 1, 2, 3, 4, 5, 1, 0)[i]]), .16).turn(0, 0, (8, -8, -6, 6, 5, -5, 0, 0)[i]).move(0, -r - .035, .02); o += [_dangle(m, at(f), f), _gold(lathe([(0, -.062), (.062, 0), (0, .062)], GOLD, 5, sharp=180, gloss=.95)).move(*at(f))]
    mo = glow(moonshape(.37).turn(0, 0, -30).scale(1, 1, 1.7).paint(lambda v, nn: mix(np.zeros_like(v) + V(1.0, .70, .24), V(1.0, .93, .62), smooth(.35, .95, nn[:, 2]))), .30); mo.gloss += .5; o += [_dangle(mo.move(-.06, -.38, .02), at(0.0), 0.0), _gold(lathe([(0, -.07), (.07, 0), (0, .07)], GOLD, 5, sharp=180, gloss=.95)).move(*at(0.0))]
    for d in (16.5, -16.5, 49, -49, 82, -82, 117, -117, 159, -159): f = np.radians(d); o.append(glow(clean(lathe([(0, -.074), (.074, 0), (0, .074)], (1.0, .98, .97), 5, sharp=180, gloss=.9)).move(*at(f)), .10))
    return wear(glow(join(*o), .06))
def _plumes(B, D, U, L, W, c0, c1, curve=.10, bend=.12, fold=.22, seed=0, fine=True):
    """feathers with a round end: B = where they start, D = which way they grow, U = the side they show; curve = how far the end turns aside"""
    q = R(seed); B, D = A(B, float), unit(A(D, float)); n = len(B); X = unit(np.cross(D, np.zeros((n, 3)) + A(U, float))); N = np.cross(X, D); L, W = ((np.zeros(n) + x)[:, None] for x in (L, W)); L = L * q.uniform(.96, 1.04, (n, 1)); pt = lambda t, x: B + D * L * t + X * (W * x + L * curve * t * t) + N * (L * bend * t * t - W * fold * abs(x)); rows = ((.30, .78), (.70, 1.0), (.94, .70)) if fine else ((.40, .92), (.88, .80))
    v = np.stack([pt(0, 0)] + [pt(t - .05 * abs(j), w * j) for t, w in rows for j in (1, 0, -1)] + [pt(1, 0)], 1).reshape(-1, 3); m = 3 * len(rows) + 2; f = [(0, 1, 2), (0, 2, 3)]
    for r in range(len(rows) - 1): b = 1 + 3 * r; f += [(b, b + 3, b + 4), (b, b + 4, b + 1), (b + 1, b + 4, b + 5), (b + 1, b + 5, b + 2)]
    b = 3 * len(rows) - 2; f += [(b, m - 1, b + 1), (b + 1, m - 1, b + 2)]; i = np.arange(n)[:, None] * m; f = np.concatenate([i + A(x) for x in f]); g = lambda t, k: mix(np.zeros((n, 3)) + V(*c0), V(*c1), np.array(smooth(-.05, .62, t))) * k; t_ = q.uniform(.97, 1.02, (n, 1)); c = np.stack([g(0, .95)] + [g(t, (.99, .92, .96)[j]) for t, w in rows for j in range(3)] + [g(1, 1.0)], 1) * t_[:, None]; return clean(Mesh(v, f, np.clip(c, 0, 1).reshape(-1, 3), leaf=.55, sharp=70))
def featherwings():
    B0, B1, W0, W1 = V(.42, .63, .96), V(.62, .79, 1.0), V(.92, .96, 1.0), V(1.0, .998, .99); arm = line([(.10, -.02), (.26, .56), (.70, 1.12), (1.36, 1.34)], 41); fi, le = np.radians(26), np.radians(-8); wings = []
    def sp(u, v, z): return np.stack([u * cos(fi), v, -u * sin(fi) + z], -1) @ rot(-8, 0, 0).T.astype(float) + A([0, .0, -.02])
    X, Y, Z = sp(1, 0, 0) - sp(0, 0, 0), sp(0, 1, 0) - sp(0, 0, 0), None; Z = np.cross(Y, X)                                             # X out, Y up, Z = to the one who looks from behind
    for k, (n, t0, t1, a0, a1, L0, L1, w0, w1, h, c0, c1, cu, fine) in enumerate(((10, .10, 1.0, -84, 34, .74, 1.22, .180, .215, .0, B0, W1, -.10, True), (8, .08, .94, -76, 34, .52, .86, .185, .205, .070, B1, W1, -.08, True), (7, .06, .90, -64, 36, .34, .50, .175, .185, .135, W0 * V(.86, .92, 1), W1, -.06, False), (7, .14, .96, -78, 30, .50, .74, .185, .205, -.060, B1, W1, -.08, False))):
        t = np.linspace(0, 1, n); q = arm[np.round((t0 + (t1 - t0) * t) * 40).astype(int)]; an = np.radians(a0 + (a1 - a0) * t ** .92); L = L0 + (L1 - L0) * sin(t * 1.9) / sin(1.9 * .83); B = sp(q[:, 0], q[:, 1], 0) + Z * h; D = X * cos(an)[:, None] + Y * sin(an)[:, None]; m = _plumes(B, D, -Z if k == 3 else Z, np.clip(L, .2, 9), w0 + (w1 - w0) * t, c0, c1, -cu if k == 3 else cu, -.05 if k == 3 else .05, seed=k, fine=fine); wings.append(m)
    q = arm[::6]; wings.append(clean(pipe(np.concatenate([sp(q[:, 0], q[:, 1], 0) + Z * .03, [sp(1.46, 1.37, 0) + Z * .03]]), [.10, .125, .13, .13, .125, .115, .10, .055], 6, 8, W0, W1, lobes=lambda f, t: 1 + .10 * cos(t * 34), sharp=89))); wings[-1].leaf += .3
    L = join(*wings).scale(1.10).swayby(lambda v: .16 * np.clip((np.abs(v[:, 0]) - .3) / 1.8, 0, 1) ** 1.6); o = [L, mirror(L)]; L.glow += .15; o[1].glow += .15
    for s_ in (-1, 1): o += [_K.strap(_on, [(s_ * x, z) for x, z in q], .082, _SKY * .82, _SKY * 1.05, 8, .035, gloss=.6) for q in (((-6, -.06), (30, .28), (64, .52), (104, .50)), ((-6, .10), (34, -.22), (70, -.42), (108, -.40)))]
    o.append(glow(_star5(.27, .10, V(1.0, .78, .30)), .22).turn(62, 0, 0).move(0, .02, -.02)); return wear(glow(join(*o), .07))
PROPS.update(lamb_halo=halo, lamb_starstring=starstring, lamb_featherwings=featherwings)
