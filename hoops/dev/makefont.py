#!/usr/bin/env python3
"""Cut the two Chinese display fonts down to the characters the game uses.
  src/fonts/bh-round.woff2  ZCOOL KuaiLe: every Chinese character and full-width mark in src/ (callouts, headings, buttons)
  src/fonts/bh-brush.woff2  Ma Shan Zheng: only the words in BRUSH below (the title and a few big words)
Usage: python3 hoops/dev/makefont.py <ZCOOLKuaiLe-Regular.ttf> <MaShanZheng-Regular.ttf>
Sources (SIL Open Font License 1.1): https://github.com/google/fonts/tree/main/ofl/zcoolkuaile and .../ofl/mashanzheng
Needs fontTools and brotli (pip install fonttools brotli). Run again after adding Chinese words, then python3 hoops/src/build.py."""
import sys, glob, os
from fontTools.ttLib import TTFont
from fontTools import subset
here = os.path.dirname(os.path.abspath(__file__)); src = os.path.join(here, '..', 'src')
BRUSH = '弹弹投篮' + '赢了过关挑战时间到新纪录完美'
files = sorted(glob.glob(os.path.join(src, '*.js')) + glob.glob(os.path.join(src, '*.html')) + glob.glob(os.path.join(src, 'app', '*.js')) + glob.glob(os.path.join(src, 'art', '*.js')) + glob.glob(os.path.join(src, 'courts', '*.js')))
text = ''.join(open(f, encoding='utf-8').read() for f in files)
PUNCT = set('·—…“”‘’！？，。：、（）～＋－《》「」×')
def cut(ttf, keep, out):
    t = TTFont(ttf); have = {ord(c) for c in keep} & set(t.getBestCmap().keys())
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.notdef_outline = True; o.hinting = False; o.desubroutinize = True
    s = subset.Subsetter(o); s.populate(unicodes=have); s.subset(t); t.flavor = 'woff2'; t.save(out)
    missing = sorted({c for c in keep if ord(c) > 0x7F} - {chr(u) for u in have})
    print('%s: %d characters, %d bytes%s' % (os.path.basename(out), len(have), os.path.getsize(out), (', missing ' + ''.join(missing)) if missing else ''))
    return have
if len(sys.argv) < 3: sys.exit(__doc__)
round_keep = {c for c in text if ord(c) > 0x2E7F} | PUNCT | set('0123456789+-×%')
have = cut(sys.argv[1], round_keep, os.path.join(src, 'fonts', 'bh-round.woff2'))
open(os.path.join(src, 'fonts', 'bh-round.txt'), 'w', encoding='utf-8').write(''.join(sorted(chr(c) for c in have if c > 0x7F)) + '\n')
cut(sys.argv[2], set(BRUSH) | PUNCT, os.path.join(src, 'fonts', 'bh-brush.woff2'))
