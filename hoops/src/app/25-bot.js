  // ---------- the bot ----------
  // think: seconds before it aims again; dp, dt: how far its hold and its press may be off (of the charge time, in seconds);
  // miss: how often it takes its best near miss instead of a shot that goes in; watch: how long it lets its last ball fly first
  var BOT = [ // easy, normal, hard
    { think: [2.1, 3.3], dp: 0.13, dt: 0.085, miss: 0.7, watch: 3.0 },
    { think: [1.3, 2.2], dp: 0.075, dt: 0.05, miss: 0.5, watch: 2.3 },
    { think: [0.75, 1.3], dp: 0.04, dt: 0.026, miss: 0.3, watch: 1.6 }
  ];
  var BOT_DEMO = { think: [0.9, 1.6], dp: 0.05, dt: 0.035, miss: 0.3, watch: 2.2 };
  function botLevel(M) {
    if (M.mode === 'demo') return BOT_DEMO;
    var b = BOT[M.opts.lv != null ? M.opts.lv : 1];
    // two trophies ahead of you, it eases off a little (it never plays better than its level)
    if (M.mode === 'bot' && M.wins && M.wins[1] - M.wins[0] >= 2) return b.lead || (b.lead = { think: [b.think[0] * 1.3, b.think[1] * 1.3], dp: b.dp * 1.2, dt: b.dt * 1.2, miss: Math.min(0.85, b.miss + 0.15), watch: b.watch });
    return b;
  }
  function botFirstThink(M) { return M.mode === 'demo' ? 0.6 : botLevel(M).think[0]; } // after "go" it looks a moment before its first throw
  function botStep(M, pl, dt, live) {
    var lvB = botLevel(M);
    if (pl.emoWait != null) { pl.emoWait -= dt; if (pl.emoWait <= 0) { var k = pl.emoNext; pl.emoWait = null; if (M === G && M.phase !== 'done') emote(M, pl.i, k); } }
    if (!live) { pl.wantDown = false; pl.plan = null; return; }
    if (pl.plan && pl.plan.exec) { // carry out: press at tp, let go at tr (world time)
      var now = M.world.t, pn = pl.plan;
      if (!pl.hold && !pn.pressed && now >= pn.tp) { pl.wantDown = true; pn.pressed = true; }
      if (pn.pressed && now >= pn.tr) { pl.wantDown = false; pl.plan = null; pl.think = lvB.think[0] + Math.random() * (lvB.think[1] - lvB.think[0]); }
      return;
    }
    if (pl.ball && !pl.ball.dead && pl.ball.age < lvB.watch) return; // let its last ball fly a while first
    if (!pl.hasBall) return;
    if (pl.think > 0) { pl.think -= dt; return; }
    if (!pl.plan) pl.plan = { list: [], k: 0, hits: [], best: null, t0: M.world.t, aim0: pl.aimT };
  }
  // the bot's search runs once per frame with a time budget (it flies candidate shots in a copy of the world)
  function botSearch(M, budgetMs) {
    var t0 = performance.now();
    M.pl.forEach(function (pl) {
      var pn2 = pl.plan; if (!pn2 || pn2.exec || pl.kind !== 'bot') return;
      var lvB = botLevel(M);
      var w = M.world, riding = !!(w.blobs[pl.i] && w.blobs[pl.i].on), hp = P.holdPos({ x: pl.x, y: pl.y }, pl.side);
      var lag = w.t - pn2.t0; // the plan is made against the time it started; if the search ran long, shift later
      if (!pn2.list.length) {
        for (var a = 0; a < 26; a++) for (var b = 0; b < 15; b++) pn2.list.push([0.35 + a * (SWEEP / 26), 0.06 + b * (CHARGE * 0.94 / 15)]);
        shuffle(pn2.list);
      }
      while (pn2.k < pn2.list.length && performance.now() - t0 < budgetMs) {
        var c = pn2.list[pn2.k++], tp = pn2.t0 + c[0], tr = tp + c[1];
        if (tp < w.t + 0.03) continue; // that moment has passed
        var ang = aimAngle(pl, pn2.aim0 + c[0]), pow = powerOf(c[1]), v = P.launch(M.L, ang, pow);
        if (riding) hp = P.holdPos(w.spotAt(pl.i, tr), pl.side); // standing on a lift: where it will be at the release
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
    else if (what === 'emote') pick = r < 0.75 ? BOT_REPLY[k] : null;
    if (pick == null) return;
    pl.emoNext = pick; pl.emoWait = what === 'emote' ? 0.7 + Math.random() * 0.5 : 0.35 + Math.random() * 0.4;
  }
