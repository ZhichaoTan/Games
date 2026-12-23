"""Fox cub. Slim and light on long black-stockinged legs, a wedge of a face with a fine muzzle, white cheeks and bib, very big ears with black backs, and a brush of a tail as long as the body, white at the end."""
from sdfkit import *
EYE = (.0660, .7570, .4325); LOOK = (.36, .05, .93); ER = .0310; NOSE = (0, .7060, .5760)
PHIL = [(0, .6950, .5830), (0, .6700, .5760)]; LIPS = [(0, .6720, .5740), (.0085, .6660, .5700), (.0180, .6620, .5600), (.0280, .6620, .5420), (.0370, .6660, .5200), (.0440, .6725, .4980), (.0500, .6800, .4780), (.0560, .6860, .4620)]
TAIL = [(0, .490, -.290), (0, .462, -.390), (0, .458, -.500), (0, .492, -.620), (0, .556, -.730), (0, .634, -.815)]; TR = [.036, .052, .074, .086, .076, .040]
EARB, EART, EARS, EARW = (.090, .826, .306), (.152, 1.042, .326), (.88, -.34, .30), .072
def along(q, pts):
    """how far along a line (0..1) and how far from it each point is"""
    P = np.array(pts, F); s = np.concatenate([[0], np.cumsum(ln(P[1:] - P[:-1]))]); d = np.full(len(q), 9., F); t = np.zeros(len(q), F)
    for i in range(len(P) - 1):
        ba = P[i + 1] - P[i]; k = np.clip((q - P[i]) @ ba / float(ba @ ba), 0, 1.3 if i == len(P) - 2 else 1); x = ln(q - P[i] - k[:, None] * ba); w = x < d; d = np.where(w, x, d); t = np.where(w, s[i] + k * (s[i + 1] - s[i]), t)
    return t / s[-1], d
PROF = ([0, .12, .30, .50, .70, .88, 1], [.95, 1, .95, .78, .52, .23, .03])
def ear(q):
    """place on the ear: along (0 foot .. 1 tip), across (-1 inner .. 1 outer edge), in front of it, the way it faces"""
    b, t = V(*EARB), V(*EART); L = float(ln(t - b)); ay = norm(t - b); ax = norm(V(*EARS) - ay * float(ay @ V(*EARS))); az = np.cross(ax, ay); d = q - b; u = d @ ay / L; return u, d @ ax / (EARW * np.interp(np.clip(u, 0, 1), *PROF) + 1e-4), d @ az, az
def model():
    m = Model('fox')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .475, -.200)); m.bone('spine', 'hips', (0, .490, -.03)); m.bone('chest', 'spine', (0, .485, .130))
    m.bone('neck', 'chest', (0, .555, .205)); m.bone('head', 'neck', (0, .665, .285)); m.bone('jaw', 'head', (0, .662, .390))
    m.bone('ear', 'head', (.100, .850, .308), mirror=True); m.bone('ear2', 'ear', (.128, .945, .317), mirror=True)
    m.bone('tail', 'hips', (0, .495, -.295)); m.bone('tail2', 'tail', (0, .458, -.480)); m.bone('tail3', 'tail2', (0, .500, -.640))
    m.bone('farm', 'chest', (.072, .405, .155), mirror=True); m.bone('fleg', 'farm', (.077, .250, .112), mirror=True); m.bone('fpaw', 'fleg', (.077, .078, .142), mirror=True)
    m.bone('thigh', 'hips', (.070, .430, -.215), mirror=True); m.bone('shank', 'thigh', (.082, .272, -.138), mirror=True); m.bone('hock', 'shank', (.082, .162, -.272), mirror=True); m.bone('hpaw', 'hock', (.082, .054, -.244), mirror=True)
    # slim body, tucked belly
    m.add(ell((0, .478, -.190), (.108, .118, .140)), 'hips', 0); m.add(ell((0, .485, -.03), (.103, .106, .20)), 'spine', .10); m.add(ell((0, .468, .125), (.109, .135, .135)), 'chest', .10)
    m.add(ell((0, .500, .195), (.092, .112, .088)), 'chest', .08); m.add(cone((0, .530, .160), (0, .665, .275), .106, .100), 'neck', .09)
    # head: low broad skull, wide cheeks, a narrow muzzle
    m.add(ell((0, .748, .318), (.138, .118, .124)), 'head', .06); m.add(ell((.084, .710, .338), (.079, .069, .078)), 'head', .05, mirror=True); m.add(ell((0, .795, .368), (.090, .052, .072)), 'head', .05)
    m.add(cone((0, .712, .405), (0, .6930, .5350), .066, .0320), 'head', .05); m.add(ell((.0170, .6830, .5400), (.0225, .0205, .0330)), 'head', .016, mirror=True); m.add(cone((0, .662, .395), (0, .6590, .5180), .048, .0220), 'jaw', .022)
    m.add(ell(NOSE, (.0215, .0165, .0160)), 'head', .008); m.cut(ell((.0118, NOSE[1] - .0030, NOSE[2] + .0140), (.0045, .0050, .0065), rot(0, 0, -20)), .008, mirror=True)
    m.lips, m.phil = m.line(LIPS), m.line(PHIL); m.cut(chain(m.lips[np.linspace(0, len(m.lips) - 1, 9).astype(int)], [.0022, .0021, .0020, .0019, .0018, .0014, .0010, .0005, .0001]), .010, mirror=True)
    m.cut(ball((EYE[0] + .0006, EYE[1] + .0022, EYE[2] + .0022), ER * 1.07 + .0004), .008, mirror=True)
    m.add(leaf(EARB, EART, EARS, EARW, .0160, cup=.40, bend=.05, prof=lambda u: np.interp(np.clip(u, 0, 1), *PROF)), 'ear', .034, mirror=True); m.add(ell((.138, .985, .318), (.020, .026, .009)), 'ear2', .02, mirror=True)
    for i, j, b in ((0, 3, 'tail'), (2, 5, 'tail2'), (4, 6, 'tail3')): m.add(chain(TAIL[i:j], TR[i:j], .03), b, .03)
    # long fine legs, small neat paws
    m.add(cone((.062, .425, .150), (.074, .262, .118), .066, .0380), 'farm', .05, mirror=True); m.add(cone((.074, .262, .118), (.077, .098, .142), .0345, .0280), 'fleg', .03, mirror=True); m.add(ell((.078, .038, .164), (.0365, .0310, .0480)), 'fpaw', .025, mirror=True)
    m.add(ell((.064, .405, -.195), (.066, .128, .104)), 'thigh', .06, mirror=True); m.add(cone((.076, .295, -.160), (.082, .172, -.264), .054, .0290), 'shank', .045, mirror=True); m.add(cone((.082, .172, -.264), (.082, .072, -.244), .0275, .0265), 'hock', .022, mirror=True); m.add(ell((.083, .036, -.218), (.0360, .0300, .0490)), 'hpaw', .025, mirror=True)
    for b, x0, z in (('fpaw', .078, .200), ('hpaw', .083, -.181)):
        for dx, dz in ((-.0240, -.009), (-.0085, .002), (.0085, .002), (.0240, -.009)): m.add(ell((x0 + dx, .0230, z + dz), (.0118, .0180, .0220)), b, .006, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = (0, .74, .39)
    m.fur = dict(hips=.036, spine=.034, chest=.040, neck=.050, head=.022, jaw=.012, ear=.012, ear2=.010, tail=.056, tail2=.082, tail3=.088, farm=.024, fleg=.012, fpaw=.009, thigh=.033, shank=.018, hock=.011, hpaw=.009)
    m.flow = dict(hips=(0, -.30, -1), spine=(0, -.30, -1), chest=(0, -.55, -.8), neck=(0, -.70, -.7), head=(0, .25, -1), jaw=(0, -.4, -1), ear=(.3, 1, 0), ear2=(.3, 1, 0), tail=(0, -.30, -1), tail2=(0, .20, -1), tail3=(0, .70, -.8), farm=(0, -1, -.35), fleg=(0, -1, -.1), fpaw=(0, -.5, .8), thigh=(0, -.9, -.5), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.4, .8))
    def inside(q, n): u, s, f, az = ear(q); return smooth(.05, .45, n @ az) * smooth(-.02, .06, u) * (np.abs(s) < 1.15) * (f > -.02), u, s
    def furmap(q, n):
        cheek = smooth(.095, .03, ln((q - V(.140, .690, .318)) * V(.8, 1, 1)) - .01); muzzle = smooth(.135, .050, ln((q - V(0, .690, .535)) * V(1, 1, .75))); i, u, s = inside(q, n)
        return (1 + 1.15 * cheek + .45 * smooth(.12, .02, ln(q - V(0, .54, .27)))) * (1 - .66 * muzzle) * (1 + 1.7 * i * smooth(.1, -.6, s) * smooth(.75, .30, u) + .3 * i * smooth(.2, .9, s))
    def flowmap(v, n, C):
        q = v.copy(); q[:, 0] = np.abs(q[:, 0]); s = np.sign(v[:, 0]) + (v[:, 0] == 0); C = C / (ln(C)[:, None] + 1e-6); nq = n.copy(); nq[:, 0] *= s
        d = (q - V(*NOSE)) * V(1, 1, .7) + V(0, .02, -.03); d = d / (ln(d)[:, None] + 1e-6); k = smooth(.60, .67, q[:, 1]) * smooth(.22, .32, q[:, 2]) * smooth(.88, .84, q[:, 1]); d[:, 0] *= s; C = mix(C, d, k)
        d = q - V(*EYE); r = ln(d); d = d / (r[:, None] + 1e-6); d[:, 0] *= s; C = mix(C, d, smooth(.062, .038, r))
        i, u, e = inside(q, nq); return mix(C, np.stack([.8 * s, np.full(len(v), .85), np.full(len(v), .15)], 1).astype(F), i * smooth(.2, -.4, e))
    m.furmap = furmap; m.flowmap = flowmap
    m.bare = [(NOSE, .0215, .009), (EYE, .0335, .012), (m.lips, .0040, .010, .08), (m.phil, .003, .008, .12)]; m.gloss = [(NOSE, .0175, .004, 1.0), ((.009, NOSE[1], NOSE[2]), .0160, .004, 1.0)]; m.thin = dict(ear=.35, ear2=.5)
    near = [(NOSE, .055, 1.4)] + [(c, R, k) for R, k in ((.058, 1.5), (.12, 1.35)) for c in (EYE, (-EYE[0], EYE[1], EYE[2]))] + [((0, .685, .530), .12, 1.5), ((0, .725, .430), .32, 1.6)]
    m.meta = dict(focus=near, gait=dict(cad=3.5, reach=.31, back=.33, bounce=.062, pitch=8, flex=20, roll=3, flop=.7, head=.88, tail=1.25, wag=.8, tailUp=16, tailRest=-2, lidOpen=54), look=dict(dense=11, lean=.74, pupil=.68))
    return m
def paint(top, shade, white, socks, earback, tip, smudge, grizzle=None, side=None, bib=1., tailmix=.35, inner=(.80, .62, .54), earfur=None, rim=(.085, .065, .060)):
    top, shade, white, socks, earback, tip, smudge, inner, rim = [V(*a) for a in (top, shade, white, socks, earback, tip, smudge, inner, rim)]; side = V(*side) if side else top; earfur = V(*earfur) if earfur else white
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); sg = np.sign(p[:, 0]); nq = n.copy(); nq[:, 0] *= sg; w = fbm(p * 9, 3, 2) - .5; g = fbm(p * 27, 2, 5) - .5; e = w * .06 + g * .03
        hd = smooth(.60, .65, y + .35 * (z - .28)) * smooth(.17, .24, z); t, dt = along(q, TAIL); tl = smooth(-.285, -.325, z) * smooth(.36, .40, y + .25 * np.maximum(-z - .30, 0))
        c = mix(np.broadcast_to(side, p.shape), top, smooth(.40, .54, y + e)); c = mix(c, shade, smooth(.34, .78, fbm(p * 6, 3) + .30 * np.clip(n[:, 1], 0, 1)) * (1 - .6 * hd))
        if grizzle: a, lo, hi, am, fine = grizzle; k = fbm(p * V(150, 150, 70), 2, 21); r = smooth(lo, hi, y - .30 * z + e) * (1 - hd * .72); c = mix(c, V(*a), r * am * (.30 + .30 * w)); c = mix(c, V(*a), smooth(.42, .72, k + .25 * w) * r * fine)
        c = mix(c, white, smooth(.405, .355, y + e - .03 * smooth(.02, .2, z)) * smooth(.085, .05, x + .3 * e) * bib * (1 - tl))                                                  # belly
        c = mix(c, white, smooth(.185, .240, z + e * .8) * smooth(.665, .62, y) * smooth(.118, .080, x + .20 * (.62 - y)) * bib)                                                     # bib
        lim = np.where(z > -.03, .285, .235); k = smooth(.030, -.030, y - lim + e - .10 * smooth(.0, .06, z - .13) * (z > 0)); c = mix(c, socks, k * (1 - tl))
        c = mix(c, shade, tl * tailmix * smooth(.25, .7, t)); c = mix(c, tip, tl * smooth(.735, .790, t + e * .7))
        # face: the colour runs down the bridge of the nose to a point, white below
        yb = .7180 - .012 * smooth(.070, .120, x) + .018 * smooth(.120, .160, x) - .004 * smooth(.50, .56, z); wf = smooth(.007, -.007, y - yb + e * .35) * hd; c = mix(c, white, wf)
        c = mix(c, smudge, smooth(.0170, .0060, near_line(q, m.sm) + e * .12) * .80 * hd)
        c = mix(c, white, smooth(.017, .008, ln((q - V(.048, .797, .425)) * V(.8, 1.2, .5)) + e * .1) * hd * .35)
        # ears
        u, s, fr, az = ear(q); on = smooth(.0, .04, u) * smooth(.83, .855, y) * smooth(.028, .045, x); ff = smooth(-.10, .35, nq @ az); bk = on * (1 - ff) * smooth(.12, .26, u + e * .9); c = mix(c, earback, bk)
        c = mix(c, inner, on * ff * smooth(.03, .10, u) * .75); c = mix(c, earfur, on * ff * np.clip(smooth(.30, -.25, s + e * 1.5) + .5 * smooth(.62, .92, s), 0, 1) * smooth(.95, .70, u)); c = mix(c, earback, on * ff * np.maximum(smooth(.84, .98, np.abs(s) + e), smooth(.84, .95, u)) * .85)
        # nose, eyes, mouth
        c = mix(c, V(.115, .092, .092), smooth(.0250, .0215, ln((q - V(*NOSE)) * V(1, 1.28, 1.32)))); c = mix(c, V(.035, .026, .026), smooth(.0075, .0045, ln((q - V(.0118, NOSE[1] - .003, NOSE[2] + .0135)) * V(1, .85, .6))))
        c = mix(c, rim, smooth(.0372, .0336, ln(q - V(*EYE))) * .95); k = near_line(q, m.corner); c = mix(c, rim, smooth(.0062, .0025, k) * .9)
        l = near_line(q, m.lips); c = mix(c, V(.15, .10, .09), smooth(.0056, .0024, l) * .92 * smooth(.066, .052, x)); return mix(c, V(.15, .10, .09), smooth(.0040, .0015, near_line(q, m.phil)) * .8)
    def g(p, n, m):
        if not hasattr(m, 'sm'): m.sm = m.line([(.044, .738, .452), (.036, .722, .478), (.029, .712, .505)]); m.corner = m.line([(.044, .744, .452), (.036, .735, .464)])
        return f(p, n, m)
    return g
LOOKS = {
    'a': dict(zh='赤狐', en='Red', color=paint((.900, .465, .170), (.790, .345, .105), (.985, .960, .915), (.145, .108, .100), (.120, .092, .090), (.988, .968, .930), (.44, .225, .125), side=(.925, .560, .270), grizzle=((.975, .700, .420), .36, .52, .10, .30)), iris=(.25, .095, .014), lid=(.60, .125, .020)),
    'b': dict(zh='北极白', en='Arctic', color=paint((.945, .905, .840), (.880, .825, .755), (.990, .982, .960), (.915, .865, .795), (.800, .740, .680), (.988, .978, .955), (.80, .735, .67), tailmix=.3, grizzle=((.985, .975, .950), .30, .50, .3, .55), inner=(.86, .70, .64), rim=(.11, .09, .09)), iris=(.12, .055, .018), lid=(.70, .64, .56)),
    'c': dict(zh='银狐', en='Silver', color=paint((.205, .200, .215), (.130, .125, .138), (.560, .560, .580), (.120, .112, .118), (.105, .098, .104), (.980, .970, .950), (.095, .088, .092), grizzle=((.74, .75, .78), .30, .50, 1.0, .80), bib=.55, tailmix=.7, inner=(.42, .34, .33), earfur=(.60, .60, .62), rim=(.075, .065, .068)), iris=(.20, .085, .014), lid=(.030, .029, .033)),
}
