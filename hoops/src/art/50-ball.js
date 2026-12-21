/* Boing Hoops art, part 6: the ball and its trail.
   ball(c, b, owner, alpha, charId, o): b has x, y, r, rot, sq + sqa (squash on a bounce), vx, vy, k (its kind: '' the basketball, beach, iron, rubber,
   boom, flap, home, bomb, big ...); owner < 0: nobody's ball; o.fire (0..1) wraps it in flame, o.glow (0..1) lights its owner's ring,
   o.left the seconds before a big ball with a fuse blows up, o.bare no owner's ring (icons). trail(c, pts, col, r, fire) draws the ribbon behind a flying ball
   (pts = [x0,y0,x1,y1,...], oldest first). */
(function (A) {
  'use strict';
  var TAU = A.TAU, ell = A.ell, circ = A.circ, rgba = A.rgba;
  // the ball's four body colours (light to dark) and its outline, by kind
  var SKIN = {
    '': ['#ffc48a', '#ff8f3a', '#e35f14', '#b8460b', '#3a1a0c'], loose: ['#ffffff', '#dfe3f4', '#a9b0d2', '#7a81aa', '#2b2f55'],
    beach: ['#ffffff', '#fbfdff', '#dfe9f6', '#a9bfd8', '#2d4a6e'], iron: ['#c8d0e4', '#7d87a6', '#434a68', '#252a44', '#12142a'],
    rubber: ['#ffd0f4', '#ff6fd0', '#c53ee0', '#6a1fb8', '#33104f'], boom: ['#fff3b0', '#ffd23f', '#f09a1a', '#b8620b', '#4a2606'],
    home: ['#ffe3ef', '#ff8fc0', '#ee4f92', '#ad2464', '#4d0f2e'], bomb: ['#8d88b8', '#4a4478', '#262148', '#141030', '#0b0820'],
    big: ['#ffffff', '#ffe2ec', '#ff9dbf', '#d25a8c', '#5a1f3c'], fuse: ['#ffe0a8', '#e0a355', '#b06f2b', '#7a4415', '#3a1d08']
  };
  function skinOf(b, owner) { return b.k === 'big' ? (b.look === 'fuse' ? 'fuse' : 'big') : owner < 0 ? 'loose' : SKIN[b.k] ? b.k : ''; } // (loose: grey, nobody's)

  // the pattern on the ball, drawn inside its circle and turned with it
  var MARK = {
    seams: function (c, r, col) {
      c.strokeStyle = col || 'rgba(58,26,12,.88)'; c.lineWidth = Math.max(1.6, r * 0.096); c.lineCap = 'round';
      c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
      c.beginPath(); c.arc(-r * 1.45, 0, r * 1.05, -0.95, 0.95); c.stroke();
      c.beginPath(); c.arc(r * 1.45, 0, r * 1.05, Math.PI - 0.95, Math.PI + 0.95); c.stroke();
    },
    beach: function (c, r) {
      ['#ff6b6b', '#ffffff', '#ffd23f', '#ffffff', '#4fb8f5', '#ffffff'].forEach(function (col, i) {
        var a = i * TAU / 6; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a + 0.35) * r * 0.6, Math.sin(a + 0.35) * r * 0.6, Math.cos(a) * r, Math.sin(a) * r); c.arc(0, 0, r, a, a + TAU / 6); c.quadraticCurveTo(Math.cos(a + TAU / 6 + 0.35) * r * 0.6, Math.sin(a + TAU / 6 + 0.35) * r * 0.6, 0, 0); c.fillStyle = col; c.fill();
      });
      circ(c, 0, 0, r * 0.17); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(45,74,110,.45)'; c.stroke();
    },
    iron: function (c, r) {
      c.fillStyle = 'rgba(12,14,34,.34)'; c.fillRect(-r, -r * 0.24, r * 2, r * 0.48); c.strokeStyle = 'rgba(190,200,226,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r, -r * 0.24); c.lineTo(r, -r * 0.24); c.moveTo(-r, r * 0.24); c.lineTo(r, r * 0.24); c.stroke();
      for (var i = -2; i <= 2; i++) { circ(c, i * r * 0.36, 0, r * 0.085); c.fillStyle = '#d6dcef'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#12142a'; c.stroke(); }
      [[0, -0.62], [0, 0.62]].forEach(function (p) { circ(c, p[0] * r, p[1] * r, r * 0.085); c.fillStyle = '#b7bfd8'; c.fill(); });
    },
    rubber: function (c, r) { // a swirl of colour
      c.lineCap = 'round';
      for (var k = 0; k < 3; k++) { c.beginPath(); for (var i = 0; i <= 14; i++) { var u = i / 14, a = k * TAU / 3 + u * 3.4, q = r * (0.08 + u * 0.98); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.strokeStyle = ['#7ff0ff', '#fff27a', '#ffffff'][k]; c.lineWidth = r * 0.2; c.globalAlpha = 0.85; c.stroke(); }
      c.globalAlpha = 1;
    },
    boom: function (c, r) { // an arrow that turns back
      c.beginPath(); c.arc(0, r * 0.06, r * 0.5, -Math.PI * 0.05, Math.PI * 1.22, false); c.lineCap = 'round'; c.strokeStyle = 'rgba(74,38,6,.9)'; c.lineWidth = r * 0.36; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = r * 0.2; c.stroke();
      var a = Math.PI * 1.22, x = Math.cos(a) * r * 0.5, y = r * 0.06 + Math.sin(a) * r * 0.5; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.beginPath(); c.moveTo(r * 0.36, 0); c.lineTo(-r * 0.1, -r * 0.3); c.lineTo(-r * 0.1, r * 0.3); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = r * 0.09; c.lineJoin = 'round'; c.strokeStyle = 'rgba(74,38,6,.9)'; c.stroke(); c.restore();
    },
    home: function (c, r) { // a heart
      circ(c, 0, 0, r * 0.74); c.lineWidth = r * 0.1; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
      var s = r * 0.5; c.beginPath(); c.moveTo(0, s * 0.86); c.bezierCurveTo(-s * 1.5, -s * 0.12, -s * 0.72, -s * 1.12, 0, -s * 0.34); c.bezierCurveTo(s * 0.72, -s * 1.12, s * 1.5, -s * 0.12, 0, s * 0.86); c.closePath(); c.fillStyle = '#ffffff'; c.fill();
    },
    bomb: function (c, r) { A.star5(c, 0, r * 0.06, r * 0.5, 0.46); c.fillStyle = '#ff7a4d'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#ffd2a8'; c.stroke(); },
    big: function (c, r) { // wide candy stripes
      for (var i = 0; i < 4; i++) { var a = i * TAU / 4; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a, a + TAU / 8); c.closePath(); c.fillStyle = i % 2 ? '#7fd6ff' : '#ff7aa8'; c.globalAlpha = 0.9; c.fill(); }
      c.globalAlpha = 1; circ(c, 0, 0, r * 0.3); c.fillStyle = '#ffffff'; c.fill(); A.star5(c, 0, 0, r * 0.22, 0.48); c.fillStyle = '#ffc93a'; c.fill();
    },
    fuse: function (c, r) { // a baked potato
      c.fillStyle = 'rgba(90,48,14,.55)'; [[-0.5, -0.3, 0.1], [0.42, -0.5, 0.08], [0.56, 0.22, 0.11], [-0.3, 0.55, 0.09], [-0.66, 0.2, 0.07], [0.1, 0.66, 0.07]].forEach(function (p) { ell(c, p[0] * r, p[1] * r, p[2] * r, p[2] * r * 0.62, p[0]); c.fill(); });
    }
  };
  function mark(c, sk, r) {
    if (sk === '' || sk === 'loose') { // pebbles and seams
      c.fillStyle = sk ? 'rgba(60,66,110,.12)' : 'rgba(120,40,0,.12)';
      for (var i = 0; i < 14; i++) { var a = i * 2.4, d = r * (0.2 + (i % 5) * 0.16); circ(c, Math.cos(a) * d, Math.sin(a) * d, 1.2); c.fill(); }
      MARK.seams(c, r, sk ? 'rgba(43,47,85,.7)' : null);
    } else MARK[sk](c, r);
  }

  function ball(c, b, owner, alpha, charId, o) {
    o = o || {};
    var kind = b.k === 'flap' ? 'flap' : skinOf(b, owner), sk = kind === 'flap' ? '' : kind, S = SKIN[sk], OL = S[4];
    var r = b.r || 26, C = charId ? A.char(charId) : A.CHARS[owner ? 1 : 0], A0 = alpha == null ? 1 : alpha, mine = owner >= 0 && b.k !== 'big' && !o.bare, t = o.t || 0;
    c.save(); c.globalAlpha *= A0;
    c.translate(b.x, b.y);
    var sp = Math.hypot(b.vx || 0, b.vy || 0);
    if (o.fire) flameAround(c, r, b, o.fire, t);
    if (kind === 'flap') wings(c, r, b, t, o);
    if (mine) { // whose ball: a soft ring of light in the player's colour
      c.save(); c.globalCompositeOperation = 'lighter';
      var gr = c.createRadialGradient(0, 0, r * 0.9, 0, 0, r + 12 + (o.glow || 0) * 10);
      gr.addColorStop(0, rgba(C.c, 0.55 + (o.glow || 0) * 0.3)); gr.addColorStop(1, rgba(C.c, 0));
      c.fillStyle = gr; circ(c, 0, 0, r + 12 + (o.glow || 0) * 10); c.fill(); c.restore();
      circ(c, 0, 0, r + 4.5); c.lineWidth = 3; c.strokeStyle = rgba(C.c, 0.9); c.stroke();
    }
    if (sk === 'bomb' || sk === 'fuse') fuse(c, r, b, t, sk === 'fuse' ? o.left : 9);
    // stretched along the flight when fast, squashed on a bounce
    if (b.sq) { var sa = b.sqa || 0; c.rotate(sa); c.scale(1 - b.sq * 0.28, 1 + b.sq * 0.14); c.rotate(-sa); }
    else if (sp > 950 && !o.still) { var va = Math.atan2(b.vy, b.vx), k = Math.min(0.16, (sp - 950) / 5000); c.rotate(va); c.scale(1 + k, 1 - k * 0.6); c.rotate(-va); }
    circ(c, 0, 0, r);
    var g = c.createRadialGradient(-r * 0.38, -r * 0.42, r * 0.08, 0, 0, r * 1.05);
    g.addColorStop(0, S[0]); g.addColorStop(0.35, S[1]); g.addColorStop(0.8, S[2]); g.addColorStop(1, S[3]);
    c.fillStyle = g; c.fill();
    c.save(); circ(c, 0, 0, r); c.clip();
    c.rotate(b.rot || 0); mark(c, sk, r); c.rotate(-(b.rot || 0));
    // the dark side and a rim of reflected light
    var sh = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.6, 0, 0, r * 1.1); sh.addColorStop(0, rgba(OL, 0)); sh.addColorStop(1, rgba(OL, 0.38)); c.fillStyle = sh; c.fillRect(-r, -r, r * 2, r * 2);
    c.strokeStyle = sk === 'iron' || sk === 'bomb' ? 'rgba(200,214,255,.5)' : 'rgba(255,220,180,.45)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r - 2, Math.PI * 0.15, Math.PI * 0.6); c.stroke();
    c.restore();
    circ(c, 0, 0, r); c.lineWidth = r > 44 ? 4 : 3; c.strokeStyle = OL; c.stroke();
    c.fillStyle = 'rgba(255,255,255,' + (sk === 'iron' || sk === 'bomb' ? '.9' : '.75') + ')'; ell(c, -r * 0.42, -r * 0.5, r * 0.24, r * 0.12, -0.7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; circ(c, -r * 0.13, -r * 0.68, r * 0.06); c.fill();
    if (sk === 'fuse' || sk === 'big') face(c, r, b, t, o, sk);
    c.restore();
  }
  // a ball with wings: they beat after a flap, and tremble a little in between
  function wings(c, r, b, t, o) {
    var since = o.still ? 9 : t - (b.flT == null ? -9 : b.flT), up = since < 0.34 ? Math.sin(since / 0.34 * Math.PI) : 0, a = 0.35 - up * 1.15 + Math.sin(t * 13) * 0.07;
    [-1, 1].forEach(function (s) {
      c.save(); c.scale(s, 1); c.translate(r * 0.78, -r * 0.1); c.rotate(a - 0.5);
      c.beginPath(); c.moveTo(-4, 6); c.bezierCurveTo(r * 0.3, -r * 0.85, r * 1.25, -r * 0.75, r * 1.32, -r * 0.2); c.quadraticCurveTo(r * 1.3, r * 0.06, r * 1.02, r * 0.02); c.quadraticCurveTo(r * 1.0, r * 0.32, r * 0.68, r * 0.24); c.quadraticCurveTo(r * 0.55, r * 0.5, r * 0.26, r * 0.36); c.quadraticCurveTo(r * 0.06, r * 0.44, -4, 6); c.closePath();
      c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 2.8; c.lineJoin = 'round'; c.strokeStyle = '#3a4a6e'; c.stroke();
      c.beginPath(); c.moveTo(r * 0.4, -r * 0.02); c.quadraticCurveTo(r * 0.7, -r * 0.2, r * 1.0, -r * 0.16); c.moveTo(r * 0.3, r * 0.14); c.quadraticCurveTo(r * 0.5, r * 0.02, r * 0.7, r * 0.04); c.strokeStyle = 'rgba(120,150,200,.6)'; c.lineWidth = 2; c.lineCap = 'round'; c.stroke();
      c.restore();
    });
  }
  // the burning end of a fuse
  function fuse(c, r, b, t, left) {
    c.save(); c.rotate((b.rot || 0) * 0.35 + 0.35);
    var len = left == null ? 1 : Math.max(0.25, Math.min(1, left / 15)), ex = r * 0.5 * len, ey = -r - r * 0.46 * len;
    c.beginPath(); c.moveTo(0, -r * 0.9); c.quadraticCurveTo(0, -r - r * 0.42 * len, ex, ey); c.lineCap = 'round'; c.strokeStyle = '#0b0820'; c.lineWidth = r * 0.2 + 2; c.stroke(); c.strokeStyle = '#e9d6a8'; c.lineWidth = r * 0.1 + 1; c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter';
    var q = 0.8 + 0.2 * Math.sin(t * 31), g = c.createRadialGradient(ex, ey, 0, ex, ey, r * 0.62 * q); g.addColorStop(0, 'rgba(255,250,200,.95)'); g.addColorStop(0.3, 'rgba(255,170,50,.8)'); g.addColorStop(1, 'rgba(255,70,20,0)'); c.fillStyle = g; circ(c, ex, ey, r * 0.62 * q); c.fill();
    c.restore();
    for (var i = 0; i < 5; i++) { var a = t * 9 + i * 1.26, d = r * (0.28 + 0.2 * ((t * 3 + i * 0.37) % 1)); circ(c, ex + Math.cos(a) * d, ey + Math.sin(a) * d, 1.8); c.fillStyle = '#fff3a8'; c.fill(); }
    c.restore();
  }
  // the big balls have a face; the potato counts down on its forehead
  function face(c, r, b, t, o, sk) {
    var hot = sk === 'fuse', left = o.left == null ? 9 : o.left, panic = hot && left < 5 ? 1 : 0, sh = panic ? Math.sin(t * 46) * 1.6 : 0, y = r * (hot ? 0.24 : 0.12), blink = (t * 0.31) % 1 > 0.96 ? 0.12 : 1;
    c.save(); c.translate(sh, 0);
    [-1, 1].forEach(function (s) {
      ell(c, s * r * 0.3, y, r * 0.12, r * (0.15 + panic * 0.05) * blink); c.fillStyle = panic ? '#ffffff' : SKIN[sk][4]; c.fill(); if (panic) { c.lineWidth = 2.6; c.strokeStyle = SKIN[sk][4]; c.stroke(); circ(c, s * r * 0.3, y, r * 0.05); c.fillStyle = SKIN[sk][4]; c.fill(); } else { circ(c, s * r * 0.3 - r * 0.04, y - r * 0.05, r * 0.04); c.fillStyle = '#ffffff'; c.fill(); }
      ell(c, s * r * 0.52, y + r * 0.2, r * 0.11, r * 0.07); c.fillStyle = 'rgba(255,90,90,.45)'; c.fill();
    });
    c.beginPath(); if (panic) { ell(c, 0, y + r * 0.28, r * 0.12, r * 0.1); c.fillStyle = '#7a1f2a'; c.fill(); } else c.arc(0, y + r * 0.12, r * 0.13, 0.2, Math.PI - 0.2); c.lineCap = 'round'; c.lineWidth = r * 0.055 + 0.6; c.strokeStyle = SKIN[sk][4]; c.stroke();
    if (hot && o.left != null) { // the seconds left
      var n = Math.max(0, Math.ceil(left)), z = r * (panic ? 0.72 + 0.1 * Math.max(0, 1 - (n - left) * 3) : 0.62);
      c.font = '700 ' + z.toFixed(0) + 'px Fredoka, "BHRound", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = r * 0.17; c.strokeStyle = SKIN.fuse[4]; c.strokeText(n, 0, -r * 0.34); c.fillStyle = panic ? '#ff7a5c' : '#ffffff'; c.fillText(n, 0, -r * 0.34);
      for (var i = 0; i < 3; i++) { var u = (t * 0.7 + i / 3) % 1; c.beginPath(); c.moveTo((i - 1) * r * 0.42, -r * (1.05 + u * 0.4)); c.quadraticCurveTo((i - 1) * r * 0.42 + Math.sin(t * 4 + i) * 9, -r * (1.2 + u * 0.4), (i - 1) * r * 0.42, -r * (1.36 + u * 0.4)); c.strokeStyle = 'rgba(255,255,255,' + (0.6 * Math.sin(u * Math.PI)).toFixed(2) + ')'; c.lineWidth = 5; c.stroke(); } // steam
    }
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
