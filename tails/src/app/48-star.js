/* The Galaxy coat on the page: what it is and how to ask for it, the permit that comes as a link, the moment it is put on, the certificate, and what happens when the author takes it back. Who may wear it is decided by the permit alone (core/76-permit.js, St.pass in 02-store.js); how it looks is in gfx/79-star.js and gfx/80-starnight.js. */
(function () {
  'use strict';
  const T = TT.T, St = TT.Store, UI = TT.UI, G = TT.G, h = TT.h, I = TT.icon, P = TT.Permit, R = Math.random, PI = Math.PI, two = n => (n < 10 ? '0' : '') + n;
  I.gem = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 1.500c.9 6.200 4.300 9.600 10.500 10.500-6.200.900-9.600 4.300-10.500 10.500C11.100 16.300 7.700 12.900 1.500 12 7.700 11.100 11.100 7.700 12 1.500z"/></svg>';
  I.wing = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3 20.500C2.200 12.500 8 5 21.500 2.500c.2 3.800-1.100 6.300-3.400 7.700 1.200.1 2 .1 2.700 0-.7 2.800-2.600 4.400-5.300 5 .8.300 1.500.4 2.100.4-1.500 2.100-4 3-7.200 2.600-2.600-.3-4.700.2-5.600 2.600-.4.900-1.700.700-1.800-.3z"/></svg>';
  const day = d => { const [y, m, q] = P.date(d); return y + '.' + two(m) + '.' + two(q); }, no = o => T('gxNo', String(o.no).padStart(3, '0'));
  /* the certificate: whose it is, its number, since when, the constellation of the animal that wears it */
  const nameOf = k => T.of(TT.ANIMALS[k]), list = L => { const t = (L.length > 4 ? L.slice(0, 3) : L).map(nameOf).join(T.zh() ? '、' : ', '); return L.length > 4 ? T('gxMore', t, T.zh() ? L.length : L.length - 3) : t; }, worn = k => TT.isGx(St.coat(k)) ? St.coat(k) : TT.gxCoat(St.s.dye);
  TT.starCard = (o, kind) => { const c = worn(kind), L = P.left(o); return h('div.gxcard.hu' + TT.gxHue(c), h('div.gxsky', { html: TT.starArt(kind) }), UI.face(kind, c, 'gxf'), h('b.gxt', T('gxName')), h('span.gxz', T.of(TT.STARS[kind])), h('span.gxw', o.name ? T('gxFor', o.name) : T.nick(kind)), h('span.gxn', h('i', no(o)), h('i', o.mask === P.ALL ? T('gxAllB') : list(L)), h('i', day(o.from)), h('i', o.to ? T('gxTo', day(o.to)) : T('gxEver')))); };
  const copy = async (text, from) => { try { await navigator.clipboard.writeText(text); return true; } catch (e) {} try { const r = document.createRange(); r.selectNodeContents(from); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return document.execCommand('copy'); } catch (e) { return false; } };
  const WHY = { late: 'gxLate', other: 'gxOther', gone: 'gxGone', bad: 'gxBad' }, page = f => location.origin + location.pathname.replace(/[^/]*$/, '') + f, lobby = () => G.scene instanceof TT.Lobby ? G.scene : null;
  /* an application goes to the author by mail, through the shared feedback file (FB.mail). The page gets that file by itself some seconds after the start; who is faster than that waits for it here */
  const mail = f => new Promise(ok => {
    const go = () => window.FB && FB.mail ? FB.mail(f).then(ok, () => ok(false)) : ok(false); if (window.FB && FB.mail) return go();
    const s = document.createElement('script'); s.src = '../feedback/feedback.js?d=' + new Date().toISOString().slice(0, 10); s.onload = go; s.onerror = () => { s.remove(); ok(false); }; document.head.appendChild(s);
  }), told = {};
  /* ---- what the coat is, and asking for it */
  TT.starSheet = () => {
    const kind = St.s.animal, o = St.pass(kind); if (!o) return TT.starAsk();
    return UI.sheet({ cls: 'gx', title: T('gxCard'), body: [TT.starCard(o, kind), St.passes().some(q => q.mask === P.ALL) ? null : h('button.btn.gxb', { tap: e => { UI.shut(e.currentTarget.closest('.veil')); TT.starAsk(); } }, h('b', T('gxAskAll')))].filter(Boolean) });
  };
  /* asking: for the animal that is on the stage or for all of them; what the author gives is up to the author. one = 1: only for this animal */
  TT.starAsk = () => {
    const kind = St.s.animal, N = TT.Net, has = St.can(), name1 = nameOf(kind);
    const low = h('div.gxlow'), say = h('p.gxsay', { role: 'status' }), nm = h('input.gxin', { type: 'text', maxlength: '10', placeholder: T('gxWho'), 'aria-label': T('gxWho'), autocomplete: 'off', value: N.name() }), re = h('input.gxin', { type: 'text', maxlength: '60', placeholder: T('gxReach'), 'aria-label': T('gxReach'), autocomplete: 'off', spellcheck: 'false' }), pa = h('input.gxin', { type: 'text', placeholder: T('gxPaste'), 'aria-label': T('gxPaste'), autocomplete: 'off', spellcheck: 'false' });
    const paste = h('details.gxhave', h('summary', T('gxHave')), h('div.gxrow', pa, h('button.btn.gxb2', { tap: () => { const r = TT.starCome(pa.value, 1); if (r !== 'ok') say2.textContent = T(WHY[r]); } }, h('b', T('gxGo'))))), say2 = h('p.gxsay', { role: 'status' }); paste.append(say2);
    const at = () => N.on ? N.author() : -1, near = at() >= 0, ask = one => {
      const name = P.name(nm.value) || T.nick(kind); if (P.name(nm.value)) N.name(nm.value); const link = page('star.html') + '#a=' + P.ask(St.uid(), name, kind, one), wish = () => one ? T('gxFor1', nameOf(kind)) : T('gxForAll'), text = T('gxMsg', name, link, wish()), box = h('p.gxmsg', text), sent = h('p.gxsay', { role: 'status' }), head = h('p.gxh', { role: 'status' }, T('gxMailing')), reach = re.value.trim().slice(0, 60), self = h('p', T('gxSelf')), key = text + reach;
      const box2 = [box, h('div.gxrow', navigator.share ? h('button.btn.gxb', { tap: async () => { try { await navigator.share({ text }); } catch (e) { if (e && e.name !== 'AbortError' && await copy(text, box)) sent.textContent = T('gxCopied'); } } }, h('b', T('gxSend'))) : null, h('button.btn' + (navigator.share ? '.gxb2' : '.gxb'), { tap: async () => { if (await copy(text, box)) sent.textContent = T('gxCopied'); } }, h('b', T('gxCopy')))), sent];
      el.classList.add('sent'); low.replaceChildren(head, h('p', T('gxWait')), self, ...box2.filter(Boolean), paste);
      /* the letter is in Chinese, like the notes. The same application is mailed once per visit */
      const at = /[\w.+-]+@[\w-]+\.[\w.-]+/.exec(reach), zh = f => T.as('zh', f), f = { subject: '星河皮肤申请，' + name + '，' + zh(() => one ? T('gxOne', nameOf(kind)) : T('gxAllB')), from_name: name, message: zh(() => T('gxMsg', name, link, wish())), contact: reach || '-', animal: zh(() => one ? T('gxOne', nameOf(kind)) : T('gxAllB')), now: zh(() => has.length ? has.length === TT.KINDLIST.length ? T('gxAllB') : list(has) : '还没有'), how: '点开链接，决定给多少，再把开通链接发回去。页面不认得你时，粘贴作者链接。', id: St.uid(), note: 'STAR-' + St.uid() }; if (at) f.replyto = at[0];
      (told[key] || (told[key] = mail(f))).then(yes => { if (yes) { head.textContent = T('gxMailed'); return; } delete told[key]; head.textContent = T('gxNoMail'); self.remove(); });
    };
    /* in a room with the author the question goes straight to the author's phone, otherwise by mail or by hand */
    const want = one => { if (at() < 0) return ask(one); if (P.name(nm.value)) { N.name(nm.value); N.redress(); } if (N.whisper(at(), { k: 'ask', id: St.uid(), al: one ? 0 : 1 })) { asking = 1; say.textContent = T('gxTold'); } else ask(one); }, bt = (one, t) => h('button.btn.gxb', { tap: () => want(one) }, h('b', t));
    low.append(...[near || !has.length ? h('p', T(near ? 'gxNear' : 'gxHow')) : null, has.length ? h('p.gxnow', T('gxNow', list(has))) : null, h('div.gxins', h('div.gxrow', nm), near ? null : h('div.gxrow', re)), h('div.gxrow.gxtwo', St.pass(kind) ? null : bt(1, T('gxAskOne', name1)), bt(0, T('gxAskAll'))), say, paste].filter(Boolean));
    const el = UI.sheet({ cls: 'gx', title: T('gxName'), body: [h('div.gxc', h('div.gxhero', h('div.gxsky', { html: TT.starArt(kind) }), UI.face(kind, worn(kind), 'gxf')), h('p.gxz', T.of(TT.STARS[kind])), h('p.gxsub', T('gxSub', TT.KINDLIST.length, TT.HUES.length))), h('div.gxc', h('ul.gxl', ['gxF1', 'gxF2', 'gxF3', 'gxF4'].map(k => h('li', h('i', { html: I.gem }), h('span', T(k))))), low)] }); el.star = say; return el;
  };
  /* the lower part of the wardrobe while the Galaxy coat is picked */
  TT.starBuy = (kind, cur, again) => {
    const o = St.pass(kind), can = St.can(), C = St.s.coat, all = () => can.every(k => C[k] === cur); if (!o) return h('button.btn.gxb', { tap: () => TT.starSheet() }, h('i', { html: I.gem }), h('b', T('gxAskB')));
    /* the same colour for every animal that may wear it, and back again */
    const every = () => { if (all()) for (const k of can) { if (k === kind) continue; if (St.s.coat0[k]) C[k] = St.s.coat0[k]; else delete C[k]; } else for (const k of can) St.gx(k, cur); St.save(); again(); };
    return h('div.gxbuy', h('button.gxno.hu' + TT.gxHue(cur), { tap: () => TT.starSheet() }, h('i', { html: I.gem }), h('b', no(o)), h('small', T('gxCard'))), can.length > 1 ? h('button.gxev', { 'aria-pressed': String(all()), tap: every }, h('i', { html: I.check }), h('span', can.length < TT.KINDLIST.length ? T('gxEveryN', can.length) : T('gxEvery'))) : h('button.gxev.ask', { tap: () => TT.starAsk() }, h('span', T('gxAskAll'))), P.owner() ? h('a.gxad', { href: 'star.html', 'aria-label': T('gxAdmin'), title: T('gxAdmin'), html: I.pals }) : null);
  };
  /* ---- a permit has come: as a link (#star=…), pasted, or through the room. quiet: whoever calls says what is wrong */
  TT.starCome = (text, quiet) => {
    const r = St.take(text); if (r === 'ok') { TT.starOn(text); return r; } if (quiet && r !== 'other') return r;
    if (r === 'other') { const o = P.read(P.find(text)), link = page('') + '#star=' + P.finds(text).join('.'), box = h('p.gxmsg', link), say = h('p.gxsay', { role: 'status' }); UI.sheet({ cls: 'gx', title: T('gxOther'), body: [h('p', T('gxOther1', o.name || '?', o.id)), h('p', T('gxOther2')), box, h('button.btn.gxb', { tap: async () => { if (await copy(link, box)) say.textContent = T('copied'); } }, h('b', T('gxLink'))), say] }); }
    else UI.note(T(WHY[r]), 5200); return r;
  };
  /* the coat is put on for the first time: the page steps aside, night falls, the constellation comes up, then the certificate */
  TT.starOn = async text => {
    /* the permit may be for other animals than the one on the stage: then the first of them comes that is open */
    const L = new Set(); for (const q of P.finds(text).map(P.read)) if (q && q.id === St.s.uid) for (const k of P.left(q)) L.add(k); const now = St.s.animal, k = !L.size || L.has(now) ? now : [...L].find(q => St.has(q)) || now, o = St.pass(k); if (!o) { UI.note(T('gxYes') + ' · ' + list([...L]), 4200); return; } St.s.animal = k; const c = worn(k); St.gx(k, c); St.save(); UI.stack.slice().forEach(e => UI.shut(e)); if (TT.Net && TT.Net.on) TT.Net.redress(); const S = lobby(); if (!S) { UI.note(T('gxYes'), 3600); return; }
    if (S.peek) S.peek = ''; if (!S.isRoom) { S.refresh(); S.el.classList.add('away', 'solo'); S.zoom = .55; S.mid = 1; await S.pick(k, c); await Promise.race([S.shine(), TT.wait(15000)]); S.mid = 0; if (S.gone) return; S.zoom = 0; S.el.classList.remove('away', 'solo'); } else { await TT.wait(4200); if (S.gone || !N0()) return; }
    UI.sheet({ cls: 'gx.gxyes', title: T('gxYes'), body: [TT.starCard(o, k), h('button.btn.gxb', { tap: e => UI.shut(e.currentTarget.closest('.veil')) }, h('b', T('gxDone')))] });
  };
  /* light around the animal that has just put the coat on: rings on the ground, two threads of sparks that climb round it, shooting stars, the wings */
  const Lobby = TT.Lobby; Lobby.prototype.shine = function (few, who) { const r = who || this.cur; if (!r) return null; if (!this.isRoom) { r.st8 = 'happy'; r.t = 0; } const q = this.glow = { r, t: 0, n: 0, few: few ? 1 : 0 }, end = new Promise(ok => { q.end = ok; }); TT.snd('stars', { v: few ? .55 : 1 }); if (!few) TT.buzz([16, 60, 24]); if (TT.Snd && !few) TT.Snd.voice(r.kind, 'happy', {}); return end; };
  Lobby.prototype.glimmer = function (dt) {
    const q = this.glow, V = G.V; if (!q) return; const a = q.r.actor, was = q.t; q.t += dt; if (q.r.gone || !a.star || q.t > (q.few ? 1.2 : 4.2)) { this.glow = null; q.end(); return; } const at = t => was < t && q.t >= t || !was && !t, x = a.wx, y = a.wy, z = a.wz, C = c => a.star.hue.light(c);
    if (at(0)) { a.star.again(); a.star.spread(q.few ? 1.4 : 4); } for (const t of q.few ? [.02] : [.02, .34, .72]) if (at(t)) V.puffs.add({ x, y: y + .03, z, s: [.3, q.few ? 2.6 : 3.8], c: C([.62, .66, 1.5]), a: .8, life: .95, i: 1, len: -1, add: 1, pow: .7 }); if (V.dusk && !q.few) for (const t of [.5, 1.1, 1.5]) if (at(t)) V.dusk.star();
    if (q.t > 3) return; const n = Math.floor(q.t * 70 * (V.q ? V.q.fx : 1)); for (; q.n < n; q.n++) { const u = q.n / 70 % 1.5 / 1.5, w = u * 9 + (q.n & 1) * PI, d = .62 - .26 * u; V.puffs.add({ x: x + Math.cos(w) * d, y: y + .05 + u * 1.5, z: z + Math.sin(w) * d, vy: .25, vx: TT.rr(-.1, .1), vz: TT.rr(-.1, .1), s: [.05 + R() * .05, .01], c: C(q.n % 3 ? [.75, .85, 1.9] : [1.9, 1.5, .7]), a: 1, life: .55 + R() * .5, i: 2, rot: R() * PI, vr: 2, add: 1 }); }
  };
  /* ---- in a room with the author one can ask at once. On the author's phone a card comes up (not in a race: then it waits until the author is back in the room), and yes sends the permit straight back. The author picks: only the animal it was asked with, or all of them */
  let asking = 0, open = null; const waits = [], N0 = () => TT.Net && TT.Net.on && TT.Net.room;
  TT.starNext = () => {
    if (open || !waits.length || !N0() || !(G.scene && G.scene.isRoom)) return; const N = TT.Net, q = waits[0], here = () => { const p = N0() && N.room.p[q.a]; return p && p.on && p.name === q.name; }, end = () => { if (open !== el) return; open = null; waits.shift(); TT.starNext(); }, bt = (k, c, f) => h('button.btn.' + c, { tap: () => { f(); el.said = 1; UI.shut(el); } }, h('b', T(k))); let one = q.al ? 0 : 1;
    if (!here()) { waits.shift(); return TT.starNext(); } TT.snd('unlock', { v: .7 });
    const el = open = UI.sheet({ cls: 'gx', title: T('gxName'), onshut: () => { /* a race that starts shuts it too; then it comes back afterwards */ if (!el.said && TT.starting) { open = null; return; } end(); }, body: [h('div.gxc', h('div.gxhero', h('div.gxsky', { html: TT.starArt(q.kind) }), UI.face(q.kind, 'd', 'gxf'))), h('div.gxc', h('p.gxh.gxmid.gxwho', T('gxWants', q.name)), UI.seg([[1, T('gxOne', nameOf(q.kind))], [0, T('gxAllB')]], one, v => { one = v; }), h('div.gxrow', bt('gxNop', 'gxb2', () => N.whisper(q.a, { k: 'no' })), bt('gxOk', 'gxb', () => { const x = P.give({ id: q.id, name: q.name, days: 0, kinds: one ? [q.kind] : null }); if (x && N.whisper(q.a, { k: 'yes', x })) UI.note(T('gxGave', q.name, String(P.read(P.find(x)).no).padStart(3, '0')), 4200); })))] });
  };
  TT.starHeard = o => {
    if (o.k === 'ask') { if (!P.owner() || !P.isId(o.id)) return; const was = waits.findIndex(q => q.id === o.id); /* asked again, for something else: the new wish counts */ if (was > (open ? 0 : -1)) { waits[was] = o; return; } if (was >= 0 || waits.length > 5) return; waits.push(o); TT.starNext(); return; }
    if (!asking) return; asking = 0; if (o.k === 'yes') { if (TT.starCome(o.x, 1) !== 'ok') UI.note(T('gxBad'), 4200); return; } UI.note(T('gxNay'), 4200); const e = document.querySelector('.gx .gxlow .gxsay'); if (e) e.textContent = '';
  };
  /* the link in the address: at the start (99-main.js), or when it is opened while the game is there already */
  TT.starLink = () => { const m = /#star=([\w.-]+)/.exec(location.hash); if (!m) return false; history.replaceState(null, '', location.pathname + location.search); if (m[1] === 'me') { if (St.pass()) TT.starOn(); } else TT.starCome(m[1]); return true; };
  /* ---- taken back. The author puts a signed text into the folder out on this site (tails/out/README.md). A phone looks there for what belongs to its own permits and, in a room, to those of the others: at the start, when the page is looked at again, and every ten minutes. In a room the phones also tell each other (Net.ended in 70-net.js) */
  const seen = {}, MIN10 = 6e5, soon = f => { if (lobby() && !UI.stack.length && !TT.starting) f(); else setTimeout(() => soon(f), 1200); };
  /* what the player reads, and the animal changes back to the coat it had before */
  const lost = (had, k) => { const L = had.filter(q => !St.pass(q)), t = k || (St.can().length ? T('gxOut1', list(L)) : T('gxOut')); if (!L.length) return; if (TT.Net && TT.Net.on) TT.Net.redress(); soon(() => { const S = lobby(); UI.note(t, 6500); if (S.isRoom) S.refresh(); else { S.pick(St.s.animal, St.coat(St.s.animal)); S.refresh(); } }); };
  const dressed = () => TT.KINDLIST.filter(k => TT.isGx(St.s.coat[k]) && St.pass(k));
  TT.starEnded = x => { const had = dressed(), o = P.learn(x); if (o && o.id === St.s.uid) { lost(had); St.tidy(); } return o; };
  const told2 = x => { if (TT.starEnded(x) && TT.Net && TT.Net.on) TT.Net.ended(x); };
  const look = async id => { const t = Date.now(); if (seen[id] && t - seen[id] < MIN10 && t >= seen[id]) return; seen[id] = t; for (let n = 1; n < 50; n++) { let s = ''; try { const r = await fetch('out/' + id + (n > 1 ? '-' + n : '') + '.txt?t=' + Math.floor(t / 6e4), { cache: 'no-store' }); if (!r.ok) return; s = await r.text(); } catch (e) { return; } for (const x of s.match(/[\w-]{103}/g) || []) told2(x); } };
  const due = () => { if (document.hidden) return; const L = new Set(), r = N0(); if (St.s.star && !P.owner()) L.add(St.s.uid); if (r) for (const p of r.p) { const o = p && TT.isGx(p.coat) ? P.read(p.star) : null; if (o && o.id !== St.s.uid) L.add(o.id); } for (const id of L) look(id); };
  TT.starWatch = () => { const had = TT.KINDLIST.filter(k => TT.isGx(St.s.coat[k])); if (St.s.star && St.tidy()) lost(had, T('gxOver')); due(); setInterval(due, 6e4); document.addEventListener('visibilitychange', due); addEventListener('storage', e => { /* taken back on the author's page in another window */ if (e.key === 'mh_tl_outs') for (const x of (e.newValue || '').match(/[\w-]{103}/g) || []) told2(x); }); };
  addEventListener('hashchange', () => { if (document.documentElement.classList.contains('up')) TT.starLink(); });
})();
