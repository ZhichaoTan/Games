/* ==== src/core/00-math.js ==== */
/* Numbers used by the rules and by the pictures. Everything in core/ also runs without a browser (tests, sims). */
(function (g) {
  'use strict';
  const TT = g.TT = g.TT || {};
  TT.clamp = (x, a, b) => x < a ? a : x > b ? b : x; TT.lerp = (a, b, t) => a + (b - a) * t;
  TT.sstep = (a, b, x) => { x = TT.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  TT.damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
  /* a repeatable stream of random numbers */
  TT.rng = seed => { let a = (seed * 2654435761 ^ 0x9e3779b9) >>> 0; const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (lo, hi) => lo + (hi - lo) * f(); f.i = (lo, hi) => Math.floor(f.r(lo, hi + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.sign = () => f() < .5 ? -1 : 1; return f; };
  const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  TT.noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  TT.fbm = (x, y, o) => { let s = 0, a = .5, t = 0; for (let k = 0; k < (o || 3); k++) { s += a * TT.noise(x + k * 17.3, y - k * 9.1); t += a; a *= .5; x *= 2.03; y *= 2.03; } return s / t; };
  TT.hash = h2;
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/05-wear.js ==== */
/* Everything an animal can wear. Pieces that everybody can wear, and for every kind of animal two sets of its own that nobody else has.
   TT.WEAR = { name: [place on the body, price in snacks, kind it belongs to or '', set] } */
(function (g) {
  'use strict';
  const TT = g.TT = g.TT || {};
  const W = TT.WEAR = { strawhat: ['hat', 60], bow: ['hat', 60], party: ['hat', 90], wreath: ['hat', 120], santa: ['hat', 120], yuzu: ['hat', 160], crownhat: ['hat', 400], bell: ['neck', 60], scarf: ['neck', 90], bandana: ['neck', 90], shades: ['face', 150], pack: ['back', 180], cape: ['back', 260] };
  /* the sets: kind -> [[id, Chinese, English, { place: [piece, Chinese, English] }], ...] */
  const S = TT.SETS = {
    pig: [['chef', '小厨师', 'Little chef', { hat: ['toque', '厨师帽', 'Chef hat'], neck: ['kerchief', '格子领巾', 'Checked kerchief'], back: ['pans', '锅铲背包', 'Pots and pans'] }],
      ['pilot', '飞天小猪', 'Sky pilot', { hat: ['helm', '飞行皮帽', 'Flying cap'], neck: ['silk', '白丝巾', 'Silk scarf'], back: ['prop', '螺旋桨', 'Propeller'] }]],
    shiba: [['fest', '夏日祭', 'Summer festival', { hat: ['hachi', '祭典头巾', 'Festival headband'], neck: ['rope', '麻绳结', 'Festival rope'], back: ['happi', '祭典短褂', 'Happi coat'] }],
      ['samurai', '小武士', 'Little samurai', { hat: ['kabuto', '武士盔', 'Samurai helmet'], neck: ['gorget', '护颈甲', 'Neck armour'], back: ['banner', '背旗', 'Banners'] }]],
    corgi: [['guard', '小卫兵', 'Royal guard', { hat: ['bearskin', '高毛帽', 'Bearskin'], neck: ['goldcollar', '金扣红领', 'Gold-button collar'], back: ['drums', '小军鼓', 'Marching drum'] }],
      ['post', '小邮差', 'Post carrier', { hat: ['postcap', '邮差帽', 'Post cap'], neck: ['tie', '条纹领带', 'Striped tie'], back: ['mail', '邮包', 'Mail bags'] }]],
    cat: [['wizard', '小魔法师', 'Little wizard', { hat: ['wizhat', '魔法帽', 'Wizard hat'], face: ['rounds', '圆眼镜', 'Round glasses'], back: ['starcape', '星星斗篷', 'Star cape'] }],
      ['pirate', '小海盗', 'Little pirate', { hat: ['tricorn', '海盗帽', 'Pirate hat'], face: ['patch', '眼罩', 'Eye patch'], neck: ['coins', '金币项链', 'Coin necklace'], back: ['chest', '藏宝箱', 'Treasure chest'] }]],
    bunny: [['magic', '魔术师', 'Magician', { hat: ['tophat', '高礼帽', 'Top hat'], neck: ['bowtie', '红领结', 'Red bow tie'], back: ['cards', '扑克扇', 'Fan of cards'] }],
      ['fairy', '花仙子', 'Flower fairy', { hat: ['bluebell', '铃兰帽', 'Bellflower cap'], neck: ['petals', '花瓣领', 'Petal collar'], back: ['wings', '蝴蝶翅膀', 'Butterfly wings'] }]],
    lamb: [['sleepy', '睡衣派对', 'Pyjama party', { hat: ['nightcap', '睡帽', 'Nightcap'], face: ['sleepmask', '眼罩推额头', 'Sleep mask'], back: ['pillow', '小枕头', 'Pillow roll'] }],
      ['candy', '糖果屋', 'Candy house', { hat: ['cupcake', '蛋糕帽', 'Cupcake hat'], neck: ['candies', '糖果项链', 'Candy necklace'], back: ['lollies', '棒棒糖', 'Lollipops'] }]],
    redpanda: [['kungfu', '功夫小子', 'Kung fu kid', { hat: ['bamboohat', '竹斗笠', 'Bamboo hat'], neck: ['beads', '木珠串', 'Wooden beads'], back: ['gourd', '葫芦和木棍', 'Gourd and staff'] }],
      ['fire', '消防员', 'Firefighter', { hat: ['firehat', '消防帽', 'Fire helmet'], neck: ['firecollar', '反光衣领', 'Fire jacket collar'], back: ['hose', '水箱和水管', 'Tank and hose'] }]],
    capybara: [['spa', '泡温泉', 'Hot spring', { hat: ['towel', '头顶毛巾', 'Folded towel'], neck: ['yuzuring', '柚子圈', 'Ring of yuzu'], back: ['tub', '小木桶', 'Wooden tub'] }],
      ['angler', '钓鱼去', 'Gone fishing', { hat: ['buckethat', '渔夫帽', 'Bucket hat'], neck: ['fishline', '小鱼串', 'String of fish'], back: ['rod', '钓竿和鱼篓', 'Rod and creel'] }]],
    fox: [['sleuth', '小侦探', 'Detective', { hat: ['deerstalker', '侦探帽', 'Detective hat'], neck: ['checktie', '格子领结', 'Checked bow tie'], back: ['capelet', '格子披肩', 'Tweed capelet'] }],
      ['thief', '怪盗', 'Phantom thief', { face: ['mask', '黑面具', 'Black mask'], neck: ['longscarf', '红长巾', 'Long red scarf'], back: ['sack', '宝石袋', 'Bag of gems'] }]],
    croc: [['dentist', '小牙医', 'Little dentist', { hat: ['headmirror', '额头反光镜', 'Head mirror'], neck: ['teethring', '牙齿项链', 'String of teeth'], back: ['toothbrush', '大牙刷和牙膏', 'Giant toothbrush'] }],
      ['nile', '尼罗河小王', 'Child of the Nile', { hat: ['nemes', '条纹头巾', 'Striped head cloth'], neck: ['goldbib', '黄金宽项圈', 'Wide gold collar'], back: ['scarab', '圣甲虫翅膀', 'Winged scarab'] }],
      ['disco', '摇摆打碟手', 'Disc jockey', { hat: ['headphones', '发光耳机', 'Glowing headphones'], face: ['pixels', '像素墨镜', 'Pixel glasses'], neck: ['lightbeads', '荧光珠和唱片', 'Light beads and record'], back: ['boombox', '手提音响', 'Boombox'] }]],
    tiger: [['lion', '舞狮', 'Lion dance', { hat: ['lionhead', '狮头帽', 'Lion head'], neck: ['bigbells', '铃铛绒球圈', 'Bells and pompoms'], back: ['lionback', '狮被', 'Lion blanket'] }],
      ['boxer', '拳击冠军', 'Boxing champion', { hat: ['headgear', '拳击头盔', 'Headgear'], neck: ['medal', '金牌', 'Gold medal'], back: ['gloves', '拳击手套', 'Boxing gloves'] }]],
    panda: [['space', '宇航员', 'Astronaut', { hat: ['spacehelm', '太空头盔', 'Space helmet'], neck: ['spacering', '太空服领圈', 'Suit ring'], back: ['jetpack', '喷气背包', 'Jet pack'] }],
      ['bamboo', '竹林隐士', 'Bamboo hermit', { hat: ['leafhat', '竹叶帽', 'Bamboo leaf hat'], neck: ['teapot', '小茶壶', 'Tiny teapot'], back: ['basket', '竹笋背篓', 'Basket of shoots'] }]],
    deer: [['forest', '森林精灵', 'Forest spirit', { hat: ['mushroom', '蘑菇帽', 'Mushroom hat'], neck: ['acorns', '橡果项链', 'Acorn necklace'], back: ['leafcloak', '树叶斗篷', 'Leaf cloak'] }],
      ['sleigh', '圣诞驯鹿', 'Christmas deer', { hat: ['antlers', '彩灯鹿角', 'Antlers with lights'], face: ['rednose', '红鼻子', 'Red nose'], neck: ['harness', '雪橇铃铛', 'Sleigh bells'], back: ['gifts', '礼物堆', 'Pile of gifts'] }]],
    otter: [['diver', '潜水员', 'Diver', { face: ['divemask', '潜水镜', 'Diving mask'], neck: ['shells', '贝壳项链', 'Shell necklace'], back: ['airtank', '氧气瓶', 'Air tanks'] }],
      ['surf', '冲浪手', 'Surfer', { hat: ['visor', '花朵遮阳帽', 'Flower visor'], neck: ['lei', '花环', 'Flower lei'], back: ['surfboard', '冲浪板', 'Surfboard'] }]],
    hedgehog: [['rock', '摇滚明星', 'Rock star', { hat: ['mohawk', '彩虹鸡冠头', 'Rainbow mohawk'], face: ['starshades', '星星墨镜', 'Star glasses'], neck: ['studs', '铆钉项圈', 'Studded collar'], back: ['guitar', '电吉他', 'Electric guitar'] }],
      ['garden', '小园丁', 'Gardener', { hat: ['flowerpot', '花盆帽', 'Flowerpot hat'], neck: ['ladybirds', '瓢虫领巾', 'Ladybird scarf'], back: ['apples', '苹果筐', 'Basket of apples'] }]],
    duckling: [['rain', '下雨天', 'Rainy day', { hat: ['rainhat', '黄雨帽', 'Rain hat'], neck: ['raincollar', '雨衣领', 'Raincoat collar'], back: ['umbrella', '小雨伞', 'Umbrella'] }],
      ['sailor', '小水手', 'Little sailor', { hat: ['sailorcap', '水手帽', 'Sailor cap'], neck: ['sailorcollar', '水手领', 'Sailor collar'], back: ['lifebuoy', '救生圈', 'Lifebuoy'] }]],
    penguin: [['gent', '小绅士', 'Little gentleman', { hat: ['bowler', '圆礼帽', 'Bowler hat'], face: ['moustache', '翘胡子', 'Moustache'], neck: ['watch', '金怀表', 'Pocket watch'] }],
      ['ski', '滑雪去', 'Ski trip', { hat: ['beanie', '绒球毛线帽', 'Pompom beanie'], face: ['goggles', '滑雪镜', 'Ski goggles'], back: ['skis', '滑雪板', 'Skis'] }]],
  };
  const P = [{ hat: 90, neck: 80, face: 120, back: 160 }, { hat: 180, neck: 150, face: 200, back: 260 }, { hat: 220, neck: 180, face: 240, back: 300 }]; TT.WEARNAME = {};
  for (const k in S) S[k].forEach(([id, , , ps], i) => { for (const p in ps) { const n = k + '_' + ps[p][0]; W[n] = [p, P[i][p], k, id]; TT.WEARNAME[n] = [ps[p][1], ps[p][2]]; } });
  TT.WEAR_PLACE = {}; for (const k in W) { TT.WEAR_PLACE[k] = W[k][0]; if (W[k].length < 3) W[k].push('', ''); }
  /* may this kind wear it */
  TT.wearFor = (kind, n) => !!W[n] && (!W[n][2] || W[n][2] === kind);
  /* the set that is worn completely, or '' */
  TT.setOf = (kind, w) => { for (const [id, , , ps] of S[kind] || []) if (Object.keys(ps).every(p => w && w[p] === kind + '_' + ps[p][0])) return id; return ''; };
  /* what is left behind when running: name -> how many paw coins open it */
  TT.TRAILS = { hearts: 3, petals: 7, leaves: 12, stars: 17, bubbles: 23, snow: 30, notes: 38, rainbow: 48 };
  /* how close an animal is to its player: points needed for level 1 to 5 */
  TT.BOND = [0, 4, 11, 22, 40];
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/10-track.js ==== */
/* A track: a line through the world, everything that lies on it, and the maths between the two spaces.
   Track space: s = way along the middle line from the start line, x = to the side (right +), y = height above the ground. World space: Y up.
   Heading yaw: forward = (sin yaw, 0, cos yaw), right = (-cos yaw, 0, sin yaw). */
(function (g) {
  'use strict';
  const TT = g.TT, DS = .5, PRE = 30, POST = 90, { clamp, lerp } = TT, sin = Math.sin, cos = Math.cos;
  /* what the things on a track are. cls: hard = you fall over, soft = it bursts and slows you, light = you knock it away, area = lies on the ground, pick = collect it.
     hw/hl = half size across/along, h = height (jump over it when low) */
  const K = TT.KINDS = {
    rock: { cls: 'hard', hw: .62, hl: .55, h: .85 }, block: { cls: 'hard', hw: 1.0, hl: .85, h: 1.5 }, wall: { cls: 'hard', hw: 1.9, hl: .28, h: 1.15 }, log: { cls: 'hard', hw: 1.6, hl: .32, h: .48, low: 1 },
    bush: { cls: 'soft', hw: .85, hl: .8, h: .9 }, pot: { cls: 'light', hw: .42, hl: .42, h: .7 },
    roller: { cls: 'hard', hw: .85, hl: .8, h: 1.55, move: 1 }, walker: { cls: 'soft', hw: .45, hl: .4, h: .7, move: 1, live: 1 }, swing: { cls: 'hard', hw: .7, hl: .6, h: 1.5, move: 1 },
    mud: { cls: 'area', hw: 1.7, hl: 2.4, area: 'mud' }, ice: { cls: 'area', hw: 2.2, hl: 3.4, area: 'ice' }, water: { cls: 'area', hw: 2.2, hl: 3, area: 'water' }, boost: { cls: 'area', hw: 1.15, hl: 1.7, area: 'boost' },
    ramp: { cls: 'ramp', hw: 1.5, hl: 1.5, h: .85 }, gap: { cls: 'gap', hw: 9, hl: 1.5 },
    tramp: { cls: 'fling', hw: 1.2, hl: 1.2, h: .38 }, cannon: { cls: 'fling', hw: 1.1, hl: 1.3, h: 1.6 }, hoop: { cls: 'ring', hw: 1.05, hl: .4, h: 2 }, spinner: { cls: 'spin', hw: 3.1, hl: 3.1, h: .5, move: 1 }, dropnut: { cls: 'hard', hw: .72, hl: .7, h: 1.4, move: 1 }, belt: { cls: 'area', hw: 4, hl: 3, area: 'belt' }, wind: { cls: 'area', hw: 6, hl: 7, area: 'wind' }, pawcoin: { cls: 'pick', hw: .6, hl: .55, h: 1.2 },
    snack: { cls: 'pick', hw: .55, hl: .5, h: 1.2 }, big: { cls: 'pick', hw: .7, hl: .6, h: 1.3 }, box: { cls: 'pick', hw: .75, hl: .6, h: 1.5 },
  };
  function smooth(a, w) { const n = a.length, o = new Float64Array(n), r = Math.max(1, Math.round(w / DS / 2)); for (let pass = 0; pass < 2; pass++) { let sum = 0, c = 0; const p = new Float64Array(n + 1); for (let i = 0; i < n; i++) p[i + 1] = p[i] + a[i]; for (let i = 0; i < n; i++) { const lo = Math.max(0, i - r), hi = Math.min(n, i + r + 1); o[i] = (p[hi] - p[lo]) / (hi - lo); } a = Float64Array.from(o); } return a; }
  class Track {
    /* def: { id, world, seed, path: [[length, turn in degrees (right +), climb, width], ...], plan: [...], marks: [...] } */
    constructor(def) {
      this.def = def; const P = def.path, L = this.len = P.reduce((a, p) => a + p[0], 0), n = this.n = Math.round((L + PRE + POST) / DS) + 1; let kap = new Float64Array(n), sl = new Float64Array(n), wd = new Float64Array(n), W = def.width || 8.6; wd.fill(W); let at = 0;
      for (const [len, turn, climb, w] of P) { const a = Math.round((at + PRE) / DS), b = Math.round((at + len + PRE) / DS); if (w) W = w; for (let i = a; i < b; i++) { kap[i] = (turn || 0) * Math.PI / 180 / len; sl[i] = (climb || 0) / len; } for (let i = a; i < n; i++) wd[i] = W; at += len; }
      const end = Math.round((L + PRE) / DS); for (let i = end; i < n; i++) wd[i] = def.width || 8.6;
      kap = smooth(kap, 11); sl = smooth(sl, 13); wd = smooth(wd, 10); this.kap = Float32Array.from(kap); this.sl = Float32Array.from(sl); this.hw = Float32Array.from(wd, x => x / 2); this.bank = Float32Array.from(kap, k => clamp(k * 5.2, -.20, .20));
      const X = this.X = new Float32Array(n), Y = this.Y = new Float32Array(n), Z = this.Z = new Float32Array(n), A = this.yaw = new Float32Array(n); let x = 0, y = 0, z = 0, a = def.yaw0 || 0;
      for (let i = 0; i < n; i++) { X[i] = x; Y[i] = y; Z[i] = z; A[i] = a; const m = a - kap[i] * DS / 2; x += sin(m) * DS; z += cos(m) * DS; y += sl[i] * DS; a -= kap[i] * DS; }
      this.things = []; this.marks = def.marks || []; this.seed = def.seed || 1; this.s0 = -PRE; this.s1 = L + POST; this.nid = 0;
    }
    /* the values of the middle line at s */
    val(a, s) { let t = (s + PRE) / DS; t = t < 0 ? 0 : t > this.n - 1.001 ? this.n - 1.001 : t; const i = t | 0; return a[i] + (a[i + 1] - a[i]) * (t - i); }
    frame(s, o) {
      let t = (s + PRE) / DS; t = t < 0 ? 0 : t > this.n - 1.001 ? this.n - 1.001 : t; const i = t | 0, f = t - i, j = i + 1; o = o || {}; const q = a => a[i] + (a[j] - a[i]) * f;
      o.x = q(this.X); o.y = q(this.Y); o.z = q(this.Z); o.yaw = q(this.yaw); o.slope = q(this.sl); o.bank = q(this.bank); o.kap = q(this.kap); o.hw = q(this.hw); return o;
    }
    /* track space -> world. o gets x, y, z; extra: rx.. = right, ux.. = up, fx.. = forward when full */
    pos(s, x, y, o) { const F = this.frame(s, this._f || (this._f = {})), sy = sin(F.yaw), cy = cos(F.yaw), sb = sin(F.bank), cb = cos(F.bank), k = 1 / Math.sqrt(1 + F.slope * F.slope), h = F.slope * k; o = o || {}; const ex = -cy * cb, ey = -sb, ez = sy * cb, ux = -sy * h * cb - cy * sb, uy = k * cb, uz = -cy * h * cb + sy * sb; o.x = F.x + ex * x + ux * y; o.y = F.y + ey * x + uy * y; o.z = F.z + ez * x + uz * y; return o; }
    add(kind, s, x, o) { const k = K[kind], t = Object.assign({ id: this.nid++, kind, s, x, hw: k.hw, hl: k.hl, h: k.h || 0, y: 0, yaw: 0, sc: 1 }, o || {}); if (o && o.sc && !o.hw) { t.hw = k.hw * o.sc; t.hl = k.hl * o.sc; t.h = (k.h || 0) * o.sc; } this.things.push(t); return t; }
    /* sorts everything and prepares quick look-up by s */
    done() { const T = this.things; T.sort((a, b) => a.s - b.s || a.id - b.id); T.forEach((t, i) => { t.id = i; }); const B = this.BIN = 8, n = Math.ceil((this.s1 - this.s0) / B) + 1; this.bins = Array.from({ length: n }, () => []); for (const t of T) { const r = t.hl + (t.mv && t.mv.k === 's' ? t.mv.a : 0) + .6, a = Math.max(0, Math.floor((t.s - r - this.s0) / B)), b = Math.min(n - 1, Math.floor((t.s + r - this.s0) / B)); for (let i = a; i <= b; i++) this.bins[i].push(t); } return this; }
    near(s) { return this.bins[clamp(Math.floor((s - this.s0) / this.BIN), 0, this.bins.length - 1)]; }
    /* where a moving thing is at race time t. Writes t.cs, t.cx (and t.cy for hoppers) */
    at(o, t) {
      const m = o.mv; if (!m) { o.cs = o.s; o.cx = o.x; o.cy = o.y; return o; } const u = t / m.T + (m.ph || 0), f = u - Math.floor(u); o.cs = o.s; o.cx = o.x; o.cy = o.y;
      if (m.k === 'x') { const c = cos(f * Math.PI * 2); o.cx = o.x + m.a * c; o.dir = -sin(f * Math.PI * 2); }                                    /* to and fro across the road */
      else if (m.k === 'walk') { const q = f < .5 ? f * 2 : 2 - f * 2, e = clamp((q - .06) / .88, 0, 1); o.cx = o.x + m.a * (e * 2 - 1); o.dir = f < .5 ? 1 : -1; o.rest = q < .06 || q > .94 ? 1 : 0; } /* walks over, waits, walks back */
      else if (m.k === 's') { o.cs = o.s + m.a * (1 - 2 * f); o.cx = o.x + (m.w || 0) * sin(f * Math.PI * 4); o.dir = -1; o.on = f > .02 && f < .98 ? 1 : 0; }           /* rolls towards the runners along the road, then starts again */
      else if (m.k === 'roll') { const e = f; o.cx = o.x + m.a * (e * 2 - 1); o.dir = Math.sign(m.a); o.on = f > .01 && f < .99 ? 1 : 0; }                              /* rolls across and is gone */
      else if (m.k === 'swing') { const c = sin(f * Math.PI * 2); o.ang = c * m.g; o.cx = o.x + sin(o.ang) * m.a; o.cy = (1 - cos(o.ang)) * m.a; }                   /* hangs from an arch */
      else if (m.k === 'spin') { o.ang = f * Math.PI * 2 * (m.dir || 1); }                                                                                        /* a turnstile */
      else if (m.k === 'drop') { const q = clamp((f - .52) / .12, 0, 1); o.cy = f < .52 ? 9 : 9 * (1 - q * q) + (f > .64 ? Math.abs(sin((f - .64) * 26)) * .5 * Math.max(0, 1 - (f - .64) * 7) : 0); o.on = f > .5 && f < .97 ? 1 : 0; o.warn = f < .64 ? clamp(f / .52, .15, 1) : 0; }   /* falls from above: first only its shadow, growing */
      return o;
    }
  }
  TT.Track = Track; Track.DS = DS; Track.PRE = PRE; Track.POST = POST;
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/15-plan.js ==== */
/* Fills a track from its plan: a list of short scenes, one after the other, such as ['slalom', 4] or ['ramp']. Each scene leaves a way through.
   Roles (rock, block, wall, log, bush, pot, roller, walker, swing, mud, ice, water, boost, ramp, gap) look different in every world. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp } = TT;
  const S = {};                                       // scene: (c, ...args) puts things from c.s on and returns its length. c = { T track, r random, s, d difficulty 0..1, hw(s) }
  const sn = (c, s, x, y) => c.T.add('snack', s, clamp(x, -c.hw(s) + .5, c.hw(s) - .5), y ? { y } : null);
  const line = (c, s, n, x0, x1, gap) => { gap = gap || 2.1; for (let i = 0; i < n; i++) sn(c, s + i * gap, lerp(x0, x1 === undefined ? x0 : x1, n > 1 ? i / (n - 1) : 0)); return n * gap; };
  const arc = (c, s, x, len, top, n) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n; sn(c, s + t * len, x, 4 * top * t * (1 - t) + .05); } };
  S.rest = (c, n) => n || 12;
  S.snacks = (c, n, shape) => { n = n || 6; const w = c.hw(c.s) - 1.2, a = c.r.r(-w, w), b = c.r.r(-w, w); if (shape === 'wave') { for (let i = 0; i < n; i++) sn(c, c.s + i * 2.1, Math.sin(i * .62 + c.r.i(0, 1) * 0 + c.k) * w * .85); return n * 2.1; } if (shape === 'pair') { line(c, c.s, n, -w * .7); line(c, c.s, n, w * .7); return n * 2.1; } return line(c, c.s, n, a, b); };
  S.big = c => { const w = c.hw(c.s) - 1; c.T.add('big', c.s + 4, c.r.sign() * w); return 8; };
  S.boxes = (c, n) => { n = n || 4; const w = c.hw(c.s) - .9; for (let i = 0; i < n; i++) c.T.add('box', c.s + 2, lerp(-w, w, n > 1 ? i / (n - 1) : .5)); return 5; };
  /* a wall right across with one opening */
  S.gate = (c, n) => { n = n || 1; let s = c.s + 3, px = 0; for (let k = 0; k < n; k++) { const w = c.hw(s), op = lerp(1.75, 1.35, c.d); let x = clamp(c.r.r(-w + op, w - op), px - 3.4, px + 3.4); x = clamp(x, -w + op, w - op); const put = (a, b) => { const len = b - a; if (len < .7) return; const m = Math.max(1, Math.round(len / 3.4)); for (let i = 0; i < m; i++) c.T.add('wall', s, a + len * (i + .5) / m, { hw: len / m / 2 - .02, v: c.r.i(0, 3) }); }; put(-w - .3, x - op); put(x + op, w + .3); line(c, s - 3.2, 4, x, x, 2); px = x; s += lerp(17, 13.5, c.d); } return s - c.s - 6; };
  /* blocks left and right in turn */
  S.slalom = (c, n) => { n = n || 4; const gap = lerp(12.5, 10.2, c.d); let sd = c.r.sign(), s = c.s + 3; for (let i = 0; i < n; i++) { const w = c.hw(s), x = sd * lerp(w * .42, w * .34, c.d); c.T.add('block', s, x + sd * 1.05, { v: c.r.i(0, 3), yaw: c.r.r(-.3, .3) }); c.T.add('block', s + c.r.r(-.4, .4), x - sd * .95, { v: c.r.i(0, 3), yaw: c.r.r(-.3, .3) }); sn(c, s - 1.6, x - sd * 3.1); sn(c, s + .4, x - sd * 3.3); sn(c, s + 2.4, x - sd * 3.0); sd = -sd; s += gap; } return s - c.s - gap + 5; };
  /* scattered things, with a winding way through that some snacks show */
  S.field = (c, len, mix) => {
    len = len || 34; const kinds = mix || ['rock', 'rock', 'pot', 'bush', 'block'], st = 1; let x = c.r.r(-1.5, 1.5), v = 0; const way = []; for (let q = 0; q <= len; q += st) { const w = c.hw(c.s + q) - .9; v = clamp(v + c.r.r(-.22, .22), -.30, .30); x += v; if (Math.abs(x) > w) { x = clamp(x, -w, w); v *= -.7; } way.push(x); }
    const put = []; let tries = 0; const want = Math.round(len * lerp(.30, .46, c.d)); while (put.length < want && tries++ < want * 14) { const q = c.r.r(2, len - 2), w = c.hw(c.s + q), k = c.r.pick(kinds), K = TT.KINDS[k], X = c.r.r(-w + .3, w - .3), free = K.cls === 'hard' ? K.hw + lerp(1.25, .95, c.d) : K.hw + .5; let ok = Math.abs(X - way[Math.round(q)]) > free; for (const p of put) if (Math.abs(p[0] - q) < 2.5 && Math.abs(p[1] - X) < p[2] + K.hw + .5) ok = false; if (ok) { put.push([q, X, K.hw]); c.T.add(k, c.s + q, X, { yaw: c.r.r(-3, 3), v: c.r.i(0, 3), sc: c.r.r(.88, 1.12) }); } }
    for (let q = 3; q < len - 2; q += 2.2) if (c.r() < .62) sn(c, c.s + q, way[Math.round(q)]); return len;
  };
  /* something low right across: jump */
  S.log = (c, n) => { n = n || 1; let s = c.s + 4; const gap = lerp(13, 11, c.d); for (let i = 0; i < n; i++) { const w = c.hw(s), m = Math.max(2, Math.round(w * 2 / 3.2)); for (let k = 0; k < m; k++) c.T.add('log', s, lerp(-w, w, (k + .5) / m), { hw: w / m, v: c.r.i(0, 3) }); arc(c, s - 3.6, c.r.r(-w * .6, w * .6), 7.6, 1.15, 5); s += gap; } return s - c.s - gap + 5; };
  /* half the road is low (jump), the other half is shut */
  S.half = c => { const s = c.s + 4, w = c.hw(s), sd = c.r.sign(), m = c.r.r(-.5, .5) * w * .5; const a = sd > 0 ? -w : m, b = sd > 0 ? m : w, p = sd > 0 ? m : -w, q = sd > 0 ? w : m; c.T.add('log', s, (a + b) / 2, { hw: (b - a) / 2, v: c.r.i(0, 3) }); const n = Math.max(1, Math.round((q - p) / 3.4)); for (let i = 0; i < n; i++) c.T.add('wall', s, lerp(p, q, (i + .5) / n), { hw: (q - p) / n / 2, v: c.r.i(0, 3) }); arc(c, s - 3.6, (a + b) / 2, 7.6, 1.15, 5); return 9; };
  S.ramp = (c, under) => { const s = c.s + 3, w = c.hw(s), wide = c.r() < .5 || under === 'gap', x = wide ? 0 : c.r.r(-w + 1.8, w - 1.8), n = wide ? 3 : 1; for (let i = 0; i < n; i++) c.T.add('ramp', s, wide ? lerp(-w * .64, w * .64, i / 2) : x, { hw: wide ? w * .33 : 1.5 }); if (under === 'gap') c.T.add('gap', s + 5.2, 0, { hl: 2.4, hw: w + 3 }); else if (under) for (let i = 0; i < 3; i++) c.T.add(under, s + 5.5 + (i % 2), lerp(-w * .6, w * .6, i / 2) + c.r.r(-.3, .3), { v: c.r.i(0, 3) }); arc(c, s + 1.2, x, 11, 2.1, 6); if (c.r() < .5) c.T.add('big', s + 6.7, x + c.r.sign() * (wide ? 2 : 0), { y: 2.0 }); return 19; };
  S.gap = (c, n) => { n = n || 1; let s = c.s + 4; for (let i = 0; i < n; i++) { const w = c.hw(s); c.T.add('gap', s, 0, { hw: w + 3 }); arc(c, s - 3.7, c.r.r(-w * .6, w * .6), 7.6, 1.15, 5); s += 14; } return s - c.s - 14 + 6; };
  S.patch = (c, kind, n) => { n = n || 3; let s = c.s + 3, sd = c.r.sign(); for (let i = 0; i < n; i++) { const w = c.hw(s), K = TT.KINDS[kind]; c.T.add(kind, s, sd * c.r.r(.3, .55) * w, { v: c.r.i(0, 3), yaw: c.r.r(-.2, .2) }); line(c, s - 2, 3, -sd * w * .5, -sd * w * .55); sd = -sd; s += K.hl * 2 + 3.5; } return s - c.s; };
  S.mud = (c, n) => S.patch(c, 'mud', n); S.ice = (c, n) => S.patch(c, 'ice', n); S.water = (c, n) => S.patch(c, 'water', n);
  S.boost = (c, n) => { n = n || 1; let s = c.s + 2, x = c.r.r(-.6, .6) * c.hw(s); for (let i = 0; i < n; i++) { c.T.add('boost', s, x); line(c, s + 4, 3, x); s += 13; x = clamp(-x + c.r.r(-1, 1), -c.hw(s) + 1.4, c.hw(s) - 1.4); } return s - c.s - 1; };
  /* things that roll towards you, one lane each */
  S.rollers = (c, n) => { n = n || 3; const L = 26, s = c.s + L, w = c.hw(s) - 1.1; for (let i = 0; i < n; i++) c.T.add('roller', s, lerp(-w, w, n > 1 ? i / (n - 1) : .5), { mv: { k: 's', a: L, T: lerp(9.5, 7.6, c.d), ph: (i * .37 + c.r() * .15) % 1 }, v: c.r.i(0, 3) }); S.snacks({ T: c.T, r: c.r, s: c.s + 6, d: c.d, hw: c.hw, k: c.k }, 14, 'wave'); return L * 2; };
  /* things that roll across the road */
  S.crossers = (c, n) => { n = n || 3; let s = c.s + 5; for (let i = 0; i < n; i++) { const w = c.hw(s); c.T.add('roller', s, 0, { mv: { k: 'roll', a: c.r.sign() * (w + 3.2), T: lerp(4.4, 3.5, c.d), ph: c.r() }, sc: .85, v: c.r.i(0, 3) }); sn(c, s - 3, c.r.r(-w * .6, w * .6)); s += lerp(11, 9, c.d); } return s - c.s; };
  /* little families that walk over the road */
  S.walkers = (c, n) => { n = n || 4; let s = c.s + 4; const w = c.hw(s), T = lerp(9, 7, c.d); for (let i = 0; i < n; i++) c.T.add('walker', s + (i % 2) * .5, 0, { mv: { k: 'walk', a: w + .8, T, ph: i * .045 }, v: i ? 1 : 0, sc: i ? .62 : 1 }); line(c, s - 3, 3, c.r.r(-w * .5, w * .5)); return 10; };
  S.swings = (c, n) => { n = n || 2; let s = c.s + 5; for (let i = 0; i < n; i++) { const w = c.hw(s); c.T.add('swing', s, 0, { mv: { k: 'swing', a: 3.6, g: Math.min(1.15, Math.asin(Math.min(.95, (w - .5) / 3.6))), T: lerp(3.4, 2.7, c.d), ph: c.r() } }); sn(c, s, -w * .62); sn(c, s, w * .62); s += lerp(15, 13, c.d); } return s - c.s - 6; };
  /* the road is divided for a while: one side quick but tight, the other calm */
  S.split = c => { const s = c.s + 3, w = c.hw(s), sd = c.r.sign(), n = 7; for (let i = 0; i < n; i++) c.T.add('wall', s + i * 3.7, 0, { hw: .28, hl: 1.84, along: 1, v: 9 }); c.T.add('boost', s + 1, sd * w * .52, { hw: .95 }); c.T.add('rock', s + 11, sd * (w * .52 + .95), { v: c.r.i(0, 3) }); c.T.add('rock', s + 19, sd * (w * .52 - .9), { v: c.r.i(0, 3) }); c.T.add('big', s + 15, sd * w * .5); line(c, s, 11, -sd * w * .5); c.T.add('pot', s + 12.5, -sd * (w - .7), { v: c.r.i(0, 3) }); return n * 3.7 + 2; };
  /* trampolines side by side, a long wall behind them with one opening for those who missed */
  S.tramp = (c, n) => { const s = c.s + 3, w = c.hw(s), sd = c.r.sign(), op = 1.7; n = n || 2; for (let i = 0; i < n; i++) c.T.add('tramp', s, n > 1 ? lerp(-w + 1.5, w - 1.5, i / (n - 1)) : -sd * w * .3); const y = s + 5.2, a = -w - .3, b = w + .3, x = sd * (w - op); const put = (p, q) => { if (q - p < .7) return; const m = Math.max(1, Math.round((q - p) / 3.4)); for (let i = 0; i < m; i++) c.T.add('wall', y, p + (q - p) * (i + .5) / m, { hw: (q - p) / m / 2 - .02, v: c.r.i(0, 3) }); }; put(a, x - op); put(x + op, b); arc(c, s + .6, -sd * w * .3, 10.5, 2.0, 6); line(c, y - 2, 3, x, x, 2); return 15; };
  /* rings to jump through: over a ramp or a trampoline */
  S.hoops = (c, how) => { const s = c.s + 3, w = c.hw(s), x = c.r.r(-w + 1.8, w - 1.8); if (how === 'tramp') { c.T.add('tramp', s, x); c.T.add('hoop', s + 5.4, x, { y: 2.0 }); } else { c.T.add('ramp', s, x, { hw: 1.5 }); c.T.add('hoop', s + 6.4, x, { y: 1.75 }); } arc(c, s + 1.4, x, 10.5, 2.0, 5); c.T.add('rock', s + 5, x > 0 ? x - 2.6 : x + 2.6, { v: c.r.i(0, 3) }); return 16; };
  /* turnstiles: hop over the low arms or slip past at the edge */
  S.spinners = (c, n) => { n = n || 1; let s = c.s + 6, sd = c.r.sign(); for (let i = 0; i < n; i++) { const w = c.hw(s); c.T.add('spinner', s, n > 1 ? sd * w * .22 : 0, { mv: { k: 'spin', T: lerp(4.6, 3.2, c.d), ph: c.r(), dir: sd } }); arc(c, s - 3.8, sd * -w * .45, 7.6, 1.1, 5); sd = -sd; s += lerp(17, 15, c.d); } return s - c.s - 6; };
  /* a wall whose opening slides to and fro */
  S.doors = (c, n) => { n = n || 1; let s = c.s + 4; for (let i = 0; i < n; i++) { const w = c.hw(s), op = lerp(1.9, 1.55, c.d), a = w - op - .3, T = lerp(6.4, 4.8, c.d), ph = c.r(), L = w * 2; for (const sd of [-1, 1]) for (let q = 0; q < 2; q++) c.T.add('wall', s, sd * (op + L * .25 + q * L * .5), { hw: L * .25 - .02, v: c.r.i(0, 3), mv: { k: 'x', a, T, ph } }); sn(c, s - 5, 0); sn(c, s - 3, 0); s += lerp(19, 16, c.d); } return s - c.s - 7; };
  /* heavy things fall from above: the shadow shows where */
  S.drops = (c, len) => { len = len || 28; const w = c.hw(c.s) - 1; for (let q = 3; q < len; q += lerp(4.4, 3.2, c.d)) c.T.add('dropnut', c.s + q, c.r.r(-w, w), { mv: { k: 'drop', T: lerp(4.6, 3.6, c.d), ph: c.r() }, v: c.r.i(0, 3), yaw: c.r.r(-3, 3) }); S.snacks({ T: c.T, r: c.r, s: c.s + 3, d: c.d, hw: c.hw, k: c.k }, Math.round(len / 2.4), 'wave'); return len; };
  /* moving belts that carry you to the side, with something hard on the way */
  S.belts = (c, n) => { n = n || 2; let s = c.s + 3, sd = c.r.sign(); for (let i = 0; i < n; i++) { const w = c.hw(s); c.T.add('belt', s, 0, { hw: w, hl: 3.4, dir: sd }); c.T.add('rock', s + 5.6, sd * w * .62, { v: c.r.i(0, 3) }); line(c, s - 3, 5, -sd * w * .2, -sd * w * .3, 2); sd = -sd; s += 13; } return s - c.s - 3; };
  /* a big fan beside the road blows everybody to one side */
  S.fans = (c, n) => { n = n || 1; let s = c.s + 8, sd = c.r.sign(); for (let i = 0; i < n; i++) { const w = c.hw(s); c.T.add('wind', s, 0, { hw: w + 1.4, hl: 7.5, dir: sd }); c.T.add('pot', s - 3, sd * w * .7, { v: c.r.i(0, 3) }); c.T.add('block', s + 3.4, sd * (w - 1.1), { v: c.r.i(0, 3) }); line(c, s - 6, 6, -sd * w * .35, -sd * w * .5, 2.2); sd = -sd; s += 21; } return s - c.s - 12; };
  /* the cannon on one side of the road: a flight over everything that comes */
  S.cannon = c => { const s = c.s + 4, w = c.hw(s), sd = c.r.sign(), x = sd * (w - 1.5); c.T.add('cannon', s, x); line(c, s - 7, 4, x, x, 1.6); for (let i = 0; i < 7; i++) { const t = (i + 1) / 9; sn(c, s + t * 38, x * (1 - t * .5), 1.4 + 5.6 * 1.15 * t * (1 - t) * 2); } const put = q => { const e = { T: c.T, r: c.r, s: c.s + q, d: c.d, hw: c.hw, k: c.k }; return e; }; S.slalom(put(12), 2); return 44; };
  TT.SCENES = S;
  /* three golden paw coins on every track, for those who look around: over a ramp, beside the road, close to something hard */
  TT.pawCoins = (T, seed) => { const r = TT.rng(seed * 5 + 77), L = T.things, busy = (s, x, d) => L.some(t => Math.abs(t.s - s) < t.hl + d && Math.abs(t.x - x) < t.hw + .9 && t.kind !== 'snack'), hw = s => T.val(T.hw, s), ra = L.filter(t => t.kind === 'ramp' && t.s < T.len * .8 && !L.some(q => q.kind === 'hoop' && Math.abs(q.s - t.s) < 9)); let s = 0; const a = ra.length ? ra[Math.floor(r() * ra.length)] : null; if (a) L.push(0), L.pop(), T.add('pawcoin', a.s + 6.1, a.x, { y: 1.75, n: 0 }); else { s = T.len * .3; while (busy(s, 0, 3) && s < T.len * .5) s += 2; T.add('pawcoin', s, 0, { y: 1.05, n: 0 }); }
    s = T.len * r.r(.38, .62); const sd = r.sign(); for (let i = 0; i < 40 && busy(s, sd * (hw(s) + .35), 3); i++) s += 3; T.add('pawcoin', s, sd * (hw(s) + .30), { n: 1 }); const H = L.filter(t => (t.kind === 'rock' || t.kind === 'block') && t.s > T.len * .66 && t.s < T.len * .95 && Math.abs(t.x) + t.hw < hw(t.s) - .4); let q = null; for (let i = 0; i < 30 && !q && H.length; i++) { const t = H[Math.floor(r() * H.length)]; for (const e of [1, -1]) { const x = t.x + e * (t.hw + .95); if (!q && Math.abs(x) < hw(t.s) - .3 && !L.some(o => o !== t && o.kind !== 'snack' && Math.abs(o.s - t.s) < o.hl + 1.6 && Math.abs(o.x - x) < o.hw + .8)) q = [t.s, x]; } } if (!q) { s = T.len * .8; while (busy(s, 1.5, 3) && s < T.len * .93) s += 2; q = [s, 1.5]; } T.add('pawcoin', q[0], q[1], { n: 2 }); };
  /* def.plan is spread over the whole length; the space between scenes grows or shrinks to fit */
  TT.buildTrack = function (def, o) {
    const flip = o && o.mirror, T = new TT.Track(flip ? Object.assign({}, def, { path: def.path.map(p => [p[0], -(p[1] || 0), p[2], p[3]]) }) : def), d = def.d === undefined ? .4 : def.d, run = gap => { T.things.length = 0; T.nid = 0; const r = TT.rng(def.seed || 1), c = { T, r, d, s: 26, k: 0, hw: s => T.val(T.hw, s) }; for (const p of def.plan) { c.k = r.r(0, 6); c.s += S[p[0]](c, ...p.slice(1)) + gap; } return c.s - gap; };
    let lo = 0, hi = 60, g = 10; const end = T.len - 14; for (let i = 0; i < 14; i++) { g = (lo + hi) / 2; if (run(g) > end) hi = g; else lo = g; } T.gap = lo; T.fill = run(lo); for (const x of def.extra || []) T.add(...x); T.things = T.things.filter(t => t.s < T.len - 4); if (!o || o.coins !== false) TT.pawCoins(T, def.seed || 1); if (flip) { T.flip = 1; for (const t of T.things) { t.x = -t.x; t.yaw = -t.yaw; if (t.dir) t.dir = -t.dir; if (t.mv && (t.mv.k === 'x' || t.mv.k === 'walk' || t.mv.k === 'roll')) t.mv.a = -t.mv.a; if (t.mv && t.mv.k === 'spin') t.mv.dir = -(t.mv.dir || 1); } } return T.done();
  };
  /* a road without end: one scene after another, harder and harder. Used by the endless run: call grow(s) as the runner gets on */
  TT.endlessPlan = function (seed) { const r = TT.rng(seed), easy = ['snacks', 'gate', 'slalom', 'field', 'log', 'boost', 'mud', 'walkers'], more = ['ramp', 'rollers', 'crossers', 'swings', 'half', 'gap', 'split', 'ice', 'water'], late = ['tramp', 'hoops', 'spinners', 'doors', 'drops', 'belts', 'fans', 'cannon']; let k = 0, last = ''; return () => { k++; let n; do n = r.pick(k < 6 ? easy : k < 11 ? easy.concat(more, more) : easy.concat(more, late, late)); while (n === last); last = n; const a = { snacks: [8, r.pick(['wave', 'line', 'pair'])], gate: [k < 12 ? 1 : 2], slalom: [3 + Math.min(4, k / 10 | 0)], field: [26 + Math.min(30, k)], log: [1 + (k > 14 ? r.i(0, 2) : 0)], walkers: [4], ramp: [r.pick([undefined, 'mud', 'gap'])], rollers: [3], crossers: [2 + (k > 20 ? 1 : 0)], swings: [2], hoops: [r.pick(['ramp', 'tramp'])], spinners: [k > 24 ? 2 : 1], doors: [k > 24 ? 2 : 1], drops: [24], belts: [2], fans: [1] }[n] || []; if (k % 7 === 5) return ['big']; return [n, ...a]; }; };
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/20-race.js ==== */
/* The race itself: running, turning, jumping, falling over, snacks, items, bumping, places. No drawing here.
   step(dt) moves everything on; what happened is left in race.ev for the pictures and the sound. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max;
  /* the runners. st: small differences (1 = usual). perk = what each one is good at */
  TT.ANIMALS = {
    pig: { zh: '小猪', en: 'Piglet', nzh: '松露', nen: 'Truffle', perk: 'mud', skill: 'wallow', st: { spd: .995, acc: .95, turn: .95, wt: 1.45, dash: 1 } },
    shiba: { zh: '柴犬', en: 'Shiba', nzh: '栗子', nen: 'Chestnut', perk: 'dash', skill: 'gale', st: { spd: 1, acc: 1, turn: 1, wt: 1, dash: 1.28 } },
    corgi: { zh: '柯基', en: 'Corgi', nzh: '吐司', nen: 'Toast', perk: 'start', skill: 'lane', st: { spd: .995, acc: 1.35, turn: 1, wt: 1.1, dash: 1 } },
    cat: { zh: '小猫', en: 'Kitten', nzh: '橘子酱', nen: 'Marmalade', perk: 'feet', skill: 'lives', st: { spd: .995, acc: 1.05, turn: 1.1, wt: .8, dash: 1 } },
    bunny: { zh: '兔子', en: 'Bunny', nzh: '棉花糖', nen: 'Marshmallow', perk: 'jump', skill: 'moon', st: { spd: 1.005, acc: 1.1, turn: 1.08, wt: .7, dash: 1 } },
    lamb: { zh: '小羊', en: 'Lamb', nzh: '云朵', nen: 'Cloud', perk: 'wool', skill: 'fleece', st: { spd: .99, acc: 1, turn: 1, wt: .95, dash: 1 } },
    capybara: { zh: '水豚', en: 'Capybara', nzh: '阿汤', nen: 'Mellow', perk: 'calm', skill: 'steam', st: { spd: .995, acc: .92, turn: .94, wt: 1.5, dash: 1 } },
    redpanda: { zh: '小熊猫', en: 'Red panda', nzh: '枫糖', nen: 'Maple', perk: 'snack', skill: 'boo', st: { spd: 1, acc: 1, turn: 1.03, wt: .85, dash: 1 } },
    fox: { zh: '小狐狸', en: 'Fox cub', nzh: '橙子', nen: 'Clementine', perk: 'luck', skill: 'steal', st: { spd: 1.005, acc: 1.05, turn: 1.05, wt: .8, dash: 1 } },
    duckling: { zh: '小鸭子', en: 'Duckling', nzh: '蛋黄', nen: 'Yolk', perk: 'float', skill: 'glide', st: { spd: .985, acc: 1.2, turn: 1.1, wt: .55, dash: 1.05 } },
    hedgehog: { zh: '刺猬', en: 'Hedgehog', nzh: '毛栗', nen: 'Bramble', perk: 'spike', skill: 'spikes', st: { spd: .985, acc: 1.1, turn: 1.05, wt: 1.15, dash: 1.05 } },
    panda: { zh: '熊猫', en: 'Panda cub', nzh: '汤圆', nen: 'Dumpling', perk: 'tough', skill: 'rollup', st: { spd: .995, acc: .92, turn: .95, wt: 1.6, dash: 1 } },
    otter: { zh: '水獭', en: 'Otter', nzh: '海带', nen: 'Kelp', perk: 'swim', skill: 'surf', st: { spd: 1, acc: 1.05, turn: 1.08, wt: .9, dash: 1 } },
    penguin: { zh: '小企鹅', en: 'Penguin chick', nzh: '雪糕', nen: 'Sundae', perk: 'skate', skill: 'icepath', st: { spd: .99, acc: .98, turn: 1, wt: 1.1, dash: 1.1 } },
    deer: { zh: '小鹿', en: 'Fawn', nzh: '肉桂', nen: 'Cinnamon', perk: 'air', skill: 'leaps', st: { spd: 1.01, acc: 1, turn: 1.02, wt: .8, dash: 1 } },
    croc: { zh: '小鳄鱼', en: 'Baby croc', nzh: '豆豆', nen: 'Snappy', perk: 'tail', skill: 'chomp', st: { spd: 1.01, acc: .99, turn: .95, wt: 1.35, dash: 1.03 } },
    tiger: { zh: '小老虎', en: 'Tiger cub', nzh: '年糕', nen: 'Mochi', perk: 'draft', skill: 'roar', st: { spd: 1.005, acc: .97, turn: .98, wt: 1.4, dash: 1.05 } },
  };
  TT.ITEMS = ['chili', 'bubble', 'mudball', 'soap', 'pumpkin', 'grow', 'nap', 'chicks', 'spring', 'ghost', 'lasso', 'hat', 'bees', 'drum', 'milk', 'honey', 'magnet', 'rocket', 'mirror', 'fake', 'cloud', 'blocks', 'peas', 'frisbee'];
  /* chance of each item by place: first, middle, last */
  const LUCK = { chili: [0, 2, 4], bubble: [4, 2, 0], mudball: [1, 4, 2], soap: [5, 2, 0], pumpkin: [0, 3, 2], grow: [0, 1, 4], nap: [0, .5, 2.5], chicks: [4, 2, 1],
    spring: [1, 3, 2], ghost: [2, 2, 2], lasso: [0, 3, 2.5], hat: [0, 1.2, 2.5], bees: [0, 1.6, 2.2], drum: [3.5, 3, 1], milk: [2, 3, 2.5], honey: [4, 2, 0],
    magnet: [3.5, 3, 1.5], rocket: [0, .3, 3], mirror: [3.5, 1.6, .4], fake: [3.5, 2, 0], cloud: [.6, 1.6, 2], blocks: [3.5, 2, 0], peas: [.5, 3, 2.5], frisbee: [1.5, 3, 2] };
  /* items that need somebody in front, and items that need somebody at all */
  const FRONT = { nap: 1, lasso: 1, hat: 1, bees: 1, rocket: 1, peas: 1 }, OTHERS = { nap: 1, mudball: 1, soap: 1, lasso: 1, hat: 1, bees: 1, honey: 1, mirror: 1, fake: 1, cloud: 1, blocks: 1 };
  /* how fast the whole race is, and what goes with it: opponents are chosen apart from that */
  TT.SPEEDS = [.86, 1, 1.16, 1.32];
  const C = TT.RULES = { V: 12.7, ACC: 9, G: 22, JUMP: 6.95, TH: .56, DASH: 1.42, DASHT: 1.45, RL: .46, RW: .30, SEG: 3, EDGE: 1.25 };
  /* how long things stay away once they are taken or broken */
  const BACK = { snack: 9, big: 14, box: 3.5, knock: 11, shoo: 5, burst: 10, smash: 9 };
  class Runner {
    constructor(o) { Object.assign(this, { id: 0, kind: 'shiba', coat: 'a', name: '', bot: null, s: 0, x: 0, y: 0, v: 0, vx: 0, vy: 0, th: 0, st: 0, energy: .6, item: null, itemN: 0, spinT: 0, air: 0, tum: 0, tumD: 1, safe: 0, slow: 0, boost: 0, boostK: 1, dashT: 0, pad: 0, sleep: 0, big: 0, chicks: 0, shield: 0, spin: 0, trick: 0, flat: 0, mudT: 0, leap: 0, veil: 0, pull: 0, pullTo: -1, tug: 0, bees: 0, sticky: 0, drum: 0, sk: 0, skD: 1, pow: .35, warm: 0, magnet: 0, rocket: 0, mirror: 0, wet: 0, peas: 0, hold: 0, out: 0, paws: 0, stain: 0, wool: 1, slip: 0, slipT: 0, finish: 0, place: 1, snacks: 0, hits: 0, near: 0, tricks: 0, splash: 0, inp: { steer: 0, jump: 0, dash: 0, item: 0, skill: 0 }, on: 'road', top: 0, combo: 0, comboT: 0, off: 0, wake: 0, lastSt: 0, surfY: 0 }, o); this.A = TT.ANIMALS[this.kind]; this.S = this.A.st; this.P = this.A.perk; this.K = this.A.skill; this.ps = this.s; this.px = this.x; this.py = this.y; }
  }
  TT.Runner = Runner;
  class Race {
    /* o: { track, runners: [{kind, coat, name, bot?}], seed, items (true), level 0..2, mode: 'race'|'time'|'endless' } */
    constructor(o) {
      this.T = o.track; this.r = TT.rng((o.seed || 1) * 7 + 3); this.t = -(o.lead === undefined ? 3.4 : o.lead); this.ev = []; this.items = o.items !== false; this.level = o.level === undefined ? 1 : o.level; this.mode = o.mode || 'race'; this.shots = []; this.sid = 0; this.done = 0; this.gone = new Map(); this.tick = 0; this.warp = 1; const sw = this.sw = Object.assign({}, o.sw); this.rule = o.rule || ''; this.speed = o.speed === undefined ? 1 : o.speed; this.pace = TT.SPEEDS[this.speed] || 1; if (sw.plain) this.items = false; this.skills = o.skills !== false && !sw.plain && this.mode !== 'time'; this.g = sw.moon ? .56 : 1; this.auth = true; this.outs = 0; this.nextOut = 16 / this.pace; this.crown = this.rule === 'crown' ? { s: 46, x: 0, by: -1, t: 0 } : null; this.boss = this.rule === 'chase' ? { s: -36, x: 0, v: 0, n: 0 } : null; for (const q of this.T.things) { q.hit = -1; q.hitT = 0; q.vd = undefined; }
      const n = o.runners.length, w = this.T.val(this.T.hw, 0) - .8; this.R = o.runners.map((q, i) => { const row = Math.floor(i / 3), col = i % 3, k = new Runner(Object.assign({ id: i, s: -1.2 - row * 1.9 - col * .35, x: n === 1 ? 0 : lerp(-w * .62, w * .62, col / 2) + (row % 2 ? .7 : -.35) }, q)); k.ps = k.s; k.px = k.x; return k; }); this.order = this.R.slice(); this.places(); this.paceInit(o);
    }
    e(t, r, o) { this.ev.push(Object.assign({ t, r: r ? r.id : -1 }, o || {})); }
    /* a thing that has been taken or smashed: hidden until it comes back */
    take(o, secs) { this.gone.set(o.id, this.t + (secs || 1e9)); }
    isGone(o) { const g = this.gone.get(o.id); if (g === undefined) return false; if (this.t > g) { this.gone.delete(o.id); return false; } return true; }
    places() { const sc = this.rule === 'snack' ? r => r.snacks : this.rule === 'crown' ? r => Math.round(r.hold * 10) : null; this.order.sort(sc ? (a, b) => sc(b) - sc(a) || (a.finish || 1e6) - (b.finish || 1e6) || b.s - a.s : (a, b) => a.out || b.out ? (a.out && b.out ? b.out - a.out : a.out ? 1 : -1) : a.finish && b.finish ? a.finish - b.finish : a.finish ? -1 : b.finish ? 1 : b.s - a.s); this.order.forEach((r, i) => { if (!r.finish || sc) r.place = i + 1; }); }
    /* the skill fills up by running, and quicker by eating, near misses and tricks */
    charge(r, k) { if (!this.skills || r.sk > 0) return; const was = r.pow; r.pow = min(1, r.pow + k * (this.sw.power ? 3.2 : 1)); if (was < 1 && r.pow === 1) this.e('charged', r); }
    gain(r, k) { r.energy = min(C.SEG, r.energy + k * (r.P === 'snack' ? 1.12 : 1)); }
    /* knocked over by something. Returns false when protected */
    knock(r, how, o) {
      if (r.safe > 0 || r.veil > 0 || r.finish || r.rocket > 0) return false; if (r.big > 0 && how !== 'splash') return false; const src = o || {}, sk = r.sk > 0 ? r.K : '';
      if (sk === 'fleece' || sk === 'spikes' || sk === 'rollup') { this.e('safe', r); return false; } if (sk === 'lives') { r.safe = .7; r.boost = max(r.boost, 1.1); r.boostK = max(r.boostK, 1.36); this.e('catland', r); return false; } if (r.mirror > 0 && src.by >= 0) { this.reflect(r, src.by); return false; }
      if (r.shield > 0) { r.shield = 0; r.safe = .8; this.e('pop', r); return false; } if (r.P === 'wool' && r.wool >= 1 && how !== 'splash') { r.wool = 0; r.safe = .8; r.v *= .8; this.e('wool', r); return false; }
      r.hits++; r.combo = 0; r.dashT = 0; r.boost = 0; r.trick = 0; r.stain = r.stain || 0; const k = r.P === 'feet' ? .5 : r.P === 'tough' ? .72 : r.P === 'start' ? .85 : 1;
      this.shift(r, how === 'spin' ? -1 : -2); r.dr = 0; if (how === 'spin') { r.spin = r.spinD = .85 * k; r.safe = r.spin + .9; r.v *= .62; } else { r.tum = r.tumD = .85 * k; r.safe = r.tum + 1.25; r.v *= r.P === 'tough' ? .62 : .30; if (!r.air) { r.vy = 3.6; r.air = 1; r.y += .02; } r.vx = src.vx !== undefined ? src.vx : -r.vx * .4; }
      this.e('hit', r, { how, kind: src.kind, s: r.s, x: r.x }); return true;
    }
    jump(r) { if (r.air || r.tum > 0 || r.spin > 0 || r.splash > 0 || r.sleep > .3 || r.sticky > .5) return false; r.vy = C.JUMP * (this.sw.moon ? .84 : 1) * (r.P === 'jump' ? 1.13 : 1) * (r.big > 0 ? .92 : 1); r.air = 1; r.trick = 0; r.ramp = 0; this.e('jump', r); return true; }
    dash(r) { if (r.energy < 1 || r.tum > 0 || r.splash > 0 || r.spin > 0 || r.dashT > .25 || this.t < 0 || r.finish) return false; r.energy -= 1; r.dashT = C.DASHT * r.S.dash; r.dashD = r.dashT; r.sleep = r.slow = r.tug = r.sticky = 0; if (r.bees > 0) { r.bees = 0; this.e('beesoff', r); } r.safe = max(r.safe, .15); this.e('dash', r); return true; }
    /* the item to hand out, by place */
    draw(r) { const n = this.R.length, q = n > 1 ? min(1, (r.place - 1) / (n - 1) + (r.P === 'luck' ? .3 : 0)) : .5; let sum = 0; const w = TT.ITEMS.map(k => { const L = LUCK[k], a = q < .5 ? lerp(L[0], L[1], q * 2) : lerp(L[1], L[2], q * 2 - 1), z = (r.place === 1 && FRONT[k]) || (n === 1 && OTHERS[k]) || (k === 'nap' && this.napT > this.t) || (k === 'bees' && this.shots.some(s => s.k === k)) ? 0 : a; sum += z; return z; }); let p = this.r() * sum; for (let i = 0; i < w.length; i++) { p -= w[i]; if (p < 0) return TT.ITEMS[i]; } return 'bubble'; }
    /* numbers for thrown things. With friends every phone counts its own, so that all phones mean the same thing */
    nid(r) { return r.g === undefined ? this.sid++ : r.g * 1000 + (r.un = (r.un || 0) + 1); }
    /* the next runner in front of r who is no more than d away */
    ahead(r, d) { let tg = null; for (const q of this.R) if (q !== r && !q.finish && !(q.splash > 0) && q.s > r.s + .5 && q.s < r.s + d && (!tg || q.s < tg.s)) tg = q; return tg; }
    /* the bubble takes what was meant for q, the ghost cloth lets it pass through. Only for one's own runners */
    guard(q, by, rope) { if (q.finish || q.rocket > 0 || (q.sk > 0 && (q.K === 'fleece' || q.K === 'spikes' || q.K === 'rollup'))) { this.e('safe', q); return true; } if (rope && q.P === 'spike') { this.e('pricked', q); return true; } if (q.mirror > 0 && by >= 0) { this.reflect(q, by); return true; } if (q.shield > 0) { q.shield = 0; this.e('pop', q); return true; } return q.veil > 0 || q.safe > 1; }
    use(r) {
      const k = r.item; if (!k || r.spinT > 0 || r.tum > 0 || r.splash > 0 || r.finish || this.t < 0) return false; r.item = null; const o = { k, s: r.s, x: r.x, v: r.v, id: this.nid(r), to: -1 };
      if (k === 'mudball') { let tg = null; for (const q of this.R) if (q !== r && !q.finish && q.s > r.s + .5 && q.s < r.s + 42 && (!tg || q.s < tg.s)) tg = q; if (tg) o.to = tg.id; }
      else if (k === 'lasso') { const tg = this.ahead(r, 40); if (tg) o.to = tg.id; }
      else if (k === 'hat') { const tg = this.ahead(r, 45); if (tg) { o.to = tg.id; o.ts = tg.s; o.tx = tg.x; o.tv = tg.v; o.ok = tg.shield > 0 || tg.mirror > 0 || tg.P === 'spike' || tg.sk > 0 || tg.rocket > 0 ? 0 : 1; } }
      else if (k === 'bees') { let tg = null; for (const q of this.R) if (q !== r && !q.finish && (!tg || q.s > tg.s)) tg = q; if (tg) o.to = tg.id; } else this.aim(r, o); this.e('use', r, o); this.fire(r, o); return true;
    }
    /* what an item does. Also for runners who are played on another phone: late = seconds since it was used there. Everybody decides only about their own runners */
    fire(r, o, late) {
      const k = o.k, l = late || 0, S = q => this.shots.push(Object.assign({ id: o.id, k, x: o.x, y: 0, by: r.id, t: l }, q));
      if (k === 'chili') { r.boost = 2.7; r.boostK = 1.5; r.hot = 2.7; r.sleep = r.slow = 0; }
      else if (k === 'bubble') r.shield = 12;
      else if (k === 'grow') { r.big = 5.5; r.sleep = r.slow = 0; }
      else if (k === 'chicks') r.chicks = 7;
      else if (k === 'soap') S({ s: o.s - 1.3, life: 22 - l });
      else if (k === 'pumpkin') { const v = max(o.v, 11) + 11; S({ s: o.s + 1 + v * l, v, life: 3.4 - l, n: 0 }); }
      else if (k === 'mudball') { const v = max(o.v, 11) + 15; S({ s: o.s + .8 + v * l, y: .8, v, to: o.to, life: 2.6 - l }); }
      else if (k === 'spring') { r.leap = 2.6 - l; if (!r.pup) { r.vy = 11.6; r.air = 1; r.y += .02; r.ramp = 1; r.trick = 0; r.sleep = r.slow = r.sticky = r.mudT = 0; r.boost = max(r.boost, 2); r.boostK = max(r.boostK, 1.22); } }
      else if (k === 'ghost') { r.veil = 4.5 - l; if (!r.pup) { r.sleep = r.slow = r.sticky = r.tug = r.mudT = r.bees = 0; r.boost = max(r.boost, 4.5); r.boostK = 1.12; } }
      else if (k === 'milk') { if (!r.pup) { r.energy = min(C.SEG, r.energy + 2); r.boost = max(r.boost, .7); r.boostK = max(r.boostK, 1.2); r.sleep = r.slow = 0; } }
      else if (k === 'drum') { r.drum = 1.75 - l; r.beat = 0; }
      else if (k === 'honey') S({ s: o.s - 2.4, life: 16 - l });
      else if (k === 'lasso') { const q = this.R[o.to]; if (!q) { if (!r.pup) { r.boost = 1.2; r.boostK = 1.3; } } else { r.pull = 2.2 - l; r.pullTo = q.id; if (!q.pup && !this.guard(q, r.id, 1)) { q.tug = 1.3; q.combo = 0; this.e('caught', q, { by: r.id }); } } }
      else if (k === 'hat') { const q = this.R[o.to]; if (!q) { if (!r.pup) { r.boost = 1.2; r.boostK = 1.3; } } else if (!o.ok) { if (!q.pup) this.guard(q, r.id, 1); } else { this.move(r, o.ts, o.tx, o.tv, l, o.s); this.move(q, o.s, o.x, o.v, l, o.ts); if (!q.pup) { q.combo = 0; this.e('swapped', q, { by: r.id }); } } }
      else if (k === 'bees') { if (o.to >= 0) { const v = max(o.v, 11) + 13; S({ s: o.s + .5 + v * l, y: 1.5, v, to: o.to, life: 14 - l }); } }
      else if (k === 'nap') { this.napT = this.t + 14; for (const q of this.R) if (q !== r && !q.pup && !q.finish && q.place < r.place) { if (q.shield > 0) { q.shield = 0; this.e('pop', q); } else if (q.P !== 'calm' && !(q.dashT > 0) && !(q.big > 0) && !(q.hot > 0)) { q.sleep = 2.6; q.wake = 0; this.e('nap', q, { by: r.id }); } } }
      else this.fire2(r, o, l);
    }
    /* puts a runner somewhere else at once (the swapping hat). was = where it stood: news from its own phone that is still about the old place is passed over */
    move(r, s, x, v, late, was) { for (const o of this.T.near(s)) if (o.kind === 'gap' && abs(s - o.s) < o.hl + .5) s = o.s + o.hl + .7; const hw = this.T.val(this.T.hw, s); r.s = r.ps = s + (r.pup ? 0 : v * late); r.x = r.px = clamp(x, -hw + .3, hw - .3); r.safe = max(r.safe, 1); r.pull = r.tug = r.sticky = 0; if (!r.pup) r.v = max(r.v, min(v, 14)); else { r.jumpAt = { t: this.t - late, was, s, v }; r.net = { t: this.t - late, s, x, y: r.y, sd: v, xd: 0, vy: r.vy, st: 0, air: r.air, ramp: r.ramp }; } }
    /* one beat of the big drum. Obstacles and thrown things are cleared by whoever has the drum; everybody else is pushed on the own phone */
    boom(r, o, far) {
      for (const q of this.R) if (q !== r && !q.pup && !q.finish && !(q.splash > 0) && abs(q.s - o.s) < 8.5 && !(q.big > 0) && !this.guard(q, r.id)) { const sd = Math.sign(q.x - o.x || (q.id % 2 ? 1 : -1)); q.vx = sd * 7.5; q.slow = max(q.slow, .55); q.v *= .84; q.combo = 0; this.e('shoved', q, { by: r.id }); }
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
      if (t0 < 0) { for (const n of [3, 2, 1]) if (t0 < -n && t >= -n) this.e('count', null, { n }); if (t >= 0) this.e('go'); this.grid(dt); if (t < 0) return; }
      for (const r of this.R) if (r.bot && r.bot.think && !r.pup) r.bot.think(this, r, dt);
      this.fly(dt); this.rules(dt); for (const r of this.R) if (r.pup) TT.follow(this, r, dt); else this.run(r, dt); this.bumps(dt); this.places(); this.paceStep(dt);
      const fin = []; if (this.mode !== 'endless') for (const r of this.R) if (!r.finish && !r.pup && r.s >= T.len) { const over = (r.s - T.len) / max(1, r.s - r.ps); r.finish = t - dt * over; this.done++; fin.push(r); }
      if (fin.length) { fin.sort((a, b) => a.finish - b.finish); for (const r of fin) { const all = this.R.filter(q => q.finish && !q.out); if (this.rule === 'snack') { r.snacks += [8, 5, 3][all.length - fin.length] || 0; this.places(); } else if (this.rule !== 'crown') r.place = 1 + all.filter(q => q !== r && (q.finish < r.finish || (q.finish === r.finish && q.id < r.id))).length; this.e('finish', r, { place: r.place, time: r.finish }); } }
    }
    /* waiting on the grid: a tap just as "go" comes gives a flying start, one much too early costs a moment */
    grid(dt) { const t = this.t; for (const r of this.R) { if (r.pup) continue; if (r.bot && r.bot.start === undefined) { const q = this.r(); r.bot.start = q < [.15, .4, .75, .88, .95][this.level] ? 1 : 0; } if (r.inp.jump) { r.inp.jump = 0; if (!r.tap) { r.tap = t; if (t < -.62) this.e('early', r); else this.e('ready', r); } } if (t >= 0) { const good = r.bot ? r.bot.start : r.tap !== undefined && r.tap >= -.45; if (r.tap !== undefined && r.tap < -.62) { r.slow = .7; } else if (good) { r.boost = .95; r.boostK = 1.34; r.v = 6; r.star = 1; this.e('start', r, { good: 1 }); } if (r.P === 'start') r.v += 3; } } }
    run(r, dt) {
      const T = this.T, t = this.t, I = r.inp, F = this._F || (this._F = {}); T.frame(r.s, F); const kap = F.kap, hw = F.hw;
      for (const k of ['safe', 'slow', 'boost', 'pad', 'sleep', 'big', 'chicks', 'shield', 'spin', 'flat', 'mudT', 'hot', 'comboT', 'leap', 'veil', 'pull', 'tug', 'bees', 'sticky', 'drum', 'sk', 'warm', 'magnet', 'rocket', 'mirror', 'wet']) if (r[k] > 0) r[k] = max(0, r[k] - dt); if (r.tum > 0) { r.tum = max(0, r.tum - dt); if (r.tum === 0) this.e('up', r); } if (r.dashT > 0) { r.dashT = max(0, r.dashT - dt); } if (r.wool < 1) { r.wool = min(1, r.wool + dt / 16); if (r.wool === 1) this.e('grown', r); } if (r.comboT === 0 && r.combo) r.combo = 0; r.stain = max(0, (r.stain || 0) - dt * .10);
      if (r.spinT > 0) { r.spinT = max(0, r.spinT - dt); if (r.spinT === 0) { r.item = this.draw(r); r.itemAt = t; this.e('item', r, { k: r.item }); } }
      if (r.splash > 0) { r.splash = max(0, r.splash - dt); if (r.splash === 0) { r.s = r.back; r.y = 1.6; r.air = 1; r.vy = 0; r.v = 7; r.vx = 0; r.x = clamp(r.x, -hw + 1, hw - 1); r.safe = 2; this.e('back', r); } else { r.v = 0; r.vx = 0; return; } }
      if (I.jump) { I.jump = 0; if (r.air && r.sk > 0 && r.K === 'leaps' && !(r.lj > t - .26)) this.hop(r); else if (r.air) { if (r.ramp && !r.trick && r.vy > -4.5) { r.trick = 1; r.trT = 0; this.e('trick', r); } } else this.jump(r); } if (I.dash) { I.dash = 0; this.dash(r); } if (I.item) { I.item = 0; this.use(r); } if (I.skill) { I.skill = 0; this.skill(r); } this.tickSkill(r, dt, hw); if (r.trick) r.trT += dt;
      /* the drum beats three times, the rope pulls until it has caught up */
      if (r.beat !== undefined && r.beat < 3 && (r.drum > 0 || r.beat) && r.drum <= 1.7 - r.beat * .75) { r.beat++; const o = { s: r.s, x: r.x, n: r.beat }; this.e('boom', r, o); this.boom(r, o); }
      if (r.pull > 0) { const q = this.R[r.pullTo], d = q ? q.s - r.s : 0; if (!q || q.finish || d < 1.4 || d > 60 || r.tum > 0) { r.pull = 0; if (q && r.tum <= 0) { r.boost = max(r.boost, .8); r.boostK = 1.32; } } }
      /* steering */
      let st = clamp(I.steer, -1, 1); if (r.tum > 0 || r.spin > 0) st = 0; if (r.sleep > 0) { if (abs(st) > .45 && Math.sign(st) !== r.wake) { if (r.wake) r.sleep = max(0, r.sleep - .34); r.wake = Math.sign(st); } st *= .45; } if (r.bees > 0) st = clamp(st * .85 + sin(t * 8.5 + r.id) * .30, -1, 1); if (r.rocket > 0) st = clamp(st * .6 - r.x * .10, -1, 1); if (r.finish) st = r.out ? 1 : clamp(-r.x * .4, -.5, .5);
      const calm = r.P === 'calm', skate = calm || r.P === 'skate', onIce = (r.on === 'ice' || (this.sw.slick && r.on === 'road')) && !r.air && !skate, grip = r.air ? 3.2 : r.tum > 0 ? 2.2 : onIce ? r.on === 'ice' ? 1.5 : 2.6 : r.wet > 0 ? 2.4 : 8.5; r.st = damp(r.st, st, 14, dt);
      const vmax = C.V * r.S.spd, tx = sin(C.TH * st) * max(r.v, 5) * 1.0 * r.S.turn * (r.big > 0 ? .85 : 1) * (r.sk > 0 && r.K === 'rollup' ? .8 : 1); r.vx = damp(r.vx, tx, grip, dt); const drift = r.air ? 0 : -kap * r.v * r.v * .30 * (onIce ? 1.7 : 1); r.th = damp(r.th, clamp(Math.atan2(r.vx, max(r.v, 4)), -.7, .7), 12, dt);
      /* what is under the feet */
      let surf = 1; const was = r.on; r.on = 'road'; if (abs(r.x) > hw - .15) { r.on = 'edge'; surf = .76; }
      /* speed */
      let k = 1; if (r.boost > 0) k = max(k, r.boostK); else r.boostK = 1; if (r.pull > 0) k = max(k, 1.62); if (r.pad > 0) k = max(k, 1.36); if (r.dashT > 0) k = max(k, C.DASH); if (r.rocket > 0) k = max(k, 1.8); if (r.slip > 0) k += (r.P === 'draft' ? .13 : .07) * r.slip; if (r.warm > 0) k *= .82; if (r.wet > 0) k *= .93; if (this.crown && this.crown.by === r.id) k *= .92; if (r.big > 0) k = max(k, 1.10); if (r.sleep > 0) k *= .42; if (r.slow > 0) k *= .56; if (r.mudT > 0) k *= .64; if (r.tug > 0) k *= .66; if (r.sticky > 0) k *= .56; if (r.bees > 0) k *= .80; if (r.flat > 0) k *= .5; if (r.tum > 0) k = .16; if (r.spin > 0) k = .45; if (r.bot) k *= r.bot.pace || 1; else if (this.aid) k *= this.aid;
      let tv = vmax * k * this.paceRun(r, F, dt, st) * (this.warp || 1) * this.pace; if (r.finish) { const past = r.s - T.len; tv = past < 6 ? 11 : max(0, 11 * (1 - (past - 6) / (12 + (r.place - 1) * 2.4))); if (tv < .6 || r.out) tv = 0; }
      if (!r.air) { this.ground(r, F, dt); if (r.on === 'mud') surf = r.P === 'mud' ? 1.22 : calm ? .85 : .60; else if (r.on === 'water') surf = r.P === 'swim' ? 1.22 : r.sk > 0 && r.K === 'surf' ? 1.2 : calm ? 1.08 : .74; else if (r.on === 'ice' && (r.P === 'skate' || (r.sk > 0 && r.K === 'surf'))) surf = 1.18; else if (r.on === 'edge') surf = r.dashT > 0 || r.big > 0 ? .95 : .76; else surf = 1; if ((r.dashT > 0 || r.hot > 0) && surf < 1) surf = lerp(surf, 1, .7); }
      tv *= surf; const up = C.ACC * r.S.acc * this.pace * (r.dashT > 0 || r.boost > 0 || r.pad > 0 || r.pull > 0 ? 2.4 : r.v < 6 ? 1.35 : .8); if (r.v < tv) r.v = min(tv, r.v + up * dt); else r.v = r.tum > 0 ? damp(r.v, tv, 5, dt) : max(tv, r.v - (r.finish ? 9 : 7.5) * dt); r.top = max(r.top, r.v);
      /* move */
      const f = clamp(1 / (1 - kap * clamp(r.x, -hw, hw)), .8, 1.25); r.s += r.v * f * dt; r.x += (r.vx + drift) * dt; const lim = hw + C.EDGE - .35; if (abs(r.x) > lim) { r.x = clamp(r.x, -lim, lim); if (abs(r.vx) > 3.4 && !(r.edT > t)) { r.edT = t + .5; this.e('edge', r, { p: abs(r.vx) }); } r.vx = -Math.sign(r.x) * 1.2; }
      const fly = r.rocket > 0 ? 1.7 : r.sk > 0 && r.K === 'glide' ? 1.42 : 0; if (fly && r.tum <= 0 && !r.finish) { r.air = 1; r.y = damp(r.y, fly + sin(t * 5 + r.id) * .10, 4.5, dt); r.vy = 0; r.ramp = 1; r.trick = 0; } else if (r.air) { r.vy -= C.G * this.g * (r.P === 'float' ? .84 : 1) * (r.vy < 0 && r.ramp ? .82 : 1) * (r.leap > 0 ? .62 : 1) * dt; r.y += r.vy * dt; if (r.y <= 0 && r.vy < 0) this.land(r); } else r.y = max(0, r.y);
      this.things(r, F, dt); this.follow(r, dt); if (!r.finish && !r.air && r.tum <= 0) this.gain(r, dt * .012); r.hw = hw;
      if (r.chicks > 0) for (const o of T.near(r.s + 1)) if ((o.kind === 'snack' || o.kind === 'big') && !this.isGone(o) && abs(o.s - r.s - .6) < 1.7 && abs(o.x - r.x) < 3.6) this.pick(r, o);
    }
    land(r) { const v = -r.vy; if (r.leap > 0) { r.leap = 0; r.safe = max(r.safe, .45); } r.y = 0; r.vy = 0; r.air = 0; if (r.trick && r.tum <= 0) { if (r.trT > .34) { r.boost = max(r.boost, r.P === 'air' ? 1.4 : .85); r.boostK = 1.36; r.tricks++; this.push(r, .2); this.gain(r, .3); this.charge(r, .10); this.e('trickland', r); } } else if (r.P === 'air' && r.tum <= 0 && v > 5) { r.boost = max(r.boost, .45); r.boostK = max(r.boostK, 1.18); } r.trick = 0; r.ramp = 0; r.shot = 0; this.e('land', r, { v }); }
    /* areas and ramps under the feet */
    ground(r, F, dt) {
      for (const o of this.T.near(r.s)) { const c = TT.KINDS[o.kind].cls; if (c !== 'area' && c !== 'gap' && c !== 'ramp' && c !== 'fling') continue; const ds = r.s - o.s, dx = r.x - o.x; if (abs(ds) > o.hl || abs(dx) > o.hw + .12) continue; if (c === 'fling') { if (!r.finish) this.fling(r, o); return; }
        if (r.veil > 0 && TT.KINDS[o.kind].area !== 'boost' && c !== 'ramp') { if (c === 'gap') r.veil = max(r.veil, .1); continue; } if (c === 'gap') { if (abs(ds) < o.hl - .25 && !r.finish) { if (r.shield > 0) { r.shield = 0; this.e('pop', r); r.vy = 7.5; r.air = 1; } else if (r.P === 'float' && !(r.floatT > this.t)) { r.floatT = this.t + 9; r.vy = 6.2; r.air = 1; this.e('floats', r); } else { r.splash = r.P === 'swim' ? .5 : 1.05; r.back = o.s + o.hl + .6; r.v = 0; r.combo = 0; r.dashT = r.boost = 0; r.hits++; r.stain = 0; this.shift(r, -2); this.e('splash', r, { s: r.s, x: r.x }); } } return; }
        if (c === 'ramp') { const u = (ds + o.hl) / (2 * o.hl); r.y = o.h * u; r.surfY = r.y; if (u > .90 && r.v > 5) { r.air = 1; r.ramp = 1; r.trick = 0; r.vy = 6.4 + (r.v - 12) * .12 + (r.P === 'jump' ? .7 : 0); this.e('ramp', r); } return; }
        const a = TT.KINDS[o.kind].area; if (a === 'belt' || a === 'wind') { if (a === 'belt') { r.x += o.dir * 3.3 * dt; if (r.lastOn !== o.id) { r.lastOn = o.id; this.e('belt', r); } } continue; } if (a === 'boost') { if (!(r.pad > .5)) { this.e('pad', r); this.gain(r, .06); } r.pad = .95; r.safe = max(r.safe, .1); } else { if (r.on !== a) { if (r.lastOn !== o.id) { r.lastOn = o.id; this.e(a, r); } } r.on = a; if (a === 'mud') r.stain = min(1, (r.stain || 0) + dt * 1.6); if (a === 'water') r.stain = max(0, (r.stain || 0) - dt * 2); } }
      if (r.y > 0 && !r.air) { r.air = 1; r.vy = 0; }
    }
    pick(r, o) {
      const k = o.kind; if (k === 'snack') { this.take(o, this.rule === 'snack' ? .9 : 9); r.snacks++; this.gain(r, this.hap && this.hap.k === 'treats' ? .3 : .105); this.charge(r, .011); r.combo = r.comboT > 0 ? r.combo + 1 : 1; r.comboT = 1.1; this.e('snack', r, { o: o.id, n: r.combo }); }
      else if (k === 'big') { this.take(o, 14); r.snacks += 5; this.gain(r, 1); this.charge(r, .06); this.e('big', r, { o: o.id }); }
      else if (k === 'pawcoin') { if (r.bot || r.pup || !this.coins) return; this.take(o, 1e9); r.paws |= 1 << o.n; this.e('coin', r, { o: o.id, n: o.n }); }
      else if (k === 'box' && this.items) { this.take(o, 3.5); if (!r.item && !(r.spinT > 0)) { r.spinT = r.bot ? .9 : 1.15; } this.e('box', r, { o: o.id }); }
    }
    things(r, F, dt) {
      if (r.splash > 0) return; const t = this.t, big = r.big > 0, L = C.RL * (big ? 1.7 : 1), W = C.RW * (big ? 1.8 : 1), strong = big || r.dashT > 0 || r.hot > 0 || (r.sk > 0 && r.K === 'rollup'), lift = r.rocket > 0 || (r.sk > 0 && r.K === 'glide') ? .9 : 0;
      for (const o of this.T.near(r.s)) {
        const K = TT.KINDS[o.kind], c = K.cls; if (c === 'area' || c === 'gap' || c === 'ramp' || c === 'fling') continue; if (c !== 'pick' && (r.veil > 0 || r.leap > 0 || r.rocket > 0)) continue; if (this.gone.size && this.isGone(o)) continue; if (o.mv) { this.T.at(o, t); if (o.on === 0) continue; } else { o.cs = o.s; o.cx = o.x; o.cy = o.y; }
        const ds = r.s - o.cs, dx = r.x - o.cx, as = abs(ds), ax = abs(dx); if (c === 'ring') { if (as < .45 && ax < 1.05 && abs(r.y + .45 - o.y) < 1.1 && !(r.ringO === o.id && r.ringT > t)) { r.ringO = o.id; r.ringT = t + 2; r.boost = max(r.boost, .9); r.boostK = max(r.boostK, 1.4); this.gain(r, .5); this.charge(r, .08); this.e('hoop', r, { o: o.id }); } continue; } if (c === 'spin') { this.spinner(r, o, ds, dx, strong); continue; }
        if (c === 'pick') { const g = o.kind === 'snack' && r.P === 'snack' ? .45 : 0; if (as < o.hl + L + .15 && ax < o.hw + W + .12 + g && r.y + .5 > o.cy - .55 && r.y - lift < o.cy + .9 && r.tum <= 0) this.pick(r, o); continue; }
        if (as < o.hl + L && ax < o.hw + W && r.y < o.cy + o.h * .82 && r.y + .7 > o.cy) {
          if (r.finish) continue; if (o.hit === r.id && o.hitT > t) continue;
          if (c === 'light') { this.take(o, 11); r.v *= strong ? 1 : .86; this.e('knock', r, { o: o.id, s: o.cs, x: o.cx }); continue; }
          if (c === 'soft') { if (K.live) { o.hit = r.id; o.hitT = t + 1; this.take(o, 5); if (!strong && r.safe <= 0) { r.slow = .45; r.v *= .75; r.combo = 0; } this.e('shoo', r, { o: o.id, s: o.cs, x: o.cx }); continue; } this.take(o, 10); if (!strong) { r.slow = .5; r.v *= .72; r.combo = 0; } this.e('burst', r, { o: o.id, s: o.cs, x: o.cx }); continue; }
          if (strong || (r.pad > .3 && r.boost > 0)) { this.take(o, 9); if (!big && r.dashT > 0) r.dashT *= .62; this.gain(r, .05); this.e('smash', r, { o: o.id, s: o.cs, x: o.cx }); continue; }
          if (r.safe > 0) { continue; } o.hit = r.id; o.hitT = t + 1; const side = Math.sign(dx || (r.id % 2 ? 1 : -1)), glance = ax > o.hw * .55 + W * .5 && !o.along;
          if (o.along) { r.x = o.cx + side * (o.hw + W + .05); r.vx = side * 2.2; r.v *= .9; this.e('scrape', r, { o: o.id }); continue; }
          if (this.knock(r, o.low ? 'trip' : 'crash', { kind: o.kind, vx: side * (glance ? 3.4 : 2.4) })) { if (!o.mv) r.s = min(r.s, o.cs - o.hl - L * .4); } else if (r.safe > 0) this.take(o, 9), this.e('smash', r, { o: o.id, s: o.cs, x: o.cx }); continue;
        }
        /* a near miss: past a hard thing with a hand's width to spare, or just over it */
        if (c === 'hard' && !r.finish && r.tum <= 0 && r.safe <= 0 && !o.along && r.v > 8 && as < .5 && !(r.lastNear === o.id && r.lastNearT > t)) { const side = ax - o.hw - W; if ((side > 0 && side < .55 && r.y < o.h) || (K.low !== 1 && ax < o.hw && r.y > o.h * .8 && r.y < o.h + .55)) { r.lastNear = o.id; r.lastNearT = t + 2; r.near++; this.push(r, .12); this.gain(r, .13); this.charge(r, .045); this.e('near', r, { x: o.cx, side: Math.sign(o.cx - r.x) }); } }
      }
    }
    /* running close behind someone saves strength */
    follow(r, dt) { let ok = 0; if (!r.air && r.tum <= 0 && !r.finish && r.v > 8) for (const q of this.R) { if (q === r || q.splash > 0) continue; const d = q.s - r.s; if (d > .9 && d < 6 && abs(q.x - r.x) < .85) { ok = 1; break; } } r.slipT = ok ? r.slipT + dt : max(0, r.slipT - dt * 3); const was = r.slip; r.slip = damp(r.slip, r.slipT > (r.P === 'draft' ? .15 : .45) ? 1 : 0, 4, dt); if (r.slip > .5) this.gain(r, dt * .10); if (was <= .5 && r.slip > .5) this.e('slip', r); if (r.slipT > 1) r.slipT = 1; }
    /* runners push each other to the side; the heavier one pushes harder */
    bumps(dt) {
      const R = this.R, n = R.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = R[i], b = R[j]; if ((a.pup && b.pup) || a.veil > 0 || b.veil > 0) continue; if (a.splash > 0 || b.splash > 0 || (a.finish && b.finish && a.v < 1)) continue; const ka = a.big > 0 ? 1.7 : 1, kb = b.big > 0 ? 1.7 : 1, ds = b.s - a.s, dx = b.x - a.x, L = .46 * (ka + kb), W = .34 * (ka + kb); if (abs(ds) > L || abs(dx) > W || abs(a.y - b.y) > .8) continue; if (this.touch(a, b)) continue;
        if (ka !== kb) { const sm = ka > kb ? b : a, lg = ka > kb ? a : b; if (sm.safe <= 0 && !sm.finish && sm.tum <= 0 && !sm.pup) { if (sm.shield > 0) { sm.shield = 0; sm.safe = 1; this.e('pop', sm); } else { sm.flat = 1.3; sm.safe = 2; sm.combo = 0; this.e('flat', sm, { by: lg.id }); } } continue; }
        const px = W - abs(dx), side = Math.sign(dx || (i % 2 ? 1 : -1)), wa = a.S.wt * (a.P === 'spike' ? 1.5 : 1) * (a.tum > 0 ? .4 : 1), wb = b.S.wt * (b.P === 'spike' ? 1.5 : 1) * (b.tum > 0 ? .4 : 1), qa = (a.pup ? 0 : 1) * wb / (wa + wb), qb = (b.pup ? 0 : 1) * wa / (wa + wb); if (abs(ds) < L * .8) { a.x -= side * px * qa * min(1, dt * 14); b.x += side * px * qb * min(1, dt * 14); const rel = (a.vx - b.vx) * side; if (rel > 0) { const p = rel * 1.05; a.vx -= side * p * qa; b.vx += side * p * qb; if (rel > 2.2 && !(a.bT > this.t)) { a.bT = b.bT = this.t + .5; const w = wa * abs(a.vx) > wb * abs(b.vx) ? b : a; const k = clamp(rel * .5, .8, 2.6); a.vx -= side * k * qa * 2; b.vx += side * k * qb * 2; this.e('bump', a, { b: b.id, p: rel }); } } }
        else { const back = ds > 0 ? a : b, fr = ds > 0 ? b : a; if (back.v > fr.v) { const m = (back.v * back.S.wt + fr.v * fr.S.wt) / (back.S.wt + fr.S.wt); if (!back.pup) back.v = lerp(back.v, m, .5); if (!fr.pup) fr.v = lerp(fr.v, m + .4, .5); } }
      }
    }
    /* thrown, rolling and dropped things */
    fly(dt) {
      const T = this.T, t = this.t; for (const q of this.shots) {
        q.t += dt; q.life -= dt; q.ps = q.s; q.px = q.x; if (q.life <= 0) { q.dead = 1; this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x }); continue; }
        if (q.k === 'soap') { for (const r of this.R) if (!r.pup && !r.air && !r.finish && !(r.veil > 0) && abs(r.s - q.s) < .8 && abs(r.x - q.x) < .85 && !(r.id === q.by && q.t < 1) && r.splash <= 0) { q.dead = 1; if (r.dashT > 0 || r.big > 0 || r.hot > 0) this.e('smashsoap', r, { id: q.id }); else this.knock(r, 'spin', { kind: 'soap', by: q.by === r.id ? -1 : q.by }); this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x, hit: 1 }); break; } continue; }
        if (q.k === 'honey') { for (const r of this.R) if (!r.pup && !r.air && !r.finish && !q['h' + r.id] && abs(r.s - q.s) < 1.8 && abs(r.x - q.x) < 2.25 && !(r.id === q.by && q.t < 1.5) && r.splash <= 0) { q['h' + r.id] = 1; if (r.veil > 0 || r.dashT > 0 || r.big > 0 || r.hot > 0 || r.safe > 1) continue; r.sticky = 1.3; r.v *= .7; r.combo = 0; this.e('honeyed', r, { by: q.by }); this.e('scored', this.R[q.by], { on: r.id, k: q.k }); } continue; }
        if (this.fly2(q, dt)) continue; q.s += q.v * dt; const hw = T.val(T.hw, q.s) - .3;
        if (q.k === 'bees') { const r = this.R[q.to]; if (!r || r.finish) { q.life = min(q.life, .4); continue; } q.v = max(q.v, r.v + 11); if (q.s > r.s - .4) q.s = r.s - .4; q.x += clamp((r.x - q.x) * 5, -9, 9) * dt; q.y = damp(q.y, .9 + r.y, 3, dt); if (!r.pup && r.s - q.s < 1 && abs(r.x - q.x) < 1 && !(r.splash > 0)) { q.dead = 1; if (!this.guard(r, q.by, 1) && !(r.big > 0) && !(r.hot > 0) && !(r.dashT > 0)) { r.bees = r.P === 'calm' ? 1.4 : 3.6; r.combo = 0; this.e('stung', r, { by: q.by }); this.e('scored', this.R[q.by], { on: r.id, k: q.k }); } } }
        else if (q.k === 'pumpkin') { let tg = null; for (const r of this.R) if (r.id !== q.by && !(r.veil > 0) && !r.finish && r.s > q.s && r.s < q.s + 14 && (!tg || r.s < tg.s)) tg = r; if (tg) q.x += clamp(tg.x - q.x, -1, 1) * 2.6 * dt; q.x = clamp(q.x, -hw + .4, hw - .4); for (const r of this.R) if (!r.pup && r.id !== q.by && !r.finish && abs(r.s - q.s) < 1 && abs(r.x - q.x) < 1.05 && r.y < 1.2 && !(r.veil > 0) && r.splash <= 0 && !(q['h' + r.id])) { q['h' + r.id] = 1; q.n++; if (this.knock(r, 'crash', { kind: 'pumpkin', by: q.by, vx: Math.sign(r.x - q.x || 1) * 3 })) this.e('scored', this.R[q.by], { on: r.id, k: q.k }); if (q.n >= 3) q.dead = 1; } for (const o of T.near(q.s)) { const K = TT.KINDS[o.kind]; if ((K.cls !== 'hard' && K.cls !== 'soft' && K.cls !== 'light') || o.along || this.isGone(o)) continue; T.at(o, t); if (abs(o.cs - q.s) < o.hl + .7 && abs(o.cx - q.x) < o.hw + .6) { this.take(o, 9); this.e('smash', null, { o: o.id, s: o.cs, x: o.cx }); } } }
        else { const r = q.to >= 0 ? this.R[q.to] : null; if (r && !r.finish) { q.x += clamp((r.x - q.x) * 6, -9, 9) * dt; if (r.s - q.s > 1) q.v = max(q.v, r.v + 12); } q.y = .8 + sin(min(1, q.t * 1.2) * Math.PI) * .9; for (const p of this.R) if (!p.pup && p.id !== q.by && !p.finish && abs(p.s - q.s) < 1 && abs(p.x - q.x) < .8 && !(p.veil > 0) && p.splash <= 0) { q.dead = 1; if (p.shield > 0) { p.shield = 0; this.e('pop', p); } else if (p.safe <= 0 && !(p.big > 0) && !this.guard(p, q.by)) { p.mudT = p.P === 'mud' ? 0 : 1.7; if (p.P === 'mud') { p.boost = 1.2; p.boostK = 1.25; } p.stain = 1; p.combo = 0; this.e('mudhit', p, { by: q.by }); this.e('scored', this.R[q.by], { on: p.id, k: q.k }); } break; } }
        if (q.dead) this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x, hit: 1 });
      }
      this.shots = this.shots.filter(q => !q.dead);
    }
  }
  TT.Race = Race;
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/22-skills.js ==== */
/* What every kind of animal can do when its skill is charged, the newer items, things that throw you, and the special ways to win. Added to the race. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos, C = TT.RULES, P = TT.Race.prototype;
  /* seconds each skill lasts */
  TT.SKILLS = { wallow: 3.6, gale: 3, lane: 1.2, lives: 8, moon: 3.2, fleece: 5, steam: 1.4, boo: 1, steal: 1.6, glide: 4, spikes: 5, rollup: 3, surf: 4, icepath: 4, leaps: 5, roar: 1, chomp: 4.5 };
  const FAST = { wallow: 1.24, gale: 1.37, lane: 1.4, lives: 1.12, glide: 1.26, spikes: 1.16, rollup: 1.27, surf: 1.25, icepath: 1.3, fleece: 1.10, boo: 1.2, steal: 1.45, roar: 1.35, steam: 1.1, chomp: 1.17 };
  const boost = (r, t, k) => { r.boost = max(r.boost, t); r.boostK = max(r.boostK, k); };
  Object.assign(P, {
    skill(r) {
      if (!this.skills || r.pow < 1 || r.tum > 0 || r.spin > 0 || r.splash > 0 || r.finish || this.t < 0) return false; r.pow = 0; const o = { k: r.K, s: r.s, x: r.x, v: r.v, id: this.nid(r), to: -1 };
      if (r.K === 'steal') { let tg = null; for (const q of this.R) if (q !== r && !q.finish && q.s > r.s - 6 && q.s < r.s + 55 && (!tg || (q.item && !tg.item) || (!!q.item === !!tg.item && abs(q.s - r.s) < abs(tg.s - r.s)))) tg = q; if (tg) o.to = tg.id; }
      this.e('skill', r, o); this.act(r, o, 0); return true;
    },
    /* the skill begins. late = seconds since then, when it was used on another phone. Everybody decides only about their own runners */
    act(r, o, late) {
      const k = o.k, l = late || 0, D = TT.SKILLS[k], me = !r.pup; r.sk = max(.05, D - l); r.skD = D; r.dropT = .1; if (me) { r.sleep = r.slow = r.sticky = r.tug = r.warm = r.mudT = 0; if (FAST[k]) boost(r, D, FAST[k]); }
      const near = (a, b, f) => { for (const q of this.R) if (q !== r && !q.pup && !q.finish && !(q.splash > 0) && q.s > o.s + a && q.s < o.s + b && !(q.big > 0) && !this.guard(q, r.id)) f(q); };
      if (k === 'moon') { r.leap = D - l; if (me) { r.vy = 13.4; r.air = 1; r.y += .02; r.ramp = 1; r.trick = 0; r.magnet = max(r.magnet, D); boost(r, 2.6, 1.3); } }
      else if (k === 'leaps') { if (me) this.hop(r); }
      else if (k === 'steam') { if (me) { r.energy = C.SEG; } near(-15, 15, q => { if (q.P === 'calm') return; q.warm = 2.8; q.combo = 0; this.e('steamed', q, { by: r.id }); }); }
      else if (k === 'boo') near(.5, 22, q => { q.item = null; q.spinT = 0; q.v *= .7; q.slow = max(q.slow, .7); q.energy = max(0, q.energy - .5); q.combo = 0; this.e('scared', q, { by: r.id }); });
      else if (k === 'roar') { near(.5, 28, q => { const sd = Math.sign(q.x - o.x || (q.id % 2 ? 1 : -1)); q.vx = sd * 6.5; q.v *= .68; q.slow = max(q.slow, .85); q.combo = 0; this.e('shoved', q, { by: r.id }); }); if (me) this.clear(r, o.s, o.s + 30, 14); }
      else if (k === 'steal') { const q = this.R[o.to]; if (!q) { if (me) this.give(r, ''); } else if (!q.pup) { const it = this.guard(q, r.id) ? '' : q.item || ''; if (it) q.item = null; this.e('robbed', q, { by: r.id, k: it }); if (me) this.give(r, it); } }
      else if (k === 'lane' && me) { let x = r.x; for (let i = 0; i < 4; i++) { const s = r.s + 8 + i * 11; x = clamp(x + r.vx * .12, -this.T.val(this.T.hw, s) + 1.2, this.T.val(this.T.hw, s) - 1.2); this.put(r, 'pad', s, x); } }
    },
    /* an item in the mouth at once; '' = one is drawn */
    give(r, k) { if (!this.items && !k) { boost(r, 1.4, 1.35); return; } r.spinT = 0; r.item = k || this.draw(r); r.itemAt = this.t; this.e('item', r, { k: r.item }); },
    hop(r) { r.lj = this.t; r.vy = 6.7; r.air = 1; r.y += .02; r.trick = 0; boost(r, .62, 1.42); this.e('jump', r); this.e('hop', r); },
    /* breaks what stands between a and b and stops what flies there */
    clear(r, a, b, most, lane) { const T = this.T, L = new Set(); let n = 0; for (let s = a; s <= b; s += 1.5) for (const q of T.near(s)) L.add(q); for (const q of L) { const c = TT.KINDS[q.kind].cls; if ((c !== 'hard' && c !== 'soft' && c !== 'light') || this.isGone(q)) continue; if (q.mv) { T.at(q, this.t); if (q.on === 0) continue; } else { q.cs = q.s; q.cx = q.x; q.cy = q.y; } if (q.cs < a || q.cs > b || (lane !== undefined && (abs(q.cx - lane) > q.hw + 1.1 || q.cy > 1.6))) continue; if (n++ >= most) break; const live = TT.KINDS[q.kind].live; this.take(q, live ? 5 : 9); this.e(live ? 'shoo' : 'smash', r, { o: q.id, s: q.cs, x: q.cx, b: r.id }); } for (const q of this.shots) if (q.by !== r.id && q.s > a && q.s < b && (lane === undefined || abs(q.x - lane) < 1.3) && q.k !== 'pad') { q.dead = 1; n++; this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x, hit: 1 }); } return n; },
    /* leaves something on the road, or throws it: seen on every phone */
    put(r, k, s, x, v) { const o = { k, s, x, v: v || 0, id: this.nid(r) }; this.e('drop', r, o); this.spawn(r, o, 0); },
    spawn(r, o, l) { const k = o.k, q = { id: o.id, k, x: o.x, y: 0, by: r.id, t: l, s: o.s, v: 0 }; if (k === 'pad') q.life = 9 - l; else if (k === 'puddle' || k === 'icepatch') q.life = 8 - l; else if (k === 'pea') { q.v = o.v; q.s += o.v * l; q.life = 1.5 - l; q.y = .5; } else return; this.shots.push(q); },
    /* every step while a skill or a long item is on */
    tickSkill(r, dt, hw) {
      if (this.skills && this.t > 0 && !r.finish) this.charge(r, dt / 23 * (1 + (r.place - 1) * .07));
      if (this.sw.party && this.items && !r.item && !(r.spinT > 0) && !r.finish && (r.partyT = (r.partyT === undefined ? 2 + r.id * .4 : r.partyT) - dt) <= 0) { r.partyT = 4.5; r.spinT = .9; }
      if (this.sw.giant && !r.finish && (r.giantT = (r.giantT === undefined ? this.r.r(4, 14) : r.giantT) - dt) <= 0) { r.giantT = this.r.r(9, 17); r.big = max(r.big, 4); r.sleep = 0; }
      if (r.sk > 0) { const k = r.K; if (k === 'chomp') { if (this.tick % 3 === 0) this.chomp(r); } else if (k === 'wallow' || k === 'icepath') { r.dropT -= dt; if (r.dropT <= 0 && !r.air) { r.dropT = k === 'wallow' ? .5 : .32; this.put(r, k === 'wallow' ? 'puddle' : 'icepatch', r.s - 1.6, r.x); } } else if (k === 'gale') { let n = 0; for (const q of this.R) if (q !== r && q.s < r.s) n++; if (r.pass !== undefined && n > r.pass && r.sk < 5) { r.sk += .7; r.skD = max(r.skD, r.sk); boost(r, r.sk, 1.37); this.e('pass', r); } r.pass = n; } } else r.pass = undefined;
      if (r.peas > 0 && (r.peaT = (r.peaT || 0) - dt) <= 0) { r.peaT = .16; r.peas--; this.put(r, 'pea', r.s + .8, r.x, max(r.v, 11) + 17); }
      if (r.magnet > 0) for (let d = -1; d <= 7; d += 4) for (const o of this.T.near(r.s + d)) if ((o.kind === 'snack' || o.kind === 'big' || (o.kind === 'box' && !r.item && !(r.spinT > 0))) && !this.isGone(o) && o.s - r.s > -1.5 && o.s - r.s < 3.2) this.pick(r, o);
      for (const o of this.T.near(r.s)) if (o.kind === 'wind' && abs(r.s - o.s) < o.hl && r.tum <= 0) { r.x += o.dir * (r.air ? 3.4 : 2.1) * (r.big > 0 || r.P === 'calm' ? .4 : 1) * dt; if (r.lastWind !== o.id) { r.lastWind = o.id; this.e('gust', r); } }
      r.x = clamp(r.x, -hw - C.EDGE + .3, hw + C.EDGE - .3);
    },
    /* somebody aimed at a runner with a mirror gets it back */
    reflect(q, by) { q.mirror = 0; q.safe = max(q.safe, .6); this.e('mirrored', q, { to: by }); this.pay(by); },
    pay(i) { const r = this.R[i]; if (r && !r.pup) { r.mirror = 0; this.knock(r, 'spin', { kind: 'mirror' }); } },
    /* whom the newer items are meant for */
    aim(r, o) { if (o.k === 'cloud') { let tg = null; for (const q of this.R) if (q !== r && !q.finish && (!tg || q.s > tg.s)) tg = q; if (tg) o.to = tg.id; } else if (o.k === 'frisbee') { o.n = r.fris || 0; r.fris = 0; } },
    fire2(r, o, l) {
      const k = o.k, S = q => this.shots.push(Object.assign({ id: o.id, k, x: o.x, y: 0, by: r.id, t: l, v: 0 }, q));
      if (k === 'magnet') r.magnet = 7 - l;
      else if (k === 'rocket') { r.rocket = 2.4 - l; if (!r.pup) { r.sleep = r.slow = r.sticky = r.tug = r.mudT = r.bees = 0; r.tum = 0; } }
      else if (k === 'mirror') r.mirror = 10 - l;
      else if (k === 'fake') S({ s: o.s - 2, life: 26 - l });
      else if (k === 'blocks') for (let i = 0; i < 3; i++) S({ id: o.id + i * .25, k: 'brick', s: o.s - 2.6, x: o.x + (i - 1) * 1.22, life: 15 - l, v2: i });
      else if (k === 'peas') { if (!r.pup) { r.peas = 5; r.peaT = 0; } }
      else if (k === 'frisbee') { const v = max(o.v, 11) + 13; S({ s: o.s + .9 + v * l, y: .7, v, life: 5 - l, back: 0, n: o.n || 0 }); }
      else if (k === 'cloud') { const q = this.R[o.to]; if (!q) { if (!r.pup) boost(r, 1.2, 1.3); } else if (!q.pup && !this.guard(q, r.id)) { q.wet = 7; q.wetT = this.t + 1; q.combo = 0; this.e('rained', q, { by: r.id }); } }
    },
    /* the newer thrown and dropped things. true = done with it */
    fly2(q, dt) {
      const T = this.T, t = this.t, hit = (r, a, b, h) => !r.pup && !r.finish && !(r.splash > 0) && !(r.veil > 0) && !(r.rocket > 0) && r.y < (h || .5) && abs(r.s - q.s) < a && abs(r.x - q.x) < b && !(r.id === q.by && q.t < 1.4), end = () => { q.dead = 1; this.e('shotgone', null, { id: q.id, k: q.k, s: q.s, x: q.x, hit: 1 }); }, score = r => { const b = this.R[q.by]; if (b && b !== r) this.e('scored', b, { on: r.id, k: q.k }); };
      if (q.k === 'stray') return this.flyStray(q, dt);
      if (q.k === 'pad') { for (const r of this.R) if (!r.pup && !r.air && !r.finish && abs(r.s - q.s) < 1.7 && abs(r.x - q.x) < (r.id === q.by ? 2.2 : 1.25)) { if (!(r.pad > .5)) this.e('pad', r); r.pad = r.id === q.by ? 1.25 : .8; } return true; }
      if (q.k === 'puddle') { for (const r of this.R) if (r.id !== q.by && !q['h' + r.id] && !r.air && hit(r, 1.5, 1.35)) { q['h' + r.id] = 1; if (r.P === 'mud') { boost(r, .8, 1.2); continue; } if (r.dashT > 0 || r.big > 0 || r.safe > 1) continue; r.mudT = max(r.mudT, .9); r.stain = min(1, r.stain + .5); r.combo = 0; this.e('mud', r); score(r); } return true; }
      if (q.k === 'icepatch') { for (const r of this.R) if (r.id !== q.by && !r.air && hit(r, 1.6, 1.4)) { r.on = 'ice'; if (q['h' + r.id] || r.P === 'skate' || r.P === 'calm' || r.dashT > 0 || r.big > 0) continue; q['h' + r.id] = 1; if (!(r.skidT > t)) { r.skidT = t + 2.5; r.vx += Math.sign(r.vx || (r.id % 2 ? 1 : -1)) * 3.6; r.slow = max(r.slow, .4); this.e('ice', r); score(r); } } return true; }
      if (q.k === 'fake') { for (const r of this.R) if (hit(r, .95, .95, 1)) { end(); if (r.dashT > 0 || r.hot > 0 || r.big > 0) this.e('smashsoap', r, { id: q.id }); else if (this.knock(r, 'spin', { kind: 'fake', by: r.id === q.by ? -1 : q.by })) score(r); break; } return true; }
      if (q.k === 'brick') { for (const r of this.R) if (hit(r, .85, .88, .75)) { const strong = r.dashT > 0 || r.hot > 0 || r.big > 0 || (r.sk > 0 && r.K === 'rollup'); if (strong || r.safe > 0) end(); else { if (this.knock(r, 'crash', { kind: 'brick', by: r.id === q.by ? -1 : q.by })) { score(r); r.s = min(r.s, q.s - .8); } end(); } break; } return true; }
      if (q.k === 'pea') { q.s += q.v * dt; for (const r of this.R) if (r.id !== q.by && hit(r, 1, .72, 1.3)) { end(); if (r.safe <= 0 && !(r.big > 0) && !this.guard(r, q.by)) { r.slow = max(r.slow, .5); r.v *= .78; r.combo = 0; this.e('pelted', r, { by: q.by }); score(r); } break; } if (!q.dead) this.sweep(q, .5, end); return true; }
      if (q.k === 'frisbee') {
        const b = this.R[q.by]; if (!q.back) { q.s += q.v * dt; let tg = null; for (const r of this.R) if (r.id !== q.by && !r.finish && r.s > q.s && r.s < q.s + 12 && (!tg || r.s < tg.s)) tg = r; if (tg) q.x += clamp(tg.x - q.x, -1, 1) * 4.5 * dt; if (q.t > 1.25) { q.back = 1; q.t2 = 0; } } else { if (!b || b.finish) { q.life = min(q.life, .1); return true; } q.s += (b.v - 15) * dt; if (q.s < b.s - 3) q.s = b.s - 3; q.x += clamp((b.x - q.x) * 4, -8, 8) * dt; if (!b.pup && abs(q.s - b.s) < 1.2 && abs(q.x - b.x) < 1.6) { end(); if (!b.item && !(b.spinT > 0) && q.n < 2) { b.item = 'frisbee'; b.itemAt = t; b.fris = q.n + 1; this.e('caughtdisc', b); } return true; } }
        q.y = .72 + sin(q.t * 3) * .1; for (const r of this.R) if (r.id !== q.by && !q['h' + q.back + r.id] && hit(r, 1, .95, 1.3)) { q['h' + q.back + r.id] = 1; if (r.safe <= 0 && !(r.big > 0) && !this.guard(r, q.by)) { r.v *= .55; r.slow = max(r.slow, .7); r.vx += Math.sign(r.x - q.x || 1) * 4; r.combo = 0; this.e('pelted', r, { by: q.by }); score(r); } } this.sweep(q, .8, null); return true;
      }
      return false;
    },
    /* small things in the way of something that flies are knocked away; hard ones stop it when end is given */
    sweep(q, w, end) { for (const o of this.T.near(q.s)) { const K = TT.KINDS[o.kind]; if (o.along || this.isGone(o) || (K.cls !== 'light' && K.cls !== 'soft' && !(end && K.cls === 'hard' && !K.low))) continue; this.T.at(o, this.t); if (o.on === 0 || o.cy > 1.2) continue; if (abs(o.cs - q.s) < o.hl + .5 && abs(o.cx - q.x) < o.hw + w * .5) { if (K.cls === 'hard') end(); else { this.take(o, 9); this.e(K.live ? 'shoo' : 'smash', null, { o: o.id, s: o.cs, x: o.cx }); if (end) end(); } break; } } },
    /* the trampoline and the cannon */
    fling(r, o) { if (r.flingO === o.id && r.flingT > this.t) return; r.flingO = o.id; r.flingT = this.t + 1.5; r.air = 1; r.ramp = 1; r.trick = 0; if (o.kind === 'tramp') { r.y = .35; r.vy = 9.4 * (this.sw.moon ? .84 : 1); boost(r, .8, 1.15); this.e('tramp', r); } else { r.y = 1.5; r.vy = 10.8 * (this.sw.moon ? .8 : 1); r.leap = 2.6; r.shot = 1; r.x = lerp(r.x, o.x, .7); r.v = max(r.v, 17 * this.pace); r.safe = max(r.safe, 1); r.sleep = r.slow = 0; boost(r, 2, 1.7); this.e('cannon', r, { o: o.id }); } },
    /* the turnstile: two low arms go round, the post in the middle is hard */
    spinner(r, o, ds, dx, strong) { if (r.finish || (o.hit === r.id && o.hitT > this.t)) return; const post = abs(ds) < .6 && abs(dx) < .58 && r.y < 1, c = cos(o.ang), s = sin(o.ang), along = dx * c + ds * s, off = -dx * s + ds * c, arm = r.y < .42 && abs(along) < 3.2 && abs(off) < .42; if (!post && !arm) return; if (strong) { this.take(o, 9); this.e('smash', r, { o: o.id, s: o.s, x: o.x }); return; } if (r.safe > 0) return; o.hit = r.id; o.hitT = this.t + 1; this.knock(r, post ? 'crash' : 'trip', { kind: 'spinner', vx: Math.sign(dx || 1) * 2.6 }); },
    /* two runners touch: spikes, wool, the rain cloud, the crown. true = nothing else happens between them */
    touch(a, b) {
      const t = this.t; for (const [p, q] of [[a, b], [b, a]]) {
        if (p.sk > 0 && (p.K === 'spikes' || p.K === 'fleece' || p.K === 'rollup') && !q.pup && !q.finish && q.tum <= 0 && !(q.big > 0) && !(q.sk > 0)) { const sd = Math.sign(q.x - p.x || (q.id % 2 ? 1 : -1)); if (p.K !== 'fleece') { if (this.knock(q, 'spin', { kind: p.K })) { q.vx = sd * 4; this.e('scored', p, { on: q.id, k: p.K }); } } else if (!(q.bT > t)) { q.bT = t + .6; q.vx = sd * 6; q.v *= .85; this.e('shoved', q, { by: p.id }); } }
        if (p.P === 'tail' && !q.pup && !q.finish && q.s < p.s - .25 && p.tum <= 0 && p.v > 6 && !(q.big > 0) && !(q.dashT > 0) && !(q.tailT > t) && !(q.safe > 0)) { q.tailT = t + 3; q.vx = Math.sign(q.x - p.x || (q.id % 2 ? 1 : -1)) * 5; q.v *= .80; this.e('shoved', q, { by: p.id, k: 'tail' }); }
        if (p.wet > 0 && !(p.wetT > t) && !(q.wet > 0) && !(q.wetT > t)) { p.wetT = q.wetT = t + 1.2; const w = p.wet; if (!p.pup) p.wet = 0; if (!q.pup && !this.guard(q, -1)) { q.wet = w; this.e('rained', q, { by: p.id }); } }
      } return false;
    },
    /* the special ways to win. With friends the host's phone decides (auth) */
    rules(dt) {
      const t = this.t, R = this.R; if (this.boss) { const b = this.boss, r = R[0], gap = r.s - b.s, want = (10.6 + min(12, t * .05)) * this.pace; b.v = damp(b.v, r.finish ? 9 : want + max(0, gap - 20) * .4, 2, dt); b.s += b.v * dt; b.x = damp(b.x, r.x * .5, 1.2, dt); if (gap < 2.4 && !r.finish && !b.got) { b.got = 1; this.e('gotcha', r); } }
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
      if (t === 'skill') { if (TT.SKILLS[o.k] && r.K === o.k) this.act(r, o, late); } else if (t === 'drop') this.spawn(r, o, late); else if (t === 'mirrored') this.pay(o.to); else if (t === 'robbed') { const q = this.R[o.by]; if (q && !q.pup) this.give(q, TT.ITEMS.includes(o.k) ? o.k : ''); }
      else if (t === 'out') { if (!r.finish) this.kick(r, clamp(o.place | 0, 1, 6)); } else if (t === 'crown') { if (this.crown) { this.heard(o); r.hold += late; this.crown.by = r.id; this.crown.t = this.t + .9; } } else if (t === 'crownoff') { if (this.crown) { this.heard(o); this.crown.by = -1; this.crown.s = o.s; this.crown.x = o.x; this.crown.t = this.t + .3; } } else return false; return true;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/24-pace.js ==== */
/* What makes the speed of a race go up and down: five gears, the drift through a bend, hills, speed gates, overtaking, the last sprint, and the surprises on the way.
   Everybody decides only about their own runners; the surprises come from the seed and the clock, so that they are the same on every phone. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, min = Math.min, max = Math.max, C = TT.RULES, P = TT.Race.prototype;
  /* how fast each gear is, and the seconds without a fall until the next one */
  TT.GEAR = [.84, .92, 1.00, 1.08, 1.17]; const UP = [3.2, 4.8, 6.4, 8];
  /* the number on the speedometer */
  TT.kmh = v => Math.round(v * 6);
  /* the surprises: seconds each one lasts */
  TT.HAPS = { wind: 8, treats: 9, strays: 8, moon: 8, gifts: 3, rush: 8, flip: 3.5 };
  const boost = (r, t, k) => { r.boost = max(r.boost, t); r.boostK = max(r.boostK, k); };
  /* gates over the road, on straight pieces with nothing hard near by. need = parts of the usual speed */
  TT.speedGates = (T, seed) => {
    const r = TT.rng((seed || 1) * 11 + 5), L = [], free = s => abs(T.val(T.kap, s)) < .012 && !T.things.some(o => abs(o.s - s) < 5.5 + o.hl && TT.KINDS[o.kind].cls !== 'pick' && TT.KINDS[o.kind].area !== 'boost' && TT.KINDS[o.kind].area !== 'mud'), n = T.len > 2000 ? Math.floor(T.len / 230) : 3;
    for (let i = 0; i < n; i++) { const mid = T.len > 2000 ? 150 + i * 230 : T.len * [.25, .47, .69][i]; let b = -1; for (let d = 0; d < 45 && b < 0; d += 1.5) for (const q of [mid + d, mid - d]) if (b < 0 && q > 40 && q < T.len - 40 && free(q)) b = q; if (b < 0) for (let d = 0; d < 45 && b < 0; d += 1.5) for (const q of [mid + d, mid - d]) if (b < 0 && !T.things.some(o => abs(o.s - q) < 3 + o.hl && ['ramp', 'gap', 'fling'].includes(TT.KINDS[o.kind].cls))) b = q; if (b > 0) L.push({ s: b, need: +(1.28 + .09 * min(2, i) + r.r(-.03, .03)).toFixed(3), i }); } return L.sort((a, b) => a.s - b.s);
  };
  Object.assign(P, {
    /* once, when the race is made */
    paceInit(o) {
      this.gears = o.gears !== false; this.g0 = this.g; this.gates = this.gears ? TT.speedGates(this.T, this.T.seed) : []; this.haps = []; this.hap = null; for (const r of this.R) { r.gear = 0; r.gm = 0; r.dr = 0; r.mo = 0; r.pl = r.place; r.ovT = 0; }
      const r = TT.rng((o.seed || 1) * 31 + 9), end = this.mode === 'endless'; if (!this.gears || o.haps === false || this.sw.plain || this.mode === 'time') return; const all = Object.keys(TT.HAPS).filter(k => (k !== 'gifts' || this.items) && (this.R.length > 1 || k !== 'flip') && !(k === 'moon' && this.sw.moon)); let bag = [], t = r.r(11, 15) / this.pace;
      for (let i = 0; i < (end ? 20 : 3); i++) { if (!bag.length) bag = all.slice(); const k = bag.splice(Math.floor(r() * bag.length), 1)[0]; this.haps.push({ k, t, end: t + TT.HAPS[k], i, seed: Math.floor(r() * 1e6) }); t += TT.HAPS[k] + r.r(end ? 14 : 8, end ? 22 : 12) / this.pace; }
    },
    /* a gear up or down */
    shift(r, d) { const was = r.gear; if (d === -2 && was < 3) d = -1; if (d < 0 && this.hap && this.hap.k === 'rush') return; r.gear = clamp(r.gear + d, 0, 4); if (d < 0) r.gm = 0; if (r.gear !== was) this.e('gear', r, { n: r.gear, d: r.gear > was ? 1 : -1 }); },
    /* some way towards the next gear */
    push(r, k) { if (!this.gears || r.gear >= 4 || r.finish) return; r.gm += k; if (r.gm >= 1) { r.gm = 0; this.shift(r, 1); } },
    /* every step of one runner: how much faster or slower than usual */
    paceRun(r, F, dt, st) {
      if (!this.gears) return 1 - F.slope * .55; if (r.finish || this.t <= 0) return 1; const ok = r.tum <= 0 && r.spin <= 0 && r.sleep <= 0 && r.v > 5, L = this.T.len;
      if (ok) this.push(r, dt / UP[min(3, r.gear)] * (r.dashT > 0 || r.boost > 0 ? 1.4 : 1) * (r.on === 'edge' || r.mudT > 0 ? .2 : 1) * (r.bot && r.bot.level !== undefined && !(r.bot.skill >= 0) ? [.45, .6, .78, .9, 1][r.bot.level] : 1));
      /* into the bend with the whole body: strength for a push out of it */
      const k = F.kap, inn = st * Math.sign(k), bot = r.bot && r.bot.level !== undefined && !(r.bot.skill >= 0) ? r.bot.level : -1, lim = bot >= 0 ? .10 : .26;
      if (ok && !r.air && abs(k) > .008 && inn > lim && r.on !== 'edge') { const was = r.dr; r.dr = min(2.2, r.dr + dt * (bot >= 0 ? [.2, .3, .45, .7, .9][bot] : .65 + .75 * inn)); r.drD = Math.sign(k); r.drO = 0; for (const n of [.6, 1.5]) if (was < n && r.dr >= n) this.e('drifting', r, { n: n > 1 ? 2 : 1 }); }
      else if (r.dr > 0) { r.drO = (r.drO || 0) + dt; if (!ok || r.on === 'edge') r.dr = 0; else if (r.drO > .16) { const n = r.dr >= 1.5 ? 2 : r.dr >= .6 ? 1 : 0; if (n) { boost(r, n > 1 ? 1.25 : .7, n > 1 ? 1.42 : 1.30); this.push(r, .10 * n); this.charge(r, .03 * n); r.drifts = (r.drifts || 0) + 1; this.e('drift', r, { n }); } r.dr = 0; } }
      /* hills: slow on the way up, and a run-up that lasts for a while on the way down */
      r.mo = damp(r.mo, clamp(-F.slope * 1.7, -.17, .26), F.slope < -.02 ? 1.6 : 1.1, dt); let q = 1 + r.mo;
      /* gates */
      const was = r.gs === undefined ? r.s : r.gs; r.gs = r.s; for (const o of this.gates) if (was < o.s && r.s >= o.s && r.s - was < 4 && r.gateN !== o.i) { r.gateN = o.i; const need = o.need * C.V * this.pace, good = r.v >= need; if (good) { this.gain(r, 1); boost(r, .8, 1.34); this.shift(r, 1); } else this.gain(r, .25); this.e('gate', r, { n: good ? 1 : 0, i: o.i, v: TT.kmh(r.v), need: TT.kmh(need) }); }
      if (this.mode !== 'endless' && r.s > L * .8) { q *= 1.07; this.gain(r, dt * .11); if (!r.last) { r.last = 1; this.e('last', r); } }
      const h = this.hap; if (h) { if (h.k === 'wind') q *= 1.16; else if (h.k === 'treats') this.gain(r, dt * .10); else if (h.k === 'rush') q *= 1.05; }
      return q * TT.GEAR[r.gear];
    },
    /* every step of the race */
    paceStep(dt) {
      if (!this.gears) return; const t = this.t;
      if (this.rule !== 'snack' && this.rule !== 'crown') for (const r of this.R) { if (!r.pup && t > 3 && !r.finish && r.tum <= 0 && r.splash <= 0 && r.place < r.pl && !(r.ovT > t)) { r.ovT = t + 2.2; r.over = (r.over || 0) + 1; boost(r, .6, 1.24); this.push(r, .22); this.charge(r, .05); this.e('overtake', r, { n: r.place }); } r.pl = r.place; }
      const lead = max(...this.R.filter(r => !r.finish).map(r => r.s), -99), late = this.mode !== 'endless' && lead > this.T.len * .8;
      for (const h of this.haps) { if (!h.soon && t > h.t - 1.7 && !late) { h.soon = 1; this.e('hapsoon', null, { k: h.k }); } if (!h.on && t >= h.t && h.soon) { h.on = 1; this.hap = h; this.hapStart(h); this.e('hap', null, { k: h.k }); } }
      const h = this.hap; if (!h) return; if (h.k === 'moon') this.g = .5; if (h.k === 'strays') this.stray(h, lead);
      if (t >= h.end) { this.hap = null; this.g = this.g0; this.e('hapend', null, { k: h.k }); }
    },
    hapStart(h) {
      const n = this.R.length; for (const r of this.R) { if (r.pup || r.finish) continue; if (h.k === 'gifts') { if (!r.item && !(r.spinT > 0)) r.spinT = .9 + r.id * .07; } else if (h.k === 'rush') this.shift(r, 2); else if (h.k === 'flip' && r.place > n / 2) { r.energy = C.SEG; boost(r, 3, 1.30); r.sleep = r.slow = 0; this.e('flip', r); } }
      if (h.k === 'strays') { h.n = 0; h.r = TT.rng(h.seed); h.base = null; }
    },
    /* pumpkins that have come loose roll down the road towards everybody */
    stray(h, lead) { const t = this.t, w = 1.15; while (h.n < 6 && t > h.t + h.n * w) { const x = h.r.r(-.8, .8), v = -h.r.r(5, 8), s = lead + 40 + h.n; h.n++; if (s < this.T.len * .97 && lead > -9) this.shots.push({ id: 8e6 + h.i * 100 + h.n, k: 'stray', s, x: x * (this.T.val(this.T.hw, s) - .7), y: 0, by: -1, t: 0, v, life: 9 }); } },
    flyStray(q, dt) { q.s += q.v * dt; const T = this.T, hw = T.val(T.hw, q.s) - .5; q.x = clamp(q.x, -hw, hw); for (const r of this.R) if (!r.pup && !r.finish && !(r.splash > 0) && !(r.veil > 0) && !(r.rocket > 0) && !(r.leap > 0) && r.y < 1 && abs(r.s - q.s) < .95 && abs(r.x - q.x) < .92 && r.safe <= 0) { q.dead = 1; this.e('shotgone', null, { id: q.id, k: 'pumpkin', s: q.s, x: q.x, hit: 1 }); if (r.dashT > 0 || r.hot > 0 || r.big > 0 || (r.sk > 0 && r.K === 'chomp')) { this.gain(r, .3); this.push(r, .2); } else this.knock(r, 'crash', { kind: 'pumpkin', vx: Math.sign(r.x - q.x || 1) * 3 }); break; } return true; },
    /* the big mouth of the crocodile */
    chomp(r) { const n = this.clear(r, r.s + .2, r.s + 4.4, 2, r.x); if (n) { this.gain(r, .22 * n); boost(r, .7, 1.40); this.push(r, .08); this.e('chomp', r, { n }); } },
  });
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/25-far.js ==== */
/* Runners who are played on another phone. Their phone decides everything about them and sends where they are about 15 times a second;
   here they run on by themselves in between and are drawn towards what comes in. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, damp } = TT, exp = Math.exp, abs = Math.abs, round = Math.round, G = TT.RULES.G, ON = ['road', 'edge', 'mud', 'water', 'ice'];
  /* what else can be seen of a runner. Times in seconds, they run down on both sides */
  const FL = ['tum', 'spin', 'dashT', 'boost', 'pad', 'hot', 'big', 'shield', 'sleep', 'chicks', 'flat', 'mudT', 'splash', 'safe', 'spinT', 'slip', 'stain', 'leap', 'veil', 'pull', 'tug', 'bees', 'sticky', 'drum', 'sk', 'warm', 'magnet', 'rocket', 'mirror', 'wet', 'peas', 'hold', 'dr'], KEEP = { slip: 1, stain: 1, hold: 1, peas: 1, dr: 1 };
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
    for (const k of FL) if (!KEEP[k] && r[k] > 0) r[k] = Math.max(0, r[k] - dt); if (r.trick) r.trT = (r.trT || 0) + dt; const p = r.net; if (!p) return; const age = race.t - p.t, d = clamp(age, 0, .45); if (age > 1.1) { p.sd = damp(p.sd, 0, 1.6, dt); p.xd = damp(p.xd, 0, 4, dt); p.s = r.s; p.x = r.x; p.t = race.t - 1.1; }
    r.v = damp(r.v, p.sd, 12, dt); r.s += p.sd * dt; r.s += (p.s + p.sd * d - r.s) * (1 - exp(-7 * dt)); r.x += p.xd * dt; r.x += (p.x + p.xd * d - r.x) * (1 - exp(-9 * dt)); r.vx = p.xd;
    if (p.air) { const y = p.y + p.vy * d - G * .5 * d * d; r.y = damp(r.y, Math.max(0, y), 24, dt); r.vy = p.vy - G * d; r.air = r.y > .03 ? 1 : 0; if (y <= 0 && r.y < .03) { r.y = 0; r.air = 0; } } else { r.y = damp(r.y, p.y, 26, dt); if (r.y < .02) r.y = 0; r.air = 0; r.vy = 0; } r.ramp = p.ramp; r.st = damp(r.st, p.st, 14, dt); r.th = damp(r.th, clamp(Math.atan2(r.vx, Math.max(r.v, 4)), -.7, .7), 12, dt); r.top = Math.max(r.top, r.v);
  };
  TT.FARFIELDS = FL;
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/30-bot.js ==== */
/* The other runners' heads: look ahead, pick a lane, jump, dash, use items. level 0 easy, 1 usual, 2 strong, 3 very strong, 4 hardly ever wrong.
   `human` makes one that reacts late and tilts clumsily: a stand-in for a person in tests. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp } = TT, abs = Math.abs;
  const LV = [{ see: 13, every: .34, slip: .16, k: .55, jump: .80, pace: .905, greed: .5, dash: .3 }, { see: 17, every: .24, slip: .07, k: .75, jump: .93, pace: .935, greed: .75, dash: .5 }, { see: 21, every: .16, slip: .02, k: 1, jump: .985, pace: .966, greed: .9, dash: .75 }, { see: 23, every: .13, slip: .008, k: 1, jump: .993, pace: .992, greed: 1, dash: .95 }, { see: 25, every: .10, slip: .002, k: 1, jump: .998, pace: 1.016, greed: 1.1, dash: 1.2 }];
  class Bot {
    constructor(level, seed, o) { this.L = Object.assign({}, LV[level], o || {}); this.level = level; this.r = TT.rng(seed || 1); this.t = 0; this.tx = 0; this.pace = this.L.pace; this.mood = this.r.r(-.012, .012); this.jt = 0; this.it = 0; this.lag = []; this.bias = this.r.r(-.8, .8); this.fool = [.9, .7, .45, .25, .1][level] > this.r() ? 1 : 0; }
    /* how bad is it to be at x over the next stretch */
    cost(R, r, x, from) {
      const T = R.T, v = Math.max(r.v, 9), see = this.L.see; let c = abs(x - r.x) * .10 + abs(x) * .05 + abs(x - this.bias) * .03; const hw = T.val(T.hw, r.s + 6); if (abs(x) > hw - .5) c += (abs(x) - hw + .5) * 6 + 1; const k = T.val(T.kap, r.s + 12); c -= clamp(k * x, -.1, .1) * 5; const B = T.BIN, b0 = Math.floor((r.s - T.s0) / B), b1 = Math.floor((r.s + see - T.s0) / B); let low = 0;
      for (let b = b0; b <= b1; b++) for (const o of T.bins[b] || []) {
        const d0 = o.s - r.s; if (d0 < -1 && !o.mv) continue; if (o._b === this.q) continue; o._b = this.q; if (R.gone.size && R.isGone(o)) continue; const K = TT.KINDS[o.kind], cl = K.cls; let s = o.s, X = o.x; if (o.mv) { const eta = Math.max(0, (o.mv.k === 's' ? (o.cs === undefined ? d0 : o.cs - r.s) / (v + 2 * o.mv.a / o.mv.T) : d0 / v)); T.at(o, R.t + eta); if (o.on === 0) continue; s = o.cs; X = o.cx; if (o.mv.k === 's') s = r.s + eta * v; } const d = s - r.s; if (d < -.8 || d > see) continue; const reach = d < 3.5 ? lerp(r.x, x, clamp(d / 3.5, 0, 1)) : x, gap = abs(X - reach) - o.hw - .30, near = 1 / (1 + d * .09);
        if (cl === 'hard') { if (K.low) { low = 1; if (gap < 0) c += .6 * near; } else if (gap < .32) c += (gap < 0 ? 9 : 3.2) * near; } else if (cl === 'soft') { if (gap < .1) c += 3 * near; } else if (cl === 'light') { if (gap < 0) c += .9 * near; } else if (cl === 'area') { const a = K.area; if (gap < 0) c += (a === 'boost' ? -3.2 * this.L.greed : a === 'belt' || a === 'wind' ? 0 : a === 'mud' ? (r.P === 'mud' ? -2 : 2.6) : a === 'ice' ? (r.P === 'calm' ? 0 : r.P === 'skate' ? -1.5 : 1) : r.P === 'swim' ? -1.8 : r.P === 'calm' ? -.5 : 1.5) * near; } else if (cl === 'pick') { if (gap < .25) c -= (o.kind === 'box' ? (r.item ? .1 : 1.5) : o.kind === 'big' ? 1.6 : .42) * this.L.greed * near; } else if (cl === 'ramp' || cl === 'ring') { if (gap < -.2) c -= .8 * near; } else if (cl === 'fling') { if (gap < -.3) c -= (o.kind === 'cannon' ? 5 : 1.6) * near; else if (gap < .1) c += .6 * near; } else if (cl === 'spin') { if (abs(x - o.x) < .95) c += 7 * near; else if (abs(x - o.x) > 3.5) c -= .8 * near; }
      }
      for (const q of R.shots) if (q.k === 'stray') { const d = q.s - r.s; if (d > 0 && d < see * 1.7 && abs(q.x - x) < 1.3) c += 7 / (1 + d * .06); } else if (q.k === 'soap' || (q.k === 'honey' && !q['h' + r.id])) { const d = q.s - r.s; if (d > 0 && d < see * .7 && abs(q.x - x) < (q.k === 'soap' ? 1.1 : 2.5)) c += 4 / (1 + d * .1); }
      for (const q of R.shots) if (q.by !== r.id && (q.k === 'fake' || q.k === 'brick' || q.k === 'puddle' || q.k === 'icepatch') && !(q.k === 'fake' && this.fool > .5)) { const d = q.s - r.s; if (d > 0 && d < see * .7 && abs(q.x - x) < (q.k === 'puddle' ? 1.5 : 1.15)) c += (q.k === 'puddle' || q.k === 'icepatch' ? 1.2 : 4.5) / (1 + d * .1); } else if (q.k === 'pad') { const d = q.s - r.s; if (d > 1 && d < see && abs(q.x - x) < 1) c -= 2 / (1 + d * .1); }
      if (R.crown) { const q = R.crown.by < 0 ? R.crown : R.R[R.crown.by], d = q.s - r.s; if (q !== r && d > -1 && d < 16) c += Math.min(4, abs(q.x - x)) * .9; }
      for (const q of R.R) if (q !== r) { const d = q.s - r.s; if (q.sk > 0 && (q.K === 'spikes' || q.K === 'rollup') && abs(d) < 5 && abs(q.x - x) < 1.2) c += 2.4; if (d > .3 && d < 4 && abs(q.x - x) < .7) c += q.v < r.v - 1 ? 1 : -.12 * this.L.greed; if (q.big > 0 && abs(d) < 5 && abs(q.x - x) < 1.6) c += 2; } return c;
    }
    think(R, r, dt) {
      const L = this.L, T = R.T, I = r.inp; this.t -= dt; this.jt -= dt; if (r.finish) { I.steer = 0; return; }
      if (this.t <= 0) {
        this.t = L.every * this.r.r(.75, 1.3); const hw = T.val(T.hw, r.s + 6) - .55, N = 11; let best = 1e9, bx = r.x; for (let i = 0; i < N; i++) { const x = lerp(-hw, hw, i / (N - 1)); this.q = Bot.q = (Bot.q || 0) + 1; let c = this.cost(R, r, x); if (c < best) { best = c; bx = x; } } this.q = Bot.q = Bot.q + 1; const here = this.cost(R, r, clamp(this.tx, -hw, hw)); if (here < best + .35) bx = clamp(this.tx, -hw, hw); if (this.r() < L.slip) bx = clamp(bx + this.r.r(-2.4, 2.4), -hw, hw); this.tx = bx; this.items(R, r);
      }
      const kap = T.val(T.kap, r.s + 2), drift = kap * r.v * r.v * .30, want = clamp((this.tx - r.x) * 3.2, -6.2, 6.2) + drift; let st = clamp(want / (Math.max(r.v, 5) * .53), -1, 1); I.steer = st;
      /* jump over low things and streams */
      if (!r.air && this.jt <= 0 && r.tum <= 0) { const look = .22 * r.v + .5; for (const o of T.near(r.s + look)) { const K = TT.KINDS[o.kind]; if (!(K.low || o.kind === 'gap' || K.cls === 'spin')) continue; const d = o.s - o.hl - r.s; if (d > .2 && d < look && abs(o.x - r.x - r.vx * .15) < o.hw + .4 && !R.isGone(o)) { this.jt = .5; if (this.r() < L.jump) I.jump = 1; break; } } }
      else if (r.air && r.ramp && !r.trick && r.vy < 5 && this.r() < dt * [1, 2.4, 6, 8, 9][this.level]) I.jump = 1; else if (r.air && r.sk > 0 && r.K === 'leaps' && r.y < 1.1 && r.vy < 0 && !(r.lj > R.t - .4) && this.r() < dt * 9) I.jump = 1;
      /* dash when there is strength and a clear way, or to break through */
      if (r.energy >= 1 && !(r.dashT > 0) && r.tum <= 0 && !r.air && this.r() < dt * L.dash * (r.bees > 0 ? 2.4 : r.energy > 2.2 ? 1.6 : .45)) { const k = abs(T.val(T.kap, r.s + 10)); if (k < .03 && r.on !== 'mud') I.dash = 1; }
      /* keeps the field together a little */
      const me = R.lead || null; let p = L.pace + this.mood; if (me && me !== r) { const d = r.s - me.s; p *= d > 0 ? 1 - Math.min(.09, Math.max(0, d - 6) * .0035) : 1 + Math.min([.05, .06, .05, .05, .04][this.level], Math.max(0, -d - 8) * .0025); } this.pace = p; if (r.pow >= 1 && R.skills && (this.kt = (this.kt === undefined ? this.r.r(.3, [6, 4, 2.4, 1.4, .8][this.level]) : this.kt) - dt) <= 0) { if (this.skillNow(R, r)) { I.skill = 1; this.kt = undefined; } else this.kt = .35; } if (R.rule === 'snack') this.L.greed = [1.0, 1.5, 2.0, 2.5, 3][this.level];
    }
    /* is this a good moment for the skill */
    skillNow(R, r) {
      if (r.tum > 0 || r.splash > 0) return false; const k = r.K, near = (a, b) => R.R.some(q => q !== r && !q.finish && q.s - r.s > a && q.s - r.s < b), kap = abs(R.T.val(R.T.kap, r.s + 12));
      if (k === 'boo' || k === 'roar') return near(1, 20); if (k === 'steal') return !r.item && near(-6, 50); if (k === 'steam') return near(-15, 15) || r.energy < 1; if (k === 'wallow' || k === 'icepath') return r.place < R.R.length && near(-25, 0); if (k === 'gale' || k === 'surf' || k === 'lane') return kap < .03 && !r.air; if (k === 'spikes' || k === 'fleece') return near(-5, 7); if (k === 'chomp') return this.wall(R, r) || r.pow === 1 && this.r() < .3; if (k === 'moon' || k === 'rollup' || k === 'glide') return this.wall(R, r) || near(0, 30); return true;
    }
    /* is there something hard close in front? */
    wall(R, r) { for (let s = r.s + 5; s < r.s + 13; s += 2) for (const o of R.T.near(s)) if (TT.KINDS[o.kind].cls === 'hard' && abs(o.x - r.x) < o.hw + .8 && !R.isGone(o)) return true; return false; }
    items(R, r) {
      const k = r.item; if (!k || r.spinT > 0) return; const held = R.t - (r.itemAt || 0); if (held < [2.2, 1.2, .7, .5, .35][this.level]) return; let go = false, ahead = null, behind = null; for (const q of R.R) if (q !== r && !q.finish) { const d = q.s - r.s; if (d > 0 && (!ahead || d < ahead)) ahead = d; if (d < 0 && (!behind || -d < behind)) behind = -d; }
      if (k === 'chili') go = r.tum <= 0 && abs(R.T.val(R.T.kap, r.s + 12)) < .035; else if (k === 'bubble') go = held > 1.5; else if (k === 'mudball') go = ahead !== null && ahead > 2 && ahead < 30; else if (k === 'soap') go = behind !== null && behind < 11; else if (k === 'pumpkin') go = ahead !== null && ahead < 24; else if (k === 'grow') go = true; else if (k === 'nap') go = r.place > 1; else if (k === 'chicks') go = true;
      else if (k === 'spring') go = held > 3 || this.wall(R, r); else if (k === 'ghost') go = held > 3.5 || this.wall(R, r); else if (k === 'lasso') go = ahead !== null && ahead > 4 && ahead < 38; else if (k === 'hat') go = ahead !== null && ahead > 5 && ahead < 43; else if (k === 'bees') go = r.place > 1; else if (k === 'drum') go = (ahead !== null && ahead < 7) || (behind !== null && behind < 5) || this.wall(R, r); else if (k === 'milk') go = r.energy < 1.3; else if (k === 'honey' || k === 'fake' || k === 'blocks') go = behind !== null && behind < 14 && behind > 2; else if (k === 'magnet') go = held > 1; else if (k === 'rocket') go = true; else if (k === 'mirror') go = held > 1.2 || r.place === 1; else if (k === 'cloud') go = true; else if (k === 'peas') go = ahead !== null && ahead < 22; else if (k === 'frisbee') go = ahead !== null && ahead < 26;
      if (!go && held > 14) go = true; if (go && this.r() < .5) r.inp.item = 1;
    }
  }
  TT.Bot = Bot;
  /* a person: sees less far, answers late, tilts with a wobble, sometimes misses a jump */
  class Human extends Bot {
    constructor(skill, seed) { const k = clamp(skill, 0, 1); super(1, seed, { see: lerp(9, 17, k), every: lerp(.42, .2, k), slip: lerp(.14, .03, k), jump: lerp(.72, .96, k), greed: lerp(.7, 1, k), pace: 1, dash: lerp(.25, .8, k) }); this.skill = k; this.delay = lerp(.26, .13, k); this.wob = lerp(.26, .10, k); this.w = 0; this.start = this.r() < lerp(.1, .6, k) ? 1 : 0; }
    think(R, r, dt) { super.think(R, r, dt); this.pace = 1; this.w = TT.damp(this.w, this.r.r(-1, 1) * this.wob * 3, 3, dt); this.lag.push([R.t, r.inp.steer]); while (this.lag.length > 1 && this.lag[1][0] < R.t - this.delay) this.lag.shift(); this.sm = TT.damp(this.sm || 0, this.lag[0][1] + this.w, 11, dt); r.inp.steer = clamp(this.sm, -1, 1); }
  }
  TT.Human = Human;
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/40-tracks.js ==== */
/* The tracks: three in every cup and one special one with the fairground machines. path = [length, turn in degrees (right +), climb, width], plan = the scenes that lie on it (see 15-plan.js).
   Every track has one thing that it is remembered for. */
(function (g) {
  'use strict';
  const TT = g.TT, B = ['boxes', 4];
  TT.CUPS = [{ id: 'farm', zh: '农场杯', en: 'Farm Cup' }, { id: 'beach', zh: '海风杯', en: 'Sea Breeze Cup' }, { id: 'snow', zh: '雪铃杯', en: 'Snow Bell Cup' }, { id: 'town', zh: '桃花杯', en: 'Peach Blossom Cup' }, { id: 'forest', zh: '红叶杯', en: 'Maple Cup' }];
  TT.TRACKS = [
    /* ---- farm ---- */
    { id: 'farm1', world: 'farm', zh: '谷仓小路', en: 'Barn Lane', seed: 11, d: .10, width: 9.4,
      path: [[90], [90, 48, 2], [60, 0, 1], [90, -62, -2], [70], [80, 40, -2], [60, 0, 3], [90, -44, 0], [70, 30, -2], [80]],
      plan: [['snacks', 7], ['gate', 1], ['snacks', 6, 'wave'], B, ['slalom', 3], ['boost'], ['walkers', 4], ['field', 28, ['pot', 'bush', 'rock', 'pot']], B, ['log', 1], ['ramp'], ['snacks', 8, 'pair'], ['slalom', 3], B, ['mud', 2], ['gate', 1], ['big'], ['ramp', 'mud'], B, ['field', 28, ['bush', 'pot', 'rock']], ['boost', 2]] },
    { id: 'farm2', world: 'farm', zh: '花田弯道', en: 'Tulip Bends', seed: 23, d: .34, width: 8.8,
      path: [[70], [80, 70, 2], [40], [90, -95, 0], [60, 20, 3], [70, 80, -3], [50], [100, -110, 0], [60, 0, -2], [80, 74, 2], [60, -40], [70]],
      plan: [['snacks', 6, 'wave'], ['slalom', 4], B, ['log', 1], ['field', 32], ['boost'], ['walkers', 5], ['gate', 2], B, ['rollers', 3], ['snacks', 8, 'wave'], ['split'], ['mud', 3], B, ['ramp', 'gap'], ['half'], ['field', 30], ['swings', 2], B, ['slalom', 4], ['boost', 2]] },
    { id: 'farm3', world: 'farm', zh: '风车大坡', en: 'Windmill Hill', seed: 37, d: .58, width: 8.4,
      path: [[60], [80, 40, 7], [60, -30, 6], [70, 60, 0], [70, 0, -7], [90, -90, -4], [50, 0, 5], [80, 85, 5], [60, 0, -6], [90, -70, -3], [70, 50, 2], [70, 0, -2]],
      plan: [['gate', 1], ['slalom', 4], B, ['rollers', 3], ['log', 2], ['snacks', 8, 'wave'], ['boost', 2], ['ramp', 'gap'], ['crossers', 3], B, ['field', 36], ['gap', 1], ['swings', 2], ['split'], B, ['walkers', 5], ['rollers', 3], ['big'], ['half'], ['gate', 2], B, ['ramp', 'mud'], ['slalom', 5], ['boost']] },
    /* ---- beach ---- */
    { id: 'beach1', world: 'beach', zh: '沙滩早晨', en: 'Morning Sands', seed: 41, d: .20, width: 9.6,
      path: [[90], [110, 40, 0], [60], [100, -55, 1], [70, 0, 0], [110, 50, -1], [70], [110, -48, 0], [90]],
      plan: [['snacks', 8, 'wave'], ['field', 28, ['pot', 'pot', 'bush', 'rock']], B, ['water', 2], ['slalom', 3], ['walkers', 4], ['boost'], ['log', 1], B, ['ramp', 'water'], ['snacks', 8, 'pair'], ['crossers', 2], ['gate', 1], B, ['field', 30, ['rock', 'pot', 'bush', 'block']], ['big'], ['ramp'], ['walkers', 5], B, ['slalom', 4], ['boost', 2]] },
    { id: 'beach2', world: 'beach', zh: '椰林栈道', en: 'Palm Boardwalk', seed: 53, d: .42, width: 8.4,
      path: [[60], [80, 80, 2], [50], [80, -80, 0], [40, 0, 3], [80, 90, 0], [50, 0, -3], [90, -100, 0], [60, 30], [80, 70, -2], [70, -60], [70]],
      plan: [['slalom', 4], ['snacks', 7, 'wave'], B, ['gate', 2], ['gap', 1], ['swings', 2], ['boost'], ['field', 32], B, ['log', 2], ['ramp', 'gap'], ['split'], ['crossers', 3], B, ['mud', 3], ['walkers', 5], ['half'], ['snacks', 8, 'pair'], B, ['gap', 2], ['slalom', 5], ['boost', 2]] },
    { id: 'beach3', world: 'beach', zh: '浪花湾', en: 'Breaker Bay', seed: 61, d: .62, width: 8.2,
      path: [[60], [90, -70, 4], [60, 40, 4], [90, 110, 0], [60, 0, -6], [90, -90, -2], [60, 60], [80, -50, 5], [80, 90, 0], [70, 0, -5], [80, -60], [60]],
      plan: [['field', 30], B, ['rollers', 3], ['ramp', 'gap'], ['gate', 2], ['water', 3], ['boost'], ['crossers', 3], B, ['slalom', 5], ['gap', 2], ['swings', 3], ['snacks', 8, 'wave'], ['split'], B, ['rollers', 3], ['half'], ['big'], ['log', 2], ['field', 34], B, ['ramp', 'water'], ['gate', 2], ['boost', 2]] },
    /* ---- snow ---- */
    { id: 'snow1', world: 'snow', zh: '雪松林', en: 'Snowy Pines', seed: 71, d: .26, width: 9.2,
      path: [[80], [90, 55, 3], [60, 0, 2], [90, -65, 0], [60, 0, -4], [100, 70, -1], [60], [90, -60, 2], [60, 30, -2], [90]],
      plan: [['snacks', 7], ['gate', 1], ['slalom', 3], B, ['ice', 2], ['walkers', 4], ['log', 1], ['boost'], ['field', 30, ['bush', 'rock', 'pot', 'bush']], B, ['ramp'], ['snacks', 8, 'wave'], ['crossers', 2], ['slalom', 4], B, ['ice', 2], ['big'], ['ramp', 'mud'], ['walkers', 5], B, ['gate', 2], ['boost', 2]] },
    { id: 'snow2', world: 'snow', zh: '冰湖边', en: 'Frozen Lake', seed: 83, d: .48, width: 9.0,
      path: [[60], [110, 100, 0], [50], [110, -110, 0], [60, 0, 2], [90, 80, -2], [60, -30], [100, 100, 0], [50], [80, -70, 2], [70, 0, -2]],
      plan: [['ice', 3], ['snacks', 7, 'wave'], B, ['slalom', 4], ['rollers', 3], ['ice', 3], ['log', 1], ['boost'], B, ['field', 32], ['gap', 1], ['swings', 2], ['ice', 3], ['ramp', 'gap'], B, ['walkers', 6], ['split'], ['crossers', 3], ['ice', 3], B, ['half'], ['field', 30], ['boost', 2]] },
    { id: 'snow3', world: 'snow', zh: '灯火小镇', en: 'Village Lights', seed: 97, d: .68, width: 8.0,
      path: [[60], [70, -60, 5], [50, 0, 4], [80, 95, 0], [50, 0, -5], [80, -95, -3], [60, 40, 4], [80, 80, 3], [60, 0, -7], [90, -100, 0], [70, 60, -1], [70]],
      plan: [['gate', 2], ['slalom', 5], B, ['swings', 3], ['log', 2], ['boost'], ['rollers', 3], ['ramp', 'gap'], B, ['crossers', 3], ['ice', 3], ['field', 36], ['split'], ['gap', 2], B, ['half'], ['walkers', 6], ['big'], ['rollers', 3], ['slalom', 5], B, ['ramp', 'mud'], ['gate', 2], ['boost', 2]] },
    /* ---- town by the water ---- */
    { id: 'town1', world: 'town', zh: '石桥流水', en: 'Stone Bridges', seed: 103, d: .32, width: 8.8,
      path: [[70], [80, 60, 0], [40, 0, 4], [40, 0, -4], [90, -80, 0], [60], [80, 70, 0], [40, 0, 4], [40, 0, -4], [90, -70, 0], [60, 40], [80]],
      plan: [['snacks', 7, 'wave'], ['gate', 1], ['walkers', 5], B, ['gap', 1], ['slalom', 4], ['boost'], ['field', 30, ['pot', 'rock', 'pot', 'bush']], ['gap', 1], B, ['log', 1], ['ramp', 'gap'], ['snacks', 8, 'pair'], ['swings', 2], ['water', 2], B, ['slalom', 4], ['big'], ['crossers', 2], ['gap', 2], B, ['walkers', 5], ['boost', 2]] },
    { id: 'town2', world: 'town', zh: '桃花巷', en: 'Peach Alley', seed: 113, d: .54, width: 7.8,
      path: [[60], [60, 85, 0], [40], [60, -85, 1], [50, 0, 2], [70, -80, 0], [40, 0, -3], [70, 95, 0], [50], [60, -70, 2], [60, 75, -2], [50, 0], [60, -60], [70]],
      plan: [['slalom', 4], ['walkers', 5], B, ['gate', 2], ['half'], ['snacks', 8, 'wave'], ['swings', 3], ['boost'], ['gap', 1], B, ['field', 34], ['split'], ['log', 2], ['crossers', 3], B, ['ramp', 'gap'], ['mud', 2], ['gate', 2], ['big'], ['slalom', 5], B, ['swings', 2], ['half'], ['boost', 2]] },
    { id: 'town3', world: 'town', zh: '灯会之夜', en: 'Lantern Night', seed: 127, d: .74, width: 7.8, night: 1,
      path: [[60], [70, -80, 3], [40, 0, 4], [40, 0, -4], [70, 90, 0], [50, 0, 2], [80, -100, 0], [50, 0, -4], [80, 80, 2], [40, 0, 4], [40, 0, -5], [80, -80, 0], [60, 60], [70]],
      plan: [['swings', 2], ['slalom', 5], B, ['rollers', 3], ['gate', 2], ['gap', 2], ['boost'], ['crossers', 3], ['field', 36], B, ['ramp', 'gap'], ['half'], ['split'], ['snacks', 8, 'wave'], ['swings', 3], B, ['rollers', 3], ['log', 2], ['walkers', 6], ['big'], ['gate', 2], ['slalom', 5], B, ['ramp', 'water'], ['gap', 1], ['boost', 2]] },
    /* ---- forest ---- */
    { id: 'forest1', world: 'forest', zh: '落叶小径', en: 'Leafy Path', seed: 211, d: .24, width: 9.2,
      path: [[80], [90, 58, 2], [60, 0, 3], [90, -70, 0], [60, 0, -3], [90, 64, -2], [60], [90, -56, 2], [70, 30, -2], [80]],
      plan: [['snacks', 7, 'wave'], ['gate', 1], B, ['hoops', 'ramp'], ['slalom', 3], ['drops', 22], ['boost'], ['walkers', 4], B, ['tramp', 2], ['field', 28, ['bush', 'pot', 'rock', 'bush']], ['snacks', 8, 'pair'], ['log', 1], B, ['spinners', 1], ['big'], ['ramp', 'mud'], ['slalom', 4], ['boost', 2]] },
    { id: 'forest2', world: 'forest', zh: '蘑菇谷', en: 'Mushroom Hollow', seed: 223, d: .46, width: 8.6,
      path: [[60], [80, -84, -4], [50, 0, -4], [90, 96, 0], [50, 0, 3], [80, -70, 4], [60, 40], [90, -96, 0], [60, 0, 3], [80, 78, -2], [60]],
      plan: [['slalom', 4], ['tramp', 2], B, ['drops', 28], ['boost'], ['gap', 1], ['doors', 1], ['snacks', 8, 'wave'], B, ['cannon'], ['rollers', 3], ['hoops', 'tramp'], ['split'], B, ['field', 32], ['spinners', 2], ['big'], ['half'], ['mud', 3], B, ['ramp', 'gap'], ['boost', 2]] },
    { id: 'forest3', world: 'forest', zh: '萤火之夜', en: 'Firefly Night', seed: 239, d: .68, width: 8.2, night: 1,
      path: [[60], [80, 92, 3], [50, 0, 5], [80, -100, 0], [50, 0, -6], [90, 88, -2], [50, -30], [80, -90, 4], [60, 0, -4], [90, 104, 0], [60, -40], [60]],
      plan: [['field', 30], B, ['spinners', 2], ['drops', 30], ['gap', 2], ['boost'], ['doors', 2], ['swings', 2], B, ['hoops', 'ramp'], ['crossers', 3], ['tramp', 2], ['snacks', 8, 'wave'], ['slalom', 5], B, ['cannon'], ['half'], ['fans', 1], ['log', 2], ['big'], B, ['rollers', 3], ['ramp', 'gap'], ['gate', 2], ['boost', 2]] },
    /* ---- the special ones ---- */
    { id: 'farm4', world: 'farm', sp: 1, zh: '农场嘉年华', en: 'Barnyard Carnival', seed: 307, d: .44, width: 9.0,
      path: [[70], [90, -72, 2], [50, 0, 4], [80, 90, 0], [50, 0, -5], [90, -80, 2], [60, 30], [100, 84, -2], [60, 0, 2], [80, -60, -3], [70]],
      plan: [['snacks', 7, 'wave'], ['tramp', 2], B, ['belts', 2], ['hoops', 'tramp'], ['spinners', 1], ['boost'], ['fans', 1], B, ['cannon'], ['doors', 1], ['snacks', 8, 'pair'], ['spinners', 2], B, ['drops', 26], ['hoops', 'ramp'], ['tramp', 2], ['big'], B, ['belts', 2], ['doors', 1], ['boost', 2]] },
    { id: 'beach4', world: 'beach', sp: 1, zh: '海边游乐场', en: 'Seaside Fair', seed: 311, d: .50, width: 9.0,
      path: [[60], [90, 84, 0], [60, 0, 2], [90, -94, 0], [60, 0, -2], [80, 70, 3], [60, -30], [90, 90, -3], [50], [90, -86, 2], [70]],
      plan: [['fans', 1], ['snacks', 7, 'wave'], B, ['hoops', 'ramp'], ['spinners', 2], ['water', 2], ['cannon'], B, ['belts', 3], ['tramp', 2], ['boost'], ['doors', 2], ['crossers', 3], B, ['drops', 26], ['hoops', 'tramp'], ['big'], ['fans', 1], B, ['spinners', 1], ['ramp', 'water'], ['boost', 2]] },
    { id: 'snow4', world: 'snow', sp: 1, zh: '冰雪大马戏', en: 'Snow Circus', seed: 331, d: .56, width: 9.0,
      path: [[60], [90, -86, 3], [60, 0, 5], [80, 92, 0], [60, 0, -6], [90, -90, -2], [50, 30], [90, 80, 3], [60, 0, -3], [80, -74], [60]],
      plan: [['ice', 2], ['tramp', 2], B, ['doors', 1], ['hoops', 'ramp'], ['ice', 3], ['spinners', 1], ['boost'], B, ['cannon'], ['rollers', 3], ['belts', 2], ['snacks', 8, 'wave'], ['tramp', 2], B, ['spinners', 2], ['drops', 24], ['big'], ['doors', 2], B, ['hoops', 'tramp'], ['ramp', 'gap'], ['boost', 2]] },
    { id: 'town4', world: 'town', sp: 1, zh: '庙会大冒险', en: 'Temple Fair', seed: 347, d: .64, width: 8.6, night: 1,
      path: [[60], [80, 88, 2], [50, 0, 4], [80, -96, 0], [50, 0, -5], [90, 86, 3], [50, -36], [80, -88, -2], [60, 0, 3], [90, 90, -2], [60]],
      plan: [['spinners', 1], ['hoops', 'tramp'], B, ['belts', 2], ['swings', 2], ['doors', 2], ['boost'], ['cannon'], B, ['fans', 2], ['tramp', 2], ['gap', 1], ['spinners', 2], ['snacks', 8, 'wave'], B, ['drops', 28], ['hoops', 'ramp'], ['crossers', 3], ['big'], B, ['doors', 1], ['belts', 2], ['ramp', 'gap'], ['boost', 2]] },
    { id: 'forest4', world: 'forest', sp: 1, zh: '丰收游园会', en: 'Harvest Fair', seed: 359, d: .60, width: 9.0,
      path: [[60], [90, 82, 3], [50, 0, 4], [80, -90, 0], [60, 0, -5], [90, 94, 2], [50, -30], [90, -84, -2], [60, 0, 2], [80, 70, -4], [70]],
      plan: [['drops', 26], ['hoops', 'tramp'], B, ['spinners', 2], ['snacks', 8, 'wave'], ['fans', 1], ['boost'], ['cannon'], B, ['belts', 2], ['doors', 2], ['tramp', 2], ['walkers', 4], B, ['hoops', 'ramp'], ['rollers', 3], ['big'], ['spinners', 1], B, ['belts', 3], ['drops', 24], ['ramp', 'mud'], ['boost', 2]] },
  ];
  TT.track = id => TT.TRACKS.find(t => t.id === id);
  /* a quiet piece of road for the lobby */
  TT.stage = (world, yaw0) => new TT.Track({ id: 'stage', world, seed: 5, yaw0: yaw0 || 0, width: 8.2, path: [[50, 0, 0], [70, 40, 1], [90, -36, 2]] }).done();
  /* one long track that gets harder and harder, for the endless run. n = how long */
  TT.endlessTrack = function (world, seed, n) {
    n = n || 4200; const r = TT.rng(seed), path = [[70, 0, 0]]; let L = 70, lift = 0; while (L < n) { const l = r.i(5, 10) * 10, t = r() < .3 ? 0 : r.sign() * r.r(25, 95) * l / 80, c = r() < .45 ? 0 : TT.clamp(r.r(-6, 6) - lift * .4, -7, 7); path.push([l, t, c]); lift += c; L += l; } path.push([80]);
    const def = { id: 'endless', world, seed, path, width: 8.8 }, T = new TT.Track(def), next = TT.endlessPlan(seed * 3 + 1), c = { T, r, d: 0, s: 34, k: 0, hw: s => T.val(T.hw, s) }; let i = 0; while (c.s < T.len - 90) { const p = next(); c.k = r.r(0, 6); c.d = TT.clamp(.08 + c.s / 2600, 0, 1); c.s += TT.SCENES[p[0]](c, ...p.slice(1)) + TT.lerp(13, 7, c.d); if (++i % 5 === 4) { c.s += TT.SCENES.boxes(c, 4) + 6; } } T.things = T.things.filter(t => t.s < T.len - 20); return T.done();
  };
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/core/50-flat.js ==== */
/* The straight track: one flat lane that comes towards you, faster and faster. No drawing here.
   Metres: x -3.3 (left wall) .. 3.3 (right wall), s = way along the lane. step(dt) moves everything on; what happened is left in ev. */
(function (g) {
  'use strict';
  const TT = g.TT, { clamp, lerp, damp } = TT, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  const F = TT.FLAT = { W: 3.3, R: .40, V0: [4.6, 5.8, 7.2], TOP: [11, 12.2, 13.6], ZONE: 220, ZONES: 6, AIR: .62, STAR: 5, NEED: 24, HEARTS: 3, UPS: ['shield', 'magnet', 'slow', 'tiny', 'x2', 'heart'] };
  /* kinds of things: low = one can hop over it, soft = no harm */
  const LOW = { log: 1, pit: 1, low: 1, belt: 1 }, SOFT = { snack: 1, up: 1, belt: 1, pad: 1 };
  TT.FLATK = { wall: 'a wall', rock: 'a round thing', slider: 'moves from side to side', arm: 'turns', ball: 'rolls towards you', pit: 'a hole', log: 'across the lane, hop', gate: 'on and off', jaws: 'opens and shuts', low: 'a low block', belt: 'pushes to one side', pad: 'faster' };
  class Flat {
    constructor(o) {
      o = o || {}; this.seed = o.seed || 1; this.r = TT.rng(this.seed * 7 + 3); this.sp = o.speed === undefined ? 1 : o.speed; this.t = 0; this.s = 0; this.v = this.base = F.V0[this.sp]; this.p = { x: 0, px: 0, vx: 0, h: 0, vh: 0, air: 0, safe: 0 }; this.inp = { steer: 0, jump: 0 }; this.hearts = F.HEARTS; this.star = 0; this.on = { shield: 0, magnet: 0, slow: 0, tiny: 0, x2: 0, star: 0 }; this.snacks = 0; this.combo = 0; this.comboT = 0; this.near = 0; this.top = this.v; this.L = []; this.ev = []; this.id = 0; this.at = 15; this.lane = 0; this.last = ''; this.rows = 0; this.upAt = 90; this.dead = 0; this.zone = 0; this.slow = 0; while (this.at < 30) this.row();
    }
    e(t, o) { this.ev.push(Object.assign({ t }, o)); }
    add(k, s, x, o) { const q = Object.assign({ id: ++this.id, k, s, x, hw: .5, hl: .3, a: 0, ph: 0, z: Math.floor(s / F.ZONE) % F.ZONES }, o); q.s0 = s; q.x0 = x; this.L.push(q); return q; }
    /* how hard it is here, 0 .. 1 */
    hard(s) { return clamp((s - 30) / 1500, 0, 1); }
    /* the usual speed after s metres */
    pace(s) { const a = F.V0[this.sp], b = F.TOP[this.sp]; return b - (b - a) * Math.exp(-s / 620); }
    /* the next piece of the lane */
    row() {
      const r = this.r, s = this.at, d = this.hard(s), W = F.W, v = this.pace(s), all = [['rocks', 0], ['wall', 0], ['log', 40], ['zig', 60], ['pits', 90], ['slider', 130], ['ball', 190], ['belt', 230], ['arm', 280], ['gate', 340], ['jaws', 420], ['twin', 520], ['blocks', 620]].filter(q => s >= q[1] && q[0] !== this.last && (s < 110 || q[0] !== this.last2)), k = this.rows < 2 ? ['rocks', 'wall'][this.rows] : all[Math.floor(r() * all.length)][0]; this.last2 = this.last; this.last = k; this.rows++; let len = 0; const gap = lerp(2.7, 1.75, d), rest = v * lerp(1.05, .74, d), line = (a, b, xa, xb, n) => { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : .5; this.add('snack', lerp(a, b, u), lerp(xa, xb, u * u * (3 - 2 * u)), { hw: .3, hl: .3 }); } };
      /* the way in: snacks lead to the gap */
      const way = x => { const n = clamp(Math.floor(rest * .55), 3, 5); if (r() < .72) line(s - rest * .52, s - .75, lerp(this.lane, x, .45), x, n); this.lane = x; }, hole = g2 => clamp(this.lane + (r() < .5 ? -1 : 1) * r.r(1.1, 3.1), -W + g2 / 2, W - g2 / 2), wall = (y, x, g2) => { const a = x - g2 / 2 + W, b = W - x - g2 / 2; if (a > .25) this.add('wall', y, -W + a / 2, { hw: a / 2, hl: .30 }); if (b > .25) this.add('wall', y, W - b / 2, { hw: b / 2, hl: .30 }); };
      if (k === 'wall') { const x = hole(gap); way(x); wall(s, x, gap); }
      else if (k === 'twin') { const x = hole(gap), D = v * .62 + .8, y = clamp(x + (x > 0 ? -1 : 1) * r.r(1.2, 2.1), -W + gap / 2, W - gap / 2); way(x); wall(s, x, gap); wall(s + D, y, gap); line(s + D * .3, s + D * .7, lerp(x, y, .3), lerp(x, y, .7), 2); this.lane = y; len = D; }
      else if (k === 'rocks') { const n = 2 + Math.round(d * 2), D = max(2.3, v * .36); let y = s, x = this.lane; for (let i = 0; i < n; i++) { x = clamp(x + r.r(-1.9, 1.9), -W + .9, W - .9); const free = x; let m = 1 + (r() < .4 + d * .5 ? 1 : 0); for (let q = 0; q < 8 && m; q++) { const rx = r.r(-W + .5, W - .5), R = r.r(.42, .62); if (abs(rx - free) > R + .86) { this.add('rock', y + r.r(-.3, .3), rx, { hw: R, hl: R, round: 1, ph: r() * 6 }); m--; } } if (r() < .7) this.add('snack', y, free, { hw: .3, hl: .3 }); y += D; } this.lane = x; len = y - s - D; }
      else if (k === 'log') { this.add('log', s, 0, { hw: W, hl: .24 }); const x = clamp(this.lane + r.r(-1, 1), -2.4, 2.4); line(s - 1.3, s + 1.3, x, x, 3); if (d > .35 && r() < .5) { const D = v * 1.0; this.add('log', s + D, 0, { hw: W, hl: .24 }); line(s + D - 1, s + D + 1, x, x, 3); len = D; } this.lane = x; }
      else if (k === 'zig') { const n = 2 + Math.round(d * 1.4), D = v * lerp(.74, .60, d) + .5; let sd = this.lane > 0 ? 1 : -1; const cov = lerp(3.5, 4.35, d); for (let i = 0; i < n; i++) { this.add('wall', s + i * D, sd * (W - cov / 2), { hw: cov / 2, hl: .28 }); const x = -sd * (W - (2 * W - cov) / 2); this.add('snack', s + i * D, x, { hw: .3, hl: .3 }); this.add('snack', s + i * D - .8, x, { hw: .3, hl: .3 }); this.lane = x; sd = -sd; } len = (n - 1) * D; }
      else if (k === 'pits') { const x = hole(1.9); way(x); const wide = r() < .4; if (wide) { this.add('pit', s, 0, { hw: W, hl: clamp(v * .13, .7, 1.3) }); line(s - 1.1, s + 1.1, x, x, 3); } else for (const c of [-2.2, 0, 2.2]) if (abs(c - x) > 1.62) this.add('pit', s + r.r(-.25, .25), c, { hw: .92, hl: .72, round: 0 }); }
      else if (k === 'slider') { const n = d > .45 && r() < .6 ? 2 : 1, D = v * .72; for (let i = 0; i < n; i++) this.add('slider', s + i * D, 0, { hw: lerp(.85, 1.25, d), hl: .34, amp: W - lerp(.85, 1.25, d) - .05, w: (i ? -1 : 1) * lerp(1.3, 2.2, d), ph: r() * 6.3 }); len = (n - 1) * D; if (r() < .6) line(s - 2, s + 2, this.lane, this.lane * .6, 4); }
      else if (k === 'ball') { const n = 1 + Math.round(r.r(0, 1) + d); for (let i = 0; i < n; i++) this.add('ball', s + 5 + i * v * .55, i ? clamp(this.lane + (r() < .5 ? -1 : 1) * r.r(1.4, 3), -2.6, 2.6) : clamp(this.lane + r.r(-.4, .4), -2.6, 2.6), { hw: .62, hl: .62, round: 1, vy: -lerp(1.6, 3.4, d) }); len = n * v * .5; }
      else if (k === 'belt') { const sd = r() < .5 ? -1 : 1, D = 4.6; this.add('belt', s + D / 2, 0, { hw: W, hl: D / 2, dir: sd }); const x = -sd * r.r(.2, 1.9); this.add('rock', s + D * .55, x + sd * 1.75, { hw: .55, hl: .55, round: 1 }); this.add('rock', s + D * .9, clamp(x - sd * 1.7, -2.8, 2.8), { hw: .5, hl: .5, round: 1 }); line(s + 1, s + D - .6, x, x, 4); this.lane = x; len = D; }
      else if (k === 'arm') { const x = r.r(-.7, .7); this.add('arm', s + .6, x, { hw: 2.05, hl: .20, w: (r() < .5 ? -1 : 1) * lerp(1.25, 2.1, d), ph: r() * 6.3 }); len = 1.6; if (r() < .6) line(s - 2.4, s - 1, this.lane, x > 0 ? -2.6 : 2.6, 3); }
      else if (k === 'gate') { const sd = r() < .5 ? -1 : 1, per = lerp(2.3, 1.7, d); this.add('gate', s, -W / 2 - .1, { hw: W / 2 - .1, hl: .16, per, ph: sd > 0 ? 0 : per / 2 }); this.add('gate', s, W / 2 + .1, { hw: W / 2 - .1, hl: .16, per, ph: sd > 0 ? per / 2 : 0 }); }
      else if (k === 'jaws') { const x = r.r(-1.3, 1.3), per = lerp(2.4, 1.8, d); way(x); this.add('jaws', s, x, { hw: W, hl: .34, per, ph: r() * per, open: lerp(2.7, 2.3, d) }); }
      else if (k === 'blocks') { const x = hole(1.5), n = 5; way(x); for (let i = 0; i < n; i++) { const c = lerp(-W + .6, W - .6, i / (n - 1)); if (abs(c - x) > 1.35) this.add(r() < .5 ? 'low' : 'rock', s + (i % 2) * .5, c, { hw: .5, hl: .5, round: 1 }); } }
      /* now and then a bonus, a faster strip, a heart when one is missing */
      if (s > this.upAt) { const L = ['shield', 'magnet', 'slow', 'tiny', 'x2']; let u = L[Math.floor(r() * L.length)]; if (this.hearts < F.HEARTS && r() < .45) u = 'heart'; this.add('up', s + len + rest * .5, clamp(this.lane + r.r(-1.4, 1.4), -2.6, 2.6), { hw: .42, hl: .42, u }); this.upAt = s + r.r(110, 170); } else if (r() < .13) this.add('pad', s + len + rest * .42, this.lane, { hw: .8, hl: .75 });
      this.at = s + len + rest + r.r(.6, 1.8);
    }
    /* where a thing is right now: x, s, half width, half length, angle, and whether it can hurt */
    pose(q, t, o) {
      o = o || {}; o.x = q.x; o.s = q.s; o.hw = q.hw; o.hl = q.hl; o.a = 0; o.on = 1; if (q.k === 'slider') o.x = q.x0 + sin(t * q.w + q.ph) * q.amp; else if (q.k === 'arm') o.a = t * q.w + q.ph; else if (q.k === 'gate') { const u = ((t + q.ph) % q.per + q.per) % q.per / q.per; o.on = u < .5 ? 1 : 0; o.u = u; } else if (q.k === 'jaws') { const u = .5 - .5 * cos((t + q.ph) / q.per * 2 * PI); o.gap = q.open * clamp(.32 + 1.2 * u, .34, 1); } return o;
    }
    /* how far the round body at (x, s) with radius r is from a thing (below 0 = inside) */
    away(q, x, s, r, t) {
      const o = this.pose(q, t, this.o || (this.o = {})); if (!o.on) return 9; let dx = x - o.x, ds = s - o.s; if (q.k === 'jaws') { const g2 = o.gap / 2, L = abs(dx); if (L < g2) { const cx = g2 - L; return Math.hypot(cx, max(0, abs(ds) - q.hl)) - r; } return max(0, abs(ds) - q.hl) - r; }
      if (q.round) return Math.hypot(dx, ds) - q.hw - r; if (o.a) { const c = cos(o.a), n = sin(o.a), a = dx * c + ds * n; ds = -dx * n + ds * c; dx = a; } return Math.hypot(max(0, abs(dx) - o.hw), max(0, abs(ds) - o.hl)) - r;
    }
    get size() { return F.R * (this.on.tiny > 0 ? .62 : this.on.star > 0 ? 1.15 : 1); }
    step(dt) {
      if (this.dead) return; const p = this.p, on = this.on, W = F.W, I = this.inp; this.t += dt; for (const k in on) if (on[k] > 0 && k !== 'shield') { on[k] = max(0, on[k] - dt); if (!on[k]) this.e('off', { k }); } if (p.safe > 0) p.safe = max(0, p.safe - dt); if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0; if (this.slow > 0) this.slow = max(0, this.slow - dt); if (this.boost > 0) this.boost = max(0, this.boost - dt);
      /* speed */
      this.base = this.pace(this.s); const tv = this.base * (on.star > 0 ? 1.5 : this.boost > 0 ? 1.32 : 1) * (on.slow > 0 ? .68 : 1) * (this.slow > 0 ? .55 : 1); this.v = damp(this.v, tv, tv < this.v ? 5 : 2.6, dt); this.top = max(this.top, this.v); const s0 = this.s; this.s += this.v * dt;
      /* sideways */
      const vm = 6.2 + this.v * .28; p.vx = damp(p.vx, I.steer * vm, p.h > .05 ? 6 : 11, dt); let push = 0; const R = this.size; for (const q of this.L) if (q.k === 'belt' && p.h < .1 && abs(this.s - q.s) < q.hl) push = q.dir * 2.1; p.px = p.x; p.x += (p.vx + push) * dt; if (abs(p.x) > W - R) { p.x = Math.sign(p.x) * (W - R); if (abs(p.vx) > 4 && !(this.bumpT > this.t)) { this.bumpT = this.t + .4; this.e('bump', { x: p.x, v: abs(p.vx) }); } p.vx *= -.18; }
      /* up and down: a hop lasts as long at every speed */
      if (I.jump) { I.jump = 0; if (p.h <= .02 && !(p.air > 0)) { p.air = F.AIR; p.a0 = F.AIR; this.e('hop', { x: p.x }); } } if (p.air > 0) { p.air = max(0, p.air - dt); const u = 1 - p.air / p.a0; p.h = 4 * u * (1 - u); if (!p.air) { p.h = 0; this.e('land', { x: p.x }); } }
      /* everything on the lane */
      let w = 0; for (const q of this.L) {
        if (q.vy && q.s - this.s < 13) { q.s += q.vy * dt; q.roll = (q.roll || 0) + q.vy * dt / q.hw; } if (q.gone || q.s + max(q.hl, q.k === 'arm' ? q.hw : 0) < this.s - 4.5) continue; this.L[w++] = q; const ds = q.s - this.s; if (ds > 3.2 + q.hl || ds < -3.2 - q.hl) { if (!(q.k === 'snack' && on.magnet > 0)) continue; }
        if (q.k === 'snack' || q.k === 'up') { if ((on.magnet > 0 || on.star > 0) && q.k === 'snack' && abs(ds) < 4.5) { const d = Math.hypot(p.x - q.x, ds) || 1, k2 = min(1, (13 + this.v) * dt / d); q.x += (p.x - q.x) * k2; q.s -= ds * k2; } if (Math.hypot(q.x - p.x, q.s - this.s) < R + (q.k === 'up' ? .5 : .42)) { q.gone = 1; if (q.k === 'up') this.take(q); else this.eat(q); } continue; }
        if (q.k === 'belt') continue; if (q.k === 'pad') { if (!q.hit && p.h < .2 && abs(ds) < q.hl && abs(q.x - p.x) < q.hw + .2) { q.hit = 1; this.boost = 1.1; this.e('pad', { x: q.x }); } continue; }
        const lift = p.h > (q.k === 'pit' ? .06 : .24) && LOW[q.k], a = this.away(q, p.x, this.s, R * .76, this.t); if (q.k === 'pit') { if (lift || p.safe > 0 || on.star > 0 || q.hit) continue; const inx = abs(p.x - q.x) < q.hw - .12, ins = abs(ds) < q.hl - .16; if (inx && ins) this.hit(q, 'fall'); continue; }
        if (a < 0 && !lift) { if (on.star > 0) { q.gone = 1; this.star2 = (this.star2 || 0) + 1; this.e('smash', { k: q.k, x: this.pose(q, this.t, {}).x, s: q.s, z: q.z }); } else if (!(p.safe > 0)) this.hit(q, 'hit'); }
        else if (!q.near && ds < -.1 && s0 >= q.s - 1.5 && a > 0 && a < .30 && q.k !== 'log' && !lift && !(p.safe > 0)) { q.near = 1; this.near++; this.bar(1); this.e('near', { x: q.x, n: this.near }); }
      } this.L.length = w;
      while (this.at < this.s + 34) this.row(); const z = Math.floor(this.s / F.ZONE); if (z !== this.zone) { this.zone = z; this.e('zone', { n: z }); }
    }
    bar(n) { if (this.on.star > 0) return; this.star = min(F.NEED, this.star + n); if (this.star >= F.NEED) { this.star = 0; this.on.star = F.STAR; this.e('star'); } }
    eat(q) { this.combo++; this.comboT = 1.6; const n = this.on.x2 > 0 ? 2 : 1; this.snacks += n; this.bar(1); this.e('snack', { x: q.x, s: q.s, n: this.combo, m: n }); }
    take(q) { const u = q.u; if (u === 'heart') { if (this.hearts < F.HEARTS) this.hearts++; else { this.snacks += 5; } } else this.on[u] = { shield: 1, magnet: 8, slow: 5, tiny: 7, x2: 9 }[u]; this.e('up', { k: u, x: q.x, s: q.s }); }
    hit(q, how) {
      const p = this.p, o = this.pose(q, this.t, {}); if (this.on.shield > 0) { this.on.shield = 0; p.safe = 1.1; q.hit = 1; if (q.k !== 'pit' && q.k !== 'gate' && q.k !== 'arm' && q.k !== 'jaws') q.gone = 1; this.e('pop', { x: p.x, k: q.k }); return; }
      this.hearts--; p.safe = 1.9; this.slow = .8; this.v *= .35; this.combo = 0; q.hit = 1; this.star = max(0, this.star - 6); if (q.round || q.k === 'low' || q.k === 'log' || q.k === 'wall' || q.k === 'slider') q.gone = 1; this.e(how, { k: q.k, x: p.x, qx: o.x, s: q.s, z: q.z, n: this.hearts }); if (this.hearts <= 0) { this.dead = 1; this.e('over'); }
    }
  }
  TT.Flat = Flat; Flat.LOW = LOW; Flat.SOFT = SOFT;
  /* somebody who plays it: looks ahead over a grid of places and times and takes the safest way. sloppy 0 .. 1 = how late and how roughly */
  TT.FlatBot = class {
    constructor(k) { this.k = k || 0; this.x = 0; this.w = 0; this.r = TT.rng(5); }
    run(G, dt) {
      const N = 23, W = F.W - .42, M = 13, H = .095, p = G.p, v = G.v, st = 2 * W / (N - 1), lv = 6.2 + v * .28, mv = Math.max(1, Math.floor(lv * H * .92 / st)), R = G.size * .76 + .10; if ((this.w -= dt) > 0) { G.inp.steer = clamp((this.x - p.x) * 3.2, -1, 1); return; } this.w = .05 + this.k * .22;
      const C = [], L = G.L.filter(q => !SOFT[q.k] && q.s > G.s - 2.5 && q.s < G.s + v * M * H + 3 && (!LOW[q.k] || q.k === 'pit' || q.k === 'low')), logs = G.L.some(q => (q.k === 'log' || (q.k === 'pit' && q.hw > 2)) && q.s - G.s > 0 && q.s - q.hl - G.s < v * .20 + .35); if (logs && p.h <= 0) G.inp.jump = 1;
      for (let i = 0; i <= M; i++) { const t = i * H, row = new Float64Array(N), s = G.s + v * t; for (let j = 0; j < N; j++) { const x = -W + j * st; let c = 0; for (const q of L) { if (abs(q.s - s) > 3) continue; if (q.k === 'pit') { if (q.hw < 2 && abs(q.x - x) < q.hw + .1 && abs(q.s - s) < q.hl + .1) c += 50; continue; } const S = q.s; if (q.vy) q.s += q.vy * t; const a = G.away(q, x, s, R, G.t + t); q.s = S; if (a < 0) c += 60; else if (a < .55) c += (.55 - a) * 5; } for (const q of G.L) if ((q.k === 'snack' || q.k === 'up') && abs(q.s - s) < v * H * .6 && abs(q.x - x) < .4) c -= q.k === 'up' ? 1.6 : .5; row[j] = c + abs(x) * .02; } C.push(row); }
      let best = C[M]; const from = []; for (let i = M - 1; i >= 0; i--) { const b = new Float64Array(N), f = new Int8Array(N); for (let j = 0; j < N; j++) { let m = 1e9, a = j; for (let d = -mv; d <= mv; d++) { const n = j + d; if (n < 0 || n >= N) continue; const c = best[n] + abs(d) * .012; if (c < m) { m = c; a = n; } } b[j] = C[i][j] + m; f[j] = a; } best = b; from[i] = f; }
      let j = clamp(Math.round((p.x + W) / st), 0, N - 1); const j0 = j; let j1 = j; for (let i = 0; i < 3; i++) { j = from[i][j]; if (!i) j1 = j; } if (Math.sign(j1 - j0) !== Math.sign(j - j0)) j = j1; this.x = -W + j * st + (this.k ? this.r.r(-.5, .5) * this.k : 0); G.inp.steer = clamp((this.x - p.x) * 3.2 * (3.2 / 3.2), -1, 1);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== src/gfx/00-lib.js ==== */
/* Shared by everything that is drawn: one set of light, fog and shadow values, and the shader pieces that use them.
   Space: X = right of nothing in particular, Y up. An animal's own space: nose at +Z, its left at +X, 1 = about one body length. */
var TT = window.TT || (window.TT = {});
(function () {
  'use strict';
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), col = (r, g, b) => new THREE.Color(r, g, b);
  THREE.ColorManagement.enabled = false;               // every colour here is already linear light; the shaders turn it into screen colour
  const empty = new THREE.DepthTexture(1, 1); empty.compareFunction = THREE.LessEqualCompare; empty.needsUpdate = true; TT.NOSH = empty;
  TT.U = {
    uTime: { value: 0 }, uExpo: { value: .84 }, uSun: { value: v3(.45, .75, .5).normalize() }, uSunC: { value: col(1.34, 1.13, .87) }, uSky: { value: col(.42, .52, .68) }, uGround: { value: col(.26, .25, .16) },
    uFogC: { value: col(.62, .76, .9) }, uFogS: { value: col(1, .9, .72) }, uFogP: { value: new THREE.Vector4(.0065, 10, 5, 1) }, uBend: { value: new THREE.Vector2(.0007, 0) },
    uShT: { value: empty }, uShM: { value: new THREE.Matrix4() }, uShP: { value: new THREE.Vector4(1 / 1024, .0016, 0, 1) }, uWindV: { value: v3(.6, 0, .3) },
  };
  const tone = `
vec3 tTone(vec3 x){ x = max(x, 0.0); x = clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0.0, 1.0); return pow(x, vec3(.4545)); }`;
  const uni = `
uniform float uTime, uExpo; uniform vec3 uSun, uSunC, uSky, uGround, uFogC, uFogS, uWindV; uniform vec4 uFogP; uniform vec2 uBend;`;
  TT.GLSL = {
    /* vertex: tView(world position) is where a point is seen from, with the far road bending down */
    vert: `precision highp float; precision highp int;` + uni + `
vec4 tView(vec3 w){ vec4 v = viewMatrix * vec4(w, 1.0); float d = max(-v.z - 4.0, 0.0); v.y -= d * d * uBend.x; v.x += d * d * uBend.y; return v; }
vec3 tLin(vec3 c){ return c * c * (c * .305306 + .682171) + c * .012523; }`,
    /* fragment: tShadow, tLight, tOut (fog, tone, screen colour) */
    frag: `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;` + uni + `
uniform sampler2DShadow uShT; uniform mat4 uShM; uniform vec4 uShP;
float tShadow(vec3 w){
#ifdef NOSHADOW
  return 1.0;
#else
  if (uShP.z < .5) return 1.0;
  vec3 c = (uShM * vec4(w, 1.0)).xyz; vec2 e = abs(c.xy - .5) * 2.0; float edge = smoothstep(1.0, .86, max(e.x, e.y)); if (edge <= 0.0 || c.z > 1.0) return 1.0;
  float t = uShP.x, z = c.z - uShP.y, s = texture(uShT, vec3(c.xy + vec2(-.6, -1.3) * t, z)) + texture(uShT, vec3(c.xy + vec2(1.3, -.6) * t, z)) + texture(uShT, vec3(c.xy + vec2(.6, 1.3) * t, z)) + texture(uShT, vec3(c.xy + vec2(-1.3, .6) * t, z));
  return mix(1.0, s * .25, edge * uShP.w);
#endif
}
/* the same with a single look: enough for hair, where many layers lie over each other */
float tShadow1(vec3 w){
#ifdef NOSHADOW
  return 1.0;
#else
  if (uShP.z < .5) return 1.0;
  vec3 c = (uShM * vec4(w, 1.0)).xyz; vec2 e = abs(c.xy - .5) * 2.0; float edge = smoothstep(1.0, .86, max(e.x, e.y)); if (edge <= 0.0 || c.z > 1.0) return 1.0; return mix(1.0, texture(uShT, vec3(c.xy, c.z - uShP.y)), edge * uShP.w);
#endif
}
vec3 tAmb(vec3 N, float ao){ return mix(uGround, uSky, N.y * .5 + .5) * mix(.32, 1.0, ao); }
vec3 tLight(vec3 alb, vec3 N, float ao, float wrap, float sh){ float k = clamp((dot(N, uSun) + wrap) / (1.0 + wrap), 0.0, 1.0); return alb * (tAmb(N, ao) + uSunC * k * sh * mix(.6, 1.0, ao)); }` + tone + `
vec3 tFog(vec3 c, vec3 w){ vec3 q = w - cameraPosition; float d = length(q), f = 1.0 - exp(-pow(max(d - uFogP.y, 0.0) * uFogP.x, 1.5)); return mix(c, mix(uFogC, uFogS, pow(clamp(dot(q / d, uSun), 0.0, 1.0), uFogP.z)), f * uFogP.w); }
vec4 tOut(vec3 c, vec3 w, float a){ return vec4(tTone(tFog(c, w) * uExpo), a); }`,
    tone,
  };
  /* a material that uses the shared pieces */
  TT.mat = function (o) {
    const m = new THREE.ShaderMaterial(Object.assign({}, o, { uniforms: Object.assign({}, TT.U, o.uniforms || {}), vertexShader: TT.GLSL.vert + '\n' + o.vertexShader, fragmentShader: TT.GLSL.frag + '\n' + o.fragmentShader }));
    return m;
  };
  /* its partner for the shadow picture: the same vertex work, nothing painted. cut = extra fragment code that may discard */
  TT.depthMat = function (o) { const cut = o.cut || '', cm = o.cutMain || ''; o = Object.assign({}, o); delete o.cut; delete o.cutMain; return new THREE.ShaderMaterial(Object.assign(o, { uniforms: Object.assign({}, TT.U, o.uniforms || {}), vertexShader: TT.GLSL.vert + '\n' + o.vertexShader, fragmentShader: 'precision highp float; ' + cut + ' void main(){ ' + cm + ' gl_FragColor = vec4(1.0); }', defines: Object.assign({ DEPTH: 1 }, o.defines || {}) })); };
  /* a picture as a texture. o: { srgb: decode to linear in hardware, repeat, aniso, flip } */
  TT.loadTex = (url, o) => new Promise((ok, no) => { o = o || {}; const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.flipY = !!o.flip; t.anisotropy = o.aniso || 4; if (o.srgb) t.colorSpace = THREE.SRGBColorSpace; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; ok(t); }; im.onerror = () => no(new Error('picture ' + String(url).slice(0, 80))); im.src = url; });
  /* sets sun, sky and fog for a world. light: { ..., glow: how bright lamps are, halo: how strong the light around them, pool: light on the ground below them, fill: light from the camera's side } */
  TT.light = function (W, k) { const L = W.light, U = TT.U; U.uSun.value.set(...L.sun).normalize(); U.uSunC.value.setRGB(...L.sunC); U.uSky.value.setRGB(...L.sky); U.uGround.value.setRGB(...L.ground); U.uExpo.value = L.expo; U.uFogC.value.setRGB(...L.fogC); U.uFogS.value.setRGB(...L.fogS); U.uFogP.value.set(...L.fogP); U.uWindV.value.set(L.wind[0], 0, L.wind[1]); U.uBend.value.set(L.bend || .0006, 0); if (TT.GLOWK) { TT.GLOWK.value = L.glow || 1.2; TT.HALOK.value = L.halo === undefined ? 1 : L.halo; TT.POOL.value = L.pool || 0; } if (TT.FILL) TT.FILL.value = L.fill === undefined ? .15 : L.fill; };
  /* the same world after dark: W.night holds only what is different */
  TT.nightOf = W => { if (!W.night) return W; const o = Object.assign({}, W); for (const k in W.night) { const v = W.night[k]; o[k] = v && typeof v === 'object' && !Array.isArray(v) && W[k] && typeof W[k] === 'object' ? Object.assign({}, W[k], v) : v; } return o; };
  /* the drawing surface. The canvas has no see-through channel of its own: hair and leaves write a coverage value there, and the page would shine through them */
  TT.makeRenderer = function (cv, o) {
    o = o || {}; const at = { alpha: false, antialias: o.aa !== false, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: o.calm ? 'default' : 'high-performance', preserveDrawingBuffer: !!o.keep }, gl = cv.getContext('webgl2', at); if (!gl) return null;
    TT.MSAA = gl.getParameter(gl.SAMPLES) > 1; // smooth see-through edges need several samples per point
    const r = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: at.antialias, alpha: false, stencil: false, preserveDrawingBuffer: at.preserveDrawingBuffer }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; TT.R = r; return r;
  };
  /* sends only the first n numbers of a list that changes with every picture to the graphics chip */
  TT.send = (b, n) => { if (!n) return; b.clearUpdateRanges(); b.addUpdateRange(0, n); b.needsUpdate = true; };
  TT.clamp = (x, a, b) => x < a ? a : x > b ? b : x; TT.lerp = (a, b, t) => a + (b - a) * t; TT.sstep = (a, b, x) => { x = TT.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  TT.damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
})();
/* ==== src/gfx/10-hair.js ==== */
/* Hair. A small repeating cube of random numbers, and from it one picture per animal: the coat drawn flat on the animal's own unfolded skin,
   every hair a streak that follows the way the coat lies. R = how tall the hair here is, G = its tone, B = tufts, A = 1 where there is skin.
   The coat is then drawn as many thin shells; each shell keeps only the streaks that are taller than the shell. */
(function () {
  'use strict';
  let tex = null, mat = null, cam = null;
  TT.noise3 = function () {
    if (tex) return tex; const N = 64, D = new Uint8Array(N * N * N * 2); let s = 20261; for (let i = 0; i < D.length; i++) { s = (s * 16807) % 2147483647; D[i] = (s >> 8) & 255; }
    tex = new THREE.Data3DTexture(D, N, N, N); tex.format = THREE.RGFormat; tex.type = THREE.UnsignedByteType; tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.unpackAlignment = 1; tex.needsUpdate = true; return tex;
  };
  const VS = `
attribute vec4 pos4, comb4; uniform vec3 uMid; uniform float uHalf, uFur, uPx; varying vec3 vB, vC; varying float vL;
void main(){ vB = pos4.xyz * uHalf + uMid; vC = comb4.xyz; vL = max(pos4.w, 0.0) * uFur; int i = gl_InstanceID; vec2 o = i == 8 ? vec2(0.0) : vec2(cos(float(i) * .7854), sin(float(i) * .7854)) * 3.2; gl_Position = vec4(uv * 2.0 - 1.0 + o * uPx * 2.0, 0.0, 1.0); }`;
  const FS = `
uniform sampler3D uN; uniform float uDense; varying vec3 vB, vC; varying float vL;
float st(float x, float n){ return smoothstep(0.0, 1.0, (x - .5) * n * 1.25 + .5); }
void main(){
  float cl = length(vC); vec3 d = vC / max(cl, 1e-4); float s1 = uDense, s2 = uDense * .27, len = clamp(vL * 1.5, .012, .060) * min(cl * 1.3, 1.0), wt = 0.0, b = 0.0; vec2 a = vec2(0.0);
  for (int i = 0; i < 22; i++) { float t = (float(i) + .5) / 11.0 - 1.0, w = 1.0 - t * t * .75; vec3 q = vB + d * t * len * .5; a += textureLod(uN, q * s1, 0.0).rg * w; b += textureLod(uN, (vB + d * t * len * .8) * s2 + .37, 0.0).r * w; wt += w; }
  a /= wt; b /= wt; float n1 = sqrt(1.0 + len * s1 * 64.0 * .60), n2 = sqrt(1.0 + len * 1.6 * s2 * 64.0 * .60); gl_FragColor = vec4(st(a.r, n1 * 1.5), st(a.g, n1 * 1.5), st(b, n2 * 1.5), 1.0);
}`;
  /* draws the coat picture once for a kind of animal (needs TT.R, the renderer) */
  TT.furMap = function (data, size) {
    if (data.furT) return data.furT; const r = TT.R, H = data.H, L = H.meta.look || {}; size = size || 1024;
    if (!mat) { mat = new THREE.ShaderMaterial({ glslVersion: null, uniforms: { uN: { value: TT.noise3() }, uMid: { value: new THREE.Vector3() }, uHalf: { value: 1 }, uFur: { value: 1 }, uPx: { value: 1 }, uDense: { value: 5 } }, vertexShader: 'precision highp float; precision highp int;' + VS, fragmentShader: 'precision highp float; precision highp sampler3D;' + FS, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NoBlending }); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
    const u = mat.uniforms; u.uMid.value.set(...H.mid); u.uHalf.value = H.half; u.uFur.value = H.fur; u.uPx.value = 1 / size; u.uDense.value = (L.dense || 9) * .55;
    const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'pos4', 'comb4', 'uv']) g.setAttribute(k, data.geo.attributes[k]); g.setIndex(data.geo.index); g.instanceCount = 9; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m);
    const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }), old = r.getRenderTarget(), ac = r.autoClear, cc = r.getClearColor(new THREE.Color()).clone(), ca = r.getClearAlpha();
    r.setRenderTarget(t); r.autoClear = false; r.setClearColor(0x808080, 0); r.clear(true, false, false); r.render(s, cam); r.setRenderTarget(old); r.autoClear = ac; r.setClearColor(cc, ca); data.furRT = t; return data.furT = t.texture;
  };
})();
/* ==== src/gfx/20-animal.js ==== */
/* One animal: skin, coat (shells), eyes with lids, and its shadow. The shape comes from models/ (see models/README.md). */
(function () {
  'use strict';
  TT.FILL = { value: .15 };                            // light from where the camera stands: backs stay readable when the sun is in front
  TT.parseAnimal = function (buf) {
    const dv = new DataView(buf), jl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl))), o = 8 + jl, T = { int16: Int16Array, int8: Int8Array, uint8: Uint8Array, uint16: Uint16Array }, A = {}, two = dv.getUint8(3) === 50, D = two ? TT.inflate(new Uint8Array(buf, o), H.size) : null, sum = two ? H.lods.reduce((a, b) => a + b, 0) : H.ni;
    /* packed files (models/pack.py) hold every column as differences, low bytes before high bytes */
    for (const k in H.lay) { const L = H.lay[k], n = k === 'idx' ? sum : H.nv, dim = L[2], C = T[L[1]]; if (!two) { A[k] = new C(buf, o + L[0], n * dim); continue; } const a = A[k] = new C(n * dim), w = C.BYTES_PER_ELEMENT, df = k !== 'bi' && k !== 'bw', at = L[0], N = n * dim; for (let d = 0, q = 0; d < dim; d++) { let v = 0; for (let i = 0; i < n; i++, q++) { const x = w === 2 ? D[at + q] | D[at + N + q] << 8 : D[at + q]; v = df ? v + x : x; a[i * dim + d] = v; } } }
    const at = (k, n, norm) => new THREE.BufferAttribute(A[k], n, norm), at6 = { pos4: at('pos', 4, true), nrm4: at('nrm', 4, true), comb4: at('comb', 4, true), uv: at('uv', 2, true), bi: at('bi', 4, false), bw: at('bw', 4, true) }, geos = []; let q = 0;
    for (const n of two ? H.lods : [H.ni]) { const g = new THREE.BufferGeometry(); for (const k in at6) g.setAttribute(k, at6[k]); g.setAttribute('position', at6.pos4); g.setIndex(new THREE.BufferAttribute(A.idx.subarray(q, q + n), 1)); q += n; geos.push(g); }
    return { H, geo: geos[0], geos };
  };
  const SKIN = `
attribute vec4 pos4, nrm4, comb4, bi, bw; uniform vec4 uB[NB3]; uniform vec3 uMid; uniform float uHalf, uFur, uShells, uLean;
void bones(out vec4 r0, out vec4 r1, out vec4 r2){ ivec4 k = ivec4(bi + .5) * 3; r0 = uB[k.x]*bw.x + uB[k.y]*bw.y + uB[k.z]*bw.z + uB[k.w]*bw.w; r1 = uB[k.x+1]*bw.x + uB[k.y+1]*bw.y + uB[k.z+1]*bw.z + uB[k.w+1]*bw.w; r2 = uB[k.x+2]*bw.x + uB[k.y+2]*bw.y + uB[k.z+2]*bw.z + uB[k.w+2]*bw.w; }`;
  const VS = SKIN + `
invariant gl_Position; uniform vec3 uDrag; varying vec3 vN, vW, vB, vT; varying vec2 vUv2; varying float vH, vAO, vL, vG;
void main(){
  vec3 p = pos4.xyz * uHalf + uMid, n = normalize(nrm4.xyz), c = comb4.xyz; float L = max(pos4.w, 0.0) * uFur; vB = p; vUv2 = uv; vAO = max(nrm4.w, 0.0); vL = L; vG = comb4.w;
#ifdef SHELL
  float h = (uShells - float(gl_InstanceID)) / uShells;
#else
  float h = 0.0;
#endif
  vH = h; float cl = length(c); vec3 off = n * h * (1.0 - .38 * h * cl) + c * uLean * h * h * .9, tg = n * (1.0 - .6 * h * cl) + c * uLean * 1.6 * h + 1e-4, q = p + off * L;
  vec4 r0, r1, r2; bones(r0, r1, r2); vec4 q4 = vec4(q, 1.0); vec3 s = vec3(dot(r0, q4), dot(r1, q4), dot(r2, q4));
  mat3 m3 = mat3(modelMatrix); vN = m3 * vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); vT = m3 * vec3(dot(r0.xyz, tg), dot(r1.xyz, tg), dot(r2.xyz, tg));
  vec3 w = (modelMatrix * vec4(s, 1.0)).xyz + uDrag * L * h * h; vW = w; gl_Position = projectionMatrix * tView(w);
}`;
  const FS = `
uniform sampler2D uTex, uFurT; uniform sampler3D uHair; uniform float uFuzz, uPlush, uFill, uFade; uniform vec4 uStain, uGlow;
varying vec3 vN, vW, vB, vT; varying vec2 vUv2; varying float vH, vAO, vL, vG;
void main(){
  float a = 1.0, id = .5, tuft = .5, plush = smoothstep(.007, .022, vL) * uPlush; vec3 col = texture2D(uTex, vUv2).rgb; col = col * (col * (col * .305306 + .682171) + .012523) * .72; vec4 f = texture2D(uFurT, vUv2);
#ifdef SHELL
  if (vL < .0010) discard;
  id = f.g; tuft = f.b; float top = (.24 + .76 * f.r) * mix(.62, 1.0, tuft) * uFuzz * 1.06; top = mix(top * .85, max(top, .26), plush); float w = max(fwidth(top), .05) * .8; a = smoothstep(vH - w, vH + w, top); if (a < .08) discard;
#endif
  if (uStain.a > .003) { float m = texture(uHair, vB * .16 + .11).r * .55 + texture(uHair, vB * .45).g * .45; m = smoothstep(1.02, .72, m + 1.05 - uStain.a * 1.15 + max(vB.y - .30, 0.0) * 1.4); col = mix(col, uStain.rgb * (.8 + .4 * id), m); }
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = uSun; float ao = vAO, lum = dot(col, vec3(.3, .55, .15));
#ifdef SHELL
  float hh = clamp((vH - .12) / .88, 0.0, 1.0), dk = mix(.34, .66, sqrt(lum)); 
  col *= mix(1.0, mix(dk, 1.0, pow(hh, .62)) * (.80 + .36 * id) * mix(.86, 1.08, tuft), plush); col = pow(max(col, 0.0), vec3(mix(1.0, mix(1.22, .97, hh), plush))); N = normalize(N + (vec3(f.r, id, tuft) - .5) * .55 * plush);
#else
  col *= mix(1.0, .50, plush);
#endif
#ifdef SHELL
  float sh = tShadow1(vW + N * .05);
#else
  float sh = tShadow(vW + N * .05);
#endif
  float nl = dot(N, L); vec3 wr = mix(vec3(.38, .24, .20), vec3(.36, .30, .27), plush), k = clamp((nl + wr) / (1.0 + wr), 0.0, 1.0); k = k * mix(k, vec3(1.0), .35) * 1.06;
  float nv = clamp(dot(N, V), 0.0, 1.0); vec3 c = col * (tAmb(N, ao) * vec3(1.20, 1.12, 1.0) + uSunC * (k * sh * mix(.6, 1.0, ao) + uFill * nv * mix(.4, 1.0, ao))); float fres = pow(1.0 - nv, 3.0), back = pow(clamp(dot(-V, L) * .5 + .5, 0.0, 1.0), 2.0); vec3 HH = normalize(L + V);
#ifdef SHELL
  vec3 T = normalize(vT); float th = dot(T, HH), sn = sqrt(max(0.0, 1.0 - th * th)), lit = clamp(nl * 1.4 + .3, 0.0, 1.0);
  c += uSunC * (pow(sn, 90.0) * .10 * (.3 + 1.2 * id) + pow(sn, 18.0) * .045) * lit * sh * vH * (.25 + col) * plush; c += (uSunC * back * .85 * mix(.35, 1.0, sh) + uSky * .22) * fres * mix(.75, vH, plush) * (.25 + col) * ao;
#else
  float gl = max(vG, 0.0); c += uSky * fres * mix(.22, .7, gl) * ao; c += uSunC * sh * (pow(max(dot(N, HH), 0.0), mix(22.0, 90.0, gl)) * mix(.07, .8, gl)) * step(0.0, nl); c += uSky * gl * .16 * smoothstep(.2, .8, reflect(-V, N).y);
#endif
  float thin = max(-vG, 0.0); c += col * uSunC * thin * back * clamp(.35 - nl, 0.0, 1.0) * vec3(1.5, .55, .4) * sh;
  c = mix(c, uGlow.rgb, uGlow.a * (.25 + .75 * fres));
  gl_FragColor = tOut(c, vW, uFade < .995 ? uFade : a);
}`;
  const DVS = SKIN + `
void main(){ vec3 p = pos4.xyz * uHalf + uMid + normalize(nrm4.xyz) * max(pos4.w, 0.0) * uFur * .55; vec4 r0, r1, r2; bones(r0, r1, r2); vec4 q4 = vec4(p, 1.0); gl_Position = projectionMatrix * viewMatrix * (modelMatrix * vec4(dot(r0, q4), dot(r1, q4), dot(r2, q4), 1.0)); }`;
  /* eyes: two balls, two upper and two lower lids in one drawing. eid: 0/1 ball, 2/3 upper lid, 4/5 lower lid (even = the animal's left) */
  const EVS = `
invariant gl_Position; attribute float eid; uniform vec4 uHd[3]; uniform vec3 uEyeC, uEyeF; uniform float uEyeR; uniform vec3 uLids; varying vec3 vN, vW, vO; varying float vK;
void main(){
  float k = floor(eid * .5 + .01), sd = 1.0 - 2.0 * mod(eid, 2.0); vec3 q = position; float r = uEyeR; vK = k;
  if (k > .5) { float a = k < 1.5 ? uLids.x : -uLids.y, y = q.y, z = q.z, ca = cos(a), sa = sin(a); vO = q; q.y = y * ca - z * sa; q.z = y * sa + z * ca; r *= k < 1.5 ? 1.075 : 1.05; } else vO = q;
  vec3 f = normalize(uEyeF * vec3(sd, 1.0, 1.0)), x = normalize(cross(vec3(0., 1., 0.), f)), y = cross(f, x); mat3 M = mat3(x, y, f); vec3 n = M * q; vec4 p = vec4(uEyeC * vec3(sd, 1.0, 1.0) + n * r, 1.0);
  vec3 s = vec3(dot(uHd[0], p), dot(uHd[1], p), dot(uHd[2], p)); vN = mat3(modelMatrix) * vec3(dot(uHd[0].xyz, n), dot(uHd[1].xyz, n), dot(uHd[2].xyz, n)); vec3 w = (modelMatrix * vec4(s, 1.0)).xyz; vW = w; gl_Position = projectionMatrix * tView(w);
}`;
  const EFS = `
uniform vec3 uIris, uLid; uniform vec2 uGaze; uniform float uPupil, uEyeLit, uFade; varying vec3 vN, vW, vO; varying float vK;
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), o = normalize(vO); float sh = tShadow(vW + N * .06), nl = dot(N, uSun); vec3 c;
  if (vK > .5) { float e = abs(o.y); vec3 lid = mix(vec3(.02, .014, .012), uLid, smoothstep(.06, .24, e)); c = lid * (tAmb(N, .75) + uSunC * clamp(nl * .75 + .25, 0.0, 1.0) * sh); }
  else {
    vec3 g = normalize(vec3(uGaze, 1.0)); float d = acos(clamp(dot(o, g), -1.0, 1.0)); vec3 dark = vec3(.010, .006, .005); float low = clamp(-(o.y - g.y) * 1.6 + .35, 0.0, 1.0);
    c = mix(uIris * (.25 + 1.5 * low), dark, smoothstep(uPupil + .10, uPupil - .12, d)); c = mix(c, dark, smoothstep(.72, 1.0, d));
    c = c * (tAmb(N, .9) * .9 + uSunC * clamp(nl * .7 + .3, 0.0, 1.0) * mix(.4, 1.0, sh)); vec3 R = reflect(-V, N); c += mix(uGround * .4, uSky * 1.2, smoothstep(-.1, .4, R.y)) * (.025 + .5 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0));
    c += (vec3(1.0, .97, .92) * smoothstep(.30, .22, length(o - normalize(vec3(.20, .36, 1.0)))) * .95 + vec3(.75, .85, 1.0) * smoothstep(.15, .10, length(o - normalize(vec3(-.22, -.32, 1.0)))) * .35) * uEyeLit;
  }
  gl_FragColor = tOut(c, vW, uFade);
}`;
  let eyeG = {};
  function eyeGeo(hi) {
    const key = hi ? 1 : 0; if (eyeG[key]) return eyeG[key]; const P = [], E = [], I = []; const add = (id, nu, nv, th) => { const b = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv * th, a = i / nu * Math.PI * 2, s = Math.sin(t); if (id < 2) P.push(s * Math.cos(a), s * Math.sin(a), Math.cos(t)); else { const sg = id < 4 ? 1 : -1; P.push(s * Math.cos(a), Math.cos(t) * sg, s * Math.sin(a) * sg); } E.push(id); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b + j * (nu + 1) + i; if (id < 2) I.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); else I.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } };
    const n = hi ? 24 : 12, m = hi ? 12 : 7; add(0, n, m, 2.2); add(1, n, m, 2.2); if (hi) for (const i of [2, 3, 4, 5]) add(i, 20, 8, Math.PI / 2 + .02);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('eid', new THREE.BufferAttribute(new Float32Array(E), 1)); g.setIndex(I); return eyeG[key] = g;
  }
  class Animal extends THREE.Object3D {
    /* data = TT.parseAnimal(...), tex = the coat's picture, o: { shells, iris:[r,g,b], lid:[r,g,b], dense, lean, curl, fuzz, pupil } */
    constructor(data, tex, o) {
      super(); o = Object.assign({}, data.H.meta.look || {}, o || {}); const H = data.H, nb = H.bones.length, v = x => ({ value: x }); this.H = H; this.look = o; this.rig = new TT.Rig(H); const e = H.eyes[0];
      const U = this.u = { uB: v(this.rig.P), uTex: v(tex), uHair: v(TT.noise3()), uFurT: v(TT.furMap(data)), uPlush: v(o.plush === undefined ? 1 : o.plush), uMid: v(new THREE.Vector3(...H.mid)), uHalf: v(H.half), uFur: v(H.fur), uShells: v(24), uLean: v(o.lean === undefined ? .7 : o.lean), uFuzz: v(o.fuzz || 1), uFill: TT.FILL, uFade: v(1), uDrag: v(new THREE.Vector3()),
        uStain: v(new THREE.Vector4(.16, .10, .055, 0)), uGlow: v(new THREE.Vector4(1, .9, .6, 0)), uHd: v(this.rig.headRows), uEyeC: v(new THREE.Vector3(...e.c)), uEyeF: v(new THREE.Vector3(...e.look)), uEyeR: v(e.r), uLids: v(this.rig.lids), uGaze: v(this.rig.gaze), uIris: v(new THREE.Color(...(o.iris || [.16, .075, .03]))), uLid: v(new THREE.Color(...(o.lid || [.5, .25, .12]))), uPupil: v(o.pupil || .5), uEyeLit: v(1) };
      const D = { NB3: nb * 3 }, one = { uFade: v(1) }; this.glass = null; this.kit = [];
      /* kit = what is needed to draw the same mesh again as glass (see fade) */
      const add = (g, m, ord) => { const x = new THREE.Mesh(g, TT.mat(Object.assign({}, m, { uniforms: Object.assign({}, U, one) }))); x.frustumCulled = false; x.renderOrder = ord; this.add(x); this.kit.push([x, m]); return x; };
      this.skin = add(data.geo, { vertexShader: VS, fragmentShader: FS, defines: D }, 2);
      this.data = data; this.lod = 0; this.cg = data.geos.map(g => { const ig = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); ig.setIndex(g.index); return ig; }); const ig = this.coatGeo = this.cg[0];
      this.coat = add(ig, { vertexShader: VS, fragmentShader: FS, defines: Object.assign({ SHELL: 1 }, D), alphaToCoverage: true }, 3);
      this.eyes = add(eyeGeo(!o.low), { vertexShader: EVS, fragmentShader: EFS, side: THREE.DoubleSide }, 2);
      this.shade = new THREE.Mesh(data.geos[data.geos.length > 1 ? 1 : 0], TT.depthMat({ uniforms: U, vertexShader: DVS, defines: D })); this.shade.frustumCulled = false; this.shade.matrixAutoUpdate = false; this.setShells(o.shells === undefined ? 24 : o.shells);
    }
    setShells(n) { n = Math.max(0, Math.round(n * (this.look.shellK || 1))); this.coat.visible = n > 0; this.coatGeo.instanceCount = n; this.u.uShells.value = Math.max(1, n); }
    /* 0 = all triangles, 1 and 2 = lighter shapes for animals further away */
    setLod(l) { l = Math.min(l, this.cg.length - 1); if (l === this.lod) return; this.lod = l; this.skin.geometry = this.data.geos[l]; this.coatGeo = this.coat.geometry = this.cg[l]; this.coatGeo.instanceCount = this.u.uShells.value; }
    setLook(tex, o) { this.u.uTex.value = tex; if (o.iris) this.u.uIris.value.setRGB(...o.iris); if (o.lid) this.u.uLid.value.setRGB(...o.lid); }
    /* see-through, 1 = not at all. When everything else is painted, first the animal's depth alone, then its colours just once for each point: no hair or leg shines through another */
    fade(k) {
      const on = k < .99; if (!on && !this.glass) return; this.u.uFade.value = on ? k : 1;
      if (!this.glass) this.glass = this.kit.map(([b, m]) => [{ uniforms: b.material.uniforms, transparent: true, colorWrite: false }, { uniforms: this.u, transparent: true, depthWrite: false, depthFunc: 4 /* equal */, alphaToCoverage: false }].map((q, i) => { const x = new THREE.Mesh(b.geometry, TT.mat(Object.assign({}, m, q))); x.frustumCulled = false; x.renderOrder = 60 + i; this.add(x); return x; }));
      this.kit.forEach(([b], i) => { b.material.visible = !on; for (const x of this.glass[i]) { x.visible = on && k > .015 && b.visible; x.geometry = b.geometry; } });
    }
    /* dt in seconds, s = what the animal is doing (see 25-rig.js) */
    pose(dt, s) { this.rig.pose(dt, s); }
    dispose() { for (const m of [this.skin, this.coat, this.eyes, this.shade].concat(...(this.glass || []))) m.material.dispose(); for (const g of this.cg) g.dispose(); }
  }
  TT.Animal = Animal;
})();
/* ==== src/gfx/25-rig.js ==== */
/* Moves an animal's bones. No clips: every pose is worked out from how fast it runs, how it steers, whether it is in the air, and so on.
   All bones rest with no turn, so a bone's own axes are the animal's axes (x left, y up, z forward). Feet are placed on the ground first, legs follow. */
(function () {
  'use strict';
  const PI = Math.PI, T2 = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, atan2 = Math.atan2, sqrt = Math.sqrt, max = Math.max, min = Math.min, clamp = TT.clamp, lerp = TT.lerp, ss = TT.sstep, D = PI / 180;
  const fr = x => x - Math.floor(x), wrap = a => { while (a > PI) a -= T2; while (a < -PI) a += T2; return a; };
  /* how each kind of animal runs. A model can override any of these in meta.gait */
  const GAIT = { cad: 3.1, reach: .27, back: .27, liftF: .13, liftH: .12, bounce: .060, pitch: 9, flex: 15, bound: .08, lead: .11, fore: .47, duty: .30, head: .8, wag: .5, flop: 1, tail: 1, hop: 0, roll: 3, crouch: .02 };
  /* birds run on the hind legs; the front leg bones are the wings. Switched on by meta.gait.bird. roll/yaw/lean in degrees, sway = how far the body moves over the standing foot, flap = beat of the wings while running, fold = turn from the modelled place to the folded one, rest = how far they stand off, spread = open in the air (radians), beat = beats in the air, swing = arms swing like a walker's, bob = nodding, sitDrop / sitPitch / sitFeet = sitting down, slide = lies down on the belly when s.slide is set */
  const BIRD = { cad: 4.6, reach: .11, back: .11, liftH: .07, bounce: .03, roll: 10, sway: .02, yaw: 10, lean: 14, dashLean: 12, duty: .46, flap: .5, rest: .08, fold: 0, spread: 1.3, beat: 42, swing: 0, bob: .018, head: .9, wag: .8, tail: 1, sitDrop: .13, sitPitch: -6, sitFeet: .07, slide: 0, slideY: .15 };
  class Rig {
    constructor(H) {
      const B = this.B = {}, n = this.n = H.bones.length; this.par = new Int8Array(n); this.q = new Float32Array(n * 3); this.off = new Float32Array(n * 3); this.add = new Float32Array(n * 3); this.L = new Float32Array(n * 9); this.R = new Float32Array(n * 9); this.T = new Float32Array(n * 3); this.P = new Float32Array(n * 12); this.scale = new Float32Array(n).fill(1);
      H.bones.forEach(([nm, p, q], i) => { B[nm] = i; this.par[i] = p; for (let k = 0; k < 3; k++) { this.q[i * 3 + k] = q[k]; this.off[i * 3 + k] = q[k] - (p >= 0 ? H.bones[p][2][k] : 0); } this.L[i * 9] = this.L[i * 9 + 4] = this.L[i * 9 + 8] = 1; });
      const gt = H.meta.gait || {}; this.g = Object.assign({}, GAIT, gt.bird ? BIRD : {}, gt); if (this.g.tailSit === undefined) this.g.tailSit = this.g.tailRest === -8 ? 14 : 0; /* the otter: its low tail goes flat on the ground when sitting */ this.headRows = [new THREE.Vector4(1, 0, 0, 0), new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 0, 1, 0)]; this.lids = new THREE.Vector3(-.9, 0, 0); this.gaze = new THREE.Vector2(0, 0);
      const pick = (a, y) => ({ x: a[0], y, z: a[2] }), pt = nm => { const i = B[nm] * 3; return [this.q[i], this.q[i + 1], this.q[i + 2]]; };
      this.legs = []; for (const sd of ['_L', '_R']) for (const fore of [1, 0]) {
        const J = fore ? ['farm', 'fleg', 'fpaw'] : ['thigh', 'shank', 'hock', 'hpaw'], b = J.map(x => B[x + sd]); if (b.some(x => x === undefined)) continue; const p = J.map(x => pt(x + sd)), last = p[p.length - 1], toe = [last[0], 0, last[2] + (fore ? .012 : .012)];
        const seg = (a, c) => ({ l: Math.hypot(c[1] - a[1], c[2] - a[2]), f: atan2(c[2] - a[2], c[1] - a[1]) }); this.legs.push({ fore, sd: sd === '_L' ? 1 : -1, b, p, toe, s1: seg(p[0], p[1]), s2: seg(p[1], p[2]), par: fore ? B.chest : B.hips, w: 0 });
      }
      if (this.g.bird) { this.bs = this.q[B.thigh_L * 3 + 1] / .285; this.bt = Math.random(); for (const l of this.legs) if (!l.fore) l.toe[2] += .045 * this.bs; }
      this.ph = Math.random(); this.t = Math.random() * 50; this.spring = {}; this.blink = 1 + Math.random() * 3; this.blinkT = -1; this.vy = 0; this.lastY = 0; this.v = 0; this.st = 0; this.lift = 0; this.lk = [0, 0]; this.ear = this.spr(); this.tl = [this.spr(), this.spr(), this.spr()]; this.happy = 0; this.sq = this.spr(); this.step = 0;
      this.pose(0, {});
    }
    spr() { return { x: 0, v: 0, y: 0, w: 0 }; }
    /* a damped spring pulled toward (tx, ty), pushed by (fx, fy) */
    sp(s, tx, ty, k, d, dt, fx, fy) { const n = dt > .02 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { s.v += ((tx - s.x) * k - s.v * d + (fx || 0)) * h; s.x += s.v * h; s.w += ((ty - s.y) * k - s.w * d + (fy || 0)) * h; s.y += s.w * h; } return s; }
    rot(i, x, y, z) { const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z), o = i * 9, L = this.L; /* Ry Rx Rz */ L[o] = c * e + d * b * f; L[o + 1] = -c * f + d * b * e; L[o + 2] = d * a; L[o + 3] = a * f; L[o + 4] = a * e; L[o + 5] = -b; L[o + 6] = -d * e + c * b * f; L[o + 7] = d * f + c * b * e; L[o + 8] = c * a; }
    mv(i, x, y, z) { const o = i * 3; this.add[o] = x; this.add[o + 1] = y; this.add[o + 2] = z; }
    fk(i) {
      const p = this.par[i], o = i * 9, L = this.L, R = this.R, T = this.T, a = i * 3, x = this.off[a] + this.add[a], y = this.off[a + 1] + this.add[a + 1], z = this.off[a + 2] + this.add[a + 2];
      if (p < 0) { for (let k = 0; k < 9; k++) R[o + k] = L[o + k]; T[a] = x; T[a + 1] = y; T[a + 2] = z; return; }
      const q = p * 9, b = p * 3; for (let r = 0; r < 3; r++) { const A = R[q + r * 3], C = R[q + r * 3 + 1], E = R[q + r * 3 + 2]; R[o + r * 3] = A * L[o] + C * L[o + 3] + E * L[o + 6]; R[o + r * 3 + 1] = A * L[o + 1] + C * L[o + 4] + E * L[o + 7]; R[o + r * 3 + 2] = A * L[o + 2] + C * L[o + 5] + E * L[o + 8]; T[a + r] = T[b + r] + A * x + C * y + E * z; }
    }
    /* put a foot at (x, y, z) in the animal's ground space; paw = how far the foot is tipped toe-down, met = the same for the bone above it (hind legs) */
    leg(l, x, y, z, paw, met) {
      const R = this.R, T = this.T, p = l.par, o = p * 9, a = p * 3, A = l.p[0], P0 = l.p, i0 = l.b[0] * 3, ox = this.off[i0], oy = this.off[i0 + 1], oz = this.off[i0 + 2];
      const ax = T[a] + R[o] * ox + R[o + 1] * oy + R[o + 2] * oz, ay = T[a + 1] + R[o + 3] * ox + R[o + 4] * oy + R[o + 5] * oz, az = T[a + 2] + R[o + 6] * ox + R[o + 7] * oy + R[o + 8] * oz;
      const n = P0.length - 1, last = P0[n]; let dy = last[1] - l.toe[1], dz = last[2] - l.toe[2], c = cos(paw), s = sin(paw), jy = y + dy * c - dz * s, jz = z + dy * s + dz * c;
      if (!l.fore) { dy = P0[2][1] - last[1]; dz = P0[2][2] - last[2]; c = cos(met); s = sin(met); jy += dy * c - dz * s; jz += dy * s + dz * c; }
      const wx = x - ax, wy = jy - ay, wz = jz - az, ex = R[o] * wx + R[o + 3] * wy + R[o + 6] * wz; let ey = R[o + 1] * wx + R[o + 4] * wy + R[o + 7] * wz; const ez = R[o + 2] * wx + R[o + 5] * wy + R[o + 8] * wz;
      const rx = P0[n][0] - A[0], sp = atan2(ex - rx, -ey) * .9; ey = -sqrt(ey * ey + (ex - rx) * (ex - rx)); const l1 = l.s1.l, l2 = l.s2.l, d = clamp(sqrt(ey * ey + ez * ez), abs(l1 - l2) + .01, (l1 + l2) * .9995), an = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), fA = atan2(ez, ey);
      const f1 = l.fore ? fA + an : fA - an, by = l1 * cos(f1), bz = l1 * sin(f1), k = d / max(1e-4, sqrt(ey * ey + ez * ez)), f2 = atan2(ez * k - bz, ey * k - by), r1 = wrap(f1 - l.s1.f), r2 = wrap(f2 - l.s2.f), pp = this.bodyPitch(p);
      this.rot(l.b[0], r1, 0, sp); this.rot(l.b[1], wrap(r2 - r1), 0, 0); if (l.fore) this.rot(l.b[2], wrap(paw - pp - r2), 0, 0); else { this.rot(l.b[2], wrap(met - pp - r2), 0, 0); this.rot(l.b[3], wrap(paw - met), 0, 0); } for (const b of l.b) this.fk(b);
    }
    bodyPitch(p) { const o = p * 9; return atan2(-this.R[o + 5], this.R[o + 8]); }
    /* s: v = speed (0 still, 1 full run), steer -1..1 (right +), air 0/1, vy = rising speed, look [yaw, pitch], happy 0..1, tumble 0..1, dash 0..1, sit 0..1, wag 0..1, still = no breathing */
    pose(dt, s) {
      const B = this.B, g = this.g; dt = min(dt, .05); this.t += dt; const t = this.t; this.v = TT.damp(this.v, s.v || 0, 7, dt); this.st = TT.damp(this.st, s.steer || 0, 9, dt); this.lift = TT.damp(this.lift, s.air ? 1 : 0, s.air ? 16 : 13, dt); this.happy = TT.damp(this.happy, s.happy || 0, 6, dt); this.dash = TT.damp(this.dash || 0, s.dash || 0, 6, dt); this.sit = TT.damp(this.sit || 0, s.sit || 0, 5, dt);
      const v = this.v, run = ss(.02, .32, v), fast = ss(.25, .95, v), air = this.lift, st = this.st, idle = 1 - run, amp = run * (.42 + .58 * fast) * (1 + .12 * this.dash), sit = this.sit * idle;
      const cad = g.cad * (.52 + .48 * min(v, 1.1)) * (1 + .1 * this.dash); if (s.phase !== undefined) this.ph = s.phase; else if (run > .001) this.ph = fr(this.ph + cad * dt * (1 - .72 * air)); const ph = this.ph, w = ph * T2;
      const br = s.still ? 0 : sin(t * 2.3) * idle, gr = amp * (1 - air); if (g.bird) return this.bird(dt, s, { v, run, fast, air, st, idle, amp, sit, ph, w, br, gr });
      /* body: up in the two flights of a gallop, nose up after the hind legs push, back rounded when the legs gather */
      const hop = g.hop, up = (cos(w - T2 * .93) * .62 + cos(2 * w - T2 * .74) * .38 * (1 - hop)) * g.bounce * gr * (1 + hop * .9) + (hop ? max(0, sin(w - T2 * .16)) * .05 * hop * gr : 0), pit = -cos(w - T2 * .29) * g.pitch * D * gr, fx = cos(w - T2 * .91) * g.flex * D * gr;
      const vy = clamp((s.vy || 0) * .035, -.5, .6) * air, tum = s.tumble || 0; this.sp(this.sq, 0, 0, 190, 15, dt, s.kick || 0, 0); const sq = clamp(this.sq.x, -.35, .35), low = -g.crouch * run;
      this.rot(B.root, 0, 0, 0); this.mv(B.root, 0, 0, 0); this.fk(B.root);
      this.mv(B.hips, 0, up + low + br * .004 - sit * .165 * (this.q[B.hips * 3 + 1] / .47) - sq * .16, sit * .03); this.rot(B.hips, pit - fx - vy * .8 - sit * .62, st * -.10 * run + sin(w) * .02 * gr, sin(w + 1.2) * g.roll * D * gr * .6 + st * .06 * run); this.fk(B.hips);
      this.rot(B.spine, fx * .85 + sit * .10, st * -.12 * run, sin(w) * g.roll * D * gr * -.3); this.fk(B.spine); this.rot(B.chest, fx * .60 + sit * .16 + vy * .1, st * -.16 * run, 0); this.fk(B.chest);
      const cp = this.bodyPitch(B.chest), look = s.look || [0, 0]; this.lk[0] = TT.damp(this.lk[0], look[0], 6, dt); this.lk[1] = TT.damp(this.lk[1], look[1], 6, dt);
      const hy = -st * .34 * run + this.lk[0], hp = -cp * g.head + this.lk[1] - .05 * fast + .10 * vy * 2 + sin(w * 1 + .8) * .05 * gr + br * .012, hr = st * .10 * run + this.lk[0] * (s.tilt || 0);
      this.rot(B.neck, hp * .5 + (g.neck || 0) * fast * D, hy * .45, hr * .4); this.fk(B.neck); this.rot(B.head, hp * .5 - (g.neck || 0) * fast * D, hy * .55, hr * .6); this.fk(B.head); if (B.jaw !== undefined) { const open = (s.pant || 0) * (.5 + .5 * sin(t * 17)) * .10 + (s.pant || 0) * .12 + (s.mouth || 0) * .35; this.rot(B.jaw, open, 0, 0); this.fk(B.jaw); }
      /* ears and tail trail behind the body on springs */
      const hyp = this.T[B.head * 3 + 1] + (s.y || 0), acc = dt > 0 ? clamp(((hyp - this.lastY) / dt - this.vy) / dt, -60, 60) : 0; if (dt > 0) { this.vy = (hyp - this.lastY) / dt; this.lastY = hyp; }
      const wind = fast * .30 + this.dash * .22, fl = g.flop; this.sp(this.ear, wind + vy * -.4, st * -.25 * run, 130, 11, dt, acc * -.55 * fl, 0); const tw = s.twitch || 0;
      for (const sd of [['_L', 1], ['_R', -1]]) { const e = B['ear' + sd[0]], e2 = B['ear2' + sd[0]]; if (e === undefined) continue; const x = this.ear.x * (sd[1] > 0 ? 1 : .92), k = tw * (sd[1] === (s.twSide || 1) ? 1 : 0) * sin(t * 40) * .22; this.rot(e, -x * .55 + (g.earBack || 0) * fast * -D, this.ear.y * .3, sd[1] * (-x * .30 * fl + (g.earOut || 0) * D * fast) + k); this.fk(e); if (e2 !== undefined) { this.rot(e2, -x * .75, 0, sd[1] * -x * .35 * fl + k); this.fk(e2); } }
      const wg = (s.wag === undefined ? .25 * idle + .10 : s.wag) * g.wag, ws = sin(t * (9 + 5 * (s.wag || 0))) * wg; let up2 = 0; for (let i = 0; i < 3; i++) { const b = B['tail' + (i ? i + 1 : '')]; if (b === undefined) continue; const q = this.sp(this.tl[i], (fast * (g.tailUp || 0) + (g.tailRest || 0) * idle + (g.tailSit || 0) * sit) * D + vy * .5, ws * (.6 + .5 * i) + st * .35 * run, 90 - 18 * i, 8 - i, dt, acc * -.30 * g.tail * (1 + i * .4), 0); this.rot(b, -clamp(q.x, -.9, .9) * (i ? .8 : 1), clamp(q.y, -1, 1), 0); this.fk(b); }
      /* legs */
      const F0 = g.fore, hd = g.duty;
      for (const l of this.legs) {
        const off = l.fore ? F0 + (l.sd > 0 ? 0 : g.lead) : (l.sd > 0 ? 0 : g.bound), p = fr(ph - off), du = hd * (l.fore ? 1.05 : 1), sc = l.p[0][1] / .42, A1 = g.reach * sc * amp, A2 = g.back * sc * amp; let z, y, pw, mt;
        if (p < du) { const k = p / du; z = lerp(A1, -A2, k); y = 0; const off2 = ss(.62, 1, k); pw = off2 * .85 * amp; mt = lerp(-.12, .62, k) * amp; y = off2 * .015; if (!l.fore) y += off2 * .02; }
        else { const k = (p - du) / (1 - du), e = k * k * (3 - 2 * k), H = (l.fore ? g.liftF : g.liftH) * sc * (.35 + .65 * amp) * min(1, amp * 3); z = lerp(-A2, A1, e); y = H * sin(PI * Math.pow(k, .82)); const fl2 = 1 - ss(.45, .95, k); pw = (l.fore ? 1.45 : 1.05) * fl2 * amp - .22 * ss(.55, .9, k) * (1 - ss(.92, 1, k)) * amp; mt = (l.fore ? 0 : lerp(.75, -.12, ss(.1, .9, k))) * amp; }
        /* in the air: front legs reach, hind legs stretch back while rising, all reach down to land */
        if (air > .01) { const up3 = clamp(.5 + (s.vy || 0) * .08, 0, 1), zz = l.fore ? lerp(.10, .24, up3) : lerp(.02, -.30, up3), yy = l.fore ? lerp(.02, .17, up3) : lerp(.02, .12, up3), a = air; z = lerp(z, zz * sc, a); y = lerp(y, yy * sc, a); pw = lerp(pw, l.fore ? lerp(-.1, .7, up3) : lerp(0, 1.2, up3), a); mt = lerp(mt, l.fore ? 0 : lerp(0, .9, up3), a); }
        let x = l.toe[0] + st * .03 * run * -1 * gr, zc = l.toe[2]; if (sit > 0 && !l.fore) { z += .17 * sit; x += l.sd * .035 * sit; mt += -1.05 * sit; } const paw = s.paw && l.fore && l.sd === (s.pawSide || 1) ? s.paw : 0; if (paw) { y += (.22 + .03 * sin(t * 14)) * paw * sc; z += .20 * paw * sc; pw += .5 * paw; }
        this.leg(l, x, y, zc + z, pw, mt);
        const down = p < du && air < .3; if (down && !l.dn && run > .3) this.step++; l.dn = down; l.ground = down;
      }
      this.face(dt, s, idle); this.palette(s);
    }
    /* two legs: a quick waddle, the body tips over the foot that stands, the head stays calm. o = the numbers pose() has worked out */
    bird(dt, s, o) {
      const B = this.B, g = this.g, t = this.t, { run, fast, air, st, idle, amp, sit, ph, w, br, gr } = o, hap = this.happy * (1 - air) * idle, dash = this.dash * run, du = g.duty, c0 = w - du * PI, H0 = this.q[B.hips * 3 + 1], sl = this.sld = TT.damp(this.sld || 0, g.slide ? s.slide || 0 : 0, 9, dt), on = 1 - sl;
      const vy = clamp((s.vy || 0) * .035, -.5, .6) * air; this.sp(this.sq, 0, 0, 190, 15, dt, s.kick || 0, 0); const sq = clamp(this.sq.x, -.35, .35), hw = t * 7.5, roll = (-cos(c0) * g.roll * D * gr + st * .10 * run) * on + sin(hw) * .10 * hap * (1 - sit) + sin(t * 5) * .05 * sl, yaw = sin(c0) * g.yaw * D * gr * on - st * .16 * run;
      const lean = (g.lean * fast * .75 + g.lean * .25 * run + g.dashLean * dash) * D * (1 - air * .55) - vy * .55 + sit * g.sitPitch * D - hap * .06, up = (-cos(2 * c0) * g.bounce * (.4 + .6 * fast) * gr + g.bounce * .4 * gr) * on + abs(sin(hw)) * .014 * hap * (1 - sit);
      this.rot(B.root, 0, 0, 0); this.mv(B.root, 0, 0, 0); this.fk(B.root);
      this.mv(B.hips, cos(c0) * g.sway * gr * on - sin(hw) * .012 * hap, lerp(up + br * .003 - sit * g.sitDrop - sq * .13 - run * .008, g.slideY - H0, sl), -lean * .05 - sl * .10); this.rot(B.hips, lerp(lean, 1.36 - vy * .5, sl), yaw, roll); this.fk(B.hips);
      this.rot(B.spine, br * .008 + sq * .2, -st * .06 * run, -roll * .25); this.fk(B.spine); this.rot(B.chest, br * .012 - sl * .10 + vy * .15, -yaw * .5 - st * .08 * run, -roll * .25); this.fk(B.chest);
      const cp = this.bodyPitch(B.chest), look = s.look || [0, 0]; this.lk[0] = TT.damp(this.lk[0], look[0], 6, dt); this.lk[1] = TT.damp(this.lk[1], look[1], 6, dt);
      /* the head is held level and nods forward with each step */
      const nod = sin(2 * c0 + .6) * gr * on, hy = -st * .32 * run + this.lk[0] - yaw * .45, hp = -cp * g.head + this.lk[1] + .10 * vy * 2 + nod * .045 - .03 * fast + br * .012 - hap * (.10 + .07 * sin(t * 6)) + sit * .02, hr = -roll * .42 + st * .08 * run + this.lk[0] * (s.tilt || 0) + sin(hw + .8) * .10 * hap;
      this.mv(B.neck, 0, sl * -.01, (nod * g.bob) + .012 * fast); this.rot(B.neck, hp * .5, hy * .45, hr * .5); this.fk(B.neck); this.rot(B.head, hp * .5, hy * .55, hr * .5); this.fk(B.head);
      if (B.jaw !== undefined) { const q = s.pant || 0; this.rot(B.jaw, q * (.05 + .07 * max(0, sin(t * 13)) * (sin(t * 1.9) > .1 ? 1 : 0)) + (s.mouth || 0) * .34, 0, 0); this.fk(B.jaw); }
      const hyp = this.T[B.head * 3 + 1] + (s.y || 0), acc = dt > 0 ? clamp(((hyp - this.lastY) / dt - this.vy) / dt, -60, 60) : 0; if (dt > 0) { this.vy = (hyp - this.lastY) / dt; this.lastY = hyp; }
      for (const sd of ['_L', '_R']) for (const e of ['ear', 'ear2']) { const b = B[e + sd]; if (b !== undefined) { this.rot(b, 0, 0, 0); this.fk(b); } }
      const wg = (s.wag === undefined ? .15 * idle + .10 : s.wag) * g.wag, ws = sin(t * (12 + 7 * (s.wag || 0))) * wg; for (let i = 0; i < 3; i++) { const b = B['tail' + (i ? i + 1 : '')]; if (b === undefined) continue; const q = this.sp(this.tl[i], vy * .5 + lean * .35, ws * (.5 + .25 * i) - yaw * 1.1 + st * .2 * run, 110 - 18 * i, 9 - i, dt, acc * -.22 * g.tail, 0); this.rot(b, -clamp(q.x, -.6, .6) * (i ? .6 : 1), clamp(q.y, -.8, .8), 0); this.fk(b); }
      /* wings: now and then a small shake when standing; half open and beating when running; swept back in a dash; wide and quick in the air */
      const sh = fr(t / 6.1 + this.bt), shk = s.still ? 0 : sin(PI * clamp(sh * 9, 0, 1)) * idle * (1 - hap) * (1 - sit), bf = sin(t * g.beat), hb = sin(t * 25);
      for (const sd of [1, -1]) {
        const k = sd > 0 ? '_L' : '_R', a = B['farm' + k], b = B['fleg' + k], c = B['fpaw' + k]; if (a === undefined) continue; const wv = s.paw && sd === (s.pawSide || 1) ? s.paw : 0, rb = sin(w * 2 + .5) * .5 + .5, arm = sin(c0) * sd * g.swing * gr;
        let z = g.rest * run + g.flap * gr * (.35 + .65 * rb) * (1 - .35 * dash) + max(0, -sd * st) * .35 * run + hap * (.62 + .42 * hb) + shk * (.35 + .25 * sin(t * 30)) + sit * .10 * (1 - hap) + br * .015, x = arm + dash * .62 + fast * .12, y = 0, e = -g.flap * gr * .35 * cos(w * 2 + .5) - hap * .28 * cos(t * 25);
        z = lerp(z, g.spread + .58 * bf, air); x = lerp(x, -.10 + .10 * cos(t * g.beat), air); e = lerp(e, -.40 * cos(t * g.beat), air); if (sl) { z = lerp(z, .75 + .14 * sin(t * 6 + sd), sl); x = lerp(x, .30, sl); e *= on; } if (wv) { z = lerp(z, 1.75 + .32 * sin(t * 14), wv); x = lerp(x, -.25, wv); e = lerp(e, -.2 * cos(t * 14), wv); }
        this.rot(a, x, y, sd * (z + g.fold)); this.fk(a); if (b !== undefined) { this.rot(b, 0, 0, sd * e); this.fk(b); } if (c !== undefined) { this.rot(c, 0, 0, sd * e * 1.2); this.fk(c); }
      }
      for (const l of this.legs) {
        if (l.fore) continue; const p = fr(ph - (l.sd > 0 ? 0 : .5)), sc = this.bs, A1 = g.reach * amp * (1 + .1 * dash), A2 = g.back * amp * (1 + .2 * dash); let z, y = 0, pw, mt;
        if (p < du) { const k = p / du; z = lerp(A1, -A2, k); const e = ss(.55, 1, k); pw = e * .75 * amp; mt = lerp(-.22, .50, k) * amp; }
        else { const k = (p - du) / (1 - du), e = k * k * (3 - 2 * k), f = 1 - ss(.30, .85, k); z = lerp(-A2, A1, e); y = g.liftH * (.35 + .65 * amp) * min(1, amp * 3) * sin(PI * Math.pow(k, .85)); pw = .75 * amp * (1 - ss(0, .5, k)) + sin(PI * min(1, k * 1.6)) * .55 * amp - .38 * ss(.45, .85, k) * (1 - ss(.88, 1, k)) * amp; mt = lerp(.55, -.22, e) * amp + .25 * sin(PI * k) * amp * f; }
        if (air > .01) { const u = clamp(.5 + (s.vy || 0) * .08, 0, 1), kick = sin(t * 17 + l.sd * 1.57) * .025; z = lerp(z, lerp(.055, -.105, u) * sc + kick, air); y = lerp(y, lerp(.015, .055, u) * sc, air); pw = lerp(pw, lerp(-.42, 1.05, u), air); mt = lerp(mt, lerp(-.25, .65, u), air); }
        let x = l.toe[0] - st * .02 * gr + sin(hw) * -.0 * hap; const hs = hap * (1 - sit) * max(0, sin(hw) * -l.sd); y += hs * .035 * sc; pw += hs * -.25; if (sit > 0) { z += g.sitFeet * sit; y += .022 * sit; x += l.sd * .018 * sit; pw += -.62 * sit; mt += -.85 * sit; }
        if (sl) { z = lerp(z, -(H0 + .10) * .95 + sin(t * 9 + l.sd) * .015, sl); y = lerp(y, .05, sl); pw = lerp(pw, 1.75, sl); mt = lerp(mt, 1.3, sl); }
        /* the foot turns about the ball of the foot, which stays on the ground when the heel comes up */
        this.leg(l, x, y, l.toe[2] + z, pw, mt); const down = p < du && air < .3 && sl < .5; if (down && !l.dn && run > .3) this.step++; l.dn = down; l.ground = down;
      }
      this.face(dt, s, idle); this.palette(s);
    }
    face(dt, s, idle) {
      this.blink -= dt; if (this.blink < 0) { this.blink = 1.6 + Math.random() * 3.6; this.blinkT = 0; } let c = 0; if (this.blinkT >= 0) { this.blinkT += dt / .17; c = sin(PI * min(1, this.blinkT)); if (this.blinkT >= 1) this.blinkT = -1; } if (s.eyes !== undefined) c = max(c, s.eyes);
      const hp = this.happy, g = this.g, op = (g.lidOpen || 58) * D; this.lids.x = lerp(lerp(-op, -op * .72, hp), .30, c); this.lids.y = lerp(lerp(-1.15, -.42, hp), -.20, c); const lk = s.gaze || [0, 0]; this.gaze.x = TT.damp(this.gaze.x, lk[0] + this.st * -.16, 9, dt); this.gaze.y = TT.damp(this.gaze.y, lk[1], 9, dt);
    }
    palette() {
      const n = this.n, R = this.R, T = this.T, q = this.q, P = this.P; for (let i = 0; i < n; i++) { const o = i * 9, a = i * 3, d = i * 12, x = q[a], y = q[a + 1], z = q[a + 2]; for (let r = 0; r < 3; r++) { const A = R[o + r * 3], C = R[o + r * 3 + 1], E = R[o + r * 3 + 2]; P[d + r * 4] = A; P[d + r * 4 + 1] = C; P[d + r * 4 + 2] = E; P[d + r * 4 + 3] = T[a + r] - (A * x + C * y + E * z); } }
      const h = this.B.head * 12; for (let r = 0; r < 3; r++) this.headRows[r].set(P[h + r * 4], P[h + r * 4 + 1], P[h + r * 4 + 2], P[h + r * 4 + 3]);
    }
  }
  TT.Rig = Rig;
})();
/* ==== src/gfx/30-ground.js ==== */
/* The land: road, edges and hills in one ribbon that follows the track, cut into pieces so that only the near ones are drawn. */
(function () {
  'use strict';
  const { clamp, lerp, sstep, fbm, noise } = TT, CH = 12, OFF = [.16, .5, 1.0, 1.8, 3, 4.6, 6.8, 9.8, 14, 20, 29, 42, 60], RC = 10;
  TT.CHUNK = CH;
  /* height of the land beside the road. e = distance beyond the road's edge, sd = side (-1 left, 1 right). W.land: { hill, rough, ditch, left, right } */
  TT.landY = function (W, s, e, sd) {
    const L = W.land, a = Math.max(0, e), k = sstep(1.2, 9, a), far = sstep(9, 46, a), q = sd > 0 ? 40.5 : 0; let y = -(L.ditch || 0) * Math.sin(clamp(a / 2.6, 0, 1) * Math.PI) + (L.lip || 0) * sstep(0, .5, a) * (1 - sstep(.8, 2.4, a));
    y += k * ((fbm(s * .045 + q, a * .06 + 3, 3) - .42) * (L.rough === undefined ? 2.4 : L.rough)) + far * ((fbm(s * .017 + q, a * .02 + 9, 3) - .30) * (L.hill === undefined ? 14 : L.hill)); const sl = sd < 0 ? L.left : L.right; if (sl) y += sl(s, a, y) || 0; return y;
  };
  /* folds the far land on the inside of a bend so that it never crosses itself */
  const fold = (e, hw, kin) => { if (kin <= .0005) return e; const R = 1 / kin - hw - .8; return R <= 0 ? Math.min(e, .3) : e < R * .45 ? e : R * .45 + (R * .55) * (1 - Math.exp(-(e - R * .45) / (R * .55))); };
  /* brooks that cross the road (T.dips = [{ s, hl }]): how deep the land is cut at a point, 0..1. The banks get wider away from the road */
  const DEEP = TT.DEEP = 1.15; let dipO = null;
  TT.dipAt = function (T, s, e) { let k = 0; if (T.dips) for (const d of T.dips) { const u = Math.abs(s - d.s) / d.hl; if (u < 5) { const q = 1 - sstep(.80, 1.03 + Math.max(0, e) * .045, u); if (q > k) { k = q; dipO = d; } } } return k; };
  TT.sidePos = function (T, W, s, x, o) { side(T, W, s, x, o); const k = TT.dipAt(T, s, o.e); o.dip = k; if (k > 0) o.y = lerp(o.y, T.val(T.Y, dipO.s) - DEEP, k); return o; };
  const side = function (T, W, s, x, o) {                 // a point beside or on the road, on the land. x to the right; o.e = distance beyond the edge
    const hw = T.val(T.hw, s), sd = x < 0 ? -1 : 1, e = Math.abs(x) - hw; if (e <= 0) { T.pos(s, x, 0, o); o.e = e; return o; } const kin = T.val(T.kap, s) * sd, f = fold(e, hw, kin); T.pos(s, sd * hw, 0, o); const yaw = T.val(T.yaw, s); o.x += -Math.cos(yaw) * sd * f; o.z += Math.sin(yaw) * sd * f; o.y += TT.landY(W, s, e, sd) - T.val(T.bank, s) * sd * f * .35 * (1 - sstep(0, 8, e)); o.e = e; return o;
  };
  const VS = `
attribute vec4 tc; varying vec3 vN, vW; varying vec4 vT; varying float vF;
void main(){ vN = normal; vT = tc; vec3 w = position; vW = w; gl_Position = projectionMatrix * tView(w); }`;
  const FS = `
uniform sampler2D uRoadT, uLandT, uRoadN, uLandN; uniform sampler3D uHair; uniform vec4 uRut; uniform vec3 uLandA, uLandB, uRoadC, uEdgeC; uniform vec4 uGP; varying vec3 vN, vW; varying vec4 vT;
void main(){
  float d = length(vW - cameraPosition), far = smoothstep(18.0, 70.0, d); vec2 rn = texture(uHair, vec3(vW.xz * .021, .3)).rg, r2 = texture(uHair, vec3(vW.xz * .0031, .7)).rg;
  float e = vT.x + (rn.r - .5) * uGP.x + (rn.g - .5) * uGP.x * .6; vec4 rt = texture2D(uRoadT, vec2(vT.z, vT.y) * uGP.y), lt = texture2D(uLandT, vW.xz * uGP.z);
  rt.rgb = rt.rgb * (rt.rgb * (rt.rgb * .305306 + .682171) + .012523); lt.rgb = lt.rgb * (lt.rgb * (lt.rgb * .305306 + .682171) + .012523);
  float k = smoothstep(-.30, .30, e + (lt.a - rt.a) * .55); vec3 land = lt.rgb * mix(uLandA, uLandB, smoothstep(.25, .75, r2.r * .6 + rn.g * .4)) * (.88 + .24 * r2.g), road = rt.rgb * uRoadC * (.92 + .16 * rn.g);
  float hw = max(abs(vT.z) - vT.x, .5), rx = abs(vT.z) / hw, wv = (texture(uHair, vec3(vT.y * .006, vT.z * .004, .15)).r - .5) * .34, rt1 = exp(-pow((rx - uRut.y + wv) * 6.5, 2.0)), mid = exp(-pow((rx + wv * .6) * 4.6, 2.0)); rt1 *= smoothstep(.25, .6, rn.r + .28); road = mix(road, road * vec3(1.10, 1.08, 1.05), rt1 * uRut.x); road = mix(road, road * vec3(.84, .86, .80), mid * uRut.z * smoothstep(.35, .65, rn.g));
  road *= mix(1.0, .82, smoothstep(-1.3, -.1, vT.x)); road = mix(road, road * uEdgeC, smoothstep(-.9, .1, e)); vec3 c = mix(road, land, k); float h = mix(rt.a, lt.a, k);
  vec2 nr = texture2D(uRoadN, vec2(vT.z, vT.y) * uGP.y).rg - .5, nl = texture2D(uLandN, vW.xz * uGP.z).rg - .5; vec3 N = normalize(vN), q1 = cross(dFdy(vW), N), q2 = cross(N, dFdx(vW)); vec2 u1 = dFdx(vT.zy), u2 = dFdy(vT.zy); vec3 Tx = q1 * u1.x + q2 * u2.x, Ty = q1 * u1.y + q2 * u2.y; float il = inversesqrt(max(max(dot(Tx, Tx), dot(Ty, Ty)), 1e-12)); vec3 gR = (Tx * nr.x + Ty * nr.y) * il, gL = vec3(nl.x, 0.0, nl.y); N = normalize(N + mix(gR, gL, k) * uGP.w * (1.0 - far * .8));
  float nk = smoothstep(12.0, 2.5, d); if (nk > .01) { vec2 g1 = texture(uHair, vec3(vW.xz * .83, .42)).rg, g2 = texture(uHair, vec3(vW.xz * 2.7, .77)).rg; float gr = (g1.r - .5) * .8 + (g2.g - .5) * 1.0; c *= 1.0 + gr * .60 * nk; }
  float ao = vT.w, sh = tShadow(vW + N * .04); gl_FragColor = tOut(tLight(c, N, ao, .12, sh), vW, 1.0);
}`;
  const flat = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; };
  /* the slope of a ground picture's height (its see-through channel), worked out once: gives stones and blades of grass a lit and a dark side */
  TT.slopeTex = function (tex, st) {
    const im = tex.image, n = im.width, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, n, n).data; let h = new Float32Array(n * n), g = new Float32Array(n * n); const w = v => (v + n) % n; for (let i = 0; i < n * n; i++) h[i] = d[i * 4 + 3] / 255;
    for (let p = 0; p < 2; p++) { for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) g[y * n + q] = (h[y * n + w(q - 1)] + 2 * h[y * n + q] + h[y * n + w(q + 1)]) / 4; for (let y = 0; y < n; y++) { const a = w(y - 1) * n, b = y * n, e = w(y + 1) * n; for (let q = 0; q < n; q++) h[b + q] = (g[a + q] + 2 * g[b + q] + g[e + q]) / 4; } }
    const o = new Uint8Array(n * n * 4), k = (st || 5) * 127; for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) { const i = (y * n + q) * 4; o[i] = clamp(128 + (h[y * n + w(q - 1)] - h[y * n + w(q + 1)]) * k, 0, 255); o[i + 1] = clamp(128 + (h[w(y - 1) * n + q] - h[w(y + 1) * n + q]) * k, 0, 255); o[i + 3] = 255; }
    const t = new THREE.DataTexture(o, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  };
  class Ground {
    /* W = world description (see worlds/), tex = { road, land } pictures: colour + height in alpha */
    constructor(T, W, tex) {
      this.T = T; this.W = W; this.group = new THREE.Group(); const g = W.ground, V3 = a => ({ value: new THREE.Vector3(...a) }); this.u = { uRoadT: { value: tex.road || flat(196, 160, 120, 128) }, uLandT: { value: tex.land || flat(120, 150, 70, 128) }, uRoadN: { value: tex.roadN || flat(128, 128, 0, 255) }, uLandN: { value: tex.landN || flat(128, 128, 0, 255) }, uRut: { value: new THREE.Vector4(...(g.rut || [.9, .46, .5, 0])) }, uHair: { value: TT.noise3() }, uLandA: V3(g.a), uLandB: V3(g.b), uRoadC: V3(g.road), uEdgeC: V3(g.edge || [1, 1, 1]), uGP: { value: new THREE.Vector4(g.ragged === undefined ? 1.1 : g.ragged, 1 / (g.roadSize || 4), 1 / (g.landSize || 4), g.bump === undefined ? 1.5 : g.bump) } };
      this.mat = TT.mat({ uniforms: this.u, vertexShader: VS, fragmentShader: FS }); this.parts = []; const n = Math.ceil((T.s1 - T.s0) / CH); for (let i = 0; i < n; i++) this.parts.push(null);
    }
    build(i) {
      const T = this.T, W = this.W, s0 = T.s0 + i * CH, ss = []; for (let r = 0; r < 13; r++) ss.push(s0 + r * CH / 12); for (const d of T.dips || []) for (const u of [-1.13, -1.03, -.97, -.91, -.85, -.79, -.4, 0, .4, .79, .85, .91, .97, 1.03, 1.13]) { const q = d.s + u * d.hl; if (q > s0 + .05 && q < s0 + CH - .05) ss.push(q); } ss.sort((a, b) => a - b); for (let r = ss.length - 2; r > 0; r--) if (ss[r + 1] - ss[r] < .035) ss.splice(r, 1);
      const rows = ss.length, no = OFF.length, cols = RC + 1 + no * 2, P = new Float32Array(rows * cols * 3), N = new Float32Array(rows * cols * 3), C = new Float32Array(rows * cols * 4), I = new Uint16Array((rows - 1) * (cols - 1) * 6), o = {}, a = {}, b = {}, c = {}, d = {}; let k = 0;
      const shade = this.shade;                         // darker under trees and beside houses: f(s, x) -> 0..1
      for (let r = 0; r < rows; r++) { const s = Math.min(ss[r], T.s1 - .01), hw = T.val(T.hw, s), ds = TT.dipAt(T, s - .3, 0) + TT.dipAt(T, s + .3, 0) + TT.dipAt(T, s, 0) > .01 ? .06 : .4; for (let q = 0; q < cols; q++, k++) { let x; if (q < no) x = -hw - OFF[no - 1 - q]; else if (q <= no + RC) x = -hw + 2 * hw * (q - no) / RC; else x = hw + OFF[q - no - RC - 1]; TT.sidePos(T, W, s, x, o); P[k * 3] = o.x; P[k * 3 + 1] = o.y; P[k * 3 + 2] = o.z; const h = Math.max(.12, Math.abs(x) * .03); TT.sidePos(T, W, s, x - h, a); TT.sidePos(T, W, s, x + h, b); TT.sidePos(T, W, s - ds, x, c); TT.sidePos(T, W, s + ds, x, d); const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = d.x - c.x, vy = d.y - c.y, vz = d.z - c.z; let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } const l = Math.hypot(nx, ny, nz) || 1; N[k * 3] = nx / l; N[k * 3 + 1] = ny / l; N[k * 3 + 2] = nz / l; C[k * 4] = o.e; C[k * 4 + 1] = s; C[k * 4 + 2] = x; C[k * 4 + 3] = (shade ? shade(s, x) : 1) * (1 - .55 * o.dip); } }
      k = 0; for (let r = 0; r < rows - 1; r++) for (let q = 0; q < cols - 1; q++) { const v = r * cols + q; I[k++] = v; I[k++] = v + 1; I[k++] = v + cols; I[k++] = v + 1; I[k++] = v + cols + 1; I[k++] = v + cols; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('tc', new THREE.BufferAttribute(C, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; this.group.add(m); return this.parts[i] = m;
    }
    /* makes one piece that will be needed later. false = there is nothing left to do */
    next(s) { const T = this.T, i0 = Math.max(0, Math.floor((s - 16 - T.s0) / CH)), i1 = Math.min(this.parts.length - 1, T.len > 5000 ? i0 + 22 : 1e9); for (let i = i0; i <= i1; i++) if (!this.parts[i]) { this.build(i); return true; } return false; }
    /* shows the pieces between two places on the track */
    show(a, b) { const T = this.T, i0 = Math.max(0, Math.floor((a - T.s0) / CH)), i1 = Math.min(this.parts.length - 1, Math.floor((b - T.s0) / CH)); for (let i = 0; i < this.parts.length; i++) { const on = i >= i0 && i <= i1; if (on && !this.parts[i]) this.build(i); if (this.parts[i]) this.parts[i].visible = on; } }
    dispose() { for (const m of this.parts) if (m) m.geometry.dispose(); this.mat.dispose(); }
  }
  TT.Ground = Ground;
})();
/* ==== src/gfx/33-water.js ==== */
/* Water: brooks that cross the road, and the sea or a canal beside it. */
(function () {
  'use strict';
  const { clamp, lerp } = TT;
  const VS = `attribute vec3 wq; varying vec3 vW; varying vec3 vQ; void main(){ vQ = wq; vec3 w = position; float b = wq.z; w.y += (sin(uTime * 1.3 + w.x * .8 + w.z * .5) + sin(uTime * 1.9 - w.x * .5 + w.z * .9)) * .018 * b; vW = w; gl_Position = projectionMatrix * tView(w); }`;
  /* wq.x: 0 in the middle, 1 at the bank; wq.y along; wq.z = 1 open water */
  const FS = `
uniform sampler3D uHair; uniform vec3 uDeep, uShal, uFoam; uniform vec4 uFlow; varying vec3 vW; varying vec3 vQ;
float hgt(vec2 p){ return texture(uHair, vec3(p * .061 + uFlow.xy * uTime, uTime * .021)).r * .62 + texture(uHair, vec3(p * .173 - uFlow.yx * uTime * 1.7, .4 + uTime * .033)).g * .38; }
void main(){
  vec2 p = vW.xz; float d = length(vW - cameraPosition), far = smoothstep(10.0, 60.0, d), e = .16, h = hgt(p), hx = hgt(p + vec2(e, 0.0)), hz = hgt(p + vec2(0.0, e)); vec3 N = normalize(vec3((h - hx) * 1.5 * (1.0 - far * .75), 1.0, (h - hz) * 1.5 * (1.0 - far * .75))), V = normalize(cameraPosition - vW), R = reflect(-V, N); R.y = abs(R.y);
  float sh = tShadow(vW), fr = .03 + .85 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0), bank = vQ.x; vec3 body = mix(uDeep, uShal, clamp(smoothstep(.2, 1.0, bank) + (h - .5) * .9, 0.0, 1.0)); vec3 c = tLight(body, N, 1.0, .5, mix(.5, 1.0, sh)); vec3 sky = mix(uFogC, uSky * 1.15, smoothstep(.0, .55, R.y)); c = mix(c, sky, fr * .8);
  vec3 H = normalize(V + uSun); float g = pow(max(dot(N, H), 0.0), 180.0) * 5.0 + pow(max(dot(N, H), 0.0), 30.0) * .25; c += uSunC * g * sh; float n2 = hgt(p * 2.3 + 7.0), f = smoothstep(.80, 1.02, bank + (n2 - .5) * .75 + sin(uTime * 1.6 + vQ.y * 1.3) * .045) * uFlow.w; f = max(f, smoothstep(.71, .78, h) * uFlow.z); c = mix(c, tLight(uFoam, N, 1.0, .6, sh), clamp(f, 0.0, 1.0) * .9);
  gl_FragColor = tOut(c, vW, 1.0);
}`;
  class Water {
    /* W.water: { deep, shal, foam, flow: [x, z, white caps, foam at the bank] }; W.sea: { y, sd: -1 | 1 | 0 (both), from, to } : open water along the road */
    constructor(T, W) {
      this.T = T; this.W = W; const w = Object.assign({ deep: [.03, .13, .15], shal: [.16, .34, .30], foam: [.85, .92, .92], flow: [.018, .030, .0, 1] }, W.water || {}), V3 = a => ({ value: new THREE.Vector3(...a) }); this.group = new THREE.Group(); this.mat = TT.mat({ uniforms: { uHair: { value: TT.noise3() }, uDeep: V3(w.deep), uShal: V3(w.shal), uFoam: V3(w.foam), uFlow: { value: new THREE.Vector4(...w.flow) } }, vertexShader: VS, fragmentShader: FS }); this.parts = [];
      const NX = [-60, -40, -26, -17, -11, -7, -4, 0, 4, 7, 11, 17, 26, 40, 60], o = {};
      for (const d of T.dips || []) { const P = [], Q = [], I = [], y = T.val(T.Y, d.s) - TT.DEEP + .60, US = [-1, -.8, -.4, 0, .4, .8, 1]; NX.forEach((x, i) => US.forEach(u => { const wd = 1.0 + Math.max(0, Math.abs(x) - 4) * .012; TT.sidePos(T, W, d.s + u * d.hl * wd, x, o); P.push(o.x, y, o.z); Q.push(Math.abs(u), x, .3); })); const m = US.length; for (let i = 0; i < NX.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } this.add(P, Q, I, d.s - 4, d.s + 4); }
      const S = W.sea; if (S) { const L = 24; for (const sd of S.sd ? [S.sd] : [-1, 1]) for (let s0 = T.s0; s0 < T.s1; s0 += L) { const P = [], Q = [], I = [], E = [S.from, S.from + 2, S.from + 5, S.from + 10, S.from + 20, S.from + 40, S.to || 160], R = 9; for (let r = 0; r < R; r++) { const s = Math.min(s0 + L * r / (R - 1), T.s1 - .1), f = T.frame(s, {}); for (const e of E) { const kin = f.kap * sd, x = f.hw + (kin > .001 ? Math.min(e, .8 / kin - f.hw) : e); P.push(f.x - Math.cos(f.yaw) * sd * x, f.y + S.y, f.z + Math.sin(f.yaw) * sd * x); Q.push(1 - clamp((e - S.from - 1.2) / 5, 0, 1), s, 1); } } const m = E.length; for (let r = 0; r < R - 1; r++) for (let j = 0; j < m - 1; j++) { const a = r * m + j; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } this.add(P, Q, I, s0, s0 + L); } }
    }
    add(P, Q, I, a, b) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('wq', new THREE.BufferAttribute(new Float32Array(Q), 3)); g.setIndex(I); const m = new THREE.Mesh(g, this.mat); this.mat.side = THREE.DoubleSide; m.frustumCulled = false; m.renderOrder = 6; m.visible = false; this.group.add(m); this.parts.push({ m, a, b }); }
    show(a, b) { for (const p of this.parts) p.m.visible = p.b > a && p.a < b; }
    dispose() { for (const p of this.parts) p.m.geometry.dispose(); this.mat.dispose(); }
  }
  TT.Water = Water;
})();
/* ==== src/gfx/35-props.js ==== */
/* Props: everything that is not an animal. One file holds all shapes of a world; each shape is drawn many times in one go. */
(function () {
  'use strict';
  /* unpacks "deflate" data (as in zip files). n = size when open */
  TT.inflate = function (src, n) {
    const out = new Uint8Array(n); let p = 0, o = 0, bit = 0, nb = 0; const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    const bits = k => { while (nb < k) { bit |= src[p++] << nb; nb += 8; } const v = bit & ((1 << k) - 1); bit >>>= k; nb -= k; return v; };
    const huff = L => { const m = 15, cnt = new Uint16Array(m + 2), nx = new Uint16Array(m + 2), T = new Uint32Array(1 << m); for (const l of L) if (l) cnt[l]++; let c = 0; for (let i = 1; i <= m; i++) { nx[i] = c; c = (c + cnt[i]) << 1; } for (let s = 0; s < L.length; s++) { const l = L[s]; if (!l) continue; let q = nx[l]++, r = 0; for (let i = 0; i < l; i++) { r = r << 1 | q & 1; q >>= 1; } for (let i = r; i < 1 << m; i += 1 << l) T[i] = s << 4 | l; } return T; };
    const sym = T => { while (nb < 15) { bit |= (p < src.length ? src[p] : 0) << nb; p++; nb += 8; } const e = T[bit & 32767], l = e & 15; bit >>>= l; nb -= l; return e >> 4; }; let last = 0, FL, FD;
    while (!last) { last = bits(1); const t = bits(2); if (t === 0) { p -= nb >> 3; bit = 0; nb = 0; const l = src[p] | src[p + 1] << 8; p += 4; out.set(src.subarray(p, p + l), o); p += l; o += l; continue; } let L, D; if (t === 1) { if (!FL) { const a = new Uint8Array(288); a.fill(8, 0, 144); a.fill(9, 144, 256); a.fill(7, 256, 280); a.fill(8, 280); FL = huff(a); FD = huff(new Uint8Array(30).fill(5)); } L = FL; D = FD; } else { const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, q = new Uint8Array(19); for (let i = 0; i < c; i++) q[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3); const H = huff(q), z = new Uint8Array(a + b); for (let i = 0; i < a + b;) { const s = sym(H); if (s < 16) z[i++] = s; else { let v = 0, k; if (s === 16) { v = z[i - 1]; k = 3 + bits(2); } else if (s === 17) k = 3 + bits(3); else k = 11 + bits(7); while (k--) z[i++] = v; } } L = huff(z.subarray(0, a)); D = huff(z.subarray(a)); }
      for (;;) { const s = sym(L); if (s < 256) out[o++] = s; else if (s === 256) break; else { const i = s - 257, l = LB[i] + bits(LX[i]), d = sym(D), dist = DB[d] + bits(DX[d]); for (let k = 0; k < l; k++, o++) out[o] = out[o - dist]; } } } return out;
  };
  TT.parseKit = function (buf) {
    const dv = new DataView(buf), jl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl))), D = TT.inflate(new Uint8Array(buf, 8 + jl), H.size), K = { world: H.world, meta: H.meta || {}, m: {} };
    const rd = (at, n, dim, two) => { const N = n * dim, a = two ? new Int16Array(N) : new Uint8Array(N); for (let d = 0, k = 0; d < dim; d++) for (let i = 0; i < n; i++, k++) a[i * dim + d] = two ? D[at + k] | D[at + N + k] << 8 : D[at + k]; return a; };
    for (const nm in H.meshes) { const q = H.meshes[nm], n = q.nv, pos = rd(q.pos, n, 4, 1); for (let i = 4; i < n * 4; i++) pos[i] += pos[i - 4]; const id = new Uint16Array(rd(q.idx, q.ni, 1, 1)); for (let i = 1; i < q.ni; i++) id[i] += id[i - 1]; const A = { pos: new THREE.BufferAttribute(pos, 4, false), nrm: new THREE.BufferAttribute(new Int8Array(rd(q.nrm, n, 4).buffer), 4, true), col: new THREE.BufferAttribute(rd(q.col, n, 4), 4, true), ext: new THREE.BufferAttribute(rd(q.ext, n, 4), 4, true), duv: new THREE.BufferAttribute(rd(q.uv, n, 2, 1), 2, false) }; K.m[nm] = { A, idx: new THREE.BufferAttribute(id, 1), mid: q.mid, half: q.half, lo: q.lo, hi: q.hi, meta: q.meta || {}, tri: q.ni / 3 }; if (q.ni2) { const i2 = new Uint16Array(rd(q.idx2, q.ni2, 1, 1)); for (let i = 1; i < q.ni2; i++) i2[i] += i2[i - 1]; K.m[nm + '.far'] = Object.assign({}, K.m[nm], { idx: new THREE.BufferAttribute(i2, 1), tri: q.ni2 / 3 }); } } return K;
  };
  const VERT = `
attribute vec4 pos, nrm, col, ext; attribute vec2 duv; attribute vec4 m0, m1, m2, tint; uniform vec3 uMid; uniform float uHalf, uSway; varying vec3 vN, vW, vC; varying vec4 vE; varying vec3 vU; varying float vAO; varying float vCell;
void main(){
  vCell = ext.a * 8.0; vec4 p = vec4(pos.xyz / 32767.0 * uHalf + uMid, 1.0); vec3 w = vec3(dot(m0, p), dot(m1, p), dot(m2, p)); vec3 n = nrm.xyz; vN = vec3(dot(m0.xyz, n), dot(m1.xyz, n), dot(m2.xyz, n));
  float ph = m0.w * .37 + m2.w * .29, sw = col.a * uSway; if (sw > .001) { float g = sin(uTime * 1.25 + ph) * .5 + sin(uTime * 2.3 + ph * 1.7 + p.y) * .28 + .30, f = sin(uTime * 5.5 + p.x * 5.0 + p.y * 7.0 + p.z * 6.0 + ph) * .10 * ext.b; w += vec3(uWindV.x, 0.0, uWindV.z) * (g * .34) * sw + vec3(f, f * .6, -f) * sw; }
  vW = w; vC = tLin(col.rgb) * tint.rgb; vE = vec4(ext.rgb, tint.a); vU = vec3(duv / 256.0, pos.w); vAO = max(nrm.w, 0.0); gl_Position = projectionMatrix * tView(w);
}`;
  const FRAG = `
precision highp sampler2DArray; uniform sampler2DArray uDet; uniform sampler2D uLeafT; uniform float uGlowK; uniform vec4 uVeil; varying float vCell; varying vec3 vN, vW, vC; varying vec4 vE; varying vec3 vU; varying float vAO;
void main(){
#ifdef NEAR0
#ifdef VEIL
  float nd = dot(vW - cameraPosition, uVeil.xyz), n1 = uVeil.w + .7, n0 = uVeil.w - .7;
#else
  float nd = length(vW - cameraPosition), n1 = NEAR1, n0 = NEAR0;
#endif
  float veil = 1.0; { if (nd < n1) { float q = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), k = (nd - n0) / (n1 - n0);
#ifdef A2C
    veil = clamp(k + (q - .5) * .26, 0.0, 1.0); if (veil < .06) discard;
#else
    if (q > k) discard;
#endif
  } }
#endif
  float alpha = 1.0; vec3 lf = vec3(1.0);
#ifdef LEAFY
  if (vCell > .5) { float q = floor(vCell - .5); vec2 u = (vec2(mod(q, 4.0), 1.0 - floor(q * .25)) + clamp(vU.xy, .008, .992)) * vec2(.25, .5); vec4 l = texture2D(uLeafT, u); float px = max(length(dFdx(vU.xy)), length(dFdy(vU.xy))) * 256.0; alpha = l.a * (1.0 + max(0.0, log2(max(px, 1.0))) * .22); alpha = clamp((alpha - .45) / max(fwidth(alpha), .08) + .5, 0.0, 1.0); if (alpha < .06) discard; lf = l.rgb; lf = lf * lf * 1.12; }
#endif
  float m = floor(vU.z + .5), far = smoothstep(14.0, 46.0, length(vW - cameraPosition)), d = texture(uDet, vec3(vU.xy * .55, m)).r; vec3 c = vC * lf * mix(mix(1.0, .42 + 1.16 * d, 1.0 - .55 * far), 1.0, vE.z), N = normalize(vN), V = normalize(cameraPosition - vW);
  if (far < .98 && vE.z < .5) { vec2 u = vU.xy * .55; vec3 p1 = dFdx(vW), p2 = dFdy(vW), T, B; vec2 u1 = dFdx(u), u2 = dFdy(u); T = p1 * u2.y - p2 * u1.y; B = p2 * u1.x - p1 * u2.x; float s = sign(u1.x * u2.y - u2.x * u1.y), lt = dot(T, T), lb = dot(B, B); if (lt > 0.0 && lb > 0.0) { float hx = texture(uDet, vec3(u + vec2(.0045, 0.0), m)).r - d, hy = texture(uDet, vec3(u + vec2(0.0, .0045), m)).r - d; N = normalize(N - (T * (inversesqrt(lt) * hx) + B * (inversesqrt(lb) * hy)) * s * 2.6 * (1.0 - far)); } }
#ifdef TWO
  if (!gl_FrontFacing && vE.z < .5) N = -N;
#endif
  float sh = tShadow(vW + N * .05), ao = vAO, fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0); vec3 o = tLight(c, N, ao, mix(.10, .50, vE.z), sh);
  o += c * uSunC * pow(clamp(dot(-V, uSun) * .5 + .5, 0.0, 1.0), 3.0) * vE.z * .55 * mix(.35, 1.0, sh) * ao; vec3 H = normalize(uSun + V); o += uSunC * pow(max(dot(N, H), 0.0), mix(16.0, 120.0, vE.x)) * vE.x * .9 * sh * step(0.0, dot(N, uSun)); o += mix(uGround, uSky, smoothstep(-.1, .5, reflect(-V, N).y)) * vE.x * (.10 + .5 * fr) * ao; o += uSky * fr * .10 * ao * (1.0 - vE.z);
  o = mix(o, vC * uGlowK, vE.y); 
#ifdef NEAR0
  alpha *= veil;
#endif
  gl_FragColor = tOut(o, vW, alpha);
}`;
  const CUT = 'uniform sampler2D uLeafT; varying float vCell; varying vec3 vU;', CUTM = 'if (vCell > .5) { float q = floor(vCell - .5); vec2 u = (vec2(mod(q, 4.0), 1.0 - floor(q * .25)) + clamp(vU.xy, .008, .992)) * vec2(.25, .5); if (texture2D(uLeafT, u).a < .4) discard; }';
  TT.LEAF = { value: null };
  TT.leafTex = async url => TT.LEAF.value = await TT.loadTex(url, { flip: true, aniso: 4 });
  TT.detailTex = async function (url) { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; }); const N = 256, L = 8, c = document.createElement('canvas'); c.width = N; c.height = N * L; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, N, N * L).data, a = new Uint8Array(N * N * L); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; const t = new THREE.DataArrayTexture(a, N, N, L); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true; return TT.DET.value = t; };
  TT.VEIL = { value: new THREE.Vector4(0, 0, 1, 3) };      // from the camera to my animal: direction and distance. Obstacles nearer than that turn see-through
  TT.DET = { value: null }; TT.GLOWK = { value: 1.2 }; TT.HALOK = { value: 1 }; TT.POOL = { value: 0 };
  const geoOf = (m, inst) => { const g = new THREE.InstancedBufferGeometry(); for (const k in m.A) g.setAttribute(k, m.A[k]); g.setAttribute('position', m.A.pos); g.setIndex(m.idx); for (let i = 0; i < 4; i++) g.setAttribute(['m0', 'm1', 'm2', 'tint'][i], new THREE.InterleavedBufferAttribute(inst, 4, i * 4)); g.instanceCount = 0; return g; };
  /* writes a place into an instance list: o = world position, R = [right-handed 3x3 as 9 numbers, columns left, up, forward], sc, tint */
  TT.putInst = function (a, i, x, y, z, M, sx, sy, sz, r, g, b, w) { const o = i * 16; a[o] = M[0] * sx; a[o + 1] = M[1] * sy; a[o + 2] = M[2] * sz; a[o + 3] = x; a[o + 4] = M[3] * sx; a[o + 5] = M[4] * sy; a[o + 6] = M[5] * sz; a[o + 7] = y; a[o + 8] = M[6] * sx; a[o + 9] = M[7] * sy; a[o + 10] = M[8] * sz; a[o + 11] = z; a[o + 12] = r; a[o + 13] = g; a[o + 14] = b; a[o + 15] = w === undefined ? 1 : w; };
  /* a turn matrix from yaw (about up), pitch and roll, in world axes with forward = +Z at yaw 0 */
  TT.turnM = function (yaw, pitch, roll, M) { M = M || new Float32Array(9); const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll); M[0] = a * e + b * d * f; M[1] = -a * f + b * d * e; M[2] = b * c; M[3] = c * f; M[4] = c * e; M[5] = -d; M[6] = -b * e + a * d * f; M[7] = b * f + a * d * e; M[8] = a * c; return M; };
  class Batch {                                         // one shape, up to cap copies. o.near: turns see-through when it is between the camera and the player
    constructor(m, cap, o) {
      o = o || {}; this.m = m; this.cap = cap; this.a = new Float32Array(cap * 16); this.buf = new THREE.InstancedInterleavedBuffer(this.a, 16); this.buf.setUsage(THREE.DynamicDrawUsage); const u = this.u = { uMid: { value: new THREE.Vector3(...m.mid) }, uHalf: { value: m.half }, uSway: { value: o.sway === undefined ? 1 : o.sway }, uDet: TT.DET, uGlowK: TT.GLOWK, uVeil: TT.VEIL }; const leafy = !!m.meta.leafy, two = Object.assign({}, m.meta.two || leafy ? { TWO: 1 } : {}, leafy ? { LEAFY: 1 } : {}, o.near ? { NEAR0: '1.6', NEAR1: '3.7', VEIL: 1 } : leafy ? { NEAR0: '.5', NEAR1: '1.9' } : {}, TT.MSAA && (o.near || leafy) ? { A2C: 1 } : {}); u.uLeafT = TT.LEAF; this.geo = geoOf(m, this.buf); this.mesh = new THREE.Mesh(this.geo, TT.mat({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, defines: two, side: THREE.DoubleSide, alphaToCoverage: leafy || !!(o.near && TT.MSAA) })); if (!m.meta.two && !m.meta.leafy) this.mesh.material.side = THREE.FrontSide; this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order || 3; this.mesh.visible = false; if (!o.noshade && !m.meta.noshade) { this.shade = new THREE.Mesh(this.geo, TT.depthMat(Object.assign({ uniforms: u, vertexShader: VERT, side: THREE.DoubleSide }, leafy ? { cut: CUT, cutMain: CUTM } : {}))); this.shade.frustumCulled = false; this.shade.visible = false; }
    }
    count(n) { this.geo.instanceCount = n; this.mesh.visible = n > 0; if (this.shade) this.shade.visible = n > 0; TT.send(this.buf, n * 16); }
    dispose() { this.geo.dispose(); this.mesh.material.dispose(); if (this.shade) this.shade.material.dispose(); }
  }
  TT.Batch = Batch;
  /* soft light around lamps, lanterns and windows. A shape lists its lights in meta.halo = [[x, y, z, size, [r, g, b]], ...]. With light.pool they also light the ground below (a size below 0 = a round spot lying on the ground) */
  const HV = `attribute vec2 qv; attribute vec4 h0, h1; varying vec2 vU; varying vec3 vC, vW; varying float vP; void main(){ vec4 v; vP = h0.w < 0.0 ? 1.0 : 0.0; if (vP > .5) { v = tView(h0.xyz + vec3(qv.x, 0.0, qv.y) * -h0.w); v.xyz *= 1.0 - min(.45 / length(v.xyz), .1); } else { v = tView(h0.xyz); v.xyz -= normalize(v.xyz) * min(h0.w * .5, .6); v.xy += qv * h0.w; } vU = qv; vW = h0.xyz; vC = h1.rgb * (.92 + .08 * sin(uTime * (2.0 + h1.a) + h1.a * 40.0)); gl_Position = projectionMatrix * v; }`;
  const HF = `uniform float uHaloK, uPool; varying vec2 vU; varying vec3 vC, vW; varying float vP; void main(){ float d = dot(vU, vU); if (d > 1.0) discard; float k = vP > .5 ? exp(-d * 3.2) * (1.0 - d) * uPool : (exp(-d * 6.0) * .42 + exp(-d * 34.0) * .55) * (1.0 - d) * smoothstep(.6, 2.4, length(vW - cameraPosition)) * uHaloK; float f = 1.0 - (1.0 - exp(-pow(max(length(vW - cameraPosition) - uFogP.y, 0.0) * uFogP.x, 1.5))) * uFogP.w * .8; gl_FragColor = vec4(vC * k * f, 0.0); }`;
  class Halos {
    constructor(L) { L.sort((a, b) => a.s - b.s); this.L = L; const N = this.N = Math.min(L.length * 2, 200), g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('qv', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new Float32Array(N * 8); this.b = new THREE.InstancedInterleavedBuffer(this.a, 8); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('h0', new THREE.InterleavedBufferAttribute(this.b, 4, 0)); g.setAttribute('h1', new THREE.InterleavedBufferAttribute(this.b, 4, 4)); g.instanceCount = 0; this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: { uHaloK: TT.HALOK, uPool: TT.POOL }, vertexShader: HV, fragmentShader: HF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 37; }
    show(s, back, ahead) { let k = 0; const a = this.a; for (const h of this.L) { if (h.s < s - back) continue; if (h.s > s + ahead || k >= this.N) break; const o = k++ * 8; a[o] = h.x; a[o + 1] = h.y; a[o + 2] = h.z; a[o + 3] = h.r; a[o + 4] = h.c[0]; a[o + 5] = h.c[1]; a[o + 6] = h.c[2]; a[o + 7] = h.p; if (TT.POOL.value > 0 && h.g !== undefined && h.y - h.g < 5.5 && k < this.N) { const q = k++ * 8; a[q] = h.x; a[q + 1] = h.g + .06; a[q + 2] = h.z; a[q + 3] = -(1.4 + (h.y - h.g) * .7 + h.r * .5); a[q + 4] = h.c[0]; a[q + 5] = h.c[1]; a[q + 6] = h.c[2]; a[q + 7] = h.p; } } this.g.instanceCount = k; TT.send(this.b, k * 8); }
    dispose() { this.g.dispose(); this.mesh.material.dispose(); }
  }
  class Props {
    constructor(kit) { this.kit = kit; this.sets = {}; this.lamps = []; this.group = new THREE.Group(); this.shade = new THREE.Group(); this.a = -1; this.b = -1; }
    has(n) { return !!this.kit.m[n]; }
    /* a fixed prop. s = where along the track (for showing and hiding), then place, turn and size */
    add(name, s, x, y, z, M, sc, tint, r) { const m = this.kit.m[name]; if (!m) { if (!this.miss) this.miss = {}; if (!this.miss[name]) { this.miss[name] = 1; console.log('no prop ' + name); } return; } const L = this.sets[name] || (this.sets[name] = { name, list: [] }); const S3 = typeof sc === 'number' ? [sc, sc, sc] : sc; for (const h of m.meta.halo || []) { const p = [h[0] * S3[0], h[1] * S3[1], h[2] * S3[2]]; this.lamps.push({ s, x: x + M[0] * p[0] + M[1] * p[1] + M[2] * p[2], y: y + M[3] * p[0] + M[4] * p[1] + M[5] * p[2], z: z + M[6] * p[0] + M[7] * p[1] + M[8] * p[2], r: h[3] * Math.max(...S3), c: h[4], p: (this.lamps.length * .618) % 1, g: h[1] > .5 ? y : undefined }); } L.list.push({ s, r: r === undefined ? m.half * Math.max(...S3) : r, x, y, z, M: Float32Array.from(M), S: S3, t: tint || [1, 1, 1] }); }
    ready(near, ahead) {
      if (this.lamps.length) { this.halos = new Halos(this.lamps); this.group.add(this.halos.mesh); }
      this.near = near || 46; ahead = ahead || 150; for (const n in this.sets) { const L = this.sets[n]; L.list.sort((a, b) => a.s - b.s); const k = L.list, far = this.kit.m[n + '.far'], near = L.near = far ? Math.min(this.near, Math.max(16, this.kit.m[n].half * (this.kit.m[n].meta.leafy ? 24 : 18))) : this.near; /* a flower is only a few dots at a distance where a barn still fills the picture */ let c1 = 1, c2 = 1, i = 0, j = 0; for (let q = 0; q < k.length; q++) { while (k[q].s - k[i].s > near + 50) i++; c1 = Math.max(c1, q - i + 1); while (k[q].s - k[j].s > ahead + 60) j++; c2 = Math.max(c2, q - j + 1); } L.A = new Float32Array(k.length * 16); k.forEach((p, q) => TT.putInst(L.A, q, p.x, p.y, p.z, p.M, p.S[0], p.S[1], p.S[2], p.t[0], p.t[1], p.t[2])); L.S = k.map(p => p.s); L.R = k.map(p => p.r); L.n = new Batch(this.kit.m[n], c1 + 1); L.f = new Batch(far || this.kit.m[n], c2 + 1, { noshade: 1 }); this.group.add(L.n.mesh, L.f.mesh); if (L.n.shade) this.shade.add(L.n.shade); L.max = this.kit.m[n].meta.max || 1e9; L.list = null; }
    }
    /* near ones in full, far ones in the light version */
    show(s, back, ahead) { const q = Math.floor(s / 4); if (q === this.q) return; this.q = q; if (this.halos) this.halos.show(s, back, ahead); for (const n in this.sets) { const L = this.sets[n]; let a = 0, b = 0; for (let i = 0; i < L.S.length; i++) { const d = L.S[i] - s; if (d > ahead + 4 || d > L.max) break; if (d < -back - L.R[i]) continue; const B = d < L.near ? L.n : L.f, k = d < L.near ? a++ : b++; if (k < B.cap) B.a.set(L.A.subarray(i * 16, i * 16 + 16), k * 16); } L.n.count(Math.min(a, L.n.cap)); L.f.count(Math.min(b, L.f.cap)); } }
    dispose() { if (this.halos) this.halos.dispose(); for (const n in this.sets) { this.sets[n].n.dispose(); this.sets[n].f.dispose(); } }
  }
  TT.Props = Props;
})();
/* ==== src/gfx/40-grass.js ==== */
/* Grass beside the road: small tufts, many of them, moved by the wind and pushed aside by the runners. */
(function () {
  'use strict';
  const CH = TT.CHUNK, { clamp, lerp } = TT;
  function tuft(blades, seed) {
    const r = TT.rng(seed), P = [], N = [], I = [], H = []; for (let b = 0; b < blades; b++) { const a = b / blades * 6.28 + r.r(-.5, .5), q = r.r(.0, .10), x = Math.cos(a) * q, z = Math.sin(a) * q, h = r.r(.62, 1), w = r.r(.024, .040), lean = r.r(.10, .42), dx = Math.cos(a), dz = Math.sin(a), k = P.length / 3, f = a + r.r(-.9, .9), sx = -Math.sin(f) * w, sz = Math.cos(f) * w;
      const add = (t, ww) => { const bx = x + dx * lean * h * t * t, bz = z + dz * lean * h * t * t, y = h * t * (1 - .12 * lean * t); P.push(bx - sx * ww, y, bz - sz * ww, bx + sx * ww, y, bz + sz * ww); const nx = dx * .5, nz = dz * .5; N.push(nx, .9, nz, nx, .9, nz); H.push(t, t); }; add(0, 1); add(.45, .92); const m = P.length / 3; P.push(x + dx * lean * h, h * (1 - .12 * lean), z + dz * lean * h); N.push(dx * .5, .9, dz * .5); H.push(1); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('ht', new THREE.BufferAttribute(new Float32Array(H), 1)); g.setIndex(I); return g;
  }
  const VS = `
attribute float ht; attribute vec4 ip, iq; uniform vec4 uPush[3]; uniform vec3 uTipA, uTipB, uRootC; varying vec3 vC, vN, vW; varying float vH;
void main(){
  float a = iq.x, ca = cos(a), sa = sin(a), s = ip.w; vec3 p = position * vec3(s * iq.w, s, s * iq.w); p.xz = vec2(p.x * ca - p.z * sa, p.x * sa + p.z * ca); vec3 n = vec3(normal.x * ca - normal.z * sa, normal.y, normal.x * sa + normal.z * ca); vec3 w = ip.xyz + p;
  float g = sin(uTime * 1.7 + ip.x * .35 + ip.z * .28) * .5 + sin(uTime * 3.1 + ip.x * .9 - ip.z * .7) * .25 + .35; float b = ht * ht * s; w.xz += uWindV.xz * g * b * .42;
  for (int i = 0; i < 3; i++) { vec2 d = w.xz - uPush[i].xy; float l = length(d) + .01, k = clamp(1.0 - l / uPush[i].z, 0.0, 1.0) * uPush[i].w; w.xz += d / l * k * b * .9; w.y -= k * b * .45; }
  vH = ht; vN = normalize(n); vC = mix(uRootC, mix(uTipA, uTipB, iq.y), smoothstep(0.0, 1.0, ht)) * iq.z; vW = w; gl_Position = projectionMatrix * tView(w);
}`;
  const FS = `
varying vec3 vC, vN, vW; varying float vH;
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float sh = tShadow(vW + vec3(0.0, .06, 0.0)), back = pow(clamp(dot(-V, uSun) * .5 + .5, 0.0, 1.0), 3.0); vec3 c = tLight(vC, N, mix(.35, 1.0, vH), .45, sh); c += vC * uSunC * back * vH * .75 * mix(.3, 1.0, sh); gl_FragColor = tOut(c, vW, 1.0); }`;
  class Grass {
    /* W.grass: { tipA, tipB, root, size, dense, wide, flowers } */
    constructor(T, W, land) {
      this.T = T; this.W = W; this.land = land; const g = W.grass || {}, V3 = a => ({ value: new THREE.Vector3(...a) }); this.group = new THREE.Group(); this.push = [new THREE.Vector4(0, 0, .8, 0), new THREE.Vector4(0, 0, .8, 0), new THREE.Vector4(0, 0, .8, 0)];
      this.u = { uPush: { value: this.push }, uTipA: V3(g.tipA || [.30, .42, .08]), uTipB: V3(g.tipB || [.46, .50, .12]), uRootC: V3(g.root || [.07, .12, .03]) }; this.mat = TT.mat({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }); this.geos = [tuft(g.blades || 6, 3), tuft(3, 5)]; this.parts = new Map(); this.beds = new Map(); this.k = 1;
    }
    /* where every tuft of one piece stands: [near ones, far ones]. Made long before it is seen (next), or at once when it is needed */
    plant(i) {
      const old = this.beds.get(i); if (old !== undefined) return old; const q = this.sow(i); this.beds.set(i, q); return q;
    }
    next(s) { const T = this.T, i0 = Math.max(0, Math.floor((s - 7 - T.s0) / CH)), i1 = Math.min(Math.floor((T.s1 - T.s0) / CH), T.len > 5000 ? i0 + 14 : 1e9); for (let i = i0; i <= i1; i++) if (!this.beds.has(i) && !(T.len > 5000 && this.parts.has(i))) { this.plant(i); return true; } return false; }
    sow(i) {
      const T = this.T, W = this.W, g = W.grass || {}, s0 = T.s0 + i * CH, r = TT.rng(T.seed * 977 + i * 13), o = {}, near = [], far = []; const dens = g.dense === undefined ? 1 : g.dense; if (dens <= 0) return null; const put = (s, x, sc, list) => { TT.sidePos(T, W, s, x, o); if (o.dip > .45 || o.e < -.3 || (this.land.free && !this.land.free(s, x))) return; const n = TT.noise(o.x * .16, o.z * .16), m = TT.noise(o.x * .5 + 9, o.z * .5); if (g.mask && !g.mask(s, x, n)) return; list.push(o.x, o.y - .03, o.z, sc * lerp(.65, 1.25, r()) * lerp(.8, 1.15, m), r() * 6.28, clamp(n * 1.4 - .2 + r.r(-.2, .2), 0, 1), lerp(.82, 1.12, r()), g.fat || 1); };
      const sz = g.size || .42; for (const sd of [-1, 1]) { const N1 = Math.round(CH * 15 * dens), N2 = Math.round(CH * 9 * dens); for (let k = 0; k < N1; k++) { const s = s0 + r() * CH, hw = T.val(T.hw, s), e = -.10 + Math.pow(r(), 1.7) * 3.4 + r.r(-.12, .12); put(s, sd * (hw + e), sz * lerp(.62, 1, clamp(e / .9, 0, 1)), near); } for (let k = 0; k < N2; k++) { const s = s0 + r() * CH, hw = T.val(T.hw, s), e = 3 + r() * (g.wide || 11); put(s, sd * (hw + e), sz * 1.35, far); } }
      const pack = a => { const n = a.length / 8, A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let q = 0; q < n; q++) for (let c = 0; c < 4; c++) { A[q * 4 + c] = a[q * 8 + c]; B[q * 4 + c] = a[q * 8 + 4 + c]; } return [n, A, B]; }; return [pack(near), pack(far)];
    }
    build(i) {
      const bed = this.plant(i); if (!bed) return null; if (this.T.len > 5000) this.beds.delete(i);
      const mk = (geo, [n, A, B]) => { const ig = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) ig.setAttribute(k, geo.attributes[k]); ig.setIndex(geo.index); ig.setAttribute('ip', new THREE.InstancedBufferAttribute(A, 4)); ig.setAttribute('iq', new THREE.InstancedBufferAttribute(B, 4)); ig.instanceCount = n; const m = new THREE.Mesh(ig, this.mat); m.frustumCulled = false; m.renderOrder = 4; m.n = n; this.group.add(m); return m; };
      return { near: mk(this.geos[0], bed[0]), far: mk(this.geos[1], bed[1]) };
    }
    /* k = share of the tufts to draw (less on slow phones) */
    show(s, ahead) {
      const T = this.T, i0 = Math.max(0, Math.floor((s - 7 - T.s0) / CH)), i1 = Math.floor((s + ahead - T.s0) / CH), in2 = Math.floor((s + ahead * .62 - T.s0) / CH);
      for (const [i, p] of this.parts) if (i < i0 || i > i1) { if (p) { for (const m of [p.near, p.far]) { this.group.remove(m); m.geometry.dispose(); } } this.parts.delete(i); }
      let made = 0; for (let i = i0; i <= i1; i++) { if (!this.parts.has(i)) { if (made && !this.first) continue; this.parts.set(i, this.build(i)); made++; } const p = this.parts.get(i); if (!p) continue; const d = i - Math.floor((s - T.s0) / CH), f = d <= 1 ? 1 : d <= 2 ? .8 : d <= 3 ? .6 : .42; p.near.geometry.instanceCount = Math.round(p.near.n * this.k * f); p.far.geometry.instanceCount = Math.round(p.far.n * this.k * (d <= 3 ? 1 : .6)); p.far.visible = true; } this.first = false;
    }
    dispose() { for (const p of this.parts.values()) if (p) for (const m of [p.near, p.far]) m.geometry.dispose(); this.mat.dispose(); }
  }
  TT.Grass = Grass;
})();
/* ==== src/gfx/45-dress.js ==== */
/* Plants the scenery of a world along a track: trees, flowers, houses. Same seed, same place, every time. */
(function () {
  'use strict';
  const { lerp } = TT;
  TT.dress = function (T, W, props) {
    const r = TT.rng(T.seed * 31 + 7), o = {}, big = [], sh = [], B = 6, bin = s => Math.floor((s - T.s0) / B), at = (L, i) => L[i] || (L[i] = []), L0 = T.s0 + 2, L1 = T.s1 - 4; const spin = [], Mt = new Float32Array(9);
    const free = (s, x, rad) => { const b = bin(s), k = Math.ceil((rad + 8) / B); for (let i = b - k; i <= b + k; i++) for (const q of big[i] || []) if ((q[0] - s) ** 2 + (q[1] - x) ** 2 < (q[2] + rad) ** 2) return false; return true; };
    const claim = (s, x, rad) => at(big, bin(s)).push([s, x, rad]), dark = (s, x, rad) => at(sh, bin(s)).push([s, x, rad]);
    const gap = s => T.dips && T.dips.some(d => Math.abs(d.s - s) < d.hl + 1.2);
    const put = (d, name, s, x, sc, yaw, y) => { TT.sidePos(T, W, s, x, o); if (o.dip > .3) return o; const f = T.val(T.yaw, s), tl = d.tilt || .04; TT.turnM(f + yaw, r.r(-tl, tl), r.r(-tl, tl), Mt); const k = r.r(.90, 1.10), t = d.tint === 0 ? [1, 1, 1] : [k * r.r(.96, 1.05), k, k * r.r(.94, 1.04)]; props.add(name, s, o.x, o.y - (d.sink || .04) * sc + (y || 0), o.z, Mt, sc, t); return o; };
    for (const m of W.marks || []) { let s = 60 + r() * m.every * .5, sd = r.sign(); while (s < L1 - 20) { const e = r.r(...m.e), x = sd * (T.val(T.hw, s) + e); if (free(s, x, m.big)) { const yaw = m.face ? (sd > 0 ? 1 : -1) * r.r(.5, 1.0) : r() * 6.28; put({ tint: 0, tilt: 0, sink: .1 }, m.n, s, x, m.sc, yaw); claim(s, x, m.big); dark(s, x, m.big * .8); if (m.spin) { const M = TT.turnM(T.val(T.yaw, s) + yaw, 0, 0); spin.push({ n: m.spin, s, x: o.x + (M[0] * m.at[0] + M[2] * m.at[2]) * m.sc, y: o.y + m.at[1] * m.sc - .1, z: o.z + (M[6] * m.at[0] + M[8] * m.at[2]) * m.sc, yaw: T.val(T.yaw, s) + yaw, sc: m.sc, rate: m.rate }); } } s += m.every * r.r(.7, 1.3); sd = -sd; } }
    for (const m of W.fly || []) { let s = 90 + r() * m.every, sd = r.sign(); while (s < L1) { const x = sd * (T.val(T.hw, s) + r.r(...m.e)); put({ tilt: 0, tint: 0 }, m.n, s, x, r.r(...m.sc), r() * 6.28, r.r(...m.y)); s += m.every * r.r(.6, 1.4); sd = -sd; } }
    W.deco.forEach((d, j) => {
      if (d.row) { for (const sd of [-1, 1]) { let s = L0 + r() * 30; while (s < L1) { const run = r.r(d.runs[0], d.runs[1]), on = r() < d.runs[2], nm = d.n[Math.floor(TT.hash(Math.floor(s / (d.same || 50)), j * 7 + sd) * d.n.length)]; if (on) for (let q = 0; q < run && s + q < L1; q += d.row) { const e = d.e[0], S = s + q, x = sd * (T.val(T.hw, S) + e); if (free(S, x, .6) && !gap(S)) { const k = 1 / (1 - T.val(T.kap, S) * x); TT.sidePos(T, W, S, x, o); const a = { x: o.x, y: o.y, z: o.z }; TT.sidePos(T, W, S + d.row * k * .5, sd * (T.val(T.hw, S + d.row * .5) + e), o); const b = { x: o.x, y: o.y, z: o.z }; TT.sidePos(T, W, S - d.row * k * .5, sd * (T.val(T.hw, S - d.row * .5) + e), o); const yaw = Math.atan2(b.x - o.x, b.z - o.z), len = Math.hypot(b.x - o.x, b.z - o.z); TT.turnM(yaw + Math.PI / 2, 0, Math.atan2(o.y - b.y, len), Mt); props.add(nm, S, a.x, a.y - .04, a.z, Mt, [len / d.row, 1, 1], [1, 1, 1]); claim(S, x, .5); } } s += run; } } return; }
      const n = Math.round((L1 - L0) / 10 * d.per * (d.sd ? 1 : 2)); for (let k = 0, tries = 0; k < n && tries < n * 6; tries++) { const s = L0 + r() * (L1 - L0), sd = d.sd ? (r(), d.sd) : r.sign(), u = d.near ? Math.pow(r(), 1.5) : r(), e = lerp(d.e[0], d.e[1], u), x = sd * (T.val(T.hw, s) + e); if (d.clump && TT.noise(s * .11 + j * 9, sd * 3 + e * .09) < d.clump * .62) continue; k++; const sc = r.r(...d.sc), rad = (d.big || .15) * sc; if (gap(s) || !free(s, x, rad)) continue; if (d.big && e - rad * .35 < .25) continue; const i = d.same ? Math.floor(TT.noise(s / d.same + j * 5.5, sd * 7.7) * 1.999 * d.n.length) % d.n.length : r.i(0, d.n.length - 1), h = d.face ? (sd > 0 ? .35 : -.35) + r.r(-.3, .3) : r() * 6.283; put(d, d.n[i], s, x, sc, h); if (d.big) claim(s, x, rad); if (d.shade) dark(s, x, d.shade * sc); } });
    /* how light it is on the ground at a point, 1 = open */
    const shade = (s, x) => { const b = bin(s); let k = 1; for (let i = b - 1; i <= b + 1; i++) for (const q of sh[i] || []) { const d = ((q[0] - s) ** 2 + (q[1] - x) ** 2) / (q[2] * q[2]); if (d < 1) k *= .45 + .55 * d; } return Math.max(.3, k); };
    return { free: (s, x) => free(s, x, -.25), shade, spin };
  };
})();
/* ==== src/gfx/50-sky.js ==== */
/* The sky, the clouds and the far hills. All of it stays with the camera; only its turn changes. */
(function () {
  'use strict';
  const VS = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; gl_Position.z = p.w * .99999; }`;
  const FS = `
uniform vec3 uTop, uMid2, uLow, uCloudA, uCloudB; uniform vec4 uCl, uMoon; uniform float uStars; uniform sampler3D uHair; uniform sampler2D uSkyT; varying vec3 vD;
/* the clouds are painted once into a long picture: across = all the way round, up = height, finer near the ground (see paint). The race only looks them up */
float fb(vec3 p){ return texture(uHair, p).r * .50 + texture(uHair, p * 2.03 + .2).r * .26 + texture(uHair, p * 4.1 + .5).g * .14 + texture(uHair, p * 8.3).g * .07 + texture(uHair, p * 17.0 + .7).r * .03; }
vec4 clouds(vec3 d){
  float h = d.y, s = max(dot(d, uSun), 0.0); // puffy clouds on a flat ceiling: denser low down, lit from the sun's side, with a soft grey belly
  vec2 q = d.xz / (h + .20) * uCl.y; vec3 p = vec3(q * .052, .31); p.xy += (texture(uHair, p * .7 + .4).rg - .5) * .020; float n = fb(p), n2 = fb(p + vec3(uSun.xz * .011, 0.0)), n3 = fb(p + vec3(d.xz * .010, 0.0)), k = smoothstep(uCl.z, uCl.z + .085, n), thick = smoothstep(uCl.z, uCl.z + .24, n), lit = clamp(.66 + (n - n2) * 9.0 + (n - n3) * 4.0 - thick * .30, 0.0, 1.0);
  k *= smoothstep(.008, .11, h) * uCl.x; vec3 cc = mix(uCloudB, uCloudA, lit); cc += uSunC * pow(s, 7.0) * .30 * (1.0 - thick * .6); cc = mix(cc, uLow, smoothstep(.22, .02, h) * .55); return vec4(cc, k);
}
void main(){
#ifdef PAINT
  float v = vD.y, ph = .30 * v / (1.30 - v), a = (vD.x - .5) * 6.2831853, r = sqrt(max(1.0 - ph * ph, 0.0)); vec4 t = clouds(vec3(cos(a) * r, ph, sin(a) * r)); gl_FragColor = vec4(sqrt(clamp(t.rgb * .5, 0.0, 1.0)), t.a); return;
#endif
  vec3 d = normalize(vD); float h = d.y, s = max(dot(d, uSun), 0.0); vec3 c = mix(uLow, uMid2, smoothstep(-.02, .22, h)); c = mix(c, uTop, smoothstep(.12, .75, h)); c += uFogS * (pow(s, 6.0) * .16 + pow(s, 40.0) * .30 + pow(s, 900.0) * 5.0);
  if (uStars > 0.0 && h > .02) { vec2 q = d.xz / (h + .42) * 24.0, ic = floor(q), fc = fract(q) - .5; float r1 = fract(sin(dot(ic, vec2(127.1, 311.7))) * 43758.5453), r2 = fract(r1 * 57.31), r3 = fract(r1 * 131.7); float st = smoothstep(.10 + .05 * r2, .0, length(fc - (vec2(r2, r3) - .5) * .7)) * step(.72, r1); c += vec3(.86, .93, 1.12) * st * st * (.55 + .45 * sin(uTime * (.8 + 2.5 * r2) + r3 * 90.0)) * uStars * smoothstep(.03, .30, h) * (.4 + r3); }
  if (uMoon.w > 0.0) { float a = acos(clamp(dot(d, normalize(uMoon.xyz)), -1.0, 1.0)), m = smoothstep(uMoon.w, uMoon.w * .93, a); c += vec3(.50, .56, .72) * (exp(-a * 7.0) * .30 + exp(-a * 24.0) * .35); c = mix(c, vec3(1.85, 1.72, 1.36) * (.74 + .5 * texture(uHair, d * 1.9 + .3).r), m); }
  if (uCl.x > 0.0 && h > .008) { vec4 t = texture2D(uSkyT, vec2(atan(d.z, d.x) * .15915494 + .5, h / (h + .30) * 1.30)); c = mix(c, t.rgb * t.rgb * 2.0, t.a); }
  gl_FragColor = vec4(tTone(c * uExpo), 1.0);
}`;
  /* far hills: soft rings, one behind the other */
  const HV = `attribute vec3 hc; varying vec3 vC; varying float vK; attribute float hk; void main(){ vC = hc; vK = hk; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * .9999; }`;
  const HF = `varying vec3 vC; varying float vK; void main(){ gl_FragColor = vec4(tTone(vC * uExpo), 1.0); }`;
  class Sky {
    /* W.sky: { top, mid, low, cloudA, cloudB, cl: [amount, size, cover, speed], stars: 0..1, moon: [x, y, z, half size as an angle], hills: [{ h, y, rough, near, c1, c2, teeth }] } colours in linear light */
    constructor(W) {
      const K = W.sky, V3 = a => ({ value: new THREE.Vector3(...a) }), g = new THREE.SphereGeometry(1, 32, 20); this.group = new THREE.Group(); this.u = { uTop: V3(K.top), uMid2: V3(K.mid), uLow: V3(K.low), uCloudA: V3(K.cloudA || [1.3, 1.25, 1.15]), uCloudB: V3(K.cloudB || [.62, .70, .82]), uCl: { value: new THREE.Vector4(...(K.cl || [.9, 1.0, .52, .004])) }, uHair: { value: TT.noise3() }, uMoon: { value: new THREE.Vector4(...(K.moon || [0, 1, 0, 0])) }, uStars: { value: K.stars || 0 }, uSkyT: { value: null } };
      const dome = this.dome = new THREE.Mesh(g, TT.mat({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = 20; this.group.add(dome);
      (K.hills || []).forEach((h, j) => { const n = 180, P = [], C = [], I = [], H = [], r = 80 - j * 0; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, u = Math.cos(a) * (h.freq || 2.2) + j * 7.7, v = Math.sin(a) * (h.freq || 2.2) + j * 3.1; let y = TT.fbm(u * 1.6 + 20, v * 1.6 + 20, 4); y = h.y + h.h * Math.pow(Math.max(0, (y - .25) / .5), h.pow || 1.2); if (h.teeth) y += h.teeth * (TT.noise(a * 90, j) * .5 + TT.noise(a * 210, j + 5) * .5) * (.4 + .6 * TT.noise(a * 9, j + 2)); const x = Math.sin(a), z = Math.cos(a); P.push(x * r, -14, z * r, x * r, y * r, z * r); const s = Math.max(0, x * TT.U.uSun.value.x + z * TT.U.uSun.value.z); const m = (c, k) => c.map((q, i2) => q * k + (h.glow || [.10, .07, .03])[i2] * s); C.push(...m(h.c1, 1), ...m(h.c2, 1)); H.push(0, 1); if (i < n) { const b = i * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); hg.setAttribute('hc', new THREE.BufferAttribute(new Float32Array(C), 3)); hg.setAttribute('hk', new THREE.BufferAttribute(new Float32Array(H), 1)); hg.setIndex(I); const m = new THREE.Mesh(hg, TT.mat({ vertexShader: HV, fragmentShader: HF, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 21 + j; this.group.add(m); });
    }
    /* paints the clouds, once for every world */
    paint(r) {
      if (this.rt || !(this.u.uCl.value.x > 0)) return; const W = 3072, H = 640, t = this.rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping }), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 2, 0, 0, 0, 2, 0]), 3));
      const m = new THREE.Mesh(g, TT.mat({ uniforms: this.u, defines: { PAINT: 1 }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = vec4(position.xy * 2.0 - 1.0, 0.0, 1.0); }', fragmentShader: FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending })), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); m.frustumCulled = false; s.add(m); this.u.uSkyT.value = null; const old = r.getRenderTarget(); r.setRenderTarget(t); r.render(s, c); r.setRenderTarget(old); this.u.uSkyT.value = t.texture; g.dispose(); m.material.dispose();
    }
    dispose() { if (this.rt) this.rt.dispose(); this.group.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }
  }
  TT.Sky = Sky;
})();
/* ==== src/gfx/55-bits.js ==== */
/* Everything small that flies about: dust, drops, sparks, petals in the air, and pieces of things that break. */
(function () {
  'use strict';
  const { clamp, lerp } = TT, R = Math.random, rr = (a, b) => a + (b - a) * R();
  /* nothing flies right into the lens: what comes close to the camera fades and shrinks away */
  const close = (x, y, z) => clamp((Math.sqrt(x * x + y * y + z * z) - 1.5) / 1.9, 0, 1);
  /* soft pictures for the flat bits, 4 across, 2 down: 0 puff, 1 ring, 2 spark, 3 drop, 4 heart, 5 note, 6 z, 7 streak */
  let atlas = null;
  function art() {
    if (atlas) return atlas; const S = 128, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const x = c.getContext('2d'), cell = (i, f) => { x.save(); x.translate((i % 4) * S + S / 2, (i >> 2) * S + S / 2); x.beginPath(); x.rect(-S / 2, -S / 2, S, S); x.clip(); f(x); x.restore(); }, W = 'rgba(255,255,255,';
    const rg = (r, st) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); for (const [t, a] of st) g.addColorStop(t, W + a + ')'); return g; };
    cell(0, x => { const r = TT.rng(5); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 27, q = r.r(15, 27); x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.fillStyle = rg(q, [[0, .30], [.55, .16], [1, 0]]); x.beginPath(); x.arc(0, 0, q, 0, 7); x.fill(); x.restore(); } });
    cell(1, x => { x.lineWidth = 7; x.strokeStyle = W + '.95)'; x.shadowColor = '#fff'; x.shadowBlur = 8; x.beginPath(); x.arc(0, 0, 46, 0, 7); x.stroke(); });
    cell(2, x => { x.fillStyle = rg(34, [[0, .75], [.3, .28], [1, 0]]); x.fillRect(-60, -60, 120, 120); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 7 : 58; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } x.fill(); });
    cell(3, x => { x.fillStyle = rg(40, [[0, 1], [.72, 1], [.9, .55], [1, 0]]); x.beginPath(); x.arc(0, 0, 40, 0, 7); x.fill(); });
    cell(4, x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 42); x.bezierCurveTo(-62, 0, -44, -48, -14, -40); x.bezierCurveTo(-4, -38, 0, -28, 0, -22); x.bezierCurveTo(0, -28, 4, -38, 14, -40); x.bezierCurveTo(44, -48, 62, 0, 0, 42); x.fill(); });
    cell(5, x => { x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.ellipse(-14, 32, 17, 13, -.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(0, 30); x.lineTo(0, -40); x.quadraticCurveTo(26, -28, 26, -2); x.stroke(); });
    cell(6, x => { x.strokeStyle = '#fff'; x.lineWidth = 15; x.lineJoin = x.lineCap = 'round'; x.beginPath(); x.moveTo(-28, -30); x.lineTo(28, -30); x.lineTo(-28, 30); x.lineTo(28, 30); x.stroke(); });
    cell(7, x => { const g = x.createLinearGradient(0, -62, 0, 62); g.addColorStop(0, W + '0)'); g.addColorStop(.7, W + '.9)'); g.addColorStop(1, W + '0)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 9, 62, 0, 0, 7); x.fill(); });
    const t = new THREE.CanvasTexture(c); t.flipY = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return atlas = t;
  }
  const PV = `
attribute vec2 qv; attribute vec4 p0, p1, p2; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying float vA, vLit;
void main(){ vec3 w = p0.xyz; float s = p0.w, a = p2.y, c = cos(a), n = sin(a); vec2 q = qv * vec2(1.0, abs(p2.z)); q = vec2(q.x * c - q.y * n, q.x * n + q.y * c) * s; vec4 v; if (p2.z < 0.0) { v = tView(w + vec3(q.x, 0.0, q.y)); v.z += .04; } else { v = tView(w); v.xy += q; v.z += min(s * .5, .4); } gl_Position = projectionMatrix * v; float i = p2.x; vU = (vec2(mod(i, 4.0), 1.0 - floor(i * .25)) + qv + .5) * vec2(.25, .5); vC = p1; vW = w; vA = p2.w; vLit = qv.y * c + qv.x * n; }`;
  const PF = `
uniform sampler2D uArt; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying float vA, vLit;
void main(){ float a = texture2D(uArt, vU).a * vC.a; if (a < .004) discard; vec3 c = vA > .5 ? vC.rgb : vC.rgb * (tAmb(vec3(0., 1., 0.), 1.0) * .8 + uSunC * .55) * (1.0 + vLit * .45); vec4 o = tOut(c, vW, 1.0); gl_FragColor = vec4(o.rgb * a, a * (1.0 - clamp(vA, 0.0, 1.0) * .85)); }`;
  class Puffs {
    constructor(cap) {
      this.cap = cap; this.n = 0; this.L = []; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('qv', new THREE.BufferAttribute(new Float32Array([-.5, -.5, .5, -.5, .5, .5, -.5, .5]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = new Float32Array(cap * 12); this.b = new THREE.InstancedInterleavedBuffer(this.A, 12); this.b.setUsage(THREE.DynamicDrawUsage); ['p0', 'p1', 'p2'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4))); g.instanceCount = 0;
      this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: { uArt: { value: art() } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 40;
    }
    /* o: { x, y, z, vx, vy, vz, s: [from, to], c: [r, g, b], a: strength, life, i: picture, rot, vr, g: falls, drag, add: 1 = glows, len: stretch (-1 = lies flat on the ground), y0: floor } */
    add(o) { if (this.L.length >= this.cap) this.L.shift(); this.L.push({ x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, s0: o.s ? o.s[0] : .3, s1: o.s ? o.s[1] : .6, c: o.c || [1, 1, 1], a: o.a === undefined ? 1 : o.a, L: o.life || .6, t: -(o.wait || 0), i: o.i || 0, r: o.rot === undefined ? R() * 6.28 : o.rot, vr: o.vr || 0, g: o.g || 0, d: o.drag || 0, k: o.add || 0, len: o.len || 1, y0: o.y0, f: o.follow, pow: o.pow || 1 }); }
    step(dt, cp) {
      const L = this.L, A = this.A; let n = 0, w = 0; for (let i = 0; i < L.length; i++) { const p = L[i]; p.t += dt; if (p.t >= p.L) continue; L[w++] = p; if (p.t < 0) continue; p.vy -= p.g * dt; if (p.d) { const k = Math.exp(-p.d * dt); p.vx *= k; p.vy *= k; p.vz *= k; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; if (p.y0 !== undefined && p.y < p.y0) { p.y = p.y0; p.vy *= -.3; p.vx *= .5; p.vz *= .5; } const u = p.t / p.L, e = 1 - Math.pow(1 - u, 2), o = n * 12; let x = p.x, y = p.y, z = p.z; if (p.f) { x += p.f.x; y += p.f.y; z += p.f.z; } A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = lerp(p.s0, p.s1, e); A[o + 4] = p.c[0]; A[o + 5] = p.c[1]; A[o + 6] = p.c[2]; A[o + 7] = p.a * Math.pow(1 - u, p.pow) * Math.min(1, u * 12) * (cp ? close(x - cp.x, y - cp.y, z - cp.z) : 1); A[o + 8] = p.i; A[o + 9] = p.r; A[o + 10] = p.len; A[o + 11] = p.k; n++; } L.length = w; this.g.instanceCount = n; this.mesh.visible = n > 0; TT.send(this.b, n * 12);
    }
    clear() { this.L.length = 0; }
  }
  /* pieces with a real shape, from the kits. They fall, bounce once or twice and shrink away */
  class Chips {
    constructor(kits) { this.kits = kits; this.B = {}; this.L = []; this.group = new THREE.Group(); this.M = new Float32Array(9); }
    kit(n) { for (const k of this.kits) if (k && k.m[n]) return k.m[n]; return null; }
    add(name, o) { let b = this.B[name]; if (!b) { const m = this.kit(name); if (!m) return false; b = this.B[name] = new TT.Batch(m, 40, { sway: 0, noshade: 1 }); this.group.add(b.mesh); } if (this.L.length > 150) this.L.shift(); this.L.push(Object.assign({ n: name, vx: 0, vy: 0, vz: 0, sc: 1, a: R() * 6, b: R() * 6, va: rr(-9, 9), vb: rr(-9, 9), t: 0, life: 1.4, g: 16, y0: -99, rad: .1, flut: 0, tint: null }, o)); return true; }
    step(dt, cp) {
      const C = {}; for (const n in this.B) C[n] = 0; let w = 0; for (const p of this.L) { p.t += dt; if (p.t > p.life) continue; this.L[w++] = p; p.vy -= p.g * dt; if (p.flut) { const k = Math.exp(-3.2 * dt); p.vx *= k; p.vz *= k; if (p.vy < -p.flut) p.vy = -p.flut; p.x += Math.sin(p.t * 5 + p.a) * dt * .6; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; p.b += p.vb * dt; if (p.y < p.y0 + p.rad && p.vy < 0) { p.y = p.y0 + p.rad; p.vy *= -.38; p.vx *= .62; p.vz *= .62; p.va *= .5; p.vb *= .5; if (p.vy < .7) p.vy = 0; } const b = this.B[p.n], i = C[p.n]; if (i >= b.cap) continue; C[p.n]++; const k = p.sc * Math.min(1, (p.life - p.t) * 4) * (cp ? close(p.x - cp.x, p.y - cp.y, p.z - cp.z) : 1), t = p.tint; TT.turnM(p.a, p.b, 0, this.M); TT.putInst(b.a, i, p.x, p.y, p.z, this.M, k, k, k, t ? t[0] : 1, t ? t[1] : 1, t ? t[2] : 1); } this.L.length = w; for (const n in this.B) this.B[n].count(C[n]);
    }
    clear() { this.L.length = 0; }
    dispose() { for (const n in this.B) this.B[n].dispose(); }
  }
  /* what drifts through the air of a world, worked out on the graphics chip: petals, snow, leaves, seeds, fireflies */
  const AV = `
attribute vec2 qv; attribute vec4 sd; uniform vec3 uBox, uCen, uDrift; uniform vec4 uSz; varying vec2 vU; varying vec3 vW, vN; varying float vS;
void main(){ vec3 b = uBox, p = sd.xyz * b + uDrift * uTime * (.7 + .6 * sd.w); p += vec3(sin(uTime * (.7 + sd.w) + sd.x * 40.0), sin(uTime * 1.3 + sd.y * 30.0) * .4, cos(uTime * (.6 + sd.w) + sd.z * 40.0)) * uSz.z; vec3 w = mod(p - uCen, b) - b * .5 + uCen; vec2 q = qv * uSz.x * (.7 + .6 * sd.w); float a = uTime * uSz.w * (1.0 + sd.w * 2.0) + sd.x * 50.0, e = a * .77 + sd.y * 30.0; vU = qv; vS = sd.w;
  if (uSz.y > .5) { vec3 X = vec3(cos(a), sin(e) * .6, sin(a)), Y = normalize(cross(X, vec3(sin(e), cos(e), .3))); X = normalize(X); w += X * q.x + Y * q.y; vN = normalize(cross(X, Y)); vW = w; gl_Position = projectionMatrix * tView(w); } else { vec4 v = tView(w); v.xy += q; vN = vec3(0.0, 1.0, 0.0); vW = w; gl_Position = projectionMatrix * v; } }`;
  const AF = `
uniform vec3 uColA, uColB; uniform vec4 uSz, uKd; varying vec2 vU; varying vec3 vW, vN; varying float vS;
void main(){ vec2 u = vU * 2.0; float a, d = length(u), near = smoothstep(.5, 1.6, length(vW - cameraPosition)); vec3 c = mix(uColA, uColB, vS);
  if (uKd.x < .5) { float x = u.x / (.62 - .30 * u.y); a = 1.0 - smoothstep(.80, 1.0, length(vec2(x * .72, u.y))); a *= smoothstep(.02, .12, length(u - vec2(0.0, 1.0)) - .10); c *= .86 + .22 * (u.y * .5 + .5); }          /* petal */
  else if (uKd.x < 1.5) { a = smoothstep(1.0, .15, d) * .95; }                                                                                                                          /* snow, seeds */
  else if (uKd.x < 2.5) { float x = u.x / max(.05, .55 * (1.0 - u.y * u.y)); a = 1.0 - smoothstep(.85, 1.0, abs(x)); c *= .8 + .3 * smoothstep(.0, .12, abs(u.x)); }                                      /* leaf */
  else { float t = .5 + .5 * sin(uTime * (2.0 + vS * 3.0) + vS * 60.0); a = (smoothstep(1.0, .0, d) * .5 + smoothstep(.32, .1, d)) * t * t; gl_FragColor = vec4(tTone(c * uKd.y) * a, a * .1) * near; return; }                                          /* firefly */
  if (a < .01) discard; float back = pow(clamp(dot(normalize(vW - cameraPosition), uSun) * .5 + .5, 0.0, 1.0), 2.0); vec3 l = c * (tAmb(vec3(0.0, 1.0, 0.0), 1.0) + uSunC * (.35 + .4 * abs(dot(vN, uSun)) + .5 * back)); vec4 o = tOut(l, vW, 1.0); a *= near * uKd.z; gl_FragColor = vec4(o.rgb * a, a); }`;
  const AIR = { petal: { kd: 0, n: 150, sz: [.15, 1, .5, 1.6], drift: [.9, -.55, .3], a: [.95, .62, .70], b: [1, .82, .86] }, snow: { kd: 1, n: 420, sz: [.085, 0, .35, 0], drift: [.7, -1.25, .3], a: [.95, .97, 1], b: [.86, .92, 1] }, leaf: { kd: 2, n: 110, sz: [.17, 1, .5, 1.8], drift: [1, -.6, .4], a: [.72, .30, .08], b: [.80, .55, .12] }, seed: { kd: 1, n: 110, sz: [.05, 0, .6, 0], drift: [.8, .08, .3], a: [1, .98, .9], b: [1, .95, .8] }, fly: { kd: 3, n: 90, sz: [.16, 0, .9, 0], drift: [.12, .02, .08], a: [1, .85, .35], b: [.8, 1, .45], glow: 1.6 } };
  class Air {
    constructor(kind, k) {
      const A = Object.assign({}, AIR[typeof kind === 'string' ? kind : kind.k] || AIR.petal, typeof kind === 'string' ? {} : kind), n = this.n = A.n, r = TT.rng(11), g = this.g = new THREE.InstancedBufferGeometry(), S = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) S[i] = r(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('qv', new THREE.BufferAttribute(new Float32Array([-.5, -.5, .5, -.5, .5, .5, -.5, .5]), 2)); g.setAttribute('sd', new THREE.InstancedBufferAttribute(S, 4)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = Math.round(n * (k === undefined ? 1 : k));
      const V3 = a => ({ value: new THREE.Vector3(...a) }); this.u = { uBox: V3([26, 13, 34]), uCen: V3([0, 0, 0]), uDrift: V3(A.drift), uSz: { value: new THREE.Vector4(...A.sz) }, uKd: { value: new THREE.Vector4(A.kd, A.glow || 1, A.o || 1, 0) }, uColA: V3(A.a), uColB: V3(A.b) }; this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: this.u, vertexShader: AV, fragmentShader: AF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 38;
    }
    at(cam, fx, fz) { this.u.uCen.value.set(cam.x + fx * 13, cam.y + 2.5, cam.z + fz * 13); }
    dispose() { this.g.dispose(); this.mesh.material.dispose(); }
  }
  TT.Puffs = Puffs; TT.Chips = Chips; TT.Air = Air; TT.rr = rr;
})();
/* ==== src/gfx/60-things.js ==== */
/* What lies, rolls, walks and swings on the track, drawn where the rules say it is. Also the snacks, the boxes and the things that runners throw. */
(function () {
  'use strict';
  const { clamp, lerp, sstep, damp } = TT, PI = Math.PI;
  /* shape sizes the rules expect: a shape is stretched sideways to the real width */
  const BASE = { wall: 1.9, log: 1.62, ramp: 1.5 };
  /* speed strips: arrows of light that run forward. They look alike in every world, so that a player knows them at once */
  const PV = `attribute vec2 pq; attribute vec4 m0, m1, m2; varying vec2 vQ; varying vec3 vW; void main(){ vQ = pq; vec4 p = vec4(pq.x, 0.0, pq.y, 1.0); vec3 w = vec3(dot(m0, p), dot(m1, p), dot(m2, p)); vW = w; vec4 v = tView(w); v.z += .03; gl_Position = projectionMatrix * v; }`;
  const PF = `uniform vec3 uPA, uPB; uniform sampler3D uHair; varying vec2 vQ; varying vec3 vW; void main(){ vec2 q = vQ; float ax = abs(q.x), ed = max(smoothstep(.80, 1.0, ax), smoothstep(.90, 1.0, abs(q.y))), f = fract(q.y * 1.5 + ax * .62 - uTime * 1.9), ch = smoothstep(.0, .10, f) * smoothstep(.56, .44, f) * smoothstep(.86, .78, ax), rim = smoothstep(.80, .87, ax) * smoothstep(1.0, .93, ax); float n = texture(uHair, vec3(vW.xz * .4, uTime * .2)).r, fd = smoothstep(1.0, .80, abs(q.y)); vec3 c = mix(uPA * .55, uPB, max(ch, rim * .85)) * (1.0 + .25 * sin(uTime * 7.0)) * (.85 + .3 * n); float a = (max(max(ch * .96, rim * .9), .50) * smoothstep(1.0, .95, ax)) * fd; vec4 o = tOut(c, vW, 1.0); gl_FragColor = vec4(o.rgb * a, a * mix(.80, .35, max(ch, rim))); }`;
  class Pads {
    constructor(c) { c = c || {}; const N = 28, g = this.g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= 4; i++) P.push(-1, i / 2 - 1, 1, i / 2 - 1); for (let i = 0; i < 4; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('pq', new THREE.BufferAttribute(new Float32Array(P), 2)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30), 3)); g.setIndex(I); this.a = new Float32Array(N * 16); this.b = new THREE.InstancedInterleavedBuffer(this.a, 16); this.b.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 3; i++) g.setAttribute('m' + i, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4)); this.N = N; this.k = 0; this.M = new Float32Array(9); const V3 = a => ({ value: new THREE.Vector3(...a) }); this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: { uPA: V3(c.a || [.80, .22, .03]), uPB: V3(c.b || [1.35, .78, .12]), uHair: { value: TT.noise3() } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; }
    put(T, q, k) { if (this.k >= this.N) return; const F = T.frame(q.s, this.F || (this.F = {})), o = T.pos(q.s, q.x, .03, this.o || (this.o = {})), sl = Math.atan(F.slope); if (q.dir) { TT.turnM(F.yaw - q.dir * PI / 2, q.dir * F.bank, q.dir * sl, this.M); TT.putInst(this.a, this.k++, o.x, o.y, o.z, this.M, q.hl * 1.05, 1, q.hw, 1, 1, 1); return; } if (k !== undefined) { TT.turnM(F.yaw, -sl, F.bank, this.M); TT.putInst(this.a, this.k++, o.x, o.y, o.z, this.M, q.hw * k, 1, q.hl * k, 1, 1, 1); return; } TT.turnM(F.yaw, -sl, F.bank, this.M); TT.putInst(this.a, this.k++, o.x, o.y, o.z, this.M, q.hw * 1.05, 1, q.hl, 1, 1, 1); }
    end() { this.g.instanceCount = this.k; this.mesh.visible = this.k > 0; TT.send(this.b, this.k * 16); this.k = 0; }
    dispose() { this.g.dispose(); this.mesh.material.dispose(); }
  }
  /* what lies flat on the road and is wet: mud, puddles, ice. Drawn by a shader, so that edges are soft and the surface shines. A world can change the look with W.patch = { mud: { a, b: dark and light colour, rim: colour at the edge, k: [shine, how much is still water, bumps, ice cracks] } } */
  const AREA = { mud: { a: [.070, .036, .015], b: [.215, .122, .056], rim: [.16, .095, .045], k: [.70, .35, 1, 0] }, water: { a: [.050, .085, .080], b: [.10, .15, .13], rim: [.20, .14, .08], k: [1, 1, .22, 0] }, ice: { a: [.30, .50, .62], b: [.66, .82, .90], rim: [.86, .93, .97], k: [.95, .85, .10, 1] }, honey: { a: [.62, .23, .008], b: [1.05, .50, .035], rim: [1.0, .56, .08], k: [.26, .45, .45, 0] } }, AK = ['mud', 'water', 'ice', 'honey'];
  const WV = `attribute vec2 pq; attribute vec4 m0, m1, m2, kd; uniform vec3 uA[4], uB[4], uR[4]; uniform vec4 uK[4]; varying vec2 vQ; varying vec3 vW; flat varying vec3 vA, vB, vR; flat varying vec4 vK, vS; void main(){ vQ = pq * 1.16; vec4 p = vec4(vQ.x, 0.0, vQ.y, 1.0); vec3 w = vec3(dot(m0, p), dot(m1, p), dot(m2, p)); vW = w; int k = int(kd.x + .5); vA = uA[k]; vB = uB[k]; vR = uR[k]; vK = uK[k]; vS = kd; vec4 v = tView(w); v.z += .025; gl_Position = projectionMatrix * v; }`;
  const WF = `uniform vec3 uST, uSL; uniform sampler3D uHair; varying vec2 vQ; varying vec3 vW; flat varying vec3 vA, vB, vR; flat varying vec4 vK, vS;
float hgt(vec2 p){ return texture(uHair, vec3(p * .085, vS.y + .3)).g * .72 + texture(uHair, vec3(p * .24, vS.y + .1)).r * .28; }
void main(){
  vec2 p = vW.xz, a = abs(vQ); float n = texture(uHair, vec3(p * .10, vS.y)).r, n2 = texture(uHair, vec3(p * .36, vS.y + .4)).g, d = pow(pow(a.x, 3.4) + pow(a.y, 3.4), .294) + (n - .5) * .40 + (n2 - .5) * .15, on = smoothstep(1.0, .955, d), rim = smoothstep(1.20, .94, d);
  if (rim < .01) discard; float h = hgt(p), e = .07, hx = hgt(p + vec2(e, 0.0)) - h, hz = hgt(p + vec2(0.0, e)) - h, still = smoothstep(.10, .0, texture(uHair, vec3(p * .11, vS.y + .6)).r - .30 - vK.y * .30) * smoothstep(1.0, .80, d); if (vK.y > .8) still = 1.0;
  vec2 w = vec2(texture(uHair, vec3(p * .22 + uTime * .02, uTime * .10)).r - texture(uHair, vec3(p * .22 + .31, uTime * .10 + .4)).r, texture(uHair, vec3(p * .22 - uTime * .02 + .6, uTime * .10)).g - .5) * .10 * (1.0 - vK.w);
  vec3 N = normalize(vec3(mix(vec2(-hx, -hz) * 2.4 * vK.z, w, still), 1.0).xzy), V = normalize(cameraPosition - vW), R = reflect(-V, N); R.y = abs(R.y); float nv = max(dot(N, V), 0.0), sh = tShadow(vW + vec3(0.0, .05, 0.0)), edge = smoothstep(.70, 1.0, d);
  vec3 c = mix(vA, vB, smoothstep(.25, .75, h)); c = mix(c, vA * .8, still * .6 * (1.0 - vK.w)); c = mix(c, vR, edge * .75);
  if (vK.w > .5) { float q = abs(texture(uHair, vec3(p * .15, vS.y + .5)).r - .5), q2 = abs(texture(uHair, vec3(p * .31, vS.y + .7)).g - .5), cr = smoothstep(.016, .0, q) * .9 + smoothstep(.012, .0, q2) * .5; c = mix(c, vec3(.93, .97, 1.0), clamp(cr + smoothstep(.62, .80, n2) * .35, 0.0, 1.0)); }
  vec3 o = tLight(c, N, 1.0, .1, sh); float fr = (.07 + .93 * pow(1.0 - nv, 3.6)) * vK.x * mix(.22, 1.0, still), cl = smoothstep(.46, .66, texture(uHair, vec3(R.xz / (R.y + .35) * .16, .35)).r); vec3 sk = mix(uSL, uST, pow(clamp(R.y, 0.0, 1.0), .6)); sk = mix(sk, vec3(1.0, .98, .94), cl * .55);
  o = mix(o, sk * mix(.62, 1.0, sh), fr); o += uSunC * pow(max(dot(R, uSun), 0.0), mix(34.0, 420.0, still)) * vK.x * mix(.42, 3.2, still) * sh; vec4 t = tOut(o, vW, 1.0); gl_FragColor = vec4(t.rgb * on, on + (1.0 - on) * rim * .40 * (1.0 - vK.w * .7));
}`;
  class Patches {
    constructor(W) { const N = 40, g = this.g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= 4; i++) P.push(-1, i / 2 - 1, 1, i / 2 - 1); for (let i = 0; i < 4; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('pq', new THREE.BufferAttribute(new Float32Array(P), 2)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30), 3)); g.setIndex(I); this.a = new Float32Array(N * 16); this.b = new THREE.InstancedInterleavedBuffer(this.a, 16); this.b.setUsage(THREE.DynamicDrawUsage); ['m0', 'm1', 'm2', 'kd'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4))); this.N = N; this.k = 0; this.M = new Float32Array(9); const L = AK.map(k => Object.assign({}, AREA[k], (W.patch || {})[k])), v3 = a => new THREE.Vector3(...a), S = W.sky;
      this.mesh = new THREE.Mesh(g, TT.mat({ uniforms: { uA: { value: L.map(q => v3(q.a)) }, uB: { value: L.map(q => v3(q.b)) }, uR: { value: L.map(q => v3(q.rim)) }, uK: { value: L.map(q => new THREE.Vector4(...q.k)) }, uST: { value: v3(S.mid) }, uSL: { value: v3(S.low) }, uHair: { value: TT.noise3() } }, vertexShader: WV, fragmentShader: WF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; }
    put(T, q, st) { if (this.k >= this.N) return; const F = T.frame(q.s, this.F || (this.F = {})), o = T.pos(q.s, q.x, .022, this.o || (this.o = {})), i = this.k++, k = .4 + .6 * st; TT.turnM(F.yaw + (q.yaw || 0) * .4, -Math.atan(F.slope), F.bank, this.M); TT.putInst(this.a, i, o.x, o.y, o.z, this.M, q.hw * 1.08 * k, 1, q.hl * 1.05 * k, AK.indexOf(q.kind), (q.s * .137 + q.x * .31) % 1, q.hw, q.hl); }
    end() { this.g.instanceCount = this.k; this.mesh.visible = this.k > 0; TT.send(this.b, this.k * 16); this.k = 0; }
    dispose() { this.g.dispose(); this.mesh.material.dispose(); }
  }
  class Things {
    /* kits: [the world's, the common one]; o: { snack: shape of the snacks } */
    constructor(T, W, kits, o) {
      o = o || {}; this.T = T; this.W = W; this.kits = kits; this.group = new THREE.Group(); this.shade = new THREE.Group(); this.pads = new Pads(W.pad); this.group.add(this.pads.mesh); this.belts = new Pads({ a: [.015, .10, .32], b: [.10, .50, .85] }); this.group.add(this.belts.mesh); this.wet = new Patches(W); this.group.add(this.wet.mesh); this.B = {}; this.o = {}; this.M = new Float32Array(9); this.M2 = new Float32Array(9); this.snack = o.snack || 'snack_pig'; this.st = new Map(); this.t = 0; this.fars = {}; this.farK = 0;
      const roles = Object.assign({ snack: [this.snack], big: ['big'], box: ['box'], pawcoin: ['pawcoin'], tramp: ['tramp'], hoop: ['hoop'], cannon: ['cannon'], spinner: ['spinpost'], dropnut: ['dropnut'] }, W.roles); this.roles = roles; this.hard = new Set([].concat(...Object.values(W.roles || {}))); const L = this.L = T.things; this.S = L.map(q => q.s); for (const q of L) { q.shape = null; const r = roles[q.kind]; if (q.kind === 'boost' || q.kind === 'belt' || q.kind === 'wind' || AK.includes(q.kind)) { q.shape = '-'; continue; } if (!r || q.kind === 'gap') continue; q.shape = q.along && roles.rail ? roles.rail[(q.v || 0) % roles.rail.length] : q.kind === 'walker' ? r[Math.min(q.v || 0, r.length - 1)] : r[(q.v || 0) % r.length]; if (q.kind === 'swing') q.frame = (roles.frame || [])[0]; }
    }
    mesh(n) { for (const k of this.kits) if (k && k.m[n]) return k.m[n]; return null; }
    batch(n, cap) { let b = this.B[n]; if (b === undefined) { const m = this.mesh(n); if (!m) { console.log('no shape ' + n); this.B[n] = null; return null; } let c = cap || 0; if (!c) { c = n === 'coil' || n === 'rope' || n === 'bee' ? 40 : 26; if (n === this.snack || n === this.snack + '.far') c = 60; } b = this.B[n] = new TT.Batch(m, c, { sway: 1, near: this.hard.has(n) }); this.group.add(b.mesh); if (b.shade) this.shade.add(b.shade); } return b; }
    /* puts one copy down: place, turn matrix, size */
    put(n, x, y, z, M, sx, sy, sz, t) { if (this.farK) { const f = this.fars[n]; if (f === undefined) this.fars[n] = this.mesh(n + '.far') ? n + '.far' : n; n = this.fars[n]; } const b = this.batch(n); if (!b) return; const i = b.k || 0; if (i >= b.cap) return; b.k = i + 1; TT.putInst(b.a, i, x, y, z, M, sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz, t ? t[0] : 1, t ? t[1] : 1, t ? t[2] : 1); }
    has(n) { const h = this.hs || (this.hs = {}); return h[n] || (h[n] = !!this.mesh(n)); }
    /* the same with a full matrix (hats and scarves) */
    putM(n, m) { const b = this.batch(n); if (!b) return; const i = b.k || 0; if (i >= b.cap) return; b.k = i + 1; const e = m.elements, a = b.a, o = i * 16; for (let r = 0; r < 3; r++) { a[o + r * 4] = e[r]; a[o + r * 4 + 1] = e[4 + r]; a[o + r * 4 + 2] = e[8 + r]; a[o + r * 4 + 3] = e[12 + r]; } a[o + 12] = a[o + 13] = a[o + 14] = a[o + 15] = 1; }
    /* at the start of every picture */
    begin() { for (const n in this.B) if (this.B[n]) this.B[n].k = 0; }
    /* time = race time shown, s = where the camera looks from */
    draw(time, race, s, ahead, dt) {
      const T = this.T, o = this.o, M = this.M, tm = this.t += dt; let i = this.lo || 0; const S = this.S; while (i > 0 && S[i - 1] > s - 36) i--; while (i < S.length && S[i] < s - 36) i++; this.lo = i;
      for (; i < S.length && S[i] < s + ahead + 28; i++) {
        const q = this.L[i]; if (!q.shape) continue; const gone = race && race.gone.size && race.isGone(q); if (q.mv) T.at(q, time); else { q.cs = q.s; q.cx = q.x; q.cy = q.y; } let st = 1; if (gone) { this.st.set(q.id, 0); continue; } if (this.st.size && this.st.has(q.id)) { st = Math.min(1, this.st.get(q.id) + dt * 3.2); if (st >= 1) this.st.delete(q.id); else this.st.set(q.id, st); st = 1 - Math.pow(1 - st, 3) * Math.cos(st * 8); }
        if (q.cs < s - 9 || q.cs > s + ahead) continue; this.farK = q.cs > s + 24 ? 1 : 0; const F = T.frame(q.cs, this.F || (this.F = {})), k = q.kind, pit = -Math.atan(F.slope), roll = F.bank, sc = q.sc * st; let x = q.cx, y = 0;
        if (k === 'snack' || k === 'big' || k === 'box' || k === 'pawcoin') { if (k === 'pawcoin' && race && !race.coins) continue;
          if (race && race.mag && race.mag(q, o)) { TT.turnM(tm * 6, 0, 0, M); this.put(q.shape, o.x, o.y, o.z, M, sc * .8); continue; } const bob = Math.sin(tm * 2.6 + q.s * .7) * .06; y = q.cy + (k === 'box' ? .26 : .34) + bob; T.pos(q.cs, x, y, o); TT.turnM(F.yaw + tm * (k === 'box' ? 1.1 : 1.9) + q.s * .22, 0, k === 'box' ? Math.sin(tm * 1.7 + q.s) * .07 : .16, M); this.put(q.shape, o.x, o.y, o.z, M, sc); continue;
        }
        if (k === 'roller') { if (q.on === 0) continue; const m = q.mv || { k: '' }, r = .85 * q.sc, f = time / (m.T || 1) + (m.ph || 0), u = f - Math.floor(f), pop = m.k === 's' || m.k === 'roll' ? sstep(0, .035, u) * (1 - sstep(.975, 1, u)) : 1; T.pos(q.cs, x, r, o); if (m.k === 'roll') TT.turnM(F.yaw - Math.sign(m.a) * PI / 2, Math.abs(q.cx - q.x + m.a) / r, 0, M); else TT.turnM(F.yaw, (q.cs - q.s) / r, 0, M); this.put(q.shape, o.x, o.y, o.z, M, sc * pop); continue; }
        if (k === 'walker') { let d = q.vd === undefined ? q.dir : q.vd; d = q.vd = damp(d, q.dir, 7, dt); const g = q.rest ? 0 : 1, h = Math.abs(Math.sin(tm * 9.5 + q.id)) * .10 * g; T.pos(q.cs, x, h * q.sc, o); TT.turnM(F.yaw - d * PI / 2 + (q.rest ? Math.sin(tm * 2 + q.id) * .25 : 0), q.rest ? .12 + .12 * Math.sin(tm * 6 + q.id) : Math.sin(tm * 9.5 + q.id) * .06, Math.sin(tm * 9.5 + q.id) * .10 * g, M); this.put(q.shape, o.x, o.y, o.z, M, sc); continue; }
        if (k === 'swing') { T.pos(q.cs, q.x, 3.75, o); TT.turnM(F.yaw, 0, -q.ang, M); this.put(q.shape, o.x, o.y, o.z, M, sc); if (q.frame) { T.pos(q.cs, q.x, 0, o); TT.turnM(F.yaw, 0, 0, M); this.put(q.frame, o.x, o.y, o.z, M, (F.hw + .9) / 5.2, 1, 1); } continue; }
        if (k === 'boost') { this.pads.put(T, q); continue; } if (k === 'belt') { this.belts.put(T, q); continue; }
        if (k === 'wind') { this.fan(T, q, F, tm, dt); continue; }
        if (k === 'spinner') { T.pos(q.cs, x, 0, o); TT.turnM(F.yaw, pit, roll, M); this.put('spinpost', o.x, o.y, o.z, M, st); for (const e of [0, PI]) { TT.turnM(F.yaw + PI + (q.ang || 0) + e, 0, 0, M); this.put('spinarm', o.x, o.y - .16, o.z, M, 1.04 * st, st, st); } continue; }
        if (k === 'dropnut') { const w = q.warn || 0, V = this.V; if (V && w > 0) { T.pos(q.cs, x, .02, o); V.spots.put(o.x, o.y, o.z, (.45 + .75 * w) * 1.15, F.yaw + PI / 2, 0, 0, .25 + .5 * w); } if (q.cy > 8.8 || (q.on === 0 && q.cy < 2)) continue; T.pos(q.cs, x, q.cy, o); TT.turnM(F.yaw + q.yaw, 0, 0, M); const f = q.cy > 1 ? 1.12 : 1; this.put('dropnut', o.x, o.y, o.z, M, sc / f, sc * f, sc / f); if (V && q.cy < .3 && q.lcy > .5 && V.dust) { V.dust(o, 8, { k: 1.1 }); } q.lcy = q.cy; continue; }
        if (k === 'hoop') { T.pos(q.cs, x, q.cy, o); TT.turnM(F.yaw, 0, Math.sin(tm * 1.6 + q.s) * .06, M); this.put('hoop', o.x, o.y, o.z, M, sc * (1 + .02 * Math.sin(tm * 5))); continue; }
        if (k === 'tramp' || k === 'cannon') { const b = q.bmp ? Math.max(0, q.bmp - tm) : 0, w = b > 0 ? Math.sin(b * 26) * b * .8 : 0; T.pos(q.cs, x, 0, o); TT.turnM(F.yaw, pit, roll, M); this.put(q.shape, o.x, o.y, o.z, M, sc * (1 - w * .3), sc * (1 + w), sc * (1 - w * .3)); continue; } if (q.shape === '-') { this.wet.put(T, q, st); continue; }
        const c = TT.KINDS[k].cls, b = BASE[k], sx = b ? q.hw / b : sc;
        T.pos(q.cs, x, y, o); if (q.along) TT.turnM(F.yaw + PI / 2, 0, pit, M); else TT.turnM(F.yaw + q.yaw, k === 'ramp' ? pit : pit * .6, roll, M); const wob = q.hitT && q.hitT > time ? Math.sin((q.hitT - time) * 26) * .06 * (q.hitT - time) : 0; if (wob) M[1] += wob; this.put(q.shape, o.x, o.y - (c === 'hard' ? .01 : 0), o.z, M, q.along ? q.hl / 1.84 : b ? sx * st : sc, b ? st : sc, b ? st : sc);
      }
      this.farK = 0; if (race) { this.shots(race, tm, dt); this.special(race, tm, dt); }
    }
    /* the big fan beside the road, on the side the wind comes from, and the wind itself */
    fan(T, q, F, tm, dt) {
      const o = this.o, M = this.M, V = this.V, d = q.dir, a = F.yaw - d * PI / 2; for (const e of [-3.4, 3.4]) { const f = T.frame(q.s + e, this.F2 || (this.F2 = {})), b = f.yaw - d * PI / 2; T.pos(q.s + e, -d * (f.hw + 1.5), 0, o); TT.turnM(b, 0, 0, M); this.put('fan', o.x, o.y, o.z, M, 1.25); TT.turnM(b, 0, tm * 11 + e, M); this.put('fanblade', o.x, o.y + 1.52 * 1.25, o.z, M, 1.25); }
      if (!V || !V.puffs) return; const vx = Math.sin(a), vz = Math.cos(a); if (Math.random() < dt * 34 * V.q.fx) { const s = q.s + (Math.random() * 2 - 1) * q.hl, w = F.hw + 1; T.pos(s, -d * w * (.2 + .8 * Math.random()), .25 + Math.random() * 1.5, o); V.puffs.add({ x: o.x, y: o.y, z: o.z, vx: vx * 9, vz: vz * 9, s: [.9, 1.5], c: [1.1, 1.15, 1.2], a: .42, life: .5, i: 7, rot: PI / 2, add: .6 }); if (Math.random() < .3 && V.chips) V.chips.add(V.W.bitE || 'bit_leaf', { x: o.x, y: o.y, z: o.z, vx: vx * 12, vz: vz * 12, vy: 1, g: 2, flut: .6, sc: .9, life: .9 }); }
    }
    /* the crown nobody has, and the giant pumpkin that comes after everybody */
    special(race, tm) {
      const T = this.T, o = this.o, M = this.M, V = this.V, c = race.crown, b = race.boss; if (c && c.by < 0 && race.t > -3) { T.pos(c.s, c.x, .55 + .12 * Math.sin(tm * 3), o); TT.turnM(tm * 2, 0, .12, M); this.put('crown', o.x, o.y, o.z, M, 2.6); if (V && Math.random() < .3) V.puffs.add({ x: o.x + (Math.random() - .5), y: o.y + Math.random(), z: o.z + (Math.random() - .5), vy: .8, s: [.34, .05], c: [1.9, 1.35, .42], a: 1, life: .6, i: 2, add: 1 }); if (V) V.spots.put(o.x, o.y - .5, o.z, .8, 0, 0, 0, .4); }
      if (b && b.s > T.s0) { const k = 3.0, r = .82 * k, f = T.frame(b.s, this.F2 || (this.F2 = {})), h = Math.abs(Math.sin(tm * 5.2)) * .35; T.pos(b.s, b.x, r + h, o); TT.turnM(f.yaw, b.s / r, 0, M); this.put('pumpkin', o.x, o.y, o.z, M, k, k, k, [1.0, .82, .80]); if (V) { V.spots.put(o.x, o.y - r - h + .03, o.z, 3.6, f.yaw, 0, 0, .6); if (Math.random() < .5) V.dust({ x: o.x + (Math.random() - .5) * 3, y: o.y - r, z: o.z + (Math.random() - .5) * 2 }, 2, { k: 1.8, a: .4 }); } }
    }
    shots(race, tm) {
      const T = this.T, o = this.o, M = this.M; for (const q of race.shots) { const F = T.frame(q.s, this.F); if (q.k === 'soap') { T.pos(q.s, q.x, .02 + Math.max(0, .5 - q.t) * 1.2, o); TT.turnM(F.yaw + q.id, 0, 0, M); this.put('soap', o.x, o.y, o.z, M, Math.min(1, q.t * 5 + .2)); } else if (q.k === 'honey') { const k = sstep(0, .5, q.t) * sstep(0, .8, q.life); this.wet.put(T, { s: q.s, x: q.x, yaw: .4, hw: 2.25, hl: 1.75, kind: 'honey' }, k); T.pos(q.s + .1, q.x + .35, .17, o); TT.turnM(F.yaw - .9, 0, 1.42, M); this.put('honey', o.x, o.y, o.z, M, .85 * Math.min(1, q.t * 5 + .2)); } else if (q.k === 'bees') this.swarm(T, q.s, q.x, q.y, tm, F.yaw, 1, .42);
      else if (q.k === 'pad') this.pads.put(T, { s: q.s, x: q.x, hw: 1.25, hl: 1.7 }, sstep(0, .25, q.t) * sstep(0, .5, q.life)); else if (q.k === 'puddle' || q.k === 'icepatch') this.wet.put(T, { s: q.s, x: q.x, yaw: q.id * 1.7 % 2 - 1, hw: 1.4, hl: 1.6, kind: q.k === 'puddle' ? 'mud' : 'ice' }, sstep(0, .3, q.t) * sstep(0, .9, q.life));
      else if (q.k === 'fake') { T.pos(q.s, q.x, .26 + Math.sin(tm * 2.6 + q.s * .7) * .06, o); TT.turnM(F.yaw + tm * 1.1 + q.s * .22, 0, Math.sin(tm * 1.7 + q.s) * .07, M); this.put('fake', o.x, o.y, o.z, M, Math.min(1, q.t * 4 + .2)); }
      else if (q.k === 'brick') { const u = Math.min(1, q.t * 3.2), h = u < 1 ? 1.4 * Math.sin(u * PI) : 0, z = 1 + .22 * Math.exp(-Math.max(0, q.t - .3) * 9) * Math.sin(q.t * 30) * (u < 1 ? 0 : 1); T.pos(q.s, q.x, h, o); TT.turnM(F.yaw, -Math.atan(F.slope), F.bank, M); this.put('tbrick' + (q.v2 || 0) % 3, o.x, o.y, o.z, M, (.3 + .7 * u) * 1.05, (.3 + .7 * u) * z, .3 + .7 * u); }
      else if (q.k === 'pea') { T.pos(q.s, q.x, q.y, o); TT.turnM(tm * 14 + q.id, tm * 11, 0, M); this.put('pea', o.x, o.y, o.z, M, .72); } else if (q.k === 'frisbee') { T.pos(q.s, q.x, q.y, o); TT.turnM(tm * 22, .10, .06, M); this.put('frisbee', o.x, o.y, o.z, M, 1.15); if (this.V && Math.random() < .5) this.V.puffs.add({ x: o.x, y: o.y, z: o.z, s: [.5, .1], c: [1.4, .9, .5], a: .4, life: .3, i: 0, add: .8 }); } else if (q.k === 'pumpkin' || q.k === 'stray') { const h = Math.abs(Math.sin(q.t * 7)) * .22; T.pos(q.s, q.x, .8 + h, o); TT.turnM(F.yaw, q.t * q.v / .8, 0, M); this.put('pumpkin', o.x, o.y, o.z, M, Math.min(1, q.t * 5 + .3)); } else if (q.k === 'mudball') { T.pos(q.s, q.x, q.y, o); TT.turnM(tm * 9, tm * 7, 0, M); this.put('mudball', o.x, o.y, o.z, M, .8); } }
    }
    /* five bees around one spot; w = how wide they fly */
    swarm(T, s, x, y, tm, yaw, k, w) { const o = this.o, M = this.M; for (let i = 0; i < 5; i++) { const q = tm * (5.2 + i * .5) + i * 1.257, dx = Math.cos(q) * w * (1 + .2 * Math.sin(tm * 3 + i)), ds = Math.sin(q) * w * 1.1, h = Math.sin(tm * 7 + i * 2.1) * .16 + (i % 3 - 1) * .12; T.pos(s + ds, x + dx, y + h, o); TT.turnM(yaw + (w > .6 ? PI / 2 - q : Math.sin(q) * .5), Math.sin(tm * 9 + i) * .2, Math.sin(tm * 60 + i) * .10, M); this.put('bee', o.x, o.y - .15, o.z, M, .62 * k, .62 * k * (1 + .05 * Math.sin(tm * 90 + i)), .62 * k); } }
    /* a rope from a to b with a slack k, its loop at the end */
    line(a, b, k, loop) { const M = this.M, N = 6, at = i => { const u = i / N; return [lerp(a.x, b.x, u), lerp(a.y, b.y, u) - Math.sin(u * PI) * k, lerp(a.z, b.z, u)]; }; let p = at(0); for (let i = 1; i <= N; i++) { const q = at(i), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || .01; TT.turnM(Math.atan2(dx, dz), -Math.asin(clamp(dy / l, -1, 1)), 0, M); this.put('rope', p[0], p[1], p[2], M, 1.25, 1.25, l * 1.02); p = q; } if (loop) { TT.turnM(Math.atan2(b.x - a.x, b.z - a.z), .25, 0, M); this.put('loop', b.x, b.y, b.z, M, loop); } }
    end() { this.pads.end(); this.belts.end(); this.wet.end(); for (const n in this.B) { const b = this.B[n]; if (b) b.count(b.k || 0); } }
    dispose() { this.pads.dispose(); this.belts.dispose(); this.wet.dispose(); for (const n in this.B) if (this.B[n]) this.B[n].dispose(); }
  }
  TT.Things = Things;
})();
/* ==== src/gfx/65-actors.js ==== */
/* A runner on the screen: takes what the rules say about it (place, speed, falling over, items) and turns it into a living animal with dust, flames and bubbles. */
(function () {
  'use strict';
  const { clamp, lerp, sstep, damp } = TT, PI = Math.PI, T2 = PI * 2, sin = Math.sin, cos = Math.cos, R = Math.random, rr = TT.rr, SC = 1.14;
  /* the bubble of the shield, also used for the picture of the item */
  const BV = `varying vec3 vN, vW; void main(){ vec3 p = position; float w = sin(uTime * 3.0 + p.y * 4.0) * .018 + sin(uTime * 4.3 + p.x * 5.0) * .014; p *= 1.0 + w; vec4 q = modelMatrix * vec4(p, 1.0); vW = q.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * tView(q.xyz); }`;
  const BF = `uniform float uA; varying vec3 vN, vW; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float nv = abs(dot(N, V)), f = pow(1.0 - nv, 2.2), th = nv * 3.0 + sin(vW.y * 5.0 + uTime * 1.4) * .35 + sin(vW.x * 4.0 - uTime) * .25; vec3 ir = .5 + .5 * cos(6.283 * (th * vec3(.9, 1.05, 1.25) + vec3(0.0, .33, .60))); vec3 R = reflect(-V, N), c = mix(vec3(.75, .92, 1.0), ir, .55) * (.10 + 1.05 * f) + mix(uGround, uSky, R.y * .5 + .5) * .16; c += uSunC * (pow(max(dot(N, normalize(V + uSun)), 0.0), 190.0) * 2.2 + smoothstep(.985, .995, dot(N, normalize(V * .7 + vec3(-.42, .62, 0.0)))) * .7); float a = clamp(.10 + f * .75, 0.0, 1.0) * uA; vec4 o = tOut(c, vW, 1.0); gl_FragColor = vec4(o.rgb * uA * (.25 + .75 * a), a * .62); }`;
  let ball = null; TT.bubble = function () { ball = ball || new THREE.SphereGeometry(1, 40, 28); const m = new THREE.Mesh(ball, TT.mat({ uniforms: { uA: { value: 1 } }, vertexShader: BV, fragmentShader: BF, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = 36; return m; };
  /* soft dark spots under the runners: they show how high somebody is */
  class Spots {
    constructor(cap) { this.a = new Float32Array(cap * 8); this.b = new THREE.InstancedInterleavedBuffer(this.a, 8); this.b.setUsage(THREE.DynamicDrawUsage); const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.setAttribute('p0', new THREE.InterleavedBufferAttribute(this.b, 4, 0)); g.setAttribute('p1', new THREE.InterleavedBufferAttribute(this.b, 4, 4)); g.instanceCount = 0; this.k = 0; this.mesh = new THREE.Mesh(g, TT.mat({ vertexShader: `attribute vec4 p0, p1; varying vec2 vQ; varying float vA; void main(){ vQ = position.xz; vA = p1.w; float a = p1.x, c = cos(a), s = sin(a); vec2 q = position.xz * p0.w * vec2(.62, 1.0); q = vec2(q.x * c + q.y * s, -q.x * s + q.y * c); vec3 w = p0.xyz + vec3(q.x, q.x * p1.y + q.y * p1.z, q.y); vec4 v = tView(w); v.z += .03; gl_Position = projectionMatrix * v; }`, fragmentShader: `varying vec2 vQ; varying float vA; void main(){ float d = length(vQ), a = smoothstep(1.0, .1, d); gl_FragColor = vec4(vec3(1.0 - a * a * vA), 1.0); }`, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; }
    put(x, y, z, size, yaw, gx, gz, a) { const o = this.k++ * 8, A = this.a; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = size; A[o + 4] = yaw; A[o + 5] = gx; A[o + 6] = gz; A[o + 7] = a; }
    end() { this.g.instanceCount = this.k; TT.send(this.b, this.k * 8); this.k = 0; }
  }
  TT.Spots = Spots;
  /* light ribbons behind somebody who dashes */
  class Trails {
    constructor(n) { const N = this.N = 16, k = this.n = n * 2; this.P = Array.from({ length: k }, () => ({ L: [], a: 0 })); const g = this.g = new THREE.BufferGeometry(), I = []; this.v = new Float32Array(k * N * 2 * 3); this.c = new Float32Array(k * N * 2 * 4); for (let s = 0; s < k; s++) for (let i = 0; i < N - 1; i++) { const a = (s * N + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(this.v, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); this.mesh = new THREE.Mesh(g, TT.mat({ vertexShader: 'attribute vec4 col; varying vec4 vC; varying float vE; void main(){ vC = col; vE = mod(float(gl_VertexID), 2.0) * 2.0 - 1.0; gl_Position = projectionMatrix * tView(position); }', fragmentShader: 'varying vec4 vC; varying float vE; void main(){ float e = 1.0 - vE * vE; float a = vC.a * e; gl_FragColor = vec4(vC.rgb * a, a * .15); }', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 34; }
    feed(i, x, y, z, a, col, w) { const p = this.P[i], L = p.L; L.unshift([x, y, z, a]); if (L.length > this.N) L.pop(); p.c = col; p.w = w; p.live = L.some(q => q[3] > .01); }
    end() { const N = this.N; let any = false; this.P.forEach((p, s) => { for (let i = 0; i < N; i++) { const q = p.L[Math.min(i, p.L.length - 1)] || [0, -99, 0, 0], o = (s * N + i) * 6, c = (s * N + i) * 8, t = i / (N - 1), w = (p.w || .1) * (1 - t * .8), a = i < p.L.length ? q[3] * (1 - t) * (1 - t) : 0; if (a > 0) any = true; this.v[o] = this.v[o + 3] = q[0]; this.v[o + 1] = q[1] - w; this.v[o + 4] = q[1] + w; this.v[o + 2] = this.v[o + 5] = q[2]; const k = p.c || [1, 1, 1]; for (const e of [0, 4]) { this.c[c + e] = k[0]; this.c[c + e + 1] = k[1]; this.c[c + e + 2] = k[2]; this.c[c + e + 3] = a; } } }); this.mesh.visible = any; if (any) { this.g.attributes.position.needsUpdate = true; this.g.attributes.col.needsUpdate = true; } }
  }
  TT.Trails = Trails;
  class Actor {
    /* o: { data, tex, look, shells } as loaded by TT.Files.animal */
    constructor(o) { this.an = new TT.Animal(o.data, o.tex, Object.assign({}, o.look, { shells: o.shells === undefined ? 16 : o.shells })); this.root = new THREE.Object3D(); this.root.rotation.order = 'YXZ'; this.mid = new THREE.Object3D(); this.mid.rotation.order = 'YXZ'; this.root.add(this.mid); this.mid.add(this.an); this.cy = .43; this.an.position.y = -this.cy; this.mid.position.y = this.cy; this.shade = this.an.shade; this.big = 1; this.sq = 1; this.lean = 0; this.px = 0; this.o = {}; this.stp = 0; this.ps = {}; this.hap = 0; this.look = [0, 0]; this.lookT = 0; this.shells = -1; this.pt = 0; this.glow = 0; this.face = 0; this.bub = null; this.bubA = 0; this.vis = true; }
    /* how much hair to draw at this distance; k = quality 0..1 */
    detail(d, k, me, posed) { this.an.setLod((me && k > .1 && (posed || k > .6 || d < 3.3)) || (d < 3.2 && k > .7) ? 0 : d < 17 ? 1 : 2); const n = Math.round(me ? 6 + 18 * k : d < 5 ? 5 + 11 * k : d < 12 ? 4 + 6 * k : d < 26 ? 3 + 3 * k : d < 60 ? 2 : 0); if (n !== this.shells) { this.shells = n; this.an.setShells(n); } }
    /* see-through: 1 = not at all. Used for the ghost and for whoever stands between the camera and the player */
    veil(k, dt) { this.fd = this.fd === undefined ? k : damp(this.fd, k, 11, dt); this.an.fade(this.fd); if (this.fd < .1) this.shade.visible = false; }
    /* T, r = the runner in the rules, a = how far between the last two steps, t = race time */
    update(T, r, a, dt, t, V) {
      const s = lerp(r.ps, r.s, a), x = lerp(r.px, r.x, a), y = lerp(r.py, r.y, a), th = r.pth === undefined ? r.th : lerp(r.pth, r.th, a), o = this.o, F = T.frame(s, this.F || (this.F = {})), an = this.an, C = TT.RULES; this.s = s; this.x = x; this.y = y; T.pos(s, x, y, o); this.wx = o.x; this.wy = o.y; this.wz = o.z; this.yaw = F.yaw;
      const under = r.splash > .12 || r.hide; this.vis = !under; this.root.visible = !under; an.shade.visible = !under; const tum = r.tum > 0 ? 1 - r.tum / r.tumD : 0, spin = r.spin > 0 ? 1 - r.spin / (r.spinD || 1) : 0, v = r.v / C.V, still = r.finish && r.v < .5; this.rest = still ? (this.rest || 0) + dt : 0;
      /* size: the growing fruit, and squashed flat by somebody who had one */
      this.big = damp(this.big, r.big > 0 ? 1.85 : this.swell(r), 7, dt); const fl = r.flat > .25 ? .30 : 1; this.sqv = (this.sqv || 0) + ((fl - this.sq) * 210 - (this.sqv || 0) * 15) * Math.min(dt, .03); this.sq = clamp(this.sq + this.sqv * Math.min(dt, .03), .22, 1.4); const S = SC * this.big, w = 1 + (1 - this.sq) * .42; this.root.scale.set(S * w, S * this.sq, S * w); this.S = S;
      /* turning, leaning, climbing */
      const onr = y > .02 && !r.air ? 1 : 0, pit = r.air ? clamp(-r.vy * .030, -.30, .34) : onr ? -.36 : -Math.atan(F.slope); this.pit = damp(this.pit || 0, pit, r.air ? 6 : 16, dt); this.lean = damp(this.lean, r.st * .15 * clamp(v, 0, 1.2) + F.bank * .7, 9, dt); let yaw = F.yaw - th * 1.12; if (still) { this.face = damp(this.face, 1, 3.2, dt); yaw += this.face * (r.face === undefined ? PI * .86 : r.face); } else this.face = 0; this.hd = yaw; this.root.position.set(o.x, o.y, o.z); this.root.rotation.set(this.pit, yaw, this.lean);
      /* somersaults and turns */
      let ax = 0, ay = 0, az = 0, up = 0; if (tum > 0 && tum < 1) { const k = sstep(0, .66, tum); ax = k * T2 * (r.hits % 2 ? 1 : 1); up = sin(clamp(tum / .66, 0, 1) * PI) * .10; } if (spin > 0) { ay = -(1 - Math.pow(1 - spin, 2)) * T2 * 2; az = sin(spin * PI) * -.12; } if (r.trick) { const k = sstep(0, .62, r.trT || 0), m = r.id % 3 === 0 || r.kind === 'pig' ? 'x' : r.kind === 'cat' || r.kind === 'redpanda' ? 'z' : 'y'; if (m === 'x') ax = k * T2; else if (m === 'z') az = k * T2; else ay = k * T2; } this.mid.position.y = this.cy + up; const tx = ax, ty = ay, tz = az;
      /* what the body does */
      const p = this.ps, hot = r.hot > 0, dash = r.dashT > 0 || r.boost > 0 || r.pad > 0 || hot, me = V && V.me === r.id; if ((this.lookT -= dt) < 0) { this.lookT = rr(.8, 2.6); this.look = R() < .55 ? [0, 0] : [rr(-.5, .5), rr(-.12, .12)]; } p.v = still ? 0 : v * (r.sleep > 0 ? .9 : 1); p.steer = r.st; p.air = (r.air && !(tum > 0)) || r.trick ? 1 : 0; p.vy = r.vy; p.y = y; p.dash = dash ? 1 : 0; p.happy = still ? 1 : r.trick || r.leap > 0 || r.boost > .3 ? .8 : 0; p.sit = still && this.rest > .7 && r.place > 1 ? 1 : 0; p.wag = still ? 1 : undefined; p.pant = still ? .8 : v > .5 ? .35 : t < 0 ? .3 : 0; p.eyes = tum > 0 && tum < .8 ? 1 : r.bees > 0 ? .55 + .4 * sin(t * 11) : r.sleep > 0 ? .82 + .1 * sin(t * 3) : spin > 0 ? .75 : undefined; p.mouth = r.air || hot ? .55 : 0; p.look = r.sleep > 0 ? [sin(t * 2.4) * .3, .42] : t < 0 || still ? this.look : tum > .7 && tum < 1 ? [sin(tum * 60) * .5, .1] : [this.look[0] * .25, 0]; p.slide = an.rig.g.slide && r.on === 'ice' && !r.air && !(tum > 0) && !still && v > .35 ? 1 : 0; p.kick = 0; if (r.air !== this.la) { if (!r.air) p.kick = 1.5 / Math.max(dt, .012) * .012 * 10; this.la = r.air; }
      { const m = this.moves(r, dt, t, p, v, still); this.mid.rotation.set(tx + m[0], ty + m[1], tz + m[2]); this.mid.position.y += m[3]; }
      if (r.show) { const q = r.show; p.v = q.v || 0; p.steer = q.steer || 0; p.happy = q.happy || 0; p.sit = q.sit || 0; p.wag = q.wag; p.pant = q.pant || 0; p.eyes = q.eyes; p.mouth = q.mouth || 0; p.look = q.look || [0, 0]; p.dash = p.slide = 0; p.air = q.y > .02 ? 1 : 0; this.root.position.y += q.y || 0; this.root.rotation.y = F.yaw + (q.turn || 0); this.hd = this.root.rotation.y; }
      if (still && r.place === 1 && this.rest > .3) { const h = this.rest * 2.3 % 1; this.root.position.y += Math.max(0, sin(h * PI)) * .34 * (this.rest % 3 < 1.9 ? 1 : 0); }
      an.pose(dt, p); const U = an.u; U.uStain.value.w = damp(U.uStain.value.w, r.stain || 0, 6, dt); const gl = hot ? .34 + .12 * sin(t * 30) : r.dashT > 0 ? .16 : r.safe > .2 && !(r.tum > 0) && !r.finish && !r.sleep ? .10 + .10 * sin(t * 24) : 0; this.glow = damp(this.glow, gl, 14, dt); U.uGlow.value.set(hot ? 1.6 : 1, hot ? .55 : .92, hot ? .12 : .70, clamp(this.glow, 0, .6)); this.thin = r.veil > 0 ? (r.veil < 1.1 && sin(t * 20) > 0 ? .85 : .58) : 1; if (r.veil > 0) U.uGlow.value.set(.55, .80, 1.45, .42); if (r.ghost) { U.uGlow.value.set(.55, .85, 1.35, .46); an.shade.visible = false; } this.shine(r, t, U); this.ghost = r.ghost; U.uDrag.value.set(-sin(F.yaw) * v * .55, .1 * clamp(-r.vy * .1, -1, 1), -cos(F.yaw) * v * .55).multiplyScalar(dash ? 1.5 : 1);
      this.root.updateMatrixWorld(true); an.shade.matrixWorld.copy(an.matrixWorld); an.shade.matrix.copy(an.matrixWorld);
      if (V) this.effects(T, r, dt, t, V, v, dash, hot, still, F);
    }
    effects(T, r, dt, t, V, v, dash, hot, still, F) {
      const o = this.o, S = this.S, fx = sin(this.hd), fz = cos(this.hd), P = V.puffs, dist = this.dist || 0, g = V.spots, o2 = this.o2 || (this.o2 = {}); T.pos(this.s, this.x, .015, o2); if (this.vis && !r.ghost) g.put(o2.x, o2.y, o2.z, S * (this.an.rig.g.bird ? .52 : .66) * (1 + this.y * .10), this.hd, -sin(F.bank) * -1, F.slope * .0, .42 / (1 + this.y * .9));
      const n = this.an.rig.step, d = n - this.stp; this.stp = n; if (d > 0 && !r.air && this.vis) { if (V.step) V.step(r, this, v); if (dist < 34 && v > .35) { const surf = r.on, W = V.W, few = V.q.fx < .5 && dist > 8; if (!few) for (let i = 0; i < (dash ? 2 : 1); i++) { const sd = rr(-.16, .16) * S, bk = (this.an.rig.g.bird ? rr(-.14, .10) : rr(-.35, .3)) * S, x = o2.x + fz * sd + fx * bk, z = o2.z - fx * sd + fz * bk, y = o2.y + .04; if (surf === 'mud') { for (let q = 0; q < 2; q++) P.add({ x, y, z, vx: -fx * 2 + rr(-1.4, 1.4), vz: -fz * 2 + rr(-1.4, 1.4), vy: rr(1.5, 3.6), g: 12, s: [.09, .05], c: [.13, .075, .035], i: 3, life: .5, a: .95 }); } else if (surf === 'water' || surf === 'ice' && W.wet !== 0) { for (let q = 0; q < 2; q++) P.add({ x, y, z, vx: rr(-1.6, 1.6) - fx, vz: rr(-1.6, 1.6) - fz, vy: rr(1.6, 4), g: 12, s: [.07, .04], c: [.72, .86, .92], i: 3, life: .45, a: .8 }); } else { const c = surf === 'edge' ? W.dustE || [.42, .50, .22] : W.dust || [.68, .54, .38]; P.add({ x, y: y + .03, z, vx: -fx * v * rr(.5, 1.6) + rr(-.5, .5), vz: -fz * v * rr(.5, 1.6) + rr(-.5, .5), vy: rr(.2, .8), drag: 2.2, s: [.14 * S, (dash ? .75 : .46) * S], c, a: (dash ? .42 : .26) * (dist > 14 ? .7 : 1), life: rr(.35, .62), i: 0, vr: rr(-1, 1) }); if (surf === 'edge' && R() < .35 && V.chips) V.chips.add(W.bitE || 'bit_leaf', { x, y: y + .1, z, vx: -fx * 1.5 + rr(-1, 1), vy: rr(1.4, 2.6), vz: -fz * 1.5 + rr(-1, 1), sc: rr(.5, .9), life: .7, y0: o2.y, g: 9 }); } } } }
      if (hot && this.vis) for (let i = 0; i < 2; i++) { const k = R(); P.add({ x: o.x - fx * .5 * S + rr(-.13, .13), y: o.y + rr(.25, .55) * S, z: o.z - fz * .5 * S + rr(-.13, .13), vx: -fx * rr(1, 4), vz: -fz * rr(1, 4), vy: rr(.4, 1.6), s: [.40 * S, .08], c: k < .4 ? [2.2, 1.25, .30] : k < .8 ? [2.0, .52, .08] : [1.2, .16, .03], a: .75, life: rr(.18, .36), add: 1, i: 0, vr: 3 }); }
      if (V.things && this.vis) { this.extras(T, r, dt, t, V, o, S, fx, fz); this.looks(T, r, dt, t, V, v, still, fx, fz); }
      const tr = V.trails, ti = r.id * 2; if (tr && ti + 1 < tr.n) { const al = this.vis && (r.dashT > 0 || r.boost > 0 || r.pad > 0) ? (hot ? .75 : .62) : 0, c = hot ? [1.5, .60, .14] : r.trickT ? [1, .8, .4] : [1.0, .93, .72]; for (const k of [-1, 1]) tr.feed(ti + (k > 0 ? 1 : 0), o.x + fz * k * .24 * S - fx * .32 * S, o.y + .36 * S, o.z - fx * k * .24 * S - fz * .32 * S, al, c, .085 * S); }
      if (r.sleep > 0 && R() < dt * 2.6) P.add({ x: o.x + fx * .35, y: o.y + .95 * S, z: o.z + fz * .35, vx: rr(-.2, .5), vy: .8, vz: rr(-.2, .2), s: [.12, .34], c: [.95, .95, 1.4], a: .95, life: 1.1, i: 6, rot: rr(-.4, .2), vr: .2, add: .6 });
      if (r.tum > 0 && r.tum < r.tumD * .55 || r.spin > 0) { this.pt -= dt; if (this.pt < 0) { this.pt = .09; const a = t * 9; P.add({ x: o.x + cos(a) * .34 * S, y: o.y + 1.02 * S, z: o.z + sin(a) * .34 * S, vy: .1, s: [.20, .10], c: [1.6, 1.25, .35], a: 1, life: .32, i: 2, rot: a, add: .8 }); } }
      if (still && r.place <= 3 && R() < dt * 1.6) P.add({ x: o.x + rr(-.4, .4), y: o.y + .9, z: o.z + rr(-.4, .4), vy: .9, vx: rr(-.2, .2), s: [.10, .26], c: [1.5, .40, .48], a: 1, life: 1.2, i: 4, rot: rr(-.3, .3), add: .5 });
      /* the bubble */
      const want = r.shield > 0 && !r.finish ? 1 : 0; if (want && !this.bub) { this.bub = TT.bubble(); V.fxg.add(this.bub); } if (this.bub) { this.bubA = damp(this.bubA, want, want ? 9 : 26, dt); this.bub.visible = this.bubA > .02 && this.vis; const k = (.80 + .06 * sin(t * 3)) * S * (.6 + .4 * this.bubA) * (r.shield > 0 && r.shield < 2 ? 1 + .04 * sin(t * 22) : 1); this.bub.position.set(o.x, o.y + .46 * S, o.z); this.bub.scale.setScalar(k); this.bub.material.uniforms.uA.value = this.bubA; }
      /* three chicks that fetch the snacks */
      if (r.chicks > 0 && V.things) { const M = this.M || (this.M = new Float32Array(9)), k = Math.min(1, r.chicks * 2, (7 - r.chicks) * 3); for (let i = 0; i < 3; i++) { const q = t * 3.4 + i * 2.09, dx = [-.95, .95, 0][i] + sin(q) * .3, ds = [.1, .1, -1.0][i] + cos(q * 1.3) * .35, h = Math.abs(sin(t * 13 + i * 2)) * .22, p = T.pos(this.s + ds, this.x + dx, h, this.o3 || (this.o3 = {})); TT.turnM(this.yaw + sin(q * 2) * .3, sin(t * 13 + i * 2) * .15, 0, M); V.things.put(h > .09 ? 'chick2' : 'chick', p.x, p.y, p.z, M, .95 * k); } }
    }
    /* what can be seen of the items of the second batch: springs under the paws, the rope, bees, the drum, honey on the feet */
    extras(T, r, dt, t, V, o, S, fx, fz) {
      const H = V.things, M = this.M || (this.M = new Float32Array(9)), P = V.puffs;
      if (r.leap > 0 && this.y > .05 && !r.shot && !(r.sk > 0 && r.K === 'moon')) { const h = clamp(this.y * .8, .1, .34) * (1 + .25 * sin(t * 26) * clamp(r.leap - 1.4, 0, 1)); for (const sx of [-1, 1]) for (const sz of this.an.rig.g.bird ? [0] : [-1, 1]) { const a = sx * (sz ? .125 : .09) * S, b = (sz * .235 + .02) * S; TT.turnM(this.hd, this.pit * .8, 0, M); H.put('coil', o.x + fz * a + fx * b, o.y - h * .86 - b * sin(this.pit || 0) * .8, o.z - fx * a + fz * b, M, .82, h / .24, .82); } }
      if (r.bees > 0) { const p = T.pos(this.s, this.x, 0, this.o3 || (this.o3 = {})); H.swarm(T, this.s + .1, this.x, .72 * S + this.y, t, this.yaw, clamp(r.bees * 3, 0, 1), .72); if (!p) return; }
      if (r.pull > 0) { const q = V.actors[r.pullTo]; if (q && q.vis) { const u = sstep(0, .22, 2.2 - r.pull), a = { x: o.x + fx * .36 * S, y: o.y + .50 * S, z: o.z + fz * .36 * S }, k = q.S || 1, b = { x: lerp(a.x, q.wx, u), y: lerp(a.y, q.wy + .46 * k, u) + sin(u * PI) * 1.2, z: lerp(a.z, q.wz, u) }; H.line(a, b, .10 + .5 * (1 - u), 1.05 * k); } }
      if (r.drum > 0) { const n = (1.75 - r.drum) / .75, f = n - Math.floor(n), b = r.drum < .02 ? 0 : Math.exp(-f * 6), k = Math.min(1, (1.75 - r.drum) * 8, r.drum * 6); TT.turnM(this.yaw + .3, -.42, 0, M); H.put('drum', o.x, o.y + (1.02 + .10 * b) * S, o.z, M, (.80 + .22 * b) * k, (.80 - .16 * b) * k, (.80 + .22 * b) * k); }
      if (r.sticky > 0 && R() < dt * 26) P.add({ x: o.x + rr(-.25, .25) * S, y: o.y + rr(.03, .25), z: o.z + rr(-.25, .25) * S, vx: rr(-.6, .6), vz: rr(-.6, .6), vy: rr(.8, 2.2), g: 9, s: [.10, .05], c: [.95, .50, .06], i: 3, life: .5, a: .95 });
      if (r.veil > 0 && R() < dt * 16) P.add({ x: o.x + rr(-.35, .35) * S, y: o.y + rr(.1, .95) * S, z: o.z + rr(-.35, .35) * S, vy: rr(.2, .7), s: [.10, .03], c: [1.1, 1.3, 2.0], a: .8, life: rr(.4, .8), i: 2, add: 1, vr: 2 });
    }
    dispose() { this.an.dispose(); if (this.bub) this.bub.material.dispose(); }
  }
  TT.Actor = Actor;
})();
/* ==== src/gfx/66-wear.js ==== */
/* Hats, scarves, glasses and packs on the animals. A piece hangs on one bone and follows it; where it sits on each animal is in the table. */
(function () {
  'use strict';
  /* per animal, all in the resting pose: hat = middle and radius of a ball that fills the top of the head [height, z, radius, turned back], neck = the ring round the neck [height, z, radius, leaning forward], eyes [height, z, half the distance], back [height, z, half the width] */
  const FIT = TT.FIT = {
    pig: { hat: [.672, .462, .176, .02], neck: [.556, .312, .212, 1.02], eyes: [.692, .616, .108], back: [.722, -.03, .205] },
    shiba: { hat: [.805, .335, .155, .10], neck: [.655, .262, .158, .59], eyes: [.8085, .470, .0725], back: [.640, -.02, .165] },
    corgi: { hat: [.668, .335, .152, .08], neck: [.512, .256, .168, .57], eyes: [.658, .474, .0725], back: [.500, -.04, .165] },
    cat: { hat: [.712, .330, .138, .06], neck: [.552, .246, .130, .65], eyes: [.692, .446, .0640], back: [.566, -.03, .148] },
    bunny: { hat: [.592, .300, .116, .04], neck: [.464, .168, .148, .52], eyes: [.598, .366, .0800], back: [.566, .00, .156] },
    lamb: { hat: [.806, .285, .128, .06], neck: [.672, .226, .137, .54], eyes: [.812, .392, .0800], back: [.690, -.02, .162] },
    redpanda: { hat: [.628, .338, .152, .06], neck: [.486, .250, .168, .61], eyes: [.630, .464, .0700], back: [.548, -.01, .170] },
    capybara: { hat: [.636, .352, .136, .06], neck: [.540, .262, .172, .48], eyes: [.690, .420, .0840], back: [.588, -.04, .190] },
    fox: { hat: [.752, .323, .141, .10], neck: [.625, .243, .134, .59], eyes: [.757, .447, .0660], back: [.620, -.02, .148], fine: { fox_checktie: [.96, 0, -.09], fox_longscarf: [.93, 0, -.09] } },
    duckling: { hat: [.758, .085, .172, .05], neck: [.590, .060, .140, .12], eyes: [.774, .218, .1130], back: [.545, -.09, .165, -.5] },
    hedgehog: { hat: [.350, .244, .145, .06], neck: [.320, .185, .168, .95], eyes: [.387, .366, .0660], back: [.522, -.05, .205], fine: { cape: [1.10, .17, 0] } },
    panda: { hat: [.700, .330, .176, .06], neck: [.535, .235, .195, .57], eyes: [.6955, .490, .0770], back: [.642, -.03, .205], fine: { panda_spacering: [.94, 0, -.06], panda_teapot: [.96, .06, -.07], panda_leafhat: [1, -.12, 0] } },
    otter: { hat: [.500, .365, .136, .05], neck: [.420, .280, .140, .62], eyes: [.568, .497, .0720], back: [.436, -.02, .137], fine: { otter_visor: [1.16, .27, 0] } },
    penguin: { hat: [.735, .030, .160, .04], neck: [.585, .010, .152, .06], eyes: [.755, .176, .0972], back: [.560, -.13, .170, -1.1] },
    deer: { hat: [.905, .312, .112, .06], neck: [.735, .214, .090, .49], eyes: [.916, .402, .0780], back: [.736, -.03, .145] },
    croc: { hat: [.510, .385, .150, .04], neck: [.405, .290, .146, .74], eyes: [.593, .522, .0945], back: [.436, -.03, .172] },
    tiger: { hat: [.762, .328, .174, .08], neck: [.632, .246, .168, .58], eyes: [.760, .461, .0720], back: [.612, -.02, .186], fine: { tiger_bigbells: [.96, 0, -.08], tiger_medal: [.97, 0, -.07], tiger_headgear: [.95, .01, 0] } },
  };
  /* small changes for one piece: bigger, higher, further forward (in parts of the radius) */
  const FINE = { cape: [1.03, 0, 0] };
  const M = new THREE.Matrix4(), Mb = new THREE.Matrix4();
  /* the matrix of a bone in the animal's own space (from the rows the skin uses) */
  const bone = (P, i, m) => { const d = i * 12; m.set(P[d], P[d + 1], P[d + 2], P[d + 3], P[d + 4], P[d + 5], P[d + 6], P[d + 7], P[d + 8], P[d + 9], P[d + 10], P[d + 11], 0, 0, 0, 1); return m; };
  TT.wearFit = (kind, k) => {
    const f = FIT[kind], o = new THREE.Object3D(), p = TT.WEAR_PLACE[k], q = p === 'hat' ? f.hat : p === 'neck' ? f.neck : p === 'face' ? f.eyes : f.back, z = Object.assign([1, 0, 0], FINE[k], (f.fine || {})[k]), r = q[2] * z[0];
    o.position.set(0, q[0] + z[1] * q[2], q[1] + z[2] * q[2]); o.rotation.x = p === 'hat' ? -q[3] : p === 'neck' ? q[3] : p === 'face' ? -.07 : (q[3] || 0); o.scale.setScalar(r); o.updateMatrix(); o.bone = p === 'hat' || p === 'face' ? 'head' : p === 'neck' ? 'neck' : 'spine'; return o;
  };
  /* wear: { hat, neck, face, back } = names of pieces, or null */
  TT.dressUp = (a, kind, wear) => { const L = []; for (const p of ['hat', 'neck', 'face', 'back']) { const k = wear && wear[p]; if (k && TT.WEAR_PLACE[k]) { const f = TT.wearFit(kind, k); L.push({ k, m: f.matrix.clone(), b: a.an.rig.B[f.bone] }); } } a.wear = L; };
  /* called for every picture, after the pose: puts the pieces into the list of things to draw */
  TT.drawWear = (a, S) => { if (!a.wear || !a.wear.length || !a.vis || a.fd < .55) return; const P = a.an.rig.P, W = a.an.matrixWorld; for (const w of a.wear) { if (!S.has(w.k)) continue; M.multiplyMatrices(W, bone(P, w.b, Mb)).multiply(w.m); S.putM(w.k, M); } };
  /* the other runners like to dress up too: often one of their own sets, or a few pieces of it, or things that everybody wears */
  TT.botWear = (seed, kind) => { const r = TT.rng(seed * 3 + 11), o = {}, S = TT.SETS[kind], pick = p => { const L = Object.keys(TT.WEAR_PLACE).filter(k => TT.WEAR_PLACE[k] === p && !TT.WEAR[k][2] && k !== 'crownhat' && k !== 'santa'); return L[Math.floor(r() * L.length)]; }; if (S && r() < .62) { const q = S[r() < .5 ? 0 : 1][3], all = r() < .55; for (const p in q) if (all || r() < .5) o[p] = kind + '_' + q[p][0]; return o; } if (r() < .30) o.hat = pick('hat'); if (r() < .34) o.neck = pick('neck'); if (r() < .08) o.face = 'shades'; if (r() < .10) o.back = 'pack'; return o; };
})();
/* ==== src/gfx/67-skills.js ==== */
/* What a runner looks like while its skill is on, the newer items in the air around it, and the trails it leaves. Added to the actor. */
(function () {
  'use strict';
  const { clamp, lerp, sstep, damp } = TT, PI = Math.PI, T2 = PI * 2, sin = Math.sin, cos = Math.cos, R = Math.random, rr = TT.rr, A = TT.Actor.prototype;
  const GOLD = [1.9, 1.35, .42], WHITE = [1.45, 1.45, 1.4], RAIN = [[1.7, .22, .20], [1.7, .75, .12], [1.6, 1.4, .18], [.25, 1.3, .35], [.2, .7, 1.8], [.9, .35, 1.7]], pick = a => a[Math.floor(R() * a.length)];
  /* light over the coat while a skill or an item is on: [red, green, blue, how much] */
  const GLOW = { gale: [.75, 1.1, 1.25, .20], lives: [1.5, 1.15, .45, .30], moon: [.62, .80, 1.5, .26], fleece: [1.3, 1.25, 1.1, .22], spikes: [1.5, 1.05, .35, .20], rollup: [1.1, 1.2, .9, .10], surf: [.45, .95, 1.4, .18], icepath: [.55, 1.05, 1.5, .24], leaps: [1.1, 1.35, .6, .24], glide: [1.4, 1.2, .55, .16], steal: [.85, .5, 1.5, .30], boo: [1.6, .4, .3, .30], roar: [1.6, .75, .25, .34], steam: [1.3, 1.0, .9, .22], lane: [1.5, 1.0, .35, .24], wallow: [.9, .7, .4, .12], chomp: [.75, 1.4, .5, .20] };
  /* before the pose is made. Returns turns of the whole body: [over head, about up, over side, higher] */
  A.moves = function (r, dt, t, p, v, still) {
    const o = this.mv || (this.mv = [0, 0, 0, 0]), k = r.sk > 0 ? r.K : ''; o[0] = o[1] = o[2] = o[3] = 0; if (still || r.tum > 0 || r.spin > 0) { this.rol = 0; return o; } const u = k ? 1 - r.sk / (r.skD || 1) : 0, inn = k ? sstep(0, .12, (r.skD || 1) - r.sk) * sstep(0, .22, r.sk) : 0;
    if (k === 'rollup') { this.rol = (this.rol || 0) + dt * 13 * clamp(v, .3, 1.6); p.sit = 1; p.v = .1; p.eyes = 1; o[0] = this.rol; o[3] = -.05 * inn + Math.abs(sin(t * 9)) * .06; } else this.rol = 0;
    if (k === 'surf' || k === 'icepath') { if (this.an.rig.g.slide && !r.air) p.slide = 1; else if (!r.air) { p.v = .12; p.air = .75; p.vy = 0; o[0] = -.20 * inn + sin(t * 6) * .05; o[2] = sin(t * 4.2) * .10; o[3] = .08 * inn; } p.happy = 1; p.mouth = .5; }
    if (k === 'boo') { const h = sin(clamp(u * 1.15, 0, 1) * PI); o[0] = -1.05 * h; o[3] = .16 * h; p.mouth = 1; p.eyes = 0; p.v *= 1 - .6 * h; } if (k === 'roar') { const h = sin(clamp(u * 1.1, 0, 1) * PI); o[0] = -.34 * h; o[3] = .05 * h; p.mouth = 1; p.look = [sin(t * 30) * .06, -.25]; }
    if (k === 'glide') { p.air = 1; p.vy = 1; p.happy = .8; o[2] = r.st * -.35; } if (k === 'moon' && r.air) { p.happy = 1; } if (k === 'gale' || k === 'steal') o[0] = .06 * inn; if (k === 'steam') { p.eyes = .8; p.happy = 1; } if (k === 'chomp') { const b = Math.max(0, sin(t * 15)); p.mouth = b * inn; p.eyes = .1; p.happy = .5; o[0] = (-.10 + .16 * (1 - b)) * inn; o[3] = .05 * b; } if (k === 'spikes') o[3] = Math.abs(sin(t * 16)) * .03;
    if (r.rocket > 0) { p.v = .08; p.air = .9; p.vy = 0; p.mouth = .8; p.happy = 1; o[0] = -.06 + sin(t * 9) * .04; o[2] = sin(t * 5.3) * .07; } if (r.shot && r.air) { this.rol2 = (this.rol2 || 0) + dt * 5.2; o[0] = r.vy > -7 ? this.rol2 : 0; } else this.rol2 = 0; if (r.wet > 0) p.eyes = p.eyes === undefined ? .35 : p.eyes;
    return o;
  };
  /* the bigger body of the lamb in full wool */
  A.swell = r => r.sk > 0 && r.K === 'fleece' ? 1.32 : r.sk > 0 && r.K === 'spikes' ? 1.12 : 1;
  A.shine = function (r, t, U) { const g = r.sk > 0 ? GLOW[r.K] : null; if (g && !(r.hot > 0) && !(r.veil > 0) && !r.ghost) { const end = r.sk < 1 && r.skD > 2 ? .5 + .5 * sin(t * 22) : 1; U.uGlow.value.set(g[0], g[1], g[2], g[3] * (.75 + .25 * sin(t * 9)) * end); } else if (r.wet > 0) U.uGlow.value.set(.35, .5, .8, .16); else if (r.warm > 0) U.uGlow.value.set(1.4, .55, .45, .18 + .06 * sin(t * 8)); };
  A.looks = function (T, r, dt, t, V, v, still, fx, fz) {
    const o = this.o, S = this.S, P = V.puffs, H = V.things, M = this.M || (this.M = new Float32Array(9)), k = r.sk > 0 && !r.finish ? r.K : '', far = (this.dist || 0) > 30, q0 = V.q.fx * (far ? .4 : 1), n = f => R() < dt * f * q0, vx = fx * r.v, vz = fz * r.v, fo = this.fo || (this.fo = { x: 0, y: 0, z: 0 }); fo.x = o.x; fo.y = o.y; fo.z = o.z; if (!this.vis) return;
    const at = (a, h, b) => ({ x: o.x + fz * a * S + fx * b * S, y: o.y + h * S, z: o.z - fx * a * S + fz * b * S }), near = (p, q) => P.add(Object.assign(p, q)), hug = (h, q) => P.add(Object.assign({ x: rr(-.36, .36) * S, y: h * S, z: rr(-.36, .36) * S, follow: fo }, q)), feet = q => P.add(Object.assign(at(rr(-.25, .25), .06, rr(-.45, -.2)), q));
    if (k === 'wallow') { if (n(46)) feet({ vx: rr(-2, 2) - vx * .1, vz: rr(-2, 2) - vz * .1, vy: rr(2, 5), g: 13, s: [.13, .06], c: [.13, .075, .035], i: 3, life: .6, a: 1 }); }
    else if (k === 'gale') { if (n(30)) hug(rr(.1, .8), { vx: -fx * rr(5, 9), vz: -fz * rr(5, 9), s: [.5, .2], c: [.8, 1.1, 1.3], a: .5, life: .28, i: 0, add: .8 }); if (n(16)) near(at(rr(-.8, .8), rr(.1, 1.1), 1.2), { vx: vx * .2, vz: vz * .2, s: [.07, .04], len: 5, c: WHITE, a: .7, life: .3, i: 3, rot: 0, add: 1 }); }
    else if (k === 'lives') { if (n(9)) hug(rr(.2, 1), { vy: .7, s: [.16, .05], c: GOLD, a: 1, life: .7, i: 2, add: 1, vr: 2 }); for (let i = 0; i < 2 && !far; i++) { const a = t * 3 + i * PI; TT.turnM(this.hd, 0, 0, M); if (H.has('heart')) H.put('heart', o.x + cos(a) * .62 * S, o.y + (.62 + .1 * sin(t * 4 + i)) * S, o.z + sin(a) * .62 * S, M, .34 * S); } }
    else if (k === 'moon') { if (n(24)) hug(rr(0, .8), { vx: -vx * .5, vz: -vz * .5, vy: rr(-.6, .4), s: [.26, .04], c: [1.2, 1.3, 2.0], a: 1, life: .7, i: 2, add: 1, vr: 3 }); }
    else if (k === 'fleece') { if (n(40)) hug(rr(.25, .75), { vy: .15, s: [.34 * S, .52 * S], c: [1.0, .97, .90], a: .55, life: .34, i: 0, vr: rr(-1, 1) }); }
    else if (k === 'steam') { if (n(34)) hug(rr(.4, 1), { vy: 1.4, vx: rr(-1, 1), vz: rr(-1, 1), s: [.3, .95], c: [.97, .98, 1], a: .45, life: .8, i: 0, vr: 1 }); }
    else if (k === 'steal') { if (n(40)) hug(rr(.1, .8), { vx: -fx * rr(3, 6), vz: -fz * rr(3, 6), s: [.45, .2], c: [.34, .22, .58], a: .6, life: .35, i: 0, vr: 2 }); if (n(14)) hug(rr(.1, .8), { vx: -fx * 5, vz: -fz * 5, s: [.2, .05], c: [1.1, .6, 2.0], a: 1, life: .3, i: 2, add: 1 }); }
    else if (k === 'glide') { if (n(7)) V.chips.add('feather', Object.assign(at(rr(-.4, .4), .4, -.3), { vx: vx * .3, vz: vz * .3, vy: .6, g: 4, flut: .9, sc: .8, life: 1.3, tint: [1.25, 1.05, .45] })); if (n(12)) near(at(R() < .5 ? -.7 : .7, .35, 0), { vx: vx * .5, vz: vz * .5, vy: -1.6, s: [.2, .55], c: WHITE, a: .3, life: .4, i: 0 }); }
    else if (k === 'spikes') { for (let i = 0; i < 2; i++) if (n(22)) { const a = R() * T2, h = rr(.3, 1); hug(.5, { x: cos(a) * .3 * S, z: sin(a) * .3 * S, vx: cos(a) * 3, vz: sin(a) * 3, vy: h * 2.4, s: [.30, .04], c: GOLD, a: 1, life: .26, i: 2, add: 1 }); } }
    else if (k === 'rollup') { if (n(30) && !r.air) feet({ vx: rr(-1, 1), vz: rr(-1, 1), vy: rr(.4, 1.4), s: [.25, .7], c: V.W.dust || [.68, .54, .38], a: .4, life: .5, i: 0, vr: 1 }); if (n(5)) V.chips.add('bit_leaf', Object.assign(at(0, .3, -.4), { vx: rr(-2, 2), vz: rr(-2, 2), vy: 3, sc: .8, life: .9 })); }
    else if (k === 'chomp') { if (n(20)) near(at(rr(-.3, .3), rr(.3, .8), rr(.9, 1.4)), { vx: vx * .9 - fx * 3, vz: vz * .9 - fz * 3, s: [.26, .06], c: [1.1, 1.8, .7], a: .9, life: .26, i: 2, add: 1 }); if (n(22)) feet({ vx: rr(-1, 1), vz: rr(-1, 1), vy: rr(.4, 1.4), s: [.25, .7], c: V.W.dust || [.68, .54, .38], a: .4, life: .5, i: 0, vr: 1 }); }
    else if (k === 'surf') { for (let i = 0; i < 2; i++) if (n(40)) { const sd = R() < .5 ? -1 : 1; near(at(sd * .3, .05, rr(-.4, .2)), { vx: fz * sd * rr(1, 2.6) + vx * .35, vz: -fx * sd * rr(1, 2.6) + vz * .35, vy: rr(1.4, 3.4), g: 12, s: [.16, .07], c: [.62, .88, 1.05], a: .9, life: .5, i: 3 }); } if (n(10)) feet({ vx: vx * .3, vz: vz * .3, s: [.4, .9], c: [.85, .95, 1], a: .4, life: .4, i: 0 }); }
    else if (k === 'icepath') { if (n(26)) feet({ vx: rr(-1, 1), vz: rr(-1, 1), vy: rr(.6, 2), g: 3, s: [.18, .05], c: [1.1, 1.4, 1.7], a: 1, life: .6, i: 2, add: 1, vr: 4 }); if (n(16)) feet({ vx: vx * .2, vz: vz * .2, vy: .4, s: [.3, .8], c: [.86, .94, 1], a: .35, life: .5, i: 0 }); }
    else if (k === 'leaps') { if (n(r.air ? 26 : 10)) hug(rr(0, .5), { vx: -vx * .6, vz: -vz * .6, s: [.24, .05], c: [1.2, 1.7, .6], a: 1, life: .55, i: 2, add: 1, vr: 3 }); if (r.air && n(8)) V.chips.add('petal', Object.assign(at(0, .1, -.2), { vx: vx * .2, vz: vz * .2, vy: .4, g: 4, flut: .9, sc: .9, life: 1.2 })); }
    /* items */
    if (r.magnet > 0) { const b = sin(t * 5) * .04, e = Math.min(1, r.magnet * 3); TT.turnM(this.hd + PI, 0, sin(t * 3) * .12, M); H.put('magnet', o.x, o.y + (1.02 + b) * S, o.z, M, .62 * S * e); if ((this.mgT = (this.mgT || 0) - dt) < 0) { this.mgT = .42; P.add({ x: 0, y: .5 * S, z: 0, follow: fo, s: [3.4, .5], c: [1.5, .5, .5], a: .34, life: .5, i: 1, rot: 0, add: 1, len: -1 }); } }
    if (r.rocket > 0) { const e = Math.min(1, r.rocket * 5), p = at(0, .10, -.05); TT.turnM(this.hd, this.pit || 0, sin(t * 5.3) * .1, M); H.put('rocket', p.x, p.y, p.z, M, 1.35 * S * e, 1.35 * S * e, 1.5 * S * e); for (let i = 0; i < 2; i++) { const q = R(), b = at(rr(-.05, .05), .12, -.85); near(b, { vx: -fx * rr(1, 5) + vx * .25, vz: -fz * rr(1, 5) + vz * .25, vy: rr(-.8, .4), s: [.5 * S, .1], c: q < .4 ? [2.4, 1.6, .5] : q < .8 ? [2.1, .6, .1] : [.5, .45, .42], a: .8, life: rr(.18, .34), i: 0, add: q < .8 ? 1 : 0, vr: 3 }); } if (n(20)) near(at(0, .1, -1.1), { vx: vx * .1, vz: vz * .1, vy: .3, s: [.4, 1.2], c: [.9, .88, .86], a: .4, life: .9, i: 0, vr: 1 }); }
    if (r.mirror > 0) { const a = t * 2.6, e = Math.min(1, r.mirror * 3, (10 - r.mirror) * 5 + .1) * (r.mirror < 2 ? .85 + .15 * sin(t * 20) : 1), x = cos(a) * .86 * S, z = sin(a) * .86 * S; TT.turnM(PI / 2 - a, 0, sin(t * 3) * .1, M); H.put('mirror', o.x + x, o.y + (.22 + .05 * sin(t * 4)) * S, o.z + z, M, .72 * S * e); if (n(5)) P.add({ x: o.x + x, y: o.y + .55 * S, z: o.z + z, s: [.05, .4], c: WHITE, a: 1, life: .3, i: 2, add: 1 }); }
    if (r.wet > 0) { const e = Math.min(1, r.wet * 2, (7 - r.wet) * 3 + .1), y = o.y + 1.42 * S; TT.turnM(this.yaw, 0, sin(t * 2) * .06, M); H.put('cloud', o.x + sin(t * 1.7) * .08, y, o.z, M, 1.15 * S * e); for (let i = 0; i < 2; i++) if (n(34)) P.add({ x: rr(-.42, .42) * S, y: 1.42 * S, z: rr(-.3, .3) * S, follow: fo, vy: -4.5, g: 6, s: [.055, .045], len: 3.2, rot: 0, c: [.60, .82, 1.05], a: .85, life: .26, i: 3 }); if (n(12)) feet({ vx: rr(-1, 1), vz: rr(-1, 1), vy: rr(1, 2.4), g: 12, s: [.07, .04], c: [.72, .86, .95], a: .8, life: .4, i: 3 }); }
    if (r.warm > 0 && n(12)) hug(rr(.7, 1), { vy: 1.1, s: [.16, .5], c: [.98, .95, .93], a: .5, life: .7, i: 0, vr: 1 }); if (r.peas > 0) { const p = at(.02, .74, .12), u = clamp((r.peaT || 0) / .16, 0, 1); TT.turnM(this.hd, -.04, 0, M); H.put('peas', p.x - fx * u * .1, p.y, p.z - fz * u * .1, M, 1.0 * S); }
    const cr = V.race && V.race.crown; if (cr && cr.by === r.id && !r.finish) { TT.turnM(this.hd + sin(t * 2) * .2, 0, sin(t * 3) * .08, M); H.put('crown', o.x + fx * .22 * S, o.y + (1.10 + .05 * sin(t * 4)) * S, o.z + fz * .22 * S, M, 1.25 * S); if (n(12)) P.add({ x: fx * .2 + rr(-.4, .4), y: 1.2 * S + rr(-.1, .4), z: fz * .2 + rr(-.4, .4), follow: fo, vy: .4, s: [.18, .04], c: GOLD, a: 1, life: .5, i: 2, add: 1 }); }
    if (this.trail && !still && !r.ghost && v > .3 && !(r.veil > 0)) this.leave(this.trail, dt, V, o, S, fx, fz, vx, vz, v, far);
  };
  /* the trail a player has picked for this kind of animal: small and behind the feet, never in the way of the view */
  A.leave = function (k, dt, V, o, S, fx, fz, vx, vz, v, far) {
    const P = V.puffs, y = o.y + .05, me = !far, run = (this.trT = (this.trT || 0) + dt * (.4 + v)); const every = (s, f) => { const m = this.trN || (this.trN = {}); if (run - (m[s] || 0) > s) { m[s] = run; f(); } }, p = (a, b) => ({ x: o.x + fz * a * S - fx * b * S, z: o.z - fx * a * S - fz * b * S });
    if (far && V.q.fx < .6) return;
    if (k === 'hearts') every(.13, () => P.add(Object.assign(p(rr(-.3, .3), .5), { y: y + rr(.05, .3), vy: rr(.4, .9), s: [.10, .26], c: pick([[1.7, .35, .5], [1.6, .6, .8], [1.7, .25, .3]]), a: .95, life: .9, i: 4, rot: rr(-.4, .4), add: .45 })));
    else if (k === 'stars') every(.10, () => P.add(Object.assign(p(rr(-.35, .35), .5), { y: y + rr(.05, .5), vy: rr(.1, .5), s: [.32, .06], c: pick([GOLD, [1.4, 1.5, 2], [1.9, 1.0, .5]]), a: 1, life: .8, i: 2, add: 1, vr: 2 })));
    else if (k === 'petals' || k === 'leaves') every(.12, () => V.chips && V.chips.add(k === 'petals' ? 'petal' : 'bit_leaf', Object.assign(p(rr(-.3, .3), .5), { y: y + rr(.1, .4), vx: vx * .1 + rr(-.7, .7), vz: vz * .1 + rr(-.7, .7), vy: rr(1, 2.2), g: 6, flut: .9, sc: rr(.7, 1.15), life: 1.3, y0: o.y, tint: k === 'petals' ? pick([[1.25, .8, .95], [1.3, 1.1, 1.15], [1.3, .62, .78]]) : pick([[1.7, .75, .22], [1.7, 1.15, .3], [1.5, .4, .2]]) })));
    else if (k === 'bubbles') every(.12, () => P.add(Object.assign(p(rr(-.35, .35), .5), { y: y + rr(.05, .3), vy: rr(.5, 1.2), vx: rr(-.3, .3), vz: rr(-.3, .3), s: [.08, rr(.18, .36)], c: pick([[.7, 1.1, 1.5], [1.2, .8, 1.5], [.7, 1.4, 1.2]]), a: .9, life: 1, i: 1, add: .8 })));
    else if (k === 'snow') { every(.07, () => P.add(Object.assign(p(rr(-.4, .4), .5), { y: y + rr(.1, .6), vy: rr(-.3, .3), vx: rr(-.3, .3), vz: rr(-.3, .3), s: [.09, .05], c: [1.2, 1.25, 1.35], a: 1, life: 1, i: 3 }))); every(.16, () => P.add(Object.assign(p(rr(-.3, .3), .5), { y: y + .2, vy: .1, s: [.28, .05], c: [1.1, 1.4, 1.8], a: 1, life: .7, i: 2, add: 1, vr: 1 }))); }
    else if (k === 'notes') every(.17, () => P.add(Object.assign(p(rr(-.35, .35), .5), { y: y + rr(.2, .5), vy: rr(.5, 1), s: [.16, .34], c: pick(RAIN), a: 1, life: .95, i: 5, rot: rr(-.4, .4), add: .4 })));
    else if (k === 'rainbow') every(.035, () => { for (let i = 0; i < 6; i++) P.add(Object.assign(p((i - 2.5) * .085, .48), { y: y + .16, s: [.17 * S, .10], c: RAIN[i], a: .62, life: me ? .62 : .4, i: 0, add: .55 })); });
  };
})();
/* ==== src/gfx/68-files.js ==== */
/* Loads shapes and pictures when they are needed, each only once. */
(function () {
  'use strict';
  const H = {}, once = (k, f) => H[k] || (H[k] = f().catch(e => { delete H[k]; throw e; }));
  TT.WARD = { m: {} };
  const F = TT.Files = {
    root: '', ver: {},
    url(p) { const v = F.ver[p]; return F.root + 'assets/' + p + (v ? '?v=' + v : ''); },
    /* a file with two more tries: phones lose connections */
    async get(p) { F.ask(p); let er; for (let i = 0; i < 3; i++) { try { const r = await fetch(F.url(p)); if (!r.ok) throw new Error(r.status + ' ' + p); let b; if (r.body && r.body.getReader && F.size[p]) { const rd = r.body.getReader(), L = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; L.push(value); n += value.length; F.got[p] = Math.min(n, F.size[p]); } const u = new Uint8Array(n); let o = 0; for (const c of L) { u.set(c, o); o += c.length; } b = u.buffer; } else b = await r.arrayBuffer(); F.got[p] = F.size[p] || F.MID; return b; } catch (e) { er = e; F.got[p] = 0; await new Promise(z => setTimeout(z, 500 * (i + 1))); } } throw er; },
    /* how much of everything that was asked for is here, 0..1 */
    size: {}, got: {}, MID: 60000, ask(p) { if (F.got[p] === undefined) F.got[p] = 0; }, part() { let a = 0, b = 0; for (const p in F.got) { a += F.got[p]; b += F.size[p] || F.MID; } return b ? a / b : 0; },
    async pic(p, o) { F.ask(p); let er; for (let i = 0; i < 3; i++) { try { const t = await TT.loadTex(F.url(p), o); F.got[p] = F.size[p] || F.MID; return t; } catch (e) { er = e; await new Promise(z => setTimeout(z, 500 * (i + 1))); } } throw er; },
    base: () => once('base', () => { F.ask('detail.webp'); F.ask('leaf.webp'); const n = p => t => { F.got[p] = F.size[p] || F.MID; return t; }; return Promise.all([TT.detailTex(F.url('detail.webp')).then(n('detail.webp')), TT.leafTex(F.url('leaf.webp')).then(n('leaf.webp'))]); }),
    kit: n => once('kit ' + n, async () => TT.parseKit(await F.get(n + '.bin'))),
    shape: n => once('an ' + n, async () => TT.parseAnimal(await F.get(n + '.bin'))),
    coat: (n, c) => once('coat ' + n + c, () => F.pic(n + '-' + c + '.webp', { aniso: 4 })),
    async animal(kind, coat) { const [data, tex] = await Promise.all([F.shape(kind), F.coat(kind, coat || 'a')]); return { data, tex, look: (data.H.meta.looks || {})[coat || 'a'] || {}, kind, coat: coat || 'a' }; },
    /* the clothes that only one kind of animal has. All of them end up in one wardrobe that every scene draws from */
    wear: k => F.ver['wear_' + k + '.bin'] === undefined && Object.keys(F.ver).length ? Promise.resolve() : once('wear ' + k, async () => { const q = await F.kit('wear_' + k); Object.assign(TT.WARD.m, q.m); return q; }),
    ground: n => once('gr ' + n, async () => { const [road, land] = await Promise.all(['road', 'land'].map(k => F.pic(n + '-' + k + '.webp', { repeat: true, aniso: 8 }))); return { road, land, roadN: TT.slopeTex(road), landN: TT.slopeTex(land) }; }),
    async world(n) { const [kit, common, fun, tex] = await Promise.all([F.kit(n), F.kit('common'), F.kit('fun'), F.ground(n), F.base()]); return { W: TT.WORLDS[n], kit, common, fun, tex }; },
    has: k => !!H[k],
  };
})();
/* ==== src/gfx/70-view.js ==== */
/* The picture: one world with its track, the runners in it, the camera, the shadows, and what lies over the screen (speed lines, mud, sleepiness). */
(function () {
  'use strict';
  const { clamp, lerp, sstep, damp } = TT, PI = Math.PI, sin = Math.sin, cos = Math.cos, R = Math.random, rr = TT.rr;
  /* quality steps: dpr = most dots per point, hair 0..1, grass 0..1, sh = size of the shadow picture (0 none), far = how far things are drawn, fx = dust and sparks, air = petals */
  TT.QUAL = [{ dpr: 1, hair: 0, grass: .22, sh: 0, far: 80, fx: .4, air: .4 }, { dpr: 1.35, hair: .22, grass: .4, sh: 1024, far: 95, fx: .6, air: .6 }, { dpr: 1.65, hair: .42, grass: .7, sh: 1280, far: 112, fx: 1, air: 1 }, { dpr: 2, hair: .8, grass: 1, sh: 2048, far: 135, fx: 1, air: 1 }];
  const OV = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  /* light lines at the edge of the picture when it goes fast */
  const LINES = `if (uSpd > .01 && r > .70) { vec2 q = vP * vec2(min(uAsp, 1.0), min(1.0 / uAsp, 1.0)); float a = atan(q.y + .06, q.x), n = texture(uHair, vec3(a * 1.9, uTime * .9, .37)).r, m = texture(uHair, vec3(a * 4.3, uTime * 1.4 + .3, .71)).g; float k = smoothstep(.60, .74, n * .6 + m * .45) * smoothstep(.62, 1.25, r + (n - .5) * .5) * uSpd; k *= smoothstep(.70, 1.30, r); o = vec4(vec3(1.0, .98, .92) * k * .42, k * .20); }`;
  const OF = `
uniform float uSpd, uAsp, uSleep, uHot, uVig; uniform vec4 uMud[5], uFlash; uniform sampler3D uHair; uniform float uSeed; varying vec2 vP;
void main(){
  vec4 o = vec4(0.0); float r = length(vP * vec2(.86, .92)); ${LINES}
  if (uHot > .01) { float n = texture(uHair, vec3(vP * .32 - vec2(0.0, uTime * .5), uTime * .2)).r; float k = smoothstep(.95, 1.5, r + n * .55) * uHot; o.rgb = o.rgb * (1.0 - k * .5) + vec3(1.0, .42, .08) * k * .75; o.a = max(o.a, k * .35); }
  if (uSleep > .01) { float lid = smoothstep(1.02 - uSleep * .60, 1.26 - uSleep * .42, abs(vP.y) + abs(vP.x) * abs(vP.x) * .22); o = mix(o, vec4(.05, .04, .12, 1.0), lid * .92 * uSleep); o = o + (1.0 - o.a) * vec4(.10, .07, .20, .28) * uSleep * .6; }
  for (int i = 0; i < 5; i++) { vec4 m = uMud[i]; if (m.w < .01) continue; vec2 d = (vP - m.xy) * vec2(uAsp > 1.0 ? uAsp : 1.0, uAsp > 1.0 ? 1.0 : 1.0 / uAsp); float an = atan(d.y, d.x), l = length(d), n = texture(uHair, vec3(cos(an) * .24 + float(i) * .37, sin(an) * .24, .13 + uSeed)).r, w = texture(uHair, vec3(d * .55 + float(i) * .21, .5)).g; float R = m.z * (.55 + 1.05 * smoothstep(.30, .72, n)); float k = smoothstep(R, R - .035, l); float dr = smoothstep(m.z * .16, m.z * .10, abs(d.x + sin(float(i) * 9.0) * m.z * .3)) * step(d.y, 0.0) * smoothstep(-m.z * (1.1 + 1.6 * (1.0 - m.w)), -m.z * .6, d.y); k = max(k, dr) * min(1.0, m.w * 2.2); float e = smoothstep(0.0, .10, R - l); vec3 c = mix(vec3(.10, .055, .025), vec3(.27, .165, .085), clamp(w * 1.2 - .1, 0.0, 1.0)); c = pow(c, vec3(.62)) * (.62 + .38 * e) + smoothstep(.62, .70, w) * vec3(.24, .22, .18) * e; o = mix(o, vec4(c, 1.0), k); }
  float v = smoothstep(.75, 1.62, r) * uVig; o = vec4(o.rgb * (1.0 - v), 1.0 - (1.0 - o.a) * (1.0 - v)); o = o * (1.0 - uFlash.a) + vec4(uFlash.rgb, 1.0) * uFlash.a; gl_FragColor = o;
}`;
  /* the darker corners of the picture and the speed lines. Only a ring with a hole is drawn, so that half of the screen costs nothing; while there is more to show (mud, heat, sleep, a flash) the full layer above takes over */
  const vig = () => { const P = [], I = [], N = 48; for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, c = cos(a), s = sin(a), k = .695 / Math.hypot(c * .86, s * .92), m = 1 / Math.max(Math.abs(c), Math.abs(s)); P.push(c * k, s * k, 0, c * m, s * m, 0); if (i < N) { const b = i * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); return g; };
  const VF = `uniform float uVig, uSpd, uAsp; uniform sampler3D uHair; varying vec2 vP; void main(){ vec4 o = vec4(0.0); float r = length(vP * vec2(.86, .92)), v = smoothstep(.75, 1.62, r) * uVig; ${LINES} gl_FragColor = vec4(o.rgb * (1.0 - v), 1.0 - (1.0 - o.a) * (1.0 - v)); }`;
  /* painted band across the road: start and finish */
  const LV = `attribute vec2 lq; varying vec2 vQ; varying vec3 vW; void main(){ vQ = lq; vW = position; vec4 v = tView(position); v.z += .02; gl_Position = projectionMatrix * v; }`;
  const LF = `uniform sampler3D uHair; uniform float uKind; varying vec2 vQ; varying vec3 vW; void main(){ float n = texture(uHair, vec3(vW.xz * .22, .2)).r * .6 + texture(uHair, vec3(vW.xz * .7, .6)).g * .4, a = smoothstep(.30, .46, n + .12); vec3 c = vec3(.86, .84, .78); if (uKind > .5) { vec2 g = floor(vQ * vec2(1.0, 1.0)); c = mod(g.x + g.y, 2.0) < .5 ? vec3(.88, .86, .80) : vec3(.055, .05, .05); } vec2 e = fract(vQ); a *= uKind > .5 ? .94 : .9; a *= smoothstep(0.0, .05, vQ.x + 40.0); gl_FragColor = tOut(tLight(c, vec3(0.0, 1.0, 0.0), 1.0, .1, tShadow(vW + vec3(0.0, .04, 0.0))), vW, a); }`;
  function stripe(T, s, len, kind, nx, ny) { const P = [], Q = [], I = [], o = {}, F = T.frame(s, {}), N = 16; for (let i = 0; i <= N; i++) for (const e of [0, 1]) { const x = lerp(-F.hw + .25, F.hw - .25, i / N); T.pos(s + (e - .5) * len, x, .012, o); P.push(o.x, o.y, o.z); Q.push(i / N * nx + 40, e * ny); } for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('lq', new THREE.BufferAttribute(new Float32Array(Q), 2)); g.setIndex(I); const m = new THREE.Mesh(g, TT.mat({ uniforms: { uHair: { value: TT.noise3() }, uKind: { value: kind } }, vertexShader: LV, fragmentShader: LF, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 7; return m; }
  class View {
    constructor(cv, o) {
      o = o || {}; this.cv = cv; const r = this.r = TT.makeRenderer(cv, o); if (!r) throw new Error('no webgl2'); this.q = TT.QUAL[o.q === undefined ? 2 : o.q]; this.qi = o.q === undefined ? 2 : o.q; this.scene = new THREE.Scene(); this.shadows = new THREE.Scene(); this.scene.matrixAutoUpdate = false; this.cam = new THREE.PerspectiveCamera(55, 1, .12, 460); this.sun = new THREE.OrthographicCamera(-26, 26, 26, -26, 30, 130); this.me = 0; this.actors = []; this.eats = []; this.hold = 0; this.off = [0, 0]; this.t = 0; this.fxg = new THREE.Group(); this.scene.add(this.fxg); this.puffs = new TT.Puffs(560); this.fxg.add(this.puffs.mesh); this.spots = new TT.Spots(40); this.fxg.add(this.spots.mesh); this.trails = new TT.Trails(6); this.fxg.add(this.trails.mesh);
      this.c = { mode: 'race', s: 0, x: 0, y: 0, roll: 0, fov: 0, shake: 0, sx: 0, dip: 0, orb: 0, h: 0 }; this.ovU = { uSpd: { value: 0 }, uAsp: { value: 1 }, uSleep: { value: 0 }, uHot: { value: 0 }, uVig: { value: .20 }, uMud: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 0, .3, 0)) }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uSeed: { value: 0 }, uHair: { value: TT.noise3() } }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.over = new THREE.Mesh(g, TT.mat({ uniforms: this.ovU, vertexShader: OV, fragmentShader: OF, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.over.frustumCulled = false; this.over.renderOrder = 90; this.scene.add(this.over); this.rim = new THREE.Mesh(vig(), TT.mat({ uniforms: this.ovU, vertexShader: OV, fragmentShader: VF, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.rim.frustumCulled = false; this.rim.renderOrder = 90; this.scene.add(this.rim); this.shadowMap(); this.v = {}; this.v2 = {}; this.size(o.w || cv.clientWidth || 390, o.h || cv.clientHeight || 844, o.dpr);
    }
    shadowMap() { if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); this.rt = null; TT.U.uShT.value = TT.NOSH; } const n = this.q.sh; TT.U.uShP.value.z = n ? 1 : 0; if (!n) return; const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(n, n, { depthTexture: d }); TT.U.uShT.value = d; TT.U.uShP.value.set(1 / n, .0005, 1, 1); }
    quality(i) { i = clamp(i, 0, 3); if (i === this.qi) return; const o = this.q; this.qi = i; this.q = TT.QUAL[i]; if (o.sh !== this.q.sh) this.shadowMap(); if (this.grass) this.grass.k = this.q.grass; if (this.air) this.air.g.instanceCount = Math.round(this.air.n * this.q.air); this.size(this.w, this.h, this.dprMax); }
    size(w, h, dpr) { this.w = w; this.h = h; this.dprMax = dpr || this.dprMax || window.devicePixelRatio || 1; const k = this.fix || Math.min(this.dprMax, this.q.dpr); this.r.setPixelRatio(k); this.r.setSize(w, h, false); this.asp = w / h; this.ovU.uAsp.value = this.asp; this.cam.aspect = this.asp; }
    /* A = TT.Files.world(...), T = the track, o: { snack, noThings } */
    world(A, T, o) {
      o = o || {}; this.drop(); let W = T.def && T.def.night ? TT.nightOf(A.W) : A.W; if (o.fog) { const L = W.light, k = Math.min(1.35, Math.max(...L.fogC) + .12) / Math.max(...L.fogC); W = Object.assign({}, W, { light: Object.assign({}, L, { fogC: L.fogC.map(v => v * k), fogS: L.fogC.map((v, i) => v * k * .7 + L.fogS[i] * .3), fogP: [.040, 7, L.fogP[2], .97] }) }); } this.W = W; const KITS = [A.kit, A.common, A.fun, TT.WARD].filter(q => q); this.A = A; this.T = T; TT.light(W); T.dips = T.things.filter(q => q.kind === 'gap').map(q => ({ s: q.s, hl: q.hl })); const g = this.wg = new THREE.Group(), sh = this.ws = new THREE.Group(); this.props = new TT.Props(A.kit); const d = this.dr = TT.dress(T, W, this.props);
      const M = new Float32Array(9), p = {}; if (this.props.has('arch') && !o.noArch) for (const s of T.len > 1e6 ? [0] : [0, T.len]) { T.pos(s, 0, 0, p); TT.turnM(T.val(T.yaw, s), 0, 0, M); this.props.add('arch', s, p.x, p.y, p.z, M, [(T.val(T.hw, s) + 1.1) / 5.4, 1, 1], [1, 1, 1]); }
      this.props.ready(46, this.q.far + 25); this.ground = new TT.Ground(T, W, A.tex); this.ground.shade = d.shade; this.grass = new TT.Grass(T, W, { free: d.free }); this.grass.k = this.q.grass; this.grass.first = true; this.sky = new TT.Sky(W); this.sky.paint(this.r); this.water = new TT.Water(T, W); this.things = new TT.Things(T, W, KITS, { snack: o.snack }); this.things.V = this; this.chips = new TT.Chips([A.common, A.kit, A.fun, TT.WARD].filter(q => q)); this.air = W.bits ? new TT.Air(W.bits, this.q.air) : null;
      g.add(this.props.group, this.ground.group, this.grass.group, this.sky.group, this.water.group, this.things.group, this.chips.group); if (this.air) g.add(this.air.mesh); if (!o.noArch) { g.add(stripe(T, 0, .5, 0, 1, 1)); if (T.len < 1e6) g.add(stripe(T, T.len, 1.3, 1, 16, 3)); } sh.add(this.props.shade, this.things.shade); this.spin = {}; for (const q of d.spin) (this.spin[q.n] = this.spin[q.n] || []).push(q); for (const n in this.spin) { const b = new TT.Batch(A.kit.m[n], this.spin[n].length, { sway: 0 }); this.spin[n].b = b; g.add(b.mesh); sh.add(b.shade); }
      this.scene.add(g); this.shadows.add(sh); this.lastQ = null; this.Mt = M;
    }
    /* shows the graphics chip everything that can turn up later, once, behind the curtain and too small to be seen. Without this the first honey, the first see-through animal or the first gate stops the picture for a moment. What was once made ready stays ready for the next race */
    prime(race) {
      const r = this.r, H = this.things, seen = {}, L = [], kits = [...H.kits, TT.WARD]; for (const K of kits) if (K) for (const n in K.m) { const m = K.m[n].meta, k = [!!m.leafy, !!m.two, !!m.noshade, H.hard.has(n)].join(); if (!seen[k] && !/\.far$/.test(n)) { seen[k] = 1; H.batch(n); } }
      for (const a of this.actors) { a.an.fade(.5); a.an.fade(1); } if (race && race.gears && this.gatesFor && this.gateOf !== race) this.gatesFor(race); const b = TT.bubble(); this.fxg.add(b); if (this.gateG) for (const g of this.gateG.children) for (const t of g.tex) r.initTexture(t);
      const show = q => { const g = q.geometry, k = g && g.isInstancedBufferGeometry ? g : null; L.push([q, q.visible, k, k ? k.instanceCount : 0]); q.visible = true; if (k && k.instanceCount < 1) k.instanceCount = 1; }; this.scene.traverse(show); this.shadows.traverse(show);
      if (this.rt) { this.rt.viewport.set(0, 0, 4, 4); r.setRenderTarget(this.rt); r.render(this.shadows, this.sun); r.setRenderTarget(null); this.rt.viewport.set(0, 0, this.q.sh, this.q.sh); } const v = r.getViewport(new THREE.Vector4()); r.setViewport(0, 0, 4, 4); r.render(this.scene, this.cam); r.setViewport(v);
      for (const [q, on, k, n] of L.reverse()) { q.visible = on; if (k) k.instanceCount = n; } this.fxg.remove(b); b.material.dispose(); for (const p of r.info.programs) if (!p.kept) { p.kept = 1; p.usedTimes++; }
    }
    drop() { if (!this.wg) return; this.scene.remove(this.wg); this.shadows.remove(this.ws); for (const k of ['props', 'ground', 'grass', 'sky', 'water', 'things', 'chips', 'air']) if (this[k]) { this[k].dispose(); this[k] = null; } for (const n in this.spin) this.spin[n].b.dispose(); this.wg = null; this.puffs.clear(); this.eats.length = 0; }
    cast(list) { for (const a of this.actors) { this.scene.remove(a.root); this.shadows.remove(a.shade); if (a.bub) this.fxg.remove(a.bub); a.dispose(); } this.actors = list.map(o => { const a = new TT.Actor(o); this.scene.add(a.root); this.shadows.add(a.shade); return a; }); for (const p of this.trails.P) p.L.length = 0; }
    /* one more animal, or one less, while the others stay */
    join(o) { const a = new TT.Actor(o); this.scene.add(a.root); this.shadows.add(a.shade); this.actors.push(a); return a; }
    part(a) { const i = this.actors.indexOf(a); if (i < 0) return i; this.actors.splice(i, 1); this.scene.remove(a.root); this.shadows.remove(a.shade); if (a.bub) this.fxg.remove(a.bub); a.dispose(); return i; }
    /* somebody was put somewhere else at once: no ribbon is drawn between the two places, and the camera goes along without gliding */
    jumped(id) { for (const i of [id * 2, id * 2 + 1]) if (this.trails.P[i]) this.trails.P[i].L.length = 0; if (id === this.me) this.c.first = true; }
    shake(k) { this.c.shake = Math.max(this.c.shake, k); }
    /* mud on the glass */
    splat() { const M = this.ovU.uMud.value; this.ovU.uSeed.value = R(); M.forEach((m, i) => { const a = i / 5 * 6.28 + R(), d = rr(.15, .75); m.set(cos(a) * d * .8, sin(a) * d * .75 + .1, rr(.16, .34) * (this.asp > 1 ? 1.2 : 1.0) * (this.asp < 1 ? 1.0 : 1), 1); }); }
    flash(r, g, b, a) { this.ovU.uFlash.value.set(r, g, b, a); }
    /* the camera behind the runner */
    chase(r, dt, tilt) {
      const T = this.T, c = this.c, A = this.actors[r.id], por = this.asp < 1, D = por ? lerp(4.75, 4.3, sstep(.45, 1, this.asp)) : 4.1, H = por ? lerp(2.60, 2.3, sstep(.45, 1, this.asp)) : 1.95, fast = r.dashT > 0 || r.boost > 0 || r.pad > 0 ? 1 : 0, big = A.big - 1; if (c.first) { c.x = A.x * .86; c.h = 0; c.k = 0; c.st = 0; }
      c.x = damp(c.x, A.x * .88, 8.5, dt); c.st = damp(c.st || 0, r.st, 5, dt); c.h = damp(c.h, A.y * (r.leap > 0 ? .85 : .42), r.leap > 0 ? 7 : r.air ? 5 : 9, dt); c.k = damp(c.k || 0, fast, fast ? 6 : 2.6, dt); c.v = damp(c.v || 0, r.v / 12.7, 3, dt); if (r.fin) return; const s = A.s, cs = s - D - c.k * .55 - big * 1.6 + (1 - Math.min(1, c.v)) * .35, look = 6.2, o = T.pos(cs, c.x, 0, this.v), ey = T.val(T.Y, cs), y = Math.max(o.y, ey - .4) + H + c.h + big * .8; const p = T.pos(s + look, c.x * .92 + c.st * .55, 0, this.v2), py = p.y + .55 + c.h * .7;
      const cam = this.cam; cam.position.set(o.x, y, o.z); cam.up.set(0, 1, 0); cam.lookAt(p.x, py, p.z); c.lx = p.x; c.ly = py; c.lz = p.z; c.roll = damp(c.roll, -(tilt || 0) * .30 - c.st * .035 - T.val(T.bank, s) * .45, 7, dt); cam.rotateZ(c.roll); const f = por ? lerp(66, 56, sstep(.45, 1, this.asp)) : lerp(52, 44, sstep(1.2, 2.2, this.asp)); cam.fov = f + c.k * 9 + (c.v - 1) * 4; c.first = false;
    }
    /* dt = time since the last picture, a = how far between the last two steps of the rules */
    frame(race, a, dt, o) {
      o = o || {}; const T = this.T, U = TT.U; this.race = race; this.t += dt; U.uTime.value = this.t % 3600; const t = race ? race.t - (1 - a) / 60 : this.t; this.things.begin(); for (let i = 0; i < this.actors.length; i++) { const r = (race ? race.all || race.R : o.runners)[i]; if (r) { this.actors[i].update(T, r, a, o.slow ? dt * o.slow : dt, t, this); if (TT.drawWear) TT.drawWear(this.actors[i], this.things); } } const me = this.actors[this.me], cam = this.cam, c = this.c; let s = me ? me.s : o.s || 0;
      if (o.camera) o.camera(cam, this, dt); else if (me) this.chase((race ? race.R : o.runners)[this.me], dt, o.tilt); if (c.shake > .001) { const k = c.shake * .5, q = this.t * 34; cam.position.x += sin(q) * .10 * k; cam.position.y += sin(q * 1.3 + 1) * .10 * k; cam.rotateZ(sin(q * .9) * .022 * k); c.shake = damp(c.shake, 0, 7, dt); } cam.updateProjectionMatrix(); if (this.off[0] || this.off[1]) { cam.projectionMatrix.elements[8] -= this.off[0]; cam.projectionMatrix.elements[9] -= this.off[1]; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); } cam.updateMatrixWorld(true);
      if (o.camS !== undefined) s = o.camS; const far = this.q.far, cp = cam.position; for (let i = 0; i < this.actors.length; i++) { const A = this.actors[i], d = Math.hypot(A.wx - cp.x, A.wy - cp.y, A.wz - cp.z); A.dist = d; A.detail(d, this.q.hair, i === this.me, !!o.camera); }
      { const M = me && (!o.camera || o.clear) ? me : null, mx = M ? M.wx - cp.x : 0, my = M ? M.wy + .5 - cp.y : 0, mz = M ? M.wz - cp.z : 0, ml = Math.hypot(mx, my, mz) || 1; if (M) TT.VEIL.value.set(mx / ml, my / ml, mz / ml, Math.min(ml, 7)); else { const e = cam.matrixWorld.elements; TT.VEIL.value.set(-e[8], -e[9], -e[10], 1.7); } for (const A of this.actors) { let k = A.ghost ? .55 : A.thin || 1; if (M && A !== M) { const ax = A.wx - cp.x, ay = A.wy + .5 - cp.y, az = A.wz - cp.z, u = (ax * mx + ay * my + az * mz) / ml, off = Math.hypot(ax - mx / ml * u, ay - my / ml * u, az - mz / ml * u); k *= 1 - (o.clear ? 1 : .76) * sstep(.3, 1.0, ml - u) * (1 - sstep(o.clear ? .95 : .75, o.clear ? 1.5 : 1.35, off)); k *= clamp((A.dist - .5) / 1.2, 0, 1); } A.veil(k, dt); } }
      this.turn = (this.turn || 0) + 1; if (this.turn & 1) this.ground.next(s) || this.grass.next(s); else this.grass.next(s) || this.ground.next(s); this.ground.show(s - 16, s + far + 40); this.props.show(s, 14, far + 14); this.grass.show(s, Math.min(far, 78)); this.water.show(s - 16, s + far + 40); for (let i = 0; i < 3; i++) { const A = this.near3(i), p = this.grass.push[i]; if (A) p.set(A.wx, A.wz, .85 * A.S, A.y < .5 ? 1 : 0); else p.w = 0; }
      this.things.draw(t, race, s, far, dt); if (this.eats.length) this.eatStep(dt); this.things.end(); this.puffs.step(dt, cp); this.chips.step(dt, cp); this.spots.end(); this.trails.end(); if (this.air) { const f = this.fv || (this.fv = new THREE.Vector3()); cam.getWorldDirection(f); const l = Math.hypot(f.x, f.z) || 1; this.air.at(cp, f.x / l, f.z / l); }
      for (const n in this.spin) { const L = this.spin[n]; let k = 0; for (const q of L) if (q.s > s - 25 && q.s < s + far + 20) { TT.turnM(q.yaw, 0, this.t * q.rate, this.Mt); TT.putInst(L.b.a, k++, q.x, q.y, q.z, this.Mt, q.sc, q.sc, q.sc, 1, 1, 1); } L.b.count(k); }
      const ou = this.ovU, mr = race ? race.R[this.me] : null; ou.uSpd.value = damp(ou.uSpd.value, mr && !mr.finish ? (mr.dashT > 0 || mr.boost > 0 || mr.hot > 0 ? 1 : mr.pad > 0 ? .8 : mr.slip > .5 ? .35 : mr.gear > 3 ? .5 : mr.gear > 2 ? .22 : 0) : 0, 7, dt); ou.uHot.value = damp(ou.uHot.value, mr && mr.hot > 0 ? 1 : 0, 6, dt); ou.uSleep.value = damp(ou.uSleep.value, mr && mr.sleep > 0 ? 1 : 0, 4, dt); ou.uFlash.value.w = damp(ou.uFlash.value.w, 0, 6, dt); for (const m of ou.uMud.value) if (m.w > 0) { m.w = Math.max(0, m.w - dt * .36); m.y -= dt * .03; }
      const full = ou.uHot.value > .01 || ou.uSleep.value > .01 || ou.uFlash.value.w > .004 || ou.uMud.value.some(m => m.w >= .01); this.over.visible = full; this.rim.visible = !full;
      this.render(s);
    }
    /* where a place of the world is on the screen, in points; on = in front of the camera; d = how far */
    where(x, y, z) { const v = this.v3 || (this.v3 = new THREE.Vector3()), o = this.wo || (this.wo = {}); v.set(x, y, z).applyMatrix4(this.cam.matrixWorldInverse); const d = Math.max(-v.z - 4, 0); o.d = -v.z; o.on = v.z < -.2; v.y -= d * d * TT.U.uBend.value.x; v.applyMatrix4(this.cam.projectionMatrix); o.x = (v.x * .5 + .5) * this.w; o.y = (.5 - v.y * .5) * this.h; return o; }
    near3(i) { const L = this.nl || (this.nl = []); if (i === 0) { L.length = 0; for (const a of this.actors) if (a.vis && a.dist < 26) L.push(a); L.sort((a, b) => a.dist - b.dist); } return L[i]; }
    render(s) {
      const r = this.r, U = TT.U; r.info.reset(); if (this.rt) { const T = this.T, p = T.pos(clamp(s + 16, T.s0, T.s1), 0, 0, this.v), n = this.q.sh, L = this.sun, d = U.uSun.value, tx = 52 / n; L.up.set(0, 0, 1); L.position.set(d.x * 80, d.y * 80, d.z * 80); L.lookAt(0, 0, 0); L.updateMatrixWorld(true); const e = L.matrixWorld.elements, q = p.x * e[0] + p.y * e[1] + p.z * e[2], w = p.x * e[4] + p.y * e[5] + p.z * e[6], dx = Math.round(q / tx) * tx - q, dy = Math.round(w / tx) * tx - w; L.position.set(p.x + d.x * 80 + e[0] * dx + e[4] * dy, p.y + d.y * 80 + e[1] * dx + e[5] * dy, p.z + d.z * 80 + e[2] * dx + e[6] * dy); L.updateMatrixWorld(true); L.updateProjectionMatrix(); U.uShM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(L.projectionMatrix).multiply(L.matrixWorldInverse); r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(this.shadows, L); r.setRenderTarget(null); }
      r.clear(true, true, false); r.render(this.scene, this.cam);
    }
  }
  TT.View = View;
})();
/* ==== src/gfx/72-gates.js ==== */
/* What shows the speed: glowing gates over the road with the number that is needed on them, sparks at the feet in a bend, streaks in the wind, snacks that fall from the sky. */
(function () {
  'use strict';
  const { clamp, lerp, damp } = TT, PI = Math.PI, sin = Math.sin, cos = Math.cos, R = Math.random, rr = TT.rr, P = TT.View.prototype;
  const GV = `attribute vec3 nn; attribute vec2 lq; varying vec2 vQ; varying vec3 vN, vW; void main(){ vQ = lq; vN = nn; vW = position; gl_Position = projectionMatrix * tView(position); }`;
  /* the frame: a round bar with bands that run along it; uOk 0 = still too slow, 1 = fast enough */
  const GF = `uniform float uOk, uHit, uPart; uniform sampler2D uMap; varying vec2 vQ; varying vec3 vN, vW;
void main(){
  vec3 on = mix(vec3(1.0, .46, .10), vec3(.20, .95, .38), uOk);
  if (uPart < .5) { float b = smoothstep(.40, .46, fract(vQ.x * 13.0 - uTime * .9)) * smoothstep(1.0, .94, fract(vQ.x * 13.0 - uTime * .9)); vec3 c = mix(vec3(.93, .90, .82), on * .9, b), N = normalize(vN); vec3 l = tLight(c, N, 1.0, .35, 1.0) + on * (b * (.75 + .25 * sin(uTime * 5.0)) + uHit * 1.4); gl_FragColor = tOut(l, vW, 1.0); }
  else if (uPart < 1.5) { float y = vQ.y, k = fract(y * 3.2 - uTime * .8 + abs(vQ.x - .5) * 1.6), a = smoothstep(.0, .5, k) * smoothstep(1.0, .55, k) * (1.0 - y) * (.16 + .16 * uOk + uHit * .8) + pow(1.0 - y, 5.0) * .30; a *= smoothstep(.0, .03, vQ.x) * smoothstep(1.0, .97, vQ.x); gl_FragColor = vec4(tTone(on * 1.35), a); }
  else { vec4 t = texture2D(uMap, vQ); vec3 c = t.rgb * (1.05 + uHit * .8); gl_FragColor = tOut(c * c * 1.1, vW, t.a); if (t.a < .4) discard; }
}`;
  const geo = (p, n, q, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('nn', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('lq', new THREE.BufferAttribute(new Float32Array(q), 2)); g.setIndex(i); return g; };
  const board = (n, ok) => { const c = document.createElement('canvas'); c.width = 320; c.height = 160; const X = c.getContext('2d'), rb = (x, y, w, h, r) => { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }; rb(4, 4, 312, 152, 46); X.fillStyle = '#fff3d8'; X.fill(); rb(14, 14, 292, 132, 38); X.fillStyle = ok ? '#1f8f3f' : '#c9541a'; X.fill(); X.fillStyle = '#fffaf0'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.font = '400 104px TTSpeed, sans-serif'; X.fillText(String(n), 122, 84); X.font = '400 40px TTSpeed, sans-serif'; X.fillText('km/h', 238, 104); if (ok) { X.lineWidth = 11; X.strokeStyle = '#fffaf0'; X.lineCap = X.lineJoin = 'round'; X.beginPath(); X.moveTo(216, 58); X.lineTo(232, 72); X.lineTo(264, 40); X.stroke(); } const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  /* one gate: the arch, the light in it, the board */
  function make(T, o, need) {
    const F = T.frame(o.s, {}), w = F.hw + .55, H = 3.75, N = 44, M = 8, p = {}, q = {}, pos = [], nn = [], lq = [], ix = [], at = u => { const a = PI * (1 - u), c = cos(a), s = sin(a), k = .55; return [Math.sign(c) * Math.pow(Math.abs(c), k) * w, Math.pow(Math.max(s, 0), k) * H]; };
    const sd = [cos(F.yaw), -sin(F.yaw)], fw = [sin(F.yaw), cos(F.yaw)]; T.pos(o.s, 1, 0, p); T.pos(o.s, 0, 0, q); sd[0] = p.x - q.x; sd[1] = p.z - q.z; const up = p.y - q.y, wp = (x, y, z) => [q.x + sd[0] * x + fw[0] * z, q.y + up * x + y, q.z + sd[1] * x + fw[1] * z];
    for (let i = 0; i <= N; i++) { const u = i / N, a = at(u), b = at(Math.min(1, u + .01)), c = at(Math.max(0, u - .01)); let tx = b[0] - c[0], ty = b[1] - c[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; for (let j = 0; j <= M; j++) { const g = j / M * PI * 2, r = .13, nx = -ty * cos(g), ny = tx * cos(g), nz = sin(g), v = wp(a[0] + nx * r, a[1] - .1 + ny * r, nz * r); pos.push(...v); nn.push(sd[0] * nx + fw[0] * nz, ny, sd[1] * nx + fw[1] * nz); lq.push(u, j / M); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const G = new THREE.Group(), U = { uOk: { value: 0 }, uHit: { value: 0 } }, add = (g, part, x) => { const m = new THREE.Mesh(g, TT.mat(Object.assign({ uniforms: Object.assign({ uPart: { value: part }, uMap: { value: null } }, U), vertexShader: GV, fragmentShader: GF, side: THREE.DoubleSide }, x || {}))); m.frustumCulled = false; G.add(m); return m; }; add(geo(pos, nn, lq, ix), 0);
    { const P2 = [], Q2 = [], I2 = []; for (let i = 0; i <= 12; i++) { const x = lerp(-w + .12, w - .12, i / 12); P2.push(...wp(x, .02, 0), ...wp(x, 2.5, 0)); Q2.push(i / 12, 0, i / 12, 1); } for (let i = 0; i < 12; i++) { const a = i * 2; I2.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const m = add(geo(P2, P2.map(() => 0), Q2, I2), 1, { transparent: true, depthWrite: false }); m.renderOrder = 8; }
    { const bw = 1.28, bh = .64, y = H + .30, B = [...wp(-bw, y - bh, -.16), ...wp(bw, y - bh, -.16), ...wp(-bw, y + bh, -.16), ...wp(bw, y + bh, -.16)], L = at2(T, o, wp), g = geo(B, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], L < 0 ? [1, 0, 0, 0, 1, 1, 0, 1] : [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 1, 3, 2]), m = add(g, 2); G.tex = [board(need, 0), board(need, 1)]; m.material.uniforms.uMap.value = G.tex[0]; G.bd = m; }
    G.U = U; G.o = o; G.visible = false; return G;
  }
  /* is the side with growing x on the right hand of someone who runs towards the gate? */
  const at2 = (T, o, wp) => { const a = wp(0, 0, 0), b = wp(1, 0, 0), c = wp(0, 0, 1), sx = b[0] - a[0], sz = b[2] - a[2], fx = c[0] - a[0], fz = c[2] - a[2]; return sx * -fz + sz * fx; };
  P.gatesFor = function (race) { this.gateOf = race; const g = this.gateG = new THREE.Group(); for (const o of race.gates) g.add(make(this.T, o, TT.kmh(o.need * TT.RULES.V * race.pace))); this.wg.add(g); };
  const drop = P.drop; P.drop = function () { if (this.gateG) { for (const g of this.gateG.children) { g.tex.forEach(t => t.dispose()); for (const m of g.children) { m.geometry.dispose(); m.material.dispose(); } } this.gateG = null; } this.gateOf = null; this.sky2 = 0; drop.call(this); };
  /* every picture */
  P.paceShow = function (race, s, far, dt) {
    if (!race || !race.gears || !this.wg) return; if (this.gateOf !== race) this.gatesFor(race); const me = race.R[this.me], V0 = TT.RULES.V * race.pace;
    for (const g of this.gateG.children) { const o = g.o, U = g.U; g.visible = o.s > s - 9 && o.s < s + far; if (!g.visible) continue; const ok = me && (me.gateN === o.i && me.s > o.s ? g.won : me.v >= o.need * V0); if (me && me.s <= o.s) g.won = ok; U.uOk.value = damp(U.uOk.value, ok ? 1 : 0, 9, dt); U.uHit.value = damp(U.uHit.value, 0, 3.2, dt); g.bd.material.uniforms.uMap.value = g.tex[ok ? 1 : 0]; }
    const h = race.hap, c = this.cam.position, A = this.actors[this.me], T = this.T; if (!h || !A) return; const n = f => R() < dt * f * this.q.fx, at = (d, x, y) => T.pos(A.s + d, x, y, {}), hw = T.val(T.hw, A.s);
    if (h.k === 'wind') { for (let i = 0; i < 2; i++) if (n(26)) { const p = at(rr(-4, 12), rr(-hw, hw), rr(.3, 3)), f = T.frame(A.s, {}); this.puffs.add({ x: p.x, y: p.y, z: p.z, vx: sin(f.yaw) * 30, vz: cos(f.yaw) * 30, s: [.05, .03], len: 14, rot: 0, c: [1.4, 1.5, 1.55], a: .55, life: .34, i: 3, add: .8 }); } if (n(7)) { const p = at(rr(2, 14), rr(-hw, hw), rr(.4, 2)), f = T.frame(A.s, {}); this.chips.add('bit_leaf', { x: p.x, y: p.y, z: p.z, vx: sin(f.yaw) * 26, vz: cos(f.yaw) * 26, vy: rr(0, 2), g: 1, sc: .8, life: 1.2, y0: p.y - 3 }); } }
    else if (h.k === 'treats') { if (n(15)) { const p = at(rr(3, 24), rr(-hw - 1, hw + 1), 0), k = Object.keys(TT.ANIMALS)[Math.floor(R() * 17)]; this.chips.add('snack_' + k, { x: p.x, y: p.y + rr(5, 7), z: p.z, vx: 0, vz: 0, vy: -1, g: 5, sc: .8, life: 2.2, y0: p.y }); } if (n(12)) this.puffs.add({ x: 0, y: rr(.2, 1), z: 0, follow: { x: A.wx, y: A.wy, z: A.wz }, vy: 1, s: [.2, .05], c: [1.9, 1.35, .42], a: 1, life: .5, i: 2, add: 1 }); }
    else if (h.k === 'moon') { if (n(22)) { const p = at(rr(1, 20), rr(-hw, hw), .1); this.puffs.add({ x: p.x, y: p.y, z: p.z, vy: rr(.8, 1.8), s: [.05, .22], c: [1.0, 1.15, 2.0], a: 1, life: 1.6, i: 2, add: 1, vr: 1 }); } }
    else if (h.k === 'rush') { if (n(16)) { const p = at(rr(4, 16), (R() < .5 ? -1 : 1) * (hw + rr(0, 1)), rr(.1, .4)); this.puffs.add({ x: p.x, y: p.y, z: p.z, vy: rr(2, 4), s: [.3, .05], c: [2.2, .9, .2], a: .9, life: .5, i: 2, add: 1 }); } }
  };
  P.gateHit = function (i) { if (this.gateG) for (const g of this.gateG.children) if (g.o.i === i) g.U.uHit.value = 1; };
  const fr = P.render; P.render = function (s) { this.paceShow(this.race, s, this.q.far, this.pdt || .016); fr.call(this, s); }; const ff = P.frame; P.frame = function (race, a, dt, o) { this.pdt = dt; ff.call(this, race, a, dt, o); };
  /* sparks under the feet while the body leans into a bend: blue = a short push is ready, orange = a long one */
  const looks = TT.Actor.prototype.looks; TT.Actor.prototype.looks = function (T, r, dt, t, V, v, still, fx, fz) {
    looks.call(this, T, r, dt, t, V, v, still, fx, fz); if (!this.vis || still || r.ghost || (this.dist || 0) > 34 || !(r.dr > .12) || r.air) return; const o = this.o, S = this.S, n = f => R() < dt * f * V.q.fx, d = r.drD || Math.sign(r.st), c = r.dr >= 1.5 ? [2.4, 1.0, .18] : r.dr >= .6 ? [.45, 1.25, 2.4] : [1.3, 1.25, 1.1], k = r.dr >= .6 ? 1 : .35, vx = fx * r.v, vz = fz * r.v;
    for (let i = 0; i < 3; i++) if (n(34 * k)) { const b = R() < .5 ? .28 : -.34, a = -d * rr(.12, .26); V.puffs.add({ x: o.x + fz * a * S + fx * b * S, y: o.y + .05, z: o.z - fx * a * S + fz * b * S, vx: vx * .55 - fz * d * rr(1, 3.4), vz: vz * .55 + fx * d * rr(1, 3.4), vy: rr(.8, 2.8), g: 9, s: [.15 + .05 * k, .03], c, a: 1, life: rr(.2, .42), i: r.dr >= .6 ? 2 : 3, add: 1, vr: 5 }); } if (n(20)) V.puffs.add({ x: o.x - fx * .3 * S, y: o.y + .05, z: o.z - fz * .3 * S, vx: vx * .2, vz: vz * .2, vy: .4, s: [.2, .65], c: V.W.dust || [.68, .54, .38], a: .34, life: .45, i: 0, vr: 1 });
  };
})();
/* ==== src/gfx/75-events.js ==== */
/* What happened in the race, shown: dust, splashes, sparks, flying pieces, a jolt of the camera. The rules leave a list of events; each one comes here once. */
(function () {
  'use strict';
  const { clamp, lerp } = TT, sin = Math.sin, cos = Math.cos, T2 = Math.PI * 2, R = Math.random, rr = TT.rr, P = TT.View.prototype;
  /* pieces that fly when something breaks. A world can change them with W.chip = { role: shape } */
  const CHIP = { rock: 'bit_stone', block: 'bit_straw', wall: 'bit_wood', log: 'bit_wood', rail: 'bit_wood', bush: 'bit_leaf', pot: 'bit_clay', roller: 'bit_straw', swing: 'bit_cloth' };
  const GOLD = [1.9, 1.35, .42], WHITE = [1.5, 1.5, 1.45], CON = [[1.25, .30, .22], [1.3, .85, .20], [.35, .95, .40], [.25, .65, 1.25], [1.2, .45, .85], [1.15, 1.12, 1.0]];
  const pick = a => a[Math.floor(R() * a.length)];
  /* helpers: every one takes a place p = { x, y, z } and how many */
  P.dust = function (p, n, o) { o = o || {}; const W = this.W, c = o.c || W.dust || [.68, .54, .38], k = o.k || 1; n = Math.round(n * this.q.fx); for (let i = 0; i < n; i++) { const a = o.dir === undefined ? i / n * T2 + R() * .6 : o.dir + rr(-.7, .7), v = rr(.8, 2.6) * k * (o.v || 1); this.puffs.add({ x: p.x + sin(a) * .15 * k, y: p.y + rr(.04, .22) * k, z: p.z + cos(a) * .15 * k, vx: sin(a) * v, vz: cos(a) * v, vy: rr(.2, 1.1) * k * (o.up || 1), drag: 3.2, s: [.22 * k, rr(.55, .95) * k], c, a: o.a || .42, life: rr(.38, .75), i: 0, vr: rr(-1.4, 1.4) }); } };
  P.ring = function (p, a, b, c, life, o) { this.puffs.add(Object.assign({ x: p.x, y: p.y, z: p.z, s: [a, b], c, a: .9, life, i: 1, rot: 0, add: .85, pow: 1.4 }, o || {})); };
  P.flat = function (p, a, b, c, life, o) { this.ring({ x: p.x, y: p.y + .06, z: p.z }, a, b, c, life, Object.assign({ len: -1 }, o || {})); };
  P.sparks = function (p, n, o) { o = o || {}; const c = o.c || GOLD, v = o.v || 3.2; n = Math.round(n * (.4 + .6 * this.q.fx)); for (let i = 0; i < n; i++) { const a = R() * T2, u = rr(-.25, 1), h = Math.sqrt(Math.max(0, 1 - u * u)), q = v * rr(.45, 1.15); this.puffs.add({ x: p.x, y: p.y, z: p.z, vx: sin(a) * h * q, vy: u * q + (o.up || 0), vz: cos(a) * h * q, drag: 2.6, g: o.g === undefined ? 3 : o.g, s: [rr(.16, .34) * (o.k || 1), .03], c, a: 1, life: rr(.3, .7) * (o.life || 1), i: 2, vr: rr(-4, 4), add: 1, follow: o.follow }); } };
  P.drops = function (p, n, o) { o = o || {}; const c = o.c || [.70, .86, .94], v = o.v || 3; n = Math.round(n * (.4 + .6 * this.q.fx)); for (let i = 0; i < n; i++) { const a = R() * T2, q = v * rr(.2, 1); this.puffs.add({ x: p.x + sin(a) * .2, y: p.y + .05, z: p.z + cos(a) * .2, vx: sin(a) * q, vz: cos(a) * q, vy: (o.up || 5) * rr(.45, 1.1), g: 13, s: [rr(.07, .16) * (o.k || 1), .05], c, a: o.a || .9, life: rr(.45, .9), i: 3, len: rr(1, 1.5), rot: 0, y0: p.y - .1 }); } };
  P.pieces = function (name, p, n, o) { o = o || {}; if (!this.chips) return; n = Math.max(1, Math.round(n * (.35 + .65 * this.q.fx))); const v = o.v || 3.4; for (let i = 0; i < n; i++) { const a = R() * T2, q = v * rr(.25, 1); if (!this.chips.add(name, { x: p.x + rr(-.5, .5) * (o.w || 1), y: p.y + rr(.15, .9) * (o.h || 1), z: p.z + rr(-.3, .3), vx: sin(a) * q + (o.vx || 0), vy: rr(2.2, 6) * (o.up || 1), vz: cos(a) * q + (o.vz || 0), sc: rr(.7, 1.35) * (o.sc || 1), life: rr(.9, 1.6) * (o.life || 1), y0: p.y, g: o.g || 15, flut: o.flut || 0, tint: o.tints ? pick(o.tints) : o.tint || null })) return; } };
  /* paper bits in all colours, thrown up and floating down */
  P.confetti = function (p, n, o) { this.pieces('bit_cloth', p, n, Object.assign({ tints: CON, flut: 1.7, g: 9, life: 2.4, up: 1.7, v: 3.2, sc: .8 }, o || {})); };
  /* a small world's own colours for something that breaks */
  P.wreck = function (role, p, n, r, hard) { const W = this.W, c = (W.burst || {})[role] || [.7, .6, .45], ch = Object.assign({}, CHIP, W.chip)[role] || 'bit_wood', A = r ? this.actors[r.id] : null, k = r ? .30 * r.v : 0, fx = A ? sin(A.hd) * k : 0, fz = A ? cos(A.hd) * k : 0; this.dust(p, hard ? 9 : 12, { c, k: 1.25, up: 1.6, a: hard ? .5 : .62 }); this.pieces(ch, p, hard ? 15 : 13, { vx: fx, vz: fz, h: 1.1, w: 1.3 }); };
  /* a snack flies into the mouth of whoever got it */
  P.eat = function (r, o, big) { const T = this.T, p = T.pos(o.cs === undefined ? o.s : o.cs, o.cx === undefined ? o.x : o.cx, (o.cy || o.y || 0) + .4, {}); this.eats.push({ n: o.shape, p, t: 0, r: r.id, sc: o.sc || 1, big }); };
  P.eatStep = function (dt) { let w = 0; const M = this.Mt; for (const e of this.eats) { e.t += dt / (e.big ? .30 : .20); if (e.t >= 1) { const A = this.actors[e.r]; if (A && this.fresh(A)) { const h = this.mouth(A); this.sparks(h, e.big ? 10 : e.r === this.me ? 3 : 1, { v: e.big ? 3 : 1.7, k: e.big ? 1.1 : .7, g: 1 }); } continue; } this.eats[w++] = e; const A = this.actors[e.r]; if (!A) continue; const h = this.mouth(A), u = e.t, k = u * u * (3 - 2 * u), y = lerp(e.p.y, h.y, k) + sin(u * Math.PI) * .35; TT.turnM(u * 9, u * 5, 0, M); this.things.put(e.n, lerp(e.p.x, h.x, k), y, lerp(e.p.z, h.z, k), M, e.sc * lerp(1, .35, u * u)); } this.eats.length = w; };
  P.mouth = function (A) { const o = this.mo || (this.mo = {}), S = A.S || 1; o.x = A.wx + sin(A.hd || 0) * .52 * S; o.y = A.wy + .56 * S; o.z = A.wz + cos(A.hd || 0) * .52 * S; return o; };
  P.fresh = function (A) { return A.vis && A.dist < 40; };
  /* e = the event, race = the rules it came from */
  P.event = function (e, race) {
    const T = this.T, me = this.me, r = e.r >= 0 ? race.R[e.r] : null, A = r ? this.actors[r.id] : null, mine = !!r && r.id === me, things = T.things, o = e.o !== undefined ? things[e.o] : null; if (r && !A) return;
    const cs = this.actors[me] ? this.actors[me].s : 0, at = r ? r.s : e.s === undefined ? cs : e.s; if (Math.abs(at - cs) > 62 && e.t !== 'finish' && e.t !== 'gotcha') return; const S = A ? A.S || 1.14 : 1, foot = A ? T.pos(r.s, r.x, r.y, {}) : null, mid = foot ? { x: foot.x, y: foot.y + .5 * S, z: foot.z } : null, hd = A ? A.hd || 0 : 0, fx = sin(hd), fz = cos(hd), spot = e.s !== undefined ? T.pos(e.s, e.x || 0, .05, {}) : foot, near = mine ? 1 : clamp(1.4 - Math.abs(at - cs) / 22, 0, .5);
    switch (e.t) {
      case 'jump': if (r.on === 'water') this.drops(foot, 9, { up: 3.4 }); else this.dust(foot, mine ? 7 : 4, { k: .8, a: .34, v: .8 }); break;
      case 'land': { const k = clamp(e.v / 8, .35, 1.5) * (r.big > 0 ? 1.7 : 1); if (r.on === 'water') { this.drops(foot, 14 * k, { up: 4 }); this.flat(foot, .3, 2.2 * k, [.75, .9, 1], .5); } else { this.dust(foot, 5 + 7 * k, { k: .7 + .4 * k, a: .40 }); if (k > .8) this.flat(foot, .3, 2.0 * k, [.9, .8, .6], .34, { a: .4 }); } if (mine && k > .8) this.shake(.22 * k); else if (r.big > 0) this.shake(.4 * near); break; }
      case 'ramp': this.dust(foot, 5, { dir: hd + Math.PI, v: 1.3, a: .3 }); break;
      case 'trick': this.ring(mid, .5, 1.9, GOLD, .34); this.sparks(mid, 8, { v: 2.4, g: 0 }); break;
      case 'trickland': this.flat(foot, .3, 3.2, GOLD, .5); this.sparks(mid, mine ? 20 : 9, { v: 5, up: 1 }); if (mine) { this.shake(.35); this.flash(1, .92, .6, .16); } break;
      case 'dash': case 'start': this.flat(foot, .3, 3.0, WHITE, .42, { a: .75 }); this.ring({ x: mid.x - fx * .5, y: mid.y, z: mid.z - fz * .5 }, .3, 1.7, GOLD, .34); this.dust({ x: foot.x - fx * .4, y: foot.y, z: foot.z - fz * .4 }, mine ? 12 : 7, { dir: hd + Math.PI, v: 2.1, k: 1.1, a: .5 }); this.sparks({ x: mid.x - fx * .4, y: mid.y, z: mid.z - fz * .4 }, mine ? 9 : 4, { v: 3, g: 1 }); if (mine) this.shake(.4); break;
      case 'hit': { const k = e.kind, h = { x: mid.x + fx * .4, y: mid.y, z: mid.z + fz * .4 }; this.dust(foot, 11, { k: 1.15, a: .5 }); if (k && k !== 'soap') { if (k === 'pumpkin') this.pieces('bit_clay', h, 7, { tint: [1.5, .62, .18] }); else this.pieces(Object.assign({}, CHIP, this.W.chip)[k] || 'bit_wood', h, 7, { v: 2.6 }); } if (k === 'soap') { this.drops(foot, 10, { up: 2.6, c: [.9, .95, 1.1], k: 1.2 }); } this.sparks(h, 7, { v: 3.6, k: 1.1 }); this.ring(h, .2, 1.7, WHITE, .22); if (mine) { this.shake(1); this.flash(1, 1, 1, .26); this.hold = Math.max(this.hold || 0, .075); } else this.shake(.35 * near); break; }
      case 'up': this.dust(foot, 4, { k: .7, a: .3 }); break;
      case 'pop': this.ring(mid, .9 * S, 2.6, [.8, 1.05, 1.3], .30); this.drops(mid, 14, { up: 2.6, v: 4, c: [.85, 1, 1.15], a: .8 }); this.sparks(mid, 6, { c: [1, 1.4, 1.8], v: 3.4, g: 1 }); if (mine) { this.shake(.4); this.flash(.8, .95, 1, .16); } break;
      case 'wool': for (let i = 0; i < 16; i++) { const a = R() * T2, v = rr(1.2, 4); this.puffs.add({ x: mid.x, y: mid.y, z: mid.z, vx: sin(a) * v, vy: rr(.4, 2.8), vz: cos(a) * v, drag: 3, s: [.22, rr(.34, .62)], c: [1.0, .97, .90], a: .95, life: rr(.6, 1.2), i: 0, vr: rr(-2, 2) }); } this.ring(mid, .5, 2.2, WHITE, .26); if (mine) this.shake(.5); break;
      case 'grown': this.sparks(mid, 6, { v: 1.6, c: WHITE, g: 0 }); break;
      case 'splash': this.drops(spot, mine ? 34 : 18, { up: 7.5, v: 3.4, k: 1.35 }); this.flat(spot, .4, 4.2, [.7, .88, 1], .8); this.flat(spot, .2, 2.6, [.8, .95, 1], .6, { wait: .16 }); this.dust(spot, 9, { c: [.82, .90, .95], k: 1.3, up: 2.2, a: .6 }); if (mine) { this.shake(.6); } break;
      case 'back': this.drops(mid, 14, { up: 2.6, v: 2.8 }); this.ring(mid, .3, 1.6, [.7, 1, 1.2], .3); break;
      case 'edge': this.dust(foot, 5, { c: this.W.dustE || [.42, .50, .22], k: .9 }); this.pieces(this.W.bitE || 'bit_leaf', foot, 5, { v: 2, h: .4, flut: 2.2, sc: .8 }); if (mine) this.shake(.18); break;
      case 'scrape': this.sparks(mid, 6, { v: 2.2, k: .7 }); this.pieces('bit_wood', mid, 3, { v: 1.8, sc: .7 }); if (mine) this.shake(.3); break;
      case 'near': if (mine) { const q = T.pos(r.s + .3, lerp(r.x, e.x, .55), .55 + r.y, {}); for (let i = 0; i < 5; i++) this.puffs.add({ x: q.x + rr(-.15, .15), y: q.y + rr(-.3, .4), z: q.z + rr(-.15, .15), vx: -fx * rr(3, 6), vz: -fz * rr(3, 6), vy: rr(-.2, .6), s: [.30, .10], c: [1.6, 1.5, 1.2], a: .9, life: rr(.2, .34), i: 2, add: 1, vr: 6 }); } break;
      case 'snack': if (o) { if (this.things) this.eat(r, o); if (mine && r.combo % 5 === 0) this.ring(this.mouth(A), .2, 1.3, GOLD, .26); } break;
      case 'big': if (o) { this.eat(r, o, 1); const p = T.pos(o.s, o.x, (o.y || 0) + .5, {}); this.ring(p, .3, 2.6, GOLD, .4); this.sparks(p, mine ? 16 : 7, { v: 4, k: 1.2 }); if (mine) { this.flash(1, .86, .45, .20); this.shake(.2); } } break;
      case 'box': if (o) { const p = T.pos(o.s, o.x, .55, {}); this.confetti(p, mine ? 16 : 8, { v: 2.8, up: 1.1 }); this.ring(p, .3, 2.0, WHITE, .26); this.sparks(p, 6, { v: 3 }); } break;
      case 'item': if (mine) this.ring(mid, .4, 1.4, GOLD, .28); break;
      case 'use': { const k = e.k; if (k === 'chili') { this.flat(foot, .3, 3.6, [2.2, .8, .15], .5); this.sparks(mid, 18, { c: [2.4, .9, .18], v: 5, k: 1.2 }); if (mine) { this.shake(.7); this.flash(1, .5, .15, .24); } } else if (k === 'bubble') { this.ring(mid, .3, 2.0, [.8, 1.1, 1.4], .32); this.drops(mid, 7, { up: 2, v: 2, c: [.85, 1, 1.15], a: .7 }); } else if (k === 'grow') { this.flat(foot, .4, 4.4, GOLD, .6); this.sparks(mid, 14, { v: 4.6 }); this.dust(foot, 12, { k: 1.5 }); this.shake(.7 * Math.max(near, mine ? 1 : 0)); } else if (k === 'chicks') { this.pieces('feather', mid, 9, { tint: [1.25, 1.02, .42], flut: 1.2, g: 7, v: 2.4, life: 1.5 }); this.ring(mid, .3, 1.7, GOLD, .3); } else if (k === 'nap') { this.ring(mid, .4, 6, [.9, .7, 1.8], .8); this.sparks(mid, 14, { c: [1.0, .85, 1.9], v: 4, g: 0, life: 1.6 }); if (mine) this.flash(.35, .25, .75, .25); }
        else if (k === 'spring') { this.flat(foot, .3, 3.4, [1.6, .5, .4], .45); this.dust(foot, 14, { k: 1.2, a: .5 }); this.sparks(mid, 9, { v: 3.4, c: WHITE }); if (mine) this.shake(.45); }
        else if (k === 'ghost') { this.ring(mid, .4, 2.6, [.8, .95, 1.8], .5); this.dust(mid, 12, { c: [.86, .90, 1.0], k: 1.2, a: .5 }); this.sparks(mid, 12, { c: [1.0, 1.2, 2.0], v: 2.6, g: -1, life: 1.5 }); if (mine) this.flash(.7, .8, 1, .20); }
        else if (k === 'milk') { this.drops(mid, 16, { up: 3.4, v: 2.4, c: [1.0, .99, .96], a: 1, k: 1.1 }); this.ring(mid, .3, 2.0, [1.3, 1.3, 1.25], .32); this.sparks(mid, 10, { v: 3.2, up: 1 }); if (mine) this.flash(1, 1, .96, .18); }
        else if (k === 'magnet') { this.ring(mid, 2.6, .4, [1.6, .5, .5], .4); this.sparks(mid, 10, { c: [1.8, .6, .6], v: 3, g: 0 }); }
        else if (k === 'rocket') { this.flat(foot, .3, 4.2, [2.2, .8, .15], .5); this.dust(foot, 22, { k: 1.6, a: .6, v: 1.5 }); this.sparks(mid, 20, { c: [2.4, 1.1, .2], v: 6, k: 1.2 }); if (mine) { this.shake(.9); this.flash(1, .7, .3, .26); } }
        else if (k === 'mirror') { this.ring(mid, .3, 2.2, [1.0, 1.4, 1.6], .4); this.sparks(mid, 12, { c: [1.4, 1.7, 1.9], v: 3, g: 0, life: 1.3 }); }
        else if (k === 'blocks') { const p = T.pos(e.s - 2.4, e.x, .2, {}); this.dust(p, 10, { k: 1.1, a: .5 }); this.confetti(p, 7, { v: 1.8, up: .8 }); }
        else if (k === 'cloud') { this.dust({ x: mid.x, y: mid.y + .5, z: mid.z }, 12, { c: [.70, .76, .88], k: 1.2, a: .6, up: 2 }); this.ring(mid, .3, 1.8, [.7, .95, 1.3], .32); }
        else if (k === 'bees') { this.sparks(mid, 9, { c: [2.0, 1.4, .3], v: 3, g: 0 }); this.ring(mid, .3, 1.5, GOLD, .26); }
        else if (k === 'hat') { if (e.to >= 0 && e.ok) { this.jumped(e.r); this.jumped(e.to); for (const [s, x] of [[e.s, e.x], [e.ts, e.tx]]) { const p = T.pos(s, x, .55, {}); this.dust(p, 16, { c: [.60, .42, .86], k: 1.35, a: .6, up: 1.5 }); this.ring(p, .4, 3.0, [1.2, .7, 2.0], .45); this.sparks(p, 14, { v: 4, c: GOLD, g: 1, life: 1.4 }); this.confetti({ x: p.x, y: p.y - .3, z: p.z }, 9, { v: 2.4, up: 1.1 }); } if (mine || e.to === me) this.flash(.62, .36, .95, .55); } else this.ring(mid, .3, 1.6, [1.2, .7, 2.0], .3); }
        else { this.dust({ x: mid.x, y: mid.y - .2, z: mid.z }, 5, { k: .8, a: .4 }); this.ring(mid, .3, 1.3, WHITE, .22); } break; }
      case 'boom': this.flat(foot, .5, 5.4, [1.7, .72, .24], .50, { a: .8 }); this.flat(foot, .3, 3.4, WHITE, .36, { a: .6, wait: .07 }); this.dust(foot, 16, { k: 1.4, a: .42, v: 2.4 }); this.shake((mine ? .75 : .5) * Math.max(near, mine ? 1 : 0)); if (mine) this.flash(1, .7, .35, .12); break;
      case 'shoved': this.dust(foot, 8, { k: 1, a: .45 }); this.ring(mid, .3, 1.8, WHITE, .24); if (mine) { this.shake(.7); this.flash(1, 1, 1, .14); } break;
      case 'caught': this.ring(mid, 1.3, .5, [1.4, 1.0, .5], .28); this.dust(foot, 6, { k: .9, a: .4 }); if (mine) this.shake(.55); break;
      case 'stung': this.sparks(mid, 14, { c: [2.0, 1.5, .3], v: 3.6 }); this.ring(mid, .3, 1.7, GOLD, .24); if (mine) this.shake(.5); break;
      case 'beesoff': this.sparks(mid, 9, { c: [2.0, 1.5, .3], v: 5, g: 0 }); for (let i = 0; i < 4 && this.chips; i++) { const a = i * 1.57 + R(); this.chips.add('bee', { x: mid.x, y: mid.y + .3, z: mid.z, vx: sin(a) * 4, vy: rr(2.5, 4), vz: cos(a) * 4 + fz * 3, sc: .6, a, b: 0, va: 2, vb: 0, life: 1.1, y0: foot.y - 9, g: -2 }); } break;
      case 'honeyed': this.drops(foot, 14, { c: [.98, .52, .06], up: 3, v: 2.2, a: 1, k: 1.4 }); if (mine) this.shake(.4); break;
      case 'nap': for (let i = 0; i < 6; i++) this.puffs.add({ x: mid.x + rr(-.4, .4), y: mid.y + rr(.3, .8), z: mid.z + rr(-.4, .4), vy: rr(.5, 1.3), vx: rr(-.5, .5), s: [.12, rr(.26, .44)], c: [1.0, .9, 1.7], a: 1, life: rr(.7, 1.4), i: 6, rot: rr(-.4, .3), add: .7 }); this.dust(mid, 7, { c: [.62, .52, .95], a: .5, k: 1.2 }); if (mine) this.flash(.25, .16, .5, .5); break;
      case 'knock': if (o) { const p = { x: spot.x, y: spot.y, z: spot.z }, sd = Math.sign(o.x - r.x) || 1, q = T.frame(o.s, {}); this.chips.add(o.shape, { x: p.x, y: p.y + .3, z: p.z, vx: fx * r.v * .75 - cos(q.yaw) * sd * rr(1.5, 3.4), vz: fz * r.v * .75 + sin(q.yaw) * sd * rr(1.5, 3.4), vy: rr(5.4, 7.4), sc: (o.sc || 1), a: 0, b: 0, va: rr(-8, 8), vb: rr(5, 10), life: 1.7, y0: p.y, g: 15, rad: .22 }); this.wreckSmall('pot', p); this.sparks({ x: p.x, y: p.y + .4, z: p.z }, 4, { v: 2.4, k: .8 }); if (mine) this.shake(.22); } break;
      case 'shoo': if (o) { const q = T.frame(o.s, {}), sd = o.dir || 1; this.chips.add(o.shape, { x: spot.x, y: spot.y + .2, z: spot.z, vx: fx * r.v * .55 - cos(q.yaw) * sd * 2.2, vz: fz * r.v * .55 + sin(q.yaw) * sd * 2.2, vy: 6.2, sc: o.sc || 1, a: q.yaw + sd, b: -.3, va: rr(-2, 2), vb: 0, life: 1.6, y0: spot.y, g: 7.5 }); this.pieces(this.W.fluff || 'feather', { x: spot.x, y: spot.y + .2, z: spot.z }, 9, { flut: 1.1, g: 7, v: 2.4, life: 1.6, up: .9 }); this.dust(spot, 5, { k: .8 }); } break;
      case 'burst': case 'smash': if (o) { this.wreck(o.kind, spot, 1, r, TT.KINDS[o.kind].cls === 'hard'); if (e.t === 'smash') { const p = { x: spot.x, y: spot.y + .5, z: spot.z }; this.sparks(p, 8, { v: 4.6 }); this.ring(p, .4, 2.6, WHITE, .26); if (mine) { this.shake(.65); this.hold = Math.max(this.hold || 0, .045); } } else if (mine) this.shake(.32); } break;
      case 'smashsoap': this.drops(foot, 12, { up: 3, c: [.95, 1, 1.12], k: 1.3 }); break;
      case 'shotgone': { const p = T.pos(e.s, e.x, .4, {}); if (e.k === 'pumpkin') { this.pieces('bit_clay', p, 14, { tint: [1.7, .70, .20], v: 4.2 }); this.dust(p, 8, { c: [.92, .52, .20], k: 1.1 }); } else if (e.k === 'honey') this.drops(p, 9, { c: [.98, .52, .06], up: 2, a: 1 }); else if (e.k === 'bees') this.sparks(p, 6, { c: [2.0, 1.5, .3], v: 3 }); else if (e.k === 'mudball') this.drops(p, 14, { c: [.15, .085, .04], up: 3.6, a: 1 }); else if (e.k === 'pad' || e.k === 'puddle' || e.k === 'icepatch') {} else if (e.k === 'pea') { if (e.hit) { this.sparks(p, 5, { c: [.7, 1.7, .4], v: 2.6 }); this.drops(p, 4, { c: [.42, .72, .18], up: 2, a: 1 }); } }
        else if (e.k === 'fake') { if (e.hit) { this.confetti(p, 14, { v: 3, up: 1.1 }); this.dust(p, 14, { c: [.42, .30, .62], k: 1.3, a: .65, up: 1.6 }); this.ring(p, .3, 2.2, [1.4, .6, 1.8], .3); } } else if (e.k === 'brick') { this.pieces('bit_wood', p, 9, { v: 3.6, tints: CON }); this.dust(p, 6, { k: .9 }); } else if (e.k === 'frisbee') this.sparks(p, 6, { c: [1.8, .9, .5], v: 2.4 }); else { this.drops(p, 8, { c: [.9, .97, 1.1], up: 2.4, k: 1.3, a: .7 }); } break; }
      case 'mudhit': this.drops(mid, 22, { c: [.15, .085, .04], up: 4, v: 4, a: 1, k: 1.3 }); if (mine) { this.splat(); this.shake(.7); } break;
      case 'mud': this.drops(foot, 9, { c: [.15, .085, .04], up: 3.2, a: 1 }); break;
      case 'water': case 'ice': if (this.W.wet !== 0 || e.t === 'water') this.drops(foot, 10, { up: 3.4 }); break;
      case 'skill': this.skillStart(e, r, A, mine, near, foot, mid, fx, fz, S); break;
      case 'charged': if (mine) { this.ring(mid, .4, 2.0, [.6, 1.5, 1.7], .42); this.sparks(mid, 12, { c: [.7, 1.6, 1.8], v: 2.6, g: -1, life: 1.3 }); } break;
      case 'safe': this.ring(mid, .5, 1.9, WHITE, .22); this.sparks(mid, 6, { v: 3, c: WHITE }); if (mine) this.shake(.2); break;
      case 'steamed': this.dust(mid, 12, { c: [.97, .97, .98], k: 1.2, a: .6, up: 1.8 }); if (mine) this.flash(1, .96, .92, .4); break;
      case 'scared': case 'robbed': this.sparks({ x: mid.x, y: mid.y + .5, z: mid.z }, 10, { c: e.t === 'robbed' ? [1.2, .6, 2.0] : [2.0, .8, .3], v: 3.4, up: 1 }); this.ring(mid, .3, 1.8, e.t === 'robbed' ? [1.1, .6, 2.0] : [2.0, .7, .3], .28); this.dust(foot, 7, { k: 1, a: .45 }); if (mine) { this.shake(.6); this.flash(.5, .2, .6, .2); } break;
      case 'mirrored': this.ring(mid, .3, 3.0, [1.2, 1.7, 1.9], .4); this.sparks(mid, 22, { c: [1.4, 1.8, 2.0], v: 5, g: 2 }); if (mine) { this.shake(.4); this.flash(.85, .97, 1, .35); } break;
      case 'pricked': this.sparks(mid, 12, { v: 4, c: GOLD }); break;
      case 'catland': this.ring(mid, .3, 2.4, GOLD, .34); this.sparks(mid, 16, { v: 3.6, c: GOLD, g: 1 }); this.dust(foot, 7, { k: .9 }); if (mine) { this.shake(.3); this.flash(1, .9, .5, .18); } break;
      case 'pass': this.ring({ x: mid.x - fx * .6, y: mid.y, z: mid.z - fz * .6 }, .4, 2.2, [.8, 1.4, 1.7], .3); this.sparks(mid, 8, { c: [.8, 1.4, 1.8], v: 4, g: 0 }); break;
      case 'hop': this.flat(foot, .3, 2.6, [1.0, 1.7, .5], .4); this.sparks(foot, 12, { c: [1.1, 1.7, .5], v: 3, up: 1 }); if (mine) this.shake(.15); break;
      case 'rained': this.drops({ x: mid.x, y: mid.y + .8, z: mid.z }, 18, { up: 1.4, v: 2.6 }); if (mine) { this.shake(.3); this.flash(.4, .55, .8, .25); } break;
      case 'pelted': this.sparks(mid, 8, { v: 3.4, c: WHITE }); this.ring(mid, .2, 1.4, WHITE, .2); if (mine) this.shake(.4); break;
      case 'caughtdisc': this.ring(this.mouth(A), .2, 1.4, [1.8, .9, .5], .28); this.sparks(mid, 7, { v: 2.6 }); break;
      case 'tramp': case 'cannon': { const c = e.t === 'cannon'; this.flat(foot, .4, c ? 5.4 : 3.6, c ? [2.1, .9, .3] : [1.6, .6, .5], .5); this.dust(foot, c ? 24 : 9, { k: c ? 1.7 : 1, a: .55, c: c ? [.86, .84, .82] : undefined, v: c ? 1.6 : 1 }); if (c) { this.sparks(mid, 26, { c: [2.4, 1.3, .3], v: 7, k: 1.3 }); this.confetti(foot, mine ? 20 : 9, { v: 3.4, up: 1.4, vx: fx * 7, vz: fz * 7 }); } for (const q of T.near(r.s)) if (q.kind === e.t && Math.abs(q.s - r.s) < 3 && this.things) q.bmp = this.things.t + (c ? .8 : .7); if (mine) { this.shake(c ? 1.1 : .35); if (c) this.flash(1, .85, .5, .4); } break; }
      case 'hoop': { const p = o ? T.pos(o.s, o.x, o.y, {}) : mid; this.ring(p, 1.4, 3.6, GOLD, .42); this.ring(p, .9, 2.4, [2.0, .8, .4], .34, { wait: .06 }); this.sparks(p, mine ? 26 : 10, { v: 5.4, k: 1.2 }); this.confetti({ x: p.x, y: p.y - .6, z: p.z }, mine ? 10 : 4, { v: 3 }); if (mine) { this.shake(.3); this.flash(1, .88, .45, .22); } break; }
      case 'belt': this.flat(foot, .3, 1.8, [.4, 1.1, 1.8], .3); break;
      case 'gust': this.dust(foot, 5, { k: .9, a: .3 }); break;
      case 'floats': this.pieces('feather', mid, 8, { tint: [1.25, 1.05, .45], flut: 1, g: 6, v: 2, life: 1.5 }); this.drops(foot, 10, { up: 3 }); break;
      case 'coin': if (o) { const p = T.pos(o.s, o.x, (o.y || 0) + .6, {}); this.eat(r, o, 1); this.ring(p, .3, 3.0, GOLD, .5); this.ring(p, .2, 1.8, WHITE, .34, { wait: .08 }); this.sparks(p, 26, { v: 4.6, k: 1.25, g: 1, life: 1.4 }); if (mine) { this.flash(1, .86, .4, .26); this.shake(.2); } } break;
      case 'crown': this.ring(mid, .4, 3.4, GOLD, .5); this.sparks({ x: mid.x, y: mid.y + .6, z: mid.z }, 24, { v: 4.4, up: 1, life: 1.3 }); this.confetti(foot, 9, { v: 2.6 }); if (mine) { this.flash(1, .86, .4, .28); this.shake(.3); } break;
      case 'crownoff': this.sparks(spot, 12, { v: 3.6, up: 2 }); break;
      case 'out': this.dust(foot, 18, { k: 1.5, a: .6 }); this.ring(mid, .4, 2.8, [1.8, .5, .4], .4); if (mine) { this.shake(.8); this.flash(.6, .1, .1, .35); } break;
      case 'gotcha': if (foot) { this.dust(foot, 26, { k: 2, a: .7, c: [.92, .52, .20] }); this.pieces('bit_clay', foot, 18, { tint: [1.7, .70, .20], v: 5.4 }); } this.shake(1.6); this.flash(1, .55, .15, .7); break;
      case 'gear': if (mine) { if (e.d > 0) { const c = [WHITE, [1.0, 1.7, .5], [1.2, 1.7, .5], GOLD, [2.2, .9, .2]][e.n] || GOLD; this.flat(foot, .4, 2.4 + e.n * .3, c, .4); if (e.n > 2) { this.sparks(foot, 6 + e.n * 2, { c, v: 3.2, up: 1 }); this.shake(.12 * e.n - .2); } } else this.dust(foot, 5, { k: .9, a: .35 }); } break;
      case 'drifting': this.sparks(foot, e.n > 1 ? 12 : 7, { c: e.n > 1 ? [2.4, 1.0, .18] : [.45, 1.25, 2.4], v: 3, up: 1 }); break;
      case 'drift': { const c = e.n > 1 ? [2.4, 1.0, .18] : [.45, 1.25, 2.4]; this.flat(foot, .3, 2.6 + e.n * .7, c, .42); this.ring({ x: mid.x - fx * .5, y: mid.y, z: mid.z - fz * .5 }, .3, 1.5 + e.n * .4, c, .32); this.sparks({ x: mid.x - fx * .4, y: mid.y - .2, z: mid.z - fz * .4 }, (mine ? 9 : 4) * e.n, { c, v: 4, g: 1 }); this.dust({ x: foot.x - fx * .4, y: foot.y, z: foot.z - fz * .4 }, 7, { dir: hd + Math.PI, v: 1.9, k: 1, a: .45 }); if (mine) this.shake(.16 * e.n); break; }
      case 'gate': if (mine) this.gateHit(e.i); if (e.n) { const p = { x: mid.x + fx * .6, y: mid.y + .4, z: mid.z + fz * .6 }; this.ring(p, .5, 3.6, [.5, 2.0, .8], .42); this.sparks(p, mine ? 24 : 8, { c: [.6, 2.0, .8], v: 6, k: 1.1 }); if (mine) { this.confetti({ x: foot.x + fx * 2, y: foot.y + 1.4, z: foot.z + fz * 2 }, 12, { v: 3.4 }); this.shake(.3); this.flash(.6, 1, .7, .2); } } break;
      case 'overtake': if (mine) { for (let i = 0; i < 8; i++) this.puffs.add({ x: mid.x + rr(-.5, .5), y: mid.y + rr(-.3, .5), z: mid.z + rr(-.5, .5), vx: -fx * rr(3, 7), vz: -fz * rr(3, 7), vy: rr(-.2, .6), s: [.26, .08], c: [.7, 1.5, 2.0], a: .9, life: rr(.2, .36), i: 2, add: 1, vr: 6 }); } break;
      case 'last': if (mine) { this.flat(foot, .4, 4, GOLD, .5); this.sparks(mid, 14, { v: 4.4 }); } break;
      case 'flip': this.flat(foot, .3, 3.6, [2.2, .8, .15], .5); this.sparks(mid, 16, { c: [2.4, 1.1, .2], v: 5, k: 1.1 }); this.dust(foot, 10, { k: 1.2, a: .5 }); break;
      case 'chomp': { const p = { x: mid.x + fx * 1.1, y: mid.y - .1, z: mid.z + fz * 1.1 }; this.ring(p, 1.5, .3, [1.6, 1.6, 1.3], .22); this.sparks(p, 8, { v: 3.6, c: WHITE }); this.dust(p, 9, { k: 1, a: .5 }); if (mine) { this.shake(.4); this.hold = Math.max(this.hold || 0, .03); } break; }
      case 'hap': { const c = { wind: [.7, .9, 1], treats: [1, .85, .4], strays: [1, .55, .2], moon: [.5, .55, 1], gifts: [1, .7, .85], rush: [1, .45, .15], flip: [1, .7, .3] }[e.k] || [1, 1, 1]; this.flash(c[0], c[1], c[2], .3); this.shake(.25); break; }
      case 'pad': this.flat(foot, .4, 2.6, [2.2, 1.4, .3], .36); this.sparks(foot, mine ? 9 : 4, { v: 3.4, up: 1.2 }); if (mine) { this.shake(.2); this.flash(1, .82, .4, .10); } break;
      case 'bump': { const b = race.R[e.b], q = b ? T.pos((r.s + b.s) / 2, (r.x + b.x) / 2, .5, {}) : mid; this.dust(q, 5, { c: [.95, .9, .8], k: .8, a: .5 }); this.sparks(q, 5, { v: 2.6, k: .9 }); if (mine || e.b === me) this.shake(clamp(e.p * .10, .2, .7)); break; }
      case 'flat': this.dust(foot, 14, { k: 1.5, a: .5 }); this.flat(foot, .4, 3.4, WHITE, .4); if (mine) { this.shake(1); this.flash(1, 1, 1, .2); } break;
      case 'finish': { const F = T.frame(T.len, {}); for (const sd of [-1, 1]) { const p = T.pos(T.len + .3, sd * (F.hw + .3), 1.2, {}); this.confetti(p, mine ? 26 : r.place === 1 ? 18 : 6, { up: 2.1, v: 4.4, vx: fx * 5, vz: fz * 5, life: 1.2 }); if (mine) this.sparks(p, 10, { v: 6, up: 3 }); } if (mine) { this.flash(1, .96, .8, .30); this.shake(.3); } break; }
    }
  };
  /* the moment a skill begins: every kind has its own */
  P.skillStart = function (e, r, A, mine, near, foot, mid, fx, fz, S) {
    const k = e.k, C = { wallow: [1.0, .62, .30], gale: [.7, 1.4, 1.8], lane: GOLD, lives: GOLD, moon: [.8, .95, 2.0], fleece: [1.5, 1.45, 1.35], steam: [1.5, 1.4, 1.35], boo: [2.0, .5, .3], steal: [1.1, .55, 2.0], glide: [1.9, 1.5, .5], spikes: GOLD, rollup: [1.1, 1.5, .7], surf: [.5, 1.3, 1.9], icepath: [.8, 1.6, 2.1], leaps: [1.1, 1.8, .5], roar: [2.2, .95, .25], chomp: [.7, 1.7, .5] }[k] || GOLD;
    this.flat(foot, .4, 4.0, C, .55); this.ring(mid, .3, 2.6, C, .40); this.sparks(mid, mine ? 18 : 9, { c: C, v: 4.4, k: 1.15, g: 1 }); if (mine) { this.shake(.35); this.flash(clamp(C[0] * .55, 0, 1), clamp(C[1] * .55, 0, 1), clamp(C[2] * .55, 0, 1), .26); }
    if (k === 'boo' || k === 'roar') { const big = k === 'roar'; for (let i = 0; i < 4; i++) { const d = .8 + i * (big ? 2.4 : 1.6), p = { x: mid.x + fx * d, y: mid.y + .15, z: mid.z + fz * d }; this.ring(p, .5 + i * .3, 2.4 + i * (big ? 1.3 : .8), C, .5, { wait: i * .07, a: .8 }); } if (big) this.dust(foot, 22, { dir: Math.atan2(fx, fz), k: 1.6, v: 3.4, a: .5 }); this.shake(.8 * Math.max(near, mine ? 1 : 0)); }
    else if (k === 'steam') { this.dust(mid, 34, { c: [.97, .98, 1], k: 2.0, v: 2.6, a: .7, up: 1.6 }); this.flat(foot, 1, 17, [1.2, 1.2, 1.15], .9, { a: .5 }); }
    else if (k === 'fleece') { for (let i = 0; i < 20; i++) { const a = R() * T2, v = rr(1, 3.4); this.puffs.add({ x: mid.x, y: mid.y, z: mid.z, vx: sin(a) * v + fx * r.v, vy: rr(.2, 2.4), vz: cos(a) * v + fz * r.v, drag: 2, s: [.3, rr(.4, .7)], c: [1.0, .97, .90], a: .95, life: rr(.5, 1), i: 0, vr: rr(-2, 2) }); } }
    else if (k === 'surf') this.drops(foot, 34, { up: 6, v: 4, k: 1.4 }); else if (k === 'wallow') this.drops(foot, 26, { c: [.15, .085, .04], up: 5, v: 4, a: 1, k: 1.4 }); else if (k === 'icepath') { this.drops(foot, 14, { c: [.86, .96, 1.1], up: 4, v: 3.4 }); this.pieces('bit_snow', foot, 10, { v: 3 }); }
    else if (k === 'chomp') { for (let i = 0; i < 3; i++) this.ring({ x: mid.x + fx * (.7 + i * .7), y: mid.y, z: mid.z + fz * (.7 + i * .7) }, 1.6 - i * .3, .3, C, .3, { wait: i * .06 }); this.dust(foot, 12, { k: 1.2, a: .5 }); }
    else if (k === 'glide') this.pieces('feather', mid, 12, { tint: [1.25, 1.05, .45], flut: 1.1, g: 6, v: 2.8, life: 1.6 }); else if (k === 'moon') this.dust(foot, 20, { k: 1.4, a: .55 }); else if (k === 'steal') this.dust(mid, 16, { c: [.34, .22, .58], k: 1.2, a: .6 }); else if (k === 'leaps') this.pieces('petal', mid, 14, { flut: 1, g: 6, v: 2.8, life: 1.6 }); else if (k === 'rollup') this.pieces('bit_leaf', foot, 14, { flut: 1.3, g: 9, v: 3 });
  };
  P.wreckSmall = function (role, p) { const W = this.W, c = (W.burst || {})[role] || [.7, .6, .45]; this.dust(p, 5, { c, k: .8, a: .4 }); this.pieces(Object.assign({}, CHIP, W.chip)[role], p, 5, { v: 2.4, h: .5, sc: .8 }); };
})();
/* ==== src/worlds/farm.js ==== */
/* Spring farm: light, colours, what grows where, and which shape stands for which role. Colours are linear light. */
(TT.WORLDS = TT.WORLDS || {}).farm = {
  zh: '春天农场', en: 'Spring Farm',
  light: { sun: [-.52, .56, .46], sunC: [1.46, 1.22, .90], sky: [.40, .52, .70], ground: [.27, .26, .15], expo: .84, fogC: [.60, .74, .86], fogS: [1.0, .88, .66], fogP: [.0062, 22, 4, .92], wind: [.6, .3], bend: .00055 },
  sky: { top: [.13, .33, .68], mid: [.33, .57, .84], low: [.80, .87, .88], cl: [.95, .95, .50, .010], cloudA: [1.12, 1.08, 1.0], cloudB: [.60, .70, .84], hills: [{ h: .17, y: .015, c1: [.40, .56, .60], c2: [.42, .60, .66], freq: 1.5, pow: 1.4 }, { h: .11, y: .008, c1: [.30, .46, .34], c2: [.30, .48, .36], freq: 2.6, pow: 1.2, teeth: .006 }, { h: .06, y: .004, c1: [.24, .40, .16], c2: [.26, .42, .17], freq: 3.6, pow: 1, teeth: .010 }] },
  land: { hill: 11, rough: 2.0, ditch: .10, lip: .06 },
  ground: { a: [.62, .80, .42], b: [.98, 1.02, .52], road: [1, .97, .92], edge: [.80, .76, .66], ragged: 1.25, roadSize: 5, landSize: 5, bump: 1.5 },
  grass: { tipA: [.26, .40, .06], tipB: [.52, .56, .13], root: [.055, .10, .022], size: .42, dense: 1, wide: 12 },
  roles: { rock: ['rock0', 'rock1', 'rock2', 'rock3'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller'], walker: ['hen', 'chick'], swing: ['swing'], frame: ['frame'], ramp: ['ramp'] },
  burst: { bush: [.86, .68, .32], pot: [.76, .42, .29], rock: [.6, .56, .5], block: [.86, .68, .32], wall: [.8, .7, .55], log: [.5, .38, .26], roller: [.86, .68, .32] },
  /* scenery. n = shapes, per = how many for every 10 steps of road (both sides), e = distance from the road's edge, sc = size, big = keeps others away */
  deco: [
    { n: ['treeA', 'treeA', 'treeB'], per: .62, e: [2.6, 8], sc: [.9, 1.3], big: 2.4, shade: 2.6, clump: .5 }, { n: ['treeB', 'treeA', 'treeC', 'treeC'], per: 1.25, e: [8, 24], sc: [1, 1.6], big: 2.6, shade: 2.8, clump: .5 }, { n: ['treeB', 'treeC'], per: 1.3, e: [24, 48], sc: [1.2, 1.9], big: 3, clump: .6 },
    { n: ['bushA', 'bushB'], per: .8, e: [1.1, 6], sc: [.7, 1.25], big: .8, shade: 1 }, { n: ['stone', 'rock0', 'rock3'], per: .35, e: [.8, 7], sc: [.5, 1.1], big: .7, tilt: .2 }, { n: ['shroom'], per: .35, e: [.35, 2.4], sc: [.8, 1.3], near: 1 },
    { n: ['daisy', 'poppy', 'tulip', 'blue'], per: 5.2, e: [.15, 2.6], sc: [.8, 1.2], near: 1, clump: .8, same: 9 }, { n: ['daisy', 'poppy', 'tulip'], per: 3, e: [2.4, 9], sc: [1, 1.5], near: 1, clump: .8, same: 14 },
    { n: ['wall0', 'wall2'], row: 3.8, e: [3.4, 3.4], runs: [24, 60, .30], sc: [1, 1], turn: 90, same: 60 }, { n: ['scarecrow'], per: .06, e: [3.4, 7], sc: [1, 1.1], big: 1.5, face: 1 }, { n: ['sign'], per: .09, e: [.7, 1.4], sc: [1, 1.1], big: .6, face: 1 }, { n: ['block0', 'bush0', 'block1'], per: .30, e: [3, 11], sc: [1, 1.3], big: 1.6, shade: 1.4 },
  ],
  marks: [{ n: 'barn', every: 170, e: [11, 15], sc: 1, big: 8, face: 1 }, { n: 'mill', every: 210, e: [12, 20], sc: 1.15, big: 5, face: 1, spin: 'sails', at: [0, 5.9, -2.15], rate: .5 }], fly: [{ n: 'balloon', every: 190, e: [16, 34], y: [11, 18], sc: [.9, 1.3] }],
  bits: 'petal',
};
/* ==== src/worlds/beach.js ==== */
/* Sunny beach: light, colours, what grows where, and which shape stands for which role. The sea lies on the right, dunes on the left. Colours are linear light. */
(function () {
  'use strict';
  const { sstep, lerp, noise } = TT, SEA = 1, LAND = -1, LEVEL = -.54;                          // the sea is as high as the brooks that cross the road
  /* The shore: distance from the road's edge -> height. Sand, then the water's edge at about 2.6, then a shallow bay where boats, piles and rocks stand */
  const SHORE = [[0, 0], [.5, .02], [1, -.06], [1.8, -.30], [3, -.66], [4.6, -.94], [24, -.94], [29, -2.2], [60, -5]];
  const shore = (s, a, y) => { const q = a + (noise(s * .07, 4.2) - .5) * .7 * sstep(.6, 1.8, a); let i = 1; while (i < SHORE.length - 1 && SHORE[i][0] < q) i++; const [x0, y0] = SHORE[i - 1], [x1, y1] = SHORE[i]; return (lerp(y0, y1, Math.min(1, (q - x0) / (x1 - x0))) - y) * sstep(.1, 1.2, a); };
  const dunes = (s, a) => { return sstep(2.2, 9, a) * (.25 + 1.7 * noise(s * .075 + 3, a * .11)) + sstep(9, 26, a) * (.6 + 3.4 * noise(s * .034 + 8, a * .045 + 2)); };
  const on = (sd, d) => Object.assign({ sd }, d);                                                 // on this side of the road only
  (TT.WORLDS = TT.WORLDS || {}).beach = {
    zh: '晴天海边', en: 'Sunny Beach',
    light: { sun: [-.50, .62, .46], sunC: [1.52, 1.32, 1.02], sky: [.44, .60, .82], ground: [.38, .33, .23], expo: .80, fogC: [.62, .82, .94], fogS: [1.0, .94, .80], fogP: [.0056, 26, 4, .92], wind: [.7, .35], bend: .00055 },
    sky: { top: [.07, .27, .70], mid: [.24, .57, .92], low: [.76, .92, .97], cl: [.95, .85, .50, .012], cloudA: [1.16, 1.13, 1.08], cloudB: [.66, .78, .92], hills: [{ h: .095, y: -.030, c1: [.42, .62, .72], c2: [.36, .56, .72], freq: 1.3, pow: 1.5 }, { h: .080, y: -.034, c1: [.36, .58, .58], c2: [.22, .42, .40], freq: 2.3, pow: 1.4, teeth: .003 }, { h: 0, y: .001, c1: [.05, .42, .50], c2: [.26, .60, .78], glow: [.16, .14, .10] }] },
    land: { hill: 6, rough: 1.2, ditch: 0, lip: .07, left: dunes, right: shore },
    sea: { y: LEVEL, from: 1.7, to: 170, sd: SEA },
    water: { deep: [.012, .235, .315], shal: [.13, .54, .50], foam: [.96, .99, .98], flow: [.016, .011, .22, 1] },
    ground: { a: [.92, .90, .86], b: [1.06, 1.04, .98], road: [1, .97, .93], edge: [.78, .72, .62], ragged: .9, roadSize: 5, landSize: 5, bump: 1.5 },
    grass: { tipA: [.33, .40, .12], tipB: [.64, .60, .27], root: [.15, .16, .06], size: .54, dense: .75, wide: 15, mask: (s, x, n) => x < 6.3 && n > .50 },
    roles: { rock: ['rock1', 'rock0', 'rock3', 'rock2'], block: ['block0', 'block1', 'block3', 'block2'], wall: ['wall1', 'wall0', 'wall2', 'wall3'], rail: ['rail'], log: ['log1', 'log0'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot3', 'pot2'], roller: ['roller', 'roller2'], walker: ['crab', 'crab2'], swing: ['swing'], frame: ['frame'], ramp: ['ramp'] },
    dust: [.80, .67, .48], dustE: [.92, .84, .66], bitE: 'bit_shell', chip: { bush: 'bit_shell', block: 'bit_wood', roller: 'bit_cloth', pot: 'bit_cloth' },
    burst: { bush: [.94, .85, .66], pot: [.92, .66, .48], rock: [.62, .58, .56], block: [.86, .72, .52], wall: [.82, .72, .58], log: [.80, .70, .56], roller: [.95, .62, .46] },
    patch: { mud: { a: [.064, .031, .012], b: [.205, .112, .045], rim: [.22, .135, .062], k: [.26, .08, 1.15, 0] }, water: { a: [.025, .20, .22], b: [.08, .42, .40], rim: [.34, .27, .17], k: [1, 1, .22, 0] } },
    deco: [
      on(LAND, { n: ['palmA', 'palmC', 'palmB'], per: .50, e: [2.6, 8], sc: [.85, 1.1], big: 2.2, shade: 2.0, clump: .5 }), on(SEA, { n: ['palmA', 'palmC', 'palmB'], per: .34, e: [1.2, 2.1], sc: [.85, 1.05], big: 1.2, shade: 1.6 }), on(LAND, { n: ['palmB', 'palmA', 'palmD', 'palmC'], per: .95, e: [8, 24], sc: [.95, 1.3], big: 2.4, shade: 2.2, clump: .55 }), on(LAND, { n: ['palmB', 'palmA'], per: .85, e: [24, 48], sc: [1.1, 1.5], big: 3, clump: .6 }),
      on(SEA, { n: ['pier'], per: .05, e: [1.9, 2.2], sc: [1, 1], big: 2.6, face: 1, tilt: .001 }), on(LAND, { n: ['cart'], per: .055, e: [2.6, 3.8], sc: [1, 1], big: 2.2, face: 1, tilt: .01, shade: 1.6 }), on(LAND, { n: ['umbA', 'umbB', 'umbC'], per: .42, e: [2.3, 8], sc: [.95, 1.1], big: 1.9, face: 1, shade: 1.5 }), on(SEA, { n: ['umbB', 'umbC', 'umbA'], per: .16, e: [1.5, 1.8], sc: [.95, 1.05], big: 1.5, face: 1, shade: 1.4 }),
      { n: ['palmD', 'hibA', 'hibB', 'shrub', 'agave'], per: .55, e: [1.1, 2.2], sc: [.7, 1.1], big: .8, shade: .9 }, on(LAND, { n: ['hibA', 'shrub', 'palmD', 'hibB', 'agave'], per: 1.1, e: [2, 11], sc: [.8, 1.35], big: .9, shade: 1, clump: .5 }), { n: ['stones', 'rock1', 'drift', 'stones'], per: .42, e: [.9, 3.6], sc: [.5, 1.0], big: .7, tilt: .12 },
      { n: ['shells', 'starfish', 'shells'], per: 1.3, e: [.18, 2.2], sc: [.8, 1.25], near: 1 }, { n: ['tuft', 'oats', 'tuft'], per: 1.7, e: [.3, 2.2], sc: [.75, 1.15], near: 1, clump: .75 }, on(LAND, { n: ['oats', 'tuft'], per: 2.6, e: [2, 12], sc: [.9, 1.4], near: 1, clump: .8 }),
      { n: ['ropes'], row: 3.8, e: [.85, .85], runs: [26, 60, .34], sc: [1, 1], turn: 90 }, { n: ['sign'], per: .09, e: [.7, 1.3], sc: [1, 1.1], big: .6, face: 1 }, on(LAND, { n: ['chair', 'block1', 'pot1', 'bush0'], per: .26, e: [2, 7], sc: [.9, 1.05], big: 1.1, face: 1, shade: .8 }),
    ],
    marks: [{ n: 'lighthouse', every: 300, e: [14, 19], sc: 1.05, big: 5, face: 1 }, { n: 'huts', every: 210, e: [9.5, 12], sc: 1, big: 6.4, face: 1 }, { n: 'boat', every: 105, e: [7, 15], sc: 1.05, big: 2.8, face: 1 }],
    fly: [{ n: 'gulls', every: 62, e: [0, 11], y: [5.2, 8.5], sc: [.8, 1] }, { n: 'kite', every: 120, e: [5, 14], y: [6.5, 9.5], sc: [1, 1.3] }, { n: 'balloon', every: 230, e: [24, 42], y: [12, 19], sc: [.9, 1.2] }],
    bits: { k: 'seed', n: 60, sz: [.045, 0, .6, 0], o: .8 },
  };
})();
/* ==== src/worlds/snow.js ==== */
/* Snowy Christmas: a late winter afternoon. Low golden-pink sun, long blue shadows, the lamps are already lit. Colours are linear light. */
(TT.WORLDS = TT.WORLDS || {}).snow = {
  zh: '圣诞雪地', en: 'Snowy Christmas',
  light: { sun: [-.66, .37, .46], sunC: [2.45, 1.42, .72], sky: [.25, .37, .68], ground: [.33, .33, .44], expo: .82, fogC: [.55, .58, .84], fogS: [1.10, .68, .46], fogP: [.0064, 20, 4, .93], wind: [.35, .2], bend: .00055 },
  /* the hills run from c1 (14 below the horizon, hidden) to c2 (their top): c1 is chosen so that what one sees fades into mist at the foot */
  sky: { top: [.070, .17, .46], mid: [.36, .38, .70], low: [1.05, .62, .46], cl: [.95, .80, .480, .006], cloudA: [1.22, .70, .56], cloudB: [.42, .37, .62], hills: [{ h: .235, y: .024, c1: [-.20, .12, .70], c2: [1.02, .74, .72], freq: 3.0, pow: 1.5, teeth: .012, glow: [.20, .08, .0] }, { h: .066, y: .012, c1: [.16, .27, .58], c2: [.50, .50, .77], freq: 3.7, pow: 1.4, teeth: .003, glow: [.18, .08, .0] }, { h: .030, y: .010, c1: [1.10, 1.05, 1.45], c2: [.19, .28, .40], freq: 4.4, pow: .9, teeth: .017, glow: [.10, .04, .0] }] },
  land: { hill: 10, rough: 2.2, ditch: .04, lip: .20 },
  ground: { a: [.94, .97, 1.02], b: [1.02, 1.0, .99], road: [.99, .98, .985], edge: [.82, .84, .92], ragged: 1.0, roadSize: 5, landSize: 5, bump: 1.7, rut: [.8, .46, .30, 0] },
  grass: { tipA: [.62, .42, .17], tipB: [.78, .60, .30], root: [.34, .27, .22], size: .40, dense: .30, wide: 9, mask: (s, x, n) => n > .60 },
  roles: { rock: ['rock0', 'rock1', 'rock2', 'rock3'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller'], walker: ['penguin', 'pchick'], swing: ['swing', 'swing1'], frame: ['frame'], ramp: ['ramp'] },
  burst: { bush: [.90, .94, 1.0], pot: [.90, .93, 1.0], rock: [.82, .86, .94], block: [.88, .91, .98], wall: [.88, .91, .98], log: [.88, .91, .98], roller: [.92, .95, 1.0] },
  chip: { rock: 'bit_snow', block: 'bit_wood', wall: 'bit_wood', log: 'bit_snow', bush: 'bit_snow', pot: 'bit_cloth', roller: 'bit_snow' },
  dust: [.86, .89, .97], dustE: [.93, .95, 1.0], bitE: 'bit_snow',
  patch: { ice: { a: [.07, .27, .42], b: [.30, .58, .74], rim: [.80, .90, .97], k: [1, .9, .10, 1] }, water: { a: [.030, .075, .11], b: [.08, .15, .20], rim: [.60, .66, .74], k: [1, 1, .22, 0] }, mud: { a: [.085, .062, .050], b: [.26, .21, .18], rim: [.42, .38, .37], k: [.75, .40, 1, 0] } },
  water: { deep: [.020, .085, .13], shal: [.12, .30, .38], foam: [.88, .94, 1.0], flow: [.018, .030, 0, 1] },
  deco: [
    { n: ['lamp'], row: 17, e: [1.25, 1.25], runs: [60, 120, .55], sc: [1, 1] }, { n: ['fenced', 'walled', 'fenced'], row: 3.8, e: [3.5, 3.5], runs: [22, 56, .34], sc: [1, 1], same: 50 },
    { n: ['firC', 'firA', 'firC'], per: .66, e: [2.5, 7.5], sc: [.85, 1.2], big: 1.4, shade: 1.9, clump: .5 }, { n: ['firA', 'firB', 'birch', 'firA', 'firB'], per: 1.0, e: [7, 14], sc: [.95, 1.4], big: 2.1, shade: 2.4, clump: .45 },
    /* further out the light firs do */
    { n: ['firA.far', 'firB.far', 'firA.far', 'birch.far', 'firB.far'], per: 1.55, e: [14, 25], sc: [1, 1.5], big: 2.1, shade: 2.4, clump: .5 }, { n: ['firB.far', 'firA.far'], per: 5.0, e: [24, 52], sc: [1.1, 1.9], big: 2.2, clump: .55 },
    { n: ['snowman', 'deer', 'parcels', 'sled', 'stump'], per: .26, e: [1.9, 6], sc: [.95, 1.15], big: 1.2, shade: 1, face: 1 }, { n: ['sign'], per: .09, e: [.7, 1.4], sc: [1, 1.1], big: .6, face: 1 }, { n: ['stone', 'rock0', 'rock3', 'stone'], per: .40, e: [.9, 9], sc: [.55, 1.15], big: .9, tilt: .15 }, { n: ['block0'], per: .10, e: [3, 8], sc: [.9, 1.1], big: 1.4, face: 1 },
    { n: ['mound'], per: 1.1, e: [1.6, 14], sc: [.6, 1.5], big: .5 }, { n: ['bush1'], per: .35, e: [1.2, 6], sc: [.7, 1.1], big: .8, shade: 1 },
    { n: ['berry', 'tuft', 'holly', 'berry', 'shroom'], per: 2.7, e: [.25, 2.8], sc: [.8, 1.25], near: 1, clump: .7, same: 9 }, { n: ['tuft', 'berry', 'holly'], per: 1.0, e: [2.6, 9], sc: [1, 1.5], near: 1, clump: .7, same: 14 },
  ],
  marks: [{ n: 'xmas', every: 175, e: [6.5, 9.5], sc: 1, big: 4.4 }, { n: 'cabin', every: 150, e: [9.5, 13], sc: 1, big: 6.6, face: 1 }, { n: 'stall', every: 190, e: [3.8, 5.2], sc: 1, big: 3.2, face: 1 }],
  fly: [{ n: 'sleigh', every: 230, e: [13, 28], y: [9, 14], sc: [.95, 1.25] }, { n: 'balloon', every: 250, e: [18, 36], y: [11, 18], sc: [.9, 1.3] }],
  bits: { k: 'snow', n: 380, sz: [.075, 0, .35, 0], drift: [.55, -.95, .2], a: [1, .97, .95], b: [.88, .93, 1] },
};
/* ==== src/worlds/town.js ==== */
/* Water town: an old canal town on a spring morning after rain. The canal lies on the right with houses on its far bank, gardens and houses on the left. `night` = the lantern festival. Colours are linear light. */
(function () {
  'use strict';
  const { sstep, lerp, noise } = TT, SEA = 1, LAND = -1, LEVEL = -.54;                          // the canal is as high as the brooks that cross the road
  /* The right side: distance from the road's edge -> height. A narrow bank with a stone edge, the canal, and the far bank where houses stand with their feet in the water */
  const SHORE = [[0, 0], [1.3, 0], [1.75, -2.2], [4.8, -2.2], [6.8, -1.15], [9.8, .12], [14, .3], [24, .9], [42, 3.2], [60, 6.5]];
  const shore = (s, a, y) => { let i = 1; while (i < SHORE.length - 1 && SHORE[i][0] < a) i++; const [x0, y0] = SHORE[i - 1], [x1, y1] = SHORE[i]; return (lerp(y0, y1, Math.min(1, (a - x0) / (x1 - x0))) + (noise(s * .05, a * .08) - .5) * 1.6 * sstep(12, 26, a) - y) * sstep(.1, 1.2, a); };
  const garden = (s, a) => sstep(1.6, 4, a) * .22 * noise(s * .10 + 3, a * .12) + sstep(15, 44, a) * (1.0 + 5.5 * noise(s * .030 + 8, a * .040 + 2));
  const on = (sd, d) => Object.assign({ sd }, d);                                                 // on this side of the road only
  /* what stands along the road; at night there are more lights and fewer things in the far dark */
  const town = dark => [
    { n: ['quay', 'quay', 'quay', 'quayrail'], row: 3.8, e: [1.15, 1.15], runs: [18.95, 18.95, 1], sc: [1, 1], same: 19 },
    ...(dark ? [{ n: ['lampline'], row: 24, e: [-3.9, -3.9], runs: [20, 20, .50], sc: [1, 1] }] : []),
    { n: ['lamp'], row: dark ? 13 : 19, e: [.70, .70], runs: [50, 120, dark ? .92 : .62], sc: [1, 1] },
    on(SEA, { n: ['bridge'], per: .085, e: [4.95, 4.95], sc: [1, 1], big: 3.25, face: 1, tilt: .001, tint: 0, sink: 0 }),
    on(LAND, { n: ['pavilion'], per: .055, e: [5.6, 6.4], sc: [1, 1], big: 3.9, face: 1, tilt: .001, tint: 0, shade: 3.6 }), on(LAND, { n: ['stall'], per: .06, e: [3.5, 4.0], sc: [1, 1], big: 2.6, face: 1, tilt: .001, tint: 0, shade: 2.2 }), on(LAND, { n: ['moongate'], per: .06, e: [4.4, 5.2], sc: [1, 1], big: 3.2, face: 1, tilt: .001, tint: 0, shade: 1.6 }),
    on(LAND, { n: ['houseA', 'houseB', 'houseC', 'houseA', 'houseC'], per: .80, e: [5.3, 6.8], sc: [.98, 1.05], big: 3.7, face: 1, tilt: .001, tint: 0, shade: 3.8 }), on(SEA, { n: ['houseB', 'houseA', 'houseC'], per: 1.0, e: [10.4, 11.6], sc: [1, 1.08], big: 3.5, face: 1, tilt: .001, tint: 0, sink: .3, shade: 3.6 }),
    on(LAND, { n: ['peachA', 'willowA', 'peachA', 'bamboo', 'peachA'], per: .80, e: [2.5, 5.0], sc: [.84, 1.04], big: 1.9, shade: 2.3, clump: .25 }), on(SEA, { n: ['peachB', 'willowB', 'peachB', 'willowB'], per: .56, e: [.86, .98], sc: [.92, 1.06], big: .5, face: 1, shade: 1.4 }), on(SEA, { n: ['willowA', 'peachA', 'bamboo', 'willowA'], per: .62, e: [9.2, 12.5], sc: [.95, 1.2], big: 2.2, shade: 2 }),
    on(LAND, { n: ['houseB.far', 'houseA.far', 'houseC.far'], per: .55, e: [13.5, 18], sc: [1, 1.1], big: 3.8, face: 1, tilt: .001, tint: 0, sink: .3, shade: 3.8 }), on(SEA, { n: ['houseA.far', 'houseB.far', 'houseC.far'], per: .40, e: [18, 25], sc: [1.05, 1.15], big: 3.8, face: 1, tilt: .001, tint: 0, sink: .3 }),
    { n: ['willowA.far', 'peachA', 'bamboo.far', 'peachA.far'], per: 1.05, e: [11, 26], sc: [1.05, 1.35], big: 2.4, shade: 2.4, clump: .4 }, { n: ['willowA.far', 'peachA.far', 'bamboo.far', 'willowA.far'], per: dark ? 1.4 : 2.0, e: [26, 50], sc: [1.3, 1.9], big: 2.6, clump: .5 },
    on(SEA, { n: ['boat'], per: .20, e: [3.2, 5.2], sc: [1, 1.08], big: 2.5, face: 1, tilt: .01, tint: 0, sink: 0 }), on(SEA, { n: ['lotusA', 'lotusB', 'lotusA'], per: 1.35, e: [2.0, 6.4], sc: [.9, 1.2], big: .8, clump: .55, tilt: .001, sink: 0 }), ...(dark ? [on(SEA, { n: ['floatlamp'], per: 1.6, e: [1.9, 6.0], sc: [.9, 1.15], tilt: .001, tint: 0, sink: 0 })] : []),
    on(LAND, { n: ['lion', 'clothline', 'block1', 'lion', 'block2'], per: .22, e: [2.2, 3.6], sc: [.95, 1.05], big: 1.5, face: 1, tilt: .004, shade: 1.2 }), { n: ['sign'], per: .09, e: [.62, .85], sc: [1, 1.1], big: .5, face: 1, tilt: .01 },
    { n: ['azalea', 'shrub', 'azalea2', 'azalea'], per: .95, e: [.62, .85], sc: [.62, .84], big: .5, shade: .7, same: 30 }, on(LAND, { n: ['azalea', 'azalea2', 'azalea', 'shrub'], per: 2.0, e: [1.75, 2.4], sc: [.75, 1.1], big: .36, shade: 1, same: 22, clump: .25 }), on(LAND, { n: ['azalea', 'shrub', 'azalea2', 'shrub', 'azalea'], per: 1.3, e: [3, 8], sc: [.9, 1.4], big: .9, shade: 1, clump: .45 }), on(LAND, { n: ['pebbles', 'rock1', 'pebbles', 'rock0'], per: .34, e: [1.8, 5], sc: [.7, 1.1], big: .7, tilt: .08 }), on(LAND, { n: ['steps'], per: .36, e: [2.4, 4.6], sc: [.95, 1.1], big: .6, tilt: .01 }),
    { n: ['iris', 'tuft', 'tuft2', 'iris', 'tuft'], per: 2.8, e: [.16, .92], sc: [.8, 1.15], near: 1, clump: .7, same: 8 }, on(LAND, { n: ['tuft', 'iris', 'tuft2'], per: 2.6, e: [1.5, 8], sc: [1, 1.5], near: 1, clump: .7, same: 12 }),
  ];
  (TT.WORLDS = TT.WORLDS || {}).town = {
    zh: '江南水乡', en: 'Water Town',
    light: { sun: [-.64, .58, -.30], sunC: [1.64, 1.33, .93], sky: [.57, .65, .71], ground: [.60, .56, .43], expo: .86, fogC: [.53, .71, .68], fogS: [1.02, .90, .70], fogP: [.0064, 19, 3, .93], wind: [.5, .25], bend: .00055, glow: .95, halo: .30 },
    sky: { top: [.13, .37, .66], mid: [.36, .62, .80], low: [.92, .92, .82], cl: [.92, .92, .525, .008], cloudA: [1.14, 1.07, .97], cloudB: [.70, .80, .86], hills: [{ h: .215, y: .020, c1: [.78, .88, .90], c2: [.46, .64, .73], freq: 2.6, pow: 1.7 }, { h: .150, y: .010, c1: [.74, .85, .84], c2: [.34, .56, .60], freq: 3.4, pow: 1.5 }, { h: .095, y: .006, c1: [.70, .82, .76], c2: [.25, .46, .43], freq: 4.2, pow: 1.3, teeth: .003 }, { h: .050, y: .003, c1: [.60, .74, .62], c2: [.19, .37, .25], freq: 5.2, pow: 1, teeth: .008 }] },
    land: { hill: 7, rough: 1.2, ditch: 0, lip: .05, left: garden, right: shore },
    sea: { y: LEVEL, from: 1.2, to: 10, sd: SEA },
    water: { deep: [.008, .095, .064], shal: [.030, .190, .118], foam: [.80, .93, .86], flow: [.007, .011, 0, .30] },
    ground: { a: [.74, .88, .58], b: [1.02, 1.04, .74], road: [.92, .925, .94], edge: [.72, .78, .60], ragged: .45, roadSize: 5, landSize: 5, bump: 1.6 },
    grass: { tipA: [.22, .37, .06], tipB: [.46, .57, .14], root: [.05, .10, .022], size: .36, dense: .85, wide: 12, mask: (s, x) => x < 4.9 || x > 13.4 },
    roles: { rock: ['rock0', 'rock1', 'rock2', 'rock3'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller', 'roller2'], walker: ['duck', 'duckling'], swing: ['swing'], frame: ['frame'], ramp: ['ramp'] },
    dust: [.62, .65, .64], dustE: [.82, .86, .82], bitE: 'bit_petal', chip: { bush: 'bit_petal', block: 'bit_wood', wall: 'bit_wood', roller: 'bit_wood', pot: 'bit_clay' },
    burst: { bush: [.95, .60, .72], pot: [.78, .84, .92], rock: [.66, .68, .62], block: [.84, .66, .42], wall: [.90, .88, .82], log: [.58, .70, .34], roller: [.72, .44, .28] },
    patch: { mud: { a: [.050, .036, .022], b: [.17, .125, .075], rim: [.20, .18, .11], k: [.45, .12, 1.12, 0] }, water: { a: [.014, .085, .075], b: [.050, .195, .155], rim: [.30, .33, .29], k: [.40, 1, .22, 0] } },
    deco: town(false),
    marks: [{ n: 'pagoda', every: 150, e: [19, 27], sc: 1.1, big: 4.5, face: 1 }],
    fly: [{ n: 'swallows', every: 48, e: [-2, 9], y: [4.8, 7.8], sc: [.95, 1.15] }, { n: 'kite', every: 130, e: [6, 15], y: [8, 11], sc: [1, 1.3] }],
    bits: 'petal',
    night: {
      light: { sun: [-.58, .62, -.52], sunC: [.50, .64, 1.02], sky: [.17, .23, .45], ground: [.17, .14, .15], expo: 1.02, fogC: [.075, .115, .26], fogS: [.40, .36, .40], fogP: [.0072, 14, 3, .90], glow: 2.1, halo: 1.15, pool: .48, fill: .34 },
      sky: { top: [.012, .028, .115], mid: [.040, .075, .230], low: [.150, .175, .360], cl: [.80, .95, .52, .005], cloudA: [.30, .32, .46], cloudB: [.055, .085, .21], stars: 1, moon: [-.05, .27, .96, .058], hills: [{ h: .215, y: .020, c1: [.13, .17, .36], c2: [.062, .10, .26], freq: 2.6, pow: 1.7 }, { h: .150, y: .010, c1: [.11, .15, .32], c2: [.040, .072, .19], freq: 3.4, pow: 1.5 }, { h: .095, y: .006, c1: [.09, .13, .27], c2: [.026, .050, .13], freq: 4.2, pow: 1.3, teeth: .003 }, { h: .050, y: .003, c1: [.07, .10, .20], c2: [.016, .034, .080], freq: 5.2, pow: 1, teeth: .008 }] },
      water: { deep: [.006, .030, .062], shal: [.020, .070, .105], foam: [.34, .42, .58] },
      patch: { mud: { a: [.050, .036, .022], b: [.17, .125, .075], rim: [.20, .18, .11], k: [.45, .12, 1.12, 0] }, water: { a: [.010, .045, .075], b: [.030, .10, .14], rim: [.30, .33, .29], k: [1, 1, .22, 0] } },
      deco: town(true),
      fly: [{ n: 'skylamp', every: 13, e: [-3, 16], y: [6.5, 15], sc: [.9, 1.3] }, { n: 'skylamp', every: 22, e: [10, 34], y: [11, 24], sc: [1.1, 1.7] }],
      bits: { k: 'fly', n: 70 },
    },
  };
})();
/* ==== src/worlds/forest.js ==== */
/* Golden forest: an old autumn forest in low late sun. Shafts of light, huge mossy trunks, leaves of gold and red. `night` = blue dusk with glowing toadstools, lanterns and fireflies. Colours are linear light. */
(function () {
  'use strict';
  /* what stands along the road. At night the shafts of sun are gone, toadstools glow and more lanterns are lit */
  const wood = dark => [
    /* high over the road: a rope bridge between two giants, and maples that lean together (the road runs along X in these shapes) */
    { n: ['canopy', 'canopy', 'skybridge', 'canopy', 'canopy'], row: 26, e: [-4.2, -4.2], runs: [25, 25, .22], sc: [1, 1], same: 26 },
    { n: ['lamp'], row: dark ? 15 : 24, e: [.75, .75], runs: [40, 110, dark ? .85 : .45], sc: [1, 1] },
    { n: ['wall1', 'wall0', 'wall1'], row: 3.8, e: [3.1, 3.1], runs: [14, 30, .16], sc: [1, 1], same: 40 },
    { n: ['giantA', 'giantB', 'giantA'], per: .72, e: [1.9, 6.5], sc: [.85, 1.12], big: 1.9, shade: 3.6, clump: .15, tilt: .03 },
    { n: ['mapleR', 'mapleO', 'birch', 'mapleR', 'birch'], per: .95, e: [2.6, 8.5], sc: [.92, 1.25], big: 1.6, shade: 2.5, clump: .3 },
    { n: ['sapR', 'sapG', 'sapR'], per: .75, e: [1.25, 6], sc: [.85, 1.35], big: .6, shade: .8, clump: .4 },
    { n: ['giantB', 'mapleO', 'fir', 'birch', 'giantA.far', 'mapleR'], per: 1.05, e: [8.5, 16], sc: [.95, 1.3], big: 2.0, shade: 3, clump: .25 },
    { n: ['giantA.far', 'fir.far', 'giantB.far', 'mapleR.far', 'giantB.far', 'birch.far'], per: 2.3, e: [15, 30], sc: [1, 1.5], big: 1.9, shade: 3, clump: .25 },
    { n: ['giantB.far', 'giantA.far', 'fir.far', 'mapleR.far'], per: 2.0, e: [28, 54], sc: [1.2, 1.8], big: 2.4, clump: .3 },
    ...(dark ? [] : [{ n: ['sunA'], per: .42, e: [.9, 5.5], sc: [.95, 1.35], tilt: .01, face: 1 }]),
    { n: ['fallen', 'rock1', 'patch', 'block0', 'patch', 'block3'], per: .24, e: [2.6, 6.5], sc: [.95, 1.12], big: 1.7, shade: 1.4, face: 1 }, { n: ['sign'], per: .08, e: [.75, 1.3], sc: [1, 1.1], big: .6, face: 1 },
    { n: ['stones', 'rock0', 'rock4', 'stones'], per: .42, e: [.9, 8], sc: [.6, 1.25], big: .8, tilt: .12, shade: .8 }, { n: ['berries', 'bramble', 'berries'], per: .62, e: [.95, 6], sc: [.8, 1.25], big: .7, shade: .9, clump: .4 },
    ...(dark ? [{ n: ['glowA', 'glowB', 'glowA'], per: 1.05, e: [.35, 6], sc: [.85, 1.5], face: 1, near: 1, clump: .4 }, { n: ['jack'], per: .22, e: [.6, 2.6], sc: [.9, 1.15], big: .6, face: 1 }] : []),
    { n: ['fernA', 'fernB', 'fernA'], per: 2.9, e: [.45, 9], sc: [.75, 1.4], near: 1, clump: .55, same: 9 }, { n: ['toads', 'ceps', 'chanter', 'toads'], per: .65, e: [.3, 3.6], sc: [.8, 1.3], near: 1, clump: .5, face: 1 },
    { n: ['drift', 'asters', 'drift', 'goldgrass'], per: 2.2, e: [.15, 5], sc: [.8, 1.25], near: 1, clump: .4, same: 6 },
  ];
  (TT.WORLDS = TT.WORLDS || {}).forest = {
    zh: '金秋森林', en: 'Golden Forest',
    light: { sun: [-.56, .40, .50], sunC: [2.75, 1.72, .80], sky: [.36, .37, .44], ground: [.40, .29, .17], expo: .84, fogC: [.80, .55, .31], fogS: [1.55, .92, .38], fogP: [.0095, 14, 4, .93], wind: [.45, .22], bend: .00055, glow: 1.15, halo: .85, fill: .24 },
    sky: { top: [.15, .36, .62], mid: [.84, .68, .44], low: [1.40, 1.02, .58], cl: [.85, .85, .50, .006], cloudA: [1.70, 1.12, .60], cloudB: [.72, .58, .54], hills: [{ h: .050, y: .085, c1: [1.10, .78, .44], c2: [.96, .66, .38], freq: 3.4, pow: .8, teeth: .045, glow: [.32, .18, .05] }, { h: .050, y: .055, c1: [.98, .66, .34], c2: [.74, .44, .22], freq: 5.2, pow: .8, teeth: .060, glow: [.30, .15, .04] }] },
    land: { hill: 9, rough: 1.7, ditch: .06, lip: .10 },
    ground: { a: [.80, .92, .56], b: [1.04, .98, .92], road: [.84, .775, .73], edge: [.80, .68, .54], ragged: 1.35, roadSize: 5, landSize: 5, bump: 1.6 },
    grass: { tipA: [.30, .36, .06], tipB: [.66, .46, .12], root: [.09, .09, .025], size: .34, dense: .50, wide: 10, mask: (s, x, n) => n > .46 },
    roles: { rock: ['rock0', 'rock2', 'rock1', 'rock3', 'rock4'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller', 'roller2'], walker: ['squirrel', 'kit'], swing: ['swing', 'swing1'], frame: ['frame'], ramp: ['ramp'] },
    burst: { bush: [.92, .48, .14], pot: [.92, .52, .16], rock: [.52, .54, .34], block: [.66, .48, .30], wall: [.70, .52, .32], log: [.52, .44, .26], roller: [.94, .50, .14] },
    chip: { bush: 'bit_maple', block: 'bit_wood', wall: 'bit_wood', log: 'bit_wood', pot: 'bit_maple', roller: 'bit_maple' },
    dust: [.56, .44, .33], dustE: [.70, .44, .20], bitE: 'bit_maple',
    patch: { mud: { a: [.045, .028, .016], b: [.16, .10, .055], rim: [.20, .13, .07], k: [.6, .25, 1.1, 0] }, water: { a: [.040, .050, .036], b: [.13, .13, .08], rim: [.24, .17, .10], k: [.8, 1, .22, 0] } },
    water: { deep: [.030, .055, .040], shal: [.16, .15, .075], foam: [.90, .80, .62], flow: [.012, .020, 0, .7] },
    deco: wood(false),
    marks: [{ n: 'hollow', every: 210, e: [6.2, 8], sc: 1, big: 4.6, face: 1 }, { n: 'treehouse', every: 230, e: [5.6, 7.5], sc: 1, big: 4.0, face: 1 }, { n: 'shroomhouse', every: 200, e: [5.2, 7], sc: 1, big: 3.8, face: 1 }],
    fly: [{ n: 'owlfly', every: 130, e: [-1, 6], y: [5.2, 7.5], sc: [1, 1.2] }, { n: 'geese', every: 170, e: [8, 26], y: [15, 20], sc: [1, 1.3] }],
    bits: { k: 'leaf', n: 170, sz: [.17, 1, .55, 1.7], drift: [.55, -.62, .15], a: [.90, .26, .06], b: [1.0, .66, .14] },
    night: {
      light: { sun: [-.52, .60, .42], sunC: [.46, .66, 1.10], sky: [.13, .22, .44], ground: [.10, .11, .16], expo: 1.04, fogC: [.060, .125, .25], fogS: [.26, .36, .52], fogP: [.0115, 12, 4, .92], glow: 2.0, halo: 1.15, pool: .50, fill: .36 },
      sky: { top: [.010, .030, .11], mid: [.045, .100, .26], low: [.16, .24, .40], cl: [.70, .95, .54, .004], cloudA: [.26, .34, .50], cloudB: [.05, .09, .20], stars: 1, moon: [-.30, .42, .86, .062], hills: [{ h: .050, y: .085, c1: [.10, .19, .34], c2: [.060, .125, .25], freq: 3.4, pow: .8, teeth: .045, glow: [.06, .08, .10] }, { h: .050, y: .055, c1: [.075, .15, .28], c2: [.030, .070, .15], freq: 5.2, pow: .8, teeth: .060, glow: [.04, .06, .08] }] },
      grass: { tipA: [.16, .30, .10], tipB: [.36, .38, .14] },
      water: { deep: [.008, .030, .055], shal: [.030, .085, .115], foam: [.36, .50, .62] },
      patch: { mud: { a: [.045, .028, .016], b: [.16, .10, .055], rim: [.20, .13, .07], k: [.6, .25, 1.1, 0] }, water: { a: [.010, .045, .070], b: [.030, .10, .14], rim: [.24, .17, .10], k: [1, 1, .22, 0] } },
      deco: wood(true),
      fly: [{ n: 'owlfly', every: 120, e: [-1, 6], y: [5.2, 7.5], sc: [1, 1.2] }, { n: 'lampfly', every: 34, e: [2, 22], y: [7, 16], sc: [1, 1.5] }],
      bits: { k: 'fly', n: 130, sz: [.17, 0, 1.0, 0], drift: [.12, .03, .08], a: [1, .86, .34], b: [.62, 1, .44], glow: 1.7 },
    },
  };
})();
/* fingerprints and sizes of the files in assets/ */
TT.Files.ver = {"beach-land.webp":"38d05c03","beach-road.webp":"ec4a1c7b","beach.bin":"e34113aa","bunny-a.webp":"f7258e39","bunny-b.webp":"526b50d7","bunny-c.webp":"3a1d9a4f","bunny.bin":"f41844b1","capybara-a.webp":"083e9b7e","capybara-b.webp":"47a3ef34","capybara-c.webp":"14ca2c48","capybara.bin":"d020f78d","cat-a.webp":"c56e1512","cat-b.webp":"3386f6c5","cat-c.webp":"a2be4ee7","cat.bin":"31471fc9","common.bin":"81404c58","corgi-a.webp":"fb6ab25f","corgi-b.webp":"e987ac18","corgi-c.webp":"3910d660","corgi.bin":"2296fc31","croc-a.webp":"d950c15d","croc-b.webp":"319cfea4","croc-c.webp":"b2537fd7","croc.bin":"dce77451","deer-a.webp":"c433c010","deer-b.webp":"9b744d08","deer-c.webp":"863b1773","deer.bin":"6f492943","detail.webp":"5f889558","duckling-a.webp":"5f1ba5f8","duckling-b.webp":"75306a4c","duckling-c.webp":"3a87835d","duckling.bin":"e5061192","faces.webp":"e3454831","farm-land.webp":"ab52b017","farm-road.webp":"6b485a6f","farm.bin":"31e011b0","forest-land.webp":"41a8e0e4","forest-road.webp":"7206b227","forest.bin":"05e9dc30","fox-a.webp":"cbbdde35","fox-b.webp":"c804bab7","fox-c.webp":"cacd3367","fox.bin":"815da902","fun.bin":"2dc3944f","hedgehog-a.webp":"458d495b","hedgehog-b.webp":"5361ef8f","hedgehog-c.webp":"081b877c","hedgehog.bin":"59b3fe7d","icons.webp":"725c915c","lamb-a.webp":"10ff030d","lamb-b.webp":"090dea18","lamb-c.webp":"74d89fb9","lamb.bin":"9bcf95de","leaf.webp":"429e09d5","otter-a.webp":"39ca071f","otter-b.webp":"f10b7c65","otter-c.webp":"46d18b2f","otter.bin":"1f7fff0f","panda-a.webp":"296851a0","panda-b.webp":"cd6af40a","panda-c.webp":"bc566bd2","panda.bin":"521bbb6b","penguin-a.webp":"b1c41ed0","penguin-b.webp":"6c72f631","penguin-c.webp":"349d2f12","penguin.bin":"05162b3e","pig-a.webp":"1a095bec","pig-b.webp":"7ae14998","pig-c.webp":"a62f06be","pig.bin":"70ee2b11","poster-wide.webp":"4079ef65","poster.webp":"ef7d9a61","redpanda-a.webp":"b10159e8","redpanda-b.webp":"d9679178","redpanda-c.webp":"e33c0409","redpanda.bin":"023a7dc4","shiba-a.webp":"a88f6736","shiba-b.webp":"74d2fce8","shiba-c.webp":"c6920f39","shiba.bin":"aec3c67f","snow-land.webp":"e24f88d3","snow-road.webp":"d274cbd8","snow.bin":"ffa4fa8d","speed.woff2":"7f572423","tiger-a.webp":"78135890","tiger-b.webp":"2010ef1d","tiger-c.webp":"4e93a3a4","tiger.bin":"ce378e0e","town-land.webp":"6553372e","town-road.webp":"e392a267","town.bin":"3114b2f0","wear_bunny.bin":"cafc066c","wear_capybara.bin":"4013761e","wear_cat.bin":"897d5c8b","wear_corgi.bin":"556db4c0","wear_croc.bin":"7379f204","wear_deer.bin":"04b09954","wear_duckling.bin":"c1296bf7","wear_fox.bin":"6e4ef5aa","wear_hedgehog.bin":"71b7871e","wear_lamb.bin":"4959ce30","wear_otter.bin":"31f0f754","wear_panda.bin":"ae9e9668","wear_penguin.bin":"ea8d2f5a","wear_pig.bin":"56c3335c","wear_redpanda.bin":"64ec7d6e","wear_shiba.bin":"350fba12","wear_tiger.bin":"22e30286","wearicons.webp":"87050343","worlds.webp":"968e3c79"}; TT.Files.size = {"beach-land.webp":24212,"beach-road.webp":44714,"beach.bin":475363,"bunny-a.webp":12602,"bunny-b.webp":43528,"bunny-c.webp":28598,"bunny.bin":144993,"capybara-a.webp":32898,"capybara-b.webp":37730,"capybara-c.webp":26666,"capybara.bin":138264,"cat-a.webp":46684,"cat-b.webp":33948,"cat-c.webp":35938,"cat.bin":138597,"common.bin":358067,"corgi-a.webp":36578,"corgi-b.webp":36592,"corgi-c.webp":38398,"corgi.bin":132673,"croc-a.webp":81904,"croc-b.webp":71786,"croc-c.webp":72930,"croc.bin":145510,"deer-a.webp":52962,"deer-b.webp":39218,"deer-c.webp":44778,"deer.bin":147636,"detail.webp":51840,"duckling-a.webp":29030,"duckling-b.webp":34964,"duckling-c.webp":36800,"duckling.bin":126879,"faces.webp":198806,"farm-land.webp":147228,"farm-road.webp":47216,"farm.bin":430353,"forest-land.webp":97486,"forest-road.webp":47702,"forest.bin":614338,"fox-a.webp":43506,"fox-b.webp":25902,"fox-c.webp":40410,"fox.bin":134287,"fun.bin":331455,"hedgehog-a.webp":44982,"hedgehog-b.webp":39394,"hedgehog-c.webp":40356,"hedgehog.bin":149215,"icons.webp":213922,"lamb-a.webp":43470,"lamb-b.webp":53766,"lamb-c.webp":46288,"lamb.bin":162756,"leaf.webp":72262,"otter-a.webp":29186,"otter-b.webp":31440,"otter-c.webp":25040,"otter.bin":138748,"panda-a.webp":27236,"panda-b.webp":27972,"panda-c.webp":25322,"panda.bin":138165,"penguin-a.webp":25206,"penguin-b.webp":20168,"penguin-c.webp":34950,"penguin.bin":131416,"pig-a.webp":20382,"pig-b.webp":25040,"pig-c.webp":28840,"pig.bin":137048,"poster-wide.webp":72262,"poster.webp":46784,"redpanda-a.webp":37690,"redpanda-b.webp":34954,"redpanda-c.webp":37266,"redpanda.bin":133282,"shiba-a.webp":34038,"shiba-b.webp":36552,"shiba-c.webp":21868,"shiba.bin":136010,"snow-land.webp":21622,"snow-road.webp":50250,"snow.bin":544460,"speed.woff2":110572,"tiger-a.webp":46114,"tiger-b.webp":44846,"tiger-c.webp":40042,"tiger.bin":140744,"town-land.webp":110572,"town-road.webp":41842,"town.bin":564894,"wear_bunny.bin":43676,"wear_capybara.bin":51219,"wear_cat.bin":109538,"wear_corgi.bin":97128,"wear_croc.bin":117686,"wear_deer.bin":76740,"wear_duckling.bin":50518,"wear_fox.bin":77085,"wear_hedgehog.bin":71161,"wear_lamb.bin":53750,"wear_otter.bin":46134,"wear_panda.bin":65051,"wear_penguin.bin":58284,"wear_pig.bin":93831,"wear_redpanda.bin":46864,"wear_shiba.bin":85497,"wear_tiger.bin":88947,"wearicons.webp":354436,"worlds.webp":146720}; TT.WORLDLIST = ["farm", "beach", "snow", "town", "forest"]; TT.NETV = "e3dfcbcc";
/* ==== src/app/00-text.js ==== */
/* All words, in Chinese and English. T('key') gives the right one; T.n(...) fills in numbers: "{0}". */
(function () {
  'use strict';
  const D = {
    title: ['撒欢快跑', 'Tilty Tails'], sub: ['倾斜手机，带小动物们赛跑', 'Tilt your phone and run with baby animals'], games: ['所有游戏', 'All games'], back: ['返回', 'Back'], ok: ['好', 'OK'], cancel: ['取消', 'Cancel'], close: ['关闭', 'Close'],
    play: ['开跑', 'Run'], next: ['下一场', 'Next race'], again: ['再跑一次', 'Run again'], home: ['回大厅', 'Lobby'], resume: ['接着跑', 'Keep running'], restart: ['重新开始', 'Restart'], quit: ['不跑了', 'Quit race'], paused: ['休息一下', 'Taking a break'],
    cups: ['闯关赛', 'Cups'], quick: ['随便跑一场', 'Quick race'], endless: ['一直跑', 'Endless run'], trial: ['和自己比', 'Beat yourself'], online: ['和朋友一起跑', 'Run with friends'], onlineS: ['和朋友', 'Friends'], closet: ['打扮', 'Dress up'], opts: ['设置', 'Settings'], more: ['更多玩法', 'More ways to play'],
    cupsD: ['5 个地方，19 条路', '5 places, 19 tracks'], quickD: ['地方和路随机抽', 'Any place, any track'], endlessD: ['三颗心，看能跑多远', 'Three hearts, how far can you go?'], trialD: ['追上自己最快的影子', 'Chase your own best run'], onlineD: ['发个链接就能一起跑', 'Send a link and race together'],
    lv0: ['散步', 'Stroll'], lv1: ['小跑', 'Trot'], lv2: ['飞奔', 'Gallop'], level: ['对手有多快', 'How fast are the others'], locked: ['先在上一条路跑进前三名', 'Finish in the top three on the track before'], best: ['最快', 'Best'], noBest: ['还没跑过', 'Not run yet'],
    place1: ['第一名', '1st place'], place2: ['第二名', '2nd place'], place3: ['第三名', '3rd place'], place4: ['第四名', '4th place'], place5: ['第五名', '5th place'], place6: ['第六名', '6th place'],
    win: ['跑赢了！', 'What a win!'], podium: ['跑上领奖台！', 'On the podium!'], tryagain: ['差一点点', 'So close'], newbest: ['新纪录', 'New best'], unlocked: ['新朋友来了', 'A new friend is here'], cupWon: ['拿下{0}', '{0} is yours'],
    count: ['3', '2', '1'], go: ['跑！', 'Go!'], hold: ['拿稳手机', 'Hold your phone steady'], holdK: ['准备', 'Get ready'],
    mPerfect: ['完美起步', 'Perfect start'], mEarly: ['抢跑了', 'Too early'], mNear: ['擦身而过', 'Close call'], mTrick: ['空中转身', 'Nice trick'], mSlip: ['跟跑加速', 'Slipstream'], mFirst: ['冲到第一', 'In the lead'], mLast: ['最后冲刺', 'Final sprint'], mCombo: ['连吃 {0} 个', '{0} in a row'], mHitBy: ['打中了{0}', 'Got {0}'], mFlat: ['被踩扁了', 'Squashed'], mSwapped: ['被换位了', 'Swapped'], mCaught: ['被套住了', 'Roped'], mStung: ['冲刺甩掉蜜蜂', 'Dash to lose the bees'], mStungNo: ['蜜蜂来了', 'Bees'], mHoneyed: ['被粘住了', 'Stuck in honey'], mShoved: ['被震开了', 'Pushed away'], mWake: ['左右摇手机，快醒醒', 'Rock the phone to wake up'], mWakeK: ['快按左右键醒过来', 'Press left and right to wake up'], mWool: ['羊毛挡住了', 'Saved by the wool'], mShield: ['泡泡挡住了', 'Saved by the bubble'], mFull: ['力气满了', 'Full of energy'],
    item_chili: ['冲刺辣椒', 'Hot chili'], item_bubble: ['泡泡护盾', 'Bubble shield'], item_mudball: ['泥巴团', 'Mud ball'], item_soap: ['肥皂', 'Soap'], item_pumpkin: ['滚南瓜', 'Rolling pumpkin'], item_grow: ['长大果', 'Growing fruit'], item_nap: ['午睡云', 'Nap cloud'], item_chicks: ['小鸡帮手', 'Chick helpers'], item_spring: ['弹簧鞋', 'Spring shoes'], item_ghost: ['隐身布', 'Ghost cloth'], item_lasso: ['套绳', 'Lasso'], item_hat: ['换位帽', 'Swap hat'], item_bees: ['蜜蜂', 'Bees'], item_drum: ['大鼓', 'Big drum'], item_milk: ['牛奶', 'Milk'], item_honey: ['蜂蜜罐', 'Honey pot'],
    itemD_chili: ['一口气猛冲，能撞开路障', 'A burst of speed that smashes obstacles'], itemD_bubble: ['挡住下一次撞击', 'Stops the next hit'], itemD_mudball: ['扔向前面最近的对手', 'Flies at the runner ahead'], itemD_soap: ['丢在身后，谁踩谁打滑', 'Drop it behind you and watch them slip'], itemD_pumpkin: ['往前滚，撞倒路障和对手', 'Rolls ahead and knocks everything over'], itemD_grow: ['变大，踩扁别人', 'Grow big and squash the others'], itemD_nap: ['让前面的都打瞌睡', 'Everyone ahead gets sleepy'], itemD_chicks: ['帮你把旁边的零食都叼来', 'They fetch every snack nearby'],
    itemD_spring: ['跳得很高，越过路障和对手', 'One huge leap over everything'], itemD_ghost: ['几秒内谁也碰不到你', 'Nothing can touch you for a while'], itemD_lasso: ['套住前面的对手，把自己拉过去', 'Rope the runner ahead and pull yourself up'], itemD_hat: ['和前面的对手换位置', 'Trade places with the runner ahead'], itemD_bees: ['去追第一名，冲刺才能甩掉', 'They chase the leader. A dash shakes them off'], itemD_drum: ['敲三下，震开路障和对手', 'Three beats clear the road around you'], itemD_milk: ['马上多两格冲刺力气', 'Strength for two more dashes'], itemD_honey: ['倒在身后，粘住后面的对手', 'Pour it behind you and they get stuck'],
    items: ['道具一览', 'All the items'], itemsD: ['撞开礼物盒就能拿到。落在后面时，更容易拿到厉害的。', 'They come out of the gift boxes. The further back you are, the stronger they get.'],
    perk_mud: ['泥坑里跑得更快', 'Faster through mud'], perk_dash: ['冲刺更久', 'Longer dashes'], perk_start: ['起步和提速最快', 'Quickest off the line'], perk_feet: ['摔倒后马上站稳', 'Back on its feet in a blink'], perk_jump: ['跳得最高', 'The highest jump'], perk_wool: ['羊毛能挡一次撞，过会儿再长回来', 'Wool takes one hit, then grows back'], perk_calm: ['不怕冰、水和瞌睡', 'Never minds ice, water or naps'], perk_snack: ['零食离得远也能吃到，力气涨得快', 'Longer reach for snacks, more energy'],
    dash: ['冲刺', 'Dash'], jump: ['跳', 'Jump'], use: ['用道具', 'Use item'], pause: ['暂停', 'Pause'], sound: ['音效', 'Sounds'], music: ['音乐', 'Music'], buzz: ['震动', 'Vibration'], control: ['怎么转弯', 'Steering'], cTilt: ['倾斜手机', 'Tilt'], cTouch: ['手指拖动', 'Drag'], sense: ['倾斜灵敏度', 'Tilt sensitivity'], low: ['低', 'Low'], high: ['高', 'High'], picture: ['画面', 'Picture'], qAuto: ['自动', 'Auto'], q0: ['简单', 'Simple'], eco: ['省电', 'Save power'], ecoD: ['每秒 30 帧，手机更凉', '30 frames a second, a cooler phone'], q1: ['流畅', 'Smooth'], q2: ['精细', 'Fine'], q3: ['最好', 'Best'], lang: ['语言', 'Language'], teach: ['再看一遍教学', 'Show the lesson again'],
    save: ['换手机继续玩', 'Continue on another phone'], saveD: ['把这串字复制到新手机上，进度就回来了。', 'Copy this text to your other phone to bring your progress along.'], copy: ['复制', 'Copy'], copied: ['已复制', 'Copied'], paste: ['粘贴进度', 'Paste progress'], pasteD: ['把旧手机上的那串字粘在这里。这台手机上现在的进度会被换掉。', 'Paste the text from your old phone here. It replaces the progress on this phone.'], pasteGo: ['换成这份进度', 'Use this progress'], pasteBad: ['这串字不完整，再复制一次试试', 'That text is not complete. Please copy it again'], pasteOk: ['进度回来了', 'Your progress is back'],
    tiltT: ['倾斜手机来转弯', 'Tilt to steer'], tiltD: ['像端着一盘水那样拿着手机，往左歪就往左跑，往右歪就往右跑。', 'Hold the phone like a tray. Lean it left to run left, lean it right to run right.'], tiltLock: ['建议先锁定屏幕旋转，画面就不会突然转过去。', 'Lock the screen rotation first, so that the picture does not flip.'], tiltGo: ['允许并开始', 'Allow and start'], tiltAsk: ['手机会问一次能不能使用动作传感器，请点“允许”。', 'Your phone will ask once for motion access. Please tap Allow.'], tiltTouch: ['改用手指拖动', 'Drag with a finger instead'], tiltNo: ['没有收到倾斜的信号，已经换成手指拖动。', 'No tilt signal, so steering is now by dragging.'], tiltDenied: ['没有拿到动作传感器的权限，已经换成手指拖动。关掉这个页面再打开，可以重新选。', 'Motion access was not allowed, so steering is now by dragging. Close and reopen the page to choose again.'],
    t1: ['往左歪，往右歪', 'Lean left, lean right'], t1T: ['手指按住屏幕左右拖', 'Hold and drag left and right'], t1K: ['按 ← → 转弯', 'Press ← → to steer'], t2: ['点一下屏幕，跳过去', 'Tap anywhere to jump'], t2K: ['按空格跳过去', 'Press space to jump'], t3: ['吃零食，攒力气', 'Eat snacks to fill the ring'], t4: ['点右下角的圆钮，冲刺', 'Tap the round button to dash'], t4K: ['按 Shift 冲刺', 'Press Shift to dash'], t5: ['礼物盒里有道具', 'Gifts hold surprises'], t6: ['点左下角用掉它', 'Tap it to use it'], t6K: ['按 Z 用掉它', 'Press Z to use it'], t7: ['飞起来再点一下，翻个身', 'In the air, tap again for a trick'], tDone: ['学会了，跑起来吧', 'You have got it. Off you go'], skip: ['跳过', 'Skip'],
    coat: ['毛色', 'Coat'], hat: ['头上', 'Head'], neck: ['脖子', 'Neck'], backw: ['背上', 'Back'], face: ['眼镜', 'Glasses'], none: ['不戴', 'None'], buy: ['换来', 'Get it'], wearing: ['穿着呢', 'Wearing'], needMore: ['还差 {0} 个零食', '{0} more snacks to go'], bought: ['到手了', 'It is yours'], snacks: ['零食', 'Snacks'],
    meetHow: ['攒到 {0} 朵花结就来', 'Joins you at {0} rosettes'], rosettes: ['花结', 'Rosettes'],
    race: ['第 {0} 场', 'Race {0}'], laps: ['{0} 米', '{0} m'], far: ['跑了', 'Distance'], record: ['最远', 'Furthest'], hearts: ['心', 'Hearts'], time: ['用时', 'Time'], ghost: ['影子', 'Ghost'],
    takeIt: ['带它去跑', 'Run with it'], later: ['先不换', 'Maybe later'], start2: ['开始', 'Start'], place: ['去哪儿', 'Where'], oneMore: ['换个地方', 'Another place'], tryIt: ['先穿上看看', 'Try it on'], ghostNo: ['先正常跑一次，才有影子可追', 'Run it once and your ghost will be here'], dice: ['随便跑一场', 'Surprise me'], medalWay: ['前三名都有花结，第一名是金的', 'The top three win a rosette. First place gets gold'], sideways: ['竖着横着都能玩', 'Works upright and sideways'],
    room: ['一起跑', 'Run together'], openRoom: ['开个房间', 'Open a room'], joinRoom: ['进房间', 'Join a room'], code: ['房间号', 'Room code'], name: ['你的名字', 'Your name'], invite: ['复制邀请链接', 'Copy invite link'], waiting: ['等朋友进来', 'Waiting for friends'], start: ['开始', 'Start'], hostStarts: ['等房主开始', 'Waiting for the host to start'], fillBots: ['空位由电脑来跑', 'Add computer runners'], leave: ['离开房间', 'Leave room'], lost: ['连接断了', 'Connection lost'], full: ['房间满了', 'The room is full'], notFound: ['没找到这个房间', 'Room not found'], conn: ['正在连接', 'Connecting'], track: ['跑哪条路', 'Track'], ready: ['准备好了', 'Ready'], you: ['你', 'You'],
    inviteB: ['邀请朋友', 'Invite friends'], inviteD: ['把链接发给他们，点开就能进来', 'Send the link, one tap and they are in'], inviteT: ['来和我赛跑！房间号 {0}', 'Come and race me! Room code {0}'], inviteH: ['把这个链接发给朋友', 'Send this link to your friends'], copied2: ['链接复制好了，发给朋友吧', 'Link copied. Send it to your friends'], openD: ['最多 6 个人，每人用自己的手机', 'Up to 6 people, each on their own phone'], or: ['或者', 'or'], people: ['{0} 个人都到了', '{0} players are here'], running: ['他们正在跑，等这一场结束', 'They are racing. You are in the next one'], toRoom: ['回房间', 'Back to the room'], waitAll: ['等朋友们准备好', 'Waiting for your friends'], waitRun: ['等大家跑完', 'Waiting for everybody to finish'], pts: ['{0} 分', '{0} points'],
    left1: ['{0}离开了', '{0} has left'], came: ['{0}来了', '{0} is here'], again1: ['正在重新连接', 'Reconnecting'], noServer: ['连不上服务器，正在重试', 'No connection to the server, trying again'], noWay: ['两台手机之间连不通，换个网络再试试', 'The two phones cannot reach each other. Please try another network'], old: ['版本不一样，两边都刷新一下页面', 'Different versions. Please reload the page on both phones'], hostGone: ['房主离开了', 'The host has left'], loadErr2: ['没连上，再试一次', 'That did not work. Please try again'],
    loadT: ['正在梳毛', 'Brushing the fur'], loadW: ['正在铺路', 'Laying the road'], loadErr: ['网络断了一下，点这里再试', 'The connection dropped. Tap to try again'], noGl: ['这个浏览器画不出 3D 画面。请换新版的 Safari、Chrome 或 Edge 打开。', 'This browser cannot draw the 3D scene. Please open the page in a recent Safari, Chrome or Edge.'],
    farm: ['春天农场', 'Spring Farm'], beach: ['晴天海边', 'Sunny Beach'], snow: ['圣诞雪地', 'Snowy Christmas'], town: ['江南水乡', 'Water Town'], soon: ['快来了', 'Coming soon'], perkT: ['拿手本领', 'Good at'], num: ['号', 'No.'], petTip: ['摸摸它', 'Pet me'],
    w_strawhat: ['草帽', 'Straw hat'], w_santa: ['圣诞帽', 'Santa hat'], w_party: ['派对帽', 'Party hat'], w_wreath: ['花环', 'Flower wreath'], w_yuzu: ['柚子', 'Yuzu'], w_crownhat: ['小皇冠', 'Little crown'], w_bow: ['蝴蝶结', 'Bow'], w_scarf: ['围巾', 'Scarf'], w_bell: ['铃铛', 'Bell'], w_bandana: ['三角巾', 'Bandana'], w_shades: ['墨镜', 'Sunglasses'], w_pack: ['小书包', 'Backpack'], w_cape: ['披风', 'Cape'],
    /* ---- skills: name, what it does, in one line each */
    skill: ['技能', 'Skill'], skills: ['拿手技能', 'Special skills'], skillsD: ['每种动物都有自己的技能。跑一会儿就会攒满，吃零食、擦身而过、空中转身会攒得更快。攒满后点右边的爪印钮。', 'Every animal has a skill of its own. It charges as you run, faster with snacks, close calls and tricks. When it is full, tap the paw button on the right.'],
    sk_wallow: ['泥坑打滚', 'Mud roll'], skD_wallow: ['跑得更快，还在身后留下泥坑', 'Runs faster and leaves mud behind'], sk_gale: ['疾风', 'Gale'], skD_gale: ['一阵猛跑，每超过一个对手就再多跑一会儿', 'A burst of speed that lasts longer with every runner passed'], sk_lane: ['加速带', 'Speed lane'], skD_lane: ['在前面铺四块加速板', 'Lays four speed pads on the road ahead'], sk_lives: ['九条命', 'Nine lives'], skD_lives: ['八秒内撞到什么都不会摔，还会往前冲', 'For eight seconds every crash turns into a leap forward'], sk_moon: ['月亮跳', 'Moon jump'], skD_moon: ['跳得很高很远，空中的零食都会飞过来', 'A huge jump that pulls in every snack on the way'], sk_fleece: ['羊毛盾', 'Fluffy shield'], skD_fleece: ['羊毛一下子变大，谁碰到谁弹开', 'The wool puffs up and everybody bounces off'], sk_steam: ['泡温泉', 'Hot spring'], skD_steam: ['自己力气全满，身边的对手热得变慢', 'Full energy for you, and the runners near you get sleepy and slow'], sk_boo: ['举手吓人', 'Boo'], skD_boo: ['站起来吓一跳，前面的对手会丢掉道具', 'Stands up and scares the runners ahead, who drop their items'],
    sk_steal: ['顺手牵羊', 'Sly paws'], skD_steal: ['拿走身边对手的道具，再加速溜走', 'Takes an item from a runner nearby and slips away'], sk_glide: ['拍翅滑翔', 'Flutter'], skD_glide: ['飞在路面上，下面的东西都碰不到', 'Flies above the road and everything on it'], sk_spikes: ['刺球', 'Spiky ball'], skD_spikes: ['缩成一个球往前滚，谁碰到谁打转', 'Rolls up into a ball. Whoever touches it spins'], sk_rollup: ['滚滚', 'Roly-poly'], skD_rollup: ['滚着往前冲，路障和对手都会被撞开', 'Rolls ahead and knocks everything away'], sk_surf: ['肚皮冲浪', 'Belly surf'], skD_surf: ['趴下来滑着跑，在水上和冰上更快', 'Slides on the belly, even faster on water and ice'], sk_icepath: ['冰道', 'Ice path'], skD_icepath: ['趴着滑行，身后留下一条冰道', 'Slides ahead and leaves a path of ice behind'], sk_leaps: ['连环跳', 'Leaps'], skD_leaps: ['五秒内可以在空中一直接着跳', 'For five seconds you can jump again and again in the air'], sk_roar: ['虎啸', 'Tiny roar'], skD_roar: ['大吼一声，前面的路障和对手都被震开', 'One roar clears the road and pushes the runners ahead aside'],
    mSkill: ['技能攒满了', 'Skill ready'], mSafe: ['挡住了', 'Blocked'], mCat: ['稳稳落地', 'Landed on its feet'], mSteam: ['好热，跑不动', 'So warm, so slow'], mBoo: ['吓一跳', 'Boo'], mRob: ['道具被拿走了', 'Your item is gone'], mMirror: ['照回去了', 'Reflected'], mRain: ['下雨了，碰一下对手就能送走', 'Rain cloud. Touch a runner to pass it on'], mPelt: ['被打中了', 'Hit'], mFloat: ['拍着翅膀过去了', 'Fluttered across'], mCoin: ['爪印金币 {0}/3', 'Paw coin {0}/3'], mCannon: ['发射', 'Blast off'], mHoop: ['钻圈', 'Through the hoop'], mCrown: ['皇冠是你的', 'You have the crown'], mCrownOff: ['皇冠掉了', 'The crown is loose'], mCrownBy: ['{0}拿到了皇冠', '{0} has the crown'], mOut: ['出局', 'Out'], mOutBy: ['{0}出局', '{0} is out'], mGot: ['被追上了', 'Caught'], mLastOut: ['最后一名马上出局', 'Last place goes out soon'], mTask: ['任务完成', 'Task done'],
    item_magnet: ['磁铁', 'Magnet'], item_rocket: ['火箭', 'Rocket'], item_mirror: ['镜子', 'Mirror'], item_fake: ['假礼物', 'Fake gift'], item_cloud: ['雨云', 'Rain cloud'], item_blocks: ['积木墙', 'Toy bricks'], item_peas: ['豌豆枪', 'Pea shooter'], item_frisbee: ['飞盘', 'Frisbee'],
    itemD_magnet: ['路上的零食都会飞过来', 'Every snack on the road flies to you'], itemD_rocket: ['骑着火箭飞过所有东西', 'Ride over everything'], itemD_mirror: ['谁用道具打你，就打回谁身上', 'Sends the next trick back to whoever played it'], itemD_fake: ['看起来像礼物盒，谁碰谁打转', 'Looks like a gift box. Whoever takes it spins'], itemD_cloud: ['在第一名头上下雨，路变滑', 'Rains on the leader and makes the road slippery'], itemD_blocks: ['在身后砌一道墙', 'Builds a wall behind you'], itemD_peas: ['连着打出五颗豌豆', 'Five quick shots at the runners ahead'], itemD_frisbee: ['飞出去再飞回来，接住还能再扔', 'Flies out and comes back. Catch it to throw it again'],
    perk_luck: ['更容易拿到厉害的道具', 'Better luck with gifts'], perk_float: ['下落很慢，掉进水沟前会自己飞起来', 'Falls slowly and flutters over gaps'], perk_spike: ['套绳和换位帽对它没用', 'No rope and no swap hat can get it'], perk_tough: ['撞到东西也不太减速', 'Hardly slowed by a crash'], perk_swim: ['水里跑得更快', 'Faster through water'], perk_skate: ['冰上跑得更快，也不打滑', 'Faster on ice and never slips'], perk_air: ['落地后会快一下', 'A push forward after every landing'], perk_draft: ['跟在别人身后，提速更多', 'More speed from running behind others'],
    lv3: ['闪电', 'Lightning'], lv4: ['传说', 'Legend'], speed: ['整场跑多快', 'Speed of the race'], sp0: ['悠闲', 'Easy'], sp1: ['标准', 'Normal'], sp2: ['快', 'Fast'], sp3: ['极速', 'Turbo'],
    modes: ['花样玩法', 'More modes'], mode_: ['普通赛跑', 'Plain race'], mode_out: ['淘汰赛', 'Knockout'], mode_crown: ['抢皇冠', 'Crown chase'], mode_snack: ['零食大赛', 'Snack contest'], mode_chase: ['大南瓜追逐', 'Giant pumpkin'], mode_endless: ['一直跑', 'Endless run'],
    modeD_: ['先到终点的赢', 'First over the line wins'], modeD_out: ['每隔一会儿，最后一名出局', 'Every few seconds, last place is out'], modeD_crown: ['戴皇冠最久的赢，碰一下就能抢走', 'Wear the crown longest. A touch takes it'], modeD_snack: ['吃到零食最多的赢', 'Whoever eats the most snacks wins'], modeD_chase: ['后面有个大南瓜，别被追上', 'A giant pumpkin is right behind you'], modeD_endless: ['三颗心，看能跑多远', 'Three hearts, how far can you go?'],
    mixer: ['加点花样', 'Mix it up'], mixerD: ['可以开一个，也可以开好几个', 'Turn on one, or several'], sw_mirror: ['左右翻转', 'Mirrored track'], sw_party: ['道具不停', 'Items all the time'], sw_power: ['技能不停', 'Skills all the time'], sw_moon: ['月球重力', 'Moon gravity'], sw_slick: ['满地结冰', 'Ice everywhere'], sw_giant: ['忽大忽小', 'Sudden giants'], sw_fog: ['大雾', 'Thick fog'], sw_plain: ['只比跑步', 'Running only'],
    swD_mirror: ['路的左右反过来', 'Left becomes right'], swD_party: ['每隔几秒自动给一个道具', 'A free item every few seconds'], swD_power: ['技能很快就攒满', 'Skills charge very quickly'], swD_moon: ['跳得更高，落得更慢', 'Higher jumps, slower landings'], swD_slick: ['整条路都有点滑', 'The whole road is slippery'], swD_giant: ['大家会突然变大', 'Runners suddenly grow'], swD_fog: ['只能看清前面一小段路', 'You only see a short way ahead'], swD_plain: ['没有道具，没有技能', 'No items and no skills'],
    anyPlace: ['都可以', 'Any place'], left: ['还剩 {0} 个', '{0} left'], outIn: ['{0} 秒后淘汰一个', 'Next out in {0}'], held: ['{0} 秒', '{0} s'], gapM: ['南瓜还差 {0} 米', 'Pumpkin {0} m behind'], outOrder: ['出局', 'Out'], snacksN: ['{0} 个', '{0}'], special: ['游乐场赛道', 'Fairground track'], specialL: ['先跑完这个杯赛的第 2 条路', 'Finish track 2 of this cup first'],
    today: ['每日挑战', 'Daily challenge'], todayD: ['每天换一场，大家跑的都一样', 'A new race every day, the same for everybody'], todayGo: ['去挑战', 'Take it on'], todayDone: ['今天的奖励拿到了', 'Today is done'], todayWin: ['跑进前三名，得 {0} 个零食', 'Top three wins {0} snacks'], streak: ['连续 {0} 天', '{0} days in a row'], tasks: ['小任务', 'Tasks'], tasksD: ['做完一个，马上换一个新的', 'Finish one and a new one takes its place'], tasksT: ['今天做什么', 'To do'],
    tk_snack: ['吃到 {0} 个零食', 'Eat {0} snacks'], tk_trick: ['空中转身 {0} 次', 'Land {0} tricks'], tk_skill: ['用 {0} 次技能', 'Use your skill {0} times'], tk_near: ['擦身而过 {0} 次', '{0} close calls'], tk_win: ['拿 {0} 次第一名', 'Races won: {0}'], tk_top: ['跑进前三名 {0} 次', 'Finish in the top three {0} times'], tk_hit: ['用道具打中对手 {0} 次', 'Hit {0} runners with items'], tk_dash: ['冲刺 {0} 次', 'Dash {0} times'], tk_coin: ['找到 {0} 枚爪印金币', 'Find {0} paw coins'], tk_clean: ['一次不摔跑完 {0} 场', 'Races without a fall: {0}'], tk_out: ['跑 {0} 场淘汰赛', 'Knockout races: {0}'], tk_crown: ['戴皇冠满 {0} 秒', 'Wear the crown for {0} seconds'], tk_fast: ['用快或极速跑完 {0} 场', 'Races on Fast or Turbo: {0}'], tk_kinds: ['换 {0} 种动物来跑', 'Run with {0} different animals'], tk_hoop: ['钻 {0} 个圈', 'Jump through {0} hoops'], tk_far: ['被大南瓜追着跑 {0} 米', 'Run {0} m from the giant pumpkin'], tk_mix: ['加着花样跑 {0} 场', 'Run {0} races with something mixed in'],
    bond: ['亲密度', 'Friendship'], bondUp: ['和{0}更亲了', '{0} likes you even more'], bond2: ['送你 80 个零食', 'A gift of 80 snacks'], bond3: ['第二套专属装扮开放了', 'Its second outfit is now open'], bond4: ['一开跑，技能就攒了大半', 'Its skill starts more than half full'], bond5: ['送你 300 个零食', 'A gift of 300 snacks'], bondNeed: ['亲密度到 {0} 级开放', 'Opens at friendship {0}'], bondD: ['多带它跑，亲密度就会涨', 'Run together to become closer'],
    own: ['专属', 'Its own'], shared: ['通用', 'Shared'], trail: ['脚印', 'Trail'], tr_hearts: ['爱心', 'Hearts'], tr_stars: ['星星', 'Stars'], tr_petals: ['花瓣', 'Petals'], tr_bubbles: ['泡泡', 'Bubbles'], tr_leaves: ['红叶', 'Maple leaves'], tr_snow: ['雪花', 'Snow'], tr_notes: ['音符', 'Notes'], tr_rainbow: ['彩虹', 'Rainbow'], coinNeed: ['爪印金币到 {0} 枚就能用', 'Opens with {0} paw coins'], coins: ['爪印金币', 'Paw coins'], coinsD: ['每条路上藏着 3 枚', '3 are hidden on every track'], setFull: ['整套穿齐了', 'The full outfit'],
    guide: ['图鉴', 'Guide'], startTip: ['“跑”字出来时点屏幕，起步更快', 'Tap just as Go appears for a faster start'], startTipK: ['“跑”字出来时按空格，起步更快', 'Press space just as Go appears for a faster start'],
    t8: ['点右边的爪印钮，用技能', 'Tap the paw button to use the skill'], t8K: ['按 C 用技能', 'Press C to use the skill'], forest: ['红叶森林', 'Maple Forest'],
    /* ---- speed: gears, bends, gates, surprises */
    gear: ['{0} 档', 'Gear {0}'], mGearTop: ['最高档', 'Top gear'], mDrift1: ['漂移加速', 'Drift boost'], mDrift2: ['大漂移', 'Big drift'], mGate: ['过门加速', 'Gate boost'], mGateNo: ['还差 {0} km/h', '{0} km/h short'], mOver: ['超过一个', 'Passed one'], mFlip: ['后来居上', 'Comeback'], mTail: ['尾巴甩开了', 'Tail swipe'],
    tDrift: ['往弯道里歪，出弯就加速', 'Lean into the bend for a boost out of it'], tGate: ['跑够牌子上的速度，过门就加速', 'Reach the speed on the sign for a boost'], tGear: ['不摔倒就会一直升档', 'Stay on your feet to shift up'],
    hap_wind: ['顺风', 'Tailwind'], hapD_wind: ['大家都跑得更快', 'Everybody runs faster'], hap_treats: ['零食雨', 'Snack rain'], hapD_treats: ['大家的冲刺能量一直涨', 'Dash energy fills up by itself'], hap_strays: ['南瓜滚来了', 'Loose pumpkins'], hapD_strays: ['从前面滚过来，快躲开', 'They roll towards you, so dodge'], hap_moon: ['月球时间', 'Moon time'], hapD_moon: ['跳得更高，落得更慢', 'Higher jumps, slower landings'], hap_gifts: ['人人有礼', 'Gifts for all'], hapD_gifts: ['每人得到一个道具', 'Everybody gets an item'], hap_rush: ['全速时间', 'Full speed'], hapD_rush: ['升两档，撞了也不掉档', 'Two gears up, and no gear is lost'], hap_flip: ['后来居上', 'Comeback'], hapD_flip: ['后一半的动物一起加速', 'The back half gets a boost'],
    pace: ['速度', 'Speed'], paceD: ['比赛里的速度会变。用好下面这些，就能越跑越快。', 'Speed changes all through a race. These are the ways to go faster.'], haps: ['突发事件', 'Surprises'], hapsD: ['每场会来两三个，开始前会先提醒。', 'Two or three come in every race, with a warning first.'],
    p_gear: ['五个档位', 'Five gears'], pD_gear: ['不摔倒就会升档，撞到东西会掉档', 'You shift up while you stay on your feet and down when you crash'], p_drift: ['漂移加速', 'Drift boost'], pD_drift: ['往弯里歪，脚下冒蓝光或橙光后回正，就会加速', 'Lean into a bend until blue or orange sparks show, then straighten up'], p_hill: ['上坡和下坡', 'Hills'], pD_hill: ['上坡会慢，下坡会快，快的劲头能保持一会儿', 'Slower uphill, faster downhill, and the rush lasts a while'], p_gate: ['测速门', 'Speed gates'], pD_gate: ['速度够了，过门会加速、升一档、攒一格能量', 'Fast enough means a boost, a gear and a bar of energy'], p_over: ['超车', 'Overtaking'], pD_over: ['每超过一个对手，都会快一小会儿', 'Every runner you pass gives you a short boost'], p_last: ['最后冲刺', 'Final sprint'], pD_last: ['最后一段路大家都更快，能量自己会涨', 'Everybody is faster near the line and energy fills by itself'],
    sk_chomp: ['大嘴巴', 'Big bite'], skD_chomp: ['一口吞掉前面的路障，还会跑得更快', 'Swallows whatever is in the way and speeds up'], perk_tail: ['尾巴能甩开贴在身后的对手', 'Its tail swipes away whoever is too close behind'],
    /* ---- the straight track */
    flat: ['平面跑道', 'Straight track'], flatS2: ['平面版', 'Flat'], topV: ['最快', 'Top speed'], flatS: ['一条直道，越跑越快', 'One straight lane, faster and faster'], flatD: ['平面画面。左右倾斜手机躲开障碍，点一下跳起来。', 'Flat pictures. Tilt left and right to dodge, tap to jump.'], fRoll: ['滚着走', 'Roll'], fRun: ['跑着走', 'Run'], fLook: ['怎么走', 'How to move'], fSpeed: ['起步速度', 'Starting speed'], fsp0: ['慢', 'Slow'], fsp1: ['标准', 'Normal'], fsp2: ['快', 'Fast'], fBest: ['最远 {0} 米', 'Best {0} m'], fTip: ['左右倾斜，躲开障碍', 'Tilt left and right to dodge'], fTipT: ['手指左右拖，躲开障碍', 'Drag left and right to dodge'], fTipK: ['按 ← → 躲开障碍，空格跳', '← → to dodge, space to jump'], fTip2: ['点一下，跳起来', 'Tap to jump'], fStar: ['冲！什么都撞得开', 'Go! Nothing can stop you'], fShield: ['护盾', 'Shield'], fMagnet: ['磁铁', 'Magnet'], fSlow: ['慢下来', 'Slow down'], fTiny: ['变小', 'Tiny'], fHeart: ['多一颗心', 'One more heart'], fX2: ['零食双倍', 'Double snacks'], fNew: ['新纪录', 'New record'], fOver: ['跑了 {0} 米', '{0} m'], fTop: ['最快 {0} km/h', 'Top speed {0} km/h'], fAgain: ['再来一次', 'Again'], fNear: ['擦身而过', 'Close call'], fZone: ['第 {0} 段', 'Part {0}'],
    fz0: ['青草地', 'Meadow'], fz1: ['糖果街', 'Candy Street'], fz2: ['海底', 'Sea Floor'], fz3: ['沙漠', 'Desert'], fz4: ['夜晚的城市', 'City at Night'], fz5: ['星空', 'Outer Space'],
  };
  const rd = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  let lang = rd('mh_lang'); if (lang !== 'zh' && lang !== 'en') lang = /^zh/i.test(navigator.language || '') ? 'zh' : 'en';
  const T = TT.T = (k, ...a) => { const w = D[k] || (k.startsWith('w_') ? TT.WEARNAME[k.slice(2)] : null); let s = w ? w[lang === 'zh' ? 0 : 1] : k; if (a.length) s = s.replace(/\{(\d)\}/g, (m, i) => a[+i]); return s; };
  T.lang = () => lang; T.zh = () => lang === 'zh'; T.set = l => { lang = l; try { localStorage.setItem('mh_lang', JSON.stringify(l)); } catch (e) {} T.mark(); }; T.mark = () => { document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'; document.title = T('title'); }; T.of = o => o ? (lang === 'zh' ? o.zh : o.en) : ''; T.nick = k => { const A = TT.ANIMALS[k]; return lang === 'zh' ? A.nzh : A.nen; }; T.D = D; T.mark();
  /* minutes:seconds.hundredths */
  T.time = s => { s = Math.max(0, s); const m = Math.floor(s / 60), q = s - m * 60; return m + ':' + (q < 10 ? '0' : '') + q.toFixed(2); };
})();
/* ==== src/app/02-store.js ==== */
/* What is remembered between visits: animals, coats, clothes, results, settings. Everything sits in one entry, with a copy of it as text for another phone. */
(function () {
  'use strict';
  const KEY = 'mh_tl_save', FREE = ['pig', 'shiba', 'corgi', 'cat', 'croc'];
  /* what brings the others: rosettes won */
  TT.FRIENDS = { bunny: 3, fox: 5, lamb: 7, duckling: 9, redpanda: 12, hedgehog: 15, capybara: 18, panda: 21, otter: 25, penguin: 29, deer: 33, tiger: 38 };
  TT.COATP = { a: 0, b: 120, c: 200 };
  const fresh = () => ({ v: 1, animal: 'pig', coat: {}, wear: {}, own: {}, snacks: 0, medals: {}, best: {}, far: {}, level: 1, met: {}, itm: {}, taught: 0, speed: 1, sw: {}, mode: '', paws: {}, bond: {}, trail: '', tasks: [], day: { d: '', done: 0, n: 0 }, sks: {}, flat: { look: 'roll', sp: 1, best: {} }, races: 0, last: '', opts: { ctl: '', sense: 1, sfx: .9, music: .6, buzz: 1, q: -1, eco: 0 } });
  /* what was stored, or came as a code, in the shape that is expected: anything of the wrong kind is left out */
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k); TT.SWITCHES = ['party', 'power', 'moon', 'giant', 'slick', 'mirror', 'fog', 'plain']; TT.MODES = ['', 'out', 'crown', 'snack', 'chase', 'endless'];
  /* small tasks: how many (easier and harder), snacks for doing it */
  TT.TASKS = { snack: [[60, 40], [120, 70]], trick: [[4, 40], [8, 70]], skill: [[4, 40], [9, 70]], near: [[6, 40], [14, 70]], win: [[1, 50], [3, 100]], top: [[2, 40], [5, 80]], hit: [[3, 50], [8, 90]], dash: [[8, 40], [20, 70]], coin: [[2, 60], [4, 100]], clean: [[1, 60], [2, 100]], out: [[1, 50], [2, 80]], crown: [[20, 60], [45, 100]], fast: [[1, 50], [3, 90]], kinds: [[2, 50], [4, 90]], hoop: [[4, 50], [9, 80]], far: [[500, 60], [900, 100]], mix: [[1, 50], [3, 80]] };
  const clean = o => {
    const F = fresh(), num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, fit = (v, ok) => { const q = {}; v = obj(v); for (const k in v) if (ok(v[k], k)) q[k] = v[k]; return q; }, n = v => typeof v === 'number' && isFinite(v) && v >= 0;
    const S = Object.assign(F, o), D = fresh(); S.animal = TT.ANIMALS[S.animal] ? S.animal : D.animal; S.coat = fit(S.coat, (v, k) => TT.ANIMALS[k] && v in TT.COATP); S.wear = fit(S.wear, (v, k) => TT.ANIMALS[k] && v && typeof v === 'object'); for (const k in S.wear) S.wear[k] = fit(S.wear[k], (v, p) => TT.wearFor(k, v) && TT.WEAR[v][0] === p); S.own = fit(S.own, () => true); S.snacks = Math.floor(num(S.snacks, 0, 0, 1e7)); S.medals = fit(S.medals, v => v === 1 || v === 2 || v === 3); S.best = fit(S.best, n); S.far = fit(S.far, n); S.level = Math.round(num(S.level, 1, 0, 4)); S.speed = Math.round(num(S.speed, 1, 0, 3)); S.sw = fit(S.sw, (v, k) => v && TT.SWITCHES.includes(k)); S.mode = TT.MODES.includes(S.mode) ? S.mode : ''; S.paws = fit(S.paws, (v, k) => Number.isInteger(v) && v > 0 && v < 8 && !!TT.track(k)); S.bond = fit(S.bond, (v, k) => n(v) && TT.ANIMALS[k]); S.sks = fit(S.sks, n); { const f = obj(S.flat); S.flat = { look: f.look === 'run' ? 'run' : 'roll', sp: Math.round(num(f.sp, 1, 0, 2)), best: fit(f.best, (v, k) => n(v) && /^[012]$/.test(k)) }; } S.trail = own(TT.TRAILS, S.trail) ? S.trail : ''; S.tasks = (Array.isArray(S.tasks) ? S.tasks : []).filter(t => t && TT.TASKS[t.k] && n(t.n) && n(t.to) && n(t.r)).slice(0, 3); S.day = obj(S.day); S.day = { d: typeof S.day.d === 'string' ? S.day.d.slice(0, 10) : '', done: S.day.done ? 1 : 0, n: Math.floor(num(S.day.n, 0, 0, 1e5)) }; S.met = fit(S.met, () => true); S.itm = fit(S.itm, (v, k) => n(v) && TT.ITEMS.includes(k)); S.races = num(S.races, 0, 0, 1e9); S.last = typeof S.last === 'string' ? S.last.slice(0, 20) : '';
    const q = Object.assign(D.opts, obj(o.opts)); q.ctl = q.ctl === 'tilt' || q.ctl === 'touch' ? q.ctl : ''; q.sense = num(q.sense, 1, .6, 1.6); q.sfx = num(q.sfx, .9, 0, 1); q.music = num(q.music, .6, 0, 1); q.q = Math.round(num(q.q, -1, -1, 3)); q.eco = q.eco ? 1 : 0; S.opts = q; return S;
  };
  let S = fresh(); try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v) S = clean(o); } catch (e) {}
  let tm = 0; const St = TT.Store = {
    get s() { return S; }, save() { clearTimeout(tm); tm = setTimeout(St.now, 60); }, now() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} },
    ghost(id, v) { const k = 'mh_tl_ghost_' + id; try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; },
    /* rosettes: 3 for a first place, 2 for a second, 1 for a third, for each track on each level the best one counts */
    medal(track, lv) { return S.medals[track + ':' + lv] || 0; }, bestMedal(track) { return Math.max(0, 1, 2) && [0, 1, 2, 3, 4].reduce((a, l) => Math.max(a, St.medal(track, l)), 0); },
    rosettes() { let n = 0; for (const k in S.medals) n += S.medals[k]; return n; },
    has(kind) { return FREE.includes(kind) || St.rosettes() >= TT.FRIENDS[kind] || !!TT.cheat; }, coat(kind) { return S.coat[kind] || 'a'; }, wear(kind) { return S.wear[kind] || (S.wear[kind] = {}); }, owns(k) { return !!S.own[k] || !!TT.cheat; },
    /* a track is open when the one before it in its cup has been finished in the top three (on any level); the first of every cup is open. The fairground track opens after the second one */
    open(id) { const t = TT.track(id), L = TT.TRACKS.filter(q => q.world === t.world && !q.sp), i = t.sp ? 2 : L.indexOf(t); return i === 0 || St.bestMedal(L[i - 1].id) > 0 || !!TT.cheat; },
    /* the best time of a track at a speed */
    bk(id, sp) { return sp === undefined || sp === 1 ? id : id + '@' + sp; },
    paws(id) { let n = 0; if (id) { for (let v = S.paws[id] || 0; v; v &= v - 1) n++; return n; } for (const k in S.paws) n += St.paws(k); return n; },
    bond(k) { const v = S.bond[k] || 0; let l = 0; for (const b of TT.BOND) if (v >= b) l++; return l; }, trail(t) { return !!TT.cheat || !t || St.paws() >= TT.TRAILS[t]; },
    /* may a piece be bought: the second set of an animal waits for some friendship */
    canWear(kind, w) { const q = TT.WEAR[w]; return !q[2] || TT.SETS[kind][0][0] === q[3] || St.bond(kind) >= 3 || !!TT.cheat; },
    cup(cup, lv) { const L = TT.TRACKS.filter(t => t.world === cup && !t.sp).map(t => St.medal(t.id, lv)); return L.every(x => x > 0) ? Math.min(...L) : 0; },
    code() { const s = unescape(encodeURIComponent(JSON.stringify(S))); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 'TAILS-' + btoa(s).replace(/=+$/, '') + '-' + h.toString(36); },
    load(t) { const m = /TAILS-([A-Za-z0-9+/]+)-([a-z0-9]+)/.exec(String(t).replace(/\s+/g, '')); if (!m) return false; try { const s = atob(m[1]); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; if (h.toString(36) !== m[2]) return false; const o = JSON.parse(decodeURIComponent(escape(s))); if (!o.v) return false; const ctl = S.opts.ctl; S = clean(o); S.opts.ctl = ctl; St.now(); return true; } catch (e) { return false; } },
  };
  addEventListener('pagehide', () => St.now()); document.addEventListener('visibilitychange', () => { if (document.hidden) St.now(); });
})();
/* ==== src/app/03-logo.js ==== */
/* The two logos, drawn by dev/logo.py from the letters of Smiley Sans (SIL Open Font License). */
TT.LOGO = { zh: '<svg viewBox="0 0 442 184" aria-hidden="true"><defs><linearGradient id="lgA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset=".55" stop-color="#fff0c9"/><stop offset="1" stop-color="#ffd778"/></linearGradient><path id="lgP" d="M82.4 152.2 74.8 147.7Q77.4 142.1 79.6 135.6Q81.9 129.2 83.5 121.4Q81.5 115 79.7 108.4Q77.9 101.7 76.7 95.2L72 92.5Q72.8 89.5 73.6 85.8L46.2 89.1L46 80.5L50.3 79.9L50.1 67.1L46 67.6L45.8 58.9L50.1 58.4L49.8 46.1L57.7 45.2L57.9 57.4L62.8 56.8L62.6 44.6L70.5 43.6L70.7 55.9L74.1 55.5L74.2 64.1L70.8 64.6L71 77.4L75.1 76.9Q76.2 69.2 76.7 60.5Q77.2 51.9 77.5 43.5L85.8 43.2Q85.7 47 85.5 51.1Q85.4 55.1 85.1 59.2L96.9 57.7L97.2 67.5L95.4 67.7Q95.9 83.6 94.9 97.1Q93.8 110.7 91.6 122.1Q93.9 129 96.6 134.7Q99.2 140.5 102 145L95.3 150.6Q91.9 143.9 88.5 135.2Q87.1 139.8 85.6 144.1Q84.1 148.3 82.4 152.2ZM23.4 143.8 29.9 142.5Q30.4 145.8 30.9 147Q31.3 148.3 31.7 148.2Q33 148.1 32.8 143L32.4 116.1Q29.1 117.6 25.4 119.2L23.2 110.1Q25.6 109.1 27.8 108.1Q30.1 107 32.3 105.9L31.9 80.7L25.5 81.5L25.3 72.2L31.8 71.4L31.5 48.7L40.3 47.6L40.7 70.3L45.8 69.6L45.9 79L40.8 79.6L41.2 101Q43.5 99.5 45.8 98L48.2 104.6L48 93.8L64.6 91.7Q68.4 91.2 70.4 93.1Q72.4 94.9 72.4 98.8L73 142.4Q73 144.2 72.6 146.7Q72.3 149.2 70.7 151.3Q69 153.3 65.3 153.8Q62.8 154.1 60.7 153Q58.6 151.8 57.1 148.5L57.1 154.5L49 155.5L48.2 106.9Q44.9 109.3 41.3 111.4L41.8 143Q42 150.6 39.2 153.8Q36.4 157 32.9 157.3Q29.6 157.5 27.1 154.6Q24.5 151.7 23.4 143.8ZM58.2 79 63.1 78.4 62.9 65.5 58 66.1ZM82.7 82.9Q83.4 88.6 84.4 93.9Q85.4 99.1 86.5 104Q87.3 96.5 87.7 87.7Q88 78.9 87.7 68.7L84.4 69.1Q84.1 72.6 83.7 76.1Q83.2 79.6 82.7 82.9ZM56.3 109.4 64.5 108.4 64.4 100.1 56.2 101.1ZM56.6 124.5 64.8 123.5 64.7 116.3 56.5 117.3ZM61.5 141.3Q62 143.4 62.6 144.7Q63.3 145.9 63.9 145.8Q64.8 145.7 65 144.5Q65.2 143.3 65.1 141.6L65 131.4L56.8 132.4L56.9 143ZM143.4 95.1Q150 85.7 154.7 74.4Q159.5 63.2 162.2 52.8L170.8 54.7Q169.4 60.6 167.2 66.7L183.3 67.9Q187.3 68.1 189.1 70.3Q190.9 72.5 189.9 76.7Q188.4 82.8 185.6 89.4Q182.8 96.1 179.6 101.4L172.2 97.7Q177.3 89.2 181.1 76.8L163.8 75.6Q161.2 82 157.8 88.2Q154.5 94.5 150.5 100.2ZM134.6 132.7Q134 129.6 133.3 126.3Q132.7 123.1 132 119.8Q124.9 133.3 115.4 143.8L109.2 137.7Q115.4 130.7 120.2 122.9Q125.1 115.1 128.9 106.4Q127.4 99.8 125.7 93.3Q123.9 86.7 122 80.5L129.9 78.1Q130.9 81.8 131.9 85.7Q132.9 89.6 133.9 93.5Q135.9 87.6 137.5 81.3Q139.1 75.1 140.6 68.4L125.1 67.3L126.7 58.3L142.7 59.4Q147 59.7 148.5 62.3Q150.1 64.9 149.3 68.6Q147 79.7 144 89.5Q141.1 99.3 137.5 107.9Q138.9 113.6 140.1 119.3Q141.4 125 142.4 130.4ZM136.7 152.2 130.8 144.7Q136.6 139.9 141.5 134.7Q146.5 129.5 150.4 123.3Q154.3 117.1 157.1 109.3Q159.9 101.5 161.4 91.2L162.6 83.2L171 83.8L169.9 92.1Q169.2 97.2 168.1 101.8Q168.3 111.7 170 119.7Q171.7 127.6 174.8 134.6Q178 141.5 182.5 148.4L175.1 153.9Q169.8 145.3 166.5 137.2Q163.2 129.1 162 120.4Q157.6 130 151.2 137.7Q144.9 145.3 136.7 152.2ZM209.9 152.8 200.1 153.5 204.3 38.7 214 38 213 66.5Q215.9 68.3 218.8 70.1Q221.7 72 224.4 73.9L220.3 82.1Q216.8 79.4 212.6 76.8ZM220.1 153 211.9 146.6Q220.2 137.4 225.3 126.3Q230.4 115.3 233 102.2L216 103.4L216.5 93.2L234.5 91.9Q235.3 84.8 235.6 76.8L236 64.1L221.7 65.1L222.2 54.8L236.2 53.8L236.8 36.4L247 35.7L246.6 53.1L256.6 52.4Q261 52.1 263.5 54.3Q266 56.5 265.8 60.9L265 89.8L271.2 89.3L270.9 99.5L250.3 101Q252.4 113.6 258.2 123.9Q263.9 134.2 272.5 142.2L265.4 150Q256.7 141.9 250.8 131.8Q244.8 121.6 242.2 109Q239.2 122.3 233.8 133.5Q228.4 144.6 220.1 153ZM195.8 103.6 187.7 101.6Q190.4 91.9 192 81.6Q193.5 71.4 194.1 63L202.1 63.8Q201.3 72.4 199.9 82.8Q198.5 93.2 195.8 103.6ZM245.9 76.4Q245.8 84.1 245.1 91.2L255.2 90.5L256.1 62.7L246.3 63.4ZM282.5 156 280.5 146.2Q283.1 145.7 285.4 145.3L293.5 94.2L301.8 94.6L294 143.4Q296.3 143.1 298.4 142.5L308.1 81.4L297.1 80.8L303.4 42.3L321.2 43.2Q326.1 43.5 327.7 46Q329.3 48.5 328.7 52.3L325.1 74.2Q331.4 66.3 336 57.9Q340.5 49.5 343.8 40.2L353.7 43Q352 48.3 349.5 53.7L370.6 54.8Q375.4 55 377.7 57.9Q380.1 60.7 379.2 65.6L370.8 117.9Q369.2 128 364.6 131.3Q359.9 134.6 351.2 134.1L348 134L348.5 123.4L352.7 123.6Q356.6 123.8 358.1 122.3Q359.6 120.7 360.3 116.5L368.6 64.9L344.5 63.7Q341.6 69 338.2 73.9L350 74.5Q355.4 74.8 357.4 77.4Q359.4 80.1 358.7 84.8L353.5 117L335.1 116L332.6 131.6Q331.3 139.6 332.2 144.2Q333.2 148.7 336.1 150.7Q339.1 152.6 343.8 152.9Q352 153.3 356.5 149.9Q361.1 146.4 362.8 138.3L373.6 139.8Q370.6 153.7 362.3 159.1Q354 164.5 342 163.9Q330.7 163.3 325.2 156Q319.7 148.8 322.2 133L330.7 79.9L324.9 75.6L323.8 82.2L317.7 81.9L314.1 104L322.1 104.4L320.5 114.7L312.5 114.3L308.5 139.7Q312.4 138.5 315.9 137.2L318.9 146.8Q310.1 149.9 301.1 152.1Q292 154.4 282.5 156ZM308.3 71.9 315.6 72.3 318.8 52.6 311.4 52.2ZM336.8 106.2 345.4 106.7 349 84.2 340.4 83.7Z"/></defs><g stroke-linejoin="round" stroke-linecap="round"><g transform="translate(40 48) rotate(-24) scale(1.0)"><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#3a2618" stroke="#3a2618" stroke-width="12"/><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#e98a2c"/><path d="M-7 8C-7-6-3-15 1-19C6-15 9-5 9 8Z" fill="#f0a79a"/></g><g transform="translate(82 41) rotate(6) scale(1.0)"><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#3a2618" stroke="#3a2618" stroke-width="12"/><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#e98a2c"/><path d="M-7 8C-7-6-3-15 1-19C6-15 9-5 9 8Z" fill="#f0a79a"/></g><g transform="translate(373.6 150) rotate(0) scale(1.05)"><path d="M0 0C14 4 32 0 41-14C49-27 46-43 34-50C26-54 17-51 15-44C22-47 29-43 29-34C29-22 15-14-2-15Z" fill="#3a2618" stroke="#3a2618" stroke-width="12"/><path d="M0 0C14 4 32 0 41-14C49-27 46-43 34-50C26-54 17-51 15-44C22-47 29-43 29-34C29-22 15-14-2-15Z" fill="#e98a2c"/><path d="M4-3C16-2 28-6 35-17C40-26 40-36 34-42" fill="none" stroke="#c96a17" stroke-width="3" opacity=".6"/><path d="M34-50C26-54 17-51 15-44C22-47 29-43 29-34C33-38 38-44 34-50Z" fill="#fff4dc"/></g><use href="#lgP" y="7" fill="#3a2618" stroke="#3a2618" stroke-width="21"/><use href="#lgP" y="5" fill="#a82817" stroke="#a82817" stroke-width="11"/><use href="#lgP" fill="#e2472f" stroke="#e2472f" stroke-width="11"/><use href="#lgP" fill="url(#lgA)" stroke="#fff6dc" stroke-width="1.5"/></g></svg>', en: '<svg viewBox="0 0 416 184" aria-hidden="true"><defs><linearGradient id="lgA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset=".55" stop-color="#fff0c9"/><stop offset="1" stop-color="#ffd778"/></linearGradient><path id="lgP" d="M46.9 150.3 35.2 151.7 36.6 66.8 17.4 69.1 17.5 57.8 67.7 51.6 67.6 63 48.4 65.3ZM82.9 79.7Q80 79.6 78.7 77.5Q77.3 75.5 77.9 72.4Q78.6 69.4 80.4 67.5Q82.3 65.5 85.5 65.7Q88.5 65.9 89.9 68Q91.2 70.1 90.6 73Q90 76.1 88.1 78Q86.1 79.9 82.9 79.7ZM74.2 149.7 64.2 149.1 76.4 86.3 86.5 86.8ZM93.1 146.8 82.2 147.3 90.6 52.7 101.5 52.1ZM105.9 131.7 114.2 95.7 107.3 95.2 109.3 86 116.3 86.5 120.3 68.9 130 69.6 126.1 87.1 138.1 88 136 97.2 124 96.4 116.2 131.3Q115 137.1 115.6 139.9Q116.2 142.8 119.1 143Q121.7 143.2 124.7 141.3L127.3 150.2Q124 151.5 120.4 152.1Q116.8 152.7 113.5 152Q110.3 151.4 108 149.2Q105.8 146.9 105.1 142.7Q104.4 138.4 105.9 131.7ZM153.5 143.1Q150.8 152.1 148.4 157.7Q145.9 163.2 142.5 165.8Q139.1 168.5 133.6 168.8Q131.3 168.9 129 168.6Q126.7 168.4 124 167.6L125 158.6Q126.9 159 128.7 159.3Q130.5 159.5 132.4 159.4Q135.9 159.3 138.2 156.5Q140.4 153.8 141.4 149.7L131.1 83.5L141.4 82.9L146.2 121.8Q146.6 125 146.9 128.1Q147.2 131.2 147.5 134.3Q148.4 131.1 149.2 127.9Q150 124.8 150.9 121.6L161.5 81.9L171.9 81.3ZM213.7 153.2 201.3 152.5 218.3 64.9 198 63.8 200.1 52.1 253.2 54.9 251 66.6 230.7 65.5ZM268 151.2 258.5 151.7 258.7 145.9Q256.6 149.2 253.8 151.1Q251 153.1 247.9 153.3Q242.9 153.5 239.2 150.4Q235.4 147.2 233.7 139.8Q231.9 132.3 233 119.7Q234.4 103.8 239.8 95.8Q245.1 87.9 252.7 87.5Q259.7 87.1 263.1 93.3L263.6 87.9L273.6 87.3ZM243.4 120.3Q242.9 127 243.1 132.4Q243.4 137.8 245 140.9Q246.6 143.9 250.1 143.8Q252.6 143.6 254.6 141.7Q256.5 139.8 257.8 136.8Q259.1 133.8 259.8 130.6L261.9 107.2Q261.7 102.4 259.6 99.5Q257.6 96.6 254.1 96.8Q250.9 97 248.7 100.2Q246.5 103.4 245.2 108.7Q243.9 114 243.4 120.3ZM295.9 81.1Q293 80.9 291.7 78.8Q290.4 76.7 291 73.6Q291.8 70.7 293.7 68.8Q295.6 66.9 298.8 67.1Q301.8 67.3 303.1 69.4Q304.4 71.5 303.7 74.5Q303.1 77.6 301.1 79.4Q299.2 81.3 295.9 81.1ZM286.1 150.8 276 150.1 289.3 87.5 299.4 88.2ZM304.9 151 294.1 151.3 304.1 56.9 315 56.5ZM324.6 136.1Q324.5 140.6 326.9 143.1Q329.2 145.6 332.5 145.8Q335.1 146 337.3 144.5Q339.6 143.1 340.5 139.3Q341.4 135.7 340.3 132.6Q339.1 129.4 336.8 126.5Q334.5 123.6 331.8 120.7Q329.2 117.7 327 114.5Q324.9 111.2 324.1 107.1Q323.4 103.1 324.8 98.1Q326.2 93.4 329.1 90.6Q332 87.9 335.9 86.7Q339.7 85.6 343.6 85.9Q348.1 86.2 351.9 88.4Q355.8 90.6 357.8 94.9Q359.9 99.2 358.9 105.8L349.3 105.1Q349.8 100.3 347.8 98Q345.9 95.7 343 95.5Q340.6 95.3 338.6 96.5Q336.5 97.7 335.6 101.2Q334.8 104.1 336.1 106.8Q337.3 109.6 339.5 112.3Q341.7 115 344.3 118Q346.9 121 349 124.4Q351.1 127.8 352 131.8Q352.9 135.8 351.7 140.8Q350.4 146.2 347.2 149.6Q343.9 153 339.6 154.5Q335.4 156 330.9 155.7Q326.3 155.4 322.4 153.1Q318.4 150.8 316.2 146.5Q314 142.2 314.4 135.8Z"/></defs><g stroke-linejoin="round" stroke-linecap="round"><g transform="translate(43 47) rotate(-24) scale(0.95)"><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#3a2618" stroke="#3a2618" stroke-width="12"/><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#e98a2c"/><path d="M-7 8C-7-6-3-15 1-19C6-15 9-5 9 8Z" fill="#f0a79a"/></g><g transform="translate(83 42) rotate(8) scale(0.95)"><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#3a2618" stroke="#3a2618" stroke-width="12"/><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#e98a2c"/><path d="M-7 8C-7-6-3-15 1-19C6-15 9-5 9 8Z" fill="#f0a79a"/></g><g transform="translate(344.006 140) rotate(0) scale(1.0)"><path d="M0 0C14 4 32 0 41-14C49-27 46-43 34-50C26-54 17-51 15-44C22-47 29-43 29-34C29-22 15-14-2-15Z" fill="#3a2618" stroke="#3a2618" stroke-width="12"/><path d="M0 0C14 4 32 0 41-14C49-27 46-43 34-50C26-54 17-51 15-44C22-47 29-43 29-34C29-22 15-14-2-15Z" fill="#e98a2c"/><path d="M4-3C16-2 28-6 35-17C40-26 40-36 34-42" fill="none" stroke="#c96a17" stroke-width="3" opacity=".6"/><path d="M34-50C26-54 17-51 15-44C22-47 29-43 29-34C33-38 38-44 34-50Z" fill="#fff4dc"/></g><use href="#lgP" y="7" fill="#3a2618" stroke="#3a2618" stroke-width="21"/><use href="#lgP" y="5" fill="#a82817" stroke="#a82817" stroke-width="11"/><use href="#lgP" fill="#e2472f" stroke="#e2472f" stroke-width="11"/><use href="#lgP" fill="url(#lgA)" stroke="#fff6dc" stroke-width="1.5"/></g></svg>' }; TT.logo = zh => TT.LOGO[zh ? 'zh' : 'en'];
/* ==== src/app/05-sound.js ==== */
/* Everything you hear: effects, animal voices, the places' own sounds and the music, all worked out here from numbers (no recordings).
   Each sound is drawn once into a buffer while the game is idle after the first tap; play() only starts it. See the end of the file for what the game can call.
   Pitches in Hz, times in seconds, levels as heard: every sound is brought to a set loudness, so numbers in the tables can be compared. */
var TT = window.TT || (window.TT = {});
/* The same code runs twice: here, and in a helper thread that only draws the sounds (see hire), so that the pictures never wait for one */
TT.sndCode = function (window) {
  'use strict';
  const M = Math, { sin, cos, tan, exp, pow, abs, min, max, floor, sqrt, log10, PI } = M, SR = 32000, T2 = PI * 2, N = 32, mix = (a, b, k) => a + (b - a) * k, lim = (x, a, b) => x < a ? a : x > b ? b : x;

  /* ---- tools for drawing sound. All of them add to O, the sound being made ---- */
  let O = null, sd = 1;
  const W = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return sd * 4.6566e-10; }, R = (a, b) => a + (b - a) * (W() + 1) / 2;   // noise -1..1; a number between a and b
  const fn = x => typeof x === 'function' ? x : () => x;
  const X = (a, b, d) => u => u >= d ? b : a * pow(b / a, u / d);                                                 // slides from a to b in d seconds
  const E = (a, k, g) => u => (u < a ? u / a : exp((a - u) / k)) * (g || 1);                                      // up in a seconds, then dies away (k = time to fall to a third)
  const H = (a, d, g) => u => { const x = u < a ? sin(u / a * PI / 2) : u < d ? cos((u - a) / (d - a) * PI / 2) : 0; return x * x * (g || 1); };   // a hump: highest at a, over at d
  /* a smooth line through evenly spaced points, k = 0..1 along it; never overshoots */
  const C = (p, k) => { const n = p.length - 1; if (n < 1) return p[0]; const x = lim(k, 0, 1) * n, i = min(n - 1, floor(x)), t = x - i, d = i => p[i + 1] - p[i], m = i => { if (i < 1) return d(0); if (i >= n) return d(n - 1); const a = d(i - 1), b = d(i); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, a = m(i), b = m(i + 1), h = d(i), q = t * t; return p[i] + a * t + (3 * h - 2 * a - b) * q + (a + b - 2 * h) * q * t; };
  const V = (p, d, g) => u => C(p, u / d) * (g || 1);
  /* a tone. F(u) = pitch, G(u) = level; h = strengths of its overtones, none = a pure one */
  function sn(t, d, F, G, h) {
    F = fn(F); G = fn(G); const a = floor(t * SR), n = min(O.length - a, floor(d * SR)); let p = 0, f = F(0) / SR, g = G(0);
    for (let k = 0; k < n; k += N) {
      const u = (k + N) / SR, f1 = F(u) / SR, g1 = G(u) * min(1, max(0, n - k - N) / 256), df = (f1 - f) / N, dg = (g1 - g) / N, L = h ? min(h.length, floor(.47 / max(f, f1))) : 0, e = min(n, k + N); p -= floor(p);
      for (let i = k; i < e; i++) { p += f; f += df; g += dg; const w = p * T2, s1 = sin(w); if (!L) { O[a + i] += g * s1; continue; } const c = 2 * cos(w); let s = s1 * h[0], x = s1, y = 0; for (let j = 1; j < L; j++) { const q = c * x - y; y = x; x = q; s += h[j] * q; } O[a + i] += g * s; }
    }
  }
  /* noise through a filter that can move: m = 0 a band round F, 1 below F, 2 above F, 3 a band with steep sides; q = how narrow */
  function nz(t, d, F, q, G, m) {
    F = fn(F); G = fn(G); q = fn(q); const a = floor(t * SR), n = min(O.length - a, floor(d * SR)); let x = 0, y = 0, x2 = 0, y2 = 0, g = G(0);
    for (let k = 0; k < n; k += N) {
      const u = (k + N) / SR, f = lim(F(u), 20, SR * .47), Q = q(u), w = tan(PI * f / SR), K = 1 / Q, a1 = 1 / (1 + w * (w + K)), a2 = w * a1, a3 = w * a2, e = min(n, k + N), nl = m === 2 ? 1 : sqrt(SR / (3.2 * f / (m === 1 ? 1 : Q))), g1 = G(u) * nl * min(1, max(0, n - k - N) / 256), dg = (g1 - g) / N; if (!k) g *= nl;
      for (let i = k; i < e; i++) { const v = W(), z = v - y, b = a1 * x + a2 * z, l = y + a2 * x + a3 * z; x = 2 * b - x; y = 2 * l - y; g += dg; let o = m === 1 ? l : m === 2 ? v - K * b - l : K * b; if (m === 3) { const z = o - y2, b = a1 * x2 + a2 * z, l = y2 + a2 * x2 + a3 * z; x2 = 2 * b - x2; y2 = 2 * l - y2; o = K * b * 1.4; } O[a + i] += g * o; }
    }
  }
  /* something struck: every part is [pitch, level, time to fall to a third]. s = softness of the mallet in seconds */
  function hit(t, m, g, s) {
    const a = floor(t * SR); for (const [f, l, k] of m) { if (f > SR * .46) continue; for (const [kk, sg] of s ? [[k, 1], [1 / (1 / k + 1 / s), -1]] : [[k, 1]]) { const w = T2 * f / SR, r = exp(-1 / (kk * SR)), c = 2 * r * cos(w), q = r * r, n = min(O.length - a, floor(kk * 7.6 * SR)); let y0 = 0, y1 = sg * l * g * r * sin(w); for (let i = 1; i < n; i++) { O[a + i] += y1; const z = c * y1 - q * y0; y0 = y1; y1 = z; } } }
  }
  /* a plucked string: b = dullness 0..1, T = seconds until it is gone, q = where it is plucked 0..1, z = share of scratch */
  function pl(t, f, d, g, b, T, q, z) {
    const w = T2 * f / SR, bb = b * .5, pd = M.atan2(bb * sin(w), 1 - bb + bb * cos(w)) / w, D = SR / f - pd, I = floor(D - .3), fr = D - I, c = (1 - fr) / (1 + fr), r = min(.99999, pow(10, -3 / (f * T)) / sqrt((1 - bb) * (1 - bb) + bb * bb + 2 * bb * (1 - bb) * cos(w))), a = floor(t * SR), n = min(O.length - a, floor(d * SR)), B = new Float32Array(I);
    for (let i = 0; i < I; i++) B[i] = (i < q * I ? 1 - q : -q) * (1 - z) + W() * z; for (let k = 0; k < 2 + b * 6; k++) { let y = B[I - 1]; for (let i = 0; i < I; i++) y = B[i] = mix(B[i], y, .2 + b * .5); }
    let p = 0, x1 = 0, ax = 0, ay = 0; for (let i = 0; i < n; i++) { const x = B[p], l = r * ((1 - bb) * x + bb * x1); x1 = x; const y = c * l + ax - c * ay; ax = l; ay = y; B[p] = y; if (++p >= I) p = 0; O[a + i] += y * g * min(1, i / 24) * min(1, (n - i) / 300); }
  }
  /* a bubble: a small tone that climbs as it bursts */
  const bb = (t, f, k, g, up) => sn(t, k * 6, u => f * (1 + (up === undefined ? .5 : up) * min(1, u / k / 3)), E(.0015, k, g));
  /* many small things scattered over d seconds: more of them early when s > 1 */
  const many = (n, t, d, s, f) => { for (let i = 0; i < n; i++) f(t + d * pow(R(0, 1), s), i / n); };
  /* a voice: folds in the throat make a buzz with pitch points f, the mouth (points m, 0 shut .. 1 wide open) moves its resonances. K = whose throat: F = [pitch shut, pitch open, half width, level] of each resonance, tl how fast overtones fade, br breath, jt trembling.
     x changes any of these for one call; also a level points, y front (>1, "ee") or round (<1, "oo") mouth, vb [rate, depth] and tr [rate, depth] waver in pitch and level, ru [rate, depth] rattle, sb growl an octave down, mx highest pitch drawn */
  function vo(t, d, f, m, g, K, x) {
    x = Object.assign({}, K, x); const a = floor(t * SR), n = min(O.length - a, floor(d * SR)), L = 90, A = new Float64Array(L + 1), S = new Float64Array(L + 1), D = x.F, at = x.at || .012, re = x.re || .05, sb = x.sb ? 2 : 1, top = (x.mx || 13000) / SR; let p = 0, f0 = 0, j = 0, j2 = 0, js = 0;
    const lev = u => { const k = u / d, z = x.a ? C(x.a, k) : pow(.12 + .88 * C(m, k), .9), e = min(1, max(0, d - u) / re); return g * z * min(1, u / at) * e * e * (x.tr ? 1 - x.tr[1] * min(1, u * 9) * (.5 + .5 * sin(T2 * x.tr[0] * u - .6 * sin(T2 * x.tr[0] * u))) : 1) * (x.ru ? 1 - x.ru[1] * pow(.5 + .5 * cos(T2 * x.ru[0] * u), 2) : 1); };
    const at2 = u => { const k = u / d, o = C(m, k), y = x.y ? C(x.y, k) : 1; return D.map(([c, w], i) => mix(c, w, o) * (i ? 1 + (y - 1) / i : 1)); };
    for (let k = 0; k < n; k += N) {
      const u = (k + N) / SR, e = min(n, k + N), Fq = at2(u); j += (W() - j) * .12; js += (W() - js) * .02; j2 += (W() - j2) * .3; const f1 = C(f, u / d) * (1 + j * x.jt * 3 + js * x.jt * 6 + (x.vb ? x.vb[1] * sin(T2 * x.vb[0] * u) * min(1, u / .08) : 0)) / sb / SR; if (!k) f0 = f1; const df = (f1 - f0) / N, l0 = lev(u), l = l0 * (1 + j2 * .5 * (x.sh || .2)), tl = x.tl + .5 * (1 - min(1, l0 / g)), nh = min(L, floor(top / f1));
      for (let h = 1; h <= L; h++) { let s = 0; if (h <= nh) { const q = h * f1 * SR; for (let i = 0; i < D.length; i++) { const z = (q - Fq[i]) / D[i][2]; s += D[i][3] / (1 + z * z); } s = (s + .012) * pow(h / sb, -tl) * l * (sb > 1 && h & 1 ? x.sb : 1) * (1 - pow(h / (nh + 1), 6)); } S[h] = (s - A[h]) / N; }
      p -= floor(p); for (let i = k; i < e; i++) { p += f0; f0 += df; const w = p * T2, c = 2 * cos(w); let s1 = sin(w), s0 = 0, y = 0; for (let h = 1; h <= nh; h++) { y += (A[h] += S[h]) * s1; const q = c * s1 - s0; s0 = s1; s1 = q; } O[a + i] += y; } for (let h = nh + 1; h <= L; h++) A[h] = 0;
    }
    if (x.br) D.forEach(([, , b, lv], i) => nz(t, d, u => at2(u)[i], u => at2(u)[i] / b / 1.6, u => lev(u) * lv * x.br, 0));
  }
  /* how loud it is to the ear and on a phone: middle and high pitches count, low ones hardly; the loudest tenth of a second, in dB */
  function loud(o) { const k = exp(-T2 * 260 / SR), w = floor(.1 * SR), Q = new Float32Array(o.length); let a = 0, b = 0, x = 0, z = 0, s = 0, m = 1e-12; for (let i = 0; i < o.length; i++) { a = k * (a + o[i] - x); x = o[i]; b = k * (b + a - z); z = a; s += Q[i] = b * b; if (i >= w) s -= Q[i - w]; if (s > m) m = s; } return 10 * log10(m / w); }
  /* last touches: no standing offset, soft ends, the right loudness, no sharp peaks. lp = it will be looped */
  function fin(o, dB, lp) {
    let x = 0, y = 0; const n = o.length, dc = v => { y = v - x + .9945 * y; x = v; return y; }; if (lp) for (let i = n - 5000; i < n; i++) dc(o[i]); for (let i = 0; i < n; i++) o[i] = dc(o[i]); if (!lp) for (let i = 0; i < 400; i++) { if (i < 20) o[i] *= i / 20; o[n - 1 - i] *= i / 400; }
    const g = pow(10, (dB - loud(o)) / 20); for (let i = 0; i < n; i++) { let v = o[i] * g; const s = abs(v); if (s > .7) v = (v < 0 ? -1 : 1) * (.7 + .25 * M.tanh((s - .7) / .25)); o[i] = v; } return o;
  }
  /* draws one: s = its line in the table, i = version. A long one stops at each yield, so that the game never waits for it */
  function* make(s, i, seed) { const [d, dB, , , f, lp] = s; let o = new Float32Array(floor((d + (lp || 0)) * SR)), z = seed * 7919 + 17 | 1; const run = g => { O = o; sd = z; const r = g(); o = O; z = sd; O = null; return r; }, q = run(() => { for (let k = 0; k < 5; k++) W(); return f(i); }); if (q && q.next) while (!run(() => q.next()).done) yield; if (lp) { const n = floor(d * SR), m = o.length - n, q = o.slice(0, n); for (let k = 0; k < m; k++) q[k] = o[k] * sqrt(k / m) + o[n + k] * sqrt(1 - k / m); o = q; } return fin(o, dB, lp); }
  /* ---- the players. Each adds one note to O at t with pitch f, level g; d = how long it is held (blown ones only) ---- */
  const len=(f,k)=>k*lim(pow(440/f,.6),.35,1.9),semi=n=>pow(2,n/12),hz=m=>440*semi(m-69);
  /* a blown note: scoops up to pitch, trembles once it is held */
  const wind=(t,f,g,d,h,at,sc,vb,br)=>{const p=u=>f*semi(-sc*exp(-u/.02)+vb*lim((u-.16)*4,0,1)*sin(T2*5.4*u)),l=u=>g*min(1,u/at)*(.8+.2*exp(-u/.12))*exp(-u/3)*min(1,(d-u)/.05);sn(t,d,p,l,h);nz(t,d,p,6,u=>l(u)*br,0);nz(t,d,u=>p(u)*3,1.2,u=>l(u)*br*.25,0);};
  const I={
    mb:(t,f,g)=>{hit(t,[[f,1,len(f,.19)],[f*3.95,.3,len(f,.04)],[f*9.6,.1,len(f,.013)]],g,.0015);nz(t,.03,900,.8,E(.001,.006,.1*g),0);},                      // marimba
    ka:(t,f,g)=>{hit(t,[[f,1,len(f,.3)],[f*2,.1,.12],[f*5.6,.14,.025],[f*9.2,.05,.01]],g,.001);nz(t,.02,1800,1,E(.001,.004,.06*g),0);},                     // thumb piano
    ce:(t,f,g)=>hit(t,[[f,1,len(f,.5)],[f*2,.2,len(f,.3)],[f*2.76,.1,.06],[f*4,.12,.1],[f*5.4,.08,.03]],g,.0008),                                             // celesta
    wh:(t,f,g,d)=>wind(t,f,g,d||.4,[1,.09,.03,.01],.03,.8,.16,.10),                                                                                                       // whistle
    cl:(t,f,g,d)=>wind(t,f,g,d||.4,[1,.05,.6,.06,.32,.08,.18,.08,.1,.05,.05,.03],.035,.15,.05,.03),                                                                // clarinet
    dz:(t,f,g,d)=>{wind(t,f,g,d||.4,[1,.6,.5,.36,.32,.26,.2,.15,.11,.08,.05,.03],.02,1.7,.2,.10);},                                                              // bamboo flute
    hn:(t,f,g,d)=>{d=d||.4;wind(t,f,g,d,[1,.75,.5,.3,.15,.06],.025,.4,.1,.01);wind(t,f,g*.5,d,[0,.3,.5,.6,.5,.4,.3,.2,.12,.07],.06,.4,.1,0);},      // toy brass
    pz:(t,f,g)=>{for(const[a,c,l]of[[0,1,1],[.006,1.0016,.7],[.011,.9985,.6]])pl(t+a,f*c,.7,g*l,.6,len(f,.42),.22,.12);hit(t,[[285,.1,.02],[520,.08,.012]],g,.001);},   // plucked violins
    uk:(t,f,g)=>{pl(t,f,1.1,g,.42,len(f,.95),.3,.1);hit(t,[[330,.12,.03],[610,.08,.015]],g,.001);},                                                                    // ukulele
    gz:(t,f,g)=>{pl(t,f,2.2,g,.16,len(f,2.3),.13,.16);pl(t+.001,f*1.0012,2.2,g*.4,.3,len(f,1.7),.4,.05);nz(t,.02,5000,1,E(.0006,.003,.12*g),0);hit(t,[[190,.14,.04],[430,.1,.02]],g,.001);},   // guzheng
    sp:(t,f,g)=>{const p=k=>u=>f*k*(1+.006*exp(-u/.03)),q=(l,a,k)=>u=>g*l*(1-exp(-u/a))*exp(-u/len(f,k));sn(t,1.1,p(1),q(1,.002,.3));sn(t,.9,p(2.003),q(.75,.016,.2));sn(t,.6,p(3.01),q(.36,.025,.13));sn(t,.4,p(4.03),q(.16,.003,.06));sn(t,.2,p(5.6),q(.07,.001,.025));nz(t,.02,2600,1,E(.0006,.003,.06*g),0);},   // steel drum
    bs:(t,f,g)=>{pl(t,f,1.1,g*.5,.6,len(f,.5),.28,.05);sn(t,1,u=>f*(1+.01*exp(-u/.02)),E(.004,.22,g*.42),[1,.6,.2]);sn(t,.5,f,E(.003,.1,g*.5),[0,.3,.6,.55,.36,.22,.12,.06]);},   // round bass; its overtones are what a phone can play
    oc:(t,f,g,d)=>wind(t,f,g,d||.4,[1,.16,.07,.015],.04,.55,.11,.17),                                                                                                      // ocarina: round, breathy
    lm:(t,f,g)=>{hit(t,[[f,1,len(f,.26)],[f*2,.16,len(f,.1)],[f*4.02,.42,len(f,.05)],[f*10.1,.12,.01]],g,.0024);sn(t,.2,f,E(.003,.05,.2*g),[0,1,.5]);nz(t,.03,620,.9,E(.001,.007,.16*g),0);},   // deep wooden marimba
    db:(t,f,g)=>{pl(t,f,1.2,g*.62,.5,len(f,.7),.2,.1);sn(t,.9,u=>f*(1+.025*exp(-u/.03)),E(.005,.2,g*.34),[1,.7,.35,.12]);sn(t,.4,f,E(.004,.08,g*.5),[0,.4,.7,.5,.34,.2,.1]);nz(t,.03,700,1,E(.001,.007,.2*g),0);},   // plucked double bass
  };
  /* notes that are kept for the music: the pitches (as key numbers) each player really plays; the rest are bent from the nearest */
  const KEEP={mb:[48,60,72,84],ka:[72],ce:[72,84],wh:[76,86],cl:[55,67,77],dz:[74,84],hn:[60,70],pz:[43,52,61,70,79],uk:[62,70,79],gz:[50,60,69,79],sp:[62,71,80],bs:[36,45],oc:[72,80,88],lm:[53,62,71,80],db:[34,43]},HOLD={wh:1.7,cl:1.7,dz:1.7,hn:1.7,oc:1.7},LEN={mb:.8,ka:1.1,ce:1.4,pz:.65,uk:1.1,gz:2.2,sp:1.1,bs:1.1,lm:.9,db:1.2};
  const S={};
  for(const k in KEEP)for(const m of KEEP[k])S[k+m]=[HOLD[k]||LEN[k],-20,1,0,()=>I[k](0,hz(m),1,HOLD[k])];
  Object.assign(S,{
    kk:[.3,-23,1,0,()=>{sn(0,.28,X(190,56,.055),E(.002,.07),[1,.35,.12]);sn(0,.07,X(430,150,.03),E(.001,.014,.45));nz(0,.03,1500,.8,E(.001,.005,.35),1);}],
    rm:[.12,-20,1,0,()=>{hit(0,[[820,1,.016],[1710,.6,.011],[3350,.25,.006]],1);nz(0,.02,2600,1,E(.0006,.003,.3),0);}],
    cp:[.25,-20,2,0,i=>{for(const[a,g]of[[0,.7],[.011+i*.002,.8],[.021,1]])nz(a,.03,1350,1.3,E(.0006,.0045,g),0);nz(.021,.2,1250,1.1,E(.001,.042,.5),0);nz(.021,.12,3200,1,E(.001,.02,.2),0);}],
    sh:[.09,-24,2,0,i=>nz(0,.085,i?7600:6400,.9,H(i?.03:.018,i?.085:.07),0)],
    bt:[.2,-22,1,0,()=>{nz(0,.18,X(3800,2200,.1),.5,E(.0015,.034),0);sn(0,.1,X(230,180,.04),E(.002,.03,.3));}],
    bw:[.22,-25,1,0,()=>nz(0,.21,X(2600,5200,.16),.7,H(.09,.21),0)],
    wb:[.12,-21,1,0,()=>{hit(0,[[1080,1,.02],[1640,.35,.013],[2790,.2,.007]],1);nz(0,.01,3000,1,E(.0005,.002,.2),0);}],
    jb:[.3,-24,2,0,i=>many(7,0,.05,1.4,t=>{const f=R(3600,5200);hit(t,[[f,1,R(.03,.06)],[f*1.52,.8,.04],[f*2.03,.5,.03],[f*2.71,.3,.02]],R(.3,1));})],
    cg:[.35,-20,1,0,()=>{sn(0,.33,X(262,220,.025),E(.0015,.085),[1,.12]);hit(0,[[352,.4,.035],[505,.3,.025],[710,.15,.015]],1);nz(0,.02,1600,1,E(.0006,.004,.3),0);}],
    cs:[.14,-20,1,0,()=>{nz(0,.1,1900,.9,E(.0008,.018),0);hit(0,[[420,.5,.02],[980,.6,.018],[1520,.4,.012]],1);}],
    tr:[.9,-26,1,0,()=>hit(0,[[2110,.5,.3],[3790,.6,.28],[5480,1,.32],[7320,.5,.2],[9100,.4,.16]],1,.001)],
    cy:[1.3,-22,1,0,()=>{nz(0,1.25,X(7800,6200,1),.5,E(.003,.3),0);nz(0,.5,4200,.8,E(.003,.09,.5),0);many(14,0,.01,1,t=>hit(t,[[R(2600,9000),.1,R(.1,.35)]],1));}],
    tm:[.7,-21,1,0,()=>{sn(0,.65,X(150,98,.06),E(.002,.15),[1,.25,.08]);hit(0,[[156,.5,.1],[231,.35,.07],[312,.2,.05]],1,.001);nz(0,.05,900,.8,E(.001,.012,.4),1);}],
    gu:[.24,-24,1,0,()=>{for(let i=0;i<13;i++)nz(i*.0145,.014,3100+i*60,1.6,E(.0008,.0036,.4+.6*sin(i/13*PI)),0);}],
    ag:[.35,-22,1,0,()=>hit(0,[[1175,1,.07],[2410,.5,.05],[3390,.25,.03]],1,.0006)],
    gg:[1,-20,1,0,()=>{for(const[f,l,k]of[[590,1,.22],[885,.5,.16],[1240,.5,.14],[1770,.35,.1],[2480,.2,.06]])sn(0,.95,u=>f*(1+.05*(1-exp(-u/.09))),E(.003,k,l));nz(0,.08,3000,.8,E(.001,.02,.2),0);}],
    ud:[.45,-21,2,0,i=>{sn(0,.42,V(i?[150,205,270]:[205,168,160],.3),E(.004,.095),[1,.3,.06]);hit(0,[[455+i*60,.35,.03],[790,.2,.018]],1,.001);nz(0,.05,X(1300,500,.04),1,E(.001,.009,.3),0);}],
    bo:[.2,-22,2,0,i=>{sn(0,.18,X(i?435:350,i?385:305,.02),E(.001,.038),[1,.2]);hit(0,[[690+i*120,.4,.02],[1110+i*150,.2,.012]],1);nz(0,.012,2400,1,E(.0005,.0025,.4),0);}],
  });
  /* ---- the effects. name: [seconds, loudness dB, versions, room 0..2, recipe(version)] ---- */
  const shine=(t,d,n,a,b,g)=>many(n,t,d,1,u=>sn(u,.16,R(a,b),E(.002,R(.015,.04),g*R(.3,1)))),jing=(k,g,l)=>l.forEach(([t,m,d,v])=>I[k](t,hz(m),g*(v||1),d)),chew=(t,n,d,a,b,g)=>many(n,t,d,1,u=>nz(u,.014,R(a,b),1.7,E(.0007,R(.0015,.0034),g*R(.4,1)),0));
  Object.assign(S,{
    /* buttons and panels: wood, felt and small bells */
    tap:[.09,-24,2,0,i=>{hit(0,[[690+i*40,1,.015],[1420,.45,.008],[2950,.16,.004]],1,.0006);sn(0,.06,X(300,210,.03),E(.001,.014,.5));}],
    back:[.42,-19,2,1,i=>{bb(0,285,.036,1,1.35);bb(.085,440+i*60,.02,.5,1.1);bb(.15,760,.009,.16,.8);nz(0,.05,X(1200,500,.04),.9,E(.001,.01,.22),1);}],
    swipe:[.17,-29,1,0,()=>nz(0,.165,X(900,3000,.14),.9,H(.07,.165),3)],
    open:[.5,-22,1,1,()=>{nz(0,.24,X(500,2100,.2),1,H(.12,.24,.22),0);I.ka(.03,784,.6);I.ka(.1,1046.5,.7);}],
    pop:[.12,-22,2,0,i=>{bb(0,470+i*50,.02,1,1.5);nz(0,.012,2800,.9,E(.0007,.002,.4),0);}],
    toggle:[.13,-25,1,0,()=>{hit(0,[[880,1,.01],[2100,.35,.005]],.7,.0006);hit(.055,[[1240,1,.013],[2650,.35,.006]],1,.0006);sn(.055,.05,330,E(.001,.012,.4));}],
    error:[.34,-21,1,0,()=>{for(const[t,f]of[[0,392],[.13,330]])hit(t,[[f,1,.05],[f*2,.35,.03],[f*3.9,.2,.012]],1,.001);}],
    buy:[.8,-17,1,1,()=>{hit(0,[[880,.4,.02],[1900,.3,.01]],1);I.ce(.03,hz(88),.8);I.ce(.11,hz(95),1);hit(.11,[[5230,.1,.12],[7110,.06,.08]],1);many(8,.08,.3,1.3,t=>hit(t,[[R(3800,6200),.13,.02],[R(6500,9000),.06,.014]],1));}],
    unlock:[1.6,-15,1,2,()=>{[72,74,76,79,81,84,86,88].forEach((m,i)=>I.ka(i*.052-i*i*.0012,hz(m),.5+i*.05));[84,88,91,96].forEach((m,i)=>I.ce(.36+i*.012,hz(m),.5));nz(.1,1.1,X(5200,8200,.5),.8,H(.3,1.1,.10),0);shine(.38,.7,16,3100,7400,.1);sn(.36,.4,X(196,130,.1),E(.004,.1,.4));}],
    star:[1.1,-15,1,2,()=>{I.ce(.0,1046.5,1);I.ka(0,523.25,.5);I.ce(.012,2093,.3);sn(0,.2,X(240,120,.06),E(.002,.04,.6));nz(0,.5,7000,.7,H(.02,.5,.08),0);shine(.03,.5,12,3600,8000,.09);}],
    count:[.45,-16,1,1,()=>{I.mb(0,523.25,.8);I.mb(0,261.6,.6);hit(0,[[1060,.5,.02],[1610,.2,.012]],1,.0006);sn(0,.2,X(200,140,.05),E(.002,.045,.5));}],
    go:[1.3,-12,1,2,()=>{[72,76,79,84].forEach((m,i)=>{I.mb(i*.004,hz(m),.42);I.ce(i*.004,hz(m+12),.22);});I.hn(0,hz(72),.20,.42);I.hn(0,hz(79),.16,.42);nz(0,.9,X(5600,7600,.6),.6,E(.003,.2,.2),0);nz(0,.34,X(500,3400,.3),.9,H(.2,.34,.24),0);sn(0,.3,X(190,80,.1),E(.002,.08,.8));}],
    tick:[.036,-31,2,0,i=>hit(0,[[1750+i*90,1,.006],[3600,.3,.003]],1,.0005)],
    /* running */
    jump:[.24,-22,3,0,i=>{nz(0,.06,750,.8,E(.001,.013,.7),1);nz(.01,.17,X(700,2300+i*200,.14),1,H(.08,.17,.28),0);sn(.004,.19,X(255+i*12,590+i*20,.13),H(.05,.19,.55),[1,.06,.1,.02,.03]);}],
    land:[.2,-21,3,0,i=>{for(const[t,g]of[[0,1],[.03+i*.006,.6]]){sn(t,.12,X(235-i*12,105,.06),E(.0015,.024,g),[1,.4,.16,.05]);nz(t,.1,X(2100,650,.07),.8,E(.0015,.018,g*.6),0);}}],
    trick:[.62,-18,1,1,()=>{[0,.16,.31].forEach((t,i)=>nz(t,.2,V([700,2500+i*500,1000],.2),1,H(.08,.2,.8+i*.1),3));sn(.02,.55,u=>X(520,1240,.5)(u)*(1+.05*sin(T2*6.2*u)),H(.3,.55,.3),[1,.1,.05]);}],
    trickland:[.8,-15,1,1,()=>{sn(0,.16,X(220,88,.07),E(.0015,.034,1),[1,.22,.06]);nz(0,.12,X(1900,500,.08),.7,E(.0015,.02,.4),1);[[.02,79],[.075,84],[.13,88]].forEach(([t,m])=>{I.ka(t,hz(m),.55);I.ce(t,hz(m+12),.16);});shine(.13,.3,8,4000,8000,.06);nz(.12,.3,6500,.7,E(.004,.07,.09),0);}],
    dash:[.95,-11,1,1,()=>{sn(0,.3,X(200,64,.16),E(.002,.075,.9),[1,.5,.22,.08]);nz(0,.09,X(1700,480,.07),.8,E(.001,.02,.8),0);nz(0,.9,V([420,2700,1500,800,480],.85),.85,u=>1.1*min(1,u/.05)*exp(-max(0,u-.13)/.22),3);nz(.02,.8,V([240,480,340,230],.8),1,u=>.6*min(1,u/.05)*exp(-max(0,u-.15)/.2),0);nz(0,.5,V([4200,7000,5000],.45),.9,H(.1,.45,.16),0);for(const k of[1,1.006,1.5])sn(.01,.42,u=>X(262,784,.2)(u)*k,H(.12,.42,.2),[1,.4,.25,.12,.06]);}],
    energy:[.6,-20,1,1,()=>{I.ce(0,hz(88),.7);I.ce(.065,hz(95),1);I.ka(0,hz(76),.25);shine(.06,.25,6,4500,8500,.06);}],
    near:[.3,-19,2,0,i=>{nz(0,.24,V([1300,3900+i*500,1700,900],.24),1.1,H(.075,.24),3);nz(0,.2,V([500,900,420],.2),1,H(.07,.2,.3),0);[91,96,100].forEach((m,k)=>sn(.07+k*.03,.15,hz(m),E(.0015,.028,.3)));}],
    slip:[.6,-22,1,0,()=>{nz(0,.58,V([420,700,1300,1700],.5),4,H(.34,.58),0);for(const[f,g]of[[392,.3],[588,.22],[784,.12]])sn(.05,.5,u=>f*(1+.012*exp(-u/.1)),H(.3,.5,g));nz(.1,.45,5200,.8,H(.28,.45,.16),0);}],
    pad:[.7,-14,1,1,()=>{[67,72,74,79,84].forEach((m,i)=>{I.ka(i*.03,hz(m),.5);sn(i*.03,.2,hz(m),E(.002,.05,.22),[1,0,.3,0,.12]);});nz(0,.5,X(600,3800,.3),.9,H(.16,.5,.5),0);sn(0,.35,X(120,330,.22),H(.05,.35,.8),[1,.3,.12]);}],
    ramp:[.6,-16,1,1,()=>{hit(0,[[205,1,.05],[372,.8,.04],[590,.5,.028],[940,.25,.016]],1,.001);nz(0,.05,1500,.8,E(.001,.008,.5),1);sn(.015,.5,u=>X(170,330,.3)(u)*(1+.30*exp(-u/.13)*sin(T2*23*u)),E(.004,.13,.6),[1,.5,.3,.16,.08]);nz(.02,.34,X(600,2800,.28),1,H(.16,.34,.3),0);}],
    edge:[.28,-27,3,0,i=>{nz(0,.26,V([2600,4600+i*400,3200],.26),.8,H(.09,.26,.6),0);chew(0,26,.22,2600,7400,.7);}],
    bump:[.32,-17,2,0,i=>{sn(0,.22,X(245-i*20,112,.08),E(.0025,.042),[1,.3,.1,.03]);nz(0,.12,X(1000,320,.08),.8,E(.002,.026,.5),1);sn(.03,.12,X(470+i*60,760,.08),H(.035,.12,.16),[1,.3,.15]);hit(0,[[318,.4,.03]],1,.002);}],
    splash:[1.25,-12,1,1,()=>{nz(0,.16,X(3000,700,.12),.7,E(.001,.03),1);sn(0,.25,X(230,74,.14),E(.003,.06,.8),[1,.2]);nz(.01,.75,X(1900,520,.5),.6,H(.07,.75,.62),0);nz(.02,.55,X(6400,3400,.4),.8,H(.09,.55,.26),0);many(30,.06,.8,1.3,t=>bb(t,R(360,1500),R(.006,.02),R(.1,.42),R(.4,1.2)));many(9,.4,.75,1,t=>bb(t,R(1300,2900),R(.004,.008),R(.05,.16),.8));}],
    mud:[.45,-17,2,0,i=>{nz(0,.33,V([260,760+i*80,330,210],.3),2.6,u=>(.55+.45*sin(T2*(24+18*u)*u))*H(.05,.33)(u),0);many(11,0,.3,1.2,t=>bb(t,R(150,430),R(.01,.024),R(.2,.6),R(.5,1.4)));nz(.21,.1,X(600,1700,.08),3.5,H(.07,.1,.35),0);sn(0,.12,X(170,80,.06),E(.002,.03,.7));}],
    ice:[.5,-21,1,1,()=>{hit(0,[[1870,.4,.06],[2790,.32,.05],[4210,.22,.035],[6350,.1,.02]],.6,.002);nz(0,.46,X(4600,2900,.4),1.1,H(.06,.46,.4),0);sn(.04,.3,V([1250,1500,1330],.3),H(.08,.3,.10));chew(0,9,.12,3000,7000,.4);}],
    water:[.5,-18,2,0,i=>{nz(0,.3,X(2500-i*300,850,.2),.7,E(.003,.055,.8),0);sn(0,.1,X(260,130,.05),E(.002,.02,.4));many(15,.015,.36,1.4,t=>bb(t,R(520,1900),R(.005,.014),R(.1,.42),R(.4,1.1)));nz(.01,.22,5600,.9,H(.04,.22,.14),0);}],
    /* snacks and items */
    snack:[.13,-24,5,0,i=>{chew(.001,6,.042,1300,3900,1);nz(0,.05,640+i*40,1.3,E(.001,.010,.55),0);chew(.055+i*.003,3,.02,1500,3400,.5);}],
    bell:[.5,-22,1,1,()=>{hit(0,[[1046.5,1,.1],[2093,.26,.05],[3139.5,.09,.025],[5860,.04,.01]],1,.0014);}],
    big:[1.1,-14,1,1,()=>{for(const t of[0,.12]){chew(t,12,.06,900,3600,.8);nz(t,.08,520,1.2,E(.001,.018,.7),0);sn(t,.1,X(210,130,.05),E(.002,.022,.6));}[84,88,91,96].forEach((m,i)=>I.ce(.05+i*.06,hz(m),.5));[72,76].forEach((m,i)=>I.ka(.05+i*.06,hz(m),.35));shine(.2,.5,12,3500,8000,.07);}],
    box:[.85,-15,1,1,()=>{sn(0,.2,X(290,105,.08),E(.0015,.04),[1,.35,.12]);nz(0,.1,X(2600,700,.06),.7,E(.001,.016,.8),1);hit(0,[[410,.4,.03],[660,.25,.02]],1);chew(.01,22,.2,2200,6500,.4);[79,84,86,91,88,96].forEach((m,i)=>I.ka(.05+i*.045,hz(m),.3-i*.02));shine(.1,.5,12,4000,8500,.05);}],
    roll:[.06,-25,2,0,i=>{hit(0,[[980+i*60,1,.010],[1890,.5,.007],[3400,.2,.004]],1,.0005);sn(0,.04,420,E(.001,.009,.4));}],
    item:[.8,-16,1,1,()=>{for(const[t,m,g]of[[0,79,.7],[.09,84,1]]){I.ka(t,hz(m),.7*g);I.ce(t,hz(m+12),.4*g);}I.ka(.09,hz(76),.35);shine(.1,.35,8,4000,8000,.07);}],
    chili:[1.15,-13,1,1,()=>{nz(0,.07,X(4200,7000,.05),1,E(.001,.02,.35),0);sn(.02,.4,X(130,52,.2),E(.012,.11,1),[1,.4,.15]);nz(.01,1.05,V([350,1500,1100,700,420],1),.7,u=>(.78+.22*sin(T2*17*u+2*sin(u*31)))*min(1,u/.05)*exp(-max(0,u-.22)/.27),0);nz(.02,.9,V([1800,4300,2800],.8),.8,u=>(.7+.3*sin(T2*23*u))*H(.14,.9,.34)(u),0);sn(.03,.5,X(247,988,.32),H(.16,.5,.32),[1,.7,.5,.36,.25,.18,.12]);many(26,.1,.8,1.2,t=>nz(t,.012,R(1500,5000),2,E(.0006,.002,R(.3,.9)),0));}],
    bubble:[.85,-17,1,1,()=>{sn(0,.6,u=>X(215,560,.5)(u)*(1+.035*sin(T2*7.5*u)),H(.38,.6),[1,.14,.04]);nz(0,.5,X(500,1300,.45),2.4,H(.3,.5,.4),0);bb(.52,620,.035,.9,.9);hit(.54,[[1568,.3,.1],[2349,.22,.09],[3520,.1,.05]],1,.003);}],
    throw:[.3,-18,1,0,()=>{nz(0,.28,V([420,2500,1300,700],.27),.9,H(.09,.28),3);sn(0,.2,V([270,620,480],.2),H(.07,.2,.35),[1,.1]);}],
    splat:[.95,-12,1,0,()=>{nz(0,.12,X(3400,480,.08),.7,E(.001,.024),1);sn(0,.22,X(205,66,.1),E(.002,.05,.95),[1,.3,.1]);nz(.015,.4,V([950,330,700,240],.4),2.6,u=>(.6+.4*sin(T2*(30-25*u)*u))*H(.05,.4)(u),0);many(12,.03,.4,1.2,t=>bb(t,R(200,700),R(.008,.02),R(.2,.55),R(.5,1.3)));sn(.36,.45,V([430,330,210,170],.45),H(.2,.45,.22),[1,.2]);many(4,.5,.35,1,t=>bb(t,R(700,1300),.009,.22,.9));}],
    soap:[.45,-20,1,0,()=>{bb(0,520,.018,.7,1);sn(.05,.34,V([780,1500,1180,1650],.34),u=>(.6+.4*sin(T2*62*u))*H(.12,.34,.8)(u),[1,.5,.3,.12]);nz(.05,.3,3200,1.4,H(.1,.3,.25),0);sn(.0,.1,X(190,110,.05),E(.002,.025,.5));}],
    skid:[1,-17,1,0,()=>{const q=u=>u*(6.2-2.2*u);sn(0,.95,u=>860*(1+.34*sin(T2*q(u)))*(1-.18*u),u=>(.62+.38*sin(T2*q(u)+1))*(.8+.2*sin(T2*48*u))*H(.1,.95)(u),[1,.45,.3,.16,.08]);nz(0,.9,u=>2600*(1+.4*sin(T2*q(u))),1.3,u=>(.6+.4*sin(T2*q(u)+1))*H(.1,.9,.4)(u),0);bb(0,480,.02,.5,1);}],
    pumpkin:[.95,-13,1,1,()=>{sn(0,.3,X(210,72,.12),E(.002,.07),[1,.4,.15]);hit(0,[[238,.7,.07],[371,.5,.05],[560,.3,.035],[820,.14,.02]],1,.0015);nz(0,.06,1900,.8,E(.001,.01,.6),1);nz(.02,.4,V([500,1500,700],.4),1,H(.1,.4,.4),0);[.3,.47,.61,.73,.84].forEach((t,i)=>{hit(t,[[196+i*7,.5,.035],[330,.35,.028],[505,.2,.02]],.8-i*.1,.003);nz(t,.05,600,.8,E(.003,.014,.25),1);});}],
    grow:[1.05,-14,1,1,()=>{vo(0,.85,[105,150,190,290,420],[.05,.2,.45,.8,1],1,{F:[[300,900,230,1],[700,1900,340,.7],[2600,3000,600,.25]],tl:.5,jt:.002,br:.04},{a:[.3,.7,.85,1,.9],vb:[8,.035],re:.1});sn(0,.8,V([52,75,95,145,210],.8),H(.6,.8,.5),[1,.4]);bb(.83,520,.03,.8,1);nz(.2,.7,X(700,3600,.6),1,H(.55,.7,.3),0);}],
    nap:[1.9,-18,1,2,()=>{[[0,88],[.2,84],[.4,86],[.6,79],[.86,76]].forEach(([t,m])=>{I.ce(t,hz(m),.5);hit(t,[[hz(m)*3,.06,.05],[6100,.04,.008]],1);});vo(.55,1.2,[310,460,560,470,330,235],[.1,.55,1,.95,.5,.15],.62,{F:[[420,980,240,1],[1100,1750,330,.6],[2900,3100,600,.2]],tl:1.1,jt:.008,br:.28},{a:[.2,.7,1,.8,.45,.1],at:.12,re:.3});}],
    chicks:[1,-20,1,0,()=>{[0,.09,.2,.31,.39,.52,.63,.74].forEach((t,i)=>{const f=[3300,3000,3650,3150][i%4]*R(.97,1.03),d=R(.055,.085);sn(t,d,V([f*.82,f*1.16,f*.74],d),H(d*.35,d,i%3?.8:1),[1,.16,.05]);});}],
    /* the second batch of items */
    spring:[.95,-13,1,1,()=>{sn(0,.8,u=>X(170,520,.5)(u)*(1+.22*exp(-u/.22)*sin(T2*(26-14*u)*u)),E(.003,.24,.8),[1,.6,.35,.2,.1]);hit(0,[[640,.5,.06],[1180,.35,.05],[1910,.2,.04]],1,.0012);nz(0,.06,1400,.8,E(.001,.01,.5),1);nz(.03,.7,V([500,2600,1200,700],.7),1,H(.2,.7,.5),3);}],
    ghost:[1.3,-17,1,2,()=>{vo(0,1.15,[330,440,560,470,360,420],[.05,.7,1,.85,.5,.1],.8,{F:[[400,760,200,1],[900,1300,300,.5],[2600,2700,600,.15]],tl:1.1,jt:.006,br:.3},{a:[.1,.6,.9,.6,.3],vb:[6.5,.05],at:.1,re:.35});nz(0,1.1,V([700,2600,1500,3600],1.1),1.2,H(.4,1.1,.35),0);shine(.1,.8,12,2600,6400,.08);}],
    lasso:[.75,-15,1,0,()=>{for(const[t,g]of[[0,.6],[.13,.8],[.25,1]])nz(t,.15,V([600,2300,900],.15),1.3,H(.07,.15,g),3);nz(.40,.05,2600,1,E(.0008,.012,1),1);sn(.40,.2,X(300,150,.06),E(.002,.035,.8),[1,.4,.2]);for(let i=0;i<7;i++)nz(.44+i*.03,.022,900+i*120,2.4,E(.001,.006,.4),0);}],
    hat:[1.1,-14,1,2,()=>{nz(0,.12,X(500,2600,.1),1,H(.09,.12,.7),0);nz(.1,.4,X(3600,500,.2),.7,E(.002,.08,.9),1);sn(.08,.3,X(180,90,.12),E(.003,.07,.8),[1,.3]);sn(0,.42,X(330,1320,.4),H(.3,.42,.3),[1,.2]);sn(.16,.42,X(1320,330,.4),H(.1,.42,.26),[1,.2]);[84,88,91,96,100].forEach((m,i)=>I.ce(.14+i*.05,hz(m),.35));shine(.15,.7,18,3600,8500,.09);}],
    bees:[1.1,-16,1,0,()=>{for(const[f,g,p]of[[176,1,0],[191,.8,1],[214,.6,2.2]])sn(0,1.05,u=>f*(1+.09*sin(T2*3.1*u+p)+.30*min(1,u/.5)),u=>(.7+.3*sin(T2*27*u+p))*H(.3,1.05,g)(u),[1,.8,.65,.5,.4,.3,.22,.15]);nz(0,1,2600,1.2,H(.3,1,.10),0);}],
    drum:[.5,-20,1,0,()=>{for(let i=0;i<7;i++){hit(i*.045,[[900,1,.012],[1750,.4,.007]],.4+i*.09,.0006);}}],
    boom:[1.2,-9,1,1,()=>{sn(0,.9,X(150,58,.09),E(.002,.22,1),[1,.5,.22,.1]);hit(0,[[118,.6,.18],[187,.5,.13],[262,.35,.09],[371,.2,.05]],1,.0012);nz(0,.07,X(2400,600,.05),.8,E(.0008,.014,.8),1);nz(.01,.5,220,.8,E(.004,.12,.5),1);}],
    milk:[1,-16,1,1,()=>{for(const[t,f]of[[0,300],[.13,330],[.25,370]]){bb(t,f,.022,1,.7);nz(t,.06,700,1.8,E(.003,.016,.4),0);}[79,84,88,91].forEach((m,i)=>{I.ka(.38+i*.05,hz(m),.5);I.ce(.38+i*.05,hz(m+12),.2);});shine(.45,.4,9,4000,8500,.06);}],
    honey:[.7,-16,1,0,()=>{nz(0,.5,V([220,520,300,180],.45),3,u=>(.6+.4*sin(T2*(16-10*u)*u))*H(.08,.5)(u),0);sn(0,.4,V([240,330,170],.36),H(.1,.4,.6),[1,.3,.1]);many(6,.08,.45,1.1,t=>bb(t,R(170,420),R(.018,.034),R(.3,.6),.9));hit(0,[[420,.4,.03],[690,.25,.02]],.8,.001);}],
    sticky:[.55,-16,2,0,i=>{nz(0,.4,V([200,640+i*60,260],.36),3.2,u=>(.5+.5*sin(T2*(20+10*u)*u))*H(.08,.4)(u),0);many(6,.03,.35,1.1,t=>bb(t,R(160,380),R(.014,.028),R(.3,.6),1.1));}],
    shield:[.7,-15,1,1,()=>{nz(0,.03,2300,.8,E(.0007,.006,.9),0);bb(0,520,.024,1,1.7);[[0,1318],[.02,1976],[.045,2637],[.075,3136]].forEach(([t,f])=>hit(t,[[f,.3,.12],[f*2.01,.06,.05]],1,.001));sn(0,.4,X(330,196,.2),E(.006,.11,.5),[1,.3,.1]);many(6,.03,.25,1.3,t=>bb(t,R(1100,2400),.006,.22,.8));}],
    wool:[.45,-20,1,0,()=>{nz(0,.42,X(1200,380,.3),.7,H(.028,.42),0);nz(.0,.3,4600,.7,H(.04,.3,.14),0);sn(0,.16,X(210,120,.08),E(.006,.035,.55));}],
    /* hits: weight in the low middle, never sharp */
    crash:[.85,-12,2,1,i=>{sn(0,.3,X(225-i*14,74,.11),E(.002,.06,.8),[1,.55,.3,.12]);hit(0,[[262-i*20,.7,.045],[415,.5,.034],[640,.32,.024],[985,.16,.014]],1,.0012);nz(0,.22,X(2500,520,.14),.7,E(.0015,.04,.75),1);sn(.03,.3,u=>X(520,230,.2)(u)*(1+.16*exp(-u/.1)*sin(T2*19*u)),E(.004,.07,.32),[1,.3,.12]);[[.2,.5],[.33,.3],[.43,.16]].forEach(([t,g])=>{sn(t,.12,X(180,92,.05),E(.002,.03,g),[1,.3,.1]);nz(t,.07,1100,.8,E(.0015,.014,g*.5),1);});many(9,.1,.4,1.5,t=>hit(t,[[R(500,1300),R(.05,.16),.012]],1,.001));}],
    burst:[.85,-14,2,1,i=>{sn(0,.22,X(170,62,.1),E(.004,.05),[1,.3]);nz(0,.5,X(1300,300,.3),.6,u=>min(1,u/.006)*exp(-u/.085),1);nz(.01,.6,V([2600,4200,3000],.6),.7,H(.05,.6,.3),0);many(70,.005,.62,1.9,t=>nz(t,.02,R(2100,6800),2,E(.0008,R(.002,.006),R(.2,1)),0));}],
    pot:[.7,-16,3,1,i=>{const q=640+i*70;[[0,1,1],[.075+i*.01,.5,1.13],[.15,.34,.9],[.235,.2,1.24],[.3,.1,1.05]].forEach(([t,g,k])=>{hit(t,[[q*k,1,.038],[q*1.53*k,.7,.030],[q*2.27*k,.45,.022],[q*3.1*k,.22,.015],[q*4.4*k,.1,.009]],g,.0006);nz(t,.02,3200,1,E(.0007,.003,g*.3),0);});sn(0,.1,X(240,150,.04),E(.0015,.02,.5));}],
    smash:[1,-12,2,1,i=>{sn(0,.3,X(225,70,.12),E(.0015,.055,.8),[1,.5,.25,.1]);nz(0,.3,X(3600,700,.16),.7,E(.001,.045,.8),1);many(13,0,.05,1,t=>hit(t,[[R(280,1700),R(.25,.6),R(.012,.034)]],1,.0008));many(18,.08,.6,1.4,t=>hit(t,[[R(500,1500),R(.1,.3),R(.01,.022)],[R(1600,3000),.1,.008]],1,.0008));chew(.01,24,.4,1800,6000,.35);[[.05,72+i*7],[.1,79+i*5]].forEach(([t,m])=>{I.ka(t,hz(m),.3);I.ce(t,hz(m+12),.14);});}],
    shoo:[1.1,-17,1,0,()=>{for(let k=0;k<11;k++){const t=.02+k*.068+R(0,.012);nz(t,.062,X(1500,520,.05),.8,H(.018,.062,.9-k*.05),0);nz(t,.05,4800,.9,H(.015,.05,.22-k*.012),0);}const K={F:[[700,1500,330,1],[2100,2900,500,.6],[4300,4600,800,.25]],tl:.55,jt:.012,br:.12};vo(.03,.07,[520,600,430],[.4,.8,.2],.5,K);vo(.16,.07,[540,620,450],[.4,.8,.2],.5,K);vo(.29,.34,[500,760,920,860,560],[.3,.9,1,.9,.3],.7,K);many(12,.3,.7,1,t=>nz(t,.05,R(2500,4500),1.4,H(.02,.05,.12),0));}],
    flat:[.8,-14,1,0,()=>{sn(0,.26,V([330,130,70],.2),E(.002,.08),[1,.4,.15]);nz(0,.1,X(1400,360,.07),.8,E(.0015,.022,.6),1);sn(.03,.26,V([1250,880,620,430],.26),u=>(.75+.25*sin(T2*55*u))*H(.07,.26,.34)(u),[1,.8,.5,.35,.2,.1]);nz(.03,.22,2400,2,H(.06,.22,.22),0);sn(.27,.5,u=>X(150,235,.3)(u)*(1+.22*exp(-u/.16)*sin(T2*10.5*u)),E(.02,.13,.55),[1,.4,.2,.07]);}],
    /* the end */
    finish:[2.4,-11,1,2,()=>{nz(0,.1,X(5200,1700,.06),.8,E(.0008,.016,.8),0);nz(.02,.3,V([1200,3200,1500],.3),1,H(.09,.3,.4),0);sn(0,.2,X(230,110,.06),E(.0015,.04,.6));[[.05,84],[.17,79],[.29,88],[.41,84],[.53,91],[.65,88],[.77,96]].forEach(([t,m],i)=>{const f=hz(m),g=i===6?1:.72;hit(t,[[f/2,.3,.5],[f,1,.42],[f*1.5,.09,.2],[f*2,.34,.26],[f*3.01,.16,.13],[f*4.2,.08,.05]],g*.6,.0012);});I.ce(.77,hz(84),.3);shine(.1,1.1,22,3600,8200,.05);}],
    cheer:[2.4,-14,2,2,function*(i){const K={F:[[380,780,200,1],[2050,1650,260,.75],[2750,2650,400,.4],[3700,3700,700,.15]],tl:.9,jt:.008,br:.12};for(let k=0;k<12;k++){yield;const b=k<5?R(175,260):R(300,520),t=R(.02,.35),d=R(1,1.75);vo(t,d,[b*.92,b*R(1.12,1.3),b*R(1.15,1.35),b*1.05,b*.8],[.2,.9,1,.7,.3],R(.35,.8)*(k<5?1:.8),K,{mx:4600,a:[.3,1,.95,.7,.25],at:.06,re:.35,vb:[R(4,6),.012]});}many(46,.25,1.9,.9,t=>{const f=R(1000,1900);nz(t,.03,f,1.2,E(.0008,.006,R(.35,.9)),0);nz(t,.02,f*2.2,1,E(.0008,.003,.2),0);});sn(.5,.45,V([1500,2300,2150,2700],.45),H(.2,.45,.2),[1,.04]);nz(0,2.3,1300,.5,H(.6,2.3,.3),0);}],
    confetti:[1.2,-15,1,1,()=>{nz(0,.12,X(2800,600,.06),.7,E(.0008,.018),1);sn(0,.16,X(330,110,.07),E(.001,.03,.8));nz(.01,.4,X(1400,4200,.3),.8,H(.09,.4,.4),0);many(46,.06,1,1.2,t=>nz(t,.03,R(2600,6800),1.6,H(.008,.028,R(.06,.3)),0));shine(.08,.8,16,3000,7800,.07);[84,88,91].forEach((m,i)=>I.ka(.06+i*.05,hz(m),.22));}],
      record:[2.2,-11,1,2,()=>{[67,72,76,79,84,88].forEach((m,i)=>{I.mb(i*.06,hz(m),.4);I.ce(i*.06,hz(m+12),.18);});[72,76,79,84].forEach(m=>{I.hn(.4,hz(m),.17,.9);I.ce(.4,hz(m+12),.22);});nz(.4,1.3,X(7800,6200,1),.5,E(.003,.3,.22),0);sn(.4,.4,X(150,98,.06),E(.002,.12,.7),[1,.3,.1]);shine(.45,1,22,3400,8000,.08);}],
    rosette:[1.9,-13,1,2,()=>{nz(0,.2,V([1400,3600,2000],.2),1.2,H(.08,.2,.3),3);[72,76,79,83,84].forEach((m,i)=>{I.ka(.1+i*.085,hz(m),.5);I.ce(.1+i*.085,hz(m+12),.14);});[76,79,84].forEach(m=>I.ka(.62,hz(m),.4));I.wh(.62,hz(84),.28,.7);shine(.62,.8,16,3600,8000,.07);}],
    /* the finish, by place: [start, key, length, level] */
    place1:[2.5,-11,1,2,()=>{jing('hn',.3,[[0,67,.1],[.13,72,.1],[.26,76,.1],[.39,79,.26,1.1],[.68,76,.1],[.81,84,1.1,1.2]]);jing('mb',.5,[[0,67],[.13,72],[.26,76],[.39,79],[.68,76],[.81,72],[.81,76],[.81,79],[.81,84]]);jing('hn',.16,[[.39,71,.26],[.39,74,.26],[.81,72,1.1],[.81,76,1.1],[.81,79,1.1]]);jing('ce',.22,[[.81,96],[.95,91],[1.09,96],[1.23,100]]);for(const t of[0,.39,.81])sn(t,.35,X(170,98,.06),E(.002,.1,.6),[1,.4,.15]);nz(.81,1.3,X(7800,6200,1),.5,E(.003,.3,.2),0);shine(.85,.9,16,3600,8000,.06);}],
    place2:[2,-13,1,2,()=>{jing('wh',.4,[[0,67,.11],[.14,72,.11],[.28,76,.11],[.42,79,.28],[.74,81,.12],[.88,79,.6]]);jing('mb',.5,[[0,67],[.14,72],[.28,76],[.42,79],[.42,72],[.74,77],[.88,76],[.88,72]]);jing('ce',.2,[[.88,91],[1.02,88],[1.16,91]]);jing('bs',.5,[[0,48],[.42,48],[.88,48]]);}],
    place3:[1.9,-13,1,2,()=>{jing('cl',.3,[[0,72,.12],[.15,74,.12],[.3,76,.2],[.54,79,.14],[.7,76,.55]]);jing('pz',.6,[[0,72],[.15,74],[.3,76],[.54,79],[.7,76],[.7,72],[.7,67]]);jing('ka',.3,[[.7,84],[.84,88]]);jing('bs',.5,[[0,48],[.3,48],[.7,48]]);}],
    placex:[1.9,-14,1,2,()=>{jing('pz',.7,[[0,67],[.16,64],[.32,65],[.48,62],[.78,67],[.94,72],[.94,64]]);jing('cl',.26,[[0,67,.13],[.16,64,.13],[.32,65,.13],[.48,62,.22],[.78,67,.13],[.94,72,.5]]);jing('ka',.3,[[.94,84],[1.08,88]]);jing('bs',.5,[[0,48],[.32,43],[.94,48]]);}],
    early:[.5,-19,1,0,()=>{nz(0,.16,X(1500,500,.14),1,u=>(.5+.5*sin(T2*38*u))*H(.03,.16)(u),0);sn(.1,.3,u=>X(520,230,.26)(u)*(1+.05*sin(T2*13*u)),H(.06,.3,.6),[1,.35,.15]);}],
    scrape:[.32,-20,2,0,i=>{nz(0,.3,V([900,1700+i*200,1100],.3),1.6,u=>(.55+.45*sin(T2*52*u))*H(.05,.3)(u),0);hit(0,[[265,.6,.03],[430,.4,.022],[760,.2,.012]],1,.001);}],
    /* the skills, one for each animal */
    sk_wallow:[1.15,-15,1,1,()=>{for(const[t,g]of[[0,1],[.36,.85]]){nz(t,.42,V([230,820,420,680,230],.42),2.6,u=>(.55+.45*sin(T2*(15+16*u)*u))*H(.12,.42,g)(u),0);sn(t,.14,X(210,95,.07),E(.002,.035,g*.8),[1,.35,.1]);many(12,t,.36,1.1,u=>bb(u,R(170,520),R(.012,.026),R(.2,.55),R(.5,1.4)));}nz(.76,.12,X(520,1900,.1),3.4,H(.08,.12,.5),0);bb(.88,340,.03,.9,1.5);many(5,.9,.18,1,t=>bb(t,R(600,1100),.008,.2,1));}],
    sk_gale:[1.3,-13,1,1,()=>{nz(0,1.25,V([320,620,1500,2900,2100],1.2),.9,H(.85,1.25),3);nz(0,1.2,V([240,380,620,480],1.2),.9,H(.8,1.2,.55),0);nz(.1,1.1,V([700,980,1500,2050,1750],1.1),11,H(.8,1.1,.38),0);sn(.15,1,V([350,490,750,1025,880],1),H(.72,1,.10),[1,.12]);many(22,.25,.9,.8,t=>nz(t,.03,R(2600,6000),1.5,H(.008,.028,R(.06,.25)),0));}],
    sk_lane:[.95,-14,1,1,()=>{[[0,79],[.13,84],[.26,91]].forEach(([t,m],i)=>{const f=hz(m);sn(t,.15,X(f*.45,f,.085),H(.075,.15,.42),[1,.5,.3,.2,.12,.08]);nz(t,.15,X(1100+i*300,5200,.1),1.2,H(.08,.15,.45),3);I.ka(t+.075,f,.6);I.ce(t+.075,f*2,.13);});shine(.36,.35,9,4000,8500,.06);}],
    sk_lives:[1.3,-18,1,2,()=>{[76,79,81,84,86,88,91,93,96].forEach((m,i)=>{const t=i*.056-i*i*.0014;pl(t,hz(m),.4,.5+.04*i,.35,.34,.18,.2);I.ce(t,hz(m),.12+.02*i);});sn(.05,.8,V([1568,1976,1760,2093],.8),u=>(.5+.5*sin(T2*17*u))*H(.4,.8,.10)(u));nz(0,.6,V([1500,5200],.5),2,H(.4,.6,.10),0);shine(.35,.55,14,3600,8200,.07);}],
    sk_moon:[1.7,-14,1,2,()=>{sn(0,.75,u=>X(150,620,.42)(u)*(1+.2*exp(-u/.2)*sin(T2*(21-9*u)*u)),E(.004,.22,.9),[1,.55,.3,.18,.08]);sn(0,.12,X(210,110,.05),E(.002,.03,.6));nz(.04,.7,V([500,1700,4200],.6),1.1,H(.4,.7,.3),3);[84,88,91,95,98].forEach((m,i)=>I.ce(.3+i*.085,hz(m),.42-i*.03));for(const[m,p]of[[88,0],[91,2],[95,4]])sn(.4,1.2,u=>hz(m)*(1+.004*sin(T2*5*u+p)),u=>(.7+.3*sin(T2*6*u+p))*H(.35,1.2,.10)(u));nz(.4,1.2,6800,.7,H(.35,1.2,.05),0);shine(.5,1,20,3200,8000,.05);}],
    sk_fleece:[.7,-18,1,1,()=>{nz(0,.5,X(420,1350,.12),.6,H(.05,.5),0);nz(.01,.42,4300,.7,H(.06,.42,.16),0);sn(0,.22,X(170,340,.1),H(.045,.22,.55),[1,.12]);for(let i=0;i<4;i++)nz(.1+i*.07,.09,900+i*140,1.2,H(.03,.09,.22-i*.03),0);[79,86].forEach((m,i)=>I.ka(.1+i*.06,hz(m),.12));}],
    sk_steam:[1.85,-16,1,1,()=>{nz(0,1,X(5200,3300,.8),.6,u=>.62*min(1,u/.03)*exp(-max(0,u-.25)/.28),0);nz(0,.7,X(1900,900,.5),.8,H(.12,.7,.35),0);many(26,.05,1,1,t=>bb(t,R(380,1150),R(.008,.02),R(.15,.45),R(.5,1.1)));[[.52,72],[.64,76],[.76,79],[.94,84]].forEach(([t,m])=>{I.ka(t,hz(m),.55);I.ce(t,hz(m),.16);});}],
    sk_boo:[1,-13,1,1,()=>{const f=[230,330,350,300,200];nz(0,.09,X(500,2600,.08),1.2,H(.075,.09,.5),0);for(const m of[63,69,75])I.hn(.08,hz(m),.2,.26);vo(.08,.42,f,[.05,.55,.6,.4,.1],.9,{F:[[330,520,170,1],[760,980,220,.7],[2500,2700,500,.2]],tl:.55,jt:.01,br:.2},{at:.008,re:.14,vb:[9,.03]});sn(.08,.2,X(200,80,.08),E(.002,.05,.7),[1,.4]);[[.56,87,.5],[.65,81,.5],[.76,75,.7]].forEach(([t,m,g])=>I.pz(t,hz(m-12),g));}],
    sk_steal:[1.2,-16,1,1,()=>{[[0,64],[.12,67],[.24,66],[.36,69]].forEach(([t,m],i)=>{I.pz(t,hz(m),.65+i*.06);hit(t,[[950,.10,.008]],1);});nz(.44,.15,X(700,5200,.12),1.2,H(.11,.15,1.1),3);sn(.46,.14,X(420,1700,.11),H(.1,.14,.4),[1,.3]);nz(.59,.03,2400,1,E(.0008,.007,.7),0);bb(.6,560,.018,.7,1.6);I.ka(.62,hz(88),.4);I.ka(.68,hz(93),.4);}],
    sk_glide:[1.2,-17,1,1,()=>{for(let k=0;k<9;k++){const t=k*(.118-.0035*k),g=k<2?.7+k*.15:1-.075*k;nz(t,.12,V([520,1500+k*60,700],.11),1,H(.042,.12,g),0);nz(t+.03,.05,4300,.9,H(.014,.05,g*.22),0);sn(t,.09,X(210,140,.06),H(.02,.09,g*.3),[1,.2]);}nz(.45,.75,V([900,2100,1500],.7),1.4,H(.35,.75,.35),0);sn(.35,.7,V([523,880,784],.6),H(.3,.7,.08),[1,.1]);}],
    sk_spikes:[.8,-18,1,1,()=>{for(let i=0;i<20;i++){const t=.017*i+R(0,.008),f=R(2100,3100)*(1+i*.045);hit(t,[[f,.8,R(.02,.045)],[f*1.51,.5,.025],[f*2.32,.25,.014]],.35+.03*i,.0004);nz(t,.01,R(4500,8000),1.4,E(.0004,.002,.3),0);}nz(0,.36,X(2200,7200,.3),2,H(.3,.36,.25),0);hit(.38,[[2637,.7,.11],[3951,.5,.09],[5930,.25,.05]],1,.0006);sn(.38,.09,X(320,190,.04),E(.002,.02,.5));}],
    sk_rollup:[1.3,-15,1,1,()=>{nz(0,.1,X(600,1800,.08),1.3,H(.07,.1,.4),0);let t=.08;for(let k=0;k<10;k++){const g=.55+.45*sin((k+1)/11*PI);hit(t,[[176+k*9,.9,.045],[291+k*12,.6,.034],[448+k*14,.3,.022]],g,.003);sn(t,.09,X(230,120,.05),E(.003,.024,g*.6),[1,.3]);nz(t,.07,X(1300,500,.05),.8,E(.002,.016,g*.5),0);t+=.125-.0065*k;}nz(.05,1,V([260,420,640,420],1),.9,u=>(.7+.3*sin(T2*(8+5*u)*u))*H(.6,1,.75)(u),0);}],
    sk_surf:[1.3,-14,1,1,()=>{nz(0,.2,X(3200,800,.14),.7,E(.001,.035),1);sn(0,.2,X(240,90,.1),E(.002,.045,.6),[1,.25]);nz(.04,1.2,V([700,1500,2700,2000,1300],1.2),.9,H(.4,1.2,.95),3);nz(.05,1,V([4200,6200,4800],1),.8,H(.35,1,.2),0);many(34,.05,1,1.2,t=>bb(t,R(500,2100),R(.005,.014),R(.1,.35),R(.4,1.2)));sn(.1,.6,V([330,587,784,880],.6),H(.4,.6,.16),[1,.2,.08]);}],
    sk_icepath:[1.3,-16,1,2,()=>{chew(0,26,.7,2400,7400,.6);for(let i=0;i<7;i++)nz(i*.09+R(0,.02),.04,R(1500,2600),3,E(.0008,.007,.6),0);[79,81,84,86,88,91,93,96,98,100,103].forEach((m,i)=>{const f=hz(m),t=.03+i*.062;hit(t,[[f,.6,.13],[f*2.01,.18,.07],[f*3.7,.14,.03]],.55+.03*i,.0007);});nz(0,1,V([2600,6500,7600],.8),1,H(.55,1,.18),0);shine(.4,.7,14,4500,9500,.06);}],
    sk_leaps:[1.35,-18,1,2,()=>{[[0,79],[.2,84],[.4,91]].forEach(([t,m],i)=>{const f=hz(m);sn(t,.13,X(290+i*50,620+i*120,.1),H(.045,.13,.3),[1,.08]);I.ce(t+.04,f,.8);hit(t+.04,[[f*2.76,.12,.09],[f*5.4,.05,.03]],1,.001);I.ka(t+.04,f/2,.2);nz(t,.09,2800,1,H(.03,.09,.12),0);});shine(.46,.4,8,4200,8500,.05);}],
    sk_roar:[1.6,-11,1,2,()=>{vo(0,.95,[190,330,410,430,390,300,170],[.1,.75,1,1,.9,.6,.08],1,{F:[[430,960,270,1],[1200,1850,380,.85],[2800,3300,700,.5]],tl:.4,jt:.034,br:.6},{ru:[29,.5],sb:.95,at:.03,re:.25,y:[1.1,1.05,1,1,.95,.85,.7]});nz(.12,.9,V([500,1900,900,380],.9),.7,H(.2,.9,.45),0);sn(.16,.6,X(170,52,.2),E(.006,.14,.9),[1,.5,.2,.08]);nz(.16,.8,X(2600,240,.45),.8,u=>.8*min(1,u/.012)*exp(-u/.17),1);nz(.3,1,V([300,900,3200],1),1.4,H(.3,1,.22),0);}],
    charged:[.95,-21,1,1,()=>{[[0,79,.4],[.07,84,.5],[.14,91,.75]].forEach(([t,m,g])=>{I.ka(t,hz(m),g*.7);I.ce(t,hz(m),g*.5);});sn(.14,.3,hz(84),E(.01,.09,.12),[1,.3,.3]);shine(.17,.35,7,4200,8000,.05);}],
    /* the third batch of items */
    magnet:[.95,-17,1,1,()=>{const q=u=>u*(7+9*u);for(const[f,g]of[[196,1],[294.6,.6],[393,.4]])sn(0,.72,u=>f*(1+.5*min(1,u/.6))*(1+.03*sin(T2*q(u))),u=>(.55+.45*sin(T2*q(u)))*H(.5,.72,g*.6)(u),[1,.7,.5,.4,.3,.2,.12]);nz(0,.7,X(900,3400,.6),3,u=>(.5+.5*sin(T2*q(u)))*H(.5,.7,.3)(u),0);[[.66,1],[.75,.6],[.82,.35]].forEach(([t,g])=>hit(t,[[1480,.6,.05],[2330,.5,.04],[3720,.3,.025],[5150,.12,.015]],g,.0006));}],
    rocket:[1.5,-11,1,1,()=>{for(let i=0;i<9;i++)nz(i*.017,.02,R(3000,6500),1.6,E(.0008,.004,.5),0);sn(.15,.4,X(210,60,.16),E(.003,.1,1),[1,.5,.2,.08]);nz(.15,.12,X(2600,600,.08),.7,E(.001,.03,1),1);nz(.16,1.3,V([500,1300,2600,3600,2600],1.3),.7,u=>(.82+.18*sin(T2*27*u))*min(1,u/.03)*exp(-max(0,u-.35)/.34),0);for(const k of[1,1.008,1.5])sn(.16,1.1,u=>X(165,880,.9)(u)*k,H(.35,1.1,.2),[1,.7,.5,.36,.25,.18,.12]);nz(.2,1.1,320,.8,E(.02,.3,.6),1);many(26,.2,.9,1.1,t=>nz(t,.012,R(1800,5600),2,E(.0006,.002,R(.3,.8)),0));}],
    mirror:[1,-17,1,2,()=>{nz(0,.24,V([1500,6200],.2),1.6,H(.18,.24,.45),3);[[.03,84],[.09,88],[.15,91],[.21,96]].forEach(([t,m],i)=>{const f=hz(m);hit(t,[[f,.55,.2],[f*1.006,.4,.2],[f*2.4,.15,.1],[f*4.1,.08,.04]],.7+i*.1,.001);});sn(.2,.6,u=>hz(103)*(1+.003*sin(T2*7*u)),u=>(.6+.4*sin(T2*9*u))*H(.1,.6,.09)(u));shine(.2,.5,10,4600,9000,.05);}],
    fake:[.7,-19,1,1,()=>{sn(0,.13,X(230,120,.05),E(.002,.03,.8),[1,.3,.1]);hit(0,[[340,.4,.025],[560,.25,.018]],1,.001);nz(0,.06,1100,.8,E(.001,.012,.3),0);I.pz(.13,hz(67),.5);sn(.24,.36,u=>V([415,440,392,349],.36)(u)*(1+.018*sin(T2*9*u)),H(.1,.36,.42),[1,.08,.55,.07,.3,.07,.15]);}],
    cloud:[1.9,-15,1,2,()=>{nz(0,.34,X(520,1500,.12),.6,H(.05,.34,.9),0);nz(0,.3,4200,.7,H(.05,.3,.12),0);sn(0,.2,X(190,360,.1),H(.045,.2,.4));const q=u=>.5+.28*sin(T2*7.3*u+2*sin(17*u))+.22*sin(T2*11.7*u+1);nz(.42,1.4,V([620,360,250,190],1.2),.7,u=>q(u)*min(1,u/.03)*exp(-u/.38)*1.3,1);nz(.44,1.2,V([380,300,240],1.2),1.2,u=>q(u+.3)*min(1,u/.05)*exp(-u/.36)*.8,0);many(9,.5,.5,1.2,t=>nz(t,.05,R(500,1100),1.2,E(.002,.013,R(.1,.3)),0));}],
    blocks:[.9,-15,1,1,()=>{[[0,1,1],[.075,.85,1.19],[.14,.9,.89],[.235,.6,1.33],[.31,.45,1.06],[.4,.3,1.26],[.46,.18,1.12]].forEach(([t,g,k])=>{hit(t,[[520*k,1,.034],[892*k,.75,.026],[1490*k,.45,.017],[2320*k,.2,.01]],g,.0007);sn(t,.07,X(260*k,170*k,.03),E(.001,.016,g*.5));nz(t,.02,2700,1,E(.0006,.003,g*.3),0);});}],
    peas:[.38,-19,1,1,()=>{bb(0,430,.02,1,1.7);nz(0,.05,X(2600,900,.03),.9,E(.0008,.008,.5),0);[.09,.14,.185].forEach((t,i)=>bb(t,720+i*170,.01,.5-.06*i,1));}],
    pea:[.085,-27,3,0,i=>{bb(0,760+i*90,.008,1,1.1);nz(0,.03,X(2600,1300,.02),1.2,E(.0006,.004,.6),0);}],
    frisbee:[.95,-18,1,0,()=>{const q=u=>u*(19-5*u);nz(0,.9,V([700,2100,1500,1000],.9),1.2,u=>(.45+.55*pow(.5+.5*sin(T2*q(u)),1.5))*H(.16,.9)(u),3);sn(0,.85,u=>V([330,560,470,390],.85)(u)*(1+.05*sin(T2*q(u))),u=>(.4+.6*pow(.5+.5*sin(T2*q(u)),1.5))*H(.16,.85,.3)(u),[1,.4,.2,.1]);nz(0,.1,X(800,2600,.08),1,H(.05,.1,.5),0);}],
    /* what happens on the way */
    safe:[.42,-19,2,0,i=>{sn(0,.3,u=>X(290+i*30,520+i*40,.09)(u)*(1+.09*exp(-u/.07)*sin(T2*21*u)),E(.004,.07),[1,.25,.08]);nz(0,.1,900,.8,E(.002,.02,.35),0);sn(.02,.2,hz(88),E(.004,.04,.12));}],
    catland:[.95,-19,1,1,()=>{for(const[t,g]of[[0,.8],[.045,1]]){sn(t,.09,X(260,140,.04),E(.002,.018,g),[1,.3]);nz(t,.05,X(1500,600,.03),.9,E(.001,.010,g*.5),0);}[[.06,86],[.12,91],[.18,98]].forEach(([t,m])=>I.ce(t,hz(m),.45));shine(.1,.4,12,4200,9000,.08);}],
    mirrored:[.95,-15,1,2,()=>{nz(0,.07,X(2200,7500,.06),1.4,H(.055,.07,.6),0);hit(.05,[[2093,1,.2],[3136,.55,.16],[4196,.35,.11],[6280,.15,.05]],1,.0005);sn(.05,.4,X(1046,3136,.09),H(.05,.4,.3),[1,.25]);hit(.17,[[3136,.4,.16],[4710,.2,.08]],1,.0005);hit(.29,[[4186,.2,.12]],1,.0005);sn(.05,.12,X(420,220,.04),E(.001,.025,.5));}],
    pricked:[.45,-17,1,0,()=>{[0,.035,.075].forEach((t,i)=>{hit(t,[[2350+i*420,.6,.02],[3900+i*500,.35,.012]],1,.0004);nz(t,.012,5200,1.2,E(.0004,.0025,.5),0);});sn(.09,.28,u=>V([620,1500,1250,1050],.28)(u)*(1+.05*sin(T2*24*u)),H(.07,.28,.55),[1,.3,.15,.06]);sn(0,.1,X(260,150,.04),E(.002,.025,.6));}],
    steamed:[.95,-18,1,1,()=>{nz(0,.85,X(5000,2600,.6),.6,u=>.7*min(1,u/.02)*exp(-u/.24),0);nz(0,.6,X(1500,700,.5),.9,E(.02,.17,.5),0);sn(.15,.65,u=>X(520,250,.55)(u)*(1+.04*sin(T2*6*u)),H(.2,.65,.36),[1,.3,.1]);many(6,.1,.5,1,t=>bb(t,R(400,800),.014,.22,-.3));}],
    scared:[.75,-17,1,0,()=>{sn(0,.42,u=>V([430,1180,1240,1050],.42)(u)*(1+.07*sin(T2*19*u)),u=>(.65+.35*sin(T2*19*u))*H(.09,.42,.7)(u),[1,.45,.2,.1]);for(let i=0;i<8;i++)hit(.36+i*.036,[[1250,.8,.009],[2300,.4,.005]],.55-.055*i,.0005);sn(0,.12,X(240,120,.05),E(.002,.03,.6));}],
    robbed:[.75,-17,1,1,()=>{nz(0,.17,X(4200,700,.14),1.2,H(.05,.17,.9),3);bb(.1,900,.014,.6,-.45);[[.18,76],[.29,72],[.41,68]].forEach(([t,m])=>I.pz(t,hz(m),.8));sn(.41,.3,X(415,300,.25),H(.05,.3,.18),[1,.3,.15]);}],
    rained:[1.2,-18,1,1,()=>{nz(0,.35,X(700,1400,.2),.7,H(.1,.35,.4),0);nz(.1,1.05,2900,.6,H(.4,1.05,.34),0);many(46,.05,1,.8,t=>{nz(t,.012,R(2000,5500),1.8,E(.0006,.002,R(.3,.9)),0);bb(t,R(700,2100),R(.005,.011),R(.1,.4),R(.4,1));});sn(.05,.4,X(420,260,.3),H(.1,.4,.25),[1,.2]);}],
    pelted:[.26,-20,3,0,i=>{[[0,1],[.05+i*.012,.6]].forEach(([t,g])=>{hit(t,[[690+i*110,1,.013],[1340+i*150,.45,.008]],g,.0007);bb(t,520+i*70,.010,g*.5,.8);});}],
    hop:[.68,-24,3,1,i=>{const f=hz([88,91,93][i]);I.ce(0,f,.8);hit(0,[[f*2.76,.08,.05]],1,.001);sn(0,.12,X(420,780,.09),H(.04,.12,.22));}],
    pass:[.7,-20,1,0,()=>{nz(0,.3,V([700,3000,1500],.28),1.1,H(.1,.3),3);[[.06,84],[.12,91]].forEach(([t,m])=>I.ka(t,hz(m),.45));}],
    floats:[.62,-20,2,0,i=>{[0,.15,.29].forEach((t,k)=>{nz(t,.11,V([480,1400+i*150,650],.1),1,H(.036,.11,1-.15*k),0);nz(t+.05,.09,X(3200,1500,.06),.8,E(.002,.018,.35),0);many(4,t+.05,.07,1,u=>bb(u,R(700,1800),R(.005,.011),R(.15,.4),1));});}],
    tramp:[1.15,-12,1,1,()=>{hit(0,[[172,.9,.08],[298,.6,.06],[455,.3,.035]],1,.002);nz(0,.09,X(1300,420,.06),.8,E(.002,.02,.6),1);sn(.01,1.1,u=>X(135,470,.45)(u)*(1+.3*exp(-u/.26)*sin(T2*(17-6*u)*u)),E(.004,.26,1),[1,.65,.4,.25,.14,.07]);nz(.03,.75,V([400,2200,1300,700],.75),1,H(.24,.75,.5),3);[79,84,91].forEach((m,i)=>I.ka(.12+i*.07,hz(m),.2));}],
    cannon:[1.5,-9,1,2,()=>{sn(0,1,X(190,56,.12),E(.002,.24,1),[1,.6,.3,.16,.08]);hit(0,[[136,.7,.2],[214,.7,.14],[318,.5,.09],[470,.3,.05]],1,.001);nz(0,.4,X(2800,420,.12),.7,E(.001,.05,1),1);sn(.02,.22,X(300,900,.12),H(.07,.22,.45),[1,.3,.1]);nz(.08,.9,V([600,2600,1500,700],.9),1,H(.2,.9,.55),3);nz(.02,.8,260,.8,E(.005,.2,.6),1);shine(.15,.7,14,3400,8000,.07);}],
    hoop:[1.25,-16,1,2,()=>{nz(0,.26,V([900,4800],.2),1.3,H(.12,.26,.5),3);[[.03,84],[.08,88],[.13,91],[.18,96],[.23,100]].forEach(([t,m],i)=>{I.ce(t,hz(m),.5);hit(t,[[hz(m)*2.76,.07,.12]],1,.001);});I.ka(.03,hz(72),.35);shine(.12,.7,20,3600,9000,.08);}],
    belt:[.6,-21,1,0,()=>{sn(0,.55,X(150,232,.2),u=>(.7+.3*sin(T2*22*u))*H(.16,.55,.7)(u),[1,.7,.5,.4,.3,.2,.12]);for(let i=0;i<8;i++)hit(i*.06,[[760,.7,.010],[1430,.45,.007],[2500,.2,.004]],1-.09*i,.0006);nz(0,.5,X(600,1500,.3),1.2,H(.16,.5,.5),0);}],
    gust:[.95,-19,1,1,()=>{nz(0,.9,V([420,1300,2100,900],.9),1,H(.35,.9),3);nz(.05,.8,V([700,1250,1050],.8),9,H(.35,.8,.32),0);many(14,.1,.65,.9,t=>nz(t,.03,R(2600,5600),1.5,H(.008,.028,R(.08,.3)),0));}],
    coin:[1,-16,1,1,()=>{[[0,84,.7],[.075,88,.8],[.15,96,1.05]].forEach(([t,m,g])=>{const f=hz(m);hit(t,[[f,.8,.16],[f*2.02,.3,.1],[f*2.98,.26,.09],[f*4.55,.14,.05],[f*5.9,.08,.03]],g,.0005);I.ka(t,f/2,g*.4);});shine(.18,.45,9,5000,9000,.06);}],
    crown:[1.7,-13,1,2,()=>{jing('hn',.28,[[0,72,.09],[.11,72,.09],[.22,76,.12],[.38,79,.9,1.2]]);jing('hn',.15,[[.38,72,.9],[.38,76,.9],[.22,72,.12]]);jing('ka',.4,[[0,72],[.11,72],[.22,76],[.38,79],[.38,84]]);jing('ce',.24,[[.38,91],[.5,96],[.62,100]]);sn(.38,.3,X(170,98,.06),E(.002,.09,.6),[1,.4,.15]);nz(.38,.9,X(7800,6200,.8),.5,E(.003,.2,.14),0);shine(.42,.8,14,3800,8400,.06);}],
    crownoff:[1.1,-17,1,1,()=>{jing('cl',.32,[[0,76,.1],[.13,75,.1],[.26,71,.34]]);[.3,.45,.57,.66,.73,.785,.83,.87].forEach((t,i)=>hit(t,[[1510+i*14,.6,.05],[2470,.5,.045],[4020,.3,.03]],.6-.055*i,.0006));sn(.3,.1,X(240,140,.05),E(.002,.025,.4));}],
    out:[1.7,-14,1,1,()=>{const h=[1,.8,.7,.5,.36,.25,.16,.1],w=(t,d,F,g)=>{sn(t,d,F,g,h);nz(t,d,u=>F(u)*4,3,u=>g(u)*.12,0);};[[0,311],[.21,294],[.42,277]].forEach(([t,f])=>w(t,.19,u=>f*(1+.03*exp(-u/.02)),H(.05,.19,.5)));w(.63,.72,u=>X(262,139,.66)(u)*(1+.05*sin(T2*6.5*u)),u=>(.7+.3*sin(T2*6.5*u))*H(.12,.72,.62)(u));bb(1.38,300,.034,.8,1.5);nz(1.38,.06,900,1,E(.001,.012,.25),0);}],
    gotcha:[1.7,-11,1,1,()=>{for(const m of[51,57,63])I.hn(0,hz(m),.28,.34);vo(0,.5,[120,185,170,95],[.2,1,.8,.03],1,{F:[[330,720,190,1],[800,1250,260,.8],[2400,2700,600,.3]],tl:.4,jt:.024,br:.4},{sb:.7,ru:[27,.35],at:.01,re:.08});sn(.46,.4,X(230,62,.13),E(.002,.09,1),[1,.5,.22,.08]);hit(.46,[[158,.9,.09],[246,.7,.065],[381,.45,.045],[590,.25,.025]],1,.0012);nz(.46,.12,X(2600,500,.07),.7,E(.001,.025,1),1);chew(.47,26,.3,1200,4200,.8);nz(.8,.3,V([260,620,240],.28),3,H(.12,.3,.7),0);sn(.98,.26,V([170,330,150],.24),H(.1,.26,.7),[1,.4,.15]);bb(1.28,260,.04,.7,1.2);}],
    caughtdisc:[.95,-17,1,1,()=>{nz(0,.08,X(2200,900,.06),1.2,H(.05,.08,.6),0);hit(.07,[[430,1,.03],[720,.6,.022],[1240,.3,.012]],1,.001);sn(.07,.1,X(260,150,.04),E(.0015,.024,.6));[[.13,84],[.2,88]].forEach(([t,m])=>{I.ka(t,hz(m),.6);I.ce(t,hz(m+12),.12);});}],
    task:[1.2,-17,1,1,()=>{hit(0,[[1180,.4,.012],[2300,.2,.006]],1,.0006);[[.05,76],[.13,79],[.21,88]].forEach(([t,m])=>{I.mb(t,hz(m),.6);I.ce(t,hz(m),.28);});shine(.24,.4,7,4000,8000,.05);}],
    levelup:[2.3,-14,1,2,()=>{[60,67,72,76,79].forEach((m,i)=>I.uk(i*.022,hz(m),.42));[[.02,48]].forEach(([t,m])=>I.bs(t,hz(m),.5));[72,76,79,81,84,88].forEach((m,i)=>I.ka(.12+i*.07,hz(m),.4));[65,69,72,76].forEach((m,i)=>I.uk(.36+i*.016,hz(m),.24));[60,67,72,76,84].forEach((m,i)=>I.uk(.66+i*.02,hz(m),.42));jing('cl',.17,[[.66,72,1],[.66,76,1]]);jing('oc',.24,[[.12,79,.2],[.36,81,.26],[.66,84,1.1]]);jing('ce',.2,[[.68,91],[.8,96],[.92,100]]);shine(.75,.9,14,3600,8000,.05);}],
    tick2:[.16,-20,2,1,i=>{hit(0,[[i?1180:1560,1,.016],[i?2050:2700,.5,.010],[4300,.2,.005]],1,.0005);hit(0,[[i?390:470,.5,.022]],1,.001);nz(0,.012,3600,1,E(.0004,.002,.3),0);}],
  });
  /* ---- paws on the ground: a soft pad, then what the ground does. Four of each ---- */
  const pad=(f,k,g,h)=>sn(0,.09,X(f*1.5,f,.02),E(.0012,k,g),h||[1,.25,.08]);
  const STEP={
    dirt:i=>{pad(118+i*6,.014,1);nz(0,.06,X(1500,700,.04),.8,E(.0012,.010,.5),0);chew(.004,9,.035,1400,4200,.5);},
    grass:i=>{pad(105+i*5,.013,.55);nz(0,.085,V([2300,4300+i*250,2800],.085),.8,H(.02,.085,.42),0);chew(.006,9,.05,2600,7000,.55);},
    sand:i=>{pad(96+i*5,.015,.7);nz(0,.1,X(1700,850,.08),.7,H(.012,.1,.55),0);nz(.004,.08,4200,.8,H(.016,.08,.12),0);},
    snow:i=>{pad(92+i*5,.014,.5);many(16,.002,.075,1.2,t=>nz(t,.012,R(700,2500),2.2,E(.0008,.003,R(.3,1)),0));nz(.01,.075,V([900,1500+i*90,1250],.07),5,H(.03,.075,.34),0);},
    wood:i=>{hit(0,[[232+i*13,1,.026],[418+i*17,.6,.019],[705+i*20,.32,.012],[1230,.15,.007]],1,.0012);hit(.004+i*.001,[[2500,.10,.003],[3700,.07,.002]],1);},
    stone:i=>{pad(150+i*8,.009,.6);hit(0,[[1080+i*60,.35,.006],[1960+i*70,.22,.004]],1,.0005);nz(0,.03,2300,.9,E(.0007,.004,.45),0);},
    water:i=>{nz(0,.1,X(2700,1100,.08),.8,E(.0015,.02,.6),0);pad(170,.012,.35);many(5,.008,.08,1.1,t=>bb(t,R(700,1900),R(.004,.009),R(.2,.55),R(.5,1.2)));},
    mud:i=>{pad(110,.016,.8);nz(0,.1,V([330,760+i*70,420],.1),2.4,H(.03,.1,.8),0);many(4,.01,.08,1,t=>bb(t,R(190,480),R(.008,.014),R(.25,.6),1));nz(.06,.05,X(700,1500,.04),3,H(.03,.05,.25),0);},
    ice:i=>{hit(0,[[1520+i*90,.5,.012],[2630+i*110,.4,.010],[4150,.2,.006]],.7,.0006);pad(140,.009,.5);nz(.003,.08,X(5200,3600,.06),1.2,H(.014,.08,.22),0);},
  };
  for(const k in STEP)S['s:'+k]=[k==='water'||k==='mud'?.12:.105,-30,4,0,STEP[k]];
  /* ---- sounds that go on: [seconds, loudness at level 1, joining time, filter 0/1, recipe]; they run round without a seam ---- */
  const wave=(n,a,b,p)=>u=>{let s=0;for(let k=1;k<=3;k++)s+=sin(T2*k*u/n+p*k*k)/k;return a+(b-a)*(.5+s/3.4);};   // drifts from a to b and back in n seconds
  const LOOP={
    wind:[3.2,-17,.5,1,()=>{const d=3.7;nz(0,d,wave(3.2,520,950,1),.8,wave(3.2,.55,.95,2),3);nz(0,d,wave(3.2,1900,3100,4),.9,wave(3.2,.16,.34,5),0);nz(0,d,210,.8,.45,0);}],
    pumpkin:[2,-14,.2,1,()=>{const r=5;for(let k=-1;k<11.2;k++){const t=.1+k/r;if(t<0)continue;hit(t,[[172,.8,.05],[284,.5,.04],[431,.3,.026]],R(.6,1),.006);hit(t+.083,[[205,.4,.04],[352,.28,.03]],R(.4,.8),.006);}nz(0,2.2,150,.8,u=>.75+.25*sin(T2*r*u),1);nz(0,2.2,u=>620+160*sin(T2*r*u),1.2,u=>.20+.1*sin(T2*r*u+1),0);}],
    fire:[2.6,-16,.4,1,()=>{const d=3;nz(0,d,wave(2.6,300,620,1),.7,u=>.7+.3*sin(T2*11*u+3*sin(T2*u/1.3)),0);nz(0,d,wave(2.6,1300,2300,3),.8,u=>.3+.16*sin(T2*15*u+2*sin(T2*u/1.3)),0);many(70,0,2.95,1,t=>nz(t,.012,R(1400,5200),2,E(.0006,.0018,R(.3,1.3)),0));}],
    bees:[2.4,-19,.4,0,()=>{const d=2.8;for(const[f,g,p]of[[182,1,0],[199,.8,1],[223,.6,2.2]])sn(0,d,u=>f*(1+.05*sin(T2*u/1.2+p)+.03*sin(T2*u/.4+p)),u=>g*(.7+.3*sin(T2*u*5/2.4*4+p)),[1,.8,.65,.5,.4,.3,.22,.15]);}],
    slide:[2.2,-20,.4,1,()=>{const d=2.6;nz(0,d,wave(2.2,2300,3300,1),1.1,wave(2.2,.5,.9,2),0);nz(0,d,wave(2.2,700,1000,3),2,wave(2.2,.3,.6,4),0);}],
    snore:[2.8,-23,.1,0,()=>{nz(.05,1,V([330,560,480],1),2.2,u=>(.45+.55*pow(.5+.5*sin(T2*25*u),2))*H(.55,1)(u),0);nz(.05,1,1500,1.4,u=>(.4+.6*pow(.5+.5*sin(T2*25*u),2))*H(.55,1,.3)(u),0);nz(1.3,1.05,V([900,760,560],1),1.6,H(.25,1.05,.5),0);sn(1.36,.8,V([610,560,430],.8),H(.25,.8,.16),[1,.1]);}],
    'ambient:farm':[5,-34,.8,0,()=>{const d=5.8;nz(0,d,wave(5,330,700,1),.7,wave(5,.5,1,2),0);nz(0,d,wave(5,3200,4700,3),.8,wave(5,.05,.3,2.4),0);}],
    'ambient:beach':[7.5,-30,.8,0,()=>{const d=8.3,s=(o,p)=>u=>{const x=((u+o)/7.5%1)*p;return x;};nz(0,d,u=>{const x=s(0,1)(u);return 420+1500*pow(sin(PI*min(1,x*1.6)),2);},.6,u=>{const x=s(0,1)(u);return.16+.9*pow(sin(PI*pow(x,.7)),3);},0);nz(0,d,u=>4300-1500*s(0,1)(u),.7,u=>{const x=s(0,1)(u);return.03+.3*pow(max(0,sin(PI*lim((x-.25)/.75,0,1))),2);},0);nz(0,d,260,.7,.22,0);}],
    'ambient:snow':[6,-34,.8,0,()=>{const d=6.8;nz(0,d,wave(6,420,830,1),2.4,wave(6,.3,1,2),0);nz(0,d,wave(6,1100,1650,4),9,wave(6,.02,.26,1.4),0);nz(0,d,240,.8,.3,0);}],
    'ambient:town':[5.5,-33,.8,0,()=>{const d=6.3;nz(0,d,wave(5.5,700,1000,1),.8,wave(5.5,.35,.5,2),0);many(190,0,6.2,1,t=>bb(t,R(480,1800),R(.006,.017),R(.05,.3),R(.3,1)));}],
    'ambient:forest':[6.5,-33,.8,0,()=>{const d=7.3,g=wave(6.5,0,1,2.2);nz(0,d,wave(6.5,650,1150,1),.6,u=>.35+.5*g(u),0);nz(0,d,wave(6.5,3000,4800,3),.8,u=>.05+.34*pow(max(0,g(u)),2),0);many(260,0,7.2,1,t=>nz(t,.03,R(2200,6200),1.5,H(.006,.026,R(.1,.7)*(.15+max(0,g(t)))),0));}],   // dry leaves in the wind
    rocketfly:[2.1,-15,.4,1,()=>{const d=2.5,q=u=>.8+.2*sin(T2*19/2.1*u*2+1.5*sin(T2*u*3/2.1));nz(0,d,wave(2.1,480,760,1),.7,q,0);nz(0,d,wave(2.1,1700,2600,3),.8,u=>.45*q(u+.01),0);nz(0,d,5200,.8,.12,0);for(const[f,p]of[[146,0],[219.7,2],[293.4,4]])sn(0,d,u=>f*(1+.03*sin(T2*3*u/2.1+p)),u=>.13+.04*sin(T2*u*14/2.1+p),[1,.8,.6,.5,.35,.25,.18,.1]);many(50,0,2.45,1,t=>nz(t,.012,R(1600,5200),2,E(.0006,.002,R(.2,.8)),0));}],
    boss:[2.4,-13,.2,1,()=>{const r=2.5;for(let k=-1;k<7;k++){const t=.1+k/r;if(t<0)continue;hit(t,[[118,.8,.09],[187,.8,.07],[283,.55,.05],[442,.25,.03]],R(.75,1),.008);nz(t,.2,X(900,260,.12),.8,E(.004,.045,.6),1);hit(t+.15,[[152,.5,.06],[251,.4,.045],[390,.2,.025]],R(.4,.7),.008);chew(t+.02,5,.1,1300,3400,.5);}nz(0,2.6,170,.8,u=>.9+.35*sin(T2*r*u),1);nz(0,2.6,u=>430+120*sin(T2*r*u),1.1,u=>.38+.16*sin(T2*r*u+1),0);}],   // the giant pumpkin right behind
    rain:[2.6,-21,.4,0,()=>{const d=2.96;nz(0,d,2250,.5,wave(2.6,.42,.52,1),0);nz(0,d,4500,.8,.08,0);many(149,0,2.8,1,t=>nz(t,.012,R(1800,6000),1.8,E(.0006,.002,R(.2,1.1)),0));many(42,0,2.9,1,t=>bb(t,R(700,2300),R(.004,.010),R(.08,.3),R(.4,1)));}],
    glidewind:[3,-21,.5,1,()=>{const d=3.5;nz(0,d,wave(3,700,1250,1),1.1,wave(3,.5,.8,2),0);nz(0,d,wave(3,1500,2100,3),7,wave(3,.04,.2,5),0);for(let k=0;k<11;k++)nz(k/3,.16,V([700,1500,800],.16),1.1,H(.06,.16,.4),0);}],   // air under the wings, three soft beats a second
  };
  /* now and then in each place: [sound, shortest and longest wait, level] */
  const LIFE={farm:[['e:bird',1.2,4.5,.8],['e:bell',9,20,.5]],beach:[['e:gull',5,13,.7]],snow:[['e:sleigh',6,14,.6]],town:[['e:cricket',.9,2.2,.55],['e:temple',14,26,.8]],forest:[['e:pecker',4,11,.6],['e:owl',8,18,.75]]};
  const chirp=(t,d,a,b,c,g)=>sn(t,d,V([a,b,c],d),H(d*.4,d,g),[1,.1,.03]);
  Object.assign(S,{
    'e:bird':[1,-30,4,2,i=>{if(i===0)for(let k=0;k<5;k++)chirp(k*.13,.09,3100,4300-k*90,3500,1-k*.1);else if(i===1){chirp(0,.22,2500,2700,2450,.8);chirp(.27,.3,2150,2200,1950,1);}else if(i===2)for(let k=0;k<9;k++)chirp(k*.062,.045,3900,3500,4600,.6+.05*k);else{chirp(0,.12,2900,3900,3300,.8);chirp(.16,.1,3500,4500,3900,1);chirp(.3,.26,3700,3000,2700,.9);}}],
    'e:bell':[1.5,-32,1,2,()=>{for(const[t,g]of[[0,1],[.42,.5]])hit(t,[[587,1,.2],[842,.7,.16],[1390,.5,.1],[2110,.25,.05],[3050,.1,.02]],g,.001);}],
    'e:gull':[1.6,-30,2,2,i=>{const K={F:[[900,1800,400,1],[2600,3400,600,.6]],tl:.7,jt:.01,br:.12};for(let k=0;k<3+i;k++)vo(k*.34,.28,[900,1500-k*60,1250,820],[.3,1,.9,.3],.7+.3*(k===1),K,{sb:.15});}],
    'e:sleigh':[1.9,-33,1,2,()=>{for(let k=0;k<8;k++)many(5,k*.2,.03,1,t=>hit(t,[[R(3800,5000),1,.05],[R(5600,7600),.6,.035]],R(.3,1)*sin((k+1)/9*PI)));}],
    'e:cricket':[.6,-34,2,1,i=>{for(let k=0;k<3;k++)sn(k*.15,.11,4250+i*300,u=>pow(max(0,sin(T2*31*u)),1.5)*H(.04,.11)(u));}],
    'e:temple':[3.4,-27,1,2,()=>{for(const[f,l,k]of[[196,.5,1.1],[197.6,.4,1],[392,1,.8],[394.2,.5,.75],[523,.5,.6],[784,.35,.4],[1080,.2,.22],[1530,.1,.1]])hit(0,[[f,l,k]],1,.006);}],
    'e:pecker':[1.1,-33,2,2,i=>{const n=i?9:15,q=880+i*90;for(let k=0;k<n;k++){const t=k*(.056-k*.0007),g=.5+.5*sin((k+2)/(n+2)*PI);hit(t,[[q,1,.016],[q*1.62,.6,.011],[q*2.7,.25,.006]],g*R(.85,1),.0008);nz(t,.012,2300,1,E(.0006,.003,g*.25),0);}}],   // woodpecker far off
    'e:owl':[2.3,-31,2,2,i=>{const hu=(t,d,f,g)=>{const p=V([f*.93,f*1.03,f,f*.9],d);sn(t,d,p,H(d*.4,d,g),[1,.12,.05]);nz(t,d,p,4,H(d*.4,d,g*.2),0);};if(i){hu(0,.34,415,.8);hu(.62,.13,400,.5);hu(.8,.13,405,.6);hu(.98,.75,420,1);}else{hu(0,.5,392,.9);hu(.75,.17,378,.6);hu(1,.8,385,1);}}],
  });
  /* speed: gears, bends, gates, surprises; and the crocodile */
  Object.assign(S,{
    gearup:[.62,-18,1,1,()=>{nz(0,.4,V([420,1300,2600],.35),1.2,H(.2,.4,.5),0);sn(0,.34,V([150,235,330],.3),H(.14,.34,.5),[1,.6,.45,.3,.2]);I.ka(.07,hz(72),.7);I.ce(.15,hz(79),.7);shine(.16,.3,7,4200,8200,.06);}],
    geardown:[.4,-22,1,0,()=>{sn(0,.34,V([300,210,130],.3),H(.05,.34,.6),[1,.6,.4,.25]);nz(0,.3,X(1500,400,.25),1,H(.03,.3,.4),0);}],
    drifting:[.34,-21,1,0,()=>{nz(0,.3,V([2400,3800,3000],.28),2.4,H(.06,.3,.5),0);I.ce(.03,hz(83),.8);I.ce(.1,hz(90),.6);}],
    drift:[.7,-15,1,1,()=>{nz(0,.62,V([600,3000,1200],.5),.9,H(.09,.62),3);nz(0,.1,4200,1,E(.001,.02,.5),0);sn(0,.4,V([170,340,240],.36),H(.08,.4,.5),[1,.5,.35,.2]);[[.04,76],[.09,83],[.14,88]].forEach(([t,m])=>I.ka(t,hz(m),.4));}],
    gateok:[1.2,-13,1,2,()=>{nz(0,.5,V([900,3600,2000],.45),1,H(.1,.5,.5),3);sn(0,.2,X(220,100,.06),E(.0015,.045,.6));[[0,72],[.055,76],[.11,79],[.165,84],[.22,88]].forEach(([t,m])=>{I.ce(t,hz(m),.7);I.mb(t,hz(m-12),.35);});shine(.12,.7,14,3800,8200,.08);}],
    gateno:[.5,-20,1,1,()=>{for(const[t,m]of[[0,67],[.13,62]])I.mb(t,hz(m),.8);nz(0,.3,X(1400,500,.25),1,H(.05,.3,.25),0);}],
    overtake:[.42,-18,1,0,()=>{nz(0,.36,V([700,3200,1500],.32),1.1,H(.1,.36),3);I.ka(.03,hz(79),.5);I.ka(.1,hz(86),.6);}],
    hapsoon:[.95,-18,1,1,()=>{for(const t of[0,.24,.48]){I.ka(t,hz(76),.7);I.ce(t+.1,hz(83),.7);}nz(.4,.5,V([500,1600,3000],.5),1.2,H(.4,.5,.2),0);}],
    hap:[1.4,-13,1,2,()=>{sn(0,.4,X(170,70,.1),E(.002,.1,.8),[1,.4,.2]);nz(0,1,X(7600,5600,1),.6,E(.003,.24,.25),0);[[0,67],[.09,72],[.18,76],[.27,79]].forEach(([t,m])=>I.hn(t,hz(m),.35,t>.2?.55:.12));[79,84,88].forEach(m=>I.ce(.27,hz(m),.35));shine(.3,.8,16,3400,8000,.07);}],
    lastrun:[1.5,-14,1,2,()=>{for(let k=0;k<12;k++){const t=k*.05;nz(t,.05,1700+k*60,1.1,E(.0008,.012,.3+k*.05),0);sn(t,.05,210,E(.001,.012,.3+k*.03),[1,.3]);}hit(.62,[[1175,.8,.3],[2410,.4,.18],[3390,.2,.1]],1,.0006);[76,81,85].forEach(m=>I.hn(.62,hz(m),.22,.6));sn(.62,.3,X(190,80,.08),E(.002,.07,.7));}],
    flip:[1.1,-14,1,1,()=>{nz(0,1,V([260,900,3200,1600],.9),.8,H(.22,1),1);sn(0,.8,V([90,180,300,220],.7),H(.15,.8,.6),[1,.7,.5,.35,.25,.15]);[[.05,72],[.12,79],[.19,84]].forEach(([t,m])=>I.ka(t,hz(m),.4));}],
    chomp:[.5,-14,3,0,i=>{hit(0,[[320+i*30,1,.022],[760,.7,.016],[1650,.4,.009]],1,.0006);sn(0,.14,X(240,110,.05),E(.0015,.03,.8),[1,.4,.2]);nz(0,.05,2400,.8,E(.0008,.008,.7),0);chew(.05,18,.3,1100,4200,.5);}],
    sk_chomp:[1.2,-12,1,1,()=>{vo(0,.34,[150,240,290,250],[.1,.7,1,.6],.8,{F:[[480,950,260,1],[1300,1800,380,.7],[2900,3300,700,.4]],tl:.45,jt:.03,br:.4},{ru:[32,.45],sb:.7,at:.02,re:.05});for(const[t,g]of[[.36,1],[.56,.8],[.76,.7]]){hit(t,[[300,1,.024],[720,.7,.017],[1600,.4,.01]],g,.0006);sn(t,.14,X(250,105,.05),E(.0015,.03,.8*g),[1,.4,.2]);nz(t,.04,2500,.8,E(.0008,.007,.6*g),0);}[[.38,79],[.58,84],[.78,88]].forEach(([t,m])=>I.ka(t,hz(m),.3));}],
    /* the straight track */
    turnup:[1.3,-14,1,2,()=>{[[0,72],[.07,76],[.14,79],[.21,83],[.28,86]].forEach(([t,m])=>{I.mb(t,hz(m),.6);I.ce(t,hz(m+12),.25);});nz(0,.7,V([500,1800,5200],.6),1,H(.45,.7,.4),0);shine(.3,.8,14,3600,8200,.08);}],
    hearton:[.9,-16,1,1,()=>{[[0,79],[.09,84],[.18,91]].forEach(([t,m])=>{I.ka(t,hz(m),.6);I.ce(t,hz(m),.4);});shine(.15,.5,9,4200,8600,.07);}],
    crunch:[.5,-14,2,0,i=>{hit(0,[[380+i*40,1,.02],[900,.6,.014]],1,.0008);nz(0,.16,X(3200,700,.12),.8,E(.001,.03),0);many(12,.01,.25,1.2,t=>nz(t,.03,R(1200,4200),1.6,E(.001,.005,R(.2,.6)),0));}],
  });
  for(const k in LOOP)S['l:'+k]=[LOOP[k][0],LOOP[k][1],1,0,LOOP[k][4],LOOP[k][2]];
  /* ---- the animals. Whose throat, then what each says: [start, length, pitch points, mouth points, level, changes] ---- */
  const TH={
    pig:{F:[[430,900,240,1],[1350,2250,400,.75],[3200,3700,700,.4]],tl:.62,br:.22,jt:.012},
    shiba:{F:[[620,1280,330,1],[1700,2650,520,.75],[4200,4700,900,.35]],tl:.6,br:.3,jt:.016},
    corgi:{F:[[420,880,250,1],[1150,1850,400,.7],[3000,3400,700,.3]],tl:.75,br:.32,jt:.016},
    cat:{F:[[700,1650,420,1],[2500,3700,650,.75],[6000,6800,1100,.3]],tl:.55,br:.05,jt:.005},
    bunny:{F:[[1300,2400,800,1],[4200,5000,1200,.55]],tl:.75,br:.2,jt:.014},
    lamb:{F:[[480,980,250,1],[1550,2100,370,.85],[3000,3400,600,.5]],tl:.55,br:.08,jt:.012},
    capybara:{F:[[750,1200,420,1],[2000,2500,600,.4]],tl:1.1,br:.12,jt:.008},
    redpanda:{F:[[1100,2200,650,1],[3700,4600,1000,.5]],tl:.7,br:.1,jt:.012},
    fox:{F:[[850,1850,460,1],[2500,3300,650,.8],[5000,5700,1000,.4]],tl:.5,br:.2,jt:.018},
    duckling:{F:[[2400,3900,1500,1],[6200,7400,1800,.25]],tl:1,br:.05,jt:.007},
    hedgehog:{F:[[1500,2700,900,1],[4400,5400,1300,.5]],tl:.9,br:.2,jt:.012},
    panda:{F:[[560,1180,300,1],[1450,2100,400,.7],[3100,3500,700,.35]],tl:.6,br:.12,jt:.014},
    otter:{F:[[1250,2500,750,1],[3500,4300,900,.6],[6500,7000,1300,.2]],tl:.5,br:.08,jt:.012},
    penguin:{F:[[1700,2500,800,1],[3900,4600,1000,.3]],tl:1.2,br:.12,jt:.006},
    deer:{F:[[760,1150,300,1],[2150,2600,420,.45],[3900,4200,800,.12]],tl:1.15,br:.1,jt:.007},
    croc:{F:[[640,1420,360,1],[1900,2700,520,.7],[4100,4700,900,.3]],tl:.5,br:.14,jt:.016},
    tiger:{F:[[470,1080,280,1],[1350,2050,400,.8],[3000,3500,700,.4]],tl:.5,br:.25,jt:.018},
  };
  const oink=(t,k,g)=>[[t,.09,[150*k,190*k,170*k],[.25,.6,.4],g,{ru:[44,.8],br:1.1,tl:.5}],[t+.075,.13,[380*k,560*k,680*k,590*k],[.3,.75,.55,.15],g,{y:[.8,1.15,1.2,1],br:.35}]];
  const bark=(t,k,g,d,o)=>[[t,.04,[300*k,420*k],[.1,.5],g*.5,{br:1.6,a:[.4,1,.3],at:.004,re:.02,ru:[70,.6]}],[t+.012,d||.115,[470*k,910*k,890*k,700*k,460*k],[.15,1,.8,.4,.1],g,{a:[.45,1,.82,.4,.08],at:.004,re:.03,sb:.3,jt:.024,br:.42,y:o?[.7,1,.95,.75,.6]:[1,1,1,.9,.8]}]];
  const clicks=(t,n,r,f,g,up)=>Array.from({length:n},(_,i)=>{const q=f*(1+(up||0)*i/n+.18*sin(i/n*PI));return[t+i/r*(1-.012*i),.03,[q*1.35,q,q*.8],[.7,.7,.3],g*(.45+.55*sin((i+1)/(n+1)*PI)),{at:.002,re:.02,br:.5}];});
  const twit=(t,n,st,f,g)=>Array.from({length:n},(_,i)=>{const q=f*(1+.05*i)*(i%2?.93:1.05);return[t+i*st,st*.8,[q*.78,q*1.12,q*.9],[.4,1,.4],g*(1-.06*i),{at:.006,re:.02}];});
  const yip=(t,k,g,d)=>[[t,d||.11,[560*k,1240*k,1430*k,1180*k,820*k],[.12,.9,1,.5,.06],g,{at:.005,re:.03,y:[1.1,1.3,1.2,1,.8]}]];
  const gek=(t,n,k,g)=>Array.from({length:n},(_,i)=>{const q=k*(1+.05*i)*(i&1?.94:1.04);return[t+i*.066,.046,[640*q,930*q,720*q],[.25,.8,.15],g*(.75+.25*i/n),{at:.003,re:.018,sb:.5,br:.6,jt:.03}];});   // a fox's stuttering "ack-ack-ack"
  const peep=(t,k,g,d)=>[t,d||.075,[2500*k,3550*k,3300*k],[.3,1,.25],g,{at:.012,re:.03}],quack=(t,k,g,d)=>[t,d||.09,[520*k,640*k,540*k],[.35,1,.4],g,{F:[[1050,1450,260,1],[2450,2850,380,1],[3900,4100,500,.4]],tl:.15,at:.006,re:.03,sb:.2,br:.15}];
  const snuf=(t,n,g,st)=>Array.from({length:n},(_,i)=>[t+i*(st||.095),.075,[190,240,200],[.2,.6,.25],g*(i&1?.7:1),{F:[[1150+i%2*350,1700+i%2*400,520,.8],[3100,3900,1000,.6]],br:4.5,ru:[38,.5],at:.012,re:.04}]),eek=(t,k,g,d)=>[t,d||.065,[2050*k,2900*k,2600*k],[.2,1,.2],g*1.6,{at:.01}];   // hedgehog: a busy nose, and a voice like a pin
  const meh=(t,d,k,g)=>[t,d,[640*k,900*k,930*k,850*k,700*k],[.08,.9,1,.8,.2],g,{tr:[12.5,.8],vb:[12.5,.045],sb:.3,at:.012,re:.05,y:[1.1,1.25,1.3,1.2,1]}];
  const wheek=(t,k,g,d)=>[t,d||.12,[1350*k,2550*k,2850*k,2100*k],[.2,1,.9,.2],g,{at:.007,re:.03,y:[1,1.2,1.2,1]}],chat=(t,n,k,g)=>Array.from({length:n},(_,i)=>{const q=k*(1+.12*sin(i*2.1));return[t+i*.058,.042,[1500*q,1950*q,1450*q],[.3,.9,.2],g*(.8+.2*(i&1)),{at:.003,re:.018,sb:.3,br:.3}];});
  const trill=(t,d,f,g,x)=>[t,d,f,[.3,.9,1,.9,.3],g,Object.assign({vb:[23,.095],tr:[23,.45],at:.02,re:.05},x)];
  const yelp=(t,k,g,d)=>[t,d||.12,[760*k,1080*k,800*k,430*k],[.15,1,.75,.12],g,{at:.006,re:.035,y:[1.2,1.3,1.1,.85],sb:.12}];   // a small crocodile's falling "yow"
  const chuff=(t,g,n)=>Array.from({length:n||3},(_,i)=>[t+i*.085,.08,[118,150,112],[.1,.45,.12],g*(1-.16*i),{F:[[420,640,260,1],[1300,1700,520,.7],[2900,3200,900,.4]],br:2.2,ru:[34,.7],at:.008,re:.045}]);   // a tiger's friendly snort
  const SAY={
    pig:{hello:oink(0,1,1),happy:[...oink(0,1,.9),...oink(.21,1.14,1)],jump:[[0,.22,[560,900,1150,1040],[.3,.9,.7,.3],1,{y:[1,1.2,1.25,1.1]}]],hurt:[[0,.36,[820,1420,1560,1300,760],[.5,1,1,.8,.3],1,{sb:.35,jt:.02,y:[1,1.2,1.2,1,.9]}]],win:[...oink(0,1.05,.8),...oink(.17,1.2,.9),[.36,.26,[620,980,1320,1240],[.3,.9,.8,.3],1,{y:[1,1.2,1.25,1.1]}]],sleepy:[[0,.24,[120,142,118],[.1,.35,.1],.8,{ru:[30,.6],br:.9,at:.05,re:.1}],[.32,.24,[112,132,104],[.1,.3,.08],.6,{ru:[27,.6],br:.9,at:.05,re:.1}]]},
    shiba:{hello:[[0,.17,[430,820,930,1060],[.12,.95,1,.45],1,{at:.006}]],happy:[...bark(0,1,.9),...bark(.17,1.09,1)],jump:bark(0,1.28,1,.1),hurt:[[0,.4,[880,1560,1450,1600,1150,640],[.5,1,1,1,.7,.15],1,{vb:[15,.035],sb:.3,re:.08}]],win:[...bark(0,1,.8),...bark(.15,1.1,.9),[.31,.5,[480,760,900,870,760,560],[.3,1,.75,.45,.35,.15],1,{y:[1,1,.8,.7,.65,.6],br:.15,re:.12}]],sleepy:[[0,.56,[520,740,900,760,520,390],[.08,.35,.9,1,.5,.08],.7,{br:.3,at:.06,re:.15,vb:[6,.012]}]]},
    corgi:{hello:[[0,.2,[260,470,540,620],[.08,.95,1,.4],1,{at:.008,y:[.7,1,1.05,1]}]],happy:[...bark(0,.56,.9,.14,1),...bark(.2,.61,1,.14,1)],jump:bark(0,.76,1,.12,1),hurt:[[0,.36,[540,900,860,640,420],[.4,1,1,.7,.15],1,{vb:[13,.03],sb:.25,re:.08}]],win:[...bark(0,.56,.8,.13,1),...bark(.17,.62,.9,.13,1),[.35,.44,[300,480,600,580,430],[.2,1,.7,.4,.15],1,{y:[1,1,.8,.7,.65],br:.15,re:.12}]],sleepy:[[0,.6,[330,470,560,470,330,250],[.08,.3,.9,1,.5,.08],.7,{br:.35,at:.06,re:.16}]]},
    cat:{hello:[[0,.42,[680,930,990,920,720],[.04,.6,.9,.6,.12],1,{y:[1.2,1.35,1.1,.85,.7],at:.03,re:.1}]],happy:[[0,.15,[430,500,590],[.1,.25,.3],.55,{ru:[27,.8],at:.02}],[.14,.27,[620,1010,1160,1060],[.2,.85,.75,.15],1,{y:[1.2,1.3,1.1,.8],re:.08}]],jump:[[0,.15,[760,1180,1290,1150],[.1,.8,.7,.15],1,{y:[1.2,1.3,1.2,1],at:.015}]],hurt:[[0,.34,[820,1330,1240,980,700],[.3,1,1,.7,.15],1,{sb:.25,jt:.014,y:[1.1,1.1,1,.85,.7],re:.08}]],win:[[0,.13,[560,760,820],[.1,.5,.3],.7,{ru:[27,.6]}],[.15,.46,[700,1080,1200,1120,860],[.1,.9,1,.7,.1],1,{y:[1.25,1.35,1.1,.85,.7],re:.12,vb:[7,.012]}]],sleepy:[[0,.5,[620,790,800,690,560],[.03,.4,.75,.5,.06],.7,{y:[1.1,1.2,1,.8,.7],br:.14,at:.07,re:.18}]]},
    bunny:{hello:[[0,.08,[1250,1720,1560],[.2,.9,.2],.8,{at:.012}],[.12,.1,[1400,1950,2150],[.2,1,.3],1,{at:.012}]],happy:[0,.1,.2].map((t,i)=>[t,.07,[1300+i*140,1800+i*150,1600+i*140],[.2,1,.2],.8+i*.1,{at:.012}]),jump:[[0,.1,[1300,2000,2350],[.2,1,.3],1,{at:.01}]],hurt:[[0,.2,[1700,2450,2250,1500],[.4,1,.9,.2],1,{vb:[24,.03]}]],win:[0,.085,.17,.28].map((t,i)=>[t,i>2?.16:.065,[1280+i*160,1780+i*180,1700+i*170],[.2,1,.3],.7+i*.1,{at:.012}]),sleepy:[[0,.26,[1250,1500,1350,1050],[.05,.5,.4,.05],.6,{br:.5,at:.06,re:.12}]]},
    lamb:{hello:[[0,.52,[340,430,450,435,370],[.03,.9,1,.85,.2],1,{tr:[8.6,.78],vb:[8.6,.03],at:.03,re:.1}]],happy:[[0,.36,[400,520,540,480],[.05,1,1,.3],1,{tr:[9.8,.78],vb:[9.8,.032],at:.02}]],jump:[[0,.17,[410,560,540],[.1,1,.5],1,{}]],hurt:[[0,.42,[440,620,600,520,400],[.3,1,1,.9,.2],1,{tr:[12,.65],vb:[12,.035],sb:.2}]],win:[[0,.18,[400,520,500],[.1,1,.5],.85,{}],[.22,.46,[440,600,620,570,460],[.1,1,1,.9,.2],1,{tr:[9.8,.78],vb:[9.8,.032],re:.1}]],sleepy:[[0,.55,[300,350,345,320,270],[.03,.5,.6,.4,.05],.7,{tr:[6.5,.5],vb:[6.5,.02],br:.25,at:.08,re:.16}]]},
    capybara:{hello:[...clicks(0,5,21,900,.8),[.27,.15,[950,1350,1750],[.3,.8,.3],.8,{br:.2}]],happy:clicks(0,11,23,860,1,.25),jump:[...clicks(0,3,24,1000,1,.5),[.12,.08,[1200,1650,1600],[.4,.8,.2],.7]],hurt:[[0,.26,[900,1500,1300,850],[.3,1,.8,.2],1,{ru:[40,.4]}]],win:[...clicks(0,8,24,880,.9,.4),[.34,.1,[1100,1600,1500],[.4,.9,.3],.8],[.47,.15,[1250,1800,2000],[.4,1,.3],1]],sleepy:clicks(0,7,13,640,.7,-.2)},
    redpanda:{hello:[...twit(0,2,.085,1350,.8),[.18,.15,[1100,1550,1900],[.4,1,.4],1]],happy:twit(0,5,.078,1500,1),jump:twit(0,2,.075,1750,1),hurt:[[0,.36,[1350,2250,2150,1900,1200],[.4,1,1,.8,.2],1,{vb:[21,.05],tr:[21,.4]}]],win:[...twit(0,5,.07,1450,.85),[.37,.24,[1500,2100,2350,2100],[.4,1,1,.3],1,{vb:[19,.045],tr:[19,.4]}]],sleepy:[[0,.12,[900,950,880],[.3,.5,.2],.3,{br:1.6,at:.03,re:.06}],[.14,.34,[1050,1200,1050,850],[.1,.5,.4,.08],.6,{tr:[11,.5],br:.25,re:.14}]]},
    fox:{hello:[...yip(0,.92,.8),[.15,.24,[760,1320,1240,900,640],[.15,1,.9,.5,.08],1,{y:[1.1,1.3,1.1,.85,.7],at:.01,re:.08}]],happy:[...gek(0,5,1,.8),...yip(.35,1.1,1)],jump:yip(0,1.25,1,.12),hurt:[[0,.4,[980,1900,1780,1920,1300,760],[.4,1,1,1,.6,.1],1,{sb:.4,jt:.026,vb:[19,.03],y:[1.1,1.2,1.2,1.1,.9,.8],re:.09}]],win:[...gek(0,4,1.05,.7),...yip(.28,1,.85),...yip(.42,1.12,.9),[.57,.36,[700,1450,1620,1500,1050],[.15,1,1,.7,.1],1,{y:[1.1,1.3,1.2,1,.7],re:.12}]],sleepy:[[0,.5,[900,1220,1130,860,620],[.05,.4,.8,.5,.05],.7,{br:.35,at:.06,re:.16,vb:[7,.015],y:[1.2,1.2,1,.8,.7]}]]},
    duckling:{hello:[peep(0,.95,.8),peep(.12,1.05,1),quack(.25,1,.55,.1)],happy:[0,.1,.2,.31].map((t,i)=>peep(t,[1,1.08,.98,1.14][i],.8+i*.07)),jump:[peep(0,1.12,1,.1)],hurt:[[0,.13,[3900,3500,2700],[.8,1,.3],1,{at:.006}],[.16,.2,[4000,3450,2900,2300],[.6,1,.7,.1],.9,{vb:[26,.03]}]],win:[...[0,.085,.17,.255].map((t,i)=>peep(t,1+i*.05,.8,.066)),quack(.36,1.05,.6),quack(.48,1.2,.7,.14)],sleepy:[[0,.15,[2500,2850,2600],[.1,.6,.1],.6,{at:.04,re:.07,br:.12}],[.24,.24,[2550,2700,2300,2000],[.1,.55,.35,.04],.5,{at:.05,re:.12,br:.15}]]},
    hedgehog:{hello:[...snuf(0,3,.8),eek(.31,1,.55)],happy:[...snuf(0,2,.7,.085),eek(.19,.95,.6),eek(.28,1.06,.6),eek(.37,1.14,.7,.08)],jump:[eek(0,1.12,1,.09)],hurt:[[0,.2,[2300,3300,3100,2100],[.4,1,.9,.2],.8,{vb:[25,.04]}],...snuf(.22,2,.8,.08)],win:[...snuf(0,3,.7,.08),eek(.27,1,.6),eek(.35,1.1,.65),eek(.43,1.2,.7),eek(.52,1.28,.8,.13)],sleepy:[...snuf(0,1,.7),...snuf(.2,1,.6),[.36,.22,[1900,2150,1700],[.08,.5,.06],.3,{at:.05,re:.1,br:.3}]]},
    panda:{hello:[meh(0,.14,.9,.75),meh(.18,.3,1,1)],happy:[meh(0,.11,1,.8),meh(.14,.11,1.1,.9),meh(.28,.2,1.22,1)],jump:[[0,.21,[560,640,690,1360,1500,1250],[.2,.6,.7,1,.8,.2],1,{sb:.15,y:[1,1.1,1.2,1.3,1.2,1]}]],hurt:[[0,.42,[800,1500,1440,1520,1050,700],[.3,1,1,1,.6,.1],1,{tr:[17,.5],vb:[17,.035],sb:.25,y:[1,1.2,1.2,1.2,1,.9],re:.08}]],win:[meh(0,.11,1,.75),meh(.14,.11,1.12,.85),[.28,.44,[600,720,1360,1480,1400,900],[.2,.7,1,1,.9,.15],1,{tr:[13,.6],vb:[13,.035],y:[1,1.1,1.25,1.25,1.1,.9],re:.1}]],sleepy:[[0,.5,[520,660,640,560,430],[.04,.5,.7,.35,.04],.7,{tr:[8,.4],br:.3,at:.07,re:.16}]]},
    otter:{hello:[wheek(0,.9,.8),wheek(.16,1,1,.16)],happy:[...chat(0,5,1,.7),wheek(.31,1,.9),wheek(.45,1.12,1,.1)],jump:[wheek(0,1.15,1,.11)],hurt:[[0,.34,[1700,3000,2800,3050,2200,1400],[.4,1,1,1,.7,.1],1,{vb:[22,.035],sb:.2,y:[1,1.2,1.2,1.2,1,.9]}]],win:[...chat(0,4,1.08,.65),wheek(.25,.95,.8,.1),wheek(.37,1.05,.9,.1),wheek(.49,1.12,1,.2)],sleepy:[[0,.42,[1350,1800,1650,1250,980],[.05,.5,.6,.3,.04],.65,{br:.3,at:.06,re:.15,y:[1,1.1,1,.85,.8]}]]},
    penguin:{hello:[trill(0,.42,[1650,2000,2150,2050,1750],1)],happy:[trill(0,.17,[1750,2150,2250,2050,1900],.8),trill(.2,.26,[1950,2400,2550,2450,2100],1)],jump:[[0,.15,[1700,2450,2700],[.3,1,.3],1,{at:.012}]],hurt:[trill(0,.38,[2700,2650,2300,1900,1450],1,{vb:[17,.12],br:.2})],win:[trill(0,.15,[1700,2050,2150,2050,1900],.75),trill(.17,.15,[1900,2300,2400,2300,2100],.85),trill(.34,.44,[2100,2600,2800,2700,2200],1,{re:.12})],sleepy:[trill(0,.5,[1650,1800,1720,1500,1250],.6,{vb:[12,.05],tr:[12,.5],at:.07,re:.16,br:.3})]},
    deer:{hello:[[0,.24,[640,860,880,790,680],[.06,.7,.85,.5,.08],1,{at:.025,re:.09,y:[1.1,1.25,1.2,1,.85]}]],happy:[[0,.13,[700,930,860],[.1,.8,.15],.8,{at:.018,y:[1.1,1.25,1]}],[.18,.19,[760,1060,1080,900],[.1,.9,.7,.1],1,{at:.018,re:.07,y:[1.1,1.3,1.2,1]}]],jump:[[0,.13,[780,1120,1150],[.1,.9,.2],1,{at:.014,y:[1.1,1.3,1.2]}]],hurt:[[0,.38,[820,1260,1220,1060,760],[.25,1,1,.7,.1],1,{vb:[11,.03],sb:.12,y:[1.1,1.2,1.2,1.1,.9],re:.1}]],win:[[0,.12,[720,960,900],[.1,.8,.2],.8,{at:.015}],[.15,.12,[800,1080,1000],[.1,.85,.2],.9,{at:.015}],[.31,.34,[860,1180,1260,1200,940],[.1,.9,1,.7,.08],1,{at:.02,re:.11,vb:[7,.015],y:[1.1,1.3,1.25,1.1,.9]}]],sleepy:[[0,.44,[580,720,700,610,520],[.03,.4,.55,.3,.03],.65,{br:.3,at:.07,re:.16,y:[1,1.1,1,.85,.75]}]]},
    croc:{hello:[yelp(0,.92,.8),yelp(.17,1.02,1,.17)],happy:[yelp(0,1,.8,.09),yelp(.12,1.1,.9,.09),yelp(.24,1.2,1,.13)],jump:[yelp(0,1.3,1,.13)],hurt:[[0,.36,[1150,1500,1250,860,520,380],[.4,1,1,.8,.4,.08],1,{ru:[36,.35],sb:.35,y:[1.2,1.25,1.1,1,.8,.7],re:.08}]],win:[yelp(0,1,.7,.08),yelp(.1,1.12,.8,.08),yelp(.2,1.25,.9,.08),[.33,.38,[520,900,1180,1050,720],[.15,.9,1,.8,.1],1,{ru:[29,.35],sb:.4,y:[1.1,1.3,1.25,1,.8],re:.1}]],sleepy:[[0,.42,[150,175,160,130],[.08,.4,.35,.05],.7,{ru:[21,.75],br:.6,at:.06,re:.14}],[.46,.3,[520,600,430],[.05,.4,.05],.45,{br:.4,at:.05,re:.12}]]},
    tiger:{hello:[...chuff(0,.8),[.3,.34,[270,430,470,400,290],[.08,.9,1,.6,.1],1,{ru:[33,.35],sb:.5,y:[1.2,1.2,1,.8,.7],re:.09}]],happy:[...chuff(0,1,4),[.36,.16,[380,600,640,540],[.15,.9,.7,.1],.9,{sb:.25,y:[1.2,1.25,1,.85]}]],jump:[[0,.2,[360,620,680,560],[.15,1,.8,.12],1,{ru:[38,.3],sb:.4,y:[1.1,1.2,1.1,.9]}]],hurt:[[0,.42,[480,860,820,700,460,300],[.3,1,1,.8,.5,.1],1,{ru:[41,.35],sb:.6,jt:.024,y:[1.2,1.2,1.1,1,.8,.7],re:.09}]],win:[...chuff(0,.6,2),[.2,.62,[230,380,440,430,360,250],[.1,.8,1,1,.6,.08],1,{ru:[31,.5],sb:.8,br:.45,jt:.026,y:[1.1,1.1,1,.95,.85,.7],re:.14}]],sleepy:[[0,.46,[260,360,350,280,200],[.05,.6,.8,.4,.05],.7,{br:.6,ru:[24,.3],at:.07,re:.16,y:[1.1,1,.9,.8,.7]}],...chuff(.52,.35,2)]},
  };
  for(const k in SAY)for(const q in SAY[k]){const l=SAY[k][q];S['v:'+k+':'+q]=[max(...l.map(z=>z[0]+z[1]))+.02,q==='sleepy'?-23:q==='win'||q==='hurt'?-15:-17,1,1,()=>{for(const[t,d,f,m,g,x]of l)vo(t,d,f,m,g,TH[k],x);}];}
  /* ---- the tunes. A section (a letter of form) has its chords, c: one word for each bar, a comma halves the bar; and a line for each player. A line that starts with | is written out note by note:
     C is middle C, c an octave up, c' two; z a rest; _ ^ flat and sharp; a number = length in eighths (sixteenths when u is 1); - ties. Any other line is a pattern for one bar (more with spaces between), 8 or 16 steps:
     x chord or hit, v light strum back, o soft hit, 1-9 one note of the chord, r root, f fifth, o octave, a a step into the next root. mix: [level, from which mood on, left-right, middle note or shift] ---- */
  const TUNE = {
    farm:{
      bpm:132,form:'IADBACE',go:1,g:1.65,sw:[2,.54],
      mix:{wh:[.62,0,.12],mb:[.5,0,-.28],mb2:[.26,.35,-.28,66],cl:[.36,.5,.3,-12],pz:[.6,0,.2],pz2:[.34,0,-.1,50],uk:[.3,0,-.35,68],bs:[.62,0,0,38],bt:[.3,0,.15],sh:[.3,0,.35],kk:[.55,.25,0],cp:[.3,.6,-.2],wb:[.24,.3,.4],cy:[.25,.2,0]},
      all:{bs:'r...f..a',pz2:'r...f...',uk:'..x..vx.',bt:'o.ooxoo.o.ooxoo. o.ooxoo.o.ooxooo',sh:'xoxoxoxo',kk:'x...x... x...x... x...x... x..xx.x.',cp:'..x...x.',mb2:'1.3.2.3.'},
      I:{c:'C F,G',mb2:0,wh:'|z8|z4 z c d e|',mb:'|c2e g2e a2|z8|',cp:'..x...x. ..x...xx'},
      A:{c:'C Em,Am F C,G C Em,D7 C/G,G7 C',wh:"|c2e g2e a2|g4 z c d e|f2a c'2a g2|e4 z4|c2e g2e a2|g4 z c' b a|g2e f2d B2|c4 z4|",cl:"|e6 z2|z e d B c2 e2|f4 a2 z2|z c e g f d B d|e6 z2|z e g b a2 ^f2|e3 d3 f2|e c' g e c2 z2|",wb:'................ ..x..x....x.x...'},
      D:{c:'C Em,Am F C,G C Em,D7 C/G,G7 C',mb:"|c2e g2e a2|g4 z c d e|f2a c'2a g2|e2c' g2e d2|c2e g2e a2|g4 z c' b a|g2e f2d B2|c2g e2g c'2|",mb2:0,pz:"|c2e g2e a2|g4 z4|f2a c'2a g2|e4 z4|c2e g2e a2|g4 z4|g2e f2d B2|c4 z4|",wh:"|g4 e'4|b4 c'2 e'2|c'6 z2|z e' d' c' b2 g2|g4 e'4|b4 a4|g4 b4|c'4 z4|",wb:'..x..x....x.x...'},
      B:{c:'F C/E Dm7 C F G Am,D7 G',wh:"|a4- a g f a|g4- g f e g|f4- f e d f|e6 z2|a4- a g f a|b4- b a g b|c'2b c'2d' e'2|d'4 z4|",cl:"|z c' a f c'2 a2|z c' g e c'2 g2|z a f d a2 f2|z g e g c2 e2|z c' a f c'2 a2|z d' b g d'2 g2|e4 ^f2 a2|g2 z2 b2 d'2|",bs:'r..r..f. r..r..f. r..r..f. r..r..fa',uk:'x..vx.xv',cy:'x....... ........ ........ ........'},
      C:{c:'Am Em F C Am D7 G G7',pz:"|e2e d c2A2|B2B A G2E2|A2A B c2A2|G4 z4|e2e d c2A2|d2d e ^f2d2|g2g a b2g2|d' z b z g z f z|",mb:"|z8|z8|z8|z2 c' g e c' g2|z8|z8|z8|z8|",mb2:0,uk:'......x.',pz2:'r...f...',bs:'r...f...',bt:'....o.......o...',sh:0,wb:'x.o.x.o.',cp:0,kk:'x.......'},
      E:{c:'F C/E Dm7 C F G Am,D7 G',wh:"|a4- a g f a|g4- g f e g|f4- f e d f|e2 z g c'2 g2|a4- a g f a|b4- b a g b|c'2b c'2d' e'2|d'4 z G A B|",mb:"|z4 z c' a f|z4 z g e c|z4 z a f d|z8|z4 z c' a f|z4 z d' b g|c'2b c'2d' e'2|d'2b g2d B2|",cl:"|c'6 a2|c'6 g2|a4 d4|c4 e4|c'6 a2|d'6 g2|e4 ^f2 a2|g2 z2 b2 d'2|",bs:'r..r..f. r..r..f. r..r..f. r..r..fa',uk:'x..vx.xv',wb:'..x..x....x.x...',cy:'x....... ........ ........ ........'},
    },
    lobby:{
      bpm:92,form:'ADBD',tr:-7,g:1.75,sw:[4,.6],
      mix:{ka:[.5,0,.1,12],wh:[.42,0,-.1,12],cl:[.26,0,.25],uk:[.34,0,-.3,66],ce:[.13,0,.35,84],bs:[.55,0,0,38],bw:[.24,0,.1],sh:[.14,0,.3],mb:[.24,0,-.2]},
      all:{uk:'1.324.32',bs:'r....rf.',bw:'..x...x.',sh:'o.o.o.o.'},
      A:{c:'CM7 Em7,Am7 FM7 C,G C Em7,D7 C/G,G7 C',ka:"|c2e g2e a2|g6 z2|f2a c'2a g2|e6 z2|c2e g2e a2|g4 z c' b a|g2e f2d B2|c6 z2|"},
      D:{c:'CM7 Em7,Am7 FM7 C,G C Em7,D7 C/G,G7 C',wh:"|c2e g2e a2|g6 z2|f2a c'2a g2|e6 z2|c2e g2e a2|g4 z c' b a|g2e f2d B2|c6 z2|",cl:'|e8|g4 e4|a8|g4 d4|e8|g4 ^f4|e3 d5|e6 z2|',ce:'....3.5. ..5.3...'},
      B:{c:'FM7 Em7 Dm7 CM7 FM7 G Am7,D7 G',wh:"|a6 g f|g6 f e|f4- f e d f|e6 z2|a6 g f|b4- b a g b|c'4 d'2 e'2|d'6 z2|",mb:"|z2 c'2 a2 c'2|z2 b2 g2 b2|z2 a2 f2 a2|z2 b2 g2 e2|z2 c'2 a2 c'2|z2 d'2 b2 d'2|z2 e2 ^f2 a2|g2 b2 d'2 z2|"},
    },
    beach:{
      bpm:126,form:'IAABDCB',go:1,u:1,sig:{B:-1},g:1.55,
      mix:{sp:[.6,0,.1],sp2:[.34,.15,-.35],wh:[.4,.5,.3],mb:[.42,0,-.2],uk:[.27,0,-.35,67],bs:[.66,0,0,40],cg:[.36,0,.3],sh:[.26,0,.4],gu:[.2,.3,-.4],kk:[.5,.25,0],cp:[.32,.6,-.15],ag:[.13,.45,.45],cy:[.22,.2,0]},
      all:{bs:'r..f..o.',uk:'x.xv.vxv',cg:'o..ox.oo..o.x.ox',sh:'xoxoxoxo',gu:'x..ox..o',kk:'x.x.x.x.',cp:'..x...x.',ag:'x..x..x...x.x...'},
      I:{c:'F C7',sp:'|f3c3A2 c3A3F2|G2B2c2e2 g4z4|',cy:'x.......'},
      A:{c:'F Dm Bb C F Dm Gm,C7 F',sp:'|f3f3e2 c3A3c2|d3d3c2 A3F3A2|B3B3A2 G3A3B2|c6z2 z2c2d2e2|f3f3g2 a3f3c2|d3d3e2 f3d3A2|B3A3G2 c3B3G2|F6z2 z8|',wh:"|a12z4|f12z4|d8f8|g8e4g4|a12c'4|a8f8|g8b4g4|a12z4|",mb:'|z16|z16|z16|z16|z16|z16|z16|z4c2A2 c2d2f4|'},
      B:{c:'Bb C Am Dm Bb C7 F C7',wh:'|d6f6g4|e6g6a4|a6g6e4|f12z4|d6f6g4|e6g6b4|a8 z2f2g2a2|g12z4|',sp2:"|z8 z2b2f2d2|z8 z2g2e2c2|z8 z2c'2a2e2|z2a2f2d2 A8|z8 z2b2f2d2|z8 z2g2e2c2|z8 z8|z2g2e2c2 B2c2d2e2|",mb:'1.3.2.3.',bs:'r..r..f.',cy:'x....... ........ ........ ........'},
      D:{c:'F Dm Bb C F Dm Gm,C7 F',mb:'|f3f3e2 c3A3c2|d3d3c2 A3F3A2|B3B3A2 G3A3B2|c6z2 z2c2d2e2|f3f3g2 a3f3c2|d3d3e2 f3d3A2|B3A3G2 c3B3G2|F6z2 z8|',sp:'|a12z4|z4f2d2 f4z4|z4d2f2 b4z4|z2g2e2c2 e8|a12z4|z4f2a2 d4z4|z8 e4c4|f2A2c2f2 a4z4|'},
      C:{c:'F Eb Bb F F Eb Bb C7',sp:"|f2c2A2c2 f2c2A4|_e2B2G2B2 _e2B2G4|d2B2F2B2 d2f2b4|a2f2c2f2 a4z4|f2c2A2c2 f2c2A4|_e2B2G2B2 _e2B2G4|d2B2F2B2 d2f2b4|g2e2c2e2 g2b2c'4|",bs:'r..r..r.',uk:'........',cg:'x..xo.x.x..xo.xx'},
    },
    snow:{
      bpm:138,form:'IADBACB',go:1,sig:{F:1},sw:[4,.59],g:1.75,
      mix:{ce:[.52,0,.1],ce2:[.17,.3,.35,82],cl:[.42,0,-.15],cl2:[.3,.5,-.3,-12],mb:[.4,0,.25],pz:[.4,0,-.2,64],pz2:[.5,0,0,43],bs:[.55,.2,0,40],jb:[.3,0,.3],wb:[.2,0,-.35],bt:[.26,.3,.1],kk:[.48,.4,0],tr:[.22,.55,.4],cy:[.22,.2,0]},
      all:{pz2:'r...f...',pz:'..x...x.',bs:'r...f..a',jb:'xoxoxoxo',wb:'x.oxx.ox',bt:'..x...x.',kk:'x...x...',tr:'x.......'},
      I:{c:'G Am7,D7',ce:"|g2b d'2b g2|a2c' d'2^c' d'2|",cy:'x.......'},
      A:{c:'G Bm7 CM7 Am7,D7 G E7 Am7,D7 G',ce:"|z d g a b2g2|a2f d f4|z e g a b2g2|a4 z4|z d g a b2d'2|c'2b ^g e4|a2b c' a2f2|g4 z4|",cl2:"|d8|f6 d2|e8|c'4 f4|d8|^g4 b4|e4 f4|g2 d2 B2 z2|",mb:"|z8|z4 z d f a|z8|z a c' d' c' a f2|z8|z4 z b ^g e|z8|z b d' b g2 z2|"},
      D:{c:'G Bm7 CM7 Am7,D7 G E7 Am7,D7 G',cl:"|z d g a b2g2|a2f d f4|z e g a b2g2|a4 z4|z d g a b2d'2|c'2b ^g e4|a2b c' a2f2|g4 z4|",ce:"|d'4 b4|z4 z d' f' d'|e'4 g'4|z e' d' c' a2 z2|d'4 b4|z4 z e' d' b|c'4 a4|b2 d'2 g'2 z2|"},
      B:{c:'Em Bm C G Am G/B C D7',cl:"|g3f e2B2|f3e d2B2|e3d c2e2|d6z2|c3d e2c2|d3g b2g2|a2g a2b c'2|a4 z2 d2|",ce2:'..3.5.3.',mb:"|z4 z e' b g|z4 z d' b f|z4 z g e c|z2 b g d2 z2|z4 z c' a e|z4 z d' b g|z8|z a c' a f2 z2|",cy:'x....... ........ ........ ........'},
      C:{c:'Em Em Am Em C B7 Em D7',mb:"|e2e f g2e2|b2b a g2e2|a2a b c'2a2|b4 z4|c'2c' b a2g2|f2f g a2f2|g2f e ^d2e2|d z f z a z c' z|",ce:"|z8|z8|z8|z e' b g e2 z2|z8|z8|z8|z8|",bs:'r...r...',wb:'x.o.x.o.',tr:0},
    },
    town:{
      bpm:124,form:'IADBACB',go:1,u:1,g:1.4,sw:[2,.55],
      mix:{dz:[.44,0,.1],gz:[.5,0,-.15],gz2:[.33,0,-.35,66],gz3:[.36,.1,.35],cl:[.3,.5,.25,-12],bs:[.62,0,0,40],kk:[.6,0,0],cp:[.32,.3,-.1],sh:[.22,0,.35],wb:[.24,.15,.4],tm:[.3,.55,-.2],gg:[.24,.1,.3],rm:[.22,0,-.25]},
      all:{gz2:'1.3.4.3.2.3.4.3.',bs:'r..r..r...f.r.a.',kk:'x.....x.x.......',cp:'....x.......x...',sh:'x.ooxoo.x.ooxooo',wb:'..x..o....x..x.o',rm:'....x.......x...',tm:'x.....x...x.....'},
      I:{c:'Am Em',gz:"|A,2E2A2c2 e2a2c'2e'2|d'2b2a2g2 e2d2B2G2|",gz2:0,gg:'x...............'},
      A:{c:'Am Am FM7 G Am C FM7,Gs Am',dz:"|e6g2 a4g2e2|d3e3d2 c2A2z4|c6d2 e4d2c2|d12z4|e6g2 a4c'2a2|g3a3g2 e2d2z4|c2d2e4 d2c2A2G2|A12z4|",gz3:"|z16|z12a2e2|z16|z4g2d2 e2g2d'4|z16|z12g2c'2|z16|z4a2e2 c'2a2e'4|",cl:'|e12c4|A8 c4e4|f8 a8|g8 d4B4|e12a4|g8 e8|a8 g4d4|e12z4|',gg:'x............... ................ ................ ................'},
      D:{c:'Am Am FM7 G Am C FM7,Gs Am',gz:"|e6g2 a4g2e2|d3e3d2 c2A2z4|c6d2 e4d2c2|d8 g2d2e2g2|e6g2 a4c'2a2|g3a3g2 e2d2z4|c2d2e4 d2c2A2G2|A12z4|",dz:"|z16|z8 z4a2g2|a12g2e2|g12z4|z16|z8 z4g2a2|c'8 d'4g4|a12z4|"},
      B:{c:'F Gs Em Am F Gs C Dm,Em',dz:"|a4a2g2 a4c'4|d'4c'2a2 g8|g4g2e2 g4a4|e12z4|a4a2g2 a4c'4|d'4e'2d'2 c'2a2g4|e4g2a2 g2e2d2c2|d8e8|",cl:"|c'8 a8|g8 d'8|b8 g8|c'8 a4e4|c'8 a8|g8 d'8|g8 e8|f8 g8|",gz3:"|z16|z8 z2g2a2d'2|z16|z4a2e'2 c'2a2e4|z16|z16|z16|z2a2f2d2 z2b2g2e2|",bs:'r..r..r.r..r.fa.',gg:'x............... ................ ................ ................'},
      C:{c:'Am Em F C Dm Am F,G Am',gz:"|A2e2a2e2 c'2a2e2c2|E2B2e2B2 g2e2B2G2|F2c2f2c2 a2f2c2A2|C2G2c2e2 g4z4|D2A2d2f2 a2f2d2A2|A2e2a2e2 c'2a2e4|f2a2c'2a2 g2b2d'2g'2|e'4d'2c'2 a8|",gz2:0,dz:'|z16|z16|z16|z8 g4a4|z16|z16|z16|z8 z2e2g2a2|',kk:'x...............',cp:0,rm:'........x.......',bs:'r.......r.......'},
    },
    forest:{   // twelve eighths in a bar (u = 4/3): a canter, in a minor key with a bright sixth
      bpm:120,form:'IADBACB',go:1,u:4/3,g:1.36,
      mix:{oc:[.54,0,.08],cl:[.36,0,-.2,-12],cl2:[.26,.45,-.3,-12],lm:[.5,0,.3],lm2:[.34,0,-.28,60],pz:[.3,.35,.35,64],db:[.6,0,0,38],ud:[.42,0,-.15],bo:[.34,.15,.35],sh:[.3,0,.4],wb:[.17,.3,-.45],rm:[.15,.55,.2],kk:[.5,.25,0],tm:[.26,.6,-.2],cy:[.2,.2,0]},
      all:{db:'r..r.rf..r.a',lm2:'1.32.31.42.3',pz:'...x.....x..',ud:'x....ox..o.. x....ox.oo..',bo:'..oo.x..oo.x ..oo.x..oxox',sh:'x.ox.ox.ox.o',wb:'x..o.ox..o..',rm:'...x.....x..',kk:'x.....x.....',tm:'x..........x x.....x..x.x'},
      I:{c:'Dm C,G',lm:"|d2a d'2a f2a d2f|e2g c'2g d2g b2d'|",lm2:0,oc:"|z12|z6 z3 d'2a|",pz:0,cy:'x...........'},
      A:{c:'Dm C Dm G Dm F C,Am Dm',oc:"|d'3 a3 g2f e2d|e3 g6 z3|d2e f2g a3 c'3|b9 a2g|a3 d'3 f'3 e'2d'|c'3 a3 f3 a3|g2f e2d c2d e2c|d9 z3|",cl2:"|f9 e3|g9 e3|f6 e6|d6 g6|f9 a3|a6 c'6|e6 c6|d9 z3|",lm:"|z12|z6 z3 g2c'|z12|z3 d2g b2d' g'3|z12|z6 z3 f2a|z12|z3 a2f d2f a3|"},
      D:{c:'Dm C Dm G Dm F C,Am Dm',lm:"|d'2d' a2a g2f e2d|e2e g2g c'3 g3|d2e f2g a2a c'2c'|b2b d'2b g3 a2g|a2a d'2d' f'2f' e'2d'|c'2c' a2a f2g a2c'|g2f e2d c2d e2c|d2f a2d' d3 z3|",oc:"|z12|z6 z3 e'2c'|a9 z3|z6 z3 d'2b|a12|c'9 z3|z12|z6 z3 a2d'|",cl:"|f6 a6|g6 e6|f6 a6|g9 b3|a6 f6|a6 f6|e6 c6|d9 z3|",lm2:0,pz:'..x..x..x..x'},
      B:{c:'Bb F C Dm Bb F G A7',oc:"|f3 _b3 d'3 c'2_b|c'3 a6 f2a|g3 c'3 e'3 d'2c'|d'9 z3|f3 _b3 d'3 f'3|e'2d' c'2a f3 a3|g2a b2c' d'3 b3|^c'6 e'3 z3|",cl:"|d9 f3|f9 c3|e9 g3|f6 a6|d9 f3|a9 f3|b6 g6|a6 g3 e3|",lm:"|z12|z6 z3 c'2f'|z12|z3 a2f d2f a3|z12|z12|z12|z3 a2^c' e'2^c' a3|",db:'r..r..f..r.a',cy:'x........... ............ ............ ............'},
      C:{c:'Dm G/D Dm G/D Am C Bb A7',cl:"|d'9 e'2f'|g'6 d'6|f'3 e'2d' a6|b9 z3|a3 e3 c'3 b2a|g6 e'3 c'3|d'3 c'2_b a3 f3|e9 z3|",oc:"|z12|z12|z12|z3 d'3 b2d' g'3|z12|z12|z12|z6 a2^c' e'3|",lm:0,lm2:'1..3..2..3.4',db:'r.....f.....',ud:'x....o......',bo:'..o..o..o..o',sh:0,pz:0,kk:'x...........',wb:'x..o..x..o.o',rm:0,tm:0},
    },
    win:{
      bpm:132,form:'AB',g:1.4,
      mix:{hn:[.4,0,.05],hn2:[.24,0,-.3],ce:[.3,0,.35],mb:[.4,0,-.25],bs:[.62,0,0,38],tm:[.5,0,0],bt:[.3,0,.2],cp:[.34,0,-.15],cy:[.28,0,.2],sh:[.24,0,.35],kk:[.5,0,0]},
      all:{bs:'r.r.f.ra',tm:'x...x.xx',kk:'x...x...',bt:'x.oox.oox.oox.xx',cp:'..x...x.',sh:'xoxoxoxo',mb:'1.3.2.3.'},
      A:{c:'C F G C C F G C',hn:"|c2c c e2g2|a3g a2c'2|b3a g2d2|e6z2|c2c c e2g2|a3b c'2d'2|d'2c' b d'2b2|c'6z2|",hn2:'|e8|f4 a4|g8|c6z2|e8|f4 a4|g4 f4|e6z2|',ce:"|z8|z8|z8|z g c' e' g'2z2|z8|z8|z8|z g c' e' g'2z2|",cy:'x....... ........ ........ ........'},
      B:{c:'Am Em F C Dm G C,F C',hn:"|e2a a c'2a2|b2g g e4|f2a a c'2a2|g6z2|f2f e d2f2|g2a b d'2b2|c'2g g a2c'2|c'4z G G2|",ce:"|c'8|b8|a8|z g c' e' g'2z2|a8|b8|c'4 f'4|e'6z2|"},
    },
    result:{
      bpm:104,form:'AB',tr:5,g:1.7,sw:[4,.58],
      mix:{mb:[.48,0,-.15],wh:[.4,0,.15],ka:[.24,0,.3],uk:[.32,0,-.3,66],bs:[.55,0,0,38],bw:[.22,0,.1],sh:[.18,0,.35],wb:[.1,0,.4]},
      all:{uk:'1.32.v3.',bs:'r..r..f.',bw:'..x...x.',sh:'o.oxo.ox'},
      A:{c:'CM7 Am7 Dm7 G7 Em7 Am7 F,G C',mb:'|e3g- g2e2|c6z2|d3f- f2d2|B6z2|g3b- b2g2|e6c2|a2g f d2B2|c6z2|',ka:"|z8|z2 e g c'2z2|z8|z2 d f b2z2|z8|z2 g a c'2z2|z8|z g e g c'2z2|"},
      B:{c:'CM7 Am7 Dm7 G7 Em7 Am7 F,G C',wh:"|e3g- g2e2|c4 e2a2|a3g- g2f2|d6z2|g3b- b2d'2|c'4 b2a2|a2g f d2B2|c6z2|",mb:'|c2z2 G2z2|A2z2 E2z2|A2z2 A2z2|G2z2 B2z2|B2z2 B2z2|G2z2 A2z2|A2z2 G2z2|G2c2 e2z2|',wb:'..o...o.'},
    },
  };
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, KIND = { m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [4, 7, 11, 14], s: [0, 5, 7] }, up = (n, lo) => lo + ((n - lo) % 12 + 12) % 12, key = x => NOTE[x[0]] + (x[1] === 'b' ? -1 : 0);
  const chord = s => { const [a, b] = s.split('/'), [, r, q] = /^([A-G]b?)(.*)$/.exec(a), n = key(r); return { b: b ? key(b) : n, f: b ? n : n + 7, p: (KIND[q] || [0, 4, 7]).map(x => n + x) }; };   // b = bass note, f = the other note the bass uses
  /* a written line -> [start, key number, length], in sixteenths */
  const abc = (s, u, sig) => { const r = []; let t = 0, tie = ''; const re = /([_^=]?)([A-Ga-gz])([,']*)(\d*)(-?)/g; let m; while ((m = re.exec(s))) { const d = (+m[4] || 1) * u, c = m[2].toUpperCase(); if (c !== 'Z') { const n = 60 + NOTE[c] + (m[2] === c ? 0 : 12) + (m[1] ? '_=^'.indexOf(m[1]) - 1 : sig[c] || 0) + (m[3][0] === ',' ? -12 : 12) * m[3].length, l = r[r.length - 1]; if (tie && l && l[1] === n) l[2] += d; else r.push([t, n, d]); } tie = m[5]; t += d; } r.end = t; return r; };
  /* a tune -> bars of [when, player, key number, level, length, from which mood, speed, seconds late] */
  function score(T) {
    if (T.bars) return T; T.bars = []; const tr = T.tr || 0, sig = T.sig || {}, sc = Object.keys(NOTE).map(k => (NOTE[k] + (sig[k] || 0) + tr + 24) % 12);
    [...T.form].forEach((id, si) => {
      const q=Object.assign({},T.all,T[id]),ch=q.c.split(' ').map(b=>b.split(',').map(chord)),next=chord(T[T.form[si+1]||T.form[T.go||0]].c.split(/[ ,]/)[0]),n0=T.bars.length;if(si===(T.go||0))T.from=n0;ch.forEach(()=>T.bars.push([]));const add=(t,...e)=>{t=M.round(t*48)/48;const b=T.bars[n0+floor(t/16)];if(b)b.push([t%16,...e]);};
      for(const k in q){
        const s=q[k];if(k==='c'||!s)continue;const[v,mn,,sh]=T.mix[k],ins=k.slice(0,2);if(s[0]==='|'){for(const[t,n,d]of abc(s,T.u||2,sig))add(t,k,n+tr+(sh||0),v*(t%8?.88:1),d,mn,1,0);continue;}
        const P=s.split(' ');ch.forEach((c,b)=>{const p=P[b%P.length],st=16/p.length;for(let i=0;i<p.length;i++){
          const x=p[i],w=i*st,t=b*16+w;if(x==='.')continue;let j=1;while(i+j<p.length&&p[i+j]==='.')j++;const d=j*st;if(!KEEP[ins]){add(t,k,0,v*(x==='x'?1:.5),0,mn,x==='o'&&ins==='wb'?.76:1,0);continue;}
          const h=c[c.length>1&&w>=8?1:0],nx=c.length>1&&w<8?c[1]:(ch[b+1]||[next])[0],lo=(sh||60)-6,r=up(h.b+tr,sh||40),vo=h.p.map(n=>up(n+tr,lo)).sort((a,b)=>a-b),l=vo.length;
          if(x>'0'&&x<='9')add(t,k,vo[(x-1)%l]+12*floor((x-1)/l),v,d,mn,1,0);else if(x==='x'||x==='v')vo.forEach((n,z)=>add(t,k,n,v*(x==='v'?.5:.8),d,mn,1,(x==='v'?l-1-z:z)*.011));
          else{const y=up(nx.b+tr,sh||40),a=y-(sc.includes((y-1)%12)||h.p.some(n=>(n+tr-y+25)%12===0)?1:2);add(t,k,x==='r'?r:x==='f'?up(h.f+tr,r>(sh||40)+6?r-5:r+1):x==='o'?r+12:a,v*(x==='r'?1:.85),d,mn,1,0);}
        }});
      }
    }); T.bars.forEach(b => b.sort((a, b) => a[0] - b[0])); const u = {}; T.bars.forEach(b => b.forEach(e => { const i = e[1].slice(0, 2); if (KEEP[i]) u[i + near(i, e[2]) + '#0'] = 1; else for (let k = 0; k < S[i][2]; k++) u[i + '#' + k] = 1; })); T.use = Object.keys(u); return T;
  }
  const near = (i, m) => KEEP[i].reduce((a, b) => abs(b - m) < abs(a - m) ? b : a);
  /* what the rules call things that have no sound of their own: [sound, level, pitch] */
  const ALIAS = { hit: ['crash', 1, 1], knock: ['pot', 1, 1], mudhit: ['splat', 1, 1], mudball: ['throw', 1, .9], use: ['throw', .8, 1], ready: ['toggle', 1, 1.2], start: ['pad', .9, 1.06], up: ['jump', .7, 1.15], scored: ['energy', 1, .84], grown: ['wool', .8, 1.25], shotgone: ['wool', .5, 1.4], smashsoap: ['shield', .7, 1.25], stung: ['bees', 1, 1.12], beesoff: ['wool', 1, 1.3], honeyed: ['sticky', 1, 1], caught: ['lasso', .8, 1.1], shoved: ['bump', 1.1, .85], swapped: ['hat', 1, 1], win: ['place1', 1, 1], lose: ['placex', 1, 1] };
  const EXACT = ' open buy unlock star count go trickland energy near pad bell big box item nap confetti finish record rosette place1 place2 place3 placex shield smash hat milk sk_lane sk_lives sk_moon sk_steam sk_boo sk_steal sk_icepath sk_leaps charged fake catland mirrored robbed hop pass hoop coin crown crownoff out gotcha caughtdisc task levelup tick2 gearup gateok gateno hapsoon hap lastrun turnup hearton ', MA = { lose: 'result', rosette: 'win' }, LOW = ' unlock record rosette levelup crown place1 place2 place3 placex hap lastrun turnup ';   // EXACT: sounds with notes in them stay in tune; LOW: the music steps back for these; MA: other names of tunes
  let ac = null, rooms = [], ring = null, ri = 0, stepAt = -1, stepV = 0, mus = null, duckG = null, timer = 0, clock = null, paused = false, hid = false, free = 0, want = null, mu = null, heat = 0, seen = [0, 0], cur = null, busy = false; const BUF = {}, vol = { sfx: .9, music: .6 }, RND = (a, b) => a + (b - a) * M.random();
  const now = () => clock ? clock() : ac.currentTime, live = () => !!ac && !hid && (!!clock || ac.state === 'running'), to = (p, v, k, t) => p.setTargetAtTime(v, t === undefined ? now() : t, k), safe = f => (...a) => { try { return f(...a); } catch (e) { if (Snd.dev.strict) throw e; } };
  const gain = (v, ...d) => { const g = ac.createGain(); g.gain.value = v; d.forEach(x => g.connect(x)); return g; }, side = (x, d) => { if (!ac.createStereoPanner) return d; const p = ac.createStereoPanner(); p.pan.value = lim(x || 0, -1, 1); p.connect(d); return p; };
  /* sounds -> three rooms (dry, near, wide) and music -> low cut, gentle compressor, soft ceiling. One short echo made of noise is shared */
  function build() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A({ latencyHint: 'interactive' });
    const ws = ac.createWaveShaper(), n = 1025, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / 512 - 1, a = abs(x); c[i] = (x < 0 ? -1 : 1) * (a < .7 ? a : .7 + .27 * M.tanh((a - .7) / .27)); } ws.curve = c; ws.connect(ac.destination);
    const cp = ac.createDynamicsCompressor(); cp.threshold.value = -15; cp.knee.value = 12; cp.ratio.value = 3.5; cp.attack.value = .004; cp.release.value = .17; cp.connect(ws); const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 50; hp.Q.value = .6; hp.connect(gain(.62, cp));
    const rv = ac.createConvolver(), r = ac.sampleRate, L = floor(.8 * r), b = ac.createBuffer(2, L, r); sd = 5; for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { const t = i / r; y += (W() - y) * mix(.7, .12, min(1, t * 2)); d[i] = y * exp(-t / .13) * min(1, t / .004); } } rv.buffer = b; rv.connect(hp);
    rooms = [0, .13, .3].map(k => k ? gain(vol.sfx, hp, gain(k, rv)) : gain(vol.sfx, hp)); mus = gain(vol.music, hp, gain(.12, rv)); duckG = gain(1, mus); return true;
  }
  /* drawing the sounds while the game is idle, a few thousandths of a second at a time */
  const ORDER = () => { const u = 'tap back open swipe pop toggle error star tick buy unlock count go'.split(' '), k = [...u, ...Object.keys(S).filter(n => !u.includes(n) && n.slice(0, 2) !== 'v:')], q = []; for (const n of k) for (let i = 0; i < S[n][2]; i++) q.push(n + '#' + i); return q; };
  let jobs = null, wk = null, out = 0; const SENT = {}, WAIT = {}, part = k => { const i = k.lastIndexOf('#'); return [k.slice(0, i), +k.slice(i + 1)]; }, keep = (k, o) => { const b = ac.createBuffer(1, o.length, SR); b.getChannelData(0).set(o); BUF[k] = b; return b; }, first = l => { const m = l.filter(k => !BUF[k] && !(cur && cur.k === k)); if (m.length && jobs) { jobs = [...m, ...jobs.filter(k => !m.includes(k))]; pump(); } return !l.some(k => !BUF[k]); };
  const whole = k => { const [n, i] = part(k), g = make(S[n], i, i + 7); let r; do r = g.next(); while (!r.done); return r.value; };
  /* the voices of these animals will be needed soon; the others are drawn when somebody asks for them */
  const cast = L => { const q = []; for (const a of L) for (const n of Object.keys(S)) if (n.startsWith('v:' + a + ':')) q.push(n + '#0'); if (jobs) { jobs.push(...q.filter(k => !BUF[k] && !SENT[k] && !jobs.includes(k))); pump(); } else early = L; };
  let early = null;
  const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 300 }) : setTimeout(() => f({ timeRemaining: () => 9 }), 25);
  /* the helper thread. Two sounds are ordered at a time, so that one that is wanted now never has to wait long. Without threads the old way: a few thousandths of a second in every pause */
  function hire() {
    if (wk !== null || clock || !window.Worker || !window.Blob || !window.document) return; try { const code = 'self.TT={};(' + TT.sndCode + ')(self);const D=TT.Snd.dev;onmessage=e=>{let o;try{o=D.whole(e.data)}catch(x){o=new Float32Array(64)}postMessage([e.data,o],[o.buffer])}'; wk = new window.Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      wk.onmessage = e => { const [k, o] = e.data, w = WAIT[k]; out--; if (!BUF[k]) keep(k, o); if (w) { delete WAIT[k]; if (performance.now() - w[0] < 240) w[1](); } pump(); }; wk.onerror = () => { wk = false; out = 0; for (const k in SENT) if (!BUF[k]) jobs.push(k); pump(); }; } catch (e) { wk = false; }
  }
  function pump() { if (!jobs) return; hire(); if (wk) { while (!hid && out < 2 && jobs.length) { const k = jobs.shift(); if (BUF[k] || SENT[k]) continue; SENT[k] = 1; out++; wk.postMessage(k); } return; } if (!busy && (jobs.length || cur)) { busy = true; idle(draw); } }
  function draw(dl) {
    busy = false; if (hid) return; const t = performance.now(); try { do { if (!cur) { while (jobs.length && BUF[jobs[0]]) jobs.shift(); if (!jobs.length) return; const k = jobs.shift(), [n, i] = part(k); cur = { k, g: make(S[n], i, i + 7) }; } const r = cur.g.next(); if (r.done) { if (!BUF[cur.k]) keep(cur.k, r.value); cur = null; } } while (performance.now() - t < 7 && dl.timeRemaining() > 3); } catch (e) { cur = null; } pump();
  }
  /* starts one sound. At most 24 at a time: the faintest makes room */
  let vs = []; const last = {}, throat = {};
  function shot(id, i, t, v, pan, r, room) {
    const k = id + '#' + i, b = BUF[k] || (!wk && S[id][0] < 1.3 ? keep(k, whole(k)) : first([k]) && BUF[k]); if (!b) { if (wk) WAIT[k] = [performance.now(), () => shot(id, i, now(), v, pan, r, room)]; return null; } const l = v * pow(10, S[id][1] / 20), left = h => h.l * lim((h.e - t) / h.d, 0, 1); vs = vs.filter(h => h.e > t); if (vs.length > 23) { const q = vs.reduce((a, h) => left(h) < left(a) ? h : a); if (left(q) > l) return null; hush(q, t); vs.splice(vs.indexOf(q), 1); }
    const s = ac.createBufferSource(), g = gain(v, pan ? side(pan, rooms[room]) : rooms[room]), d = b.duration / r; s.buffer = b; s.playbackRate.value = r; s.connect(g); s.start(t); const h = { s, g, e: t + d, d, l }; vs.push(h); return h;
  }
  const hush = (h, t) => { to(h.g.gain, 0, .012, t); h.s.stop(t + .09); };
  /* p = pitch factor. Sounds that come in a row (snacks, stars, numbers) also take a whole number: 0, 1, 2 ... climb the five-note scale that fits every tune */
  const ROW = ' snack star count tick ', rung = k => semi(12 * floor(k / 5) + [0, 2, 4, 7, 9][k % 5]);
  const play = (name, o) => {
    if (!live() || !(vol.sfx > 0)) return; o = o || {}; const q = +o.p || 0, row = ROW.includes(' ' + name + ' ') && q >= 0 && q % 1 === 0 && o.p !== undefined; let v = o.v === undefined ? 1 : lim(+o.v || 0, 0, 1), p = row ? rung(min(q, 14)) : lim(q || 1, .25, 4); const al = ALIAS[name]; if (al) { name = al[0]; v *= al[1]; p *= al[2]; } const s = S[name]; if (!s || v < .01) return; const t = now() + max(0, o.at || 0); if (abs(t - (last[name] || -9)) < .024) return; last[name] = t;
    const n = s[2], i = n < 2 ? 0 : (last['#' + name] = ((last['#' + name] || 0) + 1 + floor(M.random() * (n - 1))) % n); if (LOW.includes(' ' + name + ' ')) duck(.6 * v, s[0] * .75);
    if (name === 'snack') { const k = q % 1 ? 0 : min(q, 14) + 2; shot(name, i, t, v, o.pan, RND(.94, 1.08), 0); shot('bell', 0, t, v * pow(.97, k), o.pan, k ? rung(k) / 2 : p, 1); return; } if (name === 'cheer') { shot(name, 0, t, v * .8, -.6, p, 2); shot(name, 1, t + .02, v * .8, .6, p, 2); return; }
    shot(name, i, t, v, o.pan, row || EXACT.includes(' ' + name + ' ') ? p : p * RND(.97, 1.03), s[3]);
  };
  const step = (sf, v, pan, w) => {
    if (!(v > .02) || !live() || !(vol.sfx > 0)) return; const t = now(); if (t - stepAt < .013 && v < stepV * 1.6) return; const b = BUF['s:' + sf + '#' + (ri & 3)]; if (!b) return; stepAt = t; stepV = v; w = w || 1;
    if (!ring) ring = Array.from({ length: 12 }, () => { const p = side(0, rooms[0]); return { p: p.pan, g: gain(0, p) }; }); const q = ring[ri++ % 12], s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = (1.2 - .2 * w) * RND(.94, 1.06); q.g.gain.value = min(1, v) * (.7 + .3 * w) * RND(.85, 1.15); if (q.p) q.p.value = lim(pan || 0, -1, 1); s.connect(q.g); s.start(t);
  };
  const voice = (kind, mood, o) => {
    if (!live() || !(vol.sfx > 0)) return; o = o || {}; if (mood === 'tap') mood = M.random() < .5 ? 'hello' : 'happy'; const id = 'v:' + kind + ':' + mood; if (!S[id]) return; const t = now() + max(0, o.at || 0), q = throat[kind]; if (q && q.e > t) hush(q, t);   // one throat, one call at a time
    throat[kind] = shot(id, 0, t, o.v === undefined ? 1 : lim(o.v, 0, 1), o.pan, (o.p || 1) * RND(.96, 1.05), 1);
  };
  /* sounds that go on. loop() only notes what is wanted; it starts as soon as it is drawn and sounds are on */
  const WISH = {}, LP = {};
  const loop = (n, v, p) => { if (!LOOP[n]) return; v = lim(+v || 0, 0, 1); const w = WISH[n] || (WISH[n] = {}); w.v = v; w.p = p || (n === 'wind' ? .8 + .5 * v : 1); if (ac) tend(n); };
  function tend(n) {
    const w = WISH[n], d = LOOP[n], t = now(), on = w.v > .004 && vol.sfx > 0 && !paused; let l = LP[n]; if (!on) { if (l) { to(l.g.gain, 0, .13); l.s.forEach(s => s.stop(t + .9)); delete LP[n]; } return; } if (!live()) return;
    const far = n.indexOf(':') > 0, k = 'l:' + n + '#0'; if (!l) { if (!first([k])) return; const f = d[3] ? ac.createBiquadFilter() : null, g = gain(0, rooms[0]); if (f) { f.type = 'lowpass'; f.Q.value = .5; f.frequency.value = 500; f.connect(g); } l = LP[n] = { g, f, t: -1, s: (far ? [-.7, .7] : [0]).map((x, i) => { const s = ac.createBufferSource(); s.buffer = BUF[k]; s.loop = true; s.connect(far ? side(x, g) : f || g); s.start(t, i * d[0] * .43); return s; }) }; }
    if (t - l.t < .045) return; l.t = t; to(l.g.gain, w.v, far ? .7 : .07); l.s.forEach(s => to(s.playbackRate, w.p, .07)); if (l.f) to(l.f.frequency, 500 + 9000 * w.v * w.v, .07);
  }
  function around(t) { if (!paused) for (const n in WISH) { tend(n); const l = LP[n], q = LIFE[n.slice(8)]; if (l && q) q.forEach((e, i) => { const k = n + i; if (!l[k]) l[k] = t + RND(.3, e[2] * .6); else if (t > l[k]) { l[k] = t + RND(e[1], e[2]); shot(e[0], floor(M.random() * S[e[0]][2]), t + .02, e[3] * WISH[n].v, RND(-.8, .8), RND(.92, 1.08), 2); } }); } }
  /* ---- the band: notes are handed over a little ahead of time, one by one; mood and speed are looked at when a bar begins ---- */
  const AHEAD = 1;   // seconds: long enough to play on while a race is loading
  function note(m, e, t, len) {
    const [, k, n, v, d, , r, late] = e, i = k.slice(0, 2), b = KEEP[i] ? near(i, n) : 0, B = BUF[KEEP[i] ? i + b + '#0' : i + '#' + floor(M.random() * S[i][2])]; if (!B) return; t += late + (KEEP[i] ? RND(0, .006) : 0); const s = ac.createBufferSource(), g = gain(v * RND(.92, 1.05), m.pan[k] || (m.pan[k] = side((m.T.mix[k] || '000')[2], m.bus))), x = b ? semi(n - b) : r, D = d * len; s.buffer = B; s.playbackRate.value = x; s.connect(g); s.start(t);
    if (d && D < B.duration / x) { const h = HOLD[i] ? .025 : .05; to(g.gain, 0, h, t + D - (HOLD[i] ? .015 : 0)); s.stop(t + D + h * 7); }
  }
  const swing = (p, w) => { if (!w) return p; const b = floor(p / w[0]) * w[0], x = (p - b) / w[0]; return b + w[0] * (x < .5 ? x * 2 * w[1] : w[1] + (2 * x - 1) * (1 - w[1])); };
  function band(t) {
    if (paused) return; if (want && !mu && vol.music > 0) { const T = score(TUNE[want]); if (first(T.use)) mu = { n: want, T, bar: 0, e: 0, t0: max(t + .07, free), bus: gain(T.g || 1, duckG), pan: {}, k: heat, fast: 0, st: 15 / T.bpm }; } if (!mu) return;
    for (let guard = 0; guard < 400; guard++) {
      const b = mu.T.bars[mu.bar], e = b[mu.e]; if (!mu.e) { if (mu.t0 > t + AHEAD) return; if (mu.t0 < t - 1) mu.t0 = t + .07; const f = heat > .985 ? 1 : 0; mu.k = heat; if (f > mu.fast) note(mu, [0, 'cy', 0, .3, 0, 0, 1, 0], mu.t0, 1); mu.fast = f; mu.st = 15 / mu.T.bpm / (1 + .08 * f); if (!b.length) mu.e = 0; }
      if (e) { const at = mu.t0 + swing(e[0], mu.T.sw) * mu.st; if (at > t + AHEAD) return; mu.e++; if (e[5] <= mu.k && at > t - .03) note(mu, e, max(at, t), mu.st); } if (!e || mu.e >= b.length) { mu.t0 += 16 * mu.st; mu.e = 0; if (++mu.bar >= mu.T.bars.length) mu.bar = mu.T.from || 0; }
    }
  }
  const rest = f => { if (!mu) return; const g = mu.bus; to(g.gain, 0, max(.01, f / 3.5)); free = now() + f * .6; mu = null; setTimeout(() => { try { g.disconnect(); } catch (e) {} }, f * 1000 + 1500); };
  const music = (n, o) => { n = MA[n] || n; if (n && !TUNE[n]) return; want = n || null; if (!ac || mu && mu.n === want) return; rest(o && o.fade !== undefined ? o.fade : .6); if (live()) band(now()); };
  const duck = (k, s) => { if (!ac) return; const t = now(), g = duckG.gain; g.cancelScheduledValues(t); to(g, 1 - lim(k, 0, 1), .035, t); to(g, 1, .3, t + (s || .5)); };
  const setVol = (k, v) => { if (typeof k === 'number') { setVol('sfx', k); setVol('music', v); return; } v = lim(+v || 0, 0, 1); vol[k] = v; if (!ac) return; if (k === 'sfx') { rooms.forEach(g => to(g.gain, v, .03)); for (const n in WISH) tend(n); } else { if (!paused) to(mus.gain, v, .05); if (!v) rest(.2); } };
  const tick = () => { if (!live()) return; const t = now(); band(t); around(t); };
  /* the game's own pause: music and loops stop, the menu still clicks. Afterwards the band takes up the bar it was in */
  const pause = on => { on = !!on; if (paused === on) return; paused = on; if (!ac) return; const t = now(); for (const n in WISH) tend(n); to(mus.gain, on ? 0 : vol.music, on ? .03 : .06); if (!on && mu) { mu.t0 = t + .12; mu.e = 0; } };
  /* phones: sound may only begin inside a touch, stops when the page is hidden or the screen is locked, and now and then the clock stands still afterwards; the next touch puts that right */
  const quiet = p => { if (p && p.catch) p.catch(() => {}); }, wake = () => { if (!ac || hid || clock) return; const q = ac.state === 'running'; if (q && !(performance.now() - seen[0] > 700 && ac.currentTime === seen[1])) return; quiet(q ? ac.suspend().then(() => ac.resume()) : ac.resume()); };
  const watch = () => { if (clock) return; tick(); if (ac && ac.currentTime !== seen[1]) seen = [performance.now(), ac.currentTime]; };
  const hide = on => { on = !!on; if (hid === on) return; hid = on; clearInterval(timer); const l = [...rooms, mus]; if (on) { l.forEach(g => { g.gain.cancelScheduledValues(0); g.gain.value = 0; }); quiet(ac.suspend && ac.suspend()); } else { l.forEach(g => to(g.gain, g !== mus ? vol.sfx : paused ? 0 : vol.music, .08)); seen = [performance.now(), -1]; wake(); timer = setInterval(watch, 90); pump(); } };
  const unlock = () => {
    if (!ac) { if (!build()) return; jobs = ORDER(); ['tap#0', 'tap#1'].forEach(k => keep(k, whole(k))); const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 32, SR); s.connect(ac.destination); s.start(0); seen = [performance.now(), -1]; timer = setInterval(watch, 90); if (early) cast(early); pump(); if (want) score(TUNE[want]) && first(TUNE[want].use);
      if (window.document && document.addEventListener) { document.addEventListener('visibilitychange', safe(() => hide(document.hidden))); ['touchend', 'pointerup', 'click', 'keydown'].forEach(n => document.addEventListener(n, safe(wake), { capture: true, passive: true })); window.addEventListener('pageshow', safe(() => hide(false))); } }
    if (hid && !document.hidden) hide(false); wake();
  };
  /* ---- what the game calls. Nothing here throws, with or without audio; names lists everything there is ----
     unlock() inside a touch, as often as you like | setVol('sfx' or 'music', v) or setVol(sfx, music); 0 = off | play(name, { v, pan, p, at }) | step(surface, v, pan, weight) | loop(name, level, pitch), may come with every picture, 0 ends it
     voice(kind, mood, { v, pan, p }) | music(name or null, { fade }), remembered until it can begin | mood(0..1) | duck(how much, seconds) | pause(on) for the game's own pause; a hidden page or a locked screen is noticed here without a call */
  const Snd = TT.Snd = { vol, dev: { SR, S, TUNE, BUF, whole, loud, score, abc, build, clock: f => { clock = f; }, tick, drawAll: () => { while (jobs && jobs.length) { const k = jobs.shift(); if (!BUF[k]) keep(k, whole(k)); } }, left: () => jobs ? jobs.length : -1, voices: () => vs.length } };
  Object.assign(Snd, { unlock: safe(unlock), setVol: safe(setVol), play: safe(play), step: safe(step), loop: safe(loop), voice: safe(voice), music: safe(music), mood: k => { heat = lim(+k || 0, 0, 1); }, duck: safe(duck), pause: safe(pause), cast: safe(cast) });
  Snd.names = { play: [...Object.keys(S).filter(n => !/:|\d$/.test(n) || /^(place|tick)\d/.test(n)).filter(n => !/^..$/.test(n) || n === 'go'), ...Object.keys(ALIAS)], loop: Object.keys(LOOP), step: Object.keys(STEP), voice: [Object.keys(SAY), ['happy', 'jump', 'hurt', 'win', 'sleepy', 'hello', 'tap']], music: [...Object.keys(TUNE), ...Object.keys(MA)] };
};
TT.sndCode(window);
/* ==== src/app/10-input.js ==== */
/* Steering: tilt of the phone, a finger that drags, or keys. Jump, dash and item come from taps and keys.
   In.steer is -1 (left) .. 1 (right). */
(function () {
  'use strict';
  const { clamp } = TT, PI = Math.PI, D = PI / 180, sin = Math.sin, cos = Math.cos;
  const In = TT.In = { steer: 0, roll: 0, mode: '', jump: 0, dash: 0, item: 0, skill: 0, live: 0, on: false, seen: 0, touch: matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window, keys: {} };
  /* ---- tilt. The pull of the earth in the phone's own space (x right, y up the screen, z out of the screen), turned with the screen */
  let g = null, g0 = null, X0 = null, want = false, last = 0;
  const ang = () => { const o = screen.orientation; return ((o && typeof o.angle === 'number' ? o.angle : window.orientation || 0) + 360) % 360; };
  In.gravity = (b, c, a) => { const B = b * D, C = c * D; let x = cos(B) * sin(C), y = -sin(B), z = -cos(B) * cos(C); if (a === 90) [x, y] = [-y, x]; else if (a === 270) [x, y] = [y, -x]; else if (a === 180) [x, y] = [-x, -y]; return [x, y, z]; };
  const heard = e => { if (e.beta === null || e.gamma === null || e.beta === undefined) return; const n = In.gravity(e.beta, e.gamma, ang()), t = performance.now(); if (!g || t - last > 400) g = n; else { const k = 1 - Math.exp(-(t - last) / 22); for (let i = 0; i < 3; i++) g[i] += (n[i] - g[i]) * k; } last = t; In.seen++; };
  /* how the phone is held now counts as straight */
  In.level = () => { if (!g) return false; const l = Math.hypot(...g) || 1; g0 = g.map(v => v / l); let x = [1 - g0[0] * g0[0], -g0[0] * g0[1], -g0[0] * g0[2]]; const q = Math.hypot(...x); if (q < .25) return false; X0 = x.map(v => v / q); return true; };
  In.tilt = () => { if (!g || !X0) return 0; const l = Math.hypot(...g) || 1; return Math.asin(clamp((g[0] * X0[0] + g[1] * X0[1] + g[2] * X0[2]) / l, -1, 1)); };
  In.fresh = () => performance.now() - last < 700;
  In.listen = () => { if (want) return; want = true; addEventListener('deviceorientation', heard); };
  In.needsAsk = () => typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  /* call inside a tap. Gives 'ok', 'denied' or 'none' (this device sends no tilt) */
  In.ask = async () => { try { if (In.needsAsk()) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return 'denied'; } } catch (e) { return 'denied'; } if (typeof DeviceOrientationEvent === 'undefined') return 'none'; In.listen(); const n = In.seen; for (let i = 0; i < 24; i++) { await new Promise(z => setTimeout(z, 50)); if (In.seen > n + 1) return 'ok'; } return 'none'; };
  addEventListener('orientationchange', () => { setTimeout(() => { if (In.on) In.level(); }, 350); }); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', () => setTimeout(() => { if (In.on) In.level(); }, 350));
  /* ---- finger: the first touch steers like a stick around the place where it started, a short tap jumps */
  let drag = null, dragX = 0;
  In.bind = el => {
    const down = e => { if (!In.on || e.target.closest('button,a,input')) return; e.preventDefault(); const t = performance.now(); if (In.mode === 'touch') { if (!drag) { drag = { id: e.pointerId, x: e.clientX, t, m: 0 }; dragX = 0; return; } In.jump = 1; return; } In.jump = 1; };
    const move = e => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x, R = clamp(innerWidth * .17, 46, 92); drag.m = Math.max(drag.m, Math.abs(d)); if (Math.abs(d) > R) drag.x = e.clientX - Math.sign(d) * R; dragX = clamp(d / R, -1, 1); };
    const up = e => { if (!drag || e.pointerId !== drag.id) return; if (performance.now() - drag.t < 230 && drag.m < 12) In.jump = 1; drag = null; dragX = 0; };
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('touchstart', e => { if (In.on && !e.target.closest('button,a,input') && e.cancelable) e.preventDefault(); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault());
  };
  /* ---- keys */
  const L = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, J = { Space: 1, ArrowUp: 1, KeyW: 1 }, A = { ShiftLeft: 1, ShiftRight: 1, KeyX: 1, KeyK: 1 }, I = { KeyZ: 1, KeyE: 1, KeyL: 1, Enter: 1 }, K = { KeyC: 1, KeyQ: 1, KeyJ: 1 };
  addEventListener('keydown', e => { if (!In.on || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName)) return; const c = e.code; if (L[c]) { In.keys[L[c]] = 1; In.used = 'keys'; e.preventDefault(); } else if (J[c]) { if (!e.repeat) In.jump = 1; In.used = 'keys'; e.preventDefault(); } else if (A[c]) { if (!e.repeat) In.dash = 1; e.preventDefault(); } else if (I[c]) { if (!e.repeat) In.item = 1; e.preventDefault(); } else if (K[c]) { if (!e.repeat) In.skill = 1; e.preventDefault(); } });
  addEventListener('keyup', e => { if (L[e.code]) In.keys[L[e.code]] = 0; }); addEventListener('blur', () => { In.keys = {}; drag = null; dragX = 0; });
  let ks = 0; In.usesKeys = () => In.used === 'keys' || (!In.touch && In.mode !== 'tilt');
  /* once for every picture */
  In.step = (dt, sense) => {
    const k = (In.keys.r ? 1 : 0) - (In.keys.l ? 1 : 0); ks = k ? TT.damp(ks, k, 10, dt) : TT.damp(ks, 0, 16, dt); let s = 0, roll = 0; if (In.mode === 'tilt') { roll = In.tilt(); const full = 24 * D / (sense || 1), dead = 1.1 * D, a = Math.max(0, Math.abs(roll) - dead) / (full - dead); s = Math.sign(roll) * Math.min(1, Math.pow(a, 1.12)); } else if (In.mode === 'touch') s = Math.sign(dragX) * Math.pow(Math.abs(dragX), 1.15); if (Math.abs(ks) > .02) s = ks; In.steer = clamp(s, -1, 1); In.roll = roll; In.live = TT.damp(In.live, In.steer, 18, dt); return In.steer;
  };
  In.take = k => { const v = In[k]; In[k] = 0; return v; }; In.clear = () => { In.jump = In.dash = In.item = In.skill = 0; In.keys = {}; drag = null; dragX = 0; ks = 0; };
})();
/* ==== src/app/12-tasks.js ==== */
/* Small tasks (three at a time) and the race of the day. */
(function () {
  'use strict';
  const St = TT.Store, R = Math.random;
  const Tk = TT.Tasks = {
    /* always three different ones */
    fill() { const L = St.s.tasks, n = St.s.races; while (L.length < 3) { const K = Object.keys(TT.TASKS).filter(k => !L.some(t => t.k === k) && k !== Tk.was && (n > 6 || !['out', 'crown', 'fast', 'hoop', 'far', 'mix', 'coin'].includes(k))), k = K[Math.floor(R() * K.length)], q = TT.TASKS[k][n > 10 && R() < .5 ? 1 : 0]; L.push({ k, n: 0, to: q[0], r: q[1] }); } return L; },
    /* something happened that may count; v = how much, or a name for tasks that count different things */
    add(k, v) { const t = St.s.tasks.find(q => q.k === k); if (!t || t.n >= t.to) return; if (typeof v === 'string') { t.set = t.set || []; if (t.set.includes(v)) return; t.set.push(v); t.n++; } else t.n = Math.min(t.to, t.n + (v === undefined ? 1 : v)); if (t.n >= t.to) (Tk.fresh = Tk.fresh || []).push(t); St.save(); },
    /* pays for what is done and puts new ones in place. Gives what was done */
    pay() { const D = St.s.tasks.filter(t => t.n >= t.to); for (const t of D) St.s.snacks += t.r; if (D.length) { St.s.tasks = St.s.tasks.filter(t => t.n < t.to); Tk.was = D[0].k; St.s.tasksDone = (St.s.tasksDone || 0) + D.length; Tk.fill(); St.save(); } return D; },
  };
  /* ---- the race of the day: the same for everybody, made from the date */
  const day = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const D = TT.Daily = {
    PAY: 120, day: () => day(new Date()),
    get(d) { d = d || D.day(); const r = TT.rng(+d.replace(/-/g, '') % 1e6 + 5); for (let i = 0; i < 4; i++) r(); const L = TT.TRACKS.filter(t => TT.hasWorld(t.world)), t = L[Math.floor(r() * L.length)], rule = ['', '', 'out', 'crown', 'snack'][Math.floor(r() * 5)], S = ['party', 'power', 'moon', 'giant', 'slick', 'mirror', 'fog'], sw = {}; sw[S[Math.floor(r() * S.length)]] = 1; if (r() < .4) sw[S[Math.floor(r() * S.length)]] = 1; return { mode: 'race', id: t.id, rule, sw, speed: [1, 1, 2, 2, 0][Math.floor(r() * 5)], level: 2, seed: +d.replace(/-/g, '') % 1e6, daily: d }; },
    done: () => St.s.day.d === D.day() && !!St.s.day.done,
    /* days in a row, as far as they still count */
    streak() { const q = St.s.day; if (!q.d) return 0; const y = new Date(); y.setDate(y.getDate() - 1); return q.d === D.day() || q.d === day(y) ? q.n : 0; },
    /* finished in the top three: gives the snacks, once a day */
    win(d) { if (d !== D.day() || D.done()) return 0; const n = D.streak() + 1, pay = D.PAY + Math.min(5, n - 1) * 20; St.s.day = { d, done: 1, n }; St.s.snacks += pay; St.save(); return pay; },
  };
})();
/* ==== src/app/20-ui.js ==== */
/* Small helpers for the page: elements, drawn signs, sheets, notes. */
(function () {
  'use strict';
  const T = TT.T, $ = (s, r) => (r || document).querySelector(s);
  /* h('div.cls#id', { attrs, on… }, children…) */
  const h = TT.h = (tag, o, ...kids) => { const m = tag.split(/(?=[.#])/), e = document.createElement(m[0] || 'div'); for (const p of m.slice(1)) if (p[0] === '.') e.classList.add(p.slice(1)); else e.id = p.slice(1); if (o && (o.nodeType || typeof o !== 'object' || Array.isArray(o))) { kids.unshift(o); o = null; } for (const k in o || {}) { const v = o[k]; if (v === undefined || v === null || v === false) continue; if (k === 'on') for (const n in v) e.addEventListener(n, v[n]); else if (k === 'tap') e.addEventListener('click', ev => { TT.snd('tap'); v(ev); }); else if (k === 'html') e.innerHTML = v; else if (k === 'style' && typeof v === 'object') for (const s in v) e.style.setProperty(s, v[s]); else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : String(c)); return e; };
  /* sounds go through here, so that the page also works while the sound part is not there */
  TT.snd = (n, o) => { try { if (TT.Snd) TT.Snd.play(n, o || {}); } catch (e) {} };
  TT.buzz = p => { if (TT.Store.s.opts.buzz && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const S = (d, o) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${(o || {}).f || 'none'}" stroke="currentColor" stroke-width="${(o || {}).w || 2.2}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`, F = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${d}</svg>`;
  const I = TT.icon = {
    grid: F('<rect x="3.5" y="3.5" width="7.2" height="7.2" rx="2.2"/><rect x="13.3" y="3.5" width="7.2" height="7.2" rx="2.2"/><rect x="3.5" y="13.3" width="7.2" height="7.2" rx="2.2"/><rect x="13.3" y="13.3" width="7.2" height="7.2" rx="2.2"/>'),
    gear: F('<path d="M10.2 2.6h3.6l.5 2.5c.6.2 1.2.5 1.7.9l2.4-.8 1.8 3.1-1.9 1.7a7 7 0 0 1 0 2l1.9 1.7-1.8 3.1-2.4-.8c-.5.4-1.1.7-1.7.9l-.5 2.5h-3.6l-.5-2.5a6 6 0 0 1-1.7-.9l-2.4.8-1.8-3.1L5.7 12a7 7 0 0 1 0-2L3.8 8.3l1.8-3.1 2.4.8c.5-.4 1.1-.7 1.7-.9zM12 14.1a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2z" transform="translate(0 1)"/>'),
    back: S('<path d="M14.5 5.5 8 12l6.5 6.5"/>', { w: 3 }), fwd: S('<path d="M9.5 5.5 16 12l-6.5 6.5"/>', { w: 3 }), x: S('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', { w: 3 }), pause: F('<rect x="6" y="5" width="4.3" height="14" rx="1.6"/><rect x="13.7" y="5" width="4.3" height="14" rx="1.6"/>'), play: F('<path d="M8 5.2c0-1 1.1-1.6 1.9-1l8.9 6.7c.7.5.7 1.6 0 2.1l-8.9 6.7c-.8.6-1.9 0-1.9-1z"/>'), check: S('<path d="M5.5 12.8l4.3 4.2 8.7-9.5"/>', { w: 3.2 }), again: S('<path d="M18.7 9.2A7.3 7.3 0 1 0 19.3 13"/><path d="M19.3 4.8v4.7h-4.7"/>', { w: 2.6 }),
    star: F('<path d="M12 2.600l2.800 6 6.500.800-4.800 4.500 1.300 6.500L12 17.200l-5.800 3.200 1.300-6.500L2.700 9.400l6.500-.800z"/>'),
    paw: F('<ellipse cx="6" cy="10.6" rx="2.2" ry="2.9" transform="rotate(-24 6 10.6)"/><ellipse cx="10" cy="6.4" rx="2.2" ry="3" transform="rotate(-7 10 6.4)"/><ellipse cx="14.6" cy="6.6" rx="2.2" ry="3" transform="rotate(10 14.6 6.6)"/><ellipse cx="18.3" cy="11" rx="2.1" ry="2.8" transform="rotate(26 18.3 11)"/><path d="M12.1 11.3c2.9 0 5.5 3.2 5.5 5.7 0 2-1.5 2.9-3 2.7-1-.1-1.6-.5-2.6-.5s-1.6.4-2.6.5c-1.5.2-2.9-.8-2.9-2.7 0-2.5 2.7-5.7 5.6-5.7z"/>'),
    list: S('<rect x="4.5" y="4.5" width="15" height="16.500" rx="3"/><path d="M9 3v3.500M15 3v3.500M8.300 13.500l2.500 2.500 5-5.500"/>', { w: 2.4 }),
    lock: F('<path d="M7.2 10V8a4.8 4.8 0 0 1 9.6 0v2h.4c1 0 1.8.8 1.8 1.8v6.4c0 1-.8 1.8-1.8 1.8H6.8c-1 0-1.8-.8-1.8-1.8v-6.4c0-1 .8-1.8 1.8-1.8zm2.4 0h4.8V8a2.4 2.4 0 0 0-4.8 0z"/>'), heart: F('<path d="M12 20.3C5.7 16 3 12.7 3 9.3A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.3c0 3.4-2.7 6.7-9 11z"/>'), clock: S('<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4.2l2.6 1.6M9.7 2.8h4.6"/>', { w: 2.4 }), copy: S('<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15 5.3A2.5 2.5 0 0 0 12.7 4H6.5A2.5 2.5 0 0 0 4 6.5v6.2a2.5 2.5 0 0 0 1.5 2.3"/>'), link: S('<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    flag: F('<path d="M5 3.2c.7 0 1.2.5 1.2 1.2v.4c2-.9 4-.8 6 .1 2.1 1 4 1 6.3.1.7-.300 1.5.200 1.5 1v8c0 .5-.300.9-.7 1.1-2.5 1.1-4.9 1-7.2-.1-2-.9-3.9-.9-5.9.1v4.7a1.2 1.2 0 0 1-2.4 0V4.4c0-.7.5-1.2 1.2-1.2z"/>'), inf: S('<path d="M12 12c-1.6-2.5-3-4-5-4a4 4 0 0 0 0 8c2 0 3.4-1.5 5-4zm0 0c1.6 2.5 3 4 5 4a4 4 0 0 0 0-8c-2 0-3.4 1.5-5 4z"/>', { w: 2.8 }), pals: F('<circle cx="8" cy="8" r="3.6"/><circle cx="16.5" cy="9.2" r="3"/><path d="M1.8 19c0-3.6 2.7-6.2 6.2-6.2s6.2 2.6 6.2 6.2c0 .7-.5 1.2-1.2 1.2H3c-.7 0-1.2-.5-1.2-1.2zM15.7 20.2h5.1c.8 0 1.4-.6 1.4-1.3 0-3-2.3-5.3-5.4-5.3-.9 0-1.7.2-2.4.5 1 1.3 1.6 2.9 1.6 4.7 0 .5-.1 1-.3 1.4z"/>'), hat: F('<path d="M7.2 14.6C7.3 9 8.7 5 12 5s4.7 4 4.8 9.6c3 .5 5.2 1.3 5.2 2.3 0 1.5-4.5 2.6-10 2.6S2 18.4 2 16.9c0-1 2.2-1.8 5.2-2.3z"/>'), dice: F('<path d="M7 3.5h10A3.5 3.5 0 0 1 20.5 7v10a3.5 3.5 0 0 1-3.5 3.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm7 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM12 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM8.5 17a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm7 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/>'),
    lane: F('<path d="M4.200 3h2.200v18H4.200zM17.600 3h2.200v18h-2.200zM10.900 3h2.200v3.600h-2.200zM10.900 17.600h2.200V21h-2.200z"/><circle cx="12" cy="12.100" r="3.700"/>'), ghost: F('<path d="M12 3.2a7 7 0 0 1 7 7v9.2c0 .9-1 1.3-1.6.8l-1.5-1.2-1.7 1.4c-.4.3-.9.3-1.3 0L12 19.3l-1 1.1c-.300.3-.900.3-1.2 0L8.1 19l-1.5 1.2c-.7.5-1.6.1-1.6-.8v-9.2a7 7 0 0 1 7-7zM9.3 11.3a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm5.4 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/>'), snd: S('<path d="M4 9.5v5h3.2l4.8 4v-13l-4.8 4zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>'), note: F('<path d="M9 17.5V6.3c0-.6.4-1.1 1-1.2l7.7-1.6c.800-.2 1.5.4 1.5 1.2v10.6a3.1 3.1 0 1 1-2.3-3V8.3l-5.6 1.2v8.9a3.1 3.1 0 1 1-2.3-3z"/>'),
    tilt: '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><g class="ph"><rect x="15" y="8" width="18" height="32" rx="4.5"/><path d="M22 35h4"/></g><path d="M7 30a19 19 0 0 1 0-12M4.5 20.5 7 17.5l3 2.5M41 18a19 19 0 0 1 0 12M43.5 27.5 41 30.5l-3-2.5" stroke-width="2.8"/></svg>',
    tap: '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 27V14.5a3 3 0 0 1 6 0V24l9 2.2c2 .5 3.2 2.5 2.8 4.5l-1.3 7.1A5 5 0 0 1 31.6 42H25c-1.7 0-3.2-.8-4.2-2.2l-6.3-9c-1.7-2.5 1.5-5.5 3.8-3.5z"/><path d="M14 18a9.5 9.5 0 1 1 18 0" stroke-width="2.6"/></svg>',
  };
  /* a rosette like at an animal show: 3 gold, 2 silver blue, 1 bronze, 0 = empty place */
  let rid = 0; TT.rosette = (k, label, cls) => {
    const C = [['#e9d7b4', '#d9c298', '#f6ead0', '#b79f76'], ['#c9753a', '#99501f', '#f0b183', '#6d3512'], ['#7fa6c9', '#4e7ba6', '#dcebf7', '#2f5679'], ['#f5b726', '#d5860c', '#ffe9a0', '#8a4d00']][k], n = 16; let p = '', q = ''; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + .5) / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2, P = (r, t) => (32 + r * Math.sin(t)).toFixed(1) + ' ' + (28 - r * Math.cos(t)).toFixed(1); p += `M32 28L${P(23.5, a)}Q${P(27.2, b)} ${P(23.5, c)}Z`; q += `M${P(14, b)}L${P(24.5, b)}`; }
    return h('span.ros' + (cls ? '.' + cls : ''), { html: `<svg viewBox="0 0 64 74" aria-hidden="true"><path d="M23 40l-7 27 8.5-4.5 5 8L33 46zM41 40l7 27-8.5-4.5-5 8L31 46z" fill="${C[1]}"/><path d="M23 40l-7 27 8.5-4.5L30 45z" fill="${C[0]}"/><path d="M41 40l7 27-8.5-4.5L34 45z" fill="${C[0]}"/><path d="${p}" fill="${C[0]}" stroke="${C[1]}" stroke-width="1.1" stroke-linejoin="round"/><path d="${q}" stroke="${C[1]}" stroke-width="1.2" opacity=".55"/><circle cx="32" cy="28" r="15.5" fill="${C[1]}"/><circle cx="32" cy="28" r="13.6" fill="${C[2]}"/><circle cx="32" cy="28" r="11.3" fill="none" stroke="${C[1]}" stroke-width="1" stroke-dasharray="1.5 2"/>${label ? `<text x="32" y="34.6" text-anchor="middle" font-size="19" fill="${C[3]}" class="rt">${label}</text>` : k ? `<g transform="translate(22.5 18.5) scale(.79)" fill="${C[3]}">${I.paw.replace(/<\/?svg[^>]*>/g, '')}</g>` : ''}</svg>` });
  };
  /* sheets: one paper card that comes up over the picture */
  const UI = TT.UI = { $, stack: [],
    sheet(o) { const el = h('div.veil' + (o.cls ? '.' + o.cls : ''), { role: 'dialog', 'aria-modal': 'true' }, h('div.sheet', o.title || o.shut !== false ? h('div.shead', o.shut !== false ? h('button.ib.sback', { 'aria-label': T('close'), html: I.x, tap: () => UI.shut(el) }) : null, h('h2', o.title || '')) : null, h('div.sbody', o.body))); el.onshut = o.onshut; if (o.shut !== false) el.addEventListener('pointerdown', e => { if (e.target === el) UI.shut(el); }); $('#ui').append(el); UI.stack.push(el); requestAnimationFrame(() => el.classList.add('on')); const f = el.querySelector('.btn'); if (f && !TT.In.touch) setTimeout(() => f.focus({ preventScroll: true }), 60); return el; },
    shut(el) { el = el || UI.stack[UI.stack.length - 1]; if (!el || el.gone) return; el.gone = 1; UI.stack = UI.stack.filter(x => x !== el); el.classList.remove('on'); setTimeout(() => el.remove(), 260); if (el.onshut) el.onshut(); },
    /* one switch with its name and what it does */
    chip(name, text, on, set) { return h('button.mixb', { 'aria-pressed': String(!!on), tap: e => { const v = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', String(v)); set(v, e.currentTarget); } }, h('b', name), h('small', text)); },
    note(t, ms) { let n = $('#note'); if (n) n.remove(); n = h('div#note', { role: 'status' }, t); $('#ui').append(n); setTimeout(() => n.classList.add('on'), 20); setTimeout(() => { n.classList.remove('on'); setTimeout(() => n.remove(), 300); }, ms || 2600); },
    /* a row of choices */
    seg(list, at, set) { const el = h('div.seg', { role: 'group' }), B = list.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(k === at), tap: () => { B.forEach((b, i) => b.setAttribute('aria-pressed', String(list[i][0] === k))); set(k); } }, t)); el.append(...B); return el; },
    slide(v, lo, hi, st, set) { return h('input.sld', { type: 'range', min: String(lo), max: String(hi), step: String(st), value: String(v), on: { input: e => { const x = +e.target.value; e.target.style.setProperty('--p', (x - lo) / (hi - lo) * 100 + '%'); set(x); } }, style: { '--p': (v - lo) / (hi - lo) * 100 + '%' } }); },
    face(kind, coat, cls) { const K = Object.keys(TT.ANIMALS), i = K.indexOf(kind), c = 'abc'.indexOf(coat || 'a'); return h('span.pic' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true', style: { '--c': String(i), '--r': String(c) } }); },
    ico(name, cls) { if (TT.WEARNAME[name]) { const i = TT.WEARICONS.indexOf(name); return h('span.ico.own' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true', style: { '--c': String(i % 8), '--r': String(Math.floor(i / 8)) } }); } const i = TT.ICONS.indexOf(name); return h('span.ico' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true', style: { '--c': String(i % 8), '--r': String(Math.floor(i / 8)) } }); },
  };
  /* small pictures of things, eight in a row on one sheet (assets/icons.webp, made by dev/icons.js) */
  TT.ICONS = ['chili', 'bubble', 'mudball', 'soap', 'pumpkin', 'grow', 'nap', 'chicks', 'spring', 'ghost', 'lasso', 'hat', 'bees', 'drum', 'milk', 'honey', 'magnet', 'rocket', 'mirror', 'fake', 'cloud', 'blocks', 'peas', 'frisbee', 'snack_pig', 'snack_shiba', 'snack_corgi', 'snack_cat', 'snack_bunny', 'snack_lamb', 'snack_capybara', 'snack_redpanda', 'snack_fox', 'snack_duckling', 'snack_hedgehog', 'snack_panda', 'snack_otter', 'snack_penguin', 'snack_deer', 'snack_tiger', 'snack_croc', 'strawhat', 'bow', 'party', 'wreath', 'santa', 'yuzu', 'crownhat', 'shades', 'bell', 'scarf', 'bandana', 'pack', 'cape', 'box', 'big', 'cup1', 'pawcoin'];
  /* the animals' own clothes are on a sheet of their own (assets/wearicons.webp), which is only fetched in the wardrobe */
  TT.WEARICONS = Object.keys(TT.WEARNAME);
  TT.WL = ['farm', 'beach', 'snow', 'town', 'forest'];
  addEventListener('keydown', e => { if (e.key === 'Escape' && UI.stack.length) { const el = UI.stack[UI.stack.length - 1]; if (el.querySelector('.sback')) { UI.shut(el); e.stopImmediatePropagation(); } } }, true);
})();
/* ==== src/app/21-skillicons.js ==== */
/* The signs of the seventeen skills, drawn as lines so that they stay sharp at every size. */
(function () {
  'use strict';
  const S = d => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`, F = 'fill="currentColor" stroke="none"', P = n => { let p = ''; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, r = i % 2 ? 12.5 : 20.5; p += (i ? 'L' : 'M') + (24 + r * Math.sin(a)).toFixed(1) + ' ' + (24 - r * Math.cos(a)).toFixed(1); } return p + 'Z'; };
  const hole = 'fill="var(--hole, #3a2618)" stroke="none"';
  /* the signs of what changes the speed, and the pictures of the surprises */
  TT.paceIcon = {
    gear: S('<path d="M6 40v-6M15 40V28M24 40V21M33 40V14M42 40V7" stroke-width="6"/>'), drift: S('<path d="M8 44c0-16 4-24 14-28 7-3 13-3 18-3M33 5l8 8-8 8"/><path d="M19 44c0-6 1-10 4-13M30 44c0-3 0-5 2-8" stroke-dasharray="1 6.500"/>'), hill: S('<path d="M3 39c8 0 10-22 19-22 8 0 9 14 23 22z" fill="currentColor"/><path d="M31 8l5 9M36 17l6-7" stroke-width="3"/>'),
    gate: S('<path d="M7 43V21a17 17 0 0 1 34 0v22" stroke-width="5"/><path d="M24 25l4-6M17 33a8 8 0 1 1 14 0"/>'), over: S('<path d="M7 40V12M1 18l6-7 6 7M24 40V8M17 15l7-8 7 8M41 40V12M35 18l6-7 6 7"/>'), last: S('<path d="M10 45V5h28v22H10"/><path d="M10 5h7v7h-7zM24 5h7v7h-7zM17 12h7v8h-7zM31 12h7v8h-7zM10 20h7v7h-7zM24 20h7v7h-7z" fill="currentColor" stroke="none"/>'),
  };
  TT.hapIcon = k => ({ wind: 'cloud', treats: 'snack_croc', strays: 'pumpkin', moon: 'spring', gifts: 'box', rush: 'chili', flip: 'rocket' })[k];
  TT.skillIcon = {
    wallow: S(`<path ${F} d="M24 14c4-1 5-6 9-5s1 6 4 8 8-1 8 4-6 4-6 8 3 6 0 9-7-1-10 0-4 6-8 5-2-6-6-7-8 2-9-2 5-5 5-8-6-5-4-9 7 0 10-2 3-4 7-1z"/><circle ${F} cx="7" cy="10" r="3.2"/><circle ${F} cx="42" cy="42" r="2.8"/><circle ${F} cx="17" cy="4.500" r="2"/><circle ${hole} cx="21" cy="24" r="2.6"/><circle ${hole} cx="29" cy="24" r="2.6"/>`),
    gale: S('<path d="M5 17h22a6 6 0 1 0-5.600-8M5 25h32a6.500 6.500 0 1 1-6 9M5 33h16a5 5 0 1 1-4.600 7"/>'),
    lane: S('<path d="M10 42l14-12 14 12M10 29.500l14-12 14 12M10 17L24 5l14 12"/>'),
    lives: S(`<path ${F} d="M8 6c4 1 8 4 10 7a24 24 0 0 1 12 0c2-3 6-6 10-7 2 6 2 12 1 16a17 17 0 1 1-34 0C6 18 6 12 8 6z"/><path d="M28.500 26.500a4.800 4.800 0 1 1 0-5c.8 6-1 10-4.500 13" stroke="var(--hole, #3a2618)"/>`),
    moon: S(`<path ${F} d="M27 4a16 16 0 1 0 17 22A14 14 0 0 1 27 4z"/><path d="M10 45h22M36 7l1.500 3.500L41 12l-3.500 1.500L36 17l-1.500-3.500L31 12l3.500-1.500z" stroke-width="2.600"/>`),
    fleece: S(`<path ${F} d="M24 4a7 7 0 0 1 6.500 4A7 7 0 0 1 40 14a7 7 0 0 1 3 10 7 7 0 0 1-4 10 7 7 0 0 1-9 6 7 7 0 0 1-12 0 7 7 0 0 1-9-6 7 7 0 0 1-4-10 7 7 0 0 1 3-10 7 7 0 0 1 9.500-6A7 7 0 0 1 24 4z"/><circle ${hole} cx="19.500" cy="23" r="2.500"/><circle ${hole} cx="28.500" cy="23" r="2.500"/><path d="M21.500 29c1.600 1.600 3.400 1.600 5 0" stroke="var(--hole, #3a2618)" stroke-width="2.400"/>`),
    steam: S(`<path d="M14 20c-4-4 4-7 0-13M24 20c-4-4 4-7 0-13M34 20c-4-4 4-7 0-13"/><path ${F} d="M5 26h38c0 9-5 17-13 17H18C10 43 5 35 5 26z"/>`),
    boo: S(`<path ${F} d="M9 24c-3-2-5-7-4-12 0-2 3-2 3 0l1 4 0-7c0-2 3-2 3 0l1 7 2-6c1-2 3-1 3 1l-1 8c0 4-2 6-5 7zM39 24c3-2 5-7 4-12 0-2-3-2-3 0l-1 4 0-7c0-2-3-2-3 0l-1 7-2-6c-1-2-3-1-3 1l1 8c0 4 2 6 5 7z"/><path d="M24 6v20" stroke-width="5"/><circle ${F} cx="24" cy="35" r="3.300"/><path d="M12 32c2 5 6 9 12 9s10-4 12-9" opacity="0"/>`),
    steal: S(`<path ${F} d="M22 21h21v20a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3z"/><path d="M20 21h25M32.500 21v22M32.500 20c-7 0-8-8-4-8 3 0 4 5 4 8zm0 0c7 0 8-8 4-8-3 0-4 5-4 8z" stroke-width="3"/><path d="M32.500 22v21" stroke="var(--hole, #3a2618)" stroke-width="3"/><path d="M15 10H4M13 20H3M15 30H6"/>`),
    glide: S(`<path ${F} d="M4 32C6 16 20 6 44 6c-1 5-4 8-8 10 2 0 3 0 4 1-2 5-6 7-10 8 1 0 2 1 2 2-4 5-10 6-15 6-4 0-8 2-11 6-2 2-3-3-2-7z"/>`),
    spikes: S(`<path ${F} d="${P(12)}"/><circle ${hole} cx="19.500" cy="23" r="2.300"/><circle ${hole} cx="28.500" cy="23" r="2.300"/><circle ${hole} cx="24" cy="28" r="2"/>`),
    rollup: S(`<circle ${F} cx="24" cy="25" r="12.500"/><circle ${F} cx="14" cy="14" r="4.500"/><circle ${F} cx="34" cy="14" r="4.500"/><ellipse ${hole} cx="19.500" cy="24" rx="2.800" ry="3.600" transform="rotate(20 19.500 24)"/><ellipse ${hole} cx="28.500" cy="24" rx="2.800" ry="3.600" transform="rotate(-20 28.500 24)"/><path d="M4 26a20 20 0 0 0 9 15M44 22A20 20 0 0 1 35 41M35 41l1-6M35 41l6 1M13 41l-1-6" stroke-width="3.200"/>`),
    surf: S(`<path ${F} d="M4 34C5 17 16 7 30 7c8 0 13 5 13 10 0 4-3 6-6 6-2-5-7-6-10-3-4 4-2 11 6 14z"/><path d="M4 42c4-4 7-4 10 0s6 4 10 0 6-4 10 0 6 4 10 0"/>`),
    icepath: S('<path d="M24 5v38M7.500 14.500l33 19M40.500 14.500l-33 19M24 12l-5-4.500M24 12l5-4.500M24 36l-5 4.500M24 36l5 4.500M13.500 18l-6.500 2M13.500 18l-1-6.500M34.500 30l6.500-2M34.500 30l1 6.500M34.500 18l6.500 2M34.500 18l1-6.500M13.500 30l-6.500-2M13.500 30l-1 6.500"/>'),
    leaps: S(`<path d="M4 38C6 24 14 24 16 38M16 38C19 18 29 18 31 38M31 38c1-12 5-17 11-19M36 16l7 2.500-2.500 7"/><circle ${F} cx="4" cy="42" r="2.500"/><circle ${F} cx="16" cy="42" r="2.500"/><circle ${F} cx="31" cy="42" r="2.500"/>`),
    chomp: S(`<path ${F} d="M4 21C5 12 12 7 20 7c3-4 9-3 10 1 6 1 11 4 15 8l-2.500 5-4-3-3 4.500-4.500-4.500-4 5-5-5-4 5.500-5-5.500c-3 0-6 1-9 3z"/><path ${F} d="M4 27c4 2 6 3 10 3l4.500-5 4.500 5 5-4.500 4 4.500 4.500-4 3 4 4-2.500 1 4C38 39 28 42 18 41 9 40 4 35 4 27z"/><circle ${hole} cx="25" cy="10.500" r="2.300"/>`),
    roar: S(`<path ${F} d="M5 12c2-4 7-5 9-1a18 18 0 0 1 9 0c2-4 7-3 9 1 1 3 0 5-2 6 2 8-1 18-12 18S5 26 7 18c-2-1-3-3-2-6z"/><ellipse ${hole} cx="18.500" cy="28" rx="4.500" ry="4.800"/><circle ${hole} cx="13.500" cy="19.500" r="2"/><circle ${hole} cx="23.500" cy="19.500" r="2"/><path d="M35 21c2 4 2 9 0 13M41 17c4 6 4 15 0 21"/>`),
  };
})();
/* ==== src/app/30-game.js ==== */
/* The game loop: one scene at a time (lobby or race) gets every picture. Also the picture quality, the curtain between scenes, and what is loaded. */
(function () {
  'use strict';
  const { clamp, lerp, damp } = TT, St = TT.Store, In = TT.In, UI = TT.UI, h = TT.h, F = TT.Files;
  const G = TT.G = { V: null, scene: null, last: 0, t: 0, worlds: {}, still: false };
  /* ---- quality. Starts from a guess, steps down when pictures come too slowly. A phone that is held at 30 pictures a second (power saving) is left alone */
  const Q = G.Q = { n: 0, sum: 0, bad: 0, lag: 0, off: 0, was: -1, base: 0, half: 0 };
  Q.guess = () => { const g = G.V.r.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'), n = d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; Q.gpu = n; if (/swiftshader|llvmpipe|software/i.test(n)) return 0; if (!In.touch) return /Intel(?!.*(Iris|Arc))/i.test(n) ? 2 : 3; if (/Mali-(4|T)|Mali-G(31|51|52|57)|Adreno.*? [3-5]\d\d|PowerVR/i.test(n)) return 1; return 2; /* a phone could often draw the best picture, but it gets hot after a few minutes */ };
  Q.set = q => { G.V.quality(q); Q.n = Q.sum = Q.bad = 0; };
  Q.start = () => { const o = St.s.opts; Q.set(o.q >= 0 ? o.q : St.s.autoQ === undefined ? Q.guess() : St.s.autoQ); Q.off = o.q >= 0 ? 1 : 0; };
  /* ms = time since the last picture, base = what it should be. Steps down when it is too slow on the whole, or uneven */
  Q.feed = (ms, base) => {
    if (Q.off || ms > 160) return; if (base !== Q.b0) { Q.b0 = base; Q.n = Q.sum = Q.lag = 0; } Q.sum += ms; if (ms > base * 1.55) Q.lag++; if (++Q.n < 60) return; const m = Q.sum / Q.n, lag = Q.lag / Q.n; Q.n = Q.sum = Q.lag = 0; Q.ms = m;
    /* a simpler picture did not help, and it is exactly 30 a second: the phone itself holds it there to save power */
    if (Q.was >= 0) { const w = Q.was; Q.was = -1; if (m > Q.base * .94 && Math.abs(m - 33.3) < 2.2) { Q.set(w); Q.half = 1; return; } }
    Q.bad = m > base * 1.29 || lag > .22 ? Q.bad + 1 : 0; if (Q.bad < 2) return; if (G.V.qi > 0) { Q.was = G.V.qi; Q.base = m; Q.set(G.V.qi - 1); if (Math.abs(m - 33.3) > 2.2) { St.s.autoQ = G.V.qi; St.save(); } } else Q.half = 1; /* the simplest picture is still too much: an even 30 looks better than an uneven 45 */
  };
  /* how often a picture is drawn: 60 times a second in a race; 30 where nobody steers (lobby, rooms, results), except shortly after a touch; 30 everywhere when power is saved. A screen that shows 120 a second must not make the phone work twice as hard */
  let touched = -1e4; for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(n, () => { touched = performance.now(); }, { passive: true, capture: true });
  const half = now => St.s.opts.eco || Q.half || (((!G.scene.race && !G.scene.flat) || G.scene.shown) && now - touched > 1800);
  /* ---- the loop */
  G.loop = now => {
    requestAnimationFrame(G.loop); if (document.hidden || !G.scene || G.still) { G.last = now; return; } const h2 = half(now), raw = now - G.last; if (raw < (h2 ? 27 : 10.8)) return; G.last = now; const dt = clamp(raw / 1000, .001, .066); G.t += dt; if (raw < 400 && !G.scene.flat) Q.feed(raw, h2 ? 33.3 : 16.7); In.step(dt, St.s.opts.sense); G.scene.frame(dt);
  };
  G.fit = () => { const w = innerWidth, hh = G.cv.clientHeight || innerHeight; if (!G.V || (w === G.w && hh === G.h)) return; G.w = w; G.h = hh; G.V.size(w, hh, window.devicePixelRatio || 1); document.documentElement.classList.toggle('wide', w > hh); if (G.scene && G.scene.fit) G.scene.fit(); };
  G.start = cv => {
    G.cv = cv; const V = G.V = new TT.View(cv, { w: innerWidth, h: cv.clientHeight || innerHeight, q: 1, dpr: window.devicePixelRatio || 1, calm: In.touch }); Q.start(); G.fit(); addEventListener('resize', G.fit); if (window.visualViewport) visualViewport.addEventListener('resize', G.fit); setInterval(G.fit, 700);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.still = true; St.now(); setTimeout(() => location.reload(), 600); }); In.bind(document.body); requestAnimationFrame(t => { G.last = t; G.loop(t); }); return V;
  };
  /* ---- the curtain: a round opening that closes on the animal and opens again */
  let cur = null; const iris = () => cur || (cur = document.body.appendChild(h('div#iris', h('i'), h('div.iload', h('div.steps', [0, 1, 2, 3, 4].map(() => h('b', { html: TT.icon.paw }))), h('p')))));
  G.shut = async (x, y) => { const e = iris(); e.style.setProperty('--x', (x === undefined ? 50 : x) + '%'); e.style.setProperty('--y', (y === undefined ? 45 : y) + '%'); e.classList.add('on'); void e.offsetWidth; e.classList.add('in'); TT.snd('swipe'); await TT.wait(420); };
  G.open = async (x, y) => { const e = iris(); e.classList.remove('busy'); if (x !== undefined) { e.style.setProperty('--x', x + '%'); e.style.setProperty('--y', y + '%'); } await TT.wait(30); e.classList.remove('in'); await TT.wait(440); if (!e.classList.contains('in')) e.classList.remove('on'); };
  /* runs a job behind the closed curtain; says what is going on when it takes long */
  G.behind = async (job, text, at) => { await G.shut(...(at || [])); G.still = true; const e = iris(); e.querySelector('p').textContent = text || TT.T('loadW'); const w = setTimeout(() => e.classList.add('busy'), 500); try { for (;;) { try { await job(); break; } catch (er) { console.log('load', er && er.stack || er); clearTimeout(w); e.classList.add('busy'); e.querySelector('p').textContent = TT.T('loadErr'); await new Promise(ok => { e.onclick = ok; }); e.onclick = null; e.querySelector('p').textContent = text || TT.T('loadW'); } } } finally { clearTimeout(w); G.still = false; G.last = performance.now(); } await G.open(50, 42); };
  TT.wait = ms => new Promise(z => setTimeout(z, ms));
  /* ---- loading */
  const js = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error(u)); document.head.appendChild(s); });
  G.world = async n => { if (!TT.WORLDS || !TT.WORLDS[n]) await js(F.root + 'src/worlds/' + n + '.js'); return G.worlds[n] = G.worlds[n] || await F.world(n); };
  G.hasWorld = n => !!(TT.WORLDS && TT.WORLDS[n]);
  /* the animals of a race: those that are here already are used first when the line is slow */
  G.cast = async (list, ms) => { const all = Promise.all(list.map(q => F.animal(q.kind, q.coat))); if (!ms) return all; let late = 0; const r = await Promise.race([all, TT.wait(ms).then(() => { late = 1; return null; })]); return late ? null : r; };
  /* quietly fetches the rest while somebody looks around the lobby */
  G.fetchRest = async () => { for (const k of TT.KINDLIST.filter(k => St.has(k))) { try { await F.animal(k, St.coat(k)); } catch (e) { return; } await TT.wait(120); } };
  /* pays out once: a screen wake lock, because nobody touches the screen while tilting */
  let lock = null; G.awake = async on => { try { if (on && navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G.scene && G.scene.wake) G.awake(true); });
})();
/* ==== src/app/32-hud.js ==== */
/* What lies over the race: place, way, time, dash button, item, calls. */
(function () {
  'use strict';
  const { clamp, lerp } = TT, T = TT.T, St = TT.Store, In = TT.In, UI = TT.UI, h = TT.h, I = TT.icon, C = 2 * Math.PI * 41;
  /* starts a small animation from the beginning. Taking the class away and putting it back in the next picture is much cheaper than asking the browser to lay out the page in between */
  const again = (e, c) => { e.classList.remove(c); requestAnimationFrame(() => e.classList.add(c)); };
  class Hud {
    constructor(sc) {
      this.sc = sc; const R = sc.race.R, me = this.me = sc.me; this.q = []; this.at = {}; this.heads = sc.mode === 'endless' ? [] : R.slice().reverse().map(r => { const e = UI.face(r.kind, r.coat, r === me ? 'me' : ''); e.r = r; return e; });
      const press = k => e => { e.preventDefault(); e.stopPropagation(); In[k] = 1; e.currentTarget.classList.add('dn'); setTimeout(() => b2.concat(this.dash, this.slot, this.sk).forEach(x => x && x.classList.remove('dn')), 140); }, b2 = [];
      this.el = h('div#hud', { class: sc.mode },
        h('div.htop', h('button.ib.hp', { 'aria-label': T('pause'), html: I.pause, tap: () => sc.pause() }), h('div.hmid', sc.mode === 'endless' ? h('div.dist', h('b', '0'), h('span', ' m')) : h('div.way', h('i.wbar', h('i')), h('span.wend', { html: I.flag }), this.heads), this.tm = h('div.htime', '0:00.0')), sc.mode === 'race' ? this.bib = h('div.bib', h('b', String(me.place)), h('small', '/' + R.length)) : sc.mode === 'endless' ? this.hearts = h('div.hearts', [0, 1, 2].map(() => h('span', { html: I.heart }))) : h('div.gap')),
        this.msg = h('div.hmsg'), this.hint = h('div.hhint'), this.cnt = h('div.count'), this.goal = h('div.hgoal'), this.sp = sc.race.gears && sc.mode !== 'teach' ? h('div.spd', { 'data-g': 0 }, this.spb = h('b', '0'), h('small', 'km/h'), h('span.gs', [0, 1, 2, 3, 4].map(() => h('i', h('u'))))) : null, this.hb = h('div.hap'), this.warn = h('div.warn', h('b', '!'), this.wi = UI.ico('pumpkin')),
        this.slot = h('button.slot', { 'aria-label': T('use'), on: { pointerdown: press('item') } }, this.si = UI.ico('chili'), h('em')),
        this.sk = sc.race.skills ? h('button.skb', { 'aria-label': T('skill') + ' ' + T('sk_' + me.K), on: { pointerdown: press('skill') }, html: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="41" class="r0"/><circle cx="50" cy="50" r="41" class="r1" stroke-dasharray="0 ${C}" transform="rotate(-90 50 50)"/></svg><span class="dk">${TT.skillIcon[me.K]}</span>` }) : null,
        this.dash = h('button.dashb', { 'aria-label': T('dash'), on: { pointerdown: press('dash') }, html: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="41" class="r0"/><circle cx="50" cy="50" r="41" class="r1" stroke-dasharray="0 ${C}" transform="rotate(-90 50 50)"/><g class="cut"><path d="M50 3v12M9.3 73.5l10.4-6M90.7 73.5l-10.4-6"/></g></svg><span class="dk"><svg viewBox="0 0 48 48"><path d="M27.5 4.5 11 26.5c-.8 1-.1 2.5 1.2 2.5H21l-3.2 13.3c-.4 1.7 1.7 2.8 2.9 1.5L38 23.6c.9-1 .2-2.6-1.2-2.6h-9.6L30.6 6c.4-1.7-2-2.9-3.1-1.5z" fill="currentColor"/></svg></span>` }, h('em', T('dash'))));
      const c = sc.mode === 'teach' ? null : this.card(sc); if (c) { this.el.append(this.intro = c); this.el.classList.add('pre'); } this.ring = this.dash.querySelector('.r1'); if (this.sk) this.ring2 = this.sk.querySelector('.r1'); if (sc.rule) this.el.classList.add('rule', sc.rule); UI.$('#ui').append(this.el); requestAnimationFrame(() => this.el.classList.add('on'));
    }
    /* what is about to be run: shown while the camera goes round the starters */
    card(sc) { const w = T(sc.world), n = sc.def ? T.of(sc.def) : '', b = sc.id ? St.s.best[St.bk(sc.id, sc.speed)] : 0, f = St.s.far[(sc.rule ? sc.rule + ':' : '') + sc.world], mix = Object.keys(sc.sw || {}).map(k => T('sw_' + k)).join(' · '), k = sc.def ? TT.TRACKS.filter(t => t.world === sc.world).indexOf(sc.def) + 1 : 0, R = sc.mode === 'endless' ? [w, T('mode_' + (sc.rule || 'endless')), f ? T('record') + ' ' + T('laps', f) : T(sc.rule ? 'modeD_chase' : 'endlessD')] : sc.mode === 'time' ? [w + ' · ' + n, T('trial'), b ? T('best') + ' ' + T.time(b) : T('trialD')] : sc.rule ? [w + ' · ' + n, T('mode_' + sc.rule), T('modeD_' + sc.rule)] : [w + (k ? ' · ' + (sc.def.sp ? T('special') : T('race', k)) : ''), n || w, T('lv' + sc.level) + (sc.speed !== 1 ? ' · ' + T('sp' + sc.speed) : '') + ' · ' + T('laps', Math.round(sc.T.len / 10) * 10)]; return h('div.intro', h('i.pin.p1'), h('i.pin.p2'), h('small', R[0]), h('b', R[1]), h('span', R[2]), mix ? h('span.mx', mix) : null, sc.daily ? h('span.mx', T('today')) : null); }
    /* the card goes, the instruments come */
    begin() { if (!this.intro) return; this.el.classList.remove('pre'); const c = this.intro; this.intro = null; c.classList.add('out'); setTimeout(() => c.remove(), 500); }
    /* the name of an item, and below it what it does */
    gift(k, more) { this.msg.replaceChildren(); this.say(T('item_' + k), 'white', more ? 2300 : 1200); if (more && this.msg.lastChild) { this.msg.lastChild.classList.add('long'); this.msg.lastChild.append(h('small', T('itemD_' + k))); } }
    say(t, c, ms) { if (this.said === t && performance.now() - this.saidT < 900) return; this.said = t; this.saidT = performance.now(); const e = h('div.say' + (c ? '.' + c.replace(/ /g, '.') : ''), h('span', t)); while (this.msg.children.length > 1) this.msg.firstChild.remove(); this.msg.append(e); setTimeout(() => e.remove(), ms || 1300); }
    tell(html, text, c) { this.hint.replaceChildren(h('div.tip' + (c ? '.' + c : ''), html ? h('span.ti', { html }) : null, h('b', text))); this.hint.classList.add('on'); }
    untell() { this.hint.classList.remove('on'); }
    num(n) { this.cnt.replaceChildren(h('b' + (n === 0 ? '.go' : ''), n === 0 ? T('go') : String(n))); if (n === 0) setTimeout(() => this.cnt.replaceChildren(), 900); }
    set(k, v, f) { if (this.at[k] === v) return; this.at[k] = v; f(v); }
    frame(race, dt) {
      const r = this.me, L = race.T.len, sc = this.sc; this.f = (this.f || 0) + 1; if (this.f % 3 === 0) { const t = r.finish || Math.max(0, race.t); this.set('t', Math.floor(t * 10), v => { const s = v / 10, m = Math.floor(s / 60), q = s - m * 60; this.tm.textContent = m + ':' + (q < 10 ? '0' : '') + q.toFixed(1); }); }
      if (this.bib && race.t > .6 && !r.finish) this.set('p', r.place, v => { const b = this.bib.querySelector('b'); b.textContent = v; this.bib.dataset.p = v; again(this.bib, 'flip'); });
      if (this.f % 4 === 0) { const mq = r.s / L, near = clamp((mq - .80) / .17, 0, 1); /* the runners are only metres apart: the gaps are drawn much wider than they are, so that the heads can be told apart; near the line they are true */ for (const e of this.heads) { const d = e.r.s - r.s, q = clamp(lerp(mq + (d < 0 ? -1 : 1) * (1 - Math.exp(-Math.abs(d) / 11)) * .32, e.r.s / L, near), 0, 1); this.set('h' + e.r.id, Math.round(q * 400), v => { e.style.setProperty('--at', v / 4 + '%'); }); } this.goals(race, r, sc); if (sc.mode === 'endless') this.set('d', Math.floor(Math.max(0, r.s)), v => { this.el.querySelector('.dist b').textContent = v; }); }
      this.set('e', Math.round(r.energy * 50), v => { const k = v / 50 / 3; this.ring.setAttribute('stroke-dasharray', (k * C).toFixed(1) + ' ' + C.toFixed(1)); this.dash.classList.toggle('can', v >= 50); this.dash.classList.toggle('full', v >= 149); }); if (this.sk) { this.set('sp', r.sk > 0 ? -Math.round(r.sk / (r.skD || 1) * 50) : Math.round(r.pow * 50), v => { this.ring2.setAttribute('stroke-dasharray', (Math.abs(v) / 50 * C).toFixed(1) + ' ' + C.toFixed(1)); this.sk.classList.toggle('can', v >= 50); this.sk.classList.toggle('run', v < 0); }); } if (this.sp) this.speedo(race, r); this.set('dn', r.dashT > 0 ? 1 : 0, v => this.dash.classList.toggle('run', !!v));
      const it = r.spinT > 0 ? TT.ITEMS[Math.floor(race.t * 11) * 5 % TT.ITEMS.length] : r.item; this.set('i', it || '', v => { if (v) { const n = UI.ico(v); this.si.replaceWith(n); this.si = n; } this.slot.classList.toggle('on', !!v); }); this.set('is', r.spinT > 0 ? 1 : r.item ? 2 : 0, v => { this.slot.classList.toggle('spin', v === 1); this.slot.classList.toggle('got', v === 2); });
      if (this.f % 6 === 0) { let w = ''; for (const q of race.shots) if (q.by !== r.id && (q.k === 'pumpkin' || q.k === 'pea' || q.k === 'frisbee' || q.to === r.id) && q.s < r.s && q.s > r.s - 26 && (q.k !== 'mudball' && q.k !== 'bees' ? Math.abs(q.x - r.x) < 3.4 : q.to === r.id)) w = q.k; for (const q of race.shots) if (!w && q.k === 'stray' && q.s > r.s + 1 && q.s < r.s + 24 && Math.abs(q.x - r.x) < 1.7) w = 'pumpkin'; this.set('w', w, v => { if (v) { const n = UI.ico(v === 'pea' ? 'peas' : v); this.wi.replaceWith(n); this.wi = n; TT.snd('tick'); } this.warn.classList.toggle('on', !!v); }); }
    }
    /* the line under the clock: what counts in this kind of race */
    goals(race, r, sc) {
      if (!sc.rule && !race.boss) return; let t = '', hot = 0; if (race.t < 0 || r.finish) t = ''; else if (sc.rule === 'out') { const s = Math.ceil(race.nextOut - race.t), n = race.R.filter(q => !q.finish).length; t = T('outIn', Math.max(0, s)); hot = r.place === n && s <= 6 ? 2 : s <= 3 ? 1 : 0; if (hot === 2 && s !== this.tk) TT.snd('tick2'); this.tk = s; } else if (sc.rule === 'snack') t = T('snacksN', r.snacks); else if (sc.rule === 'crown') { t = T('held', r.hold.toFixed(1)); hot = race.crown.by === r.id ? 3 : 0; } else if (race.boss) { const g = Math.max(0, Math.round(r.s - race.boss.s - 2.4)); t = T('gapM', g); hot = g < 9 ? 2 : g < 18 ? 1 : 0; }
      this.set('g', t + hot, () => { if (!this.gi) { this.gi = h('b'); this.goal.append(UI.ico(sc.rule === 'crown' ? 'crownhat' : sc.rule === 'snack' ? 'snack_' + r.kind : race.boss ? 'pumpkin' : 'nap'), this.gi); if (sc.rule === 'out') { const c = h('span.gc', { html: I.clock }); this.goal.firstChild.replaceWith(c); } } this.gi.textContent = t; this.goal.dataset.h = hot; this.goal.classList.toggle('on', !!t); });
    }
    /* a surprise: first the warning, then what it is with the time that is left */
    hap(k, on) { clearTimeout(this.hbT); this.hb.replaceChildren(UI.ico(TT.hapIcon(k)), h('span', h('b', T('hap_' + k)), h('small', T('hapD_' + k))), on ? h('i', { style: { animationDuration: TT.HAPS[k] + 's' } }) : h('em', '!')); this.hb.classList.add('on'); this.hb.classList.toggle('soon', !on); this.el.classList.add('haps'); }
    hapOff() { this.hb.classList.remove('on'); this.hbT = setTimeout(() => this.el.classList.remove('haps'), 260); }
    /* the speedometer: the number, five gears, and how far it is to the next one */
    speedo(race, r) {
      if (this.f % 4 === 0) this.set('v', r.finish ? -1 : TT.kmh(r.v), v => { if (v >= 0) this.spb.textContent = v; }); this.set('g5', r.gear, (v) => { const up = v > (this.g5 || 0); this.g5 = v; this.sp.dataset.g = v; this.sp.querySelectorAll('.gs i').forEach((e, i) => e.classList.toggle('on', i <= v)); this.sp.classList.remove('up', 'down'); if (race.t > .5) again(this.sp, up ? 'up' : 'down'); });
      if (this.f % 3 === 0) this.set('gm', r.gear > 3 ? 0 : Math.round(r.gm * 20), v => { const L = this.sp.querySelectorAll('.gs u'); L.forEach((e, i) => { e.style.transform = `scaleY(${i === r.gear + 1 ? v / 20 : 0})`; }); }); this.set('dr', r.dr >= 1.5 ? 2 : r.dr >= .6 ? 1 : 0, v => { this.sp.dataset.d = v; });
    }
    lose(n) { this.hearts.children[n].classList.add('off'); }
    drop() { this.el.classList.remove('on'); setTimeout(() => this.el.remove(), 300); }
  }
  TT.Hud = Hud;
})();
/* ==== src/app/34-race.js ==== */
/* One race from the first look at the starters to the results. Modes: race, time (alone against your own ghost), endless, teach. */
(function () {
  'use strict';
  const { clamp, lerp, damp, sstep } = TT, T = TT.T, St = TT.Store, In = TT.In, UI = TT.UI, G = TT.G, STEP = 1 / 60, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const BONUS = [30, 20, 12, 8, 5, 3], HARD = [.8, 1, 1.2, 1.5, 2], QUICK = [.8, 1, 1.25, 1.6], pan = (V, x) => clamp((x - V.actors[V.me].x) / 7, -1, 1);
  /* who runs: you and five others, all different */
  TT.starters = (kind, seed) => { const r = TT.rng(seed), L = Object.keys(TT.ANIMALS).filter(k => k !== kind); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, 5).map(k => ({ kind: k, coat: 'abc'[Math.floor(r() * 3)] })); };
  class RaceScene {
    /* o: { mode, id (track), world, level, seed, list: other runners, net } */
    constructor(o) { o = Object.assign({}, o); if (o.after) { this.after2 = o.after; delete o.after; } Object.assign(this, { mode: 'race', level: 1, speed: 1, rule: '', seed: 1 + Math.floor(Math.random() * 1e6) }, o); this.sw = Object.assign({}, this.sw); this.pure = !this.rule && !Object.keys(this.sw).length; this.score = this.rule === 'snack' || this.rule === 'crown'; this.wake = 1; this.k = 1; this.acc = 0; this.ph = 'intro'; this.paused = false; this.endT = 0; this.loops = {}; }
    async load() {
      if (this.mode === 'teach') { this.world = 'farm'; this.track = TT.teachTrack(); this.list = []; } const V = G.V, s = St.s, my = this.mine ? { kind: this.mine.kind, coat: this.mine.coat, wear: this.mine.wear } : { kind: s.animal, coat: St.coat(s.animal) }, def = this.id ? TT.track(this.id) : null, world = this.world = def ? def.world : this.world || 'farm'; let list = this.list || (this.mode === 'race' ? TT.starters(my.kind, this.seed) : []);
      const [A] = await Promise.all([G.world(world), F0(my)]); let L = await G.cast([my, ...list], 14000); if (!L) { const have = Object.keys(TT.ANIMALS).filter(k => TT.Files.has('an ' + k)); list = list.map((q, i) => Object.assign({}, q, { kind: have[i % have.length], coat: 'a' })); L = await G.cast([my, ...list]); }
      this.def = def; const T2 = this.T = this.track || (this.mode === 'endless' ? TT.endlessTrack(world, this.seed) : TT.buildTrack(def, { mirror: !!this.sw.mirror, coins: this.mode === 'race' && !this.net })); if (this.mode === 'race' && !this.net && def) { const got = s.paws[this.id] || 0; if (got) { T2.things = T2.things.filter(q => q.kind !== 'pawcoin' || !(got >> q.n & 1)); T2.done(); } } if (this.mode === 'time') { T2.things = T2.things.filter(q => q.kind !== 'box'); T2.done(); }
      await Promise.race([Promise.all([TT.Files.wear(my.kind).catch(() => {}), ...L.map(q => TT.Files.wear(q.kind).catch(() => {}))]), TT.wait(5000)]); V.world(A, T2, { snack: 'snack_' + my.kind, fog: this.sw.fog }); this.ghost = this.mode === 'time' ? St.ghost(this.id) : null; const cast = L.map(q => q); if (this.ghost) { const g = await TT.Files.animal(this.ghost.k, this.ghost.c).catch(() => null); if (g) cast.push(g); else this.ghost = null; } V.cast(cast.map(q => Object.assign({}, q, { shells: 12 })));
      const names = L.map((q, i) => i === 0 ? T('you') : (this.list && this.list[i - 1] || {}).name || T.nick(q.kind)), race = this.race = new TT.Race({ track: T2, seed: this.seed, level: this.level, speed: this.speed, rule: this.rule, sw: this.sw, items: this.mode !== 'time', mode: this.mode === 'teach' ? 'race' : this.mode, gears: this.mode !== 'teach', lead: this.mode === 'teach' ? 3.2 : 5.6, runners: L.map((q, i) => ({ kind: q.kind, coat: q.coat, name: names[i], bot: i ? new TT.Bot(this.level, this.seed + i * 13) : null })) });
      const me = this.me = race.R[0]; race.lead = me; race.coins = this.mode === 'race' && !this.net; if (this.mode === 'teach') me.pow = 0; else if (!this.net && St.bond(me.kind) >= 4) me.pow = .7; if (this.net) this.net.setup(this); if (this.mode === 'race' && !this.net) { const n = race.R.length, q = n > 3 ? 3 + Math.floor(Math.random() * (n - 3)) : n - 1, b = race.R[q]; [me.s, b.s] = [b.s, me.s]; [me.x, b.x] = [b.x, me.x]; for (const r of [me, b]) { r.ps = r.s; r.px = r.x; } } if (this.mode === 'time') me.energy = 3; if (this.mode === 'endless') { me.energy = 1; this.life = 3; }
      if (this.ghost) { const g = this.gr = new TT.Runner({ id: race.R.length, kind: this.ghost.k, coat: this.ghost.c }); g.ghost = 1; race.all = race.R.concat(g); this.ghostStep(-1, 0); } this.rec = []; if (TT.dressUp) race.R.forEach((r, i) => TT.dressUp(V.actors[i], r.kind, this.net ? (i === 0 ? this.mine : this.list[i - 1]).wear : i === 0 ? St.wear(r.kind) : TT.botWear ? TT.botWear(this.seed + i, r.kind) : null)); race.R.forEach((r, i) => { V.actors[i].trail = this.net ? r.trail || '' : i === 0 ? s.trail : ''; });
      me.face = .18; for (const r of race.R) if (r !== me) r.face = PI * (.3 + .2 * (r.id % 3)); V.me = 0; V.c.first = true; V.off[0] = V.off[1] = 0; In.clear(); this.hud = new TT.Hud(this); if (this.mode === 'teach') { me.energy = .4; this.lesson = new TT.Lesson(this); } this.k = 1; this.acc = 0; this.draw(1 / 60); V.prime(race); for (let i = 0; i < 2; i++) this.draw(1 / 60); if (TT.Snd) TT.Snd.cast(race.R.map(r => r.kind)); G.awake(true); In.on = true; if (TT.Snd) TT.Snd.music(world, { fade: .8 }); this.levelled = 0; if (this.net) await this.net.gate(this);
    }
    /* one picture */
    frame(dt) {
      const race = this.race, me = this.me, V = G.V; if (this.paused) return; let k = this.k; if (V.hold > 0) { V.hold -= dt; if (!this.net) k *= .05; } const I = me.inp; I.steer = In.steer; if (In.take('jump')) { if (this.ph === 'intro' && race.t < -3.25 && !this.net) race.t = -3.25; else if (race.t > -3) I.jump = 1; } if (In.take('dash')) I.dash = 1; if (In.take('item')) I.item = 1; if (In.take('skill')) I.skill = 1; if (this.net) this.net.before(this, dt);
      if (this.net) { const w = this.net.time(); if (w - race.t > .6) race.t = w - STEP; this.acc = clamp(w - race.t, 0, .7); } else { /* the crown and the snacks count until the last one is home: the rest of the race runs by faster */ if (this.score && this.ph === 'over' && this.endT > 1.6) k = 3; this.acc += dt * k; } let n = 0; const top = this.net ? 44 : 6; while (this.acc >= STEP && n < top) { race.step(STEP); this.acc -= STEP; n++; for (const e of race.ev) this.happen(e); race.ev.length = 0; this.after(); } if (n >= top) this.acc = 0; this.draw(dt, Math.min(1, k)); this.hud.frame(race, dt); this.listen(dt);
      if (this.ph === 'over' && (this.endT += dt) > (this.mode === 'endless' ? 1.3 : 2.1) && !this.shown && (!this.score || this.endT > (this.net ? 20 : 8) || race.R.every(r => r.finish))) { this.shown = 1; if (this.score && !this.net) this.runOut(); this.hud.untell(); this.results(); } else if (this.ph === 'over' && this.score && !this.shown && this.endT > 2.1 && !this.waits) { this.waits = 1; this.hud.tell(null, T('waitRun')); }
      if (this.shown && this.score && this.net && this.box && !this.allIn && (this.upT = (this.upT || 0) + dt) > .5) { this.upT = 0; this.allIn = race.R.every(r => r.finish); this.box.update(this.relist()); }
    }
    draw(dt, k) { const V = G.V, r = this.race, ph = this.ph; if (r.t > -5.6 && !this.levelled && In.mode === 'tilt') this.levelled = In.level() ? 1 : 0; if (r.t > -.9 && this.levelled === 1 && In.mode === 'tilt') { In.level(); this.levelled = 2; } V.frame(r, clamp(this.acc / STEP, 0, 1), dt, { tilt: In.mode === 'tilt' ? In.roll : In.live * .10, slow: k, camera: ph === 'intro' ? this.introCam : ph === 'over' && this.mode !== 'endless' ? this.endCam : null, clear: ph === 'over' }); }
    after() {
      const race = this.race, me = this.me; if (this.ph === 'intro' && race.t > -2.95) { this.hud.begin(); if (this.mode === 'race' && St.s.races < 6 && !this.tipped) { this.tipped = 1; this.hud.tell(In.usesKeys() ? null : TT.icon.tap, T(In.usesKeys() ? 'startTipK' : 'startTip')); } } if (this.ph === 'intro' && race.t > -2.6) this.ph = 'race'; if (this.mode === 'time') { if (this.ph === 'race' && race.t >= 0 && !me.finish && race.tick % 6 === 0) this.rec.push(Math.round(me.s * 20), Math.round(me.x * 50), Math.round(me.y * 30)); if (this.gr) this.ghostStep(race.t, STEP); }
      if (this.mode === 'endless') { race.warp = race.boss ? 1 : 1 + Math.min(.42, Math.max(0, me.s) / 5200); if (me.s > this.T.len - 60 && this.ph === 'race') this.finish(); } if (this.lesson) this.lesson.step(race, me);
    }
    ghostStep(t, dt) { const g = this.gr, P = this.ghost.p, i = Math.max(0, t * 10), a = Math.min(Math.floor(i), P.length / 3 - 1), b = Math.min(a + 1, P.length / 3 - 1), f = clamp(i - a, 0, 1), q = o => lerp(P[a * 3 + o], P[b * 3 + o], f); g.ps = g.s; g.px = g.x; g.py = g.y; if (t < 0) { g.s = g.ps = -1.2; g.x = g.px = this.me.x > 0 ? -1.4 : 1.4; g.v = 0; return; } const s = q(0) / 20; g.v = dt ? clamp((s - g.s) / dt, 0, 24) : 0; g.s = s; const x = q(1) / 50; g.vx = dt ? (x - g.x) / dt : 0; g.x = x; g.y = q(2) / 30; g.air = g.y > .05 ? 1 : 0; g.st = damp(g.st, clamp(g.vx / 6, -1, 1), 8, dt || .016); g.th = damp(g.th, clamp(g.vx / Math.max(g.v, 6), -.6, .6), 8, dt || .016); g.vy = 0; }
    /* sounds, shaking of the phone and calls for one event */
    happen(e) {
      const V = G.V, me = this.me, race = this.race, r = e.r >= 0 ? race.R[e.r] : null, mine = r === me, H = this.hud, S = TT.Snd, near = r ? Math.abs(r.s - me.s) : 0; V.event(e, race); if (this.net) this.net.event(this, e); const v = mine ? 1 : clamp(.62 - near / 34, 0, .55), p = r && !mine && V.actors[r.id] ? pan(V, V.actors[r.id].x) : e.x !== undefined && !mine ? pan(V, e.x) : 0;
      const snd = (n, o) => { if (v > .04 && S) S.play(n, Object.assign({ v, pan: p }, o)); }, say = (n, w) => { if (S && r && (mine || (near < 9 && Math.random() < .4))) S.voice(r.kind, w || n, { v: v * .9, pan: p }); };
      switch (e.t) {
        case 'count': if (S) S.play('count'); H.num(e.n); TT.buzz(12); break; case 'go': if (S) S.play('go'); H.num(0); if (this.tipped) H.untell(); if (this.mode !== 'teach') TT.buzz(40); break;
        case 'start': if (mine) { snd('start'); H.say(T('mPerfect'), 'gold'); TT.buzz(30); } break; case 'early': if (mine) { snd('early'); H.say(T('mEarly'), 'red'); } break; case 'ready': if (mine) snd('ready'); break;
        case 'jump': snd('jump'); if (Math.random() < .35) say('jump'); break; case 'land': snd('land', { v: v * clamp(e.v / 9, .3, 1) }); if (mine && e.v > 8) TT.buzz(14); break; case 'ramp': snd('ramp'); break; case 'trick': snd('trick'); say('happy'); break; case 'trickland': snd('trickland'); if (mine) { this.did('trick'); H.say(T('mTrick'), 'gold'); TT.buzz(24); } break;
        case 'dash': snd('dash'); say('happy'); if (mine) this.did('dash'); if (mine) TT.buzz(28); break; case 'hit': snd(e.kind === 'soap' ? 'skid' : 'crash'); say('hurt'); if (mine) { TT.buzz([50, 30, 40]); if (this.mode === 'endless') this.hurt(); this.fell = 1; } break; case 'pop': snd('shield'); if (mine) { H.say(T('mShield'), 'blue'); TT.buzz(30); } break; case 'wool': snd('wool'); if (mine) { H.say(T('mWool'), 'blue'); TT.buzz(30); } break;
        case 'splash': snd('splash'); say('hurt'); if (mine) { this.fell = 1; TT.buzz([40, 40, 60]); if (this.mode === 'endless') this.hurt(); } break; case 'edge': snd('edge'); if (mine) TT.buzz(16); break; case 'near': if (mine) { this.did('near'); snd('near'); this.nearN = race.t - (this.nearT || -9) < 2.2 ? (this.nearN || 1) + 1 : 1; this.nearT = race.t; H.say(T('mNear') + (this.nearN > 1 ? ' ×' + this.nearN : ''), 'mint'); TT.buzz(10); } break;
        case 'snack': if (mine) { snd('snack', { p: Math.min(12, (e.n || 1) - 1) }); if (e.n && e.n % 10 === 0) H.say(T('mCombo', e.n), 'gold'); if (me.energy >= 3 && !this.fullT) { this.fullT = 1; if (S) S.play('energy'); } if (me.energy < 2.9) this.fullT = 0; } break;
        case 'big': snd('big'); say('happy'); if (mine) TT.buzz(20); break; case 'box': snd('box'); break; case 'item': if (mine) { snd('item'); TT.buzz(14); const n = St.s.itm[e.k] || 0; if (n < 2 && this.mode !== 'teach') { St.s.itm[e.k] = n + 1; St.save(); } H.gift(e.k, n < 2); } break; case 'use': snd(e.k); if (mine) TT.buzz(24); break; case 'nap': snd('nap'); if (mine) { this.napping = 1; H.tell(In.usesKeys() ? null : TT.icon.tilt, T(In.usesKeys() ? 'mWakeK' : 'mWake'), 'nap'); say('sleepy'); } break;
        case 'back': case 'smashsoap': case 'scrape': case 'knock': case 'shoo': case 'burst': case 'smash': case 'bump': case 'up': case 'mud': case 'water': case 'ice': case 'grown': case 'slip': case 'pad': snd(e.t); if (mine && (e.t === 'smash' || e.t === 'burst')) TT.buzz(26); if (mine && e.t === 'bump') TT.buzz(14); if (mine && e.t === 'slip' && (this.slips || 0) < 3 && race.t - (this.slipT || -99) > 12) { this.slips = (this.slips || 0) + 1; this.slipT = race.t; H.say(T('mSlip'), 'blue'); } break; case 'mudhit': snd('mudhit'); if (mine) { TT.buzz([30, 20, 30]); say('hurt'); } break; case 'boom': snd('boom'); if (mine) TT.buzz(36); break; case 'beesoff': snd('beesoff'); break;
        case 'swapped': case 'caught': case 'honeyed': case 'shoved': case 'stung': snd(e.t); say('hurt'); if (mine) { H.say(T(e.t === 'swapped' ? 'mSwapped' : e.t === 'caught' ? 'mCaught' : e.t === 'honeyed' ? 'mHoneyed' : e.t === 'shoved' ? 'mShoved' : me.energy >= 1 ? 'mStung' : 'mStungNo'), 'red', e.t === 'stung' ? 1900 : 1300); TT.buzz([30, 20, 40]); } break;
        case 'flat': snd('flat'); if (mine) { H.say(T('mFlat'), 'red'); TT.buzz([60, 30, 60]); } break;
        case 'shotgone': if (S) { const q = clamp(1 - Math.abs(e.s - me.s) / 30, 0, .8); if (q > .05 && e.hit) S.play('shotgone', { v: q, pan: clamp((e.x - me.x) / 7, -1, 1) }); } break; case 'scored': if (mine) { snd('scored'); this.did('hit'); const q = race.R[e.on]; if (q) H.say(T('mHitBy', q.name), 'gold'); } break; case 'finish': if (mine) this.finish(); else snd('finish', { v: v * .5 }); break;
        default: this.happen2(e, { r, mine, H, snd, say, v, S });
      }
    }
    /* works out the rest of the race at once */
    runOut() { const R = this.race; for (let i = 0; i < 7200 && !R.R.every(r => r.finish); i++) { R.step(STEP); R.ev.length = 0; } }
    /* counts for the small tasks */
    did(k, v) { if (this.mode !== 'teach') TT.Tasks.add(k, v); }
    /* the same for everything that came with the skills, the newer items and the fairground */
    happen2(e, o) {
      const { r, mine, H, snd, say, v, S } = o, me = this.me, race = this.race, name = i => i === me.id ? T('you') : (race.R[i] || {}).name || '';
      switch (e.t) {
        case 'charged': if (mine) { snd('charged'); TT.buzz(16); if (!((St.s.sks.n || 0) >= 4)) { St.s.sks.n = (St.s.sks.n || 0) + 1; H.say(T('mSkill'), 'gold'); } } break;
        case 'skill': snd('sk_' + e.k); if (e.k === 'roar' || e.k === 'boo') say('win'); else say('happy'); if (mine) { this.did('skill'); TT.buzz([24, 30, 40]); H.say(T('sk_' + e.k), 'gold', 1400); } break;
        case 'steamed': case 'scared': case 'robbed': case 'rained': case 'pelted': snd(e.t); say('hurt'); if (mine) { H.say(T({ steamed: 'mSteam', scared: 'mBoo', robbed: 'mRob', rained: 'mRain', pelted: 'mPelt' }[e.t]), 'red', e.t === 'rained' ? 2000 : 1300); TT.buzz([30, 20, 40]); } if (race.R[e.by] === me && !mine) this.did('hit'); break;
        case 'gear': if (mine && race.t > .3) { if (e.d > 0) { snd('gearup', { p: e.n - 2 }); if (e.n === 4) { H.say(T('mGearTop'), 'gold'); TT.buzz(20); } } else snd('geardown'); } break;
        case 'drifting': snd('drifting', { p: e.n > 1 ? 4 : 0 }); if (mine) TT.buzz(e.n > 1 ? 16 : 8); break; case 'drift': snd('drift', { p: e.n > 1 ? 3 : 0 }); if (mine) { say('happy'); H.say(T('mDrift' + e.n), e.n > 1 ? 'gold' : 'blue'); TT.buzz(e.n > 1 ? [20, 20, 34] : 20); } break;
        case 'gate': if (mine) { snd(e.n ? 'gateok' : 'gateno'); H.say(e.n ? T('mGate') : T('mGateNo', Math.max(1, e.need - e.v)), e.n ? 'mint' : 'white'); if (e.n) TT.buzz([24, 20, 40]); } break; case 'overtake': if (mine) { snd('overtake'); if (e.n > 1 && race.t - (this.ovT || -9) > 4) { this.ovT = race.t; H.say(T('mOver'), 'blue', 1000); } } break;
        case 'last': if (mine) { snd('lastrun'); H.say(T('mLast'), 'gold', 1600); TT.buzz([20, 30, 20, 30, 50]); } break; case 'hapsoon': if (S && this.ph === 'race') { S.play('hapsoon', { v: .8 }); H.hap(e.k, 0); } break; case 'hap': if (this.ph === 'race') { if (S) S.play('hap', { v: .85 }); H.hap(e.k, 1); TT.buzz([20, 30, 40]); } break; case 'hapend': H.hapOff(); break;
        case 'flip': snd('flip'); if (mine) { say('happy'); TT.buzz([30, 20, 60]); } break; case 'chomp': snd('chomp'); if (mine) TT.buzz(22); break;
        case 'mirrored': snd('mirrored'); if (mine) H.say(T('mMirror'), 'blue'); break; case 'safe': snd('safe'); break; case 'pricked': snd('pricked'); if (mine) H.say(T('mSafe'), 'blue'); break; case 'catland': snd('catland'); if (mine) { H.say(T('mCat'), 'gold'); TT.buzz(24); } break;
        case 'hop': case 'pass': case 'belt': case 'gust': case 'caughtdisc': snd(e.t); break; case 'floats': snd('floats'); if (mine) H.say(T('mFloat'), 'mint'); break;
        case 'tramp': snd('tramp'); say('happy'); if (mine) TT.buzz(24); break; case 'cannon': snd('cannon'); say('happy'); if (mine) { H.say(T('mCannon'), 'gold'); TT.buzz([50, 30, 60]); } break; case 'hoop': snd('hoop'); if (mine) { this.did('hoop'); H.say(T('mHoop'), 'gold', 900); TT.buzz(16); } break;
        case 'coin': if (mine) { const s = St.s; snd('coin'); s.paws[this.id] = (s.paws[this.id] || 0) | 1 << e.n; s.snacks += 10; this.coinN = (this.coinN || 0) + 1; St.save(); this.did('coin'); H.say(T('mCoin', St.paws(this.id)), 'gold', 1700); TT.buzz([20, 40, 30]); } break;
        case 'crown': if (S) S.play('crown', { v: mine ? 1 : .5 }); H.say(mine ? T('mCrown') : T('mCrownBy', name(e.r)), mine ? 'gold' : 'white'); if (mine) TT.buzz([30, 30, 50]); break; case 'crownoff': if (S) S.play('crownoff', { v: .7 }); H.say(T('mCrownOff'), 'white', 1000); break;
        case 'out': if (S) S.play('out', { v: mine ? 1 : .55 }); if (mine) { TT.buzz([80, 40, 80]); H.say(T('mOut'), 'red'); this.finish(); } else H.say(T('mOutBy', name(e.r)), 'white', 1300); break;
        case 'gotcha': if (S) S.play('gotcha'); if (mine) { TT.buzz([120, 40, 160]); H.say(T('mGot'), 'red', 1800); this.finish(); } break;
      }
    }
    /* a word at the right moment, the first few times only: the bend, the gate, the gears */
    teachPace(race, me) {
      if (!race.gears || this.ph !== 'race' || race.t < 2 || this.net) return; const s = St.s.sks, H = this.hud; if (this.hintT) { if (race.t > this.hintT) { this.hintT = 0; H.untell(); } return; } if (this.napping || race.t - (this.hintL || 0) < 6) return; const tip = (k, ic, t) => { s[k] = (s[k] || 0) + 1; St.save(); this.hintL = race.t; this.hintT = race.t + 3; H.tell(ic, T(t)); };
      if ((s.pd || 0) < 3 && !me.drifts && Math.abs(this.T.val(this.T.kap, me.s + 7)) > .011) tip('pd', TT.icon.tilt, 'tDrift'); else if ((s.pg || 0) < 2 && race.gates.some(g => g.s > me.s + 12 && g.s < me.s + 42)) tip('pg', TT.paceIcon.gate, 'tGate'); else if ((s.pu || 0) < 1 && race.t > 9) tip('pu', TT.paceIcon.gear, 'tGear');
    }
    hurt() { if (this.ph !== 'race' || this.race.boss) return; this.life--; this.hud.lose(this.life); if (this.life <= 0) { this.finish(); } }
    listen(dt) { const S = TT.Snd, me = this.me, race = this.race, V = G.V; if (!S) return; const v = me.v / 12.7; S.loop('wind', this.ph === 'over' ? 0 : clamp((v - .55) * .9, 0, 1), .8 + v * .4); S.loop('fire', me.hot > 0 ? .8 : 0); S.loop('slide', me.on === 'ice' && !me.air ? clamp(Math.abs(me.vx) / 7, 0, 1) * .6 : 0); S.loop('snore', me.sleep > 0 ? .8 : 0); let pk = 0; for (const q of race.shots) if (q.k === 'pumpkin' || q.k === 'stray') pk = Math.max(pk, clamp(1 - Math.abs(q.s - me.s) / 26, 0, 1)); S.loop('pumpkin', pk * .8); let bz = me.bees > 0 ? .8 : 0; for (const q of race.shots) if (q.k === 'bees') bz = Math.max(bz, clamp(1 - Math.abs(q.s - me.s) / 22, 0, 1) * .8); S.loop('bees', bz); S.loop('rocketfly', me.rocket > 0 ? .9 : 0); S.loop('rain', me.wet > 0 ? .6 : 0); S.loop('glidewind', me.sk > 0 && (me.K === 'glide' || me.K === 'surf' || me.K === 'icepath' || me.K === 'moon') || (race.hap && race.hap.k === 'wind') ? .6 : 0); if (race.boss) S.loop('boss', this.ph === 'over' ? 0 : clamp(1.15 - (me.s - race.boss.s) / 46, .08, 1)); S.loop('ambient:' + this.world, .5); S.mood(this.ph !== 'race' || race.t < 0 ? .25 : this.mode === 'endless' ? clamp(me.s / 1600, .2, 1) : me.s > this.T.len * .8 || race.hap ? 1 : me.place <= 2 ? .72 : .5);
      if (this.napping && !(me.sleep > 0)) { this.napping = 0; this.hud.untell(); } this.teachPace(race, me); if (this.ph === 'race' && this.mode === 'race' && race.t > 6) { if (me.place === 1 && this.wasP > 1 && race.t - (this.firstT || -9) > 9) { this.firstT = race.t; this.hud.say(T('mFirst'), 'gold'); if (S) S.play('place1', { v: .6 }); } this.wasP = me.place; } }
    /* first a look at the starters from the front, then round to the back. The look starts from a side where nobody stands in between and the sun is on the faces */
    side() { const V = G.V, A = V.actors[0], L = V.W.light.sun, sun = Math.atan2(L[0], L[2]); let best = null, bw = 1e9; for (const a of [.50, -.50, .25, -.25, .80, -.80, 1.1, -1.1]) { const ph = A.yaw + a, cx = sin(ph) * 4.2, cz = cos(ph) * 4.2; let w = Math.abs(Math.abs(a) - .5) * .8 - cos(ph - sun) * .8; for (const B of V.actors) if (B !== A) { const bx = B.wx - A.wx, bz = B.wz - A.wz, u = clamp((bx * cx + bz * cz) / 17.6, 0, 1), q = Math.hypot(bx - cx * u, bz - cz * u); w += 3 * sstep(1.15, .5, q) * sstep(.02, .15, u); } if (w < bw) { bw = w; best = a; } } return best; }
    get introCam() {
      return this._ic || (this._ic = (cam, V, dt) => {
        const r = this.me, t = this.race.t, A = V.actors[0], o = this.o || (this.o = {}), por = V.asp < 1; if (this.sd0 === undefined) this.sd0 = this.side(); V.chase(r, dt, 0); const c = V.c, P = cam.position, yaw = A.yaw, u = sstep(-4.9, -2.75, t), dx = P.x - A.wx, dz = P.z - A.wz, R = Math.hypot(dx, dz), ph1 = Math.atan2(dx, dz), ph0 = yaw + this.sd0 * (1 - .12 * sstep(-5.6, -4, t)), up = this.sd0 > 0; let d = ((ph1 - ph0) % (2 * PI) + 2 * PI) % (2 * PI); if (!up) d -= 2 * PI;
        const ph = ph0 + d * u, big = .5 + .5 * A.big, q = lerp((por ? 4.3 : 3.7) * big, R, u) + sin(u * PI) * .5, y = lerp(A.wy + .92 * big, P.y, u * u * (3 - 2 * u)), k = u * u; P.set(A.wx + sin(ph) * q, y, A.wz + cos(ph) * q); this.T.pos(r.s - .3, r.x * .8, .56 * big, o); cam.up.set(0, 1, 0); cam.lookAt(lerp(o.x, c.lx, k), lerp(o.y, c.ly, k), lerp(o.z, c.lz, k)); cam.rotateZ(c.roll * u); cam.fov = lerp(por ? 50 : 38, cam.fov, u);
      });
    }
    /* after the line: round to the front, down to the height of the face */
    get endCam() { return this._ec || (this._ec = (cam, V, dt) => { const A = V.actors[0], por = V.asp < 1, tt = this.endT, card = this.box && this.box.card, free = this.free = damp(this.free || .47, por && card && card.offsetTop ? clamp(card.offsetTop / innerHeight, .16, .62) : .47, 6, dt); if (!this.e0) { V.c.first = false; this.e0 = { ph: Math.atan2(cam.position.x - A.wx, cam.position.z - A.wz), R: Math.hypot(cam.position.x - A.wx, cam.position.z - A.wz), y: cam.position.y - A.wy, lx: V.c.lx, ly: V.c.ly, lz: V.c.lz, fov: cam.fov, roll: V.c.roll }; const L = V.W.light.sun, s = Math.atan2(L[0], L[2]), f = A.yaw; this.sd = Math.sin(s - f) >= 0 ? 1 : -1; } const e = this.e0, u = sstep(.05, 1.9, tt), yaw = A.yaw, ph1 = yaw + this.sd * (.46 + .05 * sin(tt * .5)), d = ((ph1 - e.ph) % (2 * PI) + 3 * PI) % (2 * PI) - PI, ph = e.ph + d * u, big = A.big, R = lerp(e.R, (por ? clamp(1.36 / free, 3.5, 5.7) : 3.1) * Math.max(1, ((TT.TALL || {})[this.me.kind] || 1.1) / 1.14) * (.5 + .5 * big), u), y = lerp(e.y, .92 + .05 * sin(tt * .7), u); cam.position.set(A.wx + sin(ph) * R, A.wy + y, A.wz + cos(ph) * R); const k = sstep(0, 1.1, tt); cam.up.set(0, 1, 0); cam.lookAt(lerp(e.lx, A.wx, k), lerp(e.ly, A.wy + .60, k), lerp(e.lz, A.wz, k)); cam.rotateZ(e.roll * (1 - k)); cam.fov = lerp(e.fov, por ? 44 : 34, u); const w = this.shown ? 1 : 0; this.sh = damp(this.sh || 0, w, 5, dt); V.off[1] = (por ? .99 - free * 1.1 : 0) * this.sh; V.off[0] = por ? 0 : -.42 * this.sh; }); }
    finish() {
      if (this.ph === 'over') return; const me = this.me, race = this.race, S = TT.Snd; this.ph = 'over'; this.endT = 0; this.hud.el.classList.add('done'); this.hud.hapOff(); this.hud.untell(); if (this.mode === 'endless') { this.k = .28; race.R[0].v *= .3; race.warp = .001; if (race.boss) race.pace = .05; } else if (!this.net) { this.k = .34; setTimeout(() => { this.k = 1; }, 1050); } In.on = false; const good = this.mode === 'race' ? me.place <= 3 : true; if (this.mode === 'race' && this.rule === 'crown') this.did('crown', Math.round(me.hold)); if (S) { S.play('finish'); if (this.mode === 'race' || this.mode === 'time') { S.play('cheer', { v: good ? 1 : .5 }); setTimeout(() => S.music(good ? 'win' : 'lose', { fade: .3 }), 260); } S.voice(me.kind, good ? 'win' : 'happy', {}); } TT.buzz(good ? [40, 60, 40, 60, 120] : 40); if (this.mode === 'race' && !this.score && !me.out) this.hud.say(T('place' + me.place), me.place === 1 ? 'gold big' : 'white big', 2100); else if (this.mode === 'teach') this.hud.say(T('tDone'), 'gold', 2400); 
    }
    /* everybody in order; those who are still running get a guess */
    relist() { const race = this.race, R = race.R; if (this.rule) { race.places(); const L = race.order.slice(); L.forEach((r, i) => { r.rank = i + 1; r.est = r.finish; }); return L; } for (const r of R) { const left = Math.max(0, race.T.len - r.s); r.est = r.finish || race.t + left / Math.max(9, r.v * .92) + (r.tum > 0 ? 1 : 0); } const L = R.slice().sort((a, b) => (a.finish || 1e4 + a.est) - (b.finish || 1e4 + b.est)); L.forEach((r, i) => { r.rank = i + 1; if (i && !r.finish) r.est = Math.max(r.est, L[i - 1].finish || L[i - 1].est); }); return L; }
    /* what was won */
    tally() {
      const me = this.me, race = this.race, s = St.s, o = this.res = { mode: this.mode, list: [], fresh: [] }; if (this.mode === 'race') { o.list = this.relist(); if (this.rule) me.place = me.rank; o.place = me.place; o.rule = this.rule; o.val = this.rule === 'snack' ? r => T('snacksN', r.snacks) : this.rule === 'crown' ? r => T('held', r.hold.toFixed(1)) : this.rule === 'out' ? r => r.out ? T('outOrder') : '' : null; }
      const before = St.rosettes(), had = Object.keys(TT.FRIENDS).filter(k => St.has(k)); o.time = me.out ? 0 : me.finish; o.snacks = me.snacks; const kk = QUICK[this.speed] * HARD[this.level]; o.bonus = this.mode === 'race' ? Math.round((BONUS[me.place - 1] || 0) * kk) : this.mode === 'time' ? 10 : this.mode === 'endless' ? Math.floor(me.s / (race.boss ? 25 : 40)) : 0; if (this.mode !== 'teach') { s.snacks += o.snacks + o.bonus; s.races++; }
      if (this.mode === 'race' && this.id && !this.net && this.pure) { const k = this.id + ':' + this.level, m = me.place <= 3 ? 4 - me.place : 0; o.medal = m; o.up = m > (s.medals[k] || 0); if (o.up) s.medals[k] = m; s.last = this.id; } if ((this.mode === 'race' || this.mode === 'time') && this.id && me.finish && this.pure) { const bk = St.bk(this.id, this.speed), b = s.best[bk]; o.old = b; if (!b || me.finish < b) { o.record = !!b || this.mode === 'time'; s.best[bk] = +me.finish.toFixed(3); } }
      if (this.mode === 'time') { const g = this.ghost; o.ghost = g ? g.t : 0; if (!g || me.finish < g.t) { St.ghost(this.id, { t: +me.finish.toFixed(3), k: me.kind, c: me.coat, p: this.rec }); o.record = true; } } if (this.mode === 'endless') { o.dist = Math.max(0, Math.floor(me.s)); const fk = (this.rule ? this.rule + ':' : '') + this.world; o.old = s.far[fk] || 0; if (o.dist > o.old) { s.far[fk] = o.dist; o.record = o.old > 0; } } o.friends = Object.keys(TT.FRIENDS).filter(k => St.has(k) && !had.includes(k)); if (o.up && this.def) { const c = St.cup(this.def.world, this.level); if (c && this.id) { const L = TT.TRACKS.filter(t => t.world === this.def.world && !t.sp), n = L.filter(t => St.medal(t.id, this.level) > 0).length, ck = this.def.world + ':' + this.level; if (n === 3 && !(s.cupsWon || (s.cupsWon = {}))[ck]) { s.cupsWon[ck] = c; o.cup = this.def.world; } } } o.ros = St.rosettes() - before;
      /* friendship, tasks, the race of the day */
      if (this.mode !== 'teach') {
        const K = me.kind, b0 = St.bond(K); s.bond[K] = (s.bond[K] || 0) + (this.mode === 'race' ? me.place <= 3 ? 3 : 2 : this.mode === 'endless' ? 1 + Math.min(3, Math.floor(me.s / 500)) : 1); const b1 = St.bond(K); if (b1 > b0) { o.bond = b1; for (let i = b0 + 1; i <= b1; i++) s.snacks += { 2: 80, 5: 300 }[i] || 0; }
        this.did('snack', me.snacks); this.did('kinds', K); if (this.mode === 'race') { if (me.place === 1) this.did('win'); if (me.place <= 3) this.did('top'); if (!this.fell && !me.out) this.did('clean'); if (this.rule === 'out') this.did('out'); if (this.speed >= 2) this.did('fast'); } if (Object.keys(this.sw).length) this.did('mix'); if (race.boss) this.did('far', Math.floor(Math.max(0, me.s)));
        o.tasks = TT.Tasks.pay(); if (this.daily && me.place <= 3) o.daily = TT.Daily.win(this.daily);
      } o.coins = this.coinN || 0; St.save(); return o;
    }
    quitTeach() { if (this.left2) return; this.left2 = 1; St.s.taught = 1; St.save(); const o = this.after2; if (o) TT.play(o); else TT.toLobby(); }
    results() { this.hud.drop(); if (this.mode === 'teach') { this.quitTeach(); return; } const o = this.tally(); if (TT.Snd) setTimeout(() => TT.Snd.music(this.mode === 'race' && o.place > 3 ? 'result' : 'result', { fade: 1 }), 4200); this.box = TT.showResults(this, o); }
    pause() { if (this.paused || this.ph === 'over') return; if (this.net) return this.menu(); this.paused = true; In.on = false; if (TT.Snd) { TT.Snd.loop('wind', 0); TT.Snd.pause(true); } this.menu(); }
    menu() { const go = f => () => { UI.shut(el); f && f(); }, el = this.pm = TT.pauseSheet(this, { resume: go(() => this.resume()), again: go(() => { this.paused = false; if (TT.Snd) TT.Snd.pause(false); TT.restart(this); }), quit: go(() => { this.paused = false; if (TT.Snd) TT.Snd.pause(false); TT.toLobby(); }) }); }
    resume() { if (!this.paused) return; if (TT.Snd) TT.Snd.pause(false); const e = this.hud.cnt; let n = 3; const tick = () => { if (this.gone) return; if (n > 0) { this.hud.num(n); if (TT.Snd) TT.Snd.play('count', { v: .6 }); n--; setTimeout(tick, 420); } else { e.replaceChildren(); this.paused = false; In.clear(); In.on = true; if (In.mode === 'tilt') In.level(); G.last = performance.now(); } }; tick(); }
    leave() { this.gone = 1; In.on = false; this.wake = 0; G.awake(false); if (this.hud) this.hud.drop(); if (this.box) this.box.remove(); const S = TT.Snd; if (S) { for (const n of ['wind', 'fire', 'slide', 'snore', 'pumpkin', 'bees', 'rocketfly', 'boss', 'rain', 'glidewind', 'ambient:' + this.world]) S.loop(n, 0); } G.V.off[0] = G.V.off[1] = 0; G.V.hold = 0; if (this.net && this.net.left) this.net.left(this); }
  }
  const F0 = q => TT.Files.animal(q.kind, q.coat);
  TT.RaceScene = RaceScene;
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.scene && G.scene.pause && G.scene.race && !G.scene.net) G.scene.pause(); });
  addEventListener('keydown', e => { if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && G.scene && G.scene.race && !UI.stack.length && !G.scene.paused) G.scene.pause(); });
})();
/* ==== src/app/36-results.js ==== */
/* After the line: what was won. Also the short menu while a race is held. */
(function () {
  'use strict';
  const { clamp } = TT, T = TT.T, St = TT.Store, UI = TT.UI, G = TT.G, h = TT.h, I = TT.icon, wait = TT.wait;
  /* a number that counts up */
  const count = (el, to, ms, gone) => { const t0 = performance.now(), f = () => { if (gone()) return; const k = clamp((performance.now() - t0) / ms, 0, 1), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = v; if (k < 1) requestAnimationFrame(f); }; f(); };
  /* the bib with the place, pinned on */
  TT.bib = (n, sub, cls) => h('div.card.bibc' + (cls ? '.' + cls : ''), h('i.pin'), h('i.pin'), h('i.pin'), h('i.pin'), h('b', String(n)), sub ? h('small', sub) : null);
  TT.showResults = (sc, o) => {
    let dead = 0; const gone = () => dead, race = o.mode === 'race', end = o.mode === 'endless', me = sc.me, nx = race && !sc.net && sc.pure ? TT.nextTrack(sc.id) : null, good = race && o.place <= 3, S = TT.Snd;
    const title = race ? (o.place === 1 ? T('win') : good ? T('podium') : T('tryagain')) : end ? T('far') : o.record ? T('newbest') : T('trial');
    const line = L => L.map((r, i) => h('li' + (r === me ? '.me' : '') + (sc.net && r.seat >= 0 && r !== me ? '.pal' : ''), { style: { '--i': String(i) } }, h('em', String(i + 1)), UI.face(r.kind, r.coat), h('span', r.name), sc.net && r.seat >= 0 ? h('u', '+' + TT.Net.points[i]) : null, h('time', o.val ? o.val(r) : r.finish ? T.time(r.finish) : '≈ ' + T.time(r.est)))), rows = race ? h('ol.places', line(o.list)) : null;
    const big = race ? h('div.bigp', { 'data-p': String(o.place) }, o.medal ? TT.rosette(o.medal, String(o.place), 'pop') : h('div.nop', h('b', String(o.place)))) : end ? h('div.dist2', h('b', '0'), h('span', ' m')) : h('div.dist2', h('b', T.time(o.time)));
    const facts = h('div.facts'); const fact = (k, v, c) => facts.append(h('span' + (c ? '.' + c : ''), h('small', k), h('b', v)));
    if (race) { if (o.rule) fact(T('mode_' + o.rule), o.val(me) || T.time(o.time || sc.race.t)); else fact(T('time'), o.time ? T.time(o.time) : '–', o.record ? 'new' : ''); if (o.old && !o.record) fact(T('best'), T.time(o.old)); } else if (end) { for (const f of o.facts || []) fact(f[0], f[1]); if (o.old) fact(T('record'), Math.max(o.old, o.dist) + ' m', o.record ? 'new' : ''); } else { if (o.ghost) fact(T('best'), T.time(Math.min(o.ghost, o.time)), o.record ? 'new' : ''); if (o.ghost) fact(T('ghost'), (o.time < o.ghost ? '−' : '+') + Math.abs(o.time - o.ghost).toFixed(2) + (T.zh() ? ' 秒' : ' s'), o.time < o.ghost ? 'new' : ''); }
    const sn = h('b', '0'), snk = h('div.gain', UI.ico('snack_' + me.kind), h('span', '+'), sn);
    const net = sc.net, N = TT.Net, nxt = net && N.host ? h('small') : null; let wait2 = null; const go = net ? N.host ? wait2 = h('button.btn.go', { disabled: true, tap: () => { out(); N.start(); } }, h('b', T('next')), nxt) : h('div.waith', h('i.spin'), h('b', T('hostStarts'))) : nx && good ? h('button.btn.go', { tap: () => { out(); TT.play({ mode: 'race', id: nx, level: sc.level, speed: sc.speed }); } }, h('b', T('next')), h('small', T(TT.track(nx).world) + ' · ' + T.of(TT.track(nx)))) : null, again = net ? h('button.btn.pale', { disabled: !!N.host, tap: () => { out(); TT.toRoom(); } }, h('b', T('toRoom'))) : h('button.btn' + (go ? '.pale' : '.go'), { tap: () => { out(); TT.restart(sc); } }, h('b', T('again'))), home = h('button.btn.pale', { tap: () => { out(); TT.toLobby(); } }, h('b', T('home')));
    /* with friends: the next race can start once everybody is through */
    const free = () => { if (!net || !N.host || dead) return; const t = N.room && TT.track(N.room.track); if (net.ended) { wait2.disabled = again.disabled = false; nxt.textContent = T(t.world) + ' · ' + T.of(t); } else nxt.textContent = T('waitRun'); }; if (net) { N.onend = free; free(); }
    const extra = h('div.xtra');
    const el = h('div#res', { class: (race ? 'race' : end ? 'endl' : 'time') + (good ? ' good' : '') }, h('div.card.rcard', h('i.pin'), h('i.pin'), h('i.pin'), h('i.pin'), h('div.rtop', big, h('div.rt', h('h2', title), h('p', sc.sub || (sc.def ? T(sc.world) + ' · ' + T.of(sc.def) : T(sc.world)) + (race ? ' · ' + T('lv' + sc.level) : '') + (sc.speed !== 1 ? ' · ' + T('sp' + sc.speed) : '')), facts)), rows, h('div.rbot', snk, o.bonus ? h('small.bon', race ? T('place' + o.place) + ' +' + o.bonus : '+' + o.bonus) : null, o.coins ? h('span.cn', UI.ico('pawcoin'), '+' + o.coins) : null), extra), h('div.rbtn', go, h('div.two', again, home)));
    UI.$('#ui').append(el); requestAnimationFrame(() => el.classList.add('on')); let once = 0; const out = () => { if (once) return; once = 1; };
    (async () => {
      await wait(360); if (dead) return; if (o.medal) { TT.snd('rosette'); TT.buzz([20, 40, 60]); } await wait(420); if (dead) return; if (o.snacks + o.bonus) { count(sn, o.snacks + o.bonus, 900, gone); for (let i = 0; i < 7; i++) setTimeout(() => { if (!dead) TT.snd('count', { v: .25, p: i }); }, i * 120); } if (end) { count(el.querySelector('.dist2 b'), o.dist, 1200, gone); }
      if (o.record) { await wait(700); if (dead) return; TT.snd('record'); el.querySelector('.rcard').append(h('div.stamp', T('newbest'))); }
      const line2 = (ic, t, n) => { TT.snd('task'); const e = h('div.xl', ic, h('b', t), n ? h('u', '+' + n) : null); extra.append(e); requestAnimationFrame(() => e.classList.add('on')); }; if (o.daily) { await wait(500); if (dead) return; line2(h('i', { html: I.list }), T('today'), o.daily); } for (const t of o.tasks || []) { await wait(450); if (dead) return; line2(h('i', { html: I.check }), T('tk_' + t.k, t.to), t.r); }
      if (o.bond) { await wait(700); if (dead) return; await bondUp(me.kind, o.bond); if (dead) return; }
      for (const k of o.friends) { await wait(900); if (dead) return; await friend(k, gone); } if (o.cup) { await wait(700); if (dead) return; cup(o.cup, sc.level); }
    })();
    return { el, card: el.querySelector('.rcard'), update(L) { if (rows && !dead) rows.replaceChildren(...line(L)); }, remove() { if (N) N.onend = null; dead = 1; el.classList.remove('on'); setTimeout(() => el.remove(), 260); } };
  };
  /* a new animal has come along */
  const friend = (k, gone) => new Promise(ok => { TT.snd('unlock'); const A = TT.ANIMALS[k], el = UI.sheet({ cls: 'newf', shut: false, title: T('unlocked'), body: [h('div.nf', UI.face(k, 'a', 'xxl')), h('h3', T.nick(k), h('small', T.of(A))), h('p', T('perk_' + A.perk)), h('p.nsk', h('i', { html: TT.skillIcon[A.skill] }), h('b', T('sk_' + A.skill)), h('small', T('skD_' + A.skill))), h('div.two', h('button.btn.go', { tap: () => { St.s.animal = k; St.save(); UI.shut(el); ok(); } }, h('b', T('takeIt'))), h('button.btn.pale', { tap: () => { UI.shut(el); ok(); } }, h('b', T('later'))))] }); if (TT.Snd) TT.Snd.voice(k, 'hello', {}); });
  const bondUp = (k, b) => new Promise(ok => { TT.snd('levelup'); if (TT.Snd) TT.Snd.voice(k, 'hello', {}); const el = UI.sheet({ cls: 'newf', shut: false, title: T('bondUp', T.nick(k)), body: [h('div.nf', UI.face(k, St.coat(k), 'xxl')), h('div.hrts', [1, 2, 3, 4, 5].map(i => h('i' + (i <= b ? '.on' : ''), { html: I.heart }))), h('p', T('bond' + b)), h('button.btn.go', { tap: () => { UI.shut(el); ok(); } }, h('b', T('ok')))] }); });
  const cup = (w, lv) => { TT.snd('place1'); const el = UI.sheet({ cls: 'newf', shut: false, title: T('cupWon', T.of(TT.CUPS.find(c => c.id === w))), body: [h('div.nf', TT.rosette(St.cup(w, lv), '', 'xxl')), h('p', T('lv' + lv)), h('button.btn.go', { tap: () => UI.shut(el) }, h('b', T('ok')))] }); };
  TT.pauseSheet = (sc, f) => UI.sheet({ cls: 'pau', shut: false, title: T('paused'), body: [h('button.btn.go', { tap: f.resume }, h('b', T('resume'))), sc.net ? null : h('button.btn.pale', { tap: f.again }, h('b', T('restart'))), h('button.btn.pale', { tap: f.quit }, h('b', T('quit'))), TT.quickOpts()] });
})();
/* ==== src/app/40-lobby.js ==== */
/* The lobby: your animal in front of the start gate. It runs in, looks at you, sits down, can be petted. */
(function () {
  'use strict';
  const { clamp, lerp, damp, sstep } = TT, T = TT.T, St = TT.Store, In = TT.In, UI = TT.UI, G = TT.G, h = TT.h, I = TT.icon, R = Math.random, PI = Math.PI, KINDS = ['pig', 'shiba', 'corgi', 'cat', 'croc', 'bunny', 'fox', 'lamb', 'duckling', 'redpanda', 'hedgehog', 'capybara', 'panda', 'otter', 'penguin', 'deer', 'tiger'], S0 = -6.6;
  TT.KINDLIST = KINDS;
  class Lobby {
    constructor() { this.R = []; this.zoom = 0; this.zk = 0; this.lx = 0; this.ly = 0; this.pt = [0, 0]; }
    async load() {
      const V = G.V, k = St.s.animal, [A, an] = await Promise.all([G.world('farm'), TT.Files.animal(k, St.coat(k))]), L = A.W.light.sun; this.T = TT.stage('farm', Math.atan2(L[0], L[2]) + .85 - PI); V.world(A, this.T, {}); V.cast([]); this.R = []; this.enter(an, 0); V.me = 0; V.c.first = true; V.off[0] = V.off[1] = 0; In.on = false; this.ui(); this.fit(); for (let i = 0; i < 2; i++) this.frame(1 / 60);
      if (TT.Snd) TT.Snd.music('lobby', { fade: 1 });
    }
    /* a new animal comes in. from: -1 left, 1 right, 0 stands there already */
    enter(an, from) { if (TT.Snd) TT.Snd.cast([an.kind]); const V = G.V, r = new TT.Runner({ kind: an.kind, coat: an.coat, s: S0, x: 0 }); r.show = { turn: PI, v: 0, look: [0, 0] }; r.st8 = from ? 'in' : 'stand'; r.t = 0; r.x = r.px = from ? from * 5.2 : 0; r.next = 2 + R() * 3; r.id = 0; const a = V.join(Object.assign({}, an, { shells: 24 })); a.r = r; r.actor = a; this.R.push(r); if (TT.dressUp) TT.dressUp(a, r.kind, this.tryOn && this.tryOn.kind === r.kind ? this.tryOn.wear : St.wear(r.kind)); this.cur = r; if (from) { r.st8 = 'in'; r.dir = from; } return r; }
    async pick(kind, coat) {
      const c = coat || St.coat(kind), old = this.cur; if (old && old.kind === kind && old.coat === c) return; const n = this.want = kind + c; let an; UI.$('#home') && UI.$('#home').classList.toggle('wait', !TT.Files.has('coat ' + kind + c)); try { an = await TT.Files.animal(kind, c); } catch (e) { UI.note(T('loadErr')); return; } finally { UI.$('#home') && UI.$('#home').classList.remove('wait'); } if (this.want !== n || this.gone) return;
      if (old && old.kind === kind) { const i = G.V.part(old.actor); this.R.splice(this.R.indexOf(old), 1); const r = this.enter(an, 0); r.st8 = 'happy'; r.t = 0; const a = G.V.actors[0]; if (a && G.V.puffs) for (let q = 0; q < 14; q++) G.V.sparks({ x: r.actor.wx || a.wx, y: .5 + R() * .4, z: a.wz }, 1, { v: 2.4 }); return; }
      const d = KINDS.indexOf(kind) > KINDS.indexOf(old ? old.kind : kind) ? 1 : -1; for (const r of this.R) { r.st8 = 'out'; r.dir = -d; r.t = 0; } this.enter(an, d); if (TT.Snd) TT.Snd.play('swipe', { v: .6 });
    }
    pet() { const r = this.cur; if (!r || r.st8 === 'in' || r.st8 === 'out') return; r.st8 = 'happy'; r.t = 0; r.pets = (r.pets || 0) + 1; if (TT.Snd) TT.Snd.voice(r.kind, r.pets % 3 ? 'happy' : 'hello', {}); TT.buzz(12); const a = r.actor, V = G.V; for (let i = 0; i < 5; i++) V.puffs.add({ x: a.wx + TT.rr(-.35, .35), y: a.wy + TT.rr(.75, 1.05), z: a.wz + TT.rr(-.3, .3), vy: TT.rr(.6, 1.2), vx: TT.rr(-.3, .3), vz: TT.rr(-.3, .3), s: [.10, TT.rr(.20, .32)], c: [1.5, .42, .5], a: 1, life: TT.rr(.8, 1.3), i: 4, rot: TT.rr(-.35, .35), add: .5, wait: i * .06 }); }
    frame(dt) {
      const V = G.V; this.t = (this.t || 0) + dt; this.lx = damp(this.lx, this.pt[0], 5, dt); this.ly = damp(this.ly, this.pt[1], 5, dt); for (const r of this.R.slice()) this.act(r, dt); if (!V.actors.length) return; V.frame(null, 1, dt, { runners: this.R, camera: this.cam || (this.cam = (c, v, d) => this.eye(c, d)), camS: S0 - 4 });
    }
    act(r, dt) {
      const q = r.show; r.t += dt; r.ps = r.s; r.px = r.x; q.y = 0; if (r.st8 === 'in' || r.st8 === 'out') { const v = r.st8 === 'out' ? Math.min(9, 3 + r.t * 14) : clamp(Math.abs(r.x) * 3.2, 1.4, 9), to = PI / 2 * r.dir, dx = -r.dir * v * dt * (r.st8 === 'out' ? -1 : 1); if (r.st8 === 'out') { r.x += r.dir * v * dt; q.turn = damp(q.turn, PI - r.dir * PI / 2 * -1, 9, dt); q.v = v / 11; if (Math.abs(r.x) > 6.5) { G.V.part(r.actor); this.R.splice(this.R.indexOf(r), 1); } return; } r.x = Math.abs(dx) >= Math.abs(r.x) ? 0 : r.x + dx; q.turn = PI + r.dir * PI / 2 * sstep(.2, 2.2, Math.abs(r.x)); q.v = v / 11 * sstep(0, .5, Math.abs(r.x) + .05); q.look = [0, 0]; if (Math.abs(r.x) < .012) { r.x = 0; r.st8 = 'happy'; r.t = .25; if (TT.Snd) TT.Snd.voice(r.kind, 'hello', { v: .8 }); } return; }
      q.turn = damp(q.turn, PI + this.lx * .22 + (this.zk > .5 ? this.spin || 0 : 0), 4, dt); q.v = damp(q.v, 0, 12, dt); r.next -= dt; if (r.next < 0 && r.st8 !== 'happy') { r.next = 2.6 + R() * 4.5; const c = R(); if (r.st8 === 'sit') { if (c < .3) r.st8 = 'stand'; else r.gaze = [TT.rr(-.6, .6), TT.rr(-.1, .2)]; } else if (c < .30) r.st8 = 'sit'; else if (c < .42) { r.sniff = 1.3; } else if (c < .52) { r.yawn = 1.5; if (TT.Snd && R() < .5) TT.Snd.voice(r.kind, 'sleepy', { v: .5 }); } else r.gaze = [TT.rr(-.7, .7), TT.rr(-.15, .15)]; r.gt = 1.2 + R(); }
      if (r.gt > 0 && (r.gt -= dt) <= 0) r.gaze = null; if (r.sniff > 0) r.sniff -= dt; if (r.yawn > 0) r.yawn -= dt; const gz = r.gaze || [this.lx * .75, this.ly * .35]; q.look = [lerp(gz[0], gz[0] * .3, r.sniff > 0 ? 1 : 0), r.sniff > 0 ? .55 : gz[1]]; q.sit = damp(q.sit || 0, r.st8 === 'sit' ? 1 : 0, 6, dt); if (q.sit < .02) q.sit = 0; q.mouth = r.yawn > 0 ? Math.sin(clamp(r.yawn / 1.5, 0, 1) * PI) : 0; q.eyes = r.yawn > 0 ? Math.sin(clamp(r.yawn / 1.5, 0, 1) * PI) * .95 : undefined; q.pant = r.st8 === 'happy' ? .8 : .25; q.wag = r.st8 === 'happy' ? 1 : .35 + .3 * Math.sin(this.t * .6); if (r.st8 === 'happy') { q.happy = 1; q.y = Math.max(0, Math.sin(clamp(r.t / .36, 0, 1) * PI)) * .20 + Math.max(0, Math.sin(clamp((r.t - .4) / .32, 0, 1) * PI)) * .13; if (r.t > 1.7) { r.st8 = 'stand'; r.next = 1.6; } } else q.happy = damp(q.happy || 0, 0, 3, dt);
    }
    eye(c, dt) {
      const V = G.V, por = V.asp < 1, tall = sstep(.5, .72, V.asp), z = this.zk = damp(this.zk, this.zoom, 5, dt), o = {}, T2 = this.T, tl = In.mode === 'tilt' && In.fresh() ? clamp(In.gx || 0, -1, 1) : 0, sw = Math.sin(this.t * .23) * .10 + this.lx * .16; const d = por ? Math.max(lerp(4.7, 4.25, tall), (this.need || 0) * (1 - z)) - z * .35 : 4.5 - z * .4, y = .92 + this.ly * -.06; T2.pos(S0 - d, sw, y, o); c.position.set(o.x, o.y, o.z); T2.pos(S0, 0, por ? .60 : .56, o); c.up.set(0, 1, 0); c.lookAt(o.x, o.y, o.z); c.fov = por ? lerp(43, 40, tall) : 32; const x = por ? 0 : -.36, yy = por ? this.oy || .04 : .06; V.off[0] = x; V.off[1] = lerp(yy, por ? .34 : .06, z);
    }
    fit() { const e = UI.$('#home'); if (!e) return; const w = e.querySelector('.stage'), b = w && w.getBoundingClientRect(); if (b && b.height && G.V.asp < 1) { const mid = (b.top + b.height * .49) / G.h; this.oy = clamp(1 - mid * 2, -.4, .5); this.need = clamp(1.14 * G.h / (2 * Math.tan(21 * PI / 180) * b.height), 4, 8); /* a low stage: the camera steps back until the animal fits between the title and its name */ } }
    ui() {
      const s = St.s, old = UI.$('#home'); if (old) old.remove(); const swipe = { x: 0, on: 0 }, step = d => { const i = KINDS.indexOf(s.animal), k = KINDS[(i + d + KINDS.length) % KINDS.length]; choose(k); };
      const choose = k => { this.spin = 0; if (!St.has(k)) { this.peek = k; mark(k); this.pick(k); return; } this.peek = ''; s.animal = k; St.save(); mark(k); this.pick(k); }, mark = k => { const A = TT.ANIMALS[k], open = St.has(k); el.querySelector('.nm').replaceChildren(h('b', T.nick(k)), h('span', T.of(A))); const pk = el.querySelector('.pk'); pk.replaceChildren(...[open ? h('i', { html: TT.skillIcon[A.skill] }) : h('i', { html: I.lock }), h('span', open ? h('b', T('sk_' + A.skill)) : T('meetHow', TT.FRIENDS[k])), open ? h('u', { html: I.heart }) : null, open ? h('b', String(St.bond(k))) : null].filter(e => e)); pk.classList.toggle('lk', !open); el.querySelectorAll('.faces button').forEach(b => { const on = b.k === k; b.setAttribute('aria-pressed', String(on)); if (on) { const p = b.parentNode, x = b.offsetLeft - (p.clientWidth - b.offsetWidth) / 2; if (p.clientWidth) p.scrollTo({ left: x, behavior: this.faced ? 'smooth' : 'auto' }); } }); this.faced = 1; const go = el.querySelector('.go'); go.disabled = !open; go.classList.toggle('lk', !open); this.k = k; };
      const nx = this.next = TT.nextTrack(), go = h('button.btn.go', { tap: () => TT.play({ mode: 'race', id: TT.nextTrack(), level: s.level, speed: s.speed }) }, h('b', T('play')), h('small', T(TT.track(nx).world) + ' · ' + T.of(TT.track(nx)))), tile = (ic, t, f, c) => h('button.tile' + (c ? '.' + c : ''), { tap: f }, h('span', { html: ic }), h('b', t));
      const el = h('div#home', h('div.bar', h('a.ib', { href: '../', 'aria-label': T('games'), html: I.grid }), this.tb = h('button.ib.tkb', { 'aria-label': T('tasksT'), html: I.list, tap: () => TT.tasksSheet() }), h('div.grow'), this.ros = h('span.pill', TT.rosette(3), h('b', String(St.rosettes()))), this.sn = h('span.pill', UI.ico('snack_pig'), h('b', String(s.snacks))), h('button.ib', { 'aria-label': T('opts'), html: I.gear, tap: () => TT.settings() })), h('h1.logo', { 'aria-label': T('title') }, h('span', { html: TT.logo ? TT.logo(T.zh()) : '' }, TT.logo ? null : T('title'))),
        h('div.stage', { on: { pointerdown: e => { swipe.x = e.clientX; swipe.y = e.clientY; swipe.on = 1; swipe.t = performance.now(); this.look(e); }, pointermove: e => { this.look(e); }, pointerup: e => { if (!swipe.on) return; swipe.on = 0; const d = e.clientX - swipe.x; if (Math.abs(d) > 44 && Math.abs(d) > Math.abs(e.clientY - swipe.y)) step(d < 0 ? 1 : -1); else if (Math.abs(d) < 10 && performance.now() - swipe.t < 500) this.pet(); }, pointercancel: () => { swipe.on = 0; } } }, h('button.arr.l', { 'aria-label': '<', html: I.back, tap: () => step(-1) }), h('button.arr.r', { 'aria-label': '>', html: I.fwd, tap: () => step(1) })),
        h('div.who', h('div.nm'), h('button.pk', { tap: () => TT.animalSheet(this.k) })), h('div.faces', KINDS.map(k => { const b = h('button', { 'aria-label': T.nick(k), tap: () => choose(k) }, UI.face(k, St.coat(k)), St.has(k) ? null : h('i', { html: I.lock })); b.k = k; if (!St.has(k)) b.classList.add('lk'); return b; })), go,
        h('div.tiles', tile(I.flag, T('cups'), () => TT.cupsSheet()), tile(I.dice, T('modes'), () => TT.modesSheet()), tile(I.pals, T('onlineS'), () => TT.roomSheet ? TT.roomSheet() : UI.note(T('soon'))), tile(I.lane, T('flatS2'), () => TT.flatSheet()), tile(I.hat, T('closet'), () => TT.closet())));
      UI.$('#ui').prepend(el); this.el = el; mark(St.has(this.peek || '') || !this.peek ? s.animal : this.peek); requestAnimationFrame(() => { el.classList.add('on'); this.fit(); mark(this.k); }); if (!TT.Daily.done() && s.races > 1) this.tb.append(h('em'));
    }
    look(e) { this.pt[0] = clamp((e.clientX / innerWidth - (G.V.asp < 1 ? .5 : .32)) * 2, -1, 1); this.pt[1] = clamp((e.clientY / innerHeight - .45) * 2, -1, 1); }
    refresh() { if (this.gone) return; this.ui(); }
    leave() { this.gone = 1; const e = UI.$('#home'); if (e) { e.classList.remove('on'); setTimeout(() => e.remove(), 260); } G.V.off[0] = G.V.off[1] = 0; }
  }
  TT.Lobby = Lobby;
  addEventListener('pointermove', e => { const L = G.scene; if (L instanceof Lobby && e.pointerType === 'mouse') L.look(e); });
  /* the track that comes next: the first one that is open and has no first place yet */
  TT.nextTrack = () => { const s = St.s, L = TT.TRACKS.filter(t => TT.hasWorld(t.world) && St.open(t.id)); L.sort((a, b) => (a.sp || 0) - (b.sp || 0)); return (L.find(t => !St.medal(t.id, s.level)) || L.find(t => St.medal(t.id, s.level) < 3) || L[Math.floor(R() * L.length)] || TT.TRACKS[0]).id; }; TT.WORLDLIST = TT.WORLDLIST || ['farm']; TT.hasWorld = w => TT.WORLDLIST.includes(w);
  /* ---- going from one scene to the next */
  TT.toLobby = async after => { const old = G.scene; await G.behind(async () => { if (old) old.leave(); G.scene = null; const L = new Lobby(); await L.load(); G.scene = L; }, T('loadT')); if (after) after(); };
  TT.play = async o => { if (TT.starting) return; if (!await TT.ready(o)) return; TT.starting = 1; try { const old = G.scene; UI.stack.slice().forEach(e => UI.shut(e)); await G.behind(async () => { if (old && !old.gone) old.leave(); G.scene = null; const R2 = new TT.RaceScene(o); await R2.load(); G.scene = R2; if (o.then) o.then(R2); }, T('loadW')); } finally { TT.starting = 0; } };
  TT.restart = sc => sc.flat ? TT.playFlat() : TT.play({ mode: sc.mode, id: sc.id, world: sc.mode === 'endless' ? sc.world : undefined, level: sc.level, list: sc.list, speed: sc.speed, rule: sc.rule, sw: sc.sw, daily: sc.daily, seed: sc.daily ? sc.seed : undefined });
})();
/* ==== src/app/42-pages.js ==== */
/* The pages that open over the lobby: cups, endless run, wardrobe, settings. And the question how to steer. */
(function () {
  'use strict';
  const { clamp } = TT, T = TT.T, St = TT.Store, In = TT.In, UI = TT.UI, G = TT.G, h = TT.h, I = TT.icon, WL = TT.WL;
  const pic = w => h('i.wpic.' + w, { style: { '--w': String(WL.indexOf(w)) } });
  /* ---- how to steer. Runs inside the tap that starts a race, because phones only ask for the motion sensor inside a tap */
  const mode = (m, keep) => { In.mode = m; if (keep) { St.s.opts.ctl = m; St.save(); } };
  TT.askTilt = async () => { const r = await In.ask(); if (r === 'ok') { In.okd = 1; mode('tilt', 1); return true; } mode('touch', r === 'none'); UI.note(T(r === 'denied' ? 'tiltDenied' : 'tiltNo'), 5200); return false; };
  const tiltSheet = () => new Promise(ok => {
    const el = UI.sheet({ cls: 'tiltq', shut: false, title: T('tiltT'), body: [h('div.tart', { html: I.tilt }), h('p', T('tiltD')), h('p.sm', In.needsAsk() ? T('tiltAsk') : T('tiltLock')), h('button.btn.go', { tap: async e => { e.currentTarget.disabled = true; await TT.askTilt(); UI.shut(el); ok(true); } }, h('b', T(In.needsAsk() ? 'tiltGo' : 'start2'))), h('button.lnk', { tap: () => { mode('touch', 1); UI.shut(el); ok(true); } }, T('tiltTouch'))] });
  });
  TT.ready = async o => {
    const c = St.s.opts.ctl; if (TT.Snd) TT.Snd.unlock(); if (!In.touch) In.mode = ''; else if (c === 'touch') In.mode = 'touch'; else if (c === 'tilt') { if (!In.okd || !In.fresh()) await TT.askTilt(); } else await tiltSheet();
    if (!St.s.taught && o.mode !== 'teach' && o.mode !== 'flat' && !o.net) { setTimeout(() => TT.teach(o), 0); return false; } return true;
  };
  /* ---- cups */
  let tab = 0; TT.cupsSheet = () => {
    const s = St.s; { const n = TT.track(TT.nextTrack()); tab = Math.max(0, WL.indexOf(n.world)); } const body = h('div.cups'), draw = () => {
      const w = WL[tab], open = TT.hasWorld(w), L = TT.TRACKS.filter(t => t.world === w).sort((a, b) => (a.sp || 0) - (b.sp || 0)), C = TT.CUPS[tab], won = St.cup(w, s.level);
      body.replaceChildren(TT.paceRows(draw), h('div.wtabs', WL.map((q, i) => h('button', { 'aria-pressed': String(i === tab), 'aria-label': T(q), tap: () => { tab = i; draw(); } }, pic(q), h('b', T(q)), h('span', St.cup(q, s.level) ? TT.rosette(St.cup(q, s.level)) : null)))),
        h('div.cup', h('div.cuph', h('h3', T.of(C)), won ? TT.rosette(won) : null), L.map((t, i) => { const op = open && St.open(t.id), m = St.medal(t.id, s.level), b = s.best[St.bk(t.id, s.speed)], b1 = s.best[t.id], pw = St.paws(t.id); return h('div.trk' + (op ? '' : '.lk'), h('button.trun', { disabled: !op, tap: () => TT.play({ mode: 'race', id: t.id, level: s.level, speed: s.speed }) }, t.sp ? h('i.tn.sp', { html: TT.icon.star }) : h('i.tn', String(i + 1)), h('span.tt', h('b', T.of(t)), h('small', !open ? T('soon') : op ? (t.sp ? T('special') + ' · ' : '') + (b ? T('best') + ' ' + T.time(b) : T('noBest')) : T(t.sp ? 'specialL' : 'locked')), op ? h('span.pws', { 'aria-label': T('coins') + ' ' + pw + '/3' }, [0, 1, 2].map(q => h('i' + (q < pw ? '.on' : ''), { html: I.paw }))) : null), op ? TT.rosette(m) : h('i.lk', { html: I.lock })), op ? h('button.tgh' + (b1 ? '' : '.no'), { 'aria-label': T('trial'), title: T('trial'), html: I.ghost, tap: () => { if (!b1) { UI.note(T('ghostNo')); return; } TT.play({ mode: 'time', id: t.id, level: 1 }); } }) : null); })),
        h('p.sm', T('medalWay')), h('button.btn.pale.wide', { tap: () => { const O = TT.TRACKS.filter(t => TT.hasWorld(t.world)), t = O[Math.floor(Math.random() * O.length)]; TT.play({ mode: 'race', id: t.id, level: s.level, speed: s.speed, quick: 1 }); } }, h('i', { html: I.dice }), h('b', T('dice')))); };
    draw(); UI.sheet({ cls: 'cupsv', title: T('cups'), body });
  };
  /* how good the others are and how fast everything goes */
  TT.paceRows = after => { const s = St.s; return h('div.lvl', h('small', T('level')), UI.seg([0, 1, 2, 3, 4].map(i => [i, T('lv' + i)]), s.level, v => { s.level = v; St.save(); if (after) after(); }), h('small', T('speed')), UI.seg([0, 1, 2, 3].map(i => [i, T('sp' + i)]), s.speed, v => { s.speed = v; St.save(); if (after) after(); })); };
  /* ---- wardrobe */
  TT.closet = () => {
    const L = G.scene, s = St.s; if (!(L instanceof TT.Lobby)) return; if (L.peek) { L.peek = ''; L.refresh(); L.pick(s.animal); } const k = s.animal, own = s.own, wear = St.wear(k), tryW = Object.assign({}, wear), P = ['coat', 'hat', 'face', 'neck', 'back', 'trail']; let at = 'coat', coat = St.coat(k), trail = s.trail; L.zoom = 1; L.el.classList.add('away'); L.tryOn = { kind: k, wear: tryW }; TT.Files.wear(k).then(() => { if (L.cur && L.cur.kind === k) show(); }, () => {});
    const body = h('div.clos'), show = () => { if (TT.dressUp && L.cur && L.cur.kind === k) { TT.dressUp(L.cur.actor, k, tryW); L.cur.actor.trail = trail; } }, isC = () => at === 'coat', isT = () => at === 'trail', price = q => isC() ? TT.COATP[q] : TT.WEAR[q][1], have = q => isC() ? q === 'a' || own[k + '-' + q] || TT.cheat : isT() ? St.trail(q) : !q || St.owns(q), coins = h('span.pill', UI.ico('snack_' + k), h('b', String(s.snacks)));
    const keep = q => { if (isC()) { s.coat[k] = q; } else if (isT()) s.trail = q; else { if (q) wear[at] = q; else delete wear[at]; } St.save(); }, name = q => isC() ? T('coat') + ' ' + q : isT() ? (q ? T('tr_' + q) : T('none')) : q ? T('w_' + q) : T('none');
    const whole = () => { const f = TT.setOf(k, tryW); if (f && f !== L.fullSet) { const q = TT.SETS[k].find(x => x[0] === f); UI.note(T('setFull') + ' · ' + (T.zh() ? q[1] : q[2])); TT.snd('record'); L.pet(); } L.fullSet = f; };
    const pick = q => { if (isC()) { coat = q; L.pick(k, q); } else if (isT()) { trail = q; show(); L.pet(); } else { if (q) tryW[at] = q; else delete tryW[at]; show(); if (q) TT.snd('pop'); whole(); } if (have(q)) keep(q); draw(); };
    const list = () => isC() ? ['a', 'b', 'c'] : isT() ? ['', ...Object.keys(TT.TRAILS)] : ['', ...Object.keys(TT.WEAR).filter(q => TT.WEAR[q][0] === at && TT.WEAR[q][2] === k), ...Object.keys(TT.WEAR).filter(q => TT.WEAR[q][0] === at && !TT.WEAR[q][2])];
    const draw = () => { const old = body.querySelector('.crow'), sx = old && old.at === at ? old.scrollLeft : 0, items = list(), cur = isC() ? coat : isT() ? trail : tryW[at] || '', ok = have(cur), lock = !ok && (isT() ? T('coinNeed', TT.TRAILS[cur]) : !isC() && !St.canWear(k, cur) ? T('bondNeed', 3) : ''), p = ok || isT() ? 0 : price(cur), can = s.snacks >= p, set = q => !isC() && !isT() && q && TT.WEAR[q][2] ? TT.SETS[k].findIndex(x => x[0] === TT.WEAR[q][3]) : -1;
      const row = h('div.crow', items.map(q => { const st = set(q), lk = !have(q) && (isT() || (st === 1 && !St.canWear(k, q))); return h('button' + (st >= 0 ? '.s' + st : ''), { 'aria-pressed': String(q === cur), 'aria-label': name(q), tap: () => pick(q) }, st >= 0 ? h('em', T('own')) : null, isC() ? UI.face(k, q, 'l') : isT() ? q ? h('span.tri', { html: TT.trailIcon[q] }) : h('span.non', { html: I.x }) : q ? UI.ico(q, 'l') : h('span.non', { html: I.x }), h('small' + (have(q) ? '' : '.pr'), have(q) ? (isC() ? '' : name(q)) : lk ? h('span.lkk', { html: I.lock }) : String(price(q)))); })); row.at = at;
      body.replaceChildren(h('div.ctabs', P.map(q => h('button', { 'aria-pressed': String(q === at), tap: () => { at = q; draw(); } }, T(q === 'back' ? 'backw' : q)))), row, h('div.cbuy', lock ? h('p.need', name(cur) + ' · ' + lock) : ok ? h('p', cur && !isC() ? name(cur) + ' · ' + T('wearing') : T(isC() ? 'wearing' : 'none')) : can ? h('button.btn.go', { tap: () => { s.snacks -= p; own[isC() ? k + '-' + cur : cur] = 1; keep(cur); coins.querySelector('b').textContent = s.snacks; TT.snd('buy'); TT.buzz(24); L.pet(); draw(); } }, h('b', isC() ? T('buy') : name(cur)), h('small', UI.ico('snack_' + k), String(p))) : h('p.need', name(cur) + ' · ' + T('needMore', p - s.snacks)))); row.scrollLeft = sx; if (!sx && cur) { const b = row.querySelector('[aria-pressed=true]'); if (b) row.scrollLeft = b.offsetLeft - row.clientWidth / 2 + b.offsetWidth / 2; } };
    draw(); UI.sheet({ cls: 'closv', title: [T('closet'), coins], body, onshut: () => { L.zoom = 0; L.tryOn = null; L.fullSet = ''; if (coat !== St.coat(k)) L.pick(k, St.coat(k)); else if (TT.dressUp && L.cur && L.cur.kind === k) { TT.dressUp(L.cur.actor, k, St.wear(k)); L.cur.actor.trail = s.trail; } L.refresh(); } });
  };
  /* ---- settings */
  const row = (t, e, c) => h('div.row' + (c ? '.' + c : ''), h('span', t), e), sw = (v, set) => h('button.sw', { role: 'switch', 'aria-checked': String(!!v), tap: e => { const n = e.currentTarget.getAttribute('aria-checked') !== 'true'; e.currentTarget.setAttribute('aria-checked', String(n)); set(n); } }, h('i'));
  const vols = () => { const o = St.s.opts, set = (k, v) => { o[k] = v; St.save(); if (TT.Snd) TT.Snd.setVol(o.sfx, o.music); }; return [row(T('sound'), UI.slide(o.sfx, 0, 1, .05, v => set('sfx', v))), row(T('music'), UI.slide(o.music, 0, 1, .05, v => set('music', v)))]; };
  const ctls = again => { const o = St.s.opts; return !In.touch ? [] : [row(T('control'), UI.seg([['tilt', T('cTilt')], ['touch', T('cTouch')]], In.mode || o.ctl || 'tilt', async v => { if (v === 'tilt') await TT.askTilt(); else mode('touch', 1); if (again) again(); }), 'col'), row(T('sense'), UI.slide(o.sense, .6, 1.6, .1, v => { o.sense = v; St.save(); }))]; };
  TT.quickOpts = () => h('div.rows', vols(), ctls());
  /* every item with its picture and what it does; every skill with its animal */
  TT.guidePage = at => { const body = h('div'), draw = () => body.replaceChildren(...[UI.seg([['items', T('items')], ['skills', T('skills')], ['pace', T('pace')]], at, v => { at = v; draw(); }), h('p.sm.mgn', T(at + 'D')), at === 'pace' ? h('div.ilist', Object.keys(TT.paceIcon).map(k => h('div', h('i.pic2', { html: TT.paceIcon[k] }), h('span', h('b', T('p_' + k)), h('small', T('pD_' + k)))))) : null, at === 'pace' ? h('h3', T('haps')) : null, at === 'pace' ? h('p.sm.mgn', T('hapsD')) : null, h('div.ilist', at === 'pace' ? Object.keys(TT.HAPS).map(k => h('div', UI.ico(TT.hapIcon(k)), h('span', h('b', T('hap_' + k)), h('small', T('hapD_' + k))))) : at === 'items' ? TT.ITEMS.map(k => h('div', UI.ico(k), h('span', h('b', T('item_' + k)), h('small', T('itemD_' + k))))) : TT.KINDLIST.map(k => { const A = TT.ANIMALS[k]; return h('div', UI.face(k, St.coat(k)), h('span', h('b', T('sk_' + A.skill), h('i.ski', { html: TT.skillIcon[A.skill] })), h('small', T.nick(k) + ' · ' + T('skD_' + A.skill)))); }))].filter(e => e)); at = at || 'items'; draw(); UI.sheet({ cls: 'itemv', title: T('guide'), body }); };
  TT.settings = () => {
    const o = St.s.opts, body = h('div.rows'), draw = () => body.replaceChildren(...[...vols(), ...ctls(draw), navigator.vibrate && In.touch ? row(T('buzz'), sw(o.buzz, v => { o.buzz = v ? 1 : 0; St.save(); if (v) TT.buzz(40); })) : null, row(T('picture'), UI.seg([[-1, T('qAuto')], [0, T('q0')], [1, T('q1')], [2, T('q2')], [3, T('q3')]], o.q, v => { o.q = v; if (v < 0) delete St.s.autoQ; St.save(); G.Q.start(); }), 'col'), row([T('eco'), h('small', T('ecoD'))], sw(o.eco, v => { o.eco = v ? 1 : 0; St.save(); }), 'far'), row(T('lang'), UI.seg([['zh', '中文'], ['en', 'English']], T.lang(), v => { T.set(v); UI.shut(el); setTimeout(() => { if (G.scene && G.scene.refresh) G.scene.refresh(); TT.settings(); }, 200); })), h('button.btn.pale.wide', { tap: () => { UI.shut(el); TT.play({ mode: 'teach' }); } }, h('b', T('teach'))), h('button.btn.pale.wide', { tap: () => TT.guidePage() }, h('b', T('guide'))), h('details.save', h('summary', T('save')), h('p.sm', T('saveD')), h('div.code', h('code', St.code()), h('button.btn.pale', { tap: async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(St.code()); } catch (x) { const r = document.createRange(); r.selectNodeContents(b.previousSibling); const q = getSelection(); q.removeAllRanges(); q.addRange(r); try { document.execCommand('copy'); } catch (y) {} } b.querySelector('b').textContent = T('copied'); } }, h('b', T('copy')))), h('p.sm', T('pasteD')), h('div.code', ta, h('button.btn.pale', { tap: () => { if (St.load(ta.value)) { UI.shut(el); UI.note(T('pasteOk')); if (TT.Snd) TT.Snd.setVol(St.s.opts.sfx, St.s.opts.music); TT.toLobby(); } else UI.note(T('pasteBad')); } }, h('b', T('pasteGo')))))].filter(Boolean)), ta = h('textarea', { rows: '2', 'aria-label': T('paste'), placeholder: T('paste'), spellcheck: 'false' }); draw(); const el = UI.sheet({ cls: 'setv', title: T('opts'), body });
  };
})();
/* ==== src/app/43-modes.js ==== */
/* More ways to play: knockout, crown, snacks, the giant pumpkin, switches that change the race. Also the page with tasks and the race of the day, and the page about one animal. */
(function () {
  'use strict';
  const T = TT.T, St = TT.Store, UI = TT.UI, G = TT.G, h = TT.h, I = TT.icon, WL = TT.WL, Tk = TT.Tasks, D = TT.Daily, pic = w => h('i.wpic.' + w, { style: { '--w': String(WL.indexOf(w)) } });
  const ART = { '': () => h('span.mi', { html: I.flag }), out: () => h('span.mi', { html: I.clock }), crown: () => UI.ico('crownhat'), snack: () => UI.ico('snack_' + St.s.animal), chase: () => UI.ico('pumpkin'), endless: () => h('span.mi', { html: I.heart }) }, any = L => L[Math.floor(Math.random() * L.length)];
  TT.modesSheet = () => {
    const s = St.s; s.sw = s.sw || {}; let w = s.farW && TT.hasWorld(s.farW) ? s.farW : ''; const body = h('div.modes'), free = () => s.mode === 'chase' || s.mode === 'endless';
    const go = () => { s.farW = w; St.save(); const L = TT.TRACKS.filter(t => TT.hasWorld(t.world) && (!w || t.world === w)), sw = Object.assign({}, s.sw); if (free()) { delete sw.mirror; TT.play({ mode: 'endless', world: w || any(WL.filter(TT.hasWorld)), rule: s.mode === 'chase' ? 'chase' : '', level: s.level, speed: s.speed, sw }); } else TT.play({ mode: 'race', id: any(L).id, rule: s.mode, level: s.level, speed: s.speed, sw, quick: 1 }); };
    const draw = () => { const far = s.far[(s.mode === 'chase' ? 'chase:' : '') + (w || 'farm')]; body.replaceChildren(...[
      h('div.mgrid', TT.MODES.map(m => h('button.mode', { 'aria-pressed': String(s.mode === m), tap: () => { s.mode = m; St.save(); draw(); } }, ART[m](), h('b', T('mode_' + m)), h('small', T('modeD_' + m))))),
      h('div.plc', h('small', T('place')), h('div.wrow', h('button', { 'aria-pressed': String(!w), tap: () => { w = ''; draw(); } }, h('i.wpic.any', { html: I.dice }), h('b', T('anyPlace'))), WL.map(q => h('button', { disabled: !TT.hasWorld(q), 'aria-pressed': String(q === w), tap: () => { w = q; draw(); } }, pic(q), h('b', T(q)))))),
      free() ? h('div.lvl', h('small', T('speed')), UI.seg([0, 1, 2, 3].map(i => [i, T('sp' + i)]), s.speed, v => { s.speed = v; St.save(); })) : TT.paceRows(),
      h('div.plc', h('small', T('mixer')), h('div.mixg', TT.SWITCHES.filter(k => !(free() && k === 'mirror')).map(k => UI.chip(T('sw_' + k), T('swD_' + k), s.sw[k], v => { if (v) { s.sw[k] = 1; if (k === 'plain') { delete s.sw.party; delete s.sw.power; } else if (k === 'party' || k === 'power') delete s.sw.plain; } else delete s.sw[k]; St.save(); draw(); })))),
      free() && far ? h('p.sm', T('record') + ' ' + far + ' m') : null, h('button.btn.go.stick', { tap: go }, h('b', T('play')), h('small', T('mode_' + s.mode) + (Object.keys(s.sw).length ? ' · ' + Object.keys(s.sw).map(k => T('sw_' + k)).join(' · ') : '')))].filter(e => e)); };
    draw(); UI.sheet({ cls: 'modev', title: T('modes'), body });
  };
  /* one task as a line with a bar */
  TT.taskRow = t => h('div.task' + (t.n >= t.to ? '.ok' : ''), h('span', h('b', T('tk_' + t.k, t.to)), h('i.tbar', h('i', { style: { width: Math.min(100, t.n / t.to * 100) + '%' } })), h('small', Math.floor(Math.min(t.n, t.to)) + ' / ' + t.to)), h('span.pay', UI.ico('snack_' + St.s.animal), '+' + t.r));
  TT.tasksSheet = () => {
    Tk.fill(); const d = D.get(), t = TT.track(d.id), done = D.done(), n = D.streak(), mix = Object.keys(d.sw).map(k => T('sw_' + k)).join(' · ');
    UI.sheet({ cls: 'taskv', title: T('tasksT'), body: [h('div.daily', pic(t.world), h('div.dt', h('small', T('today') + (n ? ' · ' + T('streak', n) : '')), h('b', T('mode_' + d.rule)), h('small', T(t.world) + ' · ' + T.of(t)), h('small', T('lv' + d.level) + ' · ' + T('sp' + d.speed) + ' · ' + mix)), h('button.btn.go', { tap: () => TT.play(d) }, h('b', T('todayGo')), h('small', done ? T('todayDone') : T('todayWin', D.PAY + Math.min(5, n) * 20)))),
      h('h3', T('tasks')), h('p.sm', T('tasksD')), h('div.tlist', St.s.tasks.map(TT.taskRow)), h('h3', T('coins')), h('div.coinb', UI.ico('pawcoin'), h('b', St.paws() + ' / ' + TT.TRACKS.length * 3), h('small', T('coinsD')))] });
  };
  /* everything about one animal */
  TT.animalSheet = k => {
    const A = TT.ANIMALS[k], b = St.bond(k), v = St.s.bond[k] || 0, a = TT.BOND[b - 1], z = TT.BOND[b], open = St.has(k);
    UI.sheet({ cls: 'aniv', title: T.nick(k), body: [h('div.ah', UI.face(k, St.coat(k), 'xxl'), h('div', h('h3', T.of(A)), h('p', T('perk_' + A.perk)))), h('div.askl', h('i', { html: TT.skillIcon[A.skill] }), h('span', h('small', T('skill')), h('b', T('sk_' + A.skill)), h('small', T('skD_' + A.skill)))),
      open ? h('div.bond', h('div.bh', h('b', T('bond')), h('span.hrts', [1, 2, 3, 4, 5].map(i => h('i' + (i <= b ? '.on' : ''), { html: I.heart })))), h('i.tbar', h('i', { style: { width: (z ? (v - a) / (z - a) * 100 : 100) + '%' } })), h('ul', [2, 3, 4, 5].map(i => h('li' + (i <= b ? '.on' : ''), h('em', String(i)), T('bond' + i)))), h('p.sm', T('bondD'))) : h('p', T('meetHow', TT.FRIENDS[k])),
      h('div.sets', (TT.SETS[k] || []).map(q => h('div', h('b', T.zh() ? q[1] : q[2]), h('span', Object.keys(q[3]).map(p => UI.ico(k + '_' + q[3][p][0]))))))] });
  };
  /* what the trails look like in the wardrobe */
  const S = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  TT.trailIcon = { hearts: `<i style="color:#f0526a">${I.heart}</i>`, stars: `<i style="color:#f7b21c">${I.star}</i>`, petals: S('<g fill="#f59bb8"><ellipse cx="12" cy="6.500" rx="3.200" ry="4.600"/><ellipse cx="12" cy="6.500" rx="3.200" ry="4.600" transform="rotate(72 12 12)"/><ellipse cx="12" cy="6.500" rx="3.200" ry="4.600" transform="rotate(144 12 12)"/><ellipse cx="12" cy="6.500" rx="3.200" ry="4.600" transform="rotate(216 12 12)"/><ellipse cx="12" cy="6.500" rx="3.200" ry="4.600" transform="rotate(288 12 12)"/></g><circle cx="12" cy="12" r="2.400" fill="#ffd45e"/>'), bubbles: S('<g fill="#d9f2ff" stroke="#4aa8dc" stroke-width="1.600"><circle cx="9" cy="14" r="5.500"/><circle cx="17.500" cy="8" r="3.600"/><circle cx="17" cy="18.500" r="2.200"/></g><path d="M6.200 12.500a3.500 3.500 0 0 1 2.300-2" stroke="#fff" stroke-width="1.700" fill="none" stroke-linecap="round"/>'), leaves: S('<path d="M12 2l1.800 4 3.200-1.300-.6 4.300 4.600.4-2.800 3 2.300 2.500-5 .6.500 2.700-3.300-1.200L12.500 22h-1l-.2-5L8 18.200l.500-2.700-5-.6 2.300-2.500L3 9.400 7.600 9 7 4.700 10.200 6z" fill="#e0572a"/>'), snow: S('<path d="M12 2.500v19M3.800 7.200l16.400 9.600M20.200 7.200L3.800 16.800M12 6L9.500 3.800M12 6l2.500-2.200M12 18l-2.500 2.200M12 18l2.500 2.200" stroke="#5fb4e6" stroke-width="2" stroke-linecap="round" fill="none"/>'), notes: `<i style="color:#8a5bd6">${I.note}</i>`, rainbow: S('<g fill="none" stroke-width="2.400"><path d="M3 18a9 9 0 0 1 18 0" stroke="#ee5a4e"/><path d="M5.400 18a6.600 6.600 0 0 1 13.200 0" stroke="#f7b52c"/><path d="M7.800 18a4.200 4.200 0 0 1 8.400 0" stroke="#4fb35a"/><path d="M10.200 18a1.800 1.800 0 0 1 3.600 0" stroke="#4a9be0"/></g>') };
})();
/* ==== src/app/44-lesson.js ==== */
/* The first run: half a minute on a quiet road that shows one thing at a time. The world slows down until the player has done it. */
(function () {
  'use strict';
  const { lerp } = TT, T = TT.T, St = TT.Store, In = TT.In, I = TT.icon, h = TT.h;
  TT.teachTrack = () => {
    const t = new TT.Track({ id: 'teach', world: 'farm', seed: 9, width: 8.8, path: [[90, 0, 0], [90, 26, 1], [90, -26, 0], [90, 0, -1], [40]] }), sn = (s, x, y) => t.add('snack', s, x, y ? { y } : null), arc = (s, x, len, top, n) => { for (let i = 0; i < n; i++) { const q = (i + .5) / n; sn(s + q * len, x, 4 * top * q * (1 - q) + .05); } };
    for (let i = 0; i < 7; i++) sn(20 + i * 2, -2.7); for (let i = 0; i < 7; i++) sn(43 + i * 2, 2.7); for (let i = 0; i < 5; i++) sn(66 + i * 2, -2.2 + i * .9); for (const s of [92, 112]) { for (let k = 0; k < 3; k++) t.add('log', s, -2.95 + k * 2.95, { hw: 1.48, v: k }); for (const x of [-2, 0, 2]) arc(s - 3.6, x, 7.6, 1.15, 5); }
    for (const x of [-2.4, 0, 2.4]) t.add('big', 128, x); for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) t.add('bush', 158 + k * 9, -3 + i * 2 + k * .5, { v: (i + k) % 3, yaw: i }); for (let i = 0; i < 8; i++) sn(172 + i * 2, Math.sin(i * .7) * 2);
    for (let i = 0; i < 5; i++) t.add('box', 196, -3.4 + i * 1.7); for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) t.add('pot', 238 + k * 5, -3.2 + i * 1.6 + (k % 2) * .5, { v: (i + k) % 3 }); for (let i = 0; i < 3; i++) t.add('ramp', 292, lerp(-2.8, 2.8, i / 2), { hw: 1.45 }); for (const x of [-2, 0, 2]) arc(293, x, 11, 2.1, 5); for (let i = 0; i < 10; i++) sn(322 + i * 2.4, Math.sin(i * .6) * 2.4); return t.done();
  };
  class Lesson {
    constructor(sc) { this.sc = sc; this.n = 0; this.w = 0; const b = h('button.skip', { tap: () => { sc.quitTeach(); } }, T('skip')); sc.hud.el.querySelector('.gap').replaceWith(b); }
    tell(ic, a, k, t) { const key = In.usesKeys(), x = key && k ? k : In.mode === 'touch' && t ? t : a; this.sc.hud.tell(key ? null : ic, T(x)); }
    /* what has to be done next, and from where on */
    step(race, me) {
      const s = me.s, S = this.sc, H = S.hud, n = this.n, next = d => { this.n = n + 1; this.w = 0; S.k = 1; if (!d) { H.untell(); } }, slow = (k, max) => { this.w += 1 / 60; S.k = this.w * (1 / Math.max(k, .05)) < max || this.w < .02 ? k : 1; if (this.w > max * k) { S.k = 1; } };
      if (n === 0) { if (race.t > -.2) { this.tell(In.mode === 'touch' ? I.tap : I.tilt, 't1', 't1K', 't1T'); next(1); } } else if (n === 1) { if (s > 76) next(); } else if (n === 2) { if (s > 84) { this.tell(I.tap, 't2', 't2K'); next(1); } } else if (n === 3) { if (me.air) next(); else if (s > 87.6 && s < 90.6) slow(.16, 5); else if (s > 95) next(); } else if (n === 4) { if (s > 104 && !me.air && !me.tum) { this.tell(I.tap, 't2', 't2K'); next(1); } } else if (n === 5) { if (me.air) next(); else if (s > 107.6 && s < 110.6) slow(.2, 4); else if (s > 115) next(); } else if (n === 6) { if (s > 118) { H.tell(null, T('t3')); next(1); } } else if (n === 7) { if (s > 134) next(); } else if (n === 8) { if (s > 138) { if (me.energy < 1) me.energy = 1; this.tell(I.tap, 't4', 't4K'); H.dash.classList.add('look'); next(1); } } else if (n === 9) { if (me.dashT > 0) { H.dash.classList.remove('look'); next(); } else if (s < 152) slow(.3, 6); else if (s > 180) { H.dash.classList.remove('look'); next(); } }
      else if (n === 10) { if (s > 184) { H.tell(null, T('t5')); next(1); } } else if (n === 11) { if (me.item) { me.item = 'pumpkin'; this.tell(I.tap, 't6', 't6K'); H.slot.classList.add('look'); next(1); } else if (s > 225) next(); } else if (n === 12) { if (!me.item) { H.slot.classList.remove('look'); next(); } else if (s > 222 && s < 234) slow(.3, 6); else if (s > 262) { H.slot.classList.remove('look'); next(); } } else if (n === 13) { if (me.air && s > 292) { this.tell(I.tap, 't7', 't2K'); next(1); } } else if (n === 14) { if (me.trick) { next(); } else if (me.air && me.vy < 5) slow(.3, 2.4); else if (!me.air) next(); }
      else if (n === 15) { if (s > 318 && !me.air && !me.tum) { me.pow = 1; this.tell(I.tap, 't8', 't8K'); if (H.sk) H.sk.classList.add('look'); next(1); } } else if (n === 16) { if (me.sk > 0 || me.pow < .5) { if (H.sk) H.sk.classList.remove('look'); next(); } else if (s < 338) slow(.3, 6); else if (s > 356) next(); } if (this.n < 16) me.pow = 0;
    }
  }
  TT.Lesson = Lesson;
  /* the lesson first, then what the player asked for */
  TT.teach = o => TT.play({ mode: 'teach', world: 'farm', after: o });
})();
/* ==== src/app/45-flatart.js ==== */
/* The flat pictures of the straight track: the animals as rolling balls and as runners seen from above, the lane in six places, what stands on it. Everything is drawn with plain shapes on a canvas. */
(function () {
  'use strict';
  const { clamp, lerp } = TT, PI = Math.PI, T2 = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, FA = TT.FlatArt = {}, D = PI / 180;
  /* colours of every coat: [coat, light parts, dark parts, one more] */
  const C = {
    pig: [['#f7b6b0', '#ef9590', '#b65a58', ''], ['#54393a', '#e79d96', '#8a4a48', '#f6eee6'], ['#e6aa54', '#ea9478', '#9a5340', '#5f4034']], shiba: [['#e58f40', '#fff4e2', '#3a241a', ''], ['#36302f', '#fff4e2', '#17110f', '#dd8f48'], ['#f1e7d3', '#ffffff', '#4a3b30', '#ddcba8']], corgi: [['#e79f4c', '#fffaf0', '#3a241a', ''], ['#332d2c', '#fffaf0', '#17110f', '#dd873d'], ['#a0683c', '#fffaf0', '#3a241a', '#6d4426']],
    cat: [['#f4aa4e', '#fff0d8', '#5a3018', '#cf7722'], ['#322e31', '#ffffff', '#f2a3a6', ''], ['#fffaf2', '#ffffff', '#5a3a2a', '#ea9a40']], bunny: [['#fbf8f4', '#ffffff', '#ef9ca2', '#f7c3c3'], ['#957a5c', '#e2cfb0', '#6a4c38', '#e6ad9f'], ['#46322d', '#fffaf2', '#dc9a92', '#dc9a92']], lamb: [['#fdf8ec', '#f9dccf', '#c98a80', ''], ['#fdf8ec', '#342f30', '#1b1718', ''], ['#93593a', '#74432c', '#3a2016', '']],
    capybara: [['#ba915b', '#93703f', '#4a3520', ''], ['#cf8037', '#a96428', '#5a3014', ''], ['#85735f', '#665749', '#372e26', '']], redpanda: [['#c95a2d', '#fff3e0', '#3a211b', ''], ['#b03f28', '#fff3e0', '#2f1713', ''], ['#e6a14e', '#fff6e6', '#5a3421', '']], fox: [['#f1802f', '#fffaf0', '#33231d', ''], ['#f5efe4', '#ffffff', '#4a4038', ''], ['#54545b', '#9b9ba3', '#1f1f23', '']],
    duckling: [['#ffdc42', '#f7942d', '#c86a12', ''], ['#f5d346', '#a88d78', '#6a5142', '#6e4e2c'], ['#cfd2d6', '#f79a32', '#c86a12', '#9aa0a8']], hedgehog: [['#8f6e4f', '#efd6b0', '#4a3222', ''], ['#efe6d8', '#fdf1e3', '#6a5648', ''], ['#51402f', '#dfbf95', '#2a1d14', '']], panda: [['#fdfaf4', '#ffffff', '#2a282e', ''], ['#fdf6ea', '#ffffff', '#703e25', ''], ['#fbf8f2', '#ffffff', '#938c86', '']],
    otter: [['#a0754c', '#ead4ae', '#45301f', ''], ['#dfcaa1', '#f8eed5', '#6a553a', ''], ['#64402c', '#c0966c', '#2f1c12', '']], penguin: [['#2a2b32', '#ffffff', '#f2a13a', ''], ['#654834', '#a98a6c', '#4a3a30', ''], ['#4272b0', '#ffffff', '#2b3448', '']], deer: [['#ca8041', '#fbe9cf', '#3a241a', '#fff3dc'], ['#ebd5a9', '#fff6e2', '#4a3a2a', '#fffaf0'], ['#754328', '#e8c9a2', '#2a1710', '#f2dcbc']],
    croc: [['#72c04a', '#dcedA8', '#3f8f38', ''], ['#f3e5b5', '#fff8de', '#c7ae74', ''], ['#468a9f', '#b0d9dc', '#275d72', '']], tiger: [['#f3922f', '#fff6e6', '#2c211c', ''], ['#f7f5ef', '#ffffff', '#33323a', ''], ['#ecb961', '#fff3da', '#a4622a', '']],
  };
  FA.C = C; const pal = (k, c) => (C[k] || C.pig)['abc'.indexOf(c || 'a')] || C.pig[0];
  const EAR = { pig: 'flap', shiba: 'tri', corgi: 'tri', cat: 'tri', bunny: 'long', lamb: 'side', capybara: 'tiny', redpanda: 'tri', fox: 'tri', duckling: '', hedgehog: 'tiny', panda: 'round', otter: 'tiny', penguin: '', deer: 'side', croc: '', tiger: 'round' };
  FA.SNACK = { pig: 'apple', shiba: 'bone', corgi: 'bone', cat: 'fish', bunny: 'carrot', lamb: 'leaf', capybara: 'leaf', redpanda: 'apple', fox: 'berry', duckling: 'corn', hedgehog: 'berry', panda: 'leaf', otter: 'fish', penguin: 'fish', deer: 'leaf', croc: 'melon', tiger: 'bone' };
  /* colours a little lighter or darker */
  const mix = FA.mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); }, dk = (c, k) => mix(c, '#2a1440', k), lt = (c, k) => mix(c, '#ffffff', k);
  const rr = FA.rr = (X, x, y, w, h, r) => { r = min(r, w / 2, h / 2); X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }, el = FA.el = (X, x, y, a, b, r) => { X.beginPath(); X.ellipse(x, y, max(a, .01), max(b, .01), r || 0, 0, T2); };
  /* ---- the ball. What is painted on it lies on a sphere: az = to the right, el = up, in degrees; the face looks at us when the turn is zero */
  const at = (az, e) => [sin(az * D) * cos(e * D), sin(e * D), cos(az * D) * cos(e * D)], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  /* a spot: its middle, half width and half height (as angles, radians), turned by rot; pts = another outline than a round one */
  const spot = (az, e, a, b, c, rot, pts) => { const d = at(az, e), x = unit(abs(d[1]) > .98 ? [1, 0, 0] : cross([0, 1, 0], d)), y = cross(d, x), P = [], n = pts ? pts.length : 22, q = (rot || 0) * D; for (let i = 0; i < n; i++) { let u = pts ? pts[i][0] : cos(i / n * T2), v = pts ? pts[i][1] : sin(i / n * T2); u *= a; v *= b; const s = u * cos(q) - v * sin(q), t = u * sin(q) + v * cos(q); P.push(unit([0, 1, 2].map(k => d[k] + x[k] * Math.tan(s) + y[k] * Math.tan(t)))); } return { P, c }; };
  const TRI = [[-1, -1], [-.5, -1], [0, -1], [.5, -1], [1, -1], [.5, 0], [0, 1], [-.5, 0]], BAR = []; for (let i = 0; i <= 8; i++) BAR.push([-1 + i / 4, -1 + .5 * Math.pow(abs(i / 4 - 1), 3)]); for (let i = 8; i >= 0; i--) BAR.push([-1 + i / 4, 1 - .5 * Math.pow(abs(i / 4 - 1), 3)]);
  const ear = (az, e, w, h, c, k, inn) => ({ d: at(az, e), w, h, c, k, inn });
  const face = {};   // built once for every coat
  function build(k, c) {
    const [m, l, d, x] = pal(k, c), S = [], E = [], both = f => { f(1); f(-1); }, eye = (az, e, r) => both(s => { S.push(spot(s * az, e, r, r * 1.12, '#241812'), spot(s * az - 3.5, e + 4.5, r * .36, r * .36, '#ffffff'), spot(s * az + 3, e - 4, r * .17, r * .17, '#ffffff')); }), blush = (az, e, col) => both(s => S.push(spot(s * az, e, .15, .10, col || '#ff9d92'))), nose = (e, a, col) => S.push(spot(0, e, a, a * .72, col || '#2a1a16'), spot(-2, e + a * 22, a * .34, a * .2, '#8a7068')), smile = (e, a) => both(s => S.push(spot(s * a * 28, e, a * .52, .025, '#4a2c22', s * 14))), stripes = (col, a) => { both(s => { for (const [z, e2, w] of a || [[62, 26, .20], [70, 4, .22], [66, -18, .18]]) S.push(spot(s * z, e2, w, .055, col, s * -10, BAR)); }); for (const z of [-16, 0, 16]) S.push(spot(z, 58, .05, .17, col, 0, BAR)); for (const e2 of [150, 180, 210]) S.push(spot(e2, 18, .05, .55, col, 0, BAR)); };
    const tail = (e, w, h, col, tip) => E.push({ d: at(180, e), w, h, c: col, k: 'tail', inn: tip });
    if (k === 'pig') { if (x) { if (c === 'b') S.push(spot(0, 34, .15, .62, x)); else for (const [a, e, r] of [[60, 35, .30], [150, 20, .4], [-120, -10, .34], [-150, 55, .28], [100, -40, .3]]) S.push(spot(a, e, r, r * .8, x)); } eye(27, 12, .125); blush(42, -10, mix(m, '#ff6a6a', .4)); S.push(spot(0, -9, .33, .235, l), spot(-7, -9, .06, .10, d), spot(7, -9, .06, .10, d)); smile(-29, .16); both(s => E.push(ear(s * 34, 47, .30, .34, m, 'flap', l))); tail(-4, .10, .42, l, ''); }
    else if (k === 'shiba' || k === 'corgi' || k === 'fox' || k === 'redpanda' || k === 'cat' || k === 'tiger') {
      const L = k === 'fox' ? .40 : .37; both(s => S.push(spot(s * 27, -20, .42, .33, l, s * 22))); S.push(spot(0, -24, .36, .28, l)); if (k === 'corgi') S.push(spot(0, 22, .10, .62, l), spot(180, -30, .5, .5, l)); if (k === 'shiba' && c !== 'c') S.push(spot(180, -40, .5, .35, l)); if ((k === 'shiba' || k === 'corgi') && c === 'b') both(s => S.push(spot(s * 20, 31, .09, .065, x))); if (k === 'redpanda') { both(s => S.push(spot(s * 23, 33, .16, .085, l, s * 20), spot(s * 34, -17, .06, .24, m, s * 22))); }
      if (k === 'cat' && c === 'a') stripes(x); if (k === 'cat' && c === 'c') { S.push(spot(48, 38, .46, .42, x), spot(-58, 44, .40, .36, '#3b3031'), spot(160, 10, .55, .5, x), spot(-140, -20, .45, .4, '#3b3031')); } if (k === 'tiger') stripes(d); eye(k === 'fox' ? 24 : 25, 9, k === 'cat' ? .155 : .13); if (k === 'cat') both(s => S.push(spot(s * 25 - 0, 9, .065, .15, '#14100e'))); nose(-12, k === 'cat' ? .055 : .088, k === 'cat' || (k === 'tiger') ? '#ee8f8f' : '#2a1a16'); smile(-23, .13); if (k !== 'fox') blush(46, -12, mix(m, '#ff7a6a', .45));
      if (k === 'cat' || k === 'tiger') both(s => { for (const e of [-14, -21]) S.push(spot(s * 40, e, .19, .014, k === 'tiger' ? d : '#b99a80', s * (e + 14) * 1.2)); }); const big = k === 'fox' ? .58 : k === 'corgi' ? .54 : k === 'tiger' ? .24 : .42; both(s => E.push(ear(s * 36, 46, k === 'tiger' ? .27 : .27, big, k === 'redpanda' ? l : k === 'fox' && c === 'a' ? m : m, k === 'tiger' ? 'round' : 'tri', k === 'redpanda' ? mix(m, l, .2) : k === 'fox' ? d : mix(l, '#f2a6a0', .55)))); if (k === 'corgi') tail(0, .16, .16, l, ''); else tail(6, k === 'fox' || k === 'redpanda' ? .24 : .14, k === 'tiger' || k === 'cat' ? .75 : .62, m, k === 'fox' ? l : k === 'tiger' ? d : k === 'shiba' ? l : k === 'redpanda' ? d : ''); void L; }
    else if (k === 'bunny') { S.push(spot(0, -20, .34, .27, l), spot(180, -10, .5, .5, l)); if (c === 'c') S.push(spot(0, 30, .13, .7, l)); eye(30, 9, .14); S.push(spot(0, -8, .075, .055, d)); smile(-19, .12); blush(46, -10, '#ffa9a4'); S.push(spot(-2.2, -26, .035, .07, '#ffffff'), spot(2.2, -26, .035, .07, '#ffffff')); both(s => E.push(ear(s * 17, 62, .155, .98, m, 'long', x))); tail(-12, .24, .10, l, ''); }
    else if (k === 'lamb') { for (let i = 0; i < 26; i++) { const e = 90 - i * 6.6, a = i * 137.5; if (e > -80 && !(abs(((a + 180) % 360) - 180) < 46 && abs(e) < 42)) S.push(spot(a, e, .21, .21, i % 2 ? dk(m, .055) : lt(m, .3))); } S.push(spot(0, -4, .56, .52, l)); for (const a of [-24, -8, 8, 24]) S.push(spot(a, 33 - abs(a) * .2, .17, .15, m)); eye(22, 4, .115); if (c === 'b') both(s => S.push(spot(s * 22, 4, .125, .135, '#f6efe2'), spot(s * 22, 4, .10, .115, '#241812'), spot(s * 22 - 3, 7, .04, .04, '#ffffff'))); S.push(spot(0, -16, .09, .055, d)); smile(-24, .11); blush(34, -14, '#ff9f98'); both(s => E.push(ear(s * 62, 12, .16, .40, l, 'side', mix(l, '#f2a6a0', .5)))); tail(-10, .2, .14, m, ''); }
    else if (k === 'capybara') { S.push(spot(0, -14, .43, .35, l), spot(-9, -3, .055, .085, d), spot(9, -3, .055, .085, d)); both(s => S.push(spot(s * 32, 20, .11, .10, '#241812'), spot(s * 32 - 3, 23, .035, .035, '#ffffff'), spot(s * 32, 26, .14, .045, dk(m, .12)))); smile(-26, .14); both(s => E.push(ear(s * 34, 56, .13, .13, m, 'round', l))); }
    else if (k === 'duckling') { if (x) { S.push(spot(0, 72, .6, .6, x), spot(180, 20, .9, .7, x)); if (c === 'b') both(s => S.push(spot(s * 52, 10, .42, .05, x))); } eye(30, 14, .13); S.push(spot(0, -4, .30, .145, l), spot(0, -8, .24, .035, d), spot(-5, 0, .028, .028, d), spot(5, 0, .028, .028, d)); blush(46, -4, '#ff9d5a'); E.push({ d: at(0, 86), w: .10, h: .26, c: m, k: 'tuft' }); both(s => E.push(ear(s * 90, -4, .24, .22, x || dk(m, .06), 'side', ''))); tail(8, .2, .2, m, ''); }
    else if (k === 'hedgehog') { S.push(spot(0, -8, .74, .62, l)); eye(24, 6, .12); nose(-9, .10, d); smile(-21, .12); blush(40, -14); both(s => E.push(ear(s * 40, 40, .15, .12, l, 'round', mix(l, '#e79a88', .5)))); for (let i = 0; i < 40; i++) { const y = 1 - i / 39 * 1.7, a = i * 2.4, q = Math.sqrt(max(0, 1 - y * y)), v = [q * sin(a), y, q * cos(a)]; if (v[2] > .62 && v[1] < .75) continue; E.push({ d: v, w: .085, h: .24, c: i % 3 ? m : dk(m, .22), k: 'spike' }); } }
    else if (k === 'panda') { both(s => S.push(spot(s * 27, 6, .21, .25, d, s * 28))); S.push(spot(180, -30, .8, .35, d)); both(s => S.push(spot(s * 26, 8, .115, .125, '#17120f'), spot(s * 26 - 3, 12, .05, .05, '#ffffff'))); nose(-11, .08); smile(-21, .12); blush(46, -14); both(s => E.push(ear(s * 38, 48, .24, .20, d, 'round', ''))); tail(-8, .16, .12, m, ''); }
    else if (k === 'otter') { S.push(spot(0, -20, .48, .36, l), spot(0, -14, .26, .18, lt(l, .4))); eye(28, 10, .125); nose(-8, .11, d); smile(-20, .13); both(s => { for (const e of [-15, -21]) S.push(spot(s * 38, e, .18, .014, d, s * (e + 15))); E.push(ear(s * 48, 38, .13, .10, m, 'round', d)); }); tail(-6, .20, .60, m, ''); }
    else if (k === 'penguin') { both(s => S.push(spot(s * 17, 2, .33, .42, l))); S.push(spot(0, -26, .40, .34, l), spot(0, 30, .10, .24, m)); eye(21, 8, .125); S.push(spot(0, -6, .12, .10, d, 0, [[-1, .7], [-.5, .9], [0, 1], [.5, .9], [1, .7], [.4, -.4], [0, -1], [-.4, -.4]])); blush(38, -10, '#ffb0a0'); both(s => E.push(ear(s * 90, -10, .20, .40, m, 'side', ''))); tail(-20, .16, .14, m, ''); }
    else if (k === 'deer') { S.push(spot(0, -22, .31, .27, l)); both(s => S.push(spot(s * 25, 24, .15, .07, l, s * 16))); for (const [a, e] of [[120, 40], [150, 14], [-150, 34], [-120, 8], [180, 52], [165, -12], [-165, -4], [105, 12], [-100, 38]]) S.push(spot(a, e, .09, .075, x)); eye(28, 8, .14); nose(-14, .10); smile(-25, .11); blush(44, -12); both(s => { E.push(ear(s * 56, 30, .19, .56, m, 'side', mix(l, '#f2a6a0', .3))); E.push({ d: at(s * 16, 66), w: .055, h: .22, c: dk(m, .3), k: 'long', inn: '' }); }); tail(6, .16, .2, l, ''); }
    else if (k === 'croc') { S.push(spot(0, -26, .74, .42, l), spot(0, -5, .60, .30, m), spot(-10, 5, .055, .04, d), spot(10, 5, .055, .04, d), spot(0, -21, .60, .022, d)); for (const a of [-26, -13, 0, 13, 26]) S.push(spot(a, -23.5 - .0 * a, .055, .06, '#ffffff', 180, TRI)); for (const [a, e, r] of [[70, 20, .12], [95, -5, .14], [-70, 20, .12], [-95, -5, .14], [130, 30, .13], [-130, 30, .13], [120, -25, .12], [-120, -25, .12]]) S.push(spot(a, e, r, r * .8, dk(m, .14))); blush(50, -4, mix(m, '#ff9a6a', .5)); for (let i = 0; i < 6; i++) { const e = 62 + i * 21, f = e > 90; E.push({ d: at(f ? 180 : 0, f ? 180 - e : e), w: .17, h: .22, c: d, k: 'spike' }); } both(s => E.push({ d: at(s * 27, 37), w: .23, h: .16, c: m, k: 'eye' })); tail(-24, .26, .75, m, d); }
    return { m, S, E };
  }
  /* turning: M = three rows; roll about an axis in the plane of the picture */
  FA.eye = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
  FA.roll = (M, dx, dy) => { const a = Math.hypot(dx, dy); if (a < 1e-6) return M; const x = -dy / a, y = dx / a, c = cos(a), s = sin(a), k = 1 - c, R = [c + x * x * k, x * y * k, y * s, x * y * k, c + y * y * k, -x * s, -y * s, x * s, c], O = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) O.push(R[i * 3] * M[j] + R[i * 3 + 1] * M[3 + j] + R[i * 3 + 2] * M[6 + j]); /* keep it a clean turn */ const u = unit(O.slice(0, 3)), w = unit(cross(u, O.slice(3, 6))), v = cross(w, u); return [...u, ...v, ...w]; };
  const ap = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]];
  function bit(X, M, e, R) {
    const d = ap(M, e.d), t0 = unit(abs(e.d[1]) > .97 ? cross(e.d, [0, 0, 1]) : cross([0, 1, 0], e.d)), t = ap(M, t0), P = (h, w) => [(d[0] * h + t[0] * w) * R, -(d[1] * h + t[1] * w) * R]; X.fillStyle = e.c; const ln = Math.hypot(t[0], t[1]);
    if (e.k === 'round' || e.k === 'eye') { const p = P(1 + e.h * .25, 0); el(X, p[0], p[1], e.w * R * 1.05, e.w * R * 1.05); X.fill(); if (e.k === 'eye') { const f = ap(M, [e.d[0], e.d[1] * .55, e.d[2] + .30]); if (f[2] > .1) { const x = p[0] + f[0] * R * .06, y = p[1] - f[1] * R * .06; X.fillStyle = '#fff6d8'; el(X, x, y, e.w * R * .74, e.w * R * .74); X.fill(); X.fillStyle = '#1d1410'; el(X, x, y, e.w * R * .40, e.w * R * .62); X.fill(); X.fillStyle = '#fff'; el(X, x - e.w * R * .16, y - e.w * R * .28, e.w * R * .16, e.w * R * .16); X.fill(); } } else if (e.inn && d[2] > -.2) { X.fillStyle = e.inn; el(X, p[0], p[1] + e.w * R * .1, e.w * R * .6, e.w * R * .6); X.fill(); } return; }
    if (e.k === 'tri' || e.k === 'spike' || e.k === 'tuft') { const a = P(.88, -e.w), b = P(.88, e.w), c = P(1 + e.h, 0); X.lineJoin = 'round'; X.beginPath(); X.moveTo(...a); X.quadraticCurveTo(...P(1 + e.h * .55, -e.w * .72), ...c); X.quadraticCurveTo(...P(1 + e.h * .55, e.w * .72), ...b); X.closePath(); X.strokeStyle = e.c; X.lineWidth = R * (e.k === 'tri' ? .09 : .03); X.stroke(); X.fill(); if (e.inn && ap(M, [0, 0, 1])[2] * 1 > -.1) { X.fillStyle = e.inn; X.beginPath(); X.moveTo(...P(.94, -e.w * .55)); X.quadraticCurveTo(...P(1 + e.h * .5, -e.w * .42), ...P(1 + e.h * .80, 0)); X.quadraticCurveTo(...P(1 + e.h * .5, e.w * .42), ...P(.94, e.w * .55)); X.closePath(); X.fill(); } return; }
    const L = (h0, h1, w, c) => { const a = P(h0, 0), b = P(h1, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = Math.atan2(b[1] - a[1], b[0] - a[0]), hw = w * R * (.55 + .45 * ln); X.fillStyle = c; el(X, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2 + hw * .55, hw, g); X.fill(); };
    if (e.k === 'flap') { const a = P(.9, -e.w), b = P(.9, e.w), c = P(1 + e.h, 0); X.lineJoin = 'round'; X.strokeStyle = e.c; X.lineWidth = R * .14; X.beginPath(); X.moveTo(...a); X.lineTo(...c); X.lineTo(...b); X.closePath(); X.stroke(); X.fill(); X.fillStyle = e.inn; X.beginPath(); X.moveTo(...P(.98, -e.w * .5)); X.lineTo(...P(1 + e.h * .75, 0)); X.lineTo(...P(.98, e.w * .5)); X.closePath(); X.fill(); return; }
    L(.86, 1 + e.h, e.w, e.c); if (e.inn) { if (e.k === 'tail') { const a = P(1 + e.h * .92, 0); X.fillStyle = e.inn; el(X, a[0], a[1], e.w * R * .85, e.w * R * .85); X.fill(); } else if (d[2] > -.5) L(1.0, 1 + e.h * .78, e.w * .55, e.inn); }
  }
  /* draws the ball with its middle at 0, 0 */
  FA.ball = (X, kind, coat, R, M, o) => {
    o = o || {}; const id = kind + coat, F = face[id] || (face[id] = build(kind, coat)), order = F.E.map(e => [ap(M, e.d)[2], e]).sort((a, b) => a[0] - b[0]); for (const [z, e] of order) if (z <= .05) bit(X, M, e, R); X.fillStyle = F.m; el(X, 0, 0, R, R); X.fill(); X.save(); el(X, 0, 0, R, R); X.clip();
    for (const s of F.S) { let n = 0; const Q = s.P.map(p => { const v = ap(M, p); if (v[2] > 0) { n++; return [v[0] * R, -v[1] * R]; } const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l * R * 1.02, -v[1] / l * R * 1.02]; }); if (!n) continue; X.fillStyle = s.c; X.beginPath(); X.moveTo(...Q[0]); for (let i = 1; i < Q.length; i++) X.lineTo(...Q[i]); X.closePath(); X.fill(); }
    /* light from the upper left, shade at the lower right: always the same, however it turns */
    X.globalCompositeOperation = 'multiply'; X.fillStyle = 'rgba(120, 70, 130, .26)'; X.beginPath(); X.arc(0, 0, R * 1.05, 0, T2); X.arc(-R * .20, -R * .22, R * 1.02, 0, T2, true); X.fill(); X.globalCompositeOperation = 'source-over'; X.fillStyle = 'rgba(255, 255, 255, .20)'; el(X, -R * .42, -R * .55, R * .30, R * .17, -.75); X.fill(); X.restore(); for (const [z, e] of order) if (z > .05) bit(X, M, e, R); if (o.hurt) { X.globalAlpha = .5; X.fillStyle = '#fff'; el(X, 0, 0, R, R); X.fill(); X.globalAlpha = 1; }
  };
  /* ---- the runner, seen from above, nose to the top. t = steps, lean = to the side */
  FA.runner = (X, kind, coat, R, t, o) => {
    o = o || {}; const [m, l, d, x] = pal(kind, coat), g = sin(t), bird = kind === 'duckling' || kind === 'penguin', E = EAR[kind], leg = kind === 'panda' || kind === 'redpanda' || kind === 'fox' ? d : kind === 'lamb' ? l : bird ? (kind === 'penguin' ? '#f2a13a' : l) : ['shiba', 'corgi', 'cat', 'tiger'].includes(kind) ? l : dk(m, .10), f = o.air ? 1 : 0, big = kind === 'croc' ? 1.16 : 1; X.save(); X.scale(R, R); X.lineCap = X.lineJoin = 'round'; const S = (y, a, b, c) => { X.fillStyle = c; el(X, 0, y, a, b); X.fill(); }, wag = sin(t * .9 + .6) * .22;
    /* legs */
    X.fillStyle = leg; for (const [sx, sy, p] of bird ? [[-.34, .30, 0], [.34, .30, PI]] : [[-.46, -.18, 0], [.46, -.18, PI], [-.48, .66, PI], [.48, .66, 0]]) { const q = f ? (sy < .2 ? -.28 : .26) : sin(t + p) * .30; el(X, sx * (f ? 1.18 : 1), sy + q, .165, .25); X.fill(); }
    /* tail */
    X.save(); X.translate(0, .92 * big); X.rotate(wag); const TL = { pig: [.06, .30, l], shiba: [.17, .30, m], corgi: [.15, .10, l], cat: [.085, .80, m], bunny: [.19, .08, l], lamb: [.17, .14, m], redpanda: [.20, .78, m], fox: [.20, .72, m], otter: [.13, .62, m], deer: [.12, .16, l], panda: [.14, .08, m], croc: [.24, .95, m], tiger: [.09, .82, m], duckling: [.14, .16, m], penguin: [.12, .10, m] }[kind]; if (TL) { X.fillStyle = TL[2]; if (kind === 'croc') { X.beginPath(); X.moveTo(-.34, -.2); X.quadraticCurveTo(-.2, .5, wag * .8, TL[1]); X.quadraticCurveTo(.2, .5, .34, -.2); X.fill(); X.fillStyle = d; for (let i = 0; i < 4; i++) { el(X, wag * i * .18, i * .22, .08 - i * .012, .09); X.fill(); } } else { X.strokeStyle = TL[2]; X.lineWidth = TL[0] * 2; X.beginPath(); X.moveTo(0, -.05); X.quadraticCurveTo(-wag * .5, TL[1] * .5, wag * .7, TL[1]); X.stroke(); if (kind === 'fox') { X.fillStyle = l; el(X, wag * .7, TL[1], .18, .22); X.fill(); } if (kind === 'redpanda' || kind === 'tiger') { X.strokeStyle = kind === 'tiger' ? d : l; X.lineWidth = .08; for (const u of [.3, .55, .8]) { X.beginPath(); X.moveTo(-TL[0], TL[1] * u); X.lineTo(TL[0], TL[1] * u); X.stroke(); } } if (kind === 'tiger') { X.fillStyle = d; el(X, wag * .7, TL[1], .1, .12); X.fill(); } } } X.restore();
    /* body */
    if (kind === 'lamb') { X.fillStyle = dk(m, .07); for (let i = 0; i < 11; i++) { const a = i / 11 * T2; el(X, cos(a) * .50, .28 + sin(a) * .62, .20, .20); X.fill(); } S(.28, .56, .68, m); X.fillStyle = dk(m, .05); for (const [a, b] of [[-.2, .0], [.2, .05], [0, .35], [-.24, .6], [.24, .58]]) { el(X, a, b, .13, .11); X.fill(); } }
    else if (kind === 'hedgehog') { X.fillStyle = dk(m, .16); X.beginPath(); for (let i = 0; i < 44; i++) { const a = i / 44 * T2, q = i % 2 ? 1.22 : .98; X.lineTo(cos(a) * .58 * q, .26 + sin(a) * .74 * q); } X.closePath(); X.fill(); S(.26, .54, .70, m); X.strokeStyle = lt(m, .35); X.lineWidth = .05; for (let i = 0; i < 18; i++) { const a = i * 2.4, q = Math.sqrt(i / 18), px = cos(a) * .44 * q, py = .26 + sin(a) * .58 * q; X.beginPath(); X.moveTo(px, py); X.lineTo(px + .02, py + .13); X.stroke(); } }
    else { X.save(); X.fillStyle = m; el(X, 0, .30, .53, .72 * big); X.fill(); el(X, 0, .30, .53, .72 * big); X.clip(); if (kind === 'panda') { X.fillStyle = d; X.fillRect(-1, -.32, 2, .38); } if (kind === 'corgi' || kind === 'shiba') { S(-.34, .34, .18, l); } if (kind === 'corgi') S(1.06, .3, .16, l); if (kind === 'tiger' || (kind === 'cat' && coat === 'a')) { X.strokeStyle = kind === 'tiger' ? d : x; X.lineWidth = .085; for (const y of [-.10, .16, .42, .68]) for (const s of [-1, 1]) { X.beginPath(); X.moveTo(s * .60, y - .02); X.quadraticCurveTo(s * .3, y + .10, s * .12, y + .02); X.stroke(); } } if (kind === 'cat' && coat === 'c') { X.fillStyle = x; el(X, .30, .1, .34, .30); X.fill(); X.fillStyle = '#3b3031'; el(X, -.28, .62, .34, .28); X.fill(); } if (kind === 'deer') { X.fillStyle = x; for (const [a, b] of [[-.2, 0], [.2, .08], [-.28, .36], [.26, .44], [0, .26], [-.12, .66], [.16, .76]]) { el(X, a, b, .06, .07); X.fill(); } } if (kind === 'pig' && x) { X.fillStyle = x; if (coat === 'b') X.fillRect(-1, -.2, 2, .28); else { el(X, .28, .2, .26, .22); X.fill(); el(X, -.26, .64, .24, .26); X.fill(); } } if (kind === 'croc') { X.fillStyle = d; for (let i = 0; i < 6; i++) { X.beginPath(); X.moveTo(-.11, -.22 + i * .22); X.lineTo(0, -.40 + i * .22); X.lineTo(.11, -.22 + i * .22); X.fill(); } X.fillStyle = dk(m, .13); for (const [a, b] of [[-.32, 0], [.32, .06], [-.34, .4], [.34, .46], [-.28, .76], [.28, .8]]) { el(X, a, b, .1, .08); X.fill(); } } if (kind === 'penguin') { S(.3, .26, .5, lt(m, .10)); } if (kind === 'duckling' && x) S(.3, .3, .55, x); X.restore(); }
    if (bird) { X.fillStyle = kind === 'duckling' ? dk(m, .08) : dk(m, .2); for (const s of [-1, 1]) { X.save(); X.translate(s * .48, .02); X.rotate(-s * (f ? 1.2 : .28 + g * s * .16)); el(X, 0, .30, .15, .38); X.fill(); X.restore(); } } if (kind === 'bunny' && coat === 'c') S(-.3, .3, .2, l);
    /* the shade along the lower right of the body */
    X.save(); el(X, 0, .30, .56, .74 * big); X.clip(); X.fillStyle = 'rgba(80, 40, 100, .13)'; X.beginPath(); X.rect(-1, -1, 2, 3); X.ellipse(-.14, .22, .54, .70 * big, 0, 0, T2, true); X.fill(); X.restore();
    /* head */
    X.save(); X.translate(0, -.52 - f * .06 + abs(g) * .03); X.rotate((o.look || 0) * .35); const er = (s, f2) => { X.save(); X.scale(s, 1); f2(); X.restore(); }, two = f2 => { er(1, f2); er(-1, f2); }, flop = g * .10;
    if (E === 'tri') two(() => { const h = kind === 'fox' || kind === 'corgi' ? .36 : .28; X.fillStyle = kind === 'redpanda' ? l : m; X.strokeStyle = X.fillStyle; X.lineWidth = .08; X.beginPath(); X.moveTo(.14, -.10); X.lineTo(.44, .04 + h * .8); X.lineTo(.50, -.06); X.closePath(); X.stroke(); X.fill(); X.fillStyle = kind === 'fox' ? d : mix(l, '#f2a6a0', .5); X.beginPath(); X.moveTo(.26, -.02); X.lineTo(.41, .02 + h * .55); X.lineTo(.44, .0); X.fill(); });
    else if (E === 'round') two(() => { X.fillStyle = kind === 'panda' ? d : m; el(X, .34, .16, .17, .17); X.fill(); if (kind === 'tiger') { X.fillStyle = l; el(X, .34, .18, .08, .08); X.fill(); } }); else if (E === 'tiny') two(() => { X.fillStyle = kind === 'hedgehog' ? l : dk(m, .12); el(X, .33, .12, .10, .10); X.fill(); });
    else if (E === 'long') two(() => { X.save(); X.translate(.16, .10); X.rotate(-.24 - flop * 1.4); X.fillStyle = m; el(X, 0, .44, .125, .46); X.fill(); X.fillStyle = x; el(X, 0, .46, .06, .34); X.fill(); X.restore(); }); else if (E === 'side') two(() => { X.save(); X.translate(.34, .02); X.rotate(.5 + flop); X.fillStyle = kind === 'lamb' ? l : m; el(X, .24, 0, kind === 'deer' ? .30 : .24, .12); X.fill(); X.fillStyle = mix(l, '#f2a6a0', .4); el(X, .24, .01, .17, .06); X.fill(); X.restore(); });
    else if (E === 'flap') two(() => { X.fillStyle = dk(m, .08); X.strokeStyle = X.fillStyle; X.lineWidth = .1; X.beginPath(); X.moveTo(.16, -.04); X.lineTo(.50, .26 + flop); X.lineTo(.46, -.08); X.closePath(); X.stroke(); X.fill(); });
    /* muzzle first (it sticks out at the front), then the skull, then the eyes */
    if (kind === 'croc') { X.fillStyle = m; rr(X, -.27, -.88, .54, .85, .22); X.fill(); X.fillStyle = '#fffaf0'; for (const s of [-1, 1]) for (const y of [-.62, -.44, -.26]) { X.beginPath(); X.moveTo(s * .27, y - .05); X.lineTo(s * .335, y); X.lineTo(s * .27, y + .05); X.fill(); } X.fillStyle = d; el(X, -.10, -.78, .04, .05); X.fill(); el(X, .10, -.78, .04, .05); X.fill(); }
    else if (bird) { X.fillStyle = kind === 'penguin' ? d : l; if (kind === 'penguin') { X.beginPath(); X.moveTo(-.10, -.30); X.quadraticCurveTo(0, -.72, .10, -.30); X.fill(); } else { rr(X, -.17, -.62, .34, .38, .16); X.fill(); X.fillStyle = d; el(X, -.05, -.46, .02, .035); X.fill(); el(X, .05, -.46, .02, .035); X.fill(); } }
    else { const w = { pig: .20, capybara: .27, fox: .15, hedgehog: .15, deer: .17 }[kind] || .20, L = { pig: .50, fox: .62, hedgehog: .58, deer: .58, capybara: .54, lamb: .54, bunny: .46 }[kind] || .50; X.fillStyle = kind === 'pig' ? l : l; rr(X, -w, -L, w * 2, L * .9, w); X.fill(); if (kind === 'pig') { X.fillStyle = dk(l, .12); rr(X, -.20, -.52, .40, .12, .06); X.fill(); } else if (kind !== 'capybara') { X.fillStyle = kind === 'cat' || kind === 'tiger' || kind === 'bunny' ? '#ee8f8f' : '#2a1a16'; el(X, 0, -L + .05, .075, .055); X.fill(); } else { X.fillStyle = d; el(X, -.12, -.48, .04, .03); X.fill(); el(X, .12, -.48, .04, .03); X.fill(); } }
    X.fillStyle = kind === 'lamb' ? l : kind === 'hedgehog' ? l : m; el(X, 0, -.02, kind === 'croc' ? .37 : .42, kind === 'croc' ? .32 : .37); X.fill(); X.save(); el(X, 0, -.02, .42, .37); X.clip(); if (kind === 'lamb' || kind === 'hedgehog') { X.fillStyle = m; el(X, 0, .24, .5, .32); X.fill(); if (kind === 'lamb') { for (const a of [-.24, 0, .24]) { el(X, a, .0, .15, .13); X.fill(); } } } if (kind === 'corgi') { X.fillStyle = l; X.fillRect(-.07, -.5, .14, .5); } if (kind === 'pig' && coat === 'b') { X.fillStyle = x; X.fillRect(-.08, -.5, .16, .9); } if (kind === 'tiger' || (kind === 'cat' && coat === 'a')) { X.strokeStyle = kind === 'tiger' ? d : x; X.lineWidth = .06; for (const a of [-.13, 0, .13]) { X.beginPath(); X.moveTo(a, .02); X.lineTo(a * 1.2, .26); X.stroke(); } } if (kind === 'redpanda' || kind === 'panda') { X.fillStyle = kind === 'panda' ? d : l; for (const s of [-1, 1]) { el(X, s * .20, -.14, .12, .11, s * .5); X.fill(); } } if (kind === 'penguin') { X.fillStyle = l; for (const s of [-1, 1]) { el(X, s * .19, -.17, .15, .16); X.fill(); } } if (kind === 'duckling' && x) { X.fillStyle = x; el(X, 0, .12, .34, .26); X.fill(); } if (kind === 'bunny' && coat === 'c') { X.fillStyle = l; X.fillRect(-.07, -.5, .14, .7); } X.restore();
    if (kind === 'croc') for (const s of [-1, 1]) { X.fillStyle = m; el(X, s * .23, -.02, .16, .16); X.fill(); X.fillStyle = '#fff6d8'; el(X, s * .23, -.06, .11, .11); X.fill(); X.fillStyle = '#1d1410'; el(X, s * .23, -.08, .055, .085); X.fill(); } else for (const s of [-1, 1]) { X.fillStyle = '#1d1410'; el(X, s * .20, -.16, .078, .088); X.fill(); X.fillStyle = '#fff'; el(X, s * .20 - .025, -.20, .03, .03); X.fill(); }
    if (o.hurt) { X.strokeStyle = '#fff'; X.lineWidth = .05; for (const s of [-1, 1]) { X.beginPath(); X.moveTo(s * .20 - .06, -.22); X.lineTo(s * .20 + .06, -.10); X.moveTo(s * .20 + .06, -.22); X.lineTo(s * .20 - .06, -.10); X.stroke(); } } X.restore(); X.restore();
  };
  /* ---- small pictures: size about 1, middle at 0, 0 */
  FA.snack = (X, n, u) => {
    X.save(); X.scale(u, u); X.lineCap = X.lineJoin = 'round'; const F = c => { X.fillStyle = c; X.fill(); }, L = (c, w) => { X.strokeStyle = c; X.lineWidth = w; X.stroke(); };
    if (n === 'apple') { el(X, -.12, .06, .26, .32); F('#ee4b3f'); el(X, .12, .06, .26, .32); F('#e03a34'); el(X, -.18, -.06, .07, .10, .5); F('#ff9c8a'); X.beginPath(); X.moveTo(0, -.22); X.quadraticCurveTo(.02, -.36, .08, -.42); L('#6d4426', .07); el(X, .19, -.33, .14, .07, -.5); F('#6cbf3f'); }
    else if (n === 'bone') { X.rotate(-.6); X.beginPath(); X.moveTo(-.24, 0); X.lineTo(.24, 0); L('#fff4dc', .22); for (const x of [-.28, .28]) for (const y of [-.12, .12]) { el(X, x, y, .15, .15); F('#fff4dc'); } X.beginPath(); X.moveTo(-.2, -.05); X.lineTo(.18, -.05); L('#ffffff', .05); }
    else if (n === 'fish') { X.rotate(-.35); X.beginPath(); X.moveTo(.18, 0); X.lineTo(.46, -.24); X.lineTo(.40, 0); X.lineTo(.46, .24); X.closePath(); F('#2f8fd0'); el(X, -.06, 0, .36, .22); F('#46aeea'); el(X, -.08, .08, .28, .11); F('#c9ecff'); el(X, -.26, -.05, .05, .05); F('#152a3a'); X.beginPath(); X.arc(-.08, 0, .16, -1, 1); L('#2f8fd0', .04); }
    else if (n === 'carrot') { X.rotate(.5); for (const a of [-.4, 0, .4]) { el(X, a * .3, -.34, .065, .17, a); F('#5dbb45'); } X.beginPath(); X.moveTo(-.19, -.18); X.quadraticCurveTo(0, -.28, .19, -.18); X.quadraticCurveTo(.12, .22, 0, .46); X.quadraticCurveTo(-.12, .22, -.19, -.18); F('#ff8a2b'); for (const [a, b] of [[-.10, -.04], [.02, .10], [-.05, .22]]) { X.beginPath(); X.moveTo(a, b); X.lineTo(a + .11, b); L('#e06c14', .035); } }
    else if (n === 'leaf') { X.rotate(.6); X.beginPath(); X.moveTo(0, .42); X.bezierCurveTo(-.42, .16, -.30, -.30, 0, -.44); X.bezierCurveTo(.30, -.30, .42, .16, 0, .42); F('#5cbf4a'); X.beginPath(); X.moveTo(0, .42); X.bezierCurveTo(.42, .16, .30, -.30, 0, -.44); F('#4aa83c'); X.beginPath(); X.moveTo(0, .44); X.lineTo(0, -.24); X.moveTo(0, .16); X.lineTo(-.14, .02); X.moveTo(0, .02); X.lineTo(.13, -.10); L('#d3f2b8', .045); }
    else if (n === 'berry') { X.beginPath(); X.moveTo(-.28, -.14); X.bezierCurveTo(-.40, .10, -.12, .40, 0, .43); X.bezierCurveTo(.12, .40, .40, .10, .28, -.14); X.quadraticCurveTo(0, -.30, -.28, -.14); F('#f0424f'); for (const [a, b] of [[-.14, 0], [.06, -.03], [.18, .06], [-.04, .15], [.09, .22]]) { el(X, a, b, .022, .035); F('#ffe08a'); } for (const a of [-.9, -.3, .3, .9]) { el(X, sin(a) * .15, -.21 - cos(a) * .03, .06, .11, a); F('#5dbb45'); } }
    else if (n === 'corn') { X.rotate(.35); el(X, 0, -.04, .19, .38); F('#ffd23a'); for (let i = 0; i < 4; i++) for (const a of [-.09, .02, .12]) { el(X, a, -.28 + i * .13, .035, .035); F('#f2b21c'); } el(X, -.15, .18, .11, .27, -.3); F('#6cbf3f'); el(X, .15, .18, .11, .27, .3); F('#58a834'); }
    else { X.rotate(.25); X.beginPath(); X.moveTo(0, -.40); X.lineTo(.42, .22); X.quadraticCurveTo(0, .50, -.42, .22); X.closePath(); F('#4a9a3c'); X.beginPath(); X.moveTo(0, -.40); X.lineTo(.37, .15); X.quadraticCurveTo(0, .40, -.37, .15); X.closePath(); F('#eef7cf'); X.beginPath(); X.moveTo(0, -.40); X.lineTo(.32, .09); X.quadraticCurveTo(0, .30, -.32, .09); X.closePath(); F('#f2505a'); for (const [a, b] of [[-.08, .06], [.10, .05], [0, -.12]]) { el(X, a, b, .03, .05); F('#3a1a1a'); } } X.restore();
  };
  FA.UPC = { shield: '#4db4ff', magnet: '#ff5a5a', slow: '#a479f2', tiny: '#37c98b', x2: '#ffb21f', heart: '#ff5c8a' };
  FA.up = (X, n, u) => {
    X.save(); X.scale(u, u); X.lineCap = X.lineJoin = 'round'; const L = w => { X.strokeStyle = '#fff'; X.lineWidth = w; X.stroke(); }; X.fillStyle = '#ffffff'; el(X, 0, 0, .56, .56); X.fill(); X.fillStyle = FA.UPC[n]; el(X, 0, 0, .48, .48); X.fill(); X.fillStyle = 'rgba(255,255,255,.28)'; el(X, -.14, -.22, .22, .12, -.5); X.fill(); X.fillStyle = '#fff'; X.beginPath();
    if (n === 'shield') { X.moveTo(0, -.29); X.lineTo(.24, -.19); X.quadraticCurveTo(.25, .14, 0, .29); X.quadraticCurveTo(-.25, .14, -.24, -.19); X.closePath(); X.fill(); } else if (n === 'magnet') { X.moveTo(-.19, -.22); X.lineTo(-.19, .03); X.arc(0, .03, .19, PI, 0, true); X.lineTo(.19, -.22); L(.13); X.beginPath(); X.moveTo(-.19, -.24); X.lineTo(-.19, -.17); X.moveTo(.19, -.24); X.lineTo(.19, -.17); X.lineCap = 'butt'; X.strokeStyle = '#ffd6d6'; X.stroke(); } else if (n === 'slow') { X.arc(0, 0, .25, 0, T2); L(.075); X.beginPath(); X.moveTo(0, -.13); X.lineTo(0, .01); X.lineTo(.10, .07); L(.075); } else if (n === 'tiny') { X.moveTo(-.27, -.27); X.lineTo(-.09, -.09); X.moveTo(-.09, -.23); X.lineTo(-.09, -.09); X.lineTo(-.23, -.09); X.moveTo(.27, .27); X.lineTo(.09, .09); X.moveTo(.09, .23); X.lineTo(.09, .09); X.lineTo(.23, .09); L(.08); } else if (n === 'x2') { X.font = '400 .5px TTSpeed, sans-serif'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.save(); X.scale(.02, .02); X.font = '400 26px TTSpeed, sans-serif'; X.fillText('×2', 0, 1); X.restore(); } else { X.moveTo(0, .27); X.bezierCurveTo(-.36, .02, -.28, -.26, -.12, -.24); X.quadraticCurveTo(-.03, -.23, 0, -.13); X.quadraticCurveTo(.03, -.23, .12, -.24); X.bezierCurveTo(.28, -.26, .36, .02, 0, .27); X.fill(); } X.restore();
  };
  FA.dk = dk; FA.lt = lt;
})();
/* ==== src/app/46-flat.js ==== */
/* The straight track on the page: a flat picture over the 3D one, which rests meanwhile. The rules are in core/50-flat.js, the animals in 45-flatart.js. */
(function () {
  'use strict';
  const { clamp, lerp, damp, sstep } = TT, T = TT.T, St = TT.Store, In = TT.In, UI = TT.UI, G = TT.G, h = TT.h, I = TT.icon, FA = TT.FlatArt, F = TT.FLAT, PI = Math.PI, T2 = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, R = Math.random, { el, rr, dk, lt } = FA, LW = F.W;
  /* the six places: ground beside the lane (two tones), the lane (two tones), its edge (two tones), the walls (top, side, pattern), bars to hop over, rolling balls, the tune */
  const Z = [
    { g: ['#8fd06a', '#84c65f'], l: ['#f3dfae', '#eed79f'], e: ['#ffffff', '#ff8a6a'], w: ['#4fae4a', '#2f7f38', 'leaf'], b: ['#e8b04c', '#fff2cf'], ball: ['#e9c25a', '#c9942f'], m: 'farm' },
    { g: ['#ffb9d2', '#ffadc9'], l: ['#fff3e2', '#ffe9d3'], e: ['#ff6f9f', '#ffffff'], w: ['#ff5f86', '#c93a63', 'stripe'], b: ['#8ad8ff', '#ffffff'], ball: ['#a77bf0', '#ffd84f'], m: 'town' },
    { g: ['#1f8fb5', '#1b84aa'], l: ['#8fdfe2', '#83d6db'], e: ['#fff0c4', '#ffb56a'], w: ['#ff8c6a', '#cf5a48', 'dots'], b: ['#ffd45c', '#ffffff'], ball: ['#ff5f5f', '#ffffff'], m: 'beach' },
    { g: ['#eab065', '#e4a659'], l: ['#fbe0a4', '#f7d794'], e: ['#c9743a', '#fff0cf'], w: ['#d98a4c', '#a65a2c', 'brick'], b: ['#7cc4a0', '#fff2cf'], ball: ['#b9824a', '#8a5a2e'], m: 'forest' },
    { g: ['#2a2f5e', '#272b57'], l: ['#4b5188', '#454b80'], e: ['#ffcf4a', '#3a3f70'], w: ['#5b63b0', '#33397c', 'neon'], b: ['#ff9a3c', '#fff6dc'], ball: ['#39c9c0', '#f6f7ff'], m: 'town' },
    { g: ['#1b1440', '#1d1646'], l: ['#4a3d94', '#44378b'], e: ['#8ff0ff', '#5b6ff0'], w: ['#b9b7e6', '#7d79bd', 'rivet'], b: ['#ff7ac0', '#ffffff'], ball: ['#ffa24d', '#e4632f'], m: 'snow' }];
  const hash = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  /* ---- pictures that are used again and again are drawn once. One unit = half the width of the thing */
  const bank = {}; let PX = 96;
  const stamp = (X, key, x, y, r, f, a, m) => { let q = bank[key]; m = m || 1.5; if (!q) { q = bank[key] = document.createElement('canvas'); q.width = q.height = Math.ceil(PX * m * 2); const c = q.getContext('2d'); c.translate(q.width / 2, q.height / 2); c.scale(PX, PX); c.lineCap = c.lineJoin = 'round'; f(c); } const s = r * m; if (a) { X.save(); X.translate(x, y); X.rotate(a); X.drawImage(q, -s, -s, s * 2, s * 2); X.restore(); } else X.drawImage(q, x - s, y - s, s * 2, s * 2); };
  const E = (c, x, y, a, b, col, r) => { c.fillStyle = col; el(c, x, y, a, b === undefined ? a : b, r); c.fill(); }, line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }, star = (c, x, y, r, n, k, col, a) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const q = (a || 0) - PI / 2 + i * PI / n, s = i % 2 ? r * k : r; c.lineTo(x + cos(q) * s, y + sin(q) * s); } c.closePath(); c.fill(); }, shade = 'rgba(40, 20, 70, .20)';
  /* round things that stand in the way, two for each place */
  const ROCK = [
    [c => { E(c, .06, .10, 1, 1, shade); E(c, 0, 0, 1, 1, '#9b6a3c'); E(c, 0, -.04, .84, .84, '#e5bd84'); for (const r of [.62, .40, .19]) { c.strokeStyle = '#c89558'; c.lineWidth = .06; el(c, .02, -.03, r, r * .96); c.stroke(); } line(c, [[.02, -.03], [.5, -.42]], .06, '#c89558'); E(c, -.86, .3, .26, .22, '#6cc04f'); E(c, -.70, .52, .2, .18, '#57a93f'); }, c => { E(c, .06, .10, 1, .96, shade); E(c, 0, .02, 1, .94, '#8c97a6'); E(c, -.12, -.14, .78, .68, '#aab4c1'); E(c, -.32, -.36, .3, .2, '#c8d0da', -.5); E(c, .5, .42, .34, .24, '#6cc04f', -.5); E(c, .3, .62, .2, .13, '#57a93f'); }],
    [c => { E(c, .06, .10, 1, 1, shade); E(c, 0, 0, 1, 1, '#ff5f86'); c.strokeStyle = '#fff'; c.lineWidth = .17; c.beginPath(); for (let i = 0; i < 62; i++) { const a = i * .21, r = i / 62 * .9; c.lineTo(cos(a) * r, sin(a) * r); } c.stroke(); E(c, -.4, -.5, .24, .13, 'rgba(255,255,255,.55)', -.7); }, c => { E(c, .06, .10, 1, 1, shade); E(c, 0, 0, 1, 1, '#d99a55'); c.fillStyle = '#ff9ac4'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * T2, r = .84 + .07 * sin(a * 7); c.lineTo(cos(a) * r, sin(a) * r); } c.fill(); E(c, 0, .02, .32, .32, '#d99a55'); E(c, 0, .05, .25, .25, '#fff3e2'); for (let i = 0; i < 12; i++) { const a = i * 2.1 + .3, r = .5 + .12 * sin(i * 3); c.save(); c.translate(cos(a) * r, sin(a) * r); c.rotate(i * 1.7); c.fillStyle = ['#fff', '#ffe04f', '#6fd3ff', '#9b6cf0'][i % 4]; rr(c, -.09, -.03, .18, .06, .03); c.fill(); c.restore(); } }],
    [c => { E(c, .06, .10, .9, .9, shade); star(c, 0, 0, 1.12, 15, .62, '#5b3a86'); star(c, 0, 0, .86, 15, .66, '#7a52ae', .2); E(c, -.10, -.12, .40, .38, '#9a75cc'); E(c, -.2, -.22, .13, .10, '#c9b0ea'); }, c => { E(c, .06, .10, 1, .95, shade); c.fillStyle = '#ffb3a0'; c.beginPath(); c.moveTo(-.2, .92); c.lineTo(.2, .92); c.bezierCurveTo(1.35, .2, .9, -.98, 0, -.98); c.bezierCurveTo(-.9, -.98, -1.35, .2, -.2, .92); c.fill(); for (const a of [-.72, -.36, 0, .36, .72]) line(c, [[a * .22, .8], [a * 1.05, -.72 + abs(a) * .55]], .07, '#e57f70'); E(c, -.34, -.48, .18, .26, 'rgba(255,255,255,.4)', .4); }],
    [c => { E(c, .06, .10, 1, 1, shade); E(c, 0, 0, .98, .98, '#3f9a58'); for (let i = 0; i < 9; i++) { const a = i / 9 * T2; c.save(); c.rotate(a); E(c, 0, -.52, .17, .44, '#5cbb70'); c.restore(); } for (let i = 0; i < 18; i++) { const a = i / 18 * T2 + .1; line(c, [[cos(a) * .74, sin(a) * .74], [cos(a) * .98, sin(a) * .98]], .045, '#fff6da'); } E(c, 0, 0, .24, .24, '#ff7aa8'); star(c, 0, 0, .3, 6, .55, '#ff9cc0'); E(c, 0, 0, .1, .1, '#ffe27a'); }, c => { E(c, .06, .12, 1, .92, shade); E(c, 0, .04, 1, .9, '#b9673a'); E(c, -.06, -.12, .82, .66, '#d6854f'); E(c, -.2, -.3, .5, .32, '#eba36c'); line(c, [[-.6, .3], [-.1, .44], [.4, .30]], .06, '#9a5029'); }],
    [c => { c.fillStyle = shade; rr(c, -.82, -.72, 1.76, 1.76, .24); c.fill(); c.fillStyle = '#3b3b52'; rr(c, -.88, -.88, 1.76, 1.76, .24); c.fill(); E(c, 0, 0, .70, .70, '#ff7a2f'); E(c, 0, 0, .52, .52, '#fff6e6'); E(c, 0, 0, .36, .36, '#ff7a2f'); E(c, 0, 0, .15, .15, '#ffd0a6'); E(c, -.3, -.36, .16, .09, 'rgba(255,255,255,.6)', -.7); }, c => { E(c, .06, .10, 1, 1, shade); E(c, 0, 0, 1, 1, '#20202e'); for (let i = 0; i < 16; i++) { const a = i / 16 * T2; line(c, [[cos(a) * .86, sin(a) * .86], [cos(a + .08) * .99, sin(a + .08) * .99]], .07, '#454560'); } E(c, 0, 0, .56, .56, '#454560'); E(c, 0, 0, .46, .46, '#5b63b0'); E(c, 0, 0, .15, .15, '#cfd4ff'); }],
    [c => { E(c, .06, .10, 1, .98, shade); E(c, 0, 0, 1, .97, '#8a7fc0'); E(c, -.12, -.14, .80, .74, '#a69cd8'); for (const [x, y, r] of [[-.36, -.30, .24], [.38, -.12, .18], [-.02, .42, .26], [.5, .5, .12], [-.6, .3, .13]]) { E(c, x, y, r, r * .92, '#756aac'); E(c, x + .03, y + .05, r * .74, r * .66, '#8e83c6'); } }, c => { E(c, .06, .10, .84, .84, shade); E(c, 0, 0, .8, .8, '#ffb347'); c.save(); el(c, 0, 0, .8, .8); c.clip(); E(c, 0, -.34, .9, .13, '#ffd08a'); E(c, 0, .12, .9, .15, '#f2902b'); E(c, 0, .52, .9, .12, '#ffd08a'); c.restore(); c.strokeStyle = '#8ff0ff'; c.lineWidth = .13; c.beginPath(); c.ellipse(0, .05, 1.16, .34, -.38, -.35, PI + .35); c.stroke(); }]];
  /* what grows beside the lane, three for each place */
  const SIDE = [
    [c => { E(c, .1, .16, .95, .9, shade); for (const [x, y, r] of [[-.36, .16, .58], [.38, .14, .56], [0, -.32, .62], [0, .3, .5]]) E(c, x, y, r, r, '#3f9f49'); for (const [x, y, r] of [[-.34, .02, .40], [.30, -.04, .38], [-.02, -.42, .40]]) E(c, x, y, r, r, '#5fbd58'); for (const [x, y] of [[-.4, .3], [.36, .22], [.02, -.2], [-.1, .46]]) E(c, x, y, .10, .10, '#ff5b4c'); }, c => { for (const [x, y, q] of [[-.4, .2, '#fff'], [.35, -.1, '#ffd84a'], [.02, .5, '#ff9ac0']]) { for (let i = 0; i < 5; i++) E(c, x + cos(i * 1.257) * .17, y + sin(i * 1.257) * .17, .12, .12, q); E(c, x, y, .10, .10, q === '#ffd84a' ? '#fff' : '#ffb52e'); } line(c, [[-.7, -.35], [-.62, -.55]], .07, '#5faf4a'); line(c, [[-.58, -.35], [-.6, -.6]], .07, '#5faf4a'); }, c => { E(c, .08, .12, .78, .66, shade); for (const [x, y, r] of [[-.34, .1, .42], [.34, .1, .42], [0, -.14, .5]]) E(c, x, y, r, r * .9, '#57ae4c'); E(c, -.08, -.26, .26, .17, '#7fcb68'); }],
    [c => { line(c, [[0, .1], [0, 1.1]], .15, '#fff'); E(c, .06, -.24, .72, .72, shade); E(c, 0, -.32, .72, .72, '#7ad3f7'); c.strokeStyle = '#fff'; c.lineWidth = .13; c.beginPath(); for (let i = 0; i < 52; i++) { const a = i * .22, r = i / 52 * .64; c.lineTo(cos(a) * r, -.32 + sin(a) * r); } c.stroke(); }, c => { c.fillStyle = '#c9743f'; c.beginPath(); c.moveTo(-.56, .1); c.lineTo(.56, .1); c.lineTo(.4, .86); c.lineTo(-.4, .86); c.closePath(); c.fill(); for (const x of [-.26, 0, .26]) line(c, [[x * 1.15, .22], [x, .78]], .05, '#e59a62'); E(c, 0, 0, .68, .36, '#fff6ee'); E(c, 0, -.26, .48, .30, '#fff6ee'); E(c, 0, -.50, .26, .20, '#fff6ee'); E(c, 0, -.74, .16, .16, '#ff4a5f'); }, c => { E(c, .05, .1, .6, .56, shade); c.fillStyle = '#ffd84f'; c.beginPath(); c.moveTo(-.6, .46); c.quadraticCurveTo(-.52, -.62, 0, -.62); c.quadraticCurveTo(.52, -.62, .6, .46); c.quadraticCurveTo(0, .66, -.6, .46); c.fill(); E(c, -.2, -.22, .11, .22, 'rgba(255,255,255,.6)', .3); }],
    [c => { for (const [x, w] of [[-.42, .5], [0, 0], [.42, -.5]]) { c.strokeStyle = x ? '#2fb58a' : '#3fcf9c'; c.lineWidth = .24; c.beginPath(); c.moveTo(x, .95); c.bezierCurveTo(x - .35 + w * .2, .3, x + .4, -.1, x + w * .3, -.85 - (x ? 0 : .15)); c.stroke(); } }, c => { c.strokeStyle = '#ff7f8f'; c.lineWidth = .22; for (const p of [[[0, .95], [0, -.8]], [[0, .4], [-.55, -.1], [-.55, -.6]], [[0, .15], [.5, -.3], [.52, -.75]]]) line(c, p, .22, '#ff7f8f'); for (const [x, y] of [[0, -.84], [-.55, -.62], [.52, -.78]]) E(c, x, y, .15, .15, '#ffb0b8'); }, c => { star(c, 0, 0, .74, 5, .52, '#ffb347'); star(c, 0, 0, .5, 5, .5, '#ffcf7d'); for (const r of [.2, .34]) E(c, r, -r * .4, .05, .05, '#e58a2a'); E(c, .82, -.72, .13, .13, 'rgba(255,255,255,.5)'); E(c, .62, -1, .08, .08, 'rgba(255,255,255,.5)'); }],
    [c => { E(c, .1, .98, .5, .14, shade); line(c, [[0, .92], [0, -.7]], .44, '#3f9a58'); line(c, [[0, .25], [-.56, .25], [-.56, -.2]], .28, '#3f9a58'); line(c, [[0, .02], [.54, .02], [.54, -.5]], .28, '#3f9a58'); for (const y of [-.6, -.25, .1, .45, .8]) line(c, [[-.08, y], [-.08, y + .14]], .05, '#bfe8b0'); E(c, 0, -.94, .14, .12, '#ff7aa8'); }, c => { E(c, .06, .14, .84, .5, shade); E(c, 0, .06, .84, .5, '#c7763f'); E(c, -.14, -.1, .54, .32, '#e09a62'); }, c => { for (let i = 0; i < 7; i++) { c.save(); c.translate(0, .4); c.rotate(-1.2 + i * .4); E(c, 0, -.44, .10, .48, i % 2 ? '#8aa94f' : '#a5c264'); c.restore(); } }],
    [c => { c.fillStyle = shade; rr(c, -.72, -.68, 1.6, 1.8, .1); c.fill(); c.fillStyle = '#3c4488'; rr(c, -.8, -.84, 1.6, 1.8, .1); c.fill(); c.fillStyle = '#4a53a2'; rr(c, -.68, -.72, 1.36, 1.56, .06); c.fill(); for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { c.fillStyle = (x * 7 + y * 5) % 4 ? '#ffd873' : '#343b78'; rr(c, -.52 + x * .38, -.58 + y * .36, .26, .22, .04); c.fill(); } }, c => { c.fillStyle = shade; rr(c, -.5, -.9, 1.16, 2, .1); c.fill(); c.fillStyle = '#6a4a9c'; rr(c, -.58, -1.02, 1.16, 2, .1); c.fill(); for (let y = 0; y < 5; y++) for (let x = 0; x < 2; x++) { c.fillStyle = (x + y * 3) % 4 ? '#8ff0ff' : '#523a80'; rr(c, -.38 + x * .44, -.84 + y * .36, .30, .20, .04); c.fill(); } }, c => { line(c, [[0, .95], [0, -.5]], .11, '#8289c8'); E(c, 0, -.62, .62, .62, 'rgba(255, 220, 120, .22)'); E(c, 0, -.62, .27, .27, '#ffe9a6'); }],
    [c => { star(c, -.4, .3, .22, 4, .34, '#fff3b8'); star(c, .5, -.42, .32, 4, .34, '#ffffff'); E(c, .1, .7, .05, .05, '#fff'); E(c, -.5, -.6, .06, .06, '#b9c4ff'); }, c => { E(c, 0, 0, .66, .66, '#ff8fb8'); c.save(); el(c, 0, 0, .66, .66); c.clip(); E(c, .18, .18, .72, .72, '#e76f9d'); E(c, -.22, -.26, .16, .13, '#ffc3d9'); E(c, .16, -.02, .12, .10, '#ffc3d9'); c.restore(); c.strokeStyle = '#ffe08a'; c.lineWidth = .11; c.beginPath(); c.ellipse(0, .02, 1.02, .28, -.3, -.4, PI + .4); c.stroke(); }, c => { E(c, 0, 0, .46, .46, '#6fd6c4'); c.save(); el(c, 0, 0, .46, .46); c.clip(); E(c, .14, .14, .48, .48, '#4bb3a6'); c.restore(); E(c, .8, -.66, .05, .05, '#fff'); E(c, -.76, .7, .06, .06, '#ffe9a6'); }]];
  /* ---- the scene */
  class FlatScene {
    constructor(o) { Object.assign(this, { mode: 'endless', flat: 1, world: 'flat', level: 1, speed: 1, wake: 1, ph: 'intro', t: -2.5, paused: false, P: [], fl: [], shake: 0, sq: 0, endT: 0, turn: 0, M: FA.roll(FA.eye(), .02, 1.5), run: 0, zk: 0, tl: 0, num: 9, flash: 0 }, o); }
    async load() {
      const s = St.s, q = s.flat; this.kind = s.animal; this.coat = St.coat(this.kind); this.look = q.look; this.speed = q.sp; this.best0 = q.best[q.sp] || 0; this.me = { kind: this.kind }; this.g = new TT.Flat({ seed: 1 + Math.floor(R() * 1e6), speed: q.sp }); this.sub = T('fsp' + q.sp) + ' · ' + T(this.look === 'roll' ? 'fRoll' : 'fRun');
      this.cv = h('canvas'); this.X = this.cv.getContext('2d', { alpha: false });
      this.el = h('div#flat', this.cv, h('div.fhud', h('div.htop', h('button.ib.hp', { 'aria-label': T('pause'), html: I.pause, tap: () => this.pause() }), h('div.hmid', h('div.dist', this.dE = h('b', '0'), h('span', ' m')), this.bE = h('div.htime', this.best0 ? T('fBest', this.best0) : '')), this.hE = h('div.hearts', [0, 1, 2].map(() => h('span', { html: I.heart })))), this.msg = h('div.hmsg'), this.hint = h('div.hhint'), this.cnt = h('div.count'), this.ons = h('div.fons'), h('div.fbot', h('div.fspd', this.vE = h('b', '0'), h('small', 'km/h')), h('div.fstar', h('i', { html: I.star }), h('u', this.sE = h('b')))))); UI.$('#ui').prepend(this.el);
      this.fit(); this.draw(); In.clear(); In.on = true; if (In.mode === 'tilt') In.level(); G.awake(true); const S = TT.Snd; if (S) { S.cast([this.kind]); S.music(Z[0].m, { fade: .8 }); } requestAnimationFrame(() => this.el.classList.add('on')); this.tell(T(In.usesKeys() ? 'fTipK' : In.mode === 'touch' ? 'fTipT' : 'fTip'), In.usesKeys() ? null : I.tilt); this.said = 0;
    }
    fit() { const W = this.W = innerWidth, H = this.H = G.cv.clientHeight || innerHeight, d = this.d = min(2, window.devicePixelRatio || 1); this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d); if (PX !== 48 * d) { PX = 48 * d; for (const k in bank) delete bank[k]; } this.wide = W > H; if (!this.paused && this.ph !== 'run') this.draw(); }
    say(t, c, ms) { const e = h('div.say' + (c ? '.' + c : ''), h('span', t)); while (this.msg.children.length > 1) this.msg.firstChild.remove(); this.msg.append(e); setTimeout(() => e.remove(), ms || 1300); }
    tell(t, html) { this.hint.replaceChildren(h('div.tip', html ? h('span.ti', { html }) : null, h('b', t))); this.hint.classList.add('on'); } untell() { this.hint.classList.remove('on'); }
    frame(dt) {
      if (this.paused) return; const g = this.g, S = TT.Snd; this.t += dt; this.zk = damp(this.zk, clamp((g.v - 5) / 8, 0, 1), 1.2, dt);
      if (this.ph === 'intro') { const n = Math.ceil(-this.t / .7); if (n !== this.num && n <= 3) { this.num = n; this.cnt.replaceChildren(h('b' + (n > 0 ? '' : '.go'), n > 0 ? String(n) : T('go'))); if (S) S.play(n > 0 ? 'count' : 'go'); if (n === 0) setTimeout(() => this.cnt.replaceChildren(), 800); } if (this.t >= 0) { this.ph = 'run'; In.clear(); if (In.mode === 'tilt') In.level(); if (n > 0 || this.num) { this.num = 0; this.cnt.replaceChildren(h('b.go', T('go'))); if (S) S.play('go'); setTimeout(() => this.cnt.replaceChildren(), 800); } } g.inp.steer = 0; this.run += dt * 6; g.p.x = damp(g.p.x, In.steer * 1.2, 5, dt); }
      else if (this.ph === 'run') { g.inp.steer = In.steer; if (In.take('jump')) g.inp.jump = 1; if (this.bot) this.bot.run(g, dt); const n = max(1, Math.ceil(dt * 60 - .01)); for (let i = 0; i < n && !g.dead; i++) { const k = dt / n; g.step(k); for (const e of g.ev) this.happen(e); g.ev.length = 0; } this.move(dt); }
      else { this.endT += dt; if (this.endT > 1.5 && !this.shown) { this.shown = 1; this.results(); } }
      this.parts(dt); this.draw(); this.hud(); if (S && this.ph === 'run') { S.loop('pumpkin', this.look === 'roll' && !(g.p.h > .05) ? clamp(.12 + g.v / 60, 0, .34) : 0, .8 + g.v / 22); S.loop('wind', clamp((g.v - 8) / 12, 0, .8), .8 + g.v / 24); S.mood(clamp(.35 + g.s / 1200, 0, 1)); }
    }
    /* turning of the ball, steps of the runner, dust */
    move(dt) {
      const g = this.g, p = g.p, v = g.v; this.tl = damp(this.tl, clamp(p.vx / 9, -1, 1), 9, dt); this.M = FA.roll(this.M, p.vx * dt * 1.3, v * dt * (p.h > .05 ? .5 : 1) * lerp(1.25, .85, clamp((v - 5) / 8, 0, 1))); const a = this.run; this.run += dt * (6 + v * 1.25); this.sq = damp(this.sq, 0, 9, dt); this.dust = (this.dust || 0) + dt * v; if (this.dust > .8 && !(p.h > .05)) { this.dust = 0; const z = Z[g.zone % 6]; if (g.on.star > 0) this.puff(p.x, g.s - .3, 2, ['#ffe04f', '#ff8fb8', '#8ff0ff'], 2.4, .09, 1); else this.puff(p.x + (R() - .5) * .3, g.s - .42, 1, [dk(z.l[1], .16), '#ffffff'], .7, .09); } if (this.look === 'run' && !(p.h > .05) && Math.floor(a / PI) !== Math.floor(this.run / PI) && TT.Snd) TT.Snd.step('grass', .5, 0, .6);
    }
    puff(x, s, n, C, v, r, st) { for (let i = 0; i < n && this.P.length < 150; i++) { const a = R() * T2, q = v * (.4 + R() * .6); this.P.push({ x, s, vx: cos(a) * q, vs: sin(a) * q, t: 0, l: .35 + R() * .4, r: r * (.7 + R() * .8), c: C[i % C.length], k: st ? 1 : 0, a: R() * 6 }); } }
    parts(dt) { const L = this.P; let w = 0; for (const q of L) { q.t += dt; if (q.t > q.l) continue; q.x += q.vx * dt; q.s += q.vs * dt; q.vx *= 1 - 2.4 * dt; q.vs *= 1 - 2.4 * dt; q.a += dt * 5; L[w++] = q; } L.length = w; const M = this.fl; w = 0; for (const q of M) { q.t += dt; if (q.t < .8) M[w++] = q; } M.length = w; this.shake = max(0, this.shake - dt * 2.6); this.flash = max(0, this.flash - dt * 2.5); }
    happen(e) {
      const g = this.g, S = TT.Snd, z = Z[(e.z === undefined ? g.zone : e.z) % 6], snd = (n, o) => { if (S) S.play(n, o || {}); }, voice = w => { if (S) S.voice(this.kind, w, {}); }, add = (t, x, s, c) => { if (this.fl.length < 8) this.fl.push({ t: 0, x, s, w: t, c }); };
      switch (e.t) {
        case 'hop': snd('jump'); this.sq = .22; this.hops = (this.hops || 0) + 1; if (R() < .3) voice('jump'); this.puff(e.x, g.s - .3, 5, ['#ffffff', z.l[1]], 1.6, .10); break; case 'land': snd('land', { v: .55 }); this.sq = -.24; this.puff(e.x, g.s - .2, 6, ['#ffffff', z.l[1]], 1.9, .11); break;
        case 'bump': snd('bump', { v: .6 }); this.shake = max(this.shake, .22); TT.buzz(10); this.puff(e.x + Math.sign(e.x) * .4, g.s, 4, [z.e[0], '#ffffff'], 1.8, .08); break;
        case 'snack': snd('snack', { p: min(12, e.n - 1) }); this.puff(e.x, e.s, 3, ['#fff3b8', '#ffffff'], 2.2, .09, 1); if (e.m > 1) add('+2', e.x, e.s, '#ffd84a'); if (e.n % 10 === 0) this.say(T('mCombo', e.n), 'gold'); break;
        case 'up': snd(e.k === 'heart' ? 'hearton' : 'item'); TT.buzz(16); this.say(T({ shield: 'fShield', magnet: 'fMagnet', slow: 'fSlow', tiny: 'fTiny', x2: 'fX2', heart: 'fHeart' }[e.k]), 'mint'); this.puff(e.x, e.s, 12, [FA.UPC[e.k], '#ffffff'], 3.4, .11, 1); if (e.k === 'heart') this.hearts(); this.bon(); break; case 'off': this.bon(); if (e.k === 'star') this.sayS = 0; break;
        case 'pad': snd('pad'); TT.buzz(14); this.puff(e.x, g.s - .3, 8, ['#ffb52e', '#fff3b8'], 3, .10); break; case 'near': snd('near'); TT.Tasks.add('near'); TT.buzz(8); this.say(T('fNear'), 'mint', 800); break;
        case 'star': snd('grown'); voice('win'); TT.buzz([30, 30, 60]); this.flash = 1; this.say(T('fStar'), 'gold', 1700); this.bon(); this.puff(g.p.x, g.s, 22, ['#ffe04f', '#ff8fb8', '#8ff0ff', '#ffffff'], 5.5, .14, 1); break;
        case 'smash': snd('smash'); TT.buzz(18); this.shake = max(this.shake, .3); this.puff(clamp(e.x, g.p.x - 1.2, g.p.x + 1.2), e.s, 16, [z.w[0], z.w[1], '#ffffff', z.ball[0]], 6, .16); break;
        case 'pop': snd('shield'); TT.buzz(30); this.say(T('mShield'), 'blue'); this.puff(g.p.x, g.s, 14, ['#8fd4ff', '#ffffff'], 4.5, .12); this.bon(); break;
        case 'hit': case 'fall': snd(e.t === 'fall' ? 'splash' : 'crash'); voice('hurt'); TT.buzz([50, 30, 50]); this.shake = 1; this.flash = -.7; this.hurt = this.t; this.hearts(); this.puff(e.x, g.s + .3, 14, [z.w[0], '#ffffff', '#ffd84a'], 4.6, .14, e.t === 'hit' ? 1 : 0); this.bon(); break;
        case 'zone': { snd('turnup'); const n = Z[e.n % 6]; this.say(T('fz' + e.n % 6), 'gold', 1700); if (S) S.music(n.m, { fade: .8 }); break; }
        case 'over': this.ph = 'over'; In.on = false; this.untell(); if (S) { S.play('finish'); S.loop('pumpkin', 0); S.loop('wind', 0); S.music('result', { fade: .8 }); } TT.buzz([60, 40, 120]); this.el.classList.add('done'); break;
      }
    }
    hearts() { [...this.hE.children].forEach((e, i) => e.classList.toggle('off', i >= this.g.hearts)); }
    bon() { const g = this.g, L = Object.keys(FA.UPC).filter(k => g.on[k] > 0); this.ons.replaceChildren(...L.map(k => { const c = h('canvas', { width: 80, height: 80 }), x = c.getContext('2d'); x.translate(40, 40); FA.up(x, k, 68); return h('span', c, k === 'shield' ? null : h('i', { style: { 'animation-duration': g.on[k] + 's' } })); })); }
    hud() {
      const g = this.g, d = Math.floor(g.s); if (d !== this.dd) { this.dd = d; this.dE.textContent = d; if (this.best0 && d > this.best0 && !this.rec) { this.rec = 1; this.bE.textContent = T('fNew'); this.bE.classList.add('new'); if (TT.Snd) TT.Snd.play('record'); this.say(T('fNew'), 'gold', 1500); } } const v = this.ph === 'intro' ? 0 : Math.round(g.v * 6); if (v !== this.vv && (this.hf = (this.hf || 0) + 1) % 3 === 0) { this.vv = v; this.vE.textContent = v; } const b = g.on.star > 0 ? g.on.star / F.STAR : g.star / F.NEED, q = Math.round(b * 100); if (q !== this.bb) { this.bb = q; this.sE.style.transform = 'scaleX(' + b.toFixed(2) + ')'; this.sE.parentNode.parentNode.classList.toggle('on', g.on.star > 0); }
      if (this.ph === 'run') { if (!this.said && g.s > 13) { this.said = 1; this.untell(); } const lo = this.said < 3 && (St.s.sks.fj || 0) < 4 && g.L.find(q => (q.k === 'log' || q.k === 'pit' && q.hw > 2) && q.s - g.s > 1 && q.s - g.s < 9); if (lo && this.said === 1) { this.said = 2; St.s.sks.fj = (St.s.sks.fj || 0) + 1; this.tell(T(In.usesKeys() ? 'fTipK' : 'fTip2'), In.usesKeys() ? null : I.tap); this.hn = g.s; } if (this.said === 2 && g.s > this.hn + 11) { this.said = 1; this.untell(); } }
    }
    /* ---- the picture */
    draw() {
      const X = this.X, W = this.W, H = this.H, d = this.d, g = this.g, p = g.p, por = !this.wide, u = this.u = por ? min(W / lerp(7.3, 8.7, this.zk), H / lerp(10.5, 12.5, this.zk)) : H / lerp(10, 12, this.zk), yc = H * (por ? .80 : .81), cx = W / 2, S = g.s, t = this.t, sx = this.shake ? sin(t * 71) * this.shake * 6 : 0, sy = this.shake ? cos(t * 57) * this.shake * 6 : 0;
      X.setTransform(d, 0, 0, d, 0, 0); X.fillStyle = Z[g.zone % 6].g[0]; X.fillRect(0, 0, W, H); X.translate(cx + sx, yc + sy); X.rotate(-this.tl * .018); X.lineCap = X.lineJoin = 'round'; const y = s => -(s - S) * u, s0 = S - (H - yc) / u - 1, s1 = S + yc / u + 1, half = W / 2 / u + .8;
      /* the ground, place by place */
      for (let z = Math.floor(s0 / F.ZONE); z <= Math.floor(s1 / F.ZONE); z++) {
        const q = Z[((z % 6) + 6) % 6], k = ((z % 6) + 6) % 6, a = max(s0, z * F.ZONE), b = min(s1, (z + 1) * F.ZONE); X.save(); X.beginPath(); X.rect(-half * u, y(b), half * 2 * u, y(a) - y(b)); X.clip(); X.fillStyle = q.g[0]; X.fillRect(-half * u, y(b), half * 2 * u, y(a) - y(b)); X.fillStyle = q.g[1]; for (let i = Math.floor(a / 2.4); i * 2.4 < b; i++) if (i % 2) X.fillRect(-half * u, y(i * 2.4 + 2.4), half * 2 * u, 2.4 * u);
        /* the lane with its shade */
        X.fillStyle = 'rgba(30, 15, 60, .16)'; X.fillRect((-LW - .24) * u, y(b), (LW * 2 + .66) * u, y(a) - y(b)); X.fillStyle = q.l[0]; X.fillRect(-LW * u, y(b), LW * 2 * u, y(a) - y(b)); X.fillStyle = q.l[1]; for (let i = Math.floor(a / 1.6); i * 1.6 < b; i++) if (i % 2) X.fillRect(-LW * u, y(i * 1.6 + 1.6), LW * 2 * u, 1.6 * u);
        if (k === 4 || k === 5) { X.fillStyle = k === 4 ? 'rgba(255, 220, 130, .55)' : 'rgba(150, 240, 255, .30)'; for (let i = Math.floor(a / 2.4); i * 2.4 < b; i++) for (const x of [-1.1, 1.1]) X.fillRect((x - .05) * u, y(i * 2.4 + 1.2), .10 * u, 1.2 * u); }
        for (let i = Math.floor(a / .8); i * .8 < b; i++) { X.fillStyle = q.e[abs(i) % 2]; for (const x of [-LW - .22, LW]) X.fillRect(x * u, y(i * .8 + .8) - .4, .22 * u, .8 * u + .8); }
        /* beside it */
        for (let i = Math.floor(a / 2.1) - 1; i * 2.1 < b + 1; i++) for (const sd of [-1, 1]) for (let c = 0; LW + .75 + c * 2.1 < half + .6; c++) { const n = i * 13 + c * 71 + (sd > 0 ? 7 : 0) + z * 3, r = hash(n), w = Math.floor(hash(n + .5) * 3); if (r < .12) continue; const R2 = (w === 1 && k !== 4 && k !== 1 ? .50 : .66) * (.85 + hash(n + .2) * .4); stamp(X, 's' + k + w, sd * (LW + .92 + c * 2.1 + (hash(n + .7) - .5) * .5) * u, y(i * 2.1 + hash(n + .9) * .9), R2 * u, SIDE[k][w]); }
        /* where a place begins: a band of squares */
        if (z > 0) { const w = .5 * u; for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) { X.fillStyle = (i + r) % 2 ? '#ffffff' : '#34263f'; X.fillRect(-LW * u + i * LW * 2 * u / 14, y(z * F.ZONE) - (r + 1) * w * .8, LW * 2 * u / 14 + .5, w * .8); } } X.restore();
      }
      /* lines of speed */
      const fast = clamp((g.v - 8.5) / 7, 0, 1) * (this.ph === 'run' ? 1 : 0); if (fast > .02) { X.strokeStyle = 'rgba(255, 255, 255, ' + (.42 * fast).toFixed(2) + ')'; X.lineWidth = max(1.5, .045 * u); X.beginPath(); for (let i = 0; i < 9; i++) { const c = 22, q = ((hash(i) * c - S * 1.35) % c + c) % c, x = (hash(i + 40) * 2 - 1) * (LW - .1), yy = -(q - 5) * u; X.moveTo(x * u, yy); X.lineTo(x * u, yy + (1 + g.v * .10) * u); } X.stroke(); }
      const V = { X, u, y, t: g.t, tt: t, g }, L = g.L; for (const q of L) if ((q.k === 'belt' || q.k === 'pad' || q.k === 'pit') && q.s - q.hl < s1) this.thing(V, q); for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (q.gone || q.k === 'belt' || q.k === 'pad' || q.k === 'pit' || q.s - 3 > s1 || q.s < s0 - 2) continue; if (q.k !== 'arm' && q.s < S - .1) continue; this.thing(V, q); }
      this.hero(V); for (const q of L) if (!q.gone && !['belt', 'pad', 'pit', 'arm'].includes(q.k) && q.s < S - .1 && q.s > s0 - 2) this.thing(V, q);
      for (const q of this.P) { const k = 1 - q.t / q.l, r = q.r * u * (.5 + .5 * k); X.globalAlpha = min(1, k * 1.6); if (q.k) star(X, q.x * u, y(q.s), r * 1.5, 4, .42, q.c, q.a); else E(X, q.x * u, y(q.s), r, r, q.c); } X.globalAlpha = 1;
      if (this.fl.length) { X.textAlign = 'center'; X.font = '400 ' + Math.round(.62 * u) + 'px TTSpeed, sans-serif'; X.lineWidth = .14 * u; X.strokeStyle = '#3a2618'; for (const q of this.fl) { X.globalAlpha = 1 - q.t / .8; const yy = y(q.s) - q.t * u * 1.2 - g.v * 0; X.strokeText(q.w, q.x * u, yy); X.fillStyle = q.c; X.fillText(q.w, q.x * u, yy); } X.globalAlpha = 1; }
      X.setTransform(d, 0, 0, d, 0, 0); if (this.flash) { X.fillStyle = this.flash > 0 ? 'rgba(255, 246, 200, ' + this.flash * .6 + ')' : 'rgba(255, 60, 40, ' + -this.flash * .4 + ')'; X.fillRect(0, 0, W, H); if (this.flash < 0) this.flash = min(0, this.flash + .05); }
    }
    hero(V) {
      const { X, u, g } = V, p = g.p, z = g.size / F.R, r = .53 * z * u, x = p.x * u, lift = p.h * .55 * u, sc = 1 + p.h * .30, dead = this.ph === 'over', a = clamp(this.endT * 3, 0, 1); if (g.on.magnet > 0) { X.strokeStyle = 'rgba(255, 90, 90, .55)'; X.lineWidth = .06 * u; for (const k of [0, .5]) { const q = (this.t * 1.1 + k) % 1; X.globalAlpha = q; el(X, x, 0, (2.1 - q * 1.5) * u, (2.1 - q * 1.5) * u); X.stroke(); } X.globalAlpha = 1; }
      E(X, x + .10 * u + lift * .3, .16 * u + lift * .25, r * (1 - p.h * .2), r * .92 * (1 - p.h * .2), 'rgba(40, 20, 70, .26)'); if (g.on.star > 0) { const C = ['#ff6a8a', '#ffb52e', '#ffe04f', '#7be08a', '#6fc8ff']; C.forEach((c, i) => { const w = (i - 2) * r * .42; X.globalAlpha = .8; X.fillStyle = c; rr(X, x + w - r * .22, r * .1, r * .44, (2.2 + sin(this.t * 18 + i) * .25) * r, r * .2); X.fill(); }); X.globalAlpha = 1; star(X, x, -lift, r * (1.62 + .1 * sin(this.t * 16)), 12, .74, 'rgba(255, 236, 130, .75)', this.t * 2.5); }
      X.save(); X.translate(x, -lift); if (dead) X.rotate(sin(this.endT * 9) * .16 * (1 - a * .5)); X.rotate(this.look === 'roll' ? 0 : this.tl * .42); X.scale(sc * (1 - this.sq * .5), sc * (1 + this.sq)); const blink = p.safe > 0 && Math.floor(p.safe * 10) % 2 && !dead; if (blink) X.globalAlpha = .45; const hurt = this.hurt !== undefined && this.t - this.hurt < .16;
      if (this.look === 'roll') FA.ball(X, this.kind, this.coat, r, dead ? FA.roll(FA.eye(), 0, .15) : this.ph === 'intro' ? FA.roll(FA.eye(), sin(this.t * 3) * .12, .12 + sin(this.t * 6) * .05) : this.M, { hurt }); else FA.runner(X, this.kind, this.coat, r * 1.26, this.ph === 'intro' || dead ? 0 : this.run, { air: p.h > .1, look: this.tl, hurt: dead || hurt }); X.restore(); X.globalAlpha = 1;
      if (dead) for (let i = 0; i < 3; i++) { const q = this.t * 4 + i * 2.1; star(X, x + cos(q) * r * 1.25, -r * 1.05 + sin(q) * r * .32, r * .26, 5, .48, '#ffd84a', q); } if (g.on.shield > 0) { X.fillStyle = 'rgba(120, 205, 255, .24)'; X.strokeStyle = 'rgba(255, 255, 255, .9)'; X.lineWidth = .06 * u; el(X, x, -lift, r * 1.5, r * 1.5); X.fill(); X.stroke(); E(X, x - r * .7, -lift - r * .85, r * .30, r * .16, 'rgba(255,255,255,.8)', -.7); }
    }
    thing(V, q) {
      const { X, u, y, g } = V, t = V.t, o = g.pose(q, t, this.o || (this.o = {})), x = o.x * u, yy = y(o.s), z = Z[q.z || 0], sh = .12 * u, slab = (x0, y0, w, hh, top, side, r) => { X.fillStyle = 'rgba(40, 20, 70, .20)'; rr(X, x0 + sh * .8, y0 + sh * 1.6, w, hh, r); X.fill(); X.fillStyle = side; rr(X, x0, y0, w, hh + sh * 1.1, r); X.fill(); X.fillStyle = top; rr(X, x0, y0, w, hh, r); X.fill(); }, chev = (cx, cy, s, w, col, dn) => { X.strokeStyle = col; X.lineWidth = w; X.beginPath(); X.moveTo(cx - s, cy + s * .5 * (dn || 1)); X.lineTo(cx, cy - s * .5 * (dn || 1)); X.lineTo(cx + s, cy + s * .5 * (dn || 1)); X.stroke(); };
      const hopc = (cx, cy) => { chev(cx, cy, .24 * u, .20 * u, '#ffffff'); chev(cx, cy, .24 * u, .10 * u, '#ff6b4a'); };
      switch (q.k) {
        case 'snack': { const b = 1 + .08 * sin(t * 5 + q.id); E(X, x + .05 * u, yy + .12 * u, .26 * u, .22 * u, 'rgba(40, 20, 70, .18)'); const n = FA.SNACK[this.kind]; stamp(X, 'n' + n, x, yy, .42 * u * b, c => FA.snack(c, n, 2), 0, 1.2); break; }
        case 'up': { const b = 1 + .07 * sin(t * 6); E(X, x, yy, .72 * u * b, .72 * u * b, 'rgba(255, 255, 255, .35)'); stamp(X, 'u' + q.u, x, yy - .05 * u, .50 * u * b, c => FA.up(c, q.u, 1.8), 0, 1.2); break; }
        case 'rock': stamp(X, 'r' + (q.z || 0) + q.id % 2, x, yy, q.hw * u, ROCK[q.z || 0][q.id % 2], 0, 1.5); break;
        case 'low': { const w = q.hw * u; slab(x - w, yy - w * .7, w * 2, w * 1.4, z.b[0], dk(z.b[0], .3), .16 * u); chev(x, yy - .05 * u, .2 * u, .09 * u, z.b[1]); break; }
        case 'log': { const w = LW * u, hh = q.hl * u; slab(-w, yy - hh, w * 2, hh * 2, z.b[0], dk(z.b[0], .3), hh * .8); X.save(); rr(X, -w, yy - hh, w * 2, hh * 2, hh * .8); X.clip(); X.fillStyle = z.b[1]; for (let i = -1; i < 12; i++) { const a = -w + i * w / 5; X.beginPath(); X.moveTo(a, yy + hh); X.lineTo(a + hh * 1.1, yy + hh); X.lineTo(a + hh * 2.4, yy - hh); X.lineTo(a + hh * 1.3, yy - hh); X.fill(); } X.restore(); const j = abs(sin(t * 5)) * .16 * u; for (const c of [-1.65, 0, 1.65]) hopc(c * u, yy + .72 * u - j); break; }
        case 'wall': { const w = q.hw * u, hh = q.hl * u, r = z.w[2] === 'leaf' ? hh * .9 : .10 * u; slab(x - w, yy - hh, w * 2, hh * 2, z.w[0], z.w[1], r); X.save(); rr(X, x - w, yy - hh, w * 2, hh * 2, r); X.clip(); const n = Math.ceil(q.hw * 2 / .42), P = z.w[2]; for (let i = 0; i < n; i++) { const a = x - w + (i + .5) * .42 * u; if (P === 'leaf') { E(X, a, yy - hh * .35, .24 * u, .20 * u, lt(z.w[0], .22)); if (i % 3 === 1) { E(X, a, yy, .085 * u, .085 * u, i % 2 ? '#ffffff' : '#ff9ac0'); E(X, a, yy, .035 * u, .035 * u, '#ffd84a'); } } else if (P === 'stripe') { X.fillStyle = '#fff'; X.beginPath(); X.moveTo(a - .2 * u, yy + hh); X.lineTo(a, yy + hh); X.lineTo(a + .2 * u, yy - hh); X.lineTo(a, yy - hh); X.fill(); } else if (P === 'dots') E(X, a, yy + (i % 2 ? -1 : 1) * hh * .35, .11 * u, .11 * u, lt(z.w[0], .4)); else if (P === 'brick') { X.fillStyle = z.w[1]; X.globalAlpha = .55; X.fillRect(a, yy - hh, .045 * u, hh); X.fillRect(a + .21 * u, yy, .045 * u, hh); X.globalAlpha = 1; } else if (P === 'rivet') { E(X, a, yy, .06 * u, .06 * u, z.w[1]); } } if (P === 'brick') { X.fillStyle = 'rgba(166, 90, 44, .55)'; X.fillRect(x - w, yy - .02 * u, w * 2, .045 * u); } if (P === 'neon') { X.fillStyle = '#ffe36b'; rr(X, x - w + .12 * u, yy - .06 * u, w * 2 - .24 * u, .12 * u, .06 * u); X.fill(); } X.fillStyle = 'rgba(255,255,255,.28)'; X.fillRect(x - w, yy - hh, w * 2, .07 * u); X.restore(); break; }
        case 'slider': { const w = o.hw * u, hh = q.hl * u; X.fillStyle = 'rgba(40, 20, 70, .22)'; rr(X, -LW * u + .15 * u, yy - .07 * u, LW * 2 * u - .3 * u, .14 * u, .07 * u); X.fill(); slab(x - w, yy - hh, w * 2, hh * 2, '#ff6b4a', '#b93a26', .18 * u); X.fillStyle = '#fff6e2'; rr(X, x - w + .12 * u, yy - hh + .11 * u, w * 2 - .24 * u, hh * 2 - .22 * u, .1 * u); X.fill(); const dr = cos(t * q.w + q.ph) * q.w > 0 ? 1 : -1; X.strokeStyle = '#ff6b4a'; X.lineWidth = .10 * u; for (const c of [-.28, 0, .28]) { X.beginPath(); X.moveTo(x + (c - .08 * dr) * u, yy - .14 * u); X.lineTo(x + (c + .08 * dr) * u, yy); X.lineTo(x + (c - .08 * dr) * u, yy + .14 * u); X.stroke(); } break; }
        case 'arm': { const w = q.hw * u, hh = q.hl * u, bar = c => { X.save(); X.translate(x, yy); if (c) X.translate(sh, sh * 1.6); X.rotate(-o.a); X.fillStyle = c ? 'rgba(40, 20, 70, .20)' : '#ffd23f'; rr(X, -w, -hh, w * 2, hh * 2, hh); X.fill(); if (!c) { rr(X, -w, -hh, w * 2, hh * 2, hh); X.clip(); X.fillStyle = '#3a2f45'; for (let i = -6; i < 7; i++) { const a = i * .66 * u; X.beginPath(); X.moveTo(a, hh); X.lineTo(a + .28 * u, hh); X.lineTo(a + .5 * u, -hh); X.lineTo(a + .22 * u, -hh); X.fill(); } } X.restore(); }; bar(1); bar(0); E(X, x, yy, .36 * u, .36 * u, '#3a2f45'); E(X, x, yy - .03 * u, .26 * u, .26 * u, '#ff6b4a'); E(X, x - .08 * u, yy - .12 * u, .08 * u, .05 * u, '#ffc3b4', -.6); break; }
        case 'ball': { const r = q.hw * u, a = (q.roll || 0) * .8; E(X, x + sh, yy + sh * 1.5, r, r, 'rgba(40, 20, 70, .22)'); E(X, x, yy, r, r, z.ball[0]); X.save(); el(X, x, yy, r, r); X.clip(); X.fillStyle = z.ball[1]; for (let i = 0; i < 4; i++) { const e = ((a + i * PI / 2) % T2 + T2) % T2; if (cos(e) < 0) continue; const c = -sin(e) * r; el(X, x, yy + c, r * cos(c / r * 1.2), r * .24 * cos(e)); X.fill(); } X.fillStyle = 'rgba(60, 20, 80, .16)'; X.beginPath(); X.arc(x, yy, r * 1.05, 0, T2); X.arc(x - r * .2, yy - r * .22, r, 0, T2, true); X.fill(); E(X, x - r * .4, yy - r * .5, r * .28, r * .15, 'rgba(255,255,255,.5)', -.7); X.restore(); if (q.s - g.s > 5) { X.fillStyle = '#ff4a3a'; X.globalAlpha = .5 + .5 * sin(t * 14); chev(x, yy + r + .34 * u, .18 * u, .10 * u, '#ff4a3a', -1); X.globalAlpha = 1; } break; }
        case 'pit': { const w = q.hw * u, hh = q.hl * u, sp = q.z === 5; X.fillStyle = dk(z.l[1], .30); rr(X, x - w, yy - hh, w * 2, hh * 2, .24 * u); X.fill(); X.save(); rr(X, x - w + .07 * u, yy - hh + .09 * u, w * 2 - .14 * u, hh * 2 - .14 * u, .2 * u); X.clip(); X.fillStyle = sp ? '#0c0826' : '#3b2350'; X.fillRect(x - w, yy - hh, w * 2, hh * 2); X.fillStyle = sp ? '#241a5a' : '#563573'; X.fillRect(x - w, yy - hh, w * 2, .26 * u); X.restore(); if (q.hw > 2) { const j = abs(sin(t * 5)) * .16 * u; for (const c of [-1.65, 0, 1.65]) hopc(c * u, yy + hh + .5 * u - j); } break; }
        case 'gate': { const w = q.hw * u, soon = !o.on && o.u > .82; if (o.on || soon) { const k = o.on ? 1 : .5 + .5 * sin(t * 40); X.globalAlpha = o.on ? .35 : .22 * k; X.fillStyle = '#ff3f6a'; rr(X, x - w, yy - .24 * u, w * 2, .48 * u, .2 * u); X.fill(); X.globalAlpha = o.on ? 1 : .5 * k; X.strokeStyle = '#ff3f6a'; X.lineWidth = .17 * u; const zz = c => { X.beginPath(); for (let i = 0; i <= 8; i++) X.lineTo(x - w + w * 2 * i / 8, yy + (i % 8 ? sin(i * 7 + Math.floor(t * 22) * 2.3) * c : 0)); X.stroke(); }; zz(.10 * u); X.strokeStyle = '#ffe3ea'; X.lineWidth = .07 * u; zz(.10 * u); X.globalAlpha = 1; } else { X.setLineDash([.1 * u, .22 * u]); X.strokeStyle = 'rgba(255, 63, 106, .45)'; X.lineWidth = .06 * u; X.beginPath(); X.moveTo(x - w, yy); X.lineTo(x + w, yy); X.stroke(); X.setLineDash([]); } for (const c of [-1, 1]) { E(X, x + c * w + sh * .6, yy + sh, .24 * u, .24 * u, 'rgba(40,20,70,.2)'); E(X, x + c * w, yy, .24 * u, .24 * u, '#46395c'); E(X, x + c * w, yy - .02 * u, .13 * u, .13 * u, o.on ? '#ff3f6a' : soon ? '#ffb52e' : '#6ee08a'); } break; }
        case 'jaws': { const gp = o.gap / 2, hh = q.hl * u; for (const c of [-1, 1]) { const e = q.x + c * gp, far = c * LW, w = abs(far - e) * u; if (w < 2) continue; const x0 = min(e, far) * u; slab(x0, yy - hh, w, hh * 2, '#a9b4c9', '#6d7894', .06 * u); X.fillStyle = '#ffd23f'; X.fillRect(c > 0 ? x0 : x0 + w - .22 * u, yy - hh, .22 * u, hh * 2); X.fillStyle = '#3a2f45'; for (let i = 0; i < 2; i++) X.fillRect(c > 0 ? x0 : x0 + w - .22 * u, yy - hh + (i * .34 + .08) * u, .22 * u, .15 * u); X.fillStyle = 'rgba(255,255,255,.35)'; X.fillRect(x0, yy - hh, w, .07 * u); X.strokeStyle = '#6d7894'; X.lineWidth = .08 * u; for (let k = .5; k * u < w - .3 * u; k += .5) { const a = c > 0 ? x0 + w - k * u : x0 + k * u; X.beginPath(); X.moveTo(a, yy - hh * .5); X.lineTo(a, yy + hh * .5); X.stroke(); } } break; }
        case 'belt': { const w = LW * u, y0 = y(q.s + q.hl), hh = q.hl * 2 * u; X.fillStyle = 'rgba(70, 60, 110, .34)'; X.fillRect(-w, y0, w * 2, hh); X.save(); X.beginPath(); X.rect(-w, y0, w * 2, hh); X.clip(); X.strokeStyle = 'rgba(255, 255, 255, .75)'; X.lineWidth = .11 * u; const f = (t * 1.5 % 1) * q.dir; for (let j = 0; j < 4; j++) for (let i = -5; i <= 5; i++) { const a = (i + f) * 1 * u, b = y0 + (j + .5) * hh / 4; X.beginPath(); X.moveTo(a - .14 * q.dir * u, b - .22 * u); X.lineTo(a + .10 * q.dir * u, b); X.lineTo(a - .14 * q.dir * u, b + .22 * u); X.stroke(); } X.restore(); break; }
        case 'pad': { const w = q.hw * u, hh = q.hl * u; X.fillStyle = '#ff9a2e'; rr(X, x - w, yy - hh, w * 2, hh * 2, .22 * u); X.fill(); X.fillStyle = '#ffc04a'; rr(X, x - w + .09 * u, yy - hh + .09 * u, w * 2 - .18 * u, hh * 2 - .18 * u, .16 * u); X.fill(); for (let i = 0; i < 3; i++) { X.globalAlpha = .35 + .65 * max(0, sin(t * 9 - i * 1.3 + 2)); chev(x, yy + (.4 - i * .4) * u, .36 * u, .14 * u, '#fffbe8'); } X.globalAlpha = 1; break; }
      }
    }
    /* ---- the end, and the short menu */
    results() {
      const g = this.g, s = St.s, q = s.flat, K = this.kind, o = { mode: 'endless', dist: Math.floor(g.s), old: q.best[q.sp] || 0, snacks: g.snacks, bonus: Math.floor(g.s / 40), friends: [], facts: [[T('topV'), Math.round(g.top * 6) + ' km/h']] }; if (o.dist > o.old) { q.best[q.sp] = o.dist; o.record = o.old > 0; } s.snacks += o.snacks + o.bonus; const b0 = St.bond(K); s.bond[K] = (s.bond[K] || 0) + 1 + min(3, Math.floor(g.s / 500)); const b1 = St.bond(K); if (b1 > b0) { o.bond = b1; for (let i = b0 + 1; i <= b1; i++) s.snacks += { 2: 80, 5: 300 }[i] || 0; } TT.Tasks.add('snack', g.snacks); TT.Tasks.add('kinds', K); o.tasks = TT.Tasks.pay(); St.save(); this.el.classList.add('end'); this.box = TT.showResults(this, o);
    }
    pause() { if (this.paused || this.ph === 'over') return; this.paused = true; In.on = false; const S = TT.Snd; if (S) { S.loop('wind', 0); S.loop('pumpkin', 0); S.pause(true); } const go = f => () => { UI.shut(e); f(); }, un = () => { this.paused = false; if (S) S.pause(false); }, e = TT.pauseSheet(this, { resume: go(() => this.resume()), again: go(() => { un(); TT.restart(this); }), quit: go(() => { un(); TT.toLobby(); }) }); }
    resume() { if (!this.paused) return; const S = TT.Snd; if (S) S.pause(false); let n = 3; const tick = () => { if (this.gone) return; if (n > 0) { this.cnt.replaceChildren(h('b', String(n))); if (S) S.play('count', { v: .6 }); n--; setTimeout(tick, 420); } else { this.cnt.replaceChildren(); this.paused = false; In.clear(); In.on = true; if (In.mode === 'tilt') In.level(); G.last = performance.now(); } }; tick(); }
    leave() { this.gone = 1; In.on = false; this.wake = 0; G.awake(false); if (this.box) this.box.remove(); const S = TT.Snd; if (S) for (const n of ['wind', 'pumpkin']) S.loop(n, 0); this.el.remove(); }
  }
  TT.FlatScene = FlatScene; TT.FLATZ = Z; TT.FLATSIDE = SIDE;
  TT.playFlat = async () => { if (TT.starting) return; if (!await TT.ready({ mode: 'flat' })) return; TT.starting = 1; try { const old = G.scene; UI.stack.slice().forEach(e => UI.shut(e)); await G.behind(async () => { if (old && !old.gone) old.leave(); G.scene = null; const S = new FlatScene(); await S.load(); G.scene = S; }, T('loadW')); } finally { TT.starting = 0; } };
  /* ---- the page before it: who, how, how fast */
  TT.flatSheet = () => {
    const s = St.s, q = s.flat, cv = h('canvas.fprev'), X = cv.getContext('2d'); let kind = s.animal, dead = 0, M = FA.roll(FA.eye(), 0, .1), t = 0, last = performance.now(), W = 0, H = 0; const d = min(2, window.devicePixelRatio || 1), best = h('p.sm'), line = () => { best.textContent = q.best[q.sp] ? T('fBest', q.best[q.sp]) : T('flatD'); };
    const draw = now => { if (dead) return; requestAnimationFrame(draw); const dt = min(.05, (now - last) / 1000); last = now; t += dt; const w = cv.clientWidth, hh = cv.clientHeight; if (!w) return; if (w !== W || hh !== H) { W = w; H = hh; cv.width = w * d; cv.height = hh * d; } const u = hh / 2.3, x = sin(t * 1.1) * min(1.6, w / u / 2 - 1.2), vx = cos(t * 1.1) * 1.8; X.setTransform(d, 0, 0, d, 0, 0); const z = Z[0]; X.fillStyle = z.g[0]; X.fillRect(0, 0, w, hh); const lw = min(3.3 * u, w / 2 - 26); X.translate(w / 2, hh / 2); X.fillStyle = z.l[0]; X.fillRect(-lw, -hh / 2, lw * 2, hh); X.fillStyle = z.l[1]; const f = t * 3.4 % 3.2; for (let i = -2; i < 3; i++) X.fillRect(-lw, (i * 3.2 + f - 1.6) * u * .5, lw * 2, .8 * u); const f2 = t * 1.7 * u; for (let i = -2; i < 12; i++) { X.fillStyle = z.e[i & 1]; const y = -hh / 2 + i * .4 * u + f2 % (.8 * u) - .8 * u; X.fillRect(-lw - 9, y, 9, .4 * u + 1); X.fillRect(lw, y, 9, .4 * u + 1); } E(X, x * u + 5, 8, .62 * u, .56 * u, 'rgba(40,20,70,.24)'); X.save(); X.translate(x * u, 0); if (q.look === 'roll') { M = FA.roll(M, vx * dt * 1.2, 3.1 * dt); FA.ball(X, kind, St.coat(kind), .62 * u, M); } else { X.rotate(vx * .12); FA.runner(X, kind, St.coat(kind), .60 * u, t * 11, { look: vx * .4 }); } X.restore(); }; requestAnimationFrame(draw);
    const faces = h('div.faces', TT.KINDLIST.filter(k => St.has(k)).map(k => { const b = h('button', { 'aria-label': T.nick(k), 'aria-pressed': String(k === kind), tap: () => { kind = s.animal = k; St.save(); faces.querySelectorAll('button').forEach(e => e.setAttribute('aria-pressed', String(e === b))); if (G.scene && G.scene.cur && G.scene.pick) { G.scene.refresh(); G.scene.pick(k); } if (TT.Snd) TT.Snd.voice(k, 'hello', { v: .7 }); } }, UI.face(k, St.coat(k))); return b; })); line();
    UI.sheet({ cls: 'flatv', title: T('flat'), onshut: () => { dead = 1; }, body: [cv, faces, h('div.lvl', h('small', T('fLook')), UI.seg([['roll', T('fRoll')], ['run', T('fRun')]], q.look, v => { q.look = v; St.save(); }), h('small', T('fSpeed')), UI.seg([0, 1, 2].map(i => [i, T('fsp' + i)]), q.sp, v => { q.sp = v; St.save(); line(); })), best, h('button.btn.go.stick', { tap: () => TT.playFlat() }, h('b', T('play')))] }); const on = faces.querySelector('[aria-pressed=true]'); if (on) requestAnimationFrame(() => { faces.scrollLeft = on.offsetLeft - faces.clientWidth / 2 + 24; });
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.scene && G.scene.flat) G.scene.pause(); });
  addEventListener('keydown', e => { if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && G.scene && G.scene.flat && !UI.stack.length && !G.scene.paused) G.scene.pause(); });
})();
/* ==== src/app/70-net.js ==== */
/* Running with friends. One phone keeps the room (the host), up to five others come in with a code or a link.
   Every phone works out its own animal and tells the others; the host also runs the computer runners and passes everything on.
   Whoever is hit decides about it: nothing is ever taken away from a player because of somebody else's slow line. */
(function () {
  'use strict';
  const { clamp } = TT, T = TT.T, St = TT.Store, UI = TT.UI, G = TT.G, MAX = 6, PRE = 'yejutl-v5-', LEAD = 5.6, POINTS = [10, 7, 5, 3, 2, 1], now = () => performance.now(), Q = new URLSearchParams(location.search);
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const rid = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let o = ''; for (let i = 0; i < n; i++) o += a[Math.floor(Math.random() * a.length)]; return o; };
  let token = rd('mh_token', null); if (!token) { token = rid(16); wr('mh_token', token); } if (Q.get('tk')) token = Q.get('tk');
  const ICE = [{ urls: 'stun:stun.miwifi.com:3478' }, { urls: 'stun:stun.qq.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }];
  const opts = () => { const o = { config: { iceServers: ICE, iceCandidatePoolSize: 4 }, debug: 0 }, ph = Q.get('ph'); if (ph) { const [a, b] = ph.split(':'); Object.assign(o, { host: a, port: +b || 9000, path: '/', secure: false, config: { iceServers: [] } }); } return o; };
  const LAG = +Q.get('lag') || 0;                       // tests: everything goes out this many ms late
  const N = TT.Net = { on: 0, host: 0, dead: 1, room: null, seat: -1, peer: null, link: null, fast: null, links: [], off: 0, rtt: 0, race: null, max: MAX };
  N.name = v => { if (v !== undefined) wr('mh_name', String(v).trim().slice(0, 10)); return String(rd('mh_name', '') || '').slice(0, 10); };
  N.time = () => now() + N.off;                         // the host's clock
  const post = (c, m) => { if (!c || !c.open) return; if (LAG) setTimeout(() => { try { c.send(m); } catch (e) {} }, LAG); else try { c.send(m); } catch (e) {} };
  /* to everybody else: a guest tells the host, the host tells the guests */
  const tell = (m, not) => { if (N.host) { for (const l of N.links) if (l.c !== not && l.seat >= 0) post(l.c, m); } else post(N.link, m); };
  /* what comes from another phone is only believed after a look at it */
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), clean = m => { const kind = own(TT.ANIMALS, m.kind) ? m.kind : 'pig', wear = {}; for (const p of ['hat', 'neck', 'face', 'back']) { const w = m.wear && m.wear[p]; if (typeof w === 'string' && own(TT.WEAR, w) && TT.WEAR[w][0] === p && TT.wearFor(kind, w)) wear[p] = w; } return { trail: typeof m.trail === 'string' && own(TT.TRAILS, m.trail) ? m.trail : '', name: String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 10) || TT.T.nick(kind), kind, coat: 'abc'.includes(m.coat) && String(m.coat).length === 1 ? m.coat : 'a', wear }; };
  /* how the race is run: level, speed, way to win, switches */
  const RULES = ['', 'out', 'crown', 'snack'], how = m => { const sw = {}; for (const k of TT.SWITCHES) if (m.sw && typeof m.sw === 'object' && own(m.sw, k) && m.sw[k]) sw[k] = 1; return { level: clamp(m.level | 0, 0, 4), speed: clamp(m.speed === undefined ? 1 : m.speed | 0, 0, 3), rule: RULES.includes(m.rule) ? m.rule : '', sw }; };
  N.rules = RULES; N.mine = () => { const k = St.s.animal; return { name: N.name() || T.nick(k), kind: k, coat: St.coat(k), wear: Object.assign({}, St.wear(k)), trail: St.s.trail || '' }; };
  /* the library for the lines between phones comes only when somebody wants to run with friends */
  let lib = null; const need = () => window.Peer ? Promise.resolve() : lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = TT.Files.root + 'net.js?v=' + (TT.NETV || 0); s.onload = ok; s.onerror = () => { lib = null; no(new Error('net.js')); }; document.head.appendChild(s); }));
  const say = (k, bad) => { N.note = k; N.bad = !!bad; if (N.onsay) N.onsay(k, bad); }, fresh = () => { if (G.scene && G.scene.isRoom) G.scene.refresh(); }, hold = () => { try { if (window.KeepAlive) KeepAlive.hold(T('title') + ' · ' + N.room.code); } catch (e) {} };
  const reset = () => { const p = N.peer; N.dead = 1; if (p) setTimeout(() => { try { p.destroy(); } catch (e) {} }, 350); Object.assign(N, { on: 0, host: 0, room: null, seat: -1, peer: null, link: null, fast: null, links: [], off: 0, rtt: 0, race: null, gen: (N.gen || 0) + 1 }); clearInterval(N.beat); try { if (window.KeepAlive) KeepAlive.release(); } catch (e) {} if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
  N.leave = () => { if (!N.on) return; tell({ t: 'bye' }); reset(); };
  N.link2 = () => location.origin + location.pathname + '#' + N.room.code;
  /* ================= host ================= */
  const pub = () => { const r = N.room; return { code: r.code, track: r.track, level: r.level, speed: r.speed, rule: r.rule, sw: r.sw, fill: r.fill, n: r.n, st: r.st, p: r.p.map(p => p && { name: p.name, kind: p.kind, coat: p.coat, wear: p.wear, trail: p.trail, on: p.on, pts: p.pts }) }; };
  N.sync = () => { if (N.host) tell({ t: 'room', room: pub() }); fresh(); };
  N.set = o => { Object.assign(N.room, o); N.sync(); };
  /* somebody changed clothes or animal */
  N.redress = () => { const m = N.mine(); if (N.host) { Object.assign(N.room.p[0], m); N.sync(); } else { if (N.room && N.room.p[N.seat]) Object.assign(N.room.p[N.seat], m); post(N.link, Object.assign({ t: 'set' }, m)); fresh(); } };
  N.open = async () => {
    await need(); reset(); const gen = N.gen; N.on = N.host = 1; N.dead = 0; N.seat = 0; N.room = { code: rid(4), p: [Object.assign(N.mine(), { on: 1, pts: 0, tk: token })].concat(Array(MAX - 1).fill(null)), track: TT.nextTrack(), level: St.s.level, speed: St.s.speed, rule: '', sw: {}, fill: 1, n: 0, st: 'room' }; hold(); say('conn'); let tries = 0;
    await new Promise((ok, no) => {
      const open = () => {
        if (gen !== N.gen) return; const p = N.peer = new Peer(PRE + N.room.code, opts()); p.on('open', () => { say(''); ok(); fresh(); });
        p.on('connection', c => { if (c.metadata && c.metadata.fast) { const tk = String(c.metadata.tk), mine = () => { let l = N.links.find(q => q.fast === c); if (!l) { l = N.links.find(q => q.tk === tk && q.seat >= 0); if (l) l.fast = c; } return l; }; c.on('open', mine); c.on('data', m => { const l = mine(); if (l) hostHear(l, m); }); c.on('error', () => {}); return; } const l = { c, fast: null, seat: -1, tk: '', last: now() }; N.links.push(l); c.on('data', m => hostHear(l, m)); c.on('close', () => gone(l)); c.on('error', () => {}); });
        p.on('disconnected', () => setTimeout(() => { if (gen === N.gen && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 1500));
        p.on('error', e => { if (gen !== N.gen) return; if (e.type === 'unavailable-id' && ++tries < 6) { try { p.destroy(); } catch (x) {} N.room.code = rid(4); fresh(); open(); } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { say('noServer', 1); setTimeout(() => { if (gen !== N.gen) return; if (p.destroyed) open(); else if (p.disconnected) try { p.reconnect(); } catch (x) {} }, 3000); } });
      }; open(); setTimeout(ok, 6000);
    });
    N.beat = setInterval(() => { for (const l of N.links.slice()) if (l.seat >= 0 && now() - l.last > 11000) { try { l.c.close(); } catch (e) {} gone(l); } }, 2000);
  };
  const gone = l => { const i = N.links.indexOf(l); if (i < 0 || !N.host) return; N.links.splice(i, 1); const k = l.seat, p = k >= 0 && N.room.p[k]; if (!p || p.link !== l) return; p.on = 0; p.link = null; N.sync(); const f = N.race; if (f && f.sc) UI.note(T('left1', p.name)); setTimeout(() => { if (N.room && N.room.p[k] === p && !p.on) { if (f && f === N.race) f.adopt(k); if (!(N.race && N.race.running())) { N.room.p[k] = null; N.sync(); } else p.away = 1; } }, 5000); };
  function hostHear(l, m) {
    if (!m || typeof m !== 'object' || !N.host) return; l.last = now(); const r = N.room, p = l.seat >= 0 ? r.p[l.seat] : null;
    if (m.t === 'hello') {
      l.tk = String(m.tk || '').slice(0, 40); if (m.v !== PRE) { post(l.c, { t: 'old' }); return; } let k = r.p.findIndex(q => q && q.tk === l.tk && l.tk); if (k === 0) k = -1; const back = k > 0; if (!back) k = r.p.findIndex((q, i) => i && !q); if (k < 1) { post(l.c, { t: 'full' }); return; }
      const was = back ? r.p[k] : null; if (was && was.link && was.link !== l) { try { was.link.seat = -1; was.link.c.close(); } catch (e) {} } l.seat = k; r.p[k] = Object.assign(clean(m), { on: 1, pts: was ? was.pts : 0, tk: l.tk, link: l }); post(l.c, { t: 'welcome', seat: k, h: now(), room: pub() }); N.sync(); if (!was) { TT.snd('unlock'); if (G.scene && !G.scene.isRoom) UI.note(T('came', r.p[k].name)); } return;
    }
    if (!p) return; if (m.t === 'ping') { post(l.c, { t: 'pong', c: m.c, h: now() }); p.rtt = +m.rtt || 0; }
    else if (m.t === 'set') { Object.assign(p, clean(m)); N.sync(); }
    else if (m.t === 'bye') { l.last = 0; const k = l.seat; l.seat = -1; p.link = null; p.on = 0; const f = N.race; if (f) f.adopt(k); if (!(f && f.running())) r.p[k] = null; else p.away = 1; UI.note(T('left1', p.name)); N.sync(); }
    else if (N.race && m.n === N.race.n) { if (m.t === 'ready') N.race.isReady(l.seat); else if (m.t === 's') N.race.take(m, l.seat); else if (m.t === 'e') { if (N.race.hear(m, l.seat)) tell(m, l.c); } }
  }
  /* everybody off to the start */
  N.start = () => {
    const r = N.room; if (!N.host || (N.race && N.race.running())) return; r.p.forEach((p, i) => { if (p && i && (p.away || !p.on)) r.p[i] = null; }); const rnd = TT.rng(Math.floor(Math.random() * 1e9)), L = []; r.p.forEach((p, i) => { if (p) L.push({ seat: i, name: p.name, kind: p.kind, coat: p.coat, wear: p.wear, trail: p.trail }); }); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    if (r.fill) { const rest = TT.KINDLIST.filter(k => !L.some(q => q.kind === k)); while (L.length < MAX && rest.length) { const k = rest.splice(Math.floor(rnd() * rest.length), 1)[0]; L.push({ seat: -1, bot: 1, kind: k, coat: 'abc'[Math.floor(rnd() * 3)], wear: TT.botWear ? TT.botWear(Math.floor(rnd() * 1e5), k) || {} : {} }); } } L.forEach((q, i) => { q.g = i; });
    r.n++; r.st = 'race'; const go = { t: 'go', n: r.n, id: r.track, level: r.level, speed: r.speed, rule: r.rule, sw: r.sw, seed: Math.floor(rnd() * 1e6), list: L }; tell(go); N.sync(); begin(go);
  };
  /* the race is over for everybody: points, next track */
  N.over = f => { const r = N.room, L = f.ranking(); L.forEach((q, i) => { const p = q.seat >= 0 && r.p[q.seat]; if (p) p.pts += POINTS[i] || 0; }); r.p.forEach((p, i) => { if (p && i && (p.away || !p.on)) r.p[i] = null; }); r.st = 'room'; const A = TT.TRACKS.filter(t => TT.hasWorld(t.world)), i = A.findIndex(t => t.id === r.track); r.track = A[(i + 1) % A.length].id; tell({ t: 'end', n: f.n }); N.sync(); if (N.onend) N.onend(); };
  /* ================= guest ================= */
  N.join = code => new Promise(async (ok, no) => {
    try { await need(); } catch (e) { return no(new Error('loadErr')); } reset(); const gen = N.gen; N.on = 1; N.dead = 0; let ever = 0, fails = 0, last = now(), lost = 0; const quit = k => { if (gen !== N.gen) return; const was = N.race; reset(); no(new Error(k)); if (ever) hostLost(was, k); };
    const connect = () => {
      if (gen !== N.gen) return; say('conn'); let p = N.peer; if (!p || p.destroyed || p.disconnected) { if (p) try { p.destroy(); } catch (e) {} p = N.peer = new Peer(opts()); p.on('open', link); p.on('error', e => { if (gen !== N.gen || p !== N.peer) return; if (e.type === 'peer-unavailable') { if (!ever || ++lost > 6) quit(ever ? 'lost' : 'notFound'); else setTimeout(connect, 1500); } else if (++fails > 6) quit(ever ? 'lost' : 'noServer'); else { say('noServer', 1); try { p.destroy(); } catch (x) {} setTimeout(connect, 2000); } }); } else link();
    };
    const link = () => {
      if (gen !== N.gen) return; const c = N.link = N.peer.connect(PRE + code, { reliable: true, serialization: 'json' }), to = setTimeout(() => { if (c === N.link && !c.open && gen === N.gen) { if (++fails > 3) return quit(ever ? 'lost' : 'noWay'); connect(); } }, 9000);
      c.on('open', () => { clearTimeout(to); fails = 0; last = now(); post(c, Object.assign({ t: 'hello', v: PRE, tk: token }, N.mine())); try { if (N.fast) N.fast.close(); } catch (e) {} const f = N.fast = N.peer.connect(PRE + code, { reliable: false, serialization: 'json', metadata: { fast: 1, tk: token } }); f.on('data', m => { last = now(); hear(m); }); f.on('error', () => {}); });
      c.on('data', m => { last = now(); if (m && m.t === 'welcome') { ever = 1; lost = 0; say(''); hear(m); ok(); for (let i = 0; i < 5; i++) setTimeout(ping, i * 140); return; } if (m && (m.t === 'full' || m.t === 'old' || m.t === 'bye')) { quit(m.t === 'bye' ? 'hostGone' : m.t); return; } hear(m); }); c.on('close', () => { if (c === N.link && gen === N.gen) { say('again1', 1); setTimeout(connect, 700); } }); c.on('error', () => {});
    };
    const S = N.samp = [], ping = () => post(N.link, { t: 'ping', c: now(), rtt: Math.round(N.rtt) }); N.beat = setInterval(() => { ping(); if (ever && now() - last > 9000) { last = now(); try { N.peer.destroy(); } catch (e) {} connect(); } }, 1500); connect();
    /* the host's clock is read off the answers that came back fastest */
    N.pong = m => { const rtt = now() - m.c; if (!(rtt >= 0 && rtt < 4000)) return; S.push([rtt, m.h + rtt / 2 - now()]); if (S.length > 10) S.shift(); const b = S.slice().sort((x, y) => x[0] - y[0])[0]; N.rtt = b[0]; N.off = b[1]; };
  });
  function hear(m) {
    if (!m || typeof m !== 'object' || N.host) return; const f = N.race;
    if (m.t === 'welcome' || m.t === 'room') { const r = m.room; if (!r || !Array.isArray(r.p) || !TT.track(r.track)) return; r.p = r.p.slice(0, MAX).map(p => p && Object.assign(clean(p), { on: p.on ? 1 : 0, pts: +p.pts || 0 })); Object.assign(r, how(r)); r.code = String(r.code).slice(0, 8); const had = N.room; N.room = r; if (m.t === 'welcome') { N.seat = clamp(m.seat | 0, 1, MAX - 1); if (!had) N.off = m.h - now(); hold(); } fresh(); }
    else if (m.t === 'pong') N.pong(m); else if (m.t === 'go') { if (Array.isArray(m.list) && TT.track(m.id)) begin(m); } else if (m.t === 'end') { if (N.onend) N.onend(); }
    else if (f && m.n === f.n) { if (m.t === 't0') f.clock(+m.at); else if (m.t === 's') f.take(m, -1); else if (m.t === 'e') f.hear(m, -1); }
  }
  /* the host is gone: a race that is on goes on with computer runners, otherwise back to the lobby */
  const hostLost = (f, k) => { UI.note(T(k), 4200); const sc = G.scene; if (f) f.pass(); if (f && f.sc && G.scene === f.sc) { f.adoptAll(); f.sc.net = null; if (f.sc.box) TT.toLobby(); } else if (sc && (sc.isRoom || !sc.race)) TT.toLobby(); };
  /* ================= one race ================= */
  const begin = async go => { const list = go.list.slice(0, MAX).map((q, i) => Object.assign(clean(q), { g: i, seat: q.bot ? -1 : clamp(q.seat | 0, 0, MAX - 1), bot: q.bot ? 1 : 0, name: q.bot ? T.nick(clean(q).kind) : clean(q).name })), mine = list.find(q => q.seat === N.seat); if (!mine) return; const f = N.race = new Far(go, mine, list.filter(q => q !== mine)); while (TT.starting) await TT.wait(60); if (N.race !== f) return; if (G.scene) G.scene.net = null; TT.play({ mode: 'race', id: go.id, ...how(go), seed: go.seed | 0, list: f.list, mine, net: f }); };
  const SEND = new Set(['jump', 'land', 'ramp', 'trick', 'trickland', 'dash', 'start', 'hit', 'pop', 'wool', 'grown', 'splash', 'back', 'edge', 'snack', 'big', 'box', 'use', 'nap', 'knock', 'shoo', 'burst', 'smash', 'scrape', 'smashsoap', 'shotgone', 'mudhit', 'mud', 'water', 'ice', 'pad', 'flat', 'up', 'finish', 'scored', 'boom', 'shoved', 'caught', 'swapped', 'stung', 'beesoff', 'honeyed', 'skill', 'drop', 'steamed', 'scared', 'robbed', 'mirrored', 'pricked', 'safe', 'catland', 'pass', 'hop', 'rained', 'pelted', 'caughtdisc', 'tramp', 'cannon', 'hoop', 'belt', 'gust', 'floats', 'charged', 'drift', 'drifting', 'gate', 'overtake', 'chomp', 'out', 'crown', 'crownoff']), HOST = new Set(['out', 'crown', 'crownoff']), WHO = { by: 1, on: 1, to: 1, b: 1 };
  class Far {
    constructor(go, mine, list) { this.n = go.n; this.go = go; this.mine = mine; this.list = list; this.t0 = 0; this.raw = {}; this.by = {}; this.tk = 0; this.rdy = new Set(); this.at = now(); this.tags = []; this.gate1 = new Promise(ok => { this.pass = ok; }); }
    running() { return !this.ended && (this.sc ? G.scene === this.sc || !!TT.starting : now() - this.at < 45000); }
    time() { return (N.time() - this.t0) / 1000 - LEAD; }
    clock(at) { this.t0 = at; this.pass(); }
    isReady(seat) { this.rdy.add(seat); }
    /* who is who: the scene has its own player first, the list of the race has everybody in starting order */
    setup(sc) { this.sc = sc; sc.race.auth = !!N.host; const R = sc.race.R, P = R.map(r => [r.s, r.x]), L = [this.mine].concat(this.list); R.forEach((r, i) => { const q = L[i]; r.g = q.g; r.seat = q.seat; [r.s, r.x] = P[q.g]; r.ps = r.s; r.px = r.x; this.by[q.g] = r; const mine = q.bot ? N.host : q.seat === N.seat; r.pup = mine ? 0 : 1; r.trail = q.trail; if (!mine || !q.bot) r.bot = null; if (i && !q.bot) { const e = TT.h('div.ntag', q.name); e.r = r; this.tags.push(e); } }); }
    /* the curtain stays shut until all phones are ready; then all of them start the same clock */
    async gate(sc) { for (const e of this.tags) sc.hud.el.append(e); const p = UI.$('#iris p'); if (p) p.textContent = T('waitAll'); const f = UI.$('#iris'); if (N.host) { this.rdy.add(0); while (N.race === this && now() - this.at < 24000) { if (this.go.list.every(q => q.bot || this.rdy.has(q.seat) || !(N.room.p[q.seat] || {}).on)) break; if (f) f.classList.add('busy'); await TT.wait(60); } const at = now() + 420; tell({ t: 't0', n: this.n, at }); this.clock(at); } else { tell({ t: 'ready', n: this.n }); await Promise.race([this.gate1, TT.wait(40000)]); if (N.race !== this) { this.adoptAll(); sc.net = null; sc.race.t = -LEAD; return; } if (!this.t0) this.t0 = N.time(); } sc.race.t = Math.min(-LEAD, this.time()); }
    before(sc, dt) {
      const race = sc.race; this.tk += dt; if (this.tk >= .062) { this.tk = 0; const L = race.R.filter(r => !r.pup).map(r => TT.packRun(r, race.t)); if (N.host) { for (const l of N.links) if (l.seat >= 0) { const r = L.slice(); for (const g in this.raw) if (this.by[g].pup && this.by[g].seat !== l.seat) r.push(this.raw[g]); post(l.fast && l.fast.open ? l.fast : l.c, { t: 's', n: this.n, r }); } } else post(N.fast && N.fast.open ? N.fast : N.link, { t: 's', n: this.n, r: L }); }
      if (N.host && !this.ended) { this.ck = (this.ck || 0) + dt; if (this.ck > .4) { this.ck = 0; const H = race.R.filter(r => r.seat >= 0); if (H.length) { const M = H.slice().sort((a, b) => b.s - a.s); race.lead = M[(M.length - 1) >> 1]; } const F = H.filter(r => r.finish); for (const r of F) if (!r.doneT) r.doneT = race.t; const first = Math.min(...F.map(r => r.doneT)), all = F.length === H.length, last = Math.max(...F.map(r => r.doneT)), ends = race.rule === 'out' ? race.R.filter(r => !r.finish).length === 0 : all; if (H.length && (ends ? race.t > last + 1.2 : F.length && race.t > (race.rule === 'out' ? last + 45 : first + 32))) { this.ended = 1; N.over(this); } } } this.label(sc);
    }
    /* names over the heads of friends */
    label(sc) { const V = G.V; for (const e of this.tags) { const A = V.actors[e.r.id], p = A && A.vis ? V.where(A.wx, A.wy + 1.32 * (A.big || 1), A.wz) : null, on = p && p.on && p.d < 40 && sc.ph !== 'over'; if (on) { const k = clamp(1.25 - p.d / 45, .55, 1); e.style.transform = `translate(-50%,-100%) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${k.toFixed(2)})`; } if (e.on !== on) { e.on = on; e.classList.toggle('on', !!on); } } }
    /* where the others are */
    take(m, seat) { const sc = this.sc; if (!sc || !Array.isArray(m.r)) return; for (const a of m.r.slice(0, MAX)) { const r = Array.isArray(a) && this.by[a[0]]; if (!r || r === sc.me) continue; if (N.host) { if (r.seat !== seat) continue; if (!r.pup) { r.pup = 1; r.bot = null; r.net = null; } } if (r.pup && TT.readRun(sc.race, r, a) && N.host) this.raw[a[0]] = a; } }
    event(sc, e) { if (e.t === 'finish' && sc.box && sc.box.update) sc.box.update(sc.relist()); if (e.net || !SEND.has(e.t)) return; const R = sc.race.R, r = e.r >= 0 ? R[e.r] : null; if (e.t === 'scored') { if (!R[e.on] || R[e.on].pup) return; } else if (e.t === 'shotgone') { if (!e.hit) return; } else if (HOST.has(e.t)) { if (!N.host) return; } else if (!r || r.pup) return; const o = {}; for (const k in e) if (k !== 't' && k !== 'r' && k !== 'net') o[k] = WHO[k] ? (R[e[k]] ? R[e[k]].g : -1) : typeof e[k] === 'number' ? Math.round(e[k] * 1000) / 1000 : e[k]; tell({ t: 'e', n: this.n, k: e.t, g: r ? r.g : -1, at: Math.round(sc.race.t * 1000) / 1000, o }); }
    hear(m, seat) {
      const sc = this.sc; if (!sc || !SEND.has(m.k) || !m.o || typeof m.o !== 'object') return false; const r = this.by[m.g] || null, o = {}; for (const k in m.o) { const v = m.o[k]; if (k === 't' || k === 'r' || k === 'net') continue; if (WHO[k]) { const q = this.by[v]; o[k] = q ? q.id : -1; } else if (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && v.length < 16) o[k] = v; }
      if (HOST.has(m.k)) { if (N.host) return false; if (m.k !== 'crownoff' && !r) return false; if (m.k === 'crownoff' && !(Number.isFinite(o.s) && Number.isFinite(o.x))) return false; sc.race.hear(m.k, r, o, clamp(sc.race.t - (+m.at || 0), 0, .45)); return true; }
      if (N.host && m.k !== 'scored' && m.k !== 'shotgone' && (!r || r.seat !== seat)) return false; if (r === sc.me && m.k !== 'scored') return false; if (m.k !== 'shotgone' && !r) return false; if (m.k === 'use' && !TT.ITEMS.includes(o.k)) return false; if (m.k === 'skill' && !own(TT.SKILLS, o.k)) return false; if (m.k === 'drop' && !(['pad', 'puddle', 'icepatch', 'pea'].includes(o.k) && Number.isFinite(o.s) && Number.isFinite(o.x) && Number.isFinite(o.v))) return false; if (o.o !== undefined && !sc.race.T.things[o.o]) return false; if (m.k === 'scored' && !sc.race.R[o.on]) return false;
      sc.race.hear(m.k, r, o, clamp(sc.race.t - (+m.at || 0), 0, .45)); if (m.k === 'finish' && sc.box && sc.box.update) sc.box.update(sc.relist()); return true;
    }
    ranking() { return this.sc.relist().map(r => ({ seat: r.seat, r })); }
    adopt(seat) { const sc = this.sc; if (!sc) return; for (const r of sc.race.R) if (r.seat === seat && r.pup) { r.pup = 0; r.net = null; r.bot = new TT.Bot(sc.level, 77 + r.g); r.gone = 1; } }
    adoptAll() { const sc = this.sc; for (const r of sc.race.R) if (r.pup) { r.pup = 0; r.net = null; r.bot = new TT.Bot(sc.level, 77 + r.g); } for (const e of this.tags) e.remove(); this.tags = []; }
    left() { N.leave(); }
  }
  N.points = POINTS;
})();
/* ==== src/app/72-room.js ==== */
/* The room: everybody's animal stands side by side in front of the gate, with names over their heads. The host picks the track and starts. */
(function () {
  'use strict';
  const { clamp, lerp, damp, sstep } = TT, T = TT.T, St = TT.Store, In = TT.In, UI = TT.UI, G = TT.G, N = TT.Net, h = TT.h, I = TT.icon, PI = Math.PI, S0 = -6.6, WL = TT.WL;
  /* where they stand, like in a team photo: you in front, the others beside and behind. For 1 to 6 animals: [to the side, further back] */
  const SPOT = [[[0, 0]], [[-.52, 0], [.52, .06]], [[0, 0], [-.92, .75], [.92, .75]], [[-.52, 0], [.52, .06], [-1.06, 1.35], [1.06, 1.35]], [[0, 0], [-.98, .8], [.98, .8], [-.52, 2.1], [.52, 2.1]], [[0, 0], [-.98, .8], [.98, .8], [-.54, 2.1], [.54, 2.1], [0, 3.4]]];
  const SPOTW = [[[0, 0]], [[-.62, 0], [.62, .05]], [[0, 0], [-1.12, .3], [1.12, .3]], [[-.56, 0], [.56, .05], [-1.62, .5], [1.62, .5]], [[0, 0], [-1.14, .3], [1.14, .3], [-.60, 1.8], [.60, 1.8]], [[0, 0], [-1.14, .3], [1.14, .3], [-.62, 1.8], [.62, 1.8], [0, 3.1]]];
  const EYE = [[4.9, 1.35], [5.5, 1.4], [6.3, 1.6], [6.7, 1.95], [7.5, 2.4], [7.9, 2.65]], EYEW = [[4.8, 1.25], [5.2, 1.25], [6.0, 1.4], [6.9, 1.5], [6.6, 1.9], [6.8, 2.2]];
  class Room extends TT.Lobby {
    constructor() { super(); this.isRoom = 1; this.on = {}; this.busy = {}; this.tags = {}; }
    async load() {
      const V = G.V, k = St.s.animal, [A] = await Promise.all([G.world('farm'), TT.Files.animal(k, St.coat(k))]), L = A.W.light.sun; this.T = TT.stage('farm', Math.atan2(L[0], L[2]) + .85 - PI); V.world(A, this.T, {}); V.cast([]); this.R = []; V.me = 0; V.c.first = true; V.off[0] = V.off[1] = 0; In.on = false; this.ui(); await this.stand(); this.fit(); for (let i = 0; i < 2; i++) this.frame(1 / 60); if (TT.Snd) TT.Snd.music('lobby', { fade: 1 });
    }
    /* brings the animals on the stage in line with the list */
    async stand() {
      const r = N.room; if (!r) return; const seats = r.p.map((p, i) => i).filter(i => r.p[i]).sort((a, b) => (b === N.seat) - (a === N.seat) || a - b); this.order = seats; const jobs = [];
      for (const i in this.on) if (!r.p[i]) this.out(+i); for (const i of seats) { const p = r.p[i], key = p.kind + p.coat + JSON.stringify(p.wear || {}); if (this.on[i] && this.on[i].key === key) continue; if (this.busy[i] === key) continue; this.busy[i] = key; jobs.push(Promise.all([TT.Files.animal(p.kind, p.coat), TT.Files.wear(p.kind).catch(() => {})]).then(([an]) => { if (this.gone || this.busy[i] !== key) return; delete this.busy[i]; const had = this.on[i]; if (had) this.out(i, 1); const at = this.spot(i), run = !had && this.t > .5 && i !== N.seat, q = this.enter(an, 0); if (TT.dressUp) TT.dressUp(q.actor, p.kind, p.wear); q.seat = i; q.key = key; q.x = q.px = run ? (at[0] < 0 ? -5.5 : 5.5) : at[0]; q.s = q.ps = S0 + at[1]; q.walk = run ? 1 : 0; q.st8 = had ? 'happy' : 'stand'; q.t = 0; this.on[i] = q; if (run && TT.Snd) TT.Snd.play('swipe', { v: .5 }); }).catch(() => { delete this.busy[i]; })); }
      await Promise.all(jobs);
    }
    spot(i) { const O = this.order || [i], P = (G.V.asp < 1 ? SPOT : SPOTW)[clamp(O.length, 1, 6) - 1]; return P[Math.max(0, O.indexOf(i))] || P[0]; }
    out(i) { const q = this.on[i]; if (!q) return; G.V.part(q.actor); this.R.splice(this.R.indexOf(q), 1); delete this.on[i]; if (this.tags[i]) { this.tags[i].remove(); delete this.tags[i]; } }
    act(r, dt) {
      const at = this.spot(r.seat); if (r.walk) { r.ps = r.s; r.px = r.x; const q = r.show, dx = at[0] - r.x, v = clamp(Math.abs(dx) * 3, 1.2, 8), st = Math.sign(dx) * v * dt; r.x = Math.abs(st) >= Math.abs(dx) ? at[0] : r.x + st; q.turn = PI - Math.sign(dx) * PI / 2 * sstep(.15, 1.6, Math.abs(dx)); q.v = v / 11 * sstep(0, .4, Math.abs(dx) + .04); q.look = [0, 0]; if (r.x === at[0]) { r.walk = 0; r.st8 = 'happy'; r.t = .2; if (TT.Snd) TT.Snd.voice(r.kind, 'hello', { v: .8 }); } return; }
      super.act(r, dt); r.x = damp(r.x, at[0], 5, dt); r.s = damp(r.s, S0 + at[1], 5, dt); if (r.seat !== N.seat) r.show.turn = damp(r.show.turn, PI - at[0] * .10, 4, dt);
    }
    frame(dt) { super.frame(dt); if (this.gone || !N.room) return; const V = G.V; for (const q of this.R) { let e = this.tags[q.seat]; const p = N.room.p[q.seat]; if (!p) continue; if (!e) { e = this.tags[q.seat] = h('div.rtag', h('b'), h('i')); this.el.querySelector('.stage').append(e); } const tx = p.name, sc = p.pts ? T('pts', p.pts) : ''; if (e.t0 !== tx + sc + p.on) { e.t0 = tx + sc + p.on; e.children[0].textContent = tx; e.children[1].textContent = p.on ? sc : T('again1'); e.children[1].hidden = !sc && !!p.on; e.classList.toggle('me', q.seat === N.seat); e.classList.toggle('off', !p.on); } const A = q.actor, low = this.order.length > 2 && this.spot(q.seat)[1] < .5, w = V.where(A.wx, A.wy + (low ? -.06 : (TT.TALL[q.kind] || 1.16)), A.wz), b = this.box || (this.box = this.el.querySelector('.stage').getBoundingClientRect()); e.classList.toggle('low', low); e.style.transform = `translate(-50%,${low ? 0 : -100}%) translate(${(w.x - b.left).toFixed(1)}px,${(w.y - b.top).toFixed(1)}px) scale(${clamp(1.5 - w.d / 11, .74, 1).toFixed(2)})`; } }
    eye(c, dt) { const V = G.V, por = V.asp < 1, E = (por ? EYE : EYEW)[clamp((this.order || []).length, 1, 6) - 1], o = {}, T2 = this.T, sw = Math.sin(this.t * .23) * .08 + this.lx * .12; this.ed = this.ed === undefined ? E[0] : damp(this.ed, E[0], 3, dt); this.eh = this.eh === undefined ? E[1] : damp(this.eh, E[1], 3, dt); const d = Math.max(this.ed, por ? (this.need || 0) * this.ed / 4.9 : 0); T2.pos(S0 - d, sw, this.eh, o); c.position.set(o.x, o.y, o.z); T2.pos(S0 + .6, 0, por ? .72 : .62, o); c.up.set(0, 1, 0); c.lookAt(o.x, o.y, o.z); c.fov = por ? 42 : 32; V.off[0] = por ? 0 : -.36; V.off[1] = por ? (this.oy || .04) : .02; }
    fit() { this.box = null; super.fit(); }
    pet() { const me = this.on[N.seat]; if (me) { this.cur = me; super.pet(); } }
    ui() {
      const old = UI.$('#home'); if (old) old.remove(); const r = N.room, host = N.host, s = St.s; if (!r) return; const wait = h('div.waith', h('i.spin'), h('b', T('hostStarts')));
      const go = this.go = h('button.btn.go', { tap: () => { const n = N.room.p.filter(p => p && p.on).length; if (n < 2) this.invite(); else { if (TT.Snd) TT.Snd.unlock(); N.start(); } } }, h('b'), h('small')), step = d => { const A = TT.TRACKS.filter(t => TT.hasWorld(t.world)), i = A.findIndex(t => t.id === N.room.track); N.set({ track: A[(i + d + A.length) % A.length].id }); };
      this.trk = h('div.rtrk', host ? h('button.arr2', { 'aria-label': '<', html: I.back, tap: () => step(-1) }) : null, this.tp = h('i.wpic'), this.tt = h('div.tt', h('b'), h('small')), host ? h('button.arr2', { 'aria-label': '>', html: I.fwd, tap: () => step(1) }) : null);
      this.lv = host ? h('div.rlv', h('button.btn.pale.rhow', { tap: () => this.how() }, h('i', { html: I.dice }), this.hw = h('b')), this.fl = h('button.chk', { role: 'switch', 'aria-checked': String(!!r.fill), tap: () => { const v = N.room.fill ? 0 : 1; N.set({ fill: v }); } }, h('i'), h('span', T('fillBots')))) : null;
      const el = this.el = h('div#home.room', h('div.bar', h('button.ib', { 'aria-label': T('leave'), html: I.back, tap: () => { N.leave(); TT.toLobby(); } }), h('div.grow'), h('div.rcode', { 'aria-label': T('code') + ' ' + r.code }, h('small', T('code')), h('b', r.code.split('').map(c => h('i', c)))), h('div.grow'), h('button.ib', { 'aria-label': T('invite'), html: I.link, tap: () => this.invite() })),
        this.msg = h('div.rmsg'), h('div.stage', { on: { click: () => this.pet() } }), h('div.faces', TT.KINDLIST.filter(k => St.has(k)).map(k => { const b = h('button', { 'aria-label': T.nick(k), 'aria-pressed': String(k === s.animal), tap: () => { s.animal = k; St.save(); el.querySelectorAll('.faces button').forEach(q => q.setAttribute('aria-pressed', String(q.k === k))); N.redress(); } }, UI.face(k, St.coat(k))); b.k = k; return b; })), h('div.card.rset', this.trk, this.lv), host ? go : wait);
      UI.$('#ui').prepend(el); this.tags = {}; this.fill(); requestAnimationFrame(() => { el.classList.add('on'); this.fit(); });
    }
    /* the host's page about how the race is run */
    how() {
      const r = N.room, body = h('div.modes'), art = { '': h('span.mi', { html: I.flag }), out: h('span.mi', { html: I.clock }), crown: UI.ico('crownhat'), snack: UI.ico('snack_pig') };
      const draw = () => body.replaceChildren(h('div.mgrid', N.rules.map(m => h('button.mode', { 'aria-pressed': String(r.rule === m), tap: () => { N.set({ rule: m }); draw(); } }, art[m], h('b', T('mode_' + m)), h('small', T('modeD_' + m))))),
        h('div.lvl', h('small', T('level')), UI.seg([0, 1, 2, 3, 4].map(i => [i, T('lv' + i)]), r.level, v => N.set({ level: v })), h('small', T('speed')), UI.seg([0, 1, 2, 3].map(i => [i, T('sp' + i)]), r.speed, v => N.set({ speed: v }))),
        h('div.plc', h('small', T('mixer')), h('div.mixg', TT.SWITCHES.map(k => UI.chip(T('sw_' + k), T('swD_' + k), r.sw[k], v => { const sw = Object.assign({}, r.sw); if (v) { sw[k] = 1; if (k === 'plain') { delete sw.party; delete sw.power; } else if (k === 'party' || k === 'power') delete sw.plain; } else delete sw[k]; N.set({ sw }); draw(); })))), h('button.btn.go.stick', { tap: () => UI.shut(el) }, h('b', T('ok')))); draw(); const el = UI.sheet({ cls: 'modev', title: T('modes'), body });
    }
    /* the changing words of the page */
    fill() { const r = N.room; if (!r || !this.el) return; const t = TT.track(r.track), n = r.p.filter(p => p && p.on).length, k = TT.TRACKS.filter(q => q.world === t.world && !q.sp).indexOf(t) + 1, hw = [T('mode_' + r.rule), T('lv' + r.level), r.speed !== 1 ? T('sp' + r.speed) : '', ...Object.keys(r.sw || {}).map(q => T('sw_' + q))].filter(Boolean).join(' · '); if (this.hw) this.hw.textContent = hw; this.tp.style.setProperty('--w', String(WL.indexOf(t.world))); this.tp.className = 'wpic ' + t.world; this.tt.children[0].textContent = T.of(t); this.tt.children[1].textContent = T(t.world) + ' · ' + (t.sp ? T('special') : T('race', k)) + (N.host ? '' : ' · ' + hw); if (this.fl) this.fl.setAttribute('aria-checked', String(!!r.fill)); if (N.host) { this.go.children[0].textContent = n < 2 ? T('inviteB') : T('start'); this.go.children[1].textContent = n < 2 ? T('inviteD') : T('people', n); } const bad = N.note && N.bad ? T(N.note) : r.st === 'race' ? T('running') : n < 2 ? T('waiting') : ''; this.msg.textContent = bad; if (this.msg.hidden !== !bad) { this.msg.hidden = !bad; this.fit(); } }
    refresh() { if (this.gone || !N.room) return; this.stand(); this.fill(); }
    invite() { const u = N.link2(), tx = T('inviteT', N.room.code), copy = () => { const ok = () => UI.note(T('copied2')), no = () => UI.sheet({ title: T('invite'), body: [h('p', T('inviteH')), h('input.inp', { type: 'text', readonly: true, value: u, on: { focus: e => e.target.select() } })] }); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tx + ' ' + u).then(ok, no); else no(); }; if (In.touch && navigator.share) navigator.share({ title: T('title'), text: tx, url: u }).catch(e => { if (!e || e.name !== 'AbortError') copy(); }); else copy(); }
    leave() { super.leave(); this.tags = {}; }
  }
  /* how high the name sits over each head */
  TT.TALL = { pig: 1.12, shiba: 1.24, corgi: 1.12, cat: 1.14, bunny: 1.46, lamb: 1.20, redpanda: 1.12, capybara: 1.04, fox: 1.22, duckling: 1.14, hedgehog: .92, croc: 1.0, panda: 1.24, otter: 1.10, penguin: 1.26, deer: 1.42, tiger: 1.24 };
  N.onsay = () => { if (G.scene && G.scene.isRoom) G.scene.fill(); };
  TT.toRoom = async () => { while (TT.starting) await TT.wait(60); if (!N.on || !N.room) return TT.toLobby(); TT.starting = 1; try { const old = G.scene; if (old) old.net = null; UI.stack.slice().forEach(e => UI.shut(e)); await G.behind(async () => { if (old && !old.gone) old.leave(); G.scene = null; const L = new Room(); await L.load(); G.scene = L; }, T('loadT')); } finally { TT.starting = 0; } if (!N.on) TT.toLobby(); };
  /* the page that asks: open a room or go into one */
  TT.roomSheet = code => {
    const nm = h('input.inp', { type: 'text', maxlength: '10', autocomplete: 'nickname', enterkeyhint: 'done', placeholder: T.nick(St.s.animal), value: N.name(), 'aria-label': T('name'), on: { input: () => N.name(nm.value) } }), cd = h('input.inp.cd', { type: 'text', maxlength: '4', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'ABCD', value: code || '', 'aria-label': T('code'), on: { input: () => { cd.value = cd.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); jb.disabled = cd.value.length < 4; }, keydown: e => { if (e.key === 'Enter' && cd.value.length === 4) enter(); } } }), err = h('p.err'); let busy = 0;
    const run = async (b, f) => { if (busy) return; busy = 1; N.name(nm.value); err.textContent = ''; b.classList.add('wait'); el.querySelectorAll('.btn').forEach(x => { x.disabled = true; }); try { await TT.ready({ net: 1, mode: 'race' }); await f(); UI.shut(el); await TT.toRoom(); } catch (e) { console.log('room', e && e.message); err.textContent = T(['notFound', 'full', 'old', 'noServer', 'noWay', 'hostGone', 'lost'].includes(e && e.message) ? e.message : 'loadErr2'); } finally { busy = 0; b.classList.remove('wait'); el.querySelectorAll('.btn').forEach(x => { x.disabled = false; }); jb.disabled = cd.value.length < 4; } };
    const jb = h('button.btn' + (code ? '.go' : '.pale'), { disabled: (code || '').length < 4, tap: () => enter() }, h('b', T('joinRoom'))), ob = h('button.btn' + (code ? '.pale' : '.go'), { tap: () => run(ob, () => N.open()) }, h('b', T('openRoom'))), enter = () => run(jb, () => N.join(cd.value));
    const open = h('div.rbox', ob, h('p.sm', T('openD'))), join = h('div.rbox.jn', h('div.jrow', cd, jb)), el = UI.sheet({ cls: 'roomq', title: T('online'), body: [h('label.fld', h('small', T('name')), nm), err, code ? [join, h('div.or', T('or')), open] : [open, h('div.or', T('or')), join]] }); return el;
  };
  TT.joinRoom = code => { if (N.on) return; TT.roomSheet(code); };
  addEventListener('hashchange', () => { const m = /#([A-Za-z0-9]{4})$/.exec(location.hash); if (m && !N.on && G.scene && !G.scene.race) TT.joinRoom(m[1].toUpperCase()); });
  addEventListener('pagehide', e => { if (N.on && !e.persisted) N.leave(); });
})();
/* ==== src/app/99-main.js ==== */
/* Start: the picture in the page is there at once; shapes and pictures load behind a bar; then the lobby. */
(function () {
  'use strict';
  const T = TT.T, UI = TT.UI, G = TT.G, St = TT.Store, h = TT.h, F = TT.Files;
  TT.boot = async () => {
    const bt = document.getElementById('boot'), bar = bt && bt.querySelector('.bar i'), say = bt && bt.querySelector('.say'); let ok = false; if (/[?&]all\b/.test(location.search)) TT.cheat = 1;
    document.documentElement.style.setProperty('--faces', 'url(' + F.url('faces.webp') + ')'); document.documentElement.style.setProperty('--wearicons', 'url(' + F.url('wearicons.webp') + ')'); document.documentElement.style.setProperty('--icons', 'url(' + F.url('icons.webp') + ')'); document.documentElement.style.setProperty('--worlds', 'url(' + F.url('worlds.webp') + ')');
    const cv = document.getElementById('cv'); try { G.start(cv); ok = true; } catch (e) { console.log('no picture', e && e.stack || e); } if (!ok) { if (say) say.textContent = T('noGl'); bt.classList.add('bad'); return; }
    if (say) say.textContent = T('loadT'); const tick = setInterval(() => { if (bar) bar.style.transform = 'scaleX(' + Math.min(1, F.part()).toFixed(3) + ')'; }, 80); if (TT.Snd) TT.Snd.setVol(St.s.opts.sfx, St.s.opts.music); const un = () => { if (TT.Snd) TT.Snd.unlock(); }; for (const n of ['pointerdown', 'touchend', 'keydown']) addEventListener(n, un, { passive: true });
    for (;;) { try { const L = new TT.Lobby(); G.scene = null; await L.load(); G.scene = L; break; } catch (e) { console.log('start', e && e.stack || e); if (say) say.textContent = T('loadErr'); bt.classList.add('bad'); await new Promise(ok2 => { bt.onclick = ok2; }); bt.onclick = null; bt.classList.remove('bad'); if (say) say.textContent = T('loadT'); } }
    clearInterval(tick); if (bar) bar.style.transform = 'scaleX(1)'; await TT.wait(140); if (bt) { bt.classList.add('off'); setTimeout(() => bt.remove(), 700); } document.documentElement.classList.add('up'); G.fetchRest(); const m = /#([A-Za-z0-9]{4,8})$/.exec(location.hash); if (m && TT.joinRoom) TT.joinRoom(m[1].toUpperCase());
  };
  TT.boot();
})();
