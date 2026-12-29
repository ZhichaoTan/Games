"""Score of a song: sections, chords with voice leading, melodies, rhythm patterns. No sound in here (that is synth.py), so the page data (grids) can be made in a second.
Positions and lengths are in 16th notes. A melody is written 'e5/3 r/1 d5/4 | ...' (note/length, r = rest, every bar must add up to 16)."""
import re
from copy import copy
from collections import defaultdict
PC = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
Q = {'': [0, 4, 7], 'm': [0, 3, 7], '5': [0, 7], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], '9': [0, 4, 7, 10, 14], 'maj9': [0, 4, 7, 11, 14],
     'm9': [0, 3, 7, 10, 14], 'm11': [0, 3, 7, 10, 14, 17], 'add9': [0, 4, 7, 14], 'madd9': [0, 3, 7, 14], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7], '7sus4': [0, 5, 7, 10], '9sus4': [0, 5, 7, 10, 14], '13': [0, 4, 10, 14, 21], '69': [0, 4, 7, 9, 14],
     'm7b5': [0, 3, 6, 10], 'dim7': [0, 3, 6, 9], '7b9': [0, 4, 7, 10, 13], '7#9': [0, 4, 10, 15], 'maj7#11': [0, 4, 7, 11, 18]}
SC = {'maj': [0, 2, 4, 5, 7, 9, 11], 'min': [0, 2, 3, 5, 7, 8, 10], 'hmin': [0, 2, 3, 5, 7, 8, 11], 'pmaj': [0, 2, 4, 7, 9], 'pmin': [0, 3, 5, 7, 10]}

def note(s):
    m = re.fullmatch(r'([a-g])([#b]?)(-?\d)', s); assert m, s
    return PC[m[1]] + (m[2] == '#') - (m[2] == 'b') + 12 * (int(m[3]) + 1)

class Chord:
    def __init__(s, name):
        s.name = name; m = re.fullmatch(r'([A-G])([#b]?)([^/]*)(?:/([A-G])([#b]?))?', name); assert m, name
        s.root = (PC[m[1].lower()] + (m[2] == '#') - (m[2] == 'b')) % 12; s.iv = Q[m[3]]; s.pcs = [(s.root + i) % 12 for i in s.iv]
        s.bass = (PC[m[4].lower()] + (m[5] == '#') - (m[5] == 'b')) % 12 if m[4] else s.root

def prog(text):
    """'Fmaj7 | G Em7 | Am7:3 G:1' -> [(start, len, Chord)] in 16ths; chords of a bar share it, or :beats"""
    out = []
    for b, bar in enumerate(text.split('|')):
        cs = bar.split(); at = b * 16
        for c in cs:
            n, _, l = c.partition(':'); l = int(float(l) * 4) if l else 16 // len(cs); out.append((at, l, Chord(n))); at += l
        assert at == b * 16 + 16, bar
    return out

def voicings(ch, lo, hi, n=4, rootless=True):
    pcs = list(dict.fromkeys(ch.pcs))
    if rootless and len(pcs) > n: pcs = pcs[1:]
    if len(pcs) > n: pcs = [p for p in pcs if p != (ch.root + 7) % 12][:n]
    res = []
    for r in range(len(pcs)):
        for base in range(lo, hi):
            if base % 12 != pcs[r]: continue
            v = [base]; rest = sorted((p - base) % 12 for p in pcs if p != pcs[r]); v += [base + i for i in rest]
            if v[-1] <= hi: res.append(v)
            if len(v) >= 4:
                d = sorted(v[:-2] + [v[-1], v[-2] - 12])
                if d[0] >= lo and d[-1] <= hi: res.append(d)
    return res

def lead_voices(chords, lo, hi, n=4):
    out, prev, mid = [], None, (lo + hi) / 2
    for ch in chords:
        vs = voicings(ch, lo, hi, n) or voicings(ch, lo - 5, hi + 5, n); assert vs, ch.name
        def cost(v):
            c = abs(sum(v) / len(v) - mid) * .7
            if prev: a, b = (v, prev) if len(v) >= len(prev) else (prev, v); c += sum(min(abs(x - y) for y in b) for x in a) + abs(v[-1] - prev[-1]) * .5
            c += sum(3 for x, y in zip(v, v[1:]) if y - x == 1 and y == v[-1])          # no semitone at the top
            return c
        prev = min(vs, key=cost); out.append(prev)
    return out

class Song:
    def __init__(s, id, zh, en, szh, sen, bpm, col, scene, lv, swing=0, scale=('a', 'min')):
        s.id, s.name, s.style, s.bpm, s.col, s.scene, s.lv, s.swing = id, (zh, en), (szh, sen), bpm, col, scene, lv, swing
        s.secs, s.bars, s.ev, s.tr, s.main, s.autos, s.harmony = [], 0, defaultdict(list), {}, [], {}, []
        s.root = PC[scale[0][0]] + (scale[0][1:] == '#') - (scale[0][1:] == 'b'); s.minor = 'min' in scale[1]; s.scale = [(s.root + i) % 12 for i in SC[scale[1]]]; s.end = 2.4; s.tape = []; s.up = None; s.late = False
    def sec(s, kind, bars, e): b = s.bars; s.secs.append((b * 4, bars * 4, kind, e)); s.bars += bars; return b
    def t(s, name, patch, lvl, **kw): s.tr[name] = dict(patch=patch, lvl=lvl, **kw)
    def add(s, name, at, ln, midi, vel, **o): assert name in s.tr, name; s.ev[name].append([at, ln, midi, vel, o])
    def mel(s, names, bar, text, main=False, oct=0, vel=.85, **o):
        """names: one track or several that play in unison"""
        out = []
        for i, b in enumerate(text.split('|')):
            at = (bar + i) * 16
            for tok in b.split():
                n, _, l = tok.partition('/'); l = int(l)
                if n != 'r':
                    ac = n.endswith('!'); m = note(n.rstrip('!')) + 12 * oct; v = vel + (.1 if ac else 0) + (.04 if at % 4 == 0 else 0); out.append((at, l, m, v))
                    for nm in names.split(): s.add(nm, at, l, m, v, **o)
                at += l
            assert at == (bar + i) * 16 + 16, (s.id, text, b, at - (bar + i) * 16)
        if main: s.main += [(a, l, m) for a, l, m, v in out]
        return out
    def harm(s, name, notes, steps, vel=.8, **o):
        """the same line some steps of the scale higher or lower"""
        for a, l, m, v in notes:
            d = steps; p = m
            while d:
                p += 1 if d > 0 else -1
                if p % 12 in s.scale: d -= 1 if d > 0 else -1
            pcs = s.at(a).pcs                                                # no rubbing against the chord: half a step beside one of its notes moves onto it
            if p % 12 not in pcs and l > 1:
                if (p - 1) % 12 in pcs: p -= 1
                elif (p + 1) % 12 in pcs: p += 1
            s.add(name, a, l, p, v * vel, **o)
    def chords(s, bar, text): s.harmony += [(bar * 16 + a, l, c) for a, l, c in prog(text)]
    def at(s, pos):
        for a, l, c in s.harmony:
            if a <= pos < a + l: return c
        return s.harmony[-1][2]
    def hits(s, pat, bar, n):
        ps = [p.replace(' ', '') for p in pat.split('|')]; assert all(len(p) == 16 for p in ps), (s.id, pat)
        line = ''.join(ps[i % len(ps)] for i in range(n)); i = 0
        while i < len(line):
            c = line[i]
            if c in '.-': i += 1; continue
            j = i + 1
            while j < len(line) and line[j] == '-': j += 1
            yield bar * 16 + i, j - i, c; i = j
    def ch(s, name, bar, n, pat, lo=55, hi=76, vel=.75, k=4, strum=0, **o):
        """chords in a rhythm: x hit, o soft, p = already the chord that comes 2 steps later, - held"""
        h = [(a, c) for a, l, c in s.harmony if bar * 16 <= a < (bar + n) * 16 + 16]; v = dict(zip([a for a, c in h], lead_voices([c for a, c in h], lo, hi, k))); ks = sorted(v)
        for at, l, c in s.hits(pat, bar, n):
            p = min(at + (2 if c == 'p' else 0), (bar + n) * 16 + 15); a = max([q for q in ks if q <= p] or ks[:1]); cuts = [at] + [q for q in ks if p < q < at + l] + [at + l]      # a held chord changes with the harmony
            for x, y in zip(cuts, cuts[1:]):
                for i, m in enumerate(v[a if x == at else x]): s.add(name, x, y - x, m, vel * (.62 if c == 'o' else 1), **o, **({'late': i * strum} if strum else {}))
    def arp(s, name, bar, n, pat, lo=60, hi=79, vel=.7, k=4, ln=None, **o):
        """digits are the notes of the chord from low to high, above the last one it goes on an octave higher"""
        h = [(a, c) for a, l, c in s.harmony if bar * 16 <= a < (bar + n) * 16]; v = dict(zip([a for a, c in h], lead_voices([c for a, c in h], lo, hi, k))); ks = sorted(v)
        for at, l, c in s.hits(pat, bar, n):
            w = v[max(q for q in ks if q <= at)]; d = int(c); s.add(name, at, ln or l, w[d % len(w)] + 12 * (d // len(w)), vel + (.12 if at % 4 == 0 else 0), **o)
    def bass(s, name, bar, n, pat, lo=28, vel=.85, **o):
        """r root, R octave up, 5 fifth, 3 third, 7 seventh, p root of the chord 2 steps later, a = half a step under the next root"""
        for at, l, c in s.hits(pat, bar, n):
            ch = s.at(at + (2 if c == 'p' else 0)); r = lo + (ch.bass - lo) % 12
            if c == 'a': q = lo + (s.at(at + l).bass - lo) % 12 - 1; m = q + 12 if q < lo else q
            else:
                iv = {i % 12 for i in ch.iv}; third = 3 if 3 in iv else 5 if 5 in iv and 4 not in iv else 4; sev = 11 if 11 in iv else 10 if 10 in iv else 9; fif = 6 if 6 in iv and 7 not in iv else 7
                rr = lo + (ch.root - lo) % 12; m = {'r': r, 'p': r, 'R': r + 12, '5': rr + fif, '3': rr + third, '7': rr + sev, 's': r}[c]
            nx = [q for q, _, x in s.harmony if at < q < at + l and x.bass != ch.bass] if c in 'rs' else []
            if nx: s.add(name, nx[0], at + l - nx[0], lo + (s.at(nx[0]).bass - lo) % 12, vel, **o); l = nx[0] - at
            s.add(name, at, l, m, vel, **o)
    def drum(s, name, bar, n, pat, vel=1., midi=60, **o):
        for i, p in enumerate(pat.split('|')): pass
        ps = [p.replace(' ', '') for p in pat.split('|')]; assert all(len(p) == 16 for p in ps), (s.id, name, pat)
        for b in range(n):
            for i, c in enumerate(ps[b % len(ps)]):
                if c != '.': s.add(name, (bar + b) * 16 + i, 1, midi + (int(c) if c.isdigit() else 0), vel * {'x': 1, 'o': .55, 'X': 1.12, ',': .3}.get(c, 1), **o)
    def cut(s, names, a, b=None, bar=0):
        """silence from step a to b of a bar (also shortens what still sounds)"""
        a += bar * 16; b = a + 16 - a % 16 if b is None else b + bar * 16
        for n in (list(s.tr) if names == '*' else names.split()):
            keep = []
            for e in s.ev[n]:
                if a <= e[0] < b: continue
                if e[0] < a < e[0] + e[1]: e[1] = a - e[0]
                keep.append(e)
            s.ev[n] = keep
        if names == '*': s.main = [m for m in s.main if not a <= m[0] < b]
    def auto(s, name, what, pts): s.autos.setdefault(name, {})[what] = [(b * 16, v) for b, v in pts]
    def raise_(s, bar, k):
        """everything from bar on is k half steps higher (call it last)"""
        a = bar * 16; s.up = (bar * 4, k); s.main = [(x, l, m + (k if x >= a else 0)) for x, l, m in s.main]
        for n, evs in s.ev.items():
            if s.tr[n].get('bus') in ('drum', 'fx'): continue
            for e in evs:
                if e[0] >= a: e[2] += k
        for i, (x, l, c) in enumerate(s.harmony):
            if x >= a: d = copy(c); d.root = (c.root + k) % 12; d.bass = (c.bass + k) % 12; d.pcs = [(p + k) % 12 for p in c.pcs]; s.harmony[i] = (x, l, d)
    # ---- what the page needs
    def sec_t(s, st):
        i = int(st); f = st - i; d = lambda k: s.swing if k % 2 else 0
        return (st + d(i) * (1 - f) + d(i + 1) * f) * 15 / s.bpm
    def grids(s):
        n = s.bars * 16; g = {}
        def line(pre, thr=.62):
            a = ['.'] * n
            for nm, evs in s.ev.items():
                if nm.rstrip('0123456789') not in pre or s.tr[nm].get('nogrid'): continue
                for at, l, m, v, o in evs:
                    if at < n: c = 'x' if v >= thr else 'o'; a[int(at)] = 'x' if 'x' in (c, a[int(at)]) else 'o'
            return ''.join(a)
        g['k'] = line(('kick',)); g['s'] = line(('snare', 'clap')); g['h'] = line(('hat', 'ohat', 'ride', 'shaker'))
        ms = [x for x in sorted(s.main) if x[0] < n]; lo, hi = min(x[2] for x in ms), max(x[2] for x in ms); a = ['.'] * n
        for i, (at, l, m) in enumerate(ms):
            k = m - lo if hi - lo <= 25 else round((m - lo) * 25 / (hi - lo)); a[at] = chr(97 + k); e = min(at + l, ms[i + 1][0] if i + 1 < len(ms) else n, n)
            for j in range(at + 1, e): a[j] = '-'
        g['m'] = ''.join(a); return g
    def js(s):
        g = s.grids(); assert s.bars % 4 == 0; q = lambda t: '{ zh: ' + repr(t[0]) + ', en: ' + (repr(t[1]) if "'" not in t[1] else '"' + t[1] + '"') + ' }'
        r = lambda x: ('%.4f' % x).rstrip('0').rstrip('.')
        ms = [m for a, l, m in s.main if a < s.bars * 16]; lo = f'lo: {min(ms)}, ' if max(ms) - min(ms) < 26 else ''
        o = f"  {{ id: '{s.id}', name: {q(s.name)}, style: {q(s.style)}, bpm: {s.bpm}, beats: {s.bars * 4}, len: {r(s.bars * 240 / s.bpm + s.end)}, swing: {r(s.swing)}, root: {(s.root + (3 if s.minor else 0)) % 12}, {lo}{f'up: [{s.up[0]}, {s.up[1]}], ' if s.up else ''}{'add: 1, ' if s.late else ''}file: 'songs/{s.id}.mp3', scene: '{s.scene}', col: {list(s.col)}, lv: {list(s.lv)},\n    secs: ["
        o += ', '.join(f"{{ at: {a}, n: {n}, kind: '{k}', e: {r(e)} }}" for a, n, k, e in s.secs) + '],\n    grid: { ' + ',\n      '.join(f"{k}: '{v}'" for k, v in g.items()) + ' } }'
        return o
    # ---- checks on paper: does the melody rub against the chords
    def check(s):
        bad = []; tot = on = 0
        for at, l, m in s.main:
            if at >= s.bars * 16: continue
            for x in range(at, at + l, 4):
                c = s.at(x); tot += 1
                if m % 12 in c.pcs: on += 1; continue
                rub = [p for p in c.pcs if (m - p) % 12 == 1]                                   # half a step above a chord note
                if rub and (l >= 3 or at % 8 == 0): bad.append(f'bar {x // 16 + 1}.{x % 16} note {m} over {c.name}, {l} long')
        off = [m for a, l, m in s.main if (m - (s.up[1] if s.up and a >= s.up[0] * 4 else 0)) % 12 not in s.scale]
        return on / tot, bad, len(off)
    def rubs(s):
        """notes of two tracks that sound half a step apart although the chord does not hold both"""
        from collections import Counter
        P = [(a, a + l, m, n) for n, e in s.ev.items() if s.tr[n].get('bus') not in ('drum', 'fx') and s.tr[n]['patch'] != 'sub' for a, l, m, v, o in e]; P.sort(); C = Counter(); ex = {}
        for i, (a, b, m, n) in enumerate(P):
            for a2, b2, m2, n2 in P[i + 1:]:
                if a2 >= b: break
                if n2 == n: continue
                d = min(b, b2) - a2
                if (m - m2) % 12 in (1, 11) and abs(m - m2) < 25 and d >= 2:
                    c = s.at(a2)
                    if m % 12 in c.pcs and m2 % 12 in c.pcs: continue
                    k = tuple(sorted((n, n2))); C[k] += d; ex.setdefault(k, f'bar {a2 // 16 + 1}.{a2 % 16} {m}/{m2} on {c.name}')
        return [(k, v, ex[k]) for k, v in C.most_common(14)]
