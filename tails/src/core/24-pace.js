/* What makes the speed of a race go up and down: five gears, the drift through a bend, hills, speed gates, overtaking, the last sprint, and the surprises on the way.
   Everybody decides only about their own runners; the surprises come from the seed and the clock, so that they are the same on every phone. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, min = Math.min, max = Math.max, C = TT.RULES, P = TT.Race.prototype;
  /* how fast each gear is, and the seconds without a fall until the next one */
  TT.GEAR = [.84, .92, 1.00, 1.08, 1.17]; const UP = [3.2, 4.8, 6.4, 8];
  /* a lead must not grow by itself: who is behind the first one gets help that grows with the way between them. r.cu = 0 (up to `from` metres behind) .. 1 (`full` metres and more).
     speed = how much faster at most, gear = how much sooner the next gear comes */
  const BEHIND = TT.BEHIND = { from: 6, full: 46, speed: .055, gear: .9 };
  /* the number on the speedometer */
  TT.kmh = v => Math.round(v * 6);
  /* the surprises: seconds each one lasts */
  TT.HAPS = { wind: 8, treats: 9, strays: 8, moon: 8, gifts: 3, rush: 8, flip: 3.5, rain: 9, golden: 9 };
  const boost = (r, t, k) => { r.boost = max(r.boost, t); r.boostK = max(r.boostK, k); };
  /* gates over the road, on straight pieces with nothing hard near by. need = parts of the usual speed */
  TT.speedGates = (T, seed) => {
    const r = TT.rng((seed || 1) * 11 + 5), L = [], free = s => abs(T.val(T.kap, s)) < .012 && !T.things.some(o => abs(o.s - s) < 5.5 + o.hl && TT.KINDS[o.kind].cls !== 'pick' && TT.KINDS[o.kind].area !== 'boost' && TT.KINDS[o.kind].area !== 'mud'), n = T.len > 2000 ? Math.floor(T.len / 230) : 3;
    for (let i = 0; i < n; i++) { const mid = T.len > 2000 ? 150 + i * 230 : T.len * [.25, .47, .69][i]; let b = -1; for (let d = 0; d < 45 && b < 0; d += 1.5) for (const q of [mid + d, mid - d]) if (b < 0 && q > 40 && q < T.len - 40 && free(q)) b = q; if (b < 0) for (let d = 0; d < 45 && b < 0; d += 1.5) for (const q of [mid + d, mid - d]) if (b < 0 && !T.things.some(o => abs(o.s - q) < 3 + o.hl && ['ramp', 'gap', 'fling'].includes(TT.KINDS[o.kind].cls))) b = q; if (b > 0) L.push({ s: b, need: +(1.28 + .09 * min(2, i) + r.r(-.03, .03)).toFixed(3), i }); } return L.sort((a, b) => a.s - b.s);
  };
  Object.assign(P, {
    /* once, when the race is made */
    paceInit(o) {
      this.gears = o.gears !== false; this.g0 = this.g; this.gates = this.gears ? TT.speedGates(this.T, this.T.seed) : []; this.haps = []; this.hap = null; for (const r of this.R) { r.gear = 0; r.gm = 0; r.cu = 0; r.dr = 0; r.mo = 0; r.pl = r.place; r.ovT = 0; }
      const r = TT.rng((o.seed || 1) * 31 + 9), end = this.mode === 'endless'; if (!this.gears || o.haps === false || this.sw.plain || this.mode === 'time') return; const all = Object.keys(TT.HAPS).filter(k => (k !== 'gifts' || this.items) && (this.R.length > 1 || k !== 'flip') && !(k === 'moon' && this.low) && (k !== 'golden' || (this.items && this.T.things.some(q => q.kind === 'box')))); let bag = [], t = r.r(11, 15) / this.pace;
      for (let i = 0; i < (end ? 20 : 3); i++) { if (!bag.length) bag = all.slice(); const k = bag.splice(Math.floor(r() * bag.length), 1)[0]; this.haps.push({ k, t, end: t + TT.HAPS[k], i, seed: Math.floor(r() * 1e6) }); t += TT.HAPS[k] + r.r(end ? 14 : 8, end ? 22 : 12) / this.pace; }
    },
    /* gears up or down, half a gear too. What was gained towards the next gear stays */
    shift(r, d) { const was = r.gear; if (d < 0 && ((this.hap && this.hap.k === 'rush') || (r.sk > 0 && r.K === 'fever'))) return; if (d < 0) { const m = r.gear + (r.gear > 3 ? 0 : r.gm) + d; r.gear = clamp(Math.floor(m), 0, 4); r.gm = m < 0 ? 0 : m - r.gear; } else r.gear = clamp(r.gear + d, 0, 4); if (r.gear !== was) this.e('gear', r, { n: r.gear, d: r.gear > was ? 1 : -1 }); },
    /* some way towards the next gear */
    push(r, k) { if (!this.gears || r.gear >= 4 || r.finish) return; r.gm += k * (1 + BEHIND.gear * r.cu); if (r.gm >= 1) { r.gm = 0; this.shift(r, 1); } },
    /* every step of one runner: how much faster or slower than usual */
    paceRun(r, F, dt, st) {
      if (!this.gears) return 1 - F.slope * .55; if (r.finish || this.t <= 0) return 1; const ok = r.tum <= 0 && r.spin <= 0 && r.sleep <= 0 && r.v > 5, L = this.T.len;
      if (ok) this.push(r, dt / UP[min(3, r.gear)] * (r.dashT > 0 || r.boost > 0 ? 1.4 : 1) * (r.on === 'edge' || r.mudT > 0 ? .2 : 1) * (r.bot && r.bot.level !== undefined && !(r.bot.skill >= 0) ? TT.lv([.45, .6, .78, .9, 1, 1.1], r.bot.level) : 1));
      /* into the bend with the whole body: strength for a push out of it */
      const k = F.kap, inn = st * Math.sign(k), bot = r.bot && r.bot.level !== undefined && !(r.bot.skill >= 0) ? r.bot.level : -1, lim = bot >= 0 ? .10 : .26;
      if (ok && !r.air && abs(k) > .008 && inn > lim && r.on !== 'edge') { const was = r.dr; r.dr = min(2.2, r.dr + dt * (r.P === 'grip' ? 1.45 : 1) * (bot >= 0 ? TT.lv([.2, .3, .45, .7, .9, 1.1], bot) : .65 + .75 * inn)); r.drD = Math.sign(k); r.drO = 0; for (const n of [.6, 1.5]) if (was < n && r.dr >= n) this.e('drifting', r, { n: n > 1 ? 2 : 1 }); }
      else if (r.dr > 0) { r.drO = (r.drO || 0) + dt; if (!ok || r.on === 'edge') r.dr = 0; else if (r.drO > .16) { const n = r.dr >= 1.5 ? 2 : r.dr >= .6 ? 1 : 0; if (n) { boost(r, n > 1 ? 1.25 : .7, (n > 1 ? 1.42 : 1.30) + (r.P === 'grip' ? .06 : 0)); this.push(r, .10 * n); this.charge(r, .03 * n); r.drifts = (r.drifts || 0) + 1; this.e('drift', r, { n }); } r.dr = 0; } }
      /* hills: slow on the way up, and a run-up that lasts for a while on the way down */
      r.mo = damp(r.mo, clamp(-F.slope * 1.7, -.17, .26), F.slope < -.02 ? 1.6 : 1.1, dt); let q = (1 + r.mo) * (1 + BEHIND.speed * r.cu);
      /* gates */
      const was = r.gs === undefined ? r.s : r.gs; r.gs = r.s; for (const o of this.gates) if (was < o.s && r.s >= o.s && r.s - was < 4 && r.gateN !== o.i) { r.gateN = o.i; const need = o.need * C.V * this.pace, good = r.v >= need; if (good) { r.gatesOk++; this.gain(r, 1); boost(r, .8, 1.34); this.shift(r, 1); } else { this.gain(r, .5); this.push(r, .5); } this.e('gate', r, { n: good ? 1 : 0, i: o.i, v: TT.kmh(r.v), need: TT.kmh(need) }); }
      if (this.mode !== 'endless' && r.s > L * .8) { q *= 1.07; this.gain(r, dt * .11); if (!r.last) { r.last = 1; this.e('last', r); } }
      const h = this.hap; if (h) { if (h.k === 'wind') q *= 1.16; else if (h.k === 'treats') this.gain(r, dt * .10); else if (h.k === 'rush') q *= 1.05; else if (h.k === 'rain' && (r.P === 'swim' || r.P === 'float' || r.P === 'calm')) q *= 1.07; }
      return q * TT.GEAR[r.gear];
    },
    /* every step of the race */
    paceStep(dt) {
      if (!this.gears) return; const t = this.t;
      if (this.rule !== 'snack' && this.rule !== 'crown') for (const r of this.R) { if (!r.pup && t > 3 && !r.finish && r.tum <= 0 && r.splash <= 0 && r.place < r.pl && !(r.ovT > t)) { r.ovT = t + 2.2; r.over = (r.over || 0) + 1; boost(r, .6, 1.24); this.push(r, .22); this.charge(r, .05); this.e('overtake', r, { n: r.place }); } r.pl = r.place; }
      { let first = -99; for (const r of this.R) if (!r.giant && !r.out) first = max(first, min(r.s, this.T.len)); for (const r of this.R) r.cu = r.giant || r.finish || this.R.length < 2 ? 0 : clamp((first - r.s - BEHIND.from) / (BEHIND.full - BEHIND.from), 0, 1); }
      const lead = max(...this.R.filter(r => !r.finish).map(r => r.s), -99), late = this.mode !== 'endless' && lead > this.T.len * .8;
      for (const h of this.haps) { if (!h.soon && t > h.t - 1.7 && !late) { h.soon = 1; this.e('hapsoon', null, { k: h.k }); } if (!h.on && t >= h.t && h.soon) { h.on = 1; this.hap = h; this.hapStart(h); this.e('hap', null, { k: h.k }); } }
      const h = this.hap; if (!h) return; if (h.k === 'moon') this.g = .5; if (h.k === 'strays') this.stray(h, lead);
      if (t >= h.end) { this.hap = null; this.g = this.g0; this.e('hapend', null, { k: h.k }); }
    },
    hapStart(h) {
      const n = this.R.length; for (const r of this.R) { if (r.pup || r.finish) continue; if (h.k === 'gifts') { if (!r.item && !(r.spinT > 0)) r.spinT = .9 + r.id * .07; else if (r.item && !r.gold) { r.gold = 1; this.e('gold', r, { k: r.item }); } } else if (h.k === 'rush') this.shift(r, 2); else if (h.k === 'flip' && r.place > n / 2) { r.energy = C.SEG; boost(r, 3, 1.30); r.sleep = r.slow = 0; this.e('flip', r); } }
      if (h.k === 'strays') { h.n = 0; h.r = TT.rng(h.seed); h.base = null; }
    },
    /* pumpkins that have come loose roll down the road towards everybody */
    stray(h, lead) { const t = this.t, w = 1.15; while (h.n < 6 && t > h.t + h.n * w) { const x = h.r.r(-.8, .8), v = -h.r.r(5, 8), s = lead + 40 + h.n; h.n++; if (s < this.T.len * .97 && lead > -9) this.shots.push({ id: 8e6 + h.i * 100 + h.n, k: 'stray', s, x: x * (this.T.val(this.T.hw, s) - .7), y: 0, by: -1, t: 0, v, life: 9 }); } },
    flyStray(q, dt) { q.s += q.v * dt; const T = this.T, hw = T.val(T.hw, q.s) - .5; q.x = clamp(q.x, -hw, hw); for (const r of this.R) if (!r.pup && !r.finish && !(r.splash > 0) && !(r.veil > 0) && !(r.rocket > 0) && !(r.leap > 0) && !r.zip && !(r.hq >= 0) && r.y < 1 && abs(r.s - q.s) < .95 && abs(r.x - q.x) < .92 && r.safe <= 0) { q.dead = 1; this.e('shotgone', null, { id: q.id, k: 'pumpkin', s: q.s, x: q.x, hit: 1 }); if (r.dashT > 0 || r.hot > 0 || r.big > 0 || (r.sk > 0 && r.K === 'chomp')) { this.gain(r, .3); this.push(r, .2); } else this.knock(r, 'crash', { kind: 'pumpkin', vx: Math.sign(r.x - q.x || 1) * 3 }); break; } return true; },
    /* the big mouth of the crocodile */
    chomp(r) { const n = this.clear(r, r.s + .2, r.s + 4.4, 2, r.x); if (n) { this.gain(r, .18 * n); boost(r, .65, 1.36); this.push(r, .08); this.e('chomp', r, { n }); } },
  });
})(typeof window !== 'undefined' ? window : globalThis);
