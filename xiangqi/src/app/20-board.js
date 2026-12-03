// ===== the board: its surface, the grid, pieces that glide, jump and collide, drag and drop, marks, arrows and move badges =====
const CLS = { best: { c: 'c-best' }, good: { c: 'c-good' }, slow: { c: 'c-slow' }, err: { c: 'c-err' }, blun: { c: 'c-blun' } };
const clsT = k => T('cls')[k][0], clsN = k => T('cls')[k][1];
let boardUid = 0;
const BOARDS = [];
const SVGNS = 'http://www.w3.org/2000/svg';
const ACOL = { green: '#35c98a', orange: '#f0913a', blue: '#6aa5f5' };
const SPARK = ['#fff6dc', '#ffd98a', '#ffc35e', '#ffffff'];
const FIRE = ['#fff3c4', '#ffd070', '#ff9a3c', '#ff5f36'];
const CHIP = ['#fffaf0', '#f3e6c8', '#dcc79c', '#b99f6e'];
// a small repeatable random source, so a board's grain is the same every time it is painted
function seeded(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// the three boards: dark lacquer, pear wood, jade. dark / light = [r, g, b, least, most] for the streaks of the grain
const SURF = {
  night: { a: '#44272c', b: '#2c171c', c: '#190b0e', seed: 1234, dark: [0, 0, 0, .05, .14], light: [255, 205, 160, .012, .032], fleck: '236,200,120', river: [232, 198, 123, .06], wave: [240, 210, 150, .11], vig: [0, 0, 0, .36], gloss: .075, fx: '255,240,214' },
  wood: { a: '#f4deb2', b: '#e7c88f', c: '#d2a667', seed: 77, dark: [122, 76, 32, .05, .12], light: [255, 248, 226, .06, .11], fleck: '', river: [120, 72, 30, .075], wave: [120, 72, 30, .17], vig: [84, 44, 10, .22], gloss: .2, fx: '255,250,236' },
  jade: { a: '#2e6353', b: '#1c4539', c: '#0c261f', seed: 4242, dark: [0, 12, 8, .05, .15], light: [190, 255, 225, .015, .04], fleck: '236,214,150', river: [205, 245, 220, .06], wave: [215, 250, 228, .12], vig: [0, 8, 6, .38], gloss: .08, fx: '236,255,244' },
};
let noiseTile = null;
function paintSurface(cv, W, H, g, theme) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), S = SURF[theme] || SURF.night;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  let c = null; try { c = cv.getContext('2d'); } catch (e) {}
  if (!c) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const R = seeded(S.seed), rgba = (a, o) => `rgba(${a[0]},${a[1]},${a[2]},${o})`;
  let gr = c.createLinearGradient(0, 0, W * .4, H);
  gr.addColorStop(0, S.a); gr.addColorStop(.5, S.b); gr.addColorStop(1, S.c);
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  // grain: long streaks that wander a little
  const n = Math.round(H / 2.6);
  for (let i = 0; i < n; i++) {
    const y0 = R() * H, amp = 1 + R() * 5, f = .004 + R() * .012, ph = R() * 6.28, s = R() < .58 ? S.dark : S.light;
    c.beginPath();
    for (let x = -12; x <= W + 12; x += 12) { const y = y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.7 + ph * 1.7) * amp * .35; if (x == -12) c.moveTo(x, y); else c.lineTo(x, y); }
    c.lineWidth = .5 + R() * 1.5; c.strokeStyle = rgba(s, (s[3] + R() * (s[4] - s[3])).toFixed(3)); c.stroke();
  }
  // the river: a band of its own colour with a few lines of water
  const rx = g.pad, ry = g.py + 4 * g.cell, rw = 8 * g.cell, rh = g.cell;
  c.fillStyle = rgba(S.river, S.river[3]); c.fillRect(rx, ry, rw, rh);
  c.save(); c.beginPath(); c.rect(rx, ry, rw, rh); c.clip();
  for (let i = 0; i < 7; i++) {
    const y = ry + rh * (.11 + i * .13), ph = R() * 6.28, wl = g.cell * (.55 + R() * .5);
    c.beginPath();
    for (let x = rx; x <= rx + rw + 4; x += 4) { const yy = y + Math.sin((x - rx) / wl * 6.28 + ph) * g.cell * .034; if (x == rx) c.moveTo(x, yy); else c.lineTo(x, yy); }
    c.lineWidth = Math.max(.7, g.cell * .018); c.strokeStyle = rgba(S.wave, (S.wave[3] * (.45 + R() * .55)).toFixed(3)); c.stroke();
  }
  c.restore();
  // specks of gold dust in the lacquer
  if (S.fleck) { const m = Math.round(W * H / 640); for (let i = 0; i < m; i++) { c.fillStyle = `rgba(${S.fleck},${(.05 + R() * R() * .42).toFixed(3)})`; c.beginPath(); c.arc(R() * W, R() * H, .3 + R() * .8, 0, 6.3); c.fill(); } }
  // light from the top left, a soft sheen across, and darker towards the edges
  gr = c.createRadialGradient(W * .2, H * .08, 0, W * .2, H * .08, Math.max(W, H) * .9);
  gr.addColorStop(0, `rgba(255,236,200,${S.gloss})`); gr.addColorStop(1, 'rgba(255,236,200,0)');
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  gr = c.createLinearGradient(0, H * .1, W, H * .62);
  gr.addColorStop(.3, 'rgba(255,255,255,0)'); gr.addColorStop(.47, `rgba(255,255,255,${S.gloss * .5})`); gr.addColorStop(.56, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  gr = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.hypot(W, H) * .58);
  gr.addColorStop(0, rgba(S.vig, 0)); gr.addColorStop(1, rgba(S.vig, S.vig[3]));
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  // a fine tooth over everything
  try {
    if (!noiseTile) {
      noiseTile = document.createElement('canvas'); noiseTile.width = noiseTile.height = 128;
      const x = noiseTile.getContext('2d'), d = x.createImageData(128, 128);
      for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 20; }
      x.putImageData(d, 0, 0);
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'overlay'; c.fillStyle = c.createPattern(noiseTile, 'repeat'); c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over';
  } catch (e) {}
}

// opt.fxCap: the most effects this board shows (1 for the review board); opt.dragTouch: pieces can be dragged with a finger
function Board(el, opt) {
  opt = opt || {};
  const uid = ++boardUid;
  el.innerHTML = '<canvas class="tex"></canvas><svg class="grid"></svg><div class="layer marks"></div><div class="layer pieces"></div><svg class="arrows"></svg>' +
    `<svg class="fxs"><defs><filter id="glow${uid}" filterUnits="userSpaceOnUse" x="-300" y="-300" width="3000" height="3000"><feGaussianBlur stdDeviation="5"/></filter></defs><g class="fxg"></g></svg>` +
    '<div class="layer badges"></div><canvas class="fxc"></canvas>';
  const q = s => el.querySelector(s);
  const tex = q('.tex'), grid = q('.grid'), marks = q('.marks'), pcsL = q('.pieces'), arrows = q('.arrows'), fxs = q('.fxs'), fxg = q('.fxg'), badges = q('.badges'), cv = q('.fxc');
  const B = { el, flip: false, cell: 40, pad: 28, py: 36, ps: 36, W: 0, H: 0, items: [], lastMarks: null, keys: {}, gen: 0,
    fxCap: opt.fxCap == null ? 2 : opt.fxCap, dragTouch: !!opt.dragTouch, ctl: null, tray: null, onTray: null };
  if (B.dragTouch) el.classList.add('dragt');
  const lvl = () => Math.min(fxLv(), B.fxCap);
  const theme = () => SURF[DB.settings.board] ? DB.settings.board : 'night';
  const tf = (x, y) => `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
  // margins around the grid, in cells: [sides, top and bottom]. Top and bottom are deeper, to leave room for the file numbers.
  const margins = () => isDesk() ? [0.8, 1.02] : [0.62, 0.9];
  // the centre of a point, in board pixels
  B.xy = sq => { let [r, c] = rc(sq); if (B.flip) { r = 9 - r; c = 8 - c; } return { x: B.pad + c * B.cell, y: B.py + r * B.cell }; };
  const tl = sq => { const p = B.xy(sq); return { x: p.x - B.ps / 2, y: p.y - B.ps / 2 }; };
  B.hit = (cx, cy) => {
    const rect = el.getBoundingClientRect(); let c = Math.round((cx - rect.left - B.pad) / B.cell), r = Math.round((cy - rect.top - B.py) / B.cell);
    if (r < 0 || r > 9 || c < 0 || c > 8) return -1;
    if (B.flip) { r = 9 - r; c = 8 - c; }
    return sqOf(r, c);
  };
  const itemAt = s => B.items.find(it => it.sq == s);
  B.itemAt = itemAt;
  const face = it => it.el.lastChild, shad = it => it.el.firstChild;
  const place = (node, sq) => { const p = tl(sq); node.style.transform = tf(p.x, p.y); };
  function curXY(it) {
    const m = getComputedStyle(it.el).transform;
    if (m && m != 'none') { const v = m.match(/matrix\(([^)]+)\)/); if (v) { const a = v[1].split(',').map(Number); return { x: a[4], y: a[5] }; } }
    return tl(it.sq);
  }
  // only the animations started here are tracked, so the ones the stylesheet runs (a selected piece bobbing) are left alone
  function run(it, node, frames, o) { if (!node.animate) return null; const a = node.animate(frames, o); it.anims.push(a); return a; }
  function stopAnim(it) { it.anims.forEach(a => { try { a.cancel(); } catch (e) {} }); it.anims = []; it.el.classList.remove('moving'); it.anim = null; }
  // height of a board that is W wide
  B.ratio = () => { const [mx, my] = margins(); return (9 + my * 2) / (8 + mx * 2); };
  let surfKey = '';
  function surface() {
    const th = theme(); el.classList.toggle('wood', th == 'wood'); el.classList.toggle('jade', th == 'jade');
    if (!B.W) return;
    const k = [B.W, B.H.toFixed(1), theme(), B.pad.toFixed(1)].join('|');
    if (k == surfKey) return; surfKey = k;
    paintSurface(tex, B.W, B.H, B, theme());
  }
  B.size = W => {
    // phones: a thinner margin around the grid and bigger pieces, so they are easier to tap
    const cm = !isDesk(), [mx, my] = margins();
    B.W = W; B.cell = W / (8 + mx * 2); B.pad = B.cell * mx; B.py = B.cell * my; B.H = B.cell * 9 + B.py * 2; B.ps = B.cell * (cm ? 0.94 : 0.9);
    el.style.width = W + 'px'; el.style.height = B.H + 'px'; el.style.setProperty('--ps', B.ps + 'px'); el.style.setProperty('--cell', B.cell + 'px');
    drawGrid();
    B.items.forEach(it => { stopAnim(it); place(it.el, it.sq); });
    if (B.lastMarks) B.marks(B.lastMarks);
    surface(); sizeCanvas();
  };
  function drawGrid() {
    if (!B.W) return;
    const c = B.cell, p = B.pad, q = B.py, x1 = p + 8 * c, y1 = q + 9 * c, f = n => n.toFixed(1);
    const X = k => p + k * c, Y = r => q + r * c;
    const lw = Math.max(1, c * .026), fw = Math.max(1.8, c * .052);
    // every thin line of the grid as one path
    let d = '';
    for (let r = 0; r < 10; r++) d += `M${f(p)} ${f(Y(r))}H${f(x1)}`;
    for (let k = 0; k < 9; k++) d += k == 0 || k == 8 ? `M${f(X(k))} ${f(q)}V${f(y1)}` : `M${f(X(k))} ${f(q)}V${f(Y(4))}M${f(X(k))} ${f(Y(5))}V${f(y1)}`;
    d += `M${f(X(3))} ${f(Y(0))}L${f(X(5))} ${f(Y(2))}M${f(X(5))} ${f(Y(0))}L${f(X(3))} ${f(Y(2))}M${f(X(3))} ${f(Y(7))}L${f(X(5))} ${f(Y(9))}M${f(X(5))} ${f(Y(7))}L${f(X(3))} ${f(Y(9))}`;
    const g = c * .09, l = c * .2;
    const tick = (k, r) => { for (const dx of [-1, 1]) { if (k + dx < 0 || k + dx > 8) continue; for (const dy of [-1, 1]) {
      const x = X(k) + dx * g, y = Y(r) + dy * g; d += `M${f(x + dx * l)} ${f(y)}H${f(x)}V${f(y + dy * l)}`; } } };
    [[1, 2], [7, 2], [1, 7], [7, 7]].forEach(a => tick(a[0], a[1]));
    [0, 2, 4, 6, 8].forEach(k => { tick(k, 3); tick(k, 6); });
    const m = c * .15, frame = `<rect x="${f(p - m)}" y="${f(q - m)}" width="${f(8 * c + m * 2)}" height="${f(9 * c + m * 2)}" rx="${f(c * .07)}" stroke-width="${f(fw)}"/>`;
    const lines = `<path d="${d}" stroke-width="${f(lw)}"/>${frame}`;
    // drawn twice: a soft second line beside each one makes the lines look inlaid (or cut into the wood)
    let s = `<g class="gsh" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(${f(lw * .55)} ${f(lw * .7)})">${lines}</g><g class="gln" fill="none" stroke-linecap="round" stroke-linejoin="round">${lines}</g>`;
    if (zh()) {
      // the river: 楚河 汉界, read from each player's own side when the board is flipped
      const fy = Y(4.5) + c * .23, fs = c * .66, a = B.flip ? ['汉界', '楚河'] : ['楚河', '汉界'];
      s += `<g class="river" font-family='XQBrush,"STXingkai","Kaiti SC","KaiTi",serif' font-size="${f(fs)}" text-anchor="middle"><text x="${f(X(2))}" y="${f(fy)}" letter-spacing="${f(c * .5)}" dx="${f(c * .25)}">${a[0]}</text><text x="${f(X(6))}" y="${f(fy)}" letter-spacing="${f(c * .5)}" dx="${f(c * .25)}">${a[1]}</text></g>`;
    } else {
      // no lettering on the English board: quiet ripples mark the river
      const w = c * .9, wave = (x, y) => `<path d="M${f(x - w)} ${f(y)}q${f(w / 4)} ${f(-c * .14)} ${f(w / 2)} 0t${f(w / 2)} 0t${f(w / 2)} 0t${f(w / 2)} 0"/>`;
      s += `<g class="river" fill="none" stroke="currentColor" stroke-width="${f(Math.max(1.2, c * .03))}" stroke-linecap="round">`;
      [2, 6].forEach(k => { s += wave(X(k), Y(4.5) - c * .13) + wave(X(k), Y(4.5) + c * .13); });
      s += `</g>`;
    }
    // file numbers: black's files along the top, red's along the bottom (as each side counts them)
    const ls = c * .24, band = q - B.ps / 2, ty = band / 2 + ls * .36 - c * .02;   // centred in the strip above the back rank
    s += `<g class="files" font-size="${f(ls)}" text-anchor="middle" font-family='${zh() ? 'XQPiece,"Songti SC","Noto Serif SC",serif' : 'Manrope,sans-serif'}' font-weight="${zh() ? 700 : 600}">`;
    for (let k = 0; k < 9; k++) {
      const col = B.flip ? 8 - k : k;
      const red = zh() ? RN[8 - col] : String(9 - col), blk = String(col + 1);
      s += `<text x="${f(X(k))}" y="${f(ty)}">${B.flip ? red : blk}</text><text x="${f(X(k))}" y="${f(B.H - band / 2 + ls * .36 + c * .05)}">${B.flip ? blk : red}</text>`;
    }
    s += `</g>`;
    const vb = `0 0 ${B.W} ${B.H}`;
    grid.setAttribute('viewBox', vb); grid.innerHTML = s;
    arrows.setAttribute('viewBox', vb); fxs.setAttribute('viewBox', vb);
  }
  function makePiece(pc) {
    const d = document.createElement('div'); d.className = 'pc ' + (sideOf(pc) ? 'k' : 'r') + ' t' + (pc & 7);
    d.innerHTML = `<i class="sh"></i><div class="face">${glyph(pc)}</div>`; return d;
  }
  function add(pc, sq) { const node = makePiece(pc); place(node, sq); pcsL.appendChild(node); return { el: node, sq, pc, anim: null, anims: [] }; }
  B.setFlip = f => { f = !!f; el.classList.toggle('flipped', f); if (B.flip != f) { B.flip = f; drawGrid(); B.items.forEach(it => { stopAnim(it); place(it.el, it.sq); }); clearFx(); if (B.lastMarks) B.marks(B.lastMarks); } };
  // turn the board round with a spin; the pieces turn the other way so they stay upright
  B.spinFlip = f => {
    f = !!f; if (f == B.flip) return;
    if (!el.animate || RM.matches || !B.W) { B.setFlip(f); return; }
    const ease = 'cubic-bezier(.6,0,.3,1)', dur = 540;
    const a = el.animate([{ transform: 'none' }, { transform: 'rotate(90deg) scale(.82)', offset: .5 }, { transform: 'rotate(180deg)' }], { duration: dur, easing: ease });
    B.items.forEach(it => run(it, face(it), [{ transform: 'none' }, { transform: 'rotate(-180deg)' }], { duration: dur, easing: ease }));
    [grid.querySelector('.river'), grid.querySelector('.files')].forEach(n => { if (n && n.animate) n.animate([{ opacity: 1 }, { opacity: 0, offset: .3 }, { opacity: 0, offset: .8 }, { opacity: 1 }], { duration: dur + 220 }); });
    marks.style.opacity = arrows.style.opacity = badges.style.opacity = 0;
    a.onfinish = a.oncancel = () => { B.setFlip(f); marks.style.opacity = arrows.style.opacity = badges.style.opacity = ''; };
  };
  B.clear = () => {
    B.gen++;
    B.items.forEach(it => { stopAnim(it); it.el.remove(); }); B.items = []; B.lastMarks = null; B.keys = {};
    marks.innerHTML = ''; arrows.innerHTML = ''; badges.innerHTML = ''; clearFx(); overEl = null; hovIt = null;
    el.classList.remove('shake', 'punch');
  };
  function clearFx() { fxg.innerHTML = ''; FX.parts = []; B.cracked = false; }
  // language, piece style or board colour changed
  B.restyle = () => {
    drawGrid();
    B.items.forEach(it => { face(it).innerHTML = glyph(it.pc); });
    if (B.lastMarks) B.marks(B.lastMarks);
    surface();
  };

  // ---------------- moving the pieces ----------------
  function slide(it, to, o) {
    const p0 = curXY(it), p1 = tl(to);
    it.sq = to;
    stopAnim(it);
    it.el.style.transform = tf(p1.x, p1.y);
    if (!o || !el.animate || RM.matches) return null;
    it.el.classList.add('moving');
    const a = run(it, it.el, [{ transform: tf(p0.x, p0.y) }, { transform: tf(p1.x, p1.y) }], { duration: o.dur, easing: o.ease || 'cubic-bezier(.2,.8,.3,1)', delay: o.delay || 0, fill: 'backwards' });
    it.anim = a;
    a.onfinish = () => { if (it.anim === a) { it.el.classList.remove('moving'); it.anim = null; } };
    return a;
  }
  function born(it) { it.el.classList.remove('born'); void it.el.offsetWidth; it.el.classList.add('born'); setTimeout(() => it.el.classList.remove('born'), 500); }
  function fadeOut(it) {
    if (!it.el.animate) { it.el.remove(); return; }
    face(it).animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    shad(it).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    setTimeout(() => it.el.remove(), 240);
  }
  // any position: pieces that are already in place stay, others slide from the nearest point, the rest come and go
  function sync(b, animate) {
    const target = [];
    for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) { const s = sqOf(r, c), pc = b[s]; if (pc) target.push({ sq: s, pc, done: false }); }
    const free = B.items.slice(), next = [];
    target.forEach(t => { const i = free.findIndex(it => it.sq == t.sq && it.pc == t.pc); if (i >= 0) { next.push(free[i]); free.splice(i, 1); t.done = true; } });
    target.forEach(t => {
      if (t.done) return;
      let bi = -1, bd = 1e9; const [tr, tc] = rc(t.sq);
      free.forEach((it, i) => { if (it.pc != t.pc) return; const [r, c] = rc(it.sq), dd = Math.abs(r - tr) + Math.abs(c - tc); if (dd < bd) { bd = dd; bi = i; } });
      if (bi >= 0) { const it = free.splice(bi, 1)[0]; slide(it, t.sq, animate ? { dur: 250 } : null); next.push(it); }
      else { const it = add(t.pc, t.sq); if (animate) born(it); next.push(it); }
    });
    free.forEach(it => { stopAnim(it); if (animate) fadeOut(it); else it.el.remove(); });
    B.items = next;
  }
  function same(b) {
    let n = 0;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) if (b[sqOf(r, c)]) n++;
    return n == B.items.length && B.items.every(it => b[it.sq] == it.pc);
  }
  // opt.mv: the move that leads to this position; it is then played with all its effects and its sound.
  // opt.dropped: the piece was dragged there by hand. opt.sound: false keeps it silent.
  // Returns the time (ms) until the piece lands, or 0 if nothing of the kind was animated.
  B.setPosition = (b, animate, opt) => {
    opt = opt || {};
    const moved = !same(b);
    if (moved && B.cracked) clearFx();
    if (moved) B.items.forEach(it => it.el.classList.remove('fallen'));
    const anim = animate && !RM.matches && B.W > 0 && !!el.animate;
    if (moved) B.landAt = 0;
    if (anim && opt.mv && moved) { const t = moveAnim(b, opt.mv, opt); if (t) { B.landAt = performance.now() + t; return t; } }
    // no animation (reduced motion): the move is still heard
    if (animate && opt.mv && moved && opt.sound !== false) { const v = itemAt(DST(opt.mv)), pc = b[DST(opt.mv)]; if (v && v.pc != pc) AU.capture(v.pc, pc); else AU.move(pc); }
    sync(b, anim);
    return 0;
  };
  // how a piece leaves the board for a moment: [offset, height in % of its size, scale x, scale y, turn in degrees, easing]
  const frames = list => ({
    lift: list.map(([o, h, sx, sy, rot, e]) => { const f = { offset: o, transform: `translateY(${-h}%) scale(${sx},${sy})${rot ? ` rotate(${rot}deg)` : ''}` }; if (e) f.easing = e; return f; }),
    sh: list.map(([o, h, , , , e]) => { const f = { offset: o, transform: `translateY(${(h * .36).toFixed(1)}%) scale(${(1 - Math.min(.42, h / 180)).toFixed(3)})`, opacity: Math.max(.28, 1 - h / 105) }; if (e) f.easing = e; return f; }),
  });
  function moveAnim(b, mv, opt) {
    const from = SRC(mv), to = DST(mv), mover = itemAt(from);
    if (!mover || b[to] != mover.pc || b[from]) return 0;
    const victim = itemAt(to) || null;
    if (victim && sideOf(victim.pc) == sideOf(mover.pc)) return 0;
    for (const it of B.items) if (it !== mover && it !== victim && b[it.sq] != it.pc) return 0;
    let n = 0; for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) if (b[sqOf(r, c)]) n++;
    if (n != B.items.length - (victim ? 1 : 0)) return 0;
    const gen = B.gen, lv = lvl(), snd = opt.sound !== false, t = mover.pc & 7, cap = !!victim, dropped = !!opt.dropped;
    const [r0, c0] = rc(from), [r1, c1] = rc(to), dist = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
    const p0 = B.xy(from), p1 = B.xy(to);
    const arc = t == 5 && cap && !dropped;           // the cannon flies over its screen
    const jump = t == 3 || t == 2;                   // the horse and the elephant jump
    let dur = dropped ? 90 : t == 3 ? 340 : t == 2 ? 330 : t == 0 ? 320 : t == 1 ? 240 : t == 6 ? 250 : arc ? Math.min(560, 410 + dist * 16) : Math.min(390, 170 + dist * 27);
    if (cap && !arc && !dropped) dur += 30;
    if (victim) B.items = B.items.filter(it => it !== victim);
    const charge = cap && !arc && !jump && !dropped;  // runs straight into its target, faster and faster
    slide(mover, to, { dur, ease: dropped ? 'ease-out' : charge ? 'cubic-bezier(.5,0,.9,.55)' : arc ? 'cubic-bezier(.35,.1,.65,.9)' : 'cubic-bezier(.22,.75,.3,1)' });
    const tail = 170, k = dur / (dur + tail), UP = 'cubic-bezier(.2,.7,.4,1)', DOWN = 'cubic-bezier(.6,0,.85,.4)';
    let L;
    if (dropped) L = [[0, 16, 1.22, 1.22], [k + .05, 0, cap ? 1.26 : 1.1, cap ? .76 : .9], [1, 0, 1, 1]];
    else if (arc) L = [[0, 0, 1, 1, 0, UP], [k * .5, 78, 1.42, 1.42, -10, DOWN], [k + .03, 0, 1.34, .7], [k + (1 - k) * .6, 0, .94, 1.06], [1, 0, 1, 1]];
    else if (t == 3) L = [[0, 0, 1, 1, 0, UP], [k * .5, cap ? 50 : 42, 1.2, 1.2, -7, DOWN], [k + .02, 0, cap ? 1.26 : 1.16, cap ? .76 : .84], [k + (1 - k) * .6, 0, .96, 1.04], [1, 0, 1, 1]];
    else if (t == 2) L = [[0, 0, 1, 1, 0, UP], [k * .5, 28, 1.18, 1.18, 0, DOWN], [k + .02, 0, 1.26, .76], [k + (1 - k) * .55, 0, .95, 1.05], [1, 0, 1, 1]];
    else if (charge) L = [[0, 0, 1, 1], [k * .5, 9, 1.14, 1.14], [k * .94, 4, 1.2, 1.2], [k + .03, 0, 1.28, .74], [k + (1 - k) * .6, 0, .95, 1.05], [1, 0, 1, 1]];
    else if (t == 6) L = [[0, 0, 1, 1, 0, 'ease-out'], [k * .5, 20, 1.1, 1.1, 0, 'ease-in'], [k + .03, 0, 1.1, .9], [1, 0, 1, 1]];
    else if (t == 4 || t == 5) L = [[0, 0, 1, 1], [k * .4, 4, 1.05, 1.05], [k * .9, 2, 1.06, 1.06], [k + .03, 0, 1.12, .88], [1, 0, 1, 1]];
    else L = [[0, 0, 1, 1], [k * .5, t == 0 ? 7 : 10, 1.08, 1.08], [k + .03, 0, 1.08, .92], [1, 0, 1, 1]];
    const K = frames(L);
    const la = run(mover, face(mover), K.lift, { duration: dur + tail, easing: 'linear' });
    run(mover, shad(mover), K.sh, { duration: dur + tail, easing: 'linear' });
    // long, fast runs leave a streak behind them
    if (lv && !dropped && dist >= 2 && (t == 4 || (t == 5 && !arc))) trail(mover, p0, dur, lv);
    if (snd && !dropped && (arc || (cap && dist >= 3))) AU.whoosh();
    // through the river
    const cross = (r0 <= 4) != (r1 <= 4);
    if (cross && lv && !dropped && !jump && !arc) {
      const f = clamp((B.py + 4.5 * B.cell - p0.y) / ((p1.y - p0.y) || 1), .1, .9);
      setTimeout(() => { if (gen == B.gen) ripple(p0.x + (p1.x - p0.x) * f, lv, snd); }, dur * f * (charge ? 1 : .7));
    }
    setTimeout(() => {
      if (gen != B.gen) return;
      if (cap) smash(mover, victim, la, { t, cap: victim.pc, from, to, arc }, lv, snd);
      else { land(to, t, lv); if (snd) AU.move(t); }
      if (t == 6 && cross && lv) setTimeout(() => { if (gen == B.gen) promoted(to, lv); }, cap ? 140 : 40);
    }, dur);
    sync(b, true); // nothing else should differ, but if it does it is put right
    return dur + (cap && lv > 1 ? 60 : 0);
  }
  // a capture lands: the piece that is hit flashes, everything holds for a moment (full effects), then it is knocked off the board
  function smash(mover, victim, la, m, lv, snd) {
    const gen = B.gen, v = PVAL[m.cap & 7] || 1;
    if (snd) AU.capture(m.cap, m.t);
    victim.el.classList.add('hit');
    const burst = () => {
      if (gen != B.gen) { victim.el.remove(); return; }
      const a = B.xy(m.from), z = B.xy(m.to), len = Math.hypot(z.x - a.x, z.y - a.y) || 1, ux = (z.x - a.x) / len, uy = (z.y - a.y) / len;
      knock(victim, ux, uy, lv);
      if (!lv) return;
      impact(m.to, m, v, lv, ux, uy);
      if (lv > 1) {
        B.shake((v >= 9 ? 9 : v >= 4 ? 6 : v >= 2 ? 4 : 2.6) + (m.arc ? 2.5 : 0), v >= 4 || m.arc ? .46 : .34, v >= 4 || m.arc);
        if (v >= 9 || m.arc) screenFlash(m.arc ? .2 : .24);
      }
      mover.el.classList.add('hit'); setTimeout(() => mover.el.classList.remove('hit'), 90);
    };
    if (lv > 1) { if (la) { la.pause(); setTimeout(() => { try { la.play(); } catch (e) {} }, 60); } setTimeout(burst, 60); }
    else burst();
  }
  // the captured piece: into the tray of the player who took it when the screen has one (B.tray), otherwise knocked away
  function knock(victim, ux, uy, lv) {
    const node = victim.el, pc = victim.pc, spin = ux >= 0 ? 1 : -1;
    stopAnim(victim); node.classList.remove('hit', 'sel', 'chk', 'hov');
    if (!node.animate || !lv) { node.remove(); if (B.onTray) B.onTray(pc); return; }
    let rect = null; try { rect = B.tray ? B.tray(pc) : null; } catch (e) {}
    const fly = $('fly');
    if (rect && rect.width && fly) {
      const r = node.getBoundingClientRect();
      node.style.width = node.style.height = r.width + 'px'; node.style.setProperty('--ps', r.width + 'px');
      node.style.transform = tf(r.left, r.top); fly.appendChild(node);
      const tx = rect.left + rect.width / 2 - r.width / 2, ty = rect.top + rect.height / 2 - r.height / 2, sc = (rect.width / r.width).toFixed(3);
      const far = Math.hypot(tx - r.left, ty - r.top), dur = clamp(360 + far * .4, 430, 760), hgt = (Math.min(150, 36 + far * .22) / r.width * 100).toFixed(0);
      node.animate([{ transform: tf(r.left, r.top) }, { transform: tf(tx, ty) }], { duration: dur, easing: 'cubic-bezier(.3,0,.45,1)', fill: 'forwards' }).onfinish = () => { node.remove(); if (B.onTray) B.onTray(pc); };
      node.lastChild.animate([{ transform: 'none', filter: 'brightness(1.7)' }, { transform: `translateY(-${hgt}%) scale(1.16) rotate(${spin * 200}deg)`, filter: 'brightness(1)', offset: .42 }, { transform: `scale(${sc}) rotate(${spin * 360}deg)`, filter: 'brightness(1)' }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      node.firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * .35, fill: 'forwards' });
      return;
    }
    const far = B.ps * 1.5; node.style.zIndex = 1;
    node.lastChild.animate([{ transform: 'none', opacity: 1, filter: 'brightness(1.7)' },
      { transform: `translate(${(ux * far * .6).toFixed(1)}px,${(uy * far * .6 - B.ps * .5).toFixed(1)}px) rotate(${spin * 170}deg) scale(.86)`, opacity: 1, filter: 'brightness(1)', offset: .5 },
      { transform: `translate(${(ux * far).toFixed(1)}px,${(uy * far + B.ps * .1).toFixed(1)}px) rotate(${spin * 300}deg) scale(.4)`, opacity: 0, filter: 'brightness(1)' }], { duration: 460, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' });
    node.firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    setTimeout(() => { node.remove(); if (B.onTray) B.onTray(pc); }, 470);
  }

  // ---------------- particles on a canvas a little larger than the board ----------------
  const FX = { parts: [], raf: 0, ctx: null, dpr: 1, ox: 0, oy: 0, t: 0 };
  function sizeCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), m = Math.round(B.W * .3), w = B.W + m * 2, h = B.H + m * 2;
    if (FX.w == w && FX.h == Math.round(h)) return;
    FX.w = w; FX.h = Math.round(h);
    cv.style.left = cv.style.top = -m + 'px'; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    FX.dpr = dpr; FX.ox = m; FX.oy = m;
    try { FX.ctx = cv.getContext('2d'); } catch (e) { FX.ctx = null; }
  }
  function emit(list) { if (!FX.ctx) return; FX.parts.push(...list); if (!FX.raf) { FX.t = 0; FX.raf = requestAnimationFrame(loop); } }
  B.emit = emit;
  function loop(t) {
    const c = FX.ctx; if (!c) { FX.raf = 0; return; }
    const dt = FX.t ? Math.min(.034, (t - FX.t) / 1000) : .016; FX.t = t;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(FX.dpr, 0, 0, FX.dpr, FX.dpr * FX.ox, FX.dpr * FX.oy);
    FX.parts = FX.parts.filter(p => (p.age += dt) < p.life);
    for (const p of FX.parts) {
      if (p.age < 0) continue;   // not started yet
      const u = p.age / p.life;
      if (p.k == 'shard') {
        p.vy += p.g * dt; p.vx *= Math.pow(.35, dt); p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.max(0, 1 - u * u);
        c.beginPath(); p.pts.forEach((v, i) => i ? c.lineTo(v[0] * p.sz, v[1] * p.sz) : c.moveTo(v[0] * p.sz, v[1] * p.sz)); c.closePath();
        c.fillStyle = p.col; c.fill(); c.lineWidth = 1; c.strokeStyle = p.edge; c.stroke(); c.restore();
      } else if (p.k == 'spark') {
        const d = Math.pow(p.drag || .04, dt); p.vx *= d; p.vy = p.vy * d + (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, 1 - u);
        c.strokeStyle = p.col; c.lineWidth = p.w * (1 - u * .7); c.lineCap = 'round';
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke();
        c.globalCompositeOperation = 'source-over';
      } else if (p.k == 'ring') {
        const e = 1 - Math.pow(1 - u, 3), r = p.r0 + (p.r1 - p.r0) * e;
        c.globalAlpha = Math.max(0, (1 - u) * (p.a || .9)); c.strokeStyle = `rgb(${p.col})`; c.lineWidth = Math.max(.5, p.w * (1 - u));
        c.beginPath(); if (p.sy) c.ellipse(p.x, p.y, r, r * p.sy, 0, 0, Math.PI * 2); else c.arc(p.x, p.y, r, 0, Math.PI * 2); c.stroke();
      } else if (p.k == 'glow') {
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(${p.col},${(1 - u) * .9})`); g.addColorStop(1, `rgba(${p.col},0)`);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
        c.globalCompositeOperation = 'source-over';
      } else if (p.k == 'dust') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.1, dt); p.vy *= Math.pow(.1, dt);
        const r = p.r * (.5 + u * (p.grow || .9));
        c.globalAlpha = Math.max(0, (1 - u) * p.a); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
      } else if (p.k == 'trail') {
        // a streak from where the piece is now, back along the way it came
        const it = p.it, cur = B.items.includes(it) ? curXY(it) : null; if (!cur) continue;
        const x = cur.x + B.ps / 2, y = cur.y + B.ps / 2, dx = x - p.x0, dy = y - p.y0, len = Math.hypot(dx, dy);
        if (len < 2) continue;
        const L = Math.min(len, p.len), bx = x - dx / len * L, by = y - dy / len * L, fade = u > .7 ? (1 - u) / .3 : 1;
        const g = c.createLinearGradient(x, y, bx, by);
        g.addColorStop(0, `rgba(${p.col},${.5 * fade})`); g.addColorStop(1, `rgba(${p.col},0)`);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; c.strokeStyle = g; c.lineWidth = p.w; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.lineTo(bx, by); c.stroke();
        c.globalCompositeOperation = 'source-over';
      }
    }
    c.globalAlpha = 1;
    if (FX.parts.length) FX.raf = requestAnimationFrame(loop);
    else { FX.raf = 0; FX.t = 0; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); }
  }
  const poly = () => { const n = 3 + (Math.random() * 2 | 0), out = [], a0 = Math.random() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2 + (Math.random() - .5) * .8, r = .55 + Math.random() * .5; out.push([Math.cos(a) * r, Math.sin(a) * r]); } return out; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const fxCol = () => SURF[theme()].fx;
  // where a capture lands: sparks thrown mostly onward, chips of ivory, a shock ring and a flash; the cannon adds fire and smoke
  function impact(sq, m, v, lv, ux, uy) {
    if (!lv || !B.W) return;
    const c = B.xy(sq), s = B.cell, big = lv > 1, out = [], a0 = Math.atan2(uy, ux);
    const ns = big ? 9 + v * 2 : 5;
    for (let i = 0; i < ns; i++) {
      const a = i % 3 ? a0 + (Math.random() - .5) * 2.6 : Math.random() * 6.28, sp = s * rnd(5, 13);
      out.push({ k: 'spark', x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(.22, .5), age: 0, col: SPARK[i % 4], w: s * rnd(.04, .08), drag: .02 });
    }
    const nc = big ? 5 + Math.round(v * .8) : 3;
    for (let i = 0; i < nc; i++) {
      const a = a0 + (Math.random() - .5) * 3.4, sp = s * rnd(2.2, 5.5 + v * .3);
      out.push({ k: 'shard', x: c.x, y: c.y - s * .08, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - s * 2.6, g: s * 15, rot: Math.random() * 6, vr: (Math.random() - .5) * 22, life: rnd(.45, .85), age: 0, sz: s * rnd(.05, .11), pts: poly(), col: CHIP[i % 4], edge: 'rgba(120,96,60,.5)' });
    }
    out.push({ k: 'ring', x: c.x, y: c.y, r0: s * .3, r1: s * (1.15 + v * .07), w: s * .13, life: .42, age: 0, col: '255,236,200' });
    if (big && v >= 4) out.push({ k: 'ring', x: c.x, y: c.y, r0: s * .25, r1: s * (1.9 + v * .09), w: s * .06, life: .6, age: 0, col: '255,200,120' });
    out.push({ k: 'glow', x: c.x, y: c.y, r: s * (1 + v * .08), life: .3, age: 0, col: '255,226,180' });
    for (let i = 0; i < (big ? 6 : 3); i++) { const a = Math.random() * 6.28, sp = s * rnd(.8, 2); out.push({ k: 'dust', x: c.x, y: c.y + s * .1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6, r: s * rnd(.12, .22), life: rnd(.4, .7), age: 0, a: .3, col: `rgba(${fxCol()},1)` }); }
    if (m.arc) {
      // the cannon: a burst of fire, embers that climb, and smoke
      for (let i = 0; i < (big ? 22 : 8); i++) { const a = Math.random() * 6.28, sp = s * rnd(3, 11); out.push({ k: 'spark', x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - s * 2, g: -s * 3, life: rnd(.35, .8), age: 0, col: FIRE[i % 4], w: s * rnd(.05, .1), drag: .05 }); }
      for (let i = 0; i < (big ? 7 : 3); i++) { const a = Math.random() * 6.28, sp = s * rnd(1.2, 2.6); out.push({ k: 'dust', x: c.x + Math.cos(a) * s * .45, y: c.y + Math.sin(a) * s * .35, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .5 - s * 2.2, r: s * rnd(.2, .34), grow: 1.7, life: rnd(.5, .85), age: -i * .02, a: .2, col: i % 2 ? 'rgba(96,82,76,1)' : 'rgba(176,160,148,1)' }); }
      out.push({ k: 'glow', x: c.x, y: c.y, r: s * 2.3, life: .38, age: 0, col: '255,170,70' });
      out.push({ k: 'ring', x: c.x, y: c.y, r0: s * .3, r1: s * 2.6, w: s * .16, life: .5, age: 0, col: '255,186,96' });
    }
    emit(out);
  }
  // a quiet landing: a little dust and a thin ring; the heavy pieces press harder
  function land(sq, t, lv) {
    if (!lv || !B.W) return;
    const c = B.xy(sq), s = B.cell, heavy = t == 2 || t == 0, out = [], col = `rgba(${fxCol()},1)`;
    for (let i = 0; i < (lv > 1 ? (heavy ? 9 : 6) : 3); i++) {
      const dir = i % 2 ? 1 : -1, a = Math.random() * 1.2, sp = s * rnd(.8, heavy ? 2.4 : 1.7);
      out.push({ k: 'dust', x: c.x + dir * s * .2, y: c.y + s * .3, vx: dir * Math.cos(a) * sp, vy: -Math.sin(a) * sp * .3, r: s * rnd(.09, .17), life: rnd(.4, .65), age: 0, a: .3, col });
    }
    if (lv > 1) out.push({ k: 'ring', x: c.x, y: c.y, r0: s * .4, r1: s * (heavy ? 1 : .8), w: s * .045, life: .34, age: 0, a: .7, col: t == 0 ? '255,214,130' : fxCol() });
    emit(out);
    if (lv > 1 && t == 2) B.shake(1.8, .24);
  }
  B.dust = sq => land(sq, 6, lvl());
  // a soldier that has crossed the river: it can now step sideways, so it gets a small fanfare
  function promoted(sq, lv) {
    const c = B.xy(sq), s = B.cell, out = [];
    out.push({ k: 'ring', x: c.x, y: c.y, r0: s * .42, r1: s * 1.05, w: s * .08, life: .55, age: 0, col: '255,214,130' });
    for (let i = 0; i < (lv > 1 ? 10 : 4); i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, sp = s * rnd(2, 5); out.push({ k: 'spark', x: c.x + (Math.random() - .5) * s * .5, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: s * 2, life: rnd(.4, .75), age: 0, col: SPARK[i % 4], w: s * .05, drag: .1 }); }
    emit(out);
  }
  // rings spreading on the river where a piece goes through it
  function ripple(x, lv, snd) {
    if (!lv || !B.W) return;
    const s = B.cell, y = B.py + 4.5 * s, out = [], col = fxCol();
    for (let i = 0; i < (lv > 1 ? 3 : 2); i++) out.push({ k: 'ring', x, y, r0: s * .12, r1: s * (.7 + i * .32), sy: .42, w: s * .05, life: .62 + i * .16, age: -i * .1, a: .6, col });
    if (lv > 1) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 1.5, sp = s * rnd(1.4, 3.2); out.push({ k: 'spark', x: x + (Math.random() - .5) * s * .4, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: s * 9, life: rnd(.3, .5), age: 0, col: `rgb(${col})`, w: s * .04, drag: .3 }); }
    emit(out);
    if (snd) AU.splash();
  }
  function trail(it, p0, dur, lv) {
    emit([{ k: 'trail', it, x0: p0.x, y0: p0.y, len: B.cell * 2.6, w: B.ps * .55, life: dur / 1000 + .16, age: 0, col: fxCol() }]);
  }
  B.shake = (amp, sd, punch) => {
    if (lvl() < 2) return;
    el.classList.remove('shake', 'punch'); void el.offsetWidth;
    el.style.setProperty('--amp', amp); el.style.setProperty('--sd', sd + 's');
    el.classList.add('shake'); if (punch) el.classList.add('punch');
    clearTimeout(B.shT); B.shT = setTimeout(() => el.classList.remove('shake', 'punch'), sd * 1000 + 80);
  };
  // check: a red beam from each attacker to the general, which flinches. Checkmate: the general is struck down and the board cracks
  B.checkFx = (k, att, mate) => {
    const it = itemAt(k), lv = lvl(), gen = B.gen;
    if (it && face(it).animate && !RM.matches) run(it, face(it), [{ transform: 'none' }, { transform: 'translateX(-9%) rotate(-7deg)' }, { transform: 'translateX(8%) rotate(6deg)' }, { transform: 'translateX(-6%) rotate(-4deg)' }, { transform: 'translateX(4%) rotate(2deg)' }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
    if (!lv || !B.W) return;
    (att || []).forEach(a => beam(a, k, mate));
    const c = B.xy(k), s = B.cell, out = [];
    for (let i = 0; i < (lv > 1 ? 14 : 6); i++) { const a = Math.random() * Math.PI * 2, sp = s * rnd(3, 8); out.push({ k: 'spark', x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(.3, .6), age: 0, col: i % 2 ? '#ff8a7a' : '#ffd0c4', w: s * .045, drag: .03 }); }
    out.push({ k: 'ring', x: c.x, y: c.y, r0: s * .35, r1: s * (mate ? 2.4 : 1.5), w: s * .12, life: .5, age: 0, col: '255,90,80' });
    emit(out);
    if (!mate) { if (lv > 1) B.shake(3.5, .3); return; }
    setTimeout(() => {
      if (gen != B.gen) return;
      const kt = itemAt(k); if (kt) kt.el.classList.add('fallen');
      if (lv > 1) { cracks(k); B.shake(14, .7, true); }
      emit([{ k: 'glow', x: c.x, y: c.y, r: s * 3, life: .6, age: 0, col: '255,120,90' }, { k: 'ring', x: c.x, y: c.y, r0: s * .4, r1: s * 5, w: s * .12, life: .7, age: 0, a: .7, col: '255,236,200' }]);
    }, 380);
  };
  function svgEl(tag, attrs) { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function beam(a, k, mate) {
    const p = B.xy(a), q2 = B.xy(k), len = Math.hypot(q2.x - p.x, q2.y - p.y);
    const g = svgEl('g', {});
    const base = { x1: p.x, y1: p.y, x2: q2.x, y2: q2.y, class: 'beam', 'stroke-dasharray': len, 'stroke-dashoffset': len };
    const glow = svgEl('line', Object.assign({ stroke: mate ? 'rgba(255,90,60,.9)' : 'rgba(255,60,60,.75)', 'stroke-width': B.cell * .26, filter: `url(#glow${uid})` }, base));
    const core = svgEl('line', Object.assign({ stroke: '#fff1e8', 'stroke-width': B.cell * .06 }, base));
    g.appendChild(glow); g.appendChild(core); fxg.appendChild(g);
    if (!g.animate) { setTimeout(() => g.remove(), 900); return; }
    [glow, core].forEach(l => l.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 200, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' }));
    g.animate([{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: mate ? 1400 : 950, fill: 'forwards' }).onfinish = () => g.remove();
  }
  // cracks spreading over the board from the general's point (they stay until the position changes)
  function cracks(k) {
    const c = B.xy(k), s = B.cell, g = svgEl('g', { class: 'crackset' });
    const N = 9, a0 = Math.random() * 6;
    for (let i = 0; i < N; i++) {
      let a = a0 + i / N * Math.PI * 2 + (Math.random() - .5) * .5, x = c.x, y = c.y, d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
      const len = s * (1.6 + Math.random() * 2.8), seg = 6 + (Math.random() * 4 | 0);
      const pts = [];
      for (let j = 0; j < seg; j++) { a += (Math.random() - .5) * .7; const st = len / seg * (.6 + Math.random() * .8); x += Math.cos(a) * st; y += Math.sin(a) * st; d += `L${x.toFixed(1)} ${y.toFixed(1)}`; pts.push([x, y, a]); }
      // a branch off the middle of some cracks
      if (Math.random() < .6) { const [bx, by, ba] = pts[pts.length >> 1]; let x2 = bx, y2 = by, b2 = ba + (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .5), d2 = `M${bx.toFixed(1)} ${by.toFixed(1)}`; for (let j = 0; j < 3; j++) { b2 += (Math.random() - .5) * .6; x2 += Math.cos(b2) * s * .35; y2 += Math.sin(b2) * s * .35; d2 += `L${x2.toFixed(1)} ${y2.toFixed(1)}`; } d += d2; }
      const w = (s * (.07 - i * .002)).toFixed(2);
      const sh = svgEl('path', { d, class: 'crack', stroke: 'rgba(10,2,4,.8)', 'stroke-width': w });
      const hi = svgEl('path', { d, class: 'crack', stroke: 'rgba(255,236,214,.5)', 'stroke-width': (w * .38).toFixed(2), transform: 'translate(.8 .8)' });
      [sh, hi].forEach(p => { g.appendChild(p); const L = len * 1.6; p.setAttribute('stroke-dasharray', L); p.setAttribute('stroke-dashoffset', L); if (p.animate) p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' }); else p.setAttribute('stroke-dashoffset', 0); });
    }
    let cp = fxs.querySelector('#cc' + uid);
    if (!cp) { cp = svgEl('clipPath', { id: 'cc' + uid }); cp.appendChild(svgEl('rect', { x: 0, y: 0 })); fxs.querySelector('defs').appendChild(cp); }
    cp.firstChild.setAttribute('width', B.W); cp.firstChild.setAttribute('height', B.H); cp.firstChild.setAttribute('rx', 12);
    g.setAttribute('clip-path', `url(#cc${uid})`);
    fxg.appendChild(g); B.cracked = true;
  }
  // the start of a game: the pieces drop onto their points, row by row
  B.dropIn = quiet => {
    if (RM.matches || !el.animate || !B.W) return;
    const rows = {};
    B.items.forEach(it => {
      const p = B.xy(it.sq), row = Math.round((p.y - B.py) / B.cell), col = Math.round((p.x - B.pad) / B.cell), delay = row * 46 + Math.abs(col - 4) * 16 + (row > 4 ? 90 : 0);
      run(it, face(it), [{ transform: 'translateY(-170%) scale(1.16)', opacity: 0 }, { transform: 'translateY(4%) scale(1.07,.9)', opacity: 1, offset: .78 }, { transform: 'none', opacity: 1 }], { duration: 420, delay, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'backwards' });
      run(it, shad(it), [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay, easing: 'ease-in', fill: 'backwards' });
      rows[row] = Math.max(rows[row] || 0, delay + 330);
    });
    if (!quiet) Object.keys(rows).forEach((r, i) => setTimeout(() => AU.drop(i), rows[r]));
  };

  // ---------------- tapping and dragging ----------------
  // B.ctl: { can(sq), sel(), select(sq), dests(from) → [to], move(from, to, dropped), other(sq) }
  let drag = null, overEl = null, hovIt = null, dCache = null;
  const dests = from => { if (!dCache || dCache.from != from) dCache = { from, list: B.ctl ? B.ctl.dests(from) : [] }; return dCache.list; };
  function setOver(s) {
    if (s < 0) { if (overEl) { overEl.remove(); overEl = null; } return; }
    if (!overEl || !overEl.isConnected) { overEl = document.createElement('div'); overEl.className = 'mk over'; overEl.innerHTML = '<i></i>'; marks.appendChild(overEl); }
    const p = B.xy(s); overEl.style.transform = tf(p.x, p.y);
  }
  function setHov(it) { if (hovIt === it) return; if (hovIt) hovIt.el.classList.remove('hov'); hovIt = it; if (it) it.el.classList.add('hov'); }
  el.addEventListener('pointerdown', e => {
    if (!B.ctl || (e.button != null && e.button > 0)) return;
    const sq = B.hit(e.clientX, e.clientY); if (sq < 0) return;
    const c = B.ctl, cur = c.sel();
    dCache = null;
    if (cur >= 0 && sq != cur && dests(cur).includes(sq)) { c.move(cur, sq, false); return; }
    if (c.can(sq)) {
      const it = itemAt(sq); if (!it) return;
      const was = cur == sq;
      if (!was) c.select(sq);
      if (e.pointerType == 'touch' && !B.dragTouch) { if (was) c.select(-1); return; }
      drag = { sq, x0: e.clientX, y0: e.clientY, was, on: false, id: e.pointerId, it, touch: e.pointerType == 'touch' };
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
      if (e.pointerType != 'touch') e.preventDefault();
      return;
    }
    c.other(sq);
  });
  el.addEventListener('pointermove', e => {
    if (!drag || e.pointerId != drag.id) {
      // a mouse over the board: the piece under it rises a little when it can be moved
      if (e.pointerType != 'mouse' || !B.ctl || drag) return;
      const s = B.hit(e.clientX, e.clientY), c = B.ctl, it = s >= 0 && c.can(s) ? itemAt(s) : null;
      setHov(it || null);
      el.style.cursor = it ? 'grab' : s >= 0 && c.sel() >= 0 && dests(c.sel()).includes(s) ? 'pointer' : 'default';
      return;
    }
    const d = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
    if (!drag.on) {
      if (d < Math.max(6, B.ps * .16)) return;
      if (!B.items.includes(drag.it)) { drag = null; return; }
      drag.on = true; stopAnim(drag.it); setHov(null); drag.it.el.classList.add('drag'); el.style.cursor = 'grabbing';
    }
    // under a finger the piece is held a little higher, so it can be seen
    const r = el.getBoundingClientRect(), up = drag.touch ? B.ps * .9 : 0;
    drag.it.el.style.transform = tf(e.clientX - r.left - B.ps / 2, e.clientY - r.top - up - B.ps / 2);
    const s = B.hit(e.clientX, e.clientY - up);
    drag.over = s >= 0 && s != drag.sq && dests(drag.sq).includes(s) ? s : -1;
    setOver(drag.over);
  });
  const endDrag = (e, cancel) => {
    if (!drag || e.pointerId != drag.id) return;
    const dg = drag; drag = null; setOver(-1); el.style.cursor = '';
    if (dg.on) {
      dg.it.el.classList.remove('drag');
      const s = cancel ? -1 : dg.over;
      if (s >= 0 && B.ctl && B.items.includes(dg.it) && dg.it.sq == dg.sq) B.ctl.move(dg.sq, s, true);
      else if (B.items.includes(dg.it)) slide(dg.it, dg.it.sq, { dur: 180 });
    } else if (dg.was && !cancel && B.ctl) B.ctl.select(-1);
  };
  el.addEventListener('pointerup', e => endDrag(e, false));
  el.addEventListener('pointercancel', e => endDrag(e, true));
  el.addEventListener('lostpointercapture', e => { if (drag && e.pointerId == drag.id) endDrag(e, true); });
  el.addEventListener('pointerleave', () => { if (!drag) setHov(null); });

  // ---------------- marks: last move, selection, check, legal moves, arrows, move badges ----------------
  B.marks = m => {
    B.lastMarks = m; dCache = null;
    let h = '';
    const at = (sq, cls, st) => { const { x, y } = B.xy(sq); return `<div class="mk ${cls}" style="transform:${tf(x, y)}${st || ''}"><i></i></div>`; };
    // only marks that just changed play their entrance; a repaint for some other reason leaves them still
    const fresh = (k, v) => { const f = B.keys[k] !== v; B.keys[k] = v; return f; };
    const lastK = m.last ? m.last.join() : '', dotK = (m.dots || []).map(d => d.sq).join() + '@' + m.sel;
    const fl = fresh('last', lastK) && lastK ? ' fresh' : '', fd = fresh('dots', dotK);
    // the brackets round the last move's target come in when the piece lands, not before
    const wait = Math.max(0, (B.landAt || 0) - performance.now());
    if (m.last) h += at(m.last[0], 'from' + fl) + at(m.last[1], 'to' + (fl || wait > 0 ? ' fresh' : ''), `;--d:${Math.max(fl ? 120 : 0, wait).toFixed(0)}ms`);
    // a check shows once the piece that gives it has landed
    const late = wait > 0 && m.check >= 0;
    clearTimeout(B.chkT); if (late) B.chkT = setTimeout(() => { if (B.lastMarks) B.marks(B.lastMarks); }, wait + 20);
    if (m.check >= 0 && !late) h += at(m.check, 'chk' + (fresh('chk', m.check) ? ' fresh' : ''));
    if (m.check < 0) B.keys.chk = -1;
    if (m.sel >= 0) h += at(m.sel, 'sel');
    const [sr, scc] = m.sel >= 0 ? rc(m.sel) : [0, 0];
    (m.dots || []).forEach(d => {
      const [r, c] = rc(d.sq), del = fd ? Math.min(200, (Math.abs(r - sr) + Math.abs(c - scc)) * 28) : 0;
      h += at(d.sq, (d.cap ? 'ring' : 'dot') + (fd ? ' fresh' : ''), `;--d:${del}ms`);
    });
    const keep = overEl && overEl.isConnected ? overEl : null;
    marks.innerHTML = h; if (keep) marks.appendChild(keep);
    B.items.forEach(it => { it.el.classList.toggle('sel', it.sq == m.sel); it.el.classList.toggle('chk', it.sq == m.check && !late); });
    let a = '<defs>' + Object.keys(ACOL).map(k => `<marker id="ah${k}${uid}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0 10 5 0 10z" fill="${ACOL[k]}"/></marker>`).join('') + '</defs>';
    const fa = fresh('arrows', (m.arrows || []).map(ar => ar.mv + (ar.color || '')).join());
    (m.arrows || []).forEach(ar => {
      if (!ar.mv) return;
      const p1 = B.xy(SRC(ar.mv)), p2 = B.xy(DST(ar.mv)), dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy) || 1;
      const sh = B.cell * .18, ex = p2.x - dx / len * B.cell * .32, ey = p2.y - dy / len * B.cell * .32, sx = p1.x + dx / len * sh, sy = p1.y + dy / len * sh;
      const k = ACOL[ar.color] ? ar.color : 'green', col = ACOL[k];
      const op = ar.op || .9, wd = B.cell * (ar.thin ? .1 : .15);
      a += `<g class="ar${fa ? ' fresh' : ''}" style="--tx:${(-dx * .18).toFixed(1)}px;--ty:${(-dy * .18).toFixed(1)}px"><line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${col}" stroke-width="${wd.toFixed(1)}" stroke-linecap="round" opacity="${op}" marker-end="url(#ah${k}${uid})" ${ar.dash ? `stroke-dasharray="${(B.cell * .2).toFixed(1)} ${(B.cell * .16).toFixed(1)}"` : ''}/>
        <circle cx="${p1.x.toFixed(1)}" cy="${p1.y.toFixed(1)}" r="${(B.cell * .12).toFixed(1)}" fill="${col}" opacity="${op}"/></g>`;
    });
    arrows.innerHTML = a;
    let bh = '';
    if (m.badge) {
      const { x, y } = B.xy(m.badge.sq);
      bh = `<div class="bdgw" style="transform:${tf(x + B.ps * .26, y - B.ps * .7)}"><div class="bdg ${CLS[m.badge.cls].c}">${clsT(m.badge.cls)}</div></div>`;
    }
    badges.innerHTML = bh;
  };
  surface();
  BOARDS.push(B);
  return B;
}
