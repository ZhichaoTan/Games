/* Boing Hoops courts: more gadgets, one new thing on each court (2026-12-21). What the parts can do is listed in ../physics.js and ../levels.js. */
(function (B) {
  'use strict';
  var sym = B.sym, plat = B.plat;
  function box(x, y, w, h, o) { var p = { t: 'box', x: x, y: y, w: w, h: h, r: 6 }; for (var k in o) p[k] = o[k]; return p; }
  function pool(w, h) { return { t: 'pool', x: 640, y: 720 - h / 2, w: w, h: h }; }

  B.add({ id: 'gad', zh: '新机关', en: 'New gadgets' }, {
    ring: { zh: '加速环', en: 'Speed rings' }, oneway: { zh: '单向板', en: 'One-way boards' }, pipe: { zh: '水管', en: 'Pipes' }, bubble: { zh: '大泡泡', en: 'Bubbles' },
    trap: { zh: '活板门', en: 'Trapdoors' }, turnstile: { zh: '转门', en: 'Turnstiles' }, cookie: { zh: '饼干墙', en: 'Cookies' }, brick: { zh: '砖块', en: 'Bricks' },
    gear: { zh: '大齿轮', en: 'Gears' }, glove: { zh: '拳击手套', en: 'Boxing gloves' }, goalie: { zh: '守门员', en: 'Goalie' }, timed: { zh: '限时门', en: 'Timed gates' },
    push: { zh: '推箱子', en: 'Push blocks' }, loose: { zh: '吊着的积木', en: 'Hanging blocks' }, carry: { zh: '老鹰', en: 'Carriers' }, laser: { zh: '激光', en: 'Lasers' },
    slow: { zh: '慢动作', en: 'Slow motion' }, candy: { zh: '棉花糖', en: 'Cotton candy' }, geyser: { zh: '喷泉', en: 'Geysers' }, rock: { zh: '落石', en: 'Falling rocks' }
  }, [
    // speed ring: through the ring and up to the high hoop
    sym({ id: 'ring', theme: 'court', kind: 'ring', easy: true, name: { zh: '嗖的一下', en: 'Whoosh' },
      p1: { x: 180, y: 610, aim: [15, 84] }, hoops: [{ x: 640, y: 190 }] },
    [plat(180, 610, 124), { t: 'ring', x: 400, y: 440, r: 46, a0: 74, speed: 985, move: { dy: 60, T: 3.4 } }],
    [box(640, 540, 24, 360)]),

    // one-way walls: a ball gets in, but not out again
    sym({ id: 'oneway', theme: 'lime', kind: 'oneway', name: { zh: '有进无出', en: 'No way out' },
      p1: { x: 190, y: 560, aim: [10, 82] }, hoops: [{ x: 640, y: 400 }] },
    [plat(190, 560, 124), box(500, 400, 14, 300, { one: [1, 0], look: 'oneway' })],
    [box(640, 236, 294, 22, { r: 10 }), pool(420, 60)]),

    // pipes: in at the bottom, out over the drifting hoop
    sym({ id: 'pipe', theme: 'night', kind: 'pipe', name: { zh: '钻水管', en: 'Down the pipe' },
      p1: { x: 160, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 500, move: { dx: 130, T: 3.4 } }] },
    [plat(160, 560, 120), { t: 'pipe', pts: [[340, 430], [440, 330], [440, 180], [590, 180], [590, 240]], r: 34, speed: 900, out: 420 }],
    [pool(700, 60)]),

    // soap bubbles carry the ball up and burst over the hoop
    sym({ id: 'bubble', theme: 'beach', kind: 'bubble', easy: true, name: { zh: '泡泡电梯', en: 'Bubble lift' },
      p1: { x: 180, y: 600, aim: [15, 84] }, hoops: [{ x: 640, y: 290, move: { dx: 110, T: 3.6 } }] },
    [plat(180, 600, 124), { t: 'bubble', x: 420, y: 520, r: 38, dx: 160, dy: -390, hold: 1.2, regrow: 0.8 }],
    [box(640, 560, 22, 320)]),

    // trapdoors on springs: fall on them hard enough and they open
    sym({ id: 'trapdoor', theme: 'peach', kind: 'trap', name: { zh: '砸开活板门', en: 'Trapdoor' },
      p1: { x: 170, y: 300, aim: [5, 80] }, hoops: [{ x: 640, y: 560 }] },
    [plat(170, 300, 120), box(170, 520, 40, 396), { t: 'bar', x1: 524, y1: 420, x2: 630, y2: 420, r: 9, mat: 'flap', free: { px: 524, py: 420, k: 26, c: 3, max: 78, I: 5200 } }, box(516, 570, 16, 300)],
    [box(640, 706, 248, 20)]),

    // a turnstile over the hoop: the ball itself turns it
    sym({ id: 'turnstile', theme: 'court', kind: 'turnstile', name: { zh: '推转门', en: 'Turnstile' },
      p1: { x: 190, y: 480, aim: [15, 82] }, hoops: [{ x: 640, y: 560 }] },
    [plat(190, 480, 124)],
    [{ t: 'bar', id: 'ts', x1: 520, y1: 330, x2: 760, y2: 330, r: 10, look: 'turn', free: { px: 640, py: 330, c: 0.5, I: 30000 } }, { t: 'bar', x1: 640, y1: 210, x2: 640, y2: 450, r: 10, look: 'turn', free: { px: 640, py: 330, link: 'ts' } }, pool(700, 60)]),

    // a wall of biscuits: make a hole, then shoot through it
    sym({ id: 'cookie', theme: 'peach', kind: 'cookie', name: { zh: '饼干墙', en: 'Cookie wall' }, par: [2, 4],
      p1: { x: 180, y: 540, aim: [10, 82] }, hoops: [{ x: 640, y: 420 }] },
    [plat(180, 540, 124)].concat([1, 2, 3, 4, 5].map(function (k) { return box(470, 150 + k * 78, 34, 74, { mat: 'cookie', r: 10 }); })),
    [box(640, 610, 22, 220)]),

    // bricks: every brick takes two knocks
    sym({ id: 'bricks', theme: 'night', kind: 'brick', name: { zh: '敲砖块', en: 'Brick by brick' }, par: [2, 4],
      p1: { x: 170, y: 280, aim: [5, 80] }, hoops: [{ x: 640, y: 590 }] },
    [plat(170, 280, 120), box(170, 510, 40, 420), box(450, 440, 72, 28, { mat: 'brick', r: 4 }), box(526, 440, 72, 28, { mat: 'brick', r: 4 }), box(602, 440, 72, 28, { mat: 'brick', r: 4 }), box(406, 560, 16, 270)],
    [box(640, 706, 468, 20, { mat: 'jelly', r: 9 })]),

    // gears grip the ball and throw it the way they turn
    sym({ id: 'gears', theme: 'court', kind: 'gear', name: { zh: '大齿轮', en: 'Clockwork' },
      p1: { x: 180, y: 560, aim: [10, 82] }, hoops: [{ x: 640, y: 400 }] },
    [plat(180, 560, 124), { t: 'circle', x: 430, y: 450, r: 74, mat: 'gear', rot: { w: 330 } }],
    [box(640, 600, 22, 240)]),

    // boxing gloves on springs wait for a ball and punch it up
    sym({ id: 'glove', theme: 'lime', kind: 'glove', name: { zh: '上勾拳', en: 'Uppercut' },
      p1: { x: 170, y: 560, aim: [10, 82] }, hoops: [{ x: 640, y: 240 }] },
    [plat(170, 560, 120), box(425, 650, 130, 62, { r: 28, a: 9, mat: 'glove', punch: { dx: 16, dy: -105, T: 1.3, see: 130 } })],
    [box(640, 540, 22, 360)]),

    // a goalie keeps an eye on the ball and slides in front of it
    sym({ id: 'goalie', theme: 'ice', kind: 'goalie', name: { zh: '守门员', en: 'Goalkeeper' },
      p1: { x: 180, y: 540, aim: [15, 84] }, hoops: [{ x: 640, y: 430 }] },
    [plat(180, 540, 124)],
    [box(640, 286, 72, 44, { mat: 'critter', r: 20, look: 'goalie', chase: { dx: 150, speed: 150, see: 480 } }), box(640, 610, 22, 220)]),

    // the gate opens only for a moment: hit the button, then be quick
    sym({ id: 'hurry', theme: 'night', kind: 'timed', name: { zh: '快，门开了', en: 'Quick, it is open' }, par: [2, 4],
      p1: { x: 180, y: 560, aim: [20, 84] }, hoops: [{ x: 640, y: 580 }] },
    [plat(180, 560, 124), { t: 'button', x: 400, y: 210, w: 84, h: 22, opens: 'hg', timed: 2.6 }, box(520, 560, 20, 280)],
    [box(640, 410, 222, 20, { id: 'hg', mat: 'gate', open: { dx: 0, dy: -260 } }), box(640, 706, 220, 18)]),

    // a heavy block slides on a rail over the hoop: hit it out of the way
    sym({ id: 'pushy', theme: 'court', kind: 'push', name: { zh: '推开箱子', en: 'Shove it' }, par: [2, 4],
      p1: { x: 180, y: 460, aim: [5, 80] }, hoops: [{ x: 640, y: 560 }] },
    [plat(180, 460, 124)],
    [box(640, 420, 150, 60, { r: 10, look: 'crate', push: { dx: 230, m: 2, c: 1.2 } }), pool(700, 60)]),

    // blocks on strings: knock them down
    sym({ id: 'hanging', theme: 'peach', kind: 'loose', name: { zh: '打掉积木', en: 'Knock them down' }, par: [2, 4],
      p1: { x: 180, y: 540, aim: [10, 82] }, hoops: [{ x: 640, y: 440 }] },
    [plat(180, 540, 124), box(470, 200, 66, 92, { loose: true, look: 'toy' }), box(490, 340, 66, 92, { loose: true, look: 'toy' }), box(470, 480, 66, 92, { loose: true, look: 'toy' })],
    [box(640, 280, 120, 34, { loose: true, look: 'toy' }), box(640, 620, 22, 200)]),

    // an eagle takes the ball along and drops it on its way
    sym({ id: 'eagle', theme: 'beach', kind: 'carry', name: { zh: '老鹰送球', en: 'Air mail' },
      p1: { x: 170, y: 540, aim: [20, 85] }, hoops: [{ x: 640, y: 560 }] },
    [plat(170, 540, 120), box(500, 540, 20, 360)],
    [{ t: 'carry', x: 640, y: 220, r: 42, look: 'eagle', hold: 0.8, move: { dx: 330, dy: 40, T: 5, eight: true } }, box(640, 706, 260, 18)]),

    // laser beams go on and off
    sym({ id: 'laser', theme: 'night', kind: 'laser', name: { zh: '躲开激光', en: 'Laser show' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 380 }] },
    [plat(180, 560, 124), { t: 'bar', x1: 440, y1: 84, x2: 440, y2: 640, r: 5, mat: 'spike', look: 'laser', blink: { T: 2.4, on: 0.38 } }],
    [{ t: 'bar', x1: 462, y1: 230, x2: 818, y2: 230, r: 5, mat: 'spike', look: 'laser', blink: { T: 2.4, on: 0.32, ph: 0.5 } }, box(640, 590, 22, 260)]),

    // in the violet light time runs slowly
    sym({ id: 'slowmo', theme: 'space', kind: 'slow', name: { zh: '慢动作', en: 'Slow motion' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 440 }] },
    [plat(180, 560, 124)],
    [{ t: 'zone', x: 640, y: 300, w: 420, h: 380, slow: 0.35, look: 'slow' }, { t: 'bar', x1: 530, y1: 290, x2: 750, y2: 290, r: 9, rot: { w: 60 } }, box(640, 620, 22, 200)]),

    // clouds of cotton candy slow the ball down
    sym({ id: 'candy', theme: 'peach', kind: 'candy', name: { zh: '棉花糖', en: 'Cotton candy' },
      p1: { x: 180, y: 580, aim: [15, 84] }, hoops: [{ x: 640, y: 420 }] },
    [plat(180, 580, 124), { t: 'zone', x: 410, y: 330, w: 170, h: 220, drag: 3.2, look: 'candy' }],
    [{ t: 'zone', x: 640, y: 230, w: 210, h: 150, drag: 3.2, look: 'candy' }, box(640, 610, 22, 220)]),

    // geysers shoot out of the pool, one after the other
    sym({ id: 'geyser', theme: 'beach', kind: 'geyser', name: { zh: '喷泉', en: 'Geysers' },
      p1: { x: 170, y: 540, aim: [10, 84] }, hoops: [{ x: 640, y: 200 }] },
    [plat(170, 540, 120), { t: 'zone', x: 480, y: 430, w: 120, h: 480, fy: -4600, look: 'geyser', gust: { T: 2.6, on: 0.5 } }],
    [box(640, 470, 26, 340), pool(1280, 60)]),

    // rocks fall from the sky, one after another
    sym({ id: 'rocks', theme: 'lime', kind: 'rock', name: { zh: '小心落石', en: 'Falling rocks' },
      p1: { x: 170, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 480 }] },
    [plat(170, 560, 120), { t: 'circle', x: 460, y: 360, r: 34, look: 'rock', move: { dy: 420, T: 2.6, ease: 'saw' } }, { t: 'circle', x: 460, y: 360, r: 34, look: 'rock', move: { dy: 420, T: 2.6, ph: 0.5, ease: 'saw' } }],
    [box(640, 640, 22, 160)])
  ]);
})(typeof module !== 'undefined' && module.exports ? require('../levels.js') : window.BHL);
