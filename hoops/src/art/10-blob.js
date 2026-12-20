/* Boing Hoops art, part 2: the six blobs. blob(c, id, x, y, st) draws one standing at (x, y) = its feet.
   st: mood (idle|hold|throw|happy|sad|dizzy|surprised|worried|proud), t (seconds, drives the idle motion), sq (squash, -1..1),
   hop (px above the ground), look [x, y] (where the eyes point, -1..1), blink, facing (1 right, -1 left), hold + pow (charging),
   holding + bx, by (the held ball's centre in the blob's own units: the arms reach for it), ear (a spring angle for ears and leaves),
   lean (radians), bot (wears the computer's visor), fire (0..1, the flame of a winning streak), p (0 or 1, keeps two blobs out of step),
   tight (portraits: raised arms stay close to the body). */
(function (A) {
  'use strict';
  var TAU = A.TAU, INK = A.INK, ell = A.ell, circ = A.circ, rr = A.rr, rgba = A.rgba, mix = A.mix;
  var EYE = '#2a1d3f';

  function bodyPath(c, w, h) {
    c.beginPath();
    c.moveTo(-w * 0.82, 0);
    c.bezierCurveTo(-w * 1.09, 0, -w * 1.07, -h * 0.52, -w * 0.85, -h * 0.8);
    c.bezierCurveTo(-w * 0.62, -h * 1.05, w * 0.62, -h * 1.05, w * 0.85, -h * 0.8);
    c.bezierCurveTo(w * 1.07, -h * 0.52, w * 1.09, 0, w * 0.82, 0);
    c.quadraticCurveTo(0, h * 0.06, -w * 0.82, 0);
    c.closePath();
  }

  function blob(c, id, x, y, st) {
    st = st || {};
    var C = A.char(id), mood = st.mood || 'idle', t = st.t || 0, hop = st.hop || 0, pi = st.p || 0, face = st.facing || 1;
    var pow = st.hold ? (st.pow || 0) : 0;
    var breath = (mood === 'idle' || mood === 'worried') && !st.hold ? Math.sin(t * 3.1 + pi * 1.7) * 0.035 : 0;
    if (mood === 'happy') breath = -Math.abs(Math.sin(t * 9)) * 0.12;
    if (mood === 'sad') breath = 0.06 + Math.sin(t * 2) * 0.02;
    var s = (st.sq || 0) + breath;
    var w = 34 * (1 + s * 0.22), h = 56 * (1 - s * 0.28);
    c.save(); c.translate(x, y);
    // soft shadow on the ground (stays there while hopping)
    var shk = Math.max(0.3, 1 - hop / 220);
    var sg = c.createRadialGradient(0, 2, 2, 0, 2, w * 1.25 * shk);
    sg.addColorStop(0, 'rgba(25,16,50,.34)'); sg.addColorStop(1, 'rgba(25,16,50,0)');
    c.fillStyle = sg; ell(c, 0, 2, w * 1.25 * shk, 7 * shk); c.fill();
    c.translate(0, -hop);
    if (pow > 0) c.translate(Math.sin(t * 61) * pow * 1.4, 0); // trembling with effort
    if (mood === 'dizzy') c.rotate(Math.sin(t * 11) * 0.08);
    if (st.lean) c.rotate(st.lean);
    if (st.fire) flame(c, w, h, t, st.fire);
    // feet
    [-1, 1].forEach(function (k) {
      var fx = k * w * 0.47, lift = mood === 'happy' ? Math.max(0, Math.sin(t * 9 + k)) * 3 : 0;
      ell(c, fx, -2 - lift, 10.5, 6); c.fillStyle = C.c2; c.fill(); A.stroke(c, C.ol, 2.8);
      ell(c, fx - 2, -4 - lift, 4, 1.8); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
    });
    accBack(c, C, w, h, t, st);
    // body with soft light from the upper left
    bodyPath(c, w, h);
    var g = c.createLinearGradient(0, -h, 0, 0);
    g.addColorStop(0, C.c3); g.addColorStop(0.36, C.c); g.addColorStop(1, C.c2);
    c.fillStyle = g; c.fill();
    c.save(); bodyPath(c, w, h); c.clip();
    var side = c.createRadialGradient(w * 0.95, -h * 0.3, 2, w * 0.95, -h * 0.3, w * 1.15);
    side.addColorStop(0, rgba(C.ol, 0.2)); side.addColorStop(1, rgba(C.ol, 0)); c.fillStyle = side; c.fillRect(-w * 1.3, -h * 1.2, w * 2.6, h * 1.3);
    var lit = c.createRadialGradient(-w * 0.42, -h * 0.8, 1, -w * 0.42, -h * 0.8, w * 0.95);
    lit.addColorStop(0, 'rgba(255,255,255,.42)'); lit.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = lit; c.fillRect(-w * 1.3, -h * 1.2, w * 2.6, h * 1.3);
    var ao = c.createLinearGradient(0, -h * 0.28, 0, 2);
    ao.addColorStop(0, rgba(C.ol, 0)); ao.addColorStop(1, rgba(C.ol, 0.26)); c.fillStyle = ao; c.fillRect(-w * 1.3, -h * 0.3, w * 2.6, h * 0.35);
    // a light rim along the far edge
    c.translate(-2.2, 2.2); bodyPath(c, w, h); c.translate(2.2, -2.2); c.lineWidth = 3; c.strokeStyle = rgba('#ffffff', 0.32); c.stroke();
    accClipped(c, C, w, h, t, st);
    c.restore();
    bodyPath(c, w, h); A.stroke(c, C.ol, 3.2);
    // gloss
    c.fillStyle = 'rgba(255,255,255,.88)'; ell(c, -w * 0.5, -h * 0.75, w * 0.17, h * 0.072, -0.62); c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)'; circ(c, -w * 0.25, -h * 0.87, 2.3); c.fill();
    faceDraw(c, C, w, h, st, mood, t, pow);
    accFront(c, C, w, h, t, st);
    if (st.bot) botGear(c, C, w, h, t);
    arms(c, C, w, h, st, mood, t, face, pi, pow);
    if (pow > 0.72) sweat(c, w, h, t, face);
    c.restore();
  }

  // the flame behind a blob on a winning streak
  function flame(c, w, h, t, k) {
    c.save();
    for (var i = 0; i < 7; i++) {
      var a = -Math.PI / 2 + (i - 3) * 0.36, fl = (0.75 + 0.25 * Math.sin(t * 13 + i * 2.1)) * k;
      var bx = Math.cos(a) * w * 0.78, by = -h * 0.5 + Math.sin(a) * h * 0.6, len = (26 + (i % 2) * 12) * fl;
      var tip = [bx + Math.cos(a) * len + Math.sin(t * 9 + i) * 4, by + Math.sin(a) * len - 8 * fl];
      var g = c.createLinearGradient(bx, by, tip[0], tip[1]);
      g.addColorStop(0, 'rgba(255,200,70,.95)'); g.addColorStop(0.55, 'rgba(255,110,40,.7)'); g.addColorStop(1, 'rgba(255,60,30,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(bx - Math.sin(a) * 9, by + Math.cos(a) * 9);
      c.quadraticCurveTo(tip[0] - Math.sin(a) * 6, tip[1] + Math.cos(a) * 6, tip[0], tip[1]);
      c.quadraticCurveTo(tip[0] + Math.sin(a) * 6, tip[1] - Math.cos(a) * 6, bx + Math.sin(a) * 9, by - Math.cos(a) * 9); c.closePath(); c.fill();
    }
    c.restore();
  }

  function sweat(c, w, h, t, face) {
    var sx = -face * (w * 0.78), sy = -h * 0.88 + ((t * 40) % 10);
    c.beginPath(); c.moveTo(sx, sy - 7); c.quadraticCurveTo(sx + 5, sy + 1, sx, sy + 3); c.quadraticCurveTo(sx - 5, sy + 1, sx, sy - 7);
    c.fillStyle = '#9fe0ff'; c.fill(); A.stroke(c, '#2a5a8a', 1.8);
    c.fillStyle = '#fff'; circ(c, sx - 1.2, sy - 0.5, 1); c.fill();
  }

  function accBack(c, C, w, h, t, st) {
    var a = C.acc, e = st.ear || 0, wig = Math.sin(t * 2.3 + (st.p || 0)) * 0.05 - (st.sq || 0) * 0.15 + e;
    if (a === 'cat') {
      [-1, 1].forEach(function (k) {
        c.save(); c.translate(k * w * 0.56, -h * 0.8); c.rotate(k * (0.3 + wig));
        c.beginPath(); c.moveTo(-11, 7); c.quadraticCurveTo(-6, -14, 0, -21); c.quadraticCurveTo(6, -14, 11, 7); c.closePath();
        var g = c.createLinearGradient(0, -21, 0, 7); g.addColorStop(0, C.c); g.addColorStop(1, C.c2); c.fillStyle = g; c.fill(); A.stroke(c, C.ol, 3.2);
        c.beginPath(); c.moveTo(-5.5, 4); c.quadraticCurveTo(-2, -8, 0.5, -13); c.quadraticCurveTo(3.5, -8, 6, 4); c.closePath(); c.fillStyle = '#ffa3b6'; c.fill();
        c.restore();
      });
    } else if (a === 'bunny') {
      [-1, 1].forEach(function (k) {
        var flop = k > 0 ? 0.32 + Math.sin(t * 3 + 1) * 0.06 + e * 1.4 : 0;
        c.save(); c.translate(k * w * 0.34, -h * 0.88); c.rotate(k * (0.14 + wig) + flop);
        ell(c, 0, -18, 9, 21); var g = c.createLinearGradient(0, -39, 0, 3); g.addColorStop(0, C.c3); g.addColorStop(0.5, C.c); g.addColorStop(1, C.c2); c.fillStyle = g; c.fill(); A.stroke(c, C.ol, 3.2);
        ell(c, 0, -17, 4.2, 14.5); c.fillStyle = '#ffb2d0'; c.fill();
        c.restore();
      });
    } else if (a === 'bear') {
      [-1, 1].forEach(function (k) {
        c.save(); c.translate(k * w * 0.66, -h * 0.84); c.rotate(k * wig * 0.6);
        circ(c, 0, 0, 11); c.fillStyle = C.c; c.fill(); A.stroke(c, C.ol, 3.2);
        circ(c, 0, 0, 5.8); c.fillStyle = C.c3; c.fill();
        c.restore();
      });
    }
  }
  function accClipped(c, C, w, h, t, st) {
    if (C.acc === 'bear') { // red sweatband: it is a basketball player
      var by = -h * 0.9;
      c.fillStyle = '#ff4f5e'; c.fillRect(-w * 1.2, by, w * 2.4, 10);
      c.fillStyle = '#ffffff'; c.fillRect(-w * 1.2, by + 3.6, w * 2.4, 2.6);
      c.strokeStyle = C.ol; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(-w * 1.2, by); c.lineTo(w * 1.2, by); c.moveTo(-w * 1.2, by + 10); c.lineTo(w * 1.2, by + 10); c.stroke();
      // a lighter muzzle
      c.fillStyle = 'rgba(255,240,222,.55)'; ell(c, 0, -h * 0.3, w * 0.42, h * 0.16); c.fill();
    }
    if (C.acc === 'cat') { // tabby stripes on the forehead
      c.strokeStyle = C.c2; c.lineWidth = 3.2; c.lineCap = 'round';
      [-8, 0, 8].forEach(function (dx, i) { c.beginPath(); c.moveTo(dx, -h * 1.01); c.lineTo(dx * 0.82, -h * (i === 1 ? 0.83 : 0.87)); c.stroke(); });
      [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(k * w * 1.02, -h * 0.5); c.lineTo(k * w * 0.82, -h * 0.47); c.moveTo(k * w * 1.02, -h * 0.38); c.lineTo(k * w * 0.84, -h * 0.4); c.stroke(); });
    }
    if (C.acc === 'peach') { // a ripe blush on one side and the crease
      var g = c.createRadialGradient(w * 0.5, -h * 0.62, 2, w * 0.5, -h * 0.62, w);
      g.addColorStop(0, 'rgba(255,70,110,.34)'); g.addColorStop(1, 'rgba(255,70,110,0)'); c.fillStyle = g; c.fillRect(-w * 1.2, -h * 1.1, w * 2.4, h * 1.1);
      c.strokeStyle = rgba(C.ol, 0.35); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-2, -h * 1.0); c.quadraticCurveTo(-7, -h * 0.86, -4, -h * 0.7); c.stroke();
    }
    if (C.acc === 'bird') { c.fillStyle = 'rgba(255,255,255,.62)'; ell(c, 0, -h * 0.12, w * 0.55, h * 0.26); c.fill(); }
    if (C.acc === 'sprout') {
      c.fillStyle = 'rgba(12,100,72,.32)';
      [[-w * 0.7, -h * 0.3], [-w * 0.56, -h * 0.22], [-w * 0.76, -h * 0.18], [w * 0.7, -h * 0.3], [w * 0.58, -h * 0.21]].forEach(function (p) { circ(c, p[0], p[1], 1.8); c.fill(); });
    }
  }
  function accFront(c, C, w, h, t, st) {
    var a = C.acc, e = st.ear || 0, sway = Math.sin(t * 2.6 + (st.p || 0)) * 0.16 + (st.hop ? -0.2 : 0) + e * 1.6;
    if (a === 'sprout') {
      c.save(); c.translate(0, -h * 0.97); c.rotate(sway);
      c.strokeStyle = C.ol; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 3); c.quadraticCurveTo(1.5, -6, 0, -12); c.stroke();
      c.strokeStyle = '#2fae6a'; c.lineWidth = 3; c.stroke();
      [-1, 1].forEach(function (k) {
        c.save(); c.translate(0, -11); c.rotate(k * (0.55 + Math.sin(t * 3.4 + k) * 0.08));
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(k * 8, -12, k * 18, -4); c.quadraticCurveTo(k * 9, 4, 0, 0); c.closePath();
        var g = c.createLinearGradient(0, -10, k * 18, 0); g.addColorStop(0, '#8ff0a6'); g.addColorStop(1, '#3fbf6a'); c.fillStyle = g; c.fill(); A.stroke(c, C.ol, 2.8);
        c.strokeStyle = 'rgba(12,76,50,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(k * 2, -1); c.lineTo(k * 12, -4); c.stroke();
        c.restore();
      });
      c.restore();
    } else if (a === 'peach') {
      c.save(); c.translate(0, -h * 0.97); c.rotate(sway * 0.5);
      c.strokeStyle = C.ol; c.lineWidth = 3.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 1); c.lineTo(1, -7); c.stroke();
      c.translate(1, -5); c.rotate(-0.3 + sway * 0.4);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(7, -13, 20, -9); c.quadraticCurveTo(11, 3, 0, 0); c.closePath();
      var g = c.createLinearGradient(0, -10, 20, 0); g.addColorStop(0, '#9be68a'); g.addColorStop(1, '#46b35a'); c.fillStyle = g; c.fill(); A.stroke(c, C.ol, 2.6);
      c.restore();
    } else if (a === 'bird') {
      c.save(); c.translate(-2, -h * 0.95); c.rotate(sway * 0.7);
      [[-0.55, 13], [0, 19], [0.5, 12]].forEach(function (f) {
        c.save(); c.rotate(f[0]); c.beginPath(); c.moveTo(-4.8, 3); c.quadraticCurveTo(-4.8, -f[1] * 0.7, 0, -f[1]); c.quadraticCurveTo(4.8, -f[1] * 0.7, 4.8, 3); c.closePath();
        c.fillStyle = C.c2; c.fill(); A.stroke(c, C.ol, 2.6); c.restore();
      });
      c.restore();
    }
  }
  function botGear(c, C, w, h, t) {
    c.save();
    c.strokeStyle = C.ol; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(w * 0.28, -h * 0.97); c.quadraticCurveTo(w * 0.52, -h * 1.15, w * 0.44, -h * 1.32); c.stroke();
    var on = Math.sin(t * 6) > 0;
    if (on) { var g = c.createRadialGradient(w * 0.44, -h * 1.32, 1, w * 0.44, -h * 1.32, 14); g.addColorStop(0, 'rgba(255,90,95,.6)'); g.addColorStop(1, 'rgba(255,90,95,0)'); c.fillStyle = g; circ(c, w * 0.44, -h * 1.32, 14); c.fill(); }
    circ(c, w * 0.44, -h * 1.32, 5); c.fillStyle = on ? '#ff5a5f' : '#ffa0a2'; c.fill(); A.stroke(c, C.ol, 2.6);
    c.restore();
  }

  function eyeOpen(c, x0, y0, k, lk, big) {
    var rx = 4.9 * k * (big || 1), ry = 6.8 * k * (big || 1);
    var g = c.createLinearGradient(0, y0 - ry, 0, y0 + ry); g.addColorStop(0, '#120b24'); g.addColorStop(1, '#3d2c63');
    ell(c, x0, y0, rx, ry); c.fillStyle = g; c.fill();
    c.fillStyle = '#fff'; circ(c, x0 - 1.5 * k + lk[0] * 0.8, y0 - 2.6 * k, 2.1 * k); c.fill();
    circ(c, x0 + 1.7 * k, y0 + 2.8 * k, 0.95 * k); c.fill();
  }
  function faceDraw(c, C, w, h, st, mood, t, pow) {
    var lk = st.look || [0, 0], lx = lk[0] * 2.8, ly = lk[1] * 2.2;
    var fy = -h * 0.5 + ly * 0.4, ex = w * 0.36, k = Math.min(1.15, w / 34);
    c.save(); c.translate(lx * 0.6, 0);
    // cheeks
    var bl = 0.3 + pow * 0.4 + (mood === 'happy' || mood === 'proud' ? 0.15 : 0);
    [-1, 1].forEach(function (sd) {
      var g = c.createRadialGradient(sd * w * 0.62, fy + 8.5, 0.5, sd * w * 0.62, fy + 8.5, 8);
      g.addColorStop(0, 'rgba(255,86,120,' + bl.toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,86,120,0)');
      c.fillStyle = g; ell(c, sd * w * 0.62, fy + 8.5, 8, 5); c.fill();
    });
    c.strokeStyle = EYE; c.fillStyle = EYE; c.lineCap = 'round'; c.lineJoin = 'round';
    var em = mood;
    if (st.bot) em = 'bot';
    else if (st.hold && (mood === 'idle' || mood === 'worried')) em = 'hold';
    if (st.blink && (em === 'idle' || em === 'hold' || em === 'worried')) em = em === 'hold' ? 'holdBlink' : 'blink';
    if (em === 'bot') {
      rr(c, -w * 0.82, fy - 9.5, w * 1.64, 18, 9); var vg = c.createLinearGradient(0, fy - 9, 0, fy + 9); vg.addColorStop(0, '#3b3270'); vg.addColorStop(1, '#17122f'); c.fillStyle = vg; c.fill(); A.stroke(c, C.ol, 2.8);
      var bl2 = Math.sin(t * 2.2) > 0.96 ? 0.25 : 1;
      c.fillStyle = '#6ff7ff'; rr(c, -ex - 4 + lx * 0.5, fy - 4 * bl2, 8, 8 * bl2, 3); c.fill(); rr(c, ex - 4 + lx * 0.5, fy - 4 * bl2, 8, 8 * bl2, 3); c.fill();
      c.save(); rr(c, -w * 0.82, fy - 9.5, w * 1.64, 18, 9); c.clip(); c.fillStyle = 'rgba(255,255,255,.16)'; var sx = ((t * 60) % (w * 3)) - w * 1.5; c.fillRect(sx, fy - 10, 7, 20); c.restore();
      c.strokeStyle = EYE; c.lineWidth = 2.8; c.beginPath();
      if (mood === 'happy' || mood === 'proud') c.arc(0, fy + 11, 5, 0.2, Math.PI - 0.2); else if (mood === 'sad') c.arc(0, fy + 17, 5, Math.PI + 0.4, -0.4); else { c.moveTo(-4, fy + 13); c.lineTo(4, fy + 13); }
      c.stroke();
      c.restore(); return;
    }
    [-1, 1].forEach(function (sd) {
      var x0 = sd * ex + lx * 0.5, y0 = fy;
      c.lineWidth = 3.2; c.strokeStyle = EYE; c.fillStyle = EYE;
      if (em === 'happy' || em === 'proud' && false) { c.beginPath(); c.arc(x0, y0 + 3, 5.4 * k, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else if (em === 'proud') { // pleased, eyes half shut
        c.beginPath(); c.moveTo(x0 - 5, y0); c.quadraticCurveTo(x0, y0 - 3.5, x0 + 5, y0); c.stroke();
        ell(c, x0, y0 + 1.8, 4.2 * k, 2.6 * k); c.fill();
      }
      else if (em === 'throw') { c.beginPath(); c.moveTo(x0 - sd * 4.8, y0 - 5.4); c.lineTo(x0 + sd * 3.2, y0); c.lineTo(x0 - sd * 4.8, y0 + 5.4); c.stroke(); }
      else if (em === 'blink') { c.beginPath(); c.moveTo(x0 - 4.8, y0 + 1); c.quadraticCurveTo(x0, y0 + 3.8, x0 + 4.8, y0 + 1); c.stroke(); }
      else if (em === 'holdBlink') { c.beginPath(); c.moveTo(x0 - 4.8, y0 + 1); c.lineTo(x0 + 4.8, y0 + 1); c.stroke(); }
      else if (em === 'dizzy') {
        c.lineWidth = 2.2; c.beginPath();
        for (var i = 0; i < 26; i++) { var a = i * 0.55 + t * 9 * sd, r = i * 0.25; c.lineTo(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r); }
        c.stroke();
      } else if (em === 'surprised') {
        ell(c, x0, y0, 5.6 * k, 7.2 * k); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.4; c.stroke();
        circ(c, x0 + lk[0] * 1.2, y0 + lk[1] * 1.2, 2.7 * k); c.fillStyle = EYE; c.fill();
      } else {
        var sad = em === 'sad', wor = em === 'worried';
        eyeOpen(c, x0, y0 + (sad ? 1.5 : 0), k, lk, em === 'hold' ? 0.88 : 1);
        c.strokeStyle = EYE; c.lineWidth = 2.8;
        if (em === 'hold') { c.beginPath(); c.moveTo(x0 + sd * 6.5, y0 - 12.5); c.lineTo(x0 - sd * 3.5, y0 - 8.5); c.stroke(); }
        if (sad || wor) { c.beginPath(); c.moveTo(x0 + sd * 6, y0 - 8); c.lineTo(x0 - sd * 2.5, y0 - 12); c.stroke(); }
      }
    });
    if (em === 'sad') { // a tear
      var ty = fy + 7 + ((t * 30) % 14);
      c.fillStyle = '#86d4ff'; c.beginPath(); c.moveTo(ex + 4, ty - 5); c.quadraticCurveTo(ex + 8.5, ty + 1, ex + 4, ty + 2.8); c.quadraticCurveTo(ex - 0.5, ty + 1, ex + 4, ty - 5); c.fill();
      A.stroke(c, '#2a5a8a', 1.5);
    }
    var my = fy + 9.5;
    c.strokeStyle = EYE; c.fillStyle = EYE; c.lineWidth = 2.8;
    if (C.acc === 'bird') { // a beak, open when shouting
      var open = em === 'happy' || em === 'throw' || em === 'surprised' ? 4.5 : 0;
      var bg = c.createLinearGradient(0, my - 7, 0, my + 3); bg.addColorStop(0, '#ffd166'); bg.addColorStop(1, '#ff9f1c');
      c.fillStyle = bg; c.beginPath(); c.moveTo(-6.5, my - 3); c.quadraticCurveTo(0, my - 7.5, 6.5, my - 3); c.lineTo(0, my + 3); c.closePath(); c.fill(); A.stroke(c, C.ol, 2.2);
      if (open) { c.beginPath(); c.moveTo(-5, my + 1); c.lineTo(0, my + 3 + open); c.lineTo(5, my + 1); c.closePath(); c.fillStyle = '#ff9f1c'; c.fill(); A.stroke(c, C.ol, 2.2); }
    } else if (em === 'happy' || em === 'proud' && C.acc !== 'cat') {
      c.beginPath(); c.moveTo(-7.5, my - 2); c.quadraticCurveTo(0, my - 0.5, 7.5, my - 2); c.quadraticCurveTo(6.5, my + 9.5, 0, my + 9.5); c.quadraticCurveTo(-6.5, my + 9.5, -7.5, my - 2); c.closePath();
      c.fillStyle = '#6e1a32'; c.fill(); c.lineWidth = 2.4; c.stroke();
      c.save(); c.clip(); c.fillStyle = '#ff7f98'; ell(c, 0, my + 8.5, 5.2, 3.8); c.fill(); c.restore();
    } else if (em === 'throw' || em === 'surprised') {
      ell(c, 0, my + 1.5, 3.8, 4.8); c.fillStyle = '#6e1a32'; c.fill(); c.lineWidth = 2.4; c.stroke();
    } else if (em === 'hold' || em === 'holdBlink') {
      rr(c, -6, my - 1.2, 12, 5.4, 2.6); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.2; c.stroke();
      c.beginPath(); c.moveTo(-2, my - 1); c.lineTo(-2, my + 4); c.moveTo(2, my - 1); c.lineTo(2, my + 4); c.lineWidth = 1.2; c.stroke();
    } else if (em === 'sad') {
      c.beginPath(); c.arc(0, my + 6.5, 5.2, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    } else if (em === 'worried') {
      c.beginPath(); for (var q = 0; q <= 8; q++) c.lineTo(-5 + q * 10 / 8, my + 1.5 + (q % 2 ? -1.4 : 1.4)); c.lineWidth = 2.2; c.stroke();
    } else if (em === 'dizzy') {
      c.beginPath(); for (var j = 0; j <= 12; j++) c.lineTo(-7 + j * 14 / 12, my + 1 + Math.sin(j * 1.6 + t * 10) * 1.6); c.stroke();
    } else if (C.acc === 'cat' || C.acc === 'bunny') { // ω mouth
      c.beginPath(); c.moveTo(-6.2, my - 1); c.quadraticCurveTo(-3, my + 4.2, 0, my); c.quadraticCurveTo(3, my + 4.2, 6.2, my - 1); c.stroke();
      if (C.acc === 'bunny') { c.fillStyle = '#ff8fb0'; ell(c, 0, my - 3.2, 2.6, 1.8); c.fill(); }
      if (em === 'proud') { c.fillStyle = '#ff7f98'; ell(c, 0, my + 3.2, 2.2, 1.8); c.fill(); }
    } else if (C.acc === 'bear') {
      ell(c, 0, my - 3.5, 3.4, 2.4); c.fill();
      c.beginPath(); c.moveTo(0, my - 1.5); c.lineTo(0, my + 1); c.moveTo(-4.5, my + 1.5); c.quadraticCurveTo(0, my + 5, 4.5, my + 1.5); c.lineWidth = 2.4; c.stroke();
    } else {
      c.beginPath(); c.arc(0, my - 1, 4.8, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    }
    c.restore();
  }

  function arms(c, C, w, h, st, mood, t, face, pi, pow) {
    var bird = C.acc === 'bird';
    function arm(x0, y0, x1, y1) {
      if (bird) { // a little wing
        var a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0) + 6;
        c.save(); c.translate(x0, y0); c.rotate(a);
        c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(L * 0.6, -9, L, 0); c.quadraticCurveTo(L * 0.6, 8, 0, 6); c.closePath();
        c.fillStyle = C.c2; c.fill(); A.stroke(c, C.ol, 2.6);
        c.restore(); return;
      }
      c.lineCap = 'round';
      c.strokeStyle = C.ol; c.lineWidth = 11; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.strokeStyle = C.c; c.lineWidth = 6; c.stroke();
      circ(c, x1, y1, 6); var g = c.createRadialGradient(x1 - 2, y1 - 2, 0.5, x1, y1, 6); g.addColorStop(0, C.c3); g.addColorStop(1, C.c); c.fillStyle = g; c.fill(); A.stroke(c, C.ol, 2.6);
    }
    if (st.holding) { // reach for the ball over the head
      var bx = st.bx != null ? st.bx : face * 7, by = st.by != null ? st.by : -80;
      arm(-w * 0.8, -h * 0.55, bx - 19, by + 13);
      arm(w * 0.8, -h * 0.55, bx + 19, by + 13);
      return;
    }
    if (mood === 'happy') { // st.tight (portraits): the hands stay inside the picture's square
      var wv = Math.sin(t * 12) * 4, ex = st.tight ? w + 2 : w + 13, ey = st.tight ? -h - 9 : -h - 4;
      arm(-w * 0.85, -h * 0.5, -ex, ey + wv);
      arm(w * 0.85, -h * 0.5, ex, ey - wv);
      return;
    }
    if (mood === 'throw') {
      arm(-w * 0.8, -h * 0.55, face * 10 - 12, -h - 18);
      arm(w * 0.8, -h * 0.55, face * 10 + 12, -h - 20);
      return;
    }
    if (mood === 'surprised') {
      arm(-w * 0.85, -h * 0.45, -w * 0.62, -h * 0.66);
      arm(w * 0.85, -h * 0.45, w * 0.62, -h * 0.66);
      return;
    }
    if (mood === 'proud') {
      arm(-w * 0.85, -h * 0.45, -w * (st.tight ? 1.08 : 1.25), -h * 0.25);
      arm(w * 0.85, -h * 0.5, w * 1.1, -h * 1.02 + Math.sin(t * 8) * 3);
      return;
    }
    var droop = mood === 'sad' ? 5 : 0, swing = Math.sin(t * 3.1 + pi * 1.7) * 0.08;
    [-1, 1].forEach(function (k) {
      c.save(); c.translate(k * (w * 0.98), -h * 0.36 + droop); c.rotate(k * (mood === 'sad' ? 0.12 : -0.35 + swing) + (mood === 'dizzy' ? Math.sin(t * 9 + k) * 0.4 : 0));
      if (bird) { c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(k * 9, 0, 0, 10); c.quadraticCurveTo(-k * 3, 0, 0, -8); c.closePath(); c.fillStyle = C.c2; c.fill(); A.stroke(c, C.ol, 2.6); }
      else { ell(c, 0, 0, 5.6, 8.4); c.fillStyle = C.c; c.fill(); A.stroke(c, C.ol, 2.8); }
      c.restore();
    });
  }

  // a blob as a picture (HUD, picker, trophies screen, result): size*2 px square, transparent
  var pcache = {};
  function portrait(id, size, mood, extra) {
    var key = id + '|' + size + '|' + (mood || '') + '|' + (extra || '');
    if (pcache[key]) return pcache[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = Math.round(size * 2);
    var x = cv.getContext('2d'), k = size * 2 / 100, tall = A.char(id).acc === 'bunny'; // the bunny's ears need a little more room
    x.scale(k, k); x.translate(50, tall ? 91 : 90); x.scale(tall ? 0.98 : 1.08, tall ? 0.98 : 1.08);
    blob(x, id, 0, 0, { mood: mood || 'idle', t: mood === 'happy' ? 0.12 : mood === 'dizzy' ? 0.3 : mood === 'sad' ? 0.05 : 1.3, look: [0.05, 0.2], facing: 1, p: 0, bot: extra === 'bot', tight: true });
    pcache[key] = cv;
    return cv;
  }

  A.blob = blob; A.portrait = portrait; A.bodyPath = bodyPath;
})(window.BHA);
