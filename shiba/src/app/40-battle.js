// ===== a battle on this screen (the same for the host and a guest): rounds, the opponents' wells, aiming, results =====
// view: { seats: [{name, av, bot, lv, bn, conn, wins} | null], me, rd: { id, n, phase: count|play|over, goIn, pl, st: {seat: {out, place, why, ko, sent, by}}, win } | null }
// room: { code, solo, lobby (the waiting room is showing) }
function onView(v, room, again) {
  S.view = v; S.room = room;
  S.minis = drawMinis; S.tbInfo = battleInfo; S.myStat = myStatOf;
  if (room.lobby || !v.rd) { renderRoom(v, room); return; }
  if (screenOn !== 'game' || U.kind !== 'battle') {
    S.snaps = S.snaps || {};
    setupScreen({ kind: 'battle', battle: true, chat: !room.solo });
    U.rid = 0;
  }
  battle(v, room);
}
const nameOf = (v, s) => { const p = v.seats[s]; if (p) return p.bot ? botName(p) : p.name; const n = v.rd && v.rd.names && v.rd.names[s]; return n ? (n.bn >= 0 ? T('botNames')[n.bn % 8] : n.name) : '?'; };
const playing = v => !!(v.rd && v.rd.pl.includes(v.me));
const aliveIn = (v, s) => !!(v.rd && v.rd.pl.includes(s) && v.rd.st[s] && !v.rd.st[s].out);
function battle(v, room) {
  const rd = v.rd;
  if (U.rid !== rd.id) {
    // a new round
    U.rid = rd.id; U.resShown = false; U.outPlace = 0; U.watch = -1; S.aim = -1; S.snaps = {};
    FX.clear(); WELL.flash = []; WELL.trail = []; WELL.fall = WELL.rise = WELL.disp = null; U.ver++;
    U.b2b = 0; U.runKey = ''; U.inc = []; U.clearAt = 0; U.deadAt = 0; U.mood = ''; U.moodT = 0;
    $('pops').innerHTML = '';
    $('wellbox').querySelectorAll('.pts,.banner').forEach(d => d.remove());
    if (sheetOn) closeSheet();
    const pk = $('peekBack'); if (pk) pk.hidden = true;
    U.g = null;
    if (playing(v) && rd.phase === 'count') {
      const g = new SB.Game({ mode: 'versus', seed: rd.seed, gseed: rd.seed * 31 + v.me * 7 + 1 });
      U.g = g;
      SND.music.tempo(1);
      countdown(now() + Math.max(0, rd.goIn), () => { if (U.g === g && S.view.rd && S.view.rd.id === rd.id && S.view.rd.phase !== 'over') { g.start(); drain(); SND.music.start(true); } });
    } else if (playing(v) && rd.phase === 'play' && aliveIn(v, v.me)) {
      // the page was reloaded during a round: that board is gone
      if (S.out) S.out('net');
      U.outPlace = -1;
    } else if (!playing(v) && rd.phase !== 'over') {
      msg(`<div class="s">${esc(T('joinNext'))}</div>`);
      setTimeout(() => { if (U.rid === rd.id && !U.g) msg(''); }, 3500);
    }
    buildOpps(v);
    // the first battle with two or more opponents: say how aiming works
    if (playing(v) && oppSeats(v).length >= 2 && !store.get('sb_tip_aim')) { store.set('sb_tip_aim', 1); setTimeout(() => toast(T('autoTarget'), 5500), 900); }
  }
  paintOpps(v);
  tbInfo();
  const me = rd.st[v.me];
  // the host says I'm out (I dropped off the network for too long): stop my well too
  if (me && me.out && U.g && U.g.started && !U.g.over) { U.g.end('net'); drain(); }
  // I'm out: say where I finished, then watch someone still in
  if (me && me.out && U.outPlace !== me.place && rd.phase !== 'over') {
    U.outPlace = me.place;
    const others = rd.pl.filter(s => s !== v.me && aliveIn(v, s));
    msg(`<div class="h">${esc(T('youOut'))}</div><div class="s">${esc(T('placeN')[me.place] || '')}</div>` + (others.length > 1 ? `<div class="s">${esc(T('tapWatch'))}</div>` : ''), true);
    setTimeout(() => { if (U.rid === rd.id && S.view.rd.phase !== 'over') { pickWatch(); msg(''); } }, 2200);
  }
  if (U.watch >= 0 && !aliveIn(v, U.watch) && rd.phase === 'play' && (!U.g || U.g.over)) pickWatch();
  if (rd.phase === 'over' && !U.resShown) {
    U.resShown = true;
    if (U.g && !U.g.over) U.g.end('win', true);
    drain();
    SND.music.stop();
    $('wellbox').querySelectorAll('.banner').forEach(b => b.remove());
    const won = rd.win === v.me;
    if (won) { SND.play('win'); setMood('proud', 4000); cheer(true); retrig($('pup'), 'jump'); }
    else if (playing(v)) SND.play('lose', 300);
    msg(rd.win < 0 ? `<div class="h">${esc(T('draw'))}</div>` : won ? `<div class="h">${esc(T('youWin'))}</div>` : `<div class="h">${esc(T('roundOver'))}</div><div class="s">${esc(T('theyWin', { n: nameOf(v, rd.win) }))}</div>`, true);
    setTimeout(() => { if (U.rid === rd.id && S.view.rd && S.view.rd.phase === 'over') showBattleResults(); }, won ? 2100 : 1700);
  }
}
function pickWatch() {
  const v = S.view, rd = v.rd; if (!rd) return;
  const alive = rd.pl.filter(s => s !== v.me && aliveIn(v, s));
  if (!alive.length) return;
  if (!alive.includes(U.watch)) U.watch = alive.includes(S.aim) ? S.aim : alive[0];
  U.ver++;
  paintOpps(v); tbInfo();
}
// ---------- the opponents' cards ----------
function oppSeats(v) { return v.rd ? v.rd.pl.filter(s => s !== v.me) : []; }
function buildOpps(v) {
  const box = $('opps'); box.innerHTML = '';
  const ic = k => `<svg viewBox="0 0 24 24"><use href="#i-${k}"/></svg>`;
  for (const s of oppSeats(v)) {
    const d = document.createElement('div');
    d.className = 'opp'; d.dataset.s = s; d.style.setProperty('--pc', pcOf(s));
    // the small well (with the bubble rows waiting for that player along its side, and where they finished over it), who it is, what they did
    d.innerHTML = `<div class="mw"><canvas></canvas><i class="mq"></i><span class="pl"></span></div>` +
      `<div class="inf"><div class="who"><span class="av"></span><span class="nm"></span></div><div class="st"><span>${ic('send')}<b>0</b></span><span class="k">${ic('ko')}<b>0</b></span></div></div>` +
      `<span class="tg">${ic('target')}</span>`;
    d.onclick = () => tapOpp(s);
    box.appendChild(d);
  }
  U.minisDirty = true; U.miniKey = {};
  layout();
}
// a number on a card: it hops when it goes up
function cardNum(b, n) {
  const t = String(n); if (b.textContent === t) return;
  const up = +t > +b.textContent; b.textContent = t;
  if (up) nudge(b, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)', color: '#ffd76a', offset: 0.35 }, { transform: 'scale(1)' }], 380);
}
function paintOpps(v) {
  const rd = v.rd; if (!rd) return;
  const mine = aliveIn(v, v.me) && !!U.g && !U.g.over;
  $('opps').querySelectorAll('.opp').forEach(d => {
    const s = +d.dataset.s, p = v.seats[s], st = rd.st[s] || {};
    const av = d.querySelector('.av'), key = p ? (p.bot ? 'b' + p.lv : 'a' + p.av) + ':' + s : 'x';
    if (av.dataset.k !== key) { av.dataset.k = key; av.innerHTML = p ? avSvg(p, s) : ''; }
    const nm = d.querySelector('.nm'), name = nameOf(v, s);
    if (nm.textContent !== name) nm.textContent = name;
    const nums = d.querySelectorAll('.st b');
    cardNum(nums[0], st.sent || 0); cardNum(nums[1], st.ko || 0);
    // out just now: the card flashes and lets go a few sparks
    const was = d.dataset.o, out = st.out ? '1' : '0';
    d.dataset.o = out;
    d.classList.toggle('out', !!st.out);
    if (was === '0' && out === '1') outFx(d, s);
    const won = rd.phase === 'over' && rd.win === s;
    d.classList.toggle('won', won);
    const pl = d.querySelector('.pl'), pt = st.out || won ? (T('placeN')[st.place] || '') : '';
    if (pl.textContent !== pt) pl.textContent = pt;
    d.classList.toggle('aim', S.aim === s && !st.out && mine);
    d.classList.toggle('watch', U.watch === s && (!U.g || U.g.over));
  });
}
function outFx(d, s) {
  retrig(d, 'hit');
  if (RM || document.hidden) return;
  const r = d.querySelector('.mw').getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  FX.ring(cx, cy, 4, Math.max(r.width, 40), pcOf(s), 4, 520);
  FX.burst(cx, cy, 12, { speed: 200, r: 5, paws: true });
}
function tapOpp(s) {
  const v = S.view; if (!v || !v.rd) return;
  const d = cardOf(s);
  if (aliveIn(v, v.me) && U.g && !U.g.over) {
    if (!aliveIn(v, s)) return;
    // the chip at the top and the card's gold edge say who it is
    S.aim = S.aim === s ? -1 : s;
    SND.play('aim');
  } else if (aliveIn(v, s) || (S.snaps && S.snaps[s])) { U.watch = s; U.ver++; SND.play('tap'); }
  else return;
  nudge(d, [{ transform: 'scale(1)' }, { transform: 'scale(.95)', offset: 0.4 }, { transform: 'scale(1)' }], 220);
  paintOpps(v); tbInfo();
}
// each frame: redraw the small wells whose picture changed
function drawMinis() {
  if (!S || !S.view) return;
  const keys = U.miniKey || (U.miniKey = {});
  $('opps').querySelectorAll('.opp').forEach(d => {
    const s = +d.dataset.s, sn = S.snaps && S.snaps[s];
    const k = (sn ? sn.b + (sn.p || '') + ':' + (sn.q || 0) : '-') + ':' + R.m + ':' + DPR;
    if (keys[s] === k && !U.minisDirty) return;
    keys[s] = k;
    drawMini(d.querySelector('canvas'), sn, R.m);
    // a stack near the top glows red; the strip at the side is the bubble rows waiting for that player
    const top = sn ? sn.b.search(/[^0]/) : -1;
    d.classList.toggle('hot', top >= 0 && top < 80);
    d.querySelector('.mq').style.height = (sn ? Math.min(20, sn.q || 0) * R.m : 0) + 'px';
  });
  U.minisDirty = false;
}
// ---------- rows on their way from one well to another: lights fly from the clear to the well they are for ----------
function cardOf(s) { const v = S.view; if (!v) return null; if (s === v.me) return $('wellbox'); return $('opps').querySelector(`.opp[data-s="${s}"]`); }
// is this player's well the big one right now (my own, or the one I watch once I'm out)?
const bigWell = (v, s) => (s === v.me ? !!U.g && !(U.g.over && U.watch >= 0) : U.watch === s && (!U.g || U.g.over));
function fromPt(v, s) {
  if (bigWell(v, s)) {
    const wr = wellRect();
    return { x: wr.left + wr.width / 2, y: s === v.me && now() - U.clearAt < 700 ? U.clearY : wr.top + wr.height * 0.5, w: wr.width * 0.28 };
  }
  const d = cardOf(s), m = d && d.querySelector('.mw'); if (!m) return null;
  const r = m.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height * 0.6, w: r.width * 0.25 };
}
function toPt(v, s) {
  if (bigWell(v, s)) {
    // the top of the bar of waiting rows beside the well
    const r = $('meter').getBoundingClientRect(), sn = S.snaps && S.snaps[s];
    const q = s === v.me ? U.g.pendingRows() : sn ? sn.q || 0 : 0;
    return { x: r.left + r.width / 2, y: Math.max(r.top + R.c, r.bottom - Math.min(20, q) * R.c), big: true };
  }
  const d = cardOf(s), m = d && d.querySelector('.mw'); if (!m) return null;
  const r = m.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height * 0.55, card: d };
}
function orb(a, b, n) {
  const v = S && S.view; if (!v || !v.rd || screenOn !== 'game' || !U.battle || document.hidden) return;
  const from = fromPt(v, a), to = toPt(v, b); if (!from || !to) return;
  const col = pcOf(a), k = clamp(Math.ceil(n / 2), 1, 4), r = clamp(R.c * 0.2 + n * 0.5, 5, 11);
  for (let i = 0; i < k; i++) {
    FX.comet(from.x + (i ? rnd(-1, 1) * from.w : 0), from.y + (i ? rnd(-0.6, 0.6) * from.w : 0), to.x, to.y, col, {
      // rows for me show in the bar as the first light lands (see the 'incoming' event)
      delay: i * 65, ms: to.big ? 420 - (i ? 40 : 0) : 0, r: i ? r * 0.72 : r,
      done: i || !to.card ? null : () => { if (to.card.isConnected) retrig(to.card, 'hit'); },
    });
  }
}
// top bar: round, room, who my rows go to
function battleInfo(box) {
  const v = S.view, room = S.room || {}; if (!v || !v.rd) { box.innerHTML = ''; return; }
  let h = `<span class="chip"><b>${esc(T('round', { n: v.rd.n }))}</b></span>`;
  const others = v.rd.pl.filter(s => s !== v.me && aliveIn(v, s));
  // a phone needs the room for the aiming and watching chips (the room code is in the menu too)
  if (!room.solo && room.code && !R.narrow) h += `<span class="chip">${esc(T('roomChip', { c: room.code }))}</span>`;
  if (aliveIn(v, v.me) && others.length > 1) h += `<button class="chip aim${S.aim >= 0 ? ' on' : ''}" id="aimChip"><svg viewBox="0 0 24 24"><use href="#i-target"/></svg><span>${esc(S.aim >= 0 && aliveIn(v, S.aim) ? nameOf(v, S.aim) : T('aimAuto'))}</span></button>`;
  else if ((!U.g || U.g.over) && U.watch >= 0) h += `<span class="chip"><svg viewBox="0 0 24 24"><use href="#i-eye"/></svg><span>${esc(T('watching', { n: nameOf(v, U.watch) }))}</span></span>`;
  if (box.innerHTML !== h) box.innerHTML = h;
  const ac = $('aimChip');
  if (ac) ac.onclick = () => { const L = others; const i = L.indexOf(S.aim); S.aim = i < 0 ? L[0] : i + 1 < L.length ? L[i + 1] : -1; SND.play('aim'); paintOpps(v); tbInfo(); };
}
function myStatOf() { const v = S.view; return v && v.rd && v.rd.st[v.me] ? v.rd.st[v.me] : null; }

// ---------- the result of a round ----------
function showBattleResults() {
  const v = S.view, rd = v.rd, room = S.room || {};
  if (!rd) return;
  const won = rd.win === v.me, first = U.resFor !== rd.id;
  U.resFor = rd.id;
  const ic = k => `<svg viewBox="0 0 24 24"><use href="#i-${k}"/></svg>`;
  const winsOf = s => (v.seats[s] && v.seats[s].wins) || 0;
  const t1 = rd.win < 0 ? T('draw') : won ? T('youWin') : T('roundOver');
  const t2 = (rd.win >= 0 && !won ? T('theyWin', { n: nameOf(v, rd.win) }) + ' · ' : '') + T('round', { n: rd.n });
  let h = `<div class="res-head"><div class="pupr">${A.shiba('rb')}</div><div class="t1">${esc(t1)}</div><div class="t2">${esc(t2)}</div></div>`;
  const order = rd.pl.slice().sort((a, b) => (rd.st[a].place || 9) - (rd.st[b].place || 9));
  for (const s of order) {
    const st = rd.st[s], p = v.seats[s] || { bot: true, lv: 2 };
    const w = winsOf(s), pl = st.place || 0;
    // the first three wear a medal; the winner's count of wins goes up by one in front of you
    h += `<div class="rrow${pl === 1 ? ' win' : pl === 2 ? ' p2' : pl === 3 ? ' p3' : ''}${s === v.me ? ' me' : ''}" style="--pc:${pcOf(s)}"><span class="rk">${pl === 1 ? ic('crown') : pl || '·'}</span><span class="av">${avSvg(p, s)}</span>` +
      `<div class="bd"><div class="nm">${esc(nameOf(v, s))}${s === v.me ? `<small>${esc(T('youTag'))}</small>` : ''}</div><div class="dt"><span>${ic('send')}${esc(T('sentN', { n: st.sent || 0 }))}</span><span>${ic('ko')}${esc(T(st.ko === 1 ? 'koN' : 'koNs', { n: st.ko || 0 }))}</span></div></div>` +
      `<div class="w"><b>${first && !RM && pl === 1 && w > 0 ? w - 1 : w}</b><small>${esc(T(w === 1 ? 'winLbl' : 'winsLbl'))}</small></div></div>`;
  }
  h += '<div class="resfoot vs" id="resFoot"></div>';
  const sh = sheet(h, { id: 'result', lock: true });
  A.mood(sh.querySelector('.pupr svg'), won ? 'proud' : playing(v) ? 'sad' : 'happy');
  if (first && !RM && rd.win >= 0) setTimeout(() => {
    const b = sh.querySelector('.rrow.win .w b');
    if (!b || !b.isConnected || sheetOn !== 'result' || !S || !S.view || !S.view.rd || S.view.rd.id !== rd.id) return;
    b.textContent = winsOf(rd.win);
    nudge(b, [{ transform: 'scale(1)' }, { transform: 'scale(1.6)', offset: 0.35 }, { transform: 'scale(1)' }], 460);
    if (won) SND.play('tap');
  }, 800);
  if (won && first) setTimeout(() => { if (sheetOn === 'result') confetti(sh.querySelector('.res-head'), 34); }, 380);
  const f = $('resFoot');
  const btn = (txt, cls, fn, icon) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.innerHTML = (icon ? `<svg class="ic" viewBox="0 0 24 24"><use href="#i-${icon}"/></svg>` : '') + esc(txt); b.onclick = fn; return b; };
  if (S.isHost) {
    f.appendChild(btn(T('nextRound'), 'gold', () => { closeSheet(); S.start(); }, 'again'));
    const r2 = document.createElement('div'); r2.className = 'row2';
    if (!room.solo) r2.appendChild(btn(T('toRoom'), 'glass', () => { closeSheet(); S.toRoom(); }, 'room'));
    r2.appendChild(btn(T('backLobby'), 'glass', async () => { if (room.solo) goLobby(); else confirmBox(T('confirmEnd'), async () => { await S.leave('end'); goLobby(); }, () => showBattleResults()); }));
    f.appendChild(r2);
  } else {
    if (!S.ended) { const w = document.createElement('div'); w.className = 'more'; w.innerHTML = `<div class="spin sm"></div>${esc(T('waitHost'))}`; f.appendChild(w); }
    f.appendChild(btn(T('leaveRoom'), 'glass', async () => { if (S && S.leave && !S.ended) await S.leave(); goLobby(); }));
  }
  f.appendChild(btn(T('peek'), 'glass', () => { closeSheet(); peekBtn(); }, 'eye'));
}
function peekBtn() {
  let b = $('peekBack');
  if (!b) { b = document.createElement('button'); b.id = 'peekBack'; b.className = 'btn gold sm peekbtn'; document.body.appendChild(b); }
  b.innerHTML = `<svg class="ic" viewBox="0 0 24 24"><use href="#i-trophy"/></svg>${esc(T('results'))}`; b.hidden = false;
  b.onclick = () => { b.hidden = true; if (S && S.view && S.view.rd && S.view.rd.phase === 'over') showBattleResults(); };
}
