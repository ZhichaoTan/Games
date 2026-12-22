"""Lamb, two weeks old. A cloud of tight curls on stiff legs with knobbly knees; a short-haired face, ears out to the sides, a woolly tail."""
from sdfkit import *
from scipy.spatial import cKDTree
TRIS = 9000
S, HY, HZ = 1.10, .742, .268                                                                     # the head is drawn around its joint, then scaled as one piece
def h(x, y, z): return (x * S, HY + (y - .760) * S, HZ + (z - .295) * S)
def r(*a): return tuple(S * i for i in a)
def unh(p): return np.stack([np.abs(p[..., 0]) / S, .760 + (p[..., 1] - HY) / S, .295 + (p[..., 2] - HZ) / S], -1)
EYE = h(.0800, .8210, .3930); NOSE = h(0, .7430, .5240); PHIL = [h(0, .7350, .5295), h(0, .7245, .5280), h(0, .7145, .5215)]
SLIT = [h(.0060, .7365, .5295), h(.0115, .7425, .5285), h(.0185, .7475, .5205), h(.0245, .7490, .5100), h(.0280, .7460, .5030)]; LIPS = [h(0, .7135, .5215), h(.0150, .7105, .5150), h(.0310, .7130, .5020), h(.0425, .7180, .4820), h(.0490, .7255, .4590), h(.0530, .7340, .4380), h(.0555, .7425, .4210)]
EARB, EART, EARX, EARW = h(.074, .846, .286), h(.247, .800, .262), (-.24, -1, -.20), .0440
def ear_w(u): return np.where(u < .42, .50 + .50 * smooth(-.04, .42, u), np.clip(1 - (np.clip(u - .42, 0, 1) / .595) ** 2, 0, 1) ** .66)
def ear(u0, u1, t=.0110, bend=-.10):
    """a lamb's ear between two parts of its length: a tube at the root, then an open leaf that hangs a little"""
    a, b = V(*EARB), V(*EART); L = float(np.linalg.norm(b - a)); ay = norm(b - a); ax = norm(V(*EARX) - ay * float(ay @ V(*EARX))); az = np.cross(ax, ay); R = np.stack([ax, ay, az], 1).astype(F)
    def f(p):
        q = (p - a) @ R; u = q[..., 1] / L; uc = np.clip(u, 0, 1); ww = EARW * np.maximum(ear_w(uc), .04); x = q[..., 0] - .10 * L * uc * uc; s = x / EARW; cup = .80 - .45 * smooth(0, .8, uc)
        z = q[..., 2] - bend * L * uc * uc - cup * s * s * EARW + .010 * (1 - uc); dx = np.abs(x) - ww; dy = np.maximum(u0 * L - q[..., 1], q[..., 1] - u1 * L); k = np.clip(np.abs(x) / ww, 0, 1)
        dz = np.abs(z) / np.sqrt(1 + (2 * cup * np.clip(s, -1.3, 1.3)) ** 2) - t * (1.25 - .45 * uc) * (1 - .35 * k * k); ex, ey, ez = np.maximum(dx, 0), np.maximum(dy, 0), np.maximum(dz, 0)
        return (np.sqrt(ex * ex + ey * ey + ez * ez) + np.minimum(np.maximum(np.maximum(dx, dy), dz), 0)) * .8 - .0012
    f.box = (np.minimum(a, b) - .08, np.maximum(a, b) + .08); f.R = R; f.L = L; return f
EAR = ear(0, 1)
def trim(v):
    """thinning the mesh leaves a nibbled rim on a thin ear: moves the points beside the rim exactly onto its outline"""
    sg = np.where(v[:, :1] < 0, -1, 1) * V(1, 0, 0) + V(0, 1, 1); q = (v * sg - V(*EARB)) @ EAR.R; u = q[:, 1] / EAR.L; w = lambda t: EARW * ear_w(np.clip(t, 0, 1)); sl = (w(u + .004) - w(u - .004)) / (.008 * EAR.L); x = q[:, 0] - .10 * EAR.L * np.clip(u, 0, 1) ** 2; k = 1 / np.sqrt(1 + sl * sl)
    e = (np.abs(x) - w(u)) * k; ok = (u > .16) & (u < .985) & (e > -.0060) & (e < .01) & (np.abs(q[:, 2]) < .06); m = np.where(ok, .0015 - e, 0); q[:, 0] += np.sign(x) * k * m; q[:, 1] -= sl * k * m; return ((q @ EAR.R.T + V(*EARB)) * sg).astype(F)
def on_ear(q): e = (q - V(*EARB)) @ EAR.R; u = e[..., 1] / EAR.L; x = np.abs(e[..., 0] - .10 * EAR.L * np.clip(u, 0, 1) ** 2); return u, x / (EARW * np.maximum(ear_w(np.clip(u, 0, 1)), .05)), smooth(.04, .16, u) * smooth(.075, .055, x) * smooth(.070, .050, np.abs(e[..., 2]))
def woolly(p):
    """1 where wool grows: body, neck, top of the head, upper legs, tail. 0 on the face, ears and lower legs"""
    x, y, z = np.moveaxis(unh(p), -1, 0); a = (y - .735) * .41 - (z - .545) * .91; edge = .190 + .036 * smooth(.69, .75, y) + .028 * smooth(.040, .070, x) * smooth(.87, .82, y) - .30 * smooth(.685, .640, y)      # a = how far behind the nose
    return smooth(.300, .365, p[..., 1] + .02 * (p[..., 2] > 0)) * smooth(edge - .010, edge + .020, a) * (1 - on_ear(np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1))[2])
class Curls:
    """points spread evenly over the woolly skin; each is the middle of one lock that rolls up in a spiral"""
    def __init__(s, m, gap, amp, seed=11):
        v, f = m.mesh(.012); w = woolly(v); v = v[w > .4]; rg = np.random.default_rng(seed); g = gap(v); k = rg.uniform(.80, 1.18, len(v)); C = np.zeros((0, 3), F)
        for i in rg.permutation(len(v)):
            if len(C) == 0 or (((C - v[i]) ** 2).sum(1) > (.92 * g[i] * k[i]) ** 2).all(): C = np.concatenate([C, v[i:i + 1]])
        for _ in range(2):                                                                        # even them out a little
            j = cKDTree(C).query(v)[1]; k = np.bincount(j, minlength=len(C)); C = np.where(k[:, None] > 0, np.stack([np.bincount(j, v[:, a], len(C)) for a in range(3)], 1) / np.maximum(k, 1)[:, None], C).astype(F)
        s.C = m.snap(C); s.N = m.grad(s.C); s.t = cKDTree(s.C); s.R = (s.t.query(s.C, k=6)[0][:, 1:].mean(1) / 1.10).astype(F); s.A = amp * s.R * rg.uniform(.75, 1.2, len(C)); s.H = rg.choice([-1., 1.], len(C)).astype(F); s.P = rg.uniform(0, 6.28, len(C)).astype(F); s.B = rg.uniform(-1, 1, len(C)).astype(F); s.E = rg.uniform(1., 1.6, len(C)).astype(F)
        a = np.cross(s.N, rg.normal(size=(len(C), 3))); s.X = (a / ln(a)[:, None]).astype(F); s.Y = np.cross(s.N, s.X)
    def near(s, p): d, i = s.t.query(p, k=3); d = d / s.R[i]; o = np.argsort(d, -1); d = np.take_along_axis(d, o, -1).astype(F); return i[np.arange(len(i)), o[:, 0]], d[:, 0], d[:, 1] - d[:, 0]
    def bump(s, p): i, u, t = s.near(p); return (-s.A[i] * np.sqrt(np.clip(1 - (u / .74) ** 2, 0, 1)) * (.55 + .45 * smooth(0, .3, t)) * woolly(p)).astype(F)
    def polar(s, p):
        """where p is on its lock: across and along (locks are a little longer than wide), as parts of the lock's size"""
        i, u, t = s.near(p); r = p - s.C[i]; k = 1 / s.R[i]; return i, u, t, np.einsum('ij,ij->i', r, s.X[i]) * k / s.E[i], np.einsum('ij,ij->i', r, s.Y[i]) * k
    def comb(s, p, n): i, u, t, a, b = s.polar(p); h = s.H[i]; e = s.E[i]; return (s.X[i] * ((-b * h + a * .3) * e)[:, None] + s.Y[i] * ((a * h + b * .3) / e)[:, None]) / .30
    def roll(s, p, turn=.70, fine=.15):
        i, u, t, a, b = s.polar(p); l = np.sqrt(a * a + b * b); th = np.arctan2(b, a) * s.H[i] + s.P[i]; return i, u, t, l, .5 + .5 * np.cos(th - 6.283 * l / turn), .5 + .5 * np.cos(2 * th - 6.283 * l / fine + 2 * np.sin(th))
def around_eye(p, n, T):
    """next to an eye the hair points away from it"""
    d = p - V(*EYE) * np.stack([np.sign(p[:, 0]), np.ones(len(p)), np.ones(len(p))], 1); l = ln(d); d = d - n * np.einsum('ij,ij->i', d, n)[:, None]; k = (smooth(.074, .044, l) * .9)[:, None]; return T * (1 - k) + d / np.maximum(ln(d), 1e-3)[:, None] * k
def model():
    m = Model('lamb')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .520, -.178)); m.bone('spine', 'hips', (0, .545, -.015)); m.bone('chest', 'spine', (0, .530, .125))
    m.bone('neck', 'chest', (0, .605, .185)); m.bone('head', 'neck', (0, HY, HZ)); m.bone('jaw', 'head', h(0, .752, .380))
    m.bone('ear', 'head', h(.082, .846, .284), mirror=True); m.bone('ear2', 'ear', h(.160, .828, .270), mirror=True)
    m.bone('tail', 'hips', (0, .580, -.300)); m.bone('tail2', 'tail', (0, .545, -.360)); m.bone('tail3', 'tail2', (0, .490, -.402))
    m.bone('farm', 'chest', (.072, .500, .182), mirror=True); m.bone('fleg', 'farm', (.076, .385, .122), mirror=True); m.bone('fpaw', 'fleg', (.080, .218, .152), mirror=True)
    m.bone('thigh', 'hips', (.070, .500, -.188), mirror=True); m.bone('shank', 'thigh', (.090, .365, -.103), mirror=True); m.bone('hock', 'shank', (.083, .225, -.265), mirror=True); m.bone('hpaw', 'hock', (.083, .075, -.235), mirror=True)
    # body: a short round barrel, straight back, deep little chest, neck carried up
    m.add(ell((0, .522, -.172), (.130, .132, .134)), 'hips', 0); m.add(ell((0, .512, -.015), (.136, .134, .180)), 'spine', .10); m.add(ell((0, .514, .132), (.121, .142, .118)), 'chest', .10)
    m.add(ell((0, .545, .190), (.088, .108, .075)), 'chest', .06); m.add(cone((0, .570, .160), (0, .735, .262), .108, .092), 'neck', .08)
    # head: a domed skull, eyes on the corners, a narrow straight muzzle with soft lips
    m.add(ell(h(0, .822, .320), r(.086, .085, .099)), 'head', .05); m.add(ell(h(.046, .820, .366), r(.044, .047, .057)), 'head', .04, mirror=True); m.add(ell(h(.041, .768, .348), r(.050, .061, .072)), 'head', .045, mirror=True)
    m.add(ell(h(0, .884, .292), r(.052, .032, .050)), 'head', .03)
    m.add(cone(h(0, .795, .392), h(0, .755, .480), .062 * S, .0440 * S), 'head', .045); m.add(ell(h(0, .7465, .4915), r(.0415, .0312, .0335)), 'head', .02); m.add(ell(h(.0168, .7285, .4950), r(.0270, .0202, .0275)), 'head', .012, mirror=True)
    m.add(cone(h(0, .742, .378), h(0, .7120, .4775), .044 * S, .0252 * S), 'jaw', .018)
    m.cut(chain(PHIL, [.0018, .0024, .0026]), .007); m.cut(chain(LIPS[:4], [.0026, .0026, .0022, .0008]), .011, mirror=True); m.cut(chain(SLIT, [.0036, .0048, .0042, .0030, .0014]), .005, mirror=True)
    m.cut(ball((EYE[0] + .004, EYE[1], EYE[2] + .003), .0340), .018, mirror=True); m.add(chain([h(.060, .8560, .4160), h(.083, .8590, .3960), h(.095, .8510, .3680)], [.0065, .010, .0065]), 'head', .022, mirror=True)
    m.add(ear(-.10, .52), 'ear', .028, mirror=True); m.add(ear(.50, 1.0), 'ear2', .0, mirror=True)
    m.add(chain([(0, .576, -.285), (0, .552, -.348)], [.036, .036], .02), 'tail', .03); m.add(chain([(0, .552, -.348), (0, .496, -.392)], [.036, .036], .02), 'tail2', .02); m.add(chain([(0, .496, -.392), (0, .432, -.414)], [.036, .025], .02), 'tail3', .02)
    # legs: a woolly shoulder, thin straight bones, big knees and hocks, little split hooves
    m.add(ell((.076, .455, .158), (.057, .105, .078)), 'farm', .06, mirror=True); m.add(cone((.079, .395, .135), (.080, .245, .150), .045, .0262), 'fleg', .035, mirror=True); m.add(ell((.080, .221, .158), (.0295, .0360, .0315)), 'fpaw', .016, mirror=True)
    m.add(cone((.080, .196, .154), (.080, .090, .158), .0212, .0188), 'fpaw', .016, mirror=True); m.add(ell((.080, .078, .158), (.0242, .0250, .0245)), 'fpaw', .012, mirror=True); m.add(cone((.080, .070, .160), (.080, .046, .170), .0205, .0215), 'fpaw', .010, mirror=True)
    m.add(ell((.078, .445, -.184), (.065, .125, .100)), 'thigh', .06, mirror=True); m.add(ell((.086, .370, -.138), (.051, .070, .072)), 'thigh', .05, mirror=True); m.add(cone((.088, .350, -.143), (.084, .240, -.251), .048, .0265), 'shank', .035, mirror=True)
    m.add(ell((.083, .230, -.263), (.0265, .0350, .0330)), 'hock', .018, mirror=True); m.add(ell((.083, .247, -.281), (.0175, .0235, .0185)), 'hock', .016, mirror=True); m.add(cone((.083, .206, -.257), (.083, .092, -.237), .0220, .0195), 'hock', .016, mirror=True)
    m.add(ell((.083, .080, -.235), (.0242, .0250, .0245)), 'hpaw', .012, mirror=True); m.add(cone((.083, .072, -.233), (.083, .046, -.223), .0205, .0215), 'hpaw', .010, mirror=True)
    for x, z, b in ((.080, .175, 'fpaw'), (.083, -.219, 'hpaw')):
        for d in (-1, 1): m.add(cone((x + d * .0125, .040, z), (x + d * .0135, .0165, z + .017), .0165, .0165), b, .005 if d < 0 else .003, mirror=True)
    m.curl = Curls(m, lambda p: .033 + .007 * smooth(.70, .60, p[:, 1]) * smooth(.36, .46, p[:, 1]) - .003 * smooth(-.31, -.36, p[:, 2]), .34); m.bump(m.curl.bump)
    m.eyes = [dict(c=EYE, r=.0330, look=(.79, .10, .60))]; m.head = h(0, .80, .42)
    m.fur = {b: .010 for b in 'hips spine chest neck head jaw ear ear2 tail tail2 tail3 farm fleg fpaw thigh shank hock hpaw'.split()}
    def furmap(q, n):
        w = woolly(q); u, wd, on = on_ear(q); inn = smooth(-.1, .4, n[:, 2]); return mix(1.25 * mix(1, .6, smooth(.70, .60, q[:, 1]) * smooth(.12, .06, q[:, 1])), 2.0, w) * (1 - on * np.maximum(.3 * inn, .70 * smooth(.62, .98, wd))) * mix(.28, 1, smooth(.038, .074, ln(q - V(*EYE)))) * mix(.65, 1, smooth(.05, .10, ln(q - V(*h(0, .736, .506)))))
    m.furmap = furmap
    m.flow = dict(hips=(0, -.4, -1), spine=(0, -.4, -1), chest=(0, -.6, -.8), neck=(0, -.8, -.5), head=(0, .35, -1), jaw=(0, -.3, -1), ear=(1, -.2, -.1), ear2=(1, -.25, -.1), tail=(0, -1, -.6), tail2=(0, -1, -.5), tail3=(0, -1, -.3), farm=(0, -1, -.2), fleg=(0, -1, -.1), fpaw=(0, -1, 0), thigh=(0, -1, -.3), shank=(0, -1, -.3), hock=(0, -1, 0), hpaw=(0, -1, .1))
    def flow(p, n, C):
        w = woolly(p)[:, None]; K = m.curl.comb(p, n); K = K / np.maximum(ln(K), 1)[:, None]; T = C - n * np.einsum('ij,ij->i', C, n)[:, None]; T = around_eye(p, n, T / np.maximum(ln(T), .2)[:, None]); return .25 * (T * (1 - w) + K * w)
    m.flowmap = flow
    m.bare = [(SLIT, .0085, .008), (EYE, .0355, .014), (LIPS, .003, .013, .30), (PHIL, .005, .010, .1), ((.080, .018, .182), .026, .012), ((.083, .018, -.213), .026, .012)]
    m.gloss = [((.080, .016, .184), .030, .010, .45), ((.083, .016, -.211), .030, .010, .45)]; m.focus = [(h(0, .738, .500), .105, 2.2), (h(0, .744, .522), .042, 1.8)]; m.thin = dict(ear=.8, ear2=1.0)
    m.meta = dict(gait=dict(cad=3.3, reach=.20, back=.22, bounce=.090, pitch=10, flex=7, bound=.05, lead=.07, fore=.48, duty=.28, liftF=.15, liftH=.12, flop=1.8, wag=1.3, tail=1.4, tailUp=-12, lidOpen=62), look=dict(dense=16, lean=.38, pupil=.72, plush=.90))
    snap = m.snap; m.snap = lambda v, it=3: trim(snap(v, it)) if len(v) > 2000 else snap(v, it)
    return m
def base(p, n): sg = np.where(p[:, 0] < 0, -1, 1).astype(F)[:, None] * V(1, 0, 0) + V(0, 1, 1); q = p * sg; nq = n * sg; u, wd, on = on_ear(q); return q, u, wd, on, on * smooth(-.05, .40, nq @ EAR.R[:, 2])
def wool(p, m, hi, lo, deep):
    """every lock: pale on the roll, one darker groove winding into its middle, fine fibres along it, dark between the locks"""
    i, u, t, l, s, g = m.curl.roll(p); c = mix(np.broadcast_to(V(*lo), p.shape), V(*hi), np.clip(.50 + .32 * m.curl.B[i] + .30 * g * smooth(.05, .2, l), 0, 1)); return mix(c, V(*deep), np.clip((1 - smooth(.0, .24, t)) * .72 + .50 * smooth(.30, .0, s) * smooth(.45, .12, l) * smooth(.0, .06, l), 0, 1))
def face(c, q, m, nose, line, rim, hoof):
    slit = near_line(q, SLIT); c = mix(c, V(*rim), smooth(.0430, .0355, ln(q - V(*EYE))) * .85); c = mix(c, V(*nose), smooth(.021, .009, slit) * .9); c = mix(c, V(*nose), smooth(.014, .005, near_line(q, m.line(PHIL))) * .8); c = mix(c, V(*line), smooth(.0034, .0010, near_line(q, m.line(LIPS))) * (.35 + .40 * smooth(.405, .455, q[:, 2])))
    c = mix(c, V(*line), smooth(.0036, .0012, near_line(q, m.line(PHIL))) * .8); c = mix(c, V(*nose) * V(.26, .20, .19), smooth(.0070, .0044, slit)); return mix(c, V(*hoof), smooth(.047, .036, q[:, 1]) * .95)
def cream(p, n, m):
    q, u, wd, on, inn = base(p, n); k = woolly(p); w = fbm(p * 9, 3, 2) - .5; c = mix(np.broadcast_to(V(.970, .948, .908), p.shape), V(.935, .900, .845), smooth(.4, .8, fbm(p * 7, 3))); c = mix(c, V(.88, .79, .70), smooth(.24, .10, q[:, 1] + w * .06) * .6)
    c = mix(c, wool(p, m, (.985, .974, .948), (.950, .926, .880), (.850, .790, .710)), k); c = mix(c, V(.92, .70, .63), inn * smooth(1.0, .5, wd) * .8); c = mix(c, V(.92, .79, .73), smooth(.066, .028, ln(q - V(*h(0, .736, .521)))) * .7)
    return face(c, q, m, (.82, .62, .585), (.50, .35, .32), (.62, .49, .44), (.24, .20, .185))
def valais(p, n, m):
    q, u, wd, on, inn = base(p, n); k = woolly(p); w = fbm(p * 12, 3, 2) - .5; x, y, z = unh(p).T; blk = V(.140, .120, .118); c = mix(np.broadcast_to(V(.955, .938, .902), p.shape), V(.91, .88, .83), smooth(.4, .8, fbm(p * 7, 3)))
    c = mix(c, wool(p, m, (.985, .978, .960), (.950, .935, .902), (.845, .805, .755)), k); zt = .434 - .040 * smooth(.02, .06, x); f = np.maximum(smooth(zt - .012, zt + .010, z + w * .03) * (y > .66), smooth(.056, .043, ln((q - V(*EYE)) * V(.75, 1, .8)) + w * .02))
    g = p[:, 1]; knee = np.maximum(smooth(.046, .032, np.abs(g - .228) + w * .05 + .012 * (1 - n[:, 2] * np.sign(p[:, 2]))), smooth(.100, .075, g + w * .05)) * (g < .32)
    c = mix(c, blk, np.maximum(np.maximum(f * (1 - k * .8), knee), on)); c = mix(c, V(.30, .22, .215), inn * smooth(1.0, .5, wd) * .7); return face(c, q, m, (.200, .168, .165), (.07, .055, .055), (.085, .07, .07), (.13, .11, .105))
def cocoa(p, n, m):
    q, u, wd, on, inn = base(p, n); k = woolly(p); w = fbm(p * 9, 3, 2) - .5; c = mix(np.broadcast_to(V(.375, .268, .200), p.shape), V(.285, .200, .150), smooth(.4, .8, fbm(p * 7, 3))); c = mix(c, V(.25, .175, .130), smooth(.24, .10, q[:, 1] + w * .06) * .7)
    c = mix(c, wool(p, m, (.595, .455, .345), (.475, .345, .250), (.330, .230, .165)), k); c = mix(c, V(.58, .42, .36), inn * smooth(1.0, .5, wd) * .7); c = mix(c, V(.30, .20, .165), smooth(.060, .025, ln(q - V(*h(0, .736, .521)))) * .7)
    return face(c, q, m, (.34, .23, .205), (.12, .08, .07), (.13, .085, .065), (.15, .12, .105))
LOOKS = {
    'a': dict(zh='奶白', en='Cream', color=cream, iris=(.060, .032, .017), lid=(.70, .59, .50)),
    'b': dict(zh='黑鼻羊', en='Blacknose', color=valais, iris=(.150, .078, .030), lid=(.018, .014, .014)),
    'c': dict(zh='可可', en='Cocoa', color=cocoa, iris=(.070, .034, .016), lid=(.085, .036, .018)),
}
