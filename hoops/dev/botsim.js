// node hoops/dev/botsim.js [trials per court] [seconds cap] [courts: the first n, or ids like cannon,gusty] : how long the computer needs for its first basket on each
// court, for every computer level, with the bot code of src/app/25-bot.js (no browser). The other player stands still.
// Also runs the settings from before the 2026-12-20 change ("old"), to compare. Takes about 2 minutes with 4 trials.
const fs = require('fs'), path = require('path');
const P = require('../src/physics.js'), LV = require('../src/levels.js');
const TRIALS = +process.argv[2] || 4, CAP = +process.argv[3] || 40;
const base = fs.readFileSync(path.join(__dirname, '../src/app/00-base.js'), 'utf8');
const DIFF = eval('(' + base.match(/var DIFF = (\[[\s\S]*?\]);/)[1].replace(/\/\/.*$/gm, '') + ')');
const CHARGE = +base.match(/var CHARGE = ([\d.]+)/)[1];
const botSrc = fs.readFileSync(path.join(__dirname, '../src/app/25-bot.js'), 'utf8');
const OLD = '[{ think: [1.4, 2.4], dp: 0.1, dt: 0.07, miss: 0.55, watch: 2.4 }, { think: [0.9, 1.6], dp: 0.05, dt: 0.035, miss: 0.3, watch: 1.7 }, { think: [0.4, 0.8], dp: 0.02, dt: 0.012, miss: 0.1, watch: 1.2 }]';

function makeBot(botArray) { // the file's own functions, with the game's names they use ("old": the old numbers, first look 0.6 s)
  const src = botArray ? botSrc.replace(/var BOT = \[[\s\S]*?\n  \];/, 'var BOT = ' + botArray + ';').replace(/function botFirstThink/, 'function botFirstThinkNew') : botSrc;
  const env = { SWEEP: 1.75 };
  const f = new Function('P', 'CHARGE', 'env', 'shuffle', 'performance', `
    var G = null, emote = function () {};
    function aimAngle(pl, tt) { var a = pl.spot.aim || (pl.i ? [100, 160] : [20, 80]); var u = 0.5 - 0.5 * Math.cos(Math.PI * 2 * (tt == null ? pl.aimT : tt) / env.SWEEP); return a[0] + (a[1] - a[0]) * u; }
    function powerOf(holdT) { var u = (holdT / CHARGE) % 2; return u <= 1 ? u : 2 - u; }
    ${src.replace(/\bSWEEP\b/g, 'env.SWEEP')}
    return { botStep: botStep, botSearch: botSearch, aimAngle: aimAngle, powerOf: powerOf, firstThink: typeof botFirstThink === 'function' ? botFirstThink : function () { return 0.6; } };`);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return Object.assign(f(P, CHARGE, env, shuffle, require('perf_hooks').performance), { env });
}

function firstBasket(B, L, lv, diff) { // seconds from "go" until the computer scores; CAP if it does not
  B.env.SWEEP = DIFF[diff].sweep;
  const world = new P.World(L, { solo: false, rim: DIFF[diff].rim });
  const M = { mode: 'bot', opts: { lv }, world, L, phase: 'intro' };
  const mk = i => ({ i, kind: i ? 'bot' : 'human', spot: L[i ? 'p2' : 'p1'], side: i ? -1 : 1, aimT: i ? DIFF[diff].sweep * 0.5 : 0, hold: false, holdT: 0, ball: null, hasBall: true, reload: 0, plan: null, think: 0.6, wantDown: false, pressT: -1, x: 0, y: 0 });
  M.pl = [mk(0), mk(1)]; M.pl[1].think = B.firstThink(M);
  const pl = M.pl[1], intro = 1.25;
  let steps = 0;
  while (world.t < intro + CAP) {
    const live = world.t >= intro; M.phase = live ? 'live' : 'intro';
    const bl = world.blobs[1]; if (bl) { pl.x = bl.x; pl.y = bl.y; }
    if (pl.ball && pl.ball.dead) pl.ball = null;
    if (!pl.hasBall) { pl.reload -= P.DT; if (pl.reload <= 0) pl.hasBall = true; }
    if (!pl.hold) pl.aimT += P.DT; else pl.holdT += P.DT;
    B.botStep(M, pl, P.DT, live);
    const down = pl.wantDown;
    if (down && pl.pressT < 0) pl.pressT = 0;
    if (down && !pl.hold && live && pl.hasBall) { pl.hold = true; pl.holdT = 0; }
    if (!down && pl.pressT >= 0) {
      pl.pressT = -1;
      if (pl.hold) {
        pl.hold = false;
        if (live && pl.hasBall) {
          if (pl.ball && !pl.ball.dead) pl.ball.dead = true; // a new throw takes the old ball away
          const v = P.launch(L, B.aimAngle(pl), B.powerOf(pl.holdT)), hp = P.holdPos({ x: pl.x, y: pl.y }, pl.side);
          pl.ball = world.addBall(1, hp.x, hp.y, v.vx, v.vy); pl.ball.spin = 8; pl.hasBall = false; pl.reload = 0.38;
        }
      }
    }
    if (pl.pressT >= 0) pl.pressT += P.DT;
    world.events.length = 0; world.step();
    if (world.events.some(e => e.type === 'score' && e.ball.owner === 1)) return world.t - intro;
    if (++steps % 4 === 0 && live) B.botSearch(M, 5); // once a frame at 60 frames a second, 5 ms each
  }
  return CAP;
}

const pick = process.argv[4] || '', courts = /[a-z]/.test(pick) ? LV.LEVELS.filter(L => L.p2 && pick.split(',').includes(L.id)) : LV.LEVELS.filter(L => L.p2).slice(0, +pick || 99); // a count, or court ids
const sets = { old: makeBot(OLD), new: makeBot(null) };
const names = ['easy', 'normal', 'hard'];
const t0 = Date.now(), res = {};
for (const lv of [0, 1, 2]) for (const which of ['old', 'new']) {
  const times = [];
  for (const L of courts) for (let k = 0; k < TRIALS; k++) times.push(firstBasket(sets[which], L, lv, 1));
  times.sort((a, b) => a - b);
  const q = f => times[Math.min(times.length - 1, Math.floor(f * times.length))];
  const mean = times.reduce((s, x) => s + x, 0) / times.length;
  res[names[lv] + ' ' + which] = { median: q(0.5).toFixed(1), q25: q(0.25).toFixed(1), q75: q(0.75).toFixed(1), mean: mean.toFixed(1), under5s: Math.round(100 * times.filter(x => x < 5).length / times.length) + '%', capped: times.filter(x => x >= CAP).length };
}
console.log(courts.length + ' courts x ' + TRIALS + ' trials, normal hoop, seconds after "go" until the computer scores');
console.table(res);
console.log('took', ((Date.now() - t0) / 1000).toFixed(0), 's');
