#!/usr/bin/env python3
"""python3 dance/songs/build.py data            writes src/core/10-songs.js from the scores (1 second)
python3 dance/songs/build.py all | <id> ...   makes the sound too: assets/songs/<id>.mp3 (needs numpy, scipy, numba, ffmpeg)
python3 dance/songs/build.py check           melody against chords, on paper"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import songs_a, songs_b, songs_c
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALL = [songs_c.moon, songs_a.heat, songs_a.mart, songs_a.ball, songs_c.snow, songs_a.blink, songs_b.roof, songs_b.lamp, songs_c.coin, songs_b.cloud, songs_c.orbit, songs_b.over]          # from easy to hard
HEAD = """/* The songs. Written by songs/build.py from the scores in songs/ : change them there. Everything is on a constant tempo; beat 0 is t = 0.
   grid: one character per 16th note. swing: every second 16th comes that much later (in 16ths): use DN.gridTime(song, i) for the time of a grid place.
   root: the major key of the song in half steps above C (the noises of the game are played in it). up: [beat, half steps]: from there on the song is higher. lo: the midi note of the letter a in m. add: 1 = came later, the first seven chapters of the tour do without it. */
(function (g) {
  'use strict';
  const DN = g.DN = g.DN || {};
  DN.SONGS = [
"""
TAIL = """
  ];
  DN.song = id => DN.SONGS.find(s => s.id === id);
  /* the 16th note number i (may be a fraction) in beats and in seconds, swing included */
  DN.gridBeat = (s, i) => { const n = Math.floor(i), f = i - n, d = k => k & 1 ? s.swing : 0; return (i + d(n) * (1 - f) + d(n + 1) * f) / 4; };
  DN.gridTime = (s, i) => DN.gridBeat(s, i) * 60 / s.bpm;
  /* the section that is playing at a beat */
  DN.secAt = (s, beat) => { let r = s.secs[0]; for (const c of s.secs) if (c.at <= beat) r = c; return r; };
})(typeof globalThis !== 'undefined' ? globalThis : window);
"""
def data():
    t = HEAD + ',\n'.join(f().js() for f in ALL) + TAIL; p = os.path.join(D, 'src', 'core', '10-songs.js'); open(p, 'w', encoding='utf-8').write(t); print(p, len(t) // 1024, 'KB')
if __name__ == '__main__':
    a = sys.argv[1:] or ['data']
    if a == ['check']:
        for f in ALL: S = f(); r, bad, off = S.check(); print(S.id, S.bars, 'bars', round(S.bars * 240 / S.bpm, 1), 's; on chord tones', round(r, 2), 'out of scale', off, 'notes', len(S.main)); [print('   ', b) for b in bad]; [print('      half steps', *x) for x in S.rubs()]
    elif a == ['data']: data()
    else:
        import render; render.main([f for f in ALL + [songs_b.lobby] if a == ['all'] or f.__name__ in a], os.path.join(D, 'assets', 'songs')); data()
