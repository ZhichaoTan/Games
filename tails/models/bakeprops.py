#!/usr/bin/env python3
"""Packs the props of one world into one file: assets/<world>.bin
   python bakeprops.py farm [--only tree1,fence] [--stats] [--repack: nothing is built again, only the file is written]     (needs bpy for the shade; see README_PROPS.md)
props/<world>.py has PROPS = {name: function() -> propkit.Mesh or dict(mesh=Mesh, far=Mesh, meta={...})}. `far` = a lighter version for the distance."""
import numpy as np, json, struct, os, sys, time, zlib, importlib.util
from concurrent.futures import ProcessPoolExecutor
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
import propkit as P
OUT = os.path.join(here, '..', 'assets')
def load(w): p = os.path.join(here, 'props', w + '.py'); s = importlib.util.spec_from_file_location('props_' + w, p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
def weld(m):
    """same points once, ordered so that neighbours follow each other"""
    m.solid(); k = np.concatenate([np.round(m.v * 4000), np.round(m.nn * 60), np.round(m.c * 200), np.round(m.uv * 100), m.mat[:, None], m.cell[:, None], np.round(np.stack([m.ao, m.sway, m.gloss, m.glow, m.leaf], 1) * 60)], 1).astype(np.int64); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); f = inv[m.f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    new = np.full(len(first), -1); n = 0
    for x in f.reshape(-1):
        if new[x] < 0: new[x] = n; n += 1
    old = np.empty(n, int); ok = new >= 0; old[new[ok]] = first[np.where(ok)[0]]; o = P.Mesh(); o.f = new[f]
    for a in P.Mesh.K: setattr(o, a, getattr(m, a)[old])
    return o
def thin(f, v, tris):
    """a lighter set of triangles on the same points, for the distance (used when a prop has no far version of its own)"""
    import meshoptimizer as mo
    i = f.astype(np.uint32).reshape(-1).copy(); out = np.zeros(len(i), np.uint32); e = np.zeros(1, np.float32); n = mo.simplify(out, i, np.ascontiguousarray(v.astype(np.float32)), len(i), len(v), 12, tris * 3, .06, 0, e); return out[:n]
def one(job):
    try: return make(job)
    except Exception as e: import traceback; print('FAILED', job[1], traceback.format_exc(limit=-2).strip().replace(chr(10), ' | ')[-420:], flush=True); return job[1], {}
def make(job):
    w, name = job; t0 = time.time(); r = load(w).PROPS[name](); d = r if isinstance(r, dict) else dict(mesh=r); out = {}
    for key, nm in (('mesh', name), ('far', name + '.far')):
        if d.get(key) is None: continue
        m = d[key]; m = P.join(*m) if isinstance(m, (list, tuple)) else m; meta = dict(d.get('meta', {})); 
        if not meta.pop('noao', False): m = P.bake_ao(m, rays=26 if key == 'far' else 40, far=meta.pop('aofar', 2.2), ground=meta.pop('ground', True))
        m = weld(m); lo, hi = m.v.min(0), m.v.max(0); half = float((hi - lo).max() / 2) + 1e-6; mid = (lo + hi) / 2; b = {}
        b['pos'] = np.concatenate([np.round((m.v - mid) / half * 32767), m.mat[:, None]], 1).astype(np.int16); b['nrm'] = np.concatenate([np.round(np.clip(m.nn, -1, 1) * 127), np.round(np.clip(m.ao, 0, 1) * 127)[:, None]], 1).astype(np.int8); b['col'] = np.round(np.clip(np.concatenate([m.c, m.sway[:, None]], 1), 0, 1) * 255).astype(np.uint8); b['ext'] = np.round(np.clip(np.stack([m.gloss, m.glow, m.leaf, m.cell / 8.0], 1), 0, 1) * 255).astype(np.uint8); b['uv'] = np.round(np.clip(m.uv, -120, 120) * 256).astype(np.int16); b['idx'] = m.f.astype(np.uint16).reshape(-1)
        tri = m.f.size // 3; lod = None
        if key == 'mesh' and d.get('far') is None and tri > 260 and not meta.get('leafy') and not meta.pop('nolod', 0): lod = thin(m.f, m.v, max(90, tri // 5))
        if lod is not None and len(lod) < m.f.size * .75: b['idx2'] = lod.astype(np.uint16)
        out[nm] = dict(b=b, info=dict(nv=len(m.v), ni=int(m.f.size), mid=[round(float(x), 5) for x in mid], half=round(half, 5), lo=[round(float(x), 3) for x in lo], hi=[round(float(x), 3) for x in hi], **({'meta': meta} if meta else {})), t=time.time() - t0)
    return name, out
def coarse(b, half, fine=.0014):
    """points, normals and colours on coarser steps: no difference to the eye, but the file packs a fifth smaller"""
    g = 2 ** max(0, int(np.floor(np.log2(fine / half * 32767)))); b = dict(b); p = b['pos'].astype(np.int32); p[:, :3] = np.clip(np.round(p[:, :3] / g) * g, -32767, 32767); b['pos'] = p.astype(np.int16); n = b['nrm'].astype(np.int32); n[:, :3] = np.clip(np.round(n[:, :3] / 4) * 4, -127, 127); n[:, 3] = np.clip(np.round(n[:, 3] / 3) * 3, 0, 127); b['nrm'] = n.astype(np.int8); c = b['col'].astype(np.int32); c[:, :3] = np.clip(np.round(c[:, :3] / 4) * 4, 0, 255); b['col'] = c.astype(np.uint8); return b
def main():
    a = sys.argv[1:]; w = a[0]; only = a[a.index('--only') + 1].split(',') if '--only' in a else None; names = list(load(w).PROPS); cache = os.path.join(here, '.cache', w + '.props'); import pickle; old = pickle.load(open(cache, 'rb')) if os.path.exists(cache) else {}; t0 = time.time(); todo = [n for n in names if n not in old] if '--repack' in a else [n for n in names if not only or n in only or n not in old]
    res = {}
    if todo:
        with ProcessPoolExecutor(min(3, len(todo))) as ex: res = dict(ex.map(one, [(w, n) for n in todo]))
    for n in names:
        if not res.get(n): res[n] = old.get(n) or {}
    os.makedirs(os.path.dirname(cache), exist_ok=True); pickle.dump(res, open(cache, 'wb')); M = {}; parts = []; at = 0
    for r in res.values():
        for q in r.values(): q['b'] = coarse(q['b'], q['info']['half'])
    for key in ('pos', 'nrm', 'col', 'ext', 'uv', 'idx', 'idx2'):
        for n in names:
            for nm, q in res[n].items():
                if key not in q['b']: continue
                x = q['b'][key]
                if key == 'idx2': M[nm]['ni2'] = len(x)
                if key == 'pos': y = x.copy(); y[1:] -= x[:-1]; raw = y.astype(np.int16)
                elif key in ('idx', 'idx2'): y = x.astype(np.int32); raw = np.concatenate([y[:1], y[1:] - y[:-1]]).astype(np.int16)
                else: raw = x
                if raw.ndim > 1: raw = raw.T
                if raw.dtype.itemsize == 2: r = raw.reshape(-1).view(np.uint8).reshape(-1, 2); by = r[:, 0].tobytes() + r[:, 1].tobytes()          # low bytes, then high bytes: packs much better
                else: by = raw.tobytes()
                M.setdefault(nm, dict(q['info']))[key] = at; parts.append(by); at += len(by)
    blob = b''.join(parts); z = zlib.compressobj(9, zlib.DEFLATED, -15); pk = z.compress(blob) + z.flush(); mats = getattr(load(w), 'META', {}); j = json.dumps(dict(world=w, size=len(blob), meshes=M, meta=mats), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{OUT}/{w}.bin', 'wb').write(struct.pack('<4sI', b'ZMK1', len(j)) + j + pk)
    if '--stats' in a or only:
        for n in names:
            for nm, q in res[n].items(): print(f"{nm:22s} {q['info']['ni'] // 3:6d} tri (light {len(q['b'].get('idx2', [])) // 3:5d}) {q['info']['nv']:6d} pts  {np.array(q['info']['hi']) - np.array(q['info']['lo'])}  {q['t']:.1f} s")
    print(w, len(names), 'props', sum(q['info']['ni'] // 3 for r in res.values() for q in r.values()), 'triangles', len(pk) // 1024, 'KB packed', round(time.time() - t0, 1), 's')
if __name__ == '__main__': main()
