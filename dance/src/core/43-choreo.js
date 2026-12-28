/* DN.Moves.clip(id): the baked states of a move. DN.Choreo.make(song, seed): which move at which beat. Runs in Node. */
(function () {
  'use strict';
  const { Rig, MOVES: M } = DN, made = {}, Mv = DN.Moves = { caps: null, ready: false };
  Mv.use = buf => { Mv.caps = Rig.unpack(buf); Mv.ready = true; for (const id in made) if (M[id].cap) delete made[id]; };
  /* captured moves need the file; without it something calm of the same length is danced */
  Mv.clip = id => {
    let c = made[id]; if (c) return c; const m = M[id];
    if (m.cap) { const b = Mv.caps && Mv.caps[id]; if (!b) return Mv.clip(m.use === 'f' ? 'fin_sky' : m.beats === 4 ? 'bounce' : 'sidestep'); c = m.keys ? Rig.bake(m, b.s) : { ...b, hands: [[-1, Array.isArray(m.h) ? m.h : [m.h || 'relax', m.h || 'relax']]], faces: m.face ? [[-1, m.face]] : [] }; }
    else c = Rig.bake(m);
    return made[id] = c;
  };
  const list = Object.values(M), has = (m, k) => m.use.includes(k);
  /* section kind -> kind of moves, how lively */
  const USE = { intro: 'i', verse: 'v', pre: 'p', chorus: 'c', break: 'b', bridge: 'p', outro: 'o' }, WANT = { intro: 1.3, verse: 1.5, pre: 2, chorus: 3, break: 2.6, bridge: 1.8, outro: 2 };
  /* choreo = { bpm, beats, list: [{ at, n (beats of the song), id, mir, rate (.5 = half speed), sec }], at(beat) -> number of the entry } */
  DN.Choreo = { make(song, seed) {
    const r = DN.rng((seed === undefined ? song.id : seed) + '/dance'), out = [], used = {}, fast = song.bpm >= 142, secs = (song.secs || []).slice().sort((a, b) => a.at - b.at), all = song.beats || (secs.length ? secs[secs.length - 1].at + secs[secs.length - 1].n : 64), style = song.tags || '';
    if (!secs.length) secs.push({ at: 0, n: all, kind: 'chorus', e: .8 });
    const last = [], put = (at, n, id, mir, sec) => { const m = M[id], rate = m.rate || 1; out.push({ at, n, id, mir: !!mir, rate, sec }); used[id] = (used[id] || 0) + 1; last.push(id); if (last.length > 4) last.shift(); };
    const slow = m => fast && (m.wide || /jump|turn/.test(m.tag) && m.e === 3 || m.beats === 8 && m.e === 3 && m.sig);          // at a high tempo wide moves take twice the time
    const pick = (use, e, n, more) => { let best = null, bs = -1e9; for (const m of list) { if (!m.use || m.use === 'f' || !has(m, use) || m.beats * (slow(m) ? 2 : 1) > n && !(more && more.any)) continue; if (last.includes(m.id)) continue; const a = last.length ? M[last[last.length - 1]] : null, same = a ? m.tag.split(' ').filter(t => a.tag.includes(t)).length : 0; const s = -Math.abs(m.e - e) * 1.1 - (used[m.id] || 0) * .9 - same * .5 + r() * 1.6 + (style && m.tag.split(' ').some(t => style.includes(t)) ? .8 : 0) + (more && more.tag && m.tag.includes(more.tag) ? 2 : 0); if (s > bs) { bs = s; best = m; } } return best; };
    /* fill n beats from at: eight-beat phrases, a short move is danced twice, the second time to the other side now and then */
    const fill = (at, n, use, e, sec, more) => { let t = at; const end = at + n; while (t < end - .01) { const left = end - t, room = left >= 8 ? 8 : left, big = left >= 16 ? 16 : room, m = pick(use, e, big, more) || M.bounce, len = m.beats * (slow(m) ? 2 : 1), span = Math.min(left, Math.max(len, room)); const from = out.length; put(t, span, m.id, r() < .5, sec); if (slow(m)) out[from].rate = .5; if (len < span) { /* four beats twice */ if (r() < .35) { out[from].n = len; put(t + len, span - len, m.id, !out[from].mir, sec); } } t += span; } };
    /* the chorus is the same every time: signature, answer, signature to the other side, something big */
    const sigs = list.filter(m => m.sig), s1 = r.pick(sigs), s2 = r.pick(sigs.filter(m => m !== s1 && m.tag.split(' ')[0] !== s1.tag.split(' ')[0])), slowSig = slow(s1); let hook = null;
    const makeHook = () => { const o = [], a = (at, n, id, mir, rate) => o.push({ at, n, id, mir, rate: rate || 1 }); const q = slowSig ? .5 : 1, L = 8 / q; last.push(s1.id, s2.id); const x1 = pick('c', 3, 8) || M.clapup; last.push(x1.id); const x2 = pick('c', 3, 8, { tag: 'jump' }) || M.stomp; if (!slowSig) { a(0, 8, s1.id, false); a(8, 8, x1.id, false, slow(x1) ? .5 : 1); a(16, 8, s1.id, true); a(24, 8, r() < .5 ? 'spin' : x2.id, false); } else { a(0, L, s1.id, false, .5); a(16, 8, x1.id, false, slow(x1) ? .5 : 1); a(24, 8, s2.id, false, slow(s2) ? .5 : 1); } return o; };
    secs.forEach((s, si) => {
      const use = USE[s.kind] || 'v', want = WANT[s.kind] !== undefined ? WANT[s.kind] : 2, e = DN.clamp(want + ((s.e === undefined ? .6 : s.e) - .6) * 1.6, 1, 3); let at = s.at, n = s.n; const final = si === secs.length - 1, stop = Math.min(at + n, all);
      n = stop - at; if (n <= 0) return; const tail = final ? 4 : 0;
      if (s.kind === 'chorus') { hook = hook || makeHook(); let t = 0; while (t < n - tail - .01) { for (const h of hook) { const left = n - tail - t; if (left <= .01) break; const k = Math.min(h.n, left); put(at + t, k, h.id, h.mir !== (Math.floor(t / 32) % 2 === 1), 'chorus'); out[out.length - 1].rate = h.rate; t += k; } } }
      else if (s.kind === 'pre' && n - tail >= 16) { fill(at, n - tail - 8, use, e, s.kind); fill(at + n - tail - 8, 8, 'p', 2.4, s.kind, { tag: /wave|turn/.test(M[last[last.length - 1]].tag) ? 'groove' : 'wave' }); }
      else fill(at, n - tail, use, e, s.kind);
      if (final) { const sexed = list.filter(m => m.use === 'f' && !m.sex), f = r.pick(sexed); put(stop - 4, 4, f.id, r() < .3, 'end'); }
    });
    out.sort((a, b) => a.at - b.at);
    /* no more than sixteen beats of the same thing in the verse */
    return { id: song.id, bpm: song.bpm, beats: all, mel: song.grid && song.grid.m || null, list: out, sig: s1.id, at(b) { let lo = 0, hi = out.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; if (out[m].at <= b) lo = m; else hi = m - 1; } return lo; } };
  } };
})();
