"""Kitten of about ten weeks. Round head with a short flat muzzle, big ears, big round eyes, whiskers; plump body on slim legs; the tail straight up, its tip bent."""
from sdfkit import *
TRIS = 7950
HY, HZ = -.030, .006                                                                                                         # the whole head, moved up and forward
h = lambda x, y, z: (x, y + HY, z + HZ)
hl = lambda P: [h(*a) for a in P]
EYE = h(.0575, .7165, .4155); NOSE = h(0, .6830, .4985); ER = .0405; LOOK = (.30, .05, .95)
PHIL = hl([(0, .6750, .5010), (0, .6560, .4970)])
LIPS = hl([(0, .6555, .4965), (.0095, .6487, .4945), (.0205, .6455, .4880), (.0320, .6472, .4760), (.0415, .6535, .4600), (.0480, .6620, .4440)])
EARB, EART, EARS = h(.090, .784, .304), h(.158, .940, .320), (.90, -.42, .26)                                                  # ear: foot, tip, direction of its width
TAIL = [(0, .465, -.330), (0, .540, -.395), (0, .625, -.429), (.002, .715, -.441), (.012, .800, -.436), (.036, .865, -.421), (.076, .902, -.403), (.112, .900, -.389)]
TAILR = [.034, .032, .0305, .029, .0275, .026, .0225, .015]
WHISK = [((.0300, .6740, .4800), (.90, .30, -.26), .125), ((.0345, .6700, .4785), (.95, .15, -.24), .150), ((.0320, .6655, .4820), (.96, .02, -.22), .155), ((.0370, .6620, .4765), (.95, -.10, -.26), .150), ((.0320, .6575, .4810), (.92, -.24, -.26), .125), ((.0385, .6560, .4730), (.88, -.36, -.30), .100)]
def ear(q):
    """place on the ear: along (0 foot .. 1 tip), across (-1 inner edge .. 1 outer edge at the foot), in front of it"""
    b, t = V(*EARB), V(*EART); L = float(ln(t - b)); ay = norm(t - b); ax = norm(V(*EARS) - ay * float(ay @ V(*EARS))); az = np.cross(ax, ay); d = q - b; return d @ ay / L, d @ ax / .070, d @ az, ax, ay, az
def ring(c, axis, R, r, sy=1.0, tilt=0):
    """a doughnut round an axis: the skin that holds the eyeball"""
    c = V(*c); M = frame(axis) @ rot(0, 0, tilt)
    def f(p): q = (p - c) @ M; return np.sqrt((np.sqrt(q[..., 0] ** 2 + (q[..., 1] / sy) ** 2) - R) ** 2 + q[..., 2] ** 2) - r
    f.box = (c - R - r, c + R + r); return f
class Whiskered(Model):
    """whiskers are too thin for the voxels. They wait far in front of the nose as fat beaded tubes while the mesh is thinned (the beads keep their points), then each point goes to its place on the thin, curved whisker"""
    tag = None; N = 6
    def curve(s, i, t):
        a, d, L = WHISK[i % len(WHISK)]; sg = V(1 if i < len(WHISK) else -1, 1, 1); t = np.asarray(t, F)[:, None]; return ((V(*h(*a)) + norm(d) * L * t + V(0, -.034, -.024) * (L / .15) * t * np.abs(t)) * sg).astype(F)
    def mesh(s, step=.01):
        v, f = Model.mesh(s, step); vs, fs, n, N = [v], [f], len(v), s.N; T = [[0, 2, 1], [3 * N - 3, 3 * N - 2, 3 * N - 1]]
        for i in range(N - 1):
            for j in range(3): x, y = i * 3 + j, i * 3 + (j + 1) % 3; T += [[x, y, x + 3], [y, y + 3, x + 3]]
        for i in range(2 * len(WHISK)):
            vs.append(np.array([[.15 * (k / (N - 1) * 1.07 - .07), .1 * i + (.010 if k % 2 else .004) * np.cos(g), 5 + (.010 if k % 2 else .004) * np.sin(g)] for k in range(N) for g in (0, 2.0944, 4.1888)], F)); fs.append(np.array(T, np.int32)[:, ::-1] + n); n += 3 * N
        return np.concatenate(vs), np.concatenate(fs)
    def snap(s, v, it=3):
        w = v[:, 2] > 2
        if not w.any(): return Model.snap(s, v, it)
        r = v.copy(); r[~w] = Model.snap(s, v[~w], it); g = np.zeros_like(v); who = np.round(v[:, 1] / .1).astype(int)
        for i in np.unique(who[w]):
            k = w & (who == i); t = v[k, 0] / .15; u = v[k, 1:] - V(.1 * i, 5); u = u / (ln(u)[:, None] + 1e-7); C = s.curve(i, t); d = norm(s.curve(i, [1.])[0] - s.curve(i, [0.])[0]); a = norm(np.cross(d, (0, 1, 0))); b = np.cross(a, d)
            g[k] = b * u[:, :1] + a * u[:, 1:]; r[k] = C + g[k] * (.00130 - .00090 * np.clip(t, 0, 1))[:, None]
        s.tag = (w, g); return r
    def mine(s, v): return s.tag[0] if s.tag and len(s.tag[0]) == len(v) else np.zeros(len(v), bool)
    def grad(s, p, e=.0015):
        g = Model.grad(s, p, e); w = s.mine(p) if p.ndim == 2 else None
        if w is not None and w.any(): g[w] = s.tag[1][w]
        return g
    def weights(s, v, f, sigma=.03, smooth_it=6): W = Model.weights(s, v, f, sigma, smooth_it); w = s.mine(v); W[w] = 0; W[w, s.bone_names().index('head')] = 1; return W
    def whisker(s, p):
        """distance to the nearest whisker, for the paint"""
        return np.min([near_line(p, s.curve(i, np.linspace(0, 1, 9))) for i in range(2 * len(WHISK))], 0)
def model():
    m = Whiskered('cat')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .415, -.205)); m.bone('spine', 'hips', (0, .435, -.035)); m.bone('chest', 'spine', (0, .425, .125))
    m.bone('neck', 'chest', (0, .500, .205)); m.bone('head', 'neck', h(0, .640, .285)); m.bone('jaw', 'head', h(0, .640, .375))
    m.bone('ear', 'head', h(.092, .806, .305), mirror=True); m.bone('ear2', 'ear', h(.128, .878, .314), mirror=True)
    m.bone('tail', 'hips', (0, .480, -.340)); m.bone('tail2', 'tail', (0, .635, -.431)); m.bone('tail3', 'tail2', (.011, .795, -.436))
    m.bone('farm', 'chest', (.074, .355, .150), mirror=True); m.bone('fleg', 'farm', (.080, .212, .108), mirror=True); m.bone('fpaw', 'fleg', (.081, .064, .137), mirror=True)
    m.bone('thigh', 'hips', (.078, .380, -.205), mirror=True); m.bone('shank', 'thigh', (.091, .238, -.132), mirror=True); m.bone('hock', 'shank', (.088, .130, -.262), mirror=True); m.bone('hpaw', 'hock', (.088, .044, -.236), mirror=True)
    # body: plump, round belly, narrow shoulders
    m.add(ell((0, .420, -.200), (.130, .132, .152)), 'hips', 0); m.add(ell((0, .396, -.030), (.144, .148, .190)), 'spine', .10); m.add(ell((0, .410, .120), (.118, .134, .135)), 'chest', .10)
    m.add(ell((0, .430, .195), (.092, .106, .088)), 'chest', .08); m.add(cone((0, .455, .165), h(0, .640, .262), .104, .098), 'neck', .09)
    # head: round skull, high round forehead, full cheeks that narrow toward the chin
    m.add(ell(h(0, .726, .318), (.141, .126, .128)), 'head', .05); m.add(ell(h(.055, .684, .366), (.079, .066, .072)), 'head', .05, mirror=True); m.add(ell(h(0, .776, .370), (.092, .060, .080)), 'head', .05)
    # muzzle: a short bridge, two round pads, a small firm chin
    m.add(cone(h(0, .730, .422), h(0, .694, .476), .034, .0190), 'head', .035); m.add(cone(h(0, .654, .380), h(0, .6380, .4540), .048, .0180), 'jaw', .025); m.add(ell(h(0, .6345, .4620), (.0235, .0160, .0220)), 'jaw', .013)
    m.add(ell(h(.0225, .6655, .4650), (.0325, .0235, .0310)), 'head', .012, mirror=True)
    m.add(ell(h(0, .6872, .4945), (.0150, .0075, .0085)), 'head', .008); m.add(cone(h(.0118, .6890, .4932), h(0, .6745, .4995), .0062, .0046), 'head', .005, mirror=True)
    m.cut(chain(LIPS, [.0018, .0022, .0024, .0022, .0018, .0008]), .008, mirror=True); m.cut(chain(PHIL, [.0014, .0018]), .006)
    # eyes: a rim of skin, then the hole for the ball: a little wider than high, the outer corner higher
    m.add(ring(tuple(V(*EYE) + norm(LOOK) * .0160), LOOK, .0435, .0085, .90, 16), 'head', .022, mirror=True); m.cut(ell(tuple(V(*EYE) + norm(LOOK) * .004), (.0388, .0348, .0420), frame(LOOK) @ rot(0, 0, 16)), .008, mirror=True)
    # ears: wide at the base, open to the front
    ep = lambda u: np.clip(1.02 * (1 - u) ** .74 + .10 * np.sin(np.pi * np.clip(u, 0, 1)), 0, 1.2)
    m.add(leaf(EARB, EART, EARS, .070, .0150, cup=.42, bend=.03, prof=ep), 'ear', .030, mirror=True); m.add(ell(h(.140, .896, .318), (.020, .024, .009)), 'ear2', .02, mirror=True)
    m.add(chain(TAIL[:3], TAILR[:3], .03), 'tail', .035); m.add(chain(TAIL[2:5], TAILR[2:5], .03), 'tail2', .02); m.add(chain(TAIL[4:], TAILR[4:], .03), 'tail3', .02)
    # slim legs, small round paws with four toes
    m.add(cone((.066, .365, .148), (.077, .220, .114), .068, .040), 'farm', .05, mirror=True); m.add(cone((.077, .220, .114), (.080, .080, .138), .037, .0275), 'fleg', .03, mirror=True); m.add(ell((.081, .036, .150), (.0345, .0300, .0400)), 'fpaw', .025, mirror=True)
    m.add(ell((.073, .345, -.188), (.070, .122, .104)), 'thigh', .06, mirror=True); m.add(cone((.084, .250, -.145), (.088, .140, -.254), .054, .030), 'shank', .04, mirror=True); m.add(cone((.088, .140, -.255), (.088, .062, -.236), .0285, .0270), 'hock', .022, mirror=True); m.add(ell((.089, .034, -.214), (.0345, .0295, .0440)), 'hpaw', .025, mirror=True)
    for b, x0, z in (('fpaw', .0825, .186), ('hpaw', .0905, -.176)):
        for dx, dz in ((-.0250, -.007), (-.0085, .002), (.0085, .002), (.0250, -.007)): m.add(ell((x0 + dx, .0220, z + dz), (.0118, .0170, .0205)), b, .006, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = h(0, .71, .39)
    m.fur = dict(hips=.036, spine=.034, chest=.030, neck=.030, head=.017, jaw=.010, ear=.0085, ear2=.0075, tail=.032, tail2=.033, tail3=.032, farm=.021, fleg=.012, fpaw=.007, thigh=.030, shank=.016, hock=.011, hpaw=.007)
    m.flow = dict(hips=(0, -.30, -1), spine=(0, -.35, -1), chest=(0, -.55, -.8), neck=(0, -.70, -.7), head=(0, .25, -1), jaw=(0, -.4, -1), ear=(.35, 1, 0), ear2=(.35, 1, 0), tail=(0, 1, -.45), tail2=(0, 1, -.05), tail3=(.7, .7, .25), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -.5, .8), thigh=(0, -.9, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.4, .8))
    def inside(q, n): u, s, f, ax, ay, az = ear(q); return smooth(.05, .45, n @ az) * smooth(-.02, .06, u) * (np.abs(s) < 1.1) * (f > -.02) * (f < .08), u, s                      # the open front of the ear
    def flowmap(v, n, C):                                                                                                     # on the face the hair starts at the nose and runs outward on every side; long hairs lie across the ear's opening
        q = v * V(1, 1, 1); q[:, 0] = np.abs(q[:, 0]); sg = np.sign(v[:, 0]); nq = n.copy(); nq[:, 0] *= sg
        r = v - V(*h(0, .690, .530)); r = r / (ln(r)[:, None] + 1e-6); k = smooth(.19, .14, ln(v - V(*h(0, .705, .345)))) * (1 - smooth(.80, .84, v[:, 1] - HY) * smooth(.05, .08, q[:, 0])); C = mix(C, r, k)
        i, u, s = inside(q, nq); return mix(C, np.stack([.9 * sg, np.full(len(v), .75), np.full(len(v), .15)], 1).astype(F), i * smooth(.0, -.4, s))
    m.flowmap = flowmap
    def furmap(q, n):
        i, u, s = inside(q, n); face = smooth(.115, .070, ln((q - V(*h(0, .720, .440))) * V(1, 1, .8)))
        return (1 + .75 * smooth(.09, .03, ln((q - V(*h(.122, .690, .318))) * V(.8, 1, 1))) + .30 * smooth(.33, .28, q[:, 1]) * smooth(.12, .06, q[:, 0]) - .30 * face) * (1 - .62 * smooth(.080, .045, ln((q - V(*h(0, .664, .480))) * V(1, 1, .8)))) * (1 + 1.9 * i * smooth(-.15, -.55, s) * smooth(.75, .35, u) - .35 * i * smooth(-.3, .1, s)) * ~m.mine(q)
    m.furmap = furmap
    m.bare = [(h(0, .6830, .4995), .0140, .006), (EYE, .0412, .015), (LIPS, .0022, .006, .2), (PHIL, .002, .005, .2)]; m.gloss = [(h(0, .6825, .5000), .012, .005, .55)]; m.focus = [(h(0, .666, .485), .085, 2.3)]; m.thin = dict(ear=.6, ear2=.8)
    m.meta = dict(gait=dict(cad=3.5, reach=.27, back=.29, bounce=.058, pitch=8, flex=22, head=.85, tail=1.0, wag=1.2, lidOpen=52), look=dict(dense=11.5, lean=.72, pupil=.48))
    return m
def along(q, pts):
    """distance to a line through the points and how far along it (0..1)"""
    P = np.array(pts, F); s = np.concatenate([[0], np.cumsum(ln(P[1:] - P[:-1]))]); d = np.full(len(q), 9., F); t = np.zeros(len(q), F)
    for i in range(len(P) - 1):
        ba = P[i + 1] - P[i]; k = np.clip((q - P[i]) @ ba / float(ba @ ba), 0, 1); x = ln(q - P[i] - k[:, None] * ba); w = x < d; d = np.where(w, x, d); t = np.where(w, s[i] + k * (s[i + 1] - s[i]), t)
    return d, t / s[-1]
MARKS = [[(.0095, .752, .455), (.0140, .790, .446), (.0180, .820, .420), (.0195, .845, .370), (.0190, .850, .310)], [(.0400, .762, .448), (.0480, .795, .430), (.0510, .824, .390), (.0500, .838, .340), (.0480, .838, .290)], [(.0140, .790, .446), (.0265, .776, .450), (.0400, .762, .448)],
         [(.0965, .720, .412), (.1180, .712, .378), (.1350, .708, .325)], [(.0850, .680, .424), (.1090, .668, .388), (.1290, .664, .340)]]                            # the M on the forehead, two lines on the cheek
def paint(top, stripe, under, pale, inner=(.93, .68, .60), nose=(.88, .56, .50), dark=(.14, .085, .070)):
    top, stripe, under, pale, inner, nose, dark = [V(*a) for a in (top, stripe, under, pale, inner, nose, dark)]
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); g = q - V(0, HY, HZ); nq = n.copy(); nq[:, 0] *= np.sign(p[:, 0]); w = fbm(p * 9, 3, 2) - .5; w2 = fbm(p * 5, 3, 4) - .5; dt, tt = along(p, TAIL); tail = smooth(.075, .055, dt) * smooth(.50, .54, y); head = smooth(.60, .66, y - HY + .35 * (z - .20)) * smooth(.10, .16, z)
        leg = smooth(.030, .055, x + .3 * nq[:, 0] * .05) * np.maximum(smooth(.105, .080, np.abs(z - .125)), smooth(.135, .105, np.abs(z + .205))) * smooth(.37, .30, y); body = (1 - head) * (1 - tail)
        c = mix(np.broadcast_to(top, p.shape), pale, .55 * tail * smooth(.2, -.4, n[:, 2]) + .35 * leg * smooth(.2, -.6, nq[:, 0]))
        s = np.cos(2 * np.pi * (z + .10 * (y - .4) + .05 * w2) * 13); st = smooth(.10, .60, s - 1.1 * smooth(.42, .30, y) + w * .5) * body * smooth(.22, .28, y)
        st = np.maximum(st, smooth(.020, .010, x + w * .012) * smooth(.45, .49, y) * body); st = np.maximum(st, smooth(.0, .5, np.cos(2 * np.pi * (y + .10 * np.abs(z - .1) * (z > 0)) * 18 + w * 2.5)) * smooth(.31, .27, y) * smooth(-.4, .2, nq[:, 0]) * leg); st = np.maximum(st, tail * smooth(-.1, .35, np.cos(2 * np.pi * tt * 7.0 + w * 1.2)))
        for l in MARKS: st = np.maximum(st, smooth(.0080, .0042, near_line(q, m.line(hl(l))) + w * .006) * head)
        c = mix(c, stripe, st)
        c = mix(c, under, smooth(.335, .280, y + w * .05 - .03 * smooth(.05, .2, z)) * (1 - leg)); c = mix(c, under, smooth(.17, .23, z + w * .04) * smooth(.60, .52, y) * smooth(.115, .06, x)); c = mix(c, under, smooth(.118, .092, y + w * .045 - .025 * (z < 0))); c = mix(c, under, tail * smooth(.90, .94, tt + w * .03))
        c = mix(c, pale, .75 * smooth(.060, .042, ln((g - V(.0600, .7150, .430)) * V(1, 1.05, .8)) + w * .012) * head); c = mix(c, under, smooth(.070, .052, ln((g - V(0, .655, .480)) * V(1, 1.05, .8)) + w * .02) * head); c = mix(c, under, smooth(.66, .62, g[:, 1] + w * .03) * smooth(.24, .31, z) * (y > .5))
        u, s, fr, ax, ay, az = ear(q); i = smooth(.0, .45, nq @ az) * (fr > -.02) * (fr < .08) * smooth(.02, .10, u) * smooth(.93, .80, u) * smooth(.92, .70, np.abs(s) / np.maximum(1.02 * np.clip(1 - u, 0, 1) ** .74 + .1, .1)); c = mix(c, inner * (1 - .28 * smooth(.45, .1, u))[:, None], i * .92); c = mix(c, under, i * smooth(-.15, -.45, s) * smooth(.75, .45, u) * .75)
        for x0, zz in ((.0825, .180), (.0905, -.182)): c = mix(c, c * V(.62, .55, .52), smooth(.0034, .0012, np.minimum(np.abs(x - x0), np.abs(np.abs(x - x0) - .0170))) * smooth(zz, zz + .012, z) * smooth(zz + .06, zz + .05, z) * smooth(.042, .034, y) * .8)
        a = np.maximum((x * .798 - (g[:, 1] - .6700) * .603), g[:, 1] - .6938); c = mix(c, nose, smooth(.0016, -.0008, a) * smooth(.024, .019, ln(q - V(*NOSE)))); d = np.minimum(ln((g - V(.0072, .6808, .5010)) * V(1, 1.5, .7)), ln((g - V(.0108, .6832, .4990)) * V(1, 1.9, .7)) + .0006); c = mix(c, dark, smooth(.0042, .0020, d) * .9)
        c = mix(c, dark, smooth(.0468, .0416, ln(q - V(*EYE))) * .90); c = mix(c, dark, smooth(.0034, .0013, near_line(q, m.line(LIPS))) * .85); c = mix(c, dark, smooth(.0028, .0012, near_line(q, m.line(PHIL))) * .75); return mix(c, V(.97, .955, .93), smooth(.0032, .0020, m.whisker(p)))
    return f
LOOKS = {
    'a': dict(zh='橘猫', en='Ginger tabby', color=paint((.920, .625, .360), (.765, .395, .155), (.985, .955, .910), (.970, .815, .620)), iris=(.40, .24, .035), lid=(.60, .33, .14)),
}
