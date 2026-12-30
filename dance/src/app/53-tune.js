/* Help with the beat: watches how early or late the hits of a song are. DN.Tune.strip() -> a small element for the result screen (one line, one button that moves the calibration), or null. The sums: core/34-tune.js */
(function () {
  'use strict';
  const T = DN.T, C = DN.clamp, MAX = 600; let D = [], mode = '', skip = true, el = null, asked = true;
  DN.words({ zh: { tn_late: '这首你多半点晚了约 {0} 毫秒', tn_early: '这首你多半点早了约 {0} 毫秒', tn_go: '帮我调准', tn_ok: '调好了，下一首就准了', tn_undo: '还原', tn_back: '还原了' }, en: { tn_late: 'Your taps ran about {0} ms late', tn_early: 'Your taps ran about {0} ms early', tn_go: 'Adjust', tn_ok: 'Done. The next song will fit', tn_undo: 'Undo', tn_back: 'Changed back' } });
  DN.on('playstart', G => { D = []; el = null; asked = false; mode = G.mode; skip = !!(G.o && G.o.lesson) || !!G.auto; });
  /* "start over" begins the list again: the first note comes back */
  DN.on('playev', e => { if (skip || !e || e.type !== 'judge') return; if (e.i === 0 && !e.long && !e.bend) D.length = 0; if (e.j !== 'miss' && !e.long && !e.bend && D.length < MAX) D.push(e.delta); });
  const move = d => { const s = DN.Store.s; s.off = C(Math.round(((s.off || 0) + d) * 1000) / 1000, -.4, .4); s.cal = 1; if (DN.Audio) DN.Audio.offset = s.off; DN.Store.save(); };
  DN.Tune = { get list() { return D; }, strip() {
    if (asked) return el; asked = true; const St = DN.Store; if (!St || skip) return null; const s = St.s, q = s.tune || (s.tune = DN.SAVE.tune.fresh()), d = DN.TuneOf(D, mode === 'classic'); if (!d || !DN.TuneMay(q, s.plays)) return null; const to = C((s.off || 0) + d, -.4, .4) - (s.off || 0); if (Math.abs(to) < .01) return null; q.at = Math.max(1, s.plays); q.no++; St.save();
    const h = DN.UI.h, say = h('span', { 'aria-live': 'polite' }, T(to > 0 ? 'tn_late' : 'tn_early', Math.round(Math.abs(to) * 1000))), lab = h('b', T('tn_go')); let on = false; const btn = h('button.tn-b', { type: 'button', tap: () => { on = !on; move(on ? to : -to); if (on) q.no = 0; St.save(); say.textContent = T(on ? 'tn_ok' : 'tn_back'); lab.textContent = T(on ? 'tn_undo' : 'tn_go'); me.classList.toggle('ok', on); } }, lab);
    /* a small line of strokes with the middle and where the hits lay */
    const x = C(to / .15, -1, 1) * 30; const me = el = h('div.tn', h('i.tn-p', { 'aria-hidden': 'true', html: `<svg viewBox="-44 -14 88 28"><path d="M-38 0H38" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/><path d="M0-10V10" stroke="#25e0ff" stroke-width="4" stroke-linecap="round"/><path class="d" d="M${x.toFixed(1)}-6l6 6-6 6-6-6z" fill="#ffe14a" stroke="#0c0a1e" stroke-width="2"/></svg>` }), say, btn); return me; } };
})();
