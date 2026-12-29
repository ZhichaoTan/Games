/* Rooms: what may come in. Everything from another phone goes through here before it is used: types, ranges, lengths, known names. No page and no 3D needed (dev/online/check.test.js). */
(function () {
  'use strict';
  const DN = globalThis.DN, MAX = 6, MODES = ['classic', 'fall', 'bubble', 'star'], J = ['perfect', 'great', 'good', 'bad', 'miss'], GR = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D'], HEX = /^#[0-9a-f]{6}$/i, ID = /^[\w-]{1,30}$/, TOP = 4e6;
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, int = (v, a, b, d) => Math.round(num(v, a, b, d)), bit = v => v ? 1 : 0;
  const known = (L, id, d) => typeof id === 'string' && (L || []).some(q => q.id === id) ? id : d;
  const K = DN.NetCheck = { MAX, MODES, J, PRE: 'yejudn-v1-', VER: 2, PHRASES: 10, REACTS: 8,
    song: id => typeof id === 'string' ? (DN.SONGS || []).find(s => s.id === id) || null : null,
    /* two pages can only dance together when they know the same songs, dancers and stages, and make the same charts: a change in modes or charts needs a new VER */
    sig() { const s = JSON.stringify([K.VER, (DN.SONGS || []).map(q => [q.id, q.bpm, q.beats]), (DN.DANCERS || []).map(q => q.id), (DN.SCENES || []).map(q => q.id)]); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return K.VER + '.' + h.toString(36); },
    /* a name: no signs that break lines, turn the writing direction or take no room; ten letters */
    name: v => [...String(typeof v === 'string' ? v : '').slice(0, 80).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 10).join('').trim(),
    code: v => typeof v === 'string' && /^[A-Z0-9]{4}$/.test(v) ? v : '',
    look(l) { const q = {}; l = obj(l); if (typeof l.fit === 'string' && ID.test(l.fit)) q.fit = l.fit; for (const p of ['hair', 'top', 'bottom', 'shoes', 'eyes']) if (typeof l[p] === 'string' && HEX.test(l[p])) q[p] = l[p]; q.acc = [...new Set((Array.isArray(l.acc) ? l.acc.slice(0, 20) : []).filter(a => typeof a === 'string' && ID.test(a) && (!DN.ACCS || DN.ACCS.some(x => x.id === a))))].slice(0, 8); return q; },
    person(m) { m = obj(m); return { name: K.name(m.name), av: int(m.av, -1, 63, -1), id: known(DN.DANCERS, m.id, ((DN.DANCERS || [])[0] || { id: '' }).id), look: K.look(m.look), lv: int(m.lv, 0, 2, 0) }; },
    /* what is danced next */
    rules(m) { m = obj(m); return { song: known(DN.SONGS, m.song, ((DN.SONGS || [])[0] || { id: '' }).id), mode: MODES.includes(m.mode) ? m.mode : 'classic', lv: int(m.lv, 0, 2, 0), own: bit(m.own), scene: known(DN.SCENES, m.scene, 'auto'), bots: int(m.bots, 0, MAX - 1, 0), skill: int(m.skill, 0, 5, 1) }; },
    /* one dancer that belongs to the computer: t = in other colours, because somebody else dances with the same one */
    bot(m) { m = obj(m); const id = known(DN.DANCERS, m.id, ''); return id || !(DN.DANCERS || []).length ? { id, t: int(m.t, 0, 3, 0), skill: num(m.skill, 0, 5, 1) } : null; },
    room(m) {
      m = obj(m); const code = K.code(m.code); if (!code || !Array.isArray(m.p)) return null; const p = m.p.slice(0, MAX).map(q => q && typeof q === 'object' ? Object.assign(K.person(q), { on: bit(q.on), rdy: bit(q.rdy), wins: int(q.wins, 0, 9999, 0) }) : null); while (p.length < MAX) p.push(null);
      return Object.assign(K.rules(m), { code, n: int(m.n, 0, 1e6, 0), st: m.st === 'play' ? 'play' : 'room', p, bl: (Array.isArray(m.bl) ? m.bl.slice(0, MAX - 1) : []).map(K.bot).filter(Boolean) });
    },
    /* the call to dance: who stands where. me = which of them this phone is, -1 = only watching */
    go(m) {
      m = obj(m); const s = K.song(m.song); if (!s || !MODES.includes(m.mode) || !Array.isArray(m.list) || !m.list.length || m.list.length > MAX) return null; const n = m.n; if (!Number.isInteger(n) || n < 1 || n > 1e6) return null;
      const list = m.list.map(q => { q = obj(q); const b = q.bot ? K.bot(q.bot) : null; return q.bot && !b ? null : Object.assign(b ? { name: '', av: -1, id: b.id, look: { acc: [] }, lv: int(m.lv, 0, 2, 0) } : K.person(q), { seat: b ? -1 : int(q.seat, 0, MAX - 1, -1), bot: b }); }); if (list.some(q => !q || !q.bot && q.seat < 0)) return null; const seats = list.filter(q => !q.bot).map(q => q.seat); if (new Set(seats).size !== seats.length) return null;
      let me = int(m.me, -1, list.length - 1, -1); if (me >= 0 && list[me].bot) me = -1; const at = typeof m.at === 'number' && m.at > 1e11 && m.at < 1e14 ? m.at : 0;
      return { n, song: s.id, mode: m.mode, lv: int(m.lv, 0, 2, 0), own: bit(m.own), scene: known(DN.SCENES, m.scene, 'auto'), seed: int(m.seed, 0, 1e9, 0), list, me, at, sc: (Array.isArray(m.sc) ? m.sc.slice(0, list.length) : []).map(q => q ? K.score(q) : null) };
    },
    score(m) { if (!m || typeof m !== 'object' || typeof m.s !== 'number' || !isFinite(m.s)) return null; const o = { s: int(m.s, 0, TOP, 0), c: int(m.c, 0, 5000, 0), p: int(m.p, 0, 5000, 0), a: num(m.a, 0, 1, 0), f: bit(m.f) }; if (Number.isInteger(m.j) && m.j >= 0 && m.j < 5) o.j = m.j; return o; },
    result(m) { m = obj(m); if (typeof m.score !== 'number' || !isFinite(m.score)) return null; return { score: int(m.score, 0, TOP, 0), acc: num(m.acc, 0, 1, 0), best: int(m.best, 0, 5000, 0), grade: GR.includes(m.grade) ? m.grade : '', full: bit(m.full), all: bit(m.all), quit: bit(m.quit), gone: bit(m.gone) }; },
    /* the common list at the end: one line for each of the `n` dancers */
    end(m, n) { m = obj(m); if (!Array.isArray(m.list) || m.list.length !== n) return null; const L = m.list.map(K.result); return L.every(Boolean) ? { list: L, win: (Array.isArray(m.win) ? m.win : []).filter(i => Number.isInteger(i) && i >= 0 && i < n).slice(0, n) } : null; },
    chat(m) { m = obj(m); return Number.isInteger(m.k) && m.k >= 0 && m.k < K.PHRASES ? { k: m.k } : Number.isInteger(m.r) && m.r >= 0 && m.r < K.REACTS ? { r: m.r } : null; },
    /* places 1, 2, 2, 4 … for a list of results; gives the numbers in the list, best first */
    order(list) { const o = list.map((r, i) => i).sort((a, b) => list[b].score - list[a].score || a - b), rank = []; o.forEach((i, k) => { rank[i] = k && list[o[k - 1]].score === list[i].score ? rank[o[k - 1]] : k + 1; }); return { o, rank }; },
    /* seconds from the start sign to beat 0: whole beats, at least five and at least 2.5 s (the same as in app/48-play.js) */
    lead: s => { const b = 60 / s.bpm; return Math.max(5, Math.ceil(2.5 / b)) * b; }, len: s => s.beats * 60 / s.bpm,
    /* the other clock, read off [time of the round trip, difference of the clocks, when] : the fastest answer is the most exact one */
    clock(S, t) { let b = null; for (const q of S) if (t - q[2] < 120e3 && (!b || q[0] < b[0])) b = q; return b || S[S.length - 1]; } };
})();
