"""Ground of the bamboo hills: an old mountain path of flat, worn stones of every shape, laid in pale earth with moss in the joints and thin bamboo leaves on it; beside it a soft floor of moss, clover and drifts of fallen bamboo leaves."""
import sys; from groundkit import *
from ground_farm import pebble, blade, clover
S0 = 5.0; Q = np.random.default_rng(29); NC = 6
# one stone in every field of a loose 6 x 6 pattern: its middle (0..1) and five chance numbers
SEED = np.stack([(np.arange(NC)[None, :] + .5 + Q.uniform(-.34, .34, (NC, NC)) + .25 * (np.arange(NC)[:, None] % 2)) / NC, (np.arange(NC)[:, None] + .5 + Q.uniform(-.34, .34, (NC, NC))) / NC], 2).reshape(-1, 2); LOOK = Q.uniform(0, 1, (NC * NC, 6))
def stones(u, v):
    """for every point: metres to the edge of its stone (0 and less = joint), and the chance numbers of that stone"""
    n = lambda s, k: tnoise(u, v, k, 3, s) - .5; U = u + n(31, 6) * .040 + n(33, 22) * .010; W = v + n(32, 6) * .040 + n(34, 22) * .010; d = np.stack([((U - s[0] + .5) % 1 - .5) ** 2 + (((W - s[1] + .5) % 1 - .5) * 1.12) ** 2 for s in SEED], 1); i = np.argsort(d, 1)[:, :2]; a, b = [np.sqrt(np.take_along_axis(d, i[:, k:k + 1], 1)[:, 0]) for k in (0, 1)]
    e = (b - a) * .5 * S0 * 1.02; r = a * S0; k = LOOK[i[:, 0]]; return np.minimum(e - .045 - .030 * k[:, 3], .60 - r + .10 * k[:, 4]), k
LV = [(.80, .74, .42), (.70, .70, .34), (.56, .64, .28), (.86, .80, .54), (.62, .50, .28)]
def slim(lo, hi, cols=LV, k=1.0):
    """a fallen bamboo leaf: long and thin, a little curled"""
    def f(r):
        L = r.uniform(lo, hi); w = L * r.uniform(.075, .11); c = np.array(cols[r.integers(len(cols))]) * r.uniform(.82, 1.10) * k; u = L * r.uniform(.02, .16); b = r.normal() * L * .10
        m = Mesh([(0, .004, -L / 2), (w, u, -L * .16), (w * .8 + b * .6, u * .8, L * .16), (b * 1.3, .006, L / 2), (-w * .8 + b * .6, u * .8, L * .16), (-w, u, -L * .16), (b * .25, .002, 0)], [(6, 1, 0), (6, 2, 1), (6, 3, 2), (6, 4, 3), (6, 5, 4), (6, 0, 5)], tuple(np.clip(c, 0, .98)), nn=[(.4, .9, 0) if x > 0 else (-.4, .9, 0) if x < 0 else (0, 1, 0) for x in (0, 1, 1, 0, -1, -1, 0)]); m.c[[0, 3, 6]] *= .80; return m
    return f
def moss(r): R = r.uniform(.03, .07); return blob((R, R * .5, R), tuple(np.array((.36, .47, .21)) * r.uniform(.75, 1.25)), n=1, rough=.25, freq=3, seed=int(r.integers(99)))
def road():
    def H(u, v): d, k = stones(u, v); return smooth(-.005, .060, d) * (.050 + .016 * (k[:, 0] - .5)) + (tnoise(u, v, 12, 4, 2) - .5) * .024 + (tnoise(u, v, 60, 2, 3) - .5) * .010 + (tnoise(u, v, 3, 3, 8) - .5) * .05
    def C(u, v, h):
        d, k = stones(u, v); a = tnoise(u, v, 8, 5, 7); b = tnoise(u, v, 55, 3, 8); P = np.stack([V(.640, .635, .580), V(.700, .680, .610), V(.590, .605, .565), V(.665, .640, .560), V(.620, .640, .600)]); c = P[np.minimum((k[:, 1] * 5).astype(int), 4)] * (.92 + .13 * k[:, 2])[:, None]; c = c * (.86 + .28 * a)[:, None] * (.92 + .16 * b)[:, None]; c = mix(c, c * V(.80, .92, .72), smooth(.52, .74, tnoise(u, v, 7, 4, 16)) * .8)
        vein = np.abs(tnoise(u, v, 9, 4, 41) - .5); c = c * (.90 + .10 * smooth(.0, .030, vein))[:, None]; c = c * (.84 + .16 * smooth(.0, .12, d))[:, None]
        g = smooth(.40, .58, tnoise(u, v, 5, 3, 5)); e = mix(V(.47, .415, .315), V(.60, .53, .40), smooth(.3, .7, tnoise(u, v, 24, 3, 12))); m = mix(V(.30, .38, .19), V(.44, .52, .26), tnoise(u, v, 44, 2, 15)); return mix(c, mix(e, m, g), smooth(.022, -.012, d))
    P = [(.66, .63, .55), (.58, .57, .50), (.72, .69, .60)]; j = np.random.default_rng(5); p = j.uniform(0, 1, (7000, 2)); d, _ = stones(p[:, 0], p[:, 1]); g = tnoise(p[:, 0], p[:, 1], 5, 3, 5); p = p[(d < -.004) & (g > .50)][:240]; y = H(p[:, 0], p[:, 1]); tuf = join(*[moss(j).scale(.9).move((a[0] - .5) * S0, float(q), (a[1] - .5) * S0) for a, q in zip(p, y)])
    return [floor(S0, H, C, 460), tuf, scatter(S0, 210, pebble(P, .012, .026), H, 1, .35), scatter(S0, 66, slim(.20, .32, [(.97, .92, .58), (.90, .86, .44), (.95, .84, .52)], 1.06), H, 6, -.6, 7), scatter(S0, 46, slim(.17, .28, [(.62, .78, .30), (.74, .86, .38), (.50, .68, .26)], 1.06), H, 7, -.6, 8)]
def land():
    H = lambda u, v: (tnoise(u, v, 4, 4, 11) - .5) * .26 + smooth(.46, .62, tnoise(u, v, 5, 3, 17)) * .05
    def C(u, v, h): return mix(V(.27, .24, .13), V(.27, .39, .14), smooth(.40, .56, tnoise(u, v, 5, 3, 17))) * (.86 + .28 * tnoise(u, v, 40, 2, 13))[:, None]
    def part(n, make, seed, hi):                                                                    # leaves lie in drifts, moss grows between them
        r = np.random.default_rng(seed); o = []
        while len(o) < n:
            m = make(r); u, v = r.random(2); k = float(tnoise(np.array([u]), np.array([v]), 5, 3, 17)[0])
            if (k > .50) == hi or r.random() < .22: y = float(H(np.array([u]), np.array([v]))[0]); o.append(m.turn(r.normal() * 8, r.uniform(0, 360), r.normal() * 8).move((u - .5) * S0, y + r.uniform(0, .035), (v - .5) * S0))
        return join(*o)
    big = lambda r: moss(r).scale(1.7, 1.5, 1.7); return [floor(S0, H, C, 240), part(760, big, 21, True), part(1500, slim(.14, .26, k=.84), 22, False), part(260, slim(.12, .22), 24, True), scatter(S0, 1500, blade, H, 26, 0, 14), part(240, clover, 27, True), scatter(S0, 26, pebble([(.62, .64, .60)], .04, .09), H, 28, .4)]
if __name__ == '__main__':
    w = sys.argv[1:] or ['road', 'land']
    if 'road' in w: bake_ground('bamboo-road', S0, road(), hi=.10, q=76)
    if 'land' in w: bake_ground('bamboo-land', S0, land(), hi=.26, q=46)
