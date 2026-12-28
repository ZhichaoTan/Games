import json, glob, os
from vrm import Vrm, BONES
o = {}
for p in sorted(glob.glob('/home/claude/work/src/vrm/vroid/beta/*.vrm')):
    v = Vrm(p); o[os.path.basename(p)[:-4]] = {b: [round(float(x), 5) for x in v.world[v.human[b]]] for b in BONES if b in v.human}
json.dump(o, open('/home/claude/work/A/skeleton.json', 'w'), indent=0)
for k, m in o.items(): print(k, len(m), 'head', m['head'], 'lhand', m['leftHand'], 'hips', m['hips'], 'foot', m['leftFoot'], m['leftToes'])
