/* Boing Hoops: screens, input, rounds, the bot, the camera and the effects. Needs BHP (physics), BHL (levels), BHA (art), BHS (sound). */
(function () {
  'use strict';
  var P = window.BHP, LV = window.BHL, A = window.BHA, S = window.BHS;
  var W = P.W, H = P.H, DT = P.DT, D2R = Math.PI / 180, TAU = Math.PI * 2;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var SWEEP = 1.7;  // seconds for the aim needle to go there and back
  var CHARGE = 1.0; // seconds for the power to fill (then it falls again)
  var DEBUG = /[?&]debug/.test(location.search);

  // ---------- words ----------
  var TXT = {
    zh: {
      title: '弹弹投篮', sub: 'BOING HOOPS', all: '全部游戏', lang: 'EN',
      duo: '双人对战', duoS: '同一台设备，一人一个键', tagDuo: '2 人',
      bot: '人机对战', botS: '和电脑比谁先进球', tagBot: '1 人',
      solo: '单人闯关', soloS: '一关一关投进去，拿三颗星', tagSolo: '闯关',
      keysDesk: '玩法：按一下定方向，按住蓄力，松开投篮。随时能再投，上一个球会消失。先进球的人拿奖杯。<br>左边玩家 <kbd>W</kbd> 或 <kbd>空格</kbd>，右边玩家 <kbd>↑</kbd> 或 <kbd>回车</kbd>',
      keysTouch: '玩法：按一下定方向，按住蓄力，松开投篮。随时能再投，上一个球会消失。先进球的人拿奖杯。<br>横屏时左半边屏幕归左边玩家，右半边归右边玩家',
      pickDuo: '选择角色', pickBot: '选择你的角色', you: '你', cpu: '电脑',
      p1keys: '按 W 或空格', p2keys: '按 ↑ 或回车', p1touch: '点屏幕左半边', p2touch: '点屏幕右半边',
      cupsTo: '赢几座奖杯', level: '电脑难度', lv: ['简单', '普通', '困难'], start: '开始！',
      ready: '准备', go: '投！', score: '进球！', swish: '空心！', bank: '打板！', boing: '弹进去了！', combo: '花式进球！', far: '超远！',
      round: function (n) { return '第 ' + n + ' 局'; }, lvl: function (n, k) { return '第 ' + n + ' 关 · ' + k; },
      shots: function (n) { return '投了 ' + n + ' 次'; },
      wins: function (n) { return n + ' 赢了！'; }, youWin: '你赢了！', youLose: '电脑赢了', nextIn: '点一下继续',
      again: '再来一局', change: '换角色', home: '回到主页', resume: '继续', restart: '重新开始这局', pause: '暂停', skip: '跳过这关',
      sound: '声音', on: '开', off: '关',
      goals: '进球', swishes: '空心球', shotsT: '投篮',
      clear: '过关！', nextLv: '下一关', retry: '再玩一次', levels: '选关', stars: function (a, b) { return '星星 ' + a + ' / ' + b; },
      star3: '一投就进，三颗星', star2: '三投以内，两颗星', star1: '进了就有一颗星', recall: '球飞远了？再按一下收回',
      matchPt: '赛点！', music: '音乐', p1: '左', p2: '右', locked: '先过前一关', rotate: '把手机横过来更好玩'
    },
    en: {
      title: 'Boing Hoops', sub: 'ONE-BUTTON BASKETBALL', all: 'All games', lang: '中文',
      duo: 'Two players', duoS: 'One device, one button each', tagDuo: '2P',
      bot: 'Vs computer', botS: 'Race the bot to the first basket', tagBot: '1P',
      solo: 'Solo levels', soloS: 'Sink every course for three stars', tagSolo: 'Levels',
      keysDesk: 'Tap to lock the angle, hold to power up, let go to shoot. Shoot again any time: your last ball vanishes. First basket wins the trophy.<br>Left player <kbd>W</kbd> or <kbd>Space</kbd>, right player <kbd>↑</kbd> or <kbd>Enter</kbd>',
      keysTouch: 'Tap to lock the angle, hold to power up, let go to shoot. Shoot again any time: your last ball vanishes. First basket wins the trophy.<br>Sideways: the left half of the screen is the left player’s, the right half the right player’s',
      pickDuo: 'Pick your blobs', pickBot: 'Pick your blob', you: 'You', cpu: 'CPU',
      p1keys: 'W or Space', p2keys: '↑ or Enter', p1touch: 'Tap the left half', p2touch: 'Tap the right half',
      cupsTo: 'Trophies to win', level: 'Computer', lv: ['Easy', 'Normal', 'Hard'], start: 'Play!',
      ready: 'Ready', go: 'Shoot!', score: 'SCORE!', swish: 'SWISH!', bank: 'BANK SHOT!', boing: 'BOING!', combo: 'TRICK SHOT!', far: 'DOWNTOWN!',
      round: function (n) { return 'Round ' + n; }, lvl: function (n, k) { return 'Level ' + n + ' · ' + k; },
      shots: function (n) { return n + (n === 1 ? ' shot' : ' shots'); },
      wins: function (n) { return n + ' wins!'; }, youWin: 'You win!', youLose: 'The computer wins', nextIn: 'Tap to go on',
      again: 'Play again', change: 'Change blobs', home: 'Main menu', resume: 'Resume', restart: 'Restart this match', pause: 'Paused', skip: 'Skip this level',
      sound: 'Sound', on: 'On', off: 'Off',
      goals: 'Baskets', swishes: 'Swishes', shotsT: 'Shots',
      clear: 'Cleared!', nextLv: 'Next level', retry: 'Try again', levels: 'Levels', stars: function (a, b) { return 'Stars ' + a + ' / ' + b; },
      star3: 'First shot in: three stars', star2: 'In three shots: two stars', star1: 'Any basket: one star', recall: 'Ball gone wide? Tap again to call it back',
      matchPt: 'MATCH POINT!', music: 'Music', p1: 'L', p2: 'R', locked: 'Clear the level before', rotate: 'Turn your phone sideways for more room'
    }
  };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var lang = store.get('mh_lang', null) || ((navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en');
  var t = function (k) { return TXT[lang][k]; };
  var touchDev = matchMedia('(pointer:coarse)').matches;

  // ---------- canvas and camera ----------
  var cv = $('#cv'), ctx = cv.getContext('2d');
  var view = { w: 0, h: 0, dpr: 1, s: 1, ox: 0, oy: 0, portrait: false, padH: 0 };
  var bgCache = { key: '', c: null };
  function resize() {
    var w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, w * h > 1.4e6 ? 1.5 : 2);
    view.w = w; view.h = h; view.dpr = dpr; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    view.portrait = h > w * 1.05;
    var top = 52 + safe('top'); // the score bar
    var padH = 0;
    if (view.portrait && G && G.on) padH = Math.min(220, Math.max(130, h * 0.24));
    view.padH = padH;
    var availH = h - padH - (view.portrait ? top : 0);
    view.s = Math.min(w / W, availH / H);
    view.ox = (w - W * view.s) / 2;
    view.oy = view.portrait ? top + (availH - H * view.s) / 2 : (h - H * view.s) / 2;
    bgCache.key = '';
    layoutPads();
  }
  function safe(side) { var v = getComputedStyle(document.documentElement).getPropertyValue('--sa' + side[0]); return parseFloat(v) || 0; }

  // ---------- state ----------
  var G = null;         // the match being played
  var demo = null;      // the match the title screen plays in the background
  var screen = 'title';
  var prefs = store.get('mh_bh_prefs', { c1: 'mochi', c2: 'berry', target: 5, lv: 1 });
  var solo = store.get('mh_bh_solo', {}); // level id -> stars

  function newPlayer(i, w, level, kind, charId) {
    var sp = level[i ? 'p2' : 'p1'];
    return { i: i, kind: kind, ch: charId, spot: sp, side: i ? -1 : 1, aimT: i ? SWEEP * 0.5 : 0, hold: false, holdT: 0, ball: null, hasBall: true, reload: 0,
      sq: 0, hop: 0, hopV: 0, mood: 'idle', moodT: 0, blinkT: 1 + Math.random() * 3, look: [0, 0], shots: 0, goals: 0, swish: 0, plan: null, think: 0.6, wantDown: false, pressT: -1, x: sp.x, y: sp.y };
  }
  function aimAngle(pl, tt) {
    var a = pl.spot.aim || (pl.i ? [100, 160] : [20, 80]);
    var u = 0.5 - 0.5 * Math.cos(TAU * (tt == null ? pl.aimT : tt) / SWEEP);
    return a[0] + (a[1] - a[0]) * u;
  }
  function powerOf(holdT) { var u = (holdT / CHARGE) % 2; return u <= 1 ? u : 2 - u; }

  // a match: mode duo|bot|solo|demo
  function Match(mode, opts) {
    this.mode = mode; this.opts = opts; this.wins = [0, 0]; this.round = 0; this.on = mode !== 'demo';
    this.chars = [opts.c1, opts.c2]; this.target = opts.target || 5;
    this.order = shuffle(LV.LEVELS.map(function (_, i) { return i; }));
    if (mode !== 'solo' && mode !== 'demo') { // the first rounds are the gentler ones
      var easy = this.order.filter(function (i) { return LV.LEVELS[i].easy; }), rest = this.order.filter(function (i) { return !LV.LEVELS[i].easy; });
      this.order = easy.slice(0, 2).concat(shuffle(easy.slice(2).concat(rest)));
    }
    this.li = opts.li || 0;
    this.stats = [{ shots: 0, goals: 0, swish: 0 }, { shots: 0, goals: 0, swish: 0 }];
  }
  Match.prototype.levelIndex = function () { return this.mode === 'solo' ? this.li : this.order[this.round % this.order.length]; };
  Match.prototype.start = function () {
    var L = LV.LEVELS[this.levelIndex()];
    this.L = L; this.round++;
    this.world = new P.World(L, { solo: this.mode === 'solo' });
    var k2 = this.mode === 'duo' ? 'human' : this.mode === 'solo' ? 'none' : 'bot';
    var k1 = this.mode === 'demo' ? 'bot' : 'human';
    this.pl = [newPlayer(0, this.world, L, k1, this.chars[0])];
    if (k2 !== 'none') this.pl.push(newPlayer(1, this.world, L, k2, this.chars[1]));
    this.phase = 'intro'; this.pt = 0; this.fx = []; this.texts = []; this.shake = 0; this.punch = 0; this.flash = 0; this.slow = 1; this.slowT = 0; this.winner = -1;
    this.nets = this.world.hoops.map(function () { return { sw: 0, sv: 0, bulge: 0 }; });
    this.trails = {};
    this.soloShots = 0;
    bgCache.key = '';
    if (this === G) { hudRound(); if (this.round === 1 || this.mode === 'solo') announce(); }
  };

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  // ---------- one fixed step of the game ----------
  function stepMatch(M, dt) {
    var w = M.world;
    M.pt += dt;
    if (M.phase === 'intro' && M.pt > (M.mode === 'demo' ? 0.3 : 1.1)) { M.phase = 'live'; M.pt = 0; if (M === G) { pushText(M, t('go'), W / 2, 150, '#fff', 64, 0.8); S.play('go'); if (M.mode !== 'solo' && M.wins.some(function (n) { return n === M.target - 1; })) pushText(M, t('matchPt'), W / 2, 215, '#ff6f61', 44, 1.4); } }
    var live = M.phase === 'live';
    M.pl.forEach(function (pl) { stepPlayer(M, pl, dt, live); });
    w.events.length = 0;
    w.step();
    handleEvents(M, w.events);
    // effects that run on world time
    M.nets.forEach(function (n) { n.sv += (-n.sw * 120 - n.sv * 9) * dt; n.sw += n.sv * dt; n.bulge *= Math.pow(0.02, dt); });
    w.balls.forEach(function (b) {
      var tr = M.trails[b.id] || (M.trails[b.id] = []);
      tr.push(b.x, b.y); if (tr.length > 28) tr.splice(0, 2);
    });
  }

  function stepPlayer(M, pl, dt, live) {
    var w = M.world, bl = w.blobs[pl.i];
    if (bl) { pl.x = bl.x; pl.y = bl.y; }
    // body springs
    pl.hopV -= 2600 * dt; pl.hop += pl.hopV * dt; if (pl.hop < 0) { if (pl.hopV < -300) pl.sq = Math.min(1, -pl.hopV / 1400); pl.hop = 0; pl.hopV = 0; }
    var sqTarget = pl.hold ? 0.18 + powerOf(pl.holdT) * 0.55 : 0;
    pl.sq += (sqTarget - pl.sq) * Math.min(1, dt * 18);
    if (pl.moodT > 0) { pl.moodT -= dt; if (pl.moodT <= 0) pl.mood = 'idle'; }
    pl.blinkT -= dt; if (pl.blinkT < -0.12) pl.blinkT = 1.5 + Math.random() * 3.5;
    if (bl && w.t - bl.hitT < 0.02 && pl.mood !== 'dizzy') { pl.mood = 'dizzy'; pl.moodT = 1.2; }
    // eyes follow its own ball, else the hoop
    var target = pl.ball && !pl.ball.dead ? pl.ball : (w.hoops[0] || { x: W / 2, y: H / 2 });
    var lx = target.x - pl.x, ly = target.y - (pl.y - 40), ll = Math.hypot(lx, ly) || 1;
    pl.look[0] += (lx / ll - pl.look[0]) * Math.min(1, dt * 10); pl.look[1] += (ly / ll - pl.look[1]) * Math.min(1, dt * 10);
    // the ball comes back
    if (pl.ball && pl.ball.dead) pl.ball = null;
    if (!pl.hasBall) { pl.reload -= dt; if (pl.reload <= 0) { pl.hasBall = true; if (M === G) S.play('reload', { pan: pan(pl.x) }); } }
    if (!pl.hold) pl.aimT += dt;
    else pl.holdT += dt;
    if (pl.kind === 'bot') botStep(M, pl, dt, live);
    // input
    var down = pl.wantDown;
    if (down && !pl.hold && pl.pressT < 0) { pl.pressT = 0; press(M, pl, live); }
    if (!down && pl.pressT >= 0) { pl.pressT = -1; release(M, pl, live); }
    if (pl.pressT >= 0) pl.pressT += dt;
  }
  function press(M, pl, live) {
    if (!live) return;
    if (!pl.hasBall) return;
    pl.hold = true; pl.holdT = 0;
    if (M === G) S.play('charge', { pan: pan(pl.x) });
  }
  function release(M, pl, live) {
    if (!pl.hold) return;
    pl.hold = false;
    if (!live || !pl.hasBall) return;
    if (pl.ball && !pl.ball.dead) { // a new throw takes the old ball away
      var ob = pl.ball; ob.dead = true; puff(M, ob.x, ob.y, 'rgba(255,255,255,.9)', 12); ring(M, ob.x, ob.y, 24, '#fff', 0.25); delete M.trails[ob.id];
      if (M === G) S.play('recall', { pan: pan(ob.x) });
    }
    var ang = aimAngle(pl), pow = powerOf(pl.holdT), v = P.launch(M.L, ang, pow), hp = P.holdPos({ x: pl.x, y: pl.y }, pl.side);
    pl.ball = M.world.addBall(pl.i, hp.x, hp.y, v.vx, v.vy);
    pl.ball.spin = -pl.side * 8;
    pl.hasBall = false; pl.reload = 0.38; pl.shots++; M.stats[pl.i].shots++; if (M.mode === 'solo') M.soloShots++;
    pl.hopV = 520 + pow * 420; pl.sq = -0.35; pl.mood = 'throw'; pl.moodT = 0.4;
    if (M === G) { S.play('throw', { v: pow, pan: pan(pl.x) }); hudShots(); }
    puff(M, hp.x, hp.y + 10, 'rgba(255,255,255,.8)', 6);
  }

  // ---------- the bot ----------
  var BOT = [ // easy, normal, hard
    { think: [1.4, 2.4], dp: 0.1, dt: 0.07, miss: 0.55 },
    { think: [0.9, 1.6], dp: 0.05, dt: 0.035, miss: 0.3 },
    { think: [0.4, 0.8], dp: 0.02, dt: 0.012, miss: 0.1 }
  ];
  function botStep(M, pl, dt, live) {
    var lvB = BOT[M.mode === 'demo' ? 1 : (M.opts.lv != null ? M.opts.lv : 1)];
    if (!live) { pl.wantDown = false; pl.plan = null; return; }
    if (pl.plan && pl.plan.exec) { // carry out: press at tp, let go at tr (world time)
      var now = M.world.t, pn = pl.plan;
      if (!pl.hold && !pn.pressed && now >= pn.tp) { pl.wantDown = true; pn.pressed = true; }
      if (pn.pressed && now >= pn.tr) { pl.wantDown = false; pl.plan = null; pl.think = lvB.think[0] + Math.random() * (lvB.think[1] - lvB.think[0]); }
      return;
    }
    if (pl.ball && !pl.ball.dead && pl.ball.age < (M.mode === 'demo' ? 2.2 : [2.4, 1.7, 1.2][M.opts.lv != null ? M.opts.lv : 1])) return; // let its last ball fly a while first
    if (!pl.hasBall) return;
    if (pl.think > 0) { pl.think -= dt; return; }
    if (!pl.plan) pl.plan = { list: [], k: 0, hits: [], best: null, t0: M.world.t, aim0: pl.aimT };
  }
  // the bot's search runs once per frame with a time budget (it flies candidate shots in a copy of the world)
  function botSearch(M, budgetMs) {
    var t0 = performance.now();
    M.pl.forEach(function (pl) {
      var pn2 = pl.plan; if (!pn2 || pn2.exec || pl.kind !== 'bot') return;
      var lvB = BOT[M.mode === 'demo' ? 1 : (M.opts.lv != null ? M.opts.lv : 1)];
      var w = M.world, hp = P.holdPos({ x: pl.x, y: pl.y }, pl.side);
      // the plan is made against the time it started; if the search ran long, shift later
      var lag = w.t - pn2.t0;
      if (!pn2.list.length) {
        for (var a = 0; a < 26; a++) for (var b = 0; b < 15; b++) pn2.list.push([0.35 + a * (SWEEP / 26), 0.06 + b * (CHARGE * 0.94 / 15)]);
        shuffle(pn2.list);
      }
      while (pn2.k < pn2.list.length && performance.now() - t0 < budgetMs) {
        var c = pn2.list[pn2.k++], tp = pn2.t0 + c[0], tr = tp + c[1];
        if (tp < w.t + 0.03) continue; // that moment has passed
        var ang = aimAngle(pl, pn2.aim0 + c[0]), pow = powerOf(c[1]), v = P.launch(M.L, ang, pow);
        var r = w.tryShot(pl.i, hp.x, hp.y, v.vx, v.vy, 3.6, tr);
        var cand = { tp: tp, tr: tr, near: r.near, ft: r.t || 9 };
        if (r.hit) pn2.hits.push(cand);
        if (!pn2.best || cand.near < pn2.best.near) pn2.best = cand;
        if (pn2.hits.length >= 3 && M.mode !== 'demo') break;
      }
      var done = pn2.k >= pn2.list.length || pn2.hits.length >= 3;
      if (!done && lag < 1.2) return;
      var valid = function (x) { return x.tp > w.t + 0.03; };
      var hits = pn2.hits.filter(valid);
      var pick = hits.length && Math.random() >= lvB.miss ? hits.sort(function (x, y) { return x.tp + x.ft - y.tp - y.ft; })[0] : (pn2.best && valid(pn2.best) ? pn2.best : null);
      if (!pick) { pl.plan = null; pl.think = 0.2; return; }
      // the needle must be where the plan expects: it is if the bot has not pressed since t0 (aimT runs with world time)
      var jt = (Math.random() * 2 - 1) * lvB.dt, jp = (Math.random() * 2 - 1) * lvB.dp * CHARGE;
      var tp2 = Math.max(w.t + 0.02, pick.tp + jt);
      pl.plan = { exec: true, tp: tp2, tr: tp2 + Math.max(0.02, (pick.tr - pick.tp) + jp), pressed: false };
    });
  }

  // ---------- what the world reported ----------
  function buzz(p) { try { if (navigator.vibrate && touchDev) navigator.vibrate(p); } catch (e) {} }
  function pan(x) { return (x / W) * 2 - 1; }
  function handleEvents(M, evs) {
    var me = M === G;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      switch (e.type) {
        case 'hit':
          var v = Math.min(1, e.v / 1200);
          if (e.mat === 'pad' || e.mat === 'jelly') { burst(M, e.x, e.y, e.mat === 'pad' ? '#ff5d73' : '#ff8fc0', 10, 260); if (e.part) e.part.flash = 0.35; M.shake = Math.max(M.shake, 4); }
          else if (e.mat === 'bumper') { burst(M, e.x, e.y, '#ffe14d', 14, 320); ring(M, e.part.x, e.part.y, e.part.rc, '#fff'); M.shake = Math.max(M.shake, 6); }
          else if (e.v > 300) { dust(M, e.x, e.y, e.nx, e.ny, Math.round(3 + v * 6)); }
          if (e.v > 650) M.shake = Math.max(M.shake, 3 + v * 4);
          if (me) S.play(e.mat === 'rim' ? 'rim' : e.mat === 'board' ? 'board' : e.mat === 'pad' ? 'pad' : e.mat === 'jelly' ? 'jelly' : e.mat === 'bumper' ? 'bumper' : e.mat === 'glass' ? 'crack' : 'hit', { v: v, pan: pan(e.x) });
          if (e.mat === 'rim') { var hi = M.world.hoops.indexOf(e.ball.inNet || nearestHoop(M, e.x)); if (hi >= 0) M.nets[hi].sv += (e.nx || 0) * 8; }
          break;
        case 'net':
          var ni = M.world.hoops.indexOf(e.hoop); if (ni >= 0) { M.nets[ni].bulge = Math.min(1, M.nets[ni].bulge + 0.05); M.nets[ni].sv += (e.x - e.hoop.x) * 0.05; }
          break;
        case 'score': onScore(M, e); break;
        case 'boom':
          M.shake = Math.max(M.shake, 16); M.flash = 0.35; if (me) { buzz(50); M.slow = 0.35; M.slowT = 0.18; }
          for (var k = 0; k < 26; k++) { var a = Math.random() * TAU, s = 200 + Math.random() * 600; M.fx.push({ k: 'fire', x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, r: 10 + Math.random() * 16, g: -200 }); }
          ring(M, e.x, e.y, e.R * 0.9, '#ffd23f', 0.45);
          for (var k2 = 0; k2 < 10; k2++) { var a2 = Math.random() * TAU; M.fx.push({ k: 'smoke', x: e.x, y: e.y, vx: Math.cos(a2) * 90, vy: Math.sin(a2) * 90 - 40, life: 1.2, max: 1.2, r: 22 + Math.random() * 18, g: -60 }); }
          if (me) S.play('boom', { pan: pan(e.x) });
          break;
        case 'smash': shards(M, e.part, '#d99a55', 14); break;
        case 'shatter': shards(M, e.part, 'rgba(200,240,255,.9)', 22); M.shake = Math.max(M.shake, 6); if (me) S.play('shatter', { pan: pan(e.x) }); break;
        case 'crack': if (me) S.play('crack'); break;
        case 'pop':
          var col = (e.part.d && e.part.d.color) || '#ff9a2e';
          burst(M, e.x, e.y, col, 16, 300); ring(M, e.x, e.y, 34, '#fff', 0.25);
          if (me) S.play('pop', { pan: pan(e.x) });
          break;
        case 'drop': if (me) S.play('drop'); break;
        case 'warp':
          ring(M, e.x, e.y, 40, '#c9a3ff', 0.3); ring(M, e.x2, e.y2, 40, '#c9a3ff', 0.3);
          if (me) S.play('warp', { pan: pan(e.x2) });
          break;
        case 'press': M.shake = Math.max(M.shake, 4); burst(M, e.part.x, e.part.y, '#ff4d6d', 8, 200); if (me) { S.play('press'); setTimeout(function () { S.play('gate'); }, 120); } break;
        case 'bonk':
          var pl = M.pl[e.blob.i]; if (pl) { pl.mood = 'dizzy'; pl.moodT = 1.3; pl.sq = 0.6; }
          stars(M, e.blob.x, e.blob.y - 70);
          if (me) S.play('bonk', { pan: pan(e.blob.x) });
          break;
        case 'clash': burst(M, e.x, e.y, '#fff', 8, 260); M.shake = Math.max(M.shake, 5); if (me) S.play('clash', { pan: pan(e.x) }); break;
        case 'gone':
          if (e.ball && !e.ball.scored && !e.out) puff(M, e.ball.x, e.ball.y, 'rgba(255,255,255,.85)', 10);
          delete M.trails[e.ball.id];
          break;
      }
    }
  }
  function nearestHoop(M, x) { var best = null, bd = 1e9; M.world.hoops.forEach(function (h) { var d = Math.abs(h.x - x); if (d < bd) { bd = d; best = h; } }); return best; }

  function onScore(M, e) {
    var b = e.ball, who = b.owner, me = M === G;
    var hi = M.world.hoops.indexOf(e.hoop); if (hi >= 0) { M.nets[hi].bulge = 1; M.nets[hi].sv += 6; }
    // what kind of basket
    var kind = e.swish ? 'swish' : e.pads ? (e.pads > 1 ? 'combo' : 'boing') : e.board ? 'bank' : 'score';
    if (b.age > 2.4 && kind === 'score') kind = 'combo';
    var dist = Math.abs(M.pl[who] ? M.pl[who].x - e.x : 0);
    if (kind === 'score' && dist > 760) kind = 'far';
    confetti(M, e.x, e.y, 70);
    ring(M, e.x, e.y + 10, 80, '#fff', 0.5);
    M.shake = Math.max(M.shake, 12); M.punch = 1; M.focus = [e.x, e.y]; M.flash = 0.18; if (me) buzz([30, 40, 60]);
    if (M.winner >= 0 || M.phase !== 'live') { if (me) S.play('swish', { pan: pan(e.x) }); return; }
    M.winner = who; M.phase = 'goal'; M.pt = 0; M.slow = 0.22; M.slowT = 0.9; M.kind = kind;
    M.stats[who].goals++; if (e.swish) M.stats[who].swish++;
    var pl = M.pl[who]; if (pl) { pl.mood = 'happy'; pl.moodT = 9; pl.hopV = 700; }
    M.pl.forEach(function (o) { if (o.i !== who) { o.mood = 'sad'; o.moodT = 9; } o.wantDown = false; o.hold = false; o.plan = null; });
    var big = { score: t('score'), swish: t('swish'), bank: t('bank'), boing: t('boing'), combo: t('combo'), far: t('far') }[kind];
    pushText(M, big, W / 2, 250, kind === 'score' ? '#fff' : '#ffe14d', 120, 1.6, true);
    if (me) {
      S.play('swish', { pan: pan(e.x) }); S.play('score'); setTimeout(function () { S.play('cheer'); }, 120);
      if (M.mode !== 'solo') M.wins[who]++;
    }
  }

  // ---------- effects ----------
  function burst(M, x, y, col, n, sp) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, s = sp * (0.4 + Math.random() * 0.8); M.fx.push({ k: 'dot', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + Math.random() * 0.3, max: 0.65, r: 3 + Math.random() * 4, col: col, g: 600 }); } }
  function dust(M, x, y, nx, ny, n) { for (var i = 0; i < n; i++) { var a = Math.atan2(ny, nx) + (Math.random() - 0.5) * 2.2, s = 60 + Math.random() * 160; M.fx.push({ k: 'dot', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.3 + Math.random() * 0.25, max: 0.55, r: 2 + Math.random() * 3, col: 'rgba(255,255,255,.9)', g: 300 }); } }
  function puff(M, x, y, col, n) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, s = 40 + Math.random() * 90; M.fx.push({ k: 'puff', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45, max: 0.45, r: 6 + Math.random() * 8, col: col, g: -40 }); } }
  function ring(M, x, y, r, col, life) { M.fx.push({ k: 'ring', x: x, y: y, r: r, col: col, life: life || 0.3, max: life || 0.3 }); }
  function stars(M, x, y) { for (var i = 0; i < 5; i++) M.fx.push({ k: 'star', x: x, y: y, a: i / 5 * TAU, life: 1.1, max: 1.1, r: 8 }); }
  function shards(M, p, col, n) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, s = 120 + Math.random() * 380; M.fx.push({ k: 'shard', x: p.x + (Math.random() - 0.5) * (p.hw || 20) * 2, y: p.y + (Math.random() - 0.5) * (p.hh || 20) * 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 150, life: 0.9, max: 0.9, r: 4 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 20, col: col, g: 1400 }); } }
  var CONF = ['#ff5a5f', '#ffcf3a', '#5fe0b6', '#5ec4f2', '#b07cff', '#ff8fa8', '#fff'];
  function confetti(M, x, y, n) { for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, s = 300 + Math.random() * 700; M.fx.push({ k: 'conf', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.6 + Math.random() * 0.8, max: 2.4, r: 5 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 18, col: CONF[i % CONF.length], g: 900, drag: 1.8 }); } }
  function pushText(M, s, x, y, col, size, life, big) { M.texts.push({ s: s, x: x, y: y, col: col, size: size, life: life, max: life, big: !!big }); }

  function stepFx(M, dt) {
    for (var i = M.fx.length - 1; i >= 0; i--) {
      var f = M.fx[i]; f.life -= dt; if (f.life <= 0) { M.fx.splice(i, 1); continue; }
      if (f.vx != null) { if (f.drag) { f.vx *= Math.exp(-f.drag * dt); f.vy *= Math.exp(-f.drag * dt * 0.5); } f.vy += (f.g || 0) * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
      if (f.vr) f.rot += f.vr * dt;
      if (f.k === 'star') f.a += dt * 5;
    }
    for (var j = M.texts.length - 1; j >= 0; j--) { M.texts[j].life -= dt; if (M.texts[j].life <= 0) M.texts.splice(j, 1); }
    M.shake *= Math.pow(0.0015, dt); if (M.shake < 0.2) M.shake = 0;
    M.punch *= Math.pow(M.phase === 'goal' ? 0.25 : 0.004, dt); M.flash = Math.max(0, M.flash - dt);
  }

  // ---------- drawing ----------
  function drawMatch(M, realDt) {
    var c = ctx, dpr = view.dpr, s = view.s;
    var T = A.THEMES[M.L.theme] || A.THEMES.court;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // background: drawn once per size and level
    var key = M.L.id + '|' + view.w + 'x' + view.h + '|' + s;
    if (bgCache.key !== key) {
      bgCache.key = key; bgCache.c = bgCache.c || document.createElement('canvas');
      var bc = bgCache.c; bc.width = cv.width; bc.height = cv.height; var bx = bc.getContext('2d');
      bx.setTransform(dpr, 0, 0, dpr, 0, 0); bx.fillStyle = T.outside; bx.fillRect(0, 0, view.w, view.h);
      bx.translate(view.ox, view.oy); bx.scale(s, s);
      // let the court spill past its edges a little so letterboxing looks intended
      var ex = view.ox / s, ey = view.oy / s;
      A.bg(bx, M.L.theme, W, H, { ex: ex, ey: ey, level: M.L });
    }
    c.drawImage(bgCache.c, 0, 0, view.w, view.h);
    c.save();
    var sh = M.shake, kx = sh ? (Math.random() - 0.5) * sh * 2 : 0, ky = sh ? (Math.random() - 0.5) * sh * 2 : 0;
    c.translate(view.ox + kx * s, view.oy + ky * s); c.scale(s, s);
    if (M.punch > 0.01 && M.focus) { var z = 1 + M.punch * (M.phase === 'goal' ? 0.16 : 0.05); c.translate(M.focus[0], M.focus[1]); c.scale(z, z); c.translate(-M.focus[0], -M.focus[1]); }
    var w = M.world, tt = w.t;
    // zones and portals under everything
    w.parts.forEach(function (p) { if (p.t === 'zone' || p.t === 'portal') A.part(c, p, tt); });
    w.hoops.forEach(function (h, i) { A.hoopBack(c, h, M.nets[i], tt); });
    w.parts.forEach(function (p) { if (p.t !== 'zone' && p.t !== 'portal') A.part(c, p, tt); });
    // balloon strings drawn by art with the balloon; trails
    w.balls.forEach(function (b) {
      var tr = M.trails[b.id]; if (!tr || tr.length < 4) return;
      var col = A.char(M.chars[b.owner]).trail;
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (var k = 2; k < tr.length; k += 2) {
        var a = k / tr.length; c.strokeStyle = col; c.globalAlpha = a * 0.45; c.lineWidth = b.r * 1.5 * a;
        c.beginPath(); c.moveTo(tr[k - 2], tr[k - 1]); c.lineTo(tr[k], tr[k + 1]); c.stroke();
      }
      c.globalAlpha = 1;
    });
    // players and their held balls
    M.pl.forEach(function (pl) {
      var st = { sq: pl.sq, hop: pl.hop, look: pl.look, mood: pl.mood, t: tt, blink: pl.blinkT < 0, facing: pl.side, hold: pl.hold, pow: pl.hold ? powerOf(pl.holdT) : 0, p: pl.i };
      if (pl.hasBall && M.phase !== 'goal') {
        var hp = P.holdPos({ x: pl.x, y: pl.y }, pl.side), lift = pl.hold ? -powerOf(pl.holdT) * 10 : Math.sin(tt * 4 + pl.i) * 2;
        st.holding = true;
        A.blob(c, pl.ch, pl.x, pl.y, st);
        A.ball(c, { x: hp.x, y: hp.y - pl.hop + lift + pl.sq * 14, r: P.BALL_R, rot: pl.side * 0.4, sq: 0 }, pl.i, 1, M.chars[pl.i]);
      } else A.blob(c, pl.ch, pl.x, pl.y, st);
    });
    w.balls.forEach(function (b) { A.ball(c, b, b.owner, 1, M.chars[b.owner]); });
    w.hoops.forEach(function (h, i) { A.hoopFront(c, h, M.nets[i], tt); });
    // the aim: a needle while waiting, dots while powering up
    if (M.phase === 'live' || M.phase === 'intro') M.pl.forEach(function (pl) {
      if (!pl.hasBall || (pl.kind === 'bot' && M.mode === 'demo')) return;
      var hp = P.holdPos({ x: pl.x, y: pl.y }, pl.side), ang = aimAngle(pl), dots = null, pow = 0;
      if (pl.hold) { pow = powerOf(pl.holdT); var v = P.launch(M.L, ang, pow); dots = w.preview(hp.x, hp.y - pl.hop, v.vx, v.vy, 0.38); }
      A.aim(c, hp.x, hp.y - pl.hop + pl.sq * 14, ang, pow, pl.hold, A.char(pl.ch).c, dots, pl.kind === 'bot');
    });
    // effects
    drawFx(c, M);
    c.restore();
    // full-screen flash and the words on top (in world units, without shake)
    if (M.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + (M.flash * 1.4).toFixed(3) + ')'; c.fillRect(0, 0, view.w, view.h); }
    c.save(); c.translate(view.ox, view.oy); c.scale(s, s);
    M.texts.forEach(function (tx) { drawText(c, tx); });
    if (M.phase === 'intro' && M !== demo) drawIntro(c, M);
    c.restore();
  }
  function drawFx(c, M) {
    M.fx.forEach(function (f) {
      var a = Math.max(0, f.life / f.max);
      c.globalAlpha = Math.min(1, a * 1.5);
      if (f.k === 'dot' || f.k === 'puff') { c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.k === 'puff' ? f.r * (1.6 - a * 0.6) : f.r * a, 0, TAU); c.fill(); }
      else if (f.k === 'fire') { var g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * (1.4 - a * 0.4)); g.addColorStop(0, 'rgba(255,250,200,' + a + ')'); g.addColorStop(0.4, 'rgba(255,170,40,' + a + ')'); g.addColorStop(1, 'rgba(255,60,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, f.r * (1.4 - a * 0.4), 0, TAU); c.fill(); }
      else if (f.k === 'smoke') { c.fillStyle = 'rgba(60,50,80,' + (a * 0.35) + ')'; c.beginPath(); c.arc(f.x, f.y, f.r * (2 - a), 0, TAU); c.fill(); }
      else if (f.k === 'ring') { c.strokeStyle = f.col; c.lineWidth = 8 * a; c.beginPath(); c.arc(f.x, f.y, f.r * (1.6 - a * 0.6), 0, TAU); c.stroke(); }
      else if (f.k === 'conf' || f.k === 'shard') { c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.fillStyle = f.col; if (f.k === 'conf') c.fillRect(-f.r, -f.r * 0.45 * Math.abs(Math.cos(f.rot * 1.7)), f.r * 2, f.r * 0.9 * Math.abs(Math.cos(f.rot * 1.7)) + 1); else { c.beginPath(); c.moveTo(-f.r, -f.r * 0.6); c.lineTo(f.r, 0); c.lineTo(-f.r * 0.4, f.r * 0.7); c.closePath(); c.fill(); c.strokeStyle = 'rgba(31,27,58,.6)'; c.lineWidth = 1.5; c.stroke(); } c.restore(); }
      else if (f.k === 'star') { var sx = f.x + Math.cos(f.a) * 30, sy = f.y + Math.sin(f.a) * 10; drawStar(c, sx, sy, f.r, '#ffe14d'); }
    });
    c.globalAlpha = 1;
  }
  function drawStar(c, x, y, r, col) { c.save(); c.translate(x, y); c.beginPath(); for (var i = 0; i < 10; i++) { var rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 2; c.strokeStyle = A.INK; c.stroke(); c.restore(); }
  function drawText(c, tx) {
    var a = tx.life / tx.max, age = tx.max - tx.life;
    var sc = tx.big ? (age < 0.18 ? 0.3 + (age / 0.18) * 0.95 : age < 0.32 ? 1.25 - ((age - 0.18) / 0.14) * 0.25 : 1) : 1 + (1 - a) * 0.1;
    c.save(); c.translate(tx.x, tx.y - (tx.big ? 0 : (1 - a) * 40)); c.scale(sc, sc); c.rotate(tx.big ? -0.06 : 0);
    c.globalAlpha = Math.min(1, a * 3);
    c.font = '400 ' + tx.size + 'px ' + getComputedStyle(document.documentElement).getPropertyValue('--disp');
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = tx.size * 0.16; c.strokeStyle = A.INK;
    c.fillStyle = A.INK; c.fillText(tx.s, 0, tx.size * 0.08);
    c.strokeText(tx.s, 0, 0); c.fillStyle = tx.col; c.fillText(tx.s, 0, 0);
    c.restore();
  }
  function drawIntro(c, M) {
    var k = LV.KINDS[M.L.kind] || { zh: '', en: '' }, a = Math.min(1, M.pt * 5) * Math.min(1, (1.1 - M.pt) * 4);
    c.save(); c.globalAlpha = Math.max(0, a);
    var label = M.mode === 'solo' ? t('lvl')(M.li + 1, k[lang]) : t('round')(M.round) + ' · ' + k[lang];
    var name = M.L.name[lang];
    c.fillStyle = 'rgba(31,27,58,.78)'; c.beginPath(); c.roundRect ? c.roundRect(W / 2 - 300, 280, 600, 150, 30) : c.rect(W / 2 - 300, 280, 600, 150); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffcf3a';
    var f = getComputedStyle(document.documentElement).getPropertyValue('--disp');
    c.font = '800 26px ' + f; c.fillText(label, W / 2, 322);
    c.fillStyle = '#fff'; c.font = '400 58px ' + f; c.fillText(name, W / 2, 382);
    c.restore();
  }

  // ---------- main loop ----------
  var last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var realDt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    var M = G && G.on ? G : demo;
    if (!M) return;
    if (!(M === G && paused)) {
      if (M.slowT > 0) { M.slowT -= realDt; if (M.slowT <= 0) M.slow = 1; }
      var sim = realDt * (M.slow || 1) * (DEBUG && window.__fast ? window.__fast : 1);
      acc += sim;
      var n = 0;
      while (acc >= DT && n < 40) { stepMatch(M, DT); acc -= DT; n++; }
      if (M.phase === 'live') botSearch(M, M === demo ? 3 : 5);
      stepFx(M, sim);
      if (M.phase === 'goal') { M.goalReal = (M.goalReal || 0) + realDt; if (M.goalReal > 1.7) { M.goalReal = 0; endRound(M); } }
    }
    drawMatch(M, realDt);
  }

  function endRound(M) {
    M.phase = 'done';
    if (M === demo) { M.start(); return; }
    if (M.mode === 'solo') { soloClear(M); return; }
    showCups(M);
  }

  // ---------- HUD ----------
  var portraits = {};
  function portrait(id, mood) { var k = id + (mood || ''); if (!portraits[k]) portraits[k] = A.portrait(id, 96, mood); return portraits[k]; }
  function cupCanvas(won, size) { var c = document.createElement('canvas'); c.width = size * 2; c.height = Math.round(size * 2.2); var x = c.getContext('2d'); x.scale(2, 2); A.trophy(x, size / 2, size * 0.62, size / 40, won); return c; }
  function hudRound() {
    var M = G; $('#hud').hidden = false;
    [0, 1].forEach(function (i) {
      var el = $('#hp' + (i + 1));
      if (!M.pl[i]) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = '';
      var C = A.char(M.chars[i]); el.style.setProperty('--pc', C.c);
      var av = el.querySelector('.av'); av.innerHTML = ''; var pc = portrait(M.chars[i]); var cc = document.createElement('canvas'); cc.width = pc.width; cc.height = pc.height; cc.getContext('2d').drawImage(pc, 0, 0); av.appendChild(cc);
      el.querySelector('.nm').textContent = M.mode === 'bot' ? (i ? t('cpu') : t('you')) : C[lang];
      var cups = el.querySelector('.cups'); cups.innerHTML = '';
      if (M.mode !== 'solo') for (var k = 0; k < M.target; k++) cups.appendChild(cupCanvas(k < M.wins[i], 9));
    });
    var k2 = LV.KINDS[M.L.kind] || { zh: '', en: '' };
    $('#lvl').textContent = M.mode === 'solo' ? t('lvl')(M.li + 1, k2[lang]) : t('round')(M.round) + ' · ' + k2[lang];
    $('#shots').hidden = M.mode !== 'solo'; hudShots();
    resize();
  }
  function hudShots() { if (G && G.mode === 'solo') $('#shots').textContent = t('shots')(G.soloShots); }

  // touch pads when the phone is upright
  function layoutPads() {
    var pads = $('#pads');
    if (!G || !G.on || !G.pl || !view.portrait || screen !== 'play') { pads.hidden = true; return; }
    pads.hidden = false; pads.style.height = view.padH + 'px';
    var want = G.pl.filter(function (p) { return p.kind === 'human'; });
    if (pads.querySelectorAll('.pad').length !== want.length || pads.dataset.k !== G.chars.join()) {
      pads.dataset.k = G.chars.join(); pads.innerHTML = '<span class="rot">' + t('rotate') + '</span>';
      want.forEach(function (pl) {
        var b = document.createElement('button'); b.className = 'pad'; b.style.setProperty('--pc', A.char(pl.ch).c);
        b.innerHTML = (G.mode === 'duo' ? (pl.i ? 'P2' : 'P1') : t('go')) + '<small>' + A.char(pl.ch)[lang] + '</small>';
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); b.classList.add('down'); S.unlock(); pl.wantDown = true; });
        var up = function () { b.classList.remove('down'); pl.wantDown = false; };
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
        pads.appendChild(b);
      });
    }
  }

  // ---------- input ----------
  var KEY1 = { KeyW: 1, Space: 1, KeyA: 1, KeyS: 1, KeyD: 1, ShiftLeft: 1, KeyQ: 1 };
  var KEY2 = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Enter: 1, NumpadEnter: 1, KeyL: 1, KeyP: 1, Slash: 1, ShiftRight: 1 };
  function humanFor(side) { // in single-player modes either set of keys drives the one human
    if (!G || !G.on) return null;
    var hs = G.pl.filter(function (p) { return p.kind === 'human'; });
    if (hs.length === 1) return hs[0];
    return hs[side] || null;
  }
  addEventListener('keydown', function (e) {
    if (e.repeat) { if (screen === 'play' && (KEY1[e.code] || KEY2[e.code])) e.preventDefault(); return; }
    S.unlock();
    if (screen === 'play') {
      if (e.code === 'Escape' || e.code === 'KeyP' && G.mode !== 'duo') { togglePause(); e.preventDefault(); return; }
      if (paused) return;
      var pl = KEY1[e.code] ? humanFor(0) : KEY2[e.code] ? humanFor(1) : null;
      if (pl) { pl.wantDown = true; e.preventDefault(); }
    } else if (screen === 'cups' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); cupsNext(); }
    else if (e.code === 'Escape') { var back = document.querySelector('.scr:not([hidden]) [data-back]'); if (back) back.click(); }
  });
  addEventListener('keyup', function (e) {
    if (screen !== 'play') return;
    var pl = KEY1[e.code] ? humanFor(0) : KEY2[e.code] ? humanFor(1) : null;
    if (pl) pl.wantDown = false;
  });
  // touching the court: left half for the left player, right half for the right one (one human: anywhere)
  var touches = {};
  cv.addEventListener('pointerdown', function (e) {
    S.unlock();
    if (screen !== 'play' || paused) return;
    if (view.portrait && e.pointerType !== 'mouse') return; // the big buttons do it when upright
    var hs = G.pl.filter(function (p) { return p.kind === 'human'; });
    var pl = hs.length === 1 ? hs[0] : hs[e.clientX < view.w / 2 ? 0 : 1];
    if (!pl) return;
    touches[e.pointerId] = pl; pl.wantDown = true;
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
  });
  function lift(e) { var pl = touches[e.pointerId]; if (pl) { pl.wantDown = false; delete touches[e.pointerId]; } }
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  addEventListener('blur', function () { if (G) G.pl && G.pl.forEach(function (p) { if (p.kind === 'human') p.wantDown = false; }); if (screen === 'play' && !paused) togglePause(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && screen === 'play' && !paused) togglePause(); });

  // ---------- screens ----------
  function show(id) {
    screen = id;
    $$('.scr').forEach(function (s) { s.hidden = s.id !== id; if (s.id === id) { s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter'); } });
    if (id !== 'play' && id !== 'cups') { $('#hud').hidden = true; }
    if (id === 'play') $$('.scr').forEach(function (s) { s.hidden = true; });
    layoutPads();
  }
  function words() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('title') + (lang === 'zh' ? ' · Boing Hoops' : '');
    $$('[data-t]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-t')); });
    var title = t('title'), cols = ['#ffcf3a', '#ff8fa8', '#5fe0b6', '#5ec4f2', '#ffb340', '#b07cff', '#ff6f61', '#fff', '#ffcf3a', '#5fe0b6', '#ff8fa8'];
    $('#logo').innerHTML = '<span class="l1">' + title.split('').map(function (ch, i) { return ch === ' ' ? ' ' : '<span style="--c:' + cols[i % cols.length] + ';animation-delay:' + (i * 0.09) + 's">' + ch + '</span>'; }).join('') + '</span><span class="l2">' + t('sub') + '</span>';
    $('#keys').innerHTML = touchDev ? t('keysTouch') : t('keysDesk');
    $('#langB').textContent = t('lang');
    sndIcon();
  }
  function sndIcon() {
    $('#musB').innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 17V5l10-2v12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.8" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.8" fill="currentColor"/>' + (S.musicOn ? '' : '<path d="M3 3l18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>') + '</svg>';
    $('#sndB').innerHTML = S.on ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5c1.6 1.8 1.6 5.2 0 7M18.6 6c3 3.3 3 8.7 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  }
  $('#langB').addEventListener('click', function () { lang = lang === 'zh' ? 'en' : 'zh'; store.set('mh_lang', lang); words(); drawModeArt(); S.play('click'); });
  $('#musB').addEventListener('click', function () { S.unlock(); S.music(!S.musicOn); sndIcon(); });
  $('#sndB').addEventListener('click', function () { S.unlock(); S.setOn(!S.on); sndIcon(); S.play('click'); });

  function drawModeArt() {
    var sets = { duo: [['mochi', 'happy'], ['berry', 'happy']], bot: [['mint', 'idle'], ['sky', 'bot']], solo: [['peach', 'happy']] };
    $$('.mode').forEach(function (b) {
      var c = b.querySelector('canvas'), x = c.getContext('2d'), list = sets[b.dataset.mode];
      x.clearRect(0, 0, c.width, c.height);
      if (A.modeArt) { A.modeArt(x, b.dataset.mode, c.width, c.height); return; }
      list.forEach(function (it, i) { var p = portrait(it[0], it[1]); var sz = 170; x.drawImage(p, c.width / 2 - sz / 2 + (list.length > 1 ? (i ? 70 : -70) : 0), c.height - sz - 6, sz, sz); });
    });
  }
  $$('.mode').forEach(function (b) {
    b.addEventListener('click', function () {
      S.unlock(); S.play('click');
      var m = b.dataset.mode;
      if (m === 'solo') openLevels(); else openSetup(m);
    });
  });
  $$('[data-back]').forEach(function (b) { b.addEventListener('click', function () { S.play('click'); toTitle(); }); });

  // character pick
  var setupMode = 'duo';
  function openSetup(m) {
    setupMode = m; show('setup');
    $('#setupT').textContent = m === 'duo' ? t('pickDuo') : t('pickBot');
    renderPick();
  }
  function renderPick() {
    var m = setupMode, box = $('#pick'); box.innerHTML = '';
    var cols = m === 'duo' ? [0, 1] : [0];
    box.style.gridTemplateColumns = cols.length === 1 ? 'minmax(0,420px)' : '';
    box.style.justifyContent = 'center';
    cols.forEach(function (i) {
      var key = 'c' + (i + 1), cur = prefs[key], other = prefs[i ? 'c1' : 'c2'];
      var col = document.createElement('div'); col.className = 'pcol'; col.style.setProperty('--pc', A.char(cur).c);
      var tag = m === 'duo' ? (i ? 'P2' : 'P1') : t('you');
      col.innerHTML = '<div class="who"><i>' + tag + '</i><span class="nm">' + A.char(cur)[lang] + '</span></div><canvas class="hero" width="264" height="224"></canvas><div class="chars"></div><div class="hint">' + (m === 'duo' ? (touchDev ? t(i ? 'p2touch' : 'p1touch') : t(i ? 'p2keys' : 'p1keys')) : '') + '</div>';
      var hero = col.querySelector('.hero'), hx = hero.getContext('2d'); var hp = portrait(cur, 'happy'); hx.drawImage(hp, 32, 0, 200, 200);
      var list = col.querySelector('.chars');
      A.CHARS.forEach(function (C) {
        var b = document.createElement('button'); b.className = 'ch'; b.setAttribute('aria-pressed', C.id === cur); b.setAttribute('aria-label', C[lang]);
        if (m === 'duo' && C.id === other) b.disabled = true;
        b.style.setProperty('--pc', C.c);
        var cc = document.createElement('canvas'); cc.width = cc.height = 96; cc.getContext('2d').drawImage(portrait(C.id), 0, 0, 96, 96); b.appendChild(cc);
        b.addEventListener('click', function () { prefs[key] = C.id; store.set('mh_bh_prefs', prefs); S.play('click'); renderPick(); });
        list.appendChild(b);
      });
      box.appendChild(col);
    });
    // options
    var o = $('#opts'); o.innerHTML = '';
    o.appendChild(segment(t('cupsTo'), [3, 5, 7], prefs.target, function (v) { prefs.target = v; }));
    if (m === 'bot') o.appendChild(segment(t('level'), [0, 1, 2], prefs.lv, function (v) { prefs.lv = v; }, t('lv')));
    $('#startB').textContent = t('start');
  }
  function segment(label, vals, cur, set, names) {
    var l = document.createElement('label'); l.className = 'olab'; l.innerHTML = '<span>' + label + '</span>';
    var sg = document.createElement('span'); sg.className = 'seg';
    vals.forEach(function (v, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = names ? names[i] : v; b.setAttribute('aria-pressed', v === cur);
      b.addEventListener('click', function (e) { e.preventDefault(); set(v); store.set('mh_bh_prefs', prefs); S.play('click'); renderPick(); });
      sg.appendChild(b);
    });
    l.appendChild(sg); return l;
  }
  $('#startB').addEventListener('click', function () {
    S.unlock(); S.play('go');
    var c2 = prefs.c2;
    if (setupMode === 'bot') { var others = A.CHARS.filter(function (C) { return C.id !== prefs.c1; }); c2 = others[Math.floor(Math.random() * others.length)].id; }
    startMatch(setupMode, { c1: prefs.c1, c2: c2, target: prefs.target, lv: prefs.lv });
  });

  // solo levels
  function openLevels() {
    show('levels');
    var g = $('#lgrid'); g.innerHTML = '';
    var tot = 0, got = 0;
    LV.LEVELS.forEach(function (L, i) {
      var st = solo[L.id] || 0; tot += 3; got += st;
      var open = i === 0 || (solo[LV.LEVELS[i - 1].id] || 0) > 0 || DEBUG;
      var b = document.createElement('button'); b.className = 'lv'; b.disabled = !open;
      var T = A.THEMES[L.theme] || A.THEMES.court; b.style.setProperty('--lc', T.bot);
      var k = LV.KINDS[L.kind] || { zh: '', en: '' };
      b.innerHTML = '<span class="n">' + (i + 1) + '</span><span class="k">' + k[lang] + '</span>' + (open ? '<span class="st">' + [1, 2, 3].map(function (n) { return '<span class="' + (n <= st ? 'on' : '') + '">★</span>'; }).join('') + '</span>' : '<svg class="lock" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="3" fill="#fff" stroke="#1f1b3a" stroke-width="2.4"/><path d="M8 10V7.5a4 4 0 018 0V10" fill="none" stroke="#1f1b3a" stroke-width="2.4"/></svg>');
      b.title = open ? L.name[lang] : t('locked');
      b.addEventListener('click', function () { S.unlock(); S.play('click'); startMatch('solo', { c1: prefs.c1, c2: prefs.c2, li: i }); });
      g.appendChild(b);
    });
    $('#prog').textContent = t('stars')(got, tot);
  }

  var paused = false;
  function startMatch(mode, opts) {
    G = new Match(mode, opts); paused = false;
    show('play'); G.start(); resize();
  }
  function toTitle() {
    G = null; paused = false; $('#hud').hidden = true; show('title'); resize();
    if (!demo) startDemo();
  }
  function startDemo() {
    var cs = A.CHARS.map(function (C) { return C.id; }); shuffle(cs);
    demo = new Match('demo', { c1: cs[0], c2: cs[1], target: 99 }); demo.start();
  }

  // between rounds
  var cupsTimer = 0;
  function showCups(M) {
    show('cups'); $('#hud').hidden = true;
    var box = $('#cupbox'); box.innerHTML = '';
    M.pl.forEach(function (pl, i) {
      var C = A.char(M.chars[i]);
      var row = document.createElement('div'); row.className = 'crow'; row.style.setProperty('--pc', C.c);
      var label = M.mode === 'bot' ? (i ? t('cpu') : t('you')) : (i ? 'P2' : 'P1');
      row.innerHTML = '<span class="pt">' + label + '</span><div class="av"></div><div class="cl"></div>';
      var av = row.querySelector('.av'), cc = document.createElement('canvas'), pc = portrait(C.id, M.winner === i ? 'happy' : 'sad'); cc.width = pc.width; cc.height = pc.height; cc.getContext('2d').drawImage(pc, 0, 0); av.appendChild(cc);
      var cl = row.querySelector('.cl');
      for (var k = 0; k < M.target; k++) { var cup = cupCanvas(k < M.wins[i], 40); if (i === M.winner && k === M.wins[i] - 1) cup.className = 'new'; cl.appendChild(cup); }
      box.appendChild(row);
    });
    setTimeout(function () { S.play('cup'); }, 420);
    var over = M.wins.some(function (n) { return n >= M.target; });
    $('#cupNext').textContent = t('nextIn');
    clearTimeout(cupsTimer); cupsTimer = setTimeout(cupsNext, over ? 1900 : 2300);
  }
  function cupsNext() {
    clearTimeout(cupsTimer);
    if (screen !== 'cups' || !G) return;
    if (G.wins.some(function (n) { return n >= G.target; })) { matchOver(); return; }
    show('play'); G.start(); resize();
  }
  $('#cups').addEventListener('pointerdown', function () { cupsNext(); });

  // sheets
  function sheet(html, cls) { var s = $('#sheetIn'); s.className = 'sheet ' + (cls || ''); s.innerHTML = html; show('sheet'); return s; }
  function matchOver() {
    var M = G, w = M.wins[0] >= M.target ? 0 : 1, C = A.char(M.chars[w]);
    var title = M.mode === 'bot' ? (w === 0 ? t('youWin') : t('youLose')) : t('wins')((w ? 'P2 ' : 'P1 ') + C[lang]);
    var st = M.stats;
    var s = sheet('<canvas class="big" width="400" height="340"></canvas><h3>' + title + '</h3>' +
      '<div class="stats">' + ['goals', 'swishes', 'shotsT'].map(function (k, i) { var key = ['goals', 'swish', 'shots'][i]; return '<div class="stat"><b>' + st[0][key] + ' : ' + st[1][key] + '</b><span>' + t(k) + '</span></div>'; }).join('') + '</div>' +
      '<div class="btns"><button class="btn go" data-a="again">' + t('again') + '</button><button class="btn" data-a="change">' + t('change') + '</button><button class="btn" data-a="home">' + t('home') + '</button></div>', 'win');
    var cx = s.querySelector('canvas').getContext('2d'); cx.drawImage(portrait(C.id, 'happy'), 80, -6, 240, 240);
    for (var k = 0; k < M.target; k++) A.trophy(cx, 200 + (k - (M.target - 1) / 2) * 50, 312, 1, true);
    S.play(M.mode === 'bot' && w ? 'lose' : 'win');
    bindSheet(s, { again: function () { startMatch(M.mode, M.opts); }, change: function () { openSetup(M.mode); }, home: toTitle });
  }
  function soloClear(M) {
    var L = M.L, n = M.soloShots, stars = n <= 1 ? 3 : n <= 3 ? 2 : 1;
    var prev = solo[L.id] || 0; if (stars > prev) { solo[L.id] = stars; store.set('mh_bh_solo', solo); }
    var has = M.li + 1 < LV.LEVELS.length;
    var s = sheet('<h3>' + t('clear') + '</h3><div class="stars3">' + [1, 2, 3].map(function (k) { return '<span class="' + (k <= stars ? 'on' : '') + '">★</span>'; }).join('') + '</div><p>' + t('shots')(n) + ' · ' + (stars === 3 ? t('star3') : stars === 2 ? t('star2') : t('star1')) + '</p>' +
      '<div class="btns">' + (has ? '<button class="btn go" data-a="next">' + t('nextLv') + '</button>' : '') + '<button class="btn" data-a="retry">' + t('retry') + '</button><button class="btn" data-a="levels">' + t('levels') + '</button></div>');
    [1, 2, 3].forEach(function (k) { if (k <= stars) setTimeout(function () { S.play('star', { pitch: k }); }, 200 + k * 150); });
    bindSheet(s, { next: function () { startMatch('solo', { c1: M.chars[0], li: M.li + 1 }); }, retry: function () { startMatch('solo', { c1: M.chars[0], li: M.li }); }, levels: function () { G = null; openLevels(); } });
  }
  function togglePause() {
    if (!G) return;
    if (paused) { paused = false; show('play'); G.pl.forEach(function (p) { p.wantDown = false; }); return; }
    paused = true; G.pl.forEach(function (p) { p.wantDown = false; p.hold = false; p.pressT = -1; });
    var s = sheet('<h3>' + t('pause') + '</h3><div class="btns"><button class="btn go" data-a="resume">' + t('resume') + '</button>' +
      (G.mode !== 'solo' ? '<button class="btn" data-a="skip">' + t('skip') + '</button>' : '') +
      '<button class="btn" data-a="restart">' + t(G.mode === 'solo' ? 'retry' : 'restart') + '</button><button class="btn" data-a="home">' + t('home') + '</button></div>' +
      '<div class="toggles"><button class="btn sm" data-a="snd">' + t('sound') + '：' + (S.on ? t('on') : t('off')) + '</button><button class="btn sm" data-a="mus">' + t('music') + '：' + (S.musicOn ? t('on') : t('off')) + '</button><button class="btn sm" data-a="lang">' + t('lang') + '</button></div>');
    var M = G;
    bindSheet(s, {
      resume: togglePause,
      skip: function () { paused = false; show('play'); M.start(); },
      restart: function () { paused = false; startMatch(M.mode, M.opts); },
      home: function () { paused = false; toTitle(); },
      snd: function () { S.setOn(!S.on); paused = false; togglePause(); },
      mus: function () { S.unlock(); S.music(!S.musicOn); paused = false; togglePause(); },
      lang: function () { lang = lang === 'zh' ? 'en' : 'zh'; store.set('mh_lang', lang); words(); hudRound(); paused = false; togglePause(); }
    });
  }
  function bindSheet(s, acts) { s.querySelectorAll('[data-a]').forEach(function (b) { b.addEventListener('click', function () { S.play('click'); acts[b.dataset.a](); }); }); var f = s.querySelector('.btn'); if (f && !touchDev) f.focus({ preventScroll: true }); }
  $('#pauseB').addEventListener('click', function () { S.play('click'); togglePause(); });

  function announce() {}

  // ---------- boot ----------
  addEventListener('resize', resize);
  words(); resize();
  var q = new URLSearchParams(location.search);
  if (q.get('mode')) { // test hook: ?mode=duo|bot|solo&lv=&li=&c1=&c2=
    startMatch(q.get('mode'), { c1: q.get('c1') || 'mochi', c2: q.get('c2') || 'berry', target: +(q.get('target') || 5), lv: +(q.get('bot') || 1), li: +(q.get('li') || 0) });
    if (q.get('li') && q.get('mode') !== 'solo') { G.order = [+q.get('li')].concat(G.order); G.round = 0; G.start(); }
  } else { show('title'); startDemo(); }
  drawModeArt();
  requestAnimationFrame(frame);
  if (DEBUG) window.__bh = { get G() { return G; }, get demo() { return demo; }, P: P, LV: LV, startMatch: startMatch, screen: function () { return screen; } };
})();
