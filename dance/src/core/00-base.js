/* The shared name DN, words in two languages, small maths. Runs in the page and in Node (tests). */
(function (g) {
  'use strict';
  const DN = g.DN = g.DN || {};
  DN.clamp = (v, a, b) => v < a ? a : v > b ? b : v; DN.lerp = (a, b, k) => a + (b - a) * k; DN.smooth = k => { k = DN.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* repeatable random numbers: const r = DN.rng('any text or number'); r() -> 0..1, r.int(n) -> 0..n-1, r.pick(list) */
  DN.rng = seed => { let a = 2166136261; for (const c of String(seed)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; r.int = n => Math.floor(r() * n); r.pick = l => l[r.int(l.length)]; return r; };
  /* words: each file adds its own with DN.words({ zh: { key: '…{0}…' }, en: { key: '…{0}…' } }); DN.T('key', a, b) reads them in the language of the page */
  const W = { zh: {}, en: {} }; DN.lang = 'en'; DN.WORDS = W;
  DN.words = o => { for (const l of ['zh', 'en']) for (const k in o[l]) { if (k in W[l] && W[l][k] !== o[l][k]) console.warn('word twice', l, k); W[l][k] = o[l][k]; } };
  DN.T = (k, ...a) => { const s = W[DN.lang][k]; if (s === undefined) { console.warn('no word', DN.lang, k); return k; } return typeof s === 'string' ? s.replace(/\{(\d)\}/g, (m, i) => a[i]) : s; };
  DN.name = o => o ? o[DN.lang] : '';       // for things that carry { zh, en }
  /* tiny event list: const off = DN.on('name', fn); DN.emit('name', data) */
  const E = {}; DN.on = (n, f) => { (E[n] = E[n] || new Set()).add(f); return () => E[n].delete(f); }; DN.emit = (n, d) => { if (E[n]) for (const f of [...E[n]]) f(d); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
