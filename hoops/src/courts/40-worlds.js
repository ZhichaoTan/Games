/* Boing Hoops courts: odd worlds. The court itself plays by other rules: it rocks, gravity turns over, the sides lead into each other ... (2026-12-21) */
(function (B) {
  'use strict';
  var sym = B.sym, plat = B.plat;
  function box(x, y, w, h, o) { var p = { t: 'box', x: x, y: y, w: w, h: h, r: 6 }; for (var k in o) p[k] = o[k]; return p; }
  function pool(w, h, o) { var p = { t: 'pool', x: 640, y: 720 - h / 2, w: w, h: h }; for (var k in o) p[k] = o[k]; return p; }

  B.add({ id: 'world', zh: '怪世界', en: 'Odd worlds' }, {
    rocking: { zh: '摇晃的船', en: 'Rocking ship' }, gflip: { zh: '重力翻转', en: 'Gravity flips' }, sway: { zh: '重力乱转', en: 'Which way is down' }, sides: { zh: '左右相通', en: 'Sides joined' },
    endless: { zh: '上下相通', en: 'Floor meets ceiling' }, under: { zh: '水下', en: 'Underwater' }, tide: { zh: '涨潮退潮', en: 'Tides' }, dark: { zh: '停电', en: 'Lights out' },
    hole: { zh: '黑洞', en: 'Black hole' }, planet: { zh: '小行星', en: 'Planets' }, poles: { zh: '磁极对调', en: 'Turning magnets' }, ufo: { zh: '飞碟', en: 'Flying saucer' }
  }, [
    // on a ship at sea: the whole court rocks, and everything rolls
    sym({ id: 'rocking', theme: 'beach', kind: 'rocking', tilt: { amp: 10, T: 5 }, name: { zh: '摇摇晃晃', en: 'Rocking the boat' },
      p1: { x: 190, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 330 }] },
    [plat(190, 560, 124), box(80, 610, 24, 120, { r: 8 })],
    [box(640, 684, 1140, 28, { r: 12, look: 'deck' }), box(640, 540, 24, 260, { r: 10 })]),

    // gravity turns over again and again: two hoops, one for each way down
    sym({ id: 'topsy', theme: 'space', kind: 'gflip', name: { zh: '天地翻转', en: 'Topsy-turvy' },
      p1: { x: 190, y: 560, aim: [-10, 80] }, hoops: [{ x: 640, y: 450 }, { x: 640, y: 270, flip: true }] },
    [plat(190, 560, 124)],
    [{ t: 'zone', x: 640, y: 360, w: 1900, h: 3000, grav: -0.8, look: 'flipall', blink: { T: 4.4, on: 0.45, ph: 0.55 } }, box(640, 360, 240, 20, { r: 9 }), box(640, 90, 420, 20, { r: 9, mat: 'jelly' })]),

    // down is not always down: the arrow shows where gravity pulls
    sym({ id: 'compass', theme: 'space', kind: 'sway', tilt: { amp: 62, T: 7, still: true }, grav: 0.8, name: { zh: '哪边是下面', en: 'Which way is down?' },
      p1: { x: 190, y: 520, aim: [0, 84] }, hoops: [{ x: 640, y: 400 }] },
    [plat(190, 520, 124), box(34, 380, 22, 460, { r: 10, mat: 'jelly' })],
    [box(640, 580, 22, 240, { r: 8 })]),

    // the left edge leads to the right edge: throw away from your hoop to reach it
    sym({ id: 'around', theme: 'night', kind: 'sides', wrap: 'x', name: { zh: '绕到背后', en: 'Round the back' },
      vmin: 640, p1: { x: 420, y: 560, aim: [98, 160] }, hoops: [{ x: 1060, y: 380, for: 0, size: 1.15 }, { x: 220, y: 380, for: 1, size: 1.15 }] },
    [plat(420, 560, 124)],
    [box(640, 400, 26, 660, { r: 10 })]),

    // a ball that falls through the floor comes back from the ceiling
    sym({ id: 'endless', theme: 'lime', kind: 'endless', wrap: 'y', life: 6, name: { zh: '掉下去又掉下来', en: 'Down and down again' },
      p1: { x: 170, y: 520, aim: [15, 84] }, hoops: [{ x: 640, y: 460, size: 0.95 }] },
    [plat(170, 520, 120), box(470, 420, 22, 260, { r: 9 })],
    [box(640, 250, 190, 22, { r: 9, move: { dx: 120, T: 3 } })]),

    // under water: throws slow down soon, and jellyfish drift in the way
    sym({ id: 'under', theme: 'night', kind: 'under', drag: 1.1, grav: 0.4, vmin: 520, vmax: 2100, life: 9, name: { zh: '海底投篮', en: 'Under the sea' },
      p1: { x: 180, y: 560, aim: [5, 82] }, hoops: [{ x: 640, y: 430 }] },
    [plat(180, 560, 124), { t: 'bumper', x: 430, y: 330, r: 30, kick: 520, look: 'jellyfish', move: { dy: 130, T: 5 } }],
    [{ t: 'zone', x: 640, y: 250, w: 150, h: 360, fy: -300, look: 'bubbles', gust: { T: 4, on: 0.5 } }, box(640, 620, 22, 200, { r: 8 })]),

    // the tide comes in and goes out; the hoop is under water half the time
    sym({ id: 'tide', theme: 'beach', kind: 'tide', vmin: 420, vmax: 1200, name: { zh: '涨潮了', en: 'High tide' },
      p1: { x: 170, y: 370, aim: [0, 80] }, hoops: [{ x: 640, y: 500 }] },
    [plat(170, 370, 120), box(170, 560, 40, 340)],
    [{ t: 'pool', x: 640, y: 846, w: 1280, h: 480, sink: 0.4, move: { dy: 120, T: 6 } }, box(640, 620, 22, 200)]),

    // the power is out: only the ball, the hoop and the players give a little light
    sym({ id: 'dark', theme: 'night', kind: 'dark', dark: true, name: { zh: '停电了', en: 'Power cut' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 390, move: { dx: 120, T: 4 } }] },
    [plat(180, 560, 124), box(440, 330, 24, 190, { r: 9 }), box(400, 640, 150, 20, { r: 9, mat: 'jelly' })],
    [box(640, 200, 160, 20, { r: 9 })]),

    // two black holes: bend round them, but not too close
    sym({ id: 'blackhole', theme: 'space', kind: 'hole', name: { zh: '绕开黑洞', en: 'Event horizon' },
      p1: { x: 180, y: 520, aim: [0, 84] }, hoops: [{ x: 640, y: 420 }] },
    [plat(180, 520, 124), { t: 'magnet', x: 430, y: 300, r: 26, range: 230, strength: 3200, hole: 36 }],
    [box(640, 600, 22, 240, { r: 8 })]),

    // hardly any gravity, but planets pull: let one swing the ball round
    sym({ id: 'planets', theme: 'space', kind: 'planet', grav: 0.05, vmin: 280, vmax: 820, life: 9, name: { zh: '小行星', en: 'Little planets' },
      p1: { x: 160, y: 470, aim: [-55, 70] }, hoops: [{ x: 640, y: 262, size: 1.1 }, { x: 640, y: 578, size: 1.1, flip: true }] },
    [plat(160, 470, 110)],
    [{ t: 'magnet', x: 640, y: 420, r: 78, range: 350, strength: 2300, look: 'planet' }]),

    // two magnets pull, then push, then pull
    sym({ id: 'poles', theme: 'court', kind: 'poles', name: { zh: '一吸一推', en: 'Pull, push' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 420 }] },
    [plat(180, 560, 124), { t: 'magnet', x: 480, y: 250, r: 24, range: 260, strength: 4600, gust: { T: 3.6, alt: true } }],
    [box(640, 600, 22, 240, { r: 8 })]),

    // a flying saucer with a beam that lifts everything
    sym({ id: 'ufo', theme: 'night', kind: 'ufo', name: { zh: '飞碟来了', en: 'Beam me up' },
      p1: { x: 180, y: 600, aim: [5, 82] }, hoops: [{ x: 640, y: 280 }] },
    [plat(180, 600, 124)],
    [{ t: 'zone', x: 640, y: 420, w: 160, h: 560, fy: -2700, look: 'beam', move: { dx: 300, T: 6 } }, box(640, 118, 170, 40, { r: 20, look: 'ufo', move: { dx: 300, T: 6 } }), box(640, 560, 22, 320, { r: 8 })])
  ]);
})(typeof module !== 'undefined' && module.exports ? require('../levels.js') : window.BHL);
