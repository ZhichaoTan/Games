/* node tails/tests/start.test.js   the start in both views: a tap in the instant of "go", a little beside it, much too early, starting some seconds after the others; and every animal with every skill, because friends may mix them in a room. No pictures, about 15 s */
const TT = require('./load.js'), F = 1 / 60, ST = TT.START, KIND = Object.keys(TT.ANIMALS), SKILL = Object.keys(TT.SKILLS); let n = 0, bad = 0;
const ok = (c, t, x) => { n++; if (!c) { bad++; console.log('FAILED: ' + t, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } }, near = (a, b, d) => Math.abs(a - b) <= d;

/* ---- the rule: one short instant around "go", the same in both views */
{
  const all = []; for (let t = -3.2; t < 1; t += .01) all.push(+t.toFixed(2)); const want = t => t < -2.8 ? '' : t < -.62 ? 'early' : t < -.1 ? 'soon' : t <= .14 ? 'hit' : t <= .5 ? 'late' : '';
  ok(all.every(t => ST.at(t) === want(t)), 'the rule itself', all.filter(t => ST.at(t) !== want(t)).slice(0, 5)); ok(ST.FROM < -.05 && ST.TO > .08 && ST.TO - ST.FROM < .26, 'only an instant counts, a quarter of a second in all', [ST.FROM, ST.TO]);
  ok(ST.at(.3) === 'late' && ST.at(-.3) === 'soon', 'who waits for the word and then reacts is too late, who taps while the 1 stands there is too early');
}

/* ---- the flat lane: an empty one. taps: [seconds from "go", ...] */
const FOES = (m, o) => Array.from({ length: m || 5 }, (_, i) => Object.assign({ g: i + 1, seat: -1, bot: 1, kind: KIND[i + 3], coat: 'a', name: KIND[i + 3], skill: TT.ANIMALS[KIND[i + 3]].skill }, o && o[i]));
const note = G => { G.log.push(...G.ev); G.ev.length = 0; return G; }, lane = (taps, o) => { const G = new TT.Flat(Object.assign({ seed: 4, speed: 1, rule: 'race', goal: 900, level: 1, kind: 'shiba', perk: '', skill: 'gale', foes: [] }, o)); G.L = []; G.at = G.newsAt = G.giantAt = 1e9; G.log = []; G.taps = (taps || []).slice(); while (G.taps[0] < 0) G.ready(G.taps.shift()); return note(G); };
const go = (G, secs, f) => { const e = G.t + secs; while (G.t < e - F / 2 && !G.dead) { if (f) f(G); while (G.taps.length && G.taps[0] <= G.t + F / 2 && G.off) G.ready(G.taps.shift()); G.step(F); note(G); } return G; }, ev = (G, t) => G.log.filter(e => e.t === t).length;
{
  const far = (taps, o) => go(lane(taps, o), 3).s, none = far(), good = far([-.05]), mid = far([-.3]), early = far([-1]);
  ok(good > none + 3 && good < none + 12, 'flat: a tap at "go" gives a flying start', [good, none]); ok(near(mid, none, .01), 'flat: a tap a little early changes nothing', [mid, none]); ok(early < none - 1.5 && early > none - 8, 'flat: much too early costs a moment', [early, none]);
  ok(near(far([.1]), good, .3), 'flat: a moment after "go" still counts', [far([.1]), good]); ok(near(far([.3]), none, .01), 'flat: later it does not'); { const G = go(lane([.1]), .1), v = G.v; go(G, 2 * F); ok(v < G.base * 1.05 && G.v > G.base * 1.9, 'flat: then it goes off at once, like a shot', [v, G.v]); }
  ok(near(far([-1, -.05]), early, .01) && near(far([-.3, 0]), none, .01) && near(far([-.3, .05]), none, .01), 'flat: only the first tap counts'); ok(near(far([-3]), none, .01) && near(far([-3, -.05]), good, .01), 'flat: a tap long before counts for nothing');
  const G = go(lane([-.05]), 4); ok(ev(G, 'start') === 1 && !ev(G, 'early') && !ev(G, 'ready') && !ev(G, 'missed'), 'flat: it is told once', G.log.map(e => e.t)); const v = [go(G, 6).v, go(lane(), 10).v]; ok(near(v[0], v[1], v[1] * .05), 'flat: and it wears off', v); ok(go(lane([0]), 1).top < 9 && go(lane([0]), 1).top > 7, 'flat: the shot is not the top speed of the run', go(lane([0]), 1).top);
  const S = go(lane([-.3]), 1), L = go(lane([.3]), 1), E = lane([-1]); ok(ev(S, 'ready') === 1 && S.log.filter(e => e.t === 'missed' && !e.late).length === 1, 'flat: a little early is told at "go"', S.log); ok(L.log.filter(e => e.t === 'missed' && e.late).length === 1, 'flat: too late is told at once'); ok(ev(E, 'early') === 1, 'flat: the false start is told too');
  /* the computer runners: the better the level, the more often */
  const share = lv => { let a = 0; for (let s = 1; s <= 80; s++) { const G = lane([], { seed: s, level: lv, foes: FOES() }); go(G, .1); a += ev(G, 'rstart'); } return a / 400; }, A = [0, 1, 2, 3, 4, 5].map(share); ok(A.every((x, i) => near(x, ST.BOTS[i], .07)), 'flat: computer runners get it as often as on the 3D tracks', A);
  /* later than the others */
  const H = (late, o) => lane([], Object.assign({ net: 1, g: 0, seat: 0, auth: 1, late, foes: FOES() }, o)); let W = H(3); const s0 = W.s; go(W, 2.9); ok(W.s === s0 && W.v === 0 && W.hearts === 3 && W.foes.every(r => r.s > 15), 'flat: who starts later stands still while the others run', [W.s, W.foes.map(r => r.s)]); go(W, 3); ok(W.s > s0 + 12 && !ev(W, 'start'), 'flat: and then runs', W.s);
  const at = t => { const G = H(3); let done = 0; go(G, 6, G => { if (!done && G.t >= 3 + t - F / 2) { G.inp.jump = 1; done = 1; } }); return G; }, a = at(-.05), b = at(-1), c = at(-9); ok(ev(a, 'start') === 1 && a.s > W.s + 3, 'flat: with a flying start of its own', [a.s, W.s]); ok(ev(b, 'early') === 1 && b.s < W.s - 1.5, 'flat: and a false start of its own', b.s); ok(!ev(c, 'hop') && !ev(c, 'early') && near(c.s, W.s, .6), 'flat: tapping when the others set off does not count, and does not make it jump', [c.s, W.s, c.log.map(e => e.t)]);
  { const G = H(3); go(G, 3.1); G.ready(.1); go(G, 2.9); ok(ev(G, 'start') === 1 && G.s > W.s + 3, 'flat: a moment after the own start counts too', G.s); } ok(H(99).hold === 5 && lane([], { late: 4 }).hold === 0, 'flat: five seconds at most, and only with friends');
}

/* ---- the 3D tracks. at = seconds from the own "go" */
const race = (who, o) => { const R = new TT.Race(Object.assign({ track: TT.buildTrack(TT.TRACKS[0]), seed: 2, level: 1, runners: who }, o)); R.log = []; return R; }, run = (R, to, f) => { while (R.t < to - F / 2) { if (f) f(R); R.step(F); R.log.push(...R.ev); R.ev.length = 0; } return R; }, had = (R, t, id) => R.log.filter(e => e.t === t && (id === undefined || e.r === id)).length;
{
  const tap = (at, late) => { let done = 0; return R => { const r = R.R[0]; if (!done && R.t - (late || 0) >= at - F / 2) { done = 1; if (at < 0) r.inp.jump = 1; else R.ready(r, at); } }; }, one = (at, late) => { const R = race([{ kind: 'shiba', skl: 'gale' }, { kind: 'pig' }]); if (late) { R.R[0].late = late; R.hold = late; } return run(R, 3 + (late || 0), at === null ? null : tap(at, late)); };
  const none = one(null), good = one(-.05), mid = one(-.3), early = one(-1), s = R => R.R[0].s; ok(s(good) > s(none) + 2 && had(good, 'start', 0) === 1, '3D: a tap at "go" gives a flying start', [s(good), s(none)]); ok(near(s(mid), s(none), .01) && !had(mid, 'start', 0), '3D: a tap a little early changes nothing'); ok(s(early) < s(none) - .5 && had(early, 'early', 0) === 1, '3D: much too early costs a moment', [s(early), s(none)]);
  const after = one(.1), slow = one(.3); ok(s(after) > s(none) + 2 && near(s(after), s(good), 1.2) && had(after, 'start', 0) === 1, '3D: a moment after "go" still counts', [s(after), s(good)]); ok(near(s(slow), s(none), .01) && !had(slow, 'start', 0), '3D: later it does not'); ok(slow.log.filter(e => e.t === 'missed' && e.late).length === 1 && mid.log.filter(e => e.t === 'missed' && !e.late).length === 1 && had(mid, 'ready', 0) === 1 && !had(good, 'missed'), '3D: one is told on which side it was');
  { const R = race([{ kind: 'shiba' }]); run(R, .1); const v = R.R[0].v; R.ready(R.R[0], .1); ok(v < 3 && R.R[0].v >= 6 && !R.ready(R.R[0], .12), '3D: then it goes off at once, and only once', [v, R.R[0].v]); } { const f = P => { const R = race([{ kind: 'shiba' }]); R.R[0].P = P; run(R, .1); R.ready(R.R[0], .1); return R.R[0].v; }; ok(f('start') > f('') + 2, '3D: who is quick off the line stays quicker', [f('start'), f('')]); }
  const L = one(null, 4); ok(s(L) > s(none) - .4 && s(L) < s(none) + 4, '3D: who starts four seconds later is as far four seconds later, or a little further, because the road helps whoever is behind', [s(L), s(none)]); ok(L.R[1].s > s(L) + 30, '3D: while the others have run on', [L.R[1].s, s(L)]); const LG = one(-.05, 4), LA = one(.1, 4), LE = one(-1, 4); ok(had(LG, 'start', 0) === 1 && s(LG) > s(L) + 2 && had(LA, 'start', 0) === 1 && s(LA) > s(L) + 2, '3D: with a flying start of its own', [s(LG), s(LA), s(L)]); ok(had(LE, 'early', 0) === 1 && s(LE) < s(L) - .4, '3D: and a false start of its own', s(LE));
  const W = race([{ kind: 'shiba' }, { kind: 'pig' }]); W.R[0].late = 5; W.hold = 5; run(W, 4.9); ok(W.R[0].s === W.R[0].ps && W.R[0].v === 0 && !W.R[0].hits, '3D: it stands on the grid until then', [W.R[0].s, W.R[0].v]);
  /* a whole race with computer runners, one of them late: everybody arrives */
  const Q = race([0, 1, 2, 3, 4, 5].map(i => ({ kind: KIND[i], bot: new TT.Bot(1, 9 + i) }))); Q.R[2].late = Q.hold = 5; while (Q.done < 6 && Q.t < 130) { Q.step(F); Q.ev.length = 0; } ok(Q.done === 6 && Q.R[2].finish > 40, '3D: a race with a late runner comes to its end', Q.R.map(r => r.finish));
}

/* ---- both views: the same tap gives the same, and it is worth the same */
{
  const same = []; for (let t = -2.95; t < .6; t += .05) { const u = +t.toFixed(2), G = lane([]), R = race([{ kind: 'shiba' }]); if (u >= 0) { go(G, .02); run(R, .02); } const a = G.ready(u), b = R.ready(R.R[0], u); if (a !== b || a !== ST.at(u)) same.push([u, a, b]); } ok(!same.length, 'every moment is judged alike in both views', same);
  const won = f => { const a = f(0), b = f(1), at = a.find(q => q[0] >= 8)[1]; return 8 - b.find(q => q[1] >= at)[0]; }, w3 = won(hit => { const R = race([{ kind: 'shiba' }], { items: false }), P = []; if (hit) R.ready(R.R[0], 0); while (R.t < 9) { R.step(F); R.ev.length = 0; P.push([R.t, R.R[0].s]); } return P; }), w2 = won(hit => { const G = lane(hit ? [-.01] : []), P = []; while (G.t < 9) { G.step(F); G.ev.length = 0; P.push([G.t, G.s]); } return P; });
  ok(w3 > .6 && w3 < .9 && near(w3, w2, .12), 'and wins the same time, about three quarters of a second', [w3, w2]);
}

/* ---- in a room everybody may take every skill: each animal with each of them, in both views */
{
  const odd = [], odd2 = []; let used = 0, used2 = 0; for (const k of KIND) for (const q of SKILL) {
    const R = race([{ kind: k, skl: q }, { kind: 'cat', bot: new TT.Bot(1, 3) }], { seed: 5, lead: 0 }), r = R.R[0]; r.bot = new TT.Bot(2, 7); run(R, 1.2); r.energy = 3; r.charge = r.pow = 1; r.inp.skill = 1; run(R, 4.6, R => { r.energy = 3; if (R.tick % 40 === 0) r.inp.skill = 1; }); used += had(R, 'skill', 0) ? 1 : 0; if (!isFinite(r.s + r.x + r.y + r.v) || r.s < 25) odd.push([k, q, r.s]);
    const G = new TT.Flat({ seed: 6, speed: 1, rule: 'race', goal: 900, level: 1, kind: k, perk: TT.ANIMALS[k].perk, skill: q, foes: FOES(2) }), B = new TT.FlatBot(.2); let u = 0; G.pow = 1; for (let i = 0; i < 300 && !G.dead; i++) { B.run(G, F); if (G.pow >= 1) G.inp.skill = 1; G.step(F); if (G.ev.some(e => e.t === 'skill')) u = 1; G.ev.length = 0; } used2 += u; if (!isFinite(G.s + G.p.x + G.v) || G.s < 15) odd2.push([k, q, G.s]);
  }
  const all = KIND.length * SKILL.length; ok(!odd.length, '3D: every animal can run with every skill', odd); ok(!odd2.length, 'flat: every animal can run with every skill', odd2); ok(used === all, '3D: and use it', [used, all]); ok(used2 === all, 'flat: and use it', [used2, all]);
}
console.log(bad ? bad + ' of ' + n + ' checks FAILED' : 'all ' + n + ' checks passed'); process.exit(bad ? 1 : 0);
