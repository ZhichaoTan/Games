/* Boing Hoops courts: new ways to win. rule.k says what counts (World.gain in ../physics.js, the app's 23-rules.js keeps the score):
   both: a ball in each hoop · lamps: light them all, then the hoop opens · paint: own n pads at once · boss: whoever hits it more · pop: burst the other's balloons
   big: push the big ball off on the other side · potato: it blows up after T seconds, on whose side? · king: hold the hoop for T seconds · dodge: hit the other n times
   stars: catch n of them. par: how many throws alone still earn three and two stars (2026-12-21). */
(function (B) {
  'use strict';
  var sym = B.sym, plat = B.plat;
  function box(x, y, w, h, o) { var p = { t: 'box', x: x, y: y, w: w, h: h, r: 6 }; for (var k in o) p[k] = o[k]; return p; }
  function pool(w, h) { return { t: 'pool', x: 640, y: 720 - h / 2, w: w, h: h }; }

  B.add({ id: 'win', zh: '新赢法', en: 'New ways to win' }, {
    both: { zh: '两个都要进', en: 'Both hoops' }, lamps: { zh: '点灯开门', en: 'Light the lamps' }, paint: { zh: '抢地盘', en: 'Paint the pads' }, boss: { zh: '打怪兽', en: 'Beat the monster' },
    pop: { zh: '戳气球', en: 'Pop their balloons' }, big: { zh: '推大球', en: 'Push the big ball' }, potato: { zh: '烫手山芋', en: 'Hot potato' }, king: { zh: '占篮筐', en: 'King of the hoop' },
    dodge: { zh: '躲避球', en: 'Dodgeball' }, stars: { zh: '捡星星', en: 'Catch the stars' }
  }, [
    // a ball in each of the two hoops
    sym({ id: 'both', theme: 'court', kind: 'both', rule: { k: 'both' }, par: [2, 4], name: { zh: '两个都要', en: 'One in each' },
      p1: { x: 180, y: 600, aim: [20, 86] }, hoops: [{ x: 450, y: 340 }, { x: 830, y: 340 }] },
    [plat(180, 600, 124)],
    [box(640, 560, 24, 320, { r: 9 })]),

    // hit every lamp, and the lid of the hoop opens
    sym({ id: 'lamps', theme: 'night', kind: 'lamps', rule: { k: 'lamps' }, par: [4, 6], name: { zh: '点灯开门', en: 'Lights on' },
      p1: { x: 180, y: 560, aim: [15, 86] }, hoops: [{ x: 640, y: 470, lock: true }] },
    [plat(180, 560, 124), { t: 'lamp', x: 440, y: 270, r: 26 }],
    [{ t: 'lamp', x: 640, y: 190, r: 26 }, box(640, 610, 22, 220, { r: 8 })]),

    // whoever hits a pad paints it; own four of the five at once
    sym({ id: 'paint', theme: 'peach', kind: 'paint', rule: { k: 'paint', n: 4 }, par: [4, 6], name: { zh: '抢地盘', en: 'Paint job' },
      p1: { x: 150, y: 470, aim: [0, 84] }, hoops: [] },
    [plat(150, 470, 116), box(350, 640, 130, 30, { r: 12, mat: 'paint' }), box(495, 560, 118, 30, { r: 12, mat: 'paint' })],
    [box(640, 640, 130, 30, { r: 12, mat: 'paint' })]),

    // a monster flies about: hit it more often than the other player
    sym({ id: 'boss', theme: 'night', kind: 'boss', rule: { k: 'boss' }, par: [6, 9], name: { zh: '打怪兽', en: 'Monster hunt' },
      p1: { x: 170, y: 570, aim: [10, 84] }, hoops: [] },
    [plat(170, 570, 120)],
    [{ t: 'boss', x: 640, y: 330, r: 58, hp: 5, move: { dx: 210, dy: 90, T: 7, eight: true } }, plat(640, 664, 300, 22, 'jelly')]),

    // burst the balloons over the other player's head
    sym({ id: 'popwar', theme: 'beach', kind: 'pop', rule: { k: 'pop' }, par: [4, 6], vmin: 680, vmax: 1580, name: { zh: '戳气球', en: 'Balloon war' },
      p1: { x: 170, y: 590, aim: [15, 84] }, hoops: [] },
    [plat(170, 590, 120), { t: 'balloon', x: 92, y: 250, r: 42, of: 0, move: { dy: 22, T: 2.7 } }, { t: 'balloon', x: 190, y: 335, r: 42, of: 0, move: { dy: 22, T: 3.1 } }, { t: 'balloon', x: 290, y: 230, r: 42, of: 0, move: { dy: 22, T: 3.5 } }],
    [box(640, 580, 26, 280, { r: 10 })]),

    // push the big ball off the table, on the other player's side
    sym({ id: 'bigball', theme: 'lime', kind: 'big', rule: { k: 'big', x: 330 }, par: [5, 8], big: { x: 640, y: 440, r: 66, m: 4.5, be: 0.7 }, name: { zh: '推大球', en: 'Big push' },
      p1: { x: 170, y: 520, aim: [0, 80] }, hoops: [] },
    [plat(170, 520, 120)],
    [box(640, 560, 640, 28, { r: 12 })]),

    // it ticks: when the time is up it blows up, and whoever has it on their side loses
    sym({ id: 'potato', theme: 'court', kind: 'potato', rule: { k: 'potato', T: 15 }, par: [5, 9], big: { x: 640, y: 480, r: 54, m: 3, be: 0.8, look: 'fuse' }, name: { zh: '烫手山芋', en: 'Hot potato' },
      p1: { x: 150, y: 420, aim: [-10, 80] }, hoops: [] },
    [plat(150, 420, 116), box(210, 560, 20, 130, { r: 9 })],
    [box(640, 640, 900, 28, { r: 12 }), { t: 'bumper', x: 640, y: 250, r: 26 }]),

    // the last one to score holds the hoop; hold it long enough
    sym({ id: 'king', theme: 'peach', kind: 'king', rule: { k: 'king', T: 12 }, par: [3, 5], name: { zh: '占篮筐', en: 'King of the hoop' },
      p1: { x: 180, y: 560, aim: [15, 84] }, hoops: [{ x: 640, y: 350, move: { dx: 90, T: 5 } }] },
    [plat(180, 560, 124), plat(430, 670, 140, 20, 'jelly')],
    [box(640, 610, 22, 220, { r: 8 })]),

    // hit the other player three times; both ride a lift
    sym({ id: 'dodge', theme: 'lime', kind: 'dodge', rule: { k: 'dodge', n: 3 }, par: [4, 7], name: { zh: '躲避球', en: 'Dodgeball' },
      p1: { x: 170, y: 440, aim: [-5, 70], on: 'dl' }, hoops: [] },
    [box(170, 452, 120, 24, { id: 'dl', r: 8, move: { dy: 130, T: 3.8 } }), box(430, 560, 26, 200, { r: 10 })],
    [box(640, 250, 26, 180, { r: 10 })]),

    // stars drift by: catch three of the five with your ball
    sym({ id: 'stars', theme: 'space', kind: 'stars', rule: { k: 'stars', n: 3 }, par: [2, 4], grav: 0.7, vmin: 420, vmax: 1200, name: { zh: '捡星星', en: 'Star catch' },
      p1: { x: 170, y: 580, aim: [15, 84] }, hoops: [] },
    [plat(170, 580, 120), { t: 'star', x: 420, y: 330, r: 26, move: { dy: 80, T: 4 } }, { t: 'star', x: 540, y: 200, r: 26, move: { dx: 50, T: 3.4 } }],
    [{ t: 'star', x: 640, y: 420, r: 26, move: { dy: 70, T: 3 } }, box(640, 620, 22, 200, { r: 8 })])
  ]);
})(typeof module !== 'undefined' && module.exports ? require('../levels.js') : window.BHL);
