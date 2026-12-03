// ===== lobby: name and avatar, join / host / practice, records, save code, settings, rules =====
function applyStatic() {
  document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = T(el.dataset.t); });
  $('nick').placeholder = T('namePh');
  $('btnLang').querySelector('span').textContent = T('langBtn');
  $('meAv').setAttribute('aria-label', T('pickAv'));
  document.title = T('title');
  paintHero();
}
// the three pieces above the title
function paintHero() {
  const h = $('hart');
  h.querySelectorAll('.hp').forEach(x => x.remove());
  [20, 8, 13].forEach((pc, i) => { h.insertAdjacentHTML('beforeend', pcHTML(pc, 'hp h' + i)); });
}
// a tap on one of the three pieces makes it jump, with the sound of that piece being put down
$('hart').addEventListener('click', e => {
  const p = e.target.closest('.hp'); if (!p) return;
  p.classList.remove('tap'); void p.offsetWidth; p.classList.add('tap'); AU.move(p.classList.contains('h0') ? 4 : p.classList.contains('h1') ? 0 : 5);
  clearTimeout(p.tapT); p.tapT = setTimeout(() => p.classList.remove('tap'), 700);
});
// slow specks of gold dust drifting up behind the lobby
(function motes() {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let h = ''; for (let i = 0; i < 11; i++) h += `<i style="--x:${(4 + r() * 92).toFixed(1)}%;--s:${(3 + r() * 5).toFixed(1)}px;--d:${(15 + r() * 14).toFixed(1)}s;--dl:${(-r() * 26).toFixed(1)}s;--o:${(.22 + r() * .4).toFixed(2)};--dx:${(r() * 80 - 40).toFixed(0)}px"></i>`;
  $('motes').innerHTML = h;
})();
function paintMe(pop) {
  const m = $('meAv');
  m.innerHTML = avSvg(myAv) + '<i class="me-edit"><svg viewBox="0 0 24 24"><use href="#i-down"/></svg></i>';
  m.setAttribute('aria-label', T('pickAv')); m.setAttribute('aria-expanded', $('meCard').classList.contains('open'));
  if (pop) { m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); }
  const g = $('avs'); g.innerHTML = '';
  AV.AVATARS.forEach((a, i) => {
    const b = document.createElement('button');
    b.className = i === myAv ? 'on' : '';
    b.setAttribute('aria-label', a.en);
    b.innerHTML = avSvg(i);
    b.onclick = () => { if (myAv == i) return; myAv = i; store.set('av', i); paintMe(true); AU.select(); };
    g.appendChild(b);
  });
}
// the avatars are open on a first visit (no name yet) and folded away after that
$('meCard').classList.toggle('open', !myName);
$('meAv').onclick = () => { const o = $('meCard').classList.toggle('open'); $('meAv').setAttribute('aria-expanded', o); AU.select(); setTimeout(dockSync, 380); };
// The main button of the open pane (start, open a room) stays in reach: while its own place is below the screen,
// a copy of it floats at the bottom. The two meet exactly when the real one scrolls into view.
const dockReal = () => [$('btnSolo'), $('btnPvp'), $('btnCreate')].find(b => b.offsetParent !== null);
function dockSync() {
  const d = $('dock'), real = screen() == 'lobby' ? dockReal() : null;
  if (!real) { d.classList.remove('on'); return; }
  const r = real.getBoundingClientRect(), box = real.closest('.box').getBoundingClientRect(), pad = parseFloat(getComputedStyle(d).paddingBottom) || 12;
  const need = r.bottom > innerHeight - pad + 1;
  if (need) {
    d.style.left = box.left + 'px'; d.style.right = 'auto'; d.style.width = box.width + 'px'; d.style.setProperty('--dp', (r.left - box.left) + 'px');
    const b = $('dockBtn'); if (b.textContent != real.textContent) b.textContent = real.textContent;
  }
  d.classList.toggle('on', need);
}
$('dockBtn').onclick = () => { const real = dockReal(); if (real) real.click(); };
$('lobby').addEventListener('scroll', () => { if (dockSync.q) return; dockSync.q = 1; requestAnimationFrame(() => { dockSync.q = 0; dockSync(); }); }, { passive: true });
// everything in the lobby that depends on the size of the screen or on what is showing
function lobbySync() { demoSync(); dockSync(); }
$('nick').value = myName;
$('nick').addEventListener('input', () => { $('lobErr').textContent = ''; myName = $('nick').value.trim().slice(0, 10); store.set('name', myName || null); });
function needName() {
  const n = $('nick').value.trim().slice(0, 10);
  if (!n) { $('lobErr').textContent = T('needName'); $('nick').focus(); return false; }
  myName = n; store.set('name', n); return true;
}
function segRow(box, lab, items, cur, set) {
  const l = document.createElement('span'); l.textContent = lab; box.appendChild(l);
  const seg = document.createElement('div'); seg.className = 'seg';
  for (const [v, txt] of items) {
    const b = document.createElement('button');
    b.innerHTML = txt; b.className = v === cur ? 'on' : '';
    b.onclick = () => { set(v); AU.select(); };
    seg.appendChild(b);
  }
  box.appendChild(seg);
}
const sideItems = () => [['red', sideDot(0) + T('oRed')], ['black', sideDot(1) + T('oBlack')], ['rand', T('oRand')]];
const clockItems = () => [0, 10, 20, 30].map(v => [v, v ? T('oMin', { n: v }) : T('oNoClock')]);
function renderOpts() {
  const st = DB.settings;
  let box = $('optsHost'); box.innerHTML = '';
  segRow(box, T('oHostSide'), sideItems(), st.hostSide, v => { st.hostSide = v; save(); renderOpts(); });
  segRow(box, T('oClock'), clockItems(), st.hostClock, v => { st.hostClock = v; save(); renderOpts(); });
  box = $('optsAi'); box.innerHTML = '';
  segRow(box, T('oSide'), [[0, sideDot(0) + T('oRed')], [1, sideDot(1) + T('oBlack')], [2, T('oRand')]], st.side, v => { st.side = v; save(); renderOpts(); });
  segRow(box, T('oEngine'), [['muyi', T('engMuyi')], ['pf', T('engPf')]], st.engine, v => { st.engine = v; save(); if (v == 'pf') PF.load(); renderHome(); });
}
function setTab(k) {
  DB.settings.tab = k; save();
  const i = ['join', 'host', 'solo'].indexOf(k);
  $('tabs').querySelector('.pill').style.transform = `translateX(${i * 100}%)`;
  $('tabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === k));
  $('paneJoin').hidden = k !== 'join'; $('paneHost').hidden = k !== 'host'; $('paneSolo').hidden = k !== 'solo';
  $('lobErr').textContent = ''; dockSync();
}
$('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { setTab(b.dataset.tab); AU.select(); });
$('joinCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); $('lobErr').textContent = ''; });
$('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });
$('btnJoin').onclick = () => {
  if (!needName()) return;
  const c = $('joinCode').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(c)) { $('lobErr').textContent = T('badCode'); return; }
  startClient(c);
};
$('btnCreate').onclick = () => { if (!needName()) return; startHost({}); };
$('btnRules').onclick = () => showRules();
$('btnLang').onclick = () => { I18.setLang(zh() ? 'en' : 'zh'); refreshLang(); AU.select(); };

// ---- wide screens: a small board under the title plays a short game by itself (no sound) ----
const DEMO_LINE = 'h2e2h9g7h0g2i9h9i0h0b9c7b0c2b7a7a0a1g6g5h0h4g9e7a1d1c7e8b2b8h7h6d1d7e8g9b8d8g7f5e2e6f9e8h4f4h6h2f4f5h2c2d7e7c2e2g0e2a7d7f5f8a9a8e7e8';
const DM = { b: null, W: 0, on: false, t: 0, t2: 0, i: 0, pos: null, moves: null };
function demoReset(drop) {
  const B = DM.b; DM.i = 0; DM.pos = new E.Position(); DM.pos.startpos();
  B.setPosition(DM.pos.sq, false); B.marks({ sel: -1, check: -1, last: null }); $('demoCap').innerHTML = '';
  if (drop) B.dropIn(true);
}
function demoStep() {
  clearTimeout(DM.t); if (!DM.on) return;
  const B = DM.b, p = DM.pos;
  if (DM.i >= DM.moves.length) { DM.t = setTimeout(() => { if (!DM.on) return; demoReset(true); DM.t = setTimeout(demoStep, 2000); }, 4600); return; }
  const mv = DM.moves[DM.i], red = p.sd == 0, cap = p.sq[DST(mv)], txt = notation(p, mv), no = (DM.i >> 1) + 1;
  if (!p.makeMove(mv)) { DM.i = DM.moves.length; DM.t = setTimeout(demoStep, 600); return; }
  DM.i++;
  const chk = p.inCheck(), mate = chk && p.isMate(), k = p.kingSq[p.sd], n = DM.i;
  const land = B.setPosition(p.sq, true, { mv, sound: false });
  B.marks({ sel: -1, check: chk ? k : -1, last: [SRC(mv), DST(mv)], land });
  if (chk) { clearTimeout(DM.t2); DM.t2 = setTimeout(() => { if (DM.on && DM.i == n) B.checkFx(k, checkers(p), mate); }, land + 40); }
  $('demoCap').innerHTML = `<i>${no}.</i><b class="${red ? 'r' : 'k'}">${txt}</b>${mate ? `<em>${T('reasons').mate}</em>` : chk ? `<em>${T('chkChip')}</em>` : ''}`;
  DM.t = setTimeout(demoStep, 1300 + (cap ? 250 : 0) + (chk ? 350 : 0));
}
// called when a screen is shown, the window changes size, the tab is hidden, or a setting changes
function demoSync() {
  const el = $('demo'), want = screen() == 'lobby' && isWide() && fxLv() > 0 && !document.hidden;
  if (!want) { DM.on = false; clearTimeout(DM.t); if (!isWide() || !fxLv()) el.hidden = true; return; }
  el.hidden = false;
  // as wide as the room under the tagline allows; no demo if that is too small to read
  if (!DM.b) DM.b = Board($('dBoard'), { fxCap: 1 });
  // (offsets, not client rects: those move while the lobby's entrance animation runs)
  const hero = el.parentElement, top = Math.max(parseFloat(getComputedStyle(hero).top) || 0, hero.offsetTop - $('lobby').scrollTop) + el.offsetTop;
  const W = Math.floor(Math.min(340, (innerHeight - top - 58) / DM.b.ratio()));
  if (W < 232) { el.hidden = true; DM.on = false; clearTimeout(DM.t); return; }
  if (!DM.moves) DM.moves = DEMO_LINE.match(/.{4}/g).map(E.iccs);
  if (DM.W != W) { DM.W = W; DM.b.size(W); if (!DM.pos) demoReset(false); else DM.b.setPosition(DM.pos.sq, false); }
  if (!DM.on) { DM.on = true; clearTimeout(DM.t); DM.t = setTimeout(demoStep, DM.i ? 700 : 1500); }
}
document.addEventListener('visibilitychange', demoSync);

// ---- practice: the computer opponent ----
const lvLadder = $('ladder');
function statOf(lv, eng) { return DB.stats[statKey(lv, eng)] || { w: 0, d: 0, l: 0 }; }
function renderEngineNote() {
  const st = DB.settings, n = $('engNote'), pfOpp = st.engine == 'pf';
  $('advTgl').querySelector('.sw').classList.toggle('on', !!st.advPf || pfOpp);
  $('advTgl').disabled = pfOpp;
  if (!Eng.wantPf()) n.innerHTML = '';
  else if (PF.state == 'ready') n.innerHTML = `<b>● ${T('pfReady')}</b>`;
  else if (PF.state == 'loading') n.innerHTML = `<span>${T(PF.cached ? 'pfStarting' : 'pfLoading')} ${Math.round(PF.progress * 100)}%</span><span class="bar"><i style="width:${PF.progress * 100}%"></i></span>`;
  else if (PF.state == 'error') n.innerHTML = `<span class="bad">${T('pfFailed')}${esc(PF.err)}</span><button class="linkbtn" id="pfRetry">${T('retryLoad')}</button>`;
  else n.innerHTML = T('pfWait');
  const r = $('pfRetry'); if (r) r.onclick = () => { PF.set('off'); PF.load(); };
}
PF.subs.push(() => { renderEngineNote(); updateEngChips(); });
function renderHome() {
  const st = DB.settings;
  if (st.mode != 'pvp') st.mode = 'ai';
  const mode = st.mode, lv = st.level;
  $('modeSeg').querySelector('.pill').style.transform = `translateX(${mode == 'pvp' ? 100 : 0}%)`;
  $('modeSeg').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.mode == mode));
  $('paneAi').hidden = mode != 'ai'; $('panePvp').hidden = mode != 'pvp';
  if ($('homeAva').dataset.lv != lv) { $('homeAva').firstElementChild.innerHTML = AVA.level(lv); $('homeAva').dataset.lv = lv; }
  if (!lvLadder.children.length || lvLadder.dataset.lang != I18.lang) {
    lvLadder.innerHTML = E.LEVELS.map((L, i) => `<button data-lv="${i}"><i>${AVA.level(i)}</i>${lvName(i)}</button>`).join(''); lvLadder.dataset.lang = I18.lang;
  }
  $('lvName').textContent = lvName(lv); $('lvWho').textContent = T('lvLine', { w: lvWho(lv), n: lv + 1 });
  $('lvDesc').textContent = T(st.engine == 'pf' ? 'lvDescPf' : 'lvDesc')[lv];
  $('lvPrev').disabled = lv == 0; $('lvNext').disabled = lv == 6;
  lvLadder.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i == lv); b.classList.toggle('past', i < lv); });
  const s = statOf(lv), n = s.w + s.d + s.l;
  $('record').innerHTML = `<div><b>${s.w}</b><small>${T('recW')}</small></div><div><b>${s.d}</b><small>${T('recD')}</small></div><div><b>${s.l}</b><small>${T('recL')}</small></div><div><b>${n ? Math.round(s.w / n * 100) + '%' : '—'}</b><small>${T('recRate')}</small></div>`;
  $('duoR').firstElementChild.innerHTML = mascot(0); $('duoB').firstElementChild.innerHTML = mascot(1);
  $('facingTgl').querySelector('.sw').classList.toggle('on', !!st.facing);
  renderOpts(); renderEngineNote(); renderResume(); dockSync();
}
function setLevel(lv) {
  const old = DB.settings.level; lv = clamp(lv, 0, 6);
  DB.settings.level = lv; save(); renderHome(); AU.select();
  const a = $('homeAva'), o = a.parentElement;
  // the next opponent slides in from the side it was picked on
  if (lv != old) { o.classList.remove('to-l', 'to-r'); void o.offsetWidth; o.classList.add(lv > old ? 'to-l' : 'to-r'); }
  a.classList.remove('happy'); a.offsetWidth; a.classList.add('happy'); clearTimeout(setLevel.t); setLevel.t = setTimeout(() => a.classList.remove('happy'), 1100);
}
// phones: swipe the opponent card sideways to change the level
(function () {
  const c = $('homeAva').closest('.opp-card'); let x0 = null, y0 = 0;
  c.addEventListener('touchstart', e => { x0 = e.touches.length == 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  c.addEventListener('touchend', e => {
    if (x0 == null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.6) setLevel(DB.settings.level + (dx < 0 ? 1 : -1));
  }, { passive: true });
})();
$('lvPrev').onclick = () => setLevel(DB.settings.level - 1);
$('lvNext').onclick = () => setLevel(DB.settings.level + 1);
lvLadder.onclick = e => { const b = e.target.closest('button'); if (b) setLevel(+b.dataset.lv); };
$('modeSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; DB.settings.mode = b.dataset.mode; save(); renderHome(); AU.select(); };
$('advTgl').onclick = () => { DB.settings.advPf = !DB.settings.advPf; save(); if (DB.settings.advPf) PF.load(); renderHome(); AU.select(); };
$('facingTgl').onclick = () => { DB.settings.facing = !DB.settings.facing; save(); renderHome(); AU.select(); };
$('btnSolo').onclick = () => { const s = DB.settings.side; startGame({ mode: 'ai', level: DB.settings.level, side: s == 2 ? (Math.random() < .5 ? 0 : 1) : s, moves: [] }); };
$('btnPvp').onclick = () => startGame({ mode: 'pvp', moves: [] });
$('histBtn').onclick = () => { AU.select(); openHistory(); };
$('setBtn').onclick = () => { AU.select(); openSettings(); };
$('codeBtn').onclick = () => { AU.select(); openCode(); };

// ---- unfinished games and rooms ----
function renderResume() {
  const box = $('resumeBox'), cur = DB.current;
  const hs = store.get('xq_host'), cs = store.get('xq_client');
  const fresh = (x, h) => x && Date.now() - (x.at || 0) < h * 3600e3;
  let h = '';
  if (cur && cur.moves) {
    const tx = cur.mode == 'pvp' ? T('resumePvp', { n: cur.moves.length }) : T('resumeAi', { w: lvWho(cur.level), l: lvName(cur.level), n: cur.moves.length });
    h += `<div class="resume"><div class="tx">${tx}</div><button class="btn gold sm" data-r="cur">${T('resume')}</button><button class="btn glass sm" data-x="cur">✕</button></div>`;
  }
  if (fresh(hs, 72) && hs.room) h += `<div class="resume"><div class="tx">${T('resumeHost', { c: esc(hs.code) })}</div><button class="btn gold sm" data-r="host">${T('resume')}</button><button class="btn glass sm" data-x="xq_host">✕</button></div>`;
  if (fresh(cs, 12) && cs.code) h += `<div class="resume"><div class="tx">${T('resumeClient', { c: esc(cs.code) })}</div><button class="btn gold sm" data-r="client">${T('rejoin')}</button><button class="btn glass sm" data-x="xq_client">✕</button></div>`;
  box.innerHTML = h; box.hidden = !h;
  box.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (b.dataset.x == 'cur') { DB.current = null; save(); } else store.set(b.dataset.x, null); renderResume(); });
  box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    const k = b.dataset.r;
    if (k == 'cur') { startGame(Object.assign({}, cur, { resume: true })); return; }
    if (!needName()) return;
    if (k == 'host') startHost({ restore: hs }); else startClient(cs.code);
  });
}

// ---- records ----
const REASON_OLD = { '绝杀': 'mate', '困毙': 'stale', '长将判负': 'perp', '三次重复局面': 'rep', '六十回合未吃子': 'sixty', '双方均无进攻子力': 'nomat', '认输': 'resign', '红方认输': 'resign', '黑方认输': 'resign' };
const reasonTxt = r => { const m = T('reasons'); return m[r] || m[REASON_OLD[r]] || ''; };
const resTxt = r => T(r == 'win' ? 'resWin' : r == 'loss' ? 'resLoss' : 'resDraw');
const winTxt = w => w == -1 ? T('resDraw') : T('sideWon', { s: SIDE(w) });
function recTitle(h) {
  if (h.mode == 'pvp') return `${T('modePvp')} · ${winTxt(h.winner)}`;
  if (h.mode == 'net') return T('recNet', { n: esc(h.opp && h.opp.name || '?'), s: SIDE(h.side) });
  return T('recAi', { n: lvName(h.level), s: SIDE(h.side) }) + (h.engine == 'pf' ? ` · ${T('engPf')}` : '');
}
const recFace = h => h.mode == 'pvp' ? mascot(0) : h.mode == 'net' ? avSvg(h.opp && h.opp.av) : AVA.level(h.level);
function openHistory() {
  const items = DB.history.map((h, i) => `<button class="item" data-i="${i}"><div class="avatar"><span>${recFace(h)}</span></div>
    <div class="grow"><b>${recTitle(h)}</b><small>${fmtDate(h.t)} · ${T('nRounds', { n: rounds(h.moves.length) })} · ${reasonTxt(h.reason)}${h.analysis && h.analysis.length > h.moves.length ? ' · ' + T('analysed') : ''}</small></div>
    ${h.mode == 'pvp' ? '' : `<span class="res-tag ${h.result}">${resTxt(h.result)}</span>`}</button>`).join('');
  const sh = sheet(head(T('hHistory')) + `<div class="list">${items || `<p class="note">${T('noHistory')}</p>`}</div>`, { id: 'history' });
  sh.querySelectorAll('.item').forEach(b => b.onclick = () => { closeSheet(); openReview(DB.history[+b.dataset.i]); });
}

// ---- save code: everything (settings, records, the game in progress) as text to copy and paste back.
// Storage in in-app browsers such as WeChat can be wiped, so this is how progress is carried over.
// The format is the one the earlier stand-alone version of this game wrote, so its codes still load.
const CODE_TAG = 'MYXQ';
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
async function zipBytes(u8, inflate) {
  const cs = inflate ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw');
  return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(cs)).arrayBuffer());
}
// moves travel as one string of 4-letter coordinates; analysis is left out (it is recomputed in review)
function packSave() {
  const g = r => { const o = Object.assign({}, r); delete o.analysis; delete o.anaEngine; delete o.deep; o.moves = mvStr(r.moves); return o; };
  return { v: 1, g: 2, t: Date.now(), settings: DB.settings, stats: DB.stats, history: DB.history.map(g), current: DB.current ? g(DB.current) : null };
}
async function makeCode() {
  const raw = new TextEncoder().encode(JSON.stringify(packSave()));
  try { if (typeof CompressionStream != 'undefined') return CODE_TAG + '1.' + b64u(await zipBytes(raw)); } catch (e) {}
  return CODE_TAG + '0.' + b64u(raw);
}
async function readCode(text) {
  const t = (text || '').replace(/\s+/g, ''), m = t.match(/MYXQ([01])\.([A-Za-z0-9_-]+)/);
  if (!m) throw new Error(T('codeBad'));
  if (m[1] == '1' && typeof DecompressionStream == 'undefined') throw new Error(T('codeOld'));
  let d;
  try { let u8 = unb64u(m[2]); if (m[1] == '1') u8 = await zipBytes(u8, true); d = JSON.parse(new TextDecoder().decode(u8)); } catch (e) { d = null; }
  if (!d || d.v != 1 || !Array.isArray(d.history)) throw new Error(T('codeCut'));
  const g = r => Object.assign({}, r, { moves: strMv(r.moves), reason: REASON_OLD[r.reason] || r.reason });
  const ok = r => { const p = new E.Position(); p.startpos(); for (const mv of r.moves) { if (p.legalMoves().indexOf(mv) < 0) return false; p.makeMove(mv); } return true; };
  const hist = d.history.map(g).filter(ok), cur = d.current ? g(d.current) : null;
  // a code from the earlier version: keep its play settings, not its engine choice (that would start a 48 MB download)
  const s = d.settings || {}, keep = d.g == 2 ? s : { level: s.level, side: s.side, sound: s.sound, voice: s.voice, facing: s.facing, pvBoth: s.pvBoth };
  for (const k in keep) if (keep[k] == null) delete keep[k];
  return { t: d.t, settings: keep, stats: d.stats || {}, history: hist, current: cur && ok(cur) ? cur : null };
}
function openCode() {
  const n = DB.history.length, st = Object.values(DB.stats).reduce((a, x) => a + (x.w || 0) + (x.d || 0) + (x.l || 0), 0);
  const sh = sheet(head(T('hCode')) + `<p class="note">${T('codeIntro', { g: st, n })}</p>
    <div class="code-sec"><b>${T('codeBackup')}</b><textarea class="code-box" id="codeOut" readonly placeholder="${esc(T('codeMaking'))}"></textarea>
      <div class="btns"><button class="btn gold" id="codeCopy">${T('codeCopy')}</button></div></div>
    <div class="code-sec"><b>${T('codeRestore')}</b><textarea class="code-box" id="codeIn" placeholder="${esc(T('codePh'))}" autocomplete="off" spellcheck="false"></textarea>
      <div class="btns"><button class="btn glass" id="codeLoad">${T('codeLoad')}</button></div></div>`, { id: 'code' });
  const out = $('codeOut'), inp = $('codeIn');
  let code = '';
  makeCode().then(c => { code = c; out.value = c; }).catch(() => { out.placeholder = T('codeFail'); });
  out.onclick = () => { out.select(); };
  $('codeCopy').onclick = async () => { if (!code) return; toast(await copyText(code) ? T('codeCopied', { n: code.length }) : T('codeCopyFail'), 2600); };
  $('codeLoad').onclick = async () => {
    let d; try { d = await readCode(inp.value); } catch (e) { toast(esc(e.message || T('codeCut')), 2600); return; }
    confirmBox(T('codeLoad'), T('codeConfirm', { t: fmtDate(d.t), n: d.history.length }), T('codeDo'), () => {
      closeSheet(); Eng.cancel();
      Object.assign(DB.settings, d.settings); DB.stats = d.stats; DB.history = d.history.slice(0, 40); DB.current = d.current;
      save(); if (Eng.wantPf()) PF.load(); refreshLang(); toast(T('codeDone'), 2200);
    }, 'gold');
  };
}

// ---- settings ----
function settingsHTML() {
  const st = DB.settings;
  return `<div class="list">${toggleHTML('sound', T('sSound'), T('sSoundSub'), st.sound)}${toggleHTML('voice', T('sVoice'), T('sVoiceSub'), st.voice)}
    <div class="item"><span class="grow">${T('sPieces')}</span>${segHTML('pieces', [['auto', T('sAuto')], ['han', T('sHan')], ['fig', T('sFig')]], st.pieces)}</div>
    <div class="item"><span class="grow">${T('sBoard')}</span>${segHTML('board', [['night', T('sNight')], ['wood', T('sWood')], ['jade', T('sJade')]], st.board)}</div>
    <div class="item"><span class="grow">${T('sFx')}<small>${T('sFxSub')}</small></span>${segHTML('fx', [['full', T('sFxFull')], ['lite', T('sFxLite')], ['off', T('sFxOff')]], st.fx)}</div>
    <div class="item"><span class="grow">${T('sLang')}</span>${segHTML('lang', [['en', 'English'], ['zh', '中文']], I18.lang)}</div></div>`;
}
function bindSettings(sh, again) {
  sh.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => {
    const k = b.dataset.tog; if (!(k in DB.settings)) return;
    DB.settings[k] = !DB.settings[k]; save(); b.querySelector('.sw').classList.toggle('on', DB.settings[k]); paintSound(); AU.select();
    if (k == 'facing') $('gBoard').classList.toggle('facing', G.mode == 'pvp' && !!DB.settings.facing);
  });
  sh.querySelectorAll('[data-seg] button').forEach(b => b.onclick = () => {
    const k = b.parentElement.dataset.seg, v = b.dataset.v;
    if (k == 'lang') I18.setLang(v); else { DB.settings[k] = v; save(); }
    AU.select(); refreshLang(); again();
  });
}
function openSettings() {
  const sh = sheet(head(T('hSettings')) + settingsHTML() + `<div class="list" style="margin-top:8px"><button class="item danger" id="setClear"><svg class="ic" viewBox="0 0 24 24"><use href="#i-trash"/></svg><span class="grow">${T('sClear')}</span></button></div>
    <p class="note dim" style="margin-top:14px">${T('credits')}</p>`, { id: 'settings' });
  bindSettings(sh, openSettings);
  $('setClear').onclick = () => confirmBox(T('sClear'), T('sClearQ'), T('sClearDo'), () => { DB.stats = {}; DB.history = []; save(); renderHome(); closeSheet(); toast(T('sCleared')); });
}

// ---- rules ----
function showRules() {
  const ps = T('rulesPieces');
  const rows = ps.map((x, i) => `<div class="rp"><div class="pcs">${pcHTML(8 + i)}</div><div><b>${x[0]}</b> ${x[1]}</div></div>`).join('');
  sheet(head(T('hRules')) + `<div class="rules-txt">${T('rulesIntro')}${rows}${T('rulesMore')}</div>`, { id: 'rules' });
}

// language, piece style or board colour changed: repaint whatever is on screen
function refreshLang() {
  paintFx(); applyStatic(); renderHome(); paintSound(); lobbySync();
  BOARDS.forEach(b => b.restyle());
  const s = screen();
  if (s == 'room' && S && S.room) renderRoom(S.room, S.me);
  if (s == 'game') { setPlates(); resetCaps(); setTicker(-1); if (G.ex) { renderCaps(G.pos, false, 0); renderEx(false); } else renderGame(false); }
  if (s == 'review') { paintReviewHead(); LX.gen++; LX.cache = {}; R.preview = null; renderReview(false); updateProgress(); }
  if (s == 'explore') { LX.gen++; LX.cache = {}; renderExplore(false, true); }
}
function paintSound() { $('btnSound').innerHTML = `<svg viewBox="0 0 24 24"><use href="#i-${DB.settings.sound ? 'sound' : 'mute'}"/></svg>`; }
$('btnSound').onclick = () => { DB.settings.sound = !DB.settings.sound; save(); paintSound(); AU.select(); };
