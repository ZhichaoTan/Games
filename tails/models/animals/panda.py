"""Giant panda cub. A heavy round ball of plush on short thick legs, a big round head with full cheeks, round black ears, drooping eye patches, black legs and a black band over the shoulders, a stub of a white tail, toes turned in."""
from sdfkit import *
TRIS = 7900
# the head has its own space, so that it can be made bigger or moved as a whole: h = head space -> animal, unh = back, hd = a shape
HS, HC, HM = 1.05, V(0, .660, .320), V(0, .004, .004)
def h(x, y, z): return tuple(float(a) for a in (V(x, y, z) - HC) * HS + HC + HM)
def hl(P): return [h(*a) for a in P]
def unh(p): return (p - HC - HM) / HS + HC
def hd(f):
    def g(p): return f(unh(p)) * HS
    g.box = tuple((np.array(b) - HC) * HS + HC + HM for b in f.box); return g
EYE = (.0730, .6900, .4660); LOOK = (.30, .03, .95); ER = .0305; NOSE = (0, .6440, .5570)                                     # all in head space
PHIL = [(0, .6300, .5600), (0, .6010, .5560)]
LIPS = [(0, .6015, .5560), (.0100, .5945, .5545), (.0220, .5905, .5480), (.0345, .5915, .5370), (.0450, .5965, .5230), (.0530, .6040, .5080), (.0580, .6110, .4950)]
EAR = (.1300, .8180, .2950); EARN = (.34, .10, .93)                                                                            # middle of the round ear, where its open side looks
TURN = -13                                                                                                                      # toes turned in
def foot(c, dx, dz): a = np.radians(TURN); return (c[0] + dx * np.cos(a) + dz * np.sin(a), c[2] - dx * np.sin(a) + dz * np.cos(a))
PF, PH = (.1240, .044, .178), (.1260, .042, -.168)
def model():
    m = Model('panda')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .400, -.190)); m.bone('spine', 'hips', (0, .430, -.020)); m.bone('chest', 'spine', (0, .415, .140))
    m.bone('neck', 'chest', (0, .490, .215)); m.bone('head', 'neck', h(0, .610, .285)); m.bone('jaw', 'head', h(0, .600, .400))
    m.bone('ear', 'head', h(.112, .782, .292), mirror=True); m.bone('ear2', 'ear', h(.136, .830, .296), mirror=True)
    m.bone('tail', 'hips', (0, .385, -.360)); m.bone('tail2', 'tail', (0, .372, -.392)); m.bone('tail3', 'tail2', (0, .360, -.415))
    m.bone('farm', 'chest', (.112, .325, .165), mirror=True); m.bone('fleg', 'farm', (.124, .190, .137), mirror=True); m.bone('fpaw', 'fleg', (.1245, .062, .158), mirror=True)
    m.bone('thigh', 'hips', (.108, .335, -.195), mirror=True); m.bone('shank', 'thigh', (.126, .205, -.112), mirror=True); m.bone('hock', 'shank', (.127, .116, -.222), mirror=True); m.bone('hpaw', 'hock', (.127, .048, -.196), mirror=True)
    # body: a ball, the rump as wide as the shoulders
    m.add(ell((0, .388, -.175), (.184, .184, .182)), 'hips', 0); m.add(ell((0, .398, -.025), (.194, .196, .205)), 'spine', .10); m.add(ell((0, .388, .125), (.172, .176, .150)), 'chest', .10)
    m.add(ell((.076, .345, -.215), (.106, .130, .120)), 'hips', .07, mirror=True); m.add(cone((0, .440, .160), h(0, .620, .275), .165, .142), 'neck', .10)
    m.add(ball((0, .372, -.352), .044), 'tail', .03); m.add(ball((0, .356, -.372), .042), 'tail2', .02); m.add(ball((0, .340, -.384), .034), 'tail3', .02)
    # head: a big round skull, very full cheeks, a short blunt muzzle
    m.add(hd(ell((0, .690, .315), (.170, .150, .146))), 'head', .06); m.add(hd(ell((.092, .640, .345), (.104, .098, .106))), 'head', .05, mirror=True); m.add(hd(ell((0, .738, .370), (.118, .072, .086))), 'head', .05)
    m.add(hd(cone((0, .638, .420), (0, .624, .505), .080, .055)), 'head', .045); m.add(hd(ell((.024, .610, .517), (.036, .0285, .036))), 'head', .02, mirror=True); m.add(hd(cone((0, .584, .400), (0, .582, .500), .058, .032)), 'jaw', .02)
    m.add(hd(ell(NOSE, (.0300, .0195, .0170))), 'head', .008); m.cut(hd(ell((.0150, NOSE[1] - .0045, NOSE[2] + .0140), (.0056, .0056, .0075), rot(0, 0, -20))), .009, mirror=True)
    snap = lambda P: [tuple(float(x) for x in a) for a in unh(m.snap(np.array(hl(P), F), 14))]
    lay = lambda P: unh(m.line(hl(P))).astype(F)
    m.lips, m.phil = lay(LIPS), lay(PHIL); m.cut(hd(chain(m.lips[np.linspace(0, len(m.lips) - 1, 9).astype(int)], [.0022, .0022, .0021, .0020, .0018, .0014, .0010, .0005, .0001])), .010, mirror=True)
    m.cut(hd(ball((EYE[0] + .0006, EYE[1] + .0024, EYE[2] + .0022), ER * 1.075 + .0004)), .008, mirror=True)
    # round ears, hollow in front
    R = frame(EARN); m.add(hd(ell(EAR, (.0560, .0560, .0200), R)), 'ear', .022, mirror=True); m.cut(hd(ell(tuple(V(*EAR) + norm(EARN) * .0200), (.0340, .0340, .0125), R)), .014, mirror=True); m.add(hd(ell(tuple(V(*EAR) + V(.010, .024, -.004)), (.026, .022, .011), R)), 'ear2', .02, mirror=True)
    # thick short legs, broad feet with the toes turned in
    m.add(cone((.104, .340, .160), (.122, .195, .140), .096, .072), 'farm', .05, mirror=True); m.add(cone((.122, .195, .140), (.1245, .078, .157), .069, .059), 'fleg', .03, mirror=True); m.add(ell(PF, (.061, .040, .064), rot(0, TURN, 0)), 'fpaw', .03, mirror=True)
    m.add(ell((.104, .310, -.180), (.096, .128, .122)), 'thigh', .05, mirror=True); m.add(cone((.122, .220, -.130), (.127, .125, -.208), .078, .060), 'shank', .04, mirror=True); m.add(cone((.127, .125, -.208), (.127, .068, -.196), .058, .055), 'hock', .025, mirror=True); m.add(ell(PH, (.060, .039, .066), rot(0, TURN, 0)), 'hpaw', .03, mirror=True)
    for c, b in ((PF, 'fpaw'), (PH, 'hpaw')):
        for dx, dz in ((-.043, .030), (-.0225, .046), (0, .051), (.0225, .046), (.043, .030)): x, z = foot(c, dx, dz); m.add(ell((x, .029, z), (.0150, .0250, .0270)), b, .006, mirror=True)
    m.eyes = [dict(c=h(*EYE), r=ER * HS, look=LOOK)]; m.head = h(0, .67, .39)
    m.fur = dict(hips=.052, spine=.052, chest=.050, neck=.050, head=.034, jaw=.016, ear=.016, ear2=.016, tail=.056, tail2=.056, tail3=.056, farm=.036, fleg=.027, fpaw=.0105, thigh=.042, shank=.032, hock=.024, hpaw=.0105)
    m.flow = dict(hips=(0, -.45, -1), spine=(0, -.35, -1), chest=(0, -.55, -.85), neck=(0, -.6, -.8), head=(0, .2, -1), jaw=(0, -.4, -1), ear=(.5, 1, 0), ear2=(.5, 1, 0), tail=(0, -.8, -.7), tail2=(0, -.8, -.7), tail3=(0, -.8, -.7), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -.5, .8), thigh=(0, -.9, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.4, .8))
    def furmap(q, n):
        g = unh(q); cheek = smooth(.115, .04, ln((g - V(.165, .620, .320)) * V(.8, 1, 1)) - .01); muzzle = smooth(.125, .055, ln((g - V(0, .618, .520)) * V(1, 1, .8))); patch = smooth(.075, .045, ln(g - V(*EYE)))
        return 1 + .20 * cheek - .60 * muzzle - .35 * patch
    def flowmap(v, n, C):
        g = unh(v); q = g.copy(); q[:, 0] = np.abs(q[:, 0]); s = np.sign(v[:, 0]) + (v[:, 0] == 0); C = C / (ln(C)[:, None] + 1e-6)
        d = (q - V(*NOSE)) * V(1, 1, .7) + V(0, .02, -.03); d = d / (ln(d)[:, None] + 1e-6); k = smooth(.55, .63, q[:, 1]) * smooth(.22, .32, q[:, 2]) * (1 - smooth(.072, .055, ln(q - V(*EAR)))); d[:, 0] *= s; C = mix(C, d, k)
        d = q - V(*EYE); r = ln(d); d = d / (r[:, None] + 1e-6); d[:, 0] *= s; C = mix(C, d, smooth(.066, .038, r))
        d = q - V(*EAR) + V(.030, .075, 0); r = ln(d); d = d / (r[:, None] + 1e-6); d[:, 0] *= s; C = mix(C, d, smooth(.080, .060, ln(q - V(*EAR))))
        C = C - n * np.einsum('ij,ij->i', C, n)[:, None]; return C * .21
    m.furmap = furmap; m.flowmap = flowmap; no = h(*NOSE)
    m.bare = [(no, .0290, .010), (h(*EYE), ER * HS + .0032, .013), (hl(m.lips), .0050, .011, .06), (hl(m.phil), .003, .008, .12)]; m.gloss = [(no, .0220, .004, 1.0), (h(.0125, NOSE[1], NOSE[2]), .0200, .004, 1.0)]; m.thin = dict(ear=.15, ear2=.2)
    e = h(*EYE); near = [(no, .058, 1.35)] + [(c, R, k) for R, k in ((.060, 1.5), (.12, 1.3)) for c in (e, (-e[0], e[1], e[2]))] + [(h(0, .620, .530), .13, 1.45), (h(0, .660, .455), .35, 1.5)]
    m.meta = dict(focus=near, gait=dict(cad=2.75, reach=.25, back=.24, bounce=.058, pitch=8, flex=10, roll=17, flop=.45, tail=.5, wag=.7, bound=.16, lead=.20, duty=.34, head=.72, lidOpen=54, crouch=.012), look=dict(dense=13, lean=.72, pupil=.64, fuzz=1.05))
    return m
def paint(white, shade, black, warm, rim, nose=(.105, .085, .088), pink=(.62, .46, .42)):
    white, shade, black, warm, rim, nose, pink = [V(*a) for a in (white, shade, black, warm, rim, nose, pink)]
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); g = unh(q); w = fbm(p * 9, 3, 2) - .5; e2 = fbm(p * 27, 2, 5) - .5; e = w * .05 + e2 * .03
        c = mix(np.broadcast_to(white, p.shape), shade, smooth(.40, .85, fbm(p * 6, 3) + .45 * smooth(.32, .16, y))); hd_ = smooth(.13, .19, (y - .490) * .72 + (z - .190) * .70 + e * .3)                              # 1 on neck and head
        # black: front legs, chest and a band over the shoulders; hind legs
        back = .050 - .020 * smooth(.45, .58, y) - .035 * smooth(.32, .15, y); band = smooth(-.012, .012, z - back + e) * (1 - smooth(-.012, .012, (y - .490) * .72 + (z - .190) * .70 - .118 + e))
        hind = smooth(.014, -.014, y - (.255 + .035 * smooth(.08, .16, x) * smooth(-.30, -.14, z)) + e) * smooth(.012, .035, x + e * .5 + .05 * smooth(.20, .16, y)) * (z < .06)
        dk = np.maximum(band, hind); blk = mix(np.broadcast_to(black, p.shape), warm, smooth(.45, .85, fbm(p * 8, 3, 9) + .15 * np.clip(n[:, 1], 0, 1))); c = mix(c, blk, dk)
        # face: warm muzzle, drooping patches, dark ears
        c = mix(c, mix(shade, white, .35), .6 * smooth(.030, .0, x) * smooth(.60, .66, g[:, 1]) * smooth(.40, .46, z)); a = g - V(.0830, .6780, .4560); R = rot(0, 0, 38); u, v2 = a[:, 0] * R[0, 1] + a[:, 1] * R[1, 1], a[:, 0] * R[0, 0] + a[:, 1] * R[1, 0]
        a = np.stack([a[:, 0], a[:, 1]], 1); dx = np.cos(np.radians(-52)); dy = np.sin(np.radians(-52)); al = a[:, 0] * dx + a[:, 1] * dy; ac = -a[:, 0] * dy + a[:, 1] * dx; el = np.sqrt((al / .066) ** 2 + (ac / (.0455 - .10 * np.clip(al, -.03, .05))) ** 2)
        pt = smooth(1.10, .92, el + e * .9) * smooth(.36, .40, g[:, 2]); c = mix(c, blk, pt); c = mix(c, rim, smooth(.0465, .0385, ln(g - V(*EYE)) + e2 * .006) * .80)
        er = smooth(.080, .069, ln((g - V(*EAR)) * V(1, 1, .8)) + e * .3) * smooth(.752, .770, g[:, 1] + (x - .13) * .55 + e * .5); c = mix(c, blk, er); c = mix(c, rim, er * smooth(.034, .018, ln(g - V(*EAR) - norm(EARN) * .012)) * .5)
        c = mix(c, nose, smooth(.0330, .0300, ln((g - V(*NOSE)) * V(1, 1.45, 1.6)))); c = mix(c, nose * .35, smooth(.0085, .0050, ln((g - V(.0150, NOSE[1] - .004, NOSE[2] + .0135)) * V(1, .9, .6))))
        c = mix(c, V(.070, .054, .052), smooth(ER + .0060, ER + .0030, ln(g - V(*EYE))) * .95)
        l = near_line(g, m.lips); c = mix(c, white * V(.76, .66, .62), smooth(.015, .005, l) * smooth(.064, .046, x) * .65); c = mix(c, V(.15, .10, .10), smooth(.0062, .0028, l) * .94 * smooth(.062, .050, x)); return mix(c, V(.15, .10, .10), smooth(.0042, .0016, near_line(g, m.phil)) * .8)
    return f
LOOKS = {
    'a': dict(zh='黑白', en='Black & white', color=paint((.965, .950, .920), (.935, .905, .855), (.118, .108, .114), (.180, .158, .155), (.265, .225, .215)), iris=(.075, .036, .016), lid=(.030, .023, .022)),
    'b': dict(zh='秦岭棕', en='Qinling brown', color=paint((.950, .885, .775), (.870, .765, .620), (.375, .235, .150), (.480, .315, .205), (.520, .360, .250), nose=(.165, .105, .085)), iris=(.095, .042, .016), lid=(.120, .052, .024)),
    'c': dict(zh='奶灰', en='Milky grey', color=paint((.970, .930, .865), (.930, .860, .770), (.455, .420, .405), (.560, .515, .490), (.570, .510, .475), nose=(.200, .160, .160)), iris=(.080, .042, .022), lid=(.170, .135, .120)),
}
