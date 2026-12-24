/* The giant: a big crowned animal runs ahead of you and throws things. After a few throws it is out of breath and falls back: that is the moment to dash into it.
   Every such dash and every item that hits costs it a heart. When the last one is gone before the time is up, you have won. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, C = TT.RULES, P = TT.Race.prototype;
  /* who waits in which place, and what it does there */
  TT.BOSSES = {
    farm: { kind: 'pig', coat: 'a', atk: ['mudline', 'roll', 'wave'] }, beach: { kind: 'croc', coat: 'a', atk: ['roll', 'row', 'wave'] }, snow: { kind: 'penguin', coat: 'a', atk: ['iceline', 'row', 'wave'] }, town: { kind: 'tiger', coat: 'a', atk: ['row', 'bricks', 'wave'] },
    forest: { kind: 'hedgehog', coat: 'a', atk: ['roll', 'bricks', 'wave'] }, bamboo: { kind: 'panda', coat: 'a', atk: ['row', 'roll', 'bricks', 'wave'] }, candy: { kind: 'elephant', coat: 'a', atk: ['mudline', 'row', 'bricks', 'wave'] }, moon: { kind: 'calf', coat: 'a', atk: ['roll', 'iceline', 'row', 'wave'] },
  };
  /* what hurts it, and with which skills one can run into it */
  const HURT = { hit: 1, mudhit: 1, pelted: 1, stung: 1, shoved: 1, steamed: 1, scared: 1, soaked: 1, rained: 1, boing: 1, dizzy: 1, sneeze: 1 }, RAM = ['rollup', 'spikes', 'wheel', 'kick', 'herd', 'chomp', 'gale', 'fleece', 'dodge', 'tailing', 'halo'];
  Object.assign(P, {
    giantInit(G, o) { G.hpMax = G.hp = o.hearts || Math.round(TT.lv([5, 7, 9, 10, 11, 12], this.level)); this.limit = o.limit || 80 / Math.pow(this.pace, .8); G.giant = 1.9; G.tired = 0; G.thr = 0; G.dodge = 0; G.s = G.ps = 19; G.x = G.px = 0; G.stun = 0; G.hitT = 0; G.at = 3.2; G.tx = 0; G.txT = 1; G.rnd = TT.rng((o.seed || 1) * 23 + 1); G.atk = o.atk || TT.BOSSES.farm.atk; G.now = null; G.last = ''; G.n = 0; G.line = null; G.bot = null; },
    /* it has been hit */
    struck(r, t, o) {
      if (!HURT[t] || r.finish || !(r.hp > 0) || this.t < r.hitT) return; r.hitT = this.t + 1.75; r.hp--; r.stun = 1.3; r.tired = 0; r.thr = 0; r.now = null; r.line = null; r.at = max(r.at, 1.6); r.bees = r.wet = r.sleep = r.slow = r.mudT = r.dizzy = r.ach = r.sticky = r.tug = 0; const me = this.R.find(q => !q.giant); if (me && !me.pup) { this.gain(me, .45); this.push(me, .25); this.charge(me, .12); me.score++; }
      this.ev.push({ t: 'bosshit', r: r.id, n: r.hp }); if (r.hp <= 0) { r.finish = this.t + .01; r.place = 2; r.down = 1; this.done += 2; me.finish = this.t; me.place = 1; this.ev.push({ t: 'bossdown', r: r.id }, { t: 'finish', r: me.id, place: 1, time: me.finish }); }
    },
    /* you run into it */
    ram(a, b) {
      const G = a.giant ? a : b, m = a.giant ? b : a; if (m.pup || m.finish || G.finish || m.tum > 0 || m.leap > 0) return; const ds = m.s - G.s, dx = m.x - G.x; if (abs(ds) > 1.65 || abs(dx) > 1.15 || m.y > 1.9) return; const sd = Math.sign(dx || 1);
      if (m.dashT > 0 || m.hot > 0 || m.big > 0 || m.rocket > 0 || m.pad > 0 || (m.sk > 0 && RAM.includes(m.K))) { if (this.t >= G.hitT) { this.e('ram', m, { s: G.s, x: G.x }); this.struck(G, 'hit'); m.dashT = 0; m.v *= .6; m.safe = max(m.safe, 1); m.vx = sd * 3; G.v = max(G.v, m.v + 9); G.vy = 5; G.y = max(G.y, .02); G.air = 1; } }
      else if (!(m.ramT > this.t)) { m.ramT = this.t + .8; m.vx = sd * 6; m.v *= .72; this.e('bump', m, { b: G.id, p: 3 }); } m.x += (sd * 1.18 - dx) * .3;
    },
    giantRun(r, dt) {
      const t = this.t, T = this.T, me = this.R.find(q => !q.giant); for (const k of TT.TICK) if (r[k] > 0) r[k] = max(0, r[k] - dt); r.stun = max(0, r.stun - dt); const hw = r.hw = T.val(T.hw, r.s), rnd = r.rnd;
      if (r.finish) { r.v = damp(r.v, r.away ? 14 : 0, 2.4, dt); r.s = min(r.s + r.v * dt, T.len + 60); if (r.air) { r.vy -= C.G * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = 0; r.air = 0; } } r.vx = 0; r.th = damp(r.th, 0, 5, dt); return; }
      /* keeps ahead of you; after a hit it staggers and you catch up, and out of breath it lets you come close */
      if (r.tired > 0) r.tired = max(0, r.tired - dt); r.mv = damp(r.mv === undefined ? me.v : r.mv, me.v, 1.1, dt); const gap = r.s - me.s, rage = 1 - r.hp / r.hpMax, want = r.tired > 0 ? 2.6 : 14.5 - rage * 1.5 + sin(t * .6) * 1.8, tv = r.stun > 0 ? 3.6 * this.pace : r.tired > 0 ? clamp(r.tv + (want - gap) * 1.5, r.tv - 8.5, r.tv + .8) : clamp(r.mv + (want - gap) * .9, 4, C.V * this.pace * 1.7); const off = gap < 3 && t < r.hitT; r.v = damp(r.v, off ? max(tv, me.v + (3.2 - gap) * 2.6) : tv, off ? 9 : r.stun > 0 ? 5.5 : r.tired > 0 ? 5 : 2.4, dt); r.s += r.v * dt; r.top = max(r.top, r.v);
      if ((r.txT -= dt) <= 0) { r.txT = rnd.r(1, 2.2); r.tx = rnd.r(-1, 1) * (hw - 1.3); } if (r.line) r.tx = sin(t * 4.2) * (hw - 1.4); r.vx = damp(r.vx, r.stun > 0 || r.tired > 0 ? 0 : clamp((r.tx - r.x) * 2, -5.5, 5.5), 6, dt); r.x = clamp(r.x + r.vx * dt, -hw + 1, hw - 1); r.st = clamp(r.vx / 6, -1, 1); r.th = damp(r.th, clamp(Math.atan2(r.vx, max(r.v, 5)), -.6, .6), 10, dt);
      if (r.air) { r.vy -= C.G * dt; r.y += r.vy * dt; if (r.y <= 0 && r.vy < 0) { r.y = 0; r.air = 0; r.vy = 0; this.e('land', r, { v: 9 }); if (r.stomp) { r.stomp = 0; this.toss({ k: 'wave', s: r.s - .8, x: 0, v: -1.5, life: 3.4 }); this.ev.push({ t: 'stomp', r: r.id, s: r.s, x: r.x }); } } }
      if (this.tick % 4 === 0) this.clear(r, r.s - .6, r.s + 4.4, 4, r.x, .8);
      /* what it throws: first it lifts itself up, then it comes */
      if (r.dodge > 0 && (r.dodge -= dt) <= 0 && !(me.tum > 0) && !me.finish) { this.gain(me, .4); this.charge(me, .06); me.dodged = (me.dodged || 0) + 1; this.e('dodged', me); } if (me.tum > 0) r.dodge = 0;
      if (r.s >= T.len - 2 || t >= this.limit) { r.finish = t; r.away = 1; r.place = 1; me.finish = t + .01; me.place = 2; this.done += 2; this.ev.push({ t: 'bossaway', r: r.id }, { t: 'finish', r: me.id, place: 2, time: me.finish }); return; }
      if (r.stun > 0 || r.tired > 0 || t < 1) return; if (r.line && (r.line.t -= dt) <= 0) { r.line.t = .27; this.toss({ k: r.line.k, s: r.s - 1.6, x: r.x, life: 7 }); if (--r.line.n <= 0) r.line = null; }
      if (r.now) { if ((r.now.t -= dt) <= 0) { const k = r.now.k; r.now = null; this.launch(r, me, k, rage); r.thr++; r.dodge = 2.1; r.at = lerp(2.3, 1.5, rage) * TT.lv([1.35, 1.12, 1, .88, .78, .7], this.level); } } else if (!r.line && !r.air && r.thr >= (rage > .5 ? 3 : 2) && r.dodge < .9) { r.thr = 0; r.tv = min(r.mv, me.v, C.V * this.pace * 1.12); r.tired = TT.lv([3.4, 3, 2.6, 2.3, 2.1, 1.9], this.level); r.at = 1; this.e('bosstired', r); } else if (!r.line && !r.air && (r.at -= dt) <= 0 && gap > 7 && me.tum <= 0 && r.s < T.len - 30) { const L = r.atk.filter(k => k !== r.last), k = r.last = L[Math.floor(rnd() * L.length)] || r.atk[0]; r.now = { k, t: .55 }; this.e('bosswind', r, { k }); }
    },
    toss(q) { this.shots.push(Object.assign({ id: 7e6 + ++this.giant.n, y: 0, by: this.giant.id, t: 0, v: 0, f: 0, g: 0 }, q)); },
    launch(r, me, k, rage) {
      const w = this.T.val(this.T.hw, r.s) - .8, rnd = r.rnd, s = r.s - 1.3; this.e('bossthrow', r, { k });
      if (k === 'roll') { const n = rage > .55 ? 3 : 2; for (let i = 0; i < n; i++) this.toss({ k: 'stray', by: -1, s: s - i * .6, x: clamp(me.x + me.vx * .5 + [0, 2.5, -2.5][i] + rnd.r(-.4, .4), -w, w), v: 3.8 + rage * -1.2, life: 6 }); }
      else if (k === 'row') { const gx = rnd.r(-w + 1, w - 1); for (let x = -w; x <= w + .1; x += (2 * w) / Math.max(3, Math.round(w))) if (abs(x - gx) > 1.55) this.toss({ k: 'stray', by: -1, s, x, v: 4.2 - rage, life: 6 }); }
      else if (k === 'bricks') { const gx = rnd.r(-w + 1, w - 1), n = Math.ceil(w * 2 / 1.24); for (let i = 0; i <= n; i++) { const x = lerp(-w, w, i / n); if (abs(x - gx) > 1.6) this.toss({ k: 'brick', s, x, life: 5, v2: i % 3 }); } }
      else if (k === 'mudline' || k === 'iceline') r.line = { k: k === 'mudline' ? 'puddle' : 'icepatch', n: 6, t: 0 };
      else if (k === 'wave') { r.stomp = 1; r.vy = 8.4; r.air = 1; r.y = .02; }
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
