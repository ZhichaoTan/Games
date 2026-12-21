  // ---------- new ways to win: a court can have a rule of its own (L.rule.k). Here the score is kept and the round decided ----------
  // M.rs: sc = each player's count, need = how many are needed, own = who holds the hoop (king), left = seconds until it blows up (potato)
  function ruleReset(M) {
    var R = M.L.rule, w = M.world, rs; M.rs = null; if (!R) return;
    rs = M.rs = { k: R.k, sc: [0, 0], need: R.n || 0, own: -1, left: R.T || 0, T: R.T || 0, lapse: 0, over: false, hitT: [-9, -9], tick: 99 };
    if (R.k === 'both') rs.need = w.hoops.filter(function (h) { return P.counts(h, 0); }).length;
    if (R.k === 'lamps') rs.need = w.parts.filter(function (p) { return p.t === 'lamp'; }).length;
    if (R.k === 'pop') rs.need = w.parts.filter(function (p) { return p.t === 'balloon' && p.d.of === 1; }).length;
    if (R.k === 'boss') rs.need = w.parts.filter(function (p) { return p.t === 'boss'; }).reduce(function (n, p) { return n + p.hp; }, 0);
  }
  function rulesOn(M) { return M.rs && !M.guest && !M.rs.over && (M.phase === 'live') && M.winner < 0; }
  // something the rule counts happened (called for every event of the world)
  function ruleEvent(M, e) {
    var rs = M.rs, w = M.world, k = rs.k, on = rulesOn(M), who;
    if (!on) return;
    if (k === 'lamps' && e.type === 'lamp') { rs.sc[0] = rs.sc[1] = w.parts.filter(function (p) { return p.t === 'lamp' && p.lit; }).length; }
    else if (k === 'paint' && e.type === 'paint') { [0, 1].forEach(function (i) { rs.sc[i] = w.parts.filter(function (p) { return p.mat === 'paint' && p.own === i; }).length; }); if (rs.sc[e.who] >= rs.need) ruleWin(M, e.who, e.x, e.y); }
    else if (k === 'boss' && e.type === 'hurt') {
      rs.sc[e.who]++;
      if (e.left <= 0 && !w.parts.some(function (p) { return p.t === 'boss' && p.alive; })) ruleWin(M, M.solo() || rs.sc[0] > rs.sc[1] ? 0 : 1, e.x, e.y);
    } else if (k === 'pop' && e.type === 'pop' && e.part.d.of != null) { // a burst balloon is a point for the player it does not belong to
      who = 1 - e.part.d.of; rs.sc[who]++; if (rs.sc[who] >= rs.need && !(M.solo() && who)) ruleWin(M, who, e.x, e.y);
    } else if (k === 'stars' && e.type === 'star') { rs.sc[e.who]++; if (rs.sc[e.who] >= rs.need) ruleWin(M, e.who, e.x, e.y); }
    else if (k === 'dodge' && e.type === 'bonk' && e.ball.owner >= 0 && e.ball.owner !== e.blob.i && w.t - rs.hitT[e.blob.i] > 1) {
      who = e.ball.owner; rs.hitT[e.blob.i] = w.t; rs.sc[who]++;
      pushText(M, rs.sc[who] + ' / ' + rs.need, e.blob.x, e.blob.y - 130, '#ffe14d', 46, 0.9, 'pop');
      if (rs.sc[who] >= rs.need) ruleWin(M, who, e.blob.x, e.blob.y - 60);
    }
  }
  // a basket on a court with a rule. Answers true when the rule has dealt with it (else it wins the round, as always)
  function ruleScore(M, e, who) {
    var rs = M.rs, k = rs && rs.k;
    if (!rs || k === 'lamps') return false;
    if (!rulesOn(M)) return true;
    if (k === 'both') {
      if (!e.fresh) { pushText(M, t('otherHoop'), e.x, e.y - 100, '#ffe9a8', 38, 1.1, 'pop'); return true; }
      rs.sc[who]++; if (rs.sc[who] >= rs.need) ruleWin(M, who, e.x, e.y); else { halfFx(M, e, who); pushText(M, t('oneMore'), e.x, e.y - 100, '#ffffff', 42, 1.1, 'pop'); }
      return true;
    }
    if (k === 'king') { if (rs.own !== who) pushText(M, t('kingNow'), e.x, e.y - 100, A.char(M.chars[who]).c, 42, 1.1, 'pop'); rs.own = who; rs.lapse = M.solo() ? 5 : 0; halfFx(M, e, who); return true; }
    return true;
  }
  function halfFx(M, e, who) { // a basket that does not end the round yet: a smaller celebration
    var C = A.char(M.chars[who]); confetti(M, e.x, e.y, 26); shock(M, e.x, e.y + 12, 80, C.c, 0.5); sparks(M, e.x, e.y + 10, '#fff4c0', 12, 520); camShake(M, 0.2, 0, 4);
    if (M === G) { S.play('swish', { pan: pan(e.x) }); S.play('star', { pitch: 1 + M.rs.sc[who] }); }
    var pl = M.pl[who]; if (pl) { pl.mood = 'happy'; pl.moodT = 1.2; pl.hopV = 480; }
  }
  // clocks and places: the bomb, the held hoop, the big ball over the line
  function ruleStep(M, dt, live) {
    var rs = M.rs, w = M.world, big = w.big, i;
    if (!live) return;
    if (rs.k === 'potato' && big) {
      rs.left -= dt; var s = Math.ceil(rs.left);
      if (s !== rs.tick) { rs.tick = s; if (s <= 5 && s > 0) { S.play('tick', { pitch: s <= 3 ? 1 : 0 }); pushText(M, String(s), big.x, big.y - 96, '#ff6f61', 54, 0.7, 'pop'); } }
      if (rs.left > 0 || !rulesOn(M)) return;
      if (Math.abs(big.x - W / 2) < 16) { rs.left = 3; return; } // right in the middle: a little more time
      var on = big.x < W / 2 ? 0 : 1; // on whose side it is
      if (M.solo() && !on) { boomFx(M, big.x, big.y, 180); rs.left = rs.T; big.x = big.x0; big.y = -big.r; big.vx = big.vy = 0; pushText(M, t('potatoBack'), W / 2, 230, '#ffe9a8', 44, 1.4, 'tag'); return; }
      boomFx(M, big.x, big.y, 230); var loser = M.pl[on]; if (loser) { loser.mood = 'dizzy'; loser.moodT = 3; }
      big.dead = true; w.big = null;
      ruleWin(M, 1 - on, big.x, big.y);
    } else if (rs.k === 'big' && big) {
      if (!rulesOn(M)) return;
      i = big.x > W - M.L.rule.x ? 0 : big.x < M.L.rule.x ? 1 : -1; if (i < 0) return;
      if (M.solo() && i) { big.x = big.x0; big.y = -big.r; big.vx = big.vy = 0; pushText(M, t('bigBack'), W / 2, 230, '#ffe9a8', 44, 1.4, 'tag'); if (M === G) S.play('drop'); return; }
      ruleWin(M, i, big.x, big.y);
    } else if (rs.k === 'king' && rs.own >= 0) {
      rs.sc[rs.own] = Math.min(rs.T, rs.sc[rs.own] + dt);
      if (rs.lapse > 0) { rs.lapse -= dt; if (rs.lapse <= 0) { rs.own = -1; return; } }
      if (rs.sc[rs.own] >= rs.T && rulesOn(M)) { var h = w.hoops[0]; ruleWin(M, rs.own, h ? h.x : W / 2, h ? h.y : H / 2); }
    }
  }
  function boomFx(M, x, y, R) {
    camShake(M, 0.8); M.flash = Math.max(M.flash, 0.35); hitStop(M, 0.07);
    for (var k = 0; k < 26; k++) { var a = Math.random() * TAU, s = 200 + Math.random() * 600; M.fx.push({ k: 'fire', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, r: 10 + Math.random() * 16, g: -200, add: 1 }); }
    shock(M, x, y, R, '#ffd23f', 0.45); sparks(M, x, y, '#ffe9a0', 16, 900);
    for (var k2 = 0; k2 < 10; k2++) { var a2 = Math.random() * TAU; M.fx.push({ k: 'smoke', x: x, y: y, vx: Math.cos(a2) * 90, vy: Math.sin(a2) * 90 - 40, life: 1.2, max: 1.2, r: 22 + Math.random() * 18, g: -60 }); }
    if (M === G) { S.play('boom', { pan: pan(x) }); buzz(50); }
  }
  function ruleWin(M, who, x, y) { M.rs.over = true; roundWin(M, who, 'rule', x, y); }
  // a round won by something else than a plain basket
  function roundWin(M, who, kind, x, y) {
    if (M.winner >= 0) return;
    if (M.mode !== 'solo' && M === G) M.wins[who]++;
    x = clamp(x, 60, W - 60); y = clamp(y, 100, H - 60);
    if (M.mode === 'net') NET.send({ t: 'goal', who: who, kind: kind, x: x, y: y, wins: M.wins, stats: M.stats });
    goalFx(M, x, y, who, kind); if (M === G) buzz([30, 40, 60]);
    goal(M, who, kind, x, y);
  }
  // the words for how to win here: under the ribbon at the start of a round, one line
  function ruleTip(M) { var k = M.rs && M.rs.k; if (!k) return ''; var T = t('ruleTip')[k]; return T ? (M.solo() && T[1] || T[0]) : ''; }
