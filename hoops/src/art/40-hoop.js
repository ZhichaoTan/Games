/* Boing Hoops art, part 5: the hoop. The net is a little cloth: makeNet(h) builds it, stepNet(n, h, dt, balls) moves it
   (balls push it, a basket stretches it), hoopBack draws what is behind the ball (the board, the far half of the rim, the far side
   of the net) and hoopFront what is in front. n.kick(power) stretches the net; n.rim / n.board make the rim or the board shake. */
(function (A) {
  'use strict';
  var TAU = A.TAU, ell = A.ell, circ = A.circ, rr = A.rr, rgba = A.rgba;
  var NR = 5, NC = 8;
  var RIMC = ['#ffb070', '#ff6a2b', '#c9441a'], OL = '#2a1f45';

  // an upside-down hoop (flip) has its net standing up from the rim: everything below is mirrored by fs = -1
  function fsOf(h) { return h.flip ? -1 : 1; }
  function rest(h, r, i) {
    var R = h.rim || 56, k = r / (NR - 1), half = R - 2 - k * 20;
    return [h.x + (i / NC - 0.5) * 2 * half, h.y + fsOf(h) * (4 + r * 13.5)];
  }
  function makeNet(h) {
    var n = { pts: [], rim: 0, board: 0, flash: 0, hx: h.x, hy: h.y };
    for (var r = 0; r < NR; r++) for (var i = 0; i <= NC; i++) { var p = rest(h, r, i); n.pts.push({ x: p[0], y: p[1], px: p[0], py: p[1] }); }
    n.kick = function (k) { var fs = fsOf(h); for (var j = NC + 1; j < n.pts.length; j++) { var q = n.pts[j], rr2 = Math.floor(j / (NC + 1)); q.py -= fs * k * (2 + rr2 * 2.2); q.px += (Math.random() - 0.5) * k * 2; } };
    return n;
  }
  function P(n, r, i) { return n.pts[r * (NC + 1) + i]; }
  function stepNet(n, h, dt, balls) {
    if (!n || dt <= 0) return;
    var steps = Math.max(1, Math.min(4, Math.round(dt / 0.008))), sdt = dt / steps, R = h.rim || 56, fs = fsOf(h);
    // the hoop may move: carry the whole net with it
    var mx = h.x - n.hx, my = h.y - n.hy;
    if (mx || my) { n.pts.forEach(function (q) { q.x += mx; q.y += my; q.px += mx; q.py += my; }); n.hx = h.x; n.hy = h.y; }
    for (var s = 0; s < steps; s++) {
      var damp = Math.pow(0.06, sdt), g = 900 * sdt * sdt * fs;
      for (var r = 0; r < NR; r++) for (var i = 0; i <= NC; i++) {
        var q = P(n, r, i), rp = rest(h, r, i);
        if (r === 0) { q.x = q.px = rp[0]; q.y = q.py = rp[1]; continue; }
        var vx = (q.x - q.px) * damp, vy = (q.y - q.py) * damp;
        q.px = q.x; q.py = q.y;
        q.x += vx + (rp[0] - q.x) * 0.06; q.y += vy + g + (rp[1] - q.y) * 0.06;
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
  function netPath(c, n, h) {
    c.beginPath();
    for (var r = 0; r < NR - 1; r++) for (var i = 0; i < NC; i++) {
      var a = P(n, r, i), b = P(n, r, i + 1), d = P(n, r + 1, i), e = P(n, r + 1, i + 1);
      c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.moveTo(b.x, b.y); c.lineTo(d.x, d.y);
    }
    for (var k = 0; k < NC; k++) { var u = P(n, NR - 1, k), v = P(n, NR - 1, k + 1); c.moveTo(u.x, u.y); c.quadraticCurveTo((u.x + v.x) / 2, (u.y + v.y) / 2 + 5 * fsOf(h), v.x, v.y); }
  }
  // a plain net drawn without a cloth (title pictures)
  function staticNet(h, bulge) { var n = makeNet(h); if (bulge) n.pts.forEach(function (q, j) { var r = Math.floor(j / (NC + 1)); q.y += r * r * bulge * 1.6; q.x += (q.x - h.x) * r * 0.06 * bulge; }); return n; }

  function boardDraw(c, h, n, T, t) {
    var s = h.side, R = h.rim || 56, bx = h.x + s * (R + 14), sh = n ? Math.sin(t * 50) * n.board * 3 : 0;
    var ol = T ? T.ol : OL;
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
    rr(c, bx - 3, h.y - 74, 6, 46, 2); c.strokeStyle = '#ff4d36'; c.lineWidth = 2.6; c.stroke();
    // a bolt
    c.fillStyle = '#9a98b8'; circ(c, bx, h.y - 100, 2.2); c.fill(); circ(c, bx, h.y + 2, 2.2); c.fill();
    c.restore();
  }
  function rimArc(c, h, a0, a1, t, n) {
    var R = h.rim || 56, jig = n ? Math.sin(t * 64) * n.rim * 2.4 : 0;
    c.beginPath(); c.ellipse(h.x, h.y + jig, R + 2, 8, 0, a0, a1);
  }
  function hoopBack(c, h, n, t, theme) {
    var T = A.THEMES[theme] || null;
    if (h.side) boardDraw(c, h, n, T, t);
    if (n) { // the far side of the net, faint
      netPath(c, n, h); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.stroke();
    }
    rimArc(c, h, Math.PI, TAU, t, n); c.lineCap = 'round'; c.strokeStyle = OL; c.lineWidth = 10.5; c.stroke();
    c.strokeStyle = RIMC[2]; c.lineWidth = 5.5; c.stroke();
  }
  function hoopFront(c, h, n, t, theme, opts) {
    var R = h.rim || 56, jig = n ? Math.sin(t * 64) * n.rim * 2.4 : 0;
    n = n || staticNet(h, 0);
    netPath(c, n, h); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(40,30,70,.55)'; c.lineWidth = 4.6; c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.3; c.stroke();
    // little hooks where the net hangs from the rim
    c.fillStyle = '#ffffff';
    for (var i = 1; i < NC; i++) { var q = P(n, 0, i); ell(c, q.x, q.y + jig + 1, 2.2, 3.4); c.fill(); }
    rimArc(c, h, 0, Math.PI, t, n); c.strokeStyle = OL; c.lineWidth = 11.5; c.stroke();
    var g = c.createLinearGradient(0, h.y - 8, 0, h.y + 9); g.addColorStop(0, RIMC[0]); g.addColorStop(0.5, RIMC[1]); g.addColorStop(1, RIMC[2]);
    c.strokeStyle = g; c.lineWidth = 6.5; c.stroke();
    c.beginPath(); c.ellipse(h.x, h.y + jig, R + 2, 8, 0, 0.45, Math.PI - 0.45); c.strokeStyle = 'rgba(255,236,200,.95)'; c.lineWidth = 1.8; c.stroke();
    [-1, 1].forEach(function (s) { circ(c, h.x + s * (R + 1), h.y + jig, 5.6); var gg = c.createRadialGradient(h.x + s * R - 1.5, h.y - 2 + jig, 0.5, h.x + s * R, h.y + jig, 6); gg.addColorStop(0, RIMC[0]); gg.addColorStop(1, RIMC[2]); c.fillStyle = gg; c.fill(); c.lineWidth = 2.8; c.strokeStyle = OL; c.stroke(); });
    if (n.flash > 0) { // a flash of light on the rim after a basket
      c.save(); c.globalCompositeOperation = 'lighter';
      c.beginPath(); c.ellipse(h.x, h.y, R + 2, 8, 0, 0, TAU); c.strokeStyle = 'rgba(255,240,170,' + (n.flash * 0.9).toFixed(2) + ')'; c.lineWidth = 10 + n.flash * 10; c.stroke();
      c.restore();
    }
    if (!h.side && !h.noMark && !(opts && opts.noMark)) {
      var bob = Math.sin(t * 4) * 3, my = h.y - 40 + bob;
      if (h.flip) { c.save(); c.translate(0, h.y * 2); c.scale(1, -1); } // the arrow sits below an upside-down hoop and points up
      c.save(); c.globalCompositeOperation = 'lighter'; var mg = c.createRadialGradient(h.x, my, 1, h.x, my, 22); mg.addColorStop(0, 'rgba(255,255,255,.45)'); mg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = mg; circ(c, h.x, my, 22); c.fill(); c.restore();
      c.beginPath(); c.moveTo(h.x - 10, my - 5); c.quadraticCurveTo(h.x, my - 8, h.x + 10, my - 5); c.lineTo(h.x + 1.5, my + 6); c.quadraticCurveTo(h.x, my + 7.5, h.x - 1.5, my + 6); c.closePath();
      c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = OL; c.stroke();
      if (h.flip) c.restore();
    }
  }

  // what a hoop rides on or where it goes next, drawn behind everything on the court:
  // a ferris wheel (move with loop), the ghost of the next spot and the time left (hops), the size it breathes to (pulse)
  function hoopRig(c, h, t, theme) {
    var d = h.d || {}, T = A.THEMES[theme] || A.THEMES.court, R = h.rim || 56;
    if (d.move && d.move.loop) {
      var cx = d.x, cy = d.y, rx = d.move.dx || 0, ry = d.move.dy || 0, ph = 2 * Math.PI * (t / d.move.T + (d.move.ph || 0));
      c.save(); c.globalAlpha = 0.75; c.lineCap = 'round'; c.lineJoin = 'round';
      // legs to the ground
      c.strokeStyle = T.ol; c.lineWidth = 9; c.beginPath(); c.moveTo(cx - rx * 0.75, 720); c.lineTo(cx, cy); c.lineTo(cx + rx * 0.75, 720); c.stroke();
      c.strokeStyle = '#e9e4ff'; c.lineWidth = 4.5; c.stroke();
      // the wheel: a double rim, spokes that turn with the hoop, little lights
      for (var k = 0; k < 8; k++) { var a = ph + k * Math.PI / 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); c.strokeStyle = T.ol; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#ffd6e6'; c.lineWidth = 2.2; c.stroke(); }
      [1, 0.9].forEach(function (f, j) { c.beginPath(); c.ellipse(cx, cy, rx * f, ry * f, 0, 0, TAU); c.strokeStyle = T.ol; c.lineWidth = j ? 5 : 8; c.stroke(); c.strokeStyle = j ? '#ffb3cf' : '#ff7aa8'; c.lineWidth = j ? 2.2 : 4.4; c.stroke(); });
      for (var q = 0; q < 16; q++) { var a2 = ph + q * Math.PI / 8; circ(c, cx + Math.cos(a2) * rx, cy + Math.sin(a2) * ry, 3.2); c.fillStyle = (Math.floor(t * 4) + q) % 2 ? '#fff6b0' : '#ffffff'; c.fill(); }
      circ(c, cx, cy, 13); var hg = c.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, 13); hg.addColorStop(0, '#fff2a8'); hg.addColorStop(1, '#f2a21c'); c.fillStyle = hg; c.fill(); c.lineWidth = 3; c.strokeStyle = T.ol; c.stroke();
      c.restore();
      // the hoop's seat on the wheel
      c.save(); rr(c, h.x - R - 10, h.y - 9, (R + 10) * 2, 10, 5); c.fillStyle = '#ffd6e6'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = T.ol; c.stroke(); c.restore();
    }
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

  A.makeNet = makeNet; A.stepNet = stepNet; A.staticNet = staticNet; A.hoopBack = hoopBack; A.hoopFront = hoopFront; A.hoopRig = hoopRig;
})(window.BHA);
