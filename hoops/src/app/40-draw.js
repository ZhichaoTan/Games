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
  // what the next throw will be: the kind of ball and its size
  function nextBall(M, pl) {
    var k = pl.item && pl.item !== 'triple' ? pl.item : pl.giant > 0 && !pl.item ? 'giant' : M.L.ball || '', K = P.BALLS[k] || {};
    return { k: k, r: K.r || P.BALL_R, three: pl.item === 'triple' };
  }
  // where a player's body is drawn: its feet, how high it is above them, how much it leans; and whether it falls off the court
  function bodyOf(M, pl) {
    var w = M.world, bl = w.blobs[pl.i], me = M.L.me || {}, o = { x: pl.x, y: pl.y, up: 0, lean: 0, fall: 0 }, on = bl && bl.on && w.ids[bl.on];
    if (!bl) return o;
    if (me.pogo && !bl.air) { o.up = bl.by - bl.y; o.y = bl.by; }
    if (me.run && bl.ch > 0.02) o.up += Math.abs(Math.sin(w.t * 17)) * 6 * bl.ch;
    o.up += bl.hop || 0;
    if (on && on.a != null) o.lean = (on.a - on.a0) * 0.55;
    if (bl.out) { o.fall = pl.fallT; o.y += 60 * pl.fallT + 900 * pl.fallT * pl.fallT; o.lean = pl.fallT * 5 * (bl.ox > 0 ? 1 : -1); }
    if (bl.air) o.up += Math.sin(w.t * 6) * 3;
    return o;
  }
  // the height of the held ball's centre over the feet (in the drawing's own units, up is negative)
  function heldY(pl, tt, pow) { return -70 + (pl.hold ? -pow * 22 : Math.sin(tt * 4 + pl.i) * 2) + pl.sq * 14; }

  function drawPlayer(c, M, pl, tt, showBall) {
    var w = M.world, bl = w.blobs[pl.i], B = bodyOf(M, pl), pow = pl.hold ? powerOf(pl.holdT) : 0, stuck = stuckNow(M, pl), holding = pl.hasBall && showBall && !B.fall && !(pl.stun > 0);
    if (B.fall && B.y > H + 90) return;
    var by = heldY(pl, tt, pow), mood = pl.stun > 0 ? 'dizzy' : pl.emo && pl.emo.t < 1.8 && !pl.hold ? EMO[pl.emo.k] : pl.mood, hop = pl.hop + B.up / BLOB_S, top = B.y - B.up - (pl.hop + 62) * BLOB_S;
    var next = nextBall(M, pl), dR = (next.r - P.BALL_R) * 0.8;
    var st = { mood: mood, t: pl.ice > 0 ? 1.3 : tt + pl.i * 0.37, sq: pl.sq, hop: hop, look: pl.look, blink: pl.blinkT < 0 && !(pl.ice > 0), facing: pl.side, hold: pl.hold, pow: pow, p: pl.i,
      ear: pl.ear, fire: pl.fire || 0, bot: pl.kind === 'bot' && M.mode !== 'demo', holding: holding, bx: pl.side * 6 / BLOB_S, by: (by - dR) / BLOB_S };
    if (bl && bl.air) { // hovering where its ball was
      A.glowAt(c, B.x, B.y - B.up + 2, 74, '#b48cff', 0.7); c.beginPath(); c.ellipse(B.x, B.y - B.up + 5, 40, 9, 0, 0, TAU); c.fillStyle = 'rgba(200,170,255,.55)'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#f0e6ff'; c.stroke();
    }
    if (pl.stun > 0) A.daze(c, B.x, top - 4, tt, pl.stun / (pl.stunMax || 1), false);
    c.save(); if (pl.guard > 0 && !stuck && M.any) c.globalAlpha *= Math.floor(tt * 11) % 2 ? 0.5 : 1; // safe for a moment
    c.translate(B.x, B.y); if (B.fall) c.translate(0, -30); if (B.lean) c.rotate(B.lean); if (B.fall) c.translate(0, 30); c.scale(BLOB_S, BLOB_S); A.blob(c, pl.ch, 0, 0, st); c.restore();
    if (holding) {
      var hx = B.x + pl.side * 6, hy = B.y - B.up + (by - pl.hop) * BLOB_S - dR, fire = pl.fire >= 1 ? 1 : 0, rot = pl.side * 0.4 + (pl.hold ? Math.sin(tt * 30) * pow * 0.05 : 0);
      if (next.three) [-1, 1].forEach(function (q) { A.ball(c, { x: hx + q * 27, y: hy + 8, r: 17, rot: rot + q }, pl.i, 1, pl.ch, { still: 1, t: tt }); });
      A.ball(c, { x: hx, y: hy, r: next.r, rot: rot, sq: 0, k: next.k }, pl.i, 1, pl.ch, { still: 1, fire: fire, t: tt, glow: pow });
      if (pl.scope > 0) A.icon(c, 'scope', B.x - pl.side * 44, hy + 6, 0.62);
    }
    if (pl.ice > 0) A.iceBlock(c, B.x, B.y - B.up, clamp(pl.ice / 2.3, 0, 1), tt);
    if (pl.stun > 0) A.daze(c, B.x, top - 4, tt, pl.stun / (pl.stunMax || 1), true);
    if (pl.shield > 0) A.shieldDome(c, B.x, B.y - B.up, tt, clamp(pl.shield / 12, 0, 1));
    if (pl.spin > 0 && !stuck) A.dizzyNeedle(c, B.x + pl.side * 46, top - 8, tt);
  }
  // the whole way of the next throw (the item 'scope'), flown in a copy of the world a few times a second
  function scopeDots(M, pl, v, next) {
    pl.scN = (pl.scN || 0) + 1;
    if (!pl.scDots || pl.scN % 3 === 1) pl.scDots = M.world.path(pl.i, v.x, v.y, v.vx, v.vy, 1.25, next.k && next.k !== M.L.ball ? { k: next.k } : null);
    return pl.scDots;
  }
  function charCol(M, i) { return A.char(M.chars[i] || (i ? 'berry' : 'mochi')).c; }

  function drawMatch(M, realDt) {
    var c = ctx, dpr = view.dpr, s = view.s, cam = M.cam, z = cam.z, L = M.L, th = L.theme, w = M.world, tt = w.t, xs = M.xs, rs = M.rs, tilt = tiltOf(M);
    var sh = camOffset(M), PAR = 0.45, bz = 1 + (z - 1) * PAR, bcx = W / 2 + (cam.x - W / 2) * PAR, bcy = H / 2 + (cam.y - H / 2) * PAR;
    var vx0 = -view.ox / s - 70, vx1 = (view.w - view.ox) / s + 70, vy0 = -view.oy / s - 70, vy1 = (view.h - view.oy) / s + 70; // what can be seen, in court units
    A.own = M.chars;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the background moves and zooms less than the court: it looks further away
    var px = view.ox + s * (W / 2 + sh[0] * 0.5), py = view.oy + s * (H / 2 + sh[1] * 0.5);
    c.save(); c.translate(px, py); c.scale(bz, bz); c.translate(-(view.ox + s * bcx), -(view.oy + s * bcy));
    c.drawImage(bgLayer(M), -BG_M, -BG_M, view.w + BG_M * 2, view.h + BG_M * 2);
    c.restore();
    c.save(); c.translate(px, py); c.scale(s * bz, s * bz); c.translate(-bcx, -bcy);
    if (L.drag) A.deep(c, vx0, vy0, vx1, vy1, M.amb || 0); else A.ambient(c, th, M.amb || 0, { excite: M.excite || 0 });
    c.restore();
    // the court, through the camera
    c.save();
    c.translate(view.ox + s * (W / 2 + sh[0]), view.oy + s * (H / 2 + sh[1])); c.scale(s * z, s * z); c.translate(-cam.x, -cam.y);
    c.save();
    if (tilt) { A.sea(c, vx0, vx1, vy1, M.amb || 0, 0); c.translate(W / 2, H / 2); c.rotate(tilt); c.translate(-W / 2, -H / 2); } // a rocking court is drawn leaning; the sea stays level
    A.bigWheel(c, w, tt, th);
    if (rs && rs.k === 'big') A.endZones(c, L.rule.x, [charCol(M, 0), charCol(M, 1)], tt, w.big ? (w.big.x > W / 2 + 90 ? 0 : w.big.x < W / 2 - 90 ? 1 : -1) : -1);
    if (rs && rs.k === 'potato' && w.big && M.phase === 'live') A.danger(c, w.big.x < W / 2 ? 0 : 1, clamp(1.1 - rs.left / 10, 0.35, 1), tt);
    if (L.wrap) A.joined(c, L.wrap, tt);
    if (L.tilt && L.tilt.still) { A.dust(c, w.ta, tt); A.compass(c, w.ta, tt); }
    A.hoopRigs(c, w.hoops, tt, th, w.hox, w.hoy);
    if (L.me && L.me.lift) M.pl.forEach(function (pl) { A.pillar(c, pl.x, pl.y, tt, th); });
    w.parts.forEach(function (p) { p.held = null; if (p.t === 'zone' || p.t === 'portal') A.part(c, p, tt, th); });
    w.hoops.forEach(function (h, i) { A.hoopBack(c, h, M.nets[i], tt, th); });
    // a cannon shows how long the ball inside it still waits, in the colour of whose ball it is
    w.parts.forEach(function (p) { if (p.t === 'cannon') p.load = 0; if (p.t === 'button' && p.d.timed) { var gt = w.ids[p.d.opens]; p.left = p.pressed && gt && gt.shutT ? clamp((gt.shutT - tt) / p.d.timed, 0, 1) : 0; } });
    w.balls.forEach(function (b) { if (b.cap >= 0 && !b.dead) { var cp = w.parts[b.cap]; if (cp) { cp.held = b; cp.load = Math.max(0.02, Math.min(1, (w.t - b.capT) / (cp.d.hold || 0.3))); cp.loadCol = charCol(M, b.owner); } } });
    w.parts.forEach(function (p) { if (p.t !== 'zone' && p.t !== 'portal' && p.t !== 'pool') A.part(c, p, tt, th); });
    var inside = function (b) { return b.cap >= 0 && w.parts[b.cap] && w.parts[b.cap].t === 'cannon'; }; // a ball inside a cannon is hidden
    // trails: longer when the ball is fast
    w.balls.forEach(function (b) {
      var tr = M.trails[b.id]; if (b.dead || b.cap >= 0 || !tr || tr.length < 6 || b.owner < 0 || b.keep) return;
      var sp = Math.hypot(b.vx, b.vy); if (sp < 160) return;
      var n = Math.max(3, Math.min(tr.length / 2, Math.round(sp / 70))), pts = tr.slice(tr.length - n * 2);
      pts.push(b.x + (b.ex || 0), b.y + (b.ey || 0));
      var pl = M.pl[b.owner];
      A.trail(c, pts, A.char(M.chars[b.owner]).trail, b.r, !!(pl && pl.fire >= 1));
    });
    // the players and the balls they hold
    var showBall = M.phase === 'intro' || M.phase === 'live';
    if (rs && rs.k === 'dodge' && !M.pl[1] && w.blobs[1]) A.dummy(c, w.blobs[1].x, w.blobs[1].y, tt, tt - w.blobs[1].hitT);
    M.pl.forEach(function (pl) { drawPlayer(c, M, pl, tt, showBall); });
    // the balls in flight (online, a ball that was put right slides to its place instead of jumping)
    var eK = Math.exp(-(realDt || 0) * 12);
    w.balls.forEach(function (b) {
      if (b.dead || inside(b)) return;
      var pl = M.pl[b.owner], o = { fire: pl && pl.fire >= 1 ? 1 : 0, glow: pl ? (pl.fire || 0) * 0.6 : 0, t: tt };
      if (b.look === 'fuse' && rs) o.left = Math.max(0, rs.left);
      if (b.ex || b.ey) { b.ex *= eK; b.ey *= eK; if (Math.abs(b.ex) + Math.abs(b.ey) < 0.3) b.ex = b.ey = 0; }
      var sx = b.x, sy = b.y; b.x += b.ex || 0; b.y += b.ey || 0;
      A.ball(c, b, b.owner, 1, M.chars[b.owner], o);
      b.x = sx; b.y = sy;
    });
    w.parts.forEach(function (p) { A.partFront(c, p, tt, th); }); // the near half of a ring, the glass of a pipe, the skin of a bubble
    w.parts.forEach(function (p) { if (p.t === 'pool') A.part(c, p, tt, th); }); // water over the balls: a sinking ball shows through it
    w.hoops.forEach(function (h, i) { A.hoopFront(c, h, M.nets[i], tt, th); });
    if (rs && rs.k === 'both') w.hoops.forEach(function (h) { A.doneMarks(c, h, M.pl.map(function (p) { return charCol(M, p.i); }), tt); });
    if (rs && rs.k === 'king' && rs.own >= 0) w.hoops.forEach(function (h) { A.crown(c, h.x, h.y - 92, 1.05, charCol(M, rs.own), tt); });
    if (M.any && xs.grow > 1.03) w.hoops.forEach(function (h) { var q = 6 * Math.sin(tt * 5); A.chevron(c, h.x + h.rim + 26 + q, h.y, 10, 0, '#7fffc4', 5); A.chevron(c, h.x - h.rim - 26 - q, h.y, 10, Math.PI, '#7fffc4', 5); }); // it is growing
    if (M.any && xs.f > 0) { if (xs.k === 'wind') A.windy(c, tt, xs.ev ? xs.ev.sd : 1, xs.f, th); else if (xs.k === 'moon' || xs.k === 'heavy') A.heavy(c, tt, xs.f, xs.k === 'moon'); }
    if (L.drag) { c.fillStyle = 'rgba(30,120,200,.13)'; c.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0); A.shallow(c, tt); }
    c.restore();
    if (tilt) A.sea(c, vx0, vx1, vy1, M.amb || 0, 1);
    var dark = Math.max(L.dark ? 1 : 0, xs.dark || 0);
    if (dark > 0.01) { c.save(); drawDark(c, M, dark); c.restore(); }
    c.save();
    if (tilt) { c.translate(W / 2, H / 2); c.rotate(tilt); c.translate(-W / 2, -H / 2); }
    w.items.forEach(function (it) { if (!it.gone) A.itemBubble(c, it, tt, ITEM_COL[it.k] || '#ffffff', ITEM_BAD[it.k]); });
    if (w.gold && !w.gold.gone) A.goldBall(c, w.gold, tt);
    // the aim: the needle's range while waiting; the power ring and the path while holding
    if (showBall && M.mode !== 'demo') M.pl.forEach(function (pl) {
      if (!pl.hasBall || stuckNow(M, pl)) return;
      var pow = pl.hold ? powerOf(pl.holdT) : 0, ang = aimAngle(pl), B = bodyOf(M, pl), next = nextBall(M, pl), D = DIFF[M.diff != null ? M.diff : 1], dots = null;
      var ax = B.x + pl.side * 6, ay = B.y - B.up + (heldY(pl, tt, pow) - pl.hop) * BLOB_S - (next.r - P.BALL_R) * 0.8;
      if (pl.hold) {
        var v = throwFrom(M, pl, ang, pow), help = M.ex.help && behind(M, pl);
        dots = pl.scope > 0 ? scopeDots(M, pl, v, next) : cutDots(w, v, w.preview(v.x, v.y, v.vx, v.vy, D.dots * (help ? 1.7 : 1), next.k), D.cut * (help ? 0.7 : 1));
      } else pl.scDots = null;
      A.aim(c, ax, ay, ang, pow, pl.hold, A.char(pl.ch).c, dots, pl.kind === 'bot', { range: aimRange(pl) });
    });
    drawFx(c, M, false);
    c.save(); c.globalCompositeOperation = 'lighter'; drawFx(c, M, true); c.restore();
    // words above the players: the emotes, and in the first round a hint about the keys
    var seen = [vx0 + 70, vx1 - 70];
    M.pl.forEach(function (pl) {
      var B = bodyOf(M, pl), top = B.y - B.up - (pl.hop + 74) * BLOB_S - 22; if (B.fall) return;
      if (pl.emo) {
        var e = pl.emo, k = Math.min(1, e.t / 0.22), fade = Math.min(1, (2.2 - e.t) / 0.3);
        c.save(); c.globalAlpha = Math.max(0, fade); A.bubble(c, B.x, top, t('emo')[e.k], A.char(pl.ch).c, k, '700 26px ' + fontOf('head'), seen); c.restore();
      } else if ((pl.stun > 0 || pl.ice > 0) && pl.kind === 'human' && M === G) { c.save(); A.bubble(c, B.x, top - 34, t('wakeT'), '#ffcf3a', 1, '700 24px ' + fontOf('head'), seen); c.restore();
      } else if (M.round === 1 && M.mode !== 'demo' && M.mode !== 'net' && pl.kind === 'human' && (M.phase === 'intro' || (M.phase === 'live' && M.pt < 2.2 && !pl.shots))) {
        var hint = M.mode === 'duo' ? t(touchDev ? (pl.i ? 'p2touch' : 'p1touch') : (pl.i ? 'p2keys' : 'p1keys')) : t('holdHint');
        var ka = M.phase === 'intro' ? Math.min(1, M.pt * 4) : Math.min(1, (2.2 - M.pt) * 3);
        c.save(); c.globalAlpha = Math.max(0, ka); A.bubble(c, B.x, top, hint, A.char(pl.ch).c, 1, '700 22px ' + fontOf('head'), seen); c.restore();
      }
    });
    c.restore();
    c.restore();
    // ---- on the screen, without the camera ----
    if (M.bars > 0.01) { // cinema bars while a basket plays in slow motion
      var bh = view.h * 0.075 * M.bars; c.fillStyle = 'rgba(8,5,22,.9)';
      c.fillRect(0, 0, view.w, bh); c.fillRect(0, view.h - bh, view.w, bh);
    }
    if (M.flash > 0) { c.fillStyle = 'rgba(255,250,235,' + Math.min(0.5, M.flash * 1.4).toFixed(3) + ')'; c.fillRect(0, 0, view.w, view.h); }
    c.save(); c.translate(view.ox, view.oy); c.scale(s, s);
    if (M !== demo) M.texts.forEach(function (tx) {
      if (!tilt || (tx.kind !== 'pop' && tx.kind !== 'close')) { drawText(c, tx); return; }
      var q = tiltPt(M, tx.x, tx.y); c.save(); c.translate(q[0] - tx.x, q[1] - tx.y); drawText(c, tx); c.restore();
    });
    if (M.phase === 'intro' && M !== demo) drawIntro(c, M);
    c.restore();
    if (M.cupFly && !M.cupFly.done) drawCupFly(c, M);
  }
  var ITEM_BAD = { freeze: 1, spin: 1, wall: 1, big: 1 }; // these are for the other player

  // the lights are out: a dark sheet with soft holes where something gives light. It is painted small and stretched, so the edges are soft
  var darkCv = null;
  function drawDark(c, M, k) {
    var w = M.world, q = 0.22, W2 = Math.ceil(view.w * q) + 2, H2 = Math.ceil(view.h * q) + 2, z = view.s * M.cam.z * q, d;
    darkCv = darkCv || document.createElement('canvas'); if (darkCv.width !== W2 || darkCv.height !== H2) { darkCv.width = W2; darkCv.height = H2; }
    d = darkCv.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W2, H2);
    d.fillStyle = 'rgba(7,3,24,' + (0.93 * k).toFixed(3) + ')'; d.fillRect(0, 0, W2, H2); d.globalCompositeOperation = 'destination-out';
    function light(x, y, r, a) {
      var p = toScreen(M, x, y), X = p[0] * q, Y = p[1] * q, R = r * z, g = d.createRadialGradient(X, Y, R * 0.12, X, Y, R); a = a || 1;
      g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.45, 'rgba(0,0,0,' + a * 0.72 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.arc(X, Y, R, 0, TAU); d.fill();
    }
    M.pl.forEach(function (pl) { light(pl.x, pl.y - 44, 150); });
    w.balls.forEach(function (b) { if (!b.dead) light(b.x, b.y, 165 + b.r); });
    w.hoops.forEach(function (h) { light(h.x, h.y + 16, 96 + h.rim * 0.7); if (h.d.hops && h.d.hopT) { var n = h.d.hops, f = Math.floor(w.t / h.d.hopT + (h.d.ph || 0)), nx = n[(((f + 1) % n.length) + n.length) % n.length]; light(nx[0], nx[1], 90, 0.55); } });
    w.items.forEach(function (it) { light(it.x, it.y, 92, 0.9); }); if (w.gold) light(w.gold.x, w.gold.y, 150);
    w.parts.forEach(function (p) {
      if (!p.alive) return;
      if (p.t === 'lamp') light(p.x, p.y, p.lit ? 250 : 76, p.lit ? 1 : 0.6); else if (p.t === 'boss') light(p.x, p.y, 130, 0.8); else if (p.t === 'star') light(p.x, p.y, 84, 0.8); else if (p.t === 'bomb') light(p.x, p.y, 60, 0.6);
      else if (p.d.look === 'ghost') light(p.x, p.y, 72, 0.42); else if (p.d.look === 'laser' && p.solid !== false) for (var i = 0; i < 5; i++) light(p.ax + (p.bx - p.ax) * i / 4, p.ay + (p.by - p.ay) * i / 4, 90, 0.7); else if (p.t === 'ring' || p.t === 'portal') light(p.x, p.y, 84, 0.5);
    });
    c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(darkCv, 0, 0, W2 / q, H2 / q);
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
    var name = M.L.name[lang], what = k[lang] === name ? '' : ' · ' + k[lang]; // (some courts are called what they are)
    var label = M.mode === 'solo' ? t('lvl')(M.li + 1) + what : M.mode === 'blitz' ? T[lang] + what : t('round')(M.round) + what;
    var slide = (1 - Math.min(1, p / 0.22)), out = Math.max(0, 1 - (len - p) / 0.2);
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
    var frozen = M === G && paused && M.mode !== 'net';
    if (!frozen) advance(M, realDt);
    hums(M, frozen);
    drawMatch(M, realDt);
    if (M === G) hudFrame(M);
    if (screen === 'title') lobbyFrame(realDt);
  }
  // the match moves on by one frame (no drawing in here: tests/app.js plays whole matches with it)
  function advance(M, realDt) {
    SWEEP = DIFF[M.diff != null ? M.diff : 1].sweep;
    var fast = DEBUG && window.__fast ? window.__fast : 1, sim = 0;
    if (M.stopT > 0) M.stopT = Math.max(0, M.stopT - realDt); // hit-stop: the world holds still for a blink
    else {
      if (M.slowT > 0) { M.slowT -= realDt; if (M.slowT <= 0) M.slow = 1; }
      sim = realDt * (M.slow || 1) * fast;
      acc += sim;
      var n = 0;
      while (acc >= DT && n < 40 * fast) { stepMatch(M, DT); acc -= DT; n++; }
      if (acc > DT * 8) acc = 0;
      if (M.phase === 'live') botSearch(M, M === demo ? 3 : 5);
      for (var i = 0; i < M.nets.length; i++) A.stepNet(M.nets[i], M.world.hoops[i], sim, M.world.balls, M.L.tilt ? M.world.ta : 0);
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
