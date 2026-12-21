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
    mix: { zh: '大杂烩', en: 'Mash-up' },
    // added 2026-12-21
    pool: { zh: '水池', en: 'Water' },
    spike: { zh: '尖刺', en: 'Spikes' },
    blink: { zh: '闪烁砖', en: 'Blink blocks' },
    shutter: { zh: '开合门', en: 'Shutters' },
    cannon: { zh: '炮台', en: 'Cannons' },
    flipper: { zh: '弹板', en: 'Flippers' },
    gust: { zh: '阵风', en: 'Gusts' },
    flip: { zh: '倒挂篮筐', en: 'Upside-down hoop' },
    ferris: { zh: '摩天轮', en: 'Ferris wheel' },
    hop: { zh: '闪现篮筐', en: 'Teleport hoop' },
    pulse: { zh: '呼吸篮筐', en: 'Breathing hoop' },
    ride: { zh: '脚下会动', en: 'On the move' }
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
    if (q.swing) { q.swing.amp = -q.swing.amp; if (q.swing.px != null) q.swing.px = X(q.swing.px); }
    if (q.t === 'cannon' || q.t === 'ring') q.a0 = 180 - (q.a0 == null ? (q.t === 'ring' ? 0 : 90) : q.a0);
    if (q.fx) q.fx = -q.fx;
    if (q.speed && q.mat === 'belt') q.speed = -q.speed; // a belt runs the other way; a cannon fires as hard
    if (q.pts) q.pts = q.pts.map(function (v) { return [X(v[0]), v[1]]; });
    if (q.free) { q.free.px = X(q.free.px); if (q.free.link && own[q.free.link]) q.free.link += 'b'; }
    if (q.one) q.one[0] = -q.one[0];
    if (q.t === 'bubble' && q.dx) q.dx = -q.dx;
    if (q.of != null) q.of = 1 - q.of;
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

    // towers: throw down at a hoop on a pole; a miss splashes into the pool (2026-12-21: was a cup that caught misses)
    sym({ id: 'towers', theme: 'lime', kind: 'tower', easy: true, name: { zh: '双子塔', en: 'Twin towers' },
      p1: { x: 160, y: 300, aim: [5, 70] }, hoops: [{ x: 640, y: 470, board: 0, size: 0.9 }] },
    [plat(160, 300, 120), { t: 'box', x: 160, y: 514, w: 40, h: 404, r: 6 }],
    [{ t: 'box', x: 640, y: 640, w: 22, h: 160, r: 6 }, { t: 'pool', x: 640, y: 680, w: 760, h: 80 }]),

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

    // a four-armed windmill over a low hoop; a miss splashes into the pool (2026-12-21: was a cup)
    sym({ id: 'windmill', theme: 'court', kind: 'spin', name: { zh: '大风车', en: 'Windmill' },
      p1: { x: 190, y: 480, aim: [15, 82] }, hoops: [{ x: 640, y: 570, board: 0 }] },
    [plat(190, 480, 124)],
    [{ t: 'bar', x1: 530, y1: 340, x2: 750, y2: 340, r: 9, rot: { w: 70 } }, { t: 'bar', x1: 640, y1: 230, x2: 640, y2: 450, r: 9, rot: { w: 70 } },
      { t: 'box', x: 640, y: 680, w: 22, h: 80, r: 6 }, { t: 'pool', x: 640, y: 685, w: 700, h: 70 }]),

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

    // conveyors carry the ball to the drop; the hoop drifts below, over the pool (2026-12-21: the hoop stood still)
    sym({ id: 'belts', theme: 'lime', kind: 'belt', name: { zh: '传送带', en: 'Conveyors' },
      p1: { x: 160, y: 250, aim: [0, 75] }, hoops: [{ x: 640, y: 600, board: 0, move: { dx: 220, T: 2.6 } }] },
    [plat(160, 250, 120), { t: 'box', x: 410, y: 430, w: 240, h: 22, mat: 'belt', speed: 320, r: 11 }, { t: 'box', x: 296, y: 410, w: 16, h: 60, r: 6 }],
    [{ t: 'box', x: 640, y: 300, w: 110, h: 20, r: 8 }, { t: 'pool', x: 640, y: 685, w: 760, h: 70 }]),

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

    // an ice rink: a slab of ice slides over the hoop; a miss skids away across the frozen lake (2026-12-21: ice ramps led into the hoop)
    sym({ id: 'slide', theme: 'ice', kind: 'ice', name: { zh: '溜冰场', en: 'Ice slide' },
      p1: { x: 180, y: 260, aim: [-5, 85] }, hoops: [{ x: 640, y: 470, board: 0 }] },
    [plat(180, 260, 120, 24, 'ice'), { t: 'box', x: 180, y: 480, w: 40, h: 420, r: 6 }],
    [{ t: 'box', x: 640, y: 290, w: 200, h: 22, r: 10, mat: 'ice', move: { dx: 210, T: 3.2 } }, { t: 'box', x: 640, y: 610, w: 22, h: 140, r: 6 }, { t: 'box', x: 640, y: 692, w: 800, h: 24, r: 10, mat: 'ice' }]),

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

    // jelly ramps and a bobbing jelly roof over a hoop in a pool: a bouncy house (2026-12-21: the hoop sat in a pit that caught misses)
    sym({ id: 'bouncy', theme: 'peach', kind: 'jelly', name: { zh: '蹦蹦屋', en: 'Bounce house' },
      p1: { x: 165, y: 250, aim: [0, 70] }, hoops: [{ x: 640, y: 540, board: 0 }] },
    [plat(165, 250, 120), plat(420, 470, 120, 20, 'jelly'), { t: 'box', x: 34, y: 480, w: 22, h: 400, mat: 'jelly', r: 10 }],
    [{ t: 'bar', x1: 570, y1: 360, x2: 710, y2: 360, r: 10, mat: 'jelly', move: { dy: 60, T: 2.2 } }, { t: 'box', x: 640, y: 675, w: 22, h: 90, r: 6 }, { t: 'pool', x: 640, y: 685, w: 760, h: 70 }]),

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
    [{ t: 'box', x: 640, y: 470, w: 220, h: 22, mat: 'crate', r: 4 }, { t: 'bar', x1: 570, y1: 330, x2: 710, y2: 330, r: 9, rot: { w: -80 } }]),

    // ---- added 2026-12-21: twelve new gadgets, then two mash-ups ----
    // water: the hoop stands in a pool; a jelly float gives a second chance, the water swallows the rest
    sym({ id: 'splash', added: '2026-12-21', theme: 'beach', kind: 'pool', sec: 'new', name: { zh: '泳池派对', en: 'Pool party' },
      p1: { x: 190, y: 560, aim: [22, 84] }, hoops: [{ x: 640, y: 320, board: 0 }] },
    [plat(190, 560, 124), plat(430, 606, 110, 20, 'jelly')],
    [{ t: 'box', x: 640, y: 560, w: 22, h: 320, r: 8 }, { t: 'pool', x: 640, y: 670, w: 760, h: 100 }]),

    // spikes: a spiky pit around a low hoop pops any ball that is not clean
    sym({ id: 'spikes', added: '2026-12-21', theme: 'night', kind: 'spike', name: { zh: '尖刺陷阱', en: 'Spike trap' },
      p1: { x: 170, y: 270, aim: [0, 72] }, hoops: [{ x: 640, y: 560, board: 0 }] },
    [plat(170, 270, 120), { t: 'box', x: 170, y: 490, w: 40, h: 420, r: 6 }, { t: 'box', x: 530, y: 595, w: 28, h: 250, r: 6, mat: 'spike' }, { t: 'circle', x: 410, y: 330, r: 30, mat: 'spike', move: { dy: 110, T: 2.4 } }],
    [{ t: 'box', x: 640, y: 702, w: 220, h: 26, r: 6 }]),

    // blink blocks: a wall between you and the hoop is there half the time
    sym({ id: 'blinky', added: '2026-12-21', theme: 'night', kind: 'blink', name: { zh: '忽隐忽现', en: 'Now you see it' },
      p1: { x: 190, y: 560, aim: [22, 84] }, hoops: [{ x: 640, y: 330, board: 0 }] },
    [plat(190, 560, 124), { t: 'box', x: 470, y: 330, w: 24, h: 270, r: 8, blink: { T: 3, on: 0.5 } }],
    [{ t: 'box', x: 640, y: 570, w: 20, h: 300, r: 6 }, { t: 'box', x: 640, y: 160, w: 200, h: 22, r: 8, blink: { T: 3, on: 0.5, ph: 0.5 } }]),

    // shutters: two doors over the hoop slide open and shut; time the throw for the gap
    sym({ id: 'shutter', added: '2026-12-21', theme: 'ice', kind: 'shutter', name: { zh: '一开一合', en: 'Open, shut' },
      p1: { x: 170, y: 260, aim: [0, 72] }, hoops: [{ x: 640, y: 590, board: 0 }] },
    [plat(170, 260, 120), { t: 'box', x: 170, y: 480, w: 40, h: 440, r: 6 }, { t: 'box', x: 580, y: 430, w: 120, h: 22, r: 8, mat: 'gate', move: { dx: -105, T: 2.6, ease: 'dwell' } }],
    [{ t: 'box', x: 640, y: 680, w: 22, h: 80, r: 6 }, { t: 'pool', x: 640, y: 685, w: 760, h: 70 }]),

    // cannons: shoot into your cannon; it turns, waits a moment and fires
    sym({ id: 'cannon', added: '2026-12-21', theme: 'court', kind: 'cannon', name: { zh: '大炮发射', en: 'Cannonball' },
      p1: { x: 180, y: 590, aim: [22, 84] }, hoops: [{ x: 640, y: 200, board: 0 }] },
    [plat(180, 590, 120), { t: 'cannon', x: 430, y: 540, r: 34, a0: 62, swing: { amp: 26, T: 3 }, hold: 0.35, speed: 1050 }, { t: 'box', x: 430, y: 620, w: 70, h: 160, r: 8 }],
    [{ t: 'box', x: 640, y: 520, w: 26, h: 400, r: 10 }]),

    // flippers: a ball that lands on your flipper is flicked up at the hoop
    sym({ id: 'flipper', added: '2026-12-21', theme: 'night', kind: 'flipper', name: { zh: '弹板机', en: 'Flip it' },
      p1: { x: 180, y: 560, aim: [22, 84] }, hoops: [{ x: 640, y: 250, board: 0 }] },
    [plat(180, 560, 120), { t: 'bar', x1: 380, y1: 620, x2: 540, y2: 650, r: 10, mat: 'flip', swing: { amp: -38, T: 2.4, px: 380, py: 620, ease: 'flick' } }, { t: 'bumper', x: 470, y: 330, r: 22 }],
    [{ t: 'box', x: 640, y: 420, w: 20, h: 220, r: 6 }, { t: 'pool', x: 640, y: 700, w: 360, h: 40 }]),

    // gusts: the wind over the hoop blows one way, then the other
    sym({ id: 'gusty', added: '2026-12-21', theme: 'beach', kind: 'gust', name: { zh: '一阵阵风', en: 'Gusty day' },
      p1: { x: 190, y: 560, aim: [22, 85] }, hoops: [{ x: 640, y: 300, board: 0 }] },
    [plat(190, 560, 124)],
    [{ t: 'zone', x: 640, y: 290, w: 380, h: 360, fx: 1500, gust: { T: 4, alt: true } }, { t: 'box', x: 640, y: 560, w: 22, h: 320, r: 8 }]),

    // upside down: in the purple light the ball falls up; the hoop hangs from the ceiling and counts from below
    sym({ id: 'upside', added: '2026-12-21', theme: 'space', kind: 'flip', name: { zh: '倒着投', en: 'Upside down' },
      p1: { x: 190, y: 600, aim: [22, 85] }, hoops: [{ x: 640, y: 216, board: 0, flip: true }] },
    [plat(190, 600, 124)],
    [{ t: 'zone', x: 640, y: 271, w: 300, h: 370, grav: -0.8 }, { t: 'box', x: 640, y: 96, w: 320, h: 20, r: 8 }, { t: 'box', x: 640, y: 620, w: 26, h: 200, r: 10 }]),

    // a ferris wheel carries the hoop round and round
    sym({ id: 'ferris', added: '2026-12-21', theme: 'peach', kind: 'ferris', name: { zh: '摩天轮', en: 'Ferris wheel' },
      p1: { x: 190, y: 580, aim: [22, 85] }, hoops: [{ x: 640, y: 340, board: 0, move: { dx: 120, dy: 120, T: 6, loop: true } }] },
    [plat(190, 580, 124)],
    []),

    // the hoop jumps from spot to spot; a ghost shows where it goes next
    sym({ id: 'hideseek', added: '2026-12-21', theme: 'lime', kind: 'hop', name: { zh: '捉迷藏', en: 'Hide and seek' },
      p1: { x: 170, y: 270, aim: [0, 72] }, hoops: [{ x: 640, y: 560, board: 0, hops: [[490, 520], [790, 520], [640, 600]], hopT: 1.5 }] },
    [plat(170, 270, 120), { t: 'box', x: 170, y: 490, w: 40, h: 420, r: 6 }],
    [{ t: 'pool', x: 640, y: 685, w: 760, h: 70 }]),

    // the hoop breathes: big, then small
    sym({ id: 'breathe', added: '2026-12-21', theme: 'court', kind: 'pulse', name: { zh: '一大一小', en: 'Breathe in, breathe out' },
      p1: { x: 190, y: 560, aim: [22, 84] }, hoops: [{ x: 640, y: 320, board: 0, pulse: { amp: 0.4, T: 2.6 } }] },
    [plat(190, 560, 124), plat(430, 670, 140, 20, 'jelly')],
    [{ t: 'box', x: 640, y: 560, w: 22, h: 320, r: 8 }]),

    // you stand on a lift that goes up and down; throw through the window when it lines up
    sym({ id: 'updown', added: '2026-12-21', theme: 'ice', kind: 'ride', name: { zh: '上上下下', en: 'Up and down' },
      p1: { x: 190, y: 470, aim: [15, 80], on: 'lift' }, hoops: [{ x: 640, y: 360, board: 0 }] },
    [{ t: 'box', id: 'lift', x: 190, y: 482, w: 124, h: 24, r: 8, move: { dy: 130, T: 4.2 } }, { t: 'box', x: 470, y: 150, w: 24, h: 180, r: 8 }, { t: 'box', x: 470, y: 600, w: 24, h: 240, r: 8 }],
    [{ t: 'box', x: 640, y: 580, w: 22, h: 280, r: 8 }]),

    // mash-up: a sea battle. Your boat bobs on the water, and the cannon on its deck can fire for you
    sym({ id: 'broadside', added: '2026-12-21', theme: 'beach', kind: 'mix', name: { zh: '海上炮战', en: 'Broadside' },
      p1: { x: 160, y: 560, aim: [22, 85], on: 'boat' }, hoops: [{ x: 640, y: 250, board: 0 }] },
    [{ t: 'box', id: 'boat', look: 'boat', x: 200, y: 574, w: 190, h: 28, r: 12, move: { dy: 12, T: 2.6 } }, { t: 'cannon', x: 300, y: 528, r: 30, a0: 58, swing: { amp: 22, T: 2.2 }, move: { dy: 12, T: 2.6 }, hold: 0.3, speed: 1080 }],
    [{ t: 'box', x: 640, y: 540, w: 30, h: 360, r: 10 }, { t: 'pool', x: 640, y: 660, w: 1280, h: 120 }]),

    // the final gadget gauntlet: flippers, spikes, a gust and a hopping hoop
    sym({ id: 'gadgets', added: '2026-12-21', theme: 'night', kind: 'mix', name: { zh: '机关大师', en: 'Gadget master' },
      p1: { x: 180, y: 560, aim: [22, 84] }, hoops: [{ x: 640, y: 260, board: 0, hops: [[560, 260], [720, 260]], hopT: 2.6 }] },
    [plat(180, 560, 120), { t: 'bar', x1: 380, y1: 630, x2: 530, y2: 660, r: 10, mat: 'flip', swing: { amp: -38, T: 2.6, px: 380, py: 630, ease: 'flick' } }, { t: 'circle', x: 470, y: 260, r: 24, mat: 'spike' }],
    [{ t: 'zone', x: 640, y: 160, w: 420, h: 150, fy: -900, gust: { T: 3.2, on: 0.4 } }, { t: 'box', x: 640, y: 450, w: 20, h: 200, r: 6, mat: 'spike' }, { t: 'pool', x: 640, y: 702, w: 300, h: 36 }])
  ];

  // the chapters of the level screen; the courts above fill the first four, courts/*.js the others (each file adds its own with add)
  var CHAPTERS = [
    { id: 'easy', n: 10, zh: '入门', en: 'First steps' }, { id: 'mid', n: 10, zh: '进阶', en: 'Further on' },
    { id: 'hard', n: 10, zh: '高手', en: 'Experts' }, { id: 'new', n: 14, zh: '机关', en: 'Gadgets' }
  ];
  (function () { var i = 0; CHAPTERS.forEach(function (c) { for (var k = 0; k < c.n; k++) LEVELS[i++].ch = c.id; }); })();
  function add(ch, kinds, list) {
    CHAPTERS.push(ch); ch.n = list.length;
    for (var k in kinds) KINDS[k] = kinds[k];
    list.forEach(function (L) { L.ch = ch.id; LEVELS.push(L); });
  }

  var api = { LEVELS: LEVELS, KINDS: KINDS, CHAPTERS: CHAPTERS, add: add, sym: sym, plat: plat, mir: mir, X: X };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    require('fs').readdirSync(__dirname + '/courts').sort().forEach(function (f) { if (/\.js$/.test(f)) require('./courts/' + f); });
  } else root.BHL = api;
})(typeof window !== 'undefined' ? window : this);
