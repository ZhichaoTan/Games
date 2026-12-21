  // ---------- online: what the host sends 30 times a second, how the guest takes it over, and the guest's button ----------
  // The host's page runs the game. A message may get lost, so each one is complete; only what is as it was at the start of the round is
  // left out. The guest's page runs the same world on the host's clock, so it shows everything where it is now, not where it was.
  // The guest's own button works at once. Each thing it does has a number (NET.seq), and the host sends back the last number it has
  // seen (ak). Until then the guest keeps its own ball and its own body as it has them. What broke or changed on the guest's page after
  // the moment a message tells of (lt) is not put back by that message either: so nothing flickers.
  var NONE = {}, STILL = [0, 0, 0, 0, 0];
  function r1(v) { return Math.round(v * 10) / 10; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function part10(id) { return r1(id - Math.floor(id)); } // which piece of a throw a ball is (0, .1, .2 ... ; .5 its twin in the mirror)

  // ---- the host packs the match ----
  function packPart(p, t) {
    var d = p.d, o = {}, n = 0;
    function put(k, v) { o[k] = v; n++; }
    if (d.xw) return null; // (the walls of the item 'wall' follow the players' clocks)
    if (!p.alive) put('x', 1);
    else {
      if (p.fall) put('f', [r1(p.fall.y), r1(p.fall.v), r3(p.fall.a), r3(p.fall.w)]);
      if (p.open || p.opening) put('o', [r3(p.open), p.opening ? 1 : 0, r3(p.shutT)]);
      if (p.hp !== p.hp0) put('h', p.hp);
      if (Math.abs(p.fa) > 0.0005 || Math.abs(p.fw) > 0.0005) put('a', [r3(p.fa), r3(p.fw)]);
      if (Math.abs(p.ch) > 0.05 || Math.abs(p.cv) > 0.05) put('c', [r1(p.ch), r1(p.cv)]);
      if (d.punch && t - p.trg < d.punch.T) put('t', r3(p.trg));
      if (p.re > t) put('r', r3(p.re));
      if (t - p.hurtT < 1) put('u', r3(p.hurtT));
    }
    if (p.pressed) put('p', 1);
    if (p.lit) put('l', 1);
    if (p.own >= 0) put('w', p.own);
    return n ? o : null;
  }
  function packBall(b, t) {
    var o = null, K = P.BALLS[b.k];
    function put(k, v) { (o = o || {})[k] = v; }
    if (b.gs) put('g', b.gs);
    if (b.k) put('k', b.k);
    if (Math.abs(b.r - (K && K.r || P.BALL_R)) > 0.05) put('r', r1(b.r));
    if (b.kid) put('d', b.kid);
    if (b.cap >= 0) put('c', [b.cap, r3(b.capT), b.capD]);
    if (b.capCool > 0) put('q', r3(b.capCool));
    if (b.wet) put('w', [r3(b.wet), b.sink || 0.55]);
    if (b.tr >= 0 && b.trT > t) put('t', [b.tr, r3(b.trT)]);
    if (b.owi >= 0) put('o', b.owi);
    if (b.apart > t) put('a', r3(b.apart));
    if (b.turn && !b.touched) put('n', r3(b.turn));
    if (b.warp > 0) put('p', r3(b.warp));
    if (t - b.flT < 0.5) put('f', r3(b.flT));
    var a = [r1(b.id), b.owner, r1(b.x), r1(b.y), r1(b.vx), r1(b.vy), r3(b.rot), (b.scored ? 1 : 0) | (b.rimmed ? 2 : 0) | (b.touched ? 4 : 0) | (b.loose ? 8 : 0) | (b.flapd ? 16 : 0), r3(b.age)];
    if (o) a.push(o);
    return a;
  }
  // the extra switches: the players' clocks and what they have in hand, the bubbles, the golden ball, the surprise that runs now
  function exPack(M) {
    var w = M.world, xs = M.xs, r2 = function (v) { return Math.round(Math.max(0, v) * 100) / 100; };
    return { p: M.pl.map(function (p) { return [r2(p.stun), r2(p.guard), r2(p.ice), r2(p.spin), p.item, p.itemN, p.giant, p.scope, r2(p.shield), r2(p.wallT), r2(p.stunMax)]; }),
      i: w.items.map(function (q) { return [q.id, q.k, Math.round(q.x0), Math.round(q.y0), r2(q.a)]; }), g: w.gold ? [Math.round(w.gold.x), Math.round(w.gold.y0), r1(w.gold.vx), r2(w.gold.a)] : 0,
      e: M.xs.ev ? [xs.ev.k, Math.round(xs.ev.t * 100) / 100, xs.ev.sd] : 0, l: r2(xs.live) };
  }
  function packSnap(M) {
    var w = M.world, t = w.t, rs = M.rs, pa = [], ho = [], o;
    var m = { t: 'f', n: ++NET.n, e: NET.epoch, wt: r3(t), ph: M.phase, pt: r3(M.pt), ak: NET.ak || 0,
      pl: M.pl.map(function (p) { return [p.hold ? 1 : 0, r3(p.holdT), r3(p.aimT), p.hasBall ? 1 : 0, p.ball && !p.ball.dead ? r1(p.ball.id) : 0, p.shots, r3(p.reload)]; }),
      b: w.balls.filter(function (b) { return !b.dead; }).map(function (b) { return packBall(b, t); }) };
    w.parts.forEach(function (p, i) { o = packPart(p, t); if (o) pa.push([i, o]); }); if (pa.length) m.pa = pa;
    w.hoops.forEach(function (h, i) { if (Math.abs(h.ch) > 0.05 || Math.abs(h.cv) > 0.05 || h.done || (h.d.lock && !h.lock)) ho.push([i, r1(h.ch), r1(h.cv), h.lock ? 1 : 0, h.done]); }); if (ho.length) m.ho = ho;
    o = w.blobs.map(function (b) { return b.hop || b.ox || b.sv || b.out || b.air ? [r1(b.hop), r1(b.hv), r1(b.ox), r1(b.sv), r3(b.out)].concat(b.air ? [r1(b.air[0]), r1(b.air[1])] : []) : 0; }); if (o.some(Boolean)) m.bl = o;
    if (rs) m.rs = [r3(rs.sc[0]), r3(rs.sc[1]), rs.own, r3(rs.left), r3(rs.lapse)];
    if (M.any) m.x = exPack(M);
    return m;
  }

  // ---- the guest takes it over ----
  function takePart(p, o) {
    var op = o.o, f = o.f;
    if ((p.open && !op) || (p.fall && !f)) p.set = 0;
    p.alive = !o.x; p.fall = f ? { y: f[0], v: f[1], a: f[2], w: f[3] } : null;
    p.open = op ? op[0] : 0; p.opening = !!(op && op[1]); p.shutT = op ? op[2] : 0; p.pressed = !!o.p;
    p.hp = o.h != null ? o.h : p.hp0; p.lit = o.l || 0; p.own = o.w != null ? o.w : -1; p.hurtT = o.u != null ? o.u : -9;
    p.fa = o.a ? o.a[0] : 0; p.fw = o.a ? o.a[1] : 0; p.ch = o.c ? o.c[0] : 0; p.cv = o.c ? o.c[1] : 0;
    p.trg = o.t != null ? o.t : -9; p.re = o.r || 0;
  }
  function takeBall(b, a, big) {
    var o = a[9] || NONE, f = a[7], K;
    b.owner = a[1]; b.x = a[2]; b.y = a[3]; b.vx = a[4]; b.vy = a[5]; b.rot = a[6]; b.age = a[8]; b.dead = false;
    b.scored = !!(f & 1); b.rimmed = !!(f & 2); b.touched = !!(f & 4); b.loose = !!(f & 8); b.flapd = f & 16 ? 1 : 0;
    if (big) return;
    if ((o.k || '') !== b.k) { b.k = ''; b.bg = b.be = b.m = 1; b.bd = 0; if (o.k) P.setKind(b, o.k); }
    K = P.BALLS[b.k]; b.r = o.r || K && K.r || P.BALL_R;
    b.gs = o.g || 0; b.kid = o.d || 0; b.turn = o.n || 0; b.warp = o.p || 0; b.apart = o.a || 0; b.owi = o.o != null ? o.o : -1; b.flT = o.f != null ? o.f : -9;
    b.cap = o.c ? o.c[0] : -1; b.capT = o.c ? o.c[1] : 0; b.capD = o.c ? o.c[2] : 1; b.capCool = o.q || 0; b.wet = o.w ? Math.max(1e-6, o.w[0]) : 0; b.sink = o.w ? o.w[1] : 0.55;
    b.tr = o.t ? o.t[0] : -1; b.trT = o.t ? o.t[1] : 0;
  }
  // wt: the moment the message tells of; open: the host has not seen all this page did yet
  function exUnpack(M, m, wt, open) {
    var w = M.world, xs = M.xs, L = w.t - wt;
    m.p.forEach(function (a, i) {
      var p = M.pl[i], own = open && p && p.kind === 'human', st = Math.max(0, a[0] - L), ic = Math.max(0, a[2] - L); if (!p) return;
      if (p.freeT > wt) st = ic = 0; // it woke up here since then
      if (own && p.stun > 0 && st) st = Math.min(st, p.stun); if (own && p.ice > 0 && ic) ic = Math.min(ic, p.ice); // (taps on the way)
      if (p.stun > 0 && !st) wake(M, p); else p.stun = st;
      if (p.ice > 0 && !ic) thaw(M, p); else p.ice = ic;
      if (st || ic) p.hold = false;
      p.stunMax = a[10] || 1; p.guard = a[1]; p.spin = a[3]; p.shield = a[8]; p.wallT = a[9];
      if (!own) { p.item = a[4]; p.itemN = a[5]; p.giant = a[6]; p.scope = a[7]; }
    });
    w.items = m.i.filter(function (a) { return !(xs.eaten === a[0] && w.t - xs.eatT < 0.7); }).map(function (a) { var old = w.items.filter(function (q) { return q.id === a[0]; })[0]; return old || { id: a[0], k: a[1], x: a[2], y: a[3], x0: a[2], y0: a[3], r: 34, a: a[4] + L, gone: false }; });
    if (!m.g) w.gold = null; else if (!(xs.goldT > wt)) { var g = w.gold = w.gold || { r: 20, y: m.g[1], gone: false }; g.x = m.g[0] + m.g[2] * L; g.y0 = m.g[1]; g.vx = m.g[2]; g.a = m.g[3] + L; }
    if (!m.e) xs.ev = null; else if (!xs.ev || xs.ev.k !== m.e[0] || Math.abs(xs.ev.t - m.e[1] - L) > 0.25) xs.ev = { k: m.e[0], t: m.e[1] + L, sd: m.e[2] };
    xs.live = m.l + L;
  }
  // what happened on this page is newer than the messages still on their way (called for every event of the guest's world)
  function noteLocal(M, e) {
    var t = M.world.t;
    if (e.part) e.part.lt = t; if (e.gate) e.gate.lt = t; if (e.hoop) e.hoop.lt = t;
    if (e.blob) e.blob.lt = t; if (e.ball && e.ball.dead) NET.died[e.ball.id] = t;
  }
  // a part is gone and this page has not shown how: a short effect
  function goneFx(M, p) {
    if (p.y > H + 60) return;
    if (p.t === 'balloon') { burst(M, p.x, p.y, A.balloonCol(p.d), 12, 260); S.play('pop', { pan: pan(p.x) }); }
    else if (p.t === 'bomb') { boomFx(M, p.x, p.y, 200); }
    else if (p.t === 'star') { burst(M, p.x, p.y, '#ffe14d', 14, 340); S.play('starget', { pan: pan(p.x) }); }
    else if (p.t === 'boss') burst(M, p.x, p.y, '#c58bff', 20, 420);
    else { shards(M, p, p.mat === 'cookie' ? '#d9954a' : p.mat === 'brick' ? '#c65a45' : p.mat === 'crate' ? '#d99a55' : 'rgba(220,240,255,.9)', 10); S.play(p.mat === 'cookie' ? 'crumble' : p.mat === 'brick' || p.mat === 'crate' ? 'brick' : 'shatter', { pan: pan(p.x), v: 0.5 }); }
  }
  // a message from the host. It tells how the world was a moment ago (m.wt), so everything in it is flown on to now
  function applySnap(M, m) {
    var w = M.world, L = NET.lat(), target = m.wt + L, me = 1, parts = {}, ho = {}, seen = {}, list = [], olds = [], was, i;
    var open = (m.ak || 0) < NET.seq && NET.seq > NET.old && performance.now() - NET.sentAt < 1500;
    if (Math.abs(w.t - target) > 0.3) { w.t = target; w.pose(w.t); w.pose(w.t); } // run on the host's clock
    else w.t += (target - w.t) * 0.2;
    w.events.length = 0;
    // (the end of a round comes with a message of its own; a snapshot that overtakes it must not say so first)
    if (M.phase !== 'goal' && m.ph !== 'goal' && m.ph !== 'done' && !(M.phase === 'live' && m.ph === 'intro')) { var began = M.phase === 'intro' && m.ph === 'live'; M.phase = m.ph; if (m.ph !== 'intro') M.pt = m.pt; if (began) onLive(M); }
    m.pl.forEach(function (a, i) {
      var pl = M.pl[i]; if (!pl) return;
      if (i !== me || !open) pl.shots = a[5];
      if (pl.kind === 'human') return; // our own player is run here
      if (!pl.hold && a[0]) S.play('charge', { pan: pan(pl.x) });
      if (pl.hold && !a[0] && !stuckNow(M, pl)) { pl.hopV = 520 + powerOf(pl.holdT) * 420; pl.sq = -0.35; pl.mood = 'throw'; pl.moodT = 0.4; S.play('throw', { v: powerOf(pl.holdT), pan: pan(pl.x) }); }
      pl.hold = !!a[0]; pl.holdT = a[1] + (a[0] ? L : 0); pl.aimT = a[2] + (a[0] ? 0 : L);
      pl.hasBall = !!a[3]; pl.reload = a[6];
    });
    // the court's things, the hoops and the players' places at that moment
    (m.pa || []).forEach(function (a) { parts[a[0]] = a[1]; }); (m.ho || []).forEach(function (a) { ho[a[0]] = a; });
    was = w.parts.map(function (p) { return p.alive; });
    w.parts.forEach(function (p, i) { p.mine = !!p.d.xw || p.lt > m.wt || (open && !!p.d.free); if (!p.mine) takePart(p, parts[i] || NONE); });
    w.hoops.forEach(function (h, i) { var a = ho[i]; h.mine = h.lt > m.wt; if (h.mine) return; h.ch = a ? a[1] : 0; h.cv = a ? a[2] : 0; h.done = a ? a[4] : 0; if (h.d.lock) h.lock = a ? !!a[3] : true; });
    w.blobs.forEach(function (bl, i) { bl.mine = (i === me && open) || bl.lt > m.wt - (i === me ? 0.05 : 0); if (!bl.mine) takeBody(M, bl, M.pl[i], m.bl && m.bl[i] || STILL, w.t - m.wt, i === me); });
    // the balls: the host's list wins
    m.b.forEach(function (a) {
      var o = a[9] || NONE, id = a[0], gs = o.g || 0, fr = part10(id), b = null, k, q;
      if (o.k === 'big') { b = w.big; if (!b) return; }
      else for (k = 0; k < w.balls.length; k++) { q = w.balls[k]; if (q.id === id || (gs && q.gs === gs && part10(q.id) === fr)) { b = q; break; } }
      if (open && a[1] === me) { if (b) seen[b.id] = 1; return; }  // ours: as it is here until the host has seen what we did
      if (b && b.lt > m.wt) { seen[b.id] = 1; return; }            // it changed hands here a moment ago
      if (!b && (NET.died[id] > m.wt || (gs && NET.died[r1(1e6 + gs + fr)] > m.wt))) return; // it is gone here since then
      olds.push(b ? [b.x, b.y] : null);
      if (!b) b = w.addBall(a[1], a[2], a[3], a[4], a[5]);
      if (b.id !== id) { if (M.trails[b.id]) { M.trails[id] = M.trails[b.id]; delete M.trails[b.id]; } b.id = id; }
      takeBall(b, a, b === w.big); seen[id] = 1; list.push(b);
    });
    w.catchUp(list, m.wt, w.t, true).forEach(function (b) { seen[b.id] = 1; });
    list.forEach(function (b, i) { // no jumps: the drawing slides from where the ball was to where it is
      var o = olds[i]; if (!o) return;
      var ex = (b.ex || 0) + o[0] - b.x, ey = (b.ey || 0) + o[1] - b.y;
      if (ex * ex + ey * ey > 180 * 180) ex = ey = 0;
      b.ex = ex; b.ey = ey;
    });
    for (i = w.balls.length - 1; i >= 0; i--) {
      var ob = w.balls[i]; if (!ob.dead && (seen[ob.id] || (open && ob.owner === me))) continue;
      if (!ob.scored) puff(M, ob.x, ob.y, 'rgba(255,255,255,.85)', 8); delete M.trails[ob.id]; w.balls.splice(i, 1); if (ob === w.big) w.big = null;
    }
    M.pl.forEach(function (pl, i) { // whose ball is whose
      var id = m.pl[i] ? m.pl[i][4] : 0, b = null; if (i === me && open) return;
      if (id) { b = w.balls.filter(function (q) { return q.id === id; })[0]; if (!b) return; } pl.ball = b;
    });
    if (m.rs && M.rs) {
      var rs = M.rs, d = w.t - m.wt; rs.sc = [m.rs[0], m.rs[1]]; rs.own = m.rs[2]; rs.lapse = m.rs[4];
      if (rs.k === 'potato') rs.left = m.rs[3] - d;
      if (rs.k === 'king' && rs.own >= 0 && M.phase === 'live') rs.sc[rs.own] = Math.min(rs.T, rs.sc[rs.own] + d);
    }
    if (m.x && M.any) exUnpack(M, m.x, m.wt, open);
    w.parts.forEach(function (p, i) { if (was[i] && !p.alive && !p.mine) goneFx(M, p); });
    if (w.events.length) handleEvents(M, w.events.slice()); // (a hoop that has just jumped)
  }
  // a player's body: sliding on ice, jumping (flown on by d seconds), hovering where its ball was
  function takeBody(M, bl, pl, a, d, own) {
    var h = a[0] > 0 || a[1] ? a[0] + a[1] * d - 1300 * d * d : 0, v = a[1] - 2600 * d, air = a.length > 5 ? [a[5], a[6]] : null; if (h <= 0) h = v = 0;
    bl.ox = a[2]; bl.sv = a[3]; bl.out = a[4];
    if (Math.abs(h - bl.hop) > (own ? 14 : 3)) { if (pl && !own && !bl.hop) jumpFx(M, pl); bl.hop = h; bl.hv = v; if (pl) pl.jv = v; }
    if (!pl) return;
    if (air && !bl.air) { blinkFx(M, pl, pl.x, pl.y, air[0], air[1]); pl.airT = 0; }
    if (!air && bl.air) comeDown(M, pl, bl); else bl.air = air;
  }

  // ---- the guest's own button: it works here at once, and the host is told what, when and where ----
  function netInput(m) { m.s = ++NET.seq; NET.sentAt = performance.now(); NET.send(m); return m.s; }
  function guestInput(M, pl, dt, live) {
    if (pl.kind !== 'human') return;
    var down = pl.wantDown, w = M.world, bl = w.blobs[pl.i], b, f;
    if (down && pl.pressT < 0) {
      pl.pressT = 0;
      if (live && (M.any || M.L.ball === 'flap' || (M.L.me && M.L.me.warp))) { // a press can do more than charge
        b = pl.ball && !pl.ball.dead ? pl.ball : null; f = { t: 'k', wt: r3(w.t), h: pl.hasBall ? 1 : 0 }; if (b) { f.x = Math.round(b.x); f.y = Math.round(b.y); }
        netInput(f); pressed(M, pl);
      }
    }
    if (down && !pl.hold && live && pl.hasBall && !stuckNow(M, pl)) { pl.hold = true; pl.holdT = 0; S.play('charge', { pan: pan(pl.x) }); NET.send({ t: 'p', a: r3(pl.aimT) }); } // a press made early starts when the ball is back
    if (!down && pl.pressT >= 0) {
      var quick = pl.pressT < TAP; pl.pressT = -1;
      if (live && quick && tapped(M, pl)) { pl.hold = false; if (!stuckNow(M, pl)) netInput({ t: 'j', wt: r3(w.t) }); }
      else if (pl.hold) {
        var a = pl.aimT, h = pl.holdT, hop = bl && bl.hop, old = pl.ball;
        release(M, pl, live); b = pl.ball;
        if (b && b !== old) {
          f = { t: 'r', a: r3(a), h: r3(h), wt: r3(w.t) }; if (hop) f.y = r1(hop);
          var s = netInput(f), all = throwOfBall(w, b);
          all.forEach(function (q) { q.id = r1(1e6 + s + part10(q.id)); q.gs = s; });
        }
      }
    }
    if (pl.pressT >= 0) pl.pressT += dt;
  }

  // ---- the host: the guest's button, with the angle, power and world time the guest saw ----
  // Its ball is flown on from that time, so it is where the guest's own screen already shows it
  function netRemote(M, pl, live) {
    var q = pl.netQ || [], w = M.world, bl = w.blobs[pl.i];
    if (pl.knock && w.t - pl.knock.t > Math.min(0.16, NET.lat() + 0.03)) { var kn = pl.knock; pl.knock = null; daze(M, pl, kn.T); } // no jump came in time
    while (q.length) {
      var m = q.shift(), late = clamp(w.t - m.wt, 0, 0.3), stuck = stuckNow(M, pl) && !(pl.stuckT > m.wt && w.t - pl.stuckT < 0.3); // (what it did before the knock still counts)
      if (m.s) NET.ak = m.s;
      if (m.t === 'k' || m.t === 'j') { // the button went down; it was only a tap
        if (m.t === 'j') pl.hold = false;
        if (!live) continue;
        var was = bl && bl.hop, up = bl && bl.air, b0 = pl.ball && !pl.ball.dead ? throwOfBall(w, pl.ball) : []; b0.forEach(function (b) { b.f0 = b.flT; b.v0 = b.vy; });
        pl.netAt = m.x != null ? [m.x, m.y] : null; pl.netHas = m.t === 'k' ? !!m.h : null;
        if (m.t === 'k') pressed(M, pl); else tapped(M, pl);
        pl.netAt = pl.netHas = null;
        if (bl && !was && bl.hop > 0) { // it jumped a moment ago: it is up there by now
          bl.hop = Math.max(0.01, pl.jv * late - 1300 * late * late); pl.jv -= 2600 * late; bl.hv = pl.jv;
          if (pl.knock) { if (m.wt <= pl.knock.t && !pl.knock.b.dead) header(M, pl, pl.knock.b, pl.knock.b.x, pl.knock.b.y); pl.knock = null; }
        }
        if (bl && bl.air && !up) pl.airT = late;
        b0 = b0.filter(function (b) { return b.flT !== b.f0 && !b.dead && b.hitT < m.wt; }); // it flapped a moment ago: back to there, and on from there
        b0.forEach(function (b) { b.x -= b.vx * late; b.y -= b.v0 * late - w.g * w.gm * b.bg * late * late / 2; }); w.catchUp(b0, w.t - late, w.t);
        continue;
      }
      if (m.t === 'p') { if (live && pl.hasBall && !pl.hold && !stuck) { pl.hold = true; pl.holdT = 0; pl.aimT = m.a; if (M === G) S.play('charge', { pan: pan(pl.x) }); } continue; }
      if (!live || stuck || (!pl.hasBall && pl.reload > 0.25)) { pl.hold = false; continue; }
      var seat = pl.seat, side = pl.side, spot = pl.spot, sv = bl ? bl.sv : 0;
      pl.seat = w.seat(pl.i, m.wt); pl.side = pl.seat ? -1 : 1; pl.spot = M.L[pl.seat ? 'p2' : 'p1']; // (where it stood then)
      pl.hasBall = true; pl.hold = true; pl.aimT = m.a; pl.holdT = m.h; pl.netT = Math.max(w.t - 0.4, Math.min(m.wt, w.t)); pl.netHop = m.y || 0;
      release(M, pl, live);
      var th = pl.ball ? throwOfBall(w, pl.ball) : []; th.forEach(function (x) { x.gs = m.s; }); w.catchUp(th, pl.netT, w.t);
      if (bl && bl.sv !== sv) bl.ox += (bl.sv - sv) * late; // the push back on ice
      if (bl && bl.air) pl.airT = late;
      pl.netT = pl.netHop = null; pl.seat = seat; pl.side = side; pl.spot = spot;
    }
  }

  // ---- messages about the match ----
  // to the host: the guest's button. Answers true when it was that
  function hostPlay(m) {
    if (m.t !== 'p' && m.t !== 'r' && m.t !== 'k' && m.t !== 'j') return false;
    var pl = G && G.mode === 'net' && !G.guest ? G.pl[1] : null, q; if (!pl) { if (m.s) NET.ak = +m.s || 0; return true; }
    q = pl.netQ = pl.netQ || []; if (q.length >= 30) q.shift();
    q.push({ t: m.t, s: +m.s || 0, a: +m.a || 0, h: +m.h || 0, wt: +m.wt || 0, x: m.x != null ? +m.x || 0 : null, y: m.y != null ? +m.y || 0 : null });
    return true;
  }
  // to the guest: a round starts
  function startMsg(M) { return { t: 'start', e: NET.epoch, li: LV.LEVELS.indexOf(M.L), round: M.round, wins: M.wins, target: M.target, chars: M.chars, names: M.names, diff: M.diff, stats: M.stats, ex: Object.keys(M.ex) }; }
  // to the guest: the state, a basket, an effect of the switches and the rules. Answers true when it was one of these
  function guestPlay(m) {
    var M = G && G.guest ? G : null;
    if (m.t === 'f') { if (M && m.e === NET.epoch && !(m.n <= NET.lastN)) { NET.lastN = m.n; applySnap(M, m); } }
    else if (m.t === 'cue') { if (M && screen === 'play') showCue(M, String(m.k), m.d || {}); }
    else if (m.t === 'goal') {
      if (!M || M.winner >= 0) return true;
      var x = +m.x || W / 2, y = +m.y || H / 2; M.wins = m.wins; M.stats = m.stats;
      if (m.kind === 'rule' && M.rs && M.rs.k === 'potato') { boomFx(M, x, y, 230); if (M.world.big) { M.world.big.dead = true; M.world.big = null; } }
      goalFx(M, x, y, m.who, m.kind); buzz([30, 40, 60]); goal(M, m.who, m.kind, x, y);
    } else return false;
    return true;
  }
  function guestStart(m) {
    var o = { c1: m.chars[0], c2: m.chars[1], target: m.target, diff: m.diff, ex: m.ex || [] };
    if (!G || G.mode !== 'net' || !G.guest) { G = new Match('net', o); G.guest = true; }
    G.ex = {}; o.ex.forEach(function (k) { G.ex[k] = 1; });
    G.opts = o; G.chars = m.chars; G.target = m.target; G.names = m.names; G.wins = m.wins; G.stats = m.stats || G.stats;
    G.order = [m.li]; G.round = 0; paused = false; clearTimeout(cupsTimer);
    NET.epoch = m.e; NET.lastN = -1; NET.died = {}; NET.old = NET.seq;
    show('play'); G.start(); G.round = m.round; hudRound(); resize();
  }
