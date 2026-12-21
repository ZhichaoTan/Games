// The game itself running in node: src/app without the page, the drawing and the network. Whole matches are played much
// faster than in real time, always the same way for the same seed. Used by tests/play.test.js, tests/net.test.js (two of them, joined
// by a made-up link) and dev/botsim.js.
//   const g = load({ seed: 1 }); g.start('bot', { c1: 'mochi', c2: 'berry', target: 5, lv: 1, diff: 1, ex: ['stun'] }, li); g.frame(1 / 60);
'use strict';
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(f, 'utf8');
const list = d => fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.js')).sort().map(f => path.join(d, f)) : [];
function random(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// something that can be called, read and written in any way and does nothing (the page, the canvas, the sound)
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : any, set: () => true, apply: () => any, construct: () => any });
const LOGIC = /^(00|10|20|22|23|25|30|35|40|65)-/;

// src: the source folder; seed: of Math.random; think: how many shots the computer may try in a frame (its time budget is 5 ms);
// net: what replaces parts of the NET object; now: the clock of performance.now(), in ms
function load(o) {
  o = o || {}; const src = o.src || path.join(__dirname, '../src'), rnd = random(o.seed || 1), maths = Object.create(Math); maths.random = rnd;
  const win = {}, doc = { querySelector: () => any, querySelectorAll: () => [], createElement: () => any, documentElement: any, addEventListener() {}, body: any };
  let clock = 0; const perf = { now: o.now || (() => (clock += 5 / (o.think || 6))) };
  const run = f => new Function('window', 'document', 'Math', 'module', 'performance', read(f))(win, doc, maths, undefined, perf);
  run(path.join(src, 'physics.js')); run(path.join(src, 'levels.js')); list(path.join(src, 'courts')).forEach(run); list(path.join(src, 'art')).forEach(run);
  win.BHS = any;
  const app = list(path.join(src, 'app')).filter(f => LOGIC.test(path.basename(f))).map(read).join('\n');
  const log = { snd: {}, sent: [] }; // how often each sound was asked for; what the host sent
  const snd = { play: k => { log.snd[k] = (log.snd[k] || 0) + 1; }, hum() {}, unlock() {}, on: true };
  win.BHS = snd;
  const env = {
    window: win, document: doc, Math: maths, performance: perf, localStorage: { getItem: () => null, setItem() {} }, navigator: { language: o.lang || 'zh' }, location: { search: '', hash: '' },
    matchMedia: () => ({ matches: false }), getComputedStyle: () => any, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, requestAnimationFrame() {}, setTimeout() {}, clearTimeout() {}, addEventListener() {},
    NET: Object.assign({ on: false, send: m => log.sent.push(m), sendStart() {}, tick() {}, lat: () => 0, rtt: 0, n: 0, epoch: 0, lastN: -1, seq: 0, old: 0, sentAt: -1e9, ak: 0, died: {} }, o.net), log
  };
  // the parts of the game that belong to the page: nothing happens in them here
  const none = ['hudRound', 'showTip', 'hudShots', 'hudCups', 'hudBlitz', 'hudTick', 'hudCupSpot', 'hudFrame', 'lobbyFrame', 'layoutPads', 'placeTip', 'closeEmotes', 'guestInput', 'startDemo', 'blitzOver', 'soloClear', 'emote', 'show'];
  const f = new Function(...Object.keys(env), `'use strict';
    ${none.map(n => `function ${n}() {}`).join('\n')}
    var cupsTimer = 0;
    function showCups(M) { log.over = M.wins.some(function (n) { return n >= M.target; }); if (!log.over) G.start(); }
    ${app}
    screen = 'play';
    return { P: P, LV: LV, A: A, log: log, get G() { return G; }, EX: typeof EX === 'undefined' ? [] : EX, ITEMS: typeof ITEMS === 'undefined' ? [] : ITEMS, EVENTS: typeof EVENTS === 'undefined' ? [] : EVENTS,
      f: { giveItem: typeof giveItem === 'undefined' ? 0 : giveItem, startEvent: typeof startEvent === 'undefined' ? 0 : startEvent, daze: typeof daze === 'undefined' ? 0 : daze, spawnItem: typeof spawnItem === 'undefined' ? 0 : spawnItem, stepMatch: stepMatch, powerOf: powerOf, aimAngle: aimAngle, drawCourts: typeof drawCourts === 'undefined' ? 0 : drawCourts, tipOf: typeof tipOf === 'undefined' ? 0 : tipOf },
      net: typeof packSnap === 'undefined' ? 0 : { packSnap: packSnap, startMsg: startMsg, hostPlay: hostPlay, guestPlay: guestPlay, guestStart: guestStart },
      start: function (mode, opts, li) { G = new Match(mode, opts); acc = 0; log.over = false; if (li != null && mode !== 'solo') { G.order = [li].concat(G.order); } if (li != null) G.li = li; G.start(); return G; },
      frame: typeof advance === 'function' ? function (dt) { advance(G, dt); } : function (dt) { // (sources from before advance() was a function of its own)
        var M = G; SWEEP = DIFF[M.diff].sweep; if (M.stopT > 0) M.stopT = Math.max(0, M.stopT - dt);
        else { if (M.slowT > 0) { M.slowT -= dt; if (M.slowT <= 0) M.slow = 1; } acc += dt * (M.slow || 1); var n = 0; while (acc >= DT && n < 40) { stepMatch(M, DT); acc -= DT; n++; } if (acc > DT * 8) acc = 0; if (M.phase === 'live') botSearch(M, 5); }
        stepFx(M, 0, 0); if (M.cupFly && !M.cupFly.done) M.cupFly.t += dt; phases(M, dt); } };`);
  return f(...Object.values(env));
}
module.exports = { load, random };
