#!/usr/bin/env python3
"""Puts the page together: src/index.html + src/css/*.css -> index.html, src/core + gfx + app -> app.js, the shared library for online rooms -> net.js. Models, songs and pictures stay separate files in assets/, each with its fingerprint in the address.
   python3 dance/build.py            (with a folder after it, the three files are written there instead)"""
import os, re, sys, json, hashlib, glob
D = os.path.dirname(os.path.abspath(__file__)); O = sys.argv[1] if len(sys.argv) > 1 else D; rd = lambda *p: open(os.path.join(D, *p), encoding='utf-8').read()
fp = lambda b: hashlib.sha1(b).hexdigest()[:8]
ver, size = {}, {}
for p in sorted(glob.glob(os.path.join(D, 'assets', '**', '*'), recursive=True)):
    if os.path.isfile(p): b = open(p, 'rb').read(); n = os.path.relpath(p, os.path.join(D, 'assets')).replace(os.sep, '/'); ver[n] = fp(b); size[n] = len(b)
files = [os.path.relpath(p, D) for k in ('core', 'gfx', 'app') for p in sorted(glob.glob(os.path.join(D, 'src', k, '*.js')))]
net = rd('..', 'poker', 'src', 'peerjs.min.js').rstrip() + '\n' + rd('..', 'poker', 'src', 'keepalive.js').rstrip() + '\n'
app = ''
for f in files:
    app += f'/* ==== {f} ==== */\n' + rd(f).rstrip() + '\n'
    if f.endswith('00-files.js'): app += 'DN.Files.ver = ' + json.dumps(ver, separators=(',', ':')) + '; DN.Files.size = ' + json.dumps(size, separators=(',', ':')) + '; DN.NETV = "' + fp(net.encode()) + '";\n'
h = rd('src', 'index.html'); url = lambda n: f'assets/{n}?v={ver.get(n, "0")}'
css = '\n'.join(rd(os.path.relpath(p, D)).strip() for p in sorted(glob.glob(os.path.join(D, 'src', 'css', '*.css'))))
css = re.sub(r'@@asset:([\w./-]+)@@', lambda m: url(m.group(1)), css)
for a, b in {'/*@@NOZOOM@@*/': rd('..', 'poker', 'src', 'nozoom.js').strip() + '\n' + rd('..', 'poker', 'src', 'feedback.js').strip().replace('@@GAME@@', 'dance'), '/*@@CSS@@*/': css, '@@THREE@@': 'src/vendor/three.min.js?v=' + fp(rd('src', 'vendor', 'three.min.js').encode()), '@@APP@@': 'app.js?v=' + fp(app.encode())}.items():
    assert a in h, a; h = h.replace(a, b)
h = re.sub(r'@@asset:([\w./-]+)@@', lambda m: url(m.group(1)), h)
assert '@@' not in h, re.findall(r'.{20}@@.{20}', h)[:3]
for n, t in (('index.html', h), ('app.js', app), ('net.js', net)): open(os.path.join(O, n), 'w', encoding='utf-8').write(t)
print('index.html', len(h.encode()) // 1024, 'KB; app.js', len(app.encode()) // 1024, 'KB; assets', sum(size.values()) // 1024, 'KB')
