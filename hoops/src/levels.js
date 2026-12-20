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
  function plat(x, y, w, h, mat) { h = h || 36; return { t: 'box', x: x, y: y + h / 2, w: w, h: h, r: 8, mat: mat }; }

  var LEVELS = [
    // plain warm-up: a hoop in the middle
    sym({ id: 'warm', theme: 'court', kind: 'basic', easy: true, name: { zh: '开场', en: 'Tip-off' },
      p1: { x: 200, y: 560, aim: [25, 80] }, hoops: [{ x: 640, y: 330, board: 0 }] },
    [plat(200, 560, 180)],
    [{ t: 'box', x: 640, y: 560, w: 26, h: 320, r: 6 }]),

    // towers and an L-shaped cup around a low hoop
    sym({ id: 'towers', theme: 'lime', kind: 'tower', easy: true, name: { zh: '双子塔', en: 'Twin towers' },
      p1: { x: 160, y: 300, aim: [5, 70] }, hoops: [{ x: 640, y: 560, board: 0 }] },
    [plat(160, 300, 150), { t: 'box', x: 160, y: 520, w: 70, h: 404, r: 6 }, { t: 'box', x: 520, y: 560, w: 24, h: 220, r: 6 }],
    [{ t: 'box', x: 640, y: 680, w: 264, h: 26, r: 6 }]),

    // jelly floor: bounce a low one in under the roof
    sym({ id: 'wobble', theme: 'peach', kind: 'jelly', easy: true, name: { zh: '果冻弹弹', en: 'Wobble' },
      p1: { x: 190, y: 520, aim: [10, 75] }, hoops: [{ x: 640, y: 500, board: 0 }] },
    [plat(190, 520, 160), plat(420, 650, 240, 30, 'jelly')],
    [{ t: 'box', x: 640, y: 300, w: 240, h: 26, r: 10 }, { t: 'box', x: 640, y: 620, w: 22, h: 200, r: 6 }]),

    // trampolines in front, the hoop up on a pole
    sym({ id: 'boing', theme: 'court', kind: 'pad', easy: true, name: { zh: '蹦蹦床', en: 'Boing!' },
      p1: { x: 200, y: 600, aim: [25, 85] }, hoops: [{ x: 640, y: 250, board: 0 }] },
    [plat(200, 600, 160), plat(420, 670, 150, 22, 'pad')],
    [{ t: 'box', x: 640, y: 560, w: 34, h: 340, r: 8 }]),

    // walls sliding up and down in front of the hoop
    sym({ id: 'lift', theme: 'lime', kind: 'move', easy: true, name: { zh: '升降机', en: 'Elevator' },
      p1: { x: 190, y: 540, aim: [20, 80] }, hoops: [{ x: 640, y: 420, board: 0 }] },
    [plat(190, 540, 160), { t: 'box', x: 460, y: 400, w: 34, h: 220, r: 10, mat: 'jelly', move: { dy: 150, T: 3 } }],
    [{ t: 'box', x: 640, y: 590, w: 26, h: 300, r: 6 }]),

    // a windmill over a low hoop
    sym({ id: 'windmill', theme: 'court', kind: 'spin', name: { zh: '大风车', en: 'Windmill' },
      p1: { x: 190, y: 500, aim: [20, 82] }, hoops: [{ x: 640, y: 570, board: 0 }] },
    [plat(190, 500, 160), { t: 'bar', x1: 540, y1: 520, x2: 572, y2: 640, r: 8 }],
    [{ t: 'bar', x1: 500, y1: 330, x2: 780, y2: 330, r: 11, rot: { w: 75 } }, { t: 'box', x: 640, y: 690, w: 200, h: 20, r: 6 }]),

    // bombs on a crate lid over the hoop
    sym({ id: 'kaboom', theme: 'lime', kind: 'bomb', name: { zh: '轰隆隆', en: 'Ka-boom' },
      p1: { x: 170, y: 250, aim: [5, 75] }, hoops: [{ x: 640, y: 610, board: 0 }] },
    [plat(170, 250, 150), { t: 'box', x: 380, y: 560, w: 30, h: 300, r: 6 }, { t: 'bomb', x: 470, y: 380 }, { t: 'bomb', x: 565, y: 380 }],
    [{ t: 'box', x: 640, y: 420, w: 520, h: 28, mat: 'crate', r: 4 }]),

    // balloons hold a lid over the hoop
    sym({ id: 'float', theme: 'peach', kind: 'balloon', name: { zh: '飘飘气球', en: 'Float away' },
      p1: { x: 180, y: 220, aim: [0, 70] }, hoops: [{ x: 640, y: 620, board: 0 }] },
    [plat(180, 220, 140), { t: 'balloon', x: 580, y: 360, tie: 'lid', color: '#ff7a59' }, plat(390, 560, 260, 26, 'jelly')],
    [{ t: 'box', id: 'lid', x: 640, y: 530, w: 160, h: 26, mat: 'crate', r: 6 }, { t: 'balloon', x: 640, y: 300, tie: 'lid', color: '#ffcf3a' }]),

    // pinball bumpers around the hoop
    sym({ id: 'pinball', theme: 'night', kind: 'bumper', name: { zh: '弹珠台', en: 'Pinball' },
      p1: { x: 200, y: 560, aim: [20, 82] }, hoops: [{ x: 640, y: 300, board: 0 }] },
    [plat(200, 560, 170), { t: 'bumper', x: 470, y: 330 }, { t: 'bumper', x: 540, y: 180, r: 24 }],
    [{ t: 'bumper', x: 640, y: 470, r: 36 }, { t: 'box', x: 640, y: 640, w: 26, h: 160, r: 6 }]),

    // a glass house: break the roof, then sink it
    sym({ id: 'glass', theme: 'ice', kind: 'glass', name: { zh: '玻璃房', en: 'Glasshouse' },
      p1: { x: 190, y: 520, aim: [15, 82] }, hoops: [{ x: 640, y: 560, board: 0 }] },
    [plat(190, 520, 160), { t: 'box', x: 532, y: 560, w: 20, h: 260, r: 4 }, { t: 'box', x: 470, y: 330, w: 18, h: 140, mat: 'glass', r: 3 }],
    [{ t: 'box', x: 640, y: 420, w: 236, h: 18, mat: 'glass', r: 3 }, { t: 'box', x: 640, y: 700, w: 240, h: 20, r: 4 }]),

    // the hoop is boxed in: shoot the side portals
    sym({ id: 'warp', theme: 'night', kind: 'portal', name: { zh: '传送门', en: 'Warp zone' },
      p1: { x: 200, y: 560, aim: [25, 82] }, hoops: [{ x: 640, y: 600, board: 0 }] },
    [plat(200, 560, 170), { t: 'portal', id: 'pa', x: 400, y: 260, to: 'pc', color: '#a070ff' }, { t: 'box', x: 548, y: 520, w: 24, h: 320, r: 6 }],
    [{ t: 'box', x: 640, y: 372, w: 210, h: 24, r: 6 }, { t: 'portal', id: 'pc', x: 640, y: 450, exit: 270, color: '#ffcf3a' }, { t: 'box', x: 640, y: 700, w: 160, h: 20 }]),

    // an updraft lifts the ball to a high hoop
    sym({ id: 'updraft', theme: 'beach', kind: 'wind', name: { zh: '上升气流', en: 'Updraft' },
      p1: { x: 190, y: 560, aim: [25, 85] }, hoops: [{ x: 640, y: 220, board: 0 }] },
    [plat(190, 560, 160), { t: 'box', x: 500, y: 480, w: 26, h: 380, r: 8 }],
    [{ t: 'zone', x: 640, y: 520, w: 254, h: 400, fy: -2700 }, { t: 'box', x: 640, y: 700, w: 254, h: 20 }]),

    // conveyors carry the ball to the drop
    sym({ id: 'belts', theme: 'lime', kind: 'belt', name: { zh: '传送带', en: 'Conveyors' },
      p1: { x: 160, y: 250, aim: [0, 75] }, hoops: [{ x: 640, y: 620, board: 0 }] },
    [plat(160, 250, 140), { t: 'box', x: 420, y: 430, w: 250, h: 26, mat: 'belt', speed: 320, r: 13 }, { t: 'box', x: 300, y: 410, w: 20, h: 60, r: 6 }],
    [{ t: 'box', x: 640, y: 300, w: 120, h: 24, r: 8 }]),

    // the hoop drifts from side to side
    sym({ id: 'drift', theme: 'court', kind: 'hoop', name: { zh: '会跑的篮筐', en: 'Drifter' },
      p1: { x: 190, y: 560, aim: [22, 82] }, hoops: [{ x: 640, y: 330, board: 0, move: { dx: 210, T: 3.4 } }] },
    [plat(190, 560, 160), plat(420, 640, 130, 22, 'jelly')],
    []),

    // a pendulum swings across the hoop
    sym({ id: 'pendulum', theme: 'peach', kind: 'swing', name: { zh: '大摆锤', en: 'Pendulum' },
      p1: { x: 190, y: 540, aim: [20, 82] }, hoops: [{ x: 640, y: 580, board: 0 }] },
    [plat(190, 540, 160), { t: 'box', x: 540, y: 640, w: 20, h: 140, r: 6 }],
    [{ t: 'bar', x1: 640, y1: 80, x2: 640, y2: 420, r: 16, swing: { amp: 55, T: 2.6, px: 640, py: 80 } }, { t: 'circle', x: 640, y: 80, r: 14 }]),

    // magnets bend the ball off its line
    sym({ id: 'magnet', theme: 'court', kind: 'magnet', name: { zh: '吸铁石', en: 'Magnetic' },
      p1: { x: 190, y: 560, aim: [22, 84] }, hoops: [{ x: 640, y: 330, board: 0 }] },
    [plat(190, 560, 160), { t: 'magnet', x: 450, y: 200, r: 22, range: 230, strength: 4200 }, plat(430, 680, 140, 22, 'jelly')],
    [{ t: 'box', x: 640, y: 560, w: 26, h: 320, r: 6 }]),

    // slippery ice ramps down to the hoop
    sym({ id: 'slide', theme: 'ice', kind: 'ice', name: { zh: '溜冰场', en: 'Ice slide' },
      p1: { x: 180, y: 260, aim: [0, 70] }, hoops: [{ x: 640, y: 640, board: 0 }] },
    [plat(180, 260, 150, 30, 'ice'), { t: 'bar', x1: 300, y1: 410, x2: 540, y2: 540, r: 10, mat: 'ice' }],
    [{ t: 'box', x: 640, y: 380, w: 150, h: 24, r: 10, mat: 'ice' }]),

    // honey: misses stick, so make the first one count
    sym({ id: 'honey', theme: 'beach', kind: 'honey', name: { zh: '黏黏蜂蜜', en: 'Sticky honey' },
      p1: { x: 190, y: 560, aim: [25, 85] }, hoops: [{ x: 640, y: 280, board: 0 }] },
    [plat(190, 560, 160), { t: 'circle', x: 450, y: 340, r: 44, mat: 'honey' }, plat(440, 680, 300, 40, 'honey')],
    [{ t: 'box', x: 640, y: 570, w: 40, h: 300, r: 10, mat: 'honey' }]),

    // hit a switch to open the gate over the hoop
    sym({ id: 'switch', theme: 'night', kind: 'gate', name: { zh: '机关门', en: 'Switch' },
      p1: { x: 190, y: 560, aim: [20, 84] }, hoops: [{ x: 640, y: 600, board: 0 }] },
    [plat(190, 560, 160), { t: 'button', x: 420, y: 180, w: 60, h: 24, opens: 'gate' }, { t: 'box', x: 540, y: 540, w: 24, h: 300, r: 6 }],
    [{ t: 'box', id: 'gate', x: 640, y: 400, w: 216, h: 22, r: 6, mat: 'gate', open: { dx: 0, dy: -300 } }, { t: 'box', x: 640, y: 700, w: 180, h: 20 }]),

    // low gravity on the moon: soft floaty arcs
    sym({ id: 'moon', theme: 'space', kind: 'moon', grav: 0.42, vmin: 300, vmax: 960, name: { zh: '月球漫步', en: 'Moonwalk' },
      p1: { x: 180, y: 600, aim: [25, 85] }, hoops: [{ x: 640, y: 230, board: 0 }] },
    [plat(180, 600, 150), { t: 'circle', x: 430, y: 330, r: 50, mat: 'jelly' }],
    [{ t: 'box', x: 640, y: 490, w: 40, h: 480, r: 12 }]),

    // two hoops: either one counts
    sym({ id: 'double', theme: 'court', kind: 'twin', name: { zh: '双篮筐', en: 'Double trouble' },
      p1: { x: 170, y: 600, aim: [25, 85] }, hoops: [{ x: 480, y: 240, board: -1 }, { x: 800, y: 240, board: 1 }] },
    [plat(170, 600, 150), plat(320, 690, 180, 22, 'pad')],
    [{ t: 'box', x: 640, y: 420, w: 30, h: 460, r: 8 }]),

    // jelly ramps and a jelly roof: a bouncy house
    sym({ id: 'bouncy', theme: 'peach', kind: 'jelly', name: { zh: '蹦蹦屋', en: 'Bounce house' },
      p1: { x: 190, y: 250, aim: [0, 70] }, hoops: [{ x: 640, y: 620, board: 0 }] },
    [plat(190, 250, 150), { t: 'bar', x1: 300, y1: 440, x2: 500, y2: 560, r: 12, mat: 'jelly' }, { t: 'box', x: 40, y: 480, w: 30, h: 400, mat: 'jelly', r: 10 }],
    [{ t: 'bar', x1: 560, y1: 360, x2: 720, y2: 360, r: 12, mat: 'jelly', move: { dy: 60, T: 2.2 } }]),

    // a pushing magnet guards the hoop: come in low off the jelly
    sym({ id: 'repel', theme: 'night', kind: 'magnet', name: { zh: '力场', en: 'Force field' },
      p1: { x: 190, y: 520, aim: [10, 84] }, hoops: [{ x: 640, y: 560, board: 0 }] },
    [plat(190, 520, 160), plat(420, 660, 220, 26, 'jelly'), { t: 'magnet', x: 470, y: 230, r: 22, range: 200, strength: 3600 }],
    [{ t: 'magnet', x: 640, y: 380, r: 24, range: 230, strength: -5200 }, { t: 'box', x: 640, y: 690, w: 200, h: 20 }]),

    // a chain of bombs and a crate cage
    sym({ id: 'chain', theme: 'lime', kind: 'bomb', name: { zh: '连环炸', en: 'Chain reaction' },
      p1: { x: 170, y: 260, aim: [0, 70] }, hoops: [{ x: 640, y: 610, board: 0 }] },
    [plat(170, 260, 150), { t: 'bomb', x: 390, y: 330 }, { t: 'bomb', x: 480, y: 400 }, { t: 'box', x: 540, y: 580, w: 26, h: 220, mat: 'crate', r: 4 }, { t: 'box', x: 300, y: 560, w: 26, h: 320, r: 6 }],
    [{ t: 'box', x: 640, y: 460, w: 240, h: 26, mat: 'crate', r: 4 }, { t: 'bomb', x: 640, y: 420 }]),

    // spinners and bumpers: a blender
    sym({ id: 'blender', theme: 'night', kind: 'mix', name: { zh: '搅拌机', en: 'Blender' },
      p1: { x: 180, y: 570, aim: [22, 84] }, hoops: [{ x: 640, y: 330, board: 0 }] },
    [plat(180, 570, 150), { t: 'bar', x1: 380, y1: 330, x2: 560, y2: 330, r: 10, rot: { w: 95 } }],
    [{ t: 'bumper', x: 640, y: 520, r: 34 }, { t: 'bumper', x: 640, y: 140, r: 26 }]),

    // portals into a box with a drifting hoop
    sym({ id: 'wormhole', theme: 'space', kind: 'portal', name: { zh: '虫洞', en: 'Wormhole' },
      p1: { x: 180, y: 560, aim: [22, 84] }, hoops: [{ x: 640, y: 590, board: 0, move: { dx: 130, T: 3 } }] },
    [plat(180, 560, 150), { t: 'portal', id: 'wa', x: 360, y: 230, to: 'wc', color: '#5ec4f2' }, { t: 'box', x: 418, y: 540, w: 24, h: 360, r: 6 }],
    [{ t: 'box', x: 640, y: 372, w: 420, h: 24, r: 8 }, { t: 'portal', id: 'wc', x: 640, y: 440, exit: 270, color: '#ffcf3a', move: { dx: 130, T: 3 } }, { t: 'box', x: 640, y: 700, w: 440, h: 20 }]),

    // storm: side wind, glass and trampolines
    sym({ id: 'storm', theme: 'beach', kind: 'mix', name: { zh: '暴风眼', en: 'Eye of the storm' },
      p1: { x: 180, y: 580, aim: [25, 85] }, hoops: [{ x: 640, y: 500, board: 0 }] },
    [plat(180, 580, 150), { t: 'zone', x: 330, y: 260, w: 460, h: 300, fx: -900 }, plat(440, 690, 160, 22, 'pad'), { t: 'box', x: 560, y: 380, w: 18, h: 120, mat: 'glass', r: 3 }],
    [{ t: 'box', x: 640, y: 320, w: 180, h: 18, mat: 'glass', r: 3 }, { t: 'box', x: 640, y: 620, w: 24, h: 200 }]),

    // moon pinball: bumpers and pads in low gravity
    sym({ id: 'moonball', theme: 'space', kind: 'moon', grav: 0.5, vmin: 320, vmax: 1000, name: { zh: '太空弹珠', en: 'Space pinball' },
      p1: { x: 180, y: 600, aim: [20, 85] }, hoops: [{ x: 640, y: 300, board: 0 }] },
    [plat(180, 600, 150), { t: 'bumper', x: 430, y: 250 }, { t: 'bumper', x: 500, y: 460, r: 24 }, plat(380, 680, 130, 22, 'pad')],
    [{ t: 'bumper', x: 640, y: 120, r: 30 }, { t: 'box', x: 640, y: 560, w: 30, h: 300, r: 8 }]),

    // low gravity, a magnet and portals: slingshot into the warp
    sym({ id: 'orbit', theme: 'space', kind: 'mix', grav: 0.6, vmin: 360, vmax: 1100, name: { zh: '绕轨飞行', en: 'Orbit' },
      p1: { x: 190, y: 580, aim: [22, 86] }, hoops: [{ x: 640, y: 600, board: 0 }] },
    [plat(190, 580, 150), { t: 'portal', id: 'oa', x: 400, y: 200, to: 'oc', color: '#5fe0b6' }, { t: 'magnet', x: 470, y: 400, r: 22, range: 200, strength: 3000 }, { t: 'box', x: 548, y: 540, w: 24, h: 300, r: 6 }],
    [{ t: 'box', x: 640, y: 380, w: 210, h: 24, r: 6 }, { t: 'portal', id: 'oc', x: 640, y: 460, exit: 270, color: '#ffcf3a' }, { t: 'box', x: 640, y: 700, w: 160, h: 20 }]),

    // grand finale: switch, bombs and a spinner
    sym({ id: 'finale', theme: 'night', kind: 'mix', name: { zh: '终极挑战', en: 'Grand finale' },
      p1: { x: 170, y: 560, aim: [18, 84] }, hoops: [{ x: 640, y: 620, board: 0 }] },
    [plat(170, 560, 150), { t: 'bomb', x: 470, y: 250 }, { t: 'box', x: 540, y: 580, w: 24, h: 220, r: 6 }, { t: 'bar', x1: 330, y1: 430, x2: 450, y2: 470, r: 10, mat: 'jelly' }],
    [{ t: 'box', x: 640, y: 460, w: 216, h: 24, mat: 'crate', r: 4 }, { t: 'bar', x1: 560, y1: 330, x2: 720, y2: 330, r: 10, rot: { w: -80 } }])
  ];

  var api = { LEVELS: LEVELS, KINDS: KINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BHL = api;
})(typeof window !== 'undefined' ? window : this);
