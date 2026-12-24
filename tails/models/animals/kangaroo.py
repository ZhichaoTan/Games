"""Kangaroo joey. Leans forward on two big hind legs with very long feet, small hands held before the chest, a thick tail as long as the body, tall soft ears, a slender face with big dark eyes and lashes, a hint of the pouch. Hops on the hind legs (meta gait roo=1); the front leg bones are its arms."""
from sdfkit import *
TRIS = 8200
S, HY, HZ = 1.16, .842, .188                                                                     # the head is drawn around its joint, then scaled as one piece
def h(x, y, z): return (x * S, HY + (y - .800) * S, HZ + (z - .280) * S)
def r(*a): return tuple(S * i for i in a)
def unh(p): return np.stack([np.abs(p[..., 0]) / S, .800 + (p[..., 1] - HY) / S, .280 + (p[..., 2] - HZ) / S], -1)
EYE = h(.0725, .8420, .3800); ER = .0378; LOOK = (.69, .06, .72); NOSE = h(0, .7815, .5180)
_f = norm(LOOK); _x = norm(np.cross((0, 1, 0), _f)); _y = np.cross(_f, _x)
def lid(a, u, o):
    """a point round the eye: a = degrees (0 the outer corner, 90 above), u = how far from the middle, o = how far in front, both in parts of the ball"""
    a = np.radians(a); return tuple(float(i) for i in V(*EYE) + (_x * np.cos(a) + _y * np.sin(a)) * u * ER + _f * o * ER)
LASH = [(66, .0150), (45, .0205), (25, .0240), (6, .0225)]
def lash(a, L, n=5):
    """one lash of the upper lid: a thin hair that leaves the rim and bends up"""
    b = V(*lid(a, 1.00, .44)); a = np.radians(a); out = _x * np.cos(a) + _y * np.sin(a); t = np.linspace(-.25, 1, n)[:, None]; return b + (out * .80 + _f * .42) * L * t + _y * (.55 * L) * np.maximum(t, 0) ** 2
def lash_mesh():
    """the lashes as small cones: they are too fine for the distance function"""
    P, T = [], []
    for sd in (1, -1):
        for a, L in LASH:
            c = lash(a, L); d = norm(c[-1] - c[0]); e = norm(np.cross(d, _f)); g = np.cross(d, e); k = sum(map(len, P)); w = np.linspace(.0034, .0016, len(c) - 1)
            ring = [c[i] + (e * np.cos(q) + g * np.sin(q)) * w[i] for i in range(len(c) - 1) for q in (.5, 2.6, 4.7)]; P.append(np.array(ring + [c[-1]], F) * V(sd, 1, 1)); m = len(c) - 2
            t = [(3 * i + j, 3 * i + (j + 1) % 3, 3 * i + 3 + j) for i in range(m) for j in range(3)] + [(3 * i + (j + 1) % 3, 3 * i + 3 + (j + 1) % 3, 3 * i + 3 + j) for i in range(m) for j in range(3)] + [(3 * m + j, 3 * m + (j + 1) % 3, 3 * m + 3) for j in range(3)]
            v = P[-1]; q = np.array(t); o = np.cross(v[q[:, 1]] - v[q[:, 0]], v[q[:, 2]] - v[q[:, 0]]); mid = (v[q].mean(1) - (c * V(sd, 1, 1)).mean(0)); s = (o * (mid - np.outer(mid @ (d * V(sd, 1, 1)), d * V(sd, 1, 1)))).sum(); T.append((q if s > 0 else q[:, ::-1]) + k)
    return np.concatenate(P), np.concatenate(T).astype(np.int32)
NOST = h(.0200, .7775, .5270)
PHIL = [h(0, .7680, .5300), h(0, .7570, .5290), h(0, .7470, .5240)]
LIPS = [h(0, .7470, .5240), h(.0125, .7422, .5190), h(.0270, .7408, .5040), h(.0380, .7450, .4820), h(.0455, .7530, .4580), h(.0505, .7630, .4360)]
TAIL = [(0, .380, -.180), (0, .328, -.300), (0, .264, -.430), (0, .206, -.545), (0, .160, -.660), (0, .128, -.775), (0, .108, -.880)]; TR = [.080, .064, .052, .044, .037, .030, .019]
EARB, EART, EARX, EARW = h(.046, .890, .276), h(.112, 1.092, .240), (.86, -.04, -.50), .0490
def ear_w(u): return np.where(u < .44, .46 + .54 * smooth(-.04, .44, u), np.clip(1 - (np.clip(u - .44, 0, 1) / .572) ** 2, 0, 1) ** .66)
def ear_x(u): return .008 * np.sin(np.pi * np.clip(u, 0, 1) ** .85)
def ear(u0, u1, t=.0105, bend=-.05):
    """an ear between two heights: a tube at the root, a long open spoon higher up"""
    a, b = V(*EARB), V(*EART); L = float(np.linalg.norm(b - a)); ay = norm(b - a); ax = norm(V(*EARX) - ay * float(ay @ V(*EARX))); az = np.cross(ax, ay); R = np.stack([ax, ay, az], 1).astype(F)
    def f(p):
        q = (p - a) @ R; u = q[..., 1] / L; uc = np.clip(u, 0, 1); ww = EARW * np.maximum(ear_w(uc), .04); x = q[..., 0] - ear_x(uc); s = x / EARW; cup = .95 - .55 * smooth(0, .8, uc)
        z = q[..., 2] - bend * L * uc * uc - cup * s * s * EARW + .010 * (1 - uc); dx = np.abs(x) - ww; dy = np.maximum(u0 * L - q[..., 1], q[..., 1] - u1 * L); k = np.clip(np.abs(x) / ww, 0, 1)
        dz = np.abs(z) / np.sqrt(1 + (2 * cup * np.clip(s, -1.3, 1.3)) ** 2) - t * (1.25 - .45 * uc) * (1 - .35 * k * k); ex, ey, ez = np.maximum(dx, 0), np.maximum(dy, 0), np.maximum(dz, 0)
        return (np.sqrt(ex * ex + ey * ey + ez * ez) + np.minimum(np.maximum(np.maximum(dx, dy), dz), 0)) * .8 - .0012
    f.box = (np.minimum(a, b) - .08, np.maximum(a, b) + .08); f.R = R; f.L = L; return f
EAR = ear(0, 1)
def trim(v):
    """thinning the mesh leaves a nibbled rim on a thin ear: moves the points beside the rim exactly onto its outline"""
    sg = np.where(v[:, :1] < 0, -1, 1) * V(1, 0, 0) + V(0, 1, 1); q = (v * sg - V(*EARB)) @ EAR.R; u = q[:, 1] / EAR.L; w = lambda t: EARW * ear_w(np.clip(t, 0, 1)); sl = (w(u + .004) - w(u - .004)) / (.008 * EAR.L); x = q[:, 0] - ear_x(np.clip(u, 0, 1)); k = 1 / np.sqrt(1 + sl * sl)
    e = (np.abs(x) - w(u)) * k; ok = (u > .14) & (u < .98) & (e > -.0060) & (e < .01) & (np.abs(q[:, 2]) < .07); m = np.where(ok, .0015 - e, 0); q[:, 0] += np.sign(x) * k * m; q[:, 1] -= sl * k * m; return ((q @ EAR.R.T + V(*EARB)) * sg).astype(F)
def on_ear(q):
    """height along the ear 0..1, distance from its middle line 0..1 (rim), and 1 on the ear, 0 elsewhere"""
    e = (q - V(*EARB)) @ EAR.R; u = e[..., 1] / EAR.L; x = np.abs(e[..., 0] - ear_x(u)); return u, x / (EARW * np.maximum(ear_w(np.clip(u, 0, 1)), .05)), smooth(.05, .16, u) * smooth(.075, .058, x) * smooth(.070, .052, np.abs(e[..., 2]))
def dist(m, q, *bones):
    """how far a point is from the parts that belong to these bones"""
    d = np.full(len(q), 9., F)
    for a in m.parts:
        if a['op'] == '+' and a['bone'] in bones: d = np.minimum(d, a['f'](q))
    return d
POUCH = [(0, .394, .110), (.022, .397, .106), (.042, .409, .098), (.055, .428, .088), (.060, .448, .078)]
def model():
    m = Model('kangaroo')
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .410, -.105)); m.bone('spine', 'hips', (0, .505, -.035)); m.bone('chest', 'spine', (0, .605, .040))
    m.bone('neck', 'chest', (0, .705, .100)); m.bone('head', 'neck', (0, HY, HZ)); m.bone('jaw', 'head', h(0, .772, .375))
    m.bone('ear', 'head', h(.050, .905, .272), mirror=True); m.bone('ear2', 'ear', h(.078, .990, .258), mirror=True)
    m.bone('tail', 'hips', TAIL[0]); m.bone('tail2', 'tail', TAIL[2]); m.bone('tail3', 'tail2', TAIL[4])
    m.bone('farm', 'chest', (.078, .655, .078), mirror=True); m.bone('fleg', 'farm', (.106, .548, .070), mirror=True); m.bone('fpaw', 'fleg', (.076, .530, .180), mirror=True)
    m.bone('thigh', 'hips', (.082, .405, -.105), mirror=True); m.bone('shank', 'thigh', (.122, .318, .066), mirror=True); m.bone('hock', 'shank', (.106, .062, -.128), mirror=True); m.bone('hpaw', 'hock', (.101, .031, .070), mirror=True)
    # a pear that leans forward: heavy behind and below, narrow at the shoulders
    m.add(ell((0, .398, -.100), (.128, .150, .138), rot(38)), 'hips', 0); m.add(ell((0, .478, -.034), (.122, .152, .124), rot(38)), 'spine', .09); m.add(ell((0, .440, .014), (.098, .102, .092)), 'hips', .07)
    m.add(ell((0, .588, .046), (.097, .120, .098), rot(36)), 'chest', .09); m.add(ell((.040, .640, .066), (.052, .068, .058)), 'chest', .05, mirror=True)
    m.add(cone((0, .655, .072), (0, .770, .146), .086, .070), 'neck', .07); m.add(cone((0, .770, .146), h(0, .826, .296), .069, .072), 'neck', .05)
    m.pouch = m.line(POUCH);  m.add(ell((0, .366, .062), (.072, .038, .044), rot(-30)), 'hips', .035); m.cut(chain(m.pouch[::5], list(np.linspace(.0040, .0005, len(m.pouch[::5])))), .022, mirror=True)
    # head: a small round skull, a long muzzle, deep and blunt at the end
    m.add(ell(h(0, .848, .314), r(.0880, .0820, .0930)), 'head', .05); m.add(ell(h(.044, .838, .352), r(.0460, .0540, .0600)), 'head', .04, mirror=True); m.add(ell(h(.040, .787, .350), r(.0460, .0500, .0690)), 'head', .045, mirror=True)
    m.add(ell(h(0, .894, .318), r(.0600, .0340, .0600)), 'head', .04); m.add(cone(h(0, .820, .392), h(0, .7865, .4780), .0600 * S, .0435 * S), 'head', .045); m.add(ell(h(0, .7780, .4900), r(.0400, .0320, .0330)), 'head', .02)
    m.add(ell(h(.0190, .7590, .4950), r(.0265, .0215, .0275)), 'head', .014, mirror=True); m.add(cone(h(0, .765, .375), h(0, .7430, .4760), .0440 * S, .0255 * S), 'jaw', .018); m.add(ell(NOSE, r(.0280, .0155, .0130)), 'head', .009)
    m.pad = [NOSE, (.0135 * S, NOSE[1] - .0010, NOSE[2] - .0020)]; m.lips, m.phil = m.line(LIPS), m.line(PHIL); m.cut(chain(PHIL, [.0014, .0020, .0020]), .006); m.cut(chain(m.lips[np.linspace(0, len(m.lips) - 1, 9).astype(int)], [.0022, .0022, .0022, .0021, .0020, .0016, .0011, .0006, .0001]), .010, mirror=True); m.cut(ell(NOST, r(.0052, .0068, .0085), rot(0, 0, -32)), .007, mirror=True)
    m.cut(ball((EYE[0] + .004, EYE[1], EYE[2] + .003), ER + .0008), .018, mirror=True)
    # soft lids
    m.lash = [lid(a, u, o) for a, u, o in ((150, .99, .46), (112, 1.03, .46), (75, 1.05, .44), (40, 1.07, .41), (12, 1.10, .36), (-6, 1.20, .24))]
    m.add(chain([lid(a, u, o) for a, u, o in ((140, 1.16, .18), (95, 1.26, .20), (45, 1.24, .14), (5, 1.22, .02))], [.0070, .0110, .0100, .0060]), 'head', .022, mirror=True); m.add(chain([lid(a, u, o) for a, u, o in ((205, 1.10, .22), (265, 1.16, .20), (320, 1.14, .12))], [.0060, .0085, .0060]), 'head', .022, mirror=True)
    m.add(ear(-.08, .54), 'ear', .028, mirror=True); m.add(ear(.52, 1.0), 'ear2', .0, mirror=True)
    # the tail: as thick as an arm at the root, then slowly thinner
    m.add(cone((0, .400, -.110), TAIL[1], .104, TR[1]), 'tail', .05); m.add(chain(TAIL[1:3], TR[1:3]), 'tail', .03); m.add(chain(TAIL[2:5], TR[2:5]), 'tail2', .02); m.add(chain(TAIL[4:], TR[4:]), 'tail3', .02)
    # arms: thin, bent, the hands hang down
    m.add(cone((.074, .655, .076), (.105, .552, .068), .041, .0290), 'farm', .035, mirror=True); m.add(cone((.105, .550, .070), (.077, .532, .176), .0275, .0185), 'fleg', .022, mirror=True); m.add(ell((.073, .519, .192), (.0165, .0220, .0150), rot(-28)), 'fpaw', .014, mirror=True)
    for dx, dy, dz in ((-.0125, -.0330, .012), (-.0040, -.0390, .016), (.0045, -.0380, .015), (.0125, -.0310, .009)): m.add(cone((.073 + dx * .7, .512, .197), (.0725 + dx, .512 + dy, .197 + dz), .0062, .0048), 'fpaw', .004, mirror=True)
    # legs: a big haunch, a long shin, and a foot as long as the head
    m.add(ell((.092, .372, -.072), (.074, .122, .128), rot(-16)), 'thigh', .05, mirror=True); m.add(cone((.102, .358, -.030), (.121, .318, .062), .084, .054), 'thigh', .05, mirror=True)
    m.add(cone((.121, .308, .056), (.108, .092, -.108), .049, .0265), 'shank', .035, mirror=True); m.add(ell((.116, .235, -.006), (.036, .070, .040), rot(36)), 'shank', .03, mirror=True)
    m.add(ell((.106, .055, -.134), (.0255, .0330, .0290)), 'hock', .02, mirror=True); m.add(cone((.106, .044, -.128), (.101, .034, .058), .0260, .0285), 'hock', .02, mirror=True)
    m.add(cone((.099, .033, .062), (.0965, .0245, .138), .0275, .0195), 'hpaw', .014, mirror=True); m.add(cone((.119, .030, .050), (.1260, .0195, .100), .0165, .0130), 'hpaw', .008, mirror=True); m.add(cone((.078, .028, .046), (.0745, .0185, .086), .0130, .0105), 'hpaw', .008, mirror=True)
    m.claw = [((.0962, .0225, .152), (.0955, .0105, .178), .0105, .0040), ((.1272, .0165, .108), (.1290, .0080, .126), .0078, .0032), ((.0740, .0150, .092), (.0735, .0075, .108), .0062, .0028)]
    for a, b, q, w in m.claw: m.add(cone(a, b, q, w), 'hpaw', .004, mirror=True)
    m.eyes = [dict(c=EYE, r=ER, look=LOOK)]; m.head = h(0, .82, .42)
    m.fur = dict(hips=.026, spine=.026, chest=.026, neck=.025, head=.0135, jaw=.011, ear=.0085, ear2=.0075, tail=.021, tail2=.016, tail3=.017, farm=.0165, fleg=.0110, fpaw=.0055, thigh=.024, shank=.0150, hock=.0100, hpaw=.0085)
    def furmap(q, n):
        u, wd, on = on_ear(q); inn = smooth(-.05, .4, n @ EAR.R[:, 2]); f = 1 - on * np.maximum(.35 * inn * smooth(.70, .30, wd), .75 * smooth(.66, .96, wd))
        f = f * mix(.35, 1, smooth(.046, .088, ln(q - V(*EYE)))) * mix(.55, 1, smooth(.035, .10, ln(q - V(*h(0, .765, .500))))) * mix(.30, 1, smooth(.006, .034, near_line(q, m.pouch)))
        return f * (1 + .35 * smooth(.09, .02, ln((q - V(0, .60, .125)) * V(1, .7, 1))))
    m.furmap = furmap
    m.flow = dict(hips=(0, -.75, -.75), spine=(0, -.85, -.60), chest=(0, -.90, -.45), neck=(0, -1, -.35), head=(0, .35, -1), jaw=(0, -.3, -1), ear=(.25, 1, -.05), ear2=(.25, 1, -.05), tail=(0, -.45, -1), tail2=(0, -.40, -1), tail3=(0, -.20, -1), farm=(0, -1, 0), fleg=(-.2, -.35, 1), fpaw=(0, -1, .4), thigh=(0, -1, -.35), shank=(0, -1, -.55), hock=(0, -.4, .9), hpaw=(0, -.3, 1))
    def flow(p, n, C):
        """next to an eye the hair points away from it"""
        d = p - V(*EYE) * np.stack([np.sign(p[:, 0]), np.ones(len(p)), np.ones(len(p))], 1); l = ln(d); d = d - n * np.einsum('ij,ij->i', d, n)[:, None]; k = (smooth(.076, .046, l) * .8)[:, None]; return C * (1 - k) + d / np.maximum(ln(d), 1e-3)[:, None] * k
    m.flowmap = flow
    m.bare = [(m.pad, .0200, .009), (EYE, ER + .0020, .014), (m.lips, .0055, .011, .05), (m.phil, .003, .008, .1), (m.pouch, .0030, .014, .40)] + [([tuple(i) for i in lash(a, L)], .0042, .003) for a, L in LASH] + [((a, b), .011, .010) for a, b, _, _ in m.claw]
    m.gloss = [([NOSE, (.0050 * S, NOSE[1], NOSE[2])], .0125, .006, .9)] + [((a, b), .0095, .005, .55) for a, b, _, _ in m.claw]; m.focus = [(h(0, .765, .500), .105, 2.1)]; m.thin = dict(ear=.45, ear2=.65)
    m.meta = dict(gait=dict(roo=1, lidOpen=62), look=dict(dense=16, lean=.80, pupil=.72, plush=.72))
    snap, mesh = m.snap, m.mesh
    def snap2(v, it=3):
        if len(v) < 2000: return snap(v, it)
        q = v * np.where(v[:, :1] < 0, V(-1, 1, 1), V(1, 1, 1)); d = np.min([near_line(q, lash(a, L)) for a, L in LASH], 0); hold = (d < .0045) & (m.sdf(v) > .0012); return np.where(hold[:, None], v, trim(snap(v, it))).astype(F)
    def mesh2(h=.01): (v, f), (a, b) = mesh(h), lash_mesh(); return np.concatenate([v, a]).astype(F), np.concatenate([f, b + len(v)]).astype(np.int32)
    m.snap, m.mesh = snap2, mesh2
    return m
AXIS = [((.26, -.215), (.40, -.105)), ((.40, -.105), (.60, .045)), ((.60, .045), (.72, .115)), ((.72, .115), (.90, .215))]
def paint(top, back, under, face, muzzle, stripe, ear_out, ear_in, paws, feet, tip, claw=(.13, .105, .10), nose=(.095, .078, .076), line=(.17, .115, .095), rim=(.095, .070, .064), cheek=.9):
    top, back, under, face, muzzle, stripe, ear_out, ear_in, paws, feet, tip, claw, nose, line, rim = [V(*a) for a in (top, back, under, face, muzzle, stripe, ear_out, ear_in, paws, feet, tip, claw, nose, line, rim)]
    def f(p, n, m):
        sg = np.where(p[:, 0] < 0, -1, 1).astype(F)[:, None] * V(1, 0, 0) + V(0, 1, 1); q = p * sg; nq = n * sg; x, y, z = q.T; g = unh(p); gx, gy, gz = g.T; w = fbm(p * 11, 3, 2) - .5; w2 = fbm(p * V(30, 30, 14), 3, 7) - .5
        body, neck, leg, arm, tail, head = dist(m, q, 'hips', 'spine', 'chest'), dist(m, q, 'neck'), dist(m, q, 'thigh', 'shank', 'hock', 'hpaw'), dist(m, q, 'farm', 'fleg', 'fpaw'), dist(m, q, 'tail', 'tail2', 'tail3'), dist(m, q, 'head', 'jaw', 'ear', 'ear2')
        trunk = np.minimum(body, neck); on = lambda a, *b: smooth(.010, -.010, a - np.minimum.reduce(b)); hd, lg, ar, tl = on(head, trunk, arm), on(leg, trunk, tail), on(arm, trunk, head), on(tail, trunk, leg)
        # which way is the belly: across the leaning body, forward and down
        best = np.full(len(p), 9., F); vy = np.zeros(len(p), F); vz = np.zeros(len(p), F)
        for (y0, z0), (y1, z1) in AXIS: dy, dz = y1 - y0, z1 - z0; L = np.hypot(dy, dz); t = np.clip(((y - y0) * dy + (z - z0) * dz) / (L * L), 0, 1); d = np.hypot(y - y0 - t * dy, z - z0 - t * dz); k = d < best; best[k] = d[k]; vy[k] = -dz / L; vz[k] = dy / L
        front = n[:, 1] * vy + n[:, 2] * vz
        c = mix(np.broadcast_to(top, p.shape), back, np.clip(smooth(.30, -.75, front + w * .8) * .70 + .30 * w2, 0, 1)); pale = smooth(.12, .52, front + w * .30 + w2 * .15); c = mix(c, under, pale * (1 - hd) * (1 - ar) * (1 - tl) * (1 - lg))
        c = mix(c, under, lg * smooth(.05, .60, -nq[:, 0] + .30 * nq[:, 2] + w * .3) * smooth(.10, .20, y) * .92); c = mix(c, under, tl * smooth(.25, .80, -n[:, 1] + w * .3) * .75)
        c = mix(c, back * .82, (1 - hd) * smooth(.45, .95, w2 + .5) * .20 * (1 - pale)); po = near_line(q, m.pouch); c = mix(c, stripe, smooth(.026, .010, po) * .6); c = mix(c, mix(top, line, .35), smooth(.0095, .0025, po) * .62 * smooth(.062, .036, x))
        # hands and feet: darker toward the fingers and toes; the end of the tail
        c = mix(c, under, ar * smooth(.05, .65, -nq[:, 0] * .8 - nq[:, 1] * .5 + w * .3) * .6); c = mix(c, paws, ar * smooth(.095, .165, z + (.56 - y) * .5 + w * .03) * .92); c = mix(c, feet, lg * smooth(.150, .075, y + w * .05) * .85); c = mix(c, paws, lg * smooth(.060, .125, z + w * .05) * smooth(.070, .050, y) * .75)
        s = np.clip((-z - .60) / .28, 0, 1); c = mix(c, tip, tl * smooth(.10, .80, s + w * .5) * .85)
        # face: a dark bridge, a pale stripe from the lip to under the eye, a pale throat
        c = mix(c, face, hd * .85); c = mix(c, back, hd * smooth(.050, .010, gx + w * .02) * smooth(.84, .89, gy + w * .03) * .40); c = mix(c, muzzle, hd * smooth(.036, .010, gx + w * .012) * smooth(.395, .490, gz + w * .03) * smooth(.770, .788, gy + w * .01) * .60)
        c = mix(c, under, hd * smooth(.772, .742, gy + w * .02 - .20 * np.maximum(gz - .48, 0)) * .95); ck = near_line(g, [(.030, .764, .505), (.046, .778, .455), (.057, .788, .405), (.066, .790, .365)]); c = mix(c, stripe, hd * smooth(.0190, .0070, ck + w * .008 + .09 * np.maximum(.40 - gz, 0)) * cheek)
        c = mix(c, stripe, hd * smooth(.0620, .0470, ln((q - V(*EYE)) * V(1, .95, .9)) + w * .012) * .45)
        u, wd, one = on_ear(q); inn = one * smooth(-.05, .35, nq @ EAR.R[:, 2]); c = mix(c, ear_out, one * .85); c = mix(c, ear_in, inn * smooth(1.02, .62, wd + w * .2)); c = mix(c, stripe, inn * smooth(.55, .90, wd + w * .3) * .85); c = mix(c, back * .75, one * np.maximum(smooth(.95, 1.02, wd) * .5, smooth(.90, .99, u)) * .7)
        ey = ln(q - V(*EYE)); la = near_line(q, m.lash); c = mix(c, rim, smooth(ER + .0070, ER + .0025, ey) * .95); c = mix(c, rim * .55, smooth(.0062, .0036, la) * .95); c = mix(c, V(.060, .046, .042), smooth(.0062, .0050, np.min([near_line(q, lash(a, L)[1:]) for a, L in LASH], 0)) * (m.sdf(p) > .0006))
        c = mix(c, nose, smooth(.0212, .0180, near_line(q, m.pad) + w * .003)); c = mix(c, nose * .38, smooth(.0092, .0050, ln((q - V(*NOST)) * V(1.15, .9, .6)))); c = mix(c, line * .75, smooth(.0066, .0030, near_line(q, m.lips)) * .92 * smooth(.066, .054, x)); c = mix(c, nose, smooth(.0046, .0017, near_line(q, m.phil)) * .85)
        for a, b, w0, _ in m.claw: c = mix(c, claw, smooth(.0045, .0005, near_line(q, [a, b]) - w0 * .92) * (z > a[2] - .008))
        return c
    return f
LOOKS = {
    'a': dict(zh='红棕', en='Red', color=paint((.735, .480, .345), (.600, .375, .265), (.965, .905, .815), (.715, .475, .345), (.360, .245, .195), (.975, .930, .860), (.640, .435, .325), (.925, .700, .610), (.310, .210, .170), (.810, .630, .485), (.440, .285, .205)), iris=(.070, .032, .014), lid=(.28, .12, .055)),
    'b': dict(zh='灰袋鼠', en='Grey', color=paint((.625, .600, .585), (.505, .480, .468), (.905, .885, .855), (.545, .515, .500), (.235, .210, .205), (.900, .880, .850), (.455, .425, .410), (.820, .640, .580), (.185, .160, .155), (.520, .490, .470), (.170, .150, .150)), iris=(.070, .034, .016), lid=(.13, .11, .10)),
    'c': dict(zh='奶白', en='Cream', color=paint((.960, .900, .805), (.905, .820, .700), (.988, .970, .935), (.955, .890, .795), (.880, .770, .665), (.990, .975, .945), (.950, .850, .770), (.950, .655, .620), (.900, .725, .640), (.945, .860, .760), (.880, .770, .640), claw=(.52, .40, .36), nose=(.800, .490, .460), line=(.55, .36, .30), rim=(.36, .22, .19)), iris=(.085, .042, .020), lid=(.72, .56, .42)),
}
