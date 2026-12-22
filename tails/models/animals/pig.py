"""Piglet. Bare pink skin with a fine fuzz, a flat snout, ears that catch the light, a corkscrew tail."""
from sdfkit import *
EYE = (.1190, .6820, .5905); SNOUT = (0, .586, .745)
SMILE = [(0, .5190, .742), (.026, .5150, .738), (.054, .5170, .712), (.080, .5270, .668), (.101, .5430, .618), (.114, .5620, .580)]
def model():
    m = Model('pig')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .465, -.225)); m.bone('spine', 'hips', (0, .495, -.03)); m.bone('chest', 'spine', (0, .485, .17))
    m.bone('neck', 'chest', (0, .54, .28)); m.bone('head', 'neck', (0, .60, .40)); m.bone('jaw', 'head', (0, .515, .52))
    m.bone('ear', 'head', (.118, .765, .425), mirror=True); m.bone('ear2', 'ear', (.182, .865, .47), mirror=True)
    m.bone('tail', 'hips', (0, .56, -.445)); m.bone('tail2', 'tail', (.03, .60, -.50)); m.bone('tail3', 'tail2', (-.01, .60, -.555))
    m.bone('farm', 'chest', (.122, .40, .20), mirror=True); m.bone('fleg', 'farm', (.128, .235, .19), mirror=True); m.bone('fpaw', 'fleg', (.128, .085, .205), mirror=True)
    m.bone('thigh', 'hips', (.122, .42, -.245), mirror=True); m.bone('shank', 'thigh', (.137, .27, -.23), mirror=True); m.bone('hock', 'shank', (.137, .165, -.30), mirror=True); m.bone('hpaw', 'hock', (.137, .06, -.275), mirror=True)
    # body: a round barrel with full hams
    m.add(ell((0, .487, -.20), (.224, .234, .255)), 'hips', 0)
    m.add(ell((0, .470, .00), (.232, .234, .270)), 'spine', .12)
    m.add(ell((0, .478, .17), (.205, .220, .205)), 'chest', .12)
    m.add(ell((.088, .467, -.315), (.137, .165, .145)), 'hips', .08, mirror=True)
    m.add(ell((.085, .43, .19), (.10, .15, .125)), 'chest', .08, mirror=True)
    m.add(cone((0, .52, .20), (0, .590, .40), .188, .172), 'neck', .10)
    # head: big and round, full cheeks, a short tapering muzzle
    m.add(ell((0, .645, .455), (.186, .178, .180)), 'head', .08)
    m.add(ell((.086, .572, .480), (.122, .112, .132)), 'head', .06, mirror=True)
    m.add(ell((0, .725, .470), (.142, .092, .125)), 'head', .06)
    m.add(cone((0, .606, .54), (0, .580, .712), .124, .076), 'head', .07)
    m.add(cone((0, .524, .52), (0, .515, .672), .090, .052), 'jaw', .045)
    for i, (z, r) in enumerate(((.655, .086), (.690, .0825))): m.add(disc((0, .604 - .012 * i, z), (0, .13, 1), r, .004, .004, sx=1.0), 'head', .022)       # soft wrinkles behind the snout
    m.add(disc((0, .586, .735), (0, .08, 1), .0715, .025, .017, sx=1.18), 'head', .020)
    m.cut(ell((.0290, .589, .7655), (.0115, .0185, .0125), rot(0, 0, -14)), .010, mirror=True)
    m.cut(chain(SMILE, [.0032, .0032, .0032, .0030, .0022, .0008]), .012, mirror=True)
    m.cut(ball((EYE[0] + .002, EYE[1], EYE[2] + .004), .0325), .022, mirror=True)
    # ears: wide leaves, tips falling a little forward
    ep = lambda u: np.clip(1.06 * (1 - u) ** .60 * (.62 + .52 * np.sqrt(np.clip(u * 3.2, 0, 1))), 0, 1.2)
    m.add(leaf((.108, .752, .425), (.240, .950, .505), (.84, -.48, .22), .088, .0150, cup=-.34, bend=.20, prof=ep), 'ear', .036, mirror=True)
    m.add(ell((.215, .914, .495), (.03, .03, .012)), 'ear2', .02, mirror=True)
    t = np.linspace(0, 1, 26); R = .037 * smooth(0, .25, t) * (1 - .35 * t); A = t * np.pi * 3.1
    pts = np.stack([np.sin(A) * R, .555 + .05 * t + (1 - np.cos(A)) * R * .95, -.440 - .135 * t], 1); q = list(map(tuple, pts)); r = list(.0190 * (1 - .52 * t))
    m.add(chain(q[:9], r[:9]), 'tail', .02); m.add(chain(q[8:17], r[8:17]), 'tail2', .0); m.add(chain(q[16:], r[16:]), 'tail3', .0)
    # legs and trotters
    m.add(cone((.116, .40, .195), (.126, .24, .19), .088, .059), 'farm', .06, mirror=True)
    m.add(cone((.126, .24, .19), (.128, .10, .202), .055, .041), 'fleg', .03, mirror=True)
    m.add(cone((.128, .10, .202), (.128, .06, .212), .042, .044), 'fpaw', .02, mirror=True)
    m.add(ell((.113, .40, -.26), (.098, .15, .135)), 'thigh', .07, mirror=True)
    m.add(cone((.132, .30, -.245), (.135, .175, -.290), .075, .047), 'shank', .05, mirror=True)
    m.add(cone((.135, .175, -.290), (.137, .09, -.277), .045, .040), 'hock', .03, mirror=True)
    m.add(cone((.137, .09, -.277), (.137, .06, -.267), .041, .043), 'hpaw', .02, mirror=True)
    for z, b in ((.216, 'fpaw'), (-.263, 'hpaw')):
        m.add(cone((.115, .040, z), (.112, .022, z + .018), .031, .032), b, .008, mirror=True); m.add(cone((.148, .040, z), (.151, .022, z + .018), .031, .032), b, .004, mirror=True)
    m.eyes = [dict(c=EYE, r=.0315, look=(.56, .10, .82))]; m.head = (0, .64, .54); m.focus = [(SNOUT, .13, 1.8)]
    m.fur = dict(hips=.010, spine=.010, chest=.010, neck=.010, head=.008, jaw=.007, ear=.009, ear2=.008, tail=.005, tail2=.005, tail3=.005, farm=.009, fleg=.008, fpaw=.005, thigh=.009, shank=.008, hock=.007, hpaw=.005)
    m.flow = dict(hips=(0, -.3, -1), spine=(0, -.3, -1), chest=(0, -.5, -.9), neck=(0, -.5, -.9), head=(0, .3, -1), jaw=(0, -.3, -1), ear=(.5, 1, .1), ear2=(.5, 1, .2), farm=(0, -1, -.2), fleg=(0, -1, 0), thigh=(0, -1, -.3), shank=(0, -1, -.3), hock=(0, -1, 0))
    m.bare = [((0, .586, .765), .078, .022), (EYE, .034, .014), (SMILE, .003, .010, .2), ((.13, .02, .22), .035, .03), ((.137, .02, -.255), .035, .03)]
    m.gloss = [((0, .586, .765), .066, .02, .45), ((.13, .02, .225), .045, .02, .5), ((.137, .02, -.25), .045, .02, .5)]; m.thin = dict(ear=.9, ear2=1.0)
    m.meta = dict(gait=dict(cad=3.7, reach=.235, back=.25, bounce=.046, pitch=7, flex=10, flop=1.0, roll=4.5, lead=.12, tail=1.2, lidOpen=62, crouch=.01), look=dict(dense=9, lean=.7, pupil=.62, plush=.22, fuzz=.9, shellK=.5))
    return m
def paint(skin, deep, pale, ear, hoof=(.40, .29, .27), patch=None, nose=None, line=None):
    skin, deep, pale, ear, hoof = [V(*a) for a in (skin, deep, pale, ear, hoof)]
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1)
        c = mix(np.broadcast_to(skin, p.shape), pale, np.clip(smooth(.52, .26, y) * .6 + .35 * smooth(-.2, .8, -n[:, 1]), 0, 1)); c = c * (1 + (fbm(p * 7, 3) - .5) * .08)[:, None]
        c = mix(c, deep, .34 * smooth(.10, .03, ln((q - V(.118, .590, .565)) * V(.8, 1.1, 1))))                              # warm cheeks
        if patch is not None: c = patch(p, n, c)
        nd = V(*nose) if nose is not None else deep; c = mix(c, nd, smooth(.675, .728, z) * smooth(.130, .080, ln(p[:, :2] - V(0, .586))) * .85)
        d = ln((q - V(.0290, .589, .762)) * V(1, .72, .7)); c = mix(c, nd * .30, smooth(.0205, .0110, d))
        inner = smooth(-.1, .5, n[:, 2] + .35 * n[:, 0] * np.sign(p[:, 0]) * -1) * smooth(.775, .83, y) * smooth(.10, .135, x); c = mix(c, ear, inner * .75)
        c = mix(c, nd * .55, smooth(.052, .033, ln(q - V(*EYE))) * .60); c = mix(c, V(*line) if line else nd * .42, smooth(.0070, .0025, near_line(q, m.line(SMILE))) * .85)
        return mix(c, hoof, smooth(.054, .040, y) * .9)
    return f
def saddle(p, n, c):                                                                                                         # the black-ended pig of Jinhua: dark head and rump, white middle
    w = (fbm(p * 6, 3, 5) - .5) * .10; k = np.maximum(smooth(.27, .33, p[:, 2] + w), smooth(-.23, -.29, p[:, 2] + w) * smooth(.24, .32, p[:, 1])); k = k * (1 - smooth(.034, .014, np.abs(p[:, 0]) + w * .3) * smooth(.40, .5, p[:, 2]) * smooth(.60, .66, p[:, 1]) * .92)
    return mix(c, V(.20, .165, .17), k * .96)
def spots(p, n, c):
    d = np.full(len(p), 9., F)
    for a in [(.19, .60, -.20, .10), (-.16, .66, .02, .085), (.20, .42, .06, .07), (-.21, .50, -.24, .09), (.06, .72, -.08, .06), (.10, .80, .42, .075), (-.13, .62, .56, .055), (-.10, .40, .30, .06), (.12, .30, -.30, .05), (-.20, .88, .47, .06)]: d = np.minimum(d, ln(p - V(*a[:3])) - a[3])
    return mix(c, V(.20, .15, .14), smooth(.012, -.012, d + (fbm(p * 14, 3, 3) - .5) * .06) * .94)
LOOKS = {
    'a': dict(zh='粉粉', en='Pink', color=paint((.945, .700, .650), (.890, .500, .480), (.975, .815, .770), (.915, .530, .505)), iris=(.075, .036, .018), lid=(.60, .28, .24)),
    'b': dict(zh='两头乌', en='Two-tone', color=paint((.960, .870, .840), (.86, .56, .53), (.985, .925, .905), (.44, .29, .29), (.27, .22, .21), saddle, (.66, .43, .42), (.05, .035, .035)), iris=(.075, .036, .018), lid=(.035, .027, .028)),
    'c': dict(zh='姜饼', en='Ginger', color=paint((.870, .600, .385), (.810, .460, .365), (.940, .740, .560), (.82, .48, .38), (.27, .20, .18), spots, (.78, .45, .39)), iris=(.075, .036, .018), lid=(.40, .18, .085)),
}
