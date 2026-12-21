// node hoops/tests/gadgets.test.js : the gadgets, balls, hoops and worlds of the big mechanics upgrade (no browser)
'use strict';
const P = require('../src/physics.js');
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL', m); } }
function run(w, secs, f) { const end = w.t + secs - 1e-9, ev = []; while (w.t < end) { w.events.length = 0; w.step(); ev.push(...w.events); if (f) f(w); } return ev; }
const base = (parts, extra) => Object.assign({ p1: { x: 200, y: 560, aim: [20, 80] }, p2: { x: 1080, y: 560, aim: [100, 160] }, hoops: [], parts: parts || [] }, extra || {});
const R = Math.round, has = (ev, t) => ev.some(e => e.type === t), get = (ev, t) => ev.find(e => e.type === t);
const calm = { grav: 0.0001 };

// ---- gadgets ----
{ const w = new P.World(base([{ t: 'ring', x: 640, y: 400, r: 44, a0: 90, speed: 1000 }], calm)), b = w.addBall(0, 640, 600, 0, -300);
  const ev = run(w, 0.8); ok(has(ev, 'ring') && b.vy < -950, 'a ring throws the ball on ' + R(b.vy)); }
{ const w = new P.World(base([{ t: 'ring', x: 640, y: 400, r: 44, a0: 90, speed: 1000 }], calm)), b = w.addBall(0, 640, 200, 0, 300);
  run(w, 0.75); ok(b.vy < 0, 'a one-way ring turns a ball that comes the wrong way ' + R(b.vy)); }
{ const w = new P.World(base([{ t: 'ring', x: 640, y: 400, r: 44, a0: 90, speed: 1000, both: true }], calm)), b = w.addBall(0, 640, 200, 0, 300);
  run(w, 0.75); ok(b.vy > 950, 'a two-way ring keeps its direction ' + R(b.vy)); }
{ const w = new P.World(base([{ t: 'ring', x: 640, y: 400, r: 44, a0: 90 }], calm)), b = w.addBall(0, 700, 600, 0, -300);
  run(w, 1); ok(Math.abs(b.vy + 300) < 40, 'a ball beside the ring just flies past ' + R(b.vy)); }
{ const w = new P.World(base([{ t: 'sizer', x: 640, y: 400, k: 0.6 }, { t: 'sizer', x: 640, y: 200, k: 1.5 }], calm)), b = w.addBall(0, 640, 600, 0, -500);
  let small = 0; const ev = run(w, 1, () => { if (b.y < 340 && b.y > 260) small = b.r; }); ok(Math.abs(small - 15.6) < 0.1 && Math.abs(b.r - 39) < 0.1, 'size rings shrink and grow the ball ' + small + ' ' + b.r); ok(ev.filter(e => e.type === 'size').length === 2, 'one event each'); }
{ const w = new P.World(base([{ t: 'split', x: 640, y: 400, n: 3, spread: 40 }], calm)), b = w.addBall(1, 640, 600, 0, -500);
  run(w, 0.8); ok(w.balls.length === 3 && w.balls.every(q => Math.floor(q.id) === Math.floor(b.id) && q.owner === 1), 'a ball splits in three, all of one throw');
  const xs = w.balls.map(q => R(q.x)).sort((a, c) => a - c); ok(xs[0] < 600 && xs[2] > 680, 'the pieces fan out ' + xs); }
{ const w = new P.World(base([{ t: 'bubble', x: 640, y: 560, dy: -300, hold: 1 }])), b = w.addBall(0, 640, 470, 0, 0);
  const ev = run(w, 1.6), i = get(ev, 'inbub'), o = get(ev, 'burst'); ok(i && o && Math.abs(o.t - i.t - 1) < 0.02 && Math.abs(o.y - 260) < 12, 'a bubble lifts the ball and bursts ' + (o && R(o.y)));
  const c = w.addBall(1, 640, 540, 0, 0); run(w, 0.05); ok(c.cap < 0, 'the burst bubble is gone for a while'); }
{ const w = new P.World(base([{ t: 'pipe', pts: [[400, 500], [400, 300], [800, 300]], speed: 900, out: 800 }])), b = w.addBall(0, 400, 600, 0, -700);
  const ev = run(w, 1.1), s = get(ev, 'suck'), o = get(ev, 'spit'); ok(s && o && o.x > 820 && Math.abs(o.t - s.t - 600 / 900) < 0.03, 'a pipe carries the ball to its other end ' + (o && R(o.x)));
  const c = w.addBall(1, 860, 300, -600, 0); const e2 = run(w, 0.5); ok(!has(e2, 'suck'), 'the far mouth of a one-way pipe takes nothing in'); }
{ const w = new P.World(base([{ t: 'pipe', pts: [[400, 500], [400, 300], [800, 300]], two: true }], calm)), b = w.addBall(0, 900, 300, -500, 0);
  const ev = run(w, 1.3), o = get(ev, 'spit'); ok(o && Math.abs(o.x - 400) < 2 && o.y > 520, 'a two-way pipe works backwards ' + (o && R(o.x) + ',' + R(o.y))); }
{ const w = new P.World(base([{ t: 'pipe', pts: [[400, 500], [400, 300], [800, 300]] }])), b = w.addBall(0, 600, 150, 0, 0);
  run(w, 0.6); ok(b.y < 300, 'the pipe wall holds a ball from outside ' + R(b.y)); }
{ const L = base([{ t: 'box', x: 640, y: 400, w: 200, h: 16, one: [0, -1] }]), w = new P.World(L), a = w.addBall(0, 600, 300, 0, 0), b = w.addBall(1, 700, 520, 0, -850);
  let through = false; run(w, 1.1, () => { if (b.y < 350) through = true; }); ok(a.y < 392 && through, 'a one-way board: a stop from above, open from below ' + R(a.y)); run(w, 0.7); ok(b.y < 392, 'and then it holds that ball too ' + R(b.y)); }
{ const L = base([{ t: 'box', id: 's', x: 640, y: 500, w: 360, h: 18, free: { px: 640, py: 500, k: 3, c: 1.2, max: 28 } }]), w = new P.World(L), b = w.addBall(0, 780, 300, 0, 300);
  let mx = 0; run(w, 0.8, () => { mx = Math.max(mx, w.ids.s.fa); }); ok(mx > 0.12 && mx <= 28 * Math.PI / 180 + 1e-6, 'a seesaw tips where it is hit ' + mx.toFixed(2)); }
{ const f = { px: 640, py: 400, c: 0.4 }, L = base([{ t: 'bar', id: 't', x1: 540, y1: 400, x2: 740, y2: 400, free: f }, { t: 'bar', x1: 640, y1: 300, x2: 640, y2: 500, free: { px: 640, py: 400, link: 't' } }], calm), w = new P.World(L);
  w.addBall(0, 560, 200, 0, 600); run(w, 0.8); const p = w.parts[0], q = w.parts[1]; ok(Math.abs(p.fa) > 0.3 && Math.abs(p.mo.ang - q.mo.ang) < 1e-9, 'a turnstile turns when hit, all its arms together ' + p.fa.toFixed(2)); }
{ const L = base([{ t: 'box', x: 640, y: 400, w: 120, h: 24, mat: 'cookie' }, { t: 'box', x: 900, y: 400, w: 120, h: 24, mat: 'brick' }]), w = new P.World(L);
  w.addBall(0, 640, 250, 0, 0); w.addBall(0, 900, 250, 0, 0); const ev = run(w, 0.7); ok(!w.parts[0].alive && w.parts[1].alive && has(ev, 'crack'), 'a cookie crumbles at once, a brick only cracks');
  w.addBall(0, 900, 250, 0, 100); run(w, 0.7); ok(!w.parts[1].alive, 'the second knock breaks the brick'); }
{ const L = base([{ t: 'box', x: 640, y: 400, w: 120, h: 24, mat: 'brick', hp: 3 }], { ball: 'iron' }), w = new P.World(L), b = w.throwBall(0, 640, 200, 0, 200);
  run(w, 0.6); ok(!w.parts[0].alive && b.y > 450 && b.vy > 300, 'an iron ball goes straight through a brick ' + R(b.vy)); }
{ const L = base([{ t: 'circle', x: 640, y: 450, r: 60, mat: 'gear', rot: { w: 200 } }]), w = new P.World(L), b = w.addBall(0, 640, 300, 0, 0); run(w, 0.7); ok(b.vx > 80, 'a gear flings the ball the way it turns ' + R(b.vx)); }
{ const L = base([{ t: 'button', x: 640, y: 500, w: 80, h: 16, opens: 'g', timed: 1 }, { t: 'box', id: 'g', mat: 'gate', x: 900, y: 400, w: 30, h: 200, open: { dx: 0, dy: -220 } }]), w = new P.World(L), b = w.addBall(0, 640, 400, 0, 0);
  run(w, 0.95); const o = w.ids.g.open; b.dead = true; const ev = run(w, 1.6); ok(o > 0.9 && w.ids.g.open === 0 && has(ev, 'shut') && !w.parts[0].pressed, 'a timed gate opens, shuts again, and its button works again'); }
{ const L = base([{ t: 'box', x: 640, y: 400, w: 80, h: 120, push: { dx: 200, m: 3, c: 2 } }], calm), w = new P.World(L), b = w.addBall(0, 400, 400, 900, 0); run(w, 1); ok(w.parts[0].ch > 40 && w.parts[0].ch <= 200, 'a block on a rail is pushed along ' + R(w.parts[0].ch)); }
{ const L = base([{ t: 'box', x: 640, y: 300, w: 80, h: 40, loose: true }]), w = new P.World(L); w.addBall(0, 640, 150, 0, 0); const ev = run(w, 1.2); ok(has(ev, 'drop') && w.parts[0].fall.y > 60, 'a loose block falls when it is knocked'); }
{ const L = base([{ t: 'box', x: 640, y: 400, w: 30, h: 100, mat: 'critter', chase: { dy: 120, speed: 300, see: 500 } }], calm), w = new P.World(L); w.addBall(0, 400, 200, 60, 0); run(w, 0.7); ok(w.parts[0].ch < -110 && w.parts[0].ch >= -120, 'a goalie follows the ball as far as it can ' + R(w.parts[0].ch)); w.balls.length = 0; run(w, 1.5); ok(Math.abs(w.parts[0].ch) < 1, 'and goes home when no ball flies'); }
{ const L = base([{ t: 'carry', x: 640, y: 300, r: 40, hold: 1, move: { dx: 200, T: 4 } }]), w = new P.World(L), b = w.addBall(0, 710, 450, 0, -700); const ev = run(w, 1.5), g = get(ev, 'grab'), l = get(ev, 'letgo'); ok(g && l && Math.abs(l.t - g.t - 1) < 0.02 && Math.abs(l.x - g.x) > 60, 'a carrier takes the ball along and lets go'); }
{ const mk = z => { const w = new P.World(base(z, calm)), b = w.addBall(0, 300, 300, 400, 0); run(w, 1); return b.x; }, free = mk([]), slow = mk([{ t: 'zone', x: 640, y: 300, w: 500, h: 200, slow: 0.3 }]), soft = mk([{ t: 'zone', x: 640, y: 300, w: 500, h: 200, drag: 2 }]);
  ok(slow < free - 100 && soft < free - 60, 'slow time and soft stuff hold a ball back ' + [free, slow, soft].map(R)); }
{ const w = new P.World(base([{ t: 'magnet', x: 640, y: 300, range: 320, strength: 6000, hole: 34, r: 20 }], calm)), b = w.addBall(0, 420, 260, 200, 0); const ev = run(w, 1.6); ok(b.dead && has(ev, 'swallow'), 'a black hole swallows the ball'); }
{ const mk = at => { const w = new P.World(base([{ t: 'magnet', x: 640, y: 300, range: 300, strength: 4200, gust: { T: 2, alt: true } }], calm)); w.t = at; w.pose(at); w.pose(at); const b = w.addBall(0, 440, 300, 0, 0); run(w, 0.3); return b.x; }; ok(mk(0.3) > 445 && mk(1.3) < 435, 'a turning magnet pulls, then pushes ' + R(mk(0.3)) + ' ' + R(mk(1.3))); }

{ const L = base([{ t: 'circle', x: 640, y: 560, r: 40, mat: 'glove', punch: { dx: 0, dy: -120, T: 1, see: 150 } }]), w = new P.World(L); run(w, 0.5); const still = w.parts[0].y; w.addBall(0, 640, 300, 0, 0); let top = 1e9, hit = false; const ev = run(w, 1.1, () => { const b = w.balls[0]; if (!b) return; if (b.vy < -500) hit = true; if (hit) top = Math.min(top, b.y); }); ok(still === 560 && has(ev, 'punch') && top < 200, 'a glove waits for the ball, then punches it up ' + R(top)); }

// ---- balls ----
{ const fall = k => { const w = new P.World(base([])); const b = w.throwBall(0, 640, 100, 0, 0, k ? { k: k } : null); run(w, 0.6); return b.y; }, n = fall(), be = fall('beach'), ir = fall('iron'), fl = fall('flap');
  ok(be < n - 60 && ir > n + 20 && fl < n, 'a beach ball floats, iron falls hard ' + [n, be, ir, fl].map(R)); }
{ const hop = k => { const w = new P.World(base([{ t: 'box', x: 640, y: 600, w: 600, h: 40 }])); const b = w.throwBall(0, 640, 300, 0, 0, k ? { k: k } : null); let up = false, top = 999; run(w, 1.4, () => { if (b.vy < 0) up = true; if (up) top = Math.min(top, b.y); }); return top; }, n = hop(), r = hop('rubber'), i = hop('iron');
  ok(r < n - 60 && i > n + 60, 'rubber bounces high, iron hardly ' + [n, r, i].map(R)); }
{ const w = new P.World(base([])); const b = w.throwBall(0, 300, 400, 900, -300, { k: 'boom' }); let far = 0; run(w, 1.6, () => { far = Math.max(far, b.x); }); ok(far > 520 && b.x < far - 200, 'a boomerang comes back ' + R(far) + ' ' + R(b.x)); }
{ const w = new P.World(base([])); const b = w.throwBall(1, 980, 400, -900, -300, { k: 'boom' }); let far = 1e9; run(w, 1.6, () => { far = Math.min(far, b.x); }); ok(far < 760 && b.x > far + 200, 'the other player\'s boomerang is its mirror image ' + R(far) + ' ' + R(b.x)); }
{ const w = new P.World(base([], { ball: 'flap' })); const b = w.throwBall(0, 300, 400, 200, 0); run(w, 0.4); const v = b.vy; ok(w.flap(b) && b.vy < -400 && v > 0, 'a tap makes the winged ball flap'); ok(!w.flap(b), 'not twice at once'); }
{ const L = base([], { ball: 'flap' }), a = new P.World(L), b = a.throwBall(0, 300, 400, 200, 0); b.auto = 450; let low = 0; run(a, 1.5, () => { low = Math.max(low, b.y); }); ok(low < 480, 'the computer flaps by itself ' + R(low)); }
{ const w = new P.World(base([], { twin: true })), b = w.throwBall(0, 300, 400, 300, -400); run(w, 0.5); const c = w.balls[1]; ok(w.balls.length === 2 && Math.abs(b.x + c.x - 1280) < 1e-6 && Math.abs(b.y - c.y) < 1e-6 && Math.floor(c.id) === b.id && c.owner === 0, 'a mirror court throws a twin'); }
{ const w = new P.World(base([{ t: 'box', x: 640, y: 500, w: 200, h: 20, mat: 'crate' }])), b = w.throwBall(0, 640, 300, 0, 0, { k: 'bomb' }), c = w.addBall(1, 700, 460, 0, -200); const ev = run(w, 0.7); ok(b.dead && get(ev, 'boom').byBall && has(ev, 'smash') && c.vx > 50, 'a bomb ball goes off and blows things away'); }
{ let n = 0; const L = base([], { hoops: [{ x: 640, y: 350, board: 0 }] }); for (let p = 0; p < 10; p++) for (let a = 0; a < 8; a++) { const w = new P.World(L), v = P.launch(L, 25 + a * 7, p / 9); if (w.tryShot(0, 206, 490, v.vx, v.vy, 4, 0, { k: 'home' }).hit) n++; } ok(n > 25, 'a homing ball often finds the hoop: ' + n + ' of 80'); }
{ const w = new P.World(base([], { big: { x: 640, y: 300, r: 70, m: 5, g: 0.0001 } })), b = w.addBall(0, 400, 300, 900, 0); const ev = run(w, 0.5); ok(w.big.vx > 60 && ev.some(e => e.type === 'clash' && e.big && e.who === 0 && e.push > 60) && w.big.last === 0, 'the big ball is pushed by a hit ' + R(w.big.vx)); }

// ---- hoops ----
{ const L = base([], { hoops: [{ x: 640, y: 400, ang: -60 }] }), w = new P.World(L); w.addBall(0, 400, 330, 700, 0); const ev = run(w, 0.8); ok(has(ev, 'score'), 'a leaning hoop takes a flat shot'); }
{ const L = base([], { hoops: [{ x: 640, y: 400, ang: 60 }] }), w = new P.World(L); w.addBall(0, 400, 330, 700, 0); const ev = run(w, 0.8); ok(!has(ev, 'score'), 'but not from behind'); }
{ const L = base([], { hoops: [{ x: 640, y: 420, swing: { amp: 40, T: 3, px: 640, py: 120 } }] }), w = new P.World(L); let mx = 0, a = 0; run(w, 3, () => { if (Math.abs(w.hoops[0].x - 640) > mx) { mx = Math.abs(w.hoops[0].x - 640); a = w.hoops[0].ang; } }); ok(mx > 180 && Math.abs(a) > 0.6, 'a hoop on a rope swings and leans ' + R(mx) + ' ' + a.toFixed(2)); }
{ const L = base([], { hoops: [{ x: 640, y: 400, push: { dx: 200, m: 2, c: 1.5 } }] }), w = new P.World(L); w.addBall(0, 420, 392, 900, -50); run(w, 1); ok(w.hoops[0].x > 670, 'a hoop on a rail is pushed away ' + R(w.hoops[0].x)); }
{ const L = base([], { hoops: [{ x: 640, y: 400, chase: { dx: 150, speed: 200, see: 300, flee: true } }] }), w = new P.World(L); w.addBall(0, 500, 300, 60, -300); run(w, 0.5); ok(w.hoops[0].x > 690, 'a shy hoop runs away ' + R(w.hoops[0].x)); }
{ const L = base([], { hoops: [{ x: 500, y: 400, turn: { T: 2, on: 0.5 } }, { x: 780, y: 400, turn: { T: 2, on: 0.5, ph: 0.5 } }] }), w = new P.World(L); run(w, 0.5); const a = w.hoops.map(h => h.lock); run(w, 1); const b = w.hoops.map(h => h.lock); ok(a[0] === false && a[1] === true && b[0] === true && b[1] === false, 'hoops open in turn');
  w.addBall(0, 500, 200, 0, 0); const ev = run(w, 0.45); ok(!has(ev, 'score') && w.balls[0].y < 400, 'a lid keeps the ball out'); }
{ const L = base([{ t: 'lamp', x: 400, y: 400 }, { t: 'lamp', x: 640, y: 200 }], { hoops: [{ x: 900, y: 400, lock: true }], rule: { k: 'lamps' } }), w = new P.World(L); w.addBall(0, 400, 300, 0, 0); let ev = run(w, 0.6); ok(has(ev, 'lamp') && w.hoops[0].lock && w.gain(get(ev, 'lamp'), 0), 'one lamp is lit, the hoop is still shut'); w.addBall(1, 640, 80, 0, 0); ev = run(w, 0.6); ok(has(ev, 'unlock') && !w.hoops[0].lock, 'all lamps lit: the hoop opens'); }
{ const L = base([], { hoops: [{ x: 500, y: 400, for: 0 }, { x: 780, y: 400, for: 1 }] }), w = new P.World(L); w.addBall(0, 780, 200, 0, 0); let ev = run(w, 0.8); ok(has(ev, 'score') && !w.gain(get(ev, 'score'), 0), 'the other player\'s hoop does not count'); w.addBall(1, 780, 200, 0, 0); ev = run(w, 0.8); ok(w.gain(get(ev, 'score'), 1), 'one\'s own does'); }
{ const L = base([], { hoops: [{ x: 640, y: 350, move: { dx: 200, dy: 60, T: 4, eight: true } }] }), w = new P.World(L); let hi = 0, lo = 0; run(w, 4, () => { hi = Math.max(hi, w.hoops[0].y - 350); lo = Math.min(lo, w.hoops[0].y - 350); }); ok(hi > 55 && lo < -55, 'a figure of eight'); }
{ const L = base([], { hoops: [{ x: 640, y: 350, move: { dx: 0, dy: 200, T: 2, ease: 'saw' } }] }), w = new P.World(L); let mv = 0; run(w, 4, () => { mv = Math.max(mv, Math.abs(w.hoops[0].vy)); }); ok(mv < 260, 'one-way travel has no jump in speed ' + R(mv)); }

// ---- ways to win ----
{ const L = base([], { hoops: [{ x: 500, y: 400 }, { x: 780, y: 400 }], rule: { k: 'both' } }), w = new P.World(L), drop = x => { w.balls.length = 0; w.addBall(0, x, 250, 0, 0); return get(run(w, 0.7), 'score'); }; const a = drop(500), b = drop(500), c = drop(780); ok(w.gain(a, 0) && !w.gain(b, 0) && w.gain(c, 0) && w.hoops.every(h => h.done === 1), 'both hoops: each counts once'); }
{ const L = base([{ t: 'box', x: 400, y: 500, w: 100, h: 20, mat: 'paint' }], { rule: { k: 'paint' } }), w = new P.World(L); w.addBall(0, 400, 350, 0, 0); let ev = run(w, 0.6); ok(w.parts[0].own === 0 && w.gain(get(ev, 'paint'), 0), 'a pad takes the colour'); w.balls.length = 0; w.addBall(1, 400, 350, 0, 0); ev = run(w, 0.6); ok(w.parts[0].own === 1 && get(ev, 'paint').was === 0, 'and the other player can take it back'); }
{ const L = base([{ t: 'boss', x: 640, y: 400, r: 52, hp: 2 }], { rule: { k: 'boss' } }), w = new P.World(L); let left = []; for (let i = 0; i < 2; i++) { w.balls.length = 0; w.addBall(i, 640, 200, 0, 0); left.push((get(run(w, 0.6), 'hurt') || {}).left); } ok(left[0] === 1 && left[1] === 0 && !w.parts[0].alive, 'the boss is hit twice and gone'); }
{ const L = base([{ t: 'star', x: 640, y: 400 }], { rule: { k: 'stars' } }), w = new P.World(L); w.addBall(0, 640, 250, 0, 0); const e = get(run(w, 0.5), 'star'); ok(e && w.gain(e, 0) && !w.gain(e, 1) && !w.parts[0].alive, 'a star is picked up'); }
{ const L = base([{ t: 'balloon', x: 900, y: 400, of: 1 }], { rule: { k: 'pop' } }), w = new P.World(L); w.addBall(0, 900, 250, 0, 0); const e = get(run(w, 0.5), 'pop'); ok(e && w.gain(e, 0) && !w.gain(e, 1), 'pop the other player\'s balloons, not one\'s own'); }
{ const L = base([], { rule: { k: 'dodge' } }), w = new P.World(L); w.addBall(0, 1080, 300, 0, 0); const e = get(run(w, 0.6), 'bonk'); ok(e && w.gain(e, 0) && !w.gain(e, 1), 'hitting the other player counts'); }

// ---- worlds ----
{ const w = new P.World(base([], Object.assign({ wrap: 'x' }, calm))), b = w.addBall(0, 1200, 300, 600, 0); const ev = run(w, 0.4); ok(has(ev, 'wrap') && b.x < 300 && !b.dead, 'out on the right, in on the left ' + R(b.x)); }
{ const w = new P.World(base([], { wrap: 'y' })), b = w.addBall(0, 640, 600, 0, 300); run(w, 0.5); ok(!b.dead && b.y < 400, 'through the floor and back from the ceiling ' + R(b.y)); }
{ const L = base([], { swap: 2 }), w = new P.World(L); run(w, 1); const a = w.blobs[0].x; run(w, 1.5); ok(a === 200 && w.blobs[0].x === 1080 && w.blobs[1].x === 200 && w.seat(0, w.t) === 1 && w.spotAt(0, 4.5).x === 200, 'the players change places'); }
{ const L = base([{ t: 'box', x: 640, y: 620, w: 1000, h: 40 }], { tilt: { amp: 10, T: 4 } }), w = new P.World(L), b = w.addBall(0, 640, 570, 0, 0); run(w, 1.6); ok(Math.abs(b.x - 640) > 40 && Math.abs(w.ta) > 0.1, 'on a rocking court the ball rolls ' + R(b.x)); }
{ const mk = f => { const L = base([], { hoops: [{ x: 640, y: 300 }] }), w = new P.World(L); f(w); const b = w.addBall(0, 300, 300, 0, 0); run(w, 0.3); return { w, b }; }, n = mk(() => {}), g = mk(w => { w.gm = 0.4; }), x = mk(w => { w.wx = 800; }), k = mk(w => { w.rk = 1.4; w.hox = 60; });
  ok(g.b.y < n.b.y - 20 && x.b.x > 325 && Math.abs(k.w.hoops[0].rim / n.w.hoops[0].rim - 1.4) < 1e-6 && k.w.hoops[0].x === 700, 'sudden events: gravity, wind, hoop size and place'); }

// ---- the switches' hooks ----
{ const w = new P.World(base([])); w.items = [{ x: 640, y: 400, r: 30, k: 'triple' }]; w.gold = { x: 900, y: 400, r: 26 }; w.addBall(0, 640, 250, 0, 0); w.addBall(1, 900, 250, 0, 0); const ev = run(w, 0.6); ok(get(ev, 'item').ball.owner === 0 && get(ev, 'gold').ball.owner === 1 && w.items[0].gone && w.gold.gone, 'item bubbles and the golden ball are hit'); }
{ const w = new P.World(base([], calm)); w.steal = true; const a = w.addBall(0, 500, 300, 800, 0), b = w.addBall(1, 640, 300, -100, 0); const ev = run(w, 0.4); ok(has(ev, 'steal') && b.owner === 0 && a.owner === 0, 'the faster ball takes the other'); }
{ const w = new P.World(base([], calm), { walls: true }); const q = w.parts.filter(p => p.d.xw); ok(q.length === 2 && q.every(p => !p.alive) && q[0].d.x > 200 && q[1].d.x < 1080, 'two hidden jelly walls'); w.addBall(1, 700, 440, -800, 0); run(w, 0.6); ok(w.balls[0].x < 330, 'they stop nothing while hidden'); }
{ const w = new P.World(base([])); w.blobs[0].hop = 90; const b = w.addBall(1, 200, 300, 0, 0); let min = 1e9; const ev = run(w, 0.5); ok(get(ev, 'bonk') && get(ev, 'bonk').ball.y < 440, 'a jumping player heads the ball higher up'); }
{ const L = base([], { me: { lift: 120, run: 80 } }), a = P.throwOf(L, L.p1, 1, 45, 0), b = P.throwOf(L, L.p1, 1, 45, 1), c = P.throwOf(L, L.p2, -1, 135, 1); ok(a.y - b.y === 120 && b.x - a.x === 80 && c.x < 1080 - 70, 'charging lifts the player and makes it run');
  const w = new P.World(L); w.blobs[1].ch = 0.5; w.step(); const q = [w.blobs[1].x, w.blobs[1].y]; w.blobs[1].ch = 0; w.step(); ok(q[0] === 1040 && q[1] === 500 && w.blobs[1].x === 1080 && w.blobs[1].y === 560, 'the player stands there while it charges ' + q); }
{ const L = base([], { me: { pogo: { h: 160, T: 1.2 } } }), w = new P.World(L); let hi = 1e9; run(w, 1.2, () => { hi = Math.min(hi, w.blobs[0].y); }); ok(Math.abs(hi - 400) < 1 && Math.abs(w.spotAt(0, 0.6).y - 400) < 1, 'a player on a trampoline hops ' + R(hi)); }
{ const L = base([{ t: 'box', id: 'pl', x: 640, y: 590, w: 1000, h: 20, free: { px: 640, py: 590, k: 2, c: 1, max: 12, I: 200000 } }]); L.p1 = { x: 200, y: 580, aim: [20, 80], on: 'pl' }; L.p2 = { x: 1080, y: 580, aim: [100, 160], on: 'pl' }; const w = new P.World(L); w.throwBall(0, 200, 500, 300, -900); let mn = 0, ya = 0, yb = 0; run(w, 0.8, () => { if (w.ids.pl.fa < mn) { mn = w.ids.pl.fa; ya = w.blobs[0].y; yb = w.blobs[1].y; } }); ok(mn < -0.05 && ya > 590 && yb < 570, 'a throw pushes one\'s own end of the seesaw down ' + mn.toFixed(2)); }

{ const L = base([{ t: 'box', x: 200, y: 572, w: 260, h: 24, mat: 'ice' }], { me: { ice: { half: 120 } } }), w = new P.World(L); w.throwBall(0, 206, 490, 600, -600); run(w, 0.3); const x = w.blobs[0].x; w.throwBall(0, 206, 490, 900, -300); const ev = run(w, 0.8); ok(x < 190 && has(ev, 'slip') && w.blobs[0].out > w.t, 'on ice a throw pushes the player back, too many push it off ' + R(x)); const e2 = run(w, 1.2); ok(has(e2, 'back') && w.blobs[0].x === 200, 'and it comes back'); }

// ---- online: a ball flown on from an earlier time ends where it would have been ----
[['pipe', [{ t: 'pipe', pts: [[400, 500], [400, 300], [800, 300]] }], [400, 600, 0, -700]], ['bubble', [{ t: 'bubble', x: 400, y: 560 }], [400, 470, 0, 0]], ['ring', [{ t: 'ring', x: 400, y: 420, a0: 60 }], [400, 560, 0, -700]],
  ['size', [{ t: 'sizer', x: 400, y: 420, k: 0.6 }], [400, 560, 0, -700]], ['carry', [{ t: 'carry', x: 400, y: 420, r: 40, move: { dx: 100, T: 3 } }], [400, 560, 0, -700]]].forEach(c => {
  const L = base(c[1]), a = new P.World(L), d = new P.World(L), v = c[2], ba = a.addBall(0, v[0], v[1], v[2], v[3]); for (let i = 0; i < 130; i++) { a.step(); d.step(); }
  const bd = d.addBall(0, v[0], v[1], v[2], v[3]); d.catchUp([bd], 0, d.t); ok(Math.abs(ba.x - bd.x) < 0.01 && Math.abs(ba.y - bd.y) < 0.01 && ba.cap === bd.cap && ba.r === bd.r, 'catch-up through a ' + c[0] + ' ' + [ba.x, bd.x, ba.y, bd.y].map(R)); });
{ const L = base([{ t: 'split', x: 400, y: 420, n: 3 }]), a = new P.World(L), d = new P.World(L); a.addBall(0, 400, 560, 0, -700); for (let i = 0; i < 100; i++) { a.step(); d.step(); } const bd = d.addBall(0, 400, 560, 0, -700); d.catchUp([bd], 0, d.t);
  ok(d.balls.length === 3 && a.balls.every((q, i) => Math.abs(q.x - d.balls[i].x) < 0.01 && q.id === d.balls[i].id), 'catch-up through a splitter brings all the pieces'); }

console.log(`gadgets: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
