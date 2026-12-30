/* What an animal is good at and less good at: four bars and two lines of words on its page.
   All of it comes from the numbers the rules use (TT.ANIMALS[...].st and the size of the body), so it is true in both views, and stays true when the numbers change. */
(function () {
  'use strict';
  const T = TT.T, h = TT.h, I = TT.icon;
  /* start, bends, strength, dash: [weak up to here, strong from here on, an empty bar, a full one] */
  const Q = { acc: [.95, 1.2, .62, 1.62], turn: [.955, 1.06, .85, 1.17], wt: [.85, 1.2, .3, 1.9], dash: [.95, 1.07, .82, 1.24] };
  TT.traits = k => {
    const s = TT.ANIMALS[k].st, b = TT.bulk(k), bars = Object.keys(Q).map(q => { const [lo, hi, a, z] = Q[q], v = s[q]; return { q, v: TT.clamp((v - a) / (z - a), .06, 1), as: v >= hi ? 1 : v <= lo ? -1 : 0 }; }), good = bars.filter(x => x.as > 0).map(x => x.q), bad = bars.filter(x => x.as < 0).map(x => x.q);
    if (b <= -.4) { good.push('small'); bad.push('soft'); } else if (b >= .4) { good.push('firm'); bad.push('large'); } /* usual in everything: then the talent is the strong point */ if (!good.length) good.push(TT.ANIMALS[k].perk); return { bars, good, bad };
  };
  TT.traitView = k => {
    const t = TT.traits(k), line = (c, ic, w, L) => h('div.' + c, h('i', { html: ic }), h('p', h('b', T(w)), L.join(' · ')));
    return h('div.trt', h('div.trb', t.bars.map(x => h('div' + (x.as > 0 ? '.hi' : x.as < 0 ? '.lo' : ''), h('small', T('tr_' + x.q)), h('i', h('i', { style: { width: Math.round(x.v * 100) + '%' } }))))), t.good.length ? line('trg', I.up2, 'trGood', t.good.map(q => T('trG_' + q))) : null, t.bad.length ? line('trw', I.dn2, 'trBad', t.bad.map(q => T('trB_' + q))) : null);
  };
  I.up2 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"><path d="M12 5.500v13M5.500 12h13"/></svg>'; I.dn2 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"><path d="M5.500 12h13"/></svg>';
})();
