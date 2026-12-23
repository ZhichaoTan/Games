"""python3 tails/dev/worlds.py <sheet.png> [sheet.png ...]   joins the sheets that dev/worlds.js took into assets/worlds.webp: five pictures of 480 x 300 in a row, farm beach snow town forest. Needs Pillow.
The views in use (PACK=1 NEAR=5.6 W=320 H=200 D=1.5):
  farm1:38:0:2.6:16:2.7:46:1   beach2:42:1.5:2.7:16:2.5:44:-1   snow1:386:0:2.6:16:2.8:44   town1:104:0:2.6:16:2.7:44   forest1:38:0:2.6:16:2.7:46"""
import pathlib, sys
from PIL import Image, ImageEnhance
W, H = 480, 300
cut = []
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGB'); k = im.height // H
    cut += [im.crop((x, y * H, x + W, y * H + H)) for y in range(k) for x in range(0, im.width, W)]
assert len(cut) == 5, 'five pictures of %d x %d are needed, got %d' % (W, H, len(cut))
out = Image.new('RGB', (W * 5, H))
for i, c in enumerate(cut): out.paste(ImageEnhance.Color(c).enhance(1.06), (W * i, 0))
to = pathlib.Path(__file__).resolve().parent.parent / 'assets/worlds.webp'
out.save(to, quality=84, method=6)
print(to, to.stat().st_size // 1024, 'KB')
