/* Running with friends. One phone keeps the room (the host), up to five others come in with a code or a link.
   Every phone works out its own animal and tells the others; the host also runs the computer runners and passes everything on.
   Whoever is hit decides about it: nothing is ever taken away from a player because of somebody else's slow line.
   The host chooses the picture for everybody: the 3D tracks or the flat lane. The lines are the same for both; the rules for others on the flat lane are in core/53-flatfar.js. */
(function () {
  'use strict';
  const { clamp } = TT, T = TT.T, St = TT.Store, UI = TT.UI, G = TT.G, MAX = 6, PRE = 'yejutl-v10-', LEAD = 5.6, LEAD2 = 4.2, POINTS = [10, 7, 5, 3, 2, 1], now = () => performance.now(), Q = new URLSearchParams(location.search);
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const rid = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let o = ''; for (let i = 0; i < n; i++) o += a[Math.floor(Math.random() * a.length)]; return o; };
  let token = rd('mh_token', null); if (!token) { token = rid(16); wr('mh_token', token); } if (Q.get('tk')) token = Q.get('tk');
  const ICE = [{ urls: 'stun:stun.miwifi.com:3478' }, { urls: 'stun:stun.qq.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }];
  const opts = () => { const o = { config: { iceServers: ICE, iceCandidatePoolSize: 4 }, debug: 0 }, ph = Q.get('ph'); if (ph) { const [a, b] = ph.split(':'); Object.assign(o, { host: a, port: +b || 9000, path: '/', secure: false, config: { iceServers: [] } }); } return o; };
  const LAG = +Q.get('lag') || 0;                       // tests: everything goes out this many ms late
  const N = TT.Net = { on: 0, host: 0, dead: 1, room: null, seat: -1, peer: null, link: null, fast: null, links: [], off: 0, rtt: 0, race: null, max: MAX };
  N.name = v => { if (v !== undefined) wr('mh_name', String(v).trim().slice(0, 10)); return String(rd('mh_name', '') || '').slice(0, 10); };
  N.time = () => now() + N.off;                         // the host's clock
  const post = (c, m) => { if (!c || !c.open) return; if (LAG) setTimeout(() => { try { c.send(m); } catch (e) {} }, LAG); else try { c.send(m); } catch (e) {} };
  /* to everybody else: a guest tells the host, the host tells the guests */
  const tell = (m, not) => { if (N.host) { for (const l of N.links) if (l.c !== not && l.seat >= 0) post(l.c, m); } else post(N.link, m); };
  /* what comes from another phone is only believed after a look at it */
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), clean = m => { const kind = own(TT.ANIMALS, m.kind) ? m.kind : 'pig', wear = {}; for (const p of ['hat', 'neck', 'face', 'back']) { const w = m.wear && m.wear[p]; if (typeof w === 'string' && own(TT.WEAR, w) && TT.WEAR[w][0] === p && TT.wearFor(kind, w)) wear[p] = w; } return { skl: typeof m.skl === 'string' && own(TT.SHARED, m.skl) ? m.skl : '', trail: typeof m.trail === 'string' && own(TT.TRAILS, m.trail) ? m.trail : '', name: String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 10) || TT.T.nick(kind), kind, coat: 'abc'.includes(m.coat) && String(m.coat).length === 1 ? m.coat : 'a', wear, look: TT.FLATLOOKS.includes(m.look) ? m.look : 'roll' }; };
  /* how the race is run: picture (3D or the flat lane, and there the place, '' = all of them), level, speed, way to win, switches. On the flat lane there are fewer ways, and nothing to mirror */
  const RULES = ['', 'team', 'out', 'crown', 'potato', 'snack'], RULEF = ['', 'out', 'snack'], how = m => { const flat = m.view === 'flat', sw = {}; for (const k of TT.SWITCHES) if (m.sw && typeof m.sw === 'object' && own(m.sw, k) && m.sw[k] && !(flat && k === 'mirror')) sw[k] = 1; return { view: flat ? 'flat' : '', place: TT.FLATP.includes(m.place) ? m.place : '', level: clamp(m.level | 0, 0, 5), speed: clamp(m.speed === undefined ? 1 : m.speed | 0, 0, 4), rule: (flat ? RULEF : RULES).includes(m.rule) ? m.rule : '', sw }; };
  N.rules = () => N.room && N.room.view === 'flat' ? RULEF : RULES; N.mine = () => { const k = St.s.animal; return { name: N.name() || T.nick(k), kind: k, coat: St.coat(k), wear: Object.assign({}, St.wear(k)), trail: St.s.trail || '', skl: St.skill(k), look: St.s.flat.look }; };
  /* what is run next: [name, where] */
  N.what = () => { const r = N.room, t = TT.track(r.track); return r.view === 'flat' ? [r.place ? TT.flatPlace(r.place) : T('fAll'), T('flatS2')] : [T.of(t), T(t.world)]; };
  /* the library for the lines between phones comes only when somebody wants to run with friends */
  let lib = null; const need = () => window.Peer ? Promise.resolve() : lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = TT.Files.root + 'net.js?v=' + (TT.NETV || 0); s.onload = ok; s.onerror = () => { lib = null; no(new Error('net.js')); }; document.head.appendChild(s); }));
  const say = (k, bad) => { N.note = k; N.bad = !!bad; if (N.onsay) N.onsay(k, bad); }, fresh = () => { if (G.scene && G.scene.isRoom) G.scene.refresh(); if (TT.Rec.fresh) TT.Rec.fresh(); }, hold = () => { try { if (window.KeepAlive) KeepAlive.hold(T('title') + ' · ' + N.room.code); } catch (e) {} };
  const reset = () => { const p = N.peer; N.dead = 1; if (p) setTimeout(() => { try { p.destroy(); } catch (e) {} }, 350); Object.assign(N, { on: 0, host: 0, room: null, seat: -1, peer: null, link: null, fast: null, links: [], off: 0, rtt: 0, race: null, gen: (N.gen || 0) + 1 }); clearInterval(N.beat); try { if (window.KeepAlive) KeepAlive.release(); } catch (e) {} if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
  N.leave = () => { if (!N.on) return; tell({ t: 'bye' }); reset(); };
  N.link2 = () => location.origin + location.pathname + '#' + N.room.code;
  /* ================= records =================
     Everybody brings the best times of the own phone along; the host puts them together and tells everybody. The record of the room on a map is the best of all who have been in this room.
     N.pals = { u: name }: u is a number for everybody who has come in; N.recs = { key: { u: [seconds, animal] } }, for the keys see St.rk */
  const isKey = k => { if (typeof k !== 'string' || k.length > 90) return false; const [a, ...m] = k.split('+'), [id, sp, x] = a.split('@'); return x === undefined && (sp === undefined || /^[0-4]$/.test(sp)) && (id.startsWith('f:') ? id === 'f:*' || TT.FLATP.includes(id.slice(2)) : !!TT.track(id)) && m.every(q => q === 'team' || TT.SWITCHES.includes(q)); };
  const isRec = (k, t, kind) => isKey(k) && Number.isFinite(t) && t > 5 && t < 3600 && (kind === '' || own(TT.ANIMALS, kind)), SLICE = 90, sName = v => String(v || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 10);
  const recs0 = () => { N.recs = {}; N.pals = {}; N.uid = {}; }; recs0();
  /* the best times of this phone, all or those that have just been run */
  const ownRecs = L => (L || Object.keys(St.s.best)).filter(k => isRec(k, St.s.best[k], '')).slice(-600).map(k => [k, St.s.best[k], (St.s.pb[k] || [''])[0]]);
  const uidOf = tk => { tk = '_' + tk; if (N.uid[tk] === undefined) N.uid[tk] = Object.keys(N.uid).length; return N.uid[tk]; };
  /* the host takes in what somebody has brought along, and tells the others what is new */
  const recIn = (tk, name, L) => { const u = uidOf(tk), out = [], named = N.pals[u] === name; if (u > 40) return; N.pals[u] = name; for (const e of Array.isArray(L) ? L.slice(0, SLICE) : []) { if (!Array.isArray(e) || !isRec(e[0], e[1], e[2])) continue; const o = N.recs[e[0]] || (N.recs[e[0]] = {}); if (o[u] && o[u][0] <= e[1]) continue; o[u] = [e[1], e[2]]; out.push([e[0], u, e[1], e[2]]); } if (out.length || !named) tell({ t: 'rec', p: { [u]: name }, r: out }); if (out.length) fresh(); };
  /* everything at once for somebody who has just come in */
  const recAll = c => { const L = []; for (const k in N.recs) for (const u in N.recs[k]) L.push([k, +u, ...N.recs[k][u]]); for (let i = 0; !i || i < L.length; i += SLICE) post(c, { t: 'rec', p: i ? {} : N.pals, r: L.slice(i, i + SLICE) }); };
  const recHear = m => { if (m.p && typeof m.p === 'object') for (const u in m.p) if (+u >= 0 && +u < 41) N.pals[+u] = sName(m.p[u]); let n = 0; for (const e of Array.isArray(m.r) ? m.r.slice(0, SLICE) : []) if (Array.isArray(e) && e[1] >= 0 && e[1] < 41 && isRec(e[0], e[2], e[3])) { (N.recs[e[0]] || (N.recs[e[0]] = {}))[e[1] | 0] = [e[2], e[3]]; n++; } if (n) fresh(); };
  N.told = L => { const b = ownRecs(L); if (N.host) for (let i = 0; !i || i < b.length; i += SLICE) recIn(token, N.name() || T.nick(St.s.animal), b.slice(i, i + SLICE)); else if (N.on) for (let i = 0; i < b.length; i += SLICE) post(N.link, { t: 'pb', b: b.slice(i, i + SLICE) }); };
  /* which record counts for what is set in the room; everybody's best there, the fastest first: [{ t, kind, name }] */
  N.key = () => { const r = N.room; return !r ? '' : St.rk(r.view === 'flat' ? St.fk(r.place) : r.track, r.speed, r.rule, r.sw); };
  N.best = k => { const o = N.recs[k] || {}; return Object.keys(o).map(u => ({ u: +u, t: o[u][0], kind: o[u][1], name: N.pals[u] || '' })).sort((a, b) => a.t - b.t || a.u - b.u); };
  /* ================= host ================= */
  const pub = () => { const r = N.room; return { code: r.code, track: r.track, view: r.view, place: r.place, level: r.level, speed: r.speed, rule: r.rule, sw: r.sw, fill: r.fill, n: r.n, st: r.st, p: r.p.map(p => p && { u: p.u, name: p.name, kind: p.kind, coat: p.coat, wear: p.wear, trail: p.trail, look: p.look, on: p.on, pts: p.pts }) }; };
  N.sync = () => { if (N.host) tell({ t: 'room', room: pub() }); fresh(); };
  N.set = o => { Object.assign(N.room, o); if (o.view !== undefined) { Object.assign(N.room, how(N.room)); wr('mh_view', N.room.view); } N.sync(); };
  /* somebody changed clothes or animal */
  N.redress = () => { const m = N.mine(); if (N.host) { Object.assign(N.room.p[0], m); N.told([]); N.sync(); } else { if (N.room && N.room.p[N.seat]) Object.assign(N.room.p[N.seat], m); post(N.link, Object.assign({ t: 'set' }, m)); fresh(); } };
  N.open = async () => {
    await need(); reset(); recs0(); const gen = N.gen; N.on = N.host = 1; N.dead = 0; N.seat = 0; N.room = { code: rid(4), p: [Object.assign(N.mine(), { u: uidOf(token), on: 1, pts: 0, tk: token })].concat(Array(MAX - 1).fill(null)), track: TT.nextTrack(), view: rd('mh_view', '') === 'flat' ? 'flat' : '', place: '', level: Math.round(St.lvl()), speed: St.s.speed, rule: '', sw: {}, fill: 1, n: 0, st: 'room' }; N.told(); hold(); say('conn'); let tries = 0;
    await new Promise((ok, no) => {
      const open = () => {
        if (gen !== N.gen) return; const p = N.peer = new Peer(PRE + N.room.code, opts()); p.on('open', () => { say(''); ok(); fresh(); });
        p.on('connection', c => { if (c.metadata && c.metadata.fast) { const tk = String(c.metadata.tk), mine = () => { let l = N.links.find(q => q.fast === c); if (!l) { l = N.links.find(q => q.tk === tk && q.seat >= 0); if (l) l.fast = c; } return l; }; c.on('open', mine); c.on('data', m => { const l = mine(); if (l) hostHear(l, m); }); c.on('error', () => {}); return; } const l = { c, fast: null, seat: -1, tk: '', last: now() }; N.links.push(l); c.on('data', m => hostHear(l, m)); c.on('close', () => gone(l)); c.on('error', () => {}); });
        p.on('disconnected', () => setTimeout(() => { if (gen === N.gen && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 1500));
        p.on('error', e => { if (gen !== N.gen) return; if (e.type === 'unavailable-id' && ++tries < 6) { try { p.destroy(); } catch (x) {} N.room.code = rid(4); fresh(); open(); } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { say('noServer', 1); setTimeout(() => { if (gen !== N.gen) return; if (p.destroyed) open(); else if (p.disconnected) try { p.reconnect(); } catch (x) {} }, 3000); } });
      }; open(); setTimeout(ok, 6000);
    });
    N.beat = setInterval(() => { for (const l of N.links.slice()) if (l.seat >= 0 && now() - l.last > 11000) { try { l.c.close(); } catch (e) {} gone(l); } }, 2000);
  };
  const gone = l => { const i = N.links.indexOf(l); if (i < 0 || !N.host) return; N.links.splice(i, 1); const k = l.seat, p = k >= 0 && N.room.p[k]; if (!p || p.link !== l) return; p.on = 0; p.link = null; N.sync(); const f = N.race; if (f && f.sc) UI.note(T('left1', p.name)); setTimeout(() => { if (N.room && N.room.p[k] === p && !p.on) { if (f && f === N.race) f.adopt(k); if (!(N.race && N.race.running())) { N.room.p[k] = null; N.sync(); } else p.away = 1; } }, 5000); };
  function hostHear(l, m) {
    if (!m || typeof m !== 'object' || !N.host) return; l.last = now(); const r = N.room, p = l.seat >= 0 ? r.p[l.seat] : null;
    if (m.t === 'hello') {
      l.tk = String(m.tk || '').slice(0, 40); if (m.v !== PRE) { post(l.c, { t: 'old' }); return; } let k = r.p.findIndex(q => q && q.tk === l.tk && l.tk); if (k === 0) k = -1; const back = k > 0; if (!back) k = r.p.findIndex((q, i) => i && !q); if (k < 1) { post(l.c, { t: 'full' }); return; }
      const was = back ? r.p[k] : null; if (was && was.link && was.link !== l) { try { was.link.seat = -1; was.link.c.close(); } catch (e) {} } l.seat = k; r.p[k] = Object.assign(clean(m), { u: uidOf(l.tk), on: 1, pts: was ? was.pts : 0, tk: l.tk, link: l }); post(l.c, { t: 'welcome', seat: k, h: now(), room: pub() }); recIn(l.tk, r.p[k].name, []); recAll(l.c); N.sync(); if (!was) { TT.snd('unlock'); if (G.scene && !G.scene.isRoom) UI.note(T('came', r.p[k].name)); } return;
    }
    if (!p) return; if (m.t === 'ping') { post(l.c, { t: 'pong', c: m.c, h: now() }); p.rtt = +m.rtt || 0; }
    else if (m.t === 'set') { Object.assign(p, clean(m)); recIn(l.tk, p.name, []); N.sync(); } else if (m.t === 'pb') recIn(l.tk, p.name, m.b);
    else if (m.t === 'bye') { l.last = 0; const k = l.seat; l.seat = -1; p.link = null; p.on = 0; const f = N.race; if (f) f.adopt(k); if (!(f && f.running())) r.p[k] = null; else p.away = 1; UI.note(T('left1', p.name)); N.sync(); }
    else if (N.race && m.n === N.race.n) { if (m.t === 'ready') N.race.isReady(l.seat); else if (m.t === 's') N.race.take(m, l.seat); else if (m.t === 'e') { if (N.race.hear(m, l.seat)) tell(m, l.c); } }
  }
  /* everybody off to the start */
  N.start = () => {
    const r = N.room; if (!N.host || (N.race && N.race.running())) return; r.p.forEach((p, i) => { if (p && i && (p.away || !p.on)) r.p[i] = null; }); const rnd = TT.rng(Math.floor(Math.random() * 1e9)), L = []; r.p.forEach((p, i) => { if (p) L.push({ seat: i, name: p.name, kind: p.kind, coat: p.coat, wear: p.wear, trail: p.trail, skl: p.skl, look: p.look }); }); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    if (r.fill) { const rest = TT.KINDLIST.filter(k => !L.some(q => q.kind === k)); while (L.length < MAX && rest.length) { const k = rest.splice(Math.floor(rnd() * rest.length), 1)[0]; L.push({ seat: -1, bot: 1, kind: k, coat: 'abc'[Math.floor(rnd() * 3)], wear: TT.botWear ? TT.botWear(Math.floor(rnd() * 1e5), k) || {} : {}, look: TT.FLATLOOKS[Math.floor(rnd() * 4)] }); } } L.forEach((q, i) => { q.g = i; });
    r.n++; r.st = 'race'; const go = { t: 'go', n: r.n, id: r.track, view: r.view, place: r.place, level: r.level, speed: r.speed, rule: r.rule, sw: r.sw, seed: Math.floor(rnd() * 1e6), list: L }; tell(go); N.sync(); begin(go);
  };
  /* the race is over for everybody: points, next track or place. On the flat lane the order goes along, so that all lists are those for which the points were given */
  N.over = f => { const r = N.room, L = f.ranking(), tw = f.sc && f.sc.race && f.sc.race.rule === 'team' ? f.sc.race.teamWon() : -1; L.forEach((q, i) => { const p = q.seat >= 0 && r.p[q.seat]; if (p) p.pts += (POINTS[i] || 0) + (tw >= 0 && q.r.team === tw ? 3 : 0); }); r.p.forEach((p, i) => { if (p && i && (p.away || !p.on)) r.p[i] = null; }); r.st = 'room'; N.step(1); const o = f.close ? L.map(q => q.r.g) : undefined, e = o && L.map(q => q.r.fin || q.r.out || !(q.r.est > 0) ? 0 : Math.round(q.r.est * 100) / 100); if (o) f.close(o, e); tell({ t: 'end', n: f.n, o, e }); N.sync(); if (N.onend) N.onend(); };
  /* one track further or back; on the flat lane one place, with 'all of them' in between. After a race that goes through all places it stays like that */
  N.step = (d, hand) => { const r = N.room; if (r.view === 'flat') { const A = [''].concat(TT.FLATP), i = A.indexOf(r.place); if (hand) r.place = A[(i + d + A.length) % A.length]; else if (r.place) r.place = A[i % (A.length - 1) + 1]; return; } const A = TT.TRACKS.filter(t => TT.hasWorld(t.world)), i = A.findIndex(t => t.id === r.track); r.track = A[(i + d + A.length) % A.length].id; };
  /* ================= guest ================= */
  N.join = code => new Promise(async (ok, no) => {
    try { await need(); } catch (e) { return no(new Error('loadErr')); } reset(); const gen = N.gen; N.on = 1; N.dead = 0; let ever = 0, fails = 0, last = now(), lost = 0; const quit = k => { if (gen !== N.gen) return; const was = N.race; reset(); no(new Error(k)); if (ever) hostLost(was, k); };
    recs0(); const connect = () => {
      if (gen !== N.gen) return; say('conn'); let p = N.peer; if (!p || p.destroyed || p.disconnected) { if (p) try { p.destroy(); } catch (e) {} p = N.peer = new Peer(opts()); p.on('open', link); p.on('error', e => { if (gen !== N.gen || p !== N.peer) return; if (e.type === 'peer-unavailable') { if (!ever || ++lost > 6) quit(ever ? 'lost' : 'notFound'); else setTimeout(connect, 1500); } else if (++fails > 6) quit(ever ? 'lost' : 'noServer'); else { say('noServer', 1); try { p.destroy(); } catch (x) {} setTimeout(connect, 2000); } }); } else link();
    };
    const link = () => {
      if (gen !== N.gen) return; const c = N.link = N.peer.connect(PRE + code, { reliable: true, serialization: 'json' }), to = setTimeout(() => { if (c === N.link && !c.open && gen === N.gen) { if (++fails > 3) return quit(ever ? 'lost' : 'noWay'); connect(); } }, 9000);
      c.on('open', () => { clearTimeout(to); fails = 0; last = now(); post(c, Object.assign({ t: 'hello', v: PRE, tk: token }, N.mine())); try { if (N.fast) N.fast.close(); } catch (e) {} const f = N.fast = N.peer.connect(PRE + code, { reliable: false, serialization: 'json', metadata: { fast: 1, tk: token } }); f.on('data', m => { last = now(); hear(m); }); f.on('error', () => {}); });
      c.on('data', m => { last = now(); if (m && m.t === 'welcome') { ever = 1; lost = 0; say(''); hear(m); ok(); N.told(); for (let i = 0; i < 5; i++) setTimeout(ping, i * 140); return; } if (m && (m.t === 'full' || m.t === 'old' || m.t === 'bye')) { quit(m.t === 'bye' ? 'hostGone' : m.t); return; } hear(m); }); c.on('close', () => { if (c === N.link && gen === N.gen) { say('again1', 1); setTimeout(connect, 700); } }); c.on('error', () => {});
    };
    const S = N.samp = [], ping = () => post(N.link, { t: 'ping', c: now(), rtt: Math.round(N.rtt) }); N.beat = setInterval(() => { ping(); if (ever && now() - last > 9000) { last = now(); try { N.peer.destroy(); } catch (e) {} connect(); } }, 1500); connect();
    /* the host's clock is read off the answers that came back fastest */
    N.pong = m => { const rtt = now() - m.c; if (!(rtt >= 0 && rtt < 4000)) return; S.push([rtt, m.h + rtt / 2 - now()]); if (S.length > 10) S.shift(); const b = S.slice().sort((x, y) => x[0] - y[0])[0]; N.rtt = b[0]; N.off = b[1]; };
  });
  function hear(m) {
    if (!m || typeof m !== 'object' || N.host) return; const f = N.race;
    if (m.t === 'welcome' || m.t === 'room') { const r = m.room; if (!r || !Array.isArray(r.p) || !TT.track(r.track)) return; r.p = r.p.slice(0, MAX).map(p => p && Object.assign(clean(p), { u: Number.isInteger(p.u) ? p.u : -1, on: p.on ? 1 : 0, pts: +p.pts || 0 })); Object.assign(r, how(r)); r.code = String(r.code).slice(0, 8); const had = N.room; N.room = r; if (m.t === 'welcome') { N.seat = clamp(m.seat | 0, 1, MAX - 1); if (!had) N.off = m.h - now(); hold(); } fresh(); }
    else if (m.t === 'pong') N.pong(m); else if (m.t === 'rec') recHear(m); else if (m.t === 'go') { if (Array.isArray(m.list) && TT.track(m.id)) begin(m); } else if (m.t === 'end') { if (f && f.close && m.n === f.n) f.close(m.o, m.e); if (N.onend) N.onend(); }
    else if (f && m.n === f.n) { if (m.t === 't0') f.clock(+m.at); else if (m.t === 's') f.take(m, -1); else if (m.t === 'e') f.hear(m, -1); }
  }
  /* the host is gone: a race that is on goes on with computer runners, otherwise back to the lobby */
  const hostLost = (f, k) => { UI.note(T(k), 4200); const sc = G.scene; if (f) f.pass(); if (f && f.sc && G.scene === f.sc) { f.adoptAll(); f.sc.net = null; if (f.sc.box) TT.toLobby(); } else if (sc && (sc.isRoom || !sc.race && !sc.flat)) TT.toLobby(); };
  /* ================= one race ================= */
  const begin = async go => { const list = go.list.slice(0, MAX).map((q, i) => Object.assign(clean(q), { g: i, seat: q.bot ? -1 : clamp(q.seat | 0, 0, MAX - 1), bot: q.bot ? 1 : 0, name: q.bot ? T.nick(clean(q).kind) : clean(q).name })), mine = list.find(q => q.seat === N.seat), H = how(go), flat = H.view === 'flat'; if (!mine) return; const f = N.race = new (flat ? FlatFar : Far)(go, mine, list.filter(q => q !== mine)); while (TT.starting) await TT.wait(60); if (N.race !== f) return; if (G.scene) G.scene.net = null; const o = { level: H.level, speed: H.speed, sw: H.sw, seed: go.seed | 0, list: f.list, mine, net: f }; if (flat) TT.playFlat(Object.assign(o, { way: H.rule, place: H.place, look: mine.look })); else TT.play(Object.assign(o, { mode: 'race', id: go.id, rule: H.rule })); };
  const SEND = new Set(['jump', 'land', 'ramp', 'trick', 'trickland', 'dash', 'start', 'hit', 'pop', 'wool', 'grown', 'splash', 'back', 'edge', 'snack', 'big', 'box', 'use', 'nap', 'knock', 'shoo', 'burst', 'smash', 'scrape', 'smashsoap', 'shotgone', 'mudhit', 'mud', 'water', 'ice', 'pad', 'flat', 'up', 'finish', 'scored', 'boom', 'shoved', 'caught', 'swapped', 'stung', 'beesoff', 'honeyed', 'skill', 'drop', 'steamed', 'scared', 'robbed', 'mirrored', 'pricked', 'safe', 'catland', 'pass', 'hop', 'rained', 'pelted', 'caughtdisc', 'tramp', 'cannon', 'hoop', 'belt', 'gust', 'floats', 'charged', 'drift', 'drifting', 'gate', 'overtake', 'chomp', 'gold', 'bag', 'sneeze', 'dizzy', 'tiny', 'clocked', 'boing', 'boardoff', 'moleup', 'kicked', 'soaked', 'hitched', 'hopoff', 'sling', 'highfive', 'zipon', 'zipoff', 'rafton', 'rapid', 'deckup', 'deckoff', 'out', 'crown', 'crownoff', 'potato', 'potatopop']), HOST = new Set(['out', 'crown', 'crownoff', 'potato', 'potatopop']), WHO = { by: 1, on: 1, to: 1, to2: 1, to3: 1, b: 1 };
  class Far {
    constructor(go, mine, list) { this.n = go.n; this.go = go; this.mine = mine; this.list = list; this.t0 = 0; this.raw = {}; this.by = {}; this.tk = 0; this.rdy = new Set(); this.at = now(); this.tags = []; this.gate1 = new Promise(ok => { this.pass = ok; }); }
    running() { return !this.ended && (this.sc ? G.scene === this.sc || !!TT.starting : now() - this.at < 45000); }
    get lead() { return LEAD; }                         // seconds from the sign that starts all clocks to the start
    time() { return (N.time() - this.t0) / 1000 - this.lead; }
    clock(at) { this.t0 = at; this.pass(); }
    isReady(seat) { this.rdy.add(seat); }
    /* who is who: the scene has its own player first, the list of the race has everybody in starting order */
    setup(sc) { this.sc = sc; sc.race.auth = !!N.host; const R = sc.race.R, P = R.map(r => [r.s, r.x]), L = [this.mine].concat(this.list); R.forEach((r, i) => { const q = L[i]; r.g = q.g; r.seat = q.seat; [r.s, r.x] = P[q.g]; r.ps = r.s; r.px = r.x; this.by[q.g] = r; const mine = q.bot ? N.host : q.seat === N.seat; r.pup = mine ? 0 : 1; r.trail = q.trail; if (!mine || !q.bot) r.bot = null; if (i && !q.bot) { const e = TT.h('div.ntag', q.name); e.r = r; this.tags.push(e); } }); sc.race.teams(); }
    /* the curtain stays shut until all phones are ready; then all of them start the same clock */
    async gate(sc) { for (const e of this.tags) (sc.nam || sc.hud.el).append(e); const p = UI.$('#iris p'); if (p) p.textContent = T('waitAll'); const f = UI.$('#iris'); if (N.host) { this.rdy.add(0); while (N.race === this && now() - this.at < 24000) { if (this.go.list.every(q => q.bot || this.rdy.has(q.seat) || !(N.room.p[q.seat] || {}).on)) break; if (f) f.classList.add('busy'); await TT.wait(60); } const at = now() + 420; tell({ t: 't0', n: this.n, at }); this.clock(at); } else { tell({ t: 'ready', n: this.n }); await Promise.race([this.gate1, TT.wait(40000)]); if (N.race !== this) { this.adoptAll(); sc.net = null; this.set(sc, -this.lead); return; } if (!this.t0) this.t0 = N.time(); } this.set(sc, Math.min(-this.lead, this.time())); }
    set(sc, t) { sc.race.t = t; }
    before(sc, dt) {
      const race = sc.race; this.tk += dt; if (this.tk >= .062) { this.tk = 0; this.news(race.R.filter(r => !r.pup).map(r => TT.packRun(r, race.t)), g => this.by[g]); }
      if (N.host && !this.ended) { this.ck = (this.ck || 0) + dt; if (this.ck > .4) { this.ck = 0; const H = race.R.filter(r => r.seat >= 0); if (H.length) { const M = H.slice().sort((a, b) => b.s - a.s); race.lead = M[(M.length - 1) >> 1]; } const F = H.filter(r => r.finish); for (const r of F) if (!r.doneT) r.doneT = race.t; const first = Math.min(...F.map(r => r.doneT)), all = F.length === H.length, last = Math.max(...F.map(r => r.doneT)), ends = race.rule === 'out' ? race.R.filter(r => !r.finish).length === 0 : all; if (H.length && (ends ? race.t > last + 1.2 : F.length && race.t > (race.rule === 'out' ? last + 45 : first + 32))) { this.ended = 1; N.over(this); } } } this.label(sc);
    }
    /* sends where everybody is: a guest its own runner, the host all of them to all. who(number) = the runner */
    news(L, who) { if (N.host) { for (const l of N.links) if (l.seat >= 0) { const r = L.slice(); for (const g in this.raw) if (who(+g).pup && who(+g).seat !== l.seat) r.push(this.raw[g]); post(l.fast && l.fast.open ? l.fast : l.c, { t: 's', n: this.n, r }); } } else post(N.fast && N.fast.open ? N.fast : N.link, { t: 's', n: this.n, r: L }); }
    /* names over the heads of friends */
    label(sc) { const V = G.V; for (const e of this.tags) { const A = V.actors[e.r.id], p = A && A.vis ? V.where(A.wx, A.wy + 1.32 * (A.big || 1), A.wz) : null, on = p && p.on && p.d < 40 && sc.ph !== 'over'; if (on) { const k = clamp(1.25 - p.d / 45, .55, 1); e.style.transform = `translate(-50%,-100%) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${k.toFixed(2)})`; } if (e.on !== on) { e.on = on; e.classList.toggle('on', !!on); } } }
    /* where the others are */
    take(m, seat) { const sc = this.sc; if (!sc || !Array.isArray(m.r)) return; for (const a of m.r.slice(0, MAX)) { const r = Array.isArray(a) && this.by[a[0]]; if (!r || r === sc.me) continue; if (N.host) { if (r.seat !== seat) continue; if (!r.pup) { r.pup = 1; r.bot = null; r.net = null; } } if (r.pup && TT.readRun(sc.race, r, a) && N.host) this.raw[a[0]] = a; } }
    event(sc, e) { if (e.t === 'finish' && sc.box && sc.box.update) sc.box.update(sc.relist()); if (e.net || !SEND.has(e.t)) return; const R = sc.race.R, r = e.r >= 0 ? R[e.r] : null; if (e.t === 'scored') { if (!R[e.on] || R[e.on].pup) return; } else if (e.t === 'shotgone') { if (!e.hit) return; } else if (HOST.has(e.t)) { if (!N.host) return; } else if (!r || r.pup) return; const o = {}; for (const k in e) if (k !== 't' && k !== 'r' && k !== 'net') o[k] = WHO[k] ? (R[e[k]] ? R[e[k]].g : -1) : typeof e[k] === 'number' ? Math.round(e[k] * 1000) / 1000 : e[k]; tell({ t: 'e', n: this.n, k: e.t, g: r ? r.g : -1, at: Math.round(sc.race.t * 1000) / 1000, o }); }
    hear(m, seat) {
      const sc = this.sc; if (!sc || !SEND.has(m.k) || !m.o || typeof m.o !== 'object') return false; const r = this.by[m.g] || null, o = {}; for (const k in m.o) { const v = m.o[k]; if (k === 't' || k === 'r' || k === 'net') continue; if (WHO[k]) { const q = this.by[v]; o[k] = q ? q.id : -1; } else if (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && v.length < 16) o[k] = v; }
      if (HOST.has(m.k)) { if (N.host) return false; if (m.k !== 'crownoff' && !r) return false; if (m.k === 'crownoff' && !(Number.isFinite(o.s) && Number.isFinite(o.x))) return false; sc.race.hear(m.k, r, o, clamp(sc.race.t - (+m.at || 0), 0, .45)); return true; }
      if (N.host && m.k !== 'scored' && m.k !== 'shotgone' && (!r || r.seat !== seat)) return false; if (r === sc.me && m.k !== 'scored') return false; if (m.k !== 'shotgone' && !r) return false; if (m.k === 'use' && !TT.ITEMS.includes(o.k)) return false; if (m.k === 'skill' && !own(TT.SKILLS, o.k)) return false; if (m.k === 'drop' && !(['pad', 'puddle', 'icepatch', 'pea', 'flung'].includes(o.k) && Number.isFinite(o.s) && Number.isFinite(o.x) && Number.isFinite(o.v))) return false; if (o.o !== undefined && !sc.race.T.things[o.o]) return false; if (m.k === 'scored' && !sc.race.R[o.on]) return false;
      sc.race.hear(m.k, r, o, clamp(sc.race.t - (+m.at || 0), 0, .45)); if (m.k === 'finish' && sc.box && sc.box.update) sc.box.update(sc.relist()); return true;
    }
    ranking() { return this.sc.relist().map(r => ({ seat: r.seat, r })); }
    adopt(seat) { const sc = this.sc; if (!sc) return; for (const r of sc.race.R) if (r.seat === seat && r.pup) { r.pup = 0; r.net = null; r.bot = new TT.Bot(sc.level, 77 + r.g); r.gone = 1; } }
    adoptAll() { const sc = this.sc; for (const r of sc.race.R) if (r.pup) { r.pup = 0; r.net = null; r.bot = new TT.Bot(sc.level, 77 + r.g); } for (const e of this.tags) e.remove(); this.tags = []; }
    left() { N.leave(); }
  }
  /* the same on the flat lane. Its rules (g) know what has to be told and what may be believed; here are only the lines, the names over the heads and the end */
  class FlatFar extends Far {
    get lead() { return LEAD2; }
    set(sc, t) { sc.t = sc.clk = t; }
    setup(sc) { this.sc = sc; const g = this.g = sc.g; for (const r of g.foes) if (!r.bot) { const e = TT.h('div.ntag', r.name); e.r = r; this.tags.push(e); } for (const m of this.early || []) g.hear(m); this.early = null; }
    before(sc, dt) {
      const g = this.g; for (const m of g.mail) tell(Object.assign({ t: 'e', n: this.n }, m)); g.mail.length = 0; if ((this.tk += dt) >= .062 && g.t > 0) { this.tk = 0; this.news(g.packs(), k => g.who(k)); }
      if (!N.host || this.ended || (this.ck = (this.ck || 0) + dt) < .2) return; this.ck = 0;
      /* over when all players are through, and the computer runners too if they come soon; those who are far behind get half a minute */
      const H = g.foes.filter(r => !r.bot), F = H.filter(r => r.fin || r.out), t = g.t, me = g.won || g.mout, first = Math.min(me && g.fin || 1e9, ...F.map(r => r.fin || 1e9)); if (me && F.length === H.length) { if (this.d0 === undefined) this.d0 = t; if (t > this.d0 + (g.foes.every(r => r.fin || r.out) ? 1.2 : 5)) this.finish(); } else if (g.rule === 'race' ? t > first + 32 : t > (g.rule === 'snack' ? TT.FLAT.TIME + 4 : 150)) this.finish();
    }
    finish() { this.ended = 1; N.over(this); }
    take(m, seat) { const g = this.g; if (!g || !Array.isArray(m.r)) return; const t = this.time(); for (const a of m.r.slice(0, MAX)) if (g.read(a, t, N.host ? seat : undefined) && N.host) this.raw[a[0]] = a; }
    /* what comes while this phone is still loading is heard afterwards */
    hear(m, seat) { if (this.g) return this.g.hear(m, N.host ? seat : undefined); if (!N.host && (this.early || (this.early = [])).length < 300) this.early.push(m); return false; }
    event() {}
    label(sc) { sc.names(this.tags); }
    ranking() { return this.g.list().map(r => ({ seat: r.me ? N.seat : r.seat, r })); }
    close(o, e) { const sc = this.sc; if (!this.g) return; this.g.close(o, e); if (sc.box && sc.box.update) sc.box.update(sc.relist()); }
    adopt(seat) { if (this.g) for (const r of this.g.foes) if (r.seat === seat) this.g.adopt(r); }
    adoptAll() { if (this.g) this.g.adoptAll(); for (const e of this.tags) e.remove(); this.tags = []; }
  }
  N.points = POINTS;
})();
