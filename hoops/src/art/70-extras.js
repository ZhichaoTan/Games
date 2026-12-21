/* Boing Hoops art, part 8: the extra switches, the odd worlds and the new ways to win.
   icon(c, name, x, y, s) draws a little picture of an item, an event, a switch or a rule (s = 1: 56 px wide); iconCanvas(name, px) one for the page.
   Everything else is drawn on the court by the app's 40-draw.js: item bubbles, the golden ball, a dizzy player's stars, ice, the shield, the crown,
   the dummy, the pillar under a rising player, the sea round a ship, the sea bed, joined edges, the arrow that says where down is, the wind, the dark. */
(function (A) {
  'use strict';
  var TAU = A.TAU, ell = A.ell, circ = A.circ, rr = A.rr, rgba = A.rgba, OL = '#2a1f45', chev = A.chevron;
  function out(c, col, lw) { c.lineWidth = lw || 3; c.strokeStyle = col || OL; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lg(c, y0, y1, a, b) { var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function kball(c, k, x, y, r) { A.ball(c, { x: x, y: y, r: r, rot: 0.4, k: k }, 0, 1, null, { still: 1, t: 1, bare: 1 }); }
  function hoopI(c, x, y, w, col) { // a small hoop with its net
    c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); for (var i = -2; i <= 2; i++) { c.moveTo(i * w * 0.42, 2); c.lineTo(i * w * 0.26 + (i > 0 ? -1 : 1) * w * 0.1, w * 0.95); } c.moveTo(-w * 0.72, w * 0.36); c.lineTo(w * 0.72, w * 0.36); c.moveTo(-w * 0.62, w * 0.7); c.lineTo(w * 0.62, w * 0.7); c.strokeStyle = '#ffffff'; c.lineWidth = 2.6; c.stroke();
    ell(c, 0, 0, w, w * 0.22); c.lineWidth = 8; c.strokeStyle = OL; c.stroke(); c.lineWidth = 4.2; c.strokeStyle = col || '#ff6a2b'; c.stroke(); c.restore();
  }
  function arrow(c, x, y, a, len, col, lw) { // a short arrow, its tip at (x, y) + len along a
    c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.moveTo(len - 7, -6.5); c.lineTo(len, 0); c.lineTo(len - 7, 6.5);
    c.strokeStyle = OL; c.lineWidth = (lw || 4) + 4; c.stroke(); c.strokeStyle = col || '#ffffff'; c.lineWidth = lw || 4; c.stroke(); c.restore();
  }
  function put(c, id, x, y, k, st) { c.save(); c.translate(x, y); c.scale(k, k); st.t = st.t || 1.2; A.blob(c, id, 0, 0, st); c.restore(); }
  function star(c, x, y, r, rot) { A.star5(c, x, y, r, 0.48, rot || 0); c.fillStyle = '#ffd23f'; c.fill(); out(c, OL, Math.max(2, r * 0.22)); }
  function crownPath(c) { c.beginPath(); c.moveTo(-22, 12); c.lineTo(-26, -13); c.lineTo(-11, -2); c.lineTo(0, -20); c.lineTo(11, -2); c.lineTo(26, -13); c.lineTo(22, 12); c.closePath(); }
  function flake(c, r, col, lw) {
    c.save(); c.lineCap = 'round'; for (var k = 0; k < 6; k++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(-r * 0.28, -r * 0.86); c.lineTo(0, -r * 0.58); c.lineTo(r * 0.28, -r * 0.86); c.strokeStyle = OL; c.lineWidth = lw + 4; c.stroke(); }
    for (k = 0; k < 6; k++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(-r * 0.28, -r * 0.86); c.lineTo(0, -r * 0.58); c.lineTo(r * 0.28, -r * 0.86); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); } c.restore();
  }
  function bulb(c, on) {
    circ(c, 0, -5, 17); c.fillStyle = on ? '#ffe27a' : '#4b4680'; c.fill(); out(c, OL, 3.4); rr(c, -8, 11, 16, 11, 3); c.fillStyle = '#cfd2ea'; c.fill(); out(c, OL, 3); c.beginPath(); c.moveTo(-7, 16.5); c.lineTo(7, 16.5); out(c, OL, 2);
    c.beginPath(); c.moveTo(-5, 8); c.lineTo(-6, -4); c.lineTo(-1.5, 1); c.lineTo(1.5, 1); c.lineTo(6, -4); c.lineTo(5, 8); out(c, on ? '#e0861a' : '#8c88be', 2.4); ell(c, -7, -12, 4, 2.6, -0.7); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill();
  }
  var ICON = {
    // items
    triple: function (c) { kball(c, '', 0, -12, 12); kball(c, '', -14, 10, 12); kball(c, '', 14, 10, 12); },
    mini: function (c) { kball(c, '', 0, 0, 9); for (var k = 0; k < 4; k++) { var a = Math.PI / 4 + k * TAU / 4; arrow(c, Math.cos(a) * 27, Math.sin(a) * 27, a + Math.PI, 11, '#7fe3ff'); } },
    home: function (c) { kball(c, 'home', -1, 3, 18); c.beginPath(); c.arc(2, 2, 26, -2.4, -0.5); c.setLineDash([1, 8]); c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.stroke(); c.setLineDash([]); },
    bomb: function (c) { kball(c, 'bomb', -3, 6, 17); },
    shield: function (c) { c.beginPath(); c.moveTo(0, -25); c.quadraticCurveTo(12, -18, 23, -18); c.bezierCurveTo(24, 6, 14, 20, 0, 27); c.bezierCurveTo(-14, 20, -24, 6, -23, -18); c.quadraticCurveTo(-12, -18, 0, -25); c.closePath(); c.fillStyle = lg(c, -24, 26, '#b8ffd4', '#2fb879'); c.fill(); out(c, OL, 3.6); c.beginPath(); c.moveTo(0, -17); c.lineTo(0, 18); c.moveTo(-15, -3); c.lineTo(15, -3); out(c, '#ffffff', 5); },
    freeze: function (c) { flake(c, 25, '#c9f2ff', 4.6); },
    spin: function (c) { c.beginPath(); c.arc(0, 0, 19, -2.4, 2.2); out(c, OL, 9); out(c, '#c9a3ff', 5); chev(c, Math.cos(2.2) * 19, Math.sin(2.2) * 19, 8, 2.2 + Math.PI / 2, '#c9a3ff', 5); arrow(c, -4, 6, -0.9, 19, '#ffffff', 4); },
    wall: function (c) { rr(c, 2, -24, 17, 48, 8); c.fillStyle = lg(c, -24, 24, '#ffc6e2', '#f2659f'); c.fill(); out(c, OL, 3.4); c.fillStyle = 'rgba(255,255,255,.7)'; rr(c, 6, -18, 4, 22, 2); c.fill(); kball(c, '', -13, -6, 9); c.beginPath(); c.moveTo(-6, 6); c.lineTo(-14, 16); c.lineTo(-22, 20); out(c, '#ffffff', 3); },
    big: function (c) { kball(c, '', 0, 0, 17); for (var k = 0; k < 4; k++) { var a = Math.PI / 4 + k * TAU / 4; chev(c, Math.cos(a) * 25, Math.sin(a) * 25, 5.4, a, '#ffb35c', 4); } },
    scope: function (c) { circ(c, 4, -3, 16); c.fillStyle = 'rgba(180,235,255,.35)'; c.fill(); out(c, OL, 7); out(c, '#ffffff', 3.6); c.beginPath(); c.moveTo(4, -26); c.lineTo(4, -13); c.moveTo(4, 7); c.lineTo(4, 20); c.moveTo(-19, -3); c.lineTo(-6, -3); c.moveTo(14, -3); c.lineTo(27, -3); out(c, OL, 6); out(c, '#ff6f61', 3); circ(c, 4, -3, 3); c.fillStyle = '#ff6f61'; c.fill(); },
    // events
    moon: function (c) { c.beginPath(); c.arc(-3, 0, 20, -1.1, 1.9 + Math.PI * 0.6); c.quadraticCurveTo(12, 4, 6, -17.8); c.closePath(); c.fillStyle = '#fff0b0'; c.fill(); out(c, OL, 3.4); arrow(c, 16, 20, -Math.PI / 2, 24, '#9fe6ff', 4.4); },
    heavy: function (c) { c.beginPath(); c.arc(0, -13, 8, 0, TAU); out(c, OL, 9); out(c, '#aab0cc', 4.6); c.beginPath(); c.moveTo(-14, -8); c.lineTo(14, -8); c.lineTo(23, 21); c.lineTo(-23, 21); c.closePath(); c.fillStyle = lg(c, -8, 21, '#8d95b8', '#4b5274'); c.fill(); out(c, OL, 3.6); chev(c, 0, 7, 8, Math.PI / 2, '#ffffff', 4.4); },
    wind: function (c) { [[-24, -10, 30, -8], [-26, 3, 40, 0], [-18, 15, 24, 9]].forEach(function (q, i) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0] + q[2], q[1]); if (i !== 1) c.arc(q[0] + q[2], q[1] + (i ? 6 : -6), 6, i ? -Math.PI / 2 : Math.PI / 2, i ? Math.PI * 0.8 : -Math.PI * 0.8, !i); else c.arc(q[0] + q[2] + 2, q[1] - 7, 7, Math.PI / 2, -Math.PI * 0.8, true); out(c, OL, 8.4); out(c, '#d6f3ff', 4.4); }); },
    bighoop: function (c) { hoopI(c, 0, -8, 25); },
    tinyhoop: function (c) { hoopI(c, 0, -4, 11); arrow(c, -28, -4, 0, 11, '#ffffff'); arrow(c, 28, -4, Math.PI, 11, '#ffffff'); },
    roam: function (c) { hoopI(c, 0, -2, 14); chev(c, -23, -2, 7, Math.PI, '#ffe14d', 4.4); chev(c, 23, -2, 7, 0, '#ffe14d', 4.4); },
    rain: function (c) { [[-15, 2], [2, -10], [16, 10]].forEach(function (q) { c.beginPath(); c.moveTo(q[0], q[1] - 12); c.lineTo(q[0], q[1] - 23); c.moveTo(q[0] - 6, q[1] - 11); c.lineTo(q[0] - 6, q[1] - 18); out(c, 'rgba(255,255,255,.85)', 2.6); kball(c, '', q[0], q[1], 9.6); }); },
    dark: function (c) { bulb(c, false); },
    fast: function (c) { c.beginPath(); c.arc(0, 8, 23, Math.PI, 0); out(c, OL, 8); out(c, '#ff8a5c', 4.6); arrow(c, -2, 9, -0.75, 24, '#ffffff', 4.6); [[-24, 16], [-16, 23]].forEach(function (q) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0] + 17, q[1]); out(c, '#ffe14d', 3.2); }); },
    // switches
    stun: function (c) { put(c, 'berry', 0, 27, 0.66, { mood: 'dizzy' }); star(c, -19, -15, 8, -0.3); star(c, 2, -21, 9); star(c, 21, -13, 7.4, 0.4); },
    jump: function (c) { put(c, 'mint', 0, 13, 0.62, { mood: 'happy' }); ell(c, 0, 25, 17, 3.4); c.fillStyle = 'rgba(20,12,46,.35)'; c.fill(); chev(c, -24, 2, 6, -Math.PI / 2, '#ffe14d', 4); chev(c, 24, 2, 6, -Math.PI / 2, '#ffe14d', 4); },
    items: function (c) { A.soap(c, 0, 0, 25, 1, 0); c.font = '700 34px Fredoka, "BHRound", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = OL; c.strokeText('?', 0, 2); c.fillStyle = '#ffe14d'; c.fillText('?', 0, 2); },
    multi: function (c) { [[-14, 13, 9], [2, 0, 10.5], [16, -15, 9]].forEach(function (q) { c.beginPath(); c.moveTo(q[0] - 18, q[1] + 9); c.lineTo(q[0] - 7, q[1] + 3); out(c, 'rgba(255,200,120,.9)', 5); kball(c, '', q[0], q[1], q[2]); }); },
    event: function (c) { c.beginPath(); c.moveTo(6, -26); c.lineTo(-17, 4); c.lineTo(-3, 4); c.lineTo(-8, 26); c.lineTo(17, -6); c.lineTo(2, -6); c.closePath(); c.fillStyle = lg(c, -26, 26, '#fff3a0', '#ffb52e'); c.fill(); out(c, OL, 3.6); },
    gold: function (c) { A.goldBall(c, { x: 0, y: 0, r: 17, a: 0.4, vx: 0 }, 1); },
    flap: function (c) { kball(c, '', 0, -9, 13); chev(c, 0, 13, 8, -Math.PI / 2, '#ffffff', 4.4); chev(c, 0, 23, 8, -Math.PI / 2, '#8fe9ff', 4.4); },
    steal: function (c) { kball(c, '', -13, 4, 12); kball(c, 'home', 14, 4, 12); c.beginPath(); c.arc(0, -4, 17, -2.5, -0.62); out(c, OL, 8); out(c, '#ffe14d', 4.2); chev(c, Math.cos(-2.5) * 17, -4 + Math.sin(-2.5) * 17, 6, -2.5 - Math.PI / 2, '#ffe14d', 4.2); },
    grow: function (c) { hoopI(c, 0, -2, 13); chev(c, -25, -2, 7, Math.PI, '#7fffc4', 4.4); chev(c, 25, -2, 7, 0, '#7fffc4', 4.4); chev(c, 0, -20, 7, -Math.PI / 2, '#7fffc4', 4.4); },
    help: function (c) { circ(c, 0, 0, 17); out(c, OL, 19); c.lineWidth = 13; c.strokeStyle = '#ffffff'; c.stroke(); for (var k = 0; k < 4; k++) { c.beginPath(); c.arc(0, 0, 17, k * TAU / 4 + 0.4, k * TAU / 4 + 1.17); c.lineCap = 'butt'; c.lineWidth = 13; c.strokeStyle = '#ff6f61'; c.stroke(); } },
    rules: function (c) { c.save(); c.translate(0, 3); crownPath(c); c.fillStyle = lg(c, -20, 14, '#fff0a0', '#ffb52e'); c.fill(); out(c, OL, 3.6); [[-26, -13], [0, -20], [26, -13]].forEach(function (q, i) { circ(c, q[0], q[1], 4.2); c.fillStyle = i === 1 ? '#ff6f91' : '#7fe3ff'; c.fill(); out(c, OL, 2.6); }); c.restore(); },
    // rules
    both: function (c) { hoopI(c, -13, -4, 11); hoopI(c, 13, -4, 11); },
    lamps: function (c) { A.glowAt(c, 0, -5, 30, '#ffd97a', 0.5); bulb(c, true); },
    paint: function (c, a, b) { rr(c, -25, -8, 50, 18, 8); c.fillStyle = a || '#ffaa3b'; c.fill(); out(c, OL, 3.4); c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, -18, -4, 26, 4, 2); c.fill(); c.beginPath(); c.moveTo(-14, 10); c.quadraticCurveTo(-13, 22, -9, 10); c.moveTo(4, 10); c.quadraticCurveTo(6, 18, 9, 10); c.fillStyle = a || '#ffaa3b'; c.fill(); out(c, OL, 2.6); },
    boss: function (c) { circ(c, 0, 3, 21); c.fillStyle = lg(c, -18, 24, '#c58bff', '#7040c8'); c.fill(); out(c, OL, 3.6); [[-15, -13, -0.5], [15, -13, 0.5]].forEach(function (q) { c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); c.beginPath(); c.moveTo(-6, 5); c.lineTo(0, -12); c.lineTo(6, 5); c.closePath(); c.fillStyle = '#ffe6b0'; c.fill(); out(c, OL, 3); c.restore(); }); A.eyes(c, 0, 0, 8, 6.4, [0, 0.2], 0); c.beginPath(); c.moveTo(-9, 12); c.lineTo(-4.5, 16); c.lineTo(0, 12); c.lineTo(4.5, 16); c.lineTo(9, 12); out(c, OL, 2.8); },
    pop: function (c) { c.beginPath(); c.moveTo(0, 16); c.quadraticCurveTo(-5, 22, 0, 28); out(c, '#ffffff', 2.4); ell(c, 0, -5, 17, 20); c.fillStyle = lg(c, -24, 16, '#ffb0c2', '#ff4d74'); c.fill(); out(c, OL, 3.4); c.beginPath(); c.moveTo(-4, 19); c.lineTo(4, 19); c.lineTo(0, 13); c.closePath(); c.fillStyle = '#ff4d74'; c.fill(); out(c, OL, 2.4); ell(c, -6, -13, 4, 6, 0.5); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); },
    potato: function (c) { A.ball(c, { x: -2, y: 5, r: 18, rot: 0, k: 'big', look: 'fuse' }, -1, 1, null, { still: 1, t: 1 }); },
    bigball: function (c) { A.ball(c, { x: 0, y: 0, r: 23, rot: 0.3, k: 'big' }, -1, 1, null, { still: 1, t: 1 }); },
    king: function (c) { ICON.rules(c); },
    dodge: function (c) { [[22, '#ffffff'], [15, '#ff6f61'], [8, '#ffffff'], [3, '#ff6f61']].forEach(function (q, i) { circ(c, 0, 0, q[0]); c.fillStyle = q[1]; c.fill(); if (!i) out(c, OL, 3.4); }); },
    stars: function (c) { star(c, 0, 1, 24); ell(c, -7, -6, 4, 2.4, -0.8); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); }
  };
  function icon(c, name, x, y, s, a, b) { var f = ICON[name]; if (!f) return; c.save(); c.translate(x, y); c.scale(s || 1, s || 1); f(c, a, b); c.restore(); }
  var icons = {};
  function iconCanvas(name, px, a) { // a copy of a cached picture, to put in the page
    var k = name + '|' + px + '|' + (a || ''), src = icons[k], z = 2.5;
    if (!src) { src = icons[k] = document.createElement('canvas'); src.width = src.height = Math.round(px * z); var x = src.getContext('2d'); x.scale(z, z); icon(x, name, px / 2, px / 2, px / 64, a); }
    var o = document.createElement('canvas'); o.width = src.width; o.height = src.height; o.style.width = o.style.height = px + 'px'; o.getContext('2d').drawImage(src, 0, 0); return o;
  }

  // an item floats in a soap bubble. col: its colour; bad: it is for the other player (a violet disc instead of a white one)
  function itemBubble(c, it, t, col, bad) {
    var x = it.x, y = it.y, r = it.r, k = Math.min(1, it.a / 0.35), old = it.a > 12.6 ? (Math.floor(it.a * 7) % 2 ? 0.45 : 1) : 1, z = (0.3 + 0.7 * (1 - Math.pow(1 - k, 3))) * (1 + Math.sin(k * Math.PI) * 0.16);
    c.save(); c.globalAlpha *= old; c.translate(x, y); c.scale(z, z);
    A.glowAt(c, 0, 0, r * 1.7, col, 0.5);
    circ(c, 0, 0, r * 0.8); c.fillStyle = bad ? 'rgba(64,34,120,.78)' : 'rgba(255,255,255,.62)'; c.fill();
    c.save(); c.rotate(Math.sin(t * 2.2 + it.id) * 0.12); icon(c, it.k, 0, 0, r * 0.7 / 28); c.restore();
    A.soap(c, 0, 0, r, t, it.id);
    c.restore();
  }
  // the golden ball that flies by: a star on it, a shine that runs over it, sparks behind it
  function goldBall(c, g, t) {
    var r = g.r, k, i;
    c.save(); c.translate(g.x, g.y);
    A.glowAt(c, 0, 0, r * (g.vx ? 3.2 : 1.8), '#ffd23f', 0.75); // (vx 0: only a little picture of it)
    if (g.vx) for (i = 0; i < 9; i++) { var u = (t * 1.7 + i / 9) % 1, sx = -Math.sign(g.vx) * (r + u * 84), sy = Math.sin(i * 2.7 + t * 3) * 15 * (0.4 + u); A.twinkle(c, sx, sy, 9 * (1 - u) + 2, 'rgba(255,240,170,' + (1 - u).toFixed(2) + ')'); }
    c.save(); c.globalCompositeOperation = 'lighter'; c.rotate(t * 0.8); for (k = 0; k < 8; k++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(r * 0.9, -3); c.lineTo(r * (1.7 + 0.2 * Math.sin(t * 6 + k * 2)), 0); c.lineTo(r * 0.9, 3); c.closePath(); c.fillStyle = 'rgba(255,220,110,.75)'; c.fill(); } c.restore();
    circ(c, 0, 0, r); var gg = c.createRadialGradient(-r * 0.4, -r * 0.42, r * 0.08, 0, 0, r * 1.05); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.28, '#fff0a0'); gg.addColorStop(0.7, '#ffc62e'); gg.addColorStop(1, '#c9820a'); c.fillStyle = gg; c.fill(); out(c, '#5a3300', 3.2);
    A.star5(c, 0, r * 0.05, r * 0.56, 0.48, Math.sin(t * 3) * 0.3); c.fillStyle = '#fff8d6'; c.fill(); out(c, '#b06f08', 1.8);
    c.save(); circ(c, 0, 0, r - 1); c.clip(); c.rotate(0.5); var sh = ((t * 0.9) % 2 - 0.5) * r * 3; c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(sh, -r * 1.5, r * 0.34, r * 3); c.restore();
    c.restore();
  }

  // a player who can do nothing: stars circle over the head, and a ring shows how long it lasts (k: 1 .. 0 left)
  function daze(c, x, y, t, k, front) {
    c.save(); c.translate(x, y);
    if (!front) { ell(c, 0, 0, 34, 10); c.strokeStyle = 'rgba(255,225,77,.35)'; c.lineWidth = 4; c.stroke(); }
    for (var i = 0; i < 4; i++) { var a = t * 4.6 + i * TAU / 4, s = Math.sin(a); if (s > 0 !== !!front) continue; A.star5(c, Math.cos(a) * 34, s * 10, 10 + s * 2.4, 0.46, t * 3 + i); c.fillStyle = '#ffe14d'; c.fill(); out(c, OL, 2.6); }
    if (front) { c.beginPath(); c.arc(0, -31, 11, 0, TAU); c.fillStyle = 'rgba(20,12,46,.72)'; c.fill(); c.beginPath(); c.arc(0, -31, 7, -Math.PI / 2, -Math.PI / 2 + TAU * cl(k)); c.strokeStyle = '#ffe14d'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); }
    c.restore();
  }
  // a player frozen in a block of ice (x, y = its feet; k: 1 .. 0 left, it cracks and gets thinner)
  function iceBlock(c, x, y, k, t) {
    var w = 41 + k * 3, h = 80 + k * 4;
    c.save(); c.translate(x, y); if (k < 0.3) c.translate(Math.sin(t * 60) * 1.6, 0);
    rr(c, -w, -h, w * 2, h + 3, 12); var g = c.createLinearGradient(-w, -h, w, 0); g.addColorStop(0, 'rgba(235,252,255,.72)'); g.addColorStop(0.45, 'rgba(150,222,255,.4)'); g.addColorStop(1, 'rgba(90,180,240,.62)'); c.fillStyle = g; c.fill(); out(c, '#3f86b8', 3.4);
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-w + 11, -h + 22); c.lineTo(-w + 24, -h + 9); c.moveTo(-w + 11, -h + 38); c.lineTo(-w + 38, -h + 10); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.2; c.beginPath(); if (k < 0.75) { c.moveTo(6, -h + 4); c.lineTo(0, -h + 20); c.lineTo(10, -h + 31); c.lineTo(3, -h + 46); } if (k < 0.45) { c.moveTo(w - 3, -34); c.lineTo(w - 18, -28); c.lineTo(w - 24, -12); c.moveTo(-w + 3, -24); c.lineTo(-w + 17, -30); } c.stroke();
    c.beginPath(); c.moveTo(-w + 2, 2); for (var i = 0; i <= 6; i++) c.lineTo(-w + 2 + i * (w * 2 - 4) / 6, i % 2 ? 7 : 1); c.fillStyle = 'rgba(235,250,255,.9)'; c.fill();
    c.restore();
  }
  // a shield round a player (k: 1 .. 0 left; it blinks before it goes)
  function shieldDome(c, x, y, t, k) {
    if (k < 0.18 && Math.floor(t * 9) % 2) return;
    c.save(); c.translate(x, y - 34); var r = 58 + Math.sin(t * 4) * 1.6;
    circ(c, 0, 0, r); var g = c.createRadialGradient(-12, -16, r * 0.3, 0, 0, r); g.addColorStop(0, 'rgba(190,255,215,.06)'); g.addColorStop(0.75, 'rgba(130,240,175,.2)'); g.addColorStop(1, 'rgba(120,240,170,.6)'); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.6; c.stroke(); circ(c, 0, 0, r + 3); c.strokeStyle = 'rgba(47,184,121,.75)'; c.lineWidth = 3.4; c.stroke();
    c.save(); circ(c, 0, 0, r); c.clip(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; for (var i = -3; i <= 3; i++) for (var j = -3; j <= 3; j++) { var hx = i * 30 + (j % 2 ? 15 : 0), hy = j * 26 + (t * 14) % 26; c.beginPath(); for (var q = 0; q <= 6; q++) c.lineTo(hx + Math.cos(q * TAU / 6 + TAU / 12) * 17, hy + Math.sin(q * TAU / 6 + TAU / 12) * 17); c.stroke(); } c.restore();
    c.beginPath(); c.arc(0, 0, r - 9, Math.PI * 1.1, Math.PI * 1.45); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke();
    c.restore();
  }
  // two spirals and a wild needle over a player whose needle turns too fast
  function dizzyNeedle(c, x, y, t) { c.save(); c.translate(x, y); c.rotate(t * 7); c.beginPath(); for (var i = 0; i < 22; i++) { var a = i * 0.5, r = 1 + i * 0.62; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } out(c, OL, 6); out(c, '#c9a3ff', 3); c.restore(); }
  function crown(c, x, y, s, col, t) {
    c.save(); c.translate(x, y + Math.sin((t || 0) * 3) * 3); c.scale(s, s);
    A.glowAt(c, 0, -2, 46, col || '#ffd23f', 0.5); crownPath(c); c.fillStyle = lg(c, -20, 14, '#fff6c0', '#ffb52e'); c.fill(); out(c, OL, 3.6);
    rr(c, -22, 6, 44, 9, 3); c.fillStyle = col || '#ff6f91'; c.fill(); out(c, OL, 3); [[-26, -13], [0, -20], [26, -13]].forEach(function (q) { circ(c, q[0], q[1], 4.6); c.fillStyle = col || '#7fe3ff'; c.fill(); out(c, OL, 2.6); });
    c.restore();
  }
  // a stuffed dummy to throw at (alone on a dodgeball court). hit: seconds since it was hit
  function dummy(c, x, y, t, hit) {
    var w = hit < 0.9 ? Math.sin(hit * 22) * 0.3 * (1 - hit / 0.9) : Math.sin(t * 1.7) * 0.02;
    c.save(); c.translate(x, y); ell(c, 0, 1, 34, 6); c.fillStyle = 'rgba(25,16,50,.28)'; c.fill(); c.rotate(w);
    c.beginPath(); c.moveTo(-27, 0); c.bezierCurveTo(-38, -30, -33, -56, 0, -58); c.bezierCurveTo(33, -56, 38, -30, 27, 0); c.closePath(); c.fillStyle = lg(c, -58, 0, '#f3dcae', '#c99a5a'); c.fill(); out(c, '#5a3a1a', 3.4);
    [[17, '#ffffff'], [11, '#ff6f61'], [5, '#ffffff']].forEach(function (q) { circ(c, 0, -22, q[0]); c.fillStyle = q[1]; c.fill(); }); circ(c, 0, -22, 17); out(c, '#5a3a1a', 2);
    c.strokeStyle = '#5a3a1a'; c.lineWidth = 3; c.lineCap = 'round'; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 12 - 4, -50); c.lineTo(s * 12 + 4, -43); c.moveTo(s * 12 + 4, -50); c.lineTo(s * 12 - 4, -43); c.stroke(); });
    c.setLineDash([5, 5]); c.lineWidth = 2.2; c.beginPath(); c.moveTo(-24, -4); c.quadraticCurveTo(0, 1, 24, -4); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(-5, -57); c.quadraticCurveTo(-9, -70, -2, -73); c.moveTo(3, -57); c.quadraticCurveTo(9, -69, 5, -74); c.stroke();
    c.restore();
  }

  // the pillar that rises under a player who charges (x, y = its top)
  function pillar(c, x, y, t, theme) {
    var T = A.THEMES[theme] || A.THEMES.court, w = 60, h = 760 - y, k;
    c.save(); c.translate(x, y);
    for (k = 0; k < 3; k++) { var ww = w - 8 - k * 7, y0 = Math.min(h - 6, 14 + k * h / 3); rr(c, -ww, y0, ww * 2, h - y0 + 20, 8); var g = c.createLinearGradient(-ww, 0, ww, 0); g.addColorStop(0, T.wall[0]); g.addColorStop(0.55, T.wall[1]); g.addColorStop(1, A.mixHex(T.wall[1], T.ol, 0.3)); c.fillStyle = g; c.fill(); out(c, T.ol, 3.4); }
    rr(c, -w, 0, w * 2, 22, 10); c.fillStyle = '#ffcf3a'; c.fill(); out(c, T.ol, 3.6); c.fillStyle = 'rgba(255,255,255,.65)'; rr(c, -w + 9, 4, w * 1.4, 4, 2); c.fill();
    if (h > 90) for (k = 0; k < 2; k++) chev(c, 0, 52 + k * 17 - (t * 22) % 17, 9, -Math.PI / 2, 'rgba(255,255,255,.9)', 4.6);
    c.restore();
  }
  // the sea in front of a ship. It stays level while the court rocks: drawn on the screen, x0..x1 and down to y1 in court units
  function sea(c, x0, x1, y1, t, k) {
    [[694, 9, 0.7, 'rgba(24,120,190,.72)', 0], [708, 11, -0.9, 'rgba(18,92,160,.86)', 2]].forEach(function (L, i) {
      if (k != null && k !== i) return;
      c.beginPath(); c.moveTo(x0, y1); for (var x = x0; x <= x1 + 20; x += 20) c.lineTo(x, L[0] + Math.sin(x * 0.013 + t * L[2] * 1.6 + L[4]) * L[1] + Math.sin(x * 0.031 - t * L[2] * 2.3) * L[1] * 0.4); c.lineTo(x1 + 20, y1); c.closePath(); c.fillStyle = L[3]; c.fill();
      c.beginPath(); for (x = x0; x <= x1 + 20; x += 20) c.lineTo(x, L[0] + Math.sin(x * 0.013 + t * L[2] * 1.6 + L[4]) * L[1] + Math.sin(x * 0.031 - t * L[2] * 2.3) * L[1] * 0.4); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineCap = 'round'; c.stroke();
    });
  }
  // under water: the deep behind the court ...
  function deep(c, x0, y0, x1, y1, t) {
    var g = c.createLinearGradient(0, y0, 0, y1), k, r = A.seeded(9); g.addColorStop(0, '#1a86c0'); g.addColorStop(0.45, '#0f5298'); g.addColorStop(1, '#081f58'); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (k = 0; k < 6; k++) { var x = 120 + k * 215 + Math.sin(t * 0.3 + k) * 46, w = 46 + (k % 3) * 26, a = 0.12 + 0.05 * Math.sin(t * 0.8 + k * 2); var lgx = c.createLinearGradient(0, -20, 0, 620); lgx.addColorStop(0, 'rgba(160,240,255,' + a.toFixed(3) + ')'); lgx.addColorStop(1, 'rgba(120,220,255,0)'); c.fillStyle = lgx; c.beginPath(); c.moveTo(x - w * 0.4, -20); c.lineTo(x + w * 0.5, -20); c.lineTo(x + w * 1.7 - 130, 640); c.lineTo(x - w * 1.3 - 130, 640); c.closePath(); c.fill(); }
    c.restore();
    // the sea bed: sand, weeds that sway, a few stones
    c.beginPath(); c.moveTo(x0, y1); for (x = x0; x <= x1 + 40; x += 40) c.lineTo(x, 688 + Math.sin(x * 0.011) * 12 + Math.sin(x * 0.027) * 5); c.lineTo(x1 + 40, y1); c.closePath(); c.fillStyle = '#1c4f86'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(130,200,240,.4)'; c.stroke();
    for (k = 0; k < 13; k++) { var wx = 30 + k * 104 + r() * 40, wh = 60 + r() * 96, bend = Math.sin(t * 1.1 + k * 1.3) * 18; c.beginPath(); c.moveTo(wx - 6, 700); c.quadraticCurveTo(wx + bend * 0.2 - 8, 700 - wh * 0.6, wx + bend, 700 - wh); c.quadraticCurveTo(wx + bend * 0.2 + 9, 700 - wh * 0.55, wx + 7, 700); c.closePath(); c.fillStyle = k % 3 ? 'rgba(34,142,120,.75)' : 'rgba(190,80,130,.6)'; c.fill(); }
  }
  // ... and the light and the bubbles in front of it
  function shallow(c, t) {
    c.save(); var r = A.seeded(21);
    for (var k = 0; k < 24; k++) { var x = r() * 1280, sp = 0.05 + r() * 0.07, u = (t * sp + r()) % 1, q = 2 + r() * 5; c.globalAlpha = Math.sin(u * Math.PI) * 0.7; circ(c, x + Math.sin(t * 1.6 + k) * 8, 720 - u * 740, q); c.strokeStyle = '#d8f8ff'; c.lineWidth = 1.8; c.stroke(); circ(c, x + Math.sin(t * 1.6 + k) * 8 - q * 0.3, 720 - u * 740 - q * 0.3, q * 0.26); c.fillStyle = '#ffffff'; c.fill(); }
    c.restore();
  }
  // edges that lead into each other: 'x' left and right, 'y' floor and ceiling, 'xy' all four
  function joined(c, w, t) {
    function edge(x, y, horiz, dir) {
      c.save(); c.translate(x, y); if (horiz) c.rotate(Math.PI / 2); c.scale(dir, 1);
      var L = horiz ? 1280 : 720, g = c.createLinearGradient(0, 0, 62, 0), a = 0.42 + 0.1 * Math.sin(t * 2.4); g.addColorStop(0, 'rgba(110,230,255,' + a.toFixed(2) + ')'); g.addColorStop(0.35, 'rgba(120,170,255,.18)'); g.addColorStop(1, 'rgba(150,120,255,0)'); c.fillStyle = g; c.fillRect(0, horiz ? -L : 0, 62, L);
      c.beginPath(); for (var q = 0; q <= L; q += 18) c.lineTo(5 + Math.sin(q * 0.05 + t * 5) * 2.4, (horiz ? -L : 0) + q); c.lineWidth = 7; c.strokeStyle = 'rgba(30,20,80,.45)'; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#c8f6ff'; c.stroke();
      c.restore();
    }
    if (w !== 'y') { edge(0, 0, false, 1); edge(1280, 0, false, -1); [120, 330, 540].forEach(function (y, i) { var u = (t * 0.8 + i * 0.33) % 1; c.save(); c.globalAlpha = Math.sin(u * Math.PI) * 0.8; chev(c, 40 - u * 30, y, 9, Math.PI, '#ffffff', 4.4); chev(c, 1240 + u * 30, y, 9, 0, '#ffffff', 4.4); c.restore(); }); }
    if (w !== 'x') { edge(0, 0, true, 1); edge(0, 720, true, -1); }
    if (w === 'y') [250, 1030].forEach(function (x, i) { var u = (t * 0.8 + i * 0.5) % 1; c.save(); c.globalAlpha = Math.sin(u * Math.PI) * 0.85; chev(c, x, 690 + u * 24, 10, Math.PI / 2, '#ffffff', 4.6); chev(c, x, 18 + u * 26, 10, Math.PI / 2, '#ffffff', 4.6); c.restore(); });
  }
  // where down is on a court whose gravity turns (a: 0 down, more: to the right)
  function compass(c, a, t) {
    [[330, 190], [950, 190]].forEach(function (p) {
      c.save(); c.translate(p[0], p[1]); circ(c, 0, 0, 62); c.fillStyle = 'rgba(20,12,60,.38)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke();
      for (var k = 0; k < 12; k++) { c.save(); c.rotate(k * TAU / 12); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-1.4, 50, 2.8, k % 3 ? 5 : 9); c.restore(); }
      c.rotate(-a); c.globalAlpha = 0.95; var y = Math.sin(t * 5) * 2.4; // (screen: turning left moves the tip to the right)
      c.beginPath(); c.moveTo(-10, -40 + y); c.lineTo(10, -40 + y); c.lineTo(10, 6 + y); c.lineTo(26, 6 + y); c.lineTo(0, 44 + y); c.lineTo(-26, 6 + y); c.lineTo(-10, 6 + y); c.closePath(); c.fillStyle = lg(c, -40, 44, '#fff6c0', '#ffb52e'); c.fill(); out(c, OL, 4);
      c.restore();
    });
  }
  // everything drifts a little the way gravity pulls: small dust, so that a turn of gravity can be seen all over the court
  function dust(c, a, t, k) { var r = A.seeded(17), dx = Math.sin(a), dy = Math.cos(a); c.save(); for (var i = 0; i < 30; i++) { var u = (t * (0.12 + r() * 0.12) + r()) % 1, x = r() * 1280, y = r() * 720, s = (u - 0.5) * 150 * (k || 1); c.globalAlpha = Math.sin(u * Math.PI) * 0.55; circ(c, x + dx * s, y + dy * s, 1.8 + r() * 1.8); c.fillStyle = '#ffffff'; c.fill(); } c.restore(); }
  // wind over the whole court: long streaks and leaves (k: how hard, sd: which way)
  function windy(c, t, sd, k, theme) {
    var T = A.THEMES[theme] || A.THEMES.court, r = A.seeded(33), i, u, x, y; c.save(); c.lineCap = 'round';
    for (i = 0; i < 16; i++) { u = (t * (0.7 + r() * 0.5) + r()) % 1; y = 90 + r() * 560; x = sd > 0 ? -200 + u * 1700 : 1480 - u * 1700; c.globalAlpha = Math.sin(u * Math.PI) * 0.75 * k; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - sd * 60, y + 7, x - sd * 110, y - 8, x - sd * (150 + r() * 70), y + 2); c.lineWidth = 2.6 + r() * 2; c.strokeStyle = T.dark ? '#cfeaff' : '#ffffff'; c.stroke(); }
    for (i = 0; i < 9; i++) { u = (t * (0.5 + r() * 0.3) + r()) % 1; y = 80 + r() * 560 + Math.sin(t * 5 + i) * 22; x = sd > 0 ? -60 + u * 1400 : 1340 - u * 1400; c.save(); c.globalAlpha = k * Math.min(1, Math.sin(u * Math.PI) * 2); c.translate(x, y); c.rotate(t * 5 + i); ell(c, 0, 0, 9, 4.6); c.fillStyle = ['#8fd36a', '#ffcf5c', '#ff9f7a'][i % 3]; c.fill(); out(c, 'rgba(40,40,20,.6)', 1.6); c.restore(); }
    c.restore();
  }
  // the two ends of a court where a big ball has to be pushed across a line (x px from each side): each end has the colour of the player who wants it there
  function endZones(c, x, cols, t, hot) {
    [[0, x, cols[1], 1], [1280 - x, x, cols[0], -1]].forEach(function (z, i) {
      var g = c.createLinearGradient(z[0], 0, z[0] + z[1], 0), a = 0.34 + (hot === 1 - i ? 0.16 * Math.sin(t * 9) : 0); g.addColorStop(i ? 1 : 0, rgba(z[2], a)); g.addColorStop(i ? 0 : 1, rgba(z[2], 0.1)); c.fillStyle = g; c.fillRect(z[0], 0, z[1], 720);
      var lx = i ? 1280 - x : x; c.save(); c.setLineDash([16, 13]); c.lineDashOffset = -t * 24; c.beginPath(); c.moveTo(lx, 66); c.lineTo(lx, 720); c.lineWidth = 7; c.strokeStyle = 'rgba(30,18,70,.4)'; c.stroke(); c.lineWidth = 3.8; c.strokeStyle = z[2]; c.stroke(); c.restore();
      for (var k = 0; k < 3; k++) { var u = (t * 0.7 + k / 3) % 1; c.save(); c.globalAlpha = Math.sin(u * Math.PI) * 0.8; chev(c, lx + (i ? 1 : -1) * (30 + u * 80), 200, 17, i ? 0 : Math.PI, '#ffffff', 7); c.restore(); }
    });
  }
  // a side of the court in danger (the hot potato is on it)
  function danger(c, side, k, t) { var x = side ? 1280 : 0, g = c.createLinearGradient(x, 0, 640, 0), a = k * (0.24 + 0.1 * Math.sin(t * (6 + k * 8))); g.addColorStop(0, 'rgba(255,60,50,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,60,50,0)'); c.fillStyle = g; c.fillRect(side ? 640 : 0, 0, 640, 720); }
  // which players have already scored in this hoop (a court where both hoops are needed)
  function doneMarks(c, h, cols, t) {
    cols.forEach(function (col, i) {
      var x = h.x + (cols.length > 1 ? (i ? 19 : -19) : 0), y = h.y - 78, on = h.done & (1 << i);
      circ(c, x, y, 14); c.fillStyle = on ? col : 'rgba(20,12,46,.5)'; c.fill(); c.lineWidth = 3; c.strokeStyle = on ? '#ffffff' : col; c.stroke();
      if (on) { c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x - 1.5, y + 5); c.lineTo(x + 7, y - 5); out(c, '#ffffff', 4); }
    });
  }
  // a line of light round something that has grown or shrunk is not needed; the extra weight of gravity is shown by arrows that fall
  function heavy(c, t, k, up) { c.save(); for (var i = 0; i < 9; i++) { var u = (t * (up ? 0.35 : 0.9) + i * 0.377) % 1, x = 90 + i * 138 + (i % 2) * 30, y = up ? 660 - u * 560 : 90 + u * 560; c.globalAlpha = Math.sin(u * Math.PI) * 0.42 * k; chev(c, x, y, 15, up ? -Math.PI / 2 : Math.PI / 2, up ? '#c9f0ff' : '#ffd0a0', 6.4); } c.restore(); }

  A.icon = icon; A.iconCanvas = iconCanvas; A.ICONS = ICON; A.itemBubble = itemBubble; A.goldBall = goldBall; A.daze = daze; A.iceBlock = iceBlock; A.shieldDome = shieldDome; A.dizzyNeedle = dizzyNeedle;
  A.crown = crown; A.dummy = dummy; A.pillar = pillar; A.sea = sea; A.deep = deep; A.shallow = shallow; A.joined = joined; A.compass = compass; A.dust = dust; A.windy = windy;
  A.endZones = endZones; A.danger = danger; A.doneMarks = doneMarks; A.heavy = heavy;
})(window.BHA);
