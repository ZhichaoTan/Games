/* After a song in a room: the common list, the best on the stand, and one button back to the room. */
(function () {
  'use strict';
  const K = DN.NetCheck, N = DN.Net, R = DN.Rooms, UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App, safe = f => { try { return f(); } catch (e) { console.error(e); } }, POS = ['#ffe14a', '#dfe6ff', '#ffad6b'];
  App.screens.roomend = { shot: 'result', back: () => App.go(N.on ? 'room' : 'home', { back: 1 }), leave() { for (const f of this.offs || []) f(); this.offs = []; clearTimeout(this.tm); App.castKind = ''; },
    enter(el, data) {
      const r = data.run || null, go = r ? r.go : data.end.go, me = r ? r.me : data.end.me, song = K.song(go.song), res = r && r.res; let list = null, paid = 0; this.offs = [];
      /* the room's word if there is one; else what this phone knows by itself */
      const mine = () => { const f = r && r.f, P = (res && res.players) || []; return go.list.map((q, i) => { const p = P.find(x => x.i === i), o = f && f.res[i]; return i === me && res ? res : o || (q.bot && p ? p : { score: f && f.sc[i] ? f.sc[i].s : p ? p.score : 0, wait: N.on && N.race === f }); }); };
      const head = h('h1', T('rm_end')), box = h('ol.rank.rfin'), gain = h('div.gain'), free = h('div.free'), say = UI.ib('x', T('rm_say'), R.talk, { cls: 'rsay' }); say.innerHTML = R.icon.chat;
      const btn = () => { const b = UI.btn(N.on ? 'pals' : 'back', T(N.on ? 'rm_toroom' : 'rm_home'), () => App.back(), { cls: 'hot', snd: 'back' }); b.dataset.first = 1; foot.replaceChildren(N.on ? say : '', b); }, foot = h('div.rbtn');
      const nm = i => { const q = go.list[i]; return q.bot ? DN.name(App.dancer(q.id).name) : R.nm(q); };
      const draw = first => {
        const e = R.end && R.end.go.n === go.n ? R.end : data.end || null, off = !N.on || !N.race || N.race.go.n !== go.n, L = list = e && e.list || mine(), { o, rank } = K.order(L), sure = !!(e && e.list) || off, room = N.room;
        box.replaceChildren(...o.map((i, k) => { const q = go.list[i], x = L[i], p = room && !q.bot && room.p[q.seat], w = e && e.win.includes(i); return h('li' + (i === me ? '.me' : '') + (x.gone || x.quit ? '.gone' : ''), { style: { '--i': first ? k : 0 }, 'data-seat': q.seat }, h('span.n.pos', { style: { color: POS[rank[i] - 1] } }, x.wait && !sure ? '·' : String(rank[i])), R.face(q.id, R.look(q.id, q.look, q.bot && q.bot.t)), h('span.rwho', h('b', nm(i)), x.gone || x.quit ? h('small', T(x.quit ? 'rm_quit' : 'rm_gone')) : x.wait && !sure ? h('small', T('rm_wait2')) : x.all ? h('small.hi', T('r_all')) : x.full ? h('small.hi', T('r_full')) : null), p && p.wins ? h('em' + (w && sure ? '.up' : ''), { 'aria-label': T('rm_wins', p.wins) }, h('i', { html: UI.icon.cup }), h('span.n', String(p.wins))) : null, x.wait && !sure ? h('i.rspin') : x.grade ? App.grade(x.grade) : null, h('span.n.sc', DN.fmt(x.score))); }));
        if (!sure) return; const win = e && e.list ? e.win : o.filter(i => rank[i] === 1 && L[i].score > 0), won = me >= 0 && win.includes(me); head.textContent = me < 0 ? win.length ? T('rm_endV', nm(win[0])) : T('rm_end') : won ? T(win.length > 1 ? 'rm_endT' : 'rm_endW') : T('rm_endN', rank[me]);
        if (paid) return; paid = 1; const A = DN.Audio, C = App.castL || [], v = App.show; if (v && C.length === go.list.length) { safe(() => v.shot('result', { rank: o })); C.forEach((c, i) => { if (c && c.performer && c.performer.mode) safe(() => c.performer.mode(rank[i] === 1 ? 'win' : 'lose')); }); App.fit(); if (v.fx && L[o[0]].score) this.tm = setTimeout(() => safe(() => v.fx('win', o[0], {})), 500); }
        DN.snd(won ? 'win' : 'cheer', { vol: won ? 1 : .6 }); if (res) { const g = safe(() => DN.coinList ? DN.coinList(res, { win: won, online: r.humans - 1 }) : []) || [], n = g.reduce((a, x) => a + x.n, 0); if (n) { St.coins(n); gain.replaceChildren(UI.coin('+' + n), h('span', g.map(x => h('i', x.name + ' ' + x.n)))); } }
      };
      el.append(h('div.rtop', head, h('p', DN.name(song.name), h('i.dot'), T('m_' + go.mode), h('i.dot'), T('l' + (res && res.lv !== undefined ? res.lv : go.lv)))), free, h('div.rbox', h('div.rmid.scroll', box, gain), foot)); btn(); draw(true);
      this.offs = [DN.on('room:end', () => { btn(); draw(); }), DN.on('net:room', () => draw()), DN.on('net:result', () => draw()), DN.on('net:chat', c => { const li = box.querySelector(`[data-seat="${c.seat | 0}"]`); if (!li) return; const old = li.querySelector('.rbub'); if (old) old.remove(); const b = R.bubble(c); li.append(b); DN.snd('pick', { vol: .6 }); setTimeout(() => b.remove(), 3400); })];
    } };
})();
