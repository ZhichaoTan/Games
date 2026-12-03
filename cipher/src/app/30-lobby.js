// ===== the lobby: name and avatar, join / host / practice, settings, how to play =====
function applyStatic() {
  document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = T(el.dataset.t); });
  $('nick').placeholder = T('namePh');
  $('btnLang').querySelector('span').textContent = T('langBtn');
  $('meAv').setAttribute('aria-label', T('changeAv'));
  $('roomCode').setAttribute('aria-label', T('copyInvite'));
  document.title = T('title');
}
// five tiles fanned out over the title: two backs, two numbers and a key in the middle. Tap one and it turns over;
// with a mouse the fan leans a little towards the pointer
(function hero() {
  const fan = $('fan');
  const tiles = [{ c: 1 }, { c: 0, v: 2 }, { c: 0, v: KEYV }, { c: 1, v: 9 }, { c: 0 }];
  const under = [7, 2, KEYV, 9, 4];   // what each tile shows when it is face up
  fan.innerHTML = tiles.map((t, i) => `<div class="${tileClass(t, {})} h${i}" data-h="${i}">${tileInner(t, {})}</div>`).join('');
  fan.addEventListener('click', e => {
    const el = e.target.closest('[data-h]'); if (!el || el._busy) return;
    const i = +el.dataset.h, t = tiles[i];
    t.v = t.v == null ? under[i] : null;
    el._busy = true; setTimeout(() => { el._busy = false; }, 380);
    SND.play('flip');
    // the face is redrawn inside the same element, so the way it was dealt in doesn't play again
    flipEl(el, () => { el.className = `${tileClass(t, {})} h${i}`; el.querySelector('.in').innerHTML = t.v == null ? backSvg(t.c) : faceHTML(t.v); });
  });
  const hero = fan.closest('.hero');
  if (!hero || calm() || !W.matchMedia || !W.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect(), dx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), dy = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
    fan.style.transform = `translate(${(dx * 7).toFixed(1)}px,${(dy * 4).toFixed(1)}px) rotate(${(dx * 1.6).toFixed(2)}deg)`;
  });
  hero.addEventListener('pointerleave', () => { fan.style.transform = ''; });
})();
// your picture: tap it to open the row of pictures to choose from
function paintMe() {
  $('meAv').innerHTML = `<svg viewBox="0 0 100 100"><use href="#av${myAv}"/></svg><i>${icon('edit', '')}</i>`;
  const g = $('avs'); g.innerHTML = '';
  AV.AVATARS.forEach((a, i) => {
    const b = document.createElement('button');
    b.className = i === myAv ? 'on' : '';
    b.setAttribute('aria-label', a.en || ('Avatar ' + (i + 1)));
    b.innerHTML = `<svg viewBox="0 0 100 100"><use href="#av${i}"/></svg>`;
    b.onclick = () => { myAv = i; store.set('av', i); paintMe(); SND.play('tap'); const m = $('meAv'); if (m.animate) m.animate([{ transform: 'scale(.82) rotate(-8deg)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.3)' }); };
    g.appendChild(b);
  });
}
$('meAv').onclick = () => {
  const on = !$('avWrap').classList.contains('open');
  $('avWrap').classList.toggle('open', on);
  $('meAv').setAttribute('aria-expanded', on);
  SND.play('tap');
};
$('nick').value = myName;
$('nick').addEventListener('input', () => { lobErr(''); });
function lobErr(txt) {
  const e = $('lobErr');
  e.textContent = txt;
  e.classList.remove('shake');
  if (txt) { void e.offsetWidth; e.classList.add('shake'); }
}
function needName() {
  const n = $('nick').value.trim().slice(0, 10);
  if (!n) { lobErr(T('needName')); $('nick').focus(); return false; }
  myName = n; store.set('name', n); return true;
}

// ---------------- options ----------------
function segRow(lab, vals, cur, txt, set, rerender) {
  const frag = document.createDocumentFragment();
  const l = document.createElement('span'); l.textContent = lab; frag.appendChild(l);
  const seg = document.createElement('div'); seg.className = 'seg';
  for (const v of vals) {
    const b = document.createElement('button');
    b.innerHTML = txt(v); b.className = v === cur ? 'on' : '';
    b.onclick = () => { set(v); SND.play('tap'); (rerender || renderOpts)(); };
    seg.appendChild(b);
  }
  frag.appendChild(seg);
  return frag;
}
const keysTxt = v => T(v ? 'oOn' : 'oOff');
const timerTxt = v => v ? T('oSec', { n: v }) : T('oNoTimer');
const botTxt = v => v ? esc(lvName(v)) : T('oMixed');
function ruleRows(box, r, set, rerender) {
  box.appendChild(segRow(T('oKeys'), [true, false], r.keys, keysTxt, v => set({ keys: v }), rerender));
  const n = document.createElement('p'); n.className = 'optnote'; n.textContent = T('keysNote'); box.appendChild(n);
}
const pips = n => `<span class="pips">${[1, 2, 3, 4].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
function renderOpts() {
  const h = $('optsHost'); h.innerHTML = '';
  ruleRows(h, P.rules, x => { Object.assign(P.rules, x); saveP(); });
  h.appendChild(segRow(T('oTimer'), CX.TIMERS.slice(1).concat([0]), P.rules.timer, timerTxt, v => { P.rules.timer = v; saveP(); }));
  const s = $('optsSolo'); s.innerHTML = '';
  s.appendChild(segRow(T('oOpp'), [1, 2, 3], P.opp, v => String(v), v => { P.opp = v; saveP(); }));
  s.appendChild(segRow(T('oLevel'), [1, 2, 3, 4, 0], P.bot, botTxt, v => { P.bot = v; saveP(); }));
  ruleRows(s, P.rules, x => { Object.assign(P.rules, x); saveP(); });
  const lv = P.bot, card = $('lvCard');
  const html = lv
    ? `<span class="bq"><svg viewBox="0 0 100 100"><use href="#bq${lv - 1}"/></svg></span><div><b>${esc(lvName(lv))}${pips(lv)}</b><small>${esc(T('lvDesc')[lv - 1])}</small></div>`
    : `<span class="bq"><svg viewBox="0 0 100 100"><use href="#bq${Math.floor(Date.now() / 4000) % 4}"/></svg></span><div><b>${T('oMixed')}</b><small>${esc(T('lvMixDesc'))}</small></div>`;
  const was = card._lv;
  card.innerHTML = html; card._lv = lv + I18.lang;
  if (was != null && was !== card._lv && card.animate && !calm()) card.querySelector('.bq').animate([{ transform: 'scale(.7) rotate(-14deg)' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
}
function setTab(k) {
  P.tab = k; saveP();
  const i = ['join', 'host', 'solo'].indexOf(k);
  $('tabs').querySelector('.pill').style.transform = `translateX(${i * 100}%)`;
  $('tabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === k));
  $('paneJoin').hidden = k !== 'join'; $('paneHost').hidden = k !== 'host'; $('paneSolo').hidden = k !== 'solo';
  lobErr('');
}
$('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { setTab(b.dataset.tab); SND.play('tap'); });
// the room code is typed into four cells that fill up like tiles; the real input lies over them, unseen
function paintCode() {
  const v = $('joinCode').value, cells = $('codeBox').querySelectorAll('.cc');
  cells.forEach((c, i) => {
    const ch = v[i] || '';
    if (c.textContent !== ch) {
      c.textContent = ch;
      if (ch && c.animate && !calm()) c.animate([{ transform: 'translateY(6px) scale(.8)' }, { transform: 'translateY(-2px) scale(1)' }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1.5)' });
    }
    c.classList.toggle('fill', !!ch);
    c.classList.toggle('cur', i === Math.min(v.length, 3) && v.length < 4);
  });
}
$('joinCode').addEventListener('input', e => {
  const was = e.target.value.length;
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  lobErr(''); paintCode();
  if (e.target.value.length && was) SND.play('tap');
});
$('btnJoin').onclick = () => {
  if (!needName()) return;
  const c = $('joinCode').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(c)) { lobErr(T('badCode')); $('joinCode').focus(); return; }
  startClient(c);
};
$('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });
$('btnCreate').onclick = () => { if (!needName()) return; startHost({ solo: false }); };
$('btnSolo').onclick = () => { if (!needName()) return; store.set('mm_solo', null); startHost({ solo: true }); };
$('btnRules').onclick = () => { SND.play('tap'); showRules(); };
$('howBtn').onclick = () => { SND.play('tap'); showRules(); };
$('setBtn').onclick = () => { SND.play('tap'); showSettings(); };
$('btnLang').onclick = () => { I18.setLang(zh() ? 'en' : 'zh'); refreshLang(); SND.play('tap'); };
function refreshLang() {
  applyStatic(); renderOpts(); renderResume();
  UI.refresh();
  if (S && S.view && S.room) onView(S.view, S.room, true);
}
function renderResume() {
  const box = $('resumeBox');
  const hs = store.get('mm_host'), ss = store.get('mm_solo'), cs = store.get('mm_client');
  const fresh = (x, ms) => x && Date.now() - (x.at || 0) < ms;
  let h = '';
  if (fresh(ss, 14 * 86400e3) && ss.T && ss.T.R) h += `<div class="resume"><div class="tx">${T('resumeSolo', { n: ss.T.round || 1 })}</div><button class="btn gold sm" data-r="solo">${T('resume')}</button><button class="btn glass sm" data-x="mm_solo" aria-label="Discard">${icon('close')}</button></div>`;
  if (fresh(hs, 12 * 3600e3) && hs.T) h += `<div class="resume"><div class="tx">${T('resumeHost', { c: esc(hs.code) })}</div><button class="btn gold sm" data-r="host">${T('resume')}</button><button class="btn glass sm" data-x="mm_host" aria-label="Discard">${icon('close')}</button></div>`;
  if (fresh(cs, 12 * 3600e3) && cs.code) h += `<div class="resume"><div class="tx">${T('resumeClient', { c: esc(cs.code) })}</div><button class="btn gold sm" data-r="client">${T('rejoin')}</button><button class="btn glass sm" data-x="mm_client" aria-label="Discard">${icon('close')}</button></div>`;
  box.innerHTML = h; box.hidden = !h;
  box.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { store.set(b.dataset.x, null); renderResume(); });
  box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    if (!needName()) return;
    if (b.dataset.r === 'host') startHost({ solo: false, restore: hs });
    else if (b.dataset.r === 'solo') startHost({ solo: true, restore: ss });
    else startClient(cs.code);
  });
}

// ---------------- settings (the lobby's sheet and the in-game menu share these rows) ----------------
function settingsHTML(o) {
  o = o || {};
  const sw = (k, on) => `<button class="sw${on ? ' on' : ''}" data-sw="${k}" role="switch" aria-checked="${on}"></button>`;
  const seg = (k, vals, cur, txt) => `<div class="seg">${vals.map(x => `<button data-${k}="${x}" class="${x === cur ? 'on' : ''}">${txt(x)}</button>`).join('')}</div>`;
  let h = '';
  if (o.auto != null) h += `<div class="srow"><div class="lab">${T('autoplay')}<small>${T('autoplaySub')}</small></div>${sw('auto', o.auto)}</div>`;
  h += `<div class="srow col"><div class="lab">${T('sHints')}<small>${T('sHintsSub')}</small></div>${seg('hint', ['off', 'simple', 'exact'], P.hints, x => T(x === 'off' ? 'hintOff' : x === 'simple' ? 'hintSimple' : 'hintExact'))}</div>`;
  h += `<div class="srow"><div class="lab">${T('sSound')}<small>${T('sSoundSub')}</small></div>${sw('on', SND.prefs.on)}</div>`;
  if ('vibrate' in navigator) h += `<div class="srow"><div class="lab">${T('sVib')}</div>${sw('vib', SND.prefs.vib)}</div>`;
  h += `<div class="srow"><div class="lab">${T('sLang')}</div>${seg('lang', ['en', 'zh'], I18.lang, x => x === 'en' ? 'English' : '中文')}</div>`;
  if (o.speed !== false) h += `<div class="srow"><div class="lab">${T('sSpeed')}</div>${seg('sp', ['fast', 'normal', 'slow'], P.speed, x => T(x === 'fast' ? 'spFast' : x === 'slow' ? 'spSlow' : 'spNormal'))}</div>`;
  return h;
}
function bindSettings(sh, again) {
  sh.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => {
    const k = b.dataset.sw, on = !b.classList.contains('on');
    b.classList.toggle('on', on); b.setAttribute('aria-checked', on);
    if (k === 'auto') { if (S && S.setAuto) S.setAuto(on); }
    else { SND.set(k, on); if (k === 'on') { paintSound(); if (on) SND.play('tap'); } if (k === 'vib' && on) SND.vib(30); }
  });
  sh.querySelectorAll('[data-hint]').forEach(b => b.onclick = () => { P.hints = b.dataset.hint; P.hintsSet = true; saveP(); SND.play('tap'); UI.refresh(); again(); });
  sh.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { I18.setLang(b.dataset.lang); refreshLang(); again(); });
  sh.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { P.speed = b.dataset.sp; saveP(); SND.play('tap'); again(); });
}
function showSettings() {
  const sh = sheet(head(T('hSettings')) + settingsHTML({}), { id: 'settings' });
  bindSettings(sh, showSettings);
}
// how to play: the words, and between them small pictures made of the game's own tiles
function ruleFigs() {
  const t = (c, v, o) => tileHTML(Object.assign({ c, v }, o), {});
  const aimed = (c, v) => `<div class="tile ${c ? 'w' : 'k'} back">${tileInner({ c }, {})}<div class="gv">${lensHTML(v, null)}</div></div>`;
  const then = ok => `<span class="arrow ${ok ? 'ok' : 'no'}">${icon(ok ? 'check' : 'cross', '')}</span>`;
  let set = '';
  for (const c of [0, 1]) { for (let v = 0; v < 12; v++) set += t(c, v); set += t(c, KEYV); if (!c) set += '<i class="brk"></i>'; }
  return {
    figSet: `<div class="fig set">${set}</div>`,
    figRow: `<div class="fig">${t(0, 2)}${t(0, 5)}${t(1, 5)}${t(1, 9)}</div>`,
    figHit: `<div class="fig act">${aimed(1, 7)}${then(true)}${t(1, 7, { open: true })}</div>`,
    figMiss: `<div class="fig act">${aimed(0, 3)}${then(false)}${t(0, null, { bad: [3] })}</div>`,
    figKey: `<div class="fig">${t(0, 3)}${t(1, 6)}${t(0, KEYV)}${t(0, 9)}</div>`,
  };
}
function showRules() {
  sheet(head(T('hRules')) + `<div class="rules-txt">${T('rulesHtml', ruleFigs())}<div class="kbd">${T('kbdTip')}</div></div>`, { id: 'rules' });
}
