/* Boing Hoops courts: mash-ups. Several of the new things on one court (2026-12-21). */
(function (B) {
  'use strict';
  var sym = B.sym, plat = B.plat;
  function box(x, y, w, h, o) { var p = { t: 'box', x: x, y: y, w: w, h: h, r: 6 }; for (var k in o) p[k] = o[k]; return p; }
  function pool(w, h) { return { t: 'pool', x: 640, y: 720 - h / 2, w: w, h: h }; }

  B.add({ id: 'mash', zh: '大混战', en: 'Mash-ups' }, {}, [
    // toy factory: gears, a glove and a pipe
    sym({ id: 'factory', theme: 'court', kind: 'mix', name: { zh: '玩具工厂', en: 'Toy factory' },
      p1: { x: 150, y: 560, aim: [10, 84] }, hoops: [{ x: 640, y: 420, move: { dx: 90, T: 4 } }] },
    [plat(150, 560, 112), { t: 'pipe', pts: [[330, 330], [400, 240], [560, 240], [560, 290]], r: 32, speed: 900, out: 380 }, { t: 'circle', x: 350, y: 520, r: 56, mat: 'gear', rot: { w: 300 } }, box(480, 660, 110, 56, { r: 26, a: 8, mat: 'glove', punch: { dx: 12, dy: -100, T: 1.3, see: 125 } })],
    [box(640, 640, 22, 160)]),

    // a pirate ship in a storm: it rocks, the cannons turn, the sea takes what falls
    sym({ id: 'pirates', theme: 'beach', kind: 'mix', tilt: { amp: 8, T: 5.6 }, name: { zh: '海盗船', en: 'Pirate ship' },
      p1: { x: 170, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 210 }] },
    [plat(170, 560, 120), { t: 'cannon', x: 420, y: 560, r: 34, a0: 66, swing: { amp: 20, T: 2.8 }, hold: 0.3, speed: 1060 }],
    [box(640, 650, 1100, 26, { r: 12, look: 'deck' }), box(640, 430, 26, 400, { r: 10, look: 'mast' })]),

    // the arcade: a bouncy ball that splits, flippers and bumpers
    sym({ id: 'arcade', theme: 'night', kind: 'mix', ball: 'rubber', name: { zh: '街机厅', en: 'Arcade night' },
      p1: { x: 170, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 330 }] },
    [plat(170, 560, 120), { t: 'split', x: 390, y: 250, r: 44, n: 3, spread: 40 }, { t: 'bumper', x: 470, y: 420, r: 24 }, { t: 'bar', x1: 400, y1: 640, x2: 540, y2: 668, r: 10, mat: 'flip', swing: { amp: -36, T: 2.2, px: 400, py: 640, ease: 'flick' } }],
    [{ t: 'bumper', x: 640, y: 540, r: 30 }, box(640, 170, 110, 20, { r: 9 })]),

    // a space station: the sides are joined, the hoop loops, rings throw the ball on
    sym({ id: 'station', theme: 'space', kind: 'mix', wrap: 'xy', grav: 0.35, vmin: 280, vmax: 900, life: 9, name: { zh: '太空站', en: 'Space station' },
      p1: { x: 180, y: 560, aim: [-20, 84] }, hoops: [{ x: 640, y: 360, move: { dx: 150, dy: 80, T: 8, eight: true } }] },
    [plat(180, 560, 120), { t: 'ring', x: 330, y: 250, r: 46, a0: 20, speed: 620, rot: { w: 40 } }],
    [{ t: 'magnet', x: 640, y: 600, r: 30, range: 200, strength: -1600, look: 'planet' }]),

    // the haunted house: it is dark, ghosts follow the ball, the hoop jumps
    sym({ id: 'haunted', theme: 'night', kind: 'mix', dark: true, name: { zh: '闹鬼的屋子', en: 'Haunted house' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 560, y: 400, hops: [[560, 400], [720, 400], [640, 320]], hopT: 2 }] },
    [plat(180, 560, 124), box(420, 300, 56, 64, { mat: 'critter', r: 26, look: 'ghost', chase: { dy: 130, speed: 130, see: 260 } })],
    [box(640, 180, 180, 20, { r: 9, blink: { T: 3, on: 0.5 } }), box(640, 660, 460, 22, { r: 10, mat: 'jelly' })]),

    // the circus: you swing, the hoop swings, and a ring of fire speeds the ball up
    sym({ id: 'circus', theme: 'peach', kind: 'mix', name: { zh: '马戏团', en: 'Circus' },
      p1: { x: 210, y: 491, aim: [10, 82], on: 'tz' }, hoops: [{ x: 640, y: 430, swing: { amp: 26, T: 4, px: 640, py: 90 } }] },
    [box(210, 500, 116, 18, { id: 'tz', r: 8, look: 'seat', swing: { amp: 22, T: 3.2, px: 210, py: 96 } }), { t: 'ring', x: 420, y: 330, r: 48, a0: 50, speed: 560, look: 'fire' }],
    [pool(760, 50)]),

    // break in: a laser, a lamp to light, and the lid of the safe
    sym({ id: 'heist', theme: 'night', kind: 'mix', rule: { k: 'lamps' }, par: [3, 5], name: { zh: '夜闯金库', en: 'The heist' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 540, lock: true }] },
    [plat(180, 560, 124), { t: 'bar', x1: 450, y1: 84, x2: 450, y2: 470, r: 5, mat: 'spike', look: 'laser', blink: { T: 2.6, on: 0.45 } }, box(520, 620, 20, 180, { r: 7 })],
    [{ t: 'lamp', x: 640, y: 250, r: 28, move: { dx: 90, T: 3.4 } }, box(640, 706, 240, 18)]),

    // the dragon: a big monster, and rings that make three balls of one
    sym({ id: 'dragon', theme: 'ice', kind: 'mix', rule: { k: 'boss' }, par: [5, 8], name: { zh: '大战巨兽', en: 'Big beast' },
      p1: { x: 170, y: 570, aim: [10, 84] }, hoops: [] },
    [plat(170, 570, 120), { t: 'split', x: 370, y: 320, r: 44, n: 3, spread: 30 }],
    [{ t: 'boss', x: 640, y: 300, r: 66, hp: 9, move: { dx: 190, dy: 70, T: 8, eight: true } }, { t: 'circle', x: 640, y: 300, r: 26, mat: 'spike', move: { dx: 190, dy: 150, T: 3.2, loop: true } }, plat(640, 664, 300, 22, 'jelly')]),

    // demolition: an iron ball, bricks everywhere, bombs in between
    sym({ id: 'demolition', theme: 'court', kind: 'mix', ball: 'iron', vmin: 620, vmax: 1700, name: { zh: '拆楼', en: 'Demolition' },
      p1: { x: 170, y: 420, aim: [-5, 70] }, hoops: [{ x: 640, y: 600 }] },
    [plat(170, 420, 120), box(440, 330, 40, 90, { mat: 'brick', r: 4, hp: 3 }), box(440, 424, 40, 90, { mat: 'brick', r: 4, hp: 3 }), box(440, 518, 40, 90, { mat: 'brick', r: 4, hp: 3 }), box(440, 612, 40, 90, { mat: 'brick', r: 4, hp: 3 })],
    [box(640, 440, 230, 28, { mat: 'crate', r: 4 }), { t: 'bomb', x: 590, y: 400 }, { t: 'bomb', x: 690, y: 400 }, box(640, 700, 420, 22, { r: 8 })]),

    // the last court: under one-way walls a hoop on a rope, geysers and a saw of rocks
    sym({ id: 'everything', theme: 'lime', kind: 'mix', name: { zh: '全都来了', en: 'Everything at once' },
      p1: { x: 170, y: 560, aim: [10, 84] }, hoops: [{ x: 640, y: 430, swing: { amp: 18, T: 3.6, px: 640, py: 90 } }] },
    [plat(170, 560, 120), box(490, 400, 14, 300, { one: [1, 0], look: 'oneway' }), { t: 'zone', x: 390, y: 470, w: 100, h: 420, fy: -3600, look: 'geyser', gust: { T: 2.8, on: 0.4 } }, { t: 'circle', x: 330, y: 360, r: 28, look: 'rock', move: { dy: 420, T: 3, ease: 'saw' } }],
    [pool(1280, 50)])
  ]);
})(typeof module !== 'undefined' && module.exports ? require('../levels.js') : window.BHL);
