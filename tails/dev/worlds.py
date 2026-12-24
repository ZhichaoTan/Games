"""python3 tails/dev/worlds.py <sheet.png>[:2,4,3] [sheet.png ...]   puts the pictures that dev/worlds.js took into assets/worlds.webp: eight pictures of 480 x 300 in a row,
farm beach snow town forest bamboo candy moon. After the name of a sheet: which of its pictures to take (from 1). With fewer than eight new pictures they are the last ones and the others stay as they are. Needs Pillow.
The views in use (PACK=1 NEAR=5.6 W=320 H=200 D=1.5):
  farm1:38:0:2.6:16:2.7:46:1   beach2:42:1.5:2.7:16:2.5:44:-1   snow1:386:0:2.6:16:2.8:44   town1:104:0:2.6:16:2.7:44   forest1:38:0:2.6:16:2.7:46
  bamboo1:38:0:2.6:16:2.7:46   candy1:104:0:2.6:16:2.8:46   moon1:120:0:2.6:16:3.2:48"""
import pathlib, sys
from PIL import Image, ImageEnhance
W, H, N = 480, 300, 8
to = pathlib.Path(__file__).resolve().parent.parent / 'assets/worlds.webp'
cut = []
for a in sys.argv[1:]:
    f, _, take = a.partition(':'); im = Image.open(f).convert('RGB'); k = im.height // H
    L = [im.crop((x, y * H, x + W, y * H + H)) for y in range(k) for x in range(0, im.width, W)]
    cut += [ImageEnhance.Color(c).enhance(1.06) for c in ([L[int(i) - 1] for i in take.split(',')] if take else L)]
if len(cut) < N: old = Image.open(to).convert('RGB'); cut = [old.crop((i * W, 0, i * W + W, H)) for i in range(N - len(cut))] + cut
assert len(cut) == N, '%d pictures of %d x %d are needed, got %d' % (N, W, H, len(cut))
out = Image.new('RGB', (W * N, H))
for i, c in enumerate(cut): out.paste(c, (W * i, 0))
out.save(to, quality=84, method=6)
print(to, to.stat().st_size // 1024, 'KB')
