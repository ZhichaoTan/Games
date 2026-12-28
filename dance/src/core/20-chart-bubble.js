/* Charts for the mode "bubble": circles along a smooth way over the field, slides on held notes. Lengths are measured in the shorter side of the field, so circles stay round: a point (x, y) of the field lies at (x * c.sx, y * c.sy). */
(function () {
  'use strict';
  const DN = globalThis.DN, C = DN.Chart = DN.Chart || {}, r4 = v => Math.round(v * 1e4) / 1e4;
  C.bubble = (c, seed, o) => {
    const { song, lv, mod } = c, L = C.LIMITS.bubble, s16 = 15 / song.bpm, a = DN.clamp(o.aspect || 1, .5, 3), r = DN.rng(seed + 'way');
    const W = c.sx = Math.max(1, a), H = c.sy = Math.max(1, 1 / a), R = [.105, .095, .086][lv], pre = [1.15, .95, .8][lv], speed = [.46, .62, .85][lv] * (W * H) ** .35;
    c.aspect = a; c.r = R * (mod.small ? .72 : 1); c.hit = c.r * (mod.small ? 1.7 : 1.5); c.ball = c.r * 2.3; c.pre = pre / (mod.fast || 1);   // circle as drawn, reach of a finger, reach while following the ball, seconds a circle is seen before its time
    const rows = C.rhythm(song, { lv, avg: L.avg[lv], peak: L.peak[lv], gap: L.gap[lv], apart: [3, 4, 5][lv], rest: 2 + (s16 < .11 ? 1 : 0), under: null });
    const m = R * 1.3, x0 = m, x1 = W - m, y0 = m, y1 = H - m, inside = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, far = 2.12 * R;
    const notes = [], seen = []; let x = W / 2, y = H / 2, dir = r() * 6.283, turn = .45, pt = -9, g = -1, bar = -1, n = 0;
    const room = (px, py, t) => { let d = 9; for (let i = seen.length - 1; i >= 0; i--) { const q = seen[i]; if (t - q.t > pre + .15) { if (t - q.t > 8) break; continue; } const e = Math.hypot(px - q.x, py - q.y); if (e < d) d = e; } return d; };
    for (const q of rows) {
      const t = C.time(song, q.s), dt = t - pt, b = Math.floor(q.s / (lv === 0 ? 32 : 16)); if (b !== bar) { bar = b; n = 0; g++; if (r() < .55) turn = (r() < .5 ? -1 : 1) * (.25 + r() * .55); }
      const D = pt < 0 ? 0 : DN.clamp(speed * dt, far * 1.02, Math.min(.68, .3 * (W + H))); let best = null, bc = 1e9;
      if (pt >= 0) for (let k = 0; k < 40; k++) {                             // try ways to go on, take the smoothest that is free
        const off = (k >> 1) * (k & 1 ? 1 : -1) * .16, an = dir + turn + off;
        for (const f of [1, .88, 1.2, 1.5]) {
          const d = Math.max(far * 1.01, D * f), px = x + Math.cos(an) * d, py = y + Math.sin(an) * d; if (!inside(px, py)) continue; const free = room(px, py, t); if (free < far) continue;
          const mx = Math.abs(px / W - .5) * 2, my = Math.abs(py / H - .5) * 2, cost = Math.abs(off) + Math.abs(f - 1) * 1.2 + (mx ** 4 + my ** 4) * .55 - Math.min(free, .4) * .3; if (cost < bc) { bc = cost; best = [px, py, an]; }
        }
      }
      if (!best && pt >= 0) { let bd = -1; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const px = DN.lerp(x0, x1, i / 8), py = DN.lerp(y0, y1, j / 8), d = Math.min(room(px, py, t), far * 1.2) - Math.hypot(px - x, py - y) * .1; if (d > bd) { bd = d; best = [px, py, Math.atan2(py - y, px - x)]; } } turn = -turn; }
      if (!best) best = [x, y, dir];
      x = best[0]; y = best[1]; dir = best[2]; const note = { i: notes.length, x: r4(x / W), y: r4(y / H), at: t, n: ++n, g }; notes.push(note);
      if (q.hold) {
        const dur = C.time(song, q.s + q.hold) - t, way = slide(x, y, dir, turn, DN.clamp(dur * [.36, .45, .55][lv], R * 2.4, 1.05), t);
        if (way) { note.end = t + dur; note.path = way.map(p => [r4(p[0] / W), r4(p[1] / H)]); for (const p of way) seen.push({ x: p[0], y: p[1], t: note.end }); const e = way[way.length - 1], f = way[way.length - 2]; x = e[0]; y = e[1]; dir = Math.atan2(e[1] - f[1], e[0] - f[0]); pt = note.end; continue; }
      }
      seen.push({ x, y, t }); pt = t;
    }
    function slide(x, y, dir, turn, len, t) {                                 // arcs and soft S curves; the one with most room wins
      let best = null, bc = 1e9; const kind = r();
      for (let sh = 0; sh < 7 && !best; sh++) {
        const l = Math.max(R * 1.6, len * [1, .75, .55, .4, .7, .45, .3][sh]), clear = far * [.97, .97, .97, .97, .82, .6, 0][sh], N = Math.max(6, Math.ceil(l / .035));
        for (let k = 0; k < 24; k++) for (const sg of [Math.sign(turn), -Math.sign(turn)]) {
          const a0 = dir + (k >> 1) * (k & 1 ? 1 : -1) * .26, bend = sg * (kind < .35 ? 1.1 : kind < .7 ? 2.1 : 1.7), s = kind >= .7; let px = x, py = y, ok = true, free = 9; const p = [[x, y]];
          for (let i = 0; i < N; i++) { const u = (i + .5) / N, an = a0 + (s ? bend * .5 * Math.sin(u * 6.283) : bend * (u - .15)); px += Math.cos(an) * l / N; py += Math.sin(an) * l / N; if (!inside(px, py)) { ok = false; break; } if (i * l / N > R * .5) free = Math.min(free, room(px, py, t)); if (free < clear) { ok = false; break; } p.push([px, py]); }
          if (!ok) continue; const cost = Math.abs(a0 - dir) + (sg === Math.sign(turn) ? 0 : .3) - Math.min(free, .4); if (cost < bc) { bc = cost; best = p; }
        }
      }
      return best;
    }
    if (mod.mirror) for (const q of notes) { q.x = r4(1 - q.x); if (q.path) for (const p of q.path) p[0] = r4(1 - p[0]); }
    c.notes = notes; c.groups = g + 1;
  };
})();
