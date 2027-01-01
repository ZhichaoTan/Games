/* The room: everybody's animal stands in front of the gate, with names over their heads. Here are the page and its sheets: animal, skill, clothes, map, how the race is run, the way in and back in.
   Whatever is changed goes to all at once (70-net.js), and open sheets follow what the others change. How the animals walk, play and sit on each other is in 73-play.js, talking in 71-talk.js. */
(function () {
  'use strict';
  const { clamp, sstep } = TT, T = TT.T, St = TT.Store, In = TT.In, UI = TT.UI, G = TT.G, N = TT.Net, h = TT.h, I = TT.icon, PI = Math.PI, WL = TT.WL, S0 = -6.6, pic = w => h('i.wpic.' + w, { style: { '--w': String(WL.indexOf(w)) } }), dice = () => h('i.wpic.any', { html: I.dice });
  I.board = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 9.500c1.200 2.300 2.300 3 4.500 3h10c2.200 0 3.300-.7 4.500-3"/><circle cx="7.500" cy="16.500" r="2.200" fill="currentColor"/><circle cx="16.500" cy="16.500" r="2.200" fill="currentColor"/></svg>';
  class Room extends TT.Lobby {
    constructor() { super(); this.isRoom = 1; this.on = {}; this.busy = {}; this.tags = {}; this.t = 0; try { this.told1 = localStorage.getItem('mh_tl_tip') ? 1 : 0; } catch (e) {} }
    async load() {
      const V = G.V, k = St.s.animal, [A] = await Promise.all([G.world('farm'), TT.Files.animal(k, St.coat(k))]), L = A.W.light.sun; this.T = TT.stage('farm', Math.atan2(L[0], L[2]) + .85 - PI); V.world(A, this.T, {}); V.cast([]); this.R = []; V.me = 0; V.c.first = true; V.off[0] = V.off[1] = 0; In.on = false; this.ui(); await this.stand(); this.fit(); this.frame(1 / 60); this.frame(1 / 60); if (TT.Snd) TT.Snd.music('lobby', { fade: 1 }); setTimeout(() => TT.starNext(), 900);
    }
    /* what somebody looks like. In front of the wardrobe one's own animal shows what is being tried on */
    looks(i) { const p = N.room.p[i], t = this.tryOn; if (i !== N.seat || !this.coat && !t) return p; const o = Object.assign({}, p); if (this.coat) o.coat = this.coat; if (t && t.kind === p.kind) { o.wear = t.wear; o.trail = t.trail; } return o; }
    pet() { if (this.cur) this.petMe(this.cur); }
    /* brings the animals on the stage in line with the list. New clothes are put on the same animal, another animal or coat comes in its place */
    async stand() {
      const r = N.room; if (!r) return; const jobs = []; for (const i in this.on) if (!r.p[i]) this.out(+i); this.layout();
      for (let i = 0; i < r.p.length; i++) {
        if (!r.p[i]) continue; const p = this.looks(i), key = p.kind + p.coat, wk = JSON.stringify(p.wear || {}), had = this.on[i]; if (had && had.key !== key && had.kind === p.kind && had.actor.star && TT.isGx(p.coat)) { this.tint(had, p.coat); had.key = key; } if (had && had.key === key) { if (had.wk !== wk) { had.wk = wk; TT.Files.wear(p.kind).catch(() => {}).then(() => { if (this.on[i] === had && had.wk === wk) TT.dressUp(had.actor, p.kind, p.wear); }); TT.dressUp(had.actor, p.kind, p.wear); if (i !== N.seat) this.glad(had); } had.actor.trail = p.trail; continue; }
        if (this.busy[i] === key) continue; this.busy[i] = key;
        jobs.push(Promise.all([TT.Files.animal(p.kind, p.coat), TT.Files.wear(p.kind).catch(() => {})]).then(([an]) => { if (this.gone || this.busy[i] !== key || !N.room || !N.room.p[i]) return; delete this.busy[i]; const was = this.on[i]; if (was) this.out(i, 1); this.come(i, an, this.looks(i), was, key, wk); }).catch(() => { delete this.busy[i]; }));
      }
      await Promise.all(jobs);
    }
    out(i, soon) { const q = this.on[i]; if (!q) return; this.quitPlay(q); G.V.part(q.actor); this.R.splice(this.R.indexOf(q), 1); delete this.on[i]; if (!soon && this.tags[i]) { this.tags[i].remove(); delete this.tags[i]; } }
    fit() { this.box = null; super.fit(); this.layout(); }
    /* ---- the page */
    ui() {
      const old = UI.$('#home'); if (old) old.remove(); const r = N.room; if (!r) return; this.lang = T.lang(); const bt = (k, ic, f) => h('button.tile.t_' + k, { tap: f }, h('span', ic ? { html: ic } : {}), h('b', T(k))), step = d => () => { if (N.can()) N.step(d, 1); };
      this.go = h('button.btn.go.rgo', { tap: () => this.start() }, h('b'), h('small')); this.bt = { an: bt('rmAnimal', '', () => this.animals()), sk: bt('rmSkill', I.star, () => this.skills()), wear: bt('rmWear', I.hat, () => this.closet()), look: bt('rmLook', I.board, () => this.moves()), act: bt('rmAct', I.paw, () => this.acts()), talk: TT.Talk.dot(bt('rmTalk', I.talk, () => { this.unact(); TT.Talk.open(); })) };
      const el = this.el = h('div#home.room', h('div.bar', h('button.ib', { 'aria-label': T('leave'), html: I.back, tap: () => { N.leave(); TT.toLobby(); } }), h('div.grow'), h('div.rcode', { 'aria-label': T('code') + ' ' + r.code }, h('small', T('code')), h('b', r.code.split('').map(c => h('i', c)))), h('div.grow'), h('button.ib', { 'aria-label': T('opts'), html: I.gear, tap: () => this.sheet({ cls: 'pau', title: T('opts'), body: TT.quickOpts() }) }), h('button.ib', { 'aria-label': T('invite'), html: I.link, tap: () => this.invite() })),
        h('div.stage', { on: { pointerdown: e => this.down(e), pointermove: e => this.look(e), pointerup: e => this.up(e), pointercancel: () => { this.dn = null; } } }, this.msg = h('div.rmsg', { hidden: true })), h('div.tiles.rbt', Object.values(this.bt)),
        h('div.card.rset', h('div.rtrk', this.pv = h('button.arr2', { 'aria-label': '<', html: I.back, tap: step(-1) }), h('button.rmap', { 'aria-label': T('pkMap'), tap: () => this.maps() }, this.tp = h('i.wpic'), this.tt = h('span.tt', h('b'), h('small'), h('small.rcl2'))), this.nx = h('button.arr2', { 'aria-label': '>', html: I.fwd, tap: step(1) })), h('button.btn.pale.rhow', { tap: () => this.how() }, h('i', { html: I.dice }), this.hw = h('b'), h('i.fw', { html: I.fwd }))), this.go);
      UI.$('#ui').prepend(el); this.tags = {}; this.pk = this.fk = this.sk = ''; this.fill(); requestAnimationFrame(() => { el.classList.add('on'); this.fit(); });
    }
    /* a sheet that follows the room as long as it is open. busy: what the others read next to one's name meanwhile */
    sheet(o) { this.unact(); TT.Talk.shut(); const draw = o.live, f = o.onshut; if (o.busy) N.do('busy', { x: o.busy }); o.onshut = () => { if (this.live === draw) this.live = null; if (o.busy && N.on) N.do('busy', { x: '' }); if (f) f(); }; this.live = draw || null; return UI.sheet(o); }
    start() { const r = N.room; if (!r) return; if (TT.Snd) TT.Snd.unlock(); if (r.st === 'soon') N.wait(); else if (N.here() < 2) this.invite(); else if (N.can()) { this.unact(); TT.Talk.shut(); N.go(); } }
    /* one line at the top of the stage: what is wrong with the line, otherwise for some seconds what somebody has just done */
    tell(t) { this.told = t; clearTimeout(this.tt1); this.tt1 = setTimeout(() => { this.told = ''; this.say0(); }, 5200); this.say0(); }
    say0() { if (this.gone || !N.room || !this.msg) return; const r = N.room, n = N.here(), t = N.note && N.bad ? T(N.note) : this.told || (r.st === 'race' ? N.going() ? '' : T('running') : n < 2 ? T('waiting') : !this.told1 ? T('rmTip') : ''); if (this.msg.textContent !== t) { this.msg.textContent = t; this.msg.hidden = !t; this.msg.classList.remove('pop'); void this.msg.offsetWidth; this.msg.classList.add('pop'); } }
    /* somebody has said something, or something has happened. Who won at rock paper scissors and how high the pile is can be seen on the animals, a line would only cover them */
    heard(l, fresh) { if (l.w) { if (l.w !== 'rps' && l.w !== 'tower') this.tell(TT.Talk.words(l)); } else if (fresh) this.speak(l.s, TT.Talk.words(l)); }
    /* the changing words of the page */
    fill() {
      const r = N.room; if (!r || !this.el) return; const flat = r.view === 'flat', t = TT.track(r.track), me = N.mine(), can = N.can(), [name, where] = N.what(), key = flat ? 'f:' + r.place : t.world, q = TT.Rec.room(N.key()), k = TT.TRACKS.filter(z => z.world === t.world && !z.sp).indexOf(t) + 1, set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
      if (key !== this.pk) { this.pk = key; const e = !flat ? pic(t.world) : r.place ? TT.flatThumb(r.place) : dice(); this.tp.replaceWith(e); this.tp = e; } set(this.tt.children[0], name); set(this.tt.children[1], where + (flat ? '' : ' · ' + (t.sp ? T(t.sp === 2 ? 'special2' : 'special') : T('race', k)))); set(this.tt.children[2], r.next === 'vote' ? T('rmVote') : N.key() ? T('recRoom') + ' ' + (q ? T.time(q.t) + ' ' + (q.u === N.room.p[N.seat].u ? T('you') : q.name) : '· ' + T('noBest')) : '');
      set(this.hw, [T(flat ? 'flatS2' : 'view3'), T('mode_' + r.rule), T('lv' + r.level), r.speed !== 1 ? T('sp' + r.speed) : '', ...Object.keys(r.sw).map(z => T('sw_' + z))].filter(Boolean).join('\u00a0· ')); this.pv.hidden = this.nx.hidden = !can;
      const fk = me.kind + me.coat; if (fk !== this.fk) { this.fk = fk; this.bt.an.children[0].replaceChildren(UI.face(me.kind, me.coat)); } const sk = me.skl || TT.ANIMALS[me.kind].skill; if (sk !== this.sk) { this.sk = sk; this.bt.sk.children[0].innerHTML = TT.skillIcon[sk]; } this.bt.look.hidden = !flat; this.go1(); this.say0();
    }
    /* the big button: invite, start, or the seconds until the start */
    go1() { const r = N.room, n = N.here(), b = this.go, soon = r.st === 'soon', left = soon ? clamp(Math.ceil((r.at - N.time()) / 1000), 1, 3) : 0, off1 = N.going(), L = soon ? [String(left), T('rmHold')] : off1 ? [T('rmOff'), ''] : r.st === 'race' ? [T('rmRun'), T('running')] : n < 2 ? [T('inviteB'), T('inviteD')] : N.can() ? [T('start'), T('people', n)] : [T('hostStarts'), T('people', n)], off = r.st === 'race' || !soon && n > 1 && !N.can(), k = L.join('|') + off; if (soon && left !== this.left) TT.snd('count', { v: .7 }); if (soon && !this.left && UI.stack.length && r.by !== N.seat) UI.note(T('rmSoon', r.p[r.by] ? r.p[r.by].name : '')); this.left = left; if (b.k === k) return; b.k = k; b.children[0].textContent = L[0]; b.children[1].textContent = L[1]; b.disabled = off; b.classList.toggle('soon', soon); b.classList.toggle('cnt', soon); }
    refresh() { if (this.gone || !N.room) return; if (this.lang !== T.lang()) this.ui(); this.stand(); this.fill(); if (this.live) this.live(); TT.starNext(); }
    /* ---- animals. Everything counts at once: tap, and one stands there as that animal */
    animals() {
      const nm = h('input.inp', { type: 'text', maxlength: '10', autocomplete: 'nickname', enterkeyhint: 'done', placeholder: T.nick(St.s.animal), value: N.name(), 'aria-label': T('name'), on: { input: () => { N.name(nm.value); clearTimeout(nm.to); nm.to = setTimeout(() => N.redress(), 500); }, keydown: e => { if (e.key === 'Enter' && !e.isComposing) nm.blur(); } } }), box = h('div.rpk'); let was = '';
      const draw = () => { const k = St.s.animal, A = TT.ANIMALS[k], sk = St.skill(k) || A.skill, key = [k, St.coat(k), sk, St.starN(), St.rosettes()].join(); if (key === was) return; was = key; nm.placeholder = T.nick(k); box.replaceChildren(h('div.rpt', UI.face(k, St.coat(k), 'xl2'), h('span', h('b', T.nick(k)), h('small', T('perk_' + A.perk)), h('small.rps1', h('i', { html: TT.skillIcon[sk] }), T('sk_' + sk)))), h('div.rag', TT.KINDLIST.map(q => { const may = St.has(q); return h('button' + (may ? '' : '.lk'), { 'aria-pressed': String(q === k), 'aria-label': T.nick(q), tap: () => { if (!may) { UI.note(St.how(q)); return; } N.take(q); draw(); if (TT.Snd) TT.Snd.voice(q, 'hello', { v: .7 }); } }, UI.face(q, St.coat(q)), h('small', T.nick(q)), may ? null : h('i', { html: I.lock })); }))); };
      draw(); this.sheet({ cls: 'rpv', title: T('pkAnimal'), body: [h('label.fld', h('small', T('name')), nm), box], live: draw, busy: 'dress', onshut: () => { clearTimeout(nm.to); N.redress(); } });
    }
    /* ---- skills: its own, and the shared ones that are open */
    skills() {
      const box = h('div.rpk'); let was = '';
      const draw = () => {
        const k = St.s.animal, A = TT.ANIMALS[k], at = St.skill(k) || A.skill, plain = !!N.room.sw.plain, key = [k, at, St.starN(), plain].join(); if (key === was) return; was = key; const one = q => { const may = N.maySk(k, q); return h('button' + (may ? '' : '.lk'), { 'aria-pressed': String(q === at), 'aria-label': T('sk_' + q), tap: () => { if (!may) { UI.note(T('sk_' + q) + ' · ' + T('skNeed', TT.SHARED[q])); return; } N.learn(q); draw(); } }, h('i', { html: TT.skillIcon[q] }), h('small', T('sk_' + q)), may ? null : h('u', h('i.st1', { html: I.star }), String(TT.SHARED[q]))); };
        box.replaceChildren(...[h('div.askl', h('i', { html: TT.skillIcon[at] }), h('span', h('small', T.nick(k) + ' · ' + T('skill')), h('b', T('sk_' + at)), h('small', T('skD_' + at)))), plain ? h('p.sm', T('pkNoSkill', T('sw_plain'))) : null, h('small.skh', T('skPick')), h('div.skg', [A.skill, ...Object.keys(TT.SHARED)].map(one))].filter(Boolean));
      };
      draw(); this.sheet({ cls: 'rpv', title: T('pkSkill'), body: box, live: draw, busy: 'dress' });
    }
    closet() { this.unact(); TT.Talk.shut(); N.do('busy', { x: 'dress' }); TT.closet(); }
    pick(kind, coat) { this.coat = coat; this.stand(); }
    /* the wardrobe is shut: what was only tried on comes off again */
    undress() { this.coat = ''; const q = this.on[N.seat]; if (q) q.wk = ''; if (N.on) { N.do('busy', { x: '' }); N.redress(); } }
    /* ---- how one moves on the flat lane, shown with one's own animal */
    moves() {
      const s = St.s, box = h('div.rmv'), FA = TT.FlatArt; let was = ''; const draw = () => {
        const k = St.s.animal, w = St.wear(k), key = k + St.coat(k) + JSON.stringify(w || {}) + s.flat.look; if (key === was) return; was = key; const B = TT.FLATLOOKS.map(q => { const c = h('canvas'); return Object.assign(h('button', { 'aria-pressed': String(q === s.flat.look), tap: () => { s.flat.look = q; St.save(); N.redress(); draw(); } }, c, h('b', T(TT.FLATLW[q]))), { k: q, c }); }); box.replaceChildren(...B);
        const paint = wear => { if (key !== was) return; for (const b of B) { const c = b.c, n = 176, X = c.getContext('2d'); c.width = c.height = n; X.translate(n / 2, n * { roll: .53, run: .57, board: .52, car: .52 }[b.k]); X.lineCap = X.lineJoin = 'round'; FA.body(X, b.k, k, St.coat(k), { roll: .34, run: .30, board: .33, car: .30 }[b.k] * n, FA.roll(FA.eye(), .02, .1), { wear, run: 1.2, t: 0, look: 0 }); } }; paint(null); if (Object.keys(w || {}).length) FA.dress(w).then(paint).catch(() => {});
      }; draw(); this.sheet({ cls: 'rpv', title: T('pkLook'), body: box, live: draw, busy: 'dress' });
    }
    /* ---- the map: all tracks or places with the record of this room. When everybody votes, a tap is one's wish */
    maps() {
      const body = h('div.cups.rmp'); let was = '', tab = Math.max(0, WL.indexOf(TT.track(N.room.track).world)), el = null;
      const draw = () => {
        const r = N.room, flat = r.view === 'flat', vote = r.next === 'vote', can = N.can(), wish = N.own.wish, key = JSON.stringify([flat, r.track, r.place, r.speed, r.rule, r.sw, vote, can, tab, wish, r.p.map(p => p && [p.wish, p.kind, p.coat]), Object.keys(N.recs).length]); if (key === was) return; was = key; const now = flat ? 'f:' + (r.place || '*') : r.track;
        const who = id => vote ? h('span.rwh', r.p.filter(p => p && p.wish === id).map(p => UI.face(p.kind, p.coat))) : null, take = id => () => { if (vote) { N.be({ wish: wish === id ? '' : id }); return; } if (!can) { UI.note(T('rmOnlyHost')); return; } N.set(flat ? { place: id === 'f:*' ? '' : id.slice(2) } : { track: id }); UI.shut(el); }, best = id => { const k = St.rk(flat ? St.fk(id === 'f:*' ? '' : id.slice(2)) : id, r.speed, r.rule, r.sw), q = k ? N.best(k)[0] : null; return q ? T('recRoom') + ' ' + T.time(q.t) + ' ' + q.name : T('recNone'); }, on = id => String(vote ? wish === id : now === id);
        const tile = p => h('button', { 'aria-pressed': on('f:' + (p || '*')), tap: take('f:' + (p || '*')) }, p ? TT.flatThumb(p) : dice(), h('b', p ? TT.flatPlace(p) : T('fAll')), who('f:' + (p || '*')));
        const L = TT.TRACKS.filter(t => t.world === WL[tab]).sort((a, b) => (a.sp || 0) - (b.sp || 0));
        body.replaceChildren(...[h('p.sm', vote ? T('pkWish') : can ? '' : T('rmOnlyHost')), flat ? h('div.wrow', ['', ...TT.FLATP].map(tile)) : [h('div.wtabs', WL.filter(TT.hasWorld).map(w => h('button', { 'aria-pressed': String(WL[tab] === w), 'aria-label': T(w), tap: () => { tab = WL.indexOf(w); draw(); } }, pic(w), h('b', T(w))))), h('div.cup', L.map((t, i) => h('div.trk', h('button.trun', { 'aria-pressed': on(t.id), tap: take(t.id) }, t.sp ? h('i.tn.sp' + (t.sp === 2 ? '.adv' : ''), { html: t.sp === 2 ? I.flag : I.star }) : h('i.tn', String(i + 1)), h('span.tt', h('b', T.of(t)), h('small', (t.sp ? T(t.sp === 2 ? 'special2' : 'special') + ' · ' : '') + best(t.id))), who(t.id)))))],
          !vote && can ? h('button.btn.pale.wide', { tap: () => { const A = flat ? TT.FLATP.map(p => 'f:' + p) : TT.TRACKS.filter(t => TT.hasWorld(t.world)).map(t => t.id), B = A.filter(q => q !== now); take(B[Math.floor(Math.random() * B.length)])(); } }, h('i', { html: I.dice }), h('b', T('nx_any'))) : null, TT.Rec.link(flat)].flat().filter(e => e && !(e.matches('p') && !e.textContent)));
      };
      draw(); el = this.sheet({ cls: 'cupsv.rmpv', title: T(N.room.view === 'flat' ? 'pkPlace' : 'pkMap'), body, live: draw, busy: 'set' });
    }
    /* ---- how the race is run, and what counts for the room and for oneself */
    how() {
      const body = h('div.modes'), art = { '': () => h('span.mi', { html: I.flag }), out: () => h('span.mi', { html: I.clock }), crown: () => UI.ico('crownhat'), snack: () => UI.ico('snack_pig'), team: () => UI.ico('flagred'), potato: () => UI.ico('potato') }; let tab = this.tab || '', was = '', el = null;
      const draw = () => {
        const r = N.room, flat = r.view === 'flat', can = N.can(), key = JSON.stringify([tab, r.view, r.level, r.speed, r.rule, r.sw, r.fill, r.next, r.open, can, N.host, N.own]); if (key === was) return; was = key; const seg = (list, at, k, off) => { const e = UI.seg(list, at, v => N.set({ [k]: v })); if (off) e.classList.add('no'); return e; }, five = [0, 1, 2, 3, 4], sw = (k, v) => { const q = Object.assign({}, N.room.sw); if (v) { q[k] = 1; if (k === 'plain') { delete q.party; delete q.power; } else if (k === 'party' || k === 'power') delete q.plain; } else delete q[k]; N.set({ sw: q }); };
        const race = () => [h('div.vsw', seg([['', T('view3')], ['flat', T('flatS2')]], r.view, 'view')), h('div.mgrid', N.rules().map(m => h('button.mode', { 'aria-pressed': String(r.rule === m), tap: () => N.set({ rule: m }) }, art[m](), h('b', T('mode_' + m)), h('small', T((flat && m === 'snack' ? 'fmD_' : 'modeD_') + m))))), h('div.lvl', h('small', T('setBots')), seg([0, 1, 2, 3, 4, 5].map(i => [i, String(i)]), r.fill, 'fill'), h('small', T('level')), seg([0, 1, 2, 3, 4, 5].map(i => [i, T('lv' + i)]), r.level, 'level'), h('small', T('speed')), seg(five.map(i => [i, T('sp' + i)]), r.speed, 'speed')), h('div.plc', h('small', T('mixer')), h('div.mixg', TT.SWITCHES.filter(k => !(flat && k === 'mirror')).map(k => UI.chip(T('sw_' + k), T('swD_' + k), r.sw[k], v => sw(k, v)))))];
        const room = () => [h('div.lvl', h('small', T('setNext')), seg(N.NEXT.map(v => [v, T('nx_' + v)]), r.next, 'next'), h('small', T('setOpen')), seg([[1, T('setOpen1')], [0, T('setOpen0')]], r.open, 'open', !N.host))];
        const mine = () => h('div.lvl.mine', h('h3', T('setMe')), h('small', T('setLate')), UI.seg([0, 1, 2, 3, 4, 5].map(i => [i, String(i)]), N.own.late, v => N.be({ late: v })), h('small', T('setTeam') + ' · ' + T('mode_team')), UI.seg([[-1, T('teamAny')], [0, T('teamRed')], [1, T('teamBlue')]], N.own.tm, v => N.be({ tm: v })));
        const y = el ? el.querySelector('.sbody').scrollTop : 0; body.replaceChildren(...[can ? null : h('p.rno', T('rmOnlyHost')), h('div.modes' + (can ? '' : '.no'), tab ? room() : race()), tab ? mine() : null].filter(Boolean)); if (el) el.querySelector('.sbody').scrollTop = y;
      };
      draw(); el = this.sheet({ cls: 'modev.rhv', title: UI.seg([['', T('setTab1')], ['me', T('setTab2')]], tab, v => { tab = this.tab = v; draw(); el.querySelector('.sbody').scrollTop = 0; }), body, live: draw, busy: 'set' });
    }
    /* the room number and the link are copied as words, as in the other games. Not through the share page of the phone: some apps make a file out of words that come from there */
    async invite() {
      const tx = T('inviteT', N.room.code, N.link2()); let ok = false; try { await navigator.clipboard.writeText(tx); ok = true; } catch (e) { const a = h('textarea', { readonly: true, style: 'position:fixed;top:-100px;font-size:16px' }); a.value = tx; document.body.append(a); a.select(); a.setSelectionRange(0, tx.length); try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); }
      if (ok) UI.note(T('copied2')); else UI.sheet({ title: T('invite'), body: [h('p', T('inviteH')), h('textarea.inp', { readonly: true, rows: '3', style: 'height:auto', on: { focus: e => e.target.select() } }, tx)] });
    }
    leave() { this.unact(); super.leave(); clearTimeout(this.tt1); this.tags = {}; TT.Talk.shut(); if (!N.on) TT.Talk.gone(); }
  }
  TT.Room = Room;
  /* how high the name sits over each head */
  TT.TALL = { pig: 1.12, shiba: 1.24, corgi: 1.12, cat: 1.14, bunny: 1.46, lamb: 1.20, redpanda: 1.12, capybara: 1.04, fox: 1.22, duckling: 1.14, hedgehog: .92, croc: 1.0, panda: 1.24, otter: 1.10, penguin: 1.26, deer: 1.42, tiger: 1.24, elephant: 1.24, koala: 1.14, kangaroo: 1.52, squirrel: 1.30, calf: 1.26, hamster: 1.02 };
  N.onsay = () => { if (G.scene && G.scene.isRoom) G.scene.fill(); };
  TT.toRoom = async () => { while (TT.starting) await TT.wait(60); if (!N.on || !N.room) return TT.toLobby(); TT.starting = 1; try { const old = G.scene; if (old) old.net = null; UI.stack.slice().forEach(e => UI.shut(e)); TT.Talk.shut(); await G.behind(async () => { if (old && !old.gone) old.leave(); G.scene = null; const L = new Room(); await L.load(); G.scene = L; }, T('loadT')); } finally { TT.starting = 0; } if (!N.on) TT.toLobby(); };
  /* ---- while a race with friends runs: the host can end it for all, a guest can stop alone. When the host is gone, the way back into the room is open */
  TT.roomPause = (sc, f) => { if (!N.on || !(sc.net || sc.back)) return null; const b = (t, g) => h('button.btn.pale', { tap: g }, h('b', T(t))); return [b(!sc.net ? 'toRoom' : N.host ? 'pmStop' : 'pmQuit', f.to(() => { if (!sc.net) TT.toRoom(); else if (N.host) N.stop(); else N.quit(); })), b('leave', f.to(() => { N.leave(); TT.toLobby(); }))]; };
  /* ---- after it: on to the next race, back into the room, talk, leave. Whoever may can go on once everybody is through; the seconds until the start run on the button, and a tap stops them */
  TT.roomEnd = (sc, out) => {
    if (!N.on || !(sc.net || sc.back)) return null; let dead = 0, was = '', left = 0; const room = () => { if (dead) return; out(); TT.toRoom(); }, pale = (t, f) => h('button.btn.pale', { tap: f }, h('b', T(t))), b = h('b'), sm = h('small'), back = pale('rmBack', room), row = h('div.two.thr', back, TT.Talk.dot(pale('rmTalk', () => TT.Talk.open())), pale('rmLeave', () => { out(); N.leave(); TT.toLobby(); }));
    const go = h('button.btn.go', { tap: () => { const r = N.room; if (!r) return room(); if (r.st === 'soon') N.wait(); else if (N.here() < 2) room(); else N.go(); } }, b, sm), draw = () => {
      const r = N.room; if (dead) return; if (!r || !N.on) { dead = 1; clearInterval(tick); go.disabled = true; return; } const soon = r.st === 'soon', n = soon ? clamp(Math.ceil((r.at - N.time()) / 1000), 1, 3) : 0, run = r.st === 'race', alone = !run && !soon && N.here() < 2, L = soon ? [String(n), T('rmHold')] : run ? [T('next'), T('waitRun')] : alone ? [T('toRoom'), T('waiting')] : N.can() ? [T('next'), r.next === 'vote' ? T('rmVote') : N.what().reverse().join(' · ')] : [T('hostStarts'), ''], off = run || !soon && !alone && !N.can(), key = L.join('|') + off;
      if (n && n !== left) TT.snd('count', { v: .7 }); left = n; if (key === was) return; was = key; b.textContent = L[0]; sm.textContent = L[1]; sm.hidden = !L[1]; go.disabled = off; go.classList.toggle('soon', soon); back.hidden = alone; back.disabled = run && !!N.host;
    }, tick = setInterval(draw, 200); N.onroom = draw; draw(); return { go, row, end: () => { dead = 1; clearInterval(tick); if (N.onroom === draw) N.onroom = null; } };
  };
  /* ---- the way in. WHY = what can go wrong that has words of its own */
  const WHY = ['notFound', 'full', 'old', 'noServer', 'noWay', 'hostGone', 'lost', 'twice', 'out'], enter = async f => { await TT.ready({ net: 1, mode: 'race' }); await f(); UI.stack.slice().forEach(e => UI.shut(e)); await TT.toRoom(); }, why = e => { console.log('room', e && e.message); return T(WHY.includes(e && e.message) ? e.message : 'loadErr2'); };
  /* the room one was in last, with one button that leads back in: over the lobby and on top of the page for rooms. It stays for some hours or until it is put away */
  TT.backCard = done => {
    const m = N.on ? null : N.last(); if (!m) return null; const go = h('button.btn.go', { tap: async () => { if (go.disabled) return; go.disabled = true; go.classList.add('wait'); try { await enter(() => N.back()); } catch (e) { UI.note(why(e), 4200); if (!N.last()) { el.remove(); if (done) done(); } } finally { go.disabled = false; go.classList.remove('wait'); } } }, h('b', T('rjGo'))), names = m.who.map(q => q[0]).join(T.zh() ? '、' : ', ');
    const el = h('div.card.rjc', h('span.rjf', m.who.length ? m.who.slice(0, 3).map(q => UI.face(q[1], q[2])) : h('i', { html: I.pals })), h('span.rjt', h('b', T('rjRoom', m.code)), h('small', names ? T('rjWith', names) : T('rjAlone'))), go, h('button.rjx', { 'aria-label': T('rjNo'), html: I.x, tap: () => { N.forget(); el.remove(); if (done) done(); } })); return el;
  };
  /* the page that asks: open a room or go into one */
  TT.roomSheet = code => {
    const nm = h('input.inp', { type: 'text', maxlength: '10', autocomplete: 'nickname', enterkeyhint: 'done', placeholder: T.nick(St.s.animal), value: N.name(), 'aria-label': T('name'), on: { input: () => N.name(nm.value) } }), cd = h('input.inp.cd', { type: 'text', maxlength: '4', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'ABCD', value: code || '', 'aria-label': T('code'), on: { input: () => { cd.value = cd.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); jb.disabled = cd.value.length < 4; }, keydown: e => { if (e.key === 'Enter' && cd.value.length === 4) into(); } } }), err = h('p.err'); let busy = 0;
    const run = async (b, f) => { if (busy) return; busy = 1; N.name(nm.value); err.textContent = ''; b.classList.add('wait'); el.querySelectorAll('.btn').forEach(x => { x.disabled = true; }); try { await enter(f); } catch (e) { err.textContent = why(e); } finally { busy = 0; b.classList.remove('wait'); el.querySelectorAll('.btn').forEach(x => { x.disabled = false; }); jb.disabled = cd.value.length < 4; } };
    const jb = h('button.btn' + (code ? '.go' : '.pale'), { disabled: (code || '').length < 4, tap: () => into() }, h('b', T('joinRoom'))), back = code ? null : TT.backCard(() => { if (or0) or0.remove(); el.classList.remove('bk'); ob.classList.replace('pale', 'go'); }), or0 = back ? h('div.or.o2', T('rjOr')) : null, ob = h('button.btn' + (code || back ? '.pale' : '.go'), { tap: () => run(ob, () => N.open()) }, h('b', T('openRoom'))), into = () => run(jb, () => N.enter(cd.value));
    const open = h('div.rbox', ob, h('p.sm', T('openD'))), join = h('div.rbox.jn', h('div.jrow', cd, jb)), el = UI.sheet({ cls: 'roomq' + (back ? '.bk' : ''), title: T('online'), body: [h('label.fld', h('small', T('name')), nm), err, code ? [join, h('div.or', T('or')), open] : [back, or0, open, h('div.or', T('or')), join]] }); return el;
  };
  TT.joinRoom = code => { if (N.on) return; TT.roomSheet(code); };
  addEventListener('hashchange', () => { const m = /#([A-Za-z0-9]{4})$/.exec(location.hash); if (m && !N.on && G.scene && !G.scene.race) TT.joinRoom(m[1].toUpperCase()); });
  addEventListener('pagehide', e => { if (N.on && !e.persisted) N.leave(); });
})();
