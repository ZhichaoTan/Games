/* The shell. DN.App.go(name, data) shows a screen, DN.App.back() goes one up; other parts add theirs with
     DN.App.screens.room = { enter(el, data) {…fill el…}, leave() {}, back: 'home' or fn, shot: 'lobby', key(e) {} }.
   An element with the class "free" in a screen marks the place that stays open for the dancers; its edges go to DN.App.show.insets() (data-low: that many px more below, for stands that may stick behind a panel).
   DN.App.show is the one picture. The shell draws it (DN.App.frame) except while a song is played: DN.App.play(cfg) hides the page's
   own screens, lets DN.Play.start() do its own drawing and then shows the result. DN.App.perform(song, o) does only the middle part (lessons use it).
   After every finished song DN.emit('playdone', { res, cfg, cast }) tells the parts that count things; it comes before the result is shown. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, root = document.documentElement, calm = DN.calm;
  const App = DN.App = { screens: {}, cur: '', data: null, el: null, show: null, playing: false, sceneId: '', c1: '#ff3d8b', c2: '#25e0ff' };
  const safe = (f, d) => { try { return f(); } catch (e) { console.error(e); return d; } };
  /* ---- screens ---- */
  App.go = (name, data) => {
    const S = App.screens[name]; if (!S) return console.warn('no screen', name); UI.shutAll(); const old = App.screens[App.cur], oe = App.el, fwd = !(data && data.back); if (old && old.leave) safe(() => old.leave());
    if (oe) { oe.inert = true; oe.classList.add('out', fwd ? 'fw' : 'bw'); setTimeout(() => oe.remove(), calm() ? 0 : 240); }
    const el = h('div.scr.scr-' + name); el.classList.add('in', fwd ? 'fw' : 'bw'); App.prev = App.cur; App.cur = name; App.data = data || {}; App.el = el; UI.$('#ui').append(el); root.dataset.scr = name;
    if (App.show && App.show.shot) safe(() => App.show.shot(S.shot || 'lobby')); safe(() => S.enter(el, App.data)); App.fit(); setTimeout(() => el.classList.remove('in'), 700);
    if (root.classList.contains('keys')) { const f = el.querySelector('[data-first]'); if (f) f.focus({ preventScroll: true }); } App.mark(); DN.emit('screen', name);
  };
  App.back = () => { const S = App.screens[App.cur]; if (App.playing || !S) return; if (UI.stack.length) return UI.shut(); if (!S.back) return; DN.snd('back'); if (typeof S.back === 'function') S.back(); else App.go(S.back, { back: 1 }); };
  App.key = e => { const S = App.screens[App.cur]; return !UI.stack.length && S && S.key ? S.key(e) : false; };
  /* the browser's back button does the same as the page's own: one extra entry is kept while not on the first screen */
  App.mark = () => { try { if (App.cur !== 'home' && !(history.state && history.state.dn)) history.pushState({ dn: 1 }, ''); } catch (e) {} };
  addEventListener('popstate', e => { if (e.state && e.state.dn) return; if (App.playing) { DN.emit('backkey'); try { history.pushState({ dn: 1 }, ''); } catch (x) {} return; } if (UI.stack.length || App.cur !== 'home') { App.back(); App.mark(); } });
  /* where the dancers may stand */
  App.fit = () => { if (!App.show || App.playing || !App.el) return; const f = App.el.querySelector('.free'); let o = { top: 0, right: 0, bottom: 0, left: 0 }; if (f && f.offsetWidth > 20 && f.offsetHeight > 20) { let x = 0, y = 0; for (let e = f; e && e !== App.el; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } /* a little over the edges: heads may touch the title, shoes the panel */ const m = Math.min(14, f.offsetHeight * .06), lo = +f.dataset.low || 0; y -= m; o = { top: Math.max(0, y), left: Math.max(0, x), right: Math.max(0, innerWidth - x - f.offsetWidth), bottom: Math.max(0, innerHeight - y - f.offsetHeight - m * 2 - lo) }; } safe(() => App.show.insets && App.show.insets(o)); };
  App.resize = () => { if (App.show && App.show.resize) safe(() => App.show.resize()); App.fit(); }; addEventListener('resize', () => { App.resize(); setTimeout(App.resize, 250); }); addEventListener('orientationchange', () => setTimeout(App.resize, 300));
  /* ---- the picture ---- */
  const idle = { t0: 0 }; App.beat = () => { const A = DN.Audio, n = A && A.now ? safe(() => A.now()) : null; if (n && isFinite(n.beat)) return n.beat; const s = App.song; return idle.t0 * (s ? s.bpm : 112) / 60; };
  App.frame = dt => { idle.t0 += dt; const v = App.show; if (!v || App.playing || App.hush && App.hush()) return; const A = DN.Audio, b = App.beat(), lv = A && A.level ? safe(() => A.level()) : null; const rest = idle.t0 - (App.touched || 0) > 20; safe(() => v.frame(dt, { t: A && A.playing && A.time ? A.time() : idle.t0, beat: b, song: App.song || null, playing: false, gap: St.s.opts.eco || rest || App.cur === 'photo' ? 1 / 30 : 0, level: lv || { bass: .4, mid: .3, high: .3, all: .35 } })); };
  /* nobody has touched the page for a while: 30 pictures a second are enough */
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(n, () => { App.touched = idle.t0; }, { passive: true }); DN.on('screen', () => { App.touched = idle.t0; });
  let last = 0; App.loop = now => { const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; if (!document.hidden && dt > 0) App.frame(dt); if (!App.manual) requestAnimationFrame(App.loop); };
  App.colors = (a, b) => { App.c1 = a; App.c2 = b; root.style.setProperty('--c1', a); root.style.setProperty('--c2', b); if (App.show && App.show.colors) safe(() => App.show.colors(a, b)); };
  App.scene = id => { const L = DN.SCENES || []; if (!L.length || !App.show || !App.show.scene) return Promise.resolve(); if (!L.some(s => s.id === id)) id = L[0].id; if (App.sceneId === id) return sceneP; App.sceneId = id; return sceneP = App.wait((async () => { try { await App.show.scene(id); } catch (e) { console.error(e); if (App.sceneId === id) App.sceneId = ''; } })()); }; let sceneP = Promise.resolve();
  /* a small sign in the open place while something takes longer than 300 ms */
  let waits = 0; App.wait = p => { waits++; setTimeout(() => sign(), 300); const end = () => { waits--; sign(); }; p.then(end, end); return p; }; const sign = () => { const on = waits > 0 && !App.playing && root.classList.contains('up'); let e = UI.$('#ui > .busy'); if (!on) { if (e) { e.classList.remove('on'); setTimeout(() => { if (!e.classList.contains('on')) e.remove(); }, 220); } return; } if (!e) { e = h('div.busy', { role: 'status', 'aria-label': T('loadT') }, h('i'), h('i'), h('i'), h('i')); UI.$('#ui').append(e); } const f = App.el && App.el.querySelector('.free'), r = f && f.getBoundingClientRect(); if (r && r.width) { e.style.left = r.left + r.width / 2 + 'px'; e.style.top = r.top + r.height * .82 + 'px'; } requestAnimationFrame(() => e.classList.add('on')); };
  DN.on('ready', () => { if (App.show) App.show.calm = St.s.opts.cam ? 0 : 1; });
  /* ---- who dances ---- */
  App.dancers = () => DN.DANCERS || []; App.dancer = id => App.dancers().find(d => d.id === id) || App.dancers()[0];
  App.lookOf = (id, own) => { const d = App.dancer(id), l = own === false ? {} : Object.assign({ step: DN.Gear ? DN.Gear.on('step') : '' }, St.s.look[id]); return App.tips(d, Object.assign({}, d && (DN.partsOf ? DN.partsOf(d.id, l.fit) : d.parts), l)); };
  /* dyed hair gets ends of a lighter or darker shade of the same colour instead of the dancer's usual second colour */
  App.tips = (d, l) => { const p = d && d.parts || {}; if (!l.hair || l.hair === p.hair) { l.tips = p.tips; return l; } const n = parseInt(l.hair.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255], dark = c[0] * .3 + c[1] * .59 + c[2] * .11 < 110; l.tips = '#' + c.map(v => Math.round(dark ? v + (255 - v) * .28 : v * .78).toString(16).padStart(2, '0')).join(''); return l; };
  App.make = async (id, look, o) => { o = o || {}; const d = App.dancer(id); if (!d || !DN.Dancer) return null; look = look || App.lookOf(d.id); const asset = await DN.Dancer.load(d.id, look.fit), dancer = new DN.Dancer(asset, look); const song = o.song || App.song || (DN.SONGS || [])[0] || { id: 'idle', bpm: 112, beats: 64, secs: [{ at: 0, n: 64, kind: 'verse', e: .4 }] }; let performer = null; if (DN.Performer && DN.Choreo) performer = new DN.Performer(o.choreo || DN.Choreo.make(song, song.id), { style: d.id, fit: look.fit, seed: (o.seed || 0) + ':' + d.id }); return { dancer, performer, name: o.name || '', me: !!o.me, id: d.id, fit: look.fit || '' }; };
  /* the own dancer alone on the stage: in the lobby, the wardrobe, while choosing a song */
  let turn = 0; App.solo = async (o) => { o = o || {}; const id = o.id || St.s.dancer || (App.dancers()[0] || {}).id; if (!id || !App.show || !App.show.cast) return; const my = ++turn; const A = App.mine; if (A && A.id === id && (A.fit || '') === ((o.look || App.lookOf(id)).fit || '') && App.castKind === 'solo' && !o.fresh) { if (A.dancer.look) A.dancer.look(o.look || App.lookOf(id)); if (A.performer && A.performer.mode) A.performer.mode(o.mode || 'idle'); return A; }
    let c; try { c = await App.wait(App.make(id, o.look, { me: true, song: o.song })); } catch (e) { console.error(e); return; } if (!c || my !== turn || App.playing) { if (c) safe(() => c.dancer.dispose && c.dancer.dispose()); return; } const old = App.castL; App.mine = c; App.castKind = 'solo'; App.castL = [c]; try { await App.show.cast([c]); } catch (e) { console.error(e); } App.wipe(old); if (App.mine !== c) return c; if (c.performer && c.performer.mode) c.performer.mode(o.mode || 'greet'); if (St.s.opts.q >= 0 && c.dancer.quality) c.dancer.quality(St.s.opts.q); return c; };
  App.wipe = l => { for (const c of l || []) safe(() => c.dancer && c.dancer.dispose && c.dancer.dispose()); };
  App.drop = () => { const l = App.castL; App.castL = []; App.mine = null; App.castKind = ''; turn++; if (App.show && App.show.cast) safe(() => App.show.cast([])); App.wipe(l); };
  App.mode = m => { for (const c of App.castL || []) if (c.performer && c.performer.mode) safe(() => c.performer.mode(m)); };
  App.moveTo = song => { App.song = song; if (song) App.colors(song.col[0], song.col[1]); };
  /* ---- a song: cfg = { song, mode, lv, bots, skill, scene, stage, from } ---- */
  App.cast = cfg => { const id = St.s.dancer || (App.dancers()[0] || {}).id, L = [{ id, name: St.name || T('guest'), look: App.lookOf(id), me: true, av: St.av }]; const rest = App.dancers().filter(d => d.id !== id), r = DN.rng('c' + cfg.seed); for (let i = rest.length - 1; i > 0; i--) { const j = r.int(i + 1);[rest[i], rest[j]] = [rest[j], rest[i]]; } let n = cfg.bots || 0; const foe = cfg.stage && (cfg.stage.foes || (cfg.stage.foe ? [cfg.stage.foe] : []));
    if (foe && foe.length) for (const f of foe) { const A = App.dancers(), d = A[f.dancer % A.length], twin = d.id === id; L.push({ id: d.id, name: DN.name(f.name), look: Object.assign({}, d.parts, twin ? { hair: '#e9e4ff', top: '#3b2a86', bottom: '#1c1440' } : null), me: false, bot: { skill: DN.foeSkill ? DN.foeSkill(cfg.stage, f) : f.skill } }); }
    else if (!cfg.stage) for (let i = 0; i < Math.min(5, n); i++) { const d = rest[i % rest.length]; if (!d) break; L.push({ id: d.id, name: DN.name(d.name), look: Object.assign({}, d.parts), me: false, bot: { skill: DN.clamp((cfg.skill || 0) + [0, .3, -.4, .5, -.7][i], 0, 5) } }); } return L; };
  /* the page steps aside, DN.Play has the picture, the page comes back without a screen: the caller opens the next one */
  App.perform = async (song, o) => {
    UI.shutAll(); App.playing = true; root.classList.add('playing'); if (App.el) { App.el.classList.add('out', 'fw'); App.el.inert = true; } const old = App.screens[App.cur]; if (old && old.leave) safe(() => old.leave()); if (DN.Audio) { safe(() => DN.Audio.previewStop && DN.Audio.previewStop()); safe(() => DN.Audio.menu && DN.Audio.menu(false)); } App.mark(); App.colors(song.col[0], song.col[1]); App.song = song; App.drop(); let res = null;
    try { res = await DN.Play.start(Object.assign({ song }, o)); } catch (e) { console.error(e); }
    App.playing = false; root.classList.remove('playing'); if (App.el) { App.el.remove(); App.el = null; } App.castKind = 'play'; return res;
  };
  App.play = async cfg => {
    if (App.playing || !DN.Play || !DN.Play.start) return; const song = typeof cfg.song === 'string' ? (DN.SONGS || []).find(s => s.id === cfg.song) : cfg.song; if (!song) return; cfg.song = song; if (cfg.seed === undefined) cfg.seed = song.id; cfg.rseed = Date.now() % 1e6; const cast = App.cast(Object.assign({}, cfg, { seed: cfg.rseed }));
    /* cfg.ex: extra rules { id: 1, … } (src/core/27-extras.js); those that change the notes become mods */
    const sc = cfg.scene && cfg.scene !== 'auto' ? cfg.scene : song.scene, x0 = cfg.stage ? cfg.stage.ex : cfg.ex, ex = x0 && Object.keys(x0).length ? x0 : null, res = await App.perform(song, { mode: cfg.mode, lv: cfg.lv, seed: cfg.seed, cast, stage: cfg.stage, online: cfg.online, scene: sc, ex, mods: ex && DN.Extras ? DN.Extras.mods(ex) : undefined });
    St.s.plays++; St.save(); if (res && !res.quit && res.grade) DN.emit('playdone', { res, cfg, cast });
    if (cfg.online && cfg.done) return cfg.done(res); if (!res || res.quit || !res.grade) { if (res && res.again) return App.play(Object.assign({}, cfg)); return App.go(cfg.stage ? 'map' : 'songs', { back: 1, vs: cfg.bots > 0 }); } App.go('result', { res, cfg, cast });
  };
  /* before the first song of a mode: the lesson on the stage if there is one, else three drawn steps. force: asked for by hand */
  App.howto = async (mode, force) => { const L = DN.Lesson; if (!force && St.s.seen['h' + mode]) return; if (L && L[force ? 'open' : 'first'] && (!L.has || safe(() => L.has(mode)))) { const d = App.data; try { await L[force ? 'open' : 'first'](mode); St.s.seen['h' + mode] = 1; St.save(); if (force && !App.el && !App.playing) App.go(App.cur, Object.assign({}, d, { back: 1 })); return; } catch (e) { console.error(e); } } return App.steps(mode); };
  /* in a room friends are waiting: only the drawn steps, once. The lesson comes when that mode is danced alone */
  App.brief = mode => { const k = St.s.seen, L = DN.Lesson; return k['r' + mode] || k['h' + mode] || L && L.knows && safe(() => L.knows(mode)) ? Promise.resolve() : App.steps(mode, 'r'); };
  App.steps = (mode, k) => new Promise(ok => { const el = UI.sheet({ cls: 'how', title: T('m_' + mode), body: h('ol.steps', T('h_' + mode).map((t, i) => h('li', h('span.shot', { html: DN.Pics.step(mode, i) }), h('p', h('b.n', String(i + 1)), t)))), foot: UI.btn('check', T('hgo'), () => { St.s.seen[(k || 'h') + mode] = 1; St.save(); UI.shut(el); }, { cls: 'hot' }), onshut: () => ok() }); });
  /* a line of facts with slanted bars between; it breaks only between them */
  App.meta = (...a) => h('p.meta', a.filter(Boolean).map(t => h('span', t)));
  App.head = (title, right) => h('header.hd', UI.ib('back', T('back'), App.back, { snd: '' }), h('h1', title), right || null);
  App.purse = () => { const c = UI.coin(DN.fmt(St.s.coins), 'purse'); const off = DN.on('coins', n => { if (!c.isConnected) return off(); c.lastChild.textContent = DN.fmt(n); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }); c.setAttribute('aria-label', T('coins') + ' ' + St.s.coins); c.classList.add('chip'); return c; };
  App.setLang = l => { St.setLang(l); try { history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) {} location.reload(); };
})();
