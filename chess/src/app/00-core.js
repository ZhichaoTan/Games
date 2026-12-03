// ===== core: storage, identity, notation, openings, small UI helpers, sound =====
const W = window, AV = W.Art, CA = W.CHArt, AVA = CA.AVA, I18 = W.CHI18N, T = I18.t;
const E = ChessEngine(false);
const { FROM, TO, PROMO, MATE, WIN } = E;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// name, avatar, token and language are shared with the other games (localStorage mh_*)
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('mh_' + k)); } catch (e) { return null; } },
  set(k, v) { try { if (v == null) localStorage.removeItem('mh_' + k); else localStorage.setItem('mh_' + k, JSON.stringify(v)); } catch (e) {} },
};
const rid = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const qs = new URLSearchParams(location.search);
const zh = () => I18.lang === 'zh';
const pick = a => a[Math.random() * a.length | 0];
const IN_WX = /MicroMessenger/i.test(navigator.userAgent);

let DB = { settings: {}, stats: {}, history: [], current: null };
{ const s = store.get('ch_db'); if (s && typeof s === 'object') DB = Object.assign(DB, s); }
DB.settings = Object.assign({ level: 2, side: 0, sound: true, voice: true, mode: 'ai', flipEach: false, pvBoth: false, tab: '',
  board: 'night', fx: 'full', coords: true, dots: true, hostSide: 'rand', hostClock: '0' }, DB.settings);
if (!Array.isArray(DB.history)) DB.history = [];
if (!DB.stats || typeof DB.stats !== 'object') DB.stats = {};
function save() { store.set('ch_db', DB); }

let token = store.get('token'); if (!token) { token = rid(16); store.set('token', token); }
let myName = store.get('name') || '';
let myAv = store.get('av'); if (myAv == null || !(myAv >= 0 && myAv < AV.AVATARS.length)) { myAv = Math.floor(Math.random() * AV.AVATARS.length); store.set('av', myAv); }
const avSvg = i => `<svg viewBox="0 0 100 100"><use href="#av${clamp(i | 0, 0, AV.AVATARS.length - 1)}"/></svg>`;

// ---------------- pieces and squares ----------------
// a piece is type | colour << 3: white 1..6, black 9..14 (1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king)
const sideOf = pc => (pc >> 3) & 1;
const pcSvg = pc => `<svg viewBox="0 0 100 100"><use href="#c${pc & 8 ? 'b' : 'w'}${pc & 7}"/></svg>`;
const pcName = pc => T('pn')[pc & 7];
const SIDE = sd => T(sd ? 'black' : 'white');
const sideDot = sd => `<i class="sdot${sd ? ' k' : ''}"></i>`;
const mascot = side => AVA.player(side);
const lvName = lv => T('lvNames')[lv];
const lvWho = lv => T('lvWho')[lv];
const sqOf = E.sqOf, sqName = E.sqName;
const uFrom = u => sqOf(u.slice(0, 2)), uTo = u => sqOf(u.slice(2, 4));
const PVAL = [0, 1, 3, 3, 5, 9, 0];
const RM = matchMedia('(prefers-reduced-motion: reduce)');
// effects: 0 off, 1 light, 2 full. A phone set to reduce motion gets none
const fxLv = () => RM.matches ? 0 : DB.settings.fx == 'off' ? 0 : DB.settings.fx == 'lite' ? 1 : 2;

// a position after a list of moves (UCI strings), or null if one of them is not legal
function posAt(moves) { const p = new E.Position(); return p.fromMoves(moves) === moves.length ? p : null; }
// everything the board and the effects need to know about a move, from the position before it
function moveInfo(pos, m) {
  const from = FROM(m), to = TO(m), pc = pos.b[from], ep = !!(m & E.F_EP), castle = !!(m & E.F_CASTLE);
  const capSq = ep ? to + (pos.side ? 16 : -16) : pos.b[to] ? to : -1;
  return { m, uci: E.uci(m), from, to, pc, side: pos.side, cap: capSq >= 0 ? pos.b[capSq] : 0, capSq, ep, castle,
    rookFrom: castle ? (to > from ? from + 3 : from - 4) : -1, rookTo: castle ? (to > from ? from + 1 : from - 1) : -1,
    promo: PROMO(m) ? (PROMO(m) | (pc & 8)) : 0 };
}

// ---------------- notation: standard algebraic, with small piece outlines instead of letters ----------------
const FIGT = { K: 6, Q: 5, R: 4, B: 3, N: 2 };
const figSvg = t => `<svg class="fg"><use href="#fg${t}"/></svg>`;
const figHTML = s => esc(s).replace(/^([KQRBN])/, (_, c) => figSvg(FIGT[c])).replace(/=([QRBN])/, (_, c) => '=' + figSvg(FIGT[c]));
const sanHTML = s => `<span class="san">${figHTML(s)}</span>`;
// the SAN of a move in UCI notation, from the position before it (the position is left unchanged)
function sanOf(pos, u) { const m = typeof u === 'number' ? u : pos.parseUci(u); return m ? E.san(pos, m) : '?'; }
// a line of moves after `base`: [{t: SAN as html, s: plain SAN, sd: side, mv: uci}], up to the first illegal move
function lineText(base, line) {
  const p = new E.Position(); p.fromMoves(base);
  const out = [];
  for (const u of line || []) {
    const m = p.parseUci(u); if (!m) break;
    const s = E.san(p, m);
    out.push({ t: sanHTML(s), s, sd: p.side, mv: u }); p.makeMove(m);
  }
  return out;
}

// ---------------- openings ----------------
// G.CHOpen: [moves, English name, Chinese name]. The name shown is the longest line the game starts with
const OPEN = (W.CHOpen || []).map(([m, en, zn]) => ({ m: m.split(' '), en, zh: zn })).sort((a, b) => b.m.length - a.m.length);
function openingOf(moves, upto) {
  const n = upto == null ? moves.length : Math.min(upto, moves.length);
  for (const o of OPEN) {
    if (o.m.length > n) continue;
    let ok = true; for (let i = 0; i < o.m.length; i++) if (o.m[i] !== moves[i]) { ok = false; break; }
    if (ok) return o;
  }
  return null;
}
const openName = o => o ? (zh() ? o.zh : o.en) : '';
// every prefix of a known opening line: a move that keeps the game inside one is a "book" move in the review
const BOOKSET = new Set();
OPEN.forEach(o => { for (let i = 1; i <= o.m.length; i++) BOOKSET.add(o.m.slice(0, i).join(' ')); });
(E.BOOK || []).forEach(l => { const m = l.split(' '); for (let i = 1; i <= m.length; i++) BOOKSET.add(m.slice(0, i).join(' ')); });
const isBook = (moves, j) => j < 24 && BOOKSET.has(moves.slice(0, j + 1).join(' '));

// ---------------- scores and win chances ----------------
// win chance from a score in centipawns (the curve lichess fitted to human games)
const winP = v => v > WIN ? 1 : v < -WIN ? 0 : 1 / (1 + Math.exp(-0.00368208 * v));
// mate distance in moves for the side the score belongs to (+ = delivers mate, - = gets mated)
const mateIn = v => v > WIN ? Math.ceil((MATE - v) / 2) : v < -WIN ? -Math.ceil((MATE + v) / 2) : 0;
const realMate = v => { const m = mateIn(v); return Math.abs(m) <= 40 ? m : 0; };
// win probability: 100% / 0% only for a forced mate, otherwise 1–99%
const entW = e => { const m = realMate(e.vl); if (m) return m > 0 ? 1 : 0; return Math.min(.99, Math.max(.01, winP(e.vl))); };
const pctTxt = w => Math.min(99, Math.max(1, Math.round(w * 100))) + '%';
const LINE_MOVES = 10; // recommended lines: the best move, then 10 more moves of the side to move
const LINE_PLIES = LINE_MOVES * 2 + 1;
const LINE_CHUNK = 6, LINE_MS = 900;
// a score from White's side: "White mates in 3", "White +1.4", "Equal"
function fmtScore(rs) {
  const m = realMate(rs);
  if (m) return T('scMate', { s: SIDE(m > 0 ? 0 : 1), n: Math.abs(m) });
  if (rs > WIN || rs < -WIN) return T('scWon', { s: SIDE(rs >= 0 ? 0 : 1) });
  if (Math.abs(rs) < 15) return T('scEven');
  return T('scAdv', { s: T(rs >= 0 ? 'whiteS' : 'blackS'), n: (Math.abs(rs) / 100).toFixed(1) });
}
const mateTxt = m => m == 1 ? T('mate1') : T('mateN', { n: m });

// ---------------- small UI helpers ----------------
let toastT = 0;
function toast(html, ms) { const t = $('toast'); t.innerHTML = html; t.hidden = false; t.style.animation = 'none'; t.offsetWidth; t.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms || 2200); }
let ovTag = '';
function overlay(html, btns, tag) {
  const o = $('overlay'), c = $('ovCard');
  ovTag = html ? (tag || 'x') : '';
  if (!html) { o.hidden = true; return; }
  c.innerHTML = html + (btns && btns.length ? '<div class="ovb"></div>' : '');
  if (btns) { const b = c.querySelector('.ovb'); for (const [txt, cls, fn] of btns) { const x = document.createElement('button'); x.className = 'btn sm ' + cls; x.textContent = txt; x.onclick = fn; b.appendChild(x); } }
  o.hidden = false;
}
function confirmBox(title, text, okText, onOk, cls) {
  overlay(`<b>${title}</b>${text ? `<p>${text}</p>` : ''}`, [[T('cancel'), 'glass', () => overlay(null)], [okText || T('ok'), cls || 'red', () => { overlay(null); onOk(); }]]);
}
let sheetOn = null, sheetLock = false;
function sheet(html, opt) {
  opt = opt || {};
  const sh = $('sheet'), bg = $('sheetBg');
  sh.innerHTML = html;
  sheetOn = opt.id || 'x'; sheetLock = !!opt.lock; sh.classList.toggle('locked', sheetLock);
  bg.hidden = false; requestAnimationFrame(() => { bg.classList.add('on'); sh.classList.add('on'); });
  sh.scrollTop = 0;
  sh.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheet);
  return sh;
}
function closeSheet() {
  const sh = $('sheet'), bg = $('sheetBg');
  sh.classList.remove('on'); bg.classList.remove('on');
  sheetOn = null; sheetLock = false;
  setTimeout(() => { if (!sheetOn) bg.hidden = true; }, 300);
}
$('sheetBg').onclick = () => { if (!sheetLock) closeSheet(); };
// phones: pull a sheet down from its top to close it (not the result sheet, which stays until a button is tapped)
(function () {
  const sh = $('sheet'), bg = $('sheetBg'); let y0 = null, dy = 0, t0 = 0;
  const reset = () => { sh.style.transition = ''; sh.style.transform = ''; bg.style.opacity = ''; };
  sh.addEventListener('touchstart', e => {
    y0 = null; dy = 0;
    if (sheetLock || !sheetOn || e.touches.length > 1 || sh.scrollTop > 0 || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    y0 = e.touches[0].clientY; t0 = Date.now();
  }, { passive: true });
  sh.addEventListener('touchmove', e => {
    if (y0 == null) return;
    const d = e.touches[0].clientY - y0;
    if (d <= 0 && !dy) { y0 = null; return; }
    e.preventDefault(); dy = Math.max(0, d);
    sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; bg.style.opacity = String(Math.max(.2, 1 - dy / 400));
  }, { passive: false });
  const end = () => {
    if (y0 == null) return; y0 = null;
    const fast = dy > 30 && dy / Math.max(1, Date.now() - t0) > .5;
    if (dy > 110 || fast) { sh.style.transition = ''; bg.style.opacity = ''; sh.style.transform = ''; closeSheet(); }
    else reset();
    dy = 0;
  };
  sh.addEventListener('touchend', end); sh.addEventListener('touchcancel', end);
})();
const head = (title, x) => `<h3>${title}<span class="grow"></span>${x === false ? '' : '<button class="x" data-close><svg viewBox="0 0 24 24"><use href="#i-close"/></svg></button>'}</h3>`;
const toggleHTML = (key, label, sub, on) => `<button class="toggle" data-tog="${key}"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><i class="sw${on ? ' on' : ''}"></i></button>`;
const segHTML = (key, items, cur) => `<div class="seg" data-seg="${key}">${items.map(([v, l]) => `<button data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
function copyText(s) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(s).then(() => true, () => fallback());
  return Promise.resolve(fallback());
  function fallback() { const ta = document.createElement('textarea'); ta.value = s; ta.style.cssText = 'position:fixed;top:-100px'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); return ok; }
}
// scroll only the given list, never the page (scrollIntoView would also shift a screen that has overflow hidden)
function scrollInto(box, el, horiz) {
  const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
  if (horiz) { if (r.left < b.left + 14) box.scrollLeft += r.left - b.left - 14; else if (r.right > b.right - 14) box.scrollLeft += r.right - b.right + 14; return; }
  if (r.top < b.top) box.scrollTop += r.top - b.top; else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom;
}
const SCREENS = ['lobby', 'room', 'game', 'review', 'explore'];
// coming to another screen plays its entrance (the .enter rules in the style sheet); onShow: told about every change
const onShow = [];
function show(id) {
  const was = SCREENS.find(x => !$(x).hidden);
  for (const x of SCREENS) $(x).hidden = x !== id;
  if (was !== id) {
    const el = $(id); el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');
    clearTimeout(show.t); show.t = setTimeout(() => el.classList.remove('enter'), 900);
  }
  onShow.forEach(f => f(id, was));
}
const screen = () => SCREENS.find(x => !$(x).hidden);
const isWide = () => matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)').matches;
// the game screen goes side by side sooner (a phone held sideways)
const gameWide = () => matchMedia('(min-width: 640px) and (min-aspect-ratio: 1/1)').matches;
function fmtDate(t) { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
const rounds = n => Math.ceil(n / 2);

// ---------------- the big moments across the screen ----------------
// kind: '' check (red), 'mate', 'soft' (a draw), 'gold' (promotion, castling, en passant)
function bigFx(txt, kind) {
  const lv = fxLv(); if (!lv) return;
  kind = kind || '';
  const f = $('fx');
  let h = '';
  if (kind == 'mate' && lv > 1) h += '<div class="flash" style="--fo:.75"></div><div class="lines"></div>';
  h += `<div class="vig ${kind == 'mate' ? '' : kind}"></div><div class="big ${kind}">${esc(txt)}</div>`;
  f.innerHTML = h;
  clearTimeout(bigFx.t); bigFx.t = setTimeout(() => { f.innerHTML = ''; }, kind == 'mate' ? 2300 : kind == 'soft' ? 1700 : 1400);
}
function screenFlash(op) { if (fxLv() < 2) return; const f = $('fx'), d = document.createElement('div'); d.className = 'flash'; d.style.setProperty('--fo', op || .35); f.appendChild(d); setTimeout(() => d.remove(), 520); }
// a shower of confetti in violet and gold, for a win
function confetti() {
  if (!fxLv()) return;
  const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), Wd = innerWidth, Ht = innerHeight;
  cv.className = 'confetti'; cv.width = Wd * dpr; cv.height = Ht * dpr; document.body.appendChild(cv);
  const x = cv.getContext('2d'); if (!x) { cv.remove(); return; }
  x.scale(dpr, dpr);
  const COL = ['#e8c67b', '#f6e2b0', '#b794ff', '#7d5ce0', '#fff3d6', '#3fc48e', '#ffffff'], N = Math.min(160, Math.round(Wd / 3));
  const P = []; for (let i = 0; i < N; i++) {
    const fromL = i % 2 == 0, ang = (52 + Math.random() * 26) * Math.PI / 180, v = (9 + Math.random() * 9) * Math.min(1.4, Math.max(.8, Ht / 800));
    P.push({ x: fromL ? -10 : Wd + 10, y: Ht * (.55 + Math.random() * .2), vx: (fromL ? 1 : -1) * Math.cos(ang) * v * Math.min(1.6, Wd / 420), vy: -Math.sin(ang) * v * 1.25,
      w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - .5) * .35, c: COL[i % COL.length], f: Math.random() * 6 });
  }
  const t0 = performance.now();
  (function frame(t) {
    const k = (t - t0) / 1000; x.clearRect(0, 0, Wd, Ht);
    for (const p of P) {
      p.vx *= .985; p.vy = p.vy * .985 + .32; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.f += .12;
      x.save(); x.globalAlpha = Math.max(0, Math.min(1, 3.2 - k)); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.f));
      x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore();
    }
    if (k < 3.2) requestAnimationFrame(frame); else cv.remove();
  })(t0);
}

// ---------------- sound: everything is synthesised ----------------
const AU = {
  ctx: null, nb: null, ks: {}, out: null,
  ok() {
    if (!DB.settings.sound) return false;
    if (!this.ctx) {
      try {
        const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const sr = c.sampleRate, len = sr * 1.6 | 0;
        this.nb = c.createBuffer(1, len, sr);
        const d = this.nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        // everything goes through one compressor, so a big impact never clips
        this.out = c.createDynamicsCompressor(); this.out.threshold.value = -12; this.out.knee.value = 8; this.out.ratio.value = 5; this.out.attack.value = .002; this.out.release.value = .2;
        this.out.connect(c.destination);
      } catch (e) { this.ctx = null; return false; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  },
  now(d) { return this.ctx.currentTime + (d || 0); },
  env(g, t, peak, dec, att) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (att || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); },
  noise(t, o) {
    const c = this.ctx, n = c.createBufferSource(); n.buffer = this.nb;
    const fl = c.createBiquadFilter(); fl.type = o.type || 'bandpass'; fl.frequency.setValueAtTime(o.f || 1000, t); if (o.f1) fl.frequency.exponentialRampToValueAtTime(o.f1, t + o.dec); fl.Q.value = o.q || 1;
    const g = c.createGain(); this.env(g, t, o.vol || .5, o.dec || .1, o.att);
    n.connect(fl).connect(g).connect(this.out); n.start(t, Math.random() * .3); n.stop(t + (o.dec || .1) + .05);
  },
  tone(t, o) {
    const c = this.ctx, os = c.createOscillator(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, t); if (o.f1) os.frequency.exponentialRampToValueAtTime(o.f1, t + o.dec);
    const g = c.createGain(); this.env(g, t, o.vol || .4, o.dec || .2, o.att);
    let node = os; if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; os.connect(l); node = l; }
    node.connect(g).connect(this.out); os.start(t); os.stop(t + o.dec + .05);
  },
  // a weighted piece set down on a wooden board
  tok(vol = 1, pitch = 1, delay = 0) {
    const t = this.now(delay);
    this.noise(t, { f: 1250 * pitch, q: 2.6, vol: .95 * vol, dec: .055 });
    this.tone(t, { f: 230 * pitch, f1: 92 * pitch, vol: .6 * vol, dec: .1 });
    this.tone(t, { type: 'triangle', f: 2300 * pitch, vol: .1 * vol, dec: .028 });
  },
  pluck(freq, delay = 0, vol = 0.45, dur = 1.8) {
    const c = this.ctx, sr = c.sampleRate, key = freq.toFixed(1);
    let buf = this.ks[key];
    if (!buf) {
      const len = sr * dur | 0, N = Math.round(sr / freq); buf = c.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = i <= N ? (Math.random() * 2 - 1) * (1 - i / N * 0.3) : 0.4975 * (d[i - N] + d[i - N - 1]);
      this.ks[key] = buf;
    }
    const s = c.createBufferSource(); s.buffer = buf;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(lp).connect(g).connect(this.out); s.start(c.currentTime + delay);
  },
  vib(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} },
  select() { if (this.ok()) this.tok(.32, 1.9); },
  move() { if (this.ok()) { this.tok(1, 1); this.vib(8); } },
  // a capture: a heavier hit, a thump underneath, and for a rook or a queen the sound of something breaking
  capture(t) {
    if (!this.ok()) return;
    const v = PVAL[t & 7] || 1, s = this.now();
    this.tok(1.25, .82);
    this.tone(s, { f: 128, f1: 36, vol: .62 + Math.min(.3, v * .04), dec: .2 + v * .03 });
    this.noise(s, { type: 'lowpass', f: 2800, f1: 380, vol: .45 + Math.min(.25, v * .03), dec: .1 + v * .025 });
    if (v >= 5) {
      this.noise(s + .01, { type: 'highpass', f: 3800, vol: .3, dec: .42 });
      for (let i = 0; i < 6; i++) this.tone(s + .015 + Math.random() * .12, { f: 2600 + Math.random() * 3200, vol: .05, dec: .16 + Math.random() * .12 });
    }
    this.vib(v >= 5 ? [18, 40, 30] : [12, 30, 16]);
  },
  whoosh() { if (this.ok()) this.noise(this.now(), { f: 420, f1: 2000, q: .8, vol: .1, dec: .2, att: .08 }); },
  check() {
    if (!this.ok()) return;
    const s = this.now(.02);
    this.tone(s, { f: 150, f1: 48, vol: .9, dec: .45 });
    this.tone(s, { type: 'sawtooth', f: 220, vol: .16, dec: .3, lp: 1400 });
    this.tone(s, { type: 'sawtooth', f: 233.1, vol: .14, dec: .3, lp: 1400 });
    this.noise(s, { type: 'highpass', f: 5200, vol: .12, dec: .12 });
  },
  // checkmate: a deep boom, a rumble and a gong
  mate() {
    if (!this.ok()) return;
    const s = this.now(.02);
    this.tone(s, { f: 96, f1: 26, vol: 1, dec: 1.3 });
    this.noise(s, { type: 'lowpass', f: 900, f1: 60, vol: .55, dec: 1.1 });
    this.noise(s, { type: 'highpass', f: 3000, vol: .25, dec: .5 });
    [[196, .14], [294.5, .1], [415.3, .08], [528.6, .07], [740.2, .04]].forEach(([f, v]) => this.tone(s + .03, { f, vol: v, dec: 2.6, att: .01 }));
    this.vib([30, 50, 60]);
  },
  castle() { if (this.ok()) { this.tok(.9, 1.06); this.tok(.85, .94, .14); } },
  promote() {
    if (!this.ok()) return;
    const s = this.now();
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(s + .05 + i * .055, { f, vol: .16, dec: .6, att: .006 }));
    this.noise(s + .05, { type: 'highpass', f: 6500, vol: .14, dec: .55, att: .05 });
  },
  drop(i) { if (this.ok()) this.tok(.42, 1.08 + (i % 3) * .05); },
  bad() { if (this.ok()) { this.tok(.3, .5); this.tone(this.now(), { type: 'square', f: 140, f1: 90, vol: .08, dec: .12, lp: 900 }); } },
  start() { if (this.ok()) { this.pluck(293.66, 0); this.pluck(440, 0.16); } },
  ping() { if (this.ok()) { this.pluck(587.33, 0, 0.3, 0.8); this.pluck(880, 0.09, 0.25, 0.8); } },
  win() { if (this.ok()) [293.66, 329.63, 369.99, 440, 493.88, 587.33].forEach((f, i) => this.pluck(f, i * 0.13, 0.5)); },
  lose() { if (this.ok()) [440, 369.99, 329.63, 246.94].forEach((f, i) => this.pluck(f, i * 0.22, 0.45)); },
  say(text) {
    if (!DB.settings.voice || !DB.settings.sound || !window.speechSynthesis || !text) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = zh() ? 'zh-CN' : 'en-US'; u.rate = 1.05; u.pitch = 0.9; speechSynthesis.speak(u); } catch (e) {}
  }
};
document.addEventListener('pointerdown', () => AU.ok(), { capture: true });
