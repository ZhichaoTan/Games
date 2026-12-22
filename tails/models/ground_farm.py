"""Ground of the spring farm: a trodden path of earth with pebbles, straw and petals; meadow with clover."""
import sys; from groundkit import *
S0 = 5.0
def pebble(cols, lo, hi): return lambda r: blob((r.uniform(lo, hi), r.uniform(lo, hi) * .55, r.uniform(lo, hi)), tuple(np.array(cols[r.integers(len(cols))]) * r.uniform(.85, 1.12)), n=1 if hi < .07 else 2, rough=.18, freq=1.5, seed=int(r.integers(99)))
def straw_(r): L = r.uniform(.10, .30); return box(L, .008, r.uniform(.010, .018), tuple(np.array((.90, .78, .48)) * r.uniform(.8, 1.1)), .002)
def petal(c): return lambda r: Mesh([(-.05, .012, 0), (0, .02, -.032), (.055, .014, 0), (0, .02, .032)], [(0, 2, 1), (0, 3, 2)], tuple(np.array(c) * r.uniform(.92, 1.04)), nn=[(0, 1, 0)] * 4).scale(r.uniform(.7, 1.1))
def road():
    H = lambda u, v: (tnoise(u, v, 3, 5, 1) - .5) * .16 + (tnoise(u, v, 14, 4, 2) - .5) * .07 + (tnoise(u, v, 60, 2, 3) - .5) * .025
    def C(u, v, h): a = tnoise(u, v, 4, 5, 7); b = tnoise(u, v, 40, 3, 8); c = mix(V(.64, .50, .36), V(.80, .67, .50), smooth(.3, .7, a)); return c * (.88 + .24 * b)[:, None] * (1 + h * 1.6)[:, None]
    P = [(.66, .57, .46), (.60, .51, .41), (.72, .63, .51), (.62, .50, .38), (.56, .52, .47)]
    return [floor(S0, H, C), scatter(S0, 620, pebble(P, .014, .034), H, 1, .35), scatter(S0, 105, pebble(P, .036, .066), H, 2, .50), scatter(S0, 9, pebble(P, .075, .115), H, 3, .62), scatter(S0, 90, straw_, H, 4, .1, 8), scatter(S0, 26, petal((.98, .80, .85)), H, 5, 0, 12), scatter(S0, 24, petal((.50, .60, .28)), H, 6, 0, 12)]
def clover(r):
    c = V(.40, .58, .20) * r.uniform(.8, 1.2); o = []; R = r.uniform(.05, .09); h = r.uniform(.05, .13)
    for k in range(3): m = blob((R * .62, .006, R * .56), tuple(c), (0, 0, R * .60), 1); m.v[:, 1] += np.abs(m.v[:, 0]) * .3; m.c *= (.82 + .30 * smooth(0, R, ln(m.v)))[:, None]; o.append(m.turn(0, k * 120, 0))
    return join(*o).move(0, h, 0)
def blade(r):
    L = r.uniform(.14, .34); w = r.uniform(.010, .018); c = mix(V(.34, .52, .16), V(.62, .74, .30), np.array(r.random())) * r.uniform(.85, 1.12); a = r.uniform(.5, 1.2); P = [(-w, 0, 0), (w, 0, 0), (-w * .8, L * .45 * np.sin(a) + .01, L * .45 * np.cos(a)), (w * .8, L * .45 * np.sin(a) + .01, L * .45 * np.cos(a)), (0, L * .55 * np.sin(a), L)]; m = Mesh(P, [(0, 1, 3), (0, 3, 2), (2, 3, 4)], tuple(c), nn=[(0, 1, 0)] * 5); m.c[:2] *= .55; m.c[4] *= 1.12; return m
def land():
    H = lambda u, v: (tnoise(u, v, 4, 4, 11) - .5) * .20
    def C(u, v, h): a = tnoise(u, v, 5, 5, 12); return mix(V(.26, .34, .14), V(.36, .40, .20), smooth(.3, .7, a)) * (.9 + .2 * tnoise(u, v, 50, 2, 13))[:, None]
    f = lambda c: (lambda r: flower(r, c)); return [floor(S0, H, C), scatter(S0, 6500, blade, H, 14, 0, 14), scatter(S0, 620, clover, H, 15, 0, 20), scatter(S0, 40, f((.97, .95, .92)), H, 16, 0, 20), scatter(S0, 18, f((.98, .84, .35)), H, 17, 0, 20)]
def flower(r, c):
    o = [blob((.017, .012, .017), (.96, .78, .25), (0, .012, 0), 1)]; R = r.uniform(.045, .07)
    for k in range(6): o.append(blob((R * .30, .005, R * .5), c, (0, .006, R * .55), 1).turn(0, k * 60, 0))
    return join(*o).move(0, r.uniform(.12, .20), 0)
if __name__ == '__main__':
    w = sys.argv[1:] or ['road', 'land']
    if 'road' in w: bake_ground('farm-road', S0, road(), hi=.12)
    if 'land' in w: bake_ground('farm-land', S0, land(), hi=.26, q=62)
