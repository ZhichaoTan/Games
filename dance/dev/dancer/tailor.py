"""Cloth for the other outfits (fits.py): shirts, dresses, coats, collars, hoods, scarves, ribbons and trims made from the body itself or from rings of points, and what is painted on them.
   Lengths in metres, y up, z to the front; f = landmarks of the figure (looks.Fig)."""
from looks import *
from PIL import Image, ImageDraw
PI = np.pi
# ---- places on the figure
def mid(f, y):
    """middle of the trunk from front to back at height y"""
    if not hasattr(f, '_mid'):
        b = f.p['body']; ys = np.arange(f.crotch, f.neck, .02); m = []
        for v in ys: S = b.P[(np.abs(b.P[:, 1] - v) < .015) & (np.abs(b.P[:, 0]) < .1)]; m.append((S[:, 2].min() + S[:, 2].max()) / 2 if len(S) else 0)
        f._mid = (ys, np.clip(np.convolve(np.pad(m, 2, 'edge'), np.ones(5) / 5, 'valid'), -.01, .024))
    return np.interp(y, *f._mid)
def armaxis(f, ax):
    r = f.rig; g = lambda n: r.pos[r.idx[n]]; X = [g('leftUpperArm'), g('leftLowerArm'), g('leftHand')]; xs = [q[0] for q in X]; return np.interp(ax, xs, [q[1] for q in X]), np.interp(ax, xs, [q[2] for q in X])
def armshare(q):
    on = np.array([(q.J >= a) & (q.J <= b) for a, b in ((7, 9), (11, 13), (22, 51))]).any(0); return (q.W * on).sum(1)
def oval(w, front, back, n=2.3):
    """a rounded box as radius by direction (0 = front)"""
    def r(a): s, c = np.abs(np.sin(a)), np.cos(a); d = np.where(c > 0, front, back); return 1 / ((s / w) ** n + (np.abs(c) / d) ** n) ** (1 / n)
    return r
def pro(knots):
    """[(y, ...values)] -> value by y, smooth between the knots"""
    from scipy.interpolate import PchipInterpolator
    k = sorted(knots); ys = [a[0] for a in k]; g = [PchipInterpolator(ys, [a[i] for a in k]) for i in range(1, len(k[0]))]; return lambda y: [h(np.clip(y, ys[0], ys[-1])) for h in g]
# ---- shapes
def finer(p):
    """every triangle becomes four"""
    T = p.T; E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel(); n, m = len(p.P), len(T); mixv = lambda v: np.concatenate([v, (v[u[:, 0]] + v[u[:, 1]]) / 2])
    o, w = top4(np.concatenate([p.J[u[:, 0]], p.J[u[:, 1]]], 1), np.concatenate([p.W[u[:, 0]], p.W[u[:, 1]]], 1) / 2, int(max(4, p.J.max() + 1))); p.J = np.concatenate([p.J, o]).astype('i4'); p.W = np.concatenate([p.W, w]); p.P, p.N, p.U = mixv(p.P), mixv(p.N), mixv(p.U)
    if p.vcat is not None: p.vcat = np.concatenate([p.vcat, p.vcat[u[:, 0]]])
    a, b, c = inv[:m] + n, inv[m:2 * m] + n, inv[2 * m:] + n; p.T = np.concatenate([np.stack([T[:, 0], a, c], 1), np.stack([a, T[:, 1], b], 1), np.stack([c, b, T[:, 2]], 1), np.stack([a, b, c], 1)]).astype('i4'); p.rim = np.zeros((0, 2), int); return p
def even(P, T, V, k, times=6, hold=None):
    """smooths values V over the net of triangles"""
    ids = weld_ids(P); n = ids.max() + 1; c = np.bincount(ids)[:, None]; A = np.zeros((n, V.shape[1])); np.add.at(A, ids, V); A /= c; E = np.unique(np.sort(np.concatenate([ids[T[:, [0, 1]]], ids[T[:, [1, 2]]], ids[T[:, [2, 0]]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; deg = np.maximum(np.bincount(E.ravel(), minlength=n)[:, None], 1)
    for _ in range(times):
        S = np.zeros_like(A); np.add.at(S, E[:, 0], A[E[:, 1]]); np.add.at(S, E[:, 1], A[E[:, 0]]); A = A * (1 - k) + S / deg * k
        if hold: A = hold(A, ids)
    return A[ids]
def cloth(b, f, name, low, arm=None, hole=None, neck=None, off=.007, trunk=None, sleeve=None, smooth=8, cat=2, scale=.9, legs=.5, thick=.010, fine=True, ends=True, wsm=3):
    """a shirt, dress top or coat grown from the body. low: height of the hem (number or function of P giving > 0 where cloth is); arm: sleeves end at this |x|, or hole: |x| of the armhole without sleeves; neck(P) > 0 where cloth is;
       trunk(y) -> [half width, front, back] and sleeve(t, angle) -> radius: the cloth stands at least so far off the axis (t = 0 shoulder .. 1 wrist; angle 0 = front, pi/2 = up)"""
    s = b.copy(name); s.D = {}; s.vcat = None; s.outline = 1.; s.lock = None; lo = low if np.isscalar(low) else f.crotch + .02; C = s.P[s.T].mean(1); lim = arm if arm is not None else f.sh + .09; s.take((C[:, 1] > lo - .05) & (C[:, 1] < f.head + .02) & (np.abs(C[:, 0]) < lim + .03) & (np.abs(C[:, 0]) < f.wr + .035))
    if fine: finer(s)
    ids = weld_ids(s.P); N = smooth_normals(s.P, s.T, ids); P0 = s.P.copy(); o = np.broadcast_to(off(P0) if callable(off) else off, len(P0)).copy(); P = P0 + N * o[:, None]; wa = armshare(s); ax, sg = np.abs(P[:, 0]), np.sign(P[:, 0])
    if trunk: cz = mid(f, P[:, 1]); d = np.hypot(P[:, 0], P[:, 2] - cz); a = np.arctan2(P[:, 0], P[:, 2] - cz); w, fr, bk = trunk(P[:, 1]); R = oval(w, fr, bk)(a); k = (1 - wa) * (ss(f.army + .03, f.army - .05, P[:, 1]) if hole is None else ss(f.army - .03, f.army - .10, P[:, 1])); g = 1 + (np.maximum(R / np.maximum(d, 1e-4), 1) - 1) * k; P[:, 0] *= g; P[:, 2] = cz + (P[:, 2] - cz) * g
    if sleeve: ay, az = armaxis(f, ax); dy, dz = P[:, 1] - ay, P[:, 2] - az; d = np.hypot(dy, dz); t = (ax - f.sh) / (f.wr - f.sh); R = sleeve(np.clip(t, 0, 1.1), np.arctan2(dy, dz)); k = ss(.3, .9, wa) * ss(f.sh + .0, f.sh + .05, ax); g = 1 + (np.maximum(R / np.maximum(d, 1e-4), 1) - 1) * k; P[:, 1] = ay + dy * g; P[:, 2] = az + dz * g
    Nw = np.zeros((ids.max() + 1, 3)); np.add.at(Nw, ids, N); Nw /= np.linalg.norm(Nw, axis=1, keepdims=True) + 1e-9; B0 = np.zeros_like(Nw); np.add.at(B0, ids, P0); cn = np.bincount(ids)[:, None]; B0 /= cn; ow = np.zeros(len(Nw)); np.add.at(ow, ids, o); ow /= cn[:, 0]
    hold = lambda A, _: A + Nw * np.maximum(ow * .75 - ((A - B0) * Nw).sum(1), 0)[:, None]; s.P = even(P0, s.T, P, .5, smooth, hold)
    F = np.zeros((len(P0), 52)); np.add.at(F, (np.arange(len(P0))[:, None], s.J), s.W); L = F[:, 14:22].sum(1) * (1 - legs); F[:, 14:22] *= legs; F[:, 0] += L; F = even(P0, s.T, F, .5, wsm) if wsm else F; s.J, s.W = top4(np.tile(np.arange(52), (len(F), 1)), F, 52); s.J = s.J.astype('i4')
    s.N = smooth_normals(s.P, s.T, ids); s.rim = np.zeros((0, 2), int); wa = None
    s = clip(s, s.P[:, 1] - low if np.isscalar(low) else low(s.P))
    if hole is not None: s = clip(s, hole(s.P) if callable(hole) else hole + .9 * np.maximum(f.army - .055 - s.P[:, 1], 0) - np.abs(s.P[:, 0]))
    elif arm is not None: s = clip(s, arm - np.abs(s.P[:, 0]))
    if neck: s = clip(s, neck(s.P))
    s.N = smooth_normals(s.P, s.T)
    if thick: hem(s, thick)
    s.cat = cat; s.scale = scale; s.ratio = .5; s.low = .45; s.name = name; return s
def crew(f, d=.0, wide=None):
    """round neckline: d > 0 = lower and wider"""
    k = 1.22 if f.sh > .1 else 1.; rw, y0 = (wide or .058 * k + d * .7), f.neck + .012
    def g(P): dp = .018 + (.034 * k + d - .008) * ss(f.nz - .025, f.nz + .045, P[..., 2]); x, v = np.abs(P[..., 0]) / rw, np.maximum(y0 - P[..., 1], 0) / dp; return np.where(np.abs(P[..., 0]) > .14, .1, (np.hypot(x, v) - 1) * dp)
    return g
def vee(f, y, w=.052, d=0., p=1.):
    """V neckline down to height y, w = half width at the neck"""
    c = crew(f, d)
    def g(P): up = np.clip((P[..., 1] - y) / (f.neck - y), 0, 2) ** p; return np.minimum(c(P), np.where((P[..., 2] > f.nz + .02) & (P[..., 1] > y), np.abs(P[..., 0]) - w * up, .1))
    return g
def high(f, up=.05, tilt=.12):
    """closed collar that stands at the neck, up metres high"""
    return lambda P: np.where(np.abs(P[..., 0]) > .09, .1, f.neck + up - tilt * (P[..., 2] - f.nz) - P[..., 1])
def grid(name, Q, W=None, body=None, bone=None, closed=True, cat=2, scale=.3, out=None, uv=None):
    """a part from rows x columns of points; closed: the last column lies on the first. Weights: given (J, W), from the body, or one bone"""
    m, n = Q.shape[0] - 1, Q.shape[1] - 1; P = Q.reshape(-1, 3); i = np.arange(m)[:, None] * (n + 1) + np.arange(n)[None]; q = i.ravel(); T = np.concatenate([np.stack([q, q + n + 1, q + 1], 1), np.stack([q + 1, q + n + 1, q + n + 2], 1)]); a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); T = T[a > 1e-10]; N = smooth_normals(P, T)
    c = Q.mean(1) if out is None else np.broadcast_to(out, (m + 1, 3)); s = (N * (P - np.repeat(c, n + 1, 0))).sum()
    if s < 0: T = T[:, ::-1].copy(); N = -N
    U = np.stack(np.meshgrid(np.linspace(.002, .998, n + 1), np.linspace(.004, .996, m + 1)), 2).reshape(-1, 2) if uv is None else uv; p = Part(name, P, N, U, np.zeros((len(P), 4), int), np.tile([1., 0, 0, 0], (len(P), 1)), T, None, None, cat, scale=scale); p.low = .6; p.rim = np.zeros((0, 2), int)
    if W is not None: p.J, p.W = W[0].astype('i4'), W[1]
    elif bone is not None: p.J[:] = bone
    elif body is not None: borrow(p, body)
    return p
def frame(path, closed, up=(0, 1, 0)):
    d = np.roll(path, -1, 0) - np.roll(path, 1, 0) if closed else np.gradient(path, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; u = np.array(up, float) - d * (d @ np.array(up, float))[:, None]; u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-9; return d, u, np.cross(d, u)
def tube(name, path, rx, ry=None, n=8, closed=False, rough=0., seed=0, ends=True, power=2., up=(0, 1, 0), **k):
    """a string with thickness: rx sideways, ry upwards, per point of the path. rough = tufts of fur"""
    path = np.asarray(path, float); m = len(path); d, u, s = frame(path, closed, up); rx = np.broadcast_to(rx, m).astype(float); ry = rx if ry is None else np.broadcast_to(ry, m).astype(float); a = np.linspace(0, 2 * PI, n + 1); e = 2 / power; co, si = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e
    g = 1 + rough * np.random.default_rng(seed).uniform(-1, 1, (m, n + 1)); g[:, -1] = g[:, 0]; Q = path[:, None] + s[:, None] * (co[None] * rx[:, None] * g)[..., None] + u[:, None] * (si[None] * ry[:, None] * g)[..., None]
    if closed: Q = np.concatenate([Q, Q[:1]])
    elif ends: Q = np.concatenate([path[:1, None].repeat(n + 1, 1), Q, path[-1:, None].repeat(n + 1, 1)])
    p = grid(name, Q, **k); q = np.concatenate([path, path[:1]]) if closed else (np.concatenate([path[:1], path, path[-1:]]) if ends else path); c = np.repeat(q, n + 1, 0)
    if (p.N * (p.P - c)).sum() < 0: p.T = p.T[:, ::-1].copy(); p.N = -p.N
    return p
def bind(p, w):
    """weights from {bone number: strength per point}"""
    n = len(p.P); ks = list(w); F = np.stack([np.broadcast_to(w[k], n) for k in ks], 1).astype(float); o = np.argsort(-F, 1)[:, :4]; v = np.take_along_axis(F, o, 1); J = np.array(ks)[o]
    if J.shape[1] < 4: J = np.pad(J, ((0, 0), (0, 4 - J.shape[1]))); v = np.pad(v, ((0, 0), (0, 4 - v.shape[1])))
    p.J, p.W = J.astype('i4'), v / v.sum(1, keepdims=True); return p
def line_of(rig, root, pts, kind='string', st=60, dr=5, g=3, lim=.7, r=.012, **k):
    """a swinging line through these points, held by the bone root -> its bones"""
    b = []
    for q in pts[:-1]: b.append(len(rig.names)); rig.names.append(f's{len(rig.names)}'); rig.pos.append(np.array(q, float)); rig.parent.append(rig.idx[root] if len(b) == 1 else b[-2])
    rig.chains.append(dict(kind=kind, b=b, tail=[float(x) for x in pts[-1]], r=r, st=st, dr=dr, g=g, lim=lim, **k)); return b
def gown(rig, f, name, y0, rad, length, n=48, rows=8, chains=12, bones=2, a0=0., a1=2 * PI, root='hips', cz=None, wtop=.25, spring=(95, 7, 5), under=None, low=None, gap=.006, cat=3, scale=.5, zig=0., r=.012, thick=0, st2=None):
    """skirts, coat tails, frills round the trunk: rad(t, a) = distance from the axis at t = 0 waist .. 1 hem in direction a (0 = front, the dancer's left is +), length: number or function of a. Swings on `chains` lines of `bones` bones"""
    hip = rig.idx[root]; cz = mid(f, y0) if cz is None else cz; full = a1 - a0 > 6.2; a = np.linspace(a0, a1, n + 1); L = np.broadcast_to(length(a) if callable(length) else length, n + 1).astype(float); t = np.linspace(0, 1, rows + 1)[:, None]; A = np.broadcast_to(a, (rows + 1, n + 1)); R = rad(np.broadcast_to(t, A.shape), A).copy(); Y = y0 - L[None] * t
    if under:
        for i in range(rows + 1):
            for yy in {round(float(v), 2) for v in Y[i]}:
                on = np.abs(Y[i] - yy) < .006
                if yy >= f.crotch - .04: R[i, on] = np.maximum(R[i, on], radius_at(under, yy, a[on], 0, cz) + gap)
                elif low: R[i, on] = np.maximum(R[i, on], radius_at(low, yy, a[on], 0, cz, .03) + gap)      # over wide trousers
        R = gaussian_filter(R, (.6, 1.2), mode=('nearest', 'wrap' if full else 'nearest')) if n >= 24 else R
    if zig: R = R + (np.arange(n + 1) % 2 * 2 - 1)[None] * zig * np.minimum(1, t * 2.5)
    if full: R[:, -1] = R[:, 0]
    Q = np.stack([np.sin(A) * R, Y, cz + np.cos(A) * R], 2); span = chains if full else chains - 1; B = []
    for c in range(chains):
        g = a0 + (a1 - a0) * c / span; k = np.interp(g, a, np.arange(n + 1)); q = lambda v: np.array([np.interp(k, np.arange(n + 1), [np.interp(v, t[:, 0], Q[:, j, i]) for j in range(n + 1)]) for i in range(3)]); vs = np.linspace(.10, 1, bones + 1) if bones > 1 else [.05, 1]; B.append(line_of(rig, root, [q(v) for v in vs], 'skirt', *spring, lim=.05, r=r)); 
        if st2: rig.chains[-1].update(st2)
    F = np.zeros((Q.shape[0] * Q.shape[1], len(rig.names))); tt = np.broadcast_to(t, A.shape).ravel(); u = (A.ravel() - a0) / (a1 - a0) * span; c0 = np.minimum((u + 1e-9).astype(int), span - 1); fr = ss(0, 1, u - c0); c1 = (c0 + 1) % chains; w0 = 1 - ss(.02, wtop, tt); i = np.arange(len(tt)); F[i, hip] = w0; s = np.clip((tt - .1) / .9, 0, 1) * bones
    for j in range(bones):
        lo = ss(j - .25, j + .25, s) if j else 1.; up = ss(j + .75, j + 1.25, s) if j < bones - 1 else 0.; w = (1 - w0) * np.maximum(lo - up, 0)
        for c, e in ((c0, 1 - fr), (c1, fr)): np.add.at(F, (i, np.array(B)[c, j]), w * e)
    o = np.argsort(-F, 1)[:, :4]; w = np.take_along_axis(F, o, 1); p = grid(name, Q, W=(o, w / w.sum(1, keepdims=True)), closed=full, cat=cat, scale=scale, out=(0, y0, cz)); p.cz = cz; p.size = (n, rows); p.low = .55
    if thick: p.rim = edge_of(p); hem(p, thick)
    return p
def edge_of(p):
    """the open borders of a part, as pairs of points"""
    E = np.concatenate([p.T[:, [0, 1]], p.T[:, [1, 2]], p.T[:, [2, 0]]]); ids = weld_ids(p.P); k = np.sort(ids[E], 1); u, inv, c = np.unique(k, axis=0, return_inverse=True, return_counts=True); return E[c[inv.ravel()] == 1]
def overlay(q, name, fn, d=.004, thick=.004, cat=None, scale=None, sm=0):
    """a second layer on a part, where fn(P) > 0: collars, lapels, flaps, yokes"""
    s = q.copy(name); s.rim = np.zeros((0, 2), int); s.img = s.mask = None; s = clip(s, fn(s.P)); s.N = smooth_normals(s.P, s.T); s.P = s.P + s.N * (d(s.P)[:, None] if callable(d) else d); s.ratio = 1
    if sm: s.P = even(s.P, s.T, s.P, .4, sm)
    s.rim = edge_of(s); hem(s, thick); s.cat = q.cat if cat is None else cat; s.scale = scale or q.scale; return s
def zat(q, x, y, side=1):
    """how far to the front (side 1) or the back (-1) the cloth reaches at x, y"""
    T = q.P[q.T]; x = float(x); h, d, _, _ = M._ray(np.array([[x, y, side * 1.]]), np.array([[0, 0, -1. * side]]), T[:, 0], T[:, 1] - T[:, 0], T[:, 2] - T[:, 0], 3., 0.); assert h[0] >= 0, (q.name, x, y); return side * (1 - d[0])
def disc(name, at, nrm, r, h=.004, n=10, up=(0, 1, 0), body=None, bone=None, cat=6, scale=.05, shape=None):
    """a button, a gem, a badge"""
    z = np.array(nrm, float); z /= np.linalg.norm(z); x = np.cross(up, z); x /= np.linalg.norm(x); y = np.cross(z, x); a = np.linspace(0, 2 * PI, n + 1); g = shape(a) if shape else 1.; e = np.stack([np.cos(a) * g, np.sin(a) * g], 1); Q = np.stack([np.array(at) + (e[:, :1] * x + e[:, 1:] * y) * r * k + z * hh for k, hh in ((1.06, -h), (1.0, h * .6), (.72, h), (0, h * 1.15))]); uv = np.concatenate([.5 + e * .49 * k for k in (1, .98, .7, 0)]); uv[:, 1] = 1 - uv[:, 1]; return grid(name, Q, body=body, bone=bone, cat=cat, scale=scale, out=np.array(at) - z * .05, uv=uv)
def bow(name, at, size, nrm=(0, 0, 1), body=None, bone=None, cat=6, scale=.25, tails=.9, fat=.36, droop=.18, spread=.32):
    """a ribbon bow: two loops, a knot, two ends"""
    z = np.array(nrm, float); z /= np.linalg.norm(z); x = np.cross((0, 1, 0), z); x /= np.linalg.norm(x); y = np.cross(z, x); at = np.array(at, float); L = []; R3 = lambda A: at + A[..., :1] * x * size + A[..., 1:2] * y * size + A[..., 2:] * z * size
    for s in (1, -1):
        u = np.linspace(0, 1, 9)[:, None]; a = np.linspace(0, 2 * PI, 11)[None]; h = .10 + (.40 - .10) * np.sin(np.clip(u * 1.12, 0, 1) * PI * .62) ** 1.1; q = np.sin(np.clip(u, 0, 1) * PI) ** .6 * fat * .5 + .035; X = s * (.05 + .95 * u) * np.ones_like(a); Y = np.sin(a) * h - droop * u ** 1.6; Zz = np.cos(a) * q * (1 - .35 * u) + .10 + .10 * np.sin(u * PI); Q = R3(np.stack([X, Y, Zz], 2)); Q[-1] = Q[-1].mean(0); g = grid(name, Q, body=body, bone=bone, cat=cat, scale=scale); g.U = g.U * [.5, .44] + [0 if s > 0 else .5, 0]; L.append(g)
        if tails:
            u = np.linspace(0, 1, 6)[:, None]; v = np.linspace(-1, 1, 4)[None]; w = .09 + .13 * u; X = s * (.05 + spread * u ** .8 + v * w * .9) ; Y = -.05 - tails * u + v * s * .06 * u - (np.abs(v) < .5) * (u > .99) * .0 - .10 * u * (v * s > 0); Zz = .07 + .05 * np.sin(u * PI) + .03 * np.sin(v * 2); Q = R3(np.stack([X * np.ones_like(Y), Y, Zz * np.ones_like(Y)], 2)); g = grid(name, Q, body=body, bone=bone, closed=False, cat=cat, scale=scale, out=at - z); g.U = g.U * [.24, .34] + [.02 if s > 0 else .52, .62]; L.append(g)
    a = np.linspace(0, 2 * PI, 9)[None]; u = np.linspace(-1, 1, 5)[:, None]; r = np.sqrt(np.clip(1 - (u * .92) ** 2, 0, 1)) * .5 + .5; Q = R3(np.stack([np.cos(a) * .115 * r, u * .15 * np.ones_like(a), np.sin(a) * .115 * r + .13], 2)); g = grid(name, Q, body=body, bone=bone, cat=cat, scale=scale); g.U = g.U * [.2, .3] + [.78, .64]; L.append(g); p = M.join(name, L, scale=scale, ratio=1.); p.low = .7; p.cat = cat; p.rim = np.zeros((0, 2), int); return p
def legs_of(b, f, name, hi, lo, r=None, off=.004, cat=4, scale=.4, thick=.006, smooth=4, slant=None):
    """long socks, tall boots, close trousers: the legs of the body from hi down to lo, r(y, angle) = least distance from the axis of the leg"""
    s = b.copy(name); s.D = {}; s.vcat = None; s.outline = 1.; s.lock = None; C = s.P[s.T].mean(1); s.take((C[:, 1] < hi + .05) & (C[:, 1] > lo - .05) & (np.abs(C[:, 0]) < f.sh + .1)); finer(s); ids = weld_ids(s.P); N = smooth_normals(s.P, s.T, ids); P = s.P + N * off; P0 = s.P.copy()
    if r: cx, cz = legaxis(f, P[:, 1]); sg = np.sign(P[:, 0]); dx, dz = P[:, 0] - sg * cx, P[:, 2] - cz; d = np.hypot(dx, dz); g = np.maximum(r(P[:, 1], np.arctan2(dx * sg, dz)) / np.maximum(d, 1e-4), 1); P[:, 0] = sg * np.maximum(np.abs(sg * cx + dx * g), .003); P[:, 2] = cz + dz * g
    s.P = even(P0, s.T, P, .4, smooth); s = clip(s, hi - s.P[:, 1] + (slant(s.P) if slant else 0)); s = clip(s, s.P[:, 1] - lo); s.N = smooth_normals(s.P, s.T); hem(s, thick); s.cat = cat; s.scale = scale; s.ratio = 1; return s
def legaxis(f, y):
    r = f.rig; g = [r.pos[r.idx[n]] for n in ('leftFoot', 'leftLowerLeg', 'leftUpperLeg')]; ys = [q[1] for q in g]; return np.interp(y, ys, [q[0] for q in g]), np.interp(y, ys, [g[0][2] - .012, g[1][2] - .01, g[2][2] + .004])
def widen(q, f, k):
    """trousers wider or narrower: k(y) = factor on the distance from the axis of the leg"""
    side = np.sign(sum((q.W * (q.J == f.rig.idx['left' + n])).sum(1) - (q.W * (q.J == f.rig.idx['right' + n])).sum(1) for n in ('UpperLeg', 'LowerLeg', 'Foot')) + 1e-6 * q.P[:, 0]); cx, cz = legaxis(f, q.P[:, 1]); g = k(q.P[:, 1]); q.P[:, 0] = side * cx + (q.P[:, 0] - side * cx) * g; q.P[:, 2] = cz + (q.P[:, 2] - cz) * g; q.N = smooth_normals(q.P, q.T); return q
# ---- paint
def paper(p, f, size=1024, grey=.88):
    """an empty canvas on part p, everything in the colour the player chose"""
    c = limb(Canvas(p, size, None, grey), f); c.front = c.z - mid(f, c.y); return c
def dl(X, Y, pts, closed=False):
    """distance to a line through points"""
    pts = [tuple(p) for p in pts]; pts = pts + pts[:1] if closed else pts; D = np.full(X.shape, 1e9, 'f4')
    for (a, b), (c, d) in zip(pts, pts[1:]): ex, ey = c - a, d - b; t = np.clip(((X - a) * ex + (Y - b) * ey) / max(ex * ex + ey * ey, 1e-12), 0, 1); D = np.minimum(D, np.hypot(X - a - ex * t, Y - b - ey * t))
    return D
def poly(X, Y, pts):
    """distance inside a polygon: > 0 inside"""
    ins = np.zeros(X.shape, bool); q = list(pts)
    for (a, b), (c, d) in zip(q, q[1:] + q[:1]):
        if b != d: ins ^= ((b > Y) != (d > Y)) & (X < (c - a) * (Y - b) / (d - b) + a)
    return np.where(ins, 1, -1) * dl(X, Y, pts, True)
def seam(c, d, on=1, w=.0011, k=.42, soft=.006):
    """a sewn line where the distance d is 0, with a little shade beside it"""
    c.dark(k * c.edge(w - np.abs(d)) * on); c.dark(.10 * np.clip(1 - np.abs(d) / soft, 0, 1) * on); return c
def stitch(c, d, along, on=1, col=None, w=.0008, step=.007, k=.3):
    m = c.edge(w - np.abs(d)) * (np.sin(along * 2 * PI / step) > -.35) * on
    if col: c.paint(m, col)
    else: c.dark(m * k)
    return c
def button(c, X, Y, x, y, r, col, on=1, holes=True, gloss=.6):
    d = np.hypot(X - x, Y - y); c.dark(.35 * np.clip(1 - np.hypot(X - x, Y - y + r * .25) / (r * 1.5), 0, 1) ** .5 * (d > r * .9) * on); c.paint(c.edge(r - d) * on, col, gloss=gloss, glow=0); c.dark(.3 * c.edge(r * .13 - np.abs(d - r * .72)) * on); c.paint(c.edge(r * .3 - np.hypot(X - x + r * .4, Y - y - r * .4)) * on * .75, '#ffffff')
    if holes:
        for i in (-1, 1): c.dark(.6 * c.edge(r * .13 - np.hypot(X - x - i * r * .22, Y - y)) * on)
    return c
def around(c, f): """angle round the trunk, 0 = front"""; return np.arctan2(c.x, c.z - mid(f, c.y))
def round_arm(c, f): ay, az = armaxis(f, c.ax); return np.arctan2(c.y - ay, c.z - az)      # 0 = front, pi/2 = up
_fold = {}
def folds_of(src, rig, f, sex):
    """the painter's light and shade on the jacket and the trousers of sample C and the satin jacket of B, without their colours: points in the room of this figure and a value round 1"""
    S, kind = src; key = src
    if key not in _fold:
        q = base(S)[0][kind]; im = q.img; l = lum(im); on = im[..., 3] > .5
        if S == 'C' and kind == 'top':
            red = im[..., 0] > im[..., 1] + .08; y, x = np.mgrid[0:l.shape[0], 0:l.shape[1]] / l.shape[0] * 2048; sleeves = y < 425; bad = red | (sleeves & (l > .33)) | (sleeves & (y > 85) & (np.abs(y - 205) < 34)) | ((np.abs(x - 1105) < 26) & (y > 720) & (y < 925)) | ((np.abs(x - 988) < 5) | (np.abs(x - 1026) < 9)) & (y > 540); light = (l > .36) & ~sleeves; light = grey_opening(grey_closing(light, (15, 15)), (9, 9)); ed = binary_dilation(light, iterations=9) & binary_dilation(~light & on, iterations=9) & ~sleeves; soft = (np.abs(x - 1024) < 56) & (y > 540); bad |= ed | soft; thin = grey_closing(l, (7, 7)) - l > .05; bad |= binary_dilation(thin, iterations=1) & ~light; ref = np.where(light, .67, np.where(sleeves, .165, .175)); v = l / ref; v = np.where(light, 1 + (v - 1) * 1.15, 1 + (v - 1) * .75)
        elif S == 'C': y, x = np.mgrid[0:l.shape[0], 0:l.shape[1]] / l.shape[0] * 1024; x = np.minimum(x, 1023 - x); soft = bad = ((x > 205) & (x < 425) & (y > 95) & (y < 490)) | ((y > 590) & (y < 685)); ref = np.median(l[on]); v = 1 + (l / ref - 1) * .45
        else: soft = None; r = median_filter(l[::4, ::4], 61); r = np.repeat(np.repeat(r, 4, 0), 4, 1); bad = ~on; v = np.clip((l + .12) / (r + .12), .4, 2.2) ** .5
        bad |= ~on; from scipy.ndimage import distance_transform_edt; i = distance_transform_edt(bad, return_distances=False, return_indices=True); v = gaussian_filter(np.clip(v[i[0], i[1]], .45, 1.5).astype('f4'), 1.4)
        if soft is not None: k = gaussian_filter(soft.astype('f4'), 6); v = v * (1 - k) + gaussian_filter(v, 14) * k
        _fold[key] = (v, bad)
    v, bad = _fold[key]; q, r = base(S); q = q[kind]
    if (S, sex) in (('C', 'f'), ('B', 'm')): q = fitto(q, r, rig, .80 if sex == 'f' else 1.2, arm=.74 if sex == 'f' else 1.3)
    else:
        q = fitto(q, r, rig, 1.)
    q.P[:, 1] += 0; c = Canvas(q, 1024, np.concatenate([np.repeat(v[..., None], 3, 2), q.img[..., 3:]], 2)); on = c.hit & (c.a > .5); return c.P[on], c.N[on], c.rgb[..., 0][on]
def drape(c, f, k=1., src=('C', 'top'), sex='f', where=1, bright=.35, mirror=False, shift=(0, 0, 0)):
    """takes the painted folds of a sample over to this cloth, by place"""
    from scipy.spatial import cKDTree
    key = ('pts', src, sex, round(f.neck, 4))
    if key not in _fold: P, N, v = folds_of(src, f.rig, f, sex); _fold[key] = (cKDTree(P + N * .06), v)
    t, v = _fold[key]; on = c.hit; Q = c.P[on] * ([-1, 1, 1] if mirror else 1) + c.N[on] * ([-1, 1, 1] if mirror else 1) * .06 + np.array(shift); d, i = t.query(Q, k=4, workers=2); w = 1 / (d + 1e-3); g = np.ones(c.a.shape, 'f4'); g[on] = (v[i] * w).sum(1) / w.sum(1); g = gaussian_filter(g, .8); e = (g - 1) * np.asarray(k); e = np.where(e > 0, e * bright, e) * where; c.rgb = np.clip(c.rgb * (1 + K(e)), 0, 1); return c
class Sketch:
    """a drawing in metres on clear ground, stamped on cloth: box = (x0, x1, y0, y1)"""
    def __init__(s, box, ppm=2400): s.box, s.k = box, ppm * 2; s.w, s.h = int((box[1] - box[0]) * s.k), int((box[3] - box[2]) * s.k); s.im = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def at(s, p): return ((p[0] - s.box[0]) * s.k, (s.box[3] - p[1]) * s.k)
    def poly(s, pts, col): s.d.polygon([s.at(p) for p in pts], col); return s
    def disc(s, x, y, r, col): a, b = s.at((x, y)); r *= s.k; s.d.ellipse((a - r, b - r, a + r, b + r), col); return s
    def line(s, pts, w, col):
        q = [s.at(p) for p in pts]; W = max(1, int(w * s.k)); s.d.line(q, col, W, 'curve')
        for a, b in (q[0], q[-1]): s.d.ellipse((a - W / 2, b - W / 2, a + W / 2, b + W / 2), col)
        return s
    def stroke(s, pts, w0, w1, col, n=40):
        """a brush line that gets thinner or thicker"""
        t = np.linspace(0, 1, n); p = np.array(pts, float); u = np.linspace(0, 1, len(p)); from scipy.interpolate import PchipInterpolator, CubicSpline; g = CubicSpline(u, p) if len(p) > 2 else (lambda t: p[0] + (p[-1] - p[0]) * np.asarray(t)[:, None]); q = g(t); 
        for i in range(n - 1): s.line([q[i], q[i + 1]], w0 + (w1 - w0) * t[i], col)
        return s
    def star(s, x, y, r, col, n=5, k=.45, a0=PI / 2): return s.poly([(x + np.cos(a0 + i * PI / n) * r * (1 if i % 2 == 0 else k), y + np.sin(a0 + i * PI / n) * r * (1 if i % 2 == 0 else k)) for i in range(2 * n)], col)
    def flower(s, x, y, r, col, heart, a0=0., n=5):
        for i in range(n): a = a0 + 2 * PI * i / n; s.disc(x + np.cos(a) * r * .58, y + np.sin(a) * r * .58, r * .44, col)
        s.disc(x, y, r * .34, heart); [s.disc(x + np.cos(a0 + PI / n + 2 * PI * i / n) * r * .5, y + np.sin(a0 + PI / n + 2 * PI * i / n) * r * .5, r * .07, heart) for i in range(n)]; return s
def stars(c, on=1, per=1500, seed=1, size=1., col='#ffffff', glow=.85):
    """little round stars, `per` on a square metre, most of them tiny"""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); H = np.argwhere(c.hit); n = int(min(per * len(H) * c.px ** 2, 6000)); q = H[r.integers(0, len(H), n)]; P = c.P[q[:, 0], q[:, 1]]; R = (.0008 + .0020 * r.random(n) ** 3) * size; d, i = cKDTree(P).query(c.P, workers=2); c.paint(np.clip((R[i] * 1.2 - d) / .0009 + .3, 0, 1) * on, col, glow=glow); return c
def stamp(c, sk, X, Y, on=1, tint=0, glow=None, gloss=None, k=1.):
    im = np.asarray(sk.im.resize((max(1, sk.w // 2), max(1, sk.h // 2)), Image.LANCZOS)).astype('f4') / 255; h, w = im.shape[:2]; u = (X - sk.box[0]) / (sk.box[1] - sk.box[0]); v = (sk.box[3] - Y) / (sk.box[3] - sk.box[2]); ok = (u > 0) & (u < 1) & (v > 0) & (v < 1); A = im[..., 3:]; pre = np.concatenate([im[..., :3] * A, A], 2); r = M.sample(pre, np.stack([np.clip(u, 0, 1).ravel(), np.clip(v, 0, 1).ravel()], 1), False).reshape(X.shape + (4,)); a = r[..., 3] * ok * on * k; c.paint(a, np.where(r[..., 3:] > 1e-3, r[..., :3] / np.maximum(r[..., 3:], 1e-3), 0), tint=tint, glow=glow, gloss=gloss); return c
def fluff(c, col=None, k=.16, f=70):
    """fur or fleece"""
    n = noise3(c.P, f, 3) * .6 + noise3(c.P, f * 2.2, 4) * .4; 
    if col: c.paint(np.ones_like(c.a), col)
    c.rgb = np.clip(c.rgb * (1 - K(np.clip(-n + .1, 0, 1) * k) + K(np.clip(n, 0, 1) * k * .3)), 0, 1); return c
def knit(c, X, Y, size=.011, k=.20):
    """stitches of thick wool: small V in columns"""
    u = X / size; v = Y / size * 1.15; g = np.abs((u % 1) - .5) * 2; d = np.abs(((v + g * .55) % 1) - .5) * 2; c.dark(k * (np.clip(1.25 - 2.4 * g, 0, 1) * .55 + np.clip(d * 2.2 - 1.2, 0, 1) * .5)); return c
def bare(c, f, b, y1=None):
    """clean skin on the trunk, where the picture of the sample has a shirt; the neck keeps its own"""
    arm = c.isarm & (c.ax > f.el + .06) & (c.ax < f.wr - .06); sk = np.median(c.rgb[arm & c.hit], 0); t = ((c.y < f.neck - .012) & (c.y > f.crotch - .12) & (c.ax < f.sh + .13)) | ((c.y > f.up) & (c.y < f.neck + .012) & (c.ax > .046) & (c.ax < f.sh + .13)); k = gaussian_filter(t.astype('f4'), 2.5); c.paint(k, sk, tint=0); c.dark(k * .05 * ss(.2, 1., np.abs(c.N[..., 0])) * ~c.isarm); sh = (c.ax > .012) * (c.ax < .085) * (c.z > .0); c.dark(k * sh * .12 * np.clip(1 - np.abs(c.y - (f.neck - .036 + .12 * c.ax - .5 * c.x ** 2)) / .0032, 0, 1)); return c
def sock(c, f, hi, col, on=1): k = c.edge(hi - c.y) * (c.y < f.crotch + .03) * ~c.isarm * on; c.paint(k, col); c.dark(k * .14 * ss(.3, 1., np.abs(c.N[..., 0]))); c.m[..., 0] *= 1 - k; return k
def glove(c, f, x, col, tint=None, fingers=True):
    """painted on the hand, from |x| = x"""
    k = c.edge(c.ax - x) * (c.wa > .5) * (1 if fingers else c.edge(f.wr + .085 - c.ax)); c.paint(k, col, tint=0, gloss=.3); c.dark(k * .5 * c.edge(.0012 - np.abs(c.ax - x - .004))); return k
def rolled(p, a0=0., a1=2 * PI):
    """for a part made by gown(): canvas fields c.a_ = angle, c.t = 0 waist .. 1 hem"""
    def f_(c): v, u = np.mgrid[0:c.h, 0:c.w]; c.a_ = a0 + (a1 - a0) * np.clip(((u + .5) / c.w - .002) / .996, 0, 1); c.t = np.clip(((v + .5) / c.h - .004) / .992, 0, 1); return c
    return f_
def gpaper(p, f, tall, a0=0., a1=2 * PI, wide=1536, grey=.9): return rolled(p, a0, a1)(paper(p, f, (wide, int(wide * tall)), grey))
def pleats(c, n, k=.32, sharp=.12):
    """painted knife pleats: a dark edge that fades to one side, and a thin light"""
    u = (c.a_ * n / (2 * PI)) % 1; g = ss(.02, .25, c.t); c.dark(k * g * (np.exp(-u / .22) * .8 + .35 * c.edge(.0012 - np.minimum(u, 1 - u) * .03))); c.rgb = np.clip(c.rgb * (1 + K(.07 * g * np.exp(-((u - .8) / .12) ** 2))), 0, 1); return c
def boytrunk(f, w=0., fr=0., bk=0.): return pro([(f.crotch, .152 + w, .092 + fr, .084 + bk), (f.hipy, .146 + w, .100 + fr, .090 + bk), (f.spine, .120 + w, .100 + fr, .070 + bk), (f.chest, .122 + w, .100 + fr, .078 + bk), (f.up, .138 + w, .100 + fr, .086 + bk)])
def girltrunk(f, w=0., fr=0., bk=0.): return pro([(f.crotch, .136 + w, .070 + fr, .080 + bk), (f.hipy, .130 + w, .078 + fr, .084 + bk), (f.spine, .108 + w, .084 + fr, .074 + bk), (f.chest - .03, .094 + w, .086 + fr, .062 + bk), (f.up, .104 + w, .092 + fr, .068 + bk)])
def round_neck(b, f, name, w, d, h, rx, ry, y=0., zb=0., n=30, m=8, cat=2, scale=.5, rough=0., tilt=.03, front=.35, power=2.):
    """a roll round the neck: scarf, fur collar, hood that hangs down (front < 1 = thinner in front). w, d = half width and depth of the ring"""
    a = np.linspace(0, 2 * PI, n + 1)[:-1]; bk = (1 - np.cos(a)) / 2; k = front + (1 - front) * bk ** 1.2; pt = np.stack([np.sin(a) * w, f.neck + y - tilt * (1 - bk) + h * bk, f.nz + .012 + np.cos(a) * d - zb * bk], 1); p = tube(name, pt, rx * k, ry * k, n=m, closed=True, rough=rough, body=b, cat=cat, scale=scale, power=power); p.low = .6; return p
def fur_on(q, name, pts, r, m=6, rough=.16, scale=.35, closed=True, seed=1):
    """a roll of fur along points of another part, moving with it"""
    p = tube(name, pts, r, n=m, closed=closed, rough=rough, seed=seed, body=q, cat=6, scale=scale); p.low = .6; c = limb(Canvas(p, (512, 64), None, .97), f_dummy); c.m[..., 0] = 0; fluff(c, '#fffaf4', .2, 90); c.done(); return p
class _F: sh = legx = 0; army = armz = legz = 0
f_dummy = _F()
def hempoints(g, up=0., step=1):
    """points along the hem of a gown()"""
    n, rows = g.size; Q = g.P[:(n + 1) * (rows + 1)].reshape(rows + 1, n + 1, 3); return (Q[-1] + (Q[-2] - Q[-1]) * up)[:-1:step]
def cufftube(t, f, x, r0, r1, name='fur', n=16, m=6, **k):
    """rolls round both wrists at |x|"""
    L = []
    for s in (1, -1): ay, az = armaxis(f, x); a = np.linspace(0, 2 * PI, n + 1)[:-1]; L.append(tube(name, np.stack([np.full(n, s * x), ay + np.sin(a) * r0, az + np.cos(a) * r0], 1), r1, n=m, closed=True, body=t, up=(1, 0, 0), **k))
    p = M.join(name, L, scale=L[0].scale, ratio=1.); p.low = .6; p.cat = L[0].cat; p.rim = np.zeros((0, 2), int); return p
def ribbon(rig, name, root, pts, w, nrm=(0, 0, 1), bones=3, thick=.004, cat=2, scale=.25, st=55, g=5, flare=0., fringe=0, r=.014, lim=.72):
    """a hanging end of cloth (scarf, sash, strap) on a swinging line of its own"""
    pts = np.array(pts, float); u = np.linspace(0, 1, len(pts)); v = np.linspace(0, 1, 9); q = np.stack([np.interp(v, u, pts[:, i]) for i in range(3)], 1); d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.cross(d, nrm); s /= np.linalg.norm(s, axis=1, keepdims=True); z = np.cross(s, d); W = w * (1 + flare * v); e = [(-1, 0), (-.9, 1), (0, 1.25), (.9, 1), (1, 0), (.9, -1), (0, -1), (-.9, -1), (-1, 0)]; Q = np.stack([q + s * (a * W)[:, None] + z * (b * thick / 2) for a, b in e], 1); b = line_of(rig, root, [np.array([np.interp(t, v, q[:, i]) for i in range(3)]) for t in np.linspace(0, 1, bones + 1)], 'string', st, 6, g, lim, r); p = grid(name, Q, cat=cat, scale=scale); t = np.repeat(v, 9) * bones; F = {rig.idx[root]: 1 - ss(0, .35, t)}
    for i in range(bones): lo = ss(i - .3, i + .3, t) if i else 1.; up = ss(i + .7, i + 1.3, t) if i < bones - 1 else 0.; F[b[i]] = np.maximum(lo - up, 0) * (1 - F[rig.idx[root]])
    bind(p, F); p.low = .7; return p
def shoes_of(src, rig, f, k=1., cat=4):
    """shoes of a sample on this foot, with the sole on the floor"""
    q = fitto(base(src)[0]['shoes'], base(src)[1], rig, 1., leg=k); y = q.P[:, 1]; lo = y.min(); q.P[:, 1] = np.where(y < f.ank, (y - lo) / (f.ank - lo) * f.ank, y); q.N = smooth_normals(q.P, q.T); q.name = 'shoes'; q.cat = cat; q.scale = .42; q.ratio = .95; return q
def boot(rig, f, k=.8, col=None, line=None, lo=.4, gloss=.45, sole=None):
    """the laced boots of sample C, without the mark"""
    s = shoes_of('C', rig, f, k); im = s.img; nologo(im, (270, 360, 330, 390), n=13); c = canvas(s, f, (1024, 1024)); l = lum(c.rgb); w = l > .7; c.rgb[w] = .25; grey(c, np.ones_like(l), lo, 1., gloss=gloss, q=(3, 99)) if not col else recol(c, np.ones_like(l), col, lo, q=(3, 99))
    if sole: c.paint(c.edge(.026 - c.y), sole)
    if line: c.paint(c.band(c.y, .014, .020), line, glow=.7)
    c.done(); return s
def outfit(p, f, b, over, extra, deep=.05, rings=1, hidden=None):
    """hides the body under cloth and puts everything in order"""
    for q in over: q.aobias = getattr(q, 'aobias', .2 if q.cat in (3, 4) else .13)
    M.hide(b, hidden if hidden is not None else over, deep, rings); return [M.drop_clear(p[k]) for k in FACE] + extra + [b] + over
