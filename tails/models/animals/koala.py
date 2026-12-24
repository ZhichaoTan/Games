"""Koala joey. A compact ball of thick grey plush with strong arms, a wide round head, huge fluffy ears with white tufts, small round dark eyes and a big black leather nose like a spoon; white chin and chest, dark claws, no tail, and a bottom dappled with white."""
from sdfkit import *
TRIS = 7900
# the head has its own space, so that it can be made bigger or moved as a whole: h = head space -> animal, unh = back, hd = a shape
HS, HC, HM = 1.04, V(0, .660, .320), V(0, -.012, .002)
def h(x, y, z): return tuple(float(a) for a in (V(x, y, z) - HC) * HS + HC + HM)
def hl(P): return [h(*a) for a in P]
def unh(p): return (p - HC - HM) / HS + HC
def hd(f):
    def g(p): return f(unh(p)) * HS
    g.box = tuple((np.array(b) - HC) * HS + HC + HM for b in f.box); return g
EYE = (.0845, .6965, .4395); LOOK = (.42, .04, .91); ER = .0262; NOSE = (0, .6440, .4960); NR = (.0345, .0530, .0270); NT = rot(-15, 0, 0)       # all in head space
LIPS = [(0, .5830, .5060), (.0110, .5755, .5040), (.0250, .5720, .4980), (.0390, .5745, .4860), (.0500, .5820, .4710), (.0575, .5905, .4560)]
EAR = (.1720, .7830, .2850); EARN = (.36, .06, .93); EA = .0820                                                                 # middle of the round ear, where its open side looks, its size
TURN = -8
SPOTS = [(-.066, .468, .017), (.004, .432, .021), (.106, .436, .018), (-.126, .418, .018), (.056, .384, .026), (-.056, .366, .025), (.132, .356, .021), (-.140, .338, .021), (.010, .326, .025), (.092, .304, .028), (-.094, .290, .028), (.150, .468, .012), (-.022, .392, .011), (.040, .452, .010)]      # the white dapples on the bottom: place seen from behind, size
def foot(c, dx, dz): a = np.radians(TURN); return (c[0] + dx * np.cos(a) + dz * np.sin(a), c[2] - dx * np.sin(a) + dz * np.cos(a))
PF, PH = (.1230, .041, .180), (.1230, .040, -.160); TOES = ((-.040, .028), (-.0210, .045), (.0005, .050), (.0220, .045), (.041, .028))
def claw(c, dx, dz): a, b = foot(c, dx * 1.02, dz + .014), foot(c, dx * 1.10, dz + .0400); return (a[0], .0215, a[1]), (b[0], .0075, b[1])
def model():
    m = Model('koala')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .385, -.170)); m.bone('spine', 'hips', (0, .415, -.010)); m.bone('chest', 'spine', (0, .405, .135))
    m.bone('neck', 'chest', (0, .478, .205)); m.bone('head', 'neck', h(0, .605, .280)); m.bone('jaw', 'head', h(0, .592, .385))
    m.bone('ear', 'head', h(.122, .752, .290), mirror=True); m.bone('ear2', 'ear', h(.178, .800, .288), mirror=True)
    m.bone('tail', 'hips', (0, .350, -.290)); m.bone('tail2', 'tail', (0, .340, -.300)); m.bone('tail3', 'tail2', (0, .330, -.310))      # inside: a koala has no tail to see
    m.bone('farm', 'chest', (.108, .322, .160), mirror=True); m.bone('fleg', 'farm', (.122, .190, .134), mirror=True); m.bone('fpaw', 'fleg', (.1235, .060, .160), mirror=True)
    m.bone('thigh', 'hips', (.104, .322, -.185), mirror=True); m.bone('shank', 'thigh', (.122, .198, -.106), mirror=True); m.bone('hock', 'shank', (.1235, .112, -.214), mirror=True); m.bone('hpaw', 'hock', (.1235, .046, -.188), mirror=True)
    # body: short and stout, the back falls away to a round bottom
    m.add(ell((0, .362, -.160), (.170, .166, .168)), 'hips', 0); m.add(ell((0, .388, -.010), (.172, .176, .190)), 'spine', .10); m.add(ell((0, .390, .120), (.160, .170, .145)), 'chest', .10)
    m.add(ell((.076, .322, -.200), (.102, .124, .118)), 'hips', .07, mirror=True); m.add(cone((0, .435, .150), h(0, .605, .270), .152, .134), 'neck', .10)
    # head: broad and round, full cheeks, a very short muzzle
    m.add(hd(ell((0, .682, .308), (.160, .140, .140))), 'head', .06); m.add(hd(ell((.088, .632, .332), (.098, .088, .100))), 'head', .05, mirror=True); m.add(hd(ell((0, .730, .355), (.118, .066, .082))), 'head', .05)
    m.add(hd(cone((0, .642, .400), (0, .626, .462), .080, .060)), 'head', .045); m.add(hd(ell((.026, .600, .466), (.042, .034, .042))), 'head', .02, mirror=True); m.add(hd(cone((0, .570, .385), (0, .566, .462), .060, .038)), 'jaw', .02)
    m.add(hd(ell(NOSE, NR, NT)), 'head', .007); m.cut(hd(ell((.0165, .6110, .5195), (.0062, .0098, .0100), rot(0, 0, -24))), .008, mirror=True)
    m.lips = unh(m.line(hl(LIPS))).astype(F); m.cut(hd(chain(m.lips[np.linspace(0, len(m.lips) - 1, 9).astype(int)], [.0024, .0024, .0023, .0021, .0019, .0015, .0010, .0005, .0001])), .010, mirror=True)
    m.cut(hd(ball((EYE[0] + .0006, EYE[1] + .0020, EYE[2] + .0022), ER * 1.075 + .0004)), .008, mirror=True)
    # ears: big round dishes, open to the front
    R = frame(EARN); m.add(hd(ell(EAR, (EA, EA * .96, .0230), R)), 'ear', .028, mirror=True); m.cut(hd(ell(tuple(V(*EAR) + norm(EARN) * .0240), (.0500, .0480, .0150), R)), .018, mirror=True); m.add(hd(ell(tuple(V(*EAR) + V(.026, .022, -.006)), (.044, .042, .014), R)), 'ear2', .02, mirror=True)
    # strong arms, thick legs, broad paws with long claws
    m.add(cone((.102, .335, .156), (.121, .195, .138), .098, .074), 'farm', .05, mirror=True); m.add(cone((.121, .195, .138), (.1235, .078, .160), .071, .058), 'fleg', .03, mirror=True); m.add(ell(PF, (.059, .038, .062), rot(0, TURN, 0)), 'fpaw', .03, mirror=True)
    m.add(ell((.102, .300, -.172), (.092, .120, .118)), 'thigh', .05, mirror=True); m.add(cone((.120, .212, -.124), (.1235, .120, -.202), .073, .057), 'shank', .04, mirror=True); m.add(cone((.1235, .120, -.202), (.1235, .066, -.188), .055, .052), 'hock', .025, mirror=True); m.add(ell(PH, (.057, .037, .062), rot(0, TURN, 0)), 'hpaw', .03, mirror=True)
    m.claws = []
    for c, b in ((PF, 'fpaw'), (PH, 'hpaw')):
        for dx, dz in TOES: x, z = foot(c, dx, dz); m.add(ell((x, .0285, z), (.0150, .0240, .0270)), b, .006, mirror=True); a, e = claw(c, dx, dz); m.add(cone(a, e, .0085, .0032), b, .003, mirror=True); m.claws.append((a, e))
    m.eyes = [dict(c=h(*EYE), r=ER * HS, look=LOOK)]; m.head = h(0, .67, .38)
    m.fur = dict(hips=.044, spine=.041, chest=.043, neck=.041, head=.028, jaw=.016, ear=.036, ear2=.038, farm=.033, fleg=.026, fpaw=.0110, thigh=.037, shank=.028, hock=.021, hpaw=.0110)
    m.flow = dict(hips=(0, -.55, -1), spine=(0, -.35, -1), chest=(0, -.6, -.8), neck=(0, -.6, -.8), head=(0, .2, -1), jaw=(0, -.4, -1), ear=(.8, .6, 0), ear2=(.8, .6, 0), farm=(0, -1, -.3), fleg=(0, -1, -.1), fpaw=(0, -.5, .8), thigh=(0, -.9, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.4, .8))
    def furmap(q, n):
        g = unh(q); cheek = smooth(.115, .04, ln((g - V(.165, .620, .315)) * V(.8, 1, 1)) - .01); muzzle = smooth(.120, .060, ln((g - V(0, .625, .500)) * V(1, .9, .8))); brow = smooth(.060, .036, ln(g - V(*EYE)))
        u = (g - V(*EAR)) @ R; rad = ln(u[:, :2]); on = smooth(.105, .085, rad) * smooth(.050, .035, np.abs(u[:, 2])) * smooth(.105, .130, g[:, 0]); tuft = on * np.maximum(smooth(.0, .5, n @ V(0, .06, .93)) * smooth(.080, .045, rad) * .85, .62 * smooth(.055, .078, rad))
        return (1 + .30 * cheek - .62 * muzzle - .30 * brow) * (1 + tuft)
    def flowmap(v, n, C):
        g = unh(v); q = g.copy(); q[:, 0] = np.abs(q[:, 0]); s = np.sign(v[:, 0]) + (v[:, 0] == 0); C = C / (ln(C)[:, None] + 1e-6)
        d = (q - V(*NOSE)) * V(1, .8, .7) + V(0, .01, -.03); d = d / (ln(d)[:, None] + 1e-6); k = smooth(.54, .62, q[:, 1]) * smooth(.22, .32, q[:, 2]); d[:, 0] *= s; C = mix(C, d, k)
        d = q - V(*EYE); r = ln(d); d = d / (r[:, None] + 1e-6); d[:, 0] *= s; C = mix(C, d, smooth(.060, .036, r))
        u = q - V(*EAR); d = u + V(.050, .020, 0); d[:, 1] -= .035 * smooth(.0, .6, n[:, 2]); d = d / (ln(d)[:, None] + 1e-6); d[:, 0] *= s; C = mix(C, d, smooth(.112, .088, ln(u)))                                  # tufts: away from the head, on the open side falling down
        C = C - n * np.einsum('ij,ij->i', C, n)[:, None]; return C * .22
    m.furmap = furmap; m.flowmap = flowmap; no = [h(*(V(*NOSE) + NT @ V(0, a, .004))) for a in (-.024, 0, .024)]
    m.bare = [(no, .0300, .0085), (h(*EYE), ER * HS + .0030, .012), (hl(m.lips), .0050, .010, .06)] + [([a, e], .0095, .005) for a, e in m.claws]; m.gloss = [(no, .0290, .005, .17)] + [([a, e], .009, .004, .45) for a, e in m.claws]; m.thin = dict(ear=.10, ear2=.15)
    e = h(*EYE); near = [(no[1], .070, 1.35)] + [(c, R_, k) for R_, k in ((.055, 1.5), (.11, 1.3)) for c in (e, (-e[0], e[1], e[2]))] + [(h(0, .600, .500), .12, 1.4), (h(0, .660, .455), .34, 1.45)]
    m.meta = dict(focus=near, gait=dict(cad=2.95, reach=.24, back=.25, bounce=.078, pitch=10, flex=14, roll=11, flop=.85, wag=0, tail=0, bound=.13, lead=.15, duty=.31, head=.74, lidOpen=62, crouch=.008), look=dict(dense=15.5, lean=.66, pupil=.70, fuzz=1.08, plush=.86))
    return m
def paint(top, shade, white, spot, back, inner, nose=(.120, .104, .108), claws=(.150, .125, .120), rim=(.33, .30, .30), belly=None):
    top, shade, white, spot, back, inner, nose, claws, rim = [V(*a) for a in (top, shade, white, spot, back, inner, nose, claws, rim)]; R = frame(EARN)
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); g = unh(q); w = fbm(p * 9, 3, 2) - .5; e2 = fbm(p * 27, 2, 5) - .5; e = w * .05 + e2 * .03; nq = n * np.stack([np.sign(p[:, 0]) + (p[:, 0] == 0), np.ones(len(p)), np.ones(len(p))], 1).astype(F)
        head = smooth(.11, .17, (y - .480) * .72 + (z - .190) * .70); c = mix(np.broadcast_to(top, p.shape), shade, smooth(.36, .85, fbm(p * 6, 3) + .40 * smooth(.30, .14, y))); c = mix(c, back, .55 * smooth(.45, .60, y + w * .05) * smooth(.16, .02, z) * (1 - head))
        # white: chin and chest, the inside of the arms, the belly
        ch = smooth(.014, -.014, ln((q - V(0, .400, .270)) * V(1, .60, .9)) - .112 + e) * smooth(.12, .17, z); ch = np.maximum(ch, .9 * smooth(-.25, -.75, nq[:, 1] + w * .5) * smooth(.20, .26, y) * smooth(-.27, -.20, z) * (1 - head)); ch = np.maximum(ch, .85 * smooth(.108, .080, x + e * .4) * smooth(.36, .30, y) * smooth(.06, .11, y) * smooth(-.25, -.55, nq[:, 0]))
        cn = smooth(.012, -.012, ln((g - V(0, .548, .428)) * V(.82, 1.05, .80)) - .070 + e * .5) * head; c = mix(c, white, np.maximum(ch * (1 - head * .6), cn))
        # the bottom: pale below, pale dapples above
        a = smooth(-.10, -.20, z) * (1 - head); d = np.full(len(p), 9., F)
        wp = p[:, :2] + np.stack([fbm(p * 26 + 1.7, 2, 61) - .5, fbm(p * 26 + 9.1, 2, 62) - .5], 1) * .060
        for sx, sy, r in SPOTS: d = np.minimum(d, ln((wp - V(sx, sy)) * V(1, .74)) - r)
        low = smooth(.020, -.020, ln((q - V(0, .225, -.300)) * V(.74, 1, .8)) - .098 + e * 1.7); c = mix(c, back, .35 * a * smooth(.24, .30, y)); c = mix(c, spot, a * np.clip(np.maximum(smooth(.010, -.008, d + e2 * .030) * mix(.62, .95, smooth(.48, .36, y)), low * .88), 0, 1))
        # face: paler round the muzzle and above the eyes, a dark thin rim, the ears
        c = mix(c, white, .55 * head * smooth(.052, .030, ln((g - V(.074, .738, .405)) * V(.8, 1.2, .6)) + e * .3)); c = mix(c, white, .50 * head * smooth(.075, .050, ln((g - V(0, .600, .470)) * V(.85, 1, .8)) + e * .3)); c = mix(c, shade, .40 * smooth(.045, .034, ln(g - V(*EYE))))
        u = (g - V(*EAR)) @ R; rad = ln(u[:, :2]); on = smooth(.110, .096, rad) * smooth(.060, .045, np.abs(u[:, 2])) * smooth(.104, .128, g[:, 0] + e * .3); fr = smooth(-.05, .40, nq @ norm(EARN)); c = mix(c, back, on * (1 - fr) * .5); up_ = u[:, 1] / np.maximum(rad, .02); c = mix(c, white, on * fr * .96 * np.maximum(smooth(.074, .052, rad + e * .5 - .010 * (u[:, 0] < 0)), smooth(.1, -.5, up_ + w))); c = mix(c, white, on * .62 * smooth(.062, .080, rad + e * .4)); c = mix(c, inner, on * fr * .50 * smooth(.030, .010, rad))
        # nose of black leather, mouth, eyes, claws
        k = (g - V(*NOSE)) @ NT / V(*NR); d = ln(k); lt = fbm(p * V(60, 60, 60), 2, 41) - .5; c = mix(c, nose * (1 + lt * .30)[:, None], smooth(1.20, 1.09, d)); c = mix(c, nose * .30, smooth(.0110, .0070, ln((g - V(.0165, .6110, .5195)) * V(1, .75, .6))))
        c = mix(c, V(.070, .056, .055), smooth(ER + .0062, ER + .0030, ln(g - V(*EYE))) * .95); l = near_line(g, m.lips); c = mix(c, inner * V(.88, .74, .72), smooth(.011, .004, l) * smooth(.062, .046, x) * .28); c = mix(c, V(.17, .125, .12), smooth(.0058, .0026, l) * .92 * smooth(.062, .050, x))
        cl = np.min([near_line(q, [a, b]) for a, b in m.claws], 0); return mix(np.clip(c, 0, 1), claws, smooth(.0115, .0088, cl))
    return f
LOOKS = {
    'a': dict(zh='银灰', en='Silver grey', color=paint((.640, .640, .660), (.500, .498, .520), (.965, .955, .935), (.930, .922, .905), (.560, .555, .575), (.840, .710, .680)), iris=(.080, .038, .016), lid=(.260, .255, .275)),
    'b': dict(zh='棕灰', en='Brown grey', color=paint((.580, .490, .410), (.440, .360, .295), (.950, .915, .855), (.900, .850, .770), (.500, .395, .310), (.800, .640, .570), nose=(.130, .100, .092), claws=(.140, .105, .090)), iris=(.090, .042, .016), lid=(.195, .130, .085)),
    'c': dict(zh='奶油灰', en='Cream grey', color=paint((.880, .850, .805), (.780, .740, .690), (.985, .975, .950), (.985, .975, .955), (.800, .755, .700), (.900, .760, .710), nose=(.235, .185, .180), claws=(.340, .280, .260)), iris=(.085, .042, .020), lid=(.400, .325, .270)),
}
