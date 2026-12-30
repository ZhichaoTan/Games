#!/usr/bin/env python3
"""Second half of pictures.js: cuts the pictures to size and turns three dancers into dark shapes for the first picture.  python3 -I dance/dev/shell/pictures.py [work folder]"""
import sys, os, glob, re
from PIL import Image, ImageFilter
W = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/work/shell/pics'; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); A = D + '/assets/'
for f in glob.glob(W + '/face-*.png'):
    n = A + 'ui-face-' + os.path.basename(f)[5:-4] + '.webp'; Image.open(f).convert('RGBA').resize((240, 288), Image.LANCZOS).save(n, quality=86, alpha_quality=90, method=6); print(os.path.basename(n), os.path.getsize(n) // 1024, 'KB')
for f in glob.glob(W + '/scene-*.png'):
    m = Image.open(f).convert('RGB').resize((320, 200), Image.LANCZOS); n = A + 'ui-scene-' + os.path.basename(f)[6:-4] + '.webp'; m.save(n, quality=80, method=6); print(os.path.basename(n), os.path.getsize(n) // 1024, 'KB')
def close(m):
    # things of two pieces (ear rings, bands) move together: long empty rows and columns are taken out
    for turn in (0, 1):
        a = m.split()[3]; w, h = m.size; full = [a.crop((x, 0, x + 1, h)).getextrema()[1] > 30 for x in range(w)]; keep, gap = [], 0
        for x in range(w): gap = 0 if full[x] else gap + 1; (gap <= w * .05) and keep.append(x)
        q = Image.new('RGBA', (len(keep), h)); [q.paste(m.crop((x, 0, x + 1, h)), (i, 0)) for i, x in enumerate(keep)]; m = q.transpose(Image.TRANSPOSE)
    return m
for f in glob.glob(W + '/acc-*.png'):
    m = Image.open(f).convert('RGBA'); b = m.split()[3].point(lambda v: 255 if v > 30 else 0).getbbox(); m = close(m.crop(b)); k = 112 / max(m.size); m = m.resize((max(1, round(m.width * k)), max(1, round(m.height * k))), Image.LANCZOS); q = Image.new('RGBA', (120, 120)); q.paste(m, ((120 - m.width) // 2, (120 - m.height) // 2)); q.save(A + 'ui-acc-' + os.path.basename(f)[4:-4] + '.webp', quality=88, method=6)
if os.path.exists(W + '/og.png'): Image.open(W + '/og.png').convert('RGB').save(D + '/og.jpg', quality=88, optimize=True, progressive=True); print('og.jpg', os.path.getsize(D + '/og.jpg') // 1024, 'KB')
if os.path.exists(W + '/icon.png'): Image.open(W + '/icon.png').convert('RGB').save(D + '/icon-180.png', optimize=True)
def trace(f, eps=.9, N=300):
    m = Image.open(f).convert('RGBA').split()[3].filter(ImageFilter.MaxFilter(3)).resize((N, N), Image.LANCZOS); px = m.load(); on = lambda x, y: 0 <= x < N and 0 <= y < N and px[x, y] > 110
    E = {}                                              # edges of the filled cells, the inside on the right hand
    for y in range(N):
        for x in range(N):
            if not on(x, y): continue
            if not on(x, y - 1): E.setdefault((x, y), []).append((x + 1, y))
            if not on(x + 1, y): E.setdefault((x + 1, y), []).append((x + 1, y + 1))
            if not on(x, y + 1): E.setdefault((x + 1, y + 1), []).append((x, y + 1))
            if not on(x - 1, y): E.setdefault((x, y + 1), []).append((x, y))
    loops = []
    while E:
        s = next(iter(E)); p = s; L = [s]
        while True:
            q = E[p].pop()
            if not E[p]: del E[p]
            if q == s: break
            L.append(q); p = q
        if len(L) > 60: loops.append(L)
    def dp(P):
        if len(P) < 3: return P
        (ax, ay), (bx, by) = P[0], P[-1]; l = ((bx - ax) ** 2 + (by - ay) ** 2) ** .5; best, bi = 0, 0
        for i in range(1, len(P) - 1):
            x, y = P[i]; d = abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / l if l else ((x - ax) ** 2 + (y - ay) ** 2) ** .5
            if d > best: best, bi = d, i
        return [P[0], P[-1]] if best < eps else dp(P[:bi + 1])[:-1] + dp(P[bi:])
    out = ''
    for L in loops:
        L = [((L[i - 1][0] + L[i][0] + L[(i + 1) % len(L)][0]) / 3, (L[i - 1][1] + L[i][1] + L[(i + 1) % len(L)][1]) / 3) for i in range(len(L))]; h = len(L) // 2; P = dp(L[:h + 1])[:-1] + dp(L[h:] + [L[0]])[:-1]; R = [(round(x), round(y)) for x, y in P]; R = [R[i] for i in range(len(R)) if R[i] != R[i - 1]]; out += 'M%d %d' % R[0]; px_, py_ = R[0]
        for x, y in R[1:]: out += 'l%d %d' % (x - px_, y - py_); px_, py_ = x, y
        out += 'z'
    return out.replace(' -', '-')
sh = [('mika-83', 6, 26, .92), ('kai-66', 212, 16, .96), ('nova-99', 98, -8, 1.06)]
if all(os.path.exists(f'{W}/shade-{n}.png') for n, *_ in sh):
    g = ''.join(f'<g transform="translate({x} {y}) scale({k})"><use href="#s{i}" stroke="{c}" stroke-width="6"/><use href="#s{i}" fill="#0c0820" stroke="#0c0820" stroke-width="1.500"/></g>' for i, ((n, x, y, k), c) in enumerate(zip(sh, ('#ffe14a', '#25e0ff', '#ff3d8b'))))
    svg = '<svg viewBox="70 0 350 300" stroke-linejoin="round"><defs>' + ''.join(f'<path id="s{i}" d="{trace(f"{W}/shade-{n}.png")}"/>' for i, (n, *_) in enumerate(sh)) + '</defs>' + g + '</svg>'
    p = D + '/src/index.html'; s = open(p, encoding='utf-8').read(); s = re.sub(r'<!--SIL>-->.*?<!--<SIL-->', lambda m: '<!--SIL>-->' + svg + '<!--<SIL-->', s, flags=re.S); open(p, 'w', encoding='utf-8').write(s); print('shapes', len(svg))
