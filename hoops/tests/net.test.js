// node hoops/tests/net.test.js [--lag=60] [--part=k/n] [--only=id,id] [--ex=all|none|stun,jump] [--v] : online play without a browser.
// Two copies of the game (tests/app.js), a host and a guest, are joined by a made-up link with a delay, jitter and lost messages.
// Both players press at random on every court. The host's world is written down, and what the guest saw is compared with it at the
// same world time: where the balls are, what is broken, lit or painted, where the players are. Also: how big the messages get, and
// whether anything flickers (gone, back, gone again) on the guest's page.
'use strict';
const { load, random } = require('./app.js');
const arg = (k, d) => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const LAG = +arg('lag', 60), JIT = +arg('jit', 12), LOSS = +arg('loss', 0.04), PT = arg('part', '1/1').split('/').map(Number), only = arg('only') ? arg('only').split(',') : null, V = process.argv.includes('--v');
const EXS = arg('ex', 'all'), SECS = +arg('secs', 12), FR = 1000 / 60;

function play(li, exs, seed) {
  let now = 0; const rnd = random(seed * 31 + 7), wire = [], last = { host: 0, guest: 0 }, size = { n: 0, sum: 0, max: 0 };
  // reliable messages keep their order; snapshots can be lost and can overtake each other
  const post = (to, m, fast) => { const s = JSON.stringify(m); if (m.t === 'f') { size.n++; size.sum += s.length; size.max = Math.max(size.max, s.length); } if (fast && rnd() < LOSS) return; let at = now + LAG + (rnd() * 2 - 1) * JIT; if (!fast) at = last[to] = Math.max(last[to], at); wire.push({ to, at, s }); };
  const mk = (me, other) => load({ seed: seed + (me === 'host' ? 1 : 2), now: () => now, net: { on: true, host: me === 'host', rtt: LAG * 2, lat() { return Math.min(0.3, this.rtt / 2000); }, send: m => post(other, m, false),
    sendStart(M) { this.epoch++; this.send(H.net.startMsg(M)); }, snapT: 0, tick(M, dt) { this.snapT -= dt; if (this.snapT > 0) return; this.snapT = 1 / 30; post('guest', H.net.packSnap(M), true); } } });
  const H = mk('host', 'guest'), E = mk('guest', 'host'), ex = exs === 'all' ? H.EX : exs === 'none' ? [] : exs.split(',');
  const take = side => { const due = wire.filter(q => q.to === side && q.at <= now).sort((a, b) => a.at - b.at); due.forEach(q => { wire.splice(wire.indexOf(q), 1); const m = JSON.parse(q.s); if (side === 'host') H.net.hostPlay(m); else if (m.t === 'start') E.net.guestStart(m); else E.net.guestPlay(m); }); };
  const M = H.start('net', { c1: 'mochi', c2: 'berry', target: 5, diff: 1, ex, set: 'all' }, li), press = [{ i: 0, next: 1500, down: false }, { i: 1, next: 1700, down: false }];
  const hist = [], seen = [], key = b => (b.gs ? 'g' + b.gs : 'h' + Math.floor(b.id)) + '.' + Math.round((b.id - Math.floor(b.id)) * 10);
  const shot = (G, t0) => ({ t: G.world.t, now, ph: G.phase, b: G.world.balls.filter(b => !b.dead).map(b => [key(b), b.x, b.y, b.owner, b.x + (b.ex || 0), b.y + (b.ey || 0), b.r]), p: G.world.parts.map(p => [p.alive ? 1 : 0, p.lit ? 1 : 0, p.own, p.pressed ? 1 : 0, p.x || p.ax || 0, p.y || p.ay || 0, p.a || 0]),
    pl: G.pl.map(p => [p.x, p.y - (G.world.blobs[p.i].hop || 0), p.stun > 0 ? 1 : 0, p.ice > 0 ? 1 : 0, p.item, p.hasBall ? 1 : 0]), h: G.world.hoops.map(h => [h.x, h.y, h.rim, h.lock ? 1 : 0, h.done]), it: G.world.items.length, ev: G.xs.k, wins: G.wins.join(), rs: G.rs ? [G.rs.sc[0], G.rs.sc[1], G.rs.own, G.rs.left] : null });
  let hostR = 1;
  for (let n = 0; n < (SECS + 2) * 60; n++) {
    now = n * FR; take('host');
    press.forEach(q => { const T = q.i ? E.G : H.G; if (!T || now < q.next) return; q.down = !q.down; q.next = now + (q.down ? (rnd() < 0.4 ? 40 + rnd() * 60 : 200 + rnd() * 700) : 60 + rnd() * 700); const pl = T.pl[q.i]; if (pl) pl.wantDown = q.down; });
    H.frame(FR / 1000); if (H.G.phase === 'goal' && H.G.goalReal > 1.2) break; // one round is enough
    hist.push(shot(H.G));
    now += 7; take('guest'); if (E.G) { E.frame(FR / 1000); if (E.G.round === hostR) seen.push(shot(E.G)); }
  }
  // the guest against the host at the same world time
  const r = { gap: [], jump: 0, balls: 0, ghosts: 0, wrong: 0, back: 0, body: [], hoop: [], part: [], size, secs: hist.length / 60, stun: [0, 0] }; let k = 0, gone = {}, odd = {}, oddN = {};
  const HOLD = (2 * LAG + 2 * JIT + 120) / 1000; // how long a difference may last: until the answer is back
  seen.forEach((g, n) => {
    while (k + 1 < hist.length && hist[k + 1].t < g.t) k++; const a = hist[k], b = hist[k + 1]; if (!b || a.ph !== 'live' || g.ph !== 'live' || g.t < a.t || g.t > b.t) return;
    const u = (g.t - a.t) / (b.t - a.t || 1), mix = (x, y) => x + (y - x) * u, near = (id, dt) => { for (let q = k; q >= 0 && hist[q].t > g.t - dt; q--) if (hist[q].b.some(z => z[0] === id)) return true; for (let q = k; q < hist.length && hist[q].t < g.t + dt; q++) if (hist[q].b.some(z => z[0] === id)) return true; return false; };
    g.b.forEach(z => { const p = a.b.find(q => q[0] === z[0]), s = b.b.find(q => q[0] === z[0]); r.balls++; if (p && s) { if (Math.hypot(p[1] - s[1], p[2] - s[2]) < 200) r.gap.push(Math.hypot(mix(p[1], s[1]) - z[1], mix(p[2], s[2]) - z[2])); } else if (!near(z[0], HOLD)) r.ghosts++; });
    if (n) { const o = seen[n - 1]; g.b.forEach(z => { const q = o.b.find(c => c[0] === z[0]); if (q && Math.hypot(z[4] - q[4], z[5] - q[5]) > 90) r.jump++; }); g.p.forEach((p, i) => { if (o.p[i][0] && !p[0]) { if (gone[i]) r.back++; gone[i] = 1; } }); }
    // a thing that stays wrong for longer than an answer takes
    const diff = (id, bad) => { if (!bad) { odd[id] = null; return; } if (odd[id] == null) odd[id] = g.t; else if (g.t - odd[id] > HOLD && !oddN[id + odd[id]]) { oddN[id + odd[id]] = 1; r.wrong++; if (V) console.log('   ', H.LV.LEVELS[li].id, 'wrong', id, 'since', odd[id].toFixed(2), JSON.stringify(id[0] === 'p' ? [a.p[+id.slice(1)], g.p[+id.slice(1)]] : id === 'r' ? [a.rs, g.rs] : id === 'e' ? [a.ev, g.ev] : id === 'n' ? [a.it, g.it] : [a.pl, g.pl])); } };
    g.p.forEach((p, i) => { const h = a.p[i], h2 = b.p[i]; diff('p' + i, [0, 1, 2, 3].some(q => p[q] !== h[q] && p[q] !== h2[q])); if (p[0] && h[0] && h2[0] && Math.hypot(h[4] - h2[4], h[5] - h2[5]) < 60) r.part.push(Math.hypot(mix(h[4], h2[4]) - p[4], mix(h[5], h2[5]) - p[5]) + 60 * Math.abs(mix(h[6], h2[6]) - p[6])); });
    g.pl.forEach((p, i) => { const h = a.pl[i], h2 = b.pl[i]; diff('s' + i, p[2] !== h[2] && p[2] !== h2[2]); diff('i' + i, p[4] !== h[4]); if (Math.hypot(h[0] - h2[0], h[1] - h2[1]) < 60) r.body.push(Math.hypot(mix(h[0], h2[0]) - p[0], mix(h[1], h2[1]) - p[1])); if (h[2]) r.stun[i] = 1; });
    diff('e', g.ev !== a.ev && g.ev !== b.ev); diff('n', Math.abs(g.it - a.it) > 0 && Math.abs(g.it - b.it) > 0);
    if (g.rs) diff('r', g.rs.some((v, i) => Math.abs(v - a.rs[i]) > 0.3 && Math.abs(v - b.rs[i]) > 0.3));
    g.h.forEach((p, i) => { const h = a.h[i], h2 = b.h[i]; diff('h' + i, (p[3] !== h[3] && p[3] !== h2[3]) || (p[4] !== h[4] && p[4] !== h2[4])); if (Math.hypot(h[0] - h2[0], h[1] - h2[1]) < 60) r.hoop.push(Math.hypot(mix(h[0], h2[0]) - p[0], mix(h[1], h2[1]) - p[1]) + Math.abs(mix(h[2], h2[2]) - p[2])); });
  });
  r.end = H.G.phase === 'goal' ? (E.G && E.G.phase === 'goal' && E.G.wins.join() === H.G.wins.join() && E.G.winner === H.G.winner && E.G.kind === H.G.kind ? 'same' : 'other') : ''; // the round's end came across
  return r;
}
const pc = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
module.exports = { play, pc };
if (require.main === module) {
  const L = load({}).LV.LEVELS; let fails = 0, all = { gap: [], body: [], part: [], hoop: [], jump: 0, balls: 0, ghosts: 0, wrong: 0, back: 0, n: 0, max: 0, sum: 0, cnt: 0, won: 0 };
  L.forEach((lv, li) => {
    if (li % PT[1] !== PT[0] - 1 || (only && !only.includes(lv.id))) return; let r;
    try { r = play(li, EXS, li + 1); } catch (e) { fails++; console.log('FAIL ' + lv.id + ': ' + e.message + ' ' + String(e.stack).split('\n').slice(1, 4).join(' ')); return; }
    if (r.end === 'other') { fails++; console.log('FAIL ' + lv.id + ': the guest did not see how the round ended'); } if (r.end) all.won++; if (r.wrong) { fails++; console.log('FAIL ' + lv.id + ': ' + r.wrong + ' things stay different on the guest’s page (see --v)'); }
    all.n++; ['gap', 'body', 'part', 'hoop'].forEach(k => { all[k] = all[k].concat(r[k]); }); ['jump', 'balls', 'ghosts', 'wrong', 'back'].forEach(k => { all[k] += r[k]; }); all.max = Math.max(all.max, r.size.max); all.sum += r.size.sum; all.cnt += r.size.n;
    if (V || only) console.log(lv.id.padEnd(12), 'balls: half within', pc(r.gap, 0.5).toFixed(1), '90%', pc(r.gap, 0.9).toFixed(0), '99%', pc(r.gap, 0.99).toFixed(0), '| parts 99%', pc(r.part, 0.99).toFixed(1), 'hoops', pc(r.hoop, 0.99).toFixed(1), 'bodies', pc(r.body, 0.99).toFixed(1), '| jumps', r.jump, 'ghosts', r.ghosts, 'wrong', r.wrong, 'back', r.back, '| bytes', Math.round(r.size.sum / r.size.n), r.size.max, '|', r.secs.toFixed(0) + 's');
  });
  // with a link of up to 80 ms the guest must see nearly all balls where they are (a flap or a jump of the other player comes late, that is all)
  if (LAG <= 80 && !only) [['balls', pc(all.gap, 0.5), 2], ['balls (90%)', pc(all.gap, 0.9), 8], ['balls (99%)', pc(all.gap, 0.99), 90], ['parts', pc(all.part, 0.99), 6], ['hoops', pc(all.hoop, 0.99), 6], ['ghosts', all.ghosts / Math.max(1, all.balls), 0.003], ['message size', all.max, 1500]].forEach(q => { if (q[1] > q[2]) { fails++; console.log('FAIL ' + q[0] + ': ' + q[1].toFixed(2) + ', at most ' + q[2] + ' allowed'); } });
  console.log(`net (lag ${LAG} ms, ${EXS}): ${all.n} courts, ${all.won} rounds won, ${fails} failures; balls: half within ${pc(all.gap, 0.5).toFixed(1)} px, 90% ${pc(all.gap, 0.9).toFixed(1)}, 99% ${pc(all.gap, 0.99).toFixed(0)}; parts 99% ${pc(all.part, 0.99).toFixed(1)}, hoops 99% ${pc(all.hoop, 0.99).toFixed(1)}, players 99% ${pc(all.body, 0.99).toFixed(1)}; ball jumps ${all.jump}, ghosts ${all.ghosts} of ${all.balls}, wrong things ${all.wrong}, flickers ${all.back}; message ${Math.round(all.sum / Math.max(1, all.cnt))} bytes on average, ${all.max} at most`);
  process.exit(fails ? 1 : 0);
}
