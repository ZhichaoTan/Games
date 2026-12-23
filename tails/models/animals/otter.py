"""Otter pup. A long low body that never quite ends: neck as thick as the head, a thick tail that tapers to a point. Broad flat head, tiny ears low on the sides, a wide nose between big whisker pads, short legs with webbed feet, short dense hair that lies flat and shines."""
from sdfkit import *
from animals.cat import Whiskered
TRIS = 7800
HS, HC, HM = 1.04, V(0, .560, .340), V(0, -.040, .032)
def h(x, y, z): return tuple(float(a) for a in (V(x, y, z) - HC) * HS + HC + HM)
def hl(P): return [h(*a) for a in P]
def unh(p): return (p - HC - HM) / HS + HC
def hd(f):
    def g(p): return f(unh(p)) * HS
    g.box = tuple((np.array(b) - HC) * HS + HC + HM for b in f.box); return g
EYE = (.0690, .6060, .4480); LOOK = (.36, .14, .92); ER = .0290; NOSE = (0, .5760, .5270)                                     # all in head space
PHIL = [(0, .5600, .5320), (0, .5300, .5250)]
LIPS = [(0, .5290, .5250), (.0110, .5262, .5230), (.0250, .5240, .5160), (.0400, .5265, .5030), (.0540, .5345, .4850), (.0660, .5460, .4640), (.0740, .5560, .4430)]
WHISK = [((.0420, .5680, .5040), (.92, .22, .10), .110), ((.0480, .5600, .5020), (.96, .06, .06), .135), ((.0440, .5530, .5080), (.95, -.08, .12), .140), ((.0500, .5480, .4980), (.93, -.20, .04), .135), ((.0430, .5420, .5080), (.88, -.36, .12), .115), ((.0500, .5380, .4960), (.84, -.48, .02), .095)]
TAIL = [(0, .298, -.330), (0, .258, -.440), (0, .212, -.560), (0, .174, -.680), (0, .152, -.785), (0, .146, -.880), (0, .154, -.950)]; TR = [.098, .082, .066, .051, .037, .024, .012]
PF, PH = (.0960, .026, .235), (.1000, .026, -.225)
TOES = {'fpaw': (PF, ((-.043, .020), (-.0225, .042), (0, .050), (.0225, .042), (.043, .020))), 'hpaw': (PH, ((-.046, .026), (-.024, .050), (0, .060), (.024, .053), (.046, .030)))}
def model():
    m = Whiskered('otter', WHISK, lambda c: (c - HC) * HS + HC + HM, (.0012, .0004), (0, -.030, -.040))
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, 0.3, -0.25)); m.bone('spine', 'hips', (0, 0.315, -0.02)); m.bone('chest', 'spine', (0, 0.305, 0.195))
    m.bone('neck', 'chest', (0, 0.365, 0.275)); m.bone('head', 'neck', h(0, .530, .305)); m.bone('jaw', 'head', h(0, .540, .390))
    m.bone('ear', 'head', h(.118, .618, .322), mirror=True); m.bone('ear2', 'ear', h(.134, .628, .318), mirror=True)
    m.bone('tail', 'hips', (0, 0.295, -0.36)); m.bone('tail2', 'tail', (0, 0.201, -0.565)); m.bone('tail3', 'tail2', (0, 0.1508, -0.735))
    m.bone('farm', 'chest', (.082, 0.23, 0.215), mirror=True); m.bone('fleg', 'farm', (.092, 0.1331, 0.188), mirror=True); m.bone('fpaw', 'fleg', (.094, 0.05, 0.21), mirror=True)
    m.bone('thigh', 'hips', (.082, 0.25, -0.26), mirror=True); m.bone('shank', 'thigh', (.098, 0.1508, -0.18), mirror=True); m.bone('hock', 'shank', (.099, 0.09417, -0.287), mirror=True); m.bone('hpaw', 'hock', (.099, 0.042, -0.26), mirror=True)
    # one long smooth roll from the skull to the tip of the tail
    m.add(ell((0, 0.283, -0.25), (.126, .118, .165)), 'hips', 0); m.add(ell((0, 0.295, -0.02), (.128, .122, .215)), 'spine', .12); m.add(ell((0, 0.293, 0.18), (.124, .126, .140)), 'chest', .12)
    m.add(ell((.055, 0.26, -0.285), (.082, .100, .105)), 'hips', .07, mirror=True); m.add(cone((0, .335, .215), h(0, .535, .300), .124, .112), 'neck', .11)
    m.add(chain(TAIL[:3], TR[:3], .02), 'tail', .06); m.add(chain(TAIL[2:5], TR[2:5], .02), 'tail2', .03); m.add(chain(TAIL[4:], TR[4:], .01), 'tail3', .02)
    # head: broad and flat on top, short face, big pads
    m.add(hd(ell((0, .574, .330), (.139, .092, .124))), 'head', .06); m.add(hd(ell((.074, .550, .362), (.074, .070, .088))), 'head', .05, mirror=True); m.add(hd(ell((0, .610, .380), (.096, .046, .080))), 'head', .05)
    m.add(hd(cone((0, .562, .420), (0, .560, .478), .066, .046)), 'head', .045); m.add(hd(ell((.0300, .5455, .4850), (.0460, .0310, .0400), rot(0, 14, 8))), 'head', .016, mirror=True); m.add(hd(cone((0, .508, .380), (0, .5130, .470), .056, .032)), 'jaw', .018)
    m.add(hd(ell(NOSE, (.0300, .0195, .0150))), 'head', .008); m.add(hd(ell((0, NOSE[1] - .010, NOSE[2] + .002), (.0170, .0140, .0130))), 'head', .006); m.cut(hd(ell((.0185, NOSE[1] - .0010, NOSE[2] + .0110), (.0062, .0050, .0080), rot(0, 0, 24))), .008, mirror=True)
    lay = lambda P: unh(m.line(hl(P))).astype(F); m.lips, m.phil = lay(LIPS), lay(PHIL); pick = m.lips[np.linspace(0, len(m.lips) - 1, 9).astype(int)]
    m.cut(hd(chain(pick, [.0024, .0024, .0023, .0021, .0018, .0014, .0010, .0005, .0001])), .010, mirror=True); m.cut(hd(chain(PHIL, [.0014, .0018])), .008)
    m.cut(hd(ball((EYE[0] + .0006, EYE[1] + .0024, EYE[2] + .0020), ER * 1.075 + .0004)), .008, mirror=True)
    R = frame((.42, .05, .90)); m.add(hd(ell((.1300, .6240, .3180), (.0270, .0250, .0110), R)), 'ear', .014, mirror=True); m.cut(hd(ell((.1360, .6240, .3300), (.0150, .0145, .0085), R)), .008, mirror=True); m.add(hd(ell((.1390, .6300, .3170), (.013, .012, .007), R)), 'ear2', .012, mirror=True)
    # short legs, broad feet, toes joined by a web
    m.add(cone((.076, 0.245, 0.21), (.090, 0.1381, 0.192), .074, .046), 'farm', .05, mirror=True); m.add(cone((.090, 0.1381, 0.192), (.094, 0.058, 0.21), .043, .034), 'fleg', .03, mirror=True); m.add(ell(PF, (.042, .024, .046)), 'fpaw', .025, mirror=True)
    m.add(ell((.080, 0.225, -0.25), (.074, .098, .102)), 'thigh', .06, mirror=True); m.add(cone((.094, 0.1579, -0.195), (.099, 0.09983, -0.277), .056, .037), 'shank', .045, mirror=True); m.add(cone((.099, 0.09983, -0.277), (.099, 0.052, -0.261), .035, .032), 'hock', .025, mirror=True); m.add(ell(PH, (.044, .023, .054)), 'hpaw', .025, mirror=True)
    for b, (c, T) in TOES.items():
        for dx, dz in T: m.add(cone((c[0] + dx * .55, .022, c[2] + dz * .5), (c[0] + dx, .0135, c[2] + dz), .0125, .0110), b, .004, mirror=True)
        m.add(ell((c[0], .010, c[2] + .022), (.0420, .0075, .0330 if b == 'fpaw' else .0420)), b, .010, mirror=True)
    m.eyes = [dict(c=h(*EYE), r=ER * HS, look=LOOK)]; m.head = h(0, .57, .39)
    m.fur = dict(hips=.021, spine=.021, chest=.021, neck=.020, head=.0150, jaw=.011, ear=.008, ear2=.007, tail=.022, tail2=.018, tail3=.013, farm=.018, fleg=.011, fpaw=.006, thigh=.022, shank=.014, hock=.010, hpaw=.006)
    m.flow = dict(hips=(0, -.25, -1), spine=(0, -.18, -1), chest=(0, -.30, -1), neck=(0, -.6, -.8), head=(0, .15, -1), jaw=(0, -.4, -1), ear=(.8, .6, -.2), ear2=(.8, .6, -.2), tail=(0, -.40, -1), tail2=(0, -.35, -1), tail3=(0, -.05, -1), farm=(0, -1, -.4), fleg=(0, -1, -.1), fpaw=(0, -.4, .9), thigh=(0, -.8, -.7), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.3, .9))
    def flowmap(v, n, C):
        g = unh(v); q = g.copy(); q[:, 0] = np.abs(q[:, 0]); s = np.sign(v[:, 0]) + (v[:, 0] == 0); C = C / (ln(C)[:, None] + 1e-6)
        d = (q - V(*NOSE)) * V(1, 1, .7) + V(0, .015, -.03); d = d / (ln(d)[:, None] + 1e-6); k = smooth(.47, .54, q[:, 1]) * smooth(.24, .34, q[:, 2]); d[:, 0] *= s; C = mix(C, d, k)
        d = q - V(*EYE); r = ln(d); d = d / (r[:, None] + 1e-6); d[:, 0] *= s; C = mix(C, d, smooth(.056, .036, r)); C = C - n * np.einsum('ij,ij->i', C, n)[:, None]; return C * .30
    m.flowmap = flowmap; m.furmap = lambda q, n: ~m.mine(q) * (1 - .45 * smooth(.105, .050, ln((unh(q) - V(0, .548, .500)) * V(.9, 1, .8)))) * (1 + .35 * smooth(.09, .03, ln((unh(q) - V(.135, .535, .330)) * V(.8, 1, 1))))
    no = h(*NOSE); m.bare = [(no, .0285, .009), (h(*EYE), ER * HS + .0030, .011), (hl(m.lips), .0048, .010, .06), (hl(m.phil), .003, .007, .12)] + [([(c[0] - .034, .010, c[2] + .030), (c[0] + .034, .010, c[2] + .030)], .018, .014) for c in (PF, PH)]
    m.gloss = [(no, .0200, .004, 1.0), (h(.0150, NOSE[1], NOSE[2]), .0180, .004, 1.0)] + [([(c[0] - .034, .010, c[2] + .030), (c[0] + .034, .010, c[2] + .030)], .014, .010, .03) for c in (PF, PH)]
    e = h(*EYE); near = [(no, .055, 1.4)] + [(c, R, k) for R, k in ((.056, 1.5), (.11, 1.3)) for c in (e, (-e[0], e[1], e[2]))] + [(h(0, .545, .495), .12, 1.5), (h(0, .575, .425), .30, 1.55)]
    m.meta = dict(focus=near, gait=dict(cad=3.15, reach=.33, back=.35, liftF=.15, liftH=.15, bounce=.075, pitch=10.5, flex=29, roll=5, flop=.2, tail=1.3, tailRest=-15, tailUp=6, wag=.5, bound=.04, lead=.07, fore=.48, duty=.28, head=.9, lidOpen=50, crouch=-.012), look=dict(dense=13, lean=1.0, pupil=.68, fuzz=.98, plush=1.12))
    return m
def paint(top, shade, tip, throat, edge, pads, nose=(.130, .100, .098), foot=(.300, .225, .195), head=None, lo=.265):
    """throat = the pale underside, from the lips down to the chest; head = colour of the whole head (sea otter)"""
    top, shade, tip, throat, pads, nose, foot = [V(*a) for a in (top, shade, tip, throat, pads, nose, foot)]; hc = V(*head) if head else None
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); g = unh(q); w = fbm(p * 9, 3, 2) - .5; w2 = fbm(p * V(22, 22, 5), 3, 7) - .5; e = w * .05 + (fbm(p * 27, 2, 5) - .5) * .02
        c = mix(np.broadcast_to(top, p.shape), shade, smooth(-.10, .28, w * .7 + w2 * .45) * .8); c = mix(c, tip, smooth(.06, .28, w2 - .3 * w) * .30); c = mix(c, tip * V(.98, 1.03, 1.10), .42 * smooth(.45, 1., n[:, 1]) * smooth(.05, -.12, np.abs(w)))
        if hc is not None: c = mix(c, mix(np.broadcast_to(hc, p.shape), hc * V(.90, .85, .78), smooth(-.05, .25, w2 + w * .5)), smooth(-.045, .045, (y - .395) * .60 + (z - .262) * .80 + e * 1.4))
        # pale throat and belly
        face = smooth(.012, -.012, g[:, 1] - (np.interp(g[:, 2], [.18, .28, .40, .47, .54], [.40, .470, .548, .566, .562])) + e * .7) * smooth(.19, .26, z); chest = smooth(.02, -.02, x - .085 + e) * smooth(.22, .29, z + e) * (y < .46); bl = smooth(.02, -.02, y - lo + .055 + e) * smooth(.09, .06, x) * smooth(-.30, -.22, z)
        c = mix(c, throat, edge * np.clip(np.maximum(np.maximum(face, chest), bl * .8), 0, 1)); c = mix(c, pads, smooth(.012, -.010, ln((g - V(.034, .547, .490)) * V(.95, 1.2, .8)) - .044 + e * .4) * .85)
        leg = smooth(.12, .05, y + w * .03) * smooth(.04, .06, x) * (z > -.34); c = mix(c, foot, leg * .55); c = mix(c, foot, smooth(.034, .020, y) * smooth(.04, .06, x) * (z > -.34) * .9)
        er = smooth(.030, .024, ln((g - V(.1330, .6240, .3200)) * V(1, 1, .8))) * smooth(.118, .124, x); c = mix(c, foot * 1.1, er * smooth(-.1, .5, n[:, 2]) * .6)
        c = mix(c, nose, smooth(.0330, .0300, ln((g - V(0, NOSE[1] - .002, NOSE[2])) * V(1, 1.35, 1.7)))); c = mix(c, nose * .35, smooth(.0090, .0052, ln((g - V(.0185, NOSE[1] - .0010, NOSE[2] + .0110)) * V(1, 1.1, .6))))
        c = mix(c, V(.080, .058, .052), smooth(ER + .0062, ER + .0030, ln(g - V(*EYE))) * .95)
        l = near_line(g, m.lips); c = mix(c, V(.17, .11, .10), smooth(.0060, .0028, l) * .92 * smooth(.078, .066, x)); c = mix(c, V(.17, .11, .10), smooth(.0042, .0016, near_line(g, m.phil)) * .8)
        wh = m.mine(p) if len(p) == 0 else smooth(.0022, .0014, m.whisker(p)); return mix(c, V(.93, .89, .82), wh)
    return f
LOOKS = {
    'a': dict(zh='河棕', en='River brown', color=paint((.470, .345, .245), (.335, .235, .165), (.640, .490, .360), (.900, .815, .690), 1.0, (.870, .770, .640)), iris=(.085, .036, .014), lid=(.120, .058, .026)),
    'b': dict(zh='海獭', en='Sea otter', color=paint((.355, .240, .175), (.240, .160, .120), (.500, .365, .270), (.915, .850, .745), .75, (.930, .875, .790), head=(.885, .800, .680)), iris=(.085, .036, .014), lid=(.420, .290, .180)),
    'c': dict(zh='黑巧克力', en='Dark chocolate', color=paint((.285, .190, .150), (.190, .128, .108), (.420, .295, .235), (.560, .430, .345), .85, (.520, .395, .320), foot=(.170, .125, .115)), iris=(.095, .040, .016), lid=(.050, .024, .016)),
}
