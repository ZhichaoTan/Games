/* The third helping: raised paths, rope ways, rivers, golden items, eight more items, the skills of the six new animals and those that everybody can learn, racing in teams, and the hot potato.
   As everywhere: each phone decides only about its own runners. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp, sstep } = TT, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos, PI = Math.PI, C = TT.RULES, P = TT.Race.prototype;
  const boost = (r, t, k) => { r.boost = max(r.boost, t); r.boostK = max(r.boostK, k); }, side = (q, x) => Math.sign(q.x - x || (q.id % 2 ? 1 : -1));
  /* points for the places in a team race */
  TT.TEAMPTS = [10, 7, 5, 3, 2, 1];
  /* the rope way: height of the rope over the road, and how far below it the floor of the basket hangs */
  TT.ZIP = { drop: 2.1, y: u => 3.75 - .55 * sin(u * PI) - .15 * u };
  /* the line of a rainbow over the road */
  TT.bow = (T, q, s) => { const w = T.val(T.hw, s) - 1.2; return clamp(q.x * (1 - .6 * sstep(0, 34, s - q.s)), -w, w); };
  Object.assign(P, {
    /* once, when the race is made */
    moreInit(o) {
      const T = this.T, r = TT.rng((o.seed || 1) * 19 + 5), rows = new Map(); this.decks = this.rivers = 0;
      for (const q of T.things) { q.gold = 0; if (q.kind === 'deck') this.decks = 1; else if (q.kind === 'river') this.rivers = 1; else if (q.kind === 'box') { const k = Math.round(q.s); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(q); } }
      /* some gift boxes are golden: one in a row at most, others in every race */
      if (this.items) for (const L of rows.values()) if (r() < .42) L[Math.floor(r() * L.length)].gold = 1;
      this.teams(); this.hot = this.rule === 'potato' ? { by: -1, t: 0, at: 0, next: 4.5, d: 1 } : null; const G = this.R.find(q => q.giant); this.giant = G || null; if (G) this.giantInit(G, o);
    },
    /* ---- raised paths: a slope up, a flat part, and a jump at the end. The floor is where the feet would stand ---- */
    floor(r) {
      if (!this.decks) return 0; let h = 0; for (const o of this.T.near(r.s)) { if (o.kind !== 'deck') continue; const u = r.s - o.s + o.hl, L = o.hl * 2; if (u < 0 || u > L || abs(r.x - o.x) > o.hw + .12) continue; const q = min(o.h, u / 5 * o.h); if (r.y < q - .5) continue; h = max(h, q); if (!r.air) { if (u > L - 1.3) r.deckEnd = this.t + .3; if (r.deckO !== o.id && u > 1) { r.deckO = o.id; this.e('deckup', r); } } } return h;
    },
    /* beside it one runs along the posts */
    deckSide(r, o) {
      const u = r.s - o.s + o.hl, W = C.RW * (r.big > 0 ? 1.8 : 1); if (u < .2 || u > o.hl * 2 || abs(r.x - o.x) > o.hw + W || r.finish || r.y >= min(o.h, u / 5 * o.h) - .5) return;
      const sd = side(r, o.x); r.x = o.x + sd * (o.hw + W + .03); if (r.vx * sd < 0) { if (abs(r.vx) > 2.5 && !(r.edT > this.t)) { r.edT = this.t + .5; r.v *= .94; this.e('scrape', r, { o: o.id }); } r.vx = sd * 1.4; }
    },
    /* ---- the rope way ---- */
    zipOn(r, o) { r.zip = 1; r.zo = o.id; r.zw = 0; r.za = clamp((r.x - o.x) / TT.ZIP.drop, -.5, .5); r.trick = r.ramp = 0; r.dr = 0; r.spin = r.tug = r.sticky = 0; r.zips = (r.zips || 0) + 1; this.e('zipon', r, { o: o.id }); },
    zipRun(r, dt, st, F) {
      const o = this.T.things[r.zo], s0 = o.s - o.hl, L = o.hl * 2, u = clamp((r.s - s0) / L, 0, 1), k = r.dashT > 0 ? 1.5 : r.boost > 0 || r.hot > 0 ? 1.42 : 1.28, D = TT.ZIP.drop; r.st = damp(r.st, st, 14, dt);
      r.v = damp(r.v, C.V * k * this.pace * (this.gears ? TT.GEAR[r.gear] : 1) * (r.bot ? r.bot.pace || 1 : 1), 3, dt); r.top = max(r.top, r.v); r.s += r.v * dt; r.zw += (-10.5 * sin(r.za) - .9 * r.zw + st * 9.5) * dt; r.za = clamp(r.za + r.zw * dt, -1.05, 1.05);
      r.x = damp(r.x, o.x + sin(r.za) * D, 16, dt); r.y = damp(r.y, TT.ZIP.y(u) - cos(r.za) * D, 12, dt); r.vx = cos(r.za) * D * r.zw; r.th = damp(r.th, clamp(r.zw * .12, -.4, .4), 8, dt); r.vy = 0; r.air = 1; r.fl = 0; r.safe = max(r.safe, .12); r.on = 'road'; this.things(r, F, dt); r.hw = F.hw;
      if (r.s >= s0 + L - .5 || r.finish) { r.zip = 0; r.air = 1; r.ramp = 1; r.trick = 0; r.vy = 4.4; r.vx *= .5; boost(r, .7, 1.3); this.push(r, .12); this.e('zipoff', r); } return true;
    },
    /* ---- gift boxes: a second one turns the item that is held into a golden one ---- */
    boxed(r, gold) {
      if (r.spinT > 0) { if (gold) r.spinG = 1; return; } if (!r.item) { r.spinT = r.bot ? .9 : 1.15; r.spinG = gold; return; }
      if (r.P === 'pouch' && !r.bag) { const was = r.item; r.item = null; r.bag = this.draw(r); r.item = was; r.bagG = gold; this.e('bag', r, { k: r.bag, g: gold }); return; }
      if (!r.gold) { r.gold = 1; this.e('gold', r, { k: r.item }); } else this.gain(r, .25);
    },
    /* every step of a runner of one's own */
    more(r, dt, F, hw) {
      const t = this.t; if (!(r.sk > 0) && r.K !== r.K0) r.K = r.K0; if (r.shG && !(r.shield > 0)) r.shG = 0; if (r.mirG && !(r.mirror > 0)) r.mirG = 0; if (r.P === 'milk' && !r.finish && t > 0) this.gain(r, dt * .03);
      if (r.ach > 0 && (r.achT -= dt) <= 0) { r.achT = .72; r.ach--; if (!r.zip) { if (!r.air) { r.vy = 3.1; r.air = 1; r.y += .02; } r.v *= .74; r.slow = max(r.slow, .28); r.dashT = 0; r.combo = 0; } this.e('sneeze', r); }
      if (r.mole > 0) r.moleOn = 1; else if (r.moleOn) { r.moleOn = 0; r.veil = 0; r.vy = 5.4; r.air = 1; r.y += .02; r.ramp = 1; r.trick = 0; r.safe = max(r.safe, .8); this.e('moleup', r, { s: r.s, x: r.x }); this.moleUp(r, r.s, r.x); }
      if (this.rivers && r.y < 3) for (const o of this.T.near(r.s)) if (o.kind === 'river' && abs(r.s - o.s) < o.hl) { if (!(r.raft > 0) && !r.finish) this.e('rafton', r, { s: r.s, x: r.x }); r.raft = .25; }
      if (!(r.sk > 0)) return; const k = r.K;
      if (k === 'herd') { if (this.tick % 3 === 0) this.clear(r, r.s + 2, r.s + 9.5, 3, r.x, 1.9); }
      else if (k === 'kick') { if (this.tick % 2 === 0) this.kicks(r); }
      else if (k === 'fever') r.energy = min(C.SEG, r.energy + dt * .14);
      else if (k === 'tailing' && r.tq >= 0) { const q = this.R[r.tq], d = q ? q.s - r.s : -1; if (!q || q.finish || q.out || d < 1.9 || d > 60 || r.sk < .1) { const got = d > 0 && d < 4; r.sk = 0; r.tq = -1; boost(r, got ? 1.3 : .9, got ? 1.5 : 1.32); this.push(r, .3); r.safe = max(r.safe, .5); if (got) this.e('sling', r); } else { r.boost = max(r.boost, .15); r.boostK = max(r.boostK, 1.45); } }
    },
    /* skills that steer */
    lead3(r, st, dt) {
      if (r.K === 'dodge' && !r.bot) { const b = r.pilot || (r.pilot = new TT.Bot(4, 5 + r.id, { greed: .7, dash: 0 })), was = r.inp, I = r.inp = { steer: 0, jump: 0, dash: 0, item: 0, skill: 0 }; b.think(this, r, dt); r.inp = was; if (I.jump) this.jump(r); return clamp(I.steer + st * .25, -1, 1); }
      if (r.K === 'tailing' && r.tq >= 0) { const q = this.R[r.tq]; if (q) return clamp((q.x - r.x) * .9 + st * .25, -1, 1); } return st;
    },
    /* on somebody's back: a leap, a ride, and a push off */
    riding(r, dt, hw) {
      const q = this.R[r.hq]; if (!(r.sk > 0) || r.K !== 'hitch' || !q || q.finish || q.out || q.splash > 0 || q.zip) { r.hq = -1; r.sk = 0; r.K = r.K0; r.vy = 6.2; r.air = 1; r.ramp = 1; r.trick = 0; r.v = max(r.v, 13); r.safe = max(r.safe, .9); boost(r, 1.5, 1.5); this.push(r, .25); this.e('hopoff', r); return false; }
      const u = r.hu = min(1, r.hu + dt / .6), e = u * u * (3 - 2 * u); r.hs += r.v * dt; r.s = lerp(r.hs, q.s - .10, e); r.x = lerp(r.hx, q.x, e); r.y = lerp(r.hy, q.y + .56 * (q.big > 0 ? 1.7 : q.tiny > 0 ? .6 : 1), u) + sin(u * PI) * 1.5; r.v = u < 1 ? max(r.v, 14) : q.v; r.vx = q.vx; r.vy = 0; r.air = 1; r.ramp = r.trick = 0; r.th = damp(r.th, q.th, 10, dt); r.st = q.st; r.fl = q.fl || 0; r.safe = max(r.safe, .15); r.hw = hw; return true;
    },
    /* the kangaroo: what stands in the way flies on ahead */
    kicks(r) {
      for (const o of this.T.near(r.s + 1.6)) { const c = TT.KINDS[o.kind].cls; if ((c !== 'hard' && c !== 'soft' && c !== 'light') || this.isGone(o)) continue; if (o.mv) { this.T.at(o, this.t); if (o.on === 0) continue; } else { o.cs = o.s; o.cx = o.x; o.cy = o.y; } const d = o.cs - r.s; if (d < -.3 || d > 2.9 + o.hl || abs(o.cx - r.x) > o.hw + .75 || o.cy > 1.4) continue;
        this.take(o, 9); this.gain(r, .06); this.e('kicked', r, { o: o.id, s: o.cs, x: o.cx }); const q = { k: 'flung', s: o.cs + .4, x: clamp(o.cx, r.x - 1, r.x + 1), v: max(r.v, 11) + 13, id: this.nid(r), look: o.kind }; this.e('drop', r, q); this.spawn(r, q, 0); return; }
    },
    moleUp(r, s, x) { for (const q of this.R) if (q !== r && !q.pup && !q.finish && abs(q.s - s) < 3 && abs(q.x - x) < 2.4 && !(q.big > 0) && !(q.safe > 0) && !this.guard(q, r.id)) { this.shove(q, side(q, x) * 5, .82, 0); if (!q.air) { q.vy = 4; q.air = 1; q.y += .02; } this.e('shoved', q, { by: r.id }); } },
    /* who is too heavy to be blown aside */
    shoo(q) { if (q.P !== 'heavy') return false; this.e('safe', q); return true; },
    /* ---- the skills ---- */
    act3(r, o, l, near, me) {
      const k = o.k, t = this.t;
      if (k === 'shower') { if (me) this.clear(r, o.s, o.s + 30, 14, undefined, 0, 1); near(.5, 26, q => { this.shove(q, side(q, o.x) * 5.5, .74, .75); q.stain = 0; this.e('soaked', q, { by: r.id }); }); }
      else if (k === 'hitch') { const q = this.R[o.to]; r.hq = -1; if (q && o.ok) { if (me) { r.hq = q.id; r.hu = 0; r.hs = r.s; r.hx = r.x; r.hy = r.y; r.zip = 0; } else r.hv = q.id; if (!q.pup) { q.load = r.sk; this.e('hitched', q, { by: r.id }); } } else { r.hv = -1; r.sk = min(r.sk, 2.6); if (me) boost(r, 2.6, 1.32); } }
      else if (k === 'tailing') { r.tq = o.to; if (me && !(o.to >= 0)) { r.sk = min(r.sk, 2.8); boost(r, 2.8, 1.3); } }
      else if (k === 'fever') { if (me) { r.energy = max(r.energy, .5); if (this.gears && r.gear < 4) { r.gear = 4; r.gm = 0; this.e('gear', r, { n: 4, d: 1 }); } } }
      else if (k === 'storm') { /* the own rain does not come back to the one who called it */ r.wetT = t + 6; if (me) r.wet = 0; near(.5, 90, q => { q.wet = max(q.wet, 4.6); q.wetT = t + 1; q.combo = 0; this.e('rained', q, { by: r.id }); }); }
      else if (k === 'treasure') { if (me) { if (r.item) { r.gold = 1; this.e('gold', r, { k: r.item }); } else { r.spinT = 0; r.item = this.items ? this.draw(r) : 'chili'; r.gold = 1; r.itemAt = t; this.e('item', r, { k: r.item, g: 1 }); } } }
    },
    /* others who come too close to a herd or to a kangaroo that kicks */
    aura() {
      /* the tail of the crocodile reaches whoever runs close behind it: they are swept aside, and it pushes itself off */
      const t = this.t; for (const p of this.R) if (p.P === 'tail' && !p.giant && p.tum <= 0 && p.v > 6 && !p.finish && !p.zip) for (const q of this.R) { const d = p.s - q.s; if (d < .25 || d > 2.4 || abs(q.x - p.x) > .8 || abs(q.y - p.y) > .9 || q.tailT > t || q.finish || q.giant || q.zip || q.tum > 0 || q.splash > 0 || q.veil > 0 || this.mates(p, q)) continue; q.tailT = t + 3; if (!p.pup) boost(p, .6, 1.24); if (q.pup || q.big > 0 || q.dashT > 0 || q.safe > 0) continue; this.shove(q, side(q, p.x) * 5, .80, 0); this.e('shoved', q, { by: p.id, k: 'tail' }); }
      for (const p of this.R) { if (!(p.sk > 0) || p.finish) continue; const herd = p.K === 'herd'; if (!herd && p.K !== 'kick') continue; for (const q of this.R) { if (q === p || q.pup || q.finish || q.splash > 0 || q.big > 0 || q.veil > 0 || q.zip || q.auT > this.t) continue; const d = q.s - p.s, ax = abs(q.x - p.x); if (herd ? d < 1.5 || d > 8.5 || ax > 2 : d < .1 || d > 2.3 || ax > 1) continue; q.auT = this.t + 1.3; if (this.guard(q, p.id)) continue; this.shove(q, side(q, p.x) * (herd ? 6 : 5), .8, .5); if (!herd && !q.air) { q.vy = 4.8; q.air = 1; q.y += .02; } this.e('shoved', q, { by: p.id }); } }
    },
    /* ---- the items ---- */
    fire3(r, o, l) {
      const k = o.k, g = o.g ? 1 : 0, me = !r.pup, S = q => this.shots.push(Object.assign({ id: o.id, k, x: o.x, y: 0, by: r.id, t: l, v: 0, g, f: o.f || 0 }, q)), others = (a, b, f) => { for (const q of this.R) if (q !== r && !q.pup && !q.finish && !(q.splash > 0) && q.s > o.s + a && q.s < o.s + b && !(q.big > 0) && !this.guard(q, r.id)) f(q); };
      if (k === 'board') { r.board = (g ? 9.5 : 6.5) - l; if (me) { r.sleep = r.slow = r.sticky = r.mudT = 0; boost(r, .6, g ? 1.4 : 1.28); } }
      else if (k === 'mush') others(-12, g ? 22 : 15, q => { if (q.P === 'calm') return; q.dizzy = g ? 3.3 : 2.4; q.combo = 0; this.e('dizzy', q, { by: r.id }); this.e('scored', r, { on: q.id, k }); });
      else if (k === 'pepper') others(.4, g ? 30 : 19, q => { q.ach = g ? 5 : 3; q.achT = .12 + q.id * .05; this.e('scored', r, { on: q.id, k }); });
      else if (k === 'bounce') { const v = max(o.v, 11) + 10; S({ s: o.s + 1 + v * l, v, vx: (o.d || 1) * 7.5, life: (g ? 5.2 : 3.6) - l, n: 0 }); }
      else if (k === 'rainbow') S({ s: o.s + 3, len: g ? 108 : 66, life: (g ? 10 : 7.5) - l });
      else if (k === 'mole') { r.mole = r.veil = (g ? 3.5 : 2.5) - l; if (me) { r.sleep = r.slow = r.sticky = r.tug = r.mudT = r.bees = r.dizzy = r.clocked = 0; r.trick = 0; if (r.air && !r.zip) r.vy = min(r.vy, -4); } }
      else if (k === 'clock') { this.cool.clock = this.t + TT.COOL.clock; for (const q of this.R) if (q !== r && !q.pup && !q.finish && !this.mates(q, r)) { if (q.shield > 0) this.unshield(q); else if (!(q.big > 0) && !(q.mole > 0) && !(q.rocket > 0) && !this.guard(q, -1)) { q.clocked = g ? 4.2 : 2.9; q.combo = 0; this.e('clocked', q, { by: r.id }); } } }
      else if (k === 'shrink') { this.cool.shrink = this.t + TT.COOL.shrink; for (const q of this.R) if (q !== r && !q.pup && !q.finish && q.place < r.place && !(q.big > 0) && !this.guard(q, r.id)) { q.tiny = g ? 5 : 3.6; q.combo = 0; this.e('tiny', q, { by: r.id }); } }
    },
    spawn3(q, o, l) { const k = o.k; if (k === 'flung') { q.v = o.v; q.s += o.v * l; q.life = 1.5 - l; q.y = .7; q.look = TT.KINDS[o.look] ? o.look : 'rock'; this.shots.push(q); return true; } return false; },
    /* thrown and laid things. true = done with it */
    fly3(q, dt, hit, end, score) {
      const T = this.T, k = q.k;
      if (k === 'bounce') { q.s += q.v * dt; q.x += q.vx * dt; const w = T.val(T.hw, q.s) - .1; if (abs(q.x) > w) { q.x = Math.sign(q.x) * w; if (q.vx * q.x > 0) { q.vx = -q.vx; this.e('boingwall', null, { s: q.s, x: q.x }); } } q.y = .42 * (q.g ? 1.5 : 1) + abs(sin(q.t * 6.5)) * .75; for (const r of this.R) if (r.id !== q.by && !q['h' + r.id] && hit(r, q.g ? 1.4 : 1, q.g ? 1.4 : .98, 1.7)) { q['h' + r.id] = 1; q.n++; q.vx = -q.vx; if (r.safe <= 0 && !(r.big > 0) && this.knock(r, 'spin', { kind: 'bounce', by: q.by })) { this.e('boing', r, { by: q.by }); score(r); } if (q.n >= (q.g ? 6 : 3)) { end(); break; } } if (!q.dead) this.sweep(q, .9, null); return true; }
      if (k === 'rainbow') { for (const r of this.R) if (!r.pup && !r.finish && !(r.splash > 0) && r.tum <= 0 && !r.zip && r.s > q.s - .5 && r.s < q.s + q.len && r.y < 1 && abs(r.x - TT.bow(T, q, r.s)) < (r.id === q.by ? 1.55 : 1.15)) { if (!(r.pad > .2)) this.e('pad', r); r.pad = max(r.pad, .35); r.bow = .2; } return true; }
      if (k === 'flung') { q.s += q.v * dt; q.y = .7 + sin(min(1, q.t * 1.4) * PI) * .7; for (const r of this.R) if (r.id !== q.by && hit(r, 1.1, 1.05, 1.6)) { end(); if (r.safe <= 0 && !(r.big > 0) && this.knock(r, 'crash', { kind: 'flung', by: q.by, vx: side(r, q.x) * 3 })) score(r); break; } if (!q.dead) this.sweep(q, .7, end); return true; }
      if (k === 'wave') { q.s += q.v * dt; for (const r of this.R) if (!r.giant && !q['h' + r.id] && hit(r, .55, 99, .42)) { q['h' + r.id] = 1; if (r.dashT > 0 || r.hot > 0 || r.big > 0) continue; if (r.safe <= 0) this.knock(r, 'trip', { kind: 'wave' }); } return true; }
      return false;
    },
    /* ---- teams: red and blue in turn; a friend of the same colour close by gives both a push ---- */
    teams() { if (this.rule === 'team') this.R.forEach((r, i) => { r.team = r.tm >= 0 ? r.tm : (r.g === undefined ? i : r.g) % 2; }); },
    teamScore() { const S = [0, 0]; for (const r of this.R) if (r.team >= 0) S[r.team] += TT.TEAMPTS[r.place - 1] || 0; return S; },
    /* the team that wins; when both have the same, the one with the first place */
    teamWon() { const S = this.teamScore(); if (S[0] !== S[1]) return S[0] > S[1] ? 0 : 1; const a = this.R.find(r => r.place === 1); return a ? a.team : 0; },
    five(a, b) { const dx = b.x - a.x, px = .62 - abs(dx); if (abs(b.s - a.s) > .85 || px <= 0) return; const sd = Math.sign(dx || (a.id < b.id ? 1 : -1)); if (!a.pup) a.x -= sd * px * .08; if (!b.pup) b.x += sd * px * .08; },
    rules3(dt) {
      const t = this.t, R = this.R; if (this.rule === 'team' && t > 2) for (const a of R) if (!a.pup && !a.finish && a.tum <= 0 && !(a.fiveT > t)) for (const b of R) if (b !== a && b.team === a.team && !b.finish && b.tum <= 0 && abs(a.s - b.s) < 1.8 && abs(a.x - b.x) < 1.6 && abs(a.y - b.y) < 1) { a.fiveT = t + 5; a.fives = (a.fives || 0) + 1; boost(a, .95, 1.33); this.gain(a, .3); this.charge(a, .06); this.push(a, .15); this.e('highfive', a, { by: b.id }); break; }
      const h = this.hot; if (!h || !this.auth || t < 0) return; const r = R[h.by], U = R.filter(q => !q.finish);
      if (r) { if (r.finish || r.out) { h.by = -1; h.next = t + 1; } else if (t >= h.at) { h.by = -1; h.next = t + 2.4; this.e('potatopop', r, { s: r.s, x: r.x }); this.popped(r); } else if (t > h.t && r.splash <= 0) { for (const q of U) if (q !== r && q.tum <= 0 && !(q.splash > 0) && !(q.veil > 0) && abs(q.s - r.s) < 1.4 && abs(q.x - r.x) < 1.1 && abs(q.y - r.y) < 1.1) { r.passed = (r.passed || 0) + 1; this.potatoTo(q, max(1.6, h.at - t)); break; } } }
      else if (t >= h.next && U.length > 1) { const L = U.slice().sort((a, b) => b.s - a.s), q = L[Math.floor(this.r() * min(3, L.length))]; if (L[0].s < this.T.len - 60) { h.d = this.r.r(7.5, 10.5); this.potatoTo(q, h.d); } else h.next = 1e9; }
    },
    potatoTo(q, left) { const h = this.hot; h.by = q.id; h.t = this.t + .85; h.at = this.t + left; this.e('potato', q, { n: left }); },
    popped(r) { r.burn++; if (r.pup) return; r.safe = 0; r.veil = 0; if (r.zip) return; if (this.knock(r, 'crash', { kind: 'potato', vx: side(r, 0) * 2 })) { r.v *= .5; r.vy = 5.6; } },
    /* news from another phone. true = it was one of these */
    hear3(t, r, o, late) {
      if (t === 'potato') { const h = this.hot; if (h && r) { h.by = r.id; h.at = this.t + clamp(+o.n || 5, .5, 12) - late; h.t = this.t + .8; h.d = max(h.d, +o.n || 0); } } else if (t === 'potatopop') { if (this.hot) { this.hot.by = -1; if (r) this.popped(r); } } else if (t === 'moleup') this.moleUp(r, r.s, r.x); else return false; return true;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
