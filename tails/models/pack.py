#!/usr/bin/env python3
"""Makes the baked animal files small and adds two lighter versions for animals that are further away (same points, fewer triangles).
   python pack.py [pig shiba ...]      changes assets/<name>.bin in place (ZMA1 -> ZMA2); files that are packed already are left alone. Run it after bake.py."""
import numpy as np, json, struct, sys, os, glob, zlib
import meshoptimizer as mo
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
LOD = [2500, 900]                                            # triangles of the lighter versions
def thin(idx, pos, tris):
    out = np.zeros(len(idx), np.uint32); err = np.zeros(1, np.float32); n = mo.simplify(out, idx.astype(np.uint32), pos.astype(np.float32), len(idx), len(pos), 12, tris * 3, .2, 0, err); return out[:n]
def pack(p):
    b = open(p, 'rb').read()
    if b[:4] != b'ZMA1': return None
    jl = struct.unpack('<I', b[4:8])[0]; H = json.loads(b[8:8 + jl]); o = 8 + jl; A = {}
    for k, (at, ty, dim) in H['lay'].items(): n = H['ni'] if k == 'idx' else H['nv'] * dim; A[k] = np.frombuffer(b, ty, n, o + at).reshape(-1, dim) if k != 'idx' else np.frombuffer(b, ty, n, o + at)
    pos = A['pos'][:, :3].astype(np.float32) / 32767; lods = [A['idx'].astype(np.int64)]
    for t in LOD:
        i = thin(lods[0].astype(np.uint32), pos, t)
        lods.append(i.astype(np.int64))
    B = bytearray(); lay = {}
    def put(k, a, delta):
        """column by column, each as the difference to the point before, low bytes first and then high bytes: this packs well"""
        a = a.reshape(len(a), -1); lay[k] = [len(B), a.dtype.name, a.shape[1]]; w = a.dtype.itemsize * 8; q = a.astype(np.int64); q = np.diff(q, axis=0, prepend=0) if delta else q; q = (q & (2 ** w - 1)).astype(np.uint16 if w == 16 else np.uint8).T.reshape(-1)
        if w == 16: B.extend((q & 255).astype(np.uint8).tobytes()); B.extend((q >> 8).astype(np.uint8).tobytes())
        else: B.extend(q.tobytes())
    for k in ('pos', 'nrm', 'comb', 'uv', 'bi', 'bw'): put(k, A[k], k in ('pos', 'nrm', 'comb', 'uv'))
    put('idx', np.concatenate(lods).astype(np.uint16), True); H['lods'] = [int(len(x)) for x in lods]; H['lay'] = lay; H['size'] = len(B); z = zlib.compressobj(9, zlib.DEFLATED, -15); pk = z.compress(bytes(B)) + z.flush(); j = json.dumps(H, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(p, 'wb').write(struct.pack('<4sI', b'ZMA2', len(j)) + j + pk); return [n // 3 for n in H['lods']], len(b), 8 + len(j) + len(pk)
if __name__ == '__main__':
    names = sys.argv[1:] or [os.path.basename(p)[:-4] for p in glob.glob(OUT + '/*.bin')]
    for n in names:
        r = pack(f'{OUT}/{n}.bin')
        if r: print(n, 'triangles', r[0], 'bytes', r[1], '->', r[2])
