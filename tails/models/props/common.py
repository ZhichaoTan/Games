"""Small things that every world shares: snacks, the surprise box, items of the race, prizes, things to wear, bits that fly about."""
from propkit import *
R = np.random.default_rng; sin, cos, pi = np.sin, np.cos, np.pi; A = np.array
GOLD, GOLD1, GOLD0 = V(.99, .69, .21), V(1.0, .85, .46), V(.68, .36, .08); CORAL = (.91, .30, .25); CREAM = (.96, .92, .84); LEAF0, LEAF1 = (.20, .42, .10), (.56, .76, .24); STEM = (.42, .30, .18)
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
    q = R(seed); B, D = A(B, float), unit(A(D, float)); n = len(B); S_ = unit(np.cross(D, A(U, float) + 1e-6)); N = np.cross(S_, D); L = (np.zeros(n) + L)[:, None]; W = (np.zeros(n) + W)[:, None]; m = B + D * L * mid + N * bend * L; v = np.stack([B, m + S_ * W + N * W * fold, m, m - S_ * W + N * W * fold, B + D * L], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 5; f = np.concatenate([i + A(t) for t in ((0, 2, 1), (2, 4, 1), (0, 3, 2), (2, 3, 4))]); c0, c1 = np.zeros((n, 3)) + A(c0), np.zeros((n, 3)) + A(c1); k = q.uniform(.93, 1.07, (n, 1)); c = np.stack([c0, c0 * .4 + c1 * .6, (c0 + c1) / 2 * 1.10, (c0 * .4 + c1 * .6) * .94, c1], 1) * k[:, None]; return Mesh(v, f, np.clip(c, 0, 1).reshape(-1, 3), leaf=leaf, sharp=60)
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
    n = 40; o = starline(n, .53, .034); GO, ED = V(1.0, .70, .22), V(.84, .47, .14); IC = V(.995, .975, .945)
    if far: o = starline(20, .53, .018); m = join(rings([(o, 0), (inset(o, .035), .10), (inset(o, .10), .135)], [ED, IC, IC], gloss=.3), rings([(inset(o, .10), .13)], [GO], (.14, (1, .80, .34)), gloss=.4)); m = clean(m); m.glow += .22; return both(m)
    body = crumb(rings([(o, 0), (inset(o, .012), .064), (inset(o, .040), .100)], [ED * .94, ED, mix(GO, ED, np.array(.5))], gloss=.12), 3.0, 'plaster'); fld = clean(rings([(inset(o, .090), .098), (inset(o, .090) * .62, .124)], [mix(GO, ED, np.array(.35)), GO], (.136, (1.0, .80, .34)), gloss=.65)); fld.glow += .12; w = A([1.0, .50] * (n // 2))[:, None]; A0, A1, A2, A3 = (inset(o, d) for d in (.026, .048, .078, .100)); mid = (A1 + A2) / 2
    ice = clean(rings([(A0, .090), (mid + (A1 - mid) * w * 1.4, .104 + .042 * w), (mid + (A2 - mid) * w * 1.4, .108 + .040 * w), (A3, .100)], [IC * .92, IC, IC, IC * V(.98, .94, .90)], gloss=.45, sharp=89)); q = R(8); spr = []
    m = both(bake_ao(join(body, fld, ice), 40, 1.0, False))
    for i in range(9): a = i * 2.39996 + .5; r = .05 + .17 * np.sqrt(i / 9); c = [(.95, .33, .38), (.99, .98, .95), (.30, .76, .72), (.99, .50, .62)][i % 4]; spr.append(clean(blob((.026, .0125, .0125), c, n=0, gloss=.4)).turn(0, 0, q.uniform(0, 180)).move(cos(a) * r, sin(a) * r, .136))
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
    return sheet(np.stack(rows, 1), np.stack([np.zeros((n, 3)) + x for x in cs], 1), flip=False, **k)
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
    for ry in (0, 90): p = [(x, y + a / 2 + (.004 if ry else 0), 0) for x, y in pth]; q = clean(sheet(A([[(x, y, -w), (x, y, w)] for x, y, _ in p]), mix(RIB0, RIB1, np.array(.75))) if far else band(p, (0, 0, 1), w, RIB0, RIB1, .010, edge=.02, gloss=.40, n=3)); q.glow += .12; o.append(q.turn(0, ry, 0))
    if far:
        for ry in (8, 98, 188, 278): q = clean(blob((.19, .13, .13), mix(RIB0, RIB1, np.array(.7)), (.22, a + .15, 0), 0)); q.glow += .1; o.append(q.turn(0, ry, 0))
        return join(*o)
    for ry in (0, 90, 180, 270): g = paw(.37, .034, n=(9, 6)); g.glow += .25; o.append(g.move(0, a * .47, a / 2 + .020).turn(0, ry, 0))
    B = [bowloop(L, H, .150, n=8).turn(0, 0, t).move(.02, a + .055, 0).turn(0, ry, 0) for ry, L, H, t in ((8, .43, .29, 12), (188, .43, .29, 12), (98, .36, .32, 27), (278, .36, .32, 27))] + [clean(lathe([(.03, a + .01), (.085, a + .05), (.078, a + .115), (0, a + .135)], RIB1, 8, gloss=.4, sharp=80))]
    for ry in (52, 222): B.append(clean(band([(0, a + .05, 0), (.17, a + .060, 0), (.33, a + .035, 0), (.45, a - .06, 0)], (0, 0, 1), [.035, .080, .10, .115], RIB0, RIB1, .02, gloss=.4)).turn(0, ry, 0))
    B = join(*B); B.glow += .12; return join(*o, B)
def giftbox(): return dict(mesh=box_(), far=box_(True), meta=dict(two=1, **AIR))
PROPS = dict(snack_pig=apple, snack_shiba=bonecookie, snack_corgi=drumstick, snack_cat=fish, snack_bunny=carrot_, snack_lamb=clover, snack_capybara=yuzu_, snack_redpanda=bamboo, big=big, box=giftbox)
