#!/usr/bin/env python3
"""Build the fonts the page inlines (Google Fonts is blocked in mainland China, so nothing is loaded from it):
  src/fonts/cafe-display.woff2  ZCOOL QingKe HuangYou, cut down to the characters the game uses (headings, buttons, names, numbers in signs)
  src/fonts/cafe-display.txt    the characters in that file, for tests/font.test.js
  src/fonts/rubik-500.woff2, rubik-700.woff2  Rubik for numbers, cut down to Basic Latin and a few signs (only with --rubik)
Usage: python3 dev/makefont.py <ZCOOLQingKeHuangYou-Regular.ttf> [--rubik <Rubik-500.woff2> <Rubik-700.woff2>]
The characters are read from every .js, .css and .html file in src/, so run it again after adding words.
The font file comes from https://github.com/google/fonts/tree/main/ofl/zcoolqingkehuangyou (SIL Open Font License 1.1)."""
import sys, glob, os
from fontTools.ttLib import TTFont
from fontTools import subset

here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, '..', 'src')
fonts = os.path.join(src, 'fonts')

def used_chars():
    text = ''
    for pat in ('*.js', '*.css', '*.html'):
        for f in sorted(glob.glob(os.path.join(src, pat))):
            text += open(f, encoding='utf-8').read()
    # every character in the sources that the font has (it has no emoji, so those drop out by themselves),
    # all of Basic Latin, and the punctuation a later edit is likely to bring in
    keep = {c for c in text if ord(c) > 0x7F}
    keep |= {chr(i) for i in range(0x20, 0x7F)}
    keep |= set('·—…“”‘’×÷¥°±％：；，。！？、（）《》「」【】～＋－')
    return keep

def cut(path, chars, out, flavor='woff2'):
    t = TTFont(path)
    have = {ord(c) for c in chars} & set(t.getBestCmap().keys())
    opts = subset.Options()
    opts.flavor = flavor; opts.layout_features = ['*']; opts.notdef_outline = True; opts.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; opts.hinting = False; opts.desubroutinize = True
    s = subset.Subsetter(opts); s.populate(unicodes=have); s.subset(t)
    t.flavor = flavor
    t.save(out)
    return have

args = sys.argv[1:]
if not args:
    sys.exit(__doc__)
chars = used_chars()
have = cut(args[0], chars, os.path.join(fonts, 'cafe-display.woff2'))
missing = sorted(c for c in chars if ord(c) not in have and 0x2E80 <= ord(c) < 0xFE00)
open(os.path.join(fonts, 'cafe-display.txt'), 'w', encoding='utf-8').write(''.join(sorted(chr(c) for c in have if c > 0x7F)) + '\n')
print('display: %d characters, %d bytes' % (len(have), os.path.getsize(os.path.join(fonts, 'cafe-display.woff2'))))
print('not in the font (the system font draws these): ' + (''.join(missing) or 'none'))
if '--rubik' in args:
    i = args.index('--rubik')
    latin = {chr(c) for c in range(0x20, 0x7F)} | set('¥×÷·°±—…')
    for w, p in (('500', args[i + 1]), ('700', args[i + 2])):
        out = os.path.join(fonts, 'rubik-%s.woff2' % w)
        cut(p, latin, out)
        print('rubik', w, os.path.getsize(out), 'bytes')
