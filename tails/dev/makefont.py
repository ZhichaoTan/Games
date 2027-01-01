#!/usr/bin/env python3
"""Cuts the title font (Smiley Sans, SIL Open Font License) down to the letters that the game uses -> assets/speed.woff2, and notes them in src/fonts/letters.txt (tests/page.test.js compares). Run it again after adding Chinese words.
   python tails/dev/makefont.py <SmileySans-Oblique.ttf>"""
import sys, os, re, glob, io
from fontTools import subset
from fontTools.ttLib import TTFont
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); t = ''.join(open(p, encoding='utf-8').read() for p in glob.glob(D + '/src/app/*.js') + glob.glob(D + '/src/core/*.js') + glob.glob(D + '/src/worlds/*.js') + [D + '/src/star.html'])
t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); ch = set(c for c in t if ord(c) > 0x2000) | set(map(chr, range(32, 127))) | set('−×≈·–…←→，。？！：；“”、（）中文')
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'calt', 'tnum']; o.hinting = False; o.desubroutinize = True; o.name_IDs = [0, 1, 2, 13, 14]
f = TTFont(sys.argv[1]); s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in ch]); s.subset(f); p = D + '/assets/speed.woff2'; f.flavor = 'woff2'
for q in f['name'].names:          # the licence keeps the name Smiley for the whole font
    if q.nameID in (1, 3, 4, 6, 16): q.string = 'TTSpeed'
f.save(p); miss = sorted(c for c in ch if ord(c) not in TTFont(sys.argv[1]).getBestCmap()); print(len(ch), 'letters', os.path.getsize(p) // 1024, 'KB', 'not in the font:', ''.join(miss))
open(D + '/src/fonts/letters.txt', 'w', encoding='utf-8').write(''.join(sorted(ch)))
