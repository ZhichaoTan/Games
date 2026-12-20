/* Boing Hoops art, part 3: the seven courts' scenery.
   bg(c, theme, W, H, opts) paints the still picture (the game keeps it in a cached canvas); opts.ex, opts.ey = how far past the
   court's edges to paint, in world units. ambient(c, theme, t, opts) paints what moves over it every frame (clouds, petals, snow,
   searchlights, the crowd); opts.excite 0..1 makes the crowd jump and the lights flare after a basket. Nothing here is in the physics. */
(function (A) {
  'use strict';
  var TAU = A.TAU, ell = A.ell, circ = A.circ, rr = A.rr, rgba = A.rgba, mix = A.mix, mixHex = A.mixHex, seeded = A.seeded;

  function vgrad(c, y0, y1, stops) { var g = c.createLinearGradient(0, y0, 0, y1); for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]); return g; }
  function glow(c, x, y, r, col, a, mid) {
    var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); if (mid) g.addColorStop(mid[0], rgba(col, a * mid[1])); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // a puffy cloud with a flat, shaded bottom
  function cloud(c, x, y, s, top, bot, a) {
    c.save(); c.translate(x, y); c.scale(s, s); if (a != null) c.globalAlpha *= a;
    c.beginPath(); c.rect(-130, -100, 260, 102); c.clip();
    c.beginPath();
    [[-56, -8, 22], [-30, -24, 30], [8, -36, 38], [46, -18, 28], [74, -6, 16], [-80, -3, 12]].forEach(function (b) { c.moveTo(b[0] + b[2], b[1]); c.arc(b[0], b[1], b[2], 0, TAU); });
    c.rect(-84, -14, 166, 16);
    c.fillStyle = vgrad(c, -74, 2, [[0, top], [0.55, top], [1, bot]]); c.fill();
    c.restore();
  }
  // a rolling hill line; returns its height function
  function hill(c, X0, X1, Yb, base, amp, seed, fill) {
    var r = seeded(seed), f1 = 0.0035 + r() * 0.003, f2 = 0.009 + r() * 0.006, p1 = r() * 6, p2 = r() * 6;
    var y = function (x) { return base - amp * (0.62 * Math.sin(x * f1 + p1) + 0.38 * Math.sin(x * f2 + p2) + 1) / 2; };
    c.beginPath(); c.moveTo(X0 - 10, Yb);
    for (var x = X0 - 10; x <= X1 + 20; x += 16) c.lineTo(x, y(x));
    c.lineTo(X1 + 20, Yb); c.closePath(); c.fillStyle = fill; c.fill();
    return y;
  }
  // jagged mountains with snow on the peaks
  function mountains(c, X0, X1, Yb, base, hgt, seed, col, snow, shade) {
    var r = seeded(seed), pts = [], x = X0 - 80;
    while (x < X1 + 120) { var w = 120 + r() * 170, ph = hgt * (0.45 + r() * 0.55); pts.push([x, base], [x + w * (0.4 + r() * 0.2), base - ph]); x += w; }
    pts.push([x, base]);
    c.beginPath(); c.moveTo(X0 - 80, Yb); pts.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(x, Yb); c.closePath();
    c.fillStyle = col; c.fill();
    if (shade) { // the shaded right flank of each peak
      c.fillStyle = shade;
      for (var i = 1; i < pts.length - 1; i += 2) { var pk = pts[i], nx = pts[i + 1]; c.beginPath(); c.moveTo(pk[0], pk[1]); c.lineTo(nx[0], nx[1]); c.lineTo(pk[0] + (nx[0] - pk[0]) * 0.35, base); c.closePath(); c.fill(); }
    }
    if (snow) {
      c.fillStyle = snow;
      for (var j = 1; j < pts.length - 1; j += 2) {
        var p = pts[j], a = pts[j - 1], b = pts[j + 1], k = 0.3;
        if (base - p[1] < hgt * 0.5) continue;
        var lx = p[0] + (a[0] - p[0]) * k, ly = p[1] + (a[1] - p[1]) * k, rx = p[0] + (b[0] - p[0]) * k, ry = p[1] + (b[1] - p[1]) * k;
        c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(rx, ry);
        var n = 4; for (var q = 1; q < n; q++) { var u = q / n; c.lineTo(rx + (lx - rx) * u, ry + (ly - ry) * u + (q % 2 ? 10 : -2)); }
        c.lineTo(lx, ly); c.closePath(); c.fill();
      }
    }
  }
  function lollipopTree(c, x, y, s, dark, light, trunk) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = trunk; rr(c, -4, -36, 8, 38, 3); c.fill();
    c.fillStyle = dark; circ(c, 0, -52, 26); c.fill(); circ(c, -16, -40, 16); c.fill(); circ(c, 17, -42, 17); c.fill();
    c.fillStyle = light; circ(c, -7, -60, 15); c.fill(); circ(c, -18, -46, 8); c.fill();
    c.restore();
  }
  function pine(c, x, y, s, col, snow) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = mixHex(col, '#000000', 0.3); c.fillRect(-3, -10, 6, 12);
    for (var l = 0; l < 3; l++) {
      var ty = -96 + l * 26, bw = 22 + l * 10;
      c.beginPath(); c.moveTo(0, ty); c.lineTo(bw, ty + 46); c.lineTo(-bw, ty + 46); c.closePath(); c.fillStyle = col; c.fill();
      if (snow) { c.beginPath(); c.moveTo(0, ty); c.lineTo(bw * 0.45, ty + 20); c.quadraticCurveTo(0, ty + 26, -bw * 0.45, ty + 20); c.closePath(); c.fillStyle = snow; c.fill(); }
    }
    c.restore();
  }
  function palm(c, x, y, s, col, lean, leaf) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = col; c.lineCap = 'round';
    for (var k = 0; k < 9; k++) { // a ringed trunk
      var u0 = k / 9, u1 = (k + 1) / 9;
      var x0 = lean * 34 * u0 * u0, y0 = -150 * u0, x1 = lean * 34 * u1 * u1, y1 = -150 * u1;
      c.lineWidth = 13 - k * 0.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1 + 2); c.stroke();
    }
    c.translate(lean * 34, -150);
    c.fillStyle = leaf || col;
    for (var i = 0; i < 7; i++) {
      var a = -Math.PI / 2 + (i - 3) * 0.52 + (i > 3 ? 0.2 : 0);
      c.save(); c.rotate(a + Math.PI / 2);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -30, 66, -2); c.quadraticCurveTo(46, -6, 40, 4); c.quadraticCurveTo(22, -8, 0, 7); c.closePath(); c.fill();
      c.restore();
    }
    circ(c, 0, 0, 8); c.fill();
    c.restore();
  }
  function sakura(c, x, y, s, wood, bloom, bloom2, seed) {
    var r = seeded(seed);
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = wood; c.lineCap = 'round';
    c.lineWidth = 16; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -80, -6, -150); c.stroke();
    c.lineWidth = 8; c.beginPath(); c.moveTo(2, -90); c.quadraticCurveTo(40, -120, 70, -150); c.moveTo(-4, -120); c.quadraticCurveTo(-40, -140, -66, -170); c.stroke();
    for (var i = 0; i < 16; i++) {
      var bx = (r() - 0.5) * 190, by = -150 - r() * 70 + Math.abs(bx) * 0.25, br = 24 + r() * 24;
      c.fillStyle = i % 3 ? bloom : bloom2; circ(c, bx, by, br); c.fill();
    }
    c.restore();
  }

  // ---------------- the still pictures ----------------
  function bg(c, theme, W, H, opts) {
    opts = opts || {};
    var T = A.THEMES[theme] || A.THEMES.court, ex = Math.max(0, opts.ex || 0) + 4, ey = Math.max(0, opts.ey || 0) + 4;
    var X0 = -ex, Y0 = -ey, X1 = W + ex, Y1 = H + ey, r = seeded(theme.length * 977 + theme.charCodeAt(0) * 13);
    c.fillStyle = vgrad(c, Y0, H * 0.82, [[0, T.sky[0]], [0.55, T.sky[1]], [1, T.sky[2]]]); c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    var i, x;
    if (theme === 'court') {
      glow(c, 170, 40, 420, '#fffbe0', 0.7, [0.3, 0.35]);
      cloud(c, 230, 170, 1.1, '#ffffff', '#cfe8ff', 0.95); cloud(c, 1010, 120, 0.9, '#ffffff', '#cfe8ff', 0.9); cloud(c, 640, 210, 0.6, '#ffffff', '#d8edff', 0.7);
      cloud(c, -20, 330, 0.7, '#ffffff', '#d8edff', 0.6); cloud(c, 1290, 300, 0.8, '#ffffff', '#d8edff', 0.6);
      // a far skyline in the haze
      x = X0; var ry = seeded(41);
      c.fillStyle = 'rgba(128,178,228,.55)';
      while (x < X1) { var bw = 40 + ry() * 60, bh = 50 + ry() * 120; c.fillRect(x, 560 - bh, bw, bh + 10); if (ry() < 0.3) c.fillRect(x + bw * 0.4, 560 - bh - 24, 4, 24); x += bw + 6; }
      // the stands: a long curved roof and tiers going down
      c.fillStyle = '#3f6fb4'; c.beginPath(); c.moveTo(X0, 560); c.quadraticCurveTo(W / 2, 520, X1, 560); c.lineTo(X1, Y1); c.lineTo(X0, Y1); c.closePath(); c.fill();
      c.fillStyle = vgrad(c, 548, 720, [[0, '#5b8fd6'], [1, '#2c4f8c']]);
      c.beginPath(); c.moveTo(X0, 574); c.quadraticCurveTo(W / 2, 536, X1, 574); c.lineTo(X1, Y1); c.lineTo(X0, Y1); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2;
      for (i = 0; i < 5; i++) { var ty = 600 + i * 30; c.beginPath(); c.moveTo(X0, ty); c.quadraticCurveTo(W / 2, ty - 34 + i * 4, X1, ty); c.stroke(); }
      // a roof edge and light towers
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(X0, 560); c.quadraticCurveTo(W / 2, 520, X1, 560); c.lineTo(X1, 566); c.quadraticCurveTo(W / 2, 527, X0, 566); c.closePath(); c.fill();
      [[70, 1], [W - 70, -1]].forEach(function (p) {
        var px = p[0]; c.fillStyle = '#4c6aa0'; c.fillRect(px - 4, 150, 8, 420);
        c.fillStyle = '#e9f1ff'; rr(c, px - 34, 118, 68, 40, 6); c.fill(); c.fillStyle = '#9fb7de'; rr(c, px - 34, 150, 68, 8, 3); c.fill();
        for (var q = 0; q < 3; q++) for (var w = 0; w < 2; w++) { c.fillStyle = '#fffbe6'; circ(c, px - 22 + q * 22, 128 + w * 14, 6); c.fill(); }
        glow(c, px, 138, 120, '#fffbe0', 0.5);
      });
    } else if (theme === 'lime') {
      glow(c, 1080, 70, 380, '#fffbd0', 0.85, [0.25, 0.4]);
      c.save(); c.translate(1080, 70); c.globalAlpha = 0.16; c.fillStyle = '#fffbe0';
      for (i = 0; i < 14; i++) { c.rotate(TAU / 14); c.beginPath(); c.moveTo(0, 0); c.lineTo(1400, -70); c.lineTo(1400, 70); c.closePath(); c.fill(); }
      c.restore();
      cloud(c, 260, 150, 0.9, '#ffffff', '#e4f4ff', 0.9); cloud(c, 700, 110, 0.6, '#ffffff', '#e4f4ff', 0.7); cloud(c, -40, 260, 0.7, '#ffffff', '#e4f4ff', 0.7);
      var hf = hill(c, X0, X1, Y1, 520, 120, 5, '#bfe39a');
      var hm = hill(c, X0, X1, Y1, 590, 100, 9, '#97d16f');
      for (i = 0; i < 14; i++) { x = X0 + 40 + r() * (X1 - X0 - 80); lollipopTree(c, x, hf(x) + 6, 0.55 + r() * 0.3, '#86c45e', '#a9dc80', '#8a6a48'); }
      for (i = 0; i < 8; i++) { x = X0 + 40 + r() * (X1 - X0 - 80); lollipopTree(c, x, hm(x) + 8, 0.85 + r() * 0.35, '#5fae47', '#7fca5a', '#7a5636'); }
      var hn = hill(c, X0, X1, Y1, 670, 60, 13, '#6dbb4c');
      for (i = 0; i < 60; i++) { x = X0 + r() * (X1 - X0); var fy = hn(x) + 8 + r() * 40; c.fillStyle = ['#ffffff', '#ffe066', '#ff9fb4', '#c9a8ff'][i % 4]; circ(c, x, fy, 2.6 + r() * 2); c.fill(); }
      // a picket fence along the near hill
      c.fillStyle = 'rgba(255,255,255,.85)';
      for (x = X0; x < X1; x += 26) { var by = hn(x) + 18; rr(c, x, by - 30, 12, 34, 3); c.fill(); }
      c.fillRect(X0, hn(W / 2) + 4, X1 - X0, 0);
    } else if (theme === 'peach') {
      glow(c, 900, 470, 520, '#fff2c4', 0.9, [0.25, 0.45]);
      c.fillStyle = '#fff6d8'; circ(c, 900, 470, 74); c.fill();
      c.globalAlpha = 0.45; [[200, 180, 1], [700, 120, 0.7], [1150, 210, 0.8]].forEach(function (q) { cloud(c, q[0], q[1], q[2], '#ffe9e4', '#f4a7b4'); }); c.globalAlpha = 1;
      mountains(c, X0, X1, Y1, 540, 170, 23, '#e79aaf', null, 'rgba(160,70,110,.18)');
      // a pagoda on the far ridge
      c.save(); c.translate(250, 470); c.fillStyle = '#b5617f';
      for (i = 0; i < 4; i++) { var pw = 46 - i * 8, py = -i * 26; c.beginPath(); c.moveTo(-pw - 10, py); c.quadraticCurveTo(0, py - 12, pw + 10, py); c.lineTo(pw, py - 6); c.lineTo(-pw, py - 6); c.closePath(); c.fill(); c.fillRect(-pw * 0.6, py - 24, pw * 1.2, 20); }
      c.fillRect(-1.5, -130, 3, 26); c.restore();
      hill(c, X0, X1, Y1, 610, 80, 31, '#d97b98');
      hill(c, X0, X1, Y1, 680, 50, 37, '#c4657f');
      sakura(c, 80, 700, 1.05, '#7a3a4f', '#ffc7d6', '#ffaec3', 3);
      sakura(c, 1210, 700, 0.95, '#7a3a4f', '#ffc7d6', '#ffaec3', 8);
      sakura(c, 1000, 640, 0.55, '#8e4a60', 'rgba(255,215,226,.9)', 'rgba(255,190,208,.9)', 12);
      for (i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,240,245,.8)'; ell(c, X0 + r() * (X1 - X0), 560 + r() * 160, 3.5, 2.2, r() * 3); c.fill(); }
    } else if (theme === 'night') {
      for (i = 0; i < 120; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.6).toFixed(2) + ')'; circ(c, X0 + r() * (X1 - X0), Y0 + r() * (440 - Y0), r() * 1.6 + 0.3); c.fill(); }
      glow(c, 1060, 130, 220, '#c9d6ff', 0.32);
      c.save(); c.beginPath(); c.rect(X0, Y0, X1 - X0, Y1 - Y0); c.arc(1078, 118, 38, 0, TAU, true); c.clip('evenodd');
      c.fillStyle = '#fff3cf'; circ(c, 1060, 130, 44); c.fill(); c.restore();
      // the city: two rows of towers with lit windows
      [[0.55, '#2b2170', 420, 0.12], [1, '#1b1450', 500, 0.18]].forEach(function (row, ri) {
        var rx = seeded(70 + ri * 11); x = X0;
        while (x < X1) {
          var bw2 = 44 + rx() * 70, bh2 = (90 + rx() * 200) * row[0] + (ri ? 30 : 60), top = 720 - bh2 - (ri ? 40 : 130);
          c.fillStyle = row[1]; c.fillRect(x, top, bw2, Y1 - top);
          if (rx() < 0.35) { c.fillRect(x + bw2 / 2 - 2, top - 30, 4, 30); c.fillStyle = '#ff5f8a'; circ(c, x + bw2 / 2, top - 30, 3); c.fill(); }
          for (var wy = top + 12; wy < 700; wy += 16) for (var wx = x + 7; wx < x + bw2 - 8; wx += 12) if (rx() < row[3]) { c.fillStyle = rx() < 0.7 ? 'rgba(255,214,130,.55)' : 'rgba(110,240,255,.5)'; c.fillRect(wx, wy, 6, 8); }
          x += bw2 + 3;
        }
      });
      // neon signs on two roofs
      c.lineCap = 'round'; c.lineJoin = 'round';
      [[220, 300, '#ff5fa8'], [1040, 330, '#5ff2ff']].forEach(function (s, k) {
        c.save(); c.translate(s[0], s[1]);
        c.globalAlpha = 0.35; c.strokeStyle = s[2]; c.lineWidth = 12; neonShape(c, k); c.stroke();
        c.globalAlpha = 1; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.stroke();
        c.restore();
      });
      c.fillStyle = vgrad(c, 640, Y1, [[0, 'rgba(18,13,54,0)'], [1, 'rgba(18,13,54,.85)']]); c.fillRect(X0, 640, X1 - X0, Y1 - 640);
    } else if (theme === 'ice') {
      glow(c, 300, 90, 360, '#ffffff', 0.6);
      mountains(c, X0, X1, Y1, 560, 330, 17, '#b9d8f2', '#ffffff', 'rgba(90,140,190,.22)');
      mountains(c, X0, X1, Y1, 610, 200, 29, '#9cc6e6', '#f4faff', 'rgba(60,110,160,.22)');
      var hs = hill(c, X0, X1, Y1, 640, 60, 3, '#eef7ff');
      for (i = 0; i < 16; i++) { x = X0 + 30 + r() * (X1 - X0 - 60); pine(c, x, hs(x) + 10, 0.55 + r() * 0.4, '#3f7f8f', '#ffffff'); }
      // a little village with warm windows
      [[160, 1], [1110, 0.9], [990, 0.7]].forEach(function (h, k) {
        var hx = h[0], hy = hs(hx) + 8, s = h[1];
        c.save(); c.translate(hx, hy); c.scale(s, s);
        c.fillStyle = '#c98b5e'; c.fillRect(-30, -40, 60, 40);
        c.fillStyle = '#7f4f3a'; c.beginPath(); c.moveTo(-38, -38); c.lineTo(0, -70); c.lineTo(38, -38); c.closePath(); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-40, -36); c.lineTo(0, -72); c.lineTo(40, -36); c.lineTo(34, -32); c.quadraticCurveTo(0, -52, -34, -32); c.closePath(); c.fill();
        c.fillStyle = '#ffd77a'; c.fillRect(-18, -28, 12, 12); c.fillRect(6, -28, 12, 12);
        c.fillStyle = '#6b4433'; c.fillRect(14, -66, 10, 18);
        c.restore();
      });
      hill(c, X0, X1, Y1, 690, 40, 21, '#ffffff');
    } else if (theme === 'space') {
      glow(c, 300, 220, 480, '#a050ff', 0.28); glow(c, 1000, 520, 420, '#3cb4ff', 0.2); glow(c, 700, 120, 300, '#ff5fa8', 0.12);
      for (i = 0; i < 170; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.7).toFixed(2) + ')'; circ(c, X0 + r() * (X1 - X0), Y0 + r() * (Y1 - Y0), r() * 1.5 + 0.3); c.fill(); }
      // a ringed planet
      c.save(); c.translate(1080, 150); c.rotate(-0.28);
      c.strokeStyle = 'rgba(255,214,170,.45)'; c.lineWidth = 7; ell(c, 0, 0, 96, 22); c.stroke();
      var pg = c.createLinearGradient(-50, -50, 50, 50); pg.addColorStop(0, '#ffb98c'); pg.addColorStop(1, '#b24f9a'); c.fillStyle = pg; circ(c, 0, 0, 52); c.fill();
      c.save(); circ(c, 0, 0, 52); c.clip(); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-60, -22, 120, 9); c.fillRect(-60, 6, 120, 6); c.fillStyle = 'rgba(40,10,60,.25)'; circ(c, 22, 20, 46); c.fill(); c.restore();
      c.beginPath(); c.ellipse(0, 0, 96, 22, 0, 0, Math.PI); c.stroke();
      c.restore();
      // a small blue planet
      var eg = c.createRadialGradient(176, 128, 4, 190, 140, 30); eg.addColorStop(0, '#9fe4ff'); eg.addColorStop(1, '#2a6fd0'); c.fillStyle = eg; circ(c, 190, 140, 28); c.fill();
      c.fillStyle = 'rgba(120,230,150,.6)'; ell(c, 182, 134, 10, 6, 0.4); c.fill(); ell(c, 200, 152, 7, 4, -0.3); c.fill();
      // the moon's ground with craters and the base
      var gy = hill(c, X0, X1, Y1, 660, 60, 7, '#5d5a86');
      c.fillStyle = vgrad(c, 600, Y1, [[0, '#8a87b4'], [1, '#4c4975']]);
      var gy2 = hill(c, X0, X1, Y1, 690, 36, 19, c.fillStyle);
      for (i = 0; i < 9; i++) { x = X0 + r() * (X1 - X0); var cy = gy2(x) + 14 + r() * 20, cr = 8 + r() * 16; c.fillStyle = 'rgba(40,36,80,.35)'; ell(c, x, cy, cr, cr * 0.35); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; ell(c, x, cy + 2, cr * 0.8, cr * 0.22); c.fill(); }
      c.save(); c.translate(1060, gy(1060) + 6);
      var dg = c.createLinearGradient(0, -70, 0, 0); dg.addColorStop(0, 'rgba(200,230,255,.7)'); dg.addColorStop(1, 'rgba(120,150,220,.45)');
      c.fillStyle = dg; c.beginPath(); c.arc(0, 0, 70, Math.PI, 0); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (i = 1; i < 4; i++) { c.beginPath(); c.arc(0, 0, 70, Math.PI + i * 0.78, Math.PI + i * 0.78 + 0.01); c.lineTo(0, 0); c.stroke(); }
      c.fillStyle = '#9a98c4'; c.fillRect(-90, -6, 180, 10);
      c.fillStyle = '#6f6ca0'; c.fillRect(80, -60, 4, 56); c.fillStyle = '#ff5f8a'; circ(c, 82, -62, 4); c.fill();
      c.restore();
    } else if (theme === 'beach') {
      glow(c, 960, 130, 460, '#fffbe0', 0.9, [0.2, 0.45]);
      c.fillStyle = '#fffbe8'; circ(c, 960, 130, 56); c.fill();
      cloud(c, 240, 130, 0.9, '#ffffff', '#e6f6ff', 0.9); cloud(c, 620, 90, 0.55, '#ffffff', '#e6f6ff', 0.75); cloud(c, 1250, 230, 0.7, '#ffffff', '#e6f6ff', 0.7);
      // the sea, an island and the shore
      c.fillStyle = vgrad(c, 480, 600, [[0, '#3fb6d8'], [1, '#7fdbe6']]); c.fillRect(X0, 480, X1 - X0, 140);
      c.fillStyle = 'rgba(60,150,120,.55)'; c.beginPath(); c.moveTo(420, 482); c.quadraticCurveTo(470, 440, 540, 450); c.quadraticCurveTo(590, 438, 640, 482); c.closePath(); c.fill();
      palm(c, 520, 470, 0.3, 'rgba(50,120,100,.7)', 0.4);
      c.fillStyle = 'rgba(255,255,255,.55)';
      for (i = 0; i < 40; i++) { var sx = X0 + r() * (X1 - X0), sy = 490 + r() * 110; c.fillRect(sx, sy, 10 + r() * 26, 2); }
      var sand = hill(c, X0, X1, Y1, 640, 50, 11, '#f6dca2');
      hill(c, X0, X1, Y1, 690, 30, 15, '#efcb85');
      for (i = 0; i < 30; i++) { x = X0 + r() * (X1 - X0); c.fillStyle = 'rgba(190,140,70,.35)'; circ(c, x, sand(x) + 20 + r() * 60, 1.6 + r() * 2); c.fill(); }
      palm(c, 70, 720, 1.25, '#2f7d6b', 1, '#3a9a7a');
      palm(c, 1215, 720, 1.1, '#2f7d6b', -1, '#3a9a7a');
      palm(c, 1100, 690, 0.65, 'rgba(47,125,107,.75)', -0.6, 'rgba(58,154,122,.75)');
      // a beach umbrella
      c.save(); c.translate(250, sand(250) + 30);
      c.strokeStyle = '#7a5a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(8, -80); c.stroke();
      c.translate(8, -80); c.rotate(0.1);
      for (i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ff6f61'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 56, Math.PI + i * Math.PI / 5, Math.PI + (i + 1) * Math.PI / 5); c.closePath(); c.fill(); }
      c.restore();
    }
    // soft haze over the middle so the court reads first, and a vignette
    var hz = c.createRadialGradient(W / 2, H * 0.5, 60, W / 2, H * 0.5, W * 0.62);
    hz.addColorStop(0, T.dark ? 'rgba(80,60,170,.10)' : 'rgba(255,255,255,.16)'); hz.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = hz; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    var vg = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, Math.max(X1 - X0, Y1 - Y0) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, T.dark ? 'rgba(4,2,20,.55)' : 'rgba(30,24,80,.2)');
    c.fillStyle = vg; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  }
  function neonShape(c, k) {
    c.beginPath();
    if (k === 0) { // a basketball
      c.arc(0, 0, 26, 0, TAU); c.moveTo(-26, 0); c.lineTo(26, 0); c.moveTo(0, -26); c.lineTo(0, 26);
      c.moveTo(-18, -18); c.quadraticCurveTo(-4, 0, -18, 18); c.moveTo(18, -18); c.quadraticCurveTo(4, 0, 18, 18);
    } else { // a star
      for (var i = 0; i < 10; i++) { var q = i % 2 ? 12 : 28, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      c.closePath();
    }
  }

  // ---------------- what moves ----------------
  var CROWD = ['#ff6f61', '#ffd166', '#5fe0b6', '#ffffff', '#b07cff', '#5ec4f2', '#ff9fb4', '#ffb340'];
  function crowd(c, W, t, ex, dark) {
    var r = seeded(91);
    for (var row = 0; row < 4; row++) {
      var y0 = 604 + row * 30, n = 34 + row * 2;
      for (var i = 0; i < n; i++) {
        var x = -40 + (i + (row % 2) * 0.5) * (W + 80) / n + (r() - 0.5) * 10;
        var col = CROWD[Math.floor(r() * CROWD.length)], ph = r() * TAU, jump = ex * Math.max(0, Math.sin(t * (9 + r() * 4) + ph)) * (10 + r() * 8);
        var yy = y0 - (W / 2 - Math.abs(x - W / 2)) * 0.065 + Math.sin(t * 1.3 + ph) * 0.8 - jump;
        c.fillStyle = dark ? mix(col, '#150f40', 0.78) : mix(col, '#3a64a8', 0.5);
        rr(c, x - 7, yy - 4, 14, 16, 6); c.fill();
        c.fillStyle = dark ? '#261d5e' : '#d9c3b8'; circ(c, x, yy - 9, 6); c.fill();
        if (ex > 0.3 && i % 3 === 0) { c.strokeStyle = c.fillStyle; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 6, yy - 2); c.lineTo(x - 10, yy - 16 - jump * 0.3); c.moveTo(x + 6, yy - 2); c.lineTo(x + 10, yy - 16 - jump * 0.3); c.stroke(); }
      }
    }
  }
  function ambient(c, theme, t, opts) {
    opts = opts || {};
    var W = A.W || 1280, H = 720, ex = opts.excite || 0, i, r, x, y, u;
    c.save();
    if (theme === 'court') {
      for (i = 0; i < 3; i++) { x = ((t * (8 + i * 5) + i * 520) % 1700) - 220; cloud(c, x, 90 + i * 70, 0.5 + i * 0.12, '#ffffff', '#dcefff', 0.55); }
      crowd(c, W, t, ex, false);
      if (ex > 0.05) { c.globalAlpha = ex * 0.9; for (i = 0; i < 26; i++) { r = seeded(i * 7 + 3); x = r() * W; y = 560 + r() * 140; if (Math.sin(t * 20 + i * 3.1) > 0.6) { c.fillStyle = '#ffffff'; A.twinkle(c, x, y - 20, 7, '#ffffff'); } } }
    } else if (theme === 'lime') {
      for (i = 0; i < 3; i++) { // butterflies
        var bx = ((t * 30 + i * 430) % 1600) - 160, by = 220 + i * 90 + Math.sin(t * 1.7 + i * 2) * 40, fl = Math.abs(Math.sin(t * 14 + i));
        c.save(); c.translate(bx, by); c.fillStyle = ['#ffb340', '#ff8fb0', '#8fd0ff'][i];
        ell(c, -6, -2, 7 * fl + 1, 6, -0.4); c.fill(); ell(c, 6, -2, 7 * fl + 1, 6, 0.4); c.fill();
        c.fillStyle = '#5a4030'; ell(c, 0, 0, 1.6, 5); c.fill(); c.restore();
      }
      c.fillStyle = 'rgba(255,255,255,.85)';
      for (i = 0; i < 16 + ex * 30; i++) { r = seeded(i * 13 + 1); u = (t * (0.03 + r() * 0.04) + r()) % 1; x = (r() * 1500 + u * 400) % 1400 - 60; y = 700 - u * 760 + Math.sin(t * 2 + i) * 14; circ(c, x, y, 1.6 + r() * 1.6); c.fill(); }
    } else if (theme === 'peach') {
      for (i = 0; i < 34 + ex * 40; i++) { // falling petals
        r = seeded(i * 17 + 5); u = (t * (0.05 + r() * 0.05) + r()) % 1;
        x = (r() * 1500 + u * 300 + Math.sin(t * 1.3 + i) * 30) % 1460 - 90; y = -40 + u * 800;
        c.save(); c.translate(x, y); c.rotate(t * (1 + r() * 2) + i); c.scale(1, Math.abs(Math.sin(t * 2.4 + i)) * 0.7 + 0.3);
        c.fillStyle = i % 3 ? 'rgba(255,214,226,.92)' : 'rgba(255,170,196,.92)';
        c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(6, -2, 0, 6); c.quadraticCurveTo(-6, -2, 0, -6); c.fill(); c.restore();
      }
    } else if (theme === 'night') {
      c.globalCompositeOperation = 'lighter';
      for (i = 0; i < 2; i++) { // searchlights
        var a = -Math.PI / 2 + Math.sin(t * 0.45 + i * 2.2) * 0.55, bx2 = i ? 1020 : 260, by2 = 720, L = 900;
        var gx = bx2 + Math.cos(a) * L, gy = by2 + Math.sin(a) * L;
        var g = c.createLinearGradient(bx2, by2, gx, gy); g.addColorStop(0, i ? 'rgba(95,242,255,.18)' : 'rgba(255,95,168,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(bx2, by2); c.lineTo(gx - Math.sin(a) * 90, gy + Math.cos(a) * 90); c.lineTo(gx + Math.sin(a) * 90, gy - Math.cos(a) * 90); c.closePath(); c.fill();
      }
      for (i = 0; i < 24; i++) { r = seeded(i * 29 + 7); var tw = 0.5 + 0.5 * Math.sin(t * (1.5 + r() * 2) + i); if (tw < 0.75) continue; A.twinkle(c, r() * 1400 - 60, r() * 420, 2 + tw * 3, 'rgba(255,255,255,' + ((tw - 0.75) * 3).toFixed(2) + ')'); }
      if (ex > 0.05) { c.globalAlpha = ex * 0.6; var fg = c.createLinearGradient(0, 400, 0, 720); fg.addColorStop(0, 'rgba(255,95,168,0)'); fg.addColorStop(1, 'rgba(255,95,168,.5)'); c.fillStyle = fg; c.fillRect(-100, 400, 1480, 360); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      crowd(c, W, t, ex, true);
    } else if (theme === 'ice') {
      for (i = 0; i < 70 + ex * 40; i++) { // snow, near flakes bigger and faster
        r = seeded(i * 7 + 2); var z = r(), sp = 30 + z * 60; u = (t * sp / 800 + r()) % 1;
        x = (r() * 1500 + Math.sin(t * (0.6 + z) + i) * 26 * (0.4 + z)) % 1460 - 90; y = -30 + u * 790;
        c.fillStyle = 'rgba(255,255,255,' + (0.5 + z * 0.45).toFixed(2) + ')'; circ(c, x, y, 1.2 + z * 3); c.fill();
      }
      [[164, 594], [1116, 600]].forEach(function (p, k) { // chimney smoke
        for (var s = 0; s < 4; s++) { u = (t * 0.25 + s / 4 + k * 0.3) % 1; c.fillStyle = 'rgba(255,255,255,' + (0.45 * (1 - u)).toFixed(2) + ')'; circ(c, p[0] + 10 + Math.sin(u * 5 + k) * 10 + u * 30, p[1] - 60 - u * 120, 6 + u * 16); c.fill(); }
      });
    } else if (theme === 'space') {
      for (i = 0; i < 30; i++) { r = seeded(i * 31 + 9); var tw2 = 0.5 + 0.5 * Math.sin(t * (1 + r() * 3) + i * 1.7); A.twinkle(c, r() * 1400 - 60, r() * 560, 1.5 + tw2 * 3.5, 'rgba(255,255,255,' + (0.25 + tw2 * 0.6).toFixed(2) + ')'); }
      var sh = (t * 0.22) % 1; // a shooting star now and then
      if (sh < 0.12) { u = sh / 0.12; var sx = 200 + u * 700, sy = 60 + u * 200; var sg = c.createLinearGradient(sx - 120, sy - 34, sx, sy); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,' + (0.9 * (1 - u)).toFixed(2) + ')'); c.strokeStyle = sg; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx - 120, sy - 34); c.lineTo(sx, sy); c.stroke(); }
      c.save(); c.translate(640 + Math.cos(t * 0.15) * 560, 110 + Math.sin(t * 0.15) * 40); c.rotate(0.4); // a satellite
      c.fillStyle = '#d7dcf5'; c.fillRect(-6, -5, 12, 10); c.fillStyle = '#5a7bd8'; c.fillRect(-26, -3, 16, 6); c.fillRect(10, -3, 16, 6);
      if (Math.sin(t * 5) > 0) { c.fillStyle = '#ff5f8a'; circ(c, 0, -8, 2); c.fill(); }
      c.restore();
    } else if (theme === 'beach') {
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.5; c.lineCap = 'round';
      for (i = 0; i < 4; i++) { var wy = 500 + i * 26, off = (t * (14 + i * 6)) % 80; c.beginPath(); for (x = -100 - off; x < 1400; x += 80) { c.moveTo(x, wy); c.quadraticCurveTo(x + 20, wy - 5, x + 40, wy); } c.stroke(); }
      for (i = 0; i < 3; i++) { // gulls
        var gx2 = ((t * (34 + i * 8) + i * 500) % 1700) - 200, gy2 = 150 + i * 60 + Math.sin(t + i) * 16, fl2 = Math.sin(t * 7 + i) * 6;
        c.strokeStyle = 'rgba(40,60,80,.7)'; c.lineWidth = 3; c.beginPath(); c.moveTo(gx2 - 14, gy2 - fl2); c.quadraticCurveTo(gx2 - 6, gy2 - 6 - fl2 * 0.5, gx2, gy2); c.quadraticCurveTo(gx2 + 6, gy2 - 6 - fl2 * 0.5, gx2 + 14, gy2 - fl2); c.stroke();
      }
      c.globalCompositeOperation = 'lighter';
      for (i = 0; i < 18; i++) { r = seeded(i * 11 + 4); var sp2 = Math.sin(t * (2 + r() * 3) + i * 1.9); if (sp2 < 0.7) continue; A.twinkle(c, 700 + r() * 520, 490 + r() * 100, 3 + (sp2 - 0.7) * 16, 'rgba(255,255,230,.8)'); }
      c.globalCompositeOperation = 'source-over';
    }
    c.restore();
  }

  A.bg = bg; A.ambient = ambient; A.cloud = cloud; A.glow = glow; A.vgrad = vgrad;
})(window.BHA);
