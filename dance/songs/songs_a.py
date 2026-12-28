"""Scores of the first four songs (see comp.py for the notation, synth.py for the names of the sounds)."""
from comp import Song

def kit(S, kk='punch', sk='pop', hk='tight', **lv):
    """the drum tracks every song has, with their place in the mix (lvl = loudness while they play)"""
    L = dict(kick=-15.5, snare=-17.5, clap=-19.5, hat=-27, ohat=-26, crash=-25, shaker=-31, tom=-20, perc=-25, snap=-24); L.update(lv)
    S.t('kick', 'kick', L['kick'], kind=kk, bus='drum'); S.t('snare', 'snare', L['snare'], kind=sk, rev=.16, bus='drum'); S.t('clap', 'clap', L['clap'], rev=.2, bus='drum')
    S.t('hat', 'hat', L['hat'], kind=hk, pan=.18, bus='drum'); S.t('ohat', 'ohat', L['ohat'], pan=-.15, bus='drum'); S.t('crash', 'crash', L['crash'], rev=.2, bus='drum'); S.t('shaker', 'shaker', L['shaker'], pan=-.4, bus='drum')
    S.t('tom', 'tom', L['tom'], rev=.15, bus='drum'); S.t('snap', 'snap', L['snap'], rev=.25, bus='drum')
def fx(S, lvl=-24):
    for n in ('riser', 'down', 'impact', 'revcym', 'subdrop'): S.t(n, n, lvl + (3 if n == 'impact' else 0) - (4 if n == 'down' else 0), rev=.25, bus='fx')
def lift(S, bar, n=2):
    """noise that rises into bar, a reversed cymbal, and the hit on its first beat"""
    S.add('riser', (bar - n) * 16, n * 16, 60, .9); S.add('revcym', bar * 16 - 8, 8, 60, .9); S.add('impact', bar * 16, 32, 60, 1); S.add('crash', bar * 16, 16, 60, 1); S.add('down', bar * 16, 24, 60, .8)
def end(S, chord_tracks, notes, bass, m):
    """last hit on the beat after the last bar"""
    a = S.bars * 16
    for t in chord_tracks.split(): [S.add(t, a, 8, n, .95) for n in notes]
    S.add(bass, a, 8, m, .95); S.add('kick', a, 1, 60, 1); S.add('crash', a, 24, 60, 1); S.add('impact', a, 32, 60, .9)

def heat():
    S = Song('heat', '热浪以南', 'South of Summer', '拉丁 雷鬼顿', 'Latin reggaeton', 96, ('#ff8a3d', '#ff3d8b'), 'sunset', (1, 3, 5), scale=('a', 'min'))
    kit(S, 'punch', 'tight', kick=-15, snare=-18.5); fx(S)
    S.t('rim', 'rim', -25, pan=-.25, rev=.15, bus='drum', nogrid=1); S.t('conga', 'conga', -23, pan=.35, rev=.15, bus='drum'); S.t('timb', 'timbale', -26, pan=-.4, rev=.25, bus='drum'); S.t('cow', 'cowbell', -31, pan=.45, rev=.2, bus='drum')
    S.t('bass', 'bass_808', -16, sc=.45); S.t('gtr', 'nylon', -23.5, pan=-.35, rev=.2); S.t('mar', 'marimba', -19.5, pan=.1, rev=.22, dly=.12); S.t('pluck', 'pluck', -20.5, rev=.2, dly=.18, cut=3200)
    S.t('vox', 'vox', -18.5, rev=.22, dly=.14, syl='na ye ah ye oh'); S.t('vox2', 'vox', -25, rev=.35, syl='oh', w=1.3, pan=-.2); S.t('pad', 'pad', -26, rev=.35, sc=.5); S.t('flute', 'flute', -21, rev=.3, dly=.2, pan=.2); S.t('brass', 'brass', -22, rev=.2)
    I, V, P, C, B, D = S.sec('intro', 4, .35), S.sec('verse', 8, .5), S.sec('pre', 4, .65), S.sec('chorus', 8, .92), S.sec('break', 4, .45), S.sec('chorus', 8, 1)
    vc = 'Am7 | Fmaj7 | Dm7 | E7'; cc = 'Fmaj7 | G6 | Am7 | C/E | Fmaj7 | G6 | Am7 | Em7'
    S.chords(I, vc); S.chords(V, vc + '|' + vc); S.chords(P, 'Dm9 | Em7 | Fmaj7 | G'); S.chords(C, cc); S.chords(B, 'Dm9 | Fmaj7 | Am7 | E7'); S.chords(D, cc)
    hook = 'a4/3 c5/3 e5/2 d5/3 c5/3 a4/2 | b4/3 d5/3 g5/2 e5/6 r/2 | e5/3 e5/3 g5/2 e5/3 d5/3 c5/2 | d5/3 e5/3 c5/2 r/8 | a4/3 c5/3 e5/2 d5/3 c5/3 a4/2 | b4/3 d5/3 g5/2 a5/4 g5/2 e5/2 | e5/2 g5/2 a5/2 g5/2 e5/3 d5/3 c5/2 | b4/3 d5/3 e5/2 r/8'
    dem = 'x...x...x...x...'; dems = '...x..x....x..x.'
    # intro
    S.mel('mar', I, 'a4/3 c5/3 e5/2 d5/3 c5/3 a4/2 | c5/3 a4/3 f4/2 r/8 | a4/3 d5/3 f5/2 e5/3 d5/3 a4/2 | b4/3 g#4/3 e5/2 r/8', main=True); S.ch('gtr', I, 4, 'x..x..x...x..x..', 52, 72); S.drum('rim', I, 4, dems, .7); S.drum('conga', I, 4, '..0.0.3...0.3.0.', .8, 50); S.drum('shaker', I, 4, 'x.o.x.o.x.o.x.o.', .7); S.drum('kick', I + 2, 2, dem); S.ch('pad', I, 4, 'x---------------', 57, 74, .6)
    S.drum('snare', I + 3, 1, '........x.x.xxxx', .7); lift(S, V, 1)
    # verse
    S.mel('vox', V, 'r/2 e4/2 a4/2 a4/1 b4/1 c5/3 b4/1 a4/4 | r/2 a4/2 c5/2 c5/1 d5/1 c5/3 a4/1 g4/4 | r/2 f4/2 a4/2 a4/1 c5/1 d5/3 c5/1 a4/4 | b4/3 b4/1 a4/2 g#4/2 b4/6 r/2 | r/2 e4/2 a4/2 c5/2 e5/3 d5/1 c5/4 | r/2 c5/2 c5/2 d5/1 e5/1 c5/3 a4/1 c5/4 | r/2 d5/2 d5/2 e5/1 f5/1 e5/3 d5/1 a4/4 | g#4/2 b4/2 d5/2 b4/2 e5/6 r/2', main=True)
    S.drum('kick', V, 8, dem); S.drum('snare', V, 8, dems, .8); S.drum('hat', V, 8, 'x.o.x.o.x.o.x.o.', .8); S.bass('bass', V, 8, 'r-----r---r-r---'); S.ch('gtr', V, 8, 'x..x..x...x..x..|x..x..x...x.x.x.', 52, 72, .7); S.drum('conga', V + 4, 4, '..0.0.3...0.3.0.', .8, 50); S.drum('shaker', V + 4, 4, 'xooxxoxoxooxxoxo', .7); S.drum('cow', V + 4, 4, 'x.....x...x.....', .7)
    S.mel('mar', V + 3, 'r/8 e5/2 d5/2 b4/2 g#4/2', vel=.7); S.mel('mar', V + 7, 'r/8 e5/1 e5/1 f5/1 e5/1 d5/2 b4/2', vel=.7); S.mel('flute', V + 5, 'r/12 a5/2 g5/2 | a5/12 r/4', vel=.6)
    # pre
    S.mel('vox', P, 'd5/4 f5/4 e5/6 r/2 | e5/4 g5/4 d5/6 r/2 | a5/3 a5/3 g5/2 f5/3 e5/3 c5/2 | d5/3 d5/3 b4/2 d5/2 g5/2 r/4', main=True); S.ch('pad', P, 4, 'x---------------', 57, 76, .8); S.ch('gtr', P, 4, 'x.x.x.x.x.x.x.x.', 55, 74, .65); S.drum('kick', P, 3, dem + '|' + dem + '|x...x...x.x.x.x.'); S.drum('clap', P, 2, '....x.......x...', .9); S.drum('snare', P + 2, 2, 'x...x...x.x.x.x.|xxxxxxxxxxxx....', .7); S.bass('bass', P, 3, 'r-------r-------'); S.bass('bass', P + 3, 1, 'r-------........'); S.drum('hat', P, 3, 'x.o.x.o.x.o.x.o.', .8)
    S.harm('vox2', S.mel('mar', P + 2, 'a5/3 a5/3 g5/2 f5/3 e5/3 c5/2 | d5/3 d5/3 b4/2 d5/2 g5/2 r/4', vel=.6), -2); lift(S, C); S.cut('kick bass pad gtr hat', 12, None, P + 3)
    # chorus
    for X, last in ((C, 0), (D, 1)):
        n = S.mel('vox pluck mar', X, hook, main=True, vel=.9); S.harm('vox2', n[:12 if not last else None], -2, .9)
        S.drum('kick', X, 8, dem); S.drum('snare', X, 8, dems); S.drum('clap', X, 8, '...x..x....x..x.', .8); S.drum('hat', X, 8, 'x.o.x.oox.o.x.o.', .9); S.drum('ohat', X, 8, '..x...x...x...x.', .7); S.drum('shaker', X, 8, 'xooxxoxoxooxxoxo', .8); S.drum('conga', X, 8, '..0.0.3...0.3.0.|..0.0.3.0.0.3.35', .9, 50)
        S.bass('bass', X, 8, 'r--r--r---r-r-5-|r--r--r---r-r-p-', vel=.95); S.ch('gtr', X, 8, 'x..x..x...x..x..', 55, 74, .75); S.ch('pad', X, 8, 'x---------------', 60, 79, .8); S.ch('brass', X + 3, 1, '........x..x..x.', 60, 79, .8); S.ch('brass', X + 7, 1, '........x.x.x...', 60, 79, .85)
        S.mel('flute', X + 3, 'r/8 e5/2 g5/2 a5/2 g5/2', vel=.75); S.mel('flute', X + 7, 'r/8 b5/1 a5/1 g5/2 e5/4', vel=.75); S.drum('timb', X + 3, 1, '............5.30', .9, 60); S.drum('timb', X + 7, 1, '........0033557.', .9, 60)
        if last: S.drum('cow', X, 8, 'x..x..x...x.x...', .8); S.ch('brass', X, 7, 'x..x..x.........|................', 60, 79, .7)
    # break
    S.mel('flute', B, 'a5/6 g5/2 f5/4 e5/4 | c5/6 e5/2 f5/4 a5/4 | g5/6 e5/2 c5/4 d5/4 | e5/6 d5/2 b4/4 r/4', main=True, vel=.8); S.ch('gtr', B, 4, 'x.o.x.o.x.o.x.o.', 52, 72, .7); S.drum('rim', B, 4, dems, .7); S.drum('conga', B, 4, '..0.0.3.0.0.3.35', .9, 50); S.ch('pad', B, 4, 'x---------------', 57, 76, .75); S.bass('bass', B, 4, 'r---------------', vel=.7); S.drum('snare', B + 3, 1, 'x...x...x.x.xxxx', .75); S.drum('shaker', B, 4, 'x.o.x.o.x.o.x.o.', .7); lift(S, D); S.cut('*', 14, None, B + 3); S.add('riser', (D - 2) * 16, 32, 60, .9)
    end(S, 'gtr brass', (57, 64, 69, 72, 76), 'bass', 33); S.add('mar', S.bars * 16, 6, 81, .9); return S

def mart():
    S = Song('mart', '凌晨便利店', 'Corner Store, 3 A.M.', '城市流行', 'City pop', 104, ('#25e0ff', '#ff6fb5'), 'rooftop', (1, 3, 6), scale=('f', 'maj'))
    kit(S, 'soft', 'funk', kick=-16.5, snare=-18, hat=-26.5); fx(S, -27)
    S.t('conga', 'conga', -27, pan=.4, rev=.15, bus='drum'); S.t('tamb', 'tamb', -32, pan=-.35, bus='drum')
    S.t('bass', 'bass_slap', -16, sc=.25); S.t('ep', 'ep', -20.5, rev=.16, w=1.2, cho=.5); S.t('gtr', 'chank', -25, pan=.45, rev=.1); S.t('gtr2', 'chank', -27, pan=-.5, rev=.12, dly=.15); S.t('str', 'strings', -24.5, rev=.35, w=1.3); S.t('brass', 'brass', -21.5, rev=.2)
    S.t('lead', 'lead', -19, rev=.22, dly=.18, kind='soft', cut=3600); S.t('vox', 'vox', -19.5, rev=.24, dly=.15, syl='doo ah wa oh ye'); S.t('vox2', 'vox', -25.5, rev=.35, syl='ah', w=1.4); S.t('bell', 'bell', -27, rev=.35, dly=.25, pan=-.25)
    I, V, P, C, B, D, O = S.sec('intro', 4, .4), S.sec('verse', 8, .5), S.sec('pre', 4, .65), S.sec('chorus', 8, .9), S.sec('break', 4, .6), S.sec('chorus', 8, 1), S.sec('outro', 4, .6)
    vc = 'Fmaj9 | Dm9 | Gm9 | C13'; cc = 'Bbmaj7 | A7 | Dm7 | Cm7 F7 | Bbmaj7 | C9sus4 | Am7 D7b9 | Gm7 C9sus4'
    S.chords(I, 'Bbmaj7 | A7 | Dm7 | C9sus4'); S.chords(V, vc + '| Fmaj9 | Dm9 | Gm9 | C13'); S.chords(P, 'Gm9 | Am7 | Bbmaj7 | C9sus4'); S.chords(C, cc); S.chords(B, 'Dm9 | G13 | Bbmaj7 | C13'); S.chords(D, cc); S.chords(O, 'Bbmaj7 | A7 | Dm7 | C9sus4'); S.chords(S.bars, 'Fmaj9')
    hook = 'r/2 d5/2 f5/2 a5/4 g5/2 f5/2 g5/2 | e5/3 g5/1 r/2 e5/2 c#5/4 r/4 | r/2 d5/2 e5/2 f5/4 e5/2 d5/2 c5/2 | eb5/3 d5/1 c5/2 a4/2 c5/6 r/2 | r/2 d5/2 f5/2 a5/4 g5/2 a5/2 c6/2 | bb5/3 a5/1 g5/2 f5/2 g5/6 r/2 | a5/2 g5/2 e5/2 c5/2 f#5/3 eb5/1 d5/4 | f5/2 d5/2 bb4/2 d5/2 f5/2 g5/2 r/4'
    bd = 'x.....x.x.......|x..x....x.x.....'; bs = '....x.......x...|....x..o....x..o'; hh = 'xoxoxoxoxoxoxoxo'; bl = 'r-r..Rr-.5r-.7R.|r-.r.R.rr-5-7-a-'
    def groove(b, n, full=1):
        S.drum('kick', b, n, bd); S.drum('snare', b, n, bs); S.drum('hat', b, n, 'x.xox.xox.xox.xo' if full else 'x.o.x.o.x.o.x.o.', .85); S.bass('bass', b, n, bl)
        if full: S.drum('ohat', b, n, '..............x.|......x.......x.', .7); S.drum('conga', b, n, '..0..3.0..0.33.0', .8, 52)
    # intro
    S.mel('lead', I, 'r/2 d5/2 f5/2 a5/4 g5/2 f5/2 g5/2 | e5/3 g5/1 r/2 e5/2 c#5/4 r/4 | r/2 d5/2 e5/2 f5/4 e5/2 d5/2 c5/2 | d5/6 r/10', main=True, vel=.8); S.ch('ep', I, 4, 'x-----p---.x--..', 55, 74, .75); S.drum('hat', I, 4, 'x.o.x.o.x.o.x.o.', .75); S.drum('kick', I, 4, 'x.......x.......'); S.drum('snap', I, 4, '....x.......x...'); S.ch('gtr', I + 2, 2, '..x..x.x..x.x..x', 60, 79, .8); S.bass('bass', I, 4, 'r-----r-5---7-a-'); S.mel('brass', I + 3, 'r/8 g4/2 bb4/2 c5/2 d5/2', vel=.8); S.drum('snare', I + 3, 1, '........x..xx.xx', .8); S.add('crash', V * 16, 16, 60, .8); S.add('revcym', V * 16 - 8, 8, 60, .8); S.auto('ep', 'cut', [(0, 900), (I + 3, 9000), (99, 9000)])
    # verse
    groove(V, 8, 0); S.ch('ep', V, 8, 'x-----p---.x--..|x---..x--.x---..', 53, 72, .75); S.ch('gtr', V, 8, '..x..x.x..x.x..x|..x..x.x.xx.x...', 60, 79, .75); S.ch('gtr2', V + 4, 4, 'x...............|x.......x.......', 65, 82, .7)
    S.mel('vox', V, 'r/4 a4/2 c5/2 e5/2 c5/2 r/1 a4/1 g4/2 | a4/6 r/2 r/2 a4/1 c5/1 d5/4 | r/2 d5/2 f5/2 d5/2 bb4/3 a4/1 g4/4 | a4/3 g4/1 e4/2 g4/2 a4/4 r/4 | r/4 a4/2 c5/2 e5/2 f5/2 r/1 e5/1 c5/2 | e5/3 d5/1 r/2 c5/2 d5/4 r/2 f5/2 | f5/3 d5/1 bb4/2 d5/2 f5/4 g5/2 f5/2 | e5/3 d5/1 bb4/2 d5/2 c5/4 r/4', main=True)
    S.mel('bell', V + 1, 'r/2 f5/1 a5/1 c6/2 r/10', vel=.7); S.mel('bell', V + 3, 'r/8 e5/2 a5/2 d6/2 r/2', vel=.7); S.mel('brass', V + 5, 'r/14 a4/1 c5/1 | d5/2 r/14', vel=.65); S.mel('brass', V + 7, 'r/8 e4/1 g4/1 a4/1 bb4/1 c5/2 e5/2', vel=.75); S.ch('str', V + 4, 4, 'x---------------', 60, 77, .6)
    # pre
    S.drum('kick', P, 4, 'x...x...x...x...'); S.drum('snare', P, 3, '....x.......x...|....x.......x.xo'); S.drum('snare', P + 3, 1, 'x..x..x.x.x.xxxx', .85); S.drum('hat', P, 4, 'x.xox.xox.xox.xo', .8); S.bass('bass', P, 4, 'r-r-r-r-r-r-r-a-'); S.ch('ep', P, 4, 'x---------------', 55, 74, .75); S.ch('str', P, 4, 'x---------------', 62, 81, .85); S.ch('gtr', P, 4, 'x.xx.xx.x.xx.xx.', 60, 79, .7)
    n = S.mel('vox', P, 'd5/4 bb4/2 d5/2 f5/6 r/2 | e5/4 c5/2 e5/2 g5/6 r/2 | f5/3 f5/1 f5/2 g5/2 a5/4 g5/2 f5/2 | g5/3 g5/1 g5/2 a5/2 bb5/4 r/4', main=True); S.harm('vox2', n, -2); S.ch('brass', P + 3, 1, '............x.x.', 60, 79, .8); lift(S, C, 2)
    # chorus
    for X, last in ((C, 0), (D, 1)):
        groove(X, 8); S.drum('clap', X, 8, '....x.......x...', .8); S.drum('tamb', X, 8, '..x...x...x...x.'); S.drum('snare', X + 7, 1, '....x...x.xxx.xx', .85); S.drum('tom', X + 7, 1, '.........7..5.20', .9, 48)
        n = S.mel('vox lead', X, hook, main=True, vel=.9); S.harm('vox2', n, -2, .9)
        S.ch('ep', X, 8, 'x-----p---.x--..|x---..x--.x---..', 55, 74, .75); S.ch('gtr', X, 8, '..x..x.x..x.x..x|..x..x.x.xx.x..x', 60, 79, .8); S.ch('gtr2', X, 8, 'x..x..x...x..x..', 64, 82, .65); S.ch('str', X, 8, 'x---------------', 62, 81, .8)
        S.mel('brass', X + 1, 'r/12 g4/1 a4/1 c#5/2', vel=.75); S.mel('brass', X + 3, 'r/8 f5/2 r/2 eb5/1 f5/1 a5/2', vel=.8); S.mel('brass', X + 5, 'r/10 c5/2 d5/2 f5/2', vel=.75); S.mel('brass', X + 7, 'r/12 f5/2 g5/2', vel=.85); S.mel('bell', X + 2, 'r/14 a5/1 c6/1 | r/16', vel=.7)
        if last: S.arp('bell', X, 8, '0.2.4.3.5.4.3.2.', 65, 82, .5)
    # break: the synthesizer plays a solo
    groove(B, 4); S.ch('ep', B, 4, 'x--x--x---x--x--', 55, 74, .8); S.ch('gtr', B, 4, '..x..x.x..x.x..x', 60, 79, .8); S.ch('brass', B, 4, 'x.x.............|............x.x.', 58, 77, .8)
    S.mel('lead', B, 'r/4 d5/1 e5/1 f5/1 a5/1 c6/4 a5/2 g5/2 | b5/3 a5/1 g5/2 e5/2 f5/1 e5/1 d5/2 b4/2 d5/2 | r/2 f5/1 g5/1 a5/2 c6/2 d6/3 c6/1 a5/2 f5/2 | g5/2 a5/1 g5/1 e5/2 d5/2 c5/4 r/4', main=True, vel=.9); S.drum('snare', B + 3, 1, '....x...x..xx.xx', .9); lift(S, D, 1)
    # outro
    groove(O, 4, 0); S.ch('ep', O, 4, 'x-----p---.x--..', 55, 74, .75); S.ch('gtr', O, 4, '..x..x.x..x.x..x', 60, 79, .7); S.ch('str', O, 4, 'x---------------', 62, 81, .7); S.add('crash', O * 16, 16, 60, .8); S.mel('lead', O, 'r/2 d5/2 f5/2 a5/4 g5/2 f5/2 g5/2 | e5/3 g5/1 r/2 e5/2 c#5/4 r/4 | r/2 d5/2 e5/2 f5/4 e5/2 f5/2 a5/2 | g5/4 f5/2 d5/2 g5/4 r/4', main=True, vel=.8); S.ch('brass', O + 3, 1, 'x..x..x.....x.x.', 60, 79, .8); S.drum('snare', O + 3, 1, '........x..x..xx', .9)
    end(S, 'ep str', (57, 60, 64, 67, 72), 'bass', 29); S.add('bell', S.bars * 16, 8, 84, .8); S.add('lead', S.bars * 16, 8, 81, .8); return S

def ball():
    S = Song('ball', '镜球先生', 'Mr. Mirrorball', '电摇摆 迪斯科', 'Electro swing disco', 118, ('#ffe14a', '#ff5a3d'), 'club', (2, 4, 6), swing=.2, scale=('g', 'min'))
    kit(S, 'disco', 'funk', kick=-15, clap=-18.5, ohat=-24); fx(S, -26)
    S.t('tamb', 'tamb', -30, pan=.3, bus='drum'); S.t('wood', 'wood', -28, pan=-.4, rev=.15, bus='drum')
    S.t('bass', 'bass_disco', -15.5, sc=.4); S.t('pno', 'piano', -22, rev=.12, pan=-.15); S.t('brass', 'brass', -18, rev=.16, w=1.2); S.t('mute', 'mutetp', -19, rev=.18, dly=.12); S.t('gtr', 'chank', -25.5, pan=.45, rev=.1); S.t('str', 'strings', -24, rev=.3, w=1.3, sc=.35); S.t('clar', 'clarinet', -20.5, rev=.2, dly=.12, pan=.2)
    S.t('vox', 'vox', -20, rev=.2, dly=.12, syl='ba da doo da'); S.t('vox2', 'vox', -25, rev=.3, syl='ah', w=1.4); S.t('syn', 'ssaw', -23.5, rev=.2, sc=.6, cut=5000)
    I, V, P, C, B, D, O = S.sec('intro', 4, .4), S.sec('verse', 8, .55), S.sec('pre', 4, .65), S.sec('chorus', 8, .92), S.sec('break', 8, .6), S.sec('chorus', 8, 1), S.sec('outro', 4, .75)
    vc = 'Gm6 | Gm6 | Cm7 | D7 | Gm6 | Eb7 | Am7b5 D7 | Gm6'; cc = 'Gm7 | Eb9 | D7 | Gm7 | Cm7 | F9 | Bbmaj7 | D7#9'
    S.chords(I, 'Gm6 | Eb7 | D7 | Gm6'); S.chords(V, vc); S.chords(P, 'Cm7 | Gm7 | Eb7 | D7'); S.chords(C, cc); S.chords(B, 'Gm6 | Gm6 | Eb7 | D7 | Cm7 | Gm6 | Eb7 | D7'); S.chords(D, cc); S.chords(O, 'Gm7 | Eb9 | D7 | Gm7 D7'); S.chords(S.bars, 'Gm6')
    hook = 'g4/2 bb4/2 d5/2 g5/3 r/1 f5/2 d5/2 r/2 | eb5/2 r/2 g5/2 f5/1 eb5/1 db5/4 r/4 | d5/2 f#5/2 a5/2 c6/3 r/1 bb5/2 a5/2 f#5/2 | g5/4 r/4 d5/1 d5/1 d5/2 r/4 | c5/2 eb5/2 g5/2 bb5/3 r/1 a5/2 g5/2 r/2 | a5/2 r/2 g5/2 f5/1 eb5/1 c5/4 r/4 | d5/2 f5/2 a5/2 g5/3 r/1 f5/2 d5/2 r/2 | f#5/1 f#5/1 r/2 a5/2 c6/2 d6/4 r/4'
    def disco(b, n, full=1):
        S.drum('kick', b, n, 'x...x...x...x...'); S.drum('clap', b, n, '....x.......x...'); S.drum('ohat', b, n, '..x...x...x...x.', .8); S.drum('hat', b, n, 'x..ox..ox..ox..o', .85)
        if full: S.drum('snare', b, n, '....x..o....x...|....x..o....x.o.', .9); S.drum('tamb', b, n, 'x.o.x.oox.o.x.oo', .9)
    ob = 'r.R.r.R.r.R.r.R.|r.R.r.R.r.R.5.a.'
    # intro: an old record, then the band
    S.mel('mute', I, 'g4/2 bb4/2 d5/2 g5/3 r/1 f5/2 d5/2 r/2 | eb5/2 r/2 g5/2 f5/1 eb5/1 db5/4 r/4 | d5/2 f#5/2 a5/2 c6/3 r/1 bb5/2 a5/2 f#5/2 | g5/4 r/12', main=True); S.ch('pno', I, 4, '..x...x...x...x.', 55, 74, .75); S.drum('wood', I, 4, 'x..ox...x..ox...'); S.drum('snap', I, 4, '....x.......x...'); S.bass('bass', I, 4, 'r...5...r...5...', vel=.7); S.drum('kick', I + 2, 2, 'x...x...x...x...'); S.drum('snare', I + 3, 1, '........x.xxx.xx', .8); S.auto('mute', 'cut', [(0, 1600), (I + 2, 1800), (I + 4, 9000), (99, 9000)]); S.auto('pno', 'cut', [(0, 1400), (I + 2, 1600), (I + 4, 12000), (99, 12000)]); lift(S, V, 1)
    # verse
    disco(V, 8, 0); S.bass('bass', V, 8, ob); S.ch('pno', V, 8, '..x...x...x...x.|..x...x...x..xx.', 55, 74, .75); S.drum('wood', V, 8, 'x..o....x..o....', .8)
    S.mel('clar vox', V, 'd5/3 bb4/1 g4/2 r/2 d5/3 bb4/1 g4/2 r/2 | e5/3 d5/1 bb4/2 d5/2 g4/4 r/4 | eb5/3 c5/1 g4/2 r/2 eb5/3 d5/1 c5/2 r/2 | c5/3 a4/1 f#4/2 a4/2 d5/4 r/4 | d5/3 bb4/1 g4/2 r/2 d5/2 e5/2 g5/2 r/2 | g5/3 eb5/1 db5/2 eb5/2 bb4/4 r/4 | c5/2 eb5/2 a5/2 g5/2 f#5/2 d5/2 c5/2 a4/2 | bb4/3 a4/1 g4/4 r/8', main=True)
    S.ch('brass', V + 1, 1, '..........x..x..', 60, 79, .7); S.ch('brass', V + 3, 1, '..........x.x...', 60, 79, .75); S.ch('brass', V + 5, 1, '..........x..x..', 60, 79, .75); S.mel('brass', V + 7, 'r/8 g4/2 a4/2 bb4/2 b4/2', vel=.85); S.ch('gtr', V + 4, 4, '..x...x...x.x.x.', 62, 80, .75)
    # pre
    disco(P, 3, 0); S.bass('bass', P, 4, 'r.r.r.r.r.r.r.r.'); S.ch('str', P, 4, 'x---------------', 62, 81, .85); S.ch('pno', P, 4, 'x..x..x...x..x..', 57, 76, .75); S.drum('snare', P + 2, 2, 'x...x...x...x.x.|x.x.x.x.xxxx....', .85)
    n = S.mel('vox', P, 'c5/2 r/2 eb5/2 r/2 g5/4 f5/2 eb5/2 | d5/2 r/2 f5/2 r/2 bb5/4 a5/2 g5/2 | g5/2 g5/2 f5/2 eb5/2 g5/2 g5/2 f5/2 eb5/2 | f#5/2 g5/2 a5/2 bb5/2 c6/4 r/4', main=True); S.harm('vox2', n, -2); S.mel('brass', P + 3, 'f#4/2 g4/2 a4/2 bb4/2 c5/4 r/4', vel=.85); lift(S, C, 2); S.cut('*', 12, None, P + 3); S.add('snare', P * 16 + 62, 1, 60, .8)
    # chorus
    for X, last in ((C, 0), (D, 1)):
        disco(X, 8); S.bass('bass', X, 8, ob, vel=.95); n = S.mel('brass', X, hook, main=True, vel=.95); S.mel('vox', X, hook, vel=.8)
        S.harm('brass', n, -2, .75); S.ch('syn', X, 8, '..x...x...x...x.', 60, 79, .8); S.ch('pno', X, 8, 'x..x..x...x..x..', 57, 76, .7); S.ch('gtr', X, 8, 'x.xx.xx.x.xx.xx.', 62, 80, .7)
        S.mel('clar', X + 1, 'r/10 bb5/1 g5/1 f5/1 eb5/1 db5/2', vel=.8); S.mel('clar', X + 3, 'r/8 g5/1 a5/1 bb5/1 a5/1 g5/1 f5/1 d5/2', vel=.8); S.mel('clar', X + 5, 'r/10 c6/2 a5/1 f5/1 eb5/2', vel=.8); S.mel('str', X, 'r/8 g5/4 f5/4 | eb5/8 db5/8 | r/16 | d6/8 c6/4 bb5/4 | c6/8 bb5/8 | a5/8 c6/8 | d6/8 f5/8 | f#5/8 a5/8', vel=.7)
        S.drum('snare', X + 3, 1, '....x...x..xx.x.', .9); S.drum('snare', X + 7, 1, 'x.x.x...x.xxx.xx', .9)
        if last: S.ch('str', X, 8, 'x---------------', 62, 79, .55); S.drum('wood', X, 8, 'x..ox..ox..ox..o', .7)
    # break: clarinet and trumpet talk
    S.drum('kick', B, 4, 'x.......x.......'); S.drum('snap', B, 4, '....x.......x...'); S.drum('hat', B, 4, 'x..ox..ox..ox..o', .7); S.bass('bass', B, 4, 'r...5...3...5...', vel=.8); S.ch('pno', B, 8, '..x...x...x..xx.', 55, 74, .75); disco(B + 4, 4, 0); S.bass('bass', B + 4, 4, ob)
    S.mel('clar', B, 'g4/1 bb4/1 d5/1 e5/1 g5/3 e5/1 d5/2 bb4/2 g4/2 r/2 | r/16 | g5/1 f5/1 eb5/1 db5/1 bb4/3 g4/1 bb4/2 db5/2 eb5/2 r/2 | r/16 | eb5/1 g5/1 bb5/1 c6/1 bb5/3 g5/1 eb5/2 g5/2 c5/2 r/2 | r/16 | g5/2 f5/1 eb5/1 g5/2 f5/1 eb5/1 g5/2 bb5/2 a5/2 g5/2 | f#5/3 a5/1 c6/3 a5/1 d6/4 r/4', main=True, vel=.9)
    S.mel('mute', B, 'r/16 | bb4/2 d5/1 e5/1 g5/2 e5/2 d5/4 r/4 | r/16 | a4/2 c5/1 d5/1 f#5/2 a5/2 c6/4 r/4 | r/16 | d5/2 g5/1 a5/1 bb5/2 a5/2 g5/4 r/4 | r/16 | r/16', main=True, vel=.9); S.ch('str', B + 4, 4, 'x---------------', 62, 81, .7); S.drum('snare', B + 6, 2, 'x...x...x...x.x.|x.x.x.x.xxxx....', .85); lift(S, D, 2); S.cut('*', 12, None, B + 7)
    # outro
    disco(O, 4); S.bass('bass', O, 4, ob); n = S.mel('brass', O, 'g4/2 bb4/2 d5/2 g5/3 r/1 f5/2 d5/2 r/2 | eb5/2 r/2 g5/2 f5/1 eb5/1 db5/4 r/4 | d5/2 f#5/2 a5/2 c6/3 r/1 bb5/2 a5/2 f#5/2 | g5/2 r/2 g5/2 r/2 f#5/2 a5/2 r/4', main=True, vel=.95); S.harm('brass', n, -2, .75); S.ch('pno', O, 4, 'x..x..x...x..x..', 57, 76, .75); S.ch('gtr', O, 4, 'x.xx.xx.x.xx.xx.', 62, 80, .7); S.ch('syn', O, 4, '..x...x...x...x.', 60, 79, .8); S.drum('snare', O + 3, 1, 'x...x...x..xx...', 1); S.cut('*', 13, None, O + 3); S.add('crash', O * 16, 16, 60, .9)
    end(S, 'brass pno', (55, 62, 64, 67, 70, 79), 'bass', 31); return S

def blink():
    S = Song('blink', '先别眨眼', "Don't Blink Yet", '韩系舞曲', 'K-pop dance', 124, ('#ff3d8b', '#8a6bff'), 'arena', (2, 5, 7), scale=('e', 'min'))
    kit(S, 'punch', 'pop', kick=-14.5, snare=-17, clap=-18.5); fx(S, -23)
    S.t('hatr', 'hat', -29, kind='trap', pan=-.2, bus='drum', nogrid=1); S.t('b808', 'bass_808', -15.5, sc=.3, drive=2.2); S.t('bass', 'bass_saw', -16, sc=.6); S.t('stab', 'ssaw', -20, rev=.16, sc=.5, cut=9000, n=7); S.t('pad', 'pad', -24, rev=.35, sc=.6, w=1.3); S.t('pluck', 'pluck', -21, rev=.22, dly=.22, cut=4200, pan=-.1); S.t('pluck2', 'pluck', -25, rev=.25, dly=.3, cut=5200, pan=.4)
    S.t('vox', 'vox', -17.5, rev=.2, dly=.12, syl='ah na ye oh ah ye'); S.t('vox2', 'vox', -23, rev=.3, syl='ah', w=1.5); S.t('chop', 'vox', -22, rev=.3, dly=.25, syl='eh oh', w=1.4, sc=.5); S.t('lead', 'lead', -19.5, rev=.18, dly=.15, kind='saw', cut=6500); S.t('brass', 'brass', -19.5, rev=.18, kind='synth'); S.t('bell', 'bell', -26, rev=.3, dly=.25)
    I, V, P, C, B, D, O = S.sec('intro', 4, .5), S.sec('verse', 8, .55), S.sec('pre', 8, .55), S.sec('chorus', 8, .95), S.sec('break', 4, .85), S.sec('chorus', 8, 1), S.sec('outro', 4, .8)
    cc = 'C | D | Bm7 | Em7 | C | D | Em7 | B7sus4 B7'
    S.chords(I, 'Em | Em | Em | Em'); S.chords(V, 'Em | Em | Em | Em | Em | G | Am7 | B7'); S.chords(P, 'Am7 | Bm7 | Cmaj7 | D | Am7 | Bm7 | Cmaj7 | B7'); S.chords(C, cc); S.chords(B, 'Em | Em | Em | Em'); S.chords(D, cc); S.chords(O, 'C | D | Em7 | B7sus4 B7'); S.chords(S.bars, 'Em')
    hook = 'e5/2 e5/2 r/1 g5/3 e5/2 d5/2 e5/2 r/2 | f#5/3 d5/3 a4/2 b4/2 d5/2 e5/4 | d5/2 d5/2 r/1 f#5/3 d5/2 b4/2 d5/2 r/2 | e5/3 b4/3 g4/2 r/2 b4/2 b4/2 d5/2 | e5/2 e5/2 r/1 g5/3 e5/2 g5/2 b5/2 r/2 | a5/3 f#5/3 d5/2 f#5/2 a5/2 b5/4 | b5/2 a5/2 g5/2 e5/2 g5/2 a5/2 g5/2 e5/2 | f#5/4 e5/4 d#5/6 r/2'
    riff = 'e4/2 e4/1 g4/1 r/2 e4/2 b4/2 a4/1 g4/1 e4/2 d4/2 | e4/2 e4/1 g4/1 r/2 a4/2 bb4/1 a4/1 g4/2 e4/4'
    # intro: the riff, first small then loud
    S.mel('brass', I, riff + '|' + riff, main=True, vel=.85); S.auto('brass', 'cut', [(0, 700), (I + 2, 2600), (I + 2.01, 12000), (99, 12000)]); S.drum('snap', I, 2, '....x.......x...'); S.drum('kick', I + 2, 2, 'x..x..x...x.....'); S.drum('clap', I + 2, 2, '....x.......x...'); S.bass('b808', I + 2, 2, 'r--r--r---r-....'); S.drum('hat', I + 2, 2, 'x.x.x.x.x.x.x.x.', .8); S.drum('hatr', I + 3, 1, '........xxxxxxxx', .8); S.add('crash', (I + 2) * 16, 16, 60, .9); S.add('impact', (I + 2) * 16, 16, 60, .8); S.add('revcym', (I + 2) * 16 - 8, 8, 60, .9)
    # verse: half sung, half spoken
    S.mel('vox', V, 'r/2 e4/1 e4/1 g4/2 e4/2 a4/2 g4/1 e4/1 d4/2 e4/2 | r/2 b4/1 b4/1 a4/2 g4/2 a4/3 g4/1 e4/4 | r/2 e4/1 e4/1 g4/2 e4/2 a4/2 b4/1 b4/1 d5/2 b4/2 | r/2 a4/1 b4/1 a4/2 g4/2 e4/6 r/2 | r/2 e5/1 e5/1 d5/2 b4/2 d5/2 b4/1 a4/1 g4/2 b4/2 | r/2 d5/1 d5/1 b4/2 g4/2 b4/3 a4/1 g4/4 | r/2 c5/1 c5/1 b4/2 a4/2 c5/2 b4/1 a4/1 e5/4 | d#5/2 d#5/2 e5/2 f#5/2 b4/6 r/2', main=True)
    S.drum('kick', V, 8, 'x.....x...x.....|x..x......x..x..'); S.drum('clap', V, 8, '....x.......x...'); S.drum('snap', V, 8, '....x.......x...', .8); S.drum('hat', V, 8, 'x.o.x.o.x.o.x.o.', .85); S.drum('hatr', V, 8, '................|............xxxx', .7); S.bass('b808', V, 8, 'r-----r---r-....|r--r------r--r--')
    S.mel('chop', V + 1, 'r/12 e5/1 r/1 g5/2', vel=.8); S.mel('chop', V + 3, 'r/12 b5/2 a5/2', vel=.8); S.ch('pluck', V + 4, 4, 'x..x..x...x..x..', 60, 79, .7); S.mel('brass', V + 3, 'r/8 e4/2 g4/2 a4/2 bb4/2', vel=.7); S.drum('ohat', V + 4, 4, '......x.......x.', .7); S.ch('pad', V + 4, 4, 'x---------------', 59, 76, .5)
    # pre: half time, wide
    S.ch('pad', P, 8, 'x---------------', 60, 79, .85); S.arp('pluck2', P, 8, '0.2.1.3.2.4.3.5.', 62, 79, .65); S.drum('kick', P, 4, 'x...............|x.........x.....'); S.drum('snare', P, 4, '........x.......'); S.drum('hatr', P, 4, 'x.x.x.x.x.x.xxxx', .7); S.bass('b808', P, 6, 'r---------------', vel=.75)
    n = S.mel('vox', P, 'c5/4 e5/4 g5/6 e5/2 | d5/4 f#5/4 a5/6 r/2 | g5/4 e5/4 b5/4 a5/2 g5/2 | a5/6 f#5/2 d5/4 r/4 | c5/4 e5/4 g5/6 e5/2 | d5/4 f#5/4 a5/4 b5/4 | g5/2 g5/2 g5/2 a5/2 b5/2 b5/2 a5/2 g5/2 | f#5/2 f#5/2 f#5/2 a5/2 b5/4 r/4', main=True); S.harm('vox2', n, -2)
    S.drum('snare', P + 4, 4, 'x...x...x...x...|x...x...x...x...|x.x.x.x.x.x.x.x.|xxxxxxxx........', .75); S.drum('kick', P + 4, 3, 'x...x...x...x...|x...x...x...x...|x.x.x.x.x.x.x.x.', .9); S.drum('clap', P + 6, 1, 'x.x.x.x.x.x.x.x.', .7); S.auto('pad', 'cut', [(0, 3000), (P, 1500), (P + 7, 9000), (C, 9000), (99, 9000)]); lift(S, C, 4); S.cut('*', 12, None, P + 7); S.mel('chop', P + 7, 'r/12 b4/1 r/1 b5/2', vel=1); S.add('subdrop', C * 16, 16, 60, .8)
    # chorus
    for X, last in ((C, 0), (D, 1)):
        n = S.mel('vox lead', X, hook, main=True, vel=.92); S.harm('vox2', n, -2, .9); S.drum('kick', X, 8, 'x...x...x...x...'); S.drum('snare', X, 8, '....x.......x...'); S.drum('clap', X, 8, '....x.......x...|....x.......x..x'); S.drum('ohat', X, 8, '..x...x...x...x.', .85); S.drum('hat', X, 8, 'xoxoxoxoxoxoxoxo', .75); S.drum('hatr', X, 8, '................|............xxxx', .7)
        S.bass('bass', X, 8, 'r.r.r.rr.r.r.rR.|r.r.r.rr.r.r.ra.', vel=.95); S.bass('b808', X, 8, 'r---......r-....', lo=28, vel=.7); S.ch('stab', X, 8, 'x..x..x...x..x..', 59, 79, .85); S.ch('pad', X, 8, 'x---------------', 62, 81, .7); S.arp('pluck2', X, 8, '0123543201235432', 64, 81, .55)
        S.mel('chop', X + 3, 'r/8 g5/1 r/1 e5/1 r/1 g5/2 b5/2', vel=.8); S.mel('brass', X + 3, 'r/8 b3/2 b3/2 d4/2 r/2', vel=.8); S.mel('brass', X + 7, 'b4/2 r/2 b4/2 r/2 b4/2 b4/2 d#5/2 r/2', vel=.75); S.drum('tom', X + 7, 1, '........77.55.20', .9, 48)
        if last: S.arp('bell', X, 8, '4.3.5.4.6.5.4.3.', 64, 81, .6); S.drum('snare', X + 3, 1, '....x.......x.xx', .9)
    # dance break
    S.mel('brass lead', B, riff + '| e5/2 e5/1 g5/1 r/2 e5/2 b5/2 a5/1 g5/1 e5/2 d5/2 | e5/2 e5/2 g5/2 g5/2 a5/2 a5/2 b5/2 r/2', main=True, vel=.95); S.drum('kick', B, 4, 'x..x..x...x..x..|x..x..x.x.x.x.x.'); S.drum('clap', B, 4, '....x.......x...'); S.drum('snare', B, 4, '....x.......x...|....x.......x.xx'); S.drum('hatr', B, 4, 'x.xxx.x.x.xxxxxx', .8); S.drum('hat', B, 4, 'x.x.x.x.x.x.x.x.', .7); S.bass('b808', B, 4, 'r--r--r---r--r--', vel=1); S.mel('chop', B, 'r/4 e5/2 r/6 e5/2 r/2 | r/16 | r/4 g5/2 r/6 g5/2 r/2 | r/16', vel=.9); S.add('crash', B * 16, 16, 60, 1); lift(S, D, 2); S.cut('*', 14, None, B + 3)
    # outro
    S.mel('vox lead', O, 'e5/2 e5/2 r/1 g5/3 e5/2 d5/2 e5/2 r/2 | f#5/3 d5/3 a4/2 b4/2 d5/2 e5/4 | b5/2 a5/2 g5/2 e5/2 g5/2 a5/2 g5/2 e5/2 | f#5/4 e5/4 d#5/4 r/4', main=True, vel=.9); S.drum('kick', O, 4, 'x...x...x...x...'); S.drum('clap', O, 4, '....x.......x...'); S.drum('snare', O, 4, '....x.......x...'); S.drum('ohat', O, 4, '..x...x...x...x.', .8); S.bass('bass', O, 4, 'r.r.r.rr.r.r.rR.', vel=.95); S.ch('stab', O, 4, 'x..x..x...x..x..', 59, 79, .85); S.ch('pad', O, 4, 'x---------------', 62, 81, .6); S.add('crash', O * 16, 16, 60, 1); S.drum('snare', O + 3, 1, 'x.x.x.x.xxxx....', .8); S.cut('*', 13, None, O + 3)
    end(S, 'stab brass', (52, 59, 64, 67, 71, 76), 'b808', 28); S.add('vox', S.bars * 16, 6, 76, .9); return S
