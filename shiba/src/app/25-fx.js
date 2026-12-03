// ===== effects drawn over the whole page: bits of cleared blocks, sparkles, rings, bubbles, hearts, confetti, and the rows
// that fly from one well to another. One canvas over everything, drawn only while something is moving. =====
const FX = (() => {
  const cv = $('fx');
  let x = null, vw = 0, vh = 0, dpr = 1, raf = 0, last = 0;
  let parts = [];
  const comets = [];
  // a soft round spot of light, drawn once: dust is made of these
  const SOFT = offscreen(64, 64);
  (() => { const g = SOFT.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,244,230,.9)'); gr.addColorStop(0.45, 'rgba(255,244,230,.34)'); gr.addColorStop(1, 'rgba(255,244,230,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); })();
  function size() {
    dpr = Math.min(2, W.devicePixelRatio || 1); vw = innerWidth; vh = innerHeight;
    const pw = Math.round(vw * dpr), ph = Math.round(vh * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    x = cv.getContext('2d');
  }
  function kick() { if (raf || RM) return; if (!x) size(); last = now(); raf = requestAnimationFrame(tick); }
  // a particle: kind, x, y, vx, vy (px a second), g (pull down), drag (what is left of its speed after a second), r (size),
  // rot, spin, life (ms), at (when it starts; may be in the future), col, a (alpha), hold (the part of its life before it fades)
  function add(p) {
    if (RM) return;
    if (p.at == null) p.at = now();
    if (p.rot == null) p.rot = 0;
    if (!p.spin) p.spin = 0;
    if (!p.g) p.g = 0;
    parts.push(p);
    if (parts.length > 520) parts.splice(0, parts.length - 520);
    kick();
  }
  function tick(t) {
    raf = 0;
    const dt = Math.min(50, Math.max(0, t - last)) / 1000; last = t;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, vw, vh);
    for (let i = comets.length - 1; i >= 0; i--) if (stepComet(comets[i], t)) comets.splice(i, 1);
    let n = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i], age = t - p.at;
      if (age < 0) { parts[n++] = p; continue; }
      if (age >= p.life) continue;
      parts[n++] = p;
      p.vy += p.g * dt;
      if (p.drag) { const d = Math.pow(p.drag, dt); p.vx *= d; p.vy *= d; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      draw(p, age / p.life, age);
    }
    parts.length = n;
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    if (n || comets.length) raf = requestAnimationFrame(tick);
  }
  function draw(p, k, age) {
    const h = p.hold == null ? 0 : p.hold;
    const al = (p.a == null ? 1 : p.a) * (k < h ? 1 : 1 - Math.pow((k - h) / (1 - h), 2));
    if (al <= 0.01) return;
    x.globalAlpha = al;
    x.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
    switch (p.kind) {
      case 'shard': {   // a bit of a block: a little rounded slab with a light edge
        const r = p.r * (1 - k * 0.35);
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
        x.fillStyle = p.col; A.rr(x, -r, -r * 0.72, 2 * r, 1.44 * r, r * 0.4); x.fill();
        x.fillStyle = 'rgba(255,255,255,.42)'; x.fillRect(-r * 0.62, -r * 0.5, r * 1.24, r * 0.3);
        x.restore(); break;
      }
      case 'spark': {   // a four-point sparkle
        const r = p.r * (1 - k * 0.45);
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.col;
        x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, q = i % 2 ? r * 0.36 : r; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); x.fill();
        x.restore(); break;
      }
      case 'paw': {
        const r = p.r * (1 - k * 0.3);
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.col;
        x.beginPath(); x.ellipse(0, r * 0.35, r * 0.62, r * 0.5, 0, 0, 7); x.fill();
        for (const [a, b] of [[-0.62, -0.32], [-0.22, -0.66], [0.22, -0.66], [0.62, -0.32]]) { x.beginPath(); x.arc(a * r, b * r, r * 0.22, 0, 7); x.fill(); }
        x.restore(); break;
      }
      case 'dot': x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, Math.max(0.5, p.r * (1 - k * 0.7)), 0, 7); x.fill(); break;
      case 'puff': { const r = p.r * (1.2 + k * 1.6); x.globalAlpha = al * 0.55; x.drawImage(SOFT, p.x - r, p.y - r, 2 * r, 2 * r); break; }
      case 'ring': {   // a ring that opens out from r to R
        const e = 1 - Math.pow(1 - k, 3), rr = p.r + (p.R - p.r) * e, w = Math.max(0.5, p.w * (1 - k));
        x.strokeStyle = p.col;
        // a wide faint line under a thin bright one, so the ring has a soft edge
        x.globalAlpha = al * 0.22; x.lineWidth = w * 3; x.beginPath(); x.arc(p.x, p.y, rr, 0, 7); x.stroke();
        x.globalAlpha = al; x.lineWidth = w; x.beginPath(); x.arc(p.x, p.y, rr, 0, 7); x.stroke(); break;
      }
      case 'bub': {   // a bubble: a thin ring with a spot of light, wobbling as it floats up
        const r = p.r * (0.7 + 0.3 * Math.min(1, k * 4)), px = p.x + Math.sin(age / 180 + p.rot) * r * 0.5;
        x.strokeStyle = p.col; x.lineWidth = Math.max(1, r * 0.16); x.fillStyle = 'rgba(255,255,255,.1)';
        x.beginPath(); x.arc(px, p.y, r, 0, 7); x.fill(); x.stroke();
        x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(px - r * 0.36, p.y - r * 0.36, r * 0.2, 0, 7); x.fill(); break;
      }
      case 'conf': {   // a bit of paper, turning over as it falls
        const r = p.r;
        x.save(); x.translate(p.x + Math.sin(age / 260 + p.ph) * r * 1.6, p.y); x.rotate(p.rot); x.scale(1, Math.cos(age / 110 + p.ph));
        x.fillStyle = p.col; if (p.round) { x.beginPath(); x.arc(0, 0, r * 0.7, 0, 7); x.fill(); } else x.fillRect(-r, -r * 0.62, 2 * r, 1.24 * r);
        x.restore(); break;
      }
      case 'heart': {
        const r = p.r * (0.6 + 0.4 * Math.min(1, k * 5));
        x.save(); x.translate(p.x + Math.sin(age / 240 + p.rot) * r * 0.5, p.y); x.fillStyle = p.col;
        x.beginPath(); x.moveTo(0, r * 0.9); x.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.2, 0, -r * 0.45); x.bezierCurveTo(r * 0.8, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.9); x.fill();
        x.restore(); break;
      }
    }
  }
  const PAPER = ['#ffd76a', '#ff8a73', '#f59abf', '#9dffc6', '#7cc8ff', '#fff3d6', '#c9a8ff'];
  const LIGHT = ['#fff3b0', '#ffd9e8', '#d6f7dc', '#d2ecff', '#ffdcad', '#ffffff'];
  // a ring opening out from a point
  const ring = (px, py, r, R2, col, w, life, at) => add({ kind: 'ring', x: px, y: py, vx: 0, vy: 0, r, R: R2, w, life: life || 480, col, at, add: true });
  // sparkles (and now and then a paw) thrown out from a point
  function burst(px, py, n, o) {
    o = o || {};
    const sp = o.speed || 220, r = o.r || 6;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.2832), v = sp * rnd(0.35, 1);
      add({ kind: o.paws && Math.random() < 0.25 ? 'paw' : 'spark', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.25, g: o.g == null ? sp * 1.6 : o.g, drag: 0.25, r: r * rnd(0.6, 1.2), rot: rnd(0, 6), spin: rnd(-5, 5), life: rnd(480, 900), col: o.col || LIGHT[(Math.random() * LIGHT.length) | 0], at: o.at, add: !!o.add });
    }
  }
  // a firework: a ring, and lights flying out and sinking
  function firework(px, py, col, r, at) {
    r = r || 90;
    ring(px, py, r * 0.1, r * 0.9, col, 5, 520, at);
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * 6.2832 + rnd(-0.1, 0.1), v = r * rnd(2.2, 3.4);
      add({ kind: 'dot', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: r * 2.2, drag: 0.06, r: rnd(2, 3.6), life: rnd(700, 1050), col: i % 3 ? col : '#fff6dc', at, add: true, hold: 0.35 });
    }
    burst(px, py, 8, { speed: r * 2, r: r * 0.07, at, add: true });
  }
  // paper thrown up from a point (a result), or falling from the top of the screen (a win)
  function confetti(px, py, n) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + rnd(-1.05, 1.05), v = rnd(260, 620);
      add({ kind: 'conf', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, drag: 0.22, r: rnd(3.5, 6), rot: rnd(0, 6), spin: rnd(-4, 4), ph: rnd(0, 6), round: Math.random() < 0.3, life: rnd(1500, 2400), col: PAPER[i % PAPER.length], hold: 0.7, at: now() + rnd(0, 160) });
    }
  }
  function rain(n, ms) {
    if (!x) size();
    for (let i = 0; i < n; i++) add({ kind: 'conf', x: rnd(0, vw), y: -12, vx: rnd(-30, 30), vy: rnd(120, 260), g: 60, drag: 0.7, r: rnd(3.5, 6.5), rot: rnd(0, 6), spin: rnd(-3, 3), ph: rnd(0, 6), round: Math.random() < 0.3, life: rnd(2600, 4200), col: PAPER[i % PAPER.length], hold: 0.8, at: now() + rnd(0, ms || 1400) });
  }
  function hearts(px, py, n) {
    for (let i = 0; i < n; i++) add({ kind: 'heart', x: px + rnd(-22, 22), y: py + rnd(-6, 10), vx: rnd(-14, 14), vy: -rnd(50, 95), g: -8, r: rnd(5, 9), rot: rnd(0, 6), life: rnd(900, 1500), col: i % 2 ? '#ff7f95' : '#ffb0c0', hold: 0.5, at: now() + i * 70 });
  }
  // bubbles let go along a line (the bottom of the well, when bubble rows come in)
  function bubbles(x0, x1, y, n, r) {
    for (let i = 0; i < n; i++) add({ kind: 'bub', x: rnd(x0, x1), y: y + rnd(-r, r * 2), vx: rnd(-10, 10), vy: -rnd(r * 4, r * 11), g: -r * 3, r: r * rnd(0.5, 1.1), rot: rnd(0, 6), life: rnd(650, 1150), col: 'rgba(214,232,255,.85)', hold: 0.6, at: now() + rnd(0, 180) });
  }
  // rows on their way from one well to another: a light that flies along a curve and leaves a trail, then lands with a ring
  function comet(ax, ay, bx, by, col, o) {
    o = o || {};
    if (RM || comets.length >= 24) { if (o.done) setTimeout(o.done, 180 + (o.delay || 0)); return; }
    const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
    const bend = (o.bend == null ? (Math.random() < 0.5 ? -1 : 1) * rnd(0.16, 0.3) : o.bend) * d;
    comets.push({ ax, ay, bx, by, cx: (ax + bx) / 2 - dy / d * bend, cy: (ay + by) / 2 + dx / d * bend - d * 0.1, col, at: now() + (o.delay || 0), ms: o.ms || clamp(d * 0.95, 380, 640), r: o.r || 7, done: o.done, lx: ax, ly: ay, tail: [] });
    kick();
  }
  function stepComet(c, t) {
    const k = (t - c.at) / c.ms; if (k < 0) return false;
    const e = k >= 1 ? 1 : k * k * (3 - 2 * k), q = 1 - e;
    const px = q * q * c.ax + 2 * q * e * c.cx + e * e * c.bx, py = q * q * c.ay + 2 * q * e * c.cy + e * e * c.by;
    // sparks left behind along the way
    const n = Math.min(6, Math.max(1, Math.round(Math.hypot(px - c.lx, py - c.ly) / 14)));
    for (let i = 1; i <= n; i++) {
      const f = i / n;
      parts.push({ kind: 'dot', x: c.lx + (px - c.lx) * f + rnd(-3, 3), y: c.ly + (py - c.ly) * f + rnd(-3, 3), vx: rnd(-22, 22), vy: rnd(-22, 22), g: 0, r: c.r * rnd(0.3, 0.6), rot: 0, spin: 0, life: rnd(260, 480), at: t, col: i % 3 ? c.col : '#fff6dc', a: 0.8, add: true });
    }
    c.lx = px; c.ly = py;
    // the tail: where the head was over the last moments, drawn as one streak that thins and fades towards its end
    c.tail.push([px, py, t]);
    while (c.tail.length && t - c.tail[0][2] > 170) c.tail.shift();
    x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.strokeStyle = c.col;
    for (let i = 1; i < c.tail.length; i++) {
      const a = c.tail[i - 1], b = c.tail[i], f = i / c.tail.length;
      x.globalAlpha = 0.7 * f * f; x.lineWidth = Math.max(1, c.r * 1.5 * f);
      x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
    }
    if (k >= 1) {
      ring(c.bx, c.by, c.r * 0.6, c.r * 4.2, c.col, 3.5, 380, t);
      burst(c.bx, c.by, 6, { speed: 170, r: c.r * 0.7, col: '#fff6dc', at: t, add: true });
      if (c.done) try { c.done(); } catch (er) {}
      return true;
    }
    // the head: a bright middle in a glow of its colour
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1;
    const gr = x.createRadialGradient(px, py, 0, px, py, c.r * 2.6);
    gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.3, c.col); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(px, py, c.r * 2.6, 0, 7); x.fill();
    return false;
  }
  function clear() { parts = []; comets.length = 0; if (x) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); } }
  return { add, size, ring, burst, firework, confetti, rain, hearts, bubbles, comet, clear, PAPER, LIGHT, get busy() { return parts.length + comets.length; } };
})();
