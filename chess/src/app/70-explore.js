// ===== explore: a free board with the engine's best moves, opened from a review position =====
const xb = Board($('xBoard'), 1);
const X = { moves: [], cur: 0, sel: -1, flip: false, token: 0, step: 0, live: true, cands: null, memo: new Map(), pos: new E.Position(), thinking: false, timer: 0, from: 'lobby' };
function sizeExplore() { sizeSplit('explore', xb); }
// moves: a game (only the legal start of it is kept); cur: how many of them are on the board, the rest can be stepped forward again
function openExplore(moves, cur, flip, from) {
  Eng.cancel(); G.token++; R.token++; LX.gen++; LX.cache = {};
  X.from = from || 'lobby';
  $('xBackTx').textContent = T(X.from == 'review' ? 'backReview' : 'back');
  $('xPlay').hidden = !!S;
  const p = new E.Position(), n = p.fromMoves(moves || []);
  X.moves = (moves || []).slice(0, n); X.cur = Math.min(cur != null ? cur : n, n); X.sel = -1; X.cands = null; X.thinking = false;
  if (flip != null) X.flip = !!flip;
  show('explore'); $('explore').scrollTop = 0;
  xb.clear(); xb.setFlip(X.flip);
  requestAnimationFrame(() => { sizeExplore(); renderExplore(false); });
}
const xBase = () => X.moves.slice(0, X.cur);
// returns how long until the moving piece lands; keepCands: same position, only the marks or panels change
function renderExplore(animate, keepCands, info) {
  const p = X.pos, base = xBase(); p.fromMoves(base);
  if (!keepCands) {
    X.step++;
    X.cands = X.live ? X.memo.get(base.join(' ')) || null : null;
    if (!X.cands) scheduleAnalysis(); else { clearTimeout(X.timer); X.token++; }
  }
  const t = xb.setPosition(p.b, animate, info);
  const last = base[base.length - 1], st = p.status();
  const m = { sel: X.sel, check: p.inCheck() ? p.ks[p.side] : -1, last: last ? [uFrom(last), uTo(last)] : null };
  if (X.sel >= 0) m.dots = dotsOf(p, X.sel);
  // the engine's first three choices: the best one green on top, the others thinner and dashed
  if (X.live && X.cands && X.cands.lines.length && !st)
    m.arrows = X.cands.lines.slice(0, 3).map((l, i) => ({ from: uFrom(l.mv), to: uTo(l.mv), color: i == 0 ? 'green' : 'blue', op: i == 0 ? .9 : .5, thin: i > 0, dash: i > 0 })).reverse();
  xb.marks(m);
  xb.turn(st ? '' : p.side == (xb.flip ? 1 : 0) ? 'b' : 't');
  $('xTurn').textContent = st ? endTxt(st) : T('turnOf', { s: SIDE(p.side) }) + ' · ' + T('moveN', { n: fullMove(X.cur) });
  $('xTitle').textContent = T('explore');
  const o = openingOf(base);
  $('xOpen').innerHTML = o ? `${T('openingLbl')} · <b>${esc(openName(o))}</b>` : '';
  $('xOpen').hidden = !o;
  $('xPrev').disabled = X.cur == 0; $('xFirst').disabled = X.cur == 0; $('xNext').disabled = X.cur >= X.moves.length;
  $('xAi').disabled = !!st || X.thinking;
  $('xLive').querySelector('.sw').classList.toggle('on', X.live);
  renderXMoves();
  renderCands();
  return t;
}
function renderXMoves() {
  const el = $('xMoves'), cells = moveCells(X.moves, X.cur - 1);
  let h = '';
  cells.forEach(c => {
    if (!c.b) h += `<span class="no">${c.j / 2 + 1}.</span>`;
    h += `<button class="${c.b ? 'b' : ''}${c.cur ? ' cur' : ''}${c.j >= X.cur ? ' later' : ''}" data-k="${c.j + 1}">${sanHTML(c.s)}</button>`;
  });
  if (cells.length % 2 == 1) h += '<span></span>';
  el.innerHTML = h || `<p class="note" style="grid-column:1/4">${T('xEmpty')}</p>`;
  $('xMovesH').textContent = T(X.moves.length > X.cur ? 'xMovesRedo' : 'tabMoves');
  el.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => xGoto(+b.dataset.k));
  const cur = el.querySelector('.cur'); if (cur) scrollInto(isWide() ? el.closest('.panel') || el : el, cur);
}
function renderCands() {
  const el = $('xCands'), p = X.pos, st = p.status();
  if (st) { el.innerHTML = ''; setEvalOver('x', st.reason, p.side); return; }
  if (!X.live) { el.innerHTML = `<p class="note">${T('liveOff')}</p>`; setEval('x', null); return; }
  if (!X.cands || !X.cands.lines.length) { el.innerHTML = `<p class="note">${T('engThinking')}</p>`; return; }
  const sd = p.side, base = xBase(), lines = X.cands.lines.slice(0, 3);
  const rw = l => sd == 0 ? entW(l) : 1 - entW(l);
  setEval('x', rw(lines[0]), sd == 0 ? lines[0].vl : -lines[0].vl);
  const upd = () => { if (!$('explore').hidden && X.cands) renderCands(); };
  el.innerHTML = `<div class="ana-top" style="margin-bottom:2px"><span class="note dim">${T('candHead', { n: LINE_MOVES })}</span>${pvModeHtml(SIDE(sd))}</div>` + lines.map((l, i) => {
    const e = lineEntry('x' + base.join(',') + ':' + l.mv, base, l.pv, upd);
    const first = lineText(base, [l.mv])[0], rs = sd == 0 ? l.vl : -l.vl, mt = realMate(l.vl);
    return `<div class="cand" data-i="${i}" role="button" tabindex="0"><span class="rk">${i + 1}</span><span class="mv">${first ? first.t : '—'} ${mateTag(mt)}</span>
      <span class="sc">${mt ? `<b style="color:#ff9c8f">${fmtScore(rs)}</b>` : `<b>${fmtScore(rs)}</b><br>${T('whiteRate')} ${pctTxt(rw(l))}`}</span>
      <span class="line">${lineHtml(e, { skipFirst: true })}</span></div>`;
  }).join('');
  // a move in a line jumps there on the board; the card itself plays its first move
  bindLines(el, (e, k) => { X.moves = e.base.concat(e.line.slice(0, k)); X.cur = X.moves.length; X.sel = -1; AU.select(); renderExplore(true); });
  el.querySelectorAll('.cand').forEach(b => {
    const go = () => { const l = X.cands && X.cands.lines[+b.dataset.i], m = l && X.pos.parseUci(l.mv); if (m) xPlay(m); };
    b.onclick = go; b.onkeydown = ev => { if (ev.key == 'Enter' || ev.key == ' ') { ev.preventDefault(); go(); } };
  });
}
function scheduleAnalysis() {
  clearTimeout(X.timer);
  const tok = ++X.token;
  if (!X.live || X.pos.status()) return;
  const base = xBase(), key = base.join(' ');
  X.timer = setTimeout(() => {
    // the engine works one request at a time: lines still being worked out for an earlier position would hold this one up
    if (Object.keys(Bridge.pending).length) { Eng.cancel(); LX.gen++; LX.cache = {}; }
    Eng.multi(base, 1200, 3).then(r => {
      if (!r || !r.lines.length) return;
      if (X.memo.size > 300) X.memo.clear();
      X.memo.set(key, r);
      if (tok != X.token || $('explore').hidden) return;
      X.cands = r; renderExplore(false, true);
    });
  }, 220);
}
// a move, with its sound and effects
function xPlay(m) {
  const info = moveInfo(X.pos, m);
  X.moves = xBase().concat(info.uci); X.cur++; X.sel = -1;
  xLand(renderExplore(true, false, info), info);
}
function xLand(t, info) {
  const step = X.step, p = posAt(xBase()), st = p && p.status();
  if (p) setTimeout(() => { if (step == X.step && !$('explore').hidden) moveFx(xb, p, info, st, { big: false }); }, t + 20);
}
function xGoto(k) {
  k = clamp(k, 0, X.moves.length); if (k == X.cur) return;
  if (k == X.cur + 1) { $('xNext').click(); return; }
  X.cur = k; X.sel = -1; AU.select(); renderExplore(true);
}
function xTry(from, to) {
  const p = X.pos, step = X.step;
  if (p.isPromotion(from, to)) {
    xb.peek(from, to);
    xb.promo(to, p.side, t => {
      if (step != X.step || $('explore').hidden) return;
      if (!t) { xb.replace(); xb.ctl.select(-1); return; }
      const m = p.find(from, to, t); if (m) xPlay(m);
    });
    return;
  }
  const m = p.find(from, to); if (m) xPlay(m);
}
// both sides are the player's to move
xb.ctl = {
  can(sq) { const p = X.pos, pc = p.b[sq]; return !!pc && sideOf(pc) == p.side && !p.status(); },
  sel() { return X.sel; },
  select(sq) { X.sel = sq; renderExplore(false, true); if (sq >= 0) AU.select(); },
  dests(from) { return destsOf(X.pos, from); },
  move(from, to) { xTry(from, to); },
  other(sq) {
    const p = X.pos, pc = p.b[sq];
    if (p.status()) return;
    if (X.sel >= 0) {
      const buf = [], n = p.gen(buf, true); let pseudo = false;
      for (let i = 0; i < n; i++) if (FROM(buf[i]) == X.sel && TO(buf[i]) == sq) pseudo = true;
      if (pseudo) { toast(T(p.inCheck() ? 'inCheckNow' : 'selfCheck')); AU.bad(); xb.nope(X.sel); }
      this.select(-1); return;
    }
    if (pc && sideOf(pc) != p.side) toast(T('turnOf', { s: SIDE(p.side) }));
  }
};
$('xPrev').onclick = () => { if (X.cur > 0) { X.cur--; X.sel = -1; AU.select(); renderExplore(true); } };
$('xNext').onclick = () => {
  if (X.cur >= X.moves.length) return;
  const m = X.pos.parseUci(X.moves[X.cur]), info = m ? moveInfo(X.pos, m) : null;
  X.cur++; X.sel = -1;
  const t = renderExplore(true, false, info); if (info) xLand(t, info);
};
$('xFirst').onclick = () => { if (X.cur) { X.cur = 0; X.sel = -1; AU.select(); renderExplore(true); } };
$('xFlip').onclick = () => { X.flip = !X.flip; xb.spinFlip(X.flip); AU.whoosh(); };
$('xLive').onclick = () => { X.live = !X.live; AU.select(); if (!X.live) { clearTimeout(X.timer); X.token++; X.cands = null; renderExplore(false, true); } else renderExplore(false); };
$('xAi').onclick = () => {
  if (X.thinking || X.pos.status()) return;
  const step = X.step, base = xBase();
  X.thinking = true; $('xAi').disabled = true;
  toast(T('engThinking'), 1200);
  Eng.analyze(base, 1500).then(r => {
    X.thinking = false;
    if ($('explore').hidden) return;
    const m = r && r.mv && step == X.step ? X.pos.parseUci(r.mv) : 0;
    if (m) xPlay(m); else renderExplore(false, true);
  });
};
$('xBack').onclick = () => {
  X.token++; clearTimeout(X.timer); X.thinking = false; xb.closePromo();
  if (X.from == 'review' && R.rec) {
    show('review'); requestAnimationFrame(() => { sizeReview(); renderReview(false); });
    runAnalysis(anaMs()); // finishes whatever the review had not analysed yet; analysed positions are skipped
  } else if (S) resumeSession(); else goHome();
};
$('xPlay').onclick = () => {
  const base = xBase(), p = posAt(base);
  if (!p || p.status()) { toast(T('posOver')); return; }
  const lv = DB.settings.level;
  const sh = sheet(head(T('hPlayOn')) + `<p class="note">${T('turnOf', { s: SIDE(p.side) })}</p><div class="list" style="margin-top:12px">
    <button class="item" data-x="me"><div class="avatar"><span>${AVA.level(lv)}</span></div><span class="grow">${T('playAs', { s: SIDE(p.side) })}<small>${T('playVs', { l: lvName(lv) })}</small></span></button>
    <button class="item" data-x="other"><div class="avatar"><span>${AVA.level(lv)}</span></div><span class="grow">${T('playAs', { s: SIDE(1 - p.side) })}<small>${T('playAiFirst')}</small></span></button>
    <button class="item" data-x="pvp"><div class="avatar"><span>${mascot(0)}</span></div><span class="grow">${T('modePvp')}</span></button></div>`, { id: 'playon' });
  const go = o => { closeSheet(); X.token++; clearTimeout(X.timer); startGame(Object.assign({ moves: base }, o)); };
  sh.querySelector('[data-x="me"]').onclick = () => go({ mode: 'ai', level: lv, side: p.side });
  sh.querySelector('[data-x="other"]').onclick = () => go({ mode: 'ai', level: lv, side: 1 - p.side });
  sh.querySelector('[data-x="pvp"]').onclick = () => go({ mode: 'pvp' });
};
