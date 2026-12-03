// ===== the board: squares, pieces that slide and jump, drag and drop, marks, arrows, and the impact effects =====
const CLS = { book: 'c-book', best: 'c-best', good: 'c-good', slow: 'c-slow', err: 'c-err', blun: 'c-blun' };
const clsT = k => k == 'book' ? '<svg viewBox="0 0 24 24"><use href="#i-book"/></svg>' : T('cls')[k][0];
const clsN = k => T('cls')[k][1];
let boardUid = 0;
const BOARDS = [];
const SVGNS = 'http://www.w3.org/2000/svg';
// shard colours: pearl and obsidian, as the pieces are drawn
const SHARD = { w: ['#ffffff', '#f6efe0', '#e1d3b6', '#bfae8e'], b: ['#8f87ac', '#544b70', '#2c2542', '#17111f'] };
const SPARK = ['#fff6dc', '#ffd98a', '#ffc35e', '#ffffff'];
const ACOL = { green: '#3fd08f', orange: '#f0913a', blue: '#6aa5f5', red: '#ff5a4e' };

// ---------------- board looks ----------------
// Each look: the two square colours, the ink for the coordinates, the tints for the last move and the picked square,
// the frame around the squares, and how the surface is drawn (tex). The names shown are in i18n (sNight, sWood, ...).
const THEMES = {
  night: { lt: '#c7b9ea', dk: '#7663ad', inkL: '#5b4890', inkD: '#e6ddfb', hl: '255,205,84', ha: .6, sel: '255,228,138', dot: '24,12,52', fr: ['#4a3d76', '#1b1433', '#0f0a1f', '#33295a'], glow: '150,110,255', tex: 'gem', vein: ['255,255,255', '70,40,140'] },
  wood: { lt: '#ecd8b2', dk: '#ab7a4d', inkL: '#8a5d36', inkD: '#f6e7cc', hl: '255,214,64', ha: .5, sel: '255,232,120', dot: '60,30,8', fr: ['#6a4526', '#2e1a0c', '#1c0f06', '#4f331c'], glow: '255,170,90', tex: 'wood' },
  jade: { lt: '#e6edd6', dk: '#6f9c79', inkL: '#4f7a58', inkD: '#eef4e2', hl: '255,224,84', ha: .52, sel: '255,238,140', dot: '10,40,20', fr: ['#35574a', '#12241c', '#0a1611', '#284438'], glow: '90,220,160', tex: 'stone', vein: ['255,255,255', '30,90,60'] },
  sea: { lt: '#dce7f2', dk: '#6c90bd', inkL: '#4a6e9c', inkD: '#e8f0f9', hl: '255,214,96', ha: .62, sel: '255,232,150', dot: '10,28,60', fr: ['#33507a', '#111d33', '#0a1222', '#25395c'], glow: '100,160,255', tex: 'gem', vein: ['255,255,255', '40,80,140'] },
  rose: { lt: '#f7e4e2', dk: '#c98b99', inkL: '#a5637a', inkD: '#fdeeee', hl: '255,208,92', ha: .58, sel: '255,230,150', dot: '70,16,40', fr: ['#703a55', '#2a1222', '#1a0a15', '#532b40'], glow: '255,130,170', tex: 'stone', vein: ['255,255,255', '150,60,90'] },
  slate: { lt: '#d7dade', dk: '#6c7380', inkL: '#555c69', inkD: '#eceef1', hl: '255,210,90', ha: .58, sel: '255,230,150', dot: '14,18,28', fr: ['#474d5a', '#191c23', '#0e1015', '#343946'], glow: '170,190,230', tex: 'gem', vein: ['255,255,255', '40,50,70'] },
};
const themeOf = k => THEMES[k] ? k : 'night';
const rndSeed = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const tone = (h, k) => { const f = v => Math.round(clamp(v * (1 + k), 0, 255)), [r, g, b] = hexRgb(h); return `rgb(${f(r)},${f(g)},${f(b)})`; };
// what each kind of surface adds to one square (the square is already filled and clipped); u is one screen pixel
const TEX = {
  // inlaid wood: grain running across the square, a little different on every square
  wood(c, x, y, w, h, dark, rnd, u) {
    const n = 10 + (rnd() * 7 | 0);
    for (let i = 0; i < n; i++) {
      const yy = y + (i + rnd()) / n * h, a = (dark ? .05 : .03) + rnd() * (dark ? .13 : .075), bend = (rnd() - .5) * h * .16;
      c.strokeStyle = rnd() < .22 ? `rgba(255,228,184,${(a * .9).toFixed(3)})` : `rgba(${dark ? '40,17,4' : '104,62,24'},${a.toFixed(3)})`;
      c.lineWidth = u * (.6 + rnd() * 1.5);
      c.beginPath(); c.moveTo(x - 2, yy); c.bezierCurveTo(x + w * .33, yy + bend, x + w * .66, yy - bend * .6, x + w + 2, yy + (rnd() - .5) * h * .06); c.stroke();
    }
    if (rnd() < .5) { const by = y + rnd() * h, g = c.createLinearGradient(0, by - h * .16, 0, by + h * .16); g.addColorStop(0, 'rgba(60,28,8,0)'); g.addColorStop(.5, `rgba(60,28,8,${dark ? .1 : .055})`); g.addColorStop(1, 'rgba(60,28,8,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); }
  },
  // polished stone: soft clouds and a vein or two
  stone(c, x, y, w, h, dark, rnd, u, th) {
    TEX.gem(c, x, y, w, h, dark, rnd, u, th);
    const n = rnd() < .7 ? 1 + (rnd() * 1.6 | 0) : 0, col = th.vein[dark ? 0 : 1];
    for (let i = 0; i < n; i++) {
      let px = x + rnd() * w, py = y + rnd() * h, ang = rnd() * Math.PI * 2;
      px -= Math.cos(ang) * w * .7; py -= Math.sin(ang) * h * .7;
      c.beginPath(); c.moveTo(px, py);
      for (let j = 0; j < 7; j++) { ang += (rnd() - .5) * .85; px += Math.cos(ang) * w * .24; py += Math.sin(ang) * h * .24; c.lineTo(px, py); }
      c.lineJoin = c.lineCap = 'round';
      c.strokeStyle = `rgba(${col},${dark ? .055 : .05})`; c.lineWidth = u * (2.2 + rnd() * 2.6); c.stroke();
      c.strokeStyle = `rgba(${col},${dark ? .1 : .075})`; c.lineWidth = u * .7; c.stroke();
    }
  },
  // cut glass: only soft clouds of light and shade, so every square is a little different
  gem(c, x, y, w, h, dark, rnd, u, th) {
    for (let i = 0; i < 3; i++) {
      const bx = x + rnd() * w, by = y + rnd() * h, br = w * (.3 + rnd() * .45), a = .035 + rnd() * .045, lightOne = rnd() < .55, g = c.createRadialGradient(bx, by, 0, bx, by, br);
      // a dark cloud on a light square reads as a smudge, so those are fainter
      g.addColorStop(0, lightOne ? `rgba(255,255,255,${a.toFixed(3)})` : `rgba(${th.dot},${(a * (dark ? 1 : .45)).toFixed(3)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(x, y, w, h);
    }
  },
};
// the 64 squares drawn on a canvas: flat colour, the surface, a soft light across each square and a hairline bevel
function paintSquares(cv, W, key) {
  const th = THEMES[key], dpr = Math.min(2, window.devicePixelRatio || 1), px = Math.round(W * dpr), s = px / 8;
  let c = null; try { cv.width = cv.height = px; c = cv.getContext('2d'); } catch (e) {}
  if (!c) return false;
  const rnd = rndSeed(key.length * 7919 + key.charCodeAt(0) * 131 + key.charCodeAt(1)), u = dpr;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const dark = (r + f) % 2 == 1, x = Math.round(f * s), y = Math.round(r * s), w = Math.round((f + 1) * s) - x, h = Math.round((r + 1) * s) - y;
    c.fillStyle = tone(dark ? th.dk : th.lt, (rnd() - .5) * (dark ? .07 : .035));
    c.fillRect(x, y, w, h);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    TEX[th.tex](c, x, y, w, h, dark, rnd, u, th);
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, `rgba(255,255,255,${dark ? .1 : .16})`); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(0,0,0,${dark ? .1 : .05})`);
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = `rgba(255,255,255,${dark ? .1 : .22})`; c.fillRect(x, y, w, u); c.fillRect(x, y, u, h);
    c.fillStyle = `rgba(0,0,0,${dark ? .16 : .09})`; c.fillRect(x, y + h - u, w, u); c.fillRect(x + w - u, y, u, h);
    c.restore();
  }
  return true;
}
// a small picture of a look, for the settings sheet
const themeSwatch = k => { const t = THEMES[k]; return `<i class="tsw" style="--a:${t.lt};--b:${t.dk};--f:${t.fr[1]}"></i>`; };

function Board(el, fxCap) {
  const uid = ++boardUid;
  el.innerHTML = '<div class="sqs"><canvas class="sqc"></canvas></div><i class="tg t"></i><i class="tg b"></i><svg class="coords"></svg><div class="layer hls"></div><div class="layer pieces"></div><div class="layer marks"></div>' +
    `<svg class="arrows"></svg><svg class="notes"></svg><svg class="fxs"><defs><filter id="glow${uid}" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2400" height="2400"><feGaussianBlur stdDeviation="5"/></filter></defs><g class="fxg"></g></svg>` +
    '<div class="layer badges"></div><canvas class="fxc"></canvas>';
  const q = s => el.querySelector(s);
  const sqc = q('.sqc'), coords = q('.coords'), hls = q('.hls'), pcsL = q('.pieces'), marks = q('.marks'), arrows = q('.arrows'), notes = q('.notes'), fxs = q('.fxs'), fxg = q('.fxg'), badges = q('.badges'), cv = q('.fxc');
  const B = { el, flip: false, sq: 40, W: 0, items: [], lastMarks: null, keys: {}, gen: 0, fxCap: fxCap == null ? 2 : fxCap, ctl: null, promoOpen: false, theme: '' };
  const lvl = () => Math.min(fxLv(), B.fxCap);
  const tf = (x, y) => `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
  // top-left corner of a square, and its centre, in board pixels
  B.xy = sq => { let f = sq & 7, r = sq >> 4; if (B.flip) { f = 7 - f; r = 7 - r; } return { x: f * B.sq, y: (7 - r) * B.sq }; };
  B.mid = sq => { const p = B.xy(sq); return { x: p.x + B.sq / 2, y: p.y + B.sq / 2 }; };
  B.hit = (cx, cy) => {
    const r = el.getBoundingClientRect(), s = r.width / 8;
    let f = Math.floor((cx - r.left) / s), rk = 7 - Math.floor((cy - r.top) / s);
    if (f < 0 || f > 7 || rk < 0 || rk > 7) return -1;
    if (B.flip) { f = 7 - f; rk = 7 - rk; }
    return rk * 16 + f;
  };
  const itemAt = s => B.items.find(it => it.sq == s);
  B.itemAt = itemAt;
  const place = (node, sq) => { const p = B.xy(sq); node.style.transform = tf(p.x, p.y); };
  function curXY(it) {
    const m = getComputedStyle(it.el).transform;
    if (m && m != 'none') { const v = m.match(/matrix\(([^)]+)\)/); if (v) { const a = v[1].split(',').map(Number); return { x: a[4], y: a[5] }; } }
    return B.xy(it.sq);
  }
  function stopAnim(it) {
    if (it.el.getAnimations) { it.el.getAnimations({ subtree: true }).forEach(a => a.cancel()); it.el.firstChild.getAnimations().forEach(a => a.cancel()); }
    it.el.classList.remove('moving'); it.anim = null;
  }
  // fr: the width of the frame around the squares
  B.size = (W, fr) => {
    W = Math.max(8, Math.floor(W / 8) * 8); // whole pixels per square keep the edges crisp
    if (fr != null) el.style.setProperty('--fr', fr + 'px');
    if (W == B.W) return;
    B.W = W; B.sq = W / 8;
    el.style.width = el.style.height = W + 'px'; el.style.setProperty('--sq', B.sq + 'px');
    drawCoords(); paint();
    B.items.forEach(it => { stopAnim(it); place(it.el, it.sq); });
    if (B.lastMarks) B.marks(B.lastMarks);
    drawNotes();
    sizeCanvas();
  };
  function paint() { if (B.W) el.classList.toggle('drawn', paintSquares(sqc, B.W, B.theme)); }
  function drawCoords() {
    if (!B.W) return;
    const s = B.sq, f = n => n.toFixed(1);
    let h = '';
    if (DB.settings.coords) {
      // letters in the bottom right corner of the bottom row, numbers in the top left corner of the left column,
      // each in the colour of the other squares
      for (let c = 0; c < 8; c++) h += `<text class="${c % 2 ? 'l' : 'd'}" x="${f((c + 1) * s - s * .055)}" y="${f(8 * s - s * .07)}" text-anchor="end">${'abcdefgh'[B.flip ? 7 - c : c]}</text>`;
      for (let r = 0; r < 8; r++) h += `<text class="${r % 2 ? 'd' : 'l'}" x="${f(s * .06)}" y="${f(r * s + s * .215)}">${B.flip ? r + 1 : 8 - r}</text>`;
    }
    coords.setAttribute('viewBox', `0 0 ${B.W} ${B.W}`); coords.innerHTML = h;
    for (const v of [arrows, notes, fxs]) v.setAttribute('viewBox', `0 0 ${B.W} ${B.W}`);
  }
  function makePiece(pc) { const d = document.createElement('div'); d.className = 'pc'; d.innerHTML = `<div class="in">${pcSvg(pc)}</div>`; return d; }
  function add(pc, sq) { const node = makePiece(pc); place(node, sq); pcsL.appendChild(node); const it = { el: node, sq, pc, anim: null }; return it; }
  B.setFlip = f => {
    f = !!f; el.classList.toggle('flipped', f);
    if (B.flip == f) return;
    B.flip = f; drawCoords(); B.items.forEach(it => { stopAnim(it); place(it.el, it.sq); }); clearFx(); if (B.lastMarks) B.marks(B.lastMarks); drawNotes();
    // the side to move is now at the other edge
    const b = el.classList.contains('turn-b'), t = el.classList.contains('turn-t'); el.classList.toggle('turn-b', t); el.classList.toggle('turn-t', b);
  };
  // turn the board round with a spin; the pieces turn the other way so they stay upright
  B.spinFlip = f => {
    f = !!f; if (f == B.flip) return;
    if (!el.animate || RM.matches || !B.W) { B.setFlip(f); return; }
    const ease = 'cubic-bezier(.6,0,.3,1)', dur = 520;
    el.classList.add('spin'); // the line of light for the side to move is hidden while the board turns
    const a = el.animate([{ transform: 'none' }, { transform: 'rotate(90deg) scale(.9)', offset: .5 }, { transform: 'rotate(180deg)' }], { duration: dur, easing: ease });
    B.items.forEach(it => it.el.firstChild.animate([{ transform: 'none' }, { transform: 'rotate(-180deg)' }], { duration: dur, easing: ease }));
    coords.animate([{ opacity: 1 }, { opacity: 0, offset: .3 }, { opacity: 0, offset: .8 }, { opacity: 1 }], { duration: dur + 200 });
    a.onfinish = a.oncancel = () => { el.classList.remove('spin'); B.setFlip(f); };
  };
  B.clear = () => {
    B.gen++;
    B.items.forEach(it => it.el.remove()); B.items = []; B.lastMarks = null; B.keys = {};
    hls.innerHTML = ''; marks.innerHTML = ''; arrows.innerHTML = ''; badges.innerHTML = ''; clearFx(); closePromo(); clearNotes();
    pcsL.querySelectorAll('.ghost').forEach(x => x.remove());
    overEl = null; hov = -2;
    el.classList.remove('shake', 'punch', 'turn-t', 'turn-b');
  };
  function clearFx() { fxg.innerHTML = ''; FX.parts = []; el.querySelectorAll('.pillar').forEach(x => x.remove()); }
  // board colour or coordinates changed
  B.restyle = () => {
    const k = themeOf(DB.settings.board), th = THEMES[k], st = el.style;
    for (const x in THEMES) el.classList.toggle(x, x == k);
    st.setProperty('--lt', th.lt); st.setProperty('--dk', th.dk); st.setProperty('--ink-lt', th.inkL); st.setProperty('--ink-dk', th.inkD);
    st.setProperty('--hl', `rgba(${th.hl},${th.ha})`); st.setProperty('--sel', `rgba(${th.sel},.82)`); st.setProperty('--dot', `rgba(${th.dot},.34)`); st.setProperty('--dot2', `rgba(${th.dot},.5)`);
    th.fr.forEach((c, i) => st.setProperty('--f' + i, c)); st.setProperty('--glow', th.glow);
    document.documentElement.style.setProperty('--bglow', th.glow); // the room behind the board is lit in the same colour
    if (B.theme != k) { B.theme = k; paint(); }
    drawCoords();
  };
  // whose turn it is, as a line of light on the edge of the board nearest that player: 'b' bottom, 't' top, '' none
  B.turn = side => { el.classList.toggle('turn-b', side == 'b'); el.classList.toggle('turn-t', side == 't'); };

  // ---------------- moving the pieces ----------------
  function slide(it, to, o) {
    const p0 = curXY(it), p1 = B.xy(to);
    it.sq = to;
    stopAnim(it);
    it.el.style.transform = tf(p1.x, p1.y);
    if (!o || !el.animate || RM.matches) return null;
    it.el.classList.add('moving');
    const a = it.el.animate([{ transform: tf(p0.x, p0.y) }, { transform: tf(p1.x, p1.y) }], { duration: o.dur, easing: o.ease || 'cubic-bezier(.2,.8,.3,1)', delay: o.delay || 0, fill: 'backwards' });
    it.anim = a;
    a.onfinish = () => { if (it.anim === a) { it.el.classList.remove('moving'); it.anim = null; } };
    return a;
  }
  const inner = (it, frames, o) => it.el.firstChild.animate ? it.el.firstChild.animate(frames, o) : null;
  // the shadow a piece casts on its square (the ::before of .pc): it shrinks while the piece is in the air
  const shadow = (it, frames, o) => { try { return it.el.animate(frames, Object.assign({ pseudoElement: '::before' }, o)); } catch (e) { return null; } };
  function born(it) { it.el.classList.remove('born'); void it.el.offsetWidth; it.el.classList.add('born'); setTimeout(() => it.el.classList.remove('born'), 600); }
  function fadeOut(it) {
    if (!it.el.animate) { it.el.remove(); return; }
    inner(it, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    shadow(it, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    setTimeout(() => it.el.remove(), 240);
  }
  // any position: pieces that are already in place stay, others slide from the nearest square, the rest come and go
  function sync(b, animate) {
    const target = [];
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = r * 16 + f, pc = b[s]; if (pc) target.push({ sq: s, pc, done: false }); }
    const free = B.items.slice(), next = [];
    target.forEach(t => { const i = free.findIndex(it => it.sq == t.sq && it.pc == t.pc); if (i >= 0) { next.push(free[i]); free.splice(i, 1); t.done = true; } });
    target.forEach(t => {
      if (t.done) return;
      let bi = -1, bd = 1e9;
      free.forEach((it, i) => { if (it.pc != t.pc) return; const dd = Math.abs((it.sq >> 4) - (t.sq >> 4)) + Math.abs((it.sq & 7) - (t.sq & 7)); if (dd < bd) { bd = dd; bi = i; } });
      if (bi >= 0) { const it = free.splice(bi, 1)[0]; slide(it, t.sq, animate ? { dur: 240 } : null); next.push(it); }
      else { const it = add(t.pc, t.sq); if (animate) born(it); next.push(it); }
    });
    free.forEach(it => { if (animate) fadeOut(it); else it.el.remove(); });
    B.items = next;
  }
  // one move with all its effects. Returns the time (ms) until the piece lands, or 0 if nothing was animated.
  // opt.sound: false keeps it silent
  B.setPosition = (b, animate, info, opt) => {
    opt = opt || {};
    const changed = !same(b);
    // a different position while the promotion choice is open (an undo, say): close it and put the waiting pawn back
    if (B.promoOpen && changed) { closePromo(); B.items.forEach(it => { stopAnim(it); place(it.el, it.sq); }); }
    if (changed) clearNotes();
    const anim = animate && !RM.matches && B.W > 0 && !!el.animate;
    if (anim && info) { const t = moveAnim(b, info, opt); if (t) return t; }
    sync(b, anim);
    // no animation (reduced motion): the move is still heard
    if (animate && info && opt.sound !== false) { if (info.cap) AU.capture(info.cap); else if (info.castle) AU.castle(); else AU.move(); if (info.promo) AU.promote(); }
    return 0;
  };
  function same(b) {
    let n = 0;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (b[r * 16 + f]) n++;
    return n == B.items.length && B.items.every(it => b[it.sq] == it.pc);
  }
  function moveAnim(b, info, opt) {
    const mover = itemAt(info.from);
    if (!mover || mover.pc != info.pc || b[info.to] != (info.promo || info.pc)) return 0;
    const victim = info.capSq >= 0 ? itemAt(info.capSq) : null;
    if (info.capSq >= 0 && (!victim || victim.pc != info.cap)) return 0;
    const rook = info.castle ? itemAt(info.rookFrom) : null;
    if (info.castle && !rook) return 0;
    const gen = B.gen, lv = lvl(), snd = opt.sound !== false;
    const dist = Math.max(Math.abs((info.to & 7) - (info.from & 7)), Math.abs((info.to >> 4) - (info.from >> 4)));
    const knight = (info.pc & 7) == 2, cap = !!victim;
    const dur = knight ? 330 : Math.min(340, 160 + dist * 26) + (cap ? 40 : 0);
    if (victim) B.items = B.items.filter(it => it !== victim);
    if (info.promo) mover.pc = info.promo;
    // a piece dropped by hand is already over its square: it only settles (no second flight)
    const p0 = curXY(mover), p1 = B.xy(info.to), near = Math.hypot(p0.x - p1.x, p0.y - p1.y) < B.sq * .75;
    // the mover: a capture accelerates into its target, an ordinary move eases out; the knight jumps
    slide(mover, info.to, { dur, ease: cap ? 'cubic-bezier(.45,0,.85,.5)' : 'cubic-bezier(.2,.75,.3,1)' });
    const tail = 150, k = dur / (dur + tail);
    let lift, shd;
    if (knight) {
      lift = [{ transform: 'none', easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `translateY(-34%) scale(${cap ? 1.22 : 1.14}) rotate(-8deg)`, offset: k * .5, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: 'scale(1.16,.84)', offset: k + .02 }, { transform: 'none' }];
      shd = [{ transform: 'none', opacity: 1 }, { transform: 'scale(.55)', opacity: .45, offset: k * .5 }, { transform: 'scale(1.12)', opacity: 1, offset: k + .02 }, { transform: 'none', opacity: 1 }];
    } else if (cap) {
      lift = [{ transform: 'none' }, { transform: 'translateY(-12%) scale(1.2)', offset: k * .55 }, { transform: 'translateY(-4%) scale(1.26)', offset: k * .92 }, { transform: 'scale(1.3,.72)', offset: k + .03 }, { transform: 'scale(.94,1.06)', offset: k + (1 - k) * .55 }, { transform: 'none' }];
      shd = [{ transform: 'none', opacity: 1 }, { transform: 'scale(.74)', opacity: .6, offset: k * .55 }, { transform: 'scale(1.2)', opacity: 1, offset: k + .03 }, { transform: 'none', opacity: 1 }];
    } else {
      lift = [{ transform: 'none' }, { transform: 'translateY(-6%) scale(1.08)', offset: k * .5 }, { transform: 'scale(1.07,.92)', offset: k + .02 }, { transform: 'none' }];
      shd = [{ transform: 'none', opacity: 1 }, { transform: 'scale(.86)', opacity: .75, offset: k * .5 }, { transform: 'scale(1.06)', opacity: 1, offset: k + .02 }, { transform: 'none', opacity: 1 }];
    }
    if (near && !knight && !cap) { lift = [{ transform: 'scale(1.12)' }, { transform: 'scale(1.07,.92)', offset: k + .02 }, { transform: 'none' }]; shd = null; }
    const la = inner(mover, lift, { duration: dur + tail, easing: 'linear' });
    if (shd) shadow(mover, shd, { duration: dur + tail, easing: 'linear' });
    if (lv > 1 && !knight && !near && dist >= 2) streak(mover, info.pc & 8, dur);
    if (cap && (info.cap & 7) >= 4 && snd) AU.whoosh();
    // castling: the rook jumps over the king
    if (rook) {
      slide(rook, info.rookTo, { dur: 300, delay: 120, ease: 'cubic-bezier(.3,.7,.3,1)' });
      inner(rook, [{ transform: 'none' }, { transform: 'translateY(-40%) scale(1.15)', offset: .45 }, { transform: 'scale(1.1,.9)', offset: .9 }, { transform: 'none' }], { duration: 340, delay: 120, easing: 'ease-in-out', fill: 'backwards' });
      shadow(rook, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.5)', opacity: .4, offset: .45 }, { transform: 'scale(1.1)', opacity: 1, offset: .9 }, { transform: 'none', opacity: 1 }], { duration: 340, delay: 120, easing: 'ease-in-out', fill: 'backwards' });
    }
    setTimeout(() => {
      if (gen != B.gen) return;
      if (cap) smash(mover, victim, la, info, lv, snd);
      else {
        dust(info.to, lv);
        if (snd) { if (info.castle) AU.castle(); else AU.move(); }
      }
      if (info.promo) promoFx(mover, info, lv, snd);
    }, dur);
    if (rook) setTimeout(() => { if (gen == B.gen) dust(info.rookTo, lv); }, 420);
    sync(b, true); // nothing else should differ, but if it does it is put right
    return dur + (cap && lv > 1 ? 70 : 0);
  }
  // a capture lands: the victim flashes white, everything holds for a moment (full effects), then it shatters
  function smash(mover, victim, la, info, lv, snd) {
    const gen = B.gen, v = PVAL[info.cap & 7] || 1;
    if (snd) AU.capture(info.cap);
    victim.el.classList.add('hit');
    const burst = () => {
      if (gen != B.gen) { victim.el.remove(); return; }
      victim.el.remove();
      if (!lv) return;
      B.shatter(info.capSq, info.cap, v, lv);
      if (lv > 1) {
        B.shake(v >= 9 ? 11 : v >= 5 ? 7.5 : v >= 3 ? 5 : 3, v >= 5 ? .48 : .36, v >= 5);
        if (v >= 9) screenFlash(.28);
      }
      mover.el.classList.add('hit'); setTimeout(() => mover.el.classList.remove('hit'), 90);
    };
    if (lv > 1) { if (la) { la.pause(); setTimeout(() => { try { la.play(); } catch (e) {} }, 70); } setTimeout(burst, 70); }
    else burst();
  }
  function promoFx(mover, info, lv, snd) {
    const gen = B.gen;
    setTimeout(() => {
      if (gen != B.gen) return;
      mover.el.firstChild.innerHTML = pcSvg(info.promo); born(mover);
      if (snd) AU.promote();
      if (!lv) return;
      const p = B.xy(info.to), pl = document.createElement('div');
      pl.className = 'pillar'; pl.style.height = (B.sq * 3.2) + 'px'; pl.style.translate = `${p.x.toFixed(2)}px ${(p.y + B.sq - B.sq * 3.2).toFixed(2)}px`; // not transform: the grow animation uses transform
      el.appendChild(pl); setTimeout(() => pl.remove(), 950);
      const c = B.mid(info.to), out = [];
      for (let i = 0; i < (lv > 1 ? 26 : 10); i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, sp = B.sq * (3 + Math.random() * 6); out.push({ k: 'spark', x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: .4 + Math.random() * .4, age: 0, col: SPARK[i % 4], w: B.sq * .05, drag: .08 }); }
      out.push({ k: 'ring', x: c.x, y: c.y, r0: B.sq * .3, r1: B.sq * 1.6, w: B.sq * .1, life: .5, age: 0, col: '255,214,120' });
      emit(out);
    }, info.cap ? 120 : 60);
  }

  // ---------------- particles on a canvas a little larger than the board ----------------
  const FX = { parts: [], raf: 0, ctx: null, dpr: 1, ox: 0, oy: 0, t: 0 };
  function sizeCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = B.W * 1.6;
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr);
    FX.dpr = dpr; FX.ox = B.W * .3; FX.oy = B.W * .3;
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
        c.globalAlpha = Math.max(0, (1 - u) * .9); c.strokeStyle = `rgb(${p.col})`; c.lineWidth = Math.max(.5, p.w * (1 - u));
        c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.stroke();
      } else if (p.k == 'glow') {
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(${p.col},${(1 - u) * .9})`); g.addColorStop(1, `rgba(${p.col},0)`);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
        c.globalCompositeOperation = 'source-over';
      } else if (p.k == 'dust') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.1, dt); p.vy *= Math.pow(.1, dt);
        const r = p.r * (.5 + u * .9);
        c.globalAlpha = Math.max(0, (1 - u) * p.a); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
      } else if (p.k == 'streak') {
        // the tail behind a sliding piece: where its foot was over the last fraction of a second
        if (!p.done) { const q2 = curXY(p.it); p.pts.push([q2.x + B.sq / 2, q2.y + B.sq * .62, 0]); if (!p.it.anim || p.age > p.fly) p.done = true; }
        for (const pt of p.pts) pt[2] += dt;
        while (p.pts.length && p.pts[0][2] > p.keep) p.pts.shift();
        if (p.done && p.pts.length < 2) { p.age = p.life; continue; }
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (let i = 1; i < p.pts.length; i++) {
          const a = p.pts[i - 1], b2 = p.pts[i], f = 1 - b2[2] / p.keep;
          c.globalAlpha = Math.max(0, f * f * .34); c.strokeStyle = p.col; c.lineWidth = p.w * (.25 + f * .75);
          c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
        }
        c.globalCompositeOperation = 'source-over';
      }
    }
    c.globalAlpha = 1;
    if (FX.parts.length) FX.raf = requestAnimationFrame(loop);
    else { FX.raf = 0; FX.t = 0; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); }
  }
  function streak(it, black, dur) { emit([{ k: 'streak', it, pts: [], age: 0, life: 9, fly: dur / 1000 + .05, keep: .2, done: false, w: B.sq * .5, col: black ? 'rgb(168,140,255)' : 'rgb(255,240,206)' }]); }
  const poly = () => { const n = 3 + (Math.random() * 2 | 0), out = [], a0 = Math.random() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2 + (Math.random() - .5) * .8, r = .55 + Math.random() * .5; out.push([Math.cos(a) * r, Math.sin(a) * r]); } return out; };
  // a captured piece breaks apart: shards in its own colours, sparks, a shockwave and a flash of light
  B.shatter = (sq, pc, v, lv) => {
    lv = lv == null ? lvl() : lv; if (!lv || !B.W) return;
    const c = B.mid(sq), s = B.sq, black = pc & 8, col = SHARD[black ? 'b' : 'w'], out = [];
    const n = lv > 1 ? 16 + v * 3 : 8;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = s * (2.4 + Math.random() * (3.6 + v * .45));
      out.push({ k: 'shard', x: c.x + Math.cos(a) * s * .14, y: c.y + Math.sin(a) * s * .14 - s * .08, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - s * 2.4, g: s * 15,
        rot: Math.random() * 6, vr: (Math.random() - .5) * 20, life: .5 + Math.random() * .5, age: 0, sz: s * (.06 + Math.random() * .12), pts: poly(), col: col[i % 4], edge: black ? 'rgba(200,180,255,.45)' : 'rgba(120,96,70,.45)' });
    }
    const ns = lv > 1 ? 12 + v * 2 : 5;
    for (let i = 0; i < ns; i++) { const a = Math.random() * Math.PI * 2, sp = s * (6 + Math.random() * 9); out.push({ k: 'spark', x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: .22 + Math.random() * .3, age: 0, col: SPARK[i % 4], w: s * (.04 + Math.random() * .04), drag: .02 }); }
    out.push({ k: 'ring', x: c.x, y: c.y, r0: s * .25, r1: s * (1.2 + v * .07), w: s * .14, life: .42, age: 0, col: '255,236,200' });
    if (lv > 1 && v >= 5) out.push({ k: 'ring', x: c.x, y: c.y, r0: s * .2, r1: s * (2 + v * .1), w: s * .07, life: .6, age: 0, col: '190,150,255' });
    out.push({ k: 'glow', x: c.x, y: c.y, r: s * (1 + v * .08), life: .3, age: 0, col: '255,230,190' });
    emit(out);
  };
  // a soft puff where a piece lands
  function dust(sq, lv) {
    if (!lv || !B.W) return;
    const c = B.mid(sq), s = B.sq, out = [];
    for (let i = 0; i < (lv > 1 ? 7 : 3); i++) { const a = Math.PI * (i / 6) + (Math.random() - .5) * .3, sp = s * (.8 + Math.random() * .9), dir = i % 2 ? 1 : -1;
      out.push({ k: 'dust', x: c.x + dir * s * .2, y: c.y + s * .32, vx: dir * Math.abs(Math.cos(a)) * sp, vy: -Math.abs(Math.sin(a)) * sp * .35, r: s * (.1 + Math.random() * .08), life: .45 + Math.random() * .2, age: 0, a: .35, col: 'rgba(240,232,255,1)' }); }
    if (lv > 1) out.push({ k: 'ring', x: c.x, y: c.y, r0: s * .35, r1: s * .78, w: s * .05, life: .32, age: 0, col: '255,250,235' });
    emit(out);
  }
  B.dust = sq => dust(sq, lvl());
  B.shake = (amp, sd, punch) => {
    if (lvl() < 2) return;
    el.classList.remove('shake', 'punch'); void el.offsetWidth;
    el.style.setProperty('--amp', amp); el.style.setProperty('--sd', sd + 's');
    el.classList.add('shake'); if (punch) el.classList.add('punch');
    clearTimeout(B.shT); B.shT = setTimeout(() => el.classList.remove('shake', 'punch'), sd * 1000 + 80);
  };
  // a move the rules do not allow: the piece shakes its head
  B.nope = sq => { const it = itemAt(sq); if (!it || RM.matches) return; it.el.classList.remove('nope'); void it.el.offsetWidth; it.el.classList.add('nope'); setTimeout(() => it.el.classList.remove('nope'), 420); };
  // check: a red beam from each attacker to the king, which flinches. Checkmate: the king falls and the board cracks
  B.checkFx = (k, att, mate) => {
    const it = itemAt(k), lv = lvl(), gen = B.gen;
    if (it) { it.el.classList.remove('chk'); void it.el.offsetWidth; it.el.classList.add('chk'); }
    if (!lv) return;
    att.forEach(a => beam(a, k, mate));
    const c = B.mid(k), out = [];
    for (let i = 0; i < (lv > 1 ? 14 : 6); i++) { const a = Math.random() * Math.PI * 2, sp = B.sq * (3 + Math.random() * 5); out.push({ k: 'spark', x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: .3 + Math.random() * .3, age: 0, col: i % 2 ? '#ff8a7a' : '#ffd0c4', w: B.sq * .045, drag: .03 }); }
    out.push({ k: 'ring', x: c.x, y: c.y, r0: B.sq * .3, r1: B.sq * (mate ? 2.4 : 1.4), w: B.sq * .12, life: .5, age: 0, col: '255,90,80' });
    emit(out);
    if (!mate) { if (lv > 1) B.shake(3.5, .3); return; }
    setTimeout(() => {
      if (gen != B.gen) return;
      const kt = itemAt(k);
      if (kt) { const ax = att.length ? B.mid(att[0]).x : c.x - 1; kt.el.classList.toggle('left', ax > c.x); kt.el.classList.add('topple'); }
      if (lv > 1) { cracks(k); B.shake(15, .7, true); }
      emit([{ k: 'glow', x: c.x, y: c.y, r: B.sq * 3, life: .6, age: 0, col: '255,120,90' }, { k: 'ring', x: c.x, y: c.y, r0: B.sq * .4, r1: B.sq * 5, w: B.sq * .2, life: .7, age: 0, col: '255,236,200' }]);
    }, 380);
  };
  function svgEl(tag, attrs) { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function beam(a, k, mate) {
    const p = B.mid(a), q2 = B.mid(k), len = Math.hypot(q2.x - p.x, q2.y - p.y);
    const g = svgEl('g', {});
    const base = { x1: p.x, y1: p.y, x2: q2.x, y2: q2.y, class: 'beam', 'stroke-dasharray': len, 'stroke-dashoffset': len };
    const glow = svgEl('line', Object.assign({ stroke: mate ? 'rgba(255,90,60,.9)' : 'rgba(255,60,60,.75)', 'stroke-width': B.sq * .26, filter: `url(#glow${uid})` }, base));
    const core = svgEl('line', Object.assign({ stroke: '#fff1e8', 'stroke-width': B.sq * .06 }, base));
    g.appendChild(glow); g.appendChild(core); fxg.appendChild(g);
    if (!g.animate) { setTimeout(() => g.remove(), 900); return; }
    [glow, core].forEach(l => l.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 200, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' }));
    g.animate([{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: mate ? 1400 : 950, fill: 'forwards' }).onfinish = () => g.remove();
  }
  // cracks spreading over the board from the king's square (they stay until the next game)
  function cracks(k) {
    const c = B.mid(k), s = B.sq, g = svgEl('g', { class: 'crackset' });
    const N = 9, a0 = Math.random() * 6;
    for (let i = 0; i < N; i++) {
      let a = a0 + i / N * Math.PI * 2 + (Math.random() - .5) * .5, x = c.x, y = c.y, d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
      const len = s * (1.6 + Math.random() * 2.8), seg = 6 + (Math.random() * 4 | 0);
      const pts = [];
      for (let j = 0; j < seg; j++) { a += (Math.random() - .5) * .7; const st = len / seg * (.6 + Math.random() * .8); x += Math.cos(a) * st; y += Math.sin(a) * st; d += `L${x.toFixed(1)} ${y.toFixed(1)}`; pts.push([x, y, a]); }
      // a branch off the middle of some cracks
      if (Math.random() < .6) { const [bx, by, ba] = pts[pts.length >> 1]; let x2 = bx, y2 = by, b2 = ba + (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .5), d2 = `M${bx.toFixed(1)} ${by.toFixed(1)}`; for (let j = 0; j < 3; j++) { b2 += (Math.random() - .5) * .6; x2 += Math.cos(b2) * s * .35; y2 += Math.sin(b2) * s * .35; d2 += `L${x2.toFixed(1)} ${y2.toFixed(1)}`; } d += d2; }
      const w = (s * (.07 - i * .002)).toFixed(2);
      const sh = svgEl('path', { d, class: 'crack', stroke: 'rgba(12,4,24,.78)', 'stroke-width': w });
      const hi = svgEl('path', { d, class: 'crack', stroke: 'rgba(255,236,214,.55)', 'stroke-width': (w * .38).toFixed(2), transform: 'translate(.8 .8)' });
      [sh, hi].forEach(p => { g.appendChild(p); const L = len * 1.6; p.setAttribute('stroke-dasharray', L); p.setAttribute('stroke-dashoffset', L); if (p.animate) p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' }); else p.setAttribute('stroke-dashoffset', 0); });
    }
    // they stay on the board
    let cp = fxs.querySelector('#cc' + uid);
    if (!cp) { cp = svgEl('clipPath', { id: 'cc' + uid }); cp.appendChild(svgEl('rect', { x: 0, y: 0 })); fxs.querySelector('defs').appendChild(cp); }
    cp.firstChild.setAttribute('width', B.W); cp.firstChild.setAttribute('height', B.W); cp.firstChild.setAttribute('rx', 8);
    g.setAttribute('clip-path', `url(#cc${uid})`);
    fxg.appendChild(g);
  }
  // the start of a game: the pieces drop onto their squares, row by row
  B.dropIn = () => {
    if (RM.matches || !el.animate || !B.W) return;
    const rows = {};
    B.items.forEach(it => {
      const row = B.xy(it.sq).y / B.sq, col = B.xy(it.sq).x / B.sq, delay = row * 55 + col * 14 + (row > 3 ? 120 : 0);
      inner(it, [{ transform: 'translateY(-160%) scale(1.15)', opacity: 0 }, { transform: 'translateY(4%) scale(1.06,.92)', opacity: 1, offset: .78 }, { transform: 'none', opacity: 1 }], { duration: 430, delay, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'backwards' });
      shadow(it, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: .78 }, { transform: 'none', opacity: 1 }], { duration: 430, delay, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'backwards' });
      rows[row] = Math.max(rows[row] || 0, delay + 340);
    });
    Object.keys(rows).forEach((r, i) => setTimeout(() => AU.drop(i), rows[r]));
  };

  // ---------------- choosing what a pawn becomes ----------------
  function closePromo() { const w = el.querySelector('.promo'); if (w) w.remove(); B.promoOpen = false; }
  B.promo = (to, side, cb) => {
    closePromo();
    const wrap = document.createElement('div'); wrap.className = 'promo'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', T('promoTitle'));
    const p = B.xy(to), dir = p.y < B.W / 2 ? 1 : -1;
    [5, 4, 3, 2].forEach((t, i) => {
      const b = document.createElement('button'); b.className = 'pp' + (side ? ' b' : '');
      b.style.left = p.x + 'px'; b.style.top = (p.y + dir * i * B.sq) + 'px'; b.style.animationDelay = (i * 45) + 'ms';
      b.setAttribute('aria-label', T('pn')[t]);
      b.innerHTML = pcSvg(t | (side << 3));
      b.onclick = ev => { ev.stopPropagation(); closePromo(); cb(t); };
      wrap.appendChild(b);
    });
    wrap.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === wrap) { closePromo(); cb(0); } });
    el.appendChild(wrap); B.promoOpen = true;
  };
  B.closePromo = closePromo;
  // show a piece on another square without moving it (a pawn waiting on its promotion square), and put everything back
  B.peek = (from, to) => { const it = itemAt(from); if (it) { stopAnim(it); place(it.el, to); } };
  B.replace = () => B.items.forEach(it => { stopAnim(it); slide(it, it.sq, { dur: 160 }); });

  // ---------------- tapping and dragging ----------------
  // B.ctl: { can(sq), sel(), select(sq), dests(from) → [to], move(from, to), other(sq) }
  let drag = null, overEl = null, hov = -2;
  // the square under a dragged piece. Under a finger it gets a wide halo, because the finger hides the square itself
  function setOver(s, ok, touch) {
    if (s < 0 || (!ok && !touch)) { if (overEl) { overEl.remove(); overEl = null; } return; }
    if (!overEl) { overEl = document.createElement('div'); hls.appendChild(overEl); }
    overEl.className = 'hl over' + (ok ? ' ok' : '') + (touch ? ' touch' : '');
    place(overEl, s);
  }
  // a mouse over the board: the pointer shows what a click would do, and the piece or the square under it answers
  function hover(e) {
    const s = B.ctl && !B.promoOpen ? B.hit(e.clientX, e.clientY) : -1;
    if (s == hov) return;
    hov = s;
    const c = B.ctl, cur = s >= 0 ? c.sel() : -1;
    const tgt = s >= 0 && cur >= 0 && s != cur && c.dests(cur).includes(s), can = s >= 0 && !tgt && c.can(s);
    el.style.cursor = tgt ? 'pointer' : can ? 'grab' : '';
    B.items.forEach(it => it.el.classList.toggle('hov', can && it.sq == s && s != cur));
    marks.querySelectorAll('.mk').forEach(m => m.classList.toggle('hov', tgt && +m.dataset.sq == s));
  }
  function unhover() { if (hov == -2) return; hov = -2; el.style.cursor = ''; B.items.forEach(it => it.el.classList.remove('hov')); marks.querySelectorAll('.mk.hov').forEach(m => m.classList.remove('hov')); }
  el.addEventListener('pointerdown', e => {
    if (e.button == 2) { noteStart(e); return; }
    if (!B.ctl || B.promoOpen || (e.button != null && e.button > 0)) return;
    clearNotes();
    const sq = B.hit(e.clientX, e.clientY); if (sq < 0) return;
    const c = B.ctl, cur = c.sel();
    if (cur >= 0 && sq != cur && c.dests(cur).includes(sq)) { c.move(cur, sq); return; }
    if (c.can(sq)) {
      const it = itemAt(sq); if (!it) return;
      const was = cur == sq;
      if (!was) c.select(sq);
      drag = { sq, x0: e.clientX, y0: e.clientY, was, on: false, id: e.pointerId, it, touch: e.pointerType == 'touch' };
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
      e.preventDefault();
      return;
    }
    c.other(sq);
  });
  el.addEventListener('pointermove', e => {
    if (note && e.pointerId == note.id) { noteMove(e); return; }
    if (!drag || e.pointerId != drag.id) { if (e.pointerType == 'mouse' && !drag) hover(e); return; }
    const d = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
    if (!drag.on) {
      if (d < Math.max(6, B.sq * .14)) return;
      drag.on = true; stopAnim(drag.it); unhover();
      drag.it.el.classList.add('drag'); if (drag.touch) drag.it.el.classList.add('touch'); el.classList.add('dragging');
      // a faint copy stays on the square the piece came from
      const g = makePiece(drag.it.pc); g.classList.add('ghost'); place(g, drag.sq); pcsL.insertBefore(g, pcsL.firstChild); drag.ghost = g;
    }
    const r = el.getBoundingClientRect(), k = B.W / r.width;
    drag.it.el.style.transform = tf((e.clientX - r.left) * k - B.sq / 2, (e.clientY - r.top) * k - B.sq / 2);
    const s = B.hit(e.clientX, e.clientY);
    setOver(s == drag.sq ? -1 : s, s >= 0 && s != drag.sq && !!B.ctl && B.ctl.dests(drag.sq).includes(s), drag.touch);
  });
  const endDrag = (e, cancel) => {
    if (!drag || e.pointerId != drag.id) return;
    const dg = drag; drag = null; setOver(-1);
    el.classList.remove('dragging');
    if (dg.ghost) dg.ghost.remove();
    if (dg.on) {
      dg.it.el.classList.remove('drag', 'touch');
      const s = cancel ? -1 : B.hit(e.clientX, e.clientY);
      if (s >= 0 && s != dg.sq && B.ctl && B.ctl.dests(dg.sq).includes(s)) B.ctl.move(dg.sq, s, true);
      else if (B.items.includes(dg.it)) slide(dg.it, dg.it.sq, { dur: 170 });
    } else if (dg.was && !cancel && B.ctl) B.ctl.select(-1);
  };
  el.addEventListener('pointerup', e => { if (note && e.pointerId == note.id) { noteEnd(false); return; } endDrag(e, false); });
  el.addEventListener('pointercancel', e => { if (note && e.pointerId == note.id) { noteEnd(true); return; } endDrag(e, true); });
  el.addEventListener('lostpointercapture', e => { if (note && e.pointerId == note.id) noteEnd(true); if (drag && e.pointerId == drag.id) endDrag(e, true); });
  el.addEventListener('pointerleave', unhover);
  el.addEventListener('contextmenu', e => e.preventDefault());

  // ---------------- the player's own arrows and circles (right mouse button), as on the big chess sites ----------------
  // drag with the right button for an arrow, click for a circle; the same again removes it; any left click clears them.
  // Shift, Alt and Ctrl give red, blue and orange
  const NOTE = { arrows: [], rings: [] };
  let note = null;
  function noteStart(e) {
    const s = B.hit(e.clientX, e.clientY); if (s < 0 || B.promoOpen) return;
    e.preventDefault();
    note = { from: s, to: s, id: e.pointerId, col: e.shiftKey ? 'red' : e.altKey ? 'blue' : (e.ctrlKey || e.metaKey) ? 'orange' : 'green' };
    try { el.setPointerCapture(e.pointerId); } catch (x) {}
    drawNotes();
  }
  function noteMove(e) { const s = B.hit(e.clientX, e.clientY); if (s >= 0 && s != note.to) { note.to = s; drawNotes(); } }
  function noteEnd(cancel) {
    const n = note; note = null;
    if (!cancel) {
      const list = n.from == n.to ? NOTE.rings : NOTE.arrows, i = list.findIndex(x => x.from == n.from && x.to == n.to);
      if (i >= 0) { const same2 = list[i].col == n.col; list.splice(i, 1); if (!same2) list.push(n); } else list.push(n);
    }
    drawNotes();
  }
  function clearNotes() { if (!NOTE.arrows.length && !NOTE.rings.length && !note) return; NOTE.arrows = []; NOTE.rings = []; note = null; drawNotes(); }
  function drawNotes() {
    if (!B.W) return;
    const rings = NOTE.rings.slice(), arr = NOTE.arrows.slice();
    if (note) (note.from == note.to ? rings : arr).push(note);
    if (!rings.length && !arr.length) { notes.innerHTML = ''; return; }
    let h = '<defs>' + Object.keys(ACOL).map(k => `<marker id="nh${k}${uid}" viewBox="0 0 10 10" refX="4.6" refY="5" markerWidth="2.9" markerHeight="2.9" orient="auto"><path d="M0 0 10 5 0 10z" fill="${ACOL[k]}"/></marker>`).join('') + '</defs>';
    rings.forEach(r => { const c = B.mid(r.from); h += `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${(B.sq * .44).toFixed(1)}" fill="none" stroke="${ACOL[r.col]}" stroke-width="${(B.sq * .075).toFixed(1)}" opacity=".9"/>`; });
    arr.forEach(a => {
      const p1 = B.mid(a.from), p2 = B.mid(a.to), dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy) || 1;
      h += `<line x1="${(p1.x + dx / len * B.sq * .2).toFixed(1)}" y1="${(p1.y + dy / len * B.sq * .2).toFixed(1)}" x2="${(p2.x - dx / len * B.sq * .36).toFixed(1)}" y2="${(p2.y - dy / len * B.sq * .36).toFixed(1)}" stroke="${ACOL[a.col]}" stroke-width="${(B.sq * .155).toFixed(1)}" stroke-linecap="round" opacity=".82" marker-end="url(#nh${a.col}${uid})"/>`;
    });
    notes.innerHTML = h;
  }

  // ---------------- marks: last move, selection, check, legal moves, arrows, move badges ----------------
  B.marks = m => {
    B.lastMarks = m; hov = -2;
    const fresh = (k, v) => { const f = B.keys[k] !== v; B.keys[k] = v; return f; };
    const at = (sq, cls) => { const p = B.xy(sq); return `<div class="hl ${cls}" style="transform:${tf(p.x, p.y)}"></div>`; };
    const lastK = m.last ? m.last.join() : '', fl = fresh('last', lastK) && lastK ? ' fresh' : '';
    let h = '';
    if (m.last) h += at(m.last[0], 'last from' + fl) + at(m.last[1], 'last to' + fl);
    if (m.sel >= 0) h += at(m.sel, 'sel' + (fresh('sel', m.sel) ? ' fresh' : '')); else B.keys.sel = -1;
    if (m.check >= 0) h += at(m.check, 'chk');
    const keepOver = overEl;
    hls.innerHTML = h; if (keepOver) hls.appendChild(keepOver);
    const dotK = (m.dots || []).map(d => d.sq).join() + '@' + m.sel, fd = fresh('dots', dotK);
    let mh = '';
    (m.dots || []).forEach((d, i) => { const p = B.xy(d.sq); mh += `<div class="mk ${d.cap ? 'cap' : 'dot'}${fd ? ' fresh' : ''}" data-sq="${d.sq}" style="transform:${tf(p.x, p.y)};--d:${fd ? Math.min(160, i * 18) : 0}ms"></div>`; });
    marks.innerHTML = mh;
    B.items.forEach(it => { it.el.classList.toggle('sel', it.sq == m.sel); it.el.classList.remove('hov'); if (it.sq != m.check) it.el.classList.remove('chk'); });
    let a = '<defs>' + Object.keys(ACOL).map(k => `<marker id="ah${k}${uid}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto"><path d="M0 0 10 5 0 10z" fill="${ACOL[k]}"/></marker>`).join('') + '</defs>';
    const fa = fresh('arrows', (m.arrows || []).map(ar => ar.from + '-' + ar.to + (ar.color || '')).join());
    (m.arrows || []).forEach(ar => {
      if (ar.from == null || ar.from < 0) return;
      const p1 = B.mid(ar.from), p2 = B.mid(ar.to), dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy) || 1;
      const ex = p2.x - dx / len * B.sq * .3, ey = p2.y - dy / len * B.sq * .3, sx = p1.x + dx / len * B.sq * .16, sy = p1.y + dy / len * B.sq * .16;
      const k = ACOL[ar.color] ? ar.color : 'green', col = ACOL[k], op = ar.op || .85, wd = B.sq * (ar.thin ? .11 : .17);
      a += `<g class="ar${fa ? ' fresh' : ''}" style="--tx:${(-dx * .18).toFixed(1)}px;--ty:${(-dy * .18).toFixed(1)}px"><line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${col}" stroke-width="${wd.toFixed(1)}" stroke-linecap="round" opacity="${op}" marker-end="url(#ah${k}${uid})" ${ar.dash ? `stroke-dasharray="${(B.sq * .22).toFixed(1)} ${(B.sq * .18).toFixed(1)}"` : ''}/></g>`;
    });
    arrows.innerHTML = a;
    let bh = '';
    if (m.badge) { const p = B.xy(m.badge.sq); bh = `<div class="mkd" style="transform:${tf(p.x + B.sq - 15, p.y - 7)}"><div class="bdg ${CLS[m.badge.cls]}">${clsT(m.badge.cls)}</div></div>`; }
    badges.innerHTML = bh;
  };
  B.restyle();
  BOARDS.push(B);
  return B;
}
