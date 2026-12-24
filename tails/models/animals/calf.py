"""Dairy calf, a few weeks old. Long legs with knobbly knees and dark split hooves, a short square body with a flat back and bony hips, a broad forehead with a curly mop, two horn buds, big ears that hang out to the sides, a wide wet nose, a thin tail with a brush."""
from sdfkit import *
from animals.cat import Whiskered, spline
TRIS = 8600
# the head has its own space (0 = middle of the skull, z = toward the nose), so that it can be made bigger, moved or bowed as a whole: h = head space -> animal, unh = back, hd = a shape
HS, HC, HR = 1.13, V(0, .815, .330), rot(22, 0, 0)
def h(x, y, z): return tuple(float(a) for a in HR @ V(x, y, z) * HS + HC)
def hl(P): return [h(*a) for a in P]
def unh(p): return ((p - HC) / HS) @ HR
def hd(f):
    a, b = f.box; c = np.array([h(x, y, z) for x in (a[0], b[0]) for y in (a[1], b[1]) for z in (a[2], b[2])], F)
    def g(p): return f(unh(p)) * HS
    g.box = (c.min(0), c.max(0)); return g
def sup(c, r, n=2.6, R=None):
    """between an egg and a box: n = 2 egg, higher = squarer"""
    c, r = V(*c), V(*r)
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        a = np.abs(q / r) + 1e-6; k = (a ** n).sum(-1) ** (1 / n); g = ln((a / k[..., None]) ** (n - 1) / r); return (k - 1) / np.maximum(g, 1e-3)
    m = float(r.max()) * 1.2; f.box = (c - m, c + m); return f
EYE = (.0800, .0140, .0680); ER = .0345; LOOK = (.74, .20, .64)                                                              # all in head space; LOOK too
NOSTRIL = [(.0275, -.0115, .2300), (.0320, -.0060, .2280), (.0385, -.0005, .2220), (.0455, .0030, .2130), (.0500, .0030, .2060)]
PHIL = [(0, -.0380, .2300), (0, -.0450, .2280), (0, -.0510, .2250)]
LIPS = [(0, -.0510, .2260), (.0150, -.0550, .2230), (.0340, -.0555, .2100), (.0520, -.0495, .1850), (.0620, -.0395, .1570), (.0650, -.0285, .1340)]
PAD = [(-.030, .000, .226), (.030, .000, .226), (.012, -.019, .232), (-.012, -.019, .232), (-.030, .000, .226)]                                                            # the wet nose: wide on top, narrow at the lip
def lashes(n=11):
    """(foot, direction, length) of the lashes: a short soft fringe at the edge of the upper lid, longest toward the outer corner"""
    k = norm(LOOK); a = norm(np.cross((0, 1, 0), k)); b = np.cross(k, a); t = np.radians(np.linspace(14, 140, n)); r = [a * np.cos(x) + b * np.sin(x) for x in t]; return [(tuple(V(*EYE) + ER * (.46 * k + .90 * x)), tuple(norm(k * .80 + x * .60)), .0125 + .0045 * np.sin(y) + .0045 * np.cos(y)) for x, y in zip(r, t)]
EARB, EART, EARX, EARW = h(.0800, .0480, -.0300), (.2800, .8160, .2780), (-.22, -1, -.24), .0560
def ear_w(u): return np.where(u < .50, .44 + .56 * smooth(-.04, .50, u), np.clip(1 - (np.clip(u - .50, 0, 1) / .515) ** 2, 0, 1) ** .60)
def ear_x(u): return .17 * EAR_L * u * u                                                                                     # the ear hangs: its middle line bends down toward the tip
EAR_L = float(np.linalg.norm(V(*EART) - V(*EARB)))
def ear(u0, u1, t=.0115, bend=-.08):
    """a calf's ear between two parts of its length: a tube at the root, then a big soft leaf that hangs a little"""
    a, b = V(*EARB), V(*EART); L = EAR_L; ay = norm(b - a); ax = norm(V(*EARX) - ay * float(ay @ V(*EARX))); az = np.cross(ax, ay); R = np.stack([ax, ay, az], 1).astype(F)
    def f(p):
        q = (p - a) @ R; u = q[..., 1] / L; uc = np.clip(u, 0, 1); ww = EARW * np.maximum(ear_w(uc), .04); x = q[..., 0] - ear_x(uc); s = x / EARW; cup = .78 - .46 * smooth(0, .8, uc)
        z = q[..., 2] - bend * L * uc * uc - cup * s * s * EARW + .012 * (1 - uc); dx = np.abs(x) - ww; dy = np.maximum(u0 * L - q[..., 1], q[..., 1] - u1 * L); k = np.clip(np.abs(x) / ww, 0, 1)
        dz = np.abs(z) / np.sqrt(1 + (2 * cup * np.clip(s, -1.3, 1.3)) ** 2) - t * (1.25 - .45 * uc) * (1 - .35 * k * k); ex, ey, ez = np.maximum(dx, 0), np.maximum(dy, 0), np.maximum(dz, 0)
        return (np.sqrt(ex * ex + ey * ey + ez * ez) + np.minimum(np.maximum(np.maximum(dx, dy), dz), 0)) * .8 - .0012
    f.box = (np.minimum(a, b) - .09, np.maximum(a, b) + .09); f.R = R; f.L = L; return f
EAR = ear(0, 1)
def trim(v):
    """thinning the mesh leaves a nibbled rim on a thin ear: moves the points beside the rim exactly onto its outline"""
    sg = np.where(v[:, :1] < 0, -1, 1) * V(1, 0, 0) + V(0, 1, 1); q = (v * sg - V(*EARB)) @ EAR.R; u = q[:, 1] / EAR.L; w = lambda t: EARW * ear_w(np.clip(t, 0, 1)); sl = (w(u + .004) - w(u - .004)) / (.008 * EAR.L); x = q[:, 0] - ear_x(np.clip(u, 0, 1)); k = 1 / np.sqrt(1 + sl * sl)
    e = (np.abs(x) - w(u)) * k; ok = (u > .18) & (u < .985) & (e > -.0060) & (e < .01) & (np.abs(q[:, 2]) < .07); m = np.where(ok, .0015 - e, 0); q[:, 0] += np.sign(x) * k * m; q[:, 1] -= sl * k * m; return ((q @ EAR.R.T + V(*EARB)) * sg).astype(F)
def on_ear(q):
    """height along the ear 0..1, distance from its middle line 0..1 (rim), and 1 on the ear, 0 elsewhere"""
    e = (q - V(*EARB)) @ EAR.R; u = e[..., 1] / EAR.L; x = np.abs(e[..., 0] - ear_x(np.clip(u, 0, 1))); return u, x / (EARW * np.maximum(ear_w(np.clip(u, 0, 1)), .05)), smooth(.05, .17, u) * smooth(.090, .068, x) * smooth(.080, .060, np.abs(e[..., 2]))
WHORL = V(0, .078, .052)
def mop(g):
    """1 on the curly part of the forehead and between the ears (g in head space)"""
    return smooth(1.12, .72, np.sqrt((g[..., 0] / .064) ** 2 + ((g[..., 2] - .002) / .074) ** 2)) * smooth(.030, .055, g[..., 1])
class Curls:
    """the mop: locks that roll up, laid out like the seeds of a sunflower around the whorl"""
    def __init__(s, m, n=17, R=.066):
        i = np.arange(n); g = np.random.default_rng(3); r = R * np.sqrt((i + .3) / n); a = i * 2.39996 + 1.1; p = np.stack([r * np.cos(a) * .92, np.full(n, .10), .004 + r * np.sin(a) * 1.10], 1) + g.normal(size=(n, 3)) * V(.0025, 0, .0025)
        s.C = m.snap(np.array([h(*x) for x in p], F), 16); s.N = m.grad(s.C); s.R = np.full(n, .0172, F) * HS * g.uniform(.88, 1.15, n).astype(F); s.H = g.choice([-1., 1.], n).astype(F); s.P = g.uniform(0, 6.28, n).astype(F); s.A = .40 * s.R * g.uniform(.75, 1.2, n).astype(F)
        b = np.cross(s.N, g.normal(size=(n, 3))); s.X = (b / ln(b)[:, None]).astype(F); s.Y = np.cross(s.N, s.X)
    def near(s, p): d = ln(p[:, None] - s.C[None]) / s.R; o = np.argsort(d, 1); k = np.arange(len(p)); return o[:, 0], d[k, o[:, 0]], d[k, o[:, 1]] - d[k, o[:, 0]]
    def bump(s, p):
        r = np.zeros(len(p), F); w = mop(unh(p)); k = w > .01
        if k.any(): i, u, t = s.near(p[k]); r[k] = -s.A[i] * np.sqrt(np.clip(1 - (u / 1.05) ** 2, 0, 1)) * (.55 + .45 * smooth(0, .3, t)) * w[k]
        return r
    def polar(s, p): i, u, t = s.near(p); r = p - s.C[i]; k = 1 / s.R[i]; return i, u, t, np.einsum('ij,ij->i', r, s.X[i]) * k, np.einsum('ij,ij->i', r, s.Y[i]) * k
    def comb(s, p): i, u, t, a, b = s.polar(p); H = s.H[i]; return s.X[i] * (-b * H + a * .35)[:, None] + s.Y[i] * (a * H + b * .35)[:, None]
    def shade(s, p):
        """how light: 1 on the roll, 0 between the locks and in the groove that winds into the middle"""
        i, u, t, a, b = s.polar(p); l = np.sqrt(a * a + b * b); th = np.arctan2(b, a) * s.H[i] + s.P[i]; sp = .5 + .5 * np.cos(th - 6.283 * l / .78); return smooth(.0, .30, t) * (1 - .75 * smooth(.35, .0, sp) * smooth(1.0, .55, l) * smooth(.05, .16, l))
TAIL = [(0, .664, -.318), (0, .648, -.358), (0, .596, -.388), (0, .520, -.400), (0, .440, -.403), (0, .370, -.402), (0, .318, -.400), (0, .262, -.396)]
def model():
    m = Whiskered('calf', lashes(), lambda c: c @ HR.T * HS + HC, (.0014, .0004), (0, .16, -.06)); m.N = 4
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .555, -.200)); m.bone('spine', 'hips', (0, .580, -.020)); m.bone('chest', 'spine', (0, .565, .140))
    m.bone('neck', 'chest', (0, .625, .205)); m.bone('head', 'neck', (0, .772, .272)); m.bone('jaw', 'head', h(0, -.045, .035))
    m.bone('ear', 'head', h(.0860, .0500, -.0310), mirror=True); m.bone('ear2', 'ear', (.180, .848, .300), mirror=True)
    m.bone('tail', 'hips', (0, .660, -.330)); m.bone('tail2', 'tail', TAIL[3]); m.bone('tail3', 'tail2', TAIL[5])
    m.bone('farm', 'chest', (.080, .555, .180), mirror=True); m.bone('fleg', 'farm', (.083, .425, .122), mirror=True); m.bone('fpaw', 'fleg', (.085, .245, .152), mirror=True)
    m.bone('thigh', 'hips', (.080, .555, -.200), mirror=True); m.bone('shank', 'thigh', (.094, .410, -.112), mirror=True); m.bone('hock', 'shank', (.089, .262, -.284), mirror=True); m.bone('hpaw', 'hock', (.089, .092, -.248), mirror=True)
    # body: short and square, the back flat, the belly drawn up toward the flank, hips and seat bones showing
    m.add(sup((0, .557, -.205), (.122, .119, .134), 2.7), 'hips', 0); m.add(sup((0, .552, -.010), (.141, .134, .205), 2.35, rot(-3, 0, 0)), 'spine', .09); m.add(ell((0, .550, .140), (.108, .148, .120)), 'chest', .10)
    m.add(ell((0, .672, .110), (.046, .030, .095)), 'chest', .06); m.add(ell((0, .490, .206), (.058, .078, .058)), 'chest', .06)
    m.add(ell((.109, .650, -.166), (.030, .028, .038)), 'hips', .034, mirror=True); m.add(ell((.050, .634, -.320), (.027, .031, .027)), 'hips', .032, mirror=True); m.add(cone((0, .664, -.250), (0, .664, -.322), .034, .024), 'hips', .045)
    m.cut(ell((.168, .600, -.098), (.045, .050, .052)), .070, mirror=True)
    m.add(cone((0, .610, .165), (0, .770, .268), .112, .088), 'neck', .09); m.add(ell((0, .560, .235), (.050, .080, .045)), 'neck', .06)
    # head: a broad flat forehead, the eyes on its corners, a straight bridge, a deep jaw, a wide square muzzle
    m.add(hd(ell((0, .002, -.006), (.093, .084, .092))), 'head', .055); m.add(hd(sup((0, .048, .022), (.086, .040, .074), 2.6)), 'head', .045); m.add(hd(ell((.066, .012, .056), (.042, .045, .050))), 'head', .035, mirror=True)
    m.add(hd(ell((.045, -.050, .034), (.047, .054, .076))), 'head', .045, mirror=True); m.add(hd(ell((0, -.004, .118), (.059, .047, .088))), 'head', .045)
    m.add(hd(sup((0, -.014, .181), (.068, .046, .046), 2.6)), 'head', .035); m.add(hd(ell((.033, -.036, .186), (.038, .028, .040))), 'head', .016, mirror=True)
    m.add(hd(cone((0, -.050, .062), (0, -.0640, .1700), .046, .0290)), 'jaw', .022); m.add(hd(ell((0, -.0660, .1840), (.036, .024, .030))), 'jaw', .015); m.add(hd(ell((0, .0010, .2130), (.0500, .0210, .0180))), 'head', .010); m.add(hd(ell((0, -.0220, .2130), (.0310, .0260, .0175))), 'head', .010); m.add(hd(ell((0, .066, -.046), (.052, .032, .044))), 'head', .035)
    m.add(hd(chain([(.0500, .0470, .0830), (.0790, .0520, .0690), (.0950, .0430, .0420)], [.0070, .0105, .0075])), 'head', .022, mirror=True); m.add(hd(chain([(.0620, -.0200, .0900), (.0850, -.0230, .0720), (.0960, -.0130, .0480)], [.0060, .0090, .0070])), 'head', .024, mirror=True)
    m.add(hd(cone((.0560, .0760, -.0220), (.0625, .0965, -.0220), .0165, .0120)), 'head', .008, mirror=True)
    def lay(P): return [tuple(float(x) for x in a) for a in unh(m.snap(np.array(hl(P), F), 14))]
    m.nos, m.phil, m.lips = lay(spline(NOSTRIL, 3)), lay(PHIL), lay(spline(LIPS, 4)); w = lambda *a: np.interp(np.linspace(0, 1, a[0]), np.linspace(0, 1, len(a) - 1), a[1:])
    m.cut(hd(chain(m.nos, w(len(m.nos), .0042, .0068, .0056, .0030, .0010))), .007, mirror=True); m.cut(hd(chain(m.phil, [.0010, .0018, .0024])), .008); m.cut(hd(chain(m.lips, w(len(m.lips), .0026, .0030, .0030, .0026, .0018, .0006))), .011, mirror=True)
    m.cut(ball(h(EYE[0] + .003, EYE[1] + .001, EYE[2] + .003), (ER + .0008) * HS), .014, mirror=True)
    m.add(ear(-.08, .52), 'ear', .030, mirror=True); m.add(ear(.50, 1.0), 'ear2', .0, mirror=True)
    m.add(chain(TAIL[:4], [.024, .0170, .0125, .0108], .02), 'tail', .025); m.add(chain(TAIL[3:6], [.0108, .0100, .0105], .02), 'tail2', .015); m.add(chain(TAIL[5:], [.0105, .0205, .0070], .02), 'tail3', .01)
    # legs: long straight bones, thick knees and hocks, dew claws, hooves in two halves
    m.add(ell((.082, .515, .158), (.055, .110, .078)), 'farm', .06, mirror=True); m.add(cone((.084, .440, .132), (.085, .272, .150), .046, .0275), 'fleg', .035, mirror=True); m.add(sup((.085, .246, .157), (.0330, .0400, .0335), 2.4), 'fpaw', .016, mirror=True)
    m.add(cone((.085, .222, .153), (.085, .108, .157), .0228, .0208), 'fpaw', .016, mirror=True); m.add(ell((.085, .092, .156), (.0275, .0275, .0285)), 'fpaw', .012, mirror=True); m.add(cone((.085, .082, .160), (.085, .056, .171), .0225, .0235), 'fpaw', .010, mirror=True)
    m.add(ell((.082, .520, -.205), (.064, .130, .104)), 'thigh', .06, mirror=True); m.add(ell((.089, .420, -.158), (.048, .076, .070)), 'thigh', .05, mirror=True); m.add(cone((.093, .392, -.152), (.089, .278, -.264), .046, .0270), 'shank', .035, mirror=True)
    m.add(ell((.089, .264, -.280), (.0280, .0390, .0350)), 'hock', .018, mirror=True); m.add(ell((.089, .288, -.306), (.0185, .0270, .0185)), 'hock', .016, mirror=True); m.add(cone((.089, .236, -.274), (.089, .110, -.250), .0240, .0215), 'hock', .016, mirror=True)
    m.add(ell((.089, .094, -.247), (.0275, .0275, .0285)), 'hpaw', .012, mirror=True); m.add(cone((.089, .084, -.244), (.089, .056, -.233), .0225, .0235), 'hpaw', .010, mirror=True)
    for x, z, b in ((.085, .172, 'fpaw'), (.089, -.232, 'hpaw')):
        m.add(ball((x + .0125, .080, z - .0410), .0075), b, .006, mirror=True); m.add(ball((x - .0125, .080, z - .0410), .0075), b, .006, mirror=True)
        for d in (-1, 1): m.add(chain([(x + d * .0135, .046, z), (x + d * .0150, .0185, z + .016), (x + d * .0115, .0135, z + .036)], [.0180, .0190, .0125]), b, .005 if d < 0 else .002, mirror=True)
    m.curl = Curls(m); m.bump(m.curl.bump)
    m.eyes = [dict(c=h(*EYE), r=ER * HS, look=[float(a) for a in HR @ norm(LOOK)])]; m.head = h(0, 0, .09)
    m.fur = dict(hips=.0135, spine=.0130, chest=.0135, neck=.0145, head=.0105, jaw=.0095, ear=.0100, ear2=.0090, tail=.0080, tail2=.0070, tail3=.0540, farm=.0115, fleg=.0090, fpaw=.0080, thigh=.0130, shank=.0100, hock=.0085, hpaw=.0080)
    def furmap(q, n):
        g = unh(q); u, wd, on = on_ear(q); inn = smooth(-.05, .4, n @ EAR.R[:, 2]); k = (1 + on * (1.3 * inn * smooth(.40, .80, wd) * smooth(1.0, .75, u) - .15)) * mix(.30, 1, smooth(.040, .076, ln(g - V(*EYE)))) * mix(.45, 1, smooth(.050, .105, ln((g - V(0, -.020, .210)) * V(.8, 1, 1))))
        return k * (1 + 1.45 * mop(g)) * ~m.mine(q)
    m.furmap = furmap
    m.flow = dict(hips=(0, -.45, -1), spine=(0, -.40, -1), chest=(0, -.65, -.8), neck=(0, -.75, -.7), head=(0, .20, -1), jaw=(0, -.3, -1), ear=(.95, -.2, -.1), ear2=(.95, -.25, -.1), tail=(0, -1, -.3), tail2=(0, -1, -.1), tail3=(0, -1, 0), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -1, 0), thigh=(0, -1, -.45), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -1, .1))
    def flow(p, n, C):
        """the hair of the face turns out of a whorl on the forehead; every lock of the mop rolls up; next to an eye the hair points away from it"""
        g = unh(p); sg = np.stack([np.sign(p[:, 0]), np.ones(len(p)), np.ones(len(p))], 1); r = g - WHORL; l = ln(r); r = r / np.maximum(l, 1e-3)[:, None]; gn = n @ HR; r = r + np.cross(gn, r) * (.9 * smooth(.16, .03, l))[:, None]; k = smooth(.17, .12, l) * (1 - on_ear(p * sg)[2]) * smooth(.24, .27, p[:, 2]); C = mix(C, (r @ HR.T).astype(F), k * .9)
        K = m.curl.comb(p); K = K / np.maximum(ln(K), .5)[:, None]; C = mix(C, K, mop(g)); d = p - V(*h(*EYE)) * sg; l = ln(d); d = d - n * np.einsum('ij,ij->i', d, n)[:, None]; k = (smooth(.076, .046, l) * .8)[:, None]; return C * (1 - k) + d / np.maximum(ln(d), 1e-3)[:, None] * k
    m.flowmap = flow
    m.bare = [(hl(PAD), .0240, .009), (h(*EYE), (ER + .0018) * HS, .012), (hl(m.lips), .0034, .009, .2), (hl(m.phil), .003, .007, .1), ([h(.0610, .0930, -.0220), h(.0650, .1080, -.0220)], .0125, .004), ((.085, .018, .186), .032, .010), ((.089, .018, -.218), .032, .010)]
    m.gloss = [(hl(PAD[1:4]), .0150, .012, .85), ([h(-.022, .004, .228), h(.022, .004, .228)], .0140, .010, .85), ((.085, .016, .188), .034, .008, .3), ((.089, .016, -.216), .034, .008, .3), ([h(.0610, .0960, -.0220), h(.0650, .1080, -.0220)], .0125, .004, .3)]
    m.focus = [(h(0, -.022, .205), .110, 1.9), (h(0, .075, .000), .090, 1.5)]; m.thin = dict(ear=.45, ear2=.60)
    m.meta = dict(gait=dict(cad=2.75, reach=.22, back=.26, bounce=.070, pitch=11, flex=10, bound=.05, lead=.08, fore=.50, duty=.26, liftF=.17, liftH=.070, heel=.13, head=.90, flop=2.0, earOut=15, wag=1.1, tail=1.0, tailArch=[-125, 25, 55], lidOpen=50, neck=4, roll=4), look=dict(dense=15, lean=.85, pupil=.76, plush=.85))
    snap = m.snap; m.snap = lambda v, it=3: trim(snap(v, it)) if len(v) > 2000 else snap(v, it)
    return m
def blobs(p, L):
    """distance to the edge of patches (< 0 inside): L = (x, y, z, half sizes)"""
    d = np.full(len(p), 9., F)
    for a in L: r = V(*a[3:6]); d = smin(d, (ln((p - V(*a[:3])) / r) - 1) * float(r.min()), .03)
    return d
def rough(p): return (fbm(p * 9, 3, 11) - .5) * .085 + (fbm(p * 30, 2, 5) - .5) * .022 + (fbm(p * V(95, 60, 60), 2, 8) - .5) * .012             # patches have a crisp edge that is never quite smooth
class Where:
    def __init__(s, p, n, m):
        s.p, s.n, s.m = p, n, m; s.sg = np.where(p[:, 0] < 0, -1, 1).astype(F)[:, None] * V(1, 0, 0) + V(0, 1, 1); s.q = p * s.sg; s.nq = n * s.sg; s.g = unh(s.q); s.w = fbm(p * 9, 3, 2) - .5; s.e = rough(p)
        s.u, s.wd, s.on = on_ear(s.q); s.inn = s.on * smooth(-.05, .40, s.nq @ EAR.R[:, 2]); s.hd = np.maximum(smooth(-.105, -.080, s.g[:, 2] + .35 * s.g[:, 1]) * (p[:, 2] > .2) * (p[:, 1] > np.where(p[:, 2] > .33, .57, .66)), s.on); s.mop = mop(s.g)
def blaze(o, star=.030, bridge=.019, open_=.150):
    """the white of the face, < 0 inside: a star on the forehead, a stripe down the nose that opens over the muzzle"""
    x, y, z = o.g.T; half = np.where(z < .085, star * smooth(-.022, .035, z) - .012 * smooth(.0, -.02, z) + bridge * smooth(.045, .085, z) * .999 - star * smooth(.040, .085, z), bridge) + .085 * smooth(open_ - .035, open_ + .030, z + .25 * np.clip(-y, 0, .1)); return x - half + .35 * o.e + 9 * smooth(.095, .085, z) * smooth(-.02, -.03, y)
def paint(coat, nose=(.880, .575, .550), dark=(.145, .105, .100), ear_in=(.880, .690, .640), rim=(.115, .085, .080), tuft=(.945, .890, .830), hoof=(.250, .205, .190), lash=(.10, .075, .07), horn=(.52, .44, .38), mouth=(.33, .20, .18)):
    nose, dark, ear_in, rim, tuft, hoof, lash, horn, mouth = [V(*a) for a in (nose, dark, ear_in, rim, tuft, hoof, lash, horn, mouth)]
    def f(p, n, m):
        o = Where(p, n, m); g, q = o.g, o.q; c = coat(o).astype(F); x, y, z = g.T; sh = m.curl.shade(p); c = c * (1 - (.40 * (1 - sh) * o.mop)[:, None]); c = c + (c * .10 + .012) * (sh * o.mop)[:, None]
        st = fbm(np.stack([o.u * 5, o.wd * 26, o.u * 3], 1), 2, 4) - .5; c = mix(c, ear_in, o.inn * smooth(.93, .60, o.wd + st * .22) * smooth(1.0, .84, o.u)); c = mix(c, ear_in * V(.66, .55, .53), o.inn * smooth(.62, .10, o.u + .25 * o.wd) * .75)
        c = mix(c, tuft, o.inn * smooth(.38, .72, o.wd + st * .5) * smooth(.95, .70, o.wd) * smooth(.95, .70, o.u) * smooth(.10, .25, o.u) * .80)                                                                    # pale hair grows inward from the rims
        hw = np.interp(y, [-.056, -.044, -.028, -.010, .006, .014, .022], [.012, .017, .030, .047, .052, .049, .030]); pad = smooth(.0020, -.0020, np.maximum(x - hw, y - .0205) + (fbm(p * 60, 2, 3) - .5) * .004) * smooth(.190, .197, z) * (y > -.052); fine = fbm(p * 150, 2, 6) - .5; c = mix(c, nose * (1 + fine * .14)[:, None], pad); c = mix(c, nose * V(1.04, 1.02, 1.0), smooth(.080, .040, ln((g - V(0, -.040, .205)) * V(.8, 1, 1))) * (1 - pad) * .30)
        ns = near_line(g, m.nos); c = mix(c, nose * V(.62, .44, .42), smooth(.0105, .0060, ns) * .85); c = mix(c, dark * .8, smooth(.0064, .0036, ns)); ey = ln(g - V(*EYE)); tear = near_line(g, [(.0540, .0040, .1000), (.0470, -.0040, .1100)]); c = mix(c, rim, smooth(ER + .0095, ER + .0030, ey) * .95); c = mix(c, rim, smooth(.0060, .0022, tear) * .7)
        c = mix(c, mouth, smooth(.0046, .0016, near_line(g, m.lips)) * .85); c = mix(c, mouth, smooth(.0036, .0012, near_line(g, m.phil)) * .7); bud = near_line(g, [(.0605, .0930, -.0220), (.0650, .1080, -.0220)]); c = mix(c, horn, smooth(.0165, .0130, bud)); far = m.whisker(p) < .0030; far[far] = m.sdf(p[far]) > .0007; c[far] = lash
        c = mix(c, hoof * mix(1.25, .85, smooth(.050, .015, p[:, 1]))[:, None], smooth(.0500, .0435, p[:, 1] - .10 * np.clip(np.where(p[:, 2] > 0, .175 - p[:, 2], -.228 - p[:, 2]), -.02, .1)) * .97); dew = np.minimum(ln((q - V(.085, .078, .129)) * V(.6, 1, 1)), ln((q - V(.089, .078, -.275)) * V(.6, 1, 1))); return mix(c, hoof, smooth(.0125, .0080, dew) * .9)
    return f
WHITE, CREAM = V(.965, .950, .925), V(.930, .900, .860)
def white(o): c = mix(np.broadcast_to(WHITE, o.p.shape), CREAM, smooth(.42, .85, fbm(o.p * 6, 3))); return mix(c, V(.90, .855, .800), smooth(.24, .08, o.p[:, 1] + o.w * .08) * .5)
def dye(o, a, b): return mix(np.broadcast_to(V(*a), o.p.shape), V(*b), np.clip(smooth(.45, .85, fbm(o.p * 5, 3, 9)) * .6 + .5 * smooth(.3, .9, o.n[:, 1]), 0, 1))
def face(o, **k): return smooth(-.0035, .0035, blaze(o, **k)) * smooth(-.0035, .0035, -(o.g[:, 2] - .135) + .4 * np.maximum(o.g[:, 1] + .02, 0) + o.e * .4)                                         # 1 where the head has its dark colour
def holstein(o):
    """black and white: a saddle on the left, the right hip black down to the thigh, neck and head black with a blaze"""
    L = [(0, .770, .200, .170, .110, .075), (-.100, .650, .150, .060, .085, .060), (.100, .600, .005, .085, .105, .090), (.015, .695, -.030, .075, .050, .070), (-.085, .640, -.225, .090, .085, .100), (-.115, .520, -.250, .050, .090, .070), (.105, .530, -.285, .050, .055, .045), (-.135, .490, -.020, .045, .050, .045), (.085, .300, .165, .030, .026, .030), (-.09, .355, -.225, .035, .028, .040)]
    k = mix(smooth(.0035, -.0035, blobs(o.p, L) + o.e), face(o), o.hd); return mix(white(o), dye(o, (.160, .141, .145), (.240, .202, .196)), np.maximum(k, o.on))
def red(o):
    """red-brown and white: shoulders and the left hip red, a white belt and white legs, freckles where the colours meet, a broad white face"""
    p = o.p; L = [(0, .770, .195, .170, .125, .095), (.095, .610, .165, .070, .120, .070), (.095, .700, .205, .050, .070, .050), (-.095, .640, .170, .065, .070, .060), (-.115, .590, -.030, .070, .110, .100), (-.030, .695, -.060, .070, .045, .080), (.085, .625, -.215, .085, .095, .095), (.110, .505, -.235, .050, .090, .070), (-.105, .560, -.300, .050, .070, .045), (.09, .340, -.215, .035, .030, .045)]
    d = blobs(p, L) + o.e; g = np.random.default_rng(12); f = np.full(len(p), 9., F)
    for i in range(130): f = np.minimum(f, ln(p - V(g.choice([-1, 1]) * g.uniform(.05, .14), g.uniform(.40, .69), g.uniform(-.32, .22))) / g.uniform(.006, .015))
    k = np.maximum(smooth(.0035, -.0035, d), smooth(1.15, .85, f + o.w * .6) * smooth(.055, .010, d) * .92); k = mix(k, face(o, star=.044, bridge=.031), o.hd); return mix(white(o), dye(o, (.555, .270, .150), (.660, .350, .205)), np.maximum(k, o.on))
def jersey(o):
    """caramel all over, darker on neck, shoulders and hips, pale underneath and around eyes and muzzle; a small blaze, socks and the brush of the tail white"""
    p = o.p; x, y, z = o.q.T; w = o.w; c = mix(np.broadcast_to(V(.800, .560, .345), p.shape), V(.870, .650, .430), smooth(.35, .80, fbm(p * 6, 3))); c = mix(c, V(.640, .400, .225), np.clip(smooth(.18, .30, z + w * .10) * smooth(.55, .70, y) * .75 + smooth(.13, .05, ln((o.q - V(.085, .640, -.18)) * V(1, 1, .8)) + w * .06) * .45 + smooth(.11, .04, ln((o.q - V(.095, .56, .165)) * V(1, .7, 1)) + w * .05) * .40, 0, 1) * (1 - o.hd))
    c = mix(c, V(.955, .850, .700), smooth(.515, .425, y + w * .06 + .9 * np.maximum(np.abs(z - .015) - .075, 0)) * .85); c = mix(c, V(.930, .805, .635), smooth(.0, .7, -o.nq[:, 0]) * smooth(.50, .40, y) * .7); c = mix(c, V(.690, .450, .260), smooth(.2, .8, o.n[:, 2]) * smooth(.42, .36, y) * smooth(.14, .20, y) * .45)
    c = mix(c, V(.700, .455, .270), o.hd * smooth(-.02, .06, o.g[:, 2]) * smooth(.030, -.030, o.g[:, 1] - .02) * .35); c = mix(c, V(.610, .375, .215), o.mop * .55); c = mix(c, V(.950, .820, .640), o.hd * smooth(.062, .042, ln((o.g - V(*EYE)) * V(.9, 1.05, .9)) + w * .014) * .75)
    ring = smooth(.122, .146, o.g[:, 2] + .5 * np.clip(-o.g[:, 1] - .03, 0, .1) + o.e * .5) * smooth(.06, .09, o.g[:, 2]); c = mix(c, V(.975, .925, .850), o.hd * ring); c = mix(c, white(o), o.hd * (1 - smooth(-.0035, .0035, blaze(o, star=.026, bridge=.013, open_=.165)))); c = mix(c, V(.640, .405, .240), o.on * (1 - o.inn) * .6)
    sock = smooth(.006, -.006, y - np.where(z > 0, .150, .170) + o.e * .9); tail = smooth(.42, .36, y + w * .05) * smooth(-.345, -.365, z); return mix(c, white(o), np.maximum(sock, tail))
LOOKS = {
    'a': dict(zh='黑白花', en='Black & white', color=paint(holstein), iris=(.085, .040, .018), lid=(.018, .014, .014)),
    'b': dict(zh='红白花', en='Red & white', color=paint(red, rim=(.150, .095, .080), horn=(.62, .50, .42)), iris=(.100, .045, .016), lid=(.250, .075, .030)),
    'c': dict(zh='焦糖', en='Caramel', color=paint(jersey, nose=(.690, .470, .435), rim=(.170, .110, .085), tuft=(.965, .880, .760), hoof=(.215, .165, .145), horn=(.50, .39, .31)), iris=(.095, .045, .020), lid=(.560, .330, .150)),
}
