"""Reads a VRM 0.x file (binary glTF) with numpy: nodes, skins, meshes, pictures. Everything is turned half round about the y axis so that the figure looks along +Z."""
import json, struct, io, numpy as np
from PIL import Image
BONES = 'hips spine chest upperChest neck head leftShoulder leftUpperArm leftLowerArm leftHand rightShoulder rightUpperArm rightLowerArm rightHand leftUpperLeg leftLowerLeg leftFoot leftToes rightUpperLeg rightLowerLeg rightFoot rightToes'.split()
CT = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
TURN = np.array([-1, 1, -1], 'f4')
class Vrm:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
        s.j = json.loads(b[20:20 + n]); s.bin = b[20 + n + 8:]; s.v = s.j['extensions']['VRM']
        # CC0, or the official samples A, B, C of VRoid Studio: anyone may use, edit and redistribute them, for profit or not, no credit needed; never label them CC0, never sell the model file (vroid.pixiv.help 4402394424089, read 2026-12-28)
        m = s.v['meta']; assert m['licenseName'] == 'CC0' or (m['author'] == 'VRoid' and m['title'] in ('AvatarSample_A', 'AvatarSample_B', 'AvatarSample_C')), path
        N = s.j['nodes']; s.parent = [-1] * len(N)
        for i, x in enumerate(N):
            for c in x.get('children', []): s.parent[c] = i
        s.world = np.zeros((len(N), 3), 'f8')
        def walk(i, p):
            x = N[i]; r = x.get('rotation', [0, 0, 0, 1]); assert abs(abs(r[3]) - 1) < 1e-3, (i, r)
            s.world[i] = p + np.array(x.get('translation', [0, 0, 0]))
            for c in x.get('children', []): walk(c, s.world[i])
        for r in s.j['scenes'][0]['nodes']: walk(r, np.zeros(3))
        s.world = s.world * TURN
        s.human = {h['bone']: h['node'] for h in s.v['humanoid']['humanBones']}
        s.name = [x.get('name', '') for x in N]
    def acc(s, i):
        a = s.j['accessors'][i]; bv = s.j['bufferViews'][a['bufferView']]; dt = np.dtype('<' + CT[a['componentType']]); nc = NC[a['type']]
        o = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0) or dt.itemsize * nc
        if st == dt.itemsize * nc: r = np.frombuffer(s.bin, dt, a['count'] * nc, o).reshape(-1, nc)
        else: r = np.lib.stride_tricks.as_strided(np.frombuffer(s.bin, 'u1', a['count'] * st - (st - dt.itemsize * nc), o), (a['count'], dt.itemsize * nc), (st, 1)).copy().view(dt)
        if a.get('sparse'): raise ValueError('sparse')
        return r
    def image(s, texture):
        im = s.j['images'][s.j['textures'][texture]['source']]; bv = s.j['bufferViews'][im['bufferView']]; o = bv.get('byteOffset', 0)
        return Image.open(io.BytesIO(s.bin[o:o + bv['byteLength']])), im.get('name')
