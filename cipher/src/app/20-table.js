// ===== the table: everyone's rows, the two piles, the ticker, the prompt and the number pad =====
// A new view is played one event at a time. A guess puts a lens with its number on the tile it is aimed at, a dotted line
// runs to it from whoever is guessing, the table holds for a moment, then it lands: the tile flips open, or it shakes and
// the wrong number drops under it as a note. Then the whole table is redrawn and every tile that moved slides over from
// where it was (tiles are keyed by their public uid), so a drawn tile flies in from its pile and so does a dealt one.
const UI = (function () {
  const HOLD_MS = 760, LAND_MS = 760;            // a guess: the pause before it lands, and how long the result stays up
  const GUESS_MS = HOLD_MS + LAND_MS;
  let V = null, room = {}, roundNo = -1, seenN = 0, endShown = -1;
  let els = new Map();                 // uid -> tile element (this round)
  const blocks = new Map();            // opponent seat -> { root, plate, row, hold }
  let busy = false, next = null, clock = null;
  const st = { sel: null, val: null, peek: null, rev: -1, stop: false, sent: false };
  let log = [], hist = [];             // the ticker's two lines, and everything that has happened this round
  let streak = { s: -1, n: 0 };        // hits in a row by one player in one turn
  let cb = { act() {}, onEnd() {}, onLog() {} };
  let hintC = null;

  const nm = (v, s) => s === v.me ? T('youName') : (v.seats[s] ? esc(v.seats[s].name) : '?');
  const cap = s => zh() ? s : s.charAt(0).toUpperCase() + s.slice(1);
  const pctTxt = p => p >= 0.995 ? '100%' : p < 0.01 ? '<1%' : Math.round(p * 100) + '%';

  function locate(u, v) {
    v = v || V; const R = v && v.R; if (!R) return null;
    for (const s of R.ps) { const row = R.rows[s]; if (!row) continue; const i = row.findIndex(t => t.u === u); if (i >= 0) return { s, i, t: row[i] }; }
    if (R.hold && R.hold.u === u) return { s: R.cur, i: -1, t: R.hold, hold: true };
    return null;
  }

  // ---------------- tiles ----------------
  const STATE = ['hold', 'sel', 'peeked', 'pop', 'shake', 'aim'];
  function getEl(u) {
    let el = els.get(u);
    if (!el) { el = document.createElement('div'); el.dataset.u = u; el._sig = ''; els.set(u, el); }
    return el;
  }
  // draw t into el. anim: { delay } turns a tile that was face down over with a flip. A guess's lens on the tile stays put
  function paintTile(el, t, o, anim) {
    const cls = tileClass(t, o), inner = tileInner(t, o), sig = cls + '|' + inner;
    el._t = t; el._o = o;
    if (sig === el._sig) return false;
    const flipping = !!(anim && el._sig && el._back && t.v != null);
    el._sig = sig; el._back = t.v == null; el._cls = cls; el._inner = inner;
    const put = () => {
      const keep = STATE.filter(c => el.classList.contains(c));
      el.className = el._cls; keep.forEach(c => el.classList.add(c));
      for (const c of [...el.children]) if (!c.classList.contains('gv')) c.remove();
      el.insertAdjacentHTML('afterbegin', el._inner);
    };
    if (!flipping) { put(); return true; }
    const run = () => flipEl(el, put);
    if (anim.delay) setTimeout(run, anim.delay); else run();
    return true;
  }
  function setKids(parent, nodes) {
    const k = parent.children;
    if (k.length === nodes.length && nodes.every((n, i) => k[i] === n)) return;
    parent.replaceChildren(...nodes);
  }
  function slotEl(at) { const d = document.createElement('button'); d.className = 'slot'; d.dataset.at = at; d.setAttribute('aria-label', 'Put it here'); d.innerHTML = icon('plus', ''); return d; }
  function ghostEls(n) { const out = []; for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.className = 'tile k ghost'; d.innerHTML = '<div class="in"></div>'; out.push(d); } return out; }

  // ---------------- drawing the table ----------------
  function block(s) {
    let b = blocks.get(s);
    if (!b) {
      const root = document.createElement('div'); root.className = 'opp'; root.dataset.s = s;
      root.innerHTML = '<div class="plate"></div><div class="rowwrap"><div class="row"></div><div class="holdslot"></div></div>';
      b = { root, plate: root.querySelector('.plate'), row: root.querySelector('.row'), hold: root.querySelector('.holdslot') };
      blocks.set(s, b);
    }
    return b;
  }
  function ringSvg() { return '<svg class="ring" viewBox="0 0 44 44" hidden><circle cx="22" cy="22" r="20" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/></svg>'; }
  function plateHTML(v, s) {
    const p = v.seats[s], R = v.R;
    if (!p) return '';
    const row = R && R.rows[s], end = R && R.phase === 'end', won = end && R.win === s;
    let tags = '';
    if (R && R.ps.includes(s)) {
      if (won) tags += `<span class="tagx think">${T('winTag')}</span>`;
      else if (R.out.includes(s)) tags += `<span class="tagx out">${T('outTag')}</span>`;
      else tags += `<span class="lk"><svg viewBox="0 0 24 40"><use href="#cx-hole"/></svg>${esc(T('hiddenN', { n: row ? row.filter(t => !t.open).length : R.hand }))}</span>`;
    } else if (R) tags += `<span class="tagx">${T('nextTag')}</span>`;
    if (p.bot) tags += `<span>${esc(lvName(p.lv))}</span>`;
    if (!p.bot && !p.conn) tags += `<span class="tagx off">${T('offline')}</span>`;
    else if (p.auto && !p.bot) tags += `<span class="tagx">${T('autoTag')}</span>`;
    if (R && R.phase === 'play' && R.cur === s && (p.bot || p.auto || !p.conn)) tags += `<span class="tagx think">${T('thinking').replace(/…$/, '')}<span class="dots"><i></i><i></i><i></i></span></span>`;
    return `<div class="av">${avSvg(p)}${won ? `<span class="cw">${icon('crown', '')}</span>` : ''}${ringSvg()}</div><div class="nm"><b>${esc(p.name)}</b><small>${tags}</small></div><div class="grow"></div><div class="pscore num">${p.score | 0}<small>${T('ptsShort')}</small></div>`;
  }
  function setHTML(el, h) { if (el._h !== h) { el._h = h; el.innerHTML = h; return true; } return false; }
  // a score that went up gives a little hop
  function bumpScore(plate, p) {
    const sc = p ? p.score | 0 : 0;
    if (plate._sc != null && plate._sc !== sc) { const e = plate.querySelector('.pscore'); if (e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } }
    plate._sc = sc;
  }

  function fillRow(rowEl, tiles, s, v, x) {
    const R = v.R, mine = s === v.me, end = R.phase === 'end';
    const nodes = [];
    let marks = false;
    tiles.forEach((t, i) => {
      if (x.slots && x.slots.includes(i)) nodes.push(slotEl(i));
      const el = getEl(t.u);
      const turning = x.anim && el._sig && el._back && t.v != null;
      paintTile(el, t, { mine, end }, x.anim && { delay: end && turning ? (x.k.n++) * 85 : 0 });
      el.classList.remove('hold');
      if (t.bad && t.bad.length && !t.open && !end) marks = true;
      nodes.push(el);
    });
    if (x.slots && x.slots.includes(tiles.length)) nodes.push(slotEl(tiles.length));
    rowEl.classList.toggle('marks', marks);
    setKids(rowEl, nodes);
  }
  function fillHold(holdEl, tiles, s, v) {
    const nodes = tiles.map(t => { const el = getEl(t.u); paintTile(el, t, { mine: s === v.me }); el.classList.add('hold'); return el; });
    setKids(holdEl, nodes);
  }
  function opponents(v) {
    const R = v.R, me = v.me;
    const ps = R ? R.ps : [0, 1, 2, 3].filter(s => v.seats[s]);
    const i = ps.indexOf(me);
    return i < 0 ? ps.slice() : ps.slice(i + 1).concat(ps.slice(0, i));
  }
  function snapshot() {
    const m = new Map();
    for (const [u, el] of els) if (el.isConnected) m.set(u, el.getBoundingClientRect());
    return m;
  }
  function render(v, o) {
    o = o || {};
    const R = v.R, me = v.me;
    const snap = o.anim ? snapshot() : null;
    if (!R) { $('opps').replaceChildren(); blocks.clear(); paintDock(v); return; }
    const end = R.phase === 'end', setup = R.phase === 'setup', play = R.phase === 'play';
    const inRound = R.ps.includes(me);
    const opps = opponents(v);
    const k = { n: 0 };
    for (const [s, b] of blocks) if (!opps.includes(s)) { b.root.remove(); blocks.delete(s); }
    const oppsEl = $('opps');
    opps.forEach((s, idx) => {
      const b = block(s);
      if (oppsEl.children[idx] !== b.root) oppsEl.insertBefore(b.root, oppsEl.children[idx] || null);
      b.root.classList.toggle('cur', play && R.cur === s);
      b.root.classList.toggle('out', R.out.includes(s) && !end);
      b.root.classList.toggle('won', end && R.win === s);
      b.root.classList.toggle('holding', !!(play && R.cur === s && R.hold && R.rows[s]));
      setHTML(b.plate, plateHTML(v, s)); bumpScore(b.plate, v.seats[s]);
      const row = R.rows[s];
      if (!row) { b.row.replaceChildren(...ghostEls(R.hand)); b.row.classList.remove('marks'); b.hold.replaceChildren(); }
      else {
        fillRow(b.row, row, s, v, { anim: o.anim, k });
        fillHold(b.hold, play && R.cur === s && R.hold ? [R.hold] : [], s, v);
      }
    });
    $('mine').hidden = !inRound;
    if (inRound) {
      $('mine').classList.toggle('cur', play && R.cur === me);
      $('mine').classList.toggle('won', end && R.win === me);
      setHTML($('myPlate'), plateHTML(v, me)); bumpScore($('myPlate'), v.seats[me]);
      const opt = v.opt;
      const slots = opt && opt.k === 'place' ? opt.slots : (st.stop && opt && opt.k === 'decide' ? opt.slots : null);
      fillRow($('myRow'), R.rows[me] || [], me, v, { slots, anim: o.anim, k });
      fillHold($('myHold'), setup ? (R.setup || []) : (play && R.cur === me && R.hold ? [R.hold] : []), me, v);
    }
    paintPiles(v);
    paintDock(v);
    applySel();
    layout(v);
    if (snap) moves(snap, o);
    tick();
  }
  function paintPiles(v) {
    const R = v.R;
    for (const c of [0, 1]) {
      const el = $('pile' + c), n = R ? R.pool[c] : 0;
      if (!el._built) { el.innerHTML = tileHTML({ c }, {}) + tileHTML({ c }, {}) + tileHTML({ c }, {}) + '<span class="cnt num"></span>'; el._built = true; }
      const cnt = el.querySelector('.cnt'), txt = String(n);
      if (cnt.textContent !== txt) { const had = cnt.textContent !== ''; cnt.textContent = txt; if (had) { cnt.classList.remove('tickc'); void cnt.offsetWidth; cnt.classList.add('tickc'); } }
      el.querySelectorAll('.tile').forEach((t, i) => { t.style.visibility = n > i ? '' : 'hidden'; });
      el.classList.toggle('none', !n);
      el.classList.toggle('go', !!(v.opt && v.opt.k === 'draw' && n > 0 && !st.sent));
      el.setAttribute('aria-label', T(c ? 'White' : 'Black') + ' · ' + n);
    }
  }
  // tile sizes: as big as the room allows, up to max. A long row wraps onto more lines rather than shrinking below what a
  // finger can tap; the lines of a wrapped row are RGAP apart so the notes under one line clear the next. ah is the height
  // for the row plus extra(tw), what hangs off it: a raised tile above, the wrong-guess notes below.
  const RGAP = tw => Math.round(tw * 0.42 + 6);
  const gapOf = tw => Math.max(3, Math.round(tw * 0.11));
  const rowH = (tw, lines) => tw * 1.4 * lines + RGAP(tw) * (lines - 1);
  const notesH = tw => Math.max(tw * 0.4, tw * 0.18 + 11);   // under a tile: .18tw of air, then a line of notes at least 10px tall
  const liftH = tw => tw * 0.182;                            // a picked tile rises 13% of its height
  // o.hold: tiles held beside the row (they stand to its right, 12px off, however many lines the row takes);
  // o.extra(tw): height hanging off the row; o.lines: the most lines allowed
  const widthOf = (per, tw, hold) => per * tw + (per - 1) * gapOf(tw) + (hold ? 12 + hold * tw + (hold - 1) * gapOf(tw) : 0);
  function fit(n, aw, ah, max, o) {
    o = o || {}; n = Math.max(1, n);
    const extra = o.extra || (() => 0), hold = o.hold || 0;
    let best = null;
    for (let lines = 1; lines <= (o.lines || 3); lines++) {
      const per = Math.ceil(n / lines);
      let tw = Math.floor(Math.min(max, (aw - (hold ? 12 : 0)) / (per + hold + 0.11 * (per + hold - 1))));
      while (tw > 18 && (rowH(tw, lines) + extra(tw) > ah || widthOf(per, tw, hold) > aw)) tw--;
      // another line only when the tiles would be small on one and clearly bigger on two
      if (!best || (best.tw < 46 && tw >= best.tw * 1.22)) best = { tw, per, lines };
    }
    best.tw = Math.max(18, best.tw);
    best.ok = rowH(best.tw, best.lines) + extra(best.tw) <= ah + 0.5 && widthOf(best.per, best.tw, hold) <= aw + 0.5;
    return best;
  }
  // the fewest lines a row of n tiles (and hold tiles beside it) needs at size tw
  function linesAt(n, aw, tw, hold) {
    for (let lines = 1; lines < 3; lines++) { const per = Math.ceil(n / lines); if (widthOf(per, tw, hold) <= aw + 0.5) return { tw, per, lines }; }
    return { tw, per: Math.ceil(n / 3), lines: 3 };
  }
  function sizeRow(rowEl, holdEl, f) {
    const tw = f.tw, gap = gapOf(tw);
    for (const e of [rowEl, holdEl]) { e.style.setProperty('--tw', tw + 'px'); e.style.setProperty('--gap', gap + 'px'); }
    rowEl.style.setProperty('--rgap', RGAP(tw) + 'px');
    rowEl.style.maxWidth = f.lines > 1 ? (f.per * tw + (f.per - 1) * gap + 2) + 'px' : '';
    rowEl.classList.toggle('wrap', f.lines > 1);
  }
  // Every row keeps clear of the text around it: above an opponent's row there's room for the tile you pick to rise and
  // below every row room for the wrong-guess notes, so nothing jumps when they appear. Rows also keep room for a drawn tile
  // during play, so they don't shrink each time someone draws. Whatever room is left goes partly into those gaps and the
  // rest between the players. An opponent's name sits above their tiles, or beside them (avatar and name, tiles, score in
  // one line) when that gives clearly bigger tiles: three opponents on a phone or a tablet. That choice is only looked at
  // again when the screen, the players or the longest row change, so it never flips back and forth during a turn.
  // On a wide screen two or three opponents stand side by side across the top instead, each in a tray of their own.
  // A phone on its side has no height for any of that: there the opponents take the left half and the piles, your own
  // row and the buttons the right half (flat).
  let sideOn = false, sideKey = '';
  // where the table scrolls, a new move brings what it is about into view once: the opponents when you guess, your own row
  // when you place a key or turn a tile up. After that the scrolling is the player's.
  let aimKey = '';
  function aimView(v, game, on) {
    const o = on && v.opt ? v.opt.k : '';
    const k = !o ? '' : o === 'place' || o === 'reveal' || (o === 'decide' && st.stop) ? 'mine' : o === 'guess' || o === 'decide' ? 'opps' : '';
    if (k === aimKey) return;
    aimKey = k;
    if (!k) return;
    const top = k === 'mine' ? game.scrollHeight - game.clientHeight : 0;
    if (Math.abs(game.scrollTop - top) > 2) game.scrollTo({ top, behavior: calm() ? 'auto' : 'smooth' });
  }
  function layout(v) {
    v = v || V; const R = v && v.R; if (!R) return;
    const tbl = $('tbl'), oppsEl = $('opps'), padOn = tbl.classList.contains('padon'), play = R.phase === 'play';
    const vh = innerHeight, vw = innerWidth, wide = vw >= 760 && vh >= 640;
    const tight = padOn && !(wide && vh >= 760);   // on a tall wide screen the piles stay in view while the pad is open
    // a phone on its side (or a short window): the opponents stand on the left, the piles, your row and the buttons on the right
    const flat = !wide && vh <= 560 && vw >= 600 && vw >= vh * 1.2;
    const game = $('game');
    game.classList.toggle('flat', flat);
    game.classList.toggle('short', !wide && vh < 600);
    const opps = [...blocks.values()], nO = opps.length;
    const cols = wide && nO >= 2 && (vw >= 1100 || vw >= vh * 1.2);   // also a tablet on its side: stacked, three rows would be tiny there
    tbl.classList.toggle('c2', cols && nO === 2); tbl.classList.toggle('c3', cols && nO >= 3);
    oppsEl.classList.toggle('cols', cols);
    // a short screen (a small phone with the browser's bars showing, half of a split screen): your own row gives way first,
    // so that each opponent keeps OPP_OK of height (tiles around 30px beside their name). When the screen can't even give
    // them OPP_MIN (tiles around 24px) the table keeps the height it needs and the page scrolls
    const OPP_MIN = 76, OPP_OK = 86, MINE_MIN = 111;
    let ahMax = Infinity;
    if (!wide && !flat && nO) {
      tbl.style.minHeight = '';
      const mid = $('mid'), midH = mid.offsetParent ? mid.offsetHeight : 0, dockH = $('dock').offsetHeight;
      const gaps = 6 * (nO - 1), rest = gaps + MINE_MIN + midH + dockH, has = tbl.clientHeight;
      const scroll = has < OPP_MIN * nO + rest, need = OPP_OK * nO + rest;   // once it has to scroll, the rows get the comfortable height
      game.classList.toggle('scrolly', scroll);
      if (scroll) tbl.style.minHeight = need + 'px';
      ahMax = Math.max(44, (scroll ? need : has) - midH - dockH - (OPP_OK * nO + gaps) - 66);
      aimView(v, game, scroll);
    } else if (game.classList.contains('scrolly')) { game.classList.remove('scrolly'); tbl.style.minHeight = ''; aimKey = ''; }
    if (R.ps.includes(v.me)) {
      const row = $('myRow'), hold = $('myHold');
      const Wm = $('mine').clientWidth - 20;
      const nHold = Math.max(hold.children.length, play ? 1 : 0), nSlot = row.querySelectorAll('.slot').length;
      const n = row.querySelectorAll('.tile').length + nSlot * 0.6;
      const cap = wide ? (tight ? 56 : vh >= 860 ? 72 : 64) : padOn ? (vh < 700 ? 42 : vh < 820 ? 48 : 54) : (vh < 700 ? 48 : vh < 820 ? 56 : 62);
      let ah = tight ? (vh < 700 ? 62 : 80) : (vh < 700 ? 110 : 170);
      if (flat) {
        // what the piles, the buttons, your name plate and the notes under your tiles leave of the right-hand column
        const mid = $('mid'), midH = mid.offsetParent ? mid.offsetHeight : 0;
        ah = clamp(tbl.clientHeight - midH - $('dock').offsetHeight - 30 - 12 - 26, 44, 110);
      }
      const f = fit(n, Wm, Math.min(ah, ahMax), cap, { hold: nHold });
      sizeRow(row, hold, f);
      $('mine').style.setProperty('--mb', Math.round(notesH(f.tw) + (vh < 700 ? 8 : 14)) + 'px');
    }
    if (!nO) return;
    const H = oppsEl.clientHeight - 2;
    const plateH = wide ? 38 : 34, padT = wide ? 10 : 8, padX = wide ? 14 : 10, avW = wide ? 36 : 32;
    const per = cols ? H : (H - 6 * (nO - 1)) / nO;
    const cap = cols ? (nO === 2 ? 72 : 66) : (wide ? [80, 64, 56] : [64, 56, 50])[nO - 1] || 50;
    const W0 = (cols ? Math.min(560, (oppsEl.clientWidth - 14 * (nO - 1)) / nO) : oppsEl.clientWidth) - 2 * padX;
    // beside a row the name goes under the avatar, in a column as wide as the longest name (at the 12px it has there),
    // and the score in a column as wide as the widest score
    let nameW = 0, scoreW = 30;
    for (const b of opps) {
      const nm = b.plate.querySelector('.nm b');
      if (nm) nameW = Math.max(nameW, nm.scrollWidth * 12 / (parseFloat(getComputedStyle(nm).fontSize) || 14));
      const sc = b.plate.querySelector('.pscore'); if (sc) scoreW = Math.max(scoreW, sc.offsetWidth);
    }
    nameW = clamp(Math.ceil(nameW) + 4, avW + 10, 64);
    const above = tw => liftH(tw) + notesH(tw);
    // rows keep room for a drawn tile during play; beside a row the drawn tile takes the score's place instead
    const lens = opps.map(b => b.row.children.length), holdOn = play || opps.some(b => b.hold.children.length);
    const hold = holdOn ? 1 : 0, sideW = tw => W0 - nameW - Math.max(scoreW, tw) - 2 * 10 - 4;
    const fits = opps.map((b, i) => ({
      stack: fit(lens[i], W0, per - padT - plateH - 10, cap, { extra: above, hold }),
      side: cols ? null : fit(lens[i], sideW(cap), per - 12 - 10, cap, { extra: above, lines: 1 }),
    }));
    if (cols) sideOn = false;
    else {
      // a side row can't be wider than its column once the drawn tile's column is sized for it
      for (const x of fits) while (x.side.tw > 18 && x.side.tw * x.side.per + gapOf(x.side.tw) * (x.side.per - 1) > sideW(x.side.tw)) x.side.tw--;
      const key = [nO, vw, vh, Math.max(...lens)].join(':');
      if (key !== sideKey) {
        sideKey = key;
        const st = Math.min(...fits.map(x => x.stack.tw)), sd = Math.min(...fits.map(x => x.side.tw));
        // (18 is as small as tiles go: a row that doesn't fit even then loses to one that does)
        sideOn = !fits.every(x => x.stack.ok) && sd >= st ? true : sideOn ? sd + 3 > st : sd >= st + 4;
      }
    }
    // every opponent's tiles the same size: the smallest any of them needs
    const tw = Math.min(...fits.map(x => (sideOn ? x.side : x.stack).tw));
    let tall = 0;
    const each = opps.map((b, i) => {
      const f = sideOn ? { tw, per: lens[i], lines: 1 } : linesAt(lens[i], W0, tw, hold);
      b.root.classList.toggle('side', sideOn);
      sizeRow(b.row, b.hold, f);
      const used = rowH(f.tw, f.lines) + above(f.tw) + (sideOn ? 12 + 10 : padT + plateH + 10);
      const spare = Math.max(0, per - used);
      const pt = Math.round(liftH(f.tw) + 4 + Math.min(sideOn ? 6 : cols ? 16 : 10, spare * 0.15)), pb = Math.round(notesH(f.tw) + 6 + Math.min(cols ? 12 : 8, spare * 0.1));
      b.root.style.setProperty('--pt', pt + 'px');
      b.root.style.setProperty('--pb', pb + 'px');
      b.root.style.setProperty('--nmw', nameW + 'px');
      b.root.style.setProperty('--scw', Math.max(scoreW, f.tw) + 'px');
      const h = padT + plateH + pt + rowH(f.tw, f.lines) + pb;
      tall = Math.max(tall, h);
      return h;
    });
    // side by side, the trays are all as tall as the tallest, and a shorter row sits in the middle of its tray
    opps.forEach((b, i) => {
      b.root.style.minHeight = cols ? Math.min(H, tall) + 'px' : '';
      b.root.style.paddingTop = cols && tall > each[i] ? Math.round(padT + (Math.min(H, tall) - each[i]) / 2) + 'px' : '';
    });
  }
  function slide(el, from, to, delay, dur, arc) {
    if (!el.animate) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const sc = to.width ? from.width / to.width : 1;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sc - 1) < 0.03) return;
    // a tile that comes from a pile is thrown: it rises a little on the way and lands turning straight
    const kf = arc && !calm()
      ? [{ transform: `translate(${dx}px,${dy}px) scale(${sc}) rotate(${arc}deg)` },
         { transform: `translate(${dx * 0.4}px,${dy * 0.4 - Math.min(30, Math.hypot(dx, dy) * 0.14)}px) scale(${(sc + 1) / 2 + 0.08}) rotate(${arc * 0.3}deg)`, offset: 0.55 },
         { transform: 'translate(0,0) scale(1) rotate(0deg)' }]
      : [{ transform: `translate(${dx}px,${dy}px) scale(${sc})` }, { transform: 'translate(0,0) scale(1)' }];
    el.animate(kf, { duration: dur || 430, delay: delay || 0, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
  }
  function moves(snap, o) {
    const pileAt = c => { const p = $('pile' + c).getBoundingClientRect(); return p.width ? { left: p.left + 8, top: p.top + 2, width: p.width - 16, height: (p.width - 16) * 1.4 } : null; };
    let k = 0;
    for (const [u, el] of els) {
      if (!el.isConnected) continue;
      const to = el.getBoundingClientRect();
      const from = snap.get(u);
      if (from) { slide(el, from, to); continue; }
      const loc = locate(u), c = loc ? loc.t.c : el._t ? el._t.c : 0, pile = pileAt(c);
      if (pile && o.dealNew) { slide(el, pile, to, (k++) * 55, 520, k % 2 ? -16 : 16); continue; }
      if (pile && loc && loc.hold) { slide(el, pile, to, 0, 500, c ? 12 : -12); continue; }
      if (el.animate) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    }
  }

  // ---------------- selection ----------------
  const canPick = () => !!(V && V.opt && (V.opt.k === 'guess' || V.opt.k === 'decide') && !st.sent && !st.stop);
  function applySel() {
    const R = V && V.R;
    const revU = R && V.opt && V.opt.k === 'reveal' && st.rev >= 0 && R.rows[V.me] && R.rows[V.me][st.rev] ? R.rows[V.me][st.rev].u : -1;
    const selU = st.sel ? st.sel.u : null;
    for (const [u, el] of els) {
      el.classList.toggle('sel', u === selU || u === revU);
      el.classList.toggle('peeked', !!(st.peek && st.peek.u === u));
      // your pending guess sits on the tile you picked: a question mark until you choose a number
      let g = el.querySelector(':scope > .gv.pick');
      if (u !== selU) { if (g) g.remove(); continue; }
      const val = st.val == null ? '?' : String(st.val);
      if (!g) { if (el.querySelector(':scope > .gv')) continue; g = document.createElement('div'); g.className = 'gv pick'; g._v = null; el.appendChild(g); }
      if (g._v !== val) { const first = g._v == null; g._v = val; g.innerHTML = lensHTML(st.val, null); if (!first) { g.classList.remove('swap'); void g.offsetWidth; g.classList.add('swap'); } }
    }
    const pick = canPick();
    for (const b of blocks.values()) b.row.classList.toggle('pick', pick && !(R && R.out.includes(+b.root.dataset.s)));
    $('myRow').classList.toggle('revealing', !!(V && V.opt && V.opt.k === 'reveal' && !st.sent));
    const padOn = !!(st.sel || st.peek);
    const tbl = $('tbl');
    if (tbl.classList.contains('padon') !== padOn) { tbl.classList.toggle('padon', padOn); if (V) requestAnimationFrame(() => layout(V)); }
  }
  // a new state: anything half-chosen goes, except a tile you're only looking at
  function tidy(v, changed) {
    if (changed) { st.sel = null; st.val = null; st.rev = -1; st.stop = false; st.sent = false; }
    if (st.peek) { const l = locate(st.peek.u, v); if (!l || l.t.open || l.hold || l.s === v.me || (v.R && v.R.phase === 'end') || canPickIn(v)) st.peek = null; }
  }
  const canPickIn = v => !!(v.opt && (v.opt.k === 'guess' || v.opt.k === 'decide'));

  // ---------------- the prompt, the buttons and the pad ----------------
  function hints(v) {
    if (P.hints === 'off') return null;
    if (hintC && hintC.evn === v.evn && hintC.me === v.me && hintC.mode === P.hints && hintC.no === v.R.no) return hintC.P;
    let Pp = null;
    try { Pp = P.hints === 'exact' ? (AI.infer(v) || AI.simple(v)) : AI.simple(v); } catch (e) { Pp = null; }
    hintC = { evn: v.evn, me: v.me, mode: P.hints, no: v.R.no, P: Pp };
    return Pp;
  }
  function padHTML(v, u, live) {
    const loc = locate(u, v); if (!loc || loc.hold) return '';
    const t = loc.t, Pp = hints(v), arr = Pp && Pp[loc.s] && Pp[loc.s][loc.i];
    const exact = P.hints === 'exact' && arr;
    let best = 0; if (exact) for (let x = 0; x < 13; x++) best = Math.max(best, arr[x]);
    const vals = []; for (let x = 0; x < 12; x++) vals.push(x); if (v.rules.keys) vals.push(KEYV);
    return `<div class="pad ${t.c ? 'w' : 'k'}${live ? '' : ' peek'}" style="grid-template-columns:repeat(${vals.length > 12 ? 7 : 6},minmax(0,1fr))">` + vals.map(x => {
      const wrong = (t.bad || []).includes(x);
      let cls = 'pk';
      if (P.hints !== 'off') { if (wrong) cls += ' wrong'; else if (arr && arr[x] < 1e-9) cls += ' no'; else if (exact && arr[x] >= best - 1e-9) cls += ' best'; }
      if (live && st.val === x) cls += ' on';
      const pct = exact && !wrong && arr[x] > 1e-9 ? pctTxt(arr[x]) : '';
      return `<button class="${cls}" data-v="${x}" aria-label="${x === KEYV ? T('keyName') : x}">${x === KEYV ? keySvg('') : `<b>${x}</b>`}${pct ? `<i>${pct}</i>` : ''}</button>`;
    }).join('') + '</div>';
  }
  const prompt = (txt, dim, extra) => `<div class="prompt${dim ? ' dim' : ''}"><span>${txt}</span><span class="sec" data-sec hidden></span>${extra || ''}</div>`;
  const btn = (act, cls, html, dis) => `<button class="btn ${cls}" data-act="${act}"${dis ? ' disabled' : ''}>${html}</button>`;
  function paintDock(v) {
    const d = $('dock'), R = v.R, me = v.me, o = v.opt;
    let h = '';
    if (!R || R.phase === 'end') { setHTML(d, ''); return; }
    const inRound = R.ps.includes(me);
    const peekPad = () => st.peek ? `<div class="bar">${prompt(T('pCould'), true)}</div>` + padHTML(v, st.peek.u, false) : '';
    const auto = v.seats[me] && v.seats[me].auto && inRound && !R.out.includes(me);
    if (room.paused) h = prompt(T('pausedBy'), true);
    else if (auto) h = `<div class="bar">${prompt(T('autoOn'), true)}${btn('takeover', 'gold sm', T('takeOver'))}</div>`;
    else if (!inRound) h = prompt(T('pSpect'), true) + peekPad();
    else if (R.phase === 'setup') h = o && o.k === 'place' ? prompt(T('pKey')) : prompt(T(R.go ? 'pKeyWait' : 'pArrange'), true);
    else if (R.out.includes(me)) h = (st.peek ? '' : prompt(T('pOut'), true)) + peekPad();
    else if (R.cur === me && o) {
      if (o.k === 'draw') {
        h = prompt(T('pDraw')) + `<div class="acts">` +
          btn('draw0', 'dk', `${backSvg(0, 'mk')}${T('Black')} <small class="num">${o.c[0]}</small>`, !o.c[0] || st.sent) +
          btn('draw1', 'dw', `${backSvg(1, 'mk')}${T('White')} <small class="num">${o.c[1]}</small>`, !o.c[1] || st.sent) + '</div>';
      } else if (o.k === 'guess' || o.k === 'decide') {
        const dec = o.k === 'decide';
        if (st.stop) h = prompt(T('pWhere')) + `<div class="acts">${btn('unstop', 'glass', T('back'))}</div>`;
        else if (st.sel) {
          const go = st.val == null ? '' : btn('guess', 'gold sm', st.val === KEYV ? T('guessKey') : T('guessBtn', { v: st.val }), st.sent);
          h = `<div class="bar">${prompt(T('pGuess'))}${dec ? btn('stop', 'glass sm', T('stop'), st.sent) : ''}${go}</div>` + padHTML(v, st.sel.u, !st.sent);
        } else {
          h = prompt(dec ? T(R.hold ? 'pHit' : 'pHitNo') : T(R.hold ? 'pPick' : 'pPickEmpty'));
          if (dec) h += `<div class="acts">${btn('stop', 'jade', T('stop'), st.sent)}</div>`;
        }
      } else if (o.k === 'reveal') {
        h = prompt(T('pReveal')) + (st.rev >= 0 ? `<div class="acts">${btn('reveal', 'red', T('revealBtn'), st.sent)}</div>` : '');
      }
    } else if (R.phase === 'play') {
      const n = v.seats[R.cur] ? esc(v.seats[R.cur].name) : '';
      const key = R.stage === 'draw' ? 'pWaitDraw' : R.stage === 'decide' ? 'pWaitMore' : R.stage === 'reveal' ? 'pWaitReveal' : 'pWaitGuess';
      h = st.peek ? peekPad() : prompt(T(key, { n }), true) + (P.hints !== 'off' ? `<div class="hintln">${T('pPeek')}</div>` : '');
    }
    if (setHTML(d, h)) dockMotion(d);
  }
  // the pad's keys pop up one after another when it opens for a tile, the buttons rise in, and a new prompt fades in;
  // a repaint of the same pad or prompt (a key tapped, a clock tick) stays still
  function dockMotion(d) {
    if (!d.animate) return;
    const pad = d.querySelector('.pad'), pu = pad ? (st.sel || st.peek || {}).u : null;
    if (pad && pu !== d._padU) pad.querySelectorAll('.pk').forEach((k, i) => k.animate([{ opacity: 0, transform: 'translateY(10px) scale(.85)' }, { opacity: getComputedStyle(k).opacity, transform: 'none' }], { duration: 300, delay: i * 14, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'backwards' }));
    d._padU = pu;
    const acts = d.querySelector('.acts'), ak = acts ? [...acts.querySelectorAll('[data-act]')].map(b => b.dataset.act).join() : '';
    if (acts && ak !== d._acts) acts.querySelectorAll('.btn').forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(12px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 40 + i * 60, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'backwards' }));
    d._acts = ak;
    const pr = d.querySelector('.prompt > span'), tx = pr ? pr.textContent : '';
    if (pr && d._pr != null && tx !== d._pr) pr.parentNode.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
    d._pr = tx;
  }

  // ---------------- taps ----------------
  function send(a) {
    if (st.sent) return;
    st.sent = true;
    const r = cb.act(a);
    if (r === false || (typeof r === 'string' && r !== 'ok')) st.sent = false;
    if (V) { paintDock(V); paintPiles(V); applySel(); }
  }
  function onTile(u) {
    if (!V || !V.R || V.R.phase === 'end') return;
    const loc = locate(u); if (!loc || loc.hold) return;
    const R = V.R, me = V.me, o = V.opt;
    if (loc.s === me) {
      if (o && o.k === 'reveal' && !loc.t.open && !st.sent) { st.rev = st.rev === loc.i ? -1 : loc.i; SND.play('select'); paintDock(V); applySel(); }
      return;
    }
    if (loc.t.open || R.out.includes(loc.s)) return;
    if (canPick()) {
      if (st.sel && st.sel.u === u) { st.sel = null; st.val = null; } else { st.sel = { s: loc.s, u }; st.val = null; }
      st.peek = null;
      SND.play('select'); paintDock(V); applySel();
      return;
    }
    if (R.cur === me && o) return;
    if (P.hints === 'off') return;
    st.peek = st.peek && st.peek.u === u ? null : { s: loc.s, u };
    SND.play('select'); paintDock(V); applySel();
  }
  function pickVal(x) { st.val = x; SND.play('tap'); paintDock(V); applySel(); }
  function onKey(x) {
    if (!st.sel || st.sent || !canPick()) return;
    if (st.val === x) { sendGuess(); return; }
    pickVal(x);
  }
  function sendGuess() {
    if (!st.sel || st.val == null) return;
    const loc = locate(st.sel.u); if (!loc || loc.hold) return;
    send({ k: 'guess', t: loc.s, i: loc.i, v: st.val });
  }
  function onBtn(a) {
    if (a === 'takeover') { cb.act({ k: '_auto', on: false }); SND.play('tap'); return; }
    if (!V || !V.opt) return;
    if (a === 'draw0' || a === 'draw1') { send({ k: 'draw', c: a === 'draw1' ? 1 : 0 }); return; }
    if (a === 'guess') { sendGuess(); return; }
    if (a === 'stop') {
      const sl = V.opt.slots || [];
      if (sl.length > 1) { st.stop = true; st.sel = null; st.val = null; SND.play('tap'); render(V, {}); return; }
      send({ k: 'stop' });
      return;
    }
    if (a === 'unstop') { st.stop = false; render(V, {}); return; }
    if (a === 'reveal' && st.rev >= 0) send({ k: 'reveal', i: st.rev });
  }
  function onSlot(at) {
    if (!V || !V.opt) return;
    if (V.opt.k === 'place') { send({ k: 'place', at }); return; }
    if (V.opt.k === 'decide' && st.stop) send({ k: 'stop', at });
  }
  function onDraw(c) { if (V && V.opt && V.opt.k === 'draw' && V.opt.c[c] > 0) send({ k: 'draw', c }); }
  $('tbl').addEventListener('click', e => {
    const sl = e.target.closest('.slot'); if (sl) { onSlot(+sl.dataset.at); return; }
    const pk = e.target.closest('.pk'); if (pk) { onKey(+pk.dataset.v); return; }
    const b = e.target.closest('[data-act]'); if (b) { if (!b.disabled) onBtn(b.dataset.act); return; }
    const t = e.target.closest('.tile[data-u]'); if (t) { onTile(+t.dataset.u); return; }
    const pile = e.target.closest('.pile'); if (pile) { onDraw(+pile.dataset.c); return; }
    if (e.target.closest('.ticker')) { SND.play('tap'); cb.onLog(); }
  });
  // with a keyboard: the arrows walk along the hidden tiles, the digits name a number (1 then 0 or 1 makes 10 or 11),
  // K names the key, Enter guesses, Escape lets go. B and W draw black and white; S stops after a hit
  let lastDigit = { d: -1, at: 0 };
  function stepSel(dir) {
    const list = [...document.querySelectorAll('#opps .row.pick .tile.back')];
    if (!list.length) return;
    let i = st.sel ? list.findIndex(x => +x.dataset.u === st.sel.u) : -1;
    i = i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length;
    const u = +list[i].dataset.u, loc = locate(u); if (!loc) return;
    st.sel = { s: loc.s, u }; st.val = null; st.peek = null;
    SND.play('select'); paintDock(V); applySel();
  }
  document.addEventListener('keydown', e => {
    if ($('game').hidden || sheetOn || !$('overlay').hidden || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '') || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key, o = V && V.opt;
    if (k === 'Escape' && (st.sel || st.peek || st.stop)) { st.sel = null; st.val = null; st.peek = null; st.stop = false; if (V) render(V, {}); return; }
    if ((k === 'Enter' || k === ' ') && e.target && e.target.id === 'ticker') { e.preventDefault(); cb.onLog(); return; }
    if (!o || st.sent) return;
    if (o.k === 'draw') { if (k === 'b' || k === 'B') onDraw(0); else if (k === 'w' || k === 'W') onDraw(1); return; }
    if (o.k !== 'guess' && o.k !== 'decide') return;
    if (st.stop) return;
    if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); stepSel(k === 'ArrowLeft' ? -1 : 1); return; }
    if (k === 'Enter') { if (st.sel && st.val != null) sendGuess(); return; }
    if (o.k === 'decide' && !st.sel && (k === 's' || k === 'S')) { onBtn('stop'); return; }
    if (!st.sel || !canPick()) return;
    if (/^[0-9]$/.test(k)) {
      const d = +k, now = Date.now(), two = lastDigit.d === 1 && now - lastDigit.at < 900 && d < 2;
      lastDigit = { d: two ? -1 : d, at: now };
      pickVal(two ? 10 + d : d);
    } else if ((k === 'k' || k === 'K') && V.rules.keys) pickVal(KEYV);
  });

  // ---------------- events ----------------
  function evText(e, v) {
    const n = nm(v, e.s);
    let s = '';
    if (e.k === 'play') s = v.R.first === v.me ? T('tPlayYou') : T('tPlay', { n: nm(v, v.R.first) });
    else if (e.k === 'draw') s = T('tDraw', { n, c: T(e.c ? 'white' : 'black') });
    else if (e.k === 'guess') {
      let c = 0;
      if (e.ok) c = CX.colorOf(e.id);
      else { const el = els.get(e.u), l = locate(e.u, v); c = l ? l.t.c : el && el._t ? el._t.c : 0; }
      s = e.ok ? T('tHit', { n, t: e.t === v.me ? T('yourTile') : T('theirTile', { n: nm(v, e.t) }), v: chip(c, e.v) }) : T('tMiss', { n, v: chip(c, e.v) });
    } else if (e.k === 'flip') s = T('tFlip', { n, v: chip(CX.colorOf(e.id), CX.valOf(e.id)) });
    else if (e.k === 'stop') s = T('tStop', { n });
    else if (e.k === 'out') s = e.s === v.me ? T('tOutYou') : T('tOut', { n });
    else if (e.k === 'end') s = e.win === v.me ? T('tWinYou') : T('tWin', { n: nm(v, e.win) });
    return s ? cap(s) : '';
  }
  // an event goes on the ticker (its two newest lines) and into the round's log, which keeps them all in order
  function pushLog(e, v, quiet) {
    const h = evText(e, v);
    if (!h) return;
    if (!hist.some(x => x.n === e.n)) { hist.push({ n: e.n, h, kind: e.k === 'guess' ? (e.ok ? 'hit' : 'miss') : (e.k === 'out' || e.k === 'end' || e.k === 'play') ? 'big' : '' }); hist.sort((a, b) => a.n - b.n); }
    if (quiet) return;
    log.unshift(h); log = log.slice(0, 2);
    paintTicker(true);
  }
  function paintTicker(flash) {
    const t = $('ticker');
    t.innerHTML = log.length ? `<div class="l1">${log[0]}</div><div class="l2">${log[1] ? `<span>${log[1]}</span>` : ''}<span class="more">${icon('log', '')}</span></div>` : '';
    t.setAttribute('aria-label', T('hLog'));
    if (flash) { t.classList.remove('flash'); t.offsetWidth; t.classList.add('flash'); }
  }
  const avatarOf = s => { const host = V && s === V.me ? $('myPlate') : blocks.get(s) && blocks.get(s).plate; const a = host && host.querySelector('.av'); return a && a.isConnected ? a : null; };
  async function playGuess(e, v) {
    const el = els.get(e.u);
    const who = v.seats[e.s];
    streak = e.ok ? { s: e.s, n: streak.s === e.s ? streak.n + 1 : 1 } : { s: -1, n: 0 };
    if (!el || !el.isConnected) { SND.play(e.ok ? 'hit' : 'miss'); pushLog(e, v); return; }
    // the lens: yours is already on the tile if you have just picked it
    let g = el.querySelector(':scope > .gv');
    if (!g) { g = document.createElement('div'); el.appendChild(g); }
    g.className = 'gv'; g._v = null;
    g.innerHTML = lensHTML(e.v, who);
    el.classList.add('aim');
    const av = avatarOf(e.s);
    const line = aimLine(av && av.getBoundingClientRect(), el.getBoundingClientRect());
    SND.play('guess');
    await sleep(HOLD_MS);
    el.classList.remove('aim');
    line.end(e.ok);
    g.querySelector('.gb').innerHTML = icon(e.ok ? 'check' : 'cross', '');
    if (e.ok) {
      const mine = e.t === v.me;
      g.classList.add('ok');
      paintTile(el, { c: CX.colorOf(e.id), v: CX.valOf(e.id), open: true, bad: [] }, { mine }, { delay: 0 });
      el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 650);
      SND.play(mine ? 'crack' : 'hit', 0, streak.n);
      const r = el.getBoundingClientRect();
      sparks(r, true); wave(el, true); dialNotch();
      if (mine) { edgeFlash('hurt'); SND.vib([50, 40, 70]); } else { if (e.s === v.me) edgeFlash('glad'); SND.vib(25); }
      if (streak.n >= 2) floaty(r.left + r.width / 2, r.top - 4, esc(T('fxStreak', { n: streak.n })));
    } else {
      g.classList.add('no');
      el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 500); wave(el, false);
      SND.play('miss');
      if (e.s === v.me) SND.vib(70);
      // the wrong number drops out of the lens and lands under the tile as a note
      setTimeout(() => {
        const t0 = el._t || { c: 0 }, bad = (t0.bad || []).slice();
        if (!bad.includes(e.v)) bad.push(e.v);
        paintTile(el, Object.assign({}, t0, { bad }), el._o || {});
        const nb = el.querySelector('.bad > :last-child');
        if (nb && nb.animate) nb.animate([{ opacity: 0, transform: 'translateY(-10px) scale(1.6)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.2,.9,.3,1.4)', fill: 'backwards' });
      }, 380);
    }
    pushLog(e, v);
    await sleep(LAND_MS);
    g.remove();
  }
  function after(evs, v) {
    const me = v.me, R = v.R;
    const lastTurn = evs.filter(e => e.k === 'turn').pop();
    for (const e of evs) {
      if (e.k === 'guess') continue;
      if (e.k !== 'turn' && e.k !== 'deal') pushLog(e, v);
      if (e.k === 'deal') { SND.play('deal'); fxRound(R.no); }
      else if (e.k === 'draw') SND.play('draw');
      else if (e.k === 'flip') SND.play('flip', 0.12);
      else if (e.k === 'stop') SND.play('place');
      else if (e.k === 'out') {
        SND.play('out', 0.25);
        if (e.s === me) fx(T('fxOut'), true);
        else if (R.phase !== 'end') { const b = blocks.get(e.s); if (b) stampOn(b.root, T('fxOut')); }
      }
      else if (e === lastTurn && e.s === me && R.phase === 'play') { SND.play('turn', 0.1); SND.vib(30); attention(true); const m = $('mine'); m.classList.remove('turn'); void m.offsetWidth; m.classList.add('turn'); clearTimeout(m._tt); m._tt = setTimeout(() => m.classList.remove('turn'), 1400); }
    }
    if (R.phase === 'end' && endShown !== R.no) {
      endShown = R.no;
      const win = R.win === me;
      setTimeout(() => { fx(T(win ? 'fxWin' : 'fxLose'), !win, win); SND.play(win ? 'win' : 'end'); if (win) confetti(); }, 500);
      setTimeout(() => cb.onEnd(V), 2300);
    }
  }
  // what counts as a new state: placing a key moves no event counter, so the stage and the options count too
  const sigOf = v => v.evn + '|' + (v.R ? [v.R.no, v.R.phase, v.R.stage, v.R.cur, (v.R.setup || []).length, v.R.go ? 1 : 0, v.opt ? v.opt.k : ''].join(',') : '');
  async function playView(v) {
    const R = v.R;
    const prevSig = V ? sigOf(V) : '', sameRound = !!(V && V.R && R && V.R.no === R.no);
    if (!R) { V = v; tidy(v, true); render(v, {}); return; }
    if (R.no !== roundNo) { roundNo = R.no; els = new Map(); log = []; hist = []; streak = { s: -1, n: 0 }; paintTicker(false); st.peek = null; }
    const evs = (R.ev || []).filter(e => e.n > seenN);
    const first = evs[0];
    const anim = !!first && (V ? (first.n === seenN + 1 || first.k === 'deal') : first.k === 'deal') && evs.length <= 12 && document.visibilityState === 'visible';
    if (evs.length) seenN = evs[evs.length - 1].n;
    if (!anim) {
      const quiet = sameRound && !evs.length && document.visibilityState === 'visible';
      V = v; tidy(v, sigOf(v) !== prevSig);
      render(v, { anim: quiet });
      const told = evs.filter(e => e.k !== 'turn' && e.k !== 'deal');
      told.forEach((e, i) => pushLog(e, v, i < told.length - 2));
      if (R.phase === 'end' && endShown !== R.no) { endShown = R.no; cb.onEnd(v); }
      return;
    }
    // a run of hits belongs to one turn: a guess after someone else's turn began starts a new run
    for (const e of evs) { if (e.k === 'turn') streak = { s: -1, n: 0 }; else if (e.k === 'guess') await playGuess(e, v); }
    V = v; tidy(v, sigOf(v) !== prevSig);
    render(v, { anim: true, dealNew: evs.some(e => e.k === 'deal' || e.k === 'play') });
    after(evs, v);
  }
  async function pump() {
    while (next) {
      const v = next; next = null;
      busy = true;
      try { await playView(v); } catch (e) { console.error(e); try { V = v; render(v, {}); } catch (e2) {} }
      busy = false;
    }
  }
  function update(v, r) {
    room = r || {};
    clock = room.clock ? { seats: room.clock.seats, end: Date.now() + room.clock.left, total: room.clock.total || 1 } : null;
    if (!busy && V && v.R && V.R && !next && sigOf(v) === sigOf(V)) { V = v; render(v, {}); return; }
    next = v;
    if (!busy) pump();
  }

  // ---------------- the clock ----------------
  let tickS = -1;
  function tick() {
    if (!V || !V.R) return;
    const c = clock, now = Date.now();
    const rings = new Map();
    for (const [s, b] of blocks) rings.set(s, b.plate.querySelector('.ring'));
    rings.set(V.me, $('myPlate').querySelector('.ring'));
    for (const [s, r] of rings) {
      if (!r) continue;
      const on = !!(c && c.seats.includes(s) && !room.paused);
      r.hidden = !on;
      if (on) { const left = Math.max(0, c.end - now); const f = clamp(left / c.total, 0, 1); r.querySelector('circle').setAttribute('stroke-dashoffset', String(100 - f * 100)); r.classList.toggle('low', left < 10000); }
    }
    const mine = !!(c && c.seats.includes(V.me) && !room.paused);
    const sec = $('dock').querySelector('[data-sec]');
    if (sec) {
      sec.hidden = !mine;
      if (mine) { const left = Math.min(V.rules.timer || 999, Math.max(0, Math.ceil((c.end - now) / 1000))); sec.textContent = T('leftSec', { n: left }); sec.classList.toggle('low', left <= 10); }
    }
    // the last five seconds of your own clock tick
    if (mine && V.opt) { const left = Math.ceil((c.end - now) / 1000); if (left >= 1 && left <= 5 && left !== tickS) { tickS = left; SND.play('tick'); } } else tickS = -1;
    if (!(V.opt && V.R.phase === 'play' && V.R.cur === V.me)) attention(false);
  }
  setInterval(tick, 250);
  addEventListener('resize', () => { if (V && !$('game').hidden) layout(V); });

  // a chat line or an emoji, next to whoever said it
  function bubble(s, text, emo) {
    if (!V) return;
    const host = s === V.me ? $('mine') : blocks.get(s) && blocks.get(s).root;
    if (!host || host.hidden) { toast(`<b>${esc(V.seats[s] ? V.seats[s].name : '')}</b> ${esc(text)}`, 2600); return; }
    let b = host.querySelector(':scope > .bubble');
    if (!b) { b = document.createElement('div'); b.className = 'bubble'; host.appendChild(b); }
    b.classList.toggle('emo', !!emo);
    b.textContent = text;
    const nmEl = (s === V.me ? $('myPlate') : blocks.get(s).plate).querySelector('.nm');
    if (nmEl && !host.classList.contains('side')) {
      const a = nmEl.getBoundingClientRect(), hr = host.getBoundingClientRect();
      b.style.left = Math.round(a.right - hr.left + 8) + 'px'; b.style.maxWidth = Math.max(110, Math.round(hr.right - a.right - 14)) + 'px';
    } else { b.style.left = ''; b.style.maxWidth = ''; }
    requestAnimationFrame(() => b.classList.add('show'));
    clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), 3400);
    if (emo) emoFly(avatarOf(s), text);
  }
  return {
    init(o) { cb = Object.assign(cb, o); },
    update, bubble, layout: () => V && layout(V),
    unlock() { st.sent = false; if (V) { paintDock(V); paintPiles(V); applySel(); } },
    refresh() { hintC = null; if (V) render(V, {}); },   // a setting or the language changed
    get view() { return V; }, get busy() { return busy || !!next; }, get log() { return hist; }, GUESS_MS,
  };
})();
