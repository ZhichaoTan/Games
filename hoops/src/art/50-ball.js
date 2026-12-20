/* Boing Hoops art, part 6: the ball and its trail.
   ball(c, b, owner, alpha, charId, o): b has x, y, r, rot, sq + sqa (squash on a bounce), vx, vy; o.fire (0..1) wraps it in flame,
   o.glow (0..1) lights its owner's ring. trail(c, pts, col, r, fire) draws the ribbon behind a flying ball (pts = [x0,y0,x1,y1,...], oldest first). */
(function (A) {
  'use strict';
  var TAU = A.TAU, ell = A.ell, circ = A.circ, rgba = A.rgba;
  var OL = '#3a1a0c';

  function ball(c, b, owner, alpha, charId, o) {
    o = o || {};
    var r = b.r || 26, C = charId ? A.char(charId) : A.CHARS[owner ? 1 : 0], A0 = alpha == null ? 1 : alpha;
    c.save(); c.globalAlpha *= A0;
    c.translate(b.x, b.y);
    var sp = Math.hypot(b.vx || 0, b.vy || 0);
    if (o.fire) flameAround(c, r, b, o.fire, o.t || 0);
    // whose ball: a soft ring of light in the player's colour
    c.save(); c.globalCompositeOperation = 'lighter';
    var gr = c.createRadialGradient(0, 0, r * 0.9, 0, 0, r + 12 + (o.glow || 0) * 10);
    gr.addColorStop(0, rgba(C.c, 0.55 + (o.glow || 0) * 0.3)); gr.addColorStop(1, rgba(C.c, 0));
    c.fillStyle = gr; circ(c, 0, 0, r + 12 + (o.glow || 0) * 10); c.fill(); c.restore();
    circ(c, 0, 0, r + 4.5); c.lineWidth = 3; c.strokeStyle = rgba(C.c, 0.9); c.stroke();
    // stretched along the flight when fast, squashed on a bounce
    if (b.sq) { var sa = b.sqa || 0; c.rotate(sa); c.scale(1 - b.sq * 0.28, 1 + b.sq * 0.14); c.rotate(-sa); }
    else if (sp > 950 && !o.still) { var va = Math.atan2(b.vy, b.vx), k = Math.min(0.16, (sp - 950) / 5000); c.rotate(va); c.scale(1 + k, 1 - k * 0.6); c.rotate(-va); }
    circ(c, 0, 0, r);
    var g = c.createRadialGradient(-r * 0.38, -r * 0.42, r * 0.08, 0, 0, r * 1.05);
    g.addColorStop(0, '#ffc48a'); g.addColorStop(0.35, '#ff8f3a'); g.addColorStop(0.8, '#e35f14'); g.addColorStop(1, '#b8460b');
    c.fillStyle = g; c.fill();
    c.save(); circ(c, 0, 0, r); c.clip();
    // pebbles
    c.fillStyle = 'rgba(120,40,0,.12)';
    for (var i = 0; i < 14; i++) { var a = i * 2.4 + (b.rot || 0), d = r * (0.2 + (i % 5) * 0.16); circ(c, Math.cos(a) * d, Math.sin(a) * d, 1.2); c.fill(); }
    c.rotate(b.rot || 0);
    c.strokeStyle = 'rgba(58,26,12,.88)'; c.lineWidth = 2.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
    c.beginPath(); c.arc(-r * 1.45, 0, r * 1.05, -0.95, 0.95); c.stroke();
    c.beginPath(); c.arc(r * 1.45, 0, r * 1.05, Math.PI - 0.95, Math.PI + 0.95); c.stroke();
    c.rotate(-(b.rot || 0));
    // the dark side and a rim of reflected light
    var sh = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.6, 0, 0, r * 1.1); sh.addColorStop(0, 'rgba(60,10,0,0)'); sh.addColorStop(1, 'rgba(60,10,0,.35)'); c.fillStyle = sh; c.fillRect(-r, -r, r * 2, r * 2);
    c.strokeStyle = 'rgba(255,220,180,.45)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r - 2, Math.PI * 0.15, Math.PI * 0.6); c.stroke();
    c.restore();
    circ(c, 0, 0, r); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, -r * 0.42, -r * 0.5, r * 0.24, r * 0.12, -0.7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; circ(c, -r * 0.13, -r * 0.68, r * 0.06); c.fill();
    c.restore();
  }
  function flameAround(c, r, b, k, t) {
    var va = Math.atan2(-(b.vy || -1), -(b.vx || 0)); // flames stream away from the flight
    c.save(); c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.1); g.addColorStop(0, 'rgba(255,170,60,' + (0.55 * k).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,60,20,0)');
    c.fillStyle = g; circ(c, 0, 0, r * 2.1); c.fill();
    for (var i = 0; i < 6; i++) {
      var a = va + (i - 2.5) * 0.32, len = r * (1.1 + 0.5 * Math.sin(t * 17 + i * 1.9)) * k;
      var bx = Math.cos(a) * r * 0.7, by = Math.sin(a) * r * 0.7, tx = bx + Math.cos(a) * len, ty = by + Math.sin(a) * len;
      var fg = c.createLinearGradient(bx, by, tx, ty); fg.addColorStop(0, 'rgba(255,220,120,.8)'); fg.addColorStop(1, 'rgba(255,70,30,0)');
      c.fillStyle = fg; c.beginPath(); c.moveTo(bx - Math.sin(a) * 8, by + Math.cos(a) * 8); c.quadraticCurveTo(tx, ty, bx + Math.sin(a) * 8, by - Math.cos(a) * 8); c.closePath(); c.fill();
    }
    c.restore();
  }
  function trail(c, pts, col, r, fire) {
    var n = pts.length / 2; if (n < 3) return;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (var k = 1; k < n; k++) {
      var a = k / n, w = r * 1.7 * a;
      c.strokeStyle = fire ? 'rgba(255,' + Math.round(110 + a * 110) + ',50,' + (a * 0.6).toFixed(3) + ')' : rgba(col, a * 0.5);
      c.lineWidth = w; c.beginPath(); c.moveTo(pts[k * 2 - 2], pts[k * 2 - 1]); c.lineTo(pts[k * 2], pts[k * 2 + 1]); c.stroke();
    }
    // a bright core
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = r * 0.3; c.beginPath();
    for (var j = Math.floor(n * 0.5); j < n; j++) c.lineTo(pts[j * 2], pts[j * 2 + 1]);
    c.stroke();
    c.restore();
  }

  A.ball = ball; A.trail = trail;
})(window.BHA);
