/* The map of stages: a picture of every place seen from above, with eight stages along the road. Also what is asked in a stage, and what it brought. */
(function () {
  'use strict';
  const T = TT.T, St = TT.Store, UI = TT.UI, G = TT.G, h = TT.h, I = TT.icon, wait = TT.wait;
  /* where the stages lie on the pictures, in percent (dev/map.js writes the pictures and these numbers) */
  const DEF = [[50, 93], [24, 83], [62, 72], [78, 60], [38, 50], [20, 38], [58, 27], [66, 12]], XY = TT.MAPXY || {};
  const star3 = v => h('span.st3', [0, 1, 2].map(i => h('i' + (v >> i & 1 ? '.on' : ''), { html: I.star })));
  /* the sign of a stage that is not a plain race */
  const sign = s => s.what === 'time' ? { html: I.clock } : s.what === 'flat' ? { html: I.lane } : s.what === 'chase' ? 'pumpkin' : { out: 'nap', crown: 'crownhat', snack: 'snack_croc', team: 'flagred', potato: 'potato' }[s.rule] || null;
  const signEl = (s, c) => { const q = sign(s); return q ? typeof q === 'string' ? UI.ico(q, c) : h('i.sg' + (c ? '.' + c : ''), q) : null; };
  const label = s => T(s.w) + ' · ' + T('mapS', s.n), kindName = s => s.rule && s.rule !== 'boss' && s.rule !== 'chase' ? T('mode_' + s.rule) : T('st_' + s.what);
  TT.stageLabel = label;
  /* ---- starting a stage */
  TT.playStage = id => { const s = TT.stageOf(id); if (s.what === 'flat') return TT.playFlat({ stage: s }); return TT.play(TT.stageRace(s, St.s.fails[id] || 0)); };
  /* what a stage brought: stars, snacks, and what they opened */
  TT.stageTally = (st, R, r) => {
    const s = St.s, was = St.star(st.id), got = TT.starsOf(st, R, r), now = was | got, add = St.starC(now) - St.starC(was), n0 = St.starN(), open = () => TT.MAPS.filter(m => St.placeOpen(m.w)).map(m => m.w), p0 = open();
    if (now) s.stars[st.id] = now; if (got & 1) { delete s.fails[st.id]; if (!(was & 1)) TT.Tasks.add('stage'); } else s.fails[st.id] = Math.min(9, (s.fails[st.id] || 0) + 1); if (add) TT.Tasks.add('star', add); const n1 = St.starN();
    return { s: st, got, was, now, add, pass: !!(got & 1), goals: st.goals.map(q => TT.goalAt(q, R, r, true)), pay: St.starC(got) * 10 + add * 30, skill: Object.keys(TT.SHARED).filter(k => TT.SHARED[k] > n0 && TT.SHARED[k] <= n1), place: open().filter(w => !p0.includes(w)) };
  };
  /* the goals as a list. g = how they went (after a run), v = stars that are there already */
  const goals = (s, v, g) => h('ol.gl', s.goals.map((q, i) => { const on = v >> i & 1, a = g && g[i]; return h('li' + (on ? '.on' : ''), { style: { '--i': String(i) } }, h('i', { html: I.star }), h('span', h('b', TT.goalText(q, s)), h('small', T(i ? 'stageStar' : 'stagePass'))), a ? h('u' + (a.ok === 1 ? '.ok' : '.no'), q.k === 'place' ? T('place' + a.v) : q.k === 'team' || q.k === 'boss' ? null : h('em', q.k === 'fast' ? a.v.toFixed(1) : String(a.v)), h('i', { html: a.ok === 1 ? I.check : I.x })) : null); }));
  /* the small row of animals: who runs */
  const who = () => { const s = St.s, F = h('div.faces', TT.KINDLIST.filter(k => St.has(k)).map(k => { const b = h('button', { 'aria-label': T.nick(k), 'aria-pressed': String(k === s.animal), tap: () => { s.animal = k; St.save(); F.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); say(); } }, UI.face(k, St.coat(k))); return b; })), t = h('p.whos'), say = () => { const k = s.animal, sk = St.skill(k) || TT.ANIMALS[k].skill; t.replaceChildren(h('b', T.nick(k)), h('i', { html: TT.skillIcon[sk] }), h('span', T('sk_' + sk))); }; say(); requestAnimationFrame(() => { const b = F.querySelector('[aria-pressed=true]'); if (b) F.scrollLeft = b.offsetLeft - (F.clientWidth - b.offsetWidth) / 2; }); return h('div.whob', F, t); };
  TT.stageSheet = s => {
    const v = St.star(s.id), sw = s.sw.map(k => T('sw_' + k)), B = s.what === 'boss' ? TT.BOSSES[s.w] : null;
    const el = UI.sheet({ cls: 'stv', title: label(s), body: [
      h('div.sth', { 'data-w': s.w }, B ? h('div.stp.big', UI.face(B.kind, B.coat, 'xxl'), UI.ico('bosscrown')) : h('div.stp', signEl(s, 'xl2') || h('i.sg.xl2', { html: I.flag })), h('div', h('h3', kindName(s)), h('p', s.rule ? T('modeD_' + (s.what === 'chase' ? 'chase' : s.rule)) : s.track && TT.track(s.track) ? T.of(TT.track(s.track)) : T('flatD')), sw.length || s.sp !== 1 ? h('p.mx', [s.sp !== 1 && s.what !== 'flat' ? T('sp' + s.sp) : null, ...sw].filter(x => x).join(' · ')) : null)),
      goals(s, v), (St.s.fails[s.id] || 0) >= 2 ? h('p.ease', T('stageEasy')) : null, who(), h('button.btn.go.stick', { tap: () => { UI.shut(el); TT.playStage(s.id); } }, h('b', T('stageGo')))] }); return el;
  };
  /* ---- the map itself */
  TT.mapPage = at => {
    if (UI.$('#map')) return; const cur = at ? TT.stageOf(at) : St.nextStage(), P = TT.MAPS.filter(m => TT.hasWorld(m.w)), list = h('div.mlist'), pics = [], close = () => { if (el.gone) return; el.gone = 1; el.classList.remove('on'); removeEventListener('keydown', key, true); setTimeout(() => el.remove(), 280); if (TT.Snd && !TT.starting && G.scene && !G.scene.race && !G.scene.flat) TT.Snd.music('lobby', { fade: .6 }); }, key = e => { if (e.key === 'Escape' && !UI.stack.length) { e.stopImmediatePropagation(); close(); } };
    const el = h('div#map', { role: 'dialog', 'aria-label': T('map') }, h('div.mbar', h('button.ib', { 'aria-label': T('close'), html: I.back, tap: close }), h('h2', T('map')), h('span.pill', h('i.st1', { html: I.star }), h('b', String(St.starN())), h('small', '/' + P.length * 24))), list); let me = null;
    for (const m of P.slice().reverse()) {
      const open = St.placeOpen(m.w), n = St.starN(m.w), xy = XY[m.w] || DEF, pic = h('div.mpic'); pic.w = m.w; pics.push(pic);
      const nodes = m.list.map((s, i) => { const v = St.star(s.id), ok = St.stageOpen(s.id), here = open && s === cur, B = s.what === 'boss' ? TT.BOSSES[s.w] : null, b = h('button.mn' + (v & 1 ? '.done' : '') + (v === 7 ? '.full' : '') + (ok ? '' : '.lk') + (B ? '.boss' : '') + (here ? '.here' : ''), { 'aria-label': label(s) + ' ' + St.starC(v) + '/3', style: { left: xy[i][0] + '%', top: xy[i][1] + '%', '--i': String(i) }, tap: () => { if (!ok) { TT.snd('tick'); UI.note(open ? T('stageLock') : T('mapNeed', m.need)); return; } TT.snd('mapstep'); TT.playStage(s.id); } }, h('span.mb', B ? [UI.face(B.kind, B.coat), UI.ico('bosscrown')] : h('b', String(s.n))), B ? null : signEl(s, 'mk'), ok ? star3(v) : h('span.mlock', { html: I.lock }), here ? h('span.mme', UI.face(St.s.animal, St.coat(St.s.animal))) : null); if (here) me = b; return b; });
      list.append(h('section.mp' + (xy[0][0] > 50 ? '.lf' : '') + (open ? '' : '.shut'), { 'data-w': m.w }, pic, h('div.mt', h('b', T(m.w)), h('span', h('i.st1', { html: I.star }), n + '/24')), ...nodes, open ? null : h('div.mveil', h('div', h('i', { html: I.lock }), h('b', T('mapNeed', m.need)), h('small', T('mapMore', m.need - St.starN()))))));
    }
    UI.$('#ui').append(el); addEventListener('keydown', key, true); el.shut = close; TT.snd('mapopen'); /* the pictures come when their part of the map is near */ const see = p => { if (!p.on) { p.on = 1; p.style.setProperty('background-image', 'url(' + TT.Files.url('map_' + p.w + '.webp') + ')'); } }; if (window.IntersectionObserver) { const io = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { see(e.target); io.unobserve(e.target); } }, { root: list, rootMargin: '60% 0px' }); pics.forEach(p => io.observe(p)); } else pics.forEach(see); if (TT.Snd) TT.Snd.music('map', { fade: .6 }); const look = () => { if (me) { const s = me.parentNode; list.scrollTop = s.offsetTop + me.offsetTop - list.clientHeight * .56; } else list.scrollTop = list.scrollHeight; }; look(); requestAnimationFrame(() => { look(); el.classList.add('on'); }); return el;
  };
  /* ---- after a stage */
  TT.showStage = (sc, o) => {
    let dead = 0; const q = o.stage, s = q.s, me = sc.me, L = TT.MAPS.find(m => m.w === s.w), nx = L.list[s.n] || null, next = q.pass || St.star(s.id) & 1 ? nx && St.stageOpen(nx.id) ? nx : !nx ? St.nextStage() : null : null, full = q.got === 7 || q.now === 7 && q.add > 0, out = () => { dead = 1; }, all = q.pass && !(q.was & 1) && L.list.every(x => St.star(x.id) & 1);
    const stars = h('div.sbig', [0, 1, 2].map(i => h('i' + (q.was >> i & 1 ? '.was' : ''), { html: I.star }))), sn = h('b', '0'), extra = h('div.xtra');
    const go = q.pass && next ? h('button.btn.go', { tap: () => { out(); TT.playStage(next.id); } }, h('b', T('stageNext')), h('small', label(next))) : null, again = h('button.btn' + (go ? '.pale' : '.go'), { tap: () => { out(); TT.playStage(s.id); } }, h('b', T('again'))), map = h('button.btn.pale', { tap: () => { out(); TT.toLobby(() => TT.mapPage(q.pass && next ? next.id : s.id)); } }, h('b', T('stageMap')));
    const el = h('div#res.stgr' + (q.pass ? '.good' : ''), h('div.card.rcard', h('i.pin'), h('i.pin'), h('i.pin'), h('i.pin'), h('div.rst', h('h2', T(!q.pass ? 'stageLose' : full ? 'stageFull' : 'stageWin')), h('p', label(s) + ' · ' + kindName(s)), stars), goals(s, q.now, q.goals), h('div.rbot', h('div.gain', UI.ico('snack_' + me.kind), h('span', '+'), sn), o.coins ? h('span.cn', UI.ico('pawcoin'), '+' + o.coins) : null, o.place && s.what !== 'boss' ? h('small.bon', T('place' + o.place)) : null), extra), h('div.rbtn', go, h('div.two', again, map)), TT.photoBtn ? TT.photoBtn(sc) : null);
    UI.$('#ui').append(el); requestAnimationFrame(() => el.classList.add('on'));
    (async () => {
      const line = (ic, t, n, s) => { TT.snd(s || 'task'); const e = h('div.xl' + (s ? '.' + s : ''), ic, h('b', t), n ? h('u', '+' + n) : null); extra.append(e); requestAnimationFrame(() => e.classList.add('on')); }; await wait(420); if (dead) return; TT.snd(q.pass ? 'stagewin' : 'stagelose', { v: .8 }); let p = 0;
      for (let i = 0; i < 3; i++) if (q.got >> i & 1) { await wait(330); if (dead) return; stars.children[i].classList.add('on'); TT.snd('star', { p: p++ }); TT.buzz([16, 24, 30]); } await wait(260); if (dead) return;
      const to = o.snacks + o.bonus, t0 = performance.now(), f = () => { if (dead) return; const k = Math.min(1, (performance.now() - t0) / 800); sn.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; f();
      if (all) { await wait(500); if (dead) return; line(h('i', { html: I.flag }), T('stageAll')); } for (const t of o.tasks || []) { await wait(420); if (dead) return; line(h('i', { html: I.check }), T('tk_' + t.k, t.to), t.r); } await TT.badgeNews(o, line, () => dead); if (dead) return; if (o.bond) { await wait(600); if (dead) return; await TT.bondUp(me.kind, o.bond); if (dead) return; }
      for (const w of q.place) { await wait(700); if (dead) return; await TT.placeNew(w); if (dead) return; } for (const k of q.skill) { await wait(700); if (dead) return; await TT.skillNew(k); if (dead) return; } for (const k of o.friends || []) { await wait(700); if (dead) return; await TT.friendNew(k); }
    })();
    return { el, card: el.querySelector('.rcard'), update() {}, remove() { dead = 1; el.classList.remove('on'); setTimeout(() => el.remove(), 260); } };
  };
  /* a new shared skill, a new place */
  TT.skillNew = k => new Promise(ok => { TT.snd('unlock'); const a = St.s.animal, el = UI.sheet({ cls: 'newf', shut: false, title: T('skShare'), body: [h('div.nsk2', { html: TT.skillIcon[k] }), h('h3', T('sk_' + k)), h('p', T('skD_' + k)), h('p.sm', T('skShareD')), h('div.two', h('button.btn.go', { tap: () => { St.s.skl[a] = k; St.save(); UI.shut(el); ok(); } }, h('b', T('takeIt'))), h('button.btn.pale', { tap: () => { UI.shut(el); ok(); } }, h('b', T('later'))))] }); });
  TT.placeNew = w => new Promise(ok => { TT.snd('unlock'); const el = UI.sheet({ cls: 'newf', shut: false, title: T('mapNew'), body: [h('div.nplace', { style: { 'background-image': 'url(' + TT.Files.url('map_' + w + '.webp') + ')' } }), h('h3', T(w)), h('button.btn.go', { tap: () => { UI.shut(el); ok(); } }, h('b', T('ok')))] }); });
})();
