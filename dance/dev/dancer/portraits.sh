#!/bin/bash
# static pictures of the dancers for lists and cards: assets/dancer-<id>-face.webp (256 square) and -card.webp (360x640), both with clear ground
cd "$(dirname "$0")"; T=${T:-/home/claude/work/A/por}; mkdir -p $T
python3 - > $T/job.json <<'P'
import json
W = dict(nova=('star', dict(joy=.0, fun=1), 22), kai=('cool', dict(fun=1), -16), mika=('show', dict(joy=1), 14), ren=('cool', dict(fun=.8), 20), luna=('show', dict(fun=1), -18), coco=('heart', dict(joy=.9), 0)); R = []
L = dict(key='#fffaf4', fill='#f2ecff', rim='#b7a6ff', dir=[.45, .5, .8])
for k, (p, f, t) in W.items():
    R.append(dict(name=k + '-card', w=720, h=1280, id=[k], pose=[p], face=f, turn=t, bg='none', light=L, gap=1.0, tall=1.10 if p == 'cool' else 1.32))
    R.append(dict(name=k + '-face', w=512, h=512, id=[k], pose=['stand'], face=dict(fun=1) if k != 'coco' else dict(joy=1), turn=-14 if t > 0 else 14, cam='face', bg='none', light=L, zoom=1.12, up=.15))
print(json.dumps(R))
P
/home/claude/work/gl node shot.js $T/ "$(cat $T/job.json)" | grep -v stall
python3 - $T ../../assets <<'P'
import sys, glob, os; from PIL import Image
for f in glob.glob(sys.argv[1] + '/*-*.png'):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBa'); im = im.resize((256, 256) if n.endswith('face') else (360, 640), Image.LANCZOS).convert('RGBA'); o = f'{sys.argv[2]}/dancer-{n}.webp'; im.save(o, quality=86, method=6); print(n, os.path.getsize(o) // 1024, 'KB')
P
