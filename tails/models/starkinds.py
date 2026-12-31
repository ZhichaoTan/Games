# what is night and what is pearl on every animal: src = the coat its markings come from; back = the way the constellation's place on the back faces
KIND = dict(
    pig=dict(rule='dip'), shiba=dict(rule='b', lo=.50, hi=.80), corgi=dict(rule='b', lo=.50, hi=.80), cat=dict(rule='b', lo=.55, hi=.85, stripe=(.24, .34)), croc=dict(rule='r', lo=.62, hi=.82),
    elephant=dict(rule='dip'), koala=dict(rule='l', lo=.62, hi=.86), hamster=dict(rule='b', lo=.50, hi=.80), kangaroo=dict(rule='b', lo=.48, hi=.72), squirrel=dict(rule='b', lo=.45, hi=.78),
    calf=dict(rule='l', lo=.45, hi=.8), bunny=dict(src='c', rule='l', lo=.35, hi=.8), fox=dict(rule='b', lo=.45, hi=.8), lamb=dict(src='b', rule='inv', lo=.35, hi=.8), duckling=dict(rule='dip'),
    redpanda=dict(rule='b', lo=.42, hi=.75), hedgehog=dict(rule='b', lo=.42, hi=.68), capybara=dict(rule='dip'), panda=dict(rule='l', lo=.35, hi=.8), otter=dict(rule='b', lo=.45, hi=.7), penguin=dict(rule='l', lo=.70, hi=.92),
    deer=dict(rule='b', lo=.45, hi=.75), tiger=dict(rule='b', lo=.45, hi=.8, stripe=(.12, .22)))
UP = ('duckling', 'penguin')                                                                  # these stand upright
unit = lambda v: v / np.linalg.norm(v)
def back(kind, g):
    """the place for the constellation: middle, the way it faces, its up, its radius"""
    nb = unit(V(0, .28, -.96) if kind in UP else V(0, .54, -.84)); up = np.cross(nb, V(-1, 0, 0)); up = up * (1 if up[1] > 0 else -1); gm = g['mask']
    w = (gm[:, 5] < .25) & (g['n'] @ nb > .45); q = g['p'][w]; c = q.mean(0) * V(0, 1, 1); return c, nb, up, np.percentile(np.abs(q[:, 0]), 96) * .74
def blur(x, m, r):
    """the mean of the neighbours on the picture, skin only"""
    def box(a, ax):
        c = np.cumsum(np.concatenate([np.zeros_like(np.take(a, [0], ax)), a], ax), ax); n = a.shape[ax]; i = np.arange(n); lo, hi = np.maximum(i - r, 0), np.minimum(i + r + 1, n); return np.take(c, hi, ax) - np.take(c, lo, ax)
    a, b = x * m, m.astype(np.float64)
    for _ in range(2): a, b = box(box(a, 0), 1), box(box(b, 0), 1); a, b = a / a.size ** 0, b
    return (a / np.maximum(b, 1e-6)).astype(F)
def spark(u, v, r):
    """a star with four points: 1 inside, 0 outside"""
    k = np.sqrt(np.abs(u) / r) + np.sqrt(np.abs(v) / (r * 1.3)); return ss(1.06, .86, k)
def paint(kind, draft=False):
    K = KIND[kind]; g = read(kind); H = g['H']; a, m = unfold(kind); q = a[m]; p = q[:, :3]; n = q[:, 3:6]; n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-5); head, ear, tail, paw, leg = q[:, 6:11].T; hair = q[:, 12]
    S2 = np.asarray(Image.open(f"{ASSETS}/{kind}-{K.get('src', 'a')}.webp").convert('RGB').resize((SIZE, SIZE)), F) / 255; src = S2[m]; L2 = S2 @ V(.3, .55, .15); lum = L2[m]
    e = V(*H['eyes'][0]['c']); er = H['eyes'][0]['r']; gm = g['mask']; hv = g['p'][(gm[:, 0] > .8) & (gm[:, 1] < .2)]; mid = hv[np.abs(hv[:, 0]) < .03]; nose = mid[mid[:, 2].argmax()]; en = max(np.linalg.norm(e - nose), .08)
    y0, y1 = g['p'][:, 1].min(), g['p'][:, 1].max(); hy = (p[:, 1] - y0) / (y1 - y0); ax = p * V(0, 1, 1) + V(1, 0, 0) * np.abs(p[:, :1])
    w1 = fbm(p * 3.1 + 11, 0) - .5; w2 = fbm(p * 3.1 + 23, 1) - .5; w3 = fbm(p * 3.1 + 37, 2) - .5; wp = np.stack([w1, w2, w3], 1)
    # ---- night or pearl: D = 1 is night
    r = K['rule']; lo, hi = K.get('lo', 0), K.get('hi', 1); dn = np.linalg.norm((ax - (nose * V(0, 1, 1) + V(0, -.02, -.03))) * V(.8, .95, .8), axis=1) / en
    if r == 'b': D = 1 - ss(lo, hi, src[:, 2])
    elif r == 'r': D = 1 - ss(lo, hi, src[:, 0])
    elif r == 'l': D = 1 - ss(lo, hi, lum)
    elif r == 'inv': D = ss(lo, hi, lum)
    else:
        face = (1 - ss(.70, 1.25, dn + w1 * .7)) * ss(.15, .55, head); under = ss(.35, -.55, n[:, 1] + w2 * .9 + (hy - .35) * .9) * (1 - leg * .6); D = 1 - np.maximum(face, under * .95)
    if kind == 'koala': D = np.maximum(D, head * (1 - np.clip(ear * 2, 0, 1)) * ss(e[1] - er * 1.6, e[1] - er * .4, p[:, 1]))
    bc, nb, bu, br = back(kind, g); u, v = p[:, 0], (p - bc) @ bu; sad = np.sqrt((u / (br * 1.30)) ** 2 + (v / (br * 1.42)) ** 2) + (w1 + w3) * .55; sad = ss(1.14, .80, sad) * ss(.0, .35, n @ nb) * (1 - np.clip(tail * 1.5, 0, 1)) * (1 - np.clip(head * 1.6, 0, 1)); D = np.maximum(D, sad)
    # ---- the feet were dipped into the night
    sock = ss(.40, .13, hy + (w1 + w2) * .13) * ss(.30, .75, leg) * (kind not in UP); D = np.maximum(D, sock)
    # ---- the night itself: deep above, violet and rose further down, light at the paws
    neb = fbm(p * 4.2 + wp * 2.4 + 5, 0, 5); t = 1 - hy + (neb - .5) * .60 - n[:, 1] * .10 + w3 * .25 + head * .13; t = (t - .02) * .92; col = ramp(t, NIGHT)
    k = ss(.47, .74, fbm(p * 5.1 + wp * 3.1 + 17, 1, 5)); hue = ramp(ss(.36, .64, fbm(p * 2.7 + 3, 2, 3)), [(0, '2f7bff'), (.35, '7a5cff'), (.7, 'd457ff'), (1, 'ff5fb8')]); col = mix(col, 1 - (1 - col) * (1 - hue * .85), (k * .62)[:, None])
    # ---- a bright band runs round the body, with dark dust in it
    nn = unit(V(.42, .80, .42)); c0 = V(0, y0 + (y1 - y0) * .44, 0); d = (p - c0) @ nn + w1 * .16 + w2 * .08; dust = ss(.62, .86, ridge(p * 6.3 + wp * 2 + 9, 0, 4)); calm = 1 - .75 * sad; band = np.exp(-(d / .075) ** 2) * (1 - .75 * dust) * calm; glow = np.exp(-(d / .16) ** 2) * calm
    col = mix(col, 1 - (1 - col) * (1 - hexc('8a5cff') * .55), glow[:, None] * .55); col = mix(col, hexc('ffe8ff'), (band * .62 * ss(.35, .7, fbm(p * 9 + 2, 2, 4)))[:, None])
    # ---- paws and the ends of the limbs shine
    col = mix(col, ramp(ss(.36, .03, hy) + (neb - .5) * .5, [(0, '8a3dff'), (.45, '4a2be0'), (.8, '2140d8'), (1, '1f86ff')]), (sock * .80)[:, None]); col = mix(col, hexc('7fe0ff'), (np.clip(paw, 0, 1) * ss(.10, .0, hy) * .55)[:, None])
    if 'stripe' in K: lo, hi = K['stripe']; x = src[:, 2] if kind == 'cat' else lum; far = ss(.62, .95, dn); st = (1 - ss(lo, hi, x)) * D * far; col = mix(col, ramp(ss(.35, .65, fbm(p * 3 + 51, 0, 3)), [(0, '9fe6ff'), (.5, 'cdbcff'), (1, 'ffb4ec')]), (st * .92)[:, None])
    # ---- pearl: white with a breath of lilac, rose and blue
    pt = 1 - hy + w1 * .8; pr = ramp(pt, PEARL); pr = mix(pr, hexc('d9c8ff'), (ss(.45, .7, neb) * .30)[:, None]); pr = mix(pr, hexc('ffd3ec'), (ss(.5, .75, fbm(p * 4 + 41, 1)) * .35)[:, None])
    if kind == 'duckling': bk = ss(.76, .66, (np.asarray(Image.open(f'{ASSETS}/duckling-a.webp').convert('RGB').resize((SIZE, SIZE)), F) / 255)[m][:, 1]); D = D * (1 - bk); pr = mix(pr, mix(hexc('ffb765'), hexc('ff9fb4'), ss(.45, .15, hy)[:, None]), bk[:, None])
    # small dark marks near the mouth and on the paws stay: they are darker than what is round them
    ref = blur(L2, m, 14)[m]; ra = np.clip(lum / np.maximum(ref, .05), .1, 1); near = np.maximum(ss(1.5, 1.0, dn), np.clip(paw, 0, 1)); dk = ss(.86, .45, ra) * near; pr = mix(pr, hexc('5a3a86'), (dk * .85 * (1 - D))[:, None])
    blush = np.exp(-(np.linalg.norm(ax - (e + V(er * .9, -er * 2.0, -er * .4)), axis=1) / (er * 1.5)) ** 2); pr = mix(pr, hexc('ff9ccb'), (blush * .55)[:, None])
    edge = np.exp(-((D - .5) / .22) ** 2); col = mix(pr, col, D[:, None]); col = mix(col, 1 - (1 - col) * (1 - hexc('ff7ad9') * .5), (edge * .35)[:, None])
    # ---- a star on the forehead
    hn = g['n'][(gm[:, 0] > .8) & (gm[:, 1] < .2)]; ok = (np.abs(hv[:, 0]) < abs(e[0]) * .5) & (hv[:, 1] > e[1] - er * .3) & (hv[:, 2] > e[2] - er * 3.2); f = hv[ok]; fn = hn[ok]; w = fn @ unit(V(0, .55, .84)); i = np.argsort(-w)[:12]; f0 = f[i].mean(0) * V(0, 1, 1); f0[1] = max(f0[1], e[1] + er * .75); fz = unit(fn[i].mean(0) * V(0, 1, 1)); fu = np.cross(fz, V(1, 0, 0)); fu = fu * (1 if fu[1] > 0 else -1); R = er * 1.25
    fl = float(g['fur'][(gm[:, 0] > .8) & (gm[:, 1] < .2)][ok][i].mean()); f1 = f0 + fz * (fl * .80 + .003); gemp = [round(float(x), 3) for x in (f1[1], f1[2], np.arcsin(np.clip(fz[1], -1, 1)), er * 1.02)]
    d3 = np.linalg.norm(p - f0, axis=1); halo = np.exp(-(d3 / (R * 1.05)) ** 2) * (1 - np.clip(ear * 2, 0, 1)); col = mix(col, 1 - (1 - col) * (1 - hexc('b48cff') * .8), (halo * .75 * D)[:, None])
    out = np.zeros((SIZE, SIZE, 3), F); out[m] = np.clip(col, 0, 1); out = grow(out, m)
    im = Image.fromarray((out * 255 + .5).astype(np.uint8)); d = os.environ.get('STAR_OUT') or ASSETS; im.save(f'{d}/{kind}-d.webp', quality=80, method=6)
    # what the eyelids look like: the skin round the eye
    de = np.linalg.norm(ax - e, axis=1); w = (de < er * 1.7) & (ear < .3); c = col[w].mean(0) if w.any() else hexc('2a1c86'); lid = c * (c * (c * .305306 + .682171) + .012523) * .72; return os.path.getsize(f'{d}/{kind}-d.webp'), [round(float(x), 3) for x in lid], gemp, [round(float(x), 3) for x in (bc[1], bc[2], br)]
