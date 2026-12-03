// ===== playing: the loop, the controls (keys, swipes, buttons), what shows on screen, and the solo modes =====
let S = null;   // the session: solo, a battle hosted here (with or without the network) or a guest in someone's room
const U = {
  g: null, kind: '', battle: false, paused: false, look: 0, ver: 0, worry: false,
  mood: '', moodT: 0, moodShown: '', cd: null, watch: -1, minisDirty: true, refresh: null, statKey: '', meterKey: '',
  pid: 0, deadAt: 0, tw: [],
  // b2b: big clears in a row so far; beat: this game has passed the record; inc: bubble rows still on their way to the bar
  b2b: 0, runKey: '', beat: false, placed: 0, tickS: -1, clearAt: 0, clearY: 0, inc: [],
};
$('pup').innerHTML = A.shiba('pp');
// fireflies drifting over the garden
$('amb').innerHTML = Array.from({ length: 12 }, () => {
  const r = rnd(5, 12);
  return `<i style="left:${rnd(0, 100).toFixed(1)}%;top:${rnd(22, 96).toFixed(1)}%;width:${r.toFixed(1)}px;height:${r.toFixed(1)}px;--o:${rnd(0.35, 0.8).toFixed(2)};--d:${rnd(12, 26).toFixed(1)}s;--dl:${(-rnd(0, 20)).toFixed(1)}s;--t:${rnd(3, 7).toFixed(1)}s;--dx:${rnd(-50, 50).toFixed(0)}px;--dy:${(-rnd(20, 80)).toFixed(0)}px"></i>`;
}).join('');
// paper thrown up over a result (from the middle of `host`)
function confetti(host, n) {
  if (RM || !host) return;
  const r = host.getBoundingClientRect();
  FX.confetti(r.left + r.width / 2, r.top + Math.min(90, r.height * 0.6), n);
}
// a win: fireworks over the well and paper from the top of the screen
function cheer(big) {
  if (RM) return;
  const wr = wellRect(), cols = [A.PC[0], '#ff8fb1', '#9dffc6', '#7cc8ff', '#ffd76a'];
  const n = big ? 5 : 3;
  for (let i = 0; i < n; i++) FX.firework(wr.left + wr.width * rnd(0.12, 0.88), wr.top + wr.height * rnd(0.12, 0.5), cols[i % cols.length], R.c * rnd(2.6, 3.8), now() + i * 260 + rnd(0, 120));
  FX.rain(big ? 70 : 36, 1600);
}
// a number that counts up from 0 (fmt turns it into text)
function countUp(el, to, ms, fmt) {
  if (!el) return;
  if (RM || !(to > 0)) { el.textContent = fmt(to); return; }
  const t0 = now() + 250;
  el.textContent = fmt(0);
  const step = () => { if (!el.isConnected) return; const k = clamp((now() - t0) / ms, 0, 1); el.textContent = fmt(to * easeOut(k)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const pupSvg = () => $('pup').querySelector('svg');

// ---------- what the player can do ----------
const live = () => { const g = U.g; return g && g.started && !g.over && !U.paused && !U.cd ? g : null; };
function act(k) {
  const g = live(); if (!g) return false;
  let ok = false;
  if (k === 'left') ok = g.left();
  else if (k === 'right') ok = g.right();
  else if (k === 'cw') ok = g.rotate(1);
  else if (k === 'ccw') ok = g.rotate(-1);
  else if (k === 'drop') ok = g.hardDrop();
  else if (k === 'hold') { ok = g.hold(); if (!ok && g.holdUsed) nope(); }
  else if (k === 'down') ok = g.down();
  drain();
  return ok;
}
// hold was asked for twice with one block: the box shakes its head
function nope() { SND.play('nope'); nudge($('holdBox'), [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], 240); }
function soft(on) { const g = U.g; if (g) g.setSoft(on && !!live()); }
// held left/right: a short wait, then repeats (the same for keys and buttons)
const DAS = { slow: [190, 50], mid: [150, 33], fast: [110, 16] };
const HOLD = { dir: 0, das: 0, arr: 0, keys: new Set() };
function press(dir) { HOLD.dir = dir; HOLD.das = 0; HOLD.arr = 0; act(dir < 0 ? 'left' : 'right'); }
function release(dir) {
  if (HOLD.dir !== dir) return;
  const other = dir < 0 ? (HOLD.keys.has('r') ? 1 : 0) : (HOLD.keys.has('l') ? -1 : 0);
  HOLD.dir = other; HOLD.das = 0; HOLD.arr = 0;
}
function holdTick(dt) {
  if (!HOLD.dir || !live()) return;
  const [d, r] = DAS[P.das] || DAS.mid;
  HOLD.das += dt;
  if (HOLD.das < d) return;
  HOLD.arr += dt;
  let n = 0;
  while (HOLD.arr >= r && n++ < 10) { HOLD.arr -= r; if (!act(HOLD.dir < 0 ? 'left' : 'right')) { HOLD.arr = 0; break; } }
}

// ---------- keyboard ----------
const KEYS = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'soft', Space: 'drop', ArrowUp: 'cw', KeyX: 'cw', KeyZ: 'ccw', ControlLeft: 'ccw', ControlRight: 'ccw', KeyC: 'hold', ShiftLeft: 'hold', ShiftRight: 'hold', Escape: 'pause', KeyP: 'pause', KeyA: 'l', KeyD: 'r', KeyS: 'soft', KeyW: 'cw', KeyJ: 'l', KeyL: 'r', KeyK: 'soft', KeyI: 'cw' };
document.addEventListener('keydown', e => {
  if (screenOn !== 'game') return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
  // Enter on a result: the main button (after a moment, so a key still held from the game doesn't press it)
  if ((e.code === 'Enter' || e.code === 'NumpadEnter') && sheetOn === 'result' && $('overlay').hidden) {
    const b = $('sheet').querySelector('.btn.gold');
    if (b && !e.repeat && now() - sheetAt > 900) { e.preventDefault(); b.click(); }
    return;
  }
  const k = KEYS[e.code]; if (!k) return;
  if (sheetOn || !$('overlay').hidden) { if (k === 'pause' && sheetOn && !sheetLock) { e.preventDefault(); closeSheet(); } return; }
  e.preventDefault();
  if (e.repeat) return;
  if (k === 'pause') { if (U.paused) resumePlay(); else if (S && S.canPause && live()) pausePlay(); else showMenu(); return; }
  if (U.paused && (k === 'drop' || k === 'cw')) { resumePlay(); return; }
  if (k === 'l' || k === 'r') { HOLD.keys.add(k); press(k === 'l' ? -1 : 1); }
  else if (k === 'soft') soft(true);
  else act(k);
});
document.addEventListener('keyup', e => {
  const k = KEYS[e.code]; if (!k) return;
  if (k === 'l' || k === 'r') { HOLD.keys.delete(k); release(k === 'l' ? -1 : 1); }
  else if (k === 'soft') soft(false);
});
addEventListener('blur', () => { HOLD.keys.clear(); HOLD.dir = 0; soft(false); });

// ---------- swipes on the stage ----------
const SENS = { lo: 1.15, mid: 0.9, hi: 0.68 };
let SW = null;
// a mark where the finger tapped, flicked down or flicked up, so the game shows what it understood
function mark(x, y, kind) {
  if (RM) return;
  const d = document.createElement('i'); d.className = 'tapfx' + (kind ? ' ' + kind : '');
  d.style.left = x + 'px'; d.style.top = y + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 460);
}
$('stage').addEventListener('pointerdown', e => {
  const tg = e.target;
  if (tg.closest('#holdBox')) { e.preventDefault(); act('hold'); return; }
  if (tg.closest('#pup')) { pet(); return; }
  if (tg.closest('button')) return;
  if (U.paused) { resumePlay(); return; }
  if (e.pointerType === 'mouse' || P.ctl !== 'swipe' || !live()) return;
  if (SW) return;
  e.preventDefault();
  try { $('stage').setPointerCapture(e.pointerId); } catch (er) {}
  SW = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, t0: e.timeStamp, ax: '', moved: false, pts: [[e.timeStamp, e.clientX, e.clientY]] };
}, { passive: false });
$('stage').addEventListener('pointermove', e => {
  if (!SW || e.pointerId !== SW.id) return;
  e.preventDefault();
  const step = R.c * (SENS[P.sens] || SENS.mid);
  SW.pts.push([e.timeStamp, e.clientX, e.clientY]); if (SW.pts.length > 12) SW.pts.shift();
  const tx = e.clientX - SW.x0, ty = e.clientY - SW.y0;
  if (!SW.ax && Math.hypot(tx, ty) > Math.min(10, step * 0.45)) SW.ax = Math.abs(tx) >= Math.abs(ty) ? 'x' : 'y';
  if (SW.ax === 'x') {
    let dx = e.clientX - SW.lx;
    while (dx >= step) { act('right'); SW.lx += step; dx -= step; SW.moved = true; }
    while (dx <= -step) { act('left'); SW.lx -= step; dx += step; SW.moved = true; }
    if (e.clientY - SW.ly > step * 2.4) { SW.ax = 'y'; SW.ly = e.clientY - step; }   // the finger turned downwards: drop it from here
    else SW.ly = Math.min(SW.ly, e.clientY);
  }
  if (SW.ax === 'y') {
    let dy = e.clientY - SW.ly;
    while (dy >= step) { act('down'); SW.ly += step; dy -= step; SW.moved = true; }
  }
}, { passive: false });
function endSwipe(e, cancel) {
  if (!SW || e.pointerId !== SW.id) return;
  const s = SW; SW = null;
  if (cancel) return;
  const tx = e.clientX - s.x0, ty = e.clientY - s.y0, dt = e.timeStamp - s.t0;
  // speed over the last 90 ms
  const t1 = e.timeStamp, back = s.pts.filter(p => t1 - p[0] <= 90), p0 = back[0] || s.pts[0];
  const vy = (e.clientY - p0[2]) / Math.max(16, t1 - p0[0]), vx = (e.clientX - p0[1]) / Math.max(16, t1 - p0[0]);
  if (!s.moved && dt < 320 && Math.abs(tx) < 12 && Math.abs(ty) < 12) { act('cw'); mark(e.clientX, e.clientY); return; }
  if (vy > 0.75 && ty > R.c * 1.1 && Math.abs(vy) > Math.abs(vx) * 1.4) { act('drop'); mark(e.clientX, e.clientY, 'd'); return; }
  if (vy < -0.6 && ty < -R.c * 1.3 && Math.abs(ty) > Math.abs(tx) * 1.3) { act('hold'); mark(e.clientX, e.clientY, 'u'); return; }
}
$('stage').addEventListener('pointerup', e => endSwipe(e, false));
$('stage').addEventListener('pointercancel', e => endSwipe(e, true));

// ---------- buttons at the bottom ----------
$('pad').querySelectorAll('button').forEach(b => {
  const k = b.dataset.k;
  const up = e => {
    if (!b.classList.contains('dn')) return;
    b.classList.remove('dn');
    if (k === 'left' || k === 'right') { HOLD.keys.delete(k[0]); release(k === 'left' ? -1 : 1); }
    if (k === 'down') soft(false);
  };
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch (er) {}
    b.classList.add('dn');
    if (U.paused) { resumePlay(); return; }
    if (k === 'left' || k === 'right') { HOLD.keys.add(k[0]); press(k === 'left' ? -1 : 1); }
    else if (k === 'down') soft(true);
    else act(k);
    if (k === 'drop') SND.vibrate(8);
  }, { passive: false });
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  b.addEventListener('contextmenu', e => e.preventDefault());
});

// ---------- the loop ----------
let rafOn = false, lastT = 0;
function frame(t) {
  if (!rafOn) return;
  requestAnimationFrame(frame);
  advance(t);
  render(t);
}
function advance(t) {
  let dt = t - lastT; lastT = t;
  if (!(dt > 0)) return;
  dt = Math.min(dt, 3000);
  // long gaps (a page in the background) go in small steps, so the bots keep up
  while (dt > 0) {
    const d = Math.min(dt, 50); dt -= d;
    if (U.g && !U.paused && !U.cd && U.g.started && !U.g.over) { holdTick(d); U.g.tick(d); }
    if (S && S.tick) S.tick(d);
    drain();
  }
  if (U.cd && t >= U.cd.at) { const f = U.cd.then; U.cd = null; msg(`<div class="n go">${esc(T('go'))}</div>`); setTimeout(() => { if (!U.cd && !U.paused && $('wmsg').querySelector('.n')) msg(''); }, 600); SND.play('go'); if (f) f(); }
}
function startLoop() { if (rafOn) return; rafOn = true; lastT = now(); requestAnimationFrame(frame); }
function stopLoop() { rafOn = false; }
// the page in the background: rAF stops, so a timer keeps the bots and the network going
setInterval(() => { if (rafOn && document.hidden) advance(now()); }, 120);

// ---------- events from my game ----------
function drain() {
  const g = U.g; if (!g || !g.ev.length) return;
  const evs = g.ev.splice(0);
  for (const e of evs) onEv(g, e);
}
function onEv(g, e) {
  switch (e.k) {
    case 'spawn': U.look = 0; U.pid++; break;
    case 'move': U.look = e.d; SND.play('move'); break;
    case 'rot': SND.play('rot'); WELL.rotAt = now(); break;
    case 'hold': SND.play('hold'); U.pid++; nudge($('holdBox'), [{ transform: 'scale(.9)' }, { transform: 'scale(1.05)', offset: 0.55 }, { transform: 'none' }], 260); break;
    case 'drop':
      if (e.to > e.from) WELL.trail.push({ at: now(), t: e.t, from: Math.max(TOP - 1, e.from), to: e.to, cols: [...new Set(CELLS[e.t][e.r].map(q => q[0] + e.x))] });
      if (e.to - e.from >= 2) dust(e.t, e.x, e.to, e.r);
      SND.play('drop'); bump('shake'); break;
    case 'lock':
      U.ver++; WELL.flash.push({ at: now(), t: e.t, cells: e.cells, face: e.cells[SHAPES[e.t].face] });
      if (!e.hard) SND.play('lock');
      if (++U.placed === 20) $('ktip').classList.add('dimmed');   // by now the keys are known: the tips step back
      break;
    case 'tspin0': pop(T(e.ts === 'mini' ? 'twMini' : 'tw'), 'tw'); SND.play('tspin'); setMood('wow', 1200); break;
    case 'clear': onClear(g, e); break;
    case 'collapse': U.ver++; startFall(e.rows); break;
    case 'level':
      if (g.mode === 'versus') { if (e.L > 1) banner(T('faster'), 'speed'); }
      else { banner(T('lvUp', { n: e.L }), 'speed'); SND.play('lvup'); bump('lvup'); }
      SND.music.tempo(e.L);
      break;
    case 'incoming':
      // the rows show in the bar when the light carrying them lands (see orb), a moment after they are counted
      if (U.battle && !RM) U.inc.push({ n: e.n, until: now() + 430 });
      SND.play('incoming', U.battle && !RM ? 330 : 0);
      if (e.n >= 4) setMood('shock', 1300);
      break;
    case 'bubbles': U.ver++; WELL.flash.length = 0; startRise(e.n); SND.play('bubbles'); bump('jolt'); SND.vibrate(30); bubblesFx(e.n); break;
    case 'over': onOver(g, e); break;
  }
  if (S && S.onEv) S.onEv(g, e);
}
function onClear(g, e) {
  U.ver++;
  const big = e.n === 4 || !!e.ts || e.pc, huge = e.n === 4 || e.pc;
  // one call-out for the clear itself
  if (e.pc) pop(T('pc'), 'pc');
  else if (e.ts) pop(e.ts === 'mini' ? T('twMini') + (e.n ? ' · ' + T('clr')[e.n].replace(/！|!/, '') : '') : T('twN')[e.n], 'tw big');
  else if (e.n >= 2) pop(T('clr')[e.n], e.n === 4 ? 'big' : '');
  // where the cleared rows are, inside the well and on the page
  const c = R.c, wr = wellRect(), yMid = (HEAD + (e.rows[0] + e.rows[e.rows.length - 1]) / 2 - TOP + 0.5) * c;
  U.clearAt = now(); U.clearY = wr.top + yMid;
  // the points float up from the rows; in a battle points don't count, so it says what the clear did to the waiting rows
  if (g.mode !== 'versus') points(e.pts, yMid, big);
  else if (e.cancel > 0) { pop(T('cancelN', { n: e.cancel }), 'sm'); SND.play('cancel', 90); }
  // big clears one after another, and clears in a row, show as lights beside the well
  U.b2b = e.b2b ? U.b2b + 1 : 0;
  runs(g, true);
  SND.play('clear', 0, { n: e.n, c: Math.max(0, e.combo) });
  if (e.ts) SND.play('tspin', 40);
  if (e.b2b) SND.play('b2b', 120);
  if (e.pc) SND.play('pc', 200);
  clearFx(g, e, wr, yMid, big);
  setMood(e.pc ? 'love' : big ? 'wow' : 'happy', big ? 1500 : 900);
  if (big) { retrig($('pup'), 'jump'); bump(huge ? 'quake' : 'shake'); }
  if (huge) retrig($('wellbox'), 'gold');
  SND.vibrate(big ? [20, 40, 30] : 14);
}
// bits of the cleared blocks fly off in their own colours, with sparkles and paw prints; a big clear sends out a ring
function clearFx(g, e, wr, yMid, big) {
  if (RM) return;
  const c = R.c, b = g.board, t0 = now();
  const per = e.rows.length >= 3 ? 1 : 2, nSp = big ? 6 : 4;
  for (const y of e.rows) {
    const py = wr.top + (HEAD + y - TOP + 0.5) * c;
    for (let xx = 0; xx < COLS; xx++) {
      const t = b[y * COLS + xx] & 15; if (!t) continue;
      const col = A.COL[t], px = wr.left + (xx + 0.5) * c, out = (xx + 0.5 - COLS / 2) / (COLS / 2);
      // each cell lets go as it pops, from the middle of the row outwards
      const at = t0 + (0.32 + Math.abs(out) * 0.42 * 0.58) * SB.CLEAR_MS;
      for (let i = 0; i < per; i++) FX.add({ kind: 'shard', x: px + rnd(-0.25, 0.25) * c, y: py + rnd(-0.2, 0.2) * c, vx: out * c * rnd(2, 6) + rnd(-2, 2) * c, vy: -c * rnd(4, 10), g: c * 36, r: c * rnd(0.13, 0.21), rot: rnd(0, 6), spin: rnd(-10, 10), life: rnd(520, 860), at, col: i ? col.c : col.a, hold: 0.5 });
    }
    for (let i = 0; i < nSp; i++) FX.add({ kind: Math.random() < 0.3 ? 'paw' : 'spark', x: wr.left + (i + 0.5 + rnd(-0.3, 0.3)) * (c * 10 / nSp), y: py, vx: rnd(-3, 3) * c, vy: -c * rnd(3, 8), g: c * 24, r: c * rnd(0.16, 0.3), rot: rnd(0, 6), spin: rnd(-3, 3), life: rnd(650, 1100), at: t0 + 70, col: FX.LIGHT[(Math.random() * FX.LIGHT.length) | 0] });
  }
  if (big) {
    const cx = wr.left + c * 5, cy = wr.top + yMid;
    const col = e.pc ? 'rgba(157,255,198,.7)' : e.ts ? 'rgba(245,154,191,.7)' : 'rgba(255,226,150,.7)';
    FX.ring(cx, cy, c, c * (e.pc ? 11 : 7.5), col, c * 0.24, 560, t0 + 60);
    if (e.n === 4 || e.pc) FX.ring(cx, cy, c * 0.6, c * 5, 'rgba(255,255,255,.5)', c * 0.12, 420, t0 + 150);
    if (e.pc) FX.confetti(cx, cy, 40);
  }
}
// bubbles drift up from the bottom of the well as bubble rows push in
function bubblesFx(n) {
  if (RM) return;
  const wr = wellRect(), c = R.c;
  FX.bubbles(wr.left + c * 0.3, wr.right - c * 0.3, wr.bottom - Math.min(8, n) * c * 0.5, 6 + Math.min(8, n) * 2, c * 0.32);
}
// my game ended (the session decides what comes next)
function onOver(g, e) {
  HOLD.dir = 0; soft(false); SW = null;
  if (!e.won) { SND.vibrate([40, 60, 90]); setMood('', 0); U.deadAt = now(); }
}
function bump(cls) { const w = $('wellbox'); w.classList.remove('shake', 'jolt', 'lvup', 'quake'); void w.offsetWidth; w.classList.add(cls); }
function pop(text, cls) {
  const box = $('pops'), d = document.createElement('div');
  d.className = 'pop ' + (cls || ''); d.textContent = text;
  box.appendChild(d);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => d.remove(), 1300);
}
// the points for a clear, floating up from the rows it cleared (y: css px from the top of the well box)
function points(n, y, big) {
  if (!(n > 0)) return;
  const d = document.createElement('div');
  d.className = 'pts' + (big ? ' big' : ''); d.textContent = '+' + fmtN(n);
  d.style.top = Math.max(R.c * 2, y - R.c * 0.4) + 'px';
  $('wellbox').appendChild(d);
  setTimeout(() => d.remove(), 1000);
}
// a ribbon across the top of the well: a new level, or the battle speeding up
function banner(text, icon) {
  const w = $('wellbox');
  w.querySelectorAll('.banner').forEach(b => b.remove());
  const d = document.createElement('div');
  d.className = 'banner'; d.innerHTML = `<svg viewBox="0 0 24 24"><use href="#i-${icon}"/></svg><span>${esc(text)}</span>`;
  w.appendChild(d);
  setTimeout(() => d.remove(), 1600);
}
// what is running: clears in a row (a combo) and big clears one after another, each a little light under the numbers
$('runs').innerHTML = '<div class="run combo" hidden><svg viewBox="0 0 24 24"><use href="#i-flame"/></svg><span></span></div><div class="run b2b" hidden><svg viewBox="0 0 24 24"><use href="#i-bolt"/></svg><span></span></div>';
function runs(g, hit) {
  const on = !!g && g.started && !g.over;
  const combo = on && g.combo >= 1 ? g.combo : 0, b = on && U.b2b >= 1 ? U.b2b + 1 : 0;
  const key = combo + ':' + b + ':' + I18.lang;
  if (key === U.runKey) return; U.runKey = key;
  const box = $('runs'), set = (el, n, text) => {
    const was = !el.hidden && el.dataset.n ? +el.dataset.n : 0;
    el.hidden = !n; el.dataset.n = n;
    if (!n) return;
    el.lastChild.textContent = text;
    if (hit && was && n > was) retrig(el, 'bump');
  };
  set(box.children[0], combo, T('combo', { n: combo }));
  set(box.children[1], b, T('b2bN', { n: b }));
}
function msg(html, dim) { const m = $('wmsg'); m.innerHTML = html || ''; m.classList.toggle('dim', !!dim && !!html); }
function setMood(m, ms) { U.mood = m; U.moodT = ms ? now() + ms : 0; }
function pet() {
  setMood('love', 1400); SND.play('yip'); retrig($('pup'), 'jump');
  const r = $('pup').getBoundingClientRect(); FX.hearts(r.left + r.width / 2, r.top + r.height * 0.2, 4);
}
function baseMood() {
  if (U.paused) return 'sleep';
  const g = U.g;
  if (!g) return U.battle && U.outPlace ? 'sad' : 'idle';
  if (g.over) return g.won ? 'proud' : U.battle ? 'ko' : 'sad';
  return U.worry ? 'worry' : 'idle';
}

// ---------- drawing a frame ----------
const ownSrc = { key: '', cell: null, cur: null, ghost: null, clr: null, clrT: 0, danger: false, worry: false, look: 0, own: true, pid: 0, dead: 0 };
function render(t) {
  const g = U.g;
  // the well: my own, or someone else's while I watch
  if (g && !(U.battle && g.over && U.watch >= 0)) {
    const b = g.board, h = g.height();
    U.worry = !g.over && h >= 15;
    ownSrc.key = 'g' + U.ver;
    ownSrc.cell = (x, y) => b[y * COLS + x];
    ownSrc.cur = g.over ? null : g.cur;
    ownSrc.ghost = g.cur ? g.ghostY() : null;
    ownSrc.clr = g.clearing ? new Set(g.clearing.rows) : null;
    ownSrc.clrT = g.clearing ? 1 - g.clearing.t / SB.CLEAR_MS : 0;
    ownSrc.danger = U.worry; ownSrc.worry = U.worry; ownSrc.look = U.look;
    ownSrc.pid = U.pid; ownSrc.dead = g.over && !g.won ? U.deadAt || 1 : 0;
    drawWell(ownSrc, t);
    drawHold(g.holdT, g.holdUsed);
    drawNext(g.queue);
    meter(g.pending, t);
  } else if (U.battle && U.watch >= 0 && S && S.snaps && S.snaps[U.watch]) {
    const sn = S.snaps[U.watch], rows = SB.unsnap(sn.b), p = sn.p;
    U.worry = false;
    drawWell({ key: 's' + sn.b, cell: (x, y) => rows[y - (TOP - 2)][x], cur: Array.isArray(p) && p[0] ? { t: p[0], x: p[1], y: p[2] + TOP - 2, r: p[3] & 3 } : null, ghost: null, clr: null, danger: false, look: 0 }, t);
    drawHold(sn.h || 0, false); drawNext([]); meter([{ n: sn.q || 0, t: 1 }], t);
  } else {
    U.worry = false;
    drawWell({ key: 'empty', cell: () => 0, cur: null, ghost: null, clr: null }, t);
    drawHold(0, false); drawNext([]); meter([], t);
  }
  $('wellbox').classList.toggle('danger', U.worry);
  if (U.moodT && t > U.moodT) { U.mood = ''; U.moodT = 0; }
  const m = U.mood || baseMood();
  if (m !== U.moodShown) { U.moodShown = m; A.mood(pupSvg(), m); }
  if (g) {
    setSky(skyOf(g));
    // the last ten seconds of Two Minutes tick
    if (g.mode === 'ultra' && g.started && !g.over && !U.paused) { const left = Math.ceil((SB.ULTRA_MS - g.time) / 1000); if (left <= 10 && left > 0 && left !== U.tickS) { U.tickS = left; SND.play('tick'); } }
    // past the record: the record at the top turns gold and follows the points
    if (!U.beat && S && S.mode === 'solo' && (S.kind === 'marathon' || S.kind === 'ultra') && S.best0 > 0 && g.score > S.best0 && !g.over) { U.beat = true; SND.play('beat'); pop(T('newBest'), ''); tbInfo(); }
  }
  runs(g);
  hud();
  if (U.battle && S && S.minis) S.minis();
}
// bubble rows waiting to come in: a bar beside the well, one piece for each lot, red once it is ready
function meter(pending, t) {
  const c = R.c;
  // rows whose light hasn't landed yet stay out of the bar (the newest lots are the ones still on their way)
  let hide = 0;
  if (U.inc.length) { U.inc = U.inc.filter(h => h.until > t); for (const h of U.inc) hide += h.n; }
  const list = [];
  for (let i = pending.length - 1; i >= 0; i--) { const p = pending[i], k = Math.min(hide, p.n); hide -= k; if (p.n - k > 0) list.unshift({ n: p.n - k, rdy: p.t <= 0 }); }
  const key = list.map(p => p.n + (p.rdy ? 'r' : 'w')).join(',') + ':' + c;
  if (key === U.meterKey) return;
  const grew = total(key) > total(U.meterKey);
  U.meterKey = key;
  const box = $('meter'); box.innerHTML = '';
  let left = 20;
  for (const p of list) {
    const n = Math.min(left, p.n); if (n <= 0) break; left -= n;
    const i = document.createElement('i'); i.style.height = n * c + 'px'; if (p.rdy) i.className = 'rdy';
    box.appendChild(i);
  }
  if (grew) retrig(box, 'bump');
}
const total = key => String(key).split(':')[0].split(',').reduce((a, v) => a + (parseInt(v, 10) || 0), 0);
// the numbers on the left: [label, value, a bar under it {k: 0..1, cls, hot}]
function statRows() {
  const g = U.g;
  if (U.battle) {
    const st = S && S.myStat ? S.myStat() : null;
    // the bar fills until the next speed-up (the speed stops going up at level 15)
    const bar = g && g.started && !g.over && g.level < 15 ? { k: (g.time % SB.VS_STEP_MS) / SB.VS_STEP_MS } : null;
    return [[T('sent'), g ? g.stats.sent : st ? st.sent : 0], [T('kos'), st ? st.ko : 0], [T('level'), g ? g.level : 1, bar]];
  }
  if (!g) return [];
  if (g.mode === 'sprint') { const pps = g.time > 0 ? g.stats.pieces / (g.time / 1000) : 0; return [[T('time'), fmtT(g.time, true)], [T('left'), Math.max(0, SB.SPRINT_LINES - g.lines), { k: Math.min(1, g.lines / SB.SPRINT_LINES), cls: 'mint' }], [T('pps'), pps.toFixed(2)]]; }
  if (g.mode === 'ultra') { const left = SB.ULTRA_MS - g.time, hot = left <= 15000 && !g.over; return [[T('time'), fmtT(left + 999), { k: left / SB.ULTRA_MS, cls: hot ? 'hot' : '', hot }], [T('score'), fmtN(g.score)], [T('lines'), g.lines]]; }
  return [[T('score'), fmtN(g.score)], [T('lines'), g.lines], [T('level'), g.level, { k: g.level >= SB.MAX_LV ? 1 : (g.lines % 10) / 10 }]];
}
// points count up to the new value; a number that changes gives a little hop (not the clock)
const TW_MS = 420;
function hud() {
  const rows = statRows(), key = rows.map(r => r[0] + ':' + r[1] + ':' + (r[2] ? Math.round(r[2].k * 100) + (r[2].cls || '') : '')).join('|'), t = now();
  const tweening = U.tw.some(w => w && t - w.at < TW_MS);
  if (key === U.statKey && !tweening) return;
  const fresh = key !== U.statKey; U.statKey = key;
  const box = $('stats');
  if (box.children.length !== rows.length) { box.innerHTML = rows.map(() => '<div class="stat"><span></span><b></b><i class="bar" hidden><u></u></i></div>').join(''); U.tw = []; }
  rows.forEach(([l, v, bar], i) => {
    const d = box.children[i], lab = d.children[0], b = d.children[1], br = d.children[2];
    if (lab.textContent !== l) { lab.textContent = l; U.tw[i] = null; b.dataset.v = ''; }
    let show = v;
    if (l === T('score')) {
      const n = Number(String(v).replace(/,/g, '')) || 0, w = U.tw[i];
      if (!w || w.to !== n) {
        const from = w ? w.from + (w.to - w.from) * easeOut(clamp((t - w.at) / TW_MS, 0, 1)) : n;
        U.tw[i] = { from: RM || n < from ? n : from, to: n, at: t };
      }
      const z = U.tw[i]; show = fmtN(z.from + (z.to - z.from) * easeOut(clamp((t - z.at) / TW_MS, 0, 1)));
      // once the record is passed, the record at the top follows the points
      if (U.beat) { const bc = $('bestNum'); if (bc && bc.textContent !== show) bc.textContent = show; }
    }
    if (fresh && b.dataset.v !== String(v)) {
      if (b.dataset.v && l !== T('time') && l !== T('pps')) nudge(b, [{ transform: 'scale(1)' }, { transform: 'scale(1.22)', color: '#ffd76a', offset: 0.35 }, { transform: 'scale(1)' }], 360);
      b.dataset.v = String(v);
    }
    if (b.textContent !== String(show)) b.textContent = show;
    b.classList.toggle('hot', !!(bar && bar.hot));
    br.hidden = !bar;
    if (bar) { const w = (clamp(bar.k, 0, 1) * 100).toFixed(1) + '%'; if (br.firstChild.style.width !== w) br.firstChild.style.width = w; const cn = 'bar' + (bar.cls ? ' ' + bar.cls : ''); if (br.className !== cn) br.className = cn; }
  });
}

// ---------- the game screen ----------
// what each key does, as key caps (the tips at the bottom of a computer screen, the menu and the rules)
function keysHtml() {
  const K = T('keys'), cap = ks => ks.map(k => `<kbd>${esc(k)}</kbd>`).join('');
  return [[['←', '→'], K.move], [['↓'], K.soft], [[T('kSpace')], K.drop], [['↑'], K.cw], [['Z'], K.ccw], [['C'], K.hold], [['Esc'], K.pause]].map(([ks, l]) => `<span>${cap(ks)}${esc(l)}</span>`).join('');
}
// what a finger does, as little pictures (on the pause screen and for a moment in a first game)
function gestHtml() {
  const K = T('keys'), one = (ic, l) => `<div><svg viewBox="0 0 24 24"><use href="#i-${ic}"/></svg>${esc(l)}</div>`;
  return `<div class="gest">${one('swipe', K.move)}${one('tap', K.cw)}${one('flickd', K.drop)}${one('flicku', K.hold)}</div>`;
}
function setupScreen(o) {
  U.battle = !!o.battle; U.kind = o.kind || ''; U.paused = false; U.cd = null; U.watch = -1; U.outPlace = 0;
  U.statKey = ''; U.meterKey = ''; U.mood = ''; U.moodShown = ''; U.deadAt = 0; U.tw = [];
  U.b2b = 0; U.runKey = ''; U.beat = false; U.placed = 0; U.tickS = -1; U.inc = [];
  WELL.flash = []; WELL.trail = []; WELL.fall = WELL.rise = WELL.disp = null;
  FX.clear();
  $('pops').innerHTML = ''; msg('');
  $('wellbox').querySelectorAll('.pts,.banner,.hint').forEach(d => d.remove());
  $('opps').innerHTML = '';
  $('btnChat').hidden = !o.chat;
  $('meter').hidden = !U.battle;
  $('pad').hidden = !(touchy && P.ctl === 'pad');
  $('ktip').hidden = touchy;
  $('ktip').innerHTML = keysHtml();
  $('ktip').classList.remove('dimmed');
  setSky(skyOf(U.g), screenOn !== 'game');
  show('game');
  layout();
  startLoop();
  tbInfo();
  if (touchy && P.ctl === 'swipe' && !store.get('sb_tip')) { store.set('sb_tip', 1); hint(); }
}
function hint() { const d = document.createElement('div'); d.className = 'hint'; d.innerHTML = gestHtml(); $('wellbox').appendChild(d); setTimeout(() => d.remove(), 9200); }
function tbInfo() {
  const box = $('tbInfo');
  if (!S) { box.innerHTML = ''; return; }
  if (U.battle) { if (S.tbInfo) S.tbInfo(box); return; }
  if (S.mode === 'solo') {
    const k = S.kind, g = U.g, best = U.beat && g ? fmtN(g.score) : bestTxt(k);
    box.innerHTML = `<span class="chip"><b>${esc(T('mode')[k])}</b></span>` + (best ? `<span class="chip best${U.beat ? ' beat' : ''}"><svg viewBox="0 0 24 24"><use href="#i-trophy"/></svg><span class="num" id="bestNum">${best}</span></span>` : '');
    return;
  }
  if (S.tbInfo) S.tbInfo(box);
}
function pausePlay() {
  if (!S || !S.canPause || U.paused || !U.g || U.g.over) return;
  U.paused = true; soft(false); HOLD.dir = 0;
  SND.music.stop();
  $('pops').innerHTML = '';
  pauseMsg();
  if (S.onPause) S.onPause(true);
}
// what the well says while the game is paused (written again when the language or the controls change)
function pauseMsg() {
  msg(`<div class="h">${esc(T('paused'))}</div><div class="s">${esc(touchy ? T('tapResume') : T('keyResume'))}</div><button class="btn gold" id="btnResume"><svg class="ic" viewBox="0 0 24 24"><use href="#i-play"/></svg>${esc(T('resumeGame'))}</button>` + (touchy && P.ctl === 'swipe' ? gestHtml() : ''), true);
  $('btnResume').onclick = () => resumePlay();
}
function resumePlay() {
  if (!U.paused) return;
  closeSheet();
  U.paused = false;
  msg('');
  countdown(now() + 1500, () => { SND.music.start(); if (S && S.onPause) S.onPause(false); }, 1500);
}
// 3, 2, 1, go: then() runs at the given time
function countdown(at, then, len) {
  len = len || 1800;
  U.cd = { at, then };
  const step = len / 3;
  for (let k = 3; k >= 1; k--) {
    const d = at - k * step - now();
    setTimeout(() => { if (U.cd && U.cd.at === at && !U.paused) { msg(`<div class="n">${k}</div>`); SND.play('count'); } }, Math.max(0, d));
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && S && S.canPause && live()) pausePlay(); });
$('btnSound').onclick = () => { SND.set('on', !SND.prefs.on); paintSound(); if (SND.prefs.on) SND.play('tap'); };
function paintSound() { $('btnSound').innerHTML = `<svg viewBox="0 0 24 24"><use href="#i-${SND.prefs.on ? 'sound' : 'mute'}"/></svg>`; }
paintSound();

// ---------- solo: marathon, sprint, two minutes ----------
function startSolo(kind, restore) {
  let g = null;
  if (restore) { try { g = SB.Game.fromJSON(restore.G); } catch (e) { g = null; } }
  if (!g) g = new SB.Game({ mode: kind, seed: (Math.random() * 2 ** 31) | 0, level: kind === 'marathon' ? P.lv0 : 1 });
  // best0: the record this game is up against
  S = { mode: 'solo', kind, code: 'SOLO', isHost: true, canPause: true, best0: BEST[kind] || 0 };
  store.set('sb_solo', null);
  U.g = g;
  setupScreen({ kind, battle: false });
  SND.music.tempo(g.level);
  const save = () => { if (S && S.mode === 'solo' && U.g === g && g.started && !g.over) store.set('sb_solo', { mode: kind, G: g.toJSON(), at: Date.now() }); };
  S.save = save;
  S.leave = async () => { save(); stopLoop(); U.g = null; };
  S.restart = () => { store.set('sb_solo', null); startSolo(kind); };
  S.onPause = on => { if (on) save(); };
  S.onEv = (gg, e) => { if (e.k === 'over') soloOver(gg, kind); };
  if (g.started) { U.paused = false; pausePlay(); }
  else countdown(now() + 1800, () => { g.start(); drain(); SND.music.start(true); });
}
addEventListener('pagehide', () => { if (S && S.save) S.save(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S && S.save) S.save(); });
function soloOver(g, kind) {
  store.set('sb_solo', null);
  SND.music.stop();
  let nb = false;
  const prev = BEST[kind] || 0;
  if (kind === 'sprint' && g.won) { if (!BEST.sprint || g.time < BEST.sprint) { BEST.sprint = Math.round(g.time); nb = true; } }
  else if (kind === 'marathon' || kind === 'ultra') { if (g.score > 0 && (!BEST[kind] || g.score > BEST[kind])) { BEST[kind] = g.score; nb = true; } }
  if (nb) store.set('sb_best', BEST);
  SND.play(nb ? 'best' : g.won ? 'win' : 'out');
  $('wellbox').querySelectorAll('.banner').forEach(b => b.remove());
  msg(`<div class="h">${esc(T('over')[g.why] || T('over').blockout)}</div>`, true);
  if (nb || g.won) { cheer(nb && g.won); setMood('proud', 4000); }
  setTimeout(() => { if (S && S.mode === 'solo' && U.g === g) soloResults(g, kind, nb, prev); }, 1300);
}
function soloResults(g, kind, nb, prev) {
  const pps = g.time > 0 ? g.stats.pieces / (g.time / 1000) : 0;
  const fmtB = v => (kind === 'sprint' ? fmtT(v, true) : fmtN(v));
  const big = kind === 'sprint' ? (g.won ? fmtT(g.time, true) : `${g.lines} / ${SB.SPRINT_LINES}`) : fmtN(g.score);
  // under the result: the record it beat, or the record still standing
  const line = nb ? (prev ? T('prevBest', { v: fmtB(prev) }) : '') : BEST[kind] ? T('best', { v: fmtB(BEST[kind]) }) : '';
  let h = `<div class="res-head"><div class="pupr">${A.shiba('rs')}</div><div class="t1">${esc(T('over')[g.why] || '')}</div><div class="t2 num big">${esc(big)}</div>${nb ? `<div class="t3">${esc(T('newBest'))}</div>` : ''}${line ? `<div class="t4">${esc(line)}</div>` : ''}</div>`;
  const cells = [[T('resScore'), fmtN(g.score)], [T('resLines'), g.lines], [T('resLevel'), g.level], [T('resTime'), fmtT(g.time, kind === 'sprint')], [T('resPieces'), g.stats.pieces], [T('resPPS'), pps.toFixed(2)], [T('resQuads'), g.stats.quads], [T('resTw'), g.stats.tspins], [T('resCombo'), Math.max(0, g.stats.maxCombo)]];
  h += `<div class="rgrid">${cells.map(([l, v], i) => `<div class="${(kind === 'sprint' ? i === 3 : i === 0) ? 'hi' : ''}"><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
  h += '<div class="resfoot"><button class="btn gold" id="rsAgain"><svg class="ic" viewBox="0 0 24 24"><use href="#i-again"/></svg>' + esc(T('again')) + '</button><button class="btn glass" id="rsLobby">' + esc(T('backLobby')) + '</button></div>';
  const sh = sheet(h, { id: 'result', lock: true });
  A.mood(sh.querySelector('.pupr svg'), nb ? 'proud' : g.won ? 'happy' : 'sad');
  if (kind !== 'sprint') countUp(sh.querySelector('.res-head .t2'), g.score, 900, fmtN);
  if (nb || g.won) setTimeout(() => { if (sheetOn === 'result') confetti(sh.querySelector('.res-head'), 34); }, 380);
  $('rsAgain').onclick = () => { closeSheet(); S.restart(); };
  $('rsLobby').onclick = () => goLobby();
}
function goLobby() {
  KeepAlive.mark(LIVE, null);
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  location.reload();
}
