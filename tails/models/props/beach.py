"""Sunny beach: coconut palms, umbrellas, driftwood, surfboards, striped huts, a lighthouse, a sailing boat, shells."""
from propkit import *
R = np.random.default_rng; sin, cos, pi, A = np.sin, np.cos, np.pi, np.array
DRIFT = (.77, .71, .62); DRIFT2 = (.60, .53, .46); PLANK = (.80, .62, .43); DARKW = (.46, .34, .24); ROPE = (.88, .76, .54); CREAM = (.94, .91, .84); CORAL = (.90, .31, .25); TURQ = (.14, .60, .63); NAVY = (.15, .27, .47); SUN = (.98, .77, .26); MINT = (.58, .82, .73); PINK = (.98, .62, .64); SKYB = (.52, .74, .88); SAND = (.90, .73, .46); STEEL = (.70, .73, .76)
# ---------- helpers
def unit(a): a = np.asarray(a, float); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def tone(c, k): return tuple(np.clip(A(c, float) * k, 0, .95))
def line(pts, n=12):
    """a smooth line of n points through pts"""
    p = A(pts, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 1, n); i = np.minimum(t.astype(int), len(p) - 2); u = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (-a + 3 * b - 3 * c + d) * u ** 3)
def gridn(P):
    """normals of a grid of points: (down the rows) x (across the columns); a grid that closes to a ring has no seam"""
    w = P.shape[1] > 3 and np.allclose(P[:, 0], P[:, -1], atol=1e-5); Q = np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1) if w else P; N = np.cross(np.gradient(Q, axis=0), np.gradient(Q, axis=1)); N = N[:, 1:-1] if w else N; l = np.linalg.norm(N, axis=2).max(1); N = unit(N)
    for r in np.where(l < 1e-7)[0]: N[r] = unit(N[r + 1 if r == 0 else r - 1].mean(0))                                       # a row drawn together to one point
    return N
def fine(m, k=2.3): m.uv = m.uv * k; return m
def _uv(P): L = lambda q: np.concatenate([[0], np.cumsum(q)]); U, W = L(np.linalg.norm(P[1:] - P[:-1], axis=2).mean(1)), L(np.linalg.norm(P[:, 1:] - P[:, :-1], axis=2).mean(0)); return np.stack(np.meshgrid(W, U), 2)
def sheet(P, c=(.8, .8, .8), mat='plain', nn=None, **k):
    """a surface through rows x columns of points; its front looks along (down the rows) x (across the columns). nn='flat': edges stay sharp"""
    P = A(P, float); m, n = P.shape[:2]; i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).reshape(-1); f = np.concatenate([np.stack([i, i + n, i + n + 1], 1), np.stack([i, i + n + 1, i + 1], 1)]); p = P.reshape(-1, 3); f = f[np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-8]
    N = None if isinstance(nn, str) else (gridn(P) if nn is None else np.broadcast_to(nn, P.shape)).reshape(-1, 3); c = np.asarray(c, F); return Mesh(p, f, c.reshape(-1, 3) if c.ndim > 1 else c, mat, _uv(P).reshape(-1, 2) * (2.3 if mat == 'cloth' else 1), N, sharp=k.pop('sharp', 30), **k)
def tiles(P, C, mat='plain', nn=None, **k):
    """like sheet, but every field between the points has its own flat colour C[row, column]: stripes and painted patterns with sharp edges"""
    P = A(P, float); m, n = P.shape[:2]; C = np.broadcast_to(A(C, float), (m - 1, n - 1, 3)); N = gridn(P) if nn is None else np.broadcast_to(nn, P.shape); T = _uv(P); q = lambda x: np.stack([x[:-1, :-1], x[1:, :-1], x[1:, 1:], x[:-1, 1:]], 2).reshape(-1, x.shape[2]); p = q(P); i = np.arange(len(p) // 4)[:, None] * 4; f = np.concatenate([i + A((0, 1, 2)), i + A((0, 2, 3))]); f = f[np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-8]
    return Mesh(p, f, np.repeat(C.reshape(-1, 3), 4, 0), mat, q(T) * (2.3 if mat == 'cloth' else 1), q(N), **k)
def rows_(cols, n): return A([cols[i % len(cols)] for i in range(n)], float)
def bands(prof, cols, n=16, mat='plain', **k):
    """turned on a wheel like lathe, with one flat colour for every step of the outline"""
    p = A(prof, float); a = np.linspace(0, 2 * pi, n + 1); return tiles(np.stack([cos(a) * p[:, :1], np.repeat(p[:, 1:2], n + 1, 1), sin(a) * p[:, :1]], 2), rows_(cols, len(p) - 1)[:, None], mat, **k)
def beam(a, b, w, h, c=PLANK, mat='wood', bevel=.012, **k):
    """a straight timber from a to b, w wide, h thick"""
    a, b = V(*a), V(*b); d = b - a; T = S.frame(d); m = box(w, float(ln(d)), h, c, bevel, mat, grain='y', **k); m.v = (m.v @ np.stack([T[:, 0], T[:, 2], np.cross(T[:, 0], T[:, 2])], 1).T + a).astype(F); return m
def rope(pts, r=.028, n=0, c=ROPE, k=5): return tube(line(pts, n) if n else pts, r, c, k, 'cloth')
def wound(r, y, k=3, t=.06, c=ROPE, n=9):
    """a rope wound k times around a post of radius r, from y upwards"""
    p = [(r * .9, y)]
    for i in range(k): p += [(r + t * .62, y + t * (i + .5)), (r + t * .05, y + t * (i + 1))]
    return lathe(p, c, n, 'cloth', sharp=80)
def ring(ra, r, cols, seg=2, k=7, **a):
    """a ring that looks to -Z and +Z (life buoy); cols = the colours one after the other around it"""
    m = len(cols) * seg; t = np.linspace(0, 2 * pi, m + 1)[:, None]; b = np.linspace(0, 2 * pi, k + 1); q = ra + r * cos(b); N = np.stack([cos(b) * cos(t), cos(b) * sin(t), sin(b) + 0 * t], 2); return tiles(np.stack([q * cos(t), q * sin(t), r * sin(b) + 0 * t], 2), np.repeat(rows_(cols, len(cols)), seg, 0)[:, None], nn=N, **a)
def ball(r, panels, n=2, lat=8, cap=CREAM, seam=.016, **k):
    """a beach ball around 0: one colour for each panel (n fields wide), a round cap at both ends"""
    m = len(panels) * n; j = np.arange(m, -1, -1); th = j / m * 2 * pi; ph = np.concatenate([[1e-4, .24], np.linspace(.24, pi - .24, lat)[1:-1], [pi - .24, pi - 1e-4]])[:, None]; N = np.stack([sin(ph) * cos(th), cos(ph) + 0 * th, sin(ph) * sin(th)], 2); C = np.repeat(A(panels, float)[::-1], n, 0)[None].repeat(len(ph) - 1, 0); C[0] = C[-1] = cap; return tiles(N * r * (1 - seam * (j % n == 0) * np.minimum(1, sin(ph) * 1.4))[:, :, None], C, nn=N, **k)
def lay(m, at, n, spin=0):
    """lays a flat shape (made on y = 0) onto a surface that looks along n"""
    m.solid(); m.turn(0, spin, 0); f = S.frame(n); M = np.stack([f[:, 0], f[:, 2], -f[:, 1]], 1); m.v = (m.v @ M.T + V(*at)).astype(F); m.nn = (m.nn @ M.T).astype(F); return m
def star(r=.2, c=(.93, .42, .20), c2=(.99, .72, .42), h=.30, turn=.10):
    """a starfish on y = 0"""
    n = 20; a = np.arange(n) / n * 2 * pi; s = (.5 + .5 * cos(a * 5)) ** 1.5; v = [(0, h * r, 0)]; C = [c2]; f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for k, (t, y) in enumerate(((.40, .86), (.78, .52), (1.0, -.02))):
        q = r * t * (.36 + .64 * s); b = a + turn * s * t; v += list(np.stack([cos(b) * q, y * h * r * (.55 + .45 * s), sin(b) * q], 1)); C += [mix(A(c, float), A(c2), np.float64(x > .9) * (.9 - .25 * k)) for x in s]
        if k: f += [z for i in range(n) for p, u, w, d in [(1 + (k - 1) * n + i, 1 + (k - 1) * n + (i + 1) % n, 1 + k * n + i, 1 + k * n + (i + 1) % n)] for z in ((p, u, d), (p, d, w))]
    return Mesh(v, f, np.clip(A(C), 0, 1), sharp=80)
def scallop(r=.14, c=(.98, .84, .76), c2=(.92, .52, .44), ribs=6):
    """a fan shell lying on y = 0, round side up, opening towards -z"""
    n = ribs * 2 + 1; th = np.linspace(1.22, -1.22, n); k = np.arange(n) % 2; P, C = [], []
    for t, y, b in ((.10, .20, .1), (.45, .42, .5), (.80, .30, .25), (1.0, .0, .8)): q = r * t * (1 + .05 * k * t); P.append(np.stack([sin(th) * q, r * (y + .055 * k * t) * (1 - .30 * (th / 1.22) ** 2), .45 * r - cos(th) * q], 1)); C.append(mix(np.broadcast_to(A(c, float), (n, 3)), A(c2), np.clip(b * (1.15 - .75 * k), 0, 1)))
    return join(sheet(P, np.clip(C, 0, 1), sharp=80), box(r * .5, r * .16, r * .16, c, 0, at=(0, r * .05, .44 * r)))
def whelk(L=.3, c=(.95, .80, .64), c2=(.80, .50, .38)):
    """a pointed snail shell lying on its side"""
    m = bands([(.0, 0), (.20, .05), (.31, .16), (.30, .27), (.22, .32), (.25, .38), (.23, .45), (.16, .49), (.18, .54), (.15, .60), (.09, .64), (.10, .69), (.05, .80), (0, .92)], [c2, c, c, c2, c, c, c2, c, c, c2, c, c2, c], 7); return m.scale(L).turn(90, 0, 0).move(0, .26 * L, -.4 * L)
def nut(r, c=(.47, .32, .20), n=1, seed=0): return blob((r, r * 1.08, r), c, (0, 0, 0), n, .05, 3, seed, mat='straw').vary(.14, 4, seed)
def pebble(rx, ry, rz, c, seed=0, n=12): m = lathe([(sin(a), -cos(a)) for a in np.linspace(.02, pi - .02, 7)], c, n, 'stone', sharp=85).scale(rx, ry, rz).rough(min(rx, rz) * .07, 1.8 / rx, seed); return boxuv(m.vary(.07, 3, seed))
def blades(n, h, c0, c1, seed=0, w=.032, arch=.5, seg=3, base=.10, sway=.6):
    """a clump of long narrow leaves that bend outwards"""
    q = R(seed); az = q.uniform(0, 6.28, n)[:, None]; l = h * q.uniform(.55, 1.05, n)[:, None]; k = arch * q.uniform(.4, 1.3, n)[:, None]; t = np.linspace(0, 1, seg + 1)[None]; r0 = base * np.sqrt(q.uniform(0, 1, n))[:, None]; r = r0 + k * l * t ** 1.8; y = l * t * (1 - .30 * k * t ** 2) - .03; d = np.stack([cos(az), 0 * az, sin(az)], 2); s = np.stack([-sin(az + .5), 0 * az, cos(az + .5)], 2); p = d * r[:, :, None] + V(0, 1, 0) * y[:, :, None]; ww = (w * (1 - t ** 1.6) + .002)[:, :, None]
    v = np.stack([p - s * ww, p + s * ww], 2).reshape(-1, 3); m = 2 * (seg + 1); i = np.arange(n)[:, None] * m; f = np.concatenate([i + A(x) for j in range(seg) for x in ((2 * j, 2 * j + 1, 2 * j + 3), (2 * j, 2 * j + 3, 2 * j + 2))]); f = f[f[:, 0] >= 0]; tt = np.repeat(np.tile(t[0], n), 2); c = mix(np.broadcast_to(A(c0, float), (len(v), 3)), A(c1), tt) * np.repeat(q.uniform(.85, 1.12, n), m)[:, None]
    o = Mesh(v, f, np.clip(c, 0, 1), nn=unit(np.repeat(d * .5, seg + 1, 1).reshape(-1, 3).repeat(2, 0) + A((0, 1, 0))), leaf=1); o.sway = (sway * tt ** 1.5).astype(F); o.ao = (.55 + .45 * smooth(0, .5, tt)).astype(F); return o
def bloom(r, c, core=(.99, .83, .34)):
    """a hibiscus flower that looks up: five broad petals, a long yellow middle"""
    v, f, C = [], [], []
    for i in range(5): a = i / 5 * 2 * pi; d = A((cos(a), 0, sin(a))); p = A((-sin(a), 0, cos(a))); Y = A((0, 1., 0)); k = len(v); v += [d * r * .06, d * r * .60 + p * r * .45 + Y * r * .26, d * r * .56 + Y * r * .13, d * r * .62 - p * r * .40 + Y * r * .20, d * r * 1.02 + p * r * .20 + Y * r * .20, d * r * 1.0 - p * r * .20 + Y * r * .17]; f += [(k, k + 1, k + 2), (k, k + 2, k + 3), (k + 2, k + 1, k + 4), (k + 2, k + 4, k + 5), (k + 2, k + 5, k + 3)]; C += [tone(c, .42), c, tone(c, .82), c, tone(c, 1.12), tone(c, 1.08)]
    return join(Mesh(v, f, A(C), nn=np.tile(V(0, 1, 0), (len(v), 1)), leaf=.8), tube([[0, r * .05, 0], [r * .12, r * .62, 0]], [r * .05, r * .04], core, 4), blob(r * .11, core, (r * .13, r * .66, 0), 0))
def board(L=1.6, W=.5, c=CREAM, c2=CORAL, kind=0, T=.055, nr=9):
    """a surfboard standing on its tail at y = 0, its deck to -Z. kind 0: painted nose and tail, 1: stripe down the middle, 2: slanting bands"""
    t = np.sort(np.concatenate([np.linspace(0, 1, nr), [.20, .74] if kind == 0 else []])); u = A((-1, -.62, -.16, .16, .62, 1)); w = np.where(t > .45, np.maximum(0, 1 - np.maximum(0, (t - .45) / .55) ** 2.3) ** .62, 1 - .50 * np.maximum(0, (.45 - t) / .45) ** 2.4); w[-1] = .03; x = u * (W / 2 * w)[:, None]; z = T * np.sqrt(np.clip(1 - u ** 4, 0, 1)) * (.35 + .65 * w)[:, None]; rk = .10 * L * np.maximum(0, t - .55)[:, None] ** 2 * 2.2; y = np.repeat(t[:, None] * L, 6, 1); tm, um = (t[1:] + t[:-1])[:, None] / 2, (u[1:] + u[:-1]) / 2
    k = ((tm < .20) | (tm > .74)) + 0 * um if kind == 0 else (np.abs(um) < .2) + 0 * tm if kind == 1 else ((np.floor(tm * 9) % 3) < 1) + 0 * um; C = np.where(k[:, :, None] > .5, A(c2), A(c)); C = np.where((np.abs(um) < .2)[None, :, None] & (kind == 0), C * .86, C)
    return join(tiles(np.stack([x, y, -z + rk], 2), C, gloss=.55), tiles(np.stack([x, y, z * .6 + rk], 2)[:, ::-1], tone(c, .93), gloss=.35))
def valance(w, n, h, cols, seg=4):
    """a row of round flaps that hang down from y = 0, from -w/2 to w/2, front to -Z"""
    o = []
    for i in range(n): u = np.linspace(0, 1, seg + 1); x = -w / 2 + w * (i + u) / n; b = -h * (.50 + .50 * sin(pi * u) ** .7); o.append(sheet([np.stack([x, b, b * 0 - .015], 1), np.stack([x, b * 0, b * 0], 1)], cols[i % len(cols)], 'cloth', leaf=.2))
    return join(*o)
def boards(w, h, n, cols, t=.045, b=.02, seed=0, mat='plaster'):
    """upright boards side by side from -w/2 to w/2, standing on y = 0, front to -Z. h = height, or a function of x"""
    q = R(seed); hf = h if callable(h) else (lambda x: x * 0 + h); d = w / n; o = []
    for i in range(n): x = -w / 2 + d * i + A((0, b, d - b, d)); z = A((0, -t, -t, 0)); o.append(sheet([np.stack([x, x * 0, z], 1), np.stack([x, hf(x), z], 1)], tone(cols[i % len(cols)], q.uniform(.95, 1.04)), mat, nn='flat'))
    return join(*o)
def flags(P, cols, w=.44, h=.50, sway=.5):
    """pointed flags on a line of points: one single triangle each (needs meta two)"""
    o = []
    for i in range(len(P) - 1): a = A(P[i], float); b = A(P[i + 1], float); m = (a + b) / 2; d = unit(b - a) * w / 2; o.append(Mesh([m - d, m + d, m + (0, -h, -.03)], [(0, 1, 2)], cols[i % len(cols)], 'cloth', [(0, 0), (w * 2.8, 0), (w * 1.4, h * 2.8)], nn=[(0, .15, -1)] * 3, leaf=.3).swayby(lambda v, y=m[1]: np.clip((y - v[:, 1]) / h, 0, 1) * sway))
    return join(*o)
# ---------- palms
def frond(B, az, el, L, W, droop, c0, c1, C, seg=6, fold=.55, sw=.35, more=.55, side=0):
    """one palm leaf: a strip along an arc with the leaf picture on it; its two halves hang down from the rib. az = the way it points, el = how steep it starts, C = the middle of the crown"""
    t = np.linspace(0, 1, seg + 1); e = el - droop * t ** 1.3; em = (e[1:] + e[:-1]) / 2; h = L / seg; r = np.concatenate([[0], np.cumsum(cos(em))])[:, None] * h; y = np.concatenate([[0], np.cumsum(sin(em))])[:, None] * h; d, s, Y = A((sin(az), 0, cos(az))), A((cos(az), 0, -sin(az))), A((0, 1., 0))
    rib = A(B, float) + d * r + Y * y + s * side * L * (t ** 2)[:, None]; up = Y * cos(e)[:, None] - d * sin(e)[:, None]; w = (W / 2 * (.42 + .58 * sin(pi * (.14 + .74 * t)) ** .8) * (1 - .72 * smooth(.68, 1, t)))[:, None]; a = (fold * (.45 + .95 * t))[:, None]; P = np.stack([rib + s * w * cos(a) - up * w * sin(a), rib + up * .015, rib - s * w * cos(a) - up * w * sin(a)], 1); c = mix(np.broadcast_to(A(c0, float), (seg + 1, 3)), A(c1), t)[:, None] * A((1.0, .92, 1.05))[None, :, None]
    m = sheet(P, np.clip(c, 0, 1), nn=unit(up[:, None] * .9 + unit(P - A(C)) * .5), leaf=1); m.uv = np.stack([np.tile((0, .5, 1), seg + 1), np.repeat(t, 3)], 1).astype(F); m.cell[:] = 7; m.sway = np.repeat(sw + more * t ** 1.4, 3).astype(F); m.ao = np.repeat(.50 + .50 * smooth(0, .55, t), 3).astype(F); return m
def stem(path, r0, r1, rows=18, n=9, bole=1.7, c0=(.68, .60, .50), c1=(.44, .36, .29), sw=.35, seed=0):
    """the trunk of a palm: rings where old leaves sat, thick at the foot"""
    p = line(path, rows); t = np.linspace(0, 1, rows); L = np.concatenate([[0], np.cumsum(np.linalg.norm(p[1:] - p[:-1], axis=1))]); k = np.arange(rows) % 2; m = tube(p, (r0 + (r1 - r0) * t) * (1 + (bole - 1) * np.exp(-L / .42)) * np.where(k, .92, 1.07), c0, n, 'bark', caps=False); m.c = np.where(np.repeat(k, n + 1)[:, None] == 1, A(c1), A(c0)).astype(F); m.vary(.12, 1.6, seed); return m.swayby(lambda v: sw * np.clip(v[:, 1] / p[-1][1], 0, 1) ** 1.8), p[-1]
def crownof(top, L, W, seed, n=(5, 7, 6, 2), seg=6, sw=.35, nuts=5):
    q = R(seed); o = []; top = A(top, float); C = top + (0, -.55, 0); a0 = q.uniform(0, 6.28); T = ((n[0], 1.12, 1.15, .80, .16, (.44, .58, .18), (.82, .90, .42)), (n[1], .58, 1.55, 1.0, .05, (.33, .50, .15), (.70, .82, .32)), (n[2], .04, 1.25, .92, -.06, (.28, .42, .14), (.62, .68, .27)), (n[3], -.75, .75, .62, -.12, (.54, .41, .24), (.78, .64, .40)))
    for j, (k, el, dr, lf, dy, c0, c1) in enumerate(T):
        for i in range(k): az = a0 + j * .45 + i / k * 2 * pi + q.uniform(-.22, .22); kk = q.uniform(.88, 1.10); o.append(frond(top + A((sin(az), 0, cos(az))) * .07 + (0, dy, 0), az, el + q.uniform(-.14, .14), L * lf * q.uniform(.90, 1.10), W * q.uniform(.92, 1.08), dr * q.uniform(.88, 1.14), tone(c0, kk), tone(c1, kk), C, seg, sw=sw, side=q.uniform(-.10, .10)))
    if nuts: o.append(lathe([(.12, -.44), (.19, -.16), (.20, .04), (.12, .22), (0, .26)], (.62, .47, .30), 8, 'straw', sway=sw).move(*top)); o += [nut(.15, [(.56, .53, .22), (.62, .46, .27), (.47, .51, .20)][i % 3], 1, i).move(*(top + (cos(i / nuts * 6.28 + a0) * .22, -.24 - .07 * (i % 2), sin(i / nuts * 6.28 + a0) * .22))).set(sway=sw) for i in range(nuts)]
    return join(*o)
def palm(seed, stems, r=(.19, .125), L=3.1, W=1.45, n=(5, 8, 6, 2)):
    """stems = one line of points for each trunk"""
    def f():
        o, g = [], []
        for i, p in enumerate(stems): k = 1 - .16 * i; t, top = stem(p, r[0] * k, r[1] * k, int(len(p) and 6 + 2.1 * p[-1][1]), 8 if i else 9, seed=seed + i); o += [t, crownof(top, L * k, W * k, seed + i * 7, n if not i else (4, 6, 5, 1), nuts=5 - 2 * i)]; g += [tube(line(p, 5), [r[0] * k * 1.5, r[0] * k, r[1] * k * 1.1, r[1] * k, r[1] * k], (.58, .50, .41), 5, 'bark', caps=False).swayby(lambda v, y=top[1]: .35 * np.clip(v[:, 1] / y, 0, 1) ** 1.8), crownof(top, L * k, W * k * 1.45, seed + i * 7, (3, 5, 4, 0), 3, nuts=0)]
        return dict(mesh=join(*o), far=join(*g), meta=dict(leafy=1, two=1, aofar=2.4))
    return f
def youngpalm(seed=5):
    def f():
        q = R(seed); mk = lambda n, seg, w: join(*[frond((0, .02, 0), i / n * 6.283 * 2.62, q.uniform(.75, 1.35), q.uniform(1.5, 2.1), w, q.uniform(.9, 1.35), tone((.34, .50, .16), k), tone((.72, .84, .34), k), (0, -.2, 0), seg, sw=.03, more=.6, side=q.uniform(-.1, .1)) for i in range(n) for k in [q.uniform(.88, 1.1)]]); return dict(mesh=join(mk(11, 5, .95), lathe([(.17, -.05), (.14, .12), (.06, .26), (0, .28)], (.60, .46, .30), 7, 'straw')), far=mk(6, 3, 1.35), meta=dict(leafy=1, two=1))
    return f
# ---------- what lies in the way
def barnacles(m, n, seed, keep, r=(.028, .055)):
    q = R(seed); m.solid(); i = np.where(keep(m.v, m.nn))[0]; o = []
    for j in q.choice(i, min(n, len(i)), replace=False): a = q.uniform(*r); o.append(lay(lathe([(a, -.01), (a * .62, a * .85), (a * .40, a * .80), (0, a * .35)], (.92, .89, .82), 6, sharp=60).paint(lambda v, nn, a=a: np.where((v[:, 1:2] < a * .6) & (np.hypot(v[:, 0], v[:, 2])[:, None] < a * .45), V(.40, .36, .34), V(.93, .90, .84))), m.v[j], m.nn[j]))
    return join(*o)
def rock0():
    """sea-worn coral rock: full of holes, with a red coral growing on it"""
    M = S.Model('r'); [M.add(S.ell(c, r), 'b', .10) for c, r in (((0, .26, 0), (.60, .34, .52)), ((-.24, .48, .04), (.34, .32, .34)), ((.30, .40, -.04), (.28, .26, .34)), ((-.02, .60, .10), (.26, .20, .26)))]; q = R(4); H = [(-.34, .52, -.30, .13), (.10, .36, -.50, .14), (.44, .36, -.28, .10), (-.08, .66, -.16, .11), (-.52, .26, -.18, .10), (.34, .60, .02, .09), (-.16, .22, -.52, .09), (.30, .16, -.50, .08), (-.40, .70, .06, .10), (.10, .74, .14, .09), (.58, .22, .06, .10), (-.30, .36, .42, .13), (.24, .40, .42, .13), (-.62, .30, .16, .09)]; [M.cut(S.ball(h[:3], h[3]), .035) for h in H]
    def col(v, n): d = np.min([ln(v - V(*h[:3])) / h[3] for h in H], 0); c = mix(np.broadcast_to(V(.70, .40, .40), v.shape), V(.90, .64, .56), smooth(.30, .72, fbm(v * 5, 3, 2) * .7 + n[:, 1] * .25)); return mix(mix(c, V(.42, .22, .26), smooth(1.12, .92, d)), V(.44, .36, .36), smooth(.20, .0, v[:, 1]) * .7)
    m = sdf(M, 860, .035, color=col, mat='stone'); c = (.93, .26, .20); T = []
    def twig(p, d, l, r, k):
        e = A(p) + A(d) * l; T.append(tube([p, (A(p) + e) / 2 + (0, .01, 0), e], [r, r * .85, r * .72], tone(c, 1 + .10 * (2 - k)), 5, sharp=80))
        if k: [twig(e, unit(A(d) + q.normal(size=3) * .55 + (0, .35, 0)), l * .74, r * .72, k - 1) for _ in range(2)]
        else: T.append(blob(r * 1.05, tone(c, 1.25), e, 0))
    [twig((x, .70, z), unit(A(d, float)), .15, .036, 2) for x, z, d in ((-.20, .06, (-.3, 1, -.2)), (-.10, .02, (.35, 1, -.3)))]; return join(m, *T, lay(star(.13, (.98, .72, .30), (1, .90, .60)), (.27, .62, -.12), (.2, 1, -.5), 20))
def rock1():
    """a dark wet boulder with barnacles, sea grass and a starfish"""
    m = blob((.60, .50, .53), (.40, .44, .50), (0, .33, 0), 3, .17, 1.25, 6, mat='stone', sharp=60); m.v[:, 1] = np.maximum(m.v[:, 1], -.04)
    def col(v, n): k = fbm(v * 5, 3, 3); c = mix(np.broadcast_to(V(.35, .36, .39), v.shape), V(.66, .65, .63), smooth(.35, .75, k * .55 + n[:, 1] * .35 + v[:, 1] * .25)); return mix(c, V(.30, .44, .22), smooth(.36, .20, v[:, 1] + (k - .5) * .35) * .85)
    m = m.paint(col); m.gloss = .55 * smooth(.42, .12, m.v[:, 1]); b = barnacles(m, 17, 3, lambda v, n: (v[:, 1] > .24) & (v[:, 1] < .62) & (n[:, 2] < .2) & (fbm(v * 3, 2, 8) > .5)); return join(m, b, lay(star(.27, (.95, .44, .18), (1.0, .76, .42)), (-.06, .50, -.47), (-.05, .35, -1), 12), lay(star(.13, (.80, .26, .36), (.96, .60, .60)), (.40, .56, -.22), (.6, .8, -.5)))
def rock2():
    """a rock with a small pool on top, left by the tide"""
    M = S.Model('p'); [M.add(S.ell(c, r), 'b', .09) for c, r in (((0, .16, 0), (.62, .40, .54)), ((-.40, .44, .16), (.24, .30, .28)), ((.38, .42, .18), (.25, .27, .27)), ((0, .48, .36), (.36, .34, .20)), ((-.42, .36, -.22), (.20, .18, .20)), ((.42, .34, -.24), (.19, .16, .18)))]; M.cut(S.ell((0, .62, -.02), (.36, .30, .30)), .05)
    def col(v, n): k = fbm(v * 5, 3, 5); c = mix(np.broadcast_to(V(.38, .35, .38), v.shape), V(.70, .65, .61), smooth(.3, .75, k * .6 + n[:, 1] * .3)); d = np.sqrt((v[:, 0] / .40) ** 2 + ((v[:, 2] + .02) / .34) ** 2); c = mix(c, V(.34, .52, .26), smooth(1.35, .95, d) * smooth(.30, .5, v[:, 1]) * .8); return mix(c, V(.24, .24, .30), smooth(.18, .02, v[:, 1]) * .6)
    m = sdf(M, 760, .035, color=col, mat='stone'); w = lathe([(.42, .0), (.24, .004), (0, .006)], (.24, .66, .70), 14, gloss=1).scale(1, 1, .84).move(0, .52, -.02); w.paint(lambda v, n: mix(np.broadcast_to(V(.10, .50, .58), v.shape), V(.44, .82, .80), smooth(.12, .42, np.hypot(v[:, 0], v[:, 2] + .02)))); q = R(2); k = 16; a = q.uniform(0, 6.28, k); an = join(blob((.08, .05, .08), (.86, .34, .52), (0, .02, 0), 1), leaves(np.stack([cos(a) * .06, a * 0 + .09, sin(a) * .06], 1), np.stack([-sin(a), a * 0, cos(a)], 1), .15, A([(.97, .56, .70)] * k), 3, aspect=3.4, sway=0)).move(.15, .50, .10)
    return join(m, w, an, lay(star(.17, (.94, .42, .20), (1, .74, .44)), (-.40, .56, -.24), (-.25, .9, -.5), 30), lay(scallop(.12), (.40, .53, -.26), (.2, .8, -.6), 160), lay(scallop(.08, (.97, .90, .82), (.80, .58, .60)), (-.10, .50, -.31), (0, .6, -.8), 200), barnacles(m, 10, 5, lambda v, n: (v[:, 1] > .14) & (v[:, 1] < .42) & (n[:, 2] < -.3)))
def rock3():
    """round stones from the sea, one on top of the other"""
    o = []; y = -.06
    for i, (rx, ry, rz, c, x, z) in enumerate(((.60, .20, .53, (.42, .42, .44), 0, 0), (.46, .155, .42, (.90, .86, .78), .03, -.02), (.37, .13, .33, (.76, .47, .36), -.04, .01), (.27, .10, .24, (.46, .55, .60), .03, -.01), (.16, .085, .15, (.93, .90, .84), .0, .0))): m = pebble(rx, ry, rz, c, i + 2, 14 if i < 3 else 11); y += ry * .97; m.move(x, y, z); y += ry * .88; o.append(m)
    b = o[0]; b.c = np.where((np.abs(b.v[:, 1] - .16 + b.v[:, 0] * .12) < .026)[:, None], V(.88, .87, .84), b.c); return join(*o, pebble(.17, .09, .14, (.86, .80, .70), 9, 9).move(.56, .05, -.34), pebble(.13, .07, .12, (.50, .54, .60), 8, 9).move(-.58, .04, -.30), scallop(.11).turn(0, 200, 0).move(-.30, .0, -.56)).scale(1, .84, 1)
def basketchair():
    """a hooded beach chair of wicker, lined with striped cloth"""
    WK = (.70, .49, .30); prof = [(.78, .02), (.80, .55), (.71, 1.04), (.43, 1.44), (-.02, 1.57), (-.34, 1.50)]; X = .95; o = [sheet([[(X, y, z), (-X, y, z)] for z, y in line([(a, b) for a, b in prof], 9)], WK, 5)]; inn = line([(.60, .50), (.66, .80), (.60, 1.06), (.36, 1.36), (-.04, 1.48), (-.32, 1.45)], 8); xs = np.linspace(-.90, .90, 14); o.append(tiles([[(x, y, z) for x in xs] for z, y in inn], rows_((NAVY, CREAM), 13)[None], 'cloth'))
    pg = prof + [(.04, .88), (-.54, .80), (-.58, .02)]; T = [(6, i, i + 1) for i in range(5)] + [(6, 7, 8), (6, 8, 0)]
    for s in (-1, 1):
        for x, w in ((X, 1), (X - .07, -1)): v = [(s * x, y, z) for z, y in pg]; f = [t if s * w > 0 else t[::-1] for t in T]; f = [t[::-1] for t in f]; o.append(Mesh(v, f, WK if w > 0 else tone(CREAM, .97), 'cloth', [(z, y) for z, y in pg]))
        o.append(tube(line([(s * (X - .035), 1.51, -.34), (s * (X - .035), 1.20, -.16), (s * (X - .035), .90, .02), (s * (X - .035), .84, -.24), (s * (X - .035), .80, -.52), (s * (X - .035), .02, -.58)], 11), .055, tone(WK, 1.12), 6, 'cloth'))
    o += [tube([(-X, 1.50, -.34), (X, 1.50, -.34)], .055, tone(WK, 1.12), 6, 'cloth'), box(1.80, .44, .98, tone(WK, .9), .03, 'cloth', (0, .0, -.05)), box(1.84, .07, 1.02, PLANK, .02, 'wood', (0, .43, -.05)), valance(1.86, 9, .22, (CORAL, CREAM)).move(0, 1.49, -.40)]; o += [fine(box(.84, .17, .86, CORAL, .06, 'cloth', (s * .43, .49, -.06), sharp=80)).rough(.015, 3, 2) for s in (-1, 1)] + [fine(box(.46, .40, .15, c, .07, 'cloth', (0, 0, 0), sharp=85)).rough(.015, 3).turn(14, 0, r).move(x, .66, .34) for x, r, c in ((-.44, 8, SUN), (.42, -9, TURQ))] + [box(.74, .24, .04, tone(PLANK, 1.05), .02, 'wood', (s * .42, .10, -.555)) for s in (-1, 1)] + [blob(.035, (.90, .80, .56), (s * .42, .22, -.59), 0, gloss=.5) for s in (-1, 1)]; return dict(mesh=join(*o), meta=dict(two=1))
def coolbox():
    """a big old cool-box of painted tin, a towel over the lid and a melon on top"""
    c = (.13, .56, .60); o = [box(1.86, .94, 1.26, c, .10, 'plaster', (0, .03, 0), gloss=.30, sharp=30), box(1.90, .15, 1.30, CREAM, .04, 'plaster', (0, .36, 0), gloss=.3), box(1.94, .18, 1.34, CREAM, .07, 'plaster', (0, .99, 0), gloss=.35), box(1.92, .05, 1.32, STEEL, .015, 'plain', (0, .95, 0), gloss=.8), box(1.92, .06, 1.32, STEEL, .015, 'plain', (0, .0, 0), gloss=.8), box(.18, .22, .05, STEEL, .02, 'plain', (.52, .84, -.66), gloss=.9)]; o += [rope([(s * .95, .70, -.26), (s * 1.06, .58, -.22), (s * 1.08, .54, 0), (s * 1.06, .58, .22), (s * .95, .70, .26)], .035, 9) for s in (-1, 1)]
    p = line([(-.685, .44), (-.70, .80), (-.695, 1.12), (-.62, 1.20), (0, 1.205), (.62, 1.20), (.70, 1.12), (.70, .60)], 15); q = R(1); xs = np.linspace(-.82, .02, 10); P = [[(x + .03 * sin(i * .8), y + .012 * sin(x * 9 + i), z - (.02 + .015 * sin(x * 14)) * (abs(z) > .64) * np.sign(z)) for x in xs] for i, (z, y) in enumerate(p)]; o.append(tiles(P, rows_((CORAL, CREAM, CORAL, CREAM, SUN, CREAM, CORAL, CREAM, CORAL), 9)[None], 'cloth')); o += [box(.015, .10, .012, CREAM, 0, 'cloth', (x, .35, -.69)) for x in np.linspace(-.80, .0, 12)]
    n = 16; a = np.linspace(0, 2 * pi, n + 1); h = [(1.0, 0), (.93, -.38), (.70, -.72), (.36, -.94), (0, -1)]; m = tiles(np.stack([[(cos(t) * r, y, sin(t) * r) for t in a] for r, y in h[::-1]]), A([[(.16, .40, .18) if j % 2 else (.44, .66, .30) for j in range(n)]] * 4), gloss=.35); fl = bands([(1.0, .0), (.93, .012), (.86, .014), (0, .016)], [(.80, .88, .60), (.96, .90, .80), (.92, .26, .26)], n, gloss=.25); se = [blob((.030, .012, .045), (.13, .10, .09), (cos(t) * r, .02, sin(t) * r), 0).turn(0, 0, 0) for r, k, s0 in ((.62, 9, 0), (.34, 5, .4)) for t in np.arange(k) / k * 6.28 + s0]; o.append(join(m, fl, *se).scale(.33).turn(-52, 0, 8).move(.50, 1.42, .02)); return dict(mesh=join(*o), meta=dict(two=1))
def nutcrate():
    """a crate full of coconuts"""
    q = R(6); W, H, D = 1.84, .86, 1.42; o = [box(W - .1, .5, D - .1, (.30, .21, .15), .0, 'straw', (0, .10, 0))]
    for i, y in enumerate((.04, .33, .62)): o += [box(W, .235, .055, tone(DRIFT, q.uniform(.90, 1.05)), .02, 'wood', (0, y, s * D / 2)).turn(0, 0, q.uniform(-.6, .6)) for s in (-1, 1)] + [box(.055, .235, D, tone(DRIFT, q.uniform(.88, 1.02)), .02, 'wood', (s * W / 2, y, 0)) for s in (-1, 1)]
    o += [box(.13, .92, .13, tone(DRIFT2, 1.05), .02, 'wood', (sx * (W / 2 - .06), 0, sz * (D / 2 + .0))) for sx in (-1, 1) for sz in (-1, 1)] + [rope([(-.22, .66, -.76), (-.16, .54, -.80), (.16, .54, -.80), (.22, .66, -.76)], .034, 8)]
    for i, (x, y, z, r) in enumerate(((-.62, .86, -.38, .27), (-.08, .88, -.42, .28), (.50, .86, -.36, .27), (-.56, .88, .24, .28), (.02, .90, .20, .28), (.60, .88, .26, .27), (-.30, 1.18, -.10, .27), (.26, 1.17, -.08, .27))): c = (.60, .68, .26) if i in (2, 6) else tone((.50, .33, .20), q.uniform(.85, 1.15)); n_ = nut(r, c, 1, i); e = unit((q.uniform(-.5, .5), .35, -1)); o.append(join(n_, *[lay(lathe([(.034, 0), (0, .004)], (.20, .12, .09), 6), e * r * 1.02 + A((dx, dy, 0)), e) for dx, dy in ((-.06, .03), (.06, .03), (0, -.06))] if c[1] < .5 else []).move(x, y, z))
    f = [frond((x, .80, z), az, el, 1.05, .52, 1.0, (.36, .54, .16), (.74, .86, .36), (0, .6, 0), 4, sw=.02, more=.25) for x, z, az, el in ((-.70, .52, -1.0, .9), (.70, .50, .9, .85), (.10, .55, .1, 1.05))]; return dict(mesh=join(*o, *f), far=join(*o[:9], *[blob(r, (.50, .34, .20), (x, y, 0), 0, mat='straw') for x, y, r in ((-.55, .90, .32), (.05, .92, .34), (.58, .90, .30), (0, 1.18, .30))], f[2]), meta=dict(two=1, leafy=1))
def surfrack():
    """three surfboards on a wooden rack"""
    o = []; a = 34
    for s in (-1, 1): o += [beam((s * .66, -.03, -.72), (s * .66, 1.42, .56), .10, .10, DRIFT), beam((s * .66, -.03, .70), (s * .66, 1.30, .46), .10, .10, DRIFT), beam((s * .66, .42, -.33), (s * .66, .42, .62), .08, .08, DRIFT2)]
    o += [beam((-.80, .10, .68), (.80, .10, .68), .08, .10, DRIFT2), beam((-.80, 1.28, .50), (.80, 1.28, .50), .08, .10, DRIFT2)]
    for i, (c, c2, k) in enumerate(((TURQ, CREAM, 0), (CREAM, CORAL, 2), (SUN, CREAM, 1))): m = board(2.04, .56, c, c2, k, .065, 10).move(0, -1.02, 0).turn(0, 0, 90 if i % 2 else -90).turn(a, 0, 0); t = .20 + .325 * i; o += [m.move((-.03, .04, 0)[i], .07 + t * 1.42, -.80 + t * 1.28 - .06)] + [beam((s * .66, .0 + t * 1.42 - .16, -.75 + t * 1.28 - .24), (s * .66, t * 1.42 - .10, -.72 + t * 1.28 + .02), .07, .06, DARKW) for s in (-1, 1)]
    return join(*o)
def wall0():
    """a fence of driftwood, tied with rope, with shells on it"""
    q = R(12); n = 12; o = []
    for i in range(n): x = -1.9 + 3.8 * (i + .5) / n; h = q.uniform(.90, 1.16) if 0 < i < n - 1 else 1.02; r = q.uniform(.095, .135); dx, dz = q.uniform(-.05, .05), q.uniform(-.03, .03); o.append(tube([[x, -.08, dz], [x + dx * .4, h * .4, -dz], [x + dx, h * .82, dz], [x + dx * 1.2, h, dz]], [r * 1.08, r, r * .88, r * .42], tone(DRIFT if i % 3 else DRIFT2, q.uniform(.90, 1.10)), 7, 'wood'))
    for y in (.40, .78): o.append(rope([[x, y + .02 * sin(x * 5 + y * 9), -.135 - .02 * cos((x + 1.9) / 3.8 * n * 2 * pi)] for x in np.linspace(-1.9, 1.9, 25)], .032, k=4))
    o += [wound(.125, y - .07, 2, .07, n=8).move(-1.9 + 3.8 * (i + .5) / n, 0, 0) for i, y in ((2, .40), (6, .78), (9, .40))] + [lay(scallop(.15, *c), (x, y, -.17), (0, .15, -1), 180) for x, y, c in ((-1.18, .62, ((.98, .86, .78), (.92, .50, .44))), (.02, .60, ((.97, .92, .84), (.84, .62, .64))), (1.32, .60, ((.98, .84, .70), (.92, .58, .36))))] + [lay(star(.20), (.66, .80, -.18), (0, .1, -1), 15)]; return join(*o).vary(.08, 4)
def wall1():
    """a wind-break: striped cloth between poles"""
    o = []; X = np.linspace(-1.86, 1.86, 4); c = [CORAL, CREAM, SUN, CREAM, TURQ, CREAM, NAVY, CREAM]
    for i, x in enumerate(X): o += [tube([[x, -.08, 0], [x, .6, 0], [x, 1.20, 0]], .042, PLANK, 7, 'wood'), blob(.062, CREAM, (x, 1.22, 0), 1)] + [box(.10, .05, .03, CREAM, .005, 'cloth', (x, y, -.045)) for y in (.16, .94)]
    for b in range(3):
        xs = np.linspace(X[b] + .01, X[b + 1] - .01, 9); u = (xs - X[b]) / 1.24; P = []
        for v in (0, .28, .60, 1): P.append(np.stack([xs, .08 + .96 * v + (.045 if v < .5 else -.035) * sin(pi * u), (.03 + .13 * sin(pi * u) * (.55 + .45 * sin(pi * (v * .8 + .1)))) + .012 * sin(u * 19)], 1))
        o.append(tiles(P, rows_(c, 8)[None], 'cloth', leaf=.25))
    o += [tube([[-1.9, 1.09, .0], [1.9, 1.09, .0]], .034, tone(PLANK, .94), 6, 'wood'), tube([[-1.9, .10, .02], [1.9, .10, .02]], .028, tone(PLANK, .86), 5, 'wood')]; return dict(mesh=join(*o), meta=dict(two=1))
def wall2():
    """surfboards side by side, planted in the sand"""
    q = R(5); o = []; n = 7; C = [(CREAM, CORAL, 0), (TURQ, CREAM, 1), (SUN, CREAM, 0), (CREAM, NAVY, 2), (CORAL, CREAM, 1), (MINT, CREAM, 0), (CREAM, TURQ, 2)]
    for i in range(n): c, c2, k = C[i]; o.append(board(q.uniform(1.18, 1.32), .53, c, c2, k, .06, 7).turn(q.uniform(1, 5), q.uniform(-5, 5), q.uniform(-2.2, 2.2)).move(-1.9 + 3.8 * (i + .5) / n, -.10, -.06))
    o += [box(3.8, .10, .06, DRIFT, .015, 'wood', (0, y, .06)) for y in (.30, .70)] + [box(.11, 1.0, .11, DRIFT2, .02, 'wood', (x, -.05, .15)) for x in (-1.3, 0, 1.3)]; return join(*o)
def wall3():
    """a fishing net with floats, hung over a rail"""
    q = R(8); N = (.10, .42, .44); o = [box(.17, 1.12, .17, tone(DRIFT2, 1.05), .03, 'wood', (x, -.05, .06)).turn(0, q.uniform(-6, 6), q.uniform(-1.5, 1.5)) for x in (-1.80, 0, 1.80)] + [tube([[-1.9, .99, .05], [0, 1.02, .05], [1.9, .99, .05]], .075, DRIFT, 8, 'wood')] + [box(3.8, .15, .06, tone(DRIFT, k), .02, 'wood', (0, y, .10)).turn(0, 0, r) for y, k, r in ((.18, .86, .5), (.52, .92, -.6))]; f = list(o)
    def lines(step, w):
        v, F_, k = [], [], 0; hz = lambda x, y: -.055 - .055 * sin(np.clip(y, 0, 1) * 2.8) - .03 * sin(x * 4.4 + 1)
        for s in (-1, 1):
            for c in np.arange(-1.9 - 1.0 + step / 2, 1.9 + 1.0, step):
                y = np.linspace(.03, 1.03, 5); x = c + s * (y - .53) * .95; ok = (x > -1.92) & (x < 1.92); p = np.stack([x, y, hz(x, y)], 1)[ok]
                if len(p) < 2: continue
                for t in (-w, w): v += list(p + A((t, 0, 0)))
                m = len(p); F_ += [z for i in range(m - 1) for z in ((k + i, k + i + 1, k + m + i + 1), (k + i, k + m + i + 1, k + m + i))]; k += 2 * m
        return Mesh(v, F_, N, 'plain', nn=[(0, .25, -1)] * len(v))
    R1 = rope([[x, 1.04 - .012 * cos(x * 6), -.07] for x in np.linspace(-1.9, 1.9, 13)], .034, k=5); R2 = rope([[x, .05, -.10 - .03 * sin(x * 4.4 + 1)] for x in np.linspace(-1.9, 1.9, 13)], .030, k=4); fl = []; g = []
    for i in range(8): x = -1.9 + 3.8 * (i + .5) / 8; c = (CORAL, SUN)[i % 2]; fl.append(bands([(.0, -.15), (.07, -.13), (.125, -.05), (.125, .05), (.07, .13), (0, .15)], [CREAM, c, c, c, CREAM], 9, gloss=.3).turn(0, 0, 90).move(x, 1.05, -.10)); g.append(blob((.15, .12, .12), c, (x, 1.05, -.10), 0))
    for x, y, r, c in ((-1.35, .52, .165, (.22, .62, .64)), (-.55, .36, .14, (.36, .70, .50)), (.30, .56, .17, (.20, .52, .70)), (1.12, .40, .15, (.24, .62, .62))): fl += [blob(r, c, (x, y, -.20), 1, gloss=.95, glow=.06), ring(r * 1.01, .012, (ROPE,) * 3, 3, 4).move(x, y, -.20)]; g.append(blob(r * 1.05, c, (x, y, -.20), 0, gloss=.9))
    return dict(mesh=join(*o, lines(.20, .013), R1, R2, *fl, lay(star(.15), (.78, .72, -.16), (0, .1, -1), 25)), far=join(*f, lines(.40, .028), *g), meta=dict(two=1))
def rail():
    o = [];
    for x in (-1.72, 0, 1.72): o += [bands([(.105, -.05), (.10, .40), (.10, .52), (.098, .74), (.12, .75), (.12, .82), (.06, .87), (0, .88)], [CREAM, CORAL, CREAM, CORAL, CORAL, CORAL, CORAL], 10, 'wood').move(x, 0, 0), wound(.10, .54, 3, .05).move(x, 0, 0)]
    o += [rope([[a + 1.72 * t, .60 - .17 * (1 - (2 * t - 1) ** 2), s * .085] for t in np.linspace(0, 1, 9)], .034, k=5) for a in (-1.72, 0) for s in (-1, 1)] + [box(3.68, .10, .15, PLANK, .025, 'wood', (0, .28, 0))]; return join(*o)
def log0():
    """a trunk that the sea has washed white"""
    q = R(3); r = .225; p = line([[-1.62, r, .03], [-.9, r + .01, -.03], [0, r + .02, .02], [.8, r + .0, -.02], [1.62, r + .02, .03]], 13); k = r * (1 + .07 * sin(np.arange(13) * 1.7) + .04 * cos(np.arange(13) * 2.9)); m = tube(p, k, DRIFT, 12, 'wood', caps=False, twist=.5).rough(.028, 2.4, 5); m = m.paint(lambda v, n: mix(np.broadcast_to(V(.56, .49, .42), v.shape), V(.86, .80, .71), smooth(.28, .70, fbm(v * V(1.2, 7, 7), 3, 3) * .75 + n[:, 1] * .28)))
    e = [lathe([(r * 1.0, -.01), (r * .66, .014), (r * .34, .012), (0, .02)], (.86, .74, .58), 12, 'wood', sharp=80).paint(lambda v, n: V(.88, .77, .62) * (.80 + .18 * sin(np.hypot(v[:, 0], v[:, 2]) * 90))[:, None]).turn(0, 0, -90 * s).move(1.615 * s, r + .02, .03) for s in (-1, 1)]; b = [tube(line(pp, 5), [.085, .07, .06, .05, .022], tone(DRIFT, .97), 7, 'wood') for pp in ([[.62, r + .12, -.06], [.80, r + .30, -.16], [1.02, r + .36, -.20]], [[-.72, r + .10, .06], [-.86, r + .28, .14], [-.84, r + .40, .20]], [[-.30, r - .02, -.16], [-.40, r + .06, -.30], [-.46, r + .02, -.38]])]
    n = 34; x = q.uniform(-.62, .10, n); a = q.uniform(.5, 2.9, n); w = leaves(np.stack([x, r + sin(a) * r * 1.02, -cos(a) * r * 1.02], 1), np.stack([x * 0, sin(a), -cos(a)], 1), .22, A([(.36, .44, .16)] * n) * q.uniform(.7, 1.25, (n, 1)), 4, aspect=3, puff=(-.2, -.4, 0), sway=0); return dict(mesh=join(m, *e, *b, w, lay(star(.15), (.34, r * 2.02, -.05), (0, 1, -.3), 10), lay(scallop(.10), (1.20, r * 1.7, -.17), (.1, .7, -.7), 170)), meta=dict(two=1))
def log1():
    """a line of floats, as at the edge of a bathing place"""
    o = [rope([[-1.62, .25, 0], [0, .25, 0], [1.62, .25, 0]], .045)]
    for i in range(8): x = -1.62 + 3.24 * (i + .5) / 8; c = (CORAL, CREAM)[i % 2]; k = (CREAM, NAVY)[i % 2]; o.append(bands([(.05, -.20), (.15, -.185), (.225, -.11), (.245, -.045), (.245, .045), (.225, .11), (.15, .185), (.05, .20)], [c, c, c, k, c, c, c], 12, 'plaster', gloss=.35).turn(0, 0, 90).move(x, .245, 0))
    return join(*o)
def castle():
    """a sandcastle with towers, shells and a flag"""
    lo, hi = (.72, .54, .32), (.95, .80, .54); o = [lathe([(.84, -.04), (.82, .06), (.74, .20), (.70, .26), (0, .28)], SAND, 18, 'plaster', sharp=70), box(1.02, .30, .92, SAND, .05, 'plaster', (0, .20, .02))]; dark = (.34, .23, .14)
    def tower(x, z, r, y0, h, roof=0):
        m = [lathe([(r * 1.12, y0), (r, y0 + .10), (r * .96, y0 + h * .78), (r * 1.10, y0 + h * .84), (r * 1.10, y0 + h), (r * .86, y0 + h), (r * .86, y0 + h - .05), (0, y0 + h - .05)], SAND, 11, 'plaster', sharp=45).move(x, 0, z)]; k = 6
        if roof: m.append(lathe([(r * 1.22, y0 + h - .02), (r * .60, y0 + h + roof * .45), (0, y0 + h + roof)], tone(SAND, .93), 11, 'plaster', sharp=60).move(x, 0, z))
        else: m += [box(r * .46, r * .42, r * .30, SAND, 0, 'plaster', (0, y0 + h - .01, r * .95)).turn(0, i / k * 360, 0).move(x, 0, z) for i in range(k)]
        return m + [box(r * .30, r * .55, .03, dark, 0, 'plain', (x, y0 + h * .48, z - r * 1.0))]
    o += tower(0, .12, .33, .30, .62) + tower(-.52, -.40, .21, .14, .48) + tower(.52, -.40, .21, .14, .48) + tower(-.54, .42, .20, .14, .46, .26) + tower(.54, .42, .20, .14, .46, .26) + tower(.0, .14, .17, .84, .26); m = join(*o).rough(.018, 3, 4); m = m.paint(lambda v, n: np.where((m.c[:, :1] if len(m.c) == len(v) else 1) < .5, V(*dark), mix(np.broadcast_to(V(*lo), v.shape), V(*hi), smooth(.0, .85, v[:, 1] + (fbm(v * 6, 3, 2) - .5) * .5)))); door = [box(.26, .28, .04, dark, .02, 'plain', (0, .22, -.455)), tube([[cos(t) * .17, .48 + sin(t) * .14, -.47] for t in np.linspace(0, pi, 7)], .035, tone(SAND, 1.03), 5, 'plaster')]
    return dict(mesh=join(m, *door, tube([[0, 1.08, .14], [0, 1.50, .14]], .014, CREAM, 5, 'wood'), Mesh([(0, 1.50, .14), (0, 1.27, .14), (.34, 1.39, .10)], [(0, 2, 1)], CORAL, 'cloth', nn=[(0, .1, -1)] * 3, leaf=.3).swayby(lambda v: v[:, 0] * 1.4), *[lay(scallop(r, *c), p, n_, s) for r, p, n_, s, c in ((.12, (0, .66, -.50 + .02), (0, .1, -1), 180, ((.98, .86, .78), (.92, .50, .44))), (.10, (-.30, .34, -.46), (0, .2, -1), 180, ((.97, .92, .84), (.84, .62, .64))), (.10, (.30, .34, -.46), (0, .2, -1), 180, ((.97, .92, .84), (.84, .62, .64))), (.13, (.34, .12, -.78), (0, .7, -.6), 190, ((.98, .84, .70), (.92, .58, .36))))], lay(star(.15), (-.34, .15, -.76), (0, .75, -.6), 15), pebble(.10, .06, .09, (.92, .90, .86), 3, 8).move(.04, .06, -.84)), meta=dict(two=1))
def foam():
    """a heap of bubbles that the last wave left"""
    q = R(8); B = []
    for i in range(48): a = i * 2.39996; d = np.sqrt((i + .5) / 48); B.append((cos(a) * d * .70, .05 + .84 * (1 - d ** 2.3), sin(a) * d * .64, q.uniform(.12, .20) + .05 * (d < .55)))
    B = A(B); M = S.Model('f'); M.add(S.ell((0, .10, 0), (.68, .74, .62)), 'b', 0); [M.add(S.ball(x[:3], x[3]), 'b', .016) for x in B]; T = A([(.95, .955, .95), (.80, .91, .955), (.955, .87, .91), (.88, .955, .945)], F)
    def col(v, n): j = np.argmin(np.linalg.norm(v[:, None] - B[None, :, :3], axis=2) - B[None, :, 3], 1); return mix(T[j % 4] * V(.72, .86, .93), T[j % 4], smooth(-.35, .55, n[:, 1] * .8 - n[:, 2] * .3 + (v[:, 1] - .4) * .4))
    m = sdf(M, 1350, .034, color=col, gloss=.55, leaf=.25); i = np.where((m.nn[:, 1] > -.1) & (m.v[:, 1] > .08))[0]; o = [m]
    for k, j in enumerate(q.choice(i, 20, False)): r = q.uniform(.030, .062); o.append(blob(r, T[k % 4], m.v[j] + m.nn[j] * r * .5, 0, gloss=.9, leaf=.3))
    return join(*o)
def bucket():
    """a toy bucket full of sand, a little spade in it"""
    b = join(bands([(0, .01), (.25, 0), (.27, .05), (.325, .30), (.345, .40), (.375, .50), (.405, .51), (.405, .57), (.35, .57), (.33, .50)], [CORAL, CORAL, CORAL, CREAM, CORAL, CORAL, CORAL, CORAL, CORAL], 16, gloss=.35), lathe([(.35, .50), (.26, .60), (.12, .66), (0, .67)], SAND, 12, 'plaster', sharp=80).rough(.02, 5, 2), lay(star(.12, (.98, .80, .30), (1, .92, .60)), (0, .19, -.31), (0, -.16, -1), 18), tube(line([[-.39, .54, 0], [-.42, .30, -.24], [-.20, .16, -.42], [.20, .16, -.42], [.42, .30, -.24], [.39, .54, 0]], 13), .020, CREAM, 5)); s = join(tube([[0, .30, 0], [0, .72, 0]], .028, TURQ, 6, gloss=.3), tube([[-.09, .74, 0], [.09, .74, 0]], .032, TURQ, 6, gloss=.3), box(.17, .20, .03, tone(TURQ, 1.08), .012, at=(0, .18, 0), gloss=.3)).turn(14, 20, -22).move(-.02, .24, .06); return join(b, s)
def drinknut():
    """an opened coconut with a straw and a paper umbrella"""
    m = lathe([(sin(t) * .36 * (1.0 if t < 2.3 else 1), .355 - cos(t) * .355) for t in np.linspace(.05, 2.35, 9)], (.50, .34, .21), 15, 'straw', sharp=85).rough(.012, 6, 2).vary(.18, 5, 3); r = sin(2.35) * .36; y = .355 - cos(2.35) * .355; w = bands([(r + .008, y - .012), (r - .01, y + .018), (r * .76, y + .012), (r * .70, y - .05), (0, y - .05)], [(.56, .38, .24), (.96, .94, .89), (.93, .92, .86), (.84, .90, .88)], 15); st = join(*[tube([[.02 + .05 * t, y - .1 + .1 * t * 4.2, .05 * t], [.02 + .05 * (t + .25), y - .1 + .1 * (t + .25) * 4.2, .05 * (t + .25)]], .022, (CORAL, CREAM)[i % 2], 6, caps=i == 5) for i, t in enumerate(np.arange(6) * .25)]).turn(0, 40, -16, (0, y, 0)); u = join(canopy(.21, .085, (PINK, CREAM), 8, 2, (.05, .6, 1.0), 0), tube([[0, .02, 0], [0, -.34, 0]], .009, PLANK, 4)).turn(-14, 0, 24).move(-.17, y + .34, -.06); return dict(mesh=join(m, w, st, u, bloom(.13, (.93, .24, .36)).turn(-60, 0, 0).move(.17, y + .01, -.20)), meta=dict(two=1))
def duckring():
    """a blow-up ring with a duck's head, looking at the runners"""
    M = S.Model('d')
    def tor(p): return np.sqrt((np.sqrt(p[..., 0] ** 2 + (p[..., 2] - .03) ** 2) - .275) ** 2 + (p[..., 1] - .15) ** 2) - .148
    tor.box = (V(-.45, 0, -.42), V(.45, .32, .48)); M.add(tor, 'b', 0); M.add(S.cone((0, .22, -.24), (0, .44, -.27), .125, .10), 'b', .07); M.add(S.ell((0, .55, -.29), (.155, .15, .165)), 'b', .05); M.add(S.cone((0, .26, .32), (0, .40, .46), .10, .035), 'b', .08); M.add(S.ell((.36, .20, .06), (.08, .09, .19), rot(-12, 8, 0)), 'b', .03, mirror=True)
    m = sdf(M, 860, .026, color=lambda v, n: mix(np.broadcast_to(V(.95, .66, .14), v.shape), V(1.0, .85, .34), smooth(-.5, .6, n[:, 1])), gloss=.45); o = [m, sdf_beak()] + [x for s in (-1, 1) for x in (blob((.036, .046, .02), (.07, .06, .07), (s * .083, .585, -.425), 1, gloss=1), blob(.013, (.95, .95, .95), (s * .083 - .012, .602, -.446), 0, glow=.5))]; return join(*o)
def sdf_beak(): M = S.Model('b'); M.add(S.ell((0, .525, -.45), (.095, .034, .085)), 'b', 0); M.add(S.ell((0, .497, -.435), (.075, .026, .065)), 'b', .01); return sdf(M, 150, .016, (.97, .48, .14), gloss=.4)
def barrelroller():
    """a ship's barrel that rolls: its axle lies in X"""
    n = 20; pr = [(.70, -.80), (.735, -.74), (.80, -.40), (.835, 0), (.80, .40), (.735, .74), (.70, .80)]; m = lathe(pr, (.62, .40, .25), n, 'wood', sharp=60); k = np.floor((np.arctan2(m.v[:, 0], m.v[:, 2]) / 6.2832 + .5) * n + .5) % n; m.c = m.c * (.86 + .28 * ((k * 7) % 5) / 5)[:, None].astype(F); h = [lathe([(r, y - .055), (r + .022, y - .05), (r + .022, y + .05), (r, y + .055)], c, n, gloss=.45, sharp=50) for r, y, c in ((.742, -.66, (.30, .32, .35)), (.742, .66, (.30, .32, .35)), (.815, -.26, CREAM), (.815, .26, CREAM))]; e = []
    for s in (-1, 1): d = lathe([(.70, .80), (.64, .80), (.64, .74), (0, .74)], (.70, .47, .30), n, 'wood', sharp=40); d.c = np.where((np.floor(d.v[:, 0:1] / .20) % 2 > 0) & (d.v[:, 1:2] < .77), d.c * .84, d.c).astype(F); e.append(d if s > 0 else d.turn(180, 0, 0)); e.append(lay(star(.34, (.93, .88, .76), (.98, .95, .88), .12, 0), (0, .742 * s, 0), (0, s, 0)))
    return join(m, *h, *e).turn(0, 0, 90)
def crab(child=False):
    """a friendly crab, looking to +Z with both claws up"""
    M = S.Model('c'); E = .085 if child else .076; ex, ey, ez = .135, .665, .20; M.add(S.ell((0, .33, 0), (.36, .185, .27)), 'b', 0); M.add(S.ell((0, .39, -.03), (.28, .17, .21)), 'b', .08); M.add(S.cone((.11, .46, .13), (ex, ey - .05, ez - .02), .052, .042), 'b', .05, mirror=True); M.add(S.cone((.27, .32, .15), (.46, .33, .22), .072, .058), 'b', .05, mirror=True); M.add(S.cone((.46, .33, .22), (.475, .46, .30), .058, .06), 'b', .03, mirror=True); k = .8 if child else 1; M.add(S.ell((.445, .575, .34), (.125 * k, .155 * k, .095 * k), rot(14, 0, 14)), 'b', .035, mirror=True); M.cut(S.cone((.40, .80, .36), (.43, .60, .35), .075, .012), .014, mirror=True)
    a, b = ((.97, .34, .36), (1.0, .84, .74)) if child else ((.90, .23, .13), (.99, .72, .50))
    def col(v, n): t = smooth(.18, .34, v[:, 1] + n[:, 1] * .05); c = mix(np.broadcast_to(V(*b), v.shape), V(*a), t); c = mix(c, V(*b), smooth(.60, .66, fbm(v * 9, 2, 5)) * smooth(.36, .46, v[:, 1]) * (np.abs(v[:, 0]) < .33) * .75); return mix(c, V(*b), smooth(.60, .74, v[:, 1]) * (np.abs(v[:, 0]) > .30) * .8)
    o = [sdf(M, 900 if not child else 760, .024, color=col, gloss=.28)]
    for s in (-1, 1):
        for j in range(3): z = .06 - j * .13; o.append(tube(line([[s * .28, .27, z], [s * (.49 - .02 * j), .35, z - .03 - .03 * j], [s * (.60 - .03 * j), .015, z - .06 - .06 * j]], 5), [.050, .046, .040, .030, .012], tone(a, .93), 6, sharp=80, gloss=.2))
        o += [bands([(E * sin(t), -E * cos(t)) for t in (.01, .55, 1.1, 1.52, 1.95, 2.36, 2.75, 3.13)], [a, a, tone(a, 1.06), (.95, .94, .92), (.95, .94, .92), (.10, .06, .06), (.08, .05, .05)], 12, gloss=.7).turn(84, s * 13, 0).move(s * ex, ey, ez), blob(E * .19, (.95, .95, .95), (s * ex + s * .016 - .016, ey + E * .42, ez + E * .92), 0, glow=.6), blob((.042, .024, .012), (.98, .50, .46), (s * .17, .335, .245), 1)]
    m = join(*o, tube(line([[-.075, .325, .262], [0, .292, .272], [.075, .325, .262]], 7), .010, (.36, .10, .08), 5)); return m.scale(.88) if child else m
def swing():
    """a big striped buoy; it hangs from the origin on a rope"""
    y = A((-3.60, -3.55, -3.36, -3.20, -3.02, -2.80, -2.66, -2.48, -2.30, -2.18, -2.10, -2.06)); r = A((.02, .30, .55, .64, .68, .68, .65, .57, .42, .28, .17, .0)); c = [CORAL, CORAL, CORAL, CREAM, CREAM, CORAL, CORAL, CREAM, CREAM, NAVY, NAVY]; b = bands(np.stack([r, y], 1), c, 18, 'plaster', gloss=.35); return join(b, bands([(.66, -3.13), (.72, -3.11), (.72, -3.07), (.66, -3.05)], [ROPE] * 3, 18, 'cloth'), ring(.11, .028, (STEEL,) * 4, 3, 6, gloss=.8).move(0, -2.0, 0), rope([[0, 0, 0], [0, -1.0, 0], [0, -1.92, 0]], .046, k=6), wound(.045, -1.90, 6, .055, n=8), wound(.045, -.42, 6, .055, n=8), *[lay(star(.17, (.98, .78, .30), (1, .92, .62), .2), (sin(a) * .69, -2.90, cos(a) * .69), (sin(a), .05, cos(a)), 18) for a in (pi, 0)])
def gullsit():
    """a sea gull that stands and looks to -Z"""
    M = S.Model('g'); M.add(S.ell((0, .30, .02), (.12, .125, .22), rot(16, 0, 0)), 'b', 0); M.add(S.cone((0, .36, -.10), (0, .50, -.16), .085, .066), 'b', .06); M.add(S.ell((0, .54, -.18), (.072, .070, .085)), 'b', .04); M.add(S.cone((0, .27, .16), (0, .22, .40), .07, .02), 'b', .06); m = sdf(M, 420, .024, color=lambda v, n: np.where((v[:, 2:3] > .27), V(.22, .24, .28), np.where((np.abs(v[:, 0:1]) > .055) & (v[:, 1:2] > .27) & (v[:, 2:3] > -.06) | (n[:, 1:2] > .55) & (v[:, 2:3] > -.04), V(.62, .68, .74), V(.95, .945, .93)))); return join(m, lathe([(.028, 0), (.018, .07), (0, .11)], (.97, .66, .18), 6).turn(-98, 0, 0).move(0, .535, -.25), *[x for s in (-1, 1) for x in (blob(.013, (.06, .05, .05), (s * .056, .565, -.215), 0, gloss=1), tube([[s * .05, .20, .02], [s * .05, .0, .0]], .012, (.95, .62, .26), 4))])
def frame():
    """two mooring posts and a beam, for the swinging buoy"""
    W, H = 5.2, 4.6; o = []
    for s in (-1, 1): m = tube([[s * (W + .06), -.15, 0], [s * W, H * .5, .02], [s * W, H + .42, 0]], [.29, .25, .235], (.55, .43, .33), 11, 'bark'); m.c = mix(m.c, V(.30, .42, .24), smooth(.75, .15, m.v[:, 1]) * .8); o += [m, lathe([(.27, 0), (.28, .12), (.16, .22), (0, .24)], CREAM, 11, 'plaster', sharp=60).move(s * W, H + .40, 0)] + [wound(.255, y, k, .085, n=10).move(s * W, 0, 0) for y, k in ((1.05, 4), (3.70, 3))] + [bands([(.27, 1.9), (.268, 2.3)], [CREAM], 11, 'plaster').move(s * W, 0, 0), wound(.17, -.16, 4, .08, n=9).turn(0, 0, 90).move(s * (W - .32), H, 0)]
    b = tube([[-W - .6, H, 0], [0, H + .03, 0], [W + .6, H, 0]], .165, DRIFT, 9, 'wood'); return join(*o, b, wound(.165, -.12, 3, .08, n=9).turn(0, 0, 90).move(0, H + .02, 0), gullsit().turn(0, 24, 0).move(3.35, H + .16, 0), *[ring(.30, .075, (CORAL, CREAM) * 4, 2, 7).move(s * W, 2.72, -.33) for s in (1,)])
def ramp():
    """a ramp of old ship's planks"""
    w, L, h = 3.0, 3.0, .85; q = R(4); n = 8; m = [box(w / n - .016, .09, L * 1.045, tone(TURQ if i in (0, n - 1) else DRIFT, q.uniform(.90, 1.08)), .02, 'wood', (-w / 2 + w * (i + .5) / n, -.045, 0), grain='z') for i in range(n)]; a = -np.degrees(np.arctan2(h, L)); deck = join(*m).turn(a, 0, 0).move(0, h / 2 - .02, 0); sup = [box(.15, h * k, .15, DARKW, .02, 'wood', (x, 0, z)) for z, k in ((1.34, .88), (.45, .58)) for x in (-1.34, 0, 1.34)] + [box(3.0, .13, .10, DRIFT2, .02, 'wood', (0, .42, 1.38)), beam((-1.34, .06, 1.40), (0, .72, 1.40), .09, .06, DRIFT2), beam((1.34, .06, 1.40), (0, .72, 1.40), .09, .06, DRIFT2)]
    ch = [box(.80, .014, .17, CORAL if z > -.5 else CREAM, .004, 'plain', (sx * .28, 0, 0)).turn(0, sx * 34, 0).move(0, .012, z) for z in (-.85, -.05, .75) for sx in (-1, 1)]; chev = join(*ch).turn(a, 0, 0).move(0, h / 2 + .035, 0).set(glow=.2); sd = [blob((.52, .07, .22), (.84, .74, .54), (x, -.02, -1.50), 1, .16, 2, i, mat='plaster').vary(.05) for i, x in enumerate((-1.25, .15, 1.30))]; return join(deck, *sup, chev, *sd)
# ---------- along the road and further off
def canopy(rad, drop, cols, n=8, seg=4, rows=(.02, .34, .68, 1.0), val=.17):
    """the roof of an umbrella, its top at 0: n fields between the ribs, a border with pointed flaps"""
    m = n * seg; u = np.arange(m, -1, -1); th = u / m * 2 * pi; b = np.abs(sin(pi * u / seg)); P = A([np.stack([cos(th) * rad * t * (1 - .075 * b * t), -drop * (.30 * t + .70 * t * t) - .035 * b * t, sin(th) * rad * t * (1 - .075 * b * t)], 1) for t in rows]); C = A([cols[((m - 1 - j) // seg) % len(cols)] for j in range(m)], float)[None]; o = [tiles(P, C, 'cloth', leaf=.28)]
    if val: e = P[-1]; o.append(tiles([e, e * V(1.015, 1, 1.015) - np.stack([0 * b, val * (.45 + .55 * np.abs(sin(pi * u / 2))), 0 * b], 1)], C * .97, 'cloth', leaf=.28))
    return join(*o)
def towel(w, l, cols): xs = np.linspace(-w / 2, w / 2, len(cols) + 1); return tiles([[(x, .035 + .014 * sin(x * 8 + z * 5), z + .02 * sin(x * 5)) for x in xs] for z in np.linspace(-l / 2, l / 2, 5)], A(cols, float)[None], 'cloth')
def chair(c=NAVY, c2=CREAM):
    """a folding deck chair with a striped seat"""
    W = PLANK; o = [beam((s * .38, 0, -.50), (s * .38, 1.12, .55), .055, .07, W) for s in (-1, 1)] + [beam((s * .325, 0, .48), (s * .325, .52, -.56), .05, .06, tone(W, .92)) for s in (-1, 1)] + [beam((s * .43, .02, .66), (s * .43, .66, .13), .04, .05, tone(W, .85)) for s in (-1, 1)] + [tube([[-.42, y, z], [.42, y, z]], r, W, 6, 'wood') for y, z, r in ((1.10, .53, .032), (.51, -.55, .032), (.03, .66, .022), (.03, .46, .022))]; xs = np.linspace(.315, -.315, 8); o.append(tiles([[(x, y, z) for x in xs] for z, y in line([(.53, 1.13), (.25, .72), (.00, .43), (-.22, .33), (-.40, .38), (-.56, .54)], 9)], rows_((c, c2), 7)[None], 'cloth', leaf=.25)); return dict(mesh=join(*o), meta=dict(two=1))
def umbrella(c, c2, seed=0, lounge=None):
    def f():
        H = 2.6; u = join(tube([[0, -.2, 0], [0, H, 0]], .042, tone(PLANK, 1.12), 7, 'wood'), canopy(1.66, .68, (c, c2)).move(0, H, 0), lathe([(.05, 0), (.065, .06), (.03, .13), (0, .15)], c2, 7).move(0, H - .02, 0), *[beam((0, H - .62, 0), (cos(a) * .92, H - .36, sin(a) * .92), .02, .02, tone(PLANK, .9), bevel=0) for a in np.arange(8) / 8 * 2 * pi]).turn(8, 0, -7); o = [u, blob((.30, .08, .27), (.86, .77, .59), (0, .0, 0), 1, .15, 2, seed, mat='plaster')]
        if lounge: o += [chair(*lounge)['mesh'].turn(0, -16, 0).move(.62, 0, .10), ball(.21, [CORAL, CREAM, TURQ, CREAM, SUN, CREAM], 2, 6, gloss=.4).turn(30, 0, 20).move(-.55, .20, -.42)]
        else: o += [towel(.86, 1.75, (c, c2, c, c2, c, c2)).turn(0, 14, 0).move(.58, 0, -.05), box(.42, .15, .24, c2, .06, 'cloth', (.36, .05, .62), sharp=80), lathe([(.19, 0), (.21, .22), (.17, .36), (.16, .36), (.18, .20), (0, .06)], (.86, .68, .42), 11, 'straw', sharp=60).move(-.50, 0, -.25), rope([[-.66, .32, -.25], [-.60, .55, -.25], [-.40, .55, -.25], [-.34, .32, -.25]], .018, 7, CORAL, 4), scallop(.10).move(-.35, 0, -.62)]
        return dict(mesh=join(*o), meta=dict(two=1, aofar=2.6))
    return f
def cone_(r, h, y, k=2.0):
    """a big ice-cream in a waffle cone, k scoops"""
    p = [(.03 + (r - .03) * t, y + h * t) for t in np.linspace(0, 1, 6)]; w = bands(p, [(.90, .66, .36)], 12, 'straw'); w = tiles(np.stack([np.stack([cos(a) * q, a * 0 + yy, sin(a) * q], 1) for q, yy in p for a in [np.linspace(0, 2 * pi, 13)]]), A([[(.93, .70, .40) if (i + j) % 2 else (.76, .50, .25) for j in range(12)] for i in range(5)])); return join(w, ring(r, .045, ((.90, .66, .36),) * 6, 2, 5).turn(90, 0, 0).move(0, y + h, 0), pebble(r * 1.12, r * 1.05, r * 1.12, PINK, 1, 11).set(mat='plaster', gloss=.25).move(0, y + h + r * .45, 0), pebble(r * .92, r * .92, r * .92, (.97, .92, .80), 2, 10).set(mat='plaster', gloss=.25).move(.02, y + h + r * 1.55, 0), blob(r * .26, (.86, .13, .16), (.03, y + h + r * 2.52, 0), 1, gloss=.9), tube([[.10, y + h + r * 1.6, .05], [.32, y + h + r * 2.9, .10]], .045, (.80, .54, .28), 6, 'straw'))
def cart():
    """an ice-cream cart with a striped awning"""
    y0 = .44; o = [boards(2.0, .90, 10, (PINK, CREAM)).turn(0, r, 0).move(0, y0, z) for r, z in ((0, -.52), (180, .52))] + [boards(1.04, .90, 5, (PINK, CREAM)).turn(0, 90 * s, 0).move(-s * 1.0, y0, 0) for s in (-1, 1)] + [box(2.10, .10, 1.16, tone(PLANK, .9), .02, 'wood', (0, y0 - .06, 0)), box(2.26, .09, 1.34, PLANK, .03, 'wood', (0, y0 + .90, 0)), box(.10, .40, .10, DARKW, .015, 'wood', (-.80, 0, -.42)), box(.10, .40, .10, DARKW, .015, 'wood', (.80, 0, -.42))]
    for s in (-1, 1): o += [ring(.43, .045, (DARKW,) * 8, 2, 5).turn(0, 90, 0).move(s * 1.10, .46, .12), tube([[s * 1.02, .46, .12], [s * 1.17, .46, .12]], .085, SUN, 9, sharp=40)] + [box(.045, .80, .045, CREAM, 0, 'wood', (0, -.40, 0)).turn(a, 0, 0).move(s * 1.10, .46, .12) for a in (0, 60, 120)]
    o += [tube([[sx * .98, y0 + .94, sz * .52], [sx * .98, 2.66, sz * .52]], .038, CREAM, 6, 'wood') for sx in (-1, 1) for sz in (-1, 1)]; xs = np.linspace(-1.24, 1.24, 12); o.append(tiles([[(x, y, z) for x in xs] for z, y in ((-.86, 2.50), (-.42, 2.76), (0, 2.90), (.42, 2.76), (.86, 2.50))], rows_((MINT, CREAM), 11)[None], 'cloth', leaf=.25)); o += [valance(2.48, 11, .24, (MINT, CREAM)).turn(0, r, 0).move(0, 2.50, z) for r, z in ((0, -.86), (180, .86))]
    o += [join(lathe([(.17, 0), (.18, .17), (.15, .17), (0, .12)], STEEL, 11, gloss=.7, sharp=40), blob((.155, .11, .155), c, (0, .16, 0), 1, .08, 3, i)).move(-.72 + .40 * i, y0 + .99, -.30) for i, c in enumerate(((.96, .60, .66), (.97, .92, .78), (.60, .84, .72), (.62, .40, .28)))] + [lathe([(.02, -.02 + .10 * i), (.10, .24 + .10 * i), (.08, .24 + .10 * i), (0, .15 + .10 * i)], (.90, .66, .36), 8, 'straw').move(.86, y0 + 1.0, -.20) for i in range(3)] + [cone_(.27, .80, 2.84).turn(0, 0, -7), lay(star(.24, SUN, (1, .93, .66)), (0, .92, -.60), (0, 0, -1), 18)]; return dict(mesh=join(*o), meta=dict(two=1, aofar=2.8))
def hut(c, c2, door, roof, seed=0, fl=True):
    """one beach hut of striped boards on short legs"""
    W, D, H, G, y = 2.6, 2.8, 2.15, 1.10, .62; q = R(seed); gab = lambda x: H + G * (1 - np.abs(x) / (W / 2)); o = [boards(W, gab, 12, (c, c2), seed=seed).move(0, y, -D / 2), boards(W, gab, 12, (c, c2), seed=seed).turn(0, 180, 0).move(0, y, D / 2)] + [boards(D, H, 12, (c, c2), seed=seed + 1).turn(0, 90 * s, 0).move(-s * W / 2, y, 0) for s in (-1, 1)]
    o += [box(W + .5, .13, D + 1.5, DRIFT, .03, 'wood', (0, y - .13, -.55), grain='x')] + [tube([[x, -.7, z], [x, y - .08, z]], .10, DRIFT2, 7, 'wood') for x in (-1.3, 0, 1.3) for z in (-1.95, 1.1)]; sl = np.hypot(W / 2 + .30, G * (W / 2 + .30) / (W / 2)); an = np.degrees(np.arctan2(G, W / 2))
    for s in (-1, 1): o += [box(sl / 5 + .04, .075, D + 1.0, tone(roof, q.uniform(.92, 1.08)), 0, 'wood', (0, 0, 0), grain='z').turn(0, 0, -s * (an - 2.5)).move(s * (W / 2 + .30) * (i + .5) / 5, y + H + G - G * (W / 2 + .30) / (W / 2) * (i + .5) / 5 + .05, -.22) for i in range(5)] + [beam((0, y + H + G + .10, -D / 2 - .72), (s * (W / 2 + .34), y + H + G + .10 - G * (W / 2 + .34) / (W / 2), -D / 2 - .72), .08, .17, CREAM), tube([[s * (W / 2 + .12), y, -D / 2 - .68], [s * (W / 2 + .12), y + H - .05, -D / 2 - .68]], .055, CREAM, 6, 'wood')]
    f = -D / 2 - .06; e = [box(1.02, 1.74, .07, CREAM, .02, 'wood', (0, y, f)), box(.84, 1.64, .08, door, 0, 'wood', (0, y, f - .02)), box(.62, .52, .03, tone(door, 1.22), 0, 'wood', (0, y + .16, f - .05)), lathe([(.20, 0), (.20, .02), (0, .025)], (.62, .80, .88), 11, gloss=.9).turn(-90, 0, 0).move(0, y + 1.22, f - .055), ring(.21, .032, (CREAM,) * 6, 2, 4).move(0, y + 1.22, f - .06), blob(.035, (.92, .78, .40), (.32, y + .82, f - .08), 0, gloss=.7), ring(.23, .035, (CREAM,) * 6, 2, 4).move(0, y + H + .28, f), lathe([(.22, 0), (0, .01)], (.40, .55, .66), 11, gloss=.8).turn(-90, 0, 0).move(0, y + H + .28, f)]
    t = np.linspace(-1, 1, 9)[:, None]; g = lambda z: flags(t * A((W / 2 + .10, 0, 0)) + A((0, y + H - .12, z)) - (1 - t * t) * A((0, .20, 0)), (CORAL, CREAM, SUN, CREAM, TURQ), .26, .30)
    if fl: e.append(ring(.25, .07, (CORAL, CREAM) * 4, 2, 6).move(-.93, y + 1.05, f - .04))
    o += e + [blob(.10, SUN, (0, y + H + G + .20, -D / 2 - .72), 1), g(-D / 2 - .74)] + [m.copy().turn(0, 180, 0) for m in e] + [g(-D / 2 - .30).turn(0, 180, 0)] + [beam((0, y + H + G + .10, D / 2 + .30), (sx * (W / 2 + .34), y + H + G + .10 - G * (W / 2 + .34) / (W / 2), D / 2 + .30), .08, .17, CREAM) for sx in (-1, 1)]
    o += [box(1.3 - .1 * i, .10, .30, tone(DRIFT, .94), 0, 'wood', (0, y - .24 - .20 * i, -2.12 - .26 * i)) for i in range(2)] + [box(1.2, .10, .34, tone(DRIFT, .94), 0, 'wood', (0, y - .26, D / 2 + .62))]
    return join(*o)
def huts():
    """three beach huts in a row"""
    b = board(2.1, .56, SUN, CREAM, 1, .06, 8).turn(8, 0, 6).move(1.72, .0, -1.9); return dict(mesh=join(hut(MINT, CREAM, (.94, .46, .40), (.86, .46, .40), 1, False).move(-3.45, 0, .25), hut(PINK, CREAM, (.18, .58, .62), (.34, .62, .66), 2).move(0, 0, -.1), hut(SKYB, CREAM, (.96, .76, .30), (.92, .72, .38), 3, False).move(3.45, 0, .2), b).turn(0, 90, 0), meta=dict(two=1, aofar=3.5))
def lighthouse():
    """red and white, on its own rock: stands on land and in the sea"""
    q = R(5); W, RD = CREAM, (.86, .20, .16); Y = np.linspace(1.15, 7.0, 6); rad = lambda y: 1.32 - .50 * ((y - 1.15) / 5.85) ** .85; o = []
    for i in range(5): ys = np.linspace(Y[i], Y[i + 1], 3); o.append(lathe([(rad(y), y) for y in ys], (RD, W)[i % 2], 20, 'plaster', sharp=60))
    o += [lathe([(1.62, .55), (1.60, .98), (1.50, 1.06), (1.34, 1.18)], (.70, .68, .66), 20, 'stone', sharp=40), lathe([(.82, 6.86), (.96, 7.02), (1.22, 7.10), (1.24, 7.22), (.60, 7.24)], W, 20, 'plaster', sharp=40), bands([(.60, 7.22), (.62, 7.50)], [RD], 16, 'plaster'), lathe([(.55, 7.5), (.55, 8.22)], (1.0, .92, .66), 12, glow=.55, gloss=.6), lathe([(.86, 8.20), (.84, 8.28), (.66, 8.56), (.36, 8.80), (.12, 8.90), (0, 8.92)], RD, 16, 'plaster', sharp=60, gloss=.2), lathe([(.86, 8.20), (.50, 8.19)], tone(RD, .7), 16), blob(.10, (.92, .78, .40), (0, 8.98, 0), 1, gloss=.7), tube([[0, 8.9, 0], [0, 9.55, 0]], .02, (.40, .42, .46), 5)] + [box(.06, .76, .06, W, 0, 'wood', (cos(a) * .58, 7.48, sin(a) * .58)) for a in np.arange(8) / 8 * 2 * pi]
    o += [ring(1.17, .025, (W,) * 6, 3, 4).turn(90, 0, 0).move(0, y, 0) for y in (7.48, 7.70)] + [box(.045, .50, .045, W, 0, 'wood', (cos(a) * 1.17, 7.22, sin(a) * 1.17)) for a in np.arange(12) / 12 * 2 * pi]
    for a, y in ((20, 2.95), (-38, 4.6), (15, 6.0)): r = rad(y + .3); o += [box(.46, .66, .16, W, .03, 'wood', (0, y, -r - .01)).turn(0, a, 0), box(.32, .50, .18, (.30, .48, .60), .02, 'plain', (0, y + .08, -r - .02), gloss=.9).turn(0, a, 0)]
    r = rad(1.6); o += [box(.98, 1.62, .30, W, .05, 'wood', (0, 1.06, -r - .02)), box(.74, 1.44, .34, (.14, .52, .58), .04, 'wood', (0, 1.06, -r - .04)), blob(.045, (.92, .78, .40), (.24, 1.72, -r - .22), 0, gloss=.7), box(1.2, .14, .60, (.72, .69, .66), .04, 'stone', (0, .92, -r - .40)), box(1.3, .16, .60, (.68, .65, .62), .04, 'stone', (0, .68, -r - .70))]
    h = [box(1.7, 1.15, 1.7, W, .04, 'plaster', (2.0, .55, .25)), box(.44, .52, .10, (.30, .48, .60), .02, 'plain', (2.0, 1.0, -.62), gloss=.9), box(.60, .08, .16, RD, .02, 'wood', (2.0, .90, -.64)), box(.30, .55, .30, (.78, .74, .70), .03, 'brick', (2.45, 1.95, .55))] + [box(1.22, .10, 2.05, RD, .03, 'brick', (0, 0, 0)).turn(0, 0, -s * 38).move(2.0 + s * .44, 1.98, .25) for s in (-1, 1)] + [Mesh([(2 - .85, 1.68, z), (2 + .85, 1.68, z), (2, 2.36, z)], [(0, 2, 1) if z < 0 else (0, 1, 2)], W, 'plaster', [(0, 0), (1.7, 0), (.85, .7)]) for z in (-.60, 1.10)]
    for i in range(13): a = i / 13 * 6.28 + q.uniform(-.1, .1); d = 1.75 + .55 * (i % 2) + (.85 if cos(a) > .35 else 0); k = q.uniform(.62, 1.0); o.append(blob((k, k * .72, k * .9), tone((.55, .52, .47), q.uniform(.82, 1.18)), (cos(a) * d, .06 + .16 * (1 - i % 2), sin(a) * d * .92), 1, .24, 1.6, i, mat='stone', sharp=48))
    o.append(blob((2.7, .75, 1.9), (.58, .55, .50), (.55, .0, .05), 2, .12, 1.5, 3, mat='stone', sharp=60)); return dict(mesh=join(*o, *h), meta=dict(aofar=3.5, halo=[(0, 7.86, 0, 1.7, (1.0, .74, .34))]))
def boat():
    """a small wooden sailing boat: lies on the sand or floats"""
    x = np.linspace(-2.1, 2.5, 10); t = (x + 2.1) / 4.6; b = .86 * np.maximum(0, 1 - np.maximum(0, (t - .42) / .58) ** 2.4) ** .75 * (1 - .32 * np.maximum(0, (.42 - t) / .42) ** 1.6) + .015; g = .80 + .42 * t ** 3 + .08 * (1 - t) ** 2; kl = -.02 + .62 * np.maximum(0, (t - .70) / .30) ** 2 + .10 * np.maximum(0, (.15 - t) / .15); u = A((0, .28, .50, .73, .89, 1.0)); s_ = np.concatenate([-u[::-1], u[1:]]); w = np.abs(s_); P = np.stack([np.repeat(x[:, None], 11, 1), kl[:, None] + (g - kl)[:, None] * (1 - cos(w * pi / 2)) ** .9, np.sign(s_) * b[:, None] * sin(w * pi / 2) ** .8], 2); C = [TURQ, CREAM, CORAL, CORAL, CORAL] + [CORAL, CORAL, CORAL, CREAM, TURQ]
    o = [tiles(P, A(C, float)[None], 'plaster', gloss=.18), sheet((P * V(1, 1, .92) + V(0, .05, 0))[:, ::-1], (.72, .55, .38), 'wood')]; p0 = P[0]; o.append(Mesh(np.concatenate([p0, [[x[0], .62, 0]]]), [(i, 11, i + 1) for i in range(10)] + [(10, 11, 0)], CREAM, 'wood', np.concatenate([p0, [[0, .62, 0]]])[:, [2, 1]])); o += [tube(np.stack([x, g + .01, s * b], 1), .045, (.62, .43, .28), 5, 'wood') for s in (-1, 1)]; o += [box(.26, .05, 2 * np.interp(a, x, b) * .9, PLANK, .015, 'wood', (a, .54, 0), grain='z') for a in (-1.35, -.45, .95)]
    m = .42; o += [tube([[m, .05, 0], [m - .02, 2.6, 0], [m - .06, 5.1, 0]], [.065, .055, .038], (.70, .50, .33), 7, 'wood'), tube([[m, 1.22, 0], [-1.85, 1.26, .30]], .042, (.70, .50, .33), 6, 'wood'), box(.05, .95, .30, (.62, .43, .28), .015, 'wood', (-2.16, .02, 0)).turn(0, 90, 0, (-2.16, 0, 0)), beam((-2.1, .92, 0), (-1.45, 1.0, .05), .05, .05, (.62, .43, .28))]
    V_, U_ = np.linspace(0, 1, 8), np.linspace(0, 1, 5); M = [[(m - .05 - .05 * v - 2.15 * (1 - v) ** .85 * a, 1.30 + 3.55 * v + .06 * a, .30 * a * (1 - v) + .30 * sin(pi * a * .85) * (1 - v) ** .6) for a in U_] for v in V_]; o.append(tiles(M, A([CREAM, CREAM, CORAL, CREAM, CORAL, CREAM, CREAM], float)[:, None], 'cloth', leaf=.35)); J = [[(2.42 - 1.98 * v - (1.62 * (1 - v)) * a, 1.22 + 3.15 * v + .10 * a, .24 * sin(pi * a) * (1 - v) + .16 * a * (1 - v)) for a in (0, .33, .67, 1)] for v in np.linspace(0, 1, 6)]; o.append(tiles(J, A([CREAM, CREAM, CREAM, CREAM, TURQ], float)[:, None], 'cloth', leaf=.35)); o += [tube([[2.48, 1.22, 0], [m - .05, 4.45, 0]], .012, ROPE, 3), Mesh([(m - .06, 5.08, 0), (m - .06, 4.84, 0), (m - .70, 4.98, .06)], [(0, 1, 2)], SUN, 'cloth', nn=[(0, .2, -1)] * 3, leaf=.4).swayby(lambda v: np.clip(m - v[:, 0], 0, 1)), ring(.21, .062, (CORAL, CREAM) * 4, 2, 6).move(-1.0, .66, -.90), wound(.10, .57, 3, .05).move(1.35, 0, 0)]
    return dict(mesh=join(*o), meta=dict(two=1, aofar=2.6))
def pier():
    """a landing stage: starts at the bank and runs out to -X, over the water"""
    q = R(7); o = []; y = .34
    for i in range(31): x = 1.3 - .31 * i; w = 1.0 if x > -6.2 else 1.75; o.append(box(.285, .075, w * 2 * q.uniform(.97, 1.03), tone(DRIFT, q.uniform(.84, 1.08)), .0, 'wood', (x, y, q.uniform(-.03, .03)), grain='z').turn(0, q.uniform(-1, 1), 0, (x, 0, 0)))
    o += [box(9.4, .12, .12, DRIFT2, .0, 'wood', (-3.3, y - .12, z)) for z in (-.8, .8)]; X = (.6, -1.6, -3.8, -6.0); tp = y + .98
    def post(x, z, h=tp): return [tube([[x, -2.6, z], [x + .02, h, z]], [.125, .11], (.58, .47, .38), 7, 'bark'), lathe([(.13, h - .02), (.12, h + .06), (0, h + .10)], CREAM, 7, 'plaster')]
    for z in (-1.02, 1.02):
        for x in X: o += post(x, z)
        o += [rope([[a + (b - a) * t, tp - .14 - .26 * (1 - (2 * t - 1) ** 2), z] for t in np.linspace(0, 1, 6)], .032, k=4) for a, b in zip(X[:-1], X[1:])]
    for z in (-1.78, 1.78): o += post(-8.05, z) + post(-6.35, z, y + .3); o.append(rope([[-8.05 + 1.7 * t, tp - .14 - .72 * t - .10 * sin(pi * t), z] for t in np.linspace(0, 1, 5)], .032, k=4))
    lamp = join(tube([[0, y, 0], [0, 2.3, 0]], .05, DARKW, 6, 'wood'), box(.24, .30, .24, (1, .88, .56), .02, at=(0, 2.34, 0), glow=.45), lathe([(.24, 2.64), (.08, 2.80), (0, 2.82)], CORAL, 8), box(.28, .05, .28, CORAL, .01, at=(0, 2.30, 0))).move(-7.9, 0, .9); o += [lamp, gullsit().turn(0, 60, 0).move(-6.0, tp + .08, -1.02), ring(.26, .07, (CORAL, CREAM) * 4, 2, 7).move(-3.8, tp - .32, -1.18), wound(.13, y + .1, 4, .07).move(.6, 0, -1.02)]; o += [lathe([(.30, y + .07), (.35, y + .38), (.30, y + .70), (.26, y + .70), (0, y + .64)], (.60, .40, .26), 12, 'wood', sharp=50).move(-7.5, 0, -1.2)]; return dict(mesh=join(*o), meta=dict(aofar=2.4))
def sign():
    """two painted arrows on a post of driftwood"""
    def arrow(L, h, c, dirx): p = A([(-L * .5, 0), (L * .32, 0), (L * .56, h / 2), (L * .32, h), (-L * .5, h), (-L * .38, h / 2)]) * V(dirx, 1); n = 6; T = [(5, 0, 1), (5, 1, 2), (5, 2, 3), (5, 3, 4)]; v = np.concatenate([np.c_[p, np.full(n, -.035)], np.c_[p, np.full(n, .035)]]); k = dirx > 0; f = [t[::-1] if k else t for t in T] + [tuple(n + i for i in (t if k else t[::-1])) for t in T]; f += [z if k else z[::-1] for i in range(n) for j in [(i + 1) % n] for z in ((i, j, n + j), (i, n + j, n + i))]; m = Mesh(v, f, c, 'wood', v[:, [1, 0]]); ch = [box(.05, h * .46, .014, CREAM, 0, at=(dirx * (-.12 + .20 * i), h / 2 - (h * .23 if s < 0 else h * .23), -.044)).turn(0, 0, s * dirx * 32, (dirx * (-.12 + .20 * i), h / 2, 0)).move(0, s * h * .16, 0) for i in range(3) for s in (-1, 1)]; return join(m, *ch)
    return join(tube([[0, -.1, 0], [.03, .8, .02], [-.02, 1.72, 0]], [.10, .085, .075], DRIFT, 8, 'wood'), arrow(1.25, .36, TURQ, 1).turn(0, 0, 3).move(.12, 1.16, -.13), arrow(1.10, .32, CORAL, 1).turn(0, 8, -4).move(.10, .70, -.13), wound(.082, 1.54, 3, .045, n=8), lay(star(.15), (-.42, 1.40, -.19), (0, 0, -1), 10), pebble(.20, .12, .18, (.62, .60, .60), 1, 9).move(.18, .05, -.10), pebble(.14, .09, .13, (.86, .82, .74), 2, 9).move(-.16, .03, -.14))
def ropes():
    """a low fence of posts and ropes along the path"""
    o = [tube([[x, -.12, 0], [x + .015, .72, 0]], [.085, .07], tone(DRIFT, k), 7, 'wood').turn(r, 0, r * .7, (x, 0, 0)) for x, k, r in ((-1.85, .95, 2), (0, 1.02, -3), (1.85, .92, 1.5))]
    for a in (-1.85, 0): o.append(rope([[a + 1.85 * t, .60 - .20 * (1 - (2 * t - 1) ** 2), 0] for t in np.linspace(0, 1, 8)], .030, k=5))
    return join(*o, wound(.075, .55, 2, .05, n=7).move(0, 0, 0), wound(.08, .55, 2, .05, n=7).move(-1.84, 0, 0))
def shrub(seed, cin=(.20, .36, .13), cout=(.60, .74, .30), cell='round', h=.8, r=.85, n=150, fl=None, size=.50):
    def f():
        q = R(seed); L = [((0, h * .45, 0), (r * .8, h * .62, r * .76))] + [((cos(a) * r * .48, h * .32, sin(a) * r * .46), (r * .50, h * .46, r * .5)) for a in np.linspace(0, 6.28, 5)[:-1] + .5]; m = crown(L, n, size, cin, cout, seed, cell, sway=.14); m.v[:, 1] = np.maximum(m.v[:, 1], 0); g = crown(L, n // 4, size * 1.7, cin, cout, seed, cell, sway=.14); o = [m]; k = [g]
        if fl: 
            D = [(a, q.uniform(.15, 1.25)) for a in np.arange(12) / 12 * 6.28]; P = A([(cos(a) * cos(e) * r * .98, h * .36 + sin(e) * h * .74, sin(a) * cos(e) * r * .95) for a, e in D]); N = unit(P - (0, h * .25, 0)); o += [lay(bloom(q.uniform(.15, .20), fl[i % len(fl)]), P[i], N[i] + q.normal(size=3) * .2, q.uniform(0, 360)).set(sway=.14) for i in range(12)]; k.append(cards(P[::2] + N[::2] * .05, N[::2], .40, A([fl[i % len(fl)] for i in range(6)]), 'blossom', 2, sway=.14))
        return dict(mesh=join(*o), far=join(*k), meta=dict(two=1, leafy=1))
    return f
def oats(seed=1, n=9):
    """sea oats: tall dry stems with hanging golden ears"""
    def f():
        q = R(seed); o = [blades(16, .72, (.46, .50, .20), (.80, .76, .42), seed, .026, .6, 2, .14)]; g = []
        for i in range(n):
            a, h = q.uniform(0, 6.28), q.uniform(.95, 1.45); d = A((cos(a), 0, sin(a))); b = d * q.uniform(0, .14); e = b + d * .30 + (0, h, 0); s = A((-sin(a + .6), 0, cos(a + .6))) * .011; p = line([b, b + d * .06 + (0, h * .55, 0), e], 4); o.append(sheet(np.stack([p - s, p + s], 1), (.78, .70, .40), nn=(0, .6, -.5), leaf=1).swayby(lambda v, h=h: np.clip(v[:, 1] / h, 0, 1) ** 1.5 * .8)); k = 13; t = np.linspace(0, 1, k); c = e + d * (.24 * t)[:, None] + A((0, 1, 0)) * (.05 * sin(t * 3) - .26 * t ** 1.6)[:, None]; nn = np.stack([sin(t * 40 + i), t * 0 + .3, cos(t * 40 + i)], 1); o.append(leaves(c, nn, .105, A([(.93, .76, .42)] * k) * q.uniform(.85, 1.08, (k, 1)), seed + i, aspect=1.9, sway=.8, droop=.5))
        return dict(mesh=join(*o), meta=dict(two=1, noshade=1, max=90, nolod=1))
    return f
def tuft(seed=2, n=26, h=.66, c0=(.40, .46, .18), c1=(.80, .80, .44)): return lambda: dict(mesh=blades(n, h, c0, c1, seed, .030, .62, 2, .13), meta=dict(two=1, noshade=1, max=90, nolod=1))
def agave(): return dict(mesh=join(blades(15, 1.0, (.26, .44, .36), (.66, .80, .62), 3, .085, .75, 3, .05, .05), blades(9, .80, (.32, .50, .40), (.72, .84, .66), 4, .075, .30, 3, .04, .05)), meta=dict(two=1, nolod=1))
def shells():
    return dict(mesh=join(scallop(.17, ribs=5).turn(0, 160, 0), scallop(.12, (.97, .92, .84), (.80, .58, .60), 4).turn(0, 60, 8).move(.30, 0, .10), whelk(.38).turn(0, 40, 0).move(-.26, 0, .14), blob((.09, .05, .08), (.86, .84, .80), (-.20, .02, -.20), 0, .1, 3, 2), blob((.07, .045, .06), (.54, .55, .57), (.38, .02, -.16), 0, .1, 3, 3)), meta=dict(noshade=1, max=70))
def starfish(): return dict(mesh=join(star(.27), star(.15, (.80, .28, .40), (.98, .66, .66)).turn(0, 40, 0).move(.36, 0, .20), scallop(.09, ribs=4).move(-.28, 0, .22)), meta=dict(noshade=1, max=70))
def stones():
    q = R(4); return join(*[pebble(r, r * .62, r * .86, c, i, 11 if i < 2 else 8).turn(0, i * 70, 0).move(x, r * .38, z) for i, (r, c, x, z) in enumerate(((.52, (.60, .58, .56), 0, 0), (.34, (.84, .80, .72), .62, -.14), (.28, (.46, .46, .48), -.52, -.24), (.20, (.76, .56, .46), .24, -.52), (.15, (.90, .88, .84), -.22, -.52)))], barnacles(pebble(.52, .32, .45, (.5, .5, .5), 0, 11).move(0, .20, 0), 6, 2, lambda v, n: (v[:, 1] > .2) & (n[:, 2] < -.2)))
def drift():
    """washed-up wood with a tuft of grass"""
    b = [tube(line(p, 6), [r, r * 1.05, r * .9, r * .8, r * .6, r * .25], tone(DRIFT, k), 7, 'wood') for p, r, k in (([[-.95, .06, .1], [-.2, .13, -.04], [.5, .16, .06], [1.0, .34, .0]], .11, 1.0), ([[.10, .10, .0], [.30, .34, .16], [.62, .62, .20]], .065, .92), ([[-.60, .05, -.36], [.1, .08, -.30], [.72, .05, -.42]], .07, .86))]; return dict(mesh=join(*b, blades(12, .5, (.42, .48, .20), (.80, .80, .44), 5, .028, .6, 2, .10).move(-.5, 0, .22), scallop(.11).turn(0, 200, 0).move(.05, 0, -.52)), meta=dict(two=1, max=110))
def balloon():
    n = 24; pr = line([(.42, 0), (.80, .62), (1.62, 1.65), (2.32, 2.9), (2.5, 4.0), (2.22, 5.1), (1.45, 6.0), (.55, 6.45), (0.01, 6.55)], 10); a = np.linspace(0, 2 * pi, n + 1); C = [[(CORAL, CREAM, TURQ, CREAM)[((j + i) // 3) % 4] for j in range(n)] for i in range(9)]; C[4] = [SUN] * n; m = tiles(np.stack([cos(a) * pr[:, :1], np.repeat(pr[:, 1:2], n + 1, 1), sin(a) * pr[:, :1]], 2), A(C), 'cloth', leaf=.2); return dict(mesh=join(m, box(1.0, .72, 1.0, (.74, .54, .34), .07, 'cloth', (0, -1.78, 0)), box(1.10, .11, 1.10, (.56, .38, .24), .04, 'wood', (0, -1.09, 0)), *[tube([[sx * .44, -1.05, sz * .44], [sx * .34, .1, sz * .34]], .022, ROPE, 4) for sx in (-1, 1) for sz in (-1, 1)], flags([(cos(t) * .62, -1.12, sin(t) * .62) for t in np.linspace(0, 6.283, 9)], (SUN, CREAM), .34, .30)), meta=dict(ground=False, two=1))
def kite():
    """a kite with a long tail"""
    v = [(0, 1.05, 0), (-.74, .22, .05), (0, -1.10, 0), (.74, .22, .05), (0, .22, -.20)]; o = [Mesh([v[4], v[a], v[b]], [(0, 1, 2)], c, 'cloth', [(0, 0), (.8, 0), (0, .8)], leaf=.45) for a, b, c in ((0, 1, CORAL), (1, 2, SUN), (2, 3, CORAL), (3, 0, CREAM))]; o += [tube([v[0], v[4], v[2]], .018, PLANK, 4), tube([v[1], v[4], v[3]], .018, PLANK, 4)]; p = line([(0, -1.10, 0), (.24, -1.7, .10), (-.16, -2.4, .22), (.28, -3.1, .30), (-.10, -3.8, .46), (.20, -4.4, .60)], 19); t = np.linspace(0, 1, 19); s = np.stack([.045 * cos(t * 9), 0 * t, .045 * sin(t * 9)], 1); o.append(tiles(np.stack([p - s, p + s], 1), rows_((TURQ, CREAM), 18)[:, None], 'cloth', leaf=.5)); o += [Mesh([p[i], p[i] + (a * .26, .10, .02), p[i] + (a * .26, -.12, -.02)], [(0, 1, 2)], c, 'cloth', leaf=.5) for i, c in ((3, SUN), (7, CORAL), (11, SUN), (15, CORAL)) for a in (-1, 1)]; m = join(*o); m.sway = np.clip((-.6 - m.v[:, 1]) / 3.6, 0, 1).astype(F) * .9; return dict(mesh=m.turn(-34, 0, 14), meta=dict(two=1, ground=False, noshade=1, nolod=1))
def gulls():
    """three gulls gliding side by side, heads to -Z"""
    def g(k, bank, up):
        b = lathe([(0, -.40), (.035, -.36), (.062, -.28), (.088, -.12), (.090, .06), (.055, .26), (.02, .42)], (.95, .945, .93), 7, sharp=85).turn(90, 0, 0); X = A((.05, .34, .68, .98, 1.28)); Y = A((.03, .16, .20, .13, .03)) + up * X; f, a = A((-.16, -.25, -.20, -.06, .14)), A((.16, .10, .10, .14, .19)); W = [tiles(np.stack([np.stack([s * X, Y, f + (a - f) * t], 1) for t in ((0, .4, 1) if s > 0 else (1, .4, 0))], 1), A([[(.64, .70, .77)] * 2] * 3 + [[(.17, .18, .22)] * 2])) for s in (-1, 1)]; return join(b, *W, Mesh([(0, .02, .30), (-.13, .02, .56), (.13, .02, .56)], [(0, 1, 2)], (.95, .945, .93)), lathe([(.022, 0), (0, .10)], (.97, .66, .18), 5).turn(-90, 0, 0).move(0, -.01, -.38), *[blob(.014, (.07, .06, .06), (s * .052, .02, -.31), 0) for s in (-1, 1)]).turn(0, 0, bank).scale(k)
    return dict(mesh=join(g(1, 14, 0), g(.86, -10, .10).move(1.9, .7, 1.2), g(.80, 22, -.06).move(-1.7, -.5, 1.7)).set(sway=.5), meta=dict(two=1, ground=False, noshade=1, noao=1, nolod=1, max=110))
def arch():
    """start and finish: two palm trunks, a bleached beam, flags, floats and shells"""
    q = R(9); W, H = 5.4, 4.5; o, g = [], []
    for s in (-1, 1):
        t, top = stem([[s * W, -.2, 0], [s * (W + .12), H * .5, .03], [s * W, H + .32, 0]], .25, .19, 15, 10, 1.4, sw=0, seed=3); o += [t, wound(.23, .95, 4, .08, n=10).move(s * (W + .06), 0, 0), wound(.215, H - .42, 4, .08, n=10).move(s * W, 0, 0)]; g.append(tube([[s * W, -.1, 0], [s * W, H + .3, 0]], [.27, .20], (.58, .50, .41), 6, 'bark'))
        fr = lambda k, sg, w: [frond((s * W, H + .34, .02), s * pi / 2 + a, e, 1.85 * l, w, 1.5, (.33, .50, .15), (.74, .84, .34), (s * W, H - .4, 0), sg, sw=0, more=.35) for a, e, l in ((0, .62, 1), (.75, .80, .95), (-.75, .80, .95), (1.55, 1.05, .8), (-1.55, 1.05, .8), (2.5, .85, .75), (-2.5, .85, .75), (.3, 1.25, .7))[:k]]; o += fr(8, 5, .92); g += fr(5, 3, 1.25)
        o += [blob(r, c, (s * W + dx * s, y, -.30), 1, gloss=.95, glow=.05) for r, c, dx, y in ((.19, (.20, .60, .62), -.10, 3.34), (.16, (.34, .68, .48), .20, 3.06), (.15, (.22, .50, .70), -.05, 2.78))] + [rope([[s * W, 3.9, -.24], [s * W + .05 * s, 3.3, -.34], [s * W, 2.66, -.30]], .020, 5, k=4)]; o += [pebble(.36, .22, .32, (.56, .58, .62), 2).move(s * (W + .36), .10, -.20), pebble(.26, .16, .22, (.86, .82, .74), 3, 10).move(s * (W - .30), .07, -.34), pebble(.20, .12, .18, (.74, .52, .42), 4, 9).move(s * (W + .10), .05, -.50), lay(star(.20), (s * W - .02, 1.75, -.25), (0, 0, -1), 12), board(2.1, .58, *((TURQ, CREAM, 0) if s < 0 else (SUN, CORAL, 0)), .065, 9).turn(9, 0, -s * 7).move(s * (W + .62), -.05, -.12)]
    c = lambda t: H + .30 - .30 * t * t; b = tube([[t * (W + .75), c(t), -.02] for t in np.linspace(-1, 1, 9)], .155, (.84, .78, .69), 9, 'wood').rough(.02, 1.5, 3); o.append(b); g.append(tube([[-W - .75, H, 0], [0, H + .3, 0], [W + .75, H, 0]], .16, (.82, .76, .67), 5, 'wood', caps=False)); T = np.linspace(-1, 1, 18); fl = flags([(t * (W - .30), H - .16 - .62 * (1 - t * t), -.10) for t in T], (CORAL, CREAM, TURQ, CREAM, SUN, CREAM, PINK, CREAM), .56, .56, .45); o += [fl, rope([(t * (W - .30), H - .15 - .62 * (1 - t * t), -.10) for t in np.linspace(-1, 1, 13)], .022, k=4)]; g.append(fl)
    k = 15; o += [bands([(0, -.13), (.09, -.10), (.125, 0), (.09, .10), (0, .13)], [cc, CREAM, CREAM, cc], 8, gloss=.3).turn(0, 0, 90 + q.uniform(-20, 20)).move(t * 4.5, c(t * .73) - .24 - .14 * np.abs(sin(t * 3 * pi / 2 * 2)), -.16) for t, cc in zip(np.linspace(-.92, .92, k), (CORAL, SUN, TURQ) * 5) if abs(t) > .22]; st = lay(star(.66, (.93, .40, .20), (1.0, .76, .44), .26), (0, H + .42, -.26), (0, .08, -1), 18); o.append(st); g.append(st); o += [lay(scallop(.42, *cc), (x, H + .34, -.24), (0, .1, -1), 180 + r) for x, r, cc in ((-.86, -26, ((.98, .86, .78), (.92, .50, .44))), (.86, 26, ((.98, .90, .80), (.84, .58, .62))))]; o += [frond((x, H + .38, .06), a, .95, 1.15, .58, .7, (.33, .50, .15), (.76, .86, .36), (0, H, 0), 4, sw=0, more=.2) for x, a in ((-.30, -1.5), (.30, 1.5), (-.7, -1.5), (.7, 1.5))] + [lay(bloom(.21, cc), (x, y, -.30), (dx, .3, -1), 40 * i) for i, (x, y, dx, cc) in enumerate(((-1.35, H + .30, -.3, CORAL), (-1.62, H + .20, -.4, (.98, .84, .86)), (1.35, H + .30, .3, CORAL), (1.62, H + .20, .4, (.98, .84, .86)), (-W, H + .12, 0, (.96, .30, .42)), (W, H + .12, 0, (.96, .30, .42))))]; return dict(mesh=join(*o), far=join(*g), meta=dict(two=1, leafy=1))
PROPS = dict(
    palmA=palm(1, [[(0, -.25, 0), (.18, 1.6, 0), (.75, 3.8, .10), (1.75, 5.7, .15)]]), palmB=palm(2, [[(0, -.25, 0), (-.55, 1.5, .05), (-.75, 3.6, .0), (-.25, 5.6, .10), (.75, 7.3, .10)]], L=3.25), palmC=palm(3, [[(0, -.25, 0), (-.35, 1.5, .10), (-1.15, 3.4, .2), (-2.15, 5.0, .3)], [(.10, -.25, 0), (.45, 1.2, -.1), (1.05, 2.6, -.2), (1.95, 3.8, -.4)]], L=2.9), palmD=youngpalm(),
    umbA=umbrella(CORAL, CREAM, 1), umbB=umbrella(TURQ, CREAM, 2, (CORAL, CREAM)), umbC=umbrella(SUN, CREAM, 3), chair=chair, cart=cart, huts=huts, lighthouse=lighthouse, boat=boat, pier=pier, sign=sign, ropes=ropes,
    shrub=shrub(1), hibA=shrub(2, (.16, .32, .10), (.44, .64, .22), 'broad', .95, .80, 150, [(.92, .20, .28)]), hibB=shrub(4, (.16, .32, .10), (.46, .66, .24), 'broad', .85, .80, 140, [(.98, .60, .66), (.99, .80, .42)]), oats=oats(), tuft=tuft(), agave=agave, shells=shells, starfish=starfish, stones=stones, drift=drift,
    rock0=rock0, rock1=rock1, rock2=rock2, rock3=rock3, block0=basketchair, block1=coolbox, block2=nutcrate, block3=surfrack, wall0=wall0, wall1=wall1, wall2=wall2, wall3=wall3, rail=rail, log0=log0, log1=log1, bush0=castle, bush1=foam, pot0=bucket, pot1=lambda: ball(.36, [CORAL, CREAM, SUN, CREAM, TURQ, CREAM], 3, 9, gloss=.45).turn(28, 0, 24).move(0, .355, 0), pot2=drinknut, pot3=duckring, roller=lambda: ball(.85, [CORAL, CREAM, TURQ, CREAM, SUN, CREAM, NAVY, CREAM], 3, 10, gloss=.45).turn(0, 0, 32), roller2=barrelroller, crab=crab, crab2=lambda: crab(True), swing=swing, frame=frame, ramp=ramp, arch=arch, balloon=balloon, kite=kite, gulls=gulls)
