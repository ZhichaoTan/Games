/* What is remembered between visits, in one entry; a copy of it as text for another phone. Name, avatar and language are shared by all games of the site.
   Other parts keep their own things in it: a file in src/core says DN.SAVE.name = { fresh() -> value, clean(v) -> value of the right kind }, then it is DN.Store.s.name.
   DN.Store.s = { dancer, look: { <dancer>: { fit: outfit, hair: '#…', …, acc: [ids] } }, own: { 'd:<dancer>', 'c:<part>:<colour>', 'a:<accessory>', 's:<scene>': 1 }, coins, best: { 'song:mode:lv': { score, grade, acc, best, full, all } }, stars: { stage: bits }, sel, opts, seen, plays, off } */
(function () {
  'use strict';
  const KEY = 'mh_dn_save', GR = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'], HEX = /^#[0-9a-f]{6}$/i, ID = /^[\w:#.-]{1,60}$/;
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const SAVE = DN.SAVE || {}, fresh = () => { const s = base(); for (const k in SAVE) s[k] = SAVE[k].fresh(); return s; }, base = () => ({ v: 1, dancer: '', look: {}, own: {}, coins: 200, best: {}, stars: {}, off: 0, cal: 0, plays: 0, sel: { song: '', mode: 'classic', lv: 0, bots: 2, skill: 1, scene: '', ex: {} }, opts: { music: .8, sfx: .8, q: -1, buzz: 1, keys: 1, side: 1, speed: 1, size: 1, eco: 0, cam: 0 }, seen: {} });
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, int = (v, d, a, b) => Math.round(num(v, d, a, b)), str = v => typeof v === 'string' && ID.test(v) ? v : '';
  const fit = (v, f, max = 4000) => { const q = {}; v = obj(v); let n = 0; for (const k of Object.keys(v)) { if (!ID.test(k) || k === '__proto__' || ++n > max) continue; const x = f(v[k], k); if (x !== undefined) q[k] = x; } return q; };
  /* anything of the wrong kind is left out */
  const clean = o => { o = obj(o); const S = fresh(), se = obj(o.sel), op = obj(o.opts);
    S.dancer = str(o.dancer); S.coins = int(o.coins, 0, 0, 1e7); S.plays = int(o.plays, 0, 0, 1e9); S.off = num(o.off, 0, -.6, .6); S.cal = o.cal ? 1 : 0; S.own = fit(o.own, v => v ? 1 : undefined); S.seen = fit(o.seen, v => v ? 1 : undefined); S.stars = fit(o.stars, v => Number.isInteger(v) && v > 0 && v < 8 ? v : undefined);
    S.look = fit(o.look, l => { const q = {}; l = obj(l); if (str(l.fit)) q.fit = l.fit; for (const p of ['hair', 'top', 'bottom', 'shoes', 'eyes']) if (typeof l[p] === 'string' && HEX.test(l[p])) q[p] = l[p]; q.acc = (Array.isArray(l.acc) ? l.acc : []).filter(str).slice(0, 12); return q; });
    S.best = fit(o.best, b => { b = obj(b); return typeof b.score === 'number' && isFinite(b.score) && b.score >= 0 ? { score: Math.floor(b.score), grade: GR.includes(b.grade) ? b.grade : 'D', acc: num(b.acc, 0, 0, 1), best: int(b.best, 0, 0, 1e5), full: b.full ? 1 : 0, all: b.all ? 1 : 0 } : undefined; });
    S.sel = { song: str(se.song), mode: ['classic', 'fall', 'bubble', 'star'].includes(se.mode) ? se.mode : 'classic', lv: int(se.lv, 0, 0, 2), bots: int(se.bots, 2, 0, 5), skill: int(se.skill, 1, 0, 5), scene: str(se.scene), ex: fit(se.ex, v => Number.isInteger(v) && v > 0 && v < 10 ? v : undefined, 30) };
    S.opts = { music: num(op.music, .8, 0, 1), sfx: num(op.sfx, .8, 0, 1), q: int(op.q, -1, -1, 2), buzz: op.buzz === 0 ? 0 : 1, keys: op.keys === 0 ? 0 : 1, side: op.side === 0 ? 0 : 1, speed: num(op.speed, 1, .5, 3), size: int(op.size, 1, 0, 2), eco: op.eco ? 1 : 0, cam: op.cam ? 1 : 0 }; for (const k in SAVE) try { S[k] = SAVE[k].clean(o[k] === undefined ? S[k] : o[k]); } catch (e) { S[k] = SAVE[k].fresh(); } return S; };
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  let S = clean(get(KEY, null) || fresh()), tm = 0;
  const St = DN.Store = { get s() { return S; }, GR, clean, save() { clearTimeout(tm); tm = setTimeout(St.now, 60); }, now() { clearTimeout(tm); set(KEY, S); },
    get name() { const n = get('mh_name', ''); return typeof n === 'string' ? n.slice(0, 10) : ''; }, set name(n) { set('mh_name', String(n || '').trim().slice(0, 10)); },
    get av() { const a = get('mh_av', -1); return Number.isInteger(a) && a >= 0 && a < 64 ? a : -1; }, set av(a) { set('mh_av', a); }, setLang(l) { set('mh_lang', l); },
    key: (song, mode, lv) => song + ':' + mode + ':' + lv, best(song, mode, lv) { return S.best[St.key(song, mode, lv)] || null; },
    /* keeps a result if it is better; -> { score: new record?, grade: better grade?, was } */
    record(song, mode, lv, r) { const k = St.key(song, mode, lv), was = S.best[k] || null, sc = Math.floor(r.score || 0); const o = { score: sc > (was ? was.score : 0), grade: !was || GR.indexOf(r.grade) > GR.indexOf(was.grade), was }; S.best[k] = was ? { score: Math.max(sc, was.score), grade: o.grade ? r.grade : was.grade, acc: Math.max(r.acc || 0, was.acc), best: Math.max(r.best || 0, was.best), full: r.full || was.full ? 1 : 0, all: r.all || was.all ? 1 : 0 } : { score: sc, grade: r.grade || 'D', acc: r.acc || 0, best: r.best || 0, full: r.full ? 1 : 0, all: r.all ? 1 : 0 }; St.save(); return o; },
    coins(n) { S.coins = Math.max(0, S.coins + Math.round(n)); St.save(); DN.emit('coins', S.coins); }, has: k => !!S.own[k], give(k) { S.own[k] = 1; St.save(); }, buy(k, cost) { if (S.own[k]) return true; if (S.coins < cost) return false; S.own[k] = 1; St.coins(-cost); return true; },
    star: id => S.stars[id] || 0, starN(id) { let n = 0, v = S.stars[id] || 0; for (; v; v &= v - 1) n++; return n; }, starAll() { let n = 0; for (const k in S.stars) n += St.starN(k); return n; },
    code() { const s = unescape(encodeURIComponent(JSON.stringify(S))); return 'NEON-' + btoa(s).replace(/=+$/, '') + '-' + hash(s); },
    load(t) { const o = read(t); if (!o) return false; const off = S.off, cal = S.cal; S = clean(o); if (cal) { S.off = off; S.cal = cal; } St.now(); DN.emit('coins', S.coins); return true; } };
  /* the text back into what it was, or null */
  const read = t => { const m = /NEON-([A-Za-z0-9+/]+)-([a-z0-9]+)/.exec(String(t).replace(/\s+/g, '')); if (!m) return null; try { const s = atob(m[1]); if (hash(s) !== m[2]) return null; const o = JSON.parse(decodeURIComponent(escape(s))); return o && o.v ? o : null; } catch (e) { return null; } }; St.load.test = t => !!read(t);
  addEventListener('pagehide', St.now); document.addEventListener('visibilitychange', () => { if (document.hidden) St.now(); });
  DN.lang = globalThis.DNLANG || 'en';
})();
