// ===== 德州扑克的粒子特效：彩纸、金币、光圈、星星 =====
// 一张盖住整个屏幕、不挡点击的画布；有粒子时才逐帧画，没有就停。坐标用屏幕坐标（CSS 像素）。
(function (G) {
  'use strict';
  const RED = !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let cv = null, g = null, W = 0, H = 0, dpr = 1, raf = 0, last = 0;
  const P = [];
  const GOLD = ['#f7dc9a', '#fff4d6', '#e8b85c', '#d3ac63'];
  const PARTY = ['#f4ddA6', '#e8b85c', '#ff8a92', '#7fd6c2', '#8fb6ff', '#fff4d6', '#c79bff'];
  const rnd = (a, b) => a + Math.random() * (b - a);

  function size() { if (!cv) return; dpr = Math.min(2, G.devicePixelRatio || 1); W = G.innerWidth; H = G.innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  function ensure() {
    if (cv) return true;
    if (RED || !G.document || !document.body) return false;
    cv = document.createElement('canvas'); cv.id = 'fxc'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:38';
    document.body.appendChild(cv); g = cv.getContext('2d'); size();
    G.addEventListener('resize', size);
    return true;
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function star(r) { g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.14, -r * 0.14, r, 0); g.quadraticCurveTo(r * 0.14, r * 0.14, 0, r); g.quadraticCurveTo(-r * 0.14, r * 0.14, -r, 0); g.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -r); g.fill(); }
  function loop(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.t += dt;
      const k = p.t / p.life;
      if (k >= 1 || p.y > H + 40) { P.splice(i, 1); continue; }
      if (p.kind === 'ring') {
        const e = 1 - Math.pow(1 - k, 3);
        g.globalAlpha = (1 - k) * p.a; g.strokeStyle = p.c; g.lineWidth = p.w * (1 - k * 0.6);
        g.beginPath(); g.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * e, 0, 6.2832); g.stroke();
        continue;
      }
      p.vy += p.gr * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.ph += p.vp * dt;
      const fade = k > p.hold ? 1 - (k - p.hold) / (1 - p.hold) : 1;
      g.globalAlpha = Math.max(0, fade) * p.a;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      if (p.kind === 'paper') { g.scale(1, Math.cos(p.ph)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      else if (p.kind === 'coin') {
        const sx = Math.abs(Math.cos(p.ph)) * 0.86 + 0.14; g.scale(sx, 1);
        g.fillStyle = '#b9842a'; g.beginPath(); g.arc(0, 0, p.w, 0, 6.2832); g.fill();
        g.fillStyle = p.c; g.beginPath(); g.arc(0, 0, p.w * 0.82, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(-p.w * 0.25, -p.w * 0.25, p.w * 0.28, 0, 6.2832); g.fill();
      }
      else if (p.kind === 'star') { g.fillStyle = p.c; g.shadowColor = p.c; g.shadowBlur = 6; star(p.w * (0.6 + 0.4 * Math.sin(p.ph))); }
      else { g.fillStyle = p.c; g.beginPath(); g.arc(0, 0, p.w, 0, 6.2832); g.fill(); }
      g.restore();
    }
    g.globalAlpha = 1;
    if (P.length) kick(); else g.clearRect(0, 0, W, H);
  }
  function add(o) {
    P.push(Object.assign({ kind: 'dot', x: 0, y: 0, vx: 0, vy: 0, gr: 0, drag: 0, rot: 0, vr: 0, ph: 0, vp: 0, w: 3, h: 3, c: '#fff', a: 1, t: 0, life: 1, hold: 0.6, wait: 0 }, o));
    if (P.length > 700) P.splice(0, P.length - 700);
  }

  const Fx = {
    // 一把彩纸从 (x,y) 往上喷开
    confetti(x, y, o) {
      if (!ensure()) return; o = o || {};
      const n = o.n || 70, pow = o.power || 520, cols = o.colors || PARTY, ang = o.angle == null ? -Math.PI / 2 : o.angle, sp = o.spread == null ? 1.25 : o.spread;
      for (let i = 0; i < n; i++) {
        const a = ang + rnd(-sp, sp), v = pow * rnd(0.35, 1);
        add({ kind: 'paper', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 900, drag: 1.5, rot: rnd(0, 6.28), vr: rnd(-7, 7), ph: rnd(0, 6.28), vp: rnd(6, 14),
          w: rnd(5, 9), h: rnd(8, 14), c: cols[i % cols.length], life: rnd(1.5, 2.5), hold: 0.7, wait: (o.delay || 0) + Math.random() * 0.08 });
      }
      kick();
    },
    // 彩纸从屏幕上方落下来（大牌赢了）
    rain(o) {
      if (!ensure()) return; o = o || {};
      const n = o.n || 130, cols = o.colors || PARTY;
      for (let i = 0; i < n; i++) add({ kind: 'paper', x: rnd(0, W), y: rnd(-60, -10), vx: rnd(-40, 40), vy: rnd(120, 300), gr: 160, drag: 0.4, rot: rnd(0, 6.28), vr: rnd(-6, 6), ph: rnd(0, 6.28), vp: rnd(5, 12),
        w: rnd(5, 10), h: rnd(9, 15), c: cols[i % cols.length], life: rnd(2.6, 4.2), hold: 0.8, wait: (o.delay || 0) + Math.random() * (o.dur || 1.3) });
      kick();
    },
    // 金币往上喷
    coins(x, y, n, o) {
      if (!ensure()) return; o = o || {};
      for (let i = 0; i < (n || 14); i++) {
        const a = -Math.PI / 2 + rnd(-0.9, 0.9), v = rnd(240, 520) * (o.power || 1);
        add({ kind: 'coin', x: x + rnd(-6, 6), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 1150, drag: 0.5, ph: rnd(0, 6.28), vp: rnd(9, 16), w: rnd(4.5, 7), c: GOLD[i % 3], life: rnd(1.0, 1.6), hold: 0.75, wait: (o.delay || 0) + i * 0.018 });
      }
      kick();
    },
    // 一圈往外扩的光环
    ring(x, y, o) {
      if (!ensure()) return; o = o || {};
      add({ kind: 'ring', x, y, r0: o.r0 || 10, r1: o.r || 90, w: o.w || 5, c: o.color || '#f4dda6', a: o.alpha || 0.9, life: o.life || 0.7, wait: o.delay || 0 });
      kick();
    },
    // 一小把闪烁的星星和光点
    stars(x, y, n, o) {
      if (!ensure()) return; o = o || {};
      const cols = o.colors || GOLD, d = o.r || 70;
      for (let i = 0; i < (n || 12); i++) {
        const a = (i / (n || 12)) * 6.2832 + rnd(0, 0.6), v = rnd(0.6, 1.5) * d;
        add({ kind: i % 3 === 2 ? 'dot' : 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 30, drag: 2.2, rot: rnd(0, 3), vr: rnd(-2, 2), ph: rnd(0, 6.28), vp: rnd(4, 9), w: i % 3 === 2 ? rnd(1.5, 2.6) : rnd(4, 8), c: cols[i % cols.length], life: rnd(0.8, 1.3), hold: 0.3, wait: (o.delay || 0) + Math.random() * 0.1 });
      }
      kick();
    },
    clear() { P.length = 0; },
    get busy() { return P.length > 0; },
    PARTY, GOLD,
  };
  G.PkFx = Fx;
})(typeof window !== 'undefined' ? window : globalThis);
