// node hoops/dev/skill.js [--only=id,id] [--diff=1] [--both] [--quick] [--map]  (--map prints each hit map)
// How forgiving each court is for a person (no browser). The tap time (where the needle is) and the hold time (the power)
// are swept on a grid; every shot is flown with the real physics. Then the hit map is blurred by a person's timing:
// a tap lands about ±0.045 s off, a release about ±0.05 s off (one standard deviation).
//   area: the share of tap and hold times that score (a throw at random)
//   best: the chance of the best throw a careful player can aim for (the largest, widest patch of good shots)
// "down" marks a court where the players stand above the hoop and throw down at it.
// Moving courts are measured from three start moments spread over their longest cycle, and averaged.
'use strict';
const P = require('../src/physics.js');
const { LEVELS } = require('../src/levels.js');
const fs = require('fs'), path = require('path');
const arg = k => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const only = arg('only') ? arg('only').split(',') : null;
const diff = +(arg('diff') || 1), both = process.argv.includes('--both'), quick = process.argv.includes('--quick'), showMap = process.argv.includes('--map');
const base = fs.readFileSync(path.join(__dirname, '../src/app/00-base.js'), 'utf8');
const DIFF = eval('(' + base.match(/var DIFF = (\[[\s\S]*?\]);/)[1].replace(/\/\/.*$/gm, '') + ')');
const CHARGE = +base.match(/var CHARGE = ([\d.]+)/)[1];
const SWEEP = DIFF[diff].sweep, RIM = DIFF[diff].rim;
const ST = quick ? 0.035 : 0.025, SIG_T = 0.045, SIG_H = 0.05;
// the longest cycle on the court; moving courts are measured from three moments spread over it
function period(L) {
  let T = 0;
  (L.parts || []).forEach(p => {
    if (p.move) T = Math.max(T, p.move.T); if (p.swing) T = Math.max(T, p.swing.T); if (p.rot && p.rot.w) T = Math.max(T, 360 / Math.abs(p.rot.w));
    if (p.blink) T = Math.max(T, p.blink.T); if (p.gust) T = Math.max(T, p.gust.T);
  });
  (L.hoops || []).forEach(h => { if (h.move) T = Math.max(T, h.move.T); if (h.hops) T = Math.max(T, h.hopT * h.hops.length); if (h.pulse) T = Math.max(T, h.pulse.T); });
  return T;
}

function aimAt(spot, i, tau) {
  const a = spot.aim || (i ? [100, 160] : [20, 80]);
  return a[0] + (a[1] - a[0]) * (0.5 - 0.5 * Math.cos(2 * Math.PI * tau / SWEEP));
}
// hit map over tau in [0, SWEEP/2] and hold in [0, CHARGE]
function hitMap(L, i, start) {
  const w0 = new P.World(L, { rim: RIM });
  const spot = L[i ? 'p2' : 'p1'], side = i ? -1 : 1;
  const nt = Math.round(SWEEP / 2 / ST) + 1, nh = Math.round(CHARGE / ST) + 1, map = [];
  for (let a = 0; a < nt; a++) {
    const row = [];
    for (let h = 0; h < nh; h++) {
      const tau = a * ST, hold = h * ST, tr = start + tau + hold;
      const w = w0.clone(); if (tr > 0) { w.t = tr; w.pose(tr); w.pose(tr); }
      const bl = w.blobs[i], hp = P.holdPos({ x: bl.x, y: bl.y }, side);
      const v = P.launch(L, aimAt(spot, i, tau), Math.min(1, hold / CHARGE));
      const r = w.tryShot(i, hp.x, hp.y, v.vx, v.vy, 4.2);
      row.push(r.hit ? 1 : 0);
    }
    map.push(row);
  }
  return map;
}
// blur the map by the timing noise; tau mirrors at both ends (the needle comes back), hold reflects at 0 and at full power
function blurBest(map) {
  const nt = map.length, nh = map[0].length;
  const kern = s => { const r = Math.ceil(3 * s / ST), k = []; let sum = 0; for (let d = -r; d <= r; d++) { const v = Math.exp(-0.5 * (d * ST / s) ** 2); k.push(v); sum += v; } return k.map(v => v / sum); };
  const kt = kern(SIG_T), kh = kern(SIG_H), rt = (kt.length - 1) / 2, rh = (kh.length - 1) / 2;
  const refl = (j, n) => { const p = 2 * (n - 1); j = ((j % p) + p) % p; return j < n ? j : p - j; };
  let best = 0, area = 0;
  const tmp = map.map(row => row.map((_, h) => { let s = 0; for (let d = -rh; d <= rh; d++) s += kh[d + rh] * row[refl(h + d, nh)]; return s; }));
  for (let a = 0; a < nt; a++) for (let h = 0; h < nh; h++) {
    let s = 0; for (let d = -rt; d <= rt; d++) s += kt[d + rt] * tmp[refl(a + d, nt)][h];
    if (s > best) best = s; area += map[a][h];
  }
  return { best, area: area / (nt * nh) };
}

const t0 = Date.now(), rows = [];
LEVELS.forEach((L, li) => {
  if (only && !only.includes(L.id)) return;
  const per = period(L), starts = per ? [0, per / 3, per * 2 / 3] : [0];
  const spots = both ? [0, 1] : [0];
  const res = spots.map(i => {
    let b = 0, a = 0;
    starts.forEach(s => {
      const m = hitMap(L, i, s), r = blurBest(m); b += r.best; a += r.area;
      if (showMap) { // rows: the needle (tap time), columns: the power (hold time); # scores
        console.log(`${L.id} p${i + 1} from ${s.toFixed(2)} s: rows angle ${L[i ? 'p2' : 'p1'].aim.join('..')}°, columns power 0..1`);
        m.forEach((row, a) => console.log(aimAt(L[i ? 'p2' : 'p1'], i, a * ST).toFixed(0).padStart(4) + ' ' + row.map(v => v ? '#' : '.').join('')));
      }
    });
    return { best: b / starts.length, area: a / starts.length };
  });
  const down = (L.hoops || []).every(h => h.y > L.p1.y + 60);
  rows.push({ li, id: L.id, kind: L.kind, down, res });
  console.log(String(li + 1).padStart(2), L.id.padEnd(10), L.kind.padEnd(8), (down ? 'down' : '').padEnd(5),
    res.map(r => 'area ' + (r.area * 100).toFixed(1).padStart(5) + '%  best ' + (r.best * 100).toFixed(0).padStart(3) + '%').join('   '));
});
const avg = f => rows.length ? rows.reduce((s, r) => s + f(r), 0) / rows.length : 0;
const dn = rows.filter(r => r.down), up = rows.filter(r => !r.down);
const mean = (rs, k) => rs.length ? (rs.reduce((s, r) => s + r.res[0][k], 0) / rs.length * 100).toFixed(1) : '-';
console.log(`\ndiff ${diff}: throwing down (${dn.length}) area ${mean(dn, 'area')}% best ${mean(dn, 'best')}%; others (${up.length}) area ${mean(up, 'area')}% best ${mean(up, 'best')}%; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
