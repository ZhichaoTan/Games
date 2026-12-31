/* The start, the same in both views: the countdown, one number every second, and what is said to a tap. The rule is TT.START in core/20-race.js: only the instant when "go" comes counts, and nothing on the screen says when to tap. Also counts for somebody who starts some seconds after the others. */
(function () {
  'use strict';
  const T = TT.T, h = TT.h, snd = (n, o) => { if (TT.Snd) TT.Snd.play(n, o); };
  /* the first few times, in whichever view, it is said how to do it */
  TT.startTip = () => { const k = TT.Store.s.sks; if ((k.go || 0) > 3) return false; k.go = (k.go || 0) + 1; return true; };
  TT.StartSign = class {
    /* cnt = where the big numbers stand, say(words, class, ms) = the calls of this view, kind = my animal */
    constructor(cnt, say, kind) { this.cnt = cnt; this.say = say; this.kind = kind; this.own = 0; cnt.after(this.low = h('div.sjud')); }
    /* a number, 0 = go */
    num(n) { clearTimeout(this.t1); this.cnt.replaceChildren(h('b' + (n ? '' : '.go'), n ? String(n) : T('go'))); if (!n) this.t1 = setTimeout(() => this.cnt.replaceChildren(), 800); }
    count(n) { this.num(n); snd('count'); TT.buzz(12); }
    go(mine) { if (mine) this.num(0); snd('go'); TT.buzz(40); }
    /* a word below the number */
    word(k, c) { const e = h('div.say.now' + (c || ''), h('span', T(k))); clearTimeout(this.t2); this.low.replaceChildren(e); this.t2 = setTimeout(() => e.remove(), 1300); }
    /* what came of my tap. off() = takes the tip about the start away, it has done its work */
    hear(e) {
      if (this.off) { this.off(); this.off = null; }
      if (e.t === 'early') { snd('early'); TT.buzz(20); this.word('mEarly', '.red'); } else if (e.t === 'ready') { snd('ready'); TT.buzz(12); } else if (e.t === 'missed') this.word(e.late ? 'mLate' : 'mSoon');
      else if (e.t === 'start') { snd('start'); snd('chili', { v: .5 }); if (TT.Snd) TT.Snd.voice(this.kind, 'happy', { v: .9 }); TT.buzz([30, 20, 50]); clearTimeout(this.t1); this.cnt.replaceChildren(); this.low.replaceChildren(); this.say(T('mPerfect'), 'gold.big.now', 2100); }
    }
    /* my own countdown while the others are off already: t = seconds from my start, below 0 before it */
    frame(t) { const n = Math.max(0, Math.ceil(-t)); if (n === this.own) return; this.own = n; if (n) this.count(n); else this.go(1); }
  };
})();
