  // ---------- state ----------
  var G = null;         // the match being played
  var demo = null;      // the match the title screen plays in the background
  var screen = 'title';
  var paused = false;
  var prefs = store.get('mh_bh_prefs', null) || {};
  if (!A.CHARS.some(function (C) { return C.id === prefs.c1; })) prefs.c1 = 'mochi';
  if (!A.CHARS.some(function (C) { return C.id === prefs.c2; }) || prefs.c2 === prefs.c1) prefs.c2 = prefs.c1 === 'berry' ? 'mochi' : 'berry';
  if ([3, 5, 7].indexOf(prefs.target) < 0) prefs.target = 5;
  if (!(prefs.lv >= 0 && prefs.lv <= 2)) prefs.lv = 1;
  if (!(prefs.diff >= 0 && prefs.diff <= 2)) prefs.diff = 1;
  var solo = store.get('mh_bh_solo', {}); // level id -> stars
  var blitzBest = store.get('mh_bh_blitz', {}); // difficulty -> best score
  function savePrefs() { store.set('mh_bh_prefs', prefs); }

  function newPlayer(i, level, kind, charId) {
    var sp = level[i ? 'p2' : 'p1'];
    return { i: i, kind: kind, ch: charId, spot: sp, side: i ? -1 : 1, aimT: i ? SWEEP * 0.5 : 0, hold: false, holdT: 0, ball: null, hasBall: true, reload: 0,
      sq: 0, hop: 0, hopV: 0, mood: 'idle', moodT: 0, blinkT: 1 + Math.random() * 3, look: [0, 0], shots: 0, plan: null, think: 0.6, wantDown: false, pressT: -1,
      x: sp.x, y: sp.y, ear: 0, earV: 0, emo: null, fire: 0 };
  }
  function aimAngle(pl, tt) {
    var a = pl.spot.aim || (pl.i ? [100, 160] : [20, 80]);
    var u = 0.5 - 0.5 * Math.cos(TAU * (tt == null ? pl.aimT : tt) / SWEEP);
    return a[0] + (a[1] - a[0]) * u;
  }
  function powerOf(holdT) { var u = (holdT / CHARGE) % 2; return u <= 1 ? u : 2 - u; }

  // a match: mode duo|bot|solo|net|blitz|demo
  function Match(mode, opts) {
    this.mode = mode; this.opts = opts; this.wins = [0, 0]; this.round = 0; this.on = mode !== 'demo';
    this.chars = [opts.c1, opts.c2]; this.target = opts.target || 5;
    this.order = shuffle(LV.LEVELS.map(function (_, i) { return i; }));
    if (mode !== 'solo' && mode !== 'demo') { // the first rounds are the gentler ones
      var easy = this.order.filter(function (i) { return LV.LEVELS[i].easy; }), rest = this.order.filter(function (i) { return !LV.LEVELS[i].easy; });
      this.order = easy.slice(0, mode === 'blitz' ? 3 : 2).concat(shuffle(easy.slice(mode === 'blitz' ? 3 : 2).concat(rest)));
    }
    this.li = opts.li || 0;
    this.stats = [{ shots: 0, goals: 0, swish: 0 }, { shots: 0, goals: 0, swish: 0 }];
    this.streak = { who: -1, n: 0 };
    this.diff = opts.diff != null ? opts.diff : 1;
    if (mode === 'blitz') { this.clock = BLITZ_T; this.score = 0; this.chain = 0; this.baskets = 0; this.swishes = 0; this.best = blitzBest[this.diff] || 0; this.skips = 0; }
  }
  Match.prototype.levelIndex = function () { return this.mode === 'solo' ? this.li : this.order[this.round % this.order.length]; };
  Match.prototype.solo = function () { return this.mode === 'solo' || this.mode === 'blitz'; };
  Match.prototype.start = function () {
    var L = LV.LEVELS[this.levelIndex()], M = this;
    this.L = L; this.round++;
    SWEEP = DIFF[this.diff].sweep;
    this.world = new P.World(L, { solo: this.solo(), rim: DIFF[this.diff].rim });
    var k2 = this.mode === 'duo' ? 'human' : this.solo() ? 'none' : this.mode === 'net' ? (this.guest ? 'human' : 'remote') : 'bot';
    var k1 = this.mode === 'demo' ? 'bot' : this.mode === 'net' && this.guest ? 'remote' : 'human';
    var old = this.pl;
    this.pl = [newPlayer(0, L, k1, this.chars[0])];
    if (k2 !== 'none') this.pl.push(newPlayer(1, L, k2, this.chars[1]));
    this.pl.forEach(function (pl, i) { // they drop onto the court; keys still held carry over
      pl.hop = M.mode === 'demo' ? 0 : 240 + i * 50; pl.hopV = -100;
      if (old && old[i] && old[i].kind === 'human' && pl.kind === 'human') { pl.wantDown = old[i].wantDown; pl.pressT = old[i].wantDown ? 0 : -1; }
      if (pl.kind === 'bot') pl.think = botFirstThink(M);
      pl.fire = M.streak.who === i ? (M.streak.n >= 3 ? 1 : M.streak.n >= 2 ? 0.55 : 0) : 0;
      if (M.mode === 'blitz') pl.fire = M.chain >= 3 ? 1 : M.chain >= 2 ? 0.55 : 0;
    });
    this.phase = 'intro'; this.pt = 0; this.fx = []; this.texts = []; this.flash = 0; this.slow = 1; this.slowT = 0; this.stopT = 0; this.winner = -1;
    this.nets = this.world.hoops.map(function (h) { return A.makeNet(h); });
    this.trails = {}; this.soloShots = 0; this.courtShots = 0; this.bars = 0; this.amb = this.amb || Math.random() * 50; this.excite = 0; this.goalReal = 0; this.cupFly = null; this.closeT = 0;
    camReset(this); this.cam.z = this.mode === 'demo' ? 1 : 1.08;
    bgCache.key = '';
    if (this === G) { hudRound(); if (this.mode === 'net' && !this.guest) NET.sendStart(this); }
  };
  function introLen(M) { return M.mode === 'demo' ? 0.3 : M.mode === 'blitz' ? 0.55 : M.mode === 'solo' ? 1.0 : 1.25; }

  // ---------- the camera: a spring towards a target, a shake that fades, a kick in one direction ----------
  function camReset(M) { M.cam = { x: W / 2, y: H / 2, z: 1, tx: W / 2, ty: H / 2, tz: 1, hold: 0, tr: 0, kx: 0, ky: 0, n: Math.random() * 100 }; }
  function camFocus(M, x, y, z, hold) { if (M.mode === 'demo') return; var c = M.cam; c.tx = x; c.ty = y; c.tz = z; c.hold = hold; }
  function camShake(M, amount, dx, dy) { // the title screen's match behind the menu stays calm
    if (M.mode === 'demo') return;
    if (reduceMotion) { amount *= 0.3; dx = dx && dx * 0.3; dy = dy && dy * 0.3; }
    var c = M.cam; c.tr = Math.min(1, c.tr + amount);
    if (dx != null) { c.kx += dx; c.ky += dy; }
  }
  function camStep(M, dt) {
    var c = M.cam;
    if (c.hold > 0) c.hold -= dt; else { c.tx = W / 2; c.ty = H / 2; c.tz = 1; }
    var k = 1 - Math.exp(-dt * (c.tz > c.z ? 7 : 3.2));
    c.z += (c.tz - c.z) * k;
    // keep the view inside the court when zoomed in
    var hw = W / 2 / c.z, hh = H / 2 / c.z, tx = clamp(c.tx, hw, W - hw), ty = clamp(c.ty, hh, H - hh);
    c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
    c.tr = Math.max(0, c.tr - dt * 1.5); c.n += dt;
    var d = Math.exp(-dt * 12); c.kx *= d; c.ky *= d;
  }
  function camOffset(M) { // the shake, in world units
    var c = M.cam, a = c.tr * c.tr * 16;
    return [c.kx + a * (Math.sin(c.n * 53) * 0.6 + Math.sin(c.n * 91 + 1.3) * 0.4), c.ky + a * (Math.sin(c.n * 61 + 2.1) * 0.6 + Math.sin(c.n * 103) * 0.4)];
  }

  // ---------- one fixed step of the game ----------
  function stepMatch(M, dt) {
    var w = M.world;
    M.pt += dt;
    if (M.phase === 'intro' && M.pt > introLen(M)) { M.phase = 'live'; M.pt = 0; if (M === G) onLive(M); }
    var live = M.phase === 'live';
    M.pl.forEach(function (pl) { stepPlayer(M, pl, dt, live); });
    w.events.length = 0;
    w.step();
    handleEvents(M, w.events);
    w.balls.forEach(function (b) {
      var tr = M.trails[b.id] || (M.trails[b.id] = []);
      if ((M.trailN = (M.trailN || 0) + 1) % 2 === 0 || tr.length < 4) { tr.push(b.x, b.y); if (tr.length > 32) tr.splice(0, 2); }
    });
  }
  function onLive(M) {
    pushText(M, t('go'), W / 2, 160, '#ffffff', 92, 0.75, 'go');
    S.play('go');
    if (M.mode !== 'solo' && M.mode !== 'blitz' && M.wins.some(function (n) { return n === M.target - 1; })) { pushText(M, t('matchPt'), W / 2, 236, '#ff6f61', 40, 1.4, 'tag'); S.play('ready'); }
  }

  function stepPlayer(M, pl, dt, live) {
    var w = M.world, bl = w.blobs[pl.i];
    if (bl) { pl.x = bl.x; pl.y = bl.y; }
    // body springs: the hop, the squash and the ears
    var wasUp = pl.hop > 0;
    pl.hopV -= 2600 * dt; pl.hop += pl.hopV * dt;
    if (pl.hop < 0) { if (wasUp && pl.hopV < -300) { pl.sq = Math.min(0.9, -pl.hopV / 1500); pl.earV += pl.hopV * 0.004; if (M === G && pl.hopV < -900) land(M, pl); } pl.hop = 0; pl.hopV = 0; }
    var sqTarget = pl.hold ? 0.18 + powerOf(pl.holdT) * 0.55 : 0;
    pl.sq += (sqTarget - pl.sq) * Math.min(1, dt * 18);
    pl.earV += (-pl.ear * 160 - pl.earV * 9) * dt; pl.ear += pl.earV * dt;
    if (pl.moodT > 0) { pl.moodT -= dt; if (pl.moodT <= 0) pl.mood = 'idle'; }
    if (pl.emo) { pl.emo.t += dt; if (pl.emo.t > 2.2) pl.emo = null; }
    pl.blinkT -= dt; if (pl.blinkT < -0.12) pl.blinkT = 1.5 + Math.random() * 3.5;
    if (bl && w.t - bl.hitT < 0.02 && pl.mood !== 'dizzy') { pl.mood = 'dizzy'; pl.moodT = 1.2; }
    // eyes follow its own ball, else the hoop
    var target = pl.ball && !pl.ball.dead ? pl.ball : (w.hoops[0] || { x: W / 2, y: H / 2 });
    var lx = target.x - pl.x, ly = target.y - (pl.y - 40), ll = Math.hypot(lx, ly) || 1;
    pl.look[0] += (lx / ll - pl.look[0]) * Math.min(1, dt * 10); pl.look[1] += (ly / ll - pl.look[1]) * Math.min(1, dt * 10);
    // the ball comes back
    if (pl.ball && pl.ball.dead) pl.ball = null;
    if (!pl.hasBall) { pl.reload -= dt; if (pl.reload <= 0) { pl.hasBall = true; pl.earV -= 2; if (M === G) S.play('reload', { pan: pan(pl.x) }); } }
    if (!pl.hold) pl.aimT += dt;
    else pl.holdT += dt;
    if (pl.kind === 'bot') botStep(M, pl, dt, live);
    if (M.guest) { guestInput(M, pl, dt, live); return; } // the host decides; the guest only shows its own press at once
    if (pl.kind === 'remote') { netRemote(M, pl, live); return; }
    // input. A press while the ball is still coming back is kept: the charge starts the moment the ball is back
    var down = pl.wantDown;
    if (down && pl.pressT < 0) pl.pressT = 0;
    if (down && !pl.hold && live && pl.hasBall) press(M, pl, live);
    if (!down && pl.pressT >= 0) { pl.pressT = -1; release(M, pl, live); }
    if (pl.pressT >= 0) pl.pressT += dt;
  }
  function land(M, pl) { puff(M, pl.x - 20, pl.y - 4, 'rgba(255,255,255,.8)', 4); puff(M, pl.x + 20, pl.y - 4, 'rgba(255,255,255,.8)', 4); S.play('land', { pan: pan(pl.x) }); }
  // online, on the host: the guest's press and throw, with the angle, power and world time the guest saw.
  // The ball is flown on from that time, so it is where the guest's own screen already shows it
  function netRemote(M, pl, live) {
    var q = pl.netQ; if (!q) return;
    while (q.length) {
      var m = q.shift();
      if (m.t === 'p') { if (live && pl.hasBall && !pl.hold) { pl.hold = true; pl.holdT = 0; pl.aimT = m.a; if (M === G) S.play('charge', { pan: pan(pl.x) }); } continue; }
      if (!live || (!pl.hasBall && pl.reload > 0.25)) { pl.hold = false; continue; }
      pl.hasBall = true; pl.hold = true; pl.aimT = m.a; pl.holdT = m.h;
      release(M, pl, live);
      var b = pl.ball, w = M.world;
      if (b) { b.gs = m.s; w.catchUp([b], Math.max(w.t - 0.4, Math.min(m.wt, w.t)), w.t); }
    }
  }
  function press(M, pl, live) {
    if (!live || !pl.hasBall) return;
    pl.hold = true; pl.holdT = 0;
    if (pl.netAim != null) { pl.aimT = pl.netAim; pl.netAim = null; } // online: the angle the guest saw when pressing
    if (M === G) S.play('charge', { pan: pan(pl.x) });
  }
  function release(M, pl, live) {
    if (!pl.hold) return;
    pl.hold = false;
    if (pl.netHold != null) { pl.holdT = pl.netHold; pl.netHold = null; }
    if (!live || !pl.hasBall) return;
    if (pl.ball && !pl.ball.dead) { // a new throw takes the old ball away
      var ob = pl.ball; ob.dead = true; puff(M, ob.x, ob.y, 'rgba(255,255,255,.9)', 10); ring(M, ob.x, ob.y, 24, '#ffffff', 0.25); delete M.trails[ob.id];
      if (M === G) S.play('recall', { pan: pan(ob.x) });
    }
    var ang = aimAngle(pl), pow = powerOf(pl.holdT), v = P.launch(M.L, ang, pow), hp = P.holdPos({ x: pl.x, y: pl.y }, pl.side);
    pl.ball = M.world.addBall(pl.i, hp.x, hp.y, v.vx, v.vy);
    pl.ball.spin = -pl.side * 8;
    pl.hasBall = false; pl.reload = 0.38; pl.shots++; M.stats[pl.i].shots++; if (M.solo()) { M.soloShots++; M.courtShots = (M.courtShots || 0) + 1; }
    pl.hopV = 520 + pow * 420; pl.sq = -0.35; pl.mood = 'throw'; pl.moodT = 0.4; pl.earV += 6;
    if (M === G) { S.play('throw', { v: pow, pan: pan(pl.x) }); hudShots(); if (pl.kind === 'human') buzz(12); }
    puff(M, hp.x, hp.y + 10, 'rgba(255,255,255,.8)', 5);
    camShake(M, 0.05 + pow * 0.08, pl.side * -2 * pow, 1.5 * pow);
  }
