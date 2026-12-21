  // ---------- the bot ----------
  // think: seconds before it aims again; dp, dt: how far its hold and its press may be off (of the charge time, in seconds);
  // miss: how often it takes its best near miss instead of a shot that goes in; watch: how long it lets its last ball fly first
  // with the extra switches: tap: seconds between its taps when it is dizzy or frozen; dodge: how often it jumps when a ball comes;
  // want: how often it goes for an item or for your head when it has no shot that goes in (and half as often it aims at your head from the start)
  var BOT = [ // easy, normal, hard
    { think: [2.1, 3.3], dp: 0.13, dt: 0.085, miss: 0.7, watch: 3.0, tap: 0.62, dodge: 0.15, want: 0.3 },
    { think: [1.3, 2.2], dp: 0.075, dt: 0.05, miss: 0.5, watch: 2.3, tap: 0.38, dodge: 0.35, want: 0.45 },
    { think: [0.75, 1.3], dp: 0.04, dt: 0.026, miss: 0.3, watch: 1.6, tap: 0.22, dodge: 0.6, want: 0.6 }
  ];
  var BOT_DEMO = { think: [0.9, 1.6], dp: 0.05, dt: 0.035, miss: 0.3, watch: 2.2, tap: 0.3, dodge: 0.4, want: 0.4 };
  function botLevel(M, pl) {
    if (pl && pl.skill) return pl.skill; // (dev/botsim.js: a player of its own strength)
    if (M.mode === 'demo') return BOT_DEMO;
    var b = BOT[M.opts.lv != null ? M.opts.lv : 1];
    // two trophies ahead of you, it eases off a little (it never plays better than its level)
    if (M.mode === 'bot' && M.wins && M.wins[1] - M.wins[0] >= 2) return b.lead || (b.lead = { think: [b.think[0] * 1.3, b.think[1] * 1.3], dp: b.dp * 1.2, dt: b.dt * 1.2, miss: Math.min(0.85, b.miss + 0.15), watch: b.watch, tap: b.tap * 1.2, dodge: b.dodge * 0.8, want: b.want });
    return b;
  }
  function botFirstThink(M) { return M.mode === 'demo' ? 0.6 : botLevel(M).think[0]; } // after "go" it looks a moment before its first throw
  function botStep(M, pl, dt, live) {
    var lvB = botLevel(M, pl);
    if (pl.emoWait != null) { pl.emoWait -= dt; if (pl.emoWait <= 0) { var k = pl.emoNext; pl.emoWait = null; if (M === G && M.phase !== 'done') emote(M, pl.i, k); } }
    if (!live) { pl.wantDown = false; pl.plan = null; return; }
    if (stuckNow(M, pl)) { // dizzy or frozen: it taps too, but not as fast as you can
      pl.wantDown = false; pl.plan = null; pl.tapT = (pl.tapT || lvB.tap) - dt;
      if (pl.tapT <= 0) { pl.tapT = lvB.tap * (0.7 + Math.random() * 0.6); pressed(M, pl); }
      return;
    }
    if (M.ex.jump) botDodge(M, pl, lvB);
    if (pl.plan && pl.plan.exec) { // carry out: press at tp, let go at tr (world time)
      var now = M.world.t, pn = pl.plan;
      if (!pl.hold && !pn.pressed && now >= pn.tp) { pl.wantDown = true; pn.pressed = true; }
      if (pn.pressed && now >= pn.tr) { pl.wantDown = false; pl.plan = null; pl.think = lvB.think[0] + Math.random() * (lvB.think[1] - lvB.think[0]); }
      return;
    }
    if (pl.ball && !pl.ball.dead && pl.ball.age < lvB.watch) return; // let its last ball fly a while first
    if (!pl.hasBall) return;
    if (pl.think > 0) { pl.think -= dt; return; }
    if (M.rs && M.rs.k === 'king' && M.rs.own === pl.i) { pl.think = 0.8; return; } // it holds the hoop: no hurry
    var op = M.pl[1 - pl.i];
    if (!pl.plan) pl.plan = { list: [], k: 0, hits: [], goods: [], heads: [], best: null, t0: M.world.t, aim0: pl.aimT, head: !!M.ex.stun && op && op.stun <= 0 && op.guard <= 0 && Math.random() < lvB.want * 0.5 };
  }
  // a ball flies at its head: it may jump (each ball once)
  function botDodge(M, pl, lvB) {
    var w = M.world, bl = w.blobs[pl.i]; if (!bl || bl.hop > 0) return;
    for (var i = 0; i < w.balls.length; i++) {
      var b = w.balls[i]; if (b.dead || b.keep || b.owner === pl.i || b.cap >= 0 || b.dodged) continue;
      for (var q = 0.12; q < 0.3; q += 0.06) if (Math.hypot(b.x + b.vx * q - pl.x, b.y + b.vy * q + w.g * q * q / 2 - pl.y + 36) < 54) { b.dodged = 1; if (Math.random() < lvB.dodge) jump(M, pl); return; }
    }
  }
  // how its throw would go: the angle its needle has at aim time aimT and the power of a hold, from where it stands at time tr
  function botThrow(M, pl, aimT, hold, tr) {
    var w = M.world, L = M.L, s = w.seat(pl.i, tr), sp = L[s ? 'p2' : 'p1'], a = sp.aim || (s ? [100, 160] : [20, 80]), u = 0.5 - 0.5 * Math.cos(TAU * aimT / SWEEP);
    return P.throwOf(L, w.spotAt(pl.i, tr) || pl, s ? -1 : 1, a[0] + (a[1] - a[0]) * u, powerOf(hold));
  }
  function botKind(pl, auto) { var k = pl.item === 'mini' || pl.item === 'home' || pl.item === 'bomb' ? pl.item : !pl.item && pl.giant > 0 ? 'giant' : ''; if (!k && auto == null) return null; var o = {}; if (k) o.k = k; if (auto != null) o.auto = auto; return o; }
  // on a court where a second press puts it where its ball is: is there a good moment coming up? (looks at one moment a frame)
  function botWarp(M, pl) {
    var w = M.world, b = pl.ball; if (!b || b.dead || b.scored || b.wet || b.cap >= 0 || b.age < 0.2 || (pl.plan && pl.plan.exec)) return;
    var ahead = 0.08 + Math.random() * 0.5, c = w.clone(), q = Object.assign({}, b), n = Math.round(ahead / DT); c.balls.push(q);
    for (var i = 0; i < n && !q.dead; i++) { c.events.length = 0; c.step(); }
    if (q.dead || q.x < 40 || q.x > W - 40 || q.y < 90 || q.y > H - 60) return;
    for (var k = 0; k < 7; k++) {
      var hold = 0.12 + k * 0.13, a = aimAngle(pl, pl.aimT + ahead * pl.aimK), v = P.launch(M.L, a, powerOf(hold)), r = w.tryShot(pl.i, q.x, q.y, v.vx, v.vy, 3, w.t + ahead + hold);
      if (r.hit) { var lv = botLevel(M, pl); if (Math.random() < lv.miss * 0.6) return; pl.plan = { exec: true, tp: w.t + ahead, tr: w.t + ahead + Math.max(0.02, hold + (Math.random() * 2 - 1) * lv.dp), pressed: false }; return; }
    }
  }
  function enough(pn) { return pn.head ? pn.heads.length >= 2 : pn.hits.length >= 3; }
  // the bot's search runs once per frame with a time budget (it flies candidate shots in a copy of the world)
  function botSearch(M, budgetMs) {
    var t0 = performance.now();
    M.pl.forEach(function (pl) {
      if (pl.kind !== 'bot') return;
      if (M.L.me && M.L.me.warp && !stuckNow(M, pl)) botWarp(M, pl);
      var pn2 = pl.plan; if (!pn2 || pn2.exec) return;
      var lvB = botLevel(M, pl), op = M.pl[1 - pl.i], fly = M.L.ball === 'flap';
      var w = M.world;
      var lag = w.t - pn2.t0; // the plan is made against the time it started; if the search ran long, shift later
      if (!pn2.list.length) {
        for (var a = 0; a < 26; a++) for (var b = 0; b < 15; b++) pn2.list.push([0.35 + a * (SWEEP / 26), (M.ex.jump ? TAP + 0.02 : 0.06) + b * (CHARGE * 0.94 / 15)]);
        shuffle(pn2.list);
      }
      while (pn2.k < pn2.list.length && performance.now() - t0 < budgetMs) {
        var c = pn2.list[pn2.k++], tp = pn2.t0 + c[0], tr = tp + c[1];
        if (tp < w.t + 0.03) continue; // that moment has passed
        var v = botThrow(M, pl, pn2.aim0 + c[0] * pl.aimK, c[1], tr), auto = fly ? pickOf([null, 250, 360, 470]) : null;
        var r = w.tryShot(pl.i, v.x, v.y, v.vx, v.vy, 3.6, tr, botKind(pl, auto));
        var cand = { tp: tp, tr: tr, near: r.near, ft: r.t || 9, auto: auto };
        if (M.ex.stun && r.bonk > 280 && op && op.stun <= 0 && op.guard <= 0) pn2.heads.push(cand); // your head
        if (r.hit) pn2.hits.push(cand);
        else if (M.any && ((r.item && !pl.item) || pn2.heads[pn2.heads.length - 1] === cand)) pn2.goods.push(cand); // an item, or your head
        if (!pn2.best || cand.near < pn2.best.near) pn2.best = cand;
        if (enough(pn2) && M.mode !== 'demo') break;
      }
      var done = pn2.k >= pn2.list.length || enough(pn2);
      if (!done && lag < 1.2) return;
      var valid = function (x) { return x.tp > w.t + 0.03; };
      var hits = pn2.hits.filter(valid), goods = pn2.goods.filter(valid), heads = pn2.head ? pn2.heads.filter(valid) : [];
      var pick = heads.length ? heads[0] : hits.length && Math.random() >= lvB.miss ? hits.sort(function (x, y) { return x.tp + x.ft - y.tp - y.ft; })[0]
        : goods.length && Math.random() < lvB.want ? goods[0] : (pn2.best && valid(pn2.best) ? pn2.best : null);
      if (!pick) { pl.plan = null; pl.think = 0.2; return; }
      // the needle must be where the plan expects: it is if the bot has not pressed since t0 (aimT runs with world time)
      var jt = (Math.random() * 2 - 1) * lvB.dt, jp = (Math.random() * 2 - 1) * lvB.dp * CHARGE;
      var tp2 = Math.max(w.t + 0.02, pick.tp + jt);
      pl.auto = pick.auto;
      pl.plan = { exec: true, tp: tp2, tr: tp2 + Math.max(M.ex.jump ? TAP + 0.03 : 0.02, (pick.tr - pick.tp) + jp), pressed: false };
    });
  }
  // the bot answers what happens with a face and a word now and then (vs computer only)
  var BOT_REPLY = [2, 0, 5, 0, 0, 2]; // what it says back to each of your six emotes
  function botReact(M, what, k) {
    if (!M || M !== G || M.mode !== 'bot') return;
    var pl = M.pl[1]; if (!pl || pl.kind !== 'bot' || pl.emoWait != null) return;
    var pick = null, r = Math.random();
    if (what === 'theyScored') pick = r < 0.5 ? 4 : r < 0.75 ? 1 : null;
    else if (what === 'iScored') pick = r < 0.6 ? 2 : r < 0.8 ? 0 : null;
    else if (what === 'theyClose') pick = r < 0.3 ? 5 : r < 0.5 ? 1 : null;
    else if (what === 'bonk') pick = r < 0.6 ? 3 : null;
    else if (what === 'iStunned') pick = r < 0.4 ? 2 : r < 0.55 ? 0 : null;
    else if (what === 'emote') pick = r < 0.75 ? BOT_REPLY[k] : null;
    if (pick == null) return;
    pl.emoNext = pick; pl.emoWait = what === 'emote' ? 0.7 + Math.random() * 0.5 : 0.35 + Math.random() * 0.4;
  }
