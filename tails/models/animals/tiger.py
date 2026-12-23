"""Tiger cub. A heavy, soft body on short pillars of legs with paws a size too big, a broad head with a wide muzzle, small round ears (black behind, with a white spot), white cheeks and belly, stripes, and a thick ringed tail."""
from sdfkit import *
from animals.cat import Whiskered, ring, spline
TRIS = 7950
EYE = (.0720, .7600, .4470); LOOK = (.30, .05, .95); ER = .0340; NOSE = (0, .7270, .5440)
PHIL = [(0, .7120, .5480), (0, .6880, .5430)]; LIPS = [(0, .6880, .5430), (.0110, .6800, .5410), (.0230, .6765, .5340), (.0350, .6785, .5230), (.0470, .6850, .5080), (.0560, .6940, .4900), (.0620, .7030, .4740)]
EARB, EART, EARS, EARW = (.110, .842, .292), (.174, .940, .304), (.80, -.54, .22), .066
PROF = ([0, .20, .45, .65, .82, .94, 1], [.92, 1, .98, .88, .68, .40, .10])
TAIL = [(0, .505, -.330), (0, .478, -.425), (0, .490, -.525), (0, .550, -.610), (.004, .640, -.655), (.018, .730, -.655), (.045, .795, -.625)]; TR = [.056, .053, .051, .050, .050, .048, .038]
WHISK = [((.0420, .7060, .5180), (.90, .26, -.26), .125), ((.0470, .7010, .5140), (.95, .12, -.24), .150), ((.0450, .6960, .5160), (.96, -.02, -.22), .155), ((.0500, .6920, .5100), (.95, -.14, -.26), .140), ((.0450, .6875, .5140), (.91, -.28, -.26), .115)]
def along(q, pts):
    P = np.array(pts, F); s = np.concatenate([[0], np.cumsum(ln(P[1:] - P[:-1]))]); d = np.full(len(q), 9., F); t = np.zeros(len(q), F)
    for i in range(len(P) - 1):
        ba = P[i + 1] - P[i]; k = np.clip((q - P[i]) @ ba / float(ba @ ba), 0, 1.5 if i == len(P) - 2 else 1); x = ln(q - P[i] - k[:, None] * ba); w = x < d; d = np.where(w, x, d); t = np.where(w, s[i] + k * (s[i + 1] - s[i]), t)
    return t / s[-1], d
def ear(q):
    """place on the ear: along (0 foot .. 1 tip), across (-1 inner .. 1 outer edge), in front of it, the way it faces"""
    b, t = V(*EARB), V(*EART); L = float(ln(t - b)); ay = norm(t - b); ax = norm(V(*EARS) - ay * float(ay @ V(*EARS))); az = np.cross(ax, ay); d = q - b; u = d @ ay / L; return u, d @ ax / (EARW * np.interp(np.clip(u, 0, 1), *PROF) + 1e-4), d @ az, az
def model():
    m = Whiskered('tiger', WHISK, lambda c: c, thick=(.00125, .0004))
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .440, -.205)); m.bone('spine', 'hips', (0, .465, -.03)); m.bone('chest', 'spine', (0, .455, .135))
    m.bone('neck', 'chest', (0, .540, .215)); m.bone('head', 'neck', (0, .670, .290)); m.bone('jaw', 'head', (0, .672, .395))
    m.bone('ear', 'head', (.124, .862, .295), mirror=True); m.bone('ear2', 'ear', (.150, .902, .300), mirror=True)
    m.bone('tail', 'hips', (0, .505, -.335)); m.bone('tail2', 'tail', (0, .500, -.540)); m.bone('tail3', 'tail2', (.004, .645, -.655))
    m.bone('farm', 'chest', (.094, .370, .160), mirror=True); m.bone('fleg', 'farm', (.102, .220, .120), mirror=True); m.bone('fpaw', 'fleg', (.103, .078, .148), mirror=True)
    m.bone('thigh', 'hips', (.092, .395, -.215), mirror=True); m.bone('shank', 'thigh', (.106, .245, -.140), mirror=True); m.bone('hock', 'shank', (.106, .145, -.262), mirror=True); m.bone('hpaw', 'hock', (.106, .055, -.238), mirror=True)
    # a heavy barrel, strong shoulders
    m.add(ell((0, .440, -.195), (.152, .152, .162)), 'hips', 0); m.add(ell((0, .428, -.030), (.164, .160, .205)), 'spine', .10); m.add(ell((0, .440, .130), (.156, .162, .152)), 'chest', .10)
    m.add(ell((.082, .480, .130), (.070, .100, .080)), 'chest', .06, mirror=True); m.add(cone((0, .500, .170), (0, .680, .272), .146, .134), 'neck', .09)
    # head: broad and round, full cheeks, a wide deep muzzle
    m.add(ell((0, .758, .322), (.172, .140, .140)), 'head', .05); m.add(ell((.090, .706, .354), (.096, .082, .086)), 'head', .05, mirror=True); m.add(ell((0, .815, .375), (.106, .058, .080)), 'head', .05)
    m.add(cone((0, .768, .435), (0, .734, .512), .050, .0310), 'head', .045); m.add(cone((0, .688, .395), (0, .6680, .4950), .064, .0300), 'jaw', .025); m.add(ell((0, .6640, .5050), (.0370, .0240, .0270)), 'jaw', .015)
    m.add(ell((.0330, .7010, .5020), (.0460, .0335, .0410), rot(0, 0, 12)), 'head', .014, mirror=True); m.add(ell((0, .7315, .5400), (.0260, .0115, .0115)), 'head', .008); m.add(cone((.0195, .7335, .5380), (0, .7110, .5460), .0090, .0060), 'head', .006, mirror=True)
    m.cut(chain(LIPS, [.0022, .0026, .0028, .0026, .0020, .0014, .0008]), .009, mirror=True); m.cut(chain(PHIL, [.0016, .0020]), .007)
    m.add(ring(tuple(V(*EYE) + norm(LOOK) * .0128), LOOK, .0366, .0080, .90, 14), 'head', .024, mirror=True); m.cut(ell(tuple(V(*EYE) + norm(LOOK) * .004), (.0327, .0296, .0358), frame(LOOK) @ rot(0, 0, 14)), .008, mirror=True)
    m.add(leaf(EARB, EART, EARS, EARW, .0190, cup=.36, bend=.04, prof=lambda u: np.interp(np.clip(u, 0, 1), *PROF)), 'ear', .034, mirror=True); m.add(ell((.155, .910, .297), (.026, .022, .011)), 'ear2', .02, mirror=True)
    m.add(chain(TAIL[:3], TR[:3], .03), 'tail', .04); m.add(chain(TAIL[2:5], TR[2:5], .03), 'tail2', .02); m.add(chain(TAIL[4:], TR[4:], .03), 'tail3', .02)
    # pillars of legs, big paws with four round toes
    m.add(cone((.086, .385, .155), (.099, .235, .124), .092, .0710), 'farm', .05, mirror=True); m.add(cone((.099, .235, .124), (.103, .090, .148), .0660, .0590), 'fleg', .03, mirror=True); m.add(ell((.105, .046, .166), (.0680, .0480, .0680)), 'fpaw', .03, mirror=True)
    m.add(ell((.088, .370, -.195), (.088, .134, .118)), 'thigh', .06, mirror=True); m.add(cone((.100, .265, -.160), (.106, .155, -.254), .074, .0550), 'shank', .045, mirror=True); m.add(cone((.106, .155, -.254), (.106, .075, -.238), .0530, .0510), 'hock', .025, mirror=True); m.add(ell((.108, .043, -.205), (.0640, .0450, .0700)), 'hpaw', .03, mirror=True)
    for b, x0, z in (('fpaw', .106, .219), ('hpaw', .109, -.150)):
        for dx, dz in ((-.0465, -.016), (-.0165, .003), (.0165, .003), (.0465, -.016)): m.add(ell((x0 + dx, .0300, z + dz), (.0215, .0290, .0310)), b, .008, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = (0, .75, .39)
    m.fur = dict(hips=.030, spine=.030, chest=.031, neck=.034, head=.019, jaw=.012, ear=.015, ear2=.014, tail=.027, tail2=.027, tail3=.028, farm=.022, fleg=.015, fpaw=.010, thigh=.027, shank=.018, hock=.013, hpaw=.010)
    m.flow = dict(hips=(0, -.35, -1), spine=(0, -.35, -1), chest=(0, -.55, -.8), neck=(0, -.70, -.7), head=(0, .25, -1), jaw=(0, -.4, -1), ear=(.5, 1, 0), ear2=(.5, 1, 0), tail=(0, -.1, -1), tail2=(0, .8, -.7), tail3=(.2, 1, .1), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -.5, .8), thigh=(0, -.9, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.4, .8))
    def inside(q, n): u, s, f, az = ear(q); return smooth(.05, .45, n @ az) * smooth(-.02, .08, u) * (np.abs(s) < 1.15) * (f > -.02), u, s
    def furmap(q, n):
        i, u, s = inside(q, n); return (1 + 1.25 * smooth(.095, .03, ln((q - V(.150, .690, .318)) * V(.8, 1, 1))) + .35 * smooth(.35, .29, q[:, 1]) * smooth(.12, .06, q[:, 0])) * (1 - .62 * smooth(.110, .060, ln((q - V(0, .700, .520)) * V(1, 1, .8)))) * (1 + 1.3 * i * smooth(.1, -.5, s) * smooth(.85, .4, u)) * ~m.mine(q)
    def flowmap(v, n, C):
        q = v.copy(); q[:, 0] = np.abs(q[:, 0]); s = np.sign(v[:, 0]) + (v[:, 0] == 0); nq = n.copy(); nq[:, 0] *= s
        r = v - V(0, .735, .580); r = r / (ln(r)[:, None] + 1e-6); k = smooth(.21, .15, ln(v - V(0, .750, .370))) * (1 - smooth(.85, .88, v[:, 1]) * smooth(.05, .08, q[:, 0])); C = mix(C, r, k)
        i, u, e = inside(q, nq); return mix(C, np.stack([.8 * s, np.full(len(v), .8), np.full(len(v), .15)], 1).astype(F), i * smooth(.2, -.4, e))
    m.furmap = furmap; m.flowmap = flowmap
    m.bare = [((0, .7270, .5450), .0225, .007), (EYE, .0360, .014), (LIPS, .0028, .007, .15), (PHIL, .002, .006, .2)]; m.gloss = [((0, .7290, .5440), .0150, .005, .55)]; m.focus = [((0, .705, .520), .105, 2.2)]; m.thin = dict(ear=.3, ear2=.4)
    m.meta = dict(gait=dict(cad=2.95, reach=.29, back=.29, bounce=.062, pitch=8, flex=17, roll=6, head=.86, tail=.9, wag=.9, flop=.5, lidOpen=52, crouch=.025), look=dict(dense=11, lean=.72, pupil=.60))
    return m
# stripes of the head, drawn by hand: (line, half width in the middle)
FACE = [([(0, .800, .470), (0, .825, .452), (0, .850, .425)], 0.0070), ([(.012, .826, .452), (.030, .834, .440), (.050, .830, .432)], 0.0070), ([(.010, .852, .425), (.030, .862, .408), (.056, .858, .396), (.078, .845, .392)], 0.0087), ([(0, .872, .395), (.030, .884, .372), (.060, .880, .358), (.085, .866, .352)], 0.0092), ([(.012, .896, .340), (.040, .899, .322), (.070, .890, .312)], 0.0102), ([(0, .898, .300), (.030, .898, .270), (.062, .888, .255)], 0.0109),
        ([(.106, .772, .425), (.126, .764, .395), (.142, .742, .365), (.150, .712, .350)], 0.0090), ([(.112, .735, .428), (.132, .716, .400), (.142, .688, .378), (.138, .660, .365)], 0.0079), ([(.150, .800, .355), (.166, .770, .325), (.172, .730, .305), (.166, .690, .300)], 0.0102), ([(.092, .797, .436), (.112, .800, .414), (.128, .790, .390)], 0.0064)]
def paint(coat, stripe, white, pale=None, inner=(.86, .68, .60), nose=(.86, .53, .47), rim=(.085, .062, .058), earback=(.115, .092, .090), mouth=(.24, .14, .12), warm=None):
    coat, stripe, white, inner, nose, rim, earback, mouth = [V(*a) for a in (coat, stripe, white, inner, nose, rim, earback, mouth)]; pale = V(*pale) if pale else mix(coat, white, .45); warm = V(*warm) if warm else coat * V(.93, .85, .75)
    def f(p, n, m):
        if not hasattr(m, 'fl'): m.fl = [(m.line(L), r) for L, r in FACE]
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); sg = np.sign(p[:, 0]); nq = n.copy(); nq[:, 0] *= sg; w = fbm(p * 9, 3, 2) - .5; g = fbm(p * 27, 2, 5) - .5; e = w * .06 + g * .025
        t, dt = along(p, TAIL); tl = smooth(-.325, -.355, z) * smooth(.40, .44, y) * smooth(.100, .082, dt); hd = smooth(.655, .705, y + .45 * (z - .28)) * smooth(.14, .20, z)
        leg = np.maximum(smooth(.115, .085, np.abs(z - .140)), smooth(.145, .110, np.abs(z + .205))) * smooth(.40, .31, y); body = (1 - hd) * (1 - tl)
        c = mix(np.broadcast_to(coat, p.shape), warm, smooth(.30, .85, .5 * fbm(p * 6, 3) + .5 * np.clip(n[:, 1], 0, 1))); c = mix(c, pale, smooth(.46, .33, y + e) * .55 * body)
        W = np.zeros(len(p), F)                                                                                                    # white places
        for k in (smooth(.345, .295, y + e) * (1 - leg), smooth(.330, .26, y) * smooth(.10, -.35, nq[:, 0]) * leg, smooth(.20, .255, z + e) * smooth(.66, .60, y) * smooth(.120, .075, x), smooth(.10, .06, y + e) * .8): W = np.maximum(W, k * body)
        for k in (smooth(.012, -.008, ln((q - V(0, .690, .505)) * V(.90, 1.0, .8)) - .062 + e * .3), smooth(.012, -.010, ln((q - V(.118, .694, .372)) * V(1, .90, .70)) - .058 + e * .5), smooth(.010, -.006, ln((q - V(.070, .806, .425)) * V(.80, 1.15, .5)) - .0215 + e * .25), smooth(.722, .690, y + e * .5) * (z > .22), smooth(.012, -.004, ln((q - V(.066, .722, .458)) * V(.9, 1.3, .6)) - .022 + e * .2)): W = np.maximum(W, k * hd)
        c = mix(c, white, W)
        # body stripes: uneven hoops that taper to a point on the flank, some split
        wz = fbm(p * V(3, 5, 5), 2, 8) - .5; sd = np.tanh(p[:, 0] / .05); rp = smooth(-.20, -.34, z); ph = z * 9.2 + .16 * sd + 5.5 * rp * (y - .50) + wz * 1.25 + .9 * (y - .45) * np.sin(z * 9 + sd); cs = np.cos(2 * np.pi * ph); wd = .28 + .55 * smooth(.50, .30, y) + .9 * (fbm(p * V(2, 7, 3), 2, 14) - .5); S = smooth(wd - .10, wd + .16, cs + g * .35) * body * (1 - leg * smooth(.36, .30, y)) * smooth(.24, .29, y) * smooth(.27, .19, z + .25 * (y - .62)) * (1 - W * (z > .1))
        split = smooth(.80, .95, cs) * smooth(.50, .62, fbm(p * V(4, 4, 6) + 5, 2, 3)) * smooth(.54, .48, y); S = S * (1 - split)
        l = np.cos(2 * np.pi * (y * 13.5 + .5 * wz + .35 * x * 10) + w * 2.2); S = np.maximum(S, smooth(.30, .55, l + g * .3 - .5 * (z > 0)) * smooth(-.25, .25, nq[:, 0] + .4 * (z < 0)) * leg * smooth(.40, .34, y) * smooth(.085, .115, y))
        rg = np.cos(2 * np.pi * (t * 5.0 + .12) + w * 1.0); S = np.maximum(S, tl * np.maximum(smooth(.10, .35, rg + g * .25) * smooth(.10, .16, t), smooth(.90, .94, t + e * .3)))
        for L, r in m.fl:
            tt, d = along(q, L); S = np.maximum(S, smooth(r * 1.20, r * .70, d + e * .06 + r * .55 * np.abs(2 * np.clip(tt, 0, 1) - 1) ** 2) * hd)
        c = mix(c, stripe, S * .97)
        # ears: black behind with a white spot, pale fringe inside
        u, s, fr, az = ear(q); on = smooth(.0, .10, u + .1) * smooth(.845, .872, y) * smooth(.060, .080, x) * smooth(.25, .30, z + .06); ff = smooth(-.10, .35, nq @ az); bk = on * (1 - ff); c = mix(c, earback, bk * smooth(.05, .16, u + e)); c = mix(c, V(.975, .955, .915), bk * smooth(.29, .22, np.sqrt((s * .55) ** 2 + ((u - .56) * 1.0) ** 2) + e * .5))
        c = mix(c, inner, on * ff * smooth(.0, .15, u)); c = mix(c, white, on * ff * smooth(.45, -.15, s + e * 1.5) * .92); c = mix(c, earback, on * ff * np.maximum(smooth(.82, .96, np.abs(s) + e), smooth(.86, .97, u)) * .85)
        for x0, zz in ((.106, .203), (.109, -.166)): c = mix(c, c * V(.62, .55, .52), smooth(.0044, .0014, np.minimum(np.abs(x - x0), np.abs(np.abs(x - x0) - .0325))) * smooth(zz, zz + .014, z) * smooth(zz + .08, zz + .07, z) * smooth(.052, .044, y) * .75)
        # nose, eye rims, mouth, whiskers
        a = np.maximum(x * .76 - (y - .7060) * .650, y - .7430); c = mix(c, nose, smooth(.0022, -.0010, a) * smooth(.037, .031, ln(q - V(*NOSE)))); d = ln((q - V(.0150, .7260, .5480)) @ rot(0, 0, 24) * V(.55, 1, .4)); c = mix(c, rim, smooth(.0040, .0020, d) * .9); c = mix(c, rim, smooth(.0022, .0006, np.abs(a)) * smooth(.037, .033, ln(q - V(*NOSE))) * .45)
        c = mix(c, rim, smooth(.0440, .0375, ln(q - V(*EYE))) * .95); flat = V(1, 1, .08); front = smooth(.44, .455, z); c = mix(c, mouth, smooth(.0040, .0017, near_line(q * flat, spline(LIPS[:6]) * flat)) * front * .88); c = mix(c, mouth, smooth(.0032, .0013, near_line(q * flat, np.array(PHIL) * flat)) * front * .75)
        k = np.abs(((y - .690) * 95 + .5) % 1 - .5) + np.abs(((z + .3 * x) * 80) % 1 - .5) * .9; c = mix(c, mouth, smooth(.20, .08, k) * smooth(.028, .020, ln((q - V(.044, .697, .515)) * V(.7, 1.2, 1))) * .55)
        return mix(c, V(.98, .97, .95), smooth(.0085, .0065, m.whisker(p)))
    return f
LOOKS = {
    'a': dict(zh='孟加拉虎', en='Bengal', color=paint((.935, .565, .225), (.115, .088, .082), (.985, .962, .918), pale=(.965, .740, .450), warm=(.880, .455, .140)), iris=(.36, .17, .020), lid=(.66, .25, .050)),
    'b': dict(zh='白虎', en='White', color=paint((.970, .955, .925), (.205, .175, .170), (.988, .978, .955), pale=(.980, .968, .942), warm=(.945, .922, .880), nose=(.90, .60, .56), rim=(.115, .092, .092), earback=(.170, .145, .142)), iris=(.17, .29, .40), lid=(.62, .56, .50)),
    'c': dict(zh='金虎', en='Golden tabby', color=paint((.960, .780, .520), (.660, .345, .165), (.988, .968, .930), pale=(.982, .880, .700), warm=(.930, .690, .405), nose=(.90, .59, .52), rim=(.20, .115, .085), earback=(.560, .300, .160)), iris=(.33, .18, .03), lid=(.60, .40, .20)),
}
