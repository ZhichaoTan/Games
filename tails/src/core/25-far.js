/* Runners who are played on another phone. Their phone decides everything about them and sends where they are about 15 times a second;
   here they run on by themselves in between and are drawn towards what comes in. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, damp } = TT, exp = Math.exp, abs = Math.abs, round = Math.round, G = TT.RULES.G, ON = ['road', 'edge', 'mud', 'water', 'ice', 'river'];
  /* what else can be seen of a runner. Times in seconds, they run down on both sides */
  const FL = ['tum', 'spin', 'dashT', 'boost', 'pad', 'hot', 'big', 'shield', 'sleep', 'chicks', 'flat', 'mudT', 'splash', 'safe', 'spinT', 'slip', 'stain', 'leap', 'veil', 'pull', 'tug', 'bees', 'sticky', 'drum', 'sk', 'warm', 'magnet', 'rocket', 'mirror', 'wet', 'peas', 'hold', 'dr', 'board', 'dizzy', 'tiny', 'mole', 'clocked', 'load', 'zip', 'raft', 'fl'], KEEP = { slip: 1, stain: 1, hold: 1, peas: 1, dr: 1, zip: 1, fl: 1 };
  /* one runner as a list of whole numbers. t = the clock of the race */
  TT.packRun = (r, t) => { const a = [r.g, round(t * 1000), round(r.s * 100), round(r.x * 100), round(r.y * 100), round((r.s - r.ps) * 6000), round((r.x - r.px) * 6000), round(r.vy * 100), round(r.st * 100), Math.max(0, ON.indexOf(r.on)) | (r.air ? 8 : 0) | (r.trick ? 16 : 0) | (r.ramp ? 32 : 0), r.snacks]; FL.forEach((k, i) => { if (r[k] > .005) a.push(i, round(Math.min(r[k], 600) * 50)); }); return a; };
  /* takes in such a list. Older news than what is known already is dropped */
  TT.readRun = (race, r, a) => {
    const t = a[1] / 1000, p = r.net; if (!a.every(Number.isFinite) || (p && t <= p.t)) return false; const n = { t, s: a[2] / 100, x: a[3] / 100, y: a[4] / 100, sd: a[5] / 100, xd: a[6] / 100, vy: a[7] / 100, st: clamp(a[8] / 100, -1, 1), air: a[9] & 8 ? 1 : 0, ramp: a[9] & 32 ? 1 : 0 }, late = clamp(race.t - t, 0, .5), was = { tum: r.tum, spin: r.spin };
    if (r.jumpAt) { const j = r.jumpAt, run = j.v * (t - j.t); if (race.t - j.t > 1.2) r.jumpAt = null; else if (abs(n.s - j.was - run) < abs(n.s - j.s - run)) return false; else r.jumpAt = null; }
    r.net = n; r.on = ON[a[9] & 7] || 'road'; if (a[9] & 16) { if (!r.trick) { r.trick = 1; r.trT = 0; } } else r.trick = 0; r.snacks = a[10]; for (const k of FL) if (k !== 'hold') r[k] = 0; for (let i = 11; i + 1 < a.length; i += 2) { const k = FL[a[i]]; if (k && k !== 'hold') r[k] = KEEP[k] ? a[i + 1] / 50 : Math.max(0, a[i + 1] / 50 - late); }
    if (r.tum > 0 && !(was.tum > 0)) r.tumD = Math.max(.4, r.tum); if (r.sk > 0 && !(r.skD >= r.sk)) r.skD = r.sk; if (r.spin > 0 && !(was.spin > 0)) r.spinD = Math.max(.4, r.spin); if (!p || abs(n.s - r.s) > 9) { r.s = r.ps = n.s + n.sd * late; r.x = r.px = n.x + n.xd * late; r.y = r.py = n.y; r.v = n.sd; } return true;
  };
  TT.follow = (race, r, dt) => {
    for (const k of FL) if (!KEEP[k] && r[k] > 0) r[k] = Math.max(0, r[k] - dt); if (r.sk > 0) r.skOff = 0; else if (r.K !== r.K0 && (r.skOff = (r.skOff || 0) + dt) > .7) r.K = r.K0; if (r.trick) r.trT = (r.trT || 0) + dt; const p = r.net; if (!p) return; const age = race.t - p.t, d = clamp(age, 0, .45); if (age > 1.1) { p.sd = damp(p.sd, 0, 1.6, dt); p.xd = damp(p.xd, 0, 4, dt); p.s = r.s; p.x = r.x; p.t = race.t - 1.1; }
    r.v = damp(r.v, p.sd, 12, dt); r.s += p.sd * dt; r.s += (p.s + p.sd * d - r.s) * (1 - exp(-7 * dt)); r.x += p.xd * dt; r.x += (p.x + p.xd * d - r.x) * (1 - exp(-9 * dt)); r.vx = p.xd;
    if (p.air) { const y = r.zip > 0 || r.rocket > 0 || (r.sk > 0 && (r.K === 'glide' || r.K === 'hitch')) ? p.y : p.y + p.vy * d - G * .5 * d * d; r.y = damp(r.y, Math.max(0, y), 24, dt); r.vy = p.vy - G * d; r.air = r.y > .03 ? 1 : 0; if (y <= 0 && r.y < .03) { r.y = 0; r.air = 0; } } else { r.y = damp(r.y, p.y, 26, dt); if (r.y < .02) r.y = 0; r.air = 0; r.vy = 0; } r.ramp = p.ramp; r.st = damp(r.st, p.st, 14, dt); r.th = damp(r.th, clamp(Math.atan2(r.vx, Math.max(r.v, 4)), -.7, .7), 12, dt); r.top = Math.max(r.top, r.v);
  };
  TT.FARFIELDS = FL;
})(typeof window !== 'undefined' ? window : globalThis);
