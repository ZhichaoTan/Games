"""Ground of the golden forest: a trodden path of dark earth with roots, small stones, needles and single leaves; and the forest floor, thick with fallen leaves, moss and twigs."""
import sys; from groundkit import *
from ground_farm import pebble, blade
from ground_snow import twig
S0 = 5.0
LV = [(.90, .30, .10), (.94, .52, .13), (.96, .72, .22), (.70, .20, .09), (.66, .40, .16), (.52, .33, .17), (.80, .44, .14)]
def maple(lo, hi, cols=LV, k=1.0):
    def f(r):
        a = np.arange(14) / 14 * 6.2832 + np.pi / 2; q = np.array([1.0, .52, .92, .46, .74, .36, .52, .20, .52, .36, .74, .46, .92, .52]); R = r.uniform(lo, hi); c = np.array(cols[r.integers(len(cols))]) * r.uniform(.80, 1.10) * k; cu = r.uniform(-.25, .35); P = [(0, R * .10, 0)] + [(np.cos(t) * R * s * .95, R * .10 + cu * R * s * s * (.5 + .5 * np.sin(t * 2 + cu * 9)), np.sin(t) * R * s) for t, s in zip(a, q)]; m = Mesh(P, [(0, 1 + (i + 1) % 14, 1 + i) for i in range(14)], tuple(np.clip(c, 0, .98)), nn=[(0, 1, 0)] * 15); m.c[0] *= .74; return join(m, tube([(0, R * .10, -R * .1), (0, R * .14, -R * .8), (R * .1, R * .1, -R * 1.25)], R * .035, tuple(np.clip(c * .7, 0, 1)), 3, caps=False))
    return f
def oval(lo, hi, cols=LV, k=1.0):
    def f(r): L = r.uniform(lo, hi); c = np.array(cols[r.integers(len(cols))]) * r.uniform(.78, 1.10) * k; w = L * r.uniform(.26, .36); up = L * r.uniform(.02, .28); m = Mesh([(0, .004, -L), (w, up, -L * .1), (w * .7, up * .8, L * .5), (0, .008, L), (-w * .7, up * .8, L * .5), (-w, up, -L * .1), (0, .002, 0)], [(6, 1, 0), (6, 2, 1), (6, 3, 2), (6, 4, 3), (6, 5, 4), (6, 0, 5)], tuple(np.clip(c, 0, .98)), nn=[(.45, .9, 0) if x > 0 else (-.45, .9, 0) if x < 0 else (0, 1, 0) for x in (0, 1, 1, 0, -1, -1, 0)]); m.c[[0, 3, 6]] *= .78; return m
    return f
def moss(r): R = r.uniform(.03, .075); return blob((R, R * .5, R), tuple(np.array((.40, .50, .14)) * r.uniform(.75, 1.25)), n=1, rough=.25, freq=3, seed=int(r.integers(99)))
def root(r):
    L = r.uniform(1.0, 1.7); t = np.linspace(-1, 1, 15); p = r.uniform(0, 6.28); return tube(np.stack([t * L / 2, .030 - .055 * t ** 2, .09 * np.sin(t * 3.1 + p) + .03 * np.sin(t * 7 + p * 2)], 1), .030 * (1 - .75 * np.abs(t) ** 1.6), tuple(np.array((.44, .33, .25)) * r.uniform(.85, 1.1)), 7)
def road():
    H = lambda u, v: (tnoise(u, v, 3, 5, 1) - .5) * .16 + (tnoise(u, v, 14, 4, 2) - .5) * .08 + (tnoise(u, v, 60, 2, 3) - .5) * .025
    def C(u, v, h): a = tnoise(u, v, 4, 5, 7); b = tnoise(u, v, 40, 3, 8); c = mix(V(.50, .405, .33), V(.68, .575, .47), smooth(.3, .7, a)); c = mix(c, V(.40, .42, .20), smooth(.60, .76, tnoise(u, v, 5, 4, 19)) * .5); return c * (.86 + .28 * b)[:, None] * (1 + h * 1.7)[:, None]
    P = [(.58, .53, .48), (.50, .47, .45), (.66, .60, .53), (.46, .40, .35), (.54, .54, .56)]; LR = [(.74, .30, .13), (.80, .46, .17), (.84, .62, .26), (.56, .24, .14), (.52, .36, .22)]
    return [floor(S0, H, C), scatter(S0, 520, pebble(P, .013, .032), H, 1, .35), scatter(S0, 80, pebble(P, .036, .064), H, 2, .5), scatter(S0, 7, pebble(P, .075, .11), H, 3, .62), scatter(S0, 3, root, H, 14, .45, 3), scatter(S0, 12, twig, H, 5, .1, 8), scatter(S0, 46, maple(.075, .115, LR), H, 6, 0, 10), scatter(S0, 80, oval(.045, .085, LR), H, 7, 0, 12), scatter(S0, 60, moss, H, 8, .5)]
def land():
    H = lambda u, v: (tnoise(u, v, 4, 4, 11) - .5) * .30
    def C(u, v, h): return mix(V(.26, .19, .11), V(.36, .38, .13), smooth(.42, .62, tnoise(u, v, 4, 4, 12)))
    def part(n, make, seed, lo):                                                                       # leaves lie in drifts, moss shows between them
        r = np.random.default_rng(seed); o = []
        while len(o) < n:
            m = make(r); u, v = r.random(2); k = float(tnoise(np.array([u]), np.array([v]), 4, 4, 12)[0])
            if (k > .53) == lo or r.random() < .30: y = float(H(np.array([u]), np.array([v]))[0]); o.append(m.turn(r.normal() * 8, r.uniform(0, 360), r.normal() * 8).move((u - .5) * S0, y + r.uniform(0, .04), (v - .5) * S0))
        return join(*o)
    return [floor(S0, H, C), scatter(S0, 900, moss, H, 21, .4), part(700, oval(.07, .13, k=.78), 22, False), part(300, maple(.10, .17, k=.80), 23, False), part(420, oval(.06, .12), 24, False), part(330, maple(.09, .17), 25, False), scatter(S0, 700, blade, H, 26, 0, 14), scatter(S0, 40, twig, H, 27, .0, 10), scatter(S0, 10, pebble([(.56, .55, .50)], .05, .10), H, 28, .4)]
if __name__ == '__main__':
    w = sys.argv[1:] or ['road', 'land']
    if 'road' in w: bake_ground('forest-road', S0, road(), hi=.12)
    if 'land' in w: bake_ground('forest-land', S0, land(), hi=.28, q=60)
