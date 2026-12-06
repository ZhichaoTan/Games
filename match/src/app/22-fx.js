// ===== effects on the board: soft light, sparks and smoke, the specials going off, points, and the pieces flying up to their goal =====
// Everything here is for the eye only. It reads the picture's clock (V.clock), never the game's, and it may run on a little
// after the step that started it has ended.
const NIGHT = () => A.theme !== 'pal';
const rnd = (a, b) => a + Math.random() * (b - a);
// sparks show best in crisp white and luminous gold on dark crystal/night boards, warmer gold on the light meadow
const SPK = () => (NIGHT() ? ['#ffffff', '#fff099', '#ffd24a'] : ['#ffc533', '#ffa62e', '#ffffff']);

// ---------- soft light ----------
// a round blur of one colour, drawn once and stretched to any size
const glowCache = new Map();
function glowOf(col) {
  let g = glowCache.get(col);
  if (g) return g;
  const n = 96;
  g = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n });
  const x = g.getContext('2d'), gr = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.22, 'rgba(0,0,0,.66)'); gr.addColorStop(0.55, 'rgba(0,0,0,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, n, n);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, n, n);
  if (glowCache.size > 80) glowCache.clear();
  glowCache.set(col, g);
  return g;
}
// add: draw it as light, brightening what is under it. That is right at night; on the light meadow it would wash out to
// white, so there the colour is laid over instead (the default follows the look).
function drawGlow(x, col, px, py, r, alpha, add) {
  if (!(alpha > 0.004) || !(r > 0.5)) return;
  const pa = x.globalAlpha;
  x.globalAlpha = pa * Math.min(1, alpha);
  if (add == null ? NIGHT() : add) x.globalCompositeOperation = 'lighter';
  x.drawImage(glowOf(col), px - r, py - r, 2 * r, 2 * r);
  x.globalAlpha = pa; x.globalCompositeOperation = 'source-over';
}
// the board's tray as a clip, so beams and rockets stay on it
function boardClip(x) { const c = R.c; x.beginPath(); rrect(x, R.bx - c * 0.14, R.by - c * 0.14, c * V.W + c * 0.28, c * V.H + c * 0.28, c * 0.34); x.clip(); }

// ---------- sparks, smoke, shards and paper ----------
// one particle: x, y, vx, vy (px per ms), g gravity (px per ms²), drag (share of its speed lost per ms), max life in ms,
// size in px, col, kind, rot and vr (turning), grow (smoke and rings), a (opacity), delay (ms before it shows)
const PART_MAX = 640;
function part(p) {
  if (V.parts.length >= PART_MAX) return;
  p.life = -(p.delay || 0);
  if (p.rot == null) p.rot = Math.random() * 6.283;
  if (p.vr == null) p.vr = 0;
  if (p.a == null) p.a = 1;
  if (p.g == null) p.g = 0;
  if (p.drag == null) p.drag = 0;
  V.parts.push(p);
}
// n particles thrown out from a point. o: kind, col (one colour or a list), sp speed in cells per second, size in cells,
// life in ms, g gravity in cells per second², drag, up (a kick upwards, cells per second), arc [from, to], r0 the radius
// they start on (cells), grow, a, delay
function spray(px, py, n, o) {
  const c = R.c;
  for (let k = 0; k < n; k++) {
    const an = o.arc ? rnd(o.arc[0], o.arc[1]) : Math.random() * 6.283, sp = (o.sp == null ? 3 : o.sp) * c / 1000 * rnd(0.4, 1.15), r0 = (o.r0 == null ? 0.14 : o.r0) * c;
    part({
      x: px + Math.cos(an) * r0, y: py + Math.sin(an) * r0, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - (o.up || 0) * c / 1000,
      g: (o.g == null ? 6 : o.g) * c / 1e6, drag: o.drag == null ? 0.0022 : o.drag, max: (o.life || 520) * rnd(0.7, 1.25), size: (o.size || 0.07) * c * rnd(0.7, 1.3),
      col: Array.isArray(o.col) ? o.col[(Math.random() * o.col.length) | 0] : o.col, kind: o.kind || 'dot', vr: rnd(-0.012, 0.012), grow: o.grow || 0, a: o.a == null ? 1 : o.a, delay: o.delay || 0,
    });
  }
}
function star4(x, px, py, s, rot) {
  x.beginPath();
  for (let j = 0; j < 8; j++) { const r = j % 2 ? s * 0.32 : s, an = rot + j * Math.PI / 4; x.lineTo(px + Math.cos(an) * r, py + Math.sin(an) * r); }
  x.closePath(); x.fill();
}
function heart(x, px, py, s) {
  x.beginPath(); x.moveTo(px, py + s * 0.9);
  x.bezierCurveTo(px - s * 1.5, py - s * 0.1, px - s * 0.75, py - s * 1.25, px, py - s * 0.45);
  x.bezierCurveTo(px + s * 0.75, py - s * 1.25, px + s * 1.5, py - s * 0.1, px, py + s * 0.9);
  x.fill();
}

// ---------- what the pieces and obstacles throw off ----------
// a piece pops: a soft cloud in its colour, a few drops flying out, a ring and a glint
function popBurst(v, lite) {
  const c = R.c, px = R.bx + (v.x + 0.5) * c, py = R.by + (v.y + 0.5) * c;
  if (v.k !== 0) { spray(px, py, lite ? 5 : 10, { kind: 'star', col: SPK(), sp: 4.8, size: 0.095, life: 500, g: 2 }); return; }
  const col = A.COL[v.c].k, ck = A.theme === 'ck';
  spray(px, py, lite ? 4 : (ck ? 9 : 6), { kind: 'dot', col: ck ? [col, col, '#ffffff'] : col, sp: ck ? 5.6 : 4.4, size: ck ? 0.1 : 0.085, life: 450, g: 13, up: 1.5 });
  if (lite) return;
  if (ck) {
    part({ x: px, y: py, vx: 0, vy: 0, max: 220, size: c * 0.88, col, kind: 'glow', a: 0.85 });
    part({ x: px, y: py, vx: 0, vy: 0, max: 240, size: c * 0.48, col: '#ffffff', kind: 'ring', grow: 1.35, a: 0.95 });
    part({ x: px, y: py, vx: 0, vy: 0, max: 340, size: c * 0.62, col, kind: 'ring', grow: 1.4, a: 0.9, delay: 28 });
    spray(px, py, 4, { kind: 'star', col: ['#ffffff', '#ffe98a', col], sp: 3.8, size: 0.095, life: 460, g: -0.5, r0: 0.18 });
    if (Math.random() < 0.45) part({ x: px, y: py - c * 0.08, vx: rnd(-0.3, 0.3) * c * 0.001, vy: -c * 0.0014, max: 520, size: c * 0.13, col: '#ff7aa8', kind: 'heart' });
  } else {
    part({ x: px, y: py, vx: 0, vy: 0, max: 300, size: c * 0.52, col: NIGHT() ? '#ffffff' : col, kind: 'ring', grow: 1, a: 0.85 });
    spray(px, py, 2, { kind: 'star', col: '#ffffff', sp: 2.6, size: 0.075, life: 420, g: 0 });
  }
  part({ x: px, y: py, vx: 0, vy: -c * 0.0002, max: 380, size: c * 0.52, col, kind: 'smoke', grow: 0.75, a: NIGHT() ? 0.45 : 0.5 });
}
function sparkle(cell, col, n) { const [px, py] = pxOf(cell); spray(px, py, n, { kind: 'star', col: col || SPK(), sp: 3.2, size: 0.085, life: 520, g: 0, r0: 0.25 }); }
// one glint that stays where it is
function twinkle(px, py, col) { part({ x: px, y: py, vx: 0, vy: 0, max: 460, size: R.c * 0.075, col: col || '#fff', kind: 'star', vr: 0.004 }); }
// a little dust to both sides as a piece lands
function dust(cell) {
  const [px, py] = pxOf(cell), c = R.c, col = NIGHT() ? '#e9e4ff' : '#c9a887';
  for (const s of [-1, 1]) part({ x: px + s * c * 0.2, y: py + c * 0.4, vx: s * c * 0.0011 * rnd(0.6, 1.2), vy: -c * 0.0002, drag: 0.005, max: 300, size: c * 0.17, col, kind: 'smoke', grow: 1.1, a: NIGHT() ? 0.2 : 0.34 });
}
// two pieces bump heads in a swap that does nothing
function bump(px, py) {
  spray(px, py, 5, { kind: 'spark', col: NIGHT() ? '#ffffff' : '#ff9d2e', sp: 3.4, size: 0.045, life: 240, g: 0, r0: 0.05 });
  part({ x: px, y: py, vx: 0, vy: 0, max: 240, size: R.c * 0.3, col: NIGHT() ? '#ffffff' : '#ff9d2e', kind: 'ring', grow: 0.8, a: 0.8 });
}
function coinBurst(cell) {
  const [px, py] = pxOf(cell), c = R.c;
  spray(px, py, 9, { kind: 'star', col: ['#fff6c4', '#ffd24a', '#ffb52e'], sp: 3.6, size: 0.1, life: 620, g: -1.5, up: 1 });
  part({ x: px, y: py, vx: 0, vy: 0, max: 380, size: c * 0.6, col: '#ffd24a', kind: 'ring', grow: 1.1 });
}
// a cage comes down over a piece
function cageLand(i) {
  const [px, py] = pxOf(i), c = R.c;
  V.kick[i] = V.clock; V.shake = Math.max(V.shake, 5);
  for (const s of [-1, 1]) part({ x: px + s * c * 0.36, y: py + c * 0.42, vx: s * c * 0.0014, vy: -c * 0.0003, drag: 0.005, max: 340, size: c * 0.2, col: NIGHT() ? '#e9e4ff' : '#c9a887', kind: 'smoke', grow: 1.2, a: 0.34 });
  spray(px, py + c * 0.3, 4, { kind: 'stick', col: ['#8ed46a', '#5fae4f'], sp: 2.6, size: 0.05, life: 420, g: 12, up: 2.2 });
}
// bamboo splinters and bits of the rope
function cageBreak(i) {
  const [px, py] = pxOf(i);
  spray(px, py, 9, { kind: 'stick', col: ['#a8e07a', '#6cbf4a', '#3f8a2f', '#d9b06a'], sp: 5, size: 0.085, life: 640, g: 15, up: 2.4, r0: 0.22 });
  spray(px, py, 4, { kind: 'shard', col: ['#c6f0a4', '#8ed46a'], sp: 3.4, size: 0.06, life: 520, g: 10, up: 1.6 });
  part({ x: px, y: py, vx: 0, vy: 0, max: 300, size: R.c * 0.55, col: '#c6f0a4', kind: 'ring', grow: 1, a: 0.8 });
}
// wrapping paper and ribbon; the box that is left gives a shake
function boxBreak(i, was, now) {
  const [px, py] = pxOf(i), c = R.c;
  const col = was >= 3 ? ['#ff7a6a', '#e0382f', '#ffe27a'] : was === 2 ? ['#ffe08a', '#f5b13d', '#ff6a5a'] : ['#fff1d6', '#e9cfa0', '#a0754a'];
  spray(px, py, now ? 9 : 14, { kind: 'paper', col, sp: now ? 4.6 : 5.6, size: 0.085, life: 820, g: 15, up: 3, drag: 0.003, r0: 0.25 });
  if (now) V.kick[i] = V.clock;
  else { spray(px, py, 5, { kind: 'star', col: SPK(), sp: 3.4, size: 0.09, life: 520, g: 0 }); part({ x: px, y: py, vx: 0, vy: 0, max: 320, size: c * 0.6, col: '#ffe9a8', kind: 'ring', grow: 1 }); }
}
// splinters of ice and a glint or two
function frostBreak(i, left) {
  const [px, py] = pxOf(i), c = R.c;
  spray(px, py, left ? 6 : 9, { kind: 'shard', col: ['#ffffff', '#d7ecff', '#a9d4f7'], sp: 4.2, size: 0.075, life: 520, g: 12, up: 1.6, r0: 0.25 });
  spray(px, py, 2, { kind: 'star', col: '#ffffff', sp: 1.6, size: 0.07, life: 420, g: 0, r0: 0.3 });
  if (!left) part({ x: px, y: py, vx: 0, vy: 0, max: 300, size: c * 0.55, col: '#d7ecff', kind: 'ring', grow: 1, a: 0.9 });
}
// the wind that whirls the pieces round when the board is shuffled
function swirl(T0, d) { V.fx.push({ k: 'swirl', t0: T0, d: Math.max(300, d / (V.spd || 1)) }); }

// ---------- the chain counter on the board's corner ----------
let chainT = 0;
function chainShow(n) {
  const el = $('chain'); if (!el) return;
  clearTimeout(chainT);
  if (!(n >= 2)) { el.classList.remove('on'); V.chain = 0; return; }
  V.chain = n;
  el.innerHTML = `<span>${esc(T('chain'))}</span><b class="num">×${n}</b>`;
  el.dataset.lv = n >= 6 ? 3 : n >= 4 ? 2 : 1;
  el.classList.add('on');
  bumpEl(el, 'bump');
  chainT = setTimeout(() => el.classList.remove('on'), 1500);
}

// ---------- the specials ----------
// an effect of the game's step ph, begun at T0 on the picture's clock
function addFx(f, T0, ph) {
  const c = R.c, [px, py] = pxOf(f.i), real = ph.d / (V.spd || 1);
  if (f.k === 'row' || f.k === 'col') {
    V.fx.push({ k: f.k, i: f.i, w: f.w || 1, t0: T0, d: 520 });
    V.shake = Math.max(V.shake, f.w === 3 ? 9 : 4.5);
    spray(px, py, 7, { kind: 'star', col: SPK(), sp: 4, size: 0.09, life: 460, g: 0 });
  } else if (f.k === 'boom') {
    const big = f.r >= 3;
    V.fx.push({ k: 'boom', i: f.i, r: f.r, t0: T0, d: 560 });
    V.pushes.push({ x: cx(f.i), y: cy(f.i), r: f.r + 2.4, amp: 0.15 + 0.05 * f.r, t0: T0, d: 430 });
    V.shake = Math.max(V.shake, 6 + f.r * 2.6);
    spray(px, py, big ? 24 : 15, { kind: 'spark', col: ['#fff3b0', '#ffd24a', '#ff9d2e'], sp: 8 + f.r * 2.4, size: 0.055, life: 420, g: 3, drag: 0.004 });
    spray(px, py, big ? 22 : 13, { kind: 'paper', col: ['#e8382f', '#ff6a4f', '#ffd24a', '#c9261f'], sp: 4.6 + f.r * 1.6, size: 0.075, life: 900, g: 16, drag: 0.003, up: 2.5 });
    spray(px, py, big ? 7 : 4, { kind: 'smoke', col: NIGHT() ? '#fff1dc' : '#bfa894', sp: 1.4 + f.r * 0.5, size: 0.44, life: 760, g: -1.5, grow: 1.5, a: 0.3, drag: 0.003 });
    SND.vibrate(big ? [30, 30, 50] : 25);
  } else if (f.k === 'pop') {
    V.fx.push({ k: 'ring', i: f.i, t0: T0, d: 400 });
    spray(px, py, 8, { kind: 'dot', col: ['#ffd27a', '#ffb347', '#fff3b0'], sp: 3.4, size: 0.06, life: 520, g: -2 });
  } else if (f.k === 'fly') {
    // several lanterns from one cell leave one after another, to different sides
    const n = ph.fx.filter(q => q.k === 'fly' && q.i === f.i).indexOf(f), side = (n % 2 ? 1 : -1) * (Math.random() < 0.5 ? 1 : -1);
    V.fx.push({ k: 'fly', i: f.i, to: f.to, carry: f.carry, t0: T0 + n * 55, d: Math.max(220, real - n * 55 - 12), bend: side * (0.45 + n * 0.3) });
  } else if (f.k === 'rays') {
    V.fx.push({ k: 'rays', i: f.i, cells: f.cells, col: f.color, t0: T0, d: Math.max(real, 640) });
    V.dim = 1;
  } else if (f.k === 'conv') {
    V.fx.push({ k: 'rays', i: f.i, cells: f.cells.map(q => q[0]), col: -1, t0: T0, d: Math.max(real, 640) });
    V.dim = 1;
    // each piece turns into its special as the spark reaches it (and by the end of the step at the latest)
    for (const [cell, p, oldId] of f.cells) V.fx.push({ k: 'conv', i: cell, p, oldId, t0: T0 + Math.min(rayTime(f.i, cell), Math.max(0, real - 40)), d: 1, ph });
  } else if (f.k === 'flash') {
    V.fx.push({ k: 'nova', i: f.i, t0: T0, d: 640 });
    V.flash = 1; V.shake = Math.max(V.shake, 16); V.dim = 1;
    const mx = R.bx + c * V.W / 2, my = R.by + c * V.H / 2;
    spray(mx, my, 44, { kind: 'star', col: A.COL.map(q => q.k).concat('#ffffff'), sp: 11, size: 0.11, life: 900, g: 4, drag: 0.0028 });
    spray(mx, my, 28, { kind: 'spark', col: ['#fff3b0', '#ffd24a'], sp: 15, size: 0.06, life: 520, g: 2, drag: 0.004 });
    SND.vibrate([40, 30, 70]);
  } else if (f.k === 'ham') {
    V.fx.push({ k: 'ham', i: f.i, t0: T0, d: HAM_HIT + 340 });
  }
}
// a piece becomes the special a firework turned it into
function convNow(f) {
  if (f.done) return;
  f.done = true;
  const old = V.pcs.get(f.oldId); if (old) old.gone = true;
  const v = newVp(f.p, cx(f.i), cy(f.i)); v.born = V.clock; v.bd = 240; v.s = 0;
  V.cell[f.i] = f.p.id;
  V.fx.push({ k: 'made', i: f.i, t0: V.clock, d: 360 });
  sparkle(f.i, null, 4);
}
// a step is over: whatever it still had to turn, turns now
function convFlush(ph) { for (const f of V.fx) if (f.k === 'conv' && !f.done && f.ph === ph) convNow(f); }

function drawFx(x, t) {
  const c = R.c, d = DPR, night = NIGHT();
  let n = 0;
  for (let q = 0; q < V.fx.length; q++) { const f = V.fx[q]; if (t < f.t0 + f.d + 40) V.fx[n++] = f; else if (f.k === 'conv') convNow(f); }
  V.fx.length = n;
  x.lineCap = 'round';
  for (let q = 0; q < V.fx.length; q++) {
    const f = V.fx[q], e = t - f.t0; if (e < 0) continue;
    const k = Math.min(1, e / f.d);
    let px = 0, py = 0;
    if (f.i != null) { px = R.bx + (cx(f.i) + 0.5) * c; py = R.by + (cy(f.i) + 0.5) * c; }
    if (f.k === 'row' || f.k === 'col') {
      // two rocket heads leave the cell, one each way, a cell every 22 ms (the pieces go as they pass: see hitDelay)
      const horiz = f.k === 'row', span = (horiz ? V.W : V.H) + 1, head = e / 22, reach = Math.min(head, span) * c;
      const fade = 1 - clamp((e - 170) / (f.d - 170), 0, 1), lines = f.w === 3 ? [-1, 0, 1] : [0];
      x.save(); boardClip(x);
      for (const o of lines) {
        x.save(); x.translate(px + (horiz ? 0 : o * c), py + (horiz ? o * c : 0)); if (!horiz) x.rotate(Math.PI / 2);
        const hw = c * (0.26 + 0.26 * fade) * (1 + 0.12 * Math.sin(e / 24 + o));
        const gr = x.createLinearGradient(0, -hw, 0, hw);
        gr.addColorStop(0, 'rgba(255,110,40,0)'); gr.addColorStop(0.3, `rgba(255,160,60,${0.6 * fade})`); gr.addColorStop(0.5, `rgba(255,232,160,${0.96 * fade})`); gr.addColorStop(0.7, `rgba(255,160,60,${0.6 * fade})`); gr.addColorStop(1, 'rgba(255,110,40,0)');
        if (night) x.globalCompositeOperation = 'lighter';
        x.fillStyle = gr; x.fillRect(-reach, -hw, reach * 2, hw * 2);
        x.globalCompositeOperation = 'source-over';
        const cw = c * 0.13 * fade;
        if (cw > 0.4) { x.fillStyle = `rgba(255,255,255,${0.95 * fade})`; x.beginPath(); rrect(x, -reach, -cw / 2, reach * 2, cw, cw / 2); x.fill(); }
        if (head < span) {
          const rk = A.img('rk', 0, '', Math.round(c * d)), s = c * (1 + 2 * A.PAD);
          for (const dir of [1, -1]) {
            x.save(); x.scale(dir, 1); x.translate(reach, 0);
            const fl = c * (0.6 + 0.3 * Math.random()), fg = x.createLinearGradient(-c * 0.2, 0, -c * 0.2 - fl, 0);
            fg.addColorStop(0, 'rgba(255,255,225,.95)'); fg.addColorStop(0.4, 'rgba(255,190,60,.85)'); fg.addColorStop(1, 'rgba(255,90,30,0)');
            x.fillStyle = fg; x.beginPath(); x.moveTo(-c * 0.16, -c * 0.14); x.quadraticCurveTo(-c * 0.2 - fl * 0.6, -c * 0.11, -c * 0.2 - fl, 0); x.quadraticCurveTo(-c * 0.2 - fl * 0.6, c * 0.11, -c * 0.16, c * 0.14); x.closePath(); x.fill();
            x.drawImage(rk, -s / 2, -s / 2, s, s);
            x.restore();
          }
        }
        x.restore();
      }
      x.restore();
      // sparks shaken off along the line
      if (fade > 0.3) for (let s2 = 0; s2 < 2; s2++) {
        const o = lines[(Math.random() * lines.length) | 0], along = (Math.random() * 2 - 1) * reach;
        const sx = px + (horiz ? along : o * c), sy = py + (horiz ? o * c : along);
        if (sx < R.bx || sx > R.bx + c * V.W || sy < R.by || sy > R.by + c * V.H) continue;
        part({ x: sx + rnd(-0.1, 0.1) * c, y: sy + rnd(-0.1, 0.1) * c, vx: rnd(-1, 1) * c * 0.0007, vy: rnd(-1, 1) * c * 0.0007 - (horiz ? c * 0.0006 : 0), max: rnd(260, 480), size: c * rnd(0.05, 0.09), col: SPK()[(Math.random() * 3) | 0], kind: 'star', vr: 0.01 });
      }
    } else if (f.k === 'boom') {
      const R1 = (f.r + 0.7) * c;
      // the flash, with the jagged edge of a bang
      if (e < 170) {
        const q2 = e / 170, ro = R1 * (0.35 + 0.6 * easeOut(q2));
        drawGlow(x, '#fff6d0', px, py, c * (0.9 + 2.4 * q2), 1 - q2, true);
        x.globalAlpha = 0.9 * (1 - q2); x.fillStyle = '#fff3c4'; x.beginPath();
        for (let j = 0; j < 20; j++) { const r = j % 2 ? ro * 0.55 : ro, an = j * Math.PI / 10 + f.i; x.lineTo(px + Math.cos(an) * r, py + Math.sin(an) * r); }
        x.closePath(); x.fill(); x.globalAlpha = 1;
      }
      // the ball of fire
      const k1 = clamp(e / 280, 0, 1);
      if (k1 < 1) drawGlow(x, '#ffb347', px, py, R1 * (0.4 + 0.8 * easeOut(k1)), 0.85 * (1 - k1));
      // the shock: one sharp ring, a slower warm one behind it
      const k2 = clamp(e / 380, 0, 1);
      if (k2 < 1) { x.strokeStyle = `rgba(255,250,225,${0.95 * (1 - k2)})`; x.lineWidth = c * 0.2 * (1 - k2) + 1; x.beginPath(); x.arc(px, py, R1 * easeOut(k2), 0, 7); x.stroke(); }
      const k3 = clamp((e - 70) / 440, 0, 1);
      if (k3 > 0 && k3 < 1) { x.strokeStyle = `rgba(255,150,70,${0.7 * (1 - k3)})`; x.lineWidth = c * 0.1 * (1 - k3) + 1; x.beginPath(); x.arc(px, py, R1 * 0.82 * easeOut(k3), 0, 7); x.stroke(); }
    } else if (f.k === 'ring') {
      // a lantern lifting off: a warm puff over its cell and the four beside it
      const eo = easeOut(k), fade = 1 - k;
      drawGlow(x, '#ffb347', px, py, c * (0.9 + 1.2 * eo), 0.8 * fade);
      x.fillStyle = `rgba(255,222,150,${0.75 * fade})`;
      const len = c * (0.5 + 1.05 * eo), wd = c * 0.34 * fade;
      if (wd > 0.5) { x.beginPath(); rrect(x, px - len, py - wd / 2, len * 2, wd, wd / 2); x.fill(); x.beginPath(); rrect(x, px - wd / 2, py - len, wd, len * 2, wd / 2); x.fill(); }
      x.strokeStyle = `rgba(255,236,190,${0.9 * fade})`; x.lineWidth = c * 0.09 * fade + 0.6; x.beginPath(); x.arc(px, py, c * (0.3 + 1.2 * eo), 0, 7); x.stroke();
    } else if (f.k === 'fly') {
      // a lantern rises from its cell, drifts across and comes down where it is going
      const tx = R.bx + (cx(f.to) + 0.5) * c, ty = R.by + (cy(f.to) + 0.5) * c, kk = ease(k), dist = Math.hypot(tx - px, ty - py) / c;
      const mx = (px + tx) / 2 + f.bend * c, my = Math.min(py, ty) - c * (1.1 + 0.16 * dist), u = 1 - kk;
      const fx = u * u * px + 2 * u * kk * mx + kk * kk * tx, fy = u * u * py + 2 * u * kk * my + kk * kk * ty;
      const up = Math.sin(kk * Math.PI), sc = 0.9 + 0.36 * up, sway = Math.sin(t / 110 + f.i) * 0.16 * up, s = c * sc * (1 + 2 * A.PAD);
      drawGlow(x, '#ffb347', fx, fy + c * 0.1, c * (0.85 + 0.5 * up), 0.42);
      x.save(); x.translate(fx, fy); x.rotate(sway);
      if (f.carry) {
        const cs = c * 0.62 * (1 + 2 * A.PAD), ci = A.img(f.carry, 0, '', Math.round(c * d * 0.62));
        x.strokeStyle = 'rgba(120,80,40,.75)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, c * 0.3 * sc); x.lineTo(0, c * 0.5 * sc); x.stroke();
        x.save(); x.translate(0, c * 0.62 * sc); x.rotate(-sway * 1.6); x.drawImage(ci, -cs / 2, -cs / 2, cs, cs); x.restore();
      }
      x.drawImage(A.img(4, 0, '', Math.round(c * d)), -s / 2, -s / 2, s, s);
      x.restore();
      if (k < 1 && Math.random() < 0.55) part({ x: fx + rnd(-0.2, 0.2) * c, y: fy + c * 0.36, vx: 0, vy: c * 0.0004, max: 420, size: c * 0.045, col: '#ffcf7a', kind: 'dot', a: 0.9 });
      if (k >= 1 && !f.done) {
        f.done = true;
        spray(tx, ty, 9, { kind: 'dot', col: ['#ffd27a', '#ffb347', '#fff3b0'], sp: 4, size: 0.065, life: 460, g: 5 });
        part({ x: tx, y: ty, vx: 0, vy: 0, max: 320, size: c * 0.6, col: '#ffd9a0', kind: 'ring', grow: 1.1 });
        V.shake = Math.max(V.shake, 3.5);
      }
    } else if (f.k === 'rays') {
      // a firework: the shell winds up, bursts, and a spark runs to every piece it takes (they go as it arrives: see rayTime)
      const WIND = 120;
      if (e < f.d * 0.7) V.dim = Math.max(V.dim, 0.85);
      if (e < WIND) {
        const q2 = e / WIND, s = c * (1 + 2 * A.PAD) * (1 + 0.3 * q2 * q2);
        drawGlow(x, '#fff3b0', px, py, c * (0.7 + 0.9 * q2), 0.45 + 0.5 * q2, true);
        x.save(); x.translate(px, py); x.rotate(q2 * q2 * 2.6); x.drawImage(A.img(5, 0, '', Math.round(c * d)), -s / 2, -s / 2, s, s); x.restore();
      } else {
        const b = e - WIND, one = f.col >= 0 ? A.COL[f.col].k : null;
        if (!f.burst) {
          f.burst = true; f.hit = [];
          spray(px, py, 18, { kind: 'spark', col: one ? [one, '#ffffff'] : A.COL.map(q2 => q2.k), sp: 9, size: 0.06, life: 520, g: 4, drag: 0.004 });
          spray(px, py, 8, { kind: 'star', col: SPK(), sp: 5, size: 0.1, life: 620, g: 2 });
          V.shake = Math.max(V.shake, 5);
        }
        if (b < 220) drawGlow(x, '#ffffff', px, py, c * (1 + 2.4 * b / 220), 1 - b / 220, true);
        for (let n2 = 0; n2 < f.cells.length; n2++) {
          const cell = f.cells[n2], tx = R.bx + (cx(cell) + 0.5) * c, ty = R.by + (cy(cell) + 0.5) * c;
          const arrive = Math.min(Math.hypot(cx(cell) - cx(f.i), cy(cell) - cy(f.i)) * 25, 200), col = one || A.COL[n2 % 6].k;
          const hk = arrive > 0 ? clamp(b / arrive, 0, 1) : 1, tk = arrive > 0 ? clamp((b - 130) / arrive, 0, 1) : 1;
          if (tk < 1 && arrive > 0) {
            const hx = px + (tx - px) * hk, hy = py + (ty - py) * hk, qx = px + (tx - px) * tk, qy = py + (ty - py) * tk;
            const g2 = x.createLinearGradient(qx, qy, hx, hy); g2.addColorStop(0, col + '00'); g2.addColorStop(1, col);
            x.strokeStyle = g2; x.lineWidth = c * 0.12; x.beginPath(); x.moveTo(qx, qy); x.lineTo(hx, hy); x.stroke();
            x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = c * 0.04; x.beginPath(); x.moveTo(qx + (hx - qx) * 0.55, qy + (hy - qy) * 0.55); x.lineTo(hx, hy); x.stroke();
            drawGlow(x, col, hx, hy, c * 0.36, 0.95, true);
            x.fillStyle = '#fff'; x.beginPath(); x.arc(hx, hy, c * 0.06, 0, 7); x.fill();
          }
          if (hk >= 1 && !f.hit[n2]) {
            f.hit[n2] = 1;
            part({ x: tx, y: ty, vx: 0, vy: 0, max: 300, size: c * 0.5, col, kind: 'ring', grow: 0.9 });
            part({ x: tx, y: ty, vx: 0, vy: 0, max: 380, size: c * 0.13, col: '#ffffff', kind: 'star', vr: 0.006 });
          }
        }
      }
    } else if (f.k === 'conv') {
      convNow(f);
    } else if (f.k === 'nova') {
      // two fireworks together: light floods out from the middle of the board
      const mx = R.bx + c * V.W / 2, my = R.by + c * V.H / 2, rr = Math.hypot(V.W, V.H) * c * 0.62 * easeOut(k), fade = 1 - k;
      if (e < f.d * 0.6) V.dim = Math.max(V.dim, 0.9);
      drawGlow(x, '#fff3b0', mx, my, rr * 1.25, 0.8 * fade, true);
      x.strokeStyle = `rgba(255,255,255,${0.95 * fade})`; x.lineWidth = c * 0.5 * fade + 1; x.beginPath(); x.arc(mx, my, rr, 0, 7); x.stroke();
      x.strokeStyle = `rgba(255,214,120,${0.7 * fade})`; x.lineWidth = c * 0.22 * fade + 1; x.beginPath(); x.arc(mx, my, rr * 0.7, 0, 7); x.stroke();
    } else if (f.k === 'ham') {
      // the mallet swings down from the right, lies flat as it lands, and bounces up again
      const s = c * 1.5, hk = clamp(e / HAM_HIT, 0, 1);
      const ang = e < HAM_HIT ? -0.3 - 1.27 * hk * hk : -1.57 + 0.55 * easeOut((e - HAM_HIT) / 220);
      const a = e < 50 ? e / 50 : e > f.d - 140 ? Math.max(0, (f.d - e) / 140) : 1;
      x.save(); x.globalAlpha = a; x.translate(px + s * 0.67, py - c * 0.28); x.rotate(ang);
      x.drawImage(A.img('ham', 0, '', Math.round(s * d)), -s * (A.PAD + 0.5), -s * (A.PAD + 0.94), s * (1 + 2 * A.PAD), s * (1 + 2 * A.PAD));
      x.restore();
      if (e >= HAM_HIT && !f.hit) {
        f.hit = true;
        V.shake = Math.max(V.shake, 8); SND.vibrate(22);
        part({ x: px, y: py, vx: 0, vy: 0, max: 340, size: c * 0.75, col: '#ffffff', kind: 'ring', grow: 1.1 });
        spray(px, py + c * 0.1, 10, { kind: 'spark', col: SPK(), sp: 6, size: 0.05, life: 320, g: 4, drag: 0.004 });
        spray(px, py, 5, { kind: 'star', col: SPK(), sp: 3.4, size: 0.1, life: 480, g: 0 });
      }
    } else if (f.k === 'made') {
      // a new special: a ring of light and short rays round it
      const eo = easeOut(k), fade = 1 - k;
      drawGlow(x, '#fff3b0', px, py, c * (0.55 + 0.75 * eo), 0.9 * fade, true);
      if (!night) drawGlow(x, '#ffc533', px, py, c * (0.5 + 0.6 * eo), 0.5 * fade, false);
      x.strokeStyle = night ? `rgba(255,243,176,${0.95 * fade})` : `rgba(255,170,40,${0.9 * fade})`; x.lineWidth = c * 0.085 * fade + 0.5;
      x.beginPath(); x.arc(px, py, c * (0.28 + 0.52 * eo), 0, 7); x.stroke();
      x.lineWidth = c * 0.05 * fade + 0.5; x.beginPath();
      for (let j = 0; j < 8; j++) { const an = j * Math.PI / 4 + 0.4 + k * 0.5, r1 = c * (0.42 + 0.42 * eo), r2 = r1 + c * 0.2 * fade; x.moveTo(px + Math.cos(an) * r1, py + Math.sin(an) * r1); x.lineTo(px + Math.cos(an) * r2, py + Math.sin(an) * r2); }
      x.stroke();
    } else if (f.k === 'cagefall') {
      // a cage dropping onto its cell
      const q2 = easeIn(k), s = c * (1 + 2 * A.PAD) * (1.22 - 0.22 * q2);
      x.globalAlpha = clamp(k * 3, 0, 1);
      x.drawImage(A.img('cage', 0, '', Math.round(c * d)), px - s / 2, py - s / 2 - c * 1.5 * (1 - q2), s, s);
      x.globalAlpha = 1;
    } else if (f.k === 'cagein') {
      const fade = 1 - k;
      x.strokeStyle = night ? `rgba(200,255,170,${0.8 * fade})` : `rgba(90,170,70,${0.8 * fade})`; x.lineWidth = c * 0.07 * fade + 0.5;
      x.beginPath(); rrect(x, px - c * (0.5 + 0.22 * easeOut(k)), py - c * (0.5 + 0.22 * easeOut(k)), c * (1 + 0.44 * easeOut(k)), c * (1 + 0.44 * easeOut(k)), c * 0.26); x.stroke();
    } else if (f.k === 'comet') {
      // a spark from the moves counter to a cell (the finale): a bright head on a curved path, a tail fading behind it
      const tx = R.bx + (cx(f.i) + 0.5) * c, ty = R.by + (cy(f.i) + 0.5) * c, x0 = f.from[0], y0 = f.from[1];
      const bx = (x0 + tx) / 2 + (ty - y0) * 0.22, by = (y0 + ty) / 2 - (tx - x0) * 0.22;
      for (let j = 7; j >= 0; j--) {
        const kk = k - j * 0.05; if (kk <= 0 || kk > 1) continue;
        const u = 1 - kk, qx = u * u * x0 + 2 * u * kk * bx + kk * kk * tx, qy = u * u * y0 + 2 * u * kk * by + kk * kk * ty;
        drawGlow(x, j ? f.col : '#ffffff', qx, qy, c * (j ? 0.3 - j * 0.028 : 0.26), j ? 0.75 - j * 0.085 : 1, true);
        if (!night) drawGlow(x, '#ffb52e', qx, qy, c * (0.24 - j * 0.02), 0.7 - j * 0.08, false);
      }
    } else if (f.k === 'swirl') {
      // the wind of a shuffle: three bright arcs turning round the middle of the board
      const mx = R.bx + c * V.W / 2, my = R.by + c * V.H / 2, a = Math.sin(k * Math.PI), rr = Math.min(V.W, V.H) * c;
      x.lineWidth = c * 0.09;
      for (let j = 0; j < 3; j++) {
        const an = k * 7 + j * 2.094, r = rr * (0.2 + 0.11 * j) * (1.1 - 0.4 * a);
        x.strokeStyle = night ? `rgba(255,255,255,${0.5 * a})` : `rgba(255,255,255,${0.9 * a})`;
        x.beginPath(); x.arc(mx, my, r, an, an + 1.5); x.stroke();
      }
      if (a > 0.3 && Math.random() < 0.6) { const an = Math.random() * 6.283, r = rr * rnd(0.12, 0.46); part({ x: mx + Math.cos(an) * r, y: my + Math.sin(an) * r, vx: -Math.sin(an) * c * 0.002, vy: Math.cos(an) * c * 0.002, drag: 0.003, max: 360, size: c * 0.07, col: SPK()[(Math.random() * 3) | 0], kind: 'star', vr: 0.01 }); }
    }
  }
}

// ---------- particles, points and the flight to the goals ----------
function drawParts(x, t) {
  const c = R.c;
  const dt = clamp(t - (V.lastT == null ? t : V.lastT), 0, 50); V.lastT = t;
  const P = V.parts;
  let n = 0;
  for (let i = 0; i < P.length; i++) {
    const p = P[i];
    p.life += dt;
    if (p.life >= p.max) continue;
    P[n++] = p;
    if (p.life < 0) continue;
    if (dt) { const dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.vy = p.vy * dr + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
    const k = p.life / p.max;
    switch (p.kind) {
      case 'dot': x.globalAlpha = p.a * (1 - k * k); x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, p.size * (1 - 0.55 * k), 0, 7); x.fill(); break;
      case 'star': x.globalAlpha = p.a; x.fillStyle = p.col; star4(x, p.x, p.y, p.size * 1.7 * Math.pow(Math.sin(Math.min(1, k * 1.12) * Math.PI), 0.7), p.rot); break;
      case 'spark': {
        const sp = Math.hypot(p.vx, p.vy) || 1e-6, len = Math.min(p.size * 8, sp * 60) + p.size;
        x.globalAlpha = p.a * (1 - k); x.strokeStyle = p.col; x.lineWidth = p.size * (1 - 0.5 * k); x.lineCap = 'round';
        x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx / sp * len, p.y - p.vy / sp * len); x.stroke();
        break;
      }
      case 'shard': {
        const ca = Math.cos(p.rot), sa = Math.sin(p.rot), s = p.size;
        x.globalAlpha = p.a * (k < 0.7 ? 1 : (1 - k) / 0.3); x.fillStyle = p.col; x.beginPath();
        x.moveTo(p.x + (-s) * ca - (-s * 0.5) * sa, p.y + (-s) * sa + (-s * 0.5) * ca);
        x.lineTo(p.x + s * ca - (-s * 0.2) * sa, p.y + s * sa + (-s * 0.2) * ca);
        x.lineTo(p.x + (-s * 0.3) * ca - (s * 0.75) * sa, p.y + (-s * 0.3) * sa + (s * 0.75) * ca);
        x.closePath(); x.fill();
        break;
      }
      case 'stick':
        x.globalAlpha = p.a * (k < 0.7 ? 1 : (1 - k) / 0.3); x.strokeStyle = p.col; x.lineWidth = p.size * 0.62; x.lineCap = 'round';
        x.beginPath(); x.moveTo(p.x - Math.cos(p.rot) * p.size * 1.5, p.y - Math.sin(p.rot) * p.size * 1.5); x.lineTo(p.x + Math.cos(p.rot) * p.size * 1.5, p.y + Math.sin(p.rot) * p.size * 1.5); x.stroke();
        break;
      case 'paper':
        x.globalAlpha = p.a * (k < 0.75 ? 1 : (1 - k) / 0.25); x.fillStyle = p.col;
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.scale(1, Math.cos(p.life * 0.011 + p.rot * 3)); x.fillRect(-p.size, -p.size * 0.62, p.size * 2, p.size * 1.24); x.restore();
        break;
      case 'smoke': x.globalAlpha = 1; drawGlow(x, p.col, p.x, p.y, p.size * (1 + p.grow * k), p.a * Math.pow(1 - k, 1.4), false); break;
      case 'glow': x.globalAlpha = 1; drawGlow(x, p.col, p.x, p.y, p.size * (1 - 0.4 * k), p.a * (1 - k)); break;
      case 'ring': x.globalAlpha = p.a * (1 - k); x.strokeStyle = p.col; x.lineWidth = Math.max(0.6, p.size * 0.2 * (1 - k)); x.beginPath(); x.arc(p.x, p.y, p.size * (0.4 + (p.grow || 1) * easeOut(k)), 0, 7); x.stroke(); break;
      case 'heart': x.globalAlpha = p.a * (k < 0.6 ? 1 : (1 - k) / 0.4); x.fillStyle = p.col; heart(x, p.x + Math.sin(p.life / 160 + p.rot) * p.size * 0.5, p.y, p.size * Math.min(1, k * 5)); break;
    }
  }
  P.length = n;
  x.globalAlpha = 1;
  // the whole board cheers when the level is won: hearts and stars rise from it
  if (V.cheer && t - V.cheer < 2600 && Math.random() < 0.28) {
    const px = R.bx + Math.random() * c * V.W, py = R.by + Math.random() * c * V.H;
    if (Math.random() < 0.5) part({ x: px, y: py, vx: 0, vy: -c * 0.0011, max: 900, size: c * 0.13, col: ['#ff7fa6', '#ff9d6e', '#ffc533'][(Math.random() * 3) | 0], kind: 'heart' });
    else part({ x: px, y: py, vx: 0, vy: -c * 0.0008, max: 700, size: c * 0.1, col: SPK()[(Math.random() * 3) | 0], kind: 'star', vr: 0.006 });
  }
  // points
  if (V.texts.length) {
    const pal = !NIGHT();
    V.texts = V.texts.filter(s => t < s.t0 + 950);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    for (const s of V.texts) {
      const k = (t - s.t0) / 950; if (k < 0) continue;
      if (!s.counted) { s.counted = true; V.score += +s.text.replace(/\D/g, '') || 0; }
      const px = R.bx + (cx(s.i) + 0.5) * c, py = R.by + (cy(s.i) + 0.5) * c;
      x.globalAlpha = k < 0.72 ? 1 : 1 - (k - 0.72) / 0.28;
      const sc = k < 0.2 ? 0.4 + 0.6 * backOut(k / 0.2, 2.6) : 1, ty = py - c * 0.1 - easeOut(k) * c * 0.75;
      x.save(); x.translate(px, ty); x.scale(sc, sc); if (s.big) x.rotate(Math.sin(k * 9) * 0.05 * (1 - k));
      x.font = `800 ${Math.round(c * (s.big ? 0.6 : 0.44))}px Manrope,sans-serif`;
      x.lineWidth = Math.max(3, c * 0.12); x.strokeStyle = pal ? 'rgba(140,62,18,.95)' : 'rgba(18,14,48,.95)'; x.strokeText(s.text, 0, 0);
      x.fillStyle = s.big ? (pal ? '#ffe45c' : '#ffe66d') : '#ffffff'; x.fillText(s.text, 0, 0);
      x.restore();
    }
    x.globalAlpha = 1;
  }
  // pieces flying up to their goal
  if (V.flyers.length) {
    const pos = {};
    V.flyers = V.flyers.filter(f => {
      const k = (t - f.t0) / f.d; if (k < 0) return true;
      const to = pos[f.k] || (pos[f.k] = goalPos(f.k) || [0, 0, 1]);
      if (to[2] || k >= 1) {
        const g = V.g.goals[f.k];
        V.have[f.k] = Math.min(g ? g.n : 0, (V.have[f.k] | 0) + 1); bumpGoal(f.k); SND.play('spark');
        if (!to[2]) spray(to[0], to[1], 4, { kind: 'star', col: f.ing ? '#ffd24a' : A.COL[f.c].k, sp: 2.4, size: 0.08, life: 380, g: 0, r0: 0.2 });
        return false;
      }
      const px = R.bx + (cx(f.cell) + 0.5) * c, py = R.by + (cy(f.cell) + 0.5) * c, kk = k * k * (3 - 2 * k), up = Math.sin(kk * Math.PI);
      const fx = px + (to[0] - px) * kk + f.sway * c * 1.3 * up, fy = py + (to[1] - py) * kk - up * c * 0.5;
      const s = c * (0.78 + 0.2 * Math.sin(Math.min(1, k * 4) * Math.PI) - 0.34 * kk) * (1 + 2 * A.PAD);
      x.drawImage(f.ing ? A.img(6, 0, '', Math.round(c * DPR)) : A.img(0, f.c, 'happy', Math.round(c * DPR)), fx - s / 2, fy - s / 2, s, s);
      if (Math.random() < 0.3) part({ x: fx + rnd(-0.15, 0.15) * c, y: fy + rnd(-0.1, 0.2) * c, vx: 0, vy: c * 0.0002, max: 340, size: c * 0.06, col: f.ing ? '#ffd24a' : A.COL[f.c].k, kind: 'star', vr: 0.008 });
      return true;
    });
  }
}
