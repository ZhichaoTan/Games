  // ---------- what the world reported ----------
  function buzz(p) { try { if (navigator.vibrate && touchDev) navigator.vibrate(p); } catch (e) {} }
  function pan(x) { return (x / W) * 2 - 1; }
  function handleEvents(M, evs) {
    var me = M === G;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i], v;
      switch (e.type) {
        case 'hit':
          v = Math.min(1, e.v / 1200);
          if (e.mat === 'pad' || e.mat === 'jelly') { burst(M, e.x, e.y, e.mat === 'pad' ? '#ff5d73' : '#ff8fc0', 10, 280); if (e.part) e.part.flash = 0.35; camShake(M, 0.12, -(e.nx || 0) * 3, -(e.ny || 0) * 3); }
          else if (e.mat === 'bumper') { burst(M, e.x, e.y, '#ffe14d', 14, 340); sparks(M, e.x, e.y, '#fff2a0', 10, 520); shock(M, e.part.x, e.part.y, e.part.rc, '#ffffff', 0.3); camShake(M, 0.2, -(e.nx || 0) * 5, -(e.ny || 0) * 5); hitStop(M, 0.03); }
          else if (e.mat === 'rim') { sparks(M, e.x, e.y, '#ffd9a0', 4 + Math.round(v * 8), 380); }
          else if (e.mat === 'flip') { sparks(M, e.x, e.y, '#ffe9a0', 8 + Math.round(v * 6), 420); camShake(M, 0.1 + v * 0.1, -(e.nx || 0) * 4, -(e.ny || 0) * 4); }
          else if (e.v > 300) { dust(M, e.x, e.y, e.nx, e.ny, Math.round(3 + v * 6)); }
          if (e.v > 650) camShake(M, 0.06 + v * 0.12, -(e.nx || 0) * v * 4, -(e.ny || 0) * v * 4);
          if (me) S.play(e.mat === 'rim' ? 'rim' : e.mat === 'board' ? 'board' : e.mat === 'pad' ? 'pad' : e.mat === 'jelly' ? 'jelly' : e.mat === 'bumper' ? 'bumper' : e.mat === 'glass' ? 'crack' : e.mat === 'flip' ? 'flip' : 'hit', { v: v, pan: pan(e.x) });
          if (e.mat === 'rim' || e.mat === 'board') { var hh = e.hoop || e.ball.inNet || nearestHoop(M, e.x), hi = M.world.hoops.indexOf(hh); if (hi >= 0) { var n = M.nets[hi]; if (e.mat === 'rim') n.rim = Math.min(1, n.rim + 0.4 + v * 0.6); else n.board = Math.min(1, n.board + 0.5 + v); } }
          break;
        case 'net': break; // the cloth feels the ball by itself
        case 'score': if (M.guest) { var gh = M.world.hoops.indexOf(e.hoop); if (gh >= 0) { M.nets[gh].kick(1); M.nets[gh].flash = 1; } } else onScore(M, e); break;
        case 'boom':
          camShake(M, 0.75); M.flash = Math.max(M.flash, 0.35); hitStop(M, 0.07); if (me) { buzz(50); M.slow = 0.35; M.slowT = 0.2; }
          for (var k = 0; k < 26; k++) { var a = Math.random() * TAU, s = 200 + Math.random() * 600; M.fx.push({ k: 'fire', x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, r: 10 + Math.random() * 16, g: -200, add: 1 }); }
          shock(M, e.x, e.y, e.R * 0.9, '#ffd23f', 0.45); sparks(M, e.x, e.y, '#ffe9a0', 16, 900);
          for (var k2 = 0; k2 < 10; k2++) { var a2 = Math.random() * TAU; M.fx.push({ k: 'smoke', x: e.x, y: e.y, vx: Math.cos(a2) * 90, vy: Math.sin(a2) * 90 - 40, life: 1.2, max: 1.2, r: 22 + Math.random() * 18, g: -60 }); }
          if (me) S.play('boom', { pan: pan(e.x) });
          break;
        case 'smash': shards(M, e.part, '#d99a55', 14); camShake(M, 0.15); break;
        case 'shatter': shards(M, e.part, 'rgba(200,240,255,.9)', 22); sparks(M, e.x, e.y, '#e6faff', 10, 500); camShake(M, 0.25); hitStop(M, 0.04); if (me) S.play('shatter', { pan: pan(e.x) }); break;
        case 'crack': if (me) S.play('crack'); break;
        case 'pop':
          var col = (e.part.d && e.part.d.color) || '#ff9a2e';
          burst(M, e.x, e.y, col, 16, 320); ring(M, e.x, e.y, 34, '#ffffff', 0.25); camShake(M, 0.1);
          if (me) S.play('pop', { pan: pan(e.x) });
          break;
        case 'drop': if (me) S.play('drop'); break;
        case 'warp':
          ring(M, e.x, e.y, 40, '#c9a3ff', 0.3); ring(M, e.x2, e.y2, 40, '#c9a3ff', 0.3); sparks(M, e.x2, e.y2, '#e2ccff', 8, 300);
          if (me) S.play('warp', { pan: pan(e.x2) });
          break;
        case 'press': camShake(M, 0.15); burst(M, e.part.x, e.part.y, '#ff4d6d', 8, 200); if (me) { S.play('press'); setTimeout(function () { S.play('gate'); }, 120); } break;
        case 'bonk':
          var pl = M.pl[e.blob.i]; if (pl) { pl.mood = 'dizzy'; pl.moodT = 1.3; pl.sq = 0.6; pl.earV += 8; }
          stars(M, e.blob.x, e.blob.y - 70); camShake(M, 0.12);
          if (me) S.play('bonk', { pan: pan(e.blob.x) });
          if (pl && pl.kind === 'bot') botReact(M, 'bonk');
          break;
        case 'clash': burst(M, e.x, e.y, '#ffffff', 8, 260); sparks(M, e.x, e.y, '#ffffff', 6, 400); camShake(M, 0.15); if (me) S.play('clash', { pan: pan(e.x) }); break;
        // the gadgets added on 2026-12-21
        case 'splash':
          v = Math.min(1, e.v / 1300);
          var wc = waterCol(M);
          for (var k3 = 0; k3 < 10 + Math.round(v * 14); k3++) { var a3 = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, s3 = (160 + Math.random() * 380) * (0.5 + v); M.fx.push({ k: 'dot', x: e.x + (Math.random() - 0.5) * 30, y: e.y, vx: Math.cos(a3) * s3, vy: Math.sin(a3) * s3, life: 0.5 + Math.random() * 0.3, max: 0.8, r: 3 + Math.random() * 4, col: Math.random() < 0.5 ? '#ffffff' : wc, g: 1300 }); }
          M.fx.push({ k: 'ripple', x: e.x, y: e.y + 4, r: 70 + v * 40, col: '#ffffff', life: 0.7, max: 0.7 }); M.fx.push({ k: 'ripple', x: e.x, y: e.y + 4, r: 40 + v * 30, col: '#ffffff', life: 0.5, max: 0.5 });
          if (v > 0.4) camShake(M, 0.08 + v * 0.1, 0, 3 * v);
          if (me) S.play('splash', { v: v, pan: pan(e.x) });
          var plw = M.pl[e.ball.owner]; if (plw && plw.mood === 'idle' && M.phase === 'live') { plw.mood = 'surprised'; plw.moodT = 0.8; }
          break;
        case 'load': puff(M, e.x, e.y, 'rgba(255,255,255,.8)', 6); ring(M, e.x, e.y, e.part.rc, '#ffe9a0', 0.25); if (me) S.play('load', { pan: pan(e.x) }); break;
        case 'fire':
          var fa = e.a, fx0 = e.x, fy0 = e.y;
          for (var k4 = 0; k4 < 12; k4++) { var a4 = fa + (Math.random() - 0.5) * 0.9, s4 = 160 + Math.random() * 420; M.fx.push({ k: 'fire', x: fx0, y: fy0, vx: Math.cos(a4) * s4, vy: Math.sin(a4) * s4, life: 0.25 + Math.random() * 0.2, max: 0.45, r: 8 + Math.random() * 9, g: -120, add: 1 }); }
          for (var k5 = 0; k5 < 6; k5++) { var a5 = fa + (Math.random() - 0.5) * 1.4; M.fx.push({ k: 'smoke', x: fx0, y: fy0, vx: Math.cos(a5) * 70, vy: Math.sin(a5) * 70 - 30, life: 0.9, max: 0.9, r: 12 + Math.random() * 10, g: -50 }); }
          sparks(M, fx0, fy0, '#fff2a0', 10, 600); shock(M, fx0, fy0, 40, '#ffffff', 0.25);
          camShake(M, 0.28, -Math.cos(fa) * 7, -Math.sin(fa) * 7); hitStop(M, 0.03);
          if (me) { S.play('fire', { pan: pan(fx0) }); buzz(18); }
          break;
        case 'spike':
          var C2 = A.char(M.chars[e.ball.owner] || 'mochi');
          // the ball pops: bits of rubber fly off, a flash, and a little word
          shards(M, { x: e.bx, y: e.by, hw: 12, hh: 12 }, '#f2873a', 9); burst(M, e.bx, e.by, C2.c, 12, 330); burst(M, e.bx, e.by, '#ffffff', 8, 260);
          shock(M, e.bx, e.by, 34, '#ffffff', 0.3); sparks(M, e.x, e.y, '#ffffff', 8, 420);
          pushText(M, t('popW'), e.bx, e.by - 44, '#ffffff', 34, 0.75, 'pop');
          camShake(M, 0.14, e.nx * 3, e.ny * 3); hitStop(M, 0.03); delete M.trails[e.ball.id];
          if (me) S.play('spike', { pan: pan(e.x) });
          var pls = M.pl[e.ball.owner]; if (pls && M.phase === 'live') { pls.mood = 'surprised'; pls.moodT = 0.9; }
          break;
        case 'hop':
          puff(M, e.x0, e.y0, 'rgba(255,255,255,.9)', 10); ring(M, e.x0, e.y0, 50, '#ffffff', 0.3);
          sparks(M, e.x, e.y, '#fff2a0', 12, 360); shock(M, e.x, e.y, 60, '#ffffff', 0.35);
          if (me) S.play('hop', { pan: pan(e.x) });
          break;
        case 'gone':
          if (e.sunk) { for (var k6 = 0; k6 < 7; k6++) M.fx.push({ k: 'bubble', x: e.ball.x + (Math.random() - 0.5) * 30, y: e.ball.y, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 90, life: 0.8 + Math.random() * 0.4, max: 1.2, r: 3 + Math.random() * 5, g: -60 }); if (me) S.play('sink', { pan: pan(e.ball.x) }); }
          else if (e.ball && !e.ball.scored && !e.out) puff(M, e.ball.x, e.ball.y, 'rgba(255,255,255,.85)', 10);
          if (e.ball && e.ball.rimmed && !e.ball.scored && M.phase === 'live' && M.world.t - M.closeT > 1.2) nearMiss(M, e.ball);
          delete M.trails[e.ball.id];
          break;
      }
    }
  }
  var WATER_FX = { court: '#8fdcff', lime: '#94e8d8', peach: '#a9dcf7', night: '#64efff', ice: '#c4f0ff', space: '#a8f5cf', beach: '#79e6f2' };
  function waterCol(M) { return WATER_FX[M.L.theme] || '#8fdcff'; }
  function nearestHoop(M, x) { var best = null, bd = 1e9; M.world.hoops.forEach(function (h) { var d = Math.abs(h.x - x); if (d < bd) { bd = d; best = h; } }); return best; }
  function hitStop(M, s) { if (!reduceMotion && M.mode !== 'demo') M.stopT = Math.max(M.stopT || 0, s); }
  // the ball touched the rim and still went out
  function nearMiss(M, b) {
    M.closeT = M.world.t;
    var h = nearestHoop(M, b.x) || { x: W / 2, y: H / 2 };
    pushText(M, t('close'), clamp(h.x, 180, W - 180), clamp(h.y - 90, 130, H - 120), '#ffe9a8', 40, 1.1, 'close');
    var pl = M.pl[b.owner]; if (pl && pl.mood === 'idle') { pl.mood = 'worried'; pl.moodT = 1.0; }
    if (M === G) S.play('ooh', { pan: pan(h.x) });
    M.excite = Math.max(M.excite, 0.35);
    if (pl && pl.kind !== 'bot') botReact(M, 'theyClose');
  }

  function onScore(M, e) {
    var b = e.ball, who = b.owner, me = M === G;
    var hi = M.world.hoops.indexOf(e.hoop); if (hi >= 0) { M.nets[hi].kick(1.4); M.nets[hi].flash = 1; }
    var kind = e.swish ? 'swish' : e.pads ? (e.pads > 1 ? 'combo' : 'boing') : e.board ? 'bank' : 'score';
    if (b.age > 2.4 && kind === 'score') kind = 'combo';
    var dist = Math.abs(M.pl[who] ? M.pl[who].x - e.x : 0);
    if (kind === 'score' && dist > 760) kind = 'far';
    if (M.phase === 'buzz') kind = 'buzzer';
    goalFx(M, e.x, e.y, who, kind);
    if (me) buzz([30, 40, 60]);
    if (M.winner >= 0 || (M.phase !== 'live' && M.phase !== 'buzz')) { if (me) S.play('swish', { pan: pan(e.x) }); return; }
    M.stats[who].goals++; if (e.swish) M.stats[who].swish++;
    if (M.mode === 'blitz') { blitzScore(M, e, kind); return; }
    if (M.mode !== 'solo' && me) M.wins[who]++;
    if (M.mode === 'net' && !M.guest) NET.send({ t: 'goal', who: who, kind: kind, x: e.x, y: e.y, wins: M.wins, stats: M.stats });
    goal(M, who, kind, e.x, e.y);
  }
  // the light, the confetti and the camera of a basket (run on the guest too)
  function goalFx(M, x, y, who, kind) {
    var C = A.char(M.chars[who] || 'mochi');
    confetti(M, x, y, M.mode === 'blitz' ? 40 : 80);
    shock(M, x, y + 12, 70, '#ffffff', 0.5); shock(M, x, y + 12, 120, C.c, 0.7);
    sparks(M, x, y + 10, '#fff4c0', 18, 700);
    M.fx.push({ k: 'rays', x: x, y: y + 10, life: 1.3, max: 1.3, r: 300, col: kind === 'swish' || kind === 'buzzer' ? '#fff1a8' : '#ffffff', add: 1 });
    camShake(M, M.mode === 'blitz' ? 0.3 : 0.45, 0, 6);
    hitStop(M, M.mode === 'blitz' ? 0.05 : 0.09);
    camFocus(M, x, y + 24, M.mode === 'blitz' ? 1.12 : 1.26, M.mode === 'blitz' ? 0.5 : 1.0);
    M.flash = Math.max(M.flash, 0.14); M.excite = 1;
  }
  // the round is won: slow motion, the big word, the faces (also run on the guest when the host says so)
  function goal(M, who, kind, x, y) {
    var me = M === G;
    M.winner = who; M.phase = 'goal'; M.pt = 0; M.slow = 0.25; M.slowT = 0.85; M.kind = kind; M.goalReal = 0;
    var pl = M.pl[who]; if (pl) { pl.mood = 'happy'; pl.moodT = 9; pl.hopV = 760; pl.earV += 10; }
    M.pl.forEach(function (o) { if (o.i !== who) { o.mood = 'sad'; o.moodT = 9; } o.wantDown = o.kind === 'human' ? o.wantDown : false; o.hold = false; o.plan = null; });
    var big = { score: t('score'), swish: t('swish'), bank: t('bank'), boing: t('boing'), combo: t('combo'), far: t('far'), buzzer: t('buzzer') }[kind] || t('score');
    pushText(M, big, W / 2, 250, kind === 'score' ? '#ffffff' : '#ffe14d', 112, 1.7, 'big');
    // a winning streak
    if (M.mode !== 'solo') {
      if (M.streak.who === who) M.streak.n++; else { M.streak.who = who; M.streak.n = 1; }
      if (M.streak.n >= 2) pushText(M, M.streak.n >= 3 ? t('onFire') : t('streak')(M.streak.n), W / 2, 340, '#ff9a3d', 40, 1.5, 'tag');
      if (pl) pl.fire = M.streak.n >= 3 ? 1 : M.streak.n >= 2 ? 0.55 : 0;
      M.pl.forEach(function (o) { if (o.i !== who) o.fire = 0; });
    }
    if (M.mode !== 'solo' && x != null) { // the trophy flies to the winner's score
      M.cupFly = { x: x, y: y, who: who, t: -0.55, dur: 0.7, done: false };
    }
    if (me) {
      S.play('swish'); S.play('score'); setTimeout(function () { S.play('cheer'); }, 120);
      if (M.streak.n >= 2 && M.mode !== 'solo') setTimeout(function () { S.play('streak'); }, 380);
      if (M.mode === 'bot') botReact(M, who === 1 ? 'iScored' : 'theyScored');
    }
  }
  // the 60-second rush: points, the combo, a bonus for a swish, then the next court
  function blitzScore(M, e, kind) {
    var quick = M.courtShots <= 2; // in with the first or second throw on this court: the combo goes on
    M.chain = quick ? M.chain + 1 : 0;
    var mult = Math.max(1, Math.min(5, M.chain)), pts = 100 * mult + (kind === 'buzzer' ? 100 : 0);
    M.score += pts; M.baskets++; M.maxMult = Math.max(M.maxMult || 1, mult);
    if (e.swish) { M.swishes++; M.clock += 2; pushText(M, t('plusT')(2), e.x, e.y - 150, '#7fffc4', 34, 1.1, 'pop'); if (M === G) S.play('bonus'); }
    pushText(M, '+' + pts, e.x, e.y - 100, '#ffffff', 46, 1.0, 'pop');
    if (mult >= 2) pushText(M, t('comboT')(mult), W / 2, 200, '#ff9a3d', 52, 1.0, 'big');
    var big = { swish: t('swish'), bank: t('bank'), boing: t('boing'), combo: t('combo'), far: t('far'), buzzer: t('buzzer') }[kind];
    if (big) pushText(M, big, W / 2, 290, '#ffe14d', 64, 0.9, 'big');
    var pl = M.pl[0]; if (pl) { pl.mood = 'happy'; pl.moodT = 2; pl.hopV = 640; pl.earV += 8; pl.fire = M.chain >= 3 ? 1 : M.chain >= 2 ? 0.55 : 0; }
    M.winner = 0; M.goalReal = 0; M.slow = 0.4; M.slowT = 0.35;
    M.phase = M.phase === 'buzz' ? 'over' : 'goal'; M.pt = 0;
    if (M === G) { S.play('swish'); S.play('score'); if (mult >= 2) S.play('streak'); hudBlitz(true); }
  }
  function blitzTimeUp(M) {
    var flying = M.pl[0] && M.pl[0].ball && !M.pl[0].ball.dead && !M.pl[0].ball.scored;
    M.pl.forEach(function (p) { p.hold = false; p.wantDown = false; });
    if (flying) { M.phase = 'buzz'; M.pt = 0; M.buzzT = 0; }
    else { M.phase = 'over'; M.pt = 0; }
    M.clock = 0; M.goalReal = 0;
    pushText(M, t('timeUp'), W / 2, 260, '#ff6f61', 104, 1.6, 'big');
    S.play('buzzer'); camShake(M, 0.3);
    hudBlitz(true);
  }
