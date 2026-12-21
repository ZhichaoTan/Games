// node hoops/tests/levels.test.js [--full] [--only=id,id] [--part=k/n]   (tests/all.js runs it in parts at the same time)
// Plays every level with the real controls: angles across each spot's aim range × powers 0..1, launched from the held ball.
// Fails when a spot can never score, when a held ball sits inside geometry, or a part is far off the court.
// Runs at normal difficulty (rim ×1) and at easy (rim ×1.2, fewer samples). Fails when a spot never scores at either.
// On a court with its own way to win every goal (each lamp, pad, star, hoop ...) must be within reach, and the hoop once it is open.
// Warns at normal when a spot is too easy (> 30%, easy levels exempt), too hard (< 2.5%; mix levels < 1.5%) or unfair (p1/p2 ratio > 2).
'use strict';
const { P, period, stand, targets, opened, rate, part } = require('./lib.js');
const { LEVELS, KINDS, CHAPTERS } = require('../src/levels.js');
const mine = part();
const full = process.argv.includes('--full');
const onlyArg = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const only = onlyArg ? onlyArg.split(',') : null;
const NA = full ? 40 : 20, NP = full ? 30 : 16, EA = full ? 24 : 10, EP = full ? 20 : 9;
let fails = 0, warns = 0;
const t0 = Date.now();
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
  if (only ? !only.includes(L.id) : !mine(li)) return;
  const w = new P.World(L), we = new P.World(L, { rim: 1.2 });
  const per = period(L), ns = 4; // (4 moments: a hoop that swings left and right then treats both players alike)
  const starts = per ? Array.from({ length: ns }, (_, k) => +(k * per / ns).toFixed(3)) : [0];
  const res = [], eres = [], more = [], flags = [];
  ['p1', 'p2'].forEach((k, i) => {
    const spot = L[k]; if (!spot) return;
    const st = stand(w, L, i, 0), ov = overlapAtHold(w, st, st.side);
    if (ov.length) { fails++; console.log(`FAIL ${L.id} ${k}: held ball overlaps ${ov.join(' ')}`); }
    const seen = new Map(), want = targets(w, L, i);
    res.push(rate(w, L, i, NA, NP, starts, seen)); eres.push(rate(we, L, i, EA, EP, starts));
    want.forEach(q => { if (!seen.has(q)) { fails++; flags.push(`p${i + 1} never reaches ${q}`); } });
    if (want.length) more.push('each ' + want.map(q => ((seen.get(q) || 0) / seen.n * 100).toFixed(1)).join('/'));
    const o = opened(w), oe = opened(we); // the second half of a court with lamps or a timed gate
    if (o) {
      const got = new Map(), when = L.parts.some(p => p.timed) ? [0] : starts, f = rate(o, L, i, NA, NP, when, got), fe = rate(oe, L, i, EA, EP, when, got); more.push(f);
      if (![...got.keys()].some(q => q[0] === 'h')) { fails++; flags.push(`p${i + 1} never scores in the open hoop`); }
      if (L.parts.some(p => p.t === 'button' && p.timed)) { // the button itself has to be within reach
        let hits = 0; for (let a = 0; a < NA; a++) for (let p = 0; p < NP; p++) { const c = w.clone(), s = stand(c, L, i), v = P.throwOf(L, s, s.side, s.aim[0] + (s.aim[1] - s.aim[0]) * (a + 0.5) / NA, p / (NP - 1)); c.throwBall(i, v.x, v.y, v.vx, v.vy); for (let q = 0; q < 500 && !c.parts.some(e => e.pressed); q++) c.step(); if (c.parts.some(e => e.pressed)) hits++; }
        more.push(hits / NA / NP); if (hits / NA / NP < 0.02) { fails++; flags.push(`p${i + 1} hardly reaches the button`); }
        res[i] = Math.max(res[i], f); eres[i] = Math.max(eres[i], fe);
      }
    }
  });
  // parts inside the court
  (L.parts || []).forEach(p => {
    const xs = [p.x, p.x1, p.x2].concat((p.pts || []).map(v => v[0])).filter(v => v != null);
    xs.forEach(x => { if (x < -100 || x > 1380) { fails++; console.log(`FAIL ${L.id}: part at x=${x} is off the court`); } });
    const ys = [p.y, p.y1, p.y2].filter(v => v != null);
    ys.forEach(y => { if (y < 64 && p.t !== 'zone' && !(p.t === 'bar' && Math.max(p.y1, p.y2) >= 64)) { warns++; console.log(`warn ${L.id}: part reaches into the top bar (y=${y})`); } });
  });
  if (!KINDS[L.kind]) { fails++; console.log(`FAIL ${L.id}: unknown kind ${L.kind}`); }
  const low = L.kind === 'mix' || L.low ? 0.015 : 0.025;
  eres.forEach((f, i) => { if (f === 0) { fails++; flags.push(`p${i + 1} NEVER scores on easy`); } });
  res.forEach((f, i) => {
    if (f === 0) { fails++; flags.push(`p${i + 1} NEVER scores`); }
    else if (f < low) { warns++; flags.push(`p${i + 1} too hard`); }
    else if (f > 0.3 && !L.easy && !L.rule) { warns++; flags.push(`p${i + 1} too easy`); }
  });
  if (res.length === 2 && res[0] && res[1] && Math.max(res[0], res[1]) / Math.min(res[0], res[1]) > 2) { warns++; flags.push('unfair'); }
  rows.push([String(li + 1).padStart(2), L.id.padEnd(10), L.kind.padEnd(8), (L.easy ? 'easy' : '').padEnd(4), res.map(f => (f * 100).toFixed(1).padStart(5) + '%').join('  '), '|', eres.map(f => (f * 100).toFixed(1).padStart(5) + '%').join('  '), more.length ? more.map(f => typeof f === 'string' ? f : 'then ' + (f * 100).toFixed(0) + '%').join(' ') : '', flags.join(', ')]);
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
