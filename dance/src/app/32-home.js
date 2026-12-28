/* The lobby, the first visit, name and face. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App;
  const meChip = () => h('button.chip.me', { 'aria-label': T('me'), tap: App.nameSheet }, UI.avatar(St.av), h('b', St.name || T('guest')));
  const starsOf = () => { let n = 0; for (const k in St.s.stars) n += St.starN(k); return n; };
  App.screens.home = { shot: 'lobby',
    enter(el) {
      const row = (ic, k, sub, col, tap) => h('button.mi', { style: { '--c': col }, tap }, h('i.mic', { html: UI.icon[ic] }), h('span.mt', h('b', T(k)), sub ? h('small', sub) : null));
      const menu = h('nav.menu', UI.btn('play', T('play'), () => App.go('songs', { vs: false }), { cls: 'hot big go', snd: 'go' }));
      menu.firstChild.dataset.first = 1; if (DN.STAGES && DN.STAGES.length) menu.append(row('tour', 'tour', T('tourS', starsOf() + ' / ' + DN.STAGES.length * 3), 'var(--lemon)', () => App.go('map'))); menu.append(row('vs', 'vs', T('vsS'), 'var(--cyan)', () => App.go('songs', { vs: true }))); if (DN.Rooms) menu.append(row('pals', 'friends', T('friendsS'), 'var(--green)', () => DN.Rooms.open())); menu.append(row('wear', 'wardrobe', T('wearS'), 'var(--violet)', () => App.go('wardrobe')));
      el.append(h('header.hd', h('a.ib', { href: '../', 'aria-label': T('allgames'), title: T('allgames'), html: UI.icon.grid }), meChip(), h('span.gr'), App.purse(), UI.ib('gear', T('settings'), () => App.go('settings'))), UI.logo(), h('div.free'), menu);
      if (DN.Audio && DN.Audio.menu && App.un) try { DN.Audio.previewStop && DN.Audio.previewStop(); DN.Audio.menu(true); } catch (e) {} App.solo({ mode: 'greet' }); if (!App.playing && App.sceneId && St.s.sel.scene !== 'auto') App.scene(St.s.sel.scene || 'club');
      if (!St.s.seen.hello) setTimeout(() => App.hello(), 450); else if (/MicroMessenger/i.test(navigator.userAgent) && !St.s.seen.wx) wx(el);
    } };
  const wx = el => { const b = h('div.wx', { role: 'note' }, h('p', T('wx')), UI.ib('x', T('close'), () => { St.s.seen.wx = 1; St.save(); b.remove(); App.fit(); }, { snd: 'back' })); el.querySelector('.logo').before(b); requestAnimationFrame(App.fit); };
  /* name and one of the shared faces; both go along into every game of the site */
  const nameForm = () => { let av = St.av < 0 ? Math.floor(Math.random() * DN.AVATARS.length) : St.av; const inp = h('input.fld', { value: St.name, placeholder: T('nameP'), maxlength: '10', 'aria-label': T('name'), autocomplete: 'off', enterkeyhint: 'done', on: { keydown: e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } } } }); const avs = h('div.avs', { role: 'radiogroup', 'aria-label': T('me') }, DN.AVATARS.map((a, i) => h('button', { role: 'radio', 'aria-checked': String(i === av), 'aria-label': DN.name(a), tap: e => { av = i; [...avs.children].forEach((b, k) => b.setAttribute('aria-checked', String(k === i))); } }, UI.avatar(i)))); return { el: h('div.nform', inp, avs), save() { St.name = inp.value; St.av = av; } }; };
  App.nameSheet = () => { const f = nameForm(), el = UI.sheet({ title: T('me'), body: f.el, foot: UI.btn('check', T('done'), () => UI.shut(el), { cls: 'hot' }), onshut: () => { f.save(); const c = App.el && App.el.querySelector('.me'); if (c) c.replaceWith(meChip()); } }); };
  /* first visit: dancer, name, beat */
  App.hello = async () => {
    const list = App.dancers(); if (list.length) await new Promise(ok => { let id = St.s.dancer; const own = list.filter(d => App.free(d)); if (!own.some(d => d.id === id)) id = own[0].id;
      const cards = h('div.dcards', { role: 'radiogroup' }, own.map(d => h('button.dcard', { role: 'radio', 'aria-checked': String(d.id === id), style: { '--c': d.col || 'var(--pink)' }, tap: () => { id = d.id; [...cards.children].forEach((b, i) => b.setAttribute('aria-checked', String(own[i].id === id))); App.solo({ id }); } }, App.face(d), h('b', DN.name(d.name))))); if (App.mine && App.mine.id !== id) App.solo({ id });
      const el = UI.sheet({ cls: 'low', title: T('w1'), shut: false, body: [cards, h('p.sub', T('w1s'))], foot: UI.btn('check', T('wgo'), () => { St.s.dancer = id; St.save(); UI.shut(el); App.solo(); ok(); }, { cls: 'hot' }) }); });
    if (!St.name) await new Promise(ok => { const f = nameForm(), el = UI.sheet({ title: T('w2'), shut: false, body: f.el, foot: UI.btn('check', T('next'), () => { f.save(); UI.shut(el); const c = App.el && App.el.querySelector('.me'); if (c) c.replaceWith(meChip()); ok(); }, { cls: 'hot' }) }); });
    St.s.seen.hello = 1; St.save(); if (!DN.Play || !DN.Play.calibrate || !DN.Audio) return; const el = UI.sheet({ title: T('w3'), shut: false, body: h('p.say', T('w3s')), foot: [UI.btn(null, T('later'), () => UI.shut(el), { snd: 'back' }), UI.btn('drum', T('w3go'), () => { UI.shut(el); App.calibrate(); }, { cls: 'hot' })] });
  };
  App.calibrate = async () => { if (!DN.Play || !DN.Play.calibrate) return; try { DN.Audio.menu && DN.Audio.menu(false); DN.Audio.previewStop && DN.Audio.previewStop(); } catch (e) {} let v; const U = document.getElementById('ui'); U.classList.add('away'); try { v = await DN.Play.calibrate(); } catch (e) { console.error(e); } U.classList.remove('away'); if (typeof v === 'number' && isFinite(v)) { St.s.off = v; St.s.cal = 1; St.save(); if (DN.Audio) DN.Audio.offset = v; } if (App.cur !== 'songs' && DN.Audio && DN.Audio.menu) try { DN.Audio.menu(true); } catch (e) {} return v; };
  /* small portrait of a dancer: a picture if there is one, else the colours of the dancer */
  App.face = d => { const n = 'ui-face-' + d.id + '.webp', has = DN.Files.ver[n]; return h('span.face', { style: { '--h': (d.parts || {}).hair || '#888', '--t': (d.parts || {}).top || '#666', 'background-image': has ? `url(${DN.Files.url(n)})` : undefined }, 'aria-hidden': 'true' }); };
  App.price = d => d.cost !== undefined ? d.cost : { ren: 1200, coco: 1200, luna: 2500 }[d.id] || 0; App.free = d => !App.price(d) || St.has('d:' + d.id) || DN.cheat;
})();
