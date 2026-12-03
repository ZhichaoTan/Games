// ===== the lobby: name and avatar, join / host / solo modes, unfinished games =====
function applyStatic() {
  document.documentElement.lang = I18.lang === 'zh' ? 'zh' : 'en';
  document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = T(el.dataset.t); });
  $('nick').placeholder = T('namePh');
  $('btnLang').querySelector('span').textContent = T('langBtn');
  $('thName').textContent = T('theme') + colon() + T('themes')[P.theme];
  document.title = T('pageTitle');
  // the name, letter by letter, so each can drop in by itself
  const w1 = document.querySelector('.title .w1');
  if (w1) { const tx = T('titleA'); w1.innerHTML = [...tx].map((ch, i) => (ch === ' ' ? ' ' : `<span class="ch" style="--i:${i}">${esc(ch)}</span>`)).join(''); w1.parentNode.setAttribute('aria-label', tx); }
}
$('scene').innerHTML = A.scene('sc');
// tap a friend in the picture: it jumps, sings its note, and a heart or a star floats up
const PUFF = ['<svg viewBox="0 0 24 24"><path d="M12 20.5C5.5 15.6 3 12.4 3 9a4.6 4.6 0 0 1 9-1.6A4.6 4.6 0 0 1 21 9c0 3.4-2.5 6.6-9 11.5z" fill="#ff7a9c" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M12 2.2l2.95 6 6.6.95-4.78 4.66 1.13 6.57L12 17.27l-5.9 3.1 1.13-6.57L2.45 9.15l6.6-.95z" fill="#ffc83d" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'];
$('scene').addEventListener('click', e => {
  const g = e.target.closest ? e.target.closest('.pet') : null; if (!g) return;
  g.classList.remove('boing'); void g.getBoundingClientRect(); g.classList.add('boing');
  SND.play('pop', 0, { w: +g.dataset.c || 0 }); SND.vibrate(8);
  const hero = $('scene').parentNode, q = hero.getBoundingClientRect(), b = g.getBoundingClientRect();
  const el = document.createElement('i'); el.className = 'puff';
  el.style.left = (b.left + b.width / 2 - q.left) + 'px'; el.style.top = (b.top - q.top + b.height * 0.2) + 'px';
  el.style.setProperty('--dx', ((Math.random() - 0.5) * 34).toFixed(0) + 'px');
  el.innerHTML = PUFF[(Math.random() * PUFF.length) | 0];
  hero.appendChild(el); setTimeout(() => el.remove(), 1000);
});
$('scene').addEventListener('animationend', e => { if (e.animationName === 'boing') e.target.classList.remove('boing'); });
function paintMe() {
  $('meAv').innerHTML = `<svg viewBox="0 0 100 100"><use href="#av${myAv}"/></svg>`;
  const g = $('avs'); g.innerHTML = '';
  AV.AVATARS.forEach((a, i) => {
    const b = document.createElement('button');
    b.className = i === myAv ? 'on' : '';
    b.setAttribute('aria-label', I18.lang === 'zh' ? a.zh : a.en);
    b.innerHTML = `<svg viewBox="0 0 100 100"><use href="#av${i}"/></svg>`;
    b.onclick = () => { myAv = i; store.set('av', i); paintMe(); SND.play('tap'); bumpEl($('meAv'), 'pick'); };
    g.appendChild(b);
  });
}
$('nick').value = myName;
$('nick').addEventListener('input', () => { $('lobErr').textContent = ''; });
// what is still missing, on the line under the buttons; when that line is out of sight (the floating button was pressed, or the
// field that took the focus is higher up) it is said at the top of the screen as well
function lobSay(msg) { $('lobErr').textContent = msg; const r = $('lobErr').getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) toast(msg); }
function needName() {
  const n = $('nick').value.trim().slice(0, 10);
  if (!n) { $('nick').focus(); lobSay(T('needName')); return false; }
  myName = n; store.set('name', n); return true;
}
const codeOk = () => /^[A-Z0-9]{4}$/.test($('joinCode').value);
// the keyboard's Enter key in the name field: join when a room code is waiting (an invite link was opened), go on to the code
// on the Join tab, otherwise put the keyboard away
$('nick').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
  if (P.tab === 'join' && !codeOk()) { $('joinCode').focus(); return; }
  $('nick').blur();
  if (P.tab === 'join') $('btnJoin').click();
});
const BOTV = [1, 2, 3, 4, 0];
const botTxt = v => (v ? T('lv')[v] : T('lvMix'));
function segRow(lab, vals, cur, txt, set, after) {
  const row = document.createDocumentFragment();
  const l = document.createElement('span'); l.textContent = lab; row.appendChild(l);
  const seg = document.createElement('div'); seg.className = 'seg';
  for (const v of vals) {
    const b = document.createElement('button');
    b.textContent = txt(v); b.className = v === cur ? 'on' : '';
    b.onclick = () => { set(v); saveP(); SND.play('tap'); (after || renderOpts)(); };
    seg.appendChild(b);
  }
  row.appendChild(seg);
  return row;
}
// the three solo modes as cards, each with its little picture and progress
function modeArt(m) {
  if (m === 'levels') return pic('m', 0, 'happy');
  if (m === 'rush') return pic('m', 2, 'wow') + `<svg viewBox="0 0 24 24" style="right:-2px;top:-2px;width:22px;height:22px;color:var(--gold)"><use href="#i-timer"/></svg>`;
  return `<svg viewBox="-6 -6 112 112" style="width:36px;height:36px;position:absolute;left:0;top:10px">${A.toSvg(A.partsOf(0, 4, 'idle'), 'mv1')}</svg><svg viewBox="-6 -6 112 112" style="width:36px;height:36px;position:absolute;right:0;top:10px;transform:scaleX(-1)">${A.toSvg(A.partsOf(0, 1, 'idle'), 'mv2')}</svg>`;
}
function renderModes() {
  const g = $('modes'); g.innerHTML = '';
  for (const m of MODES) {
    const b = document.createElement('button');
    b.className = 'mode' + (P.mode === m ? ' on' : '');
    b.dataset.m = m;
    const sub = m === 'levels' ? I18.fill(T('modeSub').levels, { n: nextLevel(), s: starsTotal() }) : m === 'rush' ? (PROG.rush ? I18.fill(T('modeSub').rush, { v: fmtN(PROG.rush) }) : T('modeSub').rushNone) : T('modeSub').versus;
    b.innerHTML = `<span class="art">${modeArt(m)}</span><b>${esc(T('mode')[m])}</b><small>${esc(sub)}</small>`;
    b.onclick = () => { P.mode = m; saveP(); SND.play('tap'); renderModes(); renderOpts(); };
    g.appendChild(b);
  }
  $('modeTip').textContent = T('modeTip')[P.mode];
}
function renderOpts() {
  const h = $('optsHost'); h.innerHTML = '';
  h.appendChild(segRow(T('oBots'), BOTV, P.hbot, botTxt, v => { P.hbot = v; }));
  h.appendChild(segRow(T('oTime'), TIMES, P.time, v => T('secs', { n: v }), v => { P.time = v; }));
  h.appendChild(segRow(T('oAtk'), [true, false], P.atk, v => T(v ? 'atkOn' : 'atkOff'), v => { P.atk = v; }));
  const s = $('optsSolo'); s.innerHTML = '';
  if (P.mode === 'versus') {
    s.appendChild(segRow(T('oFoes'), [1, 2, 3], P.foes, String, v => { P.foes = v; }));
    s.appendChild(segRow(T('oBots'), BOTV, P.bot, botTxt, v => { P.bot = v; }));
  }
  $('btnSolo').textContent = P.mode === 'levels' ? T('map') : T('startSolo');
  fabWatch();
}
function setTab(k) {
  if (!['join', 'host', 'solo'].includes(k)) k = 'solo';
  P.tab = k; saveP();
  const i = ['join', 'host', 'solo'].indexOf(k);
  $('tabs').querySelector('.pill').style.transform = `translateX(${i * 100}%)`;
  $('tabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === k));
  $('paneJoin').hidden = k !== 'join'; $('paneHost').hidden = k !== 'host'; $('paneSolo').hidden = k !== 'solo';
  $('lobErr').textContent = '';
  fabWatch();
}
$('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { setTab(b.dataset.tab); SND.play('tap'); });
$('joinCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); $('lobErr').textContent = ''; });
$('btnJoin').onclick = () => {
  if (!needName()) return;
  const c = $('joinCode').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(c)) { $('joinCode').focus(); lobSay(T('badCode')); return; }
  startClient(c);
};
$('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });
$('btnCreate').onclick = () => { if (!needName()) return; startHost({ solo: false }); };
$('btnSolo').onclick = () => {
  if (!needName()) return;
  if (P.mode === 'versus') startHost({ solo: true });
  else if (P.mode === 'rush') startRush();
  else showMap(nextLevel());
};
$('btnRules').onclick = () => showRules();
$('btnLang').onclick = () => { I18.set(I18.lang === 'zh' ? 'en' : 'zh'); refreshLang(); SND.play('tap'); };
function refreshLang() { applyStatic(); paintMe(); renderModes(); renderOpts(); renderResume(); if (screenOn === 'map') renderMap(); if (U.refresh) U.refresh(); }
// ---------- the main button again, floating at the bottom of the screen while the real one is not all on it ----------
// (a phone's browser leaves less height than the phone has, and the lobby is longer than that)
var FAB = { io: null, el: null, seen: true, typing: false };
// the button it stands for: the lobby's Play, Open a room or Join, or the host's Start in the waiting room
function fabReal() {
  if (screenOn === 'lobby') return $(P.tab === 'solo' ? 'btnSolo' : P.tab === 'host' ? 'btnCreate' : 'btnJoin');
  if (screenOn === 'room') return $('roomActs').querySelector('.btn.gold');
  return null;
}
const fabInView = el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top >= -1 && r.bottom <= innerHeight + 1; };
// a name or a room code is being typed: the keyboard is up, and the button would sit on the field
const fabTyping = () => { const a = document.activeElement; return !!a && a.tagName === 'INPUT' && a.getClientRects().length > 0; };
function fabSync() {
  if (!FAB) return;
  const real = fabReal();
  $('fab').classList.toggle('on', !!real && !real.disabled && !FAB.seen && !FAB.typing);
  // the same words as the real button, and what is out of sight beside it: which solo game it starts, or the room code that waits
  const more = screenOn !== 'lobby' ? '' : P.tab === 'solo' ? (P.mode === 'levels' ? T('levelN', { n: nextLevel() }) : T('mode')[P.mode]) : P.tab === 'join' && codeOk() ? $('joinCode').value : '';
  if (real) $('fabBtn').innerHTML = esc(real.textContent) + (more ? `<small>· ${esc(more)}</small>` : '');
  $('nick').enterKeyHint = P.tab !== 'join' ? 'done' : codeOk() ? 'go' : 'next';
}
// look at the button that counts now (the screen or the tab changed, or the room was drawn again)
function fabWatch() {
  if (!FAB) return;
  const el = fabReal();
  if (el !== FAB.el) { if (FAB.io && FAB.el) FAB.io.unobserve(FAB.el); FAB.el = el; if (FAB.io && el) FAB.io.observe(el); }
  FAB.seen = el ? fabInView(el) : true;
  FAB.typing = fabTyping();
  fabSync();
}
if ('IntersectionObserver' in W) FAB.io = new IntersectionObserver(es => { for (const e of es) if (e.target === FAB.el) FAB.seen = e.intersectionRatio >= 0.98; fabSync(); }, { threshold: [0, 0.5, 0.98, 1] });
else for (const id of ['lobby', 'room']) $(id).addEventListener('scroll', () => { if (FAB.el) { FAB.seen = fabInView(FAB.el); fabSync(); } }, { passive: true });
addEventListener('resize', () => setTimeout(fabWatch, 60));
$('fabBtn').onclick = () => { const b = fabReal(); if (b) b.click(); };
// it leaves at once when a field takes the focus, and comes back a moment after the field lets go (the keyboard is closing)
for (const id of ['lobby', 'room']) {
  $(id).addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') { FAB.typing = true; fabSync(); } });
  $(id).addEventListener('focusout', e => { if (e.target.tagName === 'INPUT') setTimeout(fabWatch, 140); });
}
const fresh = (x, ms) => x && Date.now() - (x.at || 0) < (ms || 3 * 86400e3);
function renderResume() {
  const box = $('resumeBox');
  const hs = store.get('tt_host'), ss = store.get('tt_solo'), cs = store.get('tt_client');
  let h = '';
  if (fresh(hs, 12 * 3600e3) && hs.code) h += `<div class="resume"><div class="tx">${T('resumeHost', { c: esc(hs.code) })}</div><button class="btn gold sm" data-r="host">${T('reopen')}</button><button class="btn glass sm" data-x="tt_host">${T('discard')}</button></div>`;
  if (fresh(ss) && ss.G && (ss.kind === 'rush' || (ss.kind === 'level' && ss.n >= 1 && ss.n <= LV.COUNT))) {
    const tx = ss.kind === 'level' ? T('resumeLevel', { n: ss.n }) : T('resumeSolo', { m: esc(T('mode').rush) });
    h += `<div class="resume"><div class="tx">${tx}</div><button class="btn gold sm" data-r="solo">${T('resume')}</button><button class="btn glass sm" data-x="tt_solo">${T('discard')}</button></div>`;
  }
  if (fresh(cs, 12 * 3600e3) && cs.code) h += `<div class="resume"><div class="tx">${T('resumeClient', { c: esc(cs.code) })}</div><button class="btn gold sm" data-r="client">${T('rejoin')}</button><button class="btn glass sm" data-x="tt_client">${T('discard')}</button></div>`;
  box.innerHTML = h; box.hidden = !h;
  box.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { store.set(b.dataset.x, null); renderResume(); });
  box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    if (!needName()) return;
    if (b.dataset.r === 'host') startHost({ solo: false, restore: hs });
    else if (b.dataset.r === 'solo') { if (ss.kind === 'rush') startRush(ss); else startLevel(ss.n, ss); }
    else startClient(cs.code);
  });
}
