/* What every kind of animal can do when its skill is charged, the newer items, things that throw you, and the special ways to win. Added to the race. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos, C = TT.RULES, P = TT.Race.prototype;
  /* seconds each skill lasts */
  TT.SKILLS = { wallow: 3.6, gale: 3, lane: 1.2, lives: 8, moon: 3.2, fleece: 5, steam: 1.4, boo: 1, steal: 1.6, glide: 4, spikes: 5, rollup: 3, surf: 4, icepath: 4, leaps: 5, roar: 1, chomp: 4.5, shower: 1.6, hitch: 3.4, kick: 3.5, dodge: 3.5, herd: 4.5, wheel: 4, halo: 4.5, tailing: 4, fever: 5, storm: 3, mimic: 1, treasure: 1 };
  /* skills that every animal can learn on the adventure map, and the stars it takes */
  TT.SHARED = { halo: 8, tailing: 20, fever: 36, storm: 55, mimic: 78, treasure: 105 };
  const FAST = { wallow: 1.24, gale: 1.37, lane: 1.4, lives: 1.12, glide: 1.26, spikes: 1.16, rollup: 1.27, surf: 1.25, icepath: 1.3, fleece: 1.10, boo: 1.2, steal: 1.45, roar: 1.35, steam: 1.1, chomp: 1.17, shower: 1.3, kick: 1.2, dodge: 1.24, herd: 1.2, wheel: 1.25, halo: 1.13, fever: 1.14, storm: 1.2, treasure: 1.25 };
  const boost = (r, t, k) => { r.boost = max(r.boost, t); r.boostK = max(r.boostK, k); };
  Object.assign(P, {
    skill(r) {
      if (!this.skills || r.pow < 1 || r.tum > 0 || r.spin > 0 || r.splash > 0 || r.finish || r.zip || r.sk > 0 || this.t < 0) return false; r.pow = 0; r.skills = (r.skills || 0) + 1; let k = r.K0; if (k === 'mimic') { let n = null; for (const q of this.R) if (q !== r && !q.finish && !q.giant && q.K0 !== 'mimic' && (!n || abs(q.s - r.s) < abs(n.s - r.s))) n = q; k = n ? n.K0 : 'treasure'; } r.K = k; const o = { k, s: r.s, x: r.x, v: r.v, id: this.nid(r), to: -1 };
      if (k === 'hitch' || k === 'tailing') { const q = this.ahead(r, 42); if (q) { o.to = q.id; o.ok = q.P === 'spike' || q.sk > 0 || q.giant || q.zip ? 0 : 1; } }
      if (k === 'steal') { let tg = null; for (const q of this.R) if (q !== r && !q.finish && !this.mates(q, r) && q.s > r.s - 6 && q.s < r.s + 55 && (!tg || (q.item && !tg.item) || (!!q.item === !!tg.item && abs(q.s - r.s) < abs(tg.s - r.s)))) tg = q; if (tg) o.to = tg.id; }
      this.e('skill', r, o); this.act(r, o, 0); return true;
    },
    /* the skill begins. late = seconds since then, when it was used on another phone. Everybody decides only about their own runners */
    act(r, o, late) {
      const k = o.k, l = late || 0, D = TT.SKILLS[k], me = !r.pup; r.K = k; r.sk = max(.05, D - l); r.skD = D; r.dropT = .1; if (me) { r.sleep = r.slow = r.sticky = r.tug = r.warm = r.mudT = r.dizzy = r.clocked = r.tiny = r.ach = 0; if (FAST[k]) boost(r, D, FAST[k]); }
      const near = (a, b, f) => { for (const q of this.R) if (q !== r && !q.pup && !q.finish && !(q.splash > 0) && q.s > o.s + a && q.s < o.s + b && !(q.big > 0) && !this.guard(q, r.id)) f(q); };
      if (k === 'moon') { r.leap = D - l; if (me) { r.vy = 13.4; r.air = 1; r.y += .02; r.ramp = 1; r.trick = 0; r.magnet = max(r.magnet, D); boost(r, 2.6, 1.3); } }
      else if (k === 'leaps') { if (me) this.hop(r); }
      else if (k === 'steam') { if (me) { r.energy = C.SEG; } near(-15, 15, q => { if (q.P === 'calm') return; q.warm = 2.8; q.combo = 0; this.e('steamed', q, { by: r.id }); }); }
      else if (k === 'boo') near(.5, 22, q => { q.item = null; q.gold = 0; q.spinT = 0; q.v *= .7; q.slow = max(q.slow, .7); q.energy = max(0, q.energy - .5); q.combo = 0; this.e('scared', q, { by: r.id }); });
      else if (k === 'roar') { near(.5, 28, q => { const sd = Math.sign(q.x - o.x || (q.id % 2 ? 1 : -1)); q.vx = sd * 6.5; q.v *= .68; q.slow = max(q.slow, .85); q.combo = 0; this.e('shoved', q, { by: r.id }); }); if (me) this.clear(r, o.s, o.s + 30, 14); }
      else if (k === 'steal') { const q = this.R[o.to]; if (!q) { if (me) this.give(r, ''); } else if (!q.pup) { const it = this.guard(q, r.id) ? '' : q.item || ''; if (it) { q.item = null; q.gold = 0; } this.e('robbed', q, { by: r.id, k: it }); if (me) this.give(r, it); } }
      else if (k === 'lane' && me) { let x = r.x; for (let i = 0; i < 4; i++) { const s = r.s + 8 + i * 11; x = clamp(x + r.vx * .12, -this.T.val(this.T.hw, s) + 1.2, this.T.val(this.T.hw, s) - 1.2); this.put(r, 'pad', s, x); } }
      else this.act3(r, o, l, near, me);
    },
    /* an item in the mouth at once; '' = one is drawn */
    give(r, k) { if (!this.items && !k) { boost(r, 1.4, 1.35); return; } r.spinT = 0; r.item = k || this.draw(r); r.gold = 0; r.itemAt = this.t; this.e('item', r, { k: r.item }); },
    hop(r) { r.lj = this.t; r.vy = 6.7; r.air = 1; r.y += .02; r.trick = 0; boost(r, .62, 1.42); this.e('jump', r); this.e('hop', r); },
    /* breaks what stands between a and b and stops what flies there */
    clear(r, a, b, most, lane, wide, soft) { const T = this.T, L = new Set(); let n = 0; for (let s = a; s <= b; s += 1.5) for (const q of T.near(s)) L.add(q); for (const q of L) { const c = TT.KINDS[q.kind].cls; if ((c !== 'hard' && c !== 'soft' && c !== 'light') || (soft && c === 'hard') || this.isGone(q)) continue; if (q.mv) { T.at(q, this.t); if (q.on === 0) continue; } else { q.cs = q.s; q.cx = q.x; q.cy = q.y; } if (q.cs < a || q.cs > b || (lane !== undefined && (abs(q.cx - lane) > q.hw + (wide || 1.1) || q.cy > 1.6))) continue; if (n++ >= most) break; const live = TT.KINDS[q.kind].live; this.take(q, live ? 5 : 9); this.e(live ? 'shoo' : 'smash', r, { o: q.id, s: q.cs, x: q.cx, b: r.id }); } for (const q of this.shots) if (q.by !== r.id && q.s > a && q.s < b && (lane === undefined || abs(q.x - lane) < (wide || 1.1) + .2) && q.k !== 'pad' && q.k !== 'rainbow' && !r.giant) { q.dead = 1; n++; this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x, hit: 1 }); } return n; },
    /* leaves something on the road, or throws it: seen on every phone */
    put(r, k, s, x, v) { const o = { k, s, x, v: v || 0, id: this.nid(r) }; if (r.fl > .1) o.f = r.fl; this.e('drop', r, o); this.spawn(r, o, 0); },
    spawn(r, o, l) { const k = o.k, q = { id: o.id, k, x: o.x, y: 0, by: r.id, t: l, s: o.s, v: 0, f: o.f || 0 }; if (this.spawn3(q, o, l)) {} else if (k === 'pad') q.life = 9 - l; else if (k === 'puddle' || k === 'icepatch') q.life = 8 - l; else if (k === 'pea') { q.v = o.v; q.s += o.v * l; q.life = 1.5 - l; q.y = .5; } else return; this.shots.push(q); },
    /* every step while a skill or a long item is on */
    tickSkill(r, dt, hw) {
      if (this.skills && this.t > 0 && !r.finish) this.charge(r, dt / 23 * (1 + (r.place - 1) * .07));
      if ((this.sw.party || (this.giant && this.level < .5 && r.s > 5)) && this.items && !r.item && !(r.spinT > 0) && !r.finish && (r.partyT = (r.partyT === undefined ? 2 + r.id * .4 : r.partyT) - dt) <= 0) { r.partyT = this.giant ? 9 : 4.5; r.spinT = .9; }
      if (this.sw.giant && !r.finish && (r.giantT = (r.giantT === undefined ? this.r.r(4, 14) : r.giantT) - dt) <= 0) { r.giantT = this.r.r(9, 17); r.big = max(r.big, 4); r.sleep = 0; }
      if (r.sk > 0) { const k = r.K; if (k === 'chomp') { if (this.tick % 3 === 0) this.chomp(r); } else if (k === 'wallow' || k === 'icepath') { r.dropT -= dt; if (r.dropT <= 0 && !r.air) { r.dropT = k === 'wallow' ? .5 : .32; this.put(r, k === 'wallow' ? 'puddle' : 'icepatch', r.s - 1.6, r.x); } } else if (k === 'gale') { let n = 0; for (const q of this.R) if (q !== r && q.s < r.s) n++; if (r.pass !== undefined && n > r.pass && r.sk < 5) { r.sk += .7; r.skD = max(r.skD, r.sk); boost(r, r.sk, 1.37); this.e('pass', r); } r.pass = n; } } else r.pass = undefined;
      if (r.peas > 0 && (r.peaT = (r.peaT || 0) - dt) <= 0) { r.peaT = .16; r.peas--; this.put(r, 'pea', r.s + .8, r.x, max(r.v, 11) + 17); }
      if (r.magnet > 0) for (let d = -1; d <= 7; d += 4) for (const o of this.T.near(r.s + d)) if ((o.kind === 'snack' || o.kind === 'big' || (o.kind === 'box' && (!r.item || !r.gold) && !(r.spinT > 0))) && !this.isGone(o) && !(r.mole > 0) && o.s - r.s > -1.5 && o.s - r.s < 3.2) this.pick(r, o);
      for (const o of this.T.near(r.s)) if (o.kind === 'wind' && abs(r.s - o.s) < o.hl && r.tum <= 0 && !r.zip && !(r.mole > 0)) { r.x += o.dir * (r.air ? 3.4 : 2.1) * (r.big > 0 || r.P === 'calm' || r.P === 'heavy' || r.P === 'grip' ? .4 : 1) * dt; if (r.lastWind !== o.id) { r.lastWind = o.id; this.e('gust', r); } }
      r.x = clamp(r.x, -hw - C.EDGE + .3, hw + C.EDGE - .3);
    },
    /* somebody aimed at a runner with a mirror gets it back */
    reflect(q, by) { if (q.mirG > 0) q.mirG = 0; else q.mirror = 0; q.safe = max(q.safe, .6); this.e('mirrored', q, { to: by }); this.pay(by); },
    pay(i) { const r = this.R[i]; if (r && !r.pup) { r.mirror = r.mirG = 0; this.knock(r, 'spin', { kind: 'mirror' }); } },
    /* whom the newer items are meant for */
    aim(r, o) { if (o.k === 'cloud') { let tg = null; for (const q of this.R) if (q !== r && !q.finish && !this.mates(q, r) && (!tg || q.s > tg.s)) tg = q; if (tg) o.to = tg.id; } else if (o.k === 'frisbee') { o.n = r.fris || 0; r.fris = 0; } else if (o.k === 'bounce') { const tg = this.ahead(r, 30); o.d = tg ? Math.sign(tg.x - r.x || 1) : r.x > 0 ? -1 : 1; } },
    fire2(r, o, l) {
      const k = o.k, g = o.g ? 1 : 0, S = q => this.shots.push(Object.assign({ id: o.id, k, x: o.x, y: 0, by: r.id, t: l, v: 0, g, f: o.f || 0 }, q));
      if (k === 'magnet') r.magnet = (g ? 11 : 7) - l;
      else if (k === 'rocket') { r.rocket = (g ? 3.4 : 2.4) - l; if (!r.pup) { r.sleep = r.slow = r.sticky = r.tug = r.mudT = r.bees = 0; r.tum = 0; } }
      else if (k === 'mirror') { r.mirror = (g ? 15 : 10) - l; r.mirG = g; }
      else if (k === 'fake') for (let i = g ? -1 : 0; i <= g; i++) S({ id: o.id + i * .25, s: o.s - 2 - abs(i) * .7, x: o.x + i * 2, life: 26 - l });
      else if (k === 'blocks') for (let n = g ? 5 : 3, i = 0; i < n; i++) S({ id: o.id + i * .125, k: 'brick', s: o.s - 2.6, x: o.x + (i - (n - 1) / 2) * 1.22, life: 15 - l, v2: i % 3 });
      else if (k === 'peas') { if (!r.pup) { r.peas = g ? 10 : 5; r.peaT = 0; } }
      else if (k === 'frisbee') { const v = max(o.v, 11) + 13; S({ s: o.s + .9 + v * l, y: .7, v, life: 5 - l, back: 0, n: o.n || 0 }); }
      else if (k === 'cloud') { const q = this.R[o.to]; if (!q) { if (!r.pup) boost(r, 1.2, 1.3); } else if (!q.pup && !this.guard(q, r.id)) { q.wet = g ? 10 : 7; q.wetT = this.t + 1; q.combo = 0; this.e('rained', q, { by: r.id }); } }
      else this.fire3(r, o, l);
    },
    /* the newer thrown and dropped things. true = done with it */
    fly2(q, dt) {
      const T = this.T, t = this.t, hit = (r, a, b, h) => !r.pup && !r.finish && !(r.splash > 0) && !(r.veil > 0) && !(r.rocket > 0) && !r.zip && !(r.hq >= 0) && r.y - (q.f || 0) < (h || .5) && r.y - (q.f || 0) > -.6 && abs(r.s - q.s) < a + (r.giant ? .7 : 0) && abs(r.x - q.x) < b + (r.giant ? .7 : 0) && !(r.id === q.by && q.t < 1.4), end = () => { q.dead = 1; this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x, hit: 1 }); }, score = r => { const b = this.R[q.by]; if (b && b !== r) this.e('scored', b, { on: r.id, k: q.k }); };
      if (q.k === 'stray') return this.flyStray(q, dt); if (this.fly3(q, dt, hit, end, score)) return true;
      if (q.k === 'pad') { for (const r of this.R) if (!r.pup && !r.air && !r.finish && abs(q.f - r.fl) < .6 && abs(r.s - q.s) < 1.7 && abs(r.x - q.x) < (r.id === q.by ? 2.2 : 1.25)) { if (!(r.pad > .5)) this.e('pad', r); r.pad = r.id === q.by ? 1.25 : .8; } return true; }
      if (q.k === 'puddle') { for (const r of this.R) if (r.id !== q.by && !q['h' + r.id] && !r.air && hit(r, 1.5, 1.35)) { q['h' + r.id] = 1; if (r.P === 'mud') { boost(r, .8, 1.2); continue; } if (r.dashT > 0 || r.big > 0 || r.safe > 1) continue; r.mudT = max(r.mudT, .9); r.stain = min(1, r.stain + .5); r.combo = 0; this.e('mud', r); score(r); } return true; }
      if (q.k === 'icepatch') { for (const r of this.R) if (r.id !== q.by && !r.air && hit(r, 1.6, 1.4)) { r.on = 'ice'; if (q['h' + r.id] || r.P === 'skate' || r.P === 'calm' || r.dashT > 0 || r.big > 0) continue; q['h' + r.id] = 1; if (!(r.skidT > t)) { r.skidT = t + 2.5; r.vx += Math.sign(r.vx || (r.id % 2 ? 1 : -1)) * 3.6; r.slow = max(r.slow, .4); this.e('ice', r); score(r); } } return true; }
      if (q.k === 'fake') { for (const r of this.R) if (hit(r, .95, .95, 1)) { end(); if (r.dashT > 0 || r.hot > 0 || r.big > 0) this.e('smashsoap', r, { id: q.id }); else if (this.knock(r, 'spin', { kind: 'fake', by: r.id === q.by ? -1 : q.by })) score(r); break; } return true; }
      if (q.k === 'brick') { for (const r of this.R) if (hit(r, .85, .88, .75)) { const strong = r.dashT > 0 || r.hot > 0 || r.big > 0 || (r.sk > 0 && r.K === 'rollup'); if (strong || r.safe > 0) end(); else { if (this.knock(r, 'crash', { kind: 'brick', by: r.id === q.by ? -1 : q.by })) { score(r); r.s = min(r.s, q.s - .8); } end(); } break; } return true; }
      if (q.k === 'pea') { q.s += q.v * dt; for (const r of this.R) if (r.id !== q.by && hit(r, 1, .72, 1.3)) { end(); if (r.safe <= 0 && !(r.big > 0) && !this.guard(r, q.by)) { r.slow = max(r.slow, .5); r.v *= .78; r.combo = 0; this.e('pelted', r, { by: q.by }); score(r); } break; } if (!q.dead) this.sweep(q, .5, end); return true; }
      if (q.k === 'frisbee') {
        const b = this.R[q.by]; if (!q.back) { q.s += q.v * dt; let tg = null; for (const r of this.R) if (r.id !== q.by && !r.finish && r.s > q.s && r.s < q.s + 12 && (!tg || r.s < tg.s)) tg = r; if (tg) q.x += clamp(tg.x - q.x, -1, 1) * 4.5 * dt; if (q.t > 1.25) { q.back = 1; q.t2 = 0; } } else { if (!b || b.finish) { q.life = min(q.life, .1); return true; } q.s += (b.v - 15) * dt; if (q.s < b.s - 3) q.s = b.s - 3; q.x += clamp((b.x - q.x) * 4, -8, 8) * dt; if (!b.pup && abs(q.s - b.s) < 1.2 && abs(q.x - b.x) < 1.6) { end(); if (!b.item && !(b.spinT > 0) && q.n < (q.g ? 4 : 2)) { b.item = 'frisbee'; b.gold = q.g; b.itemAt = t; b.fris = q.n + 1; this.e('caughtdisc', b); } return true; } }
        q.y = .72 + sin(q.t * 3) * .1; for (const r of this.R) if (r.id !== q.by && !q['h' + q.back + r.id] && hit(r, 1, .95, 1.3)) { q['h' + q.back + r.id] = 1; if (r.safe <= 0 && !(r.big > 0) && !this.guard(r, q.by)) { r.v *= .55; r.slow = max(r.slow, .7); r.vx += Math.sign(r.x - q.x || 1) * 4; r.combo = 0; this.e('pelted', r, { by: q.by }); score(r); } } this.sweep(q, .8, null); return true;
      }
      return false;
    },
    /* small things in the way of something that flies are knocked away; hard ones stop it when end is given */
    sweep(q, w, end) { for (const o of this.T.near(q.s)) { const K = TT.KINDS[o.kind]; if (o.along || this.isGone(o) || (K.cls !== 'light' && K.cls !== 'soft' && !(end && K.cls === 'hard' && !K.low))) continue; this.T.at(o, this.t); if (o.on === 0 || o.cy > 1.2) continue; if (abs(o.cs - q.s) < o.hl + .5 && abs(o.cx - q.x) < o.hw + w * .5) { if (K.cls === 'hard') end(); else { this.take(o, 9); this.e(K.live ? 'shoo' : 'smash', null, { o: o.id, s: o.cs, x: o.cx }); if (end) end(); } break; } } },
    /* the trampoline and the cannon */
    fling(r, o) { if (r.flingO === o.id && r.flingT > this.t) return; r.flingO = o.id; r.flingT = this.t + 1.5; r.air = 1; r.ramp = 1; r.trick = 0; if (o.kind === 'tramp') { r.y = .35; r.vy = 9.4 * (this.low ? .84 : 1); boost(r, .8, 1.15); this.e('tramp', r); } else { r.y = 1.5; r.vy = 10.8 * (this.low ? .8 : 1); r.leap = 2.6; r.shot = 1; r.x = lerp(r.x, o.x, .7); r.v = max(r.v, 17 * this.pace); r.safe = max(r.safe, 1); r.sleep = r.slow = 0; boost(r, 2, 1.7); this.e('cannon', r, { o: o.id }); } },
    /* the turnstile: two low arms go round, the post in the middle is hard */
    spinner(r, o, ds, dx, strong) { if (r.finish || (o.hit === r.id && o.hitT > this.t)) return; const post = abs(ds) < .6 && abs(dx) < .58 && r.y < 1, c = cos(o.ang), s = sin(o.ang), along = dx * c + ds * s, off = -dx * s + ds * c, arm = r.y < .42 && abs(along) < 3.2 && abs(off) < .42; if (!post && !arm) return; if (strong) { this.take(o, 9); this.e('smash', r, { o: o.id, s: o.s, x: o.x }); return; } if (r.safe > 0) return; o.hit = r.id; o.hitT = this.t + 1; this.knock(r, post ? 'crash' : 'trip', { kind: 'spinner', vx: Math.sign(dx || 1) * 2.6 }); },
    /* two runners touch: spikes, wool, the rain cloud, the crown. true = nothing else happens between them */
    touch(a, b) {
      const t = this.t; for (const [p, q] of [[a, b], [b, a]]) {
        if (p.sk > 0 && p.K === 'wheel' && !q.pup && !q.finish && q.tum <= 0 && !(q.big > 0) && !(q.bT > t) && !(q.sk > 0 && q.K === 'wheel')) { q.bT = t + .6; q.vx = Math.sign(q.x - p.x || (q.id % 2 ? 1 : -1)) * 7; if (!q.air) { q.vy = 3; q.air = 1; q.y += .02; } q.v *= .82; this.e('shoved', q, { by: p.id }); }
        if (p.sk > 0 && (p.K === 'spikes' || p.K === 'fleece' || p.K === 'rollup') && !q.pup && !q.finish && q.tum <= 0 && !(q.big > 0) && !(q.sk > 0)) { const sd = Math.sign(q.x - p.x || (q.id % 2 ? 1 : -1)); if (p.K !== 'fleece') { if (this.knock(q, 'spin', { kind: p.K })) { q.vx = sd * 4; this.e('scored', p, { on: q.id, k: p.K }); } } else if (!(q.bT > t)) { q.bT = t + .6; q.vx = sd * 6; q.v *= .85; this.e('shoved', q, { by: p.id }); } }
        if (p.P === 'tail' && !q.pup && !q.finish && q.s < p.s - .25 && p.tum <= 0 && p.v > 6 && !(q.big > 0) && !(q.dashT > 0) && !(q.tailT > t) && !(q.safe > 0)) { q.tailT = t + 3; q.vx = Math.sign(q.x - p.x || (q.id % 2 ? 1 : -1)) * 5; q.v *= .80; this.e('shoved', q, { by: p.id, k: 'tail' }); }
        if (p.wet > 0 && !(p.wetT > t) && !(q.wet > 0) && !(q.wetT > t)) { p.wetT = q.wetT = t + 1.2; const w = p.wet; if (!p.pup) p.wet = 0; if (!q.pup && !this.guard(q, -1)) { q.wet = w; this.e('rained', q, { by: p.id }); } }
      } return false;
    },
    /* the special ways to win. With friends the host's phone decides (auth) */
    rules(dt) {
      const t = this.t, R = this.R; this.rules3(dt); if (this.boss) { const b = this.boss, r = R[0], gap = r.s - b.s, want = (10.6 + min(12, t * .05)) * this.pace; b.v = damp(b.v, r.finish ? 9 : want + max(0, gap - 20) * .4, 2, dt); b.s += b.v * dt; b.x = damp(b.x, r.x * .5, 1.2, dt); if (gap < 2.4 && !r.finish && !b.got) { b.got = 1; this.e('gotcha', r); } }
      /* everybody's phone counts the time with the crown, for everybody; the host's numbers come along whenever the crown changes hands */
      if (this.crown) { const h = R[this.crown.by]; if (h && !h.finish && !(h.tum > 0) && !(h.splash > 0)) h.hold += dt; }
      if (!this.auth || !this.rule) return;
      if (this.rule === 'out') { const L = R.filter(r => !r.finish); if (L.length > 1 && t >= this.nextOut) { this.nextOut += (R.length > 4 ? 6.8 : 10) / this.pace; const r = L.reduce((a, q) => q.s < a.s ? q : a); this.kick(r, L.length); this.e('out', r, { place: r.place }); if (L.length === 2) { const w = L.find(q => q !== r); this.crownWin(w); } } }
      else if (this.crown) { const c = this.crown, h = R[c.by]; const U = R.filter(q => !q.finish), lead = max(...U.map(q => q.s), -99); if (h && h.finish) { if (U.length) this.loose(lead + 9, 0); else { c.by = -1; this.e('crownoff', null, this.holds({ s: c.s, x: c.x })); } } else if (h && (h.tum > 0 || h.splash > 0)) this.loose(h.s + 9, h.x * .4); else if (h) { if (t > c.t) for (const q of R) if (q !== h && !q.finish && q.tum <= 0 && abs(q.s - h.s) < 1.15 && abs(q.x - h.x) < .95) { this.crownTo(q); break; } } else { /* nobody can reach it any more, or most have run past it: it comes down in front again */ const past = U.filter(q => q.s > c.s + 1).length; if (U.length && lead + 20 < this.T.len && (past === U.length || (past * 2 > U.length && t > c.t + 3))) this.loose(lead + 16, 0); if (t > c.t) for (const q of R) if (!q.finish && q.tum <= 0 && abs(q.s - c.s) < 1 && abs(q.x - c.x) < 1.1) { this.crownTo(q); break; } } }
    },
    kick(r, place) { r.out = ++this.outs; r.finish = 9000 - this.outs; r.place = place; r.boost = r.dashT = r.sk = r.rocket = 0; r.item = null; this.done++; if (this.crown && this.crown.by === r.id) this.crown.by = -1; },
    crownWin(w) { w.finish = this.t; w.place = 1; this.done++; this.e('finish', w, { place: 1, time: w.finish }); },
    holds(o) { for (const r of this.R) o['h' + (r.g === undefined ? r.id : r.g)] = r.hold; return o; },
    crownTo(q) { const c = this.crown; c.by = q.id; c.t = this.t + .9; this.e('crown', q, this.holds({ a: 1 })); },
    loose(s, x) { const c = this.crown; c.by = -1; c.t = this.t + .3; const hw = this.T.val(this.T.hw, s) - .8; c.s = min(s, this.T.len - 6); c.x = clamp(x, -hw, hw); this.e('crownoff', null, this.holds({ s: c.s, x: c.x })); },
    /* news from another phone. true = it was one of these */
    heard(o) { for (const r of this.R) { const v = o['h' + (r.g === undefined ? r.id : r.g)]; if (v >= 0) r.hold = v; } },
    hear2(t, r, o, late) {
      if (t === 'skill') { if (TT.SKILLS[o.k]) this.act(r, o, late); } else if (t === 'drop') this.spawn(r, o, late); else if (t === 'mirrored') this.pay(o.to); else if (t === 'robbed') { const q = this.R[o.by]; if (q && !q.pup) this.give(q, TT.ITEMS.includes(o.k) ? o.k : ''); }
      else if (t === 'out') { if (!r.finish) this.kick(r, clamp(o.place | 0, 1, 6)); } else if (t === 'crown') { if (this.crown) { this.heard(o); r.hold += late; this.crown.by = r.id; this.crown.t = this.t + .9; } } else if (t === 'crownoff') { if (this.crown) { this.heard(o); this.crown.by = -1; this.crown.s = o.s; this.crown.x = o.x; this.crown.t = this.t + .3; } } else return this.hear3(t, r, o, late); return true;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
