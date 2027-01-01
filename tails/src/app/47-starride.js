/* The Galaxy coat in a race, both views: the class that puts the instruments into its colours (css/starride.css), its own sounds and a stronger beat of the phone. Only for whoever wears it, on their own phone. */
(function () {
  'use strict';
  const LAST = {}, play = (n, v, gap) => { const t = performance.now(); if (TT.Snd && t - (LAST[n] || -1e5) > gap) { LAST[n] = t; TT.Snd.play(n, { v }); } };
  const P = { push: () => play('gxdash', .9, 500), sign: () => play('gxsky', .9, 1500), fall: () => play('gxfall', .8, 700) };
  /* an event of the 3D race -> what is heard on top of its usual sound */
  const EV = { dash: 'push', start: 'push', skill: 'sign', trickland: 'sign', last: 'sign', overtake: 'fall', finish: 'sign' }, BEAT = { dash: [34, 26, 54], start: [34, 26, 70], trickland: [20, 24, 44] };
  TT.starRide = { cls: c => TT.isGx(c) ? 'gxr hu' + TT.gxHue(c) : '', sound: k => P[k](), hear: t => { if (EV[t]) P[EV[t]](); if (BEAT[t]) TT.buzz(BEAT[t]); } };
})();
