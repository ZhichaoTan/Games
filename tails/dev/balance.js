/* node tails/dev/balance.js [name=value ...]   how fair are the 3D races? Whole races without pictures, on all processors.
   Six runners of the same skill; every animal runs equally often, on every track, from every place on the grid; nobody waits for anybody (no player to follow).

   races=2400   how many races          who=mix     mix | b0..b5 (the computer, by level) | h0.6 (a stand-in for a person, 0..1)
                                            party = six different ones in every race: does the better one still win?   solo = one stand-in for a person against five of the computer, who wait and hurry as in the game (use show=solo)
   speed=1  rule=  sw=party,moon        tracks=farm1,snow2    core=folder   the rules from another folder, to compare before and after
   only=st|perk|skill   with nothing but the numbers of the animals, their talents, or their skills
   tune=3   looks in so many rounds for the top speeds (st.spd) with which everybody wins equally often, and prints them; out=file.json writes them there. st=file.json reads such numbers
   set=BEHIND.speed:.05,RULES.DASH:1.4   other numbers of the rules, just for this run
   show=kinds   kinds: how often each animal wins. fit = the same worked out from all places, not only the first: much less luck in it
                worlds: the fit for every place of the map    who: the fit for every kind of player    sides: for people and for the computer    heads (with who=party): how often each kind of player wins
                snow: does a lead grow by itself? who leads after a part of the race and who wins, and what becomes of 12 m that somebody is given, of a fall, of a gear */
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), fs = require('fs'), path = require('path'), os = require('os');
const A = isMainThread ? Object.assign({ races: 2400, who: 'mix', speed: 1, rule: '', sw: '', tracks: '', core: '', show: 'kinds', seed: 1, only: '', tune: 0, out: '', st: '', set: '' }, Object.fromEntries(process.argv.slice(2).map(q => q.split('=')))) : workerData.A;
const TT = A.core ? (() => { const d = path.resolve(A.core); for (const f of fs.readdirSync(d).filter(f => f.endsWith('.js')).sort()) require(path.join(d, f)); return globalThis.TT; })() : require('../tests/load.js');
for (const a of Object.values(TT.ANIMALS)) { if (A.only && A.only !== 'st') a.st = { spd: 1, acc: 1, turn: 1, wt: 1, dash: 1 }; if (A.only && A.only !== 'perk') a.perk = ''; }
const SPD = isMainThread ? (A.st ? JSON.parse(fs.readFileSync(A.st, 'utf8')) : {}) : workerData.SPD; for (const k in SPD) TT.ANIMALS[k].st.spd = SPD[k];
for (const q of A.set.split(',')) if (q) { const [k, v] = q.split(':'), L = k.split('.'), e = L.pop(); L.reduce((o, n) => o[n], TT)[e] = +v; }
const K = Object.keys(TT.ANIMALS), TR = TT.TRACKS.filter(t => !A.tracks || A.tracks.split(',').includes(t.id) || A.tracks.split(',').includes(t.world)), MIX = ['h.35', 'b1', 'h.6', 'b2', 'h.85', 'b3'], SOLO = [[0, .3], [1, .55], [2, .85], [3, 1], [4, 1], [5, 1]], WHO = A.who === 'mix' ? MIX : A.who === 'party' ? ['party'] : A.who === 'solo' ? SOLO.map(q => 'solo' + q[0]) : A.who.split(',');
const head = (w, seed) => w[0] === 'h' ? new TT.Human(+w.slice(1), seed) : new TT.Bot(+w.slice(1), seed), DT = 1 / 60;
/* the animals of race i: dealt out like cards, so that everybody runs equally often */
const deal = i => { const n = Math.floor(K.length / 6), d = Math.floor(i / n), r = TT.rng(d * 77 + 5 + A.seed * 1009), L = K.slice(); for (let a = L.length - 1; a > 0; a--) { const b = Math.floor(r() * (a + 1)); [L[a], L[b]] = [L[b], L[a]]; } return L.slice((i % n) * 6, (i % n) * 6 + 6); };
const make = i => { const w = WHO[i % WHO.length], def = TR[Math.floor(i / WHO.length) % TR.length], sw = {}, who = j => w === 'party' ? MIX[(j + i) % 6] : w.startsWith('solo') ? (j ? 'b' + w[4] : 'h' + SOLO[+w[4]][1]) : w; for (const k of String(A.sw).split(',')) if (k) sw[k] = 1; const R = new TT.Race({ track: TT.buildTrack(def), runners: deal(i).map((kind, j) => ({ kind, bot: head(who(j), i * 13 + j * 7 + 1 + A.seed * 5003) })), seed: i + 1 + A.seed * 7919, level: w[0] === 'b' ? +w.slice(1) : w.startsWith('solo') ? +w[4] : 2, speed: +A.speed, rule: A.rule, sw, skills: !A.only || A.only === 'skill' }); R.lead = w.startsWith('solo') ? R.R[0] : null; return { R, w, def, heads: R.R.map((r, j) => who(j)) }; };
const run = (R, end) => { let n = 0; while (R.done < 6 && R.t < end && n++ < 60 * 400) { R.step(DT); R.ev.length = 0; } };

/* one race from start to finish, with a look at the order on the way */
function whole(i) {
  const { R, w, def, heads } = make(i), at = [.2, .4, .6, .8], look = [], L = R.T.len; let n = 0, q = 0, first = -1, turns = 0; while (R.done < 6 && n++ < 60 * 400) { R.step(DT); R.ev.length = 0; if (R.t > 6 && R.done === 0) { const f = R.order[0].id; if (first >= 0 && f !== first) turns++; first = f; } if (q < 4 && R.order[0].s >= L * at[q]) { const o = R.order, v = 12; look.push([o.map(r => r.id), (o[0].s - o[1].s) / v, (o[0].s - o[5].s) / v]); q++; } }
  return { i, w, heads, world: def.world, kinds: R.R.map(r => r.kind), place: R.R.map(r => r.place), time: R.R.map(r => r.finish || 999), hits: R.R.map(r => r.hits), look, turns };
}
/* the same race twice, once with a push for one runner after 14 seconds: metres on the others afterwards, against the race without it */
const PUSH = { far: r => { r.s += 12; r.ps = r.s; }, back: r => { r.s -= 12; r.ps = r.s; }, fall: (r, R) => { r.safe = r.veil = r.shield = r.big = r.rocket = r.board = r.mirror = 0; r.wool = 0; const sk = r.sk; r.sk = 0; R.knock(r, 'crash', { kind: 'rock' }); r.sk = sk && 0; }, gear: (r, R) => { if (r.gear < 4) R.shift(r, 1); else { r.gear = 3; r.gm = 0; } } };
function pair(i, how) {
  const out = []; for (const use of [0, 1]) { const { R } = make(i); run(R, 14); const r = R.R[i % 6], g0 = r.gear, gap = () => r.s - R.R.reduce((a, q) => a + (q === r ? 0 : q.s), 0) / 5, a = gap(); if (use && r.air < 1 && r.tum <= 0) PUSH[how](r, R); const row = []; for (const t of [17, 24, 34]) { run(R, t); row.push(gap() - a); } out.push(row, g0); }
  const s = how === 'gear' && out[1] >= 4 ? -1 : 1; return out[0].map((v, j) => (out[2][j] - v) * s);
}
if (!isMainThread) { const o = workerData, out = []; for (let i = o.from; i < o.to; i += o.step) out.push(o.how ? pair(i, o.how) : whole(i)); parentPort.postMessage(out); }

const pool = (n, how) => { const c = Math.min(os.cpus().length, n); return Promise.all(Array.from({ length: c }, (_, k) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { A, SPD, from: k, to: n, step: c, how } }); w.on('message', ok); w.on('error', no); }))).then(L => L.flat()); };
/* the strength of every animal from the whole order of every race (Plackett and Luce), and how often it would win against five others */
function fit(L) {
  const n = K.length, id = Object.fromEntries(K.map((k, i) => [k, i])), O = L.map(q => q.kinds.map((k, j) => [q.place[j], id[k]]).sort((a, b) => a[0] - b[0]).map(e => e[1])); let w = new Array(n).fill(1); const W = new Array(n).fill(.5); for (const o of O) for (let j = 0; j < 5; j++) W[o[j]]++;
  for (let it = 0; it < 120; it++) { const D = new Array(n).fill(.5); for (const o of O) { let sum = o.reduce((a, k) => a + w[k], 0); for (let j = 0; j < 5; j++) { const v = 1 / sum; for (let m = j; m < 6; m++) D[o[m]] += v; sum -= w[o[j]]; } } w = W.map((v, k) => v / D[k]); const m = Math.exp(w.reduce((a, v) => a + Math.log(v), 0) / n); w = w.map(v => v / m); }
  const r = TT.rng(99); return Object.fromEntries(K.map((k, i) => { let s = 0; for (let t = 0; t < 3000; t++) { const P = new Set(); while (P.size < 5) { const j = Math.floor(r() * n); if (j !== i) P.add(j); } let d = w[i]; for (const j of P) d += w[j]; s += w[i] / d; } return [k, s / 30]; }));
}
const mean = L => L.reduce((a, b) => a + b, 0) / Math.max(1, L.length), sd = L => { const m = mean(L); return Math.sqrt(mean(L.map(v => (v - m) ** 2))); }, f1 = (v, n) => v.toFixed(1).padStart(n || 6), split = (L, f) => { const o = {}; for (const q of L) (o[f(q)] = o[f(q)] || []).push(q); return o; };
async function main() {
  const T0 = Date.now(), N = +A.races; if (+A.tune) {
    for (const k of K) if (!SPD[k]) SPD[k] = TT.ANIMALS[k].st.spd; const S0 = A.seed; for (let i = 0; i < +A.tune; i++) { A.seed = +S0 + i * 17; const f = fit(await pool(N)), V = K.map(k => f[k]); console.log('round ' + (i + 1) + '   lowest ' + f1(Math.min(...V), 0) + '   highest ' + f1(Math.max(...V), 0) + '   spread (sd) ' + sd(V).toFixed(2)); const w = [.0027, .0022, .0016, .0012][Math.min(3, i)]; for (const k of K) SPD[k] += (mean(V) - f[k]) * w; }
    for (const k of K) SPD[k] = +SPD[k].toFixed(4); if (A.out) fs.writeFileSync(A.out, JSON.stringify(SPD)); console.log(K.map(k => k + ' ' + SPD[k].toFixed(4)).join('   ')); console.log(((Date.now() - T0) / 1000).toFixed(0) + ' s'); return; }
  const show = A.show.split(','), L = show.some(s => ['kinds', 'worlds', 'who', 'sides', 'lead', 'heads', 'solo'].includes(s)) || show.includes('snow') ? await pool(N) : [];
  if (show.includes('kinds')) {
    const S = Object.fromEntries(K.map(k => [k, { n: 0, w: 0, p: [], t: [], h: 0 }])); for (const q of L) { const m = mean(q.time); q.kinds.forEach((k, j) => { const s = S[k]; s.n++; if (q.place[j] === 1) s.w++; s.p.push(q.place[j]); s.t.push((q.time[j] / m - 1) * 100); s.h += q.hits[j]; }); }
    const f = fit(L), a = fit(L.filter((q, i) => i % 2)), b = fit(L.filter((q, i) => !(i % 2))); console.log('animal      wt   races  wins%   fit%  place  time%   falls'); for (const k of K.slice().sort((x, y) => f[y] - f[x])) { const s = S[k]; console.log(k.padEnd(10), String(TT.ANIMALS[k].st.wt).padStart(5), String(s.n).padStart(6), f1(100 * s.w / s.n), f1(f[k]), mean(s.p).toFixed(2).padStart(6), mean(s.t).toFixed(2).padStart(6), (s.h / s.n).toFixed(2).padStart(6)); }
    const V = K.map(k => f[k]), wt = K.map(k => Math.log(TT.ANIMALS[k].st.wt)), mv = mean(V), mw = mean(wt); console.log('fair = 16.7   lowest ' + f1(Math.min(...V), 0) + '   highest ' + f1(Math.max(...V), 0) + '   spread (sd) ' + sd(V).toFixed(2) + '   light against heavy (r) ' + (mean(V.map((v, i) => (v - mv) * (wt[i] - mw))) / sd(V) / sd(wt)).toFixed(2) + '   error of a fit about ' + (sd(K.map(k => a[k] - b[k])) / 2).toFixed(2));
  }
  for (const [name, by] of [['worlds', q => q.world], ['who', q => q.w], ['sides', q => q.w[0] === 'h' ? 'people' : 'comp.']]) if (show.includes(name)) { const G = split(L, by), F = {}, C = Object.keys(G); for (const c of C) F[c] = fit(G[c]); console.log('fit%'.padEnd(10), C.map(c => c.slice(0, 6).padStart(7)).join('')); for (const k of K) console.log(k.padEnd(10), C.map(c => f1(F[c][k], 7)).join('')); console.log('sd'.padEnd(10), C.map(c => sd(K.map(k => F[c][k])).toFixed(1).padStart(7)).join('')); }
  if (show.includes('solo')) { console.log('level  skill   wins%   top 3%   place   time (s)   falls   first to last (s)'); for (const [l, k] of SOLO) { const M = L.filter(q => q.w === 'solo' + l), P = M.map(q => q.place[0]); console.log(String(l).padEnd(6), k.toFixed(2), f1(100 * mean(P.map(p => p === 1 ? 1 : 0)), 8), f1(100 * mean(P.map(p => p < 4 ? 1 : 0)), 8), mean(P).toFixed(2).padStart(7), mean(M.map(q => q.time[0])).toFixed(1).padStart(9), mean(M.map(q => q.hits[0])).toFixed(1).padStart(8), mean(M.map(q => Math.max(...q.time) - Math.min(...q.time))).toFixed(1).padStart(12)); } }
  if (show.includes('heads')) { console.log('player     wins%   top 3%   place   time%   falls'); for (const w of MIX) { const P = [], T = [], H = []; for (const q of L) q.heads.forEach((k, j) => { if (k !== w) return; P.push(q.place[j]); T.push((q.time[j] / mean(q.time) - 1) * 100); H.push(q.hits[j]); }); console.log(w.padEnd(9), f1(100 * mean(P.map(p => p === 1 ? 1 : 0))), f1(100 * mean(P.map(p => p < 4 ? 1 : 0)), 8), mean(P).toFixed(2).padStart(7), mean(T).toFixed(2).padStart(7), mean(H).toFixed(2).padStart(7)); } }
  if (show.includes('snow') || show.includes('lead')) {
    console.log('after      leader wins%   leader in top 2%   last gets into top 3%   first to second (s)   first to last (s)'); for (let q = 0; q < 4; q++) { const M = L.filter(r => r.look.length > q); console.log((20 * (q + 1) + '%').padEnd(10), f1(100 * mean(M.map(r => r.place[r.look[q][0][0]] === 1 ? 1 : 0)), 8), f1(100 * mean(M.map(r => r.place[r.look[q][0][0]] <= 2 ? 1 : 0)), 17), f1(100 * mean(M.map(r => r.place[r.look[q][0][5]] <= 3 ? 1 : 0)), 19), mean(M.map(r => r.look[q][1])).toFixed(2).padStart(20), mean(M.map(r => r.look[q][2])).toFixed(2).padStart(20)); }
    const E = L.map(r => r.time.slice().sort((a, b) => a - b)); console.log('finish'.padEnd(58), mean(E.map(t => t[1] - t[0])).toFixed(2).padStart(17), mean(E.map(t => t[5] - t[0])).toFixed(2).padStart(20)); console.log('the lead changes hands ' + mean(L.map(r => r.turns)).toFixed(1) + ' times a race');
  }
  if (show.includes('snow') || show.includes('push')) for (const [how, text] of [['far', '12 m given'], ['back', '12 m taken'], ['fall', 'a fall'], ['gear', 'one gear more']]) { const P = await pool(N, how); console.log(text.padEnd(16), 'metres after 3 s, 10 s, 20 s: ' + [0, 1, 2].map(j => f1(mean(P.map(q => q[j])), 7)).join(' ') + '   (error ' + (sd(P.map(q => q[2])) / Math.sqrt(P.length)).toFixed(1) + ')'); }
  console.log(((Date.now() - T0) / 1000).toFixed(0) + ' s');
}
if (isMainThread) main();
