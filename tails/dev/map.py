"""python3 tails/dev/map.py [folder]   turns the pictures that dev/map.js took into assets/map_<place>.webp and writes src/app/37-mapxy.js (where the eight stages lie on each). Needs Pillow.
The pictures in use, `node tails/dev/map.js <place> "<query>"`: farm ev=.42&m=0   beach ev=.42&m=1&more=1.8   snow ev=.42&m=0&more=1.6   town ev=.42&m=1&more=2.3&seed=5   forest ev=.42&m=0&more=.85&seed=4
  bamboo ev=.36&m=1&more=.62&no=peak,curtain,canopy,skybridge,falls   candy ev=.42&m=0&lake=0&more=1.5&seed=5   moon ev=.42&m=1"""
LOOK = {'bamboo': (1.20, .80), 'moon': (1.28, 1.12)}  # brightness and colour of a place, where they differ from the others
import json, pathlib, sys
from PIL import Image, ImageEnhance, ImageFilter
here = pathlib.Path(__file__).resolve().parent.parent; src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/work/shots/map')
xy = {}
for w in ('farm', 'beach', 'snow', 'town', 'forest', 'bamboo', 'candy', 'moon'):
    f = src / (w + '.png')
    if not f.exists(): continue
    im = Image.open(f).convert('RGB'); W, H = 720, 1191
    im = im.resize((W, H), Image.LANCZOS); l, c = LOOK.get(w, (1.10, 1.04)); im = ImageEnhance.Brightness(im).enhance(l); im = ImageEnhance.Color(im).enhance(c)
    to = here / 'assets' / ('map_%s.webp' % w); im.save(to, quality=74, method=6); xy[w] = json.loads((src / (w + '.json')).read_text())['xy']; print(w, to.stat().st_size // 1024, 'KB', xy[w])
(here / 'src/app/37-mapxy.js').write_text("/* Where the eight stages lie on the pictures of the map, in percent across and down. Written by dev/map.py. */\nTT.MAPXY = {\n" + ',\n'.join("  %s: %s" % (w, json.dumps(v)) for w, v in xy.items()) + '\n};\n')
