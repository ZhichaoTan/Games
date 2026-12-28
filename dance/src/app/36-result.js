/* After a song: grade, score, what was hit, the others, coins and stars. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App, J = ['perfect', 'great', 'good', 'bad', 'miss'];
  App.screens.result = { shot: 'result', back: () => App.go(App.data.cfg && App.data.cfg.stage ? 'map' : 'songs', { back: 1, vs: App.vs }), leave() { for (const t of this.tm || []) clearTimeout(t); this.tm = []; App.castKind = ''; },
    enter(el, { res, cfg }) {
      this.tm = []; const at = (ms, f) => this.tm.push(setTimeout(() => { if (el.isConnected) f(); }, DN.calm() ? 0 : ms)), st = cfg.stage, multi = (res.players || []).length > 1, song = cfg.song;
      /* what it brings */
      const bits = st ? DN.stageCheck(st, res).reduce((a, b, i) => a | (b ? 1 << i : 0), 0) : 0, had = st ? St.star(st.id) : 0, fresh = bits & ~had; let nf = 0; for (let v = fresh; v; v &= v - 1) nf++; if (st) { St.s.stars[st.id] = had | bits; if (!St.s.stars[st.id]) delete St.s.stars[st.id]; }
      const rec = st ? { score: false } : St.record(song.id, cfg.mode, cfg.lv, res), list = DN.coinList ? DN.coinList(res, { win: res.win, stars: nf, first: st && !had && bits ? 1 : 0, online: cfg.online ? (res.players || []).length - 1 : 0 }) : [], gain = list.reduce((a, x) => a + x.n, 0); St.coins(gain);
      const ok = st ? !!bits : multi ? res.win : res.acc > .55, good = st ? (bits & 1) : ok; (App.castL || []).forEach((c, i) => { const p = (res.players || []).find(q => q.i === i); if (c.performer && c.performer.mode) c.performer.mode(c.me ? (good ? 'win' : 'lose') : multi && p && p.rank === 1 ? 'win' : 'lose'); });
      if (App.show && App.show.shot && res.players) try { App.show.shot('result', { rank: res.players.map(p => p.i) }); } catch (e) {}
      const head = st ? T(bits ? 'r_pass' : 'r_failst') : multi ? (res.rank === 1 ? T('r_win') : T('r_pl', res.rank)) : T('r_solo');
      const score = h('span.n.scn' + (res.score >= 1e6 ? '.long' : ''), '0'), counts = h('div.cnts', J.map((j, i) => h('div.cn.j-' + j, { style: { '--i': i } }, h('b', T('j_' + j)), h('span.n', String(res.counts[j] || 0)))));
      const stamp = h('div.stamp.gr-' + res.grade, { role: 'img', 'aria-label': res.grade }, h('span.sg', h('i', { 'aria-hidden': 'true' }, res.grade), h('b', res.grade)));
      const mid = h('div.rmid.scroll' + (st ? '.duo' : ''), h('div.pan.rsc', h('div.sc1', h('small', T('r_score')), score, rec.score ? h('em.new', T('r_new')) : null), h('div.sc2', h('span', h('small', T('r_acc')), h('span.n', (res.acc * 100).toFixed(1) + '%')), h('span', h('small', T('r_combo')), h('span.n', String(res.best)))), counts),
        st ? h('div.pan.rgo', App.goalList(st, had | bits)) : null,
        multi ? h('ol.rank' + (res.players.length > 3 ? '.many' : ''), res.players.map((p, i) => h('li' + (p.me ? '.me' : ''), { style: { '--i': i } }, h('span.n.pos', String(p.rank)), h('b', p.me ? p.name || T('you') : p.name), p.grade ? App.grade(p.grade) : null, h('span.n', DN.fmt(p.score))))) : null,
        gain ? h('div.gain', UI.coin('+' + gain), h('span', list.map(x => h('i', x.name + ' ' + x.n)))) : null);
      const nx = st && DN.STAGES[st.i + 1], canN = nx && bits && App.open(nx);
      const B = [st ? UI.btn('tour', T('tomap'), () => App.go('map', { back: 1, stage: st.id }), { snd: 'back' }) : UI.btn('list', T('tosongs'), () => App.go('songs', { back: 1, vs: App.vs }), { snd: 'back' }), UI.btn('again', T('again'), () => App.play(Object.assign({}, cfg)), { cls: canN || !st && ok ? '' : 'hot', snd: 'go' })];
      if (canN) B.push(UI.btn('next', T('nextst'), () => { App.map = nx.id; App.go('map', { stage: nx.id }); }, { cls: 'hot', snd: 'go' })); else if (!st) { const L = DN.SONGS, q = L[(L.findIndex(x => x.id === song.id) + 1) % L.length]; B.push(UI.btn('next', T('next1'), () => App.go('songs', { song: q.id, vs: App.vs }), { cls: ok ? 'hot' : '', snd: 'go' })); } else B.push(UI.btn('x', T('home'), () => App.go('home', { back: 1 }), { snd: 'back' }));
      B[1].dataset.first = 1; el.append(h('div.rtop', h('div', h('h1', head), App.meta(DN.name(song.name), T('m_' + cfg.mode), T('l' + cfg.lv)), res.all || res.full ? h('em.fl', T(res.all ? 'r_all' : 'r_full')) : null), stamp), h('div.free'), h('div.rbox', mid, h('div.rbtn', B)));
      const more = () => mid.classList.toggle('more', mid.scrollHeight - mid.scrollTop > mid.clientHeight + 6); mid.addEventListener('scroll', more, { passive: true }); requestAnimationFrame(more); at(600, more);
      at(350, () => { stamp.classList.add('on'); DN.snd('star'); DN.buzz([20, 30, 40]); if (App.show && App.show.fx && good) try { App.show.fx('win', (App.castL || []).findIndex(c => c.me), {}); } catch (e) {} }); at(550, () => { UI.run(score, Math.round(res.score), 1100, DN.fmt); DN.snd(good ? 'win' : 'lose'); }); if (good) at(900, () => DN.snd('cheer', { vol: .7 }));
      if (st) st.goals.forEach((g, i) => { const li = mid.querySelectorAll('.goals li')[i]; if (fresh >> i & 1) { li.classList.add('wait'); at(1300 + i * 280, () => { li.classList.remove('wait'); li.classList.add('got'); DN.snd('star', { rate: 1 + i * .12 }); }); } }); if (gain) at(1900, () => DN.snd('coin')); if (rec.score && !st) at(1500, () => { const e = mid.querySelector('.new'); if (e) e.classList.add('on'); });
      if (DN.Audio && DN.Audio.menu) at(3200, () => { try { DN.Audio.menu(true); } catch (e) {} });
    } };
})();
