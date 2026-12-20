#!/usr/bin/env python3
"""Inline the fonts, the physics, the levels, the art, the sound and the game into hoops/index.html (one file for GitHub Pages).
Shared with the other games: poker/src/nozoom.js and poker/src/loading.js. Run dev/makefont.py first when the words in src/ change."""
import os, base64
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, '..', '..', 'poker', 'src')
rd = lambda *p: open(os.path.join(*p), encoding='utf-8').read()
def font(fam, name, weight):
    b = base64.b64encode(open(os.path.join(here, 'fonts', name), 'rb').read()).decode()
    return f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{weight};font-display:swap;src:url(data:font/woff2;base64,{b}) format("woff2")}}'
fonts = '\n'.join([
    '/* ZCOOL QingKe HuangYou (subset) © The ZCOOL QingKe HuangYou Project Authors; Rubik (subset) © The Rubik Project Authors. SIL Open Font License 1.1 */',
    font('BHDisplay', 'bh-display.woff2', '400'),
    font('Rubik', 'rubik-500.woff2', '400 599'),
    font('Rubik', 'rubik-700.woff2', '600 900'),
])
src = rd(here, 'index.html')
subs = [('/*@@FONT@@*/', fonts), ('/*@@NOZOOM@@*/', rd(root, 'nozoom.js') + '\n' + rd(root, 'loading.js')),
        ('/*@@PEERJS@@*/', rd(root, 'peerjs.min.js') + '\n' + rd(root, 'keepalive.js')), ('/*@@PHYSICS@@*/', rd(here, 'physics.js')), ('/*@@LEVELS@@*/', rd(here, 'levels.js')), ('/*@@ART@@*/', rd(here, 'art.js')),
        ('/*@@SOUND@@*/', rd(here, 'sound.js')), ('/*@@GAME@@*/', rd(here, 'game.js'))]
for tag, body in subs:
    assert src.count(tag) == 1, tag
    src = src.replace(tag, body.replace('</script', '<\\/script'))
out = os.path.join(here, '..', 'index.html')
open(out, 'w', encoding='utf-8').write(src)
print('built', os.path.normpath(out), len(src))
