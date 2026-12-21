/* Boing Hoops art, part 5: the hoop. The net is a little cloth: makeNet(h) builds it, stepNet(n, h, dt, balls, ga) moves it
   (balls push it, a basket stretches it; ga = where down is on a rocking court), hoopBack draws what is behind the ball (the board, the far
   half of the rim, the far side of the net) and hoopFront what is in front. n.kick(power) stretches the net; n.rim / n.board make the rim or
   the board shake. hoopRigs draws what hoops hang on, ride on or fly by: ropes, rails, wheels, a parachute, the way they take.
   A hoop that leans (h.ang) keeps its net in its own frame (n.loc): there it stands level at (0, 0). */
(function (A) {
  'use strict';
  var TAU = A.TAU, ell = A.ell, circ = A.circ, rr = A.rr, rgba = A.rgba;
  var NR = 5, NC = 8;
  var RIMC = ['#ffb070', '#ff6a2b', '#c9441a'], GOLD = ['#fff6b8', '#ffcb2e', '#c98a08'], OL = '#2a1f45';

  // an upside-down hoop (flip) has its net standing up from the rim: everything below is mirrored by fs = -1
  function fsOf(h) { return h.flip ? -1 : 1; }
  function rest(h, r, i) {
    var R = h.rim || 56, k = r / (NR - 1), half = R - 2 - k * 20;
    return [h.x + (i / NC - 0.5) * 2 * half, h.y + fsOf(h) * (4 + r * 13.5)];
  }
  function leans(h) { return !!(h.ang || (h.d && (h.d.ang || h.d.swing))); }
  function level(h) { return { x: 0, y: 0, rim: h.rim, side: h.side, flip: h.flip, d: h.d, noMark: h.noMark, lock: h.lock }; }
  function makeNet(h) {
    var n = { pts: [], rim: 0, board: 0, flash: 0, hx: h.x, hy: h.y, loc: leans(h) ? level(h) : null, lid: h.lock ? 1 : 0, look: [0, 0] }, q0 = n.loc || h;
    for (var r = 0; r < NR; r++) for (var i = 0; i <= NC; i++) { var p = rest(q0, r, i); n.pts.push({ x: p[0], y: p[1], px: p[0], py: p[1] }); }
    n.kick = function (k) { var fs = fsOf(h); for (var j = NC + 1; j < n.pts.length; j++) { var q = n.pts[j], rr2 = Math.floor(j / (NC + 1)); q.py -= fs * k * (2 + rr2 * 2.2); q.px += (Math.random() - 0.5) * k * 2; } };
    return n;
  }
  function P(n, r, i) { return n.pts[r * (NC + 1) + i]; }
  function stepNet(n, h, dt, balls, ga) {
    if (!n || dt <= 0) return;
    var want = h.lock ? 1 : 0; n.lid += Math.max(-dt * 4.5, Math.min(dt * 6, want - n.lid)); // the lid swings open or shut
    if (h.d && h.d.chase && balls) watch(n, h, balls, dt);
    var gx = 0, gy = 1, drift = 0, ang = h.ang || 0;
    if (n.loc) { // into the hoop's own frame: the balls, and where down is
      var co = Math.cos(ang), si = Math.sin(ang), H0 = h;
      if (balls) balls = balls.map(function (b) { var dx = b.x - H0.x, dy = b.y - H0.y; return { dead: b.dead || Math.abs(dx) > 170 || Math.abs(dy) > 170, x: dx * co + dy * si, y: -dx * si + dy * co, vx: b.vx * co + b.vy * si, vy: -b.vx * si + b.vy * co, r: b.r }; });
      n.loc.rim = h.rim; n.loc.lock = h.lock; drift = ((h.vx || 0) * co + (h.vy || 0) * si) * 0.02; h = n.loc;
    }
    if (n.loc || ga) { var down = (ga || 0) + ang; gx = Math.sin(down); gy = Math.cos(down); }
    var steps = Math.max(1, Math.min(4, Math.round(dt / 0.008))), sdt = dt / steps, R = h.rim || 56, fs = fsOf(h);
    // the hoop may move: carry the whole net with it
    var mx = h.x - n.hx, my = h.y - n.hy;
    if (n.loc) n.hx = n.hy = 0;
    else if (mx || my) { n.pts.forEach(function (q) { q.x += mx; q.y += my; q.px += mx; q.py += my; }); n.hx = h.x; n.hy = h.y; }
    for (var s = 0; s < steps; s++) {
      var damp = Math.pow(0.06, sdt), g = 900 * sdt * sdt * fs;
      for (var r = 0; r < NR; r++) for (var i = 0; i <= NC; i++) {
        var q = P(n, r, i), rp = rest(h, r, i);
        if (r === 0) { q.x = q.px = rp[0]; q.y = q.py = rp[1]; continue; }
        var vx = (q.x - q.px) * damp, vy = (q.y - q.py) * damp;
        q.px = q.x; q.py = q.y;
        q.x += vx + g * gx * fs - drift * r * sdt * 60 * 0.06 + (rp[0] - q.x) * 0.06; q.y += vy + g * gy + (rp[1] - q.y) * 0.06;
      }
      // balls push the cords aside and drag them down
      if (balls) for (var b = 0; b < balls.length; b++) {
        var bl = balls[b]; if (bl.dead) continue;
        var rel = (bl.y - h.y) * fs;
        if (Math.abs(bl.x - h.x) > R + 40 || rel < -40 || rel > 110) continue;
        var br = (bl.r || 26) + 3;
        for (var j = NC + 1; j < n.pts.length; j++) {
          var p = n.pts[j], dx = p.x - bl.x, dy = p.y - bl.y, d2 = dx * dx + dy * dy;
          if (d2 > br * br) continue;
          var d = Math.sqrt(d2) || 1, push = (br - d) / d;
          p.x += dx * push * 0.9; p.y += fs > 0 ? Math.max(0, dy * push * 0.6) : Math.min(0, dy * push * 0.6);
          p.px -= (bl.vx || 0) * sdt * 0.25; p.py -= (bl.vy || 0) * sdt * 0.45;
        }
      }
      // keep the cords their length
      for (var it = 0; it < 3; it++) {
        for (var r2 = 0; r2 < NR; r2++) for (var i2 = 0; i2 <= NC; i2++) {
          if (r2 < NR - 1) link(P(n, r2, i2), P(n, r2 + 1, i2), 13.5, r2 === 0);
          if (i2 < NC && r2 > 0) { var a = rest(h, r2, i2), c2 = rest(h, r2, i2 + 1); link(P(n, r2, i2), P(n, r2, i2 + 1), c2[0] - a[0], false); }
        }
      }
    }
    n.rim *= Math.pow(0.002, dt); n.board *= Math.pow(0.004, dt); n.flash = Math.max(0, n.flash - dt * 2.2);
  }
  function link(a, b, L, pinA) {
    var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, diff = (d - L) / d;
    if (d < L * 1.02 && d > L * 0.6) return; // cords go slack, they do not push
    if (pinA) { b.x -= dx * diff; b.y -= dy * diff; return; }
    a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5;
  }
  // a shy hoop watches the nearest ball: n.look is where its eyes point, n.fear how close the ball is (0..1)
  function watch(n, h, balls, dt) {
    var best = null, bd = 520;
    balls.forEach(function (b) { if (b.dead || b.scored) return; var d = Math.hypot(b.x - h.x, b.y - h.y); if (d < bd) { bd = d; best = b; } });
    var tx = best ? (best.x - h.x) / (bd || 1) : 0, ty = best ? (best.y - h.y) / (bd || 1) : 0.1, k = Math.min(1, dt * 9);
    n.look[0] += (tx - n.look[0]) * k; n.look[1] += (ty - n.look[1]) * k; n.fear = (n.fear || 0) + ((best ? 1 - bd / 520 : 0) - (n.fear || 0)) * k;
  }
  function netPath(c, n, h) {
    c.beginPath();
    for (var r = 0; r < NR - 1; r++) for (var i = 0; i < NC; i++) {
      var a = P(n, r, i), b = P(n, r, i + 1), d = P(n, r + 1, i), e = P(n, r + 1, i + 1);
      c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.moveTo(b.x, b.y); c.lineTo(d.x, d.y);
    }
    for (var k = 0; k < NC; k++) { var u = P(n, NR - 1, k), v = P(n, NR - 1, k + 1); c.moveTo(u.x, u.y); c.quadraticCurveTo((u.x + v.x) / 2, (u.y + v.y) / 2 + 5 * fsOf(h), v.x, v.y); }
  }
  // a plain net drawn without a cloth (title pictures)
  function staticNet(h, bulge) { var n = makeNet(h), q0 = n.loc || h; if (bulge) n.pts.forEach(function (q, j) { var r = Math.floor(j / (NC + 1)); q.y += r * r * bulge * 1.6; q.x += (q.x - q0.x) * r * 0.06 * bulge; }); return n; }

  // the colours of a rim: plain, golden (it counts double), or its owner's (a court where each player has a hoop)
  function rimCols(h) {
    var d = h.d || {};
    if (d.pts > 1) return GOLD;
    if (d.for != null) { var C = A.char((A.own || [])[d.for] || (d.for ? 'berry' : 'mochi')); return [C.c3, C.c, C.c2]; }
    return RIMC;
  }
  // draw f(hoop) where the hoop is, turned the way it leans
  function inFrame(c, h, n, f) {
    if (!h.ang && !(n && n.loc)) { f(h); return; }
    var L = (n && n.loc) || level(h); L.noMark = h.noMark;
    c.save(); c.translate(h.x, h.y); c.rotate(h.ang || 0); f(L); c.restore();
  }
  function u01(x) { return x - Math.floor(x); }
  // a hoop on a parachute fades in at the top of its fall
  function fadeOf(h, t) { var m = h.d && h.d.look === 'chute' && h.d.move; return m ? Math.min(1, u01(t / m.T + (m.ph || 0)) * m.T / 0.35) : 1; }

  function boardDraw(c, h, n, T, t) {
    var s = h.side, R = h.rim || 56, bx = h.x + s * (R + 14), sh = n ? Math.sin(t * 50) * n.board * 3 : 0;
    var ol = T ? T.ol : OL, own = h.d && h.d.for != null ? rimCols(h)[1] : '#ff4d36';
    c.save(); c.translate(sh * s, 0);
    // bracket arms from the board to the rim
    c.lineCap = 'round';
    c.strokeStyle = ol; c.lineWidth = 7.5; c.beginPath(); c.moveTo(bx - s * 6, h.y - 3); c.lineTo(h.x + s * (R + 2), h.y - 1); c.moveTo(bx - s * 6, h.y - 28); c.lineTo(h.x + s * (R - 4), h.y - 2); c.stroke();
    c.strokeStyle = '#d6d3ea'; c.lineWidth = 3.4; c.stroke();
    c.fillStyle = T && T.dark ? 'rgba(0,0,0,.3)' : rgba(ol, 0.16); rr(c, bx - 8 + 4, h.y - 118 + 6, 16, 128, 7); c.fill();
    rr(c, bx - 9, h.y - 120, 18, 132, 7);
    var g = c.createLinearGradient(bx - 9, 0, bx + 9, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#eaf6ff'); g.addColorStop(1, '#bcd2ea'); c.fillStyle = g; c.fill();
    c.lineWidth = 3.4; c.strokeStyle = ol; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, bx - 5, h.y - 112, 3, 70, 1.5); c.fill();
    rr(c, bx - 3, h.y - 74, 6, 46, 2); c.strokeStyle = own; c.lineWidth = 2.6; c.stroke();
    // a bolt
    c.fillStyle = '#9a98b8'; circ(c, bx, h.y - 100, 2.2); c.fill(); circ(c, bx, h.y + 2, 2.2); c.fill();
    c.restore();
  }
  function rimArc(c, h, a0, a1, t, n) {
    var R = h.rim || 56, jig = n ? Math.sin(t * 64) * n.rim * 2.4 : 0;
    c.beginPath(); c.ellipse(h.x, h.y + jig, R + 2, 8, 0, a0, a1);
  }
  function hoopBack(c, h0, n, t, theme) {
    var T = A.THEMES[theme] || null, C = rimCols(h0), fade = fadeOf(h0, t);
    c.save(); if (fade < 1) c.globalAlpha *= fade;
    inFrame(c, h0, n, function (h) {
      if (h.side) boardDraw(c, h, n, T, t);
      if (C === GOLD) { c.save(); c.globalCompositeOperation = 'lighter'; var gg = c.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.rim + 44); gg.addColorStop(0, 'rgba(255,214,80,.42)'); gg.addColorStop(1, 'rgba(255,190,40,0)'); c.fillStyle = gg; circ(c, h.x, h.y, h.rim + 44); c.fill(); c.restore(); }
      if (n) { // the far side of the net, faint
        netPath(c, n, h); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.stroke();
      }
      rimArc(c, h, Math.PI, TAU, t, n); c.lineCap = 'round'; c.strokeStyle = OL; c.lineWidth = 10.5; c.stroke();
      c.strokeStyle = C[2]; c.lineWidth = 5.5; c.stroke();
    });
    c.restore();
  }
  function hoopFront(c, h0, n, t, theme, opts) {
    var C = rimCols(h0), fade = fadeOf(h0, t), d = h0.d || {}, own = d.for != null || C === GOLD;
    n = n || staticNet(h0, 0);
    c.save(); if (fade < 1) c.globalAlpha *= fade;
    inFrame(c, h0, n, function (h) {
      var R = h.rim || 56, jig = Math.sin(t * 64) * n.rim * 2.4;
      netPath(c, n, h); c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = 'rgba(40,30,70,.55)'; c.lineWidth = 4.6; c.stroke();
      c.strokeStyle = own ? C[0] : '#ffffff'; c.lineWidth = 2.3; c.stroke();
      // little hooks where the net hangs from the rim
      c.fillStyle = '#ffffff';
      for (var i = 1; i < NC; i++) { var q = P(n, 0, i); ell(c, q.x, q.y + jig + 1, 2.2, 3.4); c.fill(); }
      rimArc(c, h, 0, Math.PI, t, n); c.strokeStyle = OL; c.lineWidth = 11.5; c.stroke();
      var g = c.createLinearGradient(0, h.y - 8, 0, h.y + 9); g.addColorStop(0, C[0]); g.addColorStop(0.5, C[1]); g.addColorStop(1, C[2]);
      c.strokeStyle = g; c.lineWidth = 6.5; c.stroke();
      c.beginPath(); c.ellipse(h.x, h.y + jig, R + 2, 8, 0, 0.45, Math.PI - 0.45); c.strokeStyle = 'rgba(255,244,220,.95)'; c.lineWidth = 1.8; c.stroke();
      [-1, 1].forEach(function (s) { circ(c, h.x + s * (R + 1), h.y + jig, 5.6); var gg = c.createRadialGradient(h.x + s * R - 1.5, h.y - 2 + jig, 0.5, h.x + s * R, h.y + jig, 6); gg.addColorStop(0, C[0]); gg.addColorStop(1, C[2]); c.fillStyle = gg; c.fill(); c.lineWidth = 2.8; c.strokeStyle = OL; c.stroke(); });
      if (n.flash > 0) { // a flash of light on the rim after a basket
        c.save(); c.globalCompositeOperation = 'lighter';
        c.beginPath(); c.ellipse(h.x, h.y, R + 2, 8, 0, 0, TAU); c.strokeStyle = 'rgba(255,240,170,' + (n.flash * 0.9).toFixed(2) + ')'; c.lineWidth = 10 + n.flash * 10; c.stroke();
        c.restore();
      }
      if (d.chase) shyFace(c, h, n, t, jig);
      if (n.lid > 0.01) lid(c, h, n.lid, d);
    });
    var free = !h0.side && !h0.noMark && !(opts && opts.noMark);
    if (d.turn) turnClock(c, h0, t);
    else if (free && !(d.lock && n.lid > 0.3) && d.look !== 'chute' && !d.chase) inFrame(c, h0, n, function (h) { mark(c, h, t, C, d); });
    c.restore();
  }
  // the white arrow over the open side of a hoop (in its owner's colour on courts where everybody has a hoop; ×2 over a golden one)
  function mark(c, h, t, C, d) {
    var bob = Math.sin(t * 4) * 3, my = h.y - 40 + bob;
    if (C === GOLD) { // a coin
      my -= 8; circ(c, h.x, my, 21); var cg = c.createRadialGradient(h.x - 7, my - 8, 2, h.x, my, 22); cg.addColorStop(0, '#fff8c8'); cg.addColorStop(0.55, '#ffd23f'); cg.addColorStop(1, '#e09a12'); c.fillStyle = cg; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
      circ(c, h.x, my, 16); c.lineWidth = 1.6; c.strokeStyle = 'rgba(150,90,0,.5)'; c.stroke();
      c.font = '700 21px Fredoka, "BHRound", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 4.5; c.strokeStyle = '#7a4300'; c.strokeText('×2', h.x, my + 1); c.fillStyle = '#ffffff'; c.fillText('×2', h.x, my + 1);
      return;
    }
    if (h.flip) { c.save(); c.translate(0, h.y * 2); c.scale(1, -1); } // the arrow sits below an upside-down hoop and points up
    c.save(); c.globalCompositeOperation = 'lighter'; var mg = c.createRadialGradient(h.x, my, 1, h.x, my, 22); mg.addColorStop(0, 'rgba(255,255,255,.45)'); mg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = mg; circ(c, h.x, my, 22); c.fill(); c.restore();
    c.beginPath(); c.moveTo(h.x - 10, my - 5); c.quadraticCurveTo(h.x, my - 8, h.x + 10, my - 5); c.lineTo(h.x + 1.5, my + 6); c.quadraticCurveTo(h.x, my + 7.5, h.x - 1.5, my + 6); c.closePath();
    c.fillStyle = d.for != null ? C[1] : '#ffffff'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = OL; c.stroke();
    if (h.flip) c.restore();
  }
  // a shy hoop: two eyes and red cheeks on the front of the rim
  function shyFace(c, h, n, t, jig) {
    var y = h.y + 9 + jig, f = n.fear || 0, k, lookX = n.look[0], lookY = n.look[1];
    c.fillStyle = 'rgba(255,90,110,' + (0.45 + f * 0.4).toFixed(2) + ')'; [-1, 1].forEach(function (s) { ell(c, h.x + s * 36, y + 9, 7, 4.4); c.fill(); });
    [-1, 1].forEach(function (s) {
      var blink = (t * 0.37 + 0.2) % 1 > 0.965 ? 0.15 : 1;
      ell(c, h.x + s * 17, y, 9.5 + f * 1.5, (10.5 + f * 1.5) * blink); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = OL; c.stroke();
      if (blink === 1) { circ(c, h.x + s * 17 + lookX * 4, y + lookY * 4, 5); c.fillStyle = OL; c.fill(); circ(c, h.x + s * 17 + lookX * 4 - 1.6, y + lookY * 4 - 2, 1.7); c.fillStyle = '#ffffff'; c.fill(); }
    });
    c.beginPath(); c.arc(h.x, y + 13, 4 + f * 2, 0, f > 0.35 ? TAU : Math.PI); c.lineWidth = 2.6; c.strokeStyle = OL; c.lineCap = 'round'; if (f > 0.35) { c.fillStyle = '#c2405a'; c.fill(); } c.stroke();
    if (f > 0.4) for (k = 0; k < 2; k++) { var u = (t * 1.6 + k * 0.5) % 1; c.globalAlpha *= 1; c.fillStyle = 'rgba(150,225,255,' + (1 - u).toFixed(2) + ')'; ell(c, h.x - lookX * (44 + u * 26), y - 16 - u * 16, 3.4, 5, 0.5); c.fill(); } // drops of sweat
  }
  // the lid of a shut hoop, k: 1 shut .. 0 open (it swings up round its right end)
  function lid(c, h, k, d) {
    var R = h.rim || 56, fs = fsOf(h);
    c.save(); c.translate(h.x + R + 4, h.y - 3 * fs); if (h.flip) c.scale(1, -1); c.rotate((1 - k) * 1.95); c.globalAlpha *= Math.min(1, k * 3);
    var w = R * 2 + 10, lock = d.lock, g = c.createLinearGradient(0, -20, 0, 12);
    if (lock) { g.addColorStop(0, '#d8d6ee'); g.addColorStop(0.5, '#9a96c4'); g.addColorStop(1, '#5e5a8e'); } else { g.addColorStop(0, '#ff9a8a'); g.addColorStop(0.55, '#f0564e'); g.addColorStop(1, '#a92a35'); }
    c.beginPath(); c.moveTo(0, 8); c.lineTo(-w, 8); c.quadraticCurveTo(-w - 4, -2, -w + 8, -5); c.quadraticCurveTo(-w / 2, -26, -8, -5); c.quadraticCurveTo(4, -2, 0, 8); c.closePath();
    c.fillStyle = g; c.fill(); c.lineWidth = 3.4; c.strokeStyle = OL; c.lineJoin = 'round'; c.stroke();
    c.beginPath(); c.moveTo(-w + 14, -4); c.quadraticCurveTo(-w / 2, -20, -16, -4); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke();
    c.fillStyle = 'rgba(20,12,46,.35)'; for (var i = 0; i < 5; i++) { circ(c, -w * (0.12 + i * 0.19), 3, 1.9); c.fill(); }
    if (lock) { // a padlock hangs on it
      var x = -w / 2, y = 4; c.beginPath(); c.arc(x, y - 7, 8.5, Math.PI, TAU); c.lineTo(x + 8.5, y); c.moveTo(x - 8.5, y - 7); c.lineTo(x - 8.5, y); c.strokeStyle = OL; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#eceaff'; c.lineWidth = 3.4; c.stroke();
      rr(c, x - 14, y - 2, 28, 22, 6); var pg = c.createLinearGradient(0, y, 0, y + 20); pg.addColorStop(0, '#ffe27a'); pg.addColorStop(1, '#eda01c'); c.fillStyle = pg; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
      c.fillStyle = OL; circ(c, x, y + 7, 3.2); c.fill(); rr(c, x - 1.5, y + 7, 3, 8, 1.2); c.fill();
    } else { rr(c, -w / 2 - 17, -10, 34, 7, 3.5); c.fillStyle = '#ffffff'; c.fill(); }
    c.restore();
  }
  // a hoop that opens and shuts by the clock: how long it stays the way it is
  function turnClock(c, h, t) {
    var tn = h.d.turn, on = tn.on == null ? 0.5 : tn.on, u = u01(t / tn.T + (tn.ph || 0)), open = u < on, left = open ? (on - u) / on : (1 - u) / (1 - on), y = h.y - 48;
    circ(c, h.x, y, 17); c.fillStyle = 'rgba(20,12,46,.72)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.5)'; c.stroke();
    c.beginPath(); c.arc(h.x, y, 11, -Math.PI / 2, -Math.PI / 2 + TAU * left); c.strokeStyle = open ? '#6ff0ad' : '#ff7a6b'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke();
  }

  // what a hoop rides on or where it goes next, drawn behind everything on the court:
  // a ferris wheel (move with loop), the ghost of the next spot and the time left (hops), the size it breathes to (pulse)
  function hoopRig(c, h, t, theme, all) {
    var d = h.d || {}, T = A.THEMES[theme] || A.THEMES.court, R = h.rim || 56;
    if (d.move && d.move.loop) {
      var mates = (all || [h]).filter(function (q) { var m = q.d && q.d.move; return m && m.loop && q.d.x === d.x && q.d.y === d.y; });
      if (mates[0] === h) wheel(c, d, t, T, mates.length); // hoops that share a wheel: drawn once
      // the hoop's seat on the wheel
      c.save(); rr(c, h.x - R - 10, h.y - 9, (R + 10) * 2, 10, 5); c.fillStyle = '#ffd6e6'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = T.ol; c.stroke(); c.restore();
    }
    if (d.move && d.move.eight) { // the way it flies, in dots
      var m = d.move; c.save(); c.fillStyle = T.dark ? 'rgba(255,255,255,.42)' : rgba(T.ol, 0.28);
      for (var e = 0; e < 48; e++) { var ea = TAU * (e / 48), q = 1 - u01(t / m.T + (m.ph || 0) - e / 48); circ(c, d.x + m.dx * Math.sin(ea), d.y + m.dy * Math.sin(2 * ea), 2.6 + (q < 0.16 ? (0.16 - q) * 16 : 0)); c.fill(); }
      c.restore();
    }
    if (d.swing) rope(c, h, d, T);
    if (d.push) rail(c, h, d, T);
    if (d.chase) { // how far it can run
      c.save(); c.setLineDash([2, 12]); c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = T.dark ? 'rgba(255,255,255,.4)' : rgba(T.ol, 0.28); c.beginPath(); c.moveTo(d.x - (d.chase.dx || 0) - R, h.y + 2); c.lineTo(d.x + (d.chase.dx || 0) + R, h.y + 2); c.stroke(); c.restore();
    }
    if (d.look === 'chute') chute(c, h, t, T);
    if (d.hops && d.hopT) {
      var n = d.hops.length, f = t / d.hopT + (d.ph || 0), k2 = Math.floor(f), u = f - k2, nx = d.hops[(((k2 + 1) % n) + n) % n];
      var left = (1 - u) * d.hopT, a3 = 0.25 + 0.55 * u, gx = nx[0], gy = nx[1];
      c.save(); c.globalAlpha = a3; c.lineCap = 'round'; c.lineJoin = 'round';
      // a ghost of the hoop where it will appear next: rim and net in dashes, with a dark edge so it shows on a pale court
      c.beginPath(); c.ellipse(gx, gy, R + 2, 9, 0, 0, TAU);
      c.moveTo(gx - R * 0.92, gy + 4); c.lineTo(gx - R * 0.58, gy + 58); c.lineTo(gx + R * 0.58, gy + 58); c.lineTo(gx + R * 0.92, gy + 4);
      c.lineWidth = 7; c.strokeStyle = T.dark ? 'rgba(0,0,0,.4)' : 'rgba(40,28,90,.3)'; c.stroke();
      c.setLineDash([8, 7]); c.lineDashOffset = -t * 30; c.lineWidth = 4; c.strokeStyle = '#ffb46b'; c.stroke(); c.setLineDash([]);
      c.globalAlpha = 1;
      // a ring that runs out before the jump
      c.beginPath(); c.arc(gx, gy - 46, 16, 0, TAU); c.fillStyle = 'rgba(20,12,46,.7)'; c.fill();
      c.beginPath(); c.arc(gx, gy - 46, 11, -Math.PI / 2, -Math.PI / 2 + TAU * (left / d.hopT)); c.strokeStyle = left < 0.5 ? '#ffe14d' : '#ffffff'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
      c.restore();
    }
    if (d.pulse) {
      var big = (h.rim0 || R) * (1 + d.pulse.amp);
      c.save(); c.setLineDash([4, 8]); c.lineDashOffset = t * 20; c.lineWidth = 2.4; c.strokeStyle = 'rgba(255,255,255,.55)';
      c.beginPath(); c.ellipse(h.x, h.y, big + 2, 9, 0, 0, TAU); c.stroke(); c.restore();
    }
  }
  function wheel(c, d, t, T, hoops) {
    var cx = d.x, cy = d.y, rx = d.move.dx || 0, ry = d.move.dy || 0, ph = 2 * Math.PI * (t / d.move.T + (d.move.ph || 0)), arms = hoops === 3 ? 6 : 8;
    c.save(); c.globalAlpha = 0.75; c.lineCap = 'round'; c.lineJoin = 'round';
    // legs to the ground
    c.strokeStyle = T.ol; c.lineWidth = 9; c.beginPath(); c.moveTo(cx - rx * 0.75, 720); c.lineTo(cx, cy); c.lineTo(cx + rx * 0.75, 720); c.stroke();
    c.strokeStyle = '#e9e4ff'; c.lineWidth = 4.5; c.stroke();
    // the wheel: a double rim, spokes that turn with the hoop, little lights
    for (var k = 0; k < arms; k++) { var a = ph + k * TAU / arms; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); c.strokeStyle = T.ol; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#ffd6e6'; c.lineWidth = 2.2; c.stroke(); }
    [1, 0.9].forEach(function (f, j) { c.beginPath(); c.ellipse(cx, cy, rx * f, ry * f, 0, 0, TAU); c.strokeStyle = T.ol; c.lineWidth = j ? 5 : 8; c.stroke(); c.strokeStyle = j ? '#ffb3cf' : '#ff7aa8'; c.lineWidth = j ? 2.2 : 4.4; c.stroke(); });
    for (var q = 0; q < 16; q++) { var a2 = ph + q * Math.PI / 8; circ(c, cx + Math.cos(a2) * rx, cy + Math.sin(a2) * ry, 3.2); c.fillStyle = (Math.floor(t * 4) + q) % 2 ? '#fff6b0' : '#ffffff'; c.fill(); }
    circ(c, cx, cy, 13); var hg = c.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, 13); hg.addColorStop(0, '#fff2a8'); hg.addColorStop(1, '#f2a21c'); c.fillStyle = hg; c.fill(); c.lineWidth = 3; c.strokeStyle = T.ol; c.stroke();
    c.restore();
  }
  // two ropes from a hook to the ends of the rim
  function rope(c, h, d, T) {
    var px = d.swing.px, py = d.swing.py, R = h.rim || 56, ca = Math.cos(h.ang || 0), sa = Math.sin(h.ang || 0), dark = T.dark ? '#0c0a26' : T.ol;
    c.save(); c.lineCap = 'round';
    c.beginPath(); c.moveTo(px, -80); c.lineTo(px, py - 12); c.strokeStyle = dark; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#c9c6e2'; c.lineWidth = 4; c.stroke();
    [-1, 1].forEach(function (s) {
      var x = h.x + s * R * ca, y = h.y + s * R * sa;
      c.beginPath(); c.moveTo(px + s * 4, py); c.lineTo(x, y - 4); c.strokeStyle = dark; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#e9c48c'; c.lineWidth = 3.6; c.stroke();
      c.save(); c.setLineDash([3, 8]); c.strokeStyle = 'rgba(120,70,20,.55)'; c.lineWidth = 3.4; c.stroke(); c.restore();
    });
    circ(c, px, py - 4, 11); c.fillStyle = '#ffcf3a'; c.fill(); c.lineWidth = 3.2; c.strokeStyle = dark; c.stroke(); circ(c, px, py - 4, 4); c.fillStyle = dark; c.fill();
    c.restore();
  }
  // the rail a hoop slides on when it is knocked
  function rail(c, h, d, T) {
    var reach = (d.push.dx || 0) + (d.move ? d.move.dx || 0 : 0), R = h.rim || 56, x0 = d.x - reach - R - 8, x1 = d.x + reach + R + 8, y = h.y + 1;
    c.save(); c.lineCap = 'round'; c.globalAlpha = 0.8;
    c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.strokeStyle = T.ol; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#cfd2ea'; c.lineWidth = 4.4; c.stroke();
    c.setLineDash([2, 26]); c.strokeStyle = T.ol; c.lineWidth = 3; c.stroke(); c.setLineDash([]);
    [x0, x1].forEach(function (x) { rr(c, x - 8, y - 15, 16, 30, 6); c.fillStyle = '#ffcf3a'; c.fill(); c.lineWidth = 3.2; c.strokeStyle = T.ol; c.stroke(); });
    c.globalAlpha = 1;
    [-1, 1].forEach(function (s) { circ(c, h.x + s * (R + 12), y, 9); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 3; c.strokeStyle = T.ol; c.stroke(); circ(c, h.x + s * (R + 12), y, 3); c.fillStyle = T.ol; c.fill(); });
    c.restore();
  }
  // a parachute over the hoop
  function chute(c, h, t, T) {
    var R = h.rim || 56, sway = Math.sin(t * 2.1) * 0.05, w = 104, top = -196, y0 = -122;
    c.save(); c.globalAlpha *= fadeOf(h, t); c.translate(h.x, h.y); c.rotate(sway); c.lineCap = 'round'; c.lineJoin = 'round';
    for (var k = 0; k <= 4; k++) { var sx = -w + k * w / 2; c.beginPath(); c.moveTo(sx * 0.96, y0); c.lineTo(sx < 0 ? -R : sx > 0 ? R : 0, sx ? -4 : -6); if (!sx) continue; c.strokeStyle = 'rgba(40,28,70,.55)'; c.lineWidth = 2.6; c.stroke(); }
    // five gores, two colours
    var cols = ['#ff7a6b', '#fff4e2', '#ff7a6b', '#fff4e2'];
    c.beginPath(); c.moveTo(-w, y0); c.bezierCurveTo(-w * 0.95, top + 6, w * 0.95, top + 6, w, y0); for (k = 3; k >= 0; k--) c.quadraticCurveTo(-w + (k + 0.5) * w / 2, y0 - 16, -w + k * w / 2, y0); c.closePath();
    c.save(); c.clip();
    for (k = 0; k < 4; k++) { var x0 = -w + k * w / 2, x1 = x0 + w / 2; c.beginPath(); c.moveTo(0, top - 4); c.quadraticCurveTo(x0 * 1.02, top + 18, x0, y0 + 4); c.lineTo(x1, y0 + 4); c.quadraticCurveTo(x1 * 1.02, top + 18, 0, top - 4); c.closePath(); c.fillStyle = cols[k]; c.fill(); }
    var g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(90,20,60,.28)'); c.fillStyle = g; c.fillRect(-w, top - 10, w * 2, 100);
    c.restore();
    c.lineWidth = 3.4; c.strokeStyle = T.ol; c.stroke();
    c.beginPath(); c.moveTo(-w * 0.62, top + 34); c.quadraticCurveTo(-w * 0.3, top + 13, 0, top + 11); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
    c.restore();
  }
  // all the hoops' rigs. (ox, oy): how far an event has moved the hoops away from their places
  function hoopRigs(c, hoops, t, theme, ox, oy) {
    c.save(); if (ox || oy) c.translate(ox || 0, oy || 0);
    hoops.forEach(function (h) {
      if (!(ox || oy)) { hoopRig(c, h, t, theme, hoops); return; }
      var x = h.x, y = h.y; h.x -= ox || 0; h.y -= oy || 0; hoopRig(c, h, t, theme, hoops); h.x = x; h.y = y;
    });
    c.restore();
  }

  A.makeNet = makeNet; A.stepNet = stepNet; A.staticNet = staticNet; A.hoopBack = hoopBack; A.hoopFront = hoopFront; A.hoopRig = hoopRig; A.hoopRigs = hoopRigs;
})(window.BHA);
