/* Settings: sound, language, beat, picture, save text, about. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App;
  const saveBox = () => { const inp = h('textarea.fld', { rows: '2', placeholder: T('s_in'), 'aria-label': T('s_in'), spellcheck: 'false', autocapitalize: 'off' }); return h('div.savb', h('p', T('s_saveS')), h('div.row', UI.btn('copy', T('s_copy'), async () => { const t = St.code(); if (await UI.copy(t)) UI.note(T('s_copied')); else { inp.value = t; inp.focus(); inp.select(); UI.note(T('s_nocopy')); } }, { cls: 'sm' })), inp, h('div.row', UI.btn('again', T('s_load'), async () => { const t = inp.value; if (!St.load.test(t)) { DN.snd('wrong'); return UI.note(T('s_bad')); } if (await UI.ask(T('s_load'), T('s_loadQ'), T('s_load')) && St.load(t)) { UI.note(T('s_good')); setTimeout(() => location.reload(), 900); } }, { cls: 'sm' }))); };
  App.screens.settings = { back: 'home', shot: 'lobby', enter(el, data) {
    const o = St.s.opts, vol = (k, v) => { o[k] = v; if (DN.Audio && DN.Audio.vol) DN.Audio.vol(k, v); St.save(); }, row = (t, x, s) => h('div.row', h('span.rt', h('b', t), s ? h('small', s) : null), x), col = (t, x, s) => h('div.row.col', h('span.rt', h('b', t), s ? h('small', s) : null), x);
    const ms = () => T('s_calN', Math.round((St.s.off || 0) * 1000)), sw = (k, f, inv) => UI.sw(o[k], v => { o[k] = v ? 1 : 0; St.save(); if (f) f(v); }, T('s_' + k));
    const fbRow = () => { const b = UI.btn('mail', T('fbGo'), () => {}, { cls: 'sm' }); b.dataset.fb = 'menu'; return row(T('fb'), b, T('fbS')); };
    /* four short pages; each is made when it is looked at */
    const PG = {
      snd: () => { const c = h('small', ms()); return [row(T('s_music'), UI.slide(o.music, 0, 1, .05, v => vol('music', v), T('s_music'))), row(T('s_sfx'), UI.slide(o.sfx, 0, 1, .05, v => vol('sfx', v), T('s_sfx'), () => DN.snd('perfect'))), h('div.row', h('span.rt', h('b', T('s_cal')), h('small', T('s_calS')), c), UI.btn('drum', T('s_calGo'), async () => { await App.calibrate(); c.textContent = ms(); }, { cls: 'sm' }))]; },
      pic: () => [col(T('s_q'), UI.seg([-1, 0, 1, 2].map(q => [q, T('s_qs')[q + 1]]), o.q, q => { o.q = q; St.save(); if (App.show && App.show.quality) App.show.quality(q); }, T('s_q'))), col(T('s_cam'), UI.seg([[0, T('s_cams')[0]], [1, T('s_cams')[1]]], o.cam ? 1 : 0, v => { o.cam = v; St.save(); if (App.show) App.show.calm = v ? 0 : 1; }, T('s_cam'))), row(T('s_eco'), sw('eco'), T('s_ecoS'))],
      ctl: () => [row(T('s_speed'), DN.Play.setSpeed(), T('s_speedS')), navigator.maxTouchPoints > 0 ? col(T('s_size'), DN.Play.setSize(), T('s_sizeS')) : null, navigator.maxTouchPoints > 0 ? col(T('s_side'), UI.seg([[0, T('s_sides')[0]], [1, T('s_sides')[1]]], o.side, v => { o.side = v; St.save(); }, T('s_side'))) : null, row(T('s_keys'), sw('keys')), navigator.vibrate ? row(T('s_buzz'), sw('buzz', v => v && DN.buzz(30))) : null],
      more: () => [col(T('s_lang'), UI.seg([['zh', '中文'], ['en', 'English']], DN.lang, l => { if (l !== DN.lang) { St.now(); App.setLang(l); } }, T('s_lang'))), fbRow(), h('h2', T('s_save')), saveBox(), h('h2', T('s_about')), h('dl.cred', T('credits').map(([a, b, d]) => [h('dt', a), h('dd', h('b', b), d ? h('small', d) : null)]))] };
    const K = Object.keys(PG), box = h('div.sets.scroll'); let tab = K.includes(data.tab) ? data.tab : 'snd'; const show = k => { tab = k; box.replaceChildren(...PG[k]().filter(Boolean)); box.scrollTop = 0; };
    const tabs = UI.seg(K.map((k, i) => [k, h('span', h('i', { html: UI.icon[{ snd: 'snd', pic: 'eye', ctl: 'me', more: 'list' }[k]] }), T('s_tabs')[i])]), tab, show, T('settings')); tabs.classList.add('stabs'); show(tab);
    el.append(App.head(T('settings')), App.touchy(h('div.free')), h('div.pan.setp', tabs, box)); App.solo({ mode: 'idle' });
  } };
})();
