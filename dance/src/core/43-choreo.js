/* DN.Moves.clip(id): the states of a move or of a run (a piece of a taped dance: 's28' = tape s from beat 28). DN.Choreo.make(song, seed): what is danced at which beat. Runs in Node. */
(function () {
  'use strict';
  const { Rig, MOVES: M, clamp } = DN, made = {}, Mv = DN.Moves = { caps: null, ready: false };
  Mv.use = buf => { Mv.caps = Rig.unpack(buf); Mv.ready = true; for (const id in made) delete made[id]; };
  /* hands on the tapes: [beat, left, right], from that beat on */
  const HANDS = {
    s: 'r r;28 r p;31 r r;36 o o;40 r r;43 o o;45 r r;48 r o;50 r r;55 o o;60 f f;63 r r;69 f f;71 o o;74 r r;75 o o;80 o o;83 r r;84.5 o r;86 r r;88 o o;91 r r;96.5 o r;98 r r;99 f o;101 r r;102.6 o o;105 r r;106 o o;108 o o;109.6 r p;111 o o;113.6 r p;115 r r;116 p r;117.5 o o;119 r r;120 o o;121 f f;123 r r;123.7 r p;125 r o;126 p r;127 o r;128 r r;131 o o;131.8 r e',
    l: 'r r;34.5 o o;36 r r;39 o o;40 r r;42.5 o o;43.6 p r;47 o r;48 r r;50.5 o o;52 r r;54.5 o o;56 r r;58.5 o o;59.6 r r;61 o o;63 r r',
    m: 'r r;76.6 p r;78 r r;81.5 o o;83 r r;85 o o;87 r r;88 r o;89 r r;92.6 o r;94 r r;97.7 o o;99 r r;102 r o;103 o r;104 o o;105 r r;108.6 o o;110 r r;111 o o;112 r r;113 o o;115 r r;120 o r;121 r r;122 r o;124 r r;129 o r;130 r r;132 o r;133 r o;134 r r;137 o o;139 r r;140 o o;144 h h;147 r r;148 o o;151 r r;152 o r;153 r o;155 o r;156 r r;157 o o;163 r r;165 o o;167 r r;173 o o;174 r r;175 o r;176 r r;179 r p;180 r r;184 o o;186 r r;189 r p;190.6 o o;192 r r;192.7 p r;194 r r;197 o o;199 r r;202.6 o o;204 r r'
  }, HN = { r: 'relax', o: 'open', f: 'fist', p: 'point', e: 'peace', h: 'heart', t: 'thumb' }, marks = {};
  const hands = t => marks[t] || (marks[t] = HANDS[t].split(';').map((l, i) => { const a = l.split(' '); return i ? [+a[0], [HN[a[1]], HN[a[2]]]] : [-999, [HN[a[0]], HN[a[1]]]]; }));
  /* faces go by the bar, so that a face stays long enough to be read */
  const FACES = [{ fun: .7 }, { joy: .9 }, { fun: .9 }, { joy: .6, fun: .3 }, { fun: .5 }, { joy: 1 }];
  const run = /^([slm])(\d+)$/;
  /* without the file something calm of ours is danced */
  Mv.clip = id => {
    let c = made[id]; if (c) return c; const m = M[id], r = !m && run.exec(id), b = Mv.caps && Mv.caps[m && m.cap || r && r[1]];
    if (r && b) { const a = +r[2], fc = []; for (let i = -2; i < 12; i++) fc.push([i * 4, FACES[(((a >> 2) + i) * 5 % 6 + 6) % 6]]); c = { ...b, id, beats: 32, loop: false, o: b.o + a * b.R, hands: hands(r[1]).map(h => [h[0] - a, h[1]]), faces: fc }; }
    else if (m && m.cap && b) { const h = m.h || 'relax'; c = { ...b, id, o: b.o + (m.from || 0) * b.R, beats: m.beats, loop: false, hands: Array.isArray(h[0]) ? h : [[-1, Array.isArray(h) ? h : [h, h]]], faces: Array.isArray(m.face) ? m.face : m.face ? [[-1, m.face]] : [] }; }
    else c = Rig.bake(m && m.keys ? m : M[m ? m.alt || 'x_idle' : ['bounce', 'sidestep', 'sway', 'heels'][(+r[2] >> 3) % 4]]);
    return made[id] = c;
  };
  /* ---------- the phrases: eight beats each, [tape, first beat, how fast hands and feet are (metres a second), what for: i intro v verse p before the chorus b break o end] ---------- */
  const BPM = { s: 129.6, l: 91.5, m: 91.5 };
  /* TABLE: written by dev/motion/table.js */
  const SIG = {
    s28: { v: 0.97, use: 'cbo', s: [40,51,176,7,-4,19,22,5,1,39,17,2,-25,-1,-27,-1,-9,30,4,0,-8,5,13,0,0,0,2,-1,-1,15,0] },
    s36: { v: 0.93, use: 'co', s: [-13,64,185,-2,4,10,31,20,-17,31,17,-15,2,24,-23,14,-19,21,4,-10,2,16,-10,-1,2,3,-14,12,12,0,0] },
    s44: { v: 0.76, use: 'cpvo', s: [17,63,178,1,1,15,10,-5,21,16,27,-4,3,-5,20,48,-4,36,4,5,-36,4,3,0,0,0,0,0,0,15,15] },
    s52: { v: 0.64, use: 'vpi', s: [16,53,156,-1,2,4,9,12,0,-37,43,0,1,2,1,0,3,10,4,23,-1,4,58,0,0,0,0,0,0,15,15] },
    s60: { v: 0.78, use: 'b', s: [-43,48,155,3,-2,23,17,13,-10,27,30,-6,-10,1,-4,-28,-2,-11,4,44,-18,4,-46,0,0,0,0,0,0,15,15] },
    s68: { v: 1.2, use: 'bp', s: [10,64,206,1,-1,20,-3,-1,-20,-4,4,-11,13,4,2,10,5,7,11,-1,-9,12,6,3,7,6,1,7,5,0,0] },
    s76: { v: 1.21, use: 'cb', s: [43,48,170,1,1,6,10,-13,24,16,29,9,2,1,3,26,20,-11,4,-9,-32,9,12,0,0,0,20,2,4,15,0] },
    s84: { s: [-12,64,176,-1,3,6,34,26,-20,6,19,5,9,15,-28,6,-5,1,4,-12,-17,20,-12,0,0,0,2,-4,18,15,0] },
    s92: { v: 1.42, use: 'bp', s: [-64,8,167,4,1,4,-2,16,8,36,-20,0,15,-1,-24,35,-5,31,40,15,-4,4,-2,-20,-23,4,0,0,0,0,15] },
    s100: { v: 1.15, use: 'cb', s: [15,52,194,0,-2,-10,64,-15,-55,43,15,0,1,1,-4,-5,-5,72,180,16,-8,4,14,0,-1,4,0,0,0,0,15] },
    s108: { v: 0.74, use: 'cpvo', s: [-20,62,176,-4,-3,43,28,14,-22,30,18,-6,9,7,-23,9,0,37,4,10,-43,6,13,0,0,0,12,1,-9,15,0] },
    s116: { v: 1.18, use: 'cb', s: [-3,65,170,0,-2,38,17,1,-20,26,38,5,39,-8,20,-43,13,1,4,17,-52,17,7,0,0,0,-18,-4,7,15,0] },
    s120: { s: [27,57,173,15,6,5,27,34,13,22,33,12,42,0,4,46,4,52,23,46,-23,4,5,1,-7,-6,0,0,0,0,15] },
    s124: { v: 0.98, use: 'cbo', s: [-44,44,171,-4,-2,14,9,9,-19,29,13,-2,6,-6,1,38,-14,12,4,0,-29,7,18,0,0,0,0,6,-9,15,0] },
    s132: { s: [-33,56,174,7,0,17,7,6,-45,37,-6,2,1,-4,11,18,0,26,4,2,-42,4,-2,0,0,0,-5,0,-1,15,0] },
    l36: { v: 0.37, use: 'vi', s: [-6,65,175,-1,-2,29,7,-15,-22,-3,16,-10,-2,-9,14,3,6,1,4,21,-5,4,4,5,0,2,0,0,0,0,15] },
    l44: { v: 0.37, use: 'v', s: [30,57,172,4,1,30,27,-35,-23,1,14,-1,20,-1,4,1,8,31,4,-3,6,4,-4,-4,0,4,0,0,0,0,15] },
    l52: { v: 0.4, use: 'vi', s: [-2,65,172,1,3,30,1,-13,-24,38,23,1,-4,5,11,-3,-1,3,4,1,-7,4,-8,0,0,0,1,4,3,15,0] },
    l60: { s: [18,62,166,2,0,15,28,36,10,39,35,-19,5,0,14,3,-12,0,4,5,-7,6,8,0,0,0,1,1,5,15,0] },
    m76: { v: 0.93, use: 'cpvo', s: [33,56,173,-4,-1,25,11,18,0,34,21,-33,16,21,-7,-24,3,13,4,-1,-15,4,10,3,2,3,0,0,0,0,15] },
    m84: { v: 0.77, use: 'cpvo', s: [-22,61,177,3,-2,31,35,25,-26,29,15,-26,-30,8,14,-23,-8,11,4,-5,-9,4,3,9,0,-1,0,0,1,0,15] },
    m92: { v: 0.84, use: 'cpvo', s: [2,65,168,-2,0,17,20,36,-10,36,32,-17,20,1,13,7,-3,10,12,-11,-2,4,2,-5,5,-3,0,0,0,0,15] },
    m100: { v: 0.91, use: 'cbo', s: [-2,65,172,2,0,27,29,11,-12,30,22,21,-7,-12,6,12,9,16,4,4,-5,4,2,3,0,0,0,0,0,0,15] },
    m108: { v: 1.26, use: 'bp', s: [59,27,178,1,-7,20,25,-9,10,25,14,5,8,33,0,14,-4,19,4,-5,3,4,4,2,0,2,6,0,2,0,0] },
    m116: { v: 0.67, use: 'bp', s: [-10,-64,181,-3,-6,-31,60,-1,47,42,-1,-3,-7,-19,0,-26,11,-10,5,15,-15,4,-15,-9,4,-2,0,0,0,0,15] },
    m124: { v: 0.35, use: 'vi', s: [-10,64,174,6,-2,35,-2,1,-13,68,-3,-4,-3,-5,1,-8,7,8,4,-12,-10,4,3,0,0,0,0,1,0,15,15] },
    m128: { s: [20,62,177,2,0,6,12,14,-21,50,27,1,-2,0,1,9,-7,2,4,3,-7,4,3,0,0,0,0,0,0,15,15] },
    m132: { v: 0.64, use: 'vpio', s: [-9,64,169,0,0,15,42,12,-19,32,11,5,-4,2,4,-10,7,3,4,6,-6,4,2,0,0,0,-8,1,-1,15,0] },
    m140: { v: 0.23, use: 'i', s: [0,65,136,0,4,11,12,25,-7,12,26,2,18,4,-1,20,5,6,4,16,-4,4,22,0,0,0,0,0,0,15,15] },
    m148: { v: 0.88, use: 'pv', s: [2,65,159,0,-1,27,4,15,-32,2,10,-2,-5,-4,4,-5,-15,12,4,3,-24,8,4,0,0,0,14,0,3,15,0] },
    m156: { v: 0.22, use: 'i', s: [-18,62,164,-2,1,-9,5,29,-19,5,23,-4,2,0,17,13,19,8,11,-10,-20,4,9,-2,0,6,0,0,0,0,15] },
    m164: { v: 0.32, use: 'iv', s: [-4,65,165,-1,0,12,10,36,-40,28,3,-11,8,-4,4,-2,22,15,4,13,-1,4,6,-2,1,-2,0,0,0,0,15] },
    m172: { v: 0.72, use: 'vp', s: [-18,62,168,3,0,-10,16,20,7,22,27,5,1,5,-9,12,-9,11,4,11,-11,4,4,0,0,0,-4,1,5,15,0] },
    m180: { v: 0.39, use: 'vi', s: [2,65,171,0,-1,22,12,17,-15,52,-5,5,-12,-1,-7,-17,-5,0,4,5,-21,8,-31,0,0,0,6,0,10,15,0] },
    m188: { v: 0.82, use: 'pvo', s: [-43,48,172,6,-5,20,24,29,-24,36,14,16,-17,-4,1,-12,7,22,4,10,-8,4,7,1,0,-4,-6,2,1,0,0] },
    m196: { v: 1, use: 'pb', s: [7,65,179,1,0,6,28,42,9,36,35,-9,9,-8,-1,9,-13,17,5,11,5,4,14,-4,1,-10,0,0,0,0,0] },
    m204: { s: [-19,62,172,3,-5,45,20,7,-20,61,-9,-8,-21,-8,4,-10,3,0,4,-7,-2,4,9,0,0,0,-1,2,-3,15,0] }
  };
  /* END TABLE */
  const PH = Object.keys(SIG).filter(k => SIG[k].v).map(k => ({ k, t: k[0], a: +k.slice(1), v: SIG[k].v, use: SIG[k].use }));
  /* where a dance may be left and entered: how unlike two moments are (place of hands and feet, how fast they go, which foot carries). mir = one of them danced to the other side */
  const sigs = {};
  const sig = (k, mir) => { const id = k + (mir ? '*' : ''); if (sigs[id]) return sigs[id]; const a = SIG[k] ? SIG[k].s : null; if (!a) return null; if (!mir) return sigs[id] = a; const o = [-a[0], a[1], a[2], -a[3], a[4]]; for (let i = 5; i + 5 < a.length; i += 6) o.push(-a[i + 3], a[i + 4], a[i + 5], -a[i], a[i + 1], a[i + 2]); o.push(a[a.length - 1], a[a.length - 2]); return sigs[id] = o; };
  const unlike = (a, b) => { if (!a || !b) return 1; let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s) / 100; };
  const HOOKS = [['s', 28], ['s', 100], ['m', 76], ['s', 52, [68, 76, 36, 44]]], MINE = { heat: [2, 0], mart: [0, 0], ball: [1, 1], blink: [0, 1], roof: [1, 0], lamp: [3, 0], cloud: [2, 1], over: [0, 0] };
  /* endings: [tape, beat, beats before the last four, where it is held] */
  const ENDS = [['s', 120, 12, 132.6], ['s', 108, 12, 120.1], ['m', 128, 12, 141.1], ['s', 44, 12, 57.2]];
  const WANT = { intro: .66, verse: .76, pre: .92, chorus: 1.15, break: 1.15, bridge: .8, outro: .85 }, USE = { intro: 'i', verse: 'v', pre: 'p', chorus: 'c', break: 'b', bridge: 'p', outro: 'o' };
  /* choreo = { bpm, beats, list: [{ at, n (beats of the song), id, mir, rate (beats of the tape for one of the song), sec, on: goes on from the entry before without a join, hold: beat of the tape where it stops }], at(beat) -> number of the entry } */
  DN.Choreo = { unlike: (a, am, b, bm) => unlike(sig(a, am), sig(b, bm)), make(song, seed) {
    const r = DN.rng((seed === undefined ? song.id : seed) + '/dance'), secs = (song.secs || []).slice().sort((a, b) => a.at - b.at), all = song.beats || (secs.length ? secs[secs.length - 1].at + secs[secs.length - 1].n : 64), bpm = song.bpm;
    if (!secs.length) secs.push({ at: 0, n: all, kind: 'chorus', e: .8 });
    /* every tape at its own speed, or half or double, whichever is nearest */
    const rate = {}, far = {}, str = {}; for (const t in BPM) { let b = 9; for (const q of [.5, 1, 2]) { const l = Math.log(bpm * q / BPM[t]), w = Math.abs(l) + (l > 0 ? 0 : .02); if (w < b) { b = w; rate[t] = q; str[t] = Math.exp(l); far[t] = Math.max(0, Math.abs(l) - .24) * 5; } } }
    const own = MINE[song.id], nh = own && seed === undefined ? own : [HOOKS.map((h, i) => [far[h[0]] + r() * 1.2, i]).sort((a, b) => a[0] - b[0])[0][1], r.int(2)], h2 = HOOKS.map((h, i) => [i === nh[0] || h[0] === 's' && HOOKS[nh[0]][0] === 's' && Math.abs(h[1] - HOOKS[nh[0]][1]) < 32 ? 9 : far[h[0]] * 2 + r(), i]).sort((a, b) => a[0] - b[0])[0][1];
    const hook = []; for (const [h, mir] of [[HOOKS[nh[0]], nh[1]], [HOOKS[h2], 1 - nh[1]]]) for (let i = 0; i < 4; i++) { const a = h[2] ? h[2][i] : h[1] + i * 8; hook.push({ t: h[0], a, mir: !!mir, k: h[0] + a }); }; const inHook = k => hook.slice(0, 4).some(h => h.k === k);
    /* the end: hit on the first beat of the last bar, and hold */
    const ends = ENDS.map(e => ({ e, c: far[e[0]] * 3 + (rate[e[0]] !== 1 ? 5 : 0) + r() * 1.5 })).filter(x => all >= 24 + x.e[2]).sort((a, b) => a.c - b.c), E = (ends[0] || { e: ENDS[0] }).e, stop = Math.max(0, all - 4 - E[2]);
    const secAt = t => { let s = secs[0]; for (const q of secs) if (q.at <= t + .01) s = q; return s; }, till = s => { const i = secs.indexOf(s); return Math.min(stop, i < secs.length - 1 ? secs[i + 1].at : stop); };
    /* look for the way through the phrases that costs least: joins that do not show, long runs, the right strength, nothing too often */
    const open = new Map([[secs[0].at, [{ c: 0, last: null, run: 0, seq: null, used: null }]]]), noise = {}; let best = null;
    const count = (u, k) => { let n = 0; for (; u; u = u.p) if (u.k === k) n++; return n; }, times = [secs[0].at];
    while (times.length) { const t = times.shift(), L = open.get(t).sort((a, b) => a.c - b.c).slice(0, 28); open.delete(t);
      if (t >= stop - .01) { for (const s of L) { const j = unlike(sig(s.last ? s.last.t + (s.last.a + 8) : E[0] + E[1], s.last && s.last.mir), sig(E[0] + E[1], false)), j2 = unlike(sig(s.last ? s.last.t + (s.last.a + 8) : E[0] + E[1], s.last && s.last.mir), sig(E[0] + E[1], true)), c = s.c + Math.min(j, j2); if (!best || c < best.c) best = { ...s, c, em: j2 < j }; } continue; }
      const sec = secAt(t), end = till(sec), ch = sec.kind === 'chorus', want = (WANT[sec.kind] || .8) * (.75 + .4 * (sec.e === undefined ? .6 : sec.e));
      for (const s of L) { let opts; if (ch) { let k = 0, q = sec.at; while (q < t - .01) { q += 8 / rate[hook[k % 8].t]; k++; } opts = [hook[k % 8]]; } else opts = PH;
        for (const o of opts) for (const mir of ch ? [o.mir] : [false, true]) { const len = 8 / rate[o.t], n = Math.min(len, end - t), goes = s.last && s.last.t === o.t && s.last.a + 8 === o.a && s.last.mir === mir && s.last.full; let c = 0;
          if (!goes && s.last) { c += .15 + unlike(sig(s.last.t + (s.last.a + (s.last.full ? 8 : 0)), s.last.mir), sig(o.t + o.a, mir)) * 1.3 + (ch ? 0 : s.run < 2 ? .75 : 0) + (o.t + o.a === 's100' ? 1.2 : 0) + (s.last.t + (s.last.a + 8) === 's92' ? 4 : 0) + (o.t + o.a === 's92' ? 1.5 : 0); /* beat 92: just up from the floor */ }
          if (!ch) { const u = count(s.used, o.k), nk = o.k + mir + t; c += far[o.t] + Math.abs(o.v * str[o.t] - want) * 1.5 + (o.v * str[o.t] < .34 ? sec.kind === 'intro' ? .4 : 1.3 : 0) + (o.use.includes(USE[sec.kind] || 'v') ? 0 : .7) + u * 1.1 + (inHook(o.k) ? 1.6 : 0) + (n < len ? .4 : 0) + (goes && s.run >= 4 ? .5 : 0) + (noise[nk] === undefined ? noise[nk] = r() * 1.1 : noise[nk]); }
          const to = t + n, last = { t: o.t, a: o.a, mir, full: n >= len - .01 }, e = { p: s.seq, at: t, n, t: o.t, a: o.a, mir, sec: sec.kind, on: goes }; if (!open.has(to)) { open.set(to, []); times.push(to); times.sort((x, y) => x - y); } open.get(to).push({ c: s.c + c, last, run: goes ? s.run + 1 : 1, seq: e, used: { p: s.used, k: o.k } }); } } }
    const chain = []; for (let e = best.seq; e; e = e.p) chain.unshift(e); const list = [];
    for (const e of chain) { const l = list[list.length - 1]; if (l && e.on && l.sec === e.sec) l.n += e.n; else list.push({ at: e.at, n: e.n, id: e.t + e.a, mir: e.mir, rate: rate[e.t], sec: e.sec, on: !!e.on }); }
    { const s = best.last, on = !!(s && s.t === E[0] && s.a + 8 === E[1] && s.full && rate[E[0]] === 1); list.push({ at: stop, n: all - stop, id: E[0] + E[1], mir: on ? s.mir : best.em, rate: 1, sec: 'end', on, hold: E[3] - E[1] }); }
    return { id: song.id, bpm, beats: all, mel: song.grid && song.grid.m || null, list, sig: hook[0].k, cost: best.c, at(b) { let lo = 0, hi = list.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; if (list[m].at <= b) lo = m; else hi = m - 1; } return lo; } };
  } };
})();
