/* The race itself: running, turning, jumping, falling over, snacks, items, bumping, places. No drawing here.
   step(dt) moves everything on; what happened is left in race.ev for the pictures and the sound. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max;
  /* the runners. st: small differences (1 = usual). perk = what each one is good at */
  TT.ANIMALS = {
    pig: { zh: '小猪', en: 'Piglet', nzh: '松露', nen: 'Truffle', perk: 'mud', skill: 'wallow', st: { spd: 1.017, acc: .84, turn: .94, wt: 1.45, dash: 1, fl: 1.0016 } },
    shiba: { zh: '柴犬', en: 'Shiba', nzh: '栗子', nen: 'Chestnut', perk: 'dash', skill: 'gale', st: { spd: .9945, acc: 1, turn: .95, wt: 1, dash: 1.22, fl: .9982 } },
    corgi: { zh: '柯基', en: 'Corgi', nzh: '吐司', nen: 'Toast', perk: 'start', skill: 'lane', st: { spd: 1.0032, acc: 1.55, turn: 1, wt: .95, dash: .95, fl: 1.0053 } },
    cat: { zh: '小猫', en: 'Kitten', nzh: '橘子酱', nen: 'Marmalade', perk: 'feet', skill: 'lives', st: { spd: .9965, acc: 1.25, turn: 1.14, wt: .75, dash: 1, fl: .9901 } },
    bunny: { zh: '兔子', en: 'Bunny', nzh: '棉花糖', nen: 'Marshmallow', perk: 'jump', skill: 'moon', st: { spd: .9939, acc: 1.4, turn: 1.08, wt: .65, dash: .95, fl: .9928 } },
    lamb: { zh: '小羊', en: 'Lamb', nzh: '云朵', nen: 'Cloud', perk: 'wool', skill: 'fleece', st: { spd: .9924, acc: 1.05, turn: 1, wt: .9, dash: .95, fl: 1.001 } },
    capybara: { zh: '水豚', en: 'Capybara', nzh: '阿汤', nen: 'Mellow', perk: 'calm', skill: 'steam', st: { spd: .9998, acc: .76, turn: .93, wt: 1.5, dash: 1, fl: 1.0087 } },
    redpanda: { zh: '小熊猫', en: 'Red panda', nzh: '枫糖', nen: 'Maple', perk: 'snack', skill: 'boo', st: { spd: .9926, acc: 1.1, turn: 1.06, wt: .85, dash: 1, fl: .9792 } },
    fox: { zh: '小狐狸', en: 'Fox cub', nzh: '橙子', nen: 'Clementine', perk: 'luck', skill: 'steal', st: { spd: .9881, acc: 1.2, turn: 1.08, wt: .8, dash: 1, fl: .9978 } },
    duckling: { zh: '小鸭子', en: 'Duckling', nzh: '蛋黄', nen: 'Yolk', perk: 'float', skill: 'glide', st: { spd: .9979, acc: 1.45, turn: 1.12, wt: .55, dash: 1, fl: 1.0058 } },
    hedgehog: { zh: '刺猬', en: 'Hedgehog', nzh: '毛栗', nen: 'Bramble', perk: 'spike', skill: 'spikes', st: { spd: .98, acc: 1.1, turn: 1.04, wt: .7, dash: 1.1, fl: .9959 } },
    panda: { zh: '熊猫', en: 'Panda cub', nzh: '汤圆', nen: 'Dumpling', perk: 'tough', skill: 'rollup', st: { spd: 1.0057, acc: .74, turn: .92, wt: 1.65, dash: 1, fl: .9954 } },
    otter: { zh: '水獭', en: 'Otter', nzh: '海带', nen: 'Kelp', perk: 'swim', skill: 'surf', st: { spd: 1.001, acc: 1.1, turn: 1.1, wt: .85, dash: 1, fl: 1.0012 } },
    penguin: { zh: '小企鹅', en: 'Penguin chick', nzh: '雪糕', nen: 'Sundae', perk: 'skate', skill: 'icepath', st: { spd: 1.0049, acc: .95, turn: .97, wt: 1.1, dash: 1.12, fl: .9947 } },
    deer: { zh: '小鹿', en: 'Fawn', nzh: '肉桂', nen: 'Cinnamon', perk: 'air', skill: 'leaps', st: { spd: 1.0054, acc: 1, turn: 1.02, wt: .85, dash: .95, fl: 1.0037 } },
    croc: { zh: '小鳄鱼', en: 'Baby croc', nzh: '豆豆', nen: 'Snappy', perk: 'tail', skill: 'chomp', st: { spd: .994, acc: .84, turn: .92, wt: 1.4, dash: 1.05, fl: .9975 } },
    tiger: { zh: '小老虎', en: 'Tiger cub', nzh: '年糕', nen: 'Mochi', perk: 'draft', skill: 'roar', st: { spd: .9985, acc: .82, turn: .95, wt: 1.45, dash: 1.08, fl: .9998 } },
    elephant: { zh: '小象', en: 'Baby elephant', nzh: '花生', nen: 'Peanut', perk: 'heavy', skill: 'shower', st: { spd: 1.0227, acc: .76, turn: .93, wt: 1.85, dash: .95, fl: 1.0088 } },
    koala: { zh: '考拉', en: 'Koala joey', nzh: '薄荷', nen: 'Minty', perk: 'grip', skill: 'hitch', st: { spd: 1.0012, acc: .95, turn: 1.06, wt: .95, dash: 1, fl: 1.0088 } },
    kangaroo: { zh: '小袋鼠', en: 'Kangaroo joey', nzh: '可颂', nen: 'Croissant', perk: 'pouch', skill: 'kick', st: { spd: 1.0026, acc: 1, turn: .95, wt: 1.2, dash: 1, fl: 1.0147 } },
    squirrel: { zh: '小松鼠', en: 'Squirrel', nzh: '榛子', nen: 'Hazel', perk: 'hoard', skill: 'dodge', st: { spd: .9879, acc: 1.4, turn: 1.16, wt: .6, dash: .9, fl: 1.0064 } },
    calf: { zh: '小奶牛', en: 'Calf', nzh: '奶酪', nen: 'Cheddar', perk: 'milk', skill: 'herd', st: { spd: 1.0045, acc: .76, turn: .93, wt: 1.6, dash: 1, fl: .9937 } },
    hamster: { zh: '小仓鼠', en: 'Hamster', nzh: '芝麻', nen: 'Sesame', perk: 'small', skill: 'wheel', st: { spd: .9865, acc: 1.6, turn: 1.15, wt: .5, dash: 1.05, fl: 1.0005 } },
  };
  /* how big the body is: -1 (a hamster) .. 0 (a shiba) .. 1 (twice as heavy). Big ones run faster on the straight, take a knock better, push others aside and break through small things;
     small ones are quick off the line, nimble, hard to hit and need less food for a dash, but are slower on the straight and easily thrown about */
  TT.bulk = k => { const a = TT.ANIMALS[k]; return a ? clamp(Math.log2(a.st.wt), -1, 1) : 0; };
  /* how wide such a body is on the straight track */
  TT.girth = b => 1 + .08 * b;
  TT.ITEMS = ['chili', 'bubble', 'mudball', 'soap', 'pumpkin', 'grow', 'nap', 'chicks', 'spring', 'ghost', 'lasso', 'hat', 'bees', 'drum', 'milk', 'honey', 'magnet', 'rocket', 'mirror', 'fake', 'cloud', 'blocks', 'peas', 'frisbee', 'board', 'mush', 'pepper', 'bounce', 'rainbow', 'mole', 'clock', 'shrink'];
  /* chance of each item by place: first, middle, last */
  const LUCK = { chili: [0, 2, 4], bubble: [4, 2, 0], mudball: [1, 4, 2], soap: [5, 2, 0], pumpkin: [0, 3, 2], grow: [0, 1, 4], nap: [0, .5, 2.5], chicks: [4, 2, 1],
    spring: [1, 3, 2], ghost: [2, 2, 2], lasso: [0, 3, 2.5], hat: [0, 1.2, 2.5], bees: [0, 1.6, 2.2], drum: [3.5, 3, 1], milk: [2, 3, 2.5], honey: [4, 2, 0],
    magnet: [3.5, 3, 1.5], rocket: [0, .3, 3], mirror: [3.5, 1.6, .4], fake: [3.5, 2, 0], cloud: [.6, 1.6, 2], blocks: [3.5, 2, 0], peas: [.5, 3, 2.5], frisbee: [1.5, 3, 2],
    board: [2.5, 3, 2], mush: [3, 3, 1], pepper: [0, 2.6, 2], bounce: [1.2, 3, 1.5], rainbow: [0, 1.8, 3.2], mole: [1, 2.6, 2.4], clock: [0, 1, 2.2], shrink: [0, .6, 2.4] };
  /* items that need somebody in front, and items that need somebody at all */
  const FRONT = { nap: 1, lasso: 1, hat: 1, bees: 1, rocket: 1, peas: 1, pepper: 1, shrink: 1 }, OTHERS = { nap: 1, mudball: 1, soap: 1, lasso: 1, hat: 1, bees: 1, honey: 1, mirror: 1, fake: 1, cloud: 1, blocks: 1, mush: 1, pepper: 1, bounce: 1, clock: 1, shrink: 1 };
  /* items that hit everybody at once: not again for so many seconds. And what is handed out while a giant has to be beaten */
  /* the start, the same on the 3D tracks and on the flat lane. Seconds from "go": only a tap in the instant when it comes, FROM to TO, gives a flying start. A phone tells of a tap some hundredths of a second late, so TO is a little further away than FROM.
     Before EARLY it is a false start (taps before OPEN do not count at all); in between, and up to LATE, nothing is lost and one is told on which side it was. BOTS = how often the computer runners of each level get it */
  const START = TT.START = { OPEN: -2.8, EARLY: -.62, FROM: -.1, TO: .14, LATE: .5, BOTS: [.15, .4, .75, .88, .95, .98], at: t => t < START.OPEN ? '' : t < START.EARLY ? 'early' : t < START.FROM ? 'soon' : t <= START.TO ? 'hit' : t <= START.LATE ? 'late' : '' };
  const COOL = TT.COOL = { nap: 14, clock: 13, shrink: 14 }, HUNT = TT.HUNT = { chili: 1, mudball: 4, pumpkin: 3, peas: 3, frisbee: 3, bounce: 3, bees: 2, rocket: 1, drum: 1, bubble: 1, milk: 1, board: 1 };
  /* how fast the whole race is, and what goes with it: opponents are chosen apart from that */
  TT.SPEEDS = [.86, 1, 1.16, 1.32, 1.5];
  /* how long a tap for a jump is kept when one cannot jump yet, in seconds: in the air, and while one lies on the ground */
  TT.TAPW = { air: .28, down: .45 };
  const C = TT.RULES = { V: 12.7, ACC: 9, G: 22, JUMP: 6.95, TH: .56, DASH: 1.42, DASHT: 1.45, RL: .46, RW: .30, SEG: 3, EDGE: 1.25 };
  /* how long things stay away once they are taken or broken */
  /* what runs out by itself, in seconds */
  const TICK = TT.TICK = ['safe', 'slow', 'boost', 'pad', 'sleep', 'big', 'chicks', 'shield', 'spin', 'flat', 'mudT', 'hot', 'comboT', 'leap', 'veil', 'pull', 'tug', 'bees', 'sticky', 'drum', 'sk', 'warm', 'magnet', 'rocket', 'mirror', 'wet', 'board', 'dizzy', 'tiny', 'mole', 'clocked', 'load', 'raft', 'bow'];
  const BACK = TT.BACK = { snack: .4, big: .6, box: 3.5, knock: 11, shoo: 5, burst: 10, smash: 9, kicked: 9 };
  /* the fruit on the road: gain = how much of a dash one gives, pow = how much of the skill, far = how much more both are for somebody far behind the first one (r.cu in 24-pace.js: 0 .. 1), nib = seconds of the little push for those who have that talent */
  const FRUIT = TT.FRUIT = { gain: .05, pow: .004, far: .8, nib: .2 };
  class Runner {
    constructor(o) { Object.assign(this, { id: 0, kind: 'shiba', coat: 'a', name: '', bot: null, s: 0, x: 0, y: 0, v: 0, vx: 0, vy: 0, th: 0, st: 0, energy: .6, item: null, itemN: 0, spinT: 0, air: 0, tum: 0, tumD: 1, safe: 0, slow: 0, boost: 0, boostK: 1, dashT: 0, pad: 0, sleep: 0, big: 0, chicks: 0, shield: 0, spin: 0, trick: 0, flat: 0, mudT: 0, leap: 0, veil: 0, pull: 0, pullTo: -1, tug: 0, bees: 0, sticky: 0, drum: 0, sk: 0, skD: 1, pow: .35, warm: 0, magnet: 0, rocket: 0, mirror: 0, wet: 0, peas: 0, hold: 0, out: 0, paws: 0, stain: 0, wool: 1, slip: 0, slipT: 0, finish: 0, place: 1, snacks: 0, hits: 0, near: 0, tricks: 0, splash: 0, inp: { steer: 0, jump: 0, dash: 0, item: 0, skill: 0 }, on: 'road', top: 0, combo: 0, comboT: 0, off: 0, wake: 0, lastSt: 0, surfY: 0, gold: 0, bag: null, bagG: 0, shG: 0, mirG: 0, board: 0, dizzy: 0, tiny: 0, mole: 0, clocked: 0, load: 0, raft: 0, bow: 0, ach: 0, zip: 0, fl: 0, hq: -1, team: -1, burn: 0, giant: 0, hoops: 0, drifts: 0, gatesOk: 0, over: 0, score: 0, used: 0, dashes: 0, cnt: {} }, o); this.A = TT.ANIMALS[this.kind]; this.S = this.A.st; this.B = TT.bulk(this.kind); this.P = this.A.perk; this.K = this.K0 = TT.SHARED && TT.SHARED[this.skl] ? this.skl : this.A.skill; this.ps = this.s; this.px = this.x; this.py = this.y; }
  }
  TT.Runner = Runner;
  class Race {
    /* o: { track, runners: [{kind, coat, name, bot?}], seed, items (true), level 0..2, mode: 'race'|'time'|'endless' } */
    constructor(o) {
      this.T = o.track; this.r = TT.rng((o.seed || 1) * 7 + 3); this.t = -(o.lead === undefined ? 3.4 : o.lead); this.ev = []; this.items = o.items !== false; this.level = o.level === undefined ? 1 : o.level; this.mode = o.mode || 'race'; this.shots = []; this.sid = 0; this.done = 0; this.hold = 0; this.gone = new Map(); this.had = new Map(); this.tick = 0; this.warp = 1; const sw = this.sw = Object.assign({}, o.sw); this.rule = o.rule || ''; this.speed = o.speed === undefined ? 1 : o.speed; this.pace = TT.SPEEDS[this.speed] || 1; if (sw.plain) this.items = false; this.skills = o.skills !== false && !sw.plain && this.mode !== 'time'; this.g = sw.moon ? .56 : this.T.def.grav || 1; this.low = this.g < .8; this.cool = {}; this.auth = true; this.outs = 0; this.nextOut = 16 / this.pace; this.crown = this.rule === 'crown' ? { s: 46, x: 0, by: -1, t: 0 } : null; this.boss = this.rule === 'chase' ? { s: -36, x: 0, v: 0, n: 0 } : null; for (const q of this.T.things) { q.hit = -1; q.hitT = 0; q.vd = undefined; }
      const n = o.runners.length, w = this.T.val(this.T.hw, 0) - .8; this.R = o.runners.map((q, i) => { const row = Math.floor(i / 3), col = i % 3, k = new Runner(Object.assign({ id: i, s: -1.2 - row * 1.9 - col * .35, x: n === 1 ? 0 : lerp(-w * .62, w * .62, col / 2) + (row % 2 ? .7 : -.35) }, q)); k.ps = k.s; k.px = k.x; return k; }); this.order = this.R.slice(); this.places(); this.moreInit(o); this.paceInit(o);
    }
    e(t, r, o) { this.ev.push(Object.assign({ t, r: r ? r.id : -1 }, o || {})); if (r) { r.cnt[t] = (r.cnt[t] || 0) + 1; if (r.giant) this.struck(r, t, o); } }
    /* a thing that has been taken or smashed: hidden until it comes back */
    take(o, secs) { this.gone.set(o.id, this.t + (secs || 1e9)); }
    isGone(o) { const g = this.gone.get(o.id); if (g === undefined) return false; if (this.t > g) { this.gone.delete(o.id); return false; } return true; }
    places() { const sc = this.rule === 'snack' ? r => r.snacks : this.rule === 'crown' ? r => Math.round(r.hold * 10) : null; this.order.sort(sc ? (a, b) => sc(b) - sc(a) || (a.finish || 1e6) - (b.finish || 1e6) || b.s - a.s : (a, b) => a.out || b.out ? (a.out && b.out ? b.out - a.out : a.out ? 1 : -1) : a.finish && b.finish ? a.finish - b.finish : a.finish ? -1 : b.finish ? 1 : b.s - a.s); this.order.forEach((r, i) => { if (!r.finish || sc) r.place = i + 1; }); }
    /* the skill fills up by running, and quicker by eating, near misses and tricks */
    charge(r, k) { if (!this.skills || r.sk > 0) return; const was = r.pow; r.pow = min(1, r.pow + k * (this.sw.power ? 3.2 : 1)); if (was < 1 && r.pow === 1) this.e('charged', r); }
    gain(r, k) { r.energy = min(C.SEG, r.energy + k * (r.P === 'snack' ? 1.06 : 1) * (1 - .22 * r.B)); }
    /* knocked over by something. Returns false when protected */
    knock(r, how, o) {
      if (r.giant) { this.struck(r, 'hit', o); return true; } if (r.safe > 0 || r.veil > 0 || r.finish || r.rocket > 0) return false; if (r.big > 0 && how !== 'splash') return false; const src = o || {}, sk = r.sk > 0 ? r.K : ''; if (src.by >= 0 && this.mates(r, this.R[src.by])) return false;
      if (sk === 'halo' && src.by >= 0) { this.reflect(r, src.by); return false; } if (sk === 'fleece' || sk === 'spikes' || sk === 'rollup' || sk === 'halo' || sk === 'wheel' || sk === 'dodge' || sk === 'hitch') { this.e('safe', r); return false; } if (sk === 'lives') { r.safe = .7; r.boost = max(r.boost, .7); r.boostK = max(r.boostK, 1.25); this.e('catland', r); return false; } if (r.mirror > 0 && src.by >= 0) { this.reflect(r, src.by); return false; }
      if (r.shield > 0) { this.unshield(r); r.safe = .8; return false; } if (r.board > 0 && how !== 'splash') { r.board = 0; r.safe = .9; r.v *= .84; this.e('boardoff', r, { s: r.s, x: r.x }); return false; } if (r.P === 'wool' && r.wool >= 1 && how !== 'splash') { r.wool = 0; r.safe = .8; r.v *= .72; this.shift(r, -.5); this.e('wool', r); return false; }
      r.hits++; r.combo = 0; r.dashT = 0; r.boost = 0; r.trick = 0; r.stain = r.stain || 0; r.ach = 0; const k = (r.P === 'feet' ? .66 : r.P === 'tough' ? .72 : r.P === 'start' ? .85 : 1) * (1 - .22 * r.B);
      this.shift(r, how === 'spin' ? -.5 : -1); r.dr = 0; if (how === 'spin') { r.spin = r.spinD = .85 * k; r.safe = r.spin + .9; r.v *= .62 + .14 * r.B; } else { r.tum = r.tumD = .85 * k; r.safe = r.tum + 1.25; r.v *= r.P === 'tough' ? .62 : .30 + .22 * r.B; if (!r.air) { r.vy = 3.6; r.air = 1; r.y += .02; } r.vx = src.vx !== undefined ? src.vx : -r.vx * .4; }
      this.e('hit', r, { how, kind: src.kind, s: r.s, x: r.x }); return true;
    }
    canJump(r) { return !(r.air || r.tum > 0 || r.spin > 0 || r.splash > 0 || r.sleep > .3 || r.sticky > .5 || r.mole > 0); }
    jump(r) { if (!this.canJump(r)) return false; r.vy = C.JUMP * (this.low ? .84 : 1) * (r.P === 'jump' ? 1.13 : 1) * (r.big > 0 ? .92 : 1); r.air = 1; r.trick = 0; r.ramp = 0; this.e('jump', r); return true; }
    dash(r) { if (r.energy < 1 || r.tum > 0 || r.splash > 0 || r.spin > 0 || r.dashT > .25 || this.t < 0 || r.finish) return false; r.energy -= 1; r.dashes++; r.dashT = C.DASHT * r.S.dash; r.dashD = r.dashT; r.sleep = r.slow = r.tug = r.sticky = 0; if (r.bees > 0) { r.bees = 0; this.e('beesoff', r); } r.safe = max(r.safe, .15); this.e('dash', r); return true; }
    /* the item to hand out, by place */
    draw(r) { const n = this.R.length, q = n > 1 ? min(1, (r.place - 1) / (n - 1) * .8 + .3 * (r.cu || 0) + (r.P === 'luck' ? .45 : 0)) : .5; let sum = 0; const w = TT.ITEMS.map(k => { const L = LUCK[k], a = this.giant ? HUNT[k] || 0 : q < .5 ? lerp(L[0], L[1], q * 2) : lerp(L[1], L[2], q * 2 - 1), z = this.giant ? a : (r.place === 1 && FRONT[k]) || (n === 1 && OTHERS[k]) || (COOL[k] && this.cool[k] > this.t) || (k === 'bees' && this.shots.some(s => s.k === k)) ? 0 : a; sum += z; return z; }); let p = this.r() * sum; for (let i = 0; i < w.length; i++) { p -= w[i]; if (p < 0) return TT.ITEMS[i]; } return 'bubble'; }
    /* numbers for thrown things. With friends every phone counts its own, so that all phones mean the same thing */
    nid(r) { return r.g === undefined ? this.sid++ : r.g * 1000 + (r.un = (r.un || 0) + 1); }
    /* the next runner in front of r who is no more than d away */
    ahead(r, d) { let tg = null; for (const q of this.R) if (q !== r && !q.finish && !(q.splash > 0) && q.s > r.s + .5 && q.s < r.s + d && (!tg || q.s < tg.s)) tg = q; return tg; }
    /* the bubble takes what was meant for q, the ghost cloth lets it pass through. Only for one's own runners */
    guard(q, by, rope) { if (q.giant) return false; if (by >= 0 && this.mates(q, this.R[by])) return true; if (q.sk > 0 && q.K === 'halo' && by >= 0) { this.reflect(q, by); return true; } if (q.finish || q.rocket > 0 || q.zip || (q.sk > 0 && (q.K === 'fleece' || q.K === 'spikes' || q.K === 'rollup' || q.K === 'halo' || q.K === 'wheel' || q.K === 'dodge' || q.K === 'hitch'))) { this.e('safe', q); return true; } if (rope && q.P === 'spike') { this.e('pricked', q); return true; } if (q.mirror > 0 && by >= 0) { this.reflect(q, by); return true; } if (q.shield > 0) { this.unshield(q); return true; } return q.veil > 0 || q.safe > 1; }
    /* a golden bubble has two layers */
    unshield(q) { if (q.shG > 0) q.shG = 0; else q.shield = 0; this.e('pop', q); }
    /* two of the same team */
    mates(a, b) { return !!b && a !== b && a.team >= 0 && a.team === b.team; }
    use(r) {
      const k = r.item; if (!k || r.spinT > 0 || r.tum > 0 || r.splash > 0 || r.finish || this.t < 0) return false; const o = { k, s: r.s, x: r.x, v: r.v, id: this.nid(r), to: -1 }, g = r.gold ? 1 : 0; if (g) o.g = 1; if (r.fl > .1) o.f = r.fl; r.item = null; r.gold = 0; r.used++;
      if (k === 'mudball') { const L = this.R.filter(q => q !== r && !q.finish && !this.mates(q, r) && q.s > r.s + .5 && q.s < r.s + (g ? 60 : 42)).sort((a, b) => a.s - b.s); if (L[0]) o.to = L[0].id; if (g) { if (L[1]) o.to2 = L[1].id; if (L[2]) o.to3 = L[2].id; } }
      else if (k === 'lasso') { const tg = this.ahead(r, g ? 60 : 40); if (tg) o.to = tg.id; }
      else if (k === 'hat') { let tg = this.ahead(r, 45); if (g && tg) tg = this.ahead(tg, 45) || tg; if (tg) { o.to = tg.id; o.ts = tg.s; o.tx = tg.x; o.tv = tg.v; o.ok = tg.shield > 0 || tg.mirror > 0 || tg.P === 'spike' || tg.sk > 0 || tg.rocket > 0 || tg.zip || tg.giant || r.zip ? 0 : 1; } }
      else if (k === 'bees') { let tg = null; for (const q of this.R) if (q !== r && !q.finish && !this.mates(q, r) && (!tg || q.s > tg.s)) tg = q; if (tg) o.to = tg.id; } else this.aim(r, o); this.e('use', r, o); this.fire(r, o); if (r.bag) { r.item = r.bag; r.gold = r.bagG; r.bag = null; r.bagG = 0; r.itemAt = this.t; this.e('item', r, { k: r.item, g: r.gold, bag: 1 }); } return true;
    }
    /* what an item does. Also for runners who are played on another phone: late = seconds since it was used there. Everybody decides only about their own runners */
    fire(r, o, late) {
      const k = o.k, l = late || 0, g = o.g ? 1 : 0, S = q => this.shots.push(Object.assign({ id: o.id, k, x: o.x, y: 0, by: r.id, t: l, g, f: o.f || 0 }, q));
      if (k === 'chili') { r.boost = r.hot = g ? 4 : 2.7; r.boostK = 1.5; r.sleep = r.slow = 0; }
      else if (k === 'bubble') { r.shield = g ? 20 : 12; r.shG = g; }
      else if (k === 'grow') { r.big = g ? 8 : 5.5; r.tiny = 0; r.sleep = r.slow = 0; }
      else if (k === 'chicks') r.chicks = g ? 11 : 7;
      else if (k === 'soap') for (let i = g ? -1 : 0; i <= g; i++) S({ id: o.id + i * .25, s: o.s - 1.3 - abs(i) * .5, x: o.x + i * 1.75, life: 22 - l });
      else if (k === 'pumpkin') { const v = max(o.v, 11) + 11; S({ s: o.s + 1 + v * l, v, life: (g ? 4.6 : 3.4) - l, n: 0 }); }
      else if (k === 'mudball') { const v = max(o.v, 11) + 15, L = g ? [o.to, o.to2 === undefined ? -1 : o.to2, o.to3 === undefined ? -1 : o.to3] : [o.to]; L.forEach((to, i) => S({ id: o.id + i * .25, s: o.s + .8 + v * l, x: o.x + (i ? i * 2 - 3 : 0) * .9, y: .8, v, to, life: 2.6 - l })); }
      else if (k === 'spring') { r.leap = (g ? 3.5 : 2.6) - l; if (!r.pup) { r.vy = g ? 14 : 11.6; r.air = 1; r.y += .02; r.ramp = 1; r.trick = 0; r.sleep = r.slow = r.sticky = r.mudT = 0; r.boost = max(r.boost, g ? 2.9 : 2); r.boostK = max(r.boostK, g ? 1.32 : 1.22); } }
      else if (k === 'ghost') { r.veil = (g ? 7 : 4.5) - l; if (!r.pup) { r.sleep = r.slow = r.sticky = r.tug = r.mudT = r.bees = r.dizzy = r.clocked = 0; r.boost = max(r.boost, r.veil); r.boostK = g ? 1.16 : 1.12; } }
      else if (k === 'milk') { if (!r.pup) { r.energy = min(C.SEG, r.energy + (g ? 3 : 2)); r.boost = max(r.boost, g ? 2.2 : .7); r.boostK = max(r.boostK, g ? 1.32 : 1.2); r.sleep = r.slow = 0; if (g && this.gears) this.shift(r, 1); } }
      else if (k === 'drum') { r.beatN = g ? 5 : 3; r.drum = .25 + r.beatN * .5 - l; r.drumD = r.drum + l; r.beat = 0; }
      else if (k === 'honey') for (let i = g ? -1 : 0; i <= g; i++) S({ id: o.id + i * .25, s: o.s - 2.4 - abs(i) * 1.2, x: o.x + i * 3.1, life: 16 - l });
      else if (k === 'lasso') { const q = this.R[o.to]; if (!q) { if (!r.pup) { r.boost = 1.2; r.boostK = 1.3; } } else { r.pull = (g ? 3.1 : 2.2) - l; r.pullTo = q.id; if (!q.pup && !this.guard(q, r.id, 1)) { q.tug = g ? 2.1 : 1.3; q.combo = 0; this.e('caught', q, { by: r.id }); } } }
      else if (k === 'hat') { const q = this.R[o.to]; if (!q) { if (!r.pup) { r.boost = 1.2; r.boostK = 1.3; } } else if (!o.ok) { if (!q.pup) this.guard(q, r.id, 1); } else { this.move(r, o.ts, o.tx, o.tv, l, o.s); this.move(q, o.s, o.x, o.v, l, o.ts); if (!q.pup) { q.combo = 0; this.e('swapped', q, { by: r.id }); } } }
      else if (k === 'bees') { if (o.to >= 0) { const v = max(o.v, 11) + 13; S({ s: o.s + .5 + v * l, y: 1.5, v, to: o.to, life: 14 - l }); } }
      else if (k === 'nap') { this.cool.nap = this.t + COOL.nap; for (const q of this.R) if (q !== r && !q.pup && !q.finish && q.place < r.place && !this.mates(q, r)) { if (q.shield > 0) this.unshield(q); else if (q.P !== 'calm' && !(q.dashT > 0) && !(q.big > 0) && !(q.hot > 0) && !(q.mole > 0)) { q.sleep = g ? 3.7 : 2.6; q.wake = 0; this.e('nap', q, { by: r.id }); } } }
      else this.fire2(r, o, l);
    }
    /* puts a runner somewhere else at once (the swapping hat). was = where it stood: news from its own phone that is still about the old place is passed over */
    move(r, s, x, v, late, was) { for (const o of this.T.near(s)) if (o.kind === 'gap' && abs(s - o.s) < o.hl + .5) s = o.s + o.hl + .7; const hw = this.T.val(this.T.hw, s); r.s = r.ps = s + (r.pup ? 0 : v * late); r.x = r.px = clamp(x, -hw + .3, hw - .3); r.safe = max(r.safe, 1); r.pull = r.tug = r.sticky = 0; r.zip = 0; r.hq = -1; if (!r.pup) r.v = max(r.v, min(v, 14)); else { r.jumpAt = { t: this.t - late, was, s, v }; r.net = { t: this.t - late, s, x, y: r.y, sd: v, xd: 0, vy: r.vy, st: 0, air: r.air, ramp: r.ramp }; } }
    /* q is pushed aside by somebody: sideways speed (with its side), what is left of the speed ahead, seconds of being slow. A big body feels less of it, a small one more */
    shove(q, vx, v, slow) { const h = 1 - .4 * q.B; q.vx = vx * h; q.v *= 1 - (1 - v) * h; if (slow) q.slow = max(q.slow, slow * h); q.combo = 0; }
    /* one beat of the big drum. Obstacles and thrown things are cleared by whoever has the drum; everybody else is pushed on the own phone */
    boom(r, o, far) {
      for (const q of this.R) if (q !== r && !q.pup && !q.finish && !(q.splash > 0) && abs(q.s - o.s) < 8.5 && !(q.big > 0) && !this.guard(q, r.id) && !this.shoo(q, r)) { const sd = Math.sign(q.x - o.x || (q.id % 2 ? 1 : -1)); this.shove(q, sd * 7.5, .84, .55); this.e('shoved', q, { by: r.id }); }
      if (far) return; const T = this.T, L = new Set(); for (let s = o.s - 3; s <= o.s + 15; s += 1.5) for (const q of T.near(s)) L.add(q); let n = 0;
      for (const q of L) { const c = TT.KINDS[q.kind].cls; if ((c !== 'hard' && c !== 'soft' && c !== 'light') || this.isGone(q)) continue; if (q.mv) { T.at(q, this.t); if (q.on === 0) continue; } else { q.cs = q.s; q.cx = q.x; q.cy = q.y; } if (q.cs < o.s - 3 || q.cs > o.s + 15) continue; if (n++ > 11) break; const live = TT.KINDS[q.kind].live; this.take(q, live ? 5 : 9); this.e(live ? 'shoo' : 'smash', r, { o: q.id, s: q.cs, x: q.cx, b: r.id }); }
      for (const q of this.shots) if (q.by !== r.id && abs(q.s - o.s) < 13) { q.dead = 1; this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x, hit: 1 }); }
    }
    /* something that happened to a runner on another phone */
    hear(t, r, o, late) {
      const th = o.o === undefined ? null : this.T.things[o.o], secs = BACK[t]; if (th && secs) this.take(th, secs); if (t === 'use') this.fire(r, o, late); else if (this.hear2(t, r, o, late)) {} else if (t === 'boom') this.boom(r, o, 1); else if (t === 'shotgone') { this.shots = this.shots.filter(q => q.id !== o.id); } else if (t === 'finish') { r.finish = o.time; this.done++; const F = this.R.filter(q => q.finish).sort((a, b) => a.finish - b.finish); F.forEach((q, i) => { q.place = i + 1; }); o.place = r.place; }
      this.ev.push(Object.assign({ t, r: r ? r.id : -1, net: 1 }, o));
    }
    step(dt) {
      this.tick++; const t0 = this.t; this.t += dt; const t = this.t, T = this.T; for (const r of this.R) { r.ps = r.s; r.px = r.x; r.py = r.y; r.pth = r.th; }
      if (t0 < 0) { for (const n of [3, 2, 1]) if (t0 < -n && t >= -n) this.e('count', null, { n }); if (t >= 0) this.e('go'); } if (t0 < this.hold) { this.grid(dt); if (t < 0) return; }
      for (const r of this.R) if (r.bot && r.bot.think && !r.pup && !(r.late > t)) r.bot.think(this, r, dt);
      this.fly(dt); this.rules(dt); this.aura(dt); for (const r of this.R) if (r.pup) TT.follow(this, r, dt); else if (r.giant) this.giantRun(r, dt); else if (r.late > t) { r.v = 0; r.safe = max(r.safe, .5); } else this.run(r, dt); this.bumps(dt); this.places(); this.paceStep(dt);
      const fin = []; if (this.mode !== 'endless') for (const r of this.R) if (!r.finish && !r.pup && !r.giant && r.s >= T.len) { const over = (r.s - T.len) / max(1, r.s - r.ps); r.finish = t - dt * over; this.done++; fin.push(r); }
      if (fin.length) { fin.sort((a, b) => a.finish - b.finish); for (const r of fin) { const all = this.R.filter(q => q.finish && !q.out); if (this.rule === 'snack') { r.snacks += [16, 10, 6][all.length - fin.length] || 0; this.places(); } else if (this.rule !== 'crown') r.place = 1 + all.filter(q => q !== r && (q.finish < r.finish || (q.finish === r.finish && q.id < r.id))).length; this.e('finish', r, { place: r.place, time: r.finish }); } }
    }
    /* waiting on the grid. late: with friends one can start some seconds after the others, then all of this counts from the own start (hold = the longest of them) */
    grid(dt) {
      for (const r of this.R) {
        const t = this.t - (r.late || 0); if (r.pup || t - dt >= 0) continue; if (r.bot && r.bot.start === undefined) { const q = this.r(); r.bot.start = q < TT.lv(START.BOTS, this.level) ? 1 : 0; } if (r.inp.jump) { r.inp.jump = 0; this.ready(r, t); }
        if (t >= 0) { if (r.tw === 'early') r.slow = .7; else if (r.bot ? r.bot.start : r.tw === 'hit') this.shoot(r); else if (r.tw === 'soon') this.e('missed', r, { late: 0 }); if (r.P === 'start') r.v += 3; if (r.P === 'pouch' && this.items && !r.item && !(r.spinT > 0)) r.spinT = .9; }
      }
    }
    /* somebody taps for the start, t = seconds from the own "go". Only the first tap counts. Gives what it was: early, soon, hit, late or nothing */
    ready(r, t) {
      const w = r.tap === undefined ? START.at(t) : ''; if (!w) return ''; r.tap = t; r.tw = w; if (w === 'late') this.e('missed', r, { late: 1 }); else if (w !== 'hit') this.e(w === 'early' ? 'early' : 'ready', r); else if (this.t >= (r.late || 0)) this.shoot(r); return w;
    }
    /* the flying start: at "go", or at once when the tap came a moment after it */
    shoot(r) { r.boost = .95; r.boostK = 1.34; r.v = max(r.v, r.v > 0 && r.P === 'start' ? 9 : 6); r.star = 1; this.e('start', r, { good: 1 }); }
    run(r, dt) {
      const T = this.T, t = this.t, I = r.inp, F = this._F || (this._F = {}); T.frame(r.s, F); const kap = F.kap, hw = F.hw;
      for (const k of TICK) if (r[k] > 0) r[k] = max(0, r[k] - dt); if (r.tum > 0) { r.tum = max(0, r.tum - dt); if (r.tum === 0) this.e('up', r); } if (r.dashT > 0) { r.dashT = max(0, r.dashT - dt); } if (r.wool < 1) { r.wool = min(1, r.wool + dt / 55); if (r.wool === 1) this.e('grown', r); } if (r.comboT === 0 && r.combo) r.combo = 0; r.stain = max(0, (r.stain || 0) - dt * .10);
      if (r.spinT > 0) { r.spinT = max(0, r.spinT - dt); if (r.spinT === 0) { r.item = this.draw(r); r.gold = r.spinG || (r.P === 'luck' && this.r() < .22) ? 1 : 0; r.spinG = 0; r.itemAt = t; this.e('item', r, { k: r.item, g: r.gold }); } }
      if (r.splash > 0) { r.splash = max(0, r.splash - dt); if (r.splash === 0) { r.s = r.back; r.y = 1.6; r.air = 1; r.vy = 0; r.v = 7; r.vx = 0; r.x = clamp(r.x, -hw + 1, hw - 1); r.safe = 2; this.e('back', r); } else { r.v = 0; r.vx = 0; return; } }
      this.more(r, dt, F, hw);
      /* a tap that comes a little too early (still coming down, still getting up) is kept and jumps as soon as the feet are on the ground */
      if (r.tapW > 0 && !I.jump) { r.tapW -= dt; if (r.tapW > 0 && !r.zip && r.hq < 0 && this.canJump(r)) I.jump = 1; }
      if (I.jump) { I.jump = 0; r.tapW = 0; const wait = r.bot ? 0 : r.tum > 0 || r.spin > 0 || r.splash > 0 ? TT.TAPW.down : TT.TAPW.air; if (r.zip || r.hq >= 0) r.tapW = wait; else if (r.air && r.sk > 0 && r.K === 'leaps' && !(r.lj > t - .26)) this.hop(r); else if (r.air) { if (r.ramp && !r.trick && r.vy > -4.5 && !(r.tum > 0)) { r.trick = 1; r.trT = 0; this.e('trick', r); } else r.tapW = wait; } else if (!this.jump(r)) r.tapW = wait; } if (I.dash) { I.dash = 0; this.dash(r); } if (I.item) { I.item = 0; this.use(r); } if (I.skill) { I.skill = 0; this.skill(r); } this.tickSkill(r, dt, hw); if (r.trick) r.trT += dt;
      /* the drum beats three times, the rope pulls until it has caught up */
      if (r.beat !== undefined && r.beat < r.beatN && (r.drum > 0 || r.beat) && r.drum <= r.drumD - .05 - r.beat * (r.drumD - .25) / (r.beatN - 1)) { r.beat++; const o = { s: r.s, x: r.x, n: r.beat }; this.e('boom', r, o); this.boom(r, o); }
      if (r.pull > 0) { const q = this.R[r.pullTo], d = q ? q.s - r.s : 0; if (!q || q.finish || d < 1.4 || d > 60 || r.tum > 0) { r.pull = 0; if (q && r.tum <= 0) { r.boost = max(r.boost, .8); r.boostK = 1.32; } } }
      /* steering */
      let st = clamp(I.steer, -1, 1); if (r.tum > 0 || r.spin > 0) st = 0; if (r.sleep > 0) { if (abs(st) > .45 && Math.sign(st) !== r.wake) { if (r.wake) r.sleep = max(0, r.sleep - .34); r.wake = Math.sign(st); } st *= .45; } if (r.bees > 0) st = clamp(st * .85 + sin(t * 8.5 + r.id) * .30, -1, 1); if (r.dizzy > 0) st = r.bot ? clamp(st * .4 + sin(t * 5.3 + r.id * 2) * .65, -1, 1) : -st; if (r.rocket > 0) st = clamp(st * .6 - r.x * .10, -1, 1); if (r.sk > 0) st = this.lead3(r, st, dt); if (r.finish) st = r.out ? 1 : clamp(-r.x * .4, -.5, .5);
      if (r.zip && this.zipRun(r, dt, st, F)) return; if (r.hq >= 0 && this.riding(r, dt, hw)) return;
      const calm = r.P === 'calm', skate = calm || r.P === 'skate', onIce = (r.on === 'ice' || (this.sw.slick && r.on === 'road')) && !r.air && !skate, grip = r.air ? 3.2 : r.tum > 0 ? 2.2 : onIce ? r.on === 'ice' ? r.P === 'grip' ? 5 : 1.5 : 2.6 : r.wet > 0 ? 2.4 : r.on === 'river' ? r.P === 'swim' || r.P === 'grip' ? 4.5 : 2.7 : this.hap && this.hap.k === 'rain' && !skate && r.P !== 'grip' ? 3.8 : 8.5; r.st = damp(r.st, st, 14, dt);
      const vmax = C.V * r.S.spd, tx = sin(C.TH * st) * max(r.v, 5) * 1.0 * r.S.turn * (r.big > 0 ? .85 : 1) * (r.sk > 0 && r.K === 'rollup' ? .8 : 1) * (r.board > 0 ? 1.22 : 1); r.vx = damp(r.vx, tx, grip, dt); const drift = r.air ? 0 : -kap * r.v * r.v * .30 * (onIce ? 1.7 : r.P === 'grip' ? .45 : 1); r.th = damp(r.th, clamp(Math.atan2(r.vx, max(r.v, 4)), -.7, .7), 12, dt);
      /* what is under the feet */
      let surf = 1; const was = r.on; r.on = 'road'; if (abs(r.x) > hw - .15) { r.on = 'edge'; surf = .76; }
      /* speed */
      let k = 1; if (r.boost > 0) k = max(k, r.boostK); else r.boostK = 1; if (r.pull > 0) k = max(k, 1.62); if (r.pad > 0) k = max(k, 1.36); if (r.mole > 0) k = max(k, 1.36); if (r.dashT > 0) k = max(k, C.DASH); if (r.rocket > 0) k = max(k, 1.8); if (r.slip > 0) k += (r.P === 'draft' ? .11 : .07) * r.slip; if (r.board > 0) k *= 1.13; if (r.warm > 0) k *= .82; if (r.wet > 0) k *= .93; if (r.dizzy > 0) k *= .92; if (r.tiny > 0) k *= .80; if (r.clocked > 0) k *= .60; if (r.load > 0) k *= .93; if (this.hot && this.hot.by === r.id) k *= 1.08; if (this.crown && this.crown.by === r.id) k *= .92; if (r.big > 0) k = max(k, 1.10); if (r.sleep > 0) k *= .42; if (r.slow > 0) k *= .56; if (r.mudT > 0) k *= .64; if (r.tug > 0) k *= .66; if (r.sticky > 0) k *= .56; if (r.bees > 0) k *= .80; if (r.flat > 0) k *= .5; if (r.tum > 0) k = .16; if (r.spin > 0) k = .45; if (r.bot) k *= r.bot.pace || 1; else if (this.aid) k *= this.aid;
      let tv = vmax * k * this.paceRun(r, F, dt, st) * (this.warp || 1) * this.pace; if (r.finish) { const past = r.s - T.len; tv = past < 6 ? 11 : max(0, 11 * (1 - (past - 6) / (12 + (r.place - 1) * 2.4))); if (tv < .6 || r.out) tv = 0; }
      if (!r.air) { this.ground(r, F, dt); if (r.on === 'river') surf = r.P === 'swim' ? 1.24 : r.P === 'float' ? 1.14 : 1.05; else if (r.on === 'mud') surf = r.P === 'mud' ? 1.22 : calm ? .85 : .60; else if (r.on === 'water') surf = r.P === 'swim' ? 1.22 : r.sk > 0 && r.K === 'surf' ? 1.2 : calm ? 1.08 : .74; else if (r.on === 'ice' && (r.P === 'skate' || (r.sk > 0 && r.K === 'surf'))) surf = 1.24; else if (r.on === 'edge') surf = r.dashT > 0 || r.big > 0 ? .95 : .76; else surf = 1; if ((r.dashT > 0 || r.hot > 0) && surf < 1) surf = lerp(surf, 1, .7); }
      tv *= surf; const up = C.ACC * r.S.acc * this.pace * (r.dashT > 0 || r.boost > 0 || r.pad > 0 || r.pull > 0 || r.mole > 0 ? 2.4 : r.v < 6 ? 1.35 : .8); if (r.v < tv) r.v = min(tv, r.v + up * dt); else r.v = r.tum > 0 ? damp(r.v, tv, 5, dt) : max(tv, r.v - (r.finish ? 9 : 7.5) * dt); r.top = max(r.top, r.v);
      /* move */
      const f = clamp(1 / (1 - kap * clamp(r.x, -hw, hw)), .8, 1.25); r.s += r.v * f * dt; r.x += (r.vx + drift) * dt; const lim = hw + C.EDGE - .35; if (abs(r.x) > lim) { r.x = clamp(r.x, -lim, lim); if (abs(r.vx) > 3.4 && !(r.edT > t)) { r.edT = t + .5; this.e('edge', r, { p: abs(r.vx) }); } r.vx = -Math.sign(r.x) * 1.2; }
      const fl = r.fl = this.floor(r), fly = r.rocket > 0 ? 1.7 : r.sk > 0 && r.K === 'glide' ? 1.42 : 0; if (fly && r.tum <= 0 && !r.finish) { r.air = 1; r.y = damp(r.y, fly + sin(t * 5 + r.id) * .10, 4.5, dt); r.vy = 0; r.ramp = 1; r.trick = 0; } else if (r.air) { r.vy -= C.G * this.g * (r.P === 'float' ? .84 : 1) * (r.vy < 0 && r.ramp ? .82 : 1) * (r.leap > 0 ? .62 : 1) * dt; r.y += r.vy * dt; if (r.y <= fl && r.vy < 0) this.land(r); } else if (fl > 0) { if (abs(r.y - fl) < .6) r.y = fl; } else r.y = max(0, r.y);
      this.things(r, F, dt); this.follow(r, dt); if (!r.finish && !r.air && r.tum <= 0) this.gain(r, dt * .012); r.hw = hw;
      if (r.chicks > 0) for (const o of T.near(r.s + 1)) if ((o.kind === 'snack' || o.kind === 'big') && !this.isGone(o) && abs(o.s - r.s - .6) < 1.7 && abs(o.x - r.x) < 3.6) this.pick(r, o);
    }
    land(r) { const v = -r.vy; if (r.leap > 0) { r.leap = 0; r.safe = max(r.safe, .45); } r.y = r.fl; r.vy = 0; r.air = 0; if (r.trick && r.tum <= 0) { if (r.trT > .34) { r.boost = max(r.boost, r.P === 'air' ? 1.4 : .85); r.boostK = 1.36; r.tricks++; this.push(r, .2); this.gain(r, .3); this.charge(r, .10); this.e('trickland', r); } } else if (r.P === 'air' && r.tum <= 0 && v > 5) { r.boost = max(r.boost, .45); r.boostK = max(r.boostK, 1.18); } r.trick = 0; r.ramp = 0; r.shot = 0; this.e('land', r, r.fl > .2 ? { v, w: 1 } : { v }); }
    /* areas and ramps under the feet */
    ground(r, F, dt) {
      for (const o of this.T.near(r.s)) { const c = TT.KINDS[o.kind].cls; if (c !== 'area' && c !== 'gap' && c !== 'ramp' && c !== 'fling') continue; const ds = r.s - o.s, dx = r.x - o.x; if (abs(ds) > o.hl || abs(dx) > o.hw + .12 || abs((o.y || 0) - (c === 'ramp' ? 0 : r.y)) > .5 || (c === 'ramp' && r.fl > .5)) continue; if (c === 'fling') { if (!r.finish) this.fling(r, o); return; }
        if (r.veil > 0 && TT.KINDS[o.kind].area !== 'boost' && c !== 'ramp') { if (c === 'gap') { r.veil = max(r.veil, .1); if (r.mole > 0) r.mole = max(r.mole, .1); } continue; } if (c === 'gap') { if (abs(ds) < o.hl - .25 && !r.finish) { if (r.sk > 0 && r.K === 'wheel') { if (r.on !== 'river') r.on = 'river'; } else if (r.shield > 0) { this.unshield(r); r.vy = 7.5; r.air = 1; } else if (r.P === 'float' && !(r.floatT > this.t)) { r.floatT = this.t + 9; r.vy = 6.2; r.air = 1; this.e('floats', r); } else { r.splash = r.P === 'swim' ? .5 : 1.05; r.back = o.s + o.hl + .6; r.v = 0; r.combo = 0; r.dashT = r.boost = 0; r.hits++; r.stain = 0; this.shift(r, -1); this.e('splash', r, { s: r.s, x: r.x }); } } return; }
        if (c === 'ramp') { const u = (ds + o.hl) / (2 * o.hl); r.y = o.h * u; r.surfY = r.y; if (u > .90 && r.v > 5) { r.air = 1; r.ramp = 1; r.trick = 0; r.vy = 6.4 + (r.v - 12) * .12 + (r.P === 'jump' ? .7 : 0); this.e('ramp', r); } return; }
        const a = TT.KINDS[o.kind].area; if (a === 'river') { r.on = 'river'; continue; } if (a === 'rapid') { if (!(r.pad > .3)) this.e('rapid', r); r.pad = max(r.pad, .55); continue; } if (a === 'belt' || a === 'wind') { if (a === 'belt') { r.x += o.dir * 3.3 * dt; if (r.lastOn !== o.id) { r.lastOn = o.id; this.e('belt', r); } } continue; } if (a === 'boost') { if (!(r.pad > .5)) { this.e('pad', r); this.gain(r, .06); } r.pad = .95; r.safe = max(r.safe, .1); } else if (r.board > 0) { r.stain = max(0, (r.stain || 0) - dt); } else { if (r.on !== a) { if (r.lastOn !== o.id) { r.lastOn = o.id; this.e(a, r); } } r.on = a; if (a === 'mud') r.stain = min(1, (r.stain || 0) + dt * 1.6); if (a === 'water') r.stain = max(0, (r.stain || 0) - dt * 2); } }
      if (r.y > r.fl + .05 && !r.air) { r.air = 1; r.vy = 0; if (r.deckEnd > this.t && r.v > 5) { r.deckEnd = 0; r.vy = 5.2 + (r.v - 12) * .10; r.ramp = 1; r.trick = 0; this.e('deckoff', r); } }
    }
    pick(r, o) {
      /* a fruit is back at once, but not for the one who has just eaten it: not in a fall on the spot, not with the magnet */
      const k = o.kind; if (k === 'snack' || k === 'big') { const q = o.id * 8 + r.id; if (this.had.get(q) > this.t) return; this.had.set(q, this.t + 6); }
      if (k === 'snack') { const m = 1 + FRUIT.far * r.cu; this.take(o, BACK.snack); r.snacks++; if (r.P === 'hoard') { if (!(r.boost > FRUIT.nib)) { r.boost = FRUIT.nib; r.boostK = max(r.boostK, 1.13); } this.push(r, .006); } this.gain(r, this.hap && this.hap.k === 'treats' ? .2 : FRUIT.gain * m); this.charge(r, FRUIT.pow * m); r.combo = r.comboT > 0 ? r.combo + 1 : 1; r.comboT = 1.1; this.e('snack', r, { o: o.id, n: r.combo }); }
      else if (k === 'big') { this.take(o, BACK.big); r.snacks += 5; this.gain(r, 1); this.charge(r, .06); this.e('big', r, { o: o.id }); }
      else if (k === 'pawcoin') { if ((r.bot && r.bot.skill === undefined) || r.pup || !this.coins) return; this.take(o, 1e9); r.paws |= 1 << o.n; this.e('coin', r, { o: o.id, n: o.n }); }
      else if (k === 'box' && this.items) { this.take(o, 3.5); this.boxed(r, o.gold || (this.hap && this.hap.k === 'golden') ? 1 : 0); this.e('box', r, { o: o.id, g: o.gold || (this.hap && this.hap.k === 'golden') ? 1 : 0 }); }
    }
    things(r, F, dt) {
      if (r.splash > 0 || r.mole > 0) return; const t = this.t, big = r.big > 0, B = r.B, sm = (1 + .16 * B) * (r.P === 'small' ? .8 : 1) * (r.tiny > 0 ? .7 : 1), L = C.RL * (big ? 1.7 : sm), W = C.RW * (big ? 1.8 : sm), wheel = r.sk > 0 && r.K === 'wheel', strong = big || r.dashT > 0 || r.hot > 0 || r.bow > 0 || (r.sk > 0 && r.K === 'rollup'), thru = strong || r.P === 'heavy', lift = r.rocket > 0 || (r.sk > 0 && r.K === 'glide') ? .9 : 0;
      for (const o of this.T.near(r.s)) {
        const K = TT.KINDS[o.kind], c = K.cls; if (c === 'area' || c === 'gap' || c === 'ramp' || c === 'fling') continue; if (c !== 'pick' && (r.veil > 0 || r.leap > 0 || r.rocket > 0)) continue; if (c === 'deck') { this.deckSide(r, o); continue; } if (c === 'zip') { if (!r.zip && !r.finish && r.tum <= 0 && r.s - o.s > -o.hl && r.s - o.s < 1.8 - o.hl && abs(r.x - o.x) < 1.25 && r.y < 2.2) this.zipOn(r, o); continue; } if (this.gone.size && this.isGone(o)) continue; if (o.mv) { this.T.at(o, t); if (o.on === 0) continue; } else { o.cs = o.s; o.cx = o.x; o.cy = o.y; }
        const ds = r.s - o.cs, dx = r.x - o.cx, as = abs(ds), ax = abs(dx); if (c === 'ring') { if (as < .45 && ax < 1.05 && abs(r.y + .45 - o.y) < 1.1 && !(r.ringO === o.id && r.ringT > t)) { r.ringO = o.id; r.ringT = t + 2; r.hoops++; r.boost = max(r.boost, .9); r.boostK = max(r.boostK, 1.4); this.gain(r, .5); this.charge(r, .08); this.e('hoop', r, { o: o.id }); } continue; } if (c === 'spin') { this.spinner(r, o, ds, dx, strong); continue; }
        if (c === 'pick') { const g = o.kind === 'snack' && r.P === 'snack' ? .35 : 0; if (as < o.hl + L + .15 && ax < o.hw + W + .12 + g && r.y + .5 > o.cy - .55 && r.y - lift < o.cy + .9 && r.tum <= 0) this.pick(r, o); continue; }
        if (as < o.hl + L && ax < o.hw + W && r.y < o.cy + o.h * .82 && r.y + .7 > o.cy) {
          if (r.finish) continue; if (o.hit === r.id && o.hitT > t) continue; if (wheel && c === 'hard' && !strong && !o.along) { o.hit = r.id; o.hitT = t + .5; const sd = Math.sign(dx || (r.id % 2 ? 1 : -1)); r.vx = sd * 7; r.x += sd * .1; if (!r.air) { r.vy = 3.4; r.air = 1; r.y += .02; } this.charge(r, 0); this.e('boing', r, { o: o.id }); continue; }
          if (c === 'light') { this.take(o, 11); r.v *= thru ? 1 : .87 + .09 * B; this.e('knock', r, { o: o.id, s: o.cs, x: o.cx }); continue; }
          if (c === 'soft') { if (K.live) { o.hit = r.id; o.hitT = t + 1; this.take(o, 5); if (!thru && r.safe <= 0) { r.slow = .45 * (1 - .4 * B); r.v *= .76 + .10 * B; r.combo = 0; } this.e('shoo', r, { o: o.id, s: o.cs, x: o.cx }); continue; } this.take(o, 10); if (!thru) { r.slow = .5 * (1 - .4 * B); r.v *= .73 + .12 * B; r.combo = 0; } this.e('burst', r, { o: o.id, s: o.cs, x: o.cx }); continue; }
          if (strong || (r.pad > .3 && r.boost > 0)) { this.take(o, 9); if (!big && r.dashT > 0) r.dashT *= .66 + .20 * B; this.gain(r, .05); this.e('smash', r, { o: o.id, s: o.cs, x: o.cx }); continue; }
          if (r.safe > 0) { continue; } o.hit = r.id; o.hitT = t + 1; const side = Math.sign(dx || (r.id % 2 ? 1 : -1)), glance = ax > o.hw * .55 + W * .5 && !o.along;
          if (o.along) { r.x = o.cx + side * (o.hw + W + .05); r.vx = side * 2.2; r.v *= .9; this.e('scrape', r, { o: o.id }); continue; }
          if (this.knock(r, o.low ? 'trip' : 'crash', { kind: o.kind, vx: side * (glance ? 3.4 : 2.4) })) { if (!o.mv) r.s = min(r.s, o.cs - o.hl - L * .4); } else if (r.safe > 0 || r.sk > 0) this.take(o, 9), this.e('smash', r, { o: o.id, s: o.cs, x: o.cx }); continue;
        }
        /* a near miss: past a hard thing with a hand's width to spare, or just over it */
        if (c === 'hard' && !r.finish && r.tum <= 0 && r.safe <= 0 && !o.along && r.v > 8 && as < .5 && !(r.lastNear === o.id && r.lastNearT > t)) { const side = ax - o.hw - W; if ((side > 0 && side < .55 && r.y < o.h) || (K.low !== 1 && ax < o.hw && r.y > o.h * .8 && r.y < o.h + .55)) { r.lastNear = o.id; r.lastNearT = t + 2; r.near++; this.push(r, .12); this.gain(r, .13); this.charge(r, .045); this.e('near', r, { x: o.cx, side: Math.sign(o.cx - r.x) }); } }
      }
    }
    /* running close behind someone saves strength */
    follow(r, dt) { let ok = 0; if (!r.air && r.tum <= 0 && !r.finish && r.v > 8) for (const q of this.R) { if (q === r || q.splash > 0 || q.giant) continue; const d = q.s - r.s; if (d > .9 && d < 6 && abs(q.x - r.x) < .85) { ok = 1; break; } } r.slipT = ok ? r.slipT + dt : max(0, r.slipT - dt * 3); const was = r.slip; r.slip = damp(r.slip, r.slipT > (r.P === 'draft' ? .15 : .45) ? 1 : 0, 4, dt); if (r.slip > .5) this.gain(r, dt * .10); if (was <= .5 && r.slip > .5) this.e('slip', r); if (r.slipT > 1) r.slipT = 1; }
    /* runners push each other to the side; the heavier one pushes harder */
    bumps(dt) {
      const R = this.R, n = R.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = R[i], b = R[j]; if ((a.pup && b.pup) || a.veil > 0 || b.veil > 0 || a.zip || b.zip || a.hq >= 0 || b.hq >= 0) continue; if (a.giant || b.giant) { this.ram(a, b); continue; } if (a.team >= 0 && a.team === b.team) { this.five(a, b); continue; } if (a.splash > 0 || b.splash > 0 || (a.finish && b.finish && a.v < 1)) continue; const ka = a.big > 0 ? 1.7 : a.tiny > 0 ? .6 : 1, kb = b.big > 0 ? 1.7 : b.tiny > 0 ? .6 : 1, ds = b.s - a.s, dx = b.x - a.x, L = .46 * (ka + kb), W = .34 * (ka + kb); if (abs(ds) > L || abs(dx) > W || abs(a.y - b.y) > .8) continue; if (this.touch(a, b)) continue;
        if (ka !== kb) { const sm = ka > kb ? b : a, lg = ka > kb ? a : b; if (sm.safe <= 0 && !sm.finish && sm.tum <= 0 && !sm.pup) { if (sm.shield > 0) { this.unshield(sm); sm.safe = 1; } else if (sm.sk > 0 && ['wheel', 'halo', 'rollup', 'fleece', 'spikes'].includes(sm.K)) { sm.safe = 1; } else { sm.flat = 1.3; sm.safe = 2; sm.combo = 0; this.e('flat', sm, { by: lg.id }); } } continue; }
        const px = W - abs(dx), side = Math.sign(dx || (i % 2 ? 1 : -1)), wa = a.S.wt * (a.P === 'spike' ? 1.5 : a.P === 'heavy' ? 2.6 : 1) * (a.tum > 0 ? .4 : 1), wb = b.S.wt * (b.P === 'spike' ? 1.5 : b.P === 'heavy' ? 2.6 : 1) * (b.tum > 0 ? .4 : 1), qa = (a.pup ? 0 : 1) * wb / (wa + wb), qb = (b.pup ? 0 : 1) * wa / (wa + wb); if (abs(ds) < L * .8) { a.x -= side * px * qa * min(1, dt * 14); b.x += side * px * qb * min(1, dt * 14); const rel = (a.vx - b.vx) * side; if (rel > 0) { const p = rel * 1.05; a.vx -= side * p * qa; b.vx += side * p * qb; if (rel > 2.2 && !(a.bT > this.t)) { a.bT = b.bT = this.t + .5; const w = wa * abs(a.vx) > wb * abs(b.vx) ? b : a; const k = clamp(rel * .5, .8, 2.6); a.vx -= side * k * qa * 2; b.vx += side * k * qb * 2; this.e('bump', a, { b: b.id, p: rel }); } } }
        else { const back = ds > 0 ? a : b, fr = ds > 0 ? b : a; if (back.v > fr.v) { const m = (back.v * back.S.wt + fr.v * fr.S.wt) / (back.S.wt + fr.S.wt); if (!back.pup) back.v = lerp(back.v, m, .5); if (!fr.pup) fr.v = lerp(fr.v, m + .4, .5); } }
      }
    }
    /* thrown, rolling and dropped things */
    fly(dt) {
      const T = this.T, t = this.t; for (const q of this.shots) {
        q.t += dt; q.life -= dt; q.ps = q.s; q.px = q.x; if (q.life <= 0) { q.dead = 1; this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x }); continue; }
        if (q.k === 'soap') { for (const r of this.R) if (!r.pup && !r.air && !r.finish && !(r.veil > 0) && !(r.sk > 0 && r.K === 'wheel') && abs(q.f - r.fl) < .6 && abs(r.s - q.s) < .8 && abs(r.x - q.x) < .85 && !(r.id === q.by && q.t < 1) && r.splash <= 0) { q.dead = 1; if (r.dashT > 0 || r.big > 0 || r.hot > 0) this.e('smashsoap', r, { id: q.id }); else this.knock(r, 'spin', { kind: 'soap', by: q.by === r.id ? -1 : q.by }); this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x, hit: 1 }); break; } continue; }
        if (q.k === 'honey') { for (const r of this.R) if (!r.pup && !r.air && !r.finish && !q['h' + r.id] && abs(q.f - r.fl) < .6 && abs(r.s - q.s) < 1.8 && abs(r.x - q.x) < 2.25 && !(r.id === q.by && q.t < 1.5) && r.splash <= 0) { q['h' + r.id] = 1; if (r.veil > 0 || r.dashT > 0 || r.big > 0 || r.hot > 0 || r.safe > 1) continue; r.sticky = 1.3; r.v *= .7; r.combo = 0; this.e('honeyed', r, { by: q.by }); this.e('scored', this.R[q.by], { on: r.id, k: q.k }); } continue; }
        if (this.fly2(q, dt)) continue; q.s += q.v * dt; const hw = T.val(T.hw, q.s) - .3;
        if (q.k === 'bees') { const r = this.R[q.to]; if (!r || r.finish) { q.life = min(q.life, .4); continue; } q.v = max(q.v, r.v + 11); if (q.s > r.s - .4) q.s = r.s - .4; q.x += clamp((r.x - q.x) * 5, -9, 9) * dt; q.y = damp(q.y, .9 + r.y, 3, dt); if (!r.pup && r.s - q.s < 1 && abs(r.x - q.x) < 1 && !(r.splash > 0)) { q.dead = 1; if (!this.guard(r, q.by, 1) && !(r.big > 0) && !(r.hot > 0) && !(r.dashT > 0)) { r.bees = r.P === 'calm' ? 1.4 : q.g ? 5.2 : 3.6; r.combo = 0; this.e('stung', r, { by: q.by }); this.e('scored', this.R[q.by], { on: r.id, k: q.k }); } } }
        else if (q.k === 'pumpkin') { let tg = null; for (const r of this.R) if (r.id !== q.by && !(r.veil > 0) && !r.finish && r.s > q.s && r.s < q.s + 14 && (!tg || r.s < tg.s)) tg = r; if (tg) q.x += clamp(tg.x - q.x, -1, 1) * 2.6 * dt; q.x = clamp(q.x, -hw + .4, hw - .4); for (const r of this.R) if (!r.pup && r.id !== q.by && !r.finish && abs(r.s - q.s) < (q.g ? 1.5 : 1) && abs(r.x - q.x) < (q.g ? 1.7 : 1.05) && r.y < (q.g ? 1.8 : 1.2) && !(r.veil > 0) && r.splash <= 0 && !(q['h' + r.id])) { q['h' + r.id] = 1; q.n++; if (this.knock(r, 'crash', { kind: 'pumpkin', by: q.by, vx: Math.sign(r.x - q.x || 1) * 3 })) this.e('scored', this.R[q.by], { on: r.id, k: q.k }); if (q.n >= (q.g ? 6 : 3)) q.dead = 1; } for (const o of T.near(q.s)) { const K = TT.KINDS[o.kind]; if ((K.cls !== 'hard' && K.cls !== 'soft' && K.cls !== 'light') || o.along || this.isGone(o)) continue; T.at(o, t); if (abs(o.cs - q.s) < o.hl + .7 && abs(o.cx - q.x) < o.hw + (q.g ? 1.2 : .6)) { this.take(o, 9); this.e('smash', null, { o: o.id, s: o.cs, x: o.cx }); } } }
        else { const r = q.to >= 0 ? this.R[q.to] : null; if (r && !r.finish) { q.x += clamp((r.x - q.x) * 6, -9, 9) * dt; if (r.s - q.s > 1) q.v = max(q.v, r.v + 12); } q.y = .8 + sin(min(1, q.t * 1.2) * Math.PI) * .9; for (const p of this.R) if (!p.pup && p.id !== q.by && !p.finish && abs(p.s - q.s) < 1 && abs(p.x - q.x) < .8 && !(p.veil > 0) && p.splash <= 0) { q.dead = 1; if (p.shield > 0) this.unshield(p); else if (p.safe <= 0 && !(p.big > 0) && !this.guard(p, q.by)) { p.mudT = p.P === 'mud' ? 0 : 1.7; if (p.P === 'mud') { p.boost = 1.2; p.boostK = 1.25; } p.stain = 1; p.combo = 0; this.e('mudhit', p, { by: q.by }); this.e('scored', this.R[q.by], { on: p.id, k: q.k }); } break; } }
        if (q.dead) this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x, hit: 1 });
      }
      this.shots = this.shots.filter(q => !q.dead);
    }
  }
  TT.Race = Race;
})(typeof window !== 'undefined' ? window : globalThis);
