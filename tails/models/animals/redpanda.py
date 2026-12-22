"""Red panda cub. Rust back, near-black belly and legs, a white face with tear tracks, wide pointed ears edged in white, and the star of the show: a long, thick, ringed tail."""
from sdfkit import *
EYE = (.0680, .6260, .4480); LOOK = (.30, .04, .95); ER = .0280; NOSE = (0, .5860, .5260)
PHIL = [(0, .5740, .5360), (0, .5430, .5310)]; LIPS = [(0, .5455, .5235), (.0080, .5412, .5225), (.0170, .5372, .5175), (.0270, .5352, .5120), (.0355, .5380, .5110), (.0430, .5435, .5120), (.0500, .5495, .5070), (.0540, .5540, .4960), (.0560, .5575, .4830), (.0600, .5600, .4700), (.0650, .5618, .4630)]
TAIL = [(0, .420, -.290), (0, .368, -.400), (0, .318, -.520), (0, .283, -.650), (0, .266, -.780), (0, .270, -.900)]; TR = [.054, .068, .078, .082, .078, .056]
TOES = [[(.108 + dx, .062, z + .016), (.108 + dx * 1.05, .045, z + .055), (.108 + dx * 1.05, .012, z + .064)] for z in (.170, -.172) for dx in (-.0235, 0, .0235)]
def along(q, pts):
    """how far along a line (and how far from it) each point is"""
    best = np.full(len(q), 9., F); at = np.zeros(len(q), F); s0 = 0.
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = V(*a), V(*b); ba = b - a; L = float(np.linalg.norm(ba)); t = (q - a) @ ba / (L * L); t = np.clip(t, 0 if s0 > 0 else -1, 1 if b[2] > pts[-1][2] + 1e-6 else 2); d = ln(q - a - t[:, None] * ba); k = d < best; best[k] = d[k]; at[k] = s0 + t[k] * L; s0 += L
    return at, best
def model():
    m = Model('redpanda')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .385, -.175)); m.bone('spine', 'hips', (0, .410, -.01)); m.bone('chest', 'spine', (0, .390, .145))
    m.bone('neck', 'chest', (0, .445, .220)); m.bone('head', 'neck', (0, .545, .290)); m.bone('jaw', 'head', (0, .535, .390))
    m.bone('ear', 'head', (.118, .705, .315), mirror=True); m.bone('ear2', 'ear', (.165, .782, .328), mirror=True)
    m.bone('tail', 'hips', (0, .418, -.295)); m.bone('tail2', 'tail', (0, .326, -.500)); m.bone('tail3', 'tail2', (0, .278, -.680))
    m.bone('farm', 'chest', (.094, .290, .160), mirror=True); m.bone('fleg', 'farm', (.106, .170, .132), mirror=True); m.bone('fpaw', 'fleg', (.108, .056, .152), mirror=True)
    m.bone('thigh', 'hips', (.092, .315, -.185), mirror=True); m.bone('shank', 'thigh', (.106, .195, -.105), mirror=True); m.bone('hock', 'shank', (.108, .110, -.224), mirror=True); m.bone('hpaw', 'hock', (.108, .046, -.198), mirror=True)
    # a round little barrel with an arched back
    m.add(ell((0, .355, -.165), (.148, .144, .160)), 'hips', 0); m.add(ell((0, .368, -.01), (.150, .150, .200)), 'spine', .10); m.add(ell((0, .348, .135), (.144, .150, .150)), 'chest', .10)
    m.add(ell((.070, .340, -.225), (.094, .122, .105)), 'hips', .07, mirror=True); m.add(cone((0, .395, .170), (0, .545, .282), .140, .130), 'neck', .09)
    for i, b in ((0, 'tail'), (2, 'tail2'), (3, 'tail3')): j = {0: 3, 2: 4, 3: 6}[i]; m.add(chain(TAIL[i:j], TR[i:j], .0), b, .035 if i == 0 else .02)
    # head: wide and round, a short muzzle
    m.add(ell((0, .622, .330), (.156, .134, .138)), 'head', .06); m.add(ell((.090, .584, .345), (.086, .082, .092)), 'head', .05, mirror=True); m.add(ell((0, .668, .372), (.112, .064, .082)), 'head', .05)
    m.add(cone((0, .571, .405), (0, .566, .485), .068, .046), 'head', .045); m.add(ell((.022, .556, .492), (.031, .0250, .033)), 'head', .018, mirror=True); m.add(cone((0, .527, .380), (0, .527, .476), .052, .029), 'jaw', .018)
    m.add(ell(NOSE, (.0260, .0190, .0175)), 'head', .008); m.cut(ell((.0140, NOSE[1] - .0040, NOSE[2] + .0150), (.0052, .0060, .0075), rot(0, 0, -20)), .009, mirror=True); m.lips, m.phil = m.line(LIPS), m.line(PHIL); m.cut(chain(m.lips[np.linspace(0, len(m.lips) - 1, 9).astype(int)], [.0022, .0021, .0020, .0019, .0018, .0014, .0010, .0005, .0001]), .010, mirror=True)
    m.cut(ball((EYE[0] + .0006, EYE[1] + .0026, EYE[2] + .0020), ER * 1.075 + .0004), .008, mirror=True)
    ep = lambda u: np.interp(np.clip(u, 0, 1), [0, .15, .35, .55, .75, .90, 1], [.98, 1, .90, .70, .45, .22, .03])
    m.add(leaf((.112, .690, .312), (.208, .850, .336), (.86, -.50, .22), .074, .0165, cup=.28, bend=.05, prof=ep), 'ear', .035, mirror=True); m.add(ell((.180, .806, .330), (.020, .022, .010)), 'ear2', .02, mirror=True)
    # short thick legs on broad feet
    m.add(cone((.088, .305, .160), (.104, .182, .136), .080, .057), 'farm', .05, mirror=True); m.add(cone((.104, .182, .136), (.108, .070, .150), .054, .046), 'fleg', .03, mirror=True); m.add(ell((.108, .042, .166), (.050, .037, .054)), 'fpaw', .03, mirror=True)
    m.add(ell((.092, .300, -.175), (.084, .120, .112)), 'thigh', .05, mirror=True); m.add(cone((.104, .215, -.125), (.108, .120, -.214), .064, .045), 'shank', .04, mirror=True); m.add(cone((.108, .120, -.214), (.108, .060, -.200), .044, .042), 'hock', .025, mirror=True); m.add(ell((.108, .040, -.176), (.049, .036, .055)), 'hpaw', .03, mirror=True)
    for z, b, y in ((.170, 'fpaw', .036), (-.172, 'hpaw', .034)):
        for dx, dz in ((-.034, .025), (-.0125, .038), (.0125, .038), (.034, .026)): m.add(ell((.108 + dx, y - .006, z + dz), (.0155, .0250, .0265)), b, .009, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = (0, .62, .38)
    m.fur = dict(hips=.048, spine=.046, chest=.046, neck=.050, head=.026, jaw=.014, ear=.016, ear2=.016, tail=.060, tail2=.070, tail3=.070, farm=.032, fleg=.020, fpaw=.013, thigh=.044, shank=.028, hock=.018, hpaw=.013)
    m.flow = dict(hips=(0, -.35, -1), spine=(0, -.35, -1), chest=(0, -.55, -.85), neck=(0, -.6, -.8), head=(0, .2, -1), jaw=(0, -.4, -1), ear=(.5, 1, 0), ear2=(.5, 1, 0), tail=(0, -.45, -1), tail2=(0, -.35, -1), tail3=(0, -.08, -1), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -.5, .8), thigh=(0, -.9, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.4, .8))
    ax, ay = norm(V(.86, -.50, .0)), norm(V(.096, .160, .0))
    def furmap(q, n):
        cheek = smooth(.10, .03, ln((q - V(.150, .575, .325)) * V(.8, 1, 1)) - .01); muzzle = smooth(.115, .045, ln((q - V(0, .565, .486)) * V(1, 1, .8)))
        e = q - V(.112, .690, .312); u = e @ ay; edge = smooth(.030, .062, np.abs(e @ ax) + .25 * np.maximum(u - .08, 0)) * smooth(.03, .08, u) * smooth(.705, .745, q[:, 1]); tuft = smooth(.045, .018, ln((q - V(.105, .718, .345)) * V(1, .7, .6))) * (n[:, 2] > 0)
        return 1 + .80 * cheek - .45 * muzzle + .9 * edge + .9 * tuft
    def flowmap(v, n, C):
        q = v.copy(); q[:, 0] = np.abs(q[:, 0]); s = np.sign(v[:, 0]) + (v[:, 0] == 0); C = C / (ln(C)[:, None] + 1e-6)
        d = (q - V(*NOSE)) * V(1, 1, .7) + V(0, .02, -.03); d = d / (ln(d)[:, None] + 1e-6); k = smooth(.50, .58, q[:, 1]) * smooth(.23, .33, q[:, 2]) * smooth(.77, .73, q[:, 1]); d[:, 0] *= s; C = mix(C, d, k)
        d = q - V(*EYE); r = ln(d); d = d / (r[:, None] + 1e-6); d[:, 0] *= s; C = mix(C, d, smooth(.066, .038, r))
        C = C - n * np.einsum('ij,ij->i', C, n)[:, None]; return C * (.21 - .05 * smooth(-.36, -.46, q[:, 2]))[:, None]
    m.furmap = furmap; m.flowmap = flowmap
    m.bare = [(NOSE, .0260, .010), (EYE, .0312, .012), (m.lips, .0050, .011, .06), (m.phil, .003, .008, .12)]; m.gloss = [(NOSE, .0200, .004, 1.0), ((.0105, NOSE[1], NOSE[2]), .0190, .004, 1.0)]; m.thin = dict(ear=.35, ear2=.5)
    near = [(NOSE, .055, 1.4)] + [(c, R, k) for R, k in ((.058, 1.5), (.12, 1.35)) for c in (EYE, (-EYE[0], EYE[1], EYE[2]))] + [((0, .560, .500), .12, 1.5), ((0, .596, .428), .32, 1.6)]      # more of the picture for the face, in gentle steps (one strong step squeezes a ring around it)
    m.meta = dict(focus=near, gait=dict(cad=3.2, reach=.29, back=.29, bounce=.070, pitch=10, flex=18, roll=10, flop=.8, tail=1.1, tailRest=-20, bound=.05, lead=.09, lidOpen=52, crouch=.01), look=dict(dense=12, lean=.66, pupil=.70))
    return m
def paint(back, shade, dark, light, ring, track, white=(.985, .955, .910), tan=None, brow=1.0):
    back, shade, dark, light, ring, track, white = [V(*a) for a in (back, shade, dark, light, ring, track, white)]; tan = V(*tan) if tan else mix(back, light, .25); L = float(sum(np.linalg.norm(V(*b) - V(*a)) for a, b in zip(TAIL[:-1], TAIL[1:]))); P = (L + .02) / 6.35
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); w = fbm(p * 9, 3, 2) - .5; g = fbm(p * 27, 2, 5) - .5; e = w * .07 + g * .03
        c = mix(np.broadcast_to(back, p.shape), shade, smooth(.35, .80, fbm(p * 6, 3) + .30 * np.clip(n[:, 1], 0, 1) * (y < .60)))
        hd = smooth(.49, .53, y) * smooth(.22, .29, z)                                                            # 1 on the head
        dk = smooth(.022, -.022, y - (.275 + .075 * smooth(-.02, .14, z) + .02 * smooth(-.08, -.20, z)) + e); dk = np.maximum(dk, smooth(.185, .255, z + e) * smooth(.525, .485, y + e * .5) * smooth(.175, .120, x)); on_tail = smooth(-.305, -.345, z) * smooth(.13, .16, y)
        c = mix(c, dark, dk * (1 - hd) * (1 - on_tail))
        s, d = along(q, TAIL); s = s + e * .30 + (fbm(q * V(5, 5, 3), 2, 11) - .5) * .045; b = np.cos(2 * np.pi * (s / P - .62)); c = mix(c, ring, on_tail * smooth(.0, .06, s) * .85); c = mix(c, light, on_tail * smooth(-.02, .50, b) * smooth(.030, .055, s) * (.78 + .22 * smooth(.05, .25, s))); c = mix(c, mix(ring, dark, .75), on_tail * smooth(L - .025, L + .005, s))
        # face
        c = mix(c, tan, hd * smooth(.060, .020, x + g * .02) * smooth(.62, .56, np.abs(y - .640) / .16) * .5)
        ck = smooth(.012, -.012, ln((q - V(.128, .584, .372)) * V(1, .92, .62)) - .059 + e * .5); c = mix(c, white, ck * hd)
        mz = smooth(.010, -.010, ln((q - V(0, .560, .478)) * V(1, 1.0, .72)) - .064 + e * .35); c = mix(c, white, mz * hd)
        bw = smooth(.008, -.008, ln((q - V(.064, .688, .405)) * V(.84, 1.06, .45) @ rot(0, 0, 14)) - .0285 * brow + g * .014); c = mix(c, white, bw * hd * .97)
        tr = near_line(q, m.line([(.074, .602, .455), (.070, .578, .448), (.067, .553, .432), (.069, .528, .412), (.076, .500, .385)])); c = mix(c, track, smooth(.0230, .0130, tr + e * .18) * smooth(.24, .30, z)); c = mix(c, track, smooth(.050, .037, ln((q - V(*EYE)) * V(1, 1.12, 1))) * .85)
        c = mix(c, white, smooth(.008, -.008, ln((q - V(0, .528, .483)) * V(1, 1, .75)) - .035) * hd)
        # ears: white rim and fringe, dark behind
        E = q - V(.112, .690, .312); u = E @ norm(V(.096, .160, 0)); sd = np.abs(E @ norm(V(.86, -.50, 0))); on = smooth(.012, .035, u) * smooth(.690, .712, y) * smooth(.045, .075, x); half = .074 * np.interp(np.clip(u / .187, 0, 1), [0, .15, .35, .55, .75, .90, 1], [.98, 1, .90, .70, .45, .22, .03]); fr = smooth(-.2, .35, n[:, 2])
        c = mix(c, mix(shade, dark, .55), on * (1 - fr) * smooth(.02, .07, u) * .8); c = mix(c, mix(track, dark, .45), on * fr * .85); rim = smooth(.022, .008, half - sd + e * .12) + smooth(.150, .172, u); c = mix(c, white, np.clip(rim, 0, 1) * smooth(.030, .066, u + e * .7 + (n[:, 2] > .3) * .03) * smooth(.045, .075, x) * .97); c = mix(c, white, smooth(.044, .024, ln((q - V(.105, .718, .345)) * V(1, .7, .6))) * fr * .9)
        c = mix(c, V(.115, .092, .092), smooth(.0290, .0262, ln((q - V(*NOSE)) * V(1, 1.37, 1.49)))); c = mix(c, V(.035, .026, .026), smooth(.0085, .0050, ln((q - V(.0138, NOSE[1] - .0035, NOSE[2] + .0145)) * V(1, .85, .6))))
        c = mix(c, V(.080, .062, .060), smooth(.0342, .0310, ln(q - V(*EYE))) * .95)
        l = near_line(q, m.lips); c = mix(c, white * V(.74, .62, .57), smooth(.016, .005, l) * smooth(.066, .046, x) * .75); c = mix(c, V(.15, .10, .09), smooth(.0062, .0028, l) * .94 * smooth(.064, .052, x)); return mix(c, V(.15, .10, .09), smooth(.0042, .0016, near_line(q, m.phil)) * .8)
    return f
LOOKS = {
    'a': dict(zh='赤褐', en='Rust', color=paint((.805, .440, .215), (.680, .325, .150), (.235, .170, .148), (.940, .755, .540), (.640, .290, .135), (.560, .250, .120)), iris=(.070, .030, .012), lid=(.22, .085, .035)),
    'b': dict(zh='深红', en='Deep red', color=paint((.640, .295, .180), (.520, .215, .130), (.195, .140, .128), (.860, .600, .400), (.430, .165, .110), (.420, .165, .105), brow=.85), iris=(.070, .030, .012), lid=(.14, .042, .022)),
    'c': dict(zh='蜜糖', en='Honey', color=paint((.930, .680, .410), (.860, .560, .300), (.400, .280, .215), (.980, .895, .740), (.850, .545, .290), (.780, .460, .240)), iris=(.075, .033, .013), lid=(.36, .17, .07)),
}
