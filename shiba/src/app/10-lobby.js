// ===== the lobby: name and avatar, join / host / solo modes, unfinished games =====
function applyStatic() {
  document.documentElement.lang = I18.lang === 'zh' ? 'zh' : 'en';
  document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = T(el.dataset.t); });
  $('nick').placeholder = T('namePh');
  $('btnLang').querySelector('span').textContent = T('langBtn');
  document.title = I18.lang === 'zh' ? T('titleA') + T('titleB') : T('title');
}
$('scene').innerHTML = A.scene('sc');
A.mood($('scene').querySelector('.shiba'), 'happy');

// ---------- the picture at the top plays itself: the block drops into the gap, two rows pop, what is left comes down ----------
const HERO = { t: 0, mt: 0, on: false };
function heroPlay() {
  if (RM || HERO.on) return;
  HERO.on = true;
  const sc = $('scene'), fall = sc.querySelector('.fall'), stack = sc.querySelector('.stack'), pup = sc.querySelector('.pup');
  const ghost = sc.querySelector('.sc-ghost'), flash = sc.querySelector('.sc-flash'), rows = sc.querySelectorAll('.sc-row');
  if (!fall || !stack || !ghost || !flash) return;
  const wait = (ms, f) => { HERO.t = setTimeout(() => { if (screenOn === 'lobby') f(); else HERO.on = false; }, ms); };
  const mine = y => fall.querySelectorAll(`.sc-cell[data-y="${y}"]`);
  // cells pop from the middle of the row outwards
  const late = el => { el.style.transitionDelay = Math.abs((+el.dataset.x || 0) - 3) * 45 + 'ms'; };
  const reset = () => {
    fall.classList.remove('go'); fall.style.transform = '';
    rows.forEach(r => r.classList.remove('pop'));
    sc.querySelectorAll('.sc-cell').forEach(c => { c.classList.remove('gone', 'drop'); c.style.transform = ''; c.style.transitionDelay = ''; });
    flash.classList.remove('on'); ghost.style.opacity = '';
  };
  const round = () => wait(2600, () => {
    if (document.hidden) return round();
    // 1. the block drops into the gap
    fall.classList.add('go'); fall.style.transform = 'translateY(90px)'; ghost.style.opacity = '0';
    wait(520, () => {
      // 2. it lands: the two rows it filled pop, and the shiba hops
      flash.classList.add('on');
      rows.forEach(r => { r.querySelectorAll('.sc-cell').forEach(late); r.classList.add('pop'); });
      [...mine(1), ...mine(2)].forEach(c => { late(c); c.classList.add('gone'); });
      retrig(pup, 'hop');
      wait(430, () => {
        // 3. the cell that is left comes down two rows
        mine(0).forEach(c => { c.classList.add('drop'); c.style.transform = 'translateY(48px)'; });
        wait(2000, () => {
          // 4. everything fades, goes back to the start, and comes in again
          stack.style.opacity = '0'; fall.style.opacity = '0';
          wait(480, () => { reset(); requestAnimationFrame(() => { stack.style.opacity = ''; fall.style.opacity = ''; }); round(); });
        });
      });
    });
  });
  round();
}
// a tap on the picture: the shiba is pleased
$('scene').addEventListener('click', () => {
  const sc = $('scene'), pup = sc.querySelector('.pup'), sh = sc.querySelector('.shiba');
  SND.play('yip');
  A.mood(sh, 'love'); clearTimeout(HERO.mt); HERO.mt = setTimeout(() => A.mood(sh, 'happy'), 1500);
  retrig(pup, 'hop');
  const r = pup.getBoundingClientRect();
  FX.hearts(r.left + r.width * 0.5, r.top + r.height * 0.25, 5);
});

// ---------- name and avatar ----------
const avOpen = on => { $('avWrap').classList.toggle('open', on); $('meAv').classList.toggle('open', on); $('meAv').setAttribute('aria-expanded', on ? 'true' : 'false'); };
function paintMe() {
  $('meAv').innerHTML = `<svg viewBox="0 0 100 100"><use href="#av${myAv}"/></svg><span class="ed"><svg viewBox="0 0 24 24"><use href="#i-edit"/></svg></span>`;
  $('meAv').setAttribute('aria-label', T('pickAv'));
  const g = $('avs'); g.innerHTML = '';
  AV.AVATARS.forEach((a, i) => {
    const b = document.createElement('button');
    b.className = i === myAv ? 'on' : '';
    b.setAttribute('aria-label', I18.lang === 'zh' ? a.zh : a.en);
    b.innerHTML = `<svg viewBox="0 0 100 100"><use href="#av${i}"/></svg>`;
    b.onclick = () => {
      myAv = i; store.set('av', i); paintMe(); SND.play('tap');
      nudge($('meAv'), [{ transform: 'scale(.86)' }, { transform: 'scale(1.08)', offset: 0.6 }, { transform: 'none' }], 320);
      setTimeout(() => avOpen(false), 260);   // picked: the list folds away again (on a wide screen it always shows)
    };
    g.appendChild(b);
  });
}
$('meAv').onclick = () => { avOpen(!$('avWrap').classList.contains('open')); SND.play('tap'); };
$('nick').value = myName;
$('nick').addEventListener('input', () => { $('lobErr').textContent = ''; });
$('nick').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
const shake = el => { retrig(el, 'bad'); setTimeout(() => el.classList.remove('bad'), 600); };
// something is missing: say so under the buttons, or in a toast when that line is off the screen
function lobErr(msg) {
  const el = $('lobErr'); el.textContent = msg;
  const r = el.getBoundingClientRect();
  if (r.top > innerHeight - 8 || r.bottom < 0) toast(msg, 2200);
}
function needName() {
  const n = $('nick').value.trim().slice(0, 10);
  if (!n) { lobErr(T('needName')); shake($('nick')); $('nick').focus(); return false; }
  myName = n; store.set('name', n); return true;
}
const BOTV = [1, 2, 3, 4, 0];
const botTxt = v => (v ? T('lv')[v] : T('lvMix'));
function segRow(lab, vals, cur, txt, set) {
  const row = document.createDocumentFragment();
  const l = document.createElement('span'); l.textContent = lab; row.appendChild(l);
  const seg = document.createElement('div'); seg.className = 'seg';
  for (const v of vals) {
    const b = document.createElement('button');
    b.textContent = txt(v); b.className = v === cur ? 'on' : '';
    b.onclick = () => { set(v); saveP(); SND.play('tap'); renderOpts(); };
    seg.appendChild(b);
  }
  row.appendChild(seg);
  return row;
}
// the four solo modes as cards, each with a little block and the best result
// [block, turn, x, y, cell size, where it looks]
const MODE_ART = { marathon: [[2, 0, 24, 14, 12, 0]], sprint: [[1, 0, 2, 26, 12, 1]], ultra: [[3, 0, 12, 14, 12, 0]], versus: [[3, 1, 4, 9, 10, 1], [3, 3, 26, 9, 10, -1]] };
function renderModes() {
  const g = $('modes'); g.innerHTML = '';
  for (const m of MODES) {
    const b = document.createElement('button');
    b.className = 'mode' + (P.mode === m ? ' on' : '');
    b.dataset.m = m;
    const art = MODE_ART[m].map(([t, r, x, y, s, look]) => A.block(t, x, y, s, { p: 'sb', r, face: 'awake', look })).join('');
    const best = m === 'versus' ? '' : bestTxt(m);
    b.innerHTML = `<svg viewBox="0 0 50 40">${art}</svg><b>${esc(T('mode')[m])}</b><small>${best ? esc(T('best', { v: best })) : m === 'versus' ? '&nbsp;' : esc(T('noBest'))}</small>`;
    b.onclick = () => { P.mode = m; saveP(); SND.play('tap'); renderModes(); renderOpts(); fabSync(); };
    g.appendChild(b);
  }
  $('modeTip').textContent = T('modeTip')[P.mode];
}
function renderOpts() {
  const h = $('optsHost'); h.innerHTML = '';
  h.appendChild(segRow(T('oBots'), BOTV, P.hbot, botTxt, v => { P.hbot = v; }));
  const s = $('optsSolo'); s.innerHTML = '';
  if (P.mode === 'versus') {
    s.appendChild(segRow(T('oFoes'), [1, 2, 3], P.foes, String, v => { P.foes = v; }));
    s.appendChild(segRow(T('oBots'), BOTV, P.bot, botTxt, v => { P.bot = v; }));
  } else if (P.mode === 'marathon') s.appendChild(segRow(T('oLevel'), [1, 5, 10, 15], P.lv0, String, v => { P.lv0 = v; }));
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
  if (!/^[A-Z0-9]{4}$/.test(c)) { lobErr(T('badCode')); shake($('joinCode')); return; }
  startClient(c);
};
$('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });
$('btnCreate').onclick = () => { if (!needName()) return; startHost({ solo: false }); };
$('btnSolo').onclick = () => {
  if (!needName()) return;
  if (P.mode === 'versus') startHost({ solo: true });
  else startSolo(P.mode);
};
$('btnRules').onclick = () => showRules();
$('btnLang').onclick = () => { I18.set(I18.lang === 'zh' ? 'en' : 'zh'); refreshLang(); SND.play('tap'); };
function refreshLang() { applyStatic(); paintMe(); renderModes(); renderOpts(); renderResume(); fabSync(); if (U.refresh) U.refresh(); }

// ---------- the main button again, floating at the bottom of a phone while the real one is not all on the screen ----------
const FAB = { io: null, el: null, seen: true, typing: false };
const fabReal = () => (P.tab === 'solo' ? $('btnSolo') : P.tab === 'host' ? $('btnCreate') : null);
function fabSync() {
  const real = fabReal();
  $('fab').classList.toggle('on', screenOn === 'lobby' && !!real && !FAB.seen && !FAB.typing);
  if (real) $('fabBtn').innerHTML = P.tab === 'solo' ? `${esc(T('startSolo'))}<small>· ${esc(T('mode')[P.mode])}</small>` : esc(T('create'));
}
function fabWatch() {
  if (!FAB.io) return;
  FAB.io.disconnect(); FAB.el = fabReal(); FAB.seen = true;
  if (FAB.el) FAB.io.observe(FAB.el);
  fabSync();
}
if ('IntersectionObserver' in W) FAB.io = new IntersectionObserver(es => { for (const e of es) if (e.target === FAB.el) FAB.seen = e.isIntersecting; fabSync(); }, { root: $('lobby'), threshold: 0.98 });
$('fabBtn').onclick = () => { const b = fabReal(); if (b) b.click(); };
$('lobby').addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') { FAB.typing = true; fabSync(); } });
$('lobby').addEventListener('focusout', e => { if (e.target.tagName === 'INPUT') { FAB.typing = false; setTimeout(fabSync, 120); } });

// ---------- games left unfinished ----------
const fresh = (x, ms) => x && Date.now() - (x.at || 0) < (ms || 3 * 86400e3);
function renderResume() {
  const box = $('resumeBox');
  const hs = store.get('sb_host'), ss = store.get('sb_solo'), cs = store.get('sb_client');
  let h = '';
  if (fresh(hs, 12 * 3600e3) && hs.code) h += `<div class="resume"><div class="tx">${T('resumeHost', { c: esc(hs.code) })}</div><button class="btn gold sm" data-r="host">${T('reopen')}</button><button class="btn glass sm" data-x="sb_host">${T('discard')}</button></div>`;
  if (fresh(ss) && ss.G && MODES.includes(ss.mode)) h += `<div class="resume"><div class="tx">${T('resumeSolo', { m: esc(T('mode')[ss.mode]) })}</div><button class="btn gold sm" data-r="solo">${T('resume')}</button><button class="btn glass sm" data-x="sb_solo">${T('discard')}</button></div>`;
  if (fresh(cs, 12 * 3600e3) && cs.code) h += `<div class="resume"><div class="tx">${T('resumeClient', { c: esc(cs.code) })}</div><button class="btn gold sm" data-r="client">${T('rejoin')}</button><button class="btn glass sm" data-x="sb_client">${T('discard')}</button></div>`;
  box.innerHTML = h; box.hidden = !h;
  box.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { store.set(b.dataset.x, null); renderResume(); });
  box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    if (!needName()) return;
    if (b.dataset.r === 'host') startHost({ solo: false, restore: hs });
    else if (b.dataset.r === 'solo') startSolo(ss.mode, ss);
    else startClient(cs.code);
  });
}
