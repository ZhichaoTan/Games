// ===== 粒子特效：盖在牌桌上的一块 canvas（火花、雨、风、花瓣、烟尘、彩纸）。只管画，不管规则 =====
// 没有粒子的时候不占用任何帧；系统设了"减少动态效果"就什么都不画。
(function (G) {
  'use strict';
  const calm = () => !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
  const MAX = 420;
  let host = null, cv = null, ctx = null, W = 0, H = 0, dpr = 1, parts = [], raf = 0, last = 0;

  function attach(root) {
    host = root;
    if (cv && cv.parentNode) cv.parentNode.removeChild(cv);
    cv = document.createElement('canvas');
    cv.className = 'fxcv';
    root.appendChild(cv);
    ctx = cv.getContext('2d');
    size();
  }
  function size() {
    if (!cv || !host) return;
    W = host.clientWidth || G.innerWidth; H = host.clientHeight || G.innerHeight;
    dpr = Math.min(2, G.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  function add(p) {
    if (!ctx || calm()) return;
    if (parts.length >= MAX) parts.shift();
    p.age = -(p.delay || 0);
    parts.push(p);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function loop(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    let n = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.age += dt;
      if (p.age < 0) { parts[n++] = p; continue; }
      if (p.age >= p.life) continue;
      const k = p.age / p.life;
      if (p.drag) { const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d; }
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
      if (p.sway) p.x += Math.sin(p.age * p.sway + p.ph) * p.swayA * dt;
      draw(p, k);
      parts[n++] = p;
    }
    parts.length = n;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (n) raf = requestAnimationFrame(loop);
  }
  function draw(p, k) {
    const fade = p.fadeIn && k < p.fadeIn ? k / p.fadeIn : k > (p.hold == null ? 0.55 : p.hold) ? Math.max(0, 1 - (k - (p.hold == null ? 0.55 : p.hold)) / (1 - (p.hold == null ? 0.55 : p.hold))) : 1;
    const a = (p.a == null ? 1 : p.a) * fade;
    if (a <= 0.004) return;
    ctx.globalAlpha = a;
    ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
    switch (p.kind) {
      case 'spark': {   // 顺着速度方向的一小段亮线
        const sp = Math.hypot(p.vx, p.vy) || 1, len = Math.min(p.len || 14, sp * 0.05);
        ctx.strokeStyle = p.c; ctx.lineWidth = p.s * (1 - k * 0.6); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / sp * len, p.y - p.vy / sp * len); ctx.stroke();
        break;
      }
      case 'line': {    // 雨丝、风线：固定方向的线
        ctx.strokeStyle = p.c; ctx.lineWidth = p.s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.lx, p.y + p.ly); ctx.stroke();
        break;
      }
      case 'streak': {  // 风线、雨丝：头亮尾淡的一道，可以带一点弯（x,y 是头，lx,ly 指向尾巴）
        const x1 = p.x + p.lx, y1 = p.y + p.ly;
        const g = ctx.createLinearGradient(p.x, p.y, x1, y1);
        g.addColorStop(0, p.c); g.addColorStop(1, p.c0);
        ctx.strokeStyle = g; ctx.lineWidth = p.s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + p.lx / 2, p.y + p.ly / 2 + (p.bend || 0), x1, y1); ctx.stroke();
        break;
      }
      case 'ring': {    // 往外扩的圈（sy 小于 1 就是压扁的，像雨点落在桌上的水纹）
        const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - k, 3));
        ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(0.5, p.s * (1 - k));
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * (p.sy || 1), 0, 0, TAU); ctx.stroke();
        break;
      }
      case 'rect': {    // 彩纸
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.age * (p.flip || 9) + p.ph));
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s * 0.7, p.s, p.s * 1.4);
        ctx.restore();
        break;
      }
      case 'petal': {   // 花瓣
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.55 + 0.45 * Math.cos(p.age * 5 + p.ph));
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.moveTo(0, -p.s); ctx.bezierCurveTo(p.s * 0.9, -p.s * 0.5, p.s * 0.7, p.s * 0.7, 0, p.s); ctx.bezierCurveTo(-p.s * 0.7, p.s * 0.7, -p.s * 0.9, -p.s * 0.5, 0, -p.s); ctx.fill();
        ctx.restore();
        break;
      }
      case 'star': {    // 四角星，会闪
        const s = p.s * (0.6 + 0.4 * Math.sin(p.age * 14 + p.ph)) * (1 - k * 0.3);
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s); ctx.quadraticCurveTo(p.x, p.y, p.x + s, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
        ctx.quadraticCurveTo(p.x, p.y, p.x - s, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s); ctx.fill();
        break;
      }
      case 'puff': {    // 一团淡淡的烟
        const r = p.s * (0.5 + k * 1.3);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, p.c); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
        break;
      }
      default: {        // 圆点
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.3, p.s * (p.shrink ? 1 - k : 1)), 0, TAU); ctx.fill();
      }
    }
  }

  // ---------- 现成的效果 ----------
  // 一把火花往四周炸开
  function burst(x, y, o) {
    o = o || {};
    const n = o.n || 18, cols = o.colors || ['#ffe9a8', '#ffd36b', '#ffb43a'];
    const a0 = o.angle == null ? 0 : o.angle, spread = o.spread == null ? TAU : o.spread;
    for (let i = 0; i < n; i++) {
      const a = a0 + (o.spread == null ? Math.random() * TAU : rnd(-spread / 2, spread / 2));
      const v = rnd(o.v0 == null ? 90 : o.v0, o.v1 == null ? 260 : o.v1);
      add({ kind: o.kind || 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g == null ? 260 : o.g, drag: o.drag == null ? 0.94 : o.drag,
        life: rnd(o.l0 || 0.45, o.l1 || 0.9), s: rnd(o.s0 || 1.6, o.s1 || 3), c: pick(cols), add: o.add !== false, len: o.len, delay: o.delay || 0, ph: Math.random() * 6, rot: Math.random() * 6, vr: rnd(-6, 6), shrink: true });
    }
  }
  function ring(x, y, o) {
    o = o || {};
    add({ kind: 'ring', x, y, vx: 0, vy: 0, life: o.life || 0.55, r0: o.r0 || 6, r1: o.r1 || 60, s: o.s || 3, sy: o.sy, c: o.c || '#ffe9a8', add: true, hold: 0.2, delay: o.delay || 0 });
  }
  // 牌落到桌上：几粒小灰尘
  function dust(x, y, r) {
    for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, v = rnd(20, 60); add({ kind: 'puff', x: x + Math.cos(a) * (r || 10) * 0.6, y: y + Math.sin(a) * (r || 10) * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, drag: 0.9, life: rnd(0.35, 0.6), s: rnd(4, 8), c: 'rgba(255,244,214,.22)', hold: 0.1 }); }
  }
  // 闪亮的小星星（自摸、金币落袋）
  function sparkle(x, y, n, o) {
    o = o || {};
    const cols = o.colors || ['#fff6cf', '#ffd36b', '#ffe9a8'];
    for (let i = 0; i < (n || 10); i++) { const a = Math.random() * TAU, d = rnd(4, o.r || 34), v = rnd(10, 46); add({ kind: 'star', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, life: rnd(0.5, 1.1), s: rnd(2.5, 5.5), c: pick(cols), add: true, ph: Math.random() * 6, delay: (o.delay || 0) + Math.random() * 0.25 }); }
  }
  // 烟花：先一圈亮光，再一把拖尾的火花
  function firework(x, y, o) {
    o = o || {};
    const cols = o.colors || ['#fff6cf', '#ffd36b', '#ff9a4d', '#ff6a3d'];
    ring(x, y, { c: cols[1], r1: o.r || 90, s: 4, delay: o.delay });
    burst(x, y, { n: o.n || 34, colors: cols, v0: 120, v1: 380, g: 220, drag: 0.93, l0: 0.6, l1: 1.2, s0: 1.6, s1: 3.2, len: 20, delay: o.delay });
    sparkle(x, y, 8, { colors: cols, r: (o.r || 90) * 0.6, delay: (o.delay || 0) + 0.15 });
  }
  // 下雨（暗杠）：斜着落下来的雨丝，桌上溅起一圈圈小水纹
  function rain(ms) {
    const n = Math.round(Math.min(110, W / 5)), dur = (ms || 1100) / 1000;
    for (let i = 0; i < n; i++) {
      const sp = rnd(760, 1150), len = rnd(16, 34), c = pick(['190,225,255', '160,205,255', '230,244,255']);
      add({ kind: 'streak', x: rnd(-40, W + 60), y: rnd(-H * 0.35, -10), vx: -sp * 0.16, vy: sp, lx: len * 0.16, ly: -len, life: (H * 1.4) / sp, s: rnd(1, 1.9), c: `rgba(${c},.8)`, c0: `rgba(${c},0)`, delay: Math.random() * dur, hold: 0.8, fadeIn: 0.08 });
    }
    for (let i = 0; i < 16; i++) ring(rnd(W * 0.08, W * 0.92), rnd(H * 0.22, H * 0.86), { c: 'rgba(200,230,255,.55)', r0: 1, r1: rnd(7, 14), s: 1.6, sy: 0.42, life: 0.5, delay: 0.25 + Math.random() * (dur + 0.3) });
  }
  // 刮风（明杠、补杠）：一道道横着扫过去的风线，dir = 1 往右，-1 往左
  function wind(dir, ms) {
    const d = dir < 0 ? -1 : 1, n = Math.round(Math.min(40, H / 19)), dur = (ms || 900) / 1000;
    for (let i = 0; i < n; i++) {
      const sp = rnd(900, 1500), len = rnd(70, 190), c = pick(['225,255,238', '255,255,255', '195,242,218']);
      add({ kind: 'streak', x: d > 0 ? rnd(-W * 0.4, -20) : rnd(W + 20, W * 1.4), y: rnd(H * 0.08, H * 0.92), vx: d * sp, vy: rnd(-26, 26), lx: -d * len, ly: rnd(-5, 5), bend: rnd(-7, 7), life: (W * 1.9) / sp, s: rnd(1.2, 2.8), c: `rgba(${c},.62)`, c0: `rgba(${c},0)`, delay: Math.random() * dur, hold: 0.7, fadeIn: 0.1 });
    }
    // 跟着风飘的几片叶子
    for (let i = 0; i < 9; i++) add({ kind: 'petal', x: d > 0 ? rnd(-60, -10) : rnd(W + 10, W + 60), y: rnd(H * 0.15, H * 0.85), vx: d * rnd(420, 700), vy: rnd(-60, 60), g: 30, life: rnd(1.2, 1.9), s: rnd(3.5, 6), c: pick(['#9fe6bf', '#d6f7c8', '#7fd6a4']), rot: Math.random() * 6, vr: rnd(-8, 8), ph: Math.random() * 6, delay: Math.random() * dur, hold: 0.75 });
  }
  // 花瓣（杠上开花、送花）
  function petals(x, y, n, o) {
    o = o || {};
    const cols = o.colors || ['#ffc2d6', '#ff9dbb', '#ffe1ea', '#ff7fa8'];
    for (let i = 0; i < (n || 26); i++) { const a = Math.random() * TAU, v = rnd(60, 250); add({ kind: 'petal', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 150, drag: 0.95, life: rnd(1.1, 2), s: rnd(3.5, 6.5), c: pick(cols), rot: Math.random() * 6, vr: rnd(-5, 5), ph: Math.random() * 6, sway: rnd(2, 4), swayA: rnd(20, 50), delay: o.delay || 0, hold: 0.7 }); }
  }
  // 彩纸从上面落下来
  function confetti(n, o) {
    o = o || {};
    const cols = o.colors || ['#ffd36b', '#ff8a5c', '#50d69c', '#6fb6ff', '#fff4dc', '#e0503f'];
    for (let i = 0; i < (n || 60); i++) add({ kind: i % 5 === 0 ? 'dot' : 'rect', x: rnd(0, W), y: rnd(-60, -8), vx: rnd(-50, 50), vy: rnd(160, 380), g: 120, drag: 0.992, life: rnd(2, 3.4), s: i % 5 === 0 ? rnd(2.4, 4) : rnd(5, 9), c: pick(cols), rot: Math.random() * 6, vr: rnd(-7, 7), ph: Math.random() * 6, flip: rnd(6, 12), sway: rnd(2, 5), swayA: rnd(20, 60), delay: Math.random() * 0.5, hold: 0.85 });
  }
  // 溅开的一摊（番茄）
  function splat(x, y, cols) {
    burst(x, y, { n: 22, colors: cols || ['#ff5a45', '#e23b2e', '#ff8a70'], kind: 'dot', v0: 60, v1: 300, g: 620, drag: 0.92, l0: 0.5, l1: 1, s0: 2, s1: 5.5, add: false });
  }
  function clear() { parts.length = 0; if (ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); } }

  G.MJFx = { attach, size, burst, ring, dust, sparkle, firework, rain, wind, petals, confetti, splat, clear, calm, get count() { return parts.length; } };
})(typeof window !== 'undefined' ? window : globalThis);
