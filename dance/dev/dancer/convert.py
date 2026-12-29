#!/usr/bin/env python3
"""VRoid sample model -> light dancer: assets/dancer-<id>.bin + dancer-<id>.webp (colour) + dancer-<id>-m.webp (glow, gloss); the alpha of the colour sheet holds the tint amount: 0 = cut away, 1 = own colour .. 0.5 = tinted (so that cut edges keep the tint).
   python3 dance/dev/dancer/convert.py [id or id-outfit ...]     looks.py says what every dancer wears, fits.py what else there is. FAST=1 leaves the shade by rays out, OUT=folder writes elsewhere.
   .bin: u32 length of the JSON head, head, then the arrays named in head.a = {name: [type, offset, count]}"""
import sys, os, json, struct, numpy as np
from PIL import Image
from vrm import Vrm, BONES, TURN
import mesh as M
from mesh import Part
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT', os.path.join(HERE, '..', '..', 'assets')); SRC = os.environ.get('VRM', '/home/claude/work/src/vrm/vroid/stable')
FING = [f'{s}{f}{k}' for s in ('left', 'right') for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Little') for k in ('Proximal', 'Intermediate', 'Distal')]
CATS = 'skin hair top bottom shoes eyes fixed'.split()
MORPH = dict(joy='Joy', fun='Fun', sorrow='Sorrow', angry='Angry', a='A', i='I', u='U', e='E', o='O', blink='Blink', blinkL='Blink_L', blinkR='Blink_R', smile='MTH_Joy')   # smile = the mouth of joy alone, by the name of its shape
KIND = [('FaceBrow', 'brow'), ('FaceMouth', 'mouth'), ('EyeIris', 'iris'), ('EyeHighlight', 'glint'), ('EyeWhite', 'white'), ('_Face_00_SKIN', 'face'), ('FaceEyelash', 'lash'), ('FaceEyeline', 'line'), ('EyeExtra', 'extra'), ('_Body_', 'body'), ('_Tops_', 'top'), ('_Bottoms_', 'bottom'), ('AccessoryNeck', 'neck'), ('_Shoes_', 'shoes'), ('HairBack', 'hairback'), ('HAIR_02', 'hair2'), ('HAIR_03', 'hair3'), ('HAIR_04', 'hair4'), ('HAIR_05', 'hair5'), ('HAIR_06', 'hair6'), ('_HAIR', 'hair')]
class Rig: pass
def load(src):
    """-> parts {kind: Part}, rig"""
    v = Vrm(f'{SRC}/{src}.vrm'); r = Rig(); r.v = v; r.names = BONES + FING; r.pos = [v.world[v.human[b]] for b in r.names]; r.parent = []; node = {v.human[b]: i for i, b in enumerate(r.names)}
    def up(n):
        while n >= 0 and n not in node: n = v.parent[n]
        return node.get(n, 0) if n >= 0 else -1
    for b in r.names: r.parent.append(up(v.parent[v.human[b]]) if b != 'hips' else -1)
    r.chains = []
    for g in v.v['secondaryAnimation']['boneGroups']:
        if g['comment'] in ('Bust', 'Sleeve', 'Skirt', 'Hood', 'HoodString', 'TopsUpperArm'): continue      # own cloth is made for these; busts stay still
        for b in g['bones']:
            js = []; n = b
            while True:
                js.append(n); c = v.j['nodes'][n].get('children', [])
                if not c: break
                n = c[0]
            idx = []
            for n in js[:-1]: node[n] = len(r.names); idx.append(len(r.names)); r.names.append(f's{len(r.names)}'); r.pos.append(v.world[n]); r.parent.append(up(v.parent[n]))
            if idx: r.chains.append(dict(kind='string' if g['comment'] == 'HoodString' else 'hair', b=idx, tail=[float(x) for x in v.world[js[-1]]], r=round(float(g['hitRadius']), 4), st=round(float(g['stiffiness']), 3), g=0.0, dr=round(float(g['dragForce']), 2)))
    skin = v.j['skins']; parts = {}; mesh_node = {x['mesh']: x.get('skin') for x in v.j['nodes'] if 'mesh' in x}; bs = {g['name']: g['binds'] for g in v.v['blendShapeMaster']['blendShapeGroups']}
    for mi, m in enumerate(v.j['meshes']):
        joints = np.array([up(n) for n in skin[mesh_node[mi]]['joints']]); by = {}
        for p in m['primitives']: by.setdefault(p['material'], []).append(p)
        for mat, ps in by.items():
            mt = v.v['materialProperties'][mat]; nm = v.j['materials'][mat]['name']; kind = next(k for t, k in KIND if t in nm)
            if kind == 'extra': continue
            a = ps[0]['attributes']; assert len({p['attributes']['POSITION'] for p in ps}) == 1
            T = np.concatenate([v.acc(p['indices']).reshape(-1, 3) for p in ps]); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
            D = {}
            if m['name'].startswith('Face'):
                tg = ps[0]['targets']; names = (ps[0].get('extras') or m.get('extras'))['targetNames']
                for k, g in MORPH.items():
                    d = 0
                    for b in (bs[g] if g in bs else [dict(index=next(i for i, n in enumerate(names) if n.endswith(g)), weight=100)]): d = d + v.acc(tg[b['index']]['POSITION']) * (b['weight'] / 100) * TURN
                    D[k] = d
            im, _ = v.image(mt['textureProperties']['_MainTex']); im = np.asarray(im.convert('RGBA')).astype('f4') / 255; c = np.array(mt['vectorProperties']['_Color'], 'f4'); im = im * c
            W = v.acc(a['WEIGHTS_0']).astype('f8'); W /= W.sum(1, keepdims=True)
            parts[kind] = Part(kind, v.acc(a['POSITION']) * TURN, v.acc(a['NORMAL']) * TURN, v.acc(a['TEXCOORD_0']), joints[v.acc(a['JOINTS_0']).astype(int)], W, T, im, None, 0, D).take(np.ones(len(T), bool))
    r.idx = {n: i for i, n in enumerate(r.names)}; return parts, r
# ---- extra bones that keep joints full: near = the turn of a limb without its twist, half = half way between two bones
NEAR = [f'{s}{b}' for s in ('left', 'right') for b in ('UpperArm', 'LowerArm', 'UpperLeg')]; HALF = [f'{s}{b}' for s in ('left', 'right') for b in ('UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot')] + ['neck']
ENDS = {'UpperArm': 'LowerArm', 'LowerArm': 'Hand', 'UpperLeg': 'LowerLeg'}
def helpers(rig, P, J, W):
    n = len(P); B = len(rig.names); full = np.zeros((n, B + len(NEAR) + len(HALF))); np.add.at(full, (np.arange(n)[:, None], J), W)
    for i, h in enumerate(HALF):
        b = rig.idx[h]; p = rig.parent[b]; s = full[:, b] + full[:, p]; ok = (full[:, b] > 1e-3) & (full[:, p] > 1e-3); q = np.divide(full[:, b], s, out=np.zeros(n), where=s > 0)
        lo = np.where(q < .5, 2 * q, 2 - 2 * q) * s; full[ok, B + len(NEAR) + i] += lo[ok]; full[ok, p] = (np.clip(1 - 2 * q, 0, 1) * s)[ok]; full[ok, b] = (np.clip(2 * q - 1, 0, 1) * s)[ok]
    for i, h in enumerate(NEAR):
        b = rig.idx[h]; k = 4 if h[0] == 'l' else 5; e = rig.idx[h[:k] + ENDS[h[k:]]]
        a = rig.pos[e] - rig.pos[b]; t = np.clip(((P - rig.pos[b]) @ a) / (a @ a), 0, 1); t = np.clip((t - .08) / .84, 0, 1); w = full[:, b].copy(); full[:, b] = w * t; full[:, B + i] = w * (1 - t)
    o = np.argsort(-full, 1)[:, :4]; w = np.take_along_axis(full, o, 1); w[w < .012] = 0; return o, w / w.sum(1, keepdims=True)
def pack(rects, W, H, pad=3):
    """shelf packing of (w,h) -> places or None"""
    order = sorted(range(len(rects)), key=lambda i: -rects[i][1]); sky = [(0, 0, W)]; out = [None] * len(rects)
    for i in order:
        w, h = rects[i][0] + pad * 2, rects[i][1] + pad * 2; best = None
        for k, (x, y, _) in enumerate(sky):
            if x + w > W: continue
            yy = 0; xx = x + w
            for (a, b, c) in sky:
                if a < xx and a + c > x: yy = max(yy, b)
            if yy + h <= H and (best is None or (yy + h, x) < best[:2]): best = (yy + h, x, yy)
        if best is None: return None
        _, x, y = best; out[i] = (x + pad, y + pad); new = []
        for (a, b, c) in sky:
            if a + c <= x or a >= x + w: new.append((a, b, c)); continue
            if a < x: new.append((a, b, x - a))
            if a + c > x + w: new.append((x + w, b, a + c - x - w))
        new.append((x, y + h, w)); sky = sorted(new)
    return out
def resize(a, w, h): return np.stack([np.asarray(Image.fromarray(a[:, :, c].astype('f4'), 'F').resize((w, h), Image.LANCZOS if w < a.shape[1] else Image.BICUBIC)) for c in range(a.shape[2])], 2).clip(0, 1)
def bleed(rgb, a, n=8):
    """carry colour from the painted parts into the clear ones, so that no dark seam shows"""
    from scipy.ndimage import distance_transform_edt
    if (a > .5).all() or not (a > .5).any(): return rgb
    i = distance_transform_edt(a <= .5, return_distances=False, return_indices=True); return rgb[i[0], i[1]]
def islands(ps, w, h):
    """rectangles (texels) that hold the used pieces of a picture: pieces that lie close together share one"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    U = np.concatenate([p.U for p in ps]) * [w, h]; T, o = [], 0
    for p in ps: T.append(p.T + o); o += len(p.P)
    T = np.concatenate(T); key = np.unique(np.round(U, 1), axis=0, return_inverse=True)[1].ravel(); n, lab = connected_components(coo_matrix((np.ones(len(T) * 2), (np.concatenate([key[T[:, 0]], key[T[:, 1]]]), np.concatenate([key[T[:, 1]], key[T[:, 2]]]))), (key.max() + 1,) * 2), False); l = lab[key]; used = np.unique(T); R = {}
    lo = np.full((n, 2), 1e9); hi = np.full((n, 2), -1e9); np.minimum.at(lo, l[used], U[used]); np.maximum.at(hi, l[used], U[used]); B = [list(np.floor(a - 1)) + list(np.ceil(b + 1)) for a, b in zip(lo, hi) if a[0] < 1e8]; ar = lambda r: (r[2] - r[0] + 12) * (r[3] - r[1] + 12); un = lambda a, b: [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]
    go = True
    while go:
        go = False; B.sort(key=ar)
        for i in range(len(B)):
            j = min((j for j in range(len(B)) if j != i), key=lambda j: ar(un(B[i], B[j])) - ar(B[i]) - ar(B[j]), default=None)
            if j is not None and ar(un(B[i], B[j])) <= (ar(B[i]) + ar(B[j])) * 1.12: B[j] = un(B[i], B[j]); B.pop(i); go = True; break
    return [tuple(int(x) for x in r) for r in B]
def atlas(parts, W=2048, H=1024):
    """places the used pieces of every picture in one sheet; parts that share a picture share the place. part.scale = how many thousand texels the whole picture is wide"""
    G = {}
    for p in parts: G.setdefault(id(p.img), []).append(p)
    jobs = []
    for ps in G.values():
        h, w = ps[0].img.shape[:2]; jobs += [(ps, np.array(r[:2]), np.array(r[2:]), max(p.scale for p in ps) * 1000 / w) for r in islands(ps, w, h)]
    s = 2.
    while True:
        R = [(max(4, round((hi[0] - lo[0]) * k * s)), max(4, round((hi[1] - lo[1]) * k * s))) for _, lo, hi, k in jobs]; pl = pack(R, W, H) if sum(a * b for a, b in R) < W * H else None
        if pl: break
        s *= .985
    A = np.zeros((H, W, 4), 'f4'); K = np.zeros((H, W, 3), 'f4'); used = np.zeros((H, W), bool)
    for p in parts: p.UV = np.full((len(p.P), 2), np.nan)
    for (ps, lo, hi, _), (w, h), (x, y) in zip(jobs, R, pl):
        img = ps[0].img; ih, iw = img.shape[:2]; yy = np.arange(lo[1], hi[1]) % ih; xx = np.arange(lo[0], hi[0]) % iw; src = img[yy][:, xx]; al = src[:, :, 3:]; rgb = bleed(src[:, :, :3], al[:, :, 0]); src = resize(np.concatenate([rgb, al], 2), w, h); mk = None
        if ps[0].mask is not None: mh, mw = ps[0].mask.shape[:2]; mk = resize(ps[0].mask[(yy * mh // ih)][:, (xx * mw // iw)], w, h); K[y:y + h, x:x + w, 1:] = mk[:, :, 1:]
        if ps[0].group == 'solid': src[:, :, 3] = np.where(src[:, :, 3] < .5, 0, 1 - .5 * (mk[:, :, 0] if mk is not None else 0))
        A[y:y + h, x:x + w] = src; used[y:y + h, x:x + w] = True
        for p in ps: q = p.U * [iw, ih]; i = (q >= lo - .01).all(1) & (q <= hi + .01).all(1); p.UV[i] = np.stack([(x + (q[i, 0] - lo[0]) / (hi[0] - lo[0]) * w) / W, (y + (q[i, 1] - lo[1]) / (hi[1] - lo[1]) * h) / H], 1)
    for p in parts: assert np.isfinite(p.UV[np.unique(p.T)]).all(), p.name
    from scipy.ndimage import distance_transform_edt
    i = distance_transform_edt(~used, return_distances=False, return_indices=True); A = A[i[0], i[1]]; K = K[i[0], i[1]]; print('   sheet scale %.2f' % s, 'pieces', len(jobs)); return A, K
def shade(P, N, A, rays=40, far=.35):
    """how open to the light a point is, 0..1, by rays over the half sphere"""
    if os.environ.get('FAST'): return np.ones(len(P))
    g = (1 + 5 ** .5) / 2; k = np.arange(rays) + .5; z = 1 - 2 * k / rays; t = 2 * np.pi * k / g; D = np.stack([np.sqrt(1 - z * z) * np.cos(t), z, np.sqrt(1 - z * z) * np.sin(t)], 1); a, b, c = A[:, 0], A[:, 1], A[:, 2]; s = np.zeros(len(P)); w = np.zeros(len(P))
    for d in D: q = np.maximum(N @ d, 0); on = q > .05; h, _, _, _ = M._ray(P[on] + N[on] * .002, np.repeat(d[None], on.sum(), 0), a, b - a, c - a, far, .001); s[on] += q[on] * (h < 0); w += np.where(on, q, 0)
    return s / np.maximum(w, 1e-6)
def fit(parts, rig):
    """sizes for hats, glasses and bands, measured from the bone they sit on"""
    g = lambda *n: np.concatenate([p.P[np.unique(p.T)] for p in parts if p.name in n]); hd, uc, wr = (rig.pos[rig.idx[b]] for b in ('head', 'upperChest', 'leftHand')); H = g('hair', 'hair2', 'hair3', 'cap', 'face') - hd; e = g('iris') - hd; q = lambda a, p: round(float(np.percentile(a, p)), 4); near = H[(np.abs(H[:, 0]) < .05) & (np.abs(H[:, 2] - .01) < .06)]; band = H[(H[:, 1] > .05) & (H[:, 1] < .13)]; mid = band[np.abs(band[:, 2] - .01) < .035]; hi = H[(H[:, 1] > .13) & (H[:, 1] < .17)]; B = g(*[p.name for p in parts if p.name not in ('hair', 'hair2', 'hair3', 'hair4', 'hair5', 'hair6', 'cap', 'long', 'tail', 'bun', 'clips', 'face', 'mouth', 'iris', 'white')]); ch = B[(np.abs(B[:, 1] - uc[1] - .03) < .05) & (np.abs(B[:, 0]) < .06)] - uc; w = B[(np.abs(B[:, 0] - wr[0] + .035) < .02)] - wr
    return dict(top=q(near[:, 1], 92), side=q(np.abs(mid[:, 0]), 80), front=q(hi[np.abs(hi[:, 0]) < .05][:, 2], 96), back=max(.1, q(-H[(np.abs(H[:, 1] - .1) < .04) & (np.abs(H[:, 0]) < .05)][:, 2], 90)), eye=[round(float(np.abs(e[:, 0]).mean()), 4), round(float(e[:, 1].mean()), 4), round(float(e[:, 2].max()), 4)], spine=q(-ch[:, 2], 97), wrist=q(np.hypot(w[:, 1], w[:, 2]), 95))
def trim(parts, rig):
    """bones and swinging lines that move nothing go"""
    n = len(BONES) + len(FING); used = {int(j) for p in parts for j in np.unique(p.J[p.W > .004])}; ch = [c for c in rig.chains if set(c['b']) & used]; keep = list(range(n)) + sorted(j for c in ch for j in c['b']); re = np.zeros(len(rig.names), int); re[keep] = np.arange(len(keep))
    for p in parts: p.J = re[p.J].astype('i4')
    rig.pos = [rig.pos[i] for i in keep]; rig.parent = [int(re[rig.parent[i]]) if rig.parent[i] >= 0 else -1 for i in keep]; rig.names = rig.names[:n] + [f's{i}' for i in range(n, len(keep))]; rig.chains = [{**c, 'b': [int(re[j]) for j in c['b']]} for c in ch]
def write(name, parts, rig, cfg):
    trim(parts, rig)
    parts = [p for p in parts if len(p.T)]; A, K = atlas(parts, *cfg.get('sheet', (2048, 1024))); order = [p for g in ('solid', 'line') for p in parts if p.group == g]; order.sort(key=lambda p: (p.group == 'line', not p.D, p.name))
    # ---- reduce every part, twice
    total = sum(len(p.T) * p.ratio for p in order); faces = sum(len(p.T) * p.ratio for p in order if p.D or len(p.T) < 330); k = min(1, (cfg.get('tris', 13600) - faces) / (total - faces))
    for p in order: p.ratio *= 1 if p.D or len(p.T) < 330 else k
    for p in order:
        L = np.zeros((len(p.P), len(rig.names))); np.add.at(L, (np.arange(len(p.P))[:, None], p.J), p.W); fold = lambda a, b: L[:, rig.idx[a]] + L[:, rig.idx[b]]
        bend = np.stack([fold('left' + b, 'right' + b) for b in ('UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot')] + [L[:, rig.idx['chest']]], 1); mo = np.concatenate([p.D[k] for k in ('joy', 'a', 'blink')], 1) * 20 if p.D else np.zeros((len(p.P), 1))
        p.A = np.concatenate([p.N, p.U, bend, mo], 1); p.aw = [.35] * 3 + [.8] * 2 + [.12] * 7 + [.5] * mo.shape[1]
    job = lambda p, T, n: (p.name, p.P, T, p.A, p.aw, max(24, n), .5, getattr(p, 'lock', None), ['PreserveFolds'] if p.D else [])
    lod = [M.reduce([job(p, p.T, len(p.T) * p.ratio) for p in order])]; lod.append(M.reduce([job(p, t, len(p.T) * p.ratio * getattr(p, 'low', cfg.get('low', .42))) for p, t in zip(order, lod[0])]))
    P, N, U, J, W, C, O, D, base = [], [], [], [], [], [], [], {k: [] for k in MORPH}, 0; I = [[], []]; rng = []
    for l in (0, 1): rng.append({})
    face = 0; allA = np.concatenate([p.P[t] for p, t in zip(order, lod[0]) if p.group == 'solid'])
    for k, p in enumerate(order):
        u = np.unique(np.concatenate([lod[0][k].ravel(), lod[1][k].ravel()])); re = np.full(len(p.P), -1); re[u] = np.arange(len(u)) + base; base += len(u)
        for l in (0, 1): I[l].append((p.group, re[lod[l][k]]))
        ao = shade(p.P[u], p.N[u], allA) if p.group == 'solid' and not getattr(p, 'noshade', False) else np.ones(len(u)); ao = np.clip(ao + getattr(p, 'aobias', 0), 0, 1)
        cat = np.full(len(u), p.cat) if p.vcat is None else p.vcat[u]; tip = getattr(p, 'tip', np.zeros(len(p.P)))[u]; sk = float(p.name in ('body', 'face') or getattr(p, 'skin', False)); j, w = helpers(rig, p.P[u], p.J[u], p.W[u])
        C.append(np.stack([cat, np.round(tip * 255), np.round(ao * 255), np.full(len(u), sk * 255)], 1)); O.append(np.broadcast_to(p.outline if not isinstance(p.outline, np.ndarray) else p.outline[u], len(u)))
        P.append(p.P[u]); N.append(p.N[u]); U.append(p.UV[u]); J.append(j); W.append(w)
        if p.D: face = base
        for m in MORPH: D[m].append(p.D[m][u] if p.D else np.zeros((len(u), 3)))
    cat = lambda x: np.concatenate(x); P, N, U, J, W, C, O = map(cat, (P, N, U, J, W, C, O)); N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9); buf = bytearray(); arr = {}
    # the line parts carry morphs too, so faces are not one block: number the morphing points
    mv = np.any([np.abs(cat(D[m])).max(1) > 2e-5 for m in MORPH], 0); mid = np.full(len(P), -1); mid[mv] = np.arange(mv.sum())
    def put(name, a, t):
        while len(buf) % 4: buf.append(0)
        a = np.ascontiguousarray(a).astype(t); arr[name] = [t[1:], len(buf), int(a.size)]; buf.extend(a.tobytes())
    lo, hi = P.min(0), P.max(0); mid_, sc = (lo + hi) / 2, (hi - lo).max() / 2
    put('pos', np.concatenate([np.round((P - mid_) / sc * 32767), mid[:, None]], 1), '<i2'); w8 = np.round(W * 255).astype(int); w8[np.arange(len(w8)), w8.argmax(1)] += 255 - w8.sum(1)
    put('nor', np.concatenate([np.round(N * 127), np.round(np.clip(O, 0, 1) * 127)[:, None]], 1), '<i1'); put('uv', np.round(np.clip(U, 0, 1) * 65535), '<u2'); put('cat', C, '<u1'); put('ji', J, '<u1'); put('jw', w8, '<u1'); draw = []
    ind = []; off = 0
    for l in (0, 1):
        d = {}
        for g in ('solid', 'line'):
            t = np.concatenate([x for gg, x in I[l] if gg == g] or [np.zeros((0, 3), int)]); ind.append(t); d[g] = [off, int(t.size)]; off += t.size
        draw.append(d)
    put('idx', np.concatenate(ind), '<u2'); mor = {}; X, V = [], []
    for m in MORPH:
        d = cat(D[m]); on = np.where(np.abs(d).max(1) > 3e-5)[0]; k = float(np.abs(d).max()); mor[m] = [sum(map(len, X)), len(on), round(k, 6)]; X.append(mid[on]); V.append(d[on] / k)
    put('mi', np.concatenate(X), '<u2'); put('mv', np.round(np.concatenate(V) * 127), '<i1')
    H = dict(id=name, sc=[round(float(sc), 6)] + [round(float(x), 6) for x in mid_], nm=int(mv.sum()), morph=mor, draw=draw, bones=[[n, p, *[round(float(x), 5) for x in q]] for n, p, q in zip(rig.names, rig.parent, rig.pos)], near=[rig.idx[b] for b in NEAR], half=[rig.idx[b] for b in HALF], fit=fit(order, rig), chains=rig.chains, top=round(float(P[:, 1].max()), 4), a=arr)
    h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-(4 + len(h)) % 4); os.makedirs(OUT, exist_ok=True); open(f'{OUT}/dancer-{name}.bin', 'wb').write(struct.pack('<I', len(h)) + h + buf)
    im = Image.fromarray(np.round(A * 255).astype('u1'), 'RGBA'); im.save(f'{OUT}/dancer-{name}.webp', quality=cfg.get('q', 82), method=6, exact=True, alpha_quality=90); k = Image.fromarray(np.round(K * 255).astype('u1'), 'RGB').resize((im.width // 2, im.height // 2), Image.BOX); k.save(f'{OUT}/dancer-{name}-m.webp', quality=78, method=6)
    sz = [os.path.getsize(f'{OUT}/dancer-{name}{x}') // 1024 for x in ('.bin', '.webp', '-m.webp')]
    print(f'{name}: points {len(P)} (morph {int(mv.sum())}), triangles', [sum(d[g][1] for g in d) // 3 for d in draw], 'bones', len(rig.names), '+', len(NEAR) + len(HALF), 'chains', len(rig.chains), 'KB', sz, sum(sz)); print('   ', {p.name: [len(p.T), len(lod[0][k]), len(lod[1][k])] for k, p in enumerate(order)})
    if os.environ.get('SHEET'): im.save(f'/home/claude/work/A/sheet-{name}.png'); k.save(f'/home/claude/work/A/sheet-{name}-m.png')
if __name__ == '__main__':
    sys.path.insert(0, HERE); import looks, fits
    for who in sys.argv[1:] or [*looks.LIST, *fits.LIST]:
        cfg = looks.LIST[who.split('-')[0]]; parts, rig = looks.base(cfg['src']); wear = fits.LIST[who] if '-' in who else None; write(who, cfg['make'](parts, rig, wear), rig, {**cfg, **getattr(wear, 'cfg', {})})
