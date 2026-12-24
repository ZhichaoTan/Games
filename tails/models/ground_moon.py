"""Ground of the moon base: a road of pale packed dust with the tracks of small moon cars, pits and stones; beside it soft grey dust full of little craters."""
import sys; from groundkit import *
from ground_farm import pebble
S0 = 5.0; TAU = 2 * np.pi; Q = np.random.default_rng(5)
wrap = lambda d: (d + .5) % 1 - .5
# the middle of each car's track (u at a given v), half the distance between its wheels, half the width of a tyre, how deep
CAR = [(lambda v: .30 + .020 * np.sin(TAU * v + .8), .108, .0190, 1.0), (lambda v: .795 + .026 * np.sin(TAU * v + 3.0), .088, .0155, .8)]
def tyres(u, v):
    """how deep the tyres have pressed the dust (0..1), the small walls beside them, and the pattern of the tread (-1..1)"""
    a = np.zeros_like(u); b = np.zeros_like(u); t = np.zeros_like(u); keep = np.clip(tnoise(u, v, 4, 3, 40) * 3.0 - .62, 0, 1)
    for f, w, h, k in CAR:
        for s in (-1, 1): x = wrap(u - f(v) - s * w); d = np.abs(x); on = smooth(h * 1.12, h * .86, d) * keep * k; a = np.maximum(a, on); b = np.maximum(b, np.exp(-((d - h * 1.42) / (h * .30)) ** 2) * keep * k); t = np.where(on > .02, np.tanh(3.2 * np.sin(TAU * (46 * v + (d / h) * .62))) * on, t)
    return a, b, t
def pits(n, lo, hi, seed, power=2.2):
    """round pits: (u, v, radius)"""
    q = np.random.default_rng(seed); o = []
    while len(o) < n:
        u, v = q.random(2); r = lo + (hi - lo) * q.random() ** power
        if all(np.hypot(wrap(u - a), wrap(v - b)) * S0 > (r + c) * 1.12 for a, b, c in o): o.append((u, v, r))
    return o
def crater(u, v, L, deep=.30, rim=.30):
    """height of the craters, and how much a point lies inside (1) or on the rim (2nd value)"""
    h = np.zeros_like(u); inn = np.zeros_like(u); ed = np.zeros_like(u)
    for i, (cu, cv, r) in enumerate(L):
        x, y = wrap(u - cu) * S0, wrap(v - cv) * S0; m = (np.abs(x) < r * 2) & (np.abs(y) < r * 2); d = np.hypot(x[m], y[m]) / r; an = np.arctan2(y[m], x[m]); d = d * (1 + .05 * np.sin(an * 3 + i) + .03 * np.sin(an * 7 + i * 2)); bowl = np.where(d < 1, -(1 - d ** 2) ** .8, 0); e = np.exp(-((d - 1.04) / .22) ** 2); D = r * deep; h[m] += bowl * D + e * D * rim; inn[m] = np.maximum(inn[m], smooth(1.0, .55, d)); ed[m] = np.maximum(ed[m], e)
    return h, inn, ed
SMALL = pits(26, .035, .15, 2); LAND = pits(4, .42, .74, 11, 1.2) + pits(24, .10, .30, 12) + pits(46, .035, .10, 13)
def speck(cols, lo, hi): return lambda r: blob((r.uniform(lo, hi), r.uniform(lo, hi) * .8, r.uniform(lo, hi)), cols[r.integers(len(cols))], n=0, sharp=10)
def road():
    def H(u, v): a, b, t = tyres(u, v); c, _, _ = crater(u, v, SMALL, .34, .34); return (tnoise(u, v, 3, 4, 1) - .5) * .10 + (tnoise(u, v, 12, 4, 2) - .5) * .046 + (tnoise(u, v, 50, 2, 3) - .5) * .020 - a * .034 + b * .016 + t * .013 + c * (1 - a * .8)
    def C(u, v, h):
        a = tnoise(u, v, 4, 5, 7); b = tnoise(u, v, 44, 3, 8); k, w, t = tyres(u, v); _, i, e = crater(u, v, SMALL); c = mix(V(.690, .668, .655), V(.820, .800, .785), smooth(.30, .70, a)); c = mix(c, V(.60, .59, .62), smooth(.58, .76, tnoise(u, v, 6, 4, 17)) * .45); c = c * (1 - .15 * k - .085 * t)[:, None]; c = mix(c, V(.90, .885, .87), np.clip(w * .42 + e * .38, 0, 1)); c = c * (1 - .20 * i)[:, None]; return c * (.90 + .20 * b)[:, None]
    P = [(.56, .55, .57), (.46, .45, .49), (.70, .68, .67), (.40, .39, .43), (.62, .58, .55)]; X = [(.52, .86, .90), (.74, .64, .95), (.95, .93, .90)]
    return [floor(S0, H, C, 500), scatter(S0, 300, pebble(P, .010, .024), H, 1, .40), scatter(S0, 40, pebble(P, .028, .048), H, 2, .52), scatter(S0, 5, pebble(P, .058, .082), H, 3, .60), scatter(S0, 26, speck(X, .009, .017), H, 5, .2)]
def land():
    def H(u, v): c, _, _ = crater(u, v, LAND, .34, .36); return (tnoise(u, v, 3, 4, 11) - .5) * .20 + (tnoise(u, v, 11, 4, 12) - .5) * .060 + (tnoise(u, v, 52, 2, 13) - .5) * .022 + c
    def C(u, v, h): a = tnoise(u, v, 4, 5, 14); _, i, e = crater(u, v, LAND); c = mix(V(.520, .520, .555), V(.660, .655, .675), smooth(.30, .70, a)); c = mix(c, V(.83, .82, .825), np.clip(e * .62, 0, 1)); c = c * (1 - .24 * i)[:, None]; return c * (.90 + .20 * tnoise(u, v, 48, 2, 15))[:, None]
    P = [(.50, .49, .53), (.42, .41, .46), (.64, .63, .65), (.36, .355, .40), (.56, .54, .55)]; X = [(.50, .86, .90), (.72, .62, .95)]
    return [floor(S0, H, C, 420), scatter(S0, 380, pebble(P, .012, .032), H, 21, .40), scatter(S0, 80, pebble(P, .038, .070), H, 22, .48), scatter(S0, 15, pebble(P, .085, .140), H, 23, .52), scatter(S0, 22, speck(X, .012, .022), H, 25, .2)]
if __name__ == '__main__':
    w = sys.argv[1:] or ['road', 'land']
    if 'road' in w: bake_ground('moon-road', S0, road(), hi=.10, q=78)
    if 'land' in w: bake_ground('moon-land', S0, land(), hi=.20, q=74)
