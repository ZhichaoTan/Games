// node hoops/tests/play.test.js [--part=k/n] [--only=id,id] [--write-from=<src folder>] : whole matches with the game's own code (tests/app.js), no browser.
//  1. Two players with a fixed list of presses play on every court of classic.json with all switches off: the match must go exactly as it
//     did before the extras of 2026-12-21 (hashes under "duel:" in classic.json, written from that version's sources with --write-from).
//  2. The extra switches one by one: what each of them does, and that it does nothing when it is off.
//  3. Two computer players on every court with all switches on: nothing breaks, all numbers stay sane, and somebody wins.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { load, random } = require('./app.js');
const FILE = path.join(__dirname, 'classic.json'), arg = k => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const PT = (arg('part') || '1/1').split('/').map(Number), only = arg('only') ? arg('only').split(',') : null, mine = q => q % PT[1] === PT[0] - 1;
const old = JSON.parse(fs.readFileSync(FILE, 'utf8')), FR = 1 / 60;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
const opts = ex => ({ c1: 'mochi', c2: 'berry', target: 5, lv: 1, diff: 1, ex: ex || [], set: 'all' });

// ---- 1. the plain game ----
function duel(g, id) {
  const li = g.LV.LEVELS.findIndex(L => L.id === id), h = crypto.createHash('sha1'), rnd = random(li * 7 + 5), next = [0.8, 1.1], down = [false, false], q = v => Math.round(v * 1e6) / 1e6;
  const G = g.start('duo', opts(), li);
  for (let n = 0; n < 60 * 24; n++) {
    const tt = n * FR; [0, 1].forEach(i => { if (tt < next[i]) return; down[i] = !down[i]; next[i] = tt + (down[i] ? 0.05 + rnd() * 0.95 : 0.05 + rnd() * 0.9); G.pl[i].wantDown = down[i]; });
    g.frame(FR);
    if (G.round > 1 || g.log.over) { h.update('next'); break; } // (what comes after this court is drawn at random)
    if (n % 3 === 0) h.update([G.phase, G.round, G.wins.join(), ...G.world.balls.filter(b => !b.dead).map(b => [q(b.x), q(b.y), q(b.vx), b.owner].join()), ...G.pl.map(p => [q(p.aimT), q(p.holdT), p.hasBall ? 1 : 0, p.shots, q(p.x)].join())].join(';') + '|');
  }
  return h.digest('hex').slice(0, 16);
}
if (arg('write-from')) {
  const g = load({ src: path.resolve(arg('write-from')) }); let n = 0;
  Object.keys(old).filter(k => !k.startsWith('duel:')).forEach(id => { old['duel:' + id] = duel(g, id); n++; });
  fs.writeFileSync(FILE, '{\n' + Object.keys(old).map(k => '  "' + k + '": "' + old[k] + '"').join(',\n') + '\n}\n'); console.log('play: wrote', n, 'duels'); process.exit(0);
}
const plain = load({}); let same = 0, all = 0;
Object.keys(old).filter(k => k.startsWith('duel:')).forEach((k, q) => { const id = k.slice(5); if (!mine(q) || (only && !only.includes(id))) return; all++; if (duel(plain, id) === old[k]) same++; else ok(false, id + ': with all switches off a match does not go as it did before'); });
pass += same;

// ---- 2. the switches ----
if (PT[0] === 1 && !only) {
  const g = load({ seed: 11 }), LI = 0, run = (G, s) => { for (let n = 0; n < s * 60; n++) g.frame(FR); };
  const go = (ex, li, mode) => { const G = g.start(mode || 'duo', opts(ex), li == null ? LI : li); for (let n = 0; n < 240 && G.phase !== 'live'; n++) g.frame(FR); return G; };
  const tap = (G, i, s) => { G.pl[i].wantDown = true; run(G, s || 0.05); G.pl[i].wantDown = false; run(G, 0.05); };
  const hit = (G, i, by, v) => { const bl = G.world.blobs[i]; return G.world.addBall(by, bl.x - (i ? -1 : 1) * -60, bl.y - 40, (i ? 1 : -1) * (v || 700), 0); }; // a ball flying at player i's head from the middle of the court
  let G = go([]); hit(G, 1, 0); run(G, 0.3); ok(G.pl[1].stun === 0 && G.pl[1].mood === 'dizzy', 'plain: a ball on the head only makes a face');
  G.pl[1].wantDown = true; run(G, 0.2); ok(G.pl[1].hold, 'plain: that player can still charge');
  G = go([]); tap(G, 0); ok(G.pl[0].shots === 1 && G.world.blobs[0].hop === 0, 'plain: a short press throws and does not jump');
  run(G, 0.5); tap(G, 0, 0.3); ok(G.world.balls.filter(b => !b.dead && b.owner === 0).length === 1, 'plain: one ball each');
  G = go(['stun']); hit(G, 1, 0, 700); run(G, 0.25); const s0 = G.pl[1].stunMax; ok(G.pl[1].stun > 1.5 && s0 >= 2 && s0 <= 3.5, 'stun: ' + s0);
  G.pl[1].wantDown = true; run(G, 0.2); ok(!G.pl[1].hold, 'stun: no charging while dizzy'); G.pl[1].wantDown = false; run(G, 0.02);
  const s1 = G.pl[1].stun; for (let k = 0; k < 4; k++) tap(G, 1, 0.03); ok(G.pl[1].stun < s1 - 0.6, 'stun: tapping wakes sooner');
  run(G, 3.5); ok(G.pl[1].stun === 0, 'stun: it ends'); hit(G, 1, 0, 700); run(G, 0.02); G = go(['stun']); hit(G, 0, 0, 700); run(G, 0.3); ok(G.pl[0].stun === 0, 'stun: not by your own ball');
  const over = (ex, by) => { const G = go(ex), bl = G.world.blobs[1], b = G.world.addBall(by, bl.x - 70, bl.y - 88, 800, -30); run(G, 0.3); return [G.pl[1].stun > 0, b.vx < 0]; }; // a ball at the height of the ball held over the head
  ok(over(['stun'], 0).join() === 'true,true', 'stun: hitting the held ball counts'); ok(over([], 0).join() === 'false,false', 'plain: a ball flies through the held one'); ok(over(['stun'], 1).join() === 'false,false', 'stun: your own ball does not');
  G = go(['stun']); G.pl[0].wantDown = true; run(G, 0.3); ok(G.pl[0].hold, 'stun: charging'); g.f.daze(G, G.pl[0], 2.5); run(G, 0.05); ok(!G.pl[0].hold && !G.pl[0].ball, 'stun: a charge is lost'); G.pl[0].wantDown = false; run(G, 0.1); ok(G.pl[0].shots === 0, 'stun: letting go then throws nothing');
  G = go(['jump']); tap(G, 0); ok(G.pl[0].shots === 0 && G.world.blobs[0].hop > 20, 'jump: a tap jumps'); run(G, 1); ok(G.world.blobs[0].hop === 0, 'jump: and comes down'); tap(G, 0, 0.4); ok(G.pl[0].shots === 1, 'jump: holding throws');
  tap(G, 0); ok(G.world.blobs[0].hop > 20 && G.pl[0].shots === 1, 'jump: also with the ball away');
  G = go(['jump', 'stun']); tap(G, 1); run(G, 0.05); { const bl = G.world.blobs[1], b = G.world.addBall(0, bl.x - 80, bl.y - bl.hop - 40, 700, 0); run(G, 0.2); ok(b.owner === 1 && b.vx < 0 && G.pl[1].stun === 0, 'header: the ball changes hands and goes back ' + b.owner + ' ' + Math.round(b.vx)); }
  G = go(['multi']); [0, 1, 2, 3].forEach(() => { tap(G, 0, 0.55); run(G, 0.42); }); ok(new Set(G.world.balls.filter(b => !b.dead && b.owner === 0).map(b => Math.floor(b.id))).size <= 3, 'multi: three at most');
  G = go(['multi']); tap(G, 0, 0.9); run(G, 0.4); tap(G, 0, 0.9); ok(G.world.balls.filter(b => !b.dead && b.owner === 0).length === 2 || G.phase !== 'live', 'multi: the last ball stays');
  // items
  const it = k => { const G = go(['items']); g.f.giveItem(G, 0, k, 400, 300); run(G, 0.05); return G; }, thrown = G => { tap(G, 0, 0.5); return G.world.balls.filter(b => !b.dead && b.owner === 0); };
  ok(thrown(it('triple')).length === 3, 'item: three at once'); ok(thrown(it('mini'))[0].r < 18, 'item: a small ball'); ok(thrown(it('bomb'))[0].k === 'bomb', 'item: a bomb'); ok(thrown(it('home'))[0].k === 'home', 'item: a homing ball');
  G = it('mini'); thrown(G); run(G, 0.6); thrown(G); run(G, 0.6); ok(thrown(G)[0].k !== 'mini', 'item: two small balls, not three');
  G = it('freeze'); ok(G.pl[1].ice > 2 && !G.pl[0].ice, 'item: freeze'); G.pl[1].wantDown = true; run(G, 0.3); ok(!G.pl[1].hold, 'frozen: no charging'); G.pl[1].wantDown = false; run(G, 2.4); ok(G.pl[1].ice === 0, 'frozen: it ends');
  G = it('spin'); run(G, 0.05); ok(G.pl[1].aimK > 2 && G.pl[0].aimK === 1, 'item: a mad needle'); G = it('big'); { const b = (tap(G, 1, 0.5), G.world.balls.find(b => b.owner === 1)); ok(b && b.r > 30, 'item: a giant ball'); }
  G = it('wall'); ok(G.world.parts.some(p => p.d.xw === 2 && p.alive) && !G.world.parts.some(p => p.d.xw === 1 && p.alive), 'item: a wall in front of the other one'); run(G, 7); ok(!G.world.parts.some(p => p.d.xw && p.alive), 'item: the wall goes');
  G = it('shield'); g.f.giveItem(G, 1, 'freeze', 600, 300); run(G, 0.05); ok(G.pl[0].ice === 0 && G.pl[0].shield <= 0, 'item: a shield stops one trick'); G = it('scope'); ok(G.pl[0].scope === 3, 'item: a scope');
  G = go(['items']); { const q = g.f.spawnItem(G, 'scope'); G.world.addBall(0, q.x - 90, q.y, 700, -60); run(G, 0.4); ok(G.pl[0].scope > 0 && !G.world.items.length, 'items: a ball picks one up'); }
  G = go([]); run(G, 12); ok(!G.world.items.length && !G.world.gold && !G.xs.ev, 'plain: no items, no golden ball, no surprises');
  // the golden ball, surprises, the other switches
  G = go(['gold']); G.world.gold = { x: 640, y: 200, y0: 200, vx: 0, a: 0, r: 20, gone: false }; G.world.addBall(1, 700, 210, -600, 0); run(G, 0.3); ok(G.wins[1] === 1 && G.phase === 'goal' && G.kind === 'gold', 'gold: it wins the round');
  g.EVENTS.forEach(k => { const G = go(['event'], 1); g.f.startEvent(G, k); run(G, 1); ok(G.xs.k === '' && G.world.gm === 1, 'event ' + k + ': a warning first'); run(G, 1.6); ok(G.xs.k === k, 'event ' + k + ': it runs'); if (G.phase === 'live') { run(G, 6.2); ok(G.xs.k !== k && G.world.gm === 1 && !G.world.wx && G.world.rk === 1, 'event ' + k + ': and ends'); } });
  { const G = go(['event'], 1); g.f.startEvent(G, 'bighoop'); run(G, 3); ok(G.world.hoops[0].rim > G.world.hoops[0].rim0 * 1.5, 'event: a bigger hoop'); }
  G = go(['grow']); G.xs.live = 38; run(G, 0.1); ok(G.world.hoops[0].rim > G.world.hoops[0].rim0 * 1.7, 'grow: the hoop is bigger after a while'); G = go([]); run(G, 30); ok(Math.abs(G.world.hoops[0].rim - G.world.hoops[0].rim0) < 1e-9, 'plain: the hoop keeps its size');
  G = go(['help']); G.wins = [0, 2]; run(G, 0.1); ok(G.pl[0].aimK < 0.8 && G.pl[1].aimK === 1, 'help: a slower needle for the one behind'); G = go(['stun']); G.wins = [0, 2]; run(G, 0.1); ok(G.pl[0].aimK === 1, 'no help when it is off');
  G = go(['flap']); tap(G, 0, 0.45); run(G, 0.25); { const b = G.pl[0].ball, v = b.vy; tap(G, 0, 0.03); ok(b.vy < v - 50 && b.flapd && G.pl[0].shots === 1, 'flap: a tap lifts the ball ' + Math.round(v) + ' ' + Math.round(b.vy)); }
  G = go(['steal']); { const a = G.world.addBall(0, 500, 200, 900, 0), b = G.world.addBall(1, 600, 200, 60, 0); G.pl[0].ball = a; G.pl[1].ball = b; run(G, 0.2); ok(b.owner === 0, 'steal: the faster ball takes the other'); }
  // which courts come up
  const L = g.LV.LEVELS, isOld = q => ['easy', 'mid', 'hard', 'new'].includes(L[q].ch), rule = q => !!L[q].rule;
  ok(!g.f.drawCourts('bot', {}, 'all').some(rule) && g.f.drawCourts('bot', { rules: 1 }, 'all').filter(rule).length === L.filter(q => q.rule).length, 'courts with their own way to win come only with the switch');
  ok(g.f.drawCourts('duo', {}, 'old').every(isOld) && g.f.drawCourts('duo', {}, 'old').length === 44 && !g.f.drawCourts('duo', {}, 'new').some(isOld), 'the two sets of courts');
  for (let k = 0; k < 20; k++) { const o = g.f.drawCourts('duo', { rules: 1 }, 'all'); ok(new Set(o).size === o.length && o.length === L.length && L[o[0]].easy && L[o[1]].easy, 'every court once, two easy ones first'); }
  L.forEach((q, i) => { if (!isOld(i)) { const M = g.start('solo', opts(), i); ok(g.f.tipOf(M).length > 3, q.id + ' has a line of help'); } });
}

// ---- 3. two computers, everything on ----
const sane = (G, id) => { const bad = v => !(Math.abs(v) < 1e5); if (G.world.balls.some(b => !b.dead && (bad(b.x) || bad(b.y) || bad(b.vx) || bad(b.vy))) || G.pl.some(p => bad(p.x) || bad(p.y) || bad(p.aimT)) || G.world.items.length > 2 || G.world.balls.length > 40 || G.pl.some(p => p.stun > 3.5 || p.ice > 2.3)) { ok(false, id + ': a number is off'); return false; } return true; };
let slow = [], courts = 0, secs = 0;
plain.LV.LEVELS.forEach((L, li) => {
  if (!mine(li) || (only && !only.includes(L.id))) return; courts++;
  const g = load({ seed: li + 1, think: 5 }), G = g.start('bot', opts(g.EX), li); let n = 0;
  try { for (; n < 60 * 75 && G.round === 1 && !g.log.over; n++) { G.pl[0].kind = 'bot'; g.frame(FR); if (n % 6 === 0 && !sane(G, L.id)) break; } } catch (e) { ok(false, L.id + ': ' + e.message + ' ' + String(e.stack).split('\n').slice(1, 3).join(' ')); return; }
  secs += n * FR; if (G.round === 1 && !g.log.over) slow.push(L.id); else pass++;
});
console.log(`play: ${pass} passed, ${fail} failed; ${same} of ${all} old courts play as before; ${courts} courts with everything on, ${(secs / Math.max(1, courts)).toFixed(0)} s a round on average` + (slow.length ? '; nobody won in 75 s on ' + slow.join(', ') : ''));
process.exit(fail ? 1 : 0);
