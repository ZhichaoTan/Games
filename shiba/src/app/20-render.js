// ===== drawing: the sky behind the game, the well (canvas), hold and next, the opponents' small wells, the layout =====
const { W: COLS, H: ROWS, TOP, FACE, BUB, CELLS, SHAPES } = SB;
const HEAD = 1.5;   // rows of headroom drawn above the well, where new blocks appear
const R = { c: 24, dpr: 1, wide: false, narrow: false, m: 4 };
let DPR = Math.min(3, Math.max(1, Math.round(W.devicePixelRatio || 1)));
function sizeCanvas(cv, w, h) {
  const pw = Math.round(w * DPR), ph = Math.round(h * DPR);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  return cv.getContext('2d');
}
const offscreen = (w, h) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
// a cell with a face, cached per colour, size and face
const faceCache = new Map();
function faceCell(t, px, f) {
  const key = t + ':' + px + ':' + f;
  let cv = faceCache.get(key);
  if (cv) return cv;
  if (faceCache.size > 160) faceCache.clear();
  cv = offscreen(px, px);
  const x = cv.getContext('2d');
  x.drawImage(A.cellImg(t, px), 0, 0);
  A.face(x, 0, 0, px, f, 0);
  faceCache.set(key, cv);
  return cv;
}
// draw one cell value v (colour + face flag) at canvas pixel (px, py), size s
function putCell(x, v, px, py, s, f) {
  const t = v & 15; if (!t) return;
  if ((v & FACE) && s >= 9) x.drawImage(faceCell(t, s, f || 'sleep'), px, py);
  else x.drawImage(A.cellImg(t, s), px, py);
}

// ---------- the sky: night at first, and the further a game gets the nearer the morning ----------
const SKIES = [
  { bg: 'radial-gradient(90% 46% at 82% 6%,rgba(255,214,170,.1),transparent 70%),radial-gradient(130% 78% at 50% 0%,#47295c 0%,#2b1840 44%,#170d25 80%,#0d0716 100%)', glow: 'rgba(255,200,150,.11)' },
  { bg: 'radial-gradient(90% 46% at 18% 4%,rgba(150,190,255,.12),transparent 70%),radial-gradient(130% 78% at 50% 0%,#2b3672 0%,#1d2152 44%,#12112e 80%,#0a0716 100%)', glow: 'rgba(150,185,255,.12)' },
  { bg: 'radial-gradient(110% 40% at 50% 0%,rgba(120,255,210,.14),transparent 72%),radial-gradient(130% 78% at 50% 0%,#1d5a63 0%,#17384f 44%,#111a30 80%,#090714 100%)', glow: 'rgba(130,255,215,.11)' },
  { bg: 'radial-gradient(90% 46% at 80% 4%,rgba(255,170,210,.14),transparent 70%),radial-gradient(130% 78% at 50% 0%,#6a2f63 0%,#43204f 44%,#1f1031 80%,#0d0716 100%)', glow: 'rgba(255,165,205,.12)' },
  { bg: 'radial-gradient(120% 60% at 50% 100%,#c2603f 0%,rgba(150,62,74,.85) 34%,rgba(74,36,84,0) 76%),linear-gradient(180deg,#22143a 0%,#3a1e4c 46%,#6d3152 100%)', glow: 'rgba(255,180,125,.13)' },
  { bg: 'radial-gradient(120% 66% at 50% 100%,#f5ab4d 0%,rgba(214,96,72,.9) 32%,rgba(110,50,96,0) 78%),linear-gradient(180deg,#2c1a48 0%,#57305f 46%,#a3505a 100%)', glow: 'rgba(255,214,130,.15)' },
];
const SKY = { i: -1, on: 0, l: null, t: 0 };
(function buildSky() {
  let stars = '';
  for (let i = 0; i < 44; i++) stars += `<circle cx="${rnd(0, 100).toFixed(1)}%" cy="${(Math.pow(Math.random(), 1.5) * 72).toFixed(1)}%" r="${rnd(0.5, 1.5).toFixed(2)}" fill="#fff" opacity="${rnd(0.22, 0.75).toFixed(2)}"${i % 3 === 0 ? ' class="tw"' : ''}/>`;
  $('sky').innerHTML = `<div class="sk"></div><div class="sk"></div><svg class="stars">${stars}</svg>` +
    `<svg class="moon" viewBox="0 0 64 64"><path d="M30 5a27 27 0 1 0 29 37 22 22 0 1 1-29-37z" fill="#f6e3b4"/></svg>${A.backdrop('bd')}<div class="noise"></div>`;
  SKY.l = $('sky').querySelectorAll('.sk');
  // the lobby and the room stand in the same garden (shown on a big screen, where there is room for it)
  document.querySelectorAll('.lobsky').forEach((el, k) => {
    let st = '';
    for (let i = 0; i < 30; i++) st += `<circle cx="${rnd(0, 100).toFixed(1)}%" cy="${(Math.pow(Math.random(), 1.4) * 70).toFixed(1)}%" r="${rnd(0.5, 1.4).toFixed(2)}" fill="#fff" opacity="${rnd(0.18, 0.6).toFixed(2)}"${i % 3 === 0 ? ' class="tw"' : ''}/>`;
    el.innerHTML = `<svg class="stars">${st}</svg>${A.backdrop('lb' + k)}`;
  });
})();
function setSky(i, atOnce) {
  i = clamp(i | 0, 0, SKIES.length - 1);
  if (SKY.i === i) return;
  SKY.i = i; SKY.on = 1 - SKY.on;
  const el = SKY.l[SKY.on], old = SKY.l[1 - SKY.on];
  el.style.background = SKIES[i].bg;
  // the new sky comes in over the old one, which goes once the new one is all there
  el.style.zIndex = 1; old.style.zIndex = 0;
  el.style.transition = old.style.transition = atOnce || RM ? 'none' : '';
  el.classList.add('on');
  clearTimeout(SKY.t);
  if (atOnce || RM) old.classList.remove('on'); else SKY.t = setTimeout(() => old.classList.remove('on'), 2100);
  $('sky').dataset.sky = i;
  $('game').style.setProperty('--glow', SKIES[i].glow);
}
// which sky a game is under
function skyOf(g) {
  if (!g) return SKY.i < 0 ? 0 : SKY.i;
  if (g.mode === 'sprint') return 2;
  if (g.mode === 'ultra') { const left = SB.ULTRA_MS - g.time; return left <= 30000 ? 5 : left <= 60000 ? 4 : 3; }
  return Math.min(5, Math.floor((g.level - 1) / 3));
}

// ---------- the main well ----------
// fall: rows settling after a clear; rise: bubble rows pushing up; disp: where the falling block is drawn (it glides to where it is)
const WELL = { cv: $('cvWell'), x: null, st: null, stx: null, key: '', flash: [], trail: [], fall: null, rise: null, disp: null, rotAt: -1e9, lt: 0 };
const FALL_MS = 200, RISE_MS = 190, DEAD_MS = 720;
// after a clear: how many rows each row of the new board came down by
function startFall(rows) {
  if (RM || !rows || !rows.length) return;
  const gone = new Set(rows), shift = new Array(ROWS).fill(rows.length);
  let o = ROWS - 1;
  for (let y = ROWS - 1; y >= 0; y--) { while (o >= 0 && gone.has(o)) o--; if (o < 0) break; shift[y] = y - o; o--; }
  WELL.fall = { at: now(), shift };
}
function startRise(n) { if (!RM && n > 0) WELL.rise = { at: now(), n: Math.min(20, n) }; }
// where the well is on the screen (for the effects drawn over the page)
const wellRect = () => WELL.cv.getBoundingClientRect();

// the landing guide: the block's shape as one glowing outline with a faint fill, drawn once per block, turn and size
const ghostCache = new Map();
function ghostImg(t, r, s) {
  const key = t + ':' + r + ':' + s;
  let o = ghostCache.get(key);
  if (o) return o;
  if (ghostCache.size > 60) ghostCache.clear();
  const cs = CELLS[t][r], col = A.COL[t], own = new Set(cs.map(q => q.join()));
  const xs = cs.map(q => q[0]), ys = cs.map(q => q[1]), minx = Math.min(...xs), miny = Math.min(...ys);
  const pad = Math.ceil(s * 0.3), w = (Math.max(...xs) - minx + 1) * s + pad * 2, h = (Math.max(...ys) - miny + 1) * s + pad * 2;
  // the cells joined into one shape, drawn d pixels inside its edge
  const round = (g, x, y, w, h, r) => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const shape = (g, d) => {
    g.beginPath();
    for (const [cx, cy] of cs) {
      const px = pad + (cx - minx) * s, py = pad + (cy - miny) * s, rad = Math.max(1, s * 0.25 - d * 0.5);
      round(g, px + d, py + d, s - 2 * d, s - 2 * d, rad);
      if (own.has((cx + 1) + ',' + cy)) g.rect(px + s / 2, py + d, s, s - 2 * d);
      if (own.has(cx + ',' + (cy + 1))) g.rect(px + d, py + s / 2, s - 2 * d, s);
      if (own.has((cx + 1) + ',' + cy) && own.has(cx + ',' + (cy + 1)) && own.has((cx + 1) + ',' + (cy + 1))) g.rect(px + s / 2, py + s / 2, s, s);
    }
  };
  const k = Math.max(1, s * 0.07), lw = Math.max(1.2, s * 0.065);
  const line = offscreen(w, h), lx = line.getContext('2d');
  lx.fillStyle = col.c; shape(lx, k); lx.fill();
  lx.globalCompositeOperation = 'destination-out'; shape(lx, k + lw); lx.fill();
  const cv = offscreen(w, h), g = cv.getContext('2d');
  g.fillStyle = A.rgba(col.a, 0.17); shape(g, k + lw); g.fill();
  g.shadowColor = A.rgba(col.a, 0.9); g.shadowBlur = s * 0.22;
  g.globalAlpha = 0.92; g.drawImage(line, 0, 0);
  o = { cv, pad, minx, miny };
  ghostCache.set(key, o);
  return o;
}

// src: { cell(x, y) -> value for rows TOP-2..ROWS-1, cur: {t,x,y,r} or null, ghost: y or null, clr: Set of rows clearing, clrT: 0..1, danger, key }
function drawWell(src, tnow) {
  const c = R.c, s = Math.round(c * DPR), x = WELL.x; if (!x) return;
  const cw = WELL.cv.width, ch = WELL.cv.height, y0 = Math.round(HEAD * c * DPR);
  const rowY = y => y0 + (y - TOP) * s;
  // rows still settling after a clear, or pushed up by bubble rows: drawn a little off where they are, every frame until they get there
  let off = null, deadK = -1;
  if (src.own) {
    const fa = WELL.fall && tnow - WELL.fall.at < FALL_MS ? WELL.fall : (WELL.fall = null);
    const ri = WELL.rise && tnow - WELL.rise.at < RISE_MS ? WELL.rise : (WELL.rise = null);
    if (fa || ri) {
      const kf = fa ? easeBack(clamp((tnow - fa.at) / FALL_MS, 0, 1)) : 1, kr = ri ? easeOut(clamp((tnow - ri.at) / RISE_MS, 0, 1)) : 1;
      off = y => Math.round((fa ? -fa.shift[y] * s * (1 - kf) : 0) + (ri ? ri.n * s * (1 - kr) : 0));
    }
    if (src.dead) deadK = RM ? 1 : clamp((tnow - src.dead) / DEAD_MS, 0, 1);
  }
  // the still part (the floor, the grid and the resting blocks) is drawn once per change
  const key = src.key + '|' + s + '|' + (src.danger ? 1 : 0) + '|' + (src.clr ? [...src.clr].join(',') : '') + '|' + deadK;
  if (WELL.key !== key || !WELL.st || off) {
    WELL.key = off ? '' : key;
    if (!WELL.st || WELL.st.width !== cw || WELL.st.height !== ch) { WELL.st = offscreen(cw, ch); WELL.stx = WELL.st.getContext('2d'); }
    const g = WELL.stx, rad = Math.round(c * 0.4 * DPR), lw = Math.max(1, Math.round(DPR * 0.5));
    g.clearRect(0, 0, cw, ch);
    // the floor: dark glass the sky shows through a little, every other column a touch lighter, and a faint grid
    const bg = g.createLinearGradient(0, y0, 0, ch);
    bg.addColorStop(0, 'rgba(13,7,22,.72)'); bg.addColorStop(1, 'rgba(24,11,36,.88)');
    g.save();
    A.rr(g, 0, y0, cw, ch - y0, rad); g.fillStyle = bg; g.fill(); g.clip();
    g.fillStyle = 'rgba(255,240,230,.022)';
    for (let i = 0; i < COLS; i += 2) g.fillRect(i * s, y0, s, ch - y0);
    g.fillStyle = 'rgba(255,240,230,.04)';
    for (let i = 1; i < COLS; i++) g.fillRect(i * s - lw / 2, y0, lw, ch - y0);
    g.fillStyle = 'rgba(255,240,230,.026)';
    for (let j = 1; j < 20; j++) g.fillRect(0, y0 + j * s - lw / 2, cw, lw);
    if (src.danger) {
      // the stack is near the top: the top of the well glows red
      const dg = g.createLinearGradient(0, y0, 0, y0 + s * 6);
      dg.addColorStop(0, 'rgba(255,70,60,.24)'); dg.addColorStop(1, 'rgba(255,70,60,0)');
      g.fillStyle = dg; g.fillRect(0, y0, cw, s * 6);
    }
    g.restore();
    const f = src.danger ? 'worry' : 'sleep';
    for (let y = TOP - 2; y < ROWS; y++) {
      if (src.clr && src.clr.has(y)) continue;   // rows being cleared are drawn every frame below
      const py = rowY(y) + (off ? off(y) : 0);
      // after a loss the stack goes grey from the bottom up
      const grey = deadK >= 0 && ROWS - 1 - y < deadK * 21;
      for (let xx = 0; xx < COLS; xx++) {
        const v = src.cell(xx, y); if (!v) continue;
        if (y < TOP) g.globalAlpha = 0.55;
        putCell(g, v, xx * s, py, s, f);
        if (grey) { g.globalAlpha = 0.82; g.drawImage(A.cellImg(v & 15, s, true), xx * s, py); }
        g.globalAlpha = 1;
      }
    }
  }
  x.clearRect(0, 0, cw, ch);
  x.drawImage(WELL.st, 0, 0);
  // rows being cleared: the blocks squeeze their eyes shut, swell and pop, from the middle out, under a soft light
  if (src.clr && src.clr.size) {
    const k = clamp(src.clrT, 0, 1);
    for (const y of src.clr) {
      const py = rowY(y);
      for (let xx = 0; xx < COLS; xx++) {
        const v = src.cell(xx, y); if (!v) continue;
        const d = Math.abs(xx + 0.5 - COLS / 2) / (COLS / 2) * 0.42;
        const q = RM ? k : clamp((k - d) / 0.58, 0, 1);
        const sc = RM ? 1 : q < 0.32 ? 1 + 0.16 * easeOut(q / 0.32) : 1.16 * (1 - Math.pow((q - 0.32) / 0.68, 1.6));
        const al = q < 0.55 ? 1 : 1 - (q - 0.55) / 0.45;
        if (sc <= 0.03 || al <= 0) continue;
        const w = Math.round(s * sc), cx0 = xx * s + s / 2, cy0 = py + s / 2;
        x.globalAlpha = al;
        x.drawImage((v & FACE) && s >= 9 ? faceCell(v & 15, s, 'squish') : A.cellImg(v & 15, s), Math.round(cx0 - w / 2), Math.round(cy0 - w / 2), w, w);
        x.globalAlpha = al * Math.min(1, q * 1.8) * 0.6; x.fillStyle = '#fffaf0';
        A.rr(x, cx0 - w / 2 + w * 0.05, cy0 - w / 2 + w * 0.05, w * 0.9, w * 0.9, w * 0.26); x.fill();
      }
      x.globalAlpha = 1;
      // the light along the row, opening out from the middle
      const a = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.9, bw = cw * Math.min(1.2, 0.3 + k * 1.8);
      if (a > 0.01) {
        const gr = x.createLinearGradient((cw - bw) / 2, 0, (cw + bw) / 2, 0);
        gr.addColorStop(0, 'rgba(255,236,190,0)'); gr.addColorStop(0.5, `rgba(255,248,228,${a})`); gr.addColorStop(1, 'rgba(255,236,190,0)');
        x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = gr;
        x.fillRect(0, py + s * 0.3, cw, s * 0.4);
        x.globalAlpha = 0.45; x.fillRect(0, py - s * 0.15, cw, s * 1.3);
        x.restore();
      }
    }
  }
  // where the falling block is drawn: it glides to its cell instead of jumping (only my own block; it snaps for a new one)
  const cur = src.cur, dt = Math.min(64, Math.max(0, tnow - WELL.lt)); WELL.lt = tnow;
  let dx = cur ? cur.x : 0, dy = cur ? cur.y : 0, born = 1, rotS = 1;
  if (cur && src.own && !RM) {
    let D = WELL.disp;
    if (!D || D.id !== src.pid) D = WELL.disp = { id: src.pid, x: cur.x, y: cur.y - 0.6, at: tnow };
    else {
      const a = 1 - Math.exp(-dt / 24);
      D.x += (cur.x - D.x) * a; D.y += (cur.y - D.y) * a;
      if (Math.abs(cur.x - D.x) < 0.02) D.x = cur.x;
      if (Math.abs(cur.y - D.y) < 0.02 || D.y > cur.y) D.y = cur.y;
      if (Math.abs(cur.x - D.x) > 3) D.x = cur.x;
      if (cur.y - D.y > 3) D.y = cur.y - 0.5;
    }
    dx = D.x; dy = D.y; born = clamp((tnow - D.at) / 130, 0, 1);
    const rk = (tnow - WELL.rotAt) / 120;
    if (rk >= 0 && rk < 1) rotS = 1 - 0.09 * Math.pow(1 - rk, 2);
  } else if (!cur) WELL.disp = null;
  const pxX = v => Math.round((dx + v) * s), pxY = v => Math.round(y0 + (dy + v - TOP) * s);
  const cs = cur ? CELLS[cur.t][cur.r] : null, col = cur ? A.COL[cur.t] : null;
  if (cur && src.ghost != null && src.ghost > cur.y && P.ghost) {
    // a soft light down the columns the block will fall through
    const low = {}, top = {};
    for (const [cx, cy] of cs) { if (low[cx] == null || cy > low[cx]) low[cx] = cy; if (top[cx] == null || cy < top[cx]) top[cx] = cy; }
    for (const k in low) {
      const cx = +k, ya = Math.max(y0, pxY(low[cx] + 1)), yb = rowY(src.ghost + top[cx]);
      if (yb - ya < s * 0.4) continue;
      const gr = x.createLinearGradient(0, ya, 0, yb);
      gr.addColorStop(0, A.rgba(col.c, 0)); gr.addColorStop(1, A.rgba(col.c, 0.11));
      x.fillStyle = gr; x.fillRect(pxX(cx) + s * 0.06, ya, s * 0.88, yb - ya);
    }
    // the landing guide
    const G = ghostImg(cur.t, cur.r, s);
    x.drawImage(G.cv, pxX(G.minx) - G.pad, rowY(src.ghost + G.miny) - G.pad);
  }
  // hard drop trails
  WELL.trail = WELL.trail.filter(t => tnow - t.at < 240);
  for (const t of WELL.trail) {
    const k = (tnow - t.at) / 240, tc = A.COL[t.t];
    for (const cx of t.cols) {
      const top = rowY(t.from), bot = rowY(t.to);
      if (bot <= top) continue;
      const gr = x.createLinearGradient(0, top, 0, bot);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, tc.c);
      x.globalAlpha = 0.5 * (1 - k) * (1 - k); x.fillStyle = gr;
      x.fillRect(cx * s + s * 0.14, top, s * 0.72, bot - top);
    }
    x.globalAlpha = 1;
  }
  // the falling block, awake, with its ears up and its eyes on where it is going
  if (cur) {
    const fi = SHAPES[cur.t].face, own = new Set(cs.map(q => q.join()));
    let mx = 0, my = 0; for (const [cx, cy] of cs) { mx += cx + 0.5; my += cy + 0.5; }
    const ox = (dx + mx / 4) * s, oy = y0 + (dy + my / 4 - TOP) * s;
    x.save();
    if (src.own) {
      // a glow of its own colour behind it, so it stands out from the stack
      const gr = x.createRadialGradient(ox, oy, 0, ox, oy, s * 2.7);
      gr.addColorStop(0, A.rgba(col.a, 0.26)); gr.addColorStop(1, A.rgba(col.a, 0));
      x.fillStyle = gr; x.fillRect(ox - s * 2.7, oy - s * 2.7, s * 5.4, s * 5.4);
    }
    // it pops in when it is new, and squeezes a little on each turn, around its middle
    const sc = rotS * (born < 1 ? 0.7 + 0.3 * easeBack(born) : 1);
    if (born < 1) x.globalAlpha = 0.45 + 0.55 * born;
    if (sc !== 1) { x.translate(ox, oy); x.scale(sc, sc); x.translate(-ox, -oy); }
    for (let i = 0; i < 4; i++) {
      const [cx, cy] = cs[i], yy = cur.y + cy; if (yy < TOP - 2) continue;
      x.drawImage(A.cellImg(cur.t, s), pxX(cx), pxY(cy));
    }
    const [fx, fy] = cs[fi], px = pxX(fx), py = pxY(fy);
    if (cur.y + fy >= TOP - 2) {
      if (!own.has(fx + ',' + (fy - 1))) A.ears(x, cur.t, px, py, s, src.worry ? 0.6 : 1);
      x.drawImage(A.cellImg(cur.t, s), px, py);
      A.face(x, px, py, s, src.worry ? 'worry' : 'awake', src.look || 0);
    }
    x.restore();
  }
  // a block that just landed: its face squeezes its eyes shut for a moment, and the block glows
  if (WELL.flash.length) {
    WELL.flash = WELL.flash.filter(f => tnow - f.at < 240);
    for (const f of WELL.flash) {
      const k = (tnow - f.at) / 240;
      if (f.face && k < 0.8 && s >= 9 && f.face[1] >= TOP - 2 && !(src.clr && src.clr.has(f.face[1]))) x.drawImage(faceCell(f.t, s, 'squish'), f.face[0] * s, rowY(f.face[1]));
      x.fillStyle = `rgba(255,255,255,${0.5 * (1 - k) * (1 - k)})`;
      for (const [cx, cy] of f.cells) if (cy >= TOP - 2 && !(src.clr && src.clr.has(cy))) { A.rr(x, cx * s + s * 0.04, rowY(cy) + s * 0.04, s * 0.92, s * 0.92, s * 0.25); x.fill(); }
    }
  }
}
// soft puffs where a dropped block hits the floor or the stack
function dust(t, x, y, r) {
  if (RM) return;
  const c = R.c, cells = CELLS[t][r], low = {}, wr = wellRect();
  for (const [cx, cy] of cells) { const xx = x + cx, yy = y + cy; if (low[xx] == null || yy > low[xx]) low[xx] = yy; }
  const xs = Object.keys(low).map(Number), x0 = Math.min(...xs), x1 = Math.max(...xs);
  for (const xx of xs) {
    const py = wr.top + (HEAD + low[xx] - TOP + 1) * c - c * 0.08;
    const edge = xx === x0 ? -1 : xx === x1 ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      const dir = edge || (i ? 1 : -1);
      FX.add({ kind: 'puff', x: wr.left + (xx + 0.5 + dir * 0.3) * c, y: py, vx: dir * c * rnd(1.6, 3.8), vy: -c * rnd(0.4, 1.2), g: 0, r: c * rnd(0.13, 0.23), life: rnd(300, 460), col: 'rgba(255,240,225,.55)' });
    }
  }
}

// ---------- hold and next ----------
// a block centred in a box of w × h css px with cells of size cs
function drawPiece(x, t, cx, cy, cs, o) {
  o = o || {};
  const cells = CELLS[t][0], fi = SHAPES[t].face;
  const xs = cells.map(q => q[0]), ys = cells.map(q => q[1]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const s = Math.round(cs * DPR), w = (maxx - minx + 1) * s, h = (maxy - miny + 1) * s;
  const ox = Math.round(cx * DPR - w / 2), oy = Math.round(cy * DPR - h / 2);
  const own = new Set(cells.map(q => q.join()));
  if (o.dim) x.globalAlpha = 0.38;
  for (let i = 0; i < 4; i++) if (i !== fi) x.drawImage(A.cellImg(t, s), ox + (cells[i][0] - minx) * s, oy + (cells[i][1] - miny) * s);
  const [fx, fy] = cells[fi], px = ox + (fx - minx) * s, py = oy + (fy - miny) * s;
  if (!own.has(fx + ',' + (fy - 1))) A.ears(x, t, px, py, s, o.dim ? 0.5 : 1);
  x.drawImage(A.cellImg(t, s), px, py);
  A.face(x, px, py, s, o.dim ? 'sleep' : 'awake', 0);
  x.globalAlpha = 1;
}
const SIDE = { hk: '', nk: '', next: '' };
// the side column's width and the size of the blocks in hold and next
const sideW = () => R.c * (R.narrow ? 2.1 : 2.75);
function drawHold(t, used) {
  const key = t + ':' + (used ? 1 : 0) + ':' + R.c + ':' + DPR + ':' + (R.narrow ? 1 : 0);
  if (SIDE.hk === key) return; SIDE.hk = key;
  const k = R.narrow ? 0.4 : 0.5;
  const cv = $('cvHold'), w = sideW() - 4, h = R.c * k * 3.6, x = sizeCanvas(cv, w, h);
  x.clearRect(0, 0, cv.width, cv.height);
  if (t) drawPiece(x, t, w / 2, h / 2 + R.c * 0.08, R.c * k, { dim: used });
  $('holdBox').classList.toggle('used', !!used);
}
function drawNext(q) {
  const list = (q || []).slice(0, 5);
  const key = list.join('') + ':' + R.c + ':' + DPR + ':' + (R.narrow ? 1 : 0);
  if (SIDE.nk === key) return; SIDE.nk = key;
  const k0 = R.narrow ? 0.42 : 0.52, k1 = R.narrow ? 0.36 : 0.44, step = R.c * (R.narrow ? 1.12 : 1.42);
  const cv = $('cvNext'), w = sideW() - 4, h = step * 5 + R.c * 0.25, x = sizeCanvas(cv, w, h);
  // the queue moved up by one: slide it up, so the eye follows the blocks
  const was = SIDE.next, ls = list.join('');
  if (was && ls && was !== ls && was.slice(1, 5) === ls.slice(0, 4)) nudge(cv, [{ transform: `translateY(${step}px)`, opacity: 0.55 }, { transform: 'none', opacity: 1 }], 200);
  SIDE.next = ls;
  x.clearRect(0, 0, cv.width, cv.height);
  // the one that comes next sits on a soft light
  if (list.length) {
    const gy = R.c * k0 * 1.45 * DPR, gr = x.createRadialGradient(cv.width / 2, gy, 0, cv.width / 2, gy, cv.width * 0.6);
    gr.addColorStop(0, A.rgba(A.COL[list[0]].a, 0.2)); gr.addColorStop(1, A.rgba(A.COL[list[0]].a, 0));
    x.fillStyle = gr; x.fillRect(0, 0, cv.width, gy * 2);
  }
  list.forEach((t, i) => drawPiece(x, t, w / 2, R.c * k0 * 1.45 + i * step + (i ? R.c * 0.1 : 0), R.c * (i ? k1 : k0)));
}

// ---------- someone else's well, small ----------
function drawMini(cv, snap, m) {
  const w = COLS * m, h = 20 * m, x = sizeCanvas(cv, w, h), s = Math.max(2, Math.round(m * DPR));
  x.clearRect(0, 0, cv.width, cv.height);
  x.fillStyle = 'rgba(14,7,22,.82)'; x.fillRect(0, 0, cv.width, cv.height);
  if (s >= 5) { x.fillStyle = 'rgba(255,240,230,.03)'; for (let i = 0; i < COLS; i += 2) x.fillRect(i * s, 0, s, cv.height); }
  if (!snap) return;
  const rows = SB.unsnap(snap.b);
  for (let y = 2; y < 22; y++) for (let xx = 0; xx < COLS; xx++) { const v = rows[y][xx]; if (v) putCell(x, v, xx * s, (y - 2) * s, s, 'sleep'); }
  const p = snap.p;
  if (Array.isArray(p) && p[0] >= 1 && p[0] <= 7) {
    for (const [cx, cy] of CELLS[p[0]][p[3] & 3]) { const yy = p[2] + cy - 2; if (yy >= 0 && yy < 20) x.drawImage(A.cellImg(p[0], s), (p[1] + cx) * s, yy * s); }
  }
}

// ---------- the layout: one cell size for everything, picked to fit the screen ----------
function layout() {
  const gm = $('game'); if (gm.hidden) return;
  DPR = Math.min(3, Math.max(1, Math.round(W.devicePixelRatio || 1)));
  const stage = $('stage'), opps = $('opps'), n = opps.children.length;
  const vw = innerWidth, vh = innerHeight;
  R.wide = vw >= 760 && vw / vh >= 1.12;
  gm.classList.toggle('wide', R.wide && n > 0);
  // the small wells: a row above on phones, a column on the right on wide screens
  const minis = () => { opps.style.setProperty('--om', COLS * R.m + 'px'); opps.querySelectorAll('canvas').forEach(cv => { cv.style.width = COLS * R.m + 'px'; cv.style.height = 20 * R.m + 'px'; }); };
  if (!R.wide || !n) {
    opps.style.cssText = '';
    R.m = (n === 1 ? 6 : n === 2 ? 5 : 4) + (vh >= 760 && n > 1 ? 1 : 0) - (vh < 620 ? 1 : 0);
    minis();
  }
  let sw, sh, oppW, availW, availH, per, c, ktip;
  const fit = () => {
    sw = stage.clientWidth; sh = stage.clientHeight;
    // the key tips at the bottom of a computer screen take one line, or two in a narrow window
    ktip = $('ktip').hidden ? 0 : $('ktip').offsetHeight + 8;
    // phones held upright: one narrow column on the right, so the well can be as big as possible
    R.narrow = !R.wide && sw < 640;
    oppW = R.wide && n ? clamp(Math.round(sw * 0.3), 200, 460) : 0;
    availW = sw - (R.narrow ? 10 : 16) - (oppW ? oppW + 24 : 0); availH = sh - 8 - ktip;
    per = R.narrow ? 12.96 : 16.5;
    c = clamp(Math.floor(Math.min(availW / per, availH / 21.8)), 11, R.wide ? 46 : 40);
  };
  fit();
  // a tall screen (a tablet held upright) where the well is already as big as it gets: the room left over goes to the small wells
  if (!R.wide && n) {
    const cardW = (vw - 16 - (n - 1) * 6) / n;
    const dm = Math.min(Math.floor((availH - c * 21.8 - 12) / 20), Math.min(12, Math.floor((cardW - 104) / COLS)) - R.m);
    if (dm > 0) { R.m += dm; minis(); fit(); }
  }
  R.c = c;
  let cols = 1;
  if (R.wide && n) {
    // the other wells to the right, in as many columns as makes them biggest
    const remW = Math.min(Math.max(560, sw * 0.56), sw - 16 - c * per - 24), hTop = c * HEAD + 22;
    let best = null;
    for (let k = 1; k <= n; k++) {
      const rows = Math.ceil(n / k);
      const mW = Math.floor(((remW - (k - 1) * 12) / k - 18) / 10);
      const mH = Math.floor((availH - hTop - rows * 70 - (rows - 1) * 12) / (20 * rows));
      const m = Math.min(mW, mH, Math.round(c * 0.62));
      if (!best || m > best.m) best = { k, m };
    }
    cols = best.k; R.m = clamp(best.m, 5, 26);
    oppW = cols * (10 * R.m + 18) + (cols - 1) * 12;
  }
  const play = $('play');
  play.classList.toggle('narrow', R.narrow);
  gm.classList.toggle('tight', R.narrow);
  play.style.setProperty('--c', c + 'px');
  // hold, the numbers and the shiba go to the left column, or under next in the narrow one
  const L = play.querySelector('.side.l'), Rt = play.querySelector('.side.r');
  if (R.narrow) { Rt.prepend($('holdBox')); Rt.append($('stats'), $('runs'), $('pup')); }
  else { L.append($('holdBox'), $('stats'), $('runs'), $('pup')); }
  const playW = c * per;
  const total = playW + (oppW ? 24 + oppW : 0);
  const left = Math.max(R.narrow ? 4 : 8, (sw - total) / 2);
  play.style.left = (left + playW / 2) + 'px';
  play.style.top = Math.max(0, Math.min(14, (availH - c * 21.6) / 2)) + 'px';
  WELL.x = sizeCanvas(WELL.cv, c * 10, c * (20 + HEAD));
  WELL.key = '';
  SIDE.hk = SIDE.nk = '';
  if (R.wide && n) {
    const top = stage.offsetTop + parseFloat(play.style.top) + c * HEAD;
    opps.style.cssText = `left:${left + playW + 24}px;top:${top}px;width:${oppW}px;grid-template-columns:repeat(${cols},${10 * R.m + 18}px)`;
    opps.style.setProperty('--om', COLS * R.m + 'px');
    opps.querySelectorAll('canvas').forEach(cv => { cv.style.width = COLS * R.m + 'px'; cv.style.height = 20 * R.m + 'px'; });
  }
  // the moon goes where there is room beside the play area (a phone has none)
  const moon = $('sky').querySelector('.moon');
  if (moon) {
    const ms = clamp(Math.min(vw, vh) * 0.11, 72, 128), roomL = left, roomR = sw - left - total;
    const mx = roomL >= ms + 48 ? Math.max(20, left - ms - Math.min(130, (roomL - ms) / 2)) : roomR >= ms + 48 ? left + total + Math.min(130, (roomR - ms) / 2) : -1;
    moon.style.visibility = mx < 0 ? 'hidden' : '';
    if (mx >= 0) moon.style.left = Math.round(mx) + 'px';
  }
  U.minisDirty = true; U.meterKey = '';
  FX.size();
}
addEventListener('resize', () => { layout(); });
