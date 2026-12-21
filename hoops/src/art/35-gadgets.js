/* Boing Hoops art, part 4b: the parts of the later chapters (rings, pipes, bubbles, gears, gloves, animals, a monster, planets ...).
   It wraps A.part: what is listed here (by type, by look, by material) is drawn here, everything else by 30-parts.js.
   A.partFront(c, p, t, theme) draws what lies over the balls (the glass of a pipe, the skin of a bubble, the near half of a ring);
   p.held is the ball a part is carrying now, A.own the two players' characters (whose colour a painted pad or a lamp shows). */
(function (A) {
  'use strict';
  var K = A.kit, OL = K.OL, out = K.out, TAU = A.TAU, ell = A.ell, circ = A.circ, rr = A.rr, rgba = A.rgba, mix = A.mix, mixHex = A.mixHex, seeded = A.seeded, D2R = Math.PI / 180;
  var old = A.part, old2 = K.boxDraw;
  A.own = ['mochi', 'berry'];
  function ownC(i) { return A.char(A.own[i] || 'mochi'); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lg(c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1), n = arguments.length; for (var i = 5; i < n; i++) g.addColorStop((i - 5) / (n - 6), arguments[i]); return g; }
  function rg(c, x, y, r, x1, y1, r1) { var g = c.createRadialGradient(x, y, r, x1, y1, r1), n = arguments.length; for (var i = 7; i < n; i++) g.addColorStop((i - 7) / (n - 8), arguments[i]); return g; }
  function glow(c, x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, x, y, 0, x, y, r, rgba(col, a), rgba(col, a * 0.4), rgba(col, 0)); circ(c, x, y, r); c.fill(); c.restore(); }
  function shade(c, T, x, y, r) { circ(c, x + 3, y + 6, r); c.fillStyle = K.shadowCol(T); c.fill(); }
  function shine(c, x, y, rx, ry, a, al) { c.fillStyle = 'rgba(255,255,255,' + (al || 0.75) + ')'; ell(c, x, y, rx, ry, a || 0); c.fill(); }
  // a picture that never changes is drawn once, at twice its size, and then copied
  var cache = {};
  function still(c, key, w, h, draw) {
    var s = cache[key];
    if (!s) { s = cache[key] = document.createElement('canvas'); s.width = Math.ceil(w * 2); s.height = Math.ceil(h * 2); var x = s.getContext('2d'); x.scale(2, 2); x.translate(w / 2, h / 2); draw(x); }
    c.drawImage(s, -w / 2, -h / 2, w, h);
  }
  function chevron(c, x, y, s, dir, col, lw) { // a small arrow head pointing along dir (radians)
    c.save(); c.translate(x, y); c.rotate(dir); c.beginPath(); c.moveTo(-s * 0.5, -s); c.lineTo(s * 0.5, 0); c.lineTo(-s * 0.5, s); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(24,14,60,.45)'; c.lineWidth = lw + 3; c.stroke(); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); c.restore();
  }
  function eyes(c, x, y, gap, r, look, lid) { // two round eyes; look [x, y]; lid 0 open .. 1 shut
    [-1, 1].forEach(function (s) {
      ell(c, x + s * gap, y, r, r * (1 - (lid || 0) * 0.85)); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 2; c.strokeStyle = OL; c.stroke();
      if ((lid || 0) < 0.7) { circ(c, x + s * gap + look[0] * r * 0.4, y + look[1] * r * 0.4, r * 0.52); c.fillStyle = OL; c.fill(); circ(c, x + s * gap + look[0] * r * 0.4 - r * 0.16, y + look[1] * r * 0.4 - r * 0.2, r * 0.17); c.fillStyle = '#fff'; c.fill(); }
    });
  }

  // ================= rings =================
  // a speed ring: seen a little from the side. The far half is behind the ball, the near half in front of it
  function ringHalf(c, p, t, T, front) {
    var d = p.d, r = p.rc, fire = d.look === 'fire', a = -(d.a0 || 0) * D2R + (p.mo ? p.mo.ang : 0), fl = cl((p.flash || 0) / 0.35), k;
    var C = fire ? ['#fff0a8', '#ff8a2b', '#c93a12'] : ['#eafdff', '#4fd6ff', '#2478d8'];
    c.save(); c.translate(p.x, p.y); c.rotate(a);
    if (!front) {
      glow(c, 0, 0, r * 1.5, fire ? '#ff7a2b' : '#4fd6ff', 0.32 + fl * 0.4);
      for (k = 0; k < 3; k++) { var u = (t * 1.1 + k / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI) * 0.95; chevron(c, 22 + u * 74, 0, 11, 0, '#ffffff', 5); }
      c.globalAlpha = 1;
    }
    if (fire) { // tongues of fire all round the rim, always rising on the screen
      c.save(); c.globalCompositeOperation = 'lighter'; var up = -Math.PI / 2 - a;
      for (k = 0; k < 9; k++) {
        var q = (front ? -Math.PI / 2 : Math.PI / 2) + (k + 0.5) / 9 * Math.PI, bx = Math.cos(q) * 15, by = Math.sin(q) * r, h = 20 + 12 * Math.sin(t * 13 + k * 2.3 + (front ? 1 : 0));
        var tx = bx + Math.cos(q) * 5 + Math.cos(up) * h, ty = by + Math.sin(q) * 5 + Math.sin(up) * h;
        c.fillStyle = lg(c, bx, by, tx, ty, 'rgba(255,220,110,.9)', 'rgba(255,120,30,.6)', 'rgba(255,50,20,0)');
        c.beginPath(); c.moveTo(bx - Math.sin(up) * 8, by + Math.cos(up) * 8); c.quadraticCurveTo(tx, ty, bx + Math.sin(up) * 8, by - Math.cos(up) * 8); c.closePath(); c.fill();
      }
      c.restore();
    }
    c.beginPath(); c.ellipse(0, 0, 15, r, 0, front ? -Math.PI / 2 : Math.PI / 2, front ? Math.PI / 2 : Math.PI * 1.5);
    c.lineCap = 'butt'; c.strokeStyle = OL; c.lineWidth = 13; c.stroke(); c.strokeStyle = front ? C[1] : C[2]; c.lineWidth = 7.6; c.stroke();
    c.strokeStyle = front ? C[0] : C[1]; c.lineWidth = 2.6; c.stroke();
    if (fl > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(C[0], fl * 0.9); c.lineWidth = 8 + fl * 14; c.stroke(); c.restore(); }
    if (front) [-1, 1].forEach(function (s) { circ(c, 0, s * r, 5.4); c.fillStyle = C[1]; c.fill(); out(c, OL, 2.4); });
    c.restore();
  }
  // a round frame with something inside: the size ring and the splitter share it
  function frame(c, r, t, A1, A2, fl) {
    glow(c, 0, 0, r * 1.45, A1, 0.22 + fl * 0.45);
    circ(c, 0, 0, r); c.fillStyle = rg(c, 0, 0, r * 0.2, 0, 0, r, rgba('#ffffff', 0.12), rgba(A1, 0.34)); c.fill();
    c.strokeStyle = OL; c.lineWidth = 12; c.stroke(); c.strokeStyle = A2; c.lineWidth = 7.4; c.stroke(); c.strokeStyle = A1; c.lineWidth = 3.4; c.stroke();
    c.save(); c.rotate(t * 0.9); c.setLineDash([r * 0.22, r * 0.3]); circ(c, 0, 0, r); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke(); c.setLineDash([]); c.restore();
  }
  function miniBall(c, x, y, r) {
    circ(c, x, y, r); c.fillStyle = rg(c, x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r, '#ffc48a', '#ff8f3a', '#cf560f'); c.fill(); out(c, '#3a1a0c', Math.max(1.6, r * 0.14));
    c.save(); circ(c, x, y, r); c.clip(); c.strokeStyle = 'rgba(58,26,12,.8)'; c.lineWidth = Math.max(1.2, r * 0.1); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke(); c.restore();
  }
  function sizer(c, p, t) {
    var r = p.rc, small = (p.d.k || 0.62) < 1, fl = cl((p.flash || 0) / 0.35), i, u, a;
    c.translate(p.x, p.y); frame(c, r, t, small ? '#7fe3ff' : '#ffd36b', small ? '#2a8de0' : '#ee8a1c', fl);
    for (i = 0; i < 3; i++) { u = (t * 0.55 + i / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI) * 0.55; circ(c, 0, 0, r * (small ? 0.95 - u * 0.62 : 0.33 + u * 0.62)); c.strokeStyle = '#ffffff'; c.lineWidth = 2.6; c.stroke(); }
    c.globalAlpha = 1;
    for (i = 0; i < 4; i++) { a = i * TAU / 4 + Math.PI / 4; chevron(c, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66, 7, small ? a + Math.PI : a, '#ffffff', 4); }
    var b = 0.5 + 0.5 * Math.sin(t * 2.6); miniBall(c, 0, 0, small ? 17 - b * 6 : 10 + b * 7);
  }
  function splitter(c, p, t) {
    var r = p.rc, n = p.d.n || 3, fl = cl((p.flash || 0) / 0.35), i;
    c.translate(p.x, p.y); frame(c, r, t, '#ffe27a', '#f0921c', fl);
    var sp = 0.55 + 0.45 * Math.abs(Math.sin(t * 1.7));
    for (i = 0; i < n; i++) { var a = -Math.PI / 2 + i * TAU / n + t * 0.8; miniBall(c, Math.cos(a) * r * 0.44 * sp, Math.sin(a) * r * 0.44 * sp, 9.5); }
  }

  // ================= a glass pipe =================
  function pipePath(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.lineJoin = 'round'; c.lineCap = 'butt'; }
  function pipeAt(p, s) {
    var P0 = p.d.pts, L = p.len; for (var i = 1; i < P0.length; i++) if (s <= L[i] || i === P0.length - 1) { var u = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [P0[i - 1][0] + (P0[i][0] - P0[i - 1][0]) * u, P0[i - 1][1] + (P0[i][1] - P0[i - 1][1]) * u, Math.atan2(P0[i][1] - P0[i - 1][1], P0[i][0] - P0[i - 1][0])]; }
    return [P0[0][0], P0[0][1], 0];
  }
  function pipeBack(c, p, t, T) {
    var pts = p.d.pts, r = p.rc, L = p.len[p.len.length - 1], k;
    c.save(); c.translate(4, 8); pipePath(c, pts); c.strokeStyle = K.shadowCol(T); c.lineWidth = r * 2 + 6; c.stroke(); c.restore();
    pipePath(c, pts); c.strokeStyle = OL; c.lineWidth = r * 2 + 7; c.stroke();
    c.strokeStyle = T.dark ? '#2c2a80' : '#9fd2f5'; c.lineWidth = r * 2; c.stroke();
    c.strokeStyle = T.dark ? '#3f3fa6' : '#c5e8ff'; c.lineWidth = r * 1.35; c.stroke();
    for (k = 0; k < L / 56; k++) { var s = (k * 56 + t * 90) % L, q = pipeAt(p, s); c.globalAlpha = 0.75 * Math.min(1, Math.min(s, L - s) / 40); chevron(c, q[0], q[1], 9, q[2], '#ffffff', 4.4); }
    c.globalAlpha = 1;
  }
  function pipeFront(c, p, t, T) {
    var pts = p.d.pts, r = p.rc, n = pts.length, fl = cl((p.flash || 0) / 0.3);
    pipePath(c, pts); c.strokeStyle = 'rgba(200,235,255,.2)'; c.lineWidth = r * 2; c.stroke();
    c.save(); c.translate(-r * 0.4, -r * 0.42); pipePath(c, pts); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = r * 0.2; c.stroke(); c.restore();
    [[pts[0], pts[1], '#ffcf3a', '#e8901a'], [pts[n - 1], pts[n - 2], p.d.two ? '#ffcf3a' : '#7ff0c4', p.d.two ? '#e8901a' : '#22a87c']].forEach(function (m, i) {
      c.save(); c.translate(m[0][0], m[0][1]); c.rotate(Math.atan2(m[1][1] - m[0][1], m[1][0] - m[0][0]));
      var w = r + 8; if (fl > 0) c.scale(1 + fl * 0.12, 1 + fl * 0.12);
      ell(c, 2, 0, 9, r); c.fillStyle = 'rgba(20,12,56,.55)'; c.fill();
      rr(c, 0, -w, 19, w * 2, 6); c.fillStyle = lg(c, 0, -w, 0, w, '#ffffff', m[2], m[2], m[3]); c.fill(); out(c, OL, 3);
      c.fillStyle = 'rgba(255,255,255,.7)'; rr(c, 4, -w + 6, 3.4, w * 0.8, 1.7); c.fill();
      c.restore();
    });
  }

  // ================= soap bubbles =================
  function soap(c, x, y, r, t, k) {
    var wob = 1 + Math.sin(t * 3.2 + (k || 0)) * 0.03;
    c.save(); c.translate(x, y); c.scale(wob, 2 - wob);
    circ(c, 0, 0, r); c.fillStyle = rg(c, -r * 0.2, -r * 0.25, r * 0.3, 0, 0, r, 'rgba(255,255,255,.05)', 'rgba(190,235,255,.16)', 'rgba(210,240,255,.5)'); c.fill();
    c.strokeStyle = 'rgba(40,60,130,.35)'; c.lineWidth = 4.6; c.stroke();
    c.strokeStyle = lg(c, -r, -r, r, r, '#ffc6e8', '#ffffff', '#9fe8ff', '#fff3b0', '#ffb8e2'); c.lineWidth = 2.8; c.stroke();
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(0, 0, r * 0.74, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
    circ(c, r * 0.46, r * 0.5, r * 0.09); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill();
    c.restore();
  }
  function bubbleBack(c, p, t) {
    var d = p.d, dx = d.dx || 0, dy = d.dy == null ? -300 : d.dy, k;
    for (k = 0; k < 7; k++) { var u = (t * 0.16 + k / 7) % 1; c.globalAlpha = 0.5 * Math.sin(u * Math.PI); circ(c, p.x + dx * u + Math.sin(u * 9) * 5, p.y + dy * u, 5 + (k % 3) * 2); c.strokeStyle = 'rgba(60,80,150,.3)'; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke(); }
    c.globalAlpha = 0.45; c.setLineDash([7, 8]); c.lineDashOffset = -t * 16; circ(c, p.x + dx, p.y + dy, p.rc); c.strokeStyle = '#ffffff'; c.lineWidth = 2.6; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  function bubbleFront(c, p, t) {
    if (p.held) { soap(c, p.held.x, p.held.y, Math.max(p.rc, p.held.r + 11), t, p.i); return; }
    var k = p.re > t ? cl(1 - (p.re - t) / (p.d.regrow || 1)) : 1; if (k < 0.05) return;
    soap(c, p.x, p.y, p.rc * (0.25 + 0.75 * k), t, p.i);
    if (k >= 1) { c.globalAlpha = 0.85; chevron(c, p.x, p.y - 2 + Math.sin(t * 4) * 3, 9, Math.atan2(p.d.dy == null ? -300 : p.d.dy, p.d.dx || 0), '#ffffff', 4.6); c.globalAlpha = 1; }
  }

  // ================= an eagle that carries the ball =================
  function eagle(c, p, t) {
    var dx = p.mo && p.prev ? p.mo.ox - p.prev.ox : 0; if (Math.abs(dx) > 0.02) p._f = dx > 0 ? 1 : -1;
    var f = p._f || 1, w = Math.sin(t * 7 + p.i), lift = w * 0.7;
    c.save(); c.translate(p.x, p.y + w * 3); c.scale(f, 1);
    function wing(back) {
      c.save(); c.translate(-4, -6); c.rotate((back ? -0.12 : 0.1) - lift * (back ? 0.9 : 1)); c.scale(1, back ? 0.9 : 1);
      c.beginPath(); c.moveTo(10, 4); c.quadraticCurveTo(-8, -26, -34, -58); c.quadraticCurveTo(-46, -56, -44, -44); c.quadraticCurveTo(-58, -44, -54, -30); c.quadraticCurveTo(-64, -26, -56, -14); c.quadraticCurveTo(-36, 6, 10, 10); c.closePath();
      c.fillStyle = back ? lg(c, 0, 0, -50, -50, '#6e4522', '#3e2410') : lg(c, 0, 0, -50, -50, '#b27a45', '#6e4522'); c.fill(); out(c, OL, 3);
      if (!back) { c.strokeStyle = 'rgba(40,20,8,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -4); c.lineTo(-42, -46); c.moveTo(-10, 0); c.lineTo(-52, -32); c.moveTo(-14, 4); c.lineTo(-54, -17); c.stroke(); }
      c.restore();
    }
    wing(true);
    c.beginPath(); c.moveTo(-22, -2); c.lineTo(-48, -8); c.lineTo(-44, 0); c.lineTo(-50, 6); c.lineTo(-22, 10); c.closePath(); c.fillStyle = '#fff7ea'; c.fill(); out(c, OL, 2.8); // the tail
    ell(c, 0, 2, 29, 17, -0.08); c.fillStyle = lg(c, 0, -14, 0, 20, '#b27a45', '#6e4522'); c.fill(); out(c, OL, 3);
    circ(c, 27, -10, 14); c.fillStyle = lg(c, 0, -24, 0, 4, '#ffffff', '#e9ddc8'); c.fill(); out(c, OL, 3);
    c.beginPath(); c.moveTo(37, -13); c.quadraticCurveTo(54, -11, 49, 2); c.quadraticCurveTo(44, -4, 37, -4); c.closePath(); c.fillStyle = '#ffbf2e'; c.fill(); out(c, OL, 2.6);
    circ(c, 30, -12, 3.6); c.fillStyle = OL; c.fill(); circ(c, 29, -13.2, 1.2); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OL; c.lineWidth = 2.6; c.beginPath(); c.moveTo(24, -18); c.lineTo(35, -15); c.stroke();
    wing(false);
    c.restore();
  }
  function claws(c, p, t) {
    var held = p.held; c.save(); c.translate(p.x, p.y + Math.sin(t * 7 + p.i) * 3); c.lineCap = 'round'; c.lineJoin = 'round';
    [-9, 9].forEach(function (x) { c.beginPath(); c.moveTo(x, 15); c.lineTo(x * (held ? 1.5 : 1), held ? 22 : 27); c.moveTo(x * (held ? 1.5 : 1) - 6, held ? 25 : 33); c.lineTo(x * (held ? 1.5 : 1), held ? 20 : 26); c.lineTo(x * (held ? 1.5 : 1) + 6, held ? 25 : 33); c.strokeStyle = OL; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#ffbf2e'; c.lineWidth = 3.4; c.stroke(); });
    c.restore();
  }

  // ================= lamps, stars =================
  function lamp(c, p, t, T) {
    var r = p.rc, on = !!p.lit, C = p.own >= 0 ? ownC(p.own) : null, fl = cl((p.flash || 0) / 0.25);
    if (on) glow(c, p.x, p.y, r * 4.4, '#ffd97a', 0.42 + 0.05 * Math.sin(t * 9)); else glow(c, p.x, p.y, r * 1.9, '#8fa8ff', 0.16 + 0.1 * Math.sin(t * 3 + p.i));
    c.translate(p.x, p.y); shade(c, T, 0, 0, r);
    c.beginPath(); c.arc(0, -r - 11, 6, 0, TAU); c.strokeStyle = OL; c.lineWidth = 6.6; c.stroke(); c.strokeStyle = '#c9c6e2'; c.lineWidth = 2.8; c.stroke();
    circ(c, 0, 0, r); c.fillStyle = on ? rg(c, -r * 0.2, -r * 0.2, 1, 0, 0, r, '#ffffff', '#fff0a0', '#ffb52e') : rg(c, -r * 0.3, -r * 0.35, 1, 0, 0, r, '#a7a5d6', '#5c5896', '#322d62'); c.fill(); out(c, OL, 3.4);
    c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = on ? '#ff8a1c' : '#8c88be'; c.beginPath(); c.moveTo(-r * 0.3, r * 0.5); c.lineTo(-r * 0.24, -r * 0.05); c.lineTo(-r * 0.08, r * 0.18); c.lineTo(r * 0.08, -r * 0.05); c.lineTo(r * 0.24, r * 0.18); c.lineTo(r * 0.3, r * 0.5); c.stroke(); // the wire inside
    [[-r - 4, 12], [r - 6, 11]].forEach(function (q) { rr(c, -r * 0.55, q[0], r * 1.1, q[1], 4); c.fillStyle = lg(c, 0, q[0], 0, q[0] + q[1], '#8f88c4', '#473f7c'); c.fill(); out(c, OL, 2.8); });
    shine(c, -r * 0.42, -r * 0.38, r * 0.2, r * 0.12, -0.7);
    if (on && C) { c.beginPath(); c.arc(0, 0, r + 6, 0, TAU); c.strokeStyle = C.c; c.lineWidth = 3.4; c.stroke(); }
    if (fl > 0) glow(c, 0, 0, r * 2, '#ffffff', fl * 0.5);
  }
  function starDraw(c, p, t) {
    var r = p.rc, k = 1 + Math.sin(t * 4 + p.i) * 0.06; glow(c, p.x, p.y, r * 2.3, '#ffe27a', 0.42);
    c.translate(p.x, p.y); c.rotate(Math.sin(t * 1.8 + p.i) * 0.22); c.scale(k, k);
    A.star5(c, 0, 0, r + 4, 0.52); c.fillStyle = lg(c, 0, -r, 0, r, '#fffbd0', '#ffdc4a', '#f59a1b'); c.fill(); out(c, OL, 3.6);
    c.save(); A.star5(c, 0, 0, r + 1, 0.52); c.clip(); c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, -r * 0.3, -r * 0.5, r * 0.5, r * 0.26, -0.7); c.fill(); c.restore();
    c.restore(); c.save(); var q = t * 1.4 + p.i; A.twinkle(c, p.x + Math.cos(q) * r * 1.35, p.y + Math.sin(q) * r * 1.2, 6, '#ffffff'); A.twinkle(c, p.x - Math.cos(q) * r * 1.3, p.y - Math.sin(q) * r * 1.3, 4.4, '#fff6c0');
  }

  // ================= the monster =================
  function boss(c, p, t, T, theme) {
    var r = p.rc, big = theme === 'ice', hurt = cl(1 - (t - p.hurtT) / 0.4), C = big ? ['#f2fbff', '#8fc6ee', '#3f74b8', '#1d3a68'] : ['#e6c2ff', '#a45cf0', '#5e25ac', '#2d1158'], k, a;
    var dx = p.mo && p.prev ? p.mo.ox - p.prev.ox : 0, lean = Math.max(-0.2, Math.min(0.2, dx * 0.25)), sq = hurt * 0.16 * Math.sin(hurt * 14);
    glow(c, p.x, p.y, r * 1.9, big ? '#7fc4ff' : '#a45cf0', 0.24);
    c.save(); c.translate(p.x + (hurt > 0 ? Math.sin(t * 90) * hurt * 5 : 0), p.y); c.rotate(lean); c.scale(1 + sq, 1 - sq);
    // wings
    [-1, 1].forEach(function (s) {
      c.save(); c.scale(s, 1); c.translate(r * 0.78, -r * 0.2); c.rotate(Math.sin(t * 9) * 0.35 - 0.15);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.5, -r * 0.8, r * 1.05, -r * 0.62); c.quadraticCurveTo(r * 0.9, -r * 0.36, r * 1.0, -r * 0.12); c.quadraticCurveTo(r * 0.72, -r * 0.14, r * 0.66, r * 0.14); c.quadraticCurveTo(r * 0.4, 0, r * 0.2, r * 0.26); c.closePath();
      c.fillStyle = lg(c, 0, 0, r, -r * 0.6, C[2], C[1]); c.fill(); out(c, C[3], 3.2); c.restore();
    });
    // horns
    [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * r * 0.3, -r * 0.8); c.quadraticCurveTo(s * r * 0.62, -r * 1.05, s * r * 0.62, -r * 1.42); c.quadraticCurveTo(s * r * 0.86, -r * 1.1, s * r * 0.7, -r * 0.62); c.closePath(); c.fillStyle = lg(c, 0, -r * 1.4, 0, -r * 0.6, '#fffbe6', '#e0b45c'); c.fill(); out(c, C[3], 3); });
    // a furry round body
    c.beginPath(); for (k = 0; k < 48; k++) { a = k * TAU / 48; var q = k % 2 ? r * 0.95 : r * (1.05 + 0.02 * Math.sin(t * 6 + k)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath();
    c.fillStyle = rg(c, -r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.05, C[0], C[1], C[2]); c.fill(); out(c, C[3], 3.6);
    ell(c, 0, r * 0.42, r * 0.62, r * 0.42); c.fillStyle = rgba(C[0], 0.4); c.fill();
    // the face: it looks at you crossly, and shuts its eyes when hit
    var e = r * 0.23;
    if (hurt > 0) { c.strokeStyle = C[3]; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * r * 0.5, -r * 0.32); c.lineTo(s * r * 0.2, -r * 0.14); c.lineTo(s * r * 0.5, r * 0.04); c.stroke(); }); }
    else {
      eyes(c, 0, -r * 0.14, r * 0.34, e, [Math.sin(t * 0.9) * 0.8, 0.5], 0);
      c.strokeStyle = C[3]; c.lineWidth = 6; c.lineCap = 'round'; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * r * 0.62, -r * 0.52); c.lineTo(s * r * 0.16, -r * 0.34); c.stroke(); });
    }
    c.beginPath(); if (hurt > 0) c.ellipse(0, r * 0.42, r * 0.2, r * 0.24, 0, 0, TAU); else { c.moveTo(-r * 0.44, r * 0.26); c.quadraticCurveTo(0, r * 0.4, r * 0.44, r * 0.26); c.quadraticCurveTo(r * 0.34, r * 0.72, 0, r * 0.72); c.quadraticCurveTo(-r * 0.34, r * 0.72, -r * 0.44, r * 0.26); c.closePath(); }
    c.fillStyle = '#4a0f3a'; c.fill(); out(c, C[3], 3);
    if (hurt <= 0) { c.fillStyle = '#ffffff'; [-0.26, 0.26].forEach(function (x) { c.beginPath(); c.moveTo(r * (x - 0.1), r * 0.31); c.lineTo(r * (x + 0.1), r * 0.31); c.lineTo(r * x, r * 0.52); c.closePath(); c.fill(); }); ell(c, 0, r * 0.62, r * 0.17, r * 0.08); c.fillStyle = '#ff7a9a'; c.fill(); }
    shine(c, -r * 0.5, -r * 0.58, r * 0.16, r * 0.09, -0.6);
    if (hurt > 0.5) { c.globalAlpha = (hurt - 0.5) * 1.4; circ(c, 0, 0, r); c.fillStyle = '#ffffff'; c.fill(); c.globalAlpha = 1; }
    c.restore();
    // how many hits it still takes
    var hp = p.d.hp || 5, w = Math.min(17, 130 / hp), y = p.y - r * 1.62;
    rr(c, p.x - hp * w / 2 - 7, y - 10, hp * w + 14, 20, 10); c.fillStyle = 'rgba(16,10,42,.72)'; c.fill();
    for (k = 0; k < hp; k++) { rr(c, p.x - hp * w / 2 + k * w + 2, y - 4.5, w - 4, 9, 4); c.fillStyle = k < p.hp ? '#ff5d7a' : 'rgba(255,255,255,.2)'; c.fill(); }
  }

  // ================= boxes with a look of their own =================
  var LOOK = {
    // a one-way board: arrows show the way through; the closed side is a solid red edge
    oneway: function (c, p, t, T, hw, hh, d) {
      var s = d.one[0] || 0, sy = d.one[1] || 0, dir = Math.atan2(sy, s), k, n = Math.floor(hh * 2 / 44);
      c.fillStyle = K.shadowCol(T); rr(c, -hw + 3, -hh + 6, hw * 2, hh * 2, 6); c.fill();
      rr(c, -hw, -hh, hw * 2, hh * 2, 6); c.fillStyle = 'rgba(120,255,200,.35)'; c.fill();
      rr(c, s > 0 ? 0 : -hw, -hh, hw, hh * 2, 5); c.fillStyle = lg(c, 0, -hh, 0, hh, '#ff8ea0', '#f0425f'); c.fill();
      rr(c, -hw, -hh, hw * 2, hh * 2, 6); out(c, OL, 3);
      for (k = 0; k < n; k++) { var y = -hh + 22 + k * ((hh * 2 - 44) / Math.max(1, n - 1)), u = (t * 1.3 + k * 0.17) % 1; c.globalAlpha = 0.35 + 0.65 * Math.sin(u * Math.PI); chevron(c, (-14 + u * 22) * s, y, 8, dir, '#9dffd6', 4.6); }
      c.globalAlpha = 1;
    },
    // a goalie: a round seal in big gloves
    goalie: function (c, p, t, T, hw, hh) {
      var dx = p.mo && p.prev ? p.mo.ox - p.prev.ox : 0, f = Math.max(-1, Math.min(1, dx * 2)), fl = cl((p.flash || 0) / 0.25), wav = Math.sin(t * 6) * 3;
      c.fillStyle = K.shadowCol(T); ell(c, 3, 8, hw, hh); c.fill();
      [-1, 1].forEach(function (s) { // the gloves
        c.save(); c.translate(s * (hw - 2), -4 + wav * s - fl * 10); c.rotate(s * 0.25); rr(c, -13, -16, 26, 30, 11); c.fillStyle = lg(c, 0, -16, 0, 14, '#ffe27a', '#f2a21c'); c.fill(); out(c, OL, 3); rr(c, -11, 8, 22, 8, 3); c.fillStyle = '#ffffff'; c.fill(); out(c, OL, 2.4); c.restore();
      });
      c.beginPath(); c.moveTo(-hw * 0.72, hh); c.bezierCurveTo(-hw * 0.98, -hh * 0.4, -hw * 0.5, -hh * 1.12, 0, -hh * 1.12); c.bezierCurveTo(hw * 0.5, -hh * 1.12, hw * 0.98, -hh * 0.4, hw * 0.72, hh); c.quadraticCurveTo(0, hh * 1.2, -hw * 0.72, hh); c.closePath();
      c.fillStyle = lg(c, 0, -hh, 0, hh, '#c9d8ec', '#7f9cc4', '#56749e'); c.fill(); out(c, OL, 3.2);
      ell(c, 0, hh * 0.55, hw * 0.44, hh * 0.52); c.fillStyle = '#eef5ff'; c.fill();
      eyes(c, 0, -hh * 0.28, hw * 0.27, 5.6, [f, 0.2], fl > 0.3 ? 1 : 0);
      ell(c, 0, hh * 0.08, 5.2, 3.6); c.fillStyle = OL; c.fill(); c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.moveTo(0, hh * 0.12); c.lineTo(0, hh * 0.32); c.moveTo(-6, hh * 0.4); c.quadraticCurveTo(0, hh * 0.24, 6, hh * 0.4); c.moveTo(-10, hh * 0.18); c.lineTo(-20, hh * 0.1); c.moveTo(10, hh * 0.18); c.lineTo(20, hh * 0.1); c.stroke();
    },
    // a heavy wooden box on a rail
    crate: function (c, p, t, T, hw, hh) {
      c.fillStyle = K.shadowCol(T); rr(c, -hw + 4, -hh + 7, hw * 2, hh * 2, 8); c.fill();
      still(c, 'crate' + hw + 'x' + hh, hw * 2 + 10, hh * 2 + 10, function (x) {
        rr(x, -hw, -hh, hw * 2, hh * 2, 8); x.fillStyle = lg(x, 0, -hh, 0, hh, '#f7cf97', '#d8944f', '#a96a30'); x.fill();
        x.save(); rr(x, -hw, -hh, hw * 2, hh * 2, 8); x.clip(); x.strokeStyle = 'rgba(100,54,18,.45)'; x.lineWidth = 2.4;
        for (var k = 1; k < 3; k++) { x.beginPath(); x.moveTo(-hw, -hh + k * hh * 2 / 3); x.lineTo(hw, -hh + k * hh * 2 / 3); x.stroke(); }
        x.lineWidth = 13; x.strokeStyle = '#b87838'; x.beginPath(); x.moveTo(-hw + 6, hh); x.lineTo(hw - 6, -hh); x.stroke(); x.lineWidth = 2; x.strokeStyle = 'rgba(100,54,18,.5)'; x.beginPath(); x.moveTo(-hw - 3, hh - 6); x.lineTo(hw - 15, -hh); x.moveTo(-hw + 15, hh); x.lineTo(hw + 3, -hh + 6); x.stroke();
        x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(-hw, -hh, hw * 2, 4); x.restore();
        rr(x, -hw, -hh, hw * 2, hh * 2, 8); out(x, '#4a2a10', 3.6);
        x.fillStyle = '#8a86b8'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { x.save(); x.translate(q[0] * (hw - 9), q[1] * (hh - 9)); rr(x, -9, -9, 18, 18, 4); x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#33305c'; x.stroke(); circ(x, 0, 0, 2.4); x.fillStyle = '#33305c'; x.fill(); x.restore(); x.fillStyle = '#8a86b8'; });
      });
    },
    // building blocks hanging on strings
    toy: function (c, p, t, T, hw, hh) {
      var C = [['#ff9aa6', '#f0485e', '#b3263e'], ['#ffe58a', '#ffbf2e', '#d98412'], ['#a6dcff', '#4a9ff0', '#2464b8'], ['#b6f2c8', '#43c07a', '#1f8850']][(p.i * 7) % 4], sh = p.i % 3;
      c.fillStyle = K.shadowCol(T); rr(c, -hw + 4, -hh + 7, hw * 2, hh * 2, 10); c.fill();
      still(c, 'toy' + hw + 'x' + hh + (p.i * 7) % 4 + sh, hw * 2 + 10, hh * 2 + 10, function (x) {
        rr(x, -hw, -hh, hw * 2, hh * 2, 10); x.fillStyle = lg(x, 0, -hh, 0, hh, C[0], C[1], C[2]); x.fill(); out(x, OL, 3.4);
        var m = Math.min(hw, hh); rr(x, -hw + 7, -hh + 7, hw * 2 - 14, hh * 2 - 14, 7); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; x.stroke();
        x.fillStyle = 'rgba(255,255,255,.92)'; if (sh === 0) A.star5(x, 0, 0, m * 0.52, 0.48); else if (sh === 1) circ(x, 0, 0, m * 0.42); else { var q = m * 0.42; x.beginPath(); x.moveTo(0, -q); x.lineTo(q, q * 0.8); x.lineTo(-q, q * 0.8); x.closePath(); } x.fill(); x.lineWidth = 2.6; x.strokeStyle = OL; x.lineJoin = 'round'; x.stroke();
      });
    },
    // tree trunks with a gap between them
    post: function (c, p, t, T, hw, hh) {
      var top = p.y < 360, e = top ? 1 : -1;
      c.fillStyle = K.shadowCol(T); rr(c, -hw + 4, -hh + 6, hw * 2, hh * 2, 10); c.fill();
      still(c, 'post' + hw + 'x' + hh + e, hw * 2 + 44, hh * 2 + 44, function (x) {
        var r = seeded(hh * 3 + 5), k;
        rr(x, -hw, -hh, hw * 2, hh * 2, 10); x.fillStyle = lg(x, -hw, 0, hw, 0, '#c98f56', '#a9703a', '#6f4420'); x.fill();
        x.save(); rr(x, -hw, -hh, hw * 2, hh * 2, 10); x.clip(); x.strokeStyle = 'rgba(70,38,14,.4)'; x.lineWidth = 2.2; x.lineCap = 'round';
        for (k = 0; k < hh / 7; k++) { var bx = -hw + 6 + r() * (hw * 2 - 12), by = -hh + r() * hh * 2; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx + 3, by + 9, bx, by + 14 + r() * 14); x.stroke(); }
        for (k = 0; k < 2; k++) { ell(x, (k ? 5 : -6), -hh * 0.4 + k * hh * 0.7, 6, 8); x.fillStyle = '#6f4420'; x.fill(); ell(x, (k ? 5 : -6), -hh * 0.4 + k * hh * 0.7, 3, 4.6); x.fillStyle = '#4a2a10'; x.fill(); }
        x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(-hw + 4, -hh, 5, hh * 2); x.restore();
        rr(x, -hw, -hh, hw * 2, hh * 2, 10); out(x, '#4a2a10', 3.4);
        // leaves round the end at the gap
        [[-hw + 2, 0, 11], [-hw * 0.4, 2, 13], [hw * 0.35, 1, 13], [hw - 2, 0, 11]].forEach(function (q, i) { circ(x, q[0], e * (hh - 1 + q[1]), q[2]); x.fillStyle = i % 2 ? '#7fd05a' : '#5fb548'; x.fill(); out(x, '#2f5a1c', 2.6); });
        x.fillStyle = '#9be36a'; rr(x, -hw + 2, e > 0 ? hh - 9 : -hh - 1, hw * 2 - 4, 10, 5); x.fill();
      });
    },
    mirror: function (c, p, t, T, hw, hh) {
      rr(c, -hw - 4, -hh - 6, hw * 2 + 8, hh * 2 + 12, 9); c.fillStyle = lg(c, -hw, 0, hw, 0, '#ffe9a0', '#f2b21c', '#b87410'); c.fill(); out(c, OL, 3.2);
      rr(c, -hw + 1, -hh, hw * 2 - 2, hh * 2, 5); c.fillStyle = lg(c, 0, -hh, 0, hh, '#f4fdff', '#a8dcf4', '#e6fbff', '#8cc6ea'); c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(30,60,90,.7)'; c.stroke();
      c.save(); rr(c, -hw + 1, -hh, hw * 2 - 2, hh * 2, 5); c.clip(); var y = ((t * 0.22) % 1.4) * hh * 2 - hh * 1.2; c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(-hw, y); c.lineTo(hw, y - 26); c.lineTo(hw, y - 6); c.lineTo(-hw, y + 20); c.closePath(); c.fill(); c.restore();
    },
    // the deck of a ship, and its hull below
    deck: function (c, p, t, T, hw, hh) {
      still(c, 'deck' + hw, hw * 2 + 150, 420, function (x) {
        var b = 170;
        x.beginPath(); x.moveTo(-hw - 26, -4); x.lineTo(hw + 26, -4); x.quadraticCurveTo(hw + 10, b * 0.9, hw - 90, b); x.lineTo(-hw + 90, b); x.quadraticCurveTo(-hw - 10, b * 0.9, -hw - 26, -4); x.closePath();
        x.fillStyle = lg(x, 0, 0, 0, b, '#c2693a', '#9a4a26', '#5f2a16'); x.fill(); x.save(); x.clip();
        x.strokeStyle = 'rgba(50,20,8,.35)'; x.lineWidth = 3; for (var y = 34; y < b; y += 26) { x.beginPath(); x.moveTo(-hw - 40, y); x.lineTo(hw + 40, y); x.stroke(); }
        x.fillStyle = '#ffd98a'; x.fillRect(-hw - 40, hh + 6, hw * 2 + 80, 8); x.restore(); out(x, '#3d1b0c', 4);
        for (var k = -4; k <= 4; k++) { circ(x, k * hw * 0.21, 62, 15); x.fillStyle = '#ffcf6a'; x.fill(); out(x, '#3d1b0c', 4); circ(x, k * hw * 0.21, 62, 9); x.fillStyle = '#fff3c0'; x.fill(); }
        rr(x, -hw, -hh, hw * 2, hh * 2, 10); x.fillStyle = lg(x, 0, -hh, 0, hh, '#f3c98c', '#c98f50'); x.fill(); x.strokeStyle = 'rgba(90,48,16,.4)'; x.lineWidth = 2; for (var q = -hw + 60; q < hw; q += 60) { x.beginPath(); x.moveTo(q, -hh); x.lineTo(q, hh); x.stroke(); }
        x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(-hw + 8, -hh + 3, hw * 2 - 16, 3.5); rr(x, -hw, -hh, hw * 2, hh * 2, 10); out(x, '#4a2a10', 3.6);
      });
    },
    mast: function (c, p, t, T, hw, hh) {
      c.strokeStyle = 'rgba(80,50,24,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -hh + 12); c.lineTo(-430, hh + 8); c.moveTo(0, -hh + 12); c.lineTo(430, hh + 8); c.stroke();
      rr(c, -hw, -hh, hw * 2, hh * 2, 9); c.fillStyle = lg(c, -hw, 0, hw, 0, '#dba768', '#b67a3e', '#7c4c22'); c.fill(); out(c, '#4a2a10', 3.4);
      c.fillStyle = '#7c4c22'; for (var k = 0; k < 4; k++) c.fillRect(-hw + 1, -hh + 40 + k * hh * 0.45, hw * 2 - 2, 7);
      // a flag of the sea at half height, where it is not in the hoop's way
      c.save(); c.translate(hw, -hh * 0.15); c.beginPath(); c.moveTo(0, 0); for (k = 0; k <= 8; k++) c.lineTo(k * 10, Math.sin(t * 5 - k * 0.6) * k * 0.7); for (k = 8; k >= 0; k--) c.lineTo(k * 10, 46 + Math.sin(t * 5 - k * 0.6) * k * 0.7); c.closePath(); c.fillStyle = '#2f2a5c'; c.fill(); out(c, OL, 3); A.star5(c, 40, 23 + Math.sin(t * 5 - 2.4) * 3, 14, 0.46); c.fillStyle = '#ffffff'; c.fill(); c.restore();
    },
    // an ice floe
    floe: function (c, p, t, T, hw, hh) {
      still(c, 'floe' + hw, hw * 2 + 40, 190, function (x) {
        x.beginPath(); x.moveTo(-hw + 4, 0); x.lineTo(-hw + 26, 44); x.lineTo(-hw * 0.5, 62); x.lineTo(-hw * 0.12, 82); x.lineTo(hw * 0.3, 64); x.lineTo(hw - 30, 48); x.lineTo(hw - 4, 0); x.closePath(); x.fillStyle = lg(x, 0, 0, 0, 82, '#bfe8fb', '#7cbde4', '#4a8fc4'); x.fill(); out(x, '#2d6d94', 3);
        x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-hw * 0.5, 14); x.lineTo(-hw * 0.34, 52); x.moveTo(hw * 0.2, 14); x.lineTo(hw * 0.3, 46); x.stroke();
        rr(x, -hw, -hh, hw * 2, hh * 2, 12); x.fillStyle = lg(x, 0, -hh, 0, hh, '#ffffff', '#d8f3ff', '#a2dcf5'); x.fill(); out(x, '#2d6d94', 3.2);
        x.strokeStyle = 'rgba(120,190,230,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-hw * 0.6, -hh + 8); x.lineTo(-hw * 0.4, -hh + 8); x.moveTo(hw * 0.1, -hh + 10); x.lineTo(hw * 0.44, -hh + 10); x.stroke();
        [-1, 1].forEach(function (s) { x.fillStyle = '#ff5d6c'; for (var k = 0; k < 3; k++) { x.beginPath(); x.moveTo(s * (hw - 8 - k * 12), -hh + 3); x.lineTo(s * (hw - 14 - k * 12), -hh + 3); x.lineTo(s * (hw - 18 - k * 12), hh - 6); x.lineTo(s * (hw - 12 - k * 12), hh - 6); x.closePath(); x.globalAlpha = 0.75 - k * 0.2; x.fill(); } x.globalAlpha = 1; }); // the edge
      });
    },
    seat: function (c, p, t, T, hw, hh) {
      rr(c, -hw + 3, -hh + 6, hw * 2, hh * 2, 8); c.fillStyle = K.shadowCol(T); c.fill();
      rr(c, -hw, -hh, hw * 2, hh * 2, 8); c.fillStyle = lg(c, 0, -hh, 0, hh, '#ffb27a', '#e8743c', '#b24a1e'); c.fill(); out(c, OL, 3.2);
      c.fillStyle = 'rgba(255,255,255,.55)'; rr(c, -hw + 10, -hh + 3, hw * 2 - 20, 3.4, 1.7); c.fill();
      [-1, 1].forEach(function (s) { circ(c, s * (hw - 9), 0, 5); c.fillStyle = '#ffe27a'; c.fill(); out(c, OL, 2.2); });
    },
    cabin: function (c, p, t, T, hw, hh) {
      var C = p.i % 2 ? ['#ffb1c2', '#ff6f91', '#c23a62'] : ['#9ad0ff', '#4a9ff0', '#2464b8'];
      [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * (hw - 5), -hh); c.lineTo(s * (hw + 3), -hh - 30); c.strokeStyle = OL; c.lineWidth = 7; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#f2efff'; c.lineWidth = 3.2; c.stroke(); circ(c, s * (hw + 3), -hh - 32, 5); c.fillStyle = '#ffe27a'; c.fill(); out(c, OL, 2.2); });
      c.beginPath(); c.moveTo(-hw - 4, -hh); c.lineTo(hw + 4, -hh); c.quadraticCurveTo(hw - 4, hh + 20, hw * 0.45, hh + 22); c.lineTo(-hw * 0.45, hh + 22); c.quadraticCurveTo(-hw + 4, hh + 20, -hw - 4, -hh); c.closePath(); c.fillStyle = lg(c, 0, -hh, 0, hh + 22, C[0], C[1], C[2]); c.fill(); out(c, OL, 3.2);
      c.fillStyle = 'rgba(255,255,255,.75)'; for (var k = -2; k <= 2; k++) { circ(c, k * hw * 0.36, hh + 4, 4); c.fill(); }
    },
    // one long board on a stand
    plank: function (c, p, t, T, hw, hh) {
      c.fillStyle = K.shadowCol(T); rr(c, -hw + 3, -hh + 7, hw * 2, hh * 2, 9); c.fill();
      still(c, 'plank' + hw, hw * 2 + 10, hh * 2 + 10, function (x) {
        rr(x, -hw, -hh, hw * 2, hh * 2, 9); x.fillStyle = lg(x, 0, -hh, 0, hh, '#ffe9a6', '#ffc64a', '#dd8d18'); x.fill();
        x.save(); rr(x, -hw, -hh, hw * 2, hh * 2, 9); x.clip(); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(-hw, -hh, hw * 2, 5); [-1, 1].forEach(function (s) { for (var k = 0; k < 4; k++) { x.fillStyle = k % 2 ? '#ffffff' : '#ff5d6c'; x.fillRect(s > 0 ? hw - 26 - k * 26 : -hw + k * 26, -hh, 26, hh * 2); } }); x.restore();
        rr(x, -hw, -hh, hw * 2, hh * 2, 9); out(x, OL, 3.4);
      });
    },
    ufo: function (c, p, t, T, hw, hh) {
      glow(c, 0, 0, hw * 1.3, '#7ff0ff', 0.25);
      c.beginPath(); c.arc(0, -hh * 0.3, hw * 0.42, Math.PI, 0); c.closePath(); c.fillStyle = lg(c, 0, -hh * 2.2, 0, 0, 'rgba(230,255,255,.9)', 'rgba(120,220,255,.5)'); c.fill(); out(c, OL, 3); // the glass dome and its driver
      c.save(); c.beginPath(); c.arc(0, -hh * 0.3, hw * 0.42, Math.PI, 0); c.clip(); ell(c, 0, -hh * 0.35, 17, 20); c.fillStyle = lg(c, 0, -30, 0, 0, '#d8ffb0', '#6fd070'); c.fill(); out(c, OL, 2.6); eyes(c, 0, -hh * 0.7, 7, 4.6, [Math.sin(t), 0.6], 0); c.restore();
      ell(c, 0, 2, hw, hh * 0.86); c.fillStyle = lg(c, 0, -hh, 0, hh, '#f2f0ff', '#a9a4dc', '#5a5296'); c.fill(); out(c, OL, 3.4);
      ell(c, 0, hh * 0.42, hw * 0.55, hh * 0.32); c.fillStyle = '#8ffcff'; c.fill(); out(c, OL, 2.4);
      for (var k = -3; k <= 3; k++) { var on = (Math.floor(t * 6) + k + 9) % 3 === 0; circ(c, k * hw * 0.27, 2 - Math.abs(k) * 0.4, 5); c.fillStyle = on ? '#fff6b0' : '#ff7aa8'; c.fill(); out(c, OL, 2); }
      shine(c, -hw * 0.5, -hh * 0.4, hw * 0.2, 3.4, -0.1);
    },
    ghost: function (c, p, t, T, hw, hh) {
      var fl = cl((p.flash || 0) / 0.25), k, dy = p.mo && p.prev ? p.mo.oy - p.prev.oy : 0; glow(c, 0, 0, hw * 2.2, '#cfe2ff', 0.35);
      c.beginPath(); c.moveTo(-hw, hh); c.lineTo(-hw, -hh * 0.2); c.bezierCurveTo(-hw, -hh * 1.24, hw, -hh * 1.24, hw, -hh * 0.2); c.lineTo(hw, hh);
      for (k = 0; k < 4; k++) { var x0 = hw - k * hw * 0.5; c.quadraticCurveTo(x0 - hw * 0.12, hh + 9 + Math.sin(t * 7 + k) * 4, x0 - hw * 0.25, hh - 5); c.quadraticCurveTo(x0 - hw * 0.4, hh - 14, x0 - hw * 0.5, hh); }
      c.closePath(); c.fillStyle = lg(c, 0, -hh, 0, hh, '#ffffff', '#e6ecff', '#a9b8ea'); c.fill(); out(c, '#39407c', 3.2);
      eyes(c, 0, -hh * 0.22, hw * 0.36, 6, [0, Math.max(-1, Math.min(1, dy * 3))], fl > 0.3 ? 1 : 0);
      ell(c, 0, hh * 0.2, 5 + fl * 4, 6 + Math.sin(t * 3) * 1.5 + fl * 4); c.fillStyle = '#39407c'; c.fill();
      [-1, 1].forEach(function (s) { ell(c, s * hw * 0.66, hh * 0.06, 5, 3); c.fillStyle = 'rgba(255,140,180,.6)'; c.fill(); });
    }
  };
  // what a look needs outside its own box (rails, strings, ropes), in the court's coordinates, drawn first
  var UNDER = {
    crate: function (c, p, t, T) { rail(c, p.cx, p.y + p.hh + 9, p.d.push.dx + p.hw, T); },
    goalie: function (c, p, t, T) { if (p.d.chase) rail(c, p.cx, p.y + p.hh + 5, p.d.chase.dx + p.hw * 0.6, T); },
    toy: function (c, p) { if (p.fall) return; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(p.x + s * p.hw * 0.55, p.y - p.hh); c.lineTo(p.x + s * p.hw * 0.55, -30); c.strokeStyle = OL; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = '#fff3d0'; c.lineWidth = 2; c.stroke(); }); },
    seat: function (c, p, t, T) {
      var sw = p.d.swing, px = sw.px, py = sw.py, cs = Math.cos(p.a), sn = Math.sin(p.a);
      c.strokeStyle = OL; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, -20); c.lineTo(px, py); c.stroke(); c.strokeStyle = '#e8c48a'; c.lineWidth = 2.4; c.stroke();
      [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(px, py); c.lineTo(p.x + s * (p.hw - 9) * cs, p.y + s * (p.hw - 9) * sn); c.strokeStyle = OL; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#ffe0ac'; c.lineWidth = 2.4; c.stroke(); });
      K.hubDot(c, px, py, T);
    },
    plank: function (c, p, t, T) {
      var f = p.d.free; c.beginPath(); c.moveTo(f.px - 62, 730); c.lineTo(f.px - 12, f.py + 4); c.lineTo(f.px + 12, f.py + 4); c.lineTo(f.px + 62, 730); c.closePath(); c.fillStyle = lg(c, f.px - 60, 0, f.px + 60, 0, '#c9c4f0', '#7a72b8', '#4a4286'); c.fill(); out(c, OL, 3.4);
    }
  };
  var OVER = { plank: function (c, p, t, T) { K.hubDot(c, p.d.free.px, p.d.free.py, T); } };
  function rail(c, x, y, half, T) {
    c.lineCap = 'round'; c.beginPath(); c.moveTo(x - half, y); c.lineTo(x + half, y); c.strokeStyle = T.ol; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#c9c6e2'; c.lineWidth = 4.4; c.stroke();
    [-1, 1].forEach(function (s) { rr(c, x + s * half - 5, y - 13, 10, 22, 4); c.fillStyle = '#ffcf3a'; c.fill(); out(c, T.ol, 2.8); });
  }

  // ================= boxes and bars by what they are made of =================
  var MATS = {
    cookie: function (c, p, t, T, hw, hh) {
      c.fillStyle = K.shadowCol(T); rr(c, -hw + 3, -hh + 6, hw * 2, hh * 2, 10); c.fill();
      still(c, 'cookie' + hw + 'x' + hh + p.i % 3, hw * 2 + 10, hh * 2 + 10, function (x) {
        var r = seeded(p.i * 13 + 7), k, n = 40;
        x.beginPath(); for (k = 0; k < n; k++) { var a = k * TAU / n, sx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.42), sy = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.42), q = 1 - r() * 0.05; x.lineTo(sx * hw * q, sy * hh * q); } x.closePath();
        x.fillStyle = lg(x, -hw, -hh, hw, hh, '#f7d59a', '#dfa45c', '#b87434'); x.fill(); out(x, '#6b3c14', 3.2);
        for (k = 0; k < Math.max(4, hw * hh / 150); k++) { circ(x, (r() - 0.5) * hw * 1.3, (r() - 0.5) * hh * 1.55, 3 + r() * 2.4); x.fillStyle = '#5a2f14'; x.fill(); circ(x, 0, 0, 0.1); }
        x.fillStyle = 'rgba(255,255,255,.4)'; ell(x, -hw * 0.4, -hh * 0.7, hw * 0.3, 3, -0.4); x.fill();
      });
    },
    brick: function (c, p, t, T, hw, hh) {
      var max = p.d.hp || 2, hurt = max - p.hp, k;
      c.fillStyle = K.shadowCol(T); rr(c, -hw + 3, -hh + 6, hw * 2, hh * 2, 5); c.fill();
      still(c, 'brick' + hw + 'x' + hh, hw * 2 + 10, hh * 2 + 10, function (x) {
        rr(x, -hw, -hh, hw * 2, hh * 2, 5); x.fillStyle = '#e8d2c4'; x.fill(); x.save(); rr(x, -hw, -hh, hw * 2, hh * 2, 5); x.clip();
        var rows = Math.max(2, Math.round(hh * 2 / 16)), rh = hh * 2 / rows, bw = Math.max(20, hw * 2 / Math.max(1, Math.round(hw * 2 / 34)));
        for (var j = 0; j < rows; j++) for (var i = -1; i <= hw * 2 / bw + 1; i++) { var bx = -hw + i * bw + (j % 2 ? bw / 2 : 0), by = -hh + j * rh; rr(x, bx + 1.4, by + 1.4, bw - 2.8, rh - 2.8, 2.4); x.fillStyle = ['#d9694c', '#c8553b', '#e07a58'][(i * 5 + j * 3 + 9) % 3]; x.fill(); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(bx + 3, by + 2.4, bw - 6, 2.2); }
        x.restore(); rr(x, -hw, -hh, hw * 2, hh * 2, 5); out(x, '#5a2416', 3.4);
      });
      if (hurt > 0) { c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, 5); c.clip(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(50,16,10,.9)'; c.lineWidth = 3; for (k = 0; k < hurt * 2; k++) { var s = k % 2 ? -1 : 1, y = (k - hurt + 0.5) * hh * 0.5; c.beginPath(); c.moveTo(s * hw, y - 4); c.lineTo(s * hw * 0.35, y + 6); c.lineTo(s * hw * 0.5, y + 13); c.lineTo(-s * hw * 0.2, y + 9); c.lineTo(-s * hw * 0.3, y + 22); c.stroke(); } c.restore(); }
    },
    paint: function (c, p, t, T, hw, hh) {
      var C = p.own >= 0 ? ownC(p.own) : null, fl = cl((p.flash || 0) / 0.25), k, c1 = C ? C.c : '#eceaf8', c2 = C ? C.c2 : '#b9b4d8', c3 = C ? C.c3 : '#ffffff';
      if (fl > 0) c.scale(1 + fl * 0.05, 1 - fl * 0.12);
      c.fillStyle = K.shadowCol(T); rr(c, -hw + 3, -hh + 7, hw * 2, hh * 2, 12); c.fill();
      if (C) for (k = 0; k < 4; k++) { var x = -hw + 20 + k * (hw * 2 - 40) / 3, h = 9 + (k * 5) % 9 + Math.sin(t * 1.4 + k) * 2; rr(c, x - 5, hh - 8, 10, h + 8, 5); c.fillStyle = c2; c.fill(); out(c, C.ol, 2.4); }
      rr(c, -hw, -hh, hw * 2, hh * 2, 12); c.fillStyle = lg(c, 0, -hh, 0, hh, c3, c1, c2); c.fill(); out(c, C ? C.ol : OL, 3.4);
      if (!C) { c.setLineDash([8, 7]); rr(c, -hw + 7, -hh + 6, hw * 2 - 14, hh * 2 - 12, 7); c.strokeStyle = 'rgba(90,80,150,.45)'; c.lineWidth = 2.4; c.stroke(); c.setLineDash([]); }
      else { rr(c, -hw + 12, -hh + 4, hw * 1.1, 5, 2.5); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); }
      if (C) glow(c, 0, 0, hw * 1.1, C.c, 0.16 + fl * 0.4);
    }
  };
  // a glove on a spring: it waits, then punches
  function glove(c, p, t, T) {
    var hw = p.hw, hh = p.hh, d = p.d.punch, sl = Math.hypot(d.dx || 0, d.dy || 0) || 1, ux = (d.dx || 0) / sl, uy = (d.dy || 0) / sl, bx = p.cx - ux * (hh + 26), by = p.cy - uy * (hh + 26), k, hot = t - p.trg < d.T && t - p.trg < 0.25;
    // the base and the spring
    var ex = p.x - ux * hh * 0.7, ey = p.y - uy * hh * 0.7, L = Math.hypot(ex - bx, ey - by), n = 9;
    c.save(); c.translate(bx, by); c.rotate(Math.atan2(uy, ux) + Math.PI / 2); rr(c, -36, -4, 72, 24, 7); c.fillStyle = lg(c, 0, -4, 0, 20, '#8f88c4', '#473f7c'); c.fill(); out(c, OL, 3.2);
    c.beginPath(); for (k = 0; k <= n; k++) c.lineTo(k === 0 || k === n ? 0 : (k % 2 ? 19 : -19), -k * L / n); c.lineJoin = 'round'; c.strokeStyle = OL; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#ffd86b'; c.lineWidth = 4.6; c.stroke(); c.restore();
    c.save(); c.translate(p.x, p.y); c.rotate(p.a); if (hot) glow(c, 0, 0, hw * 1.3, '#ff8a5c', 0.35);
    c.fillStyle = K.shadowCol(T); rr(c, -hw + 4, -hh + 8, hw * 2, hh * 2, 28); c.fill();
    rr(c, -hw * 0.62, hh - 15, hw * 1.24, 24, 7); c.fillStyle = lg(c, 0, hh - 15, 0, hh + 9, '#ffffff', '#cfd2ee'); c.fill(); out(c, OL, 3.2); // the cuff
    rr(c, -hw, -hh, hw * 2, hh * 2 - 6, 28); c.fillStyle = rg(c, -hw * 0.4, -hh * 0.6, 4, 0, 0, hw * 1.1, '#ff9aa0', '#f0354e', '#a8142f'); c.fill(); out(c, OL, 3.6);
    c.beginPath(); c.moveTo(hw * 0.2, hh - 14); c.quadraticCurveTo(hw * 0.05, -hh * 0.1, hw * 0.44, -hh * 0.14); c.quadraticCurveTo(hw * 0.86, -hh * 0.12, hw * 0.74, hh * 0.42); c.strokeStyle = 'rgba(90,6,26,.65)'; c.lineWidth = 3.4; c.lineCap = 'round'; c.stroke();
    shine(c, -hw * 0.5, -hh * 0.55, hw * 0.24, hh * 0.14, -0.15, 0.7);
    A.star5(c, -hw * 0.28, hh * 0.12, 13, 0.46); c.fillStyle = '#ffe27a'; c.fill(); out(c, OL, 2.4); c.restore();
  }
  function trapdoor(c, p, t, T) {
    var f = p.d.free, hx = f.px, hy = f.py, far = Math.hypot(p.bx - hx, p.by - hy) > Math.hypot(p.ax - hx, p.ay - hy), x = far ? p.bx : p.ax, y = far ? p.by : p.ay, a = Math.atan2(y - hy, x - hx), L = Math.hypot(x - hx, y - hy), k;
    c.save(); c.translate(hx, hy); c.rotate(a); c.fillStyle = K.shadowCol(T); rr(c, 0, -4, L + 6, 22, 6); c.fill();
    rr(c, -4, -p.rc - 1, L + p.rc + 4, p.rc * 2 + 2, 6); c.fillStyle = '#ffcf3a'; c.fill(); c.save(); rr(c, -4, -p.rc - 1, L + p.rc + 4, p.rc * 2 + 2, 6); c.clip(); c.fillStyle = '#3a2f6a'; for (k = 0; k < L + 40; k += 24) { c.beginPath(); c.moveTo(k, p.rc + 2); c.lineTo(k + 11, p.rc + 2); c.lineTo(k + 23, -p.rc - 2); c.lineTo(k + 12, -p.rc - 2); c.closePath(); c.fill(); } c.restore();
    rr(c, -4, -p.rc - 1, L + p.rc + 4, p.rc * 2 + 2, 6); out(c, OL, 3.2); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(2, -p.rc + 1, L, 2.6); c.restore();
    circ(c, hx, hy, 13); c.fillStyle = lg(c, 0, hy - 13, 0, hy + 13, '#c9c4f0', '#5a5296'); c.fill(); out(c, OL, 3.2); circ(c, hx, hy, 4); c.fillStyle = OL; c.fill();
  }
  function turnstile(c, p, t, T) {
    var f = p.d.free, C = f.link ? ['#8fe0ff', '#2f8fe0'] : ['#ffb1c2', '#f0486e'];
    c.lineCap = 'round'; c.beginPath(); c.moveTo(p.ax + 3, p.ay + 7); c.lineTo(p.bx + 3, p.by + 7); c.strokeStyle = K.shadowCol(T); c.lineWidth = p.rc * 2 + 5; c.stroke();
    c.beginPath(); c.moveTo(p.ax, p.ay); c.lineTo(p.bx, p.by); c.strokeStyle = OL; c.lineWidth = p.rc * 2 + 6.4; c.stroke(); c.strokeStyle = C[1]; c.lineWidth = p.rc * 2; c.stroke(); c.strokeStyle = C[0]; c.lineWidth = p.rc * 0.8; c.stroke();
    [[p.ax, p.ay], [p.bx, p.by]].forEach(function (q) { circ(c, q[0], q[1], p.rc + 3); c.fillStyle = '#ffffff'; c.fill(); out(c, OL, 3); circ(c, q[0], q[1], p.rc * 0.45); c.fillStyle = C[1]; c.fill(); });
    circ(c, f.px, f.py, 19); c.fillStyle = rg(c, f.px - 5, f.py - 6, 1, f.px, f.py, 19, '#fff2a8', '#f2a21c'); c.fill(); out(c, OL, 3.4); circ(c, f.px, f.py, 6); c.fillStyle = OL; c.fill();
  }
  function laser(c, p, t) {
    var bk = p.d.blink, on = bk.on == null ? 0.5 : bk.on, live = p.solid !== false, u = p.blinkU || 0, left = (live ? on - u : 1 - u) * bk.T, warn = !live && left < 0.6, k = warn ? 1 - left / 0.6 : 0;
    var dx = p.bx - p.ax, dy = p.by - p.ay, a = Math.atan2(dy, dx);
    c.lineCap = 'butt'; c.beginPath(); c.moveTo(p.ax, p.ay); c.lineTo(p.bx, p.by);
    if (live) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,40,90,.28)'; c.lineWidth = 30 + Math.sin(t * 40) * 3; c.stroke(); c.strokeStyle = 'rgba(255,70,110,.6)'; c.lineWidth = 14; c.stroke(); c.restore();
      c.strokeStyle = '#ff3d66'; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#fff0f4'; c.lineWidth = 3.4; c.stroke();
    } else { c.setLineDash([3, 13]); c.strokeStyle = warn ? 'rgba(255,90,120,' + (0.35 + 0.6 * k).toFixed(2) + ')' : 'rgba(255,255,255,.32)'; c.lineWidth = warn ? 3 + k * 2 : 2.4; c.stroke(); c.setLineDash([]); }
    [[p.ax, p.ay, a], [p.bx, p.by, a + Math.PI]].forEach(function (q) { // the two ends, each with a light: green safe, yellow soon, red on
      c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); rr(c, -24, -15, 30, 30, 7); c.fillStyle = lg(c, 0, -15, 0, 15, '#9a93cc', '#3f376e'); c.fill(); out(c, OL, 3); circ(c, -9, 0, 6); c.fillStyle = live ? '#ff4d6d' : warn ? '#ffd23f' : '#7fffc4'; c.fill(); out(c, OL, 2.2); c.restore();
    });
    if (live) { glow(c, p.ax, p.ay, 34, '#ff4d6d', 0.5); glow(c, p.bx, p.by, 34, '#ff4d6d', 0.5); }
  }

  // ================= round things =================
  function gear(c, p, t, T) {
    var r = p.rc, a = p.mo ? p.mo.ang : 0, w = p.d.rot ? p.d.rot.w : 0, n = Math.round(r / 6.5), fl = cl((p.flash || 0) / 0.25), k;
    c.translate(p.x, p.y); shade(c, T, 0, 0, r);
    c.save(); c.rotate(a);
    still(c, 'gear' + r, r * 2 + 34, r * 2 + 34, function (x) {
      x.beginPath(); for (k = 0; k < n; k++) { var q = k * TAU / n, h = TAU / n; [[0.02, r - 6], [0.14, r + 5], [0.44, r + 5], [0.56, r - 6]].forEach(function (z) { x.lineTo(Math.cos(q + h * z[0]) * z[1], Math.sin(q + h * z[0]) * z[1]); }); } x.closePath();
      x.fillStyle = rg(x, -r * 0.3, -r * 0.4, r * 0.1, 0, 0, r, '#ffe9a8', '#eaae3a', '#a86a14'); x.fill(); out(x, '#4a2c0a', 3.4);
      circ(x, 0, 0, r * 0.72); x.strokeStyle = 'rgba(90,52,8,.4)'; x.lineWidth = 3; x.stroke();
      for (k = 0; k < 5; k++) { var b = k * TAU / 5; circ(x, Math.cos(b) * r * 0.47, Math.sin(b) * r * 0.47, r * 0.15); x.fillStyle = 'rgba(70,40,8,.75)'; x.fill(); x.lineWidth = 2.4; x.strokeStyle = '#4a2c0a'; x.stroke(); }
      circ(x, 0, 0, r * 0.22); x.fillStyle = lg(x, 0, -r * 0.2, 0, r * 0.2, '#ffffff', '#b9b4dc'); x.fill(); out(x, '#4a2c0a', 3);
    }); c.restore();
    shine(c, -r * 0.42, -r * 0.52, r * 0.18, r * 0.09, -0.6, 0.6);
    // which way it turns: two arrows running round the edge
    var dir = w >= 0 ? 1 : -1; for (k = 0; k < 2; k++) { var s = t * 2.4 * dir + k * Math.PI; c.beginPath(); c.arc(0, 0, r + 15, s, s + dir * 0.9, dir < 0); c.lineCap = 'round'; c.strokeStyle = 'rgba(24,14,60,.4)'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke(); var e = s + dir * 0.98; chevron(c, Math.cos(e) * (r + 15), Math.sin(e) * (r + 15), 7, e + dir * Math.PI / 2, '#ffffff', 4); }
    if (fl > 0) glow(c, 0, 0, r * 1.2, '#ffe9a0', fl * 0.4);
  }
  function rock(c, p, t, T) {
    var r = p.rc; if (p.y < -r * 2 || p.y > 720 + r * 2) return;
    c.save(); c.globalAlpha = 0.5; c.lineCap = 'round'; c.strokeStyle = '#ffffff'; c.lineWidth = 4; [-0.6, 0, 0.6].forEach(function (k, i) { c.beginPath(); c.moveTo(p.x + k * r, p.y - r - 12); c.lineTo(p.x + k * r, p.y - r - 34 - (i === 1 ? 22 : 0)); c.stroke(); }); c.restore();
    c.translate(p.x, p.y); shade(c, T, 0, 0, r); c.rotate(p.y * 0.012);
    still(c, 'rock' + r, r * 2 + 16, r * 2 + 16, function (x) {
      x.beginPath(); [1.02, 0.94, 1.04, 0.96, 1.03, 0.92, 1.0, 0.95, 1.04].forEach(function (q, i) { var a = i * TAU / 9; x.lineTo(Math.cos(a) * r * q, Math.sin(a) * r * q); }); x.closePath(); x.fillStyle = rg(x, -r * 0.35, -r * 0.4, 1, 0, 0, r * 1.1, '#d9d4e6', '#9a93b4', '#5d5678'); x.fill(); out(x, '#352f50', 3.4);
      x.strokeStyle = 'rgba(53,47,80,.55)'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(-r * 0.2, -r * 0.7); x.lineTo(r * 0.05, -r * 0.25); x.lineTo(-r * 0.15, r * 0.1); x.moveTo(r * 0.75, r * 0.1); x.lineTo(r * 0.35, r * 0.25); x.lineTo(r * 0.3, r * 0.6); x.stroke(); x.fillStyle = 'rgba(255,255,255,.4)'; ell(x, -r * 0.4, -r * 0.42, r * 0.24, r * 0.13, -0.6); x.fill();
    });
  }
  function hub(c, p, t, T) {
    var r = p.rc, fl = cl((p.flash || 0) / 0.25), k = 1 + Math.sin(t * 60) * fl * 0.06; c.translate(p.x, p.y); shade(c, T, 0, 0, r); c.scale(k, 2 - k);
    circ(c, 0, 0, r); c.fillStyle = rg(c, -r * 0.35, -r * 0.4, 2, 0, 0, r, '#ffd0e4', '#ff72a8', '#d13b78'); c.fill(); out(c, '#7a1d48', 3.6);
    c.save(); c.rotate(t * 0.9); for (var q = 0; q < 6; q++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 0.74, -0.26, 0.26); c.closePath(); c.fillStyle = 'rgba(255,255,255,.42)'; c.fill(); } c.restore();
    A.star5(c, 0, 0, r * 0.36, 0.46); c.fillStyle = '#ffe27a'; c.fill(); out(c, '#7a1d48', 2.8); shine(c, -r * 0.45, -r * 0.55, r * 0.2, r * 0.11, -0.6);
  }
  function jellyfish(c, p, t) {
    var r = p.rc, fl = cl((p.flash || 0) / 0.25), pu = Math.sin(t * 3 + p.i), k; glow(c, p.x, p.y, r * 2.1, '#ff8fe0', 0.3 + fl * 0.4);
    c.translate(p.x, p.y); c.scale(1 + pu * 0.05 + fl * 0.12, 1 - pu * 0.05 + fl * 0.12); c.lineCap = 'round';
    for (k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * r * 0.3, r * 0.3); for (var j = 1; j <= 5; j++) c.lineTo(k * r * 0.32 + Math.sin(t * 4 - j * 0.9 + k) * 5, r * 0.3 + j * 9); c.strokeStyle = 'rgba(80,20,90,.55)'; c.lineWidth = 6; c.stroke(); c.strokeStyle = k % 2 ? '#ffb1ea' : '#d8a6ff'; c.lineWidth = 3.2; c.stroke(); }
    c.beginPath(); c.arc(0, 0, r, Math.PI * 0.94, Math.PI * 0.06); c.quadraticCurveTo(r * 0.7, r * 0.52, r * 0.42, r * 0.28); c.quadraticCurveTo(r * 0.2, r * 0.6, 0, r * 0.32); c.quadraticCurveTo(-r * 0.2, r * 0.6, -r * 0.42, r * 0.28); c.quadraticCurveTo(-r * 0.7, r * 0.52, -r * 0.98, r * 0.18); c.closePath();
    c.fillStyle = rg(c, -r * 0.3, -r * 0.5, 2, 0, 0, r * 1.1, '#fff0fc', '#ff9fe2', '#b04ad0'); c.fill(); out(c, '#5a1a70', 3.2);
    eyes(c, 0, -r * 0.1, r * 0.34, r * 0.15, [0, 0.2], fl > 0.3 ? 1 : 0); c.strokeStyle = '#5a1a70'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, r * 0.08, r * 0.12, 0.2, Math.PI - 0.2); c.stroke(); shine(c, -r * 0.45, -r * 0.55, r * 0.2, r * 0.1, -0.6);
  }
  function pullRings(c, r, range, push, k, t, col) { // rings that run in (it pulls) or out (it pushes)
    c.fillStyle = rg(c, 0, 0, r, 0, 0, range, rgba(col, 0.22 * k), rgba(col, 0)); circ(c, 0, 0, range); c.fill(); c.lineWidth = 2.6; c.setLineDash([7, 10]);
    for (var i = 0; i < 4; i++) { var u = (t * 0.5 + i / 4) % 1, q = r + (range - r) * (push ? u : 1 - u); c.globalAlpha = Math.sin(u * Math.PI) * 0.6 * k; circ(c, 0, 0, q); c.strokeStyle = '#ffffff'; c.stroke(); }
    c.setLineDash([]); c.globalAlpha = 1; circ(c, 0, 0, range); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.stroke();
  }
  function planet(c, p, t, T) {
    var r = p.rc, push = (p.d.strength || 0) < 0, C = push ? ['#c4f4ff', '#4aa8e8', '#1c4f9a'] : ['#ffe0b0', '#f09a5c', '#9a4a3a'], k;
    c.translate(p.x, p.y); pullRings(c, r, p.d.range || 260, push, 1, t, push ? '#7fd0ff' : '#ffb07a');
    c.save(); c.rotate(-0.35); c.beginPath(); c.ellipse(0, 0, r * 1.55, r * 0.36, 0, Math.PI, TAU); c.strokeStyle = OL; c.lineWidth = r * 0.24; c.stroke(); c.strokeStyle = '#ffe9b8'; c.lineWidth = r * 0.15; c.stroke(); c.restore();
    circ(c, 0, 0, r); c.fillStyle = rg(c, -r * 0.4, -r * 0.45, r * 0.05, 0, 0, r * 1.05, C[0], C[1], C[2]); c.fill();
    c.save(); circ(c, 0, 0, r); c.clip(); c.rotate(-0.35); c.fillStyle = rgba(C[2], 0.35); for (k = -2; k <= 2; k++) { rr(c, -r * 1.2 + Math.sin(t * 0.4 + k) * r * 0.2, k * r * 0.36 - r * 0.07, r * 2.4, r * 0.15, 6); c.fill(); } ell(c, ((t * 12) % (r * 3.4)) - r * 1.7, r * 0.3, r * 0.2, r * 0.12); c.fillStyle = rgba(C[0], 0.7); c.fill(); c.restore();
    circ(c, 0, 0, r); out(c, OL, 3.6);
    c.save(); c.rotate(-0.35); c.beginPath(); c.ellipse(0, 0, r * 1.55, r * 0.36, 0, 0, Math.PI); c.strokeStyle = OL; c.lineWidth = r * 0.24; c.stroke(); c.strokeStyle = '#ffe9b8'; c.lineWidth = r * 0.15; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = r * 0.035; c.stroke(); c.restore();
    shine(c, -r * 0.42, -r * 0.52, r * 0.2, r * 0.11, -0.6, 0.6);
  }
  function hole(c, p, t) {
    var h = p.d.hole, R = p.d.range || 260, fl = cl((p.flash || 0) / 0.4), k, j; c.translate(p.x, p.y); pullRings(c, h, R, false, 1, t, '#b07cff');
    glow(c, 0, 0, h * 2.6, '#a45cf0', 0.5 + fl * 0.4); c.save(); c.scale(1, 0.94);
    for (k = 0; k < 3; k++) { c.save(); c.rotate(t * (1.6 + k * 0.5) + k * 2.1); c.beginPath(); for (j = 0; j < 34; j++) { var a = j * 0.2, q = h * (2.05 - j / 34 * 1.15); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.lineCap = 'round'; c.strokeStyle = ['rgba(255,190,110,.75)', 'rgba(200,150,255,.8)', 'rgba(130,220,255,.65)'][k]; c.lineWidth = 6 - k; c.stroke(); c.restore(); }
    c.restore(); circ(c, 0, 0, h); c.fillStyle = rg(c, 0, 0, h * 0.4, 0, 0, h, '#05020f', '#0c0424', '#3a1470'); c.fill(); c.strokeStyle = '#ffd9a0'; c.lineWidth = 3.4; c.stroke();
    for (k = 0; k < 6; k++) { var u = (t * 0.7 + k / 6) % 1, b = k * 1.9 + u * 5, q2 = h + (R * 0.6 - h) * (1 - u); circ(c, Math.cos(b) * q2, Math.sin(b) * q2, 2.6 * (1 - u) + 1); c.fillStyle = 'rgba(255,255,255,' + (0.9 * Math.sin(u * Math.PI)).toFixed(2) + ')'; c.fill(); }
  }
  // a magnet that changes sides: the old picture, with the pull it has now
  function altMagnet(c, p, t, theme) {
    var f = p.gf == null ? 1 : p.gf, q = p._alt || (p._alt = Object.create(p)); q._d = q._d || Object.assign({}, p.d); q._d.strength = (p.d.strength || 4200) * (f || 0.01); q.d = q._d; q.x = p.x; q.y = p.y; q.flash = p.flash;
    c.save(); c.globalAlpha = 0.35 + 0.65 * Math.min(1, Math.abs(f)); old(c, q, t, theme); c.restore();
    var u = ((t / p.d.gust.T + (p.d.gust.ph || 0)) % 0.5 + 0.5) % 0.5 / 0.5; c.beginPath(); c.arc(p.x, p.y, p.rc + 9, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - u)); c.lineCap = 'round'; c.strokeStyle = 'rgba(24,14,60,.45)'; c.lineWidth = 7; c.stroke(); c.strokeStyle = f > 0 ? '#ff8a96' : '#8fd4ff'; c.lineWidth = 4; c.stroke(); // how long until it turns
  }

  // ================= zones =================
  var ZONE = {
    slow: function (c, p, t, T) {
      var d = p.d, x0 = p.x - d.w / 2, y0 = p.y - d.h / 2, k; rr(c, x0, y0, d.w, d.h, 26); c.fillStyle = lg(c, 0, y0, 0, y0 + d.h, 'rgba(176,124,255,.42)', 'rgba(110,90,240,.26)'); c.fill();
      c.save(); rr(c, x0, y0, d.w, d.h, 26); c.clip(); c.lineWidth = 3; for (k = 0; k < 6; k++) { var u = (t * 0.07 + k / 6) % 1; c.globalAlpha = Math.sin(u * Math.PI) * 0.4; ell(c, p.x, p.y, d.w * 0.6 * u, d.h * 0.6 * u); c.strokeStyle = '#e6d2ff'; c.stroke(); }
      c.globalAlpha = 0.5; var cx = p.x, cy = y0 + 62, r = 30; circ(c, cx, cy, r); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke(); c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(t * 0.5) * 19, cy - Math.cos(t * 0.5) * 19); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(t * 0.05) * 12, cy - Math.cos(t * 0.05) * 12); c.stroke(); c.restore();
      c.setLineDash([12, 10]); c.lineDashOffset = -t * 9; rr(c, x0, y0, d.w, d.h, 26); c.strokeStyle = 'rgba(230,210,255,.8)'; c.lineWidth = 3; c.stroke(); c.setLineDash([]);
    },
    candy: function (c, p, t) {
      var d = p.d, r = seeded(p.i * 19 + 3), k, n = Math.round(d.w * d.h / 1900); c.translate(p.x, p.y);
      for (var pass = 0; pass < 2; pass++) { r = seeded(p.i * 19 + 3); for (k = 0; k < n; k++) { var a = k * 2.4, q = Math.sqrt((k + 0.5) / n), x = Math.cos(a) * q * d.w * 0.4, y = Math.sin(a) * q * d.h * 0.4 + Math.sin(t * 1.3 + k) * 2.5, R = 24 + r() * 14; circ(c, x, y, R + (pass ? 0 : 3.4)); c.fillStyle = pass ? rgba(['#ffd0e8', '#ffc0e0', '#e8d2ff', '#ffe2f2'][k % 4], 0.8) : 'rgba(190,90,150,.35)'; c.fill(); } }
      c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; for (k = 0; k < 4; k++) { var bx = (r() - 0.5) * d.w * 0.5, by = (r() - 0.5) * d.h * 0.6; c.beginPath(); c.arc(bx, by, 13, Math.PI * 1.05, Math.PI * 1.6); c.stroke(); }
    },
    geyser: function (c, p, t, T, theme) {
      var d = p.d, f = p.gf == null ? 1 : p.gf, bot = p.y + d.h / 2, top = bot - d.h * f, x = p.x, w = d.w * 0.46, k, u; var C = theme === 'lime' ? ['#e9fff8', '#94e8d8', '#3fb8ac'] : ['#f2feff', '#8fe4f6', '#2fa6d0'];
      if (f > 0.02) {
        c.save(); c.globalAlpha = 0.86; c.beginPath(); c.moveTo(x - w * 0.62, bot + 40); for (k = 0; k <= 10; k++) c.lineTo(x - w * (0.62 + 0.3 * k / 10) + Math.sin(t * 16 - k * 0.8) * 4, bot - (bot - top) * k / 10); for (k = 10; k >= 0; k--) c.lineTo(x + w * (0.62 + 0.3 * k / 10) + Math.sin(t * 15 - k * 0.9 + 2) * 4, bot - (bot - top) * k / 10); c.lineTo(x + w * 0.62, bot + 40); c.closePath();
        c.fillStyle = lg(c, 0, top, 0, bot, rgba(C[0], 0.85), rgba(C[1], 0.75), rgba(C[2], 0.85)); c.fill(); c.lineWidth = 3; c.strokeStyle = rgba(C[2], 0.8); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineCap = 'round'; for (k = 0; k < 7; k++) { u = (t * 1.9 + k * 0.143) % 1; var y = bot - (bot - top) * u, xx = x + Math.sin(k * 2.7) * w * 0.55; c.lineWidth = 3 + (k % 2) * 2; c.beginPath(); c.moveTo(xx, y); c.lineTo(xx, y + 34 * f); c.stroke(); }
        for (k = 0; k < 9; k++) { var a = k * 0.7 - 2.8, q = 13 + (k % 3) * 5; circ(c, x + Math.sin(a) * w * 1.15 + Math.sin(t * 9 + k) * 4, top + 6 + Math.cos(a) * 5 + Math.sin(t * 11 + k * 2) * 5, q); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill(); }
        c.restore();
      }
      // it bubbles before it shoots up
      for (k = 0; k < 6; k++) { u = (t * 1.6 + k / 6) % 1; c.globalAlpha = (1 - u) * 0.95; circ(c, x + Math.sin(k * 2.2) * w * 0.7, 662 - u * 26, 4 + (k % 3) * 2.4); c.fillStyle = '#ffffff'; c.fill(); } c.globalAlpha = 1;
      c.save(); c.globalAlpha = 0.3; c.setLineDash([8, 12]); c.beginPath(); c.moveTo(x - d.w / 2, bot - d.h); c.lineTo(x - d.w / 2, 660); c.moveTo(x + d.w / 2, bot - d.h); c.lineTo(x + d.w / 2, 660); c.strokeStyle = '#ffffff'; c.lineWidth = 2.6; c.stroke(); c.restore();
    },
    bubbles: function (c, p, t) {
      var d = p.d, f = p.gf == null ? 1 : p.gf, r = seeded(p.i * 7 + 11), k; c.save(); c.globalAlpha = 0.16 + 0.24 * f; rr(c, p.x - d.w / 2, p.y - d.h / 2, d.w, d.h, 40); c.fillStyle = '#bff4ff'; c.fill(); c.restore();
      for (k = 0; k < 26; k++) { var x = p.x + (r() - 0.5) * d.w * 0.86, sp = 0.28 + r() * 0.3, u = (t * sp + r()) % 1, q = 4 + r() * 8; c.globalAlpha = (0.25 + 0.7 * f) * Math.sin(u * Math.PI); circ(c, x + Math.sin(t * 3 + k) * 5, p.y + d.h / 2 - u * d.h, q); c.strokeStyle = '#eafcff'; c.lineWidth = 2.4; c.stroke(); circ(c, x + Math.sin(t * 3 + k) * 5 - q * 0.3, p.y + d.h / 2 - u * d.h - q * 0.3, q * 0.22); c.fillStyle = '#ffffff'; c.fill(); } c.globalAlpha = 1;
    },
    beam: function (c, p, t) {
      var d = p.d, x = p.x, y0 = p.y - d.h / 2, y1 = p.y + d.h / 2, w = d.w / 2, k; c.beginPath(); c.moveTo(x - w * 0.42, y0); c.lineTo(x + w * 0.42, y0); c.lineTo(x + w * 1.1, y1); c.lineTo(x - w * 1.1, y1); c.closePath(); c.fillStyle = lg(c, 0, y0, 0, y1, 'rgba(160,255,240,.72)', 'rgba(130,240,255,.34)', 'rgba(130,240,255,.06)'); c.fill();
      c.save(); c.clip(); for (k = 0; k < 6; k++) { var u = (t * 0.55 + k / 6) % 1, y = y1 - (y1 - y0) * u; c.globalAlpha = Math.sin(u * Math.PI) * 0.85; ell(c, x, y, w * (1.1 - 0.68 * u), 11 - 5 * u); c.strokeStyle = '#ffffff'; c.lineWidth = 3.4; c.stroke(); } c.restore();
    },
    // the whole court: gravity turns over. Big arrows show which way is down now, and turn just before it changes
    flipall: function (c, p, t) {
      var bk = p.d.blink, on = bk.on == null ? 0.5 : bk.on, up = p.solid !== false, u = p.blinkU || 0, left = (up ? on - u : 1 - u) * bk.T, k, j;
      if (up) { c.fillStyle = lg(c, 0, -200, 0, 920, 'rgba(255,110,210,.24)', 'rgba(140,110,255,.16)'); c.fillRect(-900, -400, 3100, 1600); }
      var s = left < 0.35 ? cl(1 - left / 0.35) : 0, a = (up ? -Math.PI / 2 : Math.PI / 2) + s * Math.PI * (up ? 1 : -1);
      [300, 980].forEach(function (x) { for (k = 0; k < 3; k++) { var q = ((t * 0.55 + k / 3) % 1) * 2 - 1; c.globalAlpha = (1 - Math.abs(q)) * 0.6; chevron(c, x + Math.cos(a) * q * 64, 330 + Math.sin(a) * q * 64, 24, a, left < 0.8 && Math.floor(t * 10) % 2 ? '#ffe14d' : '#ffffff', 9); } });
      c.globalAlpha = 1;
      [300, 980].forEach(function (x) { c.beginPath(); c.arc(x, 330, 92, -Math.PI / 2, -Math.PI / 2 + TAU * left / ((up ? on : 1 - on) * bk.T)); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 6; c.stroke(); });
      var r = seeded(5); c.fillStyle = 'rgba(255,255,255,.55)'; for (j = 0; j < 26; j++) { var sx = r() * 1280, ph = r(), sp = 0.1 + r() * 0.12, v = ((ph + t * sp * (up ? -1 : 1)) % 1 + 1) % 1; circ(c, sx, v * 760 - 20, 1.6 + r() * 2.2); c.fill(); }
    }
  };

  // ================= who draws what =================
  A.part = function (c, p, t, theme) {
    if (!p.alive) return;
    var d = p.d || {}, T = K.T_(theme), f, L = d.look;
    if (p.t === 'zone') { f = ZONE[L]; if (!f) return old(c, p, t, theme); c.save(); f(c, p, t, T, theme); c.restore(); return; }
    if (p.t === 'ring') return ringHalf(c, p, t, T, false);
    if (p.t === 'pipe') { c.save(); pipeBack(c, p, t, T); c.restore(); return; }
    if (p.t === 'bubble') { c.save(); bubbleBack(c, p, t); c.restore(); return; }
    f = p.t === 'sizer' ? sizer : p.t === 'split' ? splitter : p.t === 'carry' ? eagle : p.t === 'lamp' ? lamp : p.t === 'star' ? starDraw : p.t === 'boss' ? boss
      : p.mat === 'gear' ? gear : L === 'rock' ? rock : L === 'hub' ? hub : L === 'jellyfish' ? jellyfish : L === 'planet' ? planet : p.t === 'magnet' && d.hole ? hole
      : p.mat === 'glove' ? glove : p.mat === 'flap' ? trapdoor : L === 'turn' ? turnstile : L === 'laser' ? laser : null;
    if (f) { c.save(); f(c, p, t, T, theme); c.restore(); return; }
    if (p.t === 'magnet' && d.gust && d.gust.alt) return altMagnet(c, p, t, theme);
    f = p.t === 'box' && (LOOK[L] || MATS[p.mat]);
    if (f) {
      if (UNDER[L]) { c.save(); UNDER[L](c, p, t, T); c.restore(); }
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); f(c, p, t, T, p.hw, p.hh, d); c.restore();
      if (OVER[L]) { c.save(); OVER[L](c, p, t, T); c.restore(); }
      return;
    }
    old(c, p, t, theme);
    if (d.timed && p.left > 0) { // a gate that shuts again: how long it stays open
      c.save(); c.beginPath(); c.arc(p.x, p.y - p.hh - 34, 15, 0, TAU); c.fillStyle = 'rgba(16,10,42,.75)'; c.fill(); c.beginPath(); c.arc(p.x, p.y - p.hh - 34, 10, -Math.PI / 2, -Math.PI / 2 + TAU * p.left); c.strokeStyle = p.left < 0.35 ? '#ff6f61' : '#7fffc4'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); c.restore();
    }
  };
  // what lies over the balls
  A.partFront = function (c, p, t, theme) {
    if (!p.alive) return;
    var T = K.T_(theme);
    if (p.t === 'ring') ringHalf(c, p, t, T, true);
    else if (p.t === 'pipe') { c.save(); pipeFront(c, p, t, T); c.restore(); }
    else if (p.t === 'bubble') { c.save(); bubbleFront(c, p, t); c.restore(); }
    else if (p.t === 'carry') claws(c, p, t);
  };
  // the wheel two players ride on (their cabins are parts that move along it), behind everything
  A.bigWheel = function (c, w, t, theme) {
    var cab = null, i; for (i = 0; i < w.parts.length; i++) if (w.parts[i].d.look === 'cabin') { cab = w.parts[i]; break; } if (!cab) return;
    var T = K.T_(theme), m = cab.d.move, cx = cab.cx, cy = cab.cy + 10, rx = m.dx, ry = m.dy, ph = TAU * (t / m.T + (m.ph || 0)), k, a;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(cx - 210, 740); c.lineTo(cx, cy); c.lineTo(cx + 210, 740); c.strokeStyle = T.ol; c.lineWidth = 15; c.stroke(); c.strokeStyle = '#7a72c8'; c.lineWidth = 8; c.stroke();
    for (k = 0; k < 12; k++) { a = ph + k * TAU / 12; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); c.strokeStyle = 'rgba(20,12,56,.6)'; c.lineWidth = 6; c.stroke(); c.strokeStyle = 'rgba(190,175,255,.75)'; c.lineWidth = 2.4; c.stroke(); }
    [1, 0.86].forEach(function (f, j) { c.beginPath(); c.ellipse(cx, cy, rx * f, ry * f, 0, 0, TAU); c.strokeStyle = T.ol; c.lineWidth = j ? 8 : 13; c.stroke(); c.strokeStyle = j ? '#ffb3cf' : '#ff7aa8'; c.lineWidth = j ? 3.4 : 7; c.stroke(); });
    for (k = 0; k < 28; k++) { a = ph + k * TAU / 28; var on = (Math.floor(t * 5) + k) % 3 === 0; circ(c, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, on ? 6 : 4.4); c.fillStyle = on ? '#fff6b0' : '#ffffff'; c.fill(); if (on) glow(c, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 20, '#ffe27a', 0.45); }
    c.restore();
  };
  A.soap = soap; A.miniBall = miniBall; A.glowAt = glow; A.chevron = chevron; A.eyes = eyes;
})(window.BHA);
