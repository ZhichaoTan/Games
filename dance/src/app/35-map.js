/* The campaign: seven chapters (shown in the order in which they open), six stages each, the card of the chosen stage with its rival, song, rules and goals. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App;
  App.starMap = () => { const o = {}; for (const k in St.s.stars) o[k] = St.starN(k); return o; };
  App.open = s => !!DN.cheat || (DN.stageOpen ? DN.stageOpen(s, App.starMap()) : true);
  App.nextStage = () => DN.STAGES.find(s => !(St.star(s.id)) && App.open(s)) || DN.STAGES.find(s => St.starN(s.id) < 3 && App.open(s)) || DN.STAGES[0];
  App.goalList = (s, bits, cls) => h('ul.goals' + (cls ? '.' + cls : ''), s.goals.map((g, i) => h('li' + (bits >> i & 1 ? '.ok' : ''), h('i', { html: UI.icon.star }), h('span', DN.goalText(s, g)))));
  App.playStage = async s => { await App.howto(s.mode); App.play({ song: s.song, mode: s.mode, lv: s.lv, stage: s, seed: s.id, bots: s.foe ? 1 : 0, scene: 'auto' }); };
  App.screens.map = { back: 'home', shot: 'lobby',
    enter(el, data) {
      const C = DN.CHAPTERS || [], ORD = C.map((c, i) => i).sort((a, b) => C[a].need - C[b].need || a - b), sum = St.starAll(); let cur = data.stage ? DN.STAGES.find(s => s.id === data.stage) || App.nextStage() : App.map && DN.STAGES.find(s => s.id === App.map) || App.nextStage(), ch = cur.ch, tm = 0;
      const chs = h('div.chs.scroll', { role: 'tablist' }), nodes = h('div.nodes', { role: 'group' }), card = h('div.stc.pan');
      const foeShow = () => { clearTimeout(tm); tm = setTimeout(() => { if (App.cur !== 'map' || App.playing) return; const f = App.cast({ stage: cur, seed: 1 })[1]; App.solo(f ? { id: f.id, look: f.look, mode: 'show', fresh: 1 } : { mode: 'show', fresh: 1 }); }, 260); };
      const drawCh = () => { chs.replaceChildren(...ORD.map(i => { const c = C[i], open = sum >= c.need || DN.cheat; let n = 0; for (const s of DN.STAGES) if (s.ch === i) n += St.starN(s.id); return h('button.chb', { role: 'tab', 'aria-selected': String(i === ch), tap: () => { ch = i; const L = DN.STAGES.filter(s => s.ch === i); cur = L.find(s => App.open(s) && !St.star(s.id)) || L[0]; drawCh(); drawN(); drawCard(); } }, h('b', DN.name(c.name)), open ? h('small', h('i', { html: UI.icon.star }), n + ' / 18', c.tag && !n && App.newMark('star')) : h('small', h('i', { html: UI.icon.lock }), String(c.need))); })); const a = chs.children[ORD.indexOf(ch)]; if (a) chs.scrollLeft = a.offsetLeft - (chs.clientWidth - a.offsetWidth) / 2; };
      const drawN = () => nodes.replaceChildren(...DN.STAGES.filter(s => s.ch === ch).map(s => { const op = App.open(s), n = St.starN(s.id); return h('button.nod' + (s.boss ? '.boss' : '') + (op ? '' : '.shut'), { 'aria-pressed': String(s === cur), 'aria-label': T('stageN', DN.stageNo(s)) + ' ' + DN.name(s.name), style: { '--c1': s.song.col[0], '--c2': s.song.col[1], '--i': s.n }, tap: () => { cur = s; App.map = s.id; drawN(); drawCard(); } }, h('span.nb', op ? h('span.n', String(s.n + 1)) : h('i', { html: UI.icon.lock })), UI.stars(n, 3)); }));
      const drawCard = () => { const s = cur, op = App.open(s), mods = Object.keys(s.mod || {}).filter(k => s.mod[k]); App.moveTo(s.song); foeShow();
        const why = () => { const c = C[s.ch]; return sum < c.need ? T('needS', c.need - sum) : T('prevS'); };
        const go = UI.btn(op ? 'play' : 'lock', op ? T('go') : why(), () => op && App.playStage(s), { cls: op ? 'hot big' : 'sm', off: !op, snd: 'go' }); go.dataset.first = 1;
        card.replaceChildren(...[h('div.sth', h('span.slv', { html: DN.Pics.sleeve(s.song, true) }), h('div', h('small', DN.stageNo(s) + (s.foe ? ' · ' + T('rival') + ' ' + DN.name(s.foe.name) : '')), h('h2', DN.name(s.name)), App.meta(DN.name(s.song.name), T('m_' + s.mode), T('l' + s.lv))), h('span.mp', { html: DN.Pics.mode(s.mode) })), mods.length ? h('p.mods', mods.map(k => h('span', h('b', T('mod_' + k)), T('modx_' + k)))) : null, App.goalList(s, St.star(s.id)), go].filter(Boolean)); requestAnimationFrame(() => App.fit()); };
      el.append(App.head(T('map'), h('span.chip.starsum', h('i', { html: UI.icon.star }), h('span.n', sum + ' / ' + DN.STAGES.length * 3))), chs, h('div.free'), nodes, card); drawCh(); drawN(); drawCard(); if (DN.Audio && DN.Audio.menu && App.un) try { DN.Audio.menu(true); } catch (e) {}
    } };
})();
