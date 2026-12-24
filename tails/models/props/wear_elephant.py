"""Clothes that only the elephant has: the circus star, the flower parade and the bubble bath. (wear_koala.py takes the helpers at the top from here.)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wear_fox import *
from wear_hedgehog import bead
# ---------- helpers: cloth lies on the real shape of the animal (tables measured from its model, in the units of its places in FIT)
def glow(m, k): m.glow = m.glow + F(k); return m
def gold(m, k=.72, g=.12, c=GOLD): return glow(clean(m).paint(metal(c, k)), g)
def tab(T, x0, dx, y0, dy):
    """a table of measured sizes as a function of two numbers"""
    T = A(T, float)
    def f(x, y): x, y = np.broadcast_arrays(A(x, float), A(y, float)); a = np.clip((x - x0) / dx, 0, T.shape[0] - 1.0001); b = np.clip((y - y0) / dy, 0, T.shape[1] - 1.0001); i, j = a.astype(int), b.astype(int); a, b = a - i, b - j; return (T[i, j] * (1 - b) + T[i, j + 1] * b) * (1 - a) + (T[i + 1, j] * (1 - b) + T[i + 1, j + 1] * b) * a
    return f
def places(head, neck, back, wide=1.5):
    """hd(azimuth, height in degrees, h) = h above the head; nk(azimuth, y, h) = round the neck; bk(s, z, h) = over the back, s = way from the spine down the side: on the body as far as `wide`, then straight down"""
    H, N, B = tab(head, 0, 30, -20, 10), tab(neck, 0, 22.5, -.9, .15), tab(back, -1.8, .2, 0, 15); wrap = lambda a: np.abs((A(a, float) + 180) % 360 - 180)
    def hd(az, el, h=0.0): az, el, h = np.broadcast_arrays(A(az, float), A(el, float), A(h, float)); return ball_(az, el, H(wrap(az), el) + h)
    def nk(az, y, h=0.0): az, y, h = np.broadcast_arrays(A(az, float), A(y, float), A(h, float)); r = N(wrap(az), y) + h; return np.stack([sin(rad(az)) * r, y, cos(rad(az)) * r], -1)
    def bk(s, z, h=0.0): s, z, h = np.broadcast_arrays(A(s, float), A(z, float), A(h, float)); q = np.abs(s); f = np.minimum(q, wide); r = B(z, np.degrees(f)) + h; d = q - f; return np.stack([np.sign(s) * (sin(f) * r + .08 * d), -1 + cos(f) * r - d, z], -1)
    return hd, nk, bk
def close(p): return np.concatenate([p, p[:1]])
def oblong(a, b, p, n, c=(0, 0)):
    """outline of a cloth: a rectangle with round corners (p = how square), half sizes a and b, n even steps"""
    t = np.arange(800) / 800 * 2 * pi; f = lambda x: np.sign(x) * np.abs(x) ** (2 / p); return loop2(np.stack([f(cos(t)) * a, f(sin(t)) * b], 1), n) + A(c, float)
def rug(bk, o, c, ts, hs, C, **k):
    """a cloth over the back made of rings: o = outline as (s, z), c = its middle, ts = how far out each ring lies, hs = its height above the skin, C = colours (rings - 1, points, 3)"""
    o = close(A(o, float)); c = A(c, float); k.setdefault('sharp', 80); P = [bk(*(c + (o - c) * (np.zeros(len(o)) + t)[:, None]).T, h) for t, h in zip(ts, hs)]; return cells(np.stack(P), C, None, True, **k)
def fringe(bk, o, L, n, c0, c1, h=.035, jag=.24, sway=.05):
    """threads that hang from the outline o, every second one a little shorter"""
    q = loop2(A(o, float), n); t = np.roll(q, -1, 0) - np.roll(q, 1, 0); N = close(unit(np.stack([t[:, 1], -t[:, 0]], 1))); q = close(q); l = L * (1 - jag * (np.arange(n + 1) % 2)); P = np.stack([bk(*(q - N * .02).T, h + .012), bk(*(q + N * l[:, None]).T, h * .55)]); C = np.where((np.arange(n) % 2 == 0)[None, :, None], V(*c0), V(*c1)); m = cells(P, C, None, True, mat='plain', gloss=.35, sharp=89); m.leaf += .3; return clean(m).swayby(lambda v: sway * np.clip((-.95 - v[:, 1]) / .35, 0, 1))
def tuft(at, L, r, c0, c1, n=8, knob=GOLD, sway=.10):
    """a silk tassel with a golden knob that hangs from at"""
    a = np.arange(n + 1) / n * 2 * pi; z = 1 + .14 * cos(a * n / 2); P = np.stack([np.stack([cos(a) * q, a * 0 - y, sin(a) * q], 1) for q, y in ((r * .42, r * .9), (r * .82 * z, r * 1.7), (r * 1.05 * z, L))]); C = np.where((np.arange(n) % 2 == 0)[None, :, None], V(*c0), V(*c1)); m = clean(cells(P, C, None, True, mat='plain', gloss=.3, sharp=80)); m.leaf += .2; k = gold(blob(r * .60, knob, (0, -r * .45, 0), 0, gloss=.95), c=knob); return join(k, m.swayby(lambda v: sway * np.clip(-v[:, 1] / L, 0, 1))).move(*at)
def bubble(r, at, n=1):
    """a soap bubble: a shining ball with a play of colours"""
    m = clean(blob(r, (1, 1, 1), at, n, gloss=1.0, sharp=89)); m.paint(lambda v, nn: mix(mix(np.broadcast_to(V(.52, .84, .98), v.shape), V(1.0, .74, .90), smooth(-.1, .8, nn[:, 0] * .7 + nn[:, 1] * .5)), V(.80, 1.0, .88), smooth(.35, .95, nn[:, 1] - .5 * nn[:, 0]))); return glow(m, .16)
HEAD = [[1.84, 1.5, 1.31, 1.19, 1.1, 1.03, .97, .91, .86, .83, .82, .81], [1.34, 1.26, 1.17, 1.13, 1.07, 1.03, 1.0, .97, .94, .9, .85, .81], [1.27, 1.1, 1.0, .97, .99, 1.03, 1.07, 1.09, 1.06, .98, .89, .81], [1.16, 1.1, 1.05, 1.0, 1.0, 1.05, 1.1, 1.13, 1.09, 1.01, .9, .81], [1.23, 1.15, 1.08, 1.02, .99, 1.0, 1.05, 1.07, 1.05, .98, .89, .81], [2.65, 1.52, 1.19, 1.07, 1.0, .94, .92, .92, .91, .89, .85, .81], [2.96, 2.96, 1.4, 1.11, 1.02, .94, .89, .84, .82, .81, .81, .81]]
NECK = [[1.07, 1.05, 1.01, .97, .93, .89, .86, .95, 1.12, 1.3, 2.36], [1.13, 1.1, 1.05, 1.0, .94, .9, .87, .88, .96, 1.04, 1.12], [1.26, 1.2, 1.13, 1.06, 1.0, .91, .89, .91, 1.01, 1.11, 1.18], [1.3, 1.25, 1.19, 1.12, 1.05, .93, .92, .91, .96, 1.02, 1.06], [1.28, 1.26, 1.22, 1.16, 1.09, .99, .95, .92, .92, .94, .96], [1.32, 1.29, 1.25, 1.19, 1.12, 1.05, .96, .93, .92, .93, .94], [1.48, 1.4, 1.32, 1.23, 1.15, 1.07, 1.01, .95, .92, .92, .92], [1.76, 1.59, 1.43, 1.31, 1.2, 1.11, 1.03, .97, .93, .91, .91], [1.9, 1.72, 1.51, 1.35, 1.22, 1.12, 1.04, .97, .93, .91, .9]]
BACK = [[.24, .18, .14, .11, .09, .08, .08, .08, .09], [.40, .40, .42, .44, .48, .54, .60, .66, .70], [.65, .60, .60, .62, .68, .73, .78, .83, .82], [.73, .74, .75, .79, .83, .89, .94, .98, 1.03], [.84, .84, .85, .88, .92, .96, 1.0, 1.05, 1.09], [.92, .92, .93, .94, .96, .99, 1.03, 1.06, 1.11], [.96, .96, .97, .97, .98, 1.0, 1.02, 1.04, 1.08], [.98, .98, .99, 1.0, 1.0, 1.0, 1.0, 1.0, 1.01], [.99, .99, .99, 1.0, 1.01, 1.01, 1.0, .98, .96], [.98, .98, .98, .99, .99, .99, .98, .96, .94], [1.01, 1.0, 1.0, .99, .98, .98, .97, .95, .94], [1.06, 1.05, 1.03, 1.01, .99, .98, .97, .97, .97], [1.16, 1.13, 1.07, 1.03, 1.01, .99, .98, 1.0, 1.04], [1.3, 1.24, 1.12, 1.04, 1.0, .97, .97, 1.0, 1.05]]
hd, nk, bk = places(HEAD, NECK, BACK)
def under(w): w = np.abs((A(w, float) + 180) % 360 - 180); return smooth(26, 68, w) * smooth(152, 112, w)          # 1 at the sides, where the ears hang down: neck pieces go lower there
def star_(w, h=.10, n=20, c0=GOLD, c1=GOLD1, inner=.52, two=False):
    """a cushion star w wide that looks to +Z (two = also to -Z)"""
    st = starline(n, inner, .02, w); m = glow(clean(rings([(st, 0), (inset(st, w * .055), h * .62)], [V(*c0) * .86, c0], (h, c1), gloss=1.0, sharp=46)), .20); return both(m) if two else m
# ---------- the circus star
RE, RE0, CR, BL0, BL1 = V(.92, .10, .10), V(.60, .03, .05), V(.995, .95, .84), V(.05, .12, .42), V(.12, .30, .80)
def ostrich(P, L, c0, c1, k=84, seed=0, m=8):
    """an ostrich plume: a soft leaf along a curved quill, its edge dissolves into down"""
    p = line(P, m); q = R(seed); up = A([0, .25, 1.0]); T = unit(np.gradient(p, axis=0)); S_ = unit(np.cross(T, up)); N_ = unit(np.cross(S_, T)); t = np.clip(np.linspace(.05, 1, k) + q.normal(size=k) * .01, 0, 1); at = lambda X: np.stack([np.interp(t * (m - 1), np.arange(m), X[:, i]) for i in range(3)], 1); sd = np.where(np.arange(k) % 2, 1., -1.)[:, None]; tt = t[:, None]; w = L * (.46 + .60 * sin(pi * np.clip(t, 0, 1) ** .9)); D = at(S_) * sd * (1.05 - .80 * tt ** 3) + at(T) * (.45 + .8 * tt ** 3) + at(N_) * q.normal(size=(k, 1)) * .45 + A([0, -.25, 0]) * tt
    b = blade(p, L * .72, c0, c1, up=up, fold=.12, n=m, leaf=.9, rib=1.0, prof=lambda t: sin(pi * np.clip(np.asarray(t) * .92 + .04, 0, 1) ** .9) ** .55); c = mix(np.zeros((k, 3)) + V(*c0), V(*c1), smooth(.05, .7, t)); return join(b, fluff(at(p), D, w, L * .50, c * .95, np.minimum(c * 1.05, 1), wild=.12, seed=seed))
def plume():
    n = 20; a = np.arange(n + 1) / n * 2 * pi; pr = [(.55, .70), (.655, .745), (.660, .825), (.575, .855), (.615, 1.15), (.675, 1.175), (.668, 1.245), (.36, 1.325), (0, 1.35)]; C = np.zeros((8, n, 3)) + GOLD; j = np.arange(n); C[3] = np.where(((j + 1) // 2 % 2 == 0)[:, None], RE, CR); C[6] = BL1; C[7] = BL1 * 1.1; P = np.stack([np.stack([cos(a) * r, a * 0 + y, sin(a) * r], 1) for r, y in pr]); w = clean(cells(P, C, None, mat='plain', gloss=.45, sharp=50)); mt = metal(GOLD, .72); w.paint(lambda v, nn: np.where((w.c[:, :1] > .95) & (w.c[:, 2:] < .3), mt(v, nn), w.c)); glow(w, .05); o = [w]
    for s_ in (1, -1): o.append(star_(.40, .07).turn(4, 0, 0).move(0, 1.0, .585).turn(0, 0 if s_ > 0 else 180, 0))
    o.append(gold(turned([(.17, 1.31), (.17, 1.40), (.12, 1.44), (0, 1.45)], [GOLD] * 3, 9, gloss=.95)))
    W0, W1 = V(.90, .87, .84), V(1.0, .985, .95)
    o += [ostrich([(0, 1.34, .02), (0, 1.80, .10), (0, 2.22, -.02), (0, 2.42, -.34), (0, 2.26, -.66)], .37, W0, W1, 96, 1)]
    for s_ in (-1, 1): o.append(ostrich([(s_ * .05, 1.34, 0), (s_ * .24, 1.70, .06), (s_ * .54, 1.98, -.02), (s_ * .84, 1.98, -.22), (s_ * .98, 1.74, -.36)], .32, RE0 * 1.2, RE * 1.06, 76, 5 + s_))
    m = join(*o).swayby(lambda v: .16 * np.clip((v[:, 1] - 1.5) / .9, 0, 1) ** 2); return wear(glow(m, .06).turn(-4, 0, 0))
def ruff():
    K = 23; n = 2 * K; az = np.arange(n + 1) * 360 / n; s_ = 1 - 2. * (np.arange(n + 1) % 2); sd = under(az); bb = smooth(115, 165, np.abs((az + 180) % 360 - 180)); e = np.stack([sin(rad(az)), 0 * az, cos(rad(az))], 1); W, HEM = V(.995, .975, .94), RE; o = []
    for r1, y0, yf, ys, amp in ((1.56 - .10 * sd - .06 * bb, -.06, -.38 + .14 * bb, -.52, .092), (1.35 - .05 * sd, .05, -.16 + .10 * bb, -.36, .078)):
        r0 = np.linalg.norm(nk(az, y0, .02) * [1, 0, 1], axis=1); dy = yf * (1 - sd) + ys * sd; sl = np.hypot(r1 - r0, dy); P, T = [], []
        for t in (0, .32, .66, .91, 1.0): f = amp * t ** .6 * s_; P.append(e * (r0 + (r1 - r0) * t - f * dy / sl)[:, None] + UP * (y0 + dy * t ** 1.12 + f * (r1 - r0) / sl)[:, None]); T.append(1 - .20 * (s_ < 0) * min(1, t * 3) - .10 * (t == 0))
        C = np.zeros((4, n, 3)) + W; C[3] = HEM; m = cells(np.stack(P), C, np.stack(T), mat='cloth', sharp=62); m.leaf += .25; o.append(glow(m, .05).swayby(lambda v: .03 * np.clip(np.hypot(v[:, 0], v[:, 2]) - 1.2, 0, 1)))
    a = np.arange(25) * 15.; yb = -.02 - .10 * under(a); o.append(clean(cells(np.stack([nk(a, yb + y, h) for y, h in ((-.085, .02), (-.07, .06), (.07, .06), (.085, .02))]), [[BL0]] * 1 + [[BL1]] + [[BL1 * 1.1]], None, mat='plain', gloss=.45, sharp=70)))
    o.append(star_(.50, .12).turn(-38, 0, 0).move(0, .10, 1.34)); return wear(glow(join(*o), .05))
def tassel():
    n = 32; c = (0, -.42); o = oblong(1.62, .82, 4.6, n, c); j = np.arange(n + 1) % 2; k = np.arange(n); C = np.zeros((5, n, 3)) + np.where(((k + 1) // 2 % 2 == 0)[:, None], RE, CR); C[4] = BL1
    m = [glow(rug(bk, o, c, [0, .22, .46, .68, .80 + .075 * (2 * j - 1), .985], [.065, .065, .06, .058, .055, .05], C, uvk=2.0), .04), gold(tube(bk(*close(o).T, .035), .046, GOLD, 3, caps=False, gloss=.7), .74), fringe(bk, o, .20, 56, V(1.0, .80, .30), V(.88, .52, .10))]
    for s_ in (-1, 1):
        for z in (.24, -1.08): m.append(tuft(bk(s_ * 1.50, z, .09), .44, .135, RE, RE0 * 1.2, 6))
    st = both(join(star_(.98, .11, c0=RE, c1=RE), star_(.76, .15).move(0, 0, .035))); m += [clean(turned([(.36, -.04), (.36, .06), (.30, .09), (.13, .17), (.085, .30), (0, .32)], [GOLD, GOLD, BL1, BL1, GOLD], 12, gloss=.8)), st.turn(-5, 0, 0).move(0, .72, -.46)]; return wear(glow(join(*m), .05))
# ---------- the flower parade
MA0, MA1, OR, GN, TQ = V(.52, .02, .26), V(.90, .08, .46), V(1.0, .50, .08), V(.05, .58, .36), V(.06, .62, .66)
def jewel():
    el = A([84, 74, 62, 49, 36, 24, 13, 3.]); w = A([18, 31, 37, 35, 28, 19, 10, 2.]); x = np.linspace(-1, 1, 9); az = lambda q, e, w_: q * w_ / np.maximum(cos(rad(e)), .42); P = np.stack([hd(az(x, e, w_), e, .03 + .045 * (1 - x ** 4)) for e, w_ in zip(el, w)]); C = np.zeros((7, 8, 3)) + MA1; C[:, [0, 7]] = GOLD; C[[0, 6]] = GOLD; C[:, [3, 4]] = MA1 * V(.86, .7, .8); o = [glow(clean(cells(P, C, None, False, mat='plain', gloss=.75, sharp=80)), .06)]; D = lambda q, e, w_, r, c, k=6, h=.05, up=.85: dot(r, c, hd(az(q, e, w_), e, h), ball_(az(q, e, w_), e, 1.), k, .95, up)
    for i, e in enumerate(np.linspace(72, 10, 8)): w_ = np.interp(-e, -el, w); o += [gold(D(s_, e, w_, .068, GOLD, 6, .02), .7) for s_ in (-1, 1)] + ([gold(D(s_ * .52, e - 3, w_, .062, GOLD, 6, .06), .7) for s_ in (-1, 1)] if 0 < i < 6 else [])
    for e, r, c, k in ((52, .175, (.03, .60, .34), 8), (30, .125, (.95, .07, .15), 7), (13, .085, (.08, .72, .82), 6)): p, nn = hd(0, e, .07), ball_(0, e - 6, 1.); o += [gold(dot(r * 1.32, GOLD, p, nn, 10, .95, .16), .7), gemstone(r, c, p + nn * r * .45, nn, k, .95, .30)]
    o.append(glow(clean(blob((.07, .095, .07), V(.98, .95, .92), tuple(hd(0, 1, .06) - A([0, .07, 0])), 1, gloss=1)), .1))
    b = A([0, .99, -.04]); o.append(gold(turned([(.33, .74), (.44, .78), (.45, .86), (.37, .91), (.30, .99), (.20, 1.0)], [GOLD] * 5, 14, gloss=.95), .7)); q0, q1 = V(.86, .08, .42), V(1.0, .66, .80)
    for r, k, e, lift, ph, c0, c1 in ((.70, 9, 24, -.02, 0, q0, q1), (.72, 9, 47, .02, .35, q0 * V(1, .9, .95), q1 * V(1, .92, .96)), (.62, 6, 70, .04, .1, V(.98, .42, .62), V(1.0, .84, .90))): o.append(glow(round_(b, (0, 1, 0), r, k, e, .34, c0, c1, lift, .08, ph, .35, 1), .08))
    o += [gold(bead(.17, GOLD, (0, 1.30, -.04), 8, gloss=.95), .7), gemstone(.13, (.03, .60, .34), (0, 1.50, -.04), (0, 1, 0), 7, 1.2, .3)]
    for s_, c0, c1 in ((-1, OR * V(.8, .6, .8), OR), (1, MA0 * 1.3, MA1)):
        e = A([66, 50, 34, 20, 8]); p = hd(180 + s_ * A([11, 15, 20, 25, 30]), e, .095); p = np.concatenate([p, p[-1:] + [[s_ * .05, -.20, -.10]]]); o.append(ribbon(p, (1, 0, 0), [.13, .17, .195, .21, .22, .22], c0, c1, bulge=.03).swayby(lambda v: .12 * np.clip((.35 - v[:, 1]) / .5, 0, 1)))
    return wear(glow(join(*o), .05))
def mari(c, nn, r, o0, o1, ph=0.0):
    """a marigold: rounds of ruffled petals, standing up steeper and steeper"""
    c, nn = A(c, float), unit(A(nn, float)); return join(*[petals(c + nn * r * h, nn, r * q, k, e, w, V(*o0) * d, V(*o1) * d, 0, .18, ph + i * .5, .30, i) for i, (h, q, k, e, w, d) in enumerate(((-.22, 1.04, 8, 4, .46, .94), (-.10, .92, 7, 38, .50, 1.0), (.10, .62, 5, 66, .56, 1.06)))])
def marigold():
    O = ((V(.82, .24, .01), V(1.0, .56, .05)), (V(.93, .52, .02), V(1.0, .86, .18))); o, B, D, U = [], [], [], []; n = 14; az = np.arange(n) * 360 / n; y_ = lambda a: -.10 - .32 * under(a) - .52 * np.exp(-(((A(a, float) + 180) % 360 - 180) / 34) ** 2)
    for i, a in enumerate(az): y = float(y_(a)); e = A([sin(rad(a)), 0, cos(rad(a))]); o.append(mari(nk(a, y, .13), e + UP * (.45 if 100 < a < 260 else .15), .285 + .012 * (i % 2), *O[i % 2], ph=i))
    for i in range(n): a = az[i] + 12; y = float(y_(a)); e = A([sin(rad(a)), 0, cos(rad(a))]); s_ = 1 if i % 2 else -1; B.append(nk(a, y + s_ * .10, .10)); D.append(UP * s_ * .8 + e * .55); U.append(e)
    o.append(leaflets(B, D, U, .26, .075, (.12, .38, .10), (.42, .68, .20), bend=.1, leaf=.8)); p = nk(0, -.62, .16); o += [mari(p + A([0, -.30, .06]), (0, -.1, 1), .23, *O[1], ph=1), mari(p + A([0, -.62, .08]), (0, -.2, 1), .18, *O[0], ph=2)]; o.append(tuft(p + A([0, -.74, .08]), .34, .085, MA1, MA0 * 1.3)); return wear(glow(join(*o), .06))
def howdah():
    n = 28; z = -.36; c = (0, z); o = oblong(1.34, .70, 4.6, n, c); C = np.zeros((4, n, 3)) + A([MA1, MA1, OR, MA0 * 1.25])[:, None]; m = [glow(rug(bk, o, c, [0, .42, .74, .88, .985], [.06, .06, .055, .055, .05], C, uvk=2.0), .04), gold(tube(bk(*close(o).T, .035), .044, GOLD, 3, caps=False, gloss=.7), .74), fringe(bk, o, .17, 56, V(1.0, .80, .30), V(.88, .52, .10))]
    rr = roundrect(1.12, .92, .20, 3); m.append(gold(rings([(rr * k, y) for k, y in ((.98, -.26), (1.0, .02), (1.06, .05), (1.06, .12), (.94, .14))], [GOLD] * 5, (.10, GOLD), gloss=.95, sharp=45).turn(-90, 0, 0).move(0, 0, z), .70)); G = lambda c_, at, nn, r=.08: glow(clean(dot(r, c_, at, nn, 6, 1.0, .55)), .2)
    m += [G((.95, .07, .15), (s_ * .565, -.09, z + d), (s_, 0, 0)) for s_ in (-1, 1) for d in (.20, -.20)] + [G((.03, .66, .38), (x, -.09, z - .465), (0, 0, -1)) for x in (-.30, 0, .30)]
    cu = rcube(.94, .24, .78, .11, 1, TQ, gloss=.35).paint(lambda v, nn: mix(np.broadcast_to(TQ * .55, v.shape), TQ * 1.15, smooth(-.3, .7, nn[:, 1]))); m.append(clean(cu).move(0, .09, z + .03))
    q = np.linspace(0, pi, 11); ar = np.concatenate([np.stack([cos(q) * .48, .30 + sin(q) ** .8 * .46], 1), [(-.48, 0), (.48, 0)]]); ar[5, 1] += .13; mt = metal(GOLD, .70); pl = clean(rings([(ar, 0), (inset(ar, .012), .05), (inset(ar, .080), .05), (inset(ar, .100), .02)], [GOLD, GOLD, GOLD, MA1], (.035, MA1 * 1.05), gloss=.8, sharp=45)); pl.solid(); pl.c = np.where((pl.c[:, 2:] > .25) & (pl.c[:, 1:2] < .3), pl.c, mt(pl.v, pl.nn)).astype(F); m += [glow(both(pl), .10).turn(-8, 0, 0).move(0, .10, z - .42), G((.03, .66, .38), (0, .50, z - .535), (0, .1, -1), .135)]     # the throne: its back is what the camera sees
    for s_ in (-1, 1): m.append(gold(pipe([(s_ * .50, .10, z + .34), (s_ * .53, .36, z + .36), (s_ * .50, .40, z + .12), (s_ * .48, .47, z - .40)], [.045, .055, .050, .04], 4, 5, gloss=.95), .7))
    # the parasol stands in the corner behind the seat and leans out a little, so that the head-dress stays in sight
    y1, Rr, k = 2.12, .82, 10; N = 2 * k; a = np.arange(N + 1) / N * 2 * pi; j = np.arange(N + 1) % 2; y = lambda r: y1 - .37 * r ** 1.7; P = np.stack([np.stack([cos(a) * r * Rr * (1 - .055 * j * r), a * 0 + yy - .03 * j * r, sin(a) * r * Rr * (1 - .055 * j * r)], 1) for r, yy in ((1.03, y(1.0) - .15), (1.0, y(1.0)), (.68, y(.68)), (.34, y(.34)), (0, y1))]); P[0, :, 1] += .06 * (1 - j); C = np.where((np.arange(N) // 2 % 2 == 0)[None, :, None], MA1, OR) * np.ones((4, 1, 1)); C[0] = GOLD; pa = [glow(cells(P, C, None, mat='cloth', uvk=2.4, sharp=35), .10)]
    t = np.arange(6) / 5 * 2 * pi; h = np.linspace(-.05, y1 - .02, 9); pa += [clean(cells(np.stack([np.stack([cos(t) * .040, t * 0 + q_, sin(t) * .040], -1) for q_ in h]), np.where((np.arange(8) % 2 == 0)[:, None, None], V(.99, .95, .86), MA1), None, mat='plain', gloss=.6)), gold(turned([(.11, y1 - .03), (.05, y1 + .05), (.085, y1 + .12), (0, y1 + .24)], [GOLD] * 3, 7, gloss=.95), .7)]
    for i in range(k): g = i / k * 2 * pi; b = clean(lathe([(.050, -.19), (.034, -.05), (0, .01)], GN, 5, gloss=.3)); b.c = np.clip(b.c * np.where(b.v[:, 1:2] < -.1, 1.15, .75), 0, 1).astype(F); pa.append(b.move(cos(g) * Rr * 1.03, y(1.0) - .07, sin(g) * Rr * 1.03))
    m.append(join(*pa).turn(-3, 0, -8).move(.37, .10, z - .40)); return wear(glow(join(*m), .05))
# ---------- the bubble bath
AQ0, AQ1, PK, PK1 = V(.12, .52, .80), V(.36, .80, .95), V(.96, .36, .56), V(1.0, .62, .74)
def showercap():
    n = 28; az = np.arange(n + 1) * 360 / n; s_ = 1 - 2. * (np.arange(n + 1) % 2); w = np.abs((az + 180) % 360 - 180); eb = 45 + 11 * smooth(40, 85, w) * smooth(150, 105, w); c, ra = A([0, 1.12, -.03]), A([.86, .60, 1.0]); q = lambda a, e, k=1.0: c + np.stack([sin(rad(a)) * cos(e) * k, sin(e), cos(rad(a)) * cos(e) * k], -1) * ra; b = hd(az, eb + 3, .04); e0 = np.arcsin(np.clip((b[:, 1] + .05 - c[1]) / ra[1], -.95, .9)); P = [hd(az, eb - 9, .13 + .035 * s_) + UP * (.03 * s_)[:, None], hd(az, eb - 1.5, .045), b]
    for f in (0, .20, .42, .64, .84, 1.0): P.append(q(az, e0 + (pi / 2 - e0) * f, 1 + .030 * s_ * (1 - f) ** 2))
    C = np.zeros((8, n, 3)) + AQ1; C[0] = PK1; C[1] = PK; C[2] = AQ1 * .92; t = np.ones((9, n + 1)); t[2:5] -= .13 * (s_ < 0) * A([1, .9, .5])[:, None]; m = clean(cells(np.stack(P), C, t, True, mat='plain', gloss=.95, sharp=75)); o = [glow(m, .08)]
    for i, (a, e) in enumerate([(a, e) for e, k, ph in ((4, 8, 0), (32, 7, 24), (60, 4, 10)) for a in np.arange(k) * 360 / k + ph]): p = q(a, rad(e)); nn = unit((p - c) / ra ** 2); o.append(clean(dot(.115 - .012 * (i % 3), V(1, 1, 1), p + nn * .004, nn, 8, .9, .10)))
    p = q(-32, rad(40)); o.append(glow(heap([(*(p + A(d)), r) for d, r in (((0, .03, .02), .19), ((.17, .02, .02), .14), ((-.15, -.04, .02), .13), ((.03, .17, -.02), .13))], (.97, .99, 1.0)), .10)); o += [bubble(.11, tuple(p + A([.17, .22, .02]))), bubble(.075, tuple(p + A([-.10, .20, .05])))]; return wear(join(*o))
def foam():
    q = R(4); B = []
    for i in range(18): a = i * 360 / 18 + q.uniform(-5, 5); y = -.12 - .30 * float(under(a)) - .16 * np.exp(-(((a + 180) % 360 - 180) / 40) ** 2); B.append((*nk(a, y, .08 + q.uniform(-.02, .03)), q.uniform(.19, .25)))
    for i in range(34): a = i * 360 / 34 + q.uniform(-5, 5); y = -.05 - .34 * float(under(a)) - .24 * np.exp(-(((a + 180) % 360 - 180) / 45) ** 2) + (.13 if i % 2 else -.15) + q.uniform(-.04, .04); B.append((*nk(a, y, q.uniform(.15, .25)), q.uniform(.11, .165)))
    B = A(B + [(.12, -.60, 1.20, .17), (-.10, -.66, 1.20, .15), (.02, -.82, 1.20, .12)]); D = lambda p: np.sqrt(((p[:, None] - B[None, :, :3]) ** 2).sum(-1)) - B[None, :, 3]; f = lambda p: -np.log(np.exp(-46 * D(p)).sum(1) + 1e-30) / 46
    def col(v, nn): d = np.sort(D(v), 1); k = np.exp(-(d[:, 1] - d[:, 0]) / .035); return mix(mix(np.broadcast_to(V(.70, .87, .98), v.shape), V(1.0, 1.0, 1.0), smooth(-.8, .25, nn[:, 1] + .25 * (np.hypot(v[:, 0], v[:, 2]) - 1.2))), V(.55, .78, .95), k * .62)     # pale blue in the furrows between the bubbles
    m = solid_(f, (-1.75, -1.10, -1.75), (1.75, .40, 1.75), .055, 1150, col, gloss=.3); c = m.v[m.f].mean(1); r = np.linalg.norm(nk(np.degrees(np.arctan2(c[:, 0], c[:, 2])), c[:, 1]) * [1, 0, 1], axis=1); m.f = m.f[np.hypot(c[:, 0], c[:, 2]) > r - .03]; o = [glow(m, .12)]
    for a, y, h, r in ((30, -.12, .34, .15), (-44, -.30, .36, .12), (162, .12, .22, .15)): o.append(bubble(r, tuple(nk(a, y - .2 * float(under(a)), h))))
    return wear(join(*o))
def duck():
    """a rubber duck that looks to +Z, sits on y = 0, about 1.1 high"""
    g = [S.ell((0, .30, -.04), (.41, .31, .54)), S.cone((0, .38, -.38), (0, .62, -.66), .20, .05), S.cone((0, .42, .20), (0, .72, .27), .25, .23), S.ell((0, .84, .29), (.31, .285, .30))]; wg = [S.ell((s_ * .38, .36, -.10), (.09, .16, .30)) for s_ in (-1, 1)]
    def f(p): d = S.smin(S.smin(g[0](p), g[1](p), .16), S.smin(g[2](p), g[3](p), .05), .10); return np.maximum(S.smin(S.smin(d, wg[0](p), .02), wg[1](p), .02), .02 - p[:, 1])
    Y0, Y1 = V(.96, .56, .02), V(1.0, .84, .10); b = glow(solid_(f, (-.6, -.05, -.85), (.6, 1.25, .75), .055, 330, lambda v, nn: mix(np.broadcast_to(Y0, v.shape), Y1, smooth(-.75, .15, nn[:, 1])), gloss=.95), .14); O = V(1.0, .42, .06); o = [b, clean(pipe([(0, .80, .50), (0, .785, .64), (0, .82, .80)], [.15, .165, .09], 7, 3, O, flat=.40, gloss=.9)), clean(pipe([(0, .74, .50), (0, .72, .62), (0, .735, .71)], [.12, .12, .06], 6, 3, O * .8, flat=.34, gloss=.9))]
    for s_ in (-1, 1): nn = unit(A([s_ * .62, .30, .72])); p = A([0, .84, .29]) + nn * A([.31, .285, .30]) * 1.0; o += [clean(dot(.066, V(.07, .05, .07), p, nn, 8, 1.0, .5)), glow(clean(dot(.022, V(1, 1, 1), p + nn * .034 + UP * .022, nn, 5, 1.0, .3)), .5)]
    return join(*o)
def bathset():
    W, z0, z1, s1 = V(.99, .985, .97), .34, -1.06, 1.34; U = A([-1, -.92, -.82, -.75, -.64, -.55, -.28, 0, .28, .55, .64, .75, .82, .92, 1]); Z = z0 + (z1 - z0) * A([0, .015, .20, .40, .60, .80, .985, 1]); uu, zz = np.meshgrid(U * s1, Z); h = .06 + .010 * cos(zz * 11 + uu * 2); h[[0, -1]] = -.01; C = np.zeros((7, 14, 3)) + W; C[:, [1, 12]] = AQ1; C[:, [3, 10]] = PK * 1.02; t = glow(cells(bk(uu, zz, h), C, None, True, mat='cloth', uvk=3.2, sharp=75), .06); o = [t]; zf = np.linspace(z0, z1, 23); j = np.arange(23) % 2
    for s_ in (-1, 1): g = cells(np.stack([bk(np.full(23, s_ * s1), zf, .05), bk(s_ * (s1 + .15 - .05 * j), zf, .035)]), np.where((np.arange(22) % 2 == 0)[None, :, None], W, W * V(.80, .88, .93)), None, s_ < 0, mat='plain', sharp=89); g.leaf += .3; o.append(clean(g))
    o.append(clean(band(bk(np.linspace(-1.50, 1.50, 13), -.62, .085), (0, 0, 1), .075, PK * .72, PK, .012, edge=.03, n=3, gloss=.55))); d = duck().scale(1.06).turn(0, -118, 0).move(-.14, .07, -.34); o.append(d); q = R(7); F_ = [(-.14 + cos(a) * r * .60, .06 - .30 * (cos(a) * r * .6 - .14) ** 2, -.34 + sin(a) * r * .56, x) for a, r, x in ((.2, 1.0, .13), (2.9, 1.04, .13), (3.7, .98, .14), (4.4, 1.0, .17), (5.2, 1.0, .13))]; o.append(glow(heap(F_, (.96, .99, 1.0)), .12)); o.append(bubble(.13, (-.62, .28, -.74)))
    # the bath brush is tucked under the pink belt
    WD0, WD1 = V(.56, .28, .10), V(.90, .58, .28); hn = clean(pipe([(0, -.78, 0), (0, -.60, 0), (0, 0, 0), (0, .56, 0)], [.05, .062, .048, .075], 5, 5, WD0, WD1, gloss=.6)); t = np.arange(12) / 12 * 2 * pi; ov = np.stack([cos(t) * .27, sin(t) * .37], 1); bk_ = clean(rings([(ov * .90, -.05), (ov, .0), (ov * .94, .06), (ov * .62, .105)], [WD0, WD1 * .92, WD1, WD1 * 1.05], (.12, WD1 * 1.08), gloss=.7))     # the wooden back, a flower painted on it
    n = 24; t = np.arange(n + 1) / n * 2 * pi; j = np.arange(n + 1) % 2; el = np.stack([cos(t) * .27, sin(t) * .37, 0 * t], 1); BR = np.stack([el * f + A([0, 0, 1]) * z[:, None] for f, z in ((.90, 0 * t), (.98 + 0 * t, .13 + 0 * t), (1.03, .20 + .035 * j), (.72, .245 - .035 * j), (.38, .22 + .035 * j), (0, .25 + 0 * t)) for f in [np.reshape(f, (-1, 1))]]); br = clean(cells(BR, np.where((np.arange(n) % 2 == 0)[None, :, None], PK, PK1) * A([.80, .92, 1, .94, 1.0])[:, None, None], None, False, mat='plain', sharp=35)); br.leaf += .3; hb = join(bk_, *[clean(dot(.050, PK1, (cos(a) * .088, .02 + sin(a) * .088, .112 - .012 * abs(sin(a))), (0, 0, 1), 6, .5, .35)) for a in np.arange(5) / 5 * 2 * pi + .3], clean(dot(.045, GOLD1, (0, .02, .118), (0, 0, 1), 6, .5, .5)), br.turn(0, 180, 0).move(0, 0, -.045)).move(0, .88, 0); rg = gold(tube([(cos(t) * .055, -.66, sin(t) * .055) for t in np.arange(6) / 5 * 2 * pi], .022, GOLD, 3, caps=False)); o.append(join(hn, hb, rg).turn(0, 16, 0).turn(-6, 0, 5).move(.96, .02, -.62)); return wear(glow(join(*o), .05))
PROPS = dict(elephant_plume=plume, elephant_ruff=ruff, elephant_tassel=tassel, elephant_jewel=jewel, elephant_marigold=marigold, elephant_howdah=howdah, elephant_showercap=showercap, elephant_foam=foam, elephant_bathset=bathset)
