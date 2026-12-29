/* Extra rules, each one a switch: DN.EXTRAS is the list, DN.Extras says what goes together, DN.XGame is the game master of one song.
   With every switch off none of this is used: nothing is hooked into the referee, charts and points stay as they are (tests/extras.test.js).
   The game master hooks into the referees of the dancers that are judged here (attach): after a judgement it may change the grade (sure hit, magnet, slippery), keep the combo (shield), add points (double, gold) and count life, hearts, the ring for the next item.
   Everything is counted in beats of the song. What a computer player does with its items comes out of the seed, so it is the same on every phone; what a friend does comes in with hear() and setState(). No pictures in here: tell(what, i, data) reports. */
(function () {
  'use strict';
  const DN = globalThis.DN, T = (k, ...a) => DN.T(k, ...a), C = DN.clamp;
  DN.words({ zh: {
    ex_mirror: '镜像', ex_mirrorT: '左右对调', ex_fast: '加速', ex_fastT: '音符来得更快', ex_hidden: '隐身', ex_hiddenT: '音符快到时就看不见了', ex_small: '小圆圈', ex_smallT: '圆圈小一号', ex_rev: '反向键', ex_revT: '多了要反着按的红键',
    ex_gold: '金音符', ex_goldT: '踩中金色的，分数更高', ex_items: '道具', ex_itemsT: '跳得好就能拿到道具', ex_life: '生存', ex_lifeT: '失误掉血，踩准回血', ex_ko: '淘汰赛', ex_koT: '每一段最后一名离场', ex_team: '组队', ex_teamT: '分成两队，比总分', ex_duo: '双人默契', ex_duoT: '两人一起踩准，点亮爱心',
    ex_i_shield: '护盾', ex_i_double: '双倍', ex_i_sure: '必中', ex_i_magnet: '磁铁', ex_i_hot: '点燃', ex_i_fog: '迷雾', ex_i_steal: '顺走', ex_i_slip: '打滑'
  }, en: {
    ex_mirror: 'Mirror', ex_mirrorT: 'Left and right are swapped', ex_fast: 'Fast', ex_fastT: 'Notes arrive sooner', ex_hidden: 'Hidden', ex_hiddenT: 'Notes fade before you hit them', ex_small: 'Small circles', ex_smallT: 'One size smaller', ex_rev: 'Reversed', ex_revT: 'More red keys to press the other way',
    ex_gold: 'Golden notes', ex_goldT: 'Hit the golden ones for more points', ex_items: 'Items', ex_itemsT: 'Good steps earn you items', ex_life: 'Survival', ex_lifeT: 'Misses cost life, good steps heal', ex_ko: 'Knockout', ex_koT: 'Last place leaves after each part', ex_team: 'Teams', ex_teamT: 'Two teams, best total wins', ex_duo: 'In sync', ex_duoT: 'Hit together to light the hearts',
    ex_i_shield: 'Shield', ex_i_double: 'Double', ex_i_sure: 'Sure hit', ex_i_magnet: 'Magnet', ex_i_hot: 'Ignite', ex_i_fog: 'Fog', ex_i_steal: 'Snatch', ex_i_slip: 'Slippery'
  } });
  /* kind: notes = changes the notes (a mod of the chart), play = for everybody, vs = needs others */
  const L = DN.EXTRAS = [
    { id: 'gold', kind: 'play' }, { id: 'items', kind: 'play' }, { id: 'life', kind: 'play' }, { id: 'ko', kind: 'vs', need: 3, min: 2 }, { id: 'team', kind: 'vs', need: 3 }, { id: 'duo', kind: 'vs', need: 1 },
    { id: 'hidden', kind: 'notes', mod: 1 }, { id: 'mirror', kind: 'notes', mod: 1 }, { id: 'fast', kind: 'notes', mod: 1.3, modes: ['fall', 'bubble', 'star'] }, { id: 'small', kind: 'notes', mod: 1, modes: ['bubble'] }, { id: 'rev', kind: 'notes', mod: 1, modes: ['classic'] }
  ];
  for (const x of L) { Object.defineProperty(x, 'name', { get: () => T('ex_' + x.id), enumerable: true }); Object.defineProperty(x, 'txt', { get: () => T('ex_' + x.id + 'T'), enumerable: true }); }
  const by = id => L.find(x => x.id === id), NOT = { ko: ['team', 'duo', 'life'], team: ['ko', 'duo'], duo: ['ko', 'team', 'life'], life: ['ko', 'duo'] };
  const X = DN.Extras = {
    NOT, by,
    /* what stays when the wish meets the mode and the number of dancers. Two that shut each other out: the one named in `last` stays, else the first of the list */
    clean(ex, o) {
      o = o || {}; const q = {}; if (!ex || typeof ex !== 'object') return q; const on = id => Object.prototype.hasOwnProperty.call(ex, id) && ex[id], W = L.filter(x => on(x.id)); if (o.last && on(o.last)) W.sort((a, b) => (b.id === o.last) - (a.id === o.last));
      for (const x of W) { if (o.mode && x.modes && !x.modes.includes(o.mode)) continue; if ((NOT[x.id] || []).some(k => q[k])) continue; if (o.players && !X.fits(x.id, o.players)) continue; q[x.id] = 1; }
      const r = {}; for (const x of L) if (q[x.id]) r[x.id] = 1; return r;
    },
    /* does this switch work with so many dancers? */
    fits: (id, n) => id === 'team' ? n === 4 || n === 6 : id === 'ko' ? n >= 3 : id === 'duo' ? n === 2 : true,
    /* turning one switch on or off by hand: what it does not go with goes off */
    turn(ex, id, on, o) { const q = Object.assign({}, ex); if (on) q[id] = 1; else delete q[id]; return X.clean(q, Object.assign({ last: on ? id : '' }, o)); },
    mods(ex) { const m = {}; for (const x of L) if (x.mod && ex && ex[x.id]) m[x.id] = x.mod; return m; },
    names: ex => L.filter(x => ex && ex[x.id]).map(x => x.name), list: ex => L.filter(x => ex && ex[x.id]), count: ex => L.reduce((n, x) => n + (ex && ex[x.id] ? 1 : 0), 0),
    /* how many rivals it takes: 0 = any number will do. have = how many there are now; stays when it fits */
    need(ex, have) { for (const x of L) if (x.kind === 'vs' && ex && ex[x.id]) return have !== undefined && X.fits(x.id, have + 1) ? have : x.need; return 0; },
    /* does the song need a game master? (note changers do not) */
    live: ex => !!ex && L.some(x => !x.mod && ex[x.id]),
    /* who is with whom: 0 = the team of the first friend. Up to half are friends: they stand together against the computer; else in turn */
    teams(bot) { const n = bot.length, H = bot.map((b, i) => b ? -1 : i).filter(i => i >= 0), half = n / 2, t = bot.map(() => 1); if (H.length <= half) { let c = 0; for (const i of H) { t[i] = 0; c++; } for (let k = 0; k < n && c < half; k++) { const i = [2, 4, 1, 3, 5, 0][k]; if (i < n && t[i]) { t[i] = 0; c++; } } } else { H.forEach((i, k) => { t[i] = k % 2; }); let c = t.filter((x, i) => !bot[i] && !x).length; bot.forEach((b, i) => { if (b) { t[i] = c < half ? 0 : 1; if (c < half) c++; } }); } return t; },
    /* a few notes for gold, one out of every stretch of the song, the same for all with the same chart */
    gold(chart, seed) { const it = chart.rounds || chart.notes, spb = 60 / chart.song.bpm, A = it.filter(n => n.at / spb >= 8), n = Math.min(8, Math.max(3, Math.floor(A.length / 5))), r = DN.rng('gold|' + seed + '|' + chart.mode + chart.lv), o = new Set(); if (!A.length) return o; const a0 = A[0].at, a1 = A[A.length - 1].at + .01; for (let k = 0; k < n; k++) { const lo = a0 + (a1 - a0) * (k + .15) / n, hi = a0 + (a1 - a0) * (k + .9) / n, P = A.filter(x => x.at >= lo && x.at < hi && !o.has(x)), Q = P.filter(x => !x.end && !x.dir); if (P.length) o.add(r.pick(Q.length ? Q : P)); } return new Set([...o].map(x => it.indexOf(x))); },
    /* the beats at which the last one leaves: ends of parts, one for every dancer more than two */
    cuts(song, n) { const E = song.secs.map(s => s.at).filter(b => b > song.beats * .2 && b < song.beats * .92), m = Math.min(n - 2, E.length), out = []; let from = 0; for (let k = 0; k < m; k++) { const want = song.beats * (m === 1 ? .55 : DN.lerp(.36, .78, k / (m - 1))); let bi = -1; for (let i = from; i <= E.length - (m - k); i++) if (bi < 0 || Math.abs(E[i] - want) < Math.abs(E[bi] - want)) bi = i; out.push(E[bi]); from = bi + 1; } return out; }
  };
  /* items. dur = beats it lasts, at = goes against somebody, w = how often it comes */
  const I = X.ITEMS = { shield: { dur: 16, w: 3 }, double: { dur: 12, w: 3 }, sure: { dur: 12, w: 3 }, magnet: { dur: 10, w: 2 }, hot: { dur: 0, w: 2 }, fog: { dur: 8, w: 2.4, at: 1 }, steal: { dur: 0, w: 2.2, at: 1 }, slip: { dur: 8, w: 2, at: 1 } }, IK = X.IK = Object.keys(I);
  X.STEAL = 12000; X.HEARTS = 5; const FLY = 1.2, GOLD = [12000, 8000, 4000], FILL = [1, .75, .35, 0, 0], UNIT = 2, REST = 12;

  DN.XGame = class {
    /* o: ex, chart, n (dancers), me (-1 = none here), bot [n] true/false, seed, tell(what, i, data), score(i) -> points as seen here, gone(i), online, decide (this phone says who leaves in a knockout), team [n] */
    constructor(o) {
      const n = this.n = o.n, c = this.chart = o.chart; this.ex = o.ex || {}; this.o = o; this.me = o.me; this.spb = 60 / c.song.bpm; this.beats = c.song.beats; this.tell = o.tell || (() => {}); this.b = -99; this.team = this.ex.team ? o.team || X.teams(o.bot) : null; this.J = []; this.log = []; this.seen = new Set(); this.fly = []; this.cut = []; this.cutI = 0; this.cuts = this.ex.ko ? X.cuts(c.song, n) : [];
      const N = c.total; this.need = Math.max(4, N / (n > 4 ? 7 : 9)); this.hurt = (c.mode === 'classic' ? .17 : C(7 / N, .024, .11)) * [.72, .74, .8][c.lv];
      this.P = Array.from({ length: n }, (x, i) => ({ i, ring: 0, item: '', got: -1, due: 0, no: 0, used: 0, life: 1, out: 0, gold: 0, until: {}, rest: -99, last: '', r: DN.rng('item|' + o.seed + '|' + i), u: null, q: null }));
      this.gold = this.ex.gold ? X.gold(c, c.song.id) : null; this.goldN = this.gold ? this.gold.size : 0; this.wait = Math.max(6, 3 / this.spb);
      if (this.ex.duo) { const m = this.units = Math.ceil(this.beats / UNIT) + 1; this.unit = 0; this.pts = 0; this.run = 0; this.all = 0; this.both = 0; for (const p of this.P) { p.u = new Int8Array(m).fill(-1); p.q = new Float32Array(m * 2); } const h = new Uint8Array(m); for (const x of c.rounds || c.notes) h[Math.min(m - 1, Math.floor(x.at / this.spb / UNIT + .01))] = 1; this.most = h.reduce((a, v) => a + v, 0) || 1; }
    }
    has(i, k, b) { return (this.P[i].until[k] || -1) > (b === undefined ? this.b : b); }
    score(i) { const J = this.J[i]; return J ? J.state.score : this.o.score ? this.o.score(i) || 0 : 0; }
    gone(i) { return !!(this.o.gone && this.o.gone(i)); }
    foe(i, k) { return k !== i && (!this.team || this.team[k] !== this.team[i]); }
    /* a referee that works on this phone */
    attach(i, J) {
      const me = this, p = this.P[i], give = J.give, emit = J.emit; this.J[i] = J; let raw = 0, combo = 0, was = 0;
      J.give = function (n, k, d, long, t, bend) { const b = t / me.spb; was = k; if (!p.out) k = me.grade(i, k, b, n); raw = this.raw; combo = this.state.combo; give.call(this, n, k, d, long, t, bend); };
      J.emit = function (e) { if (e.type === 'judge') me.judged(i, this, e, raw, combo, was); emit.call(this, e); };
    }
    grade(i, k, b, n) { const h = (q) => this.has(i, q, b); if (k === 0 && h('slip')) k = 1; if (k < 3 && k && h('sure')) k = 0; if (k === 4 && h('magnet')) k = 2; if (this.o.bot[i] && k < 2 && n % 3 === 0 && h('fog')) k++; return k; }
    judged(i, J, e, raw, combo, was) {
      const s = J.state, p = this.P[i], k = DN.JUDGE.indexOf(e.j), n = J.items[e.i], b = J.t / this.spb, had = s.score; let v = 0;
      if (p.out) { J.raw = raw; s.score = Math.round(raw); e.add = 0; e.score = s.score; e.out = true; return; }
      if (this.has(i, 'double', b) && k < 4) { v += J.raw - raw; e.double = true; }
      if (this.gold && !e.long && !e.bend && this.gold.has(e.i)) { e.gold = k < 3 ? 1 : -1; if (k < 3) { p.gold++; v += GOLD[k]; if (!s.fever) s.heat = Math.min(1, s.heat + .34); } this.tell('gold', i, { k, n: p.gold, i: e.i }); }
      if (v) { J.raw += v; s.score = Math.round(J.raw); e.add += s.score - had; e.score = s.score; }
      if (k > 2 && combo > 0 && this.has(i, 'shield', b)) { s.combo = combo; e.combo = combo; e.saved = true; this.tell('save', i, e); }
      if (was === 4 && k === 2) { e.pulled = true; this.tell('pull', i, e); }
      if (this.ex.life && !(k > 2 && this.has(i, 'shield', b))) { const h = this.hurt; p.life = C(p.life + (k === 4 ? -h : k === 3 ? -h * .5 : k === 0 ? h * .42 : k === 1 ? h * .26 : h * .1), 0, 1); if (k > 2) this.tell('hurt', i, { life: p.life }); if (p.life <= .001) this.leave(i, b, 'life'); }
      if (this.ex.items && !p.item) { p.ring = Math.min(1, p.ring + FILL[k] / this.need * (this.o.bot[i] || !this.behind(i) ? 1 : 1.25)); if (p.ring >= .999 && b < this.beats - 10) this.win(i, b); }
      if (p.u) { const x = e.long ? n.end : e.bend ? n.way[e.bend].at : n.at, q = C(Math.floor(x / this.spb / UNIT + .01), 0, this.units - 1); p.q[q * 2] += k < 2 ? 2 : k === 2 ? 1 : 0; p.q[q * 2 + 1]++; const a = p.q[q * 2] / p.q[q * 2 + 1]; p.u[q] = a >= 1.45 ? 2 : a >= .7 ? 1 : 0; }
    }
    behind(i) { let m = 0; for (let k = 0; k < this.n; k++) if (k !== i && !this.P[k].out) m = Math.max(m, this.score(k)); return this.score(i) < m * .97; }
    first(i) { for (let k = 0; k < this.n; k++) if (k !== i && this.score(k) > this.score(i)) return false; return this.n > 1; }
    /* ---- items ---- */
    win(i, b) {
      const p = this.P[i], bot = this.o.bot[i], vs = this.P.some(q => this.foe(i, q.i)) && !this.ex.duo, lead = !bot && this.first(i), last = !bot && vs && this.P.every(q => q.i === i || q.out || this.score(q.i) >= this.score(i)); let W = 0; const w = k => { const q = I[k]; if (q.at && !vs || k === p.last) return 0; return q.w * (lead && (k === 'hot' || k === 'steal') ? .3 : last && (k === 'hot' || k === 'sure' || k === 'steal') ? 1.8 : 1); };
      for (const k of IK) W += w(k); let x = p.r() * W, it = IK[0]; for (const k of IK) { x -= w(k); if (x < 0) { it = k; break; } } p.item = it; p.last = it; p.got = b; p.ring = 0; p.due = b + (bot ? 1.5 + p.r() * 6 : this.wait); this.tell('item', i, { k: it });
    }
    /* whom does it go against? A person hits the best of the others, the computer just somebody */
    aim(i, b) { const A = this.P.filter(q => this.foe(i, q.i) && !q.out && !this.gone(q.i) && b >= q.rest); if (!A.length) return -1; if (this.o.bot[i]) return A[Math.floor(this.P[i].r() * A.length)].i; return A.reduce((m, q) => this.score(q.i) > this.score(m.i) ? q : m).i; }
    /* use it now (a tap, a key, or by itself) */
    use(i, b) {
      const p = this.P[i], k = p.item; if (!k || p.out) return false; if (b === undefined) b = Math.max(this.b, 0); let to = i; if (I[k].at) { to = this.aim(i, b); if (to < 0) { to = this.aimAny(i); if (this.o.bot[i] || to < 0) { p.due = b + 3; if (this.o.bot[i] || b < p.got + this.wait * 2) return false; if (to < 0) { p.item = ''; return false; } } } }
      p.item = ''; p.used++; const u = { i, c: ++p.no, k, to, b }; this.add(u); if (!this.o.bot[i]) this.tell('send', i, u); return true;
    }
    aimAny(i) { let m = -1; for (const q of this.P) if (this.foe(i, q.i) && !q.out && !this.gone(q.i) && (m < 0 || this.score(q.i) > this.score(m))) m = q.i; return m; }
    add(u) { const id = u.i + ':' + u.c; if (this.seen.has(id)) return false; this.seen.add(id); if (!this.o.bot[u.i]) this.log.push(u); if (I[u.k].at) { u.land = u.b + FLY / this.spb; this.P[u.to].rest = u.land + REST; this.fly.push(u); this.tell('use', u.i, u); } else { this.tell('use', u.i, u); this.land(u); } return true; }
    /* news of a friend's item; what is too old only counts as known */
    hear(u, again) { if (!this.ex.items || !u || this.o.bot[u.i] || u.i === this.me && !(again && I[u.k] && I[u.k].at) || !I[u.k] || !this.P[u.to] || (I[u.k].at ? !this.foe(u.i, u.to) : u.to !== u.i)) return false; if (this.b - u.b > 24 && u.k !== 'steal') { this.seen.add(u.i + ':' + u.c); return false; } return this.add(Object.assign({}, u)); }
    land(u) {
      const k = u.k, q = I[k], p = this.P[u.to], J = this.J[u.to]; u.on = Math.max(u.b, u.land || u.b);
      if (q.at) { if (p.out) return this.tell('land', u.to, { u, no: true }); if (this.has(u.to, 'shield', u.on)) { p.until.shield = u.on; return this.tell('land', u.to, { u, block: true }); } }
      if (k === 'steal') { const v = Math.min(X.STEAL, this.score(u.to)); this.pay(u.to, -v); this.pay(u.i, v); u.v = v; }
      else if (k === 'hot') { if (J && !J.state.ended && J.state.judged < J.state.total) { const s = J.state, t = u.on * this.spb; s.heat = 1; s.feverEnd = t + J.feverLen; if (!s.fever) { s.fever = true; s.fevers++; J.emit({ type: 'fever', on: true, item: true }); } } }
      else p.until[k] = Math.max(p.until[k] || 0, u.on + q.dur);
      this.tell('land', u.to, { u });
    }
    pay(i, v) { const J = this.J[i]; if (!J || this.P[i].out) return; J.raw = Math.max(0, J.raw + v); J.state.score = Math.round(J.raw); this.tell('pay', i, { v }); }
    /* ---- who is out ---- */
    leave(i, b, why) { const p = this.P[i]; if (p.out) return; p.out = Math.max(.01, b); p.item = ''; p.ring = 0; this.tell('out', i, { why, b, left: this.left() }); }
    left() { let n = 0; for (const p of this.P) if (!p.out) n++; return n; }
    /* the last one of those who are in */
    low() { let m = -1, ms = 0; for (const p of this.P) { if (p.out) continue; const s = this.gone(p.i) ? -1 : this.score(p.i); if (m < 0 || s < ms || s === ms && this.o.bot[p.i]) { m = p.i; ms = s; } } return m; }
    /* the word of the room: number j of the knockout is i. A phone that had guessed otherwise takes it back */
    setCut(j, i) { if (!(j >= 0 && j < this.cuts.length) || !this.P[i]) return false; const was = this.cut[j]; if (was === i) return true; if (was !== undefined) { this.P[was].out = 0; this.tell('back', was, {}); } this.cut[j] = i; if (this.cutI <= j) this.cutI = j + 1; const q = this.cut.indexOf(i); if (q >= 0 && q !== j) delete this.cut[q]; this.P[i].out = 0; this.leave(i, this.cuts[j], 'ko'); return true; }
    /* ---- once for every picture ---- */
    step(t) {
      const b = t / this.spb; if (!(b > this.b)) return; this.b = b;
      for (let q = this.fly.length - 1; q >= 0; q--) if (b >= this.fly[q].land) { const u = this.fly[q]; this.fly.splice(q, 1); this.land(u); }
      if (this.ex.items) for (const p of this.P) if (p.item && this.J[p.i] && b >= p.due) this.use(p.i, b);
      while (this.cutI < this.cuts.length && b >= this.cuts[this.cutI] + (this.known && this.known[this.cutI] !== undefined ? 0 : this.o.online ? this.o.decide ? .8 / this.spb : 4 / this.spb : 0)) { const j = this.cutI, w = this.known && this.known[j], i = this.P[w] ? w : this.low(); if (this.left() < 2) { this.cutI++; continue; } this.setCut(j, i); if (this.o.decide !== false) this.tell('cut', i, { j }); }
      if (this.units) { const lag = this.o.online ? 1 / this.spb : .4; while (this.unit < this.units && b >= (this.unit + 1) * UNIT + lag) { this.match(this.unit++); } }
    }
    match(q) { const a = this.P[0].u[q], c = this.P[1] ? this.P[1].u[q] : -1; if (a < 0 || c < 0) return; this.both++; const v = a === 2 && c === 2 ? 1 : a && c ? .6 : 0, h = Math.floor(this.hearts()); this.all += v; this.run = v ? this.run + 1 : 0; this.tell(v ? 'sync' : 'off', -1, { v, run: this.run }); if (Math.floor(this.hearts()) > h) this.tell('heart', -1, { n: Math.floor(this.hearts()) }); }
    hearts() { return Math.min(X.HEARTS, this.all / (this.most * .94) * X.HEARTS); }
    match100() { return this.both ? Math.round(100 * this.all / this.both) : 0; }
    /* the next one to leave: beats until then and who it would be now */
    next() { const j = this.cutI; return j < this.cuts.length ? { left: this.cuts[j] - this.b, i: this.low(), j } : null; }
    sums() { const a = [0, 0]; this.P.forEach((p, i) => { a[this.team[i]] += this.score(i); }); return a; }
    /* ---- short word about the own dancer for the other phones ---- */
    state() { const p = this.P[this.me], o = {}; if (!p) return null; if (this.ex.life) o.l = Math.round(p.life * 100); if (this.ex.gold) o.g = p.gold; if (p.out && this.ex.life) o.o = Math.round(p.out * 10) / 10; if (p.u) { const e = Math.min(this.units, Math.max(0, Math.ceil(this.b / UNIT) + 1)), a = Math.max(0, e - 14); o.a = a; o.u = Array.from(p.u.slice(a, e), v => v < 0 ? '-' : v).join(''); } return o; }
    setState(i, o) { const p = this.P[i]; if (!p || !o || i === this.me || this.o.bot[i]) return; if (this.ex.life && o.l !== undefined) p.life = o.l / 100; if (o.g !== undefined) p.gold = Math.min(o.g, this.goldN); if (p.u && o.u) for (let q = 0; q < o.u.length && o.a + q < this.units; q++) if (o.u[q] !== '-') { const w = p.u[o.a + q], v = +o.u[q]; p.u[o.a + q] = v; if (w < 0 && o.a + q < this.unit) this.match(o.a + q); } if (this.ex.life && o.o && !p.out) this.leave(i, o.o, 'life'); }
    /* what the own dancer has, for a page that is loaded again */
    note() { const p = this.P[this.me], o = {}; for (const k of ['ring', 'item', 'due', 'got', 'no', 'used', 'life', 'out', 'gold', 'until', 'last']) o[k] = p[k]; o.u = p.u && Array.from(p.u); o.cut = this.cut; return o; }
    restore(o) { const p = this.P[this.me]; if (!o || !p) return; for (const k of ['ring', 'due', 'got', 'no', 'used', 'life', 'out', 'gold']) if (typeof o[k] === 'number' && isFinite(o[k])) p[k] = o[k]; p.life = C(p.life, 0, 1); for (const k of ['item', 'last']) if (I[o[k]]) p[k] = o[k]; if (o.until && typeof o.until === 'object') for (const k of IK) if (typeof o.until[k] === 'number') p.until[k] = o.until[k]; if (p.u && Array.isArray(o.u)) o.u.slice(0, this.units).forEach((v, i) => { if (v >= 0 && v < 3) p.u[i] = v; }); }
    /* ---- the end ---- rows: [{ i, score, gone }] -> { order: [i…], place: [by dancer], win: [i…], sums, match, hearts } */
    final(rows) {
      const P = this.P, S = i => rows.find(r => r.i === i) || { score: 0 }, all = rows.map(r => r.i), pts = i => S(i).gone ? -1 : S(i).score, place = []; let order, sums, win;
      if (this.team) { sums = [0, 0]; for (const i of all) sums[this.team[i]] += S(i).score; const w = sums[1] > sums[0] ? 1 : 0; order = all.sort((a, b) => (this.team[a] === w ? 0 : 1) - (this.team[b] === w ? 0 : 1) || pts(b) - pts(a) || a - b); for (const i of order) place[i] = this.team[i] === w ? 1 : 2; win = order.filter(i => place[i] === 1); }
      else if (this.ex.duo) { order = all.sort((a, b) => pts(b) - pts(a) || a - b); for (const i of order) place[i] = 1; win = order.slice(); }
      else { const key = i => this.ex.ko ? this.cut.indexOf(i) < 0 ? 99 : this.cut.indexOf(i) : this.ex.life ? P[i].out ? P[i].out : 1e6 : 0; order = all.sort((a, b) => key(b) - key(a) || pts(b) - pts(a) || a - b); order.forEach((i, k) => { const j = order[k - 1]; place[i] = k && key(i) === key(j) && pts(i) === pts(j) ? place[j] : k + 1; }); win = order.filter(i => place[i] === 1); }
      return { order, place, win, sums, match: this.match100 && this.units ? this.match100() : undefined, hearts: this.units ? Math.floor(this.hearts() + 1e-6) : undefined };
    }
    /* what the result screen shows (see DN.Extras.result) */
    ex4(f, i) {
      const p = this.P[i], q = { on: Object.assign({}, this.ex) }; if (this.gold) q.gold = { got: p.gold, n: this.goldN }; if (this.ex.life) q.life = { out: p.out ? Math.min(99, Math.round(100 * p.out / this.beats)) : 0, left: this.left(), life: p.life }; if (this.ex.ko) q.ko = { place: f.place[i], out: p.out ? 1 : 0, n: this.n }; if (this.team) q.team = { of: this.team.slice(), mine: this.team[i], sums: f.sums, win: f.place[i] === 1 }; if (this.units) q.duo = { match: f.match, hearts: f.hearts }; if (this.ex.items) q.items = { used: p.used };
      let c = 0; if (q.gold) c += q.gold.got; if (q.life && !p.out || q.ko && f.place[i] === 1 || q.team && q.team.win) c += 10; else if (q.life || q.ko || q.team) c += 4; if (q.duo) c += Math.round(q.duo.match / 7); if (q.items) c += 4; q.coins = Math.min(30, c); return q;
    }
    /* the whole song at once, for tests and for a phone that has to know the end without having seen it: bots = [DN.Bot or null], log = items of friends */
    static run(x, bots, log, to) { const e = to === undefined ? x.beats + 12 : to, L = (log || []).slice(); for (let b = 0; b <= e; b += .25) { const t = b * x.spb; for (let q = L.length - 1; q >= 0; q--) if (L[q].b <= b) x.hear(L.splice(q, 1)[0], 1); bots.forEach(o => { if (o) o.update(t); }); x.step(t); } }
  };
})();
