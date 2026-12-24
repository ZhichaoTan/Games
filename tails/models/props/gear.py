"""Third batch of small things that every world shares: items, snacks of the new animals, things for the new ways to play, a raised path, a raft and a rope way.
Made for cool phones: every round thing has the smallest number of sides that still looks round; clean borders between colours come from `crisp`, not from more triangles."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fun import *
RAD = np.radians; COR, SUN, TUR, CRM = V(.95, .24, .18), V(1.0, .74, .16), V(.07, .60, .66), V(.99, .94, .80); TAU = 2 * pi
# ---------- helpers
def crisp(m, C):
    """gives every corner of every triangle its own colour: C (triangles, 3) or (triangles, 3, 3); the light stays smooth"""
    m.solid(); i = m.f.reshape(-1); C = np.asarray(C, F); C = np.repeat(C[:, None], 3, 1) if C.ndim == 2 else C; o = m.copy(); [setattr(o, k, getattr(m, k)[i]) for k in Mesh.K]; o.f = np.arange(len(i)).reshape(-1, 3); o.c = np.clip(C.reshape(-1, 3), 0, 1); return o
def ringed(pr, cols, n=14, mat='plain', uvk=1.0, sharp=42, **k):
    """turned on a wheel like lathe; every strip has its own colour, or a pair (lower edge, upper edge)"""
    m = lathe(pr, (1, 1, 1), n, mat, sharp=sharp, **k); s = np.concatenate([np.full(n * ((pr[i][0] > 1e-6) + (pr[i + 1][0] > 1e-6)), i) for i in range(len(pr) - 1)]).astype(int); up = (m.f // (n + 1) - s[:, None])[..., None]; c = A([[q, q] if np.ndim(q) == 1 else q for q in cols], float)[s]; m.uv *= uvk; m = crisp(m, c[:, None, 0] * (1 - up) + c[:, None, 1] * up); return clean(m) if mat == 'plain' else m
def cells(P, C, mat='plain', uvk=1.0, sharp=70, **k):
    """like sheet, with one colour for each cell: C broadcasts to (rows - 1, columns - 1, 3)"""
    P = A(P, float); m, n = P.shape[:2]; g = sheet(P, (1, 1, 1), mat, uvk, sharp=sharp, **k); p = P.reshape(-1, 3); i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).reshape(-1); f = np.concatenate([np.stack([i, i + n, i + n + 1], 1), np.stack([i, i + n + 1, i + 1], 1)]); ok = np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-7; c = (np.zeros((m - 1, n - 1, 3)) + C).reshape(-1, 3); g = crisp(g, np.concatenate([c, c])[ok]); return clean(g) if mat == 'plain' else g
def look(m, d):
    """turns the front of a sheet towards d"""
    a, b, c = (m.v[m.f[:, i]] for i in range(3))
    if np.cross(b - a, c - a).sum(0) @ A(d, float) < 0: m.f = m.f[:, ::-1]
    return m
def facing(m, d):
    """turns the whole sheet so that it looks along the directions d (one for each triangle, or one for all) and works its normals out again"""
    if np.einsum('ij,ij->i', np.cross(m.v[m.f[:, 1]] - m.v[m.f[:, 0]], m.v[m.f[:, 2]] - m.v[m.f[:, 0]]), np.zeros((len(m.f), 3)) + d).sum() < 0: m.f = m.f[:, ::-1]
    m.nn = None; return m.solid()
def follow(m):
    """turns every triangle to the side its given normals look to"""
    a, b, c = (m.v[m.f[:, i]] for i in range(3)); w = np.einsum('ij,ij->i', np.cross(b - a, c - a), m.nn[m.f].sum(1)) < 0; m.f[w] = m.f[w][:, ::-1]; return m
def poly(o, c, up=(0, 1, 0), **k): o = A(o, float); n = len(o); return clean(look(Mesh(o, [(0, i, i + 1) for i in range(1, n - 1)], c, nn=np.zeros((n, 3)) + unit(A(up, float)), **k), up))
def flatpaw(s, c, at, n=(9, 6), **k):
    """a painted paw print, lying flat, toes to +Z"""
    o = []
    for i, ((x, y), a, b, t) in enumerate(PAD): m = n[0] if i == 0 else n[1]; th = np.arange(m) / m * TAU + pi / 2; r = 1 + (.10 * cos(3 * (th - pi / 2)) if i == 0 else 0); e = RAD(t); q = np.stack([cos(th) * a * r, sin(th) * b * r], 1) @ A([[cos(e), sin(e)], [-sin(e), cos(e)]]) + A([x, y]); o.append(poly(np.stack([-q[:, 0] * s + at[0], q[:, 0] * 0 + at[1], q[:, 1] * s + at[2]], 1), c, **k))
    return join(*o)
def slab(w, h, d, c, at=(0, 0, 0), hide='', mat='wood', uvk=1.0, grain=None, **k):
    """a plain board without the sides nobody sees: hide = letters out of 'xXyYzZ' (small letter = the side at the lower end)"""
    m = box(w, h, d, tuple(c), 0, mat, grain=grain, sharp=30, **k); m.f = m.f[[('xXyYzZ'[i // 2]) not in hide for i in range(12)]]; m.uv *= uvk; m.solid(); return m.move(*at)
def dome(r, c, at, n, k=8, high=1.0, gloss=.8, c1=None, **q):
    """half a ball on a surface that looks along n: 3 k triangles. high = height against the radius; c at its foot, c1 on top"""
    a = np.arange(k) / k * TAU; e = RAD(50); T = S.frame(n); R3 = [(1, 0, 1, .0), (cos(e), sin(e) * high, cos(e), sin(e) / high)]; v = np.concatenate([np.stack([cos(a) * x, sin(a) * x, a * 0 + z], 1) for x, z, _, _ in R3] + [[[0, 0, high]]]) * r; nn = np.concatenate([np.stack([cos(a) * x, sin(a) * x, a * 0 + z], 1) for _, _, x, z in R3] + [[[0, 0, 1]]]); f = [t for i in range(k) for j in [(i + 1) % k] for t in ((i, j, k + j), (i, k + j, k + i), (k + i, k + j, 2 * k))]; m = clean(Mesh(v @ T.T + A(at), f, c, nn=unit(nn) @ T.T, gloss=gloss, **q))
    if c1 is not None: m.c = mix(np.broadcast_to(V(*c), m.v.shape), V(*c1), np.repeat(A([0, .7, 1]), [k, k, 1])).astype(F)
    return m
def ring3(p, r, c, n=3, **k): return tube(p, r, c, n, caps=False, sharp=89, **k)               # a thin wire or rope: three sides are enough
# ---------- items
def board():
    """a skateboard, nose to +Z; feet stand at y = .17"""
    o = roundrect(.44, 1.05, .205, 5); y = lambda z: .17 + 2.7 * np.maximum(0, np.abs(z) - .30) ** 2; lay = lambda d, h: (lambda q: np.stack([q[:, 0], y(q[:, 1]) + h, q[:, 1]], 1))(inset(o, d) if d else o); W0, W1 = V(.80, .48, .20), V(.98, .68, .34); L = [lay(.034, 0), lay(.010, 0), lay(0, -.011), lay(0, -.031), lay(.012, -.042)]; P = np.stack([np.concatenate([q, q[:1]]) for q in L])
    rim = cells(P, A([W1, W1, COR, W0])[:, None], 'wood', 2.6, sharp=50, gloss=.35); rim.uv = rim.uv[:, ::-1]; rim = out(rim); i = [15, 16, 17, 18, 19, 0, 1, 2, 3, 4]; j = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5]; lad = lambda q: np.stack([q[i], q[j]], 1); top = look(crumb(sheet(lad(L[0]), V(.30, .28, .33), sharp=80, gloss=.12), 2.2, 'stone'), (0, 1, 0)); bot = clean(look(sheet(lad(L[-1]), TUR, sharp=80, gloss=.5), (0, -1, 0))); m = [rim, top, bot, flatpaw(.27, (1.0, .80, .30), (0, .1735, -.02), glow=.10)]
    for z in (-.265, .265):
        m += [brass(tube([(-.13, .060, z), (-.055, .078, z), (.055, .078, z), (.13, .060, z)], [.016, .028, .028, .016], STEEL, 5, caps=False), STEEL, .62), clean(slab(.12, .045, .13, V(.62, .67, .74), (0, .085, z), 'Y', gloss=.8))]
        for x, c in ((-1, SUN if z < 0 else V(.60, .34, .84)), (1, COR if z < 0 else V(.20, .68, .36))): m.append(ringed([(0, -.026), (.062, -.026), (.062, .026), (.026, .036), (0, .036)], [c * .6, (c * .92, c), (c, c * 1.08), CRM], 10, sharp=50, gloss=.45).turn(0, 0, -90 * x).move(x * .172, .062, z))
    m = join(*m); m.glow += .06; return item(m)
def mush():
    """a violet cap with a cream spiral: the skin of the cap is one long band that winds down from the top. It leans a little to +Z, dizzy as it is"""
    n, T, q = 14, 2.25, A([0, .40, .70, 1.0]); pr = line([(0, .300), (.115, .288), (.225, .235), (.300, .146), (.320, .058), (.292, .0)], 60); d = np.concatenate([[0], np.cumsum(np.linalg.norm(pr[1:] - pr[:-1], axis=1))]); d /= d[-1]; k = np.arange(int((T + 1) * n) + 1); t = np.clip((k[:, None] / n + q[None] - 1) / T, 0, 1); a = k[:, None] / n * TAU; r, y = np.interp(t, d, pr[:, 0]), np.interp(t, d, pr[:, 1]); V0, V1 = V(.36, .08, .58), V(.72, .34, .94)
    P = np.stack([cos(a) * r, y, sin(a) * r], -1); dr, dy = np.interp(t, d, np.gradient(pr[:, 0], d)), np.interp(t, d, np.gradient(pr[:, 1], d)); cap = follow(cells(P, A([[1, 1, 1], [0, 0, 0], [0, 0, 0]])[None], nn=unit(np.stack([-dy * cos(a), dr, -dy * sin(a)], -1)).reshape(-1, 3).astype(F), gloss=.62)); h = smooth(.0, .28, cap.v[:, 1]); cap.c = np.where(cap.c[:, :1] > .5, mix(np.broadcast_to(V(.95, .80, .64), cap.v.shape), V(1.0, .95, .80), smooth(.0, .18, cap.v[:, 1])), mix(np.broadcast_to(V0, cap.v.shape), V1, h)).astype(F)
    b = np.arange(n + 1) / n * TAU; gl = cells([np.stack([cos(b) * r_, b * 0 + y_, sin(b) * r_], 1) for r_, y_ in ((.292, .0), (.256, -.014), (.09, .030))], np.stack([np.zeros((n, 3)) + V0 * .8, mix(np.zeros((n, 3)) + V(.80, .62, .78), V(.98, .90, .88), np.arange(n) % 2)]), sharp=40); S0, S1 = V(.84, .68, .58), V(.995, .95, .86); cap = join(cap, look(gl, (0, -1, 0))).turn(17, 0, -5).move(0, .318, 0)
    st = out(ringed([(0, 0), (.110, 0), (.146, .040), (.134, .110), (.104, .205), (.098, .290), (.100, .350)], [S0 * .8, (S0 * .8, S0), (S0, S0 * .4 + S1 * .6), (S0 * .4 + S1 * .6, S1), (S1, S1), (S1, S0)], 10, sharp=80, gloss=.12)); m = join(cap, st); m.glow += .10; return item(stand(m, .62), 1)
def pepper():
    W0, W1, DK, B0 = V(.50, .22, .09), V(.90, .52, .23), V(.24, .10, .05), V(1, 1, 1); pr = [(0, 0), (.143, 0), (.150, .046), (.112, .074), (.087, .145), (.086, .225), (.124, .330), (.106, .362), (.106, .386), (.133, .410), (.139, .445), (.120, .497), (.080, .528), (.032, .542), (.027, .551), (.053, .578), (.037, .607), (0, .620)]; col = [DK, (W0, W1), (W1, DK), (DK, W0), (W0, W1 * .94), (W1 * .94, W1), (W1, DK), B0, (DK, W1 * .94), (W1 * .94, W1), (W1, W1), (W1, W1 * .94), (W1 * .94, DK), B0, B0, B0, B0]
    m = ringed(pr, col, 13, 'wood', 3.0, sharp=62, gloss=.55); br = (m.c > .97).all(1); mt = metal(GOLD, .70)(m.v, m.nn); m.c = np.where(br[:, None], mt, m.c).astype(F); m.gloss = np.where(br, .95, m.gloss).astype(F); m.mat = np.where(br, 0, m.mat); m.glow = np.where(br, .10, .05).astype(F); o = [m]
    for x, z, r in ((.200, .075, .037), (.255, .150, .029)): o.append(clean(blob(r, (.20, .13, .11), (x, r * .9, z), 0, .18, 3, int(x * 99), gloss=.35)).vary(.3, 30))
    return item(join(*o))
def bounce():
    """six gores of coloured rubber with fat cream seams, round the origin"""
    R0, g, w = .402, 6, .031; th = RAD(np.linspace(17, 163, 7)); o = []; sp = lambda a: np.stack([cos(a) * sin(th)[:, None], np.zeros_like(a) + cos(th)[:, None], sin(a) * sin(th)[:, None]], -1); e = np.minimum(w / (R0 * sin(th)), pi / g * .86)
    for i in range(g):
        a0, a1 = i / g * TAU, (i + 1) / g * TAU; P = sp(np.linspace(a0 + e, a1 - e, 4, axis=1)); o.append(follow(sheet(P * R0, [COR, SUN, TUR][i % 3], gloss=.50, nn=P.reshape(-1, 3).astype(F)))); P = sp(np.stack([a0 - e, a0 + e * 0, a0 + e], 1)); X = A([-sin(a0), 0, cos(a0)]); N = P + X * A([-.8, 0, .8])[None, :, None]; o.append(follow(sheet(P * A([R0 - .001, .4215, R0 - .001])[None, :, None], CRM, gloss=.45, nn=unit(N).reshape(-1, 3).astype(F))))
    for s in (0, 180): c = COR if s else SUN; o.append(ringed([(.152, .368), (.136, .408), (.070, .418), (0, .424)], [CRM, CRM, c], 11, sharp=50, gloss=.5).turn(s, 0, 0))
    m = clean(join(*o)); m.leaf += .12; m.glow += .07; return item(m.turn(38, 0, 24))
def rainbow():
    """six padded ribbons, front and back; the shade of each one makes it look round"""
    cols = [V(.95, .18, .18), V(1.0, .52, .12), V(1.0, .84, .20), V(.34, .76, .26), V(.16, .54, .95), V(.56, .30, .85)]; a = np.linspace(0, pi, 14); r = np.linspace(.355, .130, 7); y0, h, ky = .115, .058, 1.08; o = []; e = np.stack([cos(a), sin(a) * ky, a * 0], 1); tl = RAD(38); n3 = lambda s, z: np.stack([cos(a) * s, sin(a) * s, a * 0 + z], 1)
    for i, c in enumerate(cols):
        for s in (-1, 1): o.append(follow(sheet(np.stack([e * q + A([0, y0, s * h]) for q in (r[i], r[i + 1])]), c, gloss=.45, nn=np.concatenate([n3(sin(tl), s * cos(tl)), n3(-sin(tl), s * cos(tl))]).astype(F))))
    for q, c, s in ((r[0], cols[0], 1), (r[-1], cols[-1], -1)): o.append(follow(sheet(np.stack([e * q + A([0, y0, z]) for z in (-h, h)]), c * .94, gloss=.4, nn=np.concatenate([n3(s, 0)] * 2).astype(F))))
    o = [clean(join(*o))]; o[0].glow += .26
    for s in (-1, 1): c = clean(sdf(model(S.ball((s * .255, .112, 0), .105), (S.ball((s * .345, .082, .010), .080), .03), (S.ball((s * .180, .080, .012), .078), .03), (S.ell((s * .262, .042, 0), (.140, .048, .105)), .03)), 80, .02, color=lambda v, n: mix(np.broadcast_to(V(.66, .74, .95), v.shape), V(.985, .985, .99), smooth(-.45, .45, n[:, 1])))); c.leaf += .3; c.glow += .16; o.append(c)
    m = stand(join(*o)); return item(m.scale(.85 / np.ptp(m.v[:, 0])))
E0, E1, E2 = V(.20, .12, .08), V(.40, .26, .165), V(.58, .41, .27)                              # fresh earth: deep, middle, dry
def soil(m, seed=0, k=2.0, h=.35): return crumb(m.paint(lambda v, n: mix(mix(np.broadcast_to(E0, v.shape), E1, smooth(-.35, .55, n[:, 1] + .5 * v[:, 1] / h)), E2, smooth(.45, .95, .55 * n[:, 1] + .9 * fbm(v * 7, 2, seed)))), k, 'plaster')
def earth(rx, rz, h, tris, k=16, seed=0, r=(.075, .15), push=0.0):
    """a heap of loose earth, lump beside lump; push leans it to +Z"""
    q = R(seed); P = [(S.ell((0, -.02, push * .5), (rx * .80, h * .80, rz * .80)), 0)]
    for i in range(k): t = np.sqrt((i + .6) / k); a = i * 2.39996 + seed; rr = q.uniform(*r); x, z = cos(a) * t * (rx - rr * .85), sin(a) * t * (rz - rr * .85); P.append((S.ell((x, max(.02, h * (1 - t * t) ** .8 - rr * .75), z + push * (1 - t)), (rr * q.uniform(.95, 1.2), rr * q.uniform(.8, 1.0), rr * q.uniform(.95, 1.2))), .018))
    m = sdf(model(*P), tris, .024); lo, hi = m.v.min(0), m.v.max(0); m.v = ((m.v - (lo + hi) / 2 * V(1, 0, 1)) * V(2 * rx / (hi[0] - lo[0]), h / hi[1], 2 * rz / (hi[2] - lo[2]))).astype(F); m.v[:, 1] = np.maximum(m.v[:, 1], -.05); return soil(m, seed, h=h)
def clod(r, at, seed): return soil(blob((r * 1.15, r * .85, r), E1, at, 0, .20, 1.7, seed, sharp=50), seed, h=2)
def tuft(at, k, L, seed, w=.016, sw=.25): q = R(seed); a = q.uniform(0, TAU, k); D = np.stack([cos(a) * .5, a * 0 + 1, sin(a) * .5], 1); m = leaflets(np.zeros((k, 3)) + A(at) + np.stack([cos(a), a * 0, sin(a)], 1) * .02, D, np.stack([cos(a), a * 0 + .3, sin(a)], 1), L * q.uniform(.7, 1.15, k), w, (.26, .50, .12), (.62, .82, .26), bend=-.12, leaf=.7, seed=seed); return m.swayby(lambda v: sw * np.clip((v[:, 1] - at[1]) / L, 0, 1))
def mound():
    """earth that is pushed up from below: steep in front (+Z), a low tail behind"""
    m = earth(.575, .60, .36, 235, 17, 3, push=.10); o = [m]; T = lambda x, z: float(m.v[np.argsort(np.hypot(m.v[:, 0] - x, m.v[:, 2] - z))[:4], 1].max())
    for i, (x, z, r) in enumerate(((-.30, .50, .058), (.47, .38, .050), (.10, -.58, .046))): o.append(clod(r, (x, r * .5, z), i))
    for i, (x, z) in enumerate(((-.40, -.22), (.40, -.26), (.20, .16))): o.append(tuft((x, max(0, T(x, z) - .05), z), 3, .19, 5 + i))
    m = join(*o); return dict(mesh=m, meta=dict(two=1, aofar=.8))
def mole():
    """looks to -Z over the edge of its hole, a lamp on its yellow helmet"""
    F0, F1, MZ, PK, PK1 = V(.27, .20, .22), V(.50, .39, .40), V(.86, .70, .62), V(.93, .44, .46), V(1.0, .68, .64)
    M = model(S.ell((0, .24, -.01), (.172, .27, .155)), (S.ell((0, .455, .025), (.155, .145, .148)), .07), (S.cone((0, .440, .10), (0, .418, .235), .088, .040), .05), (S.ball((.070, .415, .110), .058), .04), (S.ball((-.070, .415, .110), .058), .04), (S.cone((.135, .33, .02), (.192, .262, .125), .052, .044), .04), (S.cone((-.135, .33, .02), (-.192, .262, .125), .052, .044), .04))
    b = clean(sdf(M, 300, .02, color=lambda v, n: mix(mix(np.broadcast_to(F0, v.shape), F1, smooth(-.5, .8, n[:, 1] + .3 * n[:, 2])), MZ, np.maximum(smooth(.135, .20, v[:, 2]) * (np.abs(v[:, 0]) < .12), smooth(.10, .17, v[:, 2]) * smooth(.36, .31, v[:, 1]) * (np.abs(v[:, 0]) < .10))), gloss=.18)); b.leaf += .25; o = [b, dome(.042, PK, (0, .425, .258), (0, .18, 1), 8, .9, .8, PK1)]
    for s in (-1, 1):
        n = unit(A([s * .45, .12, .9])); e = M.snap(V(s * .066, .487, .15)[None], 12)[0]; o += [dome(.0235, (.07, .05, .06), e - n * .006, n, 7, 1.0, 1.0), dot(.0075, (1, 1, 1), e + n * .0155 + A([.006, .009, 0]), n, 5, rise=.2)]
        d = unit(A([s * .25, .55, .80])); h = A([s * .195, .262, .150]); o.append(dome(.062, PK, h, d, 8, .62, .35, PK1)); g = A([-.9, -.3, .3, .9]); dn = unit(A([s * .12, -.62, .78])); sd = np.cross(d, dn); B = h + sd * g[:, None] * .046 + dn * (.052 - .018 * np.abs(g))[:, None]; o.append(clean(spikes(B, dn + sd * g[:, None] * .35, .052, .014, (.97, .88, .76), (1.0, .97, .90), leaf=0)))
        w = A([[s * .030, .428, .235]] * 3); wd = A([[s * 1, y, .15] for y in (.28, 0, -.26)]); sl = unit(wd) * .125; up = A([0, .0032, 0]); o.append(clean(Mesh(np.stack([w - up, w + up, w + sl], 1).reshape(-1, 3), np.arange(9).reshape(-1, 3), (.96, .92, .88), nn=np.zeros((9, 3), F) + V(0, 0, 1))))
    Y0, Y1 = V(.90, .50, .06), V(1.0, .80, .18); hm = ringed([(.206, .000), (.168, .012), (.164, .070), (.120, .142), (.050, .172), (0, .176)], [(Y0, Y1), (Y0, Y1), (Y1, Y1), (Y1, Y1 * 1.03), Y1 * 1.03], 12, sharp=50, gloss=.7); hm.v[:, 2] = np.where(hm.v[:, 2] > 0, hm.v[:, 2] * 1.10, hm.v[:, 2]); un = look(ringed([(.206, 0), (.160, -.004)], [Y0 * .6], 12), (0, -1, 0)); lp = [ringed([(.040, -.03), (.052, .034), (.040, .040)], [(STEEL * .6, STEEL), V(.98, .99, 1.0)], 10, sharp=40, gloss=.95), dome(.042, V(1.0, .80, .36), (0, .034, 0), (0, 1, 0), 10, .35, 1.0, V(1.0, .97, .76))]; lp[1].glow += .95; lp = join(*lp).turn(90, 0, 0).move(0, .080, .176)
    hm = join(hm, un, lp).turn(-9, 0, 0).move(0, .528, .020); o.append(hm); m = join(*o).turn(0, 180, 0); m.glow += .07; g = earth(.40, .39, .25, 210, 14, 8, (.075, .115)); o = [m, g] + [clod(r, (x, r * .5, z), 20 + i) for i, (x, z, r) in enumerate(((.33, -.24, .042), (-.26, -.33, .036)))] + [tuft((x, .03, z), 3, .15, 30 + i) for i, (x, z) in enumerate(((-.33, .10), (.34, .02)))]
    m = join(*o); k = float(.72 / m.v[:, 1].max()); m.scale(k); return dict(mesh=m, meta=dict(two=1, aofar=1.0, halo=[(0, .625 * k, -.24 * k, .9, (1.0, .72, .28))]))
def clock():
    """a pocket watch, its dial looks to -Z"""
    n = 20; G = V(1.0, .70, .20); br = lambda pr, k, sh=40: brass(ringed(pr, [(1, 1, 1)] * (len(pr) - 1), k, sharp=sh), G, .70, .10); a = np.arange(n) / n * TAU; IN = V(.10, .20, .42); fl = lambda q, z, cc, g=.3: poly([(x, y, z) for x, y in q], cc, (0, 0, 1), gloss=g)
    dl = dome(.170, V(.97, .90, .75), (0, 0, .022), (0, 0, 1), n, .02, .5); dl.f = dl.f[2::3]; dl.v[n:2 * n] = dl.v[:n]; dl.c[-1] = V(1.0, .985, .93); dl.glow += .16; o = [br([(0, -.062), (.13, -.053), (.208, -.014), (.208, .016), (.186, .045), (.169, .024)], n, 45).turn(90, 0, 0), dl, br([(.022, .200), (.020, .224), (.044, .230), (.044, .260), (0, .270)], 8)]
    t = np.linspace(-.42 * pi, 1.42 * pi, 8); o.append(brass(ring3(np.stack([cos(t) * .052, sin(t) * .052 + .300, t * 0], 1), .0118, G, 4), G, .72, .10)); p = line([(.034, .336, .0), (.130, .368, .012), (.222, .300, .02), (.258, .180, .02), (.262, .075, .015)], 6); T = unit(np.gradient(p, axis=0)); t = np.arange(7) / 6 * TAU
    for i in range(6): X = T[i]; Y = unit(np.cross([0, 0, 1.0], X)); W = Y * cos(.5 + i * pi / 2) + A([0, 0, 1.0]) * sin(.5 + i * pi / 2); o.append(brass(ring3(p[i] + np.outer(cos(t) * .046, X) + np.outer(sin(t) * .026, W), .0098, G), G, .72, .12))      # links, each one a quarter turn on
    o.append(br([(0, -.05), (.024, -.022), (.022, .010), (0, .04)], 6, 60).move(.262, -.010, .015)); o = [bake_ao(clean(join(*o)), 40, .6, False)]
    for i in range(12): b = pi / 2 - i / 12 * TAU; d, w = A([cos(b), sin(b)]), A([-sin(b), cos(b)]) * (.0100 if i % 3 == 0 else .0058); r0 = .112 if i % 3 == 0 else .132; o.append(fl([d * r0 - w, d * .155 - w, d * .155 + w, d * r0 + w], .0275, IN if i % 3 == 0 else V(.44, .30, .26)))
    b = np.linspace(pi / 2, pi / 2 - RAD(62), 5); o.append(fl([(0, 0)] + [(cos(x) * .100, sin(x) * .100) for x in b], .0265, V(.99, .56, .42)))
    for g, L, w, z in ((152, .090, .0135, .034), (28, .128, .0105, .038)): d = A([cos(RAD(g)), sin(RAD(g))]); w = A([-d[1], d[0]]) * w; o.append(fl([d * -.026, d * L * .55 - w, d * L, d * L * .55 + w], z, IN, .6))
    o.append(dome(.0165, GOLD, (0, 0, .034), (0, 0, 1), 6, .7, 1.0, GOLD1)); return item(stand(join(*o).turn(0, 180, 0).turn(0, 0, -4), .60), 1, noao=True)
def shrink():
    """a round flask, its light comes from the drink itself; the tag hangs on the side of -Z"""
    L0, L1, GL, G1 = V(.36, .16, .92), V(.34, .50, 1.0), V(.70, .80, .96), V(.90, .95, 1.0); m = ringed([(0, 0), (.090, .0), (.154, .045), (.188, .125), (.187, .200), (.167, .262), (.163, .278), (.116, .336), (.058, .374), (.054, .434), (.080, .440), (.078, .468), (.046, .470)], [L0 * .8, (L0 * .75, L0), (L0, L0), (L0, L0 * .55 + L1 * .45), (L0 * .55 + L1 * .45, L1), V(.82, .85, 1.0), (GL * .92, GL), (GL, G1), (GL, GL * .94), GL, G1, G1], 14, sharp=60, gloss=1.0); y = m.v[:, 1]; m.glow = np.where(y < .279, .52, .10).astype(F); m.leaf += .15; o = [m]; CK = V(.80, .56, .32); o.append(ringed([(.047, .455), (.056, .540), (0, .550)], [(CK * .8, CK), CK * 1.12], 9, 'stone', 3.0, sharp=40))
    for x, yy, r in ((-.055, .160, .017), (.045, .105, .021), (.012, .222, .012), (-.100, .095, .013), (.095, .190, .014)): rr = np.interp(yy, [.045, .125, .200, .262], [.154, .188, .187, .167]); d = dot(r, (.86, .82, 1.0), (x, yy, -np.sqrt(rr * rr - x * x) * .985), (x, (yy - .165) * .9, -.18), 7, 1.0, .5); d.glow += .62; o.append(d)
    for s in (0, 180):                                                                    # a bent streak of light on both sides
        hh = np.linspace(.262, .100, 5); rr = np.interp(hh, [.045, .125, .200, .262], [.154, .188, .187, .167]) + .006; P = np.stack([[(cos(b) * q, h, -sin(b) * q) for b in (b0 - w, b0 + w)] for h, q, b0, w in zip(hh, rr, RAD(np.linspace(130, 140, 5)), (.02, .08, .095, .08, .02))]); k = look(sheet(P, (1, 1, 1), gloss=1.0), (0, 0, -1)); k.glow += .75; o.append(clean(k).turn(0, s, 0))
    TG, T1 = V(.94, .78, .50), V(1.0, .93, .76); w, h = .056, .125; q = A([(-w, -h), (w, -h), (w, -.030), (w * .45, 0), (-w * .45, 0), (-w, -.030)]); tg = [poly(np.c_[q, q[:, 0] * 0], TG, (0, 0, 1)), poly(np.c_[q * A([.80, .90]) + A([0, -.009]), q[:, 0] * 0 + .003], T1, (0, 0, 1)), dot(.0095, (.55, .25, .20), (0, -.021, .004), (0, 0, 1), 6, rise=.05)]; tg = join(*tg); bk = poly(np.c_[q, q[:, 0] * 0 - .002], TG, (0, 0, -1)); tg = join(tg, bk).turn(-14, 180, 10).move(.052, .338, -.150); t = np.arange(8) / 7 * TAU; ST = V(.90, .28, .24); o += [tg, clean(ring3(np.stack([cos(t) * .063, .405 + .006 * sin(t), sin(t) * .063], 1), .0085, ST)), clean(ring3([(.012, .402, -.064), (.044, .372, -.120), (.053, .322, -.158)], .0055, ST))]
    m = join(*o); m.glow += .05; return item(m, 1)
def goldbox():
    """the surprise box in gold: the same size and place as `box`, a pattern of small diamonds on the paper, a turquoise satin bow"""
    a, r, w = .95, .13, .165; G0, G1, GP = V(.78, .36, .04), V(1.0, .68, .18), V(1.0, .90, .54); T0, T1 = V(.02, .33, .46), V(.10, .72, .78); b = clean(rcube(a, a, a, r, 1, gloss=.95)).paint(lambda v, n: mix(np.broadcast_to(G0, v.shape), G1, smooth(-.35, .65, v[:, 1] + .35 * n[:, 1]))); b.glow += .16; o = [b]; e = .012; h = a / 2 + e; k = pi / 4; c = h - r - e; pth = [(-h, -h + r), (-h, c), (-c - sin(k) * (r + e), c + cos(k) * (r + e)), (-c, h), (0, h), (c, h), (c + sin(k) * (r + e), c + cos(k) * (r + e)), (h, c), (h, -h + r)]
    for ry in (0, 90): q = clean(band([(x, y + a / 2 + (.004 if ry else 0), 0) for x, y in pth], (0, 0, 1), w, T0, T1, .012, gloss=.65, n=3)); q.glow += .12; o.append(q.turn(0, ry, 0))
    s = .034; dia = [(x, y) for x in (.245, .355) for y in ((-.27, -.03, .21) if x < .3 else (-.15, .09, .33))]; d = [poly([(x * sx - s, y, 0), (x * sx, y - s * 1.35, 0), (x * sx + s, y, 0), (x * sx, y + s * 1.35, 0)], GP, (0, 0, 1), gloss=1.0, glow=.36) for x, y in dia for sx in (-1, 1) if abs(y) < .345]; d = join(*d); o += [d.copy().move(0, a / 2, a / 2 + .004).turn(0, ry, 0) for ry in (0, 90, 180, 270)]; o.append(join(*[poly([(x - s * 1.2, a + .004, z), (x, a + .004, z - s * 1.2), (x + s * 1.2, a + .004, z), (x, a + .004, z + s * 1.2)], GP, gloss=1.0, glow=.36) for x in (-.28, .28) for z in (-.28, .28)]))
    B = [bowloop(L, H, .158, n=7, c0=T0, c1=T1, pleat=.35).turn(0, 0, t).move(.02, a + .050, 0).turn(0, ry, 0) for ry, L, H, t in ((8, .46, .31, 12), (188, .46, .31, 12), (98, .37, .34, 28), (278, .37, .34, 28))] + [dome(.092, T0, (0, a + .045, 0), (0, 1, 0), 8, 1.0, .7, T1)]
    for ry in (52, 222): B.append(clean(band([(0, a + .05, 0), (.19, a + .062, 0), (.36, a + .035, 0), (.47, a - .07, 0)], (0, 0, 1), [.035, .085, .105, .115], T0, T1, .02, gloss=.65, n=3)).turn(0, ry, 0))
    B = join(*B); B.gloss = B.gloss * 0 + F(.65); B.glow += .12; return dict(mesh=join(*o, B), meta=dict(two=1, **AIR))
# ---------- snacks of the six new animals: .55 to .62 high, they float and turn
def hose(p, r, C, m=6, flat=1.0, side=(0, 0, 1), cap=(1, 1), **k):
    """a round thing through the points p with a radius and a colour at each of them"""
    n = len(p); r = np.zeros(n) + A(r, float); q = ringsec(1, m) * A([1, flat]); return clean(loft(sweep(p, q[None] * r[:, None, None], side), A(C, float) * np.ones((n, 3)), cap, sharp=k.pop('sharp', 89), **k))
def leafs(B, D, U, L, W, c0, c1, bend=.10, sickle=.0, fold=.30, seed=0, leaf=.8, gloss=.25):
    """good leaves of eight triangles: B = where they start, D = the way they grow, U = the way they look (n, 3). bend lets the tip hang, sickle turns it sideways"""
    q = R(seed); B, D = A(B, float), unit(A(D, float)); n = len(B); X = unit(np.cross(D, A(U, float) + 1e-6)); N = np.cross(X, D); L = (np.zeros(n) + L)[:, None]; W = (np.zeros(n) + W)[:, None]; sk = (np.zeros(n) + sickle)[:, None]; pt = lambda t, x, w: B + D * L * t + X * (W * x * w + L * sk * t * t) + N * (W * abs(x) * w * fold - L * bend * t * t); c0, c1 = np.zeros((n, 3)) + A(c0), np.zeros((n, 3)) + A(c1); C = lambda t, k: (c0 * (1 - t) + c1 * t) * k
    P = [(0, 0, 0, 1.0)] + [(t, x, w, k) for t, w in ((.34, 1.0), (.70, .72)) for x, k in ((-1, .94), (0, 1.14), (1, 1.0))] + [(1, 0, 0, 1.05)]; v = np.stack([pt(t, x, w) for t, x, w, _ in P], 1).reshape(-1, 3); c = np.stack([C(t, k) for t, _, _, k in P], 1) * q.uniform(.94, 1.06, (n, 1, 1)); f = np.concatenate([np.arange(n)[:, None] * 8 + A(t) for t in ((0, 2, 1), (0, 3, 2), (1, 2, 5), (1, 5, 4), (2, 3, 6), (2, 6, 5), (4, 5, 7), (5, 6, 7))]); return clean(Mesh(v, f, np.clip(c, 0, 1).reshape(-1, 3), leaf=leaf, sharp=60, gloss=gloss))
def bananas():
    t = A([0, .10, .22, .46, .72, .93, 1.0]); r = A([.024, .030, .058, .076, .069, .033, .017]); Y0, Y1, GN, TP = V(.98, .66, .08), V(1.0, .84, .20), V(.66, .70, .20), V(.32, .20, .10); C = A([GN * .9, GN, Y0 * .5 + GN * .5, Y0, Y0, Y0 * .8 + TP * .2, TP]); o = []; path = line([(0, 0, 0), (.055, -.105, 0), (.070, -.250, 0), (.020, -.395, 0), (-.085, -.505, 0)], 60); u = np.linspace(0, 1, 60)
    for a, z, k in ((-34, .070, .95), (-9, -.050, 1.0), (15, .062, 1.0), (38, -.040, .92)): p = np.stack([np.interp(t, u, path[:, i]) for i in range(3)], 1) * k; p[:, 2] = z * smooth(0, .45, t); m = hose(p, r, C, 6, gloss=.42); m = m.paint(lambda v, n, m=m: np.clip(m.c * (1 + (.16 * smooth(.1, .9, n[:, 0]) - .10 * smooth(.2, 1, -n[:, 0]))[:, None]), 0, 1)); o.append(m.turn(0, 0, a))
    o.append(hose([(-.012, .070, 0), (.004, .035, .004), (0, -.012, .006), (.004, -.050, .008)], [.030, .032, .048, .040], [TP * 1.5, GN * .8, GN, GN], 7, 1.25, gloss=.3)); return snack(join(*o).turn(0, 0, 6), .60)
def eucalyptus():
    """long blue-green sickle leaves on three red twigs, tied with a string"""
    q = R(6); o = []; B, D, U, S_, L = [], [], [], [], []; TW = [[(.050, 0, .0), (.0, .16, 0), (-.100, .33, .02), (-.225, .44, .02)], [(-.010, -.02, -.01), (.0, .16, 0), (.012, .37, -.02), (.0, .52, -.02)], [(-.060, .01, .01), (.0, .16, 0), (.105, .32, .03), (.215, .42, .04)]]
    for i, tw in enumerate(TW): o.append(clean(ring3(line(tw, 5), [.017, .015, .013, .010, .006], (.74, .34, .26))))
    #      twig, how far along, way it grows (x, y, z), length
    for i, t, x, y, z, l in ((0, 1, -.85, .55, .1, .24), (0, .80, -.2, 1, .3, .25), (0, .72, -1, -.35, .15, .26), (0, .52, -.55, .85, -.45, .23), (0, .45, -.9, -.55, .4, .22), (1, 1, .12, 1, .1, .27), (1, .82, -.75, .75, .25, .26), (1, .80, .8, .7, -.25, .26), (1, .60, .75, .35, .45, .25), (1, .55, -.7, .30, -.5, .23), (2, 1, .9, .5, .1, .24), (2, .80, .25, 1, -.2, .25), (2, .72, 1, -.30, .2, .26), (2, .50, .75, -.55, .45, .22)):
        p = line(TW[i], 40); B.append(p[int(t * 39)]); D.append((x, y, z)); f = 1 if len(B) % 3 else -1; U.append((x * -.35, .35, f)); S_.append(.20 * np.sign(x) * f); L.append(l)
    k = len(B); tone = q.uniform(size=(k, 1)); o.append(leafs(B, D, U, A(L) * 1.12, .053, V(.10, .42, .36) * (1 - tone) + V(.18, .50, .28) * tone, V(.46, .80, .62) * (1 - tone) + V(.62, .86, .50) * tone, .10, S_, .30, 3, gloss=.35)); ST, S1 = V(.86, .28, .18), V(1.0, .52, .32)
    o.append(ringed([(.044, .120), (.056, .134), (.046, .148), (.056, .162), (.046, .176), (.040, .186)], [(ST * .8, S1), (S1, ST * .8), (ST * .8, S1), (S1, ST * .8), ST * .8], 7, sharp=80)); o.append(clean(leaflets([(0, .150, .050)] * 4 + [(0, .150, -.050)] * 2, [(1, .55, .2), (-1, .5, .2), (.55, -1, .15), (-.6, -.9, .15), (1, .4, -.2), (-1, .4, -.2)], [(0, .2, 1)] * 4 + [(0, .2, -1)] * 2, [.115, .11, .14, .13, .10, .10], .028, ST, S1, bend=.10, leaf=.2)))
    for x, y, z in ((-.070, .305, .045), (.085, .285, .055), (.040, .400, .020)): o.append(dome(.030, (.62, .66, .30), (x, y, z), (x, .3, .12), 6, 1.4, .4, (.93, .56, .40)))
    return snack(join(*o), .62)
def mango():
    """one cheek of a mango, cut crosswise and pushed inside out: cubes of flesh look to +Z, the red skin to -Z"""
    n = 16; a = np.arange(n + 1) / n * TAU; ax, ay = .325, .265; el = lambda k, z: np.stack([cos(a) * ax * k * (1 + .05 * sin(a)), sin(a) * ay * k, a * 0 + z], 1); S0, S1, S2, YE, F0, F1 = V(.80, .12, .10), V(.98, .42, .14), V(.72, .74, .20), V(1.0, .82, .30), V(.93, .42, .04), V(1.0, .72, .14); sk = clean(out(sheet(np.stack([el(.985, .028), el(1.02, -.010), el(.90, -.095), el(.56, -.160), el(0, -.180)]), S1, sharp=89, gloss=.7)))
    sk = sk.paint(lambda v, nn: mix(mix(np.broadcast_to(S1, v.shape), S0, smooth(-.10, .26, v[:, 0] * .8 + v[:, 1] * .6)), S2, smooth(.02, .30, -v[:, 0] * .8 - v[:, 1] * .5 - .02))); zz = lambda x, y: .150 * np.sqrt(np.maximum(0, 1 - (x / ax) ** 2 * .82 - (y / ay) ** 2 * .82)) + .012; o = [sk, clean(look(sheet(np.stack([el(.985, .028), el(.93, .030), el(.60, .085), el(0, .110)]), np.stack([YE, F1, F0, F0])[:, None] * np.ones((1, n + 1, 1)), sharp=80, gloss=.5), (0, 0, 1)))]
    for j, y in enumerate((-.172, -.058, .058, .172)):
        k = 3 if abs(y) > .1 else 5
        for i in range(k): x = (i - (k - 1) / 2) * .118; c = A([x, y, zz(x, y) - .045]); nn = unit(A([x * 2.2, y * 2.6, .52])); g = slab(.100, .105, .100, F1, hide='y', mat='plain', gloss=.75); w = 1 + .16 * (g.v[:, 1] > .05); g.v = (g.v * np.stack([w, w * 0 + 1, w], 1)).astype(F); tp = g.nn[:, 1] > .5; g.c = np.where(tp[:, None], V(1.0, .78, .22), mix(np.broadcast_to(F0 * .92, g.v.shape), F1 * V(1, .90, .7), smooth(0, .1, g.v[:, 1]))).astype(F); o.append(aim(clean(g), c, nn, (i * 7 + j * 5) % 11 - 5))
    m = join(*o); m.glow += .06; o = [m, hose([(-.300, .060, -.060), (-.350, .095, -.075), (-.385, .150, -.080)], [.022, .015, .018], [(.50, .40, .20), (.52, .38, .22), (.44, .30, .18)], 5), leafs([(-.365, .12, -.078)] * 2, [(-.35, 1, .1), (.55, 1, -.1)], [(0, .1, 1)] * 2, [.20, .22], .048, (.16, .42, .12), (.44, .72, .22), .12, (.12, -.12), gloss=.5)]; return snack(join(*o).turn(-16, 0, 0), .56)
def oakleaf(L, c0, c1):
    """an oak leaf along +Y with round lobes, looks to +Z: 52 triangles"""
    t = A([0, .09, .15, .22, .285, .31, .38, .46, .525, .55, .62, .69, .75, .775, .85, .93, 1.0]); w = A([.02, .035, .13, .205, .19, .10, .225, .315, .28, .14, .245, .30, .245, .13, .19, .155, 0]); up = A([0, 0, 0, .02, .035, .01, 0, .03, .045, .01, 0, .03, .04, .01, .01, .03, 0]); P = [np.stack([w * s, t + up * abs(s), -.34 * (t - .2) ** 2 + .22 * np.abs(w * s)], 1) * L for s in (-1, 0, 1)]; c = mix(np.zeros((17, 3)) + V(*c0), V(*c1), t); return clean(look(sheet(np.stack(P, 1), np.clip(np.stack([c * .92, c * 1.28, c], 1), 0, 1), leaf=.7, gloss=.3, sharp=60), (0, 0, 1)))
def acorn_():
    """squirrel: one polished acorn in its cap, a big green oak leaf behind it (the deer has the brown one with the scales)"""
    N0, N1, N2, C0, C1 = V(.52, .22, .06), V(.86, .48, .14), V(.99, .76, .36), V(.34, .22, .10), V(.72, .54, .28); nut = ringed([(0, 0), (.022, .022), (.095, .062), (.172, .160), (.205, .285), (.198, .400)], [N0, (N0, N1 * .8), (N1 * .8, N1), (N1, N1), (N1, N0)], 14, sharp=89, gloss=.95); st = nut.nn[:, 0] * .3 + nut.nn[:, 2] * .9; nut.c = np.clip(mix(nut.c, N2, smooth(.45, 1.0, np.abs(st)) * smooth(.05, .16, nut.v[:, 1]) * .55), 0, 1).astype(F)
    cap = ringed([(.196, .372), (.246, .384), (.254, .428), (.234, .482), (.186, .532), (.110, .566), (0, .578)], [C0 * .8, (C0, C1), (C0, C1), (C0, C1), (C0, C1), (C0, C1)], 14, sharp=60, gloss=.12); k = np.round(np.arctan2(cap.v[:, 2], cap.v[:, 0]) / TAU * 14).astype(int); cap.v[:, 1] += (.010 * (k % 2) * (cap.v[:, 1] > .38) * (cap.v[:, 1] < .57)).astype(F); cap.c *= (.88 + .20 * (k % 2))[:, None].astype(F); o = [nut, cap, hose([(0, .565, 0), (.006, .615, 0), (.040, .655, 0)], [.026, .019, .024], [C0, C0 * 1.2, C1], 6)]
    o.append(oakleaf(.50, (.14, .42, .09), (.46, .74, .20)).turn(8, 0, 62).move(.02, .575, -.09)); return snack(join(*o).turn(0, 0, 16), .60)
def radish():
    """a fat white radish, green at the shoulders"""
    W0, W1, GN, G2 = V(.86, .84, .80), V(.985, .975, .94), V(.70, .84, .44), V(.40, .62, .22); y = A([0, .045, .095, .150, .215, .295, .375, .430, .455]); r = A([.004, .011, .030, .078, .128, .150, .140, .098, .046]); x = A([.055, .030, .010, 0, 0, 0, 0, 0, 0]); b = hose(np.stack([x, y, y * 0], 1), r, [W0, W0, W1 * .97, W1, W1, W1, W1 * .6 + GN * .4, GN, G2], 12, cap=(0, 1), gloss=.45); o = [b]
    for y0, a0, w in ((.185, .4, 1.1), (.250, 2.6, 1.3), (.315, 4.4, 1.0), (.225, 5.3, .8), (.345, 1.6, .9)): g = np.linspace(a0, a0 + w, 4); rr = np.interp(y0, y, r) + .0012; rr = np.repeat(rr, 4); P = np.stack([np.stack([cos(g) * rr * (1 if k == 0 else 1.0), g * 0 + y0 + k * .0055 * sin(np.linspace(.2, pi - .2, 4)), sin(g) * rr], 1) for k in (0, 1)]); m = sheet(P, W0 * V(.88, .86, .80), sharp=89); m.nn = unit(np.stack([m.v[:, 0], m.v[:, 0] * 0, m.v[:, 2]], 1)).astype(F); o.append(clean(follow(m)))
    q = R(4); a = np.arange(8) / 8 * TAU + .3; e = np.stack([cos(a), a * 0, sin(a)], 1); el = A([.62, .30, .66, .25, .58, .34, .64, .28]); d = e * el[:, None] + A([0, 1, 0]); d = unit(d); s0 = e * .018 + A([0, .445, 0]); L = q.uniform(.075, .10, 8)[:, None]
    for i in range(8): o.append(clean(ring3([s0[i], s0[i] + d[i] * L[i]], [.013, .009], (.72, .86, .48), leaf=.4)))
    o.append(leafs(s0 + d * L * .85, d + e * .12, np.cross(np.cross(d, A([0, 1.0, 0])), d) + d * 0 + A([0, .4, 0]) - e * .6, .245, .062, (.18, .46, .12), (.48, .76, .24), .16, 0, .35, 2, gloss=.3)); return snack(join(*o).turn(0, 0, -15), .62)
def seed():
    """a big sunflower seed: every stripe is a strip of its own"""
    n = 16; a = np.arange(n + 1) / n * TAU; t = A([0, .05, .14, .26, .39, .52, .65, .77, .87, .95, 1.0]); w = A([.0, .042, .084, .128, .162, .178, .172, .142, .098, .050, .0]); d = A([.0, .030, .050, .072, .087, .093, .088, .072, .051, .028, .0]); D, C = V(.185, .135, .13), V(.985, .93, .80); se = lambda c, p: np.sign(c) * np.abs(c) ** p; P = np.stack([np.stack([se(cos(a), .9) * wi, a * 0 + ti * .60, sin(a) * di], 1) for ti, wi, di in zip(t, w, d)]); col = np.where(np.isin(np.arange(n), (1, 3, 6, 9, 12, 14))[:, None], C, D); m = out(cells(P, col[None], sharp=89, gloss=.55)); m.c = np.clip(m.c * (.86 + .18 * smooth(0, .5, m.v[:, 1]))[:, None], 0, 1).astype(F); return snack(m.turn(0, 0, -16), .60)
# ---------- for the new ways to play
def split(m, w, cut=.14):
    """cuts the triangles along the line where w (a number for each point) is 0, so that a pattern gets clean borders without a finer mesh; gives the mesh and which triangles lie on the side w > 0"""
    m.solid(); w = A(w, float).copy(); key = {}; e = np.concatenate([m.f[:, [0, 1]], m.f[:, [1, 2]], m.f[:, [2, 0]]])
    for a, b in e:                                                                        # a border close to a point goes through the point: no slivers
        if w[a] * w[b] < 0: t = w[a] / (w[a] - w[b]); w[a if t < cut else b if t > 1 - cut else a] *= 0 if (t < cut or t > 1 - cut) else 1
    n = len(m.v); ex, f, side = [], [], []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in key: t = w[k[0]] / (w[k[0]] - w[k[1]]); ex.append((k[0], k[1], t)); key[k] = n + len(ex) - 1
        return key[k]
    for t in m.f:
        s = np.sign(w[t]).astype(int)
        if not (s.min() < 0 < s.max()): f.append(t); side.append(s.sum() > 0 if s.any() else False); continue
        if 0 in s: k = int(np.where(s == 0)[0][0]); a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; d = mid(b, c); f += [(a, b, d), (a, d, c)]; side += [w[b] > 0, w[c] > 0]; continue
        k = int(np.where(s == -np.sign(s.sum()))[0][0]); a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; d, e_ = mid(a, b), mid(a, c); f += [(a, d, e_), (d, b, c), (d, c, e_)]; side += [w[a] > 0, w[b] > 0, w[b] > 0]
    o = m.copy()
    if ex:
        a, b, t = (A([x[i] for x in ex]) for i in range(3)); a, b = a.astype(int), b.astype(int)
        for k in Mesh.K: q = getattr(m, k); tt = t.reshape((-1,) + (1,) * (q.ndim - 1)); setattr(o, k, np.concatenate([q, q[a] if q.dtype.kind == 'i' else (q[a] * (1 - tt) + q[b] * tt).astype(q.dtype)]))
        o.nn = unit(o.nn).astype(F)
    o.f = A(f, int); return o, A(side, bool)
def onto(m, p, d):
    """where the rays from p along d (n, 3) leave the skin of m: points and normals"""
    v = m.v[m.f].astype(float); a, e1, e2 = v[:, 0], v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]; P, N = [], []
    for o, r in zip(A(p, float), unit(A(d, float))): h = np.cross(r, e2); k = (e1 * h).sum(1); k = np.where(np.abs(k) < 1e-12, 1e-12, k); t = o - a; u = (t * h).sum(1) / k; c = np.cross(t, e1); w = (c @ r) / k; l = (e2 * c).sum(1) / k; ok = (u > -1e-4) & (w > -1e-4) & (u + w < 1.0002) & (l > 0); i = int(np.argmax(np.where(ok, l, -1))); n = np.cross(e1[i], e2[i]); n = n / np.linalg.norm(n); P.append(o + r * max(l[i], 0)); N.append(n * (1 if n @ r > 0 else -1))
    return A(P), A(N)
def potato():
    """long side along X: a slit in the skin on top, soft and steaming inside, butter on it, cracks that glow"""
    u = A([-1, -.92, -.74, -.52, -.20, .16, .50, .75, .92, 1.0]); q = R(3); n = 12; L = .275; rad = .160 * np.maximum(0, 1 - np.abs(u) ** 2.3) ** .5 * (1 + .06 * sin(u * 3.4 + .6)); om = RAD(33) * np.sqrt(np.maximum(0, 1 - (u / .70) ** 2)); S0, S1, F0, F1 = V(.36, .18, .08), V(.74, .46, .22), V(1.0, .68, .22), V(1.0, .95, .70); bow = -.022 * u * u
    ph = np.stack([np.linspace(w, TAU - w, n) for w in om]); near = np.minimum(ph - om[:, None], TAU - om[:, None] - ph); surf = lambda u_, p_: (1 + .06 * sin(u_ * 5 + 1) * cos(p_ * 2 + .5) + .045 * cos(u_ * 3) * sin(p_ * 3)); rr = rad[:, None] * surf(u[:, None], ph) * (1 + .12 * np.exp(-near / .22) * (om[:, None] > .01))
    P = np.stack([np.repeat(u[:, None] * L, n, 1), cos(ph) * rr + bow[:, None], sin(ph) * rr * 1.08], -1); sk = out(sheet(P, S1, sharp=80, gloss=.22)); sk = sk.paint(lambda v, nn: mix(np.broadcast_to(S0, v.shape), S1, np.clip(.30 + .9 * fbm(v * 9, 2, 4) + .30 * nn[:, 1], 0, 1))); o = [crumb(sk, 2.6, 'plaster')]
    i = np.where(om > .05)[0]; i = np.arange(i[0] - 1, i[-1] + 2); x = np.linspace(0, 1, 5); a, b = P[i, 0], P[i, -1]; G = a[:, None] * (1 - x[None, :, None]) + b[:, None] * x[None, :, None]; G[..., 1] += ((.034 + .022 * np.where((np.arange(len(i))[:, None] + np.arange(5)) % 2, 1, -1) + q.uniform(-.006, .006, (len(i), 5))) * sin(x * pi)[None] ** .6 - .012 * (np.minimum(x, 1 - x) < .01)[None]) * (om[i] > .05)[:, None]; G[:, 1:-1, 0] += q.uniform(-.02, .02, (len(i), 3)) * (om[i] > .05)[:, None]; fl = look(sheet(G, F1, sharp=48, gloss=.15), (0, 1, 0)); fl = fl.paint(lambda v, nn: mix(np.broadcast_to(F0, v.shape), F1, smooth(-.004, .030, v[:, 1] - np.interp(v[:, 0], P[:, 0, 0], P[:, 0, 1])))); fl.glow += .20; o.append(clean(fl))
    BU = V(1.0, .78, .16); y0 = .150; g = np.arange(8) / 8 * TAU; o.append(poly(np.stack([-.015 + cos(g) * .080 * (1 + .25 * sin(g * 3)), g * 0 + y0 + .016 - .020 * np.abs(sin(g)), sin(g) * .068], 1), BU, gloss=1.0, glow=.18)); bt = clean(slab(.092, .040, .072, BU * V(1, 1.06, 1.6), hide='y', mat='plain', gloss=.85)); bt.glow += .16; o.append(bt.turn(7, 28, -5).move(-.015, y0 + .010, 0)); C = []
    for ps in ([(-.66, 40), (-.50, 60), (-.64, 82), (-.44, 104), (-.52, 128)], [(-.52, 62), (-.30, 76), (-.24, 92)], [(-.04, 46), (.12, 66), (-.02, 88), (.14, 112), (.06, 130)], [(.10, 68), (.32, 82)], [(.62, 40), (.46, 62), (.62, 84), (.50, 108)], [(-.50, -42), (-.34, -64), (-.52, -88), (-.36, -112), (-.42, -130)], [(-.36, -66), (-.14, -80), (-.10, -96)], [(.10, -46), (-.02, -66), (.14, -90), (.02, -116)], [(.64, -40), (.48, -64), (.64, -88), (.48, -114)], [(.50, -66), (.30, -84)]):       # cracks run down from the slit
        w, f_ = A([[x_, RAD(d_)] for x_, d_ in ps]).T; p, N = onto(sk, np.stack([w * L, np.interp(w, u, bow), w * 0], 1), np.stack([w * 0, cos(f_), sin(f_)], 1)); tt = unit(np.gradient(p, axis=0)); W = np.cross(N, tt) * (np.linspace(.0155 if len(ps) > 3 else .0105, .003, len(p)) * (1 + .25 * (np.arange(len(p)) % 2)))[:, None]; c = sheet(np.stack([p - W + N * .0038, p + N * .0088, p + W + N * .0038], 1), V(1.0, .27, .02), nn=np.repeat(N, 3, 0).astype(F)); c.c[1::3] = V(1.0, .72, .18); C.append(clean(follow(c)))
    C = join(*C); C.glow += .94; o.append(C); m = join(*o); m.glow += .05
    for x0, z, h, s in ((-.085, .02, .150, 1), (.060, -.02, .190, 1)):                      # steam
        t = np.linspace(0, 1, 11); p = np.stack([x0 + s * .020 * sin(t * 7.2) * (.5 + .5 * t), .182 + t * h, z + t * 0], 1); w = .0085 * sin(pi * np.clip(t * .9 + .06, 0, 1)) ** .8; T = unit(np.gradient(p, axis=0)); X = np.stack([T[:, 1], -T[:, 0], T[:, 2] * 0], 1) * w[:, None]; g = sheet(np.stack([p - X, p + X], 1), (.97, .97, .98), leaf=.9); g.glow += .6; g = clean(look(g, (0, 0, 1))); g.swayby(lambda v: .30 * np.clip((v[:, 1] - .18) / .16, 0, 1)); m = join(m, g)
    return item(m, 1)
def flag(red):
    """a pennant on a springy stick. It blows to the right (-X) and a little back (-Z). Red has a star, blue a round emblem: the difference is not only the colour"""
    c0, c1 = (V(.70, .05, .06), V(.98, .17, .12)) if red else (V(.04, .22, .66), V(.10, .48, .98)); t = np.linspace(0, 1, 10); a = t * 2.0 * TAU; o = [clean(ring3(np.stack([cos(a) * .024, .012 + t * .085, sin(a) * .024], 1), .0085, (.80, .84, .90), gloss=.9)), clean(ring3([(0, .085, 0), (.004, .34, 0), (0, .600, 0)], [.013, .011, .010], (.97, .90, .74), 4, gloss=.4)), dome(.024, GOLD * .9, (0, .592, 0), (0, 1, 0), 5, 1.1, .9, GOLD1)]
    d = unit(A([-1, 0, -.50])); nn = unit(np.cross(d, A([0, 1.0, 0]))); x = np.linspace(0, 1, 5); hh = .120 * (1 - x) ** .9 + .003; wv = .030 * sin(x * 5.2) * x; P = np.stack([A([0, .478, 0]) + d * (x * .43)[:, None] + nn * wv[:, None] + A([0, 1.0, 0]) * (hh * k - .03 * x * x)[:, None] for k in (-1, 0, 1)], 1); m = sheet(P, c1, 'cloth', 2.0, sharp=80, gloss=.15); m = m.paint(lambda v, n_: mix(np.broadcast_to(c0, v.shape), c1, np.repeat(smooth(-.05, .30, x + .2 * cos(x * 5.2)), 3))); m.leaf += .30; o.append(m)
    ctr = A([0, .474, 0]) + d * .115; sg = [(cos(b), sin(b)) for b in pi / 2 + np.arange(9) / 9 * TAU] if not red else [(cos(b) * r, sin(b) * r) for b, r in zip(pi / 2 + np.arange(10) / 10 * TAU, [1.12, .47] * 5)]
    for s in (-1, 1): off = nn * (.030 * sin(.267 * 5.2) * .267 + s * .0065); v = A([ctr + off] + [ctr + off + d * (-x_ * .060) + A([0, y * .060, 0]) for x_, y in sg]); k = len(sg); e = Mesh(v, [(0, 1 + i, 1 + (i + 1) % k) for i in range(k)], CRM if red else V(.99, .97, .92), nn=np.zeros((k + 1, 3)) + nn * s, gloss=.2); o.append(clean(follow(e)))
    if not red: o[-1].c[0] = o[-2].c[0] = V(1.0, .78, .24)
    m = join(*o); m.glow += .08; g = np.clip(-(m.v[:, 0] * 1 + m.v[:, 2] * .5) / .43, 0, 1) * (m.v[:, 1] > .3); m.sway = (.42 * g ** 1.3 + .05 * np.clip(m.v[:, 1] / .6, 0, 1) ** 2).astype(F); return dict(mesh=m, meta=dict(two=1, aofar=.4, ground=False))
COWS = [((.10, .60, -.06), .135), ((-.16, .52, .10), .120), ((.17, .47, -.33), .115), ((-.13, .60, -.33), .110), ((-.02, .33, -.05), .10), ((.12, .70, .36), .080), ((-.14, .34, -.27), .060), ((.05, .58, .22), .075)]
def cow(ph):
    """a small spotted cow in gallop, looks to +Z: ph 0 = legs gathered under the belly, 1 = legs stretched. Body and spots are the same in both, so the two pictures change into each other"""
    W0, W1, DK, PK, P1, HF = V(.78, .72, .68), V(.985, .965, .925), V(.17, .115, .105), V(.92, .58, .56), V(1.0, .76, .72), V(.24, .17, .15); Mu = lambda c, r: S.ell(c, r); mir = lambda f, k: [(f(s), k) for s in (-1, 1)]; o = []
    M = model(S.ell((0, .47, -.02), (.178, .180, .270)), (S.ell((0, .485, -.27), (.172, .172, .155)), .07), (S.ell((0, .475, .17), (.150, .170, .130)), .06), (S.cone((0, .52, .19), (0, .625, .325), .112, .085), .06), (S.ell((0, .655, .375), (.098, .100, .120)), .05), (S.ell((0, .612, .485), (.074, .062, .062)), .035), *mir(lambda s: S.ell((s * .112, .40, -.265), (.072, .135, .100), rot(-14 if ph else 14, 0, 0)), .05), *mir(lambda s: S.ell((s * .100, .40, .150), (.060, .115, .075), rot(16 if ph else -14, 0, 0)), .05))
    b = sdf(M, 262, .026); q = b.v; w = np.max([r * (1 + .22 * sin(np.arctan2(q[:, 1] - c[1], q[:, 2] - c[2]) * 3 + i)) - np.linalg.norm((q - A(c)) * A([.75, 1, 1]), axis=1) for i, (c, r) in enumerate(COWS)], 0); b, sp = split(b, w); fz = b.v[b.f]; light = mix(np.broadcast_to(W0, fz.shape), W1, smooth(-.7, .5, b.nn[b.f][..., 1]) * .75 + .25); mz = smooth(.455, .485, fz[..., 2] + .25 * (.62 - fz[..., 1])); light = mix(light, mix(np.broadcast_to(PK, fz.shape), P1, smooth(-.4, .6, b.nn[b.f][..., 1])), mz); o.append(clean(crisp(b, np.where(sp[:, None, None], DK * (1 + .7 * smooth(-.2, .9, b.nn[b.f][..., 1]))[..., None], light)))); o[0].gloss += .22; o[0].leaf += .12
    if ph: LG = [(.100, [(.40, .150), (.262, .310), (.165, .435)], .0), (.110, [(.41, -.260), (.262, -.390), (.150, -.505)], .0)]
    else: LG = [(.092, [(.41, .140), (.225, .200), (.120, .065)], .0), (.100, [(.42, -.265), (.215, -.225), (.105, -.060)], .0)]
    for k, (x, p, _) in enumerate(LG):
        for s in (-1, 1):
            dz = s * .030 * (1 if k == 0 else -1); p3 = A([(s * x * f, y, z + dz * g) for (y, z), f, g in zip(p, (.86, .96, .92), (0, .6, 1))]); d = unit(p3[2] - p3[1]); pts = np.concatenate([p3[:1], p3[1:2], p3[2:], p3[2:] + d * .012, p3[2:] + d * .062]); black = s < 0 and k == 1 or s > 0 and k == 0; o.append(hose(pts, [.055, .045, .037, .044, .050], [W1, W1, W1 * .96, HF, HF * .85], 5, cap=(0, 1), sharp=50, gloss=.3, side=(1, 0, 0)))
    for s in (-1, 1):
        e = M.snap(V(s * .080, .690, .435)[None], 12)[0]; n = unit(A([s * .85, .22, .55])); o += [dome(.0205, (.06, .04, .05), e - n * .006, n, 6, 1.0, 1.0), dot(.0065, (1, 1, 1), e + n * .0135 + A([0, .007, .004]), n, 4, rise=.2), dot(.0125, (.62, .30, .30), M.snap(V(s * .032, .625, .54)[None], 12)[0] + A([0, 0, .002]), (s * .4, .2, 1), 5, rise=.1)]
        o.append(hose([(s * .046, .735, .345), (s * .078, .785, .340), (s * .072, .828, .350)], [.022, .015, .004], [V(.80, .70, .56), V(.98, .93, .80), V(.62, .50, .40)], 5, cap=(0, 1), gloss=.6)); o.append(leafs([(s * .072, .700, .335)], [(s * 1, .10, -.18)], [(0, .35, 1)], .150, .046, DK * 1.3 if s < 0 else W1 * .95, DK * 1.5 if s < 0 else W1, .18, 0, -.45, leaf=.3, gloss=.1))
    o.append(dome(.082, PK, (0, .315, -.165), (0, -1, -.25), 8, .62, .3, P1)); o[-1].leaf += .3; o.append(clean(spikes([(x, .272, z) for x in (-.036, .036) for z in (-.195, -.130)], [(0, -1, 0)] * 4, .046, .015, PK, P1, leaf=.3)))
    tl = line([(0, .605, -.405), (.02, .655, -.500), (.050, .585, -.590), (.075, .500, -.655)] if ph else [(0, .605, -.405), (-.02, .690, -.470), (-.055, .700, -.565), (-.085, .620, -.630)], 5); T = unit(tl[-1] - tl[-2]); o.append(hose(tl, [.024, .017, .013, .012, .012], [W1] * 5, 4, gloss=.1)); o.append(hose([tl[-1] - T * .015, tl[-1] + T * .040, tl[-1] + T * .115], [.014, .032, .004], [DK, DK * 1.4, DK * 1.2], 5, sharp=89))
    ax = unit(A([0, .62, .78])); ct = A([0, .560, .245]); e1, e2 = A([1.0, 0, 0]), np.cross(ax, A([1.0, 0, 0])); g = np.linspace(0, TAU, 12); rd = e1 * cos(g)[:, None] + e2 * sin(g)[:, None]; cl = [M.snap((ct + ax * h + rd * .15).astype(F), 14) + rd * .007 for h in (-.019, .019)]; k = sheet(np.stack(cl), COR, gloss=.45, nn=np.concatenate([rd, rd]).astype(F)); o.append(clean(follow(k)))
    m = join(*o); m.glow += .04
    if ph: m.turn(3, 0, 0, (0, .45, 0)).move(0, .012, 0)
    else: m.turn(-4, 0, 0, (0, .45, 0)).move(0, .0, 0)
    return dict(mesh=m, meta=dict(two=1, aofar=1.2))
def wheelring():
    """the solid parts of a hamster ball of radius 1, the axle is X; blocks of colour show how it turns"""
    x0, n, w = .38, 26, .036; a = np.linspace(0, TAU, n + 1); q = lambda x: np.sqrt(1 - x * x); o = []; sec = lambda s: [(-w, .002), (w, .002), (0, -.046), (-w, .002)]
    for s in (-1, 1): P = np.stack([np.stack([a * 0 + s * x0 + dx, cos(a) * (q(s * x0 + dx) + dr), sin(a) * (q(s * x0 + dx) + dr)], 1) for dx, dr in sec(s)]); o.append(out(cells(P, np.where((np.arange(n) % 13 % 4 == 0)[:, None], CRM, COR if s < 0 else SUN)[None], sharp=50, gloss=.55)))
    for i in range(3): t = i / 3 * TAU + .5; x = np.linspace(-x0, x0, 4); d, e = A([0, cos(t), sin(t)]), A([0, -sin(t), cos(t)]); o.append(out(cells(np.stack([np.stack([x, x * 0, x * 0], 1) + d * (q(x) + dr)[:, None] + e * ds for ds, dr in sec(1)]), TUR, sharp=50, gloss=.55)))
    for s, c in ((-1, COR), (1, SUN)): o.append(ringed([(.180, .975), (.160, 1.012), (.095, 1.030), (0, 1.040)], [c * .92, CRM, c], 11, sharp=50, gloss=.7).turn(0, 0, -90 * s))
    m = clean(join(*o)); m.glow += .10; return dict(mesh=m, meta=dict(ground=False, aofar=.4, two=1))
def bosscrown():
    """a massive crown in hat space: the head is a ball of radius 1 round the origin"""
    n = 16; G = V(1.0, .66, .15); base = brass(ringed([(.640, .705), (.930, .655), (1.0, .720), (1.0, .815), (.905, .895), (.885, 1.120), (.945, 1.180), (.890, 1.245), (.800, 1.200)], [(1, 1, 1)] * 8, n, sharp=38), G, .74, .09); o = [base]; ph = pi / 6
    for i in range(6):                                                                     # thick points with an edge in the middle
        t = i / 6 * TAU + ph; e, w = A([sin(t), 0, cos(t)]), A([cos(t), 0, -sin(t)]); lv = [(1.215, .205, .895, .955, .820), (1.420, .125, .945, 1.010, .905), (1.640, .0, .990, .990, .990)]; P = [[e * r + w * hw + A([0, y, 0]), e * f + A([0, y, 0]), e * r - w * hw + A([0, y, 0]), e * b + A([0, y, 0]), e * r + w * hw + A([0, y, 0])] for y, hw, r, f, b in lv]; o.append(brass(out(sheet(P, sharp=30)), G * V(1, 1.05, 1.1), .72, .12)); o.append(brass(ringed([(0, -.066), (.066, 0), (0, .066)], [G, G], 5, sharp=180).move(*(e * .990 + A([0, 1.665, 0]))), V(1.0, .80, .34), .80, .16))
    a = np.arange(19) / 18 * TAU + ph; k = .5 + .5 * cos(6 * (a - ph)); V0, V1, V2 = V(.20, .0, .035), V(.50, .02, .08), V(.80, .10, .17); rows = [(.860, 1.17, .0), (.830, 1.360, .05), (.500, 1.520, .07), (.0, 1.500, 0)]; P = np.stack([np.stack([sin(a) * r * (1 - d * k), y - d * 1.1 * k, cos(a) * r * (1 - d * k)], 1) for r, y, d in rows]); ve = clean(look(sheet(P, V1, sharp=89), (0, 1, 0))); ve = ve.paint(lambda v, m_: mix(mix(np.broadcast_to(V0, v.shape), V1, smooth(1.12, 1.46, v[:, 1])), V2, smooth(.55, .05, m_[:, 1]) * .55 + .35 * smooth(.93, 1.0, m_[:, 1]))); ve.leaf += .25; o.append(ve); o.append(brass(dome(.085, G, (0, 1.485, 0), (0, 1, 0), 6, .8), G, .74, .10))
    for t, c0, c1 in ((180, V(.02, .16, .62), V(.30, .62, 1.0)), (60, V(.02, .40, .18), V(.30, .92, .48)), (-60, V(.62, .02, .06), V(1.0, .34, .30))):
        b = np.arange(9) / 8 * TAU + pi / 8; lay = lambda x, y, z: np.stack([cos(b) * x, sin(b) * y, b * 0 + z], 1); st = brass(sheet(np.stack([lay(.232, .180, -.045), lay(.172, .124, .052)]), sharp=35), V(1.0, .78, .32), .78, .12); g = cells(np.stack([lay(.178, .130, .030), lay(.100, .070, .110), lay(0, 0, .112)]), np.stack([mix(np.zeros((8, 3)) + c0, c1, .5 + .5 * sin(np.arange(8) * 2.4 + 1)), np.zeros((8, 3)) + c1 * .55 + c0 * .45]), sharp=5, gloss=1.0); g.glow += .22; o.append(join(look(st, (0, 0, 1)), look(g, (0, 0, 1))).turn(-4, 0, 0).move(0, 1.005, .895).turn(0, t, 0))
    m = join(*o); return wear(m)
# ---------- boards and beams
WD0, WD1, DEEP, WASH = V(.57, .40, .26), V(.86, .66, .45), V(.24, .155, .11), V(.95, .87, .72); IRON = V(.27, .22, .23)
def quads(Q, C, mat='wood', uvk=1.0, seed=0, **k):
    """loose four-cornered pieces, each with its own colours: Q (n, 4, 3) counter-clockwise, the grain runs from corner 0 to 1; C (n, 3) or (n, 4, 3)"""
    Q = A(Q, float); n = len(Q); C = A(C, float); C = np.zeros((n, 4, 3)) + (C[:, None] if C.ndim == 2 else C); X = unit(Q[:, 1] - Q[:, 0] + Q[:, 2] - Q[:, 3]); N = unit(np.cross(Q[:, 2] - Q[:, 0], Q[:, 3] - Q[:, 1])); Y = np.cross(N, X); d = Q - Q[:, :1]; uv = np.stack([np.einsum('ijk,ik->ij', d, Y), np.einsum('ijk,ik->ij', d, X)], -1) * uvk + R(seed).uniform(0, 7, (n, 1, 2)); i = np.arange(n)[:, None] * 4
    m = Mesh(Q.reshape(-1, 3), np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]), np.clip(C, 0, 1).reshape(-1, 3), mat, uv.reshape(-1, 2), np.repeat(N, 4, 0).astype(F), **k); return clean(m) if mat == 'plain' else m
def beam(a, b, w, h, c, up=(0, 1, 0), caps=0, skip=(), mat='wood', uvk=1.0, end=None, **k):
    """a squared timber from a to b, w wide and h high (along up). caps: 1 = end at b, 2 = at a, 3 = both. skip = sides left out: 0 top, 1, 2 bottom, 3"""
    a, b = A(a, float), A(b, float); T = unit(b - a); X = unit(np.cross(A(up, float), T)); Y = np.cross(T, X); s = [X * x * w / 2 + Y * y * h / 2 for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; q = R(int(abs(a @ A([91, 37, 53]) + b @ A([17, 71, 29])) * 10)); Q = [[b + s[i], a + s[i], a + s[(i + 1) % 4], b + s[(i + 1) % 4]] for i in range(4) if i not in skip]; C = [A(c) * q.uniform(.92, 1.06) for _ in Q]; e = A(c) * 1.18 if end is None else A(end)
    if caps & 1: Q.append(list(s + b)); C.append(e)
    if caps & 2: Q.append([a + x for x in s[::-1]]); C.append(e)
    return quads(Q, C, mat, uvk, int(q.integers(999)), **k)
def tones(n, seed, c0=WD0, c1=WD1): q = R(seed); t = (q.permutation(n)[:, None] + .5) / n; return (c0 * (1 - t) + c1 * t) * (1 + q.uniform(-.04, .04, (n, 3)) * A([1, .6, .3]))
def boards(x0, x1, z0, z1, n, seed=0, y=0.0, g=.020, d=.036, cut=1, c0=WD0, c1=WD1):
    """a floor of n boards that lie along X, with grooves between them. It ends in half a groove, so that two floors meet in a whole one"""
    q = R(seed); e = np.linspace(z0, z1, n + 1); T = tones(n, seed, c0, c1); Q, C = [], []
    for i in range(n):
        a, b, t = e[i], e[i + 1], T[i]; xs = [x0, x1] if (i % 2 or not cut) else [x0, x0 + (x1 - x0) * q.uniform(.28, .72), x1]; hi = t * .84
        for j in range(len(xs) - 1): Q.append([(xs[j], y, b - g), (xs[j + 1], y, b - g), (xs[j + 1], y, a + g), (xs[j], y, a + g)]); C.append([t * (q.uniform(.82, 1.12) if j else 1)] * 4)
        Q += [[(x0, y, a + g), (x1, y, a + g), (x1, y - d, a), (x0, y - d, a)], [(x0, y - d, b), (x1, y - d, b), (x1, y, b - g), (x0, y, b - g)]]; C += [[hi, hi, DEEP, DEEP], [DEEP, DEEP, hi, hi]]
    return quads(Q, C, 'wood', 1.0, seed)
def wall(a, b, y0, y1, n, seed, c0=WD0, c1=WD1, low=.74):
    """upright boards from a = (x, z) to b; the front looks to (up) x (b - a): from left to right for whoever looks at it from outside"""
    e = A(a, float) + (A(b, float) - A(a, float)) * np.linspace(0, 1, n + 1)[:, None]; return quads([[(e[i, 0], y0, e[i, 1]), (e[i, 0], y1, e[i, 1]), (e[i + 1, 0], y1, e[i + 1, 1]), (e[i + 1, 0], y0, e[i + 1, 1])] for i in range(n)], [[t * low, t, t, t * low] for t in tones(n, seed, c0, c1)], 'wood', 1.0, seed)
def bunting(a, b, sag, n, w, L, cols, front=(0, 0, -1), k=5, r=.011, sw=.45):
    """a cord with n small pennants of cloth"""
    a, b, fr = A(a, float), A(b, float), A(front, float); at = lambda t: a + (b - a) * t - A([0, sag * 4 * t * (1 - t), 0]); ln_ = np.linalg.norm(b - a); o = [clean(ring3([at(t) for t in np.linspace(0, 1, k)], r, (.88, .78, .58)))]; v, f, c = [], [], []
    for i in range(n): t = (i + .5) / n; u = w / 2 / ln_; m = at(t); v += [at(t - u), m + fr * .014, at(t + u), m - A([0, L, 0]) + fr * .035]; f += [(4 * i, 4 * i + 3, 4 * i + 1), (4 * i + 1, 4 * i + 3, 4 * i + 2)]; q = V(*cols[i % len(cols)]); c += [q, q, q, q * .86]
    g = look(Mesh(v, f, A(c), 'cloth', A(v)[:, :2] * 2.0, sharp=5, leaf=.35, glow=.10), fr); g.sway = np.where(g.v[:, 1] < np.interp(g.v @ (b - a), sorted([a @ (b - a), b @ (b - a)]), [a[1], b[1]] if a @ (b - a) < b @ (b - a) else [b[1], a[1]]) - sag - L * .5, sw, 0).astype(F); o.append(g); return join(*o)
def pennon(at, L, H, c0, c1, d=(-1, 0, -.45), n=5, stripe=None, sw=.40):
    """a long pennant that flies from a pole: at = the middle of its broad end"""
    d = unit(A(d, float)); nn = unit(np.cross(d, A([0, 1.0, 0]))); x = np.linspace(0, 1, n); hh = H / 2 * (1 - x) ** .85 + .003; wv = .075 * L * sin(x * 5.4) * x ** .7; P = np.stack([A(at) + d * (x * L)[:, None] + nn * wv[:, None] + A([0, 1.0, 0]) * (hh * k - .06 * L * x * x)[:, None] for k in (-1, 0, 1)], 1); m = cells(P, np.stack([np.zeros((2, 3)) + (V(*stripe) if stripe is not None and i == 1 else mix(V(*c0), V(*c1), .5 + .5 * cos(x[i] * 5.4 + .9))) for i in range(n - 1)]), 'cloth', 2.0, sharp=80, gloss=.10); m.leaf += .30; m.glow += .10; m.sway = (sw * np.clip(((m.v - A(at)) @ d) / L, 0, 1) ** 1.2).astype(F); return m
def lantern(at, s=1.0, n=6, roof=IRON):
    """a small lantern that hangs from at"""
    IR = V(*IRON); m = ringed([(0, 0), (.072, 0), (.060, .032), (.066, .150), (.104, .146), (0, .232)], [IR * .7, IR, (V(1.0, .70, .24), V(1.0, .88, .52)), IR * .7, (V(*roof), V(*roof) * 1.25)], n, sharp=40, gloss=.4); g = (m.c[:, 0] > .9) & (m.c[:, 1] > .6); m.glow = np.where(g, 1.0, .05).astype(F); h = clean(ring3([(-.030, .205, 0), (0, .285, 0), (.030, .205, 0)], .008, IR)); return join(m, h).scale(s).move(*(A(at, float) - A([0, .285 * s, 0])))
def pulley(r, w, n=12, c=(RED0, RED1), sp=CRM, dk=V(.42, .06, .07), hub=GOLD1):
    """a grooved rope wheel with painted spokes, round the origin, its axle along X"""
    a = np.linspace(0, TAU, n + 1); pr = [(0, .66), (.24, .62), (.28, .36), (.78, .40), (1.0, .50), (.84, 0)]; pr = pr + [(q, -x) for q, x in pr[-2::-1]]; P = np.stack([np.stack([a * 0 + x * w, cos(a) * q * r, sin(a) * q * r], 1) for q, x in pr]); on = np.ones((n, 3)); S_ = np.where((np.arange(n) % 2)[:, None] > 0, sp, dk); half = [on * hub, on * hub * .75, S_, on * c[1], on * c[0] * .8]; m = out(cells(P, np.stack(half + half[::-1]), sharp=40, gloss=.55)); m.glow += .08; return m
# ---------- a raised path: deck_a up, deck_m on, deck_b off. The cross-section is the same at every joint
def shear(m, s, z0): m.solid(); m.v[:, 1] += (s * (m.v[:, 2] - z0)).astype(F); m.nn[:, 2] -= (s * m.nn[:, 1]).astype(F); m.nn = unit(m.nn).astype(F); return m
def edges(z0, z1, y=1.40, caps=0): return [beam((s * 1.45, y + .02, z0), (s * 1.45, y + .02, z1), .10, .14, WASH, skip=(2,), caps=caps, end=WASH * .92) for s in (-1, 1)] + [beam((s * 1.40, y - .15, z0), (s * 1.40, y - .15, z1), .12, .20, WD0 * .92, skip=(0,), caps=caps) for s in (-1, 1)] + [quads([[(-1.4, y - .052, z0), (1.4, y - .052, z0), (1.4, y - .052, z1), (-1.4, y - .052, z1)]], [DEEP])]
def bent(z, y): return [beam((s * 1.36, -.08, z), (s * 1.36, y - .06, z), .16, .16, WD0 * V(1.02, 1, 1), up=(0, 0, 1)) for s in (-1, 1)] + [beam((-1.50, y - .33, z), (1.50, y - .33, z), .13, .16, WD0 * 1.05, caps=3)]
def brace(z0, y0, z1, y1): return [beam((s * 1.462, y0, z0), (s * 1.462, y1, z1), .035, .10, WD0 * 1.16, skip=(2,)) for s in (-1, 1)]
def decked(top, rest, **k):
    """shade worked out here; the floor stays light, because its few points all lie in the corner at the edge boards"""
    n = len(top.v); m = bake_ao(join(top, *rest), 40, 1.6, True); m.ao[:n] = np.maximum(m.ao[:n], .92); return dict(mesh=m, meta=dict(noao=True, **k))
def deck_m(): return decked(boards(-1.4, 1.4, -2, 2, 10, 5, 1.40), edges(-2, 2) + bent(-1, 1.40) + bent(1, 1.40) + brace(-1, .14, 1, 1.02) + brace(-1, 1.02, 1, .14))
def deck_a():
    """boards that run uphill, with strips of wood across"""
    k = .28; z0 = -2.5; o = [boards(-2.5, 2.482, -1.4, 1.4, 8, 3, 0, .017, .032).turn(0, 90, 0), quads([[(-1.4, -.036, 2.5), (1.4, -.036, 2.5), (1.4, 0, 2.482), (-1.4, 0, 2.482)]], [[DEEP, DEEP, WD0, WD0]])]; T = tones(8, 9, V(.62, .43, .27), V(.92, .72, .48))
    for i in range(8): z = -2.08 + i * .57; o.append(beam((-1.30, .012, z), (1.30, .012, z), .075, .055, T[i], caps=3, skip=(2,)))
    top = shear(join(*o), k, z0); y = lambda z: k * (z - z0); rest = [shear(join(*edges(-2.44, 2.5, 0.0, 2)), k, z0), quads([[(-1.4, 0, -2.5), (-1.4, -.10, -2.5), (1.4, -.10, -2.5), (1.4, 0, -2.5)]], [WD0 * .8])]; rest[-1] = look(rest[-1], (0, 0, -1)); return decked(top, rest + bent(1.5, y(1.5)) + bent(-.5, y(-.5)) + brace(-.5, .06, 1.5, .74) + brace(-.5, .30, 1.5, .10))
def deck_b():
    """the end: a painted board, pennants and two lamps; free between x = -1.3 and 1.3"""
    fl = boards(-1.4, 1.4, -1, .6, 4, 8, 1.40); x = np.linspace(-1.4, 1.4, 9); g, d, y = .020, .036, 1.40; Q = [[(x[i], y, 1.0), (x[i + 1], y, 1.0), (x[i + 1], y, .6 + g), (x[i], y, .6 + g)] for i in range(8)]; C = [COR * V(.95, 1, 1) if i % 2 else WASH for i in range(8)]; Q.append([(-1.4, y, .6 + g), (1.4, y, .6 + g), (1.4, y - d, .6), (-1.4, y - d, .6)]); C.append(WD0); top = join(fl, quads(Q, C, 'wood', 1.0, 4)); o = edges(-1, 1.0, 1.40, 1) + [beam((-1.5, 1.27, .985), (1.5, 1.27, .985), .035, .26, WASH * .96, skip=(2,))] + bent(-.02, 1.40) + bent(.86, 1.40) + brace(-.02, .30, .86, 1.0) + [beam((-1.30, .12, .95), (1.30, 1.0, .95), .035, .10, WD0 * 1.16), beam((1.30, .12, .91), (-1.30, 1.0, .91), .035, .10, WD0 * 1.10)]; halo = []
    for s in (-1, 1):
        px, pz = s * 1.43, .90; o += [ringed([(.040, 1.36), (.034, 1.80), (.026, 2.32)], [COR, CRM], 6, sharp=80, gloss=.35).move(px, 0, pz), brass(ball(.052, GOLD, (px, 2.35, pz), 0, sharp=89), GOLD, .78, .12), pennon((px, 2.16, pz), .62, .25, COR if s < 0 else V(.03, .42, .50), COR * 1.04 if s < 0 else TUR, (s, 0, -.55), 5, CRM), beam((px, 1.40, -.84), (px, 1.92, -.84), .055, .055, WD0 * 1.1, up=(0, 0, 1)), lantern((s * 1.47, 1.965, -.84), 1.05, 6), bunting((px, 1.88, -.80), (px, 2.06, pz), .13, 5, .17, .17, [SUN, CRM, TUR, COR], (s, 0, 0))]; halo.append((s * 1.47, 1.78, -.84, .9, (1.0, .55, .18)))
    return decked(top, o, two=1, nolod=1, halo=halo)
def raft():
    """one animal stands on it: floor at y = 0, water at y = -.12; the barrels look out at both sides"""
    q = R(5); T = tones(5, 6, V(.68, .49, .31), V(.93, .73, .49)); X = .470; x = np.linspace(-X, X, 6); g, h = .009, .050; Q, C = [], []; RP, RK = V(.93, .84, .64), V(.62, .50, .32)
    for i in range(5): a, b = x[i] + g * (i > 0), x[i + 1] - g * (i < 4); z0, z1 = -.85 + q.uniform(0, .05), .85 - q.uniform(0, .05); t = T[i]; Q += [[(b, 0, z1), (b, 0, z0), (a, 0, z0), (a, 0, z1)], [(a, -h, z0), (a, 0, z0), (b, 0, z0), (b, -h, z0)], [(b, -h, z1), (b, 0, z1), (a, 0, z1), (a, -h, z1)]]; C += [[t] * 4, [t * 1.12] * 4, [t * 1.12] * 4]
    top = quads(Q, C, 'wood', 1.2, 3); i, j = X - .01, .82; o = [quads([[(i, -h + .006, .80), (i, -h + .006, -.80), (-i, -h + .006, -.80), (-i, -h + .006, .80)], [(X, -h, -j), (X, 0, -j), (X, 0, j), (X, -h, j)], [(-X, -h, j), (-X, 0, j), (-X, 0, -j), (-X, -h, -j)]], [DEEP * .8, WD1, WD1])]
    for z in (-.53, .53):                                                                  # two cords over the floor, on to the rope round the barrels
        o.append(beam((-.50, -h - .030, z * .52), (.50, -h - .030, z * .52), .10, .060, WD0, caps=3, skip=(0,))); e = [(-.046, .001), (-.023, .017), (0, .004), (.023, .017), (.046, .001)]
        o.append(clean(look(sheet([[(sx * X, y, z + dz) for sx in (-1, 1)] for dz, y in e], [[RK, RK], [RP, RP], [RK, RK], [RP, RP], [RK, RK]], sharp=80), (0, 1, 0)))); o += [clean(look(quads([[(s * X, .004, z - .046), (s * X, .004, z + .046), (s * .535, -.095, z + .046), (s * .535, -.095, z - .046)]], [RP * .95]), (s, .5, 0))) for s in (-1, 1)]
    a = RAD(np.linspace(-205, 105, 7)); zz = A([-.27, -.215, -.046, .046, .215, .27]); rr = A([.120, .134, .152, .152, .134, .120]); K0, K1 = V(.60, .33, .16), V(.88, .56, .29); st = np.where((np.arange(6) % 2)[:, None] > 0, K0, K1) * .6 + (K0 + K1) * .2; I6 = np.ones((6, 3)) * V(.36, .33, .36); P = np.stack([np.stack([cos(a) * r, sin(a) * r, a * 0 + z], 1) for z, r in zip(zz, rr)]); bar = cells(P, np.stack([I6, st, np.ones((6, 3)) * RP * .95, st, I6]), sharp=60, gloss=.25); bar = facing(bar, bar.v[bar.f].mean(1) * V(1, 1, 0))
    lid = lambda s: poly(np.stack([cos(a) * .118, sin(a) * .118, a * 0 + s * .262], 1), K1 * .95, (0, 0, s)); keg = join(bar, lid(1), lid(-1)); o += [(keg.copy() if sx > 0 else mirror(keg)).move(sx * .423, -.198, sz * .53) for sx in (-1, 1) for sz in (-1, 1)]; px, pz = .435, .79
    for sx, sz in ((1, -1), (1, 1), (-1, 1)): o.append(beam((sx * px, -.02, sz * pz), (sx * px, .115, sz * pz), .052, .052, WD1 * .95, up=(0, 0, 1), caps=1))
    for a_, b_ in (((px, -pz), (px, pz)), ((-px, -pz), (-px, pz)), ((-px, -pz), (px, -pz))): t = np.linspace(0, 1, 4); p = np.stack([a_[0] + (b_[0] - a_[0]) * t, .094 - .035 * 4 * t * (1 - t), a_[1] + (b_[1] - a_[1]) * t], 1); o.append(clean(ring3(p, .0145, RP)))
    o += [ringed([(.024, -.02), (.017, .660)], [(COR, CRM)], 5, sharp=89, gloss=.3).move(-px, 0, -pz), brass(ringed([(0, -.036), (.036, 0), (0, .036)], [GOLD] * 2, 5, sharp=180).move(-px, .674, -pz), GOLD, .78, .12), pennon((-px, .545, -pz), .40, .20, V(.80, .10, .09), COR * 1.04, (-1, 0, -.35), 4, CRM)]
    n = len(top.v); m = bake_ao(join(top, *o), 40, .6, False); m.ao[:n] = np.maximum(m.ao[:n], .90); return dict(mesh=m, meta=dict(noao=True, nolod=1, two=1))
# ---------- the winners
def rosette(r, c0, c1, at, n=18):
    """a pleated rosette with two ribbon tails, looks to -Z"""
    a = np.linspace(0, TAU, n + 1); z = .020 * (np.arange(n + 1) % 2); ring_ = lambda q, h: np.stack([cos(a) * q, sin(a) * q, h], 1); pl = look(cells(np.stack([ring_(r * .50, z * 0 + .030), ring_(r * (1 + .05 * (np.arange(n + 1) % 2)), .006 + z)]), np.where((np.arange(n) % 2)[:, None] > 0, c0, c1)[None], sharp=12, gloss=.7), (0, 0, 1)); mid = dome(r * .56, c0 * .5 + c1 * .5, (0, 0, .022), (0, 0, 1), 10, .32, .95, np.minimum(c1 * 1.12, .99)); Q, C = [], []
    for s in (-1, 1): d, e = unit(A([s * .36, -1])), unit(A([1, s * .36])); w = r * .30; b = d * r * .4; f = d * r * 1.95; Q.append([(*(b - e * w * .8), .0), (*(f - e * w), .008), (*(f + e * w), .008), (*(b + e * w * .8), .0)]); C.append([c0 * .8, c0, c1, c0])
    t = look(quads(Q, C, 'plain', gloss=.5), (0, 0, 1)); m = join(pl, mid, t); m.glow += .14; return m.turn(0, 180, 0).move(*at)
def drape(cx, w, h, hem, c0, c1, back=-.28, m=13, seed=0):
    """a cloth that lies on the block and falls over its front (-Z) in folds, with a golden hem"""
    u = np.linspace(-1, 1, m); zig = np.where(np.arange(m) % 2, 1.0, -1.0); rows = [(h + .006, back, 0), (h + .006, -.860, 0), (h - .030, -.880, .004), (None, -.888, .018), (None, -.892, .026), (None, -.892, .028)]; low = hem + .16 * h * u ** 2; P = []
    for i, (y, z, am) in enumerate(rows): yy = {3: low * .55 + (h - .03) * .45, 4: low + .034, 5: low}.get(i, u * 0 + (y or 0)); P.append(np.stack([cx + u * w / 2 * (1 + .02 * i), yy, z - am * zig], 1))
    P = A(P); k = np.repeat((zig * .5 + .5)[None], 5, 0) * A([0.6, .6, 1, 1, 1])[:, None] + A([.35, .35, 0, 0, 0])[:, None]; g = look(sheet(P[:5], mix(np.zeros((5, m, 3)) + c0, c1, np.clip(k, 0, 1)), 'cloth', 1.6, sharp=80, gloss=.18), (0, .4, -1)); t = clean(look(sheet(P[4:], mix(np.zeros((2, m, 3)) + GOLD * .82, V(*GOLD1), zig * .5 + .5), sharp=80, gloss=.9), (0, 0, -1))); g.glow += .16; t.glow += .20; return [g, t]
def laurel(p, n, L, seed=0):
    """a hanging garland: leaves grow from the middle to both ends"""
    p = line(p, 41); q = R(seed); t = (np.arange(n) + .5) / n; i = (t * 40).round().astype(int); T = unit(np.gradient(p, axis=0))[i] * np.where(t < .5, -1, 1)[:, None]; s = np.where(np.arange(n) % 2, 1, -1)[:, None]; Up = np.stack([-T[:, 1], T[:, 0], T[:, 2] * 0], 1); D = T * .80 + Up * s * .62 + A([0, 0, -.28]); tone = q.uniform(size=(n, 1)); m = leaflets(p[i], D, np.zeros((n, 3)) + A([0, .35, -1]) + Up * s * -.25, L * q.uniform(.9, 1.12, n), L * .27, V(.10, .34, .10) * (1 - tone) + V(.16, .42, .10) * tone, V(.38, .66, .20) * (1 - tone) + V(.56, .76, .24) * tone, fold=.35, leaf=.35, seed=seed); m.gloss += .35; m.glow += .20; return m
def podium():
    H0, H1 = V(.66, .42, .23), V(.95, .70, .43); RD, TQ = (V(.60, .04, .07), V(.98, .20, .16)), (V(.03, .34, .45), V(.10, .68, .72)); AU, AG, BZ = (V(.86, .48, .06), V(1.0, .84, .34)), (V(.56, .62, .72), V(.95, .97, .99)), (V(.56, .26, .10), V(.96, .62, .36)); o, tp = [], []
    for j, (x0, x1, h, cl, md, r) in enumerate(((-.7, .7, .66, RD, AU, .165), (.7, 2.1, .44, TQ, AG, .118), (-2.1, -.7, .30, TQ, BZ, .084))):
        cx = (x0 + x1) / 2; tp.append(boards(x0, x1, -.85, .85, 5, 11 + j, h, .013, .020, 0, H0, H1)); o += [beam((x0, h - .046, -.835), (x1, h - .046, -.835), .030, .052, H1 * .98, skip=(1,)), beam((x0, h - .046, .835), (x1, h - .046, .835), .030, .052, H1 * .9, skip=(3,)), wall((x0, -.815), (x1, -.815), 0, h - .07, 6, 21 + j, H0, H1), wall((x1, .815), (x0, .815), 0, h - .07, 4, 31 + j, H0, H1)]
        lo = 0 if j else .28; o += [wall((x1 - .001, -.85), (x1 - .001, .85), 0 if j == 1 else .28, h - .018, 4, 41 + j, H0, H1)] if j < 2 else []; o += [wall((x0 + .001, .85), (x0 + .001, -.85), 0 if j == 2 else .28, h - .018, 4, 51 + j, H0, H1)] if j != 1 else []
        w = 1.02; hem = [.115, .085, .055][j]; o += drape(cx, w, h, hem, *cl, seed=j); o.append(rosette(r, *md, (cx, [.330, .218, .150][j], -.925))); y1 = h - .045; dp = [.26, .17, .105][j]; o.append(laurel([(x0 + .05, y1, -.905), (cx - .40, y1 - dp * .72, -.935), (cx, y1 - dp, -.945), (cx + .40, y1 - dp * .72, -.935), (x1 - .05, y1, -.905)], [26, 24, 22][j], [.125, .105, .085][j], j)); o += [dome(.036, md[0], (x, y1 + .004, -.890), (0, 0, -1), 6, .7, .9, md[1]) for x in (x0 + .06, x1 - .06)]
    w = join(*o); w.glow = np.maximum(w.glow, np.where((w.nn[:, 2] < -.5) & (w.v[:, 2] < -.79), .13, 0)).astype(F); return decked(join(*tp), [w], two=1, nolod=1)
# ---------- a rope way
def headframe(pad):
    """two posts, a beam that carries the axle of the big wheel at (0, 3.75, 0); free between the posts below 3.3"""
    o = []
    for s in (-1, 1):
        o += [ringed([(.128, -.08), (.112, 3.40), (.104, 4.16)], [(WD0 * .95, WD0 * 1.12), (WD0 * 1.12, WD0 * 1.2)], 7, 'wood', 1.0, sharp=80).move(s * 1.35, 0, 0), soil(blob((.24, .13, .22), (.6, .6, .6), (s * 1.35, .02, 0), 0, .25, 1.7, 3 + s, sharp=40), 1, h=2)]; o[-1] = boxuv(clean(o[-1])).paint(lambda v, n: mix(np.broadcast_to(V(.44, .41, .39), v.shape), V(.74, .71, .66), smooth(-.4, .9, n[:, 1]))); o[-1].mat[:] = o[0].mat[0] * 0 + STONE_
        o += [beam((s * 1.35, 1.50, z * .05), (s * 1.35, -.06, z * .78), .10, .11, WD0 * 1.08) for z in (-1, 1)] + [beam((s * 1.58, 3.75, 0), (s * .155, 3.75, 0), .15, .20, WD1 * .92, caps=3), beam((s * 1.27, 3.36, 0), (s * .90, 3.68, 0), .09, .10, WD0 * 1.12), beam((s * .215, 3.82, 0), (s * .215, 4.15, 0), .075, .10, IRON * 1.2, up=(0, 0, 1), mat='plain', gloss=.5)]
        o.append(ringed([(.110, 3.535), (.150, 3.575), (.150, 3.925), (.106, 3.965)], [RP0 * .8, (RP0, RP1), RP1], 7, sharp=60).move(s * 1.35, 0, 0))
    o += [beam((-1.66, 4.21, 0), (1.66, 4.21, 0), .13, .15, WD1 * .90, caps=3), pulley(.335, .165).move(0, 3.75, 0), clean(tube([(-.17, 3.75, 0), (.17, 3.75, 0)], .036, tuple(IRON), 5, caps=False, gloss=.6))]; return o
STONE_ = Mesh([[0, 0, 0]], [], mat='stone').mat[0]
def shingles(x0, x1, ridge, eave, rows, n, seed, c0, c1):
    """one side of a roof: ridge and eave = (y, z). The lower end of every shingle lies on the row below"""
    q = R(seed); r, e = A(ridge, float), A(eave, float); d = e - r; nn = unit(A([-d[1], d[0]])) * np.sign(d[1]) * -1; nn = nn if nn[0] > 0 else -nn; pt = lambda x, t, l: (x, *(r + d * t + nn * l)); Q, C = [], []
    for i in range(rows):
        t0, t1 = i / rows, (i + 1) / rows; xs = np.linspace(x0, x1, n + 1) + (np.concatenate([[0], q.uniform(-.05, .05, n - 1) + (.5 if i % 2 else 0) * (x1 - x0) / n * .5, [0]])); tn = tones(n, seed + i, c0, c1)
        for j in range(n): u = t1 + .035 + q.uniform(-.02, .02) * (i < rows - 1); a, b = xs[j], xs[j + 1]; Q.append([pt(a, t0, 0), pt(a, u, .040), pt(b, u, .040), pt(b, t0, 0)]); k = tn[j]; C.append([k * .55, k * 1.05, k * 1.05, k * .55])
    m = quads(Q, C, 'wood', 1.4, seed); m.glow += .20 if nn[1] < 0 else .06; return look(m, (0, *nn))       # the side of -Z lies in the shade
def zip_a():
    o = headframe(0); T0, T1 = V(.08, .42, .52), V(.26, .72, .74); rg, ev = (4.86, 0), (4.20, .70); X = 1.86; k = V(.42, .27, .17)
    for s in (-1, 1):
        e = (ev[0], s * ev[1]); o += [shingles(-X, X, rg, e, 4, 9, 7 + s, T0, T1), look(quads([[(-X, ev[0] - .012, e[1]), (X, ev[0] - .012, e[1]), (X, rg[0] - .03, 0), (-X, rg[0] - .03, 0)]], [[k * .8, k * .8, k, k]]), (0, -1, 0)), beam((-X, ev[0] - .015, s * (ev[1] + .02)), (X, ev[0] - .015, s * (ev[1] + .02)), .045, .085, WASH, caps=3)]
        o += [beam((s * X, ev[0] + .01, z * (ev[1] + .02)), (s * X, rg[0] + .035, 0), .055, .11, WASH, up=(0, 1, 0)) for z in (-1, 1)]; g = Mesh([(s * (X - .10), ev[0] + .03, -.62), (s * (X - .10), ev[0] + .03, .62), (s * (X - .10), rg[0] - .05, 0)], [(0, 1, 2)], WD1 * .95, 'wood', [(0, 0), (1.2, 0), (.6, .6)]); o.append(look(g, (s, 0, 0)))
        o += [beam((s * 1.42, 3.02, 0), (s * 1.80, 3.02, 0), .05, .055, IRON * 1.1, caps=1, mat='plain', gloss=.5), beam((s * 1.44, 2.82, 0), (s * 1.64, 3.00, 0), .035, .035, IRON, mat='plain', gloss=.5), lantern((s * 1.72, 3.00, 0), 1.35, 6, COR * .85)]
    o.append(beam((-X - .03, rg[0] + .045, 0), (X + .03, rg[0] + .045, 0), .13, .06, T0 * 1.1, caps=3, skip=(2,))); return dict(mesh=join(*o), meta=dict(two=1, nolod=1, halo=[(s * 1.72, 2.76, 0, 1.4, (1.0, .55, .18)) for s in (-1, 1)]))
def zip_b():
    """the end: soft rope pads round the posts, pennants below the beam"""
    o = headframe(1); k = 5; y0, dy = .16, .31; pr, cl = [(.115, y0)], []
    for i in range(k): c0, c1 = (COR * .55, COR * V(1.0, 1.25, 1.2)) if i == 2 else (RP0 * .75, RP1 * V(1, 1.02, 1.05)); pr += [(.225, y0 + (i + .5) * dy), (.165 if i < k - 1 else .115, y0 + (i + 1) * dy)]; cl += [(c0, c1), (c1, c0)]
    for s in (-1, 1):
        p = ringed(pr, cl, 7, 'straw', 2.0, sharp=89); o += [p.move(s * 1.35, 0, 0), brass(ball(.105, GOLD, (s * 1.35, 4.36, 0), 0, sharp=89), GOLD, .78, .12), bunting((s * 1.22, 3.66, -.085), (s * .22, 3.66, -.085), .02, 4, .235, .29, [COR, CRM, TUR, SUN] if s < 0 else [CRM, SUN, TUR, COR][::-1], (0, 0, -1), 2)]
    return dict(mesh=join(*o), meta=dict(two=1, nolod=1))
def zip_h():
    """a basket on two small wheels: the origin lies on the rope, the floor at y = -2.10"""
    IR = V(.34, .29, .30); o = [clean(ringed([(0, -.046), (.105, -.040), (.074, 0), (.105, .040), (0, .046)], [RED1, RED0, RED0, RED1], 9, sharp=50, gloss=.6)).turn(0, 0, 90).move(0, .074, z) for z in (-.19, .19)]; n = 20; a = np.linspace(0, TAU, n + 1); se = lambda c: np.sign(c) * np.abs(c) ** .82; ov = lambda kx, kz, y: np.stack([se(cos(a)) * kx, a * 0 + y, se(sin(a)) * kz], 1)
    for s in (-1, 1): o += [beam((s * .062, .075, z), (s * .062, -.165, z * .10), .018, .055, IR * 1.25, mat='plain', gloss=.6, skip=()) for z in (-.20, .20)]
    o += [clean(tube([(0, -.13, 0), (0, -.62, 0)], [.026, .022], tuple(IR * 1.1), 5, caps=False, gloss=.6)), beam((-.085, -.14, 0), (.085, -.14, 0), .05, .05, IR, mat='plain', gloss=.6, caps=3), beam((0, -.63, -.54), (0, -.63, .54), .055, .065, WD1 * .9, caps=3)] + [beam((-.36, -.655, z), (.36, -.655, z), .055, .05, WD1, caps=3) for z in (-.48, .48)]
    S0, S1, B0, B1 = V(.66, .43, .20), V(.95, .74, .42), COR * .85, V(1.0, .86, .62); ck = lambda c0, c1, k: np.where(((np.arange(n) + k) % 2)[:, None] > 0, c0, c1); wl = [ov(.455, .700, -2.150), ov(.478, .728, -2.060), ov(.492, .744, -1.965), ov(.502, .755, -1.870), ov(.506, .760, -1.780)]; o.append(out(cells(A(wl), np.stack([ck(S0, S1, 0), ck(S0, S1, 1), ck(B0, B1, 0), ck(S0, S1, 1)]), 'straw', 2.5, sharp=70, gloss=.10))); rim = cells(A([ov(.500, .754, -1.795), ov(.527, .777, -1.745), ov(.495, .745, -1.718), ov(.470, .720, -1.765)]), np.stack([ck(S0 * .9, S1 * .9, 0), ck(S0 * 1.1, S1 * 1.03, 1), ck(S0, S1, 0)]), 'straw', 2.5, sharp=80); c = rim.v[rim.f].mean(1); mid = c * V(1, 0, 1); mid = mid / np.maximum(np.sqrt((mid[:, 0] / .498) ** 2 + (mid[:, 2] / .748) ** 2), 1e-6)[:, None] + V(0, -1.765, 0); o.append(facing(rim, c - mid))
    inn = cells(A([ov(.470, .720, -1.765), ov(.458, .706, -1.930), ov(.440, .685, -2.100)]), np.stack([ck(S0 * .80, S1 * .86, 0), ck(S0 * .72, S1 * .78, 1)]), 'straw', 2.5, sharp=70); o.append(facing(inn, inn.v[inn.f].mean(1) * V(-1, 0, -1)))
    fl = poly(ov(.440, .685, -2.100)[:-1], S1 * .86, (0, 1, 0)); fl.mat[:] = o[-1].mat[0]; fl.uv = (fl.v[:, [0, 2]] * 2.5).astype(F); o += [fl, poly(ov(.455, .700, -2.150)[:-1], S0 * .7, (0, -1, 0))]
    for sx in (-1, 1):
        for sz in (-1, 1): p = A([sx * .405, -1.735, sz * .530]); o.append(clean(ring3([(sx * .345, -.65, sz * .48), p], .0125, RP1 * .95))); o.append(clean(blob(.040, tuple(RP0 * 1.05), tuple(p + A([sx * .008, .012, sz * .008])), 0, sharp=89)))
    return dict(mesh=join(*o), meta=dict(ground=False, aofar=1.0, nolod=1, two=1))
PROPS = dict(board=board, mush=mush, pepper=pepper, bounce=bounce, rainbow=rainbow, mole=mole, mound=mound, clock=clock, shrink=shrink, goldbox=goldbox,
    snack_elephant=bananas, snack_koala=eucalyptus, snack_kangaroo=mango, snack_squirrel=acorn_, snack_calf=radish, snack_hamster=seed,
    potato=potato, flagred=lambda: flag(1), flagblue=lambda: flag(0), cow1=lambda: cow(0), cow2=lambda: cow(1), wheelring=wheelring, bosscrown=bosscrown, podium=podium,
    deck_a=deck_a, deck_m=deck_m, deck_b=deck_b, raft=raft, zip_a=zip_a, zip_b=zip_b, zip_h=zip_h)
