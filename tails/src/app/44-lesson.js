/* The first run: half a minute on a quiet road that shows one thing at a time. The world slows down until the player has done it. */
(function () {
  'use strict';
  const { lerp } = TT, T = TT.T, St = TT.Store, In = TT.In, I = TT.icon, h = TT.h;
  TT.teachTrack = () => {
    const t = new TT.Track({ id: 'teach', world: 'farm', seed: 9, width: 8.8, path: [[90, 0, 0], [90, 26, 1], [90, -26, 0], [90, 0, -1], [40]] }), sn = (s, x, y) => t.add('snack', s, x, y ? { y } : null), arc = (s, x, len, top, n) => { for (let i = 0; i < n; i++) { const q = (i + .5) / n; sn(s + q * len, x, 4 * top * q * (1 - q) + .05); } };
    for (let i = 0; i < 7; i++) sn(20 + i * 2, -2.7); for (let i = 0; i < 7; i++) sn(43 + i * 2, 2.7); for (let i = 0; i < 5; i++) sn(66 + i * 2, -2.2 + i * .9); for (const s of [92, 112]) { for (let k = 0; k < 3; k++) t.add('log', s, -2.95 + k * 2.95, { hw: 1.48, v: k }); for (const x of [-2, 0, 2]) arc(s - 3.6, x, 7.6, 1.15, 5); }
    for (const x of [-2.4, 0, 2.4]) t.add('big', 128, x); for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) t.add('bush', 158 + k * 9, -3 + i * 2 + k * .5, { v: (i + k) % 3, yaw: i }); for (let i = 0; i < 8; i++) sn(172 + i * 2, Math.sin(i * .7) * 2);
    for (let i = 0; i < 5; i++) t.add('box', 196, -3.4 + i * 1.7); for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) t.add('pot', 238 + k * 5, -3.2 + i * 1.6 + (k % 2) * .5, { v: (i + k) % 3 }); for (let i = 0; i < 3; i++) t.add('ramp', 292, lerp(-2.8, 2.8, i / 2), { hw: 1.45 }); for (const x of [-2, 0, 2]) arc(293, x, 11, 2.1, 5); for (let i = 0; i < 10; i++) sn(322 + i * 2.4, Math.sin(i * .6) * 2.4); return t.done();
  };
  class Lesson {
    constructor(sc) { this.sc = sc; this.n = 0; this.w = 0; const b = h('button.skip', { tap: () => { sc.quitTeach(); } }, T('skip')); sc.hud.el.querySelector('.gap').replaceWith(b); }
    tell(ic, a, k, t) { const key = In.usesKeys(), x = key && k ? k : In.mode === 'touch' && t ? t : a; this.sc.hud.tell(key ? null : ic, T(x)); }
    /* what has to be done next, and from where on */
    step(race, me) {
      const s = me.s, S = this.sc, H = S.hud, n = this.n, next = d => { this.n = n + 1; this.w = 0; S.k = 1; if (!d) { H.untell(); } }, slow = (k, max) => { this.w += 1 / 60; S.k = this.w * (1 / Math.max(k, .05)) < max || this.w < .02 ? k : 1; if (this.w > max * k) { S.k = 1; } };
      if (n === 0) { if (race.t > -.2) { this.tell(In.mode === 'touch' ? I.tap : I.tilt, 't1', 't1K', 't1T'); next(1); } } else if (n === 1) { if (s > 76) next(); } else if (n === 2) { if (s > 84) { this.tell(I.tap, 't2', 't2K'); next(1); } } else if (n === 3) { if (me.air) next(); else if (s > 87.6 && s < 90.6) slow(.16, 5); else if (s > 95) next(); } else if (n === 4) { if (s > 104 && !me.air && !me.tum) { this.tell(I.tap, 't2', 't2K'); next(1); } } else if (n === 5) { if (me.air) next(); else if (s > 107.6 && s < 110.6) slow(.2, 4); else if (s > 115) next(); } else if (n === 6) { if (s > 118) { H.tell(null, T('t3')); next(1); } } else if (n === 7) { if (s > 134) next(); } else if (n === 8) { if (s > 138) { if (me.energy < 1) me.energy = 1; this.tell(I.tap, 't4', 't4K'); H.dash.classList.add('look'); next(1); } } else if (n === 9) { if (me.dashT > 0) { H.dash.classList.remove('look'); next(); } else if (s < 152) slow(.3, 6); else if (s > 180) { H.dash.classList.remove('look'); next(); } }
      else if (n === 10) { if (s > 184) { H.tell(null, T('t5')); next(1); } } else if (n === 11) { if (me.item) { me.item = 'pumpkin'; this.tell(I.tap, 't6', 't6K'); H.slot.classList.add('look'); next(1); } else if (s > 225) next(); } else if (n === 12) { if (!me.item) { H.slot.classList.remove('look'); next(); } else if (s > 222 && s < 234) slow(.3, 6); else if (s > 262) { H.slot.classList.remove('look'); next(); } } else if (n === 13) { if (me.air && s > 292) { this.tell(I.tap, 't7', 't2K'); next(1); } } else if (n === 14) { if (me.trick) { next(); } else if (me.air && me.vy < 5) slow(.3, 2.4); else if (!me.air) next(); }
      else if (n === 15) { if (s > 318 && !me.air && !me.tum) { me.pow = 1; this.tell(I.tap, 't8', 't8K'); if (H.sk) H.sk.classList.add('look'); next(1); } } else if (n === 16) { if (me.sk > 0 || me.pow < .5) { if (H.sk) H.sk.classList.remove('look'); next(); } else if (s < 338) slow(.3, 6); else if (s > 356) next(); } if (this.n < 16) me.pow = 0;
    }
  }
  TT.Lesson = Lesson;
  /* the lesson first, then what the player asked for */
  TT.teach = o => TT.play({ mode: 'teach', world: 'farm', after: o });
})();
