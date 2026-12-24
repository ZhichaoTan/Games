/* What is remembered between visits: animals, coats, clothes, results, settings. Everything sits in one entry, with a copy of it as text for another phone. */
(function () {
  'use strict';
  const KEY = 'mh_tl_save', FREE = ['pig', 'shiba', 'corgi', 'cat', 'croc', 'elephant', 'koala', 'hamster'];
  /* what brings the others: rosettes won */
  TT.FRIENDS = { bunny: 3, fox: 5, lamb: 7, duckling: 9, redpanda: 12, hedgehog: 15, capybara: 18, panda: 21, otter: 25, penguin: 29, deer: 33, tiger: 38 };
  /* and those that come with stars from the map of stages */
  TT.STARF = { kangaroo: 3, squirrel: 6, calf: 10 };
  TT.COATP = { a: 0, b: 120, c: 200 };
  const fresh = () => ({ v: 1, animal: 'pig', coat: {}, wear: {}, own: {}, snacks: 0, medals: {}, best: {}, far: {}, level: 1, met: {}, itm: {}, taught: 0, speed: 1, sw: {}, mode: '', paws: {}, bond: {}, trail: '', tasks: [], day: { d: '', done: 0, n: 0 }, sks: {}, flat: { look: 'roll', sp: 1, best: {} }, stars: {}, fails: {}, rate: 1, auto: 1, skl: {}, races: 0, last: '', opts: { ctl: '', sense: 1, sfx: .9, music: .6, buzz: 1, q: -1, eco: 0 } });
  /* what was stored, or came as a code, in the shape that is expected: anything of the wrong kind is left out */
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k); TT.SWITCHES = ['party', 'power', 'moon', 'giant', 'slick', 'mirror', 'fog', 'plain']; TT.MODES = ['', 'out', 'crown', 'snack', 'team', 'potato', 'boss', 'chase', 'endless'];
  /* small tasks: how many (easier and harder), snacks for doing it */
  TT.TASKS = { snack: [[60, 40], [120, 70]], trick: [[4, 40], [8, 70]], skill: [[4, 40], [9, 70]], near: [[6, 40], [14, 70]], win: [[1, 50], [3, 100]], top: [[2, 40], [5, 80]], hit: [[3, 50], [8, 90]], dash: [[8, 40], [20, 70]], coin: [[2, 60], [4, 100]], clean: [[1, 60], [2, 100]], out: [[1, 50], [2, 80]], crown: [[20, 60], [45, 100]], fast: [[1, 50], [3, 90]], kinds: [[2, 50], [4, 90]], hoop: [[4, 50], [9, 80]], far: [[500, 60], [900, 100]], mix: [[1, 50], [3, 80]], stage: [[2, 60], [4, 100]], star: [[4, 60], [8, 100]], gold: [[2, 50], [5, 90]], ride: [[3, 50], [7, 80]], drift: [[8, 40], [20, 70]], team: [[1, 50], [2, 80]], boss: [[1, 60], [2, 100]], flat: [[400, 50], [700, 90]], fgiant: [[1, 60], [2, 100]] };
  const clean = o => {
    const F = fresh(), num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, fit = (v, ok) => { const q = {}; v = obj(v); for (const k in v) if (ok(v[k], k)) q[k] = v[k]; return q; }, n = v => typeof v === 'number' && isFinite(v) && v >= 0;
    const S = Object.assign(F, o), D = fresh(); S.animal = TT.ANIMALS[S.animal] ? S.animal : D.animal; S.coat = fit(S.coat, (v, k) => TT.ANIMALS[k] && v in TT.COATP); S.wear = fit(S.wear, (v, k) => TT.ANIMALS[k] && v && typeof v === 'object'); for (const k in S.wear) S.wear[k] = fit(S.wear[k], (v, p) => TT.wearFor(k, v) && TT.WEAR[v][0] === p); S.own = fit(S.own, () => true); S.snacks = Math.floor(num(S.snacks, 0, 0, 1e7)); S.medals = fit(S.medals, v => v === 1 || v === 2 || v === 3); S.best = fit(S.best, n); S.far = fit(S.far, n); S.level = Math.round(num(S.level, 1, 0, 5)); S.speed = Math.round(num(S.speed, 1, 0, 4)); if (o.auto === undefined && o.races > 0) { S.auto = 0; S.rate = S.level; } S.auto = S.auto ? 1 : 0; S.rate = num(S.rate, 1, 0, 5); S.stars = fit(S.stars, (v, k) => Number.isInteger(v) && v > 0 && v < 8 && !!TT.stageOf(k)); S.fails = fit(S.fails, (v, k) => n(v) && !!TT.stageOf(k)); S.skl = fit(S.skl, (v, k) => TT.ANIMALS[k] && own(TT.SHARED, v)); S.sw = fit(S.sw, (v, k) => v && TT.SWITCHES.includes(k)); S.mode = TT.MODES.includes(S.mode) ? S.mode : ''; S.paws = fit(S.paws, (v, k) => Number.isInteger(v) && v > 0 && v < 8 && !!TT.track(k)); S.bond = fit(S.bond, (v, k) => n(v) && TT.ANIMALS[k]); S.sks = fit(S.sks, n); { const f = obj(S.flat); S.flat = { look: ['roll', 'run', 'board', 'car'].includes(f.look) ? f.look : 'roll', sp: Math.round(num(f.sp, 1, 0, 3)), best: fit(f.best, (v, k) => n(v) && /^[0-3]$/.test(k)) }; const w = obj(f.day); if (/^\d{4}-\d\d-\d\d$/.test(w.d)) S.flat.day = { d: w.d, m: Math.floor(num(w.m, 0, 0, 1e6)), p: w.p ? 1 : 0 }; } S.trail = own(TT.TRAILS, S.trail) ? S.trail : ''; S.tasks = (Array.isArray(S.tasks) ? S.tasks : []).filter(t => t && TT.TASKS[t.k] && n(t.n) && n(t.to) && n(t.r)).slice(0, 3); S.day = obj(S.day); S.day = { d: typeof S.day.d === 'string' ? S.day.d.slice(0, 10) : '', done: S.day.done ? 1 : 0, n: Math.floor(num(S.day.n, 0, 0, 1e5)) }; S.met = fit(S.met, () => true); S.itm = fit(S.itm, (v, k) => n(v) && TT.ITEMS.includes(k)); S.races = num(S.races, 0, 0, 1e9); S.last = typeof S.last === 'string' ? S.last.slice(0, 20) : '';
    const q = Object.assign(D.opts, obj(o.opts)); q.ctl = q.ctl === 'tilt' || q.ctl === 'touch' ? q.ctl : ''; q.sense = num(q.sense, 1, .6, 1.6); q.sfx = num(q.sfx, .9, 0, 1); q.music = num(q.music, .6, 0, 1); q.q = Math.round(num(q.q, -1, -1, 3)); q.eco = q.eco ? 1 : 0; S.opts = q; return S;
  };
  let S = fresh(); try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v) S = clean(o); } catch (e) {}
  let tm = 0; const St = TT.Store = {
    get s() { return S; }, save() { clearTimeout(tm); tm = setTimeout(St.now, 60); }, now() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} },
    ghost(id, v) { const k = 'mh_tl_ghost_' + id; try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; },
    /* rosettes: 3 for a first place, 2 for a second, 1 for a third, for each track on each level the best one counts */
    medal(track, lv) { return S.medals[track + ':' + lv] || 0; }, bestMedal(track) { return [0, 1, 2, 3, 4, 5].reduce((a, l) => Math.max(a, St.medal(track, l)), 0); },
    rosettes() { let n = 0; for (const k in S.medals) n += S.medals[k]; return n; },
    has(kind) { return FREE.includes(kind) || !!TT.cheat || (TT.STARF[kind] ? St.starN() >= TT.STARF[kind] : St.rosettes() >= TT.FRIENDS[kind]); },
    /* what a locked animal waits for, in words */
    how(kind) { return TT.STARF[kind] ? TT.T('starsAt', TT.STARF[kind]) : TT.T('meetHow', TT.FRIENDS[kind]); },
    /* the map: stars of a stage as bits, how many there are in all or in one place, which places and stages are open */
    star(id) { return S.stars[id] || 0; }, starC(v) { let n = 0; for (; v; v &= v - 1) n++; return n; }, starN(w) { let n = 0; for (const k in S.stars) if (!w || k.startsWith(w + '-')) n += St.starC(S.stars[k]); return n; },
    placeOpen(w) { const m = TT.MAPS.find(q => q.w === w); return TT.hasWorld(w) && (St.starN() >= m.need || !!TT.cheat); }, stageOpen(id) { const s = TT.stageOf(id); return St.placeOpen(s.w) && (s.n === 1 || !!(St.star(s.w + '-' + (s.n - 1)) & 1) || !!TT.cheat); },
    /* the stage to go on with: the first open one that has not been passed, else the first with stars left */
    nextStage() { let b = null; for (const m of TT.MAPS) if (St.placeOpen(m.w)) for (const s of m.list) { const v = St.star(s.id); if (!(v & 1)) { if (St.stageOpen(s.id)) return s; } else if (v < 7 && !b) b = s; } return b || TT.MAPS[0].list[0]; },
    /* the skill an animal takes along: its own (''), or a shared one that is open */
    skill(kind) { const k = S.skl[kind]; return k && (St.starN() >= TT.SHARED[k] || TT.cheat) ? k : ''; },
    /* how good the others are: a fixed level, or one that follows how it went lately */
    lvl() { return S.auto ? Math.round(S.rate * 10) / 10 : S.level; }, rated(place) { S.rate = Math.min(5, Math.max(0, S.rate + ([.35, .15, 0, -.1, -.2, -.3][place - 1] || 0))); }, coat(kind) { return S.coat[kind] || 'a'; }, wear(kind) { return S.wear[kind] || (S.wear[kind] = {}); }, owns(k) { return !!S.own[k] || !!TT.cheat; },
    /* a track is open when the one before it in its cup has been finished in the top three (on any level); the first of every cup is open. The fairground track opens after the second one, the adventure track after the third */
    open(id) { const t = TT.track(id), L = TT.TRACKS.filter(q => q.world === t.world && !q.sp), i = t.sp ? t.sp + 1 : L.indexOf(t); return i === 0 || St.bestMedal(L[i - 1].id) > 0 || !!TT.cheat; },
    /* the best time of a track at a speed */
    bk(id, sp) { return sp === undefined || sp === 1 ? id : id + '@' + sp; },
    paws(id) { let n = 0; if (id) { for (let v = S.paws[id] || 0; v; v &= v - 1) n++; return n; } for (const k in S.paws) n += St.paws(k); return n; },
    bond(k) { const v = S.bond[k] || 0; let l = 0; for (const b of TT.BOND) if (v >= b) l++; return l; }, trail(t) { return !!TT.cheat || !t || St.paws() >= TT.TRAILS[t]; },
    /* may a piece be bought: the second and third set of an animal wait for some friendship */
    wearBond(kind, w) { const q = TT.WEAR[w]; return q[2] ? [0, 3, 4][TT.SETS[kind].findIndex(s => s[0] === q[3])] || 0 : 0; }, canWear(kind, w) { return St.bond(kind) >= St.wearBond(kind, w) || !!TT.cheat; },
    cup(cup, lv) { const L = TT.TRACKS.filter(t => t.world === cup && !t.sp).map(t => St.medal(t.id, lv)); return L.every(x => x > 0) ? Math.min(...L) : 0; },
    code() { const s = unescape(encodeURIComponent(JSON.stringify(S))); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 'TAILS-' + btoa(s).replace(/=+$/, '') + '-' + h.toString(36); },
    load(t) { const m = /TAILS-([A-Za-z0-9+/]+)-([a-z0-9]+)/.exec(String(t).replace(/\s+/g, '')); if (!m) return false; try { const s = atob(m[1]); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; if (h.toString(36) !== m[2]) return false; const o = JSON.parse(decodeURIComponent(escape(s))); if (!o.v) return false; const ctl = S.opts.ctl; S = clean(o); S.opts.ctl = ctl; St.now(); return true; } catch (e) { return false; } },
  };
  addEventListener('pagehide', () => St.now()); document.addEventListener('visibilitychange', () => { if (document.hidden) St.now(); });
})();
