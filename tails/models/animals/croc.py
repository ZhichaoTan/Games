"""Baby crocodile, a few weeks out of the egg. Low on the ground, a big head with a broad short snout, bulging eyes on top, a smile that runs up into the cheeks with a few small teeth outside, two rows of soft points down the back that meet on a thick tail. No hair at all: small scales."""
from sdfkit import *
TRIS = 8200
EYE = (.0945, .5930, .4900); ER = .0400; LOOK = (.42, .13, .90); NOS = (.0300, .5010, .7400)
LIPS = [(0, .4300, .7850), (.0350, .4285, .7760), (.0680, .4270, .7480), (.0860, .4270, .7000), (.0930, .4240, .6350), (.1040, .4190, .5700), (.1230, .4210, .5100), (.1430, .4370, .4660), (.1540, .4600, .4400)]
TEETH = [((.0520, .4320, .7680), .024), ((.0865, .4330, .7020), .029), ((.0980, .4300, .6250), .024), ((.1140, .4260, .5520), .020)]
TAIL = [(0, .285, -.340), (0, .240, -.470), (0, .192, -.600), (0, .152, -.725), (0, .128, -.840), (0, .124, -.940), (0, .138, -1.010)]; TR = [.128, .102, .077, .055, .036, .021, .009]
PF, PH = (.1750, .024, .235), (.1800, .024, -.205)
TOES = {'fpaw': (PF, ((-.040, .018), (-.018, .042), (.010, .046), (.036, .032))), 'hpaw': (PH, ((-.040, .024), (-.016, .050), (.012, .052), (.040, .036)))}
def back(z):                                                                                                                    # height of the back and half the distance of the two rows
    return np.interp(z, [-1.01, -.84, -.725, -.60, -.47, -.34, -.20, 0, .18, .30], [.147, .164, .207, .269, .342, .405, .425, .430, .424, .435]), np.interp(z, [-.80, -.62, -.40, .30], [.0, .020, .052, .050])
SC = [(float(z), i) for i, z in enumerate(np.concatenate([np.linspace(.250, -.560, 11), np.linspace(-.640, -.900, 5)]))]
def model():
    m = Model('croc')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .290, -.23)); m.bone('spine', 'hips', (0, .300, -.02)); m.bone('chest', 'spine', (0, .300, .16))
    m.bone('neck', 'chest', (0, .345, .255)); m.bone('head', 'neck', (0, .430, .345)); m.bone('jaw', 'head', (0, .435, .440))
    m.bone('ear', 'head', (.125, .540, .370), mirror=True); m.bone('ear2', 'ear', (.135, .545, .355), mirror=True)
    m.bone('tail', 'hips', (0, .285, -.36)); m.bone('tail2', 'tail', (0, .192, -.600)); m.bone('tail3', 'tail2', (0, .134, -.800))
    m.bone('farm', 'chest', (.120, .245, .205), mirror=True); m.bone('fleg', 'farm', (.165, .135, .180), mirror=True); m.bone('fpaw', 'fleg', (.172, .050, .205), mirror=True)
    m.bone('thigh', 'hips', (.120, .250, -.235), mirror=True); m.bone('shank', 'thigh', (.172, .155, -.150), mirror=True); m.bone('hock', 'shank', (.176, .092, -.255), mirror=True); m.bone('hpaw', 'hock', (.178, .042, -.235), mirror=True)
    m.add(ell((0, .282, -.23), (.158, .142, .185)), 'hips', 0); m.add(ell((0, .284, -.02), (.180, .146, .230)), 'spine', .12); m.add(ell((0, .288, .16), (.158, .140, .150)), 'chest', .12)
    m.add(cone((0, .315, .20), (0, .455, .360), .134, .126), 'neck', .10)
    m.add(chain(TAIL[:3], TR[:3], .02), 'tail', .07); m.add(chain(TAIL[2:5], TR[2:5], .02), 'tail2', .03); m.add(chain(TAIL[4:], TR[4:], .01), 'tail3', .02)
    # head: a round skull, full cheeks, a broad flat snout with a round tip
    m.add(ell((0, .495, .400), (.158, .108, .138)), 'head', .07); m.add(ell((.092, .462, .435), (.074, .066, .090)), 'head', .06, mirror=True)
    m.add(cone((0, .468, .47), (0, .468, .62), .098, .060), 'head', .06); m.add(ell((0, .462, .600), (.102, .046, .170)), 'head', .05); m.add(ell((0, .464, .722), (.086, .044, .066)), 'head', .03); m.add(ball((NOS[0], NOS[1] - .017, NOS[2] - .012), .030), 'head', .022, mirror=True)
    m.add(ell((0, .402, .580), (.100, .040, .195), rot(-2, 0, 0)), 'jaw', .018); m.add(ell((.066, .408, .480), (.070, .044, .090)), 'jaw', .035, mirror=True)
    m.add(ball((.0850, .5700, .4550), .0610), 'head', .035, mirror=True); m.add(ell((.090, .612, .452), (.050, .026, .052), rot(8, 0, -14)), 'head', .025, mirror=True)      # the bumps the eyes sit in
    m.cut(ball((EYE[0] + .0006, EYE[1] + .0004, EYE[2] + .0030), ER * 1.06), .010, mirror=True); m.cut(ell((NOS[0] + .002, NOS[1] + .0090, NOS[2] + .0060), (.0098, .0070, .0080), rot(20, 0, -24)), .008, mirror=True)
    m.lips = LIPS; m.cut(chain(LIPS, [.0045, .0046, .0046, .0045, .0044, .0044, .0042, .0036, .0012]), .012, mirror=True)
    m.add(ell((.130, .545, .365), (.022, .014, .030)), 'ear', .02, mirror=True); m.add(ell((.136, .545, .352), (.012, .009, .016)), 'ear2', .015, mirror=True)
    for (x, y, z), L in TEETH: m.add(cone((x * .97, y + .008, z), (x * 1.035, y - L * .72, z + .001), .0098, .0026), 'head', .002, mirror=True, tag='t')
    # soft points: two rows that meet on the tail
    for z, i in SC:
        y, x = back(z); b = 'chest' if z > .08 else 'spine' if z > -.13 else 'hips' if z > -.33 else 'tail' if z > -.60 else 'tail2' if z > -.80 else 'tail3'; s = np.interp(z, [-.92, -.60, -.30, .10, .26], [.60, 1.05, 1.12, 1.0, .72])
        m.add(cone((x, y - .010, z), (x * 1.08, y + .030 * s, z - .016 * s), .0225 * s, .0060 * s), b, .012, mirror=x > .004)
    for x, y, z in ((.028, .606, .345), (.070, .590, .325)): m.add(cone((x, y - .012, z), (x * 1.05, y + .012, z - .012), .019, .006), 'head', .012, mirror=True)
    m.add(cone((.120, .245, .205), (.163, .140, .182), .072, .050), 'farm', .05, mirror=True); m.add(cone((.163, .140, .182), (.172, .055, .208), .047, .038), 'fleg', .03, mirror=True); m.add(ell(PF, (.044, .023, .044)), 'fpaw', .022, mirror=True)
    m.add(ell((.118, .235, -.215), (.080, .092, .108)), 'thigh', .06, mirror=True); m.add(cone((.160, .175, -.160), (.175, .098, -.245), .060, .042), 'shank', .04, mirror=True); m.add(cone((.175, .098, -.245), (.178, .050, -.230), .040, .037), 'hock', .025, mirror=True); m.add(ell(PH, (.046, .023, .050)), 'hpaw', .022, mirror=True)
    for b, (c, T) in TOES.items():
        for dx, dz in T: m.add(cone((c[0] + dx * .6, .022, c[2] + dz * .5), (c[0] + dx, .0150, c[2] + dz), .0165, .0145), b, .005, mirror=True); m.add(cone((c[0] + dx * 1.04, .0150, c[2] + dz + .008), (c[0] + dx * 1.12, .0080, c[2] + dz + .026), .0085, .0030), b, .002, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = (0, .52, .50)
    ks = list(m.bones); m.fur = {b.replace('_L', '').replace('_R', ''): .0012 for b in ks}; m.flow = {k: (0, -.2, -1) for k in m.fur}
    m.gloss = [([(0, .30, .24), (0, .30, -.30)], .60, .10, .30), ([(0, .24, -.40), (0, .13, -1.0)], .5, .1, .30), ([(.03, .505, .745), (.03, .505, .74)], .022, .012, .75)]
    m.bare = [(EYE, ER + .004, .010)]
    m.meta = dict(focus=[((a * EYE[0], EYE[1], EYE[2]), R, k) for R, k in ((.062, 1.5), (.12, 1.3)) for a in (1, -1)] + [((0, .45, .72), .15, 1.5), ((0, .48, .55), .32, 1.5)],
        gait=dict(cad=3.5, reach=.225, back=.235, liftF=.10, liftH=.10, bounce=.036, pitch=6, flex=12, roll=9, flop=.1, tail=1.5, tailRest=2, tailUp=5, wag=.55, bound=.02, lead=.10, fore=.49, duty=.34, head=.8, lidOpen=58, crouch=0), look=dict(dense=9, lean=.7, pupil=.66, plush=.2, fuzz=.6, shellK=.3))
    return m
def cells(u, v):
    """staggered rows of scales: 0 at a seam, 1 in the middle, and a number for each scale"""
    r = np.floor(v); a = u + .5 * (r % 2); c = np.floor(a); X, Y = np.abs(a - c - .5) * 2, np.abs(v - r - .5) * 2; d = 1 - (X ** 3 + Y ** 3) ** (1 / 3); return np.clip(d, 0, 1), np.sin(c * 127.1 + r * 311.7) * 43758.5 % 1.
def paint(top, dark, tip, belly, seam, mark, tooth=(.965, .945, .880), claw=(.32, .26, .22), blush=None):
    top, dark, tip, belly, seam, tooth, claw = [V(*a) for a in (top, dark, tip, belly, seam, tooth, claw)]
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); w = fbm(p * 8, 3, 4) - .5; e = fbm(p * 24, 2, 9) - .5; head = smooth(.27, .36, z + (y - .40) * .4)
        cy = np.interp(z, [-1.0, -.84, -.60, -.34, 0, .2, .36], [.13, .128, .192, .275, .275, .30, .43]); an = np.arctan2(y - cy, x + 1e-6); rad = np.interp(z, [-1.0, -.6, -.34, 0, .3], [.02, .077, .13, .175, .14])
        big, id1 = cells(an / np.pi * np.round(6 + 16 * np.clip(rad / .17, 0, 1)), z / .036); sm, id2 = cells(p[:, 0] / .021 + e * .3, (z * .8 + y * .62) / .021 + e * .3); d, idn = mix(big, sm, head), np.where(head > .5, id2, id1)
        c = mix(np.broadcast_to(top, p.shape), dark, smooth(-.10, .30, w) * .45); c = c * (1 + (idn - .5) * .13)[:, None]
        bands = np.sin(z * 21 + w * 3.0) * .5 + .5; bk = smooth(-.15, .75, an / 1.57) * (1 - head) + head * smooth(.2, .9, n[:, 1]) * .45; c = mix(c, dark, mark * 1.15 * smooth(.50, .72, bands) * np.clip(bk + .35 * smooth(-.40, -.55, z), 0, 1))
        bl = smooth(.10, -.10, (an + .42 + w * .25)) * (1 - head) * smooth(-1.02, -.7, z); lipy = np.interp(z, [.36, .44, .466, .51, .57, .635, .70, .748, .785], [.44, .460, .437, .421, .419, .424, .427, .427, .430])
        bl = np.maximum(bl, smooth(.006, -.006, y - lipy) * smooth(.36, .44, z)); bl = np.maximum(bl, smooth(.05, -.05, y - np.interp(z, [.20, .30, .40], [.26, .33, .43]) + w * .04) * smooth(.16, .26, z) * smooth(.46, .38, z)); leg = smooth(.105, .135, x) * smooth(.26, .20, y) * smooth(-.36, -.30, z); bl = bl * (1 - leg * .9)
        plates = np.abs((z / .050) % 1 - .5) * 2; bc = belly * (1 - .11 * smooth(.80, .97, plates))[:, None]; c = mix(c, bc, bl)
        se = smooth(.26, -.02, d) * (1 - bl * .85) * (.55 + .30 * (1 - head)); c = mix(c, seam, se * .50); c = mix(c, tip, smooth(.35, .95, d) * (1 - bl) * .16 * smooth(0, .8, n[:, 1]))
        zs = np.array([a for a, _ in SC]); near = np.min(np.abs(z[:, None] + .006 - zs[None]), 1); by, bx = back(z); pt = smooth(.004, .020, y - by) * smooth(.28, .26, z) * smooth(.030, .018, np.abs(x - bx)) * smooth(.026, .012, near); c = mix(c, tip, pt * .85)
        if blush is not None: c = mix(c, V(*blush), .30 * smooth(.060, .015, ln((q - V(.150, .487, .462)) * V(.8, 1.1, 1))))
        c = mix(c, tip, .45 * smooth(.022, .004, np.abs(ln(q - V(*EYE)) - ER - .016)) * (1 - bl)); c = mix(c, seam * .55, smooth(ER + .0070, ER + .0025, ln(q - V(*EYE))) * .92)
        c = mix(c, seam * .30, smooth(.0135, .0085, ln((q - V(NOS[0] + .002, NOS[1] + .0090, NOS[2] + .0060)) * V(1, 1.2, 1.1))) * smooth(.1, .5, n[:, 1] + n[:, 2])); l = near_line(q, LIPS); c = mix(c, seam * .50, smooth(.0062, .0026, l) * .92)
        for (a, b, k), L in TEETH: c = mix(c, tooth, smooth(.0125, .0095, near_line(q, [(a * .985, b + .001, k), (a * 1.035, b - L * .72, k)])) * smooth(b + .0060, b + .0010, y))
        for b, (c0, T) in TOES.items():
            for dx, dz in T: c = mix(c, claw, smooth(.0135, .0105, near_line(q, [(c0[0] + dx * 1.07, .0135, c0[2] + dz + .015), (c0[0] + dx * 1.12, .0080, c0[2] + dz + .028)])))
        return np.clip(c, 0, 1)
    return f
LOOKS = {
    'a': dict(zh='嫩叶绿', en='Leaf green', color=paint((.500, .680, .330), (.290, .460, .235), (.735, .845, .455), (.965, .925, .745), (.200, .310, .165), .72, blush=(.90, .62, .42)), iris=(.300, .170, .018), lid=(.165, .330, .080)),
    'b': dict(zh='奶油金', en='Creamy gold', color=paint((.955, .845, .600), (.900, .690, .430), (.990, .945, .800), (.985, .955, .880), (.700, .500, .320), .60, claw=(.62, .47, .36), blush=(.96, .62, .52)), iris=(.170, .060, .030), lid=(.800, .560, .240)),
    'c': dict(zh='夜空蓝', en='Night blue', color=paint((.290, .420, .480), (.165, .235, .305), (.520, .690, .710), (.870, .895, .850), (.105, .150, .195), .80, blush=(.60, .50, .55)), iris=(.330, .220, .030), lid=(.055, .120, .150)),
}
