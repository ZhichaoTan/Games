"""Ground of the water town: worn grey-blue stone slabs with moss in the joints, still a little wet, with peach petals; beside it fresh grass with moss, clover, pebbles and petals."""
import sys; from groundkit import *
S0 = 5.0; Q = np.random.default_rng(12)
# rows of slabs across the road: where each row begins (0..1 along the road), and where the slabs of a row end (0..1 across it)
ROW = np.cumsum(np.concatenate([[0], Q.uniform(.88, 1.14, 9)])); ROW /= ROW[-1]
CUT = []
for i in range(9): c = np.cumsum(Q.uniform(.72, 1.30, 5)); CUT.append((c / c[-1] + Q.uniform(0, 1)) % 1)
CUT = [np.sort(c) for c in CUT]; LOOK = Q.uniform(0, 1, (9, 6, 5))
def slabs(u, v):
    """for every point: metres to the nearest joint, and five chance numbers of its slab"""
    n = lambda s, k: (tnoise(u, v, k, 3, s) - .5); U = (u + n(31, 5) * .012 + n(33, 24) * .0045) % 1; W = (v + n(32, 5) * .012 + n(34, 24) * .0045) % 1; r = np.clip(np.searchsorted(ROW, W, 'right') - 1, 0, 8); dv = np.minimum(W - ROW[r], ROW[r + 1] - W) * S0; du = np.full(len(u), 9.); k = np.zeros(len(u), int)
    for i in range(9):
        m = r == i; c = CUT[i]; j = np.searchsorted(c, U[m], 'right'); a = np.where(j == 0, c[-1] - 1, c[np.maximum(j - 1, 0)]); b = np.where(j == len(c), c[0] + 1, c[np.minimum(j, len(c) - 1)]); du[m] = np.minimum(U[m] - a, b - U[m]) * S0; k[m] = j % len(c)
    e = 1 / (1 / np.maximum(dv, 1e-3) ** 5 + 1 / np.maximum(du, 1e-3) ** 5) ** .2; return e, LOOK[r, k]                         # round corners
def road():
    def H(u, v):
        d, k = slabs(u, v); top = smooth(.010, .060, d) * (.052 + .012 * (k[:, 0] - .5)); moss = smooth(.42, .62, tnoise(u, v, 7, 3, 5)) * smooth(.045, .0, d) * (.018 + .020 * tnoise(u, v, 60, 2, 9)); return top + moss + (tnoise(u, v, 12, 4, 2) - .5) * .020 + (tnoise(u, v, 70, 2, 3) - .5) * .007 + (tnoise(u, v, 3, 2, 8) - .5) * .02
    def C(u, v, h):
        d, k = slabs(u, v); a = tnoise(u, v, 9, 5, 7); b = tnoise(u, v, 60, 3, 8); P = V(.435, .475, .515), V(.505, .535, .560), V(.560, .575, .580), V(.470, .490, .490), V(.525, .520, .495); i = np.minimum((k[:, 1] * 5).astype(int), 4); c = np.stack(P)[i] * (.90 + .16 * k[:, 2])[:, None]; c = c * (.86 + .26 * a)[:, None] * (.93 + .14 * b)[:, None]
        wet = smooth(.50, .68, tnoise(u, v, 4, 4, 21)); c = mix(c, c * V(.70, .77, .86), wet * .75); sh = smooth(.60, .74, tnoise(u, v, 11, 4, 23)) * wet; c = mix(c, V(.72, .80, .87), sh * .50)                                    # still wet here and there, the sky shines in it
        worn = smooth(.02, .11, d); c = c * (.86 + .14 * worn)[:, None]; m = smooth(.052, .014, d + (tnoise(u, v, 50, 3, 14) - .5) * .05); g = smooth(.36, .60, tnoise(u, v, 7, 3, 5)); j = mix(V(.27, .275, .25) * np.ones_like(c), mix(V(.27, .37, .13), V(.44, .55, .21), tnoise(u, v, 40, 2, 15)), g); c = mix(c, j, m); far = smooth(.62, .80, tnoise(u, v, 8, 4, 16)) * smooth(.30, .05, d); return mix(c, V(.38, .47, .22), far * .45)
    st = lambda r: blob((r.uniform(.010, .022), r.uniform(.006, .012), r.uniform(.010, .022)), tuple(V(.52, .54, .54) * r.uniform(.75, 1.2)), n=1, rough=.2, freq=1.5, seed=int(r.integers(99)))
    def tuft(r): o = [Mesh([(-.007, 0, 0), (.007, 0, 0), (0, L * .7, L * .6)], [(0, 2, 1), (0, 1, 2)], tuple(mix(V(.30, .43, .14), V(.54, .66, .26), np.array(r.random()))), nn=[(0, 1, 0)] * 3).turn(0, r.uniform(0, 360), 0) for L in r.uniform(.04, .10, 7)]; return join(*o)
    def inj(n, seed):
        """places in the joints for little tufts"""
        q = np.random.default_rng(seed); p = q.uniform(0, 1, (6000, 2)); d, _ = slabs(p[:, 0], p[:, 1]); g = tnoise(p[:, 0], p[:, 1], 7, 3, 5); return p[(d < .014) & (g > .52)][:n]
    o = [floor(S0, H, C, 480), scatter(S0, 60, st, H, 1, .30), scatter(S0, 66, petal((.97, .74, .81)), H, 5, 0, 10), scatter(S0, 24, petal((.99, .88, .91)), H, 7, 0, 12), scatter(S0, 16, leaf_((.62, .68, .28)), H, 6, 0, 10)]; P = inj(130, 3); y = H(P[:, 0], P[:, 1]); q = np.random.default_rng(8)
    g = [tuft(q).move(*((p[0] - .5) * S0, float(h), (p[1] - .5) * S0)) for p, h in zip(P, y)]; return o + ([join(*g)] if SAME else [])
def petal(c): return lambda r: Mesh([(-.036, .008, 0), (.006, .016, -.026), (.034, .012, -.010), (.026, .010, 0), (.034, .012, .010), (.006, .016, .026)], [(0, 3, 1), (1, 3, 2), (0, 5, 3), (5, 4, 3)], tuple(np.array(c) * r.uniform(.90, 1.04)), nn=[(0, 1, 0)] * 6).scale(r.uniform(.8, 1.25))
def leaf_(c): return lambda r: Mesh([(-.070, .008, 0), (0, .014, -.012), (.070, .008, 0), (0, .014, .012)], [(0, 2, 1), (0, 3, 2)], tuple(np.array(c) * r.uniform(.85, 1.1)), nn=[(0, 1, 0)] * 4)
def land():
    H = lambda u, v: (tnoise(u, v, 4, 4, 11) - .5) * .20 + smooth(.52, .70, tnoise(u, v, 6, 3, 17)) * .05
    def C(u, v, h): a = tnoise(u, v, 5, 5, 12); m = smooth(.50, .66, tnoise(u, v, 6, 3, 17)); return mix(mix(V(.25, .33, .13), V(.35, .40, .19), smooth(.3, .7, a)), V(.36, .47, .15), m) * (.88 + .24 * tnoise(u, v, 50, 2, 13))[:, None]
    def blade(r):
        L = r.uniform(.12, .30); w = r.uniform(.009, .016); c = mix(V(.31, .49, .15), V(.60, .74, .30), np.array(r.random())) * r.uniform(.85, 1.12); a = r.uniform(.5, 1.2); m = Mesh([(-w, 0, 0), (w, 0, 0), (-w * .8, L * .45 * np.sin(a) + .01, L * .45 * np.cos(a)), (w * .8, L * .45 * np.sin(a) + .01, L * .45 * np.cos(a)), (0, L * .55 * np.sin(a), L)], [(0, 1, 3), (0, 3, 2), (2, 3, 4)], tuple(c), nn=[(0, 1, 0)] * 5); m.c[:2] *= .55; m.c[4] *= 1.12; return m
    def clover(r):
        c = V(.36, .56, .20) * r.uniform(.8, 1.2); o = []; R = r.uniform(.04, .08); h = r.uniform(.05, .12)
        for k in range(3): m = blob((R * .62, .006, R * .56), tuple(c), (0, 0, R * .60), 1); m.v[:, 1] += np.abs(m.v[:, 0]) * .3; m.c *= (.82 + .30 * smooth(0, R, ln(m.v)))[:, None]; o.append(m.turn(0, k * 120, 0))
        return join(*o).move(0, h, 0)
    def moss(r): R = r.uniform(.05, .12); c = V(.40, .54, .17) * r.uniform(.85, 1.2); return blob((R, R * .42, R * r.uniform(.8, 1.2)), tuple(c), n=2, rough=.22, freq=3, seed=int(r.integers(99)))
    st = lambda r: blob((r.uniform(.025, .055), r.uniform(.018, .030), r.uniform(.025, .055)), tuple(V(.60, .62, .60) * r.uniform(.8, 1.2)), n=1, rough=.16, freq=1.5, seed=int(r.integers(99)))
    def daisy(r): R = r.uniform(.035, .055); return join(blob((.014, .010, .014), (.97, .80, .28), (0, .012, 0), 1), *[blob((R * .30, .005, R * .5), (.97, .95, .93), (0, .006, R * .55), 1).turn(0, k * 60, 0) for k in range(6)]).move(0, r.uniform(.10, .18), 0)
    up = lambda f, h: (lambda r: f(r).scale(1.5).move(0, h, 0)); return [floor(S0, H, C, 260), scatter(S0, 230, moss, H, 21, .4, 6), scatter(S0, 5200, blade, H, 14, 0, 14), scatter(S0, 430, clover, H, 15, 0, 20), scatter(S0, 46, st, H, 18, .2), scatter(S0, 34, daisy, H, 16, 0, 20), scatter(S0, 105, up(petal((.98, .76, .83)), .10), H, 19, 0, 24)]
SAME = True
if __name__ == '__main__':
    w = sys.argv[1:] or ['road', 'land']
    if 'road' in w: bake_ground('town-road', S0, road(), hi=.10, q=78)
    if 'land' in w: bake_ground('town-land', S0, land(), hi=.26, q=31)
