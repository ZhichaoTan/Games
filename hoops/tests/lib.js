// Shared by tests/levels.test.js and the measuring tools in dev/: how a player's throw goes on every kind of court.
'use strict';
const P = require('../src/physics.js');

// the longest cycle on the court (moving parts, blinking, gusts, a hoop that moves, swings, opens in turn, a rocking court ...):
// shots are tried from moments spread over it
function period(L) {
  let T = 0; const up = v => { if (v) T = Math.max(T, v); };
  (L.parts || []).forEach(p => { if (p.move) up(p.move.T); if (p.swing) up(p.swing.T); if (p.rot && p.rot.w) up(360 / Math.abs(p.rot.w)); if (p.blink) up(p.blink.T); if (p.gust) up(p.gust.T); });
  (L.hoops || []).forEach(h => { if (h.move) up(h.move.T); if (h.swing) up(h.swing.T); if (h.turn) up(h.turn.T); if (h.hops) up(h.hopT * h.hops.length); if (h.pulse) up(h.pulse.T); });
  if (L.tilt) up(L.tilt.T); if (L.swap) up(L.swap * 2);
  return T;
}
// a copy of the world as it is at time t
function at(world, t) { const w = world.clone(); if (t > w.t) { w.t = t; w.pose(t); w.pose(t); } return w; }
// where player i stands at time t, which way it faces, its aim range (on some courts the two change places)
function stand(w, L, i, t) {
  const s = w.seat(i, t == null ? w.t : t), spot = L[s ? 'p2' : 'p1'], sp = w.spotAt(i, t == null ? w.t : t);
  return { x: sp.x, y: sp.y, side: s ? -1 : 1, aim: spot.aim || (s ? [100, 160] : [20, 80]) };
}
// the ways to flap a winged ball: never, or whenever it is below a height
const FLAPS = [null, 250, 360, 470];
// player i's throw at angle u (0..1 of its range) and power, from the world's present moment.
// Answers how much of it scored (0..1; a winged ball is tried with each way of flapping) and what it reached
function shoot(w, L, i, u, pow, secs) {
  const st = stand(w, L, i), ang = st.aim[0] + (st.aim[1] - st.aim[0]) * u, v = P.throwOf(L, st, st.side, ang, pow);
  if (L.ball !== 'flap') { const r = w.tryShot(i, v.x, v.y, v.vx, v.vy, secs || 4.2); return { hit: r.hit ? 1 : 0, r: r }; }
  let n = 0, best = null; FLAPS.forEach(a => { const r = w.tryShot(i, v.x, v.y, v.vx, v.vy, secs || 4.2, null, a == null ? null : { auto: a }); if (r.hit) { n++; best = best || r; } });
  return { hit: n / FLAPS.length, r: best || { hit: false } };
}
// what a scoring throw reached: a hoop, a lamp, a pad ... (courts with their own way to win have several things to reach)
function target(r) { const e = r.ev; return !e ? '' : e.hoop ? 'h' + e.hoop.i : e.part ? e.part.t + e.part.i : e.blob ? 'player' : e.big ? 'big' : e.type; }
// everything player i has to be able to reach on this court
function targets(w, L, i) {
  const k = L.rule ? L.rule.k : '', of = f => w.parts.filter(f).map(p => p.t + p.i);
  if (k === 'both') return w.hoops.filter(h => P.counts(h, i)).map(h => 'h' + h.i);
  if (k === 'lamps') return of(p => p.t === 'lamp');
  if (k === 'paint') return of(p => p.mat === 'paint');
  if (k === 'pop') return of(p => p.t === 'balloon' && p.d.of != null && p.d.of !== i);
  if (k === 'stars') return of(p => p.t === 'star');
  if (k === 'boss') return of(p => p.t === 'boss');
  if (k === 'dodge') return ['player'];
  if (k === 'big' || k === 'potato') return ['big'];
  return [];
}
// the court after its first step is done: every lamp lit (the hoop is open), every timed gate just opened
function opened(world) {
  const w = world.clone(); let any = false;
  w.parts.forEach(p => { if (p.t === 'lamp') { p.lit = 1; any = true; } if (p.t === 'button') { const g = w.ids[p.d.opens]; if (g) { p.pressed = true; g.open = 1; g.opening = true; if (p.d.timed) g.shutT = w.t + p.d.timed; any = true; } } });
  w.hoops.forEach(h => { if (h.d.lock) h.lock = false; });
  if (any) { w.pose(w.t); w.pose(w.t); }
  return any ? w : null;
}
// the share of player i's throws that score: na angles × np powers, from each of the start moments; seen (a Map) counts what they reached.
// On a court where a second press puts the player where its ball is (me.warp), it is the share of second throws from the way of a first one.
function note(m, k) { m.set(k, (m.get(k) || 0) + 1); }
function rate(world, L, i, na, np, starts, seen) {
  let hits = 0, n = 0;
  for (const st of starts) {
    const w = at(world, st);
    if (L.me && L.me.warp) {
      const s0 = stand(w, L, i), f = (u, q) => s0.aim[0] + (s0.aim[1] - s0.aim[0]) * u;
      const A = Math.max(5, na / 3 | 0), B = Math.max(4, np / 4 | 0);
      for (let a = 0; a < A; a++) for (let p = 0; p < B; p++) {
        const v = P.launch(L, f((a + 0.5) / A), (p + 0.5) / B), hp = P.holdPos(s0, s0.side), way = w.path(i, hp.x, hp.y, v.vx, v.vy, 1.3);
        [0.35, 0.65, 0.95].forEach(tm => {
          const k = Math.floor(tm * 30) * 2; if (k + 1 >= way.length) return; const x = way[k], y = way[k + 1]; if (x < 20 || x > P.W - 20 || y < 70 || y > P.H - 20) return;
          const w2 = at(w, w.t + tm + 0.5);
          for (let c = 0; c < A; c++) for (let q = 0; q < B; q++) { const v2 = P.launch(L, f((c + 0.5) / A), (q + 0.5) / B), r = w2.tryShot(i, x, y, v2.vx, v2.vy, 3.5); n++; if (r.hit) { hits++; if (seen) note(seen, target(r)); } }
        });
      }
      continue;
    }
    for (let a = 0; a < na; a++) for (let p = 0; p < np; p++) { const r = shoot(w, L, i, (a + 0.5) / na, p / (np - 1)); n++; hits += r.hit; if (r.hit && seen) note(seen, target(r.r)); }
  }
  if (seen) seen.n = n;
  return n ? hits / n : 0;
}
// a run over the levels in k of n parts
function part() { const a = (process.argv.find(s => s.startsWith('--part=')) || '--part=1/1').slice(7).split('/').map(Number); return i => i % a[1] === a[0] - 1; }

module.exports = { P, period, at, stand, shoot, target, targets, opened, rate, part, FLAPS };
