"""Ground of the snowy Christmas world: a winter road of packed snow with sledge tracks, paw marks, gravel and straw; and deep fresh snow."""
import sys; from groundkit import *
from ground_farm import pebble, straw_
S0 = 5.0; TAU = 2 * np.pi
wrap = lambda d: (d + .5) % 1 - .5
# sledge tracks: the middle of each pair of runners (u at a given v), and half their distance
TRACK = [(lambda v: .27 + .050 * np.sin(TAU * v + .6) + .012 * np.sin(2 * TAU * v), .070), (lambda v: .70 + .060 * np.sin(TAU * v + 2.4) - .010 * np.sin(3 * TAU * v), .064)]
def grooves(u, v):
    """depth of the runners' grooves (0..1) and of the small walls beside them"""
    a = np.zeros_like(u); b = np.zeros_like(u)
    for f, w in TRACK:
        for s in (-1, 1): d = np.abs(wrap(u - f(v) - s * w)) * S0; k = .70 + .5 * tnoise(u, v, 6, 3, 40); a = np.maximum(a, np.exp(-(d / .036) ** 2) * k); b = np.maximum(b, np.exp(-((d - .075) / .030) ** 2) * k)
    return a, b
def paws():
    """places and directions of paw marks: two animals ran along here"""
    r = np.random.default_rng(3); o = []
    for u0, n, am, ph, sz in ((.485, 11, .035, 0, 1.0), (.90, 9, .030, 2.0, .80)):
        for i in range(n): v = (i + .5) / n; c = u0 + am * np.sin(TAU * v + ph); t = np.arctan2(am * TAU * np.cos(TAU * v + ph), 1); o.append((c + (.021 if i % 2 else -.021) * sz + r.normal() * .003, v + r.normal() * .006, t + r.normal() * .12, sz))
    return o
def prints(u, v):
    a = np.zeros_like(u)
    for pu, pv, t, sz in paws():
        x, z = wrap(u - pu) * S0 / sz, wrap(v - pv) * S0 / sz; near = np.abs(x) + np.abs(z) < .4; c, s = np.cos(t), np.sin(t); X = (x * c - z * s)[near]; Z = (x * s + z * c)[near]; k = np.exp(-(((X / .068) ** 2 + ((Z + .02 + .5 * np.abs(X) * .4) / .056) ** 2) ** 1.6))
        for tx, tz in ((-.075, .062), (-.028, .105), (.028, .105), (.075, .062)): k = np.maximum(k, np.exp(-(((X - tx) / .026) ** 2 + ((Z - tz) / .034) ** 2) ** 1.6))
        a[near] = np.maximum(a[near], k)
    return a
def crumb(lo, hi, c=(.93, .94, .96)): return lambda r: blob((r.uniform(lo, hi), r.uniform(lo, hi) * .6, r.uniform(lo, hi)), tuple(np.array(c) * r.uniform(.95, 1.02)), n=1, rough=.2, freq=2, seed=int(r.integers(99)))
def needle(r): L = r.uniform(.05, .11); return box(L, .006, .007, tuple(np.array([(.22, .34, .20), (.40, .30, .18)][r.integers(2)]) * r.uniform(.8, 1.2)), .001)
def twig(r):
    L = r.uniform(.14, .34); c = tuple(np.array((.36, .26, .20)) * r.uniform(.8, 1.2)); b = r.normal() * .04; o = [tube([(-L / 2, .01, 0), (0, .02, b), (L / 2, .01, -b)], [.010, .008, .004], c, 5)]
    return join(*o, tube([(0, .02, b), (L * .22, .02, b + L * .22)], [.006, .003], c, 4))
def dryleaf(r): c = np.array([(.62, .36, .16), (.72, .50, .22), (.48, .30, .18)][r.integers(3)]); m = blob((.050, .006, .030), tuple(c * r.uniform(.8, 1.1)), n=1, rough=.2, freq=3, seed=int(r.integers(99))); m.v[:, 1] += np.abs(m.v[:, 2]) * .5; return m
def road():
    def H(u, v): g, b = grooves(u, v); p = prints(u, v); return (tnoise(u, v, 3, 4, 1) - .5) * .13 + (tnoise(u, v, 13, 4, 2) - .5) * .085 + (tnoise(u, v, 48, 2, 3) - .5) * .030 - g * .070 + b * .026 - p * .060
    def C(u, v, h):
        a = tnoise(u, v, 4, 5, 7); e = tnoise(u, v, 9, 4, 9); b = tnoise(u, v, 40, 3, 8); g, bk = grooves(u, v); p = prints(u, v); c = mix(V(.600, .530, .480), V(.830, .805, .800), smooth(.36, .66, a * .7 + e * .3)); c = mix(c, V(.47, .375, .30), smooth(.62, .78, tnoise(u, v, 6, 4, 17)) * .60); c = mix(c, V(.90, .90, .92), bk * .55); c = mix(c, V(.56, .60, .69), np.clip(g, 0, 1) * .60); c = mix(c, V(.60, .63, .71), p * .65); return c * (.90 + .20 * b)[:, None] * (1 + h * 1.1)[:, None]
    P = [(.50, .47, .45), (.40, .39, .41), (.60, .55, .50), (.46, .38, .32), (.34, .34, .37)]
    return [floor(S0, H, C, 420), scatter(S0, 420, pebble(P, .013, .032), H, 1, .35), scatter(S0, 66, pebble(P, .034, .060), H, 2, .50), scatter(S0, 5, pebble(P, .070, .100), H, 3, .62), scatter(S0, 62, straw_, H, 4, .1, 8), scatter(S0, 240, crumb(.016, .042), H, 5, .3), scatter(S0, 34, crumb(.045, .085), H, 6, .45), scatter(S0, 60, needle, H, 7, 0, 10), scatter(S0, 9, dryleaf, H, 8, 0, 14)]
def land():
    H = lambda u, v: (tnoise(u, v, 3, 3, 11) - .5) * .34 + (tnoise(u, v, 9, 4, 12) - .5) * .12 + (tnoise(u, v, 60, 2, 13) - .5) * .018
    def C(u, v, h): a = tnoise(u, v, 5, 4, 14); return mix(V(.845, .875, .925), V(.935, .938, .945), np.clip(smooth(-.13, .13, h) * .75 + .25 * a, 0, 1)) * (.985 + .03 * tnoise(u, v, 90, 2, 15))[:, None]
    return [floor(S0, H, C, 300), scatter(S0, 60, crumb(.02, .06), H, 21, .4), scatter(S0, 16, crumb(.07, .13), H, 22, .55), scatter(S0, 7, twig, H, 23, .1, 10), scatter(S0, 46, needle, H, 24, 0, 10), scatter(S0, 4, dryleaf, H, 25, 0, 14)]
if __name__ == '__main__':
    w = sys.argv[1:] or ['road', 'land']
    if 'road' in w: bake_ground('snow-road', S0, road(), hi=.12)
    if 'land' in w: bake_ground('snow-land', S0, land(), hi=.24, q=86)
