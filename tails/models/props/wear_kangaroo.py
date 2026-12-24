"""Clothes that only the kangaroo has: the basketball star (towel headband, whistle, ball in a net), the outback guide (hat with corks, lucky tooth, boomerang and flask) and the racing driver (helmet with the visor up, chequered scarf, rear wing).
Spaces: see common.py. The kangaroo's back is steep (39 degrees): from behind one looks straight onto the XZ plane of a back piece, 'up' in the world is (0, .78, .63) there. The fur lies at y = -.1."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wear_fox import *
MT, STEEL = metal(GOLD, .74), metal(V(.80, .86, .93), .58, (.92, .98, 1)); DK = V(.13, .09, .09); LT0, LT1 = V(.33, .16, .08), V(.62, .34, .16); WH = V(.985, .97, .93)
def glow(m, k): m.glow = m.glow + F(k); return m
def mix_(a, b, t): return a * (1 - t) + b * t
def brass(m, k=.13): return glow(clean(m).paint(MT), k)
def strip(path, side, w, cols, bulge=.012, tone=(.86, 1, .86), **k):
    """a flat ribbon whose colour changes step by step: one colour for each piece of it"""
    p = A(path, float) if len(path) == len(cols) + 1 else line(path, len(cols) + 1); n = len(p); T = unit(np.gradient(p, axis=0)); S_ = unit(np.zeros((n, 3)) + A(side, float)); N = unit(np.cross(S_, T)); w = (np.zeros(n) + w)[:, None]
    return clean(cells(np.stack([p - S_ * w, p + N * bulge, p + S_ * w], 1), A([list(c) for c in cols], float)[:, None], A(tone, float)[None], True, mat='plain', **k))
def lace(n, drop=.20, out=.09, r=1.04, y=0.0):
    """the line of something that hangs round the neck: point 0 is at the chest"""
    f = np.linspace(0, 2 * pi, n + 1); k = np.clip(1 - np.minimum(f, 2 * pi - f) / 1.35, 0, 1) ** 1.25; c = cos(f); return np.stack([sin(f) * (r + out * k) * (1 - .05 * (1 - k)), y - drop * k, c * (r + out * k) * np.where(c < 0, .87, 1)], 1)     # it lies on the nape
def disc(r, h, c, n=18, **k): return clean(lathe([(0, -h), (r * .92, -h), (r, -h * .5), (r, h * .5), (r * .92, h), (0, h)], c, n, sharp=50, **k)).turn(90, 0, 0)          # looks to +Z
def ring_(r, w, n=16, m=4, **k): a = np.arange(n + 1) / n * 2 * pi; return clean(tube(np.stack([cos(a) * r, sin(a) * r, a * 0], 1), w, n=m, caps=False, sharp=89, **k))      # in the XY plane
def body(rows, fur=.10):
    """the body round the spine, measured on the finished animal (skin: rows z = -1.5 ... .9, columns = angle from the top 0 ... 120): gives fn(angle, z, height) -> points on its fur, so that straps really lie on it"""
    T = A(rows, float)
    def on(a, z, h=0.0):
        a, z = np.broadcast_arrays(A(a, float), A(z, float)); i = np.clip((z + 1.5) / .3, 0, 7.999); j = np.clip(np.abs(a) / 15, 0, 7.999); i0, j0 = i.astype(int), j.astype(int); u, v = i - i0, j - j0; r = (T[i0, j0] * (1 - u) + T[i0 + 1, j0] * u) * (1 - v) + (T[i0, j0 + 1] * (1 - u) + T[i0 + 1, j0 + 1] * u) * v + fur + h
        return np.stack([sin(rad(a)) * r, cos(rad(a)) * r - 1, z + 0.0 * a], -1)
    return on
def strap(on, pts, w=.085, c0=LT0, c1=LT1, n=12, h=.02, **k):
    """a strap on the body: pts = [(angle from the top, z), ...]; its ends dive into the fur"""
    q = line(pts, n); h = h - .17 * smooth(.74, 1.0, np.abs(np.linspace(-1, 1, n))); p = on(q[:, 0], q[:, 1], h); N = unit(on(q[:, 0], q[:, 1], h + .1) - p); T = unit(np.gradient(p, axis=0)); return clean(band(p, unit(np.cross(T, N)), w, c0, c1, .014, n=3, **dict(dict(gloss=.4), **k)))
def saddle(on, a, z0, z1, c0, c1, ce, h=.05, n=7, m=4, e=.07, **k):
    """a pad on the back with a coloured border"""
    x = np.concatenate([[-a], np.linspace(-a + 7, a - 7, n), [a]]); z = np.concatenate([[z0], np.linspace(z0 - e, z1 + e, m), [z1]]); X, Z = np.meshgrid(x, z); P = on(X, Z, h + .03 * (np.abs(X) < a) * (Z < z0) * (Z > z1)); C = np.zeros((m + 1, n + 1, 3)) + ce; C[1:-1, 1:-1] = c1; C[1:-1, 1] = C[1:-1, -2] = mix_(V(*c0), V(*c1), .5); return clean(cells(P, C, None, True, mat='plain', sharp=80, **dict(dict(gloss=.3), **k)))
on_k = body([[.66, .67, .68, .70, .77, .87, .98, 1.10, 1.26], [.73, .74, .75, .78, .86, .95, 1.05, 1.22, 1.43], [.78, .78, .79, .82, .88, .96, 1.06, 1.26, 1.49], [.79, .79, .80, .82, .86, .93, 1.02, 1.19, 1.42], [.80, .80, .80, .81, .83, .86, .92, 1.02, 1.20], [.82, .82, .81, .81, .81, .82, .84, .87, .94], [.89, .89, .87, .84, .81, .80, .89, .93, .87], [.97, .97, .95, .92, .89, .86, .87, .89, .89], [.99, .99, .97, .94, .91, .85, .77, .66, .57]])
def fold(o, c): return clean(rings([(o, -.03), (o, .03), (inset(o, .035), .055)], [c * .7, c, c * 1.05], (.06, c * 1.05), sharp=55, gloss=.6))
# ---------- the basketball star
RD, RD1, OR0, OR1, CO = V(.72, .05, .08), V(.92, .13, .14), V(.72, .25, .05), V(1.0, .54, .15), V(.99, .96, .88)
def sweatband():
    n = 34; a = np.arange(n + 1) / n * 2 * pi; base = np.stack([cos(a) * .90, .30 + .26 * sin(a), -.11 + sin(a) * .87], 1); E = unit(np.stack([cos(a), .29 * sin(a), .957 * sin(a)], 1)); N = A([0, .958, -.288]); rib = np.where(np.arange(n + 1) % 2, .014, -.006)[:, None]
    P = [base + E * (o_ + (rib if .02 < o_ else 0)) + N * u for o_, u in ((-.03, -.19), (.085, -.18), (.125, -.095), (.135, -.035), (.135, .035), (.125, .095), (.085, .18), (-.03, .19))]
    b = cells(np.stack(P), A([RD1, RD1, WH, RD1, WH, RD1, RD1])[:, None], np.where(np.arange(n + 1) % 2, 1, .86)[None], mat='cloth', uvk=3.0, sharp=80); o = [b]; kn = clean(blob((.15, .15, .11), RD1, (0, .035, -1.12), 1)); o.append(kn)
    for s_, l in ((-1, 1.0), (1, .86)): o.append(strip([(s_ * .03, .03, -1.15), (s_ * .16, -.05, -1.27), (s_ * .30, -.26 * l, -1.40), (s_ * .38, -.56 * l, -1.44), (s_ * .50, -.84 * l, -1.56)], (1, 0, -.25 * s_), [.07, .12, .135, .14, .145, .15, .155, .16], [RD, RD1, RD1, RD1, WH, RD1, WH], .02).swayby(lambda v: .30 * np.clip(-v[:, 1] + .05, 0, 1) ** 1.5))
    c = A([.0, .565, .905]); nn = A([0, .22, .97]); b_ = dot(.165, OR1, c, nn, 14, .4, .30); L = [strip([c + A(p) for p in q], (nn if False else s), .013, [DK] * (len(q) - 1), 0) for q, s in (([(-.15, 0, .012), (-.07, .0, .045), (.07, 0, .045), (.15, 0, .012)], (0, -1, .2)), ([(0, -.15, .045), (0, -.06, .062), (0, .06, .030), (0, .15, -.022)], (1, 0, 0)))]; o += [clean(b_), *L]
    return wear(glow(join(*o), .06))
def whistle():
    n = 36; p = lace(n); T = unit(np.gradient(p, axis=0)); T[0] = T[-1] = (1, 0, 0); out = unit(p * A([1, 0, 1])); o = [strip(p, np.cross(T, out), .068, [(DK * 1.2, DK * 1.2, V(1.0, .78, .18))[i % 3] for i in range(n)], .022)]
    b = [disc(.30, .15, RD1, 18, gloss=.95).paint(metal(RD1, .55, (1, .8, .8))), brass(ring_(.215, .030, 16)).move(0, 0, .150), brass(dot(.075, GOLD, (0, 0, .150), (0, 0, 1), 8, rise=.5)), clean(rcube(.46, .18, .22, .05, 1, GOLD, gloss=.95)).paint(MT).move(-.42, .115, 0), clean(box(.085, .15, .335, DK, .01)).move(-.155, .185, 0), brass(ring_(.075, .022, 10)).move(-.06, .375, 0)]; b[3].glow += .13
    k = brass(ring_(.060, .020, 9)).turn(0, 90, 0).move(-.06, .49, 0); w = join(*b, k).turn(0, 0, 7).turn(-13, 14, 0).move(.08, -.72, 1.30); o.append(glow(w, .05)); o.append(clean(rcube(.22, .17, .09, .035, 1, V(1.0, .78, .18), gloss=.5)).move(0, -.085, -1.055)); return wear(glow(join(*o), .06))
def onball(q, r, w, c, closed=False, **k):
    """a flat stripe on a ball round the origin: q = its line (unit vectors)"""
    T = np.gradient(q, axis=0); 
    if closed: T[0] = T[-1] = q[1] - q[-2]
    S_ = np.cross(unit(T), q); return clean(sheet(np.stack([q * r - S_ * w, q * r + S_ * w], 1), c, flip=True, **k))
def ballnet():
    C, r = A([0, .80, -.92]), .88; M = rot(-121, 0, 0) @ rot(12, -16, 0) @ rot(0, 0, 24); L_ = unit(A([-.25, .9, -.15])); b = clean(blob(r, OR1, (0, 0, 0), 2, gloss=.22)).paint(lambda v, n: mix(np.zeros_like(v) + OR0, OR1, smooth(-.75, .55, n @ L_)) * (1 + .07 * (vnoise(v * 26) - .5))[:, None]); o = [b]
    t = np.linspace(0, 2 * pi, 22); be = np.linspace(0, 2 * pi, 20); ps = np.radians(53 + 12 * cos(2 * be)); LN = [(np.stack([0 * t, cos(t), sin(t)], 1), 1), (np.stack([cos(t), 0 * t, sin(t)], 1), 1)] + [(np.stack([s_ * cos(ps), sin(ps) * sin(be), sin(ps) * cos(be)], 1), 1) for s_ in (-1, 1)]; o += [onball(q @ M.T, r * 1.017, .036, DK, True) for q, _ in LN]
    G = unit(A([0, .24, .97])); Tn = S.frame(G); K = 7; th = np.radians(np.linspace(13, 160, 8)); N0, N1 = V(.86, .82, .72), CO
    for s_ in (-1, 1):
        for k in range(K): ph = 2 * pi * (k + .25 * s_) / K + s_ * (th - th[0]) * .60; q = np.stack([sin(th) * cos(ph), sin(th) * sin(ph), cos(th)], 1) @ Tn.T; o.append(onball(q, r * (1.035 + .006 * s_), .034, N1))
    neck = clean(lathe([(.24, -.10), (.13, .03), (.085, .12), (.11, .20), (.21, .32)], N1, 8, sharp=80)); cl = clean(lathe([(.10, .06), (.14, .09), (.14, .15), (.10, .18)], RD1, 7, sharp=80)); o.append(aim(join(neck, cl), tuple(G * r * 1.0), tuple(G))); o.append(aim(clean(lathe([(.17, 0), (.10, .06), (0, .08)], N1, 8)), tuple(-G * r * 1.01), tuple(-G)))
    o = [join(*o).move(*C)]; k0 = C + G * r * 1.13
    for s_ in (-1, 1): f_ = lambda *q: [tuple(on_k(s_ * a_, z_, .05)) for a_, z_ in q]; p = line([k0, (s_ * .22, .62, .46)] + f_((32, .84), (60, .96), (88, .80), (100, .36), (92, -.16), (72, -.62), (48, -1.02)) + [(s_ * .30, .10, -1.54), tuple(C - G * r * 1.05)], 18); o.append(clean(tube(p, .058, RD1, 3, caps=False, sharp=89, gloss=.25)))
    return wear(glow(join(*o), .07))
# ---------- the outback guide
KH0, KH1, CK, TQ = V(.44, .37, .17), V(.70, .61, .34), V(.88, .67, .42), V(.05, .55, .60)
def slouch():
    n = 20; pr = [(.60, .835), (1.02, .84), (1.40, .815), (1.455, .84), (1.40, .865), (1.02, .895), (.655, .915), (.648, 1.05), (.62, 1.22), (.56, 1.38), (.44, 1.47), (.24, 1.425), (0, 1.36)]; tn = (.62, .60, .66, 1.06, .96, .90, .80, .86, .93, 1.0, 1.05, .92, .84); m = lathe(pr, KH1, n, 'cloth', sharp=62); m.uv = m.uv * 1.6; m.c = np.repeat(A([mix(KH0, KH1, np.array(np.clip((x - .55) / .5, 0, 1))) for x in tn]), n + 1, 0).astype(F)
    def bend(v): r = np.hypot(v[:, 0], v[:, 2]); b = np.clip((r - .66) / .80, 0, 1); x, z = v[:, 0] / np.maximum(r, .1), v[:, 2] / np.maximum(r, .1); y = v[:, 1] + b ** 1.5 * (.30 * x * x - .13 * z * z); s = 1 - .24 * smooth(1.15, 1.46, v[:, 1]) * smooth(-.35, .45, v[:, 2]) * (v[:, 1] > 1); return np.stack([v[:, 0] * s * (1 - .05 * b * x * x), y, v[:, 2] * 1.05], 1)
    o = [m.warp(bend)]; bd = clean(lathe([(.665, .905), (.682, .93), (.672, 1.09)], LT1, n, sharp=70, gloss=.4)); bd.c = np.repeat(A([LT0 * .8, LT0 * 1.1, LT0 * .9]), n + 1, 0).astype(F); bd.v[:, 2] *= 1.05; o.append(bd); w = roundrect(.19, .20, .04, 1); o.append(brass(rings([(w, 0), (w * .95, .035), (w * .62, .035), (w * .58, 0)], [GOLD] * 4, gloss=.95, sharp=50)).turn(0, 90, 0).move(.672, 1.0, 0))
    for f0, L in ((-52, .15), (52, .15), (-84, .20), (84, .20), (-116, .24), (116, .24), (-150, .28), (150, .28), (180, .30)):                          # corks on strings
        f = rad(f0); e = A([sin(f), 0, cos(f)]); y = .815 + .30 * e[0] ** 2 - .13 * e[2] ** 2; p = e * A([1.375 * (1 - .05 * e[0] ** 2), 0, 1.44]) + A([0, y, 0]); s_ = A([cos(f), 0, -sin(f)]) * .014; st = clean(sheet(A([[p - s_, p + s_], [p - s_ - UP * L, p + s_ - UP * L]]), (.95, .90, .78))); c = clean(lathe([(0, -.25), (.095, -.25), (.120, 0), (0, .0)], CK, 6, sharp=50)); c.c = np.clip(c.c * np.where(np.abs(c.nn[:, 1:2]) > .8 if c.nn is not None else np.ones((len(c.v), 1), bool), 1, 1), 0, 1); c.solid(); c.c = np.where(np.abs(c.nn[:, 1:2]) > .8, V(.72, .48, .27), V(.93, .73, .47)).astype(F); o.append(join(st, c.turn(8 * cos(f0), 0, 9 * sin(f0)).move(*(p - UP * L))).swayby(lambda v, y0=p[1]: .22 * np.clip((y0 - v[:, 1]) * 2.6, 0, 1)))
    for (x1, y1, z1), c1 in (((-.92, 1.40, -.20), (.42, .62, .36)), ((-.78, 1.55, .12), (.50, .70, .42)), ((-.95, 1.18, .16), (.36, .56, .32))): o.append(blade([(-.66, 1.0, .02), (-.80, .55 + y1 / 2, z1 * .5), (x1, y1, z1)], .075, (.20, .36, .22), c1, up=(1, .2, 0), prof=slim, n=5, fold=.2))
    c = A([-.74, 1.03, .02]); q = R(3); D = unit(q.normal(size=(24, 3)) + A([-1.0, .35, 0])); o += [clean(blob(.085, (.60, .06, .08), tuple(c), 0)), fluff(np.repeat(c[None], 24, 0) + D * .06, D, .16, .055, (.72, .06, .10), (1.0, .36, .26), wild=.2, seed=4)]
    return wear(glow(join(*o), .06).turn(-3, 0, 4).move(0, -.07, 0))
def tooth():
    n = 30; p = lace(n, .22, .10, 1.035); o = [clean(tube(p[:-1].tolist() + [p[0]], .036, LT0 * 1.1, 4, caps=False, sharp=89, gloss=.3))]; BD = (RD1, TQ, WH, V(.45, .22, .10), V(1.0, .72, .18)); f = np.linspace(0, 2 * pi, n + 1)
    for s_ in (-1, 1):
        for i in range(6): u = s_ * (.20 + .195 * i) % (2 * pi); c = A([np.interp(u, f, p[:, k]) for k in range(3)]); r = .100 - .007 * i; o.append(clean(blob((r, r * (.80 if i % 2 else 1.0), r), BD[i % 5], tuple(c), 0, sharp=89, gloss=.75)))
    d = [disc(.37, .045, V(.42, .19, .09), 18, gloss=.35).paint(lambda v, nn: mix(np.zeros_like(v) + LT0, V(.56, .28, .13), smooth(.36, .10, np.hypot(v[:, 0], v[:, 1]))))]
    for k in range(12): a = k / 12 * 2 * pi; c, s = cos(a), sin(a); d.append(clean(strip([(c * .305 - s * .045, s * .305 + c * .045, .052), (c * .305 + s * .045, s * .305 - c * .045, .052)], (c, s, 0), .012, [CO], 0)))
    tt = clean(pipe([(0, .20, .10), (.035, .02, .16), (.015, -.22, .16), (-.085, -.50, .10)], [.125, .150, .105, .018], 8, 8, (.90, .76, .52), (1.0, .98, .92), gloss=.9)); tt.paint(lambda v, nn: mix(np.zeros_like(v) + V(.92, .80, .58), V(1.0, .985, .94), smooth(.12, -.10, v[:, 1])) * (.80 + .20 * smooth(-.5, .4, nn[:, 1] + nn[:, 2]))[:, None]); d.append(glow(tt, .10)); d.append(brass(lathe([(.150, .13), (.165, .16), (.150, .25), (.08, .30), (0, .31)], GOLD, 9, sharp=60, gloss=.95)).move(0, 0, .10)); d.append(brass(ring_(.07, .022, 9)).move(0, .40, .06))
    for s_, c1 in ((-1, TQ), (1, RD1)): d.append(blade([(s_ * .20, -.30, .02), (s_ * .30, -.52, .06), (s_ * .33, -.80, .03)], .085, WH * .9, c1, up=(0, 0, 1), prof=slim, n=5, fold=.15, leaf=.4))
    o.append(join(*d).turn(-13, 0, 0).move(0, -.70, 1.24)); return wear(glow(join(*o), .06))
def boomerang():
    W0, W1 = V(.42, .18, .06), V(.90, .52, .20); h = A([1, .975, .93, .87, .80, .64, .57, .40, .24, .11]); t = np.concatenate([-h, [0], h[::-1]]); cl = [RD1, RD1, RD1, CO, TQ, CO, W1, W1, W1, W1]; cols = cl + cl[::-1]; x = 1.62 * t; z = .60 - 1.12 * (np.sqrt(t * t + .05) - .2236) / .8011; w = .245 * (1 - .14 * np.abs(t)) * np.sqrt(np.clip(1 - (np.clip(np.abs(t) - .90, 0, 1) / .101) ** 2, .02, 1)); c = np.stack([x, 0 * x, z], 1); T = unit(np.gradient(c, axis=0)); S_ = np.cross(np.zeros_like(T) + UP, T)
    P = np.stack([c + S_ * (w * u)[:, None] + UP * hh for u, hh in ((-1, 0), (-.86, .06), (0, .105), (.86, .06), (1, 0))], 1); b = clean(cells(P, A(cols)[:, None], A([.62, .92, 1.06, .92, .62])[None], mat='plain', gloss=.6, sharp=60)); un = clean(cells(P[:, [4, 0]] - UP * .02, A(cols)[:, None] * .72, None, mat='plain', gloss=.6, sharp=60)); g = join(b, un)
    for s_ in (-1, 1): g = join(g, clean(strip([(s_ * .30, .108, .50), (s_ * .52, .108, .345), (s_ * .74, .106, .175)], (0, 0, 1), .018, [W0, W0], 0)))
    o = [g.turn(-8, 0, 0).turn(0, 9, 4).move(0, .13, .03)]; FE0, FE1 = V(.08, .24, .44), V(.16, .44, .72)                                    # its flask: felt round a tin bottle
    q = turned([(0, -.17), (.52, -.17), (.66, -.09), (.70, 0), (.66, .09), (.54, .165), (.32, .20), (0, .21)], [FE0, FE0, LT1, LT1, FE1 * .92, FE1, FE1 * 1.06], 20, gloss=.12); st = starline(20, .50, .02, .44); s1 = clean(rings([(st, 0), (inset(st, .035), .035)], [GOLD, V(1.0, .84, .36)], (.05, V(1.0, .84, .36)), sharp=50, gloss=.4)).turn(-90, 0, 0).move(0, .20, 0); fl = [q, glow(s1, .10)]
    for x0 in (-.37, .37): fl.append(clean(band([(x0, -.05, -.62), (x0 * 1.0, .11, -.54), (x0, .185, -.36), (x0, .205, 0), (x0, .185, .36), (x0, .11, .54), (x0, -.05, .62)], (1, 0, 0), .062, LT0, LT1, .010, edge=.02, n=3, gloss=.4)))
    cp = [brass(lathe([(.10, -.06), (.105, .08), (.155, .085), (.160, .22), (.13, .255), (0, .265)], GOLD, 10, sharp=50, gloss=.95)), clean(tube(line([(.15, .16, .02), (.25, .10, .05), (.24, -.02, .06), (.13, -.02, .02)], 6), .018, GOLD, 3)).paint(MT)]; fl.append(join(*cp).turn(90, 0, 0).move(0, .02, .70)); o.append(join(*fl).turn(0, 30, 0).turn(4, 0, 0).move(0, .09, -.90))
    o += [strap(on_k, [(-104, .46), (0, .30), (104, .46)], n=13), strap(on_k, [(-100, -.84), (0, -.90), (100, -.84)], n=11)]; o.append(clean(band([(0, .03, 1.0), (0, .26, .93), (0, .345, .80), (0, .335, .60), (0, .31, .40), (0, .18, .30), (0, -.03, .24)], (1, 0, 0), .115, LT0, LT1, .012, edge=.025, n=3, gloss=.4))); o.append(brass(dot(.07, GOLD, (0, .350, .62), (0, 1, 0), 8, rise=.5))); return wear(glow(join(*o), .06))
# ---------- the racing driver
BL0, BL1, YE = V(.02, .13, .50), V(.06, .32, .92), V(1.0, .80, .12); CB = V(.10, .105, .12)
def shell(r, c, ear, ang, low, color, trim, w=.05, dots=128, m_=32, hn=11, tn=3, **kw):
    """like helm() of the fox, with fewer triangles: a round shell with a border low(azimuth) and two holes for the ears"""
    from scipy.spatial import ConvexHull
    c = A(c, float); E = [unit(A([s_ * ear[0], ear[1], ear[2]], float)) for s_ in (-1, 1)]; az = np.arange(1441) / 4 - 180; L = ball_(az, low(az), 1.0); d = np.concatenate([[0], np.cumsum(np.linalg.norm(L[1:] - L[:-1], axis=1))]); L = unit(np.stack([np.interp(np.linspace(0, d[-1], m_ + 1), d, L[:, i]) for i in range(3)], 1)); t = np.arange(hn + 1) / hn * 2 * pi; H = []
    for e in E: T = S.frame(e); H.append(e * cos(rad(ang)) + (T[:, 0] * cos(t)[:, None] + T[:, 1] * sin(t)[:, None]) * sin(rad(ang)))
    def inside(q): return (np.degrees(np.arcsin(np.clip(q[:, 1], -1, 1))) > low(np.degrees(np.arctan2(q[:, 0], q[:, 2])))) & np.all([np.degrees(np.arccos(np.clip(q @ e, -1, 1))) > ang * .97 for e in E], 0)
    i = np.arange(dots) + .5; ph = np.arccos(1 - 2 * i / dots); th = pi * (1 + 5 ** .5) * i; F_ = np.stack([cos(th) * sin(ph), cos(ph), sin(th) * sin(ph)], 1); B = np.concatenate([L[:-1]] + [h[:-1] for h in H]); F_ = F_[np.min(np.linalg.norm(F_[:, None] - B[None], axis=2), 1) > .15]; q = np.concatenate([B, F_]); f = ConvexHull(q).simplices; n = np.cross(q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]]); f = np.where((np.sum(n * q[f].mean(1), 1) > 0)[:, None], f, f[:, ::-1]); f = f[inside(unit(q[f].mean(1)))]
    m = Mesh(c + q * r, f, (1, 1, 1), nn=q, **kw); m.c = np.clip(color(m.v, m.nn), 0, 1).astype(F); return [clean(m)] + [clean(tube(c + h * r, w, trim, tn, caps=False, gloss=.3, sharp=89)) for h in (L, *H)]
def racehelm():
    c = A([0, -.06, -.06]); r = 1.13; low = lambda az: (lambda q: mix_(mix_(-13., -40., smooth(152, 104, q)), 31., smooth(88, 64, q)))(np.abs((np.asarray(az, float) + 180) % 360 - 180))
    o = shell(r, c, (.50, .76, -.42), 21, low, lambda v, nn: mix(np.broadcast_to(BL0, v.shape), BL1, smooth(-.8, .5, nn[:, 1])), CB, gloss=.95)
    el = np.linspace(32, 190, 11); P = np.stack([np.stack([x + 0 * el, sin(rad(el)) * rr, cos(rad(el)) * rr], 1) + c for x, rr in ((-.27, r - .012), (-.17, r + .012), (0, r + .022), (.17, r + .012), (.27, r - .012))], 1); o.append(clean(cells(P, A([WH, YE, YE, WH])[None], None, False, mat='plain', gloss=.95, sharp=75)))
    az = np.linspace(-66, 66, 11); E_ = np.linspace(34, 66, 5); vv = lambda e, h: ball_(az, e + 0 * az, r + .10 + .12 * smooth(34, 66, e) + h, c); V0, V1 = V(.03, .05, .11), V(.42, .62, .82); P = np.stack([vv(e, 0) for e in E_]); C = np.stack([mix(np.zeros((11, 3)) + V0, V1, np.clip(.75 * np.exp(-((az - 18 - 14 * i) / 9) ** 2) + .55 * np.exp(-((az + 34 - 10 * i) / 6) ** 2) + .10 * i, 0, 1)) for i in range(5)]); o.append(glow(clean(sheet(P[::-1] if False else P, C, flip=True, gloss=1.0, sharp=85)), .08)); o.append(clean(tube(np.concatenate([vv(34, 0), vv(66, 0)[::-1], vv(34, 0)[:1]]), .030, WH, 3, caps=False, sharp=89, gloss=.5)))
    for s_ in (-1, 1):
        p = ball_(A([66, 76, 90]) * s_, A([48, 34, 12]), A([r + .15, r + .09, r + .04]), c); o.append(clean(band(p, (0, .5, .86), [.13, .10, .09], CB, CB * 2.2, .0, n=3, gloss=.5) if s_ > 0 else band(p[::-1], (0, .5, .86), [.09, .10, .13], CB, CB * 2.2, .0, n=3, gloss=.5))); q = ball_(94 * s_, 6, r + .045, c)[0] if np.ndim(ball_(94 * s_, 6, r, c)) > 1 else ball_(94 * s_, 6, r + .045, c); k = clean(lathe([(.17, -.04), (.165, .03), (.12, .055), (0, .06)], WH, 9, sharp=50, gloss=.95)).paint(STEEL); o.append(aim(k, tuple(q), (s_, .02, 0)))
    f = clean(rcube(.86, .10, .30, .045, 1, YE, gloss=.8)); f.warp(lambda v: np.stack([v[:, 0], v[:, 1] - .30 * (v[:, 0] / .43) ** 2 * .35, v[:, 2] + .16 * (v[:, 0] / .43) ** 2], 1)); f.nn = None; o.append(clean(f).turn(22, 0, 0).move(*(ball_(180, 24, r + .02, c) + A([0, 0, -.06])))); return wear(glow(join(*o), .07))
def checker():
    K0, K1 = V(.07, .07, .09), V(.99, .985, .96); n = 30; a = np.arange(n + 1) / n * 2 * pi; b = rad(np.linspace(-150, 125, 9)); P = []; ck = lambda m, k, o=0: np.where(((np.arange(m)[:, None] + np.arange(k)[None] + o) % 2 == 0)[..., None], K0, K1)
    for i in range(n + 1): w = 1 + .10 * sin(3 * a[i] + 1); f = .045 * cos(b * 3 + a[i] + .8 * sin(a[i] * 2)); x = 1.10 + (.165 * w + f) * cos(b); P.append(np.stack([cos(a[i]) * x, .25 * w * sin(b) + .04 * sin(2 * a[i]) - .05, sin(a[i]) * x], 1))
    j = np.arange(8) // 2; C = np.where((((np.arange(n)[:, None]) + j[None]) % 2 == 0)[..., None], K0, K1); o = [clean(cells(np.stack(P), C, None, True, mat='plain', sharp=85, gloss=.15))]; f0 = rad(-62); kn = clean(blob((.17, .23, .17), K0 * 1.5, (cos(f0) * 1.22, .02, sin(f0) * 1.22), 1, gloss=.2)); o.append(kn)
    for pts, w, m_, k in (([(.60, .50, -.70), (.98, .66, -.98), (1.48, .60, -1.20), (2.02, .76, -1.42), (2.56, .62, -1.70), (3.02, .74, -1.98)], .36, 15, 6), ([(.60, .42, -.66), (1.0, .28, -.86), (1.36, .00, -1.02), (1.62, -.38, -1.12)], .26, 7, 4)):
        p = line(pts, m_ + 1); t = np.linspace(0, 1, m_ + 1); T = unit(np.gradient(p, axis=0)); S_ = unit(np.stack([.10 + 0 * t, 1 + 0 * t, .15 * sin(t * 6)], 1)); S_ = unit(S_ - T * np.sum(S_ * T, 1)[:, None]); N = np.cross(S_, T); xs = np.linspace(-1, 1, k + 1); ww = w * np.interp(t, [0, .14, .34, 1], [.34, .66, .95, 1.05]); Q = world(np.stack([p + S_ * (ww * x)[:, None] + N * (.07 * sin(t * 9 + x * 1.2))[:, None] for x in xs], 1), .57); g = clean(cells(Q, ck(m_, k), .90 + .10 * cos(t * 9)[:, None], True, mat='plain', sharp=85, gloss=.12)); g.leaf += .3; o.append(g.swayby(lambda v: .40 * np.clip((v[:, 0] - .7) / 2.4, 0, 1) ** 1.5))
    return wear(glow(join(*o), .07))
def foil(L, chord, th, cols, bow_y=0.0, bow_z=0.0, n=8):
    """a wing along X: its chord runs along Z (front at +Z), cols = colours along it"""
    s = A([(.50, .0), (.36, .55), (.05, .62), (-.30, .30), (-.50, .06), (-.50, -.04), (-.10, -.28), (.34, -.38)]) * [chord, th]; x = np.linspace(-L, L, len(cols) + 1); q = np.concatenate([s, s[:1]]); P = np.stack([np.stack([x + 0, y + bow_y * (x / L) ** 2, z + bow_z * (x / L) ** 2], 1) for z, y in q]); return clean(cells(P, A([list(c) for c in cols])[None], np.linspace(1.04, 1.04, 9)[:, None] * A([1, 1.03, 1.02, .98, .95, .80, .72, .78, 1])[:, None], True, mat='plain', gloss=.85, sharp=50))
def spoiler():
    o = []; f = np.linspace(-50, 50, 9); z = np.linspace(.34, -1.22, 7); P = np.stack([on_k(f, zz + .16 * np.abs(f / 50) ** 3 * (1 if zz < -.4 else -1), .06) for zz in z]); i, j = np.meshgrid(np.arange(6), np.arange(8), indexing='ij'); o.append(clean(cells(P, np.where(((i + j) % 2 == 0)[..., None], CB, CB * 2.1), None, True, mat='plain', gloss=.8, sharp=80)))
    o += [strap(on_k, [(-104, z_), (0, z_), (104, z_)], .08, V(.62, .04, .06), V(.94, .13, .12), 11, .085) for z_ in (-.02, -.88)]
    for x, y, zz in ((-.56, -.13, .16), (.56, -.13, .16), (-.56, -.13, -1.02), (.56, -.13, -1.02)): o.append(clean(dot(.06, WH, (x, y, zz), (x * .9, 1, 0), 6, .95, .5)).paint(STEEL))
    for s_ in (-1, 1): o.append(clean(pipe([(s_ * .40, -.08, -.42), (s_ * .40, .30, -.50), (s_ * .41, .78, -.66), (s_ * .42, 1.12, -.86)], [.17, .11, .10, .15], 6, 4, CB, CB * 2.4, flat=.34, side=(1, 0, 0), gloss=.8)))
    W = [foil(1.62, .66, .15, [YE, BL1, BL1, WH, WH, BL1, BL1, YE], .05), foil(1.58, .36, .10, [YE, YE, YE, YE], .03).turn(-16, 0, 0).move(0, .31, -.34)]
    ol = A([(-.60, -.24), (-.16, -.30), (.34, -.27), (.45, -.10), (.41, .10), (.24, .27), (-.28, .54), (-.60, .56)]); mi = ol[::-1] * A([-1, 1]); fl = lambda q, *z: clean(rings([(q, z[0])] * (len(z) > 1) + [(q, .045), (q * .88 + q.mean(0) * .12, .055)], [YE] * (len(z) > 1) + [YE, WH], (.055, WH), sharp=40, gloss=.8))
    for s_ in (-1, 1): W.append(join(fl(ol, -.045, 1), fl(mi, 0).turn(0, 180, 0)).turn(0, -90, 0).move(s_ * 1.64, 0, 0))
    o.append(join(*W).turn(20, 0, 0).move(0, 1.24, -.84)); l = glow(clean(rcube(.40, .16, .12, .04, 1, V(1.0, .10, .08), gloss=.9)), .45); o.append(l.move(0, -.02, -1.20))
    for s_ in (-1, 1): e = join(clean(lathe([(.085, .04), (.095, .40), (.130, .42), (.130, .48), (.092, .485)], WH, 8, sharp=50, gloss=.95)).paint(STEEL), clean(lathe([(.094, .47), (0, .40)], DK, 8))); o.append(e.turn(-90, 0, 0).turn(-14, 0, 0).move(s_ * .36, .0, -.92))
    return wear(glow(join(*o), .07))
PROPS = dict(kangaroo_sweatband=sweatband, kangaroo_whistle=whistle, kangaroo_ballnet=ballnet, kangaroo_slouch=slouch, kangaroo_tooth=tooth, kangaroo_boomerang=boomerang, kangaroo_racehelm=racehelm, kangaroo_checker=checker, kangaroo_spoiler=spoiler)
