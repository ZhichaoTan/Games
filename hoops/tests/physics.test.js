// node hoops/tests/physics.test.js : the rules of the physics (no browser)
const P = require('../src/physics.js');
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL', m); } }
function run(w, secs, f) { const end = w.t + secs; const ev = []; while (w.t < end) { w.events.length = 0; w.step(); ev.push(...w.events); if (f) f(w); } return ev; }
const base = (parts, extra) => Object.assign({ p1: { x: 200, y: 560, aim: [20, 80] }, p2: { x: 1080, y: 560, aim: [100, 160] }, hoops: [], parts: parts }, extra || {});

// a ball dropped on a floor bounces lower each time and comes to rest
{ const w = new P.World(base([{ t: 'box', x: 640, y: 620, w: 600, h: 40 }]));
  const b = w.addBall(0, 640, 300, 0, 0); let tops = [], up = false, prev = b.y;
  run(w, 3, () => { if (b.vy < 0) up = true; if (up && b.vy >= 0) { tops.push(b.y); up = false; } });
  ok(tops.length >= 2 && tops[1] > tops[0], 'bounces get lower ' + tops.map(Math.round));
  ok(b.dead || Math.abs(b.y - (600 - b.r)) < 3, 'rests on the floor'); }

// a trampoline throws the ball back up hard
{ const w = new P.World(base([{ t: 'box', x: 640, y: 620, w: 300, h: 30, mat: 'pad' }]));
  const b = w.addBall(0, 640, 450, 0, 0); let minY = 1e9; let bounced = false;
  run(w, 1.4, () => { if (b.vy < 0) bounced = true; if (bounced) minY = Math.min(minY, b.y); });
  ok(minY < 260, 'pad launches high, top ' + Math.round(minY)); }

// scoring: dropping through the hoop scores, a swish
{ const w = new P.World(base([], { hoops: [{ x: 640, y: 400, board: 0 }] }));
  const b = w.addBall(0, 640, 200, 0, 0); const ev = run(w, 1);
  const s = ev.find(e => e.type === 'score'); ok(s && s.swish, 'straight drop is a swish'); }
// hitting the rim end does not score from the side
{ const w = new P.World(base([], { hoops: [{ x: 640, y: 400, board: 0 }] }));
  w.addBall(0, 400, 400, 600, 0); const ev = run(w, 1.5); ok(!ev.some(e => e.type === 'score'), 'side hit does not score'); }

// a bomb breaks crates near it and pushes balls
{ const w = new P.World(base([{ t: 'bomb', x: 640, y: 400 }, { t: 'box', x: 640, y: 480, w: 200, h: 30, mat: 'crate' }]));
  w.addBall(0, 640, 300, 0, 0); const ev = run(w, 1);
  ok(ev.some(e => e.type === 'boom'), 'bomb goes off'); ok(ev.some(e => e.type === 'smash'), 'crate breaks'); }

// popping every balloon drops the box they hold
{ const w = new P.World(base([{ t: 'box', id: 'lid', x: 640, y: 500, w: 120, h: 20, mat: 'crate' }, { t: 'balloon', x: 640, y: 380, tie: 'lid' }]));
  w.addBall(0, 640, 250, 0, 0); const ev = run(w, 1.5);
  ok(ev.some(e => e.type === 'pop') && ev.some(e => e.type === 'drop'), 'balloon pops and the lid drops');
  ok(w.ids.lid.fall && w.ids.lid.fall.y > 50, 'lid falls'); }

// portals move the ball to the other portal
{ const w = new P.World(base([{ t: 'portal', id: 'a', x: 400, y: 400, to: 'b' }, { t: 'portal', id: 'b', x: 900, y: 200, to: 'a' }]));
  const b = w.addBall(0, 400, 300, 0, 0); let warped = false; run(w, 0.6, () => { if (b.x > 800) warped = true; });
  ok(warped, 'ball warps'); }

// a magnet pulls a passing ball toward it, a negative one pushes it away
{ const mk = (st) => { const w = new P.World(base([{ t: 'magnet', x: 640, y: 300, range: 300, strength: st }], { grav: 0.0001 })); const b = w.addBall(0, 400, 300, 0, 0); run(w, 0.4); return b.x; };
  ok(mk(4200) > 420, 'magnet pulls'); ok(mk(-4200) < 380, 'magnet pushes'); }

// hitting the button opens its gate
{ const w = new P.World(base([{ t: 'button', x: 640, y: 500, w: 80, h: 16, opens: 'g' }, { t: 'box', id: 'g', mat: 'gate', x: 900, y: 400, w: 30, h: 200, open: { dx: 0, dy: -220 } }]));
  w.addBall(0, 640, 400, 0, 0); run(w, 1.2); ok(w.ids.g.open > 0.9, 'gate opened'); }

// glass breaks on a hard hit
{ const w = new P.World(base([{ t: 'box', x: 640, y: 500, w: 200, h: 20, mat: 'glass' }]));
  w.addBall(0, 640, 200, 0, 0); const ev = run(w, 1); ok(ev.some(e => e.type === 'shatter'), 'glass shatters'); }

// moving parts carry: a ball resting on a conveyor is carried along
{ const w = new P.World(base([{ t: 'box', x: 640, y: 500, w: 600, h: 30, mat: 'belt', speed: 300 }]));
  const b = w.addBall(0, 640, 460, 0, 0); run(w, 0.8); ok(Math.abs(b.x - 640) > 60, 'belt carries the ball ' + Math.round(b.x)); }

// the same shot flies the same way twice (the bot relies on it)
{ const L = base([{ t: 'bar', x1: 540, y1: 330, x2: 740, y2: 330, rot: { w: 70 } }], { hoops: [{ x: 640, y: 560 }] });
  const w = new P.World(L); const a = w.tryShot(0, 206, 486, 500, -700, 3, 0.5), b = w.tryShot(0, 206, 486, 500, -700, 3, 0.5);
  ok(a.hit === b.hit && a.near === b.near, 'shots repeat exactly'); }

// online: a ball flown on from an earlier time lands where stepping all along puts it
{ const L = base([{ t: 'bar', x1: 540, y1: 330, x2: 740, y2: 330, rot: { w: 70 } }], { hoops: [{ x: 640, y: 560 }] });
  const a = new P.World(L), b = new P.World(L);
  const ba = a.addBall(0, 206, 486, 500, -700); run(a, 0.2);
  for (let i = 0; i < 48; i++) b.step();
  const bb = b.addBall(0, 206, 486, 500, -700); b.catchUp([bb], 0, b.t);
  ok(Math.abs(ba.x - bb.x) < 0.01 && Math.abs(ba.y - bb.y) < 0.01 && Math.abs(ba.age - bb.age) < 1e-9, 'catch-up matches ' + ba.x.toFixed(2) + ' ' + bb.x.toFixed(2)); }

console.log(`physics: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
