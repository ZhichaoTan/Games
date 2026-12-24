"""python3 tails/dev/map.py [folder]   turns the pictures that dev/map.js took into assets/map_<place>.webp and writes src/app/37-mapxy.js (where the eight stages lie on each). Needs Pillow."""
import json, pathlib, sys
from PIL import Image, ImageEnhance, ImageFilter
here = pathlib.Path(__file__).resolve().parent.parent; src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/work/shots/map')
xy = {}
for w in ('farm', 'beach', 'snow', 'town', 'forest', 'bamboo', 'candy', 'moon'):
    f = src / (w + '.png')
    if not f.exists(): continue
    im = Image.open(f).convert('RGB'); W, H = 720, 1191
    im = im.resize((W, H), Image.LANCZOS); im = ImageEnhance.Brightness(im).enhance(1.10); im = ImageEnhance.Color(im).enhance(1.04)
    to = here / 'assets' / ('map_%s.webp' % w); im.save(to, quality=74, method=6); xy[w] = json.loads((src / (w + '.json')).read_text())['xy']; print(w, to.stat().st_size // 1024, 'KB', xy[w])
(here / 'src/app/37-mapxy.js').write_text("/* Where the eight stages lie on the pictures of the map, in percent across and down. Written by dev/map.py. */\nTT.MAPXY = {\n" + ',\n'.join("  %s: %s" % (w, json.dumps(v)) for w, v in xy.items()) + '\n};\n')
