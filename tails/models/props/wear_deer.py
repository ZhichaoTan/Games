"""Clothes that only the fawn has: the spirit of the forest and the Christmas deer."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wear_fox import *
RC0, RC1, CR0, CR1, MO0, MO1 = V(.60, .05, .05), V(.93, .17, .10), V(.80, .70, .52), V(.99, .95, .84), V(.20, .34, .08), V(.52, .66, .20)
def leaf12(P0, D, U, L, W, c0, c1, bend=.10, fold=.25, seed=0, leaf=.8):
    """many leaves of ten triangles, with a rib and a round belly"""
    q = R(seed); B, D = A(P0, float), unit(A(D, float)); k = len(B); X = unit(np.cross(D, A(U, float))); N = np.cross(X, D); L = (np.zeros(k) + L)[:, None]; W = (np.zeros(k) + W)[:, None]; pt = lambda t, x, h: B + D * L * t + X * W * x + N * (L * h); v = np.stack([pt(0, 0, 0), pt(.28, -.85, fold * .3), pt(.30, 0, bend * .7), pt(.28, .85, fold * .3), pt(.62, -.86, fold * .25), pt(.64, 0, bend), pt(.62, .86, fold * .25), pt(1, 0, bend * .1)], 1).reshape(-1, 3); T = ((0, 2, 1), (0, 3, 2), (1, 2, 5), (1, 5, 4), (2, 3, 6), (2, 6, 5), (4, 5, 7), (5, 6, 7)); f = np.concatenate([np.arange(k)[:, None] * 8 + A(t) for t in T]); c0, c1 = np.zeros((k, 3)) + A(c0), np.zeros((k, 3)) + A(c1); m_ = (c0 + c1) / 2; g = q.uniform(.90, 1.08, (k, 1, 1)); C = np.stack([c0 * .8, m_ * .92, c0 * 1.35, m_, c1 * .94, m_ * 1.30, c1 * 1.02, c1], 1) * g; o = Mesh(v, f, np.clip(C, 0, 1).reshape(-1, 3), leaf=leaf, sharp=80, gloss=.15); a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; o.f = f if np.sum(np.cross(b - a, c - a) * np.repeat(N[None], 8, 0).reshape(-1, 3)) > 0 else f[:, ::-1]; return o
# ---------- the spirit of the forest
def toadstool(r, h, at, n=(0, 1, 0), red=True, seg=12, spots=6, seed=0, glow=.0):
    """a small mushroom that grows out of something"""
    q = R(seed); c0, c1 = (RC0, RC1) if red else (V(.56, .34, .16), V(.92, .66, .36)); st = clean(pipe([(0, -.03, 0), (.03 * h, h * .5, 0), (0, h, 0)], [r * .30, r * .22, r * .24], 6, 4, CR0, CR1)); cp = clean(lathe([(r * .20, h * .92), (r * .97, h * .90), (r, h * .95), (r * .84, h + r * .38), (r * .48, h + r * .66), (0, h + r * .76)], c1, seg, sharp=60, gloss=.55)); cp.paint(lambda v, nn: np.where((v[:, 1:2] < h * .925), CR0, mix(np.broadcast_to(c0, v.shape), c1, smooth(-.1, .7, nn[:, 1])))); o = [st, cp]
    for i in range(spots): t = i * 2.4 + q.uniform(-.3, .3); f = .35 + .45 * (i / max(1, spots)); x = r * sin(f * 1.5); y = h + r * (.76 * cos(f * 1.45) + .02); nn = A([sin(t) * x, y - h + .3 * r, cos(t) * x]); o.append(clean(dot(r * q.uniform(.13, .20), CR1, (sin(t) * x * .97, y, cos(t) * x * .97), nn, 6, .2, .4)))
    m = join(*o); m.glow += glow; return aim(m, at, n, q.uniform(0, 360))
def mushroom():
    n = 26; q = R(5); pr = [(1.17, .83), (1.24, .87), (1.255, .97), (1.17, 1.22), (.98, 1.48), (.70, 1.69), (.36, 1.81), (0, 1.84)]; cap = clean(lathe(pr, RC1, n, sharp=75, gloss=.60)); wob = lambda v: v * V(1, 1, 1) + np.stack([v[:, 0] * 0, .035 * cos(2 * np.arctan2(v[:, 2], v[:, 0]) + .6) * smooth(.5, 1.2, np.hypot(v[:, 0], v[:, 2])) + .02 * cos(3 * np.arctan2(v[:, 2], v[:, 0])), v[:, 0] * 0], 1); cap.paint(lambda v, nn: mix(mix(np.broadcast_to(RC0, v.shape), RC1, smooth(.86, 1.15, v[:, 1])), V(.98, .30, .16), smooth(1.45, 1.85, v[:, 1]) * .7)); g = np.arange(53) / 52 * 2 * pi; gz = np.arange(53) % 2
    gl = clean(sheet(np.stack([np.stack([cos(g) * r, y + d * gz, sin(g) * r], 1) for r, y, d in ((.46, .985, .0), (.80, 1.0, -.07), (1.205, .875, -.012))]), np.stack([np.where(gz[:, None] == 1, CR1, CR0 * .72) * k for k in (.82, .94, 1.0)]), sharp=30)); o = [cap, gl]
    st = clean(lathe([(.62, .70), (.60, .80), (.50, .88), (.47, 1.0)], CR1, 18, sharp=80)).paint(lambda v, nn: mix(np.broadcast_to(CR0, v.shape), CR1, .5 + .5 * sin(np.arctan2(v[:, 2], v[:, 0]) * 14))); o.append(st)
    pa = A(pr[1:]); ga = np.arctan2(pa[:, 1] - .80, pa[:, 0]); gr = np.hypot(pa[:, 0], pa[:, 1] - .80)
    for az, el, r in ((40, 72, .23), (150, 58, .19), (262, 62, .22), (330, 40, .21), (95, 36, .24), (205, 37, .23), (18, 22, .15), (62, 13, .14), (128, 14, .17), (170, 17, .13), (238, 16, .19), (290, 20, .17), (352, 12, .12), (265, 38, .11)):    # warts that lie close on the cap
        k = 9; c = ball_(az, el, 1.0); T = S.frame(c); t = np.arange(k) / k * 2 * pi; P = []
        for f, h in ((1.0, -.006), (.82, .035), (0, .052)): w = r * f * (1 + .10 * cos(3 * t + az) * (f == 1)); d = unit(c + (T[:, 0] * (cos(t) * w)[:, None] + T[:, 1] * (sin(t) * w)[:, None]) / 1.15); e = np.arcsin(d[:, 1]); q = A([0, .80, 0]) + d * (np.interp(e, ga, gr) + h)[:, None]; P.append(np.concatenate([q, q[:1]]))
        o.append(clean(sheet(np.stack(P), A([CR0, CR1, CR1])[:, None] * np.ones((1, k + 1, 1)), flip=True, sharp=80, gloss=.2)))
    m = join(*o).warp(wob); a = np.arange(26) / 26 * 2 * pi; e = np.stack([cos(a), a * 0, sin(a)], 1); mo = leaf12(e * .54 + UP * .76, e + A([0, .10, 0]) + q.normal(size=(26, 3)) * .25, np.zeros((26, 3)) + UP, q.uniform(.24, .34, 26), .10, MO0, MO1, seed=2); o = [m, mo, toadstool(.17, .26, (.60, .74, .52), (.45, 1, .55), True, 10, 4, 1), toadstool(.13, .20, (.40, .74, .70), (.2, 1, .7), False, 9, 0, 2)]; m = join(*o); m.glow += .07; return wear(m.turn(-5, 0, 6))
OAK = [(V(.55, .22, .06), V(.93, .52, .12)), (V(.36, .40, .10), V(.78, .74, .20)), (V(.56, .12, .06), V(.90, .28, .12))]
def oakleaf(path, w, c, up, seed=0, n=10): lob = lambda t: sin(pi * np.clip(t, 0, 1) ** .72) ** .7 * (.80 + .30 * np.cos(np.asarray(t) * 2 * pi * 3.0 + 2.6)); return blade(path, w, c[0], c[1], up, .22, lob, n, seed=seed)
def acorn(r, at, n, tilt=0):
    nut = clean(lathe([(0, -1.50 * r), (.10 * r, -1.44 * r), (.52 * r, -1.18 * r), (.84 * r, -.66 * r), (.88 * r, -.05 * r), (.80 * r, .1 * r)], V(.80, .46, .15), 11, sharp=80, gloss=.85)).paint(lambda v, nn: mix(np.broadcast_to(V(.56, .27, .08), v.shape), V(.93, .62, .26), smooth(-.5, .6, nn[:, 0] * .5 + nn[:, 1] * .4 + nn[:, 2] * .6))); k = 12; a = np.arange(k + 1) / k * 2 * pi; P = [np.stack([cos(a) * x * r, a * 0 + y * r, sin(a) * x * r], 1) for x, y in ((.84, -.10), (1.06, -.06), (1.08, .16), (.88, .44), (.50, .64), (.0, .70))]; C = np.where(((np.arange(5)[:, None] + np.arange(k)[None]) % 2 == 0)[..., None], V(.52, .34, .17), V(.33, .20, .10)); cap = clean(cells(P, C, None, mat='plain', sharp=60)); st = clean(tube([(0, .6 * r, 0), (.04 * r, .9 * r, 0), (0, 1.15 * r, 0)], .11 * r, V(.40, .26, .12), 5)); m = join(nut, cap, st); m.glow += .05; m.turn(tilt, 0, 0); return m.turn(0, n, 0).move(*at)
def acorns():
    t = np.arange(37) / 36 * 2 * pi; o = [cord(np.stack([cos(t) * 1.08, .025 * sin(5 * t), sin(t) * 1.08], 1), .060, 5, 2.0)]; at = lambda d, r=1.16, y=0: A([sin(rad(d)) * r, y, cos(rad(d)) * r])
    for d, r, y in ((0, .26, -.36), (30, .20, -.27), (-30, .20, -.27), (62, .17, -.23), (-62, .17, -.23), (122, .15, -.20), (-122, .15, -.20)): o.append(acorn(r, at(d, 1.24 if abs(d) < 40 else 1.20, y), d, -8))
    for i, (d, s2, l) in enumerate(((14, 1, .46), (-14, -1, .46), (46, 1, .42), (-46, -1, .42), (90, 1, .40), (-90, -1, .40), (160, 1, .44), (-160, -1, .44))):
        p = at(d, 1.12, .02); e = at(d, 1, 0); T = A([cos(rad(d)), 0, -sin(rad(d))]) * s2; q = [p, p + e * .13 + T * l * .5 + UP * (.10 if i % 4 < 2 else -.06), p + e * .10 + T * l + UP * (.10 if i % 4 < 2 else -.22)]; o.append(oakleaf(q, .155, OAK[i // 2 % 3], e + UP * .2, i))
    for d in (76, -76, 180, 106, -106): o.append(clean(blob(.075, V(.86, .10, .09), tuple(at(d, 1.17, .04)), 1, gloss=.9)))
    m = join(*o); m.glow += .06; return wear(m)
def leafcloak():
    q = R(8); G, P, uu, vv = drape(.56, -1.40, (62, 80), r=1.09, nc=12, nr=7, folds=7, amp=.03); sw = lambda v: .30 * np.clip((.35 - v[:, 2]) / 1.9, 0, 1) ** 2; o = [clean(cells(P, V(.24, .42, .11), None, True, mat='plain', sharp=80))]; COL = [(V(.10, .32, .10), V(.26, .52, .14)), (V(.14, .38, .10), V(.36, .60, .16)), (V(.22, .46, .10), V(.54, .70, .18)), (V(.46, .54, .10), V(.86, .74, .18)), (V(.66, .42, .06), V(.98, .62, .14)), (V(.62, .20, .05), V(.95, .38, .12))]
    for i in range(6)[::-1]:
        v0 = -.02 + i * .158; k = 8 + (i % 2); u = np.linspace(-1, 1, k) * (.93 if i % 2 else 1.0) + q.uniform(-.03, .03, k); w = np.full(k, v0); B = G(u, w, .02 + .015 * (6 - i)); D = G(u, w + .05, .025 + .015 * (6 - i)) - B; U = np.stack([B[:, 0], B[:, 1] + 1, 0 * w], 1); D = unit(D) + unit(U) * .02 + np.stack([q.uniform(-.14, .14, k), 0 * w, 0 * w], 1); o.append(leaf12(B, D, U, .56, .225, *COL[i], seed=i))
    for i, (z, k, L, tl) in enumerate(((.58, 11, .66, .22), (.50, 10, .50, -.20))):                                                      # a high collar of standing leaves
        f = rad(np.linspace(-66, 66, k) * (1 if i == 0 else .94)); B = np.stack([sin(f) * 1.10, -1 + cos(f) * 1.10, f * 0 + z], 1); e = np.stack([sin(f), cos(f), f * 0], 1); D = e + A([0, .15, tl]); l = L * (.72 + .28 * cos(f)); o.append(leaf12(B, D, np.zeros((k, 3)) + A([0, .3, -1]), l, .185, COL[i][0], COL[2 + i][1], seed=20 + i)); 
    g = arc(-68, 68, 13, 1.13, .55); g[:, 1] += .02 * np.cos(np.arange(13) * 2); o.append(cord(g, .055, 5, 1.6)); m = join(*o).swayby(sw)
    late = [toadstool(.20, .30, (.10, .06, -.12), (.15, 1, -.25), True, 11, 5, 3), toadstool(.14, .22, (-.20, .05, .02), (-.35, 1, -.2), True, 9, 4, 4), toadstool(.12, .17, (.33, -.01, -.30), (.5, 1, -.3), False, 9, 0, 5)]
    for i, (x, z) in enumerate(((-.42, -.34), (.52, .12), (-.10, -.52), (-.62, .20))): c = A([x, -1 + np.sqrt(1.20 ** 2 - x * x), z]); nn = A([x, 1, -.35]); late += [petals(c, nn, .135, 5, 22, .42, V(.84, .88, .98), V(.99, .99, 1.0), phase=i, fold=.1), dot(.040, V(1.0, .80, .22), c + unit(nn) * .025, nn, 5, rise=.7)]
    m = join(m, *late); m.glow += .08; return wear(m)
def sqrt_(r, x): return float(np.sqrt(max(r * r - x * x, 0)))
# ---------- the Christmas deer
LAMP = [V(.98, .10, .08), V(1.0, .68, .06), V(.06, .72, .22), V(.08, .40, .98), V(.96, .16, .55)]
def antlers():
    BR0, BR1 = V(.42, .26, .15), V(.86, .68, .46); o, hal = [], []; k = 0
    for s_ in (-1, 1):
        main = line([(.34, .74, -.02), (.46, 1.10, -.10), (.74, 1.48, -.22), (.98, 1.90, -.20), (1.00, 2.34, -.02)], 11); T = [(main, [.150, .135, .125, .120, .115, .110, .105, .098, .085, .066, .040]), (line([main[3], (.50, 1.52, .22), (.52, 1.82, .42)], 6), [.100, .092, .080, .066, .050, .030]), (line([main[5], (.96, 1.52, -.42), (1.28, 1.80, -.50)], 6), [.098, .088, .076, .062, .046, .028]), (line([main[7], (1.24, 2.00, .02), (1.42, 2.26, .10)], 5), [.086, .074, .060, .044, .026])]
        for p, r in T: m = clean(tube(p * V(s_, 1, 1), A(r), BR1, 7, sharp=85, gloss=.12)); m.paint(lambda v, nn: mix(np.broadcast_to(BR0, v.shape), BR1, np.clip(smooth(.75, 1.9, v[:, 1]) * .75 + .30 * smooth(-.4, .8, nn[:, 1]) + .15 * (fbm(v * 7, 2, 3) - .5), 0, 1))); o.append(m)
        o.append(clean(blob((.205, .10, .20), BR0, (s_ * .335, .80, -.01), 1, .15, 4, 3)))
        t = np.linspace(.12, .90, 24); mi = A([np.interp(t * 10, np.arange(11), main[:, i]) for i in range(3)]).T; rr = np.interp(t * 10, np.arange(11), T[0][1]) + .022; ph = t * 24; W = mi + np.stack([cos(ph), sin(ph) * .35, sin(ph)], 1) * rr[:, None]; o.append(clean(tube(W * V(s_, 1, 1), .020, V(.08, .30, .14), 3, caps=False)))
        pt = [(W[j], unit(W[j] - mi[j]) + A([.2, -.1, .0])) for j in (2, 6, 10, 14, 18, 22)] + [(p[-2] - A([0, .05, 0]), A([.3, -1, .1])) for p, _ in T[1:]]
        for p, d in pt:
            c = LAMP[k % 5]; k += 1; q = A(p) * V(s_, 1, 1); d = unit(A(d) * V(s_, 1, 1) + A([0, -.35, 0])); b = clean(lathe([(.0, .02), (.05, .02), (.05, .075), (.080, .12), (.088, .18), (.055, .27), (0, .31)], c, 7, sharp=60, gloss=.9)); b.solid(); g = b.v[:, 1] > .09; b.c = np.where(g[:, None], np.clip(c * (.92 + .5 * smooth(.30, .12, b.v[:, 1])[:, None]) + .06, 0, 1), V(.10, .32, .16)).astype(F); b.glow = np.where(g, .62, 0).astype(F); o.append(aim(b.scale(1.18), q, d)); w = q + d * .18; hal.append((*[round(float(x), 3) for x in w], .55, tuple(round(float(x), 2) for x in lin(c))))
    HL = (V(.06, .30, .12), V(.18, .52, .20)); a = [(.0, .86, .54), (-.0, .92, .40)]                                                                                      # a sprig of holly between them
    lob = lambda t: sin(pi * np.clip(t, 0, 1) ** .8) ** .75 * (.82 + .28 * np.cos(np.asarray(t) * 2 * pi * 3 + 3.0))
    for x, z, y in ((-.36, .36, .06), (.36, .36, .06), (.02, .64, -.10), (-.24, -.30, .10), (.24, -.30, .10)): o.append(blade([(0, .90, .30), (x * .55, .97 + y * .6, .30 + (z - .30) * .5 + (.12 if z > .5 else 0)), (x, .93 + y, z + .12)], .125, *HL, up=(0, 1, .25), fold=.22, prof=lob, n=9, gloss=.5))
    for x, y, z in ((-.07, 1.00, .36), (.08, .99, .38), (.0, 1.03, .27)): o.append(clean(blob(.088, V(.90, .08, .08), (x, y, z), 1, gloss=.95)))
    m = join(*o); m.glow += .05; return wear(m, halo=hal)
def rednose():
    m = clean(blob(.385, V(.95, .08, .07), (0, 0, 0), 2, gloss=1.0)); m.paint(lambda v, nn: mix(mix(np.broadcast_to(V(.70, .02, .04), v.shape), V(1.0, .13, .09), smooth(-.8, .2, nn[:, 1])), V(1.0, .42, .30), smooth(.55, 1.0, nn @ unit(A([.25, .6, .75]))) * .7)); m.glow += .62; h = clean(dot(.085, V(1, .96, .92), tuple(unit(A([.42, .62, .70])) * .378), (.42, .62, .70), 9, 1.0, .12)); h.glow += .8; m = join(m, h).move(0, -1.2, 1.6); return wear(m, two=0, halo=[(0, -1.2, 1.75, 1.6, (1.0, .10, .06))])
def harness():
    L0, L1 = V(.44, .05, .06), V(.84, .13, .12); n = 32; o = [turned([(1.0, -.155), (1.075, -.155), (1.100, -.12), (1.105, -.085), (1.105, .085), (1.100, .12), (1.075, .155), (1.0, .155)], [L0, GOLD * .9, GOLD, L1, GOLD, GOLD * .9, L0], n, gloss=.45, sharp=80)]; mt = metal(GOLD, .72); at = lambda d, r, y=0: A([sin(rad(d)) * r, y, cos(rad(d)) * r])
    def sleigh(r):
        b = turned([(0, -r), (.66 * r, -.75 * r), (r, -.12 * r), (r * 1.08, -.06 * r), (r * 1.08, .06 * r), (r, .12 * r), (.66 * r, .75 * r), (0, r)], [GOLD] * 7, 10, gloss=.95); b = b.paint(mt); b.glow += .13; b.turn(90, 0, 0); DK = V(.20, .09, .04)
        for tt in (-45,): q = rad(np.linspace(-46, 46, 5)); Q = np.stack([sin(q) * r * 1.0, q * 0, cos(q) * r * 1.02], 1); w = A([0, .11 * r, 0]); b = join(b, clean(sheet(np.stack([Q - w, Q + w], 1), DK, flip=True))); b = join(b, *[dot(.20 * r, DK, (x, 0, sqrt_(1.03 * r, x)), (x, 0, 1.1 * r), 6, rise=.02) for x in (-.72 * r, .72 * r)])
        return b
    for i, d in enumerate((0, 27, 52, 77, 103, 130, 156, 180)):
        for s_ in ((1,) if d in (0, 180) else (-1, 1)): r = .20 if d else .30; o.append(sleigh(r).turn(0, d * s_, 0).move(*at(d * s_, 1.17 if d else 1.26, -.03 if d else -.34)))
    HL = (V(.06, .30, .12), V(.18, .54, .20)); lob = lambda t: sin(pi * np.clip(t, 0, 1) ** .8) ** .75 * (.82 + .28 * np.cos(np.asarray(t) * 2 * pi * 3 + 3.0))
    for s_ in (-1, 1): o.append(blade([(0, .02, 1.16), (s_ * .26, .14, 1.26), (s_ * .52, .10, 1.12)], .135, *HL, up=(0, .3, 1), fold=.22, prof=lob, n=9, gloss=.5))
    o += [clean(blob(.085, V(.92, .10, .10), p, 1, gloss=.95)) for p in ((-.08, .06, 1.24), (.08, .05, 1.25), (0, .17, 1.22))]; m = join(*o); m.glow += .06; return wear(m)
def parcel(w, h, d, c, rb, bow=.26, pat=0, seed=0):
    """a present in paper with a satin ribbon and a bow; stands on y = 0"""
    c, rb = V(*c), V(*rb); b = clean(rcube(w, h, d, .035, 1, c, gloss=.35)); b.paint(lambda v, nn: mix(np.broadcast_to(c * .72, v.shape), c, smooth(-.6, .7, nn[:, 1] - nn[:, 2] * .35))); o = [b]; e = .012; W = .075 if w > .6 else .055
    for ax in (0, 1):
        a, l = (w, d) if ax else (d, w); p = A([(-l / 2 - e, .0), (-l / 2 - e, h + e), (l / 2 + e, h + e), (l / 2 + e, 0)]); P = [[(x, y, s_ * W) if ax == 0 else (s_ * W, y, x) for s_ in (-1, 1)] for x, y in p]; o.append(clean(sheet(P, rb, sharp=30, gloss=.5, flip=ax == 1)))
    if pat:                                                                              # dots on the paper
        q = R(seed)
        for x, y in ((-.30, .72), (.30, .75), (-.32, .26), (.32, .24), (-.36, .5)): o += [dot(.045, np.clip(c + .32, 0, 1), (x * w * 1.05, y * h, z * (d / 2 + .003)), (0, 0, z), 6, .3, .06) for z in (-1,)]; o += [dot(.045, np.clip(c + .32, 0, 1), (x_ * (w / 2 + .003), y * h, x * d), (x_, 0, 0), 6, .3, .06) for x_ in (-1, 1)]
    b = bow_(bow, bow * .85, bow * .42, 8, rb * .72, np.clip(rb * 1.12, 0, 1), small=0, kn=bow * .20).turn(-18, 0, 0).move(0, h + bow * .22, 0); o.append(b); return join(*o)
def gifts():
    RE, GN, IV, BU, GD = (.88, .12, .12), (.10, .46, .24), (.96, .92, .82), (.20, .46, .80), (1.0, .74, .22); o = []
    o += [parcel(.98, .56, .70, RE, GD, .01, 1, 1).turn(0, 4, 0).move(0, .02, -.36), parcel(.62, .44, .54, GN, IV, .27, 1, 2).turn(0, -14, 0).move(-.12, .585, -.36), parcel(.36, .34, .36, BU, IV, .19).turn(0, 28, 0).turn(0, 0, -5).move(.35, .59, -.42), parcel(.34, .26, .34, IV, RE, .18).turn(0, 14, 0).move(-.13, 1.03, -.35) if 0 else parcel(.01, .01, .01, IV, RE, .01).scale(.01).move(0, .3, -.36)]
    p = line([(.36, .50, .02), (.40, .95, .06), (.44, 1.32, .08), (.38, 1.50, .02), (.24, 1.52, -.06), (.18, 1.40, -.10)], 13); n = 7; T = tube(p, .058, V(1, 1, 1), n, sharp=85, gloss=.7); C = np.where((((np.repeat(np.arange(12), n) * 2 + np.tile(np.arange(n), 12)) // 3) % 2 == 0)[:, None], V(.93, .10, .12), V(.99, .98, .95)); q = np.stack([np.stack([T.v[i * (n + 1):(i + 1) * (n + 1)] for i in range(13)])])[0]; cane = clean(cells(q, C.reshape(12, n, 3), None, True, mat='plain', gloss=.7, sharp=85)); o.append(cane)
    o.append(clean(rcube(1.16, .09, .92, .035, 1, V(.52, .32, .16), gloss=.3)).move(0, -.03, -.36)); L0, L1 = V(.44, .05, .06), V(.84, .13, .12); o += [girth(z, .080, L0, L1, r=1.05) for z in (.0, -.72)]
    m = join(*o); m.glow += .07; return wear(m)
PROPS = dict(deer_mushroom=mushroom, deer_acorns=acorns, deer_leafcloak=leafcloak, deer_antlers=antlers, deer_rednose=rednose, deer_harness=harness, deer_gifts=gifts)
