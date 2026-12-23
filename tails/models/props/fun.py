"""Second batch of small things that every world shares: eight items, snacks for the new animals, circus toys that stand on the road."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
STEEL = V(.80, .85, .91); RED0, RED1 = V(.80, .10, .10), V(.97, .24, .17); IVORY = V(.985, .95, .86); TEAL0, TEAL1 = V(.07, .40, .50), V(.16, .62, .68); MAPLE0, MAPLE1 = V(.80, .58, .34), V(.94, .76, .50); INK = V(.10, .07, .10)
# ---------- helpers
def out(m):
    """turns the skin of a closed shape to the outside"""
    p = m.v - m.v.mean(0); a, b, c = (p[m.f[:, i]] for i in range(3))
    if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0: m.f = m.f[:, ::-1]; m.nn = None
    return m
def loft(P, c=(.8, .8, .8), cap=(1, 1), solid=True, **k):
    """skin over closed lines P (rows, points, 3); c = one colour, one for each row or one for each point; cap = closed at the start, at the end"""
    P = A(P, float); r, n = P.shape[:2]; c = A(c, float); C = np.zeros((r, n, 3)) + (c if c.ndim != 2 else c[:, None])
    if cap[0]: P = np.concatenate([np.zeros((1, n, 3)) + P[0].mean(0), P]); C = np.concatenate([C[:1], C])
    if cap[1]: P = np.concatenate([P, np.zeros((1, n, 3)) + P[-1].mean(0)]); C = np.concatenate([C, C[-1:]])
    m = sheet(np.concatenate([P, P[:, :1]], 1), np.concatenate([C, C[:, :1]], 1), **k); return out(m) if solid else m
def sweep(p, sec, side=(0, 0, 1), closed=False):
    """a cross-section sec (n, 2) = (away from the curve, along side), one or one for each point, led along the points p"""
    p = A(p, float); T = unit(np.gradient(p, axis=0)); 
    if closed: T[0] = T[-1] = unit(p[1] - p[-2])
    X = unit(np.cross(np.zeros_like(p) + A(side, float), T)); Y = np.cross(T, X); sec = A(sec, float); sec = sec if sec.ndim == 3 else np.repeat(sec[None], len(p), 0); return p[:, None] + X[:, None] * sec[..., :1] + Y[:, None] * sec[..., 1:]
def ringsec(r, n): a = np.arange(n) / n * 2 * pi; return np.stack([cos(a) * r, sin(a) * r], 1)
def swirl(p, r, cols, each=3, turn=1.0, side=(0, 0, 1), rep=1, **k):
    """a round thing along p with stripes that wind round it like on a barber's pole; every stripe has clean borders"""
    p = A(p, float); n = len(p); T = unit(np.gradient(p, axis=0)); 
    if np.allclose(p[0], p[-1]): T[0] = T[-1] = unit(p[1] - p[-2])
    X = unit(np.cross(np.zeros_like(p) + A(side, float), T)); Y = np.cross(T, X); r = (np.zeros(n) + r)[:, None, None]; N = len(cols) * rep; t = np.linspace(0, 1, n)[:, None]; o = []
    for i in range(N):
        a = (np.arange(each + 1)[None] + i * each) / (N * each) * 2 * pi + t * turn * 2 * pi; d = X[:, None] * cos(a)[..., None] + Y[:, None] * sin(a)[..., None]; g = sheet(p[:, None] + d * r, cols[i % len(cols)], **k); f = g.f[0]; fn = np.cross(g.v[f[1]] - g.v[f[0]], g.v[f[2]] - g.v[f[0]])
        if fn @ d.reshape(-1, 3)[f[0]] < 0: g.f = g.f[:, ::-1]
        g.nn = d.reshape(-1, 3).astype(F); o.append(g)
    return clean(join(*o))
def turned(pr, c, n=20, **k): return clean(lathe(pr, c, n, sharp=k.pop('sharp', 50), **k))
def brass(m, c=GOLD, d=.74, g=.08): m = clean(m); m.gloss = np.zeros(len(m.v), F) + .95; m = m.paint(metal(c, d)); m.glow = m.glow + g; return m
def ball(r, c, at, n=1, **k): return clean(blob(r, tuple(c), tuple(at), n, **k))
def stick(m, at, n, spin=0): return aim(m.solid().turn(-90, 0, 0), at, tuple(n), spin)            # a relief that looks to +Z, laid on a surface
def disk(o, z, c, h=0, **k): return rings([(o, z)], [c], (z + h, c), **k)
def staro(w, z, rise, c0=GOLD, c1=GOLD1, n=20, sink=.02, inner=.52): s = starline(n, inner, .022) * w; return clean(rings([(s, z - sink), (s, z), (inset(s, w * .10), z + rise * .7)], [c0 * .8, c0, c1], (z + rise, c1), gloss=.8, sharp=60))
def shade2(c0, c1, y0=-.5, y1=.8): return lambda v, n: mix(np.broadcast_to(V(*c0), v.shape), V(*c1), smooth(y0, y1, n[:, 1]))
def cdt(outs):
    """flat triangles between and inside closed lines"""
    import bpy; from mathutils import Vector; from mathutils.geometry import delaunay_2d_cdt as D
    v, e = [], []
    for o in outs: k = len(v); v += [Vector((float(x), float(y))) for x, y in o]; e += [(k + i, k + (i + 1) % len(o)) for i in range(len(o))]
    q = D(v, e, [], 0, 1e-6); p = A([tuple(x) for x in q[0]]); f = A([t for t in q[2]]); a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]; s = (b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0]; f[s < 0] = f[s < 0][:, ::-1]; return p, f[np.abs(s) > 1e-9]
def within(p, o):
    x, y = p[:, :1], p[:, 1:2]; a, b = o, np.roll(o, -1, 0); hit = ((a[:, 1] > y) != (b[:, 1] > y)) & (x < (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / (b[:, 1] - a[:, 1] + 1e-12) + a[:, 0]); return hit.sum(1) % 2 == 1
def smoothline(p, n, soft=.012): q = loop2(p, 600); k = np.arange(-60, 61) / 600; g = np.exp(-.5 * (k / soft) ** 2); g /= g.sum(); return loop2(np.stack([np.convolve(np.concatenate([q[-60:, i], q[:, i], q[:60, i]]), g, 'valid') for i in (0, 1)], 1), n)
# ---------- wooden toy bricks
def pic(k, s):
    """outlines of a picture about s wide: star, paw or flower"""
    if k == 'star': return [starline(30, .52, .020) * s]
    if k == 'paw':
        o = []
        for i, ((x, y), a, b, t) in enumerate(PAD): m = 14 if i == 0 else 10; th = np.arange(m) / m * 2 * pi + pi / 2; r = 1 + (.10 * cos(3 * (th - pi / 2)) if i == 0 else 0); e = np.radians(t); o.append((np.stack([cos(th) * a * r, sin(th) * b * r], 1) @ A([[cos(e), sin(e)], [-sin(e), cos(e)]]) + A([x, y])) * s)
        return o
    if k == 'dot': return [ringsec(s / 2, 16)]
    a = np.arange(40) / 40 * 2 * pi + pi / 2; r = s / 2 * (.60 + .40 * np.abs(cos(2.5 * (a - pi / 2))) ** .75); return [np.stack([cos(a) * r, sin(a) * r], 1), ringsec(s * .115, 10)]
def face(w, h, edge, pics, deep, c0, floor):
    """one side of a brick: a painted border, inside it bare wood with a picture cut into it. Lies at z = 0, looks to +Z"""
    b = A([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]); r = roundrect(w - 2 * edge, h - 2 * edge, .05, 4); p, f = cdt([b, r] + pics); c = p[f].mean(1); ins = within(c, r); hole = np.zeros(len(c), bool); o = []
    for q in pics: hole ^= within(c, q)
    P = np.concatenate([p, p[:, :1] * 0], 1); nz = np.zeros((len(p), 3)) + A([0, 0, 1.0]); o.append(clean(Mesh(P, f[~ins], c0, nn=nz, gloss=.55)))
    wd = Mesh(P, f[ins & ~hole], MAPLE1, 'wood', P[:, [1, 0]] * 1.0 + .3, nz, gloss=.22); o.append(wd)
    if pics:
        o.append(clean(Mesh(P - A([0, 0, deep]), f[hole], floor, nn=nz, gloss=.35, glow=.28)))
        for i, q in enumerate(pics):
            e = np.concatenate([q, q[:1]]); g = sheet(np.stack([np.c_[e, e[:, 0] * 0], np.c_[e, e[:, 0] * 0 - deep]]), np.stack([np.zeros((len(e), 3)) + MAPLE0 * .80, np.zeros((len(e), 3)) + V(*floor) * .72]), sharp=60); f0 = g.f[0]; fn = np.cross(g.v[f0[1]] - g.v[f0[0]], g.v[f0[2]] - g.v[f0[0]]); inn = within((g.v[f0].mean(0) + fn / np.linalg.norm(fn) * .004)[None, :2], q)[0]
            if inn != (not (i and len(pics) == 2)): g.f = g.f[:, ::-1]
            o.append(clean(g))
    m = join(*o); m.glow += .05; return m
def brick(w, h, d, r, c, floor, kind, k=2, s=.82, sides=True):
    c = V(*c); m = rcube(w, h, d, r, k, c, gloss=.55).move(0, -h / 2, 0); H = V(w, h, d) / 2; q = np.abs(m.v[m.f]); flat = np.zeros(len(m.f), bool)
    for ax in range(3): flat |= (q[:, :, ax] > H[ax] - 1e-5).all(1)
    m.solid(); m.nn = unit(m.v - np.clip(m.v, r - H, H - r)).astype(F); m.f = m.f[~flat]; m = clean(m).paint(lambda v, n: mix(np.broadcast_to(c * .90, v.shape), np.minimum(c * 1.10 + .03, 1), smooth(-.3, .9, n[:, 1]))); m.glow += .05; o = [m]; cs, ct = (np.minimum(c * .90 + (c * .20 + .03) * float(smooth(-.3, .9, np.array(q_))), 1) for q_ in (0.0, 1.0))
    for ry, W, D in ((0, w, d), (180, w, d), (90, d, w), (270, d, w)): W2, H2 = W - 2 * r, h - 2 * r; e = .055 * min(w, 1.1) / 1.1; o.append(face(W2, H2, e, pic(kind if ry in (0, 180) else 'dot' if sides else kind, min(W2, H2) * (s if ry in (0, 180) else .34)) if ry in (0, 180) or sides else [], .055 * h / .9, cs, floor).move(0, 0, D / 2).turn(0, ry, 0))
    o.append(face(w - 2 * r, d - 2 * r, .055 * min(w, 1.1) / 1.1, [], .05, ct, floor).move(0, 0, h / 2).turn(-90, 0, 0)); o.append(clean(box(w - 2 * r, .002, d - 2 * r, tuple(c * .8), 0, at=(0, -h / 2, 0)))); return join(*o).move(0, h / 2, 0)
BR = [((.90, .22, .17), (1.0, .80, .28), 'star'), ((.12, .46, .74), (.98, .93, .84), 'paw'), ((.20, .58, .32), (.98, .52, .60), 'flower')]
def tbrick(i): return dict(mesh=brick(1.1, .9, .8, .095, *BR[i]).vary(.05, 3, i))
def blocks():
    a = .36; mk = lambda i: brick(a, a, a, .036, *BR[i], k=1, s=.88, sides=False); m = join(mk(0).turn(0, 12, 0).move(-.205, 0, .02), mk(1).turn(0, -14, 0).move(.205, 0, -.01), mk(2).turn(0, 24, 0).move(-.01, a, .0)); m.glow += .10; return item(stand(m, .68))
# ---------- items
def magnet():
    R_, w, d = .185, .165, .175; sec = roundrect(w, d, .045, 3); a = np.linspace(pi, 2 * pi, 15); U = lambda y0, y1, x: np.stack([np.zeros(2) + x, np.array([y0, y1]), np.zeros(2)], 1); bend = np.stack([cos(a) * R_, sin(a) * R_, a * 0], 1); body = np.concatenate([U(.20, .012, -R_), bend, U(.012, .20, R_)]); red = clean(loft(sweep(body, sec), RED1, gloss=.95, sharp=50)).paint(shade2(RED0 * .92, V(1.0, .26, .19), -.7, .7)); o = [red]
    for s in (-1, 1):
        o.append(brass(loft(sweep([(s * R_, .185, 0), (s * R_, .215, 0)], roundrect(w * 1.08, d * 1.08, .05, 3)), sharp=50))); t = clean(loft(sweep([(s * R_, .205, 0), (s * R_, .27, 0), (s * R_, .345, 0), (s * R_, .365, 0)], np.stack([sec, sec, sec, sec * .86])), STEEL, gloss=1.0, sharp=50)).paint(lambda v, n: mix(mix(np.broadcast_to(V(.50, .56, .66), v.shape), V(.80, .85, .92), smooth(.21, .30, v[:, 1])), V(.95, .97, 1.0), np.maximum(smooth(.5, .9, n[:, 1]), .8 * smooth(.335, .355, v[:, 1])))); o.append(t)
    o += [staro(.13, d / 2 + .001, .014).move(0, -R_, 0), staro(.13, d / 2 + .001, .014).move(0, -R_, 0).turn(0, 180, 0)]; m = join(*o).turn(0, 0, -14); m.glow += .12; return item(stand(m, .66))
def rocket_():
    """lies along +Z, its middle axis through the origin"""
    r = .118; z = np.linspace(-.20, .25, 9); p = np.stack([z * 0, z * 0, z], 1); o = [swirl(p, r, [RED1, IVORY], 3, .42, (0, 1, 0), 3, gloss=.55)]
    lay = lambda m: m.solid().turn(90, 0, 0); o.append(brass(lay(turned([(r, .235), (r + .016, .240), (r + .018, .262), (r + .006, .275)], GOLD, 24)))); o.append(clean(lay(turned([(r + .004, .272), (r * .98, .290), (r * .80, .345), (r * .50, .405), (r * .26, .438)], TEAL1, 24, sharp=70, gloss=.8))).paint(shade2(TEAL0 * 1.15, TEAL1 * 1.1, -.7, .6))); o.append(brass(lay(turned([(r * .30, .430), (r * .34, .440), (r * .24, .452), (r * .26, .470), (r * .18, .486), (0, .492)], GOLD, 14)))); o.append(brass(lay(turned([(r * .8, -.216), (r + .012, -.212), (r + .016, -.190), (r + .010, -.172), (r, -.170)], GOLD, 24))))
    o.append(lay(turned([(0, -.200), (.052, -.205), (.074, -.250), (.088, -.252), (.092, -.244), (.076, -.205), (.080, -.190)], (.24, .15, .16), 16))); o.append(ball((.052, .052, .03), (1.0, .66, .20), (0, 0, -.218), 1)); o[-1].glow += .8
    sx = r + .020; wood = tube([(sx, 0, -.46), (sx, 0, -.1), (sx, 0, .20)], .019, MAPLE0, 7, 'wood', gloss=.2); o.append(wood)
    for y in (-.13, .19): g = np.linspace(0, 2 * pi, 25); dd = np.clip(np.cos(g), 0, 1) ** 14; o += [clean(tube(np.stack([cos(g) * (r + .006 + .036 * dd), sin(g) * (r + .006), g * 0 + y + i], 1), .0085, (.97, .74, .32), 5, caps=False, gloss=.3)) for i in (-.008, .008)]
    for s in (0, 90, 180, 270): o.append(stick(staro(.115, .002, .010), (r * cos(np.radians(s + 45)), r * sin(np.radians(s + 45)), .03), (cos(np.radians(s + 45)), sin(np.radians(s + 45)), 0)))
    for i, c in enumerate(((.16, .62, .68), (1.0, .80, .30))): b = clean(band(line([(sx, .015, -.40), (sx + .03 * (1 - 2 * i), .045, -.44), (sx - .02 + .05 * i, .02 - .05 * i, -.50), (sx + .02 - .05 * i, .05 - .08 * i, -.56)], 7), (0, 1, .2), [.012, .026, .03, .03, .03, .028, .02], V(*c) * .8, V(*c), gloss=.4, n=3)); o.append(b)
    m = join(*o).turn(0, 0, 200); m.glow += .10; m.move(0, 0, .035).scale(.90); return m
def rocket(): return item(rocket_(), 1)
def mirror_():
    cy, r = .47, .185; tor = lambda R0, q, c, n=36, k=7: clean(tube(np.stack([cos(g := np.linspace(0, 2 * pi, n + 1)) * R0, cy + sin(g) * R0 * 1.0, g * 0], 1), q, c, k, caps=False, sharp=89)); o = [brass(tor(r + .030, .036, GOLD)), brass(tor(r + .002, .014, GOLD, 40, 6))]
    for i in range(20):
        a = i / 20 * 2 * pi + pi / 2; 
        if abs(a - 1.5 * pi) > .2: o.append(brass(ball(.021 if i % 2 else .029, GOLD, (cos(a) * (r + .064), cy + sin(a) * (r + .064), 0), 1)))
    gx = np.linspace(0, 2 * pi, 41)[:-1]; c = np.stack([cos(gx), sin(gx)], 1) * r; hue = lambda q: mix(np.zeros((len(q), 3)) + V(.42, .70, .90), V(.88, .97, 1.0), smooth(-.26, .24, q[:, 0] * .5 + q[:, 1])); gl = rings([(c, .012), (c * .62, .018), (c * .3, .021)], [hue(c), hue(c * .62), hue(c * .3)], (.022, hue(np.zeros((1, 2)))[0]), gloss=1.0); gl.glow += .30; o.append(clean(gl).move(0, cy, 0))
    for off, w in ((.035, .034), (-.040, .013)):                                          # two streaks of light over the glass
        t = np.linspace(-1, 1, 9); h = np.sqrt(np.maximum((r * .86) ** 2 - off ** 2, 0)); q = np.stack([t * h, t * 0 + off], 1); e = w * np.sqrt(np.clip(1 - t ** 4, .0, 1)); rt = A([[cos(.95), sin(.95)], [-sin(.95), cos(.95)]]); P = [np.c_[(q + A([0, 1]) * (e * s)[:, None]) @ rt, t * 0 + .0245] for s in (-1, 1)]; g = clean(out_z(sheet(P, (1, 1, 1), gloss=1.0))); g.glow += .62; o.append(g.move(0, cy, 0))
    bk = clean(rings([(c, -.0), (c * .8, .016)], [GOLD * .9, GOLD], (.022, GOLD1), gloss=.9)).turn(0, 180, 0).paint(metal(GOLD, .74)); o.append(bk.move(0, cy, 0)); o.append(paw(.20, .022, V(.93, .33, .30), n=(12, 8), gloss=.7).move(0, 0, .018).turn(0, 180, 0).move(0, cy, 0))
    o.append(brass(turned([(0, -.045), (.030, -.038), (.040, -.012), (.028, .012), (.020, .022), (.030, .040), (.037, .085), (.034, .140), (.024, .175), (.020, .186), (.040, .196), (.040, .208), (.022, .220), (.026, .248), (0, .25)], GOLD, 18)))
    for s in (-1, 1):
        for x0, y0, L, t in ((.012, .222, .125, 25), (.02, .205, .085, -12)): e = np.radians(t); o.append(brass(blade([(s * x0, y0, .0), (s * (x0 + L * .5 * cos(e)), y0 + L * .5 * sin(e) - .012, .020), (s * (x0 + L * cos(e)), y0 + L * sin(e) + .012, .012)], .026, GOLD, GOLD1, up=(0, 0, 1), n=5, leaf=0)))
        o.append(brass(blade([(s * .02, cy + .245, .008), (s * .07, cy + .272, .022), (s * .125, cy + .238, .012)], .026, GOLD, GOLD1, up=(0, 0, 1), n=5, leaf=0)))
    o += [brass(ball((.043, .050, .036), GOLD, (0, cy + .262, 0), 2)), ball((.027, .033, .022), (.96, .26, .26), (0, cy + .262, .024), 2, gloss=1.0), ball((.027, .033, .022), (.96, .26, .26), (0, cy + .262, -.024), 2, gloss=1.0)]; m = join(*o).turn(0, 0, -14); m.glow += .08; return item(stand(m, .74), 1)
def out_z(m):
    f = m.f[0]
    if np.cross(m.v[f[1]] - m.v[f[0]], m.v[f[2]] - m.v[f[0]])[2] < 0: m.f = m.f[:, ::-1]
    return m
VI0, VI1 = V(.36, .13, .56), V(.66, .36, .90)
def fake():
    """the surprise box in the wrong colour: its lid stands open a little, a jack in the box looks out under it (on both sides, so that it is seen from everywhere)"""
    a, r, w = .95, .13, .165; B0, B1, L0 = V(.70, .60, .90), V(.89, .82, .985), .60; paint = lambda v, n: mix(np.broadcast_to(B0, v.shape), B1, smooth(-.05, .45, v[:, 1])); hull = clean(rcube(a, a, a, r, 2, under=1, gloss=.55)); o = []
    def cut(m, y0, y1): m = m.copy(); m.nn = None; m.v[:, 1] = np.clip(m.v[:, 1], y0, y1); return m
    q = roundrect(a, a, r, 4); wall = lambda y0, y1, k=1.0: loft([np.c_[q[:, 0] * k, q[:, 0] * 0 + y, q[:, 1] * k][:, [0, 1, 2]] for y in (y0, y1)], B1, (0, 0), gloss=.55); low = join(cut(hull, 0, L0), clean(wall(L0 - .001, L0))).paint(paint)
    low = clean(loft([np.c_[k_ := inset(q, d), k_[:, 0] * 0 + y][:, [0, 2, 1]] for d, y in ((.10, .0), (.035, .028), (.0, .11), (0, L0), (.018, L0 + .012), (.040, L0), (.045, .42))], [B0 * .9, B0, mix(B0, B1, np.array(.3)), B1, B1, B1 * .8, INK * 1.4], (1, 1), sharp=60, gloss=.55)); lid = clean(loft([np.c_[k_ := inset(q, d) * 1.035, k_[:, 0] * 0 + y][:, [0, 2, 1]] for d, y in ((.045, .13), (.045, .02), (.018, 0), (0, .012), (0, .115), (.030, .195), (.085, .232), (.14, .24))], [INK * 1.6, INK * 2, B1 * .85, B1, B1, B1, B1, B1], (1, 1), sharp=60, gloss=.55)); low.glow += .07; lid.glow += .07; up = [lid]; e = .012
    for ry in (0, 90):
        p = [(x, y, 0) for x, y in ((a / 2 + e, .585), (a / 2 + e, .12), (a / 2 - .015, .035), (a / 2 - .09, -.004), (0, -.004), (-a / 2 + .09, -.004), (-a / 2 + .015, .035), (-a / 2 - e, .12), (-a / 2 - e, .585))]; g = clean(band(p[::-1], (0, 0, 1), w, VI0, VI1, .010, edge=.02, gloss=.40, n=3)); g.glow += .10; o.append(g.turn(0, ry, 0)); h = a / 2 * 1.035 + e; d_ = .004 if ry else 0
        p = [(x, y + d_, 0) for x, y in ((-h, .004), (-h, .115), (-h + .030, .20), (-h + .09, .245), (0, .256), (h - .09, .245), (h - .030, .20), (h, .115), (h, .004))]; g = clean(band(p, (0, 0, 1), w, VI0, VI1, .010, edge=.02, gloss=.40, n=3)); g.glow += .10; up.append(g.turn(0, ry, 0))
    for ry in (0, 90, 180, 270): g = paw(.34, .034, V(.99, .80, .36), n=(10, 7)); g.glow += .2; o.append(g.move(0, .335, a / 2 + .020).turn(0, ry, 0))
    t = .24; B = [bowloop(L, H, .150, n=8, c0=VI0, c1=VI1).turn(0, 0, k).move(.02, t + .055, 0).turn(0, ry, 0) for ry, L, H, k in ((8, .43, .29, 12), (188, .43, .29, 12), (98, .36, .32, 27), (278, .36, .32, 27))] + [turned([(.03, t + .01), (.085, t + .05), (.078, t + .115), (0, t + .135)], VI1, 8, gloss=.4, sharp=80)]
    B = join(*B); B.glow += .10; up = join(*up, B).turn(0, 0, 5).move(.0, L0 + .150, 0)
    g = np.linspace(0, 4 * pi, 41); co = brass(tube(np.stack([cos(g) * .37, .575 + g / (4 * pi) * .18, sin(g) * .37], 1), .020, STEEL, 6, sharp=89), STEEL, .6); o.append(co)
    hd = clean(blob((.27, .185, .440), (1.0, .83, .66), (0, .655, 0), 3, gloss=.35)); hd.glow += .14; o.append(hd)
    for s in (-1, 1):
        sd = lambda x, y, k=1.0: (x, y, s * .440 * k * np.sqrt(max(.02, 1 - (x / .27) ** 2 - ((y - .655) / .185) ** 2)))
        for x in (-.088, .088): p = sd(x, .690); q_ = ball((.052, .060, .030), (1, 1, .97), p, 2, gloss=.8); q_.glow += .25; o.append(q_); o.append(ball((.026, .032, .016), INK, (p[0] - x * .12, p[1] - .006, p[2] + s * .025), 1, gloss=1.0)); o.append(dot(.009, (1, 1, 1), (p[0] - x * .12 + .008, p[1] + .008, p[2] + s * .042), (0, 0, s), 6)); p = sd(x * 1.95, .640); o.append(ball((.032, .022, .014), (1.0, .55, .50), p, 1))
        p = sd(0, .655); q_ = ball(.036, (.96, .22, .20), (p[0], p[1], p[2] + s * .012), 2, gloss=1.0); q_.glow += .12; o.append(q_)
        for x in (-.27, .27):
            for k in (-1, 0, 1): o.append(ball((.024, .040, .034), IVORY, (x + k * .043, L0 + .004 - abs(k) * .004, s * (a / 2 - .004)), 1, gloss=.2))
    return item(join(low, *o, up), 1)
def cloud():
    B = [(0, .30, 0, .200, 2), (.205, .255, .01, .150, 2), (-.205, .260, .02, .155, 2), (.095, .400, .02, .150, 2), (-.105, .385, -.02, .140, 2), (.335, .215, 0, .100, 1), (-.340, .220, 0, .098, 1), (.12, .24, -.12, .125, 1), (-.12, .24, -.12, .125, 1), (.10, .245, .125, .130, 2), (-.13, .235, .12, .125, 2)]; f = heap(B, gloss=.12); f.v[:, 1] = np.maximum(f.v[:, 1], .165 + (f.v[:, 1] - .165) * .22); f.nn = None; f.solid(); f = f.paint(lambda v, n: mix(mix(np.broadcast_to(V(.20, .23, .33), v.shape), V(.40, .45, .57), smooth(.12, .32, v[:, 1] + .08 * n[:, 1])), V(.66, .71, .81), smooth(.30, .54, v[:, 1] + .10 * n[:, 1]))); f.leaf += .25; f.glow += .06; o = [f]
    pr = [(0, -.050), (.022, -.045), (.036, -.028), (.038, -.008), (.028, .020), (.013, .050), (0, .078)]
    for x, y, z, k in ((-.24, .060, .03, 1.0), (-.08, .015, .06, 1.15), (.09, .070, .00, .95), (.25, .030, .04, 1.05), (.02, .070, -.12, .8), (-.16, .065, -.10, .75)): d = turned(pr, (.3, .7, 1.0), 12, sharp=85, gloss=1.0).paint(lambda v, n: mix(np.broadcast_to(V(.16, .52, .95), v.shape), V(.66, .92, 1.0), smooth(-.5, .7, n[:, 1] + .4 * n[:, 2]))); d.glow += .26; o.append(d.scale(k).move(x, y, z))
    m = join(*o); m.scale(.90 / np.ptp(m.v[:, 0])); m.v[:, 1] -= m.v[:, 1].min(); return item(m)
P0, P1 = V(.24, .52, .08), V(.60, .86, .24)
def pea_(r, n=2): m = clean(blob(r, P1, (0, 0, 0), n, gloss=1.0, sharp=89)).paint(shade2(V(.28, .58, .10), V(.68, .92, .32), -.8, .8)); m.glow += .10; return m
def pea():
    m = pea_(.28, 3); s = clean(pipe([(0, .262, 0), (.002, .285, 0), (.014, .302, .0)], [.040, .020, .016], 7, 4, P0, P1, gloss=.4)); return item(join(m, s))
def peas():
    """an open pod along X, a little bent, five peas in it; looks to +Z"""
    L = .43; n = 17; t = np.linspace(-1, 1, n); w = .118 * np.clip(1 - np.abs(t) ** 2.6, 0, 1) ** .62 + .003; yc = .115 * t * t; mid = np.stack([t * L, yc, t * 0], 1); o = []; j = np.linspace(-1, 1, 9)
    ang = pi / 2 * 1.10 * j; back = np.stack([mid[:, 0][:, None] + 0 * ang, mid[:, 1][:, None] + sin(ang) * w[:, None] * 1.12, -cos(ang) * w[:, None] * .95], -1); cc = mix(np.zeros((n, 9, 3)) + P0 * V(1, .95, .9), V(.50, .78, .18), np.abs(j)[None] ** 1.5 * np.ones((n, 1))); o.append(clean(sheet(back, cc, gloss=.6, leaf=.15))); inn = back * 1.0; inn[..., 2] += .016; inn[..., 1] = mid[:, 1][:, None] + (back[..., 1] - mid[:, 1][:, None]) * .93; o.append(clean(sheet(inn, mix(cc, V(.80, .93, .48), np.array(.75)), flip=True, gloss=.2, leaf=.2)))
    for s in (0, -1): e = back[:, s]; o.append(clean(tube(e, np.maximum(.013 * np.clip(w / .1, .3, 1), .004), V(.66, .88, .32), 5, caps=False, gloss=.6)))
    for i, x in enumerate((-.62, -.325, 0, .325, .62)): r = (.078, .094, .102, .094, .078)[i]; q = pea_(r, 2); o.append(q.move(x * L, .115 * x * x, .012))
    o.append(clean(pipe([(L * .97, .110, 0), (L * 1.10, .150, 0), (L * 1.22, .215, .01)], [.020, .015, .019], 7, 5, P0, V(.58, .76, .30), gloss=.3)))
    for a in range(5): b = a / 5 * 2 * pi; e = A([-.75, sin(b) * .8 - .3, cos(b) * .8]); o.append(blade([(L * .985, .112, 0), A([L * .985, .112, 0]) + e * .055 + A([0, sin(b) * .02, cos(b) * .02]), A([L * .985, .112, 0]) + e * .115], .022, P0, P1, up=(0, sin(b), cos(b)), n=4, leaf=.3))
    o.append(clean(pipe([(-L * .97, .108, 0), (-L * 1.08, .148, 0)], [.010, .003], 5, 3, P1))); m = join(*o).turn(-14, 0, 20); m.glow += .08; m.scale(.72 / np.ptp(m.v[:, 0])); return item(stand(m), 1)
def frisbee():
    CO, CY = V(.98, .34, .26), V(.10, .68, .72); mt = [(0, .062, IVORY), (.115, .062, IVORY), (.120, .056, CO), (.205, .052, CO), (.212, .056, CY), (.222, .056, CY), (.228, .050, CO), (.290, .043, CO), (.296, .046, CY), (.340, .034, CY), (.375, .010, CY), (.394, -.022, CY), (.400, -.050, CY), (.390, -.060, CY * .9), (.378, -.050, CY * .8), (.366, -.012, CY * .7), (.325, .012, CY * .65), (.21, .032, CO * .7), (0, .040, CO * .7)][::-1]; n = 44; m = lathe([(r, y) for r, y, _ in mt], n=n, sharp=40, gloss=.7); m.c = np.repeat(A([c for *_, c in mt]), n + 1, 0).astype(F); m = clean(m); pw = paw(.165, .012, CO, n=(12, 8), gloss=.6, sink=.2).turn(-90, 0, 0).turn(0, 180, 0).move(0, .0615, 0); m = join(m, pw); m.glow += .14; return item(m)
def pawcoin():
    R_ = .40; n = 48; o = ringsec(1, n); G2 = V(1.0, .74, .26); f = clean(rings([(o * (R_ - .012), .0), (o * (R_ - .012), .058), (o * (R_ - .026), .074), (o * (R_ - .062), .074), (o * (R_ - .078), .052), (o * .15, .056)], [GOLD, GOLD, G2, G2, GOLD * V(.86, .80, .7), G2], (.057, G2), gloss=1.0, sharp=35)); f = join(f, paw(.50, .040, V(1.0, .80, .34), n=(18, 12), gloss=1.0, sink=.1).move(0, .005, .054)); f = f.paint(lambda v, nn: np.clip(mix(np.broadcast_to(V(.80, .42, .08), v.shape), V(1.0, .86, .46), smooth(-.75, .9, nn[:, 1] * .9 + (v[:, 1] + .2 * v[:, 0]) * 1.1 + .15)), 0, 1)); o2 = [both(f)]
    k = 88; a = np.arange(k + 1) / k * 2 * pi; r = R_ - .008 * (np.arange(k + 1) % 2); rim = clean(sheet([np.stack([cos(a) * r, sin(a) * r, a * 0 + z], 1) for z in (-.056, .056)], GOLD, gloss=1.0, sharp=20)); rim = out(rim).paint(metal(GOLD, .70)); o2.append(rim); dots = ringsec(R_ - .098, 24); o2 += [brass(ball((.0105, .0105, .008), GOLD, (x, y, s * .052), 0)) for x, y in dots for s in (-1, 1)]; m = join(*o2); m.glow += .20; q = np.hypot(m.v[:, 0], m.v[:, 1]); m.c *= (1 - .30 * ((q > R_ - .085) & (q < R_ - .070) & (np.abs(m.v[:, 2]) < .054)))[:, None]; return item(stand(m, .80), 0, noao=True)
# ---------- snacks
def grapes():
    q = R(5); B = []; rows = [(.40, 0, 1, .0), (.375, .105, 6, .2), (.300, .135, 7, .5), (.225, .108, 6, .1), (.150, .072, 4, .4), (.080, .034, 2, .9), (.025, 0, 1, 0)]
    for y, r, k, ph in rows:
        for i in range(k): a = i / k * 2 * pi + ph; B.append((cos(a) * r + q.normal() * .004, y + q.normal() * .010, sin(a) * r * .92, .064 + q.uniform(-.003, .004), 2 if sin(a) > -.35 else 1))
    m = heap(B, gloss=1.0, sharp=89); T = cKD(A([b[:3] for b in B])); i = T.query(m.v)[1]; tone = q.uniform(size=len(B))[i]; c = mix(np.zeros((len(m.v), 3)) + V(.40, .10, .52), V(.62, .18, .50), tone); m.solid(); m.c = np.clip(c * (.72 + .55 * smooth(-.6, .9, m.nn[:, 1]))[:, None] + V(.02, .03, .09) * smooth(.2, 1, m.nn[:, 1])[:, None], 0, 1).astype(F); m.glow += .08; o = [m, clean(pipe([(0, .40, 0), (.004, .485, 0), (.028, .545, .0), (.085, .570, 0)], [.014, .015, .015, .020], 7, 6, (.44, .50, .18), (.52, .38, .22), gloss=.2))]
    out5 = [(0, 0), (.30, -.10), (.50, .12), (.36, .30), (.62, .52), (.34, .62), (.20, .74), (0, 1.0), (-.20, .74), (-.34, .62), (-.62, .52), (-.36, .30), (-.50, .12), (-.30, -.10)]                             # vine leaves with five points
    for at, tn, sz in (((.01, .47, .03), (28, -22, 58), .235), ((-.0, .47, -.01), (-20, 14, -64), .215)): e = smoothline(A(out5, float), 28); e = np.concatenate([e, e[:1]]); P = np.stack([np.zeros((len(e), 2)) + A([0, .34]), A([0, .34]) + (e - A([0, .34])) * .55, e]); z = np.stack([e[:, 0] * 0, e[:, 0] * 0 + .05, -.05 - .06 * (np.linalg.norm(e - A([0, .34]), axis=1))]); C = np.stack([np.zeros((len(e), 3)) + A(c) for c in ((.60, .80, .32), (.26, .54, .14), (.40, .68, .20))]); o.append(clean(out_z(sheet(np.concatenate([P, z[..., None]], -1), C, leaf=.8, gloss=.25, sharp=50))).scale(sz).turn(*tn).move(*at))
    return snack(join(*o).turn(0, 0, 6), .62)
def corn():
    q = R(3); rad = lambda y: np.interp(y, [.05, .12, .22, .34, .44, .52, .565], [.070, .095, .113, .104, .082, .050, .010]); core = turned([(rad(y) - .010, y) for y in (.05, .12, .22, .34, .44, .52)] + [(0, .565)], (.86, .56, .10), 14, sharp=85); o = [core]; K = 13; ys = np.cumsum(np.interp(np.arange(15), [0, 9, 14], [.040, .037, .026])) + .055
    for j, y in enumerate(ys):
        r = rad(y); s = min(1, r * 2 * pi / K / .050) ** .8
        if y > .555: break
        if y < .15: continue
        for i in range(K):
            a = i / K * 2 * pi + (j % 2) * .06; n = A([cos(a), .25 * smooth(.3, .55, y) * 3, sin(a)]); g = dot(1, (1.0, .80 - .06 * q.uniform(), .20 + .12 * q.uniform()), (0, 0, 0), (0, 0, 1), 6, .75, .55); g.c[-1] = np.minimum(g.c[-1] * V(1, 1.10, 1.35), 1); g.c[:-1] *= V(.94, .86, .7); g.v = g.v * V(.0275 * s, .0215, .030); T = S.frame(unit(n)); g.v = (g.v @ T.T + A([cos(a) * (r - .008), y, sin(a) * (r - .008)])).astype(F); g.nn = (g.nn @ T.T).astype(F); o.append(g)
    H0, H1 = (.30, .54, .14), (.70, .84, .38)
    for i, (az, op, L) in enumerate(((95, .55, .40), (215, .75, .44), (335, .65, .46), (155, .25, .36), (275, .22, .34), (35, .20, .30))): a = np.radians(az); e = A([cos(a), 0, sin(a)]); up = A([0, 1, 0]); b = blade([e * .035 + up * .005, e * .120 + up * L * .34, e * (.135 + .10 * op) + up * L * .72, e * (.14 + .30 * op) + up * L * (1.0 - .18 * op)], .098, H0, H1, up=-e, n=8, fold=-.42, gloss=.2, leaf=.6, prof=lambda t: np.interp(t, [0, .15, .4, .7, 1], [.35, .8, 1, .62, .02])); o.append(b)
    o.append(clean(pipe([(0, .02, 0), (0, -.035, 0), (.012, -.080, 0)], [.040, .030, .034], 8, 4, (.50, .68, .26), (.74, .80, .46)))); return snack(join(*o).turn(0, 0, -18), .62)
def strawberry():
    pr = line([(0, .0), (.045, .010), (.110, .075), (.175, .185), (.212, .300), (.198, .385), (.130, .430), (.05, .425), (0, .41)], 13); pr[0, 0] = pr[-1, 0] = 0; m = lathe(np.maximum(pr, 0), n=22, sharp=85, gloss=.85); m.warp(lambda v: v * np.stack([1 + .05 * cos(2 * np.arctan2(v[:, 2], v[:, 0])), v[:, 0] * 0 + 1, 1 - .05 * cos(2 * np.arctan2(v[:, 2], v[:, 0]))], 1)); m = clean(m).paint(lambda v, n: mix(mix(np.broadcast_to(V(.74, .03, .07), v.shape), V(.96, .13, .13), smooth(-.5, .5, n[:, 1] + .5)), V(1.0, .52, .38), smooth(.37, .43, v[:, 1]) * .7)); o = [m]; T = cKD(m.v)
    for j, y in enumerate((.045, .095, .150, .205, .262, .320, .372)):
        k = (4, 8, 11, 13, 14, 14, 13)[j]
        for i in range(k): a = (i + .5 * (j % 2)) / k * 2 * pi; r = np.interp(y, pr[:9, 1], pr[:9, 0]); p = A([cos(a) * r * 1.0, y, sin(a) * r]); c = m.v[T.query(p, 3)[1]].mean(0); nn = m.nn[T.query(p)[1]]; g = dot(1, (1.0, .84, .38), (0, 0, 0), (0, 0, 1), 5, .7, .5); g.v = g.v * V(.0075, .0125, .010); f = S.frame(nn); k2 = 1 + .05 * cos(2 * a), 1 - .05 * cos(2 * a); g.v = (g.v @ f.T + p * A([k2[0], 1, k2[1]]) + nn * .001).astype(F); g.nn = (g.nn @ f.T).astype(F); g.glow += .1; o.append(g)
    for i in range(9): a = i / 9 * 2 * pi; e = A([cos(a), 0, sin(a)]); k = 1 + .15 * (i % 2); o.append(blade([A([0, .428, 0]) + e * .01, A([0, .458, 0]) + e * .085 * k, A([0, .432, 0]) + e * .165 * k, A([0, .400 + .03 * (i % 2), 0]) + e * .225 * k], .048, (.20, .46, .11), (.50, .76, .24), n=6, fold=.25, gloss=.2, leaf=.6))
    o.append(clean(pipe([(0, .42, 0), (.004, .49, 0), (.03, .545, 0), (.075, .575, .0)], [.022, .014, .014, .018], 7, 5, (.36, .60, .16), (.56, .74, .28), gloss=.2))); return snack(join(*o).turn(0, 0, -14), .61)
def cane():
    """panda: two fresh green bamboo canes, cut off, with leaves"""
    q = R(2); o = []
    def culm(L, r, nodes, c0, c1):
        pr = [(0, .004), (r * .60, .004), (r * .66, -.012), (r, -.012), (r * 1.0, .02)]
        for y in nodes: pr += [(r * .97, y - .028), (r * 1.13, y - .010), (r * 1.02, y), (r * 1.15, y + .011), (r * .98, y + .030)]
        pr += [(r, L - .02), (r * .985, L), (r * .66, L), (r * .60, L - .018), (0, L - .018)]; y_ = A([p[1] for p in pr]); m = lathe(pr, n=14, sharp=40, gloss=.6); g = np.zeros(len(pr)); 
        def col(v, n): d = np.min(np.abs(v[:, 1][:, None] - A(nodes)[None]), 1); c = mix(np.broadcast_to(V(*c0), v.shape), V(*c1), smooth(-.6, .7, n[:, 1] * .4 + n[:, 0] * .3 + n[:, 2] * .4)); c = mix(c, V(.90, .92, .66), (1 - smooth(.004, .02, d)) * .75); cut = (np.abs(n[:, 1]) > .8) & (np.minimum(np.abs(v[:, 1] + .006), np.abs(v[:, 1] - L + .01)) < .02); return np.where(cut[:, None], np.where((np.hypot(v[:, 0], v[:, 2]) < r * .63)[:, None], V(.72, .72, .42), V(.97, .95, .76)), c)
        return clean(m.paint(col))
    def tuft(at, d, sz, k, seed):
        for i in range(k): e = unit(A(d) + q.normal(size=3) * .10 + A([(i - (k - 1) / 2) * .62, -.18 * abs(i - (k - 1) / 2), .22 * (-1) ** i])); L = sz * (1 - .10 * abs(i - (k - 1) / 2)); o.append(blade([at, A(at) + e * L * .4 + A([0, .015, 0]), A(at) + e * L * .8, A(at) + e * L * 1.08 - A([0, .055, 0])], .030, (.16, .44, .10), (.46, .76, .22), up=(0, .4, 1), n=6, prof=slim, fold=.3, seed=seed + i, gloss=.3))
    o.append(culm(.60, .066, (.17, .40), (.22, .50, .12), (.58, .82, .28)).turn(0, 0, -17).move(-.045, .0, 0)); o.append(culm(.47, .054, (.14, .33), (.30, .54, .12), (.70, .86, .34)).turn(0, 0, 23).move(.105, .012, .085))
    tw = clean(tube(line([(.075, .385, .02), (.135, .440, .03), (.175, .500, .03)], 4), [.011, .009, .008, .007], (.44, .66, .22), 5, caps=False)); o.append(tw); tuft((.172, .495, .03), (.55, .55, .15), .26, 3, 1); tuft((-.125, .335, .12), (-.85, .45, .15), .24, 3, 5); o.append(clean(tube([(-.03, .315, .125), (-.085, .325, .125), (-.137, .336, .12)], [.014, .012, .010], (.44, .66, .22), 5, caps=False)))
    return snack(join(*o), .62)
def clam():
    """an open shell with a pearl; hinge at the back, opens to +Z"""
    nu, nv, R_ = 37, 7, .30; a = np.linspace(-1.22, 1.22, nu); v = np.linspace(0, 1, nv) ** .85; rib = cos(a / 1.22 * pi * 9); A_, V_ = np.meshgrid(a, v)
    def half(D, t, k): rr = R_ * (1 + .05 * cos(A_ * .9) + .030 * rib[None] * V_ ** 2) * V_ * k; h = D * sin(pi * np.clip(V_, 0, 1) ** .62) ** .75 * (1 - .30 * (np.abs(A_) / 1.22) ** 2) + .008 * rib[None] * V_ * (1 - .3 * V_) + t; return np.stack([sin(A_) * rr * 1.08, h, cos(A_) * rr], -1)
    def shell(c0, c1, c2):
        g = .5 + .5 * sin(V_ * 26 + .4 * rib[None]); oc = mix(mix(np.zeros((nv, nu, 3)) + V(*c0), V(*c1), V_ ** 1.2), V(*c2), g * .35 * V_) * (.90 + .10 * rib[None])[..., None]; ic = mix(np.zeros((nv, nu, 3)) + V(.98, .78, .84), V(1.0, .97, .93), V_ ** 1.5); O, I = half(.165, 0, 1), half(.150, -.012, .965); s = [clean(sheet(O, oc, flip=True, gloss=.65, sharp=80)), clean(sheet(I, ic, gloss=.9, sharp=80)), clean(sheet(np.stack([O[-1], I[-1]]), np.stack([oc[-1] * 1.04, ic[-1]]), flip=True, gloss=.6))]
        for i in (1, 2):
            f = s[i - 1].f; 
        return join(*s)
    top = shell((.98, .56, .46), (1.0, .74, .56), (1.0, .92, .80)); bot = top.copy().turn(180, 0, 0).scale(1, 1, -1); bot.solid(); o = [bot, top.turn(-52, 0, 0).move(0, .035, .0)]
    p = clean(blob(.098, (1, 1, 1), (0, .010, .165), 3, gloss=1.0)).paint(lambda v, n: mix(mix(np.broadcast_to(V(.86, .78, .90), v.shape), V(1.0, .97, .93), smooth(-.6, .5, n[:, 1] + .3 * n[:, 2])), V(.90, .97, 1.0), smooth(.4, .9, n[:, 0]) * .6)); p.glow += .30; o.append(p); o.append(ball((.215, .035, .115), (1.0, .66, .66), (0, -.055, .165), 2, gloss=.7)); o.append(clean(pipe([(-.085, .012, -.012), (0, .030, -.022), (.085, .012, -.012)], [.014, .020, .014], 7, 5, (.98, .66, .52), gloss=.5)))
    return snack(join(*o).turn(14, 0, 0), .54)
def prawn():
    K = [(.215, .470, 0), (.110, .540, 0), (-.030, .535, 0), (-.150, .450, 0), (-.195, .310, 0), (-.150, .175, 0), (-.045, .105, 0), (.055, .110, 0)]; c = line(K, 60); t0 = np.linspace(0, 1, 60); at = lambda t: np.stack([np.interp(t, t0, c[:, i]) for i in range(3)], -1); ts, rs, cs = [], [], []; O0, O1, CR = V(.93, .36, .20), V(1.0, .56, .36), V(1.0, .82, .68); base = lambda t: np.interp(t, [0, .06, .16, .32, .40, .7, .9, 1], [.012, .044, .076, .096, .098, .080, .052, .040])
    for t in (0, .03, .08, .15, .23, .31, .36): ts.append(t); rs.append(base(t)); cs.append(mix(O1, O0, np.array(smooth(.05, .30, t))))
    e = np.linspace(.37, .97, 7)
    for i in range(6):
        for u, k, cc in ((.0, .90, O0 * .84), (.22, 1.06, O0), (.60, 1.04, O1), (.98, .99, CR)): t = e[i] + (e[i + 1] - e[i]) * u; ts.append(t); rs.append(base(t) * k); cs.append(cc)
    p = at(A(ts)); n = 14; b = np.arange(n) / n * 2 * pi; T = np.gradient(c, axis=0); T = unit(np.stack([np.interp(ts, t0, T[:, i]) for i in range(3)], -1)); X = np.cross(np.zeros_like(p) + A([0, 0, 1.0]), T); r = A(rs)[:, None, None]; P = p[:, None] + X[:, None] * (cos(b) * 1.08)[None, :, None] * r + A([0, 0, 1.0]) * (sin(b) * .92)[None, :, None] * r; belly = np.clip(cos(b), -1, 1); bl = smooth(.25, .95, belly)[None, :, None]; C = mix(np.repeat(A(cs)[:, None], n, 1), CR * 1.02, bl[..., 0] * np.ones((len(ts), 1)) * .75); o = [clean(loft(P, C, sharp=60, gloss=.7))]; IN = X
    for i in range(5): t = .42 + i * .095; q = at(t); d = A([np.interp(t, ts, X[:, k]) for k in range(3)]); sgn = 1; [o.append(clean(pipe([q + d * base(t) * .85 + A([0, 0, s * .03]), q + d * (base(t) + .040) + A([.012, .0, s * .045]), q + d * (base(t) + .070) + A([.03, .012, s * .035])], [.017, .013, .006], 5, 4, CR, O1, gloss=.4))) for s in (-1, 1)]
    for i in range(3): t = .17 + i * .07; q = at(t); d = A([np.interp(t, ts, X[:, k]) for k in range(3)]); [o.append(clean(pipe([q + d * base(t) * .8 + A([0, 0, s * .035]), q + d * (base(t) + .06) + A([.045, 0, s * .055]), q + d * (base(t) + .085) + A([.105, -.01, s * .04])], [.011, .009, .005], 5, 4, O1, O0, gloss=.4))) for s in (-1, 1)]
    for k, L in ((-62, .13), (-22, .165), (18, .165), (56, .13)): g = np.radians(k + 8); d = A([cos(g), sin(g), 0]); o.append(blade([(.050, .110, 0), A([.050, .110, .012 * (-1) ** (k > 0)]) + d * L * .5, A([.050, .110, .0]) + d * L], .040, O1, O0 * .92, up=(0, 0, 1), n=6, leaf=.2, fold=.18, gloss=.5, prof=lambda t: np.interp(t, [0, .25, .7, .92, 1], [.30, .7, 1, .6, .05])))
    o.append(clean(pipe([(.17, .515, 0), (.24, .512, 0), (.315, .540, 0)], [.024, .014, .002], 6, 4, O1, O0, gloss=.5)))
    for s in (-1, 1): o += [ball(.026, INK, (.178, .497, s * .058), 2, gloss=1.0), dot(.009, (1, 1, 1), (.184, .507, s * .083), (.2, .4, s), 6), clean(pipe([(.215, .470, s * .018), (.31, .470, s * .05), (.36, .37, s * .075), (.325, .24, s * .08)], [.008, .006, .005, .003], 4, 10, O0, O1, gloss=.3))]
    return snack(join(*o), .60)
def oak(L, c0, c1):
    """an oak leaf along +Y, round lobes"""
    n = 31; t = np.linspace(0, 1, n); w = L * .38 * np.interp(t, [0, .12, .55, .8, 1], [.10, .35, 1.0, .85, .05]) * (.80 + .20 * cos(t * 2 * pi * 3.0 + pi)); k = [mix(np.zeros((n, 3)) + V(*c0), V(*c1), t) * q for q in (1.0, 1.18, .92)]; P = [np.stack([w * s, t * L + np.abs(s) * L * .04, .05 * L * np.abs(s) - .25 * L * (t - .3) ** 2 * (t > .3)], 1) for s in (-1, 0, 1)]; return clean(out_z(sheet(P, np.clip(np.stack(k), 0, 1), leaf=.7, gloss=.15, sharp=80)))
def acorn(n=20, rows=6, leaf=True, seed=1):
    """point down on y = 0: .3 in radius, .8 high"""
    pr = line([(0, 0), (.022, .012), (.060, .038), (.140, .090), (.215, .190), (.250, .320), (.245, .440), (.215, .52)], 12); pr[0, 0] = 0; N0, N1 = V(.62, .30, .10), V(.92, .60, .26); m = lathe(np.maximum(pr, 0), n=n, sharp=85, gloss=.85); m = clean(m).paint(lambda v, nn: mix(mix(np.broadcast_to(N0, v.shape), N1, smooth(.05, .45, v[:, 1]) * .55 + .45 * vnoise(np.stack([cos(a_ := np.arctan2(v[:, 2], v[:, 0])) * 7, v[:, 1] * 1.5, sin(a_) * 7], 1))), V(.40, .20, .08), 1 - smooth(.01, .05, v[:, 1]))); o = [m]; C0, C1 = V(.36, .22, .11), V(.66, .46, .24)
    cp = [(.225, .455), (.285, .445), (.300, .480), (.285, .560), (.230, .650), (.140, .710), (0, .735)]; cap = turned([(.0, .50)] + cp, C0, n, sharp=80); o.append(cap); B, D, U, L, W = [], [], [], [], []; pt = lambda u: A([np.interp(u, [0, .15, .4, .7, 1], [.035, .150, .232, .288, .300]), np.interp(u, [0, .15, .4, .7, 1], [.733, .708, .650, .560, .475])])
    for j in range(rows):
        u = j / (rows - 1) * .82; q = pt(u); q2 = pt(min(1, u + .12)); k = int(6 + (n * .95 - 6) * u ** .75); l = .100 * 6 / rows + .015
        for i in range(k): a = (i + .5 * (j % 2)) / k * 2 * pi; e = A([cos(a), 0, sin(a)]); d = e * (q2[0] - q[0]) + A([0, q2[1] - q[1], 0]); d = unit(d); nn = e * -d[1] + A([0, np.hypot(d[0], d[2]), 0]); B.append(e * q[0] + A([0, q[1], 0]) - nn * .004); D.append(d + nn * .05); U.append(nn); L.append(l); W.append(max(.022, pi * (q[0] * .4 + q2[0] * .6 + .02) / k * 1.12))
    for b, d, nn, l, w in zip(B, D, U, L, W):                                               # round scales that lie over each other
        d = unit(d - nn * (d @ nn) + nn * .16); x = np.cross(d, nn); nn = np.cross(x, d); g = dot(1, C0, (0, 0, 0), (0, 0, 1), 7, .2, .5); T = np.stack([x, d, nn], 1); h = smooth(-.4, 1, g.v[:, 1]); g.c = np.clip(mix(np.zeros((len(g.v), 3)) + C0 * .78, C1, h) * R(int(abs(b[0]) * 9999) + seed).uniform(.92, 1.08), 0, 1).astype(F); g.v = (g.v * V(w * 1.12, l * .62, .030) @ T.T + b + d * l * .45).astype(F); g.nn = unit(g.nn @ T.T).astype(F); o.append(g)
    o.append(clean(pipe([(0, .72, 0), (.004, .775, 0), (.026, .825, .0)], [.032, .024, .030], 8, 4, C0 * 1.1, C1, gloss=.1)))
    return join(*o)
def deer(): m = join(acorn(18, 6).turn(0, 0, -20), oak(.40, (.24, .48, .12), (.62, .72, .22)).turn(0, 0, 66).turn(0, -14, 0).move(.262, .755, -.01), oak(.32, (.66, .44, .10), (.95, .62, .18)).turn(0, 0, -34).turn(0, 12, 0).move(.262, .755, -.02)); return snack(m, .62)
def dropnut():
    m = acorn(30, 9, seed=4); m.scale(.75 / .30); m.v[:, 1] = m.v[:, 1] * .86; m.nn = None; return dict(mesh=m.turn(0, 0, 4), meta=dict(two=1))
def steak():
    a = np.arange(48) / 48 * 2 * pi; r = .245 * (1 + .10 * cos(a - 1.0) + .10 * cos(2 * a - 1.2) + .035 * cos(3 * a + .6)); o0 = np.stack([cos(a) * r * 1.12, sin(a) * r], 1); FAT0, FAT1, M0, M1 = V(.93, .76, .54), V(1.0, .93, .80), V(.66, .12, .11), V(.88, .28, .22); f = clean(rings([(o0, 0), (inset(o0, .008), .040), (inset(o0, .026), .062), (inset(o0, .044), .066), (inset(o0, .050), .064), (inset(o0, .095), .074), (inset(o0, .15), .080)], [FAT0, FAT0, FAT1, FAT1, M0, M0 * .4 + M1 * .6, M1], (.083, M1), gloss=.75, sharp=60)); o = [f]
    for p, w in (([(-.115, .085), (-.03, .110), (.05, .085), (.11, .105)], .012), ([(-.02, .105), (.0, .04), (-.04, -.02)], .010), ([(.09, .02), (.03, -.02), (.02, -.09), (.06, -.13)], .011), ([(-.13, .01), (-.09, -.04), (-.10, -.10)], .010), ([(.115, -.03), (.15, .02), (.14, .07)], .009)):
        q = line([(x, y, 0) for x, y in p], 8); D = np.min(np.linalg.norm(q[:, None, :2] - o0[None], axis=2), 1); q[:, 2] = np.interp(D, [.05, .095, .15, .25], [.0655, .0755, .0815, .084]); T = unit(np.gradient(q, axis=0)); N = np.cross([0, 0, 1.0], T); ww = w * .8 * sin(np.linspace(.12, pi - .12, 8))[:, None] ** .6; o.append(clean(out_z(sheet([q - N * ww, q + A([0, 0, .0035]), q + N * ww], FAT1, gloss=.6))))
    m = join(*o); bk = m.copy(); bk.v = bk.v * V(1, 1, -1); bk.nn = bk.nn * V(1, 1, -1); bk.f = bk.f[:, ::-1]; m = join(m, bk); BN0, BN1 = V(.86, .76, .60), V(.99, .96, .88); bone = clean(sdf(model(S.cone((-.10, .40, 0), (-.40, .17, 0), .056, .050), (S.ell((-.440, .185, 0), (.066, .066, .060)), .04), (S.ell((-.385, .108, 0), (.066, .066, .060)), .04)), 380, .015, color=lambda v, n: mix(np.broadcast_to(BN0, v.shape), BN1, smooth(-.7, .5, n[:, 1] + .4 * np.abs(n[:, 2]))), gloss=.4)).move(0, -.5, 0); g = np.linspace(0, 2 * pi, 13)
    return snack(join(m, bone).turn(0, 0, 4), .60)
def melon():
    """a slice of watermelon for the crocodile, the rind below, seeds on both faces"""
    h = .062; F1, F2, PK, WH, G1, G0 = V(.98, .24, .22), V(.90, .13, .15), V(.99, .62, .52), V(.96, .97, .80), V(.50, .76, .30), V(.05, .30, .12); a = np.linspace(-37, 37, 29); a = np.radians(a); row = [(.012, h, F1), (.10, h, F1), (.20, h, F1), (.30, h, F2), (.375, h, F2), (.392, h, PK), (.405, h, WH), (.425, h, WH), (.436, h, G1), (.452, h * .98, G1), (.466, h * .72, G0), (.474, h * .3, G0)]
    row = row + [(r, -z, c) for r, z, c in row[::-1]]; P = np.stack([np.stack([sin(a) * r, -cos(a) * r, a * 0 + z], 1) for r, z, c in row]); st = .5 + .5 * np.sign(sin(a * 25 + .6)); C = np.stack([np.zeros((len(a), 3)) + c if np.abs(c - G0).max() > .01 else np.zeros((len(a), 3)) + G0 * (1 - .0 * st[:, None]) + (V(.22, .54, .20) - G0) * st[:, None] for r, z, c in row]); m = out(clean(sheet(P, C, sharp=50, gloss=.62))); o = [m]
    for i in (0, -1): n = len(row) // 2; Q = np.stack([P[:n, i], P[n:, i][::-1]], 1); s = sheet(Q, np.stack([np.stack([c, c]) for r, z, c in row[:n]]), gloss=.5); s = clean(s); f = s.f[0]; nn = np.cross(s.v[f[1]] - s.v[f[0]], s.v[f[2]] - s.v[f[0]]); s.f = s.f if nn[0] * (-1 if i == 0 else 1) > 0 else s.f[:, ::-1]; s.nn = None; o.append(s)
    for r, d in ((.16, (0,)), (.235, (-15, 15)), (.30, (-27, 0, 27)), (.345, (-13, 13))):
        for q in d:
            for z in (-1, 1): b = np.radians(q); g = ball(.021, (.10, .05, .045), (0, 0, 0), 1, gloss=.95); g.v = g.v * V(.72, 1.25, .5).astype(F); o.append(g.turn(0, 0, q).move(sin(b) * r, -cos(b) * r, z * h))
    return snack(join(*o).move(0, .24, 0).turn(0, 0, 10), .60)
# ---------- toys on the road
def bulbs(P, r=.045): o = []; [o.append(ball(r, (1.0, .84, .46), p, 1, gloss=.8)) for p in P]; m = join(*o); m.glow = m.glow * 0 + F(.75); return m
def tramp():
    n = 48; N = n + 1; a = np.arange(N) / n * 2 * pi; RD, WH = V(.92, .20, .17), IVORY; o = []; pro = [(1.235, .250), (1.250, .300), (1.225, .352), (1.150, .380), (1.060, .376), (.985, .350), (.955, .310), (.960, .280)]
    for i in range(24):                                                                   # the cloth ring and its skirt, stripe by stripe
        s = np.linspace(i, i + 1, 4) / 24 * 2 * pi; c = RD if i % 2 else WH; P = [np.stack([cos(s) * r, s * 0 + y, sin(s) * r], 1) for r, y in pro]; g = sheet(P, c, 'cloth', 3.0, gloss=.22, sharp=80, flip=False); g.nn = None; o.append(g); u = np.linspace(0, 1, 4); sc = .050 * sin(u * pi) ** .7; fl = .012 * sin(u * pi); o.append(sheet([np.stack([cos(s) * (1.232 + k * (.016 + fl)), .262 - k * (.150 + sc), sin(s) * (1.232 + k * (.016 + fl))], 1) for k in (1, .5, 0)], np.stack([np.zeros((4, 3)) + c * q for q in (.90, .95, 1.0)]), 'cloth', 3.0, gloss=.15, flip=True))
    m = join(*o); f = m.f[0]; o = [m]; g = np.linspace(0, 2 * pi, 49); o.append(brass(tube(np.stack([cos(g) * 1.246, g * 0 + .262, sin(g) * 1.246], 1), .018, GOLD, 6, caps=False, sharp=89)))
    D0, D1, LG = V(.12, .15, .24), V(.17, .21, .33), V(.98, .86, .48); y = lambda r: .285 - .050 * (1 - (r / .86) ** 2); rr = [(.875, D1), (.80, D1), (.60, D0), (.595, LG), (.485, LG), (.480, D0), (.235, D0), (.230, LG), (.12, LG)]; mt = clean(lathe([(r, y(r)) for r, _ in rr] + [(0, y(0))], n=40, sharp=80, gloss=.3)); mt.c = np.repeat(A([c for _, c in rr] + [LG]), 41, 0).astype(F); mt.glow += .25 * (mt.c[:, 0] > .6); o.append(mt); o.append(clean(tube(np.stack([cos(g) * .870, g * 0 + .287, sin(g) * .870], 1), .020, (.90, .24, .20), 5, caps=False, gloss=.3)))
    for i in range(24): b = (i + .5) / 24 * 2 * pi; e = A([cos(b), 0, sin(b)]); sd = A([-sin(b), 0, cos(b)]); k = np.arange(8); z = np.linspace(.865, .985, 8); o.append(brass(tube(e * z[:, None] + sd * (.016 * (-1.0) ** k)[:, None] + A([0, 1, 0]) * (.290 + .0 * k)[:, None], .009, STEEL, 4, caps=False), STEEL, .7))
    o.append(clean(lathe([(1.10, .24), (.98, .20), (0, .19)][::-1], INK * 1.5, 24)).scale(1, 1, 1))
    for i in range(8): b = (i + .5) / 8 * 2 * pi; o += [clean(tube([(cos(b) * 1.13, -.03, sin(b) * 1.13), (cos(b) * 1.13, .28, sin(b) * 1.13)], .042, TEAL0, 8, gloss=.5)), brass(turned([(.050, 0), (.066, .008), (.062, .034), (.044, .05)], GOLD, 10).move(cos(b) * 1.13, -.005, sin(b) * 1.13))]
    return dict(mesh=join(*o), meta=dict(two=1, aofar=1.0))
def hoop():
    R_ = 1.17; g = np.linspace(0, 2 * pi, 73); p = np.stack([cos(g) * R_, sin(g) * R_, g * 0], 1); m = swirl(p, .105, [V(.97, .32, .36), IVORY], 3, 7.0, (0, 0, 1), 2, gloss=.45); m.glow += .18; o = [m]; thin = []
    at = lambda d, s, u=0: (A([cos(np.radians(d)) * R_, sin(np.radians(d)) * R_, 0]) + unit(A([cos(np.radians(d)) * u, sin(np.radians(d)) * u, s])) * .115, unit(A([cos(np.radians(d)) * u, sin(np.radians(d)) * u, s])))
    for s in (-1, 1):
        for d, kind, r in ((225, 0, .185), (315, 1, .185), (207, 2, .135), (243, 3, .125), (297, 3, .125), (333, 2, .135), (150, 3, .125), (30, 2, .125), (165, 1, .155), (15, 0, .155), (0, 3, .11), (180, 2, .11), (270, 2, .13)):
            c, nn = at(d, s, .35 if kind < 2 else -.1); c = c + nn * .012; o.append(rose(c, nn, r, d, (1, 1, 1) if kind == 0 else (1.0, 2.0, .80)) if kind < 2 else daisy(c, nn, r, d) if kind == 2 else join(petals(c, nn, r, 5, 14, .46, (.24, .36, .80), (.56, .70, 1.0), phase=d, fold=.1), dot(r * .30, (1.0, .88, .42), c + nn * .012, nn, 5, rise=.6)))
        dd = A([212, 219, 233, 237, 303, 308, 321, 327, 156, 171, 24, 9, 6, 174, 263, 277, 143, 37], float); C = A([at(d, s, .0)[0] for d in dd]); q = R(3 + s); e = np.stack([cos(np.radians(dd)), sin(np.radians(dd)), dd * 0], 1); tt = np.stack([-e[:, 1], e[:, 0], dd * 0], 1); sg = np.where(np.arange(len(dd)) % 2, 1, -1)[:, None]; o.append(leaflets(C - A([0, 0, s * .03]), e * sg * .9 + tt * q.uniform(-.6, .6, (len(dd), 1)) + A([0, 0, s * .25]), np.zeros((len(dd), 3)) + A([0, 0, float(s)]), q.uniform(.17, .23, len(dd)), .055, (.20, .46, .12), (.52, .76, .26), bend=.08, seed=1, leaf=.6))
    b = bow_(.40, .30, .19, 9, V(.10, .46, .54), V(.30, .78, .80), small=0, kn=.085); f = b.move(0, R_ + .07, -.13); tl = [ribbon([(s * .03, R_ + .05, -.15), (s * .12, R_ - .06, -.17), (s * .17, R_ - .20, -.15), (s * .24, R_ - .33, -.14)], (1, .3 * s, 0), [.03, .06, .07, .07], V(.10, .46, .54), V(.30, .78, .80)) for s in (-1, 1)]; f = join(f, *tl); o += [f, f.copy().turn(0, 180, 0)]; m = join(*o); m.glow += .14; return dict(mesh=m, meta=dict(two=1, ground=False, aofar=.7))
def wheel(R_, w, sp=10, c=RED1, c2=GOLD):
    """a spoked wheel in the YZ plane round the origin"""
    g = np.linspace(0, 2 * pi, 33); p = np.stack([g * 0, cos(g) * R_, sin(g) * R_], 1); k = .115 * R_ / .6; rim = loft(sweep(p * A([1, 1 - k * .55 / R_, 1 - k * .55 / R_]), roundrect(k, w, .025, 2), (1, 0, 0), True), c, (0, 0), sharp=50, gloss=.45); o = [clean(rim)]; o.append(brass(loft(sweep(p * A([1, 1 - .008, 1 - .008]), roundrect(.028, w * .72, .008, 2), (1, 0, 0), True), GOLD, (0, 0), sharp=50))); o.append(brass(turned([(0, -.13), (.05, -.13), (.085, -.105), (.10, -.06), (.125, -.045), (.125, .045), (.10, .06), (.085, .105), (.05, .13), (0, .13)], GOLD, 16).turn(0, 0, 90)))
    for i in range(sp): a = i / sp * 2 * pi; d = A([0, cos(a), sin(a)]); o.append(clean(tube([d * .10, d * .30 * R_ / .6, d * (R_ - k * .8)], [.036, .028, .034], IVORY, 7, caps=False, gloss=.4)))
    return join(*o)
def cannon():
    K = A([(-1.52, .765, 1.065, .765, 3.4, 0), (-1.30, .765, .985, .745, 3.0, 0), (-1.00, .790, .840, .700, 2.6, 4), (-.65, .860, .690, .640, 2.2, 12), (-.30, .985, .600, .600, 2.0, 22), (.10, 1.175, .560, .560, 2.0, 29), (.55, 1.440, .525, .525, 2.0, 32), (1.00, 1.720, .495, .495, 2.0, 33), (1.25, 1.880, .480, .480, 2.0, 33)]); T = np.linspace(0, 1, len(K)); N = 40
    def sec(t, k=1.0, add=0.0, push=0.0):
        z, y, a_, b_, e, tl = [np.interp(t, np.linspace(0, 1, 65), line(K[:, i], 65)) for i in range(6)]; g = (np.arange(N) + .5) / N * 2 * pi; cx = np.sign(cos(g)) * np.abs(cos(g)) ** (2 / e) * (a_ * k + add); cy = np.sign(sin(g)) * np.abs(sin(g)) ** (2 / e) * (b_ * k + add); r = np.radians(tl); return np.stack([cx, y + cy * cos(r) + push * sin(r), z - cy * sin(r) + push * cos(r)], 1)
    def skin(ts, fn, k=1.0, add=0.0, inside=False, **q):
        P = A([sec(t, k, add) for t in ts]); o = []; w = 2                                    # staves: every one is a strip of its own, so the paint has clean borders
        for i in range(N // w): j = np.arange(i * w, i * w + w + 1) % N; o.append(sheet(P[:, j], np.clip(np.stack([np.zeros((w + 1, 3)) + fn(i, t) for t in ts]), 0, 1), flip=inside, sharp=60, **q))
        return join(*o)
    ro = np.linspace(.0, .385, 7); fun = skin(ro, lambda i, t: RED1 * .97 if i % 2 else IVORY, mat='wood', gloss=.45); mid = skin(np.linspace(.385, .985, 8), lambda i, t: TEAL1 * (.94 if i % 2 else 1.02), mat='wood', gloss=.5)
    f = fun.f[0]; fn = np.cross(fun.v[f[1]] - fun.v[f[0]], fun.v[f[2]] - fun.v[f[0]]); inv = fn @ (fun.v[f[0]] - V(0, .77, -1.4)) < 0
    if inv: fun.f = fun.f[:, ::-1]; mid.f = mid.f[:, ::-1]
    inn = skin(np.linspace(.0, .60, 8), lambda i, t: mix(V(*(RED1 * .9 if i % 2 else IVORY * .95)), V(.14, .06, .13), np.array(smooth(.02, .42, t))), .90, inside=not inv, gloss=.2); o = [fun, mid, clean(inn)]; o.append(clean(loft([sec(.60, .90), sec(.60, .4)], [V(.14, .06, .13), V(.50, .20, .16)], (0, 1), solid=False))); o[-1].glow += .15
    def hoop_(t, add, w, k=1.0, inner=None):                                               # brass bands
        P = [sec(t, k, -.01, -w), sec(t, k, add * .8, -w), sec(t, k, add, -w * .6), sec(t, k, add, w * .6), sec(t, k, add * .8, w), sec(t, k, -.01, w)]
        if inner is not None: P = [sec(t, 1, -inner, w * .5), sec(t, 1, -inner, -w * .5)] + P + [sec(t, 1, -inner, w * .5)]
        return brass(loft(P, GOLD, (0, 0), sharp=50))
    o += [hoop_(.0, .050, .065, inner=.10), hoop_(.385, .034, .055), hoop_(.66, .030, .045), hoop_(.985, .070, .075, inner=.075)]
    mz = skin([.985, .90, .80], lambda i, t: mix(V(.12, .07, .12), V(.52, .32, .24), np.array(smooth(.85, .985, t))), 1.0, -.07, inside=not inv); o += [clean(mz), clean(loft([sec(.80, 1, -.07), sec(.80, .4)], V(.10, .06, .10), (0, 1), solid=False))]
    P = sec(.0, 1.0, -.022, -.070)[::2]; P = loop2(sec(.0, 1.0, -.028, -.070), 22); o.append(bulbs(P[P[:, 1] > .10], .042))
    for t, k, w in ((.53, 20, .24), (.53, 0, .24), (.83, 20, .20), (.83, 0, .20), (.53, 10, .24), (.83, 10, .20), (.68 + .055, 15, .13), (.735, 5, .13), (.45, 15, .13), (.45, 5, .13), (.60, 15, .13), (.60, 5, .13)):
        a, b, c, d = sec(t)[k], sec(t)[(k - 1) % N], sec(t + .01)[k], sec(t)[(k + 1) % N]; c0 = (sec(t)[(k - 1) % N] + sec(t)[k]) / 2; ax = unit(sec(t + .01).mean(0) - sec(t).mean(0)); rad = c0 - sec(t).mean(0); nn = unit(rad - ax * (rad @ ax)); s = staro(w, .004, .022, n=20).turn(0, 0, 0); s.glow += .12; o.append(stick(s, c0 + nn * .006, nn))
    for s in (-1, 1):
        W = wheel(.60, .13, 10); o.append(W.turn(0, 0, 0).move(s * 1.02, .60, .42)); o.append(box(.13, .30, 1.55, tuple(V(.70, .42, .22)), .03, 'wood', gloss=.25).move(0, -.15, 0).turn(-20, 0, 0).move(s * .66, .74, .30)); o.append(brass(ball(.055, GOLD, (s * .735, .96, .82), 1))); o.append(brass(ball(.055, GOLD, (s * .735, .50, -.24), 1)))
        for z, y in ((.98, .52), ): o.append(box(.13, .95, .16, tuple(V(.70, .42, .22)), .03, 'wood', gloss=.25).turn(8, 0, 0).move(s * .66, -.03, .92))
    o.append(clean(tube([(-.96, .60, .42), (.96, .60, .42)], .060, (.42, .26, .15), 10, gloss=.3))); o.append(box(1.32, .14, .16, tuple(V(.62, .36, .19)), .03, 'wood', gloss=.25, at=(0, .16, .90)))
    m = join(*o); m.glow += .07; return dict(mesh=m, meta=dict(two=1, aofar=1.4))
def spinpost():
    o = [clean(turned([(.47, -.05), (.475, .02), (.462, .052), (.43, .078), (.38, .090), (0, .10)], (.46, .28, .17), 32, sharp=80, gloss=.4))]; o.append(brass(turned([(.300, .095), (.345, .10), (.345, .15), (.30, .165)], GOLD, 24))); y = np.linspace(.16, .27, 3); st = [TEAL1, IVORY]
    o.append(swirl(np.stack([y * 0, y, y * 0], 1), .27, st, 3, .06, (0, 0, 1), 4, gloss=.5)); o.append(clean(turned([(.27, .262), (.315, .268), (.32, .29), (.32, .55), (.315, .572), (.27, .578)], RED1, 28, gloss=.6)).paint(shade2(RED0, RED1, -.4, .5))); y = np.linspace(.57, .86, 5); o.append(swirl(np.stack([y * 0, y, y * 0], 1), .27, st, 3, .16, (0, 0, 1), 4, gloss=.5))
    o.append(brass(turned([(.27, .845), (.315, .850), (.32, .885), (.305, .905), (.300, .925), (.275, .985), (.21, 1.03), (.11, 1.052), (.055, 1.055), (.05, 1.062), (.075, 1.075), (.07, 1.095), (.03, 1.10), (0, 1.10)], GOLD, 28)))
    for i in range(8): a = i / 8 * 2 * pi; o.append(brass(ball(.026, GOLD, (cos(a) * .40, .094, sin(a) * .40), 1)))
    for i in range(6): a = (i + .5) / 6 * 2 * pi; o.append(stick(staro(.15, .001, .014, n=20), (cos(a) * .320, .42, sin(a) * .320), (cos(a), 0, sin(a))))
    return dict(mesh=join(*o))
def spinarm():
    x = np.linspace(.36, 2.93, 30); r = .14 * (1 + .025 * sin((x - .36) / 2.57 * pi * 8) ** 2) - .003; o = [swirl(np.stack([x, x * 0 + .42, x * 0], 1), r, [RED1, IVORY], 3, 2.6, (0, 1, 0), 2, gloss=.42)]; lay = lambda m: m.solid().turn(0, 0, -90).move(0, .42, 0)
    o.append(clean(lay(turned([(.10, 0), (.10, .38)], (.40, .25, .15), 12)))); o.append(brass(lay(turned([(.10, .325), (.158, .33), (.165, .345), (.165, .405), (.155, .42), (.135, .422)], GOLD, 20)))); o.append(brass(lay(turned([(.135, 2.885), (.150, 2.89), (.154, 2.905), (.150, 2.945), (.135, 2.95)], GOLD, 20)))); o.append(clean(lay(turned([(.138, 2.94), (.140, 2.975), (.128, 3.03), (.100, 3.07), (.055, 3.095), (0, 3.10)], TEAL1, 20, sharp=85, gloss=.6))).paint(shade2(TEAL0, TEAL1, -.7, .5))); m = join(*o); m.glow += .06; return dict(mesh=m, meta=dict(two=1))
FY = 1.52                                                                                 # height of the axle of the fan
def fan():
    n = 32; g = np.linspace(0, 2 * pi, n + 1); p = np.stack([cos(g), sin(g), g * 0], 1); WD = V(.74, .46, .24); o = []; r0 = 1.0
    for i in range(8):                                                                    # a ring of eight wooden pieces, painted ends
        a = np.linspace(i, i + 1, 5) / 8 * 2 * pi + pi / 8; q = np.stack([cos(a) * r0, sin(a) * r0, a * 0], 1); P = sweep(q, roundrect(.155, .40, .03, 2), (0, 0, 1)); e = np.stack([cos(a[[0, -1]]) * r0, sin(a[[0, -1]]) * r0, a[[0, -1]] * 0], 1); m = loft(P, WD * R(i).uniform(.92, 1.08), (1, 1), sharp=50, mat='wood', gloss=.3); o.append(m)
        b = a[0]; c = A([cos(b) * r0, sin(b) * r0, 0]); m = brass(box(.185, .13, .43, tuple(GOLD), .02).move(0, -.065, 0)); o.append(m.turn(0, 0, np.degrees(b)).move(*c))
    for z, h, c in ((-1, .07, STEEL), (1, .07, STEEL)):                                                    # brass wires before and behind the blades
        for rr in (.90, .66, .42): q = p[::2] * rr if rr < .5 else p; o.append(brass(tube(p * rr + A([0, 0, z * (.215 + h * (1 - rr))]), .013, GOLD, 5, caps=False, sharp=89)))
        for i in range(12): b = (i + .5) / 12 * 2 * pi; d = A([cos(b), sin(b), 0]); o.append(brass(tube([d * .16 + A([0, 0, z * (.215 + h * .84)]), d * .93 + A([0, 0, z * .21])], .012, GOLD, 5, caps=False, sharp=89)))
    lay = lambda m: m.solid().turn(-90, 0, 0); o.append(clean(lay(turned([(0, .12), (.15, .12), (.215, .20), (.235, .28), (.235, .42), (.20, .50), (.12, .535), (0, .54)], RED1, 26, gloss=.6)).paint(shade2(RED0, RED1, -.5, .6)))); o.append(brass(lay(turned([(.232, .305), (.250, .31), (.250, .395), (.232, .40)], GOLD, 26)))); s = staro(.24, .54, .022); s.glow += .1; o.append(s.turn(0, 180, 0)); o.append(clean(turned([(0, .26), (.15, .265), (.16, .29), (.11, .325), (0, .34)], RED1, 20, gloss=.6).solid().turn(90, 0, 0)))
    m = join(*o).move(0, FY, 0); o = [m]                                                   # the stand
    for s in (-1, 1): o += [box(.17, 1.22, .30, tuple(WD * .92), .03, 'wood', gloss=.3).move(0, -.05, 0).turn(0, 0, s * 5).move(s * 1.14, 0, 0), box(.22, .15, 1.15, tuple(WD * .80), .035, 'wood', gloss=.3).move(s * 1.15, -.02, 0), brass(turned([(0, -.02), (.09, -.02), (.10, 0), (.085, .05), (.04, .075), (0, .08)], GOLD, 14).turn(0, 0, -s * 90).move(s * 1.10, 1.26, 0))]
    o.append(box(2.2, .17, .22, tuple(WD * .86), .035, 'wood', gloss=.3, at=(0, .10, 0))); o.append(clean(box(.62, .24, .05, tuple(TEAL1), .02, gloss=.5, at=(0, .07, -.13)))); [o.append(staro(.17, .0, .02).turn(0, 180, 0).move(x, .19, -.158)) for x in (-.17, 0, .17)]
    for i, (x, c) in enumerate(((-.62, (.95, .30, .28)), (-.22, (1.0, .80, .30)), (.22, (.18, .66, .70)), (.62, (.98, .55, .62)))):                 # ribbons tied to the front show where the wind goes
        y = FY - .55 + .5 * abs(x) * .5; b = clean(band(line([(x, y, .24), (x * 1.02, y + .03, .45), (x * 1.04, y - .05, .68), (x * 1.06, y + .04, .92), (x * 1.08, y - .02, 1.12)], 10), (0, 1, 0), [.03, .045, .05, .05, .05, .05, .05, .045, .04, .03], V(*c) * .8, V(*c), gloss=.35, n=3)); b.sway = np.interp(b.v[:, 2], [.3, 1.1], [0, .35]).astype(F); o.append(b)
    return dict(mesh=join(*o), meta=dict(two=1, aofar=1.2))
def fanblade():
    o = []; n, k = 9, 7; r = np.linspace(.12, .85, n); w = np.interp(r, [.12, .3, .6, .78, .85], [.20, .36, .50, .46, .26])
    for i in range(4):
        x = np.linspace(-1, 1, k); P = np.stack([np.stack([rr * (1 - .05 * x * x) + 0 * x, x * ww / 2 + .10 * rr, -x * ww * .30 - .03 * x * x], 1) for rr, ww in zip(r, w)]); c = [TEAL1, IVORY][i % 2]; C = np.stack([np.zeros((k, 3)) + (c if rr < .70 else GOLD1) for rr in r]); P2 = P - A([0, 0, .022]); b = [sheet(P, C, sharp=60, gloss=.5), sheet(P2, C * .94, flip=True, sharp=60, gloss=.5)]; e = lambda Q: np.concatenate([Q[:, 0], Q[-1, 1:], Q[::-1, -1][1:]]); b.append(sheet(np.stack([e(P), e(P2)]), e(C) * .85, gloss=.3) if 0 else sheet(np.stack([e(P), e(P2)]), np.stack([e(C) * .85] * 2), gloss=.3)); m = clean(join(*b)); o.append(m.turn(0, 0, i * 90))
    h = turned([(0, -.13), (.09, -.125), (.135, -.09), (.15, -.05), (.15, .05), (.135, .09), (.09, .125), (0, .13)], GOLD, 20).turn(90, 0, 0); o.append(brass(h)); m = join(*o); m.glow += .14; return dict(mesh=m, meta=dict(two=1, ground=False, aofar=.5))
PROPS = dict(magnet=magnet, rocket=rocket, mirror=mirror_, fake=fake, cloud=cloud, blocks=blocks, tbrick0=lambda: tbrick(0), tbrick1=lambda: tbrick(1), tbrick2=lambda: tbrick(2), peas=peas, pea=pea, frisbee=frisbee, pawcoin=pawcoin,
    snack_fox=grapes, snack_duckling=corn, snack_hedgehog=strawberry, snack_panda=cane, snack_otter=clam, snack_penguin=prawn, snack_deer=deer, snack_tiger=steak, snack_croc=melon,
    tramp=tramp, hoop=hoop, cannon=cannon, spinpost=spinpost, spinarm=spinarm, fan=fan, fanblade=fanblade, dropnut=dropnut)
