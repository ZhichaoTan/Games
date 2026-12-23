"""Duckling. A ball of down on two orange legs: big round head, flat rounded bill, stubs for wings, webbed feet, a dot of a tail. Runs on the hind legs (meta gait bird=1), the front leg bones are the wings."""
from sdfkit import *
EYE = (.1130, .7740, .2010); GAPE = [(0.07, 0.727, 0.218), (0.069, 0.716, 0.236), (0.067, 0.705, 0.256), (0.069, 0.702, 0.285), (0.069, 0.702, 0.318), (0.06, 0.703, 0.348), (0.038, 0.7045, 0.37), (0.018, 0.705, 0.38), (0, 0.705, 0.383)]
NOS = (.0200, .7440, .2860); WEB = .013
TOES = [((.082, .030, -.010), (.066, .014, .118)), ((.086, .030, -.010), (.107, .014, .136)), ((.090, .030, -.012), (.150, .014, .100))]
# the wing is modelled half open (OPEN radians), so that the skin of the side does not stick to it; the gait folds it back (fold)
OPEN = .80; SH = V(.146, .482, .032); WD = norm((.70 * np.sin(OPEN), -.70 * np.cos(OPEN), -.66)); WN = norm((np.cos(OPEN), np.sin(OPEN), 0)); WN = norm(WN - WD * float(WN @ WD)); WC = np.cross(WD, WN); WR = np.stack([WN, WD, WC], 1).astype(F)
def wat(u, c=0., n=0.): return tuple(float(a) for a in SH + WD * u + WC * c + WN * n)
def foot():
    """three toes with a skin between them: a thin fan"""
    a = np.array([[.080, -.014], [.066, .124], [.107, .142], [.154, .104], [.094, -.018]], F); c = a.mean(0)
    def f(p):
        q = p[..., [0, 2]]; d = np.full(p.shape[:-1], -9., F)
        for i in range(len(a)):
            u, v = a[i], a[(i + 1) % len(a)]; e = v - u; n = np.array([e[1], -e[0]], F); n = n / np.linalg.norm(n); n = n * np.sign((u - c) @ n); x = (q - u) @ n
            if i in (1, 2): m = (u + v) / 2; x = np.maximum(x, .020 - ln(q - (m + n * .010)))                       # the skin is hollow between the toes
            d = np.maximum(d, x)
        top = .013 + .014 * smooth(.09, -.01, p[..., 2]); h = np.maximum(p[..., 1] - top, .003 - p[..., 1]); o = np.stack([np.maximum(d, 0), np.maximum(h, 0)], -1); return ln(o) + np.minimum(np.maximum(d, h), 0) - .003
    f.box = (V(.05, 0, -.03), V(.17, .05, .15)); return f
def bill_up(p):
    """a broad spatula: high at the forehead, then flat, round at the end, its edge turned up into a smile at the cheek"""
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; t = np.clip((z - .215) / .165, 0, 1); w = .055 + .015 * smooth(.20, .72, t); bot = .7010 + .020 * smooth(.30, .0, t) + .004 * smooth(.6, 1, t); top = .782 - .062 * smooth(-.05, .62, t) + .003 * smooth(.7, 1, t)
    r = np.clip((z - .316) / .066, 0, 1); w = w * np.sqrt(np.maximum(1 - r ** 2.2, .0009)); hh = (top - bot) * (1 - .45 * r ** 3); k = np.sqrt((x / w) ** 2.7 + (np.maximum(y - bot, 0) / hh) ** 2 + 1e-9)
    return smax(np.maximum((k - 1) * np.minimum(w, hh) * .7, np.maximum(z - .384, .17 - z)), bot - y, .010)
bill_up.box = (V(-.08, .69, .17), V(.08, .79, .40))
_lo = ell((0, .6975, .285), (.060, .0135, .082), rot(rx=-3))
def bill_lo(p): return _lo(p)
bill_lo.box = _lo.box
def BILLROOT(q, e):
    """1 on the bill, 0 on the down"""
    return smooth(.0015 + e, .0015, np.minimum(bill_up(q), bill_lo(q)) - .0015) * smooth(.205, .212, q[:, 2])
def model():
    m = Model('duckling')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .285, -.055)); m.bone('spine', 'hips', (0, .350, -.045)); m.bone('chest', 'spine', (0, .420, .000))
    m.bone('neck', 'chest', (0, .535, .050)); m.bone('head', 'neck', (0, .655, .075)); m.bone('jaw', 'head', (0, .705, .200)); m.bone('ear', 'head', (.030, .900, .050), mirror=True); m.bone('ear2', 'ear', (.032, .915, .045), mirror=True)
    m.bone('tail', 'hips', (0, .395, -.245)); m.bone('tail2', 'tail', (0, .425, -.290)); m.bone('tail3', 'tail2', (0, .455, -.325))
    m.bone('farm', 'chest', tuple(SH), mirror=True); m.bone('fleg', 'farm', wat(.085), mirror=True); m.bone('fpaw', 'fleg', wat(.150), mirror=True)
    m.bone('thigh', 'hips', (.082, .285, -.040), mirror=True); m.bone('shank', 'thigh', (.088, .205, .015), mirror=True); m.bone('hock', 'shank', (.088, .118, -.048), mirror=True); m.bone('hpaw', 'hock', (.086, .034, -.012), mirror=True)
    m.add(ell((0, .345, -.075), (.172, .150, .200), rot(rx=-14)), 'hips', 0); m.add(ell((0, .375, -.020), (.172, .158, .175)), 'spine', .08); m.add(ell((0, .410, .050), (.158, .158, .140)), 'chest', .10)
    m.add(cone((0, .47, .045), (0, .665, .078), .126, .104), 'neck', .09)
    m.add(ell((0, .754, .085), (.172, .160, .164)), 'head', .06); m.add(ell((.076, .716, .108), (.098, .090, .100)), 'head', .05, mirror=True); m.add(ell((0, .826, .078), (.126, .086, .122)), 'head', .05)
    m.add(bill_up, 'head', .010); m.add(ell((0, .7030, .3680), (.018, .0075, .015)), 'head', .008); m.add(bill_lo, 'jaw', .004)
    m.cut(chain(GAPE, [.0024] * len(GAPE)), .005, mirror=True); m.cut(ell(NOS, (.0045, .0060, .0100), rot(rx=22)), .004, mirror=True)
    m.cut(ball((EYE[0] + .004, EYE[1], EYE[2] + .004), .0340), .014, mirror=True)
    m.add(ell((0, .398, -.245), (.062, .046, .062), rot(rx=28)), 'tail', .05); m.add(cone((0, .415, -.275), (0, .452, -.325), .036, .018), 'tail2', .03); m.add(ball((0, .458, -.332), .015), 'tail3', .02)
    # stubs: folded back along the side
    m.add(cone(tuple(SH), wat(.050), .036, .030), 'farm', .040, mirror=True); m.add(ell(wat(.070), (.019, .062, .052), WR), 'farm', .022, mirror=True); m.add(ell(wat(.125, .004), (.017, .060, .048), WR), 'fleg', .016, mirror=True); m.add(ell(wat(.175, .010), (.013, .046, .034), WR), 'fpaw', .014, mirror=True)
    m.add(ell((.082, .255, -.030), (.074, .078, .092)), 'thigh', .06, mirror=True); m.add(cone((.086, .215, .005), (.088, .148, -.032), .050, .024), 'shank', .035, mirror=True)
    m.add(cone((.088, .135, -.040), (.088, .110, -.046), .0165, .0195), 'shank', .012, mirror=True); m.add(cone((.088, .112, -.046), (.086, .036, -.012), .0180, .0150), 'hock', .012, mirror=True)
    m.add(foot(), 'hpaw', .014, mirror=True)
    for a, b in TOES: m.add(cone(a, b, .0135, .0085), 'hpaw', .007, mirror=True); m.add(cone(b, (b[0] + (b[0] - a[0]) * .10, .009, b[2] + .012), .0065, .003), 'hpaw', .004, mirror=True)
    m.add(cone((.088, .030, -.022), (.084, .016, -.052), .011, .006), 'hpaw', .012, mirror=True)
    m.eyes = [dict(c=EYE, r=.0335, look=(.66, .06, .75))]; m.head = (0, .76, .10)
    m.fur = dict(hips=.030, spine=.028, chest=.028, neck=.024, head=.019, jaw=.0, ear=.03, ear2=.03, tail=.034, tail2=.038, tail3=.040, farm=.022, fleg=.022, fpaw=.022, thigh=.030, shank=.022, hock=.0, hpaw=.0)
    m.flow = dict(hips=(0, -.15, -1), spine=(0, -.35, -.9), chest=(0, -.8, -.5), neck=(0, -1, -.3), head=(0, .1, -1), jaw=(0, 0, -1), ear=(0, .6, -1), ear2=(0, .6, -1), tail=(0, .5, -1), tail2=(0, .7, -1), tail3=(0, .8, -1), farm=(0, -.7, -.7), fleg=(0, -.7, -.8), fpaw=(0, -.6, -.8), thigh=(0, -1, -.2), shank=(0, -1, -.1), hock=(0, -1, 0), hpaw=(0, 0, 1))
    m.furmap = lambda q, n: (1 + .55 * smooth(.075, .02, ln((q - V(0, .905, .055)) * V(1.2, 1, .8)))) * smooth(.135, .165, q[:, 1]) * np.maximum(1 - BILLROOT(q, .012), .0)
    def flow(p, n, C): return C * .15
    m.flowmap = flow
    m.bare = [(EYE, .0355, .014)]; m.gloss = [((0, .72, .33), .075, .03, .42), (EYE, .036, .004, .3), ((.10, .02, .05), .09, .03, .30)]; m.focus = [((0, .715, .315), .115, 1.7)]; m.thin = dict(hpaw=.35)
    m.meta = dict(gait=dict(bird=1, cad=4.7, reach=.105, back=.115, liftH=.075, bounce=.030, roll=11, sway=.024, yaw=11, lean=19, dashLean=13, duty=.46, flap=.55, rest=.10, fold=-.80, spread=1.62, beat=44, bob=.020, head=.9, tail=1.3, wag=.9, sitDrop=.158, sitPitch=-6, lidOpen=62), look=dict(dense=17, lean=.40, fuzz=1.05, pupil=.66))
    return m
def paint(down, light, shade, cap=None, stripe=None, bill=(.955, .560, .130), billd=(.80, .40, .10), feet=(.950, .520, .120), web=(.90, .43, .09), nail=(.60, .36, .20), wingbar=None):
    down, light, shade, bill, billd, feet, web, nail = [V(*a) for a in (down, light, shade, bill, billd, feet, web, nail)]
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); w = fbm(p * 11, 3, 5) - .5; w2 = fbm(p * 34, 2, 9) - .5
        c = mix(np.broadcast_to(down, p.shape), shade, .55 * smooth(.35, .75, fbm(p * 5, 3) + .15 * n[:, 1])); c = mix(c, light, smooth(.10, -.55, n[:, 1] - .9 * n[:, 2] * (y < .60) * (z > 0) + w * .5) * .9); c = mix(c, light, smooth(.11, .04, ln(q - V(.075, .710, .165)) + w * .05) * .75)
        if cap is not None:
            C1 = V(*cap); back = smooth(-.15, .30, n[:, 1] - .55 * smooth(-.05, .10, z) + w * .7 + .35 * smooth(-.05, -.20, z)) * smooth(.24, .34, y + w * .05) * smooth(.215, .195, x); body = np.clip(back, 0, 1) * (y < .60) + 0
            loc = (q - SH) @ WR; wing = smooth(.062, .045, ln((q - V(*wat(.125))) @ WR * V(1, .52, .95)) + w * .012) * smooth(.035, .070, loc[:, 1] + w * .03); body = np.maximum(body, wing)
            nape = smooth(.030, -.030, z - .02 + .22 * np.maximum(x - .02, 0) + w * .07 - .30 * np.maximum(y - .72, 0)) * smooth(.45, .55, y); crown = smooth(.815, .850, y + w * .035 + .25 * np.maximum(z - .16, 0) - .10 * np.maximum(.06 - z, 0) * 1.6); top = np.clip(np.maximum(nape, crown), 0, 1)
            c = mix(c, C1 * (1 + .25 * w2)[:, None], np.maximum(body, top)); spot = np.minimum(ln((q - V(.125, .505, -.075)) * V(1, 1.2, .8)), ln((q - V(.120, .420, -.225)) * V(1, 1.2, .9))); c = mix(c, light, smooth(.045, .022, spot + w * .02) * .92)
            if wingbar: c = mix(c, light, smooth(.018, .006, near_line(q, [wat(.110, .042, .02), wat(.185, .028, .015)]) + w * .008) * .85)
            E = [(.050, .782, .250), (.080, .7800, .235), (.113, .7770, .205), (.155, .775, .140), (.175, .768, .070), (.160, .757, .000)]; c = mix(c, V(*stripe), smooth(.0165, .0075, near_line(q, m.line(E)) + w * .010) * (y > .7))
        onb = BILLROOT(q, .0035); b = mix(np.broadcast_to(bill, p.shape), billd, smooth(.45, .8, fbm(p * 13, 3, 3) + .25 * smooth(.30, .21, z))); b = mix(b, bill * .5 + V(.5, .42, .30), .30 * smooth(.335, .375, z)); b = mix(b, nail, .75 * smooth(.022, .012, ln((q - V(0, .711, .372)) * V(1, .8, .9)))); b = mix(b, billd * .35, smooth(.0060, .0020, near_line(q, m.line(GAPE))) * .85); b = mix(b, billd * .22, smooth(.0085, .0050, ln((q - V(*NOS)) * V(1.3, 1, .75)))); c = mix(c, b, onb)
        ft = smooth(.150, .138, y + w * .012); g = mix(np.broadcast_to(feet, p.shape), web, smooth(.055, .035, y) * smooth(.006, .013, np.minimum.reduce([near_line(q, t) for t in TOES]) - .006)); ring = .5 + .5 * np.sin(y * 420); g = mix(g, web, .35 * ring * smooth(.045, .06, y)); g = mix(g, web * .8, smooth(.45, .8, fbm(p * 22, 2, 4)) * .35); g = mix(g, nail, smooth(.016, .008, np.minimum.reduce([ln(q - V(b_[0] + (b_[0] - a_[0]) * .10, .009, b_[2] + .012)) for a_, b_ in TOES]))); c = mix(c, g, ft)
        return mix(c, V(.10, .075, .06), smooth(.0410, .0340, ln(q - V(*EYE))) * .92)
    return f
LOOKS = {
    'a': dict(zh='小黄鸭', en='Yellow', color=paint((.985, .850, .330), (.990, .915, .560), (.955, .765, .210)), iris=(.075, .035, .014), lid=(.80, .52, .09)),
    'b': dict(zh='绿头鸭', en='Mallard', color=paint((.960, .840, .430), (.975, .890, .560), (.930, .770, .330), cap=(.340, .235, .150), stripe=(.22, .15, .10), bill=(.560, .440, .330), billd=(.40, .30, .23), feet=(.66, .47, .27), web=(.52, .36, .20), nail=(.74, .56, .42), wingbar=True), iris=(.075, .035, .014), lid=(.55, .36, .09)),
    'c': dict(zh='灰白鸭', en='Silver', color=paint((.880, .880, .875), (.970, .968, .955), (.760, .765, .775), cap=(.560, .575, .600), stripe=(.44, .45, .48), bill=(.965, .640, .300), billd=(.86, .47, .20)), iris=(.060, .040, .028), lid=(.66, .66, .65)),
}
