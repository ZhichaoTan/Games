/* Several phones in one program, for tests of the room: every phone has its own store, its own clock and the real network code (70-net.js), the lines between them and the server for the addresses are made here. Time does not pass by itself: run(ms) lets it run as fast as the machine can.
   A phone can sleep (asleep = 1: its clock stands still and nothing reaches it, like an app in the background), be cut off from the net (cut = 1), or be gone without a word (kill). */
const fs = require('fs'), path = require('path'), base = require('./load.js'), PERMIT = fs.readFileSync(path.join(__dirname, '../src/core/76-permit.js'), 'utf8'), rd = f => fs.readFileSync(path.join(__dirname, '../src/app', f), 'utf8');
/* ---- time */
let T0 = 0, seq = 0, Q = [];
const at = (f, ms, ph, every) => { const e = { t: T0 + Math.max(0, +ms || 0), n: seq++, f, ph, every }; Q.push(e); return e; }, off = e => { const i = Q.indexOf(e); if (i >= 0) Q.splice(i, 1); if (e) e.every = 0; }, flush = () => new Promise(ok => setImmediate(ok));
const run = async ms => { const end = T0 + ms; await flush(); for (;;) { let b = null; for (const e of Q) if (e.t <= end && !(e.ph && (e.ph.asleep || e.ph.dead)) && (!b || e.t < b.t || e.t === b.t && e.n < b.n)) b = e; if (!b) break; Q.splice(Q.indexOf(b), 1); T0 = Math.max(T0, b.t); if (b.every) { b.t = T0 + b.every; b.n = seq++; Q.push(b); } b.f(); await flush(); } T0 = end; };
/* ---- the server for the addresses, and lines between phones. A line sends text, in order, a few ms later */
const EXPIRE = 5000, on = {}, sent = [];
class Ear { constructor() { this.L = {}; } on(e, f) { (this.L[e] = this.L[e] || []).push(f); } say(e, m) { for (const f of (this.L[e] || []).slice()) f(m); } }
class Conn extends Ear {
  constructor(o, ph) { super(); this.metadata = o && o.metadata; this.open = false; this.ph = ph; this.peerConnection = {}; }
  send(m) { const t = JSON.stringify(m), q = this.to; if (!this.open) return; if (!(this.metadata && this.metadata.fast) && m.t !== 'ping' && m.t !== 'pong') sent.push(m.t); if (this.ph.cut || q.ph.cut || q.ph.dead) return; at(() => { if (q.open) q.say('data', JSON.parse(t)); }, 4, q.ph); }
  close() { for (const c of [this, this.to]) if (c && c.open) { if (c !== this && (this.ph.cut || c.ph.cut)) continue; c.open = false; at(() => c.say('close'), 3, c.ph); } }
}
const makePeer = ph => class Peer extends Ear {
  constructor(id, o) { super(); if (typeof id !== 'string') { o = id; id = 'g' + (seq++); } Object.assign(this, { id, tk: o && o.token || '', open: false, destroyed: false, disconnected: false, C: [], ph }); ph.P.push(this); at(() => this.reach(), 5, ph); }
  /* the same secret takes an address over without a word */
  reach() { if (this.destroyed) return; if (ph.cut) { this.disconnected = true; this.say('error', { type: 'network' }); this.say('disconnected'); return; } const p = on[this.id]; if (p && p !== this && p.tk !== this.tk) { this.say('error', { type: 'unavailable-id' }); return; } on[this.id] = this; this.disconnected = false; if (!p) { this.open = true; this.say('open', this.id); } }
  reconnect() { this.disconnected = false; at(() => this.reach(), 5, ph); }
  connect(id, o) {
    const a = new Conn(o, ph); this.C.push(a); const go = n => { if (this.destroyed) return; if (ph.cut) return; const p = on[id]; if (!p) { if (n >= EXPIRE) this.say('error', { type: 'peer-unavailable' }); else at(() => go(n + 250), 250, ph); return; } if (p.destroyed || p.ph.dead || p.ph.cut) return; const b = new Conn(o, p.ph); a.to = b; b.to = a; p.C.push(b); at(() => { if (p.destroyed || this.destroyed || ph.cut) return; p.say('connection', b); at(() => { if (p.destroyed || this.destroyed) return; a.peerConnection.remoteDescription = 1; if (ph.noway || p.ph.noway) return; a.open = b.open = true; b.say('open'); a.say('open'); }, 5, ph); }, 5, p.ph); }; go(0); return a;
  }
  destroy() { if (this.destroyed) return; this.destroyed = true; this.open = false; for (const c of this.C) c.close(); if (on[this.id] === this) delete on[this.id]; }
};
const el = (t, ...k) => ({ t, k: k.flat(9).filter(x => x !== null && x !== undefined), append() {}, remove() {}, classList: { add() {}, remove() {}, toggle() {} }, replaceChildren() {} }), text = e => e && typeof e === 'object' ? (e.k || []).map(text).join(' ') : String(e);
/* one phone. save: what is in its store of the game, box: anything else that is kept on it */
const phone = (name, save, more) => {
  const ph = { P: [], asleep: 0, cut: 0, dead: 0, said: [], went: [], notes: [], did: [] }, back = seq * 37.5, box = Object.assign({ mh_name: JSON.stringify(name), mh_token: JSON.stringify('token-of-' + name) }, more); if (save) box.mh_tl_save = JSON.stringify(Object.assign({ v: 1 }, save));
  ph.load = () => {
    const TT = Object.create(base), T = (k, ...a) => [k, ...a].join(' ').trim(), wait = ms => new Promise(ok => at(ok, ms, ph)); Object.assign(T, { time: v => v.toFixed(2), nick: k => k, of: o => o.en, zh: () => false });
    const G = { scene: null }, scene = () => { const s = { isRoom: 1, refresh() {}, did: o => ph.did.push(o) }; G.scene = s; return s; }, race = o => { ph.went.push(o); const R = (o.list || []).map((q, i) => ({ id: i, s: -i, x: 0, bot: q.bot ? {} : null, kind: q.kind })), sc = { race: { R, t: 0, rule: o.rule || '', T: { things: [] }, teams() {}, teamWon: () => -1, hear() {} }, level: o.level, relist: () => R.slice().sort((a, b) => (a.fin || 99) - (b.fin || 99)), hud: { el: el('x') } }; sc.o = o; R.unshift({ id: 9, s: 0, x: 0, kind: o.mine && o.mine.kind }); G.scene = sc; sc.net = o.net; if (o.net) { o.net.setup(sc); o.net.gate(sc); } return sc; };
    Object.assign(TT, { T, h: el, icon: {}, snd() {}, buzz() {}, wait, hasWorld: () => true, wearFor: () => true, starting: 0, Bot: class { constructor() { this.bot = 1; } }, FLATP: ['farm', 'candy', 'moon'], FLATLOOKS: ['roll', 'run', 'board', 'car'], KINDLIST: Object.keys(base.ANIMALS), nextTrack: () => 'farm1', flatPlace: p => p, toRoom: () => { ph.went.push('room'); scene(); }, toLobby: () => { ph.went.push('lobby'); G.scene = { lobby: 1 }; }, play: race, playFlat: race, UI: { note: t => ph.notes.push(t), face: k => el('face ' + k), $: () => null, stack: [] }, G, Files: { root: '' } });
    const ls = { getItem: k => k in box ? box[k] : null, setItem: (k, v) => { box[k] = String(v); }, removeItem: k => { delete box[k]; } }, noop = () => {}, Peer = makePeer(ph), clock = { now: () => T0 + back }, D = class extends Date { static now() { return 1.7e12 + T0; } };
    /* every phone remembers by itself which permits for the Galaxy coat were taken back; the keys are the same for all */
    new Function('window', PERMIT)({ TT, localStorage: ls }); TT.Permit.KEYS = base.Permit.KEYS; TT.Permit.OUT = base.Permit.OUT; TT.starEnded = x => TT.Permit.learn(x); TT.starHeard = o => ph.did.push(o);
    for (const f of ['02-store.js', '41-records.js', '70-net.js']) new Function('TT', 'localStorage', 'document', 'addEventListener', 'window', 'location', 'history', 'Peer', 'performance', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'console', rd(f))(TT, ls, { addEventListener: noop }, noop, { Peer }, { search: '', hash: '', origin: '', pathname: '' }, { replaceState: noop }, Peer, clock, (f, ms) => at(f, ms, ph), off, (f, ms) => at(f, ms, ph, ms), off, D, console);
    scene(); Object.assign(ph, { TT, S: TT.Store, N: TT.Net, R: TT.Rec, box, name, dead: 0 }); ph.N.onsaid = l => { ph.said.push(l); }; return ph;
  };
  /* gone without a word, like a page that the phone has thrown out: its lines break; the server may know that at once or only after a minute (quiet) */
  ph.kill = quiet => { ph.dead = 1; for (const p of ph.P) { p.destroyed = true; if (!quiet && on[p.id] === p) delete on[p.id]; for (const c of p.C) if (c.open) { c.open = false; if (!quiet && c.to && c.to.open) { c.to.open = false; at(() => c.to.say('close'), 3, c.to.ph); } } } if (quiet) at(() => { for (const p of ph.P) if (on[p.id] === p) delete on[p.id]; }, 60000); ph.P = []; Q = Q.filter(e => e.ph !== ph); };
  return ph.load();
};
module.exports = { base, phone, run, at, on, sent, text, now: () => T0 };
