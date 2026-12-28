/* One song in a room. The own dancer is judged here, against the own sound; this file starts all phones at the same moment, tells the others how it goes, shows how they are doing, and brings a player back who fell out in the middle.
   DN.Play.start() gets `online`: { cast, ready() (waits for all), lead() (seconds to the common beat 0), onstart(), ev() }. */
(function () {
  'use strict';
  const K = DN.NetCheck, N = DN.Net, R = DN.Rooms, UI = DN.UI, St = DN.Store, T = DN.T, App = DN.App, safe = f => { try { return f(); } catch (e) { console.error(e); } }, wait = ms => new Promise(ok => setTimeout(ok, ms)), KEY = 'dn_run', GAP = 270;
  let run = null; R.now = () => run;
  const cast0 = App.cast; App.cast = c => c.online && c.online.cast ? c.online.cast : cast0(c);
  /* how far the own song was, for a page that is loaded again */
  const note = r => { const G = r.G, J = G && G.judge; if (!J || !r.on) return; const s = J.state; try { sessionStorage.setItem(KEY, JSON.stringify({ room: r.code, n: r.go.n, raw: J.raw, ac: J.ac, s: { score: s.score, combo: s.combo, best: s.best, px: s.px, bestPx: s.bestPx, counts: s.counts, judged: s.judged, wrong: s.wrong, fins: s.fins, finPerfect: s.finPerfect, fevers: s.fevers, heat: s.fever ? 0 : s.heat } })); } catch (e) {} };
  const noted = r => { try { const o = JSON.parse(sessionStorage.getItem(KEY)); return o && o.room === r.code && o.n === r.go.n && o.s && typeof o.raw === 'number' ? o : null; } catch (e) { return null; } };

  /* a page that is closed or put away keeps the last judgement too */
  const keep = () => { if (run && run.on && !run.over && run.G && !run.G.gone) note(run); }; window.addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  R.dance = async f => {
    const go = f.go, song = K.song(go.song), code = N.room.code; if (!song || f.me < 0 || !DN.Play) return; const mine = run = { f, go, me: f.me, song, code, G: null, on: 0, over: 0, off: N.off, humans: go.list.filter(q => !q.bot).length };
    /* the clock of the room, also after the room is gone */
    mine.time = () => N.now() + (N.on && N.race === f ? (mine.off = N.off) : mine.off); mine.at = () => f.at;
    const x = document.querySelector('.pl-cal header .ib'); if (x) x.click(); if (App.playing) { if (DN.Play.now) DN.Play.now.leave({ quit: true }); for (let i = 0; App.playing && i < 100; i++) await wait(30); await wait(30); } if (run !== mine) return;
    const cast = go.list.map((q, i) => ({ id: q.id, name: q.bot ? DN.name(App.dancer(q.id).name) : R.nm(q), look: R.look(q.id, q.look, q.bot && q.bot.t), me: i === f.me, av: q.av, bot: q.bot ? { skill: q.bot.skill } : undefined }));
    App.play({ song, mode: go.mode, lv: go.own ? go.list[f.me].lv : go.lv, bots: 0, scene: go.scene, online: hooks(mine, cast), done: res => done(mine, res) });
  };
  const hooks = (r, cast) => {
    let last = 0, tm = 0, js = null; const send = () => { clearTimeout(tm); tm = 0; last = performance.now(); const G = r.G; if (!r.on || r.over || !G.judge) return; const s = G.judge.state, o = { s: s.score, c: s.combo, p: s.px, a: Math.round(s.acc * 1000) / 1000, f: s.fever ? 1 : 0 }; if (js !== null) o.j = js; js = null; N.score(o); };
    return { cast,
      async ready() {
        const G = r.G = DN.Play.now, f = r.f, say = G.el.querySelector('.pl-load .say'); if (say) say.textContent = T('rm_loadW'); N.imReady(); const alive = () => N.on && (N.race === f || f.at);
        while (!f.at) { if (G.gone) return; if (!alive()) return G.leave({ quit: true }); await wait(30); }
        const t = f.at - K.lead(r.song) * 1000 - 110; for (;;) { const d = t - r.time(); if (d <= 4 || G.gone) break; await wait(Math.min(d - 2, 200)); } },
      /* seconds to the common beat 0. The own calibration is taken off, so that phones side by side are heard together */
      lead: () => (r.f.at - r.time()) / 1000 - ((DN.Audio && DN.Audio.offset) || 0),
      onstart() { const G = r.G; r.on = 1; if (!DN.Audio) return; r.lead = G.lead; if (!(G.lead > .2)) late(r);
        bots(r); r.d0 = undefined; r.iv = setInterval(() => look(r), 500); },
      ev(e, s) { if (e.type === 'judge') { const j = K.J.indexOf(e.j); js = js === null || r.go.mode === 'classic' ? j : Math.max(js === 4 ? 4 : 0, j === 4 ? 4 : j); const d = performance.now() - last; if (r.go.mode === 'classic' || d > GAP) send(); else if (!tm) tm = setTimeout(send, GAP - d); } else if (e.type === 'fever') { if (!tm) tm = setTimeout(send, 60); } else if (e.type === 'end') { send(); N.result(r.G.judge.result()); } } };
  };
  /* the computer's dancers: made from the room's word, so that they do the same on all phones and also when the players have different levels */
  const bots = r => { const G = r.G, t = G.hold > 0 ? G.hold : -99; r.go.list.forEach((q, i) => { if (!q.bot) return; const b = safe(() => N.bot(r.go, i)); if (!b) return; if (t > 0) { b.update(t); G.scores[i].score = b.state.score; G.scores[i].combo = b.state.combo; } b.onEvent = e => G.botEv(i, e); G.bots[i] = b; }); r.f.sc.forEach((o, i) => { if (o && i !== r.me) G.other(i, { score: o.s, combo: o.c }); }); r.f.res.forEach((o, i) => { if (o && i !== r.me) other(r, i, o); }); };
  /* into a song that is on already: what was missed counts as missed, what was scored before stays */
  const late = r => {
    const G = r.G, J = G.judge, A = DN.Audio, lead = 1.6, from = (r.time() - r.f.at) / 1000 + lead; A.start(r.song.id, { from: from + (A.offset || 0), lead }); const h = J.onEvent; let rd = null; J.onEvent = e => { if (e.type === 'round') rd = e; }; safe(() => J.update(from - .25)); J.onEvent = h; if (rd) G.M.ev(rd); if (G.M.st) for (let i = 0; i < J.st.length; i++) if (J.st[i]) G.M.st[i] = 2;
    const s = J.state, o = noted(r), was = r.f.sc[r.me], all = s.judged; let q = null; if (o) { q = o.s; J.raw = o.raw; J.ac = o.ac; } else if (was) { q = { score: was.s, best: was.c, judged: all, counts: Object.assign({}, s.counts) }; J.raw = was.s; J.ac = was.a * all; }
    if (q) { const gap = Math.max(0, all - q.judged); for (const k of ['score', 'best', 'bestPx', 'wrong', 'fins', 'finPerfect', 'fevers', 'heat']) if (typeof q[k] === 'number') s[k] = q[k]; if (o) { s.counts = Object.assign({}, q.counts); s.counts.miss += gap; if (!gap) { s.combo = q.combo; s.px = q.px; } } s.acc = all ? J.ac / all : 1; } else { J.raw = 0; J.ac = 0; s.score = 0; }
    s.life = 1; s.dead = false; s.fever = false; G.hold = from; G.t = from - lead; G.tick = -99; r.joined = from; if (G.scores[r.me]) G.scores[r.me].score = s.score; };
  /* twice a second: remember the own state; a sound that stopped (a call, another app) is put back to where the others are */
  const look = r => { const G = r.G, A = DN.Audio; if (r.over || !G || G.gone) return clearInterval(r.iv); note(r); if (!A || G.fxEnd || !G.playing || document.hidden) return; const want = (r.time() - r.f.at) / 1000, d = want - A.time(); if (want > K.len(r.song) - 2 || want < -1) return; if (r.d0 === undefined) { r.d0 = Math.abs(d) < .6 ? d : 0; return; } if (Math.abs(d - r.d0) < .16) { r.bad = 0; return; } r.bad = (r.bad || 0) + 1; if (r.bad < 2) return; r.bad = 0; safe(() => { A.unlock && A.unlock(); A.start(r.song.id, { from: want + .5 + (A.offset || 0), lead: .5 }); }); r.jumps = (r.jumps || 0) + 1; };
  const other = (r, i, o) => { const G = r.G; if (!G || G !== DN.Play.now || i === r.me) return; G.other(i, { score: o.score, result: o.quit || o.gone ? { score: o.score } : o, gone: o.quit || o.gone ? 1 : 0 }); };
  const done = (r, res) => {
    clearInterval(r.iv); r.over = 1; const J = r.G && r.G.judge, quit = !res || res.quit || !res.grade; if (N.on && N.race === r.f) N.result(quit ? { score: J ? J.state.score : 0, acc: 0, quit: 1 } : res);
    try { sessionStorage.removeItem(KEY); } catch (e) {} if (run !== r) return App.play ? undefined : 0; const here = N.on && N.room && N.room.code === r.code;
    if (quit) { if (res && res.error) UI.note(T('rm_loadErr')); run = null; return App.go(here ? 'room' : 'home', { back: 1 }); }
    const s = r.song, lv = res.lv === undefined ? r.go.lv : res.lv; r.res = res; r.rec = safe(() => St.record(s.id, r.go.mode, lv, res)); App.go('roomend', { run: r });
  };

  /* ---- what the room says ---- */
  DN.on('net:go', d => { const f = N.race; if (R.end) R.end = null; if (!f) return; if (f.me >= 0 && !d.back) return R.dance(f); if (App.playing) return; if (App.cur === 'room') DN.emit('net:room'); else App.go('room'); });
  DN.on('net:score', d => { const r = run; if (r && r.on && !r.over && r.f === N.race && r.G === DN.Play.now) r.G.other(d.i, { score: d.o.s, combo: d.o.c, px: d.o.p, fever: d.o.f, j: d.o.j === undefined ? undefined : K.J[d.o.j] }); });
  DN.on('net:result', d => { const r = run; if (r && r.on && !r.over && r.f === N.race) other(r, d.i, d.r); });
  DN.on('net:end', d => { R.end = d; if (run && run.f.go.n === d.go.n && !run.over) return; if (App.playing) return; if (App.cur === 'roomend') DN.emit('room:end'); else if (App.cur === 'room' && d.list) App.go('roomend', { end: d }); });
  /* the line, while a song is on */
  let told = ''; DN.on('net:say', k => { if (!App.playing) { told = ''; return; } if (N.bad && k !== told) { told = k; UI.note(T('rm_' + k), 2200); } else if (!N.bad && !k && told) { told = ''; UI.note(T('rm_backon'), 1600); } });
  DN.on('net:lost', d => { const G = DN.Play && DN.Play.now, r = run, song = App.playing && G && r && r.G === G && !r.over; if (d.why === 'kicked') { UI.note(T('rm_kicked'), 4200); if (App.playing && G) return G.leave({ quit: true }); if (App.cur === 'room' || App.cur === 'roomend' || App.cur === 'wardrobe') App.go('home', { back: 1 }); return; }
    if (song && r.on) { r.alone = d.why; UI.note(T('rm_solo'), 3600); return; } UI.note(T('rm_' + d.why), 4200); if (song) return G.leave({ quit: true }); if (App.cur === 'roomend') return DN.emit('room:end'); if (!App.playing) App.go('home', { back: 1 }); });
})();
