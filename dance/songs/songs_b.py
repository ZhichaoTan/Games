"""Scores of the last four songs."""
from comp import Song
from songs_a import kit, fx, lift, end

def roof():
    S = Song('roof', '天台信号', 'Rooftop Signal', '浩室', 'House', 126, ('#25e0ff', '#58e08a'), 'rooftop', (2, 5, 7), scale=('c', 'min'))
    kit(S, 'house', 'tight', kick=-14, clap=-18.5, ohat=-23.5, shaker=-29); fx(S, -24)
    S.t('rim', 'rim', -27, pan=.35, rev=.2, bus='drum', nogrid=1); S.t('conga', 'conga', -26, pan=-.35, rev=.15, bus='drum'); S.t('ride', 'ride', -30, pan=.25, bus='drum')
    S.t('bass', 'bass_house', -15.5, sc=.65); S.t('pno', 'piano', -19, rev=.16, sc=.35, w=1.2, hp=140); S.t('org', 'organ', -22.5, rev=.14, sc=.4); S.t('pad', 'pad', -23.5, rev=.35, sc=.7, w=1.4); S.t('pluck', 'pluck', -20, rev=.25, dly=.28, cut=3800); S.t('vox', 'vox', -18.5, rev=.26, dly=.2, syl='oh ye ah oh'); S.t('vox2', 'vox', -24.5, rev=.38, syl='oh', w=1.5); S.t('str', 'strings', -23.5, rev=.35, w=1.3, sc=.5); S.t('acid', 'acid', -24, rev=.15, dly=.2, pan=-.25)
    I, V, P, C, B, Q, D, O = S.sec('intro', 4, .45), S.sec('verse', 8, .55), S.sec('pre', 4, .65), S.sec('chorus', 8, .92), S.sec('break', 8, .4), S.sec('pre', 4, .7), S.sec('chorus', 8, 1), S.sec('outro', 4, .7)
    vc = 'Cm9 | Cm9 | Abmaj7 | Bb6'; cc = 'Abmaj7 | Bb | Gm7 | Cm9 | Abmaj7 | Bb | Gm7 | Cm9'
    S.chords(I, vc); S.chords(V, vc + '|' + vc); S.chords(P, 'Fm9 | Gm7 | Abmaj7 | Bb'); S.chords(C, cc); S.chords(B, 'Abmaj9 | Gm7 | Fm9 | Cm9 | Abmaj9 | Gm7 | Fm9 | Bb'); S.chords(Q, 'Fm9 | Gm7 | Abmaj7 | G7sus4 G7'); S.chords(D, cc); S.chords(O, vc); S.chords(S.bars, 'Cm9')
    hook = 'c5/3 eb5/3 g5/4 f5/2 eb5/2 c5/2 | d5/3 f5/3 g5/4 f5/2 d5/2 r/2 | bb4/3 d5/3 f5/4 eb5/2 d5/2 bb4/2 | c5/3 d5/3 eb5/4 g5/2 r/4 | c5/3 eb5/3 g5/4 bb5/2 g5/2 eb5/2 | f5/3 g5/3 bb5/4 c6/2 bb5/2 g5/2 | f5/3 d5/3 bb4/4 d5/2 f5/2 d5/2 | eb5/3 d5/3 c5/4 r/6'
    pr = 'x..x..x...x..x..|..x..x..x..x..x.'
    def four(b, n, k=2):
        S.drum('kick', b, n, 'x...x...x...x...'); S.drum('ohat', b, n, '..x...x...x...x.', .9)
        if k > 0: S.drum('clap', b, n, '....x.......x...'); S.drum('hat', b, n, 'x.oox.oox.oox.oo', .8)
        if k > 1: S.drum('shaker', b, n, 'xoxoxoxoxoxoxoxo'); S.drum('rim', b, n, '...x..x....x..x.', .8)
    # intro
    four(I, 4, 0); S.drum('conga', I, 4, '..0..30...0.3..5', .9, 52); S.drum('rim', I, 4, '...x..x....x..x.', .8); S.mel('pluck', I, 'c5/3 eb5/3 g5/4 f5/2 eb5/2 r/2 | c5/3 eb5/3 g5/4 bb5/2 g5/2 r/2 | c5/3 eb5/3 g5/4 f5/2 eb5/2 r/2 | d5/3 f5/3 g5/4 r/6', main=True, vel=.8); S.auto('pluck', 'cut', [(0, 700), (V, 6000), (99, 6000)]); S.bass('bass', I + 2, 2, '..r.r..r..r.r.r.'); S.drum('clap', I + 3, 1, '....x...x.x.x.xx', .8); lift(S, V, 2)
    # verse
    four(V, 8, 1); S.bass('bass', V, 8, '..r.r..r..r.R.r.|..r.r..r..r.5.7.'); S.ch('org', V, 8, '..x..x....x..x..|..x..x....x.x...', 55, 74, .8); S.drum('conga', V, 8, '..0..30...0.3..5', .8, 52); S.ch('pad', V + 4, 4, 'x---------------', 58, 77, .6)
    S.mel('vox', V, 'r/2 g4/2 c5/3 bb4/1 c5/2 d5/2 eb5/4 | r/2 g4/2 c5/3 bb4/1 g4/6 r/2 | r/2 g4/2 c5/3 d5/1 eb5/2 g5/2 eb5/4 | d5/3 eb5/1 d5/2 bb4/2 g4/4 r/4 | r/2 g4/2 c5/3 bb4/1 c5/2 d5/2 eb5/4 | r/2 g5/2 f5/3 eb5/1 d5/2 eb5/2 c5/4 | r/2 eb5/2 eb5/3 f5/1 g5/2 f5/2 eb5/4 | d5/3 eb5/1 f5/2 d5/2 f5/4 r/4', main=True)
    S.mel('pluck', V + 1, 'r/8 eb5/1 r/1 g5/1 r/1 bb5/2 r/2', vel=.6); S.mel('pluck', V + 3, 'r/12 f5/2 d5/2', vel=.6); S.mel('pluck', V + 5, 'r/14 g5/2', vel=.6); S.drum('shaker', V + 4, 4, 'xoxoxoxoxoxoxoxo')
    # pre
    def pre(P, big):
        S.ch('pno', P, 4, 'x---x---x---x---|x---x---x---x-x-', 58, 77, .66); S.ch('pad', P, 4, 'x---------------', 60, 79, .8); S.drum('kick', P, 3, 'x...x...x...x...|x...x...x...x...|x...x...x.x.x.x.'); S.drum('snare', P, 4, 'x...x...x...x...|x...x...x...x...|x.x.x.x.x.x.x.x.|xxxxxxxxxxxx....', .7); S.drum('clap', P, 2, '....x.......x...'); S.bass('bass', P, 3, 'r---r---r---r---')
        n = S.mel('vox', P, 'c5/3 eb5/3 g5/2 ab5/4 g5/2 eb5/2 | d5/3 f5/3 bb5/2 a5/0 g5/6 r/2 | c6/3 bb5/3 g5/2 eb5/3 g5/3 bb5/2 | '.replace('a5/0 ', '') + ('b4/3 d5/3 f5/2 g5/4 r/4' if big else 'd5/3 f5/3 bb5/2 d5/4 r/4'), main=True); S.harm('vox2', n[:12], -2); S.ch('str', P, 4, 'x---------------', 65, 84, .8)
    pre(P, 0); lift(S, C, 4); S.cut('*', 12, None, P + 3); pre(Q, 1); lift(S, D, 4); S.cut('*', 12, None, Q + 3)
    # chorus
    for X, last in ((C, 0), (D, 1)):
        four(X, 8); n = S.mel('vox pluck', X, hook, main=True, vel=.9); S.harm('vox2', n, -2 if not last else 2, .85); S.ch('pno', X, 8, pr, 60, 79, .9); S.ch('org', X, 8, pr, 55, 74, .6); S.ch('pad', X, 8, 'x---------------', 60, 79, .7); S.bass('bass', X, 8, '..r.r.rr..r.R.r.|..r.r.rr..r.5.a.', vel=.95); S.drum('conga', X, 8, '..0..30...0.3..5', .8, 52); S.drum('snare', X + 7, 1, '........x.xxx.xx', .8); S.drum('snare', X, 7, '....x.......x...', .7)
        S.mel('str', X, 'c6/8 eb6/8 | d6/12 bb5/4 | g5/8 bb5/8 | eb6/16 | c6/8 eb6/8 | f6/8 d6/8 | d6/8 bb5/8 | c6/16', vel=.7)
        if last: S.drum('ride', X, 8, 'x.x.x.x.x.x.x.x.', .8); S.arp('acid', X, 8, '0.20.30.2.0.40.3', 48, 65, .7)
    # break: strings and piano over the roofs
    S.ch('pad', B, 8, 'x---------------', 58, 77, .8); S.ch('pno', B, 8, 'x-----x---x-----', 58, 77, .6); S.ch('str', B + 4, 4, 'x---------------', 63, 82, .75); S.bass('bass', B + 4, 4, 'r---------------', vel=.6); S.drum('hat', B + 4, 4, 'x.o.x.o.x.o.x.o.', .7); S.drum('kick', B + 4, 4, 'x.......x.......', .8); S.drum('snap', B, 8, '....x.......x...', .8)
    S.mel('pluck vox', B, 'g5/6 eb5/2 c5/4 eb5/4 | f5/6 d5/2 bb4/6 r/2 | ab4/4 c5/4 eb5/4 g5/4 | eb5/4 d5/4 c5/6 r/2 | g5/6 bb5/2 c6/4 bb5/4 | g5/4 f5/4 d5/6 r/2 | eb5/4 g5/4 ab5/4 c6/4 | bb5/4 f5/4 d5/6 r/2', main=True, vel=.75); S.auto('pno', 'cut', [(0, 14000), (B - .01, 14000), (B, 2500), (B + 8, 5000), (D - .01, 14000), (99, 14000)])
    # outro
    four(O, 4, 1); S.bass('bass', O, 4, '..r.r.rr..r.R.r.'); S.ch('pno', O, 4, pr, 60, 79, .8); S.mel('pluck', O, 'c5/3 eb5/3 g5/4 f5/2 eb5/2 r/2 | c5/3 eb5/3 g5/4 bb5/2 g5/2 r/2 | c5/3 eb5/3 g5/4 f5/2 eb5/2 r/2 | d5/3 f5/3 g5/4 bb5/4 r/2', main=True, vel=.85); S.add('crash', O * 16, 16, 60, 1); S.drum('clap', O + 3, 1, '....x...x.x.x.x.', .8)
    end(S, 'pno pad', (60, 63, 67, 70, 74), 'bass', 36); S.add('pluck', S.bars * 16, 6, 84, .9); return S

def lamp():
    S = Song('lamp', '长街灯火', 'Lantern Avenue', '国风电子', 'Chinese-style pop', 128, ('#ff5a4d', '#ffc94a'), 'arena', (3, 5, 8), scale=('b', 'min'))
    kit(S, 'punch', 'pop', kick=-14.5, snare=-18, clap=-19); fx(S, -24)
    S.t('taiko', 'taiko', -18.5, rev=.28, bus='drum'); S.t('wood', 'wood', -27, pan=.35, rev=.2, bus='drum'); S.t('gong', 'gong', -26, rev=.3, bus='fx'); S.t('cym', 'smallcym', -29, pan=-.3, rev=.2, bus='drum')
    S.t('bass', 'bass_saw', -15.5, sc=.55); S.t('zheng', 'zheng', -18.5, rev=.24, dly=.14, w=1.2); S.t('zh2', 'zheng', -23.5, rev=.26, pan=-.35, dly=.2); S.t('dizi', 'dizi', -17.5, rev=.26, dly=.16); S.t('erhu', 'erhu', -21, rev=.3, dly=.14, pan=.15); S.t('pipa', 'pipa', -22.5, rev=.2, pan=.35); S.t('pad', 'pad', -24, rev=.35, sc=.6, w=1.4); S.t('syn', 'ssaw', -21, rev=.22, sc=.65, cut=7000, n=7); S.t('str', 'strings', -23, rev=.35, w=1.3, sc=.3); S.t('vox', 'vox', -23.5, rev=.35, syl='ah oh', w=1.4)
    I, V, P, C, B, Q, D, O = S.sec('intro', 4, .35), S.sec('verse', 8, .5), S.sec('pre', 4, .65), S.sec('chorus', 8, .93), S.sec('break', 8, .5), S.sec('pre', 4, .7), S.sec('chorus', 8, 1), S.sec('outro', 4, .7)
    vc = 'Bm7 | Gmaj7 | D | A'; cc = 'Gmaj7 | A6 | Bm7 | D/F# | Em7 | F#m7 | Gmaj7 A6 | Bm7'
    S.chords(I, 'Bm7 | Gmaj7 | Em7 | F#m7'); S.chords(V, vc + '| Bm7 | Gmaj7 | Em7 | F#m7'); S.chords(P, 'Em7 | F#m7 | Gmaj7 | A6'); S.chords(C, cc); S.chords(B, 'Gmaj7 | F#m7 | Em7 | Bm7 | Gmaj7 | A6 | D | F#m7'); S.chords(Q, 'Em7 | F#m7 | Gmaj7 | A6'); S.chords(D, cc); S.chords(O, 'Gmaj7 | A6 | Bm7 | Gmaj7 A6'); S.chords(S.bars, 'Bm7')
    hook = 'd5/2 e5/2 f#5/4 a5/2 f#5/2 e5/2 d5/2 | e5/6 d5/1 e5/1 a4/6 r/2 | b4/2 d5/2 e5/4 f#5/2 e5/2 d5/2 b4/2 | a4/6 b4/1 a4/1 f#4/4 a4/4 | b4/2 d5/2 e5/4 b5/3 a5/1 f#5/2 e5/2 | a5/4 f#5/2 e5/2 f#5/6 r/2 | b5/3 a5/1 f#5/2 d5/2 e5/3 f#5/1 a5/2 e5/2 | f#5/3 e5/1 d5/4 b4/6 r/2'
    # intro: one guzheng, then drums from afar
    S.mel('zheng', I, 'b3/1 d4/1 f#4/1 a4/1 b4/4 d5/2 e5/2 f#5/4 | e5/2 d5/2 b4/8 r/4 | b4/2 d5/2 e5/4 b5/3 a5/1 f#5/2 e5/2 | f#5/6 e5/1 d5/1 b4/1 a4/1 f#4/1 e4/1 c#4/4', main=True); S.ch('pad', I, 4, 'x---------------', 57, 76, .75); S.drum('taiko', I + 2, 2, 'x.......x.......|x...x...x.x.xxxx', .8); S.add('gong', 0, 32, 60, .7); S.drum('wood', I + 2, 2, '....x.......x...'); lift(S, V, 2)
    # verse
    S.mel('zheng', V, 'f#5/3 e5/1 d5/2 b4/2 d5/4 r/2 b4/2 | d5/2 d5/1 e5/1 d5/2 b4/2 a4/4 r/4 | f#4/2 a4/2 b4/2 d5/2 e5/3 d5/1 f#5/4 | e5/3 f#5/1 e5/2 d5/2 e5/4 r/4 | f#5/3 e5/1 d5/2 b4/2 d5/4 r/2 f#5/2 | a5/3 b5/1 a5/2 f#5/2 d5/4 r/4 | b4/2 d5/2 e5/2 g5/2 f#5/3 e5/1 d5/4 | c#5/2 e5/2 f#5/2 a5/2 f#5/4 r/4', main=True)
    S.drum('kick', V, 8, 'x...x...x...x...'); S.drum('clap', V, 8, '....x.......x...'); S.drum('hat', V, 8, 'x.oox.oox.oox.oo', .8); S.bass('bass', V, 8, 'r.r.r.r.r.r.r.r.', vel=.75); S.auto('bass', 'cut', [(0, 700), (V + 4, 900), (V + 8, 1600), (C, 5000), (99, 5000)]); S.ch('pad', V, 8, 'x---------------', 59, 78, .65); S.arp('pipa', V + 4, 4, '0.1.2.3.4.3.2.1.', 62, 79, .6); S.drum('wood', V, 8, '..x...x.....x.x.', .8); S.mel('dizi', V + 3, 'r/8 e5/1 f#5/1 a5/2 b5/4', vel=.6); S.mel('dizi', V + 5, 'r/8 d6/2 b5/2 a5/4', vel=.6); S.drum('ohat', V + 4, 4, '..x...x...x...x.', .7)
    # pre
    def pre(P):
        S.mel('erhu', P, 'b4/4 e5/4 g5/6 f#5/2 | a5/6 f#5/2 e5/4 c#5/4 | d5/4 f#5/4 b5/6 a5/2 | c#6/4 b5/2 a5/2 e5/4 r/4', main=True, vel=.85); S.ch('str', P, 4, 'x---------------', 62, 81, .85); S.arp('zh2', P, 4, '0123456743210123', 57, 74, .65); S.drum('taiko', P, 4, 'x.....x...x.....|x.....x...x.x.x.|x...x...x...x...|x.x.x.x.xxxx....', .95); S.drum('snare', P + 2, 2, 'x...x...x.x.x.x.|xxxxxxxxxxxx....', .65); S.drum('kick', P, 3, 'x...x...x...x...'); S.bass('bass', P, 4, 'r---------------', vel=.8); S.drum('hat', P, 3, 'x.o.x.o.x.o.x.o.', .8)
    pre(P); lift(S, C, 2); S.cut('*', 12, None, P + 3); pre(Q); lift(S, D, 4); S.cut('*', 12, None, Q + 3)
    for X in (C, D): S.add('zh2', X * 16 - 4, 1, 66, .8); S.add('zh2', X * 16 - 3, 1, 69, .85); S.add('zh2', X * 16 - 2, 1, 71, .9); S.add('zh2', X * 16 - 1, 1, 74, .95); S.add('gong', X * 16, 32, 60, .8)
    # chorus
    for X, last in ((C, 0), (D, 1)):
        n = S.mel('dizi zheng', X, hook, main=True, vel=.92); S.harm('erhu' if last else 'vox', n, -2, .85); S.drum('kick', X, 8, 'x...x...x...x...'); S.drum('snare', X, 8, '....x.......x...'); S.drum('clap', X, 8, '....x.......x...'); S.drum('ohat', X, 8, '..x...x...x...x.', .85); S.drum('hat', X, 8, 'xoxoxoxoxoxoxoxo', .75); S.drum('taiko', X, 8, 'x...............|..........x.x.xx', .85); S.drum('cym', X, 8, '..x...x...x...x.', .8)
        S.bass('bass', X, 8, 'r.rr.rr.r.rr.rR.|r.rr.rr.r.rr.ra.', vel=.95); S.ch('syn', X, 8, '..x...x...x...x.', 59, 79, .9); S.ch('pad', X, 8, 'x---------------', 62, 81, .65); S.arp('pipa', X, 8, '0213243502132435', 62, 79, .6)
        S.mel('zh2', X + 1, 'r/8 e5/1 a5/1 b5/1 c#6/1 e6/2 r/2', vel=.7); S.mel('zh2', X + 3, 'r/4 f#5/1 e5/1 d5/1 b4/1 a4/1 b4/1 d5/1 e5/1 f#5/2 a5/2', vel=.65); S.mel('zh2', X + 7, 'r/8 b5/1 a5/1 f#5/1 e5/1 d5/1 b4/1 a4/1 f#4/1', vel=.75); S.drum('snare', X + 7, 1, '....x...x..xx.xx', .85)
        if last: S.ch('str', X, 8, 'x---------------', 66, 85, .7); S.harm('vox', n, 0, .8)
    # break: guzheng solo with running notes
    S.ch('pad', B, 8, 'x---------------', 59, 78, .75); S.drum('taiko', B, 8, 'x.....x...x.....|x.....x...x...x.', .7); S.drum('wood', B, 8, '....x.......x...'); S.bass('bass', B, 8, 'r---------------', vel=.65); S.drum('hat', B + 4, 4, 'x.oox.oox.oox.oo', .7); S.drum('kick', B + 4, 4, 'x.......x.......')
    S.mel('zheng', B, 'd5/2 b4/1 d5/1 e5/2 d5/1 e5/1 f#5/4 a5/2 b5/2 | a5/2 f#5/1 e5/1 f#5/2 c#5/2 e5/6 r/2 | e5/1 f#5/1 g5/1 b5/1 e6/4 d6/1 b5/1 a5/1 g5/1 e5/4 | f#5/2 e5/1 d5/1 b4/2 d5/2 b4/6 r/2 | b5/2 a5/1 b5/1 d6/2 b5/1 a5/1 f#5/2 a5/2 b5/4 | a5/2 e5/1 f#5/1 a5/2 b5/1 a5/1 e5/6 r/2 | f#5/1 a5/1 b5/1 d6/1 e6/2 d6/1 b5/1 a5/1 b5/1 a5/1 f#5/1 d5/4 | e5/2 f#5/2 a5/2 c#6/2 b5/2 a5/2 f#5/4', main=True, vel=.9); S.mel('erhu', B + 1, 'r/10 a5/6 | r/16 | r/10 f#5/6 | r/16 | r/10 c#6/6', vel=.6)
    # outro
    S.mel('dizi zheng', O, 'd5/2 e5/2 f#5/4 a5/2 f#5/2 e5/2 d5/2 | e5/6 d5/1 e5/1 a4/6 r/2 | b4/2 d5/2 e5/4 f#5/2 a5/2 b5/4 | d6/3 b5/1 a5/2 f#5/2 e5/2 f#5/2 a5/2 r/2', main=True, vel=.88); S.drum('kick', O, 4, 'x...x...x...x...'); S.drum('snare', O, 4, '....x.......x...'); S.drum('ohat', O, 4, '..x...x...x...x.', .8); S.bass('bass', O, 4, 'r.rr.rr.r.rr.rR.', vel=.9); S.ch('syn', O, 4, '..x...x...x...x.', 59, 79, .85); S.ch('str', O, 4, 'x---------------', 62, 81, .75); S.drum('taiko', O + 3, 1, 'x...x...x.x.xxx.', .95); S.add('crash', O * 16, 16, 60, 1)
    end(S, 'zheng syn str', (47, 54, 59, 62, 66, 71), 'bass', 35); S.add('gong', S.bars * 16, 32, 60, .9); S.add('dizi', S.bars * 16, 8, 83, .8); return S

def cloud():
    S = Song('cloud', '云端来电', 'Call from the Clouds', '未来贝斯', 'Future bass', 150, ('#8a6bff', '#7fe7ff'), 'arena', (3, 6, 9), scale=('f', 'maj'))
    kit(S, 'punch', 'big', kick=-15, snare=-15.5, clap=-19.5, crash=-24); fx(S, -23); S.end = 3
    S.t('hatr', 'hat', -28, kind='trap', pan=-.2, bus='drum', nogrid=1); S.t('sub', 'sub', -17, sc=.6); S.t('wob', 'ssaw', -17, rev=.2, sc=.75, cut=11000, n=9, w=1.4, wob=1); S.t('stk', 'ssaw', -22, rev=.24, sc=.5, cut=9000, n=7, w=1.3); S.t('pad', 'pad', -23, rev=.4, sc=.5, w=1.4)
    S.t('vox', 'vox', -17, rev=.26, dly=.18, syl='ah ye oh ah wa'); S.t('vox2', 'vox', -23, rev=.4, syl='oh', w=1.5); S.t('chop', 'vox', -21, rev=.3, dly=.28, syl='eh ah oh', w=1.4); S.t('bell', 'bell', -21.5, rev=.35, dly=.3); S.t('pluck', 'pluck', -22.5, rev=.3, dly=.3, cut=5200, pan=.25); S.t('ep', 'ep', -20.5, rev=.25, w=1.3); S.t('lead', 'lead', -21, rev=.25, dly=.2, kind='saw', cut=6000)
    I, V, P, C, B, Q, D, O = S.sec('intro', 4, .35), S.sec('verse', 8, .5), S.sec('pre', 4, .65), S.sec('chorus', 8, .93), S.sec('break', 8, .45), S.sec('pre', 4, .7), S.sec('chorus', 16, 1), S.sec('outro', 4, .5)
    c1 = 'Bbmaj9 | C6 | Am7 | Dm9 | Gm9 | Am7 | Bbmaj9 | Dbmaj7 Eb6'; c2 = 'Bbmaj9 | C6 | Am7 | Dm9 | Gm9 | Am7 | Dbmaj7 Eb6 | Fmaj9'; vc = 'Fmaj9 | Am7 | Dm9 | Bbmaj9'
    S.chords(I, 'Bbmaj9 | C6 | Dm9 | Am7'); S.chords(V, vc + '| Fmaj9 | Am7 | Dm9 | C6'); S.chords(P, 'Bbmaj9 | C6 | Dm9 | C6/E'); S.chords(C, c1); S.chords(B, vc + '| Gm9 | Am7 | Bbmaj9 | C6'); S.chords(Q, 'Bbmaj9 | C6 | Dm9 | C6/E'); S.chords(D, c1 + '|' + c2); S.chords(O, 'Bbmaj9 | C6 | Dm9 | C6'); S.chords(S.bars, 'Fmaj9')
    h1 = 'c5/4 d5/2 f5/6 a5/4 | g5/6 e5/2 g5/2 e5/2 c5/4 | e5/4 c5/2 g5/6 e5/4 | f5/3 e5/3 c5/2 d5/4 r/4 | d5/4 f5/2 a5/6 bb5/4 | c6/6 g5/2 a5/2 g5/2 e5/4 | f5/4 d5/2 f5/6 a5/4 | ab5/4 f5/4 g5/4 bb5/4'
    h2 = 'c5/2 r/2 d5/2 f5/6 a5/2 c6/2 | g5/3 a5/3 g5/2 e5/2 g5/2 c5/4 | e5/2 r/2 c5/2 g5/6 a5/2 g5/2 | f5/3 e5/3 c5/2 d5/4 f5/2 a5/2 | bb5/6 a5/2 f5/4 d5/4 | c6/6 b5/0 a5/2 g5/4 e5/4 | f5/3 ab5/3 c6/2 bb5/3 g5/3 bb5/2 | a5/8 g5/4 r/4'.replace('b5/0 ', '')
    # intro
    S.mel('bell', I, 'f5/2 a5/2 c6/4 d6/2 c6/2 a5/4 | g5/2 a5/2 c6/4 g5/4 e5/4 | f5/2 a5/2 c6/4 d6/2 c6/2 f5/4 | g5/6 e5/2 c5/4 r/4', main=True); S.ch('ep', I, 4, 'x---------------', 57, 76, .7); S.ch('pad', I, 4, 'x---------------', 60, 79, .7); S.auto('pad', 'cut', [(0, 900), (V, 3500), (V + 8, 3500), (C, 10000), (99, 10000)]); S.drum('snap', I + 2, 2, '........x.......'); lift(S, V, 2)
    # verse
    S.mel('vox', V, 'r/4 a4/2 c5/2 e5/4 c5/4 | r/2 c5/2 e5/2 g5/2 e5/6 r/2 | r/4 f5/2 e5/2 c5/4 a4/4 | c5/4 d5/2 c5/2 a4/6 r/2 | r/4 a4/2 c5/2 e5/4 g5/4 | r/2 e5/2 g5/2 a5/2 g5/4 e5/4 | r/4 f5/2 e5/2 f5/4 a5/4 | g5/4 e5/2 d5/2 c5/6 r/2', main=True)
    S.ch('ep', V, 8, 'x-----x---x-----', 57, 76, .75); S.drum('kick', V, 8, 'x.........x.....|x.....x...x.....'); S.drum('snare', V, 8, '........x.......', .75); S.drum('hat', V, 8, 'x.o.x.o.x.o.x.o.', .8); S.drum('hatr', V + 4, 4, '............xxxx|......xx....x.xx', .75); S.bass('sub', V, 8, 'r---------r-----', vel=.8); S.arp('pluck', V + 4, 4, '0.2.4.3.5.4.3.2.', 62, 81, .6); S.mel('chop', V + 3, 'r/8 a5/2 c6/2 a5/1 r/3', vel=.7); S.ch('pad', V + 4, 4, 'x---------------', 60, 79, .6)
    # pre
    def pre(P, big):
        n = S.mel('vox', P, 'd5/4 f5/4 a5/4 f5/4 | e5/4 g5/4 c6/6 r/2 | a5/2 a5/2 a5/2 f5/2 a5/2 a5/2 c6/2 a5/2 | g5/2 g5/2 g5/2 e5/2 c6/4 r/4', main=True); S.harm('vox2', n, -2); S.ch('stk', P, 4, 'x---x---x---x---|x---x---x---x---|x-x-x-x-x-x-x-x-|x-x-x-x-xxxx....', 60, 81, .75); S.auto('stk', 'cut', [(0, 6000), (P, 900), (P + 4, 9000)] if not big else [(0, 6000), (I + 12, 900), (C, 9000), (P - .1, 9000), (P, 900), (P + 4, 9000), (99, 9000)]); S.drum('snare', P, 4, 'x...x...x...x...|x...x...x...x...|x.x.x.x.x.x.x.x.|xxxxxxxxxxxx....', .6); S.drum('kick', P, 3, 'x...x...x...x...|x...x...x...x...|x.x.x.x.x.x.x.x.', .8); S.ch('pad', P, 4, 'x---------------', 62, 81, .7)
    pre(P, 0); lift(S, C, 4); S.cut('*', 12, None, P + 3); pre(Q, 1); lift(S, D, 4); S.cut('*', 12, None, Q + 3)
    for X in (C, D): S.mel('chop', X - 1, 'r/12 c5/1 r/1 c6/2', vel=1); S.add('subdrop', X * 16, 16, 60, .9)
    # drop
    def drop(X, n, mel, fancy):
        m = S.mel('vox', X, mel, main=True, vel=.93); S.mel('lead bell', X, mel, vel=.75); S.harm('vox2', m, -2, .85); S.ch('wob', X, n, 'x-----x-x---x-x-|x-----x-x-x-xxxx' if fancy else 'x-----x-----x---|x-----x---x-x-x-', 58, 82, .9, k=5); S.bass('sub', X, n, 'r-----r-r---r---', vel=.95)
        S.drum('kick', X, n, 'x.....x.......x.|x.....x...x.....'); S.drum('snare', X, n, '........x.......|........x.....,,'); S.drum('clap', X, n, '........x.......'); S.drum('hat', X, n, 'x.o.x.o.x.o.x.o.', .85); S.drum('hatr', X, n, '....xxxx....x.xx|x.xx..xx....xxxx', .85); S.drum('ohat', X, n, '....x.......x...', .8); S.arp('pluck', X, n, '0.2.4.3.5.4.3.2.|4.3.5.4.6.5.4.3.', 64, 81, .6); S.drum('snare', X + n - 1, 1, '....x...x..xx.xx', .8)
    drop(C, 8, h1, 0); S.mel('chop', C + 3, 'r/12 a5/1 r/1 d6/1 r/1', vel=.9); S.mel('chop', C + 5, 'r/10 c6/1 r/1 e5/1 r/1 g5/2', vel=.7)
    drop(D, 8, h1, 1); drop(D + 8, 8, h2, 1); S.add('crash', (D + 8) * 16, 16, 60, 1); S.add('impact', (D + 8) * 16, 16, 60, .8); S.add('revcym', (D + 8) * 16 - 8, 8, 60, .9); S.mel('chop', D + 3, 'r/12 a5/1 r/1 d6/1 r/1', vel=.9); S.mel('chop', D + 11, 'r/8 a5/1 f5/1 d5/1 f5/1 a5/2 r/2', vel=.7); S.ch('pad', C, 8, 'x---------------', 62, 81, .6); S.ch('pad', D, 16, 'x---------------', 62, 81, .7)
    # break
    S.ch('ep', B, 8, 'x-----x---x-----', 57, 76, .75); S.ch('pad', B, 8, 'x---------------', 60, 79, .8); S.mel('bell', B, 'c6/4 a5/2 g5/2 e5/4 g5/4 | e5/4 g5/2 a5/2 g5/6 r/2 | f5/4 a5/2 c6/2 d6/4 c6/4 | a5/4 f5/2 d5/2 c5/6 r/2 | d5/4 f5/2 g5/2 a5/4 bb5/4 | c6/4 a5/2 g5/2 e5/6 r/2 | d6/4 c6/2 a5/2 f5/4 a5/4 | g5/4 c6/2 d6/2 e6/4 r/4', main=True); S.mel('chop', B + 1, 'r/12 e5/1 g5/1 a5/2 | r/16 | r/12 f5/1 a5/1 c6/2', vel=.6); S.drum('snap', B, 8, '........x.......'); S.drum('kick', B + 4, 4, 'x.........x.....'); S.drum('hatr', B + 4, 4, 'x.x.x.x.x.x.xxxx', .7); S.bass('sub', B + 4, 4, 'r---------------', vel=.7); S.arp('pluck', B + 4, 4, '0.2.4.3.5.4.3.2.', 62, 81, .6)
    # outro
    S.mel('bell vox', O, 'c5/4 d5/2 f5/6 a5/4 | g5/6 e5/2 g5/2 e5/2 c5/4 | f5/4 e5/2 f5/6 a5/4 | g5/6 a5/2 g5/4 r/4', main=True, vel=.7); S.ch('ep', O, 4, 'x---------------', 57, 76, .75); S.ch('pad', O, 4, 'x---------------', 60, 79, .8); S.add('crash', O * 16, 24, 60, .9); S.drum('snap', O, 4, '........x.......'); S.bass('sub', O, 4, 'r---------------', vel=.7); S.drum('kick', O, 4, 'x.........x.....', .8); S.add('revcym', S.bars * 16 - 8, 8, 60, .8)
    end(S, 'ep wob', (57, 60, 64, 67, 72), 'sub', 29); S.add('bell', S.bars * 16, 8, 84, .8); return S

def over():
    S = Song('over', '零点超车', 'Midnight Overdrive', '鼓打贝斯', 'Drum and bass', 160, ('#ff3b6b', '#25e0ff'), 'club', (4, 7, 10), scale=('f', 'min'))
    kit(S, 'dnb', 'dnb', kick=-15, snare=-15.5, hat=-26, crash=-25); fx(S, -24)
    S.t('ghost', 'snare', -29, kind='dnb', bus='drum', nogrid=1, pan=.1); S.t('ride', 'ride', -27, pan=.3, bus='drum'); S.t('bass', 'bass_reese', -16, sc=.5); S.t('sub', 'sub', -17, sc=.4); S.t('pad', 'pad', -23, rev=.4, sc=.4, w=1.4); S.t('arp', 'pluck', -22, rev=.25, dly=.3, cut=4600, pan=-.2); S.t('lead', 'lead', -18, rev=.22, dly=.2, kind='saw', cut=7000); S.t('stab', 'ssaw', -21.5, rev=.24, sc=.5, cut=8500, n=7, w=1.3); S.t('vox', 'vox', -20, rev=.3, dly=.2, syl='ah oh ye'); S.t('vox2', 'vox', -24, rev=.4, syl='ah', w=1.5); S.t('ep', 'ep', -21.5, rev=.25, w=1.3); S.t('acid', 'acid', -23, rev=.15, dly=.15, pan=.2)
    I, V, P, C, B, Q, D, O = S.sec('intro', 4, .4), S.sec('verse', 8, .6), S.sec('pre', 4, .65), S.sec('chorus', 16, .95), S.sec('break', 8, .45), S.sec('pre', 4, .7), S.sec('chorus', 12, 1), S.sec('outro', 4, .85)
    cc = 'Dbmaj7 | Eb6 | Fm7 | Cm7 | Dbmaj7 | Eb6 | Fm7 | Cm7'; c2 = 'Dbmaj7 | Eb6 | Fm7 | Ab | Bbm7 | Cm7 | Dbmaj7 | Eb6'
    S.chords(I, 'Fm9 | Fm9 | Dbmaj7 | Eb6'); S.chords(V, 'Fm7 | Fm7 | Dbmaj7 | Eb6 | Fm7 | Ab | Bbm7 | Cm7'); S.chords(P, 'Dbmaj7 | Eb6 | Fm7 | C7'); S.chords(C, cc + '|' + c2); S.chords(B, 'Dbmaj9 | Cm7 | Bbm9 | Ab | Dbmaj9 | Cm7 | Bbm9 | Eb6'); S.chords(Q, 'Dbmaj7 | Eb6 | Fm7 | C7'); S.chords(D, cc + '| Dbmaj7 | Eb6 | Fm7 | Cm7'); S.chords(O, 'Dbmaj7 | Eb6 | Fm7 | Cm7'); S.chords(S.bars, 'Fm9')
    h1 = 'f5/3 ab5/3 c6/2 r/2 bb5/2 ab5/2 f5/2 | g5/3 bb5/3 eb5/2 r/2 f5/2 g5/2 bb5/2 | ab5/6 g5/2 f5/2 eb5/2 c5/4 | eb5/3 g5/3 f5/2 eb5/4 r/4 | f5/3 ab5/3 c6/2 r/2 db6/2 c6/2 ab5/2 | bb5/3 g5/3 bb5/2 r/2 c6/2 bb5/2 g5/2 | ab5/2 g5/2 f5/2 ab5/2 c6/4 ab5/2 g5/2 | g5/3 eb5/3 bb4/2 c5/6 r/2'
    h2 = 'f5/2 f5/2 ab5/2 f5/2 c6/4 bb5/2 ab5/2 | g5/2 g5/2 bb5/2 g5/2 eb6/4 c6/2 bb5/2 | c6/3 ab5/3 f5/2 ab5/2 g5/2 f5/4 | eb5/3 ab5/3 c6/2 bb5/6 r/2 | db6/4 c6/2 bb5/2 f5/4 ab5/4 | c6/4 bb5/2 g5/2 eb5/4 g5/4 | f5/2 ab5/2 c6/2 db6/2 c6/2 ab5/2 f5/2 ab5/2 | bb5/4 g5/4 eb5/4 r/4'
    k = 'x.........x.....|x.........x..x..'; s = '....x.......x...'; gh = '.......o.o.....o|..o....o.o....oo'; hh = 'x.xox.xox.xox.xo'
    def dnb(b, n, full=1):
        S.drum('kick', b, n, k); S.drum('snare', b, n, s); S.drum('hat', b, n, hh if full else 'x.o.x.o.x.o.x.o.', .85); S.drum('ghost', b, n, gh)
        if full: S.drum('ohat', b, n, '..x...x...x...x.', .7); S.drum('shaker', b, n, 'xoxoxoxoxoxoxoxo', .8)
    # intro
    S.ch('ep', I, 4, 'x-----x---x-----', 60, 79, .7); S.ch('pad', I, 4, 'x---------------', 60, 79, .7); S.mel('arp', I, 'f5/1 c5/1 ab5/1 c5/1 g5/1 c5/1 ab5/1 c5/1 c6/1 c5/1 ab5/1 c5/1 g5/1 c5/1 eb5/1 c5/1 | f5/1 c5/1 ab5/1 c5/1 g5/1 c5/1 ab5/1 c5/1 c6/1 c5/1 bb5/1 c5/1 ab5/1 c5/1 g5/1 c5/1 | f5/1 db5/1 ab5/1 db5/1 c6/1 db5/1 ab5/1 db5/1 f5/1 db5/1 ab5/1 db5/1 c6/1 ab5/1 f5/1 db5/1 | g5/1 eb5/1 bb5/1 eb5/1 c6/1 eb5/1 bb5/1 eb5/1 g5/2 bb5/2 r/4', vel=.75)
    S.mel('vox', I, 'f5/4 ab5/4 c6/8 | bb5/4 ab5/4 g5/8 | f5/4 ab5/4 c6/4 ab5/4 | g5/4 bb5/4 eb5/4 r/4', main=True, vel=.65); S.auto('arp', 'cut', [(0, 700), (V, 6000), (99, 6000)]); S.drum('hat', I, 4, 'x.o.x.o.x.o.x.o.', .7); S.drum('snare', I + 3, 1, '........x.xxxxxx', .7); lift(S, V, 4)
    # verse
    dnb(V, 8, 0); S.bass('bass', V, 8, 'r-----r---r-r---|r-----r-----r-a-', lo=29); S.bass('sub', V, 8, 'r-----r---r-r---', lo=29); S.ch('ep', V, 8, 'x-----x---x--x--', 60, 79, .7); S.arp('arp', V + 4, 4, '0121324301213243', 60, 79, .6)
    S.mel('vox', V, 'c5/3 c5/3 eb5/2 f5/4 r/2 eb5/2 | f5/3 ab5/3 g5/2 f5/4 r/4 | ab5/3 f5/3 db5/2 f5/4 r/2 f5/2 | g5/3 f5/3 eb5/2 bb4/4 r/4 | c5/3 c5/3 eb5/2 f5/4 r/2 g5/2 | ab5/3 c6/3 ab5/2 eb5/4 r/4 | db5/3 f5/3 ab5/2 bb5/4 ab5/2 f5/2 | g5/4 eb5/4 c5/4 r/4', main=True); S.ch('stab', V + 3, 1, '............x.x.', 60, 79, .7); S.ch('stab', V + 7, 1, '........x..x..x.', 60, 79, .75); S.ch('pad', V + 4, 4, 'x---------------', 60, 79, .6)
    # pre
    def pre(P):
        S.ch('pad', P, 4, 'x---------------', 62, 81, .85); S.ch('stab', P, 4, 'x--x--x---x--x--|x--x--x---x--x--|x-x-x-x-x-x-x-x-|x-x-x-x-x-x-....', 60, 81, .75); S.drum('kick', P, 3, 'x...x...x...x...'); S.drum('snare', P, 4, 'x...x...x...x...|x...x...x...x...|x.x.x.x.x.x.x.x.|xxxxxxxxxxxx....', .62)
        n = S.mel('vox lead', P, 'f5/4 ab5/4 c6/6 ab5/2 | g5/4 bb5/4 eb6/6 r/2 | c6/2 c6/2 ab5/2 c6/2 c6/2 ab5/2 f5/2 ab5/2 | g5/2 g5/2 e5/2 g5/2 c6/4 r/4', main=True, vel=.8); S.harm('vox2', n[:13], -2); S.bass('sub', P, 3, 'r---------------', lo=29, vel=.7)
    pre(P); lift(S, C, 4); S.cut('*', 12, None, P + 3); pre(Q); lift(S, D, 4); S.cut('*', 12, None, Q + 3)
    for X in (C, D): S.drum('snare', X - 1, 1, '..............xx', 1); S.add('subdrop', X * 16, 16, 60, .8)
    # drop
    def drop(X, n, m, last=0):
        dnb(X, n); q = S.mel('lead', X, m, main=True, vel=.92); S.mel('vox', X, m, vel=.7); S.harm('vox2', q, -2, .8); S.bass('bass', X, n, 'r--r--r-..r-r-r-|r--r--r-..r-5-a-', lo=29, vel=.95); S.bass('sub', X, n, 'r--r--r-..r-r-r-|r--r--r-..r-5-a-', lo=29, vel=.9); S.ch('stab', X, n, 'x..x..x.........|..x..x....x..x..', 60, 81, .8); S.arp('arp', X, n, '0121324301213243', 62, 81, .55); S.ch('pad', X, n, 'x---------------', 62, 81, .65); S.drum('snare', X + n - 1, 1, '....x..xx.x.xxxx', .85); S.drum('ride', X, n, 'x...x...x...x...', .8 if last else .5)
    drop(C, 8, h1); drop(C + 8, 8, h2, 1); S.add('crash', (C + 8) * 16, 16, 60, 1); S.add('revcym', (C + 8) * 16 - 8, 8, 60, .9); drop(D, 8, h1, 1); S.arp('acid', D, 12, '0.30.20.4.0.30.2', 41, 60, .75); drop(D + 8, 4, h1.split('|')[4] + '|' + '|'.join(h1.split('|')[5:]), 1); S.add('crash', (D + 8) * 16, 16, 60, 1)
    # break
    S.ch('ep', B, 8, 'x-----x---x-----', 60, 79, .75); S.ch('pad', B, 8, 'x---------------', 60, 79, .85); S.mel('vox', B, 'f5/8 c6/6 ab5/2 | g5/6 eb5/2 c5/6 r/2 | db5/4 f5/4 ab5/4 c6/4 | bb5/4 ab5/4 eb5/6 r/2 | f5/8 c6/6 db6/2 | c6/4 bb5/4 g5/6 r/2 | f5/4 ab5/4 bb5/4 db6/4 | c6/4 bb5/4 g5/6 r/2', main=True, vel=.8); S.arp('arp', B, 8, '0.2.1.3.2.4.3.5.', 62, 81, .6); S.drum('kick', B, 8, 'x...............|x.........x.....'); S.drum('snare', B, 8, '........x.......', .8); S.drum('hat', B, 8, 'x.o.x.o.x.o.x.o.', .7); S.bass('sub', B, 8, 'r---------------', lo=29, vel=.75)
    # outro
    drop(O, 4, 'f5/3 ab5/3 c6/2 r/2 bb5/2 ab5/2 f5/2 | g5/3 bb5/3 eb5/2 r/2 f5/2 g5/2 bb5/2 | ab5/2 g5/2 f5/2 ab5/2 c6/4 ab5/2 g5/2 | g5/3 eb5/3 bb5/2 c6/4 r/4', 1); S.cut('*', 13, None, O + 3); S.add('crash', O * 16, 16, 60, 1)
    end(S, 'stab ep', (53, 60, 63, 68, 72, 79), 'bass', 29); S.add('sub', S.bars * 16, 8, 29, .9); S.add('lead', S.bars * 16, 8, 84, .8); return S

def lobby():
    """eight quiet bars for the menus; render.py plays them three times and cuts out the middle, so the loop has no seam"""
    S = Song('lobby', '大厅', 'Lobby', '', '', 92, ('#8a6bff', '#25e0ff'), 'club', (1, 1, 1), scale=('c', 'maj')); kit(S, 'soft', 'tight', kick=-18, snare=-23, hat=-29, snap=-24)
    S.t('bass', 'bass_house', -18.5, sc=.2); S.t('ep', 'ep', -18.5, rev=.25, w=1.3, cho=.5); S.t('pad', 'pad', -25, rev=.4, w=1.4); S.t('bell', 'bell', -23.5, rev=.35, dly=.3); S.t('mar', 'marimba', -24, rev=.25, dly=.2, pan=.25); S.t('chop', 'vox', -29, rev=.4, dly=.3, syl='oo ah', w=1.4)
    for r in range(3):
        b = S.sec('verse', 8, .5); S.chords(b, 'Fmaj9 | Em7 | Dm9 | Cmaj9 | Fmaj9 | G6 | Am9 | Gm9 C13'); S.ch('ep', b, 8, 'x-----x---.x----|x---..x-----o---', 55, 76, .7); S.ch('pad', b, 8, 'x---------------', 57, 76, .7); S.bass('bass', b, 8, 'r-----r---5-..a-', vel=.8); S.drum('kick', b, 8, 'x.....x...x.....', .85); S.drum('snap', b, 8, '....x.......x...'); S.drum('hat', b, 8, 'x.oox.o.x.oox.oo', .75); S.arp('mar', b, 8, '0.2.1..3..2.4.3.', 64, 83, .55)
        S.mel('bell', b, 'e5/4 g5/2 a5/6 r/4 | g5/3 e5/3 d5/4 r/6 | f5/4 a5/2 c6/6 a5/2 r/2 | g5/6 e5/4 r/6 | a5/4 g5/2 e5/6 r/4 | d5/3 e5/3 g5/4 b5/4 r/2 | c6/6 b5/2 g5/4 e5/4 | f5/4 d5/4 e5/6 r/2', main=True, vel=.7); S.mel('chop', b + 3, 'r/10 e5/2 g5/4 | r/16 | r/16 | r/16 | r/10 a5/2 g5/4', vel=.6)
    return S
