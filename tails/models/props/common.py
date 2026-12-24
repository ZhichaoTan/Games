"""Small things that every world shares: snacks, the surprise box, items of the race, prizes, things to wear, bits that fly about."""
from propkit import *
R = np.random.default_rng; sin, cos, pi = np.sin, np.cos, np.pi; A = np.array
from scipy.spatial import cKDTree as cKD
GOLD, GOLD1, GOLD0 = V(1.0, .66, .18), V(1.0, .84, .42), V(.70, .35, .08); CORAL = (.91, .30, .25); CREAM = (.96, .92, .84); LEAF0, LEAF1 = (.20, .42, .10), (.56, .76, .24); STEM = (.42, .30, .18)
AIR = dict(ground=False, aofar=1.0)                                                       # floats or is worn: no shade from the ground
# ---------- helpers
def line(pts, n=12):
    """a smooth line of n points through pts"""
    p = A(pts, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 1, n); i = np.minimum(t.astype(int), len(p) - 2); u = (t - i)[:, None] if p.ndim > 1 else t - i; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (-a + 3 * b - 3 * c + d) * u ** 3)
def unit(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def sheet(P, c=(.8, .8, .8), mat='plain', uvk=1.0, flip=False, **k):
    """a cloth of points P (rows, columns, 3): its front looks along (down the rows) x (across the columns). c = one colour or one for each point"""
    P = A(P, float); m, n = P.shape[:2]; L = lambda q: np.cumsum(np.concatenate([[0], q])); U = L(np.linalg.norm(P[1:] - P[:-1], axis=2).mean(1)); W = L(np.linalg.norm(P[:, 1:] - P[:, :-1], axis=2).mean(0)); i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).reshape(-1); f = np.concatenate([np.stack([i, i + n, i + n + 1], 1), np.stack([i, i + n + 1, i + 1], 1)]); f = f[:, ::-1] if flip else f
    p = P.reshape(-1, 3); ok = np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-7; c = np.asarray(c, F); return Mesh(p, f[ok], c.reshape(-1, 3) if c.ndim > 1 else c, mat, np.stack([np.tile(W, m), np.repeat(U, n)], 1) * uvk, sharp=k.pop('sharp', 70), **k)
oval = lambda t: sin(pi * np.clip(t, 0, 1) ** .80) ** .80; slim = lambda t: sin(pi * np.clip(t, 0, 1) ** .62) ** .85; heartleaf = lambda t: sin(pi * np.clip(t * .96 + .04, 0, 1) ** .60) ** .60
def blade(path, w, c0=LEAF0, c1=LEAF1, up=(0, 1, 0), fold=.35, prof=oval, n=7, rib=1.18, wave=0, seed=0, leaf=1.0, gloss=0.0):
    """a real leaf from its stem to its tip: two halves folded along the rib. w = half width, c0 to c1 = colours from stem to tip"""
    p = line(path, n); T = unit(np.gradient(p, axis=0)); S_ = unit(np.cross(T, A(up, float))); N = np.cross(S_, T); t = np.linspace(0, 1, n); ww = (w * prof(t))[:, None]; wv = (wave * w * sin(t * 17 + seed))[:, None]; o = []; col = mix(np.broadcast_to(V(*c0), (n, 3)), V(*c1), t); tone = R(seed).uniform(.94, 1.06)
    for s in (-1, 1): e = p + S_ * ww * s * (1 - fold * .3) + N * (ww * fold + wv * s); h = (p + e) / 2 - N * ww * fold * .12; o.append(sheet(np.stack([p, h, e], 1), np.clip(np.stack([col * rib, col, col * (.93 if s > 0 else 1.0)], 1) * tone, 0, 1), flip=s > 0, leaf=leaf, gloss=gloss))
    return join(*o)
def leaflets(B, D, U, L, W, c0, c1, fold=.25, seed=0, mid=.45, bend=.0, leaf=1.0):
    """many small leaves or petals of four triangles: B = where they start, D = which way they grow, U = which way they look (all n, 3); L long, W half wide"""
    q = R(seed); B, D = A(B, float), unit(A(D, float)); n = len(B); S_ = unit(np.cross(D, A(U, float) + 1e-6)); N = np.cross(S_, D); L = (np.zeros(n) + L)[:, None]; W = (np.zeros(n) + W)[:, None]; m = B + D * L * mid + N * bend * L; v = np.stack([B, m + S_ * W + N * W * fold, m, m - S_ * W + N * W * fold, B + D * L], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 5; f = np.concatenate([i + A(t) for t in ((0, 1, 2), (2, 1, 4), (0, 2, 3), (2, 4, 3))]); c0, c1 = np.zeros((n, 3)) + A(c0), np.zeros((n, 3)) + A(c1); k = q.uniform(.93, 1.07, (n, 1)); c = np.stack([c0, c0 * .4 + c1 * .6, (c0 + c1) / 2 * 1.10, (c0 * .4 + c1 * .6) * .94, c1], 1) * k[:, None]; return Mesh(v, f, np.clip(c, 0, 1).reshape(-1, 3), leaf=leaf, sharp=60)
def spikes(P, D, L, W, c0, c1, mid=.25, k=3, round_=.75, c=None, seed=0, leaf=.6):
    """small fat florets: k-sided, thickest at mid. round_ = 1 lights them all like one ball around c"""
    q = R(seed); P, D = A(P, float), unit(A(D, float)); n = len(P); X = unit(np.cross(D, q.normal(size=(n, 3)))); Y = np.cross(D, X); L = (np.zeros(n) + L)[:, None]; W = (np.zeros(n) + W)[:, None]; vs, ns = [], []
    for j in range(k): a = j / k * 2 * pi; d = X * cos(a) + Y * sin(a); vs.append(P + D * L * mid + d * W); ns.append(d)
    vs.append(P + D * L); ns.append(D); v = np.stack(vs, 1).reshape(-1, 3); nn = np.stack(ns, 1).reshape(-1, 3); m = k + 1; i = np.arange(n)[:, None] * m; f = np.concatenate([i + A((j, (j + 1) % k, k)) for j in range(k)]); c0, c1 = np.zeros((n, 3)) + A(c0), np.zeros((n, 3)) + A(c1); t = q.uniform(.94, 1.06, (n, 1)); col = np.stack([c0 * t] * k + [c1 * t], 1).reshape(-1, 3)
    if c is not None: nn = nn * (1 - round_) + unit(v - A(c)) * round_
    return Mesh(v, f, np.clip(col, 0, 1), nn=unit(nn).astype(F), leaf=leaf)
def fluff(P, N, L, w, c0, c1, lean=(0, 0, 0), wild=.35, seed=0, soft=1.0):
    """down: one thin pointed triangle for each tuft, root in the body, tip out, lit like the body below it"""
    q = R(seed); n = len(P); P, N = A(P, float), unit(A(N, float)); D = unit(N + np.asarray(lean, float) + q.normal(size=(n, 3)) * wild); B = unit(np.cross(D, q.normal(size=(n, 3)))); l = (np.zeros(n) + L) * q.uniform(.7, 1.3, n); r = P - N * .15 * l[:, None]; ww = (np.zeros(n) + w)[:, None] / 2; v = np.stack([r - B * ww, r + B * ww, r + D * l[:, None]], 1).reshape(-1, 3); k = q.uniform(.95, 1.05, (n, 1)); c = np.stack([np.asarray(c0) * k, np.asarray(c0) * k, np.asarray(c1) * k], 1).reshape(-1, 3)
    return Mesh(v, np.arange(n * 3).reshape(-1, 3), np.clip(c, 0, 1), nn=np.repeat(N, 3, 0), leaf=soft)
def spread(m, n, seed=0, keep=None):
    """n places spread evenly over a mesh: points and normals"""
    m.solid(); q = R(seed); a, b, c = (m.v[m.f[:, i]] for i in range(3)); ar = np.linalg.norm(np.cross(b - a, c - a), axis=1); i = q.choice(len(ar), n * 6, p=ar / ar.sum()); u = q.uniform(size=(n * 6, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); P = a[i] + (b - a)[i] * u[:, :1] + (c - a)[i] * u[:, 1:]; na, nb, nc = (m.nn[m.f[:, k]] for k in range(3)); N = unit(na[i] * (1 - u.sum(1, keepdims=True)) + nb[i] * u[:, :1] + nc[i] * u[:, 1:]); ca, cb, cc = (m.c[m.f[:, k]] for k in range(3)); C = ca[i] * (1 - u.sum(1, keepdims=True)) + cb[i] * u[:, :1] + cc[i] * u[:, 1:]
    if keep is not None: j = keep(P, N); P, N, C = P[j], N[j], C[j]
    d = np.sqrt(ar.sum() / n) * .72; ok = []                                                  # not too close to each other
    for k in range(len(P)):
        if len(ok) >= n: break
        if not ok or np.min(np.sum((P[ok] - P[k]) ** 2, 1)) > d * d: ok.append(k)
    return P[ok], N[ok], C[ok]
def crumb(m, k=3.0, mat='stone'):
    """a fine surface picture from three sides"""
    m.set(mat=mat); m = boxuv(m); m.uv = m.uv * k; return m
def clean(m): m.set(mat='plain'); m.uv = np.zeros((len(m.v), 2), F) + V(1.147, 1.701); return m         # polished: no surface picture at all
def stand(m, h=None, y=0.0, about=None):
    """puts a finished shape on y = 0 (or y) in the middle, h = its height"""
    lo, hi = m.v.min(0), m.v.max(0); k = h / (hi[1] - lo[1]) if h else 1; c = (lo + hi) / 2 if about is None else V(*about); m.move(-c[0], -lo[1], -c[2]).scale(k); return m.move(0, y, 0)
def plate(d2, h, e, puff=0.0, wide=.1, lo=(-.5, 0, -.2), hi=(.5, 1, .2)):
    """a flat thing cut out of dough: d2(x, y) = distance to its outline, h = half its thickness, e = how round the edge is, puff = how much the middle rises"""
    def f(p): d = d2(p[..., 0], p[..., 1]); z = np.abs(p[..., 2]) - h - puff * smooth(0, wide, -d); a, b = d + e, z + e; return (np.minimum(np.maximum(a, b), 0) + np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) - e) * .9
    f.box = (V(*lo), V(*hi)); return f
def model(*parts):
    """soft joined shape: parts = (shape, blend) or shape; op '-' as third entry cuts"""
    M = S.Model('m')
    for q in parts: q = q if isinstance(q, tuple) else (q, 0); (M.cut(q[0], q[1]) if len(q) > 2 else M.add(q[0], 'b', q[1]))
    return M
def dot(r, c, at, n, k=6, gloss=0, rise=.3):
    """a small round dome lying on a surface: at = place, n = the way it looks"""
    a = np.arange(k) / k * 2 * pi; T = S.frame(n); v = np.concatenate([np.stack([cos(a) * r, sin(a) * r, a * 0], 1), [[0, 0, r * rise]]]) @ T.T + A(at); return Mesh(v, [(i, (i + 1) % k, k) for i in range(k)], c, nn=unit(np.concatenate([np.stack([cos(a) * rise, sin(a) * rise, a * 0 + 1], 1), [[0, 0, 1]]]) @ T.T), gloss=gloss)
# ---------- snacks: .55 to .62 high, they float and turn
def snack(m, h=.60): m.glow = m.glow + .08; return dict(mesh=stand(m, h), meta=dict(two=1, **AIR))
def apple():
    pr = line([(0, .040), (.06, .012), (.125, .0), (.19, .035), (.245, .13), (.272, .24), (.262, .345), (.205, .425), (.135, .452), (.075, .425), (.035, .385), (0, .37)], 13); pr[0, 0] = pr[-1, 0] = 0; m = lathe(np.maximum(pr, 0), n=19, sharp=80, gloss=.7)
    def sh(v): a = np.arctan2(v[:, 2], v[:, 0]); y = v[:, 1] / .45; k = 1 + .055 * cos(5 * a + .4) * (1 - smooth(.05, .55, y)) + .03 * cos(5 * a + .4) * smooth(.6, 1, y) + .02 * cos(a - 1); return np.stack([v[:, 0] * k, v[:, 1] + .012 * cos(a + 2) * smooth(.3, 1, y), v[:, 2] * k], 1)
    def col(v, n): a = np.arctan2(v[:, 2], v[:, 0]); r = np.hypot(v[:, 0], v[:, 2]); st = vnoise(np.stack([cos(a) * 9, v[:, 1] * 2, sin(a) * 9], 1)); c = mix(np.broadcast_to(V(.66, .035, .05), v.shape), V(.93, .15, .11), smooth(-.02, .30, v[:, 1]) * .75 + .25 * st); top = (1 - smooth(.045, .15 + .07 * st, r)) * smooth(.28, .36, v[:, 1]); c = mix(c, V(.93, .72, .26), top * .9); return mix(c, V(.93, .58, .20), (1 - smooth(.03, .13, r)) * (v[:, 1] < .1) * .7)
    m = clean(m.warp(sh).paint(col)); st = clean(tube(line([(0, .365, 0), (.008, .45, .004), (.035, .535, .008), (.065, .575, .010)], 5), [.016, .013, .014, .018, .024], STEM, 6)); st.grad(.40, (.36, .27, .12), .57, (.52, .37, .22)); lf = blade([(.020, .490, .008), (-.05, .570, .03), (-.15, .600, .05), (-.275, .545, .04)], .098, fold=.38, gloss=.25, n=8)
    return snack(join(m, st, lf), .61)
def bonecookie():
    B = lambda x, y: np.minimum(S.smin(S.smin(np.hypot(x - .092, y - .505), np.hypot(x + .092, y - .505), .03) - .108, S.smin(np.hypot(x - .092, y - .115), np.hypot(x + .092, y - .115), .03) - .108, 0), 9); d2 = lambda x, y: S.smin(B(x, y), np.maximum(np.abs(x) - .078, np.abs(y - .31) - .2), .07)
    def col(v, n): e = smooth(.0, .075, -d2(v[:, 0], v[:, 1])) * smooth(.2, .9, np.abs(n[:, 2])); t = fbm(v * 9, 3, 2); c = mix(np.broadcast_to(V(.76, .43, .14), v.shape), V(.99, .77, .43), e * .85 + .15 * t); return c * (.90 + .2 * fbm(v * 22, 2, 5))[:, None]
    m = crumb(sdf(model(plate(d2, .070, .055, .022, .09)), 520, .012, color=col, gloss=.12), 3.2, 'plaster'); o = [m]
    for x, y in ((0, .31), (0, .215), (0, .405), (.085, .51), (-.085, .51), (.085, .11), (-.085, .11)):
        for s in (-1, 1): o.append(dot(.017, (.42, .20, .07), (x, y, s * .0925), (0, 0, s), 6, rise=.02))
    return snack(join(*o).turn(0, 0, -15), .60)
def drumstick():
    pr = line([(0, .195), (.052, .200), (.075, .225), (.098, .275), (.142, .345), (.180, .425), (.188, .495), (.165, .565), (.110, .612), (.05, .630), (0, .634)], 14); pr[0, 0] = pr[-1, 0] = 0; m = lathe(np.maximum(pr, 0), n=18, sharp=85, gloss=.75)
    def sh(v): a = np.arctan2(v[:, 2], v[:, 0]); y = smooth(.24, .5, v[:, 1]); k = 1 + .10 * cos(a - .5) * y + .035 * cos(3 * a + 1 + v[:, 1] * 9) * y; return np.stack([v[:, 0] * k + .02 * y, v[:, 1] + .02 * cos(a + 1.5) * y, v[:, 2] * k * .92], 1)
    def col(v, n): t = fbm(v * V(7, 5, 7), 3, 4); c = mix(np.broadcast_to(V(.82, .42, .10), v.shape), V(1.0, .70, .26), smooth(.34, .60, t)); c = mix(c, V(.60, .25, .06), smooth(.56, .72, fbm(v * 8 + 5, 3, 9)) * .7); c = mix(c, V(.66, .30, .07), smooth(.53, .63, v[:, 1]) * .4); return mix(c, V(.98, .78, .42), (1 - smooth(.20, .27, v[:, 1])) * .8)
    m = crumb(m.warp(sh).paint(col), 3.0, 'plain'); b = clean(sdf(model(S.cone((0, .07, 0), (0, .24, 0), .040, .036), (S.ell((.052, .062, 0), (.056, .062, .050)), .03), (S.ell((-.052, .072, 0), (.054, .060, .050)), .03)), 200, .012, color=lambda v, n: mix(np.broadcast_to(V(.95, .92, .84), v.shape), V(.84, .66, .42), smooth(.13, .21, v[:, 1])), gloss=.25)); return snack(join(m, b).turn(0, 0, -24), .60)
def fish():
    n = 12; L = .50; K = (.355, .515, .675); hw = .030; ts = [(0, 0), (.04, 0), (.095, 0), (.165, 0), (.24, 0)] + [(t + d, g) for t in K for d, g in ((-hw, 0), (-hw, 1), (hw, 1), (hw, 0))] + [(.80, 0), (.90, 0), (1.0, 0)]; H = lambda t: np.interp(t, [0, .04, .095, .165, .25, .38, .52, .66, .80, .90, 1], [.020, .060, .094, .122, .140, .146, .134, .108, .070, .048, .046]); W = lambda t: H(t) * np.interp(t, [0, .2, .8, 1], [.82, .72, .60, .36]); B = lambda t: .038 * sin(t * 5.2 - .5) * smooth(.05, .4, t); P, C = [], []
    for t, g in ts:
        for j in range(n + 1): a = 2 * pi * j / n; x = cos(a) * H(t); sk = .30 * x * smooth(.2, .32, t) * (1 - smooth(.76, .88, t)); P.append((x, .62 - (t + sk) * L, sin(a) * W(t) + B(t))); b = mix(mix(V(1.0, .90, .64), V(1.0, .76, .34), np.array(smooth(-.9, -.1, -cos(a)))), V(.84, .50, .17), np.array(smooth(.25, 1, -cos(a)))); b = mix(b, V(.86, .54, .20), np.array(.5 * (abs(t - .24) < .01) + .35 * (t < .03))); C.append(mix(b, V(.36, .17, .07), np.array(g * smooth(.42, .92, abs(sin(a))))))
    o = [crumb(sheet(A(P).reshape(len(ts), n + 1, 3), A(C), sharp=85, gloss=.5, flip=True), 2.5, 'plain')]; y1 = .62 - L
    def fin(rows, c0, c1): m = len(rows); return sheet(A(rows), np.repeat(mix(np.broadcast_to(V(*c0), (m, 3)), V(*c1), np.linspace(0, 1, m) ** 1.5)[:, None], len(rows[0]), 1), gloss=.35, sharp=60)
    F0, F1 = (.98, .72, .32), (.70, .36, .12); o.append(fin([[(x * k0, y1 + .025 - d0 - lobe * abs(x) ** 1.3, B(1) + d0 * .25 + .010 * cos(i * pi)) for i, x in enumerate(np.linspace(-1, 1, 7))] for k0, d0, lobe in ((.040, 0, 0), (.100, .060, .025), (.165, .095, .060))], F0, F1))
    o.append(fin([[(-H(t) * .92 - k * (.080 * sin(pi * (.16 + .80 * (t - .28) / .44)) ** .8), .62 - (t + k * .06) * L, B(t) + .006 * cos(i * pi) * k) for i, t in enumerate(np.linspace(.28, .72, 6))] for k in (0, .55, 1)], (.94, .62, .24), F1)); o.append(fin([[(H(t) * .92 + k * .062 * sin(pi * (.2 + .75 * (t - .62) / .22)), .62 - (t + k * .07) * L, B(t)) for t in np.linspace(.62, .84, 4)] for k in (0, 1)], F0, F1))
    for s in (-1, 1): z = B(.13); o += [blade([(.030, .62 - .27 * L, s * .098 + B(.27)), (.055, .62 - .37 * L, s * .135 + B(.3)), (.092, .62 - .49 * L, s * .140 + B(.4))], .042, F0, F1, up=(-.3, .3, s), n=5, leaf=0, fold=.2, gloss=.35), dot(.027, (.98, .96, .90), (-.034, .62 - .125 * L, s * .0745 + z), (-.12, .42, s), 10, .6, .3), dot(.015, (.09, .05, .04), (-.0355, .62 - .122 * L, s * .0815 + z), (-.12, .42, s), 8, .9, .3)]
    return snack(join(*o).turn(0, 0, 24), .62)
def carrot():
    ys = (0, .012, .055, .104, .110, .116, .175, .204, .210, .216, .270, .294, .300, .306, .355, .392); rs = np.interp(ys, [0, .012, .055, .12, .22, .32, .365, .392], [0, .016, .046, .080, .114, .135, .130, .100]); pr = [(r * (.955 if y in (.110, .210, .300) else 1), y) for r, y in zip(rs, ys)] + [(.050, .404), (0, .392)]; m = lathe(pr, n=13, sharp=80, gloss=.35)
    def col(v, n): a = np.arctan2(v[:, 2], v[:, 0]); g = np.zeros(len(v)); [np.maximum(g, (np.abs(v[:, 1] - y) < .002) * smooth(.30, .55, vnoise(np.stack([cos(a) * 1.4 + y * 50, sin(a) * 1.4, a * 0], 1))), out=g) for y in (.110, .210, .300)]; c = mix(np.broadcast_to(V(.96, .38, .04), v.shape), V(1.0, .62, .16), .25 + .5 * vnoise(v * V(16, 3, 16))); c = mix(c, V(1.0, .74, .34), 1 - smooth(0, .08, v[:, 1])); c = mix(c, V(.66, .22, .03), g * .8); return mix(c, V(.62, .54, .14), smooth(.385, .402, v[:, 1]))
    return clean(m.paint(col))
def carrot_():
    o = [carrot()]; B, D, U, L = [], [], [], []
    for i in range(7):                                                                    # feathery tops: small leaves left and right of each stalk
        a = i / 7 * 2 * pi + (R(5 + i).uniform(-.2, .2) if i else 0); k = 1.0 if i else 0; e = A([cos(a), 0, sin(a)]); side = A([-sin(a), 0, cos(a)]); h = .195 if i else .235; w = .115 * k; pp = line([A([0, .385, 0]) + e * .025, A([0, .385 + h * .5, 0]) + e * w * .50, A([0, .385 + h, 0]) + e * w * 1.45], 9); o.append(tube(pp[[0, 4, 8]], [.013, .009, .004], (.46, .68, .20), 3, caps=False, leaf=.6))
        for j, sz in ((3, .078), (5, .092), (7, .072)):
            for sd in (-1, 1): B.append(pp[j]); D.append(side * sd * .85 + e * .25 + A([0, .75, 0])); U.append(e + A([0, .3, 0])); L.append(sz)
        B.append(pp[7]); D.append(pp[8] - pp[7]); U.append(e + A([0, .3, 0])); L.append(.095)
    L = A(L); o.append(leaflets(B, D, U, L, L * .44, (.24, .50, .11), (.56, .82, .26), seed=3)); return snack(join(*o).turn(0, 0, -14), .62)
def cloverleaf(r, c0=(.13, .38, .09), c1=(.36, .66, .16), mark=(.54, .78, .34), cup=.30, n=4, seed=0):
    """n heart-shaped leaflets with the pale mark, looking up, r = length of a leaflet"""
    o = []; q = R(seed); s = A([-1, -.62, 0, .62, 1])
    for k in range(n):
        row, col = [], []
        for t, w, cc in ((.0, .06, c0), (.52, .50, mark), (1.0, .53, c1)):
            for x in s: y = t if t < 1 else (.78 + .24 * (1 - (abs(abs(x) - .60) / .60) ** 2)); row.append((x * w * r, r * (cup * (abs(x) * w) ** 1.2 * 1.1 + .16 * y * y), y * r)); col.append(cc)
        g = sheet(A(row).reshape(3, 5, 3), A(col) * q.uniform(.95, 1.05), leaf=1.0, gloss=.12, sharp=60); g.c[np.abs(g.v[:, 0]) < 1e-6] *= .88; o.append(g.move(0, 0, .003).turn(0, k * 360 / n + q.uniform(-4, 4), 0))
    return join(*o, dot(.012, tuple(c0), (0, .002, 0), (0, 1, 0), 5))
def aim(m, at, n, spin=0):
    """turns a thing that looks up (+Y) so that it looks along n, and moves it to at"""
    f = S.frame(n); T = np.stack([f[:, 0], f[:, 2], -f[:, 1]], 1); m.turn(0, spin, 0).solid(); m.v = m.v @ T.T; m.nn = m.nn @ T.T; return m.move(*at)
def cloverhead(c, r, n=64):
    """the pink ball flower of clover: fat florets all round, pale at the foot"""
    g = np.arange(n) + .5; ph = np.arccos(1 - 1.86 * g / n); th = pi * (1 + 5 ** .5) * g; D = np.stack([cos(th) * sin(ph), cos(ph) * .95, sin(th) * sin(ph)], 1); up = smooth(-.85, .45, D[:, 1])[:, None]; rr = r * (.94 + .14 * (np.arange(n) % 2)); c = A(c); return join(blob(r * .62, (.80, .36, .52), tuple(c), 1), spikes(c + D * r * .42, unit(D + A([0, .22, 0])), rr * .66, r * .175, V(.88, .42, .60), V(.99, .92, .94) * (1 - up) + V(.99, .62, .78) * up, .30, c=c, seed=2))
def clover():
    q = R(4); o = []; L = [(200, .385, 40, .165), (262, .30, 60, .155), (335, .370, 48, .160), (48, .30, 58, .155), (120, .36, 50, .160)]
    for i, (az, h, tilt, r) in enumerate(L):
        a = np.radians(az); e = A([cos(a), 0, sin(a)]); p = [e * .03, A([0, h * .55, 0]) + e * .055, A([0, h, 0]) + e * .135]; o.append(tube(line(p, 4), [.019, .014, .012, .010], (.44, .64, .22), 3, caps=False, leaf=.6)); n = unit(e * sin(np.radians(tilt)) + A([0, cos(np.radians(tilt)), 0])); o.append(aim(cloverleaf(r, seed=i), p[2], n, q.uniform(0, 90)))
    o += [tube(line([(.0, 0, .01), (.006, .22, .0), (.01, .42, .0)], 4), [.018, .015, .014, .014], (.50, .68, .28), 4, caps=False, leaf=.6), cloverhead((.01, .475, 0), .112)]; return snack(join(*o), .60)
def citrus(c0, c1, leaves_=2, n=18):
    """yuzu, mandarin: a round fruit with a puckered top, pores in the skin, a green star and leaves"""
    pr = line([(0, .03), (.05, .012), (.12, .0), (.20, .055), (.252, .15), (.258, .235), (.225, .33), (.150, .395), (.080, .425), (.045, .436), (.020, .428), (0, .420)], 13); pr[0, 0] = pr[-1, 0] = 0; m = lathe(np.maximum(pr, 0), n=n, sharp=85, gloss=.42)
    def sh(v): a = np.arctan2(v[:, 2], v[:, 0]); y = v[:, 1] / .43; k = 1 + .045 * np.abs(cos(4.5 * a)) * smooth(.62, 1.0, y) - .02 * smooth(.62, 1, y) + .015 * cos(2 * a + 1); return np.stack([v[:, 0] * k, v[:, 1], v[:, 2] * k], 1)
    def col(v, nn): t = fbm(v * 6, 3, 8); c = mix(np.broadcast_to(V(*c0), v.shape), V(*c1), smooth(.0, .40, v[:, 1]) * .7 + .3 * t); return mix(c, V(.72, .74, .22), (1 - smooth(.03, .10, np.hypot(v[:, 0], v[:, 2]))) * (v[:, 1] > .3) * .6)
    m = clean(m.warp(sh).paint(col)); o = [m, clean(tube(line([(0, .42, 0), (.004, .46, .004), (.018, .505, .004)], 4), [.017, .014, .014, .020], (.46, .50, .20), 6))]
    a = np.arange(5) / 5 * 2 * pi + .3; e = np.stack([cos(a), a * 0 + .02, sin(a)], 1); o.append(leaflets(A([0, .440, 0]) + e * .008, e, np.zeros((5, 3)) + A([0, 1, 0]), .062, .020, (.40, .58, .22), (.28, .48, .15), leaf=.4))
    LV = [[(.012, .475, .0), (.10, .555, .03), (.20, .570, .05), (.30, .505, .055)], [(.010, .465, .0), (-.06, .530, -.05), (-.13, .540, -.11), (-.20, .490, -.17)]][:leaves_]
    for i, p in enumerate(LV): o.append(blade(p, .078 if i == 0 else .062, (.13, .36, .09), (.36, .62, .17), n=7, fold=.30, gloss=.5, wave=.05, seed=i, leaf=.8))
    return join(*o)
def bamboo():
    """a young shoot: a fat green cone of leaves that lie over each other, and two twigs with long fresh leaves"""
    q = R(6); o = [clean(lathe([(0, .012), (.092, .0), (.122, .028), (.126, .080), (.10, .15)], (.96, .90, .68), 14, sharp=60).paint(lambda v, n: mix(np.broadcast_to(V(.88, .76, .50), v.shape), V(.99, .94, .74), smooth(0, .06, v[:, 1]))))]
    for k in range(10): a = k / 10 * 2 * pi; o.append(dot(.010, (.80, .40, .42), (cos(a) * .1185, .024, sin(a) * .1185), (cos(a), -.5, sin(a)), 5, rise=.5))
    rad = lambda y: np.interp(y, [0, .08, .2, .34, .46, .58], [.106, .112, .100, .068, .036, .003]); K = 9
    for i in range(K):
        y0 = .034 + i * .040; y1 = y0 + .245 - i * .007; a0 = i * 2.2 + .5; m = 6; w = 1.55; P, C = [], []
        for t in np.linspace(0, 1, m):
            y = y0 + (y1 - y0) * t; wd = w * (1 - t ** 2.6) ** .85 + .03; rr = rad(min(y, .58)) + .034 - i * .0034 + .022 * max(0, t - .72)
            for s in (-1, -.5, 0, .5, 1): a = a0 + s * wd; P.append((cos(a) * (rr - .008 * abs(s)), y - .030 * s * s * (1 - t), sin(a) * (rr - .008 * abs(s)))); cc = mix(V(.86, .86, .46), V(.40, .66, .18), np.array(smooth(.10, .85, t))); cc = mix(cc, V(.52, .30, .30), np.array(smooth(.55, 1, abs(s)) * .55 * (1 - .4 * t))); cc = mix(cc, V(.62, .40, .30), np.array(smooth(.86, 1, t) * .6)); C.append(cc * (1 - .16 * (1 - smooth(0, .3, t))) * (1.08 if s == 0 else 1))
        o.append(sheet(A(P).reshape(m, 5, 3), A(C) * q.uniform(.95, 1.05), 'plain', 1, sharp=60, gloss=.22))
    for az, y, L in ((205, .29, 1.0), (22, .20, .92)):                                      # a twig on either side, three long leaves each
        a = np.radians(az); e = A([cos(a), 0, sin(a)]); sd = A([-sin(a), 0, cos(a)]); b = e * .09 + A([0, y, 0]); t1 = e * .150 + A([0, y + .075, 0]); o.append(tube(line([b, (b + t1) / 2 + A([0, .01, 0]), t1], 3), [.012, .010, .008], (.42, .62, .20), 4, caps=False))
        for k, (u, v, r_) in enumerate(((.55, -.85, .19), (.95, .05, .23), (.50, .90, .19))): d = unit(e * u + sd * v + A([0, .75, 0])); o.append(blade([t1 - d * .005, t1 + d * r_ * L * .45 + A([0, .012, 0]), t1 + d * r_ * L * .85 - A([0, .008, 0]), t1 + d * r_ * L * 1.10 - A([0, .060, 0])], .038, (.14, .42, .09), (.40, .72, .18), n=5, prof=slim, fold=.32, seed=k + az, gloss=.25))
    return snack(join(*o), .62)
def yuzu_(): return snack(citrus((.96, .50, .05), (1.0, .70, .14)), .58)
# ---------- the big treat and the surprise box
def loop2(p, n):
    """n points at even steps along a closed line"""
    p = np.concatenate([p, p[:1]]); d = np.concatenate([[0], np.cumsum(np.linalg.norm(p[1:] - p[:-1], axis=1))]); t = np.arange(n) / n * d[-1]; return np.stack([np.interp(t, d, p[:, k]) for k in range(p.shape[1])], 1)
def starline(n=40, inner=.56, soft=.030, wide=1.0):
    """outline of a star with rounded tips and valleys, tip up, counter-clockwise, `wide` across"""
    a = pi / 2 + np.arange(10) * pi / 5; r = np.where(np.arange(10) % 2, inner, 1.0); q = loop2(np.stack([cos(a) * r, sin(a) * r], 1), 1200); k = np.arange(-300, 301) / 1200; g = np.exp(-.5 * (k / soft) ** 2); g /= g.sum(); q = np.stack([np.convolve(np.concatenate([q[-300:, i], q[:, i], q[:300, i]]), g, 'valid') for i in (0, 1)], 1); q = q * wide / np.ptp(q[:, 0]); q[:, 1] -= (q[:, 1].max() + q[:, 1].min()) / 2; return loop2(q, n)
def inset(o, d):
    """the outline moved inwards by d (looked for along the way to the middle, so it never crosses itself)"""
    e = np.concatenate([o, o[:1]]); a, b = e[:-1], e[1:]; ba = b - a; k = np.linspace(1, .05, 260); q = o[None] * k[:, None, None]; w = q[:, :, None] - a; t = np.clip((w * ba).sum(-1) / (ba * ba).sum(-1), 0, 1); D = np.sqrt(((w - t[..., None] * ba) ** 2).sum(-1)).min(-1); g = np.argmax(D >= d, 0); return o * k[g][:, None]
def rings(L, c, cap=None, **k):
    """skin over a list of closed lines [(points (n, 2), z), ...] from outside to inside, seen from +Z; c = one colour for each line; cap = (height, colour) of the middle point"""
    n = len(L[0][0]); P = [np.concatenate([np.concatenate([q, q[:1]]), (lambda y: np.concatenate([y, y[:1]]))(np.zeros((n, 1)) + z)], 1) for q, z in L]; C = [np.zeros((n + 1, 3)) + (A(x) if np.ndim(x) < 2 else np.concatenate([x, x[:1]])) for x in c]
    if cap: P.append(np.zeros((n + 1, 3)) + A([*np.mean(L[-1][0], 0), cap[0]])); C.append(np.zeros((n + 1, 3)) + A(cap[1]))
    return sheet(np.stack(P), np.stack(C), flip=True, **k)
def both(m): b = m.solid().copy().turn(0, 180, 0); return join(m, b)
def bigstar(far=False):
    N = 60; o = starline(N, .53, .034); o2 = o[::2]; GO, ED = V(1.0, .70, .22), V(.84, .47, .14); IC = V(.995, .975, .945)
    if far: o = starline(20, .53, .018); m = join(rings([(o, 0), (inset(o, .035), .10), (inset(o, .10), .135)], [ED, IC, IC], gloss=.3), rings([(inset(o, .10), .13)], [GO], (.14, (1, .80, .34)), gloss=.4)); m = clean(m); m.glow += .22; return both(m)
    body = crumb(rings([(o2, 0), (inset(o2, .012), .064), (inset(o2, .040), .100)], [ED * .94, ED, mix(GO, ED, np.array(.5))], gloss=.12), 3.0, 'plaster'); fld = clean(rings([(inset(o2, .090), .098), (inset(o2, .090) * .62, .124)], [mix(GO, ED, np.array(.35)), GO], (.136, (1.0, .80, .34)), gloss=.65)); fld.glow += .12; w = A([1.0, .96, .58] * (N // 3))[:, None]; A0, A1, A2, A3 = (inset(o, d) for d in (.024, .046, .080, .102)); mid = (A1 + A2) / 2
    ice = clean(rings([(A0, .090), (mid + (A1 - mid) * w * 1.35, .108 + .036 * w), (mid + (A2 - mid) * w * 1.35, .112 + .034 * w), (A3, .100)], [IC * .93, IC, IC, IC * V(.98, .94, .90)], gloss=.45, sharp=89)); q = R(8); spr = []
    m = both(bake_ao(join(body, fld, ice), 40, 1.0, False))
    for i in range(8): a = i * 2.39996 + .5; r = .05 + .17 * np.sqrt(i / 8); c = [(.95, .33, .38), (.99, .98, .95), (.30, .76, .72), (.99, .50, .62)][i % 4]; spr.append(clean(blob((.026, .0125, .0125), c, n=0, gloss=.4)).turn(0, 0, q.uniform(0, 180)).move(cos(a) * r, sin(a) * r, .136))
    m = join(m, both(join(*spr))); m.glow += .14; return m
def big(): return dict(mesh=bigstar().move(0, .49, 0), far=bake_ao(bigstar(True), 26, 1.0, False).move(0, .49, 0), meta=dict(noao=True))
PAD = [((0, -.215), .300, .245, 0), ((-.385, .085), .118, .165, 24), ((-.145, .315), .122, .178, 7), ((.145, .315), .122, .178, -7), ((.385, .085), .118, .165, -24)]
def paw(size, rise, c=GOLD, n=(12, 8), sink=.3, gloss=.6, glow=0):
    """the paw print of the game in low relief: lies in the XY plane, looks to +Z, about `size` wide. sink = how far its edge goes into what it lies on"""
    o = []
    for i, ((x, y), a, b, t) in enumerate(PAD):
        k = n[0] if i == 0 else n[1]; th = np.arange(k) / k * 2 * pi + pi / 2; r = 1 + (.10 * cos(3 * (th - pi / 2)) + .06 * np.maximum(0, -sin(th)) * cos(4 * th) if i == 0 else 0); q = np.stack([cos(th) * a * r, sin(th) * b * r], 1); e = np.radians(t); q = q @ A([[cos(e), sin(e)], [-sin(e), cos(e)]]) + A([x, y]); m = q.mean(0); f = lambda s_: ((q - m) * s_ + m) * size; c_ = V(*c); o.append(rings([(f(1.0), -rise * sink), (f(.90), rise * .62)], [c_ * V(.74, .66, .50), c_], (rise, np.minimum(c_ * 1.10, 1)), gloss=gloss, glow=glow, sharp=75))
    return clean(join(*o))
def rcube(w, h, d, r, k=2, c=(.9, .9, .9), under=None, **kw):
    """a box with round corners: k steps in each half corner (under = fewer for the side nobody sees)"""
    H = V(w, h, d) / 2; o = []
    for ax in range(3):
        for sg in (-1, 1):
            kk = under if under and ax == 1 and sg < 0 else k; an = np.tan(np.linspace(-pi / 4, pi / 4, 2 * kk + 1))[kk:]; j, l = (ax + 1) % 3, (ax + 2) % 3; f = np.concatenate([-an[::-1], an]); n = len(f); D = np.zeros((n, n, 3)); D[..., ax] = sg; D[..., j] = f[:, None]; D[..., l] = f[None]; N = unit(D); core = np.sign(D) * (H - r); core[..., ax] = sg * (H[ax] - r); s_ = np.concatenate([-np.ones(n // 2), np.ones(n // 2)]); core[..., j] = s_[:, None] * (H[j] - r); core[..., l] = s_[None] * (H[l] - r); P = core + N * r; g = sheet(P, c, flip=sg < 0, **kw); o.append(g)
    m = join(*o); return m.move(0, h / 2, 0)
def band(path, side, w, c0, c1, bulge=.0, up=None, t=None, edge=None, **k):
    """a ribbon along a line: side = the way its width goes (one or one for each point), w = half width (one or many), c0 at the borders and c1 in the middle; bulge lifts the middle, edge = how far its borders go down"""
    p = A(path, float); n = len(p); T = unit(np.gradient(p, axis=0)); S_ = unit(np.zeros((n, 3)) + A(side, float)); N = unit(np.cross(S_, T)); w = (np.zeros(n) + w)[:, None]; b = (np.zeros(n) + bulge)[:, None]; rows = [p + S_ * w * x + N * b * (1 - x * x) for x in np.linspace(-1, 1, k.get('n', 5))]; cs = [mix(V(*c0), V(*c1), np.array(1 - abs(x) ** 2.5)) for x in np.linspace(-1, 1, k.pop('n', 5))]
    if edge is not None: rows = [rows[0] - N * edge] + rows + [rows[-1] - N * edge]; cs = [V(*c0) * .8] + cs + [V(*c0) * .8]
    return sheet(np.stack(rows, 1), np.stack([np.zeros((n, 3)) + x for x in cs], 1), flip=True, **k)
def bowloop(L, H, W, knot=.16, n=9, c0=(.76, .15, .15), c1=(1.0, .44, .37), curl=1.0, pleat=.5):
    """one half of a bow along +X from the knot: a ribbon that goes out, turns round and comes back; pleated at the knot. L long, H high, W half wide (along Z)"""
    c = line(A([(0, .02), (.30, .40), (.62, .52), (.92, .36), (1.0, .0), (.86, -.26), (.50, -.20), (0, -.03)]) * [L, H * curl], n); t = np.linspace(0, 1, n); w = W * (knot + (1 - knot) * sin(pi * np.clip(t, 0, 1)) ** .75); T = unit(np.gradient(c, axis=0)); N = np.stack([-T[:, 1], T[:, 0]], 1); P, C = [], []
    for i in range(n):
        f = pleat * (1 - smooth(.0, .55, min(t[i], 1 - t[i]) * 2)) + .10
        for j, x in enumerate((-1, -.5, 0, .5, 1)): h = (.5 - abs(x)) * .22 * W + (.055 * L * f * (1 if j % 2 else -1)); q = c[i] + N[i] * h; P.append((q[0], q[1], x * w[i])); k = smooth(0, .42, min(t[i], 1 - t[i]) * 2); C.append(mix(V(*c0), V(*c1), np.array(k * (.62 + .38 * (1 - abs(x))))) * (.80 if j % 2 == 0 and f > .3 else 1))
    return clean(sheet(A(P).reshape(n, 5, 3), A(C), gloss=.40, sharp=80))
RIB0, RIB1 = V(.80, .16, .16), V(1.0, .40, .34)
def box_(far=False):
    a, r, w = .95, .13, .165; W0, W1 = V(.985, .965, .92), V(.92, .84, .76); b = clean(rcube(a, a, a, r, 1 if far else 2, under=1, gloss=.55)).paint(lambda v, n: mix(np.broadcast_to(W1, v.shape), W0, smooth(-.05, .45, v[:, 1]))); b.glow += .07; o = [b]
    e = .030 if far else .012; h = a / 2 + e; k = pi / 2 / (1.001 if far else 3); arc = [(h - r - e + sin(t) * (r + e), h - r - e + cos(t) * (r + e)) for t in np.arange(k, pi / 2 - .01, k)]; half = [(0, h), (h - r - e, h)] + arc + [(h, h - r - e), (h, -h + r * .9)]; pth = [(-x, y) for x, y in half[::-1]] + half[1:]
    for ry in (0, 90): p = [(x, y + a / 2 + (.004 if ry else 0), 0) for x, y in pth]; q = clean(sheet(A([[(x, y, -w), (x, y, w)] for x, y, _ in p]), mix(RIB0, RIB1, np.array(.75)), flip=True) if far else band(p, (0, 0, 1), w, RIB0, RIB1, .010, edge=.02, gloss=.40, n=3)); q.glow += .12; o.append(q.turn(0, ry, 0))
    if far:
        for ry in (8, 98, 188, 278): q = clean(blob((.19, .13, .13), mix(RIB0, RIB1, np.array(.7)), (.22, a + .15, 0), 0)); q.glow += .1; o.append(q.turn(0, ry, 0))
        return join(*o)
    for ry in (0, 90, 180, 270): g = paw(.37, .034, n=(10, 7)); g.glow += .25; o.append(g.move(0, a * .47, a / 2 + .020).turn(0, ry, 0))
    B = [bowloop(L, H, .150, n=8).turn(0, 0, t).move(.02, a + .055, 0).turn(0, ry, 0) for ry, L, H, t in ((8, .43, .29, 12), (188, .43, .29, 12), (98, .36, .32, 27), (278, .36, .32, 27))] + [clean(lathe([(.03, a + .01), (.085, a + .05), (.078, a + .115), (0, a + .135)], RIB1, 8, gloss=.4, sharp=80))]
    for ry in (52, 222): B.append(clean(band([(0, a + .05, 0), (.17, a + .060, 0), (.33, a + .035, 0), (.45, a - .06, 0)], (0, 0, 1), [.035, .080, .10, .115], RIB0, RIB1, .02, gloss=.4)).turn(0, ry, 0))
    B = join(*B); B.glow += .12; return join(*o, B)
def giftbox(): return dict(mesh=box_(), far=box_(True), meta=dict(two=1, **AIR))
# ---------- items of the race
def pipe(pts, rs, m=8, n=10, c0=(.8, .8, .8), c1=None, flat=1.0, side=(0, 0, 1), lobes=None, cap=True, **k):
    """a round thing along a smooth line, closed at both ends: rs = radii along it, flat = how thick it is along `side` compared to across, lobes = fn(angle, t) -> factor; colours run from c0 to c1"""
    p = line(pts, n); r = line(np.asarray(rs, float), n); T = unit(np.gradient(p, axis=0)); X = unit(np.cross(np.zeros((n, 3)) + A(side, float), T)); Y = np.cross(T, X); a = np.arange(m + 1) / m * 2 * pi; t = np.linspace(0, 1, n)[:, None]; q = r[:, None] * (lobes(a[None], t) if lobes else 1); P = p[:, None] + X[:, None] * (cos(a) * q)[..., None] + Y[:, None] * (sin(a) * q * flat)[..., None]; C = mix(np.zeros((n, 3)) + V(*c0), V(*(c0 if c1 is None else c1)), t[:, 0])[:, None] * np.ones((1, m + 1, 1))
    if cap: P = np.concatenate([np.zeros((1, m + 1, 3)) + p[0] - T[0] * r[0] * .35, P, np.zeros((1, m + 1, 3)) + p[-1] + T[-1] * r[-1] * .35]); C = np.concatenate([C[:1], C, C[-1:]])
    return sheet(P, C, sharp=k.pop('sharp', 80), flip=True, **k)
def heap(B, c=(1, 1, 1), n=1, smooth_=0, **k):
    """foam, clouds, berries: balls [(x, y, z, r[, n]), ...] without the parts that are inside another ball"""
    o = []
    for i, b in enumerate(B):
        g = blob(b[3], c, b[:3], int(b[4]) if len(b) > 4 else n, **k); g.solid(); keep = np.ones(len(g.f), bool)
        for j, e in enumerate(B):
            if j != i: ins = np.linalg.norm(g.v - A(e[:3]), axis=1) < e[3] * (.985 if e[3] > b[3] or (e[3] == b[3] and j < i) else .93); keep &= ~ins[g.f].all(1)
        g.f = g.f[keep]; o.append(g)
    return clean(join(*o))
def item(m, two=0, **k): return dict(mesh=m, meta=dict(ground=False, aofar=1.0, **({'two': 1} if two else {}), **k))
def chili():
    lob = lambda a, t: 1 + .07 * cos(3 * a + 1.0) * (1 - t) ** .6 + .02 * cos(5 * a + t * 9); b = pipe([(.030, .560, 0), (.036, .43, .01), (.030, .29, .012), (-.012, .16, .004), (-.090, .060, -.008), (-.185, .012, -.02)], [.074, .098, .092, .074, .046, .010], 13, 13, lobes=lob, gloss=.95); b = clean(b.paint(lambda v, n: mix(mix(np.broadcast_to(V(.98, .22, .05), v.shape), V(.90, .045, .035), smooth(.02, .26, v[:, 1])), V(.70, .02, .03), smooth(.42, .60, v[:, 1]) * .7)))
    G0, G1 = (.24, .44, .10), (.46, .66, .20); cup = lathe([(0, .640), (.030, .636), (.062, .622), (.096, .585), (.104, .545), (.092, .548)], G1, 15, sharp=80, gloss=.35); cup.warp(lambda v: np.stack([v[:, 0], v[:, 1] - .030 * (np.hypot(v[:, 0], v[:, 2]) > .085) * (.5 + .5 * cos(5 * np.arctan2(v[:, 2], v[:, 0]))), v[:, 2]], 1)).turn(0, 0, 2).move(.012, -.004, 0); cup = clean(cup.paint(lambda v, n: mix(np.broadcast_to(V(*G0), v.shape), V(*G1), smooth(.52, .62, v[:, 1]))))
    st = clean(pipe([(.030, .615, 0), (.026, .660, .0), (.044, .700, .004), (.082, .722, .008)], [.026, .020, .020, .026], 6, 5, G1, (.52, .58, .26), gloss=.3)); m = join(b, cup, st); m.glow += .15; m = stand(m, .70); return item(m, 1)
def mudball():
    q = R(11); m = blob(1, n=2, sharp=80); L = unit(q.normal(size=(17, 3))); r = np.ones(len(m.v)) * .335; d = unit(m.v)
    for l in L: r = np.maximum(r, .305 + q.uniform(.075, .125) * np.sqrt(np.clip(1 - ((1 - d @ l) / q.uniform(.08, .20)) ** 1.2, 0, 1)))
    r = r + (fbm(d * 3.5, 3, 4) - .5) * .05; m.v = (d * r[:, None]).astype(F); m.nn = None; m.solid(); h = np.interp(np.linalg.norm(m.v, axis=1), [.33, .42], [0, 1]); m.c = np.clip(mix(np.broadcast_to(V(.36, .22, .115), m.v.shape), V(.64, .43, .25), h) * (.88 + .24 * fbm(m.v * 9, 2, 6))[:, None], 0, 1); m.gloss = (.95 - .30 * h).astype(F); T = cKD(m.v); o = [crumb(m, 1.6, 'plaster')]
    for i in range(7):                                                                    # tufts of grass and straw pressed into it
        ph = np.arccos(1 - 2 * (i + .5) / 7); e = A([cos(i * 2.4 + 1) * sin(ph), cos(ph), sin(i * 2.4 + 1) * sin(ph)]); b = m.v[T.query(e * .38)[1]] * .97; g = unit(np.cross(e, q.normal(size=3))); k = 3; D = np.stack([g * (.8 + .4 * j) + np.cross(e, g) * (j - 1) * .55 + e * q.uniform(.35, .7) for j in range(k)]); o.append(leaflets(np.repeat(b[None], k, 0), D, np.repeat(e[None], k, 0), q.uniform(.15, .24, k), .022, (.28, .42, .12), (.56, .72, .24) if i % 3 < 2 else (.86, .74, .40), mid=.45, bend=-.10, leaf=.6, seed=i))
    for i in range(6): e = unit(q.normal(size=3)); o.append(clean(blob(tuple(q.uniform(.026, .042, 3)), [(.66, .62, .56), (.76, .70, .60), (.52, .44, .38)][i % 3], tuple(m.v[T.query(e * .38)[1]] * .99), 0, gloss=.5)))
    m = join(*o); m.v = m.v * F(.42 / np.percentile(np.linalg.norm(m.v, axis=1), 88)); return item(m, 1)
def roundrect(w, d, r, n=6):
    """outline of a rectangle with round corners, n points in each corner"""
    o = []; 
    for cx, cy, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)): a = (a0 + np.linspace(0, 1, n)) * pi / 2; o.append(np.stack([cx * (w / 2 - r) + cos(a) * r, cy * (d / 2 - r) + sin(a) * r], 1))
    return np.concatenate(o)
def soap():
    S0, S1 = V(.94, .36, .52), V(1.0, .60, .71); o = roundrect(.85, .55, .20, 5); b = rings([(inset(o, .075), 0), (inset(o, .012), .045), (o, .13), (inset(o, .014), .215), (inset(o, .058), .270), (inset(o, .090), .264)], [S0 * .92, S0, mix(S0, S1, np.array(.4)), S1, V(1.0, .72, .80), S1 * .97], (.256, S1), gloss=.75, sharp=60); pw = paw(.37, .026, V(1.0, .86, .90), n=(12, 8), gloss=.75, sink=.2); pw.move(-.055, .0, .258); m = clean(join(b, pw)); m.leaf += .30
    B = [(.300, .120, .285, .105), (.385, .020, .235, .085), (.190, .205, .270, .085), (.360, .205, .190, .090), (.425, .110, .150, .078), (.250, .275, .170, .075), (.105, .250, .240, .062, 0), (.425, -.075, .150, .062, 0), (.310, .030, .320, .062, 0), (.215, .115, .335, .058, 0), (.435, .030, .060, .062, 0), (.330, .280, .070, .066, 0), (.110, .285, .150, .050, 0), (.400, .180, .055, .070, 0), (.150, .175, .335, .044, 0), (-.350, -.200, .110, .070), (-.280, -.255, .130, .058, 0), (-.415, -.115, .085, .055, 0), (-.330, -.235, .045, .060, 0), (-.215, -.270, .080, .042, 0)]
    f = heap(B, gloss=.25).paint(lambda v, n: mix(np.broadcast_to(V(.76, .86, .97), v.shape), V(.99, .99, .985), smooth(-.45, .55, n[:, 2] * .6 + n[:, 1] * .4))); o = [m, f]
    for x, y, z, r in ((.235, .035, .405, .066), (.405, .125, .345, .050), (-.330, -.150, .235, .046), (.080, .200, .325, .036)): o.append(clean(blob(r, (1, 1, 1), (0, 0, 0), 1, gloss=1.0)).paint(lambda v, n: mix(mix(np.broadcast_to(V(.62, .88, .98), v.shape), V(.98, .70, .90), smooth(-.2, .8, n[:, 0])), V(.99, .97, .78), smooth(.3, 1, n[:, 2]) * .7)).move(x, y, z))
    m = join(*o).turn(-90, 0, 0); m.glow += .08; m.v[:, 1] -= m.v[:, 1].min(); return item(m)
def pumpkin(k=10):
    n = k * 4; pr = line([(0, -.45), (.10, -.48), (.28, -.545), (.50, -.515), (.70, -.35), (.80, -.05), (.765, .24), (.60, .46), (.36, .565), (.18, .545), (.10, .50)], 12); pr[0, 0] = 0; m = lathe(pr, n=n, sharp=89, gloss=.40); th = np.tile(np.arange(n + 1) % n, len(pr)); i = th // 4; g = A([1.0, .22, 0, .22])[(th + 0) % 4]; un = 1 + .035 * cos(i * 2.7 + .5) * (g < .9); r = np.hypot(m.v[:, 0], m.v[:, 2]); m.v *= np.stack([(1 - .125 * g * smooth(.05, .5, r)) * un] * 3, 1).astype(F); g2 = g.copy(); c = mix(np.broadcast_to(V(1.0, .50, .08), m.v.shape), V(.70, .24, .03), g2 * .9) * (.94 + .12 * vnoise(A([i * 1.7, m.v[:, 1] * 2, i * 0]).T))[:, None]; c = mix(c, V(.78, .60, .14), (1 - smooth(.12, .42, r)) * (m.v[:, 1] > 0) * .75); m.c = np.clip(c, 0, 1).astype(F); m = clean(m)
    st = pipe([(0, .46, 0), (.0, .62, .0), (.02, .74, .01), (.09, .85, .02)], [.190, .098, .078, .092], 10, 6, (.36, .50, .16), (.66, .60, .34), lobes=lambda a, t: 1 + .20 * cos(5 * a + t * 1.6), gloss=.12, sharp=70); m = join(m, clean(st)); rr = np.percentile(np.hypot(m.v[:, 0], m.v[:, 2]), 95); m.scale(.80 / rr); m.glow += .06; return item(m.turn(0, 0, -90))
def grow():
    pr = line([(0, .0), (.050, .016), (.120, .060), (.195, .135), (.238, .235), (.222, .335), (.160, .398), (.090, .410), (.040, .385), (0, .360)], 13); pr[0, 0] = pr[-1, 0] = 0; m = lathe(np.maximum(pr, 0), n=24, sharp=89, gloss=.95)
    def sh(v): a = np.arctan2(v[:, 2], v[:, 0]); d = np.minimum(np.abs(a - pi / 2), np.abs(a + pi / 2)); y = smooth(.06, .30, v[:, 1]); k = 1 + (-.20 * np.exp(-(d / .20) ** 2) + .06 * np.exp(-((d - .75) / .42) ** 2)) * y; return np.stack([v[:, 0] * k * 1.06, v[:, 1] + .018 * np.exp(-((d - .9) / .6) ** 2) * smooth(.30, .40, v[:, 1]), v[:, 2] * k], 1)
    m = clean(m.warp(sh).paint(lambda v, n: mix(mix(np.broadcast_to(V(1.0, .72, .18), v.shape), V(1.0, .36, .24), smooth(.04, .24, v[:, 1])), V(.92, .08, .50), smooth(.21, .39, v[:, 1])))); m.glow += .14; o = [m]; P, N, _ = spread(m, 44, 5, lambda p, n: (p[:, 1] < .33) & (p[:, 1] > .04)); [o.append(dot(.0115, (1.0, .84, .40), tuple(x), tuple(n), 5, .6, .4)) for x, n in zip(P, N)]
    for i in range(5):                                                                    # the golden crown: broad leaves that curl up at the tip
        a = i / 5 * 2 * pi + .31; e = A([cos(a), 0, sin(a)]); o.append(blade([A([0, .375, 0]) + e * .012, A([0, .438, 0]) + e * .085, A([0, .440, 0]) + e * .165, A([0, .492, 0]) + e * .235], .072, GOLD * .86, GOLD1, n=7, fold=.35, leaf=0, gloss=.9, prof=lambda t: np.interp(t, [0, .3, .55, .8, 1], [.45, .95, 1, .60, .03])))
        a += .628; e = A([cos(a), 0, sin(a)]); o.append(blade([A([0, .375, 0]) + e * .008, A([0, .465, 0]) + e * .050, A([0, .535, 0]) + e * .085], .046, GOLD * .80, GOLD1, up=e, n=5, fold=.35, leaf=0, gloss=.9, prof=lambda t: np.interp(t, [0, .4, .7, 1], [.55, 1, .7, .03])))
    o.append(clean(pipe([(0, .37, 0), (.0, .47, 0), (.02, .56, 0), (.055, .60, .0)], [.022, .017, .016, .024], 6, 5, GOLD * .8, GOLD1, gloss=.9))); m = join(*o); m.glow += np.where((m.v[:, 1] > .43) | (m.c[:, 1] > .8), .14, .0).astype(F); return item(stand(m, .62), 1)
def moon(R0=.235, m=10, n=21, flat=.62):
    """a chubby crescent in the XY plane, open to +X: what is left of a disc when a second one covers it"""
    cx, r1 = .120, .188; x = (R0 ** 2 - r1 ** 2 + cx ** 2) / (2 * cx); al = np.arccos(x / R0); be = np.arccos((x - cx) / r1); t = np.linspace(0, 1, n); t = .5 - .5 * cos(pi * t) * (.55 + .45 * np.abs(cos(pi * t))); a = al + (2 * pi - 2 * al) * t; b = be + (2 * pi - 2 * be) * t; O = np.stack([cos(a) * R0, sin(a) * R0], 1); I = np.stack([cx + cos(b) * r1, sin(b) * r1], 1); c, h = (O + I) / 2, (O - I) / 2; w = np.linalg.norm(h, axis=1); w = np.maximum(w, .010); h = unit(h) * w[:, None]; h[0], h[-1] = h[1] * .5, h[-2] * .5; k = n - 4; c, h, w, n = c[:k], h[:k], w[:k], k; f = np.arange(m + 1) / m * 2 * pi; P = np.zeros((n, m + 1, 3)); P[..., :2] = c[:, None] + h[:, None] * cos(f)[None, :, None]; P[..., 2] = w[:, None] * flat * sin(f)[None]; return P, c, w
def nap():
    B = [(0, .20, 0, .205, 2), (.215, .165, .01, .150, 2), (-.215, .150, .02, .145, 2), (.10, .295, .02, .140, 1), (-.10, .285, -.02, .135, 1), (.325, .115, 0, .095, 1), (-.325, .105, 0, .090, 1), (.12, .13, -.12, .125, 1), (-.12, .13, -.12, .125, 1), (.10, .13, .125, .125, 1), (-.12, .13, .12, .125, 1)]; f = heap(B, gloss=.10); f.v[:, 1] = np.maximum(f.v[:, 1], .035 + (f.v[:, 1] - .035) * .25); f = f.paint(lambda v, n: mix(np.broadcast_to(V(.66, .57, .87), v.shape), V(.99, .985, 1.0), smooth(-.02, .27, v[:, 1] + .09 * n[:, 1]))); f.leaf += .35; f.glow += .10
    P, c, w = moon(); M0, M1 = V(1.0, .74, .34), V(1.0, .93, .66); mo = sheet(P, M1, sharp=80, gloss=.40, flip=False); mo = clean(mo.paint(lambda v, n: mix(np.broadcast_to(M0, v.shape), M1, smooth(-.9, .5, n[:, 1] * .8 - n[:, 0] * .5)))); mo.glow += .22; o = [mo]; T = cKD(P[:, :-1].reshape(-1, 3)[:, :2]); mid = lambda x, y: (lambda k: .62 * np.sqrt(max(1e-6, w[k] ** 2 - np.linalg.norm(A([x, y]) - c[k]) ** 2)))(int(np.argmin(np.linalg.norm(c - A([x, y]), axis=1))))
    for s in (-1, 1):                                                                     # shut eye, a small smile, a blush and two craters, on both sides
        z = lambda x, y: s * (mid(x, y) + .002); arc = lambda x0, y0, rx, ry, k, a0, a1: [(x, y, z(x, y)) for x, y in [(x0 + rx * cos(b), y0 + ry * sin(b)) for b in np.linspace(pi * a0, pi * a1, k)]]
        o += [clean(pipe(arc(-.128, .058, .030, .026, 5, 1.05, 1.95), [.004, .0070, .0070, .0070, .004], 5, 6, (.44, .24, .20))), clean(pipe(arc(-.092, -.050, .019, .014, 4, 1.1, 1.9), [.003, .0055, .0055, .003], 5, 5, (.62, .30, .22))), dot(.022, (1.0, .70, .60), (-.142, -.012, z(-.142, -.012)), (-.35, 0, s), 9, rise=.08), dot(.017, (1.0, .83, .48), (-.128, .128, z(-.128, .128) + s * .001), (-.5, .5, s), 8, rise=.05)]
    mo = join(*o).scale(1.12).turn(0, 0, 16).move(-.005, .560, -.015); st = clean(both(rings([(starline(15, .55, .03) * k, z) for k, z in ((.085, 0), (.062, .016))], [GOLD, GOLD1], (.022, GOLD1), gloss=.5))).turn(0, 0, 12).move(.170, .600, -.02); st.glow += .3
    m = join(f, mo, st); w = np.ptp(m.v[:, 0]); m.scale(.80 / w); m.v[:, 1] -= m.v[:, 1].min(); return dict(mesh=m, meta=dict(two=1, ground=False, aofar=.7))
def chick_(hop=False):
    """a chick of soft down: a round body under a thick coat of tiny tufts, all lit like the body"""
    q = R(7); HC, hr = A([0, .302, .050]), .098; M = model(S.ell((0, .160, -.020), (.128, .116, .132)), (S.ball(tuple(HC), hr), .045), (S.ell((0, .205, -.140), (.034, .030, .036)), .06)); tone = lambda v, n: mix(mix(np.broadcast_to(V(1.0, .84, .42), v.shape), V(1.0, .78, .22), smooth(-.7, .5, n[:, 1])), V(.98, .68, .14), smooth(.1, 1, n[:, 1]) * smooth(.0, -.10, v[:, 2]) * .5); b = clean(sdf(M, 260, .014, color=tone)); u = [unit(A([sx * .60, .20, .80])) for sx in (-1, 1)]; E = [HC + x * (hr - .0075) for x in u]; BK = HC + A([0, -.012, hr - .004])
    def coat(b, n, L, W, lean, seed, wild=.28, k0=.80, k1=1.0):
        P, N, C = spread(b, n, seed); T = cKD(b.v); a = b.ao[T.query(P)[1]]; f = fluff(P, N, L(P), W(P), (1, 1, 1), (1, 1, 1), lean(P), wild, seed + 1); cc = np.repeat(C, 3, 0); e = np.tile([0, 0, 1], len(P))[:, None]; f.c = np.clip(cc * V(k0, k0 * .92, k0 * .75) * (1 - e) + (cc * k1 + (1 - cc) * V(.4, .5, .28)) * e, 0, 1).astype(F) * np.repeat(q.uniform(.96, 1.04, (len(P), 1)), 3, 0).astype(F); f.ao = np.repeat(a, 3).astype(F); return f, P
    b = bake_ao(b, 40, .6, False); b.ao = .35 + .65 * b.ao; hd = lambda P: smooth(.215, .265, P[:, 1] + .15 * P[:, 2]); near = lambda P: np.minimum(np.minimum(*[np.linalg.norm(P - e, axis=1) for e in E]) - .017, np.linalg.norm(P - BK, axis=1) - .016)
    f, P = coat(b, 1250, lambda P: mix(.042, .027, hd(P)) * np.clip(near(P) / .035, .25, 1), lambda P: mix(.021, .016, hd(P)), lambda P: np.stack([P[:, 0] * 0, -.75 + .45 * hd(P), -.65 - .15 * hd(P)], 1), 3); k = np.repeat(near(P) > .003, 3); f.f = f.f[k[::3]]; o = [b, f]
    for i, sx in enumerate((-1, 1)):                                                      # wings: small soft paddles
        w = clean(blob((.018, .046, .064), (1.0, .79, .26), (0, 0, 0), 1)); w.solid(); wf, _ = coat(w, 100, lambda P: .036, lambda P: .019, lambda P: A([0, -.3, -1.4]), 5 + i, .22); tip = leaflets(A([[0, y, -.045] for y in (-.022, 0, .020)]), A([[sx * .1, y, -1] for y in (-.45, -.15, .15)]), A([[sx, .2, 0]] * 3), .056, .016, V(.93, .70, .22), (1.0, .90, .52)); w = join(w, wf, tip)
        w = w.turn(-18, 0, 0).move(0, 0, -.045).scale(1, 1.1, 1.15).turn(0, sx * -62, 0).turn(0, 0, sx * 40).move(sx * .105, .225, -.005) if hop else w.turn(-24, sx * 8, sx * 6).move(sx * .126, .172, -.020)
        g = unit(u[i] + A([.18, .35, .25])); o += [w, clean(blob(.0180, (.045, .032, .030), tuple(E[i]), 2, gloss=1.0)), dot(.0046, (.98, .97, .95), tuple(E[i] + g * .0177), tuple(g), 6, rise=.1)]
        OR0, OR1 = V(.94, .46, .12), V(1.0, .62, .20); hip = A([sx * .050, .080, .0]); an = A([sx * .054, .030, .008]) if not hop else A([sx * .058, .036, -.022]); foot = A([sx * .056, .009, .016]) if not hop else A([sx * .060, .012, -.034]); o.append(clean(pipe([hip, an, foot], [.012, .0100, .0100], 6, 4, OR0, OR1, gloss=.25)))
        for k, l in ((-.62, .048), (0, .058), (.62, .048), (pi, .024)): dr = A([sin(k), 0, cos(k)]) if not hop else A([sin(k) * .8, -.62 * cos(k), .45 * cos(k)]); o.append(clean(pipe([foot, foot + dr * l * .55 + A([0, .003, 0]), foot + dr * l], [.0100, .0092, .0055], 5, 3, OR1, OR1 * 1.04, gloss=.25)))
    bk = lathe([(.0205, 0), (.0175, .012), (.010, .026), (0, .038)], (1.0, .60, .16), 8, sharp=80, gloss=.35).scale(1, 1, .66); lo = lathe([(.0145, 0), (.010, .013), (0, .023)], (.94, .47, .13), 7, sharp=80, gloss=.3).scale(1, 1, .45); o += [clean(bk.turn(100, 0, 0).move(*(BK + A([0, .003, -.004])))), clean(lo.turn(110, 0, 0).move(*(BK + A([0, -.010, -.006]))))]
    m = join(*o); m.glow += .07
    if hop: m = m.turn(-12, 0, 0, (0, .17, 0)); m.v[:, 1] -= m.v[:, 1].min()
    return dict(mesh=m, meta=dict(two=1, noao=True))
# ---------- prizes
def metal(c, dark=.60, warm=(1, .82, .55)):
    """painted polish: light from above, a darker band where a shiny thing mirrors the ground, a bounce below"""
    c = V(*c); lo = c * dark * V(*warm); hi = np.minimum(c + (1 - c) * V(.40, .28, .10), 1)
    def f(v, n): y = n[:, 1]; k = smooth(-.55, .15, y); q = mix(np.broadcast_to(lo, v.shape), c, k); q = mix(q, hi, smooth(.25, .85, y)); return mix(q, c * .92, smooth(-.75, -1.0, y) * .8)
    return f
def wrapon(m, rad, y0=0.0, back=False):
    """lays a flat relief that looks to +Z round a standing bowl: rad(y) = its radius; on the side of -Z (or +Z)"""
    m.solid(); r = rad(m.v[:, 1] + y0); a = m.v[:, 0] / np.maximum(r, .05); R_ = r + m.v[:, 2]; s_, c_ = sin(a), cos(a); m.v = np.stack([s_ * R_, m.v[:, 1] + y0, c_ * R_], 1).astype(F); m.nn = unit(np.stack([m.nn[:, 0] * c_ + m.nn[:, 2] * s_, m.nn[:, 1], m.nn[:, 2] * c_ - m.nn[:, 0] * s_], 1)).astype(F); return m if back else m.turn(0, 180, 0)
WOOD_ = V(.36, .20, .115)
def plinth(r, h, n=26):
    """dark polished wooden foot"""
    m = lathe([(0, 0), (r * .97, 0), (r, .012), (r, h * .36), (r * .955, h * .46), (r * .90, h * .50), (r * .90, h * .84), (r * .86, h * .97), (r * .80, h), (0, h)], WOOD_, n, 'wood', sharp=38, gloss=.55); m.uv = m.uv[:, ::-1] * V(2.2, 2.2); return m
def cup(kind):
    C, EN = [(V(1.0, .69, .19), V(.93, .25, .22)), (V(.87, .90, .94), V(.14, .50, .60)), (V(.93, .53, .28), V(.97, .91, .78))][kind]; mt = metal(C, [.74, .66, .66][kind], [(1, .82, .55), (.92, .96, 1.05), (1, .80, .62)][kind]); H0 = .165 if kind == 0 else .15; late = []; o = [plinth([.270, .245, .235][kind], H0)]; n = 28
    if kind == 0: foot = [(.215, 0), (.222, .012), (.205, .034), (.135, .056), (.080, .092), (.055, .135), (.052, .150), (.092, .172), (.092, .200), (.052, .222)]; b0, bh, br = .222, .800, .330; bowl = [(.05, 0), (.120, .030), (.225, .100), (.290, .200), (.322, .320), (.330, .440), (.322, .560), (.326, .650), (.350, .720), (.378, .765)]
    elif kind == 1: foot = [(.200, 0), (.206, .012), (.185, .034), (.110, .058), (.062, .110), (.046, .190), (.072, .215), (.072, .235), (.046, .255)]; b0, bh, br = .255, .780, .300; bowl = [(.046, 0), (.130, .035), (.225, .110), (.282, .220), (.302, .350), (.300, .480), (.296, .600), (.310, .690), (.340, .755)]
    else: foot = [(.190, 0), (.196, .012), (.176, .034), (.100, .066), (.056, .130), (.044, .210), (.064, .235), (.064, .255), (.044, .275)]; b0, bh, br = .275, .760, .285; bowl = [(.044, 0), (.150, .040), (.240, .120), (.280, .240), (.286, .370), (.284, .500), (.284, .610), (.296, .690), (.322, .735)]
    pr = A(foot + [(r, y + b0) for r, y in bowl[1:]]); bw = A(bowl); top = pr[-1]; rim = [(top[0] + .012, top[1] + .012), (top[0] + .010, top[1] + .028), (top[0] - .012, top[1] + .030)]; inn = [(top[0] - .042, top[1] - .02)] + [(max(r - .030, .0), y + b0 + .02) for r, y in (bw[-3], bw[-5], bw[3])] + [(0, b0 + bw[2, 1])]; pr = np.concatenate([pr, rim, inn]); pr[:, 1] += H0 - .002; pr[:, 1] = H0 + (pr[:, 1] - H0) * (1.2 - H0) / (pr[:, 1].max() - H0); k1 = (1.2 - H0) / (top[1] + .030); rad = lambda y: np.interp((y - H0) / k1 - b0, bw[:, 1], bw[:, 0]); m = lathe(pr, n=n, sharp=62, gloss=.95)
    if kind == 0:                                                                         # ribs round the lower half of the bowl
        def gad(v): a = np.arctan2(v[:, 2], v[:, 0]); r = np.hypot(v[:, 0], v[:, 2]); y = (v[:, 1] - H0) / k1 - b0; k = 1 + .050 * (np.abs(cos(a * n / 4)) * 2 - 1) * smooth(.02, .10, y) * (1 - smooth(.20, .30, y)) * (r > rad(v[:, 1]) - .012); return np.stack([v[:, 0] * k, v[:, 1], v[:, 2] * k], 1)
        m.warp(gad)
    ins = lambda v: smooth(.0, .05, rad(v[:, 1]) - np.hypot(v[:, 0], v[:, 2]) - .010) * (v[:, 1] > H0 + (b0 + .08) * k1); m = m.paint(lambda v, nn: mix(mt(v, nn), C * V(.52, .42, .32) if kind != 1 else C * .5, ins(v))); o.append(clean(m)); ym = H0 + (b0 + [.400, .360, .340][kind]) * k1; S_ = [.36, .34, .32][kind]
    for back in (False, True):                                                            # an enamel shield with the paw on both sides
        th = np.arange(22) / 22 * 2 * pi; q = np.stack([cos(th), sin(th)], 1) * S_ * .60; sh = clean(join(rings([(q * 1.10, -.004), (q * 1.08, .020), (q * .97, .022), (q * .94, .012)], [C * .8, C, np.minimum(C * 1.15, 1), C * .7], gloss=.95), rings([(q * .955, .012), (q * .5, .020)], [EN * .92, EN], (.022, EN * 1.06), gloss=.85))); pw = paw(S_ * .80, .026, np.minimum(C * 1.05 + .04, 1) if kind != 2 else C * .92, gloss=.9); pw.glow += .10; late.append(wrapon(join(sh, pw.move(0, -.005, .016)), rad, ym, back))
        if kind == 0:                                                                     # laurel leaves left and right of it
            L = [(sx, k) for sx in (-1, 1) for k in range(8)]; an = A([-90 + sx * (28 + k * 17) for sx, k in L]) * pi / 180; P = np.stack([cos(an) * S_ * .78, sin(an) * S_ * .78, an * 0 + .006], 1); T = np.stack([-sin(an) * A([sx for sx, _ in L]), cos(an) * A([sx for sx, _ in L]), an * 0], 1); Q = np.stack([cos(an), sin(an), an * 0], 1); lf = join(*[leaflets(P, T + Q * d, np.zeros((16, 3)) + A([0, 0, 1]), .088, .021, C * .82, np.minimum(C * 1.1, 1), fold=.0, bend=.10, leaf=0, seed=j) for j, d in enumerate((.75, -.65))]); lf.v[:, 2] += .004; lf.gloss += .9; late.append(wrapon(clean(lf), rad, ym, back))
    y1 = H0 + (b0 + bw[-3, 1] - .02) * k1; y0 = H0 + (b0 + bw[3, 1] - .01) * k1; r1, r0 = rad(np.array(y1)), rad(np.array(y0)); w = [.225, .185, .150][kind]
    for sx in (-1, 1):
        if kind == 0: P = [(r1 - .03, y1 - .02), (r1 + .09, y1 + .055), (r1 + w, y1 + .015), (r1 + w + .015, y1 - .13), (r1 + w * .62, y1 - .27), (r0 + .10, y0 + .035), (r0 + .035, y0 - .015), (r0 - .02, y0 + .01)]; Q = [.026, .030, .034, .034, .030, .026, .022, .018]
        else: P = [(r1 - .03, y1 - .01), (r1 + w * .5, y1 + .035), (r1 + w, y1 - .04), (r1 + w * .95, y1 - .18), (r1 + w * .5, y0 + .06), (r0 - .02, y0)]; Q = [.024, .027, .030, .029, .026, .022]
        h = pipe([(x * sx, y, 0) for x, y in P], Q, 8, 17 if kind == 0 else 13, flat=1.15, gloss=.95); o.append(clean(h.paint(mt)))
        if kind == 0: o += [clean(pipe([(sx * (r1 + .10), y1 + .05, 0), (sx * (r1 + .15), y1 + .105, 0), (sx * (r1 + .21), y1 + .115, 0), (sx * (r1 + .225), y1 + .075, 0), (sx * (r1 + .195), y1 + .062, 0)], [.022, .022, .019, .016, .012], 7, 9, gloss=.95).paint(mt)), clean(blob(.026, (1, 1, 1), (sx * (r1 + .196), y1 + .066, 0), 1, gloss=.95).paint(mt))]
    pl = clean(join(rcube(.17, .050, .014, .006, 1, gloss=.95).paint(mt))); o.append(pl.move(0, H0 * .42, -[.243, .2205, .2115][kind]))
    m = join(bake_ao(join(*o), 40, .9, True), *late); m.glow += [.13, .08, .09][kind]; m.glow *= (m.mat == 0) * F(1); return dict(mesh=m, meta=dict(two=1, noao=True))
def goldstar(): 
    o = starline(50, .50, .036); L = [(o, 0), (inset(o, .012), .062), (inset(o, .045), .108), (inset(o, .070), .114), (inset(o, .085), .104), (inset(o, .085) * .72, .128)]; m = rings(L, [GOLD] * 6, (.168, GOLD), gloss=.95, sharp=70); m = both(clean(m)).paint(metal(GOLD, .78)); m.glow += .20; r = np.hypot(m.v[:, 0], m.v[:, 1]); m.c = np.clip(m.c * (1 + .10 * smooth(.35, .0, r))[:, None], 0, 1); return dict(mesh=m.move(0, -m.v[:, 1].min(), 0), meta=dict(AIR))
def crown_(r, h, pts=6, gem=(.94, .24, .24), cap=(.80, .16, .22), thick=.045):
    """a round golden crown standing on y = 0: r = radius, h = height of its points; every point carries a ball, a coral gem sits below it"""
    n = pts * 6; a = np.arange(n + 1) / n * 2 * pi; k = np.abs(((np.arange(n + 1) / 6) % 1) * 2 - 1); pk = np.where(k > .99, 1.0, np.where(k > .6, .56, np.where(k > .3, .34, .28))); fl = lambda y: 1 + .16 * (y / h) ** 1.3; mt = metal(GOLD, .74); P = []; B = .26 * h
    for rr, y in ((1.0, 0), (1.0, 1), (1.0, 2), (1 - thick, 2.04), (1 - thick, 1), (1 - thick, 0)): Y = np.where(y <= 1, B * min(y, 1), B + (pk * h - B) * (y - 1)) if y < 2.03 else pk * h + h * .02; P.append(np.stack([cos(a) * r * rr * fl(Y), Y + a * 0, sin(a) * r * rr * fl(Y)], 1))
    o = [clean(sheet(np.stack(P), GOLD, gloss=.95, sharp=55).paint(mt))]; ring = lambda y, q, w: clean(lathe([(r * fl(y), y - q), (r * fl(y) + w, y - q * .35), (r * fl(y) + w, y + q * .35), (r * fl(y), y + q)], GOLD, n, gloss=.95, sharp=80).paint(mt)); o += [ring(h * .05, h * .055, r * .055), ring(B * .98, h * .036, r * .04)]
    for i in range(pts):
        t = i / pts * 2 * pi; e = A([cos(t), 0, sin(t)]); o.append(clean(blob(r * .115, GOLD, tuple(e * r * fl(h) * .985 + A([0, h * 1.02 + r * .05, 0])), 1 if pts < 7 and r < .3 else 0, gloss=.95).paint(mt)))
        for q, sz, cc in ((t, .145, gem), (t + pi / pts, .085, (.98, .95, .90))): e = A([cos(q), 0, sin(q)]); c = e * r * fl(B * .55) * 1.005 + A([0, B * .56, 0]); d = clean(dot(r * sz * 1.28, GOLD * .82, tuple(c - e * r * .004), tuple(e), 9, .9, .12)); g = clean(dot(r * sz, cc, tuple(c + e * r * .012), tuple(e), 8, 1.0, .42)); g.glow += .12; g.c[-1] = np.minimum(g.c[-1] * 1.2 + .05, 1); o += [d, g]
    if cap is not None: o.append(clean(lathe([(r * .95, B * .4), (r * .97, B * 1.05), (r * .80, h * .50), (r * .45, h * .62), (0, h * .66)], cap, 18, sharp=80, gloss=.25).paint(lambda v, n: mix(np.broadcast_to(V(*cap) * .85, v.shape), np.minimum(V(*cap) * 1.25, 1), smooth(.2, 1, n[:, 1])))))
    m = join(*o); m.glow += .12; return m
def crown(): return dict(mesh=stand(crown_(.225, .30), None), meta=dict(two=1, **AIR))
def heart():
    t = np.arange(400) / 400 * 2 * pi; q = np.stack([16 * sin(t) ** 3, 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)], 1)[::-1]; q = q / np.ptp(q[:, 0]); g = np.exp(-.5 * (np.arange(-40, 41) / 9) ** 2); g /= g.sum(); q = np.stack([np.convolve(np.concatenate([q[-40:, i], q[:, i], q[:40, i]]), g, 'valid') for i in (0, 1)], 1); q[:, 1] -= .03 + q[:, 1].mean() * 0; o = loop2(q, 34); o = o * .5 / np.ptp(o[:, 0]); ks = (1, .975, .90, .74, .50, .24); hz = .125; m = rings([(o * k, hz * (1 - k ** 2.6) ** .5) for k in ks], [(1, 1, 1)] * 6, (hz, (1, 1, 1)), gloss=1.0, sharp=89); m = both(clean(m)); m = m.paint(lambda v, n: mix(mix(np.broadcast_to(V(.80, .07, .16), v.shape), V(.96, .22, .28), smooth(-.8, .3, n[:, 1])), V(1.0, .52, .52), smooth(.25, 1, n[:, 1]) * .8)); m.glow += .16; m.leaf += .25; return dict(mesh=m.move(0, -m.v[:, 1].min(), 0), meta=dict(AIR))
# ---------- bits that fly about: 10 to 60 triangles, round the origin
def bit(m, two=0): lo, hi = m.v.min(0), m.v.max(0); return dict(mesh=m.move(*(-(lo + hi) / 2)), meta=dict(ground=False, aofar=.4, nolod=1, **({'two': 1} if two else {})))
def bit_wood():
    q = R(3); n = 6; a = np.arange(n + 1) / n * 2 * pi; k = lambda: np.concatenate([(x := q.uniform(-1, 1, n)), x[:1]]); e0, e1 = k(), k(); P = [np.stack([(-.10 + .055 * e0) * f if e is e0 else x + d * e, cos(a) * w * f, sin(a) * w * .72 * f], 1) for x, d, e, w, f in ((-.10, .035, e0, .030, 1), (-.09, .0, e0, .040, 1), (.02, .0, e0, .043, 1), (.09, .045, e1, .034, 1))]; P[0][:, 0] = -.105 + .040 * e0; c0, c1 = V(.60, .41, .26), V(.86, .68, .46)
    m = sheet(np.concatenate([[P[0] * 0 + P[0][:-1].mean(0) + A([.03, 0, 0])], np.stack(P), [P[3] * 0 + P[3][:-1].mean(0) - A([.03, 0, 0])]]), np.concatenate([np.zeros((n + 1, 3)) + c1, np.zeros((n + 1, 3)) + c1, np.zeros((n + 1, 3)) + c0, np.zeros((n + 1, 3)) + c0, np.zeros((n + 1, 3)) + c1, np.zeros((n + 1, 3)) + c1]), 'wood', 3.0, sharp=35, flip=True); return bit(m)
def bit_stone(): m = blob((.095, .070, .080), (.66, .63, .59), n=0, rough=.42, freq=1.6, seed=5, sharp=25, mat='stone').vary(.12, 9, 2); m.uv *= 2.5; return bit(m)
def bit_straw():
    q = R(5); o = []
    for i in range(4): a = q.uniform(-.5, .5); d = A([cos(a), q.normal() * .22, sin(a)]); c = q.normal(size=3) * .016; L = q.uniform(.10, .14); o.append(tube([c - d * L, c + A([0, .012, 0]), c + d * L], [.0075, .008, .006], [(.96, .82, .46), (.88, .70, .34), (.93, .77, .42), (.80, .62, .28)][i], 3, caps=False, leaf=.5))
    return bit(clean(join(*o)), 1)
def bit_leaf(): return bit(blade([(-.10, 0, 0), (-.03, .018, .004), (.05, .012, .004), (.115, -.018, 0)], .050, (.26, .48, .12), (.58, .76, .26), n=5, fold=.35), 1)
def bit_clay():
    f = lambda u, v, d: ((.16 + d) * sin(u), v, (.16 + d) * cos(u) - .16); U = A([[-.50, -.10, .34], [-.62, .0, .50], [-.36, .05, .60], [-.20, .10, .30]]); VV = A([[-.070, -.085, -.050], [-.020, -.025, -.015], [.040, .030, .035], [.075, .085, .060]]); G = lambda d: A([[f(U[i, j], VV[i, j], d) for j in range(3)] for i in range(4)]); a, b = G(.012), G(-.014); o = [sheet(a, V(.80, .43, .29), flip=True, mat='plaster', uvk=3), sheet(b, V(.84, .48, .33), mat='plaster', uvk=3)]; ed = [(0, 0), (1, 0), (2, 0), (3, 0), (3, 1), (3, 2), (2, 2), (1, 2), (0, 2), (0, 1), (0, 0)]; o.append(sheet(np.stack([A([a[i] for i in ed]), A([b[i] for i in ed])], 1), V(.90, .56, .40), sharp=30)); return bit(join(*o))
def bit_snow(): m = clean(heap([(0, 0, 0, .062, 0), (.052, .020, .012, .046, 0), (-.018, .040, -.030, .040, 0)])).paint(lambda v, n: mix(np.broadcast_to(V(.80, .88, .98), v.shape), V(.985, .99, 1.0), smooth(-.7, .3, n[:, 1]))); m.leaf += .4; return bit(m)
def bit_cloth():
    x = np.linspace(-1, 1, 3); P = A([[(u * .062, .022 * cos(u * 2.6 + .5) + .010 * v * u, v * .062) for v in x] for u in np.linspace(-1, 1, 4)]); return bit(clean(sheet(P, (.95, .95, .95), gloss=.30, sharp=80, flip=True)), 1)
def bit_shell():
    n = 11; a = np.linspace(-1.12, 1.12, n); P, C = [], []
    for r, h in ((.0, 0), (.055, .030), (.105, .034), (.140, .012)):
        for j in range(n): k = 1 + (.055 if j % 2 else -.035) * (r > .09); y = h + (.007 if j % 2 else -.005) * (r > .02) * (.6 + r * 4); P.append((sin(a[j]) * r * k, y * (1 - .35 * abs(a[j]) / 1.12), cos(a[j]) * r * k)); C.append(mix(V(.99, .90, .82), V(.96, .60, .54), np.array(min(1, r / .14) * (.55 + .45 * (j % 2 == 0)))))
    m = join(sheet(A(P).reshape(4, n, 3), A(C), gloss=.45, sharp=75, flip=False), sheet(A([[(-.030, .004, -.010), (.030, .004, -.010)], [(-.022, .014, .016), (.022, .014, .016)]]), V(.99, .88, .80), gloss=.4)); return bit(clean(m), 1)
def feather():
    n = 7; p = line([(0, 0, -.15), (0, .020, -.07), (.004, .026, .03), (.016, .006, .15)], n); w = A([.004, .020, .040, .046, .040, .026, .004]); W0, W1 = V(.90, .90, .90), V(.97, .97, .97); o = []
    for s_ in (-1, 1): e = p + np.stack([s_ * w, -.35 * w + .006 * (np.arange(n) % 2), .55 * w], 1); o.append(sheet(np.stack([p, e], 1), np.stack([np.zeros((n, 3)) + W0, np.zeros((n, 3)) + W1], 1), flip=s_ < 0, leaf=1.0))
    o.append(tube(p[[0, 2, 5]] + A([[0, .003, -.030], [0, .003, 0], [0, .003, 0]]), [.0042, .0036, .002], (.96, .95, .92), 3, caps=False, leaf=.8)); return bit(clean(join(*o)), 1)
def petal():
    P, C = [], []
    for t, w in ((0, .010), (.30, .036), (.68, .050), (1.0, .034)):
        for x in (-1, 0, 1): P.append((x * w, .030 * (t - .45) ** 2 * 4 + .55 * abs(x) * w * .5, (t - (.10 if x == 0 and t == 1 else 0)) * .14)); C.append(mix(V(.93, .46, .58), V(1.0, .85, .89), np.array(smooth(-.05, .75, t))))
    return bit(clean(sheet(A(P).reshape(4, 3, 3), A(C), leaf=1.0, sharp=80)), 1)
# ---------- hats: the head is a ball of radius 1 round the origin, nose to +Z, the ears come out left and right of them
def wear(m, two=1, **k): return dict(mesh=m, meta=dict(ground=False, aofar=.7, **({'two': 1} if two else {}), **k))
def mirror(m): m = m.copy(); m.solid(); m.v = m.v * V(-1, 1, 1); m.nn = m.nn * V(-1, 1, 1); m.f = m.f[:, ::-1]; return m
def ribbon(path, side, w, c0=RIB0, c1=RIB1, notch=.6, **k):
    """the loose end of a bow: a satin band with a swallow's tail"""
    m = clean(band(path, side, w, c0, c1, k.pop('bulge', .012), gloss=.45, n=3, **k)); a, b = len(m.v) - 2, len(m.v) - 5; m.v[a] += (m.v[b] - m.v[a]) * notch; return m
def bow_(L, H, W, n=11, c0=RIB0, c1=RIB1, small=.70, kn=.11):
    """a satin bow round the origin: lies along X, its broad side looks to -Z and +Z"""
    o = []
    for q, z, r in ((1.0, 0, 5), (small, -.34 * H, 13))[:2 if small else 1]: h = bowloop(L * q, H * (q if z else 1), W * (.92 if z else 1), n=n if not z else n - 2, c0=c0, c1=c1).turn(-90, 0, 0).turn(0, 0, r).move(0, 0, z); o += [h, mirror(h)]
    k = clean(lathe([(kn * .35, -W * .50), (kn * .86, -W * .36), (kn, 0), (kn * .86, W * .36), (kn * .35, W * .50)], mix(V(*c0), V(*c1), np.array(.8)), 10, sharp=80, gloss=.45)); k.v[:, 2] = k.v[:, 2] * 1.35 - .17 * H; o.append(k); m = join(*o); m.gloss = m.gloss * 0 + F(.45); return m
def strawhat():
    pr = [(.585, .72), (.60, .872), (1.14, .880), (1.19, .895), (1.185, .915), (1.10, .930), (1.01, .914), (.91, .932), (.81, .916), (.71, .934), (.632, .930), (.625, 1.05), (.606, 1.16), (.588, 1.25), (.535, 1.335), (.44, 1.385), (.31, 1.402), (.17, 1.425), (0, 1.43)]; n = 22; S0, S1 = V(.80, .60, .28), V(.97, .84, .52); m = lathe(pr, S1, n, 'straw', sharp=62); m.uv = m.uv[:, ::-1] * 1.7
    m.c = np.repeat(A([mix(S0, S1, np.array(x)) for x in (.0, .1, .35, .9, 1, .95, .35, .95, .35, .95, .3, .5, 1, .4, 1, .4, .95, .35, .9)]), n + 1, 0).astype(F); wv = lambda v: (lambda a, r: v + np.stack([a * 0, np.clip((r - .62) / .57, 0, 1) ** 1.4 * (.050 * cos(2 * a + .4) + .022 * sin(3 * a + 1)), a * 0], 1))(np.arctan2(v[:, 2], v[:, 0]), np.hypot(v[:, 0], v[:, 2])); m.vary(.10, 5, 3)
    q = R(4); a = np.arange(40) / 40 * 2 * pi + q.normal(size=40) * .07; e = np.stack([cos(a), q.normal(size=40) * .16, sin(a)], 1); t = np.stack([-sin(a), a * 0, cos(a)], 1); fr = fluff(np.stack([cos(a) * 1.17, a * 0 + .902, sin(a) * 1.17], 1), e + t * q.uniform(-.9, .9, (40, 1)), .085, .030, S0, S1, wild=.1, seed=2, soft=.5); fr.nn = np.zeros_like(fr.v) + V(0, 1, 0); m = join(m, fr).warp(wv)
    rb = clean(lathe([(.648, .920), (.652, .935), (.640, 1.075), (.612, 1.090)], RIB1 * .97, n, sharp=75, gloss=.40)); b = bow_(.27, .20, .115, 8, small=0, kn=.055).move(0, 1.00, -.70); tl = [ribbon([(s_ * .02, .99, -.70), (s_ * .10, .955, -.82), (s_ * .19, .945, -1.00), (s_ * .25, .915, -1.20), (s_ * .27, .80, -1.30)], (1, 0, .3 * s_), [.030, .055, .065, .070, .072]) for s_ in (-1, 1)]; r = join(rb, b, *tl); r.glow += .10; m.glow += .06; return wear(join(m, r).turn(-3, 0, 5))
def pompom(c, r, c0, c1, n=170, seed=0, L=.36, w=.42, wild=1.0): b = clean(blob(r * .86, c0, c, 1)); b.leaf += .5; P, N, _ = spread(b, n, seed); return b, fluff(P, N, r * L, r * w, c0, c1, seed=seed, wild=wild)
def santa():
    W0, W1 = V(.84, .83, .86), V(.995, .985, .965); rim = clean(lathe([(.52, .80), (.57, .735), (.66, .715), (.735, .775), (.745, .870), (.700, .955), (.61, .985), (.53, .96)], W1, 20, sharp=85)).rough(.035, 3.0, 2); rim.nn = None; rim.leaf += .5; P, N, _ = spread(rim, 440, 3, lambda p, n: np.hypot(p[:, 0], p[:, 2]) > .57)
    pth = [(0, .84, 0), (.0, 1.10, -.05), (.03, 1.36, -.18), (.15, 1.54, -.42), (.38, 1.49, -.68), (.58, 1.24, -.84), (.66, .98, -.90)]; fold = lambda a, t: 1 + .060 * sin(t * 21 + .6 * sin(a)) * smooth(.22, .5, t) + .045 * cos(2 * a + 5 * t) * smooth(.1, .4, t)
    b = pipe(pth, [.600, .535, .420, .305, .205, .130, .070], 13, 14, (.80, .08, .10), (.88, .13, .13), lobes=fold, mat='cloth', uvk=3.2); b.vary(.10, 3, 5); b.leaf += .25; pb, pf = pompom((.675, .87, -.92), .185, W0, W1, 210, 1, .50, .25, .8); m = bake_ao(join(b, rim, pb), 40, .6, False); fl = fluff(P, N, .105, .046, W0, W1, seed=4, wild=.95); m = join(m, fl, pf); m.glow += .09 + .09 * (m.c[:, 1] > .5); return wear(m, noao=True)
def party():
    n, k = 24, 8; y0, y1, r0 = .82, 1.93, .535; ST = [(.94, .30, .27), (.99, .95, .86), (.16, .60, .62), (1.0, .74, .22)]; o = []
    for i in range(8):
        P = [np.stack([cos(a) * r, a * 0 + y0 + (y1 - y0) * t, sin(a) * r], 1) for t, r, a in ((t, r0 * (1 - t) + .03 * t, (np.arange(4) + i * 3) / n * 2 * pi + t * 1.7) for t in np.linspace(0, 1, k + 1))]; g = sheet(P, ST[i % 4], gloss=.30); g.nn = unit(np.stack([g.v[:, 0], np.hypot(g.v[:, 0], g.v[:, 2]) * (r0 - .03) / (y1 - y0), g.v[:, 2]], 1)).astype(F); o.append(clean(g))
    a = np.arange(41) / 40 * 2 * pi; z = np.arange(41) % 2; fr = clean(sheet([np.stack([cos(a) * r, y + z * h, sin(a) * r], 1) for r, y, h in ((.515, .865, 0), (.600, .850, .055), (.665, .815, .085))][::-1], [np.zeros((41, 3)) + A(c) for c in ((1.0, .80, .34), (.99, .95, .86), (.90, .84, .72))], sharp=30)); fr.leaf += .3; pc = A([(.97, .34, .30), (1.0, .78, .28), (.99, .95, .88)])[R(3).integers(0, 3, 190)]; b, f = pompom((0, 1.97, 0), .165, V(.95, .40, .32), V(1, .8, .4), 190, 5, .46, .34, .7); f.c = np.clip(np.repeat(pc[:len(f.v) // 3], 3, 0) * np.tile(A([[.88], [.88], [1.06]]), (len(f.v) // 3, 1)), 0, 1).astype(F)
    m = bake_ao(join(*o, fr, b), 40, .5, False); m = join(m, f); m.glow += .10; return wear(m.turn(-4, 0, -7), noao=True)
def petals(c, n, r, k, el, wide, c0, c1, lift=0.0, bend=.12, phase=0.0, fold=.15, seed=0):
    """one round of k petals of a flower at c that looks along n: el = how far they stand up, r = how long, wide = half width"""
    T = S.frame(n); a = np.arange(k) / k * 2 * pi + phase; d = np.stack([cos(a), sin(a), a * 0], 1) @ T.T; N = unit(A(n, float)); e = np.radians(el); return leaflets(A(c) + N * lift * r + d * r * .06, d * cos(e) + N * sin(e), N * cos(e) - d * sin(e), r, r * wide, c0, c1, fold=fold, bend=bend, seed=seed, mid=.70, leaf=.8)
def round_(c, n, r, k, el, wide, c0, c1, lift=0.0, bend=.10, phase=0.0, fold=.15, seed=0):
    """like petals, but with a round end (six triangles each)"""
    T = S.frame(n); a = np.arange(k) / k * 2 * pi + phase; d = np.stack([cos(a), sin(a), a * 0], 1) @ T.T; N = unit(A(n, float)); e = np.radians(el); D = d * cos(e) + N * sin(e); U = N * cos(e) - d * sin(e); X = unit(np.cross(D, U)); B = A(c) + N * lift * r + d * r * .06; W = r * wide; pt = lambda t, x, h: B + D * r * t + X * W * x + U * r * h
    v = np.stack([pt(0, 0, 0), pt(.45, 1, fold * wide), pt(.90, .62, fold * wide * .5), pt(1.0, 0, 0), pt(.90, -.62, fold * wide * .5), pt(.45, -1, fold * wide), pt(.55, 0, bend)], 1).reshape(-1, 3); i = np.arange(k)[:, None] * 7; f = np.concatenate([i + A((j, (j + 1) % 6, 6)) for j in range(6)]); c0, c1 = A(c0), A(c1); q = R(seed + int(phase * 10)).uniform(.94, 1.05, (k, 1, 1)); C = np.clip(np.stack([c0, c0 * .35 + c1 * .65, c1, c1 * 1.03, c1, (c0 * .35 + c1 * .65) * .94, (c0 + c1) / 2 * 1.06])[None] * q, 0, 1); return Mesh(v, f, C.reshape(-1, 3), leaf=.8, sharp=60)
def rose(c, n, r, ph=0.0, tone=(1, 1, 1)):
    q = lambda *x: np.minimum(A(x) * A(tone), 1); N = unit(A(n, float)); return join(round_(c, n, r, 6, 6, .52, q(.84, .27, .34), q(1.0, .66, .64), phase=ph), round_(c, n, r * .80, 5, 36, .54, q(.80, .22, .30), q(.99, .56, .55), .06, -.08, ph + .5), round_(c, n, r * .58, 4, 64, .56, q(.72, .15, .24), q(.94, .42, .43), .12, -.10, ph + .2), dot(r * .22, q(.70, .14, .22), A(c) + N * r * .26, n, 5, rise=.8))
def daisy(c, n, r, ph=0.0): return join(petals(c, n, r, 10, 8, .21, (.88, .86, .80), (.99, .985, .96), phase=ph, fold=.05, bend=.06), dot(r * .36, (1.0, .70, .12), A(c) + unit(A(n, float)) * r * .06, n, 7, rise=.55))
def wreath():
    q = R(2); g = lambda a, r=.665, y=.80: A([cos(a) * r, y, sin(a) * r]); n = 22; t = np.arange(n + 1) / n * 2 * pi; o = [clean(tube([g(x, .66 + .02 * sin(5 * x), .795 + .02 * cos(4 * x)) for x in t], .042, (.38, .40, .16), 3, caps=False))]
    k = 50; a = np.arange(k) / k * 2 * pi + q.normal(size=k) * .04; e = np.stack([cos(a), a * 0, sin(a)], 1); tt = np.stack([-sin(a), a * 0, cos(a)], 1); sg = np.where(np.arange(k) % 2 == 0, 1.0, -.55)[:, None]; tone = q.uniform(size=k); G = lambda c0, c1: mix(np.zeros((k, 3)) + V(*c0), V(*c1), tone); lv = leaflets(np.stack([g(x) for x in a]) + A([0, .01, 0]), e * sg + tt * q.uniform(.4, 1.0, (k, 1)) + A([0, .10, 0]) + q.normal(size=(k, 3)) * .10, e * .5 * np.sign(sg) + A([0, 1, 0]), q.uniform(.24, .34, k), .085, G((.16, .38, .10), (.30, .50, .26)), G((.46, .70, .20), (.62, .78, .44)), bend=.08, seed=1, leaf=.9); o.append(lv); fl = []
    f = lambda d, up=.62, h=.075: (g(np.radians(d)) + unit(A([cos(np.radians(d)), up, sin(np.radians(d))])) * h, A([cos(np.radians(d)), up, sin(np.radians(d))]))
    for i, d in enumerate((-122, -62, 58, 118)): fl.append(rose(*f(d), .27 if i in (0, 3) else .245, i * .7, (1, 1, 1) if i % 2 else (1.02, 1.12, 1.0)))
    for i, d in enumerate((-90, 88, -24, 158, 24)): fl.append(daisy(*f(d, .7, .09), .20, i * .5))
    for i, d in enumerate((-150, -105, -76, -40, 38, 73, 103, 142, 182)): c, nn = f(d + q.normal() * 2, .30 if i % 2 else 1.5, .10); fl.append(petals(c, nn, .115, 5, 14, .46, (.24, .36, .80), (.56, .70, 1.0), phase=i, fold=.1)); fl.append(dot(.035, (1.0, .88, .42), c + unit(nn) * .012, nn, 5, rise=.6))
    m = join(*o, *fl); m.glow += .06; return wear(m)
def yuzuhat(): m = citrus((.97, .68, .07), (1.0, .85, .22)).turn(0, 150, 0).scale(1.65).move(0, .945, 0); m.glow += .10; return wear(m.turn(-3, 0, 6))
def crownhat(): return wear(crown_(.47, .58, cap=None).turn(0, 90, 0).move(0, .82, 0).turn(-3, 0, -5))
def bow():
    b = bow_(.62, .46, .30, 12, kn=.125); o = [b]                                              # its own space: Y = away from the head, the middle of the head lies at (0, -1.09, -.10)
    for s_, x1, f1 in ((-1, .30, 50), (1, .36, 60)): ph = np.radians(np.linspace(6, f1, 5)); o.append(ribbon(np.stack([s_ * np.linspace(.02, x1, 5), -1.09 + 1.085 * cos(ph), -.10 - 1.085 * sin(ph)], 1), (1, 0, 0), [.05, .10, .125, .135, .14], bulge=.02))
    m = join(*o); m.glow += .10; return wear(m.turn(0, 0, -27).move(.49, .96, .10))
# ---------- round the neck: a ring of radius 1 in the XZ plane, +Y goes to the head, the chest is at +Z
def panel(m, fn):
    """crisp colours along the lines of the mesh: fn(number of each triangle, its middle) -> colour, multiplied with the tone that is there"""
    c = np.asarray(fn(np.arange(len(m.f)), m.v[m.f].mean(1)), F) * np.ones((len(m.f), 3), F); i = m.f.reshape(-1); c = np.repeat(c, 3, 0); _, a, inv = np.unique(np.concatenate([i[:, None], np.round(c * 400)], 1), axis=0, return_index=True, return_inverse=True); o = m.copy(); [setattr(o, k, getattr(m, k)[i[a]]) for k in Mesh.K if getattr(m, k) is not None]; o.f = inv.reshape(-1, 3); o.c = np.clip(o.c * c[a], 0, 1); return o
def cloth(p, Nn, w, c0, c1, bulge=.02, **k):
    """a strip of cloth along the line p that looks to Nn"""
    T = unit(np.gradient(p, axis=0)); return band(p, np.cross(T, np.zeros_like(p) + A(Nn, float)), w, c0, c1, bulge, **k)
def scarf():
    RD, CR = V(.92, .17, .15), V(.99, .93, .80); n = 40; a = np.arange(n + 1) / n * 2 * pi; j = np.arange(9); z = j % 2; b = np.radians(np.linspace(-128, 118, 9)); P, C = [], []
    for i in range(n + 1): g = i % 2; q = 1 + .15 * g + .07 * z; th = a[i] + z * .62 * 2 * pi / n; x = 1.10 + .15 * q * cos(b) - .08 * sin(b); P.append(np.stack([cos(th) * x, .205 * q * sin(b) + .03 * sin(2 * a[i] + 1), sin(th) * x], 1)); C.append(np.zeros((9, 3)) + ((.62 + .38 * g) * (.86 + .14 * z))[:, None])
    ring = sheet(np.stack(P), np.stack(C) * RD, 'cloth', 1.6, True, sharp=60)
    t = np.linspace(0, 1, 15); p = line([(.70, .04, -.90), (.90, .02, -1.15), (1.04, -.24, -1.42), (1.10, -.68, -1.64), (1.10, -1.14, -1.82)], 15); T = unit(np.gradient(p, axis=0)); N = A([.5, .62, -.6]); N = unit(N - T * (T @ N)[:, None]); W = np.cross(N, T); xs = A([-.88, -1, -.86, -.57, -.29, 0, .29, .57, .86, 1, .88, -.88]); hs = A([-1, 0, .85, 1.1, 1.0, 1.15, 1.0, 1.1, .85, 0, -1, -1]); zz = A([0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0]); P, C = [], []
    for i in range(15): g = i % 2; w = .20 + .07 * smooth(0, .6, t[i]); P.append(p[i] + W[i] * (xs * w)[:, None] + N[i] * (hs * .062 * (1 + .30 * g * (hs > 0)))[:, None] + T[i] * (zz * .058 * (i < 14))[:, None]); C.append(np.zeros((12, 3)) + ((.64 + .36 * g) * (.88 + .12 * zz))[:, None])
    end = panel(sheet(np.stack(P), np.stack(C), 'cloth', 1.6, sharp=60), lambda f, m: np.where(np.isin((f % (14 * 11)) // 11, (8, 9, 11, 12))[:, None], CR, RD)); kn = [(1.13 + .235 * cos(f) * .92, .245 * sin(f)) for f in np.radians(np.linspace(-140, 145, 9))]; f0 = np.radians(-54); e = A([cos(f0), 0, sin(f0)]); knot = band(A([e * x + A([0, y, 0]) for x, y in kn]), np.cross(e, A([0, 1, 0])) * -1, .175, RD * .78, RD * 1.04, .035, edge=.05, n=4, mat='cloth', uvk=1.6)
    q = R(5); fr = [tube([p[-1] + W[-1] * x, p[-1] + W[-1] * x * 1.10 + T[-1] * .13 + N[-1] * q.normal() * .02, p[-1] + W[-1] * (x * 1.16 + q.normal() * .02) + T[-1] * q.uniform(.25, .30) + N[-1] * q.normal() * .03], [.026, .032, .014], CR * (.92 + .08 * (i % 2)) if i % 2 else RD, 3, caps=False) for i, x in enumerate(np.linspace(-.235, .235, 8))]; sw = lambda v: .14 * np.clip((-(v[:, 2] + .9) + .4 * np.maximum(-v[:, 1], 0)) / 1.7, 0, 1) ** 2 * (v[:, 0] > .3)
    fr = join(*fr); fr.leaf += .3; m = join(ring, knot, end.swayby(sw), fr.swayby(sw)); m.glow += .06; return wear(m)
def bell():
    L0, L1 = V(.66, .15, .14), V(.95, .34, .27); n = 34; m = clean(lathe([(1.0, -.140), (1.062, -.128), (1.085, 0), (1.062, .128), (1.0, .140)], L1, n, gloss=.45, sharp=80)); m.c = np.repeat(A([L0, L0 * 1.12, L1, L1 * .98, L0 * 1.1]), n + 1, 0).astype(F); m.glow += .06; o = [m]; k = 28; a = np.arange(k) / k * 2 * pi; e = np.stack([cos(a), a * 0, sin(a)], 1); t = np.stack([-sin(a), a * 0, cos(a)], 1); up = A([0, 1, 0]); mt = metal(GOLD, .78)
    for y in (-.090, .090): c = e * 1.079 + up * y; v = np.stack([c - t * .062 - up * .012, c - t * .062 + up * .012, c + t * .062 + up * .012, c + t * .062 - up * .012], 1).reshape(-1, 3); i = np.arange(k)[:, None] * 4; o.append(Mesh(v, np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]), (.99, .92, .78), nn=np.repeat(e, 4, 0)))
    r = .31; an = np.radians; pr = [(cos(an(f)) * r, sin(an(f)) * r) for f in (-90, -66, -42, -20)] + [(r, -.045), (r * 1.10, -.030), (r * 1.10, .030), (r, .045)] + [(cos(an(f)) * r, sin(an(f)) * r) for f in (24, 48, 70)] + [(.055, r), (.055, r + .05), (0, r + .055)]; bl = clean(lathe(np.maximum(A(pr), [[0, -9]]), n=18, gloss=.95, sharp=50)); bl.paint(mt); g = np.linspace(-14, -166, 9); q = np.stack([g * 0, sin(an(g)), cos(an(g))], 1) * r * 1.012; DK = (.20, .09, .04); sl = clean(join(sheet(np.stack([q - A([.026, 0, 0]), q + A([.026, 0, 0])], 1), DK), *[dot(.056, DK, q[i] * 1.004, q[i], 8, rise=.01) for i in (0, -1)])); g = np.arange(10) / 9 * 2 * pi; hoop = clean(tube(np.stack([g * 0, cos(g) * .10, sin(g) * .10], 1), .024, n=5, caps=False, gloss=.95)).paint(mt)
    B = join(bl, sl).turn(8, 0, 0).move(0, -.60, 1.20); B.glow += .12; hoop.glow += .12; o += [B, hoop.move(0, -.20, 1.125)]; w = roundrect(.34, .37, .08, 2); bk = clean(rings([(w, 0), (w * .96, .050), (w * .70, .050), (w * .66, .0)], [GOLD] * 4, gloss=.95, sharp=50)).turn(0, 180, 0).move(-.02, 0, -1.075).paint(mt); pin = clean(pipe([(.13, 0, -1.115), (-.13, 0, -1.135)], [.020, .017], 5, 2, gloss=.95)).paint(mt); hole = [dot(.022, DK, (sin(f) * 1.089, 0, -cos(f) * 1.089), (sin(f), 0, -cos(f)), 6, rise=.02) for f in (-.24, -.36, -.48)]; bk.glow += .14; pin.glow += .14; return wear(join(*o, bk, pin, *hole))
def bandana():
    B0, B1, WH = V(.12, .34, .66), V(.22, .52, .88), (.97, .97, .95); roll = lathe([(1.0, -.12), (1.085, -.145), (1.140, -.02), (1.095, .11), (1.0, .13)], B1, 30, sharp=85, gloss=.12).rough(.026, 3.2, 4).vary(.12, 4)
    def G(u, v): u, v = np.broadcast_arrays(A(u, float), A(v, float)); f = u * np.radians(80); top = np.stack([sin(f) * 1.105, f * 0 - .06, cos(f) * 1.105], -1); o = unit(np.stack([sin(f), f * 0 - .15, cos(f)], -1)); return top * (1 - v)[..., None] + A([0, -1.22, 1.26]) * v[..., None] + o * (.27 * sin(pi * v ** .8) * (1 - .30 * u ** 2) + .05 * sin(8 * u + 1.2) * v * (1 - v) * 2.2)[..., None]
    U, Vv = np.linspace(-1, 1, 13), A([0, .12, .28, .46, .64, .82, 1.0]); P = G(U[None], Vv[:, None]); tone = .86 + .14 * cos(8 * U[None] + .2) * (1 - Vv[:, None]) + .06 * Vv[:, None]; fr = sheet(P, np.clip(tone[..., None] * B1, 0, 1), sharp=80, gloss=.12); o = [roll, fr]; D = []
    def put(u, v, r=.068): c = G(u, v); n = np.cross(G(u, v + .02) - G(u, v - .02), G(u + .02, v) - G(u - .02, v)); D.append(dot(r, WH, c + unit(n) * .012, n, 7, rise=.05))
    for v, us in ((.17, (-.80, -.40, 0, .40, .80)), (.38, (-.62, -.21, .21, .62)), (.57, (-.46, 0, .46)), (.75, (-.30, .30)), (.90, (0,))): [put(u, v) for u in us]
    for i in range(13): f = (i + .5) / 13 * 2 * pi; D.append(dot(.056, WH, (cos(f) * 1.143, -.012 + .03 * (-1) ** i, sin(f) * 1.143), (cos(f), .05 * (-1) ** i, sin(f)), 7, rise=.05))
    for s_ in (-1, 1): p = line([(s_ * .04, .01, -1.17), (s_ * .26, -.06, -1.36), (s_ * .47, -.36, -1.54), (s_ * .60, -.78, -1.68)], 7); Nn = A([s_ * .25, .72, -.70]); w = A([.07, .13, .175, .185, .16, .10, .012]); m = clean(cloth(p, Nn, w, B1 * .92, B1 * 1.06, .035, gloss=.12)); o.append(m.swayby(lambda v: .06 * np.clip((-v[:, 2] - 1.2) / .5, 0, 1) ** 2)); D += [dot(.056, WH, p[k] + unit(Nn) * .05 + A([s_ * x, 0, 0]), Nn, 7, rise=.04) for k, x in ((2, .03), (4, -.02))]
    o.append(clean(blob((.155, .150, .105), B1, (0, 0, -1.17), 1, .06, 3, 2, gloss=.12))); m = clean(join(*o, *D)); m.glow += .07; return wear(m)
# ---------- on the face: eyes at (+-1, 0, 0), they look to +Z
def shades():
    mt = metal(V(1.0, .72, .24), .74); n = 24; a = np.arange(n) / n * 2 * pi; q = np.stack([cos(a), sin(a)], 1); col = lambda y: mix(np.zeros((len(y), 3)) + V(.40, .20, .26), V(.055, .05, .085), smooth(-.75, .35, y)); zz = lambda r: .115 * (1 - (r / .78) ** 2); o = []
    for s_ in (-1, 1):
        L = [clean(rings([(q * r, zz(r)) for r in (.78, .56, .30)], [col(q[:, 1] * r) for r in (.78, .56, .30)], (.117, col(np.zeros(1))[0]), gloss=1.0, sharp=88))]
        for w0, w1, ln_ in ((-.05, .16, .50), (.23, .30, .42)): d, e = A([cos(1.0), sin(1.0)]), A([-sin(1.0), cos(1.0)]); g = np.linspace(-ln_, ln_, 5); X = np.stack([d * g[:, None] + e * w1, d * g[:, None] + e * w0], 1); st = clean(sheet(np.concatenate([X, (zz(np.linalg.norm(X, axis=2)) + .010)[..., None]], 2), mix(np.zeros((5, 2, 3)) + V(.30, .30, .42), V(.80, .88, .98), smooth(-.4, .4, X[..., 1])), gloss=1.0)); st.glow += .25; L.append(st)
        g = np.arange(n + 1) / n * 2 * pi; L.append(clean(tube(np.stack([cos(g) * .80, sin(g) * .80, g * 0 + .01], 1), .060, n=5, caps=False, gloss=.95)).paint(mt)); L[-1].glow += .12; o.append(join(*L).turn(0, 10 * s_, 0).move(s_ * 1.0, 0, .30))
        arm = clean(pipe([(s_ * 1.76, .16, .16), (s_ * 1.90, .19, .04), (s_ * 1.96, .20, -.50), (s_ * 1.95, .15, -1.12), (s_ * 1.88, -.12, -1.60)], [.055, .066, .055, .058, .060], 6, 8, gloss=.95)); arm.paint(lambda v, nn: mix(mt(v, nn), V(.22, .10, .12), smooth(-.98, -1.12, v[:, 2]))); arm.glow += .08; o.append(arm)
    br = clean(pipe([(-.25, .20, .31), (-.13, .33, .38), (.13, .33, .38), (.25, .20, .31)], [.050, .056, .056, .050], 6, 7, gloss=.95)).paint(mt); br.glow += .12; return wear(join(*o, br))
# ---------- on the back: a cylinder of radius 1 along Z, its top at y = 0
def pack():
    CV, CF, LT, CO, CR = V(.55, .61, .33), V(.63, .69, .40), V(.60, .33, .16), V(.94, .37, .31), V(.99, .94, .83); mt = metal(GOLD, .78); body = rcube(1.02, .82, .64, .18, 2, CV, 1, mat='cloth', uvk=2.2); body.warp(lambda v: v * np.stack([1.06 - .10 * v[:, 1], v[:, 1] * 0 + 1, 1.05 - .08 * v[:, 1]], 1)).vary(.10, 3, 2); body.move(0, -.16, 0)
    fp = [(0, .56, .315), (0, .635, .25), (0, .682, .10), (0, .682, -.10), (0, .635, -.255), (0, .53, -.345), (0, .38, -.372), (0, .27, -.378)]; flap = band(fp, (1, 0, 0), [.47, .525, .54, .54, .54, .54, .53, .44], CF * .92, CF, .022, edge=.045, mat='cloth', uvk=2.2); pock = rcube(.60, .31, .17, .065, 1, CF * .97, mat='cloth', uvk=2.2).move(0, -.07, -.365); o = [body, flap, pock]
    for s_ in (-1, 1):
        x = .36 * s_; st = [(x, .705, .0), (x, .700, -.11), (x, .650, -.272), (x, .540, -.368), (x, .38, -.394), (x, .22, -.398), (x, .08, -.372)]; o.append(clean(band(st, (1, 0, 0), .060, LT * .75, LT * 1.10, .008, edge=.02, n=3, gloss=.40))); w = roundrect(.165, .15, .035, 1); bk = clean(rings([(w, 0), (w * .94, .032), (w * .66, .032), (w * .60, .0)], [GOLD] * 4, gloss=.95, sharp=50)).turn(0, 180, 0).move(x, .325, -.402).paint(mt); bk.glow += .14; o.append(bk)
        g = np.radians(np.linspace(-215, 35, 9)); o.append(clean(band(np.stack([g * 0 + x * .93, .850 + .200 * sin(g + pi), .06 - .200 * cos(g + pi)], 1)[::-1], (1, 0, 0), .055, LT * .75, LT * 1.10, .008, n=3, gloss=.40)))
        for z in (.20, -.22): f = np.radians(np.linspace(24, 84, 5))[::s_]; o.append(clean(band(np.stack([s_ * sin(f) * 1.018, -1 + cos(f) * 1.018, f * 0 + z], 1), (0, 0, 1), .062, LT * .75, LT * 1.08, .010, n=3, gloss=.40)))
    r = .185; ys = [-.60, -.605, -.60, -.575, -.42, -.30, .30, .42, .575, .60, .605, .60]; rs = [0, .07, .135, r, r, r, r, r, r, .135, .07, 0]; k = 12; roll = lathe(list(zip(rs, ys)), (1, 1, 1), k, 'cloth', sharp=60); roll.uv *= 1.8; roll = panel(roll, lambda f, m: np.where(((np.abs(np.abs(m[:, 1]) - .36) < .055) | ((np.hypot(m[:, 0], m[:, 2]) > .062) & (np.hypot(m[:, 0], m[:, 2]) < .118)))[:, None], CR, CO)); roll.turn(0, 0, 90).move(0, .850, .06); roll.warp(lambda v: v - np.stack([v[:, 0] * 0, .05 * v[:, 0] ** 2, v[:, 0] * 0], 1)); pw = paw(.27, .026, V(1.0, .80, .36), n=(9, 6), gloss=.5).turn(0, 180, 0).move(0, .085, -.453); pw.glow += .12
    m = join(*o, roll, pw); m.glow += .07; return wear(m)
def cape():
    RD, GO = V(.90, .14, .14), V(1.0, .74, .26); top = lambda v: np.radians(58 + 24 * v)
    def G(f, v, h=0.0): u = f / top(v); r = 1.060 + .05 * v ** 3 + (.045 * cos(u * 8.6 + pi) + .018 * sin(u * 4)) * v ** 1.2 + h; return np.stack([sin(f) * r, -1 + cos(f) * r, .60 - 2.2 * v + .20 * v * np.abs(u) ** 5], -1)
    U = np.concatenate([[-1, -.91], np.linspace(-.76, .76, 11), [.91, 1]]); W = A([0, .10, .20, .31, .42, .53, .64, .74, .84, .94, 1.0]); uu, vv = np.meshgrid(U, W); P = G(uu * top(vv), vv); tone = 1 - .20 * (.5 - .5 * cos(uu * 8.6 + pi)) * np.clip(vv * 1.6, 0, 1); nc = 14; m = panel(sheet(P, np.repeat(tone[..., None], 3, 2), 'cloth', 2.4, True, sharp=80), lambda f, q: np.where((((f % (10 * nc)) // nc == 9) | np.isin((f % (10 * nc)) % nc, (0, nc - 1)))[:, None], GO, RD)); m.leaf += .25
    g = np.radians(np.linspace(-62, 62, 11)); col = clean(pipe(np.stack([sin(g) * 1.10, -1 + cos(g) * 1.10, g * 0 + .60], 1), np.zeros(11) + .066, 6, 11, GO * .95, gloss=.25)); cl = [clean(blob((.12, .12, .09), GOLD, (s_ * sin(g[-1]) * 1.12, -1 + cos(g[-1]) * 1.12, .60), 1, gloss=.95)).paint(metal(GOLD, .78)) for s_ in (-1, 1)]
    pw = paw(1.02, .045, GO, n=(14, 9), gloss=.45); q = pw.v.copy() * V(1, 1.25, 1); v = (.60 - (q[:, 1] - .44)) / 2.2; pw.v = G(-q[:, 0] / 1.12, v, q[:, 2] + .012).astype(F); pw.nn = None; pw.glow += .10; m = join(m, col, *cl, pw); m.swayby(lambda v: .34 * np.clip((.6 - v[:, 2]) / 2.2, 0, 1) ** 2); m.glow += .06; return wear(m)
# ---------- the eight items of the second batch
def coil(r=.10, h=.24, turns=3.5, w=.020, c=(.80, .84, .90), plates=True):
    """a steel spring standing on y = 0"""
    t = np.linspace(0, 1, int(turns * 11) + 1); a = t * turns * 2 * pi; rr_ = r * (1 - .10 * sin(t * pi)); m = clean(tube(np.stack([cos(a) * rr_, .03 + t * (h - .06), sin(a) * rr_], 1), w, n=7, gloss=1.0, sharp=89)).paint(metal(V(*c), .55, (.85, .92, 1.05))); m.glow += .08; o = [m]
    if plates:
        for y in (0, h - .035): o.append(clean(lathe([(0, y), (r * 1.18, y), (r * 1.28, y + .012), (r * 1.28, y + .026), (r * 1.16, y + .036), (0, y + .036)], (1.0, .74, .20), 18, sharp=50, gloss=.7)))
    return join(*o)
def spring():
    """a red trainer with a spring under heel and toe"""
    RD, R2, WH = V(.93, .20, .17), V(1.0, .36, .26), V(.98, .96, .90); L = [(0, 1.00, .175), (.08, 1.03, .185), (.16, 1.00, .18)]; n = 30; a = np.arange(n) / n * 2 * pi
    ol = lambda k, sx: np.stack([sin(a) * k * sx * (1 - .16 * np.maximum(0, -cos(a))), .02 + cos(a) * .36 * (.55 + .45 * k / .17)], 1)
    sole = clean(rings([(ol(.150, 1), 0), (ol(.168, 1), .020), (ol(.170, 1), .070), (ol(.155, 1), .090)], [WH * .86, WH, WH, WH * .97], (.090, WH), gloss=.4, sharp=50)).turn(-90, 0, 0); sole.v[:, 2] *= -1; sole.nn = None
    up = clean(sdf(model(S.ell((0, .15, .17), (.140, .115, .20)), (S.ell((0, .20, -.13), (.128, .160, .165)), .09), (S.ell((0, .33, -.17), (.105, .115, .115)), .05)), 620, .018, color=lambda v, n: mix(mix(np.broadcast_to(RD, v.shape), R2, smooth(-.1, .9, n[:, 1])), WH, np.maximum(smooth(.25, .30, v[:, 2]) * smooth(.24, .20, v[:, 1]), smooth(-.285, -.300, v[:, 2]) * smooth(.12, .16, v[:, 1]))), gloss=.35)); up.v[:, 1] = np.maximum(up.v[:, 1], .05)
    g = np.linspace(0, 2 * pi, 19); col = clean(tube(np.stack([cos(g) * .092, .425 + .016 * cos(g * 2), -.175 + sin(g) * .100], 1), .024, WH, 7, caps=False, gloss=.2)); o = [sole.move(0, .05, 0), up.move(0, .05, 0), col.move(0, .05, 0), clean(blob((.080, .02, .088), (.32, .10, .10), (0, .468, -.175), 1))]
    for i in range(3): z = .015 + i * .062; y = .345 - i * .036; o.append(clean(pipe([(-.085, y - .045, z), (-.04, y + .004, z + .01), (.04, y + .004, z + .01), (.085, y - .045, z)], [.013] * 4, 5, 7, WH, gloss=.2)))
    for s_ in (-1, 1): o.append(clean(pipe([(s_ * .132, .13, .05), (s_ * .137, .19, -.02), (s_ * .131, .17, -.12), (s_ * .122, .23, -.20)], [.012, .019, .019, .010], 5, 8, GOLD1, gloss=.5, flat=.5, side=(1, 0, 0))))
    m = join(*o).move(0, .26, 0); m = join(m, coil(.098, .295, 3.5, .021).move(0, 0, -.20), coil(.098, .295, 3.5, .021).move(0, 0, .20)); m.glow += .07; return item(stand(m.turn(0, 60, 0), .74))
def ghost():
    """a cloth that floats by itself: two holes for the eyes, a blush, a wavy hem"""
    n = 44; ys = A([0, .05, .13, .23, .34, .45, .55, .63, .69, .725, .738]); rs = A([.325, .305, .285, .268, .255, .242, .218, .176, .115, .055, 0]); a = np.arange(n + 1) / n * 2 * pi; w = np.linspace(1, 0, 11) ** 2.2; fold = cos(a * 7)[None] * w[:, None]; r = rs[:, None] * (1 + .15 * fold); y = ys[:, None] + (.030 * cos(a * 7 + pi) * w[:, None]); P = np.stack([sin(a)[None] * r, y, cos(a)[None] * r * .92], -1); P[..., 2] -= .10 * w[:, None] ** 1.4
    C0, C1 = V(.60, .66, .93), V(.965, .97, 1.0); m = clean(sheet(P[::-1], np.broadcast_to((mix(np.zeros((11, 3)) + C0, C1, smooth(0, .52, ys))[:, None] * (1 + .07 * fold[..., None])), P.shape)[::-1], flip=False, sharp=89, gloss=.15)); m.leaf += .45; m.glow += .16; T = cKD(m.v); o = [m]; on = lambda x, y_: (x, y_, .92 * np.sqrt(max(1e-5, np.interp(y_, ys, rs) ** 2 - x * x)) - .012)
    for s_ in (-1, 1):
        p = on(s_ * .088, .485); o.append(clean(blob((.034, .050, .020), (.17, .15, .30), p, 2, gloss=1.0))); o.append(dot(.012, (1, 1, 1), (p[0] + .010, p[1] + .020, p[2] + .019), (.2, .3, 1), 7, rise=.2)); q = on(s_ * .150, .415); o.append(clean(blob((.034, .021, .010), (1.0, .66, .74), q, 1).turn(0, s_ * 35, 0, q)))
        h = clean(blob((.052, .066, .046), C1, (0, 0, 0), 2)).turn(0, 0, s_ * 48).move(s_ * .272, .375, .075); h.glow += .16; h.leaf += .4; o.append(h)
    o.append(clean(blob((.017, .021, .010), (.17, .15, .30), on(0, .418), 1, gloss=.8))); return item(join(*o), 1)
RP0, RP1 = V(.66, .45, .22), V(.93, .76, .46)
def ropy(m, k=1.0):
    """twisted strands painted on a rope: uv.x = round it, uv.y = along it"""
    u = m.uv.copy(); m.c = np.clip(mix(np.broadcast_to(RP0, m.v.shape), RP1, .5 + .5 * sin(u[:, 0] / max(1e-6, u[:, 0].max()) * 4 * pi + u[:, 1] * 60 * k)), 0, 1).astype(F); return m
def cord(p, r, n=7, k=1.0, caps=False):
    m = ropy(tube(p, r, n=n, caps=caps, sharp=89), k); return clean(m)
def lasso():
    """a coil of rope, its loop thrown open above it"""
    o = []; q = R(3)
    for i in range(4): a = np.linspace(0, 2 * pi, 25); r = .235 + .012 * sin(i * 2.3); e = q.uniform(-.012, .012, 2); o.append(cord(np.stack([cos(a) * r + e[0], .035 + i * .050 + .010 * sin(a + i), sin(a) * r * .94 + e[1]], 1), .034, 7))
    a = np.linspace(-.5 * pi, 1.5 * pi, 33); lp = np.stack([cos(a) * .255, .560 + sin(a) * .205, .03 + cos(a) * .05], 1); o.append(cord(lp, .030, 7)); kn = clean(blob((.058, .062, .056), RP1 * .92, (0, .350, .03), 2, .05, 4, 2)); o.append(kn)
    for d in (-.022, .022): b = np.linspace(0, 2 * pi, 13); o.append(cord(np.stack([cos(b) * .060, .350 + d + b * 0, .03 + sin(b) * .058], 1), .018, 6, 1.6))
    o.append(cord(line([(0, .33, .03), (-.05, .26, .10), (-.17, .215, .13), (-.225, .15, .02)], 10), .030, 7)); m = join(*o); m.glow += .08; return item(stand(m, .74))
def rope():
    """a straight piece, one unit long towards +Z; the game stretches it"""
    m = cord(np.stack([np.zeros(9), np.zeros(9), np.linspace(0, 1, 9)], 1), .030, 6, .55); m.glow += .08; return item(m)
def loop():
    a = np.linspace(0, 2 * pi, 31); m = join(cord(np.stack([cos(a) * .46, .012 * sin(a * 3), sin(a) * .46], 1), .034, 7), clean(blob(.060, RP1 * .92, (0, 0, -.47), 2, .05, 4, 2))); m.glow += .08; return item(m)
def hat():
    """a magician's hat, brim up: two bent arrows chase each other round the band"""
    P0, P1, GR = V(.30, .16, .52), V(.47, .27, .74), V(.28, .82, .66); pr = [(0, .50), (.185, .505), (.206, .492), (.200, .40), (.186, .26), (.180, .12), (.184, .085), (.215, .064), (.290, .070), (.338, .098), (.348, .092), (.340, .072), (.290, .035), (.20, .022), (0, .022)]
    m = clean(lathe(pr[::-1], n=36, sharp=60, gloss=.30).paint(lambda v, n: mix(np.broadcast_to(P0, v.shape), P1, smooth(-.4, .9, n[:, 1] + .35 * smooth(.2, .5, v[:, 1]))))); bd = clean(lathe([(.187, .092), (.196, .096), (.199, .200), (.189, .204)], GOLD, 36, sharp=50, gloss=.95).paint(metal(GOLD, .78))); bd.glow += .14; o = [m, bd]
    for i in range(2):                                                                    # arrows
        g = np.linspace(-1.75, .55, 11) + i * pi; rad = lambda y: np.interp(y, [.2, .5], [.186, .208]) + .004; X = []
        for j, x in enumerate(g): hw = .024 if j < 8 else (.062, .032, .001)[j - 8]; X.append([[sin(x) * rad(.34 + k * hw), .345 + k * hw, cos(x) * rad(.34 + k * hw)] for k in (-1, 0, 1)])
        s_ = clean(sheet(A(X), GR, sharp=80, gloss=.4)); s_.glow += .42; o.append(join(s_, Mesh(s_.v, s_.f[:, ::-1], s_.c, uv=s_.uv, gloss=.4, glow=.42)))
    st = clean(both(rings([(starline(15, .52, .03) * k, z) for k, z in ((.058, 0), (.040, .014))], [GOLD, GOLD1], (.020, GOLD1), gloss=.8))); st.glow += .3
    for x, y, z, k, t in ((.27, .56, .05, 1.0, 14), (-.24, .60, .02, .72, -10), (.06, .66, -.02, .55, 5)): o.append(st.copy().scale(k).turn(0, 0, t).move(x, y, z))
    m = join(*o); m.glow += .08; return item(m.turn(0, 0, 7, (0, .1, 0)), 1)
def bee():
    """a fat fluffy bee, .5 long, looking to +Z"""
    Y0, Y1, BK = V(1.0, .70, .10), V(1.0, .84, .30), V(.17, .11, .085); st = lambda v, n: mix(mix(np.broadcast_to(Y0, v.shape), Y1, smooth(-.5, .9, n[:, 1])), BK, np.maximum(smooth(.030, .022, np.abs(v[:, 2] + .015)), np.maximum(smooth(.028, .020, np.abs(v[:, 2] + .110)), smooth(-.185, -.195, v[:, 2])))); b = clean(sdf(model(S.ell((0, .20, -.04), (.140, .135, .185)), (S.ball((0, .215, .145), .108), .05)), 620, .015, color=st)); b.glow += .10; o = [b, clean(pipe([(0, .19, -.215), (0, .185, -.262)], [.016, .003], 6, 3, BK))]
    for s_ in (-1, 1):
        e = A([s_ * .055, .240, .235]); o += [clean(blob((.024, .031, .020), (.07, .05, .06), tuple(e), 2, gloss=1.0)), dot(.0075, (1, 1, 1), (e[0] + .006, e[1] + .013, e[2] + .017), (.15, .3, 1), 6, rise=.2), clean(blob((.020, .013, .008), (1.0, .55, .42), (s_ * .078, .190, .222), 1)), clean(pipe([(s_ * .030, .305, .165), (s_ * .045, .365, .195), (s_ * .070, .385, .235)], [.008, .007, .007], 5, 5, BK)), clean(blob(.016, BK, (s_ * .072, .386, .240), 1, gloss=.5))]
        w = clean(blob((.085, .010, .150), (.86, .94, 1.0), (0, 0, 0), 2, gloss=1.0)); w.leaf += .5; w.glow += .22; w2 = w.copy().scale(.68); o += [w.move(0, 0, -.12).turn(18, 0, 0).turn(0, s_ * -58, s_ * 22).move(s_ * .055, .325, .010), w2.move(0, 0, -.09).turn(10, 0, 0).turn(0, s_ * -30, s_ * 18).move(s_ * .055, .315, -.045)]
    o.append(clean(pipe([(-.020, .178, .248), (0, .170, .252), (.020, .178, .248)], [.004, .005, .004], 5, 4, BK))); m = join(*o); m.v[:, 1] -= m.v[:, 1].min(); return dict(mesh=m, meta=dict(two=1, noao=True, ground=False))
def drum():
    """a red festival drum with golden studs, two sticks lying on it"""
    RD, R2, SK = V(.80, .11, .10), V(.95, .24, .16), V(.97, .90, .74); n = 40; pr = [(.262, 0), (.300, .06), (.330, .16), (.338, .23), (.330, .30), (.300, .40), (.262, .46)]; m = lathe(pr, n=n, sharp=80, gloss=.75).paint(lambda v, nn: mix(np.broadcast_to(RD, v.shape), R2, smooth(-.5, .7, nn[:, 1]))); o = [clean(m)]
    for y, s_ in ((0, -1), (.46, 1)):
        o.append(clean(lathe([(.262, y - s_ * .050), (.291, y - s_ * .046), (.283, y - s_ * .004), (.270, y + s_ * .012), (.10, y + s_ * .018), (0, y + s_ * .018)][::s_ * -1 or 1] if s_ < 0 else [(.291, y - .046), (.283, y - .004), (.270, y + .012), (.10, y + .018), (0, y + .018)], SK, n, sharp=60, gloss=.15)))
        for i in range(18): a = (i + .5) / 18 * 2 * pi; o.append(clean(blob(.0175, GOLD, (cos(a) * .290, y - s_ * .024, sin(a) * .290), 0, gloss=.95)).paint(metal(GOLD, .78)))
    for i in range(3):                                                                    # rings on the side
        a = i / 3 * 2 * pi + .5; g = np.linspace(0, 2 * pi, 15); d = A([cos(a), 0, sin(a)]); t = A([-sin(a), 0, cos(a)]); c = d * .356 + A([0, .20, 0]); o.append(clean(tube(c + np.outer(cos(g), t) * .048 + np.outer(sin(g), [0, 1, 0]) * .048, .012, n=6, caps=False, gloss=.95)).paint(metal(GOLD, .78))); o.append(clean(blob(.026, GOLD, tuple(d * .345 + A([0, .246, 0])), 1, gloss=.95)).paint(metal(GOLD, .78)))
    pw = paw(.26, .010, V(.90, .22, .16), n=(12, 8), gloss=.2).turn(-90, 0, 0).move(0, .474, .0); o.append(pw); m = join(*o); st = [clean(pipe([(-.30, 0, 0), (.0, .004, 0), (.24, 0, 0)], [.015, .021, .019], 7, 6, (.70, .42, .20), (.86, .58, .30), gloss=.4)), clean(blob((.052, .046, .046), (.98, .93, .84), (.27, 0, 0), 2))]; k = join(*st)
    m = join(m.turn(12, 0, 0, (0, .2, 0)), k.copy().turn(0, 35, 14).move(.05, .640, .02), k.turn(0, 145, 14).move(-.05, .665, .06)); m.glow += .08; return item(stand(m, .72))
def milk():
    """a glass bottle of milk with a paw on it"""
    W0, W1, BL = V(.86, .90, .97), V(.995, .99, .975), V(.30, .62, .93); pr = [(0, .012), (.150, .0), (.178, .020), (.184, .060), (.184, .400), (.172, .460), (.128, .535), (.096, .590), (.090, .640), (.090, .660)]; m = clean(lathe(pr, n=32, sharp=70, gloss=.95).paint(lambda v, n: mix(np.broadcast_to(W0, v.shape), W1, smooth(-.8, .7, n[:, 2] * .6 + n[:, 1] * .5 + .3)))); lip = clean(lathe([(.088, .640), (.108, .646), (.112, .668), (.104, .688), (.088, .690)], (.90, .95, .98), 32, sharp=60, gloss=1.0)); cap = clean(lathe([(.106, .672), (.118, .680), (.116, .720), (.104, .742), (.05, .752), (0, .752)], BL, 26, sharp=50, gloss=.7)); cap.v[:, [0, 2]] *= (1 + .03 * cos(np.arctan2(cap.v[:, 2], cap.v[:, 0]) * 13) * (cap.v[:, 1] < .725))[:, None]; cap.nn = None; o = [m, lip, cap]
    lb = clean(lathe([(.1855, .110), (.1885, .114), (.1885, .346), (.1855, .350)], BL, 32, sharp=50, gloss=.4)); o.append(lb); lb2 = clean(lathe([(.1890, .128), (.1896, .130), (.1896, .330), (.1890, .332)], (.985, .97, .92), 32, sharp=50, gloss=.3)); o.append(lb2); pw = paw(.165, .010, V(.93, .33, .30), n=(12, 8), gloss=.4); o.append(wrapon(pw, lambda y: np.zeros_like(y) + .190, .230, back=True))
    for s_ in (0, 1): g = np.linspace(-.28, .28, 5) + (-.85 if s_ == 0 else -.98); z0, z1 = (.375, .455) if s_ == 0 else (.365, .40); hh = clean(sheet(np.stack([np.stack([sin(g) * (np.interp(y, [.40, .46], [.184, .172]) + .003), g * 0 + y, cos(g) * (np.interp(y, [.40, .46], [.184, .172]) + .003)], 1) for y in (z0, z1)], 0), (1, 1, 1), gloss=1.0)); hh.glow += .5; o.append(hh) if s_ == 0 else None
    for x, y, r in ((.235, .030, .030), (.285, .022, .021), (-.235, .024, .024)): o.append(clean(blob((r, r * .8, r), W1, (x, y * .8, .06), 2, gloss=1.0)))
    m = join(*o); m.glow += .10; return item(m, 1)
def honey():
    """a clay pot full to the brim, honey running down its side, a wooden dipper in it"""
    CL, C2, H0, H1 = V(.80, .47, .26), V(.95, .66, .42), V(.93, .50, .04), V(1.0, .74, .16); pr = [(0, 0), (.150, 0), (.185, .020), (.245, .110), (.270, .210), (.258, .310), (.215, .385), (.195, .410), (.205, .430), (.232, .440), (.236, .462), (.215, .474), (.192, .468), (.186, .440)]; prf = lambda y: np.interp(y, [q[1] for q in pr[1:11]], [q[0] for q in pr[1:11]]); m = clean(lathe(pr, n=34, sharp=65, gloss=.35).paint(lambda v, n: mix(np.broadcast_to(CL, v.shape), C2, smooth(-.5, .8, n[:, 1] * .7 + n[:, 2] * .5)))); hs = clean(lathe([(.190, .452), (.12, .462), (0, .466)], H1, 24, sharp=80, gloss=1.0)); o = [m, hs]
    for a, y1, w in ((.25, .16, .040), (.62, .25, .030), (-.18, .28, .030), (-.75, .20, .034), (2.6, .2, .036), (3.6, .27, .03)):
        ys = np.linspace(.475, y1, 9); p = [(sin(a) * (prf(y) + .010), y, cos(a) * (prf(y) + .010)) for y in ys]; p = [(sin(a) * .185, .478, cos(a) * .185), (sin(a) * .222, .484, cos(a) * .222)] + [(sin(a) * .246, .462, cos(a) * .246)] + p[1:]; rs = list(np.linspace(w * .98, w * .70, 9)) + [w * 1.10, w * .95]; o.append(clean(pipe(p, rs, 9, 22, H1, H0, gloss=1.0, sharp=89)))
    rim = clean(tube(np.stack([cos(g_ := np.linspace(0, 2 * pi, 27)) * .200, .474 + .006 * sin(g_ * 5), sin(g_) * .200], 1), .026, H1, 8, caps=False, gloss=1.0, sharp=89)); o.append(rim)
    dp = [clean(pipe([(0, 0, 0), (0, .36, 0)], [.017, .020], 7, 4, (.66, .42, .20), (.86, .62, .34), gloss=.3))] + [clean(lathe([(0, y - .017), (.050 * k, y - .012), (.056 * k, y), (.050 * k, y + .012), (0, y + .017)], (.78, .52, .26), 14, sharp=70, gloss=.4)) for y, k in ((-.02, .8), (.018, 1), (.056, 1), (.094, .82))]
    d = join(*dp).turn(0, 0, -24).move(.045, .455, -.02); o.append(d); m = join(*o); m.glow += .10 + .10 * (m.gloss > .97); return item(m, 1)
# ---------- the winners' stand: three steps of painted wood, its front looks to +Z. From the front: 2 on the left (-X), 1 in the middle, 3 on the right
STEPS = [(0.0, .68, 1.16, .705), (-1.155, .50, 1.15, .655), (1.155, .36, 1.15, .655)]     # middle, height (with the carpet), width, front
STAIN = [(V(.70, .13, .13), V(.90, .27, .23)), (V(.07, .33, .44), V(.14, .50, .60)), (V(.66, .33, .10), V(.88, .54, .22))]; FRAME, RAW = V(.965, .925, .845), V(.70, .50, .32)
def only(m, keep):
    """drops the triangles nobody sees: keep(middle, normal of each triangle) -> mask"""
    a, b, c = (m.v[m.f[:, i]] for i in range(3)); m.f = m.f[keep((a + b + c) / 3, unit(np.cross(b - a, c - a)))]; return m
def painted(w, h, d, at, bevel=.022, tone=1.0, **k):
    """a painted bar: the raw wood shows on its worn edges"""
    m = box(w, h, d, FRAME * tone, bevel, 'wood', at, sharp=24, **k); return m.paint(lambda v, n: mix(np.broadcast_to(FRAME * tone, v.shape), RAW * 1.12, (np.abs(n).max(1) < .93) * (.30 + .55 * smooth(.40, .66, vnoise(v * 5.3 + 7)))))
def planks(x0, x1, y0, y1, z, n, c, g=.011, ry=0, seed=0, rows=2):
    """boards side by side, each in its own tone of the same paint, a groove between them; ry turns the wall round the middle line of the block"""
    q = R(seed); xs, zs, cs = [], [], []
    for i in range(n): a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; t = q.uniform(.88, 1.10); xs += [a, a + g, b - g, b]; zs += [-g, 0, 0, -g]; cs += [.55, t, t, .55]
    ys = np.linspace(y1, y0, rows); P = np.stack([np.stack([A(xs), A(xs) * 0 + y, A(zs) + z], 1) for y in ys]); C = A(cs)[None, :, None] * c * np.linspace(1.04, .84, rows)[:, None, None]; m = sheet(P, np.clip(C, 0, 1), 'wood', 1.0, sharp=30); return m.turn(0, ry, 0)
def stroke(p, w, h, c0, c1, n=2):
    """one chunky stroke of a wooden number: along the line p in the XY plane, w = half its width, raised by h to +Z, its edges cut"""
    p = line(p, n) if n > 2 else A(p, float); T = unit(np.gradient(p, axis=0)); N = np.stack([-T[:, 1], T[:, 0]], 1); X = A([-1, -1, -.70, .70, 1, 1]); Z = A([0, .62, 1, 1, .62, 0]) * h; Q = np.concatenate([p[:, None] + N[:, None] * X[None, :, None] * w, np.zeros((len(p), 6, 1)) + Z[None, :, None]], 2)
    e = lambda q, t: np.concatenate([q[:, :2] + t * w * .16, np.minimum(q[:, 2:], h * .5) * 0], 1); Q = np.concatenate([e(Q[0], -T[0])[None], Q, e(Q[-1], T[-1])[None]]); C = np.stack([c0 * .80, c0, c1, c1, c0, c0 * .80])[None] * np.ones((len(Q), 1, 1)); C[[0, -1]] = c0 * .85; return clean(sheet(Q, C, sharp=38, gloss=.55))
def number(k, h, rise, c0, c1):
    W = .118; s = lambda p, n=2, w=W, z=1.0: stroke(A(p, float) * h, w * h, rise * z, c0, c1, n)
    if k == 1: return [s([(.035, .0), (.035, .985)]), s([(.06, .93), (-.235, .70)], 2, .100, .97), s([(-.215, W), (.285, W)], 2, W, 1.03)]
    if k == 2: return [s([(-.265, .68), (-.20, .83), (-.01, .885), (.19, .82), (.235, .65), (.13, .45), (-.06, .29), (-.26, .13)], 9), s([(-.30, W), (.305, W)], 2, W, 1.03)]
    return [s([(-.255, .775), (-.09, .885), (.12, .865), (.205, .725), (.12, .575), (-.07, .53)], 7), s([(-.07, .535), (.15, .485), (.245, .315), (.15, .15), (-.05, .115), (-.275, .235)], 7, W, 1.03)]
def bunch(at, s=1.0, ry=0, big_=True):
    """flowers at the foot of the stand"""
    q = R(int(at[0] * 10) + 40); n = 9 if big_ else 6; a = np.linspace(-1.45, 1.45, n) + q.normal(size=n) * .12; d = np.stack([sin(a), .55 + .5 * cos(a * 1.3), cos(a) * .75], 1); lv = leaflets(np.zeros((n, 3)) + A([0, .03, 0]) + d * A([.06, .03, .06]), d, A([0, .5, 1.0]) + d * .2, q.uniform(.20, .27, n), .058, (.17, .40, .12), (.50, .72, .28), bend=.10, seed=3, leaf=.9); o = [lv]
    ro = lambda c, nn, r, t: join(round_(c, nn, r, 5, 10, .60, A((.84, .27, .34)) * t, np.minimum(A((1.0, .66, .64)) * t, 1)), round_(c, nn, r * .66, 4, 48, .62, A((.74, .16, .25)) * t, np.minimum(A((.96, .46, .47)) * t, 1), .10, -.09, .6), dot(r * .24, A((.70, .14, .22)) * t, A(c) + unit(A(nn, float)) * r * .22, nn, 5, rise=.8)); da = lambda c, nn, r: join(petals(c, nn, r, 8, 10, .25, (.88, .86, .80), (.99, .985, .96), fold=.05, bend=.06), dot(r * .36, (1.0, .70, .12), A(c) + unit(A(nn, float)) * r * .06, nn, 6, rise=.55))
    if big_: o += [ro((-.075, .150, .10), (-.35, .55, 1), .135, 1.0), ro((.115, .085, .13), (.45, .35, 1), .115, A((1.02, 1.16, 1.0))), da((.070, .225, .055), (.25, .8, .9), .098), petals((-.185, .060, .10), (-.7, .4, 1), .080, 5, 14, .46, (.24, .36, .80), (.56, .70, 1.0), phase=1, fold=.1), dot(.026, (1.0, .88, .42), (-.193, .066, .113), (-.7, .4, 1), 5, rise=.6)]
    else: o += [ro((.015, .105, .08), (.1, .5, 1), .110, A((1.02, 1.16, 1.0))), da((-.105, .055, .10), (-.5, .35, 1), .085)]
    m = join(*o); m.v = m.v * F(s); return m.turn(0, ry, 0).move(*at)
def podium():
    o, late = [], []; q = R(8); o.append(only(painted(3.62, .28, 1.50, (0, -.225, .0), .03, .60, grain='x'), lambda p, n: n[:, 1] > -.5))
    for i, (x, H, w, zf) in enumerate(STEPS):
        c0, c1 = STAIN[i]; zb = -.655; T = H - .016; hem = [.062, .058, .050][i]; front = lambda p, n: (n[:, 2] > -.4) & (n[:, 1] > -.4)
        for s_ in (-1, 1): o.append(only(painted(.105, T - .09, .105, (x + s_ * (w / 2 - .0525), .045, zf - .0525), tone=q.uniform(.96, 1.02), grain='y'), front))
        o.append(only(painted(w - .19, .062 if i == 2 else .078, .07, (x, .045, zf - .045), .018, grain='x'), front)); o.append(planks(x - w / 2 + .10, x + w / 2 - .10, .06, T - .04, zf - .045, 4, c1 * .96, seed=i, rows=3))
        # the walls at the sides: only what stands free
        for s_, y0 in (((-1, .47), (1, .33)) if i == 0 else ((-1 if i == 1 else 1, .05),)):
            o.append(planks(-zf if s_ > 0 else zb, -zb if s_ > 0 else zf, y0, T - .04, 0, 3, c1 * .90, ry=90 * s_, seed=5 + i).move(x + s_ * (w / 2 - .02), 0, 0))
            if i: o.append(only(painted(.105, T - .09, .105, (x + s_ * (w / 2 - .0525), .045, zb + .0525), grain='y'), lambda p, n, s_=s_: (n[:, 0] * s_ > -.4) & (n[:, 1] > -.4)))
        o.append(planks(-x - w / 2, -x + w / 2, .05, T - .04, -zb, 1, c0, ry=180, seed=9))
        o.append(only(painted(w + .036, .058, zf - zb + .085, (x, T - .058, (zf + zb) / 2 + .008), .019, 1.02, grain='x'), lambda p, n: n[:, 1] > -.5))
        # the carpet: a border of gold thread, over the edge, scallops in two colours below a cord
        cw = w / 2 - .055; zz = A([zb + .01, -.22, .24, zf + .012, zf + .044, zf + .054]); yy = A([0, 0, 0, 0, -.010, -.034]) + H; tex = c1 * V(.94, .86, .86)
        def strip(xs, c): P = np.stack([np.stack([A(xs) + x, np.zeros(len(xs)) + y - A([.014 if abs(abs(v) - cw) < 1e-6 else 0 for v in xs]), np.zeros(len(xs)) + z], 1) for z, y in zip(zz, yy)]); return sheet(P, c, 'cloth', 2.4, sharp=60)
        o += [strip([-cw + .052, -.16, .16, cw - .052], tex), strip([-cw, -cw + .010, -cw + .052], GOLD1 * V(.98, .92, .80)), strip([cw - .052, cw - .010, cw], GOLD1 * V(.98, .92, .80))]
        k = 9; e = 2 * cw / k; vs, fs, cs = [], [], []
        for j in range(k):
            b = len(vs); u = np.linspace(0, pi, 5); xs = x - cw + e * (j + .5) - cos(u) * e * .5; ys = T - .034 - sin(u) ** .8 * hem; col = FRAME * 1.01 if j % 2 else c1 * V(.98, .92, .92); vs += [(a, y, zf + .053 + .007 * s2) for a, y, s2 in zip(xs, ys, sin(u))]; cs += [col] * 5; fs += [(b, b + r, b + r + 1) for r in (1, 2, 3)]
        va = Mesh(A(vs), fs, A(cs), 'cloth', A(vs)[:, :2] * 2.4); va.leaf += .3; o.append(va); cd = clean(tube([(x - cw - .004, T - .031, zf + .058), (x + cw + .004, T - .031, zf + .058)], .0125, GOLD, 5, gloss=.9)).paint(metal(GOLD, .78)); cd.glow += .10; late.append(cd)
        # the number, and what stands beside it
        h = [.425, .290, .190][i]; y = [.128, .108, .092][i]; D0, D1 = [(GOLD * .86, GOLD1), (V(.74, .80, .86), V(.97, .985, 1.0)), (V(.86, .74, .58), V(.995, .955, .87))][i]; nb = join(*number(i + 1, h, [.062, .056, .050][i], D0, D1)).move(x, y, zf - .047); nb.glow += .15; late.append(nb)
        if i == 0:
            L = [(sx, k) for sx in (-1, 1) for k in range(6)]; sx = A([s for s, _ in L], float); an = np.radians(-90 + sx * (26 + A([k for _, k in L]) * 21)); P = np.stack([cos(an) * .262, sin(an) * .225 + y + .212, an * 0 + zf - .036], 1); Tn = np.stack([-sin(an) * sx, cos(an) * sx, an * 0], 1); Q = np.stack([cos(an), sin(an), an * 0], 1)
            for j, d in enumerate((.75, -.65)): lf = leaflets(P, Tn + Q * d, np.zeros((12, 3)) + A([0, 0, 1]), .100, .027, GOLD * .84, GOLD1, fold=.25, bend=.16, leaf=0, seed=j); lf.gloss += .9; lf.glow += .12; late.append(clean(lf))
        else:
            for s_ in (-1, 1): r = .145 if i == 1 else .120; late.append(join(*[dot(a_ * r * 1.05, D1 * .97, (x + s_ * .295 + px * r, y + h * .5 + py * r, zf - .043), (0, 0, 1), 6 if n_ == 0 else 5, rise=.32) for n_, ((px, py), a_, _, _) in enumerate(PAD)]))
    # places where the paint has come off
    for x, y, z, r, nn in ((-.545, .115, .706, .030, 2), (.560, .420, .706, .021, 2), (-1.66, .27, .656, .026, 2), (1.70, .135, .656, .030, 2), (-.30, .092, .702, .022, 2), (1.28, .078, .652, .018, 2), (-.93, .1, .652, .02, 2)): a = np.arange(6) / 6 * 2 * pi; k = q.uniform(.55, 1.25, 6); late.append(Mesh(np.stack([x + cos(a) * r * k * .8, y + sin(a) * r * k * 1.3, a * 0 + z], 1), [(0, j, j + 1) for j in range(1, 5)], RAW * q.uniform(.92, 1.1), 'wood', np.stack([cos(a) * r, sin(a) * r], 1)))
    # two poles with a flag, brass on top
    for s_, cc in ((-1, STAIN[0][1]), (1, STAIN[0][1])):
        x = s_ * 1.60; po = lathe([(.040, .0), (.036, 1.0), (.031, 2.36)], FRAME, 8, 'wood', sharp=80); o.append(po.move(x, .0, -.60)); bl = clean(lathe([(.031, 2.35), (.062, 2.372), (.034, 2.40), (.072, 2.46), (.050, 2.522), (0, 2.545)], GOLD, 8, sharp=80, gloss=.95)).paint(metal(GOLD, .76)); bl.glow += .13; late.append(bl.move(x, 0, -.60))
        t = np.linspace(0, 1, 6); P, C = [], []
        for v_ in (0, .5, 1.0): lx = .70 * t * (1 - .20 * (v_ == .5) * (t > .99)); wv = .055 * sin(t * 6.0 + v_ * .8) * smooth(0, .3, t); P.append(np.stack([x - s_ * (.03 + lx), 2.31 - .38 * v_ - .05 * t + .03 * t * (v_ == 1), -.60 + wv], 1)); C.append(np.clip(cc[None] * (1.0 + 1.6 * wv)[:, None], 0, 1))
        f = sheet(np.stack(P), np.stack(C), 'cloth', 2.4, flip=s_ > 0, sharp=80); f.leaf += .5; f.glow += .05
        pw = join(*[dot(a_ * .24, FRAME, (x - s_ * .315 + px * .24, 2.095 + py * .24, -.60 + .055 * sin((.285 + (px * .24) * -s_) / .70 * 6.0 + .4) + .012), (0, 0, 1), 9 if n_ == 0 else 6, rise=.10) for n_, ((px, py), a_, _, _) in enumerate(PAD)]); fl = join(f, pw); fl.swayby(lambda v, x=x: .16 * np.clip(np.abs(v[:, 0] - x) / .7, 0, 1) ** 1.5); late.append(fl)
    fw = [bunch((-1.74, -.0, .70), 1.12, -14), bunch((1.74, -.0, .70), 1.12, 14), bunch((-.60, .035, .735), 1.0, -6, False), bunch((.60, .035, .735), 1.0, 6, False)]
    m = bake_ao(join(*o, *fw), 40, 1.6, True, .06); return dict(mesh=join(m, *late), meta=dict(noao=True, nolod=1))
PROPS = dict(snack_pig=apple, snack_shiba=bonecookie, snack_corgi=drumstick, snack_cat=fish, snack_bunny=carrot_, snack_lamb=clover, snack_capybara=yuzu_, snack_redpanda=bamboo, big=big, box=giftbox, chili=chili, mudball=mudball, soap=soap, pumpkin=pumpkin, grow=grow, nap=nap, chick=chick_, chick2=lambda: chick_(True),
    spring=spring, ghost=ghost, lasso=lasso, hat=hat, bee=bee, drum=drum, milk=milk, honey=honey, coil=lambda: item(coil(), h=.24), rope=rope, loop=loop,
    cup1=lambda: cup(0), cup2=lambda: cup(1), cup3=lambda: cup(2), star=goldstar, crown=crown, heart=heart, podium=podium,
    strawhat=strawhat, santa=santa, party=party, wreath=wreath, yuzu=yuzuhat, crownhat=crownhat, bow=bow, scarf=scarf, bell=bell, bandana=bandana, shades=shades, pack=pack, cape=cape,
    bit_wood=bit_wood, bit_stone=bit_stone, bit_straw=bit_straw, bit_leaf=bit_leaf, bit_clay=bit_clay, bit_snow=bit_snow, bit_cloth=bit_cloth, bit_shell=bit_shell, feather=feather, petal=petal)
