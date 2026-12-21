/* Boing Hoops physics: balls (circles) against static and moving shapes, in a fixed 1280×720 world.
   Fixed step 1/240 s, so the same shot always flies the same way (the bot and tests/levels.test.js rely on that).
   Works in the page (window.BHP) and in node (module.exports). */
(function (root) {
  'use strict';
  var W = 1280, H = 720, DT = 1 / 240, G = 1500, BALL_R = 26, RIM = 56, RIM_R = 6, BLOB_R = 26, HOLD_Y = 70;
  var D2R = Math.PI / 180;

  // what each surface does to a ball
  var MAT = {
    wall: { e: 0.62, mu: 0.18 },
    jelly: { e: 0.93, mu: 0.08 },   // soft and bouncy
    pad: { e: 0.9, mu: 0.05, boost: 1150 }, // trampoline: always throws the ball off at least this fast
    ice: { e: 0.4, mu: 0 },
    honey: { e: 0.06, mu: 0.6 },     // sticky: the ball stops and rolls slowly
    belt: { e: 0.35, mu: 0.5 },      // conveyor, carries the ball along its top
    glass: { e: 0.5, mu: 0.1 },      // breaks when hit
    crate: { e: 0.45, mu: 0.25 },    // a bomb breaks it
    gate: { e: 0.5, mu: 0.2 },       // slides away when its button is hit
    button: { e: 0.5, mu: 0.2 },
    rim: { e: 0.55, mu: 0.12 },
    board: { e: 0.6, mu: 0.15 },
    bumper: { e: 1, mu: 0, kick: 820 }, // pinball bumper
    blob: { e: 0.7, mu: 0.1 },
    bomb: { e: 0.5, mu: 0.1 },
    balloon: { e: 0.3, mu: 0.1 },
    spike: { e: 0.3, mu: 0.3 },      // pops the ball on touch
    flip: { e: 0.55, mu: 0.15 },     // a pinball flipper
    // added with the new chapters (2026-12-21)
    cookie: { e: 0.35, mu: 0.2, tough: 90 },  // a biscuit: one knock and it crumbles
    brick: { e: 0.5, mu: 0.25, tough: 150 },  // cracks, then breaks (hp knocks, 2 unless the court says so)
    gear: { e: 0.45, mu: 0.95 },     // grips the ball and flings it the way it turns
    critter: { e: 0.78, mu: 0.08 },  // an animal, a ghost, a robot: a soft knock
    glove: { e: 0.25, mu: 0.1 },     // a boxing glove on a spring
    lamp: { e: 0.75, mu: 0.08 },     // a lamp to light by hitting it
    paint: { e: 0.86, mu: 0.08 },    // takes the colour of whoever hits it
    lid: { e: 0.55, mu: 0.15 },      // the lid of a locked hoop
    flap: { e: 0.12, mu: 0.04 }      // a trapdoor on a spring: it gives way
  };
  // kinds of ball: a court can use one (ball: 'beach'), an item can give one. r size, g its weight, drag thick air for it,
  // be how much bouncier it is, m its mass when balls knock each other, turn how fast its way bends (radians a second)
  var BALLS = {
    beach: { r: 34, g: 0.42, drag: 0.5, be: 1.2, m: 0.5 }, // a beach ball: big, light, slow, bouncy
    iron: { r: 24, g: 1.35, be: 0.42, m: 5, hard: true },  // iron: heavy, hardly bounces, goes straight through what breaks
    rubber: { be: 1.55 },                                   // keeps its speed on every bounce
    boom: { g: 0.3, turn: 2.5 },                            // a boomerang ball: it comes back
    flap: { g: 0.82 },                                      // it has wings: a tap while it flies makes it flap
    mini: { r: 16 }, giant: { r: 38 }, home: {}, bomb: {}
  };

  // ---- the moving parts: each part's offset and turn at time t ----
  function frac(x) { return x - Math.floor(x); }
  // a flipper's turn over one cycle of T seconds: rest, a quick flick up (0.08 s), a short hold, a slower way back
  function flickCurve(u, T) {
    var s = u * T, a = 0.08, b = 0.1, c = 0.38, k;
    if (s < a) { k = s / a; return 1 - (1 - k) * (1 - k); }
    if (s < a + b) return 1;
    if (s < a + b + c) { k = (s - a - b) / c; return 1 - k * k * (3 - 2 * k); }
    return 0;
  }
  // a punch over one cycle: it jumps out (13 %), stays out a moment and is pulled back slowly
  function punchCurve(u) {
    var k;
    if (u < 0.13) { k = u / 0.13; return 1 - (1 - k) * (1 - k); }
    if (u < 0.2) return 1;
    if (u < 0.55) { k = (u - 0.2) / 0.35; return 1 - k * k * (3 - 2 * k); }
    return 0;
  }
  function motion(p, t) {
    var ox = 0, oy = 0, ang = 0, px = p.cx, py = p.cy;
    if (p.move) { // back and forth: offset = (dx,dy) * sin, or along a loop when loop is set; 'dwell' waits at both ends
      var m = p.move, ph = 2 * Math.PI * (t / m.T + (m.ph || 0));
      var s = m.ease === 'lin' ? (2 / Math.PI) * Math.asin(Math.sin(ph)) : m.ease === 'dwell' ? Math.max(-1, Math.min(1, Math.sin(ph) * (m.k || 2)))
        : m.ease === 'saw' ? 2 * frac(t / m.T + (m.ph || 0)) - 1   // one way only: from -(dx,dy) to +(dx,dy), then it starts again
        : m.ease === 'punch' ? punchCurve(frac(t / m.T + (m.ph || 0))) // out to (dx,dy) in a flash, slowly back
        : Math.sin(ph);
      ox += (m.dx || 0) * s; oy += (m.dy || 0) * s;
      if (m.loop) { ox = (m.dx || 0) * Math.cos(ph); oy = (m.dy || 0) * Math.sin(ph); }
      if (m.eight) { ox = (m.dx || 0) * Math.sin(ph); oy = (m.dy || 0) * Math.sin(2 * ph); } // a figure of eight
    }
    if (p.rot) { ang += p.rot.w * D2R * t + (p.rot.a0 || 0) * D2R; if (p.rot.px != null) { px = p.rot.px; py = p.rot.py; } }
    if (p.swing) {
      var sw = p.swing, f = sw.ease === 'flick' ? flickCurve(frac(t / sw.T + (sw.ph || 0)), sw.T)
        : sw.ease === 'dwell' ? Math.max(-1, Math.min(1, Math.sin(2 * Math.PI * (t / sw.T + (sw.ph || 0))) * (sw.k || 2)))
        : Math.sin(2 * Math.PI * (t / sw.T + (sw.ph || 0)));
      ang += sw.amp * D2R * f; if (sw.px != null) { px = sw.px; py = sw.py; }
    }
    return { ox: ox, oy: oy, ang: ang, px: px, py: py };
  }
  // a gust's strength at time t: 0..1 (pulse: blows for a share 'on' of each cycle, with soft ends), or -1..1 (alt: one way, then the other)
  function gustF(g, t) {
    var u = frac(t / g.T + (g.ph || 0));
    if (g.alt) return Math.max(-1, Math.min(1, Math.sin(u * 2 * Math.PI) * 2.2));
    var on = g.on || 0.5, r = Math.min(0.12, on / 3);
    if (u < r) return u / r; if (u < on - r) return 1; if (u < on) return (on - u) / r; return 0;
  }
  // a blinking part is solid for a share 'on' of each cycle of T seconds
  function blinkU(bk, t) { return frac(t / bk.T + (bk.ph || 0)); }
  // where a cannon's barrel points (screen radians: 0 = right, y down); a0 counts like the aim, in degrees with up positive
  function cannonAng(p) { return -(p.d.a0 == null ? 90 : p.d.a0) * D2R + (p.mo ? p.mo.ang : 0); }
  // a point given in the level's coordinates, moved by a motion
  function apply(mo, x, y) {
    var c = Math.cos(mo.ang), s = Math.sin(mo.ang), dx = x - mo.px, dy = y - mo.py;
    return { x: mo.px + dx * c - dy * s + mo.ox, y: mo.py + dx * s + dy * c + mo.oy };
  }

  // ---- build a world from a level ----
  function World(level, opts) {
    opts = opts || {};
    this.L = level;
    this.g = G * (level.grav || 1);
    this.t = 0;
    this.parts = [];
    this.hoops = [];
    this.balls = [];
    this.events = []; // what happened this step, for sound and effects
    this.ids = {};
    // what the extra switches of a match may change while it runs (neutral here): gravity ×gm, a side wind wx, the hoops ×rk and moved by
    // (hox, hoy), item bubbles to fly through, a golden ball to hit
    this.gm = 1; this.wx = 0; this.rk = 1; this.hox = 0; this.hoy = 0; this.items = []; this.gold = null;
    if (level.drag) this.dk = Math.exp(-level.drag * DT); // thick air or water all over the court
    this.ta = 0; // how far a rocking court (tilt) leans now, in radians
    this.steal = false; // a switch: when two balls meet, the faster one takes the other
    this.tall = false; // a switch: the ball a player holds over the head can be hit too
    var self = this;
    (level.parts || []).forEach(function (d, i) { self.addPart(d, i); });
    (level.hoops || []).forEach(function (h, i) {
      var r0 = RIM * (opts.rim || 1) * (h.size || 1);
      self.hoops.push({ i: i, d: h, x: h.x, y: h.y, side: h.board == null ? 0 : h.board, vx: 0, vy: 0, rim: r0, rim0: r0, rk: 1, flip: !!h.flip, jumpT: -9, ang: (h.ang || 0) * D2R, ch: 0, cv: 0, lock: !!h.lock, done: 0, lt: -9, mine: false });
    });
    this.blobs = [];
    ['p1', 'p2'].forEach(function (k, i) {
      var s = level[k]; if (!s) return;
      self.blobs.push({ i: i, x: s.x, y: s.y, bx: s.x, by: s.y, on: s.on, r: BLOB_R, hitT: -9, hop: 0, hv: 0, ox: 0, sv: 0, ch: 0, air: null, out: 0, lt: -9, mine: false }); // hop: px above its spot; ox: px beside it (sv: how fast it slides); air: [x, y] when it is away from its spot
    });
    if (opts.solo && !(level.rule && level.rule.k === 'dodge')) this.blobs.length = Math.min(this.blobs.length, 1); // (alone on a dodgeball court: a dummy stands there)
    if (opts.walls) this.blobs.forEach(function (b) { // two hidden jelly walls, one in front of each player (the item 'wall' brings them up)
      var sd = b.i ? -1 : 1; self.addPart({ t: 'box', x: b.x + sd * 118, y: b.y - 150, w: 24, h: 190, r: 12, mat: 'jelly', xw: b.i + 1 }, self.parts.length); self.parts[self.parts.length - 1].alive = false;
    });
    if (level.big) this.addBig(level.big);
    this.pose(0); this.pose(0);
  }
  // a big ball that belongs to nobody and stays: players push it by hitting it
  World.prototype.addBig = function (g) {
    var b = this.addBall(-1, g.x, g.y, 0, 0); b.k = 'big'; b.r = g.r || 70; b.m = g.m || 5; b.bg = g.g || 1; b.be = g.be || 1; b.keep = true; b.x0 = g.x; b.y0 = g.y; b.look = g.look || ''; this.big = b; return b;
  };
  World.prototype.addPart = function (d, i) {
    var p = { d: d, i: i, t: d.t, mat: d.mat || (d.t === 'bumper' ? 'bumper' : d.t === 'bomb' ? 'bomb' : d.t === 'balloon' ? 'balloon' : d.t === 'button' ? 'button' : 'wall'),
      alive: true, move: d.move, rot: d.rot, swing: d.swing, hp: d.mat === 'glass' || d.mat === 'cookie' ? (d.hp || 1) : d.mat === 'brick' ? (d.hp || 2) : 0, flash: 0, open: 0, opening: false, fall: null,
      // (every part has the same fields in the same order: the engine reads them much faster that way)
      fix: false, set: 0, trg: -9, cx: 0, cy: 0, hw: 0, hh: 0, a0: 0, rc: 0, x: 0, y: 0, a: 0, cs: 1, sn: 0, ax: 0, ay: 0, bx: 0, by: 0, mo: null, prev: null,
      solid: undefined, blinkU: undefined, gf: undefined, ca: 0, su: null, shutT: 0, pressed: false, fa: 0, fw: 0, ch: 0, cv: 0, re: 0, len: null, segs: null, lit: 0, own: -1, hurtT: -9, hp0: 0, lt: -9, mine: false };
    // a part that never moves is put in its place once (the same numbers, only quicker)
    p.fix = !(d.move || d.rot || d.swing || d.blink || d.gust || d.free || d.chase || d.push || d.punch || d.t === 'cannon');
    // hp0: the hits it takes at the start; lt, mine: only for the guest's page online (when it last changed there, and that it is not to be overwritten now)
    // fa, fw: the angle and speed of a part that turns freely round (px,py); ch, cv: how far a part that runs after the ball, or slides
    // when it is hit, is from its place, and its speed; re: when a burst bubble grows again
    if (d.t === 'box' || d.t === 'button') { p.cx = d.x; p.cy = d.y; p.hw = d.w / 2; p.hh = d.h / 2; p.a0 = (d.a || 0) * D2R; p.rc = d.r != null ? d.r : 4; }
    else if (d.t === 'bar') { p.cx = (d.x1 + d.x2) / 2; p.cy = (d.y1 + d.y2) / 2; p.rc = d.r || 9; }
    else if (d.t === 'bumper' || d.t === 'bomb' || d.t === 'balloon' || d.t === 'circle' || d.t === 'magnet') { p.cx = d.x; p.cy = d.y; p.rc = d.r || (d.t === 'bomb' ? 24 : d.t === 'balloon' ? 30 : d.t === 'bumper' ? 28 : 20); }
    else if (d.t === 'portal') { p.cx = d.x; p.cy = d.y; p.rc = d.r || 34; }
    else if (d.t === 'cannon') { p.cx = d.x; p.cy = d.y; p.rc = d.r || 34; }
    else if (d.t === 'ring' || d.t === 'sizer' || d.t === 'split') { p.cx = d.x; p.cy = d.y; p.rc = d.r || 44; }
    else if (d.t === 'bubble' || d.t === 'carry') { p.cx = d.x; p.cy = d.y; p.rc = d.r || 38; }
    else if (d.t === 'lamp') { p.cx = d.x; p.cy = d.y; p.rc = d.r || 24; p.mat = 'lamp'; }
    else if (d.t === 'star') { p.cx = d.x; p.cy = d.y; p.rc = d.r || 24; }
    else if (d.t === 'boss') { p.cx = d.x; p.cy = d.y; p.rc = d.r || 52; p.mat = 'critter'; p.hp = d.hp || 5; }
    else if (d.t === 'pipe') { // the way through it, and its solid walls (a little shorter than the way, so the mouths stay open)
      p.cx = d.pts[0][0]; p.cy = d.pts[0][1]; p.rc = d.r || 34; p.len = [0];
      for (var pk = 1; pk < d.pts.length; pk++) p.len.push(p.len[pk - 1] + Math.hypot(d.pts[pk][0] - d.pts[pk - 1][0], d.pts[pk][1] - d.pts[pk - 1][1]));
      p.segs = [];
      for (var ps = 1; ps < d.pts.length; ps++) {
        var A0 = d.pts[ps - 1], B0 = d.pts[ps], Ls = p.len[ps] - p.len[ps - 1] || 1, ux = (B0[0] - A0[0]) / Ls, uy = (B0[1] - A0[1]) / Ls, sa = ps === 1 ? 22 : 0, sb = ps === d.pts.length - 1 ? 22 : 0;
        p.segs.push([A0[0] + ux * sa, A0[1] + uy * sa, B0[0] - ux * sb, B0[1] - uy * sb]);
      }
    }
    else if (d.t === 'pool') { p.cx = d.x; p.cy = d.y; p.hw = d.w / 2; p.hh = d.h / 2; }
    else { p.cx = d.x || 0; p.cy = d.y || 0; }
    p.hp0 = p.hp;
    if (d.id) this.ids[d.id] = p;
    this.parts.push(p);
  };
  World.prototype.motionOf = function (p, t) {
    var mo = motion(p, t), d = p.d;
    if (d.chase || d.push) { if ((d.chase || d.push).dy) mo.oy += p.ch; else mo.ox += p.ch; }
    if (d.free) { var fm = d.free.link ? this.ids[d.free.link] : p; mo.ang += fm.fa; mo.px = d.free.px; mo.py = d.free.py; }
    if (d.punch && t - p.trg < d.punch.T) { var pk = punchCurve((t - p.trg) / d.punch.T); mo.ox += (d.punch.dx || 0) * pk; mo.oy += (d.punch.dy || 0) * pk; } // a glove that waits for a ball
    return mo;
  };
  // put every moving thing where it is at time t (keeps the last place to work out surface speed)
  World.prototype.pose = function (t) {
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i], d = p.d;
      if (p.fix && p.set === 2 && !p.fall && !p.open) continue;
      p.set = Math.min(2, (p.set || 0) + 1);
      var mo = this.motionOf(p, t);
      if (p.fall) { mo.oy += p.fall.y; mo.ang += p.fall.a; mo.px = p.cx; mo.py = p.cy; }
      if (p.open) { var od = d.open || { dx: 0, dy: -200 }; mo.ox += od.dx * p.open; mo.oy += od.dy * p.open; }
      p.prev = p.mo || mo; p.mo = mo;
      if (p.move && p.move.ease === 'saw') { var su = frac(t / p.move.T + (p.move.ph || 0)); if (p.su != null && su < p.su) p.prev = mo; p.su = su; } // back at the start: that jump is no speed
      if (d.blink) { p.blinkU = blinkU(d.blink, t); p.solid = p.blinkU < (d.blink.on == null ? 0.5 : d.blink.on); }
      if (d.gust) p.gf = gustF(d.gust, t); // for the drawing: how hard it blows now
      if (p.t === 'cannon') p.ca = cannonAng(p);
      if (p.t === 'box' || p.t === 'button') { var c = apply(mo, p.cx, p.cy); p.x = c.x; p.y = c.y; p.a = p.a0 + mo.ang; p.cs = Math.cos(p.a); p.sn = Math.sin(p.a); }
      else if (p.t === 'bar') { var a = apply(mo, d.x1, d.y1), b = apply(mo, d.x2, d.y2); p.ax = a.x; p.ay = a.y; p.bx = b.x; p.by = b.y; }
      else { var q = apply(mo, p.cx, p.cy); p.x = q.x; p.y = q.y; }
    }
    for (var k = 0; k < this.blobs.length; k++) { // a player standing on a moving part rides it
      var bl = this.blobs[k], on = bl.on && this.ids[bl.on];
      if (this.L.swap) { var sb = this.blobs[this.swapped(t) ? 1 - k : k] || bl; bl.x = sb.bx; bl.y = sb.by; } // they change places now and then
      if (on && on.mo) { var q2 = apply(on.mo, bl.bx, bl.by); bl.x = q2.x; bl.y = q2.y; }
      else if (bl.ox || bl.oxd) { bl.x = bl.bx + bl.ox; bl.oxd = bl.ox !== 0; }
      if (bl.air) { bl.x = bl.air[0]; bl.y = bl.air[1]; } else if (bl.aird) { bl.x = bl.bx + bl.ox; bl.y = bl.by; }
      bl.aird = !!bl.air;
      if (this.L.me) { // charging lifts the player or makes it run; on a trampoline it hops all the time
        var me = this.L.me, moved = bl.ch && (me.lift || me.run);
        if ((moved || bl.chd) && !on && !bl.air) { bl.x = bl.bx + (bl.i ? -1 : 1) * (me.run || 0) * bl.ch; bl.y = bl.by - (me.lift || 0) * bl.ch; bl.chd = !!moved; }
        if (me.pogo) bl.y = bl.by - pogoAt(me.pogo, t);
      }
    }
    if (this.L.tilt) this.ta = tiltA(this.L, t);
    for (var j = 0; j < this.hoops.length; j++) {
      var h = this.hoops[j], hd = h.d, m2 = motion(hd, t), nx, ny, wrap = false;
      if (hd.hops) { // it jumps from spot to spot every hopT seconds (no speed: a ball is not hit by the jump)
        var n = hd.hops.length, k = Math.floor(t / hd.hopT + (hd.ph || 0)), sp = hd.hops[((k % n) + n) % n];
        nx = sp[0] + this.hox; ny = sp[1] + this.hoy;
        if (h.posed && !this.hox && !this.hoy && (nx !== h.x || ny !== h.y)) { h.jumpT = t; h.fx = h.x; h.fy = h.y; this.ev('hop', { hoop: h, x: nx, y: ny, x0: h.x, y0: h.y }); }
        h.vx = h.vy = 0;
      } else {
        if (hd.swing) { // it hangs from (px,py) and swings; tilt: how much it leans with its rope (1)
          m2.px = hd.swing.px; m2.py = hd.swing.py; var sq = apply(m2, hd.x, hd.y); nx = sq.x; ny = sq.y; h.ang = (hd.ang || 0) * D2R + m2.ang * (hd.tilt == null ? 1 : hd.tilt);
        } else { nx = hd.x + m2.ox; ny = hd.y + m2.oy; }
        if (hd.move && hd.move.ease === 'saw') { var hu = frac(t / hd.move.T + (hd.move.ph || 0)); wrap = h.su != null && hu < h.su; h.su = hu; }
        if (hd.chase || hd.push) { if ((hd.chase || hd.push).dy) ny += h.ch; else nx += h.ch; }
        nx += this.hox; ny += this.hoy;
        h.vx = (nx - h.x) / DT; h.vy = (ny - h.y) / DT;
      }
      if (!h.posed || wrap) h.vx = h.vy = 0;
      h.x = nx; h.y = ny; h.posed = true;
      if (hd.pulse) h.rim = h.rim0 * (1 + hd.pulse.amp * Math.sin(2 * Math.PI * (t / hd.pulse.T + (hd.pulse.ph || 0)))) * this.rk;
      else if (h.rk !== this.rk) h.rim = h.rim0 * this.rk;
      h.rk = this.rk;
      if (hd.turn) h.lock = blinkU(hd.turn, t) >= (hd.turn.on == null ? 0.5 : hd.turn.on); // hoops that open in turn
    }
  };
  // how high a hopping player is at time t
  function pogoAt(g, t) { var u = frac(t / g.T); return 4 * g.h * u * (1 - u); }
  // do the two players stand in each other's place at time t?
  World.prototype.swapped = function (t) { return !!this.L.swap && Math.floor(t / this.L.swap) % 2 === 1; };
  // how far a rocking court leans at time t
  function tiltA(L, t) { return L.tilt.amp * D2R * Math.sin(2 * Math.PI * (t / L.tilt.T + (L.tilt.ph || 0))); }
  // which of the court's two aims player i has at time t: 0 throws to the right, 1 to the left (they may change places, or ride to the other side)
  World.prototype.seat = function (i, t) {
    if (this.L.me && this.L.me.face) { var s = this.spotAt(i, t); return s && s.x > W / 2 ? 1 : 0; }
    return this.L.swap && Math.floor(t / this.L.swap) % 2 === 1 ? 1 - i : i;
  };
  // where player i stands at time t (a player on a moving part rides it)
  World.prototype.spotAt = function (i, t) {
    var bl = this.blobs[i]; if (!bl) return null;
    var on = bl.on && this.ids[bl.on];
    if (bl.air) return { x: bl.air[0], y: bl.air[1] };
    if (this.L.swap && this.swapped(t) && this.blobs[1 - i]) return { x: this.blobs[1 - i].bx, y: this.blobs[1 - i].by };
    if (this.L.me && this.L.me.pogo) return { x: bl.bx, y: bl.by - pogoAt(this.L.me.pogo, t) };
    if (!on) return { x: bl.bx + bl.ox, y: bl.by };
    return apply(this.motionOf(on, t), bl.bx, bl.by);
  };
  // speed of a part's surface at world point (x,y)
  function surfVel(p, x, y) {
    if (!p.prev) return [0, 0];
    var mo = p.mo, pr = p.prev;
    if (mo.ox === pr.ox && mo.oy === pr.oy && mo.ang === pr.ang) return [0, 0];
    // undo this step's motion, redo last step's: the point's position one step ago
    var c = Math.cos(-mo.ang), s = Math.sin(-mo.ang), dx = x - mo.ox - mo.px, dy = y - mo.oy - mo.py;
    var lx = mo.px + dx * c - dy * s, ly = mo.py + dx * s + dy * c;
    var o = apply(pr, lx, ly);
    return [(x - o.x) / DT, (y - o.y) / DT];
  }

  // ---- closest point tests: return [nx, ny, depth] or null ----
  function hitCircle(bx, by, br, cx, cy, cr) {
    var dx = bx - cx, dy = by - cy, d2 = dx * dx + dy * dy, R = br + cr;
    if (d2 >= R * R) return null;
    var d = Math.sqrt(d2) || 1e-6;
    return [dx / d, dy / d, R - d];
  }
  function hitBar(bx, by, br, ax, ay, qx, qy, rc) {
    var ex = qx - ax, ey = qy - ay, l2 = ex * ex + ey * ey;
    var u = l2 ? ((bx - ax) * ex + (by - ay) * ey) / l2 : 0;
    u = u < 0 ? 0 : u > 1 ? 1 : u;
    return hitCircle(bx, by, br, ax + ex * u, ay + ey * u, rc);
  }
  function hitBox(bx, by, br, p) {
    var c = p.cs, s = p.sn, dx = bx - p.x, dy = by - p.y, far = p.hw + p.hh + br;
    if (dx > far || dx < -far || dy > far || dy < -far) return null;
    var lx = dx * c + dy * s, ly = -dx * s + dy * c; // into the box's frame
    var ix = p.hw - p.rc, iy = p.hh - p.rc; // inner box, corners rounded by rc
    var qx = lx < -ix ? -ix : lx > ix ? ix : lx, qy = ly < -iy ? -iy : ly > iy ? iy : ly;
    var ox = lx - qx, oy = ly - qy, d2 = ox * ox + oy * oy, R = br + p.rc, nx, ny, pen;
    if (d2 > 1e-9) {
      if (d2 >= R * R) return null;
      var d = Math.sqrt(d2); nx = ox / d; ny = oy / d; pen = R - d;
    } else { // the centre is inside: push out the nearest way
      var px = ix - Math.abs(lx), py = iy - Math.abs(ly);
      if (px < py) { nx = lx < 0 ? -1 : 1; ny = 0; pen = px + R; } else { nx = 0; ny = ly < 0 ? -1 : 1; pen = py + R; }
    }
    return [nx * c - ny * s, nx * s + ny * c, pen];
  }

  // ---- balls ----
  World.prototype.addBall = function (owner, x, y, vx, vy) {
    var b = { id: (this._bid = (this._bid || 0) + 1), owner: owner, x: x, y: y, vx: vx, vy: vy, r: BALL_R, age: 0, still: 0, spin: 0, rot: 0,
      touched: false, rimmed: false, boards: 0, pads: 0, warp: 0, inNet: false, scored: false, dead: false, sq: 0, sqa: 0, lastHit: '',
      cap: -1, capT: 0, capCool: 0, wet: 0, // cap: the cannon, pipe or bubble (part index) holding it since capT; wet: when it fell into water
      k: '', bg: 1, be: 1, bd: 0, m: 1, turn: 0, kid: 0, tr: -1, trT: 0, owi: -1, capD: 1, auto: null, flT: -9, keep: false, loose: false, hitT: -9 }; // k: a special ball (home, bomb, ...); kid: 1 + its number when it split off; tr: the ring it just used, until trT; owi: the one-way board it is passing; hitT: when it last touched something
    this.balls.push(b);
    return b;
  };
  function setKind(b, k) {
    var K = BALLS[k]; if (!K) return b;
    b.k = k; if (K.r) b.r = K.r; b.bg = K.g || 1; b.be = K.be || 1; b.bd = K.drag || 0; b.m = K.m || 1; b.turn = K.turn ? K.turn * (b.vx < 0 ? 1 : -1) : 0;
    return b;
  }
  // a player's throw: the ball this court uses (or the one an item gave), and its twin on a mirror court
  World.prototype.throwBall = function (owner, x, y, vx, vy, o) {
    var b = this.addBall(owner, x, y, vx, vy);
    if (this.L.ball) setKind(b, this.L.ball);
    if (o && o.k) setKind(b, o.k);
    if (o) for (var q in o) if (q !== 'k') b[q] = o[q];
    var bl = this.blobs[owner], on = bl && bl.on && this.ids[bl.on], ice = bl && this.L.me && this.L.me.ice;
    if (ice) bl.sv -= vx * (ice.k || 0.3);
    if (on && on.d.free) { var fr = on.d.free, fm = fr.link ? this.ids[fr.link] : on, rx = bl.x - fr.px, ry = bl.y - fr.py; fm.fw += (rx * -vy - ry * -vx) * (fr.back == null ? 1 : fr.back) / (fr.I || 26000); } // the plank under the player is pushed back
    if (this.L.twin) { // the same throw from the other side of the mirror
      var c = this.addBall(owner, W - x, y, -vx, vy); this._bid--; c.id = b.id + 0.5; c.kid = 1; b.kid = 1; if (this.L.ball) setKind(c, this.L.ball); if (o && o.k) setKind(c, o.k); if (o) for (var q2 in o) if (q2 !== 'k') c[q2] = o[q2];
    }
    return b;
  };
  // a ball with wings flaps: up it goes again
  World.prototype.flap = function (b) {
    if (b.dead || b.scored || b.cap >= 0 || b.wet || this.t - b.flT < 0.12) return false;
    b.vy = -520; b.flT = this.t; b.touched = true; this.ev('flap', { ball: b, x: b.x, y: b.y }); return true;
  };
  World.prototype.ev = function (type, o) { o.type = type; o.t = this.t; this.events.push(o); };

  World.prototype.step = function () {
    this.t += DT;
    this.pose(this.t);
    var i, j, p;
    // falling boxes (their balloons popped) and opening gates
    for (i = 0; i < this.parts.length; i++) {
      p = this.parts[i];
      if (p.fall) { p.fall.v += this.g * 0.8 * DT; p.fall.y += p.fall.v * DT; p.fall.a += p.fall.w * DT; if (p.fall.y > H + 400) p.alive = false; }
      if (p.opening && p.open < 1) p.open = Math.min(1, p.open + DT * 2.6);
      if (p.shutT && this.t > p.shutT) this.shut(p); // a timed gate slides back
      if (p.d.free && !p.d.free.link) { // a seesaw or a turnstile: its spring, its friction, its stops
        var fr = p.d.free; p.fw += (-(fr.k || 0) * p.fa - (fr.c || 0.8) * p.fw) * DT; p.fa += p.fw * DT;
        if (fr.max) { var mx = fr.max * D2R; if (p.fa > mx) { p.fa = mx; p.fw = -p.fw * 0.25; } else if (p.fa < -mx) { p.fa = -mx; p.fw = -p.fw * 0.25; } }
      }
      if (p.d.chase) this.chase(p, p.d.chase, p.cx, p.cy);
      if (p.d.punch && this.t - p.trg > p.d.punch.T) for (j = 0; j < this.balls.length; j++) { // a ball comes near: out it goes
        var pb = this.balls[j]; if (pb.dead || pb.cap >= 0 || Math.hypot(pb.x - p.x, pb.y - p.y) > (p.d.punch.see || 120)) continue;
        p.trg = this.t; this.ev('punch', { part: p, x: p.x, y: p.y }); break;
      }
      if (p.d.push) slideOn(p, p.d.push);
      if (p.flash > 0) p.flash -= DT;
    }
    for (i = 0; i < this.hoops.length; i++) {
      if (this.hoops[i].d.chase) this.chase(this.hoops[i], this.hoops[i].d.chase, this.hoops[i].d.x, this.hoops[i].d.y);
      if (this.hoops[i].d.push) slideOn(this.hoops[i], this.hoops[i].d.push);
    }
    if (this.L.me && this.L.me.ice) this.slide(this.L.me.ice);
    for (i = 0; i < this.balls.length; i++) this.stepBall(this.balls[i]);
    // balls knock each other
    for (i = 0; i < this.balls.length; i++) for (j = i + 1; j < this.balls.length; j++) {
      var a = this.balls[i], b = this.balls[j]; if (a.dead || b.dead) continue;
      var inC = a.cap >= 0 ? a.cap : b.cap;
      if (inC >= 0 && this.parts[inC].t !== 'cannon') continue; // nothing reaches a ball inside a pipe or a bubble
      if (a.apart && b.apart && this.t < a.apart) continue;     // the pieces of a split ball come apart first
      var h = hitCircle(a.x, a.y, a.r, b.x, b.y, b.r); if (!h) continue;
      if (a.owner < 0 && b.owner >= 0 && !a.keep) a.owner = b.owner; else if (b.owner < 0 && a.owner >= 0 && !b.keep) b.owner = a.owner; // a loose ball belongs to whoever knocks it
      var nx = h[0], ny = h[1];
      if (a.m !== b.m) { this.knock(a, b, nx, ny, h[2]); continue; }
      a.x += nx * h[2] / 2; a.y += ny * h[2] / 2; b.x -= nx * h[2] / 2; b.y -= ny * h[2] / 2;
      var rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rv < 0) {
        var k = -rv * 0.92; a.vx += nx * k; a.vy += ny * k; b.vx -= nx * k; b.vy -= ny * k;
        if (-rv > 120) { this.ev('clash', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: -rv }); this.take(a, b); }
      }
    }
    for (i = this.balls.length - 1; i >= 0; i--) if (this.balls[i].dead) this.balls.splice(i, 1);
  };

  // players on ice: a throw or a hit makes them slide; over the edge they fall, and are back a little later
  World.prototype.slide = function (ice) {
    for (var i = 0; i < this.blobs.length; i++) {
      var bl = this.blobs[i];
      if (bl.out) { if (this.t < bl.out) continue; bl.out = 0; bl.ox = bl.sv = 0; this.ev('back', { blob: bl, x: bl.bx, y: bl.by }); continue; }
      if (!bl.sv) continue;
      bl.ox += bl.sv * DT; bl.sv *= Math.exp(-(ice.c || 1.1) * DT); if (Math.abs(bl.sv) < 6) bl.sv = 0;
      if (Math.abs(bl.ox) > ice.half) { bl.out = this.t + (ice.wait || 1.4); bl.sv = 0; this.ev('slip', { blob: bl, x: bl.x, y: bl.y, dir: bl.ox > 0 ? 1 : -1 }); }
    }
  };
  // two balls of different weight meet
  World.prototype.knock = function (a, b, nx, ny, pen) {
    var M = a.m + b.m, wa = b.m / M, wb = a.m / M;
    a.x += nx * pen * wa; a.y += ny * pen * wa; b.x -= nx * pen * wb; b.y -= ny * pen * wb;
    var rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv >= 0) return;
    var k = -rv * 1.8; a.vx += nx * k * wa; a.vy += ny * k * wa; b.vx -= nx * k * wb; b.vy -= ny * k * wb;
    var big = a.keep ? a : b.keep ? b : null, hitter = a.keep ? b : a;
    if (-rv > 120) this.ev('clash', { x: a.x - nx * a.r, y: a.y - ny * a.r, v: -rv, big: big, who: big ? hitter.owner : -1, push: big ? (a.keep ? nx : -nx) * k * (a.keep ? wa : wb) : 0 });
    if (big) { if (big.k === 'big' && hitter.owner >= 0) big.last = hitter.owner; hitter.touched = true; } else if (-rv > 120) this.take(a, b);
  };
  // the switch 'steal': the faster ball takes the other one over
  World.prototype.take = function (a, b) {
    if (!this.steal || a.owner === b.owner || a.owner < 0 || b.owner < 0) return;
    if ((a.stT && this.t < a.stT) || (b.stT && this.t < b.stT)) return;
    var sa = a.vx * a.vx + a.vy * a.vy, sb = b.vx * b.vx + b.vy * b.vy, won = (a.sp0 == null ? sb : a.sp0) >= (b.sp0 == null ? sa : b.sp0) ? a : b, lost = won === a ? b : a, from = lost.owner;
    lost.owner = won.owner; a.stT = b.stT = this.t + 0.4; this.ev('steal', { ball: lost, who: won.owner, from: from, x: lost.x, y: lost.y });
  };
  // a block or a hoop on a rail: a hit pushes it along, friction (c) and a spring (k) slow it, it stops at both ends
  function slideOn(o, r) {
    var reach = r.dy || r.dx;
    o.cv += (-(r.k || 0) * o.ch - (r.c == null ? 2.2 : r.c) * o.cv) * DT; o.ch += o.cv * DT;
    if (o.ch > reach) { o.ch = reach; o.cv = -o.cv * 0.2; } else if (o.ch < -reach) { o.ch = -reach; o.cv = -o.cv * 0.2; }
  }
  // something that runs after the nearest ball (or away from it), along one axis, no faster than speed and no farther than its reach
  World.prototype.chase = function (o, c, x0, y0) {
    var v = !!c.dy, reach = c.dy || c.dx, see = c.see || 420, best = null, bd = see, want = 0, i;
    for (i = 0; i < this.balls.length; i++) { var b = this.balls[i]; if (b.dead || b.scored || b.cap >= 0) continue; var d = Math.hypot(b.x - o.x, b.y - o.y); if (d < bd) { bd = d; best = b; } }
    if (best) {
      if (c.flee) want = (v ? best.y > o.y : best.x > o.x) ? -reach : reach;
      else want = Math.max(-reach, Math.min(reach, v ? best.y - y0 : best.x - x0));
    }
    var st = (best ? c.speed || 200 : (c.speed || 200) * 0.5) * DT, dd = want - o.ch;
    o.ch += dd > st ? st : dd < -st ? -st : dd;
  };
  World.prototype.shut = function (p) {
    p.opening = false; p.open = Math.max(0, p.open - DT * 1.8);
    if (p.open > 0) return;
    p.shutT = 0; p.set = 0;
    for (var i = 0; i < this.parts.length; i++) if (this.parts[i].t === 'button' && this.parts[i].d.opens === p.d.id) this.parts[i].pressed = false;
    this.ev('shut', { part: p });
  };

  World.prototype.stepBall = function (b) {
    if (b.dead) return;
    b.age += DT;
    if (b.capCool > 0) b.capCool -= DT;
    if (b.cap >= 0) { // inside a cannon: it waits there, then flies out along the barrel
      var cp = this.parts[b.cap];
      if (cp && cp.t === 'bubble') { // a bubble carries it from its place along (dx, dy), then bursts
        var bu = (this.t - b.capT) / (cp.d.hold || 1.1), be = bu * bu * (3 - 2 * bu); b.still = 0; b.vx = b.vy = 0; b.spin = 1.5; b.rot += b.spin * DT;
        if (bu < 1) { b.x = cp.x + (cp.d.dx || 0) * be + Math.sin(bu * 9) * 5; b.y = cp.y + (cp.d.dy == null ? -300 : cp.d.dy) * be; return; }
        b.cap = -1; b.capCool = 0.6; b.vy = -40; cp.re = this.t + (cp.d.regrow || 1); this.ev('burst', { x: b.x, y: b.y, part: cp, ball: b });
        return;
      }
      if (cp && cp.t === 'carry') { // an eagle or a drone takes it along for a while, then lets go
        b.x = cp.x; b.y = cp.y + cp.rc * 0.7; b.still = 0; b.vx = b.vy = 0;
        if (this.t - b.capT < (cp.d.hold || 1.1)) return;
        var cvel = surfVel(cp, cp.x, cp.y); b.vx = cvel[0]; b.vy = cvel[1]; b.cap = -1; b.capCool = 0.9; this.ev('letgo', { part: cp, x: b.x, y: b.y, ball: b });
        return;
      }
      if (cp && cp.t === 'pipe') { // through the pipe and out at the other end
        var pl = cp.len[cp.len.length - 1], pq = (this.t - b.capT) * (cp.d.speed || 900), n1 = cp.d.pts.length; b.still = 0; b.vx = b.vy = 0;
        if (pq < pl) { var pp = pipeAt(cp, b.capD > 0 ? pq : pl - pq); b.x = pp[0]; b.y = pp[1]; return; }
        var E = b.capD > 0 ? cp.d.pts[n1 - 1] : cp.d.pts[0], F = b.capD > 0 ? cp.d.pts[n1 - 2] : cp.d.pts[1], el = Math.hypot(E[0] - F[0], E[1] - F[1]) || 1, exx = (E[0] - F[0]) / el, eyy = (E[1] - F[1]) / el, ov = cp.d.out || 900;
        b.x = E[0] + exx * 40; b.y = E[1] + eyy * 40; b.vx = exx * ov; b.vy = eyy * ov; b.cap = -1; b.capCool = 0.3; b.touched = true; b.warp = 0.1; b.spin = 8; cp.flash = 0.3;
        this.ev('spit', { part: cp, x: b.x, y: b.y, nx: exx, ny: eyy, ball: b });
        return;
      }
      if (cp && cp.alive) {
        b.x = cp.x; b.y = cp.y; b.vx = b.vy = 0; b.still = 0;
        if (this.t - b.capT < (cp.d.hold || 0.3)) return;
        var ca = cannonAng(cp), cs = cp.d.speed || 1100, cx = Math.cos(ca), cy = Math.sin(ca);
        b.x = cp.x + cx * (cp.rc + 4); b.y = cp.y + cy * (cp.rc + 4); b.vx = cx * cs; b.vy = cy * cs;
        b.cap = -1; b.capCool = 0.35; b.touched = true; b.spin = 14; b.warp = 0.1;
        cp.flash = 0.3;
        this.ev('fire', { part: cp, x: b.x, y: b.y, a: ca, ball: b });
        return;
      }
      b.cap = -1;
    }
    var g = this.g * this.gm, ax = this.wx, ay = g * b.bg, i, p, dk = b.bd, dt = DT;
    if (this.steal) b.sp0 = b.vx * b.vx + b.vy * b.vy;
    if (this.L.tilt) { ax += g * b.bg * Math.sin(this.ta); ay = g * b.bg * Math.cos(this.ta); }
    if (b.auto != null && b.y > b.auto && b.vy > 0) this.flap(b); // the computer's flaps, planned with the throw
    // wind and gravity zones, magnets
    for (i = 0; i < this.parts.length; i++) {
      p = this.parts[i];
      if (p.t === 'magnet' && p.alive) { // pulls balls in (or pushes them away when strength < 0); a blinking one only while on
        if (p.solid === false) continue;
        var mx = p.x - b.x, my = p.y - b.y, md = Math.sqrt(mx * mx + my * my), mR = p.d.range || 260;
        if (md < mR && md > 1) { var mk = (p.d.strength || 4200) * (1 - md / mR) / md; if (p.d.gust) mk *= gustF(p.d.gust, this.t); ax += mx * mk; ay += my * mk; b.magT = this.t; }
        if (p.d.hole && md < p.d.hole) { // a black hole: what comes too close is gone
          b.dead = true; p.flash = 0.4; this.ev('swallow', { x: p.x, y: p.y, bx: b.x, by: b.y, ball: b, part: p }); return;
        }
        continue;
      }
      if (p.t !== 'zone' || !p.alive || p.solid === false) continue;
      var d = p.d;
      if (b.x > p.x - d.w / 2 && b.x < p.x + d.w / 2 && b.y > p.y - d.h / 2 && b.y < p.y + d.h / 2) {
        if (d.drag) dk += d.drag; // soft stuff: the ball slows down in it
        if (d.slow && dt === DT) dt = DT * d.slow; // here time runs slowly
        if (d.fx || d.fy) { var gf = d.gust ? gustF(d.gust, this.t) : 1; ax += (d.fx || 0) * gf; ay += (d.fy || 0) * gf; }
        if (d.grav != null) ay += g * (d.grav - 1);
      }
    }
    if (b.k === 'home') { var hm = this.homing(b); ax += hm[0]; ay += hm[1]; dk += hm[2]; }
    if (b.turn && !b.touched && b.age > 0.12) { var tc = Math.cos(b.turn * dt), ts = Math.sin(b.turn * dt), tv = b.vx * tc - b.vy * ts; b.vy = b.vx * ts + b.vy * tc; b.vx = tv; } // a boomerang bends until it hits something
    b.vx += ax * dt; b.vy += ay * dt;
    // air drag, a little
    b.vx *= 0.9997; b.vy *= 0.9997;
    if (this.dk) { b.vx *= this.dk; b.vy *= this.dk; }
    if (dk) { dk = Math.exp(-dk * dt); b.vx *= dk; b.vy *= dk; }
    var ox = b.x, oy = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.warp > 0) b.warp -= DT;

    // shapes
    for (i = 0; i < this.parts.length; i++) {
      p = this.parts[i]; if (!p.alive || p.solid === false) continue;
      var t = p.t, h = null;
      if (t === 'pool') { // water: it slows the ball, which sinks and is gone
        var pd = p.d, top = p.y - pd.h / 2;
        if (b.y > top && b.y < p.y + pd.h / 2 && b.x > p.x - pd.w / 2 && b.x < p.x + pd.w / 2) {
          if (!b.wet) { b.wet = this.t; b.sink = pd.sink || 0.55; b.touched = true; this.ev('splash', { x: b.x, y: top, v: Math.hypot(b.vx, b.vy), ball: b, part: p }); }
          var wk = Math.exp(-6 * DT); b.vx *= wk; b.vy = b.vy * wk - this.g * this.gm * 0.7 * DT;
        }
        continue;
      }
      if (t === 'cannon') { // a cannon swallows a ball that comes close
        if (b.capCool <= 0 && (b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y) < p.rc * p.rc) {
          b.cap = i; b.capT = this.t; b.x = p.x; b.y = p.y; b.vx = b.vy = 0; b.touched = true; p.flash = 0.2;
          this.ev('load', { part: p, x: p.x, y: p.y, ball: b });
          return;
        }
        continue;
      }
      if (t === 'ring' || t === 'sizer' || t === 'split') { this.through(b, p, i, ox, oy); continue; }
      if (t === 'star') { // a star to pick up in passing
        if (b.owner >= 0 && (b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y) < (p.rc + b.r - 6) * (p.rc + b.r - 6)) { p.alive = false; p.own = b.owner; this.ev('star', { part: p, x: p.x, y: p.y, who: b.owner, ball: b }); }
        continue;
      }
      if (t === 'carry') {
        if (b.capCool <= 0 && !b.keep && (b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y) < (p.rc + 8) * (p.rc + 8)) {
          var busy = false; for (var bz = 0; bz < this.balls.length; bz++) if (this.balls[bz] !== b && this.balls[bz].cap === i && !this.balls[bz].dead) busy = true;
          if (!busy) { b.cap = i; b.capT = this.t; b.vx = b.vy = 0; b.touched = true; this.ev('grab', { part: p, x: p.x, y: p.y, ball: b }); return; }
        }
        continue;
      }
      if (t === 'bubble') { // a big soap bubble takes the ball in
        if (b.capCool <= 0 && !b.keep && this.t >= p.re && (b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y) < (p.rc + 6) * (p.rc + 6)) {
          var held = false; for (var bq = 0; bq < this.balls.length; bq++) if (this.balls[bq] !== b && this.balls[bq].cap === i && !this.balls[bq].dead) held = true;
          if (!held) { b.cap = i; b.capT = this.t; b.x = p.x; b.y = p.y; b.vx = b.vy = 0; b.touched = true; this.ev('inbub', { part: p, x: p.x, y: p.y, ball: b }); return; }
        }
        continue;
      }
      if (t === 'pipe') {
        if (b.capCool <= 0 && b.r < p.rc) for (var pe = 0; pe < (p.d.two ? 2 : 1); pe++) { // the mouths
          var M0 = pe ? p.d.pts[p.d.pts.length - 1] : p.d.pts[0], mdx = b.x - M0[0], mdy = b.y - M0[1], mr = p.rc + 8;
          if (mdx * mdx + mdy * mdy < mr * mr) { b.cap = i; b.capT = this.t; b.capD = pe ? -1 : 1; b.x = M0[0]; b.y = M0[1]; b.vx = b.vy = 0; b.touched = true; p.flash = 0.2; this.ev('suck', { part: p, x: b.x, y: b.y, ball: b }); return; }
        }
        for (var pg = 0; pg < p.segs.length; pg++) { var sg = p.segs[pg], hs = hitBar(b.x, b.y, b.r, sg[0], sg[1], sg[2], sg[3], p.rc); if (hs) { this.contact(b, p, hs); if (b.dead) return; } }
        continue;
      }
      if (t === 'box' || t === 'button') h = hitBox(b.x, b.y, b.r, p);
      else if (t === 'bar') h = hitBar(b.x, b.y, b.r, p.ax, p.ay, p.bx, p.by, p.rc);
      else if (t === 'magnet' && p.d.hole) continue; // a black hole has no solid core
      else if (t === 'bumper' || t === 'bomb' || t === 'balloon' || t === 'circle' || t === 'magnet' || t === 'lamp' || t === 'boss') h = hitCircle(b.x, b.y, b.r, p.x, p.y, p.rc);
      else if (t === 'portal') {
        if (b.warp <= 0 && (b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y) < (p.rc - 6) * (p.rc - 6)) {
          var to = this.ids[p.d.to];
          if (to) {
            var spd = Math.hypot(b.vx, b.vy), ex = p.d.exit;
            if (ex != null) { b.vx = Math.cos(ex * D2R) * spd; b.vy = -Math.sin(ex * D2R) * spd; }
            b.x = to.x + (b.vx / (spd || 1)) * 4; b.y = to.y + (b.vy / (spd || 1)) * 4; b.warp = 0.35;
            this.ev('warp', { x: p.x, y: p.y, x2: to.x, y2: to.y, ball: b });
          }
        }
        continue;
      }
      if (!h) { if (b.owi === i) b.owi = -1; continue; }
      if (p.d.one) { // a one-way board: it only holds a ball that comes from its marked side
        if (b.owi === i) continue;
        var on = p.d.one, osv = surfVel(p, b.x, b.y);
        if ((b.vx - osv[0]) * on[0] + (b.vy - osv[1]) * on[1] > 0 || h[0] * on[0] + h[1] * on[1] < 0.35) { b.owi = i; this.ev('pass', { part: p, x: b.x, y: b.y, ball: b, quiet: true }); continue; }
      }
      this.contact(b, p, h);
      if (b.dead) return;
    }
    // hoops: rim ends and backboard
    for (i = 0; i < this.hoops.length; i++) {
      var hp = this.hoops[i];
      if (hp.lock) { // a locked hoop has a lid on
        var lc = hp.ang ? Math.cos(hp.ang) : 1, ls = hp.ang ? Math.sin(hp.ang) : 0, hl = hitBar(b.x, b.y, b.r, hp.x - hp.rim * lc, hp.y - hp.rim * ls, hp.x + hp.rim * lc, hp.y + hp.rim * ls, 9);
        if (hl) { this.contact(b, { mat: 'lid', hoop: hp, sv: [hp.vx, hp.vy] }, hl); if (b.dead) return; }
        continue;
      }
      if (hp.ang) { this.tilted(b, hp, ox, oy); if (b.dead) return; continue; }
      for (var s = -1; s <= 1; s += 2) {
        var hr = hitCircle(b.x, b.y, b.r, hp.x + s * hp.rim, hp.y, RIM_R);
        if (hr) { this.contact(b, { mat: 'rim', hoop: hp, sv: [hp.vx, hp.vy] }, hr); b.rimmed = true; }
      }
      if (hp.side) {
        var bx = hp.x + hp.side * (hp.rim + 14);
        var hb = hitBar(b.x, b.y, b.r, bx, hp.y - 110, bx, hp.y + 8, 7);
        if (hb) { this.contact(b, { mat: 'board', hoop: hp, sv: [hp.vx, hp.vy] }, hb); }
      }
      // scoring: the centre goes down through the ring, between the rim ends (an upside-down hoop: up through it)
      var rel = b.x - hp.x, hy0 = hp.y - hp.vy * DT;
      var through = hp.flip ? oy > hy0 && b.y <= hp.y && b.vy < 0 : oy < hy0 && b.y >= hp.y && b.vy > 0;
      if (!b.scored && through && Math.abs(rel) < hp.rim - RIM_R - 2 && !b.keep) this.basket(b, hp);
      // the net slows the ball and keeps it in the middle
      var below = hp.flip ? hp.y - b.y : b.y - hp.y;
      if (Math.abs(rel) < hp.rim && below > 0 && below < 70) {
        b.vx = b.vx * 0.985 - rel * 0.6 * DT * 60; b.vy *= 0.992;
        if (hp.flip ? b.vy < 0 : b.vy > 0) this.ev('net', { hoop: hp, x: b.x, v: Math.abs(b.vy), ball: b, quiet: true });
      }
    }
    // blobs: a ball bounces off a player's head (not its own for the first moment)
    for (i = 0; i < this.blobs.length; i++) {
      var bl = this.blobs[i];
      if (bl.i === b.owner && b.age < 0.5 || bl.out) continue;
      var hbl = hitCircle(b.x, b.y, b.r, bl.x, bl.y - bl.r - bl.hop, bl.r);
      if (!hbl && this.tall && b.owner >= 0 && b.owner !== bl.i) hbl = hitCircle(b.x, b.y, b.r, bl.x, bl.y - HOLD_Y - bl.hop, bl.r); // (the switch 'stun': the other player's ball also hits the ball held over the head)
      if (hbl) { this.contact(b, { mat: 'blob', blob: bl, sv: bl.hv ? [0, -bl.hv] : null }, hbl); } // (hv: a jumping player's speed up: it heads the ball)
    }
    // item bubbles and the golden ball of the extra switches
    for (i = 0; i < this.items.length; i++) { var it = this.items[i]; if (it.gone || b.owner < 0) continue; var ir = it.r + b.r; if ((b.x - it.x) * (b.x - it.x) + (b.y - it.y) * (b.y - it.y) < ir * ir) { it.gone = true; this.ev('item', { item: it, ball: b, x: it.x, y: it.y }); } }
    if (this.gold && !this.gold.gone && b.owner >= 0) { var go = this.gold, gr = go.r + b.r; if ((b.x - go.x) * (b.x - go.x) + (b.y - go.y) * (b.y - go.y) < gr * gr) { go.gone = true; this.ev('gold', { ball: b, x: go.x, y: go.y }); } }
    if (this.L.wrap) this.wrap(b);
    // spin follows the motion, slowly
    b.rot += b.spin * DT;
    if (b.sq > 0) b.sq = Math.max(0, b.sq - DT * 5);
    // out of play
    var sp = Math.abs(b.vx) + Math.abs(b.vy);
    b.still = sp < 40 ? b.still + DT : 0;
    if (b.keep) { // the big ball stays: it rolls back from the side walls, and comes back to the middle if it falls out
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; } else if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
      if (b.y > H + b.r * 2) { b.x = b.x0; b.y = -b.r; b.vx = b.vy = 0; this.ev('bigback', { ball: b }); }
      return;
    }
    if (b.x < -160 || b.x > W + 160 || b.y > H + 120 || b.y < -1400) { b.dead = true; this.ev('gone', { ball: b, out: true }); }
    else if (b.wet && this.t - b.wet > (b.sink || 0.55)) { b.dead = true; this.ev('gone', { ball: b, out: false, sunk: true }); }
    else if (b.still > 0.9 || b.age > (this.L.life || 7)) { b.dead = true; this.ev('gone', { ball: b, out: false }); }
  };

  // a court whose sides (or whose floor and ceiling) lead into each other
  World.prototype.wrap = function (b) {
    var x0 = b.x, y0 = b.y, r = b.r, w = this.L.wrap;
    if (w !== 'y') { if (b.x < -r) b.x += W + 2 * r; else if (b.x > W + r) b.x -= W + 2 * r; }
    if (w !== 'x') { if (b.y > H + r) { b.y -= H + 2 * r; if (b.vy > 620) b.vy = 620; } }
    if (b.x !== x0 || b.y !== y0) { b.laps = (b.laps || 0) + 1; b.touched = true; this.ev('wrap', { ball: b, x0: x0, y0: y0, x: b.x, y: b.y }); }
  };

  World.prototype.contact = function (b, p, h) {
    var nx = h[0], ny = h[1], m = MAT[p.mat] || MAT.wall;
    if (p.mat === 'spike') { b.dead = true; this.ev('spike', { x: b.x - nx * b.r * 0.5, y: b.y - ny * b.r * 0.5, bx: b.x, by: b.y, ball: b, part: p.d ? p : null, nx: nx, ny: ny }); return; }
    b.x += nx * h[2]; b.y += ny * h[2]; b.hitT = this.t;
    var sv = p.sv || (p.d ? surfVel(p, b.x - nx * b.r, b.y - ny * b.r) : [0, 0]);
    var svx = sv[0], svy = sv[1];
    if (p.mat === 'belt') { // a conveyor carries along its surface
      var bs = p.d.speed || 300; svx += -ny * bs; svy += nx * bs;
    }
    var rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn >= 0) return;
    var tx = -ny, ty = nx, vt = rvx * tx + rvy * ty;
    var e = b.be === 1 ? m.e : Math.min(1, m.e * b.be), out = -vn * e;
    if (-vn < 60 && !m.boost && !m.kick) out = 0; // settle instead of buzzing
    if (m.boost) out = Math.max(out, (p.d && p.d.boost) || m.boost);
    if (m.kick) out = Math.max(out, (p.d && p.d.kick) || m.kick);
    var fr = m.mu * (1 + e) * -vn * (this.L.tilt ? 0.3 : 1); // (on a rocking court things roll more easily)
    vt = Math.abs(vt) <= fr ? 0 : vt - Math.sign(vt) * fr;
    if (p.mat === 'honey') vt *= 0.6;
    var ovx = b.vx, ovy = b.vy;
    b.vx = svx + out * nx + vt * tx; b.vy = svy + out * ny + vt * ty;
    b.spin = vt / b.r * 1.0;
    var imp = -vn;
    if (p.d && p.d.free) { // the bar gets the opposite push
      var fm = p.d.free.link ? this.ids[p.d.free.link] : p, fx = b.x - nx * b.r - p.d.free.px, fy = b.y - ny * b.r - p.d.free.py;
      fm.fw += (fx * -(b.vy - ovy) - fy * -(b.vx - ovx)) / (p.d.free.I || 26000);
      var fmax = 9; if (fm.fw > fmax) fm.fw = fmax; if (fm.fw < -fmax) fm.fw = -fmax;
    }
    if (imp > 90) { b.sq = Math.min(1, imp / 900); b.sqa = Math.atan2(ny, nx); }
    if (p.mat !== 'rim' && p.mat !== 'board') b.touched = true;
    if (p.mat === 'board') b.boards++;
    if (p.mat === 'pad' || p.mat === 'jelly') b.pads++;
    if (p.flash != null && imp > 60) p.flash = 0.25;
    var ev = { x: b.x - nx * b.r, y: b.y - ny * b.r, v: imp, mat: p.mat, part: p.d ? p : null, hoop: p.hoop || null, ball: b, nx: nx, ny: ny };
    if (imp > 70 || m.boost || m.kick) this.ev('hit', ev);
    // what some parts do when hit
    if (p.blob) { if (imp > 150) { p.blob.hitT = this.t; this.ev('bonk', { blob: p.blob, ball: b, v: imp }); if (this.L.me && this.L.me.ice) p.blob.sv -= nx * imp * 0.55; } }
    if (p.mat === 'glass' && imp > 140) { if (--p.hp <= 0) { p.alive = false; this.ev('shatter', { part: p, x: p.x, y: p.y, ball: b }); } else this.ev('crack', { part: p }); }
    var slide = p.d && p.d.push ? p : p.hoop && p.hoop.d.push ? p.hoop : null; // on a rail: the hit moves it
    if (slide) { var sr = slide.d.push; slide.cv += -(sr.dy ? b.vy - ovy : b.vx - ovx) * b.m / (sr.m || 3); }
    if (p.d && p.d.loose && !p.fall && imp > 90) { p.fall = { y: 0, v: 0, a: 0, w: p.d.spinFall != null ? p.d.spinFall : 0.5 * (b.x < p.x ? 1 : -1) }; this.ev('drop', { part: p }); } // it only hung there: one knock and it falls
    if (p.t === 'lamp' && imp > 50 && b.owner >= 0 && !p.lit) { p.lit = 1; p.own = b.owner; this.ev('lamp', { part: p, x: p.x, y: p.y, who: b.owner, ball: b }); this.lamps(); }
    if (p.mat === 'paint' && imp > 40 && b.owner >= 0 && p.own !== b.owner) { var po = p.own; p.own = b.owner; this.ev('paint', { part: p, x: ev.x, y: ev.y, who: b.owner, was: po, ball: b }); }
    if (p.t === 'boss' && imp > 110 && b.owner >= 0 && this.t - p.hurtT > 0.3) { p.hurtT = this.t; p.hp--; this.ev('hurt', { part: p, x: ev.x, y: ev.y, who: b.owner, left: p.hp, ball: b }); if (p.hp <= 0) p.alive = false; }
    if (m.tough && p.alive && b.k === 'iron') { p.alive = false; this.ev('smash', { part: p, x: p.x, y: p.y, ball: b }); b.vx = ovx * 0.8; b.vy = ovy * 0.8; }
    else if (m.tough && imp > m.tough && p.alive) { if (--p.hp <= 0) { p.alive = false; this.ev('smash', { part: p, x: p.x, y: p.y, ball: b }); } else this.ev('crack', { part: p, x: ev.x, y: ev.y }); }
    if (p.t === 'bomb') this.explode(p, b);
    if (p.t === 'balloon') this.popBalloon(p, b);
    if (p.t === 'button' && !p.pressed) {
      p.pressed = true; var gate = this.ids[p.d.opens];
      if (gate) { gate.opening = true; if (p.d.timed) gate.shutT = this.t + p.d.timed; }
      this.ev('press', { part: p, gate: gate });
    }
    if (b.k === 'bomb' && !b.dead && imp > 60 && b.age > 0.12) this.blast(b); // a bomb ball goes off at its first knock
  };
  // all lamps lit: the locked hoops open
  World.prototype.lamps = function () {
    if (this.parts.some(function (p) { return p.t === 'lamp' && !p.lit; })) return;
    var self = this; this.hoops.forEach(function (h) { if (h.d.lock && h.lock) { h.lock = false; self.ev('unlock', { hoop: h, x: h.x, y: h.y }); } });
  };
  // a point on the way through a pipe, s px from its first mouth
  function pipeAt(p, s) {
    var P0 = p.d.pts, L = p.len; for (var i = 1; i < P0.length; i++) if (s <= L[i] || i === P0.length - 1) { var u = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [P0[i - 1][0] + (P0[i][0] - P0[i - 1][0]) * u, P0[i - 1][1] + (P0[i][1] - P0[i - 1][1]) * u]; }
    return P0[0];
  }
  // rings in the air. ring: throws the ball on along its arrow; sizer: makes it small or big; split: makes several balls of it
  World.prototype.through = function (b, p, i, ox, oy) {
    if (b.tr === i && this.t < b.trT) return false;
    var dx = b.x - p.x, dy = b.y - p.y; if (dx * dx + dy * dy > (p.rc + 30) * (p.rc + 30)) return false;
    if (p.t === 'ring') {
      var a = -(p.d.a0 || 0) * D2R + p.mo.ang, cx = Math.cos(a), cy = Math.sin(a), al = dx * cx + dy * cy, was = (ox - p.x) * cx + (oy - p.y) * cy, ac = -dx * cy + dy * cx;
      if (al * was > 0 || Math.abs(ac) > p.rc) return false; // it must cross the ring's plane inside the ring
      var sp = p.d.speed || 1150, sg = p.d.both && al < was ? -1 : 1;
      b.vx = cx * sp * sg; b.vy = cy * sp * sg; b.touched = true; b.spin = 10; p.flash = 0.35; b.tr = i; b.trT = this.t + 0.3;
      this.ev('ring', { part: p, x: p.x, y: p.y, a: sg > 0 ? a : a + Math.PI, ball: b });
      return false;
    }
    if (dx * dx + dy * dy > p.rc * p.rc) return false;
    b.tr = i; b.trT = this.t + 0.4;
    if (p.t === 'sizer') {
      var nr = BALL_R * (p.d.k || 0.62); if (Math.abs(nr - b.r) < 0.5) return false;
      var grew = nr > b.r; b.r = nr; b.touched = true; p.flash = 0.35; this.ev('size', { part: p, x: p.x, y: p.y, up: grew, ball: b });
      return false;
    }
    if (b.kid) return false; // a ball splits once
    p.flash = 0.35; b.touched = true;
    this.split(b, p.d.n || 3, p.d.spread || 34);
    this.ev('split', { part: p, x: p.x, y: p.y, ball: b });
    return false;
  };
  // one ball becomes n: they fan out over spread degrees; the first keeps its way
  World.prototype.split = function (b, n, spread) {
    var sp = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vy, b.vx), kids = [b];
    b.kid = 1;
    for (var k = 1; k < n; k++) {
      var o = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (spread / Math.max(1, n - 1)) * D2R, sv = Math.max(sp, 260), c = this.addBall(b.owner, b.x, b.y, Math.cos(a + o) * sv, Math.sin(a + o) * sv);
      this._bid--; c.id = Math.round(b.id * 10 + k) / 10; if (b.k) setKind(c, b.k); c.r = b.r; c.age = b.age; c.kid = k + 1; c.touched = b.touched; c.loose = b.loose; c.tr = b.tr; c.trT = b.trT; c.gs = b.gs; c.apart = this.t + 0.25; kids.push(c);
    }
    b.apart = this.t + 0.25;
    return kids;
  };
  World.prototype.basket = function (b, hp) {
    var bit = b.owner >= 0 ? 1 << b.owner : 0, fresh = !(hp.done & bit);
    b.scored = true; b.inNet = hp; hp.done |= bit;
    this.ev('score', { ball: b, hoop: hp, swish: !b.rimmed && !b.touched, rim: b.rimmed, board: b.boards, pads: b.pads, x: hp.x, y: hp.y, fresh: fresh });
  };
  // is this what player who is after on this court? A basket, or what the court's own rule asks for
  World.prototype.gain = function (e, who) {
    var R = this.L.rule, k = R ? R.k : '';
    if (e.type === 'score') return e.ball.owner === who && counts(e.hoop, who) && (k !== 'both' || e.fresh);
    if (!k) return false;
    if (e.type === 'lamp') return k === 'lamps';
    if (e.type === 'paint') return k === 'paint' && e.who === who;
    if (e.type === 'hurt') return k === 'boss' && e.who === who;
    if (e.type === 'pop') return k === 'pop' && e.part.d.of != null && e.part.d.of !== who;
    if (e.type === 'star') return k === 'stars' && e.who === who;
    if (e.type === 'bonk') return k === 'dodge' && e.blob.i !== who && e.ball.owner === who;
    if (e.type === 'clash') return (k === 'big' || k === 'potato') && !!e.big && e.who === who && e.push * (who ? -1 : 1) > 60;
    return false;
  };
  // a leaning hoop: the same rules as a level one, in the hoop's own frame
  World.prototype.tilted = function (b, hp, ox, oy) {
    var c = Math.cos(hp.ang), s = Math.sin(hp.ang), k;
    for (k = -1; k <= 1; k += 2) {
      var hr = hitCircle(b.x, b.y, b.r, hp.x + k * hp.rim * c, hp.y + k * hp.rim * s, RIM_R);
      if (hr) { this.contact(b, { mat: 'rim', hoop: hp, sv: [hp.vx, hp.vy] }, hr); b.rimmed = true; if (b.dead) return; }
    }
    var dx = b.x - hp.x, dy = b.y - hp.y, lx = dx * c + dy * s, ly = -dx * s + dy * c, qx = ox - (hp.x - hp.vx * DT), qy = oy - (hp.y - hp.vy * DT), was = -qx * s + qy * c, dn = hp.flip ? -1 : 1;
    if (!b.scored && was * dn < 0 && ly * dn >= 0 && Math.abs(lx) < hp.rim - RIM_R - 2 && !b.keep) this.basket(b, hp);
    if (Math.abs(lx) < hp.rim && ly * dn > 0 && ly * dn < 70) { // the net
      var ux = b.vx * c + b.vy * s, uy = -b.vx * s + b.vy * c; ux = ux * 0.985 - lx * 0.6 * DT * 60; uy *= 0.992;
      b.vx = ux * c - uy * s; b.vy = ux * s + uy * c;
      if (uy * dn > 0) this.ev('net', { hoop: hp, x: b.x, v: Math.abs(uy), ball: b, quiet: true });
    }
  };
  // does a basket in this hoop count for that player's throws? (some courts give each player a hoop of their own)
  function counts(hp, owner) { return hp.d.for == null || hp.d.for === owner; }
  // a homing ball bends its way so that it comes down in its hoop. Answers the extra pull (x, y) and how much it is slowed
  World.prototype.homing = function (b) {
    if (b.scored || b.age < 0.12) return [0, 0, 0];
    var best = null, bd = 1e9;
    for (var i = 0; i < this.hoops.length; i++) { var h = this.hoops[i]; if (h.lock || !counts(h, b.owner)) continue; var d = Math.hypot(b.x - h.x, b.y - h.y); if (d < bd) { bd = d; best = h; } }
    if (!best || bd > 640) return [0, 0, 0];
    var dx = best.x - b.x, dy = best.y - b.y, g = this.g * this.gm * b.bg, k;
    if (best.flip || Math.abs(best.ang) > 0.9) { // a hoop that is not entered from above: straight at its open side
      var c = best.ang ? Math.cos(best.ang) : 1, s = best.ang ? Math.sin(best.ang) : 0, o = (best.flip ? 1 : -1) * 90, side = (dx * s - dy * c) * (best.flip ? -1 : 1); // side > 0: it is still on the open side
      var tx = best.x - o * s * (side > 60 ? 0 : 1), ty = best.y + o * c * (side > 60 ? 0 : 1), ex = tx - b.x, ey = ty - b.y, L = Math.hypot(ex, ey) || 1;
      return [ex / L * 2600, ey / L * 2600 - g * 0.8, 2.2];
    }
    var top = b.vy < 0 ? b.y - b.vy * b.vy / (2 * g) : b.y; // how high it will get
    if (dy < 40 && top > best.y - 90) return [Math.max(-900, Math.min(900, dx * 1.5 - b.vx * 1.5)), -g - 1500, 0.6]; // too low: up first
    var T = Math.max(0.06, (-b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * g * dy))) / g); // when it comes down to the ring
    k = (dx / T - b.vx) * 9;
    return [Math.max(-3200, Math.min(3200, k)), 0, 0];
  };
  // a bomb ball bursts: like a bomb, but it is the ball itself that goes
  World.prototype.blast = function (b) {
    b.dead = true; var R = 210, self = this;
    this.ev('boom', { x: b.x, y: b.y, R: R, part: null, ball: b, byBall: true });
    this.balls.forEach(function (q) { if (q === b || q.dead) return; var dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < R) { var k = 1300 * (1 - d / R) + 320; q.vx += dx / d * k; q.vy += dy / d * k; q.touched = true; } });
    this.parts.forEach(function (q) {
      if (!q.alive) return; var d = Math.hypot(q.x - b.x, q.y - b.y);
      if (BREAKS[q.mat] && d < R * 0.8 + Math.max(q.hw || 0, q.hh || 0)) { q.alive = false; self.ev('smash', { part: q, x: q.x, y: q.y }); }
      if (q.t === 'balloon' && d < R) self.popBalloon(q, b);
      if (q.t === 'bomb' && d < R) self.explode(q, b);
    });
  };
  var BREAKS = { crate: 1, glass: 1, cookie: 1, brick: 1 };
  World.prototype.explode = function (p, by) {
    if (!p.alive) return;
    p.alive = false;
    var R = p.d.blast || 230, self = this;
    this.ev('boom', { x: p.x, y: p.y, R: R, part: p, ball: by });
    this.balls.forEach(function (b) {
      var dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1;
      if (d < R) { var k = 1500 * (1 - d / R) + 380; b.vx += dx / d * k; b.vy += dy / d * k; b.touched = true; }
    });
    this.parts.forEach(function (q) {
      if (!q.alive || q === p) return;
      var d = Math.hypot(q.x - p.x, q.y - p.y);
      if (q.t === 'bomb' && d < R * 0.8) { q.fuse = 0.12; self._chain = self._chain || []; self._chain.push(q); }
      if (BREAKS[q.mat] && d < R + Math.max(q.hw || 0, q.hh || 0)) { q.alive = false; self.ev('smash', { part: q, x: q.x, y: q.y }); }
      if (q.t === 'balloon' && d < R) self.popBalloon(q, by);
    });
    // chain reaction, right away (keeps the step simple and the same every time)
    var ch = this._chain; this._chain = null;
    if (ch) ch.forEach(function (q) { self.explode(q, by); });
  };
  World.prototype.popBalloon = function (p, by) {
    if (!p.alive) return;
    p.alive = false;
    this.ev('pop', { x: p.x, y: p.y, part: p, ball: by });
    var tie = p.d.tie; if (!tie) return;
    var left = this.parts.some(function (q) { return q.alive && q.t === 'balloon' && q.d.tie === tie; });
    var box = this.ids[tie];
    if (!left && box && !box.fall) { box.fall = { y: 0, v: 0, a: 0, w: (box.d.spinFall != null ? box.d.spinFall : 0.6) }; this.ev('drop', { part: box }); }
  };

  // a launched ball's first moments, for the aiming dots (no other balls, nothing breaks)
  World.prototype.preview = function (x, y, vx, vy, secs, k) {
    var K = BALLS[k || this.L.ball] || {}, pts = [], b = { x: x, y: y, vx: vx, vy: vy }, g = this.g * this.gm * (K.g || 1), wx = this.wx, dk = (this.dk || 1) * (K.drag ? Math.exp(-K.drag * DT) : 1), n = Math.round(secs / DT), turn = K.turn ? K.turn * (vx < 0 ? 1 : -1) * DT : 0, tilt = this.L.tilt;
    for (var i = 0; i < n; i++) {
      if (turn && i * DT > 0.12) { var tc = Math.cos(turn), ts = Math.sin(turn), tv = b.vx * tc - b.vy * ts; b.vy = b.vx * ts + b.vy * tc; b.vx = tv; }
      if (tilt) { var ta = tiltA(this.L, this.t + i * DT); b.vx += g * Math.sin(ta) * DT; b.vy += g * Math.cos(ta) * DT; } else b.vy += g * DT;
      b.vx += wx * DT; if (dk !== 1) { b.vx *= dk; b.vy *= dk; } b.x += b.vx * DT; b.y += b.vy * DT;
      if (i % 8 === 0) pts.push(b.x, b.y);
    }
    return pts;
  };

  // the whole way of a throw, bounces and all (the item 'scope'): flown in a copy of the world
  World.prototype.path = function (owner, x, y, vx, vy, secs, o) {
    var w = this.clone(), b = w.throwBall(owner, x, y, vx, vy, o), pts = [], n = Math.round(secs / DT);
    for (var i = 0; i < n && !b.dead; i++) { w.events.length = 0; w.step(); if (i % 8 === 0 && b.cap < 0) pts.push(b.x, b.y); if (b.scored) break; }
    return pts;
  };

  // copy the world to try a shot (the bot and the level tests); the level itself is shared
  World.prototype.clone = function () {
    var w = Object.create(World.prototype), cp = function (h) { return Object.assign({}, h); }; // (assign keeps the copy a fast object; a key by key copy does not)
    w.L = this.L; w.g = this.g; w.t = this.t; w.ids = {}; w.events = []; w.balls = []; w._bid = 1000;
    w.gm = this.gm; w.wx = this.wx; w.rk = this.rk; w.hox = this.hox; w.hoy = this.hoy; w.items = this.items.map(cp); w.gold = this.gold && cp(this.gold); w.dk = this.dk; w.ta = this.ta; w.steal = this.steal; w.tall = this.tall;
    w.parts = this.parts.map(function (p) {
      var q = cp(p);
      if (p.fall) q.fall = { y: p.fall.y, v: p.fall.v, a: p.fall.a, w: p.fall.w };
      if (p.d.id) w.ids[p.d.id] = q;
      return q;
    });
    w.hoops = this.hoops.map(cp);
    w.blobs = this.blobs.map(cp);
    if (this.big && !this.big.dead) { w.big = cp(this.big); w.balls.push(w.big); }
    return w;
  };
  // online: balls known as they were at world time t0 are flown on to time t1 in a copy of the world,
  // so a throw or a snapshot that arrives late lands where it would be now.
  // all (the guest's page): the whole world is as it was at t0, and everything in it that is not marked 'mine' comes back as it is at t1.
  // Answers the balls that split off on the way
  World.prototype.catchUp = function (list, t0, t1, all) {
    var n = Math.min(144, Math.round((t1 - t0) / DT)), came = [];
    if (n < 1 || (!list.length && !all)) { if (all) { this.pose(this.t); this.pose(this.t); } return came; }
    var w = this.clone(), self = this;
    w.t = t1 - n * DT; w.pose(w.t); w.pose(w.t);
    var cp = list.map(function (b) {
      if (b === self.big && w.big) return w.big;
      var q = {}; for (var k in b) q[k] = b[k];
      if (b.inNet) q.inNet = w.hoops[self.hoops.indexOf(b.inNet)] || null;
      w.balls.push(q); return q;
    });
    for (var i = 0; i < n; i++) { w.events.length = 0; w.step(); }
    list.forEach(function (b, j) {
      var q = cp[j];
      BALL_KEYS.forEach(function (k) { if (q[k] !== undefined) b[k] = q[k]; });
      b.inNet = q.inNet ? self.hoops[w.hoops.indexOf(q.inNet)] || null : null; if (all && q.dead) b.dead = true;
    });
    w.balls.forEach(function (q) { // a ball that split on the way: its new pieces come along
      if (cp.indexOf(q) >= 0 || q.dead || q === w.big) return;
      var old = self.balls.filter(function (b) { return b.id === q.id; })[0]; if (old && !all) return;
      q.inNet = q.inNet ? self.hoops[w.hoops.indexOf(q.inNet)] || null : null;
      if (old) BALL_KEYS.forEach(function (k) { if (q[k] !== undefined) old[k] = q[k]; }); else self.balls.push(q);
      came.push(old || q);
    });
    if (!all) return came;
    this.parts.forEach(function (p, i) { var q = w.parts[i]; if (p.mine) return; if (p.open !== q.open || (p.fall && !q.fall)) p.set = 0; PART_KEYS.forEach(function (k) { p[k] = q[k]; }); });
    this.hoops.forEach(function (h, i) { if (!h.mine) HOOP_KEYS.forEach(function (k) { h[k] = w.hoops[i][k]; }); });
    this.blobs.forEach(function (b, i) { if (!b.mine) BLOB_KEYS.forEach(function (k) { b[k] = w.blobs[i][k]; }); });
    this.pose(this.t); this.pose(this.t); // (twice: what was put right has no speed of its own)
    return came;
  };
  var PART_KEYS = ['alive', 'hp', 'fall', 'open', 'opening', 'shutT', 'pressed', 'lit', 'own', 'hurtT', 'trg', 're', 'fa', 'fw', 'ch', 'cv'], HOOP_KEYS = ['ch', 'cv', 'lock', 'done'], BLOB_KEYS = ['ox', 'sv', 'out'];
  var BALL_KEYS = ['x', 'y', 'vx', 'vy', 'rot', 'spin', 'age', 'still', 'warp', 'touched', 'rimmed', 'boards', 'pads', 'sq', 'sqa', 'scored', 'magT', 'cap', 'capT', 'capCool', 'wet',
    'r', 'k', 'kid', 'tr', 'trT', 'owi', 'capD', 'sink', 'apart', 'owner', 'flT', 'laps', 'hitT'];
  // fly one ball in a copy of the world; true if it goes in (and how)
  // atT: fly it from that later time (moving parts are where they will be then); the answer also says how close it came
  // o: what kind of ball ({r, k}); the answer also has the first item bubble it takes, whether it hits the golden ball or the other player
  World.prototype.tryShot = function (owner, x, y, vx, vy, maxT, atT, o) {
    var w = this.clone();
    if (atT != null && atT > w.t) { w.t = atT; w.pose(atT); w.pose(atT); }
    var b = w.throwBall(owner, x, y, vx, vy, o), t0 = w.t, end = w.t + (maxT || 4.5), near = 1e9, got = { hit: false, near: 0 }, stay = w.big ? 1 : 0;
    while (w.t < end && (!b.dead || w.balls.length > stay)) {
      w.events.length = 0; w.step();
      for (var i = 0; i < w.events.length; i++) {
        var e = w.events[i];
        if (w.gain(e, owner)) { got.hit = true; got.t = w.t - t0; got.ev = e; got.near = 0; return got; }
        if (e.type === 'score') got.own = true;
        else if (e.type === 'item' && !got.item) { got.item = e.item; got.itemT = w.t - t0; }
        else if (e.type === 'gold') { got.gold = true; got.goldT = w.t - t0; }
        else if (e.type === 'bonk' && e.blob.i !== owner && !got.bonk) { got.bonk = e.v; got.bonkT = w.t - t0; }
      }
      for (var j = 0; j < w.hoops.length; j++) { var h = w.hoops[j]; if (!counts(h, owner) || h.lock) continue; var dx = b.x - h.x, dy = b.y - h.y; if (h.flip ? dy > -10 : dy < 10) { var d = dx * dx + dy * dy * 1.6; if (d < near) near = d; } }
    }
    got.near = Math.sqrt(near);
    return got;
  };

  // where a player's ball sits before a throw, and the speed for an angle and power (0..1)
  function holdPos(spot, side) { return { x: spot.x + side * 6, y: spot.y - HOLD_Y }; }
  // where the ball leaves from and how fast, for an angle and power. On some courts charging lifts the player (lift) or makes it run forward (run)
  function throwOf(level, spot, side, ang, pow) {
    var hp = holdPos(spot, side), v = launch(level, ang, pow), me = level.me;
    if (me) { if (me.lift) hp.y -= me.lift * pow; if (me.run) hp.x += side * me.run * pow; }
    return { x: hp.x, y: hp.y, vx: v.vx, vy: v.vy };
  }
  function launch(level, ang, pow) {
    var vmin = level.vmin || 520, vmax = level.vmax || 1400, v = vmin + (vmax - vmin) * pow;
    return { vx: Math.cos(ang * D2R) * v, vy: -Math.sin(ang * D2R) * v };
  }

  var api = { W: W, H: H, DT: DT, G: G, BALL_R: BALL_R, RIM: RIM, BLOB_R: BLOB_R, HOLD_Y: HOLD_Y, RIM_R: RIM_R, MAT: MAT, World: World, motion: motion, apply: apply, holdPos: holdPos, launch: launch,
    gustF: gustF, blinkU: blinkU, cannonAng: cannonAng, flickCurve: flickCurve, counts: counts, pipeAt: pipeAt, BREAKS: BREAKS,
    BALLS: BALLS, setKind: setKind, throwOf: throwOf, tiltA: tiltA, pogoAt: pogoAt, punchCurve: punchCurve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BHP = api;
})(typeof window !== 'undefined' ? window : this);
