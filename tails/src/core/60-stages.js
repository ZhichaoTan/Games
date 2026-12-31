/* The map: eight places with eight stages each. A stage is a race, or one of the other ways to play, with three goals. Every goal is worth a star, and the first one opens the next stage. No drawing here. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp } = TT, n = k => (R, r) => r.cnt[k] || 0, bits = v => { let c = 0; for (; v; v &= v - 1) c++; return c; };
  /* what can be asked for. get = where the runner stands; down = at most so much; end = only known at the end; flat = the same on the straight track */
  const GO = TT.GOALS = {
    place: { down: 1, end: 1, get: (R, r) => r.place }, team: { end: 1, get: (R, r) => R.teamWon() === r.team ? 1 : 0 }, boss: { get: R => R.giant && R.giant.down ? 1 : 0, flat: f => f.beat ? 1 : 0 }, dist: { get: (R, r) => Math.floor(Math.max(0, r.s)), flat: f => f.won ? f.goal : Math.floor(f.s) }, fast: { down: 1, end: 1, get: (R, r) => r.finish || R.t },
    clean: { down: 1, get: (R, r) => r.hits, flat: f => (f.cnt.hit || 0) + (f.cnt.fall || 0) }, burn: { down: 1, get: (R, r) => r.burn },
    snack: { get: (R, r) => r.snacks, flat: f => f.snacks }, near: { get: (R, r) => r.near, flat: f => f.near }, trick: { get: (R, r) => r.tricks }, drift: { get: (R, r) => r.drifts }, gate: { get: (R, r) => r.gatesOk }, over: { get: (R, r) => r.over }, hoop: { get: (R, r) => r.hoops }, hit: { get: n('scored') }, dash: { get: (R, r) => r.dashes }, skill: { get: (R, r) => r.skills || 0, flat: f => f.used2 }, item: { get: (R, r) => r.used }, gold: { get: n('gold') },
    coin: { get: (R, r) => bits(r.paws) }, zip: { get: n('zipon') }, raft: { get: n('rafton') }, deck: { get: n('deckup') }, five: { get: (R, r) => r.fives || 0 }, pass: { get: (R, r) => r.passed || 0 }, hold: { get: (R, r) => Math.floor(r.hold * 10) / 10 }, dodge: { get: (R, r) => r.dodged || 0 }, top: { get: (R, r) => TT.kmh(r.top) }, up: { flat: f => f.cnt.up || 0 }, hop: { flat: f => f.cnt.hop || 0 }, star: { flat: f => f.cnt.star || 0 },
  };
  /* how one goal stands. over = the race has ended. ok 1 = reached, -1 = no longer possible */
  TT.goalAt = (q, R, r, over) => { const G = GO[q.k], v = r ? G.get(R, r) : G.flat(R); return { v, ok: G.down ? (v > q.n && !(G.end && !over) ? -1 : over ? 1 : 0) : v >= q.n ? 1 : over ? -1 : 0, now: G.down && G.end ? v <= q.n : 0 }; };
  /* [track or way to play, rule, how good the others are, speed, switches, goals]. flat = the straight track, boss = the giant of the place, chase = the pumpkin; rule time = alone against the clock */
  const RAW = {
    farm: [
      ['farm1', '', 0, 1, '', 'place:3 snack:60 dash:3'],
      ['farm2', '', .1, 1, '', 'place:3 drift:5 near:3'],
      ['farm3', '', .15, 1, '', 'place:3 trick:2 gate:1'],
      ['flat', '', 0, 0, '', 'dist:350 snack:130 clean:1'],
      ['farm5', '', .25, 1, '', 'place:3 raft:2 coin:1'],
      ['farm4', '', .35, 1, 'party', 'place:3 hoop:2 item:6'],
      ['farm2', 'potato', .4, 1, '', 'place:3 burn:0 pass:1'],
      ['boss', 'boss', .4, 1, '', 'boss:1 clean:1 fast:45'],
    ],
    beach: [
      ['beach1', '', .4, 1, '', 'place:3 over:3 near:3'],
      ['beach2', 'snack', .5, 1, '', 'place:3 snack:120 gold:1'],
      ['beach3', '', .5, 2, '', 'place:3 gate:2 top:160'],
      ['beach5', '', .6, 1, '', 'place:3 zip:2 coin:1'],
      ['flat', '', 0, 1, '', 'dist:450 near:3 skill:3'],
      ['beach4', '', .7, 1, 'giant', 'place:3 hit:2 hoop:2'],
      ['beach1', 'crown', .8, 1, 'mirror', 'hold:6 place:1 skill:2'],
      ['boss', 'boss', .8, 1, '', 'boss:1 clean:1 fast:52'],
    ],
    snow: [
      ['snow1', '', .8, 1, '', 'place:3 drift:6 snack:100'],
      ['snow2', 'out', .8, 1, '', 'place:3 hit:1 dash:6'],
      ['snow3', 'time', 0, 2, '', 'fast:56 coin:2 gate:2'],
      ['snow5', '', .9, 1, '', 'place:3 deck:2 coin:2'],
      ['flat', '', 0, 1, 'slick', 'dist:550 snack:240 clean:2'],
      ['snow4', '', 1, 1, 'power', 'place:3 skill:5 trick:3'],
      ['snow1', 'team', 1.1, 1, '', 'team:1 five:4 place:2'],
      ['boss', 'boss', 1, 1, '', 'boss:1 clean:1 fast:56'],
    ],
    town: [
      ['town1', '', 1, 1, '', 'place:3 clean:2 over:5'],
      ['town2', '', .8, 1, 'mirror', 'place:3 drift:8 near:4'],
      ['town1', 'potato', 1.1, 1, '', 'place:3 burn:0 pass:2'],
      ['town5', '', 1.1, 2, '', 'place:3 raft:2 coin:2'],
      ['flat', '', 0, 1, '', 'dist:600 star:3 up:5'],
      ['town4', '', 1.2, 1, 'party', 'place:3 hit:3 gold:1'],
      ['town3', 'crown', 1.2, 1, '', 'hold:8 place:1 skill:3'],
      ['boss', 'boss', 1.3, 1, '', 'boss:1 clean:1 fast:60'],
    ],
    forest: [
      ['forest1', '', 1.2, 1, '', 'place:3 trick:3 snack:95'],
      ['chase', 'chase', 1, 1, '', 'dist:800 snack:140 clean:1'],
      ['forest2', 'team', 1.3, 1, '', 'team:1 hoop:2 five:4'],
      ['forest5', '', 1.3, 1, '', 'place:3 deck:3 coin:2'],
      ['flat', 'chase', 0, 1, '', 'dist:650 near:3 clean:1'],
      ['forest4', '', 1.4, 1, 'power', 'place:2 skill:6 gold:1'],
      ['forest3', 'out', 1.4, 2, '', 'place:3 hit:2 dash:6'],
      ['boss', 'boss', 1.5, 1, '', 'boss:1 clean:1 fast:62'],
    ],
    bamboo: [
      ['bamboo1', '', 1.4, 1, '', 'place:2 near:4 drift:6'],
      ['bamboo2', '', 1.3, 1, '', 'place:3 clean:2 raft:2'],
      ['bamboo1', 'snack', 1.5, 1, 'fog', 'place:2 snack:125 gold:1'],
      ['bamboo3', '', 1.4, 2, '', 'place:3 zip:2 coin:2'],
      ['flat', '', 0, 2, '', 'dist:700 hop:10 clean:1'],
      ['bamboo4', '', 1.7, 1, 'giant', 'place:2 hoop:2 hit:2'],
      ['bamboo5', 'potato', 1.5, 1, '', 'place:3 burn:0 coin:2'],
      ['boss', 'boss', 1.8, 1, '', 'boss:1 clean:1 fast:64'],
    ],
    candy: [
      ['candy1', '', 1.5, 2, '', 'place:2 snack:85 top:170'],
      ['candy3', 'team', 1.7, 1, '', 'team:1 five:4 trick:4'],
      ['chase', 'chase', 1.5, 2, 'slick', 'dist:1000 near:4 clean:2'],
      ['candy2', '', 1.6, 1, 'mirror', 'place:3 raft:2 coin:2'],
      ['flat', '', 0, 1, '', 'dist:700 boss:1 snack:290'],
      ['candy4', '', 1.7, 1, 'party', 'place:2 hit:4 hoop:2'],
      ['candy5', 'crown', 1.8, 2, '', 'hold:10 place:1 skill:3'],
      ['boss', 'boss', 2, 1, '', 'boss:1 clean:1 fast:66'],
    ],
    moon: [
      ['moon1', '', 1.7, 1, '', 'place:3 trick:4 snack:85'],
      ['moon2', 'out', 1.8, 2, '', 'place:3 dash:6 hit:2'],
      ['moon3', 'time', 0, 3, '', 'fast:48 gate:2 top:190'],
      ['moon5', '', 1.9, 1, '', 'place:3 zip:2 coin:3'],
      ['flat', '', 0, 2, 'moon', 'dist:900 snack:430 near:4'],
      ['moon4', 'team', 2, 1, 'power', 'team:1 skill:6 five:3'],
      ['moon3', '', 2.2, 4, '', 'place:3 clean:1 drift:6'],
      ['boss', 'boss', 2.4, 1, '', 'boss:1 clean:1 fast:70'],
    ],
  };
  /* stars that open a place */
  TT.MAPNEED = [0, 8, 20, 34, 50, 68, 86, 104];
  TT.MAPS = Object.keys(RAW).map((w, i) => ({ w, need: TT.MAPNEED[i], list: RAW[w].map((q, j) => ({ id: w + '-' + (j + 1), w, n: j + 1, seed: i * 97 + j * 13 + 5, what: ['flat', 'boss', 'chase'].includes(q[0]) ? q[0] : q[1] === 'time' ? 'time' : 'race', track: q[0], rule: q[1] === 'time' ? '' : q[1], lv: q[2], sp: q[3], sw: q[4] ? q[4].split(',') : [], goals: q[5].split(' ').map(s => { const a = s.split(':'); return { k: a[0], n: +a[1] }; }) })) }));
  const ALL = {}; for (const m of TT.MAPS) for (const s of m.list) ALL[s.id] = s; TT.stageOf = id => ALL[id] || null;
  /* a stage that was lost several times gets a little easier */
  TT.stageLevel = (s, fails) => Math.max(0, s.lv - clamp((fails || 0) - 1, 0, 4) * .3);
  /* what the race needs to know */
  TT.stageRace = (s, fails) => { const sw = {}; for (const k of s.sw) sw[k] = 1; return { stage: s.id, mode: s.what === 'chase' ? 'endless' : s.what === 'time' ? 'time' : 'race', id: s.what === 'race' || s.what === 'time' ? s.track : '', world: s.w, rule: s.rule, level: TT.stageLevel(s, fails), speed: s.sp, sw }; };
  /* which goals have been reached, as bits */
  TT.starsOf = (s, R, r) => s.goals.reduce((a, q, i) => a | (TT.goalAt(q, R, r, true).ok === 1 ? 1 << i : 0), 0);
})(typeof window !== 'undefined' ? window : globalThis);
