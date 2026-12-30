/* Records: everybody's own best time on every map, and in a room the best one of all who have been in it.
   How they are kept: one's own in 02-store.js (S.best, S.pb), those of the room in 70-net.js (N.recs). Here is what the pages show of them, the same for the 3D tracks and the flat lane. */
(function () {
  'use strict';
  const T = TT.T, St = TT.Store, UI = TT.UI, h = TT.h, I = TT.icon, WL = TT.WL, R = TT.Rec = {}, net = () => TT.Net && TT.Net.on && TT.Net.room ? TT.Net : null;
  /* a difference in seconds: − is faster */
  const diff = v => (v < -.004 ? '−' : v > .004 ? '+' : '±') + Math.abs(v).toFixed(2);
  /* the number under which this phone is known in the room */
  const myself = () => { const N = net(), p = N && N.room.p[N.seat]; return p ? p.u : -1; }, who = q => q.u === myself() ? T('you') : q.name;
  /* where the record of a race belongs, '' when no time is kept: stages, the lane of the day, races for something else than time */
  R.key = sc => sc.stage || sc.day || (sc.flat ? !sc.crowd : sc.mode !== 'race' && sc.mode !== 'time') ? '' : sc.flat ? St.rk(St.fk(sc.place), sc.speed, sc.way, sc.sw) : St.rk(sc.id, sc.speed, sc.rule, sc.sw);
  R.room = k => { const N = k && net(); return N ? N.best(k)[0] || null : null; };
  /* ---- one race: what there was to beat, and how the run compares with one's own record at a quarter, half and three quarters of the way */
  R.start = sc => { const k = R.key(sc), b = k && St.s.pb[k] || [], N = net(); return { key: k, at: [], ref: b.length === 4 ? b.slice(1) : null, mine: k ? St.s.best[k] || 0 : 0, room: R.room(k), all: N && k ? Object.fromEntries(N.best(k).map(q => [q.u, q.t])) : {} }; };
  R.pass = (c, s, t, len) => { const n = c.at.length; if (!c.key || n > 2 || s < len * (n + 1) / 4) return undefined; c.at.push(t); return c.ref ? t - c.ref[n] : undefined; };
  /* the small sign below the clock: first the record itself, later how far ahead or behind one is */
  R.sign = box => { const e = h('div.hrec'); let to = 0; box.append(e); const put = (kids, c, ms) => { clearTimeout(to); e.className = 'hrec' + (c ? ' ' + c : ''); e.replaceChildren(...kids); requestAnimationFrame(() => e.classList.add('on')); to = setTimeout(() => e.classList.remove('on'), ms); };
    return { el: e, begin(c) { const q = c.room, t = q ? q.t : c.mine; if (t) put([h('i', { html: I.clock }), h('small', T(q ? 'recRoom' : 'recMine')), h('b', T.time(t)), q ? h('small', who(q)) : ''], '', 6500); }, split(d) { const s = Math.abs(d); put([h('b', s < .005 ? T('recSame') : T(d < 0 ? 'recUp' : 'recDown', s.toFixed(2)))], d < 0 ? 'fast' : 'slow', 2300); TT.snd(d < 0 ? 'near' : 'tick', { v: .5 }); }, off() { clearTimeout(to); e.classList.remove('on'); } }; };
  /* over the line. t = my time, others = the friends who are through: [{ seat, name, finish }]. Keeps the time, tells the room, and says what it is worth */
  R.done = (c, t, kind, others) => {
    if (!c.key || !t) return null; const N = net(), o = St.beat(c.key, t, kind, c.at); let room = c.room ? { t: c.room.t, name: who(c.room) } : null; if (N) { for (const q of [{ finish: t, name: T('you'), me: 1 }, ...(others || []).filter(q => q.seat >= 0 && q.finish)]) if (!room || q.finish < room.t) room = { t: q.finish, name: q.name, me: q.me, fresh: c.room ? 1 : 0 }; N.told([c.key]); } return Object.assign(o, { room: N ? room : null });
  };
  /* has this friend just beaten the own record? */
  R.better = (c, r) => { const N = net(), p = N && r.seat >= 0 && N.room.p[r.seat], old = p && c ? c.all[p.u] : 0; return !!(old && r.finish && r.finish < old); };
  /* the times on the page of results: this run, one's own record, the record of the room */
  R.board = o => {
    const r = o.rec, col = (k, v, d, c, q) => h('div' + (c ? '.' + c : ''), h('small', T(k)), h('b', v), h('i' + (q ? '.' + q : ''), d || '\u00a0')), by = v => v < -.004 ? 'up' : v > .004 ? 'dn' : ''; return h('div.recb', col('time', T.time(r.t), r.first ? T('recFirst') : r.ok ? T('newbest') : '', r.ok && !r.first ? 'new' : ''), r.first ? null : col('recMine', T.time(r.old), T(r.t < r.old ? 'recFast' : 'recSlow', Math.abs(r.t - r.old).toFixed(2)), '', by(r.t - r.old)), r.room ? col('recRoom', T.time(r.room.t), r.room.me ? T(r.room.fresh ? 'newbest' : 'you') : r.room.name + ' ' + diff(r.t - r.room.t), r.room.me && r.room.fresh ? 'new' : '') : null);
  };
  /* ---- the line in the room: the records of what is set there. Opens the page with all of them */
  R.line = () => {
    const N = net(), k = N ? N.key() : '', q = R.room(k), m = k ? St.s.best[k] : 0; return h('button.rrec', { 'aria-label': T('recs'), tap: () => R.sheet() }, h('i.ck', { html: I.clock }), k ? h('span', h('small', T('recRoom')), q ? [h('b', T.time(q.t)), h('em', who(q))] : h('em', T('recNone'))) : h('span', h('em', T('recsAll'))), k && m ? h('span.mi2', h('small', T('recMine')), h('b', T.time(m))) : null, h('i.fw', { html: I.fwd }));
  };
  R.link = flat => h('button.btn.pale.wide', { tap: () => R.sheet({ flat: !!flat }) }, h('i', { html: I.clock }), h('b', T('recsAll')));
  /* one's own record as a line of text */
  R.mine = k => h('p.sm', T('recMine') + ' ' + (St.s.best[k] ? T.time(St.s.best[k]) : '· ' + T('noBest')));
  /* ---- the page: all tracks or places at one speed, with the record of the room and one's own */
  R.sheet = o => {
    const N = net(), room = N && N.room, s = St.s, body = h('div.recs' + (room ? '.r3' : '')), now = room && St.rk('x', 1, room.rule, room.sw).slice(1); let flat = o && o.flat !== undefined ? o.flat : room ? room.view === 'flat' : !!(TT.G.scene && TT.G.scene.flat), sp = o && o.speed !== undefined ? o.speed : room ? room.speed : s.speed, mix = room && now ? 1 : 0, open = room ? N.key() : ''; const sheet = {};
    const line = (id, name, no) => {
      const k = St.rk(id, sp) + (mix ? now : ''), t = s.best[k] || 0, L = N ? N.best(k) : [], top = L[0], up = open === k && L.length > 0, face = s.pb[k] && TT.ANIMALS[s.pb[k][0]] ? s.pb[k][0] : '';
      return h('div.rcr' + (up ? '.up' : '') + (N && N.key() === k ? '.cur' : ''), h(N && L.length ? 'button.rcl' : 'div.rcl', N && L.length ? { 'aria-expanded': String(up), tap: () => { open = up ? '' : k; draw(1); } } : {}, no, h('span.rcn', name), N ? h('span.rct', top ? [h('b', T.time(top.t)), h('small', who(top))] : h('i')) : null, h('span.rct.my', t ? [h('b', T.time(t)), N ? h('small', top && top.u === myself() ? T('place1') : top ? diff(t - top.t) : '') : face ? UI.face(face, St.coat(face)) : null] : h('i'))),
        up ? h('ol.rcw', L.map((q, i) => h('li' + (q.u === myself() ? '.me' : ''), h('em', String(i + 1)), q.kind ? UI.face(q.kind, 'a') : h('i.nof'), h('span', who(q)), h('time', T.time(q.t)), h('u', i ? diff(q.t - top.t) : '')))) : null);
    };
    const draw = keep => {
      const box = body.closest('.sbody'), y = box ? box.scrollTop : 0;
      body.replaceChildren(...[h('div.vsw', UI.seg([['', T('view3')], ['flat', T('flatS2')]], flat ? 'flat' : '', v => { flat = v === 'flat'; draw(); })), h('div.lvl', h('small', T('speed')), UI.seg([0, 1, 2, 3, 4].map(i => [i, T('sp' + i)]), sp, v => { sp = v; draw(); }), now ? [h('small', T('modes')), UI.seg([[0, T('recPlain')], [1, now.split('+').filter(Boolean).map(q => T(q === 'team' ? 'mode_team' : 'sw_' + q)).join(' · ')]], mix, v => { mix = v; draw(); })] : null), h('p.sm', T(N ? 'recRoomD' : 'recD')),
        h('div.rch' + (N ? '.r3' : ''), h('span'), N ? h('b', T('recRoom')) : null, h('b', T('recMine'))),
        flat ? h('div.rcg', line('f:*', T('fAll'), h('i.wpic.any', { html: I.dice })), TT.FLATP.map(p => line('f:' + p, TT.flatPlace(p), TT.flatThumb(p)))) : WL.filter(TT.hasWorld).map(w => h('div.rcg', h('h3', h('i.wpic.' + w, { style: { '--w': String(WL.indexOf(w)) } }), T(w)), TT.TRACKS.filter(t => t.world === w).sort((a, b) => (a.sp || 0) - (b.sp || 0)).map((t, i) => line(t.id, T.of(t), t.sp ? h('i.tn.sp' + (t.sp === 2 ? '.adv' : ''), { html: t.sp === 2 ? I.flag : I.star }) : h('i.tn', String(i + 1))))))].flat().filter(Boolean)); if (box) box.scrollTop = keep ? y : 0;
    };
    draw(); const el = sheet.el = UI.sheet({ cls: 'recv', title: T('recs'), body, onshut: () => { if (N) R.fresh = null; } }); if (N) R.fresh = () => draw(1); const c = body.querySelector('.cur'); if (c) requestAnimationFrame(() => { const b = body.closest('.sbody'); b.scrollTop = Math.max(0, c.offsetTop - b.clientHeight / 2 + 40); }); return el;
  };
})();
