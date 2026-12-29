/* Charts for the mode "bubble": circles in small figures that the eye can foresee (lines, arcs, waves, zigzags, left and right in turn), quiet slides on held notes with a pause after them.
   Lengths are measured in the shorter side of the field, so circles stay round: a point (x, y) of the field lies at (x * c.sx, y * c.sy). Times, numbers and groups never depend on the shape of the field, places do. */
(function () {
  'use strict';
  const DN = globalThis.DN, C = DN.Chart = DN.Chart || {}, r4 = v => Math.round(v * 1e4) / 1e4, TAU = 6.28319;
  /* a figure: place of the note k when it lies d along the way (s = one step); the first one is at 0, 0 */
  const FIG = {
    line: d => [d, 0],
    arc: (d, k, s) => { const q = s * 1.75; return [q * Math.sin(d / q), q * (1 - Math.cos(d / q))]; },
    ring: (d, k, s) => { const q = s * 1.08; return [q * Math.sin(d / q), q * (1 - Math.cos(d / q))]; },
    wave: (d, k, s) => [d * .86, s * .42 * Math.sin(d / s * 1.571)],
    zig: (d, k, s) => [d * .62, k & 1 ? s * .8 : 0],
    step: (d, k, s) => [(k + 1 >> 1) * s, (k >> 1) * s],                       // one across, one down, one across
    sides: (d, k, s, w) => [k & 1 ? w : 0, k * s * .56],                       // left and right in turn: one for each thumb
  };
  const KIND = [['line', 'arc', 'sides', 'arc'], ['arc', 'zig', 'line', 'sides', 'wave', 'ring'], ['ring', 'zig', 'wave', 'step', 'arc', 'sides', 'line']];
  C.bubble = (c, seed, o) => {
    const { song, lv, mod } = c, L = C.LIMITS.bubble, s16 = 15 / song.bpm, a = DN.clamp(o.aspect || 1, .5, 3), W = c.sx = Math.max(1, a), H = c.sy = Math.max(1, 1 / a), wide = W >= 1.35;
    const R = [.122, .112, .1][lv], pre = [1.7, 1.45, 1.15][lv]; c.aspect = a; c.r = R * (mod.small ? .72 : 1); c.hit = R * (mod.small ? 1.35 : 1.62); c.ball = R * (mod.small ? 1.7 : 1.95); c.pre = pre / (mod.fast || 1);   // circle as drawn, reach of a finger, reach while following the ball, seconds a circle is seen before its time
    const rows = C.rhythm(song, { lv, avg: L.avg[lv], peak: L.peak[lv], gap: L.gap[lv], apart: [9, 6, 5][lv], long: [6, 4, 3][lv], min: [.7, .6, .45][lv], rest: [6, 4, 3][lv] + (s16 < .11 ? 1 : 0), under: null });
    /* groups: a bar (two on easy), cut in the middle when it is full, and after each slide */
    const G = []; let g = null; { const bar = q => q.s >> (lv ? 4 : 5), n = {}; for (const q of rows) n[bar(q)] = (n[bar(q)] || 0) + 1; for (const q of rows) { const b = bar(q), id = b * 2 + (n[b] > 5 && q.s % 16 >= 8 ? 1 : 0); if (!g || g.id !== id || g.q[g.q.length - 1].hold) G.push(g = { id, b, sec: q.sec, q: [] }); g.q.push(q); } }
    const m = R * 1.25, x0 = m, x1 = W - m, y0 = m, y1 = H - m, inside = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const notes = [], seen = [], mem = {}; let px = W / 2, py = H / 2, dir = 0, pt = -9;
    /* nothing may lie closer than `far` to another circle that is on the screen at the same time */
    const clear = (x, y, t, far) => { for (let i = seen.length - 1; i >= 0; i--) { const q = seen[i]; if (t - q.t > pre + .05) { if (t - q.t > 8) break; continue; } const dx = x - q.x, dy = y - q.y; if (dx * dx + dy * dy < far * far) return false; } return true; };
    const room = (x, y, t) => { let d = 9; for (let i = seen.length - 1; i >= 0; i--) { const q = seen[i]; if (t - q.t > pre + .05) { if (t - q.t > 8) break; continue; } d = Math.min(d, Math.hypot(x - q.x, y - q.y)); } return d; };
    G.forEach((g, gi) => {
      const T = g.q.map(q => C.time(song, q.s)), n = g.q.length, sec = Math.round(g.sec.at / 4), ph = g.b * (lv ? 1 : 2) - sec & 3, half = g.id & 1, form = ph === 2 ? 'B' : 'A', key = g.sec.kind + form + half + (g.q[0].s & 15) + '.' + Math.min(n, 4), r = DN.rng(seed + '|' + g.sec.kind + '|' + form + half), kinds = KIND[lv];
      let kind = r.pick(kinds); if (wide && r() < .45) kind = 'sides'; if (n < 3 && kind !== 'sides') kind = 'line'; const turned = ph === 1 || ph === 3 && lv === 2, was = mem[key], a0 = r() * TAU, wait = T[0] - pt;
      let gaps = 9; for (let i = 1; i < n; i++) gaps = Math.min(gaps, T[i] - T[i - 1]);
      const run = [0]; for (let i = 1; i < n; i++) run.push(run[i - 1] + DN.clamp((T[i] - T[i - 1]) / gaps, 1, 1.3));     // equal times, equal steps; a longer wait makes a slightly longer step
      const lim = pt < 0 ? 9 : DN.clamp(1.7 * wait, 2.3 * R, .95), like = pt < 0 ? 0 : DN.clamp(.55 * wait, 2.2 * R, .5), goal = wide ? W * (gi & 1 ? .73 : .27) : W / 2; let best = null, bc = 1e9;
      const starts = []; for (let i = 0; i < 12; i++) for (const d of [2.2 * R, like * 1.05, like * 1.5]) starts.push([px + Math.cos(i * TAU / 12) * d, py + Math.sin(i * TAU / 12) * d]); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) starts.push([DN.lerp(x0, x1, i / 4), DN.lerp(y0, y1, j / 4)]); if (was) starts.push([turned ? W - was.x : was.x, was.y]);
      for (const [far, list] of [[2.2, [kind]], [2, [kind, 'arc', 'zig', 'line']], [1.8, ['ring', 'zig', 'arc', 'step', 'line']]]) {
        for (const [ki, k] of list.entries()) for (const s of [2.55 * R, 2.25 * R]) {
          const side = k === 'sides', w = side ? DN.clamp(Math.min(W * .5, 2.3 * gaps), 2.3 * R, .85) : 0, F = run.map((d, i) => FIG[k](d * s, i, s, w)), turns = side ? 1 : n < 2 ? 1 : 12;
          for (const [x, y] of starts) {
            if (!inside(x, y) || !clear(x, y, T[0], far * R)) continue; const go = Math.hypot(x - px, y - py); if (go > lim) continue;
            for (let q = 0; q < turns; q++) for (const mx of [1, -1]) for (const my of side ? [1, -1] : [1]) {
              const an = q * TAU / 12, ca = Math.cos(an), sa = Math.sin(an), P = []; let ok = true, cx = 0, cy = 0;
              for (let i = 0; i < n && ok; i++) { const u = F[i][0] * (side ? mx : 1), v = F[i][1] * (side ? my : mx), X = x + u * ca - v * sa, Y = y + u * sa + v * ca; if (!inside(X, Y) || i && !clear(X, Y, T[i], far * R)) { ok = false; break; } for (let j = i - 1; j >= 0 && T[i] - T[j] < pre + .05; j--) if (Math.hypot(X - P[j][0], Y - P[j][1]) < far * R * .98) { ok = false; break; } P.push([X, Y]); cx += X / n; cy += Y / n; }
              if (!ok) continue; const want = was ? turned ? Math.PI - was.a : was.a : a0, from = go > .01 ? Math.atan2(y - py, x - px) : dir;
              const cost = Math.abs(go - like) * 1.1 + ki * .5 + (s < 2.4 * R ? .12 : 0) + (side ? 0 : (1 - Math.cos(an - want)) * .16 + (1 - Math.cos(an - from)) * .1) + (was ? (Math.abs(x - (turned ? W - was.x : was.x)) + Math.abs(y - was.y)) * .35 : 0) + Math.abs(cx - goal) * (wide && !side ? .5 : .12) + Math.abs(cy / H - .57) * .2;
              if (cost < bc) { bc = cost; best = { P, a: an, x, y }; }
            }
          }
        } if (best) break;
      }
      if (best) { if (!was) mem[key] = { x: turned ? W - best.x : best.x, y: best.y, a: turned ? Math.PI - best.a : best.a }; }
      g.q.forEach((q, i) => {
        const t = T[i]; let x, y; if (best) [x, y] = best.P[i]; else { let bd = -9; x = px; y = py; const lm = Math.max(2 * R, 2.4 * (t - pt)); for (let u = 0; u < 13; u++) for (let v = 0; v < 13; v++) { const X = DN.lerp(x0, x1, u / 12), Y = DN.lerp(y0, y1, v / 12), d = Math.hypot(X - px, Y - py), z = Math.min(room(X, Y, t), 2 * R) * 4 - d * .3 - Math.max(0, d - lm) * 3; if (z > bd) { bd = z; x = X; y = Y; } } }   // no figure fits: the nearest free place
        dir = Math.atan2(y - py, x - px); const note = { i: notes.length, x: r4(x / W), y: r4(y / H), at: t, n: i + 1, g: gi }; notes.push(note); px = x; py = y; pt = t;
        if (!q.hold) { seen.push({ x, y, t }); return; }
        const dur = C.time(song, q.s + q.hold) - t, way = slide(x, y, dir, DN.clamp(dur * [.2, .28, .4][lv], R * [2.8, 3.1, 3.3][lv], [.46, .62, .85][lv]), t, DN.rng(seed + 's' + gi)); note.end = t + dur; note.path = way.map(p => [r4(p[0] / W), r4(p[1] / H)]); for (const p of way) seen.push({ x: p[0], y: p[1], t: note.end });
        const e = way[way.length - 1], f = way[way.length - 2]; px = e[0]; py = e[1]; dir = Math.atan2(e[1] - f[1], e[0] - f[0]); pt = note.end;
      });
    });
    /* easy: almost straight; normal: one soft arc; hard: also S curves */
    function slide(x, y, dir, len, t, r) {
      const kind = r(), S = lv === 2 && kind > .55, bend = S ? 1.35 : [.3, .95, 1.5][lv] * (.4 + .6 * kind), sg0 = r() < .5 ? 1 : -1; let best = null, bc = 1e9;
      for (let sh = 0; sh < 7 && !best; sh++) {
        const l = Math.max(R * 1.7, len * [1, .85, .7, .55, .8, .6, .45][sh]), far = R * [2, 2, 2, 2, 1.7, 1.3, 0][sh], N = Math.max(8, Math.ceil(l / .035));
        for (let k = 0; k < 24; k++) for (const sg of [sg0, -sg0]) {
          const a0 = k * TAU / 24; let X = x, Y = y, ok = true; const p = [[x, y]];
          for (let i = 0; i < N; i++) { const u = (i + .5) / N, an = a0 + sg * (S ? bend * .5 * Math.sin(u * TAU) : bend * (u - .5)); X += Math.cos(an) * l / N; Y += Math.sin(an) * l / N; if (!inside(X, Y) || i * l / N > R * .6 && !clear(X, Y, t, far)) { ok = false; break; } p.push([X, Y]); }
          if (!ok) continue; const cost = (1 - Math.cos(a0 - dir)) * .4 + (sg === sg0 ? 0 : .1) + Math.hypot(X / W - .5, Y / H - .5) * .5; if (cost < bc) { bc = cost; best = p; }   // it ends towards the middle, so that the next circle has room
        }
      }
      if (best) return best; const p = [], ex = DN.clamp(W / 2, x - R * 1.7, x + R * 1.7), ey = DN.clamp(H / 2 + (Math.abs(W / 2 - x) < R ? R * 1.7 : 0), y - R * 1.7, y + R * 1.7); for (let i = 0; i <= 8; i++) p.push([DN.lerp(x, ex, i / 8), DN.lerp(y, ey, i / 8)]); return p;
    }
    if (mod.mirror) for (const q of notes) { q.x = r4(1 - q.x); if (q.path) for (const p of q.path) p[0] = r4(1 - p[0]); }
    c.notes = notes; c.groups = G.length;
  };
})();
