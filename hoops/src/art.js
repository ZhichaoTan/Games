/* Boing Hoops art: the six blobs, the courts, every part, the hoop, the ball, trophies and the aim.
   Canvas 2D only, world coordinates 1280×720 (y grows down). No images, no ctx.filter. Exposes window.BHA. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, INK = '#1f1b3a';

  // ---------- the six blobs (all original) ----------
  // c main, c2 shade, c3 light, trail = the colour of its ball's trail
  var CHARS = [
    { id: 'mochi', zh: '橘团', en: 'Mochi', c: '#ffb340', c2: '#e2780f', c3: '#ffe0a3', trail: '#ffc566', acc: 'cat' },
    { id: 'berry', zh: '莓莓', en: 'Berry', c: '#b07cff', c2: '#7a46d6', c3: '#e3d0ff', trail: '#c9a3ff', acc: 'bunny' },
    { id: 'mint', zh: '薄荷', en: 'Minty', c: '#5fe0b6', c2: '#1fa57f', c3: '#d2fbe9', trail: '#8ff0cf', acc: 'sprout' },
    { id: 'peach', zh: '桃桃', en: 'Peachy', c: '#ff8fa8', c2: '#e0507a', c3: '#ffdbe3', trail: '#ffb1c2', acc: 'peach' },
    { id: 'sky', zh: '啾啾', en: 'Chirpy', c: '#5fb6ff', c2: '#2a78d0', c3: '#d4ecff', trail: '#9ad0ff', acc: 'bird' },
    { id: 'coco', zh: '可可', en: 'Coco', c: '#c99367', c2: '#8f5a34', c3: '#f1d6bb', trail: '#e0b48d', acc: 'bear' }
  ];
  var THEMES = {
    court: { top: '#6fcdf5', bot: '#3aa6e0', grid: 'rgba(255,255,255,.2)', ink: '#14324f', outside: '#2f8fca' },
    lime: { top: '#e2f56a', bot: '#b9df38', grid: 'rgba(80,110,10,.14)', ink: '#2b3a06', outside: '#a6cc2c' },
    peach: { top: '#ffe0d2', bot: '#ffb3a2', grid: 'rgba(170,70,50,.11)', ink: '#5a2216', outside: '#f59f8c' },
    night: { top: '#2e2468', bot: '#140f34', grid: 'rgba(170,150,255,.12)', ink: '#f2ecff', outside: '#100b2a' },
    ice: { top: '#eef9ff', bot: '#bfe2f8', grid: 'rgba(60,120,170,.12)', ink: '#123a58', outside: '#a8d6f2' },
    space: { top: '#211849', bot: '#0b0820', grid: 'rgba(255,255,255,.06)', ink: '#efeaff', outside: '#07051a' },
    beach: { top: '#8ee8e2', bot: '#ffe0a6', grid: 'rgba(20,110,110,.1)', ink: '#123f40', outside: '#f1c987' }
  };
  function char(id) { for (var i = 0; i < CHARS.length; i++) if (CHARS[i].id === id) return CHARS[i]; return CHARS[0]; }

  // ---------- helpers ----------
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function ell(c, x, y, rx, ry, a) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
  function seeded(s) { s = Math.abs(Math.floor(s)) % 2147483646 + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function mix(a, b, k) { // hex colours
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k), g = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k), bl = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function star5(c, x, y, r, inner) { c.beginPath(); for (var i = 0; i < 10; i++) { var rr2 = i % 2 ? r * (inner || 0.46) : r, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } c.closePath(); }
  function outline(c, lw) { c.lineWidth = lw || 3.4; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }

  // ================= BLOBS =================
  function bodyPath(c, w, h) {
    c.beginPath();
    c.moveTo(-w * 0.8, 0);
    c.bezierCurveTo(-w * 1.06, 0, -w * 1.04, -h * 0.5, -w * 0.82, -h * 0.78);
    c.bezierCurveTo(-w * 0.6, -h * 1.04, w * 0.6, -h * 1.04, w * 0.82, -h * 0.78);
    c.bezierCurveTo(w * 1.04, -h * 0.5, w * 1.06, 0, w * 0.8, 0);
    c.quadraticCurveTo(0, h * 0.05, -w * 0.8, 0);
    c.closePath();
  }

  function blob(c, id, x, y, st) {
    st = st || {};
    var C = char(id), mood = st.mood || 'idle', t = st.t || 0, hop = st.hop || 0, pi = st.p || 0;
    var breath = (mood === 'idle' && !st.hold) ? Math.sin(t * 3.1 + pi * 1.7) * 0.035 : 0;
    if (mood === 'happy') breath = -Math.abs(Math.sin(t * 9)) * 0.12;
    var s = (st.sq || 0) + breath;
    var w = 33 * (1 + s * 0.24), h = 56 * (1 - s * 0.3);
    var face = st.facing || 1;
    c.save(); c.translate(x, y);
    // ground shadow (stays on the ground while hopping)
    var shk = Math.max(0.35, 1 - hop / 230);
    c.fillStyle = 'rgba(31,27,58,.2)'; ell(c, 0, 1, w * 1.08 * shk, 5.5 * shk); c.fill();
    c.translate(0, -hop);
    if (mood === 'dizzy') c.rotate(Math.sin(t * 11) * 0.08);
    // feet
    c.fillStyle = C.c2;
    [-1, 1].forEach(function (k) { ell(c, k * w * 0.46, -1.5, 9.5, 5.5); c.fill(); outline(c, 3); });
    accBack(c, C, w, h, t, st);
    // body
    bodyPath(c, w, h);
    var g = c.createLinearGradient(0, -h, 0, 0);
    g.addColorStop(0, C.c3); g.addColorStop(0.34, C.c); g.addColorStop(1, C.c2);
    c.fillStyle = g; c.fill();
    c.save(); bodyPath(c, w, h); c.clip();
    c.fillStyle = 'rgba(255,255,255,.18)'; ell(c, 0, -h * 0.2, w * 0.62, h * 0.3); c.fill();
    c.fillStyle = 'rgba(31,27,58,.1)'; ell(c, w * 0.95, -h * 0.35, w * 0.35, h * 0.7); c.fill();
    accClipped(c, C, w, h, t, st);
    c.restore();
    bodyPath(c, w, h); outline(c, 3.6);
    // gloss
    c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, -w * 0.5, -h * 0.74, w * 0.16, h * 0.075, -0.6); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; circ(c, -w * 0.27, -h * 0.85, 2.2); c.fill();

    faceDraw(c, C, w, h, st, mood, t);
    accFront(c, C, w, h, t, st);
    if (mood === 'bot') botGear(c, w, h, t);
    arms(c, C, w, h, st, mood, t, face, pi);
    // effort marks while powering up
    if (st.hold && (st.pow || 0) > 0.35) {
      c.strokeStyle = INK; c.lineWidth = 2.6; c.lineCap = 'round';
      var k = (st.pow - 0.35) / 0.65, jit = Math.sin(t * 50) * 1.2;
      [-1, 1].forEach(function (sd) {
        for (var i = 0; i < 3; i++) {
          var a = -0.6 + i * 0.45, r0 = w + 14 + jit, r1 = r0 + 4 + k * 6;
          c.beginPath(); c.moveTo(sd * Math.cos(a) * r0, -h * 0.4 + Math.sin(a) * r0 * 0.8); c.lineTo(sd * Math.cos(a) * r1, -h * 0.4 + Math.sin(a) * r1 * 0.8); c.stroke();
        }
      });
    }
    c.restore();
  }

  function accBack(c, C, w, h, t, st) {
    var a = C.acc, wig = Math.sin(t * 2.3) * 0.05 - (st.sq || 0) * 0.15;
    if (a === 'cat') {
      [-1, 1].forEach(function (k) {
        c.save(); c.translate(k * w * 0.56, -h * 0.8); c.rotate(k * (0.32 + wig));
        c.beginPath(); c.moveTo(-10, 6); c.quadraticCurveTo(-4, -16, 1, -19); c.quadraticCurveTo(6, -14, 11, 6); c.closePath();
        c.fillStyle = C.c; c.fill(); outline(c, 3.4);
        c.beginPath(); c.moveTo(-5, 4); c.quadraticCurveTo(-1, -9, 1, -12); c.quadraticCurveTo(4, -8, 6, 4); c.closePath(); c.fillStyle = '#ff9fb1'; c.fill();
        c.restore();
      });
    } else if (a === 'bunny') {
      [-1, 1].forEach(function (k) {
        c.save(); c.translate(k * w * 0.34, -h * 0.88); c.rotate(k * (0.16 + wig) + (k > 0 ? 0.35 + Math.sin(t * 3) * 0.06 : 0));
        ell(c, 0, -17, 8.5, 20); c.fillStyle = C.c; c.fill(); outline(c, 3.4);
        ell(c, 0, -16, 4, 14); c.fillStyle = '#ffb6d2'; c.fill();
        c.restore();
      });
    } else if (a === 'bear') {
      [-1, 1].forEach(function (k) {
        circ(c, k * w * 0.66, -h * 0.84, 10.5); c.fillStyle = C.c; c.fill(); outline(c, 3.4);
        circ(c, k * w * 0.66, -h * 0.84, 5.5); c.fillStyle = C.c3; c.fill();
      });
    }
  }
  function accClipped(c, C, w, h) {
    if (C.acc === 'bear') { // red sweatband
      var by = -h * 0.88;
      c.fillStyle = '#ff4f5e'; c.fillRect(-w * 1.2, by, w * 2.4, 9);
      c.fillStyle = '#fff'; c.fillRect(-w * 1.2, by + 3.3, w * 2.4, 2.4);
      c.strokeStyle = INK; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(-w * 1.2, by); c.lineTo(w * 1.2, by); c.moveTo(-w * 1.2, by + 9); c.lineTo(w * 1.2, by + 9); c.stroke();
    }
    if (C.acc === 'cat') { // tabby stripes on the forehead
      c.strokeStyle = C.c2; c.lineWidth = 3; c.lineCap = 'round';
      [-7, 0, 7].forEach(function (dx, i) { c.beginPath(); c.moveTo(dx, -h * 1.0); c.lineTo(dx * 0.85, -h * (i === 1 ? 0.82 : 0.86)); c.stroke(); });
    }
    if (C.acc === 'peach') { // blush tint on one side like a ripe peach
      var g = c.createRadialGradient(w * 0.45, -h * 0.6, 2, w * 0.45, -h * 0.6, w);
      g.addColorStop(0, 'rgba(255,80,115,.32)'); g.addColorStop(1, 'rgba(255,80,115,0)'); c.fillStyle = g; c.fillRect(-w * 1.2, -h * 1.1, w * 2.4, h * 1.1);
    }
    if (C.acc === 'bird') { c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, 0, -h * 0.1, w * 0.52, h * 0.24); c.fill(); }
    if (C.acc === 'sprout') {
      c.fillStyle = 'rgba(20,110,80,.32)'; [[-w * 0.7, -h * 0.28], [-w * 0.56, -h * 0.2], [-w * 0.76, -h * 0.16]].forEach(function (p) { circ(c, p[0], p[1], 1.8); c.fill(); });
    }
  }
  function accFront(c, C, w, h, t, st) {
    var a = C.acc, sway = Math.sin(t * 2.6) * 0.18 + (st.hop ? -0.25 : 0);
    if (a === 'sprout') {
      c.save(); c.translate(0, -h * 0.97); c.rotate(sway);
      c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(1, -6, 0, -11); c.stroke();
      c.strokeStyle = '#2fae6a'; c.lineWidth = 3; c.stroke();
      [-1, 1].forEach(function (k) {
        c.save(); c.translate(0, -10); c.rotate(k * 0.6);
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(k * 7, -11, k * 16, -4); c.quadraticCurveTo(k * 8, 4, 0, 0); c.closePath();
        c.fillStyle = k < 0 ? '#57d17d' : '#7fe39a'; c.fill(); outline(c, 3);
        c.strokeStyle = 'rgba(31,27,58,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(k * 2, -1); c.lineTo(k * 11, -4); c.stroke();
        c.restore();
      });
      c.restore();
    } else if (a === 'peach') {
      c.strokeStyle = 'rgba(31,27,58,.5)'; c.lineWidth = 2.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-1, -h * 0.98); c.quadraticCurveTo(-5, -h * 0.88, -3, -h * 0.78); c.stroke();
      c.strokeStyle = INK; c.lineWidth = 3.6; c.beginPath(); c.moveTo(0, -h * 0.97); c.lineTo(1, -h * 0.97 - 7); c.stroke();
      c.save(); c.translate(1, -h * 0.97 - 5); c.rotate(-0.3 + sway * 0.5);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, -12, 19, -9); c.quadraticCurveTo(10, 3, 0, 0); c.closePath();
      c.fillStyle = '#62cf74'; c.fill(); outline(c, 3);
      c.restore();
    } else if (a === 'bird') {
      c.save(); c.translate(-2, -h * 0.95); c.rotate(sway * 0.6);
      [[-0.5, 13], [0, 18], [0.5, 12]].forEach(function (f) {
        c.save(); c.rotate(f[0]); c.beginPath(); c.moveTo(-4.5, 3); c.quadraticCurveTo(-4.5, -f[1] * 0.7, 0, -f[1]); c.quadraticCurveTo(4.5, -f[1] * 0.7, 4.5, 3); c.closePath();
        c.fillStyle = C.c2; c.fill(); outline(c, 2.8); c.restore();
      });
      c.restore();
    }
  }
  function botGear(c, w, h, t) {
    c.strokeStyle = INK; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(w * 0.3, -h * 0.97); c.quadraticCurveTo(w * 0.5, -h * 1.15, w * 0.42, -h * 1.3); c.stroke();
    circ(c, w * 0.42, -h * 1.3, 5); c.fillStyle = (Math.sin(t * 6) > 0) ? '#ff5a5f' : '#ffa0a2'; c.fill(); outline(c, 3);
  }

  function faceDraw(c, C, w, h, st, mood, t) {
    var lk = st.look || [0, 0], lx = lk[0] * 2.8, ly = lk[1] * 2.2;
    var fy = -h * 0.5 + ly * 0.4, ex = w * 0.36, k = Math.min(1.15, w / 33);
    c.save(); c.translate(lx * 0.6, 0);
    var pw = st.hold ? (st.pow || 0) : 0;
    c.fillStyle = 'rgba(255,92,120,' + (0.32 + pw * 0.35).toFixed(2) + ')';
    ell(c, -w * 0.62, fy + 8, 6.5, 3.8); c.fill(); ell(c, w * 0.62, fy + 8, 6.5, 3.8); c.fill();
    c.strokeStyle = INK; c.fillStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round';
    var em = mood;
    if (mood === 'idle' && st.hold) em = 'hold';
    if (st.blink && (em === 'idle' || em === 'hold')) em = 'blink';
    if (em === 'bot') {
      rr(c, -w * 0.8, fy - 9, w * 1.6, 17, 8.5); c.fillStyle = '#28224a'; c.fill(); c.lineWidth = 3; c.stroke();
      c.fillStyle = '#6ff7ff'; var bl = Math.sin(t * 2.2) > 0.96 ? 0.25 : 1;
      rr(c, -ex - 4 + lx * 0.5, fy - 4 * bl, 8, 8 * bl, 3); c.fill(); rr(c, ex - 4 + lx * 0.5, fy - 4 * bl, 8, 8 * bl, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, -w * 0.7, fy - 7, w * 0.55, 3, 1.5); c.fill();
      c.lineWidth = 2.8; c.beginPath(); c.arc(0, fy + 12, 4.5, 0.25, Math.PI - 0.25); c.stroke();
      c.restore(); return;
    }
    [-1, 1].forEach(function (sd) {
      var x0 = sd * ex + lx * 0.5, y0 = fy;
      c.lineWidth = 3.2;
      if (em === 'happy') { c.beginPath(); c.arc(x0, y0 + 3, 5.2 * k, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else if (em === 'throw') { c.beginPath(); c.moveTo(x0 - sd * 4.5, y0 - 5); c.lineTo(x0 + sd * 3, y0); c.lineTo(x0 - sd * 4.5, y0 + 5); c.stroke(); }
      else if (em === 'blink') { c.beginPath(); c.moveTo(x0 - 4.5, y0 + 1); c.quadraticCurveTo(x0, y0 + 3.5, x0 + 4.5, y0 + 1); c.stroke(); }
      else if (em === 'dizzy') {
        c.lineWidth = 2.2; c.beginPath();
        for (var i = 0; i < 26; i++) { var a = i * 0.55 + t * 9 * sd, r = i * 0.24; c.lineTo(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r); }
        c.stroke();
      } else {
        var sad = em === 'sad', ry = sad ? 5.2 : 6.4;
        ell(c, x0, y0 + (sad ? 1.5 : 0), 4.7 * k, ry * k); c.fill();
        c.fillStyle = '#fff'; circ(c, x0 - 1.6 + lk[0] * 0.8, y0 - 2.4 + (sad ? 1.5 : 0), 1.9 * k); c.fill();
        circ(c, x0 + 1.6, y0 + 2.6, 0.9 * k); c.fill(); c.fillStyle = INK;
        if (em === 'hold') { c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + sd * 6, y0 - 12); c.lineTo(x0 - sd * 3, y0 - 8.5); c.stroke(); }
        if (sad) { c.lineWidth = 2.6; c.beginPath(); c.moveTo(x0 + sd * 6, y0 - 7); c.lineTo(x0 - sd * 2, y0 - 11); c.stroke(); }
      }
    });
    if (em === 'sad') {
      var ty = fy + 7 + ((t * 30) % 14);
      c.fillStyle = '#7fd0ff'; c.beginPath(); c.moveTo(ex + 4, ty - 5); c.quadraticCurveTo(ex + 8, ty + 1, ex + 4, ty + 2.5); c.quadraticCurveTo(ex, ty + 1, ex + 4, ty - 5); c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); c.fillStyle = INK;
    }
    var my = fy + 9;
    c.lineWidth = 2.8;
    if (C.acc === 'bird') { // beak
      c.fillStyle = '#ffb02e';
      var open = em === 'happy' || em === 'throw' ? 4 : 0;
      c.beginPath(); c.moveTo(-6, my - 3); c.quadraticCurveTo(0, my - 7, 6, my - 3); c.lineTo(0, my + 3); c.closePath(); c.fill(); c.lineWidth = 2.4; c.stroke();
      if (open) { c.beginPath(); c.moveTo(-4.5, my + 1); c.lineTo(0, my + 3 + open); c.lineTo(4.5, my + 1); c.closePath(); c.fill(); c.stroke(); }
    } else if (em === 'happy') {
      c.beginPath(); c.moveTo(-7, my - 2); c.quadraticCurveTo(0, my - 1, 7, my - 2); c.quadraticCurveTo(6, my + 9, 0, my + 9); c.quadraticCurveTo(-6, my + 9, -7, my - 2); c.closePath();
      c.fillStyle = '#7a1f34'; c.fill(); c.stroke();
      c.save(); c.clip(); c.fillStyle = '#ff7f98'; ell(c, 0, my + 8, 5, 3.6); c.fill(); c.restore();
    } else if (em === 'throw') {
      ell(c, 0, my + 1, 3.6, 4.4); c.fillStyle = '#7a1f34'; c.fill(); c.stroke();
    } else if (em === 'hold') {
      rr(c, -5.5, my - 1, 11, 5, 2.5); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.4; c.stroke();
      c.beginPath(); c.moveTo(0, my - 1); c.lineTo(0, my + 4); c.lineWidth = 1.4; c.stroke();
    } else if (em === 'sad') {
      c.beginPath(); c.arc(0, my + 6, 5, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    } else if (em === 'dizzy') {
      c.beginPath(); for (var j = 0; j <= 12; j++) c.lineTo(-7 + j * 14 / 12, my + 1 + Math.sin(j * 1.6 + t * 10) * 1.6); c.stroke();
    } else if (C.acc === 'cat' || C.acc === 'bunny') { // ω mouth
      c.beginPath(); c.moveTo(-6, my - 1); c.quadraticCurveTo(-3, my + 4, 0, my); c.quadraticCurveTo(3, my + 4, 6, my - 1); c.stroke();
      if (C.acc === 'bunny') { c.fillStyle = '#ff8fb0'; ell(c, 0, my - 3, 2.4, 1.6); c.fill(); }
    } else {
      c.beginPath(); c.arc(0, my - 1, 4.6, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    }
    c.restore();
  }

  function arms(c, C, w, h, st, mood, t, face, pi) {
    c.lineCap = 'round';
    function arm(x0, y0, x1, y1) {
      c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.strokeStyle = C.c; c.lineWidth = 5.2; c.stroke();
      circ(c, x1, y1, 5.6); c.fillStyle = C.c; c.fill(); outline(c, 2.8);
    }
    if (st.holding) { // the same place the game draws the held ball
      var lift = st.hold ? -(st.pow || 0) * 10 : Math.sin(t * 4 + pi) * 2;
      var bx = face * 6, by = -74 + lift + (st.sq || 0) * 14;
      arm(-w * 0.8, -h * 0.55, bx - 21, by + 9);
      arm(w * 0.8, -h * 0.55, bx + 21, by + 9);
      return;
    }
    if (mood === 'happy') {
      var wv = Math.sin(t * 12) * 4;
      arm(-w * 0.85, -h * 0.5, -w - 12, -h - 4 + wv);
      arm(w * 0.85, -h * 0.5, w + 12, -h - 4 - wv);
      return;
    }
    if (mood === 'throw') {
      arm(-w * 0.8, -h * 0.55, face * 8 - 11, -h - 16);
      arm(w * 0.8, -h * 0.55, face * 8 + 11, -h - 18);
      return;
    }
    [-1, 1].forEach(function (k) {
      c.save(); c.translate(k * (w * 0.98), -h * 0.36 + (mood === 'sad' ? 4 : 0)); c.rotate(k * (mood === 'sad' ? 0.1 : -0.35));
      ell(c, 0, 0, 5.2, 8); c.fillStyle = C.c; c.fill(); outline(c, 3); c.restore();
    });
  }

  // a blob as a picture (HUD, picker, cups, result): size*2 px square, transparent
  var pcache = {};
  function portrait(id, size, mood) {
    var key = id + '|' + size + '|' + (mood || '');
    if (pcache[key]) return pcache[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = Math.round(size * 2);
    var x = cv.getContext('2d'), k = size * 2 / 100;
    x.scale(k, k); x.translate(50, 92); x.scale(1.1, 1.1);
    blob(x, id, 0, 0, { mood: mood || 'idle', t: mood === 'happy' ? 0.12 : mood === 'dizzy' ? 0.3 : mood === 'sad' ? 0.05 : 1.3, look: [0.05, 0.2], facing: 1, p: 0 });
    pcache[key] = cv;
    return cv;
  }

  // ================= BACKGROUNDS =================
  function palm(c, x, y, s, col, lean) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.strokeStyle = col;
    c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * 18, -70, lean * 10, -130); c.stroke();
    c.translate(lean * 10, -130);
    for (var i = 0; i < 6; i++) {
      var a = -Math.PI / 2 + (i - 2.5) * 0.55;
      c.save(); c.rotate(a + Math.PI / 2);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(24, -26, 58, -6); c.quadraticCurveTo(26, -10, 0, 6); c.closePath(); c.fill();
      c.restore();
    }
    circ(c, 0, 0, 9); c.fill();
    c.restore();
  }
  function cloud(c, x, y, s, col) {
    c.fillStyle = col; c.beginPath();
    [[0, 0, 26], [28, -10, 32], [60, 0, 24], [30, 8, 26]].forEach(function (b) { c.moveTo(x + b[0] * s + b[2] * s, y + b[1] * s); c.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, TAU); });
    c.fill();
  }
  function hills(c, x0, x1, base, amp, col, seed) {
    var r = seeded(seed); c.fillStyle = col; c.beginPath(); c.moveTo(x0, base + 600);
    var x = x0; c.lineTo(x0, base);
    while (x < x1) { var nx = x + 140 + r() * 160, py = base - amp * (0.4 + r() * 0.8); c.quadraticCurveTo((x + nx) / 2, py, nx, base - amp * 0.15 * r()); x = nx; }
    c.lineTo(x, base + 600); c.closePath(); c.fill();
  }
  function bg(c, theme, W, H, opts) {
    opts = opts || {};
    var T = THEMES[theme] || THEMES.court, ex = Math.max(0, opts.ex || 0) + 2, ey = Math.max(0, opts.ey || 0) + 2;
    var X0 = -ex, Y0 = -ey, X1 = W + ex, Y1 = H + ey, r = seeded(theme.length * 977 + theme.charCodeAt(0));
    var g = c.createLinearGradient(0, Y0, 0, Y1);
    g.addColorStop(0, T.top); g.addColorStop(1, T.bot);
    c.fillStyle = g; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    var dark = theme === 'night' || theme === 'space', i;
    if (theme === 'court') {
      for (i = 0; i < 6; i++) cloud(c, -60 + i * 260 + r() * 80, 90 + r() * 120, 0.7 + r() * 0.6, 'rgba(255,255,255,.28)');
      hills(c, X0, X1, H - 60, 50, 'rgba(255,255,255,.12)', 7);
      [[90, 1.0, 1], [210, 0.75, -1], [1060, 0.85, 1], [1190, 1.05, -1], [640, 0.6, 1]].forEach(function (p) { palm(c, p[0], H + 6, p[1], 'rgba(255,255,255,.2)', p[2]); });
    } else if (theme === 'lime') {
      var sg = c.createRadialGradient(140, 40, 10, 140, 40, 420); sg.addColorStop(0, 'rgba(255,255,220,.55)'); sg.addColorStop(1, 'rgba(255,255,220,0)'); c.fillStyle = sg; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      c.save(); c.translate(140, 40); c.fillStyle = 'rgba(255,255,230,.13)';
      for (i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(1600, -110); c.lineTo(1600, 110); c.closePath(); c.fill(); }
      c.restore();
      hills(c, X0, X1, H - 70, 70, 'rgba(140,190,30,.32)', 3);
      hills(c, X0, X1, H - 20, 50, 'rgba(110,160,20,.32)', 11);
      for (i = 0; i < 40; i++) { c.fillStyle = ['rgba(255,255,255,.7)', 'rgba(255,220,80,.8)', 'rgba(255,150,170,.7)'][i % 3]; circ(c, X0 + r() * (X1 - X0), H - 25 + r() * 40, 3 + r() * 2); c.fill(); }
    } else if (theme === 'peach') {
      hills(c, X0, X1, H - 90, 80, 'rgba(255,255,255,.22)', 5);
      hills(c, X0, X1, H - 30, 60, 'rgba(240,140,130,.25)', 9);
      [[120, 1], [1150, 0.9], [980, 0.6]].forEach(function (p) {
        var bx = p[0], s = p[1]; c.strokeStyle = 'rgba(160,80,70,.22)'; c.lineWidth = 12 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(bx, H + 10); c.quadraticCurveTo(bx + 10 * s, H - 90 * s, bx - 8 * s, H - 160 * s); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.32)';
        for (var q = 0; q < 9; q++) { circ(c, bx - 8 * s + (r() - 0.5) * 150 * s, H - 170 * s + (r() - 0.5) * 90 * s, (24 + r() * 22) * s); c.fill(); }
      });
      for (i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, X0 + r() * (X1 - X0), r() * H, 4, 2.5, r() * 3); c.fill(); }
    } else if (theme === 'night') {
      for (i = 0; i < 90; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + r() * 0.6).toFixed(2) + ')'; circ(c, X0 + r() * (X1 - X0), Y0 + r() * (H * 0.7 - Y0), r() * 1.8 + 0.4); c.fill(); }
      var mg = c.createRadialGradient(1080, 130, 10, 1080, 130, 130); mg.addColorStop(0, 'rgba(255,240,200,.3)'); mg.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = mg; circ(c, 1080, 130, 130); c.fill();
      c.save(); c.beginPath(); c.rect(X0, Y0, X1 - X0, Y1 - Y0); c.arc(1098, 120, 36, 0, TAU, true); c.clip('evenodd');
      c.fillStyle = '#fff3cf'; circ(c, 1080, 130, 40); c.fill(); c.restore();
      var x = X0;
      while (x < X1) {
        var bw = 40 + r() * 70, bh = 60 + r() * 170; c.fillStyle = 'rgba(70,52,150,.5)'; c.fillRect(x, H - bh, bw, bh + ey + 4);
        c.fillStyle = 'rgba(255,214,120,.2)';
        for (var wy = H - bh + 12; wy < H - 10; wy += 18) for (var wx = x + 8; wx < x + bw - 8; wx += 14) if (r() < 0.35) c.fillRect(wx, wy, 6, 8);
        x += bw + 4;
      }
      c.fillStyle = 'rgba(40,28,100,.6)'; c.fillRect(X0, H - 16, X1 - X0, 16 + ey);
    } else if (theme === 'ice') {
      hills(c, X0, X1, H - 80, 90, 'rgba(255,255,255,.55)', 4);
      for (i = 0; i < 9; i++) {
        var px = X0 + 60 + r() * (X1 - X0 - 120), ps = 0.6 + r() * 0.7, py = H - 40 + r() * 30;
        c.fillStyle = 'rgba(90,150,190,.22)';
        for (var l = 0; l < 3; l++) { c.beginPath(); c.moveTo(px, py - 110 * ps + l * 30 * ps); c.lineTo(px - (26 + l * 12) * ps, py - 50 * ps + l * 30 * ps); c.lineTo(px + (26 + l * 12) * ps, py - 50 * ps + l * 30 * ps); c.closePath(); c.fill(); }
      }
      hills(c, X0, X1, H - 10, 40, 'rgba(255,255,255,.8)', 12);
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.lineCap = 'round';
      for (i = 0; i < 34; i++) {
        var sx = X0 + r() * (X1 - X0), sy = Y0 + r() * (H - 80 - Y0), sr = 3 + r() * 5;
        for (var a3 = 0; a3 < 3; a3++) { var aa = a3 * Math.PI / 3; c.beginPath(); c.moveTo(sx - Math.cos(aa) * sr, sy - Math.sin(aa) * sr); c.lineTo(sx + Math.cos(aa) * sr, sy + Math.sin(aa) * sr); c.stroke(); }
      }
    } else if (theme === 'space') {
      var ng = c.createRadialGradient(300, 200, 10, 300, 200, 460); ng.addColorStop(0, 'rgba(160,80,255,.26)'); ng.addColorStop(1, 'rgba(160,80,255,0)'); c.fillStyle = ng; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      var ng2 = c.createRadialGradient(1000, 560, 10, 1000, 560, 420); ng2.addColorStop(0, 'rgba(60,180,255,.18)'); ng2.addColorStop(1, 'rgba(60,180,255,0)'); c.fillStyle = ng2; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      for (i = 0; i < 140; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.7).toFixed(2) + ')'; circ(c, X0 + r() * (X1 - X0), Y0 + r() * (Y1 - Y0), r() * 1.7 + 0.3); c.fill(); }
      for (i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,255,255,.7)'; star5(c, X0 + r() * (X1 - X0), r() * H, 4, 0.3); c.fill(); }
      c.save(); c.translate(1080, 150);
      var pg = c.createLinearGradient(-50, -50, 50, 50); pg.addColorStop(0, 'rgba(255,170,120,.5)'); pg.addColorStop(1, 'rgba(200,80,160,.38)');
      c.strokeStyle = 'rgba(255,220,180,.32)'; c.lineWidth = 6; ell(c, 0, 0, 90, 20, -0.3); c.stroke();
      c.fillStyle = pg; circ(c, 0, 0, 50); c.fill();
      c.save(); circ(c, 0, 0, 50); c.clip(); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(-60, -20, 120, 10); c.fillRect(-60, 8, 120, 6); c.restore();
      c.beginPath(); c.ellipse(0, 0, 90, 20, -0.3, 0, Math.PI); c.stroke();
      c.restore();
      c.fillStyle = 'rgba(180,170,220,.16)'; circ(c, 160, 660, 130); c.fill(); c.fillStyle = 'rgba(31,27,58,.14)'; circ(c, 120, 610, 22); c.fill(); circ(c, 210, 670, 14); c.fill();
    } else if (theme === 'beach') {
      var sun = c.createRadialGradient(980, 120, 10, 980, 120, 200); sun.addColorStop(0, 'rgba(255,250,210,.9)'); sun.addColorStop(0.3, 'rgba(255,240,180,.45)'); sun.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = sun; circ(c, 980, 120, 200); c.fill();
      for (i = 0; i < 4; i++) cloud(c, 60 + i * 330 + r() * 60, 70 + r() * 80, 0.6 + r() * 0.4, 'rgba(255,255,255,.4)');
      c.fillStyle = 'rgba(40,170,190,.2)'; c.fillRect(X0, H - 190, X1 - X0, 80);
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.lineCap = 'round';
      for (var wv = 0; wv < 3; wv++) { var wy2 = H - 180 + wv * 26; c.beginPath(); for (var wx2 = X0; wx2 < X1; wx2 += 10) c.lineTo(wx2, wy2 + Math.sin(wx2 / 40 + wv) * 4); c.stroke(); }
      [[80, 1.1, 1], [1200, 1.0, -1], [300, 0.7, 1]].forEach(function (p) { palm(c, p[0], H + 6, p[1], 'rgba(30,120,110,.22)', p[2]); });
    }
    // the grid
    c.strokeStyle = T.grid; c.lineWidth = 2;
    c.beginPath();
    for (var gx = Math.floor(X0 / 64) * 64; gx <= X1; gx += 64) { c.moveTo(gx, Y0); c.lineTo(gx, Y1); }
    for (var gy = Math.floor(Y0 / 64) * 64; gy <= Y1; gy += 64) { c.moveTo(X0, gy); c.lineTo(X1, gy); }
    c.stroke();
    var vg = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, Math.max(X1 - X0, Y1 - Y0) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, dark ? 'rgba(0,0,10,.45)' : 'rgba(20,20,60,.15)');
    c.fillStyle = vg; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  }

  // ================= PARTS =================
  var tieAt = {}; // where each named box was last drawn (balloon strings reach for it)
  var BAR = { wall: ['#a9d3ff', '#4f8fe0'], jelly: ['#ffb6d6', '#ff5c9d'], ice: ['#e6faff', '#8fd6f0'], pad: ['#ffa0a4', '#ff4d5a'], honey: ['#ffe07a', '#f2a51a'], glass: ['#eefcff', '#a6e2f5'], crate: ['#eab679', '#b8773a'], belt: ['#9a9cb6', '#4e4f6a'], gate: ['#a99fff', '#7a6cff'] };

  function part(c, p, t) {
    if (!p.alive) return;
    var d = p.d || {};
    if (p.t === 'zone') return zone(c, p, t);
    if (p.t === 'portal') return portal(c, p, t);
    c.save();
    if (p.t === 'box' || p.t === 'button') {
      if (d.id) tieAt[d.id] = { x: p.x, y: p.y, hh: p.hh, hw: p.hw, fall: !!p.fall };
      var piv = (p.rot || p.swing) && p.mo ? [p.mo.px + p.mo.ox, p.mo.py + p.mo.oy] : null;
      if (piv) rod(c, piv[0], piv[1], p.x, p.y);
      c.save(); c.translate(p.x, p.y); c.rotate(p.a);
      if (p.t === 'button') buttonDraw(c, p, t); else boxDraw(c, p, t, d);
      c.restore();
      if (piv) hubDot(c, piv[0], piv[1]);
    } else if (p.t === 'bar') {
      barDraw(c, p, t);
    } else if (p.t === 'bumper') {
      var fl = Math.max(0, p.flash || 0) / 0.25, s = 1 + fl * 0.18;
      c.translate(p.x, p.y); c.scale(s, s);
      if (fl > 0) { c.fillStyle = 'rgba(255,255,200,' + (fl * 0.6).toFixed(2) + ')'; circ(c, 0, 0, p.rc + 14); c.fill(); }
      circ(c, 2, 4, p.rc); c.fillStyle = 'rgba(31,27,58,.2)'; c.fill();
      circ(c, 0, 0, p.rc); var bgd = c.createRadialGradient(-p.rc * 0.3, -p.rc * 0.3, 2, 0, 0, p.rc); bgd.addColorStop(0, '#ffa6d6'); bgd.addColorStop(1, '#ff3f8e'); c.fillStyle = bgd; c.fill(); outline(c, 3.6);
      circ(c, 0, 0, p.rc * 0.62); c.fillStyle = fl > 0 ? '#fff' : '#ffe14d'; c.fill(); outline(c, 3);
      c.save(); c.rotate(t * 1.5); star5(c, 0, 0, p.rc * 0.42, 0.5); c.fillStyle = fl > 0 ? '#ffe14d' : '#fff'; c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, -p.rc * 0.45, -p.rc * 0.62, p.rc * 0.22, p.rc * 0.12, -0.6); c.fill();
    } else if (p.t === 'bomb') {
      bombDraw(c, p, t);
    } else if (p.t === 'balloon') {
      balloonDraw(c, p, t, d);
    } else if (p.t === 'magnet') {
      magnetDraw(c, p, t, d);
    } else { // plain round peg
      circ(c, p.x + 2, p.y + 4, p.rc); c.fillStyle = 'rgba(31,27,58,.18)'; c.fill();
      var bc = BAR[p.mat], wob = p.flash > 0 ? 1 + Math.sin(p.flash * 60) * 0.06 * (p.flash / 0.25) : 1;
      circ(c, p.x, p.y, p.rc * wob);
      if (bc && p.mat !== 'wall') { var gg = c.createRadialGradient(p.x - p.rc * 0.3, p.y - p.rc * 0.35, p.rc * 0.1, p.x, p.y, p.rc); gg.addColorStop(0, bc[0]); gg.addColorStop(1, bc[1]); c.fillStyle = gg; } else c.fillStyle = '#f7f4ff';
      c.fill(); outline(c, 3.6);
      c.fillStyle = 'rgba(255,255,255,.9)'; ell(c, p.x - p.rc * 0.35, p.y - p.rc * 0.4, p.rc * 0.25, p.rc * 0.14, -0.6); c.fill();
    }
    c.restore();
  }
  function rod(c, x, y, tx, ty) {
    if (Math.hypot(tx - x, ty - y) < 14) return;
    c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = '#b9b5d6'; c.lineWidth = 3; c.stroke();
  }
  function hubDot(c, x, y) {
    circ(c, x, y, 8); c.fillStyle = '#ffcf3a'; c.fill(); outline(c, 3); circ(c, x, y, 2.4); c.fillStyle = INK; c.fill();
  }
  function bombDraw(c, p, t) {
    c.translate(p.x, p.y); var R = p.rc, pul = 1 + Math.sin(t * 8 + p.i) * 0.03; c.scale(pul, pul);
    c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(R * 0.35, -R * 0.85); c.quadraticCurveTo(R * 0.75, -R * 1.35, R * 0.35, -R * 1.5); c.stroke();
    c.strokeStyle = '#d7b98d'; c.lineWidth = 2; c.stroke();
    circ(c, 2, 4, R); c.fillStyle = 'rgba(31,27,58,.2)'; c.fill();
    c.save(); c.translate(R * 0.38, -R * 0.9); c.rotate(0.5); rr(c, -R * 0.28, -R * 0.16, R * 0.56, R * 0.32, 3); c.fillStyle = '#5a5480'; c.fill(); outline(c, 2.6); c.restore();
    circ(c, 0, 0, R); var bg2 = c.createRadialGradient(-R * 0.35, -R * 0.4, 2, 0, 0, R * 1.1); bg2.addColorStop(0, '#706aac'); bg2.addColorStop(1, '#25204a'); c.fillStyle = bg2; c.fill(); outline(c, 3.6);
    c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, -R * 0.42, -R * 0.42, R * 0.25, R * 0.14, -0.7); c.fill();
    // a warning mark
    c.fillStyle = '#ffcf3a'; c.beginPath(); c.moveTo(0, -R * 0.42); c.lineTo(R * 0.42, R * 0.32); c.lineTo(-R * 0.42, R * 0.32); c.closePath(); c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
    c.fillStyle = INK; rr(c, -1.6, -R * 0.2, 3.2, R * 0.3, 1.5); c.fill(); circ(c, 0, R * 0.2, 1.8); c.fill();
    // spark
    var sp = 0.75 + 0.35 * Math.abs(Math.sin(t * 23 + p.i)), sx = R * 0.35, sy = -R * 1.5;
    c.fillStyle = 'rgba(255,200,80,.5)'; circ(c, sx, sy, 8 * sp); c.fill();
    c.save(); c.translate(sx, sy); c.rotate(t * 9); c.fillStyle = '#fff6b0'; star5(c, 0, 0, 6.5 * sp, 0.35); c.fill(); c.restore();
  }
  function magnetDraw(c, p, t, d) {
    var R = p.rc, range = d.range || 260, str = d.strength == null ? 4200 : d.strength, push = str < 0;
    // field ripples
    c.save(); c.translate(p.x, p.y);
    var g = c.createRadialGradient(0, 0, R, 0, 0, range);
    g.addColorStop(0, push ? 'rgba(120,200,255,.16)' : 'rgba(255,90,120,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; circ(c, 0, 0, range); c.fill();
    c.lineWidth = 2.5;
    for (var i = 0; i < 3; i++) {
      var ph = ((t * 0.55 + i / 3) % 1), k = push ? ph : 1 - ph, rad = R + (range - R) * k;
      c.globalAlpha = Math.sin(ph * Math.PI) * 0.45;
      c.setLineDash([6, 10]); c.lineDashOffset = t * (push ? -20 : 20);
      c.strokeStyle = push ? '#e6f6ff' : '#fff'; circ(c, 0, 0, rad); c.stroke();
    }
    c.setLineDash([]); c.globalAlpha = 1;
    circ(c, 0, 0, range); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.stroke();
    // core: a round body with a horseshoe on it
    circ(c, 2, 4, R); c.fillStyle = 'rgba(31,27,58,.22)'; c.fill();
    circ(c, 0, 0, R); var cg = c.createRadialGradient(-R * 0.3, -R * 0.35, 2, 0, 0, R);
    if (push) { cg.addColorStop(0, '#d6f0ff'); cg.addColorStop(1, '#4aa0e8'); } else { cg.addColorStop(0, '#fff0f2'); cg.addColorStop(1, '#c9c4e0'); }
    c.fillStyle = cg; c.fill(); outline(c, 3.6);
    c.save(); c.rotate(push ? Math.PI : 0); var wob = Math.sin(t * 6) * 0.06; c.rotate(wob);
    var u = R * 0.62;
    c.lineCap = 'butt'; c.beginPath(); c.arc(0, -u * 0.05, u * 0.62, Math.PI, 0, true); c.strokeStyle = INK; c.lineWidth = u * 0.62; c.stroke();
    c.beginPath(); c.arc(0, -u * 0.05, u * 0.62, Math.PI, Math.PI * 1.5 + 0.02, true); c.strokeStyle = '#ff4d5a'; c.lineWidth = u * 0.42; c.stroke();
    c.beginPath(); c.arc(0, -u * 0.05, u * 0.62, Math.PI * 1.5, 0, true); c.strokeStyle = '#4a7dff'; c.stroke();
    // pole tips
    [[-u * 0.62, '#fff'], [u * 0.62, '#fff']].forEach(function (q) { rr(c, q[0] - u * 0.31, -u * 0.25, u * 0.62, u * 0.3, 2); c.fillStyle = q[1]; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); });
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, -R * 0.45, -R * 0.55, R * 0.2, R * 0.11, -0.6); c.fill();
    c.restore();
  }
  function boxDraw(c, p, t, d) {
    var hw = p.hw, hh = p.hh, rc = Math.min(p.rc, hw, hh), m = p.mat;
    var fl = Math.max(0, p.flash || 0) / 0.25;
    if ((m === 'jelly' || m === 'pad') && fl > 0) { var wb = Math.sin(t * 60) * fl * 0.1; c.scale(1 + wb * 0.5, 1 - wb); }
    c.fillStyle = 'rgba(31,27,58,.16)'; rr(c, -hw + 2, -hh + 5, hw * 2, hh * 2, rc); c.fill();
    var i;
    if (m === 'wall' || !m) {
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); var g = c.createLinearGradient(0, -hh, 0, hh); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e0daf4'); c.fillStyle = g; c.fill();
      if (hh > 10 && hw > 10) { c.fillStyle = 'rgba(150,140,205,.3)'; rr(c, -hw + 4, hh - Math.min(9, hh * 0.45) - 2, hw * 2 - 8, Math.min(9, hh * 0.45), 3); c.fill(); }
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); outline(c, 3.6);
      if (hw > 14 && hh > 6) { c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, -hw + 6, -hh + 4, Math.min(hw * 2 - 12, 60), 3.5, 2); c.fill(); }
      else if (hh > 14 && hw > 4) { c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, -hw + 4, -hh + 6, 3.5, Math.min(hh * 2 - 12, 50), 2); c.fill(); }
    } else if (m === 'jelly') {
      rr(c, -hw, -hh, hw * 2, hh * 2, Math.max(rc, Math.min(hh, hw, 14))); var gj = c.createLinearGradient(0, -hh, 0, hh); gj.addColorStop(0, '#ffbedb'); gj.addColorStop(1, '#ff5c9d'); c.fillStyle = gj; c.fill(); outline(c, 3.6);
      c.fillStyle = 'rgba(255,255,255,.6)';
      if (hw >= hh) { rr(c, -hw + 8, -hh + 4, Math.max(4, hw * 2 - 16), Math.min(6, hh * 0.5), 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; for (i = -hw + 20; i < hw - 10; i += 38) { circ(c, i, hh * 0.2, 2.6); c.fill(); } }
      else { rr(c, -hw + 4, -hh + 8, Math.min(6, hw * 0.5), Math.max(4, hh * 2 - 16), 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; for (i = -hh + 20; i < hh - 10; i += 38) { circ(c, hw * 0.2, i, 2.6); c.fill(); } }
    } else if (m === 'pad') {
      var top = -hh, th = Math.min(12, hh), bow = fl * 6;
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.fillStyle = '#3a3463'; c.fill(); outline(c, 3.6);
      c.beginPath(); c.moveTo(-hw + 3, top + 1); c.quadraticCurveTo(0, top + 1 + bow * 2, hw - 3, top + 1); c.lineTo(hw - 3, top + th); c.quadraticCurveTo(0, top + th + bow * 2, -hw + 3, top + th); c.closePath();
      c.fillStyle = '#ff4d5a'; c.fill();
      c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.8)'; for (var sx = -hw; sx < hw; sx += 22) { c.beginPath(); c.moveTo(sx, top - 2); c.lineTo(sx + 10, top - 2); c.lineTo(sx + 4, top + th + bow * 2 + 2); c.lineTo(sx - 6, top + th + bow * 2 + 2); c.closePath(); c.fill(); } c.restore();
      c.beginPath(); c.moveTo(-hw + 3, top + 1); c.quadraticCurveTo(0, top + 1 + bow * 2, hw - 3, top + 1); c.lineTo(hw - 3, top + th); c.quadraticCurveTo(0, top + th + bow * 2, -hw + 3, top + th); c.closePath(); outline(c, 3);
      if (hh > 14) { c.strokeStyle = '#ffd23f'; c.lineWidth = 2.5; for (var k = -hw + 14; k < hw - 8; k += 26) { c.beginPath(); for (var z = 0; z < 5; z++) c.lineTo(k + (z % 2 ? 5 : -5), top + th + 3 + z * ((hh * 2 - th - 6) / 4)); c.stroke(); } }
    } else if (m === 'ice') {
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); var gi = c.createLinearGradient(-hw, -hh, hw, hh); gi.addColorStop(0, '#f2fcff'); gi.addColorStop(1, '#9fdcf4'); c.fillStyle = gi; c.fill();
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.clip(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4;
      for (var ix = -hw - 60; ix < hw; ix += 46) { c.beginPath(); c.moveTo(ix, hh); c.lineTo(ix + hh * 1.4, -hh); c.stroke(); }
      c.restore();
      if (hw > hh) { c.fillStyle = '#e8f9ff'; for (var ic = -hw + 12; ic < hw - 8; ic += 30) { c.beginPath(); c.moveTo(ic - 5, hh - 1); c.lineTo(ic + 5, hh - 1); c.lineTo(ic, hh + 8 + (ic * 3 % 5)); c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); } }
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); outline(c, 3.6);
    } else if (m === 'honey') {
      var gh = c.createLinearGradient(0, -hh, 0, hh); gh.addColorStop(0, '#ffe07a'); gh.addColorStop(1, '#f0a01a');
      c.fillStyle = '#f5b22a';
      if (hw > hh) for (var dx = -hw + 16; dx < hw - 8; dx += 34) { var dl = 8 + (Math.abs(dx * 7) % 9) + Math.sin(t * 1.5 + dx) * 2; c.beginPath(); c.moveTo(dx - 6, hh - 2); c.quadraticCurveTo(dx - 5, hh + dl, dx, hh + dl + 2); c.quadraticCurveTo(dx + 5, hh + dl, dx + 6, hh - 2); c.closePath(); c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); }
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.fillStyle = gh; c.fill(); outline(c, 3.6);
      c.fillStyle = 'rgba(255,255,255,.6)'; rr(c, -hw + 8, -hh + 4, Math.max(4, Math.min(hw * 2 - 30, 80)), 4, 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; circ(c, hw * 0.5, 0, 3); c.fill(); circ(c, -hw * 0.3, hh * 0.2, 2); c.fill();
    } else if (m === 'belt') {
      var rad = Math.min(hh, hw), R = Math.min(hh, 16);
      rr(c, -hw, -hh, hw * 2, hh * 2, rad); c.fillStyle = '#4e4f6a'; c.fill();
      c.save(); rr(c, -hw + 3, -hh + 3, hw * 2 - 6, hh * 2 - 6, rad - 3); c.clip();
      var spd = d.speed || 300, off = ((t * spd * 0.25) % 26 + 26) % 26, dir = spd >= 0 ? 1 : -1;
      c.fillStyle = '#ffcf3a';
      for (var cx2 = -hw - 26 + off; cx2 < hw + 26; cx2 += 26) { c.beginPath(); c.moveTo(cx2 - dir * 5, -hh); c.lineTo(cx2 + dir * 5, 0); c.lineTo(cx2 - dir * 5, hh); c.lineTo(cx2 - dir * 11, hh); c.lineTo(cx2 - dir * 1, 0); c.lineTo(cx2 - dir * 11, -hh); c.closePath(); c.fill(); }
      c.restore();
      rr(c, -hw, -hh, hw * 2, hh * 2, rad); outline(c, 3.6);
      [-hw + R, hw - R].forEach(function (rx) { circ(c, rx, 0, R * 0.55); c.fillStyle = '#c9c6dd'; c.fill(); outline(c, 2.6); c.save(); c.translate(rx, 0); c.rotate(t * spd / 30); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(-R * 0.4, 0); c.lineTo(R * 0.4, 0); c.stroke(); c.restore(); });
    } else if (m === 'glass') {
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.fillStyle = 'rgba(190,240,255,.45)'; c.fill(); c.lineWidth = 3.2; c.strokeStyle = 'rgba(31,27,58,.8)'; c.stroke();
      if (hw > 6 && hh > 6) { rr(c, -hw + 4, -hh + 4, hw * 2 - 8, hh * 2 - 8, Math.max(0, rc - 3)); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.stroke(); }
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.clip(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5;
      var gl = Math.max(hh, 10);
      for (var gx = -hw * 0.6; gx < hw; gx += 120) { c.beginPath(); c.moveTo(gx, hh); c.lineTo(gx + gl * 1.6, -hh); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.moveTo(gx + 12, hh); c.lineTo(gx + 12 + gl * 1.6, -hh); c.stroke(); c.lineWidth = 5; }
      if (p.hp < (d.hp || 1)) { c.strokeStyle = 'rgba(31,27,58,.75)'; c.lineWidth = 1.8; c.beginPath(); var cxk = 0, cyk = 0; [[0.5, -1], [-0.3, -0.8], [0.35, 1], [-0.45, 0.6], [0.85, 0.2], [-0.9, -0.1]].forEach(function (q) { c.moveTo(cxk, cyk); c.lineTo(q[0] * hw * 0.5 + cxk, q[1] * hh * 0.5); c.lineTo(q[0] * hw, q[1] * hh); }); c.stroke(); }
      c.restore();
    } else if (m === 'crate') {
      var cr = Math.min(rc, 5);
      rr(c, -hw, -hh, hw * 2, hh * 2, cr); var gc = c.createLinearGradient(0, -hh, 0, hh); gc.addColorStop(0, '#efbb7c'); gc.addColorStop(1, '#c47e3e'); c.fillStyle = gc; c.fill();
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, cr); c.clip();
      c.strokeStyle = 'rgba(110,60,20,.42)'; c.lineWidth = 2;
      if (hw > hh * 1.6) { for (var px = -hw + 28; px < hw; px += 28) { c.beginPath(); c.moveTo(px, -hh); c.lineTo(px, hh); c.stroke(); } }
      else if (hh > hw * 1.6) { for (var py2 = -hh + 28; py2 < hh; py2 += 28) { c.beginPath(); c.moveTo(-hw, py2); c.lineTo(hw, py2); c.stroke(); } }
      else { for (var py = -hh + 14; py < hh; py += 14) { c.beginPath(); c.moveTo(-hw, py); c.lineTo(hw, py); c.stroke(); } c.lineWidth = 5; c.strokeStyle = 'rgba(110,60,20,.35)'; c.beginPath(); c.moveTo(-hw, -hh); c.lineTo(hw, hh); c.stroke(); }
      c.restore();
      rr(c, -hw, -hh, hw * 2, hh * 2, cr); outline(c, 3.6);
      if (hw > 10 && hh > 8) { c.fillStyle = '#6b4a2b'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { circ(c, q[0] * (hw - 5), q[1] * (hh - 5), 1.8); c.fill(); }); }
    } else if (m === 'gate') {
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.fillStyle = '#7a6cff'; c.fill();
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.clip(); c.fillStyle = '#ffcf3a';
      var L2 = Math.max(hw, hh) * 2;
      c.rotate(0.7); for (var gs = -L2; gs < L2; gs += 24) c.fillRect(gs, -L2, 11, L2 * 2);
      c.restore();
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); outline(c, 3.6);
      if (Math.min(hw, hh) > 8) { var ls = Math.min(hw, hh, 16) * 0.8; c.beginPath(); c.arc(0, -ls * 0.2, ls * 0.38, Math.PI, 0); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); rr(c, -ls * 0.6, -ls * 0.2, ls * 1.2, ls * 0.9, 3); c.fillStyle = '#fff'; c.fill(); outline(c, 2.4); }
    } else {
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.fillStyle = '#fff'; c.fill(); outline(c, 3.6);
    }
  }
  function buttonDraw(c, p, t) {
    var hw = p.hw, hh = p.hh, pr = !!p.pressed;
    var dh = pr ? hh * 0.5 : Math.max(8, hh * 1.3) + Math.sin(t * 5) * 1.2;
    c.beginPath(); c.moveTo(-hw * 0.72, -hh + 1); c.quadraticCurveTo(-hw * 0.7, -hh - dh, 0, -hh - dh); c.quadraticCurveTo(hw * 0.7, -hh - dh, hw * 0.72, -hh + 1); c.closePath();
    c.fillStyle = pr ? '#3fd68f' : '#ff4d6d'; c.fill(); outline(c, 3.2);
    c.fillStyle = 'rgba(255,255,255,.65)'; ell(c, -hw * 0.28, -hh - dh * 0.6, hw * 0.16, dh * 0.18 + 1, -0.3); c.fill();
    rr(c, -hw, -hh, hw * 2, hh * 2, Math.min(p.rc, hh)); c.fillStyle = '#5a5480'; c.fill(); outline(c, 3.4);
    c.fillStyle = 'rgba(255,255,255,.3)'; rr(c, -hw + 4, -hh + 3, hw * 2 - 8, 2.5, 1); c.fill();
  }
  function barDraw(c, p, t) {
    var m = p.mat || 'wall', col = BAR[m] || BAR.wall, rc = p.rc;
    var piv = (p.rot || p.swing) && p.mo ? [p.mo.px + p.mo.ox, p.mo.py + p.mo.oy] : null;
    if (piv) {
      // rod to the bar when the pivot is off it
      var ex = p.bx - p.ax, ey = p.by - p.ay, l2 = ex * ex + ey * ey, u = l2 ? ((piv[0] - p.ax) * ex + (piv[1] - p.ay) * ey) / l2 : 0;
      u = Math.max(0, Math.min(1, u)); rod(c, piv[0], piv[1], p.ax + ex * u, p.ay + ey * u);
    }
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(31,27,58,.16)'; c.lineWidth = rc * 2 + 7; c.beginPath(); c.moveTo(p.ax + 2, p.ay + 5); c.lineTo(p.bx + 2, p.by + 5); c.stroke();
    c.strokeStyle = INK; c.lineWidth = rc * 2 + 7; c.beginPath(); c.moveTo(p.ax, p.ay); c.lineTo(p.bx, p.by); c.stroke();
    c.strokeStyle = col[1]; c.lineWidth = rc * 2; c.stroke();
    var dx = p.bx - p.ax, dy = p.by - p.ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
    c.strokeStyle = col[0]; c.lineWidth = rc * 0.9; c.beginPath(); c.moveTo(p.ax + nx * rc * 0.38, p.ay + ny * rc * 0.38); c.lineTo(p.bx + nx * rc * 0.38, p.by + ny * rc * 0.38); c.stroke();
    if (L > 40) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = Math.max(1.5, rc * 0.28); var a0 = Math.min(0.4, (rc + 6) / L), a1 = Math.min(0.55, a0 + 40 / L);
      c.beginPath(); c.moveTo(p.ax + dx * a0 + nx * rc * 0.55, p.ay + dy * a0 + ny * rc * 0.55); c.lineTo(p.ax + dx * a1 + nx * rc * 0.55, p.ay + dy * a1 + ny * rc * 0.55); c.stroke(); }
    [[p.ax, p.ay], [p.bx, p.by]].forEach(function (e) { circ(c, e[0], e[1], Math.max(2, rc * 0.32)); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); });
    if (piv) hubDot(c, piv[0], piv[1]);
  }
  function balloonDraw(c, p, t, d) {
    var col = d.color || '#ff9a2e', R = p.rc, bob = Math.sin(t * 2 + p.i) * 2;
    var x = p.x, y = p.y + bob;
    var tg = d.tie && tieAt[d.tie], ex = x, ey = y + R + 60;
    if (d.tx != null) { ex = d.tx; ey = d.ty; }
    else if (tg && !tg.fall) { ex = tg.x + Math.max(-tg.hw * 0.7, Math.min(tg.hw * 0.7, x - tg.x)); ey = tg.y - tg.hh; }
    c.beginPath(); c.moveTo(x, y + R * 1.12);
    c.quadraticCurveTo((x + ex) / 2 + Math.sin(t * 3 + p.i) * 6, (y + R + ey) / 2, ex, ey);
    c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = '#f4f0ff'; c.lineWidth = 1.6; c.stroke();
    c.save(); c.translate(x, y);
    var g = c.createRadialGradient(-R * 0.35, -R * 0.45, 2, 0, 0, R * 1.2); g.addColorStop(0, mix(col, '#ffffff', 0.55)); g.addColorStop(0.5, col); g.addColorStop(1, mix(col, '#1f1b3a', 0.25));
    c.beginPath(); c.moveTo(0, R * 1.05); c.bezierCurveTo(-R * 1.25, R * 0.75, -R * 1.05, -R * 1.05, 0, -R * 1.05); c.bezierCurveTo(R * 1.05, -R * 1.05, R * 1.25, R * 0.75, 0, R * 1.05); c.closePath();
    c.fillStyle = g; c.fill(); outline(c, 3.4);
    c.beginPath(); c.moveTo(-5, R * 1.2); c.lineTo(5, R * 1.2); c.lineTo(0, R * 1.0); c.closePath(); c.fillStyle = col; c.fill(); outline(c, 2.4);
    c.fillStyle = 'rgba(255,255,255,.8)'; ell(c, -R * 0.42, -R * 0.45, R * 0.18, R * 0.3, 0.5); c.fill();
    c.restore();
  }
  function zone(c, p, t) {
    var d = p.d, x0 = d.x - d.w / 2, y0 = d.y - d.h / 2;
    c.save();
    rr(c, x0, y0, d.w, d.h, 18); c.clip();
    if (d.fx || d.fy) {
      var L = Math.hypot(d.fx || 0, d.fy || 0) || 1, ux = (d.fx || 0) / L, uy = (d.fy || 0) / L;
      var g = c.createLinearGradient(d.x - ux * d.w / 2, d.y - uy * d.h / 2, d.x + ux * d.w / 2, d.y + uy * d.h / 2);
      g.addColorStop(0, 'rgba(255,255,255,.24)'); g.addColorStop(1, 'rgba(255,255,255,.05)'); c.fillStyle = g; c.fillRect(x0, y0, d.w, d.h);
      var r = seeded(p.i * 31 + 7), sp = 160 + L * 0.1, along = Math.abs(ux) * d.w + Math.abs(uy) * d.h + 120, across = Math.abs(uy) * d.w + Math.abs(ux) * d.h;
      c.strokeStyle = '#fff'; c.lineCap = 'round';
      for (var i = 0; i < 18; i++) {
        var lane = r(), ph = r(), len = 26 + r() * 40, lw = 2 + r() * 2, al = 0.35 + r() * 0.45;
        var uu = (((t * sp / along) + ph) % 1) * along - along / 2, vv = (lane - 0.5) * across;
        var cx = d.x + ux * uu - uy * vv, cy = d.y + uy * uu + ux * vv;
        c.lineWidth = lw; c.globalAlpha = al;
        c.beginPath(); c.moveTo(cx - ux * len, cy - uy * len);
        c.quadraticCurveTo(cx - ux * len * 0.5 - uy * 6, cy - uy * len * 0.5 + ux * 6, cx, cy); c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (d.grav != null) {
      var gg = c.createLinearGradient(0, y0, 0, y0 + d.h); gg.addColorStop(0, 'rgba(190,150,255,.22)'); gg.addColorStop(1, 'rgba(120,200,255,.14)'); c.fillStyle = gg; c.fillRect(x0, y0, d.w, d.h);
      var r2 = seeded(p.i * 17 + 3), dir = d.grav < 1 ? 1 : -1;
      c.fillStyle = 'rgba(255,255,255,.85)';
      for (var j = 0; j < 24; j++) { var sx = x0 + r2() * d.w, ph2 = r2(), sy = y0 + ((((ph2 - dir * t * 0.06) % 1) + 1) % 1) * d.h; star5(c, sx, sy, 2.5 + r2() * 2.5, 0.4); c.fill(); }
    }
    c.restore();
    c.save(); rr(c, x0, y0, d.w, d.h, 18); c.setLineDash([10, 10]); c.lineDashOffset = -t * 30; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.5; c.stroke(); c.restore();
    if ((d.fx || d.fy) && !d.noFan) { // a fan on the upwind edge
      var L3 = Math.hypot(d.fx || 0, d.fy || 0), ux2 = (d.fx || 0) / L3, uy2 = (d.fy || 0) / L3;
      var ext = Math.abs(ux2) > Math.abs(uy2) ? d.w / 2 : d.h / 2;
      c.save(); c.translate(d.x - ux2 * (ext - 6), d.y - uy2 * (ext - 6)); c.rotate(Math.atan2(uy2, ux2));
      rr(c, -12, -28, 12, 56, 5); c.fillStyle = '#5a5480'; c.fill(); outline(c, 3);
      c.save(); c.translate(4, 0); c.scale(0.35, 1); c.rotate(t * 20);
      for (var b = 0; b < 3; b++) { c.rotate(TAU / 3); ell(c, 0, -12, 6, 12); c.fillStyle = '#d6d3ea'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); }
      c.restore(); hubDot(c, 4, 0); c.restore();
    }
  }
  function portal(c, p, t) {
    var col = p.d.color || '#a070ff', R = p.rc;
    c.save(); c.translate(p.x, p.y);
    var g = c.createRadialGradient(0, 0, R * 0.8, 0, 0, R * 1.7); g.addColorStop(0, mix(col, '#ffffff', 0.3)); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = 0.5; c.fillStyle = g; circ(c, 0, 0, R * 1.7); c.fill(); c.globalAlpha = 1;
    circ(c, 0, 0, R); var g2 = c.createRadialGradient(0, 0, 1, 0, 0, R); g2.addColorStop(0, '#120c2e'); g2.addColorStop(0.65, mix(col, '#120c2e', 0.5)); g2.addColorStop(1, col); c.fillStyle = g2; c.fill();
    c.lineCap = 'round';
    for (var i = 0; i < 3; i++) {
      c.save(); c.rotate(t * (2.4 + i * 0.7) + i * 2.1);
      c.strokeStyle = i === 1 ? '#ffffff' : mix(col, '#ffffff', 0.55); c.lineWidth = 3.2 - i * 0.6; c.globalAlpha = 0.9;
      c.beginPath(); c.arc(0, 0, R * (0.8 - i * 0.22), 0, Math.PI * 1.2); c.stroke(); c.restore();
    }
    c.globalAlpha = 1;
    circ(c, 0, 0, R); c.lineWidth = 6; c.strokeStyle = col; c.stroke(); outline(c, 3);
    circ(c, 0, 0, R + 3); outline(c, 3.2);
    for (var k = 0; k < 4; k++) { var a = t * 1.3 + k * TAU / 4; c.fillStyle = '#fff'; star5(c, Math.cos(a) * (R + 11), Math.sin(a) * (R + 11), 3.4, 0.4); c.fill(); }
    c.restore();
  }

  // ================= HOOP =================
  var RIM = 56, RIMC = '#ff6a2b', RIMD = '#c9441a';
  function boardDraw(c, h) {
    var s = h.side, bx = h.x + s * (RIM + 14);
    c.lineCap = 'round';
    c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(bx - s * 6, h.y - 3); c.lineTo(h.x + s * (RIM + 3), h.y - 1); c.stroke(); c.strokeStyle = '#b9b5d6'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(bx - s * 6, h.y - 26); c.lineTo(h.x + s * (RIM - 3), h.y - 2); c.stroke(); c.strokeStyle = '#b9b5d6'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(31,27,58,.18)'; rr(c, bx - 8 + 3, h.y - 118 + 5, 16, 128, 7); c.fill();
    rr(c, bx - 8, h.y - 118, 16, 128, 7); var g = c.createLinearGradient(bx - 8, 0, bx + 8, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dcd6f0'); c.fillStyle = g; c.fill(); outline(c, 3.6);
    rr(c, bx - 3, h.y - 72, 6, 46, 2); c.strokeStyle = '#ff5a36'; c.lineWidth = 2.5; c.stroke();
  }
  function netRows(h, net) {
    var sw = net ? net.sw || 0 : 0, bu = Math.max(0, Math.min(1, net ? net.bulge || 0 : 0)), rows = [], NR = 4, NC = 6;
    for (var r = 0; r <= NR; r++) {
      var k = r / NR, y = h.y + 3 + k * (54 + bu * 14), half = RIM - 1 - k * 19 + Math.sin(k * Math.PI) * bu * 10;
      var off = sw * 7 * k * k, row = [], n = r % 2 ? NC - 1 : NC;
      for (var i = 0; i <= n; i++) { var u = (i + (r % 2 ? 0.5 : 0)) / NC; row.push([h.x - half + u * half * 2 + off, y + Math.sin(u * Math.PI) * bu * 4 * k]); }
      rows.push(row);
    }
    return rows;
  }
  function netPath(c, rows) {
    c.beginPath();
    for (var r = 0; r < rows.length - 1; r++) {
      var a = rows[r], b = rows[r + 1], odd = r % 2;
      for (var i = 0; i < a.length; i++) {
        var js = odd ? [i, i + 1] : [i - 1, i];
        for (var q = 0; q < 2; q++) { var j = js[q]; if (j >= 0 && j < b.length) { c.moveTo(a[i][0], a[i][1]); c.lineTo(b[j][0], b[j][1]); } }
      }
    }
    var last = rows[rows.length - 1]; c.moveTo(last[0][0], last[0][1]); for (var z = 1; z < last.length; z++) c.lineTo(last[z][0], last[z][1]);
  }
  function hoopBack(c, h, net, t) { RIM = h.rim || 56;
    if (h.side) boardDraw(c, h);
    var rows = netRows(h, net);
    netPath(c, rows); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.lineCap = 'round'; c.stroke();
    c.lineCap = 'round';
    c.beginPath(); c.ellipse(h.x, h.y, RIM + 2, 8, 0, Math.PI, TAU); c.strokeStyle = INK; c.lineWidth = 10; c.stroke();
    c.strokeStyle = RIMD; c.lineWidth = 5; c.stroke();
  }
  function hoopFront(c, h, net, t) { RIM = h.rim || 56;
    var rows = netRows(h, net);
    netPath(c, rows); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(31,27,58,.85)'; c.lineWidth = 4.4; c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.stroke();
    c.beginPath(); c.ellipse(h.x, h.y, RIM + 2, 8, 0, 0, Math.PI); c.strokeStyle = INK; c.lineWidth = 11; c.stroke();
    c.strokeStyle = RIMC; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.ellipse(h.x, h.y, RIM + 2, 8, 0, 0.35, Math.PI - 0.35); c.strokeStyle = 'rgba(255,225,180,.9)'; c.lineWidth = 2; c.stroke();
    [-1, 1].forEach(function (s) { circ(c, h.x + s * RIM, h.y, 5.5); c.fillStyle = RIMC; c.fill(); outline(c, 3); });
    if (!h.side && !h.noMark) { // a little marker so the hoop is easy to spot
      var bob = Math.sin(t * 4) * 3;
      c.beginPath(); c.moveTo(h.x - 9, h.y - 36 + bob); c.lineTo(h.x + 9, h.y - 36 + bob); c.lineTo(h.x, h.y - 25 + bob); c.closePath();
      c.fillStyle = '#fff'; c.fill(); outline(c, 3);
    }
  }

  // ================= BALL =================
  function ball(c, b, owner, alpha, charId) {
    var r = b.r || 20, C = charId ? char(charId) : CHARS[owner ? 1 : 0], A0 = alpha == null ? 1 : alpha;
    c.save(); c.globalAlpha = A0;
    c.translate(b.x, b.y);
    // whose ball: a ring in the player's colour
    circ(c, 0, 0, r + 6); c.fillStyle = C.c; c.globalAlpha = A0 * 0.5; c.fill();
    c.globalAlpha = A0; circ(c, 0, 0, r + 6); c.lineWidth = 2; c.strokeStyle = C.c; c.stroke();
    if (b.sq) { var sa = b.sqa || 0; c.rotate(sa); c.scale(1 - b.sq * 0.28, 1 + b.sq * 0.14); c.rotate(-sa); }
    circ(c, 0, 0, r);
    var g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
    g.addColorStop(0, '#ffb877'); g.addColorStop(0.55, '#ff7a26'); g.addColorStop(1, '#d24d0c');
    c.fillStyle = g; c.fill();
    c.save(); circ(c, 0, 0, r); c.clip(); c.rotate(b.rot || 0);
    c.strokeStyle = 'rgba(31,27,58,.85)'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
    c.beginPath(); c.arc(-r * 1.45, 0, r * 1.05, -0.95, 0.95); c.stroke();
    c.beginPath(); c.arc(r * 1.45, 0, r * 1.05, Math.PI - 0.95, Math.PI + 0.95); c.stroke();
    c.restore();
    circ(c, 0, 0, r); outline(c, 3.2);
    c.fillStyle = 'rgba(255,255,255,.65)'; ell(c, -r * 0.42, -r * 0.48, r * 0.24, r * 0.13, -0.7); c.fill();
    c.restore();
  }

  // ================= TROPHY =================
  function trophy(c, x, y, s, won) {
    c.save(); c.translate(x, y); c.scale(s, s);
    function cup() { c.beginPath(); c.moveTo(-15, -18); c.lineTo(15, -18); c.quadraticCurveTo(15, 2, 0, 4); c.quadraticCurveTo(-15, 2, -15, -18); c.closePath(); }
    function handles() { c.beginPath(); c.arc(-15, -10, 6.5, Math.PI * 0.5, Math.PI * 1.5); c.moveTo(15, -16.5); c.arc(15, -10, 6.5, -Math.PI * 0.5, Math.PI * 0.5); }
    if (won) {
      var g = c.createLinearGradient(-15, -18, 15, 8); g.addColorStop(0, '#fff3a6'); g.addColorStop(0.45, '#ffcf3a'); g.addColorStop(1, '#e79a12');
      handles(); c.strokeStyle = INK; c.lineWidth = 6.5; c.stroke(); c.strokeStyle = '#ffcf3a'; c.lineWidth = 3; c.stroke();
      rr(c, -4, 2, 8, 9, 2); c.fillStyle = '#e8a91c'; c.fill(); outline(c, 3);
      rr(c, -11, 10, 22, 7, 2.5); c.fillStyle = g; c.fill(); outline(c, 3);
      cup(); c.fillStyle = g; c.fill(); outline(c, 3.2);
      c.fillStyle = 'rgba(255,255,255,.8)'; rr(c, -10, -15, 4, 12, 2); c.fill();
      star5(c, 2, -9, 5, 0.45); c.fillStyle = '#fff6c4'; c.fill();
    } else {
      handles(); c.strokeStyle = 'rgba(31,27,58,.5)'; c.lineWidth = 4; c.stroke();
      c.fillStyle = 'rgba(31,27,58,.32)';
      rr(c, -4, 2, 8, 9, 2); c.fill(); rr(c, -11, 10, 22, 7, 2.5); c.fill();
      cup(); c.fill(); c.strokeStyle = 'rgba(31,27,58,.55)'; c.lineWidth = 2.5; c.stroke();
    }
    c.restore();
  }

  // ================= AIM =================
  function aim(c, x, y, ang, pow, charging, color, dots, isBot) {
    var a = ang * Math.PI / 180, dx = Math.cos(a), dy = -Math.sin(a), A0 = isBot ? 0.45 : 1;
    c.save(); c.globalAlpha = A0; c.lineCap = 'round'; c.lineJoin = 'round';
    if (!charging) {
      var r0 = 30, r1 = 84;
      c.setLineDash([2, 11]); c.strokeStyle = INK; c.lineWidth = 8.5; c.beginPath(); c.moveTo(x + dx * r0, y + dy * r0); c.lineTo(x + dx * r1, y + dy * r1); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 4.5; c.stroke(); c.setLineDash([]);
      c.save(); c.translate(x + dx * (r1 + 8), y + dy * (r1 + 8)); c.rotate(Math.atan2(dy, dx));
      c.beginPath(); c.moveTo(11, 0); c.lineTo(-7, -10); c.lineTo(-3, 0); c.lineTo(-7, 10); c.closePath();
      c.fillStyle = color; c.fill(); outline(c, 3); c.restore();
    } else {
      if (dots) for (var i = 0; i < dots.length; i += 2) {
        var k = i / dots.length; c.globalAlpha = A0 * (1 - k * 0.85);
        circ(c, dots[i], dots[i + 1], 6 - k * 2.5); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke();
      }
      c.globalAlpha = A0;
      var R = 33, st = -Math.PI / 2;
      c.beginPath(); c.arc(x, y, R, 0, TAU); c.strokeStyle = 'rgba(31,27,58,.55)'; c.lineWidth = 9; c.stroke();
      var pc = pow < 0.5 ? mix('#5fe0b6', '#ffcf3a', pow * 2) : mix('#ffcf3a', '#ff4d5a', (pow - 0.5) * 2);
      c.beginPath(); c.arc(x, y, R, st, st + TAU * Math.max(0.02, pow)); c.strokeStyle = pc; c.lineWidth = 5.5; c.stroke();
      c.beginPath(); c.moveTo(x + dx * (R + 6), y + dy * (R + 6)); c.lineTo(x + dx * (R + 18), y + dy * (R + 18)); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = color; c.lineWidth = 3.5; c.stroke();
    }
    c.restore();
  }

  // ================= TITLE CARD PICTURES (400×230) =================
  function modeArt(c, mode, w, h) {
    c.save();
    var T = mode === 'duo' ? 'court' : mode === 'bot' ? 'night' : 'lime', TH = THEMES[T];
    rr(c, 6, 6, w - 12, h - 12, 24); c.save(); c.clip();
    var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, TH.top); g.addColorStop(1, TH.bot); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = TH.grid; c.lineWidth = 2; c.beginPath(); for (var x = 6; x < w; x += 32) { c.moveTo(x, 0); c.lineTo(x, h); } for (var y = 6; y < h; y += 32) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
    var r = seeded(mode.length * 11 + 3);
    if (mode === 'bot') { for (var i = 0; i < 34; i++) { c.fillStyle = 'rgba(255,255,255,.65)'; circ(c, r() * w, r() * h * 0.7, r() * 1.6 + 0.4); c.fill(); } }
    if (mode === 'duo') { cloud(c, 40, 50, 0.6, 'rgba(255,255,255,.35)'); cloud(c, 300, 40, 0.5, 'rgba(255,255,255,.35)'); }
    if (mode === 'solo') { for (var q = 0; q < 14; q++) { c.fillStyle = ['rgba(255,255,255,.7)', 'rgba(255,220,80,.8)'][q % 2]; circ(c, r() * w, h - 14 + r() * 10, 3); c.fill(); } }
    var hx = { x: w / 2, y: 74, side: 0, noMark: true }, net = { sw: 0, bulge: mode === 'solo' ? 0.6 : 0.15 };
    hoopBack(c, hx, net, 0);
    if (mode === 'solo') {
      [[118, 150], [140, 104], [166, 72], [190, 54]].forEach(function (p, i) { c.globalAlpha = 0.45 + i * 0.15; circ(c, p[0], p[1], 5); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); });
      c.globalAlpha = 1;
      ball(c, { x: w / 2 + 2, y: 82, r: 19, rot: 0.6 }, 0, 1, 'peach');
    }
    hoopFront(c, hx, net, 0);
    function put(id, px, py, s, st) { c.save(); c.translate(px, py); c.scale(s, s); blob(c, id, 0, 0, st); c.restore(); }
    if (mode === 'duo') {
      put('mochi', 82, h - 16, 1.15, { mood: 'happy', t: 0.15, look: [0.6, -0.4], facing: 1, p: 0 });
      put('berry', w - 80, h - 16, 1.15, { mood: 'idle', t: 1, look: [-0.6, -0.5], facing: -1, p: 1, holding: true });
      ball(c, { x: w - 80 - 6 * 1.15, y: h - 16 - 74 * 1.15 + 2, r: 20 * 1.15, rot: 0.4 }, 1, 1, 'berry');
    } else if (mode === 'bot') {
      put('mint', 82, h - 16, 1.15, { mood: 'idle', t: 2, hold: true, pow: 0.75, holding: true, sq: 0.4, look: [0.6, -0.5], facing: 1, p: 0 });
      ball(c, { x: 82 + 6 * 1.15, y: h - 16 + (-74 - 7.5 + 0.4 * 14) * 1.15, r: 20 * 1.15, rot: 0.4 }, 0, 1, 'mint');
      put('sky', w - 82, h - 16, 1.15, { mood: 'bot', t: 0.3, look: [-0.6, -0.4], facing: -1, p: 1 });
      c.font = '400 40px "BHDisplay","Rubik",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = INK; c.strokeText('VS', w / 2, h - 46); c.fillStyle = '#ffcf3a'; c.fillText('VS', w / 2, h - 46);
    } else {
      put('peach', 92, h - 16, 1.2, { mood: 'throw', t: 0.5, look: [0.7, -0.6], facing: 1, p: 0, hop: 8 });
      [0, 1, 2].forEach(function (i) { star5(c, w - 118 + i * 38, h - 44 - (i === 1 ? 12 : 0), 15, 0.48); c.fillStyle = '#ffcf3a'; c.fill(); outline(c, 3); });
    }
    c.restore();
    rr(c, 6, 6, w - 12, h - 12, 24); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    c.restore();
  }

  root.BHA = { CHARS: CHARS, THEMES: THEMES, INK: INK, char: char, bg: bg, part: part, hoopBack: hoopBack, hoopFront: hoopFront, ball: ball, blob: blob, portrait: portrait, trophy: trophy, aim: aim, modeArt: modeArt };
})(window);
