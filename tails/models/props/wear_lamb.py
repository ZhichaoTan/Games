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
