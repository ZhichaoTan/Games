/* The start, the same in both views: a ring closes around the countdown, and a tap while it is there gives a flying start (the rules are in core/20-race.js and core/54-flatstart.js). Also counts for somebody who starts some seconds after the others. */
(function () {
  'use strict';
  const { START } = TT, h = TT.h;
  TT.StartCue = class {
    /* num(n) shows a number of the countdown, 0 = go */
    constructor(host, num) { this.num = num; this.el = h('div.rdy', h('i')); this.c = ''; this.n = -1; host.append(this.el); }
    /* t = seconds to the own start, below 0 before it. tap = when the tap came. late: the others are off already */
    frame(t, tap, late) {
      if (this.end) return; if (late && t < 0) { const n = Math.ceil(-t); if (n !== this.n) { this.n = n; this.num(n); if (TT.Snd) TT.Snd.play('count'); } } else if (t >= 0 && this.n > 0) { this.n = 0; this.num(0); if (TT.Snd) TT.Snd.play('go'); }
      const c = t >= .4 ? 'end' : t < START.EARLY || tap < START.EARLY ? '' : tap !== undefined ? 'hit' : t >= 0 ? '' : t < START.GOOD ? 'on' : 'on gold'; if (c === 'end') { this.end = 1; this.el.remove(); return; } if (c !== this.c) { this.c = c; this.el.className = 'rdy ' + c; } if (c[0] === 'o') this.el.firstChild.style.transform = `scale(${(1 + .8 * t / START.EARLY).toFixed(3)})`;
    }
  };
})();
