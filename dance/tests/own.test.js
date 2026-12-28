/* node dance/tests/own.test.js [-v] : finding the beat (core/15-beat.js) in made-up music whose tempo and bar line are known, and, where ffmpeg is there, in the game's own songs */
const assert = require('assert'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), DN = require('./load.js'), B = DN.Beat, SR = 22050, V = process.argv.includes('-v'), TAU = Math.PI * 2;

/* ---- a small band. o: bpm or tempo(beat), secs, lead (silence before beat 0), style, swing, soft (beats of quiet intro), noise */
function band(o) {
  const n = Math.floor(o.secs * SR), x = new Float32Array(n), r = DN.rng(o.name || 'band'), T = 60 / (o.bpm || 120), at = [o.lead || 0], end = o.secs - .5; for (let i = 0; at[i] < end; i++) at.push(at[i] + (o.tempo ? 60 / o.tempo(i) : T));
  const time = b => { const i = Math.min(at.length - 2, Math.floor(b)), f = b - i; return at[i] + (at[i + 1] - at[i]) * f; }, add = (t, d, f) => { const a = Math.round(t * SR), z = Math.min(n, a + Math.floor(d * SR)); for (let i = Math.max(0, a); i < z; i++) x[i] += f((i - a) / SR); };
  const kick = (t, g) => { let p = 0; add(t, .22, s => { p += (48 + 110 * Math.exp(-s / .018)) / SR; return g * (Math.sin(TAU * p) * Math.exp(-s / .07) + .25 * (r() - .5) * Math.exp(-s / .003)); }); }, snare = (t, g) => { let l = 0; add(t, .2, s => { const w = r() * 2 - 1, h = w - l; l = w * .6 + l * .4; return g * (.55 * h * Math.exp(-s / .05) + .3 * Math.sin(TAU * 190 * s) * Math.exp(-s / .03)); }); }, hat = (t, g) => { let l = 0; add(t, .06, s => { const w = r() * 2 - 1, h = w - l; l = w; return g * .3 * h * Math.exp(-s / .014); }); };
  const hz = m => 440 * 2 ** ((m - 69) / 12), saw = (p, k) => { let s = 0; for (let h = 1; h <= k; h++) s += Math.sin(TAU * p * h) / h; return s * .6; }, note = (t, d, m, g, k, att = .006) => { const f = hz(m); add(t, d, s => g * saw(f * s, k) * Math.min(1, s / att) * Math.min(1, (d - s) / .03)); };
  const chords = [[57, 60, 64, 45], [53, 57, 60, 41], [48, 52, 55, 36], [55, 59, 62, 43]], N = at.length - 1, sw = e => e % 1 === .25 || e % 1 === .75 ? e + (o.swing || 0) / 4 : e;
  for (let b = 0; b + 1 < N; b++) {
    const q = b % 4, c = chords[(b >> 2) % 4], loud = b < (o.soft || 0) ? .12 : (b >> 4) % 4 === 3 || (b >> 4) % 4 === 2 ? 1 : .7, S = o.style || 'pop', K = (e, g) => kick(time(b + sw(e)), g * loud), Sn = (e, g) => snare(time(b + sw(e)), g * loud), Ha = (e, g) => hat(time(b + sw(e)), g * loud);
    if (q === 0) for (const m of c.slice(0, 3)) note(time(b), (time(Math.min(N, b + 4)) - time(b)) * .97, m, .045 * Math.max(.4, loud), 6, .02);
    if (b >= (o.soft || 0) || S === 'pop') {
      if (S === 'house') { K(0, .8); if (q & 1) Sn(0, .5); Ha(.5, .7); Ha(.25, .2); Ha(.75, .2); }
      else if (S === 'hiphop') { if (q === 0) { K(0, .8); K(.75, .5); } if (q === 2) K(.5, .7); if (q & 1) Sn(0, .7); for (const e of [0, .5]) Ha(e, .5); if (q === 3) Ha(.75, .3); }
      else if (S === 'dnb') { if (q === 0) K(0, .8); if (q === 2) K(.5, .8); if (q & 1) Sn(0, .8); for (const e of [0, .5]) Ha(e, .5); }
      else if (S === 'pop') { if (q === 0 || q === 2) K(0, .8); if (q === 2) K(.5, .5); if (q & 1) Sn(0, .6); for (const e of [0, .25, .5, .75]) Ha(e, e % .5 ? .2 : .5); }
    }
    const bg = .16 * loud, d = (time(b + 1) - time(b)); if (S === 'house') note(time(b + .5), d * .42, c[3], bg * 1.4, 5); else if (S === 'dnb') { if (q === 0) note(time(b), d * 1.8, c[3], bg, 5); } else for (const e of [0, .5]) note(time(b + sw(e)), d * .4, c[3], bg, 5);
    if ((b >> 4) % 2) for (const e of [0, .5]) if (r() < .75) note(time(b + e), d * .45, c[r.int(3)] + 12 + (r() < .3 ? 12 : 0), .09 * loud, 4);
  }
  const g = o.noise || 0; if (g) for (let i = 0; i < n; i++) x[i] += (r() * 2 - 1) * g; x.zero = time(0); x.time = time; x.beats = N; return x;
}
const wrap = (v, m) => ((v % m) + m * 1.5) % m - m / 2, out = [];
/* what came out against what is true: tempo, distance to the nearest beat in ms, bar line, first beat of the phrase */
function judge(name, x, bpm, zero, o) {
  const t0 = Date.now(), an = B.analyse(x), ms = Date.now() - t0, p = B.plan(an), T = 60 / bpm, d = p ? p.cut.t0 - zero : 0, r = { name, bpm, got: p ? 60 / p.cut.spb : 0, tempo: p ? Math.abs(60 / p.cut.spb / bpm - 1) < .0002 : false, oct: p && [.5, 2].some(m => Math.abs(60 / p.cut.spb / bpm / m - 1) < .0002), err: wrap(d, T) * 1000, bar: Math.abs(wrap(d, 4 * T)) < .05, phrase: Math.abs(wrap(d, 16 * T)) < .05, ms, p, an }; r.beat = Math.abs(r.err) < 25; out.push(r);
  if (V) console.log(name.padEnd(22), 'bpm', String(bpm).padStart(6), '->', r.got.toFixed(2).padStart(6), 'beat', r.err.toFixed(1).padStart(6), 'ms', r.beat ? '' : 'OFF', 'bar', r.bar ? 'ok' : 'no ', 'phrase', r.phrase ? 'ok' : 'no', an.steady ? '' : 'follows', 'fit', p ? p.fit.toFixed(1) : '-', 'bars', p ? p.beats / 4 : 0, ms + ' ms'); return r;
}
/* anything that is not right for the rest of the game */
function sound(p, w) {
  assert(p.beats % 16 === 0 && p.beats > 0, w); let at = 0; for (const s of p.secs) { assert.equal(s.at, at, w); assert(s.n % 16 === 0 && s.e >= 0 && s.e <= 1 && 'intro verse pre chorus break bridge outro'.split(' ').includes(s.kind), w); at += s.n; } assert.equal(at, p.beats, w); assert(p.secs.some(s => s.kind === 'chorus'), w);
  for (const k of 'ksh') { assert.equal(p.grid[k].length, p.beats * 4, w); assert(/^[xo.]+$/.test(p.grid[k]), w); } assert.equal(p.grid.m.length, p.beats * 4, w); assert(/^[a-z.-]+$/.test(p.grid.m) && !/\.-/.test(p.grid.m) && p.grid.m[0] !== '-', w); assert(p.lv[0] < p.lv[1] && p.lv[1] < p.lv[2] && p.lv[0] >= 1 && p.lv[2] <= 10, w); assert(p.root >= 0 && p.root < 12 && p.len > p.beats * p.cut.spb, w);
  const s = { ...p, id: 'own-test', name: { zh: 'x', en: 'x' } }; for (const m of DN.Chart.MODES) for (const lv of [0, 1, 2]) { const c = DN.Chart.make(s, m, lv, {}); assert(c.total > p.beats / (m === 'classic' ? 12 : 6), w + ' ' + m + lv + ' ' + c.total); for (const n of c.notes || c.rounds) assert(n.at >= 0 && n.at < p.beats * p.cut.spb, w); } const c = DN.Choreo.make(s, 'a'); assert(c.list.length > 2 && c.beats === p.beats, w);
}
const CASES = [
  { name: 'pop 100', bpm: 100, secs: 60 }, { name: 'pop 113.4', bpm: 113.4, secs: 70, lead: .8 }, { name: 'pop 128, noise', bpm: 128, secs: 50, lead: .31, noise: .12 }, { name: 'pop 92, swing', bpm: 92, secs: 60, swing: .33, lead: .5 }, { name: 'house 124, offbeat bass', bpm: 124, secs: 70, style: 'house', lead: 1.7 }, { name: 'house 138', bpm: 138, secs: 60, style: 'house' },
  { name: 'hip-hop 87', bpm: 87, secs: 70, style: 'hiphop', lead: .4 }, { name: 'drum and bass 174', bpm: 174, secs: 60, style: 'dnb', lead: .2 }, { name: 'drum and bass 160', bpm: 160, secs: 60, style: 'dnb', lead: .2 }, { name: 'soft intro 118', bpm: 118, secs: 80, soft: 32, lead: .6 }, { name: '4 s of silence', bpm: 105, secs: 60, lead: 4 }, { name: 'hip-hop 81.25', bpm: 81.25, secs: 60, style: 'hiphop' }, { name: 'long 126', bpm: 126, secs: 280, style: 'house', lead: 2.2 },
];
for (const c of CASES) { const x = band(c), r = judge(c.name, x, c.bpm, x.zero); if (r.oct) { r.tempo = null; const q = B.plan(r.an, { mul: c.bpm / r.got }); r.bar = Math.abs(wrap(q.cut.t0 - x.zero, 240 / c.bpm)) < .05; } sound(r.p, c.name); if (c.secs > 200) { assert(r.p.len <= 151 && r.p.long); const w = B.plan(r.an, { whole: 1 }); assert(w.beats * 60 / c.bpm > 250 && w.len <= 301); sound(w, 'whole'); } }
/* the player's own corrections */
{ const x = band(CASES[0]), an = B.analyse(x), p = B.plan(an), q = B.plan(an, { beat: 1, ms: 10 }), h = B.plan(an, { mul: .5 }), d = B.plan(an, { mul: 2 }), e = B.plan(an, { half: 1 }), near = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' ' + b); near(wrap(q.cut.t0 - p.cut.t0 - .61, 2.4), 0); near(h.bpm, p.bpm / 2); near(d.bpm, p.bpm * 2); near(Math.abs(wrap(e.cut.t0 - p.cut.t0 - .3, .6)) % .3, 0); for (const z of [q, h, d, e]) sound(z, 'corrected'); }
/* players who breathe: the tempo moves by 2 % either way; the bent sound has its beats on the straight line */
for (const [name, k] of [['drifts 1 %', .01], ['drifts 2.5 %', .025]]) {
  const x = band({ name, secs: 90, lead: .5, tempo: b => 110 * (1 + k * Math.sin(b / 22)) }), an = B.analyse(x), p = B.plan(an), c = p.cut, map = b => B.src(c, b); let worst = [], s = 0; for (let b = 0; b < p.beats; b++) { const t = map(b); let e = 9; for (let i = 0; i < x.beats; i++) e = Math.abs(x.time(i) - t) < Math.abs(e) ? x.time(i) - t : e; worst.push(Math.abs(e)); }
  worst.sort((a, b) => a - b); const p95 = worst[Math.floor(worst.length * .95)] * 1000, med = worst[worst.length >> 1] * 1000; if (V) console.log(name.padEnd(22), an.steady ? 'line' : 'follows', 'bpm', p.bpm.toFixed(2), 'beats off by', med.toFixed(1), 'ms (half of them),', p95.toFixed(1), 'ms (95 %)', p.warn.join()); assert(p95 < 32 && med < 12, name + ' ' + p95); sound(p, name);
}
/* no beat at all: it says so, or gives nothing */
{ const r = DN.rng('n'), x = new Float32Array(SR * 40); for (let i = 0; i < x.length; i++) x[i] = (r() - .5) * .3 * (1 + Math.sin(i / SR * .7)); const p = B.plan(B.analyse(x)); assert(!p || p.warn.includes('weak')); assert(!B.plan(B.analyse(new Float32Array(SR * 3)))); assert(!B.plan(B.analyse(new Float32Array(SR * 30)))); }
/* the text of make() alone is enough for a worker */
{ const W = (0, eval)('(' + B.make + ')()'), x = band({ name: 'w', bpm: 120, secs: 20 }); assert.deepEqual(W.plan(W.analyse(x)), B.plan(B.analyse(x))); }
const made = out.splice(0); let own = [];
/* the game's own songs: beat 0 is .5 s after the marker click at .1 s (dev/CONTRACT.md) */
let ff = true; try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch (e) { ff = false; console.log('no ffmpeg: the songs of the game are left out'); }
if (ff) for (const s of DN.SONGS) { const f = path.join(__dirname, '../assets', s.file); if (!fs.existsSync(f)) continue; const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1e8 }), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))).subarray(Math.round(.4 * SR)); sound(judge('song ' + s.id, x, s.bpm, .2).p, s.id); } own = out.splice(0);
const sum = (n, l) => { const a = l.map(r => Math.abs(r.err)).sort((x, y) => x - y), c = f => l.filter(f).length + '/' + l.length; console.log(`${n}: tempo ${c(r => r.tempo)}${l.some(r => r.oct) ? ' (half or double: ' + l.filter(r => r.oct).length + ')' : ''}, on the beat ${c(r => r.beat)}, bar line ${c(r => r.bar)}, phrase ${c(r => r.phrase)}; off by ${a[a.length >> 1].toFixed(1)} ms (middle), ${a[a.length - 1].toFixed(1)} ms (worst)`); };
sum('made-up music', made); if (own.length) sum('songs of the game', own);
assert(made.every(r => r.tempo || r.oct)); assert(made.every(r => r.beat)); assert(made.filter(r => r.bar).length >= made.length - 1); assert(own.every(r => r.tempo && r.beat && r.bar)); assert(own.every(r => Math.abs(r.err) < 6));
console.log('own songs ok');
