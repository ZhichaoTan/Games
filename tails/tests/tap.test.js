/* node tails/tests/tap.test.js   taps for a jump in both views: one that comes a little too early is kept until the feet are on the ground, downhill too, and none makes two jumps. No pictures, about 10 s */
const TT = require('./load.js'), F = 1 / 60, KIND = Object.keys(TT.ANIMALS), W = TT.TAPW; let n = 0, bad = 0;
const ok = (c, t, x) => { n++; if (!c) { bad++; console.log('FAILED: ' + t, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };

/* ---- the 3D race: an empty road, up, down or level */
const road = slope => { const T = new TT.Track({ id: 'test', world: 'farm', seed: 1, width: 8.6, path: [[400]] }); T.done(); if (slope) T.sl.fill(slope); const R = new TT.Race({ track: T, seed: 1, lead: 0, haps: false, gears: !!slope, runners: [{ kind: 'shiba' }] }), r = R.R[0]; R.gates = []; r.v = 12; R.log = []; for (let i = 0; i < 90; i++) step(R); return R; }, step = R => { R.step(F); for (const e of R.ev) R.log.push(e.t); R.ev.length = 0; }, run = (R, s) => { for (let i = 0; i < s / F; i++) step(R); }, jumps = R => R.log.filter(t => t === 'jump').length, tap = R => { R.R[0].inp.jump = 1; };
for (const [w, sl] of [['level', 0], ['downhill', -.2], ['uphill', .2]]) {
  let R = road(sl); tap(R); step(R); ok(jumps(R) === 1 && R.R[0].air, w + ': a tap on the ground jumps at once'); let air = 0; while (R.R[0].air) { step(R); air += F; }
  for (let e = .03; e < air; e += .04) { R = road(sl); tap(R); run(R, air - e); tap(R); run(R, 1); ok(jumps(R) === (e < W.air - .03 ? 2 : e > W.air + .06 ? 1 : jumps(R)), w + ': a second tap ' + e.toFixed(2) + ' s before landing', jumps(R)); run(R, 2); ok(jumps(R) <= 2, w + ': never more jumps than taps'); }
}
/* falling from a ramp: no time for a trick any more, but the tap is not lost */
{ const R = road(0), r = R.R[0]; Object.assign(r, { air: 1, ramp: 1, trick: 0, y: .9, vy: -4.6 }); tap(R); run(R, .6); ok(jumps(R) === 1 && !R.log.includes('trick'), 'falling from a ramp: the tap jumps after landing', R.log); }
{ const R = road(0), r = R.R[0]; Object.assign(r, { air: 1, ramp: 1, trick: 0, y: 1, vy: 3 }); tap(R); run(R, 1.5); ok(!jumps(R) && R.log.filter(t => t === 'trick').length === 1, 'going up from a ramp: the tap is a trick, and no jump on top of it', R.log); }
/* getting up */
for (const k of ['tum', 'spin']) { let R = road(0), r = R.R[0]; r[k] = .3; tap(R); run(R, 1); ok(jumps(R) === 1, k + ': a tap while getting up jumps afterwards', R.log); R = road(0); r = R.R[0]; r[k] = .8; tap(R); run(R, 2); ok(!jumps(R), k + ': one long before does not'); }

/* ---- the flat lane */
const lane = () => { const G = new TT.Flat({ seed: 4, speed: 1, rule: 'race', goal: 900, level: 1, kind: 'shiba', perk: '', skill: 'gale', foes: [] }); G.L = []; G.at = G.newsAt = G.giantAt = 1e9; G.log = []; on(G, 1); return G; }, on = (G, s) => { for (let i = 0; i < s / F; i++) { G.step(F); for (const e of G.ev) G.log.push(e.t); G.ev.length = 0; } }, hops = G => G.log.filter(t => t === 'hop').length;
for (let e = .03; e < .6; e += .04) { const G = lane(); G.inp.jump = 1; on(G, TT.FLAT.AIR - e); G.inp.jump = 1; on(G, 3); ok(hops(G) === (e < W.air - .03 ? 2 : e > W.air + .06 ? 1 : hops(G)), 'flat: a second tap ' + e.toFixed(2) + ' s before landing', hops(G)); }

/* ---- real tracks: a runner that taps now and then. Almost every tap that can be answered is */
{
  let N = 0, late = [];
  for (let i = 0; i < 24; i++) {
    const R = new TT.Race({ track: TT.buildTrack(TT.TRACKS[i % TT.TRACKS.length]), seed: i + 1, level: 1, runners: [0, 1, 2, 3, 4, 5].map(k => Object.assign({ kind: KIND[(i + k * 3) % KIND.length] }, k ? { bot: new TT.Bot(1, i * 9 + k) } : {})) }), me = R.R[0], q = TT.rng(i + 77), b = new TT.Bot(1, i + 5); let next = 1, at = 0, g = 0;
    while (!me.finish && g++ < 7200) { const I = me.inp = { steer: 0, jump: 0, dash: 0, item: 0, skill: 0 }; b.think(R, me, F); I.jump = 0; if (R.t > next) { next = R.t + .8 + q(); if (R.canJump(me) && !me.zip && me.hq < 0) { I.jump = 1; at = R.t; N++; } } R.step(F); for (const e of R.ev) if (!e.r && e.t === 'jump') at = 0; if (at && R.t > at + .3) { late.push([R.T.def && R.T.def.id, me.s]); at = 0; } R.ev.length = 0; }
  }
  ok(N > 500 && late.length <= N * .01, 'real tracks: who stands on the ground jumps with every tap', [N, late.length, late.slice(0, 5)]);
}
console.log(bad ? bad + ' of ' + n + ' failed' : n + ' checks passed'); process.exit(bad ? 1 : 0);
