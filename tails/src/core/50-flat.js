/* The straight track: one flat lane that comes towards you, faster and faster. No drawing here.
   Metres: x -3.3 (left wall) .. 3.3 (right wall), s = way along the lane. step(dt) moves everything on; what happened is left in ev.
   t = the player's clock, c = the clock of the things on the lane (it stands still while they are frozen). */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, sgn = Math.sign, PI = Math.PI, W = 3.3;
  const F = TT.FLAT = { W, R: .40, V0: [4.6, 5.8, 7.2, 8.8, 10.4], TOP: [11, 12.2, 13.6, 15.2, 16.8], ZONE: 220, ZONES: 14, AIR: .62, HIGH: 1.05, STAR: 5, NEED: 24, MORE: [22, 34, 9], FRUIT: { bar: .7, pow: .012, far: .4, nib: .14, reach: 1.1 }, HEARTS: 3, GIANT: 9.4, UPS: ['shield', 'magnet', 'slow', 'tiny', 'x2', 'wings', 'freeze', 'rain', 'pal', 'chili', 'grow', 'ghost', 'drum', 'milk', 'peas', 'heart'], LONG: { shield: 1, magnet: 8, slow: 5, tiny: 7, x2: 9, wings: 4.5, freeze: 6, rain: 5, pal: 10, chili: 2.6, grow: 4.5, ghost: 4.5, peas: 5 } };
  /* kinds of things: low = one can hop over it, soft = no harm, stay = still there after a blow, long = a long wall that one can also touch from the side */
  const LOW = { log: 1, pit: 1, low: 1, belt: 1, barrel: 1 }, UNDER = { log: 1, barrel: 1, low: 1, arm: 1, gate: 1, slider: 1 }, SOFT = { snack: 1, up: 1, belt: 1, pad: 1, ice: 1, spring: 1, toss: 1, mud: 1 }, MOVES = { slider: 1, arm: 1, gate: 1, jaws: 1, cross: 1, bounce: 1, puff: 1 }, STAY = { pit: 1, gate: 1, arm: 1, jaws: 1, cross: 1, puff: 1, mid: 1, side: 1, rocket: 1 }, LONG = { mid: 1, side: 1 };
  TT.FLATK = { wall: 'a wall', rock: 'a round thing', slider: 'moves from side to side', arm: 'turns', ball: 'rolls towards you', pit: 'a hole', log: 'across the lane, hop', gate: 'on and off', jaws: 'opens and shuts', low: 'a low block', belt: 'pushes to one side', pad: 'faster', cross: 'small ones cross the lane', bounce: 'a ball from wall to wall', drop: 'falls from above', ice: 'no grip', mid: 'a wall in the middle', side: 'the lane gets narrow', spring: 'throws you high up', barrel: 'rolls towards you, hop', puff: 'grows and shrinks', mud: 'slow, mud or water' };
  /* the pieces of the lane: from which metre on, then the places where they come more often
     (0 farm, 1 candy, 2 sea floor, 3 desert, 4 city, 5 moon, 6 snow, 7 jungle, 8 toys, 9 clouds, 10 beach, 11 water town, 12 forest, 13 bamboo) */
  const ROW = { rocks: [0], wall: [0], log: [40, 0, 7, 12, 13], mud: [55, 0, 7, 10, 11, 12], zig: [60], cross: [70, 0, 2, 6, 10, 11, 12], pits: [90, 3, 7, 10, 11], mid: [110, 4, 8, 11, 13], slider: [130, 8], spring: [150, 1, 5, 9, 10], bounce: [170, 1, 6, 8, 10], ball: [190, 6, 12], ice: [200, 6, 6], belt: [230, 4, 8], barrel: [240, 0, 3, 12, 13], puff: [260, 1, 2, 9, 10], arm: [280, 7, 13], narrow: [300, 3, 4, 11], drop: [320, 5, 3, 7, 12], gate: [340, 4, 5, 9], jaws: [420, 2, 11], twin: [520], blocks: [620, 8, 11] };
  TT.FLATROW = Object.keys(ROW);
  /* where a puddle is water and not mud */
  const WET = [0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1];
  /* what happens now and then on the way, and where it fits best */
  const NEWS = { rockets: [4, 5, 8], wind: [3, 6, 9, 10, 13], dark: [2, 4, 7, 12], party: [0, 1, 9, 11] };
  TT.FLATNEWS = Object.keys(NEWS);
  class Flat {
    /* o: seed, speed 0..4, zone (the first place), stay (all the way in that place), goal (metres, a stage), giant (metre where a giant waits in a stage),
       kind (the animal: its body counts here as in the 3D races), what 51-flatmore.js uses: rule, perk and skill of the animal, sw (the switches), and net: a race with friends (53-flatfar.js), where the lane must be the same on every phone */
    constructor(o) {
      const A = o && TT.ANIMALS[o.kind], n = A ? A.st : { acc: 1, turn: 1, dash: 1, fl: 1 }; o = o || {}; this.o0 = o; this.kd = A ? o.kind : ''; this.bk = TT.bulk(o.kind); this.nim = 1 + (n.turn - 1) * .6; this.quick = 1 + (n.acc - 1) * .6; this.fast = n.fl || 1; this.dsh = n.dash; this.net = o.net ? 1 : 0; this.no = this.lay = 0; this.seed = o.seed || 1; this.r = TT.rng(this.seed * 7 + 3); this.q = TT.rng(this.seed * 13 + 5); this.fr = TT.rng(this.seed * 17 + 9); this.put = []; this.fs = 14; this.fn = [16, 19, 22].map(s => s + this.fr.r(0, 5)); this.sp = o.speed === undefined ? 1 : o.speed; this.t = this.c = 0; this.rate = 1; this.s = 0; this.v = this.base = F.V0[this.sp];
      this.p = { x: 0, px: 0, vx: 0, h: 0, air: 0, a0: F.AIR, big: 1, safe: 0, glide: 0 }; this.inp = { steer: 0, jump: 0, skill: 0 }; this.sw = o.sw || {}; this.rule = o.rule || ''; this.M = { v: 1, acc: 1, smash: 0, fly: 0, low: 0, ghost: 0, mag: 0, rate: 1, air: 1, big: 1, push: 1, grip: 1, size: TT.girth(this.bk), leaps: 0, over: F.HIGH }; this.hearts = F.HEARTS; this.star = 0; this.on = { star: 0 }; for (const k in F.LONG) this.on[k] = 0;
      this.snacks = this.combo = this.comboT = this.near = this.id = this.lane = this.rows = this.dead = this.slow = this.boost = this.wind = this.dark = this.rk = this.zone = this.beat = 0; this.top = this.v; this.L = []; this.ev = []; this.cnt = {}; this.seen = {}; this.at = 15; this.last = this.last2 = this.news = ''; this.upAt = 90; this.goal = o.goal || 0; this.B = null; this.bn = 0; this.pal = { x: 0 };
      /* the places in an order of their own every time */
      const O = this.ord = Array.from({ length: F.ZONES }, (a, i) => i), r = TT.rng(this.seed * 31 + 7); for (let i = O.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [O[i], O[j]] = [O[j], O[i]]; } if (o.zone !== undefined && o.zone >= 0) { O.splice(O.indexOf(o.zone), 1); O.unshift(o.zone); if (o.stay) O.length = 1; }
      this.giantAt = o.goal ? o.giant || 1e9 : o.giant || 420; this.newsAt = o.goal ? o.goal * .3 : 250; this.begin(o); while (this.at < 30) this.row();
    }
    place(s) { return this.ord[Math.floor(max(0, s) / F.ZONE) % this.ord.length]; }
    /* what the second half fills in */
    begin() {} mark(q) { q.no = ++this.no; } fx() { const M = this.M, on = this.on; M.v = max(on.star > 0 ? 1.5 : 1, this.boost > 0 ? 1.32 : 1); M.smash = on.star > 0 ? 1 : 0; M.fly = on.wings > 0 ? 1 : 0; M.mag = on.magnet > 0 || on.star > 0 ? 4.5 : 0; M.rate = on.freeze > 0 ? 0 : 1; } after() {}
    e(t, o) { this.ev.push(Object.assign({ t }, o)); this.cnt[t] = (this.cnt[t] || 0) + 1; }
    add(k, s, x, o) { const q = Object.assign({ id: ++this.id, k, s, x, hw: .5, hl: .3, ph: 0, z: this.place(s) }, o); q.x0 = x; if (this.lay) { this.mark(q); this.put.push(q); } if (!(this.goal && s + (LONG[k] ? q.hl : 0) > this.goal - 2.5)) this.L.push(q); return q; }
    /* how often a giant must be hit */
    hps() { return 3; }
    /* how hard it is here, 0 .. 1 */
    hard(s) { return clamp((s - 30) / 1500, 0, 1); }
    /* the usual speed after s metres */
    pace(s) { const a = F.V0[this.sp], b = F.TOP[this.sp]; return b - (b - a) * Math.exp(-s / 620); }
    /* the next piece of the lane */
    row() {
      const G = this, r = this.r, s = this.at; if (s >= this.giantAt) { this.B = { at: s, n: this.bn++, hp: this.hps(), max: this.hps(), x: 0, ph: r() * 6, s: 18, t: 0, next: 1.9, q: [], k: 0, hit: 0, on: 0 }; return; } this.lay = 1;
      const d = this.hard(s), v = this.pace(s), z = this.place(s), all = []; for (const k in ROW) { const q = ROW[k]; if (s < q[0] || k === this.last || (s >= 110 && k === this.last2)) continue; all.push(k); for (let i = 1; i < q.length; i++) if (q[i] === z) all.push(k, k); }
      const k = this.rows < 2 ? ['rocks', 'wall'][this.rows] : all[Math.floor(r() * all.length)]; this.last2 = this.last; this.last = k; this.rows++; this.seen[k] = (this.seen[k] || 0) + 1;
      const gap = lerp(2.7, 1.75, d), rest = v * lerp(1.05, .74, d), any = r() < .5 ? -1 : 1, rock = (y, x, R) => G.add('rock', y, x, { hw: R, hl: R, round: 1 }), snack = (y, x) => G.add('snack', y, x, { hw: .3, hl: .3 });
      const line = (a, b, xa, xb, n) => { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : .5; snack(lerp(a, b, u), lerp(xa, xb, u * u * (3 - 2 * u))); } };
      /* the way in: snacks lead to the gap */
      const way = x => { const n = clamp(Math.floor(rest * .55), 3, 5); if (r() < .72) line(s - rest * .52, s - .75, lerp(G.lane, x, .45), x, n); G.lane = x; }, hole = g2 => clamp(G.lane + (r() < .5 ? -1 : 1) * r.r(1.1, 3.1), -W + g2 / 2, W - g2 / 2);
      const wall = (y, x, g2, kd, hl) => { const a = x - g2 / 2 + W, b = W - x - g2 / 2; if (a > .25) G.add(kd || 'wall', y, -W + a / 2, { hw: a / 2, hl: hl || .30 }); if (b > .25) G.add(kd || 'wall', y, W - b / 2, { hw: b / 2, hl: hl || .30 }); };
      const len = { /* each piece puts its things on the lane and says how long it is */
        rocks() { const n = 2 + Math.round(d * 2), D = max(2.3, v * .36); let y = s, x = G.lane; for (let i = 0; i < n; i++) { x = clamp(x + r.r(-1.9, 1.9), -W + .9, W - .9); let m = 1 + (r() < .4 + d * .5 ? 1 : 0); for (let q = 0; q < 8 && m; q++) { const rx = r.r(-W + .5, W - .5), R = r.r(.42, .62); if (abs(rx - x) > R + .86) { rock(y + r.r(-.3, .3), rx, R); m--; } } if (r() < .7) snack(y, x); y += D; } G.lane = x; return y - s - D; },
        wall() { const x = hole(gap); way(x); wall(s, x, gap); },
        twin() { const x = hole(gap), D = v * .62 + .8, y = clamp(x + (x > 0 ? -1 : 1) * r.r(1.2, 2.1), -W + gap / 2, W - gap / 2); way(x); wall(s, x, gap); wall(s + D, y, gap); line(s + D * .3, s + D * .7, lerp(x, y, .3), lerp(x, y, .7), 2); G.lane = y; return D; },
        log() { G.add('log', s, 0, { hw: W, hl: .24 }); const x = clamp(G.lane + r.r(-1, 1), -2.4, 2.4); let D = 0; line(s - 1.3, s + 1.3, x, x, 3); if (d > .35 && r() < .5) { D = v; G.add('log', s + D, 0, { hw: W, hl: .24 }); line(s + D - 1, s + D + 1, x, x, 3); } G.lane = x; return D; },
        zig() { const n = 2 + Math.round(d * 1.4), D = v * lerp(.74, .60, d) + .5, cov = lerp(3.5, 4.35, d); let sd = G.lane > 0 ? 1 : -1; for (let i = 0; i < n; i++) { G.add('wall', s + i * D, sd * (W - cov / 2), { hw: cov / 2, hl: .28 }); const x = -sd * (W - (2 * W - cov) / 2); snack(s + i * D, x); snack(s + i * D - .8, x); G.lane = x; sd = -sd; } return (n - 1) * D; },
        pits() { const x = hole(1.9); way(x); if (r() < .4) { G.add('pit', s, 0, { hw: W, hl: clamp(v * .13, .7, 1.3) }); line(s - 1.1, s + 1.1, x, x, 3); } else for (const c of [-2.2, 0, 2.2]) if (abs(c - x) > 1.62) G.add('pit', s + r.r(-.25, .25), c, { hw: .92, hl: .72 }); },
        slider() { const n = d > .45 && r() < .6 ? 2 : 1, D = v * .72, w = lerp(.85, 1.25, d); for (let i = 0; i < n; i++) G.add('slider', s + i * D, 0, { hw: w, hl: .34, amp: W - w - .05, w: (i ? -1 : 1) * lerp(1.3, 2.2, d), ph: r() * 6.3 }); if (r() < .6) line(s - 2, s + 2, G.lane, G.lane * .6, 4); return (n - 1) * D; },
        ball() { const n = 1 + Math.round(r.r(0, 1) + d); for (let i = 0; i < n; i++) G.add('ball', s + 5 + i * v * .55, i ? clamp(G.lane + any * r.r(1.4, 3), -2.6, 2.6) : clamp(G.lane + r.r(-.4, .4), -2.6, 2.6), { hw: .62, hl: .62, round: 1, vy: -lerp(1.6, 3.4, d) }); return n * v * .5; },
        /* mud or water that holds you back, with a dry way through */
        mud() { const n = 2 + Math.round(d), D = max(2.6, v * .42); let x = G.lane; for (let i = 0; i < n; i++) { x = clamp(x + r.r(-1.8, 1.8), -2.2, 2.2); for (const c of [-1, 1]) { const w = r.r(.85, 1.25), a = x + c * (w + .72); if (abs(a) < W - .5) G.add('mud', s + i * D + r.r(-.4, .4), a, { hw: w, hl: r.r(.75, 1.15), wet: WET[z] }); } snack(s + i * D, x); if (d > .3 && r() < .45) rock(s + i * D + D * .5, clamp(x + any * r.r(1.5, 2.6), -2.8, 2.8), .46); } G.lane = x; return (n - 1) * D; },
        belt() { const D = 4.6, x = -any * r.r(.2, 1.9); G.add('belt', s + D / 2, 0, { hw: W, hl: D / 2, dir: any }); rock(s + D * .55, x + any * 1.75, .55); rock(s + D * .9, clamp(x - any * 1.7, -2.8, 2.8), .5); line(s + 1, s + D - .6, x, x, 4); G.lane = x; return D; },
        arm() { const x = r.r(-.7, .7); G.add('arm', s + .6, x, { hw: 2.05, hl: .20, w: any * lerp(1.25, 2.1, d), ph: r() * 6.3 }); if (r() < .6) line(s - 2.4, s - 1, G.lane, x > 0 ? -2.6 : 2.6, 3); return 1.6; },
        gate() { const per = lerp(2.3, 1.7, d); for (const c of [-1, 1]) G.add('gate', s, c * (W / 2 + .1), { hw: W / 2 - .1, hl: .16, per, ph: c === any ? per / 2 : 0 }); },
        jaws() { const x = r.r(-1.3, 1.3), per = lerp(2.4, 1.8, d); way(x); G.add('jaws', s, x, { hw: W, hl: .34, per, ph: r() * per, open: lerp(2.7, 2.3, d) }); },
        blocks() { const x = hole(1.5), n = 5; way(x); for (let i = 0; i < n; i++) { const c = lerp(-W + .6, W - .6, i / (n - 1)); if (abs(c - x) > 1.35) G.add(r() < .5 ? 'low' : 'rock', s + (i % 2) * .5, c, { hw: .5, hl: .5, round: 1 }); } },
        /* small ones walk across, one after the other */
        cross() { const n = d > .5 ? 3 : 2, w = lerp(.9, 1.9, d), one = (y, dir) => G.add('cross', y, 0, { hw: W, hl: .36, R: .36, n, w: dir * w, ph: r() * 8 }); one(s, any); if (d > .25 && r() < .5) { one(s + v * .42 + 1, -any); return v * .42 + 1; } if (r() < .5) line(s - 2.2, s + 1.4, G.lane, G.lane * .7, 4); },
        /* two ways: one with more snacks and more in the way, one that is easy */
        mid() { const D = v * 1.15 + 3.5, a = any, k2 = r() < .5 ? .72 : 2.72, k3 = 3.44 - k2; G.add('mid', s + D / 2, 0, { hw: .16, hl: D / 2 }); rock(s + D * .32, a * k2, .5); rock(s + D * .74, a * k3, .5); for (let i = 0; i < 4; i++) snack(s + D * (.24 + i * .055), a * k3); for (let i = 0; i < 3; i++) snack(s + D * (.68 + i * .055), a * k2); if (r() < .5) G.up(s + D * .95, a * 1.72); else line(s + D * .88, s + D, a * k2, a * 1.72, 3); rock(s + D * .55, -a * (r() < .5 ? .72 : 2.72), .46); snack(s + D * .3, -a * 1.72); snack(s + D * .85, -a * 1.72); G.lane = a * 1.72; return D; },
        /* a trampoline, then something one can fly over */
        spring() { const x = hole(1.7), D = v * .62, g2 = gap * .95, y = clamp(x + (x > 0 ? -1 : 1) * r.r(1.4, 2.6), -W + g2 / 2, W - g2 / 2); way(x); G.add('spring', s, x, { hw: .82, hl: .62 }); wall(s + D, y, g2); line(s + 1.6, s + D + 1.6, x, x * .6, 5); G.lane = x * .6; return D + (d > .4 ? 0 : .5); },
        bounce() { const n = d > .5 && r() < .5 ? 2 : 1, a = W - .58; for (let i = 0; i < n; i++) G.add('bounce', s + 2 + i * v * .6, 0, { hw: .56, hl: .56, round: 1, amp: a, w: (i ? -any : any) * lerp(2.1, 3.5, d), ph: r() * 4 * a, vy: -lerp(.5, 1.5, d) }); if (r() < .5) line(s - 1.4, s + 2, G.lane, G.lane * .5, 4); return 1.6 + (n - 1) * v * .6; },
        ice() { const D = lerp(6.5, 9, d), n = d > .45 ? 3 : 2; G.add('ice', s + D / 2, 0, { hw: W, hl: D / 2 }); let x = G.lane, sd = x > 0 ? 1 : -1; for (let i = 0; i < n; i++) { x = clamp(x + r.r(-1, 1), -2, 2); const y = s + D * (.38 + .6 * i / n); rock(y, clamp(x + sd * 1.62, -2.85, 2.85), .48); if (d > .3) rock(y + .4, clamp(x - sd * 1.72, -2.85, 2.85), .46); snack(y, x); snack(y - .8, x); sd = -sd; } G.lane = x; return D; },
        barrel() { const w = -lerp(1.8, 3.4, d), x = clamp(G.lane + r.r(-1, 1), -2.4, 2.4); let D = 3; G.add('barrel', s + 5, 0, { hw: W, hl: .33, vy: w }); if (d > .4 && r() < .45) { D += v * 1.2; G.add('barrel', s + 5 + v * 1.2, 0, { hw: W, hl: .33, vy: w }); } line(s - .4, s + 2.4, x, x, 3); G.lane = x; return D; },
        puff() { const big = lerp(1.1, 1.42, d), per = lerp(2.7, 1.9, d), ph = r() * per; for (const c of [-1, 1]) G.add('puff', s, c * 1.78, { hw: .45, hl: big, round: 1, big, per, ph: ph + (c > 0 ? per / 2 : 0) }); if (r() < .6) line(s - 2.2, s + 1.6, G.lane * .5, 0, 4); G.lane = 0; return .6; },
        narrow() { const g2 = lerp(3.4, 2.7, d), x = hole(g2), D = v * .8 + 2.4; way(x); wall(s + D / 2, x, g2, 'side', D / 2); if (d > .12) rock(s + D * .5, x + any * (g2 / 2 - .4), .4); if (d > .4) rock(s + D * .92, x - any * (g2 / 2 - .4), .4); for (let i = 0; i < 5; i++) snack(s + D * (.14 + i * .18), x - any * sin(i * .8) * (g2 / 2 - .75)); G.lane = x; return D; },
        /* a shadow grows, then something lands there */
        drop() { const n = 3 + Math.round(d * 2), D = max(2.1, v * .32); let y = s, x = G.lane; for (let i = 0; i < n; i++) { x = clamp(x + r.r(-1.6, 1.6), -W + .9, W - .9); let m = 1 + (r() < .35 + d * .4 ? 1 : 0); for (let q = 0; q < 8 && m; q++) { const rx = r.r(-W + .6, W - .6); if (abs(rx - x) > 1.46) { G.add('drop', y + r.r(-.3, .3), rx, { hw: .56, hl: .56, round: 1, fall: .8, from: v * 1.32 }); m--; } } if (r() < .6) snack(y, x); y += D; } G.lane = x; return y - s - D; }
      }[k]() || 0;
      if (this.rule === 'snack') line(s + len + rest * .25, s + len + rest * .85, G.lane, clamp(G.lane + r.r(-1.6, 1.6), -2.6, 2.6), 4);
      /* now and then a bonus, a faster strip, a heart when one is missing */
      if (s > this.upAt && !this.sw.plain) this.up(s + len + rest * .5, clamp(this.lane + r.r(-1.4, 1.4), -2.6, 2.6)); else if (r() < .13) this.add('pad', s + len + rest * .42, this.lane, { hw: .8, hl: .75 });
      this.at = s + len + rest + r.r(.6, 1.8); this.more(s + len);
      if (s > this.newsAt && this.giantAt - s > 70 && (!this.goal || this.goal - s > 60)) { const L = TT.FLATNEWS.filter(k => k !== this.news), M = L.concat(L.filter(k => NEWS[k].includes(z)), L.filter(k => NEWS[k].includes(z))); this.add('news', s + len, 0, { n: this.news = M[Math.floor(r() * M.length)], hw: 0, hl: 0 }); this.newsAt = s + r.r(190, 270); } this.lay = 0;
    }
    /* more fruit up to b, spread over the whole lane (MORE = metres between two rows of the same side, at least and at most; after so many metres without any, the next row comes earlier): short rows at the left, in the middle and at the right, where nothing stands or moves and no other fruit is near, so that one can always find some without going where everybody goes.
       It has luck of its own: what stands on the lane stays where it was. put = what was laid last, broken or eaten or not: with friends the fruit must lie in the same places on every phone */
    more(b) {
      const r = this.fr, G = this, E = W - .62, L = this.put = this.put.filter(q => q.s + q.hl > this.fs - 8), hard = (s, x) => L.some(q => { const d = abs(q.s - s); if (SOFT[q.k] || q.k === 'news' || q.vy || d > q.hl + 2.4) return 0; if (MOVES[q.k]) return d < q.hl + (q.k === 'arm' ? 2.3 : 1.2); if (q.k === 'drop') return d < 1.2 && abs(q.x - x) < 1.15; return G.away(q, x, s, .5, 0) < .28; }),
        free = (s, x) => !L.some(q => { const d = abs(q.s - s), a = abs(q.x - x); return q.k === 'snack' ? d < 1.5 && a < 1.45 : q.k === 'mud' ? d < q.hl + .3 && a < q.hw + .3 : (q.k === 'up' || q.k === 'pad' || q.k === 'spring') && d < q.hl + .7 && a < q.hw + .5; }) && !hard(s, x);
      let last = L.reduce((a, q) => q.k === 'snack' && q.s < this.fs ? max(a, q.s) : a, 0); const S = L.filter(q => q.k === 'snack' && q.s >= this.fs).map(q => q.s);
      for (let s = this.fs; s < b; s += .5) for (const j of [0, 1, 2]) {
        for (const q of S) if (q <= s && q > last) last = q; if (s < this.fn[j] && s - last < F.MORE[2]) continue; const x0 = clamp((j - 1) * 2.05 + r.r(-.5, .5), -E, E), x1 = clamp(x0 + r.r(-.6, .6), -E, E), n = r() < .5 ? 3 : 4, row = []; for (let i = 0; i < n; i++) { const y = s + i * 1.05, x = lerp(x0, x1, i / (n - 1)); if (y > b || !free(y, x)) break; row.push([y, x]); }
        if (row.length < 3 || hard(row[row.length - 1][0] + 1.2, x1) || hard(row[row.length - 1][0] + 2.2, x1)) continue; for (const q of row) { this.add('snack', q[0], q[1], { hw: .3, hl: .3 }); last = q[0]; } this.fn[j] = row[row.length - 1][0] + r.r(F.MORE[0], F.MORE[1]);
      } this.fs = max(this.fs, b);
    }
    /* a bonus: a different one every time, a heart now and then when one is missing */
    up(s, x) { if (this.sw.plain) return null; const r = this.r, L = F.UPS.filter(k => k !== 'heart' && k !== this.lastU && (s > 200 || !['wings', 'freeze', 'pal', 'ghost', 'peas', 'grow', 'drum'].includes(k))); let u = L[Math.floor(r() * L.length)]; if (this.hearts < F.HEARTS && r() < .45) u = 'heart'; else this.lastU = u; this.upAt = s + r.r(95, 150) * (this.P === 'luck' && !this.net ? .68 : 1); return this.add('up', s, x, { hw: .42, hl: .42, u }); }
    /* where a thing is right now: x, s, half width, half length, angle, and whether it can hurt */
    pose(q, t, o) {
      o = o || {}; o.x = q.x; o.s = q.s; o.hw = q.hw; o.hl = q.hl; o.a = 0; o.on = 1;
      switch (q.k) {
        case 'slider': o.x = q.x0 + sin(t * q.w + q.ph) * q.amp; break;
        case 'arm': o.a = t * q.w + q.ph; break;
        case 'gate': o.u = ((t + q.ph) % q.per + q.per) % q.per / q.per; o.on = o.u < .5 ? 1 : 0; break;
        case 'jaws': o.gap = q.open * clamp(.32 + 1.2 * (.5 - .5 * cos((t + q.ph) / q.per * 2 * PI)), .34, 1); break;
        case 'puff': o.u = .5 - .5 * cos((t + q.ph) / q.per * 2 * PI); o.hw = lerp(q.hw, q.big, o.u * o.u * (3 - 2 * o.u)); break;
        case 'bounce': { const a = q.amp, u = ((t * q.w + q.ph) % (4 * a) + 4 * a) % (4 * a); o.x = u < 2 * a ? u - a : 3 * a - u; o.dir = (u < 2 * a ? 1 : -1) * sgn(q.w); break; }
        case 'drop': o.u = q.t0 === undefined ? 0 : clamp((t - q.t0) / q.fall, 0, 1); o.on = o.u >= 1 ? 1 : 0; break;
      }
      return o;
    }
    /* the place of number i of the small ones that cross the lane */
    walker(q, i, t) { const P = 2 * (W + .9); return ((q.ph + i * P / q.n + q.w * t) % P + P) % P - P / 2; }
    /* how far the round body at (x, s) with radius r is from a thing (below 0 = inside) */
    away(q, x, s, r, t) {
      const o = this.pose(q, t, this.o || (this.o = {})); if (!o.on) return 9; let dx = x - o.x, ds = s - o.s;
      if (q.k === 'jaws') { const g2 = o.gap / 2, L = abs(dx); return (L < g2 ? hyp(g2 - L, max(0, abs(ds) - q.hl)) : max(0, abs(ds) - q.hl)) - r; }
      if (q.k === 'cross') { let m = 9; for (let i = 0; i < q.n; i++) m = min(m, hyp(x - this.walker(q, i, t), ds)); return m - q.R - r; }
      if (q.round) return hyp(dx, ds) - o.hw - r; if (o.a) { const c = cos(o.a), n = sin(o.a), a = dx * c + ds * n; ds = -dx * n + ds * c; dx = a; } return hyp(max(0, abs(dx) - o.hw), max(0, abs(ds) - o.hl)) - r;
    }
    get size() { return F.R * this.M.size * (this.on.tiny > 0 ? .62 : this.on.grow > 0 ? 1.7 : this.on.star > 0 ? 1.15 : 1); }
    /* over everything: high up from the trampoline or with wings */
    get high() { return this.p.h > this.M.over; }
    step(dt) {
      if (this.dead) return; const p = this.p, on = this.on, I = this.inp, B = this.B && this.B.on ? this.B : null; this.t += dt; this.fx(dt); if (this.dead) return; const M = this.M; this.rate = damp(this.rate, M.rate, 9, dt); if (this.rate < .01) this.rate = 0; const dc = dt * this.rate; this.c += dc;
      for (const k in on) if (on[k] > 0 && k !== 'shield') { on[k] = max(0, on[k] - dt); if (!on[k]) { if (k === 'wings') p.safe = max(p.safe, 1.3); this.e('off', { k }); } } for (const k of ['slow', 'boost', 'dark']) if (this[k] > 0) this[k] = max(0, this[k] - dt); if (p.safe > 0) p.safe = max(0, p.safe - dt); if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0; if (this.wind) { this.windT -= dt; if (this.windT <= 0) { this.wind = 0; this.e('calm'); } }
      /* speed */
      this.base = this.pace(this.s); const tv = this.base * M.v * (on.slow > 0 ? .68 : 1) * (this.slow > 0 ? .55 : 1) * (B ? .86 : 1) * this.mire; this.v = damp(this.v, tv, tv < this.v ? 5 : 2.6 * M.acc, dt); this.top = max(this.top, this.v); const s0 = this.s; this.s += this.v * dt;
      /* sideways: belts and the wind push, ice has no grip */
      const vm = (6.2 + this.v * .28) * this.nim, R = this.size, low = p.h < .1; let push = this.wind ? this.wind * 1.7 * min(1, this.windT, 5 - this.windT) : 0, grip = p.h > .05 ? 6 : this.sw.slick ? 3.4 : 11; this.mire = 1; if (low) for (const q of this.L) { if (q.k === 'belt' && abs(this.s - q.s) < q.hl) push += q.dir * 2.1; else if (q.k === 'ice' && abs(this.s - q.s) < q.hl) { grip = this.P === 'skate' ? 11 : 2.6; if (this.P === 'skate') this.mire = 1.16; } else if (q.k === 'mud' && hyp((p.x - q.x) / q.hw, (this.s - q.s) / q.hl) < .92) { this.mire = this.bog(q); if (!q.hit) { q.hit = 1; this.e('mud', { x: p.x, wet: q.wet }); } } } push *= M.push; grip = min(16, grip * M.grip);
      this.sliding = grip < 5; p.vx = damp(p.vx, I.steer * vm, grip, dt); p.px = p.x; p.x += (p.vx + push) * dt; if (abs(p.x) > W - R) { p.x = sgn(p.x) * (W - R); this.bump(p.vx); p.vx *= -.18; }
      /* up and down: a hop lasts as long at every speed */
      const can = p.h <= .02 && !(p.air > 0) || M.leaps && !M.fly; if (this.tapW > 0 && !I.jump) { this.tapW -= dt; if (this.tapW > 0 && can) I.jump = 1; } /* a tap just before landing is kept and hops as soon as it can */
      if (I.jump) { I.jump = 0; this.tapW = can ? 0 : TT.TAPW.air; if (can) { p.air = p.a0 = F.AIR * M.air * (M.leaps ? 1.25 : 1); p.big = M.big; if (p.h > .3) { const k = clamp(p.h / p.big, 0, 1); p.air = p.a0 * (.5 + .5 * Math.sqrt(1 - k)); } this.e('hop', { x: p.x }); } }
      if (M.fly) { p.h = damp(p.h, 1.7, 7, dt); p.air = 0; p.glide = 1; } else if (p.glide) { p.h = max(0, p.h - dt * 3.2); if (!p.h) { p.glide = 0; this.e('land', { x: p.x }); } } else if (p.air > 0) { p.air = max(0, p.air - dt); const u = 1 - p.air / p.a0; p.h = 4 * u * (1 - u) * p.big; if (!p.air) { p.h = 0; if (p.big > 1) p.safe = max(p.safe, .35); p.big = 1; if (this.P === 'air') this.boost = max(this.boost, .5); this.e('land', { x: p.x }); } }
      /* the friend who rolls beside you fetches what you cannot reach */
      if (on.pal > 0) { let tx = clamp(-p.x, -2.7, 2.7), m = 6; for (const q of this.L) if (q.k === 'snack' && !q.gone) { const ds = q.s - this.s, c = ds + abs(q.x - this.pal.x) * .4; if (ds > -.2 && c < m && abs(q.x - p.x) > .9) { m = c; tx = q.x; } } this.pal.x += clamp((tx - this.pal.x) * 9, -8, 8) * dt; }
      if (on.rain > 0 && (this.rainT = (this.rainT || 0) - dt) <= 0) { this.rainT = .11; this.add('snack', this.s + this.q.r(5.5, 14), this.q.r(-2.9, 2.9), { hw: .3, hl: .3, sky: this.t }); }
      if (this.rk > 0 && (this.rkT -= dc) <= 0) { this.rk--; this.rkT = lerp(1.7, 1.15, this.hard(this.s)); this.add('rocket', this.s - 3, p.x, { hw: .30, hl: .55, tw: 0 }); this.e('rocket', { x: p.x }); }
      this.giant(dt, dc); this.after(dt, dc); if (this.dead) return;
      /* everything on the lane */
      const high = this.high, hop = p.h > .24, n = this.L.length; let w = 0; for (let i = 0; i < n; i++) {
        const q = this.L[i]; let ds = q.s - this.s; if (q.k === 'rocket') this.fly(q, dt, dc); else { if (q.vy && (q.far || ds < 13)) { q.s += q.vy * dc; q.roll = (q.roll || 0) + q.vy * dc / q.hl; } if (q.vx) { q.x += q.vx * dc; if (abs(q.x) > W - q.hw) { q.x = sgn(q.x) * (W - q.hw); q.vx *= -1; } } }
        if (q.gone || q.s + max(q.hl, q.k === 'arm' ? q.hw : 0) < this.s - 4.5) continue; this.L[w++] = q; ds = q.s - this.s;
        if (q.k === 'drop') { if (q.t0 === undefined && ds < q.from) q.t0 = this.c; if (!q.land && q.t0 !== undefined && this.c >= q.t0 + q.fall) { q.land = 1; this.e('thud', { x: q.x, s: q.s, z: q.z }); } }
        if (abs(ds) > 3.2 + q.hl && !(q.k === 'snack' && M.mag > 2.8)) continue;
        if (q.k === 'news') { if (ds < 0 && !q.hit) { q.hit = 1; this.start(q.n, q); } continue; }
        if (q.k === 'snack' || q.k === 'up' || q.k === 'toss') {
          if (M.mag && q.k === 'snack' && abs(ds) < M.mag && (M.mag > 2 || abs(q.x - p.x) < M.mag)) { const d = hyp(p.x - q.x, ds) || 1, k2 = min(1, (13 + this.v) * dt / d); q.x += (p.x - q.x) * k2; q.s -= ds * k2; } const m = hyp(q.x - p.x, q.s - this.s);
          if (q.k === 'toss') { if (m < R + .55) { q.gone = 1; this.back(q); } } else if (m < R + (q.k === 'up' ? .5 : .42)) { q.gone = 1; if (q.k === 'up') this.take(q); else this.eat(q); } else if (on.pal > 0 && q.k === 'snack' && hyp(q.x - this.pal.x, ds) < .66) { q.gone = 1; this.eat(q, 1); } continue;
        }
        if (q.k === 'belt' || q.k === 'ice' || q.k === 'mud') continue; if (q.k === 'pad' || q.k === 'spring') { if (!q.hit && p.h < .2 && abs(ds) < q.hl && abs(q.x - p.x) < q.hw + .2) { q.hit = 1; if (q.k === 'pad') { this.boost = max(this.boost, q.mild ? .12 : 1.1); this.e('pad', { x: q.x }); } else { p.air = p.a0 = 1.25; p.big = 2.3; this.e('spring', { x: q.x, s: q.s }); } } continue; }
        if (high || M.ghost) continue; const lift = hop && LOW[q.k] || M.low && UNDER[q.k] || M.leaps && p.h > .24 || this.P === 'jump' && q.k === 'rock' && p.h > .5, a = this.away(q, p.x, this.s, R * .76, this.c);
        if (q.k === 'pit') { if (p.h > .06 || p.safe > 0 || M.smash || M.low || q.hit || this.P === 'float') continue; if (abs(p.x - q.x) < q.hw - .12 && abs(ds) < q.hl - .16) this.hit(q, 'fall'); continue; }
        /* a long wall: running into its end hurts, its side only holds you back */
        if (LONG[q.k] && a < 0 && !M.smash && !lift && this.s > q.s - q.hl + .22) { const e = q.hw + R * .76, sd = p.px < q.x ? -1 : 1; p.x = q.k === 'side' ? q.x - sgn(q.x) * e : q.x + sd * e; this.bump(p.vx); p.vx *= -.18; continue; }
        if (a < 0 && !lift) { if (M.smash) this.crush(q); else if (!(p.safe > 0)) this.hit(q, 'hit'); }
        else if (!q.near && ds < -.1 && s0 >= q.s - 1.5 && a > 0 && a < .30 && !lift && !(p.safe > 0) && q.k !== 'log' && q.k !== 'barrel' && !LONG[q.k]) { q.near = 1; this.near++; this.bar(1); this.charge(.05); if (this.P === 'draft') this.boost = max(this.boost, .55); this.e('near', { x: q.x, n: this.near }); }
      } for (let i = n; i < this.L.length; i++) this.L[w++] = this.L[i]; this.L.length = w;
      while (!this.B && this.at < this.s + 34) this.row(); if (this.goal && this.s >= this.goal && !this.dead) { this.dead = this.won = 1; this.fin = this.net ? this.over(this) : this.t; this.e('goal'); } const z = Math.floor(this.s / F.ZONE); if (z !== this.zone) { this.zone = z; if (this.ord.length > 1) this.e('zone', { n: z, z: this.place(this.s) }); }
    }
    /* a thing breaks. How much a puddle holds back. The skill gets nearer */
    crush(q) { q.gone = 1; this.e('smash', { k: q.k, no: q.no, x: this.pose(q, this.c, {}).x, s: q.s, z: q.z }); }
    bog() { return .6; } charge() {}
    bump(v) { if (abs(v) > 4 && !(this.bumpT > this.t)) { this.bumpT = this.t + .4; this.e('bump', { x: this.p.x, v: abs(v) }); } }
    /* a small event on the way */
    start(n, q) { const d = this.hard(this.s); if (n === 'rockets') { this.rk = 2 + Math.round(d * 2); this.rkT = .5; } else if (n === 'wind') { this.wind = (this.net && q ? Math.floor(q.s * 10) % 2 : this.q() < .5) ? -1 : 1; this.windT = 5; } else if (n === 'dark') this.dark = 6; else { this.on.rain = max(this.on.rain, 4); } this.e('news', { k: n }); }
    /* a rocket from behind: it follows for a moment, stands still, and shoots past */
    fly(q, dt, dc) { q.tw += dc; if (q.tw < 1) { q.s = this.s - 3; if (q.tw < .62) q.x = damp(q.x, this.p.x, 9, dc); } else { if (!q.go) { q.go = 1; q.v = 2; this.e('whoosh', { x: q.x }); } q.v += 40 * dc; q.s += (this.v * (this.rate ? 1 : 0) + q.v * this.rate) * dt; if (q.s > this.s + 17) q.gone = 1; } }
    /* the giant: it runs ahead, throws things, and the golden ones can be sent back. Three of them and it gives up */
    giant(dt, dc) {
      const b = this.B, p = this.p, r = this.q; if (!b) return; if (!b.on) { if (this.s < b.at - 8) return; b.on = 1; this.e('giant', { n: b.n }); } b.t += dt; b.hit = max(0, b.hit - dt); const h = clamp(this.hard(this.s) + b.n * .12, 0, 1), y = this.s + b.s - 1.1;
      if (b.down) { b.down += dt; if (b.down > 1.5) this.gone(); return; } if (b.away) { b.s += dt * 9; if (b.s > 20) this.gone(); return; } b.s = damp(b.s, F.GIANT, 2.4, dt); b.ph += dc * lerp(.95, 1.5, h); b.px = b.x; b.x = sin(b.ph) * (W - 1.25); if (b.t > 28 && this.rule !== 'boss') { b.away = 1; this.e('giantoff'); return; }
      if ((b.next -= dc) > 0 || (this.goal && this.goal - this.s < 14)) return; b.next = lerp(1.5, 1.02, h); if (!b.q.length) { const L = ['roll', 'fan', 'barrel', 'drops']; for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } b.q = [L[0], 'toss', L[1], 'toss', L[2], L[3], 'toss']; }
      /* what it throws comes nearer as fast at every speed of the lane */ const a = b.q.shift(), far = lerp(6.9, 9.8, h), own = this.base * .86, vy = own - far, T = (b.s - 1.1) / far, shot = vx => this.add('shot', y, b.x, { hw: .5, hl: .5, round: 1, vy, vx, far: 1 }); b.a = a; if (a === 'roll') shot(clamp((p.x - b.x) / T * .8, -3.2, 3.2)); else if (a === 'fan') for (const c of [-2.8, 0, 2.8]) shot(c); else if (a === 'barrel') this.add('barrel', y, 0, { hw: W, hl: .33, vy, far: 1 }); else if (a === 'drops') { const c = r() < .5 ? -1 : 1; [0, c * 1.9, -c * 1.9].forEach((x, i) => this.add('drop', this.s + this.v * (1.02 + i * .16), clamp(p.x + x, -2.7, 2.7), { hw: .56, hl: .56, round: 1, fall: .74, from: 99 })); } else this.add('toss', y, clamp(p.x + (r() < .5 ? -1 : 1) * r.r(.5, 1.9), -2.5, 2.5), { hw: .5, hl: .5, round: 1, vy: own - far * .8, far: 1 }); this.e('throw', { k: a, x: b.x, s: y });
    }
    /* sent back */
    back(q) { const b = this.B; if (!b || !b.on || b.down || b.away) return; b.hp--; b.hit = .6; this.bar(3); this.charge(.12); this.e('gianthit', { x: q.x, s: q.s, n: b.hp }); if (b.hp > 0) return; b.down = .001; this.beat++; for (const e of this.L) if (e.far) e.gone = 1; for (let i = 0; i < 14; i++) this.add('snack', this.s + 5 + i * .75, sin(i * .55) * 2.1, { hw: .3, hl: .3, sky: this.t }); if (this.hearts < F.HEARTS) this.hearts++; this.e('giantdown', { x: b.x, s: this.s + b.s }); this.bar(F.NEED); }
    gone() { this.B = null; this.at = this.s + 17; this.giantAt = this.goal ? 1e9 : this.at + (this.rule === 'boss' ? 70 : 600); this.newsAt = max(this.newsAt, this.at + 60); this.upAt = min(this.upAt, this.at + 30); this.lane = clamp(this.p.x, -2, 2); }
    bar(n) { if (this.on.star > 0) return; this.star = min(F.NEED, this.star + n); if (this.star >= F.NEED) { this.star = 0; this.on.star = F.STAR * this.dsh; this.e('star'); } }
    /* one fruit: some of the bar and of the skill, more of both for somebody far behind the first one (behind() in 52-flatrace.js) */
    behind() { return 0; }
    eat(q, pal) { const f = F.FRUIT, k = 1 + f.far * this.behind(); this.charge(f.pow * k); if (this.P === 'hoard') this.nib = max(this.nib, f.nib); this.combo++; this.comboT = 1.6; const n = this.on.x2 > 0 ? 2 : 1; this.snacks += n; this.bar(f.bar * k * (this.P === 'snack' ? 1.06 : 1)); this.e('snack', { x: q.x, s: q.s, n: this.combo, m: n, pal }); }
    take(q) { const u = q.u; if (u === 'heart') { if (this.hearts < F.HEARTS) this.hearts++; else this.snacks += 5; } else if (u === 'milk') this.bar(F.NEED * .6); else if (u === 'drum') this.clear(-1, 20, 0, 9, 'drum'); else { this.on[u] = F.LONG[u] * (this.P === 'pouch' && u !== 'shield' ? 1.35 : 1); if (u === 'pal') this.pal.x = clamp(-this.p.x, -2.6, 2.6); } this.e('up', { k: u, x: q.x, s: q.s }); }
    hit(q, how) {
      const p = this.p, o = this.pose(q, this.c, {}), P = this.P; q.hit = 1; if (!STAY[q.k]) { q.gone = 1; if (this.net) this.e('broke', { no: q.no }); } if (this.on.shield > 0) { this.on.shield = 0; p.safe = 1.1; this.e('pop', { x: p.x, k: q.k }); return; }
      if (q.k === 'rocket' && (P === 'spike' || P === 'tail')) { this.crush(q); return; } if (this.sk > 0 && this.skK === 'lives') { p.safe = .45; this.boost = max(this.boost, .7); this.e('nine', { x: p.x, s: q.s }); return; }
      this.dent(); this.lose(q, o, how);
    }
    /* a blow: big ones lose less speed than small ones. pal: it comes from a friend; that costs only half as much, and almost the same for everybody */
    dent(pal) { const P = this.P, tough = P === 'tough', feet = P === 'feet', b = this.bk * (pal ? .3 : 1), k = pal ? .5 : 1; this.p.safe = feet ? 2.4 : 1.9; this.slow = k * (tough || feet ? (pal ? .55 : .3) : .8 * (1 - .3 * b)); this.v *= 1 - k * (1 - (tough ? (pal ? .45 : .6) : .35 + .12 * b)); if (!tough) this.combo = 0; this.star = max(0, this.star - (tough ? 2 : 6)); }
    lose(q, o, how) { this.hearts--; this.e(how, { k: q.k, x: this.p.x, qx: o.x, s: q.s, z: q.z, n: this.hearts }); if (this.hearts <= 0) { this.dead = 1; this.e('over'); } }
    /* once more after the last heart */
    again() { this.dead = 0; this.hearts = 2; this.gap = F.GAP; this.p.safe = 3; this.slow = 0; this.used = (this.used || 0) + 1; this.v = max(this.v, F.V0[this.sp] * .6); for (const q of this.L) if (!SOFT[q.k] && q.k !== 'news' && abs(q.s - this.s) < 5) q.gone = 1; this.e('again'); }
  }
  TT.Flat = Flat; Flat.LOW = LOW; Flat.SOFT = SOFT; Flat.LONG = LONG;
  /* somebody who plays it: looks ahead over a grid of places and times and takes the safest way. sloppy 0 .. 1 = how late and how roughly */
  TT.FlatBot = class {
    constructor(k) { this.k = k || 0; this.x = 0; this.w = 0; this.r = TT.rng(5); }
    run(G, dt) {
      const N = 23, E = W - Math.max(.42, G.size + .02), M = 13, H = .095, p = G.p, v = G.v, st = 2 * E / (N - 1), lv = (6.2 + v * .28) * G.nim, mv = max(1, Math.floor(lv * H * .92 / st)), R = G.size * .76 + .10; if ((this.w -= dt) > 0) { G.inp.steer = clamp((this.x - p.x) * 3.2, -1, 1); return; } this.w = .05 + this.k * .22;
      const L = G.L.filter(q => (!SOFT[q.k] || q.k === 'toss') && q.k !== 'news' && q.s + q.hl > G.s - 3.2 && q.s - q.hl < G.s + v * M * H + 5 && q.k !== 'log' && q.k !== 'barrel' && !(q.k === 'pit' && q.hw > 2)), C = [], up = G.M.ghost ? G.on.ghost - .1 : G.M.fly ? Math.max(G.on.wings, G.sk) + .5 : p.big > 1 && p.air > 0 ? p.air - .16 : 0;
      if (G.M.leaps && p.h < .7 && p.air < p.a0 * .5 && G.sk > .3) G.inp.jump = 1;
      if (p.h <= 0 && G.L.some(q => { if (q.k !== 'log' && q.k !== 'barrel' && !(q.k === 'pit' && q.hw > 2)) return 0; const a = q.s - q.hl - G.s; return q.s > G.s && a < (v - (q.vy || 0) * G.rate) * .20 + .35; })) G.inp.jump = 1;
      for (let i = 0; i <= M; i++) {
        const t = i * H, row = new Float64Array(N), s = G.s + v * t, ct = G.c + t * G.rate; for (let j = 0; j < N; j++) {
          const x = -E + j * st; let c = 0; if (t >= up) for (const q of L) {
            const qs = q.s + (q.vy && (q.far || q.s - G.s < 13) ? q.vy * t * G.rate : 0); if (q.k === 'rocket') { if (t < 1.5 - q.tw && t > .9 - q.tw && abs(q.x - x) < .95) c += 40; continue; } if (abs(qs - s) > 3 + q.hl) continue; if (q.k === 'toss') { if (abs(qs - s) < v * H * .7 && abs(q.x - x) < .5) c -= 9; continue; }
            if (q.k === 'pit') { if (abs(q.x - x) < q.hw + .1 && abs(qs - s) < q.hl + .1) c += 50; continue; } const S = q.s, X = q.x, T0 = q.t0; q.s = qs; if (q.vx) q.x = clamp(q.x + q.vx * t * G.rate, -W + q.hw, W - q.hw); if (q.k === 'drop') q.t0 = -9; const a = G.away(q, x, s, R, ct); q.s = S; q.x = X; q.t0 = T0; if (a < 0) c += 60; else if (a < .55) c += (.55 - a) * 5;
          } for (const q of G.L) if ((q.k === 'snack' || q.k === 'up') && abs(q.s - s) < v * H * .6 && abs(q.x - x) < .4) c -= q.k === 'up' ? 1.6 : .5; row[j] = c + abs(x) * .02;
        } C.push(row);
      }
      let best = C[M]; const from = []; for (let i = M - 1; i >= 0; i--) { const b = new Float64Array(N), f = new Int8Array(N); for (let j = 0; j < N; j++) { let m = 1e9, a = j; for (let d = -mv; d <= mv; d++) { const n = j + d; if (n < 0 || n >= N) continue; const c = best[n] + abs(d) * .012; if (c < m) { m = c; a = n; } } b[j] = C[i][j] + m; f[j] = a; } best = b; from[i] = f; }
      let j = clamp(Math.round((p.x + E) / st), 0, N - 1); const j0 = j; let j1 = j; for (let i = 0; i < 3; i++) { j = from[i][j]; if (!i) j1 = j; } if (sgn(j1 - j0) !== sgn(j - j0)) j = j1; this.x = -E + j * st + (this.k ? this.r.r(-.5, .5) * this.k : 0); G.inp.steer = clamp((this.x - p.x) * 3.2, -1, 1);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
