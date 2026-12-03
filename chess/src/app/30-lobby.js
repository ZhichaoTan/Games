// ===== lobby: name and avatar, join / host / practice, records, save code, settings, rules =====
function applyStatic() {
  document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = T(el.dataset.t); });
  $('nick').placeholder = T('namePh');
  $('btnLang').querySelector('span').textContent = T('langBtn');
  document.title = T('title');
  paintHero();
}
// the three pieces above the title
function paintHero() {
  const h = $('hart');
  h.querySelectorAll('.hp').forEach(x => x.remove());
  [2, 14, 5].forEach((pc, i) => h.insertAdjacentHTML('beforeend', `<div class="hp h${i}">${pcSvg(pc)}</div>`));
}
// my avatar opens and closes the grid of avatars to choose from. On a phone it is closed once there is a name, so the
// buttons that start a game are not pushed off the screen (wide screens always show it: the style sheet sees to that)
function setAvOpen(on) { $('meBox').classList.toggle('open', on); $('meAv').setAttribute('aria-expanded', on ? 'true' : 'false'); }
$('meAv').onclick = () => { setAvOpen(!$('meBox').classList.contains('open')); AU.select(); };
function paintMe() {
  $('meAv').innerHTML = avSvg(myAv) + '<i class="edit"><svg viewBox="0 0 24 24"><use href="#i-pen"/></svg></i>';
  $('meAv').setAttribute('aria-label', T('pickAv'));
  const g = $('avs'); g.innerHTML = '';
  AV.AVATARS.forEach((a, i) => {
    const b = document.createElement('button');
    b.className = i === myAv ? 'on' : '';
    b.setAttribute('aria-label', a.en);
    b.innerHTML = avSvg(i);
    b.onclick = () => { myAv = i; store.set('av', i); paintMe(); AU.select(); clearTimeout(paintMe.t); if (myName) paintMe.t = setTimeout(() => setAvOpen(false), 320); };
    g.appendChild(b);
  });
}
setAvOpen(!myName);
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
    b.innerHTML = txt; b.className = String(v) === String(cur) ? 'on' : '';
    b.onclick = () => { set(v); AU.select(); };
    seg.appendChild(b);
  }
  box.appendChild(seg);
}
const sideItems = () => [['white', sideDot(0) + T('oWhite')], ['black', sideDot(1) + T('oBlack')], ['rand', T('oRand')]];
// clocks: minutes each + seconds added after every move
const CLOCKS = ['0', '3+2', '5+3', '10+5', '15+10'];
const clockItems = () => CLOCKS.map(v => [v, v == '0' ? T('oNoClock') : v]);
const clockOf = v => { const m = String(v || '0').match(/^(\d+)\+(\d+)$/); return m ? { min: +m[1], inc: +m[2] } : null; };
const clockTxt = v => { const c = clockOf(v); return !c ? T('sumNoClock') : c.inc ? T('sumClock', { m: c.min, s: c.inc }) : T('sumClock0', { m: c.min }); };
function renderOpts() {
  const st = DB.settings;
  let box = $('optsHost'); box.innerHTML = '';
  segRow(box, T('oHostSide'), sideItems(), st.hostSide, v => { st.hostSide = v; save(); renderOpts(); });
  segRow(box, T('oClock'), clockItems(), st.hostClock, v => { st.hostClock = v; save(); renderOpts(); });
  box = $('optsAi'); box.innerHTML = '';
  segRow(box, T('oSide'), [[0, sideDot(0) + T('oWhite')], [1, sideDot(1) + T('oBlack')], [2, T('oRand')]], st.side, v => { st.side = v; save(); renderOpts(); });
}
function setTab(k) {
  DB.settings.tab = k; save();
  const i = ['join', 'host', 'solo'].indexOf(k);
  $('tabs').querySelector('.pill').style.transform = `translateX(${i * 100}%)`;
  $('tabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === k));
  $('paneJoin').hidden = k !== 'join'; $('paneHost').hidden = k !== 'host'; $('paneSolo').hidden = k !== 'solo';
  $('lobErr').textContent = '';
  ctaAsk();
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

// ---- practice: the computer opponent ----
const lvLadder = $('ladder');
function statOf(lv) { return DB.stats[String(lv)] || { w: 0, d: 0, l: 0 }; }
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
  $('lvDesc').textContent = T('lvDesc')[lv];
  $('lvPrev').disabled = lv == 0; $('lvNext').disabled = lv == 6;
  lvLadder.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i == lv); b.classList.toggle('past', i < lv); });
  const s = statOf(lv), n = s.w + s.d + s.l;
  $('record').innerHTML = `<div><b>${s.w}</b><small>${T('recW')}</small></div><div><b>${s.d}</b><small>${T('recD')}</small></div><div><b>${s.l}</b><small>${T('recL')}</small></div><div><b>${n ? Math.round(s.w / n * 100) + '%' : '—'}</b><small>${T('recRate')}</small></div>`;
  $('duoW').firstElementChild.innerHTML = mascot(0); $('duoB').firstElementChild.innerHTML = mascot(1);
  $('flipTgl').querySelector('.sw').classList.toggle('on', !!st.flipEach);
  renderOpts(); renderResume(); ctaAsk();
}
function setLevel(lv) {
  const old = DB.settings.level; lv = clamp(lv, 0, 6);
  DB.settings.level = lv; save(); renderHome(); AU.select();
  const a = $('homeAva'); a.classList.remove('happy'); a.offsetWidth; a.classList.add('happy'); clearTimeout(setLevel.t); setLevel.t = setTimeout(() => a.classList.remove('happy'), 1100);
  // the name and the line under it come in from the side the new opponent is on
  if (lv != old) { const o = a.parentElement; o.classList.remove('from-l', 'from-r'); void o.offsetWidth; o.classList.add(lv > old ? 'from-r' : 'from-l'); }
}
$('lvPrev').onclick = () => setLevel(DB.settings.level - 1);
$('lvNext').onclick = () => setLevel(DB.settings.level + 1);
// a swipe across the opponent's card also changes the level
(function () {
  const c = $('homeAva').closest('.opp-card'); let x0 = null, y0 = 0;
  c.addEventListener('touchstart', e => { if (e.touches.length != 1) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  c.addEventListener('touchend', e => {
    if (x0 == null) return;
    const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) setLevel(DB.settings.level + (dx < 0 ? 1 : -1));
  }, { passive: true });
})();
// The main button of each pane stays at the bottom of the screen while its own place is still below the fold (the style
// sheet does that with position:sticky). What is looked after here: while the button is held there a patch of the card's
// colour lies under it, so what scrolls behind does not show round its edges; and on a very short screen, where the pane
// has not come far enough up for the whole button to show with a strip of the pane above it, the button is hidden until
// it has (the button would otherwise cover the first lines of the pane, or be cut off by the edge of the screen).
const CTAS = [...document.querySelectorAll('.cta')].map(b => {
  const end = document.createElement('i'), sc = document.createElement('i');
  end.className = 'cta-end'; sc.className = 'cta-scrim'; b.after(end); b.before(sc);
  return { b, end, sc };
});
function ctaSync() {
  ctaSync.q = 0;
  const vb = $('lobby').getBoundingClientRect().bottom;
  for (const { b, end, sc } of CTAS) {
    const r = b.getBoundingClientRect();
    if (!r.width) continue;                                   // its pane is not showing
    // held: the style sheet has moved it up from its own place. room: all of it shows, with a good strip of its pane above it
    const held = end.getBoundingClientRect().top - r.bottom > 1, room = r.bottom <= vb + 1 && r.top - b.parentElement.getBoundingClientRect().top >= 60;
    b.classList.toggle('stuck', held && room); b.classList.toggle('peek', held && !room); sc.classList.toggle('on', held && room);
  }
}
function ctaAsk() { if (!ctaSync.q) ctaSync.q = requestAnimationFrame(ctaSync); }
$('lobby').addEventListener('scroll', ctaAsk, { passive: true });
$('lobby').addEventListener('animationend', ctaAsk);
window.addEventListener('resize', ctaAsk);
if ('ResizeObserver' in window) new ResizeObserver(ctaSync).observe($('lobby').firstElementChild);
onShow.push(ctaAsk);
// with a mouse, the picture above the title leans a little towards the pointer
if (matchMedia('(hover:hover) and (pointer:fine)').matches) $('lobby').addEventListener('pointermove', e => {
  if (RM.matches || e.pointerType != 'mouse') return;
  const h = $('hart'), r = h.getBoundingClientRect();
  h.style.setProperty('--px', clamp((e.clientX - r.left - r.width / 2) / innerWidth * 2, -1, 1).toFixed(3));
  h.style.setProperty('--py', clamp((e.clientY - r.top - r.height / 2) / innerHeight * 2, -1, 1).toFixed(3));
});
lvLadder.onclick = e => { const b = e.target.closest('button'); if (b) setLevel(+b.dataset.lv); };
$('modeSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; DB.settings.mode = b.dataset.mode; save(); renderHome(); AU.select(); };
$('flipTgl').onclick = () => { DB.settings.flipEach = !DB.settings.flipEach; save(); renderHome(); AU.select(); };
$('btnSolo').onclick = () => { const s = DB.settings.side; startGame({ mode: 'ai', level: DB.settings.level, side: s == 2 ? (Math.random() < .5 ? 0 : 1) : s, moves: [] }); };
$('btnPvp').onclick = () => startGame({ mode: 'pvp', moves: [] });
$('histBtn').onclick = () => { AU.select(); openHistory(); };
$('setBtn').onclick = () => { AU.select(); openSettings(); };
$('codeBtn').onclick = () => { AU.select(); openCode(); };

// ---- unfinished games and rooms ----
function renderResume() {
  const box = $('resumeBox'), cur = DB.current;
  const hs = store.get('ch_host'), cs = store.get('ch_client');
  const fresh = (x, h) => x && Date.now() - (x.at || 0) < h * 3600e3;
  let h = '';
  if (cur && cur.moves) {
    const n = Math.floor(cur.moves.length / 2) + 1; // the move about to be played
    const tx = cur.mode == 'pvp' ? T('resumePvp', { n }) : T('resumeAi', { w: lvWho(cur.level), l: lvName(cur.level), n });
    h += `<div class="resume"><div class="tx">${tx}</div><button class="btn gold sm" data-r="cur">${T('resume')}</button><button class="btn glass sm" data-x="cur">✕</button></div>`;
  }
  if (fresh(hs, 72) && hs.room) h += `<div class="resume"><div class="tx">${T('resumeHost', { c: esc(hs.code) })}</div><button class="btn gold sm" data-r="host">${T('resume')}</button><button class="btn glass sm" data-x="ch_host">✕</button></div>`;
  if (fresh(cs, 12) && cs.code) h += `<div class="resume"><div class="tx">${T('resumeClient', { c: esc(cs.code) })}</div><button class="btn gold sm" data-r="client">${T('rejoin')}</button><button class="btn glass sm" data-x="ch_client">✕</button></div>`;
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
const reasonTxt = r => T('reasons')[r] || '';
const resTxt = r => T(r == 'win' ? 'resWin' : r == 'loss' ? 'resLoss' : 'resDraw');
const winTxt = w => w == -1 ? T('resDraw') : T('sideWon', { s: SIDE(w) });
function recTitle(h) {
  if (h.mode == 'pvp') return `${T('modePvp')} · ${winTxt(h.winner)}`;
  if (h.mode == 'net') return T('recNet', { n: esc(h.opp && h.opp.name || '?'), s: SIDE(h.side) });
  return T('recAi', { n: lvName(h.level), s: SIDE(h.side) });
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
const CODE_TAG = 'MYCH';
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
async function zipBytes(u8, inflate) {
  const cs = inflate ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw');
  return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(cs)).arrayBuffer());
}
// moves travel as one string of UCI moves separated by spaces; analysis is left out (review recomputes it)
function packSave() {
  const g = r => { const o = Object.assign({}, r); delete o.analysis; delete o.deep; o.moves = (r.moves || []).join(' '); return o; };
  return { v: 1, t: Date.now(), settings: DB.settings, stats: DB.stats, history: DB.history.map(g), current: DB.current ? g(DB.current) : null };
}
async function makeCode() {
  const raw = new TextEncoder().encode(JSON.stringify(packSave()));
  try { if (typeof CompressionStream != 'undefined') return CODE_TAG + '1.' + b64u(await zipBytes(raw)); } catch (e) {}
  return CODE_TAG + '0.' + b64u(raw);
}
async function readCode(text) {
  const t = (text || '').replace(/\s+/g, ''), m = t.match(/MYCH([01])\.([A-Za-z0-9_-]+)/);
  if (!m) throw new Error(T('codeBad'));
  if (m[1] == '1' && typeof DecompressionStream == 'undefined') throw new Error(T('codeOld'));
  let d;
  try { let u8 = unb64u(m[2]); if (m[1] == '1') u8 = await zipBytes(u8, true); d = JSON.parse(new TextDecoder().decode(u8)); } catch (e) { d = null; }
  if (!d || d.v != 1 || !Array.isArray(d.history)) throw new Error(T('codeCut'));
  const g = r => Object.assign({}, r, { moves: String(r.moves || '').split(' ').filter(Boolean) });
  const ok = r => !!posAt(r.moves);
  const hist = d.history.map(g).filter(ok), cur = d.current ? g(d.current) : null;
  const s = d.settings || {};
  for (const k in s) if (s[k] == null) delete s[k];
  return { t: d.t, settings: s, stats: d.stats || {}, history: hist, current: cur && ok(cur) ? cur : null };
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
      save(); refreshLang(); toast(T('codeDone'), 2200);
    }, 'gold');
  };
}

// ---- settings ----
function settingsHTML() {
  const st = DB.settings;
  return `<div class="list">${toggleHTML('sound', T('sSound'), T('sSoundSub'), st.sound)}${toggleHTML('voice', T('sVoice'), T('sVoiceSub'), st.voice)}
    <div class="item"><span class="grow">${T('sFx')}<small>${T('sFxSub')}</small></span>${segHTML('fx', [['full', T('sFxFull')], ['lite', T('sFxLite')], ['off', T('sFxOff')]], st.fx)}</div>
    <div class="item col"><span>${T('sBoard')}</span><div class="tpick" data-seg="board">${Object.keys(THEMES).map(k => `<button data-v="${k}" class="${themeOf(st.board) == k ? 'on' : ''}">${themeSwatch(k)}${T('sLooks')[k]}</button>`).join('')}</div></div>
    ${toggleHTML('coords', T('sCoords'), T('sCoordsSub'), st.coords)}${toggleHTML('dots', T('sDots'), T('sDotsSub'), st.dots)}
    <div class="item"><span class="grow">${T('sLang')}</span>${segHTML('lang', [['en', 'English'], ['zh', '中文']], I18.lang)}</div></div>`;
}
function bindSettings(sh, again) {
  sh.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => {
    const k = b.dataset.tog; if (!(k in DB.settings)) return;
    DB.settings[k] = !DB.settings[k]; save(); b.querySelector('.sw').classList.toggle('on', DB.settings[k]); paintSound(); AU.select();
    if (k == 'coords' || k == 'dots') repaintBoards();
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
// a little board for one kind of piece: dots on the squares it can go to from where it stands. The pawn: one square
// forward, or two from its first square, and rings on the two squares where it captures
function moveDiagram(t) {
  const N = 5, c = 2, th = THEMES[themeOf(DB.settings.board)], go = [], cap = [];
  const ray = (dx, dy) => { for (let k = 1; k < N; k++) { const x = c + dx * k, y = c + dy * k; if (x < 0 || y < 0 || x >= N || y >= N) break; go.push([x, y]); } };
  let py = c;
  if (t == 6) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (dx || dy) go.push([c + dx, c + dy]); }
  if (t == 5 || t == 4) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => ray(d[0], d[1]));
  if (t == 5 || t == 3) [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(d => ray(d[0], d[1]));
  if (t == 2) [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(d => go.push([c + d[0], c + d[1]]));
  if (t == 1) { py = 3; go.push([c, 2], [c, 1]); cap.push([c - 1, 2], [c + 1, 2]); }
  let h = '', i = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h += `<rect x="${x * 20}" y="${y * 20}" width="20" height="20" fill="${(x + y) % 2 ? th.dk : th.lt}"/>`;
  h += `<rect x="${c * 20}" y="${py * 20}" width="20" height="20" fill="rgba(${th.sel},.8)"/>`;
  go.sort((a, b) => Math.hypot(a[0] - c, a[1] - py) - Math.hypot(b[0] - c, b[1] - py));
  go.forEach(([x, y]) => h += `<circle class="t" style="--i:${i++}" cx="${x * 20 + 10}" cy="${y * 20 + 10}" r="3.5" fill="rgba(${th.dot},.52)"/>`);
  cap.forEach(([x, y]) => h += `<circle class="t" style="--i:${i++}" cx="${x * 20 + 10}" cy="${y * 20 + 10}" r="7.4" fill="none" stroke="rgba(${th.dot},.52)" stroke-width="2.4"/>`);
  h += `<use href="#cw${t}" x="${c * 20 - 2.5}" y="${py * 20 - 4}" width="25" height="25"/>`;
  return `<svg class="mdg" viewBox="0 0 100 100" aria-hidden="true">${h}</svg>`;
}
function showRules() {
  const rows = T('rulesPieces').map((x, i) => `<div class="rp">${moveDiagram([6, 5, 4, 3, 2, 1][i])}<div><b>${x[0]}</b> ${x[1]}</div></div>`).join('');
  const more = T('rulesMore').replace('{N}', figSvg(2)).replace('{Q}', figSvg(5)).replace(/<b>([^<]*<svg[^]*?<\/svg>[^<]*)<\/b>/g, '<b class="san">$1</b>');
  sheet(head(T('hRules')) + `<div class="rules-txt">${T('rulesIntro')}${rows}${more}</div>`, { id: 'rules' });
}

// language, board colour or a display setting changed: repaint whatever is on screen
function repaintBoards() {
  BOARDS.forEach(b => b.restyle());
  const s = screen();
  if (s == 'game') { if (G.ex) renderEx(false); else renderGame(false); }
  if (s == 'review') renderReview(false);
  if (s == 'explore') renderExplore(false, true);
}
function refreshLang() {
  applyStatic(); renderHome(); paintSound(); paintMe(); demoCap();
  BOARDS.forEach(b => b.restyle());
  const s = screen();
  if (s == 'room' && S && S.room) renderRoom(S.room, S.me);
  if (s == 'game') { setPlates(); if (G.ex) renderEx(false); else renderGame(false); }
  if (s == 'review') { paintReviewHead(); LX.gen++; LX.cache = {}; R.preview = null; renderReview(false); updateProgress(); }
  if (s == 'explore') { LX.gen++; LX.cache = {}; renderExplore(false, true); }
}
function paintSound() { $('btnSound').innerHTML = `<svg viewBox="0 0 24 24"><use href="#i-${DB.settings.sound ? 'sound' : 'mute'}"/></svg>`; }
$('btnSound').onclick = () => { DB.settings.sound = !DB.settings.sound; save(); paintSound(); AU.select(); };
