/* What is remembered between visits: animals, coats, clothes, results, settings. Everything sits in one entry, with a copy of it as text for another phone. */
(function () {
  'use strict';
  const KEY = 'mh_tl_save', FREE = ['pig', 'shiba', 'corgi', 'cat'];
  /* what brings the others: rosettes won */
  TT.FRIENDS = { bunny: 3, lamb: 7, redpanda: 12, capybara: 18 };
  /* clothes: place on the body and price in snacks */
  TT.WEAR = { strawhat: ['hat', 60], bow: ['hat', 60], party: ['hat', 90], wreath: ['hat', 120], santa: ['hat', 120], yuzu: ['hat', 160], crownhat: ['hat', 400], bell: ['neck', 60], scarf: ['neck', 90], bandana: ['neck', 90], shades: ['face', 150], pack: ['back', 180], cape: ['back', 260] };
  TT.COATP = { a: 0, b: 120, c: 200 };
  const fresh = () => ({ v: 1, animal: 'pig', coat: {}, wear: {}, own: {}, snacks: 0, medals: {}, best: {}, far: {}, level: 1, met: {}, itm: {}, taught: 0, races: 0, last: '', opts: { ctl: '', sense: 1, sfx: .9, music: .6, buzz: 1, q: -1 } });
  /* what was stored, or came as a code, in the shape that is expected: anything of the wrong kind is left out */
  const clean = o => {
    const F = fresh(), num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, fit = (v, ok) => { const q = {}; v = obj(v); for (const k in v) if (ok(v[k], k)) q[k] = v[k]; return q; }, n = v => typeof v === 'number' && isFinite(v) && v >= 0;
    const S = Object.assign(F, o), D = fresh(); S.animal = TT.ANIMALS[S.animal] ? S.animal : D.animal; S.coat = fit(S.coat, (v, k) => TT.ANIMALS[k] && v in TT.COATP); S.wear = fit(S.wear, (v, k) => TT.ANIMALS[k] && v && typeof v === 'object'); for (const k in S.wear) S.wear[k] = fit(S.wear[k], v => !!TT.WEAR[v]); S.own = fit(S.own, () => true); S.snacks = Math.floor(num(S.snacks, 0, 0, 1e7)); S.medals = fit(S.medals, v => v === 1 || v === 2 || v === 3); S.best = fit(S.best, n); S.far = fit(S.far, n); S.level = Math.round(num(S.level, 1, 0, 2)); S.met = fit(S.met, () => true); S.itm = fit(S.itm, (v, k) => n(v) && TT.ITEMS.includes(k)); S.races = num(S.races, 0, 0, 1e9); S.last = typeof S.last === 'string' ? S.last.slice(0, 20) : '';
    const q = Object.assign(D.opts, obj(o.opts)); q.ctl = q.ctl === 'tilt' || q.ctl === 'touch' ? q.ctl : ''; q.sense = num(q.sense, 1, .6, 1.6); q.sfx = num(q.sfx, .9, 0, 1); q.music = num(q.music, .6, 0, 1); q.q = Math.round(num(q.q, -1, -1, 3)); S.opts = q; return S;
  };
  let S = fresh(); try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v) S = clean(o); } catch (e) {}
  let tm = 0; const St = TT.Store = {
    get s() { return S; }, save() { clearTimeout(tm); tm = setTimeout(St.now, 60); }, now() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} },
    ghost(id, v) { const k = 'mh_tl_ghost_' + id; try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; },
    /* rosettes: 3 for a first place, 2 for a second, 1 for a third, for each track on each level the best one counts */
    medal(track, lv) { return S.medals[track + ':' + lv] || 0; }, bestMedal(track) { return Math.max(0, 1, 2) && [0, 1, 2].reduce((a, l) => Math.max(a, St.medal(track, l)), 0); },
    rosettes() { let n = 0; for (const k in S.medals) n += S.medals[k]; return n; },
    has(kind) { return FREE.includes(kind) || St.rosettes() >= TT.FRIENDS[kind] || !!TT.cheat; }, coat(kind) { return S.coat[kind] || 'a'; }, wear(kind) { return S.wear[kind] || (S.wear[kind] = {}); }, owns(k) { return !!S.own[k] || !!TT.cheat; },
    /* a track is open when the one before it in its cup has been finished in the top three (on any level); the first of every cup is open */
    open(id) { const i = TT.TRACKS.findIndex(t => t.id === id); return i % 3 === 0 || St.bestMedal(TT.TRACKS[i - 1].id) > 0 || !!TT.cheat; },
    cup(cup, lv) { const L = TT.TRACKS.filter(t => t.world === cup).map(t => St.medal(t.id, lv)); return L.every(x => x > 0) ? Math.min(...L) : 0; },
    code() { const s = unescape(encodeURIComponent(JSON.stringify(S))); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 'TAILS-' + btoa(s).replace(/=+$/, '') + '-' + h.toString(36); },
    load(t) { const m = /TAILS-([A-Za-z0-9+/]+)-([a-z0-9]+)/.exec(String(t).replace(/\s+/g, '')); if (!m) return false; try { const s = atob(m[1]); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; if (h.toString(36) !== m[2]) return false; const o = JSON.parse(decodeURIComponent(escape(s))); if (!o.v) return false; const ctl = S.opts.ctl; S = clean(o); S.opts.ctl = ctl; St.now(); return true; } catch (e) { return false; } },
  };
  addEventListener('pagehide', () => St.now()); document.addEventListener('visibilitychange', () => { if (document.hidden) St.now(); });
})();
