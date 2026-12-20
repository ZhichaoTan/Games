/* Boing Hoops levels. tests/levels.test.js plays every one with the real controls (run it after any change).
   World 1280×720, y grows down. Keep the top 64 px free (the score bar sits there).
   A level:
     id, theme (court|lime|peach|night|ice|space|beach), kind (what is new here: a key of KINDS below), easy?: true (versus opens with two of these),
     name: {zh, en}, p1/p2: {x, y, aim:[lowDeg, highDeg], on?: partId}  (x,y = where the player's feet stand;
       angles count from pointing right, up is positive: p1 usually [20,80], p2 mirrored [100,160]),
     hoops: [{x, y, board: -1|0|1 (backboard on the left/right side), move?}],
     parts: [...], grav?: 1, vmin?: 520, vmax?: 1400, life?: 7
   Parts:
     {t:'box', x,y,w,h, a?:deg, r?:corner, mat?:wall|jelly|pad|ice|honey|belt|glass|crate|gate, speed? (belt), boost? (pad), id?}
     {t:'bar', x1,y1,x2,y2, r?, mat?}   {t:'circle', x,y,r, mat?}
     {t:'bumper', x,y,r?, kick?}  {t:'bomb', x,y,r?, blast?}  {t:'balloon', x,y,r?, tie: boxId, color?}
     {t:'portal', id, x,y, to: otherPortalId, exit?: deg, color?}
     {t:'magnet', x,y, r?: solid core (22), range?: 260, strength?: 4200 (pulls; negative pushes)}
     {t:'zone', x,y,w,h, fx?,fy? (wind, px/s²), grav? (factor inside)}
     {t:'button', x,y,w,h,a?, opens: gateId}  (the gate is a box with mat:'gate', open:{dx,dy})
     any part may move: move:{dx,dy,T,ph?,ease?:'lin',loop?}, rot:{w: deg/s, px?,py?, a0?}, swing:{amp:deg, T, px,py}
     a box with id that balloons tie to falls when all its balloons pop.
   Most levels are built from the left half and mirrored (sym), so both players get the same court. */
(function (root) {
  var KINDS = {
    basic: { zh: '热身', en: 'Warm-up' },
    tower: { zh: '高塔', en: 'Towers' },
    jelly: { zh: '果冻墙', en: 'Jelly walls' },
    pad: { zh: '蹦床', en: 'Trampolines' },
    move: { zh: '移动平台', en: 'Moving blocks' },
    spin: { zh: '旋转风车', en: 'Spinners' },
    bomb: { zh: '炸弹', en: 'Bombs' },
    balloon: { zh: '气球', en: 'Balloons' },
    bumper: { zh: '弹珠台', en: 'Bumpers' },
    portal: { zh: '传送门', en: 'Portals' },
    wind: { zh: '大风', en: 'Wind' },
    glass: { zh: '玻璃', en: 'Glass' },
    gate: { zh: '机关门', en: 'Switch gates' },
    belt: { zh: '传送带', en: 'Conveyors' },
    hoop: { zh: '会动的篮筐', en: 'Moving hoop' },
    swing: { zh: '大摆锤', en: 'Pendulums' },
    ice: { zh: '冰面', en: 'Ice' },
    honey: { zh: '蜂蜜', en: 'Honey' },
    moon: { zh: '月球低重力', en: 'Low gravity' },
    twin: { zh: '双篮筐', en: 'Twin hoops' },
    magnet: { zh: '磁铁', en: 'Magnets' },
    mix: { zh: '大杂烩', en: 'Mash-up' }
  };

  // ---- helpers ----
  var X = function (x) { return 1280 - x; };
  // mirror one part to the other side; ids listed in `own` get a "b" suffix (and so do links to them)
  function mir(p, own) {
    var q = JSON.parse(JSON.stringify(p));
    if (q.x != null) q.x = X(q.x);
    if (q.x1 != null) { q.x1 = X(q.x1); q.x2 = X(q.x2); }
    if (q.a) q.a = -q.a;
    if (q.move && q.move.dx) q.move.dx = -q.move.dx;
    if (q.rot) { q.rot.w = -q.rot.w; if (q.rot.px != null) q.rot.px = X(q.rot.px); if (q.rot.a0) q.rot.a0 = -q.rot.a0; }
    if (q.swing) { q.swing.amp = -q.swing.amp; q.swing.px = X(q.swing.px); }
    if (q.fx) q.fx = -q.fx;
    if (q.speed) q.speed = -q.speed;
    if (q.exit != null) q.exit = 180 - q.exit;
    if (q.open && q.open.dx) q.open.dx = -q.open.dx;
    ['id', 'to', 'tie', 'opens'].forEach(function (k) { if (q[k] && own[q[k]]) q[k] += 'b'; });
    return q;
  }
  // a level from its left half (side) plus the middle (mid); p1 is mirrored into p2
  function sym(o, side, mid) {
    var own = {};
    side.forEach(function (p) { if (p.id) own[p.id] = 1; });
    o.parts = side.concat(side.map(function (p) { return mir(p, own); }), mid || []);
    var s = o.p1;
    o.p2 = { x: X(s.x), y: s.y, aim: [180 - s.aim[1], 180 - s.aim[0]] };
    if (s.on) o.p2.on = own[s.on] ? s.on + 'b' : s.on;
    return o;
  }
  // a platform whose top is at y
  function plat(x, y, w, h, mat) { h = h || 24; return { t: 'box', x: x, y: y + h / 2, w: w, h: h, r: 8, mat: mat }; }

  var LEVELS = [
    // plain warm-up: a hoop in the middle
    sym({ id: 'warm', theme: 'court', kind: 'basic', easy: true, name: { zh: '开场', en: 'Tip-off' },
      p1: { x: 200, y: 560, aim: [25, 80] }, hoops: [{ x: 640, y: 330, board: 0 }] },
    [plat(200, 560, 124)],
    [{ t: 'box', x: 640, y: 570, w: 20, h: 300, r: 6 }]),

    // towers and an L-shaped cup around a low hoop
    sym({ id: 'towers', theme: 'lime', kind: 'tower', easy: true, name: { zh: '双子塔', en: 'Twin towers' },
      p1: { x: 160, y: 300, aim: [5, 70] }, hoops: [{ x: 640, y: 560, board: 0 }] },
    [plat(160, 300, 120), { t: 'box', x: 160, y: 514, w: 40, h: 404, r: 6 }, { t: 'box', x: 500, y: 580, w: 20, h: 190, r: 6 }],
    [{ t: 'box', x: 640, y: 684, w: 300, h: 20, r: 6 }]),

    // jelly floor: bounce a low one in under the roof
    sym({ id: 'wobble', theme: 'peach', kind: 'jelly', easy: true, name: { zh: '果冻弹弹', en: 'Wobble' },
      p1: { x: 190, y: 520, aim: [10, 75] }, hoops: [{ x: 640, y: 500, board: 0 }] },
    [plat(190, 520, 124), plat(420, 652, 230, 24, 'jelly')],
    [{ t: 'box', x: 640, y: 290, w: 220, h: 22, r: 10 }, { t: 'box', x: 640, y: 630, w: 20, h: 180, r: 6 }]),

    // trampolines in front, the hoop up on a pole
    sym({ id: 'boing', theme: 'court', kind: 'pad', easy: true, name: { zh: '蹦蹦床', en: 'Boing!' },
      p1: { x: 200, y: 600, aim: [25, 85] }, hoops: [{ x: 640, y: 260, board: 0 }] },
    [plat(200, 600, 124), plat(420, 672, 160, 20, 'pad')],
    [{ t: 'box', x: 640, y: 545, w: 22, h: 350, r: 8 }]),

    // jelly walls sliding up and down in front of the hoop
    sym({ id: 'lift', theme: 'lime', kind: 'move', easy: true, name: { zh: '升降机', en: 'Elevator' },
      p1: { x: 190, y: 540, aim: [20, 80] }, hoops: [{ x: 640, y: 400, board: 0 }] },
    [plat(190, 540, 124), { t: 'box', x: 450, y: 420, w: 22, h: 130, r: 10, mat: 'jelly', move: { dy: 170, T: 3.2 } }],
    [{ t: 'box', x: 640, y: 590, w: 20, h: 260, r: 6 }]),

    // a windmill over a low hoop
    sym({ id: 'windmill', theme: 'court', kind: 'spin', name: { zh: '大风车', en: 'Windmill' },
      p1: { x: 190, y: 500, aim: [20, 82] }, hoops: [{ x: 640, y: 570, board: 0 }] },
    [plat(190, 500, 124), { t: 'bar', x1: 520, y1: 540, x2: 540, y2: 650, r: 7 }],
    [{ t: 'bar', x1: 530, y1: 320, x2: 750, y2: 320, r: 9, rot: { w: 75 } }, { t: 'box', x: 640, y: 694, w: 220, h: 18, r: 6 }]),

    // bombs on a split crate lid over the hoop: squeeze through the slot, or blow it open
    sym({ id: 'kaboom', theme: 'lime', kind: 'bomb', name: { zh: '轰隆隆', en: 'Ka-boom' },
      p1: { x: 170, y: 250, aim: [5, 75] }, hoops: [{ x: 640, y: 610, board: 0 }] },
    [plat(170, 250, 120), { t: 'box', x: 400, y: 590, w: 20, h: 240, r: 6 }, { t: 'box', x: 560, y: 470, w: 90, h: 22, mat: 'crate', r: 4 }, { t: 'bomb', x: 560, y: 434 }],
    []),

    // balloons hold a lid over the hoop
    sym({ id: 'float', theme: 'peach', kind: 'balloon', name: { zh: '飘飘气球', en: 'Float away' },
      p1: { x: 180, y: 220, aim: [0, 70] }, hoops: [{ x: 640, y: 620, board: 0 }] },
    [plat(180, 220, 120), { t: 'balloon', x: 575, y: 380, tie: 'lid', color: '#ff7a59' }, plat(380, 580, 220, 22, 'jelly')],
    [{ t: 'box', id: 'lid', x: 640, y: 520, w: 150, h: 20, mat: 'crate', r: 6 }, { t: 'balloon', x: 640, y: 330, tie: 'lid', color: '#ffcf3a' }]),

    // pinball bumpers around the hoop
    sym({ id: 'pinball', theme: 'night', kind: 'bumper', name: { zh: '弹珠台', en: 'Pinball' },
      p1: { x: 200, y: 560, aim: [20, 82] }, hoops: [{ x: 640, y: 300, board: 0 }] },
    [plat(200, 560, 124), { t: 'bumper', x: 460, y: 330, r: 24 }, { t: 'bumper', x: 530, y: 170, r: 20 }],
    [{ t: 'bumper', x: 640, y: 480, r: 30 }, { t: 'box', x: 640, y: 645, w: 20, h: 150, r: 6 }]),

    // a glass house: break the roof, then sink it
    sym({ id: 'glass', theme: 'ice', kind: 'glass', name: { zh: '玻璃房', en: 'Glasshouse' },
      p1: { x: 190, y: 520, aim: [15, 82] }, hoops: [{ x: 640, y: 570, board: 0 }] },
    [plat(190, 520, 124), { t: 'box', x: 520, y: 580, w: 18, h: 230, r: 4 }, { t: 'box', x: 460, y: 320, w: 16, h: 130, mat: 'glass', r: 3 }],
    [{ t: 'box', x: 640, y: 430, w: 256, h: 16, mat: 'glass', r: 3 }, { t: 'box', x: 640, y: 704, w: 260, h: 18, r: 4 }]),

    // the hoop is boxed in: shoot the side portals
    sym({ id: 'warp', theme: 'night', kind: 'portal', name: { zh: '传送门', en: 'Warp zone' },
      p1: { x: 200, y: 560, aim: [25, 82] }, hoops: [{ x: 640, y: 610, board: 0 }] },
    [plat(200, 560, 124), { t: 'portal', id: 'pa', x: 400, y: 260, r: 40, to: 'pc', color: '#a070ff' }, { t: 'box', x: 530, y: 540, w: 20, h: 300, r: 6 }],
    [{ t: 'box', x: 640, y: 380, w: 240, h: 20, r: 6 }, { t: 'portal', id: 'pc', x: 640, y: 460, exit: 270, color: '#ffcf3a' }, { t: 'box', x: 640, y: 704, w: 180, h: 18 }]),

    // an updraft lifts the ball to a high hoop
    sym({ id: 'updraft', theme: 'beach', kind: 'wind', name: { zh: '上升气流', en: 'Updraft' },
      p1: { x: 190, y: 560, aim: [25, 85] }, hoops: [{ x: 640, y: 230, board: 0 }] },
    [plat(190, 560, 124), { t: 'box', x: 490, y: 500, w: 20, h: 340, r: 8 }],
    [{ t: 'zone', x: 640, y: 520, w: 280, h: 400, fy: -2700 }, { t: 'box', x: 640, y: 704, w: 280, h: 18 }]),

    // conveyors carry the ball to the drop
    sym({ id: 'belts', theme: 'lime', kind: 'belt', name: { zh: '传送带', en: 'Conveyors' },
      p1: { x: 160, y: 250, aim: [0, 75] }, hoops: [{ x: 640, y: 620, board: 0 }] },
    [plat(160, 250, 120), { t: 'box', x: 410, y: 430, w: 240, h: 22, mat: 'belt', speed: 320, r: 11 }, { t: 'box', x: 296, y: 410, w: 16, h: 60, r: 6 }],
    [{ t: 'box', x: 640, y: 300, w: 110, h: 20, r: 8 }]),

    // the hoop drifts from side to side
    sym({ id: 'drift', theme: 'court', kind: 'hoop', name: { zh: '会跑的篮筐', en: 'Drifter' },
      p1: { x: 190, y: 560, aim: [22, 82] }, hoops: [{ x: 640, y: 330, board: 0, move: { dx: 200, T: 3.6 } }] },
    [plat(190, 560, 124), plat(420, 644, 130, 20, 'jelly')],
    []),

    // a pendulum swings across the hoop
    sym({ id: 'pendulum', theme: 'peach', kind: 'swing', name: { zh: '大摆锤', en: 'Pendulum' },
      p1: { x: 190, y: 540, aim: [20, 82] }, hoops: [{ x: 640, y: 590, board: 0 }] },
    [plat(190, 540, 124), { t: 'box', x: 530, y: 650, w: 18, h: 120, r: 6 }],
    [{ t: 'bar', x1: 640, y1: 80, x2: 640, y2: 400, r: 13, swing: { amp: 55, T: 2.6, px: 640, py: 80 } }, { t: 'circle', x: 640, y: 80, r: 12 }]),

    // magnets bend the ball off its line
    sym({ id: 'magnet', theme: 'court', kind: 'magnet', name: { zh: '吸铁石', en: 'Magnetic' },
      p1: { x: 190, y: 560, aim: [22, 84] }, hoops: [{ x: 640, y: 330, board: 0 }] },
    [plat(190, 560, 124), { t: 'magnet', x: 450, y: 200, r: 20, range: 230, strength: 4200 }, plat(430, 682, 140, 20, 'jelly')],
    [{ t: 'box', x: 640, y: 570, w: 20, h: 300, r: 6 }]),

    // slippery ice ramps down to the hoop
    sym({ id: 'slide', theme: 'ice', kind: 'ice', name: { zh: '溜冰场', en: 'Ice slide' },
      p1: { x: 180, y: 260, aim: [-5, 85] }, hoops: [{ x: 640, y: 640, board: 0 }] },
    [plat(180, 260, 120, 24, 'ice'), { t: 'bar', x1: 300, y1: 410, x2: 440, y2: 480, r: 8, mat: 'ice' }],
    [{ t: 'box', x: 640, y: 380, w: 130, h: 20, r: 10, mat: 'ice' }]),

    // honey: misses stick, so make the first one count
    sym({ id: 'honey', theme: 'beach', kind: 'honey', name: { zh: '黏黏蜂蜜', en: 'Sticky honey' },
      p1: { x: 190, y: 560, aim: [25, 85] }, hoops: [{ x: 640, y: 290, board: 0 }] },
    [plat(190, 560, 124), { t: 'circle', x: 450, y: 340, r: 36, mat: 'honey' }, plat(440, 684, 280, 30, 'honey')],
    [{ t: 'box', x: 640, y: 575, w: 28, h: 280, r: 10, mat: 'honey' }]),

    // hit a switch to open the gate over the hoop
    sym({ id: 'switch', theme: 'night', kind: 'gate', name: { zh: '机关门', en: 'Switch' },
      p1: { x: 190, y: 560, aim: [20, 84] }, hoops: [{ x: 640, y: 610, board: 0 }] },
    [plat(190, 560, 124), { t: 'button', x: 410, y: 200, w: 70, h: 22, opens: 'gate' }, { t: 'box', x: 520, y: 560, w: 20, h: 260, r: 6 }],
    [{ t: 'box', id: 'gate', x: 640, y: 420, w: 220, h: 20, r: 6, mat: 'gate', open: { dx: 0, dy: -300 } }, { t: 'box', x: 640, y: 704, w: 200, h: 18 }]),

    // low gravity on the moon: soft floaty arcs
    sym({ id: 'moon', theme: 'space', kind: 'moon', grav: 0.42, vmin: 300, vmax: 960, name: { zh: '月球漫步', en: 'Moonwalk' },
      p1: { x: 180, y: 600, aim: [25, 85] }, hoops: [{ x: 640, y: 250, board: 0 }] },
    [plat(180, 600, 120), { t: 'circle', x: 430, y: 360, r: 38, mat: 'jelly' }],
    [{ t: 'box', x: 640, y: 500, w: 26, h: 420, r: 12 }]),

    // two hoops: either one counts
    sym({ id: 'double', theme: 'court', kind: 'twin', name: { zh: '双篮筐', en: 'Double trouble' },
      p1: { x: 170, y: 600, aim: [25, 85] }, hoops: [{ x: 470, y: 280, board: -1, size: 1.1 }, { x: 810, y: 280, board: 1, size: 1.1 }] },
    [plat(170, 600, 120), plat(320, 692, 170, 20, 'pad')],
    [{ t: 'box', x: 640, y: 440, w: 22, h: 440, r: 8 }]),

    // jelly ramps and a jelly roof: a bouncy house
    sym({ id: 'bouncy', theme: 'peach', kind: 'jelly', name: { zh: '蹦蹦屋', en: 'Bounce house' },
      p1: { x: 190, y: 250, aim: [0, 70] }, hoops: [{ x: 640, y: 620, board: 0 }] },
    [plat(190, 250, 120), { t: 'bar', x1: 300, y1: 440, x2: 490, y2: 555, r: 10, mat: 'jelly' }, { t: 'box', x: 34, y: 480, w: 22, h: 400, mat: 'jelly', r: 10 }],
    [{ t: 'bar', x1: 570, y1: 360, x2: 710, y2: 360, r: 10, mat: 'jelly', move: { dy: 60, T: 2.2 } }]),

    // a pushing magnet guards the hoop: come in low off the jelly
    sym({ id: 'repel', theme: 'night', kind: 'magnet', name: { zh: '力场', en: 'Force field' },
      p1: { x: 190, y: 520, aim: [10, 84] }, hoops: [{ x: 640, y: 570, board: 0 }] },
    [plat(190, 520, 124), plat(420, 662, 220, 22, 'jelly'), { t: 'magnet', x: 470, y: 230, r: 20, range: 200, strength: 3600 }],
    [{ t: 'magnet', x: 640, y: 380, r: 22, range: 220, strength: -5000 }, { t: 'box', x: 640, y: 694, w: 220, h: 18 }]),

    // a chain of bombs and a crate cage
    sym({ id: 'chain', theme: 'lime', kind: 'bomb', name: { zh: '连环炸', en: 'Chain reaction' },
      p1: { x: 170, y: 260, aim: [0, 70] }, hoops: [{ x: 640, y: 620, board: 0 }] },
    [plat(170, 260, 120), { t: 'bomb', x: 390, y: 330 }, { t: 'bomb', x: 480, y: 400 }, { t: 'box', x: 530, y: 590, w: 20, h: 200, mat: 'crate', r: 4 }, { t: 'box', x: 300, y: 560, w: 20, h: 320, r: 6 }],
    [{ t: 'box', x: 640, y: 470, w: 240, h: 22, mat: 'crate', r: 4 }, { t: 'bomb', x: 640, y: 434 }]),

    // spinners and bumpers: a blender
    sym({ id: 'blender', theme: 'night', kind: 'mix', name: { zh: '搅拌机', en: 'Blender' },
      p1: { x: 180, y: 570, aim: [22, 84] }, hoops: [{ x: 640, y: 330, board: 0 }] },
    [plat(180, 570, 120), { t: 'bar', x1: 390, y1: 330, x2: 550, y2: 330, r: 8, rot: { w: 95 } }],
    [{ t: 'bumper', x: 640, y: 520, r: 30 }, { t: 'bumper', x: 640, y: 140, r: 22 }]),

    // portals into a box with a drifting hoop
    sym({ id: 'wormhole', theme: 'space', kind: 'portal', name: { zh: '虫洞', en: 'Wormhole' },
      p1: { x: 180, y: 560, aim: [22, 84] }, hoops: [{ x: 640, y: 600, board: 0, move: { dx: 120, T: 3 } }] },
    [plat(180, 560, 120), { t: 'portal', id: 'wa', x: 360, y: 230, r: 40, to: 'wc', color: '#5ec4f2' }, { t: 'box', x: 410, y: 540, w: 20, h: 340, r: 6 }],
    [{ t: 'box', x: 640, y: 380, w: 440, h: 20, r: 8 }, { t: 'portal', id: 'wc', x: 640, y: 450, exit: 270, color: '#ffcf3a', move: { dx: 120, T: 3 } }, { t: 'box', x: 640, y: 704, w: 460, h: 18 }]),

    // storm: side wind, glass and trampolines
    sym({ id: 'storm', theme: 'beach', kind: 'mix', name: { zh: '暴风眼', en: 'Eye of the storm' },
      p1: { x: 180, y: 580, aim: [25, 85] }, hoops: [{ x: 640, y: 500, board: 0 }] },
    [plat(180, 580, 120), { t: 'zone', x: 330, y: 260, w: 420, h: 280, fx: -600 }, plat(440, 692, 170, 20, 'pad'), { t: 'box', x: 545, y: 380, w: 16, h: 110, mat: 'glass', r: 3 }],
    [{ t: 'box', x: 640, y: 320, w: 160, h: 16, mat: 'glass', r: 3 }, { t: 'box', x: 640, y: 630, w: 20, h: 180 }]),

    // moon pinball: bumpers and pads in low gravity
    sym({ id: 'moonball', theme: 'space', kind: 'moon', grav: 0.5, vmin: 320, vmax: 1000, name: { zh: '太空弹珠', en: 'Space pinball' },
      p1: { x: 180, y: 600, aim: [25, 80] }, hoops: [{ x: 640, y: 330, board: 0 }] },
    [plat(180, 600, 120), { t: 'bumper', x: 430, y: 250, r: 24 }, { t: 'bumper', x: 500, y: 460, r: 20 }, plat(380, 682, 130, 20, 'pad')],
    [{ t: 'bumper', x: 640, y: 120, r: 26 }, { t: 'box', x: 640, y: 560, w: 22, h: 280, r: 8 }]),

    // low gravity, a magnet and portals: slingshot into the warp
    sym({ id: 'orbit', theme: 'space', kind: 'mix', grav: 0.6, vmin: 360, vmax: 1100, name: { zh: '绕轨飞行', en: 'Orbit' },
      p1: { x: 190, y: 580, aim: [22, 86] }, hoops: [{ x: 640, y: 610, board: 0 }] },
    [plat(190, 580, 120), { t: 'portal', id: 'oa', x: 400, y: 200, r: 40, to: 'oc', color: '#5fe0b6' }, { t: 'magnet', x: 470, y: 400, r: 20, range: 200, strength: 3000 }, { t: 'box', x: 530, y: 550, w: 20, h: 280, r: 6 }],
    [{ t: 'box', x: 640, y: 380, w: 240, h: 20, r: 6 }, { t: 'portal', id: 'oc', x: 640, y: 460, exit: 270, color: '#ffcf3a' }, { t: 'box', x: 640, y: 704, w: 180, h: 18 }]),

    // grand finale: bombs, a crate and a spinner
    sym({ id: 'finale', theme: 'night', kind: 'mix', name: { zh: '终极挑战', en: 'Grand finale' },
      p1: { x: 170, y: 560, aim: [18, 84] }, hoops: [{ x: 640, y: 620, board: 0 }] },
    [plat(170, 560, 120), { t: 'bomb', x: 470, y: 250 }, { t: 'box', x: 530, y: 590, w: 20, h: 200, r: 6 }, { t: 'bar', x1: 330, y1: 430, x2: 450, y2: 470, r: 9, mat: 'jelly' }],
    [{ t: 'box', x: 640, y: 470, w: 220, h: 22, mat: 'crate', r: 4 }, { t: 'bar', x1: 570, y1: 330, x2: 710, y2: 330, r: 9, rot: { w: -80 } }])
  ];

  var api = { LEVELS: LEVELS, KINDS: KINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BHL = api;
})(typeof window !== 'undefined' ? window : this);
