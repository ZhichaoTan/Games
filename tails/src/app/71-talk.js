/* Talking with friends: the panel with everything that was said and what happened, short phrases, a field to type in. It is the same in the room and on the page of results.
   What is said goes through 70-net.js (N.say, N.log), the words over the animals' heads are drawn by the room. Here is also what keeps a field above the keyboard of a phone. */
(function () {
  'use strict';
  const { clamp } = TT, T = TT.T, UI = TT.UI, G = TT.G, N = TT.Net, h = TT.h, I = TT.icon, K = TT.Talk = { el: null, n: 0, on: new Set() }, root = document.documentElement, now = () => performance.now();
  I.talk = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 3.200c5.300 0 9.500 3.400 9.500 7.800s-4.200 7.800-9.500 7.800c-.9 0-1.800-.1-2.600-.3-1.300 1.200-3 2-4.900 2.200-.5 0-.8-.5-.5-.9.7-1 1.100-2 1.200-3.100C3.500 15.300 2.500 13.300 2.500 11c0-4.400 4.200-7.800 9.500-7.800zM7.800 12.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zm4.200 0a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zm4.200 0a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z"/></svg>';
  I.send = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3.400 4.300c-.3-1 .7-1.900 1.700-1.400l15.600 7.900c1 .5 1 1.900 0 2.400L5.100 21.100c-1 .5-2-.4-1.700-1.400L5.500 13.300 13 12 5.500 10.700z"/></svg>';
  /* ---- the keyboard of a phone lies over the page. Nothing else may move because of it: the page keeps its size, sheets and the panel stand above the keys (--kb) */
  const typing = () => { const a = document.activeElement; return !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT' && a.type !== 'range') && !a.readOnly; }, vv = window.visualViewport;
  let full = 0; const keys = () => {
    const ui = UI.$('#ui'); if (!ui || !G.cv) return; if (typing() && TT.In.touch) { if (!full) { full = G.h || innerHeight; ui.style.height = G.cv.style.height = full + 'px'; } const k = vv ? clamp(full - vv.height - vv.offsetTop, 0, full * .7) : 0; root.style.setProperty('--kb', (k > 60 ? k : 0).toFixed(0) + 'px'); root.classList.toggle('keys', k > 60); if (K.el) K.end(); for (const f of K.on) f(); return; }
    if (!full) return; full = 0; ui.style.height = G.cv.style.height = ''; root.style.removeProperty('--kb'); root.classList.remove('keys'); if (scrollY || scrollX) scrollTo(0, 0); G.fit(); if (K.el) K.end(); for (const f of K.on) f();
  };
  addEventListener('focusin', () => setTimeout(keys, 0)); addEventListener('focusout', () => setTimeout(keys, 90)); if (vv) { vv.addEventListener('resize', keys); vv.addEventListener('scroll', keys); }
  /* ---- one line in words. a = what goes with it, already looked at by 70-net.js, but a map or a level may still be unknown here */
  const map = w => typeof w === 'string' && (w.startsWith('f:') ? w === 'f:*' || TT.FLATP.includes(w.slice(2)) : TT.track(w)) ? w.startsWith('f:') ? N.what(w)[0] : N.what(w).reverse().join(' · ') : '', word = (k, d) => Object.prototype.hasOwnProperty.call(T.D, k) ? T(k) : d === undefined ? '' : d;
  K.words = l => {
    const a = l.a || [], n = l.n, w = l.w; if (!w) return l.q !== undefined ? word('q' + l.q) : l.x;
    if (w === 'track') return T('sy_track', n, map(a[0])); if (w === 'drawn') return T('sy_drawn', n, map(a[0])); if (w === 'view') return T('sy_view', n, T(a[0] ? 'flatS2' : 'view3')); if (w === 'level') return T('sy_level', n, word('lv' + a[0])); if (w === 'speed') return T('sy_speed', n, word('sp' + a[0])); if (w === 'rule') return T('sy_rule', n, word('mode_' + a[0])); if (w === 'sw') return T(a[1] ? 'sy_sw1' : 'sy_sw0', n, word('sw_' + a[0])); if (w === 'next') return T('sy_next', n, word('nx_' + a[0]));
    if (w === 'free' || w === 'open') return T('sy_' + w + (a[0] ? 1 : 0), n); if (w === 'ball') return T(a[1] ? 'sy_ballR' : 'sy_ball', n, a[0]); if (w === 'rps') { const d = (a[1] - a[0] + 3) % 3; return T('sy_rps', n, word('rps' + a[0]), String(a[2] || ''), word('rps' + a[1]), d === 0 ? T('rpsTie') : T('rpsWin', d === 1 ? n : String(a[2] || ''))); } return T('sy_' + w, n, a[0]);
  };
  const row = (l, was) => { if (l.w) return h('p.tls', K.words(l)); const me = l.s === N.seat, go = was && !was.w && was.s === l.s && was.n === l.n; return h('div.tl' + (me ? '.me' : '') + (go ? '.go' : ''), go || me ? null : UI.face(l.k, l.c), h('div', go || me ? null : h('b', l.n), h('span', K.words(l)))); };
  K.end = () => { const e = K.el && K.el.log; if (e) e.scrollTop = e.scrollHeight; };
  const fill = () => { const e = K.el; if (!e) return; const L = N.log, kids = L.map((l, i) => row(l, L[i - 1])); e.log.replaceChildren(...(kids.length ? kids : [h('p.tls', T('tkNone'))])); K.end(); };
  /* at most five lines in five seconds, the host does not take more */
  let last = []; const say = (x, q) => { if (!N.ready()) { UI.note(T('again1'), 1500); return false; } last = last.filter(t => now() - t < 5000); if (last.length > 4) { UI.note(T('tkFast'), 1500); return false; } last.push(now()); N.say(x, q); return true; };
  let draft = ''; K.shut = () => { const e = K.el; if (!e) return; K.el = null; draft = e.box.value; if (document.activeElement && e.contains(document.activeElement)) document.activeElement.blur(); e.classList.remove('on'); setTimeout(() => e.remove(), 240); busy(''); for (const f of K.on) f(); };
  let bz = ''; const busy = v => { if (v === bz) return; bz = v; if (N.on) N.do('busy', { x: v }); };
  /* opens the panel over the lower part of the page. keys: the cursor goes into the field at once */
  K.open = keysToo => {
    if (K.el) { K.shut(); return; } if (!N.on || !N.room) return; K.n = 0; const box = h('input.inp', { type: 'text', maxlength: '60', autocomplete: 'off', enterkeyhint: 'send', placeholder: T('tkHint'), 'aria-label': T('tkHint'), on: { keydown: e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); } }, input: () => { go.disabled = !box.value.trim(); busy(box.value.trim() ? 'talk' : ''); }, blur: () => { if (!box.value.trim()) busy(''); } } });
    const send = () => { const v = box.value.trim(); if (!v || !say(v)) return; box.value = ''; go.disabled = true; busy(''); }, go = h('button.tgo', { disabled: true, 'aria-label': T('tkSend'), html: I.send, on: { pointerdown: e => e.preventDefault(), click: send } });
    const el = K.el = h('div.tray.talk', { role: 'dialog', 'aria-label': T('rmTalk') }, h('div.trh', h('h3', T('rmTalk')), h('button.ib.trx', { 'aria-label': T('close'), html: I.x, tap: K.shut })), h('div.tlog', { role: 'log' }), h('div.tqs', Array.from({ length: N.QUICK }, (_, i) => h('button', { on: { pointerdown: e => { if (typing()) e.preventDefault(); }, click: () => say(null, i) } }, T('q' + i)))), h('div.tin', box, go));
    el.log = el.children[1]; el.box = box; box.value = draft; go.disabled = !draft.trim(); UI.$('#ui').append(el); fill(); requestAnimationFrame(() => { el.classList.add('on'); K.end(); }); if (keysToo || !TT.In.touch) box.focus({ preventScroll: true }); for (const f of K.on) f(); return el;
  };
  /* the button that opens it, with the number of lines that have not been seen */
  K.dot = b => { const f = () => { if (!b.isConnected && b.was) { K.on.delete(f); return; } b.was = b.isConnected; let e = b.querySelector('em'); if (!K.n) { if (e) e.remove(); return; } if (!e) { e = h('em'); b.append(e); } e.textContent = K.n > 9 ? '9+' : String(K.n); }; K.on.add(f); f(); return b; };
  /* somebody has said something while one looks at another page: one line at the top for a moment */
  let top = null; const strip = l => { if (top) top.remove(); const e = top = h('button#sayl', { on: { click: () => { e.remove(); if (!K.el) K.open(); } } }, UI.face(l.k, l.c), h('b', l.n), h('span', K.words(l))); UI.$('#ui').append(e); requestAnimationFrame(() => e.classList.add('on')); setTimeout(() => { e.classList.remove('on'); setTimeout(() => e.remove(), 260); }, 3600); };
  let heard = 0; N.onsaid = l => {
    if (K.el) { const L = N.log, e = K.el.log, up = e.scrollHeight - e.scrollTop - e.clientHeight > 70; if (l && L[L.length - 1] === l && L.length > 1 && l.i !== heard) { e.append(row(l, L[L.length - 2])); while (e.children.length > 90) e.firstChild.remove(); if (!up || l.s === N.seat) K.end(); } else fill(); } if (!l) return; const fresh = l.i !== heard, sc = G.scene, mine = l.s === N.seat; heard = l.i;
    if (sc && sc.isRoom && sc.heard) sc.heard(l, fresh); if (l.w || !fresh || mine) return; if (!K.el) { K.n++; for (const f of K.on) f(); if (sc && (sc.isRoom ? UI.stack.length : sc.box)) strip(l); } if (sc && (sc.isRoom || sc.box)) TT.snd('pop', { v: .5 });
  };
  /* a panel of a room that one has left goes too */
  K.gone = () => { if (K.el) K.shut(); draft = ''; K.n = 0; if (top) top.remove(); };
})();
