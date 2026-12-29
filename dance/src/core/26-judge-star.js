/* The referee's rules for the mode "star". A finger is at a place x on the line (0..4, also between the points); keys are fingers too (id 'k0'..'k4').
   Tap: put a finger down near the point. Swipe: put it down and move it to the side the arrow shows (or with keys: press the next point too); without the move it still counts, but at most GOOD.
   Hold and ribbon: stay near the point where the ribbon is; any finger will do, and changing fingers is fine. A bend is judged by when a finger reaches the new point. */
(function () {
  'use strict';
  const DN = globalThis.DN, REACH = .64, SWIPE = .27, WAIT = .32, SLIP = .16;
  const BEND = [.11, .18, .28];                                             // seconds after the bend: perfect, great, good
  const S = DN.StarRules = { REACH, SWIPE };
  const near = (J, lane, i) => { for (const f of J.fing) if (f.auto === i || Math.abs(f.x - lane) <= REACH * J.reach) return true; return false; };
  S.lost = (J, i) => { const n = J.items[i], t = n.at + J.win[3]; J.give(i, 4, J.win[3], false, t); if (n.end) { J.st[i] = 1; J.on[i] = 0; J.live.push({ i, t: Math.max(t, n.at), good: 0, away: 9, k: 1 }); J.emit({ type: 'hold', i, on: false }); } };   // the rest of a hold can still be caught
  S.press = (J, key, t) => S.down(J, 'k' + key, key, t);
  S.release = (J, key, t) => J.up('k' + key, t);
  S.down = (J, id, x, t) => {
    const F = J.fing, N = J.items, w = J.win, f = { id, x, auto: -1, x0: x, hx: x, ht: t }; F.push(f); let used = false;
    /* with keys the second key finishes the swipe */
    for (const a of J.arm) if (!a.done && Math.abs(x - N[a.i].lane - N[a.i].dir) < .5 && a.id !== id) { S.swiped(J, a, t); used = true; break; }
    const first = {}; for (let i = J.miss; i < N.length && N[i].at - t <= w[3]; i++) { const n = N[i]; if (J.st[i] || t - n.at > w[3] || Math.abs(n.lane - x) > REACH * J.reach) continue; const a = first[n.lane]; if (!a) first[n.lane] = [n]; else if (a.length < 2) a.push(n); }
    let best = null, bc = 9; for (const l in first) { const [a, b] = first[l]; let n = a; if (b && t - a.at > w[2] && Math.abs(t - b.at) < t - a.at) n = b; const c = Math.abs(t - n.at) + Math.abs(n.lane - x) * .22; if (c < bc) { bc = c; best = n; } }
    if (!best || used && Math.abs(t - best.at) > w[0]) return -1;
    for (const l in first) if (first[l][1] === best) S.lost(J, first[l][0].i);
    const d = t - best.at, i = best.i;
    if (best.dir) { J.st[i] = 1; J.arm.push({ i, id, t, d, x }); J.emit({ type: 'arm', i }); }
    else { if (best.end) { J.st[i] = 1; J.on[i] = 1; J.live.push({ i, t: Math.max(t, best.at), good: Math.max(0, d < w[1] ? d : 0), away: 0, k: 1 }); } J.give(i, J.level(d), d, false, t); if (best.end) J.emit({ type: 'hold', i, on: true }); }
    return i;
  };
  S.swiped = (J, a, t) => { a.done = 1; J.give(a.i, J.level(a.d), a.d, false, t); };
  S.move = (J, id, x, t) => {
    const f = J.fing.find(f => f.id === id); if (!f) return; const w = J.win; f.x = x;
    const a = J.arm.find(a => a.id === id && !a.done); if (a) { if ((x - a.x) * J.items[a.i].dir >= SWIPE) S.swiped(J, a, t); f.hx = x; f.ht = t; return; }
    /* a finger that is down already may swipe through a note as well */
    if (Math.abs(x - f.hx) >= SWIPE) { const dir = Math.sign(x - f.hx), N = J.items; for (let i = J.miss; i < N.length && N[i].at - t <= w[2]; i++) { const n = N[i]; if (J.st[i] || n.dir !== dir || t - n.at > w[3] || Math.abs(n.lane - f.hx) > REACH * J.reach) continue; J.give(i, J.level(t - n.at), t - n.at, false, t); break; } f.hx = x; f.ht = t; }
    else if (t - f.ht > .12) { f.hx = x; f.ht = t; }
  };
  S.up = (J, id, t) => { for (const a of J.arm) if (a.id === id && !a.done && a.id[0] !== 'k') { a.done = 1; J.give(a.i, Math.max(2, J.level(a.d)), a.d, false, t); } };
  /* swipes that never came */
  S.update = (J, t) => { const A = J.arm; for (let q = A.length - 1; q >= 0; q--) { const a = A[q]; if (!a.done && t > a.t + WAIT) { a.done = 1; J.give(a.i, Math.max(2, J.level(a.d)), a.d, false, a.t + WAIT); } if (a.done) A.splice(A.indexOf(a), 1); } S.holds(J, t); };
  S.holds = (J, t) => {
    for (let q = J.live.length - 1; q >= 0; q--) {
      const h = J.live[q]; if (!h) continue; const n = J.items[h.i], W = n.way, to = Math.min(t, n.end);
      while (h.t < to - 1e-6) {
        const d = Math.min(.02, to - h.t); h.t += d; const T = h.t;
        /* where the ribbon is now, and for a moment around a bend also the point before or after it */
        let on = false; if (!W) on = near(J, n.lane, h.i); else for (let k = 0; k < W.length && !on; k++) if (T >= W[k].at - .3 && (k + 1 === W.length || T <= W[k + 1].at + .22)) on = near(J, W[k].lane, h.i);
        if (on) { h.away = 0; h.good += d; } else { h.away += d; if (h.away <= SLIP) h.good += d; }
        const o = on || h.away <= SLIP ? 1 : 0; if (o !== J.on[h.i]) { J.on[h.i] = o; J.emit({ type: 'hold', i: h.i, on: !!o }); }
        while (W && h.k < W.length) { const b = W[h.k], e = T - b.at; if (e < -.1) break; if (near(J, b.lane, h.i)) J.give(h.i, e <= BEND[0] ? 0 : e <= BEND[1] ? 1 : 2, Math.max(0, e), false, T, h.k++); else if (e > BEND[2]) J.give(h.i, 4, e, false, T, h.k++); else break; }
      }
      if (t >= n.end) { while (W && h.k < W.length) J.give(h.i, 4, BEND[2], false, n.end, h.k++); const c = h.good / (n.end - n.at); J.finish(h.i, c >= .8 ? 0 : c >= .62 ? 1 : c >= .4 ? 2 : c >= .18 ? 3 : 4, 0, n.end); }
    }
  };
})();
