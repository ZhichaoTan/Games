/* The referee: new DN.Judge(chart, { onEvent, assist, fail }) takes presses with their time in the song and says how good they were.
   Score: a run of nothing but PERFECT gives exactly 1,000,000 in every mode (90 % for the judgements, 10 % for the combo), and on top of it comes the bonus:
   the chain of PERFECTs (classic +5 % for each one from the second, the others +5 % for every ten; at most +50 %) and fever (double points). */
(function () {
  'use strict';
  const DN = globalThis.DN, J = ['perfect', 'great', 'good', 'bad', 'miss'], PTS = [1, .7, .4, .15, 0], ACC = [1, .8, .5, .2, 0], HEAT = [1, .6, .25, -.5, -1];
  const WIN = [[.055, .1, .14, .18], [.05, .09, .13, .17], [.045, .085, .12, .16]], EASY = [.075, .125, .165, .2], LATE = .04, SLIP = .2, ROUND = .22,
    /* the quick modes are kinder than classic, where only one press in a bar has to be exact; in bubble the hand has to aim as well */
    OF = { fall: [[.065, .115, .155, .19], [.055, .1, .14, .18], [.045, .085, .12, .16]], bubble: [[.075, .13, .17, .21], [.07, .12, .16, .2], [.06, .105, .145, .185]], star: [[.07, .12, .16, .2], [.06, .105, .145, .185], [.048, .088, .125, .165]] };   // SLIP: a finger that lost a long note may come back within this time. ROUND: following a slide this much ahead or behind is right. LATE: a miss is called this much after the last window, so that a touch reported a little late still counts
  DN.JUDGE = J; DN.WINDOWS = WIN; DN.windows = (mode, lv) => (OF[mode] || WIN)[lv]; DN.GRADES = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D'];
  DN.grade = (acc, full) => acc >= .97 && full ? 'SSS' : acc >= .94 ? 'SS' : acc >= .88 ? 'S' : acc >= .78 ? 'A' : acc >= .65 ? 'B' : acc >= .5 ? 'C' : 'D';

  DN.Judge = class {
    constructor(chart, o) {
      o = o || {}; this.chart = chart; this.onEvent = o.onEvent || null; this.win = DN.windows(chart.mode, chart.lv); if (o.assist) this.win = this.win.map((v, i) => Math.max(v, EASY[i])); this.canFail = !!o.fail && !o.assist; this.reach = o.assist ? 1.2 : 1;
      this.classic = chart.mode === 'classic'; const it = this.items = this.classic ? chart.rounds : chart.notes, N = chart.total;
      this.st = new Uint8Array(it.length);              // per note or round: 0 waiting, 1 its long part is running, 2 hit, 3 missed
      this.on = new Uint8Array(it.length);              // long notes: 1 while they are held / the finger is on the ball
      this.j = new Int8Array(it.length).fill(-1);       // the judgement (0..4) of the start
      let W = 0, WC = 0, n = 0; const K = this.K = Math.min(30, Math.max(4, Math.round(N / 5))), w = this.w = it.map(x => this.classic ? x.n * (x.fin ? 1.5 : 1) : 1);
      it.forEach((x, i) => { for (let k = DN.Chart.parts(x); k; k--) { W += w[i]; WC += w[i] * Math.min(1, ++n / K); } }); this.W = W || 1; this.WC = WC || 1;
      this.t = -1e9; this.miss = 0; this.live = []; this.fing = []; this.arm = []; this.star = chart.mode === 'star'; this.raw = 0; this.ac = 0; this.trackT = -1e9; this.gain = 1 / Math.max(6, N * .11); this.hurt = this.classic ? .125 : .05;
      this.feverLen = (chart.song.bpm >= 110 ? 16 : 8) * 60 / chart.song.bpm;
      this.lanes = chart.mode === 'fall' ? [0, 1, 2, 3].map(l => ({ a: it.filter(x => x.lane === l), p: 0, hold: -1, slip: -1 })) : null;
      this.state = { score: 0, combo: 0, best: 0, px: 0, bestPx: 0, counts: { perfect: 0, great: 0, good: 0, bad: 0, miss: 0 }, judged: 0, total: N, acc: 1, life: 1, dead: false, heat: 0, fever: false, feverEnd: 0, fevers: 0, mult: 1, last: '',
        round: -1, typed: 0, ready: false, wrong: 0, fins: 0, finPerfect: 0, ended: false };
    }
    emit(e) { if (this.onEvent) this.onEvent(e); }
    /* one judgement: k 0..4, delta = pressed too late (+) or too early (-) in seconds, long = the end of a long note */
    give(i, k, delta, long, t, bend) {                    // bend: number of the bend of a ribbon (mode star)
      const s = this.state, it = this.items[i], w = this.w[i], hit = k < 3;
      s.combo = hit ? s.combo + 1 : 0; if (s.combo > s.best) s.best = s.combo; s.px = k === 0 ? s.px + 1 : 0; if (s.px > s.bestPx) s.bestPx = s.px;
      const step = this.classic ? s.px - 1 : Math.floor(s.px / 10); s.mult = 1 + .05 * DN.clamp(step, 0, 10);
      const base = 9e5 * w / this.W * PTS[k] + 1e5 * w / this.WC * PTS[k] * Math.min(1, s.combo / this.K), was = s.score; this.raw += base * s.mult * (s.fever ? 2 : 1); s.score = Math.round(this.raw);
      s.counts[J[k]]++; s.judged++; this.ac += ACC[k]; s.acc = this.ac / s.judged; s.last = J[k];
      if (it.fin) { s.fins++; if (k === 0) s.finPerfect++; }
      if (bend) ; else if (!long) { this.j[i] = k; if (!it.end) this.st[i] = k === 4 ? 3 : 2; else if (k === 4) this.st[i] = 3; }
      else if (this.st[i] !== 3) this.st[i] = k === 4 ? 3 : 2;
      s.life = DN.clamp(s.life + (k === 4 ? -this.hurt : k === 3 ? -this.hurt / 2 : k === 0 ? this.hurt / 5 : k === 1 ? this.hurt / 8 : 0), 0, 1);
      const e = { type: 'judge', j: J[k], i, delta: delta || 0, combo: s.combo, px: s.px, add: s.score - was, score: s.score };
      if (long) e.long = true; if (it.fin) e.fin = true; if (this.classic) e.n = it.n; else if (it.lane !== undefined) { e.lane = bend ? it.way[bend].lane : long && it.way ? it.way[it.way.length - 1].lane : it.lane; if (bend) e.bend = bend; } else { const p = long ? it.path[it.path.length - 1] : null; e.x = p ? p[0] : it.x; e.y = p ? p[1] : it.y; }
      this.emit(e);
      if (!s.fever) { s.heat = DN.clamp(s.heat + HEAT[k] * this.gain, 0, 1); if (s.heat >= .999 && s.judged < s.total) { s.fever = true; s.fevers++; s.heat = 1; s.feverEnd = t + this.feverLen; this.emit({ type: 'fever', on: true }); } }
      if (s.life <= 0 && !s.dead && this.canFail) { s.dead = true; this.emit({ type: 'fail' }); }
    }
    level(d) { d = Math.abs(d) - 1e-9; const w = this.win; return d <= w[0] ? 0 : d <= w[1] ? 1 : d <= w[2] ? 2 : 3; }
    /* call it for every picture, also when nothing was pressed */
    update(t) {
      if (!(t > this.t)) return; this.t = t; const s = this.state, it = this.items, lim = this.win[3] + LATE;
      if (s.fever) { if (t >= s.feverEnd) { s.fever = false; s.heat = 0; this.emit({ type: 'fever', on: false }); } else s.heat = (s.feverEnd - t) / this.feverLen; }
      if (this.classic) {
        for (;;) {
          const i = s.round, r = i >= 0 ? it[i] : null, open = r && !this.st[i];
          if (open && t > r.at + lim) { this.give(i, 4, t - r.at, false, r.at + lim); continue; }
          const n = it[i + 1]; if (n && t >= n.show) { if (open) this.give(i, 4, t - r.at, false, n.show); s.round = i + 1; s.typed = 0; s.ready = false; this.emit({ type: 'round', i: i + 1 }); continue; }
          break;
        }
      } else {
        if (this.star) DN.StarRules.update(this, t); else if (this.live.length) this.holds(t);
        while (this.miss < it.length && t > it[this.miss].at + lim) { const i = this.miss++; if (!this.st[i]) this.lost(i); } if (this.live.length) this.holds(t);
      }
      if (!s.ended && s.judged >= s.total && t > (this.last || (this.last = Math.max(0, ...it.map(n => n.end || n.at)))) + .3) { s.ended = true; if (s.fever) { s.fever = false; s.heat = 0; this.emit({ type: 'fever', on: false }); } this.emit({ type: 'end' }); }
    }
    /* a long note that was never caught counts as two misses; the ball of a slide can still be caught on the way, then the second judgement is for the part that was followed */
    lost(i) { if (this.star) return DN.StarRules.lost(this, i); const n = this.items[i], t = n.at + this.win[3]; this.give(i, 4, this.win[3], false, t); if (n.path) { this.st[i] = 1; this.live.push({ i, t, good: 0, away: 9 }); } else if (n.end) this.give(i, 4, 0, true, t); }
    /* fall, by touch: a finger on the edge of lane a means its neighbour b when only b has a note now */
    pick(a, b, t) { const L = this.lanes, w = this.win, near = (l, r) => { const q = L[l]; if (q.slip >= 0) return true; if (q.hold >= 0) return false; for (let i = q.p; i < q.a.length && q.a[i].at - t <= r; i++) if (!this.st[q.a[i].i] && t - q.a[i].at <= r) return true; return false; }; return L && b >= 0 && b < 4 && !near(a, w[3]) && near(b, w[2]) ? b : a; }
    /* a key: 0..3, or 'ok' to confirm in classic */
    press(key, t) {
      this.update(t); if (this.classic) return this.type(key, t); if (this.star) return DN.StarRules.press(this, key, t);
      const L = this.lanes && this.lanes[key]; if (!L || L.hold >= 0) return; if (L.slip >= 0) { const h = this.live.find(h => h.i === L.slip); L.hold = L.slip; L.slip = -1; h.off = 0; this.on[h.i] = 1; this.emit({ type: 'hold', i: h.i, on: true }); return; } const w = this.win; while (L.p < L.a.length && this.st[L.a[L.p].i]) L.p++;
      let n = L.a[L.p]; if (!n || Math.abs(t - n.at) > w[3]) return;
      const m = L.a[L.p + 1]; if (m && !this.st[m.i] && t - n.at > w[2] && Math.abs(t - m.at) < t - n.at && m.at - t <= w[3]) { this.lost(n.i); n = m; }   // clearly meant for the next note of the lane
      this.hit(n, t); if (n.end) { L.hold = n.i; }
    }
    hit(n, t) {
      const d = t - n.at; if (n.end) { this.st[n.i] = 1; this.on[n.i] = 1; this.live.push({ i: n.i, t: Math.max(t, n.at), good: Math.max(0, t - n.at < this.win[1] ? t - n.at : 0), away: 0 }); }
      this.give(n.i, this.level(d), d, false, t); if (n.end) this.emit({ type: 'hold', i: n.i, on: true });
    }
    release(key, t) {
      this.update(t); if (this.star) return DN.StarRules.release(this, key, t); const L = this.lanes && this.lanes[key]; if (!L || L.hold < 0) return; const i = L.hold, n = this.items[i]; L.hold = -1; if (this.st[i] !== 1) return;
      if (n.end - t <= this.win[1] + .04) return this.let(i, t, t); const h = this.live.find(h => h.i === i); L.slip = i; h.off = t; this.on[i] = 0; this.emit({ type: 'hold', i, on: false });   // too early: wait a moment, the finger may have slipped
    }
    /* a long note was let go at time `off` */
    let(i, off, t) { const n = this.items[i], early = n.end - off, w = this.win; this.finish(i, early <= w[1] + .04 ? 0 : early <= w[3] + .05 ? 1 : early <= (n.end - n.at) * .4 ? 2 : early <= (n.end - n.at) * .75 ? 3 : 4, -Math.max(0, early), t); }
    finish(i, k, d, t) { const a = this.live, q = a.findIndex(h => h.i === i); if (q >= 0) { a[q] = a[a.length - 1]; a.pop(); } this.on[i] = 0; this.st[i] = k === 4 ? 3 : 2; this.emit({ type: 'hold', i, on: false }); this.give(i, k, d, true, t); }
    holds(t) {
      if (this.star) return DN.StarRules.holds(this, t);
      for (let q = this.live.length - 1; q >= 0; q--) {
        const h = this.live[q], n = this.items[h.i];
        if (this.lanes) { if (h.off) { const e = Math.min(h.off + SLIP, n.end); if (t >= e) { const L = this.lanes[n.lane]; if (L.slip === h.i) L.slip = -1; this.let(h.i, h.off, e); } continue; } if (t >= n.end) { const L = this.lanes[n.lane]; if (L.hold === h.i) L.hold = -1; this.finish(h.i, 0, 0, n.end); } continue; }   // held to the end; letting go later costs nothing
        const to = Math.min(t, n.end); while (h.t < to - 1e-6) { const d = Math.min(.03, to - h.t); h.t += d; const near = this.near(n, h.t); if (near) { h.away = 0; h.good += d; } else { h.away += d; if (h.away <= .12) h.good += d; } const on = near || h.away <= .12 ? 1 : 0; if (on !== this.on[h.i]) { this.on[h.i] = on; this.emit({ type: 'hold', i: h.i, on: !!on }); } }
        if (t >= n.end) { const c = h.good / (n.end - n.at); this.finish(h.i, c >= .7 ? 0 : c >= .5 ? 1 : c >= .3 ? 2 : c >= .12 ? 3 : 4, 0, n.end); }
      }
    }
    /* is a finger near a place where the ball is, was a moment ago or will be in a moment? */
    near(n, t) {
      const F = this.fing; if (!F.length) return false; const c = this.chart, p = n.path, R = (c.ball * this.reach) ** 2, at = u => DN.clamp((u - n.at) / (n.end - n.at), 0, 1) * (p.length - 1), a = at(t - ROUND), b = at(t + ROUND), N = Math.max(1, Math.ceil((b - a) * 1.5));
      for (const g of F) { if (g.auto === n.i) return true; for (let j = 0; j <= N; j++) { const k = a + (b - a) * j / N, i = Math.min(p.length - 2, k | 0), f = k - i, dx = (g.x - p[i][0] - (p[i + 1][0] - p[i][0]) * f) * c.sx, dy = (g.y - p[i][1] - (p[i + 1][1] - p[i][1]) * f) * c.sy; if (dx * dx + dy * dy <= R) return true; } }
      return false;
    }
    /* bubble: fingers (id) at x, y 0..1 of the field; a mouse or a key at the place of the mouse works the same way. Returns the number of the circle that was hit, or -1 */
    down(id, x, y, t) {
      this.update(t); this.up(id, t); if (this.star) return DN.StarRules.down(this, id, x, t); this.fing.push({ id, x, y, auto: -1 }); if (this.classic || this.lanes) return -1; const c = this.chart, N = this.items, w = this.win, R = c.hit * this.reach; let a = null, b = null;
      for (let i = this.miss; i < N.length && N[i].at - t <= w[3]; i++) { if (this.st[i] || t - N[i].at > w[3]) continue; const dx = (N[i].x - x) * c.sx, dy = (N[i].y - y) * c.sy; if (dx * dx + dy * dy > R * R) continue; if (!a) a = N[i]; else { b = N[i]; break; } }
      if (!a) return -1; if (b && t - a.at > w[2] && Math.abs(t - b.at) < t - a.at) { this.lost(a.i); a = b; }
      this.hit(a, t); return a.i;
    }
    move(id, x, y, t) { this.update(t); if (this.star) return DN.StarRules.move(this, id, x, t); for (const f of this.fing) if (f.id === id) { f.x = x; f.y = y; } }
    up(id, t) { this.update(t); if (this.star) DN.StarRules.up(this, id, t); const F = this.fing; for (let i = F.length - 1; i >= 0; i--) if (F[i].id === id) F.splice(i, 1); }
    /* classic: arrows, then 'ok' */
    type(key, t) {
      const s = this.state, i = s.round, r = i >= 0 ? this.items[i] : null; if (!r || this.st[i] || t < r.show) return;
      if (key === 'ok') { const d = t - r.at; if (Math.abs(d) > this.win[3]) return; this.give(i, s.ready ? this.level(d) : 4, d, false, t); return; }   // far from beat 4 the confirm key does nothing
      if (s.ready || !(key >= 0 && key <= 3)) return; const pos = s.typed, ok = key === (r.rev[pos] ? 3 - r.keys[pos] : r.keys[pos]);
      if (ok) { s.typed++; s.ready = s.typed === r.n; } else s.wrong++;
      this.emit({ type: 'key', ok, k: key, pos }); if (!ok && this.chart.lv > 0) { s.typed = 0; this.emit({ type: 'reset' }); }
    }
    /* bubble: the same chart made for another shape of the field (the phone was turned); times and numbers are the same */
    place(chart) { if (chart.notes && chart.notes.length === this.items.length) { this.chart = chart; this.items = chart.notes; } }
    result() { return DN.resultOf(this.state, this.ac, this.chart); }
  };
  DN.resultOf = (s, ac, c) => { const acc = s.total ? ac / s.total : 0, done = s.judged >= s.total, full = done && !s.counts.miss && !s.counts.bad;
    return { score: s.score, acc, counts: Object.assign({}, s.counts), best: s.best, px: s.bestPx, full, all: done && s.counts.perfect === s.total, grade: DN.grade(acc, full), total: s.total, judged: s.judged, fins: s.fins, finPerfect: s.finPerfect, finTotal: c.rounds ? c.rounds.filter(r => r.fin).length : 0, fevers: s.fevers, wrong: s.wrong, dead: s.dead, mode: c.mode, lv: c.lv, song: c.song.id }; };
})();
