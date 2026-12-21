  // ---------- effects: sparks, puffs, rings, confetti, light; and the words that pop up ----------
  function burst(M, x, y, col, n, sp) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, s = sp * (0.4 + Math.random() * 0.8); M.fx.push({ k: 'dot', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + Math.random() * 0.3, max: 0.65, r: 3 + Math.random() * 4, col: col, g: 600 }); } }
  function sparks(M, x, y, col, n, sp) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, s = sp * (0.35 + Math.random() * 0.75); M.fx.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.25 + Math.random() * 0.3, max: 0.55, r: 2 + Math.random() * 2, col: col, g: 500, drag: 2.5, add: 1 }); } }
  function dust(M, x, y, nx, ny, n) { for (var i = 0; i < n; i++) { var a = Math.atan2(ny, nx) + (Math.random() - 0.5) * 2.2, s = 60 + Math.random() * 160; M.fx.push({ k: 'dot', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.3 + Math.random() * 0.25, max: 0.55, r: 2 + Math.random() * 3, col: 'rgba(255,255,255,.9)', g: 300 }); } }
  function puff(M, x, y, col, n) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, s = 40 + Math.random() * 90; M.fx.push({ k: 'puff', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45, max: 0.45, r: 6 + Math.random() * 8, col: col, g: -40 }); } }
  function ring(M, x, y, r, col, life) { M.fx.push({ k: 'ring', x: x, y: y, r: r, col: col, life: life || 0.3, max: life || 0.3 }); }
  function shock(M, x, y, r, col, life) { M.fx.push({ k: 'shock', x: x, y: y, r: r, col: col, life: life || 0.4, max: life || 0.4 }); }
  function stars(M, x, y) { for (var i = 0; i < 5; i++) M.fx.push({ k: 'star', x: x, y: y, a: i / 5 * TAU, life: 1.1, max: 1.1, r: 8 }); }
  function shards(M, p, col, n) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, s = 120 + Math.random() * 380; M.fx.push({ k: 'shard', x: p.x + (Math.random() - 0.5) * (p.hw || 20) * 2, y: p.y + (Math.random() - 0.5) * (p.hh || 20) * 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 150, life: 0.9, max: 0.9, r: 4 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 20, col: col, g: 1400 }); } }
  var CONF = ['#ff5a5f', '#ffcf3a', '#5fe0b6', '#5ec4f2', '#b07cff', '#ff8fa8', '#ffffff'];
  function confetti(M, x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, s = 300 + Math.random() * 760;
      M.fx.push({ k: 'conf', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.7 + Math.random() * 0.9, max: 2.6, r: 5 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 18, col: CONF[i % CONF.length], g: 900, drag: 1.8, flip: Math.random() * 6 });
    }
  }
  // words: kind big (the basket's name), go, tag (a smaller line), pop (points rising), close (a wobbly near miss)
  function pushText(M, s, x, y, col, size, life, kind) { M.texts.push({ s: s, x: x, y: y, col: col, size: size, life: life, max: life, kind: kind || 'pop' }); }

  // dt: game time (slow in slow motion); real: screen time. Flashes of light (rings, shock waves, rays) run on screen time,
  // so in slow motion they still burst and fade quickly instead of sitting over the hoop
  var LIGHT = { ring: 1, shock: 1, rays: 1 };
  function stepFx(M, dt, real) {
    if (real == null) real = dt;
    for (var i = M.fx.length - 1; i >= 0; i--) {
      var f = M.fx[i]; f.life -= LIGHT[f.k] ? real : dt; if (f.life <= 0) { M.fx.splice(i, 1); continue; }
      if (f.vx != null) { if (f.drag) { var dd = Math.exp(-f.drag * dt); f.vx *= dd; f.vy *= Math.exp(-f.drag * dt * 0.5); } f.vy += (f.g || 0) * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
      if (f.vr) f.rot += f.vr * dt;
      if (f.k === 'star') f.a += dt * 5;
    }
    if (M.fx.length > 420) M.fx.splice(0, M.fx.length - 420);
    for (var j = M.texts.length - 1; j >= 0; j--) { M.texts[j].life -= dt; if (M.texts[j].life <= 0) M.texts.splice(j, 1); }
    M.flash = Math.max(0, M.flash - dt);
    M.excite = Math.max(0, (M.excite || 0) - dt * 0.45);
  }
  function drawFx(c, M, additive) {
    M.fx.forEach(function (f) {
      if (!!f.add !== additive) return;
      var a = Math.max(0, f.life / f.max);
      c.globalAlpha = Math.min(1, a * 1.5);
      if (f.k === 'dot' || f.k === 'puff') { c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.k === 'puff' ? f.r * (1.6 - a * 0.6) : f.r * a, 0, TAU); c.fill(); }
      else if (f.k === 'spark') { c.strokeStyle = f.col; c.lineWidth = f.r * a + 0.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - f.vx * 0.03, f.y - f.vy * 0.03); c.stroke(); }
      else if (f.k === 'fire') { var g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * (1.4 - a * 0.4)); g.addColorStop(0, 'rgba(255,250,200,' + a + ')'); g.addColorStop(0.4, 'rgba(255,170,40,' + a + ')'); g.addColorStop(1, 'rgba(255,60,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, f.r * (1.4 - a * 0.4), 0, TAU); c.fill(); }
      else if (f.k === 'smoke') { c.fillStyle = 'rgba(60,50,80,' + (a * 0.35) + ')'; c.beginPath(); c.arc(f.x, f.y, f.r * (2 - a), 0, TAU); c.fill(); }
      else if (f.k === 'ring') { c.strokeStyle = f.col; c.lineWidth = 7 * a; c.beginPath(); c.arc(f.x, f.y, f.r * (1.6 - a * 0.6), 0, TAU); c.stroke(); }
      else if (f.k === 'shock') { var u = 1 - a, rr = f.r * (0.3 + u * 1.4); c.globalAlpha = a * 0.9; c.strokeStyle = f.col; c.lineWidth = 3 + a * 14; c.beginPath(); c.ellipse(f.x, f.y, rr, rr * 0.92, 0, 0, TAU); c.stroke(); }
      else if (f.k === 'rays') { // a burst of light behind a basket
        var age = f.max - f.life, k = Math.min(1, age / 0.12) * Math.min(1, f.life / 0.5);
        if (!(A.THEMES[M.L.theme] || {}).dark) k *= 0.62; // on a bright sky added light turns white fast: less of it there
        c.globalAlpha = k * 0.5; c.save(); c.translate(f.x, f.y); c.rotate(age * 0.6);
        var gr = c.createRadialGradient(0, 0, 10, 0, 0, f.r); gr.addColorStop(0, A.rgba(f.col, 0.9)); gr.addColorStop(1, A.rgba(f.col, 0));
        c.fillStyle = gr;
        for (var q = 0; q < 12; q++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(f.r, -f.r * 0.11); c.lineTo(f.r, f.r * 0.11); c.closePath(); c.fill(); }
        c.globalAlpha = k * 0.6; var gc = c.createRadialGradient(0, 0, 0, 0, 0, 80); gc.addColorStop(0, A.rgba(f.col, 0.85)); gc.addColorStop(1, A.rgba(f.col, 0)); c.fillStyle = gc; c.beginPath(); c.arc(0, 0, 80, 0, TAU); c.fill();
        c.restore();
      }
      else if (f.k === 'conf' || f.k === 'shard') {
        c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.fillStyle = f.col;
        if (f.k === 'conf') { var fl = Math.cos(f.rot * 1.7 + (f.flip || 0)); c.fillRect(-f.r, -f.r * 0.45 * Math.abs(fl), f.r * 2, f.r * 0.9 * Math.abs(fl) + 1); }
        else { c.beginPath(); c.moveTo(-f.r, -f.r * 0.6); c.lineTo(f.r, 0); c.lineTo(-f.r * 0.4, f.r * 0.7); c.closePath(); c.fill(); c.strokeStyle = 'rgba(31,27,58,.6)'; c.lineWidth = 1.5; c.stroke(); }
        c.restore();
      }
      else if (f.k === 'ripple') { var u2 = 1 - a, rx = f.r * (0.25 + u2); c.strokeStyle = f.col; c.lineWidth = 1 + a * 4; c.beginPath(); c.ellipse(f.x, f.y, rx, rx * 0.16, 0, 0, TAU); c.stroke(); }
      else if (f.k === 'bubble') { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.8; c.beginPath(); c.arc(f.x + Math.sin(f.life * 12) * 3, f.y, f.r, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(f.x + Math.sin(f.life * 12) * 3 - f.r * 0.3, f.y - f.r * 0.3, f.r * 0.3, 0, TAU); c.fill(); }
      else if (f.k === 'star') { var sx = f.x + Math.cos(f.a) * 30, sy = f.y + Math.sin(f.a) * 10; A.star5(c, sx, sy, f.r, 0.45); c.fillStyle = '#ffe14d'; c.fill(); c.lineWidth = 2; c.strokeStyle = A.INK; c.stroke(); }
    });
    c.globalAlpha = 1;
  }
  function drawText(c, tx) {
    var a = tx.life / tx.max, age = tx.max - tx.life, k = tx.kind, sc = 1, dy = 0, rot = 0;
    if (k === 'big' || k === 'go') { sc = age < 0.16 ? 0.25 + (age / 0.16) * 1.05 : age < 0.3 ? 1.3 - ((age - 0.16) / 0.14) * 0.3 : 1 + (age - 0.3) * 0.03; rot = k === 'big' ? -0.05 : 0; if (tx.life < 0.25) sc *= 1 + (0.25 - tx.life) * 1.2; }
    else if (k === 'pop') { dy = -age * 60; sc = age < 0.12 ? 0.5 + age / 0.12 * 0.6 : 1.1 - Math.min(0.1, (age - 0.12)); }
    else if (k === 'close') { rot = Math.sin(age * 18) * 0.08 * a; sc = age < 0.15 ? 0.6 + age / 0.15 * 0.4 : 1; dy = -age * 20; }
    else if (k === 'tag') { sc = age < 0.2 ? 0.7 + age / 0.2 * 0.3 : 1; }
    c.save(); c.font = '700 ' + tx.size + 'px ' + fontOf('head');
    if (tx.w == null) tx.w = c.measureText(tx.s).width / 2 + tx.size * 0.2; // (half of it: a word near the edge moves in, so that all of it is seen)
    var l = -view.ox / view.s + tx.w * sc + 6, r = (view.w - view.ox) / view.s - tx.w * sc - 6;
    c.translate(l < r ? clamp(tx.x, l, r) : tx.x, tx.y + dy); c.scale(sc, sc); c.rotate(rot);
    c.globalAlpha = Math.min(1, a * 3.2);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    var lw = Math.max(4, tx.size * 0.17);
    c.fillStyle = 'rgba(20,12,46,.45)'; c.fillText(tx.s, 0, tx.size * 0.1); // a soft drop shadow
    c.lineWidth = lw; c.strokeStyle = '#21163f'; c.strokeText(tx.s, 0, 0);
    if (k === 'big' || k === 'go') {
      var g = c.createLinearGradient(0, -tx.size * 0.5, 0, tx.size * 0.45);
      if (tx.col === '#ffffff') { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9e8ff'); } else { g.addColorStop(0, '#fff7c2'); g.addColorStop(0.5, tx.col); g.addColorStop(1, A.mixHex(tx.col.length === 7 ? tx.col : '#ffe14d', '#ff7a1a', 0.45)); }
      c.fillStyle = g;
    } else c.fillStyle = tx.col;
    c.fillText(tx.s, 0, 0);
    if (k === 'big') { c.globalAlpha *= 0.55; c.save(); c.beginPath(); c.rect(-2000, -tx.size * 0.5, 4000, tx.size * 0.32); c.clip(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText(tx.s, 0, 0); c.restore(); }
    c.restore();
  }
