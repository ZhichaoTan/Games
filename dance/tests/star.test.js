/* node dance/tests/star.test.js : the mode "star": charts that two hands can play, and its rules for taps, swipes, holds and ribbons */
const DN = require('./load.js'), assert = require('assert'), fakes = require('./rules-songs.js')(DN), C = DN.Chart, L = C.LIMITS.star; let n = 0;
const test = (name, f) => { try { f(); n++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + (e.stack || e).split('\n').slice(0, 4).join('\n     ')); process.exitCode = 1; } };
const songs = (DN.SONGS || []).concat(fakes, { ...fakes[2], id: 'fake-drums', grid: { ...fakes[2].grid, m: '.'.repeat(fakes[2].beats * 4) } }), all = f => { for (const s of songs) for (const lv of [0, 1, 2]) f(C.make(s, 'star', lv), s, lv, s.id + ' ' + lv); };

test('charts: on the line, on the grid, not too dense, every kind of note', () => all((c, s, lv, w) => {
  const N = c.notes, T = []; for (let i = 0; i <= s.beats * 4; i++) T.push(C.time(s, i)); const some = t => T.some(x => Math.abs(x - t) < .002); assert(N.length > 25, w); assert(N[0].at >= 4 * c.spb - 1e-6 && (N[N.length - 1].end || N[N.length - 1].at) <= (s.beats - 3) * c.spb, w);
  N.forEach((n, i) => { assert.equal(n.i, i); if (i) assert(n.at >= N[i - 1].at); assert(some(n.at), w); assert(n.lane >= 0 && n.lane < 5); if (n.end) assert(some(n.end) && n.end - n.at > .35, w + ' hold ' + (n.end - n.at)); if (n.dir) { assert(!n.end && Math.abs(n.dir) === 1 && n.lane + n.dir >= 0 && n.lane + n.dir < 5, w); }
    if (n.way) { assert(n.way[0].at === n.at && n.way[0].lane === n.lane && n.way.length > 1 && n.way.length <= L.bends[lv] + 1, w); for (let k = 1; k < n.way.length; k++) { const a = n.way[k - 1], b = n.way[k]; assert(some(b.at) && b.lane >= 0 && b.lane < 5 && b.lane !== a.lane && Math.abs(b.lane - a.lane) <= (lv === 2 ? 2 : 1), w); assert(b.at - a.at >= L.seg[lv] - 1e-6, w + ' bend too soon'); } assert(n.end - n.way[n.way.length - 1].at >= L.seg[lv] - .01, w + ' short tail'); }
    if (n.two !== undefined) { const m = N[n.two]; assert(m.two === i && m.at === n.at && m.lane !== n.lane, w); }
    let k = 0; for (let j = i; j >= 0 && n.at - N[j].at < 1 - 1e-6; j--) k++; assert(k <= L.peak[lv] * 1.4, w + ' crowd ' + k); });
  const nps = N.length / (N[N.length - 1].at - N[0].at); assert(nps <= L.avg[lv][1] * 1.1 && nps >= L.avg[lv][0] * .55, w + ' ' + nps); for (let l = 0; l < 5; l++) assert(N.filter(n => n.lane === l).length / N.length > .06, w + ' point ' + l + ' is empty'); if (lv || s.beats > 100) assert(N.some(n => n.way) && N.some(n => n.dir), w + ' ribbons and swipes'); if (lv) assert(N.some(n => n.two !== undefined), w + ' pairs'); }));

test('charts: two hands are enough, never crossed', () => all((c, s, lv, w) => {
  const N = c.notes, busy = []; let was = [null, null];
  for (const n of N) { const now = N.filter(q => q.at <= n.at + 1e-6 && (q.end || q.at) >= n.at - 1e-6); assert(now.length <= 2, w + ' three at once ' + n.at); if (lv === 0) assert(now.length === 1, w + ' easy: one at a time ' + n.at);
    for (const q of N) if (q !== n && q.end && q.at < n.at + 1e-6 && q.end > n.at - .1) { const a = C.laneAt(q, n.at), all = (q.way || [q]).map(x => x.lane); assert(!all.includes(n.lane), w + ' a note on the way of a ribbon ' + n.at); if (n.dir) assert(!all.includes(n.lane + n.dir), w + ' swipe into a ribbon'); } }
  for (let l = 0; l < 5; l++) { let e = -9; for (const n of N) if (n.lane === l) { assert(n.at - e >= .19, w + ' same point too soon ' + (n.at - e)); e = n.end && !n.way ? n.end : n.at; } }
  for (const n of N) if (n.dir) for (const q of N) if (q !== n && q.lane === n.lane + n.dir) assert(Math.abs(q.at - n.at) > .19, w + ' a note where a swipe goes ' + n.at); }));

test('the mirror and the seed', () => { const s = fakes[1], a = C.make(s, 'star', 1), b = C.make(s, 'star', 1, { mod: { mirror: 1 } }); assert.deepEqual(a.notes.map(n => 4 - n.lane + '/' + -(n.dir || 0)).sort(), b.notes.map(n => n.lane + '/' + (n.dir || 0)).sort()); assert(C.make(s, 'star', 1, { mod: { fast: 1.3 } }).pre < a.pre); });

const song = fakes[1], mk = l => { const notes = l.map((x, i) => ({ i, ...x })), c = { mode: 'star', lv: 1, song, mod: {}, spb: 60 / song.bpm, notes }; c.total = notes.reduce((a, x) => a + C.parts(x), 0); return c; };
const play = (l, f, to) => { const ev = [], J = new DN.Judge(mk(l), { onEvent: e => ev.push(e) }); f(J); J.update(to || 9); return ev.filter(e => e.type === 'judge').map(e => e.j + (e.bend ? '~' : e.long ? '+' : '')).join(); };
test('taps: reach, the nearer point, keys', () => {
  assert.equal(play([{ lane: 2, at: 1 }], J => J.down(1, 2.5, 0, 1.01)), 'perfect'); assert.equal(play([{ lane: 2, at: 1 }], J => J.down(1, 2.8, 0, 1)), 'miss'); assert.equal(play([{ lane: 2, at: 1 }], J => J.press(2, 1.0)), 'perfect'); assert.equal(play([{ lane: 2, at: 1 }], J => J.press(3, 1.0)), 'miss');
  const J = new DN.Judge(mk([{ lane: 1, at: 1 }, { lane: 2, at: 1 }])); assert.equal(J.down(1, 1.6, 0, 1), 1); assert.equal(J.down(2, 1.1, 0, 1), 0); const K = new DN.Judge(mk([{ lane: 1, at: 1.15 }, { lane: 2, at: 1 }])); assert.equal(K.down(1, 1.45, 0, 1), 1, 'the one that is due'); });
test('swipes: the move, no move, the wrong way, keys, through', () => {
  const N = [{ lane: 1, at: 1, dir: 1 }], M = (a, b) => J => { J.down(1, 1, 0, a); J.move(1, 1 + b * .2, 0, a + .03); J.move(1, 1 + b * .6, 0, a + .06); J.up(1, a + .1); };
  assert.equal(play(N, M(1, 1)), 'perfect'); assert.equal(play(N, M(1, -1)), 'good'); assert.equal(play(N, J => { J.down(1, 1, 0, 1); J.up(1, 1.05); }), 'good'); assert.equal(play(N, J => J.down(1, 1, 0, 1)), 'good', 'left lying'); assert.equal(play(N, () => {}), 'miss');
  assert.equal(play(N, J => { J.press(1, 1); J.press(2, 1.1); J.release(1, 1.2); }), 'perfect'); assert.equal(play(N, J => { J.press(1, 1); J.release(1, 1.05); J.press(2, 1.15); }), 'perfect'); assert.equal(play(N, J => { J.press(1, 1); J.release(1, 1.1); }), 'good');
  assert.equal(play(N, J => { J.down(1, .8, 0, .8); J.move(1, .85, 0, .97); J.move(1, 1.2, 0, 1.0); }), 'perfect', 'a finger that is already there');
  assert.equal(play([{ lane: 1, at: 1, dir: 1 }, { lane: 2, at: 1.4 }], J => { J.press(1, 1); J.press(2, 1.1); J.release(2, 1.2); J.press(2, 1.4); }), 'perfect,perfect', 'the second key does not eat the next note'); });
const R = [{ lane: 1, at: 1, end: 3, way: [{ at: 1, lane: 1 }, { at: 2, lane: 2 }] }];
test('holds and ribbons', () => {
  const go = (at2, up, x) => J => { J.down(1, 1, 0, 1); if (at2) J.move(1, x || 2, 0, at2); J.up(1, up); };
  assert.equal(play(R, go(2.02, 3.02)), 'perfect,perfect~,perfect+'); assert.equal(play(R, go(1.93, 2.9)), 'perfect,perfect~,perfect+'); assert.equal(play(R, go(2.15, 3)), 'perfect,great~,perfect+'); assert.equal(play(R, go(2.24, 3)), 'perfect,good~,perfect+');
  assert.equal(play(R, go(0, 3)), 'perfect,miss~,great+'); assert.equal(play(R, go(0, 1.1)), 'perfect,miss~,miss+'); assert.equal(play(R, () => {}), 'miss,miss~,miss+');
  assert.equal(play(R, J => { J.press(1, 1); J.press(2, 2); J.release(1, 2.1); J.release(2, 3); }), 'perfect,perfect~,perfect+', 'keys change over'); assert.equal(play(R, J => { J.down(1, 1, 0, 1); J.up(1, 1.95); J.down(2, 2, 0, 2.03); J.up(2, 3); }), 'perfect,perfect~,perfect+', 'another finger');
  assert.equal(play(R, J => { J.down(1, 1, 0, 1.35); J.move(1, 2, 0, 2); J.up(1, 3); }), 'miss,perfect~,perfect+', 'caught on the way'); assert.equal(play([{ lane: 3, at: 1, end: 2 }], J => { J.down(1, 3, 0, 1); J.up(1, 1.5); J.down(1, 3, 0, 1.6); J.up(1, 2); }), 'perfect,perfect+', 'a slip');
  const J = new DN.Judge(mk(R)); J.update(1e4); assert.equal(J.state.judged, 3); assert.equal(J.live.length, 0); });
test('a bot that is good plays it well, a weak one does not', () => all((c, s, lv, w) => { assert(DN.Bot.run(c, 5, 1).acc > .97, w); assert(DN.Bot.run(c, 0, 1).acc < .8, w); }));
console.log(process.exitCode ? 'some failed' : n + ' passed');
