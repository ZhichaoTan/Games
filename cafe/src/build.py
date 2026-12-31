#!/usr/bin/env python3
"""Inline the fonts, the styles, the data, the sound, the art, the cooking mini-games and the game into cafe/index.html
(one file for GitHub Pages). Shared with the other games: poker/src/nozoom.js and poker/src/loading.js.
Run dev/makefont.py first when the words in src/ change (tests/font.test.js says when it is needed)."""
import os, base64
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, '..', '..', 'poker', 'src')
rd = lambda *p: open(os.path.join(*p), encoding='utf-8').read()
def font(fam, name, weight):
    b = base64.b64encode(open(os.path.join(here, 'fonts', name), 'rb').read()).decode()
    return f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{weight};font-display:swap;src:url(data:font/woff2;base64,{b}) format("woff2")}}'
fonts = '\n'.join([
    '/* ZCOOL QingKe HuangYou (subset) © The ZCOOL QingKe HuangYou Project Authors; Rubik (subset) © The Rubik Project Authors. SIL Open Font License 1.1 */',
    font('ZCOOL QingKe HuangYou', 'cafe-display.woff2', '400'),
    font('Rubik', 'rubik-500.woff2', '500'),
    font('Rubik', 'rubik-700.woff2', '700'),
])
css = '\n'.join(rd(here, f) for f in ('base.css', 'minigames.css', 'game.css', 'hall.css', 'art.css'))
src = rd(here, 'index.html')
subs = [('/*@@FONT@@*/', fonts), ('/*@@NOZOOM@@*/', rd(root, 'nozoom.js') + '\n' + rd(root, 'loading.js') + '\n' + rd(root, 'feedback.js').replace('@@GAME@@', 'cafe')), ('/*@@CSS@@*/', css),
        ('/*@@DATA@@*/', rd(here, 'data.js')), ('/*@@AUDIO@@*/', rd(here, 'audio.js')), ('/*@@ART@@*/', rd(here, 'art.js')),
        ('/*@@MINIGAMES@@*/', rd(here, 'minigames.js')), ('/*@@GAME@@*/', rd(here, 'game.js'))]
for tag, body in subs:
    assert src.count(tag) == 1, tag
    src = src.replace(tag, body.replace('</script', '<\\/script'))
out = os.path.join(here, '..', 'index.html')
open(out, 'w', encoding='utf-8').write(src)
print('built', os.path.normpath(out), len(src))
