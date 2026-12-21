// node hoops/tests/levels.test.js [--full] [--only=id,id]
// Plays every level with the real controls: angles across each spot's aim range × powers 0..1, launched from the held ball.
// Fails when a spot can never score, when a held ball sits inside geometry, or a part is far off the court.
// Runs at normal difficulty (rim ×1) and at easy (rim ×1.2, fewer samples). Fails when a spot never scores at either.
// Warns at normal when a spot is too easy (> 30%, easy levels exempt), too hard (< 2.5%; mix levels < 1.5%) or unfair (p1/p2 ratio > 2).
'use strict';
const P = require('../src/physics.js');
const { LEVELS, KINDS } = require('../src/levels.js');
const full = process.argv.includes('--full');
const onlyArg = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const only = onlyArg ? onlyArg.split(',') : null;
const NA = full ? 40 : 20, NP = full ? 30 : 16, EA = full ? 24 : 10, EP = full ? 20 : 9;
let fails = 0, warns = 0;
const t0 = Date.now();
// the longest cycle on the court (moving parts, blinking, gusts, a hoop that moves, jumps or breathes): shots are tried from moments spread over it
function period(L) {
  let T = 0;
  (L.parts || []).forEach(p => {
    if (p.move) T = Math.max(T, p.move.T); if (p.swing) T = Math.max(T, p.swing.T); if (p.rot && p.rot.w) T = Math.max(T, 360 / Math.abs(p.rot.w));
    if (p.blink) T = Math.max(T, p.blink.T); if (p.gust) T = Math.max(T, p.gust.T);
  });
  (L.hoops || []).forEach(h => { if (h.move) T = Math.max(T, h.move.T); if (h.hops) T = Math.max(T, h.hopT * h.hops.length); if (h.pulse) T = Math.max(T, h.pulse.T); });
  return T;
}

function overlapAtHold(w, spot, side) {
  // a still probe ball at the hold position: anything it touches overlaps the held ball
  const hp = P.holdPos(spot, side), probe = w.clone(), b = probe.addBall(9, hp.x, hp.y, 0, 0), bad = [];
  b.r = P.BALL_R - 2; probe.g = 0;
  probe.contact = function (ball, p) { if (p.d && p.mat !== 'blob') bad.push(p.d.t + '(' + (p.mat || '') + ')'); else if (p.mat === 'rim' || p.mat === 'board') bad.push(p.mat); };
  probe.stepBall(b);
  return [...new Set(bad)];
}

const rows = [], all = [];
LEVELS.forEach((L, li) => {
  if (only && !only.includes(L.id)) return;
  const w = new P.World(L), we = new P.World(L, { rim: 1.2 });
  const per = period(L), ns = full ? 4 : 3;
  const starts = per ? Array.from({ length: ns }, (_, k) => +(k * per / ns).toFixed(3)) : [0];
  const res = [], eres = [];
  ['p1', 'p2'].forEach((k, i) => {
    const spot = L[k]; if (!spot) return;
    const side = i ? -1 : 1, aim = spot.aim || (i ? [100, 160] : [20, 80]);
    const ov = overlapAtHold(w, w.blobs[i] ? { x: w.blobs[i].x, y: w.blobs[i].y } : spot, side);
    if (ov.length) { fails++; console.log(`FAIL ${L.id} ${k}: held ball overlaps ${ov.join(' ')}`); }
    const frac = (world, na, np) => {
      let hits = 0, n = 0;
      for (const st of starts) {
        const ws = world.clone(); if (st) { ws.t = st; ws.pose(st); ws.pose(st); }
        const bl = ws.blobs[i]; const sp = bl ? { x: bl.x, y: bl.y } : spot;
        const hp = P.holdPos(sp, side);
        for (let a = 0; a < na; a++) {
          const ang = aim[0] + (aim[1] - aim[0]) * (a + 0.5) / na;
          for (let p = 0; p < np; p++) {
            const pow = p / (np - 1), v = P.launch(L, ang, pow);
            const r = ws.tryShot(i, hp.x, hp.y, v.vx, v.vy, 4.2);
            n++; if (r.hit) hits++;
          }
        }
      }
      return hits / n;
    };
    res.push(frac(w, NA, NP)); eres.push(frac(we, EA, EP));
  });
  // parts inside the court
  (L.parts || []).forEach(p => {
    const xs = [p.x, p.x1, p.x2].filter(v => v != null);
    xs.forEach(x => { if (x < -100 || x > 1380) { fails++; console.log(`FAIL ${L.id}: part at x=${x} is off the court`); } });
    const ys = [p.y, p.y1, p.y2].filter(v => v != null);
    ys.forEach(y => { if (y < 64 && p.t !== 'zone' && !(p.t === 'bar' && Math.max(p.y1, p.y2) >= 64)) { warns++; console.log(`warn ${L.id}: part reaches into the top bar (y=${y})`); } });
  });
  if (!KINDS[L.kind]) { fails++; console.log(`FAIL ${L.id}: unknown kind ${L.kind}`); }
  const flags = [];
  const low = L.kind === 'mix' ? 0.015 : 0.025;
  eres.forEach((f, i) => { if (f === 0) { fails++; flags.push(`p${i + 1} NEVER scores on easy`); } });
  res.forEach((f, i) => {
    if (f === 0) { fails++; flags.push(`p${i + 1} NEVER scores`); }
    else if (f < low) { warns++; flags.push(`p${i + 1} too hard`); }
    else if (f > 0.3 && !L.easy) { warns++; flags.push(`p${i + 1} too easy`); }
  });
  if (res.length === 2 && res[0] && res[1] && Math.max(res[0], res[1]) / Math.min(res[0], res[1]) > 2) { warns++; flags.push('unfair'); }
  rows.push([String(li + 1).padStart(2), L.id.padEnd(10), L.kind.padEnd(8), (L.easy ? 'easy' : '').padEnd(4), res.map(f => (f * 100).toFixed(1).padStart(5) + '%').join('  '), '|', eres.map(f => (f * 100).toFixed(1).padStart(5) + '%').join('  '), flags.join(', ')]);
  all.push(res, eres);
});
console.log('\n #  id         kind     easy  normal p1   p2    | easy p1    p2    notes');
rows.forEach(r => console.log(r.join(' ')));
const norm = all.filter((_, i) => i % 2 === 0).flat(), ez = all.filter((_, i) => i % 2 === 1).flat();
if (norm.length) console.log(`normal: ${(Math.min(...norm) * 100).toFixed(1)}% to ${(Math.max(...norm) * 100).toFixed(1)}%; easy: ${(Math.min(...ez) * 100).toFixed(1)}% to ${(Math.max(...ez) * 100).toFixed(1)}%`);
const kinds = new Set(LEVELS.map(L => L.kind));
console.log(`\n${LEVELS.length} levels, ${kinds.size} kinds, ${LEVELS.filter(L => L.easy).length} easy; ${fails} failures, ${warns} warnings; ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (LEVELS.length < 26) { console.log('FAIL fewer than 26 levels'); fails++; }
if (kinds.size < 14) { console.log('FAIL fewer than 14 kinds'); fails++; }
process.exit(fails ? 1 : 0);
