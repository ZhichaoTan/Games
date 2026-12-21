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
    flip: { e: 0.55, mu: 0.15 }      // a pinball flipper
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
  function motion(p, t) {
    var ox = 0, oy = 0, ang = 0, px = p.cx, py = p.cy;
    if (p.move) { // back and forth: offset = (dx,dy) * sin, or along a loop when loop is set; 'dwell' waits at both ends
      var m = p.move, ph = 2 * Math.PI * (t / m.T + (m.ph || 0));
      var s = m.ease === 'lin' ? (2 / Math.PI) * Math.asin(Math.sin(ph)) : m.ease === 'dwell' ? Math.max(-1, Math.min(1, Math.sin(ph) * (m.k || 2))) : Math.sin(ph);
      ox += (m.dx || 0) * s; oy += (m.dy || 0) * s;
      if (m.loop) { ox = (m.dx || 0) * Math.cos(ph); oy = (m.dy || 0) * Math.sin(ph); }
    }
    if (p.rot) { ang += p.rot.w * D2R * t + (p.rot.a0 || 0) * D2R; if (p.rot.px != null) { px = p.rot.px; py = p.rot.py; } }
    if (p.swing) {
      var sw = p.swing, f = sw.ease === 'flick' ? flickCurve(frac(t / sw.T + (sw.ph || 0)), sw.T) : Math.sin(2 * Math.PI * (t / sw.T + (sw.ph || 0)));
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
    var self = this;
    (level.parts || []).forEach(function (d, i) { self.addPart(d, i); });
    (level.hoops || []).forEach(function (h, i) {
      var r0 = RIM * (opts.rim || 1) * (h.size || 1);
      self.hoops.push({ i: i, d: h, x: h.x, y: h.y, side: h.board == null ? 0 : h.board, vx: 0, vy: 0, rim: r0, rim0: r0, flip: !!h.flip, jumpT: -9 });
    });
    this.blobs = [];
    ['p1', 'p2'].forEach(function (k, i) {
      var s = level[k]; if (!s) return;
      self.blobs.push({ i: i, x: s.x, y: s.y, bx: s.x, by: s.y, on: s.on, r: BLOB_R, hitT: -9 });
    });
    if (opts.solo) this.blobs.length = Math.min(this.blobs.length, 1);
    this.pose(0); this.pose(0);
  }
  World.prototype.addPart = function (d, i) {
    var p = { d: d, i: i, t: d.t, mat: d.mat || (d.t === 'bumper' ? 'bumper' : d.t === 'bomb' ? 'bomb' : d.t === 'balloon' ? 'balloon' : d.t === 'button' ? 'button' : 'wall'),
      alive: true, move: d.move, rot: d.rot, swing: d.swing, hp: d.mat === 'glass' ? (d.hp || 1) : 0, flash: 0, open: 0, opening: false, fall: null };
    if (d.t === 'box' || d.t === 'button') { p.cx = d.x; p.cy = d.y; p.hw = d.w / 2; p.hh = d.h / 2; p.a0 = (d.a || 0) * D2R; p.rc = d.r != null ? d.r : 4; }
    else if (d.t === 'bar') { p.cx = (d.x1 + d.x2) / 2; p.cy = (d.y1 + d.y2) / 2; p.rc = d.r || 9; }
    else if (d.t === 'bumper' || d.t === 'bomb' || d.t === 'balloon' || d.t === 'circle' || d.t === 'magnet') { p.cx = d.x; p.cy = d.y; p.rc = d.r || (d.t === 'bomb' ? 24 : d.t === 'balloon' ? 30 : d.t === 'bumper' ? 28 : 20); }
    else if (d.t === 'portal') { p.cx = d.x; p.cy = d.y; p.rc = d.r || 34; }
    else if (d.t === 'cannon') { p.cx = d.x; p.cy = d.y; p.rc = d.r || 34; }
    else if (d.t === 'pool') { p.cx = d.x; p.cy = d.y; p.hw = d.w / 2; p.hh = d.h / 2; }
    else { p.cx = d.x || 0; p.cy = d.y || 0; }
    if (d.id) this.ids[d.id] = p;
    this.parts.push(p);
  };
  // put every moving thing where it is at time t (keeps the last place to work out surface speed)
  World.prototype.pose = function (t) {
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i], d = p.d, mo = motion(p, t);
      if (p.fall) { mo.oy += p.fall.y; mo.ang += p.fall.a; mo.px = p.cx; mo.py = p.cy; }
      if (p.open) { var od = d.open || { dx: 0, dy: -200 }; mo.ox += od.dx * p.open; mo.oy += od.dy * p.open; }
      p.prev = p.mo || mo; p.mo = mo;
      if (d.blink) { p.blinkU = blinkU(d.blink, t); p.solid = p.blinkU < (d.blink.on == null ? 0.5 : d.blink.on); }
      if (d.gust) p.gf = gustF(d.gust, t); // for the drawing: how hard it blows now
      if (p.t === 'cannon') p.ca = cannonAng(p);
      if (p.t === 'box' || p.t === 'button') { var c = apply(mo, p.cx, p.cy); p.x = c.x; p.y = c.y; p.a = p.a0 + mo.ang; }
      else if (p.t === 'bar') { var a = apply(mo, d.x1, d.y1), b = apply(mo, d.x2, d.y2); p.ax = a.x; p.ay = a.y; p.bx = b.x; p.by = b.y; }
      else { var q = apply(mo, p.cx, p.cy); p.x = q.x; p.y = q.y; }
    }
    for (var k = 0; k < this.blobs.length; k++) { // a player standing on a moving part rides it
      var bl = this.blobs[k], on = bl.on && this.ids[bl.on];
      if (on && on.mo) { var q2 = apply(on.mo, bl.bx, bl.by); bl.x = q2.x; bl.y = q2.y; }
    }
    for (var j = 0; j < this.hoops.length; j++) {
      var h = this.hoops[j], hd = h.d, m2 = motion(hd, t), nx, ny;
      if (hd.hops) { // it jumps from spot to spot every hopT seconds (no speed: a ball is not hit by the jump)
        var n = hd.hops.length, k = Math.floor(t / hd.hopT + (hd.ph || 0)), sp = hd.hops[((k % n) + n) % n];
        nx = sp[0]; ny = sp[1];
        if (h.posed && (nx !== h.x || ny !== h.y)) { h.jumpT = t; h.fx = h.x; h.fy = h.y; this.ev('hop', { hoop: h, x: nx, y: ny, x0: h.x, y0: h.y }); }
        h.vx = h.vy = 0;
      } else {
        nx = hd.x + m2.ox; ny = hd.y + m2.oy;
        h.vx = (nx - h.x) / DT; h.vy = (ny - h.y) / DT;
      }
      if (!h.posed) h.vx = h.vy = 0;
      h.x = nx; h.y = ny; h.posed = true;
      if (hd.pulse) h.rim = h.rim0 * (1 + hd.pulse.amp * Math.sin(2 * Math.PI * (t / hd.pulse.T + (hd.pulse.ph || 0))));
    }
  };
  // where player i stands at time t (a player on a moving part rides it)
  World.prototype.spotAt = function (i, t) {
    var bl = this.blobs[i]; if (!bl) return null;
    var on = bl.on && this.ids[bl.on];
    if (!on) return { x: bl.bx, y: bl.by };
    return apply(motion(on, t), bl.bx, bl.by);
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
    var c = Math.cos(p.a), s = Math.sin(p.a), dx = bx - p.x, dy = by - p.y;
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
      cap: -1, capT: 0, capCool: 0, wet: 0 }; // cap: the cannon (part index) holding it since capT; wet: when it fell into water
    this.balls.push(b);
    return b;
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
      if (p.flash > 0) p.flash -= DT;
    }
    for (i = 0; i < this.balls.length; i++) this.stepBall(this.balls[i]);
    // balls knock each other
    for (i = 0; i < this.balls.length; i++) for (j = i + 1; j < this.balls.length; j++) {
      var a = this.balls[i], b = this.balls[j]; if (a.dead || b.dead) continue;
      var h = hitCircle(a.x, a.y, a.r, b.x, b.y, b.r); if (!h) continue;
      var nx = h[0], ny = h[1];
      a.x += nx * h[2] / 2; a.y += ny * h[2] / 2; b.x -= nx * h[2] / 2; b.y -= ny * h[2] / 2;
      var rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rv < 0) {
        var k = -rv * 0.92; a.vx += nx * k; a.vy += ny * k; b.vx -= nx * k; b.vy -= ny * k;
        if (-rv > 120) this.ev('clash', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: -rv });
      }
    }
    for (i = this.balls.length - 1; i >= 0; i--) if (this.balls[i].dead) this.balls.splice(i, 1);
  };

  World.prototype.stepBall = function (b) {
    if (b.dead) return;
    b.age += DT;
    if (b.capCool > 0) b.capCool -= DT;
    if (b.cap >= 0) { // inside a cannon: it waits there, then flies out along the barrel
      var cp = this.parts[b.cap];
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
    var g = this.g, ax = 0, ay = g, i, p;
    // wind and gravity zones, magnets
    for (i = 0; i < this.parts.length; i++) {
      p = this.parts[i];
      if (p.t === 'magnet' && p.alive) { // pulls balls in (or pushes them away when strength < 0); a blinking one only while on
        if (p.solid === false) continue;
        var mx = p.x - b.x, my = p.y - b.y, md = Math.sqrt(mx * mx + my * my), mR = p.d.range || 260;
        if (md < mR && md > 1) { var mk = (p.d.strength || 4200) * (1 - md / mR) / md; ax += mx * mk; ay += my * mk; b.magT = this.t; }
        continue;
      }
      if (p.t !== 'zone' || !p.alive) continue;
      var d = p.d;
      if (b.x > d.x - d.w / 2 && b.x < d.x + d.w / 2 && b.y > d.y - d.h / 2 && b.y < d.y + d.h / 2) {
        if (d.fx || d.fy) { var gf = d.gust ? gustF(d.gust, this.t) : 1; ax += (d.fx || 0) * gf; ay += (d.fy || 0) * gf; }
        if (d.grav != null) ay += g * (d.grav - 1);
      }
    }
    b.vx += ax * DT; b.vy += ay * DT;
    // air drag, a little
    b.vx *= 0.9997; b.vy *= 0.9997;
    var ox = b.x, oy = b.y;
    b.x += b.vx * DT; b.y += b.vy * DT;
    if (b.warp > 0) b.warp -= DT;

    // shapes
    for (i = 0; i < this.parts.length; i++) {
      p = this.parts[i]; if (!p.alive || p.solid === false) continue;
      var t = p.t, h = null;
      if (t === 'pool') { // water: it slows the ball, which sinks and is gone
        var pd = p.d, top = pd.y - pd.h / 2;
        if (b.y > top && b.y < pd.y + pd.h / 2 && b.x > pd.x - pd.w / 2 && b.x < pd.x + pd.w / 2) {
          if (!b.wet) { b.wet = this.t; b.touched = true; this.ev('splash', { x: b.x, y: top, v: Math.hypot(b.vx, b.vy), ball: b, part: p }); }
          var wk = Math.exp(-6 * DT); b.vx *= wk; b.vy = b.vy * wk - this.g * 0.7 * DT;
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
      if (t === 'box' || t === 'button') h = hitBox(b.x, b.y, b.r, p);
      else if (t === 'bar') h = hitBar(b.x, b.y, b.r, p.ax, p.ay, p.bx, p.by, p.rc);
      else if (t === 'bumper' || t === 'bomb' || t === 'balloon' || t === 'circle' || t === 'magnet') h = hitCircle(b.x, b.y, b.r, p.x, p.y, p.rc);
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
      if (!h) continue;
      this.contact(b, p, h);
      if (b.dead) return;
    }
    // hoops: rim ends and backboard
    for (i = 0; i < this.hoops.length; i++) {
      var hp = this.hoops[i];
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
      if (!b.scored && through && Math.abs(rel) < hp.rim - RIM_R - 2) {
        b.scored = true; b.inNet = hp;
        this.ev('score', { ball: b, hoop: hp, swish: !b.rimmed && !b.touched, rim: b.rimmed, board: b.boards, pads: b.pads, x: hp.x, y: hp.y });
      }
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
      if (bl.i === b.owner && b.age < 0.5) continue;
      var hbl = hitCircle(b.x, b.y, b.r, bl.x, bl.y - bl.r, bl.r);
      if (hbl) { this.contact(b, { mat: 'blob', blob: bl }, hbl); }
    }
    // spin follows the motion, slowly
    b.rot += b.spin * DT;
    if (b.sq > 0) b.sq = Math.max(0, b.sq - DT * 5);
    // out of play
    var sp = Math.abs(b.vx) + Math.abs(b.vy);
    b.still = sp < 40 ? b.still + DT : 0;
    if (b.x < -160 || b.x > W + 160 || b.y > H + 120 || b.y < -1400) { b.dead = true; this.ev('gone', { ball: b, out: true }); }
    else if (b.wet && this.t - b.wet > 0.55) { b.dead = true; this.ev('gone', { ball: b, out: false, sunk: true }); }
    else if (b.still > 0.9 || b.age > (this.L.life || 7)) { b.dead = true; this.ev('gone', { ball: b, out: false }); }
  };

  World.prototype.contact = function (b, p, h) {
    var nx = h[0], ny = h[1], m = MAT[p.mat] || MAT.wall;
    if (p.mat === 'spike') { b.dead = true; this.ev('spike', { x: b.x - nx * b.r * 0.5, y: b.y - ny * b.r * 0.5, bx: b.x, by: b.y, ball: b, part: p.d ? p : null, nx: nx, ny: ny }); return; }
    b.x += nx * h[2]; b.y += ny * h[2];
    var sv = p.sv || (p.d ? surfVel(p, b.x - nx * b.r, b.y - ny * b.r) : [0, 0]);
    var svx = sv[0], svy = sv[1];
    if (p.mat === 'belt') { // a conveyor carries along its surface
      var bs = p.d.speed || 300; svx += -ny * bs; svy += nx * bs;
    }
    var rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn >= 0) return;
    var tx = -ny, ty = nx, vt = rvx * tx + rvy * ty;
    var e = m.e, out = -vn * e;
    if (-vn < 60 && !m.boost && !m.kick) out = 0; // settle instead of buzzing
    if (m.boost) out = Math.max(out, (p.d && p.d.boost) || m.boost);
    if (m.kick) out = Math.max(out, (p.d && p.d.kick) || m.kick);
    var fr = m.mu * (1 + e) * -vn;
    vt = Math.abs(vt) <= fr ? 0 : vt - Math.sign(vt) * fr;
    if (p.mat === 'honey') vt *= 0.6;
    b.vx = svx + out * nx + vt * tx; b.vy = svy + out * ny + vt * ty;
    b.spin = vt / b.r * 1.0;
    var imp = -vn;
    if (imp > 90) { b.sq = Math.min(1, imp / 900); b.sqa = Math.atan2(ny, nx); }
    if (p.mat !== 'rim' && p.mat !== 'board') b.touched = true;
    if (p.mat === 'board') b.boards++;
    if (p.mat === 'pad' || p.mat === 'jelly') b.pads++;
    if (p.flash != null && imp > 60) p.flash = 0.25;
    var ev = { x: b.x - nx * b.r, y: b.y - ny * b.r, v: imp, mat: p.mat, part: p.d ? p : null, ball: b, nx: nx, ny: ny };
    if (imp > 70 || m.boost || m.kick) this.ev('hit', ev);
    // what some parts do when hit
    if (p.blob) { if (imp > 150) { p.blob.hitT = this.t; this.ev('bonk', { blob: p.blob, ball: b, v: imp }); } }
    if (p.mat === 'glass' && imp > 140) { if (--p.hp <= 0) { p.alive = false; this.ev('shatter', { part: p, x: p.x, y: p.y, ball: b }); } else this.ev('crack', { part: p }); }
    if (p.t === 'bomb') this.explode(p, b);
    if (p.t === 'balloon') this.popBalloon(p, b);
    if (p.t === 'button' && !p.pressed) {
      p.pressed = true; var gate = this.ids[p.d.opens];
      if (gate) gate.opening = true;
      this.ev('press', { part: p, gate: gate });
    }
  };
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
      if ((q.mat === 'crate' || q.mat === 'glass') && d < R + Math.max(q.hw || 0, q.hh || 0)) { q.alive = false; self.ev('smash', { part: q, x: q.x, y: q.y }); }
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
  World.prototype.preview = function (x, y, vx, vy, secs) {
    var pts = [], b = { x: x, y: y, vx: vx, vy: vy }, g = this.g, n = Math.round(secs / DT);
    for (var i = 0; i < n; i++) {
      b.vy += g * DT; b.x += b.vx * DT; b.y += b.vy * DT;
      if (i % 8 === 0) pts.push(b.x, b.y);
    }
    return pts;
  };

  // copy the world to try a shot (the bot and the level tests); the level itself is shared
  World.prototype.clone = function () {
    var w = Object.create(World.prototype);
    w.L = this.L; w.g = this.g; w.t = this.t; w.ids = {}; w.events = []; w.balls = []; w._bid = 1000;
    w.parts = this.parts.map(function (p) {
      var q = {}; for (var k in p) q[k] = p[k];
      if (p.fall) q.fall = { y: p.fall.y, v: p.fall.v, a: p.fall.a, w: p.fall.w };
      if (p.d.id) w.ids[p.d.id] = q;
      return q;
    });
    w.hoops = this.hoops.map(function (h) { var q = {}; for (var k in h) q[k] = h[k]; return q; });
    w.blobs = this.blobs.map(function (h) { var q = {}; for (var k in h) q[k] = h[k]; return q; });
    return w;
  };
  // online: balls known as they were at world time t0 are flown on to time t1 in a copy of the world,
  // so a throw or a snapshot that arrives late lands where it would be now
  World.prototype.catchUp = function (list, t0, t1) {
    var n = Math.min(144, Math.round((t1 - t0) / DT));
    if (!list.length || n < 1) return;
    var w = this.clone(), self = this;
    w.t = t1 - n * DT; w.pose(w.t); w.pose(w.t);
    var cp = list.map(function (b) {
      var q = {}; for (var k in b) q[k] = b[k];
      if (b.inNet) q.inNet = w.hoops[self.hoops.indexOf(b.inNet)] || null;
      w.balls.push(q); return q;
    });
    for (var i = 0; i < n; i++) { w.events.length = 0; w.step(); }
    list.forEach(function (b, j) {
      var q = cp[j];
      ['x', 'y', 'vx', 'vy', 'rot', 'spin', 'age', 'still', 'warp', 'touched', 'rimmed', 'boards', 'pads', 'sq', 'sqa', 'scored', 'magT', 'cap', 'capT', 'capCool', 'wet'].forEach(function (k) { if (q[k] !== undefined) b[k] = q[k]; });
      b.inNet = q.inNet ? self.hoops[w.hoops.indexOf(q.inNet)] || null : null;
    });
  };
  // fly one ball in a copy of the world; true if it goes in (and how)
  // atT: fly it from that later time (moving parts are where they will be then); the answer also says how close it came
  World.prototype.tryShot = function (owner, x, y, vx, vy, maxT, atT) {
    var w = this.clone();
    if (atT != null && atT > w.t) { w.t = atT; w.pose(atT); w.pose(atT); }
    var b = w.addBall(owner, x, y, vx, vy), t0 = w.t, end = w.t + (maxT || 4.5), near = 1e9;
    while (w.t < end && !b.dead) {
      w.events.length = 0; w.step();
      for (var i = 0; i < w.events.length; i++) if (w.events[i].type === 'score' && w.events[i].ball === b) return { hit: true, t: w.t - t0, ev: w.events[i], near: 0 };
      for (var j = 0; j < w.hoops.length; j++) { var h = w.hoops[j], dx = b.x - h.x, dy = b.y - h.y; if (h.flip ? dy > -10 : dy < 10) { var d = dx * dx + dy * dy * 1.6; if (d < near) near = d; } }
    }
    return { hit: false, near: Math.sqrt(near) };
  };

  // where a player's ball sits before a throw, and the speed for an angle and power (0..1)
  function holdPos(spot, side) { return { x: spot.x + side * 6, y: spot.y - HOLD_Y }; }
  function launch(level, ang, pow) {
    var vmin = level.vmin || 520, vmax = level.vmax || 1400, v = vmin + (vmax - vmin) * pow;
    return { vx: Math.cos(ang * D2R) * v, vy: -Math.sin(ang * D2R) * v };
  }

  var api = { W: W, H: H, DT: DT, G: G, BALL_R: BALL_R, RIM: RIM, BLOB_R: BLOB_R, HOLD_Y: HOLD_Y, RIM_R: RIM_R, MAT: MAT, World: World, motion: motion, apply: apply, holdPos: holdPos, launch: launch,
    gustF: gustF, blinkU: blinkU, cannonAng: cannonAng, flickCurve: flickCurve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BHP = api;
})(typeof window !== 'undefined' ? window : this);
