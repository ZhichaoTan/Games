// ===== sheets: results, menu, chat, rules =====
function maybeResults(v, force) {
  const g = v.g, last = g.ev.slice().reverse().find(e => e.k === 'end') || {}, end = last.n || g.evn;
  if (U.resultShown === end && !(force && sheetOn === 'result')) return;
  const first = U.resultShown !== end;
  U.resultShown = end;
  // the first time, let the last move (and the storm) play out before the sheet comes up
  if (first) setTimeout(() => { if (S && S.view && S.view.g && S.view.g.over && U.resultShown === end) showResults(true); }, last.why === 'sunk' && !reducedMotion() ? 2600 : 1700);
  else showResults(false);
}
const crownSvg = () => '<svg class="crown" viewBox="0 0 34 24" aria-hidden="true"><path d="M3.2 19.5 1.6 5.6l8.3 6.6L17 1.8l7.1 10.4 8.3-6.6-1.6 13.9z" fill="#ffd76a" stroke="#8a5d10" stroke-width="1.2" stroke-linejoin="round"/><path d="M5.6 17.4 4.6 9.6l5.6 4.5L17 5.6" fill="none" stroke="#fff6cf" stroke-opacity=".8" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><rect x="2.8" y="19" width="28.4" height="3.8" rx="1.6" fill="#e9b949" stroke="#8a5d10" stroke-width="1.1"/><circle cx="17" cy="13.4" r="1.9" fill="#e5492f" stroke="#8a2a17" stroke-width=".6"/><circle cx="9" cy="15.6" r="1.2" fill="#5fd3c6"/><circle cx="25" cy="15.6" r="1.2" fill="#5fd3c6"/></svg>';
// who won, in a line: one winner; several sharing first place; or everyone level
function winLine(v) {
  const g = v.g, res = g.res; if (!res) return '';
  const names = res.win.map(s => nameOf(v, s));
  const both = I18.lang === 'zh' ? names.join('、') : names.length > 2 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names.join(' and ');
  return res.win.length > 1 ? (res.win.length === g.pl.length ? T('resTie') : T('resShare', { n: both })) : res.win.includes(v.me) ? T('resYou') : T('resWin', { n: names[0] });
}
function showResults(sound) {
  const v = S.view, g = v.g, res = g.res; if (!res) return;
  const me = v.me, won = res.win.includes(me), tie = res.win.length === g.pl.length;
  const t2 = winLine(v);
  const conf = sound && won && !tie ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 30 }, (_, k) => `<i style="--x:${(k * 37 % 100)}%;--d:${(k * 53 % 9) * 80 + 250}ms;--r:${(k * 71 % 360)}deg;--c:${['#ffd76a', '#9dffc6', '#ff8a73', '#7de6d6', '#fff6d8'][k % 5]}"></i>`).join('')}</div>` : '';
  let h = conf + `<div class="res-hero${sound ? ' fresh' : ''}${won ? '' : ' lose'}"><div class="rays"></div>` +
    `<div class="wav">${res.win.map(s => `<span class="av" style="--pc:${pcOf(s)}">${avSvg(v.seats[s] || { bot: true, lv: 2 }, s)}${tie ? '' : crownSvg()}</span>`).join('')}</div>` +
    `<div class="t1">${esc(T(res.why === 'sunk' ? 'resTitle' : 'resAll'))}</div><div class="t2">${esc(t2)}</div></div>`;
  const rank = [];
  res.rows.forEach((r, k) => {
    const up = res.rows[k - 1];
    rank[k] = up && up.pts === r.pts && up.saved === r.saved ? rank[k - 1] : k + 1;   // level players share a place
    const p = v.seats[r.s] || { name: '?', bot: true, lv: 2 };
    const win = res.win.includes(r.s);
    const tk = r.all.slice().sort((a, b) => (b.st === 'safe') - (a.st === 'safe') || b.v - a.v).map((x, j) => `<span style="--j:${j}" class="${x.st === 'safe' ? 'safe' : 'lost'}${x.how === 'eaten' ? ' eaten' : ''}" title="${esc(T(x.st === 'safe' ? 'howSafe' : x.how === 'eaten' ? 'howEaten' : 'howTide'))}">${A.piece('isl', r.s, x.v)}</span>`).join('');
    h += `<div class="rrow${win ? ' win' : ''}${r.s === me ? ' me' : ''}${sound ? ' fresh' : ''}" style="--pc:${pcOf(r.s)};--i:${k}"><span class="rk">${rank[k]}</span><span class="av">${avSvg(p, r.s)}</span>` +
      `<div class="bd"><div class="nm">${esc(p.name)}${r.s === me ? `<small>${esc(T('youTag'))}</small>` : ''}</div><div class="tk">${tk}</div></div>` +
      `<div class="pts"><b><svg viewBox="0 0 24 24"><use href="#g-pearl"/></svg><span>${r.pts}</span></b><small>${esc(T('savedOf', { a: r.saved, b: r.of }))}</small></div></div>`;
  });
  if (v.games > 1) h += `<div class="tally">${g.pl.map(s => `${esc(nameOf(v, s))} ${v.wins[s]}`).join(' · ')}</div>`;
  h += '<div class="resfoot" id="resFoot"></div>';
  const sh = sheet(h, { id: 'result', lock: true });
  const f = $('resFoot');
  if (S.isHost && S.again) f.appendChild(btn(T('again'), 'gold', () => { closeSheet(); S.again(); }));
  else if (!S.ended) { const w = document.createElement('div'); w.className = 'more'; w.innerHTML = `<div class="spin sm"></div>${esc(T('waitHost'))}`; f.appendChild(w); }
  const two = document.createElement('div'); two.className = 'two'; f.appendChild(two);
  two.appendChild(btn(T('peek'), 'glass', () => { closeSheet(); draw(); }, 'eye'));   // the dock then offers the way back
  two.appendChild(btn(T('backLobby'), 'glass', async () => { if (S && S.leave && !S.ended) await S.leave('end'); goLobby(); }, 'back'));
  if (sound) SND.play(won ? 'win' : 'lose');
  // the first time: the pearls count up as each row comes in
  if (sound && !reducedMotion()) sh.querySelectorAll('.rrow .pts b span').forEach((b, k) => {
    const end = +b.textContent; if (!(end > 0)) return;
    b.textContent = '0';
    const t0 = performance.now() + 600 + k * 110, dur = 700;
    const tick = now => { const q = clamp((now - t0) / dur, 0, 1); b.textContent = Math.round(end * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  return sh;
}
// ---------- menu ----------
$('btnMenu').onclick = () => { SND.play('tap'); showMenu(); };
$('btnChat').onclick = () => { SND.play('tap'); showChat(); };
$('btnSound').onclick = () => { SND.set('on', !SND.prefs.on); paintSound(); if (SND.prefs.on) SND.play('tap'); };
function paintSound() { $('btnSound').innerHTML = `<svg viewBox="0 0 24 24"><use href="#i-${SND.prefs.on ? 'sound' : 'mute'}"/></svg>`; }
paintSound();
const togRow = (lab, on, id) => `<div class="mrow"><span class="grow">${lab}</span><button class="tog${on ? ' on' : ''}" data-tog="${id}" aria-label="${esc(lab)}"><i></i></button></div>`;
// three small buttons share one row
const threeUp = sh => { const g = sh.querySelector('.mgrid'); if (g) g.classList.toggle('three', g.children.length === 3); };
function showMenu() {
  if (!S || !S.view) return;
  const v = S.view, room = S.room || {}, me = v.me, host = S.isHost, g = v.g;
  let h = head(T('menu'));
  if (!room.solo) h += `<div class="mrow"><span class="grow">${esc(T('roomChip', { c: room.code }))}</span><button class="btn glass sm" id="mInv"><svg class="ic" viewBox="0 0 24 24"><use href="#i-share"/></svg>${esc(T('share'))}</button></div>`;
  h += `<div class="mhd">${esc(T('players'))}</div>`;
  v.seats.forEach((p, s) => {
    if (!p || (g && !g.pl.includes(s))) return;
    let right = '';
    if (host && p.bot) right += `<button class="lvb" data-lv="${s}">${esc(T('lv')[p.lv])}</button>`;
    if (host && s !== 0 && !p.bot && !room.solo) right += `<button class="btn glass sm" data-kick="${s}">${esc(T('kick'))}</button>`;
    const st = !p.bot && p.conn === false ? ` · ${T('offline')}` : !p.bot && p.auto ? ` · ${T('autoTag')}` : '';
    h += `<div class="mrow"><span class="av" style="--pc:${pcOf(s)}">${avSvg(p, s)}</span><span class="grow">${esc(p.name)}${s === me ? ` <small>${esc(T('youTag'))}</small>` : ''}<small>${esc(st)}</small></span>${right}</div>`;
  });
  h += `<div class="mhd">${esc(T('mSet'))}</div>`;
  if (g && !g.over) h += togRow(T('mAuto'), !!(v.seats[me] && v.seats[me].auto), 'auto');
  h += togRow(T('sound'), SND.prefs.on, 'on');
  h += togRow(T('mAmb'), SND.prefs.amb !== false, 'amb');
  if ('vibrate' in navigator) h += togRow(T('vib'), SND.prefs.vib, 'vib');
  h += `<div class="mrow"><span class="grow">${esc(T('lang'))}</span><div class="seg"><button data-lang="en" class="${I18.lang === 'en' ? 'on' : ''}">English</button><button data-lang="zh" class="${I18.lang === 'zh' ? 'on' : ''}">中文</button></div></div>`;
  if (host) h += `<div class="mrow"><span class="grow">${esc(T('botSpeed'))}</span><div class="seg">${['fast', 'normal', 'slow'].map(x => `<button data-sp="${x}" class="${P.speed === x ? 'on' : ''}">${esc(spTxt(x))}</button>`).join('')}</div></div>`;
  h += '<div class="mgrid">';
  h += `<button class="btn glass" id="mRules"><svg class="ic" viewBox="0 0 24 24"><use href="#i-rule"/></svg>${esc(T('rules'))}</button>`;
  h += `<button class="btn glass" data-fb="menu"><svg class="ic" viewBox="0 0 24 24"><use href="#i-fb"/></svg>${esc(T('feedback'))}</button>`;
  if (host && !room.solo) h += `<button class="btn glass" id="mPause"><svg class="ic" viewBox="0 0 24 24"><use href="#i-${room.paused ? 'play' : 'pause'}"/></svg>${esc(T(room.paused ? 'resumeGame' : 'pause'))}</button>`;
  h += '</div><div class="mgrid one">';
  if (room.solo) h += `<button class="btn red" id="mLeave">${esc(T('leaveSolo'))}</button>`;
  else if (host) h += `<button class="btn glass" id="mSave">${esc(T('leaveSave'))}</button><button class="btn red" id="mEnd">${esc(T('endGame'))}</button>`;
  else h += `<button class="btn red" id="mLeave">${esc(T('leaveRoom'))}</button>`;
  h += '</div>';
  const sh = sheet(h, { id: 'menu' });
  threeUp(sh);
  sh.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => {
    const k = b.dataset.tog, on = !b.classList.contains('on');
    b.classList.toggle('on', on); SND.play('tap');
    if (k === 'auto') S.setAuto(on);
    else { SND.set(k, on); if (k === 'on') paintSound(); if (k === 'vib' && on) SND.vibrate(40); }
  });
  sh.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { I18.set(b.dataset.lang); refreshLang(); showMenu(); });
  sh.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { S.setSpeed(b.dataset.sp); showMenu(); });
  sh.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const s = +b.dataset.lv; S.setBotLv(s, v.seats[s].lv % 3 + 1); setTimeout(showMenu, 60); });
  sh.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => { S.kick(+b.dataset.kick); setTimeout(showMenu, 60); });
  const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
  on('mInv', () => invite(room.code, true));
  on('mRules', () => showRules());
  on('mPause', () => { S.togglePause(); closeSheet(); });
  on('mLeave', async () => {
    if (room.solo) { await S.leave(); goLobby(); return; }
    closeSheet(); confirmBox(T('confirmLeave'), async () => { await S.leave(); goLobby(); });
  });
  on('mSave', async () => { await S.leave('save'); goLobby(); });
  on('mEnd', () => { closeSheet(); confirmBox(T('confirmEnd'), async () => { await S.leave('end'); goLobby(); }); });
}

// ---------- chat ----------
function showChat() {
  if (!S) return;
  let h = head(T('chat'));
  h += `<div class="emos">${EMOS.map(e => `<button data-e="${e}">${e}</button>`).join('')}</div>`;
  h += `<div class="phr">${T('phrases').map((p, i) => `<button data-p="${i}">${esc(p)}</button>`).join('')}</div>`;
  h += `<div class="code-row chatrow"><input class="inp" id="chatIn" maxlength="40" placeholder="${esc(T('chatPh'))}"><button class="btn gold" id="chatGo">${esc(T('send'))}</button></div>`;
  const sh = sheet(h, { id: 'chat' });
  sh.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { S.chat({ emo: b.dataset.e }); closeSheet(); });
  sh.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { S.chat({ p: +b.dataset.p }); closeSheet(); });
  const go = () => { const t = $('chatIn').value.trim(); if (t) { S.chat({ text: t }); closeSheet(); } };
  $('chatGo').onclick = go;
  $('chatIn').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}

// ---------- rules, with the pieces drawn in ----------
function showRules() {
  const P2 = (k, seat, num) => A.piece(k, seat || 0, num || 0, 'pc');
  const medal = k => `<svg viewBox="-10.5 -10.5 21 21" aria-hidden="true">${A.medal(k)}</svg>`;
  let h = head(T('rulesTitle'));
  h += '<div class="rules-txt">';
  h += `<h4>${esc(T('rGoalH'))}</h4><div class="rgoal">${P2('lh')}<p>${esc(T('rGoal'))}</p></div>`;
  // the turn, step by step
  const tpic = [`<div><div class="dice">${['shark', 'oct', 'crab', 'moon'].map(k => A.dieFace(k)).join('')}</div></div>`, P2('isl', 0, 3), A.swatch(0), P2('shark')];
  h += `<h4>${esc(T('rTurnH'))}</h4><div class="rturn">${T('rTurn').map((x, i) => `<div class="rt"><span class="n">${i + 1}</span><div class="g">${esc(x)}${i === 0 ? tpic[0] : ''}</div>${i ? `<span class="pic">${tpic[i]}</span>` : ''}</div>`).join('')}</div>`;
  h += `<h4>${esc(T('rStepsH'))}</h4><p>${esc(T('rSteps'))}</p>`;
  h += `<h4>${esc(T('rTideH'))}</h4><div class="tiers">${[0, 1, 2].map(el => `<div><span class="pic">${A.swatch(el)}</span><b>${esc(T('elC')[el])}</b>${esc(T('tide')[el])}</div>`).join('')}</div><p>${esc(T('rTide'))}</p>`;
  h += `<h4>${esc(T('rBacksH'))}</h4><div class="rgrid">`;
  const RB = T('rBacks');
  for (const k of ['boat', 'dolphin', 'buoy', 'tail', 'shark', 'oct', 'reef', 'none']) h += `<div class="rl ${['shark', 'oct'].includes(k) ? 'bad' : ['reef', 'none'].includes(k) ? '' : 'good'}"><div class="hd">${medal(k)}<span>${esc(T('backN')[k])}</span></div>${esc(RB[k])}</div>`;
  h += `</div><h4>${esc(T('rCrH'))}</h4><div class="rlist">`;
  const RC = T('rCr');
  for (const k of ['shark', 'oct', 'crab', 'moon']) h += `<div class="rl">${k === 'moon' ? A.dieFace('moon', 'pc') : P2(k)}<div><b>${esc(T('cr')[k])}</b> ${esc(RC[k])}</div></div>`;
  h += `</div><h4>${esc(T('rSetupH'))}</h4><p>${esc(T('rSetup'))}</p>`;
  h += `<h4>${esc(T('rTipsH'))}</h4><p class="tipbox">${esc(T('rTips'))}</p>`;
  h += '</div>';
  sheet(h, { id: 'rules' });
}
