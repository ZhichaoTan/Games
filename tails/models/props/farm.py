"""Spring farm: blossom trees, hay, fences, a red barn, a windmill."""
from propkit import *
R = np.random.default_rng
WOOD = (.60, .43, .29); WOOD2 = (.70, .53, .37); DARKW = (.40, .28, .20); GREY = (.62, .60, .57); HAY = (.86, .70, .36); RED = (.68, .20, .15); WHITE = (.93, .90, .84); GREEN1 = (.22, .36, .10); GREEN2 = (.55, .68, .22)
def trunk(h, r, seed=1, lean=.3, branches=3, c=(.44, .33, .25), top=.45, spread=1.2, n=9):
    q = R(seed); p = np.array([[0, -.15, 0], [q.normal() * .04, h * .3, q.normal() * .04], [lean * .5, h * .62, q.normal() * .1], [lean, h, q.normal() * .15]]); m = [tube(p, [r * 1.35, r * .92, r * .72, r * top], c, n, 'bark')]
    for k in range(5): a = k / 5 * 6.28 + q.uniform(-.3, .3); m.append(tube([[np.cos(a) * r * .5, .16, np.sin(a) * r * .5], [np.cos(a) * r * 1.5, .02, np.sin(a) * r * 1.5], [np.cos(a) * r * 2.2, -.08, np.sin(a) * r * 2.2]], [r * .55, r * .40, r * .1], c, 6, 'bark', caps=False))
    for k in range(branches): a = k / branches * 6.28 + q.uniform(-.4, .4); b = p[2] + (p[3] - p[2]) * q.uniform(-.2, .6); e = b + np.array([np.cos(a) * spread, h * q.uniform(.28, .42), np.sin(a) * spread]); m.append(tube([b, (b + e) / 2 + [0, -.08, 0], e], [r * .5, r * .36, r * .15], c, 6, 'bark', caps=False))
    return join(*m).rough(.03, 2.2, seed), p[3]
def tree(seed, h, r, lumps, count, size, cin, cout, cell='broad', far=.30, sway=.55, bark=(.44, .33, .25), lean=.25, extra=None):
    def f():
        t, top = trunk(h, r, seed, lean, c=bark); L = [((top[0] + x, top[1] + y, z), rr) for x, y, z, rr in lumps]; hi = top[1] + max(y + (rr if np.ndim(rr) == 0 else rr[1]) for _, y, _, rr in lumps); lo = top[1] - 1; sw = lambda m: m.swayby(lambda v: sway * np.clip((v[:, 1] - lo) / (hi - lo), 0, 1) ** 1.2); c = sw(crown(L, count, size, cin, cout, seed, cell)); g = sw(crown(L, int(count * far), size * 1.6, cin, cout, seed + 1, cell)); tt = t.swayby(lambda v: sway * np.clip((v[:, 1] - lo) / (hi - lo), 0, 1) ** 1.2); a = [tt, c] + ([extra(L)] if extra else []); return dict(mesh=join(*a), far=join(tube([[0, 0, 0], [lean * .5, h * .6, 0], [lean, h + .6, 0]], [r * 1.1, r * .8, r * .4], bark, 5, 'bark', caps=False), g), meta=dict(leafy=1, aofar=3.0))
    return f
PINK_IN, PINK_OUT = (.74, .42, .50), (.99, .83, .86)
def petals(L):
    q = R(5); out = []; n = 60; a = q.uniform(0, 6.28, n); d = np.sqrt(q.uniform(0, 1, n)) * 2.6; P = np.stack([np.cos(a) * d, np.full(n, .03), np.sin(a) * d], 1); return leaves(P, np.stack([q.normal(size=n) * .2, np.ones(n), q.normal(size=n) * .2], 1), .17, np.array([(.98, .82, .86)] * n), 3, sway=0)
def fence(posts=2, w=3.8, h=1.05, c=WHITE, seed=0):
    def f():
        q = R(seed); m = []
        for i in range(posts): x = -w / 2 + .12 + (w - .24) * i / (posts - 1); m += [box(.20, h, .20, c, .035, 'wood', (x, 0, 0)).turn(0, q.uniform(-4, 4), q.uniform(-1.5, 1.5)), box(.26, .07, .26, tuple(np.array(c) * .96), .03, 'wood', (x, h - .01, 0))]
        for y in (.30, .66): m.append(box(w, .15, .07, c, .025, 'wood', (0, y, -.09)).turn(0, 0, q.uniform(-.7, .7)))
        return join(*m).rough(.012, 1.8, seed).vary(.06, 3, seed)
    return f
def straws(P, N, L, seed=0, c=HAY, w=.02):
    """loose straws sticking out: thin leaves"""
    q = R(seed); n = len(P); return leaves(P, np.cross(N + 1e-3, q.normal(size=(n, 3))), L * q.uniform(.6, 1.3, n), np.array(c) * q.uniform(.82, 1.18, (n, 1)), seed, fold=.1, aspect=L / w, sway=.05)
def roundbale(r=.85, w=1.25, axis='x'):
    n = 26; pr = [(0, -w / 2), (r * .35, -w / 2 - .015), (r * .72, -w / 2), (r * .93, -w / 2 + .02), (r, -w / 2 + .10), (r * 1.01, 0), (r, w / 2 - .10), (r * .93, w / 2 - .02), (r * .72, w / 2), (r * .35, w / 2 + .015), (0, w / 2)]; m = lathe(pr, HAY, n, 'straw', sharp=60)
    def col(v, nn): d = np.sqrt(v[:, 0] ** 2 + v[:, 2] ** 2) / r; side = np.abs(v[:, 1]) > w / 2 - .06; sp = .5 + .5 * np.sin(d * 34 + np.arctan2(v[:, 0], v[:, 2])); return np.where(side[:, None], V(.93, .78, .44) * (.80 + .26 * sp)[:, None], V(.84, .67, .34) * (.92 + .16 * vnoise(v * 5))[:, None])
    m = m.paint(col); q = R(3); k = 150; a = q.uniform(0, 6.28, k); y = q.uniform(-w / 2, w / 2, k); P = np.stack([np.cos(a) * r * 1.0, y, np.sin(a) * r * 1.0], 1); N = np.stack([np.cos(a), q.normal(size=k) * .3, np.sin(a)], 1); s1 = straws(P, N, .24, 1); d = np.sqrt(q.uniform(0, 1, 70)) * r; a = q.uniform(0, 6.28, 70); sd = q.choice([-1, 1], 70); s2 = straws(np.stack([np.cos(a) * d, sd * (w / 2 + .01), np.sin(a) * d], 1), np.stack([a * 0, sd, a * 0], 1), .20, 2, (.95, .80, .47)); net = [tube([[np.cos(t) * r * 1.012, y0, np.sin(t) * r * 1.012] for t in np.linspace(0, 2 * np.pi, 25)], .013, (.80, .30, .22), 4, 'cloth', caps=False) for y0 in (-w * .26, w * .26)]
    o = join(m, s1, s2, *net); return o.turn(0, 0, 90) if axis == 'x' else o.turn(90, 0, 0)
def squarebales():
    q = R(8); out = []
    def bale(x, y, z, ry): 
        b = box(1.15, .56, .62, HAY, .07, 'straw', grain='x', sharp=70).rough(.02, 3, int(x * 10 + y * 7)).vary(.10, 3); k = 60; P = np.stack([q.uniform(-.57, .57, k), q.uniform(0, .56, k), q.choice([-.31, .31], k)], 1); t = 34; P2 = np.stack([q.uniform(-.57, .57, t), np.full(t, .56), q.uniform(-.31, .31, t)], 1); s = straws(np.concatenate([P, P2]), np.concatenate([np.sign(P * V(0, 0, 1)), np.zeros((t, 3)) + V(0, 1, 0)]), .20, int(x * 9 + y * 5) + 3); ropes = [box(.03, .58, .64, (.78, .28, .20), .01, 'cloth', (dx, -.01, 0)) for dx in (-.32, .32)]; return join(b, s, *ropes).turn(0, ry, 0).move(x, y, z)
    return join(bale(-.42, 0, 0, 6), bale(.55, 0, .12, -9), bale(.05, .56, .03, 14))
def rock(seed, r=(.62, .50, .52), c=(.60, .58, .55), moss=True):
    def f():
        m = blob(r, c, (0, r[1] * .62, 0), 3, .24, 1.25, seed, mat='stone', sharp=50); m.v[:, 1] = np.maximum(m.v[:, 1], -.04); m = m.vary(.12, 2, seed)
        if moss: t = smooth(.45, .85, m.solid().nn[:, 1] + (fbm(m.v * 4, 3, seed) - .5) * .9); m.c = mix(m.c, V(.42, .52, .18), t * .85); q = R(seed); i = np.where((t > .6))[0]; i = q.choice(i, min(len(i), 60), replace=len(i) < 60) if len(i) else i; m = join(m, leaves(m.v[i], m.nn[i], .10, np.array([(.50, .62, .22)] * len(i)) * q.uniform(.8, 1.2, (len(i), 1)), seed, puff=(0, -1, 0), sway=0)) if len(i) else m
        return m
    return f
def stump():
    t = lathe([(.56, -.05), (.46, .10), (.42, .40), (.43, .56), (.40, .60), (0, .60)], (.46, .34, .25), 14, 'bark', sharp=50).rough(.05, 2.4, 4); top = t.v[:, 1] > .575
    t.solid(); d = np.sqrt(t.v[:, 0] ** 2 + t.v[:, 2] ** 2); cap = lathe([(.405, .601), (.30, .603), (.20, .603), (.10, .603), (0, .604)], (.80, .64, .44), 14, 'wood'); cap = cap.paint(lambda v, n: V(.84, .68, .47) * (.84 + .16 * np.sin(np.sqrt(v[:, 0] ** 2 + v[:, 2] ** 2) * 70))[:, None]); roots = [tube([[np.cos(a) * .36, .14, np.sin(a) * .36], [np.cos(a) * .66, .03, np.sin(a) * .66], [np.cos(a) * .86, -.06, np.sin(a) * .86]], [.17, .11, .03], (.44, .32, .24), 6, 'bark', caps=False) for a in (.4, 1.9, 3.3, 4.9)]; sh = [mushroom(.13, .11, 11, (.93, .80, .62)).move(.40, .22, -.26), mushroom(.10, .09, 12, (.93, .80, .62)).move(.30, .16, -.40)]; return join(t, cap, *roots, *sh)
def mushroom(h=.4, r=.24, seed=0, cap=(.80, .20, .14), spots=False):
    st = lathe([(r * .36, -.02), (r * .30, h * .3), (r * .26, h * .8), (0, h * .82)], (.95, .90, .80), 9); c = lathe([(0, h * .70), (r * .7, h * .68), (r, h * .74), (r * .97, h * .86), (r * .74, h * 1.05), (r * .38, h * 1.17), (0, h * 1.20)], cap, 13, gloss=.25); o = [st, c]
    if spots:
        for a, k in ((.3, .62), (1.6, .45), (2.7, .70), (4.0, .5), (5.2, .68), (0, .02)): y = h * (1.19 - .30 * k * k); o.append(blob((r * .15, r * .06, r * .15), (.97, .94, .88), (np.cos(a) * r * k, y, np.sin(a) * r * k), 0))
    return join(*o).turn(R(seed).normal() * 6, 0, R(seed + 1).normal() * 6)
def crate():
    c = WOOD2; m = [box(.92, .10, .62, c, .02, 'wood', (0, .02, 0))]
    for y in (.12, .30, .48): m += [box(.96, .14, .05, c, .018, 'wood', (0, y, z)) for z in (-.32, .32)] + [box(.05, .14, .62, c, .018, 'wood', (x, y, 0)) for x in (-.46, .46)]
    m += [box(.07, .60, .07, DARKW, .015, 'wood', (x, .03, z)) for x in (-.42, .42) for z in (-.27, .27)]; q = R(2)
    for i in range(11): a, b = q.uniform(-.34, .34), q.uniform(-.20, .20); m.append(blob(.135, [(.80, .17, .13), (.86, .30, .14), (.74, .66, .20)][i % 3], (a, .56 + q.uniform(0, .06), b), 1, gloss=.45))
    return join(*m).vary(.06, 3)
def barrel(c=(.58, .40, .26)):
    pr = [(.40, 0), (.44, .12), (.50, .36), (.53, .60), (.50, .84), (.44, 1.08), (.40, 1.20), (.36, 1.20), (.36, 1.13), (0, 1.13)]; m = lathe(pr, c, 18, 'wood', sharp=50); m.uv = m.uv[:, ::1]; hoops = [lathe([(r, y - .045), (r + .022, y - .04), (r + .022, y + .04), (r, y + .045)], (.42, .40, .40), 18, gloss=.35) for r, y in ((.455, .16), (.525, .46), (.525, .76), (.455, 1.05))]; return join(m, *hoops)
def wheelbarrow():
    c = (.32, .50, .42); bed = [box(1.05, .06, .80, c, .02, 'wood', (0, .42, 0)), box(1.05, .34, .05, c, .02, 'wood', (0, .44, -.40)).turn(-10, 0, 0, (0, .44, -.4)), box(1.05, .34, .05, c, .02, 'wood', (0, .44, .40)).turn(10, 0, 0, (0, .44, .4)), box(.05, .34, .80, c, .02, 'wood', (.52, .44, 0)), box(.05, .34, .80, c, .02, 'wood', (-.52, .44, 0))]; hand = [tube([[.5, .36, z], [-.6, .46, z], [-1.05, .66, z]], .035, WOOD, 6, 'wood') for z in (-.33, .33)]; legs = [box(.07, .42, .07, WOOD, .015, 'wood', (-.42, 0, z)) for z in (-.30, .30)]
    wh = join(tube([[0, 0, -.05], [0, 0, .05]], .24, (.30, .27, .26), 14, sharp=50), tube([[0, 0, -.07], [0, 0, .07]], .07, (.7, .6, .4), 8)).move(.72, .24, 0); q = R(6); P = np.stack([q.uniform(-.44, .44, 170), q.uniform(.70, 1.12, 170), q.uniform(-.34, .34, 170)], 1); fl = join(leaves(P, q.normal(size=P.shape) + V(0, 1, 0), .17, np.array([(.40, .54, .20)] * 170) * q.uniform(.75, 1.2, (170, 1)), 1, puff=(0, .4, 0), sway=.1), *[flowerhead(q.uniform(.10, .15), [(.96, .42, .50), (.98, .80, .30), (.96, .93, .90), (.70, .45, .80)][i % 4]).turn(q.uniform(-40, 40), q.uniform(0, 360), q.uniform(-40, 40)).move(q.uniform(-.42, .42), q.uniform(1.02, 1.22), q.uniform(-.32, .32)) for i in range(17)]); return join(*bed, *hand, *legs, wh, fl)
def flowerhead(r, c, core=(.98, .78, .22), n=7, tilt=.25):
    v, f = [], []; 
    for i in range(n): a = i / n * 6.283; d = np.array([np.cos(a), 0, np.sin(a)]); p = np.array([-np.sin(a), 0, np.cos(a)]); k = len(v); v += [d * r * .22, d * r * .70 + p * r * .36 + [0, r * tilt * .8, 0], d * r * 1.05 + [0, r * tilt, 0], d * r * .70 - p * r * .36 + [0, r * tilt * .8, 0]]; f += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    m = Mesh(np.array(v), f, c, nn=np.tile(V(0, 1, 0), (len(v), 1)), leaf=1); m.c[0::4] *= .80; return join(m, blob((r * .30, r * .20, r * .30), core, (0, r * .10, 0), 1 if r > .24 else 0))
def flowers(kind, seed, n=5, w=.34):
    def f():
        q = R(seed); o = []; fo = []                           # fo = the same flowers with a tenth of the triangles, for the distance
        def disc(r, c, core, k=6): e = np.linspace(0, 6.283, k + 1)[:-1]; v = np.concatenate([[[0, .02, 0]], np.stack([np.cos(e) * r, np.full(k, r * .25), np.sin(e) * r], 1), [[0, r * .34, 0]], np.stack([np.cos(e[::2]) * r * .34, np.full(len(e[::2]), r * .16), np.sin(e[::2]) * r * .34], 1)]); f = [(0, 1 + i, 1 + (i + 1) % k) for i in range(k)]; g = k + 1; j = len(e[::2]); f += [(g, g + 1 + i, g + 1 + (i + 1) % j) for i in range(j)]; m = Mesh(v, f, c, nn=np.tile(V(0, 1, 0), (len(v), 1)), leaf=1); m.c[g:] = core; return m
        for i in range(n):
            a = q.uniform(0, 6.28); d = np.sqrt(q.uniform()) * w; x, z = np.cos(a) * d, np.sin(a) * d; h = q.uniform(.34, .62) * (1.15 if kind == 'tulip' else 1); lx, lz = q.normal() * .06, q.normal() * .06; st = tube([[x, -.03, z], [x + lx * .3, h * .5, z + lz * .3], [x + lx, h, z + lz]], .014, (.34, .50, .18), 4, caps=False, leaf=.6)
            if kind == 'daisy': r_ = q.uniform(.13, .17); T_ = (q.uniform(-35, 10), q.uniform(0, 360), q.uniform(-25, 25)); hd = flowerhead(r_, (.97, .95, .92), n=11).turn(*T_); hf = disc(r_ * .96, (.97, .95, .92), (.98, .78, .22), 7).turn(*T_)
            elif kind == 'poppy': r_ = q.uniform(.15, .19); T_ = (q.uniform(-30, 10), q.uniform(0, 360), q.uniform(-25, 25)); hd = flowerhead(r_, (.90, .24, .16), (.18, .12, .12), n=5, tilt=.7).turn(*T_); hf = disc(r_ * .92, (.90, .24, .16), (.18, .12, .12), 5).turn(*T_)
            elif kind == 'blue': hd = join(*[flowerhead(.065, [(.42, .50, .90), (.56, .52, .92)][k % 2], (.95, .9, .8), 5, .4).turn(q.uniform(-60, 60), q.uniform(0, 360), 0).move(q.normal() * .035, -k * .05, q.normal() * .035) for k in range(6)]); hf = lathe([(0, -.30), (.062, -.24), (.078, -.12), (.060, .01), (0, .05)], (.47, .54, .91), 5, leaf=.8, sharp=89).grad(-.3, (.42, .50, .90), .05, (.66, .70, .95))
            else: col = [(.95, .35, .42), (.98, .76, .24), (.97, .60, .72), (.72, .32, .62)][i % 4]; hd = lathe([(0, -.02), (.065, .01), (.088, .08), (.078, .15), (.052, .20), (.030, .19), (0, .10)], col, 9, leaf=.5, sharp=89).grad(-.02, tuple(np.array(col) * .8), .2, col); hf = lathe([(0, -.02), (.086, .07), (.045, .20)], col, 5, leaf=.5, sharp=89).grad(-.02, tuple(np.array(col) * .8), .2, col)
            o += [st, hd.move(x + lx, h, z + lz)]; fo += [tube([[x, -.03, z], [x + lx, h, z + lz]], .016, (.34, .50, .18), 3, caps=False, leaf=.6), hf.move(x + lx, h, z + lz)]
            k = 2; P = np.array([[x + q.normal() * .03, h * .25, z + q.normal() * .03] for _ in range(k)]); L = leaves(P, np.stack([q.normal(size=k), np.full(k, .5), q.normal(size=k)], 1), .26 if kind == 'tulip' else .18, np.array([(.38, .55, .20)] * k), seed + i, aspect=4 if kind == 'tulip' else 2.6, sway=.2); o.append(L); fo.append(L)
        m = join(*o); far = join(*fo); return dict(mesh=m.swayby(lambda v: np.clip(v[:, 1], 0, 1) * .55), far=far.swayby(lambda v: np.clip(v[:, 1], 0, 1) * .55), meta=dict(two=1, leafy=1, noshade=1, max=88))
    return f
def bush(seed, r=.85, h=.8, cin=GREEN1, cout=GREEN2, n=420, fl=None):
    def f():
        q = R(seed); L = [((0, h * .45, 0), (r * .8, h * .6, r * .75))] + [((np.cos(a) * r * .45, h * .34, np.sin(a) * r * .42), (r * .52, h * .48, r * .5)) for a in np.linspace(0, 6.28, 5)[:-1] + .4]; m = crown(L, n // 2, .46, cin, cout, seed, 'round', sway=.10); m.v[:, 1] = np.maximum(m.v[:, 1], .0); o = [m]
        if fl:
            for i in range(16): a = q.uniform(0, 6.28); e = q.uniform(.1, 1.2); d = V(np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)); o.append(flowerhead(.10, fl).turn(q.uniform(-50, 50), 0, q.uniform(-50, 50)).move(*(d * V(r * .92, h * .95, r * .88) + V(0, h * .2, 0))))
        return dict(mesh=join(*o), far=crown(L, n // 7, .80, cin, cout, seed, 'round', sway=.1), meta=dict(two=1, leafy=1))
    return f
def haystack():
    m = lathe([(.98, -.03), (1.0, .10), (.90, .34), (.68, .66), (.38, .95), (.10, 1.12), (0, 1.14)], HAY, 16, 'straw', sharp=80).rough(.10, 1.7, 5).vary(.12, 2.5); m.solid(); q = R(7); i = q.integers(0, len(m.v), 380); return join(m, straws(m.v[i] + q.normal(size=(380, 3)) * .05, m.nn[i] + V(0, .4, 0), .34, 4, (.90, .74, .40), .026))
def log(seed=0):
    def f():
        r = .245; m = tube([[-1.62, r, 0], [-.8, r + .015, .02], [0, r, -.01], [.8, r + .02, .01], [1.62, r, 0]], [r, r * 1.03, r * .98, r * 1.02, r * .97], (.47, .35, .26), 13, 'bark', caps=False).rough(.03, 2.6, seed); ends = [lathe([(r * .99, 0), (r * .6, .01), (r * .3, .01), (0, .012)], (.82, .66, .46), 13, 'wood').paint(lambda v, n: V(.85, .69, .48) * (.84 + .16 * np.sin(np.sqrt(v[:, 0] ** 2 + v[:, 2] ** 2) * 95))[:, None]).turn(0, 0, -90 * s).move(1.615 * s, r, 0) for s in (-1, 1)]; q = R(seed); k = 90; x = q.uniform(-1.5, 1.5, k); a = q.normal(size=k) * .6 + 1.57; P = np.stack([x, r + np.sin(a) * r * 1.02, np.cos(a) * r * 1.02], 1); N = np.stack([x * 0, np.sin(a), np.cos(a)], 1); kk = (vnoise(np.stack([x * 1.6, x * 0, x * 0], 1) + seed * 3) > .48); mo = leaves(P[kk], N[kk], .13, np.array([(.46, .60, .22)] * int(kk.sum())) * q.uniform(.8, 1.2, (int(kk.sum()), 1)), seed, puff=(0, -2, 0), sway=0); br = tube([[.55, r + .15, -.08], [.66, r + .40, -.20], [.72, r + .50, -.24]], [.06, .045, .03], (.47, .35, .26), 6, 'bark'); return join(m, *ends, mo, br, mushroom(.16, .12, 5, (.90, .55, .28)).move(-.75, r * 1.9, .02), mushroom(.12, .09, 6, (.90, .55, .28)).move(-.93, r * 1.9, .05))
    return f
def pot(seed, c=(.76, .42, .29), fl=(.95, .40, .48), kind=0):
    def f():
        q = R(seed); p = lathe([(0, .02), (.24, .0), (.30, .34), (.355, .36), (.36, .46), (.31, .46), (.29, .38), (0, .38)], c, 14, 'plaster', sharp=45); P = np.stack([q.normal(size=90) * .16, q.uniform(.42, .74, 90), q.normal(size=90) * .16], 1); l = leaves(P, q.normal(size=P.shape) + (P - V(0, .4, 0)) * 3, .17, np.array([(.40, .56, .20)] * 90) * q.uniform(.75, 1.2, (90, 1)), seed, puff=(0, .3, 0), sway=.12); return dict(mesh=join(p, l, *[flowerhead(q.uniform(.09, .13), fl).turn(q.uniform(-45, 45), 0, q.uniform(-45, 45)).move(q.normal() * .17, q.uniform(.66, .84), q.normal() * .17) for _ in range(9)]), meta=dict(two=1))
    return f
def cabbage():
    q = R(3); o = []
    for ring, (n, r, y, tl) in enumerate(((7, .30, .10, 62), (6, .24, .20, 40), (5, .16, .28, 22))):
        for i in range(n):
            a = i / n * 360 + ring * 25; g = blob((.20, .035, .22), mix(V(.42, .62, .30), V(.76, .86, .50), np.array(ring / 2.0)), (0, 0, 0), 1, .10, 3, i + ring * 9, leaf=.4); g.v[:, 1] += (g.v[:, 0] ** 2 + g.v[:, 2] ** 2) * 2.2; o.append(g.turn(tl - 90 + 48, 0, 0).move(0, y + .06, r * .62).turn(0, a, 0))
    o.append(blob(.21, (.80, .88, .56), (0, .27, 0), 2, .06, 4, 2)); return dict(mesh=join(*o), meta=dict(two=1))
def basket():
    b = lathe([(0, .01), (.28, 0), (.36, .30), (.38, .34), (.35, .35), (.31, .30), (0, .28)], (.74, .55, .33), 14, 'cloth', sharp=50); h = tube([[np.cos(t) * .34, .32 + np.sin(t) * .34, 0] for t in np.linspace(0, np.pi, 11)], .022, (.66, .47, .28), 6, 'wood'); q = R(5); ca = []
    for i in range(7): a = q.uniform(0, 6.28); d = q.uniform(0, .2); c = lathe([(0, -.16), (.035, -.10), (.065, .05), (.06, .12), (0, .14)], (.95, .50, .16), 8, gloss=.1); lf = leaves(np.array([[0, .20, 0]] * 5) + q.normal(size=(5, 3)) * .03, q.normal(size=(5, 3)), .20, np.array([(.36, .56, .20)] * 5), i, aspect=3, sway=.05); ca.append(join(c, lf).turn(q.uniform(-35, 35), 0, q.uniform(-35, 35)).move(np.cos(a) * d, .40, np.sin(a) * d))
    return join(b, h, *ca)
def ramp():
    m = []; w, L, h = 3.0, 3.0, .85
    for i in range(9): x = -w / 2 + w * (i + .5) / 9; m.append(box(w / 9 - .015, .09, L * 1.045, tuple(np.array(WOOD2) * (.92 + .16 * ((i * 7) % 5) / 5)), .018, 'wood', (x, -.045, 0), grain='z'))
    deck = join(*m).turn(-np.degrees(np.arctan2(h, L)), 0, 0).move(0, h / 2 - .02, 0); sup = [box(.12, h * k, .12, DARKW, .02, 'wood', (x, 0, z)) for z, k in ((1.36, .90), (.5, .62)) for x in (-1.36, 0, 1.36)] + [box(3.0, .10, .10, DARKW, .02, 'wood', (0, .42, 1.37))]
    ch = []
    for z in (-.75, 0, .75):
        for sx in (-1, 1): ch.append(box(.72, .012, .15, (.98, .84, .36), .004, 'plain', (sx * .24, 0, 0)).turn(0, sx * 34, 0).move(0, .012, z))
    chev = join(*ch).turn(-np.degrees(np.arctan2(h, L)), 0, 0).move(0, h / 2 + .035, 0).set(glow=.25); return dict(mesh=join(deck, *sup, chev), meta=dict(ground=True))
def arch(text=False, c1=(.90, .36, .30), c2=(.98, .95, .88)):
    """start and finish: two flower-wrapped posts and a cloth banner; the words are drawn by the game on a plane"""
    q = R(9); W = 5.4; H = 4.5; o = [tube([[s * W, -.1, 0], [s * W, H * .5, .03], [s * W, H, 0]], [.20, .17, .16], (.78, .64, .48), 10, 'bark') for s in (-1, 1)] + [tube([[-W - .5, H - .15, 0], [0, H + .28, 0], [W + .5, H - .15, 0]], .13, (.78, .64, .48), 9, 'bark')]
    P, N = [], []
    for s in (-1, 1):
        for t in np.linspace(0, 1, 110): a = t * 26 + s; P.append((s * W + np.cos(a) * .26, t * H, np.sin(a) * .26)); N.append((np.cos(a), .3, np.sin(a)))
    for t in np.linspace(-1, 1, 150): a = t * 44; P.append((t * (W + .4), H + .28 - .43 * t * t + np.sin(a) * .22, np.cos(a) * .22)); N.append((0, np.sin(a) + .3, np.cos(a)))
    P, N = np.array(P), np.array(N); k = len(P); P = np.repeat(P, 3, 0) + q.normal(size=(k * 3, 3)) * .09; N = np.repeat(N, 3, 0); o.append(leaves(P, N + q.normal(size=N.shape) * .5, .24, np.array([(.40, .56, .20)] * len(P)) * q.uniform(.75, 1.25, (len(P), 1)), 1, sway=.06)); idx = q.choice(len(P), 90, False)
    for j, i in enumerate(idx): n = N[i] / np.linalg.norm(N[i]); fh = flowerhead(q.uniform(.13, .20), [(.98, .62, .70), (.99, .93, .90), (.99, .82, .36), (.93, .36, .42)][j % 4]); f = S.frame(n); fh.v = fh.v @ np.stack([f[:, 0], f[:, 2], f[:, 1]], 1).T; fh.nn = np.tile(n.astype(F), (len(fh.v), 1)); o.append(fh.move(*(P[i] + n * .10)))
    fl = []; m = 15
    for i in range(m): t = -1 + 2 * (i + .5) / m; x = t * (W - .3); y = H - .22 - .55 * (1 - t * t) - .0; c = [c1, c2, (.98, .80, .34), (.45, .66, .44)][i % 4]; fl.append(Mesh([(x - .26, y, 0), (x + .26, y, 0), (x, y - .52, .02)], [(0, 1, 2), (0, 2, 1)], c, 'cloth', [(0, 0), (.5, 0), (.25, .5)], nn=[(0, .2, -1)] * 3).swayby(lambda v, y=y: (y - v[:, 1]) * .5))
    i = np.arange(0, len(P), 14); fN = N[i] * V(.6, .6, 0) + V(0, 0, -1); far = join(*o[:3], *fl, cards(P[i] - V(0, 0, .10), fN, .95, np.array([(.44, .60, .24)] * len(i)) * q.uniform(.85, 1.15, (len(i), 1)), 'round', 3, sway=.05), cards(P[i[::2]] - V(0, 0, .24), fN[::2], .62, np.array([[(.98, .62, .70), (.99, .93, .90), (.99, .82, .36)][k % 3] for k in range(len(i[::2]))]), 'blossom', 4, sway=.05))
    return dict(mesh=join(*o, *fl), far=far, meta=dict(two=1, leafy=1, ground=True))
def barn():
    W, D, H, RH = 6.4, 8.0, 3.6, 2.5; o = [box(W, .35, D, (.60, .58, .54), .05, 'stone')]
    def boards(w, h, c, at, ry=0, tri=0):
        n = int(w / .32); m = []
        for i in range(n): x = -w / 2 + w * (i + .5) / n; hh = h + (tri * (1 - abs(x) / (w / 2)) if tri else 0); m.append(box(w / n - .012, hh, .08, tuple(np.array(c) * (.90 + .2 * ((i * 13) % 7) / 7)), .012, 'wood', (x, 0, 0), grain='y'))
        return join(*m).turn(0, ry, 0).move(*at)
    o += [boards(W, H, RED, (0, .3, -D / 2), 0, RH * .98), boards(W, H, RED, (0, .3, D / 2), 0, RH * .98), boards(D, H, RED, (-W / 2, .3, 0), 90), boards(D, H, RED, (W / 2, .3, 0), 90)]; sl = np.sqrt((W / 2) ** 2 + RH ** 2) + .55; an = np.degrees(np.arctan2(RH, W / 2))
    for s in (-1, 1):
        n = 9
        for i in range(n): t = (i + .5) / n; o.append(box(sl / n + .07, .10, D + 1.0, tuple(np.array((.42, .40, .42)) * (.88 + .24 * ((i * 5) % 4) / 4)), .02, 'wood', (0, 0, 0), grain='z').turn(0, 0, -s * (an - 3)).move(s * (W / 2 + .30) * (1 - t) + s * .0, .3 + H + RH - RH * (1 - t) * 1.12 + .10, 0))
    w = WHITE; f = -D / 2 - .07; o += [box(2.6, .16, .07, w, .02, 'wood', (0, 2.75, f)), box(.16, 2.75, .07, w, .02, 'wood', (-1.3, .3, f)), box(.16, 2.75, .07, w, .02, 'wood', (1.3, .3, f)), box(.12, 2.5, .07, w, .02, 'wood', (0, .3, f)), box(.14, 2.9, .06, w, .02, 'wood', (0, 0, 0)).turn(0, 0, 27).move(-.02, .28, f + .01), box(.14, 2.9, .06, w, .02, 'wood', (0, 0, 0)).turn(0, 0, -27).move(.02, .28, f + .01)]
    o += [box(1.2, 1.2, .10, (.20, .16, .15), .02, 'plain', (0, 3.75, f + .02)), box(1.36, .14, .10, w, .02, 'wood', (0, 3.66, f)), box(1.36, .14, .10, w, .02, 'wood', (0, 4.9, f)), box(.14, 1.3, .10, w, .02, 'wood', (-.66, 3.68, f)), box(.14, 1.3, .10, w, .02, 'wood', (.66, 3.68, f))] + [box(.18, H + .1, .14, w, .02, 'wood', (s * W / 2, .3, z)) for s in (-1, 1) for z in (-D / 2, D / 2)]
    for s in (-1, 1): o.append(box(sl + .1, .2, .12, w, .02, 'wood', (0, 0, 0)).turn(0, 0, -s * an).move(s * (W / 4 + .13), .3 + H + RH / 2 - .06, f - .4))
    for z in (-2, .2, 2.4):
        for s in (-1, 1): o += [box(.08, .95, .95, w, .02, 'wood', (s * (W / 2 + .05), 1.6, z)), box(.10, .75, .75, (.62, .80, .88), .01, 'plain', (s * (W / 2 + .06), 1.7, z), gloss=.8), box(.12, .75, .06, w, .01, 'wood', (s * (W / 2 + .07), 1.7, z)), box(.12, .06, .75, w, .01, 'wood', (s * (W / 2 + .07), 2.04, z))]
    return dict(mesh=join(*o), meta=dict(aofar=3.5))
def mill():
    b = lathe([(2.05, -.1), (2.0, .3), (1.86, 1.6), (1.62, 3.8), (1.42, 5.6), (1.36, 6.0)], (.94, .90, .82), 20, 'plaster', sharp=50); base = lathe([(2.2, -.1), (2.2, .5), (2.08, .62), (2.0, .62)], (.62, .58, .54), 20, 'stone', sharp=40); cap = lathe([(1.62, 5.95), (1.66, 6.10), (1.40, 6.75), (.90, 7.35), (.30, 7.70), (0, 7.76)], (.50, .33, .26), 20, 'wood', sharp=50); door = [box(1.0, 1.7, .2, (.36, .52, .52), .04, 'wood', (0, .1, -2.02)), box(1.25, .18, .26, (.60, .44, .30), .03, 'wood', (0, 1.78, -2.0)), blob(.05, (.9, .75, .35), (.32, .95, -2.15), 1)]; win = [x for y, r, a in ((3.0, 1.74, 0), (4.6, 1.55, 25), (3.4, 1.70, 110), (3.4, 1.70, -110)) for x in (box(.62, .80, .16, (.60, .44, .30), .03, 'wood', (0, y, -r)).turn(0, a, 0), box(.46, .62, .18, (.55, .74, .84), .01, 'plain', (0, y + .09, -r - .02), gloss=.8).turn(0, a, 0), box(.05, .62, .2, (.60, .44, .30), .01, 'wood', (0, y + .09, -r - .02)).turn(0, a, 0))]; hub = tube([[0, 5.9, -1.1], [0, 5.9, -2.15]], [.20, .16], DARKW, 10, 'wood'); bal = [tube([[np.cos(a) * 2.3, 2.35, np.sin(a) * 2.3] for a in np.linspace(0, 6.283, 25)], .05, WOOD, 6, 'wood', caps=False), lathe([(1.75, 1.62), (2.38, 1.66), (2.38, 1.76), (1.75, 1.76)], WOOD2, 24, 'wood', sharp=30)] + [box(.07, .62, .07, WOOD, .01, 'wood', (np.cos(a) * 2.3, 1.75, np.sin(a) * 2.3)) for a in np.linspace(0, 6.283, 17)[:-1]]
    return dict(mesh=join(b, base, cap, *door, *win, hub, *bal), meta=dict(aofar=3))
def sails():
    o = [tube([[0, 0, .12], [0, 0, -.22]], .24, DARKW, 10, 'wood')]
    for k in range(4):
        a = [box(.13, 4.1, .10, WOOD, .02, 'wood', (0, .1, 0))]; 
        for i in range(8): a.append(box(.92, .055, .05, WOOD2, .01, 'wood', (.44, .9 + i * .44, -.02)))
        a += [box(.055, 3.15, .05, WOOD2, .01, 'wood', (.88, .88, -.02)), Mesh([(.06, .95, -.05), (.84, .95, -.07), (.84, 3.95, -.07), (.06, 3.95, -.05)], [(0, 2, 1), (0, 3, 2), (0, 1, 2), (0, 2, 3)], (.96, .93, .86), 'cloth', [(0, 0), (.8, 0), (.8, 3), (0, 3)], nn=[(0, 0, -1)] * 4)]; o.append(join(*a).turn(0, 0, 90 * k + 20))
    return dict(mesh=join(*o), meta=dict(two=1, ground=False))
def hen(chick=False):
    M = S.Model('hen'); c = (.99, .83, .36) if chick else (.96, .93, .87)
    if chick: M.add(S.ell((0, .36, -.02), (.25, .24, .27)), 'b', 0); M.add(S.ball((0, .62, .14), .185), 'b', .09); M.add(S.ell((0, .40, -.28), (.07, .06, .08)), 'b', .08)
    else: M.add(S.ell((0, .44, -.04), (.27, .26, .36)), 'b', 0); M.add(S.cone((0, .52, .16), (0, .86, .27), .17, .115), 'b', .12); M.add(S.ball((0, .90, .28), .13), 'b', .05); M.add(S.cone((0, .55, -.26), (0, .86, -.50), .16, .09), 'b', .12); M.add(S.ell((.07, .84, -.46), (.05, .17, .10), rot(-25, 12, 14)), 'b', .05, mirror=True)
    b = sdf(M, 900, .026, c); b.c = np.clip(b.c * (1 + (fbm(b.v * 9, 3) - .5) * .22)[:, None], 0, 1); y, z, r = (.63, .315, .07) if chick else (.90, .40, .06); q = R(2); n = 230 if not chick else 170; i = q.integers(0, len(b.v), n); keep = (b.v[i][:, 1] < (.86 if not chick else 2)) & (b.v[i][:, 2] < .34); i = i[keep]; top = V(0, .55, .9) + b.nn[i] * -.5; fe = cards(b.v[i] + b.nn[i] * .012, b.nn[i], .24 if not chick else .20, b.c[i] * q.uniform(.92, 1.06, (len(i), 1)), 'feather', 4, puff=(0, .40, 0), up=top, sway=0, leaf=.15)
    o = [b, fe, lathe([(r * .62, 0), (r * .5, .05), (0, .15)], (.95, .62, .22), 6).turn(95, 0, 0).move(0, y, z)] + [blob(.026 if chick else .022, (.05, .04, .04), (sx * (.125 if chick else .085), y + .045, z - .09), 2, gloss=1) for sx in (-1, 1)] + [tube([[sx * .10, .26, 0], [sx * .10, .02, .02]], .022, (.93, .62, .24), 5) for sx in (-1, 1)] + [tube([[sx * .10, .02, .0], [sx * .10 + dx, .012, .11]], .017, (.93, .62, .24), 4) for sx in (-1, 1) for dx in (-.05, 0, .05)]
    if not chick: o += [blob((.022, .07, .05), (.86, .18, .16), (0, 1.02 + .02 * (1 - abs(k)), .30 + k * .065), 1) for k in (-1, 0, 1)] + [blob((.02, .05, .03), (.86, .18, .16), (sx * .025, .80, .385), 1) for sx in (-1, 1)] + [sdf(wing(), 260, .03, tuple(np.array(c) * .95)).scale(sx, 1, 1) for sx in (-1, 1)]
    else: o += [blob((.05, .11, .14), tuple(np.array(c) * .94), (sx * .235, .36, -.03), 2) for sx in (-1, 1)]
    return dict(mesh=join(*o), meta=dict(two=1, leafy=1))
def wing(): M = S.Model('w'); M.add(S.ell((.25, .48, -.06), (.055, .16, .24), rot(-14, 0, 8)), 'b', 0); M.add(S.ell((.24, .52, -.26), (.04, .09, .13), rot(-30, 0, 8)), 'b', .06); return M
def patch(kind):
    def f():
        q = R(5 if kind == 'mud' else 6); n = 40; P, C, G = [(0, .025, 0)], [], []; rings = (.35, .65, .86, .97, 1.08, 1.2); w, l = (1.95, 2.7) if kind == 'mud' else (2.4, 3.6)
        for ri, r in enumerate(rings):
            for i in range(n): a = i / n * 6.283; k = r * (1 + .16 * np.sin(a * 3 + 1) + .09 * np.sin(a * 5 + 2) + .05 * np.sin(a * 9)); y = (.025, .025, .03, .075, .055, -.05)[ri] + (q.normal() * .008 if ri > 1 else 0); P.append((np.cos(a) * k * w * .84, y, np.sin(a) * k * l * .84))
        f_ = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
        for r in range(len(rings) - 1):
            for i in range(n): a, b, c, d = 1 + r * n + i, 1 + r * n + (i + 1) % n, 1 + (r + 1) * n + i, 1 + (r + 1) * n + (i + 1) % n; f_ += [(a, b, d), (a, d, c)]
        m = Mesh(P, f_, (.34, .23, .15) if kind == 'mud' else (.40, .60, .68), 'plain', np.array(P)[:, [0, 2]], sharp=80); d = np.concatenate([[0], np.repeat(rings, n)]); m0 = m.solid(); d = np.sqrt((m0.v[:, 0] / w) ** 2 + (m0.v[:, 2] / l) ** 2) / .84
        if kind == 'mud': m0.c = mix(np.broadcast_to(V(.30, .20, .13), m0.v.shape), V(.52, .38, .26), smooth(.8, 1.1, d)); m0.gloss = .75 * (1 - smooth(.78, .98, d)); bl = [blob((q.uniform(.05, .12), .035, q.uniform(.05, .12)), (.38, .26, .17), (q.normal() * w * .33, .03, q.normal() * l * .33), 1, gloss=.8) for _ in range(12)]; return dict(mesh=join(m0, *bl), meta=dict(noao=True))
        m0.c = mix(np.broadcast_to(V(.36, .58, .66), m0.v.shape), V(.56, .44, .32), smooth(.84, 1.05, d)); m0.gloss = 1.0 * (1 - smooth(.84, .98, d)); return dict(mesh=m0, meta=dict(noao=True))
    return f
def boost():
    o = []
    for k in range(3):
        for s in (-1, 1): z = -1.0 + k * 1.0; o.append(Mesh([(0, 0, z + .55), (0, 0, z + .15), (s * 1.05, 0, z - .35), (s * 1.05, 0, z + .05)], [(0, 1, 2), (0, 2, 3)] if s < 0 else [(0, 2, 1), (0, 3, 2)], (1.0, .86, .32), 'plain', nn=[(0, 1, 0)] * 4, glow=.8))
    b = Mesh([(-1.25, -.015, -1.75), (1.25, -.015, -1.75), (1.25, -.015, 1.75), (-1.25, -.015, 1.75)], [(0, 2, 1), (0, 3, 2)], (.36, .55, .30), 'cloth', [(-1.2, -1.7), (1.2, -1.7), (1.2, 1.7), (-1.2, 1.7)], nn=[(0, 1, 0)] * 4); return dict(mesh=join(b, *o).move(0, .05, 0), meta=dict(noao=True))
def swing():
    """a hay sack on ropes; the point it hangs from is the origin (0, 0, 0), it hangs down to -3.6"""
    o = [tube([[s * .28, 0, 0], [s * .22, -2.55, 0]], .03, (.80, .68, .48), 5, 'cloth') for s in (-1, 1)]; s = lathe([(0, -1.02), (.45, -1.0), (.62, -.78), (.64, -.40), (.55, -.12), (.30, .03), (.20, .10), (.26, .22), (0, .20)], (.82, .70, .50), 14, 'cloth', sharp=70).rough(.05, 2, 3); q = R(4); st = straws(np.stack([q.normal(size=40) * .13, np.full(40, .20), q.normal(size=40) * .13], 1), q.normal(size=(40, 3)), .30, 3); pt = box(.42, .42, .02, (.86, .34, .28), .01, 'cloth', (0, 0, 0)).turn(0, 0, 45).move(0, -.62, -.64); return dict(mesh=join(*o, join(s, st, pt).move(0, -2.7, 0)), meta=dict(two=1, ground=False))
def frame():
    """what the sack hangs from"""
    W, H = 5.2, 4.6; o = [tube([[s * (W + .3), -.1, .5 * z], [s * W, H, 0]], [.15, .13], WOOD, 8, 'bark') for s in (-1, 1) for z in (-1, 1)] + [tube([[-W - .5, H, 0], [W + .5, H, 0]], .16, WOOD, 9, 'bark')]; return dict(mesh=join(*o), meta=dict(ground=True))
def sign(): return join(box(.14, 1.5, .14, WOOD, .02, 'wood'), box(1.15, .34, .08, WOOD2, .03, 'wood', (.10, 1.12, -.09)), Mesh([(.67, 1.12, -.13), (.92, 1.29, -.13), (.67, 1.46, -.13), (.67, 1.12, -.05), (.92, 1.29, -.05), (.67, 1.46, -.05)], [(0, 2, 1), (3, 4, 5), (0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)], WOOD2, 'wood'), box(.9, .28, .08, WOOD2, .03, 'wood', (-.12, .74, -.09)).turn(0, 0, -5)).rough(.01, 2)
def scarecrow():
    q = R(4); o = [box(.11, 2.0, .11, WOOD, .02, 'wood'), box(1.9, .10, .10, WOOD, .02, 'wood', (0, 1.38, 0)), lathe([(.30, .62), (.36, .75), (.34, 1.2), (.24, 1.5), (0, 1.54)], (.36, .46, .68), 12, 'cloth').rough(.04, 2), blob((.26, .28, .25), (.88, .74, .52), (0, 1.80, 0), 2, .05, 2, mat='cloth'), lathe([(.52, 1.98), (.50, 2.0), (.24, 2.03), (.21, 2.30), (.12, 2.38), (0, 2.38)], (.88, .72, .38), 14, 'straw', sharp=50), box(.54, .09, .54, (.80, .26, .20), .02, 'cloth', (0, 1.50, 0))]
    for s in (-1, 1): o += [tube([[s * .25, 1.40, 0], [s * .80, 1.40, 0]], [.15, .13], (.36, .46, .68), 9, 'cloth'), straws(np.array([[s * .86, 1.40, 0]] * 22) + q.normal(size=(22, 3)) * .05, q.normal(size=(22, 3)), .30, 5), blob(.032, (.08, .06, .06), (s * .09, 1.84, -.235), 1, gloss=.8)]
    return join(*o, lathe([(.045, 0), (0, .16)], (.95, .55, .20), 6).turn(-90, 0, 0).move(0, 1.78, -.23))
def balloon():
    n = 24; pr = [(.42, 0), (.75, .55), (1.55, 1.5), (2.25, 2.7), (2.5, 3.9), (2.3, 5.0), (1.65, 5.9), (.8, 6.4), (0, 6.52)]; m = lathe(pr, (1, 1, 1), n, 'cloth', sharp=80); m = m.paint(lambda v, nn: np.array([(.93, .38, .32), (.98, .93, .82), (.98, .76, .34), (.98, .93, .82)])[(np.floor((np.arctan2(v[:, 0], v[:, 2]) / 6.2832 + .5) * n + .01).astype(int) // 2) % 4]); b = join(box(.95, .70, .95, (.70, .50, .30), .06, 'cloth', (0, -1.75, 0)), box(1.05, .10, 1.05, (.56, .38, .24), .04, 'wood', (0, -1.07, 0)), *[tube([[sx * .42, -1.05, sz * .42], [sx * .34, .1, sz * .34]], .02, (.6, .5, .4), 4) for sx in (-1, 1) for sz in (-1, 1)]); return dict(mesh=join(m, b), meta=dict(ground=False))
G2 = ((.20, .34, .11), (.50, .66, .22)); G3 = ((.26, .38, .10), (.68, .74, .26))
PROPS = dict(
    treeA=tree(1, 2.5, .24, [(0, .9, 0, 1.55), (1.15, .45, .3, 1.15), (-1.1, .4, -.2, 1.2), (.2, .5, 1.1, 1.1), (-.1, .45, -1.15, 1.1), (.1, 1.75, .1, 1.05)], 330, 1.05, PINK_IN, PINK_OUT, 'blossom', extra=petals), treeB=tree(2, 2.3, .26, [(0, 1.0, 0, 1.7), (1.25, .4, .2, 1.2), (-1.2, .5, .1, 1.25), (.1, .4, 1.2, 1.15), (0, .5, -1.2, 1.15), (0, 2.0, 0, 1.15)], 360, 1.05, G2[0], G2[1]), treeC=tree(3, 3.4, .20, [(0, .8, 0, (.95, 1.5, .95)), (.1, 2.5, 0, (.82, 1.5, .82)), (0, 4.0, .05, (.5, 1.2, .5))], 330, .82, G3[0], G3[1], 'round', bark=(.80, .77, .72), lean=.1),
    bushA=bush(1), bushB=bush(2, .95, .75, fl=(.98, .72, .80)), daisy=flowers('daisy', 1), poppy=flowers('poppy', 2), tulip=flowers('tulip', 3), blue=flowers('blue', 4, 6), shroom=lambda: join(mushroom(.42, .26, 1, spots=True), mushroom(.28, .17, 2, spots=True).move(.32, 0, .10), mushroom(.20, .12, 3).move(-.22, 0, .20)),
    rock0=rock(3), rock1=stump, rock2=crate, rock3=rock(9, (.66, .46, .50), (.66, .62, .58)), stone=rock(5, (.9, .7, .8)), block0=lambda: roundbale().move(0, .86, 0), block1=squarebales, block2=wheelbarrow, block3=lambda: join(barrel().move(-.46, 0, .05), barrel((.64, .45, .30)).move(.55, 0, -.05)), wall0=fence(2, 3.8), wall1=fence(3, 3.8, 1.05, WHITE, 3), wall2=fence(2, 3.8, 1.1, WOOD2, 5), wall3=fence(3, 3.8, 1.0, WOOD2, 7), rail=fence(2, 3.68, .8, WHITE, 6), log0=log(1), log1=log(2), bush0=haystack, bush1=bush(7, .9, .85, n=460), pot0=pot(1), pot1=cabbage, pot2=basket, pot3=pot(4, (.36, .52, .62), (.98, .84, .40)), roller=lambda: roundbale(.80, 1.5), hen=hen, chick=lambda: hen(True), swing=swing, frame=frame, ramp=ramp, arch=arch, barn=barn, mill=mill, sails=sails, sign=sign, scarecrow=scarecrow, balloon=balloon)
