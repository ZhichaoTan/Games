"""Tailor's tools: pictures painted in the room (every texel knows where on the body it lies), cloth grown out of the body, clean cuts with a hem, skirts with their own swinging bones."""
import numpy as np, colorsys
from numba import njit
import mesh as M
from mesh import Part, weld_ids, smooth_normals
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], 'f4') / 255
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
@njit(cache=True)
def _raster(T, U, A, W, H, out, hit):
    for t in range(len(T)):
        a, b, c = T[t]; x0, y0, x1, y1, x2, y2 = U[a, 0] * W, U[a, 1] * H, U[b, 0] * W, U[b, 1] * H, U[c, 0] * W, U[c, 1] * H
        d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(d) < 1e-9: continue
        for y in range(max(0, int(np.floor(min(y0, y1, y2) - 1.5))), min(H, int(np.ceil(max(y0, y1, y2) + 1.5)))):
            for x in range(max(0, int(np.floor(min(x0, x1, x2) - 1.5))), min(W, int(np.ceil(max(x0, x1, x2) + 1.5)))):
                px, py = x + .5, y + .5; u = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) / d; v = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) / d; w = 1 - u - v; m = min(u, v, w); q = 1 if m >= -1e-6 else 0
                # texels just outside a triangle are filled too (one or two texels), so that edges of islands have paint
                if q == 0:
                    if hit[y, x] > 0: continue
                    e = max(abs(d) ** .5, 1.); 
                    if m * e < -1.6: continue
                elif hit[y, x] == 2: continue
                hit[y, x] = 2 if q else 1
                for k in range(A.shape[1]): out[y, x, k] = A[a, k] * u + A[b, k] * v + A[c, k] * w
def noise3(P, f, seed=0):
    """smooth value noise -1..1"""
    q = P * f + np.array([13.1, 7.7, 3.3]) * (seed + 1); i = np.floor(q).astype('i8'); r = q - i; r = r * r * (3 - 2 * r); s = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): h = (i[..., 0] + a) * 374761393 + (i[..., 1] + b) * 668265263 + (i[..., 2] + c) * 2147483647 + seed * 1274126177; h = (h ^ (h >> 13)) * 1274126177; h = (h ^ (h >> 16)) & 0xffff; s = s + (h / 32767.5 - 1) * (r[..., 0] if a else 1 - r[..., 0]) * (r[..., 1] if b else 1 - r[..., 1]) * (r[..., 2] if c else 1 - r[..., 2])
    return s
class Canvas:
    """paint on part p. rgb, a, m(tint, glow, gloss); P, N: where a texel lies and faces in rest pose"""
    def __init__(s, p, size=1024, base=None, grey=.9):
        w, h = size if isinstance(size, tuple) else (size, size); s.p = p; arms = np.array([(p.J >= a) & (p.J <= b) for a, b in ((7, 9), (11, 13), (22, 51))]).any(0); legs = (p.J >= 14) & (p.J <= 21); X = np.concatenate([p.P, p.N, (p.W * arms).sum(1, keepdims=True), (p.W * legs).sum(1, keepdims=True)], 1); out = np.zeros((h, w, 8), 'f4'); hit = np.zeros((h, w), 'u1'); _raster(p.T, p.U, X, w, h, out, hit); s.hit = hit > 0
        from scipy.ndimage import distance_transform_edt
        i = distance_transform_edt(~s.hit, return_distances=False, return_indices=True); s.fillidx = (i[0], i[1]); out = out[i[0], i[1]]; s.P, s.N, s.wa, s.wl = out[..., :3], out[..., 3:6], out[..., 6], out[..., 7]; s.N = s.N / (np.linalg.norm(s.N, axis=2, keepdims=True) + 1e-9); s.x, s.y, s.z = s.P[..., 0], s.P[..., 1], s.P[..., 2]; s.w, s.h = w, h
        if base is None: s.rgb = np.full((h, w, 3), grey, 'f4'); s.a = np.ones((h, w), 'f4'); s.m = np.zeros((h, w, 3), 'f4'); s.m[..., 0] = 1
        else: b = base if base.shape[:2] == (h, w) else np.stack([_rs(base[..., k], w, h) for k in range(base.shape[2])], 2); s.rgb = b[..., :3].astype('f4').copy(); s.a = b[..., 3].astype('f4').copy() if b.shape[2] > 3 else np.ones((h, w), 'f4'); s.m = np.zeros((h, w, 3), 'f4')
        # size of a texel in the room, for soft edges one texel wide
        g = np.sqrt((np.gradient(s.P, axis=0) ** 2).sum(2)); g2 = np.sqrt((np.gradient(s.P, axis=1) ** 2).sum(2)); s.px = np.clip(np.median(np.maximum(g, g2)[s.hit]), 1e-4, .01)
    def edge(s, d): return np.clip(d / (s.px * 1.2) + .5, 0, 1)      # d: distance in metres, >0 inside
    def band(s, v, a, b): return s.edge(np.minimum(v - a, b - v))
    def paint(s, k, color=None, tint=None, glow=None, gloss=None, grey=None, mul=None):
        """k: strength 0..1 per texel. color '#rrggbb' = fixed colour; grey+tint = takes the colour chosen by the player"""
        k = np.asarray(k, 'f4'); K = k[..., None]
        if grey is not None: color = np.broadcast_to(np.asarray(grey, 'f4')[..., None] if np.ndim(grey) else np.float32(grey), s.rgb.shape); tint = 1 if tint is None else tint
        elif color is not None: color = hexc(color) if isinstance(color, str) else color; tint = 0 if tint is None else tint
        if color is not None: s.rgb = s.rgb * (1 - K) + color * K
        if mul is not None: s.rgb = s.rgb * (1 - K + K * mul)
        for i, v in enumerate((tint, glow, gloss)):
            if v is not None: s.m[..., i] = s.m[..., i] * (1 - k) + v * k
        return s
    def dark(s, k): s.rgb *= (1 - np.asarray(k, 'f4'))[..., None]; return s
    def folds(s, k=1, f=9, seed=0, stretch=(1, 1, 1), where=1, amount=.2):
        """painted folds with one hard and one soft side"""
        q = s.P * np.array(stretch); q = q + np.stack([noise3(q, f * .6, seed + i) for i in range(3)], -1) * .07; n = noise3(q, f, seed + 5) + .45 * noise3(q, f * 2.1, seed + 6); r = np.abs(n); d = (1 - ss(.0, .34, r)) * (n > 0) + (1 - ss(0, .06, r)) * (n <= 0); s.dark(d * amount * k * where); s.rgb = np.clip(s.rgb * (1 + (np.clip(ss(.35, .9, n), 0, 1) * .07 * k * where)[..., None]), 0, 1); return s
    def done(s, scale=None):
        s.p.img = np.concatenate([np.clip(s.rgb, 0, 1), s.a[..., None]], 2)[s.fillidx]; s.p.mask = np.clip(s.m, 0, 1)[s.fillidx]
        if scale: s.p.scale = scale
        return s.p
def _rs(a, w, h):
    from PIL import Image
    return np.asarray(Image.fromarray(a.astype('f4'), 'F').resize((w, h), Image.LANCZOS))
def top4(J, W, n):
    F = np.zeros((len(J), n)); np.add.at(F, (np.arange(len(J))[:, None], J), W); o = np.argsort(-F, 1)[:, :4]; w = np.take_along_axis(F, o, 1); return o, w / w.sum(1, keepdims=True)
def clip(p, f):
    """keep the side f > 0 of a part (f: value per point); triangles on the line are cut there. The new border is remembered in p.rim"""
    f = np.asarray(f, 'f8').copy(); f[np.abs(f) < 1e-7] = 1e-7; pos = f > 0; T = p.T; n = pos[T].sum(1); keep = [T[n == 3]]; new = {}; add = []; base = len(p.P); rim = []
    def cut(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: a, b = k; t = f[a] / (f[a] - f[b]); new[k] = base + len(add); add.append((a, b, t))
        return new[k]
    out = []
    for t in T[(n == 1) | (n == 2)]:
        s = pos[t]
        if s.sum() == 1: i = int(np.argmax(s)); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; ab, ac = cut(a, b), cut(a, c); out.append((a, ab, ac)); rim.append((ab, ac))
        else: i = int(np.argmin(s)); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; ab, ac = cut(a, b), cut(a, c); out += [(ab, b, c), (ab, c, ac)]; rim.append((ac, ab))
    if add:
        A = np.array([(a, b) for a, b, _ in add]); t = np.array([x for _, _, x in add])[:, None]; mix = lambda v: np.concatenate([v, v[A[:, 0]] * (1 - t) + v[A[:, 1]] * t])
        nb = int(p.J.max()) + 1; J = np.concatenate([p.J[A[:, 0]], p.J[A[:, 1]]], 1); W = np.concatenate([p.W[A[:, 0]] * (1 - t), p.W[A[:, 1]] * t], 1); o, w = top4(J, W, max(nb, 4)); p.J = np.concatenate([p.J, o]); p.W = np.concatenate([p.W, w]); p.P, p.N, p.U = mix(p.P), mix(p.N), mix(p.U); p.D = {k: mix(d) for k, d in p.D.items()}
        for a in ('tip', 'vcat', 'outline'):
            v = getattr(p, a, None)
            if isinstance(v, np.ndarray): setattr(p, a, np.concatenate([v, v[A[:, 0]]]) if a == 'vcat' else mix(v[:, None])[:, 0])
    p.T = np.concatenate(keep + ([np.array(out)] if out else [])).astype('i4'); old = [e for e in getattr(p, 'rim', np.zeros((0, 2), int)) if pos[e].all()]; rims = np.array(rim + [tuple(e) for e in old]).reshape(-1, 2).astype(int)
    u, inv = np.unique(p.T, return_inverse=True); re = np.full(len(p.P), -1); re[u] = np.arange(len(u)); p.P, p.N, p.U, p.J, p.W = p.P[u], p.N[u], p.U[u], p.J[u], p.W[u]; p.D = {k: d[u] for k, d in p.D.items()}; p.T = inv.reshape(-1, 3).astype('i4')
    for a in ('tip', 'vcat', 'outline'):
        v = getattr(p, a, None)
        if isinstance(v, np.ndarray): setattr(p, a, v[u])
    r = re[rims]; p.rim = r[(r >= 0).all(1)]; return p
def hem(p, deep=.012, inside=.006):
    """turn the cut borders inwards, so that cloth looks thick"""
    r = p.rim
    if not len(r): return p
    v = np.unique(r); re = np.full(len(p.P), -1); n0 = len(p.P); re[v] = np.arange(len(v)) + n0; ids = weld_ids(p.P); N = np.zeros((ids.max() + 1, 3)); np.add.at(N, ids[v], p.N[v]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; Q = p.P[v] - N[ids[v]] * deep
    p.P = np.concatenate([p.P, Q]); p.N = np.concatenate([p.N, p.N[v] * .35]); p.U = np.concatenate([p.U, p.U[v]]); p.J = np.concatenate([p.J, p.J[v]]); p.W = np.concatenate([p.W, p.W[v]])
    for a in ('tip', 'vcat', 'outline'):
        x = getattr(p, a, None)
        if isinstance(x, np.ndarray): setattr(p, a, np.concatenate([x, x[v]]))
    p.T = np.concatenate([p.T, np.stack([r[:, 1], r[:, 0], re[r[:, 0]]], 1), np.stack([r[:, 1], re[r[:, 0]], re[r[:, 1]]], 1)]).astype('i4'); p.rim = np.zeros((0, 2), int); return p
def shell(body, name, sel, off, smooth=6, cat=2, scale=.3, floor=.6):
    """cloth: the triangles sel(P) of the body, moved out by off(P) metres and smoothed"""
    s = body.copy(name); s.D = {}; s.vcat = None; s.take(sel(s.P[s.T].mean(1))); ids = weld_ids(s.P); n = ids.max() + 1; N = smooth_normals(s.P, s.T, ids); o = np.broadcast_to(off(s.P), len(s.P)); P0 = s.P.copy(); P = s.P + N * o[:, None]
    A = np.zeros((n, 3)); np.add.at(A, ids, P); c = np.bincount(ids)[:, None]; A /= c; E = np.unique(np.sort(np.concatenate([ids[s.T[:, [0, 1]]], ids[s.T[:, [1, 2]]], ids[s.T[:, [2, 0]]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; deg = np.bincount(E.ravel(), minlength=n)[:, None]; B0 = np.zeros((n, 3)); np.add.at(B0, ids, P0); B0 /= c; Nn = np.zeros((n, 3)); np.add.at(Nn, ids, N); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True); on = np.zeros(n); np.add.at(on, ids, o); on = on / c[:, 0]
    for _ in range(smooth):
        S = np.zeros((n, 3)); np.add.at(S, E[:, 0], A[E[:, 1]]); np.add.at(S, E[:, 1], A[E[:, 0]]); A = A * .4 + S / np.maximum(deg, 1) * .6; h = ((A - B0) * Nn).sum(1); A += Nn * np.maximum(on * floor - h, 0)[:, None]
    s.P = A[ids]; s.N = smooth_normals(s.P, s.T, ids); s.cat = cat; s.scale = scale; s.ratio = 1; s.rim = np.zeros((0, 2), int); return s
def radius_at(parts, y, ang, cx=0, cz=0, tol=.012, xmax=.24):
    """how far the figure reaches from the axis at height y in direction ang (0 = front, to the dancer's left is +)"""
    Q = np.concatenate([p.P[p.T].reshape(-1, 3) for p in parts]); Q = Q[(np.abs(Q[:, 1] - y) < tol) & (np.abs(Q[:, 0]) < xmax)]; d = np.stack([np.sin(ang), np.cos(ang)], 1); return ((Q[:, [0, 2]] - [cx, cz]) @ d.T).max(0)
def skirt(rig, under, name, y0, length, flare, n=48, rows=6, chains=10, pleats=24, pleat=.006, cat=3, scale=.35, gap=.008, dip=None, cz=None, shape=.75, a0=0., a1=2 * np.pi, wtop=.3, spring=(95, 7, 5)):
    """a skirt round the hips: rings of points, `chains` swinging lines of two bones each. u goes round, v down"""
    hip = rig.idx['hips']; cz = rig.pos[hip][2] if cz is None else cz; full = a1 - a0 > 6.2; a = np.linspace(a0, a1, n + 1); sm = lambda r: np.convolve(np.concatenate([r[-4:-1], r, r[1:4]]) if full else np.pad(r, 3, 'edge'), np.ones(7) / 7, 'valid'); r0 = sm(radius_at(under, y0, a, 0, cz) + gap); rh = sm(radius_at(under, y0 - .07, a, 0, cz) + gap); span = chains if full else chains - 1; P, U, J, W, bones = [], [], [], [], []
    ln = length * (1 + (dip(a) if dip else 0 * a)); rad = lambda t: np.maximum(r0 + (flare + r0 * .15) * t ** shape, r0 + (rh - r0) * np.clip(t * length / .07, 0, 1))
    for c in range(chains):
        g = a0 + (a1 - a0) * c / span; k = np.interp(g, a, np.arange(n + 1)); rr = lambda t: np.interp(k, np.arange(n + 1), rad(t)); L = np.interp(g, a, ln); q = lambda t: np.array([np.sin(g) * rr(t), y0 - L * t * .97, cz + np.cos(g) * rr(t)]); b = []
        for t in (.12, .55): b.append(len(rig.names)); rig.names.append(f's{len(rig.names)}'); rig.pos.append(q(t)); rig.parent.append(hip if len(b) == 1 else b[0])
        bones.append(b); rig.chains.append(dict(kind='skirt', b=b, tail=[float(x) for x in q(1.)], r=.012, st=spring[0], dr=spring[1], g=spring[2], lim=.05))
    for i in range(rows + 1):
        t = i / rows; r = rad(t) + (np.arange(n + 1) % 2 * 2 - 1) * pleat * min(1, t * 2.5) * (1 if pleats else 0)
        for k in range(n + 1):
            g = a[k]; P.append([np.sin(g) * r[k], y0 - ln[k] * t, cz + np.cos(g) * r[k]]); U.append([k / n * .998 + .001, t * .99 + .005]); f = (g - a0) / (a1 - a0) * span; c0 = min(int(f + 1e-9), span - 1); f -= c0; c1 = (c0 + 1) % chains; f = ss(0, 1, f); wh = 1 - ss(.02, wtop, t); w2 = ss(.38, .75, t) * (1 - wh); w1 = 1 - wh - w2
            L = [(hip, wh)] + [(bones[c][j], w * ww) for c, w in ((c0, 1 - f), (c1, f)) for j, ww in ((0, w1), (1, w2))]; L.sort(key=lambda e: -e[1]); L = L[:4]; J.append([e[0] for e in L]); W.append([e[1] for e in L])
    P = np.array(P); T = []
    for i in range(rows):
        for k in range(n): q = i * (n + 1) + k; T += [(q, q + n + 1, q + 1), (q + 1, q + n + 1, q + n + 2)]
    T = np.array(T); ids = weld_ids(P) if full else np.arange(len(P)); W = np.array(W); W /= W.sum(1, keepdims=True); s = Part(name, P, smooth_normals(P, T, ids), np.array(U), np.array(J), W, T, None, None, cat, scale=scale); s.ln = ln; s.low = .6; return s
def stretch(parts, rig, k, head=1.0, all=1.0):
    """longer legs: heights between ankle and hip joint times k; head = size of the head; all = size of everything"""
    an = rig.pos[rig.idx['leftFoot']][1]; hj = rig.pos[rig.idx['leftUpperLeg']][1]; f = lambda y: np.where(y < an, y, np.where(y < hj, an + (y - an) * k, y + (hj - an) * (k - 1))); hp = rig.pos[rig.idx['head']].copy(); hp[1] = f(hp[1]); headbones = {rig.idx['head']}
    for i, p in enumerate(rig.parent):
        if p in headbones: headbones.add(i)
    def mv(P, w):
        P = P.copy(); P[:, 1] = f(P[:, 1]); return (P + (hp + (P - hp) * head - P) * w[:, None]) * all
    hb = np.array([i in headbones for i in range(len(rig.names))])
    for p in parts.values(): w = (p.W * hb[p.J]).sum(1); p.P = mv(p.P, w); p.D = {a: d * head * all for a, d in p.D.items()}
    rig.pos = [x for x in mv(np.array(rig.pos), hb.astype(float))]; hb[rig.idx['head']] = False
    for c in rig.chains: isH = c['b'][0] in headbones; c['tail'] = [float(x) for x in mv(np.array([c['tail']]), np.array([1. if isH else 0.]))[0]]; c['r'] = round(c['r'] * head, 4)
def borrow(p, body):
    """weights for a new piece: from the nearest point of the body"""
    from scipy.spatial import cKDTree
    d, i = cKDTree(body.P).query(p.P, k=3); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); J = np.concatenate([body.J[i[:, k]] for k in range(3)], 1); W = np.concatenate([body.W[i[:, k]] * w[:, k:k + 1] for k in range(3)], 1); p.J, p.W = top4(J, W, int(max(4, body.J.max() + 1))); return p
def ring(body, name, y0, y1, g0, g1, a0=0., a1=2 * np.pi, n=32, rows=2, cat=2, scale=.3, c=(0, 0), under=None, tilt=0., bones=None, thick=.004, bulge=0., tol=.012, xmax=.24, smooth=7):
    """a band round the body (belt, collar): from height y0 (gap g0 to the body) to y1 (gap g1), angles a0..a1 with 0 = front. tilt: front lower by so much. Has an inner side of its own"""
    a = np.linspace(a0, a1, n + 1); R = []
    for i in range(rows + 1):
        t = i / rows; y = y0 + (y1 - y0) * t; r = radius_at(under or [body], min(y, max(y0, y1)), a, *c, tol, xmax); k = smooth // 2
        if smooth: r = np.convolve(np.concatenate([r[-k - 1:-1], r, r[1:k + 1]]) if a1 - a0 > 6.2 else np.pad(r, k, 'edge'), np.ones(k * 2 + 1) / (k * 2 + 1), 'valid')
        R.append(r + g0 + (g1 - g0) * t + bulge * np.sin(np.pi * t))
    P, U = [], []
    for lay in (0, 1):
        for i in range(rows + 1):
            for k in range(n + 1): r = R[i][k] - lay * thick; t = i / rows; P.append([c[0] + np.sin(a[k]) * r, y0 + (y1 - y0) * t - tilt * (np.cos(a[k]) + 1) / 2 * t, c[1] + np.cos(a[k]) * r]); U.append([k / n * .998 + .001, (1 - t) * .8 + .01 if lay == 0 else .82 + (1 - t) * .16])
    P = np.array(P); T = []; m = (rows + 1) * (n + 1)
    for i in range(rows):
        for k in range(n): q = i * (n + 1) + k; T += [(q, q + 1, q + n + 1), (q + 1, q + n + 2, q + n + 1)]; q += m; T += [(q, q + n + 1, q + 1), (q + 1, q + n + 1, q + n + 2)]
    for k in range(n): q = rows * (n + 1) + k; T += [(q, q + 1, q + m), (q + 1, q + m + 1, q + m)]; q = k; T += [(q, q + m, q + 1), (q + 1, q + m, q + m + 1)]
    if a1 - a0 < 6.2:
        for i in range(rows):
            q = i * (n + 1); w = q + n + 1; T += [(q, w, q + m), (w, w + m, q + m)]; q += n; w += n; T += [(q, q + m, w), (w, q + m, w + m)]
    T = np.array(T); p = Part(name, P, smooth_normals(P, T, np.arange(len(P))), np.array(U), np.zeros((len(P), 1), int), np.ones((len(P), 1)), T, None, None, cat, scale=scale); p.low = .7
    if bones is not None: p.J = np.full((len(P), 4), bones); p.W = np.tile([1., 0, 0, 0], (len(P), 1))
    else: borrow(p, body)
    return p
