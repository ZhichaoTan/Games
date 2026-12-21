/* Boing Hoops courts: odd balls. The court says which ball it is played with (ball: a key of BALLS in ../physics.js), or changes it in flight. */
(function (B) {
  'use strict';
  var sym = B.sym, plat = B.plat;
  function box(x, y, w, h, o) { var p = { t: 'box', x: x, y: y, w: w, h: h, r: 6 }; for (var k in o) p[k] = o[k]; return p; }
  function pool(w, h) { return { t: 'pool', x: 640, y: 720 - h / 2, w: w, h: h }; }

  B.add({ id: 'ball', zh: '怪球', en: 'Odd balls' }, {
    beach: { zh: '沙滩球', en: 'Beach ball' }, iron: { zh: '铁球', en: 'Iron ball' }, rubber: { zh: '弹力球', en: 'Super bouncy ball' }, boom: { zh: '回旋球', en: 'Boomerang ball' },
    flap: { zh: '拍翅膀的球', en: 'Flapping ball' }, sizer: { zh: '变大变小', en: 'Size rings' }, split: { zh: '一变三', en: 'Splitters' }, twinball: { zh: '镜子', en: 'Mirror ball' }
  }, [
    // a beach ball: big, light and slow, and the breeze takes it along
    sym({ id: 'beachball', theme: 'beach', kind: 'beach', easy: true, ball: 'beach', vmin: 420, vmax: 1300, name: { zh: '沙滩球', en: 'Beach ball' },
      p1: { x: 190, y: 580, aim: [15, 80] }, hoops: [{ x: 640, y: 360, size: 1.15 }] },
    [plat(190, 580, 124), { t: 'zone', x: 420, y: 300, w: 200, h: 340, fy: -420, gust: { T: 4, on: 0.6 } }],
    [box(640, 580, 22, 280)]),

    // an iron ball: it hardly bounces, but it goes through walls
    sym({ id: 'ironball', theme: 'court', kind: 'iron', ball: 'iron', vmin: 620, vmax: 1700, name: { zh: '铁球砸墙', en: 'Wrecking ball' },
      p1: { x: 180, y: 480, aim: [0, 70] }, hoops: [{ x: 640, y: 560 }] },
    [plat(180, 480, 124)].concat([0, 1, 2, 3, 4].map(function (k) { return box(500, 300 + k * 72, 40, 68, { mat: 'brick', r: 4, hp: 3 }); })),
    [box(640, 330, 210, 30, { mat: 'glass', r: 4 }), box(640, 680, 22, 80), pool(700, 50)]),

    // a very bouncy ball in a room: off the walls and in
    sym({ id: 'squash', theme: 'night', kind: 'rubber', ball: 'rubber', name: { zh: '弹来弹去', en: 'Squash court' },
      p1: { x: 200, y: 600, aim: [20, 86] }, hoops: [{ x: 640, y: 440 }] },
    [plat(200, 600, 124), box(30, 400, 22, 520, { r: 10 }), box(440, 470, 24, 170, { r: 10 })],
    [box(640, 90, 1100, 24, { r: 10 }), box(640, 270, 130, 22, { r: 10 }), box(640, 706, 700, 20, { r: 9 })]),

    // a boomerang ball: throw it away from your hoop, it comes back to it
    sym({ id: 'boomerang', theme: 'lime', kind: 'boom', ball: 'boom', vmin: 420, vmax: 1300, name: { zh: '扔出去又回来', en: 'It comes back' },
      p1: { x: 400, y: 600, aim: [-20, 70] }, hoops: [{ x: 230, y: 330, for: 0 }, { x: 1050, y: 330, for: 1 }] },
    [plat(400, 600, 124), box(310, 470, 20, 180, { r: 8 })],
    [box(640, 560, 24, 320, { r: 8 })]),

    // a ball with wings: tap while it flies and it flaps. Through the gaps to the hoop
    sym({ id: 'flappy', theme: 'lime', kind: 'flap', ball: 'flap', life: 8, name: { zh: '拍拍翅膀', en: 'Flap, flap' },
      p1: { x: 150, y: 560, aim: [0, 80] }, hoops: [{ x: 640, y: 460 }] },
    [plat(150, 560, 116), box(330, 160, 44, 190, { r: 10, look: 'post' }), box(330, 630, 44, 180, { r: 10, look: 'post' }), box(490, 120, 44, 110, { r: 10, look: 'post' }), box(490, 570, 44, 300, { r: 10, look: 'post' })],
    [box(640, 620, 22, 200)]),

    // the gap over the hoop is narrow: go through the ring that makes the ball small first
    sym({ id: 'shrink', theme: 'space', kind: 'sizer', name: { zh: '变小才能进', en: 'Small enough' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 520 }] },
    [plat(180, 560, 124), { t: 'sizer', x: 390, y: 310, r: 66, k: 0.6 }, { t: 'bar', x1: 500, y1: 350, x2: 603, y2: 386, r: 11 }, box(492, 470, 20, 240, { r: 8 })],
    [box(640, 640, 22, 160)]),

    // one ball becomes three
    sym({ id: 'three', theme: 'peach', kind: 'split', name: { zh: '一变三', en: 'One becomes three' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 400 }] },
    [plat(180, 560, 124), { t: 'split', x: 400, y: 280, r: 46, n: 3, spread: 46 }, { t: 'bumper', x: 520, y: 210, r: 22 }],
    [box(640, 250, 130, 22, { r: 10 }), box(640, 590, 22, 220)]),

    // a mirror court: your ball has a twin on the other side
    sym({ id: 'mirror', theme: 'ice', kind: 'twinball', twin: true, name: { zh: '照镜子', en: 'Mirror, mirror' },
      p1: { x: 180, y: 580, aim: [15, 85] }, hoops: [{ x: 850, y: 330 }] },
    [plat(180, 580, 124)],
    [box(640, 430, 14, 380, { r: 7, mat: 'glass', hp: 99, look: 'mirror' }), pool(700, 50)])
  ]);
})(typeof module !== 'undefined' && module.exports ? require('../levels.js') : window.BHL);
