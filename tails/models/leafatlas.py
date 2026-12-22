"""assets/leaf.webp: eight small see-through pictures (4 across, 2 down): bunches of leaves and petals that are put on the many little cards of a tree crown.
0 blossom, 1 broad leaves, 2 slender leaves (willow, bamboo), 3 conifer spray, 4 feathers, 5 small round leaves, 6 palm / fern frond (stem along the middle, tip up), 7 maple-like leaves. The game tints them with the colour of the card (white here = no change)."""
import numpy as np, os
from PIL import Image
C = 256; SS = 2; N = C * SS
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); xx = xx / N * 2 - 1; yy = 1 - yy / N * 2
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Cell:
    def __init__(s): s.rgb = np.full((N, N, 3), .7, np.float32); s.a = np.zeros((N, N), np.float32)
    def leaf(s, x, y, ang, L, W, prof, tone=1.0, col=(1, 1, 1), rib=.16, curl=0.0, base=.62, serr=0, edge=.12):
        """one leaf from (x, y) in direction ang (degrees, 90 = up)"""
        a = np.radians(ang); d = (np.cos(a), np.sin(a)); u = ((xx - x) * d[0] + (yy - y) * d[1]) / L; v = (-(xx - x) * d[1] + (yy - y) * d[0]) / L; v = v - curl * u * u; uc = np.clip(u, 0, 1); w = W / L * prof(uc) * (1 + serr * np.sin(uc * 60)); m = (u > 0) & (u < 1) & (np.abs(v) < w)
        if not m.any(): return
        sh = m[np.clip(np.arange(N) - 5, 0, N - 1)][:, np.clip(np.arange(N) + 3, 0, N - 1)]; s.rgb[sh & (s.a > 0)] *= .80                                                                                         # its shadow on what lies below
        t = np.abs(v[m]) / np.maximum(w[m], 1e-4); k = tone * (base + (1 - base) * sm(0, .8, uc[m])) * (1 - edge * t ** 3) * (1 + rib * (1 - sm(0, .16, t)) * (1 - uc[m] * .6)) * (1 - .07 * (np.sin((uc[m] * 9 - t * 2.2) * 6.28) > .55) * (t > .12)) * np.where(v[m] > 0, 1.05, .95); s.rgb[m] = np.clip(k[:, None] * np.asarray(col, np.float32), 0, 1); s.a[m] = 1
    def dot(s, x, y, r, col): m = (xx - x) ** 2 + (yy - y) ** 2 < r * r; s.rgb[m] = col; s.a[m] = 1
    def stem(s, pts, w, col):
        p = np.array(pts, np.float32)
        for a, b in zip(p[:-1], p[1:]): ba = b - a; t = np.clip(((xx - a[0]) * ba[0] + (yy - a[1]) * ba[1]) / (ba @ ba), 0, 1); m = (xx - a[0] - t * ba[0]) ** 2 + (yy - a[1] - t * ba[1]) ** 2 < w * w; s.rgb[m] = col; s.a[m] = 1
    def out(s):
        a = s.a.reshape(C, SS, C, SS).mean((1, 3)); w = s.a[..., None]; c = (s.rgb * w).reshape(C, SS, C, SS, 3).sum((1, 3)) / np.maximum(w.reshape(C, SS, C, SS, 1).sum((1, 3)), 1e-3); k = a > .01
        for _ in range(24):                                                                # spread the colour outwards so that small versions have no dark rim
            q = np.zeros_like(c); n = np.zeros(k.shape); 
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): q += np.roll(c * k[..., None], (dy, dx), (0, 1)); n += np.roll(k, (dy, dx), (0, 1))
            new = ~k & (n > 0); c[new] = q[new] / n[new][:, None]; k = k | new
        c[~k] = c[k].mean(0); a[:3] = a[-3:] = 0; a[:, :3] = a[:, -3:] = 0; return np.concatenate([np.clip(c, 0, 1), a[..., None]], 2)
r = np.random.default_rng(12)
oval = lambda u: np.sin(np.pi * np.clip(u, 0, 1) ** .80) ** .85; slim = lambda u: np.sin(np.pi * u ** .72) ** .9; rnd = lambda u: np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)); petal = lambda u: np.sin(np.pi * np.clip(u * .93, 0, 1) ** 1.35) ** .62 * (1 - .22 * sm(.90, 1.0, u))
def blossom():
    c = Cell(); G = (.50, .60, .30)
    for _ in range(7): a = r.uniform(0, 360); d = r.uniform(.2, .55); c.leaf(np.cos(np.radians(a)) * d, np.sin(np.radians(a)) * d, a + r.normal() * 25, .30, .085, oval, r.uniform(.8, 1), (.62, .74, .40))
    P = [(np.cos(t) * q, np.sin(t) * q) for q, n, o in ((.62, 9, 0), (.34, 6, .4), (.0, 1, 0)) for t in np.arange(n) / n * 6.283 + o]
    for x, y in P:
        x += r.normal() * .04; y += r.normal() * .04; R = r.uniform(.23, .30); o = r.uniform(0, 72); t = r.uniform(.90, 1.02)
        for k in range(5): c.leaf(x, y, o + k * 72, R, R * .50, petal, t, (1, .975, .98), .02, base=.80, edge=.06)
        c.dot(x, y, R * .16, (.93, .62, .66))
        for k in range(7): a = k * .9 + o; c.dot(x + np.cos(a) * R * .27, y + np.sin(a) * R * .27, R * .045, (.98, .84, .42))
    return c
def many(prof, n, L, W, spread=.62, col=(1, 1, 1), rng=(.78, 1.05), up=0, rib=.16, curl=.15, **k):
    c = Cell(); q = np.sqrt(np.linspace(1, 0, n)) * spread; g = np.arange(n) * 2.39996 + r.uniform(0, 6)
    for d, a in zip(q, g): x, y = np.cos(a) * d, np.sin(a) * d; dirn = np.degrees(np.arctan2(y, x)) if d > .12 else r.uniform(0, 360); dirn = dirn * (1 - up) + 90 * up if up else dirn; l = L * r.uniform(.82, 1.15); dx, dy = np.cos(np.radians(dirn)), np.sin(np.radians(dirn)); c.leaf(x - dx * l * .45, y - dy * l * .45, dirn + r.normal() * 22, l, W * r.uniform(.85, 1.1), prof, r.uniform(*rng) * (1.02 - .14 * d), np.array(col) * (1 + r.normal(size=3) * .02), rib, r.normal() * curl, **k)
    return c
def spray():
    c = Cell(); c.stem([(0, -.96), (0, .86)], .022, (.62, .50, .40))
    for side in (-1, 1):
        for i in range(8): y = -.80 + i * .205; L = (.86 - .085 * i) * (1.0 if i else .8); a = np.radians(90 - side * 56); e = (np.cos(a) * L, y + np.sin(a) * L * .72); c.stem([(0, y), e], .014, (.62, .50, .40))
    for side in (-1, 1):
        for i in range(8):
            y = -.80 + i * .205; L = (.86 - .085 * i) * (1.0 if i else .8); a = np.radians(90 - side * 56); e = (np.cos(a) * L, np.sin(a) * L * .72); m = int(13 * L / .8) + 3
            for k in range(m): t = (k + .5) / m; x, yy_ = e[0] * t, y + e[1] * t; [c.leaf(x, yy_, np.degrees(np.arctan2(e[1], e[0])) + s * 48 + r.normal() * 8, .155 * (1.05 - .45 * t), .017, slim, r.uniform(.80, 1.06), rib=.05) for s in (-1, 1)]
    for k in range(16): t = k / 16; [c.leaf(0, .1 + t * .8, 90 + s * 50 + r.normal() * 8, .15, .017, slim, r.uniform(.85, 1.06), rib=.05) for s in (-1, 1)]
    return c
def feathers():
    c = Cell()
    for row in range(6):
        for k in range(5): x = -.72 + k * .36 + (row % 2) * .18 + r.normal() * .02; y = -.55 + row * .22; c.leaf(x, y + .36, -90 + r.normal() * 7, .50, .165, lambda u: np.sin(np.pi * np.clip(u * .94 + .05, 0, 1) ** .95) ** .55, r.uniform(.88, 1.03), rib=.05, base=.80, edge=.16)
    c.a *= ((xx / .93) ** 2 + (yy / .93) ** 2 < 1); return c
def frond():
    c = Cell(); n = 22; c.stem([(0, -.98), (.0, .7)], .020, (.80, .84, .55))
    for i in range(n): t = i / (n - 1); y = -.80 + 1.62 * t; L = .90 * np.sin(np.pi * (.20 + .72 * t)) ** .8 + .06; [c.leaf(0, y, 90 - s * (66 - 34 * t) + r.normal() * 3, L, .052 * (1 - .3 * t), slim, r.uniform(.82, 1.05), rib=.22, curl=-s * .16) for s in (-1, 1)]
    return c
def maple():
    c = Cell()
    for i, (d, a) in enumerate([(.55, k / 6 * 6.283) for k in range(6)] + [(.0, 0)]):
        x, y = np.cos(a) * d, np.sin(a) * d; o = np.degrees(a) if d else 90; R = r.uniform(.40, .50); t = r.uniform(.82, 1.04)
        for k, l in ((-104, .55), (104, .55), (-52, .82), (52, .82), (0, 1.0)): c.leaf(x, y, o + k, R * l, R * .20, lambda u: np.sin(np.pi * u ** .8) ** .8, t, rib=.18, base=.80, serr=.10)
    return c
JOBS = [blossom, lambda: many(oval, 30, .46, .150, .76), lambda: many(slim, 40, .66, .062, .66, curl=.25), spray, feathers, lambda: many(rnd, 44, .30, .140, .80, rib=.08), frond, maple]
def run(i): global r; r = np.random.default_rng(12 + i); return JOBS[i]().out()
from concurrent.futures import ProcessPoolExecutor
with ProcessPoolExecutor(3) as ex: cells = list(ex.map(run, range(8)))
im = np.zeros((C * 2, C * 4, 4), np.float32)
for i, c in enumerate(cells): im[(i // 4) * C:(i // 4 + 1) * C, (i % 4) * C:(i % 4 + 1) * C] = c
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'leaf.webp'); I = Image.fromarray((im * 255 + .5).astype(np.uint8)); I.save(p, quality=80, alpha_quality=70, method=6, exact=True); bg = Image.new('RGB', I.size, (70, 90, 60)); bg.paste(I, mask=I.split()[3]); bg.save('/home/claude/work/shots/leaf.png'); print(os.path.getsize(p), 'bytes')
