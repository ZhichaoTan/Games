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

// ---- the mechanisms added on 2026-12-21 ----
// water: a ball that falls in splashes, slows down and is gone within a second
{ const w = new P.World(base([{ t: 'pool', x: 640, y: 650, w: 400, h: 120 }]));
  const b = w.addBall(0, 640, 400, 0, 0); const ev = run(w, 1.4);
  const sp = ev.find(e => e.type === 'splash'), gone = ev.find(e => e.type === 'gone' && e.sunk);
  ok(sp && Math.abs(sp.y - 590) < 1, 'splash at the surface');
  ok(gone && gone.t - sp.t < 0.7, 'the ball sinks and is gone ' + (gone && (gone.t - sp.t).toFixed(2))); }
// spikes pop a ball on touch, without a bounce
{ const w = new P.World(base([{ t: 'box', x: 640, y: 600, w: 300, h: 30, mat: 'spike' }]));
  const b = w.addBall(0, 640, 400, 0, 0); const ev = run(w, 1);
  ok(ev.some(e => e.type === 'spike') && b.dead && b.y > 540, 'spikes pop the ball'); }
// a blinking block lets the ball through while it is off, and stops it while it is on
{ const lid = on => base([{ t: 'box', x: 640, y: 500, w: 300, h: 20, blink: { T: 4, on: 0.5, ph: on ? 0 : 0.5 } }]);
  const a = new P.World(lid(true)), b = new P.World(lid(false));
  const ba = a.addBall(0, 640, 300, 0, 0), bb = b.addBall(0, 640, 300, 0, 0); run(a, 0.8); run(b, 0.8);
  ok(ba.y < 480 && bb.y > 520, 'blink: solid while on, open while off ' + Math.round(ba.y) + ' ' + Math.round(bb.y)); }
// a cannon swallows a ball, waits, and fires it along its barrel
{ const w = new P.World(base([{ t: 'cannon', x: 640, y: 400, a0: 0, hold: 0.3, speed: 900 }], { grav: 0.0001 }));
  const b = w.addBall(0, 640, 300, 0, 300); const ev = run(w, 0.8);
  const ld = ev.find(e => e.type === 'load'), fr = ev.find(e => e.type === 'fire');
  ok(ld && fr && Math.abs(fr.t - ld.t - 0.3) < 0.01, 'cannon holds the ball 0.3 s');
  ok(b.vx > 850 && Math.abs(b.vy) < 20 && b.x > 680, 'cannon fires along its barrel ' + Math.round(b.vx) + ',' + Math.round(b.vy)); }
// a turning cannon fires where it points at that moment; mirrored, it fires the other way
{ const L = base([{ t: 'cannon', x: 640, y: 400, a0: 90, rot: { w: 90 }, hold: 0.5 }], { grav: 0.0001 });
  const w = new P.World(L); const b = w.addBall(0, 640, 400, 0, 0); const ev = run(w, 0.6);
  const fr = ev.find(e => e.type === 'fire'), want = -90 + 90 * fr.t;
  ok(Math.abs(fr.a * 180 / Math.PI - want) < 1, 'cannon turns with time ' + (fr.a * 180 / Math.PI).toFixed(1) + ' vs ' + want.toFixed(1)); }
// a flipper flicks a ball resting on it up into the air
{ const w = new P.World(base([{ t: 'bar', x1: 540, y1: 600, x2: 700, y2: 600, r: 10, mat: 'flip', swing: { amp: -40, T: 2, px: 540, py: 600, ease: 'flick', ph: 0.75 } }]));
  const b = w.addBall(0, 650, 560, 0, 0); let top = 1e9; run(w, 1.2, () => { if (!b.dead) top = Math.min(top, b.y); });
  ok(top < 380, 'flipper launches the ball, top ' + Math.round(top)); }
// a gust blows only while it is on; an alternating one blows one way, then the other
{ ok(P.gustF({ T: 2, on: 0.5 }, 0.5) === 1 && P.gustF({ T: 2, on: 0.5 }, 1.5) === 0, 'gust on, then off');
  ok(P.gustF({ T: 2, alt: true }, 0.5) === 1 && P.gustF({ T: 2, alt: true }, 1.5) === -1, 'gust turns around'); }
// an upside-down hoop: a ball rising through it scores, one dropping through does not
{ const L = base([], { hoops: [{ x: 640, y: 200, flip: true }] });
  const a = new P.World(L); a.addBall(0, 640, 400, 0, -900); const ea = run(a, 0.6);
  const b = new P.World(L); b.addBall(0, 640, 80, 0, 0); const eb = run(b, 0.6);
  ok(ea.some(e => e.type === 'score') && !eb.some(e => e.type === 'score'), 'upside-down hoop scores going up only'); }
// anti-gravity: a zone with grav -1 pulls the ball up
{ const w = new P.World(base([{ t: 'zone', x: 640, y: 300, w: 600, h: 400, grav: -1 }]));
  const b = w.addBall(0, 640, 300, 0, 0); run(w, 0.3); ok(b.vy < -300, 'anti-gravity lifts the ball ' + Math.round(b.vy)); }
// a jumping hoop moves from spot to spot without speed; a breathing hoop changes size
{ const w = new P.World(base([], { hoops: [{ x: 500, y: 300, hops: [[500, 300], [780, 300]], hopT: 1 }, { x: 640, y: 500, pulse: { amp: 0.3, T: 2 } }] }));
  const h = w.hoops[0], q = w.hoops[1]; let maxR = 0, minR = 1e9;
  run(w, 1.2); ok(h.x === 780 && h.vx === 0 && h.jumpT > 0.99 && h.jumpT < 1.01, 'hoop jumps at 1 s');
  run(w, 1.2, () => { maxR = Math.max(maxR, q.rim); minR = Math.min(minR, q.rim); }); ok(maxR > 70 && minR < 42, 'hoop breathes ' + minR.toFixed(0) + '..' + maxR.toFixed(0)); }
// a player on a moving platform rides it; spotAt says where it will be
{ const L = base([{ t: 'box', id: 'lift', x: 200, y: 572, w: 120, h: 24, move: { dy: 100, T: 4 } }]); L.p1.on = 'lift';
  const w = new P.World(L); const at = w.spotAt(0, 1); run(w, 1);
  ok(Math.abs(w.blobs[0].y - 660) < 1 && Math.abs(at.y - w.blobs[0].y) < 0.01, 'player rides the lift ' + Math.round(w.blobs[0].y)); }
// online: a ball inside a cannon, flown on from an earlier time, fires and flies as it would have
{ const L = base([{ t: 'cannon', x: 640, y: 400, a0: 30, hold: 0.3 }]);
  const a = new P.World(L), c = new P.World(L);
  const ba = a.addBall(0, 640, 330, 0, 200); const ev = [];
  for (let i = 0; i < 144; i++) { a.events.length = 0; a.step(); ev.push(...a.events); c.step(); }
  const bc = c.addBall(0, 640, 330, 0, 200); c.catchUp([bc], 0, c.t);
  ok(ev.some(e => e.type === 'fire') && Math.abs(ba.x - bc.x) < 0.01 && Math.abs(ba.y - bc.y) < 0.01 && ba.cap === bc.cap, 'cannon catch-up matches ' + ba.x.toFixed(1) + ' ' + bc.x.toFixed(1)); }
// both players' cannons in a mirrored level fire mirror-image shots (a belt's speed flips, a cannon's must not)
{ const { LEVELS } = require('../src/levels.js');
  LEVELS.filter(L => L.parts.some(p => p.t === 'cannon')).forEach(L => {
    const w = new P.World(L, { solo: false }); const cs = w.parts.filter(p => p.t === 'cannon'); const shots = [];
    cs.forEach(cp => { const b = w.addBall(0, cp.x, cp.y - 2, 0, 0); b.capCool = 0; });
    for (let i = 0; i < 480 && shots.length < cs.length; i++) { w.events.length = 0; w.step(); w.events.forEach(e => { if (e.type === 'fire') shots.push({ x: e.x, vx: e.ball.vx, vy: e.ball.vy, s: Math.hypot(e.ball.vx, e.ball.vy) }); }); }
    const l = shots.filter(s => s.x < 640), r = shots.filter(s => s.x > 640);
    ok(l.length && r.length && l.every(s => s.vx > 0) && r.every(s => s.vx < 0) && Math.abs(l[0].s - r[0].s) < 1, 'cannons in ' + L.id + ' fire toward the middle ' + shots.map(s => Math.round(s.vx)).join(','));
  }); }

console.log(`physics: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
