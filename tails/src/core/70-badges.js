/* The album of badges: six pages with eight badges each. Forty of them come in bronze, silver and gold, eight are for one special moment.
   Here is what each one asks for and how it is counted; the pictures and the page are in src/app/39-album.js. */
(function (g) {
  'use strict';
  const TT = g.TT, max = Math.max;
  const n = k => S => (S.cnt && S.cnt[k]) || 0, far = t => S => { let m = 0; for (const k in S.far) if (t(k)) m = max(m, S.far[k]); return Math.floor(m); }, seen = p => S => { let m = 0; for (const k in S.seen || {}) if (k.startsWith(p)) m++; return m; }, full = S => { let m = 0; for (const k in TT.SETS) for (const q of TT.SETS[k]) if (Object.values(q[3]).every(w => S.own[k + '_' + w[0]])) m++; return m; };
  /* k: name (words bd_k, bdD_k), at: what bronze, silver and gold ask for (one number: a moment), get: how far one is (else the counter k), ic: which picture */
  const P = TT.BADGES = [
    { k: 'race', list: [{ k: 'win', at: [1, 15, 60], ic: 'cup1' }, { k: 'top', at: [3, 30, 120], ic: '*ros' }, { k: 'clean', at: [1, 12, 40], ic: 'shades' }, { k: 'back', at: [1, 5, 20], ic: 'rocket' }, { k: 'close', at: [1, 5, 15], ic: 'clock' }, { k: 'fast', at: [1, 15, 50], ic: 'chili' }, { k: 'strong', at: [1, 10, 40], ic: '*tiger' }, { k: 'dist', at: [5000, 40000, 150000], km: 1, ic: 'pack' }] },
    { k: 'move', list: [{ k: 'drift', at: [10, 150, 600], ic: '~drift' }, { k: 'trick', at: [5, 80, 300], ic: 'spring' }, { k: 'near', at: [10, 150, 500], ic: '~dodge' }, { k: 'skill', at: [5, 80, 300], ic: '*skill' }, { k: 'hit', at: [5, 60, 200], ic: 'frisbee' }, { k: 'dash', at: [20, 250, 1000], ic: 'milk' }, { k: 'hoop', at: [5, 60, 200], ic: 'lasso' }, { k: 'ride', at: [3, 40, 150], ic: '~zip' }] },
    { k: 'way', list: [{ k: 'w_out', at: [1, 8, 25], ic: 'nap' }, { k: 'w_crown', at: [1, 8, 25], ic: 'crownhat' }, { k: 'w_snack', at: [1, 8, 25], ic: 'snack_croc' }, { k: 'w_team', at: [1, 8, 25], ic: 'flagred' }, { k: 'w_potato', at: [1, 8, 25], ic: 'potato' }, { k: 'boss', at: [1, 10, 40], ic: 'bosscrown' }, { k: 'chase', at: [400, 900, 1600], m: 1, get: far(k => /^(f:)?chase:/.test(k)), ic: 'pumpkin' }, { k: 'endless', at: [600, 1500, 3000], m: 1, get: far(k => !k.includes(':')), ic: '~hill' }] },
    { k: 'flat', list: [{ k: 'fdist', at: [2000, 20000, 80000], km: 1, ic: 'bounce' }, { k: 'fwin', at: [1, 12, 40], ic: 'flagblue' }, { k: 'fbest', at: [500, 1200, 2500], m: 1, get: far(k => k.startsWith('f:endless:')), ic: '~over' }, { k: 'fgiant', at: [1, 3, 6], get: far(k => k.startsWith('f:boss:')), ic: '*croc' }, { k: 'fday', at: [1, 7, 30], ic: '~list' }, { k: 'fplace', at: [3, 8, 14], get: seen('z:'), ic: 'rainbow' }, { k: 'flook', at: [2, 3, 4], get: seen('l:'), ic: 'board' }, { k: 'fsmash', at: [20, 200, 800], ic: 'drum' }] },
    { k: 'coll', list: [{ k: 'pals', at: [10, 16, 23], get: (S, St) => Object.keys(TT.ANIMALS).filter(k => St.has(k)).length, ic: '*me' }, { k: 'wear', at: [5, 40, 120], get: S => Object.keys(S.own).filter(k => TT.WEAR[k]).length, ic: 'strawhat' }, { k: 'sets', at: [1, 10, 30], get: full, ic: 'bow' }, { k: 'heart', at: [1, 5, 12], get: (S, St) => Object.keys(S.bond).filter(k => St.bond(k) >= 5).length, ic: '~heart' }, { k: 'paws', at: [5, 40, 120], get: (S, St) => St.paws(), ic: 'pawcoin' }, { k: 'stars', at: [10, 80, 192], get: (S, St) => St.starN(), ic: '~star' }, { k: 'ros', at: [10, 60, 200], get: (S, St) => St.rosettes(), ic: '*ros2' }, { k: 'eat', at: [200, 3000, 15000], ic: '*snack' }] },
    { k: 'time', list: [{ k: 'feast', at: [150], ic: 'honey' }, { k: 'pure', at: [1], ic: 'box' }, { k: 'falls', at: [1], ic: 'bubble' }, { k: 'dark', at: [1], ic: '~moon' }, { k: 'pet', at: [20], ic: '~paw' }, { k: 'fete', at: [1], ic: 'party' }, { k: 'photo', at: [1], ic: '~cam' }, { k: 'pal', at: [1], ic: '~pals' }] },
  ];
  /* snacks for bronze, silver, gold; and for a moment */
  TT.BADGEPAY = [30, 80, 200]; TT.BADGEONE = 100;
  const all = TT.BADGELIST = [].concat(...P.map((p, i) => p.list.map(b => Object.assign(b, { pg: i })))), by = {}; for (const b of all) by[b.k] = b;
  TT.badge = k => Object.prototype.hasOwnProperty.call(by, k) ? by[k] : null;
  /* how far somebody is, and what that is worth: 0 nothing, 1 to 3 (a moment: 1) */
  TT.badgeVal = (b, S, St) => (b.get || n(b.k))(S, St); TT.badgeGrade = (b, v) => { let q = 0; for (const a of b.at) if (v >= a) q++; return q; };
  /* days that are celebrated: New Year, the Spring Festival (from the eve to the seventh day), Children's Day, Halloween, Christmas */
  const SPRING = { 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08' };
  TT.feteDay = d => { const y = d.getFullYear(), m = d.getMonth() + 1, q = d.getDate(), s = SPRING[y]; if (m === 1 && q === 1) return 'new'; if (m === 6 && q === 1) return 'kids'; if (m === 10 && q === 31) return 'pumpkin'; if (m === 12 && (q === 24 || q === 25)) return 'xmas'; if (s) { const [a, b] = s.split('-').map(Number), t = (Date.UTC(y, m - 1, q) - Date.UTC(y, a - 1, b)) / 864e5; if (t >= -1 && t <= 6) return 'spring'; } return ''; };
  /* a run is over. q: { flat, m (metres), rule, place (0 = nobody else ran), n, won, low (the last place it was in), lead (seconds before the second), clean, falls, snacks, items, lv, sp, night, pals (friends who ran along), day (goal of the day reached), zones, look, smash, date } */
  TT.badgeRun = (S, q) => {
    const C = S.cnt, add = (k, v) => { C[k] = (C[k] || 0) + (v === undefined ? 1 : v); }, top = q.place > 0 && q.place <= 3 && q.rule !== 'boss', first = q.won && q.rule !== 'boss' && q.rule !== 'team';
    add('dist', Math.max(0, Math.floor(q.m))); add('eat', q.snacks || 0); C.feast = max(C.feast || 0, q.snacks || 0); if (q.place && q.clean) add('clean'); if (q.place && q.sp >= 2) add('fast'); if (first) add('win'); if (top) add('top'); if (top && q.lv >= 2.5) add('strong'); if (q.won && (q.rule === 'out' || q.rule === 'crown' || q.rule === 'snack' || q.rule === 'team' || q.rule === 'potato')) add('w_' + q.rule);
    if (first && q.n > 3 && q.low >= q.n) add('back'); if (first && q.lead > 0 && q.lead < .5 && (!q.rule || q.rule === 'potato')) add('close'); if (first && q.items === 0) add('pure'); if (top && q.falls >= 5) add('falls'); if (top && q.night) add('dark'); if (q.pals > 0) add('pal'); if (TT.feteDay(q.date || new Date())) add('fete');
    if (q.flat) { add('fdist', Math.max(0, Math.floor(q.m))); if (first) add('fwin'); if (q.day) add('fday'); if (q.smash) add('fsmash', q.smash); const Z = S.seen || (S.seen = {}); for (const z of q.zones || []) Z['z:' + z] = 1; if (q.look) Z['l:' + q.look] = 1; }
  };
  /* what is new since the last look: writes the day down and pays. Gives [{ b, g, pay }] */
  TT.badgeCheck = (S, St, day) => {
    const L = []; for (const b of all) { const v = TT.badgeVal(b, S, St), a = S.bdg[b.k] || [], to = TT.badgeGrade(b, v); if (to <= a.length) continue; let pay = 0; const from = a.length; while (a.length < to) { pay += b.at.length === 1 ? TT.BADGEONE : TT.BADGEPAY[a.length]; a.push(day); } S.bdg[b.k] = a; S.snacks += pay; if (!S.bnew.includes(b.k)) S.bnew.push(b.k); L.push({ b, g: to, from, pay }); } return L;
  };
  /* a page is full when every badge on it is there; then a frame for photos opens */
  TT.badgePage = (S, i) => P[i].list.filter(b => (S.bdg[b.k] || []).length).length;
  /* a save from before there was an album: what can still be told from it */
  TT.badgeSeed = S => { const L = Object.values(S.medals); S.cnt = { win: L.filter(v => v === 3).length, top: L.length, dist: S.races * 800 }; };
})(typeof window !== 'undefined' ? window : globalThis);
