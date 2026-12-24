"""Hamster. A ball of plush fur without a neck: full cheeks that bounce (bones of their own), black button eyes far apart, thin round ears, a tiny pink nose, pink hands and feet that hardly show under the fur, a stub of a tail."""
from sdfkit import *
from animals.cat import Whiskered, spline
TRIS = 7800
EYE = (.0830, .3560, .2760); ER = .0345; LOOK = (.72, .16, .68); NOSE = (0, .2985, .3800)
PHIL = [(0, .2900, .3815), (0, .2785, .3765)]; LIPS = [(0, .2785, .3765), (.0055, .2738, .3763), (.0125, .2722, .3758), (.0200, .2752, .3765), (.0262, .2815, .3750), (.0300, .2890, .3710)]
WHISK = [((.0260, .2900, .3660), (.92, .26, -.06), .100), ((.0300, .2850, .3610), (.95, .10, -.10), .120), ((.0270, .2800, .3650), (.95, -.06, -.02), .115), ((.0320, .2760, .3570), (.93, -.20, -.12), .110), ((.0260, .2740, .3620), (.88, -.36, -.02), .085)]
EARB, EART, EARS, EARW = (.0880, .4240, .1500), (.1420, .5320, .1290), (.86, -.42, .16), .0550                                 # ear: foot, tip, direction of its width, half width
def ear_w(u): u = np.clip(u, 0, 1); return np.where(u < .44, .68 + .32 * smooth(-.05, .44, u), np.sqrt(np.clip(1 - ((u - .44) / .565) ** 2, 0, 1)))
def ear(g):
    """place on the ear: along (0 foot .. 1 tip), across (1 = rim), in front of it"""
    b, t = V(*EARB), V(*EART); L = float(ln(t - b)); ay = norm(t - b); ax = norm(V(*EARS) - ay * float(ay @ V(*EARS))); az = np.cross(ax, ay); d = g - b; u = d @ ay / L; return u, np.abs(d @ ax) / (EARW * np.maximum(ear_w(u), .08)), d @ az, az
def on_ear(q): u, s, f, az = ear(q); return u, s, smooth(.04, .14, u) * smooth(1.5, 1.2, s) * smooth(.050, .036, np.abs(f - .012)), az
def trim(v):
    """thinning the mesh leaves a nibbled rim on a thin ear: moves the points beside the rim exactly onto its outline"""
    b, t = V(*EARB), V(*EART); L = float(ln(t - b)); ay = norm(t - b); ax = norm(V(*EARS) - ay * float(ay @ V(*EARS))); R = np.stack([ax, ay, np.cross(ax, ay)], 1).astype(F); sg = np.where(v[:, :1] < 0, -1, 1) * V(1, 0, 0) + V(0, 1, 1); q = (v * sg - b) @ R; u = q[:, 1] / L; w = lambda t: EARW * ear_w(t); sl = (w(u + .004) - w(u - .004)) / (.008 * L); k = 1 / np.sqrt(1 + sl * sl)
    e = (np.abs(q[:, 0]) - w(u)) * k; ok = (u > .24) & (u < .985) & (e > -.0055) & (e < .01) & (np.abs(q[:, 2]) < .045); m = np.where(ok, .0012 - e, 0); q[:, 0] += np.sign(q[:, 0]) * k * m; q[:, 1] -= sl * k * m; return ((q @ R.T + b) * sg).astype(F)
def model():
    m = Whiskered('hamster', WHISK, lambda c: c, (.0010, .0004), (0, -.045, -.040)); m.N = 5
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .270, -.165)); m.bone('spine', 'hips', (0, .290, -.040)); m.bone('chest', 'spine', (0, .275, .080))
    m.bone('neck', 'chest', (0, .315, .125)); m.bone('head', 'neck', (0, .335, .165)); m.bone('jaw', 'head', (0, .275, .265)); m.bone('cheek', 'head', (.100, .280, .200), mirror=True)
    m.bone('ear', 'head', (.095, .436, .147), mirror=True); m.bone('ear2', 'ear', (.118, .484, .139), mirror=True)
    m.bone('tail', 'hips', (0, .176, -.322)); m.bone('tail2', 'tail', (0, .176, -.350)); m.bone('tail3', 'tail2', (0, .180, -.372))
    m.bone('farm', 'chest', (.080, .172, .135), mirror=True); m.bone('fleg', 'farm', (.096, .106, .108), mirror=True); m.bone('fpaw', 'fleg', (.097, .036, .140), mirror=True)
    m.bone('thigh', 'hips', (.100, .188, -.145), mirror=True); m.bone('shank', 'thigh', (.126, .120, -.084), mirror=True); m.bone('hock', 'shank', (.130, .062, -.176), mirror=True); m.bone('hpaw', 'hock', (.131, .024, -.122), mirror=True)
    # body: an egg, the big end behind
    m.add(ell((0, .263, -.150), (.202, .201, .188)), 'hips', 0); m.add(ell((0, .282, -.035), (.200, .205, .200)), 'spine', .12); m.add(ell((0, .252, .085), (.172, .189, .160)), 'chest', .12); m.add(ell((0, .315, .125), (.150, .140, .110)), 'neck', .10)
    # head: a wide soft skull, no neck, cheeks like two full bags, a short blunt muzzle
    m.add(ell((0, .345, .188), (.142, .126, .128)), 'head', .08); m.add(ell((0, .392, .212), (.094, .062, .080)), 'head', .05); m.add(ell((.098, .268, .212), (.085, .081, .095)), 'cheek', .050, mirror=True)
    m.add(cone((0, .318, .270), (0, .2940, .3480), .066, .036), 'head', .045); m.add(ell((.0165, .2795, .3560), (.0245, .0200, .0235)), 'head', .012, mirror=True); m.add(cone((0, .256, .270), (0, .2600, .3440), .044, .0180), 'jaw', .018)
    m.add(ell(NOSE, (.0125, .0085, .0080)), 'head', .006); m.cut(chain(PHIL, [.0008, .0010]), .010); m.cut(chain(LIPS, [.0010, .0012, .0012, .0010, .0007, .0003]), .012, mirror=True); m.cut(ball((.0062, .2975, .3890), .0026), .004, mirror=True)
    m.cut(ball((EYE[0] + .002, EYE[1], EYE[2] + .002), ER + .0004), .012, mirror=True); m.add(chain([(.0600, .3900, .2880), (.0880, .3950, .2700), (.1080, .3850, .2440)], [.0050, .0080, .0050]), 'head', .022, mirror=True)
    m.add(leaf(EARB, EART, EARS, EARW, .0098, cup=.34, bend=.05, prof=ear_w), 'ear', .022, mirror=True); m.add(ell((.1312, .5113, .1370), (.022, .018, .0035)), 'ear2', .004, mirror=True)
    m.add(chain([(0, .180, -.318), (0, .176, -.348)], [.0150, .0120]), 'tail', .02); m.add(chain([(0, .176, -.348), (0, .180, -.372)], [.0120, .0090]), 'tail2', .0); m.add(chain([(0, .180, -.372), (0, .187, -.392)], [.0090, .0045]), 'tail3', .0)
    # tiny legs: hands with four fingers, long feet with five toes
    m.add(cone((.076, .176, .132), (.096, .106, .112), .050, .035), 'farm', .05, mirror=True); m.add(cone((.096, .106, .112), (.097, .044, .140), .0320, .0165), 'fleg', .025, mirror=True); m.add(ell((.097, .0215, .1540), (.0225, .0165, .0245)), 'fpaw', .015, mirror=True)
    m.add(ell((.104, .172, -.150), (.078, .100, .108)), 'thigh', .07, mirror=True); m.add(cone((.126, .118, -.092), (.130, .064, -.172), .046, .0255), 'shank', .045, mirror=True); m.add(cone((.130, .050, -.176), (.131, .0265, -.124), .0215, .0195), 'hock', .02, mirror=True); m.add(ell((.131, .0220, -.1080), (.0250, .0185, .0420)), 'hpaw', .018, mirror=True)
    for x, z, L, b, D in ((.097, .1660, .0330, 'fpaw', ((-.0190, .74), (-.0066, 1), (.0068, 1), (.0195, .76))), (.131, -.0800, .0340, 'hpaw', ((-.0205, .70), (-.0104, .95), (0, 1), (.0104, .95), (.0205, .70)))):
        for d, k in D: m.add(cone((x + d * .7, .0190, z), (x + d * 1.22, .0092, z + L * k), .0084, .0068), b, .0035, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = (0, .34, .24)
    m.fur = dict(hips=.045, spine=.041, chest=.036, neck=.036, head=.027, cheek=.034, jaw=.016, ear=.0045, ear2=.0040, tail=.0030, tail2=.0, tail3=.0, farm=.028, fleg=.015, fpaw=.0, thigh=.040, shank=.022, hock=.0030, hpaw=.0)
    def furmap(q, n):
        k = 1 - .66 * smooth(.125, .045, ln((q - V(0, .290, .372)) * V(1, 1, .85))); k = k * mix(.30, 1, smooth(.036, .078, ln(q - V(*EYE)))) * (1 + .22 * smooth(.10, .03, ln((q - V(.150, .270, .180)) * V(.8, 1, 1)))); return k * (1 + .12 * smooth(-.20, -.34, q[:, 2])) * ~m.mine(q)
    m.furmap = furmap
    m.flow = dict(hips=(0, -.45, -1), spine=(0, -.35, -1), chest=(0, -.45, -1), neck=(0, -.2, -1), head=(0, .1, -1), cheek=(.3, -.3, -1), jaw=(0, -.4, -1), ear=(.3, 1, 0), ear2=(.3, 1, 0), tail=(0, .1, -1), tail2=(0, .2, -1), tail3=(0, .3, -1), farm=(0, -1, -.2), fleg=(0, -1, .1), fpaw=(0, -.4, .9), thigh=(0, -.8, -.7), shank=(0, -1, -.3), hock=(0, -.6, .7), hpaw=(0, -.3, .9))
    def flow(p, n, C):
        """plush stands up: only half combed, every tuft a little its own way; on the face it runs out from the nose, next to an eye away from it"""
        sg = np.stack([np.sign(p[:, 0]), np.ones(len(p)), np.ones(len(p))], 1); r = p - V(0, .300, .420); r = r / (ln(r)[:, None] + 1e-6); face = smooth(.19, .13, ln((p - V(0, .320, .300)) * V(.9, 1, 1))); C = C / np.maximum(ln(C), 1e-3)[:, None]; C = mix(C, r, face)
        T = C - n * np.einsum('ij,ij->i', C, n)[:, None]; l = ln(T); T = T / np.maximum(l, 1e-3)[:, None] * np.minimum(l / .35, 1)[:, None]; d = p - V(*EYE) * sg; l = ln(d); d = d - n * np.einsum('ij,ij->i', d, n)[:, None]; k = (smooth(.080, .044, l) * .9)[:, None]; T = T * (1 - k) + d / np.maximum(ln(d), 1e-3)[:, None] * k
        a = np.stack([fbm(p * 26, 2, 9), fbm(p * 26 + 40, 2, 4), fbm(p * 26 + 80, 2, 6)], 1) - .5; st = mix(.50, .80, face); return (.25 * (T * st[:, None] + a * (.40 * (1 - face))[:, None])).astype(F)
    m.flowmap = flow
    m.bare = [(NOSE, .0120, .008), (EYE, ER + .0020, .012), (LIPS, .0045, .010, .0), (PHIL, .003, .008, .0)]; m.gloss = [(NOSE, .0115, .005, .8)]; m.focus = [((0, .286, .362), .085, 2.3)] + [((x, .015, z), r, k) for x, z, r, k in ((.097, .172, .042, 1.6), (-.097, .172, .042, 1.6), (.131, -.090, .050, 1.35), (-.131, -.090, .050, 1.35))]; m.thin = dict(ear=.7, ear2=.9)
    snap = m.snap; m.snap = lambda v, it=3: trim(snap(v, it)) if len(v) > 2000 else snap(v, it)
    m.meta = dict(gait=dict(cad=6.6, reach=.24, back=.34, bounce=.018, pitch=3.0, flex=5, bound=.50, lead=.50, fore=.44, duty=.42, liftF=.12, liftH=.09, heel=.08, roll=6, waddle=8, cheeks=.013, head=.9, flop=.35, tail=.4, wag=.4, lidOpen=64, crouch=.0), look=dict(dense=24, lean=.55, pupil=.95, fuzz=1.14, plush=.80))
    return m
class Where:
    def __init__(s, p, n, m):
        s.p, s.n, s.m = p, n, m; s.sg = np.where(p[:, 0] < 0, -1, 1).astype(F)[:, None] * V(1, 0, 0) + V(0, 1, 1); s.q = p * s.sg; s.nq = n * s.sg; s.w = fbm(p * 9, 3, 2) - .5; s.w2 = fbm(p * 26, 2, 5) - .5; s.tick = fbm(p * V(60, 60, 26), 2, 7) * .6 + fbm(p * V(25, 25, 12), 2, 5) * .4
        s.u, s.s, s.on, az = on_ear(s.q); s.inn = s.on * smooth(-.05, .40, s.nq @ az) * smooth(1.02, .82, s.s)
def paint(coat, skin=(.970, .725, .675), nose=(.905, .600, .575), ear_out=(.800, .630, .555), ear_in=(.925, .700, .645), rim=(.105, .078, .070), mouth=(.42, .26, .23)):
    skin, nose, ear_out, ear_in, rim, mouth = [V(*a) for a in (skin, nose, ear_out, ear_in, rim, mouth)]
    def f(p, n, m):
        o = Where(p, n, m); q = o.q; x, y, z = q.T; c = coat(o).astype(F); c = mix(c, ear_out, o.on * .92); c = mix(c, ear_in, o.inn * .9)
        foot = np.maximum(smooth(.044, .031, y + o.w2 * .008 + .010 * smooth(.02, -.02, z)) * smooth(.060, .068, x), smooth(.030, .018, near_line(q, [(0, .176, -.345), (0, .187, -.395)])) * smooth(-.338, -.350, z)); c = mix(c, skin * (1 + o.w2 * .10)[:, None], foot)
        ey = ln(q - V(*EYE)); c = mix(c, rim, smooth(ER + .0085, ER + .0030, ey) * .95); c = mix(c, nose, smooth(.0155, .0118, ln((q - V(*NOSE)) * V(.9, 1.2, 1)))); c = mix(c, nose * .45, smooth(.0040, .0022, ln(q - V(.0062, .2980, .3885)))); c = mix(c, mix(c, nose, .5), smooth(.030, .016, ln(q - V(0, .284, .380))) * .5)
        c = mix(c, mouth, smooth(.0030, .0010, near_line(q, m.line(LIPS)) + .0014 * smooth(.020, .031, x)) * .82); c = mix(c, mouth, smooth(.0024, .0008, near_line(q, m.line(PHIL))) * .70); return mix(c, V(.97, .95, .93), smooth(.0022, .0014, m.whisker(p)) * (z > .30))
    return f
def belly(o, a=.0):
    """height above the border between back and belly (< 0 = belly): low at the rump, rising toward the cheeks"""
    x, y, z = o.q.T; return y - np.interp(z, [-.36, -.27, -.15, .02, .15, .30], [.245, .222, .196, .200, .235, .262]) + o.w * .050 + o.w2 * .018 + a
CR = [(.128, .384, .150), (.160, .336, .118), (.180, .276, .092), (.180, .222, .072)]; FL = [(.100, .322, .262), (.140, .308, .218), (.172, .276, .170), (.180, .232, .132)]                       # golden hamster: a pale crescent behind the cheek and the dark flash in front of it
WHITE = V(.982, .964, .935)
def dye(o, a, b, k=6): return mix(np.broadcast_to(V(*a), o.p.shape), V(*b), smooth(.35, .75, fbm(o.p * k, 3)))
def cheeks(o): return smooth(.112, .092, ln((o.q - V(.054, .258, .305)) * V(.80, 1.0, .9)) + o.w * .03)                                                                # muzzle and the full cheeks are white
def golden(o):
    """honey gold with dark ticking, white below and on the cheeks, a dark flash and a pale crescent behind them"""
    x, y, z = o.q.T; w = o.w; c = dye(o, (.950, .775, .540), (.900, .680, .430)); c = mix(c, V(.590, .425, .290), smooth(.50, .82, o.tick + .16 * smooth(.30, .50, y) - .05) * .58); c = mix(c, V(.700, .490, .310), smooth(.050, .015, x + w * .03) * smooth(.40, .46, y) * .40)
    c = mix(c, WHITE, np.maximum(smooth(.014, -.014, belly(o)), cheeks(o))); c = mix(c, WHITE, smooth(.023, .013, near_line(o.q, o.m.line(CR)) + w * .02) * .95); c = mix(c, V(.300, .195, .135), smooth(.0175, .0085, near_line(o.q, o.m.line(FL)) + w * .02) * .88)
    return mix(c, V(.980, .880, .720), smooth(.058, .046, ln((o.q - V(*EYE)) * V(.8, 1.1, .9))) * .55)
def dwarf(o):
    """blue-grey dwarf hamster: a dark line from the forehead to the tail, the white of the belly climbs the flanks in three arches"""
    x, y, z = o.q.T; w = o.w; c = dye(o, (.620, .650, .720), (.515, .545, .620)); c = mix(c, V(.350, .365, .425), smooth(.52, .84, o.tick + .12 * smooth(.30, .50, y)) * .55); arch = .050 * np.clip(np.cos((z + .205) * 6.283 / .165), -.2, 1) * smooth(.19, .15, z) * smooth(-.30, -.24, z); b = belly(o) - arch
    c = mix(c, V(.370, .385, .445), smooth(.040, .008, b) * .55); c = mix(c, V(.205, .205, .240), smooth(1.25, .75, (x + w * .014) / (.0085 + .0115 * smooth(.29, .16, z) * smooth(-.36, -.20, z))) * smooth(.27, .33, y) * smooth(.300, .270, z) * .92)
    c = mix(c, V(.978, .970, .960), np.maximum(smooth(.012, -.012, b), cheeks(o))); return mix(c, V(.86, .87, .89), smooth(.058, .046, ln((o.q - V(*EYE)) * V(.8, 1.1, .9))) * .55)
def cream(o):
    """cream white, a breath of apricot on the back and between the ears"""
    x, y, z = o.q.T; w = o.w; c = dye(o, (.995, .955, .880), (.985, .925, .825)); c = mix(c, V(.965, .845, .690), smooth(.34, .50, y + w * .08) * smooth(.150, .040, x + w * .04) * .60); return mix(c, V(.988, .975, .950), np.maximum(smooth(.030, -.030, belly(o)), cheeks(o)))
LOOKS = {
    'a': dict(zh='金丝熊', en='Golden', color=paint(golden), iris=(.030, .016, .011), lid=(.50, .33, .16)),
    'b': dict(zh='蓝三线', en='Blue dwarf', color=paint(dwarf, ear_out=(.560, .530, .560), ear_in=(.800, .640, .640), nose=(.850, .580, .580)), iris=(.022, .016, .016), lid=(.34, .35, .39)),
    'c': dict(zh='奶油', en='Cream', color=paint(cream, ear_out=(.900, .760, .690), ear_in=(.950, .745, .690), rim=(.190, .125, .110)), iris=(.050, .014, .012), lid=(.56, .49, .39)),
}
