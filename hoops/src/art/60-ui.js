/* Boing Hoops art, part 7: pictures for the screens and the aim.
   trophy(c, x, y, s, won), aim(c, x, y, ang, pow, charging, color, dots, isBot, o), modeIcon(c, mode, w, h, t),
   levelThumb(c, L, world, w, h) (a small picture of a level), bubble(c, x, y, text, col, k) (a speech bubble, k 0..1 grows it). */
(function (A) {
  'use strict';
  var TAU = A.TAU, ell = A.ell, circ = A.circ, rr = A.rr, rgba = A.rgba, mix = A.mix;
  var OL = '#2a1f45';

  function trophy(c, x, y, s, won) {
    c.save(); c.translate(x, y); c.scale(s, s);
    function cup() { c.beginPath(); c.moveTo(-15, -19); c.lineTo(15, -19); c.bezierCurveTo(15, -4, 10, 3, 0, 4); c.bezierCurveTo(-10, 3, -15, -4, -15, -19); c.closePath(); }
    function handles() { c.beginPath(); c.arc(-15, -11, 6.5, Math.PI * 0.5, Math.PI * 1.5); c.moveTo(15, -17.5); c.arc(15, -11, 6.5, -Math.PI * 0.5, Math.PI * 0.5); }
    if (won) {
      var g = c.createLinearGradient(-15, -19, 15, 10); g.addColorStop(0, '#fff6b8'); g.addColorStop(0.4, '#ffd23f'); g.addColorStop(0.75, '#f0a516'); g.addColorStop(1, '#c97a08');
      handles(); c.strokeStyle = OL; c.lineWidth = 6.5; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#ffcf3a'; c.lineWidth = 3; c.stroke();
      rr(c, -4, 2, 8, 9, 2); c.fillStyle = '#e8a91c'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = OL; c.stroke();
      rr(c, -12, 10, 24, 7, 2.5); c.fillStyle = g; c.fill(); c.stroke();
      cup(); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.85)'; rr(c, -10, -16, 3.6, 12, 1.8); c.fill();
      A.star5(c, 2, -9.5, 5.2, 0.45); c.fillStyle = '#fff8d0'; c.fill();
    } else {
      handles(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3.4; c.lineCap = 'round'; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.14)';
      rr(c, -4, 2, 8, 9, 2); c.fill(); rr(c, -12, 10, 24, 7, 2.5); c.fill();
      cup(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 2.2; c.stroke();
    }
    c.restore();
  }

  // the aim: a needle sweeping its range while waiting; while powering up, a ring of power and the path's dots
  function aim(c, x, y, ang, pow, charging, color, dots, isBot, o) {
    o = o || {};
    var a = ang * Math.PI / 180, dx = Math.cos(a), dy = -Math.sin(a), A0 = isBot ? 0.4 : 1;
    c.save(); c.globalAlpha *= A0; c.lineCap = 'round'; c.lineJoin = 'round';
    if (!charging) {
      if (o.range) { // the range the needle sweeps
        var a0 = -o.range[1] * Math.PI / 180, a1 = -o.range[0] * Math.PI / 180;
        c.beginPath(); c.arc(x, y, 64, a0, a1); c.strokeStyle = 'rgba(255,255,255,.26)'; c.lineWidth = 12; c.stroke();
        c.setLineDash([1, 9]); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3.4; c.stroke(); c.setLineDash([]);
      }
      var r0 = 34, r1 = 92;
      c.beginPath(); c.moveTo(x + dx * r0 - dy * 5, y + dy * r0 + dx * 5); c.lineTo(x + dx * r1, y + dy * r1); c.lineTo(x + dx * r0 + dy * 5, y + dy * r0 - dx * 5); c.closePath();
      c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = OL; c.stroke();
      c.save(); c.translate(x + dx * (r1 + 6), y + dy * (r1 + 6)); c.rotate(Math.atan2(dy, dx));
      c.beginPath(); c.moveTo(13, 0); c.lineTo(-7, -11); c.quadraticCurveTo(-2, 0, -7, 11); c.closePath();
      c.fillStyle = color; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); c.restore();
    } else {
      if (dots) for (var i = 0; i < dots.length; i += 2) {
        var k = i / dots.length; c.globalAlpha = A0 * (1 - k * 0.85);
        circ(c, dots[i], dots[i + 1], 6.2 - k * 2.8); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = OL; c.stroke();
      }
      c.globalAlpha = A0;
      var R = 38, st = -Math.PI / 2, pc = pow < 0.5 ? A.mixHex('#5fe0b6', '#ffcf3a', pow * 2) : A.mixHex('#ffcf3a', '#ff4d5a', (pow - 0.5) * 2);
      c.beginPath(); c.arc(x, y, R, 0, TAU); c.strokeStyle = 'rgba(20,14,48,.55)'; c.lineWidth = 11; c.stroke();
      c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.arc(x, y, R, st, st + TAU * Math.max(0.02, pow)); c.strokeStyle = rgba(pc, 0.35); c.lineWidth = 16; c.stroke(); c.restore();
      c.beginPath(); c.arc(x, y, R, st, st + TAU * Math.max(0.02, pow)); c.strokeStyle = pc; c.lineWidth = 6.5; c.stroke();
      // the tip of the power
      var ta = st + TAU * Math.max(0.02, pow); circ(c, x + Math.cos(ta) * R, y + Math.sin(ta) * R, 5.5); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = OL; c.stroke();
      // the locked angle
      c.beginPath(); c.moveTo(x + dx * (R + 7), y + dy * (R + 7)); c.lineTo(x + dx * (R + 22), y + dy * (R + 22)); c.strokeStyle = OL; c.lineWidth = 8; c.stroke(); c.strokeStyle = color; c.lineWidth = 4; c.stroke();
    }
    c.restore();
  }

  // little pictures on the mode cards (w×h, any size; drawn centred)
  function modeIcon(c, mode, w, h, t) {
    t = t || 0;
    c.save(); var s = Math.min(w / 160, h / 110); c.translate(w / 2, h / 2 + 6 * s); c.scale(s, s);
    function put(id, x, y, k, st) { c.save(); c.translate(x, y); c.scale(k, k); A.blob(c, id, 0, 0, st); c.restore(); }
    function hoopMini(x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); var h = { x: 0, y: 0, rim: 56, side: 0, noMark: true }; A.hoopBack(c, h, null, t); A.hoopFront(c, h, A.staticNet(h, 0.3), t, null, { noMark: true }); c.restore(); }
    if (mode === 'duo') {
      hoopMini(0, -34, 0.42);
      put('mochi', -40, 46, 0.62, { mood: 'happy', t: t, look: [0.6, -0.6], p: 0 });
      put('berry', 40, 46, 0.62, { mood: 'idle', t: t + 0.4, look: [-0.6, -0.6], p: 1, facing: -1, holding: true });
      A.ball(c, { x: 40 + -6 * 0.62, y: 46 - 80 * 0.62, r: 26 * 0.62, rot: 0.4 }, 1, 1, 'berry', { still: 1 });
    } else if (mode === 'bot') {
      put('mint', -42, 46, 0.62, { mood: 'idle', t: t, hold: true, pow: 0.6, holding: true, sq: 0.3, look: [0.6, -0.5], p: 0 });
      A.ball(c, { x: -42 + 7 * 0.62, y: 46 - 74 * 0.62, r: 26 * 0.62, rot: 0.4 }, 0, 1, 'mint', { still: 1 });
      put('sky', 42, 46, 0.62, { mood: 'idle', bot: true, t: t, look: [-0.6, -0.4], p: 1, facing: -1 });
      vs(c, 0, 10, 24);
    } else if (mode === 'net') {
      put('peach', -40, 46, 0.6, { mood: 'happy', t: t, look: [0.5, -0.5], p: 0 });
      put('coco', 40, 46, 0.6, { mood: 'proud', t: t + 0.3, look: [-0.5, -0.5], p: 1, facing: -1 });
      c.save(); c.translate(0, -22); c.strokeStyle = '#ffffff'; c.lineCap = 'round';
      [14, 26, 38].forEach(function (r, i) { c.globalAlpha = 0.95 - i * 0.22; c.lineWidth = 6; c.beginPath(); c.arc(0, 14, r, -Math.PI * 0.8, -Math.PI * 0.2); c.stroke(); });
      c.globalAlpha = 1; c.fillStyle = '#ffffff'; circ(c, 0, 14, 5); c.fill(); c.restore();
    } else if (mode === 'solo') {
      hoopMini(36, -30, 0.44);
      put('peach', -36, 48, 0.62, { mood: 'throw', t: t, look: [0.7, -0.7], p: 0, hop: 6 });
      [[-14, 8], [4, -14], [22, -30]].forEach(function (p, i) { c.globalAlpha = 0.4 + i * 0.2; circ(c, p[0], p[1], 3.6); c.fillStyle = '#fff'; c.fill(); }); c.globalAlpha = 1;
      [-1, 0, 1].forEach(function (k) { A.star5(c, 36 + k * 20, 30 - (k ? 0 : 6), 9, 0.46); c.fillStyle = '#ffd23f'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = OL; c.stroke(); });
    } else if (mode === 'blitz') {
      c.save(); c.translate(26, -2);
      circ(c, 0, 0, 34); var g = c.createRadialGradient(-8, -10, 2, 0, 0, 34); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dfe4ff'); c.fillStyle = g; c.fill(); c.lineWidth = 4; c.strokeStyle = OL; c.stroke();
      rr(c, -7, -46, 14, 9, 3); c.fillStyle = '#ff6f61'; c.fill(); c.lineWidth = 3; c.stroke();
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + TAU * (0.25 + (t * 0.1) % 0.75)); c.closePath(); c.fillStyle = 'rgba(255,111,97,.35)'; c.fill();
      c.lineCap = 'round'; c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -22); c.stroke();
      var ha = -Math.PI / 2 + TAU * (0.25 + (t * 0.1) % 0.75); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ha) * 16, Math.sin(ha) * 16); c.stroke();
      circ(c, 0, 0, 3.4); c.fillStyle = OL; c.fill();
      c.restore();
      A.ball(c, { x: -36, y: 26, r: 22, rot: t * 4 }, 0, 1, 'mochi', { still: 1 });
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.lineCap = 'round';
      [[-66, 8], [-70, 22], [-64, 36]].forEach(function (p) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] - 18, p[1]); c.stroke(); });
    }
    c.restore();
  }
  function vs(c, x, y, size) {
    c.save(); c.font = '700 ' + size + 'px Fredoka, "BHRound", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = size * 0.22; c.strokeStyle = OL; c.strokeText('VS', x, y); c.fillStyle = '#ffd23f'; c.fillText('VS', x, y); c.restore();
  }

  // a small picture of a level: its sky, its parts and hoops, where the player stands
  function levelThumb(c, L, world, w, h) {
    var T = A.THEMES[L.theme] || A.THEMES.court, s = Math.min(w / 1280, h / 720);
    c.save(); c.scale(s, s);
    var g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, T.sky[0]); g.addColorStop(0.6, T.sky[1]); g.addColorStop(1, T.sky[2]); c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
    if (T.dark) { var r = A.seeded(L.id.length * 31); c.fillStyle = 'rgba(255,255,255,.7)'; for (var i = 0; i < 40; i++) { circ(c, r() * 1280, r() * 500, 2 + r() * 2); c.fill(); } }
    if (L.drag) A.deep(c, 0, 0, 1280, 720, 2);
    A.bigWheel(c, world, 0, L.theme);
    if (L.rule && L.rule.k === 'big') A.endZones(c, L.rule.x, ['#ffaa3b', '#ff6f91'], 0, -1);
    if (L.wrap) A.joined(c, L.wrap, 0.4);
    if (L.tilt && L.tilt.still) A.compass(c, 0.5, 0);
    if (L.me && L.me.lift) [L.p1, L.p2].forEach(function (q) { if (q) A.pillar(c, q.x, q.y, 0, L.theme); });
    A.hoopRigs(c, world.hoops, 0, L.theme, 0, 0);
    world.parts.forEach(function (p) { if (p.t === 'zone' || p.t === 'portal') A.part(c, p, 0, L.theme); });
    world.hoops.forEach(function (hp) { A.hoopBack(c, hp, null, 0, L.theme); });
    world.parts.forEach(function (p) { if (p.t !== 'zone' && p.t !== 'portal' && p.t !== 'pool') A.part(c, p, 0, L.theme); });
    var sp = L.p1; c.save(); c.translate(sp.x, sp.y); c.scale(1.5, 1.5); A.blob(c, 'mochi', 0, 0, { mood: 'idle', t: 1, look: [0.6, -0.5] }); c.restore();
    if (world.big) A.ball(c, world.big, -1, 1, null, { still: 1, t: 0 });
    world.parts.forEach(function (p) { A.partFront(c, p, 0, L.theme); });
    world.parts.forEach(function (p) { if (p.t === 'pool') A.part(c, p, 0, L.theme); });
    world.hoops.forEach(function (hp) { A.hoopFront(c, hp, A.staticNet(hp, 0), 0, L.theme, { noMark: true }); });
    if (L.tilt && !L.tilt.still) A.sea(c, 0, 1280, 720, 1);
    if (L.dark) { var dg = c.createRadialGradient(640, 330, 60, 640, 360, 760); dg.addColorStop(0, 'rgba(7,3,24,.2)'); dg.addColorStop(0.4, 'rgba(7,3,24,.62)'); dg.addColorStop(1, 'rgba(7,3,24,.9)'); c.fillStyle = dg; c.fillRect(0, 0, 1280, 720); }
    c.restore();
  }

  // a speech bubble pointing down at (x, y)
  function bubble(c, x, y, text, col, k, font, lim) { // lim: [left, right] of what can be seen; the box moves over to stay inside, its tip stays at x
    if (k <= 0) return;
    c.save(); c.translate(x, y); var sc = k < 1 ? 0.4 + 0.6 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.12 : 1; c.scale(sc, sc);
    c.font = font || '700 26px Fredoka, "BHRound", sans-serif';
    var tw = Math.max(40, c.measureText(text).width), bw = tw + 30, bh = 46, bx = -bw / 2;
    if (lim) bx = Math.min(-26, Math.max(26 - bw, Math.max(lim[0] + 8 - x, Math.min(lim[1] - 8 - x - bw, bx))));
    c.beginPath(); rrPath(c, bx, -bh - 14, bw, bh, 18); c.moveTo(-9, -15); c.lineTo(0, -2); c.lineTo(9, -15);
    c.fillStyle = 'rgba(20,14,48,.25)'; c.save(); c.translate(0, 4); c.fill(); c.restore();
    c.beginPath(); rrPath(c, bx, -bh - 14, bw, bh, 18); c.fillStyle = '#ffffff'; c.fill();
    c.beginPath(); c.moveTo(-10, -15.5); c.lineTo(0, -2); c.lineTo(10, -15.5); c.closePath(); c.fill();
    c.beginPath(); rrPath(c, bx, -bh - 14, bw, bh, 18); c.lineWidth = 3; c.strokeStyle = col || OL; c.stroke();
    c.fillStyle = OL; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, bx + bw / 2, -bh / 2 - 13);
    c.restore();
  }
  function rrPath(c, x, y, w, h, r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  A.trophy = trophy; A.aim = aim; A.modeIcon = modeIcon; A.levelThumb = levelThumb; A.bubble = bubble; A.vs = vs;
})(window.BHA);
