"""Penguin chick. Upright, pear-shaped, thick down, a small dark bill, long flat flippers, short feet. Walks on the hind legs (meta gait bird=1), the front leg bones are the flippers."""
from sdfkit import *
EYE = (0.0972, 0.7551, 0.1577); GAPE = [(0.0452, 0.7167, 0.1656), (0.0339, 0.7065, 0.1905), (0.0226, 0.7014, 0.2176), (0.0124, 0.6975, 0.2424), (0.0000, 0.6918, 0.2628)]
# the flippers are modelled half open (OPEN radians), so that the skin of the side does not stick to them; the gait folds them back (fold)
OPEN = .72; SH = V(.140, .528, -.004); WD = norm((.97 * np.sin(OPEN), -.97 * np.cos(OPEN), -.20)); WN = norm((np.cos(OPEN), np.sin(OPEN), .06)); WN = norm(WN - WD * float(WN @ WD)); WC = np.cross(WD, WN); WR = np.stack([WN, WD, WC], 1).astype(F)
def wat(u, c=0., n=0.): return tuple(float(a) for a in SH + WD * u + WC * c + WN * n)
TOES = [((.076, .030, .010), (.054, .016, .104)), ((.086, .032, .010), (.088, .016, .122)), ((.096, .030, .006), (.124, .016, .098))]
_b1 = chain([(0.0000, 0.7167, 0.1430), (0.0000, 0.7133, 0.1995), (0.0000, 0.7031, 0.2424), (0.0000, 0.6885, 0.2707)], [0.0384, 0.0260, 0.0153, 0.0056], .01); _b2 = chain([(0.0000, 0.6964, 0.1543), (0.0000, 0.6930, 0.2051), (0.0000, 0.6885, 0.2470)], [0.0282, 0.0158, 0.0062], .01)
def bill(p): return np.minimum(_b1(p), _b2(p))
def model():
    m = Model('penguin')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .235, -.035)); m.bone('spine', 'hips', (0, .350, -.030)); m.bone('chest', 'spine', (0, .465, -.018))
    m.bone('neck', 'chest', (0, .560, -.005)); m.bone('head', 'neck', (0, .645, .015)); m.bone('jaw', 'head', (0, .701, .137)); m.bone('ear', 'head', (.030, .860, .020), mirror=True); m.bone('ear2', 'ear', (.032, .872, .015), mirror=True)
    m.bone('tail', 'hips', (0, .185, -.165)); m.bone('tail2', 'tail', (0, .150, -.205)); m.bone('tail3', 'tail2', (0, .120, -.235))
    m.bone('farm', 'chest', tuple(SH), mirror=True); m.bone('fleg', 'farm', wat(.105), mirror=True); m.bone('fpaw', 'fleg', wat(.185), mirror=True)
    m.bone('thigh', 'hips', (.080, .215, -.020), mirror=True); m.bone('shank', 'thigh', (.084, .150, .030), mirror=True); m.bone('hock', 'shank', (.086, .085, -.032), mirror=True); m.bone('hpaw', 'hock', (.086, .036, -.012), mirror=True)
    # a pear with the belly pushed forward
    m.add(ell((0, .275, .004), (.208, .190, .192)), 'hips', 0); m.add(ell((0, .370, .004), (.194, .190, .176)), 'spine', .08); m.add(ell((0, .478, -.004), (.162, .128, .140)), 'chest', .10)
    m.add(cone((0, .530, -.004), (0, .665, .016), .124, .114), 'neck', .09); m.add(ell((0, .728, .030), (.161, .143, .155)), 'head', .06); m.add(ell((.064, .700, .066), (.092, .085, .094)), 'head', .05, mirror=True); m.add(ell((0, .771, .041), (.127, .090, .122)), 'head', .05)
    m.add(_b1, 'head', .018); m.add(_b2, 'jaw', .010); m.cut(chain(GAPE, [.0020] * len(GAPE)), .004, mirror=True)
    m.cut(ball((EYE[0] + .003, EYE[1], EYE[2] + .004), .0340), .014, mirror=True)
    m.add(cone((0, .195, -.150), (0, .160, -.196), .046, .030), 'tail', .05); m.add(cone((0, .160, -.196), (0, .134, -.224), .028, .016), 'tail2', .02); m.add(ball((0, .131, -.227), .013), 'tail3', .02)
    m.add(cone(tuple(SH), wat(.055), .034, .024), 'farm', .040, mirror=True); m.add(ell(wat(.085), (.0150, .080, .040), WR), 'farm', .022, mirror=True); m.add(ell(wat(.150, .002), (.0130, .078, .041), WR), 'fleg', .016, mirror=True); m.add(ell(wat(.220, .006, -.002), (.0105, .066, .032), WR), 'fpaw', .014, mirror=True)
    m.add(ell((.082, .165, .000), (.078, .085, .088)), 'thigh', .06, mirror=True); m.add(ell((.085, .110, .000), (.058, .052, .062)), 'shank', .04, mirror=True); m.add(cone((.086, .090, -.012), (.086, .040, -.004), .036, .030), 'hock', .02, mirror=True)
    m.add(ell((.087, .024, .040), (.046, .020, .062)), 'hpaw', .02, mirror=True); m.add(cone((.086, .026, -.020), (.086, .016, -.040), .018, .010), 'hpaw', .02, mirror=True)
    for a, b in TOES: a, b = V(*a), V(*b); d = norm(b - a); m.add(cone(a, b, .0165, .0135), 'hpaw', .010, mirror=True); m.add(cone(b + d * .008, b + d * .030 + V(0, -.009, 0), .0070, .0022), 'hpaw', .004, mirror=True)
    m.eyes = [dict(c=EYE, r=.0335, look=(.60, .06, .80))]; m.head = (0, .735, .06)
    m.fur = dict(hips=.034, spine=.034, chest=.032, neck=.024, head=.014, jaw=.0, ear=.014, ear2=.014, tail=.028, tail2=.024, tail3=.022, farm=.015, fleg=.011, fpaw=.009, thigh=.034, shank=.028, hock=.016, hpaw=.0)
    m.flow = dict(hips=(0, -1, -.15), spine=(0, -1, -.1), chest=(0, -1, -.1), neck=(0, -1, -.2), head=(0, -.2, -1), jaw=(0, 0, -1), ear=(0, -.2, -1), ear2=(0, -.2, -1), tail=(0, -.7, -.8), tail2=(0, -.6, -.8), tail3=(0, -.6, -.8), farm=tuple(WD), fleg=tuple(WD), fpaw=tuple(WD), thigh=(0, -1, 0), shank=(0, -1, 0), hock=(0, -1, .1), hpaw=(0, 0, 1))
    m.furmap = lambda q, n: smooth(.034, .062, q[:, 1]) * smooth(.0025, .014, bill(q))
    m.flowmap = lambda p, n, C: C * .15
    m.bare = [(EYE, .0355, .014)]; m.gloss = [((0, .698, .230), .056, .02, .5), (EYE, .0365, .004, .3), ((.088, .015, .06), .062, .03, .28)]; m.focus = [((0, .702, .212), .105, 1.8)]
    m.meta = dict(gait=dict(bird=1, cad=5.0, reach=.080, back=.085, liftH=.056, bounce=.022, roll=13, sway=.026, yaw=15, lean=17, dashLean=17, duty=.48, flap=.34, rest=.12, fold=-.26, spread=1.28, beat=38, swing=.34, bob=.012, head=.92, tail=.8, wag=.8, sitDrop=.072, sitPitch=-9, sitFeet=.085, slide=1, slideY=.185, lidOpen=62), look=dict(dense=17, lean=.38, fuzz=1.05, pupil=.66))
    return m
def paint(kind, body, light, shade, head, mask, flip, bill_, feet, claw=(.12, .11, .12), rim=(.09, .075, .075)):
    body, light, shade, head, mask, flip, bill_, feet, claw, rim = [V(*a) for a in (body, light, shade, head, mask, flip, bill_, feet, claw, rim)]
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); w = fbm(p * 11, 3, 5) - .5; w2 = fbm(p * 30, 2, 9) - .5; loc = (q - SH) @ WR; h = np.stack([x / 1.13, .762 + (y + .034 - .762) / 1.13, .03 + (z - .03) / 1.13], 1); hx, hy, hz = h.T; wing = smooth(.036, .062, loc[:, 1] + w * .02) * smooth(.034, .024, np.abs(loc[:, 0])) * smooth(.10, .15, x + .3 * np.maximum(loc[:, 1] - .05, 0)); hd = smooth(.640, .656, hy - .10 * np.maximum(z, 0) + w * .02)
        c = mix(np.broadcast_to(body, p.shape), shade, .6 * smooth(.35, .75, fbm(p * 5, 3) + .30 * smooth(.02, -.12, z)))
        if kind == 'little':                                                    # dark coat above, white below, one clear edge along the side
            front = smooth(-.018, .018, z - .035 - .10 * smooth(.45, .60, y) + .25 * smooth(.20, .05, y) + w * .035 - .16 * np.maximum(x - .13, 0)); c = mix(c, light, front); c = mix(c, body, smooth(.030, .012, near_line(q, [(.165, .500, .02), (.182, .40, .045), (.190, .30, .040)]) + w * .02) * 0)
            face = smooth(.012, -.012, hy - .762 + .10 * np.maximum(hx - .06, 0) + w * .014 + .30 * np.maximum(.06 - hz, 0)) * smooth(-.02, .02, hz - .040 + w * .03 + .02); c = mix(c, body, hd * (1 - face)); c = mix(c, light, hd * face); c = mix(c, shade * .85, hd * (1 - face) * smooth(.80, .87, hy) * .6)
        else:
            c = mix(c, light, smooth(.0, .12, z + w * .06) * smooth(.56, .46, y) * smooth(.18, .10, x) * .85); c = mix(c, light, smooth(.10, .06, y) * .35)
            if kind == 'emperor':
                cap = smooth(.634, .652, hy + w * .020 + .14 * np.minimum(hz, .10)); fm = ln((h - V(.066, .752, .105)) * V(1.05, 1.0, .80)) + w * .014; white = smooth(.088, .078, fm) * np.maximum(smooth(.018, .030, hx + w * .008 - .30 * np.maximum(hy - .78, 0)), smooth(.752, .740, hy)); c = mix(c, head, cap); c = mix(c, mask, white * smooth(.655, .668, hy)); c = mix(c, body * .80, .25 * white * smooth(.045, .085, fm))
            else:
                c = mix(c, head, smooth(.60, .72, hy + w * .05) * .75); c = mix(c, mask, smooth(.082, .056, ln((h - V(.066, .742, .110)) * V(1, 1.1, .8)) + w * .03) * .88); c = mix(c, head * .80, smooth(.05, .02, ln((h - V(0, .765, .165)) * V(1, .8, .7)) + w * .01) * .8)
        out = smooth(-.004, .004, loc[:, 0] - .0); wc = mix(light if kind == 'little' else flip * 1.0 + .07, flip, out); edge = smooth(-.026, -.034, loc[:, 2] + w * .006) if kind == 'little' else np.zeros(len(p)); wc = mix(wc, light, edge * .9); wc = wc * (1 + .12 * w2)[:, None]; c = mix(c, wc, wing)
        b = mix(np.broadcast_to(bill_, p.shape), bill_ * .72, smooth(.3, .7, fbm(p * 16, 3, 3))); b = mix(b, bill_ * 1.5 + .05, .5 * smooth(.012, .004, np.abs(hy - .7315 + .10 * (hz - .19))) * smooth(.232, .20, hz) * (kind != 'little')); b = mix(b, bill_ * .35, smooth(.0050, .0016, near_line(q, m.line(GAPE))) * .85); c = mix(c, b, smooth(.0045, .0018, bill(q)))
        ft = smooth(.056, .044, y + w * .010); g = mix(np.broadcast_to(feet, p.shape), feet * .72, smooth(.3, .7, fbm(p * 24, 2, 4)) * .6); cl = np.minimum.reduce([ln(q - (V(*b_) + norm(V(*b_) - V(*a_)) * .024 + V(0, -.006, 0))) for a_, b_ in TOES]); g = mix(g, claw, smooth(.016, .0105, cl)); c = mix(c, g, ft)
        return mix(c, rim, smooth(.0405, .0340, ln(q - V(*EYE))) * .92)
    return f
LOOKS = {
    'a': dict(zh='帝企鹅宝宝', en='Emperor', color=paint('emperor', (.690, .705, .735), (.865, .870, .880), (.560, .575, .615), (.115, .110, .125), (.970, .968, .960), (.385, .395, .435), (.150, .140, .150), (.185, .175, .190)), iris=(.060, .034, .020), lid=(.80, .80, .79)),
    'b': dict(zh='王企鹅宝宝', en='King', color=paint('king', (.480, .375, .285), (.760, .660, .540), (.370, .280, .205), (.300, .220, .165), (.780, .680, .560), (.345, .262, .200), (.215, .165, .140), (.260, .215, .205)), iris=(.075, .038, .016), lid=(.17, .10, .055)),
    'c': dict(zh='小蓝企鹅', en='Little blue', color=paint('little', (.240, .340, .500), (.970, .970, .965), (.180, .255, .400), (.200, .290, .440), (.970, .970, .965), (.215, .315, .475), (.215, .225, .260), (.930, .660, .620), claw=(.30, .22, .22)), iris=(.075, .060, .050), lid=(.055, .10, .21)),
}
