"""Pembroke Welsh Corgi puppy. Long low barrel, short legs with white socks, ears a size too big, and the fluffy heart of a rump with its stub of a tail."""
from sdfkit import *
EYE = (.0725, .6560, .4600); LOOK = (.36, .03, .93); ER = .0290; NOSE = (0, .6200, .5700)
PHIL = [(0, .6060, .5810), (0, .5745, .5750)]; LIPS = [(0, .5770, .5670), (.0080, .5732, .5655), (.0170, .5692, .5615), (.0270, .5688, .5565), (.0350, .5715, .5535), (.0420, .5762, .5565), (.0475, .5818, .5480), (.0512, .5868, .5220), (.0512, .5900, .5080), (.0525, .5922, .4990)]
TOES = [[(.1005 + dx, .062, z + .016), (.1005 + dx * 1.05, .045, z + .053), (.1005 + dx * 1.05, .012, z + .062)] for z in (.180, -.230) for dx in (-.0215, 0, .0215)]
A, B = V(0, .41, .19), V(0, .560, .300); AX = norm(B - A)                                    # the neck, for the collar
def model():
    m = Model('corgi')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .355, -.235)); m.bone('spine', 'hips', (0, .37, -.04)); m.bone('chest', 'spine', (0, .37, .15))
    m.bone('neck', 'chest', (0, .445, .215)); m.bone('head', 'neck', (0, .570, .295)); m.bone('jaw', 'head', (0, .562, .395))
    m.bone('ear', 'head', (.100, .748, .325), mirror=True); m.bone('ear2', 'ear', (.128, .838, .335), mirror=True)
    m.bone('tail', 'hips', (0, .435, -.345)); m.bone('tail2', 'tail', (0, .464, -.380)); m.bone('tail3', 'tail2', (0, .486, -.396))
    m.bone('farm', 'chest', (.088, .270, .165), mirror=True); m.bone('fleg', 'farm', (.098, .160, .138), mirror=True); m.bone('fpaw', 'fleg', (.100, .056, .160), mirror=True)
    m.bone('thigh', 'hips', (.086, .300, -.250), mirror=True); m.bone('shank', 'thigh', (.096, .188, -.172), mirror=True); m.bone('hock', 'shank', (.098, .108, -.282), mirror=True); m.bone('hpaw', 'hock', (.098, .045, -.258), mirror=True)
    # a long low barrel with a deep chest
    m.add(ell((0, .340, -.215), (.146, .134, .165)), 'hips', 0); m.add(ell((0, .330, -.03), (.150, .140, .235)), 'spine', .10); m.add(ell((0, .328, .145), (.148, .155, .160)), 'chest', .10)
    m.add(ell((0, .368, .240), (.118, .138, .095)), 'chest', .08); m.add(cone((0, .405, .175), (0, .570, .300), .138, .126), 'neck', .09)
    # the rump: two round cushions with a cleft between them
    m.add(ell((.088, .334, -.322), (.108, .127, .114)), 'hips', .045, mirror=True)
    m.add(chain([(0, .430, -.335), (0, .466, -.380)], [.038, .031], .02), 'tail', .03); m.add(cone((0, .466, -.380), (0, .490, -.398), .031, .028), 'tail2', .02); m.add(ball((0, .498, -.402), .026), 'tail3', .02)
    # head: broad between the ears, full cheeks, a short soft muzzle
    m.add(ell((0, .660, .338), (.148, .132, .142)), 'head', .06); m.add(ell((0, .712, .335), (.126, .080, .110)), 'head', .05); m.add(ell((.080, .608, .358), (.088, .080, .096)), 'head', .05, mirror=True)
    m.add(ell((0, .700, .392), (.098, .058, .076)), 'head', .045); m.add(cone((0, .600, .420), (0, .597, .529), .070, .044), 'head', .045); m.add(ell((.021, .586, .536), (.030, .0245, .034)), 'head', .018, mirror=True)
    m.add(cone((0, .556, .40), (0, .557, .520), .050, .028), 'jaw', .018); m.add(ell(NOSE, (.0265, .0195, .0180)), 'head', .008)
    m.cut(ell((.0142, NOSE[1] - .0040, NOSE[2] + .0155), (.0052, .0060, .0075), rot(0, 0, -20)), .009, mirror=True); m.lips, m.phil = m.line(LIPS), m.line(PHIL); m.cut(chain(m.lips[np.linspace(0, len(m.lips) - 1, 9).astype(int)], [.0022, .0021, .0020, .0019, .0018, .0014, .0010, .0005, .0001]), .010, mirror=True)
    m.cut(ball((EYE[0] + .0008, EYE[1] + .0028, EYE[2] + .0022), ER * 1.075 + .0004), .008, mirror=True)
    ep = lambda u: np.interp(np.clip(u, 0, 1), [0, .15, .35, .55, .72, .85, .94, 1], [.90, .99, 1, .92, .74, .50, .27, .02])
    m.add(leaf((.096, .726, .320), (.156, .930, .340), (.93, -.30, .20), .066, .0165, cup=.30, bend=.04, prof=ep), 'ear', .035, mirror=True); m.add(ell((.140, .874, .333), (.020, .024, .010)), 'ear2', .02, mirror=True)
    # legs: short and sturdy, big soft paws
    m.add(cone((.084, .285, .165), (.096, .172, .142), .072, .050), 'farm', .05, mirror=True); m.add(cone((.096, .172, .142), (.100, .070, .158), .047, .040), 'fleg', .03, mirror=True); m.add(ell((.1005, .041, .176), (.046, .036, .052)), 'fpaw', .03, mirror=True)
    m.add(ell((.088, .285, -.235), (.076, .112, .105)), 'thigh', .05, mirror=True); m.add(cone((.094, .205, -.190), (.098, .118, -.272), .060, .039), 'shank', .04, mirror=True); m.add(cone((.098, .118, -.272), (.098, .058, -.258), .038, .036), 'hock', .025, mirror=True); m.add(ell((.1005, .039, -.234), (.045, .035, .053)), 'hpaw', .03, mirror=True)
    for z, b, y in ((.180, 'fpaw', .036), (-.230, 'hpaw', .034)):                               # four toes, the middle ones in front
        for dx, dz in ((-.031, .024), (-.0115, .036), (.0115, .037), (.031, .025)): m.add(ell((.1005 + dx, y - .006, z + dz), (.0145, .0245, .0260)), b, .009, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = (0, .65, .40)
    m.fur = dict(hips=.050, spine=.038, chest=.044, neck=.052, head=.022, jaw=.014, ear=.012, ear2=.010, tail=.038, tail2=.036, tail3=.036, farm=.028, fleg=.014, fpaw=.010, thigh=.046, shank=.026, hock=.013, hpaw=.010)
    m.flow = dict(hips=(0, -.35, -1), spine=(0, -.28, -1), chest=(0, -.55, -.85), neck=(0, -.75, -.6), head=(0, .25, -1), jaw=(0, -.4, -1), ear=(.2, 1, 0), ear2=(.2, 1, 0), tail=(0, .5, -1), tail2=(0, 1, -.6), tail3=(0, 1, -.4), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -.5, .8), thigh=(0, -.9, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.4, .8))
    rump = lambda q: smooth(.215, .100, ln((q - V(.083, .320, -.420)) * V(1, .80, 1)))
    def furmap(q, n):
        cheek = smooth(.09, .03, ln((q - V(.140, .592, .330)) * V(.8, 1, 1)) - .01); muzzle = smooth(.125, .050, ln((q - V(0, .597, .530)) * V(1, 1, .8)))
        tuft = smooth(.040, .016, ln((q - V(.090, .765, .352)) * V(1, .55, .6))) * (n[:, 2] > 0)
        return 1 + 1.3 * tuft + .85 * cheek + .30 * smooth(.10, .02, ln(q - V(0, .35, .31))) - .48 * muzzle + .36 * rump(q)
    def flowmap(v, n, C):
        q = v.copy(); q[:, 0] = np.abs(q[:, 0]); s = np.sign(v[:, 0]) + (v[:, 0] == 0); C = C / (ln(C)[:, None] + 1e-6)
        d = (q - V(*NOSE)) * V(1, 1, .7) + V(0, .02, -.03); d = d / (ln(d)[:, None] + 1e-6); k = smooth(.53, .61, q[:, 1]) * smooth(.25, .35, q[:, 2]) * smooth(.81, .77, q[:, 1]); d[:, 0] *= s; C = mix(C, d, k)
        d = q - V(*EYE); r = ln(d); d = d / (r[:, None] + 1e-6); d[:, 0] *= s; C = mix(C, d, smooth(.066, .038, r))
        t = q - V(0, .50, -.24); t[:, 0] *= s; t = t / (ln(t)[:, None] + 1e-6); r = rump(q) * smooth(.485, .455, q[:, 1]); C = mix(C, t, r)
        C = C - n * np.einsum('ij,ij->i', C, n)[:, None]; return C * (.21 - .08 * r)[:, None]
    m.furmap = furmap; m.flowmap = flowmap
    m.bare = [(NOSE, .0265, .010), (EYE, .0322, .012), (m.lips, .0050, .011, .06), (m.phil, .003, .008, .12)]; m.gloss = [(NOSE, .0205, .004, 1.0), ((.0105, NOSE[1], NOSE[2]), .0195, .004, 1.0)]; m.thin = dict(ear=.6, ear2=.8)
    near = [(NOSE, .055, 1.4)] + [(c, R, k) for R, k in ((.058, 1.5), (.12, 1.35)) for c in (EYE, (-EYE[0], EYE[1], EYE[2]))] + [((0, .590, .545), .12, 1.5), ((0, .626, .440), .32, 1.6)]      # more of the picture for the face, in gentle steps (one strong step squeezes a ring around it)
    m.meta = dict(focus=near, gait=dict(cad=3.9, reach=.29, back=.30, bounce=.046, pitch=7, flex=9, roll=12, flop=.9, tail=1.6, lead=.13, lidOpen=52, crouch=.01), look=dict(dense=13, lean=.68, pupil=.68))
    return m
def heart(x, y, cy, s):
    """about how far a point is from the edge of a heart (as seen from behind), < 0 inside"""
    X, Y = x / s, (y - cy) / s; k = X * X + Y * Y - 1; h = k ** 3 - X * X * Y ** 3; return s * h / (np.hypot(6 * X * k * k - 2 * X * Y ** 3, 6 * Y * k * k - 3 * X * X * Y * Y) + .35)
def paint(coat, white=(.985, .957, .912), cream=(.975, .885, .770), dark=(.080, .062, .060)):
    white, cream, dark = [V(*a) for a in (white, cream, dark)]
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); w = fbm(p * 9, 3, 2) - .5; g = fbm(p * 27, 2, 5) - .5; e = w * .07 + g * .03
        c, face = coat(p, q, n, w, g)
        c = mix(c, white, smooth(.018, -.018, y - (.205 + .125 * smooth(.03, .17, z)) + e))                       # belly, front legs
        c = mix(c, white, smooth(.200, .265, z + e) * smooth(.58, .52, y) * smooth(.150, .095, x + e * .5))          # chest
        s = (p - A) @ AX; r = p - A - s[:, None] * AX; a = (r @ V(0, -AX[2], AX[1])) / (ln(r) + 1e-6); c = mix(c, white, smooth(.014, -.014, np.abs(s - .092 + (fbm(p * 6, 2, 9) - .5) * .06) - (.027 + .057 * smooth(-.95, .2, a)) + w * .06 + g * .05) * (z > .1) * (z < .42))      # collar
        c = mix(c, cream, smooth(-.30, -.38, z) * smooth(.27, .19, y) * .45)
        c = mix(c, white, smooth(.007, -.007, heart(x, y, .312, .132) + w * .028 + g * .020) * smooth(-.30, -.335, z) * smooth(-.004, .012, x * 1.15 - (y - .398) + g * .014)); c = mix(c, white * V(.86, .78, .72), smooth(.012, .002, x) * smooth(-.33, -.36, z) * smooth(.20, .24, y) * smooth(.44, .40, y) * .6); c = mix(c, white, smooth(.016, -.016, y - .128 + e) * (z < 0))   # the heart, hind socks
        for t in TOES: c = mix(c, white * V(.62, .52, .47), smooth(.0052, .0016, near_line(q, t)) * .7)
        hd = smooth(.54, .57, y) * smooth(.26, .32, z); b = np.interp(y, [.575, .640, .675, .715, .755, .790, .805], [.09, .048, .026, .019, .014, .003, -.01])
        c = mix(c, white, smooth(.006, -.006, x - b + g * .022) * hd * (y < .82)); c = mix(c, white, smooth(.010, -.010, ln((q - V(0, .584, .522)) * V(1, 1.02, .72)) - .076 + e * .4) * hd); c = mix(c, white, smooth(.012, -.012, y - (.584 - .10 * smooth(.43, .29, z)) + e * .5) * smooth(.23, .29, z) * (y > .48))
        inner = smooth(.10, .55, n[:, 2] - .15 * n[:, 0] * np.sign(p[:, 0])) * smooth(.758, .788, y); ed = ln((q - V(.128, .834, .34)) * V(1, .42, 0)); c = mix(c, face['ear'], inner * smooth(.050, .030, ed) * .85); c = mix(c, face['ear'] * V(.86, .72, .68), inner * smooth(.026, .008, ed) * smooth(.93, .80, y) * .55); c = mix(c, cream, smooth(.036, .020, ln((q - V(.090, .765, .352)) * V(1, .50, .6))) * smooth(-.1, .3, n[:, 2]) * .9)
        c = mix(c, V(.115, .092, .092), smooth(.0295, .0265, ln((q - V(*NOSE)) * V(1, 1.36, 1.47)))); c = mix(c, dark * .4, smooth(.0085, .0050, ln((q - V(.0140, NOSE[1] - .0035, NOSE[2] + .0150)) * V(1, .85, .6))))
        c = mix(c, dark, smooth(.0352, .0320, ln(q - V(*EYE))) * .95); l = near_line(q, m.lips) / (1 - .5 * smooth(.545, .500, z)); c = mix(c, white * V(.80, .69, .64), smooth(.013, .004, l) * smooth(.060, .044, x) * .7); c = mix(c, V(.15, .10, .09), smooth(.0058, .0024, l) * .92 * smooth(.493, .503, z)); return mix(c, V(.15, .10, .09), smooth(.0042, .0016, near_line(q, m.phil)) * .8)
    return f
def red(p, q, n, w, g):
    c = mix(np.broadcast_to(V(.865, .570, .315), p.shape), V(.755, .435, .215), smooth(.35, .80, fbm(p * 6, 3) + .30 * np.clip(n[:, 1], 0, 1) * (q[:, 1] < .62))); return c, dict(ear=V(.95, .76, .66))
def tri(p, q, n, w, g):
    x, y, z = q.T; blk, tan = V(.165, .124, .112), V(.830, .535, .295); c = np.broadcast_to(blk, p.shape); c = mix(c, V(.120, .092, .086), smooth(.4, .7, fbm(p * 6, 3)))
    hd = smooth(.53, .57, y) * smooth(.23, .29, z); t = np.maximum(smooth(.012, -.012, y - (.668 - .30 * np.maximum(x - .080, 0)) + w * .04 + g * .02) * hd, smooth(.026, .017, ln((q - V(.050, .710, .445)) * V(1, 1.25, .5)) + g * .008) * hd); t = np.maximum(t, smooth(.30, .26, y + w * .06) * (1 - hd)); return mix(c, tan, t * .95), dict(ear=V(.66, .47, .40))
def sable(p, q, n, w, g):
    x, y, z = q.T; c = mix(np.broadcast_to(V(.820, .610, .400), p.shape), V(.730, .490, .290), smooth(.35, .8, fbm(p * 6, 3))); up = smooth(.40, .52, y + w * .08) * (z < .30) + smooth(.71, .77, y + w * .05) * (z >= .30); return mix(c, V(.30, .215, .175), np.clip(up, 0, 1) * smooth(.30, .62, fbm(p * 14, 3, 7) + .12) * .85), dict(ear=V(.90, .72, .62))
LOOKS = {
    'a': dict(zh='黄白', en='Red & white', color=paint(red), iris=(.090, .040, .016), lid=(.27, .125, .052)),
    'b': dict(zh='三色', en='Tricolour', color=paint(tri), iris=(.090, .040, .016), lid=(.150, .078, .042)),
    'c': dict(zh='貂色', en='Sable', color=paint(sable), iris=(.090, .040, .016), lid=(.25, .135, .068)),
}
