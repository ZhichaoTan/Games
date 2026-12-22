"""Kitten of about ten weeks. Round head with a short flat muzzle, big ears, big round eyes, whiskers; plump body on slim legs; the tail straight up, its tip bent."""
from sdfkit import *
TRIS = 7950
# the head has its own space, so that it can be made bigger or moved as a whole: h = head space -> animal, unh = back, hd = a shape
HS, HC, HM = 1.07, V(0, .650, .290), V(0, -.030, .004)
def h(x, y, z): return tuple(float(a) for a in (V(x, y, z) - HC) * HS + HC + HM)
def hl(P): return [h(*a) for a in P]
def unh(p): return (p - HC - HM) / HS + HC
def hd(f):
    def g(p): return f(unh(p)) * HS
    g.box = tuple((np.array(b) - HC) * HS + HC + HM for b in f.box); return g
EYE = (.0570, .7160, .4172); NOSE = (0, .6830, .4985); ER = .0388; LOOK = (.30, .05, .95)                                     # all in head space
PHIL = [(0, .6750, .5010), (0, .6560, .4970)]
LIPS = [(0, .6555, .4965), (.0085, .6492, .4950), (.0175, .6466, .4895), (.0268, .6484, .4800), (.0355, .6540, .4675), (.0425, .6618, .4540), (.0468, .6700, .4430)]
EARB, EART, EARS, EARW = (.090, .786, .304), (.154, .934, .320), (.90, -.42, .26), .067                                       # ear: foot, tip, direction of its width, half width
WHISK = [((.0300, .6740, .4800), (.90, .30, -.26), .120), ((.0345, .6700, .4785), (.95, .15, -.24), .145), ((.0320, .6655, .4820), (.96, .02, -.22), .150), ((.0370, .6620, .4765), (.95, -.10, -.26), .145), ((.0320, .6575, .4810), (.92, -.24, -.26), .120), ((.0385, .6560, .4730), (.88, -.36, -.30), .095)]
MARKS = [[(.0095, .752, .455), (.0140, .790, .446), (.0180, .820, .420), (.0195, .845, .370), (.0190, .850, .310)], [(.0400, .762, .448), (.0480, .795, .430), (.0510, .824, .390), (.0500, .838, .340), (.0480, .838, .290)], [(.0140, .790, .446), (.0265, .776, .450), (.0400, .762, .448)],
         [(.0965, .720, .412), (.1180, .712, .378), (.1350, .708, .325)], [(.0850, .680, .424), (.1090, .668, .388), (.1290, .664, .340)]]                            # tabby: the M on the forehead, two lines on the cheek
TAIL = [(0, .465, -.330), (0, .540, -.395), (0, .625, -.429), (.002, .715, -.441), (.012, .800, -.436), (.036, .865, -.421), (.076, .902, -.403), (.112, .900, -.389)]
TAILR = [.034, .032, .0305, .029, .0275, .026, .0225, .015]
def ear(g):
    """place on the ear: along (0 foot .. 1 tip), across (-1 inner edge .. 1 outer edge at the foot), in front of it"""
    b, t = V(*EARB), V(*EART); L = float(ln(t - b)); ay = norm(t - b); ax = norm(V(*EARS) - ay * float(ay @ V(*EARS))); az = np.cross(ax, ay); d = g - b; return d @ ay / L, d @ ax / EARW, d @ az, az
def ring(c, axis, R, r, sy=1.0, tilt=0):
    """a doughnut round an axis: the skin that holds the eyeball"""
    c = V(*c); M = frame(axis) @ rot(0, 0, tilt)
    def f(p): q = (p - c) @ M; return np.sqrt((np.sqrt(q[..., 0] ** 2 + (q[..., 1] / sy) ** 2) - R) ** 2 + q[..., 2] ** 2) - r
    f.box = (c - R - r, c + R + r); return f
class Whiskered(Model):
    """whiskers are too thin for the voxels. They wait far in front of the nose as fat beaded tubes while the mesh is thinned (the beads keep their points), then each point goes to its place on the thin, curved whisker"""
    tag = None; N = 6
    def __init__(s, name, hairs, place, thick=(.00115, .00035), sag=(0, -.034, -.024)): super().__init__(name); s.hairs = hairs; s.place = place; s.thick = thick; s.sag = sag; s.n = 2 * len(hairs)         # hairs: (root, direction, length) on the left side
    def curve(s, i, t):
        a, d, L = s.hairs[i % len(s.hairs)]; t = np.asarray(t, F)[:, None]; return (s.place(V(*a) + norm(d) * L * t + V(*s.sag) * (L / .15) * t * np.abs(t)) * V(1 if i < len(s.hairs) else -1, 1, 1)).astype(F)
    def mesh(s, step=.01):
        v, f = Model.mesh(s, step); vs, fs, n, N = [v], [f], len(v), s.N; T = [[0, 2, 1], [3 * N - 3, 3 * N - 2, 3 * N - 1]]
        for i in range(N - 1):
            for j in range(3): x, y = i * 3 + j, i * 3 + (j + 1) % 3; T += [[x, y, x + 3], [y, y + 3, x + 3]]
        for i in range(s.n):
            vs.append(np.array([[.15 * (k / (N - 1) * 1.07 - .07), .1 * i + (.010 if k % 2 else .004) * np.cos(g), 5 + (.010 if k % 2 else .004) * np.sin(g)] for k in range(N) for g in (0, 2.0944, 4.1888)], F)); fs.append(np.array(T, np.int32)[:, ::-1] + n); n += 3 * N
        return np.concatenate(vs), np.concatenate(fs)
    def snap(s, v, it=3):
        w = v[:, 2] > 2
        if not w.any(): return Model.snap(s, v, it)
        r = v.copy(); r[~w] = Model.snap(s, v[~w], it); g = np.zeros_like(v); who = np.round(v[:, 1] / .1).astype(int)
        for i in np.unique(who[w]):
            k = w & (who == i); t = v[k, 0] / .15; u = v[k, 1:] - V(.1 * i, 5); u = u / (ln(u)[:, None] + 1e-7); d = norm(s.curve(i, [1.])[0] - s.curve(i, [0.])[0]); a = norm(np.cross(d, (0, 1, 0))); b = np.cross(a, d)
            o = b * u[:, :1] + a * u[:, 1:]; r[k] = s.curve(i, t) + o * (s.thick[0] + (s.thick[1] - s.thick[0]) * np.clip(t, 0, 1))[:, None]; o = o + V(.3, 1.3, .7); g[k] = o / ln(o)[:, None]                 # normals lean to the light, as on hair
        s.tag = (w, g); return r
    def mine(s, v): return s.tag[0] if s.tag and len(s.tag[0]) == len(v) else np.zeros(len(v), bool)
    def grad(s, p, e=.0015):
        g = Model.grad(s, p, e); w = s.mine(p) if p.ndim == 2 else None
        if w is not None and w.any(): g[w] = s.tag[1][w]
        return g
    def weights(s, v, f, sigma=.03, smooth_it=6): W = Model.weights(s, v, f, sigma, smooth_it); w = s.mine(v); W[w] = 0; W[w, s.bone_names().index('head')] = 1; return W
    def whisker(s, p): return np.min([near_line(p, s.curve(i, np.linspace(0, 1, 9))) for i in range(s.n)], 0)      # distance to the nearest one, for the paint
def model():
    m = Whiskered('cat', WHISK, lambda c: (c - HC) * HS + HC + HM)
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .415, -.205)); m.bone('spine', 'hips', (0, .435, -.035)); m.bone('chest', 'spine', (0, .425, .125))
    m.bone('neck', 'chest', (0, .500, .205)); m.bone('head', 'neck', h(0, .640, .285)); m.bone('jaw', 'head', h(0, .640, .375))
    m.bone('ear', 'head', h(.092, .806, .305), mirror=True); m.bone('ear2', 'ear', h(.126, .874, .314), mirror=True)
    m.bone('tail', 'hips', (0, .480, -.340)); m.bone('tail2', 'tail', (0, .635, -.431)); m.bone('tail3', 'tail2', (.011, .795, -.436))
    m.bone('farm', 'chest', (.074, .355, .150), mirror=True); m.bone('fleg', 'farm', (.080, .212, .108), mirror=True); m.bone('fpaw', 'fleg', (.081, .064, .137), mirror=True)
    m.bone('thigh', 'hips', (.078, .380, -.205), mirror=True); m.bone('shank', 'thigh', (.091, .238, -.132), mirror=True); m.bone('hock', 'shank', (.088, .130, -.262), mirror=True); m.bone('hpaw', 'hock', (.088, .044, -.236), mirror=True)
    # body: plump, round belly, narrow shoulders
    m.add(ell((0, .420, -.200), (.134, .136, .155)), 'hips', 0); m.add(ell((0, .396, -.030), (.148, .151, .192)), 'spine', .10); m.add(ell((0, .410, .120), (.121, .137, .137)), 'chest', .10)
    m.add(ell((0, .428, .190), (.094, .106, .090)), 'chest', .08); m.add(cone((0, .455, .160), h(0, .640, .262), .104, .104), 'neck', .09)
    # head: round skull, high round forehead, full cheeks that narrow toward the chin
    m.add(hd(ell((0, .726, .318), (.141, .126, .128))), 'head', .05); m.add(hd(ell((.055, .684, .366), (.079, .066, .072))), 'head', .05, mirror=True); m.add(hd(ell((0, .776, .370), (.092, .060, .080))), 'head', .05)
    # muzzle: a short bridge, two round pads, a small firm chin, the nose
    m.add(hd(cone((0, .730, .422), (0, .694, .476), .034, .0190)), 'head', .035); m.add(hd(cone((0, .654, .380), (0, .6380, .4540), .048, .0180)), 'jaw', .025); m.add(hd(ell((0, .6345, .4620), (.0235, .0160, .0220))), 'jaw', .013)
    m.add(hd(ell((.0225, .6662, .4650), (.0330, .0228, .0310), rot(0, 0, 18))), 'head', .012, mirror=True); m.add(hd(ell((0, .6872, .4945), (.0150, .0075, .0085))), 'head', .008); m.add(hd(cone((.0118, .6890, .4932), (0, .6745, .4995), .0062, .0046)), 'head', .005, mirror=True)
    m.cut(hd(chain(LIPS, [.0018, .0022, .0024, .0022, .0018, .0014, .0008])), .008, mirror=True); m.cut(hd(chain(PHIL, [.0014, .0018])), .006)
    # eyes: a rim of skin, then the hole for the ball: a little wider than high, the outer corner higher
    m.add(hd(ring(tuple(V(*EYE) + norm(LOOK) * .0152), LOOK, .0415, .0085, .90, 16)), 'head', .022, mirror=True); m.cut(hd(ell(tuple(V(*EYE) + norm(LOOK) * .004), (.0370, .0328, .0402), frame(LOOK) @ rot(0, 0, 16))), .008, mirror=True)
    # ears: wide at the foot, open to the front
    ep = lambda u: np.clip(1.02 * (1 - u) ** .74 + .10 * np.sin(np.pi * np.clip(u, 0, 1)), 0, 1.2)
    m.add(hd(leaf(EARB, EART, EARS, EARW, .0142, cup=.42, bend=.03, prof=ep)), 'ear', .030, mirror=True); m.add(hd(ell((.138, .892, .318), (.020, .024, .009))), 'ear2', .02, mirror=True)
    m.add(chain(TAIL[:3], TAILR[:3], .03), 'tail', .035); m.add(chain(TAIL[2:5], TAILR[2:5], .03), 'tail2', .02); m.add(chain(TAIL[4:], TAILR[4:], .03), 'tail3', .02)
    # slim legs, small round paws with four toes
    m.add(cone((.066, .365, .148), (.077, .220, .114), .068, .040), 'farm', .05, mirror=True); m.add(cone((.077, .220, .114), (.080, .080, .138), .037, .0275), 'fleg', .03, mirror=True); m.add(ell((.081, .036, .150), (.0345, .0300, .0400)), 'fpaw', .025, mirror=True)
    m.add(ell((.073, .345, -.188), (.070, .122, .104)), 'thigh', .06, mirror=True); m.add(cone((.084, .250, -.145), (.088, .140, -.254), .054, .030), 'shank', .04, mirror=True); m.add(cone((.088, .140, -.255), (.088, .062, -.236), .0285, .0270), 'hock', .022, mirror=True); m.add(ell((.089, .034, -.214), (.0345, .0295, .0440)), 'hpaw', .025, mirror=True)
    for b, x0, z in (('fpaw', .0825, .186), ('hpaw', .0905, -.176)):
        for dx, dz in ((-.0250, -.007), (-.0085, .002), (.0085, .002), (.0250, -.007)): m.add(ell((x0 + dx, .0220, z + dz), (.0118, .0170, .0205)), b, .006, mirror=True)
    m.eyes = [dict(c=h(*EYE), r=ER * HS, look=LOOK)]; m.head = h(0, .71, .39)
    m.fur = dict(hips=.030, spine=.028, chest=.025, neck=.026, head=.016, jaw=.010, ear=.0085, ear2=.0075, tail=.030, tail2=.031, tail3=.030, farm=.017, fleg=.011, fpaw=.007, thigh=.025, shank=.014, hock=.010, hpaw=.007)
    m.flow = dict(hips=(0, -.30, -1), spine=(0, -.35, -1), chest=(0, -.55, -.8), neck=(0, -.70, -.7), head=(0, .25, -1), jaw=(0, -.4, -1), ear=(.35, 1, 0), ear2=(.35, 1, 0), tail=(0, 1, -.45), tail2=(0, 1, -.05), tail3=(.7, .7, .25), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -.5, .8), thigh=(0, -.9, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.4, .8))
    def inside(g, n): u, s, f, az = ear(g); return smooth(.05, .45, n @ az) * smooth(-.02, .06, u) * (np.abs(s) < 1.1) * (f > -.02) * smooth(.030, .018, f - .030 * s * s), u, s                      # the open front of the ear
    def flowmap(v, n, C):                                                                                                     # on the face the hair starts at the nose and runs outward on every side; long hairs lie across the ear's opening
        v = unh(v); q = v.copy(); q[:, 0] = np.abs(q[:, 0]); sg = np.sign(v[:, 0]); nq = n.copy(); nq[:, 0] *= sg
        r = v - V(0, .690, .530); r = r / (ln(r)[:, None] + 1e-6); k = smooth(.19, .14, ln(v - V(0, .705, .345))) * (1 - smooth(.80, .84, v[:, 1]) * smooth(.05, .08, q[:, 0])); C = mix(C, r, k)
        i, u, s = inside(q, nq); return mix(C, np.stack([.9 * sg, np.full(len(v), .75), np.full(len(v), .15)], 1).astype(F), i * smooth(.0, -.4, s))
    m.flowmap = flowmap
    def furmap(q, n):
        g = unh(q); i, u, s = inside(g, n); face = smooth(.115, .070, ln((g - V(0, .720, .440)) * V(1, 1, .8)))
        return (1 + .75 * smooth(.09, .03, ln((g - V(.122, .690, .318)) * V(.8, 1, 1))) + .30 * smooth(.33, .28, q[:, 1]) * smooth(.12, .06, q[:, 0]) - .30 * face) * (1 - .62 * smooth(.080, .045, ln((g - V(0, .664, .480)) * V(1, 1, .8)))) * (1 + 1.9 * i * smooth(-.15, -.55, s) * smooth(.75, .35, u) - .35 * i * smooth(-.3, .1, s)) * ~m.mine(q)
    m.furmap = furmap
    m.bare = [(h(0, .6830, .4995), .0150, .006), (h(*EYE), .0394 * HS, .015), (hl(LIPS), .0024, .006, .15), (hl(LIPS[3:]), .0040, .008, .10), (hl(PHIL), .002, .005, .2)]; m.gloss = [(h(0, .6850, .4990), .011, .004, .55)]; m.focus = [(h(0, .666, .485), .090, 2.3)]; m.thin = dict(ear=.6, ear2=.8)
    m.meta = dict(gait=dict(cad=3.4, reach=.30, back=.31, bounce=.066, pitch=8, flex=20, head=.88, tail=1.0, wag=1.2, lidOpen=52), look=dict(dense=13, lean=.70, pupil=.48))
    return m
def spline(P, n=8):
    """a smooth curve through the points"""
    P = np.array(P, F); q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); t = (np.arange(n) / n)[:, None]
    return np.concatenate([.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])] + [P[-1:]]).astype(F)
def along(q, pts):
    """distance to a line through the points and how far along it (0..1)"""
    P = np.array(pts, F); s = np.concatenate([[0], np.cumsum(ln(P[1:] - P[:-1]))]); d = np.full(len(q), 9., F); t = np.zeros(len(q), F)
    for i in range(len(P) - 1):
        ba = P[i + 1] - P[i]; k = np.clip((q - P[i]) @ ba / float(ba @ ba), 0, 1); x = ln(q - P[i] - k[:, None] * ba); w = x < d; d = np.where(w, x, d); t = np.where(w, s[i] + k * (s[i + 1] - s[i]), t)
    return d, t / s[-1]
class Place:
    """where on the kitten each point is: soft masks 0..1 that the coats share"""
    def __init__(s, p, n, m):
        s.p, s.n, s.m = p, n, m; s.x, s.y, s.z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; x, y, z = s.x, s.y, s.z; s.q = np.stack([x, y, z], 1); s.g = unh(s.q); s.side = np.sign(p[:, 0]); s.nq = n.copy(); s.nq[:, 0] *= s.side; s.w = fbm(p * 9, 3, 2) - .5; s.w2 = fbm(p * 5, 3, 4) - .5
        d, s.tt = along(p, TAIL); s.tail = smooth(.075, .055, d) * smooth(.50, .54, y); s.head = smooth(.60, .66, s.g[:, 1] + .35 * (z - .20)) * smooth(.10, .16, z)
        s.leg = smooth(.030, .055, x + .3 * s.nq[:, 0] * .05) * np.maximum(smooth(.105, .080, np.abs(z - .125)), smooth(.135, .105, np.abs(z + .205))) * smooth(.37, .30, y); s.body = (1 - s.head) * (1 - s.tail)
        s.belly = smooth(.335, .280, y + s.w * .05 - .03 * smooth(.05, .2, z)) * (1 - s.leg); s.bib = np.maximum(smooth(.17, .23, z + s.w * .04) * smooth(.60, .52, y) * smooth(.115, .06, x), smooth(.66, .62, s.g[:, 1] + s.w * .03) * smooth(.24, .31, z) * (y > .5)); s.socks = smooth(.118, .092, y + s.w * .045 - .025 * (z < 0)); s.tip = s.tail * smooth(.90, .94, s.tt + s.w * .03)
        s.muzzle = smooth(.070, .052, ln((s.g - V(0, .655, .480)) * V(1, 1.05, .8)) + s.w * .02) * s.head
    def lines(s, L, a, b): return np.max([smooth(a, b, near_line(s.q, s.m.line(hl(l))) + s.w * .006) for l in L], 0)
def paint(coat, inner=(.93, .68, .60), tuft=(.985, .955, .910), nose=(.88, .56, .50), dark=(.14, .085, .070), mouth=(.30, .17, .14), rim=.9):
    """the coat, then what every kitten has: the inside of the ears, toes, nose, eye rims, mouth, whiskers"""
    inner, tuft, nose, dark, mouth = [V(*a) for a in (inner, tuft, nose, dark, mouth)]
    def f(p, n, m):
        o = Place(p, n, m); g, x, y, z = o.g, o.x, o.y, o.z; c = coat(o).astype(F)
        u, s, fr, az = ear(g); i = smooth(.0, .45, o.nq @ az) * (fr > -.02) * smooth(.026, .016, fr - .030 * s * s) * smooth(.06, .16, u) * smooth(.93, .80, u) * smooth(.92, .70, np.abs(s) / np.maximum(1.02 * np.clip(1 - u, 0, 1) ** .74 + .1, .1)); c = mix(c, inner * (1 - .28 * smooth(.45, .1, u))[:, None], i * .92); c = mix(c, tuft, i * smooth(-.15, -.45, s) * smooth(.75, .45, u) * .75)
        for x0, zz in ((.0825, .180), (.0905, -.182)): c = mix(c, c * V(.62, .55, .52), smooth(.0034, .0012, np.minimum(np.abs(x - x0), np.abs(np.abs(x - x0) - .0170))) * smooth(zz, zz + .012, z) * smooth(zz + .06, zz + .05, z) * smooth(.042, .034, y) * .8)
        a = np.maximum((x / HS * .798 - (g[:, 1] - .6700) * .603), g[:, 1] - .6938); c = mix(c, nose, smooth(.0016, -.0008, a) * smooth(.024, .019, ln(g - V(*NOSE)))); d = (g - V(.0093, .6815, .5000)) @ rot(0, 0, 24) * V(.55, 1, .4); d = ln(d); c = mix(c, dark, smooth(.0029, .0014, d) * .9)
        c = mix(c, dark, smooth(.0450, .0398, ln(g - V(*EYE))) * rim); flat = V(1, 1, .08); front = smooth(.42, .43, g[:, 2]); c = mix(c, mouth, smooth(.0031, .0013, near_line(g * flat, spline(LIPS[:6]) * flat)) * front * .85); c = mix(c, mouth, smooth(.0024, .0010, near_line(g * flat, np.array(PHIL) * flat)) * front * .70); return mix(c, V(.98, .97, .95), smooth(.0085, .0065, m.whisker(p)))
    return f
def tabby(top, stripe, white, pale):
    top, stripe, white, pale = [V(*a) for a in (top, stripe, white, pale)]
    def f(o):
        y, z, w = o.y, o.z, o.w; c = mix(np.broadcast_to(top, o.p.shape), pale, .55 * o.tail * smooth(.2, -.4, o.n[:, 2]) + .35 * o.leg * smooth(.2, -.6, o.nq[:, 0])); cs = lambda t: np.cos(2 * np.pi * t)
        st = smooth(.10, .60, cs((z + .10 * (y - .4) + .05 * o.w2) * 13) - 1.1 * smooth(.42, .30, y) + w * .5) * o.body * smooth(.22, .28, y); st = np.maximum(st, smooth(.020, .010, o.x + w * .012) * smooth(.45, .49, y) * o.body)               # flanks, the line on the back
        st = np.maximum(st, smooth(.0, .5, np.cos(2 * np.pi * (y + .10 * np.abs(z - .1) * (z > 0)) * 18 + w * 2.5)) * smooth(.31, .27, y) * smooth(-.4, .2, o.nq[:, 0]) * o.leg); st = np.maximum(st, o.tail * smooth(-.1, .35, np.cos(2 * np.pi * o.tt * 7.0 + w * 1.2)))    # legs, tail rings
        c = mix(c, stripe, np.maximum(st, o.lines(MARKS, .0080, .0042) * o.head)); c = mix(c, pale, .75 * smooth(.060, .042, ln((o.g - V(.0600, .7150, .430)) * V(1, 1.05, .8)) + w * .012) * o.head)
        for k in (o.belly, o.bib, o.socks, o.tip, o.muzzle): c = mix(c, white, k)
        return c
    return f
def tuxedo(black, shade, white):
    black, shade, white = [V(*a) for a in (black, shade, white)]
    def f(o):
        g, w = o.g, o.w; c = mix(np.broadcast_to(black, o.p.shape), shade, smooth(.35, .8, fbm(o.p * 6, 3))); blaze = smooth(.0040, -.0020, o.x - .0035 - .030 * smooth(.775, .700, g[:, 1]) ** 1.6 + w * .010) * smooth(.815, .790, g[:, 1]) * o.head * (o.z > .3)
        for k in (o.belly, o.bib, o.socks, o.tip, o.muzzle, blaze): c = mix(c, white, k)
        return c
    return f
def calico(white, orange, deep, black):
    white, orange, deep, black = [V(*a) for a in (white, orange, deep, black)]
    B = [(.10, .56, .10, .120), (-.12, .50, -.22, .135), (-.125, .83, .33, .118), (.145, .73, .27, .055), (.03, .56, -.34, .060)]; O = [(-.12, .53, .05, .105), (.12, .50, -.17, .122), (.125, .82, .37, .132), (-.04, .60, .20, .070), (-.15, .71, .34, .050)]     # where the black and orange patches sit (x y z, size)
    def f(o):
        p, g, w, n = o.p, o.g, o.w, len(o.p); e = (fbm(p * 7, 3, 9) - .5) * .12 + (fbm(p * 26, 2, 5) - .5) * .045; at = lambda L, k: smooth(.005, -.005, np.min([ln(p - V(*a[:3])) - a[3] for a in L], 0) + e * k)
        keep = 1 - np.maximum.reduce([o.belly, o.bib, o.socks, o.muzzle, smooth(.010, .003, o.x - .020 * smooth(.81, .72, g[:, 1]) + w * .012) * o.head * (o.z > .33)]); fox = mix(np.broadcast_to(orange, p.shape), deep, smooth(.1, .6, np.cos(2 * np.pi * (o.z + .1 * o.y + .05 * o.w2) * 13) + w))
        c = mix(mix(np.broadcast_to(white, p.shape), fox, at(O, 1) * keep), black, at(B, -1) * keep); t = o.tt + w * .22 + .06 * o.n[:, 0]
        return mix(c, mix(mix(fox, black, np.maximum(smooth(.24, .28, t) * smooth(.64, .60, t + .5 * o.n[:, 0]), smooth(.74, .78, t))), white, smooth(.90, .94, o.tt + w * .04)), o.tail)
    return f
LOOKS = {
    'a': dict(zh='橘猫', en='Ginger tabby', color=paint(tabby((.945, .675, .405), (.815, .455, .195), (.985, .960, .920), (.980, .850, .670))), iris=(.40, .24, .035), lid=(.60, .33, .14)),
    'b': dict(zh='奶牛', en='Tuxedo', color=paint(tuxedo((.165, .148, .150), (.120, .106, .110), (.980, .960, .930)), inner=(.80, .56, .52), nose=(.90, .60, .56), dark=(.095, .070, .068)), iris=(.17, .27, .07), lid=(.022, .018, .018)),
    'c': dict(zh='三花', en='Calico', color=paint(calico((.982, .958, .925), (.930, .640, .360), (.830, .480, .220), (.165, .145, .145))), iris=(.38, .27, .045), lid=(.62, .53, .45)),
}
