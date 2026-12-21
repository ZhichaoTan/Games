// node hoops/tests/classic.test.js [--write[=id,id]] : the physics of the courts that were here before the 2026-12-21 extras must not move.
// For every court named in classic.json it flies the same throws as on the day the file was written (both players, three start
// moments, then a rally with several balls in the air) and compares a hash of every event and every end position, to the last bit.
// So "all switches off" plays exactly as before, and a change in physics.js that moves an old court shows up here.
// --write puts the present hashes in the file (all courts, or only the ids given): use it when a court is changed on purpose.
// --part=k/n checks every n-th court from the k-th on, so n of these can run at the same time (tests/all.js does that).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const P = require('../src/physics.js'), { LEVELS } = require('../src/levels.js');
const FILE = path.join(__dirname, 'classic.json');
const W = process.argv.find(a => a.startsWith('--write')), ids = W && W.includes('=') ? W.split('=')[1].split(',') : null;
const PT = (process.argv.find(a => a.startsWith('--part=')) || '--part=1/1').slice(7).split('/').map(Number);

function hashOf(L) {
  const h = crypto.createHash('sha1'), put = (...a) => h.update(a.map(v => typeof v === 'number' ? v.toString(36) : String(v)).join(',') + ';');
  // single throws, in a copy of the world, as the computer player and the level tests fly them
  [1, 1.2].forEach(rim => {
    const w = new P.World(L, { rim });
    [0, 1].forEach(i => {
      const spot = L[i ? 'p2' : 'p1']; if (!spot) return;
      [0, 0.7, 1.9].forEach(at => {
        for (let a = 0; a < 6; a++) for (let p = 0; p < 5; p++) {
          const sp = w.spotAt(i, at), hp = P.holdPos(sp, i ? -1 : 1), v = P.launch(L, spot.aim[0] + (spot.aim[1] - spot.aim[0]) * (a + 0.5) / 6, 0.1 + p * 0.2);
          const r = w.tryShot(i, hp.x, hp.y, v.vx, v.vy, 4.2, at); put(r.hit ? 1 : 0, r.t || 0, r.near);
        }
      });
    });
  });
  // a rally: both players throw again and again, the balls knock each other, things break
  const w = new P.World(L, {}); let n = 0;
  for (let s = 0; s < 240 * 7; s++) {
    if (s % 140 === 20) [0, 1].forEach(i => {
      const spot = L[i ? 'p2' : 'p1'], bl = w.blobs[i]; if (!spot || !bl) return;
      n++; const hp = P.holdPos({ x: bl.x, y: bl.y }, i ? -1 : 1), u = (n * 0.37) % 1, q = (n * 0.61) % 1;
      const v = P.launch(L, spot.aim[0] + (spot.aim[1] - spot.aim[0]) * u, 0.2 + q * 0.75); w.addBall(i, hp.x, hp.y, v.vx, v.vy);
    });
    w.events.length = 0; w.step();
    w.events.forEach(e => put(e.type, e.t, e.x || 0, e.y || 0, e.v || 0));
  }
  w.balls.forEach(b => put(b.id, b.x, b.y, b.vx, b.vy, b.rot, b.age));
  // the aiming dots, and a ball flown on in a copy (online)
  const c = new P.World(L, {}), hp = P.holdPos(L.p1, 1), v = P.launch(L, 50, 0.6);
  put(...c.preview(hp.x, hp.y, v.vx, v.vy, 0.4));
  for (let s = 0; s < 60; s++) c.step();
  const b = c.addBall(0, hp.x, hp.y, v.vx, v.vy); c.catchUp([b], 0, c.t); put(b.x, b.y, b.vx, b.vy, b.age);
  return h.digest('hex').slice(0, 16);
}

const old = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
if (W) {
  const out = ids ? old : {}; if (!ids) Object.keys(old).forEach(k => { if (k.startsWith('duel:')) out[k] = old[k]; }); // (the whole matches of play.test.js live in the same file)
  LEVELS.forEach(L => { if (!ids || ids.includes(L.id)) out[L.id] = hashOf(L); });
  fs.writeFileSync(FILE, '{\n' + Object.keys(out).map(k => '  "' + k + '": "' + out[k] + '"').join(',\n') + '\n}\n');
  console.log('classic: wrote', Object.keys(out).filter(k => !k.startsWith('duel:')).length, 'courts'); process.exit(0);
}
let bad = 0, n = 0;
Object.keys(old).filter(k => !k.startsWith('duel:')).forEach((id, q) => {
  if (q % PT[1] !== PT[0] - 1) return;
  const L = LEVELS.find(v => v.id === id); n++;
  if (!L) { bad++; console.log('FAIL ' + id + ': the court is gone'); return; }
  if (hashOf(L) !== old[id]) { bad++; console.log('FAIL ' + id + ': its throws fly another way than before'); }
});
console.log(`classic: ${n - bad} of ${n} courts fly exactly as before`);
process.exit(bad ? 1 : 0);
