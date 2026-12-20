#!/usr/bin/env python3
"""Cut ZCOOL QingKe HuangYou down to the characters the game uses: src/fonts/bh-display.woff2 (+ bh-display.txt).
Usage: python3 dev/makefont.py <ZCOOLQingKeHuangYou-Regular.ttf>
Font source: https://github.com/google/fonts/tree/main/ofl/zcoolqingkehuangyou (SIL Open Font License 1.1). Run again after adding words."""
import sys, glob, os
from fontTools.ttLib import TTFont
from fontTools import subset
here = os.path.dirname(os.path.abspath(__file__)); src = os.path.join(here, '..', 'src')
text = ''.join(open(f, encoding='utf-8').read() for p in ('*.js', '*.html') for f in sorted(glob.glob(os.path.join(src, p))))
keep = {c for c in text if ord(c) > 0x7F} | {chr(i) for i in range(0x20, 0x7F)} | set('·—…“”！？，。：、（）～＋－')
if len(sys.argv) < 2: sys.exit(__doc__)
t = TTFont(sys.argv[1]); have = {ord(c) for c in keep} & set(t.getBestCmap().keys())
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.notdef_outline = True; o.hinting = False; o.desubroutinize = True
s = subset.Subsetter(o); s.populate(unicodes=have); s.subset(t); t.flavor = 'woff2'
out = os.path.join(src, 'fonts', 'bh-display.woff2'); t.save(out)
open(os.path.join(src, 'fonts', 'bh-display.txt'), 'w', encoding='utf-8').write(''.join(sorted(chr(c) for c in have if c > 0x7F)) + '\n')
print('display: %d characters, %d bytes' % (len(have), os.path.getsize(out)))
