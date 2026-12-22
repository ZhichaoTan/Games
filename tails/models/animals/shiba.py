"""Shiba puppy. Plush coat, white cheeks and belly, pointed ears, the tail curled over the back."""
from sdfkit import *
EYE = (.0725, .8085, .4570); NOSE = (0, .7765, .5610); PHIL = [(0, .7600, .5700), (0, .7370, .5620)]; LIPS = [(0, .7370, .5620), (.014, .7270, .5520), (.030, .7265, .5300), (.046, .7340, .5000), (.060, .7470, .4680), (.066, .7560, .4500)]
def model():
    m = Model('shiba')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .45, -.21)); m.bone('spine', 'hips', (0, .475, -.03)); m.bone('chest', 'spine', (0, .475, .14))
    m.bone('neck', 'chest', (0, .57, .225)); m.bone('head', 'neck', (0, .715, .305)); m.bone('jaw', 'head', (0, .712, .40))
    m.bone('ear', 'head', (.092, .892, .315), mirror=True); m.bone('ear2', 'ear', (.113, .955, .33), mirror=True)
    m.bone('tail', 'hips', (0, .535, -.33)); m.bone('tail2', 'tail', (0, .655, -.395)); m.bone('tail3', 'tail2', (.015, .73, -.335))
    m.bone('farm', 'chest', (.092, .395, .16), mirror=True); m.bone('fleg', 'farm', (.098, .245, .115), mirror=True); m.bone('fpaw', 'fleg', (.098, .080, .145), mirror=True)
    m.bone('thigh', 'hips', (.088, .415, -.225), mirror=True); m.bone('shank', 'thigh', (.10, .26, -.155), mirror=True); m.bone('hock', 'shank', (.10, .150, -.270), mirror=True); m.bone('hpaw', 'hock', (.10, .055, -.247), mirror=True)
    m.add(ell((0, .458, -.20), (.142, .150, .160)), 'hips', 0); m.add(ell((0, .455, -.04), (.140, .145, .20)), 'spine', .10); m.add(ell((0, .455, .13), (.144, .168, .15)), 'chest', .10)
    m.add(ell((0, .490, .215), (.115, .135, .10)), 'chest', .08); m.add(cone((0, .53, .17), (0, .695, .285), .137, .124), 'neck', .09)
    # head: round skull, full cheeks, a short muzzle
    m.add(ell((0, .800, .330), (.153, .140, .138)), 'head', .06); m.add(ell((.073, .762, .358), (.090, .086, .092)), 'head', .05, mirror=True); m.add(ell((0, .850, .380), (.097, .060, .080)), 'head', .05)
    m.add(cone((0, .764, .415), (0, .752, .522), .077, .050), 'head', .045); m.add(ell((.024, .742, .518), (.032, .028, .034)), 'head', .02, mirror=True); m.add(cone((0, .714, .405), (0, .711, .502), .052, .031), 'jaw', .03)
    m.add(ell(NOSE, (.0265, .0195, .0185)), 'head', .008); m.cut(chain(LIPS, [.003, .0035, .0035, .004, .004, .002]), .009, mirror=True)
    m.cut(ball((EYE[0] + .001, EYE[1], EYE[2] + .005), .0270), .018, mirror=True); m.add(chain([(.050, .8385, .474), (.074, .8450, .469), (.097, .8350, .451)], [.006, .008, .006]), 'head', .024, mirror=True)
    ep = lambda u: np.clip(1.0 * (1 - u) ** .80 + .08 * np.sin(np.pi * np.clip(u, 0, 1)), 0, 1.2)
    m.add(leaf((.092, .876, .312), (.124, 1.015, .338), (.92, -.22, .10), .064, .0175, cup=-.32, bend=.08, prof=ep), 'ear', .032, mirror=True); m.add(ell((.116, .975, .332), (.022, .022, .010)), 'ear2', .02, mirror=True)
    m.add(chain([(0, .525, -.315), (0, .592, -.385)], [.050, .053], .03), 'tail', .035); m.add(chain([(0, .592, -.385), (.004, .668, -.405), (.012, .728, -.365)], [.053, .057, .057], .03), 'tail2', .03); m.add(chain([(.012, .728, -.365), (.020, .742, -.290), (.026, .710, -.235)], [.057, .049, .026], .03), 'tail3', .03)
    m.add(cone((.082, .415, .155), (.095, .255, .125), .081, .053), 'farm', .05, mirror=True); m.add(cone((.095, .255, .125), (.098, .10, .145), .049, .039), 'fleg', .03, mirror=True); m.add(ell((.099, .046, .172), (.049, .040, .060)), 'fpaw', .03, mirror=True)
    m.add(ell((.084, .385, -.205), (.080, .140, .112)), 'thigh', .06, mirror=True); m.add(cone((.095, .29, -.175), (.100, .160, -.260), .065, .039), 'shank', .045, mirror=True); m.add(cone((.100, .160, -.260), (.100, .07, -.247), .037, .035), 'hock', .025, mirror=True); m.add(ell((.101, .043, -.217), (.048, .039, .062)), 'hpaw', .03, mirror=True)
    for z in (.228, -.159):
        for dx in (-.018, .003, .024): m.cut(cone((.0985 + dx, .056, z - .012), (.0985 + dx, .012, z + .006), .0032, .0032), .010, mirror=True)
    m.eyes = [dict(c=EYE, r=.0268, look=(.38, .06, .92))]; m.head = (0, .79, .40)
    m.fur = dict(hips=.044, spine=.038, chest=.044, neck=.052, head=.024, jaw=.016, ear=.013, ear2=.011, tail=.056, tail2=.064, tail3=.066, farm=.032, fleg=.017, fpaw=.012, thigh=.042, shank=.024, hock=.015, hpaw=.012)
    m.flow = dict(hips=(0, -.35, -1), spine=(0, -.30, -1), chest=(0, -.55, -.8), neck=(0, -.75, -.6), head=(0, .25, -1), jaw=(0, -.4, -1), ear=(.2, 1, 0), ear2=(.2, 1, 0), tail=(0, .75, -.6), tail2=(0, 1, .25), tail3=(.1, .1, 1), farm=(0, -1, -.35), fleg=(0, -1, -.15), fpaw=(0, -.5, .8), thigh=(0, -.9, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.4, .8))
    m.furmap = lambda q, n: 1 + .75 * smooth(.09, .03, ln((q - V(.135, .745, .345)) * V(.8, 1, 1)) - .01) + .35 * smooth(.10, .02, ln(q - V(0, .46, .29))) - .55 * smooth(.12, .06, ln((q - V(0, .755, .50)) * V(1, 1, .8)))
    m.bare = [(NOSE, .0265, .010), (EYE, .0290, .016), (LIPS, .003, .010, .15), (PHIL, .003, .008, .15)]; m.gloss = [(NOSE, .026, .006, 1.0)]; m.focus = [((0, .748, .535), .105, 2.0)]; m.thin = dict(ear=.5, ear2=.7)
    m.meta = dict(gait=dict(cad=3.3, reach=.27, back=.28, bounce=.055, pitch=8, flex=13, tailUp=0, lidOpen=60), look=dict(dense=9.5, lean=.75, pupil=.62))
    return m
def paint(top, shade, under, points, brow, inner=(.93, .72, .63), dark=(.075, .058, .055)):
    top, shade, under, points, brow, inner, dark = [V(*a) for a in (top, shade, under, points, brow, inner, dark)]
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); w = fbm(p * 9, 3, 2) - .5; side = np.sqrt(np.maximum((z + .335) ** 2 + (y - .650) ** 2, 1e-9)); on_tail = smooth(-.255, -.285, z) * smooth(.555, .60, y) + smooth(.62, .66, y) * smooth(-.15, -.19, z)
        c = mix(np.broadcast_to(top, p.shape), shade, smooth(.35, .80, fbm(p * 6, 3) + .35 * np.clip(n[:, 1], 0, 1) * (y < .68)))
        c = mix(under, c, smooth(.345, .425, y + w * .06 - .05 * smooth(.05, .25, z))); c = mix(c, under, smooth(.19, .265, z + w * .05) * smooth(.665, .55, y) * smooth(.150, .085, x))
        c = mix(c, points, smooth(.215, .125, y + w * .06)); c = mix(c, under, smooth(.030, .0, ln((q - V(.098, .742, .425)) * V(.85, 1.1, .75)) - .055 + w * .03) * (y > .58)); c = mix(c, under, smooth(.115, .075, ln((q - V(0, .735, .50)) * V(1, 1.05, .8))) * (y > .6)); c = mix(c, under, smooth(.735, .685, y + w * .03) * smooth(.215, .29, z) * (y > .54))
        c = mix(c, brow, smooth(.021, .010, ln((q - V(.049, .856, .449)) * V(1, 1.3, .5))) * .92); c = mix(c, inner, smooth(.895, .925, y) * smooth(.15, .6, n[:, 2]) * smooth(.042, .018, np.abs(x - .107)) * .8)
        c = mix(c, under, np.clip(on_tail, 0, 1) * smooth(.070, .040, side + w * .02) * .95)
        c = mix(c, dark, smooth(.0300, .0245, ln((q - V(*NOSE)) * V(1, 1.18, 1.2)))); c = mix(c, dark, smooth(.0355, .0265, ln(q - V(*EYE))) * .92); c = mix(c, V(.14, .09, .08), smooth(.0062, .0022, near_line(q, m.line(LIPS))) * .92); return mix(c, V(.14, .09, .08), smooth(.0042, .0016, near_line(q, m.line(PHIL))) * .8)
    return f
LOOKS = {
    'a': dict(zh='赤柴', en='Red', color=paint((.845, .535, .270), (.745, .425, .190), (.985, .955, .905), (.975, .915, .820), (.975, .900, .780)), iris=(.095, .042, .016), lid=(.45, .20, .07)),
    'b': dict(zh='黑柴', en='Black & tan', color=paint((.135, .118, .120), (.090, .078, .082), (.970, .930, .870), (.835, .600, .380), (.900, .680, .440), (.62, .45, .40)), iris=(.095, .042, .016), lid=(.020, .016, .016)),
    'c': dict(zh='奶油柴', en='Cream', color=paint((.960, .880, .750), (.925, .820, .660), (.992, .972, .935), (.985, .950, .890), (.99, .96, .91)), iris=(.095, .042, .016), lid=(.62, .42, .26)),
}
