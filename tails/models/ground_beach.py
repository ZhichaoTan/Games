"""Ground of the sunny beach: a path of packed damp sand with ripples, paw prints and shells; beside it dry pale sand with small stones, shells and blades of grass."""
import sys; from groundkit import *
S0 = 5.0
def near(u, v, pu, pv): return (u - pu + .5) % 1 - .5, (v - pv + .5) % 1 - .5                    # the shortest way on ground that repeats
def prints():
    """two tracks of paws along the road: (u, v, turn, size)"""
    o = []
    for i in range(12): v = i / 12; w = .022 * np.sin(v * 6.283) + (.017 if i % 2 else -.017); o.append((.27 + w, v + .02, .10 if i % 2 else -.10, 1.0)); w = .018 * np.sin(v * 6.283 + 2) + (.014 if i % 2 else -.014); o.append((.74 + w, v + .055, 3.05 if i % 2 else 3.23, .78))
    return o
def paw(u, v):
    """how deep the paws have pressed the sand, 0..1"""
    d = np.zeros_like(u)
    for pu, pv, a, k in prints():
        x, y = near(u, v, pu, pv); x, y = x * S0 / k, y * S0 / k; m = (np.abs(x) < .2) & (np.abs(y) < .2); c, s = np.cos(a), np.sin(a); X, Y = x[m] * c - y[m] * s, x[m] * s + y[m] * c; z = np.zeros(m.sum())
        for ox, oy, rx, ry in ((0, -.018, .062, .048), (-.075, .035, .026, .032), (.075, .035, .026, .032), (-.030, .080, .026, .034), (.030, .080, .026, .034)): z = np.maximum(z, 1 - smooth(.55, 1.15, np.sqrt(((X - ox) / rx) ** 2 + ((Y - oy) / ry) ** 2)))
        d[m] = np.maximum(d[m], z)
    return d
def ripple(u, v, n, seed): return np.sin(6.283 * (n * v + (tnoise(u, v, 4, 3, seed) - .5) * 4.4 + (tnoise(u, v, 10, 2, seed + 5) - .5) * .9))
def stone(cols, lo, hi): return lambda r: blob((r.uniform(lo, hi), r.uniform(lo, hi) * .5, r.uniform(lo, hi)), tuple(np.array(cols[r.integers(len(cols))]) * r.uniform(.88, 1.10)), n=1 if hi < .06 else 2, rough=.14, freq=1.4, seed=int(r.integers(99)))
SH = [((.97, .90, .82), (.88, .66, .56)), ((.98, .80, .68), (.88, .48, .38)), ((.95, .94, .90), (.72, .66, .66)), ((.96, .84, .62), (.80, .56, .34))]
def shell(lo, hi):
    def f(r):
        c, c2 = SH[r.integers(len(SH))]; R_ = r.uniform(lo, hi); n = 9; th = np.linspace(-1.2, 1.2, n); v = [(0, .15 * R_, .5 * R_)]; C = [c2]
        for t, y in ((.5, .42), (1.0, .02)):
            for i, a in enumerate(th): q = R_ * t * (1 + .05 * (i % 2)); v.append((np.sin(a) * q, y * R_ * (1 - .3 * (a / 1.2) ** 2) + .05 * R_ * (i % 2), .5 * R_ - np.cos(a) * q)); C.append(c if i % 2 else tuple(np.array(c) * .55 + np.array(c2) * .45))
        f_ = [(0, 2 + i, 1 + i) for i in range(n - 1)] + [z for i in range(n - 1) for z in ((1 + i, 2 + i, 2 + n + i), (1 + i, 2 + n + i, 1 + n + i))]; m = Mesh(v, f_, np.array(C), sharp=80); return m if r.random() < .7 else m.scale(1, -1, 1).move(0, .4 * R_, 0)
    return f
def twig(c): return lambda r: box(r.uniform(.08, .24), .008, r.uniform(.008, .016), tuple(np.array(c) * r.uniform(.8, 1.15)), .002)
def road():
    H = lambda u, v: (tnoise(u, v, 3, 4, 1) - .5) * .12 + ripple(u, v, 17, 21) * .012 * (.25 + .75 * smooth(.40, .62, tnoise(u, v, 3, 2, 9))) + (tnoise(u, v, 60, 2, 3) - .5) * .014 - paw(u, v) * .030
    def C(u, v, h): a = tnoise(u, v, 3, 5, 7); b = tnoise(u, v, 46, 3, 8); k = smooth(.40, .62, tnoise(u, v, 3, 2, 9)); c = mix(V(.57, .43, .285), V(.73, .575, .395), smooth(.28, .72, a)); return c * (.92 + .16 * b)[:, None] * (1 + .075 * ripple(u, v, 17, 21) * (.25 + .75 * k))[:, None] * (1 - .17 * paw(u, v))[:, None]
    P = [(.44, .38, .33), (.74, .68, .60), (.54, .46, .38), (.36, .34, .34), (.80, .74, .64)]; return [floor(S0, H, C, 420), scatter(S0, 300, stone(P, .010, .024), H, 1, .40), scatter(S0, 34, stone(P, .028, .050), H, 2, .52), scatter(S0, 30, shell(.035, .065), H, 3, .12, 14), scatter(S0, 6, shell(.080, .110), H, 4, .15, 12), scatter(S0, 16, twig((.36, .36, .18)), H, 5, 0, 8)]
def land():
    H = lambda u, v: (tnoise(u, v, 3, 4, 11) - .5) * .22 + ripple(u, v, 11, 31) * .012 * smooth(.35, .65, tnoise(u, v, 3, 2, 19)) + (tnoise(u, v, 60, 2, 13) - .5) * .012
    def C(u, v, h): a = tnoise(u, v, 4, 5, 12); return mix(V(.83, .75, .60), V(.95, .89, .765), smooth(.28, .70, a)) * (.94 + .12 * tnoise(u, v, 50, 2, 14))[:, None] * (1 + .035 * ripple(u, v, 11, 31))[:, None]
    P = [(.70, .64, .56), (.86, .82, .74), (.56, .52, .48), (.80, .70, .56)]
    def grass(r):
        o = []
        for _ in range(int(r.integers(5, 11))): L = r.uniform(.12, .30); w = r.uniform(.006, .011); c = mix(V(.58, .58, .32), V(.86, .81, .54), np.array(r.random())); a = r.uniform(.3, 1.0); m = Mesh([(-w, 0, 0), (w, 0, 0), (0, L * np.sin(a) * .8, L * np.cos(a))], [(0, 2, 1), (0, 1, 2)], tuple(c), nn=[(0, 1, 0)] * 3); m.c[:2] *= .7; o.append(m.turn(0, r.uniform(0, 360), 0))
        return join(*o)
    return [floor(S0, H, C, 300), scatter(S0, 210, stone(P, .010, .026), H, 1, .4), scatter(S0, 26, stone(P, .030, .060), H, 2, .5), scatter(S0, 34, shell(.030, .062), H, 3, .12, 14), scatter(S0, 30, twig((.60, .50, .36)), H, 5, 0, 8), scatter(S0, 15, grass, H, 6, 0, 4)]
if __name__ == '__main__':
    w = sys.argv[1:] or ['road', 'land']
    if 'road' in w: bake_ground('beach-road', S0, road(), hi=.10, q=80)
    if 'land' in w: bake_ground('beach-land', S0, land(), hi=.20, q=76)
