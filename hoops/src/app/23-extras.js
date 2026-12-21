  // ---------- the extra switches (EX in 00-base.js): each one adds something to a match. All off = the plain game ----------
  // The host (or the one device) decides everything here; online the guest gets the state with each snapshot and the effects as cues.
  var ITEMS = ['triple', 'mini', 'home', 'bomb', 'shield', 'freeze', 'spin', 'wall', 'big', 'scope'];
  var EVENTS = ['moon', 'heavy', 'wind', 'bighoop', 'tinyhoop', 'roam', 'rain', 'dark', 'fast'];
  var EV_WARN = 1.5, EV_LEN = 6.5; // seconds of warning, seconds it lasts
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pickOf(a) { return a[Math.floor(Math.random() * a.length)]; }

  function exReset(M) {
    M.any = Object.keys(M.ex).length > 0;
    M.xs = { itIn: 0, itN: 0, evIn: 0, ev: null, last: '', goldIn: 0, live: 0, grow: 1, dark: 0, k: '', f: 0 }; // (k, f: the event that runs now and how strong it is, 0..1)
    if (!M.any) return;
    M.xs.itIn = rnd(2.2, 3.6); M.xs.evIn = rnd(6, 10); M.xs.goldIn = rnd(7, 13);
    M.world.steal = !!M.ex.steal; M.world.tall = !!M.ex.stun;
  }
  // an effect both screens show: here at once, online also on the guest's screen
  function cue(M, k, d) { showCue(M, k, d); if (M.mode === 'net' && !M.guest) NET.send({ t: 'cue', k: k, d: d }); }

  function exStep(M, dt, live) {
    if (!M.any) return;
    var w = M.world, xs = M.xs, x = M.ex, host = !M.guest, go = w.gold;
    M.pl.forEach(function (pl) { exPlayer(M, pl, dt); });
    if (live) xs.live += dt;
    if (x.items) {
      if (live && host && w.items.length < 2) { xs.itIn -= dt; if (xs.itIn <= 0) { xs.itIn = rnd(4.2, 6.6); spawnItem(M); } }
      for (var i = w.items.length - 1; i >= 0; i--) { var it = w.items[i]; it.a += dt; it.x = it.x0 + Math.sin(it.a * 1.1 + it.id) * 24; it.y = it.y0 + Math.sin(it.a * 1.9) * 12; if (it.gone || it.a > 15) { if (!it.gone && M === G) puff(M, it.x, it.y, 'rgba(255,255,255,.8)', 8); w.items.splice(i, 1); } }
    }
    if (x.gold) {
      if (!go && live && host) { xs.goldIn -= dt; if (xs.goldIn <= 0) { var dir = Math.random() < 0.5 ? 1 : -1; xs.goldIn = 12; w.gold = { x: dir > 0 ? -50 : W + 50, y: 0, y0: rnd(150, 290), vx: dir * (W + 100) / 7.5, a: 0, r: 20, gone: false }; cue(M, 'goldIn', {}); } }
      if (go) { go.a += dt; go.x += go.vx * dt; go.y = go.y0 + Math.sin(go.a * 2.1) * 62; if (go.gone || go.x < -80 || go.x > W + 80) w.gold = null; }
    }
    if (x.grow) xs.grow = 1 + 0.8 * clamp((xs.live - 12) / 26, 0, 1); // nobody scores: the hoops grow
    if (x.event) stepEvent(M, dt, live, host);
    var ev = xs.ev, k = ev && ev.t > 0 ? ev.k : '', f = k ? clamp(Math.min(ev.t / 0.5, (EV_LEN - ev.t) / 0.5), 0, 1) : 0;
    w.gm = k === 'moon' ? 1 - 0.48 * f : k === 'heavy' ? 1 + 0.5 * f : 1;
    w.wx = k === 'wind' ? ev.sd * 460 * f : 0;
    w.rk = xs.grow * (k === 'bighoop' ? 1 + 0.65 * f : k === 'tinyhoop' ? 1 - 0.24 * f : 1);
    w.hox = k === 'roam' ? Math.sin(ev.t * 1.5) * 130 * f : 0; w.hoy = k === 'roam' ? Math.sin(ev.t * 2.3) * 46 * f : 0;
    xs.dark = k === 'dark' ? f : 0; xs.k = k; xs.f = f;
  }
  function stepEvent(M, dt, live, host) {
    var xs = M.xs, ev = xs.ev, w = M.world;
    if (!ev) { if (!live || !host) return; xs.evIn -= dt; if (xs.evIn <= 0) { xs.evIn = rnd(8, 12); startEvent(M); } return; }
    var was = ev.t; ev.t += dt;
    if (was <= 0 && ev.t > 0 && M === G) { S.play('evgo'); camShake(M, 0.15); }
    if (ev.k === 'rain' && host && live && ev.t > 0 && ev.t < EV_LEN - 1.2 && Math.floor(ev.t / 0.42) !== Math.floor(was / 0.42)) { // loose balls fall; whoever knocks one with a ball owns it
      var b = w.addBall(-1, rnd(250, W - 250), -30, rnd(-60, 60), 160); b.loose = true; b.spin = rnd(-6, 6);
    }
    if (ev.t >= EV_LEN) xs.ev = null;
  }
  function eventsFor(M) {
    var L = M.L, w = M.world, last = M.xs.last;
    return EVENTS.filter(function (k) {
      if (k === last || (k === 'dark' && L.dark) || (k === 'moon' && (L.grav || 1) < 0.6) || (k === 'rain' && L.wrap)) return false;
      if (!w.hoops.length && (k === 'bighoop' || k === 'tinyhoop' || k === 'roam')) return false;
      return !(k === 'tinyhoop' && w.hoops.some(function (h) { return (h.d.size || 1) < 0.9 || h.d.pulse; }));
    });
  }
  function startEvent(M, k) { k = k || pickOf(eventsFor(M)); M.xs.last = k; M.xs.ev = { k: k, t: -EV_WARN, sd: Math.random() < 0.5 ? -1 : 1 }; cue(M, 'event', { k: k, sd: M.xs.ev.sd }); }

  // ---- items ----
  function itemsFor(M) {
    var L = M.L, w = M.world, own = !L.ball || L.ball === 'rubber'; // (a court with a ball of its own keeps it)
    return ITEMS.filter(function (k) { return !((k === 'mini' || k === 'home' || k === 'bomb' || k === 'big') && !own) && !(k === 'home' && !w.hoops.length) && !(k === 'wall' && (L.swap || (L.me && L.me.face))) && !(k === 'triple' && L.twin); });
  }
  function freeSpot(w, x, y, r) { // is there room for a bubble?
    var i, p, d;
    for (i = 0; i < w.hoops.length; i++) if (Math.hypot(w.hoops[i].x - x, w.hoops[i].y - y) < 120) return false;
    for (i = 0; i < w.items.length; i++) if (Math.hypot(w.items[i].x - x, w.items[i].y - y) < 190) return false;
    for (i = 0; i < w.parts.length; i++) {
      p = w.parts[i]; if (!p.alive || p.t === 'zone' || p.t === 'pool') continue;
      if (p.hw) { var c = Math.cos(p.a), s = Math.sin(p.a), dx = x - p.x, dy = y - p.y; d = Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - p.hw), Math.max(0, Math.abs(-dx * s + dy * c) - p.hh)); }
      else if (p.t === 'bar') { var ex = p.bx - p.ax, ey = p.by - p.ay, u = clamp(((x - p.ax) * ex + (y - p.ay) * ey) / (ex * ex + ey * ey || 1), 0, 1); d = Math.hypot(x - p.ax - ex * u, y - p.ay - ey * u) - p.rc; }
      else d = Math.hypot(p.x - x, p.y - y) - (p.rc || 30);
      if (d < r + 14) return false;
    }
    return true;
  }
  function spawnItem(M, k) {
    var w = M.world, x, y, n;
    for (n = 0; n < 24; n++) { x = 640 + (Math.random() - 0.5) * 560; y = rnd(130, 500); if (freeSpot(w, x, y, 34)) break; }
    if (n === 24) return null;
    var it = { id: ++M.xs.itN, k: k || pickOf(itemsFor(M)), x: x, y: y, x0: x, y0: y, r: 34, a: 0, gone: false };
    w.items.push(it); return it;
  }
  // player i flew a ball through an item bubble
  function giveItem(M, i, k, x, y) {
    var pl = M.pl[i], op = M.pl[1 - i]; if (!pl) return;
    cue(M, 'item', { i: i, k: k, x: x, y: y });
    if (k === 'triple' || k === 'home' || k === 'bomb') { pl.item = k; pl.itemN = 1; }
    else if (k === 'mini') { pl.item = k; pl.itemN = 2; }
    else if (k === 'scope') pl.scope = 3;
    else if (k === 'shield') pl.shield = 12;
    else if (op && !shielded(M, op)) { // the others are for the other player
      cue(M, 'hex', { i: op.i, k: k });
      if (k === 'freeze') { op.ice = 2.3; op.hold = false; }
      if (k === 'spin') op.spin = 5;
      if (k === 'big') op.giant = 2;
      if (k === 'wall') op.wallT = 6.5;
    }
  }
  function shielded(M, pl) { if (!(pl.shield > 0)) return false; pl.shield = 0; pl.guard = 1; cue(M, 'block', { i: pl.i }); return true; }
  // what kind of ball the next throw is: an item, or a big one from the other player's trick
  function throwKind(M, pl) {
    var o = null;
    if (pl.auto != null) { o = { auto: pl.auto }; pl.auto = null; } // (the computer's ball with wings flaps by itself)
    if (pl.item === 'mini' || pl.item === 'home' || pl.item === 'bomb') { o = o || {}; o.k = pl.item; }
    else if (pl.giant > 0) { o = o || {}; o.k = 'giant'; }
    return o;
  }
  function afterThrow(M, pl) {
    if (pl.scope > 0) pl.scope--;
    if (pl.item) { if (pl.item === 'triple') M.world.split(pl.ball, 3, 26); if (--pl.itemN <= 0) pl.item = ''; } else if (pl.giant > 0) pl.giant--;
  }

  // ---- players: dizzy, frozen, jumping ----
  function stuckNow(M, pl) { var bl = M.world.blobs[pl.i]; return pl.stun > 0 || pl.ice > 0 || !!(bl && bl.out); }
  function behind(M, pl) { return M.wins[1 - pl.i] - M.wins[pl.i] >= 2; }
  function exPlayer(M, pl, dt) {
    var w = M.world, ev = M.xs.ev, k = 1;
    if (pl.stun > 0) { pl.stun -= dt; if (pl.stun <= 0) { pl.stun = 0; pl.guard = 1.5; pl.mood = 'idle'; pl.moodT = 0; pl.hopV = 300; if (M === G) S.play('wake', { pan: pan(pl.x) }); } }
    else if (pl.guard > 0) pl.guard -= dt;
    if (pl.ice > 0) { pl.ice -= dt; if (pl.ice <= 0) { pl.ice = 0; pl.guard = 1; if (M === G) { shards(M, { x: pl.x, y: pl.y - 34, hw: 30, hh: 34 }, 'rgba(200,240,255,.95)', 16); S.play('shatter', { pan: pan(pl.x), v: 0.5 }); } } }
    if (pl.spin > 0) pl.spin -= dt;
    if (pl.shield > 0) pl.shield -= dt;
    if (M.ex.items) { if (pl.wallT > 0) pl.wallT -= dt; for (var i = 0; i < w.parts.length; i++) if (w.parts[i].d.xw === pl.i + 1) { var up = pl.wallT > 0; if (w.parts[i].alive !== up) { w.parts[i].alive = up; if (M === G) puff(M, w.parts[i].x, w.parts[i].y, 'rgba(255,170,210,.9)', 14); } } }
    if (pl.spin > 0) k *= 2.3;
    if (ev && ev.k === 'fast' && ev.t > 0) k *= 1.7;
    if (M.ex.help && behind(M, pl)) k *= 0.76; // two trophies behind: a slower needle
    pl.aimK = k;
  }
  // a hard knock on the head: the player can do nothing for a while. Tapping the button wakes it up sooner
  function daze(M, pl, T) {
    if (M.guest || pl.stun > 0 || pl.guard > 0 || shielded(M, pl)) return;
    pl.stun = pl.stunMax = T; pl.hold = false; pl.ice = 0;
    cue(M, 'stun', { i: pl.i, T: T });
  }
  // a ball on a player's head. Answers true when a switch has dealt with it
  function exBonk(M, e) {
    var pl = M.pl[e.blob.i], b = e.ball; if (!pl || M.phase !== 'live') return false;
    if (M.ex.jump && e.blob.hop > 5) { // it jumped: a header. The ball is its own now, and goes the other way
      if (M.guest) return true;
      b.owner = pl.i; b.touched = true; b.vx = b.vx * 0.5 + pl.side * 330; b.vy = Math.min(b.vy, -620); if (!pl.ball || pl.ball.dead) pl.ball = b;
      cue(M, 'head', { i: pl.i, x: e.x, y: e.y }); return true;
    }
    if (!M.ex.stun || b.owner < 0 || b.owner === pl.i) return false;
    daze(M, pl, clamp(2 + (e.v - 300) / 800 * 1.5, 2, 3.5));
    return true;
  }
  // the moment the button goes down, before any charge
  function pressed(M, pl) {
    var b = pl.ball, w = M.world, fly = b && !b.dead && !b.scored; pl.tapUsed = 0;
    if (pl.stun > 0) { pl.stun = Math.max(0.03, pl.stun - 0.15); pl.sq = 0.35; if (M === G) S.play('tapwake', { pan: pan(pl.x) }); return; }
    if (pl.ice > 0) { pl.ice = Math.max(0.03, pl.ice - 0.12); pl.sq = 0.2; if (M === G) S.play('crack', { v: 0.4 }); return; }
    if (stuckNow(M, pl)) return;
    if (fly && M.L.me && M.L.me.warp && blink(M, pl)) return;
    if (fly && (b.k === 'flap' || (M.ex.flap && !b.flapd))) { throwOfBall(w, b).forEach(function (q) { if (w.flap(q)) { q.flapd = 1; pl.tapUsed = 1; } }); }
    if (M.ex.jump && !pl.hasBall && !pl.tapUsed) { if (jump(M, pl)) pl.tapUsed = 1; }
  }
  // the button came up at once: only a tap. Answers true when it was used for something (then there is no throw)
  function tapped(M, pl) {
    if (stuckNow(M, pl)) return true;
    if (pl.tapUsed) { pl.tapUsed = 0; return true; }
    if (M.ex.jump) { jump(M, pl); return true; }
    return false;
  }
  function jump(M, pl) {
    var bl = M.world.blobs[pl.i]; if (!bl || bl.hop > 0 || bl.air || stuckNow(M, pl)) return false;
    pl.jv = bl.hv = 780; bl.hop = 0.01; pl.sq = -0.35; pl.earV += 9;
    if (M === G) { S.play('jump', { pan: pan(pl.x) }); puff(M, pl.x, pl.y - 4, 'rgba(255,255,255,.85)', 7); }
    return true;
  }
  // a court where the player goes to where its ball is, hovers there and throws from there
  function blink(M, pl) {
    var b = pl.ball, w = M.world, bl = w.blobs[pl.i]; if (!b || b.wet || b.cap >= 0) return false;
    var at = pl.netAt && Math.hypot(pl.netAt[0] - b.x, pl.netAt[1] - b.y) < 320 ? pl.netAt : [b.x, b.y], x = clamp(at[0], 26, W - 26), y = clamp(at[1], 74, H - 24);
    puff(M, pl.x, pl.y - 34, 'rgba(255,255,255,.9)', 12); ring(M, pl.x, pl.y - 34, 44, '#c9a3ff', 0.3);
    throwOfBall(w, b).forEach(function (q) { q.dead = true; delete M.trails[q.id]; });
    bl.air = [x - pl.side * 6, y + P.HOLD_Y]; bl.x = pl.x = bl.air[0]; bl.y = pl.y = bl.air[1];
    pl.ball = null; pl.hasBall = true; pl.reload = 0; pl.airT = 0; pl.tapUsed = 1; pl.hop = 0; pl.hopV = 0; pl.sq = -0.4; pl.earV += 8;
    ring(M, x, y + 34, 50, '#c9a3ff', 0.35); sparks(M, x, y + 34, '#e2ccff', 12, 360);
    if (M === G) S.play('warp', { pan: pan(x) });
    return true;
  }

  // ---- what the players see and hear of it ----
  var ITEM_COL = { triple: '#ffcf3a', mini: '#7fe3ff', home: '#ff8fc0', bomb: '#ff7a4d', shield: '#8fe8b0', freeze: '#9fe6ff', spin: '#c9a3ff', wall: '#ff8fc0', big: '#ffb35c', scope: '#ffffff' };
  function showCue(M, k, d) {
    var pl = d.i != null ? M.pl[d.i] : null, me = M === G, x = pl ? pl.x : W / 2, y = pl ? pl.y - 60 : H / 2;
    if (k === 'stun') {
      pl.mood = 'dizzy'; pl.moodT = d.T; pl.stunMax = d.T; pl.sq = 0.8; pl.earV += 14; pl.hold = false;
      stars(M, x, y - 20); burst(M, x, y - 10, '#ffe14d', 14, 380); shock(M, x, y, 70, '#fff2a0', 0.35); camShake(M, 0.4, 0, 5); hitStop(M, 0.06);
      pushText(M, t('stunT'), x, y - 110, '#ffe14d', 50, 1.2, 'big'); if (me) { S.play('stun', { pan: pan(x) }); buzz(pl.kind === 'human' ? [60, 40, 60] : 30); }
      if (pl.kind !== 'bot') botReact(M, 'iStunned');
    } else if (k === 'block') { shock(M, x, y + 20, 80, '#8fe8b0', 0.45); sparks(M, x, y + 20, '#d8ffe6', 18, 520); pushText(M, t('blockT'), x, y - 100, '#a8f5c4', 42, 1.0, 'pop'); if (me) S.play('block', { pan: pan(x) }); }
    else if (k === 'head') { burst(M, d.x, d.y, A.char(M.chars[d.i]).c, 14, 380); shock(M, d.x, d.y, 60, '#ffffff', 0.3); camShake(M, 0.2, 0, -4); hitStop(M, 0.04); pl.mood = 'proud'; pl.moodT = 1; pushText(M, t('headT'), d.x, d.y - 80, '#ffffff', 46, 1.0, 'pop'); if (me) S.play('head', { pan: pan(d.x) }); }
    else if (k === 'item') { var c = ITEM_COL[d.k] || '#ffffff'; burst(M, d.x, d.y, c, 18, 340); ring(M, d.x, d.y, 44, '#ffffff', 0.3); sparks(M, d.x, d.y, '#ffffff', 8, 420); pushText(M, t('itemN')[d.k], d.x, d.y - 60, c, 40, 1.2, 'pop'); if (me) S.play('item', { pan: pan(d.x) }); if (pl) { pl.mood = 'happy'; pl.moodT = 0.9; } }
    else if (k === 'hex') {
      if (d.k === 'freeze') { shock(M, x, y + 20, 70, '#c4f0ff', 0.4); sparks(M, x, y + 20, '#e6faff', 14, 420); pl.hold = false; pl.mood = 'surprised'; pl.moodT = 2.3; }
      else { shock(M, x, y + 20, 60, ITEM_COL[d.k], 0.4); pl.mood = 'worried'; pl.moodT = 1.4; }
      pushText(M, t('hexN')[d.k], x, y - 90, ITEM_COL[d.k], 38, 1.2, 'pop'); if (me) S.play(d.k === 'freeze' ? 'freeze' : 'hex', { pan: pan(x) });
    } else if (k === 'event') { pushText(M, t('evN')[d.k] + (d.k === 'wind' ? (d.sd > 0 ? ' →' : ' ←') : ''), W / 2, 236, '#ffe14d', 70, EV_WARN + 0.2, 'big'); if (me) S.play('evwarn'); }
    else if (k === 'goldIn') { pushText(M, t('goldInT'), W / 2, 200, '#ffd84d', 52, 1.5, 'big'); if (me) S.play('goldin'); }
  }
  // the extras' part of a snapshot, and back (online)
  function exPack(M) {
    var w = M.world, xs = M.xs, r2 = function (v) { return Math.round(v * 100) / 100; };
    return { p: M.pl.map(function (p) { return [r2(Math.max(0, p.stun)), r2(Math.max(0, p.guard)), r2(Math.max(0, p.ice)), r2(Math.max(0, p.spin)), p.item, p.itemN, p.giant, p.scope, r2(Math.max(0, p.shield)), r2(Math.max(0, p.wallT))]; }),
      i: w.items.map(function (q) { return [q.id, q.k, Math.round(q.x0), Math.round(q.y0), r2(q.a)]; }), g: w.gold ? [Math.round(w.gold.x), Math.round(w.gold.y0), r2(w.gold.vx), r2(w.gold.a)] : 0,
      e: xs.ev ? [xs.ev.k, r2(xs.ev.t), xs.ev.sd] : 0, l: r2(xs.live) };
  }
  function exUnpack(M, m) {
    var w = M.world, xs = M.xs, L = NET.lat();
    m.p.forEach(function (a, i) { var p = M.pl[i]; if (!p) return; p.stun = a[0]; p.guard = a[1]; p.ice = a[2]; p.spin = a[3]; p.item = a[4]; p.itemN = a[5]; p.giant = a[6]; p.scope = a[7]; p.shield = a[8]; p.wallT = a[9]; });
    w.items = m.i.filter(function (a) { return !(xs.eaten === a[0] && w.t - xs.eatT < 0.7); }).map(function (a) { var old = w.items.filter(function (q) { return q.id === a[0]; })[0]; return old || { id: a[0], k: a[1], x: a[2], y: a[3], x0: a[2], y0: a[3], r: 34, a: a[4] + L, gone: false }; });
    if (!m.g) w.gold = null; else { var g = w.gold = w.gold || { r: 20, y: m.g[1], gone: false }; g.x = m.g[0] + m.g[2] * L; g.y0 = m.g[1]; g.vx = m.g[2]; g.a = m.g[3] + L; }
    if (!m.e) xs.ev = null; else if (!xs.ev || xs.ev.k !== m.e[0] || Math.abs(xs.ev.t - m.e[1] - L) > 0.25) xs.ev = { k: m.e[0], t: m.e[1] + L, sd: m.e[2] };
    xs.live = m.l + L;
  }
