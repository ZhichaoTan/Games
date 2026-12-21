// node hoops/dev/botsim.js [rounds per line] [--ex=all|best|none|stun,jump] [--set=all|new|old] [--lv=0,1,2] : how strong the computer is.
// A made-up average player (it uses the computer's own code with the numbers of ME below) plays each computer level with the
// real game code (tests/app.js, no browser). Prints who wins the rounds, how long they take, and what the extra switches did.
// Without --ex it does the plain game, our pick and all switches. The lines run at the same time, about 30 s in all with 80 rounds.
'use strict';
const { load } = require('../tests/app.js'), { spawn } = require('child_process'), os = require('os');
const arg = k => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const ROUNDS = +process.argv[2] || 80, ME = { think: [1.2, 2.2], dp: 0.1, dt: 0.065, miss: 0.55, watch: 2.2, tap: 0.2, dodge: 0.3, want: 0.4 };
const names = ['easy', 'normal', 'hard'];

if (arg('one')) { // one line of the table
  const [ex, set, lv, seed] = arg('one').split('/'), g = load({ seed: +seed, think: 6 }), on = ex === 'none' ? [] : ex === 'all' ? g.EX : ex === 'best' ? ['stun', 'jump', 'items', 'event', 'gold', 'rules'] : ex.split(',');
  let wins = [0, 0], n = 0, secs = [], kinds = {}, stunT = [0, 0], stuns = [0, 0], live = 0;
  while (n < ROUNDS) {
    const G = g.start('bot', { c1: 'mochi', c2: 'berry', target: 5, lv: +lv, diff: 1, ex: on, set }); let was = [0, 0];
    for (let k = 0; k < 60 * 900 && !g.log.over && n < ROUNDS; k++) {
      G.pl[0].kind = 'bot'; G.pl[0].skill = ME; const r = G.round, ph = G.phase; g.frame(1 / 60);
      if (G.phase === 'live') { live += 1 / 60; G.pl.forEach((p, i) => { if (p.stun > 0) { stunT[i] += 1 / 60; if (!was[i]) stuns[i]++; } was[i] = p.stun > 0 ? 1 : 0; }); }
      if (ph === 'live' && G.phase === 'goal') { wins[G.winner]++; n++; secs.push(G.world.t); kinds[G.kind === 'gold' || G.kind === 'rule' ? G.kind : 'basket'] = (kinds[G.kind === 'gold' || G.kind === 'rule' ? G.kind : 'basket'] || 0) + 1; }
      else if (ph === 'live' && G.world.t > 90) { n++; secs.push(90); kinds.none = (kinds.none || 0) + 1; G.start(); }
    }
  }
  secs.sort((a, b) => a - b);
  console.log(JSON.stringify({ wins, n, med: secs[secs.length >> 1], kinds, stuns, stunT, live })); process.exit(0);
}
const jobs = []; (arg('ex') ? [arg('ex')] : ['none', 'best', 'all']).forEach(ex => (arg('lv') || '0,1,2').split(',').forEach(lv => jobs.push([ex, arg('set') || 'all', lv, 5])));
let busy = 0, rows = []; const all = jobs.slice(), t0 = Date.now();
(function next() {
  while (busy < Math.max(1, os.cpus().length) && jobs.length) {
    const j = jobs.shift(); busy++; const p = spawn(process.execPath, [__filename, String(ROUNDS), '--one=' + j.join('/')]); let s = ''; p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { s += d; });
    p.on('close', () => { busy--; rows[all.indexOf(j)] = [j, s.trim()]; next(); });
  }
  if (busy || jobs.length) return;
  console.log('switches         computer   average player wins   round (median)   ends by                          knocked out, per minute (player / computer)');
  rows.forEach(([j, s]) => { let r; try { r = JSON.parse(s); } catch (e) { console.log(j.join(' '), s.slice(0, 400)); return; }
    console.log(j[0].padEnd(16), names[j[2]].padEnd(10), (Math.round(100 * r.wins[0] / Math.max(1, r.wins[0] + r.wins[1])) + '%').padEnd(21), (r.med.toFixed(1) + ' s').padEnd(16), Object.keys(r.kinds).map(k => k + ' ' + r.kinds[k]).join(', ').padEnd(32), r.stuns.map(v => (v / r.live * 60).toFixed(1)).join(' / ') + '   (' + r.stunT.map(v => Math.round(100 * v / r.live) + '%').join(' / ') + ' of the time)'); });
  console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s');
})();
