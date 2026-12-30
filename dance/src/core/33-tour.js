/* Best run of every stop of the tour, for the map: DN.Store.s.tour = { '1-1': { s: score, g: grade } }. The stars themselves are in DN.Store.s.stars. */
(function () {
  'use strict';
  const DN = globalThis.DN, GR = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
  const one = v => v && typeof v === 'object' && Number.isFinite(v.s) && v.s >= 0 ? { s: Math.min(1e9, Math.floor(v.s)), g: GR.includes(v.g) ? v.g : 'D' } : null;
  DN.SAVE = DN.SAVE || {}; DN.SAVE.tour = { fresh: () => ({}), clean(v) { const o = {}; if (v && typeof v === 'object' && !Array.isArray(v)) for (const s of DN.STAGES || []) { const x = one(v[s.id]); if (x) o[s.id] = x; } return o; } };
  /* keeps the higher score and the better grade, each for itself; -> true if the score is new */
  DN.tourKeep = (o, id, r) => { const n = one({ s: r.score, g: r.grade }), w = o[id]; if (!n) return false; o[id] = w ? { s: Math.max(w.s, n.s), g: GR.indexOf(n.g) > GR.indexOf(w.g) ? n.g : w.g } : n; return !w || n.s > w.s; };
})();
