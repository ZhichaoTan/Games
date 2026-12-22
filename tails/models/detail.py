"""assets/detail.webp: eight small grey pictures, one above the other (256 x 256 each, all repeat): the grain of wood, stone, straw, bark, cloth, brick, plaster. .5 = no change."""
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
N = 256; r = np.random.default_rng(4)
def pn(fx, fy, o=4, seed=0, pers=.5):
    """repeating noise"""
    s = np.zeros((N, N)); a = 1; t = 0
    for k in range(o):
        X, Y = fx * 2 ** k, fy * 2 ** k; g = np.random.default_rng(seed + k * 7).random((Y, X)); y = np.arange(N) / N * Y; x = np.arange(N) / N * X; j, i = y.astype(int), x.astype(int); v, u = y - j, x - i; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); q = lambda b, c: g[(j + b) % Y][:, (i + c) % X]; s += a * ((q(0, 0) * (1 - u) + q(0, 1) * u) * (1 - v)[:, None] + (q(1, 0) * (1 - u) + q(1, 1) * u) * v[:, None]); t += a; a *= pers
    return s / t
def norm(a, sd=.12): a = a - a.mean(); return np.clip(.5 + a / (a.std() + 1e-9) * sd, 0, 1)
def strokes(n, w, l, ang, col, k=3, blur=.6):
    im = Image.new('L', (N * k, N * k), 118); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = r.random(2) * N * k; a = np.radians(ang(r)); L = l(r) * k; dx, dy = np.cos(a) * L / 2, np.sin(a) * L / 2; c = int(col(r))
        for ox in (-N * k, 0, N * k):
            for oy in (-N * k, 0, N * k): d.line((x - dx + ox, y - dy + oy, x + dx + ox, y + dy + oy), fill=c, width=max(1, int(w(r) * k)))
    a = np.asarray(im.resize((N, N), Image.LANCZOS), float) / 255; return a
y, x = np.mgrid[0:N, 0:N] / N
plain = norm(pn(24, 24, 4, 1) * .6 + pn(6, 6, 3, 2) * .6, .07)
g = pn(9, 2, 4, 3); wood = norm(np.sin((x * 9 + g * 1.6) * 2 * np.pi) * .5 + pn(64, 3, 3, 5) * 2.4 + pn(5, 2, 3, 6) * .8, .13); 
for cx, cy, s in ((.27, .30, .05), (.74, .78, .04)): d = np.sqrt((((x - cx + .5) % 1 - .5) / s) ** 2 + (((y - cy + .5) % 1 - .5) / (s * 1.7)) ** 2); wood = np.where(d < 1.4, wood * (.55 + .32 * d), wood)
stone = norm(pn(5, 5, 5, 11) * 1.2 + (pn(40, 40, 2, 12) > .60) * -.10 + pn(14, 14, 4, 13) * .7, .13)
straw = norm(strokes(2600, lambda q: q.uniform(1.0, 2.2), lambda q: q.uniform(24, 70), lambda q: 90 + q.normal() * 17, lambda q: q.uniform(40, 235)), .17)
b = np.abs(pn(10, 3, 4, 21) - .5) * 2; bark = norm(b * 1.6 + pn(30, 8, 3, 22) * .6, .17)
u, v = x * 24, y * 24; cloth = norm(np.sin(u * 2 * np.pi) * ((np.floor(v) % 2) * 2 - 1) * .5 + np.sin(v * 2 * np.pi) * ((np.floor(u) % 2) * 2 - 1) * .5 + pn(16, 16, 3, 31) * 2, .09)
ro = np.floor(y * 8); bx = (x * 4 + .5 * (ro % 2)) % 1; by = (y * 8) % 1; e = np.minimum(np.minimum(bx, 1 - bx) * 2, np.minimum(by, 1 - by)); idb = (np.floor(x * 4 + .5 * (ro % 2)) % 4 * 17.3 + ro * 5.1) % 1; brick = np.clip(.5 + (idb - .5) * .20 + (pn(20, 20, 4, 41) - .5) * .35 - (1 - np.clip((e - .05) / .07, 0, 1)) * .32, 0, 1)
plaster = norm(pn(7, 7, 5, 51) + pn(50, 50, 2, 52) * .35, .08)
im = np.concatenate([plain, wood, stone, straw, bark, cloth, brick, plaster], 0); p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'detail.webp'); Image.fromarray((im * 255).astype(np.uint8)).convert('RGB').save(p, quality=70, method=6); print(os.path.getsize(p), 'bytes')
