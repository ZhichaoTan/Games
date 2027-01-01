#!/usr/bin/env python3
"""Puts the page together: src/index.html + src/style.css + src/css/*.css -> index.html, src/core + gfx + worlds + app -> app.js, the shared library for online rooms -> net.js, src/star.html -> star.html (the author's page for the Galaxy coat). Shapes and pictures stay separate files in assets/, each with its fingerprint in the address.
   python3 tails/build.py            (with a folder after it, the four files are written there instead: tests/page.test.js sees that way whether the build is fresh)"""
import os, re, sys, json, hashlib, glob
D = os.path.dirname(os.path.abspath(__file__)); O = sys.argv[1] if len(sys.argv) > 1 else D; rd = lambda *p: open(os.path.join(D, *p), encoding='utf-8').read()
def fp(b): return hashlib.sha1(b).hexdigest()[:8]
ver, size = {}, {}
for p in sorted(glob.glob(os.path.join(D, 'assets', '*'))):
    b = open(p, 'rb').read(); n = os.path.basename(p); ver[n] = fp(b); size[n] = len(b)
worlds = [w for w in ('farm', 'beach', 'snow', 'town', 'forest', 'bamboo', 'candy', 'moon') if os.path.exists(os.path.join(D, 'src', 'worlds', w + '.js')) and all(w + x in ver for x in ('.bin', '-road.webp', '-land.webp'))]
files = [os.path.relpath(p, D) for k in ('core', 'gfx') for p in sorted(glob.glob(os.path.join(D, 'src', k, '*.js')))] + [f'src/worlds/{w}.js' for w in worlds] + [os.path.relpath(p, D) for p in sorted(glob.glob(os.path.join(D, 'src', 'app', '*.js')))]
bare = lambda t: '\n'.join(l for l in t.split('\n') if not re.fullmatch(r'\s*/\*(?:(?!\*/).)*\*/\s*', l))   # lines that are only a comment stay in src/: the page loads sooner
app = ''.join(f'/* ==== {f} ==== */\n' + bare(rd(f)).rstrip() + '\n' for f in files)
net = rd('..', 'poker', 'src', 'peerjs.min.js').rstrip() + '\n' + rd('..', 'poker', 'src', 'keepalive.js').rstrip() + '\n'; open(os.path.join(O, 'net.js'), 'w', encoding='utf-8').write(net)   # only fetched for online rooms
facts = '/* fingerprints and sizes of the files in assets/ */\nTT.Files.ver = ' + json.dumps(ver, separators=(',', ':')) + '; TT.Files.size = ' + json.dumps(size, separators=(',', ':')) + '; TT.WORLDLIST = ' + json.dumps(worlds) + '; TT.NETV = "' + fp(net.encode()) + '";\n'
k = app.index('/* ==== src/app/00-text.js'); app = app[:k] + facts + app[k:]
open(os.path.join(O, 'app.js'), 'w', encoding='utf-8').write(app)
h = rd('src', 'index.html'); url = lambda n: f'assets/{n}?v={ver.get(n, "0")}'
logo = re.search(r"TT\.LOGO = (\{.*?\}); TT\.logo", rd('src', 'app', '03-logo.js'), re.S).group(1)
for a, b in {'/*@@NOZOOM@@*/': rd('..', 'poker', 'src', 'nozoom.js').strip() + '\n' + rd('..', 'poker', 'src', 'feedback.js').strip().replace('@@GAME@@', 'tails'), '/*@@CSS@@*/': '\n'.join([rd('src', 'style.css').strip()] + [rd(os.path.relpath(p, D)).strip() for p in sorted(glob.glob(os.path.join(D, 'src', 'css', '*.css')))]), '@@FONT@@': url('speed.woff2'), '@@POSTER@@': url('poster.webp'), '@@POSTERW@@': url('poster-wide.webp'), '/*@@LOGOS@@*/': logo, '@@THREE@@': 'src/vendor/three.min.js?v=' + fp(open(os.path.join(D, 'src', 'vendor', 'three.min.js'), 'rb').read()), '@@APP@@': 'app.js?v=' + fp(app.encode())}.items():
    assert a in h, a; h = h.replace(a, b)
assert '@@' not in h, re.findall(r'.{20}@@.{20}', h)[:3]
open(os.path.join(O, 'index.html'), 'w', encoding='utf-8').write(h)
# the author's page for the Galaxy coat: a small page of its own, with only the permits and the constellations of the game in it
star = rd('src', 'star.html'); kinds = re.findall(r"^    ([a-z]+): \['", rd('src', 'core', '75-stars.js'), re.M)
names = {k: [z, e] for k, z, e in re.findall(r"^    ([a-z]+): \{ zh: '([^']+)', en: '([^']+)', nzh", rd('src', 'core', '20-race.js'), re.M)}; assert sorted(names) == sorted(kinds), set(names) ^ set(kinds)
for a, b in {'@@FONT@@': url('speed.woff2'), '/*@@STARCSS@@*/': rd('src', 'css', 'star.css').strip(), '@@STARS@@': url('stars.webp'), '@@FN@@': str(len(kinds)), '/*@@NAMES@@*/{}': json.dumps(names, ensure_ascii=False, separators=(',', ':')), '/*@@STARJS@@*/': 'var TT = {};\n' + bare(rd('src', 'core', '75-stars.js')).strip() + '\n' + bare(rd('src', 'core', '76-permit.js')).strip()}.items():
    assert a in star, a; star = star.replace(a, b)
assert '@@' not in star; open(os.path.join(O, 'star.html'), 'w', encoding='utf-8').write(star)
print('index.html', len(h.encode()) // 1024, 'KB; app.js', len(app.encode()) // 1024, 'KB; assets', sum(size.values()) // 1024, 'KB; worlds', ' '.join(worlds))
