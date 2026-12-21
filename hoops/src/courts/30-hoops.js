/* Boing Hoops courts: odd hoops. They lean, swing, run away, fall, open in turn, or are worth more (2026-12-21). */
(function (B) {
  'use strict';
  var sym = B.sym, plat = B.plat;
  function box(x, y, w, h, o) { var p = { t: 'box', x: x, y: y, w: w, h: h, r: 6 }; for (var k in o) p[k] = o[k]; return p; }
  function pool(w, h) { return { t: 'pool', x: 640, y: 720 - h / 2, w: w, h: h }; }

  B.add({ id: 'hoop', zh: '怪篮筐', en: 'Odd hoops' }, {
    lean: { zh: '歪篮筐', en: 'Leaning hoops' }, rope: { zh: '荡秋千的篮筐', en: 'Swinging hoop' }, shy: { zh: '会躲的篮筐', en: 'Shy hoop' }, eight: { zh: '绕圈的篮筐', en: 'Looping hoop' },
    chute: { zh: '降落伞篮筐', en: 'Parachute hoop' }, tug: { zh: '推得动的篮筐', en: 'Hoop on a rail' }, turns: { zh: '轮流开的篮筐', en: 'Hoops that take turns' }, gold: { zh: '金篮筐', en: 'Golden hoop' },
    cross: { zh: '各投各的', en: 'Your own hoop' }, orbit2: { zh: '篮筐转盘', en: 'Hoop carousel' }
  }, [
    // two hoops lean outwards: a flat, hard throw goes straight in
    sym({ id: 'crooked', theme: 'peach', kind: 'lean', easy: true, name: { zh: '歪歪扭扭', en: 'All crooked' },
      p1: { x: 180, y: 540, aim: [0, 75] }, hoops: [{ x: 570, y: 360, ang: -52 }, { x: 710, y: 360, ang: 52 }] },
    [plat(180, 540, 124), { t: 'bar', x1: 400, y1: 180, x2: 480, y2: 150, r: 9 }],
    [box(640, 560, 26, 320, { r: 10 })]),

    // the hoop hangs on a rope and swings
    sym({ id: 'ropes', theme: 'lime', kind: 'rope', name: { zh: '篮筐荡秋千', en: 'Swing set' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 440, swing: { amp: 40, T: 3.2, px: 640, py: 90 } }] },
    [plat(180, 560, 124)],
    [pool(620, 50)]),

    // a shy hoop: it runs away from the ball. Come from the other side, or be quick
    sym({ id: 'shy', theme: 'peach', kind: 'shy', name: { zh: '害羞的篮筐', en: 'The shy hoop' },
      p1: { x: 170, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 400, chase: { dx: 230, speed: 130, see: 300, flee: true } }] },
    [plat(170, 560, 120)],
    [box(640, 640, 420, 22, { r: 10, mat: 'jelly' })]),

    // the hoop flies a figure of eight
    sym({ id: 'eight', theme: 'night', kind: 'eight', name: { zh: '绕圈圈', en: 'Figure of eight' },
      p1: { x: 180, y: 580, aim: [15, 84] }, hoops: [{ x: 640, y: 330, move: { dx: 230, dy: 100, T: 6.4, eight: true } }] },
    [plat(180, 580, 124)],
    [{ t: 'bumper', x: 640, y: 560, r: 30 }]),

    // the hoop comes down on a parachute, again and again
    sym({ id: 'chute', theme: 'beach', kind: 'chute', name: { zh: '空降篮筐', en: 'Parachute drop' },
      p1: { x: 180, y: 540, aim: [10, 84] }, hoops: [{ x: 640, y: 420, look: 'chute', move: { dx: 0, dy: 340, T: 5.2, ease: 'saw' } }] },
    [plat(180, 540, 124), box(455, 420, 90, 20, { r: 9 })],
    []),

    // the hoop slides on a rail: every knock moves it
    sym({ id: 'tug', theme: 'court', kind: 'tug', name: { zh: '拉锯战', en: 'Tug of hoop' },
      p1: { x: 170, y: 520, aim: [10, 82] }, hoops: [{ x: 640, y: 380, push: { dx: 270, m: 1.6, c: 0.9 }, move: { dx: 60, T: 3 } }] },
    [plat(170, 520, 120), box(330, 660, 120, 20, { r: 9, mat: 'jelly' })],
    [pool(420, 50)]),

    // three hoops, and only one of them is open
    sym({ id: 'turns', theme: 'ice', kind: 'turns', name: { zh: '哪个开着', en: 'Which one is open' },
      p1: { x: 170, y: 580, aim: [15, 85] }, hoops: [{ x: 440, y: 390, turn: { T: 4.8, on: 0.42 } }, { x: 840, y: 390, turn: { T: 4.8, on: 0.42, ph: 0.5 } }, { x: 640, y: 250, turn: { T: 2.4, on: 0.5, ph: 0.25 } }] },
    [plat(170, 580, 120)],
    [box(640, 560, 22, 320)]),

    // a small golden hoop up high counts double
    sym({ id: 'golden', theme: 'night', kind: 'gold', name: { zh: '金的算两分', en: 'Gold counts double' },
      p1: { x: 180, y: 560, aim: [15, 85] }, hoops: [{ x: 640, y: 480 }, { x: 640, y: 200, size: 0.82, pts: 2 }] },
    [plat(180, 560, 124), box(480, 300, 20, 120, { r: 8 })],
    [box(640, 640, 22, 160)]),

    // everybody has a hoop of their own, on the other player's side: the balls meet in the middle
    sym({ id: 'crossing', theme: 'court', kind: 'cross', name: { zh: '各投各的', en: 'Crossed paths' },
      p1: { x: 200, y: 600, aim: [20, 80] }, vmin: 640, hoops: [{ x: 800, y: 350, for: 0, board: 1, size: 1.2 }, { x: 480, y: 350, for: 1, board: -1, size: 1.2 }] },
    [plat(200, 600, 124)],
    [box(640, 600, 26, 240, { r: 10 })]),

    // three small hoops ride on a carousel
    sym({ id: 'carousel', theme: 'peach', kind: 'orbit2', name: { zh: '篮筐转盘', en: 'Hoop carousel' },
      p1: { x: 180, y: 560, aim: [10, 84] }, hoops: [0, 1, 2].map(function (k) { return { x: 640, y: 370, size: 0.86, move: { dx: 190, dy: 170, T: 7, ph: k / 3, loop: true } }; }) },
    [plat(180, 560, 124)],
    [{ t: 'circle', x: 640, y: 370, r: 58, look: 'hub', mat: 'jelly' }])
  ]);
})(typeof module !== 'undefined' && module.exports ? require('../levels.js') : window.BHL);
