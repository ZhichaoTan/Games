#!/usr/bin/env python3
"""Inline the fonts, the physics, the levels, the art, the sound and the game into hoops/index.html (one file for GitHub Pages).
The levels are src/levels.js (helpers and the first courts) and src/courts/*.js (one file for each later chapter).
The art is src/art/*.js in file-name order (each file adds its part to window.BHA). The game is src/app/*.js joined in
file-name order inside one function scope. Shared with the other games: poker/src/nozoom.js, poker/src/loading.js,
poker/src/peerjs.min.js, poker/src/keepalive.js and poker/src/fonts/ (Fraunces, Manrope); match/src/fonts/ (Fredoka).
Run dev/makefont.py first when the Chinese words in src/ change."""
import os, base64, glob
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, '..', '..', 'poker', 'src')
mx = os.path.join(here, '..', '..', 'match', 'src')
rd = lambda *p: open(os.path.join(*p), encoding='utf-8').read()
def font(fam, path, weight, style='normal'):
    b = base64.b64encode(open(path, 'rb').read()).decode()
    return f'@font-face{{font-family:"{fam}";font-style:{style};font-weight:{weight};font-display:swap;src:url(data:font/woff2;base64,{b}) format("woff2")}}'
fonts = '\n'.join([
    '/* ZCOOL KuaiLe (subset) © The ZCOOL KuaiLe Project Authors; Ma Shan Zheng (subset) © The Ma Shan Zheng Project Authors; '
    'Fredoka © The Fredoka Project Authors; Fraunces © The Fraunces Project Authors; Manrope © The Manrope Project Authors. SIL Open Font License 1.1 */',
    font('BHRound', os.path.join(here, 'fonts', 'bh-round.woff2'), '400 900'),
    font('BHBrush', os.path.join(here, 'fonts', 'bh-brush.woff2'), '400 900'),
    font('Fredoka', os.path.join(mx, 'fonts', 'fredoka-latin-700-normal.woff2'), '500 800'),
    font('Fraunces', os.path.join(root, 'fonts', 'fraunces-latin-600-italic.woff2'), '400 900', 'italic'),
    font('Manrope', os.path.join(root, 'fonts', 'manrope-latin-500-normal.woff2'), '400 549'),
    font('Manrope', os.path.join(root, 'fonts', 'manrope-latin-700-normal.woff2'), '550 749'),
    font('Manrope', os.path.join(root, 'fonts', 'manrope-latin-800-normal.woff2'), '750 900'),
])
art = '\n'.join(rd(f) for f in sorted(glob.glob(os.path.join(here, 'art', '*.js'))))
app = "(function () {\n'use strict';\n" + '\n'.join(rd(f) for f in sorted(glob.glob(os.path.join(here, 'app', '*.js')))) + '\n})();'
src = rd(here, 'index.html')
subs = [('/*@@FONT@@*/', fonts), ('/*@@NOZOOM@@*/', rd(root, 'nozoom.js') + '\n' + rd(root, 'loading.js') + '\n' + rd(root, 'feedback.js').replace('@@GAME@@', 'hoops')),
        ('/*@@PEERJS@@*/', rd(root, 'peerjs.min.js') + '\n' + rd(root, 'keepalive.js')), ('/*@@PHYSICS@@*/', rd(here, 'physics.js')), ('/*@@LEVELS@@*/', '\n'.join([rd(here, 'levels.js')] + [rd(f) for f in sorted(glob.glob(os.path.join(here, 'courts', '*.js')))])),
        ('/*@@ART@@*/', art), ('/*@@SOUND@@*/', rd(here, 'sound.js')), ('/*@@GAME@@*/', app)]
for tag, body in subs:
    assert src.count(tag) == 1, tag
    src = src.replace(tag, body.replace('</script', '<\\/script'))
out = os.path.join(here, '..', 'index.html')
open(out, 'w', encoding='utf-8').write(src)
print('built', os.path.normpath(out), len(src))
