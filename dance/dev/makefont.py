#!/usr/bin/env python3
"""Cuts the two title fonts down to the letters that the game shows. Run it again after adding Chinese words:
   npm pack @fontsource/smiley-sans @fontsource/exo-2, unpack both somewhere, then
   python3 -I dance/dev/makefont.py <smiley-sans/package/files> <exo-2/package/files>
Both are under the SIL Open Font License (src/fonts/*.txt). The licence keeps the name Smiley for the whole font, so the cut one is called DNSpeed.
Writes assets/font-speed.woff2 (Chinese titles), assets/font-num.woff2 (Latin titles and numbers), src/fonts/letters.txt."""
import sys, os, re, glob
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
if len(sys.argv) < 3: sys.exit(__doc__)
t = ''.join(open(p, encoding='utf-8').read() for k in ('app', 'core', 'gfx') for p in sorted(glob.glob(D + f'/src/{k}/*.js')))
t += open(D + '/src/index.html', encoding='utf-8').read()
t = re.sub(r'/\*.*?\*/', '', t, flags=re.S)
ascii_ = set(map(chr, range(32, 127)))
ch = {c for c in t if 0x2000 < ord(c) < 0xffff} | ascii_ | set('×·…，。？！：；“”、（）《》0123456789')
def cut(src, want, out, name, feats):
    parts, left = [], set(map(ord, want))
    for i, f in enumerate(src):
        font = TTFont(f); have = left & set(font.getBestCmap())
        if not have: continue
        left -= have; o = subset.Options(); o.layout_features = feats; o.hinting = False; o.desubroutinize = True; o.name_IDs = [0, 1, 2, 3, 4, 6, 13, 14]; o.notdef_outline = True
        s = subset.Subsetter(o); s.populate(unicodes=have); s.subset(font); font.flavor = None; p = f'{out}.{i}.ttf'; font.save(p); parts.append(p)
    font = Merger().merge(parts) if len(parts) > 1 else TTFont(parts[0])
    for q in font['name'].names:
        if q.nameID in (1, 3, 4, 6, 16): q.string = name
    font.flavor = 'woff2'; font.save(out); [os.remove(p) for p in parts]
    print(os.path.basename(out), len(want) - len(left), 'letters', os.path.getsize(out) // 1024, 'KB', 'not in the font:', ''.join(map(chr, sorted(left))) or 'none')
S = [f'{sys.argv[1]}/smiley-sans-{k}-400-italic.woff2' for k in ('latin', 'chinese-simplified', 'extra')]
cut(S, ch, D + '/assets/font-speed.woff2', 'DNSpeed', ['kern', 'liga'])
cut([f'{sys.argv[2]}/exo-2-latin-900-italic.woff2'], ascii_ | set('×·'), D + '/assets/font-num.woff2', 'DNNum', ['kern', 'tnum', 'lnum'])
open(D + '/src/fonts/letters.txt', 'w', encoding='utf-8').write(''.join(sorted(ch)))
