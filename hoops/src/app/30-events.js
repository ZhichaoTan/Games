  // ---------- what the world reported ----------
  function buzz(p) { try { if (navigator.vibrate && touchDev) navigator.vibrate(p); } catch (e) {} }
  function pan(x) { return (x / W) * 2 - 1; }
  function handleEvents(M, evs) {
    var me = M === G;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i], v;
      if (M.guest) noteLocal(M, e);
      if (M.rs) ruleEvent(M, e);
      switch (e.type) {
        case 'hit':
          v = Math.min(1, e.v / 1200);
          if (e.mat === 'pad' || e.mat === 'jelly') { burst(M, e.x, e.y, e.mat === 'pad' ? '#ff5d73' : '#ff8fc0', 10, 280); if (e.part) e.part.flash = 0.35; camShake(M, 0.12, -(e.nx || 0) * 3, -(e.ny || 0) * 3); }
          else if (e.mat === 'bumper') { burst(M, e.x, e.y, '#ffe14d', 14, 340); sparks(M, e.x, e.y, '#fff2a0', 10, 520); shock(M, e.part.x, e.part.y, e.part.rc, '#ffffff', 0.3); camShake(M, 0.2, -(e.nx || 0) * 5, -(e.ny || 0) * 5); hitStop(M, 0.03); }
          else if (e.mat === 'rim') { sparks(M, e.x, e.y, '#ffd9a0', 4 + Math.round(v * 8), 380); }
          else if (e.mat === 'flip') { sparks(M, e.x, e.y, '#ffe9a0', 8 + Math.round(v * 6), 420); camShake(M, 0.1 + v * 0.1, -(e.nx || 0) * 4, -(e.ny || 0) * 4); }
          else if (e.mat === 'critter' || e.mat === 'glove') { burst(M, e.x, e.y, e.mat === 'glove' ? '#ff5d73' : '#ffffff', 8, 260); shock(M, e.x, e.y, 26, '#ffffff', 0.25); }
          else if (e.mat === 'gear') { sparks(M, e.x, e.y, '#ffe9a0', 6 + Math.round(v * 8), 420); }
          else if (e.v > 300) { dust(M, e.x, e.y, e.nx, e.ny, Math.round(3 + v * 6)); }
          if (e.v > 650) camShake(M, 0.06 + v * 0.12, -(e.nx || 0) * v * 4, -(e.ny || 0) * v * 4);
          if (me) S.play(HIT_SND[e.mat] || 'hit', { v: v, pan: pan(e.x) });
          if (e.mat === 'rim' || e.mat === 'board') { var hh = e.hoop || e.ball.inNet || nearestHoop(M, e.x), hi = M.world.hoops.indexOf(hh); if (hi >= 0) { var n = M.nets[hi]; if (e.mat === 'rim') n.rim = Math.min(1, n.rim + 0.4 + v * 0.6); else n.board = Math.min(1, n.board + 0.5 + v); } }
          break;
        case 'net': break; // the cloth feels the ball by itself
        case 'score': if (M.guest) { var gh = M.world.hoops.indexOf(e.hoop); if (gh >= 0) { M.nets[gh].kick(1); M.nets[gh].flash = 1; } if (e.ball.owner >= 0 && !P.counts(e.hoop, e.ball.owner)) wrongHoop(M, e); } else onScore(M, e); break;
        case 'boom':
          camShake(M, 0.75); M.flash = Math.max(M.flash, 0.35); hitStop(M, 0.07); if (me) { buzz(50); M.slow = 0.35; M.slowT = 0.2; }
          for (var k = 0; k < 26; k++) { var a = Math.random() * TAU, s = 200 + Math.random() * 600; M.fx.push({ k: 'fire', x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, r: 10 + Math.random() * 16, g: -200, add: 1 }); }
          shock(M, e.x, e.y, e.R * 0.9, '#ffd23f', 0.45); sparks(M, e.x, e.y, '#ffe9a0', 16, 900);
          for (var k2 = 0; k2 < 10; k2++) { var a2 = Math.random() * TAU; M.fx.push({ k: 'smoke', x: e.x, y: e.y, vx: Math.cos(a2) * 90, vy: Math.sin(a2) * 90 - 40, life: 1.2, max: 1.2, r: 22 + Math.random() * 18, g: -60 }); }
          if (me) S.play('boom', { pan: pan(e.x) });
          if (e.byBall && M.ex.items && !M.guest) M.pl.forEach(function (o) { if (o.i !== e.ball.owner && Math.hypot(o.x - e.x, o.y - 40 - e.y) < 190) daze(M, o, 1.7); }); // a bomb ball next to the other player
          break;
        case 'smash':
          v = e.part.mat; shards(M, e.part, v === 'cookie' ? '#d9954a' : v === 'brick' ? '#c65a45' : v === 'glass' ? 'rgba(200,240,255,.9)' : '#d99a55', 14); camShake(M, 0.15);
          if (v === 'cookie' || v === 'brick') { puff(M, e.x, e.y, v === 'cookie' ? 'rgba(255,226,170,.9)' : 'rgba(255,200,180,.8)', 8); if (me) S.play(v === 'cookie' ? 'crumble' : 'brick', { pan: pan(e.x) }); }
          break;
        case 'shatter': shards(M, e.part, 'rgba(200,240,255,.9)', 22); sparks(M, e.x, e.y, '#e6faff', 10, 500); camShake(M, 0.25); hitStop(M, 0.04); if (me) S.play('shatter', { pan: pan(e.x) }); break;
        case 'crack': if (me) S.play('crack'); if (e.x != null && e.part) shards(M, { x: e.x, y: e.y, hw: 8, hh: 8 }, e.part.mat === 'brick' ? '#c65a45' : '#ffffff', 4); break;
        case 'pop':
          var col = A.balloonCol(e.part.d || {});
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
          var pl = M.pl[e.blob.i]; if (M.any && exBonk(M, e)) break; // the switches: a header, or a long daze
          if (pl) { pl.mood = 'dizzy'; pl.moodT = 1.3; pl.sq = 0.6; pl.earV += 8; }
          stars(M, e.blob.x, e.blob.y - 70); camShake(M, 0.12);
          if (me) S.play('bonk', { pan: pan(e.blob.x) });
          if (pl && pl.kind === 'bot') botReact(M, 'bonk');
          break;
        case 'clash':
          burst(M, e.x, e.y, '#ffffff', 8, 260); sparks(M, e.x, e.y, '#ffffff', 6, 400); camShake(M, 0.15);
          if (e.big && e.who >= 0) { shock(M, e.x, e.y, 40, A.char(M.chars[e.who] || 'mochi').c, 0.35); camShake(M, 0.12, (e.big.vx > 0 ? 3 : -3), 0); }
          if (me) S.play(e.big ? 'bigball' : 'clash', { pan: pan(e.x), v: Math.min(1, e.v / 1200) }); break;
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
        // the gadgets, balls, hoops, worlds and rules of the later chapters
        case 'punch': puff(M, e.x, e.y - 20, 'rgba(255,255,255,.85)', 6); if (me) S.play('punch', { pan: pan(e.x) }); break;
        case 'shut': if (me) S.play('gate'); camShake(M, 0.08); break;
        case 'inbub': ring(M, e.x, e.y, 44, '#ffffff', 0.3); if (me) S.play('inbub', { pan: pan(e.x) }); break;
        case 'burst': burst(M, e.x, e.y, '#d8f4ff', 14, 300); ring(M, e.x, e.y, 40, '#ffffff', 0.25); if (me) S.play('pop', { pan: pan(e.x) }); break;
        case 'suck': puff(M, e.x, e.y, 'rgba(255,255,255,.75)', 5); if (me) S.play('suck', { pan: pan(e.x) }); break;
        case 'spit':
          for (var q1 = 0; q1 < 8; q1++) { var b1 = Math.atan2(e.ny, e.nx) + (Math.random() - 0.5) * 0.9, u1 = 120 + Math.random() * 260; M.fx.push({ k: 'puff', x: e.x, y: e.y, vx: Math.cos(b1) * u1, vy: Math.sin(b1) * u1, life: 0.45, max: 0.45, r: 6 + Math.random() * 8, col: 'rgba(255,255,255,.85)', g: -40 }); }
          camShake(M, 0.1, -e.nx * 3, -e.ny * 3); if (me) S.play('spit', { pan: pan(e.x) }); break;
        case 'ring': shock(M, e.x, e.y, 46, '#8fe9ff', 0.35); sparks(M, e.x, e.y, e.part.d.look === 'fire' ? '#ffb347' : '#bff4ff', 16, 640); camShake(M, 0.14, Math.cos(e.a) * 5, Math.sin(e.a) * 5); if (me) S.play('ring', { pan: pan(e.x) }); break;
        case 'size': ring(M, e.x, e.y, 60, e.up ? '#ffcf3a' : '#7fe3ff', 0.35); sparks(M, e.x, e.y, '#ffffff', 10, 320); if (me) S.play('size', { up: e.up, pan: pan(e.x) }); break;
        case 'split': shock(M, e.x, e.y, 54, '#ffcf3a', 0.35); sparks(M, e.x, e.y, '#fff2a0', 14, 520); if (me) S.play('split', { pan: pan(e.x) }); break;
        case 'swallow':
          for (var q2 = 0; q2 < 14; q2++) { var b2 = Math.random() * TAU, r2 = 40 + Math.random() * 40; M.fx.push({ k: 'dot', x: e.x + Math.cos(b2) * r2, y: e.y + Math.sin(b2) * r2, vx: -Math.cos(b2) * r2 * 2.4, vy: -Math.sin(b2) * r2 * 2.4, life: 0.4, max: 0.4, r: 3 + Math.random() * 3, col: Math.random() < 0.5 ? '#c9a3ff' : '#ffffff', g: 0 }); }
          delete M.trails[e.ball.id]; if (me) S.play('swallow', { pan: pan(e.x) }); break;
        case 'grab': ring(M, e.x, e.y, 46, '#ffffff', 0.3); if (me) S.play(e.part.d.look === 'eagle' ? 'eagle' : 'inbub', { pan: pan(e.x) }); break;
        case 'letgo': puff(M, e.x, e.y, 'rgba(255,255,255,.7)', 4); break;
        case 'flap': puff(M, e.x, e.y + 16, 'rgba(255,255,255,.85)', 5); if (me) S.play('flap', { pan: pan(e.x) }); break;
        case 'lamp': shock(M, e.x, e.y, 60, '#ffe27a', 0.45); sparks(M, e.x, e.y, '#fff2a0', 16, 480); camShake(M, 0.12); if (me) S.play('lamp', { pan: pan(e.x) }); break;
        case 'unlock': shock(M, e.x, e.y, 110, '#ffe27a', 0.6); sparks(M, e.x, e.y, '#fff2a0', 22, 640); camShake(M, 0.25); pushText(M, t('openNow'), e.x, clamp(e.y - 100, 130, H - 120), '#ffe14d', 50, 1.3, 'big'); if (me) S.play('unlock'); break;
        case 'paint': burst(M, e.x, e.y, A.char(M.chars[e.who] || 'mochi').c, 18, 360); ring(M, e.x, e.y, 40, '#ffffff', 0.25); camShake(M, 0.1, 0, 3); if (me) S.play('paint', { pan: pan(e.x) }); break;
        case 'hurt':
          burst(M, e.x, e.y, '#c58bff', 16, 420); shock(M, e.x, e.y, 60, '#ffffff', 0.3); camShake(M, 0.3); hitStop(M, 0.05);
          pushText(M, e.left > 0 ? t('hitT') : t('bossDown'), e.part.x, e.part.y - e.part.rc - 34, '#ffe14d', e.left > 0 ? 42 : 58, 0.9, 'pop'); if (me) S.play(e.left > 0 ? 'hurt' : 'bossdown', { pan: pan(e.x) }); break;
        case 'star': burst(M, e.x, e.y, '#ffe14d', 16, 380); sparks(M, e.x, e.y, '#fff7c2', 12, 520); pushText(M, '+1', e.x, e.y - 40, '#ffe14d', 44, 0.8, 'pop'); if (me) S.play('starget', { pan: pan(e.x) }); break;
        case 'wrap': ring(M, clamp(e.x0, 6, W - 6), clamp(e.y0, 6, H - 6), 40, '#8fe9ff', 0.3); ring(M, clamp(e.x, 6, W - 6), clamp(e.y, 6, H - 6), 40, '#8fe9ff', 0.3); delete M.trails[e.ball.id]; if (me) S.play('wrap', { pan: pan(e.x) }); break;
        case 'bigback': puff(M, e.ball.x, 40, 'rgba(255,255,255,.8)', 8); break;
        case 'slip': var ps = M.pl[e.blob.i]; if (ps) { ps.mood = 'surprised'; ps.moodT = 1.6; ps.hold = false; ps.fallT = 0; } pushText(M, t('slipT'), e.x, e.y - 110, '#c4f0ff', 42, 1.1, 'pop'); if (me) S.play('slip', { pan: pan(e.x) }); break;
        case 'back': var pb = M.pl[e.blob.i]; if (pb) { pb.hop = 240; pb.hopV = -100; pb.fallT = 0; pb.mood = 'dizzy'; pb.moodT = 0.8; } break;
        case 'steal': passBall(M, e.ball, e.from, e.who); ring(M, e.x, e.y, 46, A.char(M.chars[e.who] || 'mochi').c, 0.35); pushText(M, t('stealT'), e.x, e.y - 60, A.char(M.chars[e.who] || 'mochi').c, 40, 0.9, 'pop'); if (me) S.play('steal', { pan: pan(e.x) }); break;
        case 'item': if (M.guest) { M.xs.eaten = e.item.id; M.xs.eatT = M.world.t; } else if (M.phase === 'live') giveItem(M, e.ball.owner, e.item.k, e.x, e.y); break;
        case 'gold': shock(M, e.x, e.y, 90, '#ffd23f', 0.5); sparks(M, e.x, e.y, '#fff2a0', 24, 760); M.xs.goldT = M.world.t; if (M.phase === 'live' && !M.guest) roundWin(M, e.ball.owner, 'gold', e.x, e.y); break;
        case 'gone':
          if (e.sunk) { for (var k6 = 0; k6 < 7; k6++) M.fx.push({ k: 'bubble', x: e.ball.x + (Math.random() - 0.5) * 30, y: e.ball.y, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 90, life: 0.8 + Math.random() * 0.4, max: 1.2, r: 3 + Math.random() * 5, g: -60 }); if (me) S.play('sink', { pan: pan(e.ball.x) }); }
          else if (e.ball && !e.ball.scored && !e.out) puff(M, e.ball.x, e.ball.y, 'rgba(255,255,255,.85)', 10);
          if (e.ball && e.ball.owner >= 0 && e.ball.rimmed && !e.ball.scored && M.phase === 'live' && M.world.t - M.closeT > 1.2) nearMiss(M, e.ball);
          delete M.trails[e.ball.id];
          break;
      }
    }
  }
  var HIT_SND = { rim: 'rim', board: 'board', pad: 'pad', jelly: 'jelly', bumper: 'bumper', glass: 'crack', flip: 'flip', cookie: 'cookie', brick: 'crack', gear: 'gear', critter: 'critter', glove: 'glove', lamp: 'lamphit', paint: 'jelly', lid: 'lid', flap: 'trapdoor' };
  // a ball changes hands in the air (a steal, a header)
  function passBall(M, b, from, to) {
    var a = M.pl[from], q = M.pl[to];
    if (a && a.ball && Math.floor(a.ball.id) === Math.floor(b.id)) a.ball = null;
    if (q && (!q.ball || q.ball.dead)) q.ball = b;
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

  function wrongHoop(M, e) { if (M === G) S.play('close', { pan: pan(e.x) }); if (M.phase === 'live') pushText(M, t('wrongHoop'), e.x, e.y - 90, '#ffe9a8', 38, 1.1, 'close'); }
  function onScore(M, e) {
    var b = e.ball, who = b.owner, me = M === G;
    var hi = M.world.hoops.indexOf(e.hoop); if (hi >= 0) { M.nets[hi].kick(1.4); M.nets[hi].flash = 1; }
    if (who < 0) { if (me) S.play('swish', { pan: pan(e.x) }); return; } // a loose ball: nobody's basket
    if (!P.counts(e.hoop, who)) { // the other player's own hoop
      wrongHoop(M, e); return;
    }
    if (M.rs && ruleScore(M, e, who)) { if (M.phase === 'live' || M.phase === 'goal') { M.stats[who].goals++; if (e.swish) M.stats[who].swish++; } return; }
    var kind = e.swish ? 'swish' : e.pads ? (e.pads > 1 ? 'combo' : 'boing') : e.board ? 'bank' : 'score';
    if (b.age > 2.4 && kind === 'score') kind = 'combo';
    var dist = Math.abs(M.pl[who] ? M.pl[who].x - e.x : 0);
    if (kind === 'score' && dist > 760) kind = 'far';
    if (M.phase === 'buzz') kind = 'buzzer';
    var pts = e.hoop.d.pts || 1; // a golden hoop counts double
    if (pts > 1) { kind = 'golden'; M.goldHoop = true; }
    goalFx(M, e.x, e.y, who, kind);
    if (me) buzz([30, 40, 60]);
    if (M.winner >= 0 || (M.phase !== 'live' && M.phase !== 'buzz')) { if (me) S.play('swish', { pan: pan(e.x) }); return; }
    M.stats[who].goals++; if (e.swish) M.stats[who].swish++;
    if (M.mode === 'blitz') { blitzScore(M, e, kind); return; }
    if (M.mode !== 'solo' && me) M.wins[who] = Math.min(M.target, M.wins[who] + pts);
    if (M.mode === 'net' && !M.guest) NET.send({ t: 'goal', who: who, kind: kind, x: e.x, y: e.y, wins: M.wins, stats: M.stats });
    goal(M, who, kind, e.x, e.y);
  }
  // the light, the confetti and the camera of a basket (run on the guest too)
  function goalFx(M, x, y, who, kind) {
    var C = A.char(M.chars[who] || 'mochi');
    confetti(M, x, y, M.mode === 'blitz' ? 40 : 80);
    shock(M, x, y + 12, 70, '#ffffff', 0.5); shock(M, x, y + 12, 120, C.c, 0.7);
    sparks(M, x, y + 10, '#fff4c0', 18, 700);
    M.fx.push({ k: 'rays', x: x, y: y + 10, life: 1.3, max: 1.3, r: 300, col: kind === 'swish' || kind === 'buzzer' || kind === 'golden' || kind === 'gold' ? '#fff1a8' : '#ffffff', add: 1 });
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
    M.pl.forEach(function (o) { o.stun = o.ice = o.spin = 0; if (o.i !== who) { o.mood = 'sad'; o.moodT = 9; } o.wantDown = o.kind === 'human' ? o.wantDown : false; o.hold = false; o.plan = null; });
    var big = { score: t('score'), swish: t('swish'), bank: t('bank'), boing: t('boing'), combo: t('combo'), far: t('far'), buzzer: t('buzzer'), golden: t('goldenT'), gold: t('goldWin'), rule: M.rs && t('ruleWin')[M.rs.k] }[kind] || t('score');
    pushText(M, big, W / 2, 250, kind === 'score' ? '#ffffff' : '#ffe14d', 112, 1.7, 'big');
    // a winning streak
    if (M.mode !== 'solo') {
      if (M.streak.who === who) M.streak.n++; else { M.streak.who = who; M.streak.n = 1; }
      if (M.streak.n >= 2) pushText(M, M.streak.n >= 3 ? t('onFire') : t('streak')(M.streak.n), W / 2, 340, '#ff9a3d', 40, 1.5, 'tag');
      if (pl) pl.fire = M.streak.n >= 3 ? 1 : M.streak.n >= 2 ? 0.55 : 0;
      M.pl.forEach(function (o) { if (o.i !== who) o.fire = 0; });
    }
    if (M.mode !== 'solo' && x != null) { // the trophy flies to the winner's score
      M.cupFly = { x: x, y: y, who: who, t: -0.55, dur: 0.7, done: false, n: kind === 'golden' && M.wins[who] > 1 ? 2 : 1 };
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
    var mult = Math.max(1, Math.min(5, M.chain)), pts = 100 * mult * (e.hoop.d.pts || 1) + (kind === 'buzzer' ? 100 : 0);
    M.score += pts; M.baskets++; M.maxMult = Math.max(M.maxMult || 1, mult);
    if (e.swish) { M.swishes++; M.clock += 2; pushText(M, t('plusT')(2), e.x, e.y - 150, '#7fffc4', 34, 1.1, 'pop'); if (M === G) S.play('bonus'); }
    pushText(M, '+' + pts, e.x, e.y - 100, '#ffffff', 46, 1.0, 'pop');
    if (mult >= 2) pushText(M, t('comboT')(mult), W / 2, 200, '#ff9a3d', 52, 1.0, 'big');
    var big = { swish: t('swish'), bank: t('bank'), boing: t('boing'), combo: t('combo'), far: t('far'), buzzer: t('buzzer'), golden: t('goldenT') }[kind];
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
