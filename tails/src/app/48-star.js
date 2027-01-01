/* The Galaxy coat on the page: what it is and how to ask for it, the permit that comes as a link, the moment it is put on, the certificate. Who may wear it is decided by the permit alone (core/76-permit.js, St.pass in 02-store.js); how it looks is in gfx/79-star.js and gfx/80-starnight.js. */
(function () {
  'use strict';
  const T = TT.T, St = TT.Store, UI = TT.UI, G = TT.G, h = TT.h, I = TT.icon, P = TT.Permit, R = Math.random, PI = Math.PI, two = n => (n < 10 ? '0' : '') + n;
  I.gem = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 1.500c.9 6.200 4.300 9.600 10.500 10.500-6.200.900-9.600 4.300-10.500 10.500C11.100 16.300 7.700 12.900 1.500 12 7.700 11.100 11.100 7.700 12 1.500z"/></svg>';
  I.wing = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3 20.500C2.200 12.500 8 5 21.500 2.500c.2 3.800-1.100 6.300-3.400 7.700 1.200.1 2 .1 2.700 0-.7 2.800-2.600 4.400-5.300 5 .8.300 1.500.4 2.100.4-1.500 2.100-4 3-7.200 2.600-2.600-.3-4.700.2-5.600 2.600-.4.900-1.700.700-1.800-.3z"/></svg>';
  const day = d => { const [y, m, q] = P.date(d); return y + '.' + two(m) + '.' + two(q); }, no = o => T('gxNo', String(o.no).padStart(3, '0'));
  /* the certificate: whose it is, its number, since when, the constellation of the animal that wears it */
  TT.starCard = (o, kind) => h('div.gxcard', h('div.gxsky', { html: TT.starArt(kind) }), UI.face(kind, 'd', 'gxf'), h('b.gxt', T('gxName')), h('span.gxz', T.of(TT.STARS[kind])), h('span.gxw', o.name ? T('gxFor', o.name) : T.nick(kind)), h('span.gxn', h('i', no(o)), h('i', day(o.from)), h('i', o.to ? T('gxTo', day(o.to)) : T('gxEver'))));
  const copy = async (text, from) => { try { await navigator.clipboard.writeText(text); return true; } catch (e) {} try { const r = document.createRange(); r.selectNodeContents(from); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return document.execCommand('copy'); } catch (e) { return false; } };
  const page = f => location.origin + location.pathname.replace(/[^/]*$/, '') + f, lobby = () => G.scene instanceof TT.Lobby ? G.scene : null;
  /* an application goes to the author by mail, through the shared feedback file (FB.mail). The page gets that file by itself some seconds after the start; who is faster than that waits for it here */
  const mail = f => new Promise(ok => {
    const go = () => window.FB && FB.mail ? FB.mail(f).then(ok, () => ok(false)) : ok(false); if (window.FB && FB.mail) return go();
    const s = document.createElement('script'); s.src = '../feedback/feedback.js?d=' + new Date().toISOString().slice(0, 10); s.onload = go; s.onerror = () => { s.remove(); ok(false); }; document.head.appendChild(s);
  }), told = {};
  /* ---- what the coat is, and asking for it */
  TT.starSheet = () => {
    const kind = St.s.animal, N = TT.Net, o = St.pass(); if (o) return UI.sheet({ cls: 'gx', title: T('gxCard'), body: [TT.starCard(o, kind)] });
    const low = h('div.gxlow'), say = h('p.gxsay', { role: 'status' }), nm = h('input.gxin', { type: 'text', maxlength: '10', placeholder: T('gxWho'), 'aria-label': T('gxWho'), autocomplete: 'off', value: N.name() }), re = h('input.gxin', { type: 'text', maxlength: '60', placeholder: T('gxReach'), 'aria-label': T('gxReach'), autocomplete: 'off', spellcheck: 'false' }), pa = h('input.gxin', { type: 'text', placeholder: T('gxPaste'), 'aria-label': T('gxPaste'), autocomplete: 'off', spellcheck: 'false' });
    const paste = h('details.gxhave', h('summary', T('gxHave')), h('div.gxrow', pa, h('button.btn.gxb2', { tap: () => { const r = TT.starCome(pa.value, 1); if (r !== 'ok') say2.textContent = T(r === 'late' ? 'gxLate' : r === 'other' ? 'gxOther' : 'gxBad'); } }, h('b', T('gxGo'))))), say2 = h('p.gxsay', { role: 'status' }); paste.append(say2);
    const at = () => N.on ? N.author() : -1, near = at() >= 0, ask = () => {
      const name = P.name(nm.value) || T.nick(kind); if (P.name(nm.value)) N.name(nm.value); const link = page('star.html') + '#a=' + P.ask(St.uid(), name, kind), text = T('gxMsg', name, link), box = h('p.gxmsg', text), sent = h('p.gxsay', { role: 'status' }), head = h('p.gxh', { role: 'status' }, T('gxMailing')), reach = re.value.trim().slice(0, 60), self = h('p', T('gxSelf')), key = text + reach;
      const box2 = [box, h('div.gxrow', navigator.share ? h('button.btn.gxb', { tap: async () => { try { await navigator.share({ text }); } catch (e) { if (e && e.name !== 'AbortError' && await copy(text, box)) sent.textContent = T('gxCopied'); } } }, h('b', T('gxSend'))) : null, h('button.btn' + (navigator.share ? '.gxb2' : '.gxb'), { tap: async () => { if (await copy(text, box)) sent.textContent = T('gxCopied'); } }, h('b', T('gxCopy')))), sent];
      el.classList.add('sent'); low.replaceChildren(head, h('p', T('gxWait')), self, ...box2.filter(Boolean), paste);
      /* the letter is in Chinese, like the notes. The same application is mailed once per visit */
      const at = /[\w.+-]+@[\w-]+\.[\w.-]+/.exec(reach), f = { subject: '星河皮肤申请 · ' + name, from_name: name, message: T.as('zh', () => T('gxMsg', name, link)), contact: reach || '-', animal: T.as('zh', () => T.nick(kind)), how: '点开链接就能同意，再把开通链接发回去。页面不认得你时，点“我是作者”，粘贴作者链接。', id: St.uid(), note: 'STAR-' + St.uid() }; if (at) f.replyto = at[0];
      (told[key] || (told[key] = mail(f))).then(yes => { if (yes) { head.textContent = T('gxMailed'); return; } delete told[key]; head.textContent = T('gxNoMail'); self.remove(); });
    };
    low.append(...[h('p', T(near ? 'gxNear' : 'gxHow')), near ? null : h('div.gxrow', nm), h('div.gxrow', near ? nm : re, h('button.btn.gxb', { tap: () => { if (at() < 0) return ask(); if (P.name(nm.value)) { N.name(nm.value); N.redress(); } if (N.whisper(at(), { k: 'ask', id: St.uid() })) { asking = 1; say.textContent = T('gxTold'); } else ask(); } }, h('b', T(near ? 'gxNearB' : 'gxAsk')))), say, paste].filter(Boolean));
    const el = UI.sheet({ cls: 'gx', title: T('gxName'), body: [h('div.gxc', h('div.gxhero', h('div.gxsky', { html: TT.starArt(kind) }), UI.face(kind, 'd', 'gxf')), h('p.gxz', T.of(TT.STARS[kind])), h('p.gxsub', T('gxSub', TT.KINDLIST.length))), h('div.gxc', h('ul.gxl', ['gxF1', 'gxF2', 'gxF3', 'gxF4'].map(k => h('li', h('i', { html: I.gem }), h('span', T(k))))), low)] }); el.star = say; return el;
  };
  /* the lower part of the wardrobe while the Galaxy coat is picked */
  TT.starBuy = (kind, on, again) => { const o = St.pass(), all = () => TT.KINDLIST.every(k => St.s.coat[k] === 'd'); return !o ? h('button.btn.gxb', { tap: () => TT.starSheet() }, h('i', { html: I.gem }), h('b', T('gxAskB'))) : h('div.gxbuy', h('button.gxno', { tap: () => TT.starSheet() }, h('i', { html: I.gem }), h('b', no(o)), h('small', T('gxCard'))), h('button.gxev', { 'aria-pressed': String(all()), tap: () => { const C = St.s.coat, was = St.s.coat0; if (all()) for (const k of TT.KINDLIST) { if (k !== kind) { if (was[k]) C[k] = was[k]; else delete C[k]; } } else { St.s.coat0 = {}; for (const k of TT.KINDLIST) { if (C[k] && C[k] !== 'd') St.s.coat0[k] = C[k]; C[k] = 'd'; } } St.save(); again(); } }, h('i', { html: I.check }), h('span', T('gxEvery'))), P.owner() ? h('a.gxad', { href: 'star.html', 'aria-label': T('gxAdmin'), title: T('gxAdmin'), html: I.pals }) : null); };
  /* ---- a permit has come: as a link (#star=…), pasted, or through the room. quiet: whoever calls says what is wrong */
  TT.starCome = (text, quiet) => {
    const r = St.take(text); if (r === 'ok') { TT.starOn(); return r; } if (quiet && r !== 'other') return r;
    if (r === 'other') { const o = P.read(P.find(text)), link = page('') + '#star=' + o.text, box = h('p.gxmsg', link), say = h('p.gxsay', { role: 'status' }); UI.sheet({ cls: 'gx', title: T('gxOther'), body: [h('p', T('gxOther1', o.name || '?', o.id)), h('p', T('gxOther2')), box, h('button.btn.gxb', { tap: async () => { if (await copy(link, box)) say.textContent = T('copied'); } }, h('b', T('gxLink'))), say] }); }
    else UI.note(T(r === 'late' ? 'gxLate' : 'gxBad'), 5200); return r;
  };
  /* the coat is put on for the first time: the page steps aside, night falls, the constellation comes up, then the certificate */
  TT.starOn = async () => {
    const o = St.pass(), k = St.s.animal; if (!o) return; St.s.coat[k] = 'd'; St.save(); UI.stack.slice().forEach(e => UI.shut(e)); if (TT.Net && TT.Net.on) TT.Net.redress(); const L = lobby(); if (!L) { UI.note(T('gxYes'), 3600); return; }
    if (L.peek) L.peek = ''; if (!L.isRoom) { L.refresh(); L.el.classList.add('away', 'solo'); L.zoom = .55; L.mid = 1; await L.pick(k, 'd'); await Promise.race([L.shine(), TT.wait(15000)]); L.mid = 0; if (L.gone) return; L.zoom = 0; L.el.classList.remove('away', 'solo'); } else { await TT.wait(4200); if (L.gone || !N0()) return; }
    UI.sheet({ cls: 'gx.gxyes', title: T('gxYes'), body: [TT.starCard(o, k), h('button.btn.gxb', { tap: e => UI.shut(e.currentTarget.closest('.veil')) }, h('b', T('gxDone')))] });
  };
  /* light around the animal that has just put the coat on: rings on the ground, two threads of sparks that climb round it, shooting stars, the wings */
  const Lobby = TT.Lobby; Lobby.prototype.shine = function (few, who) { const r = who || this.cur; if (!r) return null; if (!this.isRoom) { r.st8 = 'happy'; r.t = 0; } const q = this.glow = { r, t: 0, n: 0, few: few ? 1 : 0 }, end = new Promise(ok => { q.end = ok; }); TT.snd('stars', { v: few ? .55 : 1 }); if (!few) TT.buzz([16, 60, 24]); if (TT.Snd && !few) TT.Snd.voice(r.kind, 'happy', {}); return end; };
  Lobby.prototype.glimmer = function (dt) {
    const q = this.glow, V = G.V; if (!q) return; const a = q.r.actor, was = q.t; q.t += dt; if (q.r.gone || !a.star || q.t > (q.few ? 1.2 : 4.2)) { this.glow = null; q.end(); return; } const at = t => was < t && q.t >= t || !was && !t, x = a.wx, y = a.wy, z = a.wz;
    if (at(0)) { a.star.again(); a.star.spread(q.few ? 1.4 : 4); } for (const t of q.few ? [.02] : [.02, .34, .72]) if (at(t)) V.puffs.add({ x, y: y + .03, z, s: [.3, q.few ? 2.6 : 3.8], c: [.62, .66, 1.5], a: .8, life: .95, i: 1, len: -1, add: 1, pow: .7 }); if (V.dusk && !q.few) for (const t of [.5, 1.1, 1.5]) if (at(t)) V.dusk.star();
    if (q.t > 3) return; const n = Math.floor(q.t * 70 * (V.q ? V.q.fx : 1)); for (; q.n < n; q.n++) { const u = q.n / 70 % 1.5 / 1.5, w = u * 9 + (q.n & 1) * PI, d = .62 - .26 * u; V.puffs.add({ x: x + Math.cos(w) * d, y: y + .05 + u * 1.5, z: z + Math.sin(w) * d, vy: .25, vx: TT.rr(-.1, .1), vz: TT.rr(-.1, .1), s: [.05 + R() * .05, .01], c: q.n % 3 ? [.75, .85, 1.9] : [1.9, 1.5, .7], a: 1, life: .55 + R() * .5, i: 2, rot: R() * PI, vr: 2, add: 1 }); }
  };
  /* ---- in a room with the author one can ask at once. On the author's phone a card comes up (not in a race: then it waits until the author is back in the room), and yes sends the permit straight back */
  let asking = 0, open = null; const waits = [], N0 = () => TT.Net && TT.Net.on && TT.Net.room;
  TT.starNext = () => {
    if (open || !waits.length || !N0() || !(G.scene && G.scene.isRoom)) return; const N = TT.Net, q = waits[0], here = () => { const p = N0() && N.room.p[q.a]; return p && p.on && p.name === q.name; }, end = () => { if (open !== el) return; open = null; waits.shift(); TT.starNext(); }, bt = (k, c, f) => h('button.btn.' + c, { tap: () => { f(); el.said = 1; UI.shut(el); } }, h('b', T(k)));
    if (!here()) { waits.shift(); return TT.starNext(); } TT.snd('unlock', { v: .7 });
    const el = open = UI.sheet({ cls: 'gx', title: T('gxName'), onshut: () => { /* a race that starts shuts it too; then it comes back afterwards */ if (!el.said && TT.starting) { open = null; return; } end(); }, body: [h('div.gxc', h('div.gxhero', h('div.gxsky', { html: TT.starArt(q.kind) }), UI.face(q.kind, 'd', 'gxf'))), h('div.gxc', h('p.gxh.gxmid.gxwho', T('gxWants', q.name)), h('div.gxrow', bt('gxNop', 'gxb2', () => N.whisper(q.a, { k: 'no' })), bt('gxOk', 'gxb', () => { const x = P.give({ id: q.id, name: q.name, days: 0 }); if (x && N.whisper(q.a, { k: 'yes', x })) UI.note(T('gxGave', q.name, String(P.read(x).no).padStart(3, '0')), 4200); })))] });
  };
  TT.starHeard = o => {
    if (o.k === 'ask') { if (!P.owner() || !P.isId(o.id) || waits.length > 5 || waits.some(q => q.id === o.id)) return; waits.push(o); TT.starNext(); return; }
    if (!asking) return; asking = 0; if (o.k === 'yes') { if (TT.starCome(o.x, 1) !== 'ok') UI.note(T('gxBad'), 4200); return; } UI.note(T('gxNay'), 4200); const e = document.querySelector('.gx .gxlow .gxsay'); if (e) e.textContent = '';
  };
  /* the link in the address: at the start (99-main.js), or when it is opened while the game is there already */
  TT.starLink = () => { const m = /#star=([\w-]+)/.exec(location.hash); if (!m) return false; history.replaceState(null, '', location.pathname + location.search); if (m[1] === 'me') { if (St.pass()) TT.starOn(); } else TT.starCome(m[1]); return true; };
  addEventListener('hashchange', () => { if (document.documentElement.classList.contains('up')) TT.starLink(); });
})();
