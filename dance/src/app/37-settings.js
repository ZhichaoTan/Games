/* Settings: sound, language, beat, picture, save text, about. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App;
  const saveBox = () => { const inp = h('textarea.fld', { rows: '2', placeholder: T('s_in'), 'aria-label': T('s_in'), spellcheck: 'false', autocapitalize: 'off' }); return h('div.savb', h('p', T('s_saveS')), h('div.row', UI.btn('copy', T('s_copy'), async () => { const t = St.code(); if (await UI.copy(t)) UI.note(T('s_copied')); else { inp.value = t; inp.focus(); inp.select(); UI.note(T('s_nocopy')); } }, { cls: 'sm' })), inp, h('div.row', UI.btn('again', T('s_load'), async () => { const t = inp.value; if (!St.load.test(t)) { DN.snd('wrong'); return UI.note(T('s_bad')); } if (await UI.ask(T('s_load'), T('s_loadQ'), T('s_load')) && St.load(t)) { UI.note(T('s_good')); setTimeout(() => location.reload(), 900); } }, { cls: 'sm' }))); };
  App.screens.settings = { back: 'home', shot: 'lobby', enter(el) {
    const o = St.s.opts, vol = (k, v) => { o[k] = v; if (DN.Audio && DN.Audio.vol) DN.Audio.vol(k, v); St.save(); }, row = (t, x, s) => h('div.row', h('span.rt', h('b', t), s ? h('small', s) : null), x), sec = (t, ...k) => h('section', h('h2', t), k);
    const ms = () => T('s_calN', Math.round((St.s.off || 0) * 1000)), c = h('small', ms());
    const box = h('div.sets.scroll',
      sec(T('s_snd'), row(T('s_music'), UI.slide(o.music, 0, 1, .05, v => vol('music', v), T('s_music'))), row(T('s_sfx'), UI.slide(o.sfx, 0, 1, .05, v => vol('sfx', v), T('s_sfx'), () => DN.snd('perfect'))), h('div.row', h('span.rt', h('b', T('s_cal')), h('small', T('s_calS')), c), UI.btn(null, T('s_calGo'), async () => { await App.calibrate(); c.textContent = ms(); }, { cls: 'sm' }))),
      sec(T('s_look'), h('div.row.col', h('span.rt', h('b', T('s_q'))), UI.seg([-1, 0, 1, 2].map(q => [q, T('s_qs')[q + 1]]), o.q, q => { o.q = q; St.save(); if (App.show && App.show.quality) App.show.quality(q); }, T('s_q'))), row(T('s_keys'), UI.sw(o.keys, v => { o.keys = v ? 1 : 0; St.save(); }, T('s_keys'))), navigator.maxTouchPoints > 0 ? h('div.row.col', h('span.rt', h('b', T('s_side'))), UI.seg([[0, T('s_sides')[0]], [1, T('s_sides')[1]]], o.side, v => { o.side = v; St.save(); }, T('s_side'))) : null, navigator.vibrate ? row(T('s_buzz'), UI.sw(o.buzz, v => { o.buzz = v ? 1 : 0; St.save(); if (v) DN.buzz(30); }, T('s_buzz'))) : null, h('div.row.col', h('span.rt', h('b', T('s_lang'))), UI.seg([['zh', '中文'], ['en', 'English']], DN.lang, l => { if (l !== DN.lang) { St.now(); App.setLang(l); } }, T('s_lang')))),
      sec(T('s_save'), saveBox()), sec(T('s_about'), h('dl.cred', T('credits').map(([a, b, d]) => [h('dt', a), h('dd', h('b', b), d ? h('small', d) : null)]))));
    el.append(App.head(T('settings')), h('div.free'), h('div.pan.setp', box)); App.solo({ mode: 'idle' });
  } };
})();
