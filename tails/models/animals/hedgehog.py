"""Hedgehog. A round low body under a cap of real quills (thin cones in the mesh, pale with a dark band and a light tip, criss-crossing), a soft furry face with a pointed snout, a wet nose, small round ears, tiny legs.
The quills are not part of the distance function: they are put onto the thinned mesh, hang on the bones of the skin they stand on, and all share a narrow strip at the edge of the picture (see Quills)."""
from sdfkit import *
from scipy.spatial import cKDTree
TRIS = 5400; STEP = .006
EYE = (.0640, .3870, .3390); ER = .0315; NOSE = (0, .3240, .4790)
PHIL = [(0, .3080, .4840), (0, .2960, .4760)]; LIPS = [(0, .2960, .4760), (.0090, .2900, .4660), (.0210, .2885, .4470), (.0340, .2940, .4220), (.0460, .3050, .3960), (.0520, .3150, .3800)]
EARB, EART = (.090, .430, .250), (.132, .506, .238)
def edge(q):
    """how far inside the quilled part a point is (> 0 inside): back, sides and forehead; not the face, belly and legs"""
    x, y, z = np.moveaxis(q, -1, 0); f = .150 + np.clip(y - .235, -.1, .3) * .82 - .020 * smooth(.05, .0, np.abs(x)) * smooth(.40, .45, y); return np.minimum(f - z, (y - .178 - .035 * smooth(.02, .14, z) + .015 * smooth(-.15, -.30, z)) * 1.1)
class Quills:
    CELLS, STRIP = 32, .062                                                                       # the strip of the picture that holds the quills
    def __init__(s, m, gap=.0208, seed=4):
        s.m = m; v, f = m.mesh(.010); q = np.abs(v) * V(1, 0, 0) + v * V(0, 1, 1); e = edge(q); near_ear = near_line(q, [EARB, EART]); ok = (e > .004) & (near_ear > .034); v, q, e = v[ok], q[ok], e[ok]; g = np.random.default_rng(seed); C = np.zeros((0, 3), F); E = []; Q = []
        for i in g.permutation(len(v)):
            if len(C) == 0 or (((C - v[i]) ** 2).sum(1) > (gap * g.uniform(.85, 1.15)) ** 2).all(): C = np.concatenate([C, v[i:i + 1]]); E.append(e[i]); Q.append(q[i])
        C = m.snap(C, 10); N = m.grad(C); E, Q = np.array(E, F), np.array(Q, F); n = s.n = len(C); fore = smooth(.10, .24, C[:, 2])
        back = np.stack([C[:, 0] * .6, .12 + 0 * E, -1 + 0 * E], 1) * (.34 + .40 * fore)[:, None]; low = smooth(.34, .20, C[:, 1])[:, None] * V(0, -.18, -.1); D = N + back + low + g.normal(size=(n, 3)) * .20; D = (D / ln(D)[:, None]).astype(F)
        neck = 1 - .50 * smooth(.050, .022, np.abs((C[:, 1] - .315) * .58 + (C[:, 2] - .185) * .81)); L = s.L = (neck * (.092 - .042 * fore) * (.62 + .38 * smooth(.0, .055, E)) * g.uniform(.82, 1.14, n)).astype(F); R = .0062 * (1 - .22 * fore) * g.uniform(.88, 1.12, n); s.A = C - D * .008; s.B = C + D * L[:, None]; s.D = D; s.C = C
        a = np.cross(D, g.normal(size=(n, 3))); a = a / ln(a)[:, None]; b = np.cross(D, a); th = np.arange(3) * 2.0944; rad = a[:, None] * np.cos(th)[None, :, None] + b[:, None] * np.sin(th)[None, :, None]
        s.v = np.concatenate([s.A[:, None] + rad * R[:, None, None], s.B[:, None]], 1).reshape(-1, 3).astype(F); nn = rad + D[:, None] * .1; s.nrm = np.concatenate([nn / ln(nn)[..., None], D[:, None]], 1).reshape(-1, 3).astype(F)
        s.f = (np.arange(n)[:, None, None] * 4 + np.array([[0, 1, 3], [1, 2, 3], [2, 0, 3]])).reshape(-1, 3); c = np.arange(n) % s.CELLS; s.last = {}
        for i in range(n): s.last[c[i]] = i                                                        # later quills paint over earlier ones in the picture
        s.uv = np.stack([np.stack([(c + k) / s.CELLS for k in (.12, .88, .5, .5)], 1), np.broadcast_to(1 - s.STRIP + s.STRIP * np.array([.14, .14, .14, .92]), (n, 4))], -1).reshape(-1, 2).astype(F)
        t = np.linspace(0, 1, 24); s.tree = cKDTree((s.A[:, None] * (1 - t)[None, :, None] + s.B[:, None] * t[None, :, None]).reshape(-1, 3)); print('quills', n, flush=True)
    def where(s, p):
        """(which quill, how far along it) for points of the picture; on = is a quill and not skin"""
        d, i = s.tree.query(p); i = i // 24; u = np.einsum('ij,ij->i', p - s.A[i], s.B[i] - s.A[i]) / ln(s.B[i] - s.A[i]) ** 2; return i, np.clip(u, 0, 1)
    def install(s):
        """bake.py thins and unfolds the skin alone; these hooks (each works once) add the quills afterwards"""
        import fast_simplification as fs, xatlas; m, K = s.m, len(s.v); simp, Atlas = fs.simplify, xatlas.Atlas; snap, grad, weights = m.snap, m.grad, m.weights; q = s
        def simplify(*a, **k): fs.simplify = simp; v, f = simp(*a, **k); return np.concatenate([v, s.v]), np.concatenate([f, s.f + len(v)]).astype(f.dtype)
        class At:
            def __init__(a): a.a = Atlas(); xatlas.Atlas = Atlas
            def add_mesh(a, v, f, n): a.nb = len(v) - K; a.a.add_mesh(v[:-K], f[(f < a.nb).all(1)], n[:-K])
            def generate(a, co, po): a.a.generate(co, po)
            chart_count = property(lambda a: a.a.chart_count)
            def __getitem__(a, i): vm, ft, uv = a.a[i]; return np.concatenate([vm.astype(int), a.nb + np.arange(K)]), np.concatenate([ft.astype(int), s.f + len(vm)]), np.concatenate([uv * (1 - s.STRIP), s.uv])
        fs.simplify = simplify; xatlas.Atlas = At; s.big = None
        def sn(v, it=3):
            if len(v) < 3000: return snap(v, it)
            s.big = len(v); return np.concatenate([snap(v[:-K], it), s.v])
        def gr(p, e=.0015): return np.concatenate([grad(p[:-K], e), s.nrm]) if len(p) == s.big else grad(p, e)
        def we(v, f, *a): nb = len(v) - K; W = weights(v[:-K], f[(f < nb).all(1)], *a); j = cKDTree(v[:-K]).query(s.C)[1]; return np.concatenate([W, np.repeat(W[j], 4, 0)])
        m.snap, m.grad, m.weights = sn, gr, we
def model():
    m = Model('hedgehog')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .270, -.190)); m.bone('spine', 'hips', (0, .290, -.050)); m.bone('chest', 'spine', (0, .275, .090))
    m.bone('neck', 'chest', (0, .315, .150)); m.bone('head', 'neck', (0, .335, .205)); m.bone('jaw', 'head', (0, .315, .330))
    m.bone('ear', 'head', (.096, .440, .249), mirror=True); m.bone('ear2', 'ear', (.114, .475, .243), mirror=True)
    m.bone('tail', 'hips', (0, .200, -.330)); m.bone('tail2', 'tail', (0, .190, -.342)); m.bone('tail3', 'tail2', (0, .182, -.352))
    m.bone('farm', 'chest', (.092, .200, .135), mirror=True); m.bone('fleg', 'farm', (.102, .125, .108), mirror=True); m.bone('fpaw', 'fleg', (.104, .044, .132), mirror=True)
    m.bone('thigh', 'hips', (.092, .205, -.185), mirror=True); m.bone('shank', 'thigh', (.112, .138, -.135), mirror=True); m.bone('hock', 'shank', (.112, .086, -.212), mirror=True); m.bone('hpaw', 'hock', (.112, .030, -.188), mirror=True)
    # body: a ball that is a little longer than high
    m.add(ell((0, .276, -.150), (.186, .176, .198)), 'hips', 0); m.add(ell((0, .284, -.040), (.192, .180, .220)), 'spine', .12); m.add(ell((0, .278, .090), (.165, .168, .165)), 'chest', .12)
    m.add(cone((0, .310, .100), (0, .345, .205), .150, .130), 'neck', .10); m.add(ball((0, .205, -.322), .020), 'tail', .02); m.add(ball((0, .194, -.336), .016), 'tail2', .01); m.add(ball((0, .184, -.347), .012), 'tail3', .01)
    # head: a wide soft skull that runs out into a pointed, slightly turned-up snout
    m.add(ell((0, .358, .228), (.134, .122, .124)), 'head', .06); m.add(ell((.062, .322, .270), (.070, .066, .078)), 'head', .05, mirror=True); m.add(cone((0, .346, .300), (0, .316, .440), .078, .0265), 'head', .05); m.add(ell((.012, .303, .440), (.019, .015, .026)), 'head', .02, mirror=True)
    m.add(cone((0, .308, .330), (0, .291, .430), .042, .0165), 'jaw', .02); m.add(ell(NOSE, (.0235, .0195, .0190)), 'head', .007); m.cut(ball((.0100, .3215, .4975), .0036), .006, mirror=True)
    m.cut(chain(LIPS[:5], [.0024, .0028, .0028, .0026, .0012]), .008, mirror=True); m.cut(chain(PHIL, [.0016, .0020]), .005)
    m.cut(ball((EYE[0] + .003, EYE[1], EYE[2] + .004), ER + .0006), .016, mirror=True); m.add(chain([(.043, .4190, .352), (.068, .4240, .343), (.090, .4120, .322)], [.006, .008, .006]), 'head', .022, mirror=True)
    ep = lambda u: np.sqrt(np.clip(1 - (np.clip(u, 0, 1) * 1.50 - .50) ** 2, 0, 1)) * (.84 + .16 * np.clip(u * 3, 0, 1))
    m.add(leaf(EARB, EART, (.84, -.45, -.10), .0400, .0125, cup=.46, bend=.06, prof=ep), 'ear', .022, mirror=True); m.add(ell((.120, .488, .243), (.016, .012, .008)), 'ear2', .012, mirror=True)
    # tiny legs, long toes
    m.add(cone((.086, .205, .135), (.102, .125, .112), .056, .036), 'farm', .05, mirror=True); m.add(cone((.102, .125, .110), (.104, .054, .134), .033, .024), 'fleg', .03, mirror=True); m.add(ell((.105, .029, .146), (.031, .024, .032)), 'fpaw', .02, mirror=True)
    m.add(ell((.086, .195, -.182), (.066, .086, .086)), 'thigh', .06, mirror=True); m.add(cone((.108, .145, -.145), (.112, .092, -.202), .042, .028), 'shank', .04, mirror=True); m.add(cone((.112, .092, -.206), (.112, .044, -.190), .026, .023), 'hock', .02, mirror=True); m.add(ell((.113, .027, -.168), (.031, .022, .042)), 'hpaw', .02, mirror=True)
    for x, z, L, b in ((.105, .160, .036, 'fpaw'), (.113, -.144, .034, 'hpaw')):
        for d, k in ((-.021, .8), (-.007, 1), (.008, 1), (.022, .8)): m.add(cone((x + d * .7, .0215, z), (x + d, .0110, z + L * k), .0115, .0080), b, .007, mirror=True)
    m.quills = Quills(m); mesh = m.mesh
    def mesh2(h=.01): v, f = mesh(h); m.quills.install(); return v, f
    m.mesh = mesh2
    m.eyes = [dict(c=EYE, r=ER, look=(.52, .12, .85))]; m.head = (0, .37, .30)
    m.fur = dict(hips=.034, spine=.034, chest=.034, neck=.034, head=.0215, jaw=.013, ear=.0065, ear2=.0055, tail=.012, tail2=.010, tail3=.010, farm=.022, fleg=.012, fpaw=.006, thigh=.026, shank=.016, hock=.010, hpaw=.006)
    def furmap(q, n):
        e = edge(q); k = 1 + .55 * smooth(.075, .02, ln((q - V(.115, .300, .235)) * V(.8, 1, .8))) - .60 * smooth(.13, .05, ln((q - V(0, .320, .480)) * V(1, 1, .8))) * (q[:, 2] > .3); k = k * mix(.35, 1, smooth(.036, .072, ln(q - V(*EYE)))); k = np.where(e > 0, mix(k, .95 + .3 * (q[:, 2] > .15), smooth(0, .03, e)), k)
        if len(q) == m.quills.big: k[-len(m.quills.v):] = 0
        return k
    m.furmap = furmap
    m.flow = dict(hips=(0, -.4, -1), spine=(0, -.4, -1), chest=(0, -.5, -1), neck=(0, -.3, -1), head=(0, .15, -1), jaw=(0, -.3, -1), ear=(.4, 1, 0), ear2=(.4, 1, 0), tail=(0, -.6, -1), tail2=(0, -.6, -1), tail3=(0, -.6, -1), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -.4, .9), thigh=(0, -.9, -.5), shank=(0, -1, -.3), hock=(0, -1, 0), hpaw=(0, -.3, .9))
    def flowmap(v, n, C):
        q = np.abs(v) * V(1, 0, 0) + v * V(0, 1, 1); d = v - V(0, .335, .540); d = d / (ln(d)[:, None] + 1e-6); k = smooth(.15, .22, v[:, 2]) * smooth(.24, .29, v[:, 1]); C = mix(C, d, k); s = np.where(v[:, :1] < 0, -1, 1) * V(1, 0, 0) + V(0, 1, 1); a = v - V(*EYE) * s; l = ln(a); C = mix(C, a / np.maximum(l, 1e-3)[:, None], smooth(.066, .040, l) * .8)
        C = C - n * np.einsum('ij,ij->i', C, n)[:, None]; C = C / np.maximum(ln(C), .3)[:, None]; return .25 * C * mix(1, .45, smooth(-.01, .02, edge(q)))[:, None]      # under the quills the coat stands up
    m.flowmap = flowmap
    m.bare = [(NOSE, .0240, .009), (EYE, ER + .0020, .013), (LIPS[:5], .003, .010, .2), (PHIL, .003, .007, .15), ([(.085, .012, .185), (.128, .012, .185)], .012, .012), ([(.092, .012, -.120), (.136, .012, -.120)], .012, .012)]
    m.gloss = [(NOSE, .0235, .005, 1.0)]; m.focus = [((0, .305, .455), .095, 2.2)]; m.thin = dict(ear=.6, ear2=.8)
    m.meta = dict(gait=dict(cad=4.7, reach=.34, back=.34, bounce=.022, pitch=3.5, flex=5, bound=.42, lead=.46, fore=.30, duty=.42, liftF=.16, liftH=.15, roll=7, head=.9, flop=.5, tail=0, wag=0, lidOpen=62, crouch=.004), look=dict(dense=10.5, lean=.70, pupil=.70, fuzz=1.0))
    return m
def paint(bands, under, under2, face, mask, belly, feet, skin, line=(.17, .11, .09), nose=(.080, .066, .066), masked=.8, tone=.10):
    under, under2, face, mask, belly, feet, skin, line, nose = [V(*a) for a in (under, under2, face, mask, belly, feet, skin, line, nose)]; bu = [b[0] for b in bands]; bc = np.array([b[1] for b in bands], F)
    def f(p, n, m):
        q = np.abs(p) * V(1, 0, 0) + p * V(0, 1, 1); x, y, z = q.T; w = fbm(p * 11, 3, 2) - .5; w2 = fbm(p * 60, 2, 7) - .5; e = edge(q)
        c = mix(np.broadcast_to(face, p.shape), belly, smooth(.24, .16, y + w * .05)); c = mix(c, face * V(.90, .86, .80), .6 * smooth(-.05, .35, w)); lg = smooth(.115, .070, y + w * .03); c = mix(c, feet, lg)
        c = mix(c, mask, masked * smooth(.034, .012, np.abs(x - .062 + .25 * (.46 - z)) + w * .02) * smooth(.29, .32, z) * smooth(.445, .425, z) * smooth(.335, .352, y + .22 * (z - .34)));                        # the darker mask from the eye toward the nose
        c = mix(c, mask, masked * .45 * smooth(.018, .006, np.abs(x)) * smooth(.36, .42, z) * smooth(.325, .335, y))
        k = smooth(-.004, .012, e + w * .012); c = mix(c, mix(np.broadcast_to(under, p.shape), under2, smooth(-.05, .25, w2)), k)
        u = smooth(.440, .455, y) * smooth(.052, .042, ln((q - V(.112, .470, .242)))) * smooth(-.01, .008, y - .430); c = mix(c, skin, u * .85); c = mix(c, skin, smooth(.036, .022, y) * .85)
        ey = ln(q - V(*EYE)); c = mix(c, line * .55, smooth(ER + .0085, ER + .0025, ey) * .95); nn = ln((q - V(*NOSE)) * V(1, 1.15, 1)); c = mix(c, nose, smooth(.0275, .0232, nn)); c = mix(c, line * .8, smooth(.0045, .0016, near_line(q, m.line(LIPS[:5]))) * .85); c = mix(c, line * .8, smooth(.0036, .0014, near_line(q, m.line(PHIL))) * .8)
        far = m.sdf(p) > .0035; i, t = m.quills.where(p[far]); g = np.random.default_rng(8); sh = g.uniform(-.055, .055, m.quills.n)[i]; tn = g.uniform(1 - tone, 1 + tone, m.quills.n)[i]; t = np.clip(t + sh, 0, 1); c[far] = np.stack([np.interp(t, bu, bc[:, a]) for a in range(3)], 1) * tn[:, None]
        return c
    return f
def quill(root, base, band, tip, a=.50, b=.80): return [(0, root), (.12, root), (.26, base), (a - .05, base), (a + .05, band), (b - .04, band), (b + .05, tip), (1, tip)]
LOOKS = {
    'a': dict(zh='奶棕', en='Brown', color=paint(quill((.52, .39, .27), (.920, .820, .660), (.300, .195, .130), (.975, .920, .815), .46, .70), (.430, .310, .210), (.620, .480, .340), (.930, .845, .715), (.520, .375, .265), (.950, .885, .780), (.760, .620, .500), (.660, .520, .450)), iris=(.050, .022, .012), lid=(.30, .17, .09)),
    'b': dict(zh='雪花', en='Snowflake', color=paint(quill((.68, .60, .53), (.970, .945, .905), (.640, .545, .470), (.985, .970, .945), .56, .76), (.700, .620, .540), (.840, .770, .690), (.975, .950, .910), (.850, .770, .690), (.985, .970, .945), (.920, .790, .730), (.900, .680, .630), masked=.55, tone=.05, nose=(.150, .105, .105)), iris=(.055, .024, .014), lid=(.62, .50, .40)),
    'c': dict(zh='椒盐巧克力', en='Dark chocolate', color=paint(quill((.150, .105, .085), (.760, .690, .600), (.110, .080, .068), (.940, .905, .845), .36, .68), (.170, .120, .098), (.300, .215, .165), (.770, .680, .575), (.260, .185, .150), (.800, .720, .620), (.300, .220, .180), (.340, .245, .215)), iris=(.050, .022, .012), lid=(.120, .070, .045)),
}
