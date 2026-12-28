/* Charts for the mode "fall": four lanes, two thumbs (left hand lanes 0 1, right hand 2 3). Loaded before or after 20-chart.js; DN.Chart.make calls it. */
(function () {
  'use strict';
  const DN = globalThis.DN, C = DN.Chart = DN.Chart || {};
  C.fall = (c, seed, o) => {
    const { song, lv, mod } = c, L = C.LIMITS.fall, T = i => C.time(song, i), hand = l => l >> 1, r = DN.rng(seed);
    const R = C.rhythm(song, { lv, avg: L.avg[lv], peak: L.peak[lv], gap: L.gap[lv], apart: [4, 5, 6][lv], rest: 2, under: lv === 0 ? null : (x, until) => x.s % (lv === 1 ? 4 : 2) === 0 && x.s < until - 2 });
    const notes = [], lastL = [-9, -9, -9, -9], lastH = [-9, -9], busy = [-9, -9], use = [0, 0, 0, 0];
    /* where a melody note lies between the lowest and the highest note of its four bars: 0..3 */
    const span = {}; for (const x of R) if (x.m) { const k = x.s >> 6, a = span[k] = span[k] || [99, 0]; a[0] = Math.min(a[0], x.m); a[1] = Math.max(a[1], x.m); }
    let pl = -1, pm = 0, pt = -9, flip = 0, sec = null, chordAt = -9;
    const put = (l, x, t) => { const n = { i: 0, lane: l, at: t }; if (x.hold) { n.end = T(x.s + x.hold); busy[hand(l)] = n.end + .12; lastL[l] = lastH[hand(l)] = n.end; } else { lastL[l] = t; lastH[hand(l)] = t; } use[l]++; notes.push(n); };
    for (const x of R) {
      const t = T(x.s), free = l => t - lastL[l] >= L.lane[lv] - 1e-6 && t - lastH[hand(l)] >= L.hand[lv] - 1e-6 && t >= busy[hand(l)];
      if (x.sec !== sec) { sec = x.sec; flip = DN.rng(seed + sec.kind)() < .5 ? 1 : 0; for (let i = 0; i < 4; i++) use[i] = 0; }     // the same kind of section sits the same way round
      let want; if (x.m) { const a = span[x.s >> 6]; want = a[1] > a[0] ? (x.m - a[0]) / (a[1] - a[0]) * 3 : 1.5; } else { want = x.k && !x.sn ? .6 : x.sn ? 2.4 : x.s % 8 < 4 ? 1 : 2; if (flip) want = 3 - want; }
      let best = -1, bc = 1e9; const g = t - pt, lowUse = Math.min(...use);
      for (let l = 0; l < 4; l++) {
        if (!free(l)) continue; let cost = Math.abs(l - want) + (use[l] - lowUse) * .13 + r() * .3;
        if (pl >= 0 && hand(l) === hand(pl)) cost += g < .4 ? 1.6 : .5; if (l === pl) cost += x.m && x.m === pm ? .1 : 1;
        if (x.m && pm && pl >= 0) { const d = Math.sign(x.m - pm), e = Math.sign(l - pl); if (d && e !== d) cost += e ? 1.3 : .6; }
        if (cost < bc) { bc = cost; best = l; }
      }
      if (best < 0) continue;
      put(best, x, t);
      /* two at once on strong beats: one for each hand */
      const strong = x.s % 4 === 0 && !x.hold && !x.under && t - chordAt >= [99, 1.6, .55][lv] && (lv === 1 ? x.e >= .7 && x.s % 16 === 0 : lv === 2 && x.e >= .55 && (x.acc || x.sn && x.m || x.k && x.m));
      if (strong) { const h = 1 - hand(best), pair = [[h * 2 + (best & 1 ^ 1)], [h * 2 + (best & 1)]].map(a => a[0]); if (r() < .4) pair.reverse(); const l = pair.find(free); if (l !== undefined) { put(l, { hold: 0 }, t); chordAt = t; } }
      if (x.m || pl < 0) pm = x.m; pl = best; pt = t;
    }
    if (mod.mirror) for (const n of notes) n.lane = 3 - n.lane;
    notes.sort((a, b) => a.at - b.at || a.lane - b.lane).forEach((n, i) => n.i = i);
    c.notes = notes; c.pre = [1.8, 1.45, 1.15][lv] / (mod.fast || 1);     // seconds from the top to the line at normal speed
  };
})();
