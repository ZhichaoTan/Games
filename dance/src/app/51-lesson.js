/* Lessons by doing, one for each mode, on the real stage with the own dancer. A drawn hand (or the keys, when there is no touch) shows what to do; the notes slow down and stop until it is done; wrong taps only wiggle. No score, no failing. At the end a few bars with music.
     DN.Lesson.first(mode)  before the very first song of a mode: resolves when it is done or skipped, at once when it is known. The caller goes on (a song, a screen)
     DN.Lesson.open(mode)   again, from the guide; comes back to the screen it was opened from      DN.Lesson.has(mode)
   How it works: DN.App.perform() with a chart, a clock and an add-on of its own (G.o.lesson = 1 for other add-ons to see). The clock runs towards the next thing to do (acts) and stops there. */
(function () {
  'use strict';
  const P = DN.Play, T = DN.T, C = DN.clamp, h = (...a) => DN.UI.h(...a), MODES = ['classic', 'fall', 'bubble', 'star'];
  DN.words({ zh: { ls_name: '跟着做一遍', ls_skip: '跳过', ls_fin: '来，跟着音乐跳', ls_done: '学会了，上场', ls_again: '不急，按住再来', ls_step: '第 {0} 步，共 {1} 步',
    ls_c1: '照着箭头，一个个按', ls_c2: '白球进亮区时，点“确认”', ls_c2k: '白球进亮区时，按空格', ls_c3: '一起来：按完箭头，等白球', ls_c4: '红色箭头，按相反的方向',
    ls_f1: '方块落到亮线，点这一道', ls_f1k: '方块落到亮线，按这个键', ls_f2: '左右手换着来', ls_f3: '长条要按住，到尾巴再松', ls_f4: '两个一起落，就一起按',
    ls_b1: '外圈合拢时，点圆圈', ls_b2: '按数字，一个个点', ls_b3: '按住小球，跟着它走',
    ls_s1: '星星落进圈里，点它', ls_s1k: '星星落进圈里，按这个键', ls_s2: '左右手换着来', ls_s3: '有光带就按住', ls_s4: '光带拐弯，跟着滑过去', ls_s4k: '光带拐弯，换按旁边的键', ls_s5: '带箭头的，按住往那边滑', ls_s5k: '带箭头的，再按旁边的键' },
  en: { ls_name: 'Try it out', ls_skip: 'Skip', ls_fin: 'Now with the music', ls_done: "You've got it", ls_again: 'No rush, hold it again', ls_step: 'Step {0} of {1}',
    ls_c1: 'Type the arrows, one by one', ls_c2: 'Ball in the bright zone: tap OK', ls_c2k: 'Ball in the bright zone: press Space', ls_c3: 'Together: arrows, then the ball', ls_c4: 'Red arrows: the opposite way',
    ls_f1: 'Tap the lane as it meets the line', ls_f1k: 'Press the key as it meets the line', ls_f2: 'Left and right, in turn', ls_f3: 'Hold long ones to the tail', ls_f4: 'Two at once: use both hands',
    ls_b1: 'Tap when the ring closes', ls_b2: 'Follow the numbers', ls_b3: 'Hold the ball and go with it',
    ls_s1: 'Tap as the star lands', ls_s1k: 'Press the key as the star lands', ls_s2: 'Left and right, in turn', ls_s3: 'Hold the ribbon', ls_s4: 'It bends: slide along', ls_s4k: 'It bends: press the next key', ls_s5: 'With an arrow: press and swipe', ls_s5k: 'With an arrow: add the next key' } });
  const WIN = [.17, .22, .27, .3], SOON = .45, bar = b => Math.ceil(b / 4) * 4;
  /* ---- the four little charts, in beats. steps: words and the numbers of the notes they are about; F = the beat where the music comes in ---- */
  const row = (s, a, keys, rev) => ({ show: s, at: a, keys, rev: rev || keys.map(() => 0), n: keys.length }), n = (at, o, end) => Object.assign({ at }, o, end ? { end } : null), L = l => ({ lane: l });
  const PLAN = {
    classic(full) { const N = [row(2, 7, [0, 2, 3]), row(8, 11, [1, 1, 2]), row(12, 15, [0, 3, 0, 3])], S = [['c1', 0, 'type'], ['c2', 0, 'ok'], ['c3', 1], ['c3', 2]]; if (full) { N.push(row(16, 23, [0, 3, 2], [0, 1, 0])); S.push(['c4', 3]); } const F = full ? 28 : 20; N.push(row(F + .5, F + 3, [0, 3]), row(F + 4.5, F + 7, [2, 2, 1]), Object.assign(row(F + 8.5, F + 11, [0, 2, 3]), { fin: true })); return { N, S, F }; },
    fall() { const F = 24, N = [n(5, L(1)), n(7.5, L(2)), n(9.5, L(0)), n(11.5, L(3)), n(14.5, L(1), 17), n(20, L(1)), n(20, L(2))], S = [['f1', 0], ['f2', 1], ['f2', 2], ['f2', 3], ['f3', 4], ['f4', 5], ['f4', 6]]; [1, 2, 0, 3, 1, 2].forEach((l, i) => N.push(n(F + i * 2, L(l)))); N.push(n(F + 12, L(1), F + 14), n(F + 16, L(1)), n(F + 16, L(2))); return { N, S, F, pre: 2.1 }; },
    bubble(full, wide) { const F = 24, at = wide ? [[.5, .56], [.2, .5], [.5, .72], [.8, .5]] : [[.5, .46], [.24, .3], [.5, .52], [.76, .74]], N = [n(5, { x: at[0][0], y: at[0][1], n: 1, g: 0 })]; [8.5, 10, 11.5].forEach((b, i) => N.push(n(b, { x: at[i + 1][0], y: at[i + 1][1], n: i + 1, g: 1 })));
      const arc = (x0, x1, y0, b) => Array.from({ length: 13 }, (_, i) => [x0 + (x1 - x0) * i / 12, y0 - b * Math.sin(i / 12 * Math.PI)]), sl = (t, e, p, g, k) => n(t, { x: p[0][0], y: p[0][1], path: p, n: k, g }, e); N.push(sl(14.5, 17.5, arc(.2, .8, wide ? .72 : .58, wide ? .3 : .16), 2, 1));
      const Q = wide ? [[.22, .5], [.78, .5], [.36, .74], [.64, .74], [.5, .42]] : [[.24, .36], [.76, .36], [.24, .62], [.76, .62], [.5, .8]]; Q.forEach((p, i) => N.push(n(F + i * 2, { x: p[0], y: p[1], n: i + 1, g: 3 }))); N.push(sl(F + 11, F + 14, arc(.76, .26, wide ? .7 : .5, .14), 0, 1), n(F + 16, { x: .5, y: .72, n: 2, g: 0 })); return { N, S: [['b1', 0], ['b2', 1], ['b2', 2], ['b2', 3], ['b3', 4]], F, pre: 1.8 }; },
    star() { const F = 28, N = [n(5, L(2)), n(7.5, L(1)), n(9, L(3)), n(11.5, L(1), 13.5), n(16, { lane: 2, way: [[16, 2], [18, 3]] }, 19.5), n(22, { lane: 2, dir: 1 }), n(24, { lane: 2, dir: -1 })], S = [['s1', 0], ['s2', 1], ['s2', 2], ['s3', 3], ['s4', 4], ['s5', 5], ['s5', 6]]; [2, 1, 3, 0, 4].forEach((l, i) => N.push(n(F + i * 2, L(l)))); N.push(n(F + 10, { lane: 1, way: [[F + 10, 1], [F + 12, 2]] }, F + 13), n(F + 16, L(2))); return { N, S, F, pre: 2 }; }
  };
  const chart = (G, aspect) => {
    const s = G.song, spb = 60 / s.bpm, mode = G.mode, a = C(aspect || 1, .5, 3), wide = Math.max(1, a) >= 1.35, p = PLAN[mode](G.o.full, wide), c = { mode, lv: 0, song: s, mod: {}, spb, plan: p };
    const N = p.N.map((q, i) => { const o = Object.assign({}, q, { i, at: q.at * spb }); if (q.show !== undefined) o.show = q.show * spb; if (q.end) o.end = q.end * spb; if (q.way) o.way = q.way.map(w => ({ at: w[0] * spb, lane: w[1] })); if (mode === 'classic') o.fin = !!q.fin; return o; });
    if (mode === 'star') N.forEach((x, i) => { const y = N[i + 1]; if (y && y.at === x.at) { x.two = i + 1; y.two = i; } }); if (mode === 'classic') { c.rounds = N; c.total = N.length; } else { c.notes = N; c.total = N.reduce((t, q) => t + DN.Chart.parts(q), 0); c.pre = p.pre; } if (mode === 'bubble') { const R = .122; Object.assign(c, { sx: Math.max(1, a), sy: Math.max(1, 1 / a), aspect: a, r: R, hit: R * 1.8, ball: R * 2.1 }); } return c;
  };
  /* ---- the hand and the keys, drawn once ---- */
  const hand = s => P.Art.spr(s * 1.9, s * 2.1, g => {       // the tip of the finger is the origin of the picture's middle
    const ink = P.INK, W = s, body = () => { g.beginPath(); g.moveTo(-.115 * W, .1 * W); g.bezierCurveTo(-.115 * W, -.045 * W, .115 * W, -.045 * W, .115 * W, .1 * W); g.lineTo(.12 * W, .4 * W); g.bezierCurveTo(.2 * W, .31 * W, .33 * W, .34 * W, .335 * W, .44 * W); g.bezierCurveTo(.42 * W, .37 * W, .52 * W, .42 * W, .51 * W, .52 * W); g.bezierCurveTo(.6 * W, .47 * W, .68 * W, .54 * W, .655 * W, .66 * W); g.lineTo(.6 * W, .86 * W); g.lineTo(.04 * W, .9 * W); g.bezierCurveTo(-.1 * W, .78 * W, -.24 * W, .66 * W, -.33 * W, .55 * W); g.bezierCurveTo(-.36 * W, .44 * W, -.22 * W, .41 * W, -.115 * W, .52 * W); g.closePath(); };
    g.rotate(-.32); g.lineJoin = g.lineCap = 'round'; g.save(); g.shadowColor = 'rgba(4,2,18,.55)'; g.shadowBlur = .1 * W * P.Art.dpr; g.shadowOffsetY = .05 * W * P.Art.dpr; body(); g.fillStyle = g.strokeStyle = ink; g.lineWidth = .11 * W; g.fill(); g.stroke(); g.restore();
    /* the cuff */
    P.Art.poly(g, [[-.02 * W, .86 * W], [.66 * W, .82 * W], [.69 * W, 1 * W], [0, 1.05 * W]], .05 * W); g.strokeStyle = ink; g.lineWidth = .11 * W; g.stroke(); let q = g.createLinearGradient(0, 0, .7 * W, 0); q.addColorStop(0, '#ff3d8b'); q.addColorStop(1, '#ff8fbd'); g.fillStyle = q; g.fill();
    q = g.createLinearGradient(-.2 * W, 0, .6 * W, .8 * W); q.addColorStop(0, '#ffffff'); q.addColorStop(.55, '#fdf6ff'); q.addColorStop(1, '#cfc3f5'); body(); g.fillStyle = q; g.fill();
    g.strokeStyle = 'rgba(70,52,130,.55)'; g.lineWidth = .028 * W; for (const [x, y] of [[.125, .42], [.335, .47], [.51, .55]]) { g.beginPath(); g.moveTo(x * W, y * W); g.quadraticCurveTo((x + .015) * W, (y + .08) * W, (x - .005) * W, (y + .15) * W); g.stroke(); }
    g.fillStyle = 'rgba(255,61,139,.28)'; g.beginPath(); g.ellipse(-.02 * W, .06 * W, .055 * W, .04 * W, 0, 0, 7); g.fill(); });
  const cap = (s, txt, dir) => { const w = txt && txt.length > 1 ? s * 1.9 : s, A = P.Art; return A.spr(w + 24, s + 28, g => { const r = s * .2, box = (x, y, w, h) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }; g.save(); g.shadowColor = 'rgba(255,61,139,.85)'; g.shadowBlur = 12 * A.dpr; box(-w / 2, -s / 2, w, s + 5); g.fillStyle = P.INK; g.fill(); g.restore(); box(-w / 2 + 2, -s / 2 + 2, w - 4, s + 1); g.fillStyle = '#a99be0'; g.fill(); box(-w / 2 + 2, -s / 2 + 2, w - 4, s - 5); const q = g.createLinearGradient(0, -s / 2, 0, s / 2); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#e3dbff'); g.fillStyle = q; g.fill(); if (dir !== undefined) A.arrow(g, dir, s * .52, P.INK); else { g.fillStyle = P.INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + Math.round(s * (txt.length > 1 ? .42 : .54)) + 'px ' + (txt.length > 1 ? A.font : A.num); g.fillText(txt, 0, -s * .02); } }); };
  const FK = ['D', 'F', 'J', 'K'], SK = ['D', 'F', '', 'J', 'K'];

  class Lesson {
    constructor(G) { this.G = G; G.el.classList.add('lsn'); this.n = 0; this.t = 0; this.say = ''; this.skip = h('button.ls-skip', { type: 'button' }, h('span', T('ls_skip'))); this.txt = h('b', { 'aria-live': 'polite' }, ''); this.dots = h('i.ls-dots', { role: 'img' }); this.box = h('div.ls-box', h('div.ls-in', this.txt, this.dots)); G.el.append(this.box, this.skip); this.skip.addEventListener('click', () => { P.sfx('ui'); G.leave({ quit: true, skip: 1 }); });
      this.song = false; if (DN.Audio && DN.Audio.load) Promise.resolve().then(() => DN.Audio.load(G.song.from || G.song.id)).then(() => { this.song = true; }, () => { }); }
    get key() { return !this.G.touch; }
    /* a fresh start, also after "start over" */
    rules() {
      const G = this.G, J = G.judge, me = this, spb = this.spb = G.spb; this.plan = G.chart.plan; this.F = this.plan.F * spb; J.win = WIN; J.gain = 0; this.t = .01; this.rate = 1; this.wait = 0; this.live = 0; this.late = 0; this.wig = 9; this.shown = 0; this.beat = -1; this.now = 0; this.sb = 0; G.sbeat = 0; this.hand = null; this.ghost = 0; this.act0 = null; this.over = 0; this.lost = {};
      this.acts = []; const K = G.chart.rounds; for (const [w, i, k] of this.plan.S) { if (K) { const r = K[i], hang = w === 'c1' || w === 'c4' ? r.show + .5 * spb : r.at - 1.1 * spb; if (k !== 'ok') this.acts.push({ w, i, k: 'type', from: r.show, at: hang }); if (k !== 'type') this.acts.push({ w: w === 'c1' ? 'c2' : w, i, k: 'ok', from: r.at - SOON, at: r.at }); } else { const q = G.chart.notes[i]; this.acts.push({ w, i, k: 'hit', n: q, from: q.at - SOON, at: q.at }); } } this.cur = 0; this.words = [...new Set(this.acts.map(a => a.w))]; this.dots.replaceChildren(...this.words.concat('fin').map(() => h('u'))); this.put('');
      /* what the hands do comes through here: only the right thing gets on to the referee, and it is always in time */
      G.press = (k, t) => { if (me.live) return J2().press(k, t); if (G.mode === 'classic') me.type(k); else if (G.mode === 'fall') me.lane(k); else me.down('k' + k, k, 0); }; G.release = (k, t) => { const j = J2(); if (me.live) return j.release(k, t); if (G.mode === 'star') return me.up('k' + k); j.release(k, me.t); };
      G.jdown = (id, x, y, t) => me.live ? J2().down(id, x, y, t) : me.down(id, x, y); G.jmove = (id, x, y, t) => J2().move(id, x, y, me.live ? t : me.t); G.jup = (id, t) => me.live ? J2().up(id, t) : me.up(id); const J2 = () => G.judge;
    }
    begin() { this.G.hud.hint(''); this.sayFor(); }
    clock() { return this.live === 2 ? this.heard() : this.t; }
    heard() { const t = DN.Audio.time() - this.z; return isFinite(t) ? t : this.t; }
    /* ---- the right thing? ---- */
    get act() { return this.acts[this.cur]; }
    wrong() { if (this.wig > .3) { this.wig = 0; P.sfx('wrong', { vol: .22 }); this.box.classList.remove('wig'); void this.box.offsetWidth; this.box.classList.add('wig'); } }
    type(k) { const a = this.act, J = this.G.judge, s = J.state; if (!a) return; const r = this.G.chart.rounds[a.i]; if (a.k === 'type') { if (this.t < r.show || s.round !== a.i) return; if (k === DN.Chart.need(r, s.typed)) J.press(k, this.t); else this.wrong(); if (s.ready) this.next(a); } else if (k === 'ok') { if (r.at - this.t < SOON) J.press('ok', r.at); else this.wrong(); } else this.wrong(); }
    due(f) { for (let i = this.cur; i < this.acts.length; i++) { const a = this.acts[i]; if (a.at - this.t > SOON) break; if (!a.done && f(a.n)) return a; } return null; }
    lane(k) { const J = this.G.judge; if (J.lanes[k].slip >= 0) return J.press(k, this.t); const a = this.due(n => n.lane === k); if (a) J.press(k, a.at); else this.wrong(); }
    down(id, x, y) {
      const G = this.G, J = G.judge, c = G.chart, star = G.mode === 'star', run = this.run(); if (run && run.end) { J.down(id, x, y, this.t); if (!this.onIt(run)) this.wrong(); return; }
      const m = star && J.arm.find(a => !a.done); if (m) { const n = J.items[m.i]; if (id[0] === 'k' && Math.abs(x - n.lane - n.dir) < .5) return J.press(x, this.t); if (Math.abs(x - n.lane) > .8) return this.wrong(); m.id = id; m.x = x; J.up(id, this.t); J.fing.push({ id, x, auto: -1, x0: x, hx: x, ht: this.t }); return; }
      const a = this.due(n => star ? Math.abs(x - n.lane) <= .8 : Math.hypot((n.x - x) * c.sx, (n.y - y) * c.sy) <= c.hit * 1.3); if (!a) return this.wrong(); J.down(id, star ? C(x, a.n.lane - .5, a.n.lane + .5) : a.n.x, star ? 0 : a.n.y, a.at); J.move(id, x, y, a.at);
    }
    up(id) { const J = this.G.judge, m = this.G.mode === 'star' && J.arm.find(a => !a.done && a.id === id); if (m) { if (id[0] === 'k') return; const q = J.fing.findIndex(f => f.id === id); if (q >= 0) J.fing.splice(q, 1); m.id = '-'; this.wrong(); return; } J.up(id, this.t); }
    /* a long note that is running, and whether the finger is where it should be */
    run() { const J = this.G.judge; return J.live && J.live.length ? J.items[J.live[0].i] : null; }
    laneNow(q) { let l = q.lane; for (const w of q.way || []) if (this.t >= w.at - 1e-6) l = w.lane; return l; }
    onIt(q) { const J = this.G.judge, m = this.G.mode; if (m === 'fall') return J.lanes[q.lane].hold === q.i; if (m === 'bubble') return J.near(q, this.t); const l = this.laneNow(q); return J.fing.some(f => f.auto === q.i || Math.abs(f.x - l) <= .64); }
    next(a) { a.done = 1; while (this.act && this.act.done) this.cur++; const b = this.act; if (!b || b.w !== a.w) this.shown = -.45; }
    ev(e) { if (e.type === 'judge' && !e.long && !e.bend) { const a = this.acts.find(a => !a.done && a.i === e.i && a.k !== 'type'); if (a) this.next(a); if (this.live) { this.ghost = e.j === 'miss' ? 2 : Math.max(0, this.ghost - 1); } } }
    /* ---- time ---- */
    step(dt) {
      if (this.G.fxEnd && !this.over) { this.over = 1; this.put(T('ls_done')); this.box.classList.add('good'); this.dots.childNodes.forEach(u => { u.className = 'on'; }); this.G.modeAll('win'); this.G.vfx('win', this.G.me, {}); P.sfx('cheer', { vol: .7 }); } if (!dt || this.over) { if (this.over) this.walk(dt); return; }
      this.now += dt; this.wig += dt; if (this.shown < 0) { this.shown += dt; if (this.shown >= 0) this.sayFor(); }
      if (this.live) { if (this.live === 2) { const t = this.heard(); if (t > this.t + 1e-5) this.late = 0; else if ((this.late += dt) > .8 && t < this.F - .2 || t < this.t - 1 && this.late > -1) this.live = 1;   // no sound, or a sound clock that jumps back: the own clock goes on
        if (this.live === 2) this.t = t; } if (this.live === 1) this.t += dt; this.walk(dt); if (this.t < this.F) { const b = (this.F - this.t) / this.spb, k = Math.ceil(b), fx = this.G.fx; if (k <= 3 && this.live) { fx.count = k; fx.cb = k - b; } if (k !== this.k && k <= 3) { this.k = k; P.sfx('count', { vol: .7 }); } } else if (this.k) { this.k = 0; this.G.fx.count = -1; } return; }
      const a = this.act, q = this.run(), J = this.G.judge; let lim = a ? a.at : Infinity; if (q && this.t < q.end - .12 && !this.onIt(q)) lim = this.t; if (J.arm && J.arm.some(m => !m.done)) lim = this.t; const d = lim - this.t, r = d >= .5 ? 1 : Math.max(.08, d / .5); this.rate = d <= 0 ? 0 : r < this.rate ? r : Math.min(r, this.rate + dt * 5); let t = Math.min(lim, this.t + dt * this.rate); if (lim - t < .005) t = lim; this.wait = t === lim ? this.wait + dt : 0; if (t < this.t) t = this.t; this.t = t;
      const b = Math.floor(t / this.spb + 1e-6); if (b > this.beat) { this.beat = b; if (b > 0) P.sfx(b % 2 ? 'clap' : 'tap', { vol: b % 2 ? .16 : .5, rate: b % 2 ? 1 : .6 }); }
      this.walk(dt); if (!a && !q && t >= this.F - 4 * this.spb) this.music();
    }
    /* the dancers' own beat: slower while the notes wait, in step with the song at the end */
    walk(dt) { const G = this.G, v = dt / this.spb; if (this.live && !this.over) { const b = this.t / this.spb; if (this.off === undefined) { const want = Math.round((this.sb - b) / 8) * 8; this.gap = this.sb - b - want; this.off = want; } this.gap *= Math.max(0, 1 - dt * 1.1); this.sb = Math.max(this.sb, b + this.off + this.gap); } else { this.off = undefined; this.sb += v * (this.over ? 1 : Math.max(.45, this.rate)); } G.sbeat = this.sb; }
    /* the last bars: with the chorus of a song when it is there, otherwise with claps */
    music() { const A = DN.Audio, s = this.G.song; this.live = 1; this.put(T('ls_fin')); this.mark('fin'); if (this.song && A && A.start) try { const c = s.cho * this.spb; this.z = c - this.F; A.start(s.from || s.id, { from: c, lead: this.F - this.t }); this.live = 2; this.late = 0; } catch (e) { console.error(e); } }
    pause(on) { if (!this.live || this.over) return; const A = DN.Audio; if (this.live === 2) { if (on) A.pause(); else { A.resume(this.lead()); this.late = -9; } } else if (!on) this.t = this.G.hold - this.lead(); }
    lead() { return Math.max(3, Math.ceil(1.6 / this.spb)) * this.spb; }
    /* ---- words ---- */
    sayFor() { const a = this.act; if (!a) return; const W = DN.WORDS[DN.lang], k = 'ls_' + a.w; this.put(T(this.key && W[k + 'k'] ? k + 'k' : k)); this.mark(a.w); }
    put(s) { if (this.say === s) return; this.say = s; this.txt.textContent = s; const c = this.box.classList; c.remove('on', 'good'); if (s) { void this.box.offsetWidth; c.add('on'); } }
    mark(w) { const L = this.words.concat('fin'), k = L.indexOf(w); this.dots.childNodes.forEach((u, i) => { u.className = i < k ? 'on' : i === k ? 'now' : ''; }); this.dots.setAttribute('aria-label', T('ls_step', k + 1, L.length)); }
    /* ---- the picture ---- */
    /* sideways the button to skip stands where the combo would be, and the words of the lesson where the stars come out */
    size(L) { if (L.combo.side === 2) L.combo = { x: L.sf.l + 14, y: L.sf.t + (L.big ? 110 : 82), side: 1 }; if (L.mode === 'star' && L.flat) L.top += 14;
      this.box.style.left = Math.round(L.up || L.mode === 'fall' || L.mode === 'star' ? L.cx : L.mode === 'bubble' ? L.field.x + L.field.w / 2 : L.cx) + 'px'; if (this.acts && this.G.judge && this.say) { if (this.live) this.put(T('ls_fin')); else if (this.shown >= 0) this.sayFor(); } }
    art() { const L = this.G.L, d = this.G.dpr, k = [d, L.W, L.H, L.touch, P.Art.ready].join(); if (k !== this.ak && P.Art.ready !== false) { this.ak = k; const s = C(Math.min(L.W, L.H) * .2, 62, 112); P.Art.dpr = d; this.S = { hand: hand(s), s, ring: P.Art.spr(140, 140, g => { g.beginPath(); g.arc(0, 0, 58, 0, 7); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); }), glow: P.Art.glow(60, '#ffe14a', .75), caps: {} }; } return this.S; }
    capOf(t, dir) { const S = this.S, k = t + dir; return S.caps[k] || (S.caps[k] = cap(C(S.s * .56, 44, 62), t, dir)); }
    /* where to point: { x, y, key, dir, hold, sx: way of a swipe } */
    aim() {
      const G = this.G, L = G.L, J = G.judge, o = this.o || (this.o = {}); o.next = 0; o.x = o.y = o.sx = 0; o.hold = 0; o.t = ''; o.dir = undefined; const q = this.run(), LX = l => G.mode === 'fall' ? L.cx + (l - 1.5) * L.lw : L.cx + (l - 2) * L.gap, low = Math.min(L.line + (L.H - L.line) * .5 + (L.nh || 0) * .1, L.line + 96), pt = l => { if (this.key) { o.x = LX(l); o.y = G.mode === 'fall' ? low : L.line + L.r * 2; o.t = G.mode === 'fall' ? FK[l] : SK[l] || T('pl_space'); } else { o.x = LX(l); o.y = L.line; } };
      if (!this.live && q && !this.onIt(q)) { o.hold = 1; if (G.mode === 'bubble') { const p = G.M.pos(q, this.t); o.x = p.x; o.y = p.y; } else pt(this.laneNow(q)); return o; } if (q && !this.live) return null;
      const m = J.arm && J.arm.find(m => !m.done); if (m && !this.live) { const n = J.items[m.i]; if (this.key) pt(n.lane + n.dir); else { pt(n.lane); o.sx = n.dir * L.gap * .8; } return o; }
      let i = -1, at = 0; if (!this.live) { const a = this.act; if (!a || a.at - this.t > 1.1) return null; i = a.i; at = a.at; if (a.k === 'type') { const r = G.chart.rounds[i]; if (this.t < r.show + .1) return null; } } else return null;
      if (G.mode === 'classic') { const r = G.chart.rounds[i], k = J.state.typed; if (this.act.k === 'type') { if (k >= r.n) return null; const d = DN.Chart.need(r, k); if (this.key) { const p = G.M.at(k, r.n); o.x = p.x; o.y = p.y - L.key * 1.16; o.dir = d; } else { o.x = L.pad.x + [-1, 0, 0, 1][d] * L.pad.s * .3; o.y = L.pad.y + [0, 1, -1, 0][d] * L.pad.s * .3; } } else if (this.key) { o.x = L.bar.x + L.bar.w * .25; o.y = L.bar.y + L.bar.h * .5 + 24; o.t = T('pl_space'); } else { o.x = L.ok.x + L.ok.d * .14; o.y = L.ok.y + L.ok.d * .2; } return o; }
      const n = G.chart.notes[i]; if (G.mode === 'bubble') { const p = G.M.pos(n, 0); o.x = p.x; o.y = p.y; } else { pt(n.lane); if (n.dir && !this.key) o.sx = n.dir * L.gap * .8; if (n.dir && this.key) o.next = n.lane + n.dir + 1; } o.hold = n.end ? 1 : 0; if (n.end) o.x += 0; o.i = i; o.at = at; return o;
    }
    draw(g) {
      const G = this.G; if (this.over || G.frozen) return; const S = this.art(), a = S && this.aim(); this.al = C((this.al || 0) + (a ? .09 : -.14), 0, 1); if (!a || !S) return; const A = P.Art, u = (this.now * 1.15) % 1, dn = a.hold ? 1 : u < .3 ? DN.smooth(u / .3) : u < .55 ? 1 : 1 - DN.smooth((u - .55) / .3), rg = a.hold ? (this.now * 1.4) % 1 : C((u - .3) / .5, 0, 1); 
      const many = G.mode === 'fall' && this.act && this.acts[this.cur + 1] && this.acts[this.cur + 1].at === this.act.at && !this.act.done; for (let k = 0; k < (many ? 2 : 1); k++) {
        let x = a.x, y = a.y, t = a.t; if (k) { const l = this.acts[this.cur + 1].n.lane; x = G.L.cx + (l - 1.5) * G.L.lw; t = this.key ? FK[l] : ''; } if (a.sx) { const v = C((u - .3) / .32, 0, 1); x += a.sx * DN.smooth(v); }
        g.globalAlpha = this.al * .9 * (1 - rg); g.globalCompositeOperation = 'lighter'; A.put(g, S.glow, x, y, S.s / 60 * (.6 + .5 * rg)); g.globalCompositeOperation = 'source-over'; if (rg > 0) A.put(g, S.ring, x, y, S.s / 120 * (.45 + .75 * rg)); g.globalAlpha = this.al;
        if (this.key && G.mode !== 'bubble') { A.put(g, this.capOf(t, a.dir), x, y + 4 * dn, 1.06 - .1 * dn); if (a.next) { const v = u > .3 && u < .75 ? 1 : 0; g.globalAlpha = this.al * (.6 + .4 * v); A.put(g, this.capOf(SK[a.next - 1] || T('pl_space')), G.L.cx + (a.next - 3) * G.L.gap, y + 4 * v, .92 - .06 * v); } } else { const o = (1 - dn) * S.s * .16, mir = x > G.L.W - S.s * .75, low = y > G.L.H - S.s * .85; if (low) { g.save(); g.translate(x, y); if (mir) g.scale(-1, 1); g.rotate(-1.05); A.put(g, S.hand, o * .7, o, 1.06 - .06 * dn); g.restore(); } else if (mir) { g.save(); g.translate(x, 0); g.scale(-1, 1); A.put(g, S.hand, o * .7, y + o, 1.06 - .06 * dn); g.restore(); } else A.put(g, S.hand, x + o * .7, y + o, 1.06 - .06 * dn); }
      } g.globalAlpha = 1;
    }
    leave() { this.G.sbeat = undefined; }
  }
  P.addons = P.addons || []; P.addons.push(G => { if (!G.o.lesson) return null; const l = G.lesson = new Lesson(G); return { rules: () => l.rules(), begin: () => l.begin(), ev: e => l.ev(e), step: dt => l.step(dt), size: L => l.size(L), over: g => l.draw(g), pause: on => l.pause(on), leave: () => l.leave() }; });

  /* the song of the lessons: slow, its chorus comes at the end. The dance for it is made before it starts, so it is only as long as somebody may take (about a quarter of an hour) */
  const song = mode => { const L = DN.SONGS, s = L.find(s => s.id === 'heat') || L[0], c = s.secs.find(q => q.kind === 'chorus') || s.secs[0]; return Object.assign({}, s, { id: 'lesson', from: s.id, cho: c.at, name: DN.WORDS.zh.ls_name ? { zh: DN.WORDS.zh.ls_name, en: DN.WORDS.en.ls_name } : s.name, style: { zh: DN.WORDS.zh['m_' + mode] || '', en: DN.WORDS.en['m_' + mode] || '' }, beats: 1536, secs: [{ at: 0, n: 32, kind: 'verse', e: .55 }, { at: 32, n: 1504, kind: 'chorus', e: .85 }] }); };
  let busy = null; const play = (mode, full, extra) => { if (busy) return busy; const App = DN.App, s = song(mode), St = DN.Store; let G = null; busy = (async () => { let res = null; try { res = await App.perform(s, Object.assign({ mode, lv: 0, cast: App.cast ? App.cast({ seed: 'lesson' }) : [{ me: true }], scene: App.sceneId || s.scene, chart: (g, a) => { G = g; return chart(g, a); }, clock: () => G && G.lesson ? G.lesson.clock() : 0, silent: 1, tail: 2.3, lesson: 1, full: full ? 1 : 0, assist: false, seed: 'lesson' }, extra)); } catch (e) { console.error(e); } if (St && (!res || !res.error)) { St.s.seen['l' + mode] = 1; St.s.seen['h' + mode] = 1; St.save(); } busy = null; return res && !res.quit ? 'done' : 'skip'; })(); return busy; };
  DN.Lesson = { MODES, chart, song, has: m => MODES.includes(m) && !!DN.App && !!DN.App.perform,
    /* people who know the mode already (they have seen the old guide or played it) are not stopped */
    knows: m => { const s = DN.Store && DN.Store.s; return !!s && (!!s.seen['l' + m] || !!s.seen['h' + m] || Object.keys(s.best).some(k => k.split(':')[1] === m)); },
    first: m => !DN.Lesson.has(m) || DN.Lesson.knows(m) || DN.App.playing ? Promise.resolve('known') : play(m, false),
    open: async m => { if (!DN.Lesson.has(m) || DN.App.playing) return 'no'; const App = DN.App, cur = App.cur, data = App.data, r = await play(m, true); if (App.go && !App.playing) App.go(App.screens[cur] ? cur : 'home', Object.assign({}, data, { back: 1 })); return r; }, play };
})();
