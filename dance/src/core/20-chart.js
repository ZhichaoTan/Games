/* Charts: DN.Chart.make(song, mode, lv, { seed, aspect, mod }) turns a song into notes. The same input always gives the same chart.
   This file: what all three modes share (which 16ths of the song get a note) and the classic mode (rows of arrows, confirm on beat 4). */
(function () {
  'use strict';
  const DN = globalThis.DN, C = DN.Chart = DN.Chart || {};
  C.MODES = ['classic', 'fall', 'bubble', 'star'];
  /* limits per difficulty; the tests hold every chart to them */
  C.LIMITS = {
    classic: { rate: [1.8, 3.2, 4.6], lo: [2, 4, 5], hi: [6, 8, 10], two: [120, 160, 999] },          // keys a second; keys in a row; from this bpm on a round lasts two bars
    fall: { avg: [[1.2, 2.1], [2, 3.6], [3.8, 7]], peak: [4, 6, 11], gap: [.32, .17, .1], hand: [.3, .24, .18], lane: [.45, .32, .24] }, // notes a second for song.lv 1..10; most in any one second; shortest gaps between notes, for one hand, in one lane
    bubble: { avg: [[.8, 1.3], [1.2, 2.1], [1.9, 3.2]], peak: [2, 4, 6], gap: [.55, .32, .2] },
    /* seg: shortest time between two bends; bends: most in one ribbon; reach: longest time between two; rest, after: free time for the hand after a hold, after a swipe; ribbon: share of the places that take one; swipe, chord: seconds between two of them */
    star: { avg: [[1.1, 1.8], [1.9, 3.3], [3, 5.2]], peak: [3, 6, 9], gap: [.38, .2, .125], hand: [.38, .27, .2], lane: [.45, .32, .24], seg: [.56, .44, .34], bends: [1, 2, 4], reach: [1.3, 1.3, 1.1], rest: [.5, .34, .24], after: [.5, .36, .26], ribbon: [.42, .55, .6], swipe: [2.4, 1.5, 1], chord: [99, 1.5, .55], pre: [2, 1.65, 1.35] },
  };
  C.at = (n, t) => {                                    // where the ball of a slide is at time t -> [x, y] (a fresh pair only for slides)
    if (!n.path) return [n.x, n.y]; const p = n.path, k = DN.clamp((t - n.at) / (n.end - n.at), 0, 1) * (p.length - 1), i = Math.min(p.length - 2, k | 0), f = k - i;
    return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f];
  };
  C.need = (round, k) => round.rev[k] ? 3 - round.keys[k] : round.keys[k];   // the key to press at place k of a row

  C.make = (song, mode, lv, o) => {
    o = o || {}; const mod = o.mod || {}, seed = (o.seed === undefined ? song.id : o.seed) + '|' + mode + '|' + lv;
    const c = { mode, lv, song, mod, spb: 60 / song.bpm };
    if (mode === 'classic') { c.rounds = classic(song, lv, seed, mod); c.total = c.rounds.length; }
    else { ({ fall: C.fall, bubble: C.bubble, star: C.star })[mode](c, seed, o); c.total = c.notes.reduce((a, n) => a + C.parts(n), 0); }   // a long note is judged twice: its start and its end; a ribbon also at every bend
    return c;
  };

  /* seconds of the 16th number i. Songs with swing bring every second 16th later (DN.gridTime, core/10-songs.js) */
  C.time = (song, i) => song.swing && DN.gridTime ? DN.gridTime(song, i) : i * 15 / song.bpm;

  C.sec = (song, beat) => { const S = song.secs || []; for (let i = S.length - 1; i >= 0; i--) if (beat >= S[i].at) return S[i]; return S[0] || { at: 0, n: song.beats, kind: 'verse', e: .6 }; };

  /* the rhythm: [{ s: number of the 16th, w, m: melody 1..26 or 0, k, sn, hold: length in 16ths or 0, e, sec }] */
  C.rhythm = (song, cfg) => {
    const { lv, avg, peak, gap } = cfg, G = song.grid || {}, N = song.beats * 4, s16 = 15 / song.bpm, T = i => C.time(song, i), at = (g, i) => (g && g[i]) || '.', none = !G.k && !G.m, out = [];
    const nps = DN.lerp(avg[0], avg[1], DN.clamp((((song.lv || [])[lv] || 5) - 1) / 9, 0, 1));
    let last = -99, sinceHold = 9;
    for (let b = 1; b < song.beats / 4 - 1; b++) {
      const sec = C.sec(song, b * 4), e = sec.e === undefined ? .6 : sec.e, ph = ((b * 4 - sec.at) / 4) % 4, prog = b * 4 / song.beats, cells = [];
      for (let q = 0; q < 16; q++) {
        const s = b * 16 + q, k = at(G.k, s), sn = at(G.s, s), h = at(G.h, s), mc = at(G.m, s), m = mc >= 'a' && mc <= 'z' ? mc.charCodeAt(0) - 96 : 0;
        const drum = (k === 'x' ? 2 : k === 'o' ? 1 : 0) + (sn === 'x' ? 2 : sn === 'o' ? 1 : 0), hat = h === 'x' ? .6 : h === 'o' ? .3 : 0;
        if (!none && !m && !drum && !hat) continue;                          // silence gets no note
        const beat = q % 4 === 0, eighth = q % 4 === 2;
        if (lv === 0 && !beat && !(eighth && m && e >= .45)) continue;
        if (lv === 1 && !beat && !eighth && !(m && e >= .4)) continue;
        if (lv === 2 && !beat && !eighth && !m && !(drum && e >= .35) && !(hat && e >= .7)) continue;
        let hold = 0; if (m) { let d = 1; while (s + d < N && at(G.m, s + d) === '-') d++; hold = d; }
        const w = (beat ? q === 0 ? 3 : 2 : eighth ? .9 : 0) + drum * .7 + hat + (m ? 2.4 + Math.min(1.6, hold * .2) : 0);
        cells.push({ s, w, m, k: k !== '.', sn: sn !== '.', acc: k === 'x' && sn === 'x' || (q === 0 && k === 'x'), hold, e, sec });
      }
      const calm = sec.kind === 'break' || sec.kind === 'intro' || sec.kind === 'outro' ? .8 : 1;
      let left = Math.round(nps * s16 * 16 * calm * (.55 + .5 * e) * (.92 + .16 * prog) * (ph === 0 ? .88 : ph === 3 ? 1.12 : 1)); left = Math.max(1, left);
      cells.sort((x, y) => y.w - x.w || x.s - y.s); const bar = [];
      for (const c of cells) {
        if (!left) break; if (T(c.s) - T(last) < gap - 1e-6 || bar.some(x => Math.abs(T(x.s) - T(c.s)) < gap - 1e-6)) continue;
        bar.push(c); left--;
      }
      bar.sort((x, y) => x.s - y.s); for (const c of bar) out.push(c); if (bar.length) last = bar[bar.length - 1].s;
    }
    /* long notes: from held melody notes, not too many */
    const min = (cfg.min || [.5, .42, .4][lv]) - 1e-6, low = 4, res = []; let until = -1;
    for (const c of out) {
      if (c.s < until) { if (cfg.under && cfg.under(c, until)) { c.hold = 0; c.under = 1; res.push(c); } continue; }
      const nx = at(G.m, c.s + c.hold), len = Math.min(nx >= 'a' && nx <= 'z' ? c.hold - 1 : c.hold, [16, 16, 24][lv], N - 16 - c.s);   // it ends before the next melody note
      if (c.m && len >= low && T(c.s + len) - T(c.s) >= min && sinceHold >= (len >= 8 ? cfg.long || 2 : cfg.apart)) { c.hold = len; sinceHold = 0; until = c.s + len + cfg.rest; }
      else { c.hold = 0; sinceHold++; }
      res.push(c);
    }
    /* no second of the song has more notes than `peak` */
    const fin = []; for (const c of res) { let n = 0; for (let j = fin.length - 1; j >= 0 && T(c.s) - T(fin[j].s) < 1 - 1e-6; j--) n++; if (n < peak || c.hold) fin.push(c); }
    return fin;
  };

  /* ---- classic ---- */
  const RING = [0, 2, 3, 1];                             // left, up, right, down: round the clock
  const PAT = {
    run(n, r) { const a = r.int(4), d = r() < .5 ? 1 : 3; return fill(n, i => (a + d * i) % 4); },                               // ← ↓ ↑ → ← ↓
    ring(n, r) { const a = r.int(4), d = r() < .5 ? 1 : 3; return fill(n, i => RING[(a + d * i) % 4]); },                        // round and round
    zig(n, r) { const a = r.int(4), b = (a + 1 + r.int(3)) % 4; return fill(n, i => i % 2 ? b : a); },                           // a b a b
    pairs(n, r) { const p = PAT[r() < .5 ? 'run' : 'ring'](8, r); return fill(n, i => p[i >> 1]); },                              // a a b b c c
    trip(n, r) { const a = r.int(4), b = (a + 1 + r.int(3)) % 4, g = r() < .5 ? [a, a, b] : [a, b, b], h = r() < .5 ? g.map(k => 3 - k) : [b, b, a]; return fill(n, i => ((i / 3 | 0) % 2 ? h : g)[i % 3]); }, // a a b, c c d
    three(n, r) { const p = PAT[r() < .5 ? 'run' : 'ring'](3, r); return fill(n, i => p[i % 3]); },                               // a b c a b c
    mirror(n, r) { const h = PAT[r.pick(['run', 'ring', 'pairs', 'zig'])](n + 1 >> 1, r); return fill(n, i => i < h.length ? h[i] : 3 - h[i - h.length]); }, // half, then the same half turned over
    back(n, r) { const h = PAT[r.pick(['run', 'ring'])](n + 1 >> 1, r); return fill(n, i => i < h.length ? h[i] : h[n - 1 - i]); },  // there and back
    last(n, r) { const a = r.int(4), b = (a + 1 + r.int(3)) % 4; return fill(n, i => i % 4 === 3 || i === n - 1 ? b : a); },          // a a a b
  };
  const fill = (n, f) => { const a = []; for (let i = 0; i < n; i++) a.push(f(i)); return a; };
  const FAM = [['zig', 'pairs', 'run', 'last', 'back'], ['run', 'pairs', 'mirror', 'trip', 'ring', 'back', 'zig', 'three'], ['mirror', 'ring', 'trip', 'three', 'back', 'run', 'pairs', 'mirror']];
  C.PATTERNS = PAT;

  function classic(song, lv, seed, mod) {
    const L = C.LIMITS.classic, spb = 60 / song.bpm, bars = song.beats / 4, out = [], two = song.bpm >= L.two[lv], songLv = (song.lv || [])[lv] || 5;
    const S = (song.secs && song.secs.length ? song.secs : [{ at: 0, n: song.beats, kind: 'verse', e: .6 }]), end = bars - 1;   // the last bar stays free
    const spans = [], seen = {}; let b = S[0].kind === 'intro' && S[0].n >= 16 ? 2 : 1;                                                    // the first bar (or two) are for listening
    for (const s of S) {
      const e1 = Math.min(end, Math.round((s.at + s.n) / 4)), b0 = Math.round(s.at / 4); if (b >= e1) continue; const nth = seen[s.kind] = (seen[s.kind] || 0) + 1, again = s.kind === 'chorus' ? 0 : nth, turned = s.kind === 'chorus' && nth % 2 === 0;
      const chorusEnd = s.kind === 'chorus', finBars = 2; let i = 0;
      while (b < e1) {
        const fin = (chorusEnd || e1 === end) && e1 - b <= finBars, len = fin ? e1 - b : two && b + 2 <= e1 && !(chorusEnd || e1 === end) || two && b + 2 <= e1 - finBars ? 2 : 1;
        spans.push({ b, len, fin, s, i: i++, ph: (b - b0) % 4 / 4, again, turned }); b += len;
      }
    }
    for (let i = 1; i < spans.length; i++) if (spans[i].fin && spans[i - 1].fin) spans[i - 1].fin = false;                      // a short ending right after the last chorus: only one finish move
    let prev = -9, was = '', fins = 0;
    for (const p of spans) {
      const at = ((p.b + p.len) * 4 - 1) * spb, show = Math.max(4 * spb, prev + Math.max(.5 * spb, .25), at - (p.len * 4 - .5) * spb), T = at - show, e = p.s.e === undefined ? .6 : p.s.e; prev = at;
      const cap = Math.min(L.hi[lv], Math.floor(L.rate[lv] * T + .3)), lo = Math.min(L.lo[lv], cap), prog = p.b / bars, calm = p.s.kind === 'break' || p.s.kind === 'intro';
      let f = .12 + .5 * e + .38 * prog + (songLv - 5) * .035 + (p.ph === 0 ? -.3 : p.ph >= .75 ? .16 : 0) - (calm ? .3 : 0);
      const n = p.fin ? cap : Math.round(Math.min(cap, DN.lerp(lo, cap + .3, DN.clamp(f, 0, 1))));
      /* a phrase of four rounds goes A, A turned over, B, A again with a new end; choruses come back with the same patterns, every second time turned over */
      const step = p.i % 4, form = p.fin ? 'F' : step === 2 ? 'B' : 'A', key = r => PAT[p.fin ? r.pick(['mirror', 'ring', 'back']) : r.pick(FAM[lv])](n, r);
      const r = DN.rng(seed + '|' + p.s.kind + '|' + p.again + '|' + (p.i >> 2) % 3 + '|' + (p.fin ? 'F' + fins++ : form)); let k = key(r);
      if (step === 1 !== p.turned && !p.fin) k = k.map(x => 3 - x); if (step === 3 && !p.fin && n > 3) { const a = k[n - 3]; k[n - 1] = 3 - a; k[n - 2] = a; }
      if (k.join('') === was) k = k.map(x => RING[(RING.indexOf(x) + 1) % 4]);
      const calmRun = () => { for (let i = 3; i < n; i++) if (k[i] === k[i - 1] && k[i] === k[i - 2] && k[i] === k[i - 3]) k[i] = (k[i] + 1) % 4; }; calmRun(); was = k.join('');
      const rev = k.map(() => 0), share = lv === 2 && prog >= 1 / 3 ? DN.lerp(.1, .38, (prog - 1 / 3) * 1.5) : mod.rev ? .3 : 0;
      if (share || (mod.rev && lv === 2)) { const q = DN.rng(seed + '|rev|' + p.b), m = Math.round(n * (mod.rev ? Math.max(.3, share) : share) + q() * .9 - .35); if (m > 0) { const a = q.int(n - m + 1); for (let i = 0; i < m; i++) rev[a + i] = 1; } }  // red keys come side by side, so that the eye can take them as one group
      for (let i = 3; i < n; i++) { const w = j => rev[j] ? 3 - k[j] : k[j]; if (w(i) === w(i - 1) && w(i) === w(i - 2) && w(i) === w(i - 3)) rev[i] ^= 1; }
      out.push({ i: out.length, show, at, keys: mod.mirror ? k.map(x => 3 - x) : k, rev, n, fin: p.fin });
    }
    return out;
  }
})();
