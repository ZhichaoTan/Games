"""What the six dancers wear. They are built from the official samples A, B and C of VRoid Studio (free to change and to pass on, see vrm.py): head, body, hair and clothes of the three are fitted to each other, cut, recoloured and painted here. Their other outfits are in fits.py: every function here makes the head, then wear(p, rig, f, b, hair) puts on the clothes."""
from convert import *
from wear import *
import wear as Z
from scipy.ndimage import gaussian_filter, grey_opening, grey_closing, median_filter, binary_dilation
_cache = {}
def base(src):
    """parts and bones of a sample; a fresh copy every time"""
    if src not in _cache: _cache[src] = load('AvatarSample_' + src)
    p, r = _cache[src]; n = Rig(); n.v = r.v; n.names = list(r.names); n.pos = [np.array(x) for x in r.pos]; n.parent = list(r.parent); n.chains = json.loads(json.dumps(r.chains)); n.idx = dict(r.idx); q = {}
    for k, x in p.items(): q[k] = x.copy(); q[k].img = x.img.copy()
    return q, n
lum = lambda im: im[..., :3] @ np.array([.3, .59, .11], 'f4')
sat = lambda im: im[..., :3].max(2) - im[..., :3].min(2)
K = lambda m: np.asarray(m, 'f4')[..., None]
class Fig:
    """landmarks in metres"""
    def __init__(s, p, rig):
        g = lambda b: rig.pos[rig.idx[b]]; s.p, s.rig = p, rig; s.hipy, s.crotch, s.knee, s.ank = g('hips')[1], g('leftUpperLeg')[1] - .055, g('leftLowerLeg')[1], g('leftFoot')[1]; s.spine, s.chest, s.up, s.neck, s.head = g('spine')[1], g('chest')[1], g('upperChest')[1], g('neck')[1], g('head')[1]; s.sh, s.el, s.wr = g('leftUpperArm')[0], g('leftLowerArm')[0], g('leftHand')[0]; s.army = g('leftUpperArm')[1]; s.armz = g('leftUpperArm')[2]; s.nz = g('neck')[2]; s.legx = g('leftLowerLeg')[0]; s.legz = g('leftLowerLeg')[2]
def limb(c, f):
    """useful fields of a canvas: arm = metres along the arm from the shoulder joint, ang = round the leg, legs / arms = where"""
    c.ax = np.abs(c.x); c.arm = c.ax - f.sh; c.isarm = c.wa > .5; c.aang = np.arctan2(c.y - f.army, c.z - f.armz); c.lx = c.ax - f.legx; c.ang = np.arctan2(c.lx, c.z - f.legz); c.side = np.sign(c.x); return c
def canvas(q, f, size=None): h, w = q.img.shape[:2]; return limb(Canvas(q, size or (w, h), q.img), f)
def grey(c, k, lo=.45, hi=.95, tint=1., gloss=None, q=(3, 97), flat=None):
    """the artist's light and shade in grey where k > 0, to be tinted: the darkest q[0] % become lo, the lightest hi"""
    k = np.asarray(k, 'f4'); l = lum(c.rgb); on = (k > .5) & c.hit; a, b = np.percentile(l[on], q); v = lo + (hi - lo) * np.clip((l - a) / max(b - a, 1e-3), 0, 1.06)
    if flat: v = flat + (v - flat) * .6
    c.rgb = c.rgb * (1 - K(k)) + K(v) * K(k); c.m[..., 0] = c.m[..., 0] * (1 - k) + tint * k
    if gloss is not None: c.m[..., 2] = c.m[..., 2] * (1 - k) + gloss * k
    return c
def recol(c, k, col, lo=.6, q=(3, 97)):
    """the same with a fixed colour"""
    k = np.asarray(k, 'f4'); l = lum(c.rgb); on = (k > .5) & c.hit; a, b = np.percentile(l[on], q); v = lo + (1 - lo) * np.clip((l - a) / max(b - a, 1e-3), 0, 1.04); c.rgb = c.rgb * (1 - K(k)) + np.clip(hexc(col) * K(v), 0, 1) * K(k); return c
# ---- one figure's things on another
def fitto(q, a, b, girth=1., arm=None, leg=None, up=0., wide=None):
    """moves a part of figure a (rig) to figure b: every bone carries its points; lengths follow the bones, thickness times girth"""
    q = q.copy(); q.img = q.img.copy(); n = len(BONES) + len(FING); A = np.array(a.pos[:n]); B = np.array(b.pos[:n]); I = a.idx; S = np.ones((n, 3)) * girth; ln = lambda x, y, k: (B[I[x]] - B[I[y]])[k] / (A[I[x]] - A[I[y]])[k]
    tor = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head']; T = ln('neck', 'hips', 1)
    for i in tor: S[I[i], 1] = T
    if wide: S[[I[i] for i in tor], 0] *= wide
    for s in ('left', 'right'):
        for x, y in ((s + 'UpperArm', s + 'LowerArm'), (s + 'LowerArm', s + 'Hand')): S[I[x]] = [ln(y, x, 0), arm or girth, arm or girth]
        for x, y in ((s + 'UpperLeg', s + 'LowerLeg'), (s + 'LowerLeg', s + 'Foot')): S[I[x]] = [leg or girth, ln(y, x, 1), leg or girth]
        S[I[s + 'Shoulder']] = [ln(s + 'UpperArm', s + 'Shoulder', 0), T, girth]; S[I[s + 'Foot']] = S[I[s + 'Toes']] = leg or girth
    # chain of the torso: heights follow a piecewise line through the joints, so that nothing jumps
    assert q.J[q.W > 0].max() < n, q.name; P = np.zeros_like(q.P)
    for k in range(4): j = q.J[:, k]; P += q.W[:, k:k + 1] * (B[j] + (q.P - A[j]) * S[j])
    q.P = P + [0, up, 0]; q.N = smooth_normals(q.P, q.T); return q
def head_to(a, b):
    """-> a move for things on the head of a to the head of b, sized by the faces"""
    ha, hb = a[1].pos[a[1].idx['head']], b[1].pos[b[1].idx['head']]; fa, fb = a[0]['face'].P, b[0]['face'].P; k = np.array([np.ptp(fb[:, i]) / np.ptp(fa[:, i]) for i in range(3)]); ca = np.array([(fa[:, i].max() + fa[:, i].min()) / 2 for i in range(3)]); cb = np.array([(fb[:, i].max() + fb[:, i].min()) / 2 for i in range(3)]); return lambda P: cb + (P - ca) * k
def carry(parts, a, b, mv):
    """hair with its swinging bones from rig a to rig b"""
    n = len(BONES) + len(FING); used = sorted({int(j) for q in parts for j in np.unique(q.J[q.W > 1e-4]) if j >= n}); re = np.arange(len(a.names) + 1)
    for c in a.chains:
        if not set(c['b']) & set(used): continue
        new = []
        for j in c['b']: re[j] = len(b.names); new.append(len(b.names)); b.names.append(f's{len(b.names)}'); b.pos.append(mv(np.array(a.pos[j])[None])[0]); b.parent.append(int(re[a.parent[j]]))
        b.chains.append({**c, 'b': new, 'tail': [float(x) for x in mv(np.array([c['tail']]))[0]]})
    for q in parts: q.J = re[q.J].astype('i4'); q.P = mv(q.P); q.N = smooth_normals(q.P, q.T) if 0 else q.N
    return parts
def comps(q):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    ids = M.weld_ids(q.P); m = ids.max() + 1; n, l = connected_components(coo_matrix((np.ones(len(q.T) * 2), (np.concatenate([ids[q.T[:, 0]], ids[q.T[:, 1]]]), np.concatenate([ids[q.T[:, 1]], ids[q.T[:, 2]]]))), (m, m)), False); l = l[ids]; return n, l, np.array([np.r_[q.P[l == i].min(0), q.P[l == i].max(0), (l == i).sum()] if (l == i).any() else np.zeros(7) for i in range(n)])
def only(q, l, keep, name=None): r = q.copy(name or q.name); return r.take(np.isin(l[r.T[:, 0]], keep))
def swing(q, rig, cols, y0, y1, bones=4, key=None, root='head', st=55, dr=5.5, g=2.2, lim=.55, r=.018, kind='hair', power=1.):
    """own swinging lines for long hair: `cols` columns side by side, `bones` joints from height y0 down to y1. key(P): where across a point lies, 0..1"""
    P = q.P; u = np.clip(key(P), 0, 1) * (cols - 1); hi = rig.idx[root]; ts = np.linspace(0, 1, bones + 1); lines = []
    for c in range(cols):
        w = np.clip(1 - np.abs(u - c), 0, 1) ** 1 if cols > 1 else np.ones(len(P)); pts = []; low = np.percentile(P[w > .5][:, 1], 1) if (w > .5).any() else y1; low = max(low, y1)
        for t in ts: y = y0 + (low - y0) * t; k = w * np.exp(-((P[:, 1] - y) / .03) ** 2) + 1e-9; pts.append((P * k[:, None]).sum(0) / k.sum()); pts[-1][1] = y
        b = []
        for i in range(bones): b.append(len(rig.names)); rig.names.append(f's{len(rig.names)}'); rig.pos.append(pts[i]); rig.parent.append(hi if i == 0 else b[-2])
        rig.chains.append(dict(kind=kind, b=b, tail=[float(x) for x in pts[-1]], r=r, st=st, dr=dr, g=g, lim=lim, lim2=.955)); lines.append((b, y0, low))
    n = len(P); F = np.zeros((n, len(rig.names)))
    for c, (b, a, z) in enumerate(lines):
        w = np.clip(1 - np.abs(u - c), 0, 1); t = np.clip((a - P[:, 1]) / (a - z), 0, 1.2) * bones; top = np.clip(1 - (a + .02 - P[:, 1]) / .04, 0, 1); F[:, hi] += w * top
        for i in range(bones): lo = np.clip(t - i + .5, 0, 1) if i else 1.; up = np.clip(t - i - .5, 0, 1) if i < bones - 1 else 0.; F[:, b[i]] += w * (1 - top) * np.maximum(lo - up, 0)
    q.J, q.W = top4(np.argsort(-F, 1)[:, :6].astype('i4'), np.take_along_axis(F, np.argsort(-F, 1)[:, :6], 1), len(rig.names)); q.J = q.J.astype('i4'); return q
def bindskirt(q, rig, y0, chains=10, wtop=.34, spring=(95, 7, 5)):
    """the sample's skirt on own swinging lines of two bones each"""
    hip = rig.idx['hips']; cz = rig.pos[hip][2]; P = q.P; a = np.arctan2(P[:, 0], P[:, 2] - cz) % (2 * np.pi); r = np.hypot(P[:, 0], P[:, 2] - cz); y1 = P[:, 1].min(); L = y0 - y1; B = []
    for c in range(chains):
        g = 2 * np.pi * c / chains; da = np.abs((a - g + np.pi) % (2 * np.pi) - np.pi); at = lambda t: (lambda k: np.array([np.sin(g), 0, np.cos(g)]) * ((r * k).sum() / k.sum()) + [0, y0 - L * t, cz])(np.exp(-(da / .25) ** 2 - ((P[:, 1] - y0 + L * t) / .02) ** 2) + 1e-12); b = []
        for t in (.14, .56): b.append(len(rig.names)); rig.names.append(f's{len(rig.names)}'); rig.pos.append(at(t)); rig.parent.append(hip if len(b) == 1 else b[0])
        rig.chains.append(dict(kind='skirt', b=b, tail=[float(x) for x in at(.98)], r=.012, st=spring[0], dr=spring[1], g=spring[2], lim=.05)); B.append(b)
    F = np.zeros((len(P), len(rig.names))); t = np.clip((y0 - P[:, 1]) / L, 0, 1); f = a / (2 * np.pi) * chains; c0 = np.floor(f).astype(int) % chains; f = ss(0, 1, f - np.floor(f)); wh = 1 - ss(.03, wtop, t); w2 = ss(.38, .75, t) * (1 - wh); w1 = 1 - wh - w2; F[:, hip] = wh; i = np.arange(len(P)); B = np.array(B)
    for c, w in ((c0, 1 - f), ((c0 + 1) % chains, f)): F[i, B[c, 0]] += w * w1; F[i, B[c, 1]] += w * w2
    o = np.argsort(-F, 1)[:, :4]; w = np.take_along_axis(F, o, 1); q.J, q.W = o.astype('i4'), w / w.sum(1, keepdims=True); q.cat = 3; return q
# ---- common work
LINES = ('brow', 'glint', 'line', 'lash'); FACE = ('face', 'mouth', 'white', 'iris', 'brow', 'glint', 'line', 'lash')
HAIRLINE = '#ffffff'
def start(p, rig, sex, k=1., head=1., all=1., skin='A', brow='#5a4a50'):
    """proportions, skin of one tone, parts of the face in order"""
    if (k, head, all) != (1., 1., 1.): Z.stretch(p, rig, k, head, all)
    f = Fig(p, rig); b = p['body']; q = p['face']
    if sex == 'f': q.img = base(skin)[0]['face'].img.copy()
    for n in LINES: p[n].group = 'line'
    for n in FACE: x = p[n]; x.cat = 6; x.outline = 0; x.scale = {'face': .56, 'iris': .46, 'white': .13, 'glint': .3, 'line': .5, 'lash': .5, 'brow': .28, 'mouth': .15}[n]; x.noshade = n != 'face'; x.ratio = .85; x.low = .55
    q.cat = 0; q.aobias = .12; q.outline = np.where(q.N[:, 2] > .35, .35, 1.); p['iris'].cat = 5; p['mouth'].cat = 7
    mc = p['mouth'].P.mean(0); d = np.hypot((q.P[:, 0] - mc[0]) / .034, (q.P[:, 1] - mc[1]) / .024); q.outline = np.maximum(q.outline * np.clip(d * 2 - 1, 0, 1), .06); q.lock = (d < 1) & (q.P[:, 2] > mc[2] - .03); q.low = .62; p['mouth'].low = .75
    # painted hair on the skin of the head follows the colour of the hair
    for x in (q, b):
        l = lum(x.img); hair = (l < .42) & (sat(x.img) < .42); c = canvas(x, f); up_ = c.y > (f.head - .06 if x is b else f.head + .02); back = up_ & (c.isarm == 0) & hair & (c.y > 0)
        if x is q: back &= ~((np.abs(c.x) < .075) & (c.z > f.nz + .07) & (c.y < f.head + .10))
        if x is q and sex == 'f': yy = c.y - f.head; line = .036 + .62 * (yy - .05) + .0018 * np.sin(c.y * 900 + c.z * 300); back |= (np.abs(c.x) > .055) & (c.z < line) & (yy > .052) & ((c.z > .009) | (yy > .10))      # hair at the temple, down to the front of the ear
        back = binary_dilation(back, iterations=2); d = c.P - [0, f.head + .15, -.07]; d /= np.linalg.norm(d, axis=2, keepdims=True) + 1e-6; c.paint(back.astype('f4'), grey=np.clip(.66 + .13 * noise3(d, 16, 1) + .07 * noise3(d, 34, 2), .4, .9)); x.img = np.concatenate([c.rgb, x.img[..., 3:]], 2); x.mask = c.m; x.hairy = back; t = x.U[x.T].mean(1); h, w = back.shape; g = lambda u: back[np.clip((u[:, 1] % 1 * h).astype(int), 0, h - 1), np.clip((u[:, 0] % 1 * w).astype(int), 0, w - 1)]; hit = g(t) | np.any([g(x.U[x.T[:, i]] * w0 + x.U[x.T[:, j]] * w1 + t * (1 - w0 - w1)) for i, j in ((0, 1), (1, 2), (2, 0)) for w0, w1 in ((.95, 0), (.8, 0), (.6, .3), (.48, .48), (.3, .6), (.4, .2))], 0); groups(x, np.where(hit, 1, 0))
    # eyes: light and dark of the picture, coloured by the game
    i = p['iris']; g = i.img[..., :3].max(2); d = np.clip((g * .72 + lum(i.img) * .5) * 1.05, 0, 1) ** 1.35; i.img = np.concatenate([np.repeat(d[..., None], 3, 2), i.img[..., 3:]], 2); i.mask = np.zeros(i.img.shape[:2] + (3,), 'f4'); i.mask[..., 0] = 1
    w = p['brow'].img; w[..., :3] = hexc(brow) * K(.8 + .4 * np.clip(lum(w) / max(np.median(lum(w)[w[..., 3] > .5]), .05) - 1, -.5, .5))
    for c in rig.chains: hairspring(rig, c, f)
    b.aobias = .26
    b.cat = 0; b.scale = .82; b.ratio = .62; b.name = 'body'; return f
def hairspring(rig, c, f):
    """front locks stay at their place, long ones swing"""
    r0, t = np.array(rig.pos[c['b'][0]]), np.array(c['tail']); L = np.linalg.norm(t - r0); front = t[2] > f.nz + .05; c.update(kind='front' if front else 'hair', st=round(float(np.clip(44 / L, 110, 320) * (1.8 if front else 1)), 1), dr=9 if front else 7.5, g=0 if front else 1.5, lim=.93 if front else .85, r=round(min(c['r'], .02), 4))
def groups(b, g):
    """every triangle belongs to a colour group (skin 0, hair 1, top 2, bottom 3, shoes 4); points on a border are doubled"""
    old = b.vcat[b.T[:, 0]] if b.vcat is not None else np.zeros(len(b.T), int); g = np.where(g > 0, g, old); P = len(b.P); key = b.T + g[:, None] * P; u, inv = np.unique(key, return_inverse=True); s = u % P; b.P, b.N, b.U, b.J, b.W = b.P[s], b.N[s], b.U[s], b.J[s], b.W[s]; b.D = {k: d[s] for k, d in b.D.items()}
    if isinstance(b.outline, np.ndarray): b.outline = b.outline[s]
    if getattr(b, 'lock', None) is not None: b.lock = b.lock[s]
    b.vcat = u // P; b.T = inv.reshape(-1, 3).astype('i4'); return b
def hair(parts, tris, scale=.3, tip=None, contrast=1., mid=.74, gloss=.35):
    """hair in grey, to be tinted; the painted light stays a little white; tip(P) 0..1 = how much of the second colour"""
    n = sum(len(q.T) for q in parts); r = []
    for q in parts:
        im = q.img; l = lum(im); on = im[..., 3] > .5; row = np.array([np.median(a[o]) if o.any() else np.nan for a, o in zip(l, on)]); row = np.where(np.isfinite(row), row, np.nanmedian(row)); row = gaussian_filter(row, 12)[:, None]; m = np.median(l[on]); v = mid * (l / np.maximum(row, .04)) ** (.62 * contrast) * (row / m) ** (.28 * contrast); hi = np.clip((l / np.maximum(row, .04) - 2.2) / 1.6, 0, 1) * (l > .5); v = np.clip(v, .16, 1.) ; k = K(gaussian_filter(hi, 1.) * gloss)
        q.img = np.concatenate([np.repeat(v[..., None], 3, 2) * (1 - k) + k, im[..., 3:]], 2); q.mask = np.zeros(l.shape + (3,), 'f4'); q.mask[..., 0] = 1 - k[..., 0]; q.cat = 1; q.scale = scale * getattr(q, 'fine', 1.); q.ratio = min(1, tris / n); q.low = .4; q.aobias = .14
        if tip: q.tip = np.clip(tip(q.P), 0, 1)
        r.append(M.drop_clear(q))
    return r
def fixed(q, scale=.2, ratio=.9):
    """ribbons and clips: cards with a picture; specks at the edges of the picture go"""
    from scipy.ndimage import label
    im = q.img = q.img.copy(); l, n = label(im[..., 3] > .02); c = np.bincount(l.ravel()); im[..., 3] *= (c > im[..., 3].size * 2e-4)[l]; e = max(2, im.shape[0] // 256); im[:e, :, 3] = im[-e:, :, 3] = 0; im[:, :e, 3] = im[:, -e:, 3] = 0
    q.outline = 0; q.cat = 6; q.scale = scale; q.ratio = ratio; return M.drop_clear(q)
def skin_of(p, to='A', frm='B'):
    """the skin of sample B in the tone of A"""
    b = p['body']; im = b.img; A = base(to)[0]['body'].img; box = (slice(300, 900), slice(60, 420)); ma, mb = A[box][..., :3].reshape(-1, 3).mean(0), im[box][..., :3].reshape(-1, 3).mean(0); r = np.clip(im[..., :3] / mb, 0, 1.5); hue = im[..., 0] - im[..., 2]; k = ss(.05, .12, hue) * ss(.33, .5, im[..., 0]) * (im[..., 1] > im[..., 2] * .98); k = gaussian_filter(k.astype('f4'), .7)[..., None]; new = np.clip(ma * np.maximum(r, .55) ** np.array([.35, .75, .95], 'f4'), 0, 1); b.img = np.concatenate([im[..., :3] * (1 - k) + new * k, im[..., 3:]], 2); return b
def done(p, f, b, over, deep=.05, rings=1):
    for q in over: q.aobias = .2 if q.cat in (3, 4) else .13
    M.hide(b, over, deep, rings); return [M.drop_clear(p[k]) for k in FACE]
def nologo(im, box, bright=True, n=11):
    """thin writing goes: light on dark (bright) or dark on light"""
    y0, y1, x0, x1 = box; op = grey_opening if bright else grey_closing
    for k in range(3): im[y0:y1, x0:x1, k] = op(im[y0:y1, x0:x1, k], (n, n))
def hemline(c, a, b, col, **k):
    """a line that follows the lower border of the picture, a..b texel rows (of 512) above it"""
    al = c.p.img[..., 3] > .5; h, w = al.shape; low = np.array([np.where(al[:, x])[0].max() if al[:, x].any() else 0 for x in range(w)]); low = np.minimum(low, median_filter(low, 41) + 3); d = (low[None] - np.arange(h)[:, None]) * 512 / h; c.paint(np.clip(np.minimum(d - a, b - d) + .5, 0, 1).astype('f4'), col, **k); return c
def nolegs(b, f, lo, hi):
    """the body inside trousers goes"""
    y = b.P[b.T][..., 1]; x = np.abs(b.P[b.T][..., 0]); return b.take(~((y > lo).all(1) & (y < hi).all(1) & (x < f.sh + .05).all(1)))
def sleeve(q):
    """how much of a point belongs to an arm"""
    arms = np.array([(q.J >= a) & (q.J <= b) for a, b in ((7, 9), (11, 13), (22, 51))]).any(0); return (q.W * arms).sum(1)
def sneakers(p, f, cat=4, col=None, stripe='#ff2f7d', strap='#f4f2fa', sole=None, gloss=.25, lo=.4):
    """the trainers of sample B: upper in the colour of the shoes, stripe and straps in fixed colours"""
    s = p['shoes']; im = s.img; h, w = im.shape[:2]; k = h / 600; y0, y1 = int(300 * k), int(430 * k)
    for x0, x1 in ((85, 245), (355, 515)): im[y0:y1, int(x0 * k):int(x1 * k), :3] = np.stack([grey_closing(im[y0:y1, int(x0 * k):int(x1 * k), i], (9, 9)) for i in range(3)], 2)
    c = canvas(s, f, (1024, 1024)); l, S = lum(c.rgb), sat(c.rgb); yy, xx = np.mgrid[0:1024, 0:1024] / 1024 * 600; up_ = (yy > 180); blue = (S > .3) & (c.rgb[..., 2] > .5); dark = up_ & (l < .5) & ~blue & (np.abs(xx - 300) < 250 - np.maximum(yy - 300, 0) * .9); white = up_ & (l > .55) & ~blue & (np.abs(xx - 300) < 215 - np.maximum(yy - 330, 0) * .8) & (yy < 450)
    sm = lambda m: gaussian_filter(m.astype('f4'), .8); recol(c, sm(white), strap, .75); recol(c, sm(blue), stripe, .8)
    if col: recol(c, sm(dark), col, .35)
    else: grey(c, sm(dark), lo, lo * .4 + .6)
    c.m[..., 2] = np.maximum(c.m[..., 2], gloss * sm(dark))
    if sole: recol(c, sm(up_ & ~dark & ~white & ~blue), sole, .8)
    c.done(); s.cat = cat; s.scale = .42; s.ratio = .95; return s
def nologos_b(im):
    for box in ((0, 95, 100, 380), (0, 95, 1660, 1960)): nologo(im, box)
    for box in ((225, 350, 565, 655), (225, 350, 1395, 1480)): nologo(im, box, n=9)
def printb(c, cols, clean=False):
    """the print on the shirt of sample B: no letters, own colours"""
    h = c.h; s = h / 2048; y0, y1, x0, x1 = (int(v * s) for v in (395, 535, 800, 1240)); r = c.rgb[y0:y1, x0:x1]; k = ((sat(r) > .22) | (lum(r) > .72)); m = np.stack([median_filter(r[..., i], (3, int(90 * s))) for i in range(3)], 2); v = lum(m); y = np.linspace(0, 1, y1 - y0)[:, None] * np.ones((1, x1 - x0)); C = np.stack([hexc(a) for a in cols]); i = np.clip((y * len(C) + (v - .5) * 1.6), 0, len(C) - 1).astype(int); new = C[i]; k = gaussian_filter(k.astype('f4'), .7)[..., None]; c.rgb[y0:y1, x0:x1] = r * (1 - k) + new * k; return c
def nobelt(im): h, w = im.shape[:2]; y0, y1 = int(1125 / 2048 * h), int(1290 / 2048 * h); W = int(486 / 2048 * w); im[y0:y1, :W] = im[y0:y1, ::-1][:, :W]
def shorts(b, f, col='#1b1824', lo=-.075):
    """short trousers under a skirt"""
    c = canvas(b, f); c.m = b.mask.copy(); k = c.edge(c.y - (f.crotch + lo)) * (c.y < f.spine + .02) * ~c.isarm; c.rgb = c.rgb * (1 - K(k)) + hexc(col) * K(k) * K(1 - .12 * ss(.3, 1., np.abs(c.N[..., 0]))); c.dark(.35 * c.edge(.002 - np.abs(c.y - (f.crotch + lo + .008))) * ~c.isarm); c.m *= 1 - K(k); c.done()
def over(c, f, hi, col, bands=(), rib=True):
    """long socks up to the height hi"""
    leg = (c.y < f.crotch + .03) & ~c.isarm; k = c.edge(hi - c.y) * leg; sh = 1 - .16 * ss(.3, 1., np.abs(c.N[..., 0])); c.rgb = c.rgb * (1 - K(k)) + np.clip(hexc(col) * K(sh), 0, 1) * K(k)
    if rib: c.dark(.12 * c.band(c.y, hi - .028, hi) * (np.sin(c.ang * 60) > .2) * leg)
    for a, b, q in bands: c.paint(c.band(c.y, hi - b, hi - a) * leg, q)
    c.dark(.18 * c.edge(.0022 - np.abs(c.y - hi)) * leg); return c
# ------------------------------------------------------------------------------------------------------------------------------
def longhair(p, rig, f, y1=.80, cols=6, bones=5, st=48, lift=0., shape=None):
    """the long back hair of sample B without its two tails; -> cap and curtain"""
    q = p['hair2']; n, l, C = comps(q); long_ = [i for i in range(n) if C[i, 1] < f.head - .15]; bun = [i for i in range(n) if C[i, 6] > 60 and f.head - .15 <= C[i, 1] < f.head]; cap = [i for i in range(n) if i not in long_ + bun]; return only(q, l, cap, 'cap'), only(q, l, long_, 'long'), only(q, l, bun, 'bun')
def nova(p, rig, wear=None):
    """crimson hair in a high tail; short techno jacket worn open, black top, pleated skirt, long socks, trainers"""
    A = base('A'); Cc = base('C'); b = skin_of(p); nologos_b(b.img); f = start(p, rig, 'f', 1.07, brow='#8f2436'); red = '#ff2f55'
    cap, lg, bun = longhair(p, rig, f); r0 = np.array([0, f.head + .195, -.085]); P = lg.P; t = np.clip((f.head + .15 - P[:, 1]) / .7, 0, 1); tz = P[:, 2]; hd = np.array([0, f.head + .1, 0])
    # gather the long strands in one high tail: narrow at the band, wide in the middle
    s = np.clip((f.head + .16 - P[:, 1]) / .72, 0, 1); wd = .16 + .52 * np.sin(np.clip(s * 1.25, 0, 1) * np.pi / 2) ** 1.2; bow = .16 * np.sin(np.clip(s, 0, 1) * np.pi * .8) ** .8; med = np.interp(P[:, 1], *(lambda ys: (ys, [np.median(tz[np.abs(P[:, 1] - y) < .03]) if (np.abs(P[:, 1] - y) < .03).any() else np.nan for y in ys]))(np.linspace(P[:, 1].min(), P[:, 1].max(), 24))); up_ = ss(.0, .05, s)
    lg.P = np.stack([P[:, 0] * wd, r0[1] - .02 + .055 * np.sin(np.clip(s * 7, 0, np.pi)) - s * .66, r0[2] - .01 - bow * 1.05 + (tz - med) * (.45 + .5 * s)], 1); lg.N = smooth_normals(lg.P, lg.T); swing(lg, rig, 3, r0[1] + .0, .5, 5, key=lambda P: P[:, 0] / .26 + .5, st=42, dr=6, g=4., lim=.80)
    tie = ring(cap, 'tie', 0, 1, 0, 0, n=10, rows=1) if 0 else None
    H = hair([p['hair'], cap, lg], 5000, tip=lambda P: ss(f.head - .10, f.head - .42, P[:, 1])) + hair([p['hair5']], 300, tip=lambda P: 1 + 0 * P[:, 0]); o = [fixed(p['hair4'], .12)]
    rib = p['hair6']; sg = np.sign(rib.P[:, 0]); rib.P = (rib.P - np.stack([sg * .055, 0 * sg + f.head + .148, 0 * sg - .075], 1)) * [.85, .9, .5] + np.stack([sg * .004, 0 * sg + f.head + .165, 0 * sg - .118], 1); rib.J[:] = rig.idx['head']; rib.W[:] = [1, 0, 0, 0]; o.append(fixed(rib, .22))
    if wear: return wear(p, rig, f, b, H + o)
    jk = fitto(Cc[0]['top'], Cc[1], rig, .80, arm=.74); hemy = f.spine + .085; jk.rim = np.zeros((0, 2), int); jk = clip(jk, jk.P[:, 1] - hemy); op = lambda P: np.where(P[:, 2] > f.nz + .015, np.abs(P[:, 0]) - (.052 + .03 * ss(f.up + .10, hemy, P[:, 1])), .1); jk = clip(jk, f.wr - .012 - np.abs(jk.P[:, 0])); jk = hem(clip(jk, op(jk.P)), .012); jk.N = smooth_normals(jk.P, jk.T)
    im = jk.img; nologo(im, (0, 800, 1050, 1250), n=11); c = canvas(jk, f); l, S = lum(c.rgb), sat(c.rgb); strp = (l > .6) & c.isarm; panel = (l > .36) & ~c.isarm & (c.z > -.03) & (c.y < f.neck); d = ~(strp | panel); c.rgb[..., :][strp] = .2; grey(c, d.astype('f4'), .42, .95, gloss=.55); recol(c, gaussian_filter((panel).astype('f4'), .8), red, .5); c.paint(gaussian_filter(strp.astype('f4'), .8), red, glow=.9); od = op(c.P.reshape(-1, 3)).reshape(c.a.shape); c.paint(c.edge(.005 - np.abs(od - .008)) * (c.z > f.nz + .015) * ~c.isarm, '#f4f0ff', gloss=.6); c.paint(c.band(c.y, hemy - 1, hemy + .018) * ~c.isarm, grey=.5); c.paint(c.band(c.y, hemy + .018, hemy + .024) * ~c.isarm, red, glow=.9); c.done(); jk.cat = 2; jk.scale = .95; jk.ratio = .75; jk.name = 'top'
    sk = p['bottom']; y0 = f.spine + .06; bindskirt(sk, rig, y0); c = canvas(sk, f); im0 = c.rgb.copy(); grey(c, np.ones_like(c.a), .4, .98); hemline(c, 22, 30, '#f6f2ff'); belt = c.edge(c.y - (f.spine + .018)); recol_ = np.clip(lum(im0) / .72, 0, 1.1); c.rgb = c.rgb * (1 - K(belt)) + hexc('#25222f') * K(.7 + recol_ * .5) * K(belt); c.m[..., 0] *= 1 - belt; c.m[..., 2] = np.maximum(c.m[..., 2], belt * .6); c.done(); sk.scale = .6
    c = canvas(b, f); m0 = b.mask; c.m = m0.copy() if m0 is not None and m0.shape[:2] == c.a.shape else c.m; printb(c, ['#ff2f55', '#ffffff', '#ff7a3a', '#ff2f55', '#b01034']); over(c, f, f.crotch - .13, '#1d1a26', [(.010, .016, '#ff2f55'), (.022, .028, '#ff2f55')]); c.done()
    sh = sneakers(p, f, stripe=red); shorts(b, f); return done(p, f, b, [jk, sk, sh]) + H + o + [b, jk, sk, sh]
def mika(p, rig, wear=None):
    """long pink hair with two tails and ribbons; pastel college jacket, white pleated skirt, white long socks"""
    b = skin_of(p); nologos_b(b.img); nobelt(b.img); f = start(p, rig, 'f', 1.07, brow='#cf6a98'); pk, wh, aq = '#ff6fb0', '#fffafd', '#7fdcff'
    cap, lg, bun = longhair(p, rig, f); swing(lg, rig, 6, f.head + .0, .5, 4, key=lambda P: P[:, 0] / .5 + .5, st=46, dr=6, g=4., lim=.80)
    n, l, C = comps(bun); tails = []
    for s in (1, -1): q = only(bun, l, [i for i in range(n) if s * (C[i, 0] + C[i, 3]) > 0], 'tail'); r = np.array([s * .072, f.head + .150, -.066]); d = q.P - r; y = np.clip(-d[:, 1], 0, 1); q.P = r + d * [1.15, 2.05, 1.2] + np.stack([-s * .10 * (y / .22) ** 2 * 1., 0 * y, .035 * (y / .22) ** 1.5], 1); q.N = smooth_normals(q.P, q.T); swing(q, rig, 1, f.head + .11, .5, 4, key=lambda P: P[:, 0] * 0, st=46, dr=6, g=4., lim=.80); tails.append(q)
    H = hair([p['hair'], cap, lg] + tails, 5800, tip=lambda P: ss(f.head - .06, f.head - .36, P[:, 1]), contrast=.7, mid=.82) + hair([p['hair5']], 300, tip=lambda P: 1 + 0 * P[:, 0]); rb = p['hair6']; rb.J[:] = rig.idx['head']; rb.W[:] = [1, 0, 0, 0]; v = lum(rb.img); pn = p['hair3']; hue = pn.img[..., 0] - pn.img[..., 2]; pn.img[..., :3] = np.where(K(hue > .25), hexc('#ff5fa8'), np.where(K(hue < -.2), hexc('#ffffff'), pn.img[..., :3])); rb.img[..., :3] = np.clip(hexc('#ff8fc4') * K(.72 + v * 1.3), 0, 1); o = [fixed(rb, .22), fixed(starclip(p), .22)]
    if wear: return wear(p, rig, f, b, H + o)
    t = p['top']; c = canvas(t, f); l = lum(c.rgb); light = (l > .42); body = ~light; grey(c, gaussian_filter(body.astype('f4'), .7), .68, 1., gloss=.35, q=(10, 97)); recol(c, gaussian_filter(light.astype('f4'), .7), wh, .78, q=(12, 90)); c.done(); t.cat = 2; t.scale = 1.; t.ratio = .85
    sk = p['bottom']; bindskirt(sk, rig, f.spine + .06); c = canvas(sk, f); l0 = c.rgb.copy(); grey(c, np.ones_like(c.a), .55, 1.); hemline(c, 20, 29, pk); hemline(c, 35, 39, aq); belt = c.edge(c.y - (f.spine + .018)); c.rgb = c.rgb * (1 - K(belt)) + np.clip(hexc('#ff8fc4') * K(np.clip(lum(l0) / .72, .5, 1.15)), 0, 1) * K(belt); c.m[..., 0] *= 1 - belt; c.done(); sk.scale = .6
    c = canvas(b, f); c.m = b.mask.copy(); tee = (lum(c.rgb) < .3) & (sat(c.rgb) < .1) & (c.y > f.chest - .06) & (c.y < f.neck + .012); l = lum(c.rgb); k = K(gaussian_filter(tee.astype('f4'), .7)); c.rgb = c.rgb * (1 - k) + np.clip(hexc(wh) * K(.95 + (l - .14) * 1.2), 0, 1) * k; printb(c, ['#ff9ccf', '#ffd1e8', '#8fdcff', '#ff7fbd', '#ffb0da']); ck = (c.y > f.neck + .01) & (c.y < f.neck + .05) & ~c.isarm & (l < .4) & (sat(c.rgb) < .15) & ~b.hairy; k = K(gaussian_filter(ck.astype('f4'), .7)); c.rgb = c.rgb * (1 - k) + hexc('#ff8fc4') * K(.75 + l * 1.4) * k; over(c, f, f.crotch - .15, '#fdf8ff', [(.012, .020, pk), (.026, .031, aq)]); c.done()
    sh = sneakers(p, f, stripe=pk, strap='#ffd3e8', lo=.72); shorts(b, f); return done(p, f, b, [t, sk, sh]) + H + o + [b, t, sk, sh]
def starclip(p):
    """hair clips of sample B: the star and the crossed pins"""
    q = p['hair3'].copy('clips'); n, l, C = comps(q); return only(q, l, [i for i in range(n) if C[i, 4] > 1.41 and C[i, 5] > .1 or C[i, 0] < -.09 and C[i, 2] > 0])
def luna(p, rig, wear=None):
    """long straight midnight hair; pale knitted jacket, lace top, dark pleated skirt, tights, loafers"""
    B = base('B'); f = start(p, rig, 'f', 1.07, brow='#33365e'); b = p['body']; mv = head_to(B, (p, rig)); fb = Fig(*B); cap, lg, bun = longhair(B[0], B[1], fb); bang = B[0]['hair']; carry([bang, cap, lg, B[0]['hair5']], B[1], rig, mv); [hairspring(rig, c, f) for c in rig.chains]; lg.J[:] = rig.idx['head']; lg.W[:] = [1, 0, 0, 0]; x = lg.P[:, 0]; lg.P[:, 0] = x * (1 - .28 * ss(f.head, f.head - .4, lg.P[:, 1])); lg.P[:, 1] = f.head + (lg.P[:, 1] - f.head) * np.where(lg.P[:, 1] < f.head, 1.06, 1); swing(lg, rig, 6, f.head + .0, .5, 5, key=lambda P: P[:, 0] / .42 + .5, st=44, dr=6, g=4., lim=.80)
    H = hair([bang, cap, lg], 5000, tip=lambda P: ss(f.head - .10, f.head - .46, P[:, 1])) + hair([B[0]['hair5']], 300, tip=lambda P: 1 + 0 * P[:, 0])
    if wear: return wear(p, rig, f, b, H)
    t = p['top']; hy = f.spine + .03; t.rim = np.zeros((0, 2), int); c = canvas(t, f); S = sat(c.rgb); bl = gaussian_filter(((c.rgb[..., 2] > c.rgb[..., 0] + .05)).astype('f4'), .8); bt = gaussian_filter(((c.rgb[..., 0] > c.rgb[..., 2] + .18) & (c.ax < .06) & (c.z > .04)).astype('f4'), .8); grey(c, np.clip(1 - bl - bt, 0, 1), .62, .98, q=(1, 80)); recol(c, bl, '#4b63d8', .5); c.done(); t.cat = 2; t.scale = .95; t.ratio = .8
    sk = fitto(B[0]['bottom'], B[1], rig, 1.03, up=.0); bindskirt(sk, rig, f.spine + .062); c = canvas(sk, f); l0 = c.rgb.copy(); grey(c, np.ones_like(c.a), .42, .98); hemline(c, 18, 25, '#26305e'); belt = c.edge(c.y - (f.spine + .018)); c.done(); sk.scale = .6
    c = canvas(b, f); c.m = b.mask.copy(); c.done(); sh = p['shoes']; c = canvas(sh, f); grey(c, np.ones_like(c.a) * (sat(c.rgb) < .35), .3, 1., gloss=.8, q=(3, 99)); c.done(); sh.cat = 4; sh.scale = .4; sh.ratio = 1
    shorts(b, f); return done(p, f, b, [t, sk, sh]) + H + [b, t, sk, sh]
def coco(p, rig, wear=None):
    """honey bob; short yellow cardigan, white lace top, denim shorts, ankle socks, trainers"""
    A = base('A'); b = skin_of(p); nobelt(b.img); a = A[0]['body'].img; b.img[:935] = a[:935]; f = start(p, rig, 'f', 1.07, brow='#b88d50'); mv = head_to(A, (p, rig)); hs = [A[0][k] for k in ('hair', 'hair2', 'hair3', 'hair4')]; carry(hs, A[1], rig, mv); [hairspring(rig, c, f) for c in rig.chains]; H = hair(hs, 5200, tip=lambda P: ss(f.head + .05, f.head - .06, P[:, 1]), contrast=.4, mid=.88)
    if wear: return wear(p, rig, f, b, H)
    t = fitto(A[0]['top'], A[1], rig, 1.); hy = f.spine + .10; t.rim = np.zeros((0, 2), int); t = hem(clip(t, np.where(sleeve(t) > .5, 1, t.P[:, 1] - hy)), .012); c = canvas(t, f); bl = gaussian_filter((c.rgb[..., 2] > c.rgb[..., 0] + .05).astype('f4'), .8); bt = gaussian_filter(((c.rgb[..., 0] > c.rgb[..., 2] + .18) & (c.ax < .06) & (c.z > .04)).astype('f4'), .8); grey(c, np.clip(1 - bl - bt, 0, 1), .6, .98, q=(1, 80)); recol(c, bl, '#ff6f9c', .55); c.paint(c.band(c.y, hy - 1, hy + .022) * ~c.isarm, grey=.86); c.dark(.1 * c.band(c.y, hy - 1, hy + .022) * ~c.isarm * (np.sin(np.arctan2(c.x, c.z) * 90) > 0)); c.done(); t.cat = 2; t.scale = .95; t.ratio = .8
    st = fitto(A[0]['bottom'], A[1], rig, 1.); c = canvas(st, f); l = c.rgb.copy(); gold = (sat(c.rgb) > .12) & (c.y > f.spine); grey(c, 1 - gaussian_filter(gold.astype('f4'), .8), .5, .98); c.done(); st.cat = 3; st.scale = .5; st.ratio = .9
    c = canvas(b, f); c.m = b.mask.copy(); l = lum(c.rgb); cm = (l < .45) & (c.y > f.spine) & (c.y < f.neck + .01) & (sat(c.rgb) < .15) & ~b.hairy; k = K(gaussian_filter(cm.astype('f4'), .7)); c.rgb = c.rgb * (1 - k) + np.clip(hexc('#fffaf4') * K(.88 + l * .7), 0, 1) * k; tg = (c.y < f.crotch + .12) & (l < .3) & ~c.isarm; c.rgb = np.where(K(tg) > .5, hexc('#3a3550'), c.rgb); c.done()
    sh = sneakers(p, f, stripe='#ff6f9c', strap='#fff3c9', lo=.72); return done(p, f, b, [t, st, sh]) + H + [b, t, st, sh]
def kai(p, rig, wear=None):
    """dark tousled hair; two-tone techno jacket with lime lines, cargo trousers, pale boots"""
    f = start(p, rig, 'm', brow='#262b45'); b = p['body']; H = hair([p['hair']], 5000, tip=lambda P: ss(f.head + .12, f.head - .02, P[:, 1]) * ss(.02, -.04, P[:, 2]) * .9, contrast=1.5); lm = '#c8ff2e'; im = p['top'].img; nologo(im, (0, 800, 1050, 1250), n=11)
    if wear: return wear(p, rig, f, b, H)
    t = p['top']; c = canvas(t, f); l, S = lum(c.rgb), sat(c.rgb); red = (c.rgb[..., 0] > c.rgb[..., 1] + .12); st = (l > .6) & c.isarm; panel = (l > .36) & ~c.isarm & ~red & (c.y < f.neck + .03); panel = grey_closing(panel.astype('f4'), (9, 9)); sm = lambda m: gaussian_filter(np.asarray(m, 'f4'), .8); recol(c, sm(~red & ~st & (panel < .5)), '#34303f', .35, q=(2, 99)); grey(c, sm(panel), .55, 1.); c.paint(sm(st), lm, glow=.75); c.paint(sm(red), lm, glow=.5); c.done(); t.cat = 2; t.scale = 1.; t.ratio = .8
    q = p['bottom']; c = canvas(q, f); grey(c, np.ones_like(c.a), .45, 1., q=(3, 99.5)); y = f.knee + .0; c.done(); q.cat = 3; q.scale = .72; q.ratio = .8
    s = boots(p, f, lm); c = canvas(b, f); c.m = b.mask.copy(); c.done(); nolegs(b, f, f.ank + .10, f.hipy + .03); return done(p, f, b, [t, q, s]) + H + [b, t, q, s]
def boots(p, f, line=None):
    s = p['shoes']; c = canvas(s, f, (1024, 1024)); l = lum(c.rgb); w = l > .7; c.rgb[w] = .25; grey(c, np.ones_like(l), .35, 1., gloss=.3, q=(3, 99))
    if line: c.paint(gaussian_filter(w.astype('f4'), .8), line, glow=.6); c.paint(c.band(c.y, .012, .018), line, glow=.6)
    c.done(); s.cat = 4; s.scale = .42; s.ratio = .95; return s
def ren(p, rig, wear=None):
    """silver hair, long in the neck; white jacket worn open with gold lines, dark shirt, narrow dark trousers, black boots"""
    f = start(p, rig, 'm', all=.985, brow='#8a83a6'); b = p['body']; h = p['hair']; P = h.P; low = np.clip((f.head + .10 - P[:, 1]) / .15, 0, 1); bk = ss(.045, -.01, P[:, 2]); P[:, 1] -= .115 * low ** 1.4 * bk; P[:, 2] -= .012 * low * bk; P[:, 0] = -P[:, 0]; h.T = h.T[:, ::-1].copy(); h.N[:, 0] *= -1; gd, wh, ink = '#ffc94a', '#fbf9ff', '#17142a'
    L = {}; 
    for c in rig.chains:
        for j in c['b']: rig.pos[j] = rig.pos[j] * [-1, 1, 1]
        c['tail'][0] *= -1
        if c['kind'] == 'hair': k = float(ss(.045, -.01, c['tail'][2])); c['tail'][1] -= .115 * k; c.update(st=95, dr=5.5, lim=.75)
    H = hair([h], 5000, tip=lambda P: ss(f.head + .02, f.head - .14, P[:, 1]) * .9, contrast=1.5)
    if wear: return wear(p, rig, f, b, H)
    t = p['top']; nologo(t.img, (0, 800, 1050, 1250), n=11); t.rim = np.zeros((0, 2), int); hy = f.spine + .0; op = lambda P: np.where(P[:, 2] > f.nz + .02, np.abs(P[:, 0]) - (.050 + .050 * ss(f.up + .16, f.spine, P[:, 1])), .1); t = hem(clip(t, op(t.P)), .014); t.N = smooth_normals(t.P, t.T); c = canvas(t, f); l = lum(c.rgb); red = (c.rgb[..., 0] > c.rgb[..., 1] + .12); st = (l > .6) & c.isarm; panel = (l > .36) & ~c.isarm & (c.y < f.neck + .03); sm = lambda m: gaussian_filter(np.asarray(m, 'f4'), .8); c.rgb[st | red] = .16; grey(c, sm(~panel), .60, 1., q=(2, 99)); recol(c, sm(panel), '#2a2444', .5); c.paint(sm(st), gd, gloss=.4); od = op(c.P.reshape(-1, 3)).reshape(c.a.shape); c.paint(c.edge(.004 - np.abs(od - .008)) * (c.z > f.nz + .02) * ~c.isarm, gd, gloss=.5); c.done(); t.cat = 2; t.scale = 1.; t.ratio = .8
    q = p['bottom']; side = np.sign(sum((q.W * (q.J == rig.idx['left' + n])).sum(1) - (q.W * (q.J == rig.idx['right' + n])).sum(1) for n in ('UpperLeg', 'LowerLeg', 'Foot')) + 1e-6 * q.P[:, 0]); ax = np.stack([side * np.interp(q.P[:, 1], [f.ank, f.knee, f.crotch + .055], [rig.pos[rig.idx['leftFoot']][0], rig.pos[rig.idx['leftLowerLeg']][0], rig.pos[rig.idx['leftUpperLeg']][0]]), np.interp(q.P[:, 1], [f.ank, f.knee, f.crotch + .055], [rig.pos[rig.idx['leftFoot']][2] + .01, f.legz, .006])], 1); k = .27 * ss(f.crotch - .02, f.crotch - .26, q.P[:, 1]); q.P[:, [0, 2]] = q.P[:, [0, 2]] * (1 - k)[:, None] + ax * k[:, None]; q.N = smooth_normals(q.P, q.T); c = canvas(q, f); grey(c, np.ones_like(c.a), .45, 1., q=(3, 99.5)); c.done(); q.cat = 3; q.scale = .7; q.ratio = .8
    s = boots(p, f, None); c = canvas(b, f); c.m = b.mask.copy(); l = lum(c.rgb); tk = (l < .4) & (c.y > f.spine) & (c.y < f.neck) & ~c.isarm & (sat(c.rgb) < .1); k = K(gaussian_filter(tk.astype('f4'), .7)); c.rgb = c.rgb * (1 - k) + hexc(ink) * K(.8 + l * 2) * k; ch = c.edge(.0022 - np.abs(np.hypot(c.x, c.y - (f.neck - .02)) - .072)) * (c.z > f.nz) * (c.y < f.neck - .02); c.paint(c.edge(f.spine + .10 - c.y) * (c.y > f.hipy) * ~c.isarm, ink); c.paint(ch, gd, gloss=1); c.paint(c.edge(.008 - (np.abs(c.x) + np.abs(c.y - f.neck + .098))) * (c.z > 0), gd, gloss=1); c.done(); nolegs(b, f, f.ank + .10, f.hipy + .03); return done(p, f, b, [t, q, s]) + H + [b, t, q, s]
_T = dict(tris=16000, low=.4)
LIST = {'nova': dict(src='B', make=nova, **_T), 'kai': dict(src='C', make=kai, **_T), 'mika': dict(src='B', make=mika, **_T), 'ren': dict(src='C', make=ren, **_T), 'luna': dict(src='A', make=luna, **_T), 'coco': dict(src='B', make=coco, **_T)}
