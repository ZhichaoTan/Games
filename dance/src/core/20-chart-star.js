/* Charts for the mode "star": five points on a line (lanes 0..4), left hand 0 1 (2), right hand (2) 3 4.
   A note is one of: a tap { lane, at }, a swipe { lane, at, dir: -1 | 1 }, a hold { lane, at, end } or a ribbon { lane, at, end, way: [{ at, lane }, …] }: the finger moves on to way[k].lane at the time way[k].at (way[0] is the start).
   Ribbons are made of melody notes that follow each other: every bend is a new note of the tune. `two`: the note that comes at the same moment for the other hand. */
(function () {
  'use strict';
  const DN = globalThis.DN, C = DN.Chart = DN.Chart || {};
  /* judged parts of one note: its start, every bend, its end */
  C.parts = n => 1 + (n.end ? 1 : 0) + (n.way ? n.way.length - 1 : 0);
  C.laneAt = (n, t) => { let l = n.lane; if (n.way) for (const w of n.way) if (t >= w.at) l = w.lane; return l; };
  C.star = (c, seed) => {
    const { song, lv, mod } = c, L = C.LIMITS.star, T = i => C.time(song, i), r = DN.rng(seed), s16 = 15 / song.bpm;
    const R = C.rhythm(song, { lv, avg: L.avg[lv], peak: L.peak[lv], gap: L.gap[lv], apart: [3, 4, 5][lv], rest: 1, under: lv === 0 ? null : x => x.s % (lv === 1 ? 4 : 2) === 0 });
    const notes = [], N = song.beats * 4, stop = N - 18;
    /* the tune, read as a height 0..4 inside its four bars */
    const span = {}; for (const x of R) if (x.m) { const k = x.s >> 6, a = span[k] = span[k] || [99, 0]; a[0] = Math.min(a[0], x.m); a[1] = Math.max(a[1], x.m); }
    const height = x => { const a = span[x.s >> 6]; return a && a[1] > a[0] ? (x.m - a[0]) / (a[1] - a[0]) * 4 : 2; };

    /* ---- which rows become ribbons ---- */
    const seg = L.seg[lv], most = L.bends[lv], cell = 32, role = new Map(), tune = R.filter(x => x.m).length > R.length * .3;
    for (const more of [1, 1.4, 2, 9]) { if (role.size >= song.beats / 30) break; role.clear(); let i = 0, freeAt = -99; while (i < R.length) {   // a song with few places for them takes all it has
      const x = R[i], key = seed + '|' + x.sec.kind + '|' + ((x.s - x.sec.at * 4) % 128 / cell | 0), q = DN.rng(key), want = q() < more * L.ribbon[lv] * (x.sec.kind === 'chorus' ? .8 : 1.15), phase = q.int(2) * 16;
      const inCell = (x.s - x.sec.at * 4) % cell; if (!want || inCell < phase || inCell >= phase + 16 || x.s < freeAt || tune && !x.m || x.under || x.s % 2) { i++; continue; }
      const bends = [], under = []; let last = x, end = x.hold ? x.s + x.hold : 0, j = i + 1;
      for (; j < R.length; j++) {
        const y = R[j], d = T(y.s) - T(last.s); if (y.sec !== x.sec || d > L.reach[lv] || y.s > stop || y.s - x.s > [20, 28, 32][lv]) break;
        if (d >= seg - 1e-6 && (y.m || !tune) && y.s % (lv === 2 ? 2 : 4) === 0) { if (bends.length >= most) { end = y.s; j++; break; } bends.push(y); last = y; end = y.hold ? y.s + y.hold : 0; }
        else under.push(y);
      }
      if (!end && bends.length) end = bends.pop().s;                       // the last note of the run is where it is let go
      while (bends.length && T(end) - T(bends[bends.length - 1].s) < seg - 1e-6) end = bends.pop().s;
      if (!bends.length || end > stop) { i++; continue; }
      const rest = under.filter(y => y.s < end); role.set(x, { bends, end, rest: new Set(rest) }); freeAt = end + 16; while (i < R.length && R[i].s <= end) i++;
    } }

    /* ---- lanes and hands ---- */
    const H = [{ l: 1, t: -9, till: -9, lo: 0, hi: 0 }, { l: 3, t: -9, till: -9, lo: 4, hi: 4 }], laneT = [-9, -9, -9, -9, -9], use = [0, 0, 0, 0, 0]; let ph = 1, pm = 0, pl = 2, pt = -9, sec = null, turn = 1, chordAt = -9, swipeAt = -9, until = -1, run = null;
    const put = (n, h) => { const e = n.end || n.at, last = n.way ? n.way[n.way.length - 1].lane : n.lane; H[h].l = last; H[h].t = e + (n.end ? L.rest[lv] : 0) + (n.dir ? L.after[lv] : 0) - L.hand[lv]; H[h].till = n.end || -9; for (const w of n.way || [n]) { laneT[w.lane] = Math.max(laneT[w.lane], e); use[w.lane]++; } if (n.dir) laneT[n.lane + n.dir] = Math.max(laneT[n.lane + n.dir], e + .06); notes.push(n); return n; };
    /* may hand h take lane l at time t? While the other hand holds a ribbon, stay clear of its lanes */
    const ok = (h, l, t, gap) => { const me = H[h], o = H[1 - h]; if (l < 0 || l > 4 || (h ? l < 2 : l > 2)) return false; if (t - me.t < L.hand[lv] * (gap || 1) - 1e-6 || t - laneT[l] < (gap ? .2 : L.lane[lv]) - 1e-6 || t < me.till + .05) return false; return !(o.till > t - .25 && (h ? l <= o.hi : l >= o.lo)); };
    for (let k = 0; k < R.length; k++) {
      const x = R[k], t = T(x.s), in_ = run && x.s <= run.end; if (x.s > stop) break; if (in_ && !run.rest.has(x)) continue; if (in_ && (lv === 0 || t - T(run.s) < .2 || T(run.end) - t < .2)) continue;
      if (x.sec !== sec) { sec = x.sec; turn = DN.rng(seed + sec.kind)() < .5 ? 1 : -1; }
      const g = t - pt, rb = role.get(x);
      if (rb) {                                                             // ---- a ribbon: it bends the way the tune goes ----
        const up = height(x); let h = up > 2.2 ? 1 : up < 1.8 ? 0 : 1 - ph; if (!ok(h, h ? 3 : 1, t)) h = 1 - h; let l = h ? 2 + Math.round(up / 4 * 2) : Math.round(up / 4 * 2); if (!ok(h, l, t)) l = [1, 3][h]; if (!ok(h, l, t)) l = h * 4; if (ok(h, l, t)) {
          const lo = h ? 2 : 0, hi = h ? 4 : 2, way = [{ at: t, lane: l }]; let m = x.m, d = turn;
          rb.bends.forEach(y => { const s = Math.sign(y.m - m) || -d; m = y.m; let st = lv === 2 && r() < .22 ? 2 : 1, n = l + s * st; if (n < lo || n > hi) { n = l + s; } if (n < lo || n > hi) n = l - s; d = Math.sign(n - l); l = n; way.push({ at: T(y.s), lane: l }); });
          const n = put({ i: 0, lane: way[0].lane, at: t, end: T(rb.end), way }, h), ls = way.map(w => w.lane); H[h].lo = Math.min(...ls); H[h].hi = Math.max(...ls); run = { s: x.s, end: rb.end, rest: rb.rest }; ph = h; pl = l; pm = m; pt = n.end; until = n.end; continue;
        }
      }
      const want = x.m ? height(x) : x.k && !x.sn ? 1 : x.sn ? 3 : x.s % 8 < 4 ? 2 - turn : 2 + turn; let best = -1, bh = 0, bc = 1e9; const low = Math.min(...use);
      for (let l = 0; l < 5; l++) for (let h = 0; h < 2; h++) {
        if (!ok(h, l, t)) continue; let cost = Math.abs(l - want) * .9 + (use[l] - low) * [.2, .13, .1][lv] + r() * .3 + (l === 2 ? .15 : 0);
        if (h === ph) cost += g < .42 ? 1.7 : .45; if (l === pl) cost += x.m && x.m === pm ? .05 : .9; cost += Math.max(0, Math.abs(l - H[h].l) - 1) * .3;
        if (x.m && pm) { const d = Math.sign(x.m - pm), e = Math.sign(l - pl); if (d && e !== d) cost += e ? 1.2 : .6; }
        if (cost < bc) { bc = cost; best = l; bh = h; }
      }
      if (best < 0) continue; const n = { i: 0, lane: best, at: t };
      if (x.hold && !in_) { n.end = T(x.s + x.hold); H[bh].lo = H[bh].hi = best; }
      /* a swipe: on accents that have room after them */
      const nx = R[k + 1], room = nx ? T(nx.s) - t : 9, place = x.s % 16 === 12 || x.s % 16 === 8 || x.sn && x.s % 4 === 0 || x.s % 32 === 28; let sw = 0;
      if (!n.end && !in_ && !x.under && place && t - swipeAt > L.swipe[lv] && t - Math.max(...H.map(q => q.till)) > .1 && room >= L.after[lv] * .6 && t > 12 * 60 / song.bpm && r() < .62) { const out = bh ? 1 : -1, d = [out, -out].find(d => best + d >= 0 && best + d < 5 && t - laneT[best + d] > .22); if (d) { n.dir = d; swipeAt = t; sw = d; } }
      put(n, bh);
      /* two at once on strong beats: the same place seen in a mirror, one for each hand */
      const strong = x.s % 4 === 0 && !n.end && !in_ && !x.under && best !== 2 && t - chordAt >= L.chord[lv] && (lv === 1 ? x.e >= .6 && (x.s % 16 === 0 || x.acc || sw) : lv === 2 && x.e >= .5 && (x.acc || x.sn || sw || x.k && x.m));
      if (strong && ok(1 - bh, 4 - best, t) && (!sw || t - laneT[4 - best - sw] > .22)) { const m = { i: 0, lane: 4 - best, at: t }; if (sw && !(best === 1 && sw > 0) && !(best === 3 && sw < 0)) m.dir = -sw; else if (sw) { delete n.dir; swipeAt = -9; } m.mate = n; n.mate = m; put(m, 1 - bh); chordAt = t; }
      if (x.m) pm = x.m; pl = best; ph = bh; pt = n.end || t;
    }
    notes.sort((a, b) => a.at - b.at || a.lane - b.lane).forEach((n, i) => { n.i = i; }); for (const n of notes) if (n.mate) { n.two = n.mate.i; } for (const n of notes) delete n.mate;
    if (mod.mirror) for (const n of notes) { n.lane = 4 - n.lane; if (n.dir) n.dir = -n.dir; if (n.way) for (const w of n.way) w.lane = 4 - w.lane; }
    c.notes = notes; c.pre = L.pre[lv] / (mod.fast || 1);                    // seconds from the dancer to the line at normal speed
  };
})();
