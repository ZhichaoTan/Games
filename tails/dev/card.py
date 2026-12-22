"""python tails/dev/card.py <folder from dev/card.js>   makes src/card/: the meadow and every animal cut out, for the home page's card (hub/build.py puts them in the page)."""
import json, os, sys
import numpy as np
from PIL import Image
src, here = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'card')
os.makedirs(here, exist_ok=True)
I = json.load(open(os.path.join(src, 'info.json'))); D = I['D']; out = []; total = 0
def save(im, name, q):
    global total
    p = os.path.join(here, name); im.save(p, quality=q, method=6, alpha_quality=85); total += os.path.getsize(p); return name
save(Image.open(os.path.join(src, 'back.png')).convert('RGB'), 'back.webp', 66)
for k, a in enumerate(I['list']):
    b, w = (np.asarray(Image.open(os.path.join(src, '%d-%s.png' % (k, c))).convert('RGB')).astype(np.float32) for c in 'bw')
    al = np.clip(1 - (w - b).mean(2) / 255, 0, 1); al[al < .03] = 0; col = np.where(al[..., None] > 0, b / np.maximum(al, .03)[..., None], 0)
    ys, xs = np.where(al > .05); y0, y1, x0, x1 = ys.min() // 2 * 2, ys.max() + 1, xs.min() // 2 * 2, xs.max() + 1
    im = Image.fromarray(np.clip(np.dstack([col, al * 255]), 0, 255).astype(np.uint8), 'RGBA').crop((x0, y0, x1, y1))
    save(im, a['kind'] + '.webp', 80); out.append(dict(k=a['kind'], d=a['d'], x=round(x0 / D, 1), y=round(y0 / D, 1), w=round((x1 - x0) / D, 1), h=round((y1 - y0) / D, 1)))
out.sort(key=lambda a: -a['d'])
for a in out: del a['d']
json.dump(dict(w=I['W'], h=I['H'], list=out), open(os.path.join(here, 'card.json'), 'w')); print(json.dumps(out), total // 1024, 'KB')
