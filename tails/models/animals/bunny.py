"""Baby rabbit. An arched back, big haunches over long hind feet, tall thin ears that glow in the sun, a white cotton tail."""
from sdfkit import *
TRIS = 8200
S, HY, HZ = 1.13, .518, .198                                                                     # the head is drawn around its joint, then scaled as one piece
def h(x, y, z): return (x * S, HY + (y - .525) * S, HZ + (z - .245) * S)
def r(*a): return tuple(S * i for i in a)
EYE = h(.0815, .5930, .3630); NOSE = h(0, .5390, .4800); TAIL = (0, .372, -.372)
PHIL = [h(0, .5300, .4860), h(0, .5150, .4850), h(0, .5030, .4790)]; LIPS = [h(0, .5030, .4790), h(.010, .4955, .4740), h(.022, .4945, .4610), h(.034, .4995, .4410), h(.044, .5080, .4180)]
SLIT = [h(.0030, .5335, .4865), h(.0085, .5385, .4845), h(.0135, .5430, .4785)]
EARB, EART, EARX, EARW = h(.040, .652, .252), h(.088, .975, .208), (.88, .02, -.46), .0535
def ear_w(u): return np.where(u < .46, .44 + .56 * smooth(-.04, .46, u), np.clip(1 - (np.clip(u - .46, 0, 1) / .555) ** 2, 0, 1) ** .56)
def ear_x(u): return .011 * np.sin(np.pi * np.clip(u, 0, 1) ** .85) - .004 * u                   # the outer edge is rounder than the inner one
def ear(u0, u1, t=.0105, bend=-.06):
    """a rabbit's ear between two heights: rolled into a tube at the root, an open spoon higher up, thin to the rim"""
    a, b = V(*EARB), V(*EART); L = float(np.linalg.norm(b - a)); ay = norm(b - a); ax = norm(V(*EARX) - ay * float(ay @ V(*EARX))); az = np.cross(ax, ay); R = np.stack([ax, ay, az], 1).astype(F)
    def f(p):
        q = (p - a) @ R; u = q[..., 1] / L; uc = np.clip(u, 0, 1); ww = EARW * np.maximum(ear_w(uc), .04); x = q[..., 0] - ear_x(uc); s = x / EARW; cup = .95 - .60 * smooth(0, .75, uc)
        z = q[..., 2] - bend * L * uc * uc - cup * s * s * EARW + .010 * (1 - uc); dx = np.abs(x) - ww; dy = np.maximum(u0 * L - q[..., 1], q[..., 1] - u1 * L); k = np.clip(np.abs(x) / ww, 0, 1)
        dz = np.abs(z) / np.sqrt(1 + (2 * cup * np.clip(s, -1.3, 1.3)) ** 2) - t * (1.25 - .45 * uc) * (1 - .35 * k * k); ex, ey, ez = np.maximum(dx, 0), np.maximum(dy, 0), np.maximum(dz, 0)
        return (np.sqrt(ex * ex + ey * ey + ez * ez) + np.minimum(np.maximum(np.maximum(dx, dy), dz), 0)) * .8 - .0012
    f.box = (np.minimum(a, b) - .09, np.maximum(a, b) + .09); f.R = R; f.L = L; return f
def around_eye(p, n, T):
    """next to an eye the hair points away from it"""
    d = p - V(*EYE) * np.stack([np.sign(p[:, 0]), np.ones(len(p)), np.ones(len(p))], 1); l = ln(d); d = d - n * np.einsum('ij,ij->i', d, n)[:, None]; k = (smooth(.078, .046, l) * .9)[:, None]; return T * (1 - k) + d / np.maximum(ln(d), 1e-3)[:, None] * k
def model():
    m = Model('bunny')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .335, -.160)); m.bone('spine', 'hips', (0, .390, -.02)); m.bone('chest', 'spine', (0, .355, .095))
    m.bone('neck', 'chest', (0, .425, .145)); m.bone('head', 'neck', (0, HY, HZ)); m.bone('jaw', 'head', h(0, .497, .345))
    m.bone('ear', 'head', h(.042, .668, .250), mirror=True); m.bone('ear2', 'ear', h(.066, .830, .224), mirror=True)
    m.bone('tail', 'hips', (0, .350, -.315)); m.bone('tail2', 'tail', (0, .370, -.360)); m.bone('tail3', 'tail2', (0, .385, -.395))
    m.bone('farm', 'chest', (.066, .310, .110), mirror=True); m.bone('fleg', 'farm', (.068, .175, .072), mirror=True); m.bone('fpaw', 'fleg', (.063, .045, .108), mirror=True)
    m.bone('thigh', 'hips', (.088, .305, -.160), mirror=True); m.bone('shank', 'thigh', (.112, .185, -.050), mirror=True); m.bone('hock', 'shank', (.112, .110, -.235), mirror=True); m.bone('hpaw', 'hock', (.110, .035, -.095), mirror=True)
    # body: an egg, big end at the back, the back one long arch
    m.add(ell((0, .330, -.170), (.160, .185, .180)), 'hips', 0); m.add(ell((0, .372, -.055), (.148, .168, .180)), 'spine', .11); m.add(ell((0, .330, .085), (.122, .152, .130)), 'chest', .11)
    m.add(ell((0, .345, .150), (.090, .110, .080)), 'chest', .07); m.add(cone((0, .400, .080), (0, .510, .180), .122, .108), 'neck', .10)
    # head: long rounded skull, full cheeks, a short blunt muzzle with two whisker pads
    m.add(ell(h(0, .585, .290), r(.102, .097, .106)), 'head', .06); m.add(ell(h(0, .608, .346), r(.069, .067, .076)), 'head', .05); m.add(ell(h(.050, .532, .322), r(.064, .074, .082)), 'head', .045, mirror=True)
    m.add(cone(h(0, .562, .384), h(0, .533, .440), .062 * S, .042 * S), 'head', .045); m.add(ell(h(.0190, .5145, .4550), r(.0260, .0240, .0262)), 'head', .014, mirror=True)
    m.add(cone(h(0, .493, .370), h(0, .4865, .4340), .042 * S, .0230 * S), 'jaw', .022); m.add(ell(NOSE, r(.0145, .0095, .0095)), 'head', .008)
    m.cut(chain(PHIL, [.0016, .0022, .0026]), .007); m.cut(chain(LIPS, [.0028, .0030, .0030, .0026, .0012]), .008, mirror=True); m.cut(chain(SLIT, [.0014, .0022, .0014]), .004, mirror=True)
    m.cut(ball((EYE[0] + .004, EYE[1], EYE[2] + .003), .0355), .018, mirror=True); m.add(chain([h(.060, .6280, .3850), h(.081, .6310, .3620), h(.092, .6245, .3340)], [.006, .009, .006]), 'head', .022, mirror=True)
    m.add(ear(-.08, .52), 'ear', .030, mirror=True); m.add(ear(.50, 1.0), 'ear2', .0, mirror=True)
    m.add(ball(TAIL, .048), 'tail2', .02); m.add(ell((0, .358, -.335), (.038, .038, .040)), 'tail', .03); m.add(ball((0, .384, -.386), .040), 'tail3', .02)
    # legs: slim straight front legs; behind, a big egg-shaped haunch, the shank tucked in, a long foot
    m.add(cone((.066, .300, .110), (.067, .175, .078), .064, .043), 'farm', .05, mirror=True); m.add(cone((.067, .175, .078), (.063, .055, .106), .036, .0275), 'fleg', .03, mirror=True); m.add(ell((.062, .029, .126), (.0320, .0275, .0430)), 'fpaw', .025, mirror=True)
    m.add(ell((.096, .258, -.168), (.080, .150, .148)), 'thigh', .055, mirror=True); m.add(ell((.114, .185, -.075), (.054, .080, .082)), 'thigh', .05, mirror=True)
    m.add(cone((.114, .180, -.062), (.112, .114, -.225), .050, .036), 'shank', .04, mirror=True); m.add(cone((.112, .104, -.234), (.110, .037, -.095), .0325, .0295), 'hock', .03, mirror=True); m.add(ell((.110, .0290, -.0500), (.0380, .0280, .0600)), 'hpaw', .03, mirror=True)
    for x, z in ((.062, .166), (.110, .004)):
        for dx in (-.0125, .0, .0125): m.cut(cone((x + dx, .046, z - .012), (x + dx, .008, z + .004), .0026, .0026), .008, mirror=True)
    m.eyes = [dict(c=EYE, r=.0345, look=(.79, .10, .61))]; m.head = h(0, .57, .38)
    m.fur = dict(hips=.034, spine=.033, chest=.036, neck=.036, head=.019, jaw=.014, ear=.0135, ear2=.0125, tail=.034, tail2=.036, tail3=.036, farm=.024, fleg=.014, fpaw=.012, thigh=.033, shank=.024, hock=.015, hpaw=.012)
    m.flow = dict(hips=(0, -.40, -1), spine=(0, -.30, -1), chest=(0, -.65, -.8), neck=(0, -.35, -1), head=(0, .25, -1), jaw=(0, -.4, -1), ear=(.1, 1, 0), ear2=(.1, 1, 0), tail=(0, .2, -1), tail2=(0, .2, -1), tail3=(0, .2, -1), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -.4, .9), thigh=(0, -.75, -.7), shank=(0, -1, -.3), hock=(0, -.5, .8), hpaw=(0, -.3, .9))
    def furmap(q, n):
        u, wd, on = on_ear(q); inn = smooth(-.1, .4, n[:, 2]); f = 1 - on * np.maximum(.45 * inn, .80 * smooth(.60, .96, wd))
        return f * (1 + .60 * smooth(.080, .02, ln((q - V(*h(.098, .520, .300))) * V(.8, 1, 1))) + .30 * smooth(.12, .02, ln(q - V(0, .36, .22))) - .50 * smooth(.100, .050, ln((q - V(*h(0, .525, .448))) * V(1, 1, .9)))) * mix(.20, 1.0, smooth(.040, .080, ln((q - V(*EYE)) * V(.85, 1, 1))))
    m.furmap = furmap
    def flow(p, n, C):
        """rabbit fur is soft and stands up: half as combed as a dog's; on the tail every hair goes its own way"""
        T = C - n * np.einsum('ij,ij->i', C, n)[:, None]; l = ln(T); T = T / np.maximum(l, 1e-3)[:, None] * np.minimum(l / .35, 1)[:, None]
        T = around_eye(p, n, T); k = smooth(.085, .065, ln(p - V(*TAIL))); body = smooth(.46, .40, p[:, 1]) * smooth(.12, .16, p[:, 1]); st = .92 - .36 * np.maximum(body, smooth(.10, .02, p[:, 2]) * smooth(.12, .16, p[:, 1]))
        a = np.stack([fbm(p * 24, 2, 9), fbm(p * 24 + 40, 2, 4), fbm(p * 24 + 80, 2, 6)], 1) - .5; return .25 * (T * (st * (1 - k))[:, None] + a * (k * 1.6)[:, None])
    m.flowmap = flow
    m.bare = [(NOSE, .0130, .012), (EYE, .0385, .020), (LIPS, .003, .013, .30), (PHIL, .002, .010, .30)]; m.gloss = [(NOSE, .013, .006, .55)]; m.focus = [(h(0, .525, .468), .095, 2.4)] + [((sg * a, b, c), .115, 1.35) for sg in (1, -1) for a, b, c in ((.062, .800, .185), (.088, .960, .165))]; m.thin = dict(ear=.8, ear2=1.0)
    m.meta = dict(gait=dict(cad=2.8, reach=.36, back=.50, bounce=-.042, pitch=13, flex=24, hop=1, bound=.02, lead=.11, fore=.57, duty=.27, liftF=.12, liftH=.13, crouch=0, earBack=8, flop=1.2, wag=.5, tailUp=-34, lidOpen=62), look=dict(dense=20, lean=.62, pupil=.66, plush=.8, fuzz=1.15))
    snap = m.snap; m.snap = lambda v, it=3: trim(snap(v, it)) if len(v) > 2000 else snap(v, it)
    return m
EAR = ear(0, 1)
def trim(v):
    """thinning the mesh leaves a nibbled rim on a thin ear: moves the points beside the rim exactly onto its outline"""
    sg = np.where(v[:, :1] < 0, -1, 1) * V(1, 0, 0) + V(0, 1, 1); q = (v * sg - V(*EARB)) @ EAR.R; u = q[:, 1] / EAR.L; w = lambda t: EARW * ear_w(np.clip(t, 0, 1)); sl = (w(u + .004) - w(u - .004)) / (.008 * EAR.L); x = q[:, 0] - ear_x(np.clip(u, 0, 1)); k = 1 / np.sqrt(1 + sl * sl)
    e = (np.abs(x) - w(u)) * k; ok = (u > .10) & (u < .985) & (e > -.0060) & (e < .01) & (np.abs(q[:, 2]) < .07); m = np.where(ok, .0015 - e, 0); q[:, 0] += np.sign(x) * k * m; q[:, 1] -= sl * k * m; return ((q @ EAR.R.T + V(*EARB)) * sg).astype(F)
def on_ear(q):
    """height along the ear 0..1, distance from its middle line 0..1 (rim), and 1 on the ear, 0 elsewhere"""
    e = (q - V(*EARB)) @ EAR.R; u = e[:, 1] / EAR.L; x = np.abs(e[:, 0] - ear_x(u)); return u, x / (EARW * np.maximum(ear_w(np.clip(u, 0, 1)), .05)), smooth(.02, .10, u) * smooth(.080, .060, x)
def masks(p, n):
    """where things are on a rabbit: inside of the ears, height along the ear, fine noise"""
    sg = np.where(p[:, 0] < 0, -1, 1).astype(F)[:, None] * V(1, 0, 0) + V(0, 1, 1); q = p * sg; nq = n * sg; u, wd, on = on_ear(q)
    return q, nq, u, wd, on, on * smooth(-.05, .40, nq @ EAR.R[:, 2])
def face(c, q, m, nose, line, rim):
    c = mix(c, V(*rim), smooth(.0440, .0360, ln(q - V(*EYE))) * .90); c = mix(c, V(*nose), smooth(.0225, .0140, ln((q - V(*NOSE)) * V(1, 1.35, 1)))); c = mix(c, V(*line), smooth(.0040, .0014, near_line(q, m.line(LIPS))) * .72)
    c = mix(c, V(*line), smooth(.0042, .0014, near_line(q, m.line(PHIL))) * .85); return mix(c, V(*nose) * .32, smooth(.0036, .0015, near_line(q, m.line(SLIT))) * .95)
def snow(p, n, m):
    q, nq, u, wd, on, inn = masks(p, n); w = fbm(p * 8, 3, 2) - .5; c = mix(np.broadcast_to(V(.970, .957, .938), p.shape), V(.925, .900, .868), smooth(.45, .85, fbm(p * 5, 3) + .2 * (q[:, 1] < .25)))
    c = mix(c, V(.80, .77, .76), on * smooth(.35, 1.0, u + w * .3) * .55); c = mix(c, V(.93, .66, .62), inn * smooth(1.0, .55, wd) * smooth(1.02, .80, u) * .85); c = mix(c, V(.86, .80, .78), smooth(.066, .022, ln(q - V(*h(0, .540, .483)))) * .55)
    return face(c, q, m, (.90, .58, .56), (.62, .42, .40), (.62, .50, .47))
def wild(p, n, m):
    q, nq, u, wd, on, inn = masks(p, n); w = fbm(p * 9, 3, 2) - .5; x, y, z = q.T
    # every hair is banded: fine dark ticking over buff, darker along the back, a rusty nape
    tick = fbm(p * V(64, 64, 28), 2, 7) * .58 + fbm(p * V(27, 27, 13), 2, 5) * .28 + fbm(p * V(9, 9, 6), 2, 5) * .14; c = mix(np.broadcast_to(V(.655, .565, .460), p.shape), V(.565, .480, .385), smooth(.28, .44, y)); c = mix(c, V(.310, .252, .205), smooth(.36, .74, tick + .13 * smooth(.40, .54, y) - .05))
    c = mix(c, V(.68, .47, .295), smooth(.150, .040, ln((q - V(0, .545, .085)) * V(1.1, .9, .75)) + w * .05) * .85); c = mix(c, V(.795, .695, .580), smooth(.150, .070, ln((q - V(0, .310, .230)) * V(1, .75, .9)) + w * .05) * .85)
    # fawn legs, white only on their inside, under the belly and the chin
    leg = smooth(.030, .055, z) * smooth(.225, .180, y + w * .05); c = mix(c, V(.700, .575, .445), np.maximum(leg * .8, smooth(.115, .06, y + w * .04)))
    white = smooth(.215, .160, y + w * .05 + .16 * np.maximum(x - .075, 0) - .02 * smooth(.0, .2, z)) * (1 - smooth(.060, .085, x) * smooth(.050, .015, z)) * (1 - leg * smooth(-.55, .0, nq[:, 0] + .4 * nq[:, 2])) * smooth(.050, .085, y)
    white = np.maximum(white, smooth(h(0, .505, 0)[1], h(0, .478, 0)[1], y + w * .03) * smooth(.21, .26, z) * smooth(.355, .425, y + w * .06)); c = mix(c, V(.950, .920, .870), white)
    c = mix(c, V(.870, .770, .640), smooth(.058, .044, ln((q - V(*EYE)) * V(.6, 1, .9))) * .85); c = mix(c, V(.80, .70, .58), smooth(.055, .028, ln(q - V(*h(0, .520, .478)))) * .8)
    # ears: flesh inside, fawn back, a black edge at the tip; tail dark on top, white below
    c = mix(c, V(.82, .63, .55), inn * smooth(1.0, .6, wd) * .8); c = mix(c, V(.15, .115, .095), on * smooth(.84, .97, u + w * .1) * (1 - inn * .4)); c = mix(c, V(.62, .515, .40), on * (1 - inn) * smooth(.8, .5, u) * .5)
    c = mix(c, mix(np.broadcast_to(V(.965, .950, .920), p.shape), V(.30, .23, .175), smooth(.45, .75, n[:, 1])), smooth(.075, .060, ln(p - V(*TAIL)))); return face(c, q, m, (.70, .47, .43), (.34, .24, .20), (.16, .12, .10))
def dutch(p, n, m):
    q, nq, u, wd, on, inn = masks(p, n); w = fbm(p * 14, 3, 2) - .5; x, y, z = q.T; dark = V(.250, .165, .122); white = V(.945, .925, .895); c = mix(np.broadcast_to(dark, p.shape), V(.170, .110, .084), smooth(.4, .8, fbm(p * 6, 3)))
    front = smooth(-.012, .012, z + w * .035 - .02 + .10 * (y - .35)); k = front * (1 - smooth(-.010, .010, (y - .470) + .75 * (z - .16) + w * .03) * (y > .3))
    blaze = smooth(.010, -.010, x - .018 - .065 * smooth(.35, .43, z) - .012 * smooth(.62, .55, y) + w * .02) * smooth(.26, .29, z); muzzle = smooth(.085, .070, ln((q - V(*h(0, .515, .460))) * V(1, 1, .85)) + w * .02); k = np.maximum(k, np.maximum(blaze, muzzle) * (y > .40))
    c = mix(c, white, np.clip(k, 0, 1)); c = mix(c, white, smooth(.090, .070, y + w * .03) * smooth(-.30, -.24, z)); c = mix(c, V(.54, .42, .39), inn * smooth(1.0, .55, wd) * .75); d = ln(p - V(*TAIL)); c = mix(c, mix(np.broadcast_to(white, p.shape), dark, smooth(.50, .80, n[:, 1])), smooth(.075, .060, d))
    return face(c, q, m, (.84, .56, .53), (.45, .30, .28), (.09, .07, .065))
LOOKS = {
    'a': dict(zh='雪白', en='Snow', color=snow, iris=(.070, .034, .016), lid=(.78, .69, .63)),
    'b': dict(zh='野兔灰', en='Wild', color=wild, iris=(.090, .045, .018), lid=(.30, .20, .12)),
    'c': dict(zh='道奇', en='Dutch', color=dutch, iris=(.070, .034, .016), lid=(.050, .022, .012)),
}
