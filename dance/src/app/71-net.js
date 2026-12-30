/* Rooms: the lines between the phones (PeerJS). One page keeps the room (the host), up to five others come in with a code or a link; the host passes everything on.
   Every phone judges its own dancer against its own sound. What goes over the line: who is in the room, the common moment of beat 0, small score news, the result.
   No pages in here: the screens listen to DN.on('net:…'): room (anything changed), use (an item of a friend), cut { j, i }, say (state of the line), go { go, back }, t0, score { i, o }, result { i, r }, end { list, win }, chat { seat, k | r }, came / left (name), lost { why, race }.
   In the address, for tests: ph=host:port (own signalling server), tk=token, lag=ms and jit=ms (everything goes out later). */
(function () {
  'use strict';
  const K = DN.NetCheck, { MAX, PRE } = K, St = DN.Store, EM = DN.emit, Q = new URLSearchParams(location.search), now = () => performance.timeOrigin + performance.now(), KEY = 'dn_room', AWAY = 45000;
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const rid = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let o = ''; for (let i = 0; i < n; i++) o += a[Math.floor(Math.random() * a.length)]; return o; };
  let token = rd('mh_token', null); if (typeof token !== 'string' || !token) { token = rid(16); wr('mh_token', token); } if (Q.get('tk')) token = Q.get('tk');
  const ICE = [{ urls: 'stun:stun.miwifi.com:3478' }, { urls: 'stun:stun.qq.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }];
  const opts = tk => { const o = { config: { iceServers: ICE, iceCandidatePoolSize: 4 }, debug: 0 }, ph = Q.get('ph'); if (tk) o.token = tk; if (ph) { const [a, b] = ph.split(':'); Object.assign(o, { host: a, port: +b || 9000, path: '/', secure: false, config: { iceServers: [] } }); } return o; };
  const LAG = +Q.get('lag') || 0, JIT = +Q.get('jit') || 0, KA = () => window.KeepAlive;
  const N = DN.Net = { on: 0, host: 0, room: null, seat: -1, peer: null, link: null, links: [], off: 0, rtt: 0, race: null, note: '', bad: false, gen: 0, max: MAX, get token() { return token; } };
  N.time = () => now() + N.off;                         // the host's clock, in ms
  const post = (c, m) => { if (!c || !c.open) return; const go = () => { try { c.send(m); } catch (e) {} }; if (!LAG && !JIT) return go(); const t = now(); c.due = Math.max(c.due || 0, t + LAG + Math.random() * JIT); (c.late = c.late || []).push(go); setTimeout(() => c.late.shift()(), c.due - t); };   // in the order they were sent, as on a real line
  const tell = (m, not) => { if (N.host) { for (const l of N.links) if (l !== not && l.seat >= 0) post(l.c, m); } else post(N.link, m); };
  /* the library for the lines comes only when somebody opens or enters a room */
  let lib = null; const need = () => window.Peer ? Promise.resolve() : lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'net.js?v=' + (DN.NETV || 0); s.onload = () => { KA().onResume(resume); ok(); }; s.onerror = () => { lib = null; no(new Error('loadErr')); }; document.head.appendChild(s); }));
  const say = (k, bad) => { if (N.note === k && N.bad === !!bad) return; N.note = k; N.bad = !!bad; EM('net:say', k); }, hold = () => { try { KA().hold(document.title + ' · ' + N.room.code); } catch (e) {} };
  const mine = () => { const s = St.s, id = s.dancer || ((DN.DANCERS || [])[0] || { id: '' }).id; return K.person({ name: St.name, av: St.av, id, look: s.look[id], lv: s.sel.lv }); };
  /* ---- a page that is loaded again finds its room by this note (only in this tab) ---- */
  const keep = () => { if (!N.on || !N.room) return; let o; if (!N.host) o = { role: 'guest', code: N.room.code, at: Date.now() }; else { const r = N.room, f = N.race; o = { role: 'host', at: Date.now(), ban: [...N.ban], room: Object.assign({}, r, { p: r.p.map(p => p && Object.assign({}, p, { link: null })) }), race: f && { go: f.go, me: f.me, at: f.at, tk: f.tk, sc: f.sc, res: f.res, xl: f.xl, xc: f.xc } }; } try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const forget = () => { try { sessionStorage.removeItem(KEY); } catch (e) {} };
  N.kept = () => { try { const o = JSON.parse(sessionStorage.getItem(KEY)); return o && Date.now() - o.at < 15 * 60e3 && (o.role === 'host' ? o.room && K.code(o.room.code) : K.code(o.code)) ? o : null; } catch (e) { return null; } }; N.forget = forget;
  const reset = () => { const p = N.peer; if (p) setTimeout(() => { try { p.destroy(); } catch (e) {} }, 350); clearInterval(N.beat); Object.assign(N, { on: 0, host: 0, room: null, seat: -1, peer: null, link: null, links: [], off: 0, rtt: 0, race: null, note: '', bad: false, gen: N.gen + 1, ban: new Set(), last: null }); forget(); try { KA().release(); } catch (e) {} if (/^#[A-Za-z0-9]{4}$/.test(location.hash)) try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} };
  N.leave = () => { if (!N.on) return; tell({ t: 'bye' }); reset(); };
  N.url = () => location.origin + location.pathname + '#' + N.room.code;
  N.count = () => N.room ? N.room.p.filter(p => p && p.on).length : 0;

  /* ================= host ================= */
  /* the computer's dancers for the empty places: those that nobody has, and when these run out the same ones in other colours */
  const fill = () => { const r = N.room, hx = r.p.filter(p => p && p.on).length; if (r.ex.duo && hx > 2) r.ex = K.ex(Object.assign({}, r.ex, { duo: 0 }), r.mode); const wx = DN.Extras && DN.Extras.need(r.ex) ? K.crew(r.ex, hx, r.bots) : r.bots, n = Math.min(wx, MAX - (wx > r.bots ? hx : r.p.filter(Boolean).length)), D = (DN.DANCERS || []).map(d => d.id), taken = r.p.filter(Boolean).map(p => p.id); let L = r.bl.map(b => b.id).filter((id, i, a) => D.includes(id) && !taken.includes(id) && a.indexOf(id) === i); const rest = D.filter(id => !taken.includes(id) && !L.includes(id)); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } L = L.concat(rest).slice(0, n); for (let i = 0; L.length < n; i++) L.push(D.length ? D[i % D.length] : ''); const seen = {}; for (const id of taken) seen[id] = 1; r.bl = L.map((id, i) => { const t = seen[id] || 0; seen[id] = t + 1; return { id, t: Math.min(3, t), skill: DN.clamp(r.skill + [0, .3, -.4, .5, -.7][i], 0, 5) }; }); };
  const pub = () => { const r = N.room; return { code: r.code, n: r.n, st: r.st, song: r.song, mode: r.mode, lv: r.lv, own: r.own, scene: r.scene, bots: r.bots, skill: r.skill, ex: r.ex, bl: r.bl, p: r.p.map(p => p && { name: p.name, av: p.av, id: p.id, look: p.look, lv: p.lv, on: p.on, rdy: p.rdy, wins: p.wins }) }; };
  const sync = () => { if (N.host) { fill(); tell({ t: 'room', room: pub() }); } keep(); EM('net:room'); };
  N.set = o => { if (!N.host || N.room.st === 'play') return; const r = N.room; Object.assign(r, K.rules(Object.assign({}, r, o))); try { const s = St.s.sel; s.song = r.song; s.mode = r.mode; s.lv = r.lv; s.skill = r.skill; St.save(); wr('mh_dn_room', { bots: r.bots, own: r.own, scene: r.scene, ex: r.ex }); } catch (e) {} sync(); };
  /* somebody changed the dancer, the clothes, the name or the own difficulty */
  N.redress = () => { if (!N.on || !N.room) return; const m = mine(), p = N.room.p[N.seat]; if (p) Object.assign(p, m); if (N.host) sync(); else { post(N.link, Object.assign({ t: 'set' }, m)); EM('net:room'); } };
  N.ready = v => { const p = N.room && N.room.p[N.seat]; if (!p) return; p.rdy = v ? 1 : 0; if (N.host) sync(); else { post(N.link, { t: 'rdy', v: p.rdy }); EM('net:room'); } };
  N.kick = k => { const p = N.host && k > 0 && N.room.p[k]; if (!p) return; N.ban.add(p.tk); const l = p.link; if (l) { post(l.c, { t: 'kick' }); l.seat = -1; setTimeout(() => { try { l.c.close(); } catch (e) {} }, 400 + LAG); } gonePlayer(p.tk); N.room.p[k] = null; sync(); };
  const gonePlayer = tk => { const f = N.race; if (!f || !f.tk) return; const i = f.tk.indexOf(tk); if (i >= 0 && !f.res[i]) { f.res[i] = Object.assign(last(f, i), { gone: 1 }); told(i, f.res[i]); } };
  const last = (f, i) => { const s = f.sc[i] || { s: 0, a: 0 }; return { score: s.s, acc: s.a, best: 0, grade: '', full: 0, all: 0, quit: 0, gone: 0 }; };
  const gone = l => { const i = N.links.indexOf(l); if (i < 0 || !N.host) return; N.links.splice(i, 1); const p = l.seat >= 0 && N.room.p[l.seat]; if (!p || p.link !== l) return; p.on = 0; p.rdy = 0; p.link = null; p.off = now(); EM('net:left', p.name); sync(); };
  N.open = async was => {
    await need(); reset(); const gen = N.gen, w = was && K.room(was.room) ? was : null, old = rd('mh_dn_room', {}) || {}, s = St.s.sel; N.on = N.host = 1; N.seat = 0;
    if (w) { const r = N.room = K.room(w.room); r.p.forEach((p, i) => { if (p) { p.tk = String((w.room.p[i] || {}).tk || ''); p.link = null; p.on = i ? 0 : 1; p.off = now(); } }); r.p[0] = Object.assign(r.p[0] || { wins: 0 }, mine(), { on: 1, rdy: 0, tk: token }); N.ban = new Set(Array.isArray(w.ban) ? w.ban : []); r.n = Math.max(r.n, w.race ? w.race.go.n : 0);
      const f = w.race, g = f && K.go(Object.assign({}, f.go, { me: f.me, at: f.at, sc: f.sc, xl: f.xl, xc: f.xc })); if (g && r.st === 'play' && (!f.at || now() < f.at + K.len(K.song(g.song)) * 1000 + 6000)) N.race = { go: g, me: g.me, at: f.at || 0, t0: now(), tk: f.tk, rdy: new Set(), sc: f.sc, res: f.res, xl: g.xl, xc: g.xc }; else r.st = 'room'; }
    else N.room = Object.assign(K.rules({ song: s.song, mode: s.mode, lv: s.lv, skill: s.skill, bots: old.bots, own: old.own, scene: old.scene, ex: old.ex }), { code: rid(4), n: 0, st: 'room', bl: [], p: [Object.assign(mine(), { on: 1, rdy: 0, wins: 0, tk: token })].concat(Array(MAX - 1).fill(null)) });
    fill(); hold(); keep(); say('conn'); let tries = 0;
    N.dial = () => {
      if (gen !== N.gen) return; const id = PRE + N.room.code, p = N.peer = new Peer(id, opts(KA().token(id)));
      p.on('open', () => { if (p !== N.peer) return; tries = 0; say(''); keep(); EM('net:open'); });
      p.on('connection', c => { const l = { c, seat: -1, tk: '', last: now(), n: 0 }; if (N.links.length > 24) { try { c.close(); } catch (e) {} return; } N.links.push(l); c.on('data', m => { if (gen === N.gen) hostHear(l, m); }); c.on('close', () => { if (gen === N.gen) gone(l); }); c.on('error', () => {}); });
      p.on('disconnected', () => { if (p === N.peer) setTimeout(() => { if (gen === N.gen && p === N.peer && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 1500); });
      p.on('error', e => { if (gen !== N.gen || p !== N.peer) return;
        if (e.type === 'unavailable-id') { try { p.destroy(); } catch (x) {} if (!w && N.count() < 2 && ++tries < 8) { N.room.code = rid(4); EM('net:room'); N.dial(); } else { say('noServer', 1); setTimeout(() => { if (p === N.peer) N.dial(); }, 2500); } }
        else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { say('noServer', 1); setTimeout(() => { if (gen !== N.gen || p !== N.peer) return; if (p.destroyed) N.dial(); else if (p.disconnected) try { p.reconnect(); } catch (x) {} }, 3000); } });
    }; N.dial(); let at = now();
    N.beat = setInterval(() => { const t = now(), slept = t - at > 5000; at = t; const r = N.room; if (slept) { for (const l of N.links) l.last = t; return; } for (const l of N.links.slice()) { l.n = 0; if (t - l.last > (l.seat < 0 ? 20000 : 11000)) { try { l.c.close(); } catch (e) {} gone(l); } }
      let ch = 0; r.p.forEach((p, i) => { if (p && i && !p.on && t - p.off > AWAY && !(N.race && N.race.tk.includes(p.tk))) { r.p[i] = null; ch = 1; } }); if (ch) sync(); tick(); if (N.race && N.race.at) keep(); }, 500);
    await new Promise(ok => { const f = DN.on('net:open', () => { f(); ok(); }); setTimeout(ok, 7000); });
  };
  function hostHear(l, m) {
    if (!m || typeof m !== 'object' || !N.host) return; l.last = now(); if (++l.n > 90) return;          // nobody needs more than that in half a second
    const r = N.room, f = N.race;
    if (m.t === 'hello') {
      if (l.seat >= 0) return; const tk = typeof m.tk === 'string' ? m.tk.slice(0, 40) : ''; if (!tk) return; l.tk = tk; if (m.v !== K.sig()) return post(l.c, { t: 'old' }); if (N.ban.has(tk)) return post(l.c, { t: 'kick' });
      let k = r.p.findIndex(q => q && q.tk === tk); if (k === 0) k = -1; const back = k > 0; if (!back) k = r.p.findIndex((q, i) => i && !q); if (k < 1) k = r.p.findIndex((q, i) => i && !q.on && now() - q.off > 10000 && !(f && f.tk.includes(q.tk))); if (k < 1) return post(l.c, { t: 'full' });
      const was = back ? r.p[k] : null; if (was && was.link && was.link !== l) { const o = was.link; o.seat = -1; try { o.c.close(); } catch (e) {} }
      l.seat = k; r.p[k] = Object.assign(K.person(m), { on: 1, rdy: 0, wins: was ? was.wins : 0, tk, link: l, off: 0 }); fill(); post(l.c, { t: 'welcome', seat: k, h: now(), room: pub() }); if (f) call(l); else if (back && N.last) post(l.c, N.last); sync(); if (!was) EM('net:came', r.p[k].name); return;
    }
    const p = l.seat >= 0 ? r.p[l.seat] : null; if (!p || p.link !== l) return;
    if (m.t === 'ping') { if (typeof m.c === 'number' && isFinite(m.c)) post(l.c, { t: 'pong', c: m.c, h: now() }); }
    else if (m.t === 'set') { Object.assign(p, K.person(m)); sync(); }
    else if (m.t === 'rdy') { p.rdy = m.v ? 1 : 0; sync(); }
    else if (m.t === 'chat') { const c = K.chat(m), t = now(); if (!c || t - (l.ct || 0) < 450) return; l.ct = t; c.seat = l.seat; tell(Object.assign({ t: 'chat' }, c), l); EM('net:chat', c); }
    else if (m.t === 'bye' || m.t === 'brb') { const k = l.seat, n = p.name; if (m.t === 'brb') { gone(l); return; } l.seat = -1; gonePlayer(p.tk); r.p[k] = null; EM('net:left', n); sync(); }
    else if (f && m.n === f.go.n) { const i = f.tk.indexOf(l.tk); if (i < 0) return; if (m.t === 'ready') { f.rdy.add(i); tick(); } else if (m.t === 's') { const o = K.score(m); if (!o || f.res[i]) return; f.sc[i] = o; tell(Object.assign({ t: 's', n: f.go.n, i }, o), l); EM('net:score', { i, o }); } else if (m.t === 'x') { const u = K.use(Object.assign({}, m, { i }), f.go.list.length); if (u && !f.res[i]) used(f, u, l); } else if (m.t === 'r') { const o = K.result(m.r); if (!o || f.res[i]) return; o.gone = 0; f.res[i] = o; told(i, o, l); tick(); } }
  }
  /* an item was used: kept for those who come back in the middle, and passed on once */
  const used = (f, u, not) => { if (!f.go.ex || !f.go.ex.items || f.xl.length > 230 || f.xl.some(q => q.i === u.i && q.c === u.c)) return false; f.xl.push(u); if (N.host) tell(Object.assign({ t: 'x', n: f.go.n }, u), not); if (u.i !== f.me) EM('net:use', u); return true; };
  N.use = u => { const f = N.race; if (!f || f.me < 0) return; u = K.use(Object.assign({}, u, { i: f.me }), f.go.list.length); if (!u) return; used(f, u); if (!N.host) post(N.link, Object.assign({ t: 'x', n: f.go.n }, u)); };
  /* the host says who leaves in a knockout: number j is i */
  N.cut = (j, i) => { const f = N.race; if (!f || !N.host || f.xc.length !== j) return; f.xc.push(i); tell({ t: 'xc', n: f.go.n, j, i }); };
  const told = (i, r, not) => { tell({ t: 'r', n: N.race.go.n, i, r }, not); EM('net:result', { i, r }); };
  const call = l => { const f = N.race; post(l.c, Object.assign({ t: 'go' }, f.go, { me: f.tk.indexOf(l.tk), at: f.at, sc: f.sc, xl: f.xl, xc: f.xc })); };
  /* everybody to the stage */
  N.start = () => {
    const r = N.room; if (!N.host || N.race || r.st === 'play') return; fill(); const list = [], tk = [], P = r.p.map((p, i) => [p, i]).filter(q => q[0] && q[0].on); for (const [p, i] of P) { list.push({ seat: i, name: p.name, av: p.av, id: p.id, look: p.look, lv: r.own ? p.lv : r.lv }); tk.push(p.tk); } for (const b of r.bl.slice(0, MAX - list.length)) { list.push({ bot: b }); tk.push(null); }
    r.n++; r.st = 'play'; for (const p of r.p) if (p) p.rdy = 0; const go = K.go({ n: r.n, song: r.song, mode: r.mode, lv: r.lv, own: r.own, scene: r.scene, seed: Math.floor(Math.random() * 1e9), list, me: 0, ex: r.ex }); if (!go) { r.st = 'room'; return; }
    N.last = null; N.race = { go, me: 0, at: 0, t0: now(), tk, rdy: new Set(), sc: list.map(() => null), res: list.map(() => null), xl: [], xc: [] }; for (const l of N.links) if (l.seat >= 0) call(l); sync(); EM('net:go', { go, back: 0 });
  };
  /* waits for everybody who is loading, then names the moment of beat 0; at the end waits a little for the slow ones */
  const tick = () => { const f = N.race; if (!N.host || !f) return; const on = tk => N.room.p.some(p => p && p.on && p.tk === tk), song = K.song(f.go.song), t = now();
    if (!f.at) { const all = f.tk.every((tk, i) => !tk || f.rdy.has(i) || !on(tk)), here = f.rdy.has(0) || !!f.res[0]; if (all && (here || f.tk.length < 2) || t - f.t0 > (here ? 25000 : 45000)) { f.at = Math.round(t + 500 + 2 * LAG + K.lead(song) * 1000); tell({ t: 't0', n: f.go.n, at: f.at }); keep(); EM('net:t0', f.at); } return; }
    if (f.tk.every((tk, i) => !tk || f.res[i] || !on(tk) && t > f.at + K.len(song) * 1000) || t > f.at + K.len(song) * 1000 + 9000) over(); };
  /* with extra rules the game master of this phone knows the end; if it was not there to the end, the song is gone through again with what was noted down */
  const master = f => { const X = DN.Extras; if (!X || !X.live(f.go.ex)) return null; const s = K.song(f.go.song), bots = f.go.list.map((q, i) => q.bot ? N.bot(f.go, i) : null); let x = f.x; if (x && x.b < x.beats - 6) x = null; if (x) { x.bots.forEach(b => { if (b) b.update(K.len(s) + 9); }); x.step((x.beats + 24) * x.spb); } else { x = N.master(f); bots.forEach((b, i) => { if (b) x.attach(i, b.judge); }); x.known = f.xc; DN.XGame.run(x, bots, f.xl); } f.res.forEach((o, i) => { if (o && o.x && i !== x.me) x.setState(i, o.x); }); return x; };
  N.master = (f, o) => { const go = f.go, s = K.song(go.song); return new DN.XGame(Object.assign({ ex: go.ex, chart: DN.Chart.make(s, go.mode, go.lv, { seed: s.id, aspect: 1, mod: DN.Extras.mods(go.ex) }), n: go.list.length, me: -1, bot: go.list.map(q => !!q.bot), seed: go.seed, online: 1, decide: false, score: i => f.res[i] ? f.res[i].score : f.sc[i] ? f.sc[i].s : 0, gone: i => !!(f.res[i] && (f.res[i].gone || f.res[i].quit)) }, o)); };
  const over = () => { const f = N.race, r = N.room, x = (() => { try { return master(f); } catch (e) { console.error(e); return null; } })(), list = f.go.list.map((q, i) => { if (q.bot) { if (x && x.J[i]) return K.result(x.J[i].result()); const b = N.bot(f.go, i, f.go); b.update(K.len(K.song(f.go.song)) + 9); return K.result(b.result()); } return f.res[i] || Object.assign(last(f, i), { gone: 1 }); }), fit = list.map((x, i) => x.quit || x.gone || !x.score ? -1 : x.score), top = Math.max(...fit), fin = x ? x.final(list.map((q, i) => ({ i, score: q.score, gone: q.gone || q.quit }))) : null, win = fin ? fin.win.filter(i => fit[i] > 0) : top > 0 && list.length > 1 ? fit.map((s, i) => s === top ? i : -1).filter(i => i >= 0) : [];
    for (const i of win) { const p = f.tk[i] && r.p.find(q => q && q.tk === f.tk[i]); if (p) p.wins++; } const ends = fin && K.fin(Object.assign({ out: x.P.map(p => p.out ? Math.min(99, Math.round(100 * p.out / x.beats)) : 0) }, fin), list.length), m = N.last = { t: 'end', n: f.go.n, list, win, x: ends || undefined }; N.race = null; r.st = 'room'; tell(m); sync(); EM('net:end', { go: f.go, me: f.me, list, win, x: ends }); };
  /* the same computer dancer on every phone: nothing about it has to be sent */
  N.bot = (go, i) => { const s = K.song(go.song); return new DN.Bot(DN.Chart.make(s, go.mode, go.lv, { seed: s.id, aspect: 1, mod: DN.Extras ? DN.Extras.mods(go.ex) : undefined }), go.list[i].bot.skill, go.seed + ':' + i); };

  /* ================= guest ================= */
  N.join = (code, again) => new Promise(async (ok, no) => {
    try { await need(); } catch (e) { return no(new Error('loadErr')); } reset(); const gen = N.gen; N.on = 1; let ever = 0, fails = 0, heard = now(), bad = 0; const quit = k => { if (gen !== N.gen) return; const race = N.race; reset(); if (ever) EM('net:lost', { why: k, race }); else no(new Error(k)); };
    /* how long it is tried again: a room that one was in for 45 seconds, after loading the page again 20, a new one not at all */
    const more = () => { const t = now(); if (!bad) bad = t; return t - bad < (ever ? AWAY : again ? 20000 : 0); };
    const connect = N.dial = () => {
      if (gen !== N.gen) return; say(ever ? 'again' : 'conn', ever); let p = N.peer; if (p && !p.destroyed && !p.disconnected && p.open) return link(); if (p) try { p.destroy(); } catch (e) {} p = N.peer = new Peer(opts()); setTimeout(() => { if (gen !== N.gen || p !== N.peer || p.open || p.destroyed || p.disconnected) return; if (++fails > 1 && !more()) return quit(ever ? 'lost' : 'noServer'); more(); say('noServer', 1); connect(); }, 9000); p.on('open', () => { if (p === N.peer) link(); });
      p.on('error', e => { if (gen !== N.gen || p !== N.peer) return; if (e.type === 'peer-unavailable') { if (more()) setTimeout(() => { if (p === N.peer) connect(); }, 1500); else quit(ever ? 'lost' : 'notFound'); } else if (++fails > 4 && !more()) quit(ever ? 'lost' : 'noServer'); else { say('noServer', 1); try { p.destroy(); } catch (x) {} setTimeout(() => { if (p === N.peer) connect(); }, 2000); } });
    };
    const link = () => {
      if (gen !== N.gen) return; const was = N.link, c = N.link = N.peer.connect(PRE + code, { reliable: true, serialization: 'json' }), to = setTimeout(() => { if (c !== N.link || c.open || gen !== N.gen) return; if (++fails > 3 && !more()) return quit(ever ? 'lost' : 'noWay'); try { N.peer.destroy(); } catch (e) {} connect(); }, 9000); if (was) try { was.close(); } catch (e) {} if (!c) return;
      c.on('open', () => { clearTimeout(to); if (c !== N.link) return; heard = now(); post(c, Object.assign({ t: 'hello', v: K.sig(), tk: token }, mine())); }); c.on('error', () => {});
      c.on('close', () => { if (c === N.link && gen === N.gen) { say('again', 1); more(); setTimeout(() => { if (c === N.link) connect(); }, 700); } });
      c.on('data', m => { if (gen !== N.gen || c !== N.link || !m || typeof m !== 'object') return; heard = now();
        if (m.t === 'welcome') { const r = K.room(m.room); if (!r) return quit('old'); const first = !ever; ever = 1; fails = bad = 0; N.seat = DN.clamp(m.seat | 0, 1, MAX - 1); N.room = r; if (first && typeof m.h === 'number') N.off = m.h - now(); say(''); hold(); keep(); if (N.race && r.st !== 'play') { const f = N.race; N.race = null; f.lost = 1; EM('net:end', { go: f.go, me: f.me, list: null, win: [] }); } for (let i = 0; i < 10; i++) setTimeout(ping, i * 130); EM('net:room'); ok(); return; }
        if (m.t === 'full' || m.t === 'old' || m.t === 'kick' || m.t === 'bye') return quit({ kick: 'kicked', bye: 'hostGone' }[m.t] || m.t); if (m.t === 'brb') { say('hostAway', 1); more(); c.close(); return; } if (ever) hear(m); });
    };
    const S = N.samp = [], ping = () => { if (gen === N.gen) post(N.link, { t: 'ping', c: now() }); }; N.pings = () => { for (let i = 0; i < 12; i++) setTimeout(ping, i * 90); };
    N.pong = m => { const t = now(), rtt = t - m.c; if (!(rtt >= 0 && rtt < 4000) || typeof m.h !== 'number' || !isFinite(m.h)) return; S.push([rtt, m.h + rtt / 2 - t, t]); if (S.length > 40) S.shift(); const b = K.clock(S, t); N.rtt = b[0]; N.off = b[1]; };
    N.stale = () => now() - heard; let bt = 0; N.beat = setInterval(() => { ping(); if (++bt % 20 === 0) keep(); if (ever && N.link && N.link.open && now() - heard > 9000) { heard = now(); more(); try { N.peer.destroy(); } catch (e) {} connect(); } }, 1500); connect();
  });
  function hear(m) {
    const f = N.race;
    if (m.t === 'pong') N.pong(m); else if (m.t === 'room') { const r = K.room(m.room); if (!r || r.code !== N.room.code) return; const p = N.room.p[N.seat]; if (p && r.p[N.seat]) { const q = r.p[N.seat]; Object.assign(q, { id: p.id, look: p.look, lv: p.lv }); } N.room = r; EM('net:room'); }
    else if (m.t === 'chat') { const c = K.chat(m); if (c && Number.isInteger(m.seat) && m.seat >= 0 && m.seat < MAX) { c.seat = m.seat; EM('net:chat', c); } }
    else if (m.t === 'go') { const go = K.go(m); if (!go) return; if (f && f.go.n === go.n) { if (go.at && !f.at) { f.at = go.at; EM('net:t0', go.at); } go.sc.forEach((o, i) => { if (o && i !== f.me) { f.sc[i] = o; EM('net:score', { i, o }); } }); go.xl.forEach(u => used(f, u)); for (const u of f.xl) if (u.i === f.me && !go.xl.some(q => q.i === u.i && q.c === u.c)) post(N.link, Object.assign({ t: 'x', n: go.n }, u)); go.xc.forEach((i, j) => { f.xc[j] = i; EM('net:cut', { j, i }); }); if (f.rdyd) post(N.link, { t: 'ready', n: go.n }); if (f.me >= 0) { if (f.res[f.me]) post(N.link, { t: 'r', n: go.n, r: f.res[f.me] }); else if (f.sc[f.me]) post(N.link, Object.assign({ t: 's', n: go.n }, f.sc[f.me])); } return; }
      N.pings(); N.race = { go, me: go.me, at: go.at, sc: go.list.map((q, i) => go.sc[i] || null), res: go.list.map(() => null), xl: go.xl, xc: go.xc }; EM('net:go', { go, back: go.at ? 1 : 0 }); }
    else if (f && m.n === f.go.n) { if (m.t === 't0') { if (typeof m.at === 'number' && Math.abs(m.at - N.time()) < 60000) { f.at = m.at; EM('net:t0', m.at); } } else if (m.t === 's' || m.t === 'r') { const i = m.i; if (!Number.isInteger(i) || i < 0 || i >= f.go.list.length || i === f.me) return; if (m.t === 's') { const o = K.score(m); if (o) { f.sc[i] = o; EM('net:score', { i, o }); } } else { const r = K.result(m.r); if (r) { f.res[i] = r; EM('net:result', { i, r }); } } } else if (m.t === 'x') { const u = K.use(m, f.go.list.length); if (u && u.i !== f.me) used(f, u); } else if (m.t === 'xc') { if (Number.isInteger(m.j) && m.j >= 0 && m.j < 4 && Number.isInteger(m.i) && m.i >= 0 && m.i < f.go.list.length) { f.xc[m.j] = m.i; EM('net:cut', { j: m.j, i: m.i }); } } else if (m.t === 'end') { const e = K.end(m, f.go.list.length); N.race = null; EM('net:end', { go: f.go, me: f.me, list: e && e.list, win: e ? e.win : [], x: e && e.x }); } }
  }
  /* ================= the own dancer ================= */
  N.imReady = () => { const f = N.race; if (!f) return; f.rdyd = 1; if (N.host) { f.rdy.add(f.me); tick(); } else post(N.link, { t: 'ready', n: f.go.n }); };
  N.score = o => { const f = N.race; if (!f || f.me < 0 || f.res[f.me]) return; f.sc[f.me] = o; const m = Object.assign({ t: 's', n: f.go.n }, o); if (N.host) { m.i = f.me; tell(m); } else post(N.link, m); };
  N.result = r => { const f = N.race; if (!f || f.me < 0 || f.res[f.me]) return; r = K.result(r); if (!r) return; f.res[f.me] = r; if (N.host) { told(f.me, r); tick(); } else post(N.link, { t: 'r', n: f.go.n, r }); };
  let ct = 0; N.chat = c => { const t = now(); if (!N.on || t - ct < 600) return false; ct = t; c = K.chat(c); if (!c) return false; c.seat = N.seat; tell(Object.assign({ t: 'chat' }, c)); EM('net:chat', c); return true; };
  /* the page was away (another app, a locked phone) */
  function resume(i) { if (!N.on) return; const t = now(); if (N.host) { for (const l of N.links) l.last = t; const p = N.peer; if (i.away < 3000 && !i.online) return; if (!p || p.destroyed || i.frozen > 20000 && !KA().live(p)) { if (p) try { p.destroy(); } catch (e) {} N.dial(); } else if (p.disconnected) try { p.reconnect(); } catch (e) {} } else if (N.room && N.stale() > 6000) { try { N.peer.destroy(); } catch (e) {} N.dial(); } }
  addEventListener('pagehide', () => { if (!N.on || !N.room) return; keep(); tell({ t: 'brb' }); });
  N.sync = sync; N.mine = mine; N.now = now;
})();
