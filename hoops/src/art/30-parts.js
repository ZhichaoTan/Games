/* Boing Hoops art, part 4: everything on the court that a ball can hit. part(c, p, t, theme) draws one physics part p at world time t.
   Plain walls take the court's own look (grass on the park, snow on the mountain, neon at night, rivets on the moon);
   the special materials look the same everywhere, so a player always knows what a jelly wall or a trampoline does. */
(function (A) {
  'use strict';
  var TAU = A.TAU, INK = A.INK, ell = A.ell, circ = A.circ, rr = A.rr, rgba = A.rgba, mix = A.mix, mixHex = A.mixHex, seeded = A.seeded;
  var tieAt = {}; // where each named box was last drawn (balloon strings reach for it)
  var MAT = { // light, mid, dark
    jelly: ['#ffd0e4', '#ff72a8', '#d13b78'], pad: ['#ffa8ae', '#ff4d5a', '#c22a37'], ice: ['#f4fdff', '#a8e2f6', '#5ab0d8'],
    honey: ['#fff0a6', '#ffc93a', '#e08a10'], glass: ['#f2fdff', '#bfeefa', '#7fcbe4'], crate: ['#f5c58a', '#d9914a', '#a3602a'],
    belt: ['#a7a9c4', '#5d5f7c', '#34364e'], gate: ['#c4bcff', '#8a7cff', '#5a48e0'], bumper: ['#ffc2e2', '#ff4f9a', '#c41f6c']
  };
  var OL = '#2a1f45';
  function out(c, col, lw) { c.lineWidth = lw || 3.2; c.strokeStyle = col || OL; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  function T_(theme) { return A.THEMES[theme] || A.THEMES.court; }

  function part(c, p, t, theme) {
    if (!p.alive) return;
    var d = p.d || {}, T = T_(theme);
    if (p.t === 'zone') return zone(c, p, t, T);
    if (p.t === 'portal') return portal(c, p, t);
    if (p.t === 'pool') return poolDraw(c, p, t, theme, T);
    c.save();
    // a blinking part: solid, or a faint ghost the ball flies through; it flickers just before it changes
    var bk = d.blink, bl = null;
    if (bk && p.blinkU != null) {
      var on = bk.on == null ? 0.5 : bk.on, span = p.solid ? on : 1 - on, left = (p.solid ? on - p.blinkU : 1 - p.blinkU) * bk.T;
      bl = { ghost: !p.solid, k: Math.max(0, Math.min(1, left / (span * bk.T))) };
      var fl = left < 0.45 && Math.floor(t * 12) % 2 === 0;
      c.globalAlpha = bl.ghost ? (fl ? 0.55 : 0.2) : (fl ? 0.6 : 1);
    }
    if (p.t === 'box' || p.t === 'button') {
      if (d.id) tieAt[d.id] = { x: p.x, y: p.y, hh: p.hh, hw: p.hw, fall: !!p.fall };
      var piv = (p.rot || p.swing) && p.mo ? [p.mo.px + p.mo.ox, p.mo.py + p.mo.oy] : null;
      if (piv) rod(c, piv[0], piv[1], p.x, p.y, T);
      c.save(); c.translate(p.x, p.y); c.rotate(p.a);
      if (p.t === 'button') buttonDraw(c, p, t, T); else if (bk && !d.mat) blinkBoxDraw(c, p, t, T); else boxDraw(c, p, t, d, T);
      c.restore();
      if (piv) hubDot(c, piv[0], piv[1], T);
    } else if (p.t === 'bar') barDraw(c, p, t, T);
    else if (p.t === 'bumper') bumperDraw(c, p, t, T);
    else if (p.t === 'bomb') bombDraw(c, p, t, T);
    else if (p.t === 'balloon') balloonDraw(c, p, t, d, T);
    else if (p.t === 'magnet') magnetDraw(c, p, t, d, T);
    else if (p.t === 'cannon') cannonDraw(c, p, t, T);
    else if (p.mat === 'spike') urchinDraw(c, p, t, T);
    else pegDraw(c, p, t, T);
    if (bl) { c.globalAlpha = 1; blinkMark(c, p, bl, t); }
    c.restore();
  }
  // a little boat under a deck (only a picture: the deck is the part); the bow points to the middle of the court
  function boatHull(c, p, hw, hh, T) {
    var dir = p.x < 640 ? 1 : -1, top = hh - 4, deep = 46;
    c.save(); c.scale(dir, 1);
    function hull() {
      c.beginPath(); c.moveTo(-hw - 6, top - 10); c.lineTo(hw + 30, top - 18);
      c.quadraticCurveTo(hw + 8, top + deep, hw - 34, top + deep); c.lineTo(-hw + 20, top + deep);
      c.quadraticCurveTo(-hw - 2, top + deep - 4, -hw - 6, top - 10); c.closePath();
    }
    hull(); var g = c.createLinearGradient(0, top - 18, 0, top + deep); g.addColorStop(0, '#ff8a7a'); g.addColorStop(0.5, '#f0566a'); g.addColorStop(1, '#b8324f'); c.fillStyle = g; c.fill();
    c.save(); hull(); c.clip(); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(-hw - 40, top + 8, hw * 2 + 90, 7);
    c.fillStyle = 'rgba(60,10,40,.22)'; c.fillRect(-hw - 40, top + deep - 12, hw * 2 + 90, 14); c.restore();
    hull(); out(c, OL, 3.2);
    for (var k = -1; k <= 1; k++) { circ(c, k * hw * 0.5 + 6, top + 28, 5.5); c.fillStyle = '#c8f0ff'; c.fill(); out(c, OL, 2.2); }
    c.restore();
  }
  // a blinking block looks like a bar of light, so it is never taken for a plain wall
  function blinkBoxDraw(c, p, t, T) {
    var hw = p.hw, hh = p.hh, r = Math.min(p.rc || 8, hw, hh);
    c.save(); c.shadowColor = T.dark ? 'rgba(110,240,255,.85)' : 'rgba(60,170,255,.5)'; c.shadowBlur = T.dark ? 18 : 10;
    rr(c, -hw, -hh, hw * 2, hh * 2, r); c.fillStyle = '#7fe8ff'; c.fill(); c.restore();
    rr(c, -hw, -hh, hw * 2, hh * 2, r); var g = c.createLinearGradient(-hw, -hh, hw, hh); g.addColorStop(0, '#d9fdff'); g.addColorStop(0.5, '#6fdcff'); g.addColorStop(1, '#4a8dff'); c.fillStyle = g; c.fill();
    c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, r); c.clip(); c.rotate(0.8); c.fillStyle = 'rgba(255,255,255,.42)';
    var L2 = Math.max(hw, hh) * 2 + 24, off = (t * 26) % 22; for (var k = -L2; k < L2; k += 22) c.fillRect(k + off, -L2, 8, L2 * 2); c.restore();
    rr(c, -hw, -hh, hw * 2, hh * 2, r); out(c, OL, 3);
  }
  // the dashed outline of a blinking part that is off, and a little clock: how long until it changes
  function blinkMark(c, p, bl, t) {
    c.save(); c.setLineDash([9, 7]); c.lineDashOffset = -t * 24; c.lineCap = 'round';
    if (bl.ghost) {
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.4;
      if (p.t === 'box') { c.save(); c.translate(p.x, p.y); c.rotate(p.a); rr(c, -p.hw, -p.hh, p.hw * 2, p.hh * 2, Math.min(p.rc, p.hw, p.hh)); c.stroke(); c.restore(); }
      else if (p.t === 'bar') { c.beginPath(); c.moveTo(p.ax, p.ay); c.lineTo(p.bx, p.by); c.lineWidth = p.rc * 2; c.strokeStyle = 'rgba(255,255,255,.22)'; c.stroke(); }
      else { circ(c, p.x, p.y, p.rc); c.stroke(); }
    }
    c.restore();
    var cx = p.t === 'bar' ? (p.ax + p.bx) / 2 : p.x, cy = p.t === 'bar' ? (p.ay + p.by) / 2 : p.y;
    var R = p.t === 'box' ? Math.max(5, Math.min(9, p.hw - 3, p.hh - 3)) : Math.max(5, Math.min(9, p.rc - 2));
    circ(c, cx, cy, R + 1.5); c.fillStyle = 'rgba(20,12,46,.7)'; c.fill();
    c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * bl.k); c.closePath();
    c.fillStyle = bl.ghost ? '#8ff6ff' : '#ffffff'; c.fill();
  }
  function shadowCol(T) { return T.dark ? 'rgba(0,0,0,.32)' : rgba(T.ol, 0.18); }
  function rod(c, x, y, tx, ty, T) {
    if (Math.hypot(tx - x, ty - y) < 14) return;
    c.lineCap = 'round';
    c.strokeStyle = shadowCol(T); c.lineWidth = 8; c.beginPath(); c.moveTo(x + 3, y + 5); c.lineTo(tx + 3, ty + 5); c.stroke();
    c.strokeStyle = T.ol; c.lineWidth = 8; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = '#c9c6e2'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.stroke();
  }
  function hubDot(c, x, y, T) {
    circ(c, x, y, 9); var g = c.createRadialGradient(x - 3, y - 3, 1, x, y, 9); g.addColorStop(0, '#fff2a8'); g.addColorStop(1, '#f2b21c'); c.fillStyle = g; c.fill(); out(c, T.ol, 3);
    circ(c, x, y, 2.6); c.fillStyle = T.ol; c.fill();
  }

  // ---- a plain wall in the court's own look ----
  function wallBox(c, hw, hh, rc, T, t, seed) {
    var dark = T.dark;
    rr(c, -hw, -hh, hw * 2, hh * 2, rc);
    var g = c.createLinearGradient(0, -hh, 0, hh); g.addColorStop(0, T.wall[0]); g.addColorStop(1, T.wall[1]); c.fillStyle = g; c.fill();
    c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.clip();
    // a bevel: a lit top edge and a shaded bottom edge
    var bev = Math.min(7, hh * 0.45, hw * 0.45);
    c.fillStyle = 'rgba(255,255,255,' + (dark ? 0.18 : 0.75) + ')'; c.fillRect(-hw, -hh, hw * 2, bev * 0.6);
    c.fillStyle = rgba(T.ol, dark ? 0.35 : 0.14); c.fillRect(-hw, hh - bev, hw * 2, bev);
    if (T.rivet && hw > 12 && hh > 10) { // moon base panels
      c.strokeStyle = rgba(T.ol, 0.25); c.lineWidth = 1.6;
      for (var px = -hw + 60; px < hw - 20; px += 60) { c.beginPath(); c.moveTo(px, -hh); c.lineTo(px, hh); c.stroke(); }
      if (hh > 40) for (var py = -hh + 60; py < hh - 20; py += 60) { c.beginPath(); c.moveTo(-hw, py); c.lineTo(hw, py); c.stroke(); }
      c.fillStyle = rgba(T.ol, 0.45);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { circ(c, q[0] * (hw - 6), q[1] * (hh - 6), 1.9); c.fill(); });
      if (hw > hh * 2.4 && hh > 8) { // a hazard strip
        c.save(); c.beginPath(); c.rect(-hw, hh - Math.min(8, hh * 0.5), hw * 2, Math.min(8, hh * 0.5)); c.clip();
        c.fillStyle = '#ffcf3a'; c.fillRect(-hw, hh - 8, hw * 2, 8); c.fillStyle = '#2a2650';
        for (var hx = -hw - 10; hx < hw; hx += 16) { c.beginPath(); c.moveTo(hx, hh); c.lineTo(hx + 8, hh - 8); c.lineTo(hx + 14, hh - 8); c.lineTo(hx + 6, hh); c.closePath(); c.fill(); }
        c.restore();
      }
    }
    if (T === A.THEMES.beach && (hw > 14 || hh > 14)) { // driftwood planks
      c.strokeStyle = 'rgba(140,100,50,.22)'; c.lineWidth = 2;
      if (hw >= hh) for (var ly = -hh + 10; ly < hh - 4; ly += 10) { c.beginPath(); c.moveTo(-hw, ly); c.lineTo(hw, ly); c.stroke(); }
      else for (var lx = -hw + 10; lx < hw - 4; lx += 10) { c.beginPath(); c.moveTo(lx, -hh); c.lineTo(lx, hh); c.stroke(); }
      var r = seeded(seed || 3); c.fillStyle = 'rgba(140,100,50,.25)';
      for (var k = 0; k < Math.min(8, (hw * hh) / 300); k++) { ell(c, (r() - 0.5) * hw * 1.6, (r() - 0.5) * hh * 1.6, 3, 1.4); c.fill(); }
    }
    if (T === A.THEMES.court && hw > 30 && hh >= 8) { // a court line
      c.fillStyle = rgba(T.accent, 0.85); c.fillRect(-hw, -hh + bev * 0.6 + 1, hw * 2, 2.5);
    }
    c.restore();
    rr(c, -hw, -hh, hw * 2, hh * 2, rc); out(c, T.ol, 3.2);
    // what sits on top
    if (hw >= hh * 1.4 && hw > 16) {
      if (T === A.THEMES.lime) grassTop(c, hw, hh, seed);
      else if (T.cap) snowTop(c, hw, hh, seed);
      else if (T === A.THEMES.peach) petalsTop(c, hw, hh, seed);
    }
    if (T.glow) { // neon edge
      c.save(); c.globalCompositeOperation = 'lighter';
      rr(c, -hw + 2, -hh + 2, hw * 2 - 4, hh * 2 - 4, Math.max(0, rc - 2));
      var fl = 0.75 + 0.25 * Math.sin(t * 3 + (seed || 0));
      c.strokeStyle = rgba(T.glow, 0.25 * fl); c.lineWidth = 7; c.stroke(); c.strokeStyle = rgba(T.glow, 0.9 * fl); c.lineWidth = 1.8; c.stroke();
      c.restore();
    }
  }
  function grassTop(c, hw, hh, seed) {
    var r = seeded(seed || 7);
    c.beginPath(); c.moveTo(-hw - 1, -hh + 6);
    for (var x = -hw; x <= hw; x += 8) c.lineTo(x, -hh - 3 - r() * 5);
    c.lineTo(hw + 1, -hh + 6); c.quadraticCurveTo(0, -hh + 10, -hw - 1, -hh + 6); c.closePath();
    var g = c.createLinearGradient(0, -hh - 8, 0, -hh + 8); g.addColorStop(0, '#9be36a'); g.addColorStop(1, '#4fae3e'); c.fillStyle = g; c.fill();
    out(c, '#2f5a1c', 2.2);
    for (var k = 0; k < Math.floor(hw / 26); k++) { var fx = -hw + 14 + r() * (hw * 2 - 28); c.fillStyle = ['#ffffff', '#ffe066', '#ff9fb4'][k % 3]; circ(c, fx, -hh - 4, 2.6); c.fill(); c.fillStyle = '#ffb340'; circ(c, fx, -hh - 4, 1); c.fill(); }
  }
  function snowTop(c, hw, hh, seed) {
    var r = seeded(seed || 5);
    c.beginPath(); c.moveTo(-hw - 2, -hh + 2);
    c.quadraticCurveTo(-hw - 2, -hh - 9, -hw + 12, -hh - 9);
    c.lineTo(hw - 12, -hh - 9); c.quadraticCurveTo(hw + 2, -hh - 9, hw + 2, -hh + 2);
    for (var x = hw - 4; x > -hw + 4; x -= 14) { var dl = 3 + r() * 9; c.quadraticCurveTo(x - 3, -hh + 2 + dl, x - 7, -hh + 3); }
    c.closePath(); c.fillStyle = '#ffffff'; c.fill(); out(c, '#5a86b0', 2.2);
    c.fillStyle = 'rgba(180,215,245,.6)'; rr(c, -hw + 6, -hh - 3, hw * 2 - 12, 3, 1.5); c.fill();
  }
  function petalsTop(c, hw, hh, seed) {
    var r = seeded(seed || 9);
    for (var k = 0; k < Math.floor(hw / 18); k++) { var x = -hw + 8 + r() * (hw * 2 - 16); c.save(); c.translate(x, -hh - 1); c.rotate(r() * 3); c.fillStyle = k % 2 ? '#ffc7d6' : '#ff9fb9'; ell(c, 0, 0, 4, 2.4); c.fill(); c.restore(); }
  }

  function boxDraw(c, p, t, d, T) {
    var hw = p.hw, hh = p.hh, rc = Math.min(p.rc, hw, hh), m = p.mat, i;
    var fl = Math.max(0, p.flash || 0) / 0.25;
    if ((m === 'jelly' || m === 'pad') && fl > 0) { var wb = Math.sin(t * 60) * fl * 0.1; c.scale(1 + wb * 0.5, 1 - wb); }
    if (d.look === 'boat') boatHull(c, p, hw, hh, T);
    // soft drop shadow
    c.fillStyle = shadowCol(T); rr(c, -hw + 3, -hh + 6, hw * 2, hh * 2, rc); c.fill();
    if (m === 'wall' || !m) { wallBox(c, hw, hh, rc, T, t, Math.round(p.x * 7 + p.y * 3)); return; }
    if (m === 'spike') { spikeBox(c, hw, hh, rc, T); return; }
    var M = MAT[m] || MAT.glass;
    if (m === 'jelly') {
      var jr = Math.max(rc, Math.min(hh, hw, 14));
      rr(c, -hw, -hh, hw * 2, hh * 2, jr); var gj = c.createLinearGradient(0, -hh, 0, hh); gj.addColorStop(0, M[0]); gj.addColorStop(0.5, M[1]); gj.addColorStop(1, M[2]); c.fillStyle = gj; c.fill();
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, jr); c.clip();
      c.fillStyle = 'rgba(255,255,255,.55)';
      if (hw >= hh) { rr(c, -hw + 8, -hh + 4, Math.max(4, hw * 2 - 16), Math.min(6, hh * 0.45), 3); c.fill(); }
      else { rr(c, -hw + 4, -hh + 8, Math.min(6, hw * 0.45), Math.max(4, hh * 2 - 16), 3); c.fill(); }
      var r = seeded(p.i * 7 + 1); c.fillStyle = 'rgba(255,255,255,.4)';
      for (i = 0; i < Math.min(10, (hw * hh) / 120); i++) { circ(c, (r() - 0.5) * hw * 1.7, (r() - 0.5) * hh * 1.5 + Math.sin(t * 2 + i) * 1.5, 1.5 + r() * 3); c.fill(); }
      c.restore();
      rr(c, -hw, -hh, hw * 2, hh * 2, jr); out(c, '#7a1d48', 3.2);
    } else if (m === 'pad') {
      var top = -hh, th = Math.min(13, hh * 1.2), bow = fl * 7;
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); var gb = c.createLinearGradient(0, -hh, 0, hh); gb.addColorStop(0, '#4b4478'); gb.addColorStop(1, '#2b2650'); c.fillStyle = gb; c.fill(); out(c, OL, 3.2);
      // springs under the mat
      if (hh > 12) { c.strokeStyle = '#ffd23f'; c.lineWidth = 2.6; for (var k = -hw + 14; k < hw - 8; k += 24) { c.beginPath(); for (var z = 0; z < 6; z++) c.lineTo(k + (z % 2 ? 5 : -5), top + th + 3 + z * ((hh * 2 - th - 6) / 5)); c.stroke(); } }
      c.beginPath(); c.moveTo(-hw + 3, top + 1); c.quadraticCurveTo(0, top + 1 + bow * 2, hw - 3, top + 1); c.lineTo(hw - 3, top + th); c.quadraticCurveTo(0, top + th + bow * 2, -hw + 3, top + th); c.closePath();
      var gp = c.createLinearGradient(0, top, 0, top + th); gp.addColorStop(0, M[0]); gp.addColorStop(0.5, M[1]); gp.addColorStop(1, M[2]); c.fillStyle = gp; c.fill();
      c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.85)'; for (var sx = -hw; sx < hw; sx += 22) { c.beginPath(); c.moveTo(sx, top - 2); c.lineTo(sx + 9, top - 2); c.lineTo(sx + 3, top + th + bow * 2 + 2); c.lineTo(sx - 6, top + th + bow * 2 + 2); c.closePath(); c.fill(); } c.restore();
      c.beginPath(); c.moveTo(-hw + 3, top + 1); c.quadraticCurveTo(0, top + 1 + bow * 2, hw - 3, top + 1); c.lineTo(hw - 3, top + th); c.quadraticCurveTo(0, top + th + bow * 2, -hw + 3, top + th); c.closePath(); out(c, OL, 2.8);
      if (fl > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,120,140,' + (fl * 0.35).toFixed(2) + ')'; ell(c, 0, top - 4, hw, 12); c.fill(); c.restore(); }
    } else if (m === 'ice') {
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); var gi = c.createLinearGradient(-hw, -hh, hw, hh); gi.addColorStop(0, M[0]); gi.addColorStop(0.6, M[1]); gi.addColorStop(1, M[2]); c.fillStyle = gi; c.fill();
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.clip(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4;
      for (var ix = -hw - 60; ix < hw; ix += 46) { c.beginPath(); c.moveTo(ix, hh); c.lineTo(ix + hh * 1.4, -hh); c.stroke(); }
      var sh = ((t * 0.25) % 1.6) * (hw * 2 + 120) - hw - 60; c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(sh, hh); c.lineTo(sh + 14, hh); c.lineTo(sh + 14 + hh * 1.4, -hh); c.lineTo(sh + hh * 1.4, -hh); c.closePath(); c.fill();
      c.restore();
      if (hw > hh) { c.fillStyle = '#e9faff'; for (var ic = -hw + 12; ic < hw - 8; ic += 30) { c.beginPath(); c.moveTo(ic - 5, hh - 1); c.lineTo(ic + 5, hh - 1); c.lineTo(ic, hh + 8 + (Math.abs(ic * 3) % 5)); c.closePath(); c.fill(); out(c, '#2d6d94', 1.8); } }
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); out(c, '#2d6d94', 3.2);
    } else if (m === 'honey') {
      var gh = c.createLinearGradient(0, -hh, 0, hh); gh.addColorStop(0, M[0]); gh.addColorStop(0.45, M[1]); gh.addColorStop(1, M[2]);
      if (hw > hh) for (var dx = -hw + 16; dx < hw - 8; dx += 34) { var dl = 8 + (Math.abs(dx * 7) % 9) + Math.sin(t * 1.5 + dx) * 3; c.beginPath(); c.moveTo(dx - 6, hh - 2); c.quadraticCurveTo(dx - 5, hh + dl, dx, hh + dl + 2); c.quadraticCurveTo(dx + 5, hh + dl, dx + 6, hh - 2); c.closePath(); c.fillStyle = M[1]; c.fill(); out(c, '#8a4a06', 2.2); c.fillStyle = 'rgba(255,255,255,.6)'; circ(c, dx - 1.5, hh + dl - 2, 1.4); c.fill(); }
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.fillStyle = gh; c.fill(); out(c, '#8a4a06', 3.2);
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.clip(); // honeycomb
      c.strokeStyle = 'rgba(160,90,10,.22)'; c.lineWidth = 1.6;
      for (var hy = -hh; hy < hh + 12; hy += 12) for (var hx2 = -hw + ((hy / 12) % 2 ? 7 : 0); hx2 < hw + 14; hx2 += 14) { c.beginPath(); for (var a = 0; a < 6; a++) c.lineTo(hx2 + Math.cos(a * Math.PI / 3) * 6, hy + Math.sin(a * Math.PI / 3) * 6); c.closePath(); c.stroke(); }
      c.restore();
      c.fillStyle = 'rgba(255,255,255,.65)'; rr(c, -hw + 8, -hh + 4, Math.max(4, Math.min(hw * 2 - 30, 80)), 4, 2); c.fill();
    } else if (m === 'belt') {
      var rad = Math.min(hh, hw), R = Math.min(hh, 16);
      rr(c, -hw, -hh, hw * 2, hh * 2, rad); c.fillStyle = M[2]; c.fill();
      c.save(); rr(c, -hw + 3, -hh + 3, hw * 2 - 6, hh * 2 - 6, rad - 3); c.clip();
      c.fillStyle = M[1]; c.fillRect(-hw, -hh, hw * 2, hh * 2);
      var spd = d.speed || 300, off = ((t * spd * 0.25) % 26 + 26) % 26, dir = spd >= 0 ? 1 : -1;
      c.fillStyle = '#ffcf3a';
      for (var cx2 = -hw - 26 + off; cx2 < hw + 26; cx2 += 26) { c.beginPath(); c.moveTo(cx2 - dir * 5, -hh); c.lineTo(cx2 + dir * 5, 0); c.lineTo(cx2 - dir * 5, hh); c.lineTo(cx2 - dir * 11, hh); c.lineTo(cx2 - dir * 1, 0); c.lineTo(cx2 - dir * 11, -hh); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-hw, -hh, hw * 2, hh * 0.5);
      c.restore();
      rr(c, -hw, -hh, hw * 2, hh * 2, rad); out(c, OL, 3.2);
      [-hw + R, hw - R].forEach(function (rx) { circ(c, rx, 0, R * 0.55); c.fillStyle = '#d6d3ea'; c.fill(); out(c, OL, 2.4); c.save(); c.translate(rx, 0); c.rotate(t * spd / 30); c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.moveTo(-R * 0.4, 0); c.lineTo(R * 0.4, 0); c.moveTo(0, -R * 0.4); c.lineTo(0, R * 0.4); c.stroke(); c.restore(); });
    } else if (m === 'glass') {
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); var gg = c.createLinearGradient(-hw, -hh, hw, hh); gg.addColorStop(0, 'rgba(230,252,255,.6)'); gg.addColorStop(1, 'rgba(150,215,240,.45)'); c.fillStyle = gg; c.fill();
      c.lineWidth = 3; c.strokeStyle = 'rgba(30,60,90,.8)'; c.stroke();
      if (hw > 6 && hh > 6) { rr(c, -hw + 4, -hh + 4, hw * 2 - 8, hh * 2 - 8, Math.max(0, rc - 3)); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6; c.stroke(); }
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.clip(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 5;
      var gl = Math.max(hh, 10);
      for (var gx = -hw * 0.6; gx < hw; gx += 120) { c.beginPath(); c.moveTo(gx, hh); c.lineTo(gx + gl * 1.6, -hh); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.moveTo(gx + 12, hh); c.lineTo(gx + 12 + gl * 1.6, -hh); c.stroke(); c.lineWidth = 5; }
      if (p.hp < (d.hp || 1)) { c.strokeStyle = 'rgba(20,40,70,.8)'; c.lineWidth = 1.8; c.beginPath(); [[0.5, -1], [-0.3, -0.8], [0.35, 1], [-0.45, 0.6], [0.85, 0.2], [-0.9, -0.1]].forEach(function (q) { c.moveTo(0, 0); c.lineTo(q[0] * hw * 0.5, q[1] * hh * 0.5); c.lineTo(q[0] * hw, q[1] * hh); }); c.stroke(); c.fillStyle = 'rgba(255,255,255,.9)'; circ(c, 0, 0, 3); c.fill(); }
      c.restore();
    } else if (m === 'crate') {
      var cr = Math.min(rc, 5);
      rr(c, -hw, -hh, hw * 2, hh * 2, cr); var gc = c.createLinearGradient(0, -hh, 0, hh); gc.addColorStop(0, M[0]); gc.addColorStop(1, M[1]); c.fillStyle = gc; c.fill();
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, cr); c.clip();
      c.strokeStyle = 'rgba(110,60,20,.4)'; c.lineWidth = 2;
      if (hw > hh * 1.6) { for (var px = -hw + 28; px < hw; px += 28) { c.beginPath(); c.moveTo(px, -hh); c.lineTo(px, hh); c.stroke(); } }
      else if (hh > hw * 1.6) { for (var py2 = -hh + 28; py2 < hh; py2 += 28) { c.beginPath(); c.moveTo(-hw, py2); c.lineTo(hw, py2); c.stroke(); } }
      else { for (var py = -hh + 14; py < hh; py += 14) { c.beginPath(); c.moveTo(-hw, py); c.lineTo(hw, py); c.stroke(); } c.lineWidth = 6; c.strokeStyle = 'rgba(120,66,24,.45)'; c.beginPath(); c.moveTo(-hw, -hh); c.lineTo(hw, hh); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-hw, -hh, hw * 2, 3);
      c.restore();
      rr(c, -hw, -hh, hw * 2, hh * 2, cr); out(c, '#5a3414', 3.2);
      if (hw > 10 && hh > 8) { c.fillStyle = '#6b4a2b'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { circ(c, q[0] * (hw - 5), q[1] * (hh - 5), 1.8); c.fill(); }); }
    } else if (m === 'gate') {
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.fillStyle = M[1]; c.fill();
      c.save(); rr(c, -hw, -hh, hw * 2, hh * 2, rc); c.clip(); c.fillStyle = '#ffcf3a';
      var L2 = Math.max(hw, hh) * 2;
      c.rotate(0.7); for (var gs = -L2; gs < L2; gs += 24) c.fillRect(gs, -L2, 11, L2 * 2);
      c.restore();
      rr(c, -hw, -hh, hw * 2, hh * 2, rc); out(c, OL, 3.2);
      if (Math.min(hw, hh) > 8) { var ls = Math.min(hw, hh, 16) * 0.8; c.beginPath(); c.arc(0, -ls * 0.2, ls * 0.38, Math.PI, 0); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); rr(c, -ls * 0.6, -ls * 0.2, ls * 1.2, ls * 0.9, 3); c.fillStyle = '#fff'; c.fill(); out(c, OL, 2.4); }
    } else { wallBox(c, hw, hh, rc, T, t, p.i); }
  }
  function buttonDraw(c, p, t, T) {
    var hw = p.hw, hh = p.hh, pr = !!p.pressed;
    var dh = pr ? hh * 0.5 : Math.max(8, hh * 1.3) + Math.sin(t * 5) * 1.2;
    if (!pr) { c.save(); c.globalCompositeOperation = 'lighter'; var gl = c.createRadialGradient(0, -hh - dh * 0.5, 2, 0, -hh - dh * 0.5, hw * 1.4); gl.addColorStop(0, 'rgba(255,90,120,' + (0.25 + 0.15 * Math.sin(t * 5)).toFixed(2) + ')'); gl.addColorStop(1, 'rgba(255,90,120,0)'); c.fillStyle = gl; c.fillRect(-hw * 1.5, -hh - dh - hw, hw * 3, dh + hw * 2); c.restore(); }
    c.beginPath(); c.moveTo(-hw * 0.72, -hh + 1); c.quadraticCurveTo(-hw * 0.7, -hh - dh, 0, -hh - dh); c.quadraticCurveTo(hw * 0.7, -hh - dh, hw * 0.72, -hh + 1); c.closePath();
    var g = c.createLinearGradient(0, -hh - dh, 0, -hh); g.addColorStop(0, pr ? '#8ff0c0' : '#ff8a9e'); g.addColorStop(1, pr ? '#24b877' : '#e0284f'); c.fillStyle = g; c.fill(); out(c, OL, 3);
    c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, -hw * 0.28, -hh - dh * 0.6, hw * 0.16, dh * 0.18 + 1, -0.3); c.fill();
    rr(c, -hw, -hh, hw * 2, hh * 2, Math.min(p.rc, hh)); var gb = c.createLinearGradient(0, -hh, 0, hh); gb.addColorStop(0, '#6d679a'); gb.addColorStop(1, '#433d6e'); c.fillStyle = gb; c.fill(); out(c, OL, 3.2);
    c.fillStyle = 'rgba(255,255,255,.3)'; rr(c, -hw + 4, -hh + 3, hw * 2 - 8, 2.5, 1); c.fill();
  }
  function barDraw(c, p, t, T) {
    if (p.mat === 'spike') return spikeBar(c, p, T);
    if (p.mat === 'flip') return flipperDraw(c, p, t, T);
    var m = p.mat || 'wall', rc = p.rc, col = m === 'wall' ? [T.wall[0], mixHex(T.wall[1], T.ol, T.dark ? 0.05 : 0.12), T.wall[1]] : (MAT[m] || MAT.glass);
    var piv = (p.rot || p.swing) && p.mo ? [p.mo.px + p.mo.ox, p.mo.py + p.mo.oy] : null;
    if (piv) {
      var ex = p.bx - p.ax, ey = p.by - p.ay, l2 = ex * ex + ey * ey, u = l2 ? ((piv[0] - p.ax) * ex + (piv[1] - p.ay) * ey) / l2 : 0;
      u = Math.max(0, Math.min(1, u)); rod(c, piv[0], piv[1], p.ax + ex * u, p.ay + ey * u, T);
    }
    c.lineCap = 'round';
    c.strokeStyle = shadowCol(T); c.lineWidth = rc * 2 + 6; c.beginPath(); c.moveTo(p.ax + 3, p.ay + 6); c.lineTo(p.bx + 3, p.by + 6); c.stroke();
    c.strokeStyle = m === 'wall' ? T.ol : OL; c.lineWidth = rc * 2 + 6.4; c.beginPath(); c.moveTo(p.ax, p.ay); c.lineTo(p.bx, p.by); c.stroke();
    c.strokeStyle = col[1]; c.lineWidth = rc * 2; c.stroke();
    var dx = p.bx - p.ax, dy = p.by - p.ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
    c.strokeStyle = col[0]; c.lineWidth = rc * 0.9; c.beginPath(); c.moveTo(p.ax + nx * rc * 0.38, p.ay + ny * rc * 0.38); c.lineTo(p.bx + nx * rc * 0.38, p.by + ny * rc * 0.38); c.stroke();
    c.strokeStyle = rgba(T.ol, 0.18); c.lineWidth = rc * 0.6; c.beginPath(); c.moveTo(p.ax - nx * rc * 0.55, p.ay - ny * rc * 0.55); c.lineTo(p.bx - nx * rc * 0.55, p.by - ny * rc * 0.55); c.stroke();
    if (L > 40) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1.5, rc * 0.28); var a0 = Math.min(0.4, (rc + 6) / L), a1 = Math.min(0.55, a0 + 40 / L);
      c.beginPath(); c.moveTo(p.ax + dx * a0 + nx * rc * 0.55, p.ay + dy * a0 + ny * rc * 0.55); c.lineTo(p.ax + dx * a1 + nx * rc * 0.55, p.ay + dy * a1 + ny * rc * 0.55); c.stroke(); }
    if (T.glow && m === 'wall') { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(T.glow, 0.22); c.lineWidth = rc * 2 + 10; c.beginPath(); c.moveTo(p.ax, p.ay); c.lineTo(p.bx, p.by); c.stroke(); c.restore(); }
    if (piv) hubDot(c, piv[0], piv[1], T);
  }
  function pegDraw(c, p, t, T) {
    circ(c, p.x + 3, p.y + 5, p.rc); c.fillStyle = shadowCol(T); c.fill();
    var M = MAT[p.mat], wob = p.flash > 0 ? 1 + Math.sin(p.flash * 60) * 0.06 * (p.flash / 0.25) : 1;
    circ(c, p.x, p.y, p.rc * wob);
    var gg = c.createRadialGradient(p.x - p.rc * 0.3, p.y - p.rc * 0.35, p.rc * 0.1, p.x, p.y, p.rc);
    if (M && p.mat !== 'wall') { gg.addColorStop(0, M[0]); gg.addColorStop(1, M[2]); } else { gg.addColorStop(0, T.wall[0]); gg.addColorStop(1, T.wall[1]); }
    c.fillStyle = gg; c.fill(); out(c, T.ol, 3.2);
    c.fillStyle = 'rgba(255,255,255,.9)'; ell(c, p.x - p.rc * 0.35, p.y - p.rc * 0.4, p.rc * 0.25, p.rc * 0.14, -0.6); c.fill();
  }
  function bumperDraw(c, p, t, T) {
    var fl = Math.max(0, p.flash || 0) / 0.25, s = 1 + fl * 0.2, M = MAT.bumper;
    c.translate(p.x, p.y);
    c.save(); c.globalCompositeOperation = 'lighter'; var gw = c.createRadialGradient(0, 0, p.rc * 0.6, 0, 0, p.rc * 2); gw.addColorStop(0, 'rgba(255,80,160,' + (0.22 + fl * 0.4).toFixed(2) + ')'); gw.addColorStop(1, 'rgba(255,80,160,0)'); c.fillStyle = gw; circ(c, 0, 0, p.rc * 2); c.fill(); c.restore();
    circ(c, 3, 6, p.rc); c.fillStyle = shadowCol(T); c.fill();
    c.scale(s, s);
    circ(c, 0, 0, p.rc); var bgd = c.createRadialGradient(-p.rc * 0.3, -p.rc * 0.3, 2, 0, 0, p.rc); bgd.addColorStop(0, M[0]); bgd.addColorStop(0.6, M[1]); bgd.addColorStop(1, M[2]); c.fillStyle = bgd; c.fill(); out(c, OL, 3.4);
    circ(c, 0, 0, p.rc * 0.62); var gi = c.createRadialGradient(-3, -3, 1, 0, 0, p.rc * 0.62); gi.addColorStop(0, fl > 0 ? '#ffffff' : '#fff6b0'); gi.addColorStop(1, fl > 0 ? '#ffe14d' : '#ffc61a'); c.fillStyle = gi; c.fill(); out(c, OL, 2.8);
    c.save(); c.rotate(t * 1.5); A.star5(c, 0, 0, p.rc * 0.42, 0.5); c.fillStyle = fl > 0 ? '#ff4f9a' : '#ffffff'; c.fill(); c.restore();
    for (var k = 0; k < 8; k++) { var a = k * TAU / 8 + t * 0.6, on = (Math.floor(t * 6) + k) % 2 === 0 || fl > 0; c.fillStyle = on ? '#fff8c0' : 'rgba(255,255,255,.35)'; circ(c, Math.cos(a) * p.rc * 0.82, Math.sin(a) * p.rc * 0.82, 2.2); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, -p.rc * 0.45, -p.rc * 0.6, p.rc * 0.22, p.rc * 0.12, -0.6); c.fill();
  }
  function bombDraw(c, p, t, T) {
    c.translate(p.x, p.y); var R = p.rc, pul = 1 + Math.sin(t * 8 + p.i) * 0.03; c.scale(pul, pul);
    c.strokeStyle = OL; c.lineWidth = 4.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(R * 0.35, -R * 0.85); c.quadraticCurveTo(R * 0.75, -R * 1.35, R * 0.35, -R * 1.5); c.stroke();
    c.strokeStyle = '#e0c497'; c.lineWidth = 2.2; c.stroke();
    circ(c, 3, 6, R); c.fillStyle = shadowCol(T); c.fill();
    c.save(); c.translate(R * 0.38, -R * 0.9); c.rotate(0.5); rr(c, -R * 0.28, -R * 0.16, R * 0.56, R * 0.32, 3); c.fillStyle = '#6a6494'; c.fill(); out(c, OL, 2.6); c.restore();
    circ(c, 0, 0, R); var bg2 = c.createRadialGradient(-R * 0.35, -R * 0.4, 2, 0, 0, R * 1.1); bg2.addColorStop(0, '#7f78c0'); bg2.addColorStop(0.55, '#3f3878'); bg2.addColorStop(1, '#1c1838'); c.fillStyle = bg2; c.fill(); out(c, OL, 3.4);
    c.strokeStyle = 'rgba(160,220,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R - 3, Math.PI * 0.15, Math.PI * 0.65); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -R * 0.42, -R * 0.42, R * 0.25, R * 0.14, -0.7); c.fill();
    c.fillStyle = '#ffcf3a'; c.beginPath(); c.moveTo(0, -R * 0.42); c.lineTo(R * 0.42, R * 0.32); c.lineTo(-R * 0.42, R * 0.32); c.closePath(); c.fill(); c.lineWidth = 2.2; c.strokeStyle = OL; c.stroke();
    c.fillStyle = OL; rr(c, -1.6, -R * 0.2, 3.2, R * 0.3, 1.5); c.fill(); circ(c, 0, R * 0.2, 1.8); c.fill();
    var sp = 0.75 + 0.35 * Math.abs(Math.sin(t * 23 + p.i)), sx = R * 0.35, sy = -R * 1.5;
    c.save(); c.globalCompositeOperation = 'lighter'; var sg = c.createRadialGradient(sx, sy, 0, sx, sy, 14 * sp); sg.addColorStop(0, 'rgba(255,230,140,.9)'); sg.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = sg; circ(c, sx, sy, 14 * sp); c.fill(); c.restore();
    c.save(); c.translate(sx, sy); c.rotate(t * 9); c.fillStyle = '#fff6b0'; A.star5(c, 0, 0, 6.5 * sp, 0.35); c.fill(); c.restore();
  }
  function magnetDraw(c, p, t, d, T) {
    var R = p.rc, range = d.range || 260, str = d.strength == null ? 4200 : d.strength, push = str < 0;
    c.translate(p.x, p.y);
    var g = c.createRadialGradient(0, 0, R, 0, 0, range);
    g.addColorStop(0, push ? 'rgba(120,200,255,.2)' : 'rgba(255,90,120,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; circ(c, 0, 0, range); c.fill();
    c.lineWidth = 2.5;
    for (var i = 0; i < 3; i++) {
      var ph = ((t * 0.55 + i / 3) % 1), k = push ? ph : 1 - ph, rad = R + (range - R) * k;
      c.globalAlpha = Math.sin(ph * Math.PI) * 0.5;
      c.setLineDash([6, 10]); c.lineDashOffset = t * (push ? -20 : 20);
      c.strokeStyle = push ? '#e6f6ff' : '#ffffff'; circ(c, 0, 0, rad); c.stroke();
    }
    c.setLineDash([]); c.globalAlpha = 1;
    circ(c, 0, 0, range); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.stroke();
    circ(c, 3, 6, R); c.fillStyle = shadowCol(T); c.fill();
    circ(c, 0, 0, R); var cg = c.createRadialGradient(-R * 0.3, -R * 0.35, 2, 0, 0, R);
    if (push) { cg.addColorStop(0, '#e2f4ff'); cg.addColorStop(1, '#4aa0e8'); } else { cg.addColorStop(0, '#fff6f8'); cg.addColorStop(1, '#c6c0e2'); }
    c.fillStyle = cg; c.fill(); out(c, OL, 3.4);
    c.save(); c.rotate(push ? Math.PI : 0); c.rotate(Math.sin(t * 6) * 0.06);
    var u = R * 0.62;
    c.lineCap = 'butt'; c.beginPath(); c.arc(0, -u * 0.05, u * 0.62, Math.PI, 0, true); c.strokeStyle = OL; c.lineWidth = u * 0.62; c.stroke();
    c.beginPath(); c.arc(0, -u * 0.05, u * 0.62, Math.PI, Math.PI * 1.5 + 0.02, true); c.strokeStyle = '#ff4d5a'; c.lineWidth = u * 0.42; c.stroke();
    c.beginPath(); c.arc(0, -u * 0.05, u * 0.62, Math.PI * 1.5, 0, true); c.strokeStyle = '#4a7dff'; c.stroke();
    [-u * 0.62, u * 0.62].forEach(function (qx) { rr(c, qx - u * 0.31, -u * 0.25, u * 0.62, u * 0.3, 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = OL; c.stroke(); });
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, -R * 0.45, -R * 0.55, R * 0.2, R * 0.11, -0.6); c.fill();
  }
  // a balloon's colour: its own, or that of the player it belongs to
  function balloonCol(d) { return d.color || (d.of != null ? A.char((A.own || [])[d.of] || (d.of ? 'berry' : 'mochi')).c : '#ff9a2e'); }
  function balloonDraw(c, p, t, d, T) {
    var col = balloonCol(d), R = p.rc, bob = Math.sin(t * 2 + p.i) * 2;
    var x = p.x, y = p.y + bob;
    var tg = d.tie && tieAt[d.tie], ex = x, ey = y + R + 60;
    if (d.tx != null) { ex = d.tx; ey = d.ty; }
    else if (tg && !tg.fall) { ex = tg.x + Math.max(-tg.hw * 0.7, Math.min(tg.hw * 0.7, x - tg.x)); ey = tg.y - tg.hh; }
    c.beginPath(); c.moveTo(x, y + R * 1.12);
    c.quadraticCurveTo((x + ex) / 2 + Math.sin(t * 3 + p.i) * 6, (y + R + ey) / 2, ex, ey);
    c.strokeStyle = OL; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = '#f4f0ff'; c.lineWidth = 1.5; c.stroke();
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.6 + p.i) * 0.05);
    var g = c.createRadialGradient(-R * 0.35, -R * 0.45, 2, 0, 0, R * 1.2); g.addColorStop(0, mix(col, '#ffffff', 0.6)); g.addColorStop(0.45, col); g.addColorStop(1, mix(col, '#1f1b3a', 0.3));
    c.beginPath(); c.moveTo(0, R * 1.05); c.bezierCurveTo(-R * 1.25, R * 0.75, -R * 1.05, -R * 1.05, 0, -R * 1.05); c.bezierCurveTo(R * 1.05, -R * 1.05, R * 1.25, R * 0.75, 0, R * 1.05); c.closePath();
    c.fillStyle = g; c.fill(); out(c, OL, 3.2);
    c.beginPath(); c.moveTo(-5, R * 1.2); c.lineTo(5, R * 1.2); c.lineTo(0, R * 1.0); c.closePath(); c.fillStyle = col; c.fill(); out(c, OL, 2.2);
    c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, -R * 0.42, -R * 0.45, R * 0.16, R * 0.3, 0.5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; circ(c, -R * 0.15, -R * 0.75, R * 0.07); c.fill();
    c.restore();
  }
  // ---- spikes: what looks sharp pops the ball (the tips reach the part's edge) ----
  var STEEL = ['#ffffff', '#d9dbf2', '#9a9cc6'], HOT = ['#ff8ea0', '#f0425f', '#a81f45'];
  function steel(c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, STEEL[0]); g.addColorStop(0.5, STEEL[1]); g.addColorStop(1, STEEL[2]); return g; }
  function hot(c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, HOT[0]); g.addColorStop(0.45, HOT[1]); g.addColorStop(1, HOT[2]); return g; }
  // a soft red halo behind anything that pops the ball, so it stands out on a busy or dark court
  function danger(c, T, draw) {
    c.save(); c.shadowColor = T.dark ? 'rgba(255,70,110,.75)' : 'rgba(220,40,80,.4)'; c.shadowBlur = T.dark ? 16 : 10; draw(); c.restore();
  }
  // triangles standing on the line from (x0,y0) to (x1,y1), pointing along (nx,ny), h long
  function spikeRun(c, x0, y0, x1, y1, nx, ny, h, step) {
    var L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / step)), ux = (x1 - x0) / n, uy = (y1 - y0) / n;
    for (var i = 0; i < n; i++) {
      var ax = x0 + ux * i, ay = y0 + uy * i;
      c.moveTo(ax, ay); c.lineTo(ax + ux / 2 + nx * h, ay + uy / 2 + ny * h); c.lineTo(ax + ux, ay + uy);
    }
  }
  function spikeBox(c, hw, hh, rc, T) {
    var sh = Math.max(5, Math.min(13, hw * 0.6, hh * 0.6)), ix = Math.max(3, hw - sh), iy = Math.max(3, hh - sh), st = 14;
    function teeth() {
      c.beginPath();
      spikeRun(c, -ix, -iy, ix, -iy, 0, -1, hh - iy, st); spikeRun(c, ix, iy, -ix, iy, 0, 1, hh - iy, st);
      spikeRun(c, ix, -iy, ix, iy, 1, 0, hw - ix, st); spikeRun(c, -ix, iy, -ix, -iy, -1, 0, hw - ix, st);
    }
    danger(c, T, function () { teeth(); c.fillStyle = steel(c, -hw, -hh, hw, hh); c.fill(); });
    teeth(); c.fillStyle = steel(c, -hw, -hh, hw, hh); c.fill(); out(c, OL, 2.2);
    rr(c, -ix - 1, -iy - 1, ix * 2 + 2, iy * 2 + 2, Math.min(5, ix, iy));
    c.fillStyle = hot(c, -ix, -iy, ix, iy); c.fill(); out(c, OL, 2.6);
    if (ix > 4 && iy > 4) { // dark warning stripes and a shine
      c.save(); rr(c, -ix, -iy, ix * 2, iy * 2, Math.min(5, ix, iy)); c.clip(); c.rotate(0.7); c.fillStyle = 'rgba(70,10,40,.32)';
      var L2 = Math.max(ix, iy) * 2; for (var k = -L2; k < L2; k += 16) c.fillRect(k, -L2, 6, L2 * 2); c.restore();
      c.fillStyle = 'rgba(255,255,255,.45)'; if (iy > ix) rr(c, -ix + 2, -iy + 4, Math.max(1.6, ix * 0.35), iy * 2 - 8, 1.5); else rr(c, -ix + 4, -iy + 2, ix * 2 - 8, Math.max(1.6, iy * 0.35), 1.5); c.fill();
    }
  }
  function spikeBar(c, p, T) {
    var rc = p.rc, dx = p.bx - p.ax, dy = p.by - p.ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, core = Math.max(4, rc * 0.48), h = rc - core;
    function teeth() {
      c.beginPath();
      spikeRun(c, p.ax + nx * core, p.ay + ny * core, p.bx + nx * core, p.by + ny * core, nx, ny, h, 13);
      spikeRun(c, p.bx - nx * core, p.by - ny * core, p.ax - nx * core, p.ay - ny * core, -nx, -ny, h, 13);
      [[p.ax, p.ay, -1], [p.bx, p.by, 1]].forEach(function (e) { for (var k = -2; k <= 2; k++) { var a = Math.atan2(uy, ux) + k * 0.6, ca = Math.cos(a) * e[2], sa = Math.sin(a) * e[2]; c.moveTo(e[0] - sa * 4 + ca * core, e[1] + ca * 4 + sa * core); c.lineTo(e[0] + ca * rc, e[1] + sa * rc); c.lineTo(e[0] + sa * 4 + ca * core, e[1] - ca * 4 + sa * core); } });
    }
    danger(c, T, function () { teeth(); c.fillStyle = steel(c, p.ax, p.ay - rc, p.bx, p.by + rc); c.fill(); });
    teeth(); c.fillStyle = steel(c, p.ax, p.ay - rc, p.bx, p.by + rc); c.fill(); out(c, OL, 2.2);
    c.lineCap = 'round'; c.strokeStyle = OL; c.lineWidth = core * 2 + 5; c.beginPath(); c.moveTo(p.ax, p.ay); c.lineTo(p.bx, p.by); c.stroke();
    c.strokeStyle = HOT[1]; c.lineWidth = core * 2; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = Math.max(1.5, core * 0.5); c.beginPath(); c.moveTo(p.ax - nx * core * 0.35, p.ay - ny * core * 0.35); c.lineTo(p.bx - nx * core * 0.35, p.by - ny * core * 0.35); c.stroke();
  }
  // a grumpy spiky ball: pink-red body, silver spikes that breathe in and out, two cross little eyes
  function urchinDraw(c, p, t, T) {
    var R = p.rc, core = R * 0.6, n = Math.max(9, Math.round(TAU * R / 15)), rot = t * 0.3 + p.i, br = 1 + Math.sin(t * 3 + p.i) * 0.05;
    c.save(); c.translate(p.x, p.y);
    circ(c, 3, 6, core); c.fillStyle = shadowCol(T); c.fill();
    function teeth() {
      c.beginPath();
      for (var i = 0; i < n; i++) {
        var a = rot + i * TAU / n, w = TAU / n * 0.42, r1 = R * br;
        c.moveTo(Math.cos(a - w) * core * 0.92, Math.sin(a - w) * core * 0.92); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a + w) * core * 0.92, Math.sin(a + w) * core * 0.92);
      }
    }
    danger(c, T, function () { teeth(); c.fillStyle = '#ffffff'; c.fill(); });
    teeth(); c.fillStyle = steel(c, -R, -R, R, R); c.fill(); out(c, OL, 2.2);
    circ(c, 0, 0, core); var g = c.createRadialGradient(-core * 0.35, -core * 0.4, 1, 0, 0, core); g.addColorStop(0, HOT[0]); g.addColorStop(0.55, HOT[1]); g.addColorStop(1, HOT[2]); c.fillStyle = g; c.fill(); out(c, OL, 3);
    // the face: it frowns at the ball
    var ex = core * 0.34, ey = core * 0.02, er = Math.max(2.4, core * 0.17);
    [-1, 1].forEach(function (s) {
      circ(c, s * ex, ey, er); c.fillStyle = '#ffffff'; c.fill();
      circ(c, s * ex + 0.6, ey + 0.8, er * 0.55); c.fillStyle = OL; c.fill();
      c.beginPath(); c.moveTo(s * (ex + er * 1.25), ey - er * 1.7); c.lineTo(s * (ex - er * 0.9), ey - er * 1.05); c.lineCap = 'round'; c.strokeStyle = OL; c.lineWidth = Math.max(2, er * 0.55); c.stroke();
    });
    c.beginPath(); c.arc(0, ey + core * 0.5, core * 0.16, Math.PI * 1.15, Math.PI * 1.85); c.strokeStyle = OL; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, -core * 0.42, -core * 0.5, core * 0.2, core * 0.11, -0.6); c.fill();
    c.restore();
  }

  // ---- a cannon: a ball that comes close is swallowed, waits a moment (the light fills) and flies out along the barrel ----
  function cannonDraw(c, p, t, T) {
    var R = p.rc, a = p.ca != null ? p.ca : -Math.PI / 2, fl = Math.max(0, p.flash || 0), load = p.load || 0;
    var rec = fl > 0.2 ? Math.min(1, (fl - 0.2) / 0.1) * 9 : 0;
    c.translate(p.x, p.y);
    // where it will fire
    c.save(); c.rotate(a); c.setLineDash([2, 12]); c.lineDashOffset = -t * 40; c.lineCap = 'round';
    c.strokeStyle = load > 0 ? 'rgba(255,230,140,.9)' : 'rgba(255,255,255,.5)'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(R + 34, 0); c.lineTo(R + 120, 0); c.stroke(); c.restore();
    circ(c, 3, 7, R); c.fillStyle = shadowCol(T); c.fill();
    // the barrel
    c.save(); c.rotate(a); c.translate(-rec, 0);
    var L = R + 26, bw = R * 0.6;
    rr(c, 0, -bw, L, bw * 2, 6); var gb = c.createLinearGradient(0, -bw, 0, bw); gb.addColorStop(0, '#9b94d8'); gb.addColorStop(0.45, '#544c94'); gb.addColorStop(1, '#2d2763'); c.fillStyle = gb; c.fill(); out(c, OL, 3.2);
    c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, R * 0.5, -bw + 3, L - R * 0.5 - 14, 3.5, 1.8); c.fill();
    rr(c, L - 12, -bw - 3.5, 10, bw * 2 + 7, 3); c.fillStyle = '#ffcf3a'; c.fill(); out(c, OL, 2.4);
    ell(c, L - 1, 0, 3.5, bw - 2); c.fillStyle = '#130d30'; c.fill();
    c.restore();
    // the body: a round turret with bolts, and a light that fills while a ball waits inside
    circ(c, 0, 0, R); var g = c.createRadialGradient(-R * 0.35, -R * 0.4, 2, 0, 0, R); g.addColorStop(0, '#b2acec'); g.addColorStop(0.6, '#5f57a4'); g.addColorStop(1, '#362f72'); c.fillStyle = g; c.fill(); out(c, OL, 3.4);
    for (var k = 0; k < 8; k++) { var ra = k * TAU / 8 + 0.4; circ(c, Math.cos(ra) * R * 0.78, Math.sin(ra) * R * 0.78, 2.1); c.fillStyle = 'rgba(24,16,60,.55)'; c.fill(); }
    var lr = R * 0.44;
    circ(c, 0, 0, lr); c.fillStyle = '#211846'; c.fill(); out(c, OL, 2.4);
    if (load > 0) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, lr - 2, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, load)); c.closePath(); c.fillStyle = p.loadCol || '#ffcf3a'; c.fill(); }
    circ(c, 0, 0, lr * 0.42); c.fillStyle = load > 0 ? '#fff6c8' : '#6d65ad'; c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -R * 0.42, -R * 0.5, R * 0.22, R * 0.12, -0.6); c.fill();
    if (fl > 0) { c.save(); c.globalCompositeOperation = 'lighter'; var mg = c.createRadialGradient(0, 0, 2, 0, 0, R * 1.6); mg.addColorStop(0, 'rgba(255,220,140,' + (fl * 1.6).toFixed(2) + ')'); mg.addColorStop(1, 'rgba(255,160,60,0)'); c.fillStyle = mg; circ(c, 0, 0, R * 1.6); c.fill(); c.restore(); }
  }

  // ---- a pinball flipper: it rests, then flicks up; the ring at its hinge fills before each flick ----
  function flipperDraw(c, p, t, T) {
    var d = p.d, sw = d.swing || { T: 2, amp: 0 }, rc = p.rc;
    var hx = p.mo ? p.mo.px + p.mo.ox : p.ax, hy = p.mo ? p.mo.py + p.mo.oy : p.ay;
    var ax = p.ax, ay = p.ay, bx = p.bx, by = p.by;
    if (Math.hypot(bx - hx, by - hy) < Math.hypot(ax - hx, ay - hy)) { var q = ax; ax = bx; bx = q; q = ay; ay = by; by = q; }
    var dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, r0 = rc * 1.3, r1 = rc;
    var u = ((t / sw.T + (sw.ph || 0)) % 1 + 1) % 1, s = u * sw.T, hot = s < 0.25 ? 1 - s / 0.25 : 0;
    function shape(o) {
      var a0 = Math.atan2(dy, dx);
      c.beginPath(); c.arc(ax, ay + o, r0, a0 + Math.PI / 2, a0 - Math.PI / 2); c.arc(bx, by + o, r1, a0 - Math.PI / 2, a0 + Math.PI / 2); c.closePath();
    }
    shape(6); c.fillStyle = shadowCol(T); c.fill();
    shape(0); var g = c.createLinearGradient(ax + nx * r0, ay + ny * r0, ax - nx * r0, ay - ny * r0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#e8e3ff'); g.addColorStop(1, '#b7aee8'); c.fillStyle = g; c.fill();
    c.lineWidth = 4; c.strokeStyle = hot > 0 ? '#ffe14d' : '#ff4f9a'; c.stroke(); out(c, OL, 2.4);
    if (hot > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = hot * 0.6; shape(0); c.lineWidth = 12; c.strokeStyle = '#ffe9a0'; c.stroke(); c.restore(); }
    // the hinge, with a ring that fills until the next flick
    circ(c, hx, hy, 11); c.fillStyle = '#2b2452'; c.fill(); out(c, OL, 2.6);
    c.beginPath(); c.arc(hx, hy, 8, -Math.PI / 2, -Math.PI / 2 + TAU * u); c.strokeStyle = '#ffcf3a'; c.lineWidth = 3.4; c.lineCap = 'round'; c.stroke();
    circ(c, hx, hy, 3.2); c.fillStyle = '#fff6b0'; c.fill();
  }

  // ---- water: the ball sinks and is gone. Drawn over the balls, so a sinking ball is seen through it ----
  var WATER = { // surface, deep, foam
    court: ['#8fdcff', '#2f86d4', '#f0fcff'], lime: ['#94e8d8', '#27968e', '#effffb'], peach: ['#a9dcf7', '#4f86cc', '#fff4f8'],
    night: ['#64efff', '#28349c', '#dcfdff'], ice: ['#c4f0ff', '#4b98d4', '#ffffff'], space: ['#a8f5cf', '#2f8a6e', '#effff6'], beach: ['#79e6f2', '#1592bd', '#ffffff']
  };
  function poolDraw(c, p, t, theme, T) {
    var d = p.d, x0 = d.x - d.w / 2, x1 = d.x + d.w / 2, top = d.y - d.h / 2, bot = Math.max(d.y + d.h / 2, 720) + 40;
    var C = WATER[theme] || WATER.court, i, x;
    var wy = function (x) { return top + Math.sin(x * 0.034 + t * 2.3) * 2.6 + Math.sin(x * 0.081 - t * 3.3) * 1.4; };
    c.save();
    c.beginPath(); c.moveTo(x0, wy(x0)); for (x = x0 + 8; x < x1; x += 8) c.lineTo(x, wy(x)); c.lineTo(x1, wy(x1)); c.lineTo(x1, bot); c.lineTo(x0, bot); c.closePath();
    var g = c.createLinearGradient(0, top, 0, top + 120); g.addColorStop(0, rgba(C[0], 0.7)); g.addColorStop(0.4, rgba(C[1], 0.8)); g.addColorStop(1, rgba(mixHex(C[1], '#0b0830', 0.4), 0.92));
    c.fillStyle = g; c.fill();
    c.save(); c.clip();
    c.globalCompositeOperation = 'lighter'; c.lineWidth = 3;
    for (i = 0; i < 4; i++) { // light moving under the surface
      var yy = top + 16 + i * 15; c.strokeStyle = rgba(C[2], 0.14 - i * 0.025);
      c.beginPath(); for (x = x0; x <= x1; x += 12) c.lineTo(x, yy + Math.sin(x * 0.05 + t * (1.4 + i * 0.3) + i * 2) * 3.4); c.stroke();
    }
    var r = seeded(p.i * 13 + 5), h = Math.max(30, bot - 40 - top); c.fillStyle = rgba(C[2], 0.35);
    for (i = 0; i < Math.max(4, d.w / 70); i++) { var bx = x0 + 10 + r() * (d.w - 20), sp = 16 + r() * 22, ph = r(); circ(c, bx + Math.sin(t * 2 + i) * 3, top + h - ((t * sp / h + ph) % 1) * h + 6, 1.6 + r() * 2.6); c.fill(); }
    c.restore();
    // the surface
    c.beginPath(); c.moveTo(x0, wy(x0)); for (x = x0 + 8; x < x1; x += 8) c.lineTo(x, wy(x)); c.lineTo(x1, wy(x1));
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = rgba(C[0], 0.45); c.lineWidth = 8; c.stroke();
    c.strokeStyle = rgba(C[2], 0.95); c.lineWidth = 3; c.stroke();
    for (i = 0; i < d.w / 80; i++) { var gx = x0 + 10 + ((i * 97 + t * 26) % Math.max(20, d.w - 30)); c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, gx, wy(gx) + 6 + (i % 3) * 5, 12 + (i % 2) * 8, 2.6, 1.3); c.fill(); }
    // its sides, where the court shows them
    [[x0, 1], [x1, -1]].forEach(function (e) {
      if (e[0] <= 2 || e[0] >= 1278) return;
      rr(c, e[0] - 6, top - 10, 12, bot - top + 10, 6); var gs = c.createLinearGradient(e[0] - 6, 0, e[0] + 6, 0); gs.addColorStop(0, T.wall[0]); gs.addColorStop(1, T.wall[1]); c.fillStyle = gs; c.fill(); out(c, T.ol, 2.8);
    });
    c.restore();
  }

  function zone(c, p, t, T) {
    var d = p.d, x0 = d.x - d.w / 2, y0 = d.y - d.h / 2;
    c.save();
    rr(c, x0, y0, d.w, d.h, 18); c.clip();
    var gf = d.gust ? (p.gf == null ? 1 : p.gf) : 1, gk = Math.abs(gf); // a gust: how hard it blows now (and which way)
    // a gust: the air moves as far as the wind has blown, so the streaks slow down, stop and turn round with it
    if (d.gust) { var ft = p._ft == null ? t : p._ft, fdt = Math.max(0, Math.min(0.1, t - ft)); p._ft = t; p._fa = (p._fa || 0) + fdt * 22 * gf; p._fs = (p._fs || 0) + fdt * gf; }
    if (d.fx || d.fy) {
      var L = Math.hypot(d.fx || 0, d.fy || 0) || 1, sg0 = gf < 0 ? -1 : 1, bx = (d.fx || 0) / L, by = (d.fy || 0) / L, ux = bx * sg0, uy = by * sg0;
      var g = c.createLinearGradient(d.x - ux * d.w / 2, d.y - uy * d.h / 2, d.x + ux * d.w / 2, d.y + uy * d.h / 2);
      g.addColorStop(0, 'rgba(255,255,255,' + (0.06 + 0.2 * gk).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,.03)'); c.fillStyle = g; c.fillRect(x0, y0, d.w, d.h);
      var r = seeded(p.i * 31 + 7), sp = 160 + L * 0.1, along = Math.abs(bx) * d.w + Math.abs(by) * d.h + 120, across = Math.abs(by) * d.w + Math.abs(bx) * d.h, flow = d.gust ? (p._fs || 0) : t;
      var under = T.dark ? null : 'rgba(60,96,170,.28)'; // on a pale sky a white streak needs a soft blue edge to be seen
      c.lineCap = 'round';
      for (var i = 0; i < 20; i++) {
        var lane = r(), ph = r(), len = 26 + r() * 46, lw = 2 + r() * 2.4, al = 0.35 + r() * 0.5;
        var uu = ((((flow * sp / along) + ph) % 1) + 1) % 1 * along - along / 2, vv = (lane - 0.5) * across;
        var cx = d.x + bx * uu - by * vv, cy = d.y + by * uu + bx * vv, ln = len * (d.gust ? 0.35 + 0.65 * gk : 1);
        c.globalAlpha = al * (d.gust ? Math.max(0.1, gk) : 1);
        c.beginPath(); c.moveTo(cx - ux * ln, cy - uy * ln);
        c.quadraticCurveTo(cx - ux * ln * 0.5 - uy * 6, cy - uy * ln * 0.5 + ux * 6, cx, cy);
        if (under) { c.save(); c.translate(0, 2); c.lineWidth = lw + 2; c.strokeStyle = under; c.stroke(); c.restore(); }
        c.lineWidth = lw; c.strokeStyle = '#fff'; c.stroke();
      }
      c.globalAlpha = 1;
      if (d.gust) { // big arrows that show where the gust blows now, and how hard
        var hor = Math.abs(bx) >= Math.abs(by), ax0 = d.x, ay0 = hor ? y0 + 40 : d.y, n3 = 3, gap = 30;
        c.save(); c.translate(ax0, ay0); c.rotate(Math.atan2(uy, ux)); c.lineCap = 'round'; c.lineJoin = 'round';
        for (var k5 = 0; k5 < n3; k5++) {
          var xx = (k5 - (n3 - 1) / 2) * gap, wave = 0.55 + 0.45 * Math.sin(((p._fs || 0) * 9 - k5 * 1.3));
          var al5 = gk < 0.08 ? 0.16 : (0.3 + 0.6 * gk) * (0.55 + 0.45 * wave), hh5 = 14 + 6 * gk;
          c.globalAlpha = al5; c.beginPath(); c.moveTo(xx - 9, -hh5); c.lineTo(xx + 7, 0); c.lineTo(xx - 9, hh5);
          c.strokeStyle = T.dark ? 'rgba(10,6,30,.55)' : 'rgba(40,70,140,.35)'; c.lineWidth = 11; c.stroke();
          c.strokeStyle = '#ffffff'; c.lineWidth = 6.5; c.stroke();
        }
        c.restore(); c.globalAlpha = 1;
      }
    }
    if (d.grav != null) {
      var up = d.grav < 0, gg = c.createLinearGradient(0, y0, 0, y0 + d.h);
      if (up) { gg.addColorStop(0, 'rgba(255,120,220,.34)'); gg.addColorStop(1, 'rgba(150,110,255,.2)'); } else { gg.addColorStop(0, 'rgba(190,150,255,.24)'); gg.addColorStop(1, 'rgba(120,200,255,.16)'); }
      c.fillStyle = gg; c.fillRect(x0, y0, d.w, d.h);
      var r2 = seeded(p.i * 17 + 3), dir = d.grav < 1 ? 1 : -1, spd = up ? 0.22 : 0.06;
      c.fillStyle = 'rgba(255,255,255,.85)';
      for (var j = 0; j < 26; j++) { var sx = x0 + r2() * d.w, ph2 = r2(), sy = y0 + ((((ph2 - dir * t * spd) % 1) + 1) % 1) * d.h; A.star5(c, sx, sy, 2.5 + r2() * 2.5, 0.4); c.fill(); }
      if (up) { // arrows rising: here a ball falls up
        c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 5;
        for (var cx3 = x0 + d.w / 6; cx3 < x0 + d.w; cx3 += d.w / 3) for (var k3 = 0; k3 < 3; k3++) {
          var u3 = ((t * 0.5 + k3 / 3 + cx3 * 0.001) % 1), cy3 = y0 + d.h - u3 * d.h;
          c.globalAlpha = Math.sin(u3 * Math.PI) * 0.7; c.strokeStyle = '#ffffff';
          c.beginPath(); c.moveTo(cx3 - 16, cy3 + 9); c.lineTo(cx3, cy3 - 6); c.lineTo(cx3 + 16, cy3 + 9); c.stroke();
        }
        c.globalAlpha = 1;
      }
    }
    c.restore();
    c.save(); rr(c, x0, y0, d.w, d.h, 18); c.setLineDash([10, 10]); c.lineDashOffset = -t * 30; c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2.5; c.stroke(); c.restore();
    if ((d.fx || d.fy) && !d.noFan) {
      var L3 = Math.hypot(d.fx || 0, d.fy || 0), ux2 = (d.fx || 0) / L3, uy2 = (d.fy || 0) / L3;
      var ext = Math.abs(ux2) > Math.abs(uy2) ? d.w / 2 : d.h / 2;
      // a fan at the side the wind comes from (a wind that turns round has one at each side; the one blowing spins)
      var fans = d.gust && d.gust.alt ? [1, -1] : [1];
      fans.forEach(function (sg) {
        var live = d.gust ? (d.gust.alt ? (gf * sg > 0 ? gk : 0) : gk) : 1;
        c.save(); c.translate(d.x - sg * ux2 * (ext - 6), d.y - sg * uy2 * (ext - 6)); c.rotate(Math.atan2(uy2 * sg, ux2 * sg));
        var big = d.gust ? 1.3 : 1;
        c.scale(big, big);
        rr(c, -12, -28, 12, 56, 5); var fg = c.createLinearGradient(-12, 0, 0, 0); fg.addColorStop(0, '#4b4478'); fg.addColorStop(1, '#6d679a'); c.fillStyle = fg; c.fill(); out(c, OL, 3);
        c.save(); c.translate(4, 0); c.scale(0.35, 1); c.rotate(d.gust ? (p._fa || 0) * sg : t * 20);
        for (var b = 0; b < 3; b++) { c.rotate(TAU / 3); ell(c, 0, -12, 6, 12); c.fillStyle = live > 0.05 ? '#ffffff' : '#c9c5de'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OL; c.stroke(); }
        c.restore(); hubDot(c, 4, 0, T);
        if (d.gust) for (var k4 = 0; k4 < 3; k4++) { rr(c, -22, 20 - k4 * 10, 8, 8, 2.2); c.fillStyle = live > (k4 + 0.5) / 3 ? '#7fffc4' : 'rgba(255,255,255,.3)'; c.fill(); out(c, OL, 1.8); }
        c.restore();
      });
    }
  }
  function portal(c, p, t) {
    var col = p.d.color || '#a070ff', R = p.rc;
    c.save(); c.translate(p.x, p.y);
    c.save(); c.globalCompositeOperation = 'lighter'; var g = c.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 1.9); g.addColorStop(0, rgba(mixHex(col, '#ffffff', 0.3), 0.6)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; circ(c, 0, 0, R * 1.9); c.fill(); c.restore();
    circ(c, 0, 0, R); var g2 = c.createRadialGradient(0, 0, 1, 0, 0, R); g2.addColorStop(0, '#0d0824'); g2.addColorStop(0.6, mix(col, '#120c2e', 0.55)); g2.addColorStop(1, col); c.fillStyle = g2; c.fill();
    c.save(); circ(c, 0, 0, R); c.clip(); c.lineCap = 'round';
    for (var s = 0; s < 3; s++) { c.save(); c.rotate(-t * (1.8 + s * 0.6) + s * 2.1); c.strokeStyle = rgba(mixHex(col, '#ffffff', 0.5), 0.55 - s * 0.12); c.lineWidth = 3 - s * 0.6; c.beginPath(); for (var q = 0; q < 40; q++) { var a = q * 0.22, rr2 = R * (0.08 + q / 40 * 0.9); c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } c.stroke(); c.restore(); }
    c.restore();
    for (var i = 0; i < 3; i++) {
      c.save(); c.rotate(t * (2.4 + i * 0.7) + i * 2.1);
      c.strokeStyle = i === 1 ? '#ffffff' : mix(col, '#ffffff', 0.55); c.lineWidth = 3.2 - i * 0.6; c.globalAlpha = 0.9;
      c.beginPath(); c.arc(0, 0, R * (0.8 - i * 0.22), 0, Math.PI * 1.2); c.stroke(); c.restore();
    }
    c.globalAlpha = 1;
    circ(c, 0, 0, R); c.lineWidth = 6; c.strokeStyle = col; c.stroke(); out(c, OL, 2.8);
    circ(c, 0, 0, R + 3.5); out(c, OL, 3);
    for (var k = 0; k < 4; k++) { var a2 = t * 1.3 + k * TAU / 4; c.fillStyle = '#fff'; A.star5(c, Math.cos(a2) * (R + 12), Math.sin(a2) * (R + 12), 3.4, 0.4); c.fill(); }
    c.restore();
  }

  A.part = part; A.MAT = MAT; A.balloonCol = balloonCol;
  A.kit = { out: out, T_: T_, shadowCol: shadowCol, rod: rod, hubDot: hubDot, wallBox: wallBox, boxDraw: boxDraw, danger: danger, OL: OL }; // for the later files (35-gadgets.js)
})(window.BHA);
