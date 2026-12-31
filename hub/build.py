#!/usr/bin/env python3
"""Builds the Games home page, the root index.html: inlines the fonts, the zoom guard, the shared artwork
(poker/src/art.js and seal.svg), the four mahjong tile faces the page draws (from mahjong/src/tiles.js) and the
three xiangqi pieces (the piece font subset and three figurines from xiangqi/src/), the cipher key, keyhole and compass
drawing (from cipher/src/art.js), the moontide and shiba lobby pictures (from moontide/src/art.js and shiba/src/art.js),
the Puffy Pals card picture (match/src/art.js with the animals from match/src/critters.js), three chess pieces
(from chess/src/art.js), the café's shop window (from cafe/src/art.js) and each game's theme colour (from its src/index.html)."""
import base64, json, os, re
here = os.path.dirname(os.path.abspath(__file__))
pk = os.path.join(here, '..', 'poker', 'src')
mj = os.path.join(here, '..', 'mahjong', 'src')
xq = os.path.join(here, '..', 'xiangqi', 'src')
cx = os.path.join(here, '..', 'cipher', 'src')
rd = lambda *p: open(os.path.join(*p), encoding='utf-8').read()
def font(fam, path, weight, style='normal'):
    b = base64.b64encode(open(path, 'rb').read()).decode()
    return f'@font-face{{font-family:"{fam}";font-style:{style};font-weight:{weight};font-display:swap;src:url(data:font/woff2;base64,{b}) format("woff2")}}'
fonts = '\n'.join([
    '/* Fraunces © The Fraunces Project Authors, Manrope © The Manrope Project Authors, Ma Shan Zheng (subset) © The Ma Shan Zheng Project Authors, Noto Serif SC (subset) © Google; SIL Open Font License 1.1 */',
    font('Fraunces', os.path.join(pk, 'fonts', 'fraunces-latin-700-normal.woff2'), '600 900'),
    font('Fraunces', os.path.join(pk, 'fonts', 'fraunces-latin-600-italic.woff2'), '400 900', 'italic'),
    font('Manrope', os.path.join(pk, 'fonts', 'manrope-latin-500-normal.woff2'), '400 549'),
    font('Manrope', os.path.join(pk, 'fonts', 'manrope-latin-700-normal.woff2'), '550 749'),
    font('Manrope', os.path.join(pk, 'fonts', 'manrope-latin-800-normal.woff2'), '750 900'),
    font('HubBrush', os.path.join(here, 'fonts', 'mashanzheng-hub.woff2'), '400'),
    font('HubPiece', os.path.join(xq, 'fonts', 'xq-piece.woff2'), '700 900'),
])
faces = re.findall(r"^'(.*)',?$", rd(mj, 'tiles.js'), re.M)
assert len(faces) == 27, len(faces)
tiles = ''.join(f'<symbol id="t{t}" viewBox="0 0 300 400">{faces[t]}</symbol>' for t in (4, 9, 13, 22))
# the xiangqi figurines (general, chariot, cannon) for the English card: the FIG list in xiangqi/src/art.js
xart = rd(xq, 'art.js')
cut, cuts = re.search(r"const CUT = '([^']*)', CUTS = '([^']*)'", xart).groups()
figs = re.findall(r"^    `(.*)`,?$", xart[xart.index('const FIG = ['):xart.index('];', xart.index('const FIG = ['))], re.M)
assert len(figs) == 7, len(figs)
xqfig = ''.join('<symbol id="xf%d" viewBox="0 0 24 24"><g fill="currentColor">%s</g></symbol>' % (i, figs[i].replace('${CUTS}', cuts).replace('${CUT}', cut)) for i in (0, 4, 5))
# the cipher key, keyhole and compass drawing: the symbols cipher/src/art.js makes for the game
import subprocess
cxs = subprocess.check_output(['node', '-e', "globalThis.window=globalThis;require(process.argv[1]);process.stdout.write(CXArt.sprite())", os.path.join(cx, 'art.js')]).decode()
cxart = ''.join(re.findall(r'<symbol id="cx-(?:key|hole|draft)".*?</symbol>', cxs))
assert cxart.count('<symbol') == 3
# the moontide picture: the lobby's moonlit corner of the board with its gradients; ids and class names prefixed so they stay its own
# (the drawing has a class "top", and so does this page's header)
mt = os.path.join(here, '..', 'moontide', 'src')
mdefs, mscene = subprocess.check_output(['node', '-e', "globalThis.window=globalThis;require(process.argv[1]);process.stdout.write(MTArt.defs()+'@@'+MTArt.scene())", os.path.join(mt, 'art.js')]).decode().split('@@')
mtart, n = re.subn(r'(<svg class="scene"[^>]*>)', lambda m: m.group(1) + mdefs.replace('\n', ''), mscene, count=1)
assert n == 1, 'the moontide picture should open with <svg class="scene">'
mtart = re.sub(r'id="([\w-]+)"', r'id="mt-\1"', mtart)
mtart = re.sub(r'url\(#([\w-]+)\)', r'url(#mt-\1)', mtart)
mtart = re.sub(r'class="([^"]+)"', lambda m: 'class="%s"' % ' '.join('mt-' + c for c in m.group(1).split()), mtart)
assert 'href="#' not in mtart and mtart.count('<svg') == 1, 'the picture stands alone'
# the shiba picture: the lobby's night garden, a tower of blocks and the shiba with its happy face set (the page runs no
# script on it); ids and class names prefixed so they stay its own
sb = os.path.join(here, '..', 'shiba', 'src')
sbart = subprocess.check_output(['node', '-e', "globalThis.window=globalThis;require(process.argv[1]);require(process.argv[2]);process.stdout.write(SBArt.sceneBaked('hub'))", os.path.join(sb, 'engine.js'), os.path.join(sb, 'art.js')]).decode()
sbart = re.sub(r'id="([\w-]+)"', r'id="sb-\1"', sbart)
sbart = re.sub(r'url\(#([\w-]+)\)', r'url(#sb-\1)', sbart)
sbart = re.sub(r'class="([^"]+)"', lambda m: 'class="%s"' % ' '.join('sb-' + c for c in m.group(1).split()), sbart)
assert 'href="#' not in sbart and sbart.count('<svg') == 2, 'the picture stands alone'
# the Puffy Pals picture: a little board at night, three chicks lined up to pop, the piglet peeking over; ids and class names
# prefixed so they stay its own
mx = os.path.join(here, '..', 'match', 'src')
mxart = subprocess.check_output(['node', '-e', "globalThis.window=globalThis;require(process.argv[1]);require(process.argv[2]);process.stdout.write(MMArt.hub('hub'))", os.path.join(mx, 'critters.js'), os.path.join(mx, 'art.js')]).decode()
mxart = re.sub(r'id="([\w-]+)"', r'id="mx-\1"', mxart)
mxart = re.sub(r'url\(#([\w-]+)\)', r'url(#mx-\1)', mxart)
mxart = re.sub(r'class="([^"]+)"', lambda m: 'class="%s"' % ' '.join('mx-' + c for c in m.group(1).split()), mxart)
assert 'href="#' not in mxart and mxart.count('<svg') == 1, 'the picture stands alone'
# the chess pieces (a white knight, the black king, a white queen): the symbols chess/src/art.js makes for the game, ids prefixed
chs = subprocess.check_output(['node', '-e', "globalThis.window=globalThis;require(process.argv[1]);process.stdout.write(CHArt.sprite())", os.path.join(here, '..', 'chess', 'src', 'art.js')]).decode()
chart = ''.join(re.search(r'<symbol id="c%s".*?</symbol>' % k, chs).group(0) for k in ('w2', 'b6', 'w5'))
chart = re.sub(r'id="c(g?[wb]\d)"', r'id="chp-\1"', chart)
chart = re.sub(r'url\(#c(g[wb]\d)\)', r'url(#chp-\1)', chart)
assert chart.count('<symbol') == 3 and 'href="#' not in chart and 'url(#cg' not in chart and 'id="cg' not in chart
# the café picture: the shop window at night with its guests, its waiter and the food on the counter (no words in it); ids and
# class names prefixed so they stay its own
cfart = subprocess.check_output(['node', '-e', "globalThis.window=globalThis;require(process.argv[1]);process.stdout.write(Art.scene())", os.path.join(here, '..', 'cafe', 'src', 'art.js')]).decode()
cfart = re.sub(r'id="([\w-]+)"', r'id="cf-\1"', cfart)
cfart = re.sub(r'url\(#([\w-]+)\)', r'url(#cf-\1)', cfart)
cfart = re.sub(r'class="([^"]+)"', lambda m: 'class="%s"' % ' '.join('cf-' + c for c in m.group(1).split()), cfart)
assert 'href="#' not in cfart and cfart.count('<svg class="cf-art-scene"') == 1 and not re.search(r'[\u4e00-\u9fff]', cfart), 'the picture stands alone and has no words'
# the Tilty Tails picture: a meadow and six animals cut out of the game itself (tails/dev/card.js and card.py make them), each in a box of
# its own so that it can hop
tl = os.path.join(here, '..', 'tails', 'src', 'card')
tlc = json.loads(rd(tl, 'card.json'))
tlimg = lambda n: '<img alt="" draggable="false" decoding="async" src="data:image/webp;base64,%s">' % base64.b64encode(open(os.path.join(tl, n + '.webp'), 'rb').read()).decode()
tlart = '<div class="tl-bk">%s</div>' % tlimg('back') + ''.join(
    '<div class="tl-a" style="left:%.2f%%;top:%.2f%%;width:%.2f%%;--k:%.2fs;--h:-%.2fs;--r:%sdeg">%s</div>' % (
        a['x'] / tlc['w'] * 100, a['y'] / tlc['h'] * 100, a['w'] / tlc['w'] * 100, .06 * i, (i * .37) % .92, ('1.4', '-1.4')[i % 2], tlimg(a['k'])) for i, a in enumerate(tlc['list']))
# the Neon Steps picture: one frame of the game (dance/dev/card.js makes it)
dnart = '<img alt="" draggable="false" decoding="async" src="data:image/webp;base64,%s">' % base64.b64encode(open(os.path.join(here, '..', 'dance', 'src', 'card', 'card.webp'), 'rb').read()).decode()
# the colour each game's page opens on (its theme-color): the card grows into this colour on the way into the game
GAMES = ('poker', 'mahjong', 'xiangqi', 'cipher', 'moontide', 'shiba', 'match', 'chess', 'cafe', 'hoops', 'tails', 'dance')
theme = {}
for g in GAMES:
    m = re.search(r'<meta name="theme-color" content="(#[0-9a-fA-F]{6})"', rd(here, '..', g, 'src', 'index.html'))
    assert m, 'no theme-color in ' + g
    theme[g] = m.group(1).lower()
src = rd(here, 'index.html')
for g in GAMES:
    assert "{ id: '%s', href: '%s/'" % (g, g) in src and 'E(\'%s\',' % g in src, 'the page needs an entry and a mark for ' + g
subs = [('/*@@FONTS@@*/', fonts), ('/*@@NOZOOM@@*/', rd(pk, 'nozoom.js') + '\n' + rd(pk, 'loading.js') + '\n' + rd(pk, 'feedback.js').replace('@@GAME@@', 'hub')), ('/*@@ART@@*/', rd(pk, 'art.js')),
        ("/*@@SEAL@@*/''", json.dumps(rd(pk, 'seal.svg'))), ("/*@@TILES@@*/''", json.dumps(tiles)), ("/*@@XQFIG@@*/''", json.dumps(xqfig)), ("/*@@CXART@@*/''", json.dumps(cxart)), ("/*@@MTART@@*/''", json.dumps(mtart)), ("/*@@SBART@@*/''", json.dumps(sbart)), ("/*@@MXART@@*/''", json.dumps(mxart)), ("/*@@CHART@@*/''", json.dumps(chart)), ("/*@@CFART@@*/''", json.dumps(cfart)), ("/*@@TLART@@*/''", json.dumps(tlart)), ("/*@@DNART@@*/''", json.dumps(dnart)), ('/*@@THEME@@*/{}', json.dumps(theme))]
for tag, body in subs:
    assert src.count(tag) == 1, tag
    src = src.replace(tag, body.replace('</script', '<\\/script'))
# python3 hub/build.py writes the root index.html; with a path after it, it writes there instead (hub/dev/check.js uses that to see
# whether the root index.html is up to date)
import sys
out = sys.argv[1] if len(sys.argv) > 1 else os.path.normpath(os.path.join(here, '..', 'index.html'))
open(out, 'w', encoding='utf-8').write(src)
print('built', out, len(src))
