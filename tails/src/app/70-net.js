/* Running with friends. One phone keeps the room (the host), up to five others come in with a code or a link.
   Every phone works out its own animal and tells the others; the host also runs the computer runners and passes everything on.
   Whoever is hit decides about it: nothing is ever taken away from a player because of somebody else's slow line.
   Everybody may change how the race is run, unless the host keeps that to itself. When the host goes, the next in line keeps the room, so that it lives as long as somebody is in it. Whoever has left finds the way back to the same seat, and opens the room again when nobody is there any more.
   One picks the picture for everybody: the 3D tracks or the flat lane. The lines are the same for both; the rules for others on the flat lane are in core/53-flatfar.js.
   What is said is shown by 71-talk.js, what the animals do with each other in the room by 73-play.js. */
(function () {
  'use strict';
  const { clamp } = TT, T = TT.T, St = TT.Store, UI = TT.UI, G = TT.G, MAX = 6, PRE = 'yejutl-v12-', LEAD = 5.6, LEAD2 = 4.2, SOON = 3000, POINTS = [10, 7, 5, 3, 2, 1], now = () => performance.now(), Q = new URLSearchParams(location.search);
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const rid = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let o = ''; for (let i = 0; i < n; i++) o += a[Math.floor(Math.random() * a.length)]; return o; };
  let token = rd('mh_token', null); if (!token) { token = rid(16); wr('mh_token', token); } if (Q.get('tk')) token = Q.get('tk');
  const PAGE = rid(6);                                  // this page: tells a second page of the same phone from a line that came back
  /* under which mark somebody is known in a room. Made from the own secret and the code, so that everybody may see it, and a new host finds everybody's seat and points again */
  const mark = (tk, code) => { let a = 2166136261, b = 5381; const s = code + '/' + tk; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const ICE = [{ urls: 'stun:stun.miwifi.com:3478' }, { urls: 'stun:stun.qq.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }];
  const opts = key => { const o = { config: { iceServers: ICE, iceCandidatePoolSize: 4 }, debug: 0 }, ph = Q.get('ph'); if (key) o.token = key; if (ph) { const [a, b] = ph.split(':'); Object.assign(o, { host: a, port: +b || 9000, path: '/', secure: false, config: { iceServers: [] } }); } return o; };
  const LAG = +Q.get('lag') || 0;                       // tests: everything goes out this many ms late
  const N = TT.Net = { on: 0, host: 0, dead: 1, room: null, seat: -1, peer: null, link: null, fast: null, links: [], off: 0, rtt: 0, race: null, max: MAX, log: [], gen: 0 };
  N.name = v => { if (v !== undefined) wr('mh_name', String(v).trim().slice(0, 10)); return String(rd('mh_name', '') || '').slice(0, 10); };
  N.time = () => now() + N.off;                         // the host's clock
  N.going = () => !!(N.race && !N.race.sc && N.room && N.room.st === 'race');   // off to a race that is still being loaded
  N.ready = () => !!(N.on && N.room && (N.host || N.link && N.link.open));   // false while the way back to the host is being looked for
  const post = (c, m) => { if (!c || !c.open) return; if (LAG) setTimeout(() => { try { c.send(m); } catch (e) {} }, LAG); else try { c.send(m); } catch (e) {} };
  /* to everybody else: a guest tells the host, the host tells the guests */
  const tell = (m, not) => { if (N.host) { for (const l of N.links) if (l.c !== not && l.seat >= 0) post(l.c, m); } else post(N.link, m); };
  /* ---- what comes from another phone is only believed after a look at it */
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), plain = v => String(v || '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ''), sName = v => plain(v).trim().slice(0, 10);
  /* the Galaxy coat counts only together with a permit that holds good for this animal; every phone looks at it by itself, so that nobody can just say so. Whoever knows that it has been taken back tells the others. au: on this phone sits the author, who can be asked for one */
  const pass = (m, kind) => { if (!TT.isGx(m.coat)) return null; const o = TT.Permit.good(m.star, kind); if (!o) { const q = TT.Permit.read(m.star), e = q && TT.Permit.ended(q, kind); if (e) setTimeout(() => N.ended(e.text), 60); } return o; };
  const clean = m => { const kind = own(TT.ANIMALS, m.kind) ? m.kind : 'pig', ps = pass(m, kind), wear = {}; for (const p of ['hat', 'neck', 'face', 'back']) { const w = m.wear && m.wear[p]; if (typeof w === 'string' && own(TT.WEAR, w) && TT.WEAR[w][0] === p && TT.wearFor(kind, w)) wear[p] = w; } return { skl: typeof m.skl === 'string' && own(TT.SKILLS, m.skl) && m.skl !== TT.ANIMALS[kind].skill ? m.skl : '', trail: typeof m.trail === 'string' && own(TT.TRAILS, m.trail) ? m.trail : '', name: sName(m.name) || T.nick(kind), kind, coat: ps ? TT.gxCoat(TT.gxHue(m.coat)) : typeof m.coat === 'string' && m.coat.length === 1 && 'abc'.includes(m.coat) ? m.coat : 'a', star: ps ? ps.text : '', au: m.au ? 1 : 0, wear, look: TT.FLATLOOKS.includes(m.look) ? m.look : 'roll' }; };
  /* a map somebody would like: a track, or f:place on the flat lane (f:* = all of them) */
  const isMap = w => typeof w === 'string' && (w.startsWith('f:') ? w === 'f:*' || TT.FLATP.includes(w.slice(2)) : !!TT.track(w));
  /* what everybody decides alone for the time in this room: the colour in a team race (-1 = any), how many seconds later one starts, the map one would like next */
  const mine0 = { tm: -1, late: 0, wish: '' }, extra = m => ({ tm: m.tm === 0 || m.tm === 1 ? m.tm : -1, late: clamp(m.late | 0, 0, 5), wish: isMap(m.wish) ? m.wish : '' }), dress = m => Object.assign(clean(m), extra(m));
  /* where an animal stands, on whom it sits, what it is doing */
  const POSE = ['', 'sit', 'sleep', 'dance'], BUSY = ['', 'dress', 'talk', 'set'], WIDE = 2.1, DEEP = 4.4, spotOf = a => Array.isArray(a) && Number.isFinite(a[0]) && Number.isFinite(a[1]) ? [clamp(a[0], -WIDE, WIDE), clamp(a[1], -.6, DEEP)] : null;
  const seen = p => Object.assign(dress(p), { u: Number.isInteger(p.u) ? p.u : -1, id: String(p.id || '').slice(0, 20), on: p.on ? 1 : 0, pts: +p.pts || 0, at: spotOf(p.at), rd: Number.isInteger(p.rd) && p.rd >= 0 && p.rd < MAX ? p.rd : -1, ps: POSE.includes(p.ps) ? p.ps : '', bz: BUSY.includes(p.bz) ? p.bz : '', run: p.run ? 1 : 0 });
  /* how the race is run: picture (3D or the flat lane, and there the place, '' = all of them), level, speed, way to win, switches, how many computer runners at most, which map comes next. On the flat lane there are fewer ways, and nothing to mirror */
  const RULES = ['', 'team', 'out', 'crown', 'potato', 'snack'], RULEF = ['', 'out', 'snack'], NEXT = N.NEXT = ['', 'same', 'any', 'vote'];
  const how = m => { const flat = m.view === 'flat', sw = {}; for (const k of TT.SWITCHES) if (m.sw && typeof m.sw === 'object' && own(m.sw, k) && m.sw[k] && !(flat && k === 'mirror')) sw[k] = 1; return { view: flat ? 'flat' : '', place: TT.FLATP.includes(m.place) ? m.place : '', level: clamp(m.level | 0, 0, 5), speed: clamp(m.speed === undefined ? 1 : m.speed | 0, 0, 4), rule: (flat ? RULEF : RULES).includes(m.rule) ? m.rule : '', sw, fill: clamp(m.fill === undefined ? 5 : m.fill | 0, 0, 5), next: NEXT.includes(m.next) ? m.next : '', open: m.open === undefined || m.open ? 1 : 0 }; }, HOW = ['track', 'view', 'place', 'level', 'speed', 'rule', 'sw', 'fill', 'next', 'open'];
  N.rules = () => N.room && N.room.view === 'flat' ? RULEF : RULES;
  /* ---- who one is in the room: animal, skill and clothes come from the own collection, as everywhere else in the game. What is chosen here stays chosen outside, and what has not been unlocked there cannot be used here */
  N.own = Object.assign({}, mine0); N.maySk = (k, q) => !q || q === TT.ANIMALS[k].skill || own(TT.SHARED, q) && (St.starN() >= TT.SHARED[q] || !!TT.cheat);
  N.mine = () => { const k = St.s.animal; return Object.assign({ name: N.name() || T.nick(k), kind: k, coat: St.coat(k), star: TT.isGx(St.coat(k)) ? St.pass(k).text : '', au: TT.Permit.owner() ? 1 : 0, wear: Object.assign({}, St.wear(k)), trail: St.s.trail || '', skl: St.skill(k), look: St.s.flat.look }, N.own); };
  N.take = k => { if (!St.has(k)) return; St.s.animal = k; St.save(); N.redress(); };
  N.learn = q => { const k = St.s.animal; if (!N.maySk(k, q)) return; if (q && q !== TT.ANIMALS[k].skill) St.s.skl[k] = q; else delete St.s.skl[k]; St.save(); N.redress(); };
  N.be = o => { Object.assign(N.own, o); N.redress(); };
  /* what is run next: [name, where] */
  N.what = w => { const r = N.room, t = TT.track(w || r.track); return (w ? w.startsWith('f:') : r.view === 'flat') ? [(w ? w !== 'f:*' : r.place) ? TT.flatPlace(w ? w.slice(2) : r.place) : T('fAll'), T('flatS2')] : [T.of(t), T(t.world)]; };
  /* the library for the lines between phones comes only when somebody wants to run with friends */
  let lib = null; const need = () => window.Peer ? Promise.resolve() : lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = TT.Files.root + 'net.js?v=' + (TT.NETV || 0); s.onload = ok; s.onerror = () => { lib = null; no(new Error('net.js')); }; document.head.appendChild(s); }));
  const say = (k, bad) => { N.note = k; N.bad = !!bad; if (N.onsay) N.onsay(k, bad); }, fresh = () => { mem(); if (G.scene && G.scene.isRoom) G.scene.refresh(); if (TT.Rec.fresh) TT.Rec.fresh(); if (N.onroom) N.onroom(); }, hold = () => { try { if (window.KeepAlive) KeepAlive.hold(T('title') + ' · ' + N.room.code); } catch (e) {} };
  /* ends everything that is open. keep: the room stays as it is known, because the line is only made anew */
  const drop = (p, at) => { if (p) { const f = () => { try { p.destroy(); } catch (e) {} }; if (at) setTimeout(f, at); else f(); } };
  const reset = keep => { drop(N.peer, keep ? 0 : 350); clearInterval(N.beat); clearTimeout(N.soonT); Object.assign(N, { dead: 1, on: 0, host: 0, peer: null, link: null, fast: null, links: [], off: 0, rtt: 0, gen: N.gen + 1 }); if (keep) return; Object.assign(N, { room: null, seat: -1, race: null, log: [], own: Object.assign({}, mine0) }); try { if (window.KeepAlive) KeepAlive.release(); } catch (e) {} if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
  /* leaving. The host says who keeps the room from now on */
  N.leave = () => { if (!N.on) return; mem(); tell(N.host ? { t: 'bye', to: N.room.p.findIndex((p, i) => p && i !== N.seat && p.on && p.link && p.link.c.open) } : { t: 'bye' }); reset(); };
  N.link2 = () => location.origin + location.pathname + '#' + N.room.code;
  /* ================= the way back =================
     The room one was in last: its code, who was there, how the race was run, everybody's points. It is kept on this phone for some hours */
  const MEM = 'mh_tl_room', KEEP = 6 * 3600e3, mem = () => { const r = N.room; if (!N.on || !r || !r.key) return; const old = Object.assign({}, r.old), set = {}; r.p.forEach(p => { if (p && p.pts) old[p.id] = p.pts; }); for (const k of HOW) set[k] = r[k]; wr(MEM, { v: PRE, at: Date.now(), code: r.code, key: r.key, host: N.host, set, n: r.n, old, who: r.p.filter((p, i) => p && i !== N.seat).map(p => [p.name, p.kind, p.coat]) }); };
  N.last = () => { const m = rd(MEM, null); if (!m || m.v !== PRE || !/^[A-Z0-9]{4}$/.test(m.code) || typeof m.key !== 'string' || !(Date.now() - m.at < KEEP) || !m.set || !TT.track(m.set.track)) return null; m.who = (Array.isArray(m.who) ? m.who : []).slice(0, MAX - 1).filter(q => Array.isArray(q) && own(TT.ANIMALS, q[1])); return m; };
  N.forget = () => wr(MEM, null);
  /* back in: as a guest when somebody is there, otherwise the room is opened again with the same code */
  N.back = async () => { const m = N.last(); if (!m) throw new Error('notFound'); if (m.host && !m.who.length) return N.open(m); try { await N.join(m.code); } catch (e) { if (!e || e.message !== 'notFound') throw e; await N.open(m); } };
  /* with the code of the last room one also gets back when nobody is left in it */
  N.enter = code => { const m = N.last(); return m && m.code === code ? N.back() : N.join(code); };
  /* ================= records =================
     Everybody brings the best times of the own phone along; the host puts them together and tells everybody. The record of the room on a map is the best of all who have been in this room.
     N.pals = { u: name }: u is a number for everybody who has come in, N.uid = { mark: u }; N.recs = { key: { u: [seconds, animal] } }, for the keys see St.rk */
  const isKey = k => { if (typeof k !== 'string' || k.length > 90) return false; const [a, ...m] = k.split('+'), [id, sp, x] = a.split('@'); return x === undefined && (sp === undefined || /^[0-4]$/.test(sp)) && (id.startsWith('f:') ? id === 'f:*' || TT.FLATP.includes(id.slice(2)) : !!TT.track(id)) && m.every(q => q === 'team' || TT.SWITCHES.includes(q)); };
  const isRec = (k, t, kind) => isKey(k) && Number.isFinite(t) && t > 5 && t < 3600 && (kind === '' || own(TT.ANIMALS, kind)), SLICE = 90;
  const recs0 = () => { N.recs = {}; N.pals = {}; N.uid = {}; }; recs0();
  /* the best times of this phone, all or those that have just been run */
  const ownRecs = L => (L || Object.keys(St.s.best)).filter(k => isRec(k, St.s.best[k], '')).slice(-600).map(k => [k, St.s.best[k], (St.s.pb[k] || [''])[0]]);
  const uidOf = id => { id = '_' + id; if (N.uid[id] === undefined) N.uid[id] = 1 + Math.max(-1, ...Object.values(N.uid)); return N.uid[id]; };
  /* the host takes in what somebody has brought along, and tells the others what is new */
  const recIn = (id, name, L) => { const u = uidOf(id), out = [], named = N.pals[u] === name; if (u > 40) return; N.pals[u] = name; for (const e of Array.isArray(L) ? L.slice(0, SLICE) : []) { if (!Array.isArray(e) || !isRec(e[0], e[1], e[2])) continue; const o = N.recs[e[0]] || (N.recs[e[0]] = {}); if (o[u] && o[u][0] <= e[1]) continue; o[u] = [e[1], e[2]]; out.push([e[0], u, e[1], e[2]]); } if (out.length || !named) tell({ t: 'rec', p: { [u]: name }, i: { [u]: id }, r: out }); if (out.length) fresh(); };
  /* everything at once for somebody who has just come in */
  const recAll = c => { const L = [], ids = {}; for (const k in N.uid) ids[N.uid[k]] = k.slice(1); for (const k in N.recs) for (const u in N.recs[k]) L.push([k, +u, ...N.recs[k][u]]); for (let i = 0; !i || i < L.length; i += SLICE) post(c, { t: 'rec', p: i ? {} : N.pals, i: i ? {} : ids, r: L.slice(i, i + SLICE) }); };
  const recHear = m => { if (m.p && typeof m.p === 'object') for (const u in m.p) if (+u >= 0 && +u < 41) { N.pals[+u] = sName(m.p[u]); const id = m.i && typeof m.i === 'object' && m.i[u]; if (typeof id === 'string') N.uid['_' + id.slice(0, 20)] = +u; } let n = 0; for (const e of Array.isArray(m.r) ? m.r.slice(0, SLICE) : []) if (Array.isArray(e) && e[1] >= 0 && e[1] < 41 && isRec(e[0], e[2], e[3])) { (N.recs[e[0]] || (N.recs[e[0]] = {}))[e[1] | 0] = [e[2], e[3]]; n++; } if (n) fresh(); };
  N.told = L => { const b = ownRecs(L); if (N.host) for (let i = 0; !i || i < b.length; i += SLICE) recIn(N.room.p[N.seat].id, N.mine().name, b.slice(i, i + SLICE)); else if (N.on) for (let i = 0; i < b.length; i += SLICE) post(N.link, { t: 'pb', b: b.slice(i, i + SLICE) }); };
  /* which record counts for what is set in the room; everybody's best there, the fastest first: [{ t, kind, name }] */
  N.key = () => { const r = N.room; return !r ? '' : St.rk(r.view === 'flat' ? St.fk(r.place) : r.track, r.speed, r.rule, r.sw); };
  N.best = k => { const o = N.recs[k] || {}; return Object.keys(o).map(u => ({ u: +u, t: o[u][0], kind: o[u][1], name: N.pals[u] || '' })).sort((a, b) => a.t - b.t || a.u - b.u); };
  /* ================= talking =================
     One list for everybody: what is said (typed, or one of the short phrases by its number, so that everybody reads it in the own language) and what happens in the room. The host puts it in order */
  const LINES = 80, QUICK = N.QUICK = 14, WHAT = ['came', 'back', 'left', 'out', 'host', 'go', 'wait', 'stop', 'track', 'view', 'level', 'speed', 'rule', 'sw', 'fill', 'next', 'open', 'drawn', 'tower', 'dance', 'rps', 'ball', 'star'], said = v => [...plain(v).replace(/\s+/g, ' ').trim()].slice(0, 60).join('');
  let lineNo = 0; const show = o => { N.log.push(o); if (N.log.length > LINES) N.log.splice(0, N.log.length - LINES); if (N.onsaid) N.onsaid(o); };
  const line = o => { o.i = ++lineNo; tell({ t: 'say', l: o }); show(o); };
  /* what somebody has changed: when the same person goes on changing the same thing, there is still only one line */
  const news = (w, s, a) => { const L = N.log[N.log.length - 1], n = N.room.p[s] ? N.room.p[s].name : ''; if (L && L.w === w && L.s === s && L.i === lineNo && now() - news.at < 9000) { news.at = now(); L.a = a; L.n = n; tell({ t: 'say', l: L }); if (N.onsaid) N.onsaid(L); return; } news.at = now(); line({ w, s, n, a }); };
  const isLine = l => { if (!l || typeof l !== 'object') return null; const o = { i: l.i | 0, s: Number.isInteger(l.s) ? clamp(l.s, -1, MAX - 1) : -1, n: sName(l.n) }; if (l.w !== undefined) { if (!WHAT.includes(l.w)) return null; o.w = l.w; o.a = (Array.isArray(l.a) ? l.a : []).slice(0, 4).map(v => typeof v === 'number' && Number.isFinite(v) ? v : sName2(v)); } else { if (!own(TT.ANIMALS, l.k)) return null; o.k = l.k; { const q = N.room && N.room.p[o.s]; o.c = TT.isGx(l.c) ? q && TT.isGx(q.coat) ? TT.gxCoat(TT.gxHue(l.c)) : 'a' : typeof l.c === 'string' && l.c.length === 1 && 'abc'.includes(l.c) ? l.c : 'a'; } if (Number.isInteger(l.q) && l.q >= 0 && l.q < QUICK) o.q = l.q; else { o.x = said(l.x); if (!o.x) return null; } } return o; }, sName2 = v => plain(v).slice(0, 24);
  const hearLine = m => { const o = isLine(m); if (!o) return; lineNo = Math.max(lineNo, o.i); const L = N.log.length ? N.log[N.log.length - 1] : null; if (L && L.i === o.i) { Object.assign(L, o); if (N.onsaid) N.onsaid(L); } else show(o); };
  /* nobody can flood the others: a handful at once, then one a second */
  const few = (p, k, most, ms) => { const L = (p[k] || []).filter(t => now() - t < ms); if (L.length >= most) { p[k] = L; return false; } L.push(now()); p[k] = L; return true; };
  const sayIn = (s, m) => { const p = N.room.p[s]; if (!p || !few(p, 'says', 5, 5000)) return; const o = { s, n: p.name, k: p.kind, c: p.coat }; if (Number.isInteger(m.q) && m.q >= 0 && m.q < QUICK) o.q = m.q; else { o.x = said(m.x); if (!o.x) return; } line(o); };
  N.say = (x, q) => { if (!N.on || !N.room) return; const m = q === undefined ? { t: 'say', x: said(x) } : { t: 'say', q }; if (m.q === undefined && !m.x) return; if (N.host) sayIn(N.seat, m); else post(N.link, m); };
  /* ================= what the animals do =================
     Every wish goes to the host and comes back to all, so that everybody sees the same in the same order. What stays (where somebody stands, on whom somebody sits, who dances, who is busy) is kept with the people of the room */
  const ALONE = ['wave', 'roll', 'spin', 'hop', 'call'], PAIR = ['hug', 'five', 'feed', 'mud', 'bump', 'rps'], NEAR = ['hug', 'five', 'bump', 'rps'];
  N.do = (k, o) => { const m = Object.assign({ t: 'do', k }, o); if (!N.on || !N.room) return; if (N.host) doIn(N.seat, m); else post(N.link, m); };
  /* the whole pile below somebody, and who sits above */
  const below = N.below = s => { const L = [], p = N.room.p; let q = p[s]; while (q && q.rd >= 0 && p[q.rd] && !L.includes(q.rd) && L.length < MAX) { L.push(q.rd); q = p[q.rd]; } return L; }, above = N.above = s => { const p = N.room.p, L = []; for (let at = s, i; (i = p.findIndex((q, j) => q && q.rd === at && j !== s && !L.includes(j))) >= 0;) { L.push(i); at = i; } return L; };
  const apply = o => {
    const r = N.room, p = r && r.p[o.a], k = o.k; if (!p) return; if (k === 'walk') { p.at = [o.x, o.y]; p.rd = -1; p.ps = ''; } else if (k === 'pose') p.ps = POSE[o.x] || ''; else if (k === 'busy') p.bz = BUSY[o.x] || ''; else if (k === 'ride') { p.rd = o.b; p.ps = ''; } else if (k === 'off' || NEAR.includes(k)) p.rd = -1; else if (k === 'ball') r.ball = { a: o.a, b: o.b, n: o.n, x: o.x }; else if (k === 'drop') { r.ball = null; r.ballB = Math.max(r.ballB || 0, o.n); }
    if (G.scene && G.scene.isRoom && G.scene.did) G.scene.did(o);
  };
  const doIn = (s, m) => {
    const r = N.room, p = r.p[s], b = Number.isInteger(m.b) ? m.b : -1, q = b >= 0 && b !== s ? r.p[b] : null, k = m.k, o = { t: 'do', k, a: s, b: -1, r: Math.floor(Math.random() * 1e6) }; if (!p || !few(p, 'does', 14, 4000)) return;
    if (k === 'walk') { const at = spotOf([m.x, m.y]); if (!at) return; o.x = Math.round(at[0] * 100) / 100; o.y = Math.round(at[1] * 100) / 100; } else if (k === 'pose') o.x = Math.max(0, POSE.indexOf(m.x)); else if (k === 'busy') { o.x = Math.max(0, BUSY.indexOf(m.x)); if (p.bz === BUSY[o.x]) return; } else if (k === 'off') { if (p.rd < 0) return; }
    else if (k === 'ride') { if (!q || !q.on || below(b).includes(s) || p.rd >= 0 && below(s).includes(b)) return; const top = above(b).pop(); o.b = top === undefined ? b : top; }
    else if (PAIR.includes(k)) { if (!q || !q.on || NEAR.includes(k) && (below(b).includes(s) || below(s).includes(b))) return; o.b = b; } else if (k === 'ball' || k === 'hit' || k === 'miss') { ballIn(s, k, b, m.n); return; } else if (!ALONE.includes(k)) return;
    send(o); if (k === 'ride') { const L = below(s), n = 1 + above(L[L.length - 1]).length; if (n > 2) news('tower', s, [n]); } else if (k === 'rps') { const x = o.r % 3, y = Math.floor(o.r / 3) % 3; setTimeout(() => { if (N.host && N.room === r) line({ w: 'rps', s, n: p.name, a: [x, y, q.name] }); }, 3200); } else if (k === 'pose' && o.x === 3) { const D = r.p.filter(z => z && z.on); if (D.length > 2 && D.every(z => z.ps === 'dance')) news('dance', -1, [D.length]); }
  }, send = o => { tell(o); apply(o); };
  /* the ball: it flies from one to the next, faster and faster. Whoever it comes to taps when it arrives, and that phone alone decides whether it was in time */
  const ballIn = (s, k, b, n) => {
    const r = N.room, w = r.ball, free = i => r.p[i] && r.p[i].on && i !== s; if (k === 'ball') { if (w || !free(b)) return; fly(s, b, 0); return; } if (!w || w.b !== s || w.n !== n) return; if (k === 'miss') { fall(s); return; }
    if (!free(b)) { const A = r.p.map((q, i) => i).filter(free), B = A.filter(i => !r.p[i].bz), C = (B.length ? B : A), D = C.length > 1 ? C.filter(i => i !== w.a) : C; if (!D.length) { fall(s); return; } b = D[Math.floor(Math.random() * D.length)]; } fly(s, b, w.n + 1);
  }, fly = (a, b, n) => { const x = Math.round(Math.max(900, 1750 * Math.pow(.965, n))), r = N.room, gen = N.gen; send({ t: 'do', k: 'ball', a, b, n, x }); const w = r.ball; setTimeout(() => { if (gen === N.gen && N.room === r && r.ball === w) fall(b); }, x + 2600); }, fall = s => { const r = N.room, n = r.ball.n, was = r.ballB || 0; if (!r.p[s]) { r.ball = null; return; } send({ t: 'do', k: 'drop', a: s, b: -1, n }); if (n > 2) line({ w: 'ball', s, n: r.p[s].name, a: [n, was && n > was ? 1 : 0] }); };
  const doHear = m => {
    const r = N.room, k = m.k, a = m.a, b = Number.isInteger(m.b) && m.b >= 0 && m.b < MAX && m.b !== a && r && r.p[m.b] ? m.b : -1, n = Number.isInteger(m.n) && m.n >= 0 && m.n < 1e5 ? m.n : -1; if (!r || !Number.isInteger(a) || !r.p[a]) return;
    if (k === 'walk') { const at = spotOf([m.x, m.y]); if (at) apply({ k, a, b: -1, x: at[0], y: at[1] }); } else if (k === 'pose' || k === 'busy') apply({ k, a, b: -1, x: clamp(m.x | 0, 0, 9) }); else if (ALONE.includes(k) || k === 'off') apply({ k, a, b: -1, r: m.r | 0 }); else if ((PAIR.includes(k) || k === 'ride') && b >= 0) apply({ k, a, b, r: m.r | 0 }); else if (k === 'ball' && b >= 0 && n >= 0) apply({ k, a, b, n, x: clamp(m.x | 0, 500, 4000) }); else if (k === 'drop' && n >= 0) apply({ k, a, b: -1, n });
  };
  /* ================= host ================= */
  const pub = () => { const r = N.room, o = { code: r.code, key: r.key, host: r.host, n: r.n, st: r.st, by: r.by, at: r.at, old: r.old, ballB: r.ballB || 0, p: r.p.map(p => p && { u: p.u, id: p.id, name: p.name, kind: p.kind, coat: p.coat, star: p.star, au: p.au, wear: p.wear, trail: p.trail, skl: p.skl, look: p.look, on: p.on, pts: p.pts, tm: p.tm, late: p.late, wish: p.wish, at: p.at, rd: p.rd, ps: p.ps, bz: p.bz, run: p.run }), free: 0 /* tells a page from before 31 December 2026 that not everything is open */ }; for (const k of HOW) o[k] = r[k]; return o; };
  N.sync = () => { if (N.host) tell({ t: 'room', room: pub() }); fresh(); };
  /* how the race is run. Everybody may change it, unless the host has kept that to itself (open = 0, which only the host can change). s = who changes it, undefined = nobody in particular */
  N.can = () => N.host || !!(N.room && N.room.open);
  const change = (o, s) => {
    const r = N.room, was = {}, q = {}; if (!o || typeof o !== 'object') return; for (const k of HOW) { was[k] = r[k]; if (own(o, k) && (k !== 'open' || s === N.seat || s === undefined) && (k !== 'track' || TT.track(o.track))) q[k] = o[k]; } Object.assign(r, how(Object.assign({}, r, q)), { track: q.track || r.track }); if (q.view !== undefined && s === N.seat) wr('mh_view', r.view);
    if (s !== undefined) { const map = r.view === 'flat' ? 'f:' + (r.place || '*') : r.track, d = k => q[k] !== undefined && JSON.stringify(was[k]) !== JSON.stringify(r[k]); if (d('view')) news('view', s, [r.view === 'flat' ? 1 : 0]); else if (d('track') || d('place')) news('track', s, [map]); for (const k of ['rule', 'level', 'speed', 'fill', 'next', 'open']) if (d(k)) news(k, s, [r[k]]); if (d('sw')) { const on = TT.SWITCHES.filter(k => r.sw[k] && !was.sw[k]), off = TT.SWITCHES.filter(k => !r.sw[k] && was.sw[k]); news('sw', s, on.length ? [on[0], 1] : [off[0], 0]); } }
    N.sync();
  };
  N.set = o => { if (!N.room) return; if (N.host) change(o, N.seat); else if (N.can()) post(N.link, { t: 'want', o }); };
  /* somebody changed clothes, animal, name or anything else that everybody decides alone */
  N.redress = () => { if (!N.on || !N.room) return; const m = N.mine(), p = N.room.p[N.seat], was = p && p.coat; if (p) Object.assign(p, dress(m)); if (N.host) { if (p) lit(N.seat, was); N.told([]); N.sync(); } else { post(N.link, Object.assign({ t: 'set' }, m)); fresh(); } };
  /* somebody has put the Galaxy coat on: one line in the talk, for the first time in this room */
  const lit = (s, was) => { const p = N.room.p[s]; if (!TT.isGx(p.coat) || TT.isGx(was) || p.lit) return; p.lit = 1; line({ w: 'star', s, n: p.name }); };
  /* asking the author for the Galaxy coat in the room, and the answer: from one phone to one other, through the host. k = ask (id = of the own save, al = for all animals, not only for this one), yes (x = the permit) or no. What it means is in 48-star.js.
     out (x = the signed text) = a permit has been taken back: it goes to the host and from there to everybody, once in a room */
  N.author = () => N.room ? N.room.p.findIndex((p, i) => p && p.on && p.au && i !== N.seat) : -1;
  N.whisper = (to, o) => { if (!N.ready()) return false; const m = Object.assign({ t: 'star', to }, o); if (N.host) relay(N.seat, m); else post(N.link, m); return true; };
  N.ended = x => { if (!N.ready() || !N.room) return; const g = N.ends || (N.ends = {}), q = N.room.code + x; if (g[q]) return; g[q] = 1; const m = { t: 'star', k: 'out', x }; if (N.host) tell(m); else post(N.link, m); N.recheck(); };
  N.recheck = () => { if (!N.on || !N.room) return; for (const p of N.room.p) if (p && TT.isGx(p.coat)) Object.assign(p, clean(p)); if (N.host) N.sync(); else fresh(); };
  const relay = (s, m) => { if (m.k === 'out') { if (N.room.p[s] && few(N.room.p[s], 'outs', 8, 20000)) starHear({ a: s, k: 'out', x: m.x }); return; } const r = N.room, p = Number.isInteger(m.to) && m.to !== s && r.p[m.to]; if (!p || !p.on || !r.p[s] || !few(r.p[s], 'asks', 8, 20000)) return; const o = { t: 'star', a: s, k: m.k, id: String(m.id || '').slice(0, 8), al: m.al ? 1 : 0, x: String(m.x || '').slice(0, 700) }; if (m.to === N.seat) starHear(o); else if (p.link) post(p.link.c, o); };
  const starHear = m => { if (m.k === 'out') { const x = String(m.x || '').slice(0, 180); if (TT.starEnded(x)) N.ended(x); return; } const p = N.room && Number.isInteger(m.a) && N.room.p[m.a]; if (p && ['ask', 'yes', 'no'].includes(m.k)) TT.starHeard({ a: m.a, k: m.k, id: String(m.id || ''), al: m.al ? 1 : 0, x: String(m.x || ''), name: p.name, kind: p.kind }); };
  /* a room, new or (m = what this phone remembers) the one from before with the same code */
  N.open = async m => {
    await need(); reset(); recs0(); N.on = N.host = 1; N.dead = 0; N.seat = 0; const code = m ? m.code : rid(4), id = mark(token, code), me = () => Object.assign(dress(N.mine()), { u: uidOf(id), id, on: 1, pts: m && m.old && +m.old[id] || 0, at: null, rd: -1, ps: '', bz: '' });
    N.room = Object.assign({ code, key: m ? m.key : rid(20), host: 0, p: Array(MAX).fill(null), track: TT.nextTrack(), n: m ? m.n | 0 : 0, st: 'room', old: Object.assign({}, m && m.old) }, how(m ? m.set : { view: rd('mh_view', '') === 'flat' ? 'flat' : '', level: Math.round(St.lvl()), speed: St.s.speed })); if (m) N.room.track = m.set.track; N.room.p[0] = me(); N.told(); hold(); say('conn'); await serve(!m); fresh();
  };
  /* all guests were lost, and not because they said goodbye */
  const lost = () => !!N.lone && !N.links.some(l => l.seat >= 0);
  /* the phone of the host answers at the address of the room. try2: when the code is taken, another one is drawn */
  const serve = try2 => new Promise(ok => {
    const gen = N.gen; let tries = 0, up = 0;
    /* the way to the server was cut for a while. When all guests were lost with it, one of them may be keeping the room by now, so this phone asks before it takes the address again */
    const retake = p => { if (gen !== N.gen || p.destroyed || !p.disconnected) return; if (!lost()) try { p.reconnect(); } catch (e) {} else if (N.race && N.race.running()) setTimeout(() => retake(p), 2000); else N.join(N.room.code, 1).catch(() => {}); }; const done = () => { if (up || gen !== N.gen) return; up = 1; say(''); ok(); fresh(); };
    const open = () => {
      if (gen !== N.gen) return; const id = PRE + N.room.code, p = N.peer = new Peer(id, opts(N.room.key)); p.on('open', done);
      /* an address that still belonged to the phone of the host before is handed over by the server without a word */
      setTimeout(() => { if (gen === N.gen && p === N.peer && !p.destroyed && !p.disconnected) { if (!p._lastServerId) p._lastServerId = id; done(); } }, 3500);
      p.on('connection', c => { if (gen !== N.gen) { try { c.close(); } catch (e) {} return; } if (c.metadata && c.metadata.fast) { const w = mark(String(c.metadata.tk).slice(0, 40), N.room.code), mine = () => { let l = N.links.find(q => q.fast === c); if (!l) { l = N.links.find(q => q.id === w && q.seat >= 0); if (l) l.fast = c; } return l; }; c.on('open', mine); c.on('data', m => { const l = mine(); if (l) hostHear(l, m); }); c.on('error', () => {}); return; } const l = { c, fast: null, seat: -1, id: '', last: now() }; N.links.push(l); c.on('data', m => hostHear(l, m)); c.on('close', () => gone(l)); c.on('error', () => {}); });
      p.on('disconnected', () => setTimeout(() => { if (gen === N.gen && !N.doubt && p.disconnected && !p.destroyed) retake(p); }, 1500));
      p.on('error', e => { if (gen !== N.gen || p !== N.peer) return; if (e.type === 'unavailable-id') { try { p.destroy(); } catch (x) {} if (++tries > 6) { say('noServer', 1); return; } if (try2) { N.room.code = rid(4); const q = N.room.p[N.seat], id2 = mark(token, N.room.code); N.uid = { ['_' + id2]: q.u }; q.id = id2; fresh(); open(); } else setTimeout(open, 1500); } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { say('noServer', 1); setTimeout(() => { if (gen !== N.gen || N.doubt) return; if (p.destroyed) open(); else if (p.disconnected) retake(p); else if (!p.open) open(); }, 3000); } });
    }; open(); beat(); setTimeout(ok, 6000);
  });
  /* who has not been heard of for a while is gone. When this phone itself has slept, somebody else may be keeping the room by now: if nobody speaks up within a few seconds, it asks at the address like a guest */
  const beat = () => {
    clearInterval(N.beat); const gen = N.gen; let at = now(); N.doubt = 0; N.beat = setInterval(() => {
      const t = now(), gap = t - at; at = t; if (gen !== N.gen) return; if (gap > 5000) { for (const l of N.links) l.last = t; if (gap > 9000 && N.room.p.some((p, i) => p && i !== N.seat)) { N.doubt = 1; setTimeout(() => { if (gen !== N.gen) return; N.doubt = 0; if (N.links.some(l => l.seat >= 0 && l.last > t)) { const p = N.peer; if (p && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) {} return; } N.join(N.room.code, 1).catch(() => {}); }, 4000); } return; }
      for (const l of N.links.slice()) if (l.seat >= 0 && t - l.last > 11000) { try { l.c.close(); } catch (e) {} gone(l); } if (++N.ticks % 10 === 0) mem(); if (!lost() || N.race && N.race.running()) N.lonely = 0; else if (++N.lonely > 2) N.join(N.room.code, 1).catch(() => {});
    }, 2000);
  }; N.ticks = N.lonely = 0;
  /* somebody's line is gone: after a moment a computer runner goes on for them. The seat waits a little longer, the points for good */
  const gone = l => { const i = N.links.indexOf(l); if (i < 0 || !N.host) return; N.links.splice(i, 1); N.lone = 1; const k = l.seat, p = k >= 0 && N.room.p[k]; if (!p || p.link !== l) return; p.on = 0; p.link = null; p.bz = ''; N.sync(); if (N.race && N.race.sc) UI.note(T('left1', p.name)); lapse(k, p); };
  const lapse = (k, p) => { const off = () => N.host && N.room && N.room.p[k] === p && !p.on; setTimeout(() => { if (off() && N.race) N.race.adopt(k); }, 5000); setTimeout(() => { if (!off()) return; if (N.race && N.race.running()) p.away = 1; else empty(k, 'left'); }, 20000); };
  const empty = (k, w) => { const r = N.room, p = r.p[k]; if (!p) return; if (p.pts) r.old[p.id] = p.pts; r.p[k] = null; for (const q of r.p) if (q && q.rd === k) q.rd = -1; if (r.ball && r.ball.b === k) r.ball = null; if (w) { line({ w, s: -1, n: p.name }); if (G.scene && !G.scene.isRoom) UI.note(T('left1', p.name)); } };
  function hostHear(l, m) {
    if (!m || typeof m !== 'object' || !N.host) return; l.last = now(); const r = N.room, s = l.seat, p = s >= 0 ? r.p[s] : null;
    if (m.t === 'hello') {
      if (m.v !== PRE) { post(l.c, { t: 'old' }); return; } l.id = mark(String(m.tk || '').slice(0, 40), r.code); if (l.id === r.p[N.seat].id) l.id += '2'; l.pg = String(m.pg || '').slice(0, 8); if (r.shut && r.shut[l.id]) { post(l.c, { t: 'out' }); return; }
      let k = r.p.findIndex(q => q && q.id === l.id); const was = k >= 0 ? r.p[k] : null; if (k < 0) k = r.p.findIndex(q => !q); if (k < 0) { k = r.p.findIndex(q => q && !q.on); if (k >= 0) empty(k); } if (k < 0) { post(l.c, { t: 'full' }); return; }
      if (was && was.link && was.link !== l) { const o = was.link; o.seat = -1; if (o.pg !== l.pg) post(o.c, { t: 'twice' }); setTimeout(() => { try { o.c.close(); } catch (e) {} }, 300); }
      const back = was ? !was.on : r.old[l.id] !== undefined; l.seat = k; r.p[k] = Object.assign(dress(m), { u: uidOf(l.id), id: l.id, on: 1, pts: was ? was.pts : r.old[l.id] || 0, at: was ? was.at : null, rd: was ? was.rd : -1, ps: was ? was.ps : '', bz: '', link: l }); if (!r.p[k].pts) r.old[l.id] = 0;
      N.lone = 0; post(l.c, { t: 'welcome', seat: k, h: now(), room: pub(), log: N.log.slice(-24) }); recIn(l.id, r.p[k].name, []); recAll(l.c); if (!was || back) { line({ w: back ? 'back' : 'came', s: k, n: r.p[k].name }); TT.snd('unlock'); if (G.scene && !G.scene.isRoom) UI.note(T(back ? 'backN' : 'came', r.p[k].name)); } N.sync(); return;
    }
    if (!p || p.link !== l) return; if (m.t === 'ping') { post(l.c, { t: 'pong', c: m.c, h: now() }); p.rtt = +m.rtt || 0; }
    else if (m.t === 'set') { const was = p.coat; Object.assign(p, dress(m)); lit(s, was); recIn(l.id, p.name, []); N.sync(); } else if (m.t === 'star') relay(s, m); else if (m.t === 'pb') recIn(l.id, p.name, m.b); else if (m.t === 'want') { if (r.open) change(m.o, s); } else if (m.t === 'say') sayIn(s, m); else if (m.t === 'do') doIn(s, m); else if (m.t === 'start') { if (r.open) soon(s); } else if (m.t === 'wait') unsoon(s);
    else if (m.t === 'bye') { l.last = 0; N.lone = 0; l.seat = -1; p.link = null; p.on = 0; const f = N.race; if (f) f.quit(s); if (!(f && f.running())) empty(s, 'left'); else { p.away = 1; line({ w: 'left', s: -1, n: p.name }); UI.note(T('left1', p.name)); } N.sync(); }
    else if (N.race && m.n === N.race.n) { if (m.t === 'ready') N.race.isReady(s); else if (m.t === 's') N.race.take(m, s); else if (m.t === 'e') { if (N.race.hear(m, s)) tell(m, l.c); } else if (m.t === 'quit') { N.race.quit(s); p.run = 0; N.sync(); UI.note(T('quit1', p.name)); } }
  }
  /* the host shows somebody out */
  N.kick = s => { const r = N.room, p = N.host && r.p[s]; if (!p || s === N.seat) return; const l = p.link; if (l) { l.seat = -1; post(l.c, { t: 'out' }); setTimeout(() => { try { l.c.close(); } catch (e) {} }, 300); } (r.shut || (r.shut = {}))[p.id] = 1; if (N.race) N.race.quit(s); if (N.race && N.race.running()) { p.on = 0; p.link = null; p.away = 1; } else empty(s); line({ w: 'out', s: -1, n: p.name }); N.sync(); };
  /* somebody has pressed start: everybody sees the seconds run, and everybody can stop them */
  N.here = () => N.room ? N.room.p.filter(p => p && p.on).length : 0; N.go = () => { if (!N.on || !N.room) return; if (N.host) soon(N.seat); else if (N.can()) post(N.link, { t: 'start' }); }; N.wait = () => { if (N.host) unsoon(N.seat); else post(N.link, { t: 'wait' }); };
  const soon = s => { const r = N.room, gen = N.gen; if (r.st !== 'room' || N.race && N.race.running() || N.here() < 2) return; r.st = 'soon'; r.by = s; r.at = now() + SOON; clearTimeout(N.soonT); N.soonT = setTimeout(() => { if (gen === N.gen && r.st === 'soon') N.start(); }, SOON); N.sync(); }, unsoon = s => { const r = N.room; if (!N.host || r.st !== 'soon') return; clearTimeout(N.soonT); r.st = 'room'; line({ w: 'wait', s, n: r.p[s] ? r.p[s].name : '' }); N.sync(); };
  /* everybody off to the start */
  N.start = () => {
    const r = N.room; if (!N.host || (N.race && N.race.running())) return; clearTimeout(N.soonT); r.p.forEach((p, i) => { if (p && i !== N.seat && (p.away || !p.on)) empty(i); }); const rnd = TT.rng(Math.floor(Math.random() * 1e9)), L = [];
    /* one of the maps that were wished for is drawn */
    if (r.next === 'vote') { const W = r.p.map((p, i) => p && p.wish && (r.view === 'flat') === p.wish.startsWith('f:') ? [p.wish, i] : null).filter(Boolean); if (W.length) { const w = W[Math.floor(rnd() * W.length)]; if (r.view === 'flat') r.place = w[0] === 'f:*' ? '' : w[0].slice(2); else r.track = w[0]; line({ w: 'drawn', s: w[1], n: r.p[w[1]].name, a: [w[0]] }); for (const p of r.p) if (p && p.wish === w[0]) p.wish = ''; } }
    r.p.forEach((p, i) => { if (p) { L.push({ seat: i, name: p.name, kind: p.kind, coat: p.coat, star: p.star, wear: p.wear, trail: p.trail, skl: p.skl, look: p.look, tm: p.tm, late: p.late }); Object.assign(p, { at: null, rd: -1, ps: '', bz: '', run: 1 }); } }); r.ball = null; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    const team = r.rule === 'team', rest = TT.KINDLIST.filter(k => !L.some(q => q.kind === k)); let bots = Math.min(r.fill, MAX - L.length); if (team && bots && (L.length + bots) % 2) bots += L.length + bots < MAX ? 1 : -1; while (bots-- > 0 && rest.length) { const k = rest.splice(Math.floor(rnd() * rest.length), 1)[0]; L.push({ seat: -1, bot: 1, kind: k, coat: 'abc'[Math.floor(rnd() * 3)], wear: TT.botWear ? TT.botWear(Math.floor(rnd() * 1e5), k) || {} : {}, look: TT.FLATLOOKS[Math.floor(rnd() * 4)] }); }
    /* red and blue: whoever has chosen gets the colour, the others fill up the smaller side */
    if (team) { const n = [0, 0]; for (const q of L) if (q.tm >= 0) n[q.tm]++; for (const q of L) if (!(q.tm >= 0)) { q.tm = n[0] <= n[1] ? 0 : 1; n[q.tm]++; } } L.forEach((q, i) => { q.g = i; });
    r.n++; r.st = 'race'; const go = { t: 'go', n: r.n, id: r.track, view: r.view, place: r.place, level: r.level, speed: r.speed, rule: r.rule, sw: r.sw, seed: Math.floor(rnd() * 1e6), list: L }; tell(go); N.sync(); begin(go);
  };
  /* the race is over for everybody: points, next track or place. On the flat lane the order goes along, so that all lists are those for which the points were given. Whoever has left the race gets nothing for what the computer runner did */
  N.over = f => { const r = N.room, L = f.ranking(), tw = f.sc && f.sc.race && f.sc.race.rule === 'team' ? f.sc.race.teamWon() : -1; L.forEach((q, i) => { const p = q.seat >= 0 && !f.off.has(q.seat) && r.p[q.seat]; if (p) p.pts += (POINTS[i] || 0) + (tw >= 0 && q.r.team === tw ? 3 : 0); }); ended(); N.step(1); const o = f.close ? L.map(q => q.r.g) : undefined, e = o && L.map(q => q.r.fin || q.r.out || !(q.r.est > 0) ? 0 : Math.round(q.r.est * 100) / 100); if (o) f.close(o, e); tell({ t: 'end', n: f.n, o, e, z: [...f.off] }); N.sync(); };
  const ended = () => { const r = N.room; r.p.forEach((p, i) => { if (p && i !== N.seat && (p.away || !p.on)) empty(i); else if (p) p.run = 0; }); r.st = 'room'; };
  /* the host ends the race for all, and everybody is back in the room */
  N.stop = () => { const f = N.race, r = N.room; if (!N.host || !f || r.st !== 'race') { TT.toRoom(); return; } f.ended = 1; N.race = null; f.pass(); if (f.sc) { f.sc.net = null; f.sc.back = 1; } ended(); tell({ t: 'stop', n: f.n }); line({ w: 'stop', s: N.seat, n: r.p[N.seat].name }); N.sync(); TT.toRoom(); };
  /* a guest leaves only the race: a computer runner goes on, and one waits in the room for the others */
  N.quit = () => { const f = N.race; if (N.host || !f || N.room.st !== 'race') { TT.toRoom(); return; } post(N.link, { t: 'quit', n: f.n }); N.race = null; f.pass(); if (f.sc) { f.sc.net = null; f.sc.back = 1; } TT.toRoom(); };
  /* one track further or back; on the flat lane one place, with 'all of them' in between. After a race it depends on what is set: the next one (all places at once stay like that), the same, any other, or what is drawn at the start */
  N.step = (d, hand) => { const r = N.room, flat = r.view === 'flat', A = flat ? [''].concat(TT.FLATP) : TT.TRACKS.filter(t => TT.hasWorld(t.world)).map(t => t.id), i = A.indexOf(flat ? r.place : r.track); let to = A[(i + d + A.length) % A.length]; if (!hand) { if (r.next === 'same' || r.next === 'vote' || flat && !r.place && r.next !== 'any') return; if (r.next === 'any') to = A[(i + 1 + Math.floor(Math.random() * (A.length - 1))) % A.length]; else if (flat) to = A[i % (A.length - 1) + 1]; if (flat) r.place = to; else r.track = to; return; } N.set(flat ? { place: to } : { track: to }); };
  /* ================= guest =================
     Goes in at the address of the room, and comes back alone when the line breaks. When no host answers there any more, the next in line keeps the room. keep: this phone has been in, and only looks for the others again */
  N.join = (code, keep) => new Promise(async (ok, no) => {
    try { await need(); } catch (e) { return no(new Error('loadErr')); } if (keep) orphan(); reset(keep); if (!keep) recs0(); const gen = N.gen; N.on = 1; N.dead = 0; let ever = keep ? 1 : 0, fails = 0, miss = 0, last = now(), tick = last, to = 0, again = 0; const S = N.samp = [], mine = () => gen === N.gen;
    const quit = k => { if (!mine()) return; clearTimeout(to); clearTimeout(again); const f = N.race; if (k === 'out') N.forget(); reset(); no(new Error(k)); if (ever) thrown(f, k); }, later = ms => { clearTimeout(again); again = setTimeout(connect, ms); };
    const connect = () => {
      if (!mine()) return; say(ever ? 'again1' : 'conn', ever); let p = N.peer; if (p && !p.destroyed && !p.disconnected) { if (p.open !== false) link(); return; } drop(p); p = N.peer = new Peer(opts()); p.on('open', () => { if (mine() && p === N.peer) link(); });
      p.on('error', e => { if (!mine() || p !== N.peer) return; clearTimeout(to); if (e.type === 'peer-unavailable') nobody(1); else if (++fails > (ever ? 20 : 6)) quit(ever ? 'lost' : 'noServer'); else { say('noServer', 1); drop(p); later(2000); } });
    };
    /* whose turn it is to keep the room when there is no host: in the order of the seats, and the one who has kept it before first of all */
    const turn = () => { const r = N.room; return r.host === N.seat ? -1 : r.p.map((p, i) => i).filter(i => r.p[i] && r.p[i].on && i !== r.host).indexOf(N.seat); }, nobody = w => { if (!ever) return quit('notFound'); if ((miss += w) >= 1 + turn() * 1.5) takeOver(); else later(1400); };
    const link = () => {
      clearTimeout(to); const c = N.link = N.peer.connect(PRE + code, { reliable: true, serialization: 'json' }); if (!c) return later(1500);
      /* no line after some seconds: when the other phone has answered at all, somebody is there and only the way is bad */
      to = setTimeout(() => { if (c !== N.link || c.open || !mine()) return; const w = c.peerConnection; N.link = null; try { c.close(); } catch (e) {} if (ever && !(w && w.remoteDescription)) nobody(.5); else if (++fails > (ever ? 8 : 2)) quit(ever ? 'lost' : 'noWay'); else later(100); }, ever ? 6500 : 9000);
      c.on('open', () => { if (c !== N.link || !mine()) return; clearTimeout(to); last = now(); post(c, Object.assign({ t: 'hello', v: PRE, tk: token, pg: PAGE }, N.mine())); try { if (N.fast) N.fast.close(); } catch (e) {} const f = N.fast = N.peer.connect(PRE + code, { reliable: false, serialization: 'json', metadata: { fast: 1, tk: token } }); if (f) { f.on('data', m => { if (f === N.fast && mine()) { last = now(); hear(m); } }); f.on('error', () => {}); } });
      c.on('data', m => { if (c !== N.link || !mine() || !m || typeof m !== 'object') return; last = now(); if (m.t === 'welcome') { ever = 1; miss = fails = 0; say(''); hear(m); ok(); N.told(); for (let i = 0; i < 5; i++) setTimeout(ping, i * 140); } else if (m.t === 'bye') bye(m.to); else if (['full', 'old', 'twice', 'out'].includes(m.t)) quit(m.t); else hear(m); });
      c.on('close', () => { if (c !== N.link || !mine()) return; N.link = null; clearTimeout(to); say('again1', 1); later(700); }); c.on('error', () => {});
    };
    /* the host has left and said who keeps the room */
    const bye = who => { if (!ever || !N.room) return quit('hostGone'); const r = N.room; orphan(); const h = r.host !== N.seat && r.p[r.host]; if (h) { if (h.pts) r.old[h.id] = h.pts; r.p[r.host] = null; } r.st = 'room'; N.link = null; clearTimeout(to); say('again1', 1); fresh(); if (who === N.seat) { clearTimeout(again); again = setTimeout(takeOver, 500); } else later(1600); };
    const takeOver = () => {
      if (!mine()) return; clearTimeout(to); clearTimeout(again); clearInterval(N.beat); drop(N.peer); orphan(); const r = N.room; Object.assign(N, { gen: N.gen + 1, host: 1, peer: null, link: null, fast: null, links: [], off: 0, rtt: 0, lone: 0 }); r.host = N.seat; r.st = 'room'; r.ball = null; r.p.forEach((p, i) => { if (!p) return; p.link = null; p.on = i === N.seat ? 1 : 0; if (i !== N.seat) lapse(i, p); }); if (!r.p[N.seat]) r.p[N.seat] = Object.assign(dress(N.mine()), { u: uidOf(mark(token, r.code)), id: mark(token, r.code), on: 1, pts: 0, at: null, rd: -1, ps: '', bz: '' });
      lineNo = Math.max(lineNo, ...N.log.map(l => l.i)); line({ w: 'host', s: N.seat, n: r.p[N.seat].name }); hold(); serve().then(ok); fresh();
    };
    const ping = () => { if (mine()) post(N.link, { t: 'ping', c: now(), rtt: Math.round(N.rtt) }); }; N.beat = setInterval(() => { const t = now(); if (t - tick > 4500) last = Math.max(last, t - 5000); tick = t; ping(); if (ever && t - last > 8000) { last = t; clearTimeout(to); N.link = null; drop(N.peer); connect(); } }, 1500); connect();
    /* the host's clock is read off the answers that came back fastest */
    N.pong = m => { const rtt = now() - m.c; if (!(rtt >= 0 && rtt < 4000)) return; S.push([rtt, m.h + rtt / 2 - now()]); if (S.length > 10) S.shift(); const b = S.slice().sort((x, y) => x[0] - y[0])[0]; N.rtt = b[0]; N.off = b[1]; };
  });
  function hear(m) {
    if (!m || typeof m !== 'object' || N.host) return; const f = N.race;
    if (m.t === 'welcome' || m.t === 'room') {
      const r = m.room, had = N.room; if (!r || typeof r !== 'object' || !Array.isArray(r.p) || !TT.track(r.track)) return; const old = {}; if (r.old && typeof r.old === 'object') for (const k of Object.keys(r.old).slice(0, 60)) if (k.length <= 20) old[k] = +r.old[k] || 0;
      const R = N.room = Object.assign({ code: String(r.code).slice(0, 8), key: String(r.key || '').slice(0, 40), host: clamp(r.host | 0, 0, MAX - 1), n: r.n | 0, st: ['room', 'soon', 'race'].includes(r.st) ? r.st : 'room', by: Number.isInteger(r.by) ? r.by : -1, at: +r.at || 0, old, ballB: r.ballB | 0, ball: had && m.t === 'room' ? had.ball : null, p: Array.from({ length: MAX }, (_, i) => r.p[i] && typeof r.p[i] === 'object' ? seen(r.p[i]) : null) }, how(r), { track: r.track });
      if (m.t === 'welcome') { if (!had || had.host !== R.host || !N.samp.length) { N.samp.length = 0; N.off = m.h - now(); } N.seat = clamp(m.seat | 0, 0, MAX - 1); N.log = (Array.isArray(m.log) ? m.log.slice(-LINES) : []).map(isLine).filter(Boolean); lineNo = Math.max(0, ...N.log.map(l => l.i)); if (N.onsaid) N.onsaid(null); hold(); if (f && (R.st !== 'race' || R.n !== f.n)) orphan(); }
      fresh();
    } else if (m.t === 'pong') N.pong(m); else if (m.t === 'rec') recHear(m); else if (m.t === 'say') hearLine(m.l); else if (m.t === 'do') doHear(m); else if (m.t === 'star') starHear(m); else if (m.t === 'go') { if (Array.isArray(m.list) && TT.track(m.id)) begin(m); } else if (m.t === 'end') { if (f && m.n === f.n) { for (const s of Array.isArray(m.z) ? m.z.slice(0, MAX) : []) f.off.add(s); if (f.close) f.close(m.o, m.e); else if (f.sc && f.sc.box && f.sc.box.update) f.sc.box.update(f.sc.relist()); } }
    else if (m.t === 'stop') { if (f && f.n === m.n) { N.race = null; f.pass(); if (f.sc) { f.sc.net = null; f.sc.back = 1; } UI.note(T('stopped')); TT.toRoom(); } } else if (f && m.n === f.n) { if (m.t === 't0') f.clock(+m.at); else if (m.t === 's') f.take(m, -1); else if (m.t === 'e') f.hear(m, -1); }
  }
  /* the host is gone in the middle of a race: everybody runs it to the end alone, with computer runners in place of the others, and comes back to the room from the results */
  const orphan = () => { const f = N.race, sc = f && f.sc; N.race = null; if (!f) return; f.pass(); if (!sc) return; const was = f.ended || sc.box; f.adoptAll(); sc.net = null; sc.back = 1; if (G.scene === sc && !was) UI.note(T('alone1'), 4200); };
  /* no way back into the room: a race goes on with computer runners, from the room and from the results it goes to the lobby */
  const thrown = (f, k) => { UI.note(T(k), 4200); const sc = G.scene; if (f) f.pass(); if (f && f.sc && sc === f.sc) { f.adoptAll(); f.sc.net = null; if (f.sc.box) TT.toLobby(); } else if (sc && (sc.isRoom || sc.back && sc.box || !sc.race && !sc.flat)) TT.toLobby(); };
  /* ================= one race ================= */
  const mapOf = (r, id) => r.view === 'flat' ? 'f:' + (r.place || '*') : id, begin = async go => { const list = go.list.slice(0, MAX).map((q, i) => Object.assign(clean(q), extra(q), { g: i, seat: q.bot ? -1 : clamp(q.seat | 0, 0, MAX - 1), bot: q.bot ? 1 : 0, name: q.bot ? T.nick(clean(q).kind) : clean(q).name })), mine = list.find(q => q.seat === N.seat), H = how(go), flat = H.view === 'flat'; if (!mine) return; if (N.own.wish === mapOf(H, go.id)) N.own.wish = ''; const f = N.race = new (flat ? FlatFar : Far)(go, mine, list.filter(q => q !== mine)); while (TT.starting) await TT.wait(60); if (N.race !== f) return; if (G.scene) G.scene.net = null; if (TT.Talk) TT.Talk.shut(); const o = { level: H.level, speed: H.speed, sw: H.sw, seed: go.seed | 0, list: f.list, mine, net: f }; if (flat) TT.playFlat(Object.assign(o, { way: H.rule, place: H.place, look: mine.look })); else TT.play(Object.assign(o, { mode: 'race', id: go.id, rule: H.rule })); };
  const SEND = new Set(['jump', 'land', 'ramp', 'trick', 'trickland', 'dash', 'start', 'hit', 'pop', 'wool', 'grown', 'splash', 'back', 'edge', 'snack', 'big', 'box', 'use', 'nap', 'knock', 'shoo', 'burst', 'smash', 'scrape', 'smashsoap', 'shotgone', 'mudhit', 'mud', 'water', 'ice', 'pad', 'flat', 'up', 'finish', 'scored', 'boom', 'shoved', 'caught', 'swapped', 'stung', 'beesoff', 'honeyed', 'skill', 'drop', 'steamed', 'scared', 'robbed', 'mirrored', 'pricked', 'safe', 'catland', 'pass', 'hop', 'rained', 'pelted', 'caughtdisc', 'tramp', 'cannon', 'hoop', 'belt', 'gust', 'floats', 'charged', 'drift', 'drifting', 'gate', 'overtake', 'chomp', 'gold', 'bag', 'sneeze', 'dizzy', 'tiny', 'clocked', 'boing', 'boardoff', 'moleup', 'kicked', 'soaked', 'hitched', 'hopoff', 'sling', 'highfive', 'zipon', 'zipoff', 'rafton', 'rapid', 'deckup', 'deckoff', 'out', 'crown', 'crownoff', 'potato', 'potatopop']), HOST = new Set(['out', 'crown', 'crownoff', 'potato', 'potatopop']), WHO = { by: 1, on: 1, to: 1, to2: 1, to3: 1, b: 1 };
  class Far {
    constructor(go, mine, list) { this.n = go.n; this.go = go; this.mine = mine; this.list = list; this.t0 = 0; this.raw = {}; this.by = {}; this.tk = 0; this.rdy = new Set(); this.at = now(); this.tags = []; this.off = new Set(); this.gate1 = new Promise(ok => { this.pass = ok; }); }
    running() { return !this.ended && (this.sc ? G.scene === this.sc || !!TT.starting : now() - this.at < 45000); }
    get lead() { return LEAD; }                         // seconds from the sign that starts all clocks to the start
    time() { return (N.time() - this.t0) / 1000 - this.lead; }
    clock(at) { this.t0 = at; this.pass(); }
    isReady(seat) { this.rdy.add(seat); }
    /* who is who: the scene has its own player first, the list of the race has everybody in starting order */
    setup(sc) { this.sc = sc; sc.race.auth = !!N.host; const R = sc.race.R, P = R.map(r => [r.s, r.x]), L = [this.mine].concat(this.list); R.forEach((r, i) => { const q = L[i]; r.g = q.g; r.seat = q.seat; [r.s, r.x] = P[q.g]; r.ps = r.s; r.px = r.x; this.by[q.g] = r; const mine = q.bot ? N.host : q.seat === N.seat; r.pup = mine ? 0 : 1; r.trail = q.trail; r.tm = q.tm; r.late = q.late; if (!mine || !q.bot) r.bot = null; if (i && !q.bot) { const e = TT.h('div.ntag', q.name); e.r = r; this.tags.push(e); } }); sc.race.hold = Math.max(0, ...R.map(r => r.late || 0)); sc.race.teams(); }
    /* the curtain stays shut until all phones are ready; then all of them start the same clock */
    async gate(sc) { for (const e of this.tags) (sc.nam || sc.hud.el).append(e); const p = UI.$('#iris p'); if (p) p.textContent = T('waitAll'); const f = UI.$('#iris'); const alone = () => { this.adoptAll(); sc.net = null; sc.back = 1; this.set(sc, -this.lead); }; if (N.race !== this) return alone(); if (N.host) { this.rdy.add(N.seat); while (N.race === this && now() - this.at < 24000) { if (this.go.list.every(q => q.bot || this.rdy.has(q.seat) || !(N.room.p[q.seat] || {}).on)) break; if (f) f.classList.add('busy'); await TT.wait(60); } if (N.race !== this) return alone(); const at = now() + 420; tell({ t: 't0', n: this.n, at }); this.clock(at); } else { tell({ t: 'ready', n: this.n }); await Promise.race([this.gate1, TT.wait(40000)]); if (N.race !== this) return alone(); if (!this.t0) this.t0 = N.time(); } this.set(sc, Math.min(-this.lead, this.time())); }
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
    /* somebody has left this race for good: a computer runner goes on, but there are no points for it */
    quit(seat) { this.off.add(seat); this.adopt(seat); }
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
