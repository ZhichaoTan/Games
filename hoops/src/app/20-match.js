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
  if (SETS.indexOf(prefs.set) < 0) prefs.set = 'all';
  prefs.ex = (Array.isArray(prefs.ex) ? prefs.ex : []).filter(function (k) { return EX.indexOf(k) >= 0; }); // the extra switches that are on
  var solo = store.get('mh_bh_solo', {}); // level id -> stars
  var blitzBest = store.get('mh_bh_blitz', {}); // difficulty -> best score
  function savePrefs() { store.set('mh_bh_prefs', prefs); }
  function chapterOf(L) { return LV.CHAPTERS.filter(function (c) { return c.id === L.ch; })[0] || LV.CHAPTERS[0]; }
  function isOld(L) { return L.ch === 'easy' || L.ch === 'mid' || L.ch === 'hard' || L.ch === 'new'; } // the 44 courts from before the extra chapters

  function newPlayer(i, level, kind, charId) {
    var sp = level[i ? 'p2' : 'p1'];
    return { i: i, kind: kind, ch: charId, spot: sp, seat: i, side: i ? -1 : 1, aimT: i ? SWEEP * 0.5 : 0, aimK: 1, hold: false, holdT: 0, ball: null, hasBall: true, reload: 0,
      sq: 0, hop: 0, hopV: 0, mood: 'idle', moodT: 0, blinkT: 1 + Math.random() * 3, look: [0, 0], shots: 0, plan: null, think: 0.6, wantDown: false, pressT: -1,
      x: sp.x, y: sp.y, ear: 0, earV: 0, emo: null, fire: 0,
      // the extra switches (23-extras.js) and courts where the player moves: dizzy, safe for a moment, frozen, a mad needle (seconds left);
      // the item in hand and for how many throws; big balls, the long aiming line (throws left); a shield; the jump's speed; hovering since
      stun: 0, stunMax: 1, guard: 0, ice: 0, spin: 0, item: '', itemN: 0, giant: 0, scope: 0, shield: 0, wallT: 0, jv: 0, airT: 0, tapUsed: 0, fallT: 0 };
  }
  function aimRange(pl) { return pl.spot.aim || (pl.seat ? [100, 160] : [20, 80]); }
  function aimAngle(pl, tt) {
    var a = aimRange(pl);
    var u = 0.5 - 0.5 * Math.cos(TAU * (tt == null ? pl.aimT : tt) / SWEEP);
    return a[0] + (a[1] - a[0]) * u;
  }
  function powerOf(holdT) { var u = (holdT / CHARGE) % 2; return u <= 1 ? u : 2 - u; }
  // where a player's throw leaves from and how fast it goes, for an angle and a power
  function throwFrom(M, pl, ang, pow) {
    var w = M.world, bl = w.blobs[pl.i], v = P.throwOf(M.L, w.spotAt(pl.i, w.t) || pl, pl.side, ang, pow);
    if (bl && bl.hop) v.y -= bl.hop; // a jump shot
    return v;
  }

  // a match: mode duo|bot|solo|net|blitz|demo
  // opts.ex: the extra switches that are on (a list of keys of EX), opts.set: which courts are drawn (all, old, new)
  function Match(mode, opts) {
    this.mode = mode; this.opts = opts; this.wins = [0, 0]; this.round = 0; this.on = mode !== 'demo';
    this.chars = [opts.c1, opts.c2 || (opts.c1 === prefs.c2 ? prefs.c1 : prefs.c2)]; this.target = opts.target || 5; // (alone, the second one only gives its colour)
    this.ex = {}; if (mode === 'duo' || mode === 'bot' || mode === 'net') (opts.ex || []).forEach(function (k) { this.ex[k] = 1; }, this);
    this.order = drawCourts(mode, this.ex, opts.set || 'all');
    this.li = opts.li || 0;
    this.stats = [{ shots: 0, goals: 0, swish: 0 }, { shots: 0, goals: 0, swish: 0 }];
    this.streak = { who: -1, n: 0 };
    this.diff = opts.diff != null ? opts.diff : 1;
    if (mode === 'blitz') { this.clock = BLITZ_T; this.score = 0; this.chain = 0; this.baskets = 0; this.swishes = 0; this.best = blitzBest[this.diff] || 0; this.skips = 0; }
  }
  // the courts of a match, in order: the first rounds are the gentler ones, and two courts of one chapter do not follow each other
  function drawCourts(mode, ex, set) {
    var all = LV.LEVELS.map(function (_, i) { return i; }).filter(function (i) {
      var L = LV.LEVELS[i];
      if (L.rule && (mode === 'blitz' || mode === 'demo' || !ex.rules)) return false; // courts with their own way to win: only with that switch (and alone)
      if (mode === 'blitz' && L.me && L.me.warp) return false;
      if (mode === 'demo' && (L.dark || (L.me && L.me.warp))) return false; // (behind the menu: courts that can be seen)
      return mode === 'blitz' || mode === 'demo' || set === 'all' || (set === 'old') === isOld(L);
    });
    var order = shuffle(all);
    if (mode === 'solo' || mode === 'demo') return order;
    var n = mode === 'blitz' ? 3 : 2, easy = order.filter(function (i) { return LV.LEVELS[i].easy; }), rest = order.filter(function (i) { return !LV.LEVELS[i].easy; });
    order = easy.slice(0, n).concat(shuffle(easy.slice(n).concat(rest)));
    for (var k = n; k < order.length; k++) for (var q = k; q < order.length; q++) if (LV.LEVELS[order[q]].ch !== LV.LEVELS[order[k - 1]].ch) { var x = order[q]; order.splice(q, 1); order.splice(k, 0, x); break; }
    return order;
  }
  Match.prototype.levelIndex = function () { return this.mode === 'solo' ? this.li : this.order[this.round % this.order.length]; };
  Match.prototype.solo = function () { return this.mode === 'solo' || this.mode === 'blitz'; };
  Match.prototype.start = function () {
    var L = LV.LEVELS[this.levelIndex()], M = this;
    this.L = L; this.round++;
    SWEEP = DIFF[this.diff].sweep;
    this.world = new P.World(L, { solo: this.solo(), rim: DIFF[this.diff].rim, walls: !!this.ex.items });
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
    this.trails = {}; this.soloShots = 0; this.courtShots = 0; this.bars = 0; this.amb = this.amb || Math.random() * 50; this.excite = 0; this.goalReal = 0; this.cupFly = null; this.closeT = 0; this.goldHoop = false;
    ruleReset(this); exReset(this);
    camReset(this); this.cam.z = this.mode === 'demo' ? 1 : 1.08;
    bgCache.key = '';
    if (this === G) { hudRound(); showTip(this); if (this.mode === 'net' && !this.guest) NET.sendStart(this); }
  };
  // the line that says what is new on this court, or how to win here ('' on the 44 first courts)
  function tipOf(M) {
    var r = ruleTip(M); if (r || !M.L || isOld(M.L)) return r;
    var T = LV.TIPS[M.L.id] || LV.TIPS[M.L.kind]; return T ? T[lang] : '';
  }
  // courts with something to explain (a tip under the ribbon) wait a little longer
  function introLen(M) { return M.mode === 'demo' ? 0.3 : M.mode === 'blitz' ? 0.55 : (M.mode === 'solo' ? 1.0 : 1.25) + (tipOf(M) ? 0.75 : 0); }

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
    exStep(M, dt, live);
    M.pl.forEach(function (pl) { stepPlayer(M, pl, dt, live); });
    w.events.length = 0;
    w.step();
    handleEvents(M, w.events);
    if (M.rs) ruleStep(M, dt, M.phase === 'live');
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
    var w = M.world, bl = w.blobs[pl.i], me = M.L.me;
    if (bl) { pl.x = bl.x; pl.y = bl.y; }
    if (M.L.swap || (me && me.face)) takeSeat(M, pl);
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
    var target = pl.ball && !pl.ball.dead ? pl.ball : (w.hoops[0] || w.big || { x: W / 2, y: H / 2 });
    var lx = target.x - pl.x, ly = target.y - (pl.y - 40), ll = Math.hypot(lx, ly) || 1;
    pl.look[0] += (lx / ll - pl.look[0]) * Math.min(1, dt * 10); pl.look[1] += (ly / ll - pl.look[1]) * Math.min(1, dt * 10);
    // the ball comes back
    if (pl.ball && pl.ball.dead) pl.ball = null;
    if (!pl.hasBall) { pl.reload -= dt; if (pl.reload <= 0) { pl.hasBall = true; pl.earV -= 2; if (M === G) S.play('reload', { pan: pan(pl.x) }); } }
    var stuck = stuckNow(M, pl); // dizzy, frozen or off the court: nothing moves
    if (stuck && pl.hold) pl.hold = false;
    if (!pl.hold) { if (!stuck) pl.aimT += pl.aimK === 1 ? dt : dt * pl.aimK; }
    else pl.holdT += dt;
    if (bl) stepBody(M, pl, bl, dt);
    if (pl.kind === 'bot') botStep(M, pl, dt, live);
    if (M.guest) { guestInput(M, pl, dt, live); return; } // the host decides; the guest only shows its own press at once
    if (pl.kind === 'remote') { netRemote(M, pl, live); return; }
    // input. A press while the ball is still coming back is kept: the charge starts the moment the ball is back
    var down = pl.wantDown;
    if (down && pl.pressT < 0) { pl.pressT = 0; if (live) pressed(M, pl); }
    if (down && !pl.hold && live && pl.hasBall && !stuck) press(M, pl, live);
    if (!down && pl.pressT >= 0) { var quick = pl.pressT < TAP; pl.pressT = -1; if (live && quick && tapped(M, pl)) pl.hold = false; else release(M, pl, live); }
    if (pl.pressT >= 0) pl.pressT += dt;
  }
  // what the courts do with the player's body: charging lifts it or makes it run, a jump, hovering where its ball was
  function stepBody(M, pl, bl, dt) {
    var me = M.L.me;
    if (me && (me.lift || me.run)) { bl.ch = pl.hold ? powerOf(pl.holdT) : bl.ch < 0.004 ? 0 : bl.ch * Math.exp(-dt * 9); if (me.run && pl.hold && M === G && Math.random() < dt * 14) puff(M, pl.x - pl.side * 18, pl.y - 4, 'rgba(255,255,255,.7)', 1); }
    if (bl.hop > 0 || pl.jv) {
      pl.jv -= 2600 * dt; bl.hop += pl.jv * dt; bl.hv = pl.jv;
      if (bl.hop <= 0) { bl.hop = 0; bl.hv = pl.jv = 0; pl.sq = 0.5; pl.earV -= 4; if (M === G) land(M, pl); }
    }
    if (bl.air) { pl.airT += dt; if (pl.airT > (pl.hasBall ? 2.6 : 0.32)) comeDown(M, pl, bl); }
    pl.fallT = bl.out ? pl.fallT + dt : 0;
  }
  // on some courts the two players change places or ride to the other side: then the aim is the other one's
  function takeSeat(M, pl) {
    var s = M.world.seat(pl.i, M.world.t); if (s === pl.seat) return;
    pl.seat = s; pl.side = s ? -1 : 1; pl.spot = M.L[s ? 'p2' : 'p1'];
    if (M.L.swap) { puff(M, pl.x, pl.y - 34, 'rgba(255,255,255,.9)', 12); ring(M, pl.x, pl.y - 34, 46, '#ffffff', 0.35); pl.hop = 60; pl.hopV = 0; pl.earV += 8; if (M === G && pl.i === 0) S.play('swap'); }
  }
  // back from hovering to the court
  function comeDown(M, pl, bl) {
    if (M === G) puff(M, bl.air[0], bl.air[1] - 30, 'rgba(255,255,255,.85)', 8);
    bl.air = null; pl.airT = 0; pl.hold = false; pl.hop = 90; pl.hopV = -100;
  }
  function land(M, pl) { puff(M, pl.x - 20, pl.y - 4, 'rgba(255,255,255,.8)', 4); puff(M, pl.x + 20, pl.y - 4, 'rgba(255,255,255,.8)', 4); S.play('land', { pan: pan(pl.x) }); }
  // online, on the host: the guest's press and throw, with the angle, power and world time the guest saw.
  // The ball is flown on from that time, so it is where the guest's own screen already shows it
  function netRemote(M, pl, live) {
    var q = pl.netQ; if (!q) return;
    while (q.length) {
      var m = q.shift(), stuck = stuckNow(M, pl);
      if (m.t === 'k') { if (live) { pl.netAt = m.x != null ? [m.x, m.y] : null; pressed(M, pl); pl.netAt = null; } continue; } // the button went down
      if (m.t === 'j') { pl.hold = false; if (live) tapped(M, pl); continue; } // it was only a tap
      if (m.t === 'p') { if (live && pl.hasBall && !pl.hold && !stuck) { pl.hold = true; pl.holdT = 0; pl.aimT = m.a; if (M === G) S.play('charge', { pan: pan(pl.x) }); } continue; }
      if (!live || stuck || (!pl.hasBall && pl.reload > 0.25)) { pl.hold = false; continue; }
      pl.hasBall = true; pl.hold = true; pl.aimT = m.a; pl.holdT = m.h;
      release(M, pl, live);
      var b = pl.ball, w = M.world;
      if (b) { var th = throwOfBall(w, b); th.forEach(function (x) { x.gs = m.s; }); w.catchUp(th, Math.max(w.t - 0.4, Math.min(m.wt, w.t)), w.t); }
    }
  }
  function press(M, pl, live) {
    if (!live || !pl.hasBall) return;
    pl.hold = true; pl.holdT = 0;
    if (pl.netAim != null) { pl.aimT = pl.netAim; pl.netAim = null; } // online: the angle the guest saw when pressing
    if (M === G) S.play('charge', { pan: pan(pl.x) });
  }
  // all pieces of one throw (a ball that split, or its twin on a mirror court)
  function throwOfBall(w, b) { var n = Math.floor(b.id); return w.balls.filter(function (q) { return !q.dead && Math.floor(q.id) === n; }); }
  // a new throw takes the player's old ball away; with the switch 'multi' two older throws may stay
  function clearOld(M, pl) {
    var w = M.world, ages = {}, ids = [];
    w.balls.forEach(function (b) { if (b.dead || b.keep || b.loose || b.owner !== pl.i) return; var n = Math.floor(b.id); if (ages[n] == null) { ages[n] = b.age; ids.push(n); } });
    ids.sort(function (a, b) { return ages[b] - ages[a]; });
    ids.slice(0, Math.max(0, ids.length - (M.ex.multi ? 2 : 0))).forEach(function (n) {
      var first = true;
      w.balls.forEach(function (ob) {
        if (ob.dead || Math.floor(ob.id) !== n || ob.owner !== pl.i || ob.keep) return;
        ob.dead = true; puff(M, ob.x, ob.y, 'rgba(255,255,255,.9)', 10); ring(M, ob.x, ob.y, 24, '#ffffff', 0.25); delete M.trails[ob.id];
        if (M === G && first) { S.play('recall', { pan: pan(ob.x) }); first = false; }
      });
    });
  }
  function release(M, pl, live) {
    if (!pl.hold) return;
    pl.hold = false;
    if (pl.netHold != null) { pl.holdT = pl.netHold; pl.netHold = null; }
    if (!live || !pl.hasBall) return;
    clearOld(M, pl);
    var ang = aimAngle(pl), pow = powerOf(pl.holdT), v = throwFrom(M, pl, ang, pow);
    pl.ball = M.world.throwBall(pl.i, v.x, v.y, v.vx, v.vy, throwKind(M, pl));
    pl.ball.spin = -pl.side * 8;
    afterThrow(M, pl);
    pl.hasBall = false; pl.reload = 0.38; pl.airT = 0; pl.shots++; M.stats[pl.i].shots++; if (M.solo()) { M.soloShots++; M.courtShots = (M.courtShots || 0) + 1; }
    pl.hopV = 520 + pow * 420; pl.sq = -0.35; pl.mood = 'throw'; pl.moodT = 0.4; pl.earV += 6;
    if (M === G) { S.play('throw', { v: pow, pan: pan(pl.x) }); hudShots(); if (pl.kind === 'human') buzz(12); }
    puff(M, v.x, v.y + 10, 'rgba(255,255,255,.8)', 5);
    camShake(M, 0.05 + pow * 0.08, pl.side * -2 * pow, 1.5 * pow);
  }
