/* node dance/tests/rules.test.js : charts, referee, bots, campaign. Uses the real songs when they are there, and always the made-up ones */
const DN = require('./load.js'), assert = require('assert'), fakes = require('./rules-songs.js')(DN), P = require('./rules-player.js')(DN);
const songs = (DN.SONGS || []).concat(fakes), C = DN.Chart, L = C.LIMITS, near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6); let n = 0;
const test = (name, f) => { const t = Date.now(); try { f(); n++; console.log('ok   ' + name + '  ' + (Date.now() - t) + ' ms'); } catch (e) { console.log('FAIL ' + name + '\n     ' + (e.stack || e).split('\n').slice(0, 4).join('\n     ')); process.exitCode = 1; } };
const all = f => { for (const s of songs) for (const m of C.MODES) for (const lv of [0, 1, 2]) f(C.make(s, m, lv), s, m, lv, s.id + ' ' + m + ' ' + lv); };
const same = (k, i) => i >= 3 && k[i] === k[i - 1] && k[i] === k[i - 2] && k[i] === k[i - 3];

test('a chart is repeatable, another seed gives another', () => all((c, s, m, lv, w) => {
  const x = c => JSON.stringify(c.rounds || c.notes); assert.equal(x(c), x(C.make(s, m, lv)), w); assert.notEqual(x(c), x(C.make(s, m, lv, { seed: 'zz' })), w); }));

const classicOk = (c, w) => {
  const s = c.song, spb = 60 / s.bpm, l = L.classic, lv = c.lv, R = c.rounds; assert(R.length >= 8, w); assert(R[0].show >= 4 * spb - 1e-6, w); assert(R[R.length - 1].at <= (s.beats - 4) * spb + 1e-6, w + ' plays into the end'); assert(R[R.length - 1].fin, w + ' ends with a finish move');
  R.forEach((r, i) => { assert.equal(r.i, i); assert(near(r.at / spb % 4, 3, 1e-4), w + ' confirm on beat 4'); assert(r.n === r.keys.length && r.n === r.rev.length && r.n >= Math.min(l.lo[lv], 3) - (lv ? 1 : 0) && r.n <= l.hi[lv], w + ' keys ' + r.n); assert(r.n / (r.at - r.show) <= l.rate[lv] * 1.12, w + ' too fast ' + r.n / (r.at - r.show));
    if (i) assert(r.show - R[i - 1].at >= .25 - 1e-6, w + ' row comes too early'); assert(!r.keys.some((k, j) => same(r.keys, j)), w + ' four alike'); const need = r.keys.map((k, j) => C.need(r, j)); assert(!need.some((k, j) => same(need, j)), w + ' four alike to press ' + r.keys + '/' + r.rev);
    const b = r.at / spb; if (r.rev.includes(1)) assert(c.mod.rev || lv === 2 && b >= s.beats / 3, w + ' red key where none should be'); if (i) assert(r.keys.join() !== R[i - 1].keys.join(), w + ' same row twice'); });
  if (lv === 2) assert(R.some(r => r.rev.includes(1)), w + ' has red keys'); const fin = R.filter(r => r.fin), av = a => a.reduce((x, r) => x + r.n, 0) / a.length; assert(av(fin) > av(R.filter(r => !r.fin)), w + ' finish moves are longer');
};
test('classic: limits, beats, red keys, finish moves', () => { all((c, s, m, lv, w) => { if (m === 'classic') classicOk(c, w); }); for (const s of songs) for (const lv of [0, 1, 2]) classicOk(C.make(s, 'classic', lv, { mod: { rev: 1, mirror: 1 } }), s.id + ' rev ' + lv); });

test('classic: the song makes it grow', () => { for (const s of songs) for (const lv of [1, 2]) { const R = C.make(s, 'classic', lv).rounds.filter(r => !r.fin), q = R.length >> 2, av = a => a.reduce((x, r) => x + r.n / (r.at - r.show), 0) / a.length; assert(av(R.slice(-q * 2)) >= av(R.slice(0, q)), s.id + ' ' + lv); } });

test('fall: hands, lanes, density, long notes', () => all((c, s, m, lv, w) => {
  if (m !== 'fall') return; const l = L.fall, N = c.notes, spb = c.spb, lane = [-9, -9, -9, -9], hand = [-9, -9]; assert(N.length > 25, w); assert(N[0].at >= 4 * spb - 1e-6 && N[N.length - 1].at <= (s.beats - 4) * spb + 1e-6, w);
  N.forEach((n, i) => { const h = n.lane >> 1; assert.equal(n.i, i); if (i) assert(n.at >= N[i - 1].at, w); assert(n.at - lane[n.lane] >= l.lane[lv] - 1e-5, w + ' jack ' + n.at); assert(n.at - hand[h] >= l.hand[lv] - 1e-5, w + ' one hand too fast ' + n.at);
    lane[n.lane] = hand[h] = n.end || n.at; if (n.end) assert(n.end - n.at >= .39 && n.end <= (s.beats - 1) * spb, w + ' long ' + (n.end - n.at)); let k = 0, now = 0; for (let j = i; j >= 0 && n.at - N[j].at < 1 - 1e-6; j--) k++; for (const q of N) if (q.at <= n.at && (q.end || q.at) >= n.at) now++; assert(k <= l.peak[lv] * 1.35, w + ' crowd ' + k); assert(now <= 2, w + ' three at once'); });
  const nps = N.length / (N[N.length - 1].at - N[0].at); assert(nps <= l.avg[lv][1] * 1.15, w + ' ' + nps); const u = [0, 1, 2, 3].map(x => N.filter(n => n.lane === x).length / N.length); assert(Math.min(...u) > .1, w + ' a lane is empty ' + u); }));

test('notes and ends of long notes lie on the places of the grid, swing included', () => { let odd = 0; const sw = [{ ...fakes[1], id: 'fake-swing', swing: .2 }, { ...fakes[3], id: 'fake-swing-fast', swing: .3 }];
  for (const s of songs.concat(DN.gridTime ? sw : [])) { const at = i => DN.gridTime && s.swing ? DN.gridTime(s, i) : i * 15 / s.bpm, T = []; for (let i = 0; i <= s.beats * 4; i++) T.push(at(i)); const some = t => T.findIndex(x => near(x, t, .001));
    for (const m of ['fall', 'bubble']) for (const lv of [0, 1, 2]) for (const n of C.make(s, m, lv).notes) { const i = some(n.at); assert(i >= 0, s.id + ' ' + m + ' ' + lv + ' off the grid ' + n.at); const g = s.grid; assert([g.k, g.s, g.h].some(x => x[i] !== '.') || /[a-z]/.test(g.m[i]), s.id + ' a note on silence'); if (n.end) assert(some(n.end) > i, s.id + ' end off the grid ' + n.end); if (s.swing && i & 1) odd++; } }
  if (DN.gridTime) assert(odd > 20, 'swung places are used: ' + odd); });

test('fall and classic: harder means more', () => { for (const s of songs) { for (const m of ['fall', 'bubble']) { const t = [0, 1, 2].map(lv => C.make(s, m, lv).notes.length); assert(t[0] < t[1] && t[1] < t[2], s.id + m + t); } const k = [0, 1, 2].map(lv => C.make(s, 'classic', lv).rounds.reduce((a, r) => a + r.n, 0)); assert(k[0] < k[1] && k[1] < k[2], s.id + k); } });

test('bubble: inside, apart, reachable, same times in every shape', () => all((c, s, m, lv, w) => {
  if (m !== 'bubble') return; const base = c.notes.map(n => [n.at, n.end, n.n].join()).join('|');
  for (const aspect of [.55, .8, 1, 2, 2.4]) for (const mod of [{}, { small: 1, mirror: 1 }]) {
    const c = C.make(s, m, lv, { aspect, mod }), N = c.notes, full = c.r / (mod.small ? .72 : 1), mx = full * 1.05 / c.sx, my = full * 1.05 / c.sy; assert.equal(N.map(n => [n.at, n.end, n.n].join()).join('|'), base, w + ' times change with the shape');
    N.forEach((n, i) => { for (const p of n.path || [[n.x, n.y]]) assert(p[0] >= mx - 1e-3 && p[0] <= 1 - mx + 1e-3 && p[1] >= my - 1e-3 && p[1] <= 1 - my + 1e-3, w + ' cut off ' + p); if (n.end) { assert(n.path.length >= 6 && near(n.path[0][0], n.x, 2e-4), w); }
      if (i) { const q = N[i - 1], e = q.path ? q.path[q.path.length - 1] : [q.x, q.y], d = Math.hypot((n.x - e[0]) * c.sx, (n.y - e[1]) * c.sy), T = n.at - (q.end || q.at); assert(T > .1, w); assert(d / T < 4.2, w + ' too far ' + d + ' in ' + T); }
      for (let j = i - 1; j >= 0 && n.at - (N[j].end || N[j].at) < c.pre; j--) for (const p of N[j].path || [[N[j].x, N[j].y]]) assert(Math.hypot((n.x - p[0]) * c.sx, (n.y - p[1]) * c.sy) >= 1.7 * full, w + ' aspect ' + aspect + ' circles on top of each other at ' + n.at); });
  } }));

test('a perfect player: all PERFECT, SSS, a million and the bonus', () => all((c, s, m, lv, w) => {
  const o = P.play(c), r = o.result; assert(r.all && r.full && r.grade === 'SSS' && r.acc === 1, w + JSON.stringify(r)); assert.equal(r.best, c.total); assert.equal(r.px, c.total); assert(r.score >= 1e6 && r.score < 2.6e6, w + r.score); assert.equal(r.wrong, 0); assert(r.fevers >= 1, w);
  assert.equal(o.events.filter(e => e.type === 'judge').length, c.total); assert.equal(o.events.filter(e => e.type === 'end').length, 1); assert.equal(o.events.filter(e => e.type === 'judge').reduce((a, e) => a + e.add, 0), r.score); assert.equal(o.events.filter(e => e.type === 'hold' && e.on).length, (c.notes || []).filter(n => n.end).length, w); assert.equal(r.finPerfect, r.finTotal); }));

test('+-30 ms: mostly PERFECT; coarse pictures (10 a second) change nothing much', () => all((c, s, m, lv, w) => {
  const r = P.play(c, { noise: .03, seed: 5 }).result; assert(r.counts.perfect > r.total * .72, w + JSON.stringify(r.counts)); assert(['SSS', 'SS'].includes(r.grade), w + r.grade); const q = P.play(c, { step: .1 }).result; assert(q.acc > .99, w + ' ' + q.acc); }));

test('nobody plays: only misses', () => all((c, s, m, lv, w) => {
  const ev = [], J = new DN.Judge(c, { onEvent: e => ev.push(e) }); for (let t = -3; t < s.beats * c.spb + 3; t += .05) J.update(t); const r = J.result(); assert.equal(r.counts.miss, c.total, w); assert.equal(r.score, 0); assert.equal(r.grade, 'D'); assert.equal(J.state.ended, true); assert(!J.state.dead && J.state.life === 0);
  const K = new DN.Judge(c); K.update(1e4); assert.equal(K.result().counts.miss, c.total, w + ' in one leap'); const F = new DN.Judge(c, { fail: true, onEvent: e => ev.push(e) }); F.update(1e4); assert(F.state.dead && ev.filter(e => e.type === 'fail').length === 1); const A = new DN.Judge(c, { fail: true, assist: true }); A.update(1e4); assert(!A.state.dead); }));

test('wild input never breaks anything', () => all((c, s, m, lv, w) => {
  const r = DN.rng(w), J = new DN.Judge(c); let t = -1; for (let i = 0; i < 4000; i++) { t += r() * .06; const u = t - r() * .05, k = r.int(4); [() => J.press(k, u), () => J.release(k, u), () => J.press('ok', u), () => J.down(k, r(), r(), u), () => J.move(k, r(), r(), u), () => J.up(k, u), () => J.update(u), () => J.update(NaN), () => J.press('x', u)][r.int(9)](); }
  J.update(1e4); const q = J.result(), S = q.counts; assert.equal(S.perfect + S.great + S.good + S.bad + S.miss, c.total, w); assert(q.acc >= 0 && q.acc <= 1 && q.score >= 0); assert.equal(J.live.length, 0); }));

const song = fakes[1], mk = (mode, lv, o) => ({ mode, lv, song, mod: {}, spb: 60 / song.bpm, total: (o.rounds || o.notes).reduce((a, x) => a + (x.end ? 2 : 1), 0), ...o });
const rec = (c, o) => { const ev = [], J = new DN.Judge(c, { ...o, onEvent: e => ev.push(e) }); return { J, ev, js: () => ev.filter(e => e.type === 'judge').map(e => e.j + (e.long ? '+' : '')).join() }; };
const row = (o) => ({ i: 0, show: 1, at: 3, keys: [0, 1, 2], rev: [0, 0, 0], n: 3, fin: false, ...o });

test('classic rules: typing, reset, red keys, confirm', () => {
  let c = mk('classic', 1, { rounds: [row(), row({ i: 1, show: 3.3, at: 5, rev: [0, 1, 0] })] }), a = rec(c); a.J.press(0, .5); assert.equal(a.J.state.typed, 0, 'before the row'); a.J.update(1); assert.deepEqual(a.ev[0], { type: 'round', i: 0 }); a.J.press(0, 1.1); a.J.press(1, 1.2); a.J.press(0, 1.3); assert.equal(a.J.state.typed, 0); assert(a.ev.some(e => e.type === 'reset')); [0, 1, 2].forEach((k, i) => a.J.press(k, 1.5 + i / 10)); assert(a.J.state.ready); a.J.press(3, 2); a.J.press('ok', 2.5); assert.equal(a.js(), '', 'confirm far too early does nothing'); a.J.press('ok', 3.02); assert.equal(a.js(), 'perfect'); a.J.press('ok', 3.05); assert.equal(a.js(), 'perfect');
  a.J.press(0, 3.5); a.J.press(1, 3.6); assert.equal(a.J.state.typed, 0, 'red key: the opposite'); a.J.press(0, 3.7); a.J.press(2, 3.8); a.J.press(2, 3.9); assert(a.J.state.ready); a.J.press('ok', 5.08); assert.equal(a.js(), 'perfect,great'); assert.equal(a.J.state.wrong, 2);
  a = rec(c); a.J.press(0, 1.1); a.J.press('ok', 3); assert.equal(a.js(), 'miss', 'row not complete'); a.J.press(1, 3.05); a.J.update(3.3); assert.equal(a.J.state.round, 1); a.J.update(9); assert.equal(a.js(), 'miss,miss', 'confirm forgotten');
  c = mk('classic', 0, { rounds: [row()] }); a = rec(c); a.J.press(0, 1.1); a.J.press(2, 1.2); assert.equal(a.J.state.typed, 1, 'easy keeps the row'); a.J.press(1, 1.3); a.J.press(2, 1.4); a.J.press('ok', 2.9); assert.equal(a.js(), 'great'); });

test('fall rules: windows, neighbours, long notes', () => {
  const t = (at, o) => ({ i: 0, lane: 1, at, ...o }), N = l => l.map((n, i) => ({ ...n, i })); let a = rec(mk('fall', 1, { notes: N([t(1), t(2), t(3), t(4), t(5)]) })); a.J.press(1, .7); a.J.press(0, 1); assert.equal(a.js(), ''); a.J.press(1, .96); a.J.press(1, 2.08); a.J.press(1, 2.88); a.J.press(1, 4.16); a.J.update(6); assert.equal(a.js(), 'perfect,great,good,bad,miss'); assert(near(a.ev[1].delta, .08));
  a = rec(mk('fall', 2, { notes: N([t(1), t(1.24)]) })); a.J.press(1, 1.14); assert.equal(a.js(), 'miss,good'); a = rec(mk('fall', 2, { notes: N([t(1), t(1.24)]) })); a.J.press(1, 1.01); a.J.press(1, 1.25); assert.equal(a.js(), 'perfect,perfect');
  a = rec(mk('fall', 1, { notes: N([t(1)]) })); a.J.update(1.19); a.J.press(1, 1.16); assert.equal(a.js(), 'bad', 'a touch reported late still counts');
  const long = f => { const a = rec(mk('fall', 1, { notes: N([t(1, { end: 2 }), t(3)]) })); f(a.J); a.J.update(2.5); return a.js(); };
  assert.equal(long(J => { J.press(1, 1); assert.equal(J.st[0], 1); J.press(1, 1.1); J.release(1, 2); }), 'perfect,perfect+'); assert.equal(long(J => { J.press(1, 1); J.release(1, 1.9); }), 'perfect,perfect+'); assert.equal(long(J => { J.press(1, 1); J.release(1, 1.8); }), 'perfect,great+'); assert.equal(long(J => { J.press(1, 1); J.release(1, 1.65); }), 'perfect,good+'); assert.equal(long(J => { J.press(1, 1); J.release(1, 1.1); }), 'perfect,miss+'); assert.equal(long(J => { J.press(1, 1); J.release(1, 1.4); J.update(1.5); J.press(1, 1.55); }), 'perfect,perfect+', 'the finger slipped and came back'); assert.equal(long(J => { J.press(1, 1); J.release(1, 1.4); J.update(1.65); J.press(1, 1.7); }), 'perfect,bad+', 'came back too late'); assert.equal(long(J => J.press(1, 1)), 'perfect,perfect+', 'never let go'); assert.equal(long(() => {}), 'miss,miss+'); });

test('fall by touch: the edge of a lane', () => { const t = (lane, at, end) => ({ i: 0, lane, at, end }), J = new DN.Judge(mk('fall', 1, { notes: [t(1, 1), t(2, 1.5), t(1, 1.5), t(1, 3, 4)].map((n, i) => ({ ...n, i })) })); J.update(.5);
  assert.equal(J.pick(2, 1, 1), 1, 'only the neighbour has a note'); assert.equal(J.pick(2, 1, .7), 2, 'nobody has one'); assert.equal(J.pick(2, 1, 1.5), 2, 'both have one'); assert.equal(J.pick(0, -1, 1), 0); assert.equal(J.pick(3, 4, 1), 3); J.press(1, 1); assert.equal(J.pick(2, 1, 1.05), 2, 'taken already'); J.press(1, 3); J.release(1, 3.4); assert.equal(J.pick(0, 1, 3.5), 1, 'back on a long note'); });

test('bubble rules: reach, slides, fingers', () => {
  const path = []; for (let i = 0; i <= 20; i++) path.push([.2 + .6 * i / 20, .5]); const c = mk('bubble', 1, { notes: [{ i: 0, x: .5, y: .5, at: 1, n: 1 }, { i: 1, x: .2, y: .5, at: 2, end: 3, path, n: 2 }], r: .095, hit: .1425, ball: .22, sx: 2, sy: 1, pre: 1 });
  let a = rec(c); assert.equal(a.J.down(1, .6, .5, 1), -1); assert.equal(a.js(), ''); assert.equal(a.J.down(1, .56, .53, 1), 0); assert.equal(a.js(), 'perfect'); a.J.up(1, 1.05);
  const slide = (off, to) => { const a = rec(c); a.J.down(1, .5, .5, 1); a.J.up(1, 1.1); a.J.down(2, .2, .5, 2.01); for (let t = 2.02; t < to; t += .016) a.J.move(2, .2 + .6 * (t - 2) + off, .5, t); a.J.up(2, to); a.J.update(3.4); return a.js().slice(8); };
  assert.equal(slide(.03, 3.02), 'perfect,perfect+'); assert.equal(slide(0, 2.9), 'perfect,perfect+'); assert.equal(slide(0, 2.72), 'perfect,perfect+'); assert.equal(slide(0, 2.45), 'perfect,great+'); assert.equal(slide(0, 2.28), 'perfect,good+'); assert.equal(slide(0, 2.03), 'perfect,bad+', 'only touched'); assert.equal(slide(-.6 * .2, 3.02), 'perfect,perfect+', 'a finger that lags 0.2 s'); assert.equal(slide(.4, 3.1), 'perfect,bad+', 'only the start was right');
  const late = from => { const a = rec(c); a.J.down(1, .5, .5, 1); a.J.up(1, 1.1); for (let t = from; t < 3.02; t += .016) t === from ? a.J.down(2, .2 + .6 * (t - 2), .5, t) : a.J.move(2, .2 + .6 * (t - 2), .5, t); a.J.update(3.4); return a.js().slice(8); };
  assert.equal(late(2.3), 'miss,perfect+', 'caught on the way'); assert.equal(late(2.6), 'miss,good+'); a = rec(c); a.J.update(9); assert.equal(a.js(), 'miss,miss,miss+'); assert.equal(a.J.live.length, 0);
  const d = C.make(song, 'bubble', 1, { aspect: .8 }), e = C.make(song, 'bubble', 1, { aspect: 2 }), J = new DN.Judge(d); J.update(1); J.place(e); assert.equal(J.down(1, e.notes[0].x, e.notes[0].y, e.notes[0].at), 0, 'the phone was turned'); });

test('fever and life', () => { const c = C.make(song, 'fall', 1), o = P.play(c), f = o.events.filter(e => e.type === 'fever'); assert(f.length % 2 === 0 && f[0].on && !f[1].on); const J = new DN.Judge(c); J.update(1); assert.equal(J.state.heat, 0); assert(near(J.feverLen, 16 * 60 / song.bpm)); });

test('assist is kinder', () => { const c = C.make(song, 'classic', 2), a = P.play(c, { noise: .07, seed: 3 }).result, b = P.play(c, { noise: .07, seed: 3, opts: { assist: true } }).result; assert(b.acc > a.acc); });

test('bots: repeatable, live state, better with skill', () => {
  all((c, s, m, lv, w) => { const x = DN.Bot.run(c, 2, 7); assert.deepEqual(x, DN.Bot.run(c, 2, 7)); assert.notDeepEqual(x, DN.Bot.run(c, 2, 8)); assert.equal(x.judged, c.total, w);
    const ev = [], b = new DN.Bot(c, 2, 7); b.onEvent = e => ev.push(e); for (let t = -2; t < s.beats * c.spb + 2; t += .033) b.update(t); assert(Math.abs(b.state.score - x.score) < x.score * .03 + 1, w + ' ' + b.state.score + ' ' + x.score); assert.equal(ev.filter(e => e.type === 'judge').length, c.total);
    const av = k => { let a = 0; for (let i = 0; i < 6; i++) a += DN.Bot.run(c, k, i).acc; return a / 6; }, A = [0, 1, 2, 3, 4, 5].map(av); for (let k = 1; k < 6; k++) assert(A[k] > A[k - 1] - .03, w + ' ' + A.map(v => v.toFixed(2))); assert(A[5] > .97, w + A[5]); assert(A[0] < .75, w + A[0]); });
  let win = 0; const c = C.make(song, 'classic', 0); for (let i = 0; i < 20; i++) if (P.play(c, { noise: .065, seed: i }).result.score > DN.Bot.run(c, 1, i).score) win++; assert(win >= 12, 'a beginner beats skill 1: ' + win); });

for (const list of [DN.SONGS, fakes]) if (list && list.length) test('campaign with ' + list.length + (list === fakes ? ' made-up' : '') + ' songs: 42 stages, every goal can be met', () => {
  const S = DN.STAGES = DN.makeStages(list); assert.equal(S.length, 42); assert.equal(DN.CHAPTERS.length, 7); const stars = {};
  for (const s of S) { const c = DN.stageChart(s), r = P.play(c).result; assert.equal(s.goals.length, 3, s.id); if (s.foe) { r.win = [1, 2, 3, 4, 5, 6].every(i => DN.Bot.run(c, s.foe.skill, i).score < r.score); assert(s.foe.dancer >= 0 && s.foe.dancer < 6 && s.foe.name.zh && s.foe.name.en); }
    assert.deepEqual(DN.stageCheck(s, r), [true, true, true], s.id + JSON.stringify(s.goals)); const J = new DN.Judge(c); J.update(1e4); const bad = DN.stageCheck(s, J.result()); assert(bad.slice(1).every(x => !x) && (bad[0] === (s.goals[0].k === 'clear')), s.id + ' nothing for nothing ' + bad); assert(DN.stageCheck(s, new DN.Judge(c).result()).every(x => !x), 'left early');
    for (const l of ['zh', 'en']) { DN.lang = l; for (const g of s.goals) { const t = DN.goalText(s, g); assert(t && !/[{}]|undefined|g_/.test(t), t); assert.equal(/[\u4e00-\u9fff]/.test(t), l === 'zh', t); } for (const k in s.mod) assert(DN.T('mod_' + k) && DN.T('modx_' + k)); assert(s.name[l] && DN.CHAPTERS[s.ch].name[l]); }
    assert(DN.stageOpen(s, stars), s.id + ' opens'); if (s.n < 5) assert(!DN.stageOpen(S[s.i + 1], stars)); stars[s.id] = 2 + s.i % 2; }
  assert.equal(new Set(S.map(s => s.id)).size, 42); assert(S.slice(0, 36).every((s, i) => s.id === `${(i / 6 | 0) + 1}-${i % 6 + 1}` && s.mode !== 'star'), 'the stages people have stars for keep their ids');
  DN.lang = 'en'; assert.equal(DN.stageNo(S[0]), '1-1'); assert.equal(DN.stageNo(S[36]), 'S-1'); DN.lang = 'zh'; assert.equal(DN.stageNo(S[41]), '星-6'); assert(S.slice(36).every(s => s.mode === 'star'));
  assert(!DN.stageOpen(S[36], { '1-1': 2 })); assert(DN.stageOpen(S[36], { '1-1': 3 }), 'the star chapter opens early'); assert(!DN.stageOpen(S[37], { '1-1': 3 })); assert(S.every((s, i) => !i || s.song !== S[i - 1].song)); });

test('coins', () => { const c = C.make(song, 'fall', 1), r = P.play(c, { noise: .07, seed: 2 }).result, v = DN.coins(r, {}); assert(Number.isInteger(v) && v >= 45 && v <= 100, String(v)); assert(DN.PRICES.cheap / v >= 2.5 && DN.PRICES.cheap / v <= 5.5, String(v)); assert(DN.coins(r, { win: true, stars: 2, first: true }) > v); const J = new DN.Judge(c); assert.equal(DN.coins(J.result(), {}), 0); J.update(1e4); assert.equal(DN.coins(J.result(), { stars: 0 }), 0); });

test('words in both languages', () => { assert.deepEqual(Object.keys(DN.WORDS.zh).filter(k => /^(g|mod|modx|c)_/.test(k)).sort(), Object.keys(DN.WORDS.en).filter(k => /^(g|mod|modx|c)_/.test(k)).sort()); });
console.log(process.exitCode ? 'some failed' : n + ' passed');
