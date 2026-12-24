"""Squirrel. A small hunched body with big haunches and fine hands, a round head with a short muzzle, big bright eyes in a pale ring, upright ears that end in long tufts, and an enormous tail that stands as an S behind the back: flat and wide like a feather, dark along the middle, pale at the fringe (meta gait plume)."""
from sdfkit import *
TRIS = 8200
S, HY, HZ = 1.10, .466, .212                                                                     # the head is drawn around its joint, then scaled as one piece
def h(x, y, z): return (x * S, HY + (y - .500) * S, HZ + (z - .222) * S)
def r(*a): return tuple(S * i for i in a)
EYE = h(.0735, .5985, .3270); ER = .0388; LOOK = (.63, .06, .775); NOSE = h(0, .5510, .4500)
_f = norm(LOOK); _x = norm(np.cross((0, 1, 0), _f)); _y = np.cross(_f, _x)
def lid(a, u, o):
    """a point round the eye: a = degrees (0 the outer corner, 90 above), u = how far from the middle, o = how far in front, both in parts of the ball"""
    a = np.radians(a); return tuple(float(i) for i in V(*EYE) + (_x * np.cos(a) + _y * np.sin(a)) * u * ER + _f * o * ER)
PHIL = [h(0, .5400, .4550), h(0, .5320, .4540), h(0, .5240, .4500)]
LIPS = [h(0, .5240, .4500), h(.0095, .5195, .4470), h(.0200, .5185, .4380), h(.0290, .5220, .4250), h(.0360, .5285, .4090), h(.0410, .5360, .3930)]
TAIL = [(0, .322, -.215), (0, .345, -.315), (0, .418, -.402), (0, .522, -.442), (0, .632, -.432), (0, .732, -.408), (0, .808, -.422), (0, .838, -.490), (0, .806, -.558)]
TR = [.040, .046, .054, .060, .062, .062, .058, .047, .026]; TX = [.0, .018, .040, .055, .061, .061, .054, .038, .012]       # thickness, and how far the two edges stand apart
EARB, EART, EARX, EARW = h(.060, .654, .250), h(.096, .758, .238), (.90, -.26, -.34), .0460
TUFT = [h(.0915, .742, .240), h(.1015, .788, .232), h(.111, .836, .215)]
def ear_w(u): return np.interp(np.clip(u, 0, 1), [0, .18, .42, .66, .86, 1], [.80, 1, .97, .78, .46, .13])
_ay = norm(V(*EART) - V(*EARB)); _ax = norm(V(*EARX) - _ay * float(_ay @ V(*EARX))); EARR = np.stack([_ax, _ay, np.cross(_ax, _ay)], 1).astype(F); EARL = float(np.linalg.norm(V(*EART) - V(*EARB)))
def on_ear(q):
    """height along the ear 0..1, distance from its middle line 0..1 (rim), and 1 on the ear, 0 elsewhere"""
    e = (q - V(*EARB)) @ EARR; u = e[..., 1] / EARL; return u, np.abs(e[..., 0]) / (EARW * np.maximum(ear_w(u), .08)), smooth(.08, .22, u) * smooth(.068, .052, np.abs(e[..., 0])) * smooth(.050, .034, np.abs(e[..., 2]))
def along(q):
    """how far along the tail each point is, and the direction of the tail there"""
    P = [V(*a) for a in TAIL]; best = np.full(len(q), 9., F); at = np.zeros(len(q), F); d = np.zeros((len(q), 3), F); s0 = 0.; T = [norm(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]) for i in range(len(P))]; f = q * V(0, 1, 1)
    for i in range(len(P) - 1):
        ba = P[i + 1] - P[i]; L = float(np.linalg.norm(ba)); t = np.clip((f - P[i]) @ ba / (L * L), 0, 1); e = ln(f - P[i] - t[:, None] * ba); k = e < best; best[k] = e[k]; at[k] = s0 + t[k] * L; d[k] = T[i] * (1 - t[k, None]) + T[i + 1] * t[k, None]; s0 += L
    return at / s0, d
def dist(m, q, *bones):
    """how far a point is from the parts that belong to these bones"""
    d = np.full(len(q), 9., F)
    for a in m.parts:
        if a['op'] == '+' and a['bone'] in bones: d = np.minimum(d, a['f'](q))
    return d
def model():
    m = Model('squirrel')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .300, -.150)); m.bone('spine', 'hips', (0, .352, -.025)); m.bone('chest', 'spine', (0, .325, .090))
    m.bone('neck', 'chest', (0, .372, .148)); m.bone('head', 'neck', (0, HY, HZ)); m.bone('jaw', 'head', h(0, .520, .315))
    m.bone('ear', 'head', h(.062, .668, .250), mirror=True); m.bone('ear2', 'ear', TUFT[0], mirror=True)
    m.bone('tail', 'hips', (0, .342, -.262)); m.bone('tail2', 'tail', TAIL[3]); m.bone('tail3', 'tail2', TAIL[5])
    m.bone('farm', 'chest', (.062, .285, .100), mirror=True); m.bone('fleg', 'farm', (.070, .160, .066), mirror=True); m.bone('fpaw', 'fleg', (.066, .038, .100), mirror=True)
    m.bone('thigh', 'hips', (.080, .265, -.150), mirror=True); m.bone('shank', 'thigh', (.106, .158, -.042), mirror=True); m.bone('hock', 'shank', (.106, .088, -.208), mirror=True); m.bone('hpaw', 'hock', (.104, .030, -.086), mirror=True)
    # a small body with a round back: high and wide over the haunches, slim at the shoulders
    m.add(ell((0, .286, -.150), (.112, .124, .128)), 'hips', 0); m.add(ell((0, .334, -.045), (.108, .122, .146)), 'spine', .09); m.add(ell((0, .300, .080), (.097, .110, .108)), 'chest', .08)
    m.add(cone((0, .328, .112), (0, .460, .205), .093, .090), 'neck', .08)
    # head: a round skull, full cheeks, a short muzzle
    m.add(ell(h(0, .5880, .2700), r(.1140, .1030, .1140)), 'head', .05); m.add(ell(h(0, .6300, .2930), r(.0800, .0480, .0780)), 'head', .04); m.add(ell(h(.0610, .5500, .3000), r(.0600, .0540, .0720)), 'head', .045, mirror=True)
    m.add(cone(h(0, .5700, .3400), h(0, .5450, .4130), .0600 * S, .0390 * S), 'head', .04); m.add(ell(h(0, .5420, .4230), r(.0330, .0270, .0270)), 'head', .02); m.add(ell(h(.0165, .5290, .4240), r(.0230, .0185, .0240)), 'head', .012, mirror=True)
    m.add(cone(h(0, .5250, .3200), h(0, .5120, .4020), .0440 * S, .0225 * S), 'jaw', .016); m.add(ell(NOSE, r(.0170, .0112, .0105)), 'head', .007)
    m.lips, m.phil = m.line(LIPS), m.line(PHIL); m.cut(chain(m.phil[::3], .0015 * np.ones(len(m.phil[::3]))), .005); m.cut(chain(m.lips[np.linspace(0, len(m.lips) - 1, 8).astype(int)], [.0020, .0020, .0020, .0018, .0015, .0010, .0005, .0001]), .008, mirror=True)
    m.cut(ell((.0082 * S, NOSE[1] - .0022, NOSE[2] + .0085), (.0032, .0040, .0050), rot(0, 0, -28)), .004, mirror=True)
    m.cut(ball((EYE[0] + .004, EYE[1], EYE[2] + .003), ER + .0008), .016, mirror=True)
    m.add(chain([lid(a, u, o) for a, u, o in ((145, 1.15, .18), (95, 1.24, .20), (45, 1.22, .14), (5, 1.20, .02))], [.0060, .0095, .0090, .0055]), 'head', .020, mirror=True); m.add(chain([lid(a, u, o) for a, u, o in ((205, 1.10, .22), (265, 1.15, .20), (320, 1.13, .12))], [.0055, .0080, .0055]), 'head', .020, mirror=True)
    m.add(leaf(EARB, EART, EARX, EARW, .0120, cup=.62, bend=.03, prof=ear_w), 'ear', .028, mirror=True); m.add(chain(TUFT, [.0120, .0085, .0022]), 'ear2', .012, mirror=True)
    # the tail: three ropes side by side make it flat and wide
    for i, j, b in ((0, 4, 'tail'), (3, 6, 'tail2'), (5, 9, 'tail3')):
        m.add(chain(TAIL[i:j], TR[i:j]), b, .03); m.add(chain([(x, y, z) for x, (_, y, z) in zip(TX[i:j], TAIL[i:j])], [q * .90 for q in TR[i:j]]), b, .02, mirror=True)
    # arms: thin, with small hands
    m.add(cone((.060, .275, .100), (.069, .160, .072), .047, .0285), 'farm', .045, mirror=True); m.add(cone((.069, .160, .072), (.066, .048, .098), .0245, .0170), 'fleg', .025, mirror=True); m.add(ell((.066, .0235, .1100), (.0215, .0185, .0270)), 'fpaw', .016, mirror=True)
    for dx, dz in ((-.0170, -.006), (-.0060, .003), (.0060, .003), (.0170, -.006)): m.add(cone((.066 + dx * .8, .0170, .126 + dz), (.066 + dx * 1.15, .0085, .154 + dz), .0082, .0058), 'fpaw', .004, mirror=True)
    # legs: a big round haunch, a long foot flat on the ground
    m.add(ell((.084, .232, -.158), (.070, .124, .122)), 'thigh', .05, mirror=True); m.add(ell((.104, .165, -.074), (.044, .066, .070)), 'thigh', .045, mirror=True)
    m.add(cone((.106, .156, -.056), (.106, .094, -.198), .040, .0270), 'shank', .03, mirror=True); m.add(cone((.106, .083, -.206), (.104, .032, -.088), .0245, .0220), 'hock', .022, mirror=True); m.add(ell((.104, .0230, -.0560), (.0265, .0205, .0420)), 'hpaw', .02, mirror=True)
    for dx, dz in ((-.0215, -.010), (-.0075, .002), (.0075, .002), (.0215, -.010)): m.add(cone((.104 + dx * .8, .0170, -.030 + dz), (.104 + dx * 1.12, .0088, .004 + dz), .0088, .0062), 'hpaw', .004, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = h(0, .575, .350)
    m.fur = dict(hips=.030, spine=.027, chest=.031, neck=.032, head=.0180, jaw=.0120, ear=.0110, ear2=.0215, tail=.062, tail2=.088, tail3=.092, farm=.0190, fleg=.0095, fpaw=.0060, thigh=.0270, shank=.0150, hock=.0090, hpaw=.0065)
    def furmap(q, n):
        u, wd, on = on_ear(q); inn = smooth(-.05, .4, n @ EARR[:, 2]); f = 1 - on * .40 * inn * smooth(.75, .35, wd) * smooth(.95, .75, u); f = f * mix(.38, 1, smooth(.046, .082, ln(q - V(*EYE)))) * mix(.45, 1, smooth(.030, .085, ln(q - V(*h(0, .534, .436)))))
        return f * (1 + .55 * smooth(.055, .015, ln((q - V(*h(.112, .548, .262))) * V(.6, 1, 1)))) * (1 + .30 * smooth(.09, .02, ln((q - V(0, .385, .215)) * V(1, .7, 1))))
    m.furmap = furmap
    m.flow = dict(hips=(0, -.35, -1), spine=(0, -.35, -1), chest=(0, -.65, -.75), neck=(0, -.80, -.60), head=(0, .28, -1), jaw=(0, -.4, -1), ear=(.25, 1, -.05), ear2=(.12, 1, -.18), tail=(0, 0, -1), tail2=(0, 1, 0), tail3=(0, 0, -1), farm=(0, -1, -.25), fleg=(0, -1, -.1), fpaw=(0, -.4, .9), thigh=(0, -.80, -.60), shank=(0, -1, -.3), hock=(0, -.5, .8), hpaw=(0, -.3, .9))
    def flowmap(p, n, C):
        """on the tail the hair runs toward its end and out to both sides; next to an eye it points away from it"""
        sg = np.where(p[:, 0] < 0, -1, 1).astype(F); q = p * np.stack([sg, np.ones(len(p)), np.ones(len(p))], 1); tl = smooth(.012, -.004, dist(m, q, 'tail', 'tail2', 'tail3') - dist(m, q, 'hips', 'spine', 'thigh')); at, d = along(q); d = d + V(1, 0, 0) * (sg * np.clip(q[:, 0] / .085, 0, 1) * .95)[:, None]
        C = mix(C / (ln(C)[:, None] + 1e-6), d / (ln(d)[:, None] + 1e-6), tl); d = p - V(*EYE) * np.stack([sg, np.ones(len(p)), np.ones(len(p))], 1); l = ln(d); d = d - n * np.einsum('ij,ij->i', d, n)[:, None]; k = (smooth(.074, .046, l) * .8)[:, None]; return C * (1 - k) + d / np.maximum(ln(d), 1e-3)[:, None] * k
    m.flowmap = flowmap
    m.bare = [(NOSE, .0165, .008), (EYE, ER + .0020, .013), (m.lips, .0040, .010, .06), (m.phil, .0025, .007, .1)]
    m.gloss = [(NOSE, .0130, .005, .9), ((.006, NOSE[1], NOSE[2]), .0120, .005, .9)]; m.focus = [(h(0, .535, .430), .085, 2.2)]; m.thin = dict(ear=.40, ear2=.45, tail=.12, tail2=.26, tail3=.30)
    m.meta = dict(gait=dict(cad=3.7, reach=.34, back=.46, bounce=.040, pitch=10, flex=24, hop=.55, bound=.02, lead=.07, fore=.54, duty=.26, liftF=.13, liftH=.14, roll=3, head=.92, flop=.6, wag=.5, crouch=.0, lidOpen=62, plume=dict(run=[-22, -28, 14], air=[-12, -12, 14], sit=[4, 6, 2], wave=[5, 9, 13], lag=1.15, at=.9)), look=dict(dense=13, lean=.68, pupil=.70, fuzz=1.05))
    return m
def paint(top, back, under, ring, paws, tuft, ear_in, mid, band, edge, face=None, nose=(.150, .100, .090), line=(.17, .11, .09), rim=(.075, .052, .046), toes=.35):
    top, back, under, ring, paws, tuft, ear_in, mid, band, edge, nose, line, rim = [V(*a) for a in (top, back, under, ring, paws, tuft, ear_in, mid, band, edge, nose, line, rim)]; face = V(*face) if face else top
    def f(p, n, m):
        sg = np.where(p[:, 0] < 0, -1, 1).astype(F)[:, None] * V(1, 0, 0) + V(0, 1, 1); q = p * sg; nq = n * sg; x, y, z = q.T; w = fbm(p * 11, 3, 2) - .5; w2 = fbm(p * V(30, 30, 14), 3, 7) - .5
        body, neck, leg, arm, tail, head = dist(m, q, 'hips', 'spine', 'chest'), dist(m, q, 'neck'), dist(m, q, 'thigh', 'shank', 'hock', 'hpaw'), dist(m, q, 'farm', 'fleg', 'fpaw'), dist(m, q, 'tail', 'tail2', 'tail3'), dist(m, q, 'head', 'jaw', 'ear', 'ear2')
        trunk = np.minimum(body, neck); on = lambda a, *b: smooth(.010, -.010, a - np.minimum.reduce(b)); hd, lg, ar, tl = on(head, trunk, arm), on(leg, trunk, tail), on(arm, trunk, head), on(tail, trunk, leg)
        # back and flanks, a sharp edge to the pale belly, breast and throat
        c = mix(np.broadcast_to(top, p.shape), back, np.clip(smooth(.15, .95, n[:, 1] + w * .8) * .65 + .35 * w2, 0, 1)); k = smooth(.00, .16, z); front = n[:, 1] * mix(-1., -.50, k) + n[:, 2] * mix(.10, .87, k); pale = smooth(.24, .50, front + w * .28 + w2 * .16) * smooth(.44, .36, y - .30 * k) * smooth(.098, .074, x + w * .02); c = mix(c, under, pale * (1 - hd) * (1 - tl) * (1 - .9 * lg) * (1 - ar))
        c = mix(c, back * .80, (1 - hd) * (1 - tl) * smooth(.45, .95, w2 + .5) * .22 * (1 - pale))
        c = mix(c, under, lg * smooth(.15, .60, -nq[:, 0] + w * .3) * smooth(.06, .12, y) * smooth(.078, .058, x) * .95); c = mix(c, under, ar * smooth(.10, .60, -nq[:, 0] + w * .3) * smooth(.09, .16, y) * smooth(.066, .050, x) * .95)
        c = mix(c, paws, np.maximum(lg * smooth(.115, .060, y + w * .04), ar * smooth(.130, .060, y + w * .04)) * .9); c = mix(c, paws * .45, np.maximum(lg * smooth(-.022, .004, z), ar * smooth(.128, .152, z)) * smooth(.030, .020, y) * toes)
        # the tail: dark down the middle, a darker band, then the pale fringe
        s, _ = along(q); wd = x / np.interp(s, np.linspace(0, 1, 9), [a + b * .9 for a, b in zip(TX, TR)]); v = fbm(np.stack([p[:, 0] * 46, s * 16, z * 8], 1), 3, 4) - .5; e = wd + v * .38 + w * .16; t = mix(np.broadcast_to(top, p.shape), mid, smooth(.10, .30, s)); t = mix(t, band, smooth(.34, .62, e) * smooth(.12, .34, s) * .80); t = mix(t, edge, np.maximum(smooth(.66, 1.0, e) * smooth(.10, .32, s), smooth(.86, .99, s + v * .10) * .85)); t = mix(t, top, smooth(.30, .05, e) * .30); c = mix(c, t, tl)
        # face: pale lips, chin and throat, a pale ring round the eye, a warm bridge of the nose
        c = mix(c, face, hd * smooth(.68, .60, y) * .85); c = mix(c, back, hd * smooth(.060, .015, x + w * .03) * smooth(.60, .665, y + w * .03) * .55); lo = .5455 - .055 * smooth(.40, .27, z); c = mix(c, under, hd * smooth(.010, -.010, y - (HY + (lo - .500) * S) + w * .030 + w2 * .012) * .97)
        re = q - V(*EYE); c = mix(c, ring, hd * smooth(.0105, .0, np.abs(ln(re * V(1, .94, 1)) - (ER + .0085)) - .0022 + w * .012) * (.55 + .40 * smooth(.30, .85, np.abs(re @ _y) / (ln(re) + 1e-6)))); ck = ln((q - V(*h(.098, .560, .315))) * V(.7, 1, .9)); c = mix(c, mix(face, V(1., .62, .42), .35), hd * smooth(.040, .012, ck) * .35)
        u, d, one = on_ear(q); inn = one * smooth(-.05, .35, nq @ EARR[:, 2]); c = mix(c, back, one * .75); c = mix(c, ear_in, inn * smooth(1.0, .60, d + w * .2) * smooth(.98, .80, u) * .9); tu = smooth(.80, 1.05, u + w * .25) * smooth(.045, .030, near_line(q, TUFT)); c = mix(c, tuft, np.maximum(tu, smooth(.024, .016, near_line(q, TUFT[1:]))) * .92)
        c = mix(c, rim, smooth(ER + .0066, ER + .0024, ln(q - V(*EYE))) * .95)
        c = mix(c, nose, smooth(.0178, .0150, ln((q - V(*NOSE)) * V(1, 1.40, 1.0)))); c = mix(c, nose * .30, smooth(.0052, .0030, ln((q - V(.0082 * S, NOSE[1] - .0022, NOSE[2] + .0085)) * V(1.1, .9, .5)))); c = mix(c, line, smooth(.0050, .0022, near_line(q, m.lips)) * .90 * smooth(.050, .040, x)); return mix(c, line, smooth(.0040, .0015, near_line(q, m.phil)) * .85)
    return f
LOOKS = {
    'a': dict(zh='火红', en='Red', color=paint((.815, .400, .180), (.660, .285, .120), (.985, .940, .855), (.985, .860, .700), (.790, .430, .235), (.500, .205, .100), (.955, .745, .600), (.690, .300, .125), (.560, .225, .095), (.965, .690, .430)), iris=(.105, .046, .016), lid=(.36, .105, .030)),
    'b': dict(zh='黑褐', en='Dark brown', color=paint((.300, .212, .168), (.195, .138, .115), (.985, .975, .955), (.600, .480, .390), (.230, .160, .132), (.100, .073, .066), (.600, .440, .370), (.215, .150, .122), (.135, .097, .084), (.540, .390, .300), nose=(.080, .062, .060), rim=(.040, .030, .028)), iris=(.110, .052, .020), lid=(.040, .022, .015)),
    'c': dict(zh='银灰', en='Silver', color=paint((.660, .655, .668), (.485, .480, .498), (.988, .984, .976), (.965, .955, .945), (.770, .725, .700), (.390, .380, .398), (.900, .760, .710), (.560, .550, .565), (.335, .328, .348), (.965, .965, .972), face=(.700, .660, .635), nose=(.200, .150, .150)), iris=(.100, .052, .026), lid=(.27, .24, .23)),
}
