  // ---------- drawing ----------
  // Layers: the still background (cached), the moving background (clouds, crowd, snow), both a little behind the camera;
  // then the court with the camera; then, on the screen, the flash, the cinema bars, the words, the round's ribbon and a flying trophy.
  var BG_M = 40; // CSS px of background past each screen edge, so the camera can shake and zoom without showing an edge
  function bgLayer(M) {
    var th = M.L.theme, dpr = view.dpr, s = view.s;
    var key = th + '|' + view.w + 'x' + view.h + '|' + s.toFixed(4) + '|' + dpr;
    if (bgCache.key === key && bgCache.c) return bgCache.c;
    bgCache.key = key;
    var bc = bgCache.c || (bgCache.c = document.createElement('canvas'));
    bc.width = Math.round((view.w + BG_M * 2) * dpr); bc.height = Math.round((view.h + BG_M * 2) * dpr);
    var bx = bc.getContext('2d'); bx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bx.fillStyle = (A.THEMES[th] || A.THEMES.court).outside; bx.fillRect(0, 0, view.w + BG_M * 2, view.h + BG_M * 2);
    bx.translate(view.ox + BG_M, view.oy + BG_M); bx.scale(s, s);
    A.bg(bx, th, W, H, { ex: (view.ox + BG_M) / s, ey: (view.oy + BG_M) / s });
    return bc;
  }
  function drawMatch(M, realDt) {
    var c = ctx, dpr = view.dpr, s = view.s, cam = M.cam, z = cam.z, th = M.L.theme, w = M.world, tt = w.t;
    var sh = camOffset(M), PAR = 0.45, bz = 1 + (z - 1) * PAR, bcx = W / 2 + (cam.x - W / 2) * PAR, bcy = H / 2 + (cam.y - H / 2) * PAR;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the background moves and zooms less than the court: it looks further away
    var px = view.ox + s * (W / 2 + sh[0] * 0.5), py = view.oy + s * (H / 2 + sh[1] * 0.5);
    c.save(); c.translate(px, py); c.scale(bz, bz); c.translate(-(view.ox + s * bcx), -(view.oy + s * bcy));
    c.drawImage(bgLayer(M), -BG_M, -BG_M, view.w + BG_M * 2, view.h + BG_M * 2);
    c.restore();
    c.save(); c.translate(px, py); c.scale(s * bz, s * bz); c.translate(-bcx, -bcy);
    A.ambient(c, th, M.amb || 0, { excite: M.excite || 0 });
    c.restore();
    // the court, through the camera
    c.save();
    c.translate(view.ox + s * (W / 2 + sh[0]), view.oy + s * (H / 2 + sh[1])); c.scale(s * z, s * z); c.translate(-cam.x, -cam.y);
    w.hoops.forEach(function (h) { A.hoopRig(c, h, tt, th); });
    w.parts.forEach(function (p) { if (p.t === 'zone' || p.t === 'portal') A.part(c, p, tt, th); });
    w.hoops.forEach(function (h, i) { A.hoopBack(c, h, M.nets[i], tt, th); });
    // a cannon shows how long the ball inside it still waits, in the colour of whose ball it is
    w.parts.forEach(function (p) { if (p.t === 'cannon') p.load = 0; });
    w.balls.forEach(function (b) { if (b.cap >= 0 && !b.dead) { var cp = w.parts[b.cap]; if (cp) { cp.load = Math.max(0.02, Math.min(1, (w.t - b.capT) / (cp.d.hold || 0.3))); cp.loadCol = A.char(M.chars[b.owner] || 'mochi').c; } } });
    w.parts.forEach(function (p) { if (p.t !== 'zone' && p.t !== 'portal' && p.t !== 'pool') A.part(c, p, tt, th); });
    // trails: longer when the ball is fast
    w.balls.forEach(function (b) {
      var tr = M.trails[b.id]; if (b.dead || b.cap >= 0 || !tr || tr.length < 6) return;
      var sp = Math.hypot(b.vx, b.vy); if (sp < 160) return;
      var n = Math.max(3, Math.min(tr.length / 2, Math.round(sp / 70))), pts = tr.slice(tr.length - n * 2);
      pts.push(b.x + (b.ex || 0), b.y + (b.ey || 0));
      var pl = M.pl[b.owner];
      A.trail(c, pts, A.char(M.chars[b.owner]).trail, b.r, !!(pl && pl.fire >= 1));
    });
    // the players and the balls they hold
    var showBall = M.phase === 'intro' || M.phase === 'live';
    M.pl.forEach(function (pl) {
      var pow = pl.hold ? powerOf(pl.holdT) : 0, holding = pl.hasBall && showBall;
      var by = -70 + (pl.hold ? -pow * 22 : Math.sin(tt * 4 + pl.i) * 2) + pl.sq * 14;
      var mood = pl.emo && pl.emo.t < 1.8 && !pl.hold ? EMO[pl.emo.k] : pl.mood;
      var st = { mood: mood, t: tt + pl.i * 0.37, sq: pl.sq, hop: pl.hop, look: pl.look, blink: pl.blinkT < 0, facing: pl.side, hold: pl.hold, pow: pow, p: pl.i,
        ear: pl.ear, fire: pl.fire || 0, bot: pl.kind === 'bot' && M.mode !== 'demo', holding: holding, bx: pl.side * 6 / BLOB_S, by: by / BLOB_S };
      c.save(); c.translate(pl.x, pl.y); c.scale(BLOB_S, BLOB_S); A.blob(c, pl.ch, 0, 0, st); c.restore();
      if (holding) A.ball(c, { x: pl.x + pl.side * 6, y: pl.y + (by - pl.hop) * BLOB_S, r: P.BALL_R, rot: pl.side * 0.4 + (pl.hold ? Math.sin(tt * 30) * pow * 0.05 : 0), sq: 0 },
        pl.i, 1, pl.ch, { still: 1, fire: pl.fire >= 1 ? 1 : 0, t: tt, glow: pow });
    });
    // the balls in flight (online, a ball that was put right slides to its place instead of jumping)
    var eK = Math.exp(-(realDt || 0) * 12);
    w.balls.forEach(function (b) {
      if (b.dead || b.cap >= 0) return; // a ball inside a cannon is hidden
      var pl = M.pl[b.owner], o = { fire: pl && pl.fire >= 1 ? 1 : 0, glow: pl ? (pl.fire || 0) * 0.6 : 0, t: tt };
      if (b.ex || b.ey) { b.ex *= eK; b.ey *= eK; if (Math.abs(b.ex) + Math.abs(b.ey) < 0.3) b.ex = b.ey = 0; }
      var sx = b.x, sy = b.y; b.x += b.ex || 0; b.y += b.ey || 0;
      A.ball(c, b, b.owner, 1, M.chars[b.owner], o);
      b.x = sx; b.y = sy;
    });
    w.parts.forEach(function (p) { if (p.t === 'pool') A.part(c, p, tt, th); }); // water over the balls: a sinking ball shows through it
    w.hoops.forEach(function (h, i) { A.hoopFront(c, h, M.nets[i], tt, th); });
    // the aim: the needle's range while waiting; the power ring and the path while holding
    if (showBall && M.mode !== 'demo') M.pl.forEach(function (pl) {
      if (!pl.hasBall) return;
      var pow = pl.hold ? powerOf(pl.holdT) : 0, ang = aimAngle(pl), by = -70 + (pl.hold ? -pow * 22 : Math.sin(tt * 4 + pl.i) * 2) + pl.sq * 14;
      var ax = pl.x + pl.side * 6, ay = pl.y + (by - pl.hop) * BLOB_S, dots = null;
      if (pl.hold) { var v = P.launch(M.L, ang, pow), hp = P.holdPos({ x: pl.x, y: pl.y }, pl.side); dots = cutDots(w, hp, w.preview(hp.x, hp.y, v.vx, v.vy, DIFF[M.diff != null ? M.diff : 1].dots), DIFF[M.diff != null ? M.diff : 1].cut); }
      A.aim(c, ax, ay, ang, pow, pl.hold, A.char(pl.ch).c, dots, pl.kind === 'bot', { range: pl.spot.aim || (pl.i ? [100, 160] : [20, 80]) });
    });
    drawFx(c, M, false);
    c.save(); c.globalCompositeOperation = 'lighter'; drawFx(c, M, true); c.restore();
    // words above the players: the emotes, and in the first round a hint about the keys
    M.pl.forEach(function (pl) {
      var top = pl.y - (pl.hop + 74) * BLOB_S - 22;
      if (pl.emo) {
        var e = pl.emo, k = Math.min(1, e.t / 0.22), fade = Math.min(1, (2.2 - e.t) / 0.3);
        c.save(); c.globalAlpha = Math.max(0, fade); A.bubble(c, pl.x, top, t('emo')[e.k], A.char(pl.ch).c, k, '700 26px ' + fontOf('head')); c.restore();
      } else if (M.round === 1 && M.mode !== 'demo' && M.mode !== 'net' && pl.kind === 'human' && (M.phase === 'intro' || (M.phase === 'live' && M.pt < 2.2 && !pl.shots))) {
        var hint = M.mode === 'duo' ? t(touchDev ? (pl.i ? 'p2touch' : 'p1touch') : (pl.i ? 'p2keys' : 'p1keys')) : t('holdHint');
        var ka = M.phase === 'intro' ? Math.min(1, M.pt * 4) : Math.min(1, (2.2 - M.pt) * 3);
        c.save(); c.globalAlpha = Math.max(0, ka); A.bubble(c, pl.x, top, hint, A.char(pl.ch).c, 1, '700 22px ' + fontOf('head')); c.restore();
      }
    });
    c.restore();
    // ---- on the screen, without the camera ----
    if (M.bars > 0.01) { // cinema bars while a basket plays in slow motion
      var bh = view.h * 0.075 * M.bars; c.fillStyle = 'rgba(8,5,22,.9)';
      c.fillRect(0, 0, view.w, bh); c.fillRect(0, view.h - bh, view.w, bh);
    }
    if (M.flash > 0) { c.fillStyle = 'rgba(255,250,235,' + Math.min(0.5, M.flash * 1.4).toFixed(3) + ')'; c.fillRect(0, 0, view.w, view.h); }
    c.save(); c.translate(view.ox, view.oy); c.scale(s, s);
    if (M !== demo) M.texts.forEach(function (tx) { drawText(c, tx); });
    if (M.phase === 'intro' && M !== demo) drawIntro(c, M);
    c.restore();
    if (M.cupFly && !M.cupFly.done) drawCupFly(c, M);
  }

  // the aiming dots stop short of a hoop: they show the way the ball leaves, not whether it goes in.
  // They stop at the first dot closer to a hoop than half the way from the ball to that hoop (and never closer than cut)
  function cutDots(w, hp, pts, cut) {
    for (var i = 0; i < pts.length; i += 2) {
      for (var j = 0; j < w.hoops.length; j++) {
        var h = w.hoops[j], R = Math.max(cut, 0.5 * Math.hypot(h.x - hp.x, h.y - hp.y));
        if (Math.hypot(pts[i] - h.x, pts[i + 1] - h.y) < R) return pts.slice(0, Math.max(2, i));
      }
    }
    return pts;
  }

  // the round's ribbon: which round or level, the court's name
  function drawIntro(c, M) {
    var len = introLen(M), p = M.pt, a = Math.min(1, p * 7) * Math.min(1, (len - p) * 6);
    if (a <= 0) return;
    var k = LV.KINDS[M.L.kind] || { zh: '', en: '' }, T = A.THEMES[M.L.theme] || A.THEMES.court;
    var label = M.mode === 'solo' ? t('lvl')(M.li + 1, k[lang]) : M.mode === 'blitz' ? T[lang] + ' · ' + k[lang] : t('round')(M.round) + ' · ' + k[lang];
    var name = M.L.name[lang], slide = (1 - Math.min(1, p / 0.22)), out = Math.max(0, 1 - (len - p) / 0.2);
    var dx = -slide * slide * 900 + out * out * 900, y = M.mode === 'blitz' ? 330 : 318, hh = M.mode === 'blitz' ? 104 : 136;
    c.save(); c.globalAlpha = a; c.translate(dx, 0);
    // the band: dark glass, slanted ends, a line of the court's colour
    c.beginPath(); c.moveTo(W / 2 - 430, y - hh / 2); c.lineTo(W / 2 + 470, y - hh / 2); c.lineTo(W / 2 + 430, y + hh / 2); c.lineTo(W / 2 - 470, y + hh / 2); c.closePath();
    var g = c.createLinearGradient(W / 2 - 470, 0, W / 2 + 470, 0); g.addColorStop(0, 'rgba(14,9,36,0)'); g.addColorStop(0.18, 'rgba(14,9,36,.84)'); g.addColorStop(0.82, 'rgba(14,9,36,.84)'); g.addColorStop(1, 'rgba(14,9,36,0)');
    c.fillStyle = g; c.fill();
    c.fillStyle = T.accent; c.fillRect(W / 2 - 300, y - hh / 2, 600, 4); c.fillRect(W / 2 - 300, y + hh / 2 - 4, 600, 4);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '800 24px ' + fontOf('head'); c.fillStyle = T.accent; c.fillText(label, W / 2, y - hh / 2 + 32);
    c.font = '700 ' + (M.mode === 'blitz' ? 44 : 58) + 'px ' + fontOf('head'); c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = 'rgba(14,9,36,.9)';
    c.strokeText(name, W / 2, y + (M.mode === 'blitz' ? 16 : 20)); c.fillStyle = '#ffffff'; c.fillText(name, W / 2, y + (M.mode === 'blitz' ? 16 : 20));
    c.restore();
  }

  // after a basket the trophy rises from the hoop and flies into the winner's score
  function drawCupFly(c, M) {
    var f = M.cupFly; if (f.t < -0.35) return;
    var from = toScreen(M, f.x, f.y - 40), to = hudCupSpot(f.who) || from;
    var x, y, sc, rot = 0;
    if (f.t < 0) { var u0 = (f.t + 0.35) / 0.35; sc = (1 - Math.pow(1 - u0, 3)) * 2.4 + Math.sin(u0 * Math.PI) * 0.5; x = from[0]; y = from[1] - u0 * 26; }
    else {
      var u = Math.min(1, f.t / f.dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      x = from[0] + (to[0] - from[0]) * e; y = from[1] - 26 + (to[1] - from[1] + 26) * e - Math.sin(u * Math.PI) * Math.min(160, view.h * 0.2);
      sc = 2.4 + (0.62 - 2.4) * e; rot = Math.sin(u * Math.PI) * 0.5 * (to[0] > from[0] ? 1 : -1);
      if (u >= 1) { f.done = true; hudCups(M, f.who); if (M === G) { S.play('cup'); buzz(20); } return; }
      if (!f.sw && M === G) { f.sw = 1; S.play('whoosh'); }
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    var gr = c.createRadialGradient(x, y, 2, x, y, 46 * sc); gr.addColorStop(0, 'rgba(255,230,140,.55)'); gr.addColorStop(1, 'rgba(255,190,60,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, 46 * sc, 0, TAU); c.fill();
    c.restore();
    c.save(); c.translate(x, y); c.rotate(rot); A.trophy(c, 0, 8 * sc, sc, true); c.restore();
  }

  // ---------- the main loop ----------
  var last = 0, acc = 0;
  function goalLen(M) { return M.mode === 'demo' ? 1.6 : M.mode === 'blitz' ? 0.95 : M.mode === 'solo' ? 1.7 : 2.0; }
  function frame(now) {
    requestAnimationFrame(frame);
    var realDt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    var M = G && G.on ? G : demo;
    if (!M) return;
    SWEEP = DIFF[M.diff != null ? M.diff : 1].sweep;
    var frozen = M === G && paused && M.mode !== 'net', sim = 0;
    if (!frozen) {
      var fast = DEBUG && window.__fast ? window.__fast : 1;
      if (M.stopT > 0) M.stopT = Math.max(0, M.stopT - realDt); // hit-stop: the world holds still for a blink
      else {
        if (M.slowT > 0) { M.slowT -= realDt; if (M.slowT <= 0) M.slow = 1; }
        sim = realDt * (M.slow || 1) * fast;
        acc += sim;
        var n = 0;
        while (acc >= DT && n < 40 * fast) { stepMatch(M, DT); acc -= DT; n++; }
        if (acc > DT * 8) acc = 0;
        if (M.phase === 'live') botSearch(M, M === demo ? 3 : 5);
        for (var i = 0; i < M.nets.length; i++) A.stepNet(M.nets[i], M.world.hoops[i], sim, M.world.balls);
      }
      stepFx(M, sim, M.stopT > 0 ? 0 : realDt * fast);
      M.amb = (M.amb || 0) + sim;
      camStep(M, realDt);
      if (M.cupFly && !M.cupFly.done) M.cupFly.t += realDt;
      var barT = M.phase === 'goal' && M.mode !== 'blitz' && M.mode !== 'demo' && M.slowT > 0 ? 1 : 0;
      M.bars += (barT - M.bars) * Math.min(1, realDt * (barT ? 9 : 5));
      phases(M, realDt * fast);
      if (M.mode === 'net' && !M.guest) NET.tick(M, realDt);
    }
    hums(M, frozen);
    drawMatch(M, realDt);
    if (M === G) hudFrame(M);
    if (screen === 'title') lobbyFrame(realDt);
  }
  // what happens with real time: the end of a basket's moment, and the 60-second clock
  function phases(M, dt) {
    if (M.phase === 'goal' && !M.guest) { M.goalReal += dt; if (M.goalReal > goalLen(M)) { M.goalReal = 0; endRound(M); } return; }
    if (M.mode !== 'blitz') return;
    if (M.phase === 'live') {
      var before = Math.ceil(M.clock); M.clock -= dt; var after = Math.ceil(M.clock);
      if (after < before && after <= 10 && after > 0 && M === G) { S.play('tick', { pitch: after <= 3 ? 1 : 0 }); hudTick(after); }
      if (M.clock <= 0) blitzTimeUp(M);
    } else if (M.phase === 'buzz') {
      M.buzzT += dt; var b = M.pl[0] && M.pl[0].ball;
      if (M.buzzT > 3.5 || !b || b.dead) { M.phase = 'over'; M.goalReal = 0; }
    } else if (M.phase === 'over') {
      M.goalReal += dt; if (M.goalReal > 1.6) { M.goalReal = 0; M.phase = 'done'; if (M === G) blitzOver(M); }
    }
  }
  // the charging hum of each player holding the button
  function hums(M, frozen) {
    for (var i = 0; i < 2; i++) {
      var pl = M === G && !frozen && screen === 'play' && M.pl[i];
      S.hum(i, pl && pl.hold && M.phase === 'live' ? powerOf(pl.holdT) : -1, pl ? pan(pl.x) : 0);
    }
  }
  function endRound(M) {
    M.phase = 'done';
    if (M === demo) { M.start(); return; }
    if (M.mode === 'solo') { soloClear(M); return; }
    if (M.mode === 'blitz') { M.start(); return; }
    if (M.mode === 'net') NET.send({ t: 'cups', wins: M.wins, winner: M.winner });
    showCups(M);
  }
