"""Elephant calf, a few weeks old. A barrel on four columns, a high forehead with two bumps and a mop of baby hair, big thin ears on an upright hinge, small kind eyes with long lashes, a short soft trunk with rings and two fingers, a thin tail with a brush. Bare, dusty, wrinkled skin with a little down on head and back."""
from sdfkit import *
from sdfkit import _hash
from animals.cat import ring
TRIS = 8400; STEP = .0055
EYE = (.1290, .7175, .4850); ER = .0335; LOOK = (.52, .05, .85)
TRUNK = [(0, .716, .486), (0, .642, .566), (0, .562, .612), (0, .478, .628), (0, .400, .625), (0, .338, .634), (0, .297, .666), (0, .290, .706)]; TR = [.098, .082, .069, .0590, .0510, .0455, .0420, .0400]
LIPS = [(.030, .598, .560), (.060, .604, .534), (.086, .619, .505), (.105, .640, .476)]
# skin folds, laid onto the surface like the mouth: points, half width, depth
FOLDS = [([(.050, .500, .335), (.120, .545, .285), (.168, .625, .225), (.165, .705, .165)], .0062, .75), ([(.035, .430, .345), (.120, .455, .300), (.188, .530, .215), (.200, .615, .120)], .0060, .60),
    ([(.200, .305, .100), (.226, .390, .080), (.236, .480, .070), (.222, .560, .055)], .0062, .70), ([(.190, .285, .075), (.222, .345, .050), (.236, .410, .030)], .0050, .50),
    ([(.095, .312, .262), (.150, .300, .245), (.200, .318, .180), (.212, .345, .120)], .0060, .70), ([(.200, .290, -.085), (.232, .380, -.105), (.240, .480, -.125), (.212, .590, -.165)], .0066, .75), ([(.195, .275, -.120), (.226, .345, -.145), (.236, .430, -.180), (.222, .520, -.215)], .0056, .60),
    ([(.010, .400, -.470), (.070, .360, -.455), (.135, .350, -.415), (.190, .380, -.345)], .0068, .85), ([(.030, .462, -.480), (.085, .425, -.470), (.150, .425, -.420), (.205, .460, -.335)], .0058, .60), ([(.070, .535, -.470), (.130, .505, -.445), (.185, .520, -.380), (.215, .560, -.290)], .0052, .45), ([(.060, .312, -.400), (.125, .300, -.385), (.190, .312, -.320)], .0056, .60),
    ([(.066, .768, .524), (.104, .782, .506), (.140, .772, .474), (.160, .748, .440)], .0040, .70), ([(.070, .794, .512), (.112, .808, .490), (.148, .798, .452)], .0040, .45), ([(.088, .676, .528), (.120, .664, .505), (.150, .676, .460)], .0040, .60), ([(-.02, .762, .528), (.02, .762, .528), (.058, .752, .530)], .0042, .55), ([(-.03, .790, .524), (.012, .794, .522), (.052, .786, .520)], .0036, .35),
    ([(.165, .700, .405), (.168, .660, .385), (.150, .615, .365), (.110, .580, .370)], .0050, .55)]
FF, FH = (.136, .0, .192), (.140, .0, -.238); RF, RH = .0815, .0775                                                               # feet: middle, half width
NAILS = [('fpaw', FF, RF, (-64, -32, 0, 32, 64)), ('hpaw', FH, RH, (-50, -17, 17, 50))]
TAIL = [(0, .610, -.405), (0, .566, -.452), (0, .488, -.476), (0, .398, -.480), (0, .318, -.474), (0, .272, -.468)]; TLR = [.0255, .0200, .0165, .0145, .0130, .0110]
# an ear lies in its own plane: a = outward from the hinge, b = up, w = toward the front
EARH, EARA, EARU = V(.140, .752, .338), norm(V(.86, .06, -.50)), V(-.10, 1, .08)
EAR = [(.000, .108), (.044, .158), (.112, .180), (.184, .166), (.238, .114), (.256, .040), (.244, -.040), (.212, -.106), (.168, -.157), (.121, -.186), (.080, -.172), (.040, -.122), (.000, -.074)]; EC = V(.120, -.004)
def eframe(): ax = EARA; ay = norm(EARU - ax * float(ax @ EARU)); return np.stack([ax, ay, np.cross(ax, ay)], 1).astype(F)
ER_ = eframe()
def _outline():
    P = np.array(EAR, F); n = len(P); out = []
    for i in range(n):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]
        for t in np.arange(12) / 12: out.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    q = np.array(out) - EC; th = np.arctan2(q[:, 1], q[:, 0]); r = ln(q); o = np.argsort(th); th, r = th[o], r[o]; T = np.linspace(-np.pi, np.pi, 721); R = np.interp(T, np.concatenate([th - 2 * np.pi, th, th + 2 * np.pi]), np.concatenate([r, r, r])); s = np.gradient(R, T) / R; return T, R, 1 / np.sqrt(1 + s * s)
OT, OR, OS = _outline()
def earspace(q):
    """a, b on the ear, how far in front of its middle layer, and how far inside the edge (negative = outside)"""
    e = (q - EARH) @ ER_; a, b = e[..., 0], e[..., 1]; u = np.stack([a, b], -1) - EC; th = np.arctan2(u[..., 1], u[..., 0]); ins = (np.interp(th, OT, OR) - ln(u)) * np.interp(th, OT, OS); t = np.clip(a / .256, 0, 1.1)
    mid = -.030 * np.sin(np.pi * np.clip(t, 0, 1)) * .8 + .042 * t ** 3 + .032 * smooth(.095, .190, b) * smooth(.0, .06, a) - .020 * smooth(-.11, -.21, b) + .0075 * np.sin(b * 38 + a * 9 + .6) * t * t; return a, b, e[..., 2] - mid, ins
def earpart(lo, hi):
    def f(p):
        a, b, w, ins = earspace(p); th = .0062 + .0080 * np.clip(1 - a / .11, 0, 1) ** 1.5 + .0012 * smooth(.05, 0, ins); dx, dz = -ins + .003, np.abs(w) - th
        d = np.sqrt(np.maximum(dx, 0) ** 2 + np.maximum(dz, 0) ** 2) + np.minimum(np.maximum(dx, dz), 0) - .002; return np.maximum(d * .85, np.maximum(lo - a, a - hi))
    c = EARH + ER_ @ V(.12, 0, 0); f.box = (c - .24, c + .24); return f
def along(q, pts, rs=None):
    """how far along a line of points, how far from it, and its thickness there"""
    best = np.full(len(q), 9., F); at = np.zeros(len(q), F); rr = np.zeros(len(q), F); s0 = 0.
    for i, (a, b) in enumerate(zip(pts[:-1], pts[1:])):
        a, b = V(*a), V(*b); ba = b - a; L = float(np.linalg.norm(ba)); t = np.clip((q - a) @ ba / (L * L), 0, 1); d = ln(q - a - t[:, None] * ba); k = d < best; best[k] = d[k]; at[k] = s0 + t[k] * L; s0 += L
        if rs: rr[k] = rs[i] + (rs[i + 1] - rs[i]) * t[k]
    return at, best, rr
class Haired(Model):
    """single hairs (a mop on the crown, the lashes) are too thin for the voxels. Each is two ribbons back to back. They wait far away as big, twisted strips while the mesh is thinned (the size and the twist keep their points; only the pairs at both ends get lost, so these are spare), then every point goes to its place"""
    N = 6; W = dict(h=(.00150, .00030), l=(.00200, .00030)); tag = None; hairs = (); groups = ()                                                              # hairs: (root, direction, length, bend, where its flat side looks) on the left side
    def curve(s, i, t):
        a, d, L, bend, _ = s.hairs[i % len(s.hairs)]; t = np.asarray(t, F)[:, None]; return ((V(*a) + norm(d) * L * t + V(*bend) * L * t * np.abs(t)) * V(1 if i < len(s.hairs) else -1, 1, 1)).astype(F)
    def near(s, p, k): return np.min([near_line(p, s.curve(i, np.linspace(0, 1, 7))) for i in range(2 * len(s.hairs)) if s.groups[i % len(s.groups)] == k], 0)
    def mesh(s, step=.01):
        v, f = Model.mesh(s, step); vs, fs, c, N = [v], [f], len(v), s.N; T = np.array([t for k in range(0, 2 * N - 2, 2) for t in ((k, k + 1, k + 2), (k + 1, k + 3, k + 2))], np.int32)
        for i in range(4 * len(s.hairs)): vs.append(np.array([[2 * k, 10 * i + e, 500 + (3 if k % 2 else -3) * (1 + .5 * e)] for k in range(N) for e in (-1, 1)], F)); fs.append((T if i % 2 == 0 else T[:, ::-1]) + c); c += 2 * N
        return np.concatenate(vs), np.concatenate(fs)
    def snap(s, v, it=3):
        w = v[:, 2] > 90
        if not w.any(): return Model.snap(s, v, it)
        r = v.copy(); r[~w] = Model.snap(s, v[~w], it); g = np.zeros_like(v); who = np.round(v[:, 1] / 10).astype(int)
        for i in np.unique(who[w]):
            k = w & (who == i); j = i // 2; t = np.clip((v[k, 0] / 2 - 1) / (s.N - 3), 0, 1); W = s.W[s.groups[j % len(s.hairs)]]; lk = norm(s.hairs[j % len(s.hairs)][4]) * V(1 if j < len(s.hairs) else -1, 1, 1); q = s.curve(j, t); d = s.curve(j, t + .05) - s.curve(j, t - .05); a = np.cross(d, lk); a /= ln(a)[:, None] + 1e-9
            r[k] = q + a * (np.sign(v[k, 1] - 10 * i) * (W[0] + (W[1] - W[0]) * t))[:, None]; g[k] = norm(lk * (.6 if i % 2 == 0 else -.6) + V(0, 1, .1))                        # normals lean to the light, as on hair
        s.tag = (w, g); return r
    def mine(s, v): return s.tag[0] if s.tag and len(s.tag[0]) == len(v) else np.zeros(len(v), bool)
    def grad(s, p, e=.0015):
        g = Model.grad(s, p, e); w = s.mine(p) if p.ndim == 2 else None
        if w is not None and w.any(): g[w] = s.tag[1][w]
        return g
    def weights(s, v, f, sigma=.03, smooth_it=6): W = Model.weights(s, v, f, sigma, smooth_it); w = s.mine(v); W[w] = 0; W[w, s.bone_names().index('head')] = 1; return W
def mop(q): return smooth(.140, .010, ln((q - V(0, .918, .350)) * V(.92, .80, .74)) + (fbm(q * 40, 2, 17) - .5) * .075)
def model():
    m = Haired('elephant')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .500, -.230)); m.bone('spine', 'hips', (0, .535, -.030)); m.bone('chest', 'spine', (0, .515, .155))
    m.bone('neck', 'chest', (0, .600, .235)); m.bone('head', 'neck', (0, .690, .310)); m.bone('jaw', 'head', (0, .628, .420))
    m.bone('ear', 'head', tuple(EARH), mirror=True); m.bone('ear2', 'ear', tuple(EARH + ER_ @ V(.110, 0, -.022)), mirror=True)
    for i, (k, nm) in enumerate(((1, 'trunk'), (2, 'trunk2'), (3, 'trunk3'), (4, 'trunk4'))): m.bone(nm, 'head' if i == 0 else 'trunk' if i == 1 else 'trunk%d' % i, TRUNK[k])
    m.bone('tail', 'hips', (0, .585, -.425)); m.bone('tail2', 'tail', TAIL[2]); m.bone('tail3', 'tail2', TAIL[3])
    m.bone('farm', 'chest', (.128, .400, .172), mirror=True); m.bone('fleg', 'farm', (.136, .222, .160), mirror=True); m.bone('fpaw', 'fleg', (.136, .076, .184), mirror=True)
    m.bone('thigh', 'hips', (.122, .430, -.240), mirror=True); m.bone('shank', 'thigh', (.138, .268, -.190), mirror=True); m.bone('hock', 'shank', (.140, .150, -.262), mirror=True); m.bone('hpaw', 'hock', (.140, .070, -.244), mirror=True)
    # body: a barrel, highest in the middle of the back
    m.add(ell((0, .472, -.215), (.214, .204, .222)), 'hips', 0); m.add(ell((0, .484, -.040), (.238, .222, .262)), 'spine', .13); m.add(ell((0, .472, .145), (.208, .208, .180)), 'chest', .12)
    m.add(ell((.106, .420, -.268), (.134, .168, .144)), 'hips', .08, mirror=True); m.add(ell((.108, .440, .165), (.108, .160, .118)), 'chest', .08, mirror=True)
    m.add(cone((0, .545, .165), (0, .690, .300), .176, .160), 'neck', .10)
    # head: a high dome with two bumps, full cheeks
    m.add(ell((0, .738, .358), (.174, .150, .160)), 'head', .06); m.add(ell((.072, .850, .350), (.076, .074, .092)), 'head', .040, mirror=True); m.add(ell((0, .776, .436), (.124, .092, .088)), 'head', .06)
    m.add(ell((.090, .668, .418), (.088, .080, .100)), 'head', .05, mirror=True); m.cut(ell((.186, .798, .440), (.030, .044, .056), rot(0, 28, 0)), .050, mirror=True)
    # trunk: comes out of the face as wide as the space between the eyes
    m.add(chain(TRUNK[:2], TR[:2]), 'head', .055)
    for i, b in ((1, 'trunk'), (2, 'trunk2'), (3, 'trunk3')): m.add(chain(TRUNK[i:i + 2], TR[i:i + 2]), b, .012)
    m.add(chain(TRUNK[4:], TR[4:], .01), 'trunk4', .012)
    tip = V(*TRUNK[-1]); m.add(cone(tuple(tip + V(0, .020, .010)), tuple(tip + V(0, .030, .052)), .0240, .0110), 'trunk4', .018); m.add(cone(tuple(tip + V(0, -.018, .010)), tuple(tip + V(0, -.016, .044)), .0230, .0110), 'trunk4', .016)
    m.cut(ell(tuple(tip + V(0, .003, .052)), (.0230, .0125, .0260)), .014); m.cut(ell(tuple(tip + V(.0125, .003, .036)), (.0085, .0095, .0200)), .008, mirror=True)
    # mouth: a small pointed lower lip under the trunk
    m.add(cone((0, .610, .420), (0, .578, .528), .066, .030), 'jaw', .03); m.lips = m.line(LIPS); m.cut(chain(m.lips[np.linspace(0, len(m.lips) - 1, 9).astype(int)], [.0050, .0048, .0045, .0042, .0038, .0034, .0028, .0020, .0008]), .014, mirror=True)
    # ears, eyes
    m.add(earpart(-.03, .034), 'ear', .030, mirror=True); m.add(earpart(.020, .125), 'ear', 0, mirror=True); m.add(earpart(.110, .40), 'ear2', 0, mirror=True)
    m.add(ring(tuple(V(*EYE) + norm(LOOK) * .0100), LOOK, .0375, .0085, .92, 0), 'head', .026, mirror=True); m.cut(ell(tuple(V(*EYE) + norm(LOOK) * .0032), (.0342, .0322, .0352), frame(LOOK)), .008, mirror=True)
    # legs: columns with a hint of a joint, flat round feet with nails
    m.add(cone((.118, .410, .172), (.135, .230, .163), .094, .073), 'farm', .06, mirror=True); m.add(cone((.135, .230, .163), (.136, .090, .183), .0715, .0660), 'fleg', .03, mirror=True)
    m.add(ell((.114, .385, -.236), (.100, .158, .126)), 'thigh', .07, mirror=True); m.add(cone((.132, .290, -.205), (.140, .160, -.255), .083, .0660), 'shank', .05, mirror=True); m.add(cone((.140, .160, -.255), (.140, .090, -.244), .0655, .0635), 'hock', .03, mirror=True)
    for b, c, r, A in NAILS:
        m.add(cone((c[0], .076, c[2] - .004), (c[0], .042, c[2]), r * .85, r * .95), b, .02, mirror=True); m.add(disc((c[0], .029, c[2]), (0, 1, 0), r, .029, .018), b, .018, mirror=True)
        for g in A: a = np.radians(g); m.add(ell((c[0] + np.sin(a) * r * .955, .0235, c[2] + np.cos(a) * r * .955), (.0165, .0180, .0100), rot(0, g, 0)), b, .005, mirror=True)
    m.cut(chain([(0, .555, -.462), (0, .470, -.470), (0, .370, -.452), (0, .300, -.400)], [.004, .010, .014, .010]), .050)             # the crease between the hams
    m.folds = [(m.line(P), w, k) for P, w, k in FOLDS]
    for i in (0, 7): P = m.folds[i][0]; P = P[np.linspace(0, len(P) - 1, 6).astype(int)]; m.cut(chain(P, [.0005, .0040, .0050, .0050, .0040, .0005]), .022, mirror=True)
    m.add(chain(TAIL[:3], TLR[:3], .0), 'tail', .030); m.add(chain(TAIL[2:4], TLR[2:4]), 'tail2', .006); m.add(chain(TAIL[3:], TLR[3:]), 'tail3', .006)
    # hairs
    rnd = np.random.RandomState(7); H = []; G = []
    for i in range(12):
        a = i / 11; x = float(abs(rnd.normal(0, .042))) + .003; z = .436 - .21 * a + rnd.uniform(-.010, .010); r = m.snap(np.array([[x, .910, z]], F), 14)[0]
        H.append((tuple(r - V(0, .008, 0)), (.42 * x / .04 + rnd.uniform(-.35, .35), 1.0, .75 - 1.7 * a + rnd.uniform(-.25, .25)), .034 + .026 * rnd.rand(), (rnd.uniform(-.25, .35), -.42, .35 - .8 * a), (1 if i % 2 else -1, .2, 1))); G.append('h')
    f = norm(LOOK); sd = norm(np.cross((0, 1, 0), f)); up = np.cross(f, sd)                                                        # lashes: from the edge of the lid forward over its crest, then curling up and outward
    for i, k in enumerate((-44, -27, -10, 7, 24, 41, 58, 75)):
        g = np.radians(k); e = up * np.cos(g) + sd * np.sin(g); H.append((tuple(V(*EYE) + e * .0316 + f * np.interp(k, (-40, -8, 24, 56, 72), (.0216, .0188, .0181, .0170, .0178))), tuple(e * .52 + f * .84 + sd * .16), .0215 - .0065 * abs(k - 28) / 72 + (.0022 if i % 2 else 0), tuple(e * .30 + up * .34 + sd * .16 - f * .22), tuple(f))); G.append('l')
    m.hairs, m.groups = H, G
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = (0, .72, .44)
    m.fur = dict(hips=.0045, spine=.0055, chest=.0045, neck=.0055, head=.0055, jaw=.0025, ear=.0022, ear2=.0022, trunk=.0008, trunk2=.0008, trunk3=.0008, trunk4=.0008, tail=.0040, tail2=.0060, tail3=.0100, farm=.0028, fleg=.0008, fpaw=.0008, thigh=.0030, shank=.0010, hock=.0008, hpaw=.0008)
    m.flow = dict(hips=(0, -.4, -1), spine=(0, -.3, -1), chest=(0, -.5, -.9), neck=(0, -.4, -1), head=(0, .6, -1), jaw=(0, -.3, -1), ear=(1, .1, -.5), ear2=(1, .1, -.5), trunk=(0, -1, .2), trunk2=(0, -1, 0), trunk3=(0, -1, 0), trunk4=(0, -.6, .6), tail=(0, -1, 0), tail2=(0, -1, 0), tail3=(0, -1, 0), farm=(0, -1, -.2), fleg=(0, -1, 0), thigh=(0, -1, -.3), shank=(0, -1, -.3), hock=(0, -1, 0))
    def furmap(q, n):
        crown = mop(q); back = smooth(.60, .69, q[:, 1]) * smooth(.17, .03, q[:, 0]) * smooth(.36, .26, q[:, 2]); s, d, _ = along(q, TAIL); brush = smooth(.250, .330, s) * smooth(.045, .02, d)
        return ~m.mine(q) * (1 + 8.4 * crown + .85 * back * (1 - crown) + 4.4 * brush)
    def flowmap(v, n, C):                                                                                                     # the mop stands up, falls apart in the middle and a little to the front
        q = v.copy(); q[:, 0] = np.abs(q[:, 0]); k = smooth(.0, .5, mop(q)); d = np.stack([np.sign(v[:, 0]) * smooth(0, .05, q[:, 0]) * .8, np.full(len(v), .3), (v[:, 2] - .33) * 9], 1).astype(F); return mix(C, d / np.maximum(ln(d)[:, None], .4) * .42, k)
    m.flowmap = flowmap; m.furmap = furmap; m.bare = [(EYE, ER + .004, .010), (m.lips, .004, .008, .2), (tuple(V(*TRUNK[-1]) + V(0, .004, .03)), .030, .02)] + [((c[0], .015, c[2]), r * .98, .03) for _, c, r, _ in NAILS]
    m.gloss = [([(c[0] + np.sin(np.radians(g)) * r, .023, c[2] + np.cos(np.radians(g)) * r) for g in A], .012, .008, .35) for _, c, r, A in NAILS]; m.thin = dict(ear=.35, ear2=.5)
    e = EYE; m.meta = dict(focus=[((a * e[0], e[1], e[2]), R, k) for R, k in ((.062, 1.5), (.13, 1.35)) for a in (1, -1)] + [(tuple(V(*TRUNK[-1])), .10, 1.5), ((0, .66, .52), .36, 1.35)],
        gait=dict(cad=2.75, reach=.215, back=.235, liftF=.085, liftH=.075, bounce=.017, pitch=2.2, flex=0, roll=9, fore=.25, lead=.5, bound=.5, duty=.44, head=.85, neck=0, tail=.8, tailUp=-26, wag=1.1, lidOpen=60, crouch=.006, amble=.020, fan=1, tailHang=1, tailSit=-44, tip=[0, .292, .752], flop=1), look=dict(dense=8, lean=.7, pupil=.62, plush=.70, fuzz=1.0, shellK=.6))
    return m
def worley(p, s=0):
    """cracked skin: distance to the nearest and to the second nearest of scattered points"""
    i = np.floor(p).astype(np.int64); f = (p - i).astype(F); d1 = np.full(len(p), 9., F); d2 = d1.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                x, y, z = i[:, 0] + a, i[:, 1] + b, i[:, 2] + c; d = (a + _hash(x, y, z, s) - f[:, 0]) ** 2 + (b + _hash(x, y, z, s + 7) - f[:, 1]) ** 2 + (c + _hash(x, y, z, s + 13) - f[:, 2]) ** 2
                k = d < d1; d2 = np.where(k, d1, np.minimum(d2, d)); d1 = np.where(k, d, d1)
    return np.sqrt(d1), np.sqrt(d2)
def height(m, p):
    """how deep in a wrinkle each point is, 0 to 1: folds laid by hand, rings on trunk, knees and ankles, a very fine net everywhere"""
    q = p.copy(); q[:, 0] = np.abs(q[:, 0]); x, y, z = q.T; w2 = fbm(p * 7, 2, 21) - .5; g = q + (np.stack([fbm(p * 13, 2, k) for k in (3, 4, 5)], 1) - .5) * .022; g[:, 0] = np.where(x < .03, q[:, 0], g[:, 0])
    s, d, r = along(q, TRUNK, TR); on_t = smooth(.075, .11, s) * smooth(1.75, 1.35, d / np.maximum(r, .02)); leg = smooth(.30, .24, y) * smooth(.045, .075, x) * (1 - on_t); fold = np.zeros(len(p), F)
    for P, wd, k in m.folds:
        lo, hi = P.min(0) - .03, P.max(0) + .03; i = np.where(((g > lo) & (g < hi)).all(1))[0]
        if not len(i): continue
        at, dd, _ = along(g[i], P[::2]); L = float(ln(np.diff(P[::2], axis=0)).sum()); tp = np.clip(np.sin(np.pi * np.clip(at / L, .02, .98)), 0, 1) ** .6; fold[i] = np.maximum(fold[i], k * tp * smooth(wd * (.45 + .75 * tp), 0, dd))
    ph = y / .0270 + w2 * 1.5; k = np.abs((ph % 1) - .5) * 2; zn = np.where(z > 0, z, z + .43); joint = np.maximum(smooth(.050, .012, np.abs(y - .222)), .8 * smooth(.030, .008, np.abs(y - .102))); lr = smooth(.50, .98, k) * joint * smooth(.30, .55, fbm(p * V(7, 20, 7), 2, 12)); a, b = worley(p * V(44, 50, 44), 5); fine = 1 - smooth(.0, .38, b - a)
    ph = s / (.0250 - .0055 * smooth(.1, .5, s)) + w2 * 1.5 + .10 * np.sin(np.arctan2(x, z - .6) * 3); k = np.abs((ph % 1) - .5) * 2; ring_ = smooth(.42, .98, k) ** 1.3 * np.clip(.55 + .9 * (fbm(p * V(9, 14, 9), 2, 8) - .30), 0, 1)
    return dict(off=smooth(.0008, .0020, m.sdf(p)), big=np.clip(fold + .75 * lr * leg, 0, 1) * (1 - on_t) + .9 * ring_ * on_t, fine=fine * (1 - .8 * on_t), on_t=on_t, leg=leg, s=s, d=d)
def skin(m, p, n):
    if getattr(m, 'sk', None) is not None and len(m.sk[0]) == len(p): return m.sk
    H = height(m, p); u = V(0, 1, 0) - n * n[:, 1:2]; u = u / np.maximum(ln(u)[:, None], .35); G = height(m, p + u * .0040); h = lambda o: np.clip(o['big'] + .13 * o['fine'], 0, 1.2); a, b = h(H), h(G); m.sk = (a, a - b, H); return m.sk
def paint(base, dusty, deep, pink, inner, hair, nail=(.86, .80, .74), patch=0., freck=None, spots=0., net=1.):
    base, dusty, deep, pink, inner, hair, nail = [V(*a) for a in (base, dusty, deep, pink, inner, hair, nail)]; freck = V(*freck) if freck else mix(base, deep, .3)
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); hgt, rel, H = skin(m, p, n); on_t, leg, s = H['on_t'], H['leg'], H['s']; w = fbm(p * 8, 3, 2) - .5; w2 = fbm(p * 23, 2, 6) - .5; upn = np.clip(n[:, 1], 0, 1)
        c = mix(np.broadcast_to(base, p.shape), deep, .32 * smooth(.05, .35, w + .15 * smooth(.45, .30, y))); c = mix(c, dusty, np.clip(.75 * smooth(.15, .95, upn + w * .7) * smooth(.45, .62, y) + .5 * smooth(.09, .02, y + w * .05), 0, 1))
        belly = smooth(-.35, -.85, n[:, 1] + w * .5) * smooth(.20, .27, y) * (z < .34) * (z > -.40); c = mix(c, pink, .55 * belly)
        # ears: thin and pink toward the edge, veins on the front
        a, b, ww, ins = earspace(q); ear = smooth(.015, .045, a) * smooth(-.03, .0, ins) * smooth(.045, .025, np.abs(ww)); fr = smooth(-.004, .004, ww); c = mix(c, inner, ear * fr * .75); vein = np.abs(np.sin(np.arctan2(b + .02, a + .07) * 9 + w * 5 + a * 6)); c = mix(c, inner * V(.86, .70, .70), ear * fr * smooth(.16, .02, vein) * smooth(.03, .06, a) * smooth(.01, .05, ins) * .16)
        edge = ear * smooth(.030 + .020 * fr, .003, ins + w * .06 + w2 * .02) * smooth(.01, .06, a); c = mix(c, pink, edge * (.52 + .20 * fr))
        # trunk and face: pink and freckled where the skin has lost its grey
        t = on_t * smooth(.12, .56, s); pt = np.clip(t * .75 + .35 * smooth(.10, .02, x) * smooth(.40, .47, z) * smooth(.80, .66, y), 0, 1); bl = smooth(.62 - .55 * patch, .78 - .35 * patch, pt * (.55 + .45 * patch) + w * .9 + .22); c = mix(c, pink, np.clip(bl * pt * (.45 + .5 * patch), 0, 1)); c = mix(c, pink * V(1.0, .93, .92), .75 * smooth(.040, .018, ln((q - V(*TRUNK[-1]) - V(0, .004, .044)) * V(.8, 1, 1))))
        if spots: a0 = 1.05 * on_t * smooth(-.05, .36, s) + .46 * smooth(.15, .03, x) * smooth(.45, .53, z) * smooth(.84, .72, y) * (1 - on_t) + ear * (1.05 * smooth(.080, .0, ins) + .12 * fr) * smooth(.02, .07, a); bl = smooth(.50, .60, a0 + (fbm(p * 11, 3, 33) - .5) * 1.5); pt = spots * bl; c = mix(c, pink, pt * .86)
        fk = smooth(.30, .20, worley(p * 42, 9)[0]) * smooth(.45, .62, fbm(p * 10, 2, 14)); c = mix(c, freck, fk * np.clip(bl * pt + edge, 0, 1) * (.12 + .7 * patch))
        c = mix(c, pink, .45 * smooth(.060, .022, ln((q - V(.128, .640, .455)) * V(.8, 1, 1))))                                       # warm cheeks
        # wrinkles: dark in the folds, light on the upper side
        k = net * (1 - .55 * ear); c = c * (1 - .235 * k * hgt)[:, None]; c = mix(c, c * V(1.05, .96, .94), .6 * np.clip(hgt, 0, 1) * k); c = c * (1 - np.clip(rel, -.6, .6) * .15 * k)[:, None]
        er = ln((q - V(*EYE)) * V(1, 1.08, 1)); c = c * (1 - .16 * smooth(.55, .95, np.sin(er * 470 + w * 8)) * smooth(.076, .050, er) * smooth(.038, .044, er))[:, None]; c = mix(c, deep, .62 * smooth(.054, .036, er))
        sole = smooth(.012, .004, y); c = mix(c, deep, sole * .8)
        for _, ce, r, A in NAILS:
            for g in A: g = np.radians(g); d = ln((q - V(ce[0] + np.sin(g) * r, .0225, ce[2] + np.cos(g) * r)) * V(1, .92, 1)); c = mix(c, nail, smooth(.0185, .0145, d)); c = c * (1 - .30 * smooth(.0035, .0, np.abs(d - .0185)))[:, None]
        c = mix(c, deep * .35, smooth(ER + .0084, ER + .0048, ln(q - V(*EYE))) * .94); l = near_line(q, m.lips); c = mix(c, deep, smooth(.016, .005, l) * .45); c = mix(c, deep * .45, smooth(.0056, .0022, l) * .90 * smooth(.108, .094, x))
        for k in (1,): d = ln((q - V(*TRUNK[-1]) - V(.0125, .003, .044)) * V(1, 1, .55)); c = mix(c, deep * .36, smooth(.0130, .0080, d))
        c = mix(c, hair, .74 * smooth(.02, .75, mop(q))); c = mix(c, hair, .20 * smooth(.62, .69, y) * smooth(.16, .02, x) * smooth(.34, .22, z)); st, dt, _ = along(q, TAIL); c = mix(c, hair * .55, smooth(.235, .300, st + w * .04) * smooth(.05, .03, dt))
        off = H['off']; c = mix(c, hair * .70, off * smooth(.0034, .0026, m.near(p, 'h'))); return mix(np.clip(c, 0, 1), V(.10, .075, .07), smooth(.0002, .0010, m.sdf(p)) * smooth(.0034, .0026, m.near(p, 'l')))
    return f
LOOKS = {
    'a': dict(zh='灰灰', en='Grey', color=paint((.570, .556, .568), (.680, .648, .628), (.385, .362, .374), (.850, .672, .655), (.612, .566, .572), (.470, .358, .292)), iris=(.090, .042, .016), lid=(.250, .215, .215)),
    'b': dict(zh='暖棕', en='Warm brown', color=paint((.640, .535, .505), (.735, .640, .595), (.440, .340, .322), (.950, .795, .745), (.755, .628, .600), (.500, .345, .255), patch=.6, freck=(.600, .455, .415), spots=1.), iris=(.095, .042, .016), lid=(.300, .195, .165)),
    'c': dict(zh='白象', en='White elephant', color=paint((.905, .835, .795), (.955, .910, .865), (.740, .620, .580), (.965, .735, .690), (.955, .790, .750), (.900, .730, .550), nail=(.965, .925, .880), patch=.5, freck=(.880, .700, .640), net=.78), iris=(.105, .050, .022), lid=(.700, .480, .420)),
}
