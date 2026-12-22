"""Capybara pup. A barrel on short legs, a deep blunt muzzle with the nostrils far apart, small round ears far back, sleepy eyes high on the head, coarse hair lying straight back, no tail."""
from sdfkit import *
from animals.cat import Whiskered, ring, spline
# the head has its own space, so that it can be made bigger or moved as a whole: h = head space -> animal, unh = back, hd = a shape
HS, HC, HM = 1.13, V(0, .580, .290), V(0, .014, -.012)
def h(x, y, z): return tuple(float(a) for a in (V(x, y, z) - HC) * HS + HC + HM)
def hl(P): return [h(*a) for a in P]
def unh(p): return (p - HC - HM) / HS + HC
def hd(f):
    def g(p): return f(unh(p)) * HS
    g.box = tuple((np.array(b) - HC) * HS + HC + HM for b in f.box); return g
EYE = (.0805, .6590, .3950); ER = .0340; LOOK = (.60, .13, .79)                                                             # all in head space
NOSTRIL = [(.0290, .6215, .5400), (.0330, .6245, .5380), (.0365, .6295, .5340), (.0375, .6360, .5280)]                                 # lines on the face; model() lays them onto the surface
PHIL = [(0, .6060, .5420), (0, .5700, .5430), (0, .5440, .5380)]
LIPS = [(0, .5440, .5380), (.0100, .5365, .5360), (.0230, .5325, .5290), (.0380, .5345, .5140), (.0510, .5430, .4920), (.0600, .5560, .4660)]
WHISK = [((.0580, .5930, .4980), (.90, .10, .10), .075), ((.0620, .5810, .4920), (.92, -.06, .04), .090), ((.0560, .5740, .5080), (.88, -.12, .20), .085), ((.0600, .5660, .4980), (.88, -.26, .08), .090), ((.0520, .5580, .5120), (.80, -.42, .20), .070)]
EARB, EART, EARS, EARW = (.067, .662, .276), (.086, .741, .258), (.84, -.30, .45), .0295                                      # ear: foot, tip, direction of its width, half width
def sup(c, r, n=2.8, R=None):
    """between an egg and a box: n = 2 egg, higher = squarer"""
    c, r = V(*c), V(*r)
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        a = np.abs(q / r) + 1e-6; k = (a ** n).sum(-1) ** (1 / n); g = ln((a / k[..., None]) ** (n - 1) / r); return (k - 1) / np.maximum(g, 1e-3)
    m = float(r.max()) * 1.35; f.box = (c - m, c + m); return f
def model():
    m = Whiskered('capybara', WHISK, lambda c: (c - HC) * HS + HC + HM, (.0011, .0004), (0, -.045, -.030))
    m.bone('root', None, (0, 0, 0)); m.bone('hips', 'root', (0, .395, -.235)); m.bone('spine', 'hips', (0, .415, -.030)); m.bone('chest', 'spine', (0, .405, .160))
    m.bone('neck', 'chest', (0, .490, .235)); m.bone('head', 'neck', h(0, .580, .300)); m.bone('jaw', 'head', h(0, .560, .385))
    m.bone('ear', 'head', h(.071, .684, .272), mirror=True); m.bone('ear2', 'ear', h(.080, .714, .264), mirror=True)
    m.bone('tail', 'hips', (0, .400, -.385)); m.bone('tail2', 'tail', (0, .390, -.397)); m.bone('tail3', 'tail2', (0, .380, -.405))
    m.bone('farm', 'chest', (.098, .325, .175), mirror=True); m.bone('fleg', 'farm', (.106, .195, .143), mirror=True); m.bone('fpaw', 'fleg', (.108, .062, .163), mirror=True)
    m.bone('thigh', 'hips', (.100, .340, -.262), mirror=True); m.bone('shank', 'thigh', (.118, .212, -.205), mirror=True); m.bone('hock', 'shank', (.116, .112, -.318), mirror=True); m.bone('hpaw', 'hock', (.116, .038, -.288), mirror=True)
    # body: a long barrel, widest at the ribs, the rump round
    m.add(ell((0, .396, -.228), (.158, .166, .200)), 'hips', 0); m.add(ell((0, .378, -.020), (.178, .180, .250)), 'spine', .12); m.add(ell((0, .386, .150), (.156, .164, .165)), 'chest', .12)
    m.add(ell((.070, .360, -.290), (.094, .140, .132)), 'hips', .08, mirror=True); m.add(cone((0, .430, .150), h(0, .580, .280), .156, .118), 'neck', .11)
    m.cut(chain([(0, .480, -.446), (0, .380, -.464), (0, .280, -.436)], [.002, .010, .006]), .050)                                # the hint of a crease between the hams
    m.add(ball((0, .395, -.385), .020), 'tail', .01); m.add(ball((0, .385, -.395), .016), 'tail2', .01); m.add(ball((0, .378, -.403), .012), 'tail3', .01)                                                              # what is left of a tail, inside the rump
    # head: flat on top, deep jaws, a blunt squarish muzzle
    m.add(hd(ell((0, .620, .325), (.111, .099, .108))), 'head', .06); m.add(hd(ell((.050, .580, .358), (.070, .082, .094))), 'head', .05, mirror=True); m.add(hd(ell((0, .668, .372), (.074, .044, .078))), 'head', .05)
    m.add(hd(sup((0, .595, .446), (.069, .070, .096), 3.2, rot(4, 0, 0))), 'head', .055); m.add(hd(ell((.027, .562, .502), (.041, .035, .040))), 'head', .028, mirror=True); m.cut(hd(ell((.104, .676, .462), (.034, .040, .060))), .030, mirror=True)
    m.add(hd(cone((0, .535, .385), (0, .5255, .478), .054, .028)), 'jaw', .028)
    def lay(P): return [tuple(float(x) for x in a) for a in unh(m.snap(np.array(hl(P), F), 14))]
    m.nos, m.phil, m.lips = lay(spline(NOSTRIL, 3)), lay(PHIL), lay(spline(LIPS, 4)); w = lambda *a: np.interp(np.linspace(0, 1, a[0]), np.linspace(0, 1, len(a) - 1), a[1:])
    m.cut(hd(chain(m.nos, w(len(m.nos), .0030, .0056, .0050, .0022))), .012, mirror=True); m.cut(hd(chain(m.phil, [.0004, .0010, .0018])), .016); m.cut(hd(chain(m.lips, w(len(m.lips), .0014, .0016, .0018, .0018, .0012, .0004))), .012, mirror=True)
    m.add(hd(ring(tuple(V(*EYE) + norm(LOOK) * .0125), LOOK, .0360, .0080, .88, 0)), 'head', .030, mirror=True)
    m.cut(hd(ell(tuple(V(*EYE) + norm(LOOK) * .003), (.0330, .0300, .0356), frame(LOOK))), .008, mirror=True)
    ep = lambda u: np.sqrt(np.clip(1 - (np.clip(u, 0, 1) * 1.50 - .50) ** 2, 0, 1)) * (.86 + .14 * np.clip(u * 3, 0, 1))
    m.add(hd(leaf(EARB, EART, EARS, EARW, .0125, cup=.46, bend=.06, prof=ep)), 'ear', .022, mirror=True); m.add(hd(ell((.0835, .724, .262), (.013, .010, .008))), 'ear2', .012, mirror=True)
    # short legs, long toes with a little web: four in front, three behind
    m.add(cone((.090, .330, .172), (.104, .200, .147), .076, .049), 'farm', .06, mirror=True); m.add(cone((.104, .200, .147), (.108, .078, .165), .044, .032), 'fleg', .035, mirror=True); m.add(ell((.109, .032, .173), (.036, .026, .036)), 'fpaw', .025, mirror=True)
    m.add(ell((.092, .320, -.262), (.086, .130, .120)), 'thigh', .07, mirror=True); m.add(cone((.110, .225, -.218), (.116, .122, -.306), .062, .036), 'shank', .05, mirror=True); m.add(cone((.116, .122, -.308), (.116, .056, -.288), .033, .030), 'hock', .025, mirror=True); m.add(ell((.117, .030, -.266), (.037, .025, .048)), 'hpaw', .025, mirror=True)
    for dx, dz, L in ((-.027, -.004, .036), (-.009, .006, .042), (.010, .005, .040), (.028, -.006, .032)): m.add(cone((.109 + dx * .7, .024, .187 + dz), (.109 + dx, .0125, .187 + dz + L), .0125, .0085), 'fpaw', .009, mirror=True)
    for dx, dz, L in ((-.025, 0, .040), (0, .008, .048), (.025, 0, .038)): m.add(cone((.117 + dx * .7, .024, -.238 + dz), (.117 + dx, .0130, -.238 + dz + L), .0140, .0095), 'hpaw', .009, mirror=True)
    m.eyes = [dict(c=h(*EYE), r=ER * HS, look=LOOK)]; m.head = h(0, .60, .42)
    m.fur = dict(hips=.040, spine=.040, chest=.034, neck=.032, head=.0195, jaw=.0150, ear=.0085, ear2=.0065, tail=.040, tail2=.040, tail3=.040, farm=.022, fleg=.012, fpaw=.006, thigh=.032, shank=.017, hock=.011, hpaw=.006)
    m.flow = dict(hips=(0, -.35, -1), spine=(0, -.14, -1), chest=(0, -.22, -1), neck=(0, -.26, -1), head=(0, .10, -1), jaw=(0, -.3, -1), ear=(.2, 1, -.3), ear2=(.2, 1, -.3), tail=(0, -.8, -.6), tail2=(0, -.8, -.6), tail3=(0, -.8, -.6), farm=(0, -1, -.45), fleg=(0, -1, -.15), fpaw=(0, -.4, .9), thigh=(0, -.8, -.7), shank=(0, -1, -.4), hock=(0, -1, 0), hpaw=(0, -.3, .9))
    def flowmap(v, n, C):                                                                                                     # hair starts at the nose; on the chest it hangs down; over the rump it turns down, away from the middle line
        g = unh(v); r = g - V(0, .610, .640); r = r / (ln(r)[:, None] + 1e-6); k = smooth(.20, .15, ln((g - V(0, .610, .420)) * V(1, 1, .8))) * smooth(.755, .725, g[:, 1]); C = mix(C, r, k)
        C = mix(C, V(0, -1, -.1), smooth(.25, .75, n[:, 2]) * (1 - k) * smooth(.05, .12, v[:, 2]))
        b = smooth(-.32, -.44, v[:, 2]) * smooth(.15, .25, v[:, 1]); return mix(C, np.stack([np.sign(v[:, 0]) * .35 * smooth(0, .03, np.abs(v[:, 0])), np.full(len(v), -1.), np.full(len(v), -.25)], 1).astype(F), b)
    m.flowmap = flowmap
    m.furmap = lambda q, n: ~m.mine(q) * (1 - .22 * smooth(.110, .060, ln((unh(q) - V(0, .590, .520)) * V(1, 1, .9)))) * (1 - .30 * smooth(.055, .030, ln((unh(q) - V(0, .700, .400)) * V(.7, 1, .6)))) * (1 + .60 * smooth(.10, .04, ln((unh(q) - V(.104, .555, .295)) * V(.8, 1, 1)))) * (1 - .35 * smooth(.24, .17, q[:, 1]) * smooth(.10, .05, np.abs(n[:, 1] + 1)))
    m.bare = [(h(*EYE), .0338 * HS, .016), (hl(m.nos), .0070, .009, 0), (hl(m.lips), .0048, .010, 0), (hl(m.phil), .0010, .007, .20), ([(.082, .010, .230), (.136, .010, .220)], .012, .012), ([(.092, .010, -.195), (.142, .010, -.200)], .012, .012)]
    m.gloss = [([(.082, .010, .230), (.136, .010, .220)], .010, .010, .35), ([(.092, .010, -.195), (.142, .010, -.200)], .010, .010, .35)]; m.focus = [(h(0, .580, .515), .105, 2.0)]; m.thin = dict(ear=.35, ear2=.45)
    m.meta = dict(gait=dict(cad=2.9, reach=.22, back=.22, bounce=.032, pitch=4.5, flex=7, head=.96, roll=5, lead=.18, bound=.16, duty=.36, flop=.5, tail=0, wag=0, lidOpen=24, crouch=.01), look=dict(dense=11, lean=.90, pupil=.60, fuzz=1.0))
    return m
def paint(top, shade, tip, under, cheek, muzzle, skin, rim=(.115, .080, .068)):
    top, shade, tip, under, cheek, muzzle, skin, rim = [V(*a) for a in (top, shade, tip, under, cheek, muzzle, skin, rim)]
    def f(p, n, m):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.stack([x, y, z], 1); g = unh(q); w = fbm(p * 9, 3, 2) - .5; w2 = fbm(p * V(16, 16, 5), 3, 7) - .5; head = smooth(.20, .27, z + .4 * (y - .55)) * smooth(.40, .47, y)
        c = mix(np.broadcast_to(top, p.shape), shade, smooth(-.10, .30, w + .5 * w2 + .30 * smooth(.40, .56, y) * (1 - head) - .05)); c = mix(c, tip, smooth(.05, .30, w2 - .4 * w) * .55)
        leg = smooth(.050, .075, x) * smooth(.27, .22, y); c = mix(c, under, smooth(.300, .215, y + w * .06) * .85 * (1 - .75 * leg)); c = mix(c, cheek, .75 * smooth(.095, .045, ln((g - V(.085, .575, .400)) * V(.7, 1, .8)) + w * .03) * head); c = mix(c, cheek, .55 * smooth(.056, .040, ln((g - V(.082, .660, .398)) * V(1, 1, .8))) * head)
        c = mix(c, muzzle, .85 * smooth(.440, .545, g[:, 2] + w * .04 + .45 * (g[:, 1] - .59)) * head); c = mix(c, cheek * V(1.0, .99, .97), .70 * smooth(.052, .034, ln((g - V(.030, .562, .530)) * V(1, 1, .6)) + w * .012) * head); no = near_line(g * V(1, 1, .4), np.array(m.nos) * V(1, 1, .4)); c = mix(c, skin * 1.15, smooth(.0170, .0070, no) * .75); c = mix(c, rim * .6, smooth(.0068, .0036, no))
        ear = smooth(.690, .706, g[:, 1]) * smooth(.050, .040, ln((g - V(.080, .714, .264)))) * (z < .30); c = mix(c, skin, (.55 + .3 * smooth(-.2, .6, n[:, 2])) * ear); c = mix(c, skin, smooth(.105, .045, y + w * .03) * .9); c = mix(c, rim, smooth(.016, .010, y) * smooth(.200, .217, np.where(z > 0, z, z + .425)))
        c = mix(c, rim, smooth(.0398, .0343, ln(g - V(*EYE))) * .92); c = mix(c, rim * 1.3, smooth(.0036, .0014, near_line(g, m.lips)) * .85); c = mix(c, rim * 1.3, smooth(.0028, .0010, near_line(g, m.phil)) * .55); return mix(c, V(.27, .20, .16), smooth(.0022, .0014, m.whisker(p)))
    return f
LOOKS = {
    'a': dict(zh='棕色', en='Brown', color=paint((.655, .510, .365), (.530, .395, .275), (.800, .665, .495), (.780, .655, .490), (.775, .645, .480), (.570, .455, .355), (.310, .245, .210)), iris=(.100, .048, .018), lid=(.235, .135, .070)),
    'b': dict(zh='红棕', en='Russet', color=paint((.715, .445, .255), (.575, .330, .180), (.880, .625, .390), (.850, .660, .440), (.865, .680, .465), (.600, .410, .300), (.330, .240, .200)), iris=(.120, .050, .016), lid=(.270, .120, .050)),
    'c': dict(zh='深灰', en='Slate', color=paint((.430, .380, .340), (.305, .265, .245), (.620, .560, .490), (.610, .550, .470), (.640, .570, .490), (.370, .310, .280), (.215, .180, .170)), iris=(.075, .040, .020), lid=(.120, .095, .080)),
}
