/* A made-up casual player for the tables of the tour. Not DN.Bot: this one reads a row before typing, types slowly, loses its place, follows late.
   person(kind, songs) -> what the hands can do after so many songs; play(chart, person, seed) -> result as from DN.Judge.
     sd  spread in time (s)     miss  notes not hit at all     slip  wrong arrows     react  time to read a row (s)     key  time for one arrow (s)
     pace  notes a second that still go well     turn  how often a swipe, a bend or a tail goes wrong */
module.exports = DN => {
  const KIND = {              /* the first song                                                                after a long time */
    slow: [{ sd: .082, miss: .1, slip: .075, react: .7, key: .42, pace: 1.7, turn: .2 }, { sd: .062, miss: .062, slip: .045, react: .54, key: .26, pace: 2.9, turn: .11 }],
    usual: [{ sd: .066, miss: .078, slip: .055, react: .56, key: .33, pace: 2.1, turn: .14 }, { sd: .047, miss: .038, slip: .028, react: .44, key: .2, pace: 4, turn: .06 }],
    quick: [{ sd: .05, miss: .045, slip: .035, react: .46, key: .25, pace: 2.8, turn: .08 }, { sd: .034, miss: .016, slip: .014, react: .34, key: .155, pace: 5.4, turn: .03 }] };
  const person = (kind, songs) => { const [a, b] = KIND[kind], k = Math.exp(-(songs || 0) / 45), o = { kind }; for (const q in a) o[q] = b[q] + (a[q] - b[q]) * k; return o; };
  /* tie(judge) -> f(time): somebody else who wants to know the time before every move (the game master of the extra rules) */
  const play = (c, p, seed, tie) => {
    const r = DN.rng('p|' + seed + '|' + p.kind + c.song.id + c.mode + c.lv), z = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.28318 * r()), J = new DN.Judge(c), A = [], add = (t, f) => A.push([t, f, A.length]);
    const day = Math.exp(z() * .14), sd = p.sd * day, miss = p.miss * day, slip = p.slip * day, bias = z() * .012 + .006; let lost = 0;        // some days are better than others; after a miss the next one is likelier
    const gone = (load, k) => { const x = r() < Math.min(.6, miss * (k || 1) * (lost ? 2.2 : 1) * (1 + Math.max(0, load - 1) * 2.2)); lost = x ? 1 : 0; return x; };
    if (c.rounds) for (const q of c.rounds) {
      let t = q.show + p.react * (.85 + .3 * r()) + (q.n > 5 ? .05 * (q.n - 5) : 0), pos = 0, first = true;
      while (pos < q.n && t < q.at + .12) { const need = DN.Chart.need(q, pos), red = q.rev[pos], u = t; if (r() < slip * (red ? 2.4 : 1) * (q.n > 5 ? 1.25 : 1)) { const k = (need + 1 + r.int(3)) % 4; add(u, () => J.press(k, u)); if (c.lv > 0) pos = 0; t += p.key * 1.25 + .1 * r(); } else { add(u, () => J.press(need, u)); pos++; t += p.key * (.8 + .4 * r()) * (red ? 1.35 : 1) * (first ? 1 : 1 - .12 * Math.min(1, (q.n - 3) / 5)); first = false; } }
      if (!gone(1, .35)) { const u = Math.max(q.at + bias + z() * sd * (pos < q.n ? 1.5 : 1), t - p.key + .1); add(u, () => J.press('ok', u)); }
    } else {
      const N = c.notes; let back = 0, y = 0;
      for (let i = 0; i < N.length; i++) {
        const n = N[i], two = i && N[i - 1].at === n.at; while (n.at - N[back].at > 1.5) back++; const load = (i - back + 1) / 1.5 / p.pace * (c.mode === 'bubble' ? 1.5 : 1), hid = c.mod.hidden ? 1.18 : 1, fast = c.mod.fast ? 1 + (c.mod.fast - 1) * .5 : 1, f = (1 + .45 * Math.min(1.5, Math.max(0, load - .8))) * hid * fast; if (!two) y = z();
        const e = bias + (two ? y * .7 + z() * .7 : y) * sd * f, u = n.at + e; if (gone(load, (two ? 1.8 : 1) * (hid > 1 ? 1.3 : 1))) continue; const bad = r() < p.turn, end = n.end ? n.end + (bad ? -r() * (n.end - n.at) * .7 : z() * sd * 1.3 + .02) : u + .08;
        if (c.mode === 'fall') { const l = r() < slip * .5 ? DN.clamp(n.lane + (r() < .5 ? 1 : -1), 0, 3) : n.lane; add(u, () => J.press(l, u)); const v = Math.max(u + .05, end); add(v, () => J.release(l, v)); }
        else if (c.mode === 'star') { const x = n.lane + z() * .2; add(u, () => J.down('f' + i, x, 0, u)); if (n.dir && !bad) { const m = u + .05 + r() * .12; add(m, () => J.move('f' + i, x + n.dir * (.35 + .3 * r()), 0, m)); } if (n.way) for (const w of n.way.slice(1)) { const m = w.at + .05 + Math.abs(z()) * sd + (r() < p.turn * .6 ? .35 : 0); if (m < end) add(m, () => J.move('f' + i, w.lane + z() * .18, 0, m)); } const v = Math.max(u + .2, end); add(v, () => J.up('f' + i, v)); }
        else { const k = c.r * (c.mod.small ? .62 : .5), x = n.x + z() * k / c.sx, w = n.y + z() * k / c.sy; add(u, () => J.down('f' + i, x, w, u)); if (n.end) for (let t = u + .04; t < end; t += .05) { const v = t; add(v, () => { const q = DN.Chart.at(n, v - .1 - sd * .5); J.move('f' + i, q[0] + z() * .02, q[1] + z() * .02, v); }); } const v = Math.max(u + .06, end); add(v, () => J.up('f' + i, v)); }
      }
    }
    A.sort((a, b) => a[0] - b[0] || a[2] - b[2]); const see = tie ? tie(J) : () => {}; for (const a of A) { see(a[0]); a[1](); } see(c.song.beats * 60 / c.song.bpm + 6); J.update(1e4); return J.result();
  };
  return { KIND, person, play };
};
