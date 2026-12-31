// ===== the game screen: against the computer, pass and play, and online (the room itself is in 50-net.js) =====
const gb = Board($('gBoard'), 2);
const G = { mode: 'ai', moves: [], level: 2, side: 0, over: false, thinking: false, sel: -1, hint: '', pos: new E.Position(), token: 0, base: 0, hints: 0, undos: 0, id: 0, t: 0, ex: null, rec: null, animEnd: 0 };
const isPvp = () => G.mode == 'pvp', isNet = () => G.mode == 'net', isAi = () => G.mode == 'ai';
// the side at the bottom: mine; in pass and play White, or the side to move when the board turns every move
const bottomSide = () => isPvp() ? (DB.settings.flipEach ? G.pos.side : 0) : G.side;
const canMove = () => !G.over && !G.thinking && (isPvp() || G.pos.side == G.side);
const fullMove = n => Math.floor(n / 2) + 1;

// the frame round the squares: thin on a phone, where every pixel of board counts, wider where there is room
const FR_S = 7, FR_L = 12;
function sizeGame() {
  const sc = $('game'), wrap = $('gWrap');
  wrap.style.height = '';
  if (gameWide()) {
    // a column on the left; an empty column of the same width on the right keeps the board centred when there is room
    const cs = getComputedStyle(sc), pv = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), ph = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const fr = sc.clientHeight < 560 ? FR_S : FR_L, F2 = fr * 2;
    const LW = 280, GAP = 28, h = sc.clientHeight - pv - F2, w = sc.clientWidth - ph - LW - GAP * 2 - F2;
    const Wd = Math.floor(Math.max(240, Math.min(w, 960, h)));
    const sp = sc.clientWidth - ph - LW - GAP * 2 - (Wd + F2) >= LW ? LW : 0;
    sc.style.setProperty('--bw', (Wd + F2) + 'px'); sc.style.setProperty('--sp', sp + 'px'); gb.size(Wd, fr); return;
  }
  // the board takes the height the bars, plates and move strip leave free
  let used = 0; for (const c of sc.children) if (c !== wrap && c.offsetParent !== null) used += c.offsetHeight;
  const F2 = FR_S * 2, h = sc.clientHeight - parseFloat(getComputedStyle(sc).paddingTop) - used - 4 - 24, w = sc.clientWidth - 16 - F2;
  const Wd = Math.floor(Math.max(232, Math.min(w, 600, h)));
  gb.size(Wd, FR_S); wrap.style.height = (Math.floor(Wd / 8) * 8 + F2 + 12) + 'px';
}
function sizeSplit(id, board) {
  const sc = $(id);
  if (isWide()) {
    const F2 = FR_L * 2, h = sc.clientHeight - 40 - 34 - 18 - 20 - 42 - 36 - F2, w = sc.clientWidth - 64 - 440 - 32 - F2;
    const Wd = Math.floor(Math.max(300, Math.min(w, 900, h)));
    sc.style.setProperty('--bw', (Wd + F2) + 'px'); board.size(Wd, FR_L); return;
  }
  board.size(Math.floor(Math.min(sc.clientWidth - 16 - FR_S * 2, 600, Math.max(240, sc.clientHeight - 150))), FR_S);
}
// the moves so far: one scrolling line under the board on phones, a column beside it on wide screens
function moveCells(moves, cur) {
  const p = new E.Position(); let out = [];
  for (let j = 0; j < moves.length; j++) {
    const m = p.parseUci(moves[j]); if (!m) break;
    out.push({ j, s: E.san(p, m), b: j % 2 == 1, cur: j == cur });
    p.makeMove(m);
  }
  return out;
}
function renderMoveList(fresh) {
  const cells = moveCells(G.moves, G.moves.length - 1);
  if (gameWide()) {
    const el = $('gMoves'), o = openingOf(G.moves);
    let h = `<h5>${T('moveList')}</h5>` + (o ? `<div class="op"><svg viewBox="0 0 24 24"><use href="#i-book"/></svg><span>${esc(openName(o))}</span></div>` : '');
    cells.forEach(c => { if (!c.b) h += `<span class="no">${c.j / 2 + 1}.</span>`; h += `<span class="mv${c.b ? ' b' : ''}${c.cur ? ' cur' + (fresh ? ' fresh' : '') : ''}">${sanHTML(c.s)}</span>`; });
    if (!cells.length) h += `<span class="empty"><svg viewBox="0 0 100 100"><use href="#cw2"/></svg>${T('noMoves')}</span>`;
    el.innerHTML = h; el.scrollTop = el.scrollHeight;
    return;
  }
  const el = $('strip');
  let h = '';
  cells.forEach(c => { if (!c.b) h += `<span class="no">${c.j / 2 + 1}.</span>`; h += `<span class="mv${c.cur ? ' cur' + (fresh ? ' fresh' : '') : ''}">${sanHTML(c.s)}</span>`; });
  el.innerHTML = h || `<span class="empty">${T('noMoves')}</span>`;
  el.scrollLeft = el.scrollWidth;
}
function exClose() {
  if (!G.ex) return;
  clearTimeout(G.ex.timer); G.ex = null;
  $('game').classList.remove('exploring'); $('mainTools').hidden = false; $('exTools').hidden = true; $('exPanel').hidden = true; $('strip').hidden = false;
}
function startGame(o) {
  Eng.cancel(); exClose(); closeSheet(); overlay(null);
  const pvp = o.mode == 'pvp';
  Object.assign(G, { mode: pvp ? 'pvp' : 'ai', moves: (o.moves || []).slice(), level: o.level != null ? o.level : DB.settings.level, side: pvp ? 0 : (o.side || 0),
    over: false, rec: null, thinking: false, sel: -1, hint: '', token: G.token + 1, animEnd: 0,
    base: o.resume ? o.base || 0 : (o.moves || []).length, hints: o.resume ? o.hints || 0 : 0, undos: o.resume ? o.undos || 0 : 0,
    id: o.resume ? o.id : Date.now(), t: o.resume ? o.t : Date.now() });
  if (G.pos.fromMoves(G.moves) !== G.moves.length) { G.moves = G.moves.slice(0, G.pos.sp); }
  setPlates();
  show('game');
  gb.clear();
  gb.setFlip(bottomSide() == 1);
  const fresh = !G.moves.length;
  requestAnimationFrame(() => { sizeGame(); renderGame(false); if (fresh) gb.dropIn(); });
  saveCurrent();
  AU.start();
  if (!pvp) {
    setTimeout(() => say(G.pos.side == G.side ? T(G.moves.length ? 'sayYourTurn' : 'sayYouFirst') : T('sayMeFirst')), 300);
    if (G.pos.side != G.side && !G.pos.status()) setTimeout(aiTurn, fresh ? 900 : 500);
  }
}
function saveCurrent() {
  if (isNet()) return;
  DB.current = G.over ? null : { mode: G.mode, moves: G.moves, level: G.level, side: G.side, base: G.base, hints: G.hints, undos: G.undos, id: G.id, t: G.t };
  save();
}
// the two name plates
function setPlates() {
  const op = $('opAva'), me = $('meAva'), bot = bottomSide();
  op.className = 'avatar'; me.className = 'avatar';
  if (isPvp()) {
    op.firstElementChild.innerHTML = mascot(1 - bot); $('opName').textContent = SIDE(1 - bot); $('opSub').innerHTML = T(bot ? 'first' : 'second');
    me.firstElementChild.innerHTML = mascot(bot); $('meName').textContent = SIDE(bot); $('meSub').innerHTML = T(bot ? 'second' : 'first');
  } else if (isNet()) {
    const r = S.room, o = r.p[1 - S.me] || {}, m = r.p[S.me] || {};
    op.firstElementChild.innerHTML = avSvg(o.av); $('opName').textContent = o.name || '…';
    $('opSub').innerHTML = sideDot(1 - G.side) + SIDE(1 - G.side) + (o.on === false ? ' · ' + T(o.gone ? 'hasLeft' : 'offline') : '');
    op.classList.toggle('off', o.on === false);
    me.firstElementChild.innerHTML = avSvg(m.av); $('meName').textContent = m.name || myName; $('meSub').innerHTML = sideDot(G.side) + SIDE(G.side);
  } else {
    op.firstElementChild.innerHTML = AVA.level(G.level); $('opName').textContent = lvWho(G.level);
    $('opSub').innerHTML = sideDot(1 - G.side) + lvName(G.level) + ' · ' + SIDE(1 - G.side);
    me.firstElementChild.innerHTML = avSvg(myAv); $('meName').textContent = myName || T('you'); $('meSub').innerHTML = sideDot(G.side) + SIDE(G.side) + ' · ' + T(G.side == 0 ? 'first' : 'second');
  }
}
function bubble(mine, text, emo) {
  const b = $(mine ? 'meBubble' : 'opBubble'); b.textContent = text; b.classList.toggle('emo', !!emo); b.classList.add('show');
  clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), emo ? 2600 : 2200 + text.length * 60);
  // an emoji also flies off the avatar: up from mine, down from the one at the top
  if (emo && fxLv()) { const n = document.createElement('i'); n.className = 'emofly' + (mine ? '' : ' dn'); n.textContent = text; b.parentElement.appendChild(n); setTimeout(() => n.remove(), 1550); }
}
// the computer's mascot talks a little
function say(text, mood) {
  if (!isAi() || !text) return;
  bubble(false, text);
  if (mood) { const a = $('opAva'); a.classList.remove('happy', 'sad'); a.offsetWidth; a.classList.add(mood); setTimeout(() => a.classList.remove(mood), 1000); }
}
// legal moves from a square, and the squares they go to
function legalFrom(pos, sq) { return pos.legalMoves().filter(m => FROM(m) == sq); }
function destsOf(pos, sq) { const s = new Set(); legalFrom(pos, sq).forEach(m => s.add(TO(m))); return [...s]; }
function dotsOf(pos, sq) {
  if (!DB.settings.dots) return [];
  const seen = {}; const out = [];
  legalFrom(pos, sq).forEach(m => { const t = TO(m); if (seen[t]) return; seen[t] = 1; out.push({ sq: t, cap: !!pos.b[t] || !!(m & E.F_EP) }); });
  return out;
}
function fmtClock(ms) { if (ms < 10000) return (Math.max(0, ms) / 1000).toFixed(1); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function renderClocks() {
  const r = S && S.room, on = isNet() && !!(r && r.clk);
  $('opClock').hidden = $('meClock').hidden = !on;
  $('turnTag').hidden = on;
  if (!on) return;
  const left = r.clk.left.slice();
  if (r.clk.run >= 0 && !r.over) left[r.clk.run] = Math.max(0, left[r.clk.run] - (Date.now() - S.clkAt));
  for (const [el, sd] of [[$('meClock'), G.side], [$('opClock'), 1 - G.side]]) {
    el.textContent = fmtClock(left[sd]); el.classList.toggle('run', r.clk.run == sd && !r.over); el.classList.toggle('low', left[sd] < 30000);
  }
}
setInterval(() => { if (!$('game').hidden && isNet()) renderClocks(); }, 200);
function renderInfo(moves) {
  const a = isNet() ? T('roomChip', { c: esc(S.code) }) : isPvp() ? T('modePvp') : lvName(G.level), o = openingOf(moves);
  $('tbInfo').innerHTML = `<span class="chip">${a}</span>` + (o ? `<span class="chip op"><svg viewBox="0 0 24 24"><use href="#i-book"/></svg><span>${esc(openName(o))}</span></span>`
    : `<span class="chip">${T('moveN', { n: `<b>${fullMove(moves.length)}</b>` })}</span>`);
}
// captured pieces beside each player (the pieces that player has taken), and who is ahead in material
function paintCaps(box, list, adv, animate) {
  const was = box._n || {}, now = {}; let h = '';
  [1, 2, 3, 4, 5].forEach(t => {
    const xs = list.filter(c => (c & 7) == t); now[t] = xs.length; if (!xs.length) return;
    h += '<span class="cg">' + xs.map((c, i) => `<span class="cap${animate && i >= (was[t] || 0) ? ' new' : ''}">${pcSvg(c)}</span>`).join('') + '</span>';
  });
  if (adv > 0) h += `<span class="adv${animate && adv !== box._adv ? ' new' : ''}">+${adv}</span>`;
  box._n = now; box._adv = adv; box.innerHTML = h;
}
function renderCaps(p, animate) {
  const got = [[], []], mat = [0, 0];
  for (let i = 0; i < p.sp; i++) { const c = p.uCap[i]; if (c) got[(c & 8) ? 0 : 1].push(c); }
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const pc = p.b[r * 16 + f]; if (pc) mat[sideOf(pc)] += PVAL[pc & 7]; }
  const bot = bottomSide(), wait = animate ? 260 : 0;
  const go = () => { paintCaps($('capsMe'), got[bot], mat[bot] - mat[1 - bot], animate); paintCaps($('capsOp'), got[1 - bot], mat[1 - bot] - mat[bot], animate); };
  clearTimeout(renderCaps.t); if (wait) renderCaps.t = setTimeout(go, wait); else go();
}
function gameMarks(p, moves, sel, hint) {
  const last = moves[moves.length - 1];
  const m = { sel, check: p.inCheck() ? p.ks[p.side] : -1, last: last ? [uFrom(last), uTo(last)] : null };
  if (sel >= 0) m.dots = dotsOf(p, sel);
  if (hint) m.arrows = [{ from: uFrom(hint), to: uTo(hint), color: 'green' }];
  return m;
}
// returns how long until the moving piece lands
function renderGame(animate, info) {
  const p = G.pos;
  const t = gb.setPosition(p.b, animate, info);
  gb.marks(gameMarks(p, G.moves, G.sel, G.hint));
  renderInfo(G.moves);
  renderMoveList(animate);
  renderCaps(p, animate && !!info && !!info.cap);
  const tt = $('turnTag'), net = isNet();
  if (isPvp()) {
    tt.textContent = G.over ? T('gameOver') : T('turnOf', { s: SIDE(p.side) }); tt.classList.toggle('mine', !G.over);
    const bot = bottomSide();
    $('meAva').classList.toggle('active', !G.over && p.side == bot); $('opAva').classList.toggle('active', !G.over && p.side != bot);
    $('opDots').hidden = true;
  } else {
    const mine = !G.over && p.side == G.side;
    tt.textContent = G.over ? T('gameOver') : mine ? T('yourTurn') : T(net ? 'oppTurn' : 'thinking'); tt.classList.toggle('mine', mine);
    $('meAva').classList.toggle('active', mine); $('opAva').classList.toggle('active', !G.over && !mine);
    $('opDots').hidden = G.over || mine;
  }
  gb.turn(G.over ? '' : p.side == (gb.flip ? 1 : 0) ? 'b' : 't');
  $('tHint').hidden = net; $('tDraw').hidden = !net; $('btnChat').hidden = !net;
  $('mainTools').classList.toggle('five', false);
  $('tUndo').disabled = G.over || (net ? G.moves.length < (p.side == G.side ? 2 : 1) : G.moves.length <= G.base);
  $('tHint').disabled = !canMove();
  $('tDraw').disabled = G.over || G.moves.length < 2;
  // once the game is over this button brings the result back
  const toRes = G.over && !!G.rec;
  $('tResign').disabled = G.over && !toRes; $('tResign').classList.toggle('hot', toRes); $('tResignTx').textContent = T(toRes ? 'result' : 'resign');
  renderClocks();
  return t;
}
// the board's input: tap a piece then a square, or drag it
gb.ctl = {
  can(sq) {
    if (G.ex) { const p = G.ex.pos, pc = p.b[sq]; return !!pc && sideOf(pc) == p.side && !p.status(); }
    const pc = G.pos.b[sq]; return canMove() && !!pc && sideOf(pc) == G.pos.side;
  },
  sel() { return G.ex ? G.ex.sel : G.sel; },
  select(sq) { if (G.ex) { G.ex.sel = sq; renderEx(false); } else { G.sel = sq; renderGame(false); } if (sq >= 0) AU.select(); },
  dests(from) { return destsOf(G.ex ? G.ex.pos : G.pos, from); },
  move(from, to) { tryMove(from, to); },
  other(sq) {
    const ex = G.ex, p = ex ? ex.pos : G.pos, pc = p.b[sq], sel = ex ? ex.sel : G.sel;
    if (!ex) {
      if (G.over) return;
      if (!canMove()) { if (pc && sideOf(pc) == (isPvp() ? p.side : G.side)) toast(T(isNet() ? 'waitOpp' : 'waitAi')); return; }
    }
    if (sel >= 0) {
      // a move the rules would allow if it did not leave the king in check
      const buf = [], n = p.gen(buf, true); let pseudo = false;
      for (let i = 0; i < n; i++) if (FROM(buf[i]) == sel && TO(buf[i]) == sq) pseudo = true;
      if (pseudo) { toast(T(p.inCheck() ? 'inCheckNow' : 'selfCheck')); AU.bad(); gb.nope(sel); }
      this.select(-1); return;
    }
    if (pc && sideOf(pc) != p.side) toast(T('turnOf', { s: SIDE(p.side) }));
  }
};
function tryMove(from, to) {
  const ex = G.ex, p = ex ? ex.pos : G.pos, tok = G.token;
  if (p.isPromotion(from, to)) {
    gb.peek(from, to);
    gb.promo(to, p.side, t => {
      if (ex !== G.ex || tok != G.token) return;
      if (!t) { gb.replace(); gb.ctl.select(-1); return; }
      const m = p.find(from, to, t); if (m) { if (ex) exPlay(m); else playMove(m, true); }
    });
    return;
  }
  const m = p.find(from, to); if (!m) return;
  if (ex) exPlay(m); else playMove(m, true);
}
// what a move does on screen once the piece lands: check, checkmate, a draw, promotion, castling
function moveFx(board, p, info, st, opt) {
  opt = opt || {};
  const chk = p.inCheck(), k = p.ks[p.side], att = chk ? p.attackers(k, p.side ^ 1) : [], big = opt.big !== false, lv = fxLv();
  if (st && st.reason == 'mate') {
    board.checkFx(k, att, true);
    if (opt.sound !== false) { AU.mate(); setTimeout(() => AU.say(T('vMate')), 700); }
    if (big) setTimeout(() => bigFx(T('fxMate'), 'mate'), 300);
  } else if (chk) {
    board.checkFx(k, att, false);
    if (opt.sound !== false) { AU.check(); AU.say(T('vCheck')); }
    if (big) bigFx(T('fxCheck'));
  } else if (st) {
    if (big) bigFx(T(st.reason == 'stale' ? 'fxStale' : 'fxDraw'), 'soft');
    if (st.reason == 'stale' && opt.sound !== false) AU.say(T('vStale'));
  } else if (big && info.promo) bigFx(T('fxPromo'), 'gold');
  else if (big && lv > 1 && info.castle) bigFx(T('fxCastle'), 'gold');
  else if (big && lv > 1 && info.ep) bigFx(T('fxEp'), 'gold');
}
// a move lands on the game board (mine, the computer's, or one that came over the network)
function playMove(m, byHuman) {
  const p = G.pos, info = moveInfo(p, m), n = G.moves.length;
  G.moves.push(info.uci); G.sel = -1; G.hint = '';
  p.fromMoves(G.moves);
  const st = p.status();
  if (st) G.over = !isNet() || G.over;
  const t = renderGame(true, info), tok = G.token;
  G.animEnd = Date.now() + t + (info.cap ? 380 : 120);
  setTimeout(() => { if (tok == G.token && !G.ex) moveFx(gb, p, info, st); }, t + 20);
  if (isAi()) {
    if (info.cap) { if (byHuman) setTimeout(() => say(pick(T('sayLost')), 'sad'), t + 200); else setTimeout(() => say(pick(T('sayTook')), 'happy'), t + 200); }
    else if (!byHuman && p.inCheck() && !st) setTimeout(() => say(T('sayCheck'), 'happy'), t + 200);
    else if (!byHuman && info.promo) setTimeout(() => say(T('sayPromo'), 'happy'), t + 200);
  }
  if (isNet()) { if (byHuman) S.move(info.uci, n); return; }
  saveCurrent();
  if (st) { G.over = true; G.thinking = false; renderGame(false); setTimeout(() => finish(st), t + (st.reason == 'mate' ? 1500 : 900)); return; }
  if (isPvp() && DB.settings.flipEach) setTimeout(() => { if (tok == G.token && !G.over && !G.ex) { gb.spinFlip(bottomSide() == 1); setTimeout(() => { setPlates(); renderGame(false); }, 540); } }, t + 260);
  if (byHuman && isAi()) aiTurn();
}
function aiTurn() {
  if (G.over || !isAi()) return;
  const tok = ++G.token, t0 = Date.now();
  G.thinking = true; $('opAva').classList.add('think'); renderGame(false);
  const lv = G.level;
  const bubbleT = setTimeout(() => { if (G.token == tok && G.thinking) say(T(lv >= 4 ? 'sayThinkLong' : 'sayThink')); }, 1100);
  Eng.ai(G.moves.slice(), lv).then(r => {
    if (tok != G.token || G.over) return;
    const minWait = lv <= 1 ? 700 : lv <= 3 ? 550 : 300;
    const wait = Math.max(0, minWait - (Date.now() - t0), G.animEnd - Date.now() + 120);
    setTimeout(() => {
      if (tok != G.token) return;
      clearTimeout(bubbleT); G.thinking = false; $('opAva').classList.remove('think');
      const m = r && r.mv ? G.pos.parseUci(r.mv) : 0;
      if (!m) { renderGame(false); return; }
      playMove(m, false);
    }, wait);
  });
}
function addHistory(rec) { DB.history = DB.history.filter(h => h.id != rec.id); DB.history.unshift(rec); DB.history = DB.history.slice(0, 40); }
function finish(end) {
  G.over = true; G.thinking = false; Eng.cancel(); G.token++; exClose();
  $('opAva').classList.remove('think');
  let result;
  if (isPvp()) result = end.winner == -1 ? 'draw' : 'done';
  else {
    result = end.winner == -1 ? 'draw' : end.winner == G.side ? 'win' : 'loss';
    const k = String(G.level), st = DB.stats[k] || { w: 0, d: 0, l: 0 }; st[result == 'win' ? 'w' : result == 'loss' ? 'l' : 'd']++; DB.stats[k] = st;
  }
  const rec = { id: G.id, t: Date.now(), mode: G.mode, level: G.level, side: G.side, moves: G.moves.slice(), base: G.base, result, winner: end.winner, reason: end.reason, hints: G.hints, undos: G.undos };
  addHistory(rec); G.rec = rec;
  DB.current = null; save();
  renderGame(false);
  endSounds(rec);
  setTimeout(() => showResult(rec), 700);
}
function endSounds(rec) {
  const mate = rec.reason == 'mate';
  if (rec.result == 'win' || (rec.mode == 'pvp' && rec.winner != -1)) setTimeout(confetti, 500);
  if (rec.mode == 'pvp') { AU.win(); AU.say(rec.winner == -1 ? T('resDraw') : T('sideWon', { s: SIDE(rec.winner) })); }
  else if (rec.result == 'win') { AU.win(); AU.say(T(mate ? 'vWinMate' : 'vWin')); say(T('sayYouWon'), 'sad'); }
  else if (rec.result == 'loss') { AU.lose(); say(T('sayIWon'), 'happy'); }
  else { AU.start(); AU.say(T('resDraw')); say(T('sayDraw')); }
}
let resMoodT = 0;
function showResult(rec) {
  const net = rec.mode == 'net', pvp = rec.mode == 'pvp', n = T('nRounds', { n: rounds(rec.moves.length) });
  let word, cls, line, extra = '';
  if (pvp) {
    word = rec.winner == -1 ? T('stDraw') : T(rec.winner == 0 ? 'stWhite' : 'stBlack'); cls = rec.winner == -1 ? 'draw' : rec.winner == 0 ? 'win' : 'ink';
    line = `${winTxt(rec.winner)} · ${reasonTxt(rec.reason)} · ${n}`;
  } else {
    word = T(rec.result == 'win' ? 'stWin' : rec.result == 'loss' ? 'stLoss' : 'stDraw'); cls = rec.result;
    const who = net ? esc(rec.opp && rec.opp.name || '') : `${esc(lvWho(rec.level))} (${lvName(rec.level)})`;
    line = `${T('vsWho', { n: who })} · ${reasonTxt(rec.reason)} · ${n}`;
    if (!net) { const st = statOf(rec.level); extra = `<div class="res-rec">${T('resRec', { w: st.w, d: st.d, l: st.l })}</div>`; }
  }
  // the face next to the stamp: the computer sulks when it loses; a friend's avatar just sits there
  const mood = pvp ? 'happy' : net ? '' : rec.result == 'win' ? 'sad' : rec.result == 'loss' ? 'happy' : '';
  const face = pvp ? mascot(rec.winner == 1 ? 1 : 0) : net ? avSvg(rec.opp && rec.opp.av) : AVA.level(rec.level);
  sheet(`<div class="result"><div class="res-head"><div class="stamp ${cls}">${word}</div><div class="avatar ${mood}" id="resAva"><span>${face}</span></div></div>
    <div class="res-line">${line}</div>${extra}<div id="resNet"></div></div>
    <div id="resFoot"></div>`, { id: 'result', lock: true });
  clearInterval(resMoodT);
  if (mood) resMoodT = setInterval(() => { const ra = $('resAva'); if (!ra) { clearInterval(resMoodT); return; } ra.classList.remove(mood); ra.offsetWidth; ra.classList.add(mood); }, 2200);
  resultFoot(rec);
}
function resultFoot(rec) {
  const f = $('resFoot'); if (!f || sheetOn != 'result') return;
  const net = rec.mode == 'net' && S;
  let h = '';
  if (net) {
    const r = S.room, me = S.me, o = r.p[1 - me], sc = r.score;
    $('resNet').innerHTML = `<div class="res-score"><span>${sc[me]}<small>${T('you')}</small></span><span>:</span><span>${sc[1 - me]}<small>${esc(o && o.name || '')}</small></span>${sc[2] ? `<span>${sc[2]}<small>${T('recD')}</small></span>` : ''}</div>
      <div class="res-wait">${!o || o.gone ? T('oppLeft') : o.on === false ? T('oppOffline') : r.ready[me] ? T('waitRematch') : r.ready[1 - me] ? T('oppWantsMore', { n: esc(o.name) }) : ''}</div>`;
    const gone = !o || o.gone, can = gone ? S.isHost && !S.dead : !!r.over && r.gid == rec.id && !r.ready[me] && !S.dead;
    h += `<div class="btns"><button class="btn gold" id="resAgain" ${can ? '' : 'disabled'}>${T(gone && S.isHost ? 'backRoom' : 'rematch')}</button></div>
      <div class="btns" style="margin-top:8px"><button class="btn glass" id="resRv">${T('review')}</button><button class="btn glass" id="resPeek">${T('peek')}</button><button class="btn glass" id="resHome">${T('leaveRoom')}</button></div>`;
  } else {
    h += `<div class="btns"><button class="btn gold" id="resRv">${T('review')}</button></div>
      <div class="btns" style="margin-top:8px"><button class="btn glass" id="resAgain">${T('again')}</button><button class="btn glass" id="resPeek">${T('peek')}</button><button class="btn glass" id="resHome">${T('backLobby')}</button></div>`;
  }
  if (IN_WX) h += `<button class="mini-btn alt" id="resCode" style="width:100%">${T('wxBackup')}</button>`;
  f.innerHTML = h;
  $('resRv').onclick = () => { closeSheet(); openReview(rec); };
  $('resPeek').onclick = () => closeSheet();
  $('resAgain').onclick = () => { AU.select(); if (net) { const o = S.room.p[1 - S.me]; if ((!o || o.gone) && S.reopen) S.reopen(); else S.ready(); } else { closeSheet(); startGame({ mode: rec.mode, level: rec.level, side: rec.side, moves: [] }); } };
  $('resHome').onclick = () => { if (net) leaveRoom(true); else { closeSheet(); goHome(); } };
  const cb = $('resCode'); if (cb) cb.onclick = () => openCode();
}
function goHome() {
  exClose(); Eng.cancel(); G.token++; R.token++; X.token++; G.thinking = false; $('opAva').classList.remove('think');
  closeSheet(); renderHome(); show('lobby');
}
$('tUndo').onclick = () => {
  if (G.over) return;
  if (isNet()) { S.ask('undo'); return; }
  if (G.moves.length <= G.base) return;
  if (G.thinking) { Eng.cancel(); G.token++; G.thinking = false; $('opAva').classList.remove('think'); }
  G.token++;
  if (isPvp()) G.moves.pop();
  else while (G.moves.length > G.base) { const mover = (G.moves.length - 1) % 2; G.moves.pop(); if (mover == G.side) break; }
  G.pos.fromMoves(G.moves); G.sel = -1; G.hint = ''; G.undos++;
  if (isPvp() && DB.settings.flipEach && gb.flip != (bottomSide() == 1)) { gb.setFlip(bottomSide() == 1); setPlates(); }
  renderGame(true); AU.move(); saveCurrent();
  say(T('sayUndo'), 'happy');
  if (isAi() && G.pos.side != G.side) aiTurn();
};
$('tDraw').onclick = () => { if (!G.over && isNet()) confirmBox(T('drawQ'), '', T('offerDraw'), () => S.ask('draw'), 'gold'); };
$('tResign').onclick = () => {
  if (G.over) { if (G.rec) showResult(G.rec); return; }
  if (isNet()) confirmBox(T('resignQ'), '', T('resign'), () => S.resign());
  else if (isPvp()) { const sd = G.pos.side; confirmBox(T('resignSideQ', { s: SIDE(sd) }), '', T('resign'), () => finish({ winner: 1 - sd, reason: 'resign' })); }
  else confirmBox(T('resignQ'), T('resignSub'), T('resign'), () => finish({ winner: 1 - G.side, reason: 'resign' }));
};

// ---- trying moves out on the same board: both sides are yours to move, the real game comes back on exit ----
$('tExplore').onclick = () => {
  if (G.thinking) { Eng.cancel(); G.token++; G.thinking = false; $('opAva').classList.remove('think'); }
  G.sel = -1; G.hint = ''; gb.closePromo();
  G.ex = { moves: G.moves.slice(), cur: G.moves.length, base: G.moves.length, sel: -1, timer: 0, pos: new E.Position() };
  $('game').classList.add('exploring');
  $('mainTools').hidden = true; $('exTools').hidden = false; $('exPanel').hidden = false; $('strip').hidden = true;
  say(T('sayExplore'));
  AU.select();
  requestAnimationFrame(() => { sizeGame(); renderEx(false); });
};
function exQuit() {
  if (!G.ex) return;
  exClose(); gb.closePromo();
  gb.setFlip(bottomSide() == 1);
  AU.select();
  requestAnimationFrame(() => { sizeGame(); G.pos.fromMoves(G.moves); renderGame(true); });
  if (!G.over && isAi() && G.pos.side != G.side && !G.pos.status()) setTimeout(aiTurn, 400);
}
function renderEx(animate, info) {
  const X2 = G.ex, p = X2.pos; p.fromMoves(X2.moves.slice(0, X2.cur));
  const t = gb.setPosition(p.b, animate, info);
  gb.marks(gameMarks(p, X2.moves.slice(0, X2.cur), X2.sel, ''));
  renderCaps(p, false);
  const end = p.status(), tried = X2.cur - X2.base;
  gb.turn(end ? '' : p.side == (gb.flip ? 1 : 0) ? 'b' : 't'); $('opDots').hidden = true;
  $('exTurn').textContent = end ? endTxt(end) : T('turnOf', { s: SIDE(p.side) }) + ' · ' + (tried > 0 ? T('exTried', { n: tried }) : tried < 0 ? T('exBackN', { n: -tried }) : T('exReal'));
  renderInfo(X2.moves.slice(0, X2.cur));
  $('eBack').disabled = X2.cur == 0; $('eFwd').disabled = X2.cur >= X2.moves.length; $('eReset').disabled = X2.cur == X2.base && X2.moves.length == X2.base;
  const el = $('exChips');
  const items = lineText(X2.moves.slice(0, X2.base), X2.moves.slice(X2.base));
  if (!items.length) { el.innerHTML = `<span class="ex-wait">${T(X2.cur < X2.base ? 'exLooking' : 'exHelp')}</span>`; return t; }
  el.innerHTML = items.map((x, i) => `<button class="cchip ${X2.base + i + 1 == X2.cur ? 'on' : ''} ${X2.base + i + 1 > X2.cur ? 'dim' : ''}" data-k="${X2.base + i + 1}"><i>${i + 1}</i><b>${x.t}</b></button>`).join('');
  el.querySelectorAll('.cchip').forEach(b => b.onclick = () => { X2.cur = +b.dataset.k; X2.sel = -1; AU.select(); renderEx(true); });
  const on = el.querySelector('.on'); if (on) scrollInto(el, on, true);
  return t;
}
const endTxt = end => (end.winner == -1 ? T('resDraw') : T('sideWon', { s: SIDE(end.winner) })) + ' · ' + reasonTxt(end.reason);
function exPlay(m) {
  const X2 = G.ex, info = moveInfo(X2.pos, m);
  X2.moves = X2.moves.slice(0, X2.cur).concat(info.uci); X2.cur++; X2.sel = -1;
  const t = renderEx(true, info), p = X2.pos, st = p.status(), ex = G.ex;
  setTimeout(() => { if (G.ex === ex) moveFx(gb, p, info, st, { big: false }); }, t + 20);
}
$('eQuit').onclick = exQuit;
$('eBack').onclick = () => { const X2 = G.ex; if (X2 && X2.cur > 0) { X2.cur--; X2.sel = -1; AU.select(); renderEx(true); } };
$('eFwd').onclick = () => { const X2 = G.ex; if (X2 && X2.cur < X2.moves.length) { const m = X2.pos.parseUci(X2.moves[X2.cur]); const info = m ? moveInfo(X2.pos, m) : null; X2.cur++; X2.sel = -1; renderEx(true, info); } };
$('eReset').onclick = () => { const X2 = G.ex; if (!X2) return; X2.moves = G.moves.slice(); X2.base = X2.cur = G.moves.length; X2.sel = -1; AU.select(); renderEx(true); toast(T('exResetDone')); };
$('eFlip').onclick = () => { gb.spinFlip(!gb.flip); AU.select(); };

// ---- hints ----
$('tHint').onclick = () => {
  if (!canMove() || isNet()) return;
  const tok = G.token; toast(T('hintWait'), 1600);
  $('tHint').disabled = true;
  Eng.analyze(G.moves.slice(), 2200).then(r => {
    if (tok != G.token || G.over || G.ex || !r || !r.mv) { if (!G.ex) renderGame(false); return; }
    G.hint = r.mv; G.hints++; saveCurrent();
    const m = realMate(r.vl);
    toast(T('hintIs', { m: `<b>${sanHTML(sanOf(G.pos, r.mv))}</b>` }) + (m > 0 ? ` · <b>${mateTxt(m)}</b>` : ''), m > 0 ? 3600 : 2800); renderGame(false);
    if (m > 0) AU.ping();
  });
};

// ---- menu and chat ----
$('btnMenu').onclick = () => showMenu();
function showMenu() {
  const net = isNet(), pvp = isPvp();
  let h = head(T('hMenu'));
  if (net) h += `<div class="list" style="margin-bottom:8px"><div class="item"><span class="grow">${T('roomChip', { c: esc(S.code) })}</span><button class="btn glass xs" id="mInv"><svg class="ic" viewBox="0 0 24 24"><use href="#i-share"/></svg>${T('share')}</button></div></div>`;
  h += `<div class="list" style="margin-bottom:8px">`;
  if (!net) h += `<button class="item" id="mNew"><svg class="ic" viewBox="0 0 24 24"><use href="#i-reset"/></svg><span class="grow">${T('restart')}<small>${T(pvp ? 'restartSubPvp' : 'restartSub')}</small></span></button>`;
  h += `<button class="item" id="mRules"><svg class="ic" viewBox="0 0 24 24"><use href="#i-rule"/></svg><span class="grow">${T('rules')}</span></button>`;
  h += `<button class="item" data-fb="menu"><svg class="ic" viewBox="0 0 24 24"><use href="#i-fb"/></svg><span class="grow">${T('feedback')}<small>${T('feedbackSub')}</small></span></button>`;
  if (pvp) h += toggleHTML('flipEach', T('flipEach'), T('flipEachSub'), DB.settings.flipEach);
  h += `</div>${settingsHTML()}<div class="list" style="margin-top:8px">`;
  h += net ? `<button class="item danger" id="mLeave"><svg class="ic" viewBox="0 0 24 24"><use href="#i-door"/></svg><span class="grow">${T('leaveRoom')}<small>${T(S.isHost ? 'leaveSubHost' : 'leaveSub')}</small></span></button>`
    : `<button class="item" id="mLeave"><svg class="ic" viewBox="0 0 24 24"><use href="#i-home"/></svg><span class="grow">${T('backLobby')}<small>${T('backLobbySub')}</small></span></button>`;
  h += `</div>`;
  const sh = sheet(h, { id: 'menu' });
  bindSettings(sh, showMenu);
  const ft = sh.querySelector('[data-tog="flipEach"]');
  if (ft) ft.addEventListener('click', () => { if (isPvp() && !G.ex) { gb.spinFlip(bottomSide() == 1); setTimeout(() => { setPlates(); renderGame(false); }, 540); } });
  const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
  on('mInv', () => invite(S.code, true));
  on('mRules', () => showRules());
  on('mNew', () => { const go = () => { closeSheet(); startGame({ mode: G.mode, level: G.level, side: G.side, moves: [] }); };
    if (!G.over && G.moves.length > 2) confirmBox(T('restart'), T(pvp ? 'restartQPvp' : 'restartQ'), T('restart'), go); else go(); });
  on('mLeave', () => { if (net) leaveRoom(); else goHome(); });
}
const EMOS = ['😂', '😭', '😡', '😎', '🤔', '👍', '🙏', '👏', '🔥', '😱', '🤡', '🥳'];
$('btnChat').onclick = () => {
  if (!isNet()) return;
  let h = head(T('hChat'));
  h += `<div class="emos">${EMOS.map(e => `<button data-e="${e}">${e}</button>`).join('')}</div>`;
  h += `<div class="phr">${T('phrases').map(p => `<button data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>`;
  h += `<div class="code-row chatrow"><input class="inp" id="chatIn" maxlength="40" placeholder="${esc(T('chatPh'))}" autocomplete="off"><button class="btn gold" id="chatGo">${T('send')}</button></div>`;
  const sh = sheet(h, { id: 'chat' });
  sh.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { S.chat({ emo: b.dataset.e }); closeSheet(); });
  sh.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { S.chat({ text: b.dataset.p }); closeSheet(); });
  const go = () => { const t = $('chatIn').value.trim(); if (t) { S.chat({ text: t }); closeSheet(); } };
  $('chatGo').onclick = go;
  $('chatIn').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
};
