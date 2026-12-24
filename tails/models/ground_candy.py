"""Ground of the candy valley: a path of big butter biscuits with scalloped edges, laid in cocoa crumbs and dusted with icing sugar; beside it mint icing, spread with a palette knife, with sprinkles, sugar pearls and coconut."""
import sys; from groundkit import *
S0 = 5.0; NX, NY = 5, 4; J = np.random.default_rng(9).uniform(-1, 1, (NY, NX, 10)); TAU = 2 * np.pi
def biscuits(u, v):
    """for every point: how far it is inside its biscuit (below 0 = in the joint), its place on the biscuit, the biscuit's chance numbers"""
    w = v * NY; j = np.floor(w).astype(int) % NY; x = u * NX - .5 * (j % 2); i = np.floor(x).astype(int) % NX; k = J[j, i]; px = (x - np.floor(x) - .5) * S0 / NX - k[:, 1] * .016; pz = (w - np.floor(w) - .5) * S0 / NY - k[:, 2] * .016; a = k[:, 0] * .028; px, pz = px * np.cos(a) - pz * np.sin(a), px * np.sin(a) + pz * np.cos(a)
    hx, hz, rc = S0 / NX / 2 - .040, S0 / NY / 2 - .040, .10; qx, qz = np.abs(px) - hx + rc, np.abs(pz) - hz + rc; d = rc - np.hypot(np.maximum(qx, 0), np.maximum(qz, 0)) - np.minimum(np.maximum(qx, qz), 0); t = np.where(qx > qz, pz / (2 * hz) * 11, px / (2 * hx) * 9); d = d - .0125 * (1 + np.cos(TAU * t))
    n = tnoise(u, v, 14, 3, 41) - .5; c = np.cos(k[:, 5] * 3) * px + np.sin(k[:, 5] * 3) * pz + n * .16; crack = np.where(k[:, 4] > .55, np.abs(c - k[:, 6] * .12), 9.)                      # some are cracked,
    g = np.where(np.abs(k[:, 7]) > .72, (np.sign(k[:, 8]) * px / hx + np.sign(k[:, 9]) * pz / hz - 1.42 + n * .5) * -.36, 9.); return np.minimum(d, g), px, pz, k, crack                           # some have lost a corner
def road():
    def H(u, v):
        d, px, pz, k, cr = biscuits(u, v); top = smooth(-.004, .040, d) ** .6 * (.082 + .012 * k[:, 3]); hx, hz = np.abs((px / .205) % 1 - .5) * .205, np.abs(((pz + .1) / .20) % 1 - .5) * .20; hole = smooth(.026, .012, np.hypot(.1025 - hx, .10 - hz)) * smooth(.13, .16, d); line_ = smooth(.014, .004, np.abs(d - .095)) * .010
        return top - (hole * .045 + line_ + smooth(.014, .002, cr) * .03) * (top > .03) + (tnoise(u, v, 26, 3, 2) - .5) * .016 + (tnoise(u, v, 90, 2, 3) - .5) * .010 + (tnoise(u, v, 4, 2, 8) - .5) * .02
    def C(u, v, h):
        d, px, pz, k, cr = biscuits(u, v); a = tnoise(u, v, 9, 4, 7); b = tnoise(u, v, 80, 2, 8); hx, hz = np.abs((px / .205) % 1 - .5) * .205, np.abs(((pz + .1) / .20) % 1 - .5) * .20; hole = smooth(.030, .010, np.hypot(.1025 - hx, .10 - hz)) * smooth(.13, .16, d)
        c = mix(V(.905, .775, .590), V(.845, .680, .475), smooth(.35, .70, a + k[:, 3] * .16)) * (1 + .055 * k[:, 6])[:, None]; c = mix(c, V(.700, .485, .290), smooth(.11, .0, d + (a - .5) * .08) * .85); c = mix(c, V(.62, .43, .27), hole * .8); c = mix(c, V(.60, .42, .27), smooth(.016, .002, cr) * .8) * (.90 + .20 * b)[:, None]
        s = smooth(.52, .72, tnoise(u, v, 5, 4, 21)) * (.35 + .65 * smooth(.40, .62, tnoise(u, v, 120, 1, 22))); c = mix(c, V(.95, .915, .86), s * .55); jt = mix(V(.46, .325, .235), V(.60, .45, .33), tnoise(u, v, 60, 3, 14)); return mix(c, jt, smooth(.006, -.006, d))          # icing sugar, crumbs in the joints
    def crumbs(n, seed, cols, lo, hi, joint):
        q = np.random.default_rng(seed); p = q.uniform(0, 1, (n * 40, 2)); d = biscuits(p[:, 0], p[:, 1])[0]; p = p[(d < .012) if joint else (d > .03)][:n]; y = H(p[:, 0], p[:, 1]); o = []
        for (a, b), h in zip(p, y): r = q.uniform(lo, hi) * (1 if q.random() > .1 else 1.7); o.append(blob((r, r * .75, r * q.uniform(.7, 1.3)), tuple(np.array(cols[q.integers(len(cols))]) * q.uniform(.85, 1.12)), n=0 if r < .014 else 1, rough=.3, freq=2, seed=int(q.integers(99)), sharp=35).turn(0, q.uniform(0, 360), q.uniform(-30, 30)).move((a - .5) * S0, h + r * .25, (b - .5) * S0))
        return join(*o)
    B = [(.84, .66, .44), (.90, .75, .54), (.74, .54, .34), (.62, .44, .30)]; K = [(.42, .285, .20), (.52, .375, .27), (.66, .48, .32), (.80, .62, .42)]; return [floor(S0, H, C, 500), crumbs(1500, 1, K, .010, .026, True), crumbs(330, 2, B, .007, .017, False), crumbs(26, 3, [(.95, .93, .90), (.93, .68, .73), (.95, .93, .90)], .010, .014, False)]
def rod(cols, p, L=(.055, .085)):
    def f(r): l = r.uniform(*L); q = r.uniform(.0105, .0135); c = tuple(np.array(cols[r.choice(len(cols), p=p)]) * r.uniform(.93, 1.05)); return tube([(-l / 2, q, 0), (-l / 2 + q * .6, q, 0), (l / 2 - q * .6, q, 0), (l / 2, q, 0)], [q * .5, q, q, q * .5], tuple(np.clip(c, 0, .97)), 6)
    return f
def land():
    def ridge(u, v): a, b = tnoise(u, v, 3, 3, 11), tnoise(u, v, 4, 3, 12); s = np.sin(TAU * (2 * u + v + 1.9 * a)) * .6 + np.sin(TAU * (-u + 3 * v + 1.5 * b)) * .4; return 1 - np.abs(s) ** .75, a
    def H(u, v): r, a = ridge(u, v); return r ** 1.4 * .115 + (a - .5) * .22 + (tnoise(u, v, 24, 3, 14) - .5) * .022 + (tnoise(u, v, 80, 1, 15) - .5) * .005
    def C(u, v, h): r, a = ridge(u, v); return mix(V(.690, .870, .775), V(.845, .945, .885), smooth(.15, .85, r * .7 + tnoise(u, v, 8, 3, 16) * .3)) * (.965 + .07 * tnoise(u, v, 60, 2, 13))[:, None]
    def flake(r): L = r.uniform(.05, .10); w = r.uniform(.008, .014); h = L * r.uniform(.05, .3); return Mesh([(-L, .004, 0), (0, h, -w), (0, h, w), (L, .006, 0)], [(0, 2, 1), (1, 2, 3)], tuple(np.array((.96, .965, .93)) * r.uniform(.95, 1.0)), nn=[(0, 1, 0)] * 4)
    def grain(r): q = r.uniform(.007, .012); return box(q, q, q, (.97, .97, .965), 0, sharp=10).turn(r.uniform(0, 90), 0, r.uniform(0, 90))
    def pearl(r): q = r.uniform(.017, .026); return blob(q, [(.97, .95, .93), (.95, .76, .80), (.97, .95, .93)][r.integers(3)], n=2)
    SP = [(.93, .52, .62), (.97, .95, .92), (.80, .13, .17), (.96, .84, .38), (.40, .24, .16), (.40, .72, .58)]; return [floor(S0, H, C, 300), scatter(S0, 360, rod(SP, [.32, .24, .10, .11, .09, .14]), H, 1, 0, 8), scatter(S0, 620, flake, H, 2, 0, 20), scatter(S0, 1500, grain, H, 3, .2, 40), scatter(S0, 60, pearl, H, 4, .15)]
if __name__ == '__main__':
    w = sys.argv[1:] or ['road', 'land']
    if 'road' in w: bake_ground('candy-road', S0, road(), hi=.13, q=74)
    if 'land' in w: bake_ground('candy-land', S0, land(), hi=.26, q=70)
