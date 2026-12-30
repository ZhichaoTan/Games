/* Is somebody steadily early or late? DN.TuneOf([deltas in seconds, + = late], classic?) -> seconds to move the calibration by, or 0. Only when there are enough hits, they are close together, clearly off to one side, and both halves of the song say so.
   DN.SAVE.tune: { at: the play it was offered last, no: how often it was left alone since } */
(function () {
  'use strict';
  const DN = globalThis.DN, mid = a => { const b = a.slice().sort((x, y) => x - y), k = b.length >> 1; return b.length ? b.length & 1 ? b[k] : (b[k - 1] + b[k]) / 2 : 0; };
  DN.TuneOf = (D, classic) => { const L = (Array.isArray(D) ? D : []).filter(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < .3); if (L.length < (classic ? 12 : 24)) return 0; const m = mid(L), sd = mid(L.map(v => Math.abs(v - m))) * 1.48, k = L.length >> 1, a = mid(L.slice(0, k)), b = mid(L.slice(k)); if (Math.abs(m) < .03 || sd > .055 || Math.abs(m) < 3.2 * sd / Math.sqrt(L.length)) return 0; if (a * m <= 0 || b * m <= 0 || Math.min(Math.abs(a), Math.abs(b)) < .018 || Math.abs(a - b) > .045) return 0; return Math.round(DN.clamp(m, -.15, .15) * 1000) / 1000; };
  /* never twice in a row: some songs of peace after each offer, more when it was left alone */
  DN.TuneMay = (s, plays) => !s.at || plays < s.at || plays - s.at > [2, 5, 14, 30][Math.min(3, s.no)];
  const int = v => Number.isInteger(v) && v > 0 && v < 1e9 ? v : 0; DN.SAVE = DN.SAVE || {}; DN.SAVE.tune = { fresh: () => ({ at: 0, no: 0 }), clean: v => ({ at: int(v && v.at), no: Math.min(9, int(v && v.no)) }) };
})();
