// ===== the waiting room: four seats, bots, Start =====
// what is on each seat is kept, so a seat is drawn again only when it changes (and only someone sitting down plays the little entrance)
const ROOM = { code: '', keys: [], acts: '' };
function renderRoom(v, room) {
  const entering = screenOn !== 'room';
  if (entering) { show('room'); stopLoop(); U.g = null; U.rid = 0; U.kind = ''; FX.clear(); ROOM.keys = []; ROOM.acts = ''; }
  if (!confirmOpen() && !(S && S.mode === 'client' && !$('overlay').hidden && $('ovCard').querySelector('.spin'))) overlay(null);
  // the code, one tile for each character
  const rc = $('roomCode');
  if (ROOM.code !== room.code || !rc.children.length) { ROOM.code = room.code; rc.innerHTML = [...String(room.code || '')].map(c => `<i>${esc(c)}</i>`).join(''); }
  const g = $('seats4'), isHost = S.isHost;
  if (g.children.length !== 4) { g.innerHTML = ''; for (let s = 0; s < 4; s++) { const d = document.createElement('div'); d.dataset.s = s; d.className = 'rs empty'; g.appendChild(d); } ROOM.keys = []; }
  for (let s = 0; s < 4; s++) {
    const p = v.seats[s], d = g.children[s];
    const key = (p ? ['p', p.bot ? 1 : 0, p.name, p.av, p.lv, p.bn, p.conn ? 1 : 0, p.wins || 0, s === v.me ? 1 : 0] : ['e']).concat(isHost ? 1 : 0, I18.lang).join('|');
    const was = ROOM.keys[s];
    if (was === key) continue;
    ROOM.keys[s] = key;
    const bub = d.querySelector('.bub');   // something they just said stays up
    if (!p) {
      d.className = 'rs empty'; d.style.removeProperty('--pc');
      d.innerHTML = `<div class="nm">${T('seatOpen')}</div><div class="sub">${T('seatWait')}</div>` + (isHost ? `<button class="btn glass sm" data-add="${s}"><svg class="ic" viewBox="0 0 24 24"><use href="#i-bot"/></svg>${T('addBot')}</button>` : '');
    } else {
      // only someone who just sat down comes in with a little bounce
      d.className = 'rs' + (!p.bot && !p.conn ? ' off' : '') + (was && was[0] === 'e' && !entering ? ' new' : '');
      d.style.setProperty('--pc', pcOf(s));
      const tags = (s === 0 ? `<span class="tag">${T('hostTag')}</span>` : '') + (s === v.me ? `<span class="tag me">${T('youTag')}</span>` : '');
      const wins = p.wins ? `<span class="wn"><svg viewBox="0 0 24 24"><use href="#i-crown"/></svg>${esc(p.wins === 1 ? T('win1') : T('wins', { n: p.wins }))}</span>` : '';
      // the host taps a bot's level to change it; guests only read it
      const lv = p.bot ? (isHost ? `<button class="lvb tap" data-lv="${s}">${T('lv')[p.lv]}</button>` : `<span class="lvb">${T('lv')[p.lv]}</span>`) : (p.conn ? '' : T('offline'));
      d.innerHTML = `${tags}<div class="av">${avSvg(p, s)}</div><div class="nm">${esc(p.bot ? botName(p) : p.name)}</div><div class="sub">${lv}</div>${wins}` +
        (isHost && s !== 0 ? `<button class="x" data-kick="${s}" aria-label="${esc(T('remove'))}"><svg viewBox="0 0 24 24"><use href="#i-close"/></svg></button>` : '');
      if (d.classList.contains('new')) SND.play('tap');
    }
    if (bub) d.appendChild(bub);
    const add = d.querySelector('[data-add]'), kick = d.querySelector('[data-kick]'), lvb = d.querySelector('[data-lv]');
    if (add) add.onclick = () => { S.addBot(s); SND.play('tap'); };
    if (kick) kick.onclick = () => { S.kick(s); SND.play('tap'); };
    if (lvb) lvb.onclick = () => { const q = S.view && S.view.seats[s]; if (!S.isHost || !q) return; S.setBotLv(s, q.lv % 4 + 1); SND.play('tap'); };
  }
  // Start, for the host; everyone else waits
  const n = v.seats.filter(p => p && (p.bot || p.conn)).length, empty = v.seats.filter(p => !p).length;
  const ak = [isHost ? 1 : 0, n < 2 ? 0 : 1, empty ? 1 : 0, I18.lang].join('|');
  if (ROOM.acts === ak) return;
  ROOM.acts = ak;
  const a = $('roomActs'); a.innerHTML = '';
  if (isHost) {
    const b = document.createElement('button'); b.className = 'btn gold'; b.innerHTML = `<svg class="ic" viewBox="0 0 24 24"><use href="#i-play"/></svg>${esc(T('start'))}`;
    b.disabled = n < 2;
    b.onclick = () => { SND.play('tap'); S.start(); };
    a.appendChild(b);
    if (empty) { const f = document.createElement('button'); f.className = 'btn glass'; f.innerHTML = `<svg class="ic" viewBox="0 0 24 24"><use href="#i-bot"/></svg>${T('fillBots')}`; f.onclick = () => { SND.play('tap'); S.fillBots(); }; a.appendChild(f); }
    if (n < 2) { const w = document.createElement('div'); w.className = 'more'; w.textContent = T('startNeed'); a.appendChild(w); }
  } else {
    const w = document.createElement('div'); w.className = 'more'; w.innerHTML = `<div class="spin sm"></div>${T('waitHost')}`; a.appendChild(w);
  }
}
$('roomBack').onclick = () => {
  if (!S) return goLobby();
  if (S.isHost) confirmBox(T('confirmEnd'), async () => { await S.leave('end'); goLobby(); });
  else confirmBox(T('confirmLeave'), async () => { await S.leave(); goLobby(); });
};
$('roomRules').onclick = () => showRules();
$('btnCopy').onclick = () => S && invite(S.code, false);
$('btnShare').onclick = () => S && invite(S.code, true);
// a tap on the code copies the invitation too
$('roomCode').onclick = () => { if (S) { invite(S.code, false); SND.play('tap'); } };
