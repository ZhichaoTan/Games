// ===== the game screen: the board, the player plates, the dock (turn rail, die, prompt, buttons), taps and drags, narration, weather and sounds =====
let board = null;
const U = { sel: null, multi: false, pick: -1, sub: null, placeV: 0, busy: 0, busyT: 0, gid: -1, seenN: -1, phaseKey: '', resultShown: -1, plateKey: '', tide: -1, tipC: -1, hold: 0 };
const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const myTurn = (v, room) => !!(v && v.g && !v.g.over && v.g.turn === v.me && !(room && room.paused) && !(v.seats[v.me] && v.seats[v.me].auto));
const turnN = g => (g.ev.slice().reverse().find(e => e.k === 'turn') || {}).n || 0;
const nameOf = (v, s) => (v.seats[s] || {}).name || '';
const kTxt = n => (n === 1 ? T('kPerson') : T('kPeople', { k: n }));
function busyOff() { U.busy = 0; clearTimeout(U.busyT); }

function onView(v, room, force) {
  if (!S) return;
  // bots go by a name from this reader's own language
  for (const p of v.seats) if (p && p.bot && p.bn >= 0) p.name = T('botNames')[p.bn] || p.name;
  S.view = v; S.room = room;
  busyOff();
  if (!room.started || !v.g) { SND.ambient(-1); renderRoom(v, room); return; }
  if ($('game').hidden) { show('game'); overlay(null); }
  if (!board) {
    board = MB.create($('stage'), {
      onTap, canDrag, onDragStart, onDrop, label: k => T('back')[k] || '',
      onZoom: z => { $('btnZoom').innerHTML = `<svg viewBox="0 0 24 24"><use href="#i-${z > 1.02 ? 'zout' : 'zin'}"/></svg>`; hideTip(); },
    });
    // the first game on a phone: say once that the board zooms
    if (innerWidth < 700 && !store.get('cd_ztip')) { store.set('cd_ztip', 1); setTimeout(() => toast(T('zoomHint'), 3600), 3200); }
  }
  if (U.gid !== room.gid) {
    U.gid = room.gid; board.reset(); board.zoomOut();
    U.sel = null; U.pick = -1; U.sub = null; U.seenN = -1; U.resultShown = -1; U.plateKey = ''; U.tide = -1; U.hold = 0;
    $('log').innerHTML = ''; $('stage').classList.remove('storm'); hideTip();
    if (sheetOn === 'result') closeSheet();
  }
  validate(v, room);
  events(v);
  draw();
  if (v.g.over) maybeResults(v, force);
  else if (sheetOn === 'result') closeSheet();
}
function draw() {
  const v = S.view, room = S.room;
  if (!v || !v.g || !board) return;
  board.update(v.g, uiState(v, room));
  plates(v, room);
  topInfo(v, room);
  dock(v, room);
  weather(v);
}
// forget a selection that no longer fits the position
function validate(v, room) {
  const g = v.g, me = v.me;
  const key = g.turn + ':' + g.phase + ':' + (g.place ? g.place.i : '') + ':' + (myTurn(v, room) ? 1 : 0);
  if (key !== U.phaseKey) { U.phaseKey = key; U.sel = null; U.pick = -1; U.sub = null; U.multi = false; }
  if (!myTurn(v, room)) { U.sel = null; U.pick = -1; U.sub = null; return; }
  if (g.place) {
    const vals = g.isl.filter(x => x.s === me && x.st === 'new').map(x => x.v);
    if (!vals.includes(U.placeV)) U.placeV = vals.length ? Math.max(...vals) : 0;
  }
  if (g.phase === 'move' && U.sel) {
    const ms = g.steps > 0 ? MT.steps(g, me) : [];
    if (!ms.some(m => m.p === U.sel.p && m.id === U.sel.id)) { U.sel = null; U.multi = false; }
  }
  if (g.phase === 'sink' && U.pick >= 0 && !MT.sinkable(g).includes(U.pick)) U.pick = -1;
}

// ---------- what the board highlights ----------
function stepKind(g, sel, to) {
  if (g.k[to] === 'H') return 'safe';
  if (sel.p === 'i' && (g.k[to] === 'S' || g.k[to] === 'F')) {
    const b = MT.boatAt(g, to);
    if (!(b && MT.room(g, b))) return 'risk';
  }
  return '';
}
function crTargetsUI(g, ms, id) {
  const c = g.cr.find(x => x.id === id); if (!c) return [];
  const cells = [...new Set(ms.filter(m => m.id === id).map(m => m.to))];
  return cells.map(to => {
    let hit = false;
    if (c.k === 'shark') hit = g.isl.some(x => x.st === 'swim' && x.at === to);
    else if (c.k === 'oct') hit = ms.some(m => m.id === id && m.to === to && m.grab >= 0);
    else hit = g.isl.some(x => x.st === 'land' && x.at === to);
    return { c: to, k: hit ? 'hit' : '' };
  });
}
function uiState(v, room) {
  const g = v.g, me = v.me, ui = {};
  if (!myTurn(v, room)) return ui;
  if (g.place) { ui.place = MT.placeCells(g); return ui; }
  if (g.phase === 'move') {
    if (g.steps > 0) {
      const ms = MT.steps(g, me);
      ui.glow = { i: [...new Set(ms.filter(m => m.p === 'i').map(m => m.id))], b: [...new Set(ms.filter(m => m.p === 'b').map(m => m.id))] };
      if (U.sel) { ui.sel = U.sel; ui.targets = ms.filter(m => m.p === U.sel.p && m.id === U.sel.id).map(m => ({ c: m.to, k: stepKind(g, U.sel, m.to) })); }
    }
  } else if (g.phase === 'sink') { ui.sinkable = MT.sinkable(g); ui.pick = U.pick; }
  else if (g.phase === 'dol') {
    const ms = MT.dolMoves(g);
    ui.glow = { i: [...new Set(ms.map(m => m.id))] };
    if (U.sel) { ui.sel = U.sel; ui.targets = ms.filter(m => m.id === U.sel.id).map(m => ({ c: m.to, k: g.k[m.to] === 'H' ? 'safe' : '' })); }
  } else if (g.phase === 'cr') {
    const ms = MT.crMoves(g);
    if (U.sub && U.sub.kind === 'grab') {
      ui.sel = { p: 'c', id: U.sub.id };
      ui.glow = { b: ms.filter(m => m.id === U.sub.id && m.to === U.sub.to && m.grab >= 0).map(m => m.grab) };
      ui.targets = [{ c: U.sub.to, k: 'hit' }];
    } else if (U.sub && U.sub.kind === 'push') {
      ui.sel = { p: 'c', id: U.sub.id };
      ui.targets = ms.filter(m => m.id === U.sub.id && m.to === U.sub.to && m.push >= 0).map(m => ({ c: m.push, k: 'hit' }));
    } else {
      ui.glow = { c: [...new Set(ms.map(m => m.id))] };
      if (U.sel) { ui.sel = U.sel; ui.targets = crTargetsUI(g, ms, U.sel.id); }
    }
  }
  return ui;
}

// ---------- taps and drags on the board ----------
// send a move: true when it went through (at once on the host's device, on its way for a guest)
function send(a) {
  if (!S || !a) return false;
  const r = S.act(a);
  if (r === 'sent') { U.busy = Date.now(); clearTimeout(U.busyT); U.busyT = setTimeout(busyOff, 1500); return true; }
  if (r !== 'ok') { draw(); return false; }
  return true;
}
// pick up one of the pieces in a hex (tap again for the next one); false when there is nothing there to pick up
function pickFrom(cands) {
  if (!cands.length) { if (U.sel) { U.sel = null; U.multi = false; draw(); return true; } return false; }
  const i = U.sel ? cands.findIndex(x => x.p === U.sel.p && x.id === U.sel.id) : -1;
  if (i >= 0 && cands.length === 1) { U.sel = null; U.multi = false; SND.play('tap'); draw(); return true; }   // tap it again to put it down
  U.sel = cands[(i + 1) % cands.length];
  U.multi = cands.length > 1;
  SND.play('sel'); draw();
  return true;
}
// what you can pick up in a hex on your turn: the boat first, then your people in it, on the tile, in the water
function moveCands(g, me, ms, c) {
  const has = (p, id) => ms.some(m => m.p === p && m.id === id);
  const out = [];
  for (const b of g.boats) if (b.at === c && has('b', b.id)) out.push({ p: 'b', id: b.id, o: b.dock ? 4 : 0, v: 0 });   // a boat tied up at a lighthouse can be rowed back out
  for (const x of g.isl) {
    if (x.s !== me || !has('i', x.id)) continue;
    const at = x.st === 'boat' ? (MT.boatById(g, x.b) || {}).at : x.at;
    if (at === c) out.push({ p: 'i', id: x.id, o: x.st === 'boat' ? 1 : x.st === 'land' ? 2 : 3, v: x.v });
  }
  out.sort((a, b) => a.o - b.o || b.v - a.v || a.id - b.id);
  return out.map(x => ({ p: x.p, id: x.id }));
}
// the pieces in a hex that can be picked up now, whatever the phase
function candsAt(c) {
  const v = S && S.view, room = S && S.room;
  if (!v || !v.g || !myTurn(v, room) || U.busy) return [];
  const g = v.g, me = v.me;
  if (g.place) return [];
  if (g.phase === 'move') return g.steps > 0 ? moveCands(g, me, MT.steps(g, me), c) : [];
  if (g.phase === 'dol') return [...new Set(MT.dolMoves(g).filter(m => (g.isl.find(x => x.id === m.id) || {}).at === c).map(m => m.id))].map(id => ({ p: 'i', id }));
  if (g.phase === 'cr' && !U.sub) return [...new Set(MT.crMoves(g).filter(m => (g.cr.find(x => x.id === m.id) || {}).at === c).map(m => m.id))].map(id => ({ p: 'c', id }));
  return [];
}
// a tap on the board. Returns 'sent' when it made a move.
function onTap(c) {
  const v = S && S.view, room = S && S.room;
  const bn = $('banner'); if (bn.classList.contains('on')) bn.classList.add('out');
  const tipWas = hideTip() ? U.tipC : -2;
  if (!v || !v.g) return;
  if (c < 0) { if (U.sel && !U.sub) { U.sel = null; U.multi = false; draw(); } return; }
  // a tap that does nothing in the game says what is there (tap the same place again to put the note away)
  const look = () => { if (tipWas !== c) inspect(c); };
  if (!myTurn(v, room) || U.busy) { look(); return; }
  const g = v.g, me = v.me;
  if (g.place) {
    if (!MT.placeCells(g).includes(c)) { look(); return; }
    return send(MT.placeKind(g) === 'isl' ? { k: 'place', v: U.placeV, at: c } : { k: 'boat', at: c }) ? 'sent' : undefined;
  }
  if (g.phase === 'move') {
    if (g.steps <= 0) { look(); return; }
    const ms = MT.steps(g, me);
    if (U.sel) { const m = ms.find(x => x.p === U.sel.p && x.id === U.sel.id && x.to === c); if (m) return send(m) ? 'sent' : undefined; }
    if (!pickFrom(moveCands(g, me, ms, c))) look();
    return;
  }
  if (g.phase === 'sink') {
    const L = MT.sinkable(g);
    if (!L.includes(c)) { if (U.pick >= 0) { U.pick = -1; draw(); } else look(); return; }
    if (U.pick === c) return send({ k: 'sink', at: c }) ? 'sent' : undefined;
    U.pick = c; SND.play('sel'); draw();
    return;
  }
  if (g.phase === 'dol') {
    const ms = MT.dolMoves(g);
    if (U.sel) { const m = ms.find(x => x.id === U.sel.id && x.to === c); if (m) return send(m) ? 'sent' : undefined; }
    if (!pickFrom(candsAt(c))) look();
    return;
  }
  if (g.phase === 'cr') {
    const ms = MT.crMoves(g);
    if (U.sub) {
      let m = null;
      if (U.sub.kind === 'grab') m = ms.find(x => x.id === U.sub.id && x.to === U.sub.to && x.grab >= 0 && (MT.boatById(g, x.grab) || {}).at === c);
      else m = ms.find(x => x.id === U.sub.id && x.to === U.sub.to && x.push === c);
      return m && send(m) ? 'sent' : undefined;
    }
    if (U.sel) {
      const opts = ms.filter(x => x.id === U.sel.id && x.to === c);
      if (opts.length) {
        const cr = g.cr.find(x => x.id === U.sel.id);
        if (cr.k === 'oct' && opts.some(x => x.grab >= 0)) { U.sub = { kind: 'grab', id: cr.id, to: c }; SND.play('sel'); draw(); return; }
        if (cr.k === 'crab' && opts.some(x => x.push >= 0)) {
          const ps = opts.filter(x => x.push >= 0);
          if (ps.length === 1) return send(ps[0]) ? 'sent' : undefined;
          U.sub = { kind: 'push', id: cr.id, to: c }; SND.play('sel'); draw(); return;
        }
        return send(opts.find(x => !(x.grab >= 0) && !(x.push >= 0)) || opts[0]) ? 'sent' : undefined;
      }
    }
    if (!pickFrom(candsAt(c))) look();
  }
}
// dragging: press a piece you can move and pull it to where it should go
function canDrag(c) {
  const cs = candsAt(c); if (!cs.length) return null;
  return (U.sel && cs.find(x => x.p === U.sel.p && x.id === U.sel.id)) || cs[0];   // the one already picked up here, else the first a tap would give
}
function onDragStart(c, cand) {
  U.sel = cand; U.multi = candsAt(c).length > 1;
  hideTip(); SND.play('pick'); draw();
  return (uiState(S.view, S.room).targets || []).map(t => t.c);
}
function onDrop(c) { const r = onTap(c) === 'sent'; if (r) SND.play('drop'); return r; }
$('btnZoom').onclick = () => { if (!board) return; if (board.zoom > 1.02) board.zoomOut(); else board.zoomIn(); SND.play('tap'); };

// ---------- notes that point at things ----------
let tipT = 0;
function showTip(x, y, html, o) {
  o = o || {};
  const t = $('tip');
  t.innerHTML = html; t.className = '';
  const w = t.offsetWidth, h = t.offsetHeight, pad = 8;
  const below = o.below || y - h - 14 < pad;
  const left = clamp(x - w / 2, pad, innerWidth - w - pad);
  t.style.left = left + 'px';
  t.style.top = clamp(below ? y + 12 : y - h - 12, pad, innerHeight - h - pad) + 'px';
  t.style.setProperty('--ax', clamp(x - left, 14, w - 14) + 'px');
  t.className = 'on' + (below ? ' below' : '');
  clearTimeout(tipT); tipT = setTimeout(hideTip, o.ms || 3600);
}
function hideTip() { const t = $('tip'); if (!t.classList.contains('on')) return false; t.classList.remove('on'); clearTimeout(tipT); return true; }
const tipHead = (pic, title) => `<div class="tt">${pic || ''}<span>${esc(title)}</span></div>`;
// what is in a hex, in a sentence or two
function inspect(c) {
  const v = S && S.view, g = v && v.g; if (!g || !board || c < 0) return;
  const cr = g.cr.find(x => x.at === c);
  const boat = g.boats.find(b => b.at === c && !b.dock);
  let h = '';
  if (cr) h = tipHead(A.piece(cr.k), T('cr')[cr.k]) + `<div>${esc(T('rCr')[cr.k])}</div>`;
  else if (boat) {
    const st = MT.steerers(g, boat);
    h = tipHead(A.piece('boat'), T('iBoatT')) + `<div>${esc(T('iBoat'))}</div><div><b>${esc(st ? T('iRow', { n: st.map(s => nameOf(v, s)).join(I18.lang === 'zh' ? '、' : ', ') }) : T('iRowAny'))}</b></div>`;
  } else if (g.k[c] === 'H') h = tipHead(A.piece('lh'), T('iLhT')) + `<div>${esc(T('iLh'))}</div>`;
  else if (g.k[c] === 'F') h = tipHead(A.piece('reef'), T('back').reef) + `<div>${esc(T('rBacks').reef)}</div>`;
  else if (g.k[c] === 'L') {
    const el = g.el[c], t = MT.tide(g), can = MT.sinkable(g).includes(c);
    h = tipHead(A.swatch(el), T('elC')[el]) + `<div>${esc(can ? T('iSinkNow') : el > t ? T('iEl')[el] : T('iInland'))}</div>`;
  } else if (g.isl.some(x => x.st === 'swim' && x.at === c)) h = tipHead(A.piece('swim', (g.isl.find(x => x.st === 'swim' && x.at === c) || {}).s || 0), T('iSwimT')) + `<div>${esc(T('iSwim'))}</div>`;
  if (!h) return;
  const p = board.clientXY(c);
  U.tipC = c;
  showTip(p.x, p.y - 14, h);
}

// ---------- the player plates ----------
const itemSvg = k => k === 'buoy' ? `<svg viewBox="-6.5 -6.5 13 13">${A.buoy()}</svg>` : `<svg viewBox="-7 -6.5 14 13">${A.wind()}</svg>`;
const counts = (g, s) => { const m = g.isl.filter(x => x.s === s); return { all: m.length, safe: m.filter(x => x.st === 'safe').length, out: m.filter(x => MT.live(x) || x.st === 'new').length, lost: m.filter(x => x.st === 'lost').length }; };
function plates(v, room) {
  const g = v.g, box = $('plates');
  const key = g.pl.join(',') + ':' + room.gid;
  if (U.plateKey !== key) {
    U.plateKey = key; box.innerHTML = ''; box.dataset.n = g.pl.length;
    for (const s of g.pl) {
      const d = document.createElement('div');
      d.className = 'plate'; d.dataset.s = s; d.style.setProperty('--pc', pcOf(s));
      d.innerHTML = '<div class="av"></div><div class="nm"></div><div class="st"></div><div class="tags"></div><div class="clk" hidden></div>';
      d.onclick = () => plateTip(s);
      box.appendChild(d);
    }
  }
  const ORD = { safe: 0, land: 1, boat: 1, swim: 2, new: 3, lost: 4 };
  for (const d of box.children) {
    const s = +d.dataset.s, p = v.seats[s] || { name: '?', bot: true, lv: 2 };
    const n = counts(g, s), hand = g.hand[s] || {};
    const set = (sel, html) => { const el = d.querySelector(sel); if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; return true; } return false; };
    set('.av', avSvg(p, s));
    set('.nm', esc(p.name));
    // one dot per islander: the safe ones first, then those still out (a ring when in the water), then the lost
    const dots = g.isl.filter(x => x.s === s).sort((a, b) => ORD[a.st] - ORD[b.st] || a.id - b.id).map(x => `<i class="${x.st === 'safe' ? 'sf' : x.st === 'swim' ? 'sw' : x.st === 'lost' ? 'ls' : x.st === 'new' ? 'nw' : ''}"></i>`).join('');
    const st = d.querySelector('.st');
    st.title = T('plStat', { a: n.safe, b: n.out, c: n.lost });
    // how much room the items take beside the dots (the small plates of a phone size the dots by it)
    const ld = String((hand.buoy ? 1 + (hand.buoy > 1) : 0) + (hand.tail ? 1 + (hand.tail > 1) : 0));
    if (st.dataset.ld !== ld) st.dataset.ld = ld;
    if (set('.st', `<span class="dots">${dots}</span>` +
      (hand.buoy ? `<span class="it buoy">${itemSvg('buoy')}${hand.buoy > 1 ? hand.buoy : ''}</span>` : '') +
      (hand.tail ? `<span class="it tail">${itemSvg('tail')}${hand.tail > 1 ? hand.tail : ''}</span>` : '') +
      `<span class="cnt"><b>${n.safe}</b>/${n.all}</span>`)) {
      if (d.dataset.sf !== undefined && n.safe > +d.dataset.sf) { const el = st.querySelectorAll('.dots i.sf')[n.safe - 1]; if (el) el.classList.add('pop'); }
    }
    d.dataset.sf = n.safe;
    set('.tags', (s === v.me ? `<i class="me">${esc(T('youTag'))}</i>` : '') + (!p.bot && p.conn === false ? `<i>${esc(T('offline'))}</i>` : '') + (!p.bot && p.auto ? `<i class="au">${esc(T('autoTag'))}</i>` : ''));
    d.classList.toggle('on', !g.over && g.turn === s);
    d.classList.toggle('off', !p.bot && p.conn === false);
    // the turn clock: a bar that runs down under the plate of whoever is on the clock
    const clk = d.querySelector('.clk'), c = room.clock && room.clock.s === s ? room.clock : null;
    if (!c) { clk.hidden = true; d.clkEnd = 0; }
    else {
      const end = Date.now() + c.left;
      if (clk.hidden || Math.abs(end - (d.clkEnd || 0)) > 800) {
        d.clkEnd = end; clk.hidden = false;
        clk.style.transition = 'none'; clk.style.transform = `scaleX(${clamp(c.left / (c.total || 1), 0, 1)})`;
        void clk.offsetWidth;
        clk.style.transition = `transform ${c.left}ms linear`; clk.style.transform = 'scaleX(0)';
      }
    }
  }
}
function plateTip(s) {
  const v = S && S.view, g = v && v.g, d = $('plates').querySelector(`.plate[data-s="${s}"]`); if (!g || !d) return;
  if (hideTip() && U.tipC === -10 - s) return;
  const p = v.seats[s] || {}, n = counts(g, s), hand = g.hand[s] || {};
  const its = [hand.buoy ? T('tipBuoy') + (hand.buoy > 1 ? ' ×' + hand.buoy : '') : '', hand.tail ? T('tipTail') + (hand.tail > 1 ? ' ×' + hand.tail : '') : ''].filter(Boolean);
  const r = d.getBoundingClientRect();
  U.tipC = -10 - s;
  showTip(r.left + r.width / 2, r.bottom - 4, tipHead(A.piece('isl', s, 0), p.name + (p.bot ? ' · ' + T('lv')[p.lv] : '')) +
    `<div>${esc(T('plStat', { a: n.safe, b: n.out, c: n.lost }))}</div>` + (its.length ? `<div><b>${esc(its.join(' · '))}</b></div>` : '') +
    (s === v.me ? `<div>${esc(T('plMine'))}</div>` : ''), { below: true });
  SND.play('tap');
}
function bubble(s, text, emo) {
  const d = $('plates').querySelector(`.plate[data-s="${s}"]`);
  if (!d || $('game').hidden) { toast(((S && S.view && S.view.seats[s]) || {}).name + ': ' + text, 2200); return; }
  d.querySelectorAll('.bub').forEach(b => b.remove());
  const b = document.createElement('div'); b.className = 'bub' + (emo ? ' emo' : ''); b.textContent = text;
  d.appendChild(b); setTimeout(() => b.remove(), 3100);
}

// ---------- the top bar: the room and the tide ----------
function topInfo(v, room) {
  const g = v.g, t = MT.tide(g), left = g.k.filter(k => k === 'L').length, box = $('tbInfo');
  const pct = n => clamp(n / (g.total || 1) * 100, 0, 100).toFixed(1) + '%';
  const key = [I18.lang, room.solo ? 1 : 0, room.code, t, room.paused ? 1 : 0, g.mid, g.high, g.total].join('|');
  if (box.dataset.k !== key) {
    const fresh = box.dataset.k !== undefined && box.dataset.t !== undefined && +box.dataset.t < t;
    box.dataset.k = key; box.dataset.t = t;
    box.innerHTML = `<span class="chip rm">${esc(room.solo ? T('practice') : T('roomChip', { c: room.code }))}</span>` +
      `<button class="chip tide t${t}${fresh ? ' bump' : ''}" id="tideChip"><svg class="tdi" viewBox="0 0 24 24"><use href="#i-wave"/></svg><span>${esc(T('tide')[t])}</span>` +
      `<span class="tdg"><i></i><u style="left:${pct(g.mid)}"></u><u style="left:${pct(g.high)}"></u></span><svg class="hx" viewBox="-6 -6 12 12"><polygon points="${A.hexPts(5)}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg><b></b></button>` +
      (room.paused ? `<span class="chip warn">${esc(T('paused'))}</span>` : '');
    $('tideChip').onclick = tideTip;
    box.classList.toggle('pz', !!room.paused);
  }
  const chip = $('tideChip');
  chip.querySelector('.tdg i').style.width = pct(g.sunk);
  chip.querySelector('b').textContent = left;
}
function tideTip() {
  const g = S && S.view && S.view.g, chip = $('tideChip'); if (!g || !chip) return;
  if (hideTip() && U.tipC === -3) return;
  const t = MT.tide(g), left = [0, 1, 2].map(el => g.k.filter((k, i) => k === 'L' && g.el[i] === el).length);
  const pct = n => clamp(n / (g.total || 1) * 100, 0, 100).toFixed(1) + '%';
  const more = t === 0 ? g.mid - g.sunk : t === 1 ? g.high - g.sunk : 0;
  let h = tipHead('', T('tide')[t] + ' · ' + T('tdLeft', { n: left[0] + left[1] + left[2] }));
  h += `<div class="tdg"><i style="width:${pct(g.sunk)}"></i><u style="left:${pct(g.mid)}"></u><u style="left:${pct(g.high)}"></u></div>`;
  h += `<div>${esc(T('tdNext')[t].replace('{n}', more))}</div>`;
  for (const el of [0, 1, 2]) h += `<div class="tr">${A.swatch(el)}<span class="g"><b>${esc(T('elC')[el])}</b> ×${left[el]}</span><span class="${el <= t ? 'ok' : 'no'}">${esc(el <= t ? T('tdNow') : T('tdAt')[el])}</span></div>`;
  const r = chip.getBoundingClientRect();
  U.tipC = -3;
  showTip(r.left + r.width / 2, r.bottom - 2, h, { below: true, ms: 6000 });
  SND.play('tap');
}

// ---------- the weather: clouds gather and the sea gets louder as the tide rises; the storm breaks when the island is gone ----------
function weather(v) {
  const g = v.g, t = MT.tide(g), st = $('stage');
  if (U.tide !== t) {
    const up = U.tide >= 0 && t > U.tide && !g.over;
    U.tide = t;
    st.classList.remove('t0', 't1', 't2'); st.classList.add('t' + t);
    if (up) {
      const text = T('tideUp')[t];
      setTimeout(() => { if (!S || !S.view || !S.view.g || S.view.g.over) return; banner(T('tide')[t], text, { cls: 'tide' }); SND.play('tide'); if (t === 2) flash(); }, 1500);
      logLine(T('tide')[t] + ' · ' + text, 'turn');
    }
  }
  SND.ambient($('game').hidden ? -1 : g.over ? 0 : t);
}
function flash() {
  if (reducedMotion()) return;
  const b = $('bolt'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
  SND.play('thunder', 250 + Math.random() * 500);
}
setInterval(() => {
  const g = S && S.view && S.view.g;
  if (!g || g.over || $('game').hidden || document.hidden || MT.tide(g) < 2) return;
  if (Math.random() < 0.34) flash();
}, 7000);

// ---------- the dock: the turn rail, the die, the prompt, the buttons ----------
function promptText(v, room) {
  const g = v.g, me = v.me, n = nameOf(v, g.turn);
  if (g.over) return winLine(v);
  if (room.paused) return T('pausedBy');
  if (g.turn === me && v.seats[me] && v.seats[me].auto) return T('autoOn');
  const mine = g.turn === me;
  if (g.place) { const k = MT.placeKind(g); return mine ? T(k === 'isl' ? 'pPlace' : 'pBoat') : T(k === 'isl' ? 'pPlaceWait' : 'pBoatWait', { n }); }
  if (!mine) {
    if (g.phase === 'move') return T('wMove', { n });
    if (g.phase === 'sink') return T('wSink', { n });
    if (g.phase === 'dol') return T('wDol', { n });
    const ty = MT.crTypes(g);
    return T('wCr', { n, c: T('crThe')[ty.length === 1 ? ty[0] : 'moon'] });
  }
  if (g.phase === 'move') {
    if (g.steps <= 0) return T('pMoveOut');
    if (!MT.steps(g, me).length) return T('pMoveNone');
    return U.sel ? T('pMoveSel') + (U.multi ? ' · ' + T('pSwitch') : '') : T('pMove');
  }
  if (g.phase === 'sink') return U.pick >= 0 ? T('pSinkSel') : T('pSink');
  if (g.phase === 'dol') return U.sel ? T('pMoveSel') : T('pDol');
  if (g.phase === 'cr') {
    if (U.sub) return T(U.sub.kind === 'grab' ? 'pGrab' : 'pPush');
    if (U.sel) { const c = g.cr.find(x => x.id === U.sel.id); if (c) return T('pCrSel')[c.k] + (U.multi ? ' · ' + T('pSwitch') : ''); }
    const ty = MT.crTypes(g);
    return ty.length === 1 ? T('pCr')[ty[0]] : g.die === 'moon' ? T('pCr').moon : T('pCrAny');
  }
  return '';
}
function btn(label, cls, fn, icon, dis, key) {
  const b = document.createElement('button');
  b.className = 'btn ' + cls; b.innerHTML = (icon ? `<svg viewBox="0 0 24 24"><use href="#i-${icon}"/></svg>` : '') + `<span>${esc(label)}</span>`;
  if (dis) b.disabled = true;
  if (key) { b.dataset.key = key; b.title = key === 'main' ? 'Enter' : 'Z'; }
  b.onclick = () => { SND.play('tap'); fn(); };
  return b;
}
// the tide die: a little cube that tumbles to the face that was rolled
const DIE_FACES = ['shark', 'oct', 'shark', 'oct', 'crab', 'moon'];                    // front, right, back, left, top, bottom
const DIE_TURN = [[0, 0], [0, -90], [0, -180], [0, 90], [-90, 0], [90, 0]];           // the turn that brings each face to the front
const dieSpin = { x: 0, y: 0 };
function paintDie(die, key) {
  const db = $('dieB');
  if (!db.firstChild) db.innerHTML = `<div class="cube">${DIE_FACES.map((k, i) => `<i class="f f${i}">${A.dieFace(k, 'die', true)}</i>`).join('')}</div><span class="dsh"></span>`;
  const k = die ? die + ':' + key : 'none';
  if (db.dataset.k === k) return;
  const first = !db.dataset.k || db.classList.contains('none');
  db.dataset.k = k;
  db.classList.toggle('none', !die);
  db.title = die ? T('rolled') + ': ' + T('die')[die] : '';
  if (!die) return;
  const faces = DIE_FACES.map((f, i) => i).filter(i => DIE_FACES[i] === die);
  const [rx, ry] = DIE_TURN[faces[Math.floor(Math.random() * faces.length)]];
  const fwd = (cur, want) => (Math.floor(cur / 360) + 1) * 360 + want;   // always on round, at least half a turn
  dieSpin.x = fwd(dieSpin.x, rx); dieSpin.y = fwd(dieSpin.y, ry);
  const cube = db.firstChild, still = first || reducedMotion();
  cube.style.transition = still ? 'none' : '';
  cube.style.transform = `translateZ(calc(var(--h) * -1)) rotateX(${dieSpin.x}deg) rotateY(${dieSpin.y}deg)`;
  db.classList.remove('roll');
  if (!still) { void db.offsetWidth; db.classList.add('roll'); }
}
// where the turn stands: the steps of a turn in a row, the one being played lit up
const SEP = '<i class="sep"></i>';
function paintRail(v, mine) {
  const g = v.g, el = $('rail');
  const ph = (id, label, st, pre, post) => `<span class="ph ${st}" data-p="${id}">${pre || ''}<span>${esc(label)}</span>${post || ''}</span>`;
  let h = '', total = 0;
  if (g.over) h = '';
  else if (g.place) {
    const k = MT.placeKind(g);
    h = ph('isl', T('phPlace'), k === 'isl' ? 'on' : 'done') + SEP + ph('boat', T('phBoat'), k === 'boat' ? 'on' : '');
  } else {
    const order = ['move', 'sink', 'dol', 'cr'], at = order.indexOf(g.phase);
    const st = p => { const i = order.indexOf(p); return i === at ? 'on' : i < at ? 'done' : ''; };
    let pips = '';
    if (g.phase === 'move') {
      total = MT.STEPS + (g.tail ? MT.TAILWIND : 0);
      pips = '<span class="pips">' + Array.from({ length: total }, (_, k) => `<i class="${k >= MT.STEPS ? 'tw ' : ''}${k < g.steps ? 'on' : ''}"></i>`).join('') + '</span>';
    }
    h = ph('move', T('phMove'), st('move'), '', pips) + SEP + ph('sink', T('phSink'), st('sink'));
    if (g.phase === 'dol') h += SEP + ph('dol', T('phDol'), 'on');
    h += SEP + ph('cr', g.die === 'moon' ? T('phAny') : T('cr')[g.die] || '', st('cr'), `<span class="di">${A.dieFace(g.die || 'moon')}</span>`);
  }
  el.classList.toggle('their', !mine);
  if (el.dataset.h !== h) {
    const was = el.dataset.on;
    el.dataset.h = h; el.innerHTML = h;
    const on = el.querySelector('.ph.on'), now = on ? on.dataset.p + ':' + g.turn : '';
    el.dataset.on = now;
    if (on && was !== now) on.classList.add('swap');
    // the steps just spent wink out
    const pk = turnN(g) + ':' + total;
    if (total && U.pipKey === pk && U.pipSteps > g.steps) el.querySelectorAll('.pips i').forEach((p, k) => { if (k >= g.steps && k < U.pipSteps) p.classList.add('spent'); });
    U.pipKey = pk; U.pipSteps = g.steps;
  }
}
// what you hold: the pearls you have brought to the lighthouses, lifebuoys, tailwinds
function paintItems(v) {
  const g = v.g, me = v.me, hand = g.hand[me], box = $('dkItems');
  let h = '';
  if (hand) {
    const pearls = g.isl.filter(x => x.s === me && x.st === 'safe').reduce((a, x) => a + x.v, 0) - U.hold;
    h = `<span class="item" id="itPearl" title="${esc(T('myPearls'))}"><svg viewBox="0 0 24 24"><use href="#g-pearl"/></svg><b>${Math.max(0, pearls)}</b></span>`;
    if (hand.buoy) h += `<span class="item" id="itBuoy" title="${esc(T('tipBuoy'))}">${itemSvg('buoy')}${hand.buoy}</span>`;
    if (hand.tail) h += `<span class="item" id="itTail" title="${esc(T('tipTail'))}">${itemSvg('tail')}${hand.tail}</span>`;
  }
  if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; }
}
const popEl = el => { if (!el) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
function dock(v, room) {
  const g = v.g, me = v.me, mine = myTurn(v, room);
  paintDie(!g.place && !g.over ? g.die : null, turnN(g));
  const who = g.over ? T(g.res && g.res.why === 'sunk' ? 'resTitle' : 'resAll') : g.turn === me ? T('yourTurn') : g.place ? T('setupTurn') : T('theirTurn', { n: nameOf(v, g.turn) });
  $('dkWho').innerHTML = (g.over ? '' : `<span class="sw" style="--pc:${pcOf(g.turn)}"></span>`) + esc(who);
  const tx = $('dkTx'), ptx = promptText(v, room);
  if (tx.textContent !== ptx) { tx.textContent = ptx; tx.classList.remove('swap'); void tx.offsetWidth; tx.classList.add('swap'); }
  tx.classList.toggle('wait', !mine && !g.over && !room.paused);
  $('dock').classList.toggle('mine', mine);
  paintRail(v, mine);
  paintItems(v);
  // buttons
  const d3 = $('dk3'); d3.innerHTML = '';
  const enter = () => { const k = [...d3.children].map(b => b.className + b.textContent).join('|'); if (d3.dataset.k !== k) { d3.dataset.k = k; d3.classList.remove('enter'); void d3.offsetWidth; if (k) d3.classList.add('enter'); } };
  setTimeout(enter, 0);
  if (g.turn === me && !g.over && v.seats[me] && v.seats[me].auto) {
    const bar = document.createElement('div'); bar.className = 'autobar';
    bar.innerHTML = `<span class="grow">${esc(T('autoOn'))}</span><button>${esc(T('autoOff'))}</button>`;
    bar.querySelector('button').onclick = () => { SND.play('tap'); S.setAuto(false); };
    d3.appendChild(bar);
    return;
  }
  // the game is over: the way back to the result sheet (after a look at the board)
  if (g.over) { if (g.res) d3.appendChild(btn(T('results'), 'gold', () => showResults(false), '', false, 'main')); return; }
  if (!mine) return;
  const hand = g.hand[me];
  if (g.place) {
    const isl = MT.placeKind(g) === 'isl';
    if (isl) {
      // your islanders still to place, by the pearls they carry
      const tray = document.createElement('div'); tray.className = 'tray';
      const cnt = {}; for (const x of g.isl) if (x.s === me && x.st === 'new') cnt[x.v] = (cnt[x.v] || 0) + 1;
      for (const val of Object.keys(cnt).map(Number).sort((a, b) => b - a)) {
        const b = document.createElement('button');
        b.className = val === U.placeV ? 'on' : '';
        b.innerHTML = A.piece('isl', me, val) + (cnt[val] > 1 ? `<span class="n">×${cnt[val]}</span>` : '');
        b.onclick = () => { U.placeV = val; SND.play('sel'); draw(); };
        tray.appendChild(b);
      }
      tray.style.flex = '1';
      d3.appendChild(tray);
    }
    d3.appendChild(btn(T('bAuto'), 'glass' + (isl ? ' sm2' : ''), () => { const a = AI.decide(S.view, 2, Math.random); if (a) send(a); }, 'bot'));
  } else if (g.phase === 'move') {
    const can = g.steps > 0 && MT.steps(g, me).length > 0;
    if (v.g.undo > 0) d3.appendChild(btn(T('bUndo'), 'glass sm2', () => { U.sel = null; send({ k: 'undo' }); }, 'undo', false, 'undo'));
    if (hand && hand.tail > 0 && !g.tail) d3.appendChild(btn(T('bTail'), 'teal', () => send({ k: 'tail' }), 'wind'));
    // Done turns gold once there is nothing left to do but end the move
    d3.appendChild(btn(T('bDone'), can ? 'glass' : 'gold', () => { U.sel = null; send({ k: 'done' }); }, 'check', false, 'main'));
  } else if (g.phase === 'sink') {
    d3.appendChild(btn(T('bSink'), 'red', () => { if (U.pick >= 0) send({ k: 'sink', at: U.pick }); }, 'sink', U.pick < 0, 'main'));
  } else if (g.phase === 'dol') {
    d3.appendChild(btn(T('bSkip'), 'glass', () => send({ k: 'dol', skip: 1 }), 'skip', false, 'main'));
  } else if (g.phase === 'cr') {
    if (U.sub) {
      d3.appendChild(btn(T('bBack'), 'glass sm2', () => { U.sub = null; draw(); }, 'back', false, 'undo'));
      if (U.sub.kind === 'grab') d3.appendChild(btn(T('bNoGrab'), 'gold', () => { const s = U.sub; U.sub = null; send({ k: 'cr', id: s.id, to: s.to, grab: -1 }); }, '', false, 'main'));
    } else d3.appendChild(btn(T('bSkip'), 'glass', () => send({ k: 'cr', skip: 1 }), 'skip', false, 'main'));
  }
}
// a computer's keys: Enter for the main button, Z to take a step back, Esc to put a piece down, + and - to zoom
document.addEventListener('keydown', e => {
  if ($('game').hidden || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.key === 'Escape') {
    if (sheetOn) { if (!sheetLock) closeSheet(); }
    else if (!hideTip() && (U.sel || U.sub || U.pick >= 0)) { U.sel = null; U.sub = null; U.pick = -1; U.multi = false; draw(); }
    return;
  }
  if (sheetOn || !$('overlay').hidden) return;
  const press = key => { const b = $('dk3').querySelector(`.btn[data-key="${key}"]:not([disabled])`); if (b) { e.preventDefault(); b.click(); } };
  if ((e.key === 'Enter' || e.key === ' ') && tag !== 'BUTTON' && tag !== 'A') press('main');
  else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') press('undo');
  else if (board && (e.key === '+' || e.key === '=')) board.zoomBy(1.3);
  else if (board && e.key === '-') board.zoomBy(1 / 1.3);
  else if (board && e.key === '0') board.zoomOut();
});

// ---------- narration, the "your turn" banner, things that fly to where they are kept ----------
// one line of narration at a time, always the newest: a line stays at least a moment, then the next one replaces it
let feedNext = null, feedT = 0, feedHide = 0, feedAt = 0;
function feed(text, tone, s, logged) {
  if (!text) return;
  if (!logged) logLine(text, tone, s);
  feedNext = { text, tone: tone || '', s };
  clearTimeout(feedT);
  const wait = 900 - (Date.now() - feedAt);
  if (wait <= 0 || !$('feed').classList.contains('on')) showFeed(); else feedT = setTimeout(showFeed, wait);
}
function showFeed() {
  const el = $('feed'), it = feedNext; feedNext = null;
  if (!it) return;
  el.innerHTML = `<i${it.s >= 0 ? ` style="--pc:${pcOf(it.s)}"` : ''}></i><span class="${it.tone}">${esc(it.text)}</span>`;
  el.classList.remove('nw'); void el.offsetWidth; el.classList.add('on', 'nw'); feedAt = Date.now();
  clearTimeout(feedHide); feedHide = setTimeout(() => el.classList.remove('on'), 3400);
}
// the same lines, kept in a column on a wide screen
function logLine(text, tone, s) {
  const box = $('log'); if (!box || !text) return;
  const d = document.createElement('div'); d.className = 'lg ' + (tone || '');
  d.innerHTML = (tone === 'turn' ? '' : `<i${s >= 0 ? ` style="--pc:${pcOf(s)}"` : ''}></i>`) + `<span>${esc(text)}</span>`;
  box.appendChild(d);
  while (box.children.length > 40) box.firstChild.remove();
}
function banner(h, s, o) {
  o = o || {};
  const b = $('banner');
  b.className = 'banner' + (o.cls ? ' ' + o.cls : '');
  b.querySelector('.h').textContent = h;
  b.querySelector('.s').innerHTML = (o.die ? `<span class="bdie">${A.dieFace(o.die)}</span>` : '') + `<span>${esc(s || '')}</span>`;
  void b.offsetWidth; b.classList.add('on');
}
// a little picture flies from the board to where it is kept
function fly(from, toEl, html, done) {
  if (!toEl || !from || reducedMotion() || $('game').hidden) { if (done) done(); return; }
  const r = toEl.getBoundingClientRect();
  if (!r.width) { if (done) done(); return; }
  const d = document.createElement('div'); d.className = 'flyer'; d.innerHTML = html;
  document.body.appendChild(d);
  const tx = r.left + r.width / 2, ty = r.top + r.height / 2, mx = (from.x + tx) / 2, my = Math.min(from.y, ty) - 54;
  const at = (x, y, k) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${k})`;
  let an = null;
  try {
    an = d.animate([
      { transform: at(from.x, from.y, 0.4), opacity: 0 },
      { transform: at(from.x, from.y - 16, 1.3), opacity: 1, offset: 0.2 },
      { transform: at(mx, my, 1.15), opacity: 1, offset: 0.62 },
      { transform: at(tx, ty, 0.55), opacity: 0.9 },
    ], { duration: 950, easing: 'cubic-bezier(.45,0,.3,1)' });
  } catch (e) {}
  const end = () => { d.remove(); if (done) done(); };
  if (an) an.onfinish = end; else end();
}
// my own people reaching a lighthouse: their pearls show over it and fly to my count (nobody else sees how many)
function gainPearls(v, ids, cell, wait) {
  const mine = ids.map(id => v.g.isl.find(x => x.id === id)).filter(x => x && x.s === v.me);
  const sum = mine.reduce((a, x) => a + x.v, 0);
  if (!sum || !board) return;
  U.hold += sum;
  setTimeout(() => {
    const land = () => { U.hold = Math.max(0, U.hold - sum); if (S && S.view && S.view.g) paintItems(S.view); popEl($('itPearl')); };
    if (!board || $('game').hidden) { land(); return; }
    board.note(cell, '+' + sum, 'gold'); SND.play('pearl');
    fly(board.clientXY(cell), $('itPearl'), A.piece('pearl'), land);
  }, wait);
}
// a lifebuoy or a tailwind from under a tile flies to whoever found it
function gainItem(v, s, k, cell, wait) {
  setTimeout(() => {
    if (!board || $('game').hidden) return;
    const mine = s === v.me, to = mine ? $(k === 'buoy' ? 'itBuoy' : 'itTail') : $('plates').querySelector(`.plate[data-s="${s}"] .it.${k}`);
    SND.play('item');
    fly(board.clientXY(cell), to || $('plates').querySelector(`.plate[data-s="${s}"]`), `<svg viewBox="-7 -7 14 14">${k === 'buoy' ? A.buoy() : A.wind()}</svg>`, () => { popEl(to); if (mine) popEl($('plates').querySelector(`.plate[data-s="${s}"] .it.${k}`)); });
  }, wait);
}
function events(v) {
  const g = v.g, evs = g.ev || [];
  const lastN = evs.length ? evs[evs.length - 1].n : 0;
  if (U.seenN < 0 || lastN < U.seenN || lastN - U.seenN > 14) { U.seenN = lastN; return; }   // a fresh screen or a big jump: don't replay
  const fresh = evs.filter(e => e.n > U.seenN);
  U.seenN = lastN;
  let best = null;
  // every line goes to the log in the order it happened; the board shows the one that matters most
  for (const e of fresh) { try { const l = onEvent(e, v); if (l) { logLine(l.text, l.tone, l.s); if (!best || l.pr >= best.pr) best = l; } } catch (er) { console.error(er); } }
  if (best) feed(best.text, best.tone, best.s, true);
}
function onEvent(e, v) {
  const nm = s => nameOf(v, s), me = v.me, g = v.g;
  let line = null;
  const feed = (text, tone, pr) => { line = { text, tone: tone || '', pr: pr == null ? (tone ? 2 : 1) : pr, s: e.s == null ? -1 : e.s }; };
  const isMine = id => { const x = g.isl.find(y => y.id === id); return x && x.s === me; };
  switch (e.k) {
    case 'setup': feed(T('nFirst', { n: nm(e.first) })); line.s = e.first; break;
    case 'place': SND.play('step'); break;
    case 'boat': SND.play('board'); break;
    case 'turn':
      SND.play('die');
      logLine(e.s === me ? T('yourTurn') : T('theirTurn', { n: nm(e.s) }), 'turn');
      if (e.s === me && !(v.seats[me] && v.seats[me].auto)) { banner(T('yourTurn'), T('rolled') + ' · ' + T('die')[e.die], { die: e.die }); SND.play('turn', 380); SND.vibrate([50, 40, 50]); }
      break;
    case 'step':
      if (e.p === 'b') {
        SND.play('oar');
        if (e.res === 'dock' && e.pax.length) { SND.play('safe', 300); feed(e.pax.length === 1 ? T('nDock1', { n: nm(e.s) }) : T('nDock', { n: nm(e.s), k: kTxt(e.pax.length) }), 'good'); gainPearls(v, e.pax, e.to, 520); }
      } else {
        SND.play(e.res === 'land' ? 'step' : e.res === 'board' ? 'board' : e.res === 'swim' ? 'swim' : 'safe');
        if (e.res === 'safe') { feed(T('nSafe', { n: nm(e.s) }), 'good'); gainPearls(v, [e.id], e.to, 480); }
      }
      break;
    case 'tail': SND.play('good'); feed(T('nTail', { n: nm(e.s) }), 'good'); break;
    case 'undo': SND.play('tap'); break;
    case 'sink': {
      SND.play('sink'); SND.play('flip', 620);
      const good = ['boat', 'dolphin', 'buoy', 'tail'].includes(e.back), bad = e.back === 'shark' || e.back === 'oct';
      SND.play(e.back === 'dolphin' ? 'dolphin' : good ? 'good' : e.back === 'shark' ? 'bad' : e.back === 'oct' ? 'wobble' : e.back === 'reef' ? 'reef' : 'meh', 760);
      if (e.fell.length) SND.play('splash', 420);
      let t = T('nSink', { n: nm(e.s), el: T('el')[e.el] || '', what: T('back')[e.back || 'none'] });
      if (e.fell.length) t += ' · ' + (e.fell.length === 1 ? T('nFell1') : T('nFell', { k: kTxt(e.fell.length) }));
      feed(t, bad ? 'bad' : good ? 'good' : '');
      if (e.back === 'buoy' || e.back === 'tail') gainItem(v, e.s, e.back, e.at, 1650);
      if (bad && e.s !== me && e.fell.some(isMine)) SND.vibrate(60);
      break;
    }
    case 'dol':
      SND.play('dolphin');
      feed(T(e.res === 'safe' ? 'nDolSafe' : 'nDol'), 'good');
      if (e.res === 'safe') { SND.play('safe', 280 * e.path.length); gainPearls(v, [e.id], e.path[e.path.length - 1], 280 * e.path.length + 200); }
      break;
    case 'cr': {
      const d = 300 * Math.max(1, e.path.length - 1);
      if (e.ck === 'shark') {
        SND.play('swim');
        if (e.eat.length) { SND.play('chomp', d); feed(e.eat.length === 1 ? T('nEat1') : T('nEat', { k: kTxt(e.eat.length) }), 'bad'); if (e.eat.some(isMine)) SND.vibrate(140); }
        else if (e.spared.length) { SND.play('good', d); feed(T('nSpared', { n: e.buoy.map(nm).join(', ') }), 'good'); }
        else feed(T('nCrMove', { n: nm(e.s), c: T('crThe').shark }));
      } else if (e.ck === 'oct') {
        SND.play('wobble');
        if (e.grab) { SND.play('grab', d); feed(T('nGrab') + (e.pax.length ? ' · ' + (e.pax.length === 1 ? T('nFell1') : T('nFell', { k: kTxt(e.pax.length) })) : ''), 'bad'); }
        else feed(T('nCrMove', { n: nm(e.s), c: T('crThe').oct }));
      } else {
        SND.play('step');
        if (e.pushed && e.pushed.length) { SND.play('shove', d); SND.play('splash', d + 260); feed(e.pushed.length === 1 ? T('nPush1') : T('nPush', { k: kTxt(e.pushed.length) }), 'bad'); }
        else feed(T('nCrMove', { n: nm(e.s), c: T('crThe').crab }));
      }
      break;
    }
    case 'crskip': feed(T('nCrSkip', { n: nm(e.s) })); break;
    case 'nocr': feed(T('nNoCr')); break;
    case 'end':
      // the last tile is gone: the storm breaks over whoever is still out
      if (e.why === 'sunk') {
        $('stage').classList.add('storm'); flash();
        if (g.isl.some(x => x.st === 'lost' && x.how !== 'eaten')) { banner(T('storm'), T('stormSub'), { cls: 'storm' }); if (board) board.shake(1.2); }
      }
      break;
  }
  return line;
}
