/* Boing Hoops courts: you move too. Here the players themselves do something: they jump to their ball, slide on ice, ride, hop, change places (2026-12-21). */
(function (B) {
  'use strict';
  var sym = B.sym, plat = B.plat;
  function box(x, y, w, h, o) { var p = { t: 'box', x: x, y: y, w: w, h: h, r: 6 }; for (var k in o) p[k] = o[k]; return p; }
  function pool(w, h) { return { t: 'pool', x: 640, y: 720 - h / 2, w: w, h: h }; }

  B.add({ id: 'self', zh: '人也会动', en: 'You move too' }, {
    blinkto: { zh: '瞬移', en: 'Jump to your ball' }, icy: { zh: '站在冰上', en: 'On thin ice' }, rise: { zh: '越蓄越高', en: 'Rising charge' }, runup: { zh: '助跑', en: 'Run-up' },
    swap: { zh: '换位置', en: 'Switch places' }, onswing: { zh: '坐秋千', en: 'On a swing' }, wheel: { zh: '坐摩天轮', en: 'On the big wheel' }, teeter: { zh: '同坐跷跷板', en: 'On one seesaw' }, pogo: { zh: '蹦着投', en: 'Hop and throw' }
  }, [
    // press again while your ball flies: you are where the ball is, and throw from there
    sym({ id: 'blinkto', theme: 'space', kind: 'blinkto', me: { warp: true }, name: { zh: '瞬移投篮', en: 'Be there now' }, par: [2, 4],
      p1: { x: 160, y: 580, aim: [-80, 80] }, hoops: [{ x: 640, y: 540 }] },
    [plat(160, 580, 120), box(552, 510, 22, 420, { r: 9 })],
    [box(640, 660, 22, 120)]),

    // on ice: every throw pushes you back, every hit pushes you too. Do not slide off
    sym({ id: 'icy', theme: 'ice', kind: 'icy', me: { ice: { half: 138, k: 0.3, c: 1.2 } }, name: { zh: '站稳了', en: 'Slippery' },
      p1: { x: 220, y: 560, aim: [10, 82] }, hoops: [{ x: 640, y: 350 }] },
    [box(220, 574, 286, 28, { r: 12, mat: 'ice', look: 'floe' })],
    [pool(1280, 70), box(640, 570, 24, 260, { r: 9 })]),

    // the longer you charge, the higher your pillar rises
    sym({ id: 'rise', theme: 'lime', kind: 'rise', me: { lift: 230 }, name: { zh: '越蓄越高', en: 'Going up' },
      p1: { x: 170, y: 640, aim: [-10, 78] }, hoops: [{ x: 640, y: 420 }] },
    [box(420, 550, 26, 340, { r: 9 })],
    [box(640, 610, 22, 220, { r: 8 }), box(640, 190, 220, 22, { r: 9 })]),

    // charging makes you run: more power, a longer run-up
    sym({ id: 'runup', theme: 'court', kind: 'runup', me: { run: 230 }, name: { zh: '助跑投篮', en: 'Take a run' },
      p1: { x: 110, y: 540, aim: [5, 80] }, hoops: [{ x: 640, y: 300 }] },
    [plat(225, 540, 350, 26), box(480, 500, 22, 150, { r: 9 })],
    [box(640, 560, 24, 320, { r: 9 })]),

    // one side is a tower, the other a hole in the ground: every few seconds you change places
    { id: 'swap', theme: 'peach', kind: 'swap', swap: 5, name: { zh: '换个位置', en: 'Switch!' },
      p1: { x: 180, y: 300, aim: [-5, 80] }, p2: { x: 1100, y: 620, aim: [96, 165] }, hoops: [{ x: 640, y: 440 }],
      parts: [plat(180, 300, 130), box(180, 520, 44, 396), plat(1100, 620, 130), box(960, 560, 24, 220, { r: 9 }), box(640, 620, 22, 200, { r: 8 }), box(410, 480, 24, 160, { r: 9, mat: 'jelly' })] },

    // you sit on a swing
    sym({ id: 'onswing', theme: 'peach', kind: 'onswing', name: { zh: '坐着秋千投', en: 'Swing and throw' },
      p1: { x: 210, y: 491, aim: [10, 82], on: 'sw' }, hoops: [{ x: 640, y: 390 }] },
    [box(210, 500, 120, 18, { id: 'sw', r: 8, look: 'seat', swing: { amp: 26, T: 3.4, px: 210, py: 96 } })],
    [box(640, 590, 24, 260, { r: 9 })]),

    // both ride one big wheel, always on opposite sides
    { id: 'wheel', theme: 'night', kind: 'wheel', me: { face: true }, name: { zh: '一起坐摩天轮', en: 'Round we go' },
      p1: { x: 640, y: 391, aim: [0, 80], on: 'ca' }, p2: { x: 640, y: 391, aim: [100, 180], on: 'cb' }, hoops: [{ x: 640, y: 420, size: 1.1 }],
      parts: [box(640, 400, 110, 18, { id: 'ca', r: 8, look: 'cabin', move: { dx: 420, dy: 190, T: 14, loop: true, ph: 0.5 } }), box(640, 400, 110, 18, { id: 'cb', r: 8, look: 'cabin', move: { dx: 420, dy: 190, T: 14, loop: true } }), box(640, 560, 26, 200, { r: 9 })] },

    // both on one seesaw: a throw pushes your end down and lifts the other
    { id: 'teeter', theme: 'court', kind: 'teeter', name: { zh: '同坐跷跷板', en: 'Seesaw duel' },
      p1: { x: 200, y: 590, aim: [15, 82], on: 'pl' }, p2: { x: 1080, y: 590, aim: [98, 165], on: 'pl' }, hoops: [{ x: 640, y: 300 }],
      parts: [box(640, 601, 1040, 22, { id: 'pl', r: 10, look: 'plank', free: { px: 640, py: 601, k: 2.4, c: 0.9, max: 13, I: 900000 } }), box(640, 480, 24, 200, { r: 9 })] },

    // on trampolines: you hop up and down all the time
    sym({ id: 'pogo', theme: 'lime', kind: 'pogo', me: { pogo: { h: 190, T: 1.35 } }, name: { zh: '蹦着投', en: 'Hop and throw' },
      p1: { x: 190, y: 620, aim: [5, 80] }, hoops: [{ x: 640, y: 380 }] },
    [box(190, 632, 130, 24, { r: 10, mat: 'pad' }), box(440, 500, 26, 220, { r: 10 })],
    [box(640, 590, 22, 260, { r: 8 })])
  ]);
})(typeof module !== 'undefined' && module.exports ? require('../levels.js') : window.BHL);
