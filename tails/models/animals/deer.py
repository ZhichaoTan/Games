"""Fawn, a few weeks old. Long thin legs with little split hooves, a slender neck, huge leaf-shaped ears, very large dark eyes, a wet black nose, rows of white spots, a short tail that shows its white side when it runs."""
from sdfkit import *
TRIS = 8200
S, HY, HZ = 1.06, .850, .282                                                                     # the head is drawn around its joint, then scaled as one piece
def h(x, y, z): return (x * S, HY + (y - .760) * S, HZ + (z - .295) * S)
def r(*a): return tuple(S * i for i in a)
def unh(p): return np.stack([np.abs(p[..., 0]) / S, .760 + (p[..., 1] - HY) / S, .295 + (p[..., 2] - HZ) / S], -1)
EYE = h(.0735, .8220, .3850); ER = .0365; NOSE = h(0, .7520, .5330)
SLIT = [h(.0105, .7425, .5440), h(.0165, .7480, .5420), h(.0205, .7545, .5350), h(.0215, .7600, .5270)]
PHIL = [h(0, .7400, .5440), h(0, .7300, .5400), h(0, .7225, .5340)]
LIPS = [h(0, .7225, .5340), h(.0110, .7185, .5290), h(.0235, .7180, .5150), h(.0335, .7225, .4950), h(.0410, .7300, .4720), h(.0465, .7390, .4500), h(.0490, .7460, .4360)]
EARB, EART, EARX, EARW = h(.064, .862, .286), h(.218, .985, .250), (.58, -.75, -.26), .0560
def ear_w(u): return np.where(u < .46, .40 + .60 * smooth(-.04, .46, u), np.clip(1 - (np.clip(u - .46, 0, 1) / .555) ** 1.75, 0, 1) ** .86)
def ear(u0, u1, t=.0105, bend=.05):
    """a fawn's ear between two parts of its length: a tube at the root, then a wide open leaf with a soft point"""
    a, b = V(*EARB), V(*EART); L = float(np.linalg.norm(b - a)); ay = norm(b - a); ax = norm(V(*EARX) - ay * float(ay @ V(*EARX))); az = np.cross(ax, ay); R = np.stack([ax, ay, az], 1).astype(F)
    def f(p):
        q = (p - a) @ R; u = q[..., 1] / L; uc = np.clip(u, 0, 1); ww = EARW * np.maximum(ear_w(uc), .03); x = q[..., 0]; s = x / EARW; cup = .85 - .42 * smooth(0, .8, uc)
        z = q[..., 2] - bend * L * uc * uc - cup * s * s * EARW + .012 * (1 - uc); dx = np.abs(x) - ww; dy = np.maximum(u0 * L - q[..., 1], q[..., 1] - u1 * L); k = np.clip(np.abs(x) / ww, 0, 1)
        dz = np.abs(z) / np.sqrt(1 + (2 * cup * np.clip(s, -1.3, 1.3)) ** 2) - t * (1.25 - .50 * uc) * (1 - .35 * k * k); ex, ey, ez = np.maximum(dx, 0), np.maximum(dy, 0), np.maximum(dz, 0)
        return (np.sqrt(ex * ex + ey * ey + ez * ez) + np.minimum(np.maximum(np.maximum(dx, dy), dz), 0)) * .8 - .0012
    f.box = (np.minimum(a, b) - .08, np.maximum(a, b) + .08); f.R = R; f.L = L; return f
EAR = ear(0, 1)
def trim(v):
    """thinning the mesh leaves a nibbled rim on a thin ear: moves the points beside the rim exactly onto its outline"""
    sg = np.where(v[:, :1] < 0, -1, 1) * V(1, 0, 0) + V(0, 1, 1); q = (v * sg - V(*EARB)) @ EAR.R; u = q[:, 1] / EAR.L; w = lambda t: EARW * ear_w(np.clip(t, 0, 1)); sl = (w(u + .004) - w(u - .004)) / (.008 * EAR.L); x = q[:, 0]; k = 1 / np.sqrt(1 + sl * sl)
    e = (np.abs(x) - w(u)) * k; ok = (u > .18) & (u < .975) & (e > -.0060) & (e < .01) & (np.abs(q[:, 2]) < .07); m = np.where(ok, .0015 - e, 0); q[:, 0] += np.sign(x) * k * m; q[:, 1] -= sl * k * m; return ((q @ EAR.R.T + V(*EARB)) * sg).astype(F)
def on_ear(q): e = (q - V(*EARB)) @ EAR.R; u = e[..., 1] / EAR.L; x = np.abs(e[..., 0]); return u, x / (EARW * np.maximum(ear_w(np.clip(u, 0, 1)), .05)), smooth(.06, .20, u) * smooth(.080, .062, x) * smooth(.075, .055, np.abs(e[..., 2]))
TAIL = [(0, .640, -.292), (0, .602, -.345), (0, .548, -.378), (0, .492, -.392)]
def model():
    m = Model('deer')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .600, -.185)); m.bone('spine', 'hips', (0, .620, -.015)); m.bone('chest', 'spine', (0, .605, .130))
    m.bone('neck', 'chest', (0, .665, .185)); m.bone('head', 'neck', (0, HY, HZ)); m.bone('jaw', 'head', h(0, .752, .380))
    m.bone('ear', 'head', h(.072, .868, .284), mirror=True); m.bone('ear2', 'ear', h(.140, .922, .270), mirror=True)
    m.bone('tail', 'hips', (0, .640, -.298)); m.bone('tail2', 'tail', TAIL[1]); m.bone('tail3', 'tail2', TAIL[2])
    m.bone('farm', 'chest', (.064, .575, .178), mirror=True); m.bone('fleg', 'farm', (.066, .440, .118), mirror=True); m.bone('fpaw', 'fleg', (.069, .255, .148), mirror=True)
    m.bone('thigh', 'hips', (.064, .575, -.192), mirror=True); m.bone('shank', 'thigh', (.080, .420, -.103), mirror=True); m.bone('hock', 'shank', (.074, .268, -.272), mirror=True); m.bone('hpaw', 'hock', (.074, .088, -.236), mirror=True)
    # body: slim, a little arched, tucked up behind the ribs, the rump rounded and slightly higher than the shoulder
    m.add(ell((0, .606, -.188), (.108, .114, .126)), 'hips', 0); m.add(ell((0, .604, -.020), (.108, .107, .175)), 'spine', .09); m.add(ell((0, .596, .128), (.102, .126, .112)), 'chest', .09)
    m.add(ell((0, .610, .192), (.070, .092, .064)), 'chest', .06); m.add(cone((0, .640, .170), (0, .800, .255), .084, .062), 'neck', .07); m.add(cone((0, .800, .255), h(0, .800, .300), .062, .062), 'neck', .05)
    # head: a small domed skull, the eyes on its corners, a fine short muzzle
    m.add(ell(h(0, .824, .320), r(.084, .082, .094)), 'head', .05); m.add(ell(h(.046, .822, .360), r(.046, .052, .056)), 'head', .04, mirror=True); m.add(ell(h(.040, .775, .348), r(.043, .050, .068)), 'head', .045, mirror=True)
    m.add(ell(h(0, .874, .330), r(.056, .034, .056)), 'head', .04)
    m.add(cone(h(0, .796, .390), h(0, .7600, .4960), .055 * S, .0335 * S), 'head', .045); m.add(ell(h(0, .7540, .5130), r(.0300, .0245, .0290)), 'head', .02); m.add(ell(h(.0135, .7375, .5080), r(.0215, .0180, .0260)), 'head', .012, mirror=True)
    m.add(cone(h(0, .742, .378), h(0, .7220, .4930), .038 * S, .0200 * S), 'jaw', .018); m.add(ell(NOSE, r(.0215, .0160, .0125)), 'head', .008)
    m.cut(chain(PHIL, [.0014, .0020, .0020]), .006); m.cut(chain(LIPS[:5], [.0024, .0026, .0026, .0020, .0008]), .009, mirror=True); m.cut(chain(SLIT, [.0030, .0044, .0036, .0014]), .005, mirror=True)
    m.cut(ball((EYE[0] + .004, EYE[1], EYE[2] + .003), ER + .0008), .018, mirror=True); m.add(chain([h(.054, .8590, .4120), h(.080, .8630, .3900), h(.095, .8540, .3580)], [.0070, .0105, .0075]), 'head', .022, mirror=True); m.add(chain([h(.066, .7860, .4060), h(.086, .7850, .3820), h(.094, .7950, .3560)], [.0060, .0085, .0065]), 'head', .024, mirror=True)
    m.add(ear(-.08, .52), 'ear', .026, mirror=True); m.add(ear(.50, 1.0), 'ear2', .0, mirror=True)
    m.add(chain(TAIL[:2], [.030, .030], .02), 'tail', .03); m.add(chain(TAIL[1:3], [.030, .028], .02), 'tail2', .02); m.add(chain(TAIL[2:], [.028, .014], .02), 'tail3', .02)
    # legs: long and thin, knees and hocks a little thicker, small split hooves
    m.add(ell((.066, .530, .155), (.046, .100, .066)), 'farm', .05, mirror=True); m.add(cone((.067, .465, .130), (.069, .285, .146), .037, .0205), 'fleg', .035, mirror=True); m.add(ell((.069, .258, .152), (.0230, .0330, .0260)), 'fpaw', .016, mirror=True)
    m.add(cone((.069, .235, .149), (.069, .100, .153), .0162, .0140), 'fpaw', .016, mirror=True); m.add(ell((.069, .088, .152), (.0180, .0220, .0190)), 'fpaw', .012, mirror=True); m.add(cone((.069, .080, .154), (.069, .050, .166), .0150, .0158), 'fpaw', .010, mirror=True)
    m.add(ell((.066, .530, -.190), (.056, .125, .098)), 'thigh', .06, mirror=True); m.add(ell((.074, .440, -.140), (.041, .074, .064)), 'thigh', .05, mirror=True); m.add(cone((.079, .412, -.138), (.075, .285, -.256), .040, .0205), 'shank', .035, mirror=True)
    m.add(ell((.074, .272, -.270), (.0200, .0320, .0270)), 'hock', .018, mirror=True); m.add(ell((.074, .292, -.289), (.0130, .0230, .0140)), 'hock', .016, mirror=True); m.add(cone((.074, .248, -.264), (.074, .104, -.238), .0170, .0145), 'hock', .016, mirror=True)
    m.add(ell((.074, .090, -.236), (.0180, .0220, .0190)), 'hpaw', .012, mirror=True); m.add(cone((.074, .082, -.234), (.074, .050, -.221), .0150, .0158), 'hpaw', .010, mirror=True)
    for x, z, b in ((.069, .170, 'fpaw'), (.074, -.217, 'hpaw')):
        for d in (-1, 1): m.add(chain([(x + d * .0090, .044, z), (x + d * .0100, .0140, z + .014), (x + d * .0068, .0095, z + .030)], [.0122, .0135, .0085]), b, .005 if d < 0 else .002, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=(.72, .08, .69))]; m.head = h(0, .80, .42)
    m.fur = dict(hips=.026, spine=.023, chest=.024, neck=.024, head=.0125, jaw=.011, ear=.0085, ear2=.0075, tail=.040, tail2=.050, tail3=.050, farm=.019, fleg=.011, fpaw=.0085, thigh=.022, shank=.013, hock=.0095, hpaw=.0085)
    def furmap(q, n):
        u, wd, on = on_ear(q); inn = smooth(-.05, .4, n @ EAR.R[:, 2]); return (1 + on * (1.4 * inn * smooth(.30, .75, wd) * smooth(.98, .80, u) - .1)) * mix(.35, 1, smooth(.040, .080, ln(q - V(*EYE)))) * mix(.6, 1, smooth(.03, .09, ln(q - V(*h(0, .745, .520)))))
    m.furmap = furmap
    m.flow = dict(hips=(0, -.45, -1), spine=(0, -.35, -1), chest=(0, -.6, -.8), neck=(0, -.9, -.45), head=(0, .35, -1), jaw=(0, -.3, -1), ear=(.75, .66, -.1), ear2=(.75, .66, -.1), tail=(0, -1, -.6), tail2=(0, -1, -.5), tail3=(0, -1, -.3), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -1, 0), thigh=(0, -1, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -1, .1))
    def flow(p, n, C):
        """next to an eye the hair points away from it; inside the ear it grows from the rims to the middle"""
        d = p - V(*EYE) * np.stack([np.sign(p[:, 0]), np.ones(len(p)), np.ones(len(p))], 1); l = ln(d); d = d - n * np.einsum('ij,ij->i', d, n)[:, None]; k = (smooth(.074, .044, l) * .8)[:, None]; return C * (1 - k) + d / np.maximum(ln(d), 1e-3)[:, None] * k
    m.flowmap = flow
    m.bare = [(NOSE, .0230, .010), (SLIT, .0050, .006), (EYE, ER + .0020, .014), (LIPS, .003, .010, .25), (PHIL, .003, .008, .1), ((.069, .014, .184), .024, .012), ((.074, .014, -.203), .024, .012)]
    m.gloss = [(NOSE, .0225, .006, 1.0), ((.069, .014, .186), .026, .010, .5), ((.074, .014, -.201), .026, .010, .5)]; m.focus = [(h(0, .745, .515), .100, 2.2)]; m.thin = dict(ear=.9, ear2=1.0)
    m.meta = dict(gait=dict(cad=2.75, reach=.25, back=.25, bounce=.115, pitch=11, flex=11, bound=.03, lead=.05, fore=.50, duty=.24, liftF=.17, liftH=.115, head=.92, flop=.9, wag=1.1, tail=.8, tailUp=-62, lidOpen=64, neck=6, roll=2), look=dict(dense=14, lean=.85, pupil=.74, plush=.85))
    m.dots = spots(m)
    snap = m.snap; m.snap = lambda v, it=3: trim(snap(v, it)) if len(v) > 2000 else snap(v, it)
    return m
def spots(m):
    """white spots: one neat row along each side of the spine, then looser rows down the flank and over the haunch"""
    g = np.random.default_rng(5); P, R = [], []
    for sd in (-1, 1):
        for a, z0, z1, n, big, j in ((15, -.275, .165, 11, .0112, .06), (40, -.285, .150, 10, .0128, .22), (66, -.280, .120, 9, .0130, .30), (92, -.265, .070, 7, .0122, .34), (117, -.225, .020, 5, .0105, .34)):
            t = np.linspace(z0, z1, n) + (z1 - z0) / n * (g.uniform(-j, j, n) + (.5 if a in (40, 92) else 0))
            for z in t:
                b = np.radians(a + g.uniform(-22, 22) * j); P.append((sd * .16 * np.sin(b), .605 + .16 * np.cos(b), z)); R.append(big * g.uniform(.82, 1.18))
    P = m.snap(np.array(P, F), 24); return P, np.array(R, F)
def paint(top, back, under, face, white, ear_out, ear_in, line=(.20, .13, .10), spot=.95, rim=(.10, .075, .068), hoof=(.13, .105, .10), nose=(.085, .070, .070), mask=.0):
    top, back, under, face, white, ear_out, ear_in, line, rim, hoof, nose = [V(*a) for a in (top, back, under, face, white, ear_out, ear_in, line, rim, hoof, nose)]
    def f(p, n, m):
        sg = np.where(p[:, 0] < 0, -1, 1).astype(F)[:, None] * V(1, 0, 0) + V(0, 1, 1); q = p * sg; nq = n * sg; x, y, z = q.T; g = unh(p); gx, gy, gz = g.T; w = fbm(p * 11, 3, 2) - .5; w2 = fbm(p * V(30, 30, 11), 3, 7) - .5; hd = smooth(.255, .30, z + (y - .80) * .5) * smooth(.75, .80, y + .25 * (z - .30))
        c = mix(np.broadcast_to(top, p.shape), back, np.clip(smooth(.05, .95, n[:, 1] + w * .8) * .75 * (y > .5) + .35 * w2, 0, 1)); c = mix(c, back, smooth(.018, .006, x + w * .012) * smooth(.62, .66, y) * (z < .27) * .8)
        body = smooth(.40, .46, y) * (1 - hd); c = mix(c, under, smooth(.578, .520, y + w * .05 + .035 * smooth(.02, .10, np.abs(z + .03)) ) * smooth(.44, .48, y) * smooth(.30, -.25, n[:, 1]) * smooth(.16, .06, z) * smooth(-.27, -.21, z))
        inner = smooth(.05, .55, -nq[:, 0]) * smooth(.055, .035, np.abs(z - np.where(z > 0, .15, -.20)) - .06); c = mix(c, under, inner * smooth(.56, .48, y) * smooth(.12, .24, y) * .9); c = mix(c, back, smooth(.24, .10, y + w * .06) * .25)
        c = mix(c, white, smooth(.080, .045, ln((q - V(0, .735, .285)) * V(1.2, .62, .9)) + w * .03) * smooth(.1, .5, n[:, 2] - .4 * n[:, 1]) * .85 * (1 - hd)); c = mix(c, white, smooth(.060, .020, x) * smooth(.25, .8, n[:, 2]) * smooth(.66, .60, y) * smooth(.12, .18, z) * .55)
        P, R = m.dots; d = np.full(len(p), 9., F)
        for a, b in zip(P, R): d = np.minimum(d, ln((p - a) * V(1, 1, .82)) / b)
        c = mix(c, white, smooth(1.22, .74, d + w * .45) * spot * (1 - hd))
        # rump and tail: brown above, white beneath and around the tail
        t = near_line(q, np.array(TAIL)); tl = smooth(-.300, -.318, z) * smooth(.050, .040, t); c = mix(c, white, smooth(.085, .055, ln((q - V(0, .560, -.300)) * V(1, .68, 1)) + w * .02) * smooth(.15, .65, -n[:, 2]) * .95); c = mix(c, back, tl * .9); c = mix(c, white, tl * np.maximum(smooth(.010, .020, x + w * .008) * .9, smooth(-.10, .30, -n[:, 1] * .55 + n[:, 2] * .85)))
        # face
        c = mix(c, face, hd * .75 * smooth(.40, .47, gz + w * .04)); c = mix(c, back, hd * smooth(.034, .012, gx + w * .02) * smooth(.79, .84, gy + w * .03) * .75); c = mix(c, white, hd * smooth(.0600, .0420, ln((q - V(*EYE)) * V(1, .95, .9)) + w * .012) * .72)
        c = mix(c, white, hd * smooth(.758, .728, gy + w * .025 - .10 * (gz - .50)) * .95); c = mix(c, white, hd * smooth(.040, .028, ln((g - V(.012, .741, .512)) * V(.8, 1, .9)) + w * .01) * .9); c = mix(c, line, hd * smooth(.014, .006, ln((g - V(.030, .716, .492)) * V(1, 1, .7))) * .55)
        u, wd, on = on_ear(q); inn = on * smooth(-.05, .35, nq @ EAR.R[:, 2]); c = mix(c, ear_out, on * .8); c = mix(c, white, inn * smooth(.38, .72, wd + w * .3) * .95); c = mix(c, ear_in, inn * smooth(.72, .30, wd + w * .3)); c = mix(c, line, on * np.maximum(smooth(.93, 1.0, wd) * .8, smooth(.90, .985, u)) * .8 * (1 - .4 * smooth(.6, .2, u)))
        ey = ln(q - V(*EYE)); tear = near_line(q, [h(.066, .800, .428), h(.052, .789, .446)]); c = mix(c, rim, smooth(ER + .0100, ER + .0030, ey) * .95); c = mix(c, rim, smooth(.0060, .0022, tear) * .75)
        nn = ln((q - V(*NOSE)) * V(1, 1.22, .9)); c = mix(c, nose, smooth(.0268, .0222, nn + w * .004)); c = mix(c, nose * .45, smooth(.0062, .0036, near_line(q, SLIT))); c = mix(c, line * .7, smooth(.0042, .0014, near_line(q, m.line(LIPS))) * .85); c = mix(c, nose, smooth(.0050, .0018, near_line(q, m.line(PHIL))) * .9)
        return mix(c, hoof, smooth(.043, .035, y - .10 * np.clip(np.where(z > 0, .175 - z, -.212 - z), -.02, .1)) * .97)
    return f
LOOKS = {
    'a': dict(zh='梅花', en='Russet', color=paint((.740, .490, .310), (.560, .345, .205), (.965, .915, .840), (.695, .475, .320), (.985, .960, .915), (.610, .410, .275), (.900, .700, .610)), iris=(.060, .026, .012), lid=(.33, .15, .06)),
    'b': dict(zh='奶白', en='Cream', color=paint((.905, .800, .655), (.830, .700, .540), (.985, .965, .930), (.930, .850, .745), (.992, .982, .962), (.900, .805, .680), (.945, .765, .700), line=(.52, .39, .31), rim=(.20, .14, .12), hoof=(.34, .27, .235), nose=(.115, .088, .085)), iris=(.075, .036, .018), lid=(.66, .48, .32)),
    'c': dict(zh='黑梅花', en='Dark sika', color=paint((.360, .235, .165), (.235, .150, .112), (.680, .570, .470), (.330, .225, .170), (.955, .915, .850), (.300, .200, .150), (.640, .465, .400), line=(.115, .085, .075), hoof=(.115, .095, .09)), iris=(.075, .034, .015), lid=(.070, .032, .018)),
}
