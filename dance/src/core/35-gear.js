/* What can be collected besides dancers, outfits and places: things to wear, looks of the notes, hits, effects round the dancer, hit sounds, dyes.
     DN.ACCS = [{ id, name, slot, cost }]            key of the save 'a:<id>'            drawn in gfx/12-dancer-things.js
     DN.GEAR = { note, hit, step, sound }: lists of { id, name, cost }   key 'g:<kind>:<id>'
   cost = a class of DN.PRICES or 0. What is on: DN.Store.s.gear = { note, hit, step, sound }, '' = the usual one. Three whole looks: DN.Store.s.looks. */
(function () {
  'use strict';
  const DN = globalThis.DN, it = (id, zh, en, cost, slot) => slot ? { id, name: { zh, en }, slot, cost } : { id, name: { zh, en }, cost }, HEX = /^#[0-9a-f]{6}$/i, ID = /^[\w:#.-]{1,60}$/, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, str = v => typeof v === 'string' && ID.test(v) ? v : '';
  DN.GEAR = {
    note: [it('candy', '糖果', 'Candy', 'cheap'), it('pixel', '像素', 'Pixel', 'mid'), it('tube', '灯管', 'Neon tube', 'mid'), it('lamp', '灯笼', 'Lantern', 'good'), it('gem', '水晶', 'Crystal', 'good')],
    hit: [it('star', '星星', 'Stars', 'cheap'), it('bubble', '泡泡', 'Bubbles', 'mid'), it('petal', '花瓣', 'Petals', 'mid'), it('bolt', '闪电', 'Lightning', 'good'), it('boom', '烟花', 'Fireworks', 'good')],
    step: [it('ripple', '涟漪', 'Ripples', 'cheap'), it('note', '音符', 'Notes', 'mid'), it('petal', '落花', 'Blossom', 'mid'), it('snow', '飘雪', 'Snowfall', 'good'), it('star', '星尘', 'Stardust', 'good')],
    sound: [it('drum', '鼓点', 'Drums', 'cheap'), it('clap', '拍手', 'Claps', 'cheap'), it('bell', '铃音', 'Bells', 'mid'), it('chip', '游戏机', 'Arcade', 'mid')]
  };
  /* one thing in each slot; slots with the same group stand together in the wardrobe */
  DN.SLOTS = [['head', ['head', 'hair']], ['face', ['eyes', 'face', 'ears']], ['body', ['neck', 'back']], ['waist', ['wrist', 'waist']], ['hand', ['hand']], ['pet', ['pet']]];
  DN.ACCS = [
    it('phones', '猫耳耳机', 'Cat-ear headphones', 'good', 'head'), it('cap', '星标鸭舌帽', 'Star cap', 'mid', 'head'), it('crown', '小皇冠', 'Little crown', 'top', 'head'), it('beanie', '毛线帽', 'Bobble hat', 'mid', 'head'), it('beret', '贝雷帽', 'Beret', 'cheap', 'head'), it('bunny', '兔耳发箍', 'Bunny ears', 'mid', 'head'), it('ram', '小羊角', 'Ram horns', 'mid', 'head'), it('muffs', '毛绒耳罩', 'Fluffy earmuffs', 'mid', 'head'), it('party', '跨年派对帽', 'Party hat', 'cheap', 'head'), it('wreath', '花环', 'Flower wreath', 'good', 'head'), it('halo', '霓虹光环', 'Neon halo', 'good', 'head'),
    it('clip', '星星发夹', 'Star clips', 'cheap', 'hair'), it('flake', '雪花发夹', 'Snowflake pin', 'cheap', 'hair'), it('bow', '大蝴蝶结', 'Big bow', 'cheap', 'hair'),
    it('shades', '霓虹墨镜', 'Neon shades', 'mid', 'eyes'), it('round', '圆框眼镜', 'Round glasses', 0, 'eyes'), it('hearts', '爱心墨镜', 'Heart glasses', 'cheap', 'eyes'), it('mask', '假面', 'Night mask', 'mid', 'eyes'),
    it('dots', '星星脸贴', 'Star stickers', 0, 'face'), it('moon', '月亮耳环', 'Moon earrings', 'cheap', 'ears'),
    it('scarf', '厚围巾', 'Warm scarf', 'mid', 'neck'), it('bell', '铃铛项圈', 'Bell choker', 'cheap', 'neck'), it('medal', '金唱片项链', 'Gold record', 'good', 'neck'),
    it('wings', '光蝶翅膀', 'Light wings', 'top', 'back'), it('angel', '小白翅膀', 'Little white wings', 'good', 'back'), it('pack', '星星背包', 'Star backpack', 'mid', 'back'), it('guitar', '电吉他', 'Electric guitar', 'good', 'back'),
    it('bands', '发光手环', 'Glow bands', 'cheap', 'wrist'), it('beads', '彩珠手串', 'Bead bracelets', 0, 'wrist'), it('tail', '猫尾巴', 'Cat tail', 'mid', 'waist'), it('lamp', '小灯笼挂件', 'Lantern charm', 'cheap', 'waist'),
    it('stick', '应援棒', 'Light stick', 'cheap', 'hand'), it('mic', '话筒', 'Microphone', 'mid', 'hand'), it('wand', '星星魔杖', 'Star wand', 'mid', 'hand'), it('spark', '仙女棒', 'Sparkler', 'mid', 'hand'), it('balloon', '气球', 'Balloon', 'mid', 'hand'),
    it('ghost', '小幽灵', 'Tiny ghost', 'good', 'pet'), it('lamb', '云朵小羊', 'Cloud lamb', 'top', 'pet'), it('bot', '跟拍机器人', 'Camera bot', 'good', 'pet'), it('snowman', '小雪人', 'Little snowman', 'good', 'pet')
  ];
  /* dyes for hair, eyes and clothes, and which are free */
  const n2 = (hex, zh, en) => ({ hex, zh, en }); DN.PARTS = ['hair', 'eyes', 'top', 'bottom', 'shoes'];
  DN.DYES = [n2('#1d1a26', '墨黑', 'Ink'), n2('#f4f1ff', '雪白', 'White'), n2('#9aa3b8', '银灰', 'Silver'), n2('#6b3f2a', '栗棕', 'Chestnut'), n2('#e3bd7f', '亚麻', 'Blond'), n2('#ff86b8', '樱粉', 'Pink'), n2('#ff2f7d', '品红', 'Magenta'), n2('#e2263a', '正红', 'Red'), n2('#ff8a2e', '橘橙', 'Orange'), n2('#ffd92e', '柠檬', 'Lemon'), n2('#7fe0a4', '薄荷', 'Mint'), n2('#1f9a5e', '松绿', 'Green'), n2('#2fd4f2', '湖蓝', 'Aqua'), n2('#2a5bd8', '深海', 'Blue'), n2('#b79bff', '丁香', 'Lilac'), n2('#6a35c9', '葡萄', 'Grape')];
  DN.DYEFREE = { hair: ['#1d1a26', '#6b3f2a', '#e3bd7f', '#ff86b8'], eyes: ['#6b3f2a', '#2a5bd8', '#1f9a5e'], top: ['#f4f1ff', '#1d1a26', '#e2263a'], bottom: ['#1d1a26', '#f4f1ff', '#2a5bd8'], shoes: ['#f4f1ff', '#1d1a26', '#ff2f7d'] };
  /* coins for a thing: cost is a class of DN.PRICES, a number, or nothing */
  DN.costOf = o => { const c = o && o.cost; return typeof c === 'number' ? c : c ? (DN.PRICES || {})[c] || 600 : 0; };
  const G = DN.Gear = {
    of: (kind, id) => (DN.GEAR[kind] || []).find(q => q.id === id) || null, acc: id => DN.ACCS.find(a => a.id === id) || null,
    fits: d => { const q = (DN.DANCERS || []).find(x => x.id === d); return q && q.fits || []; },
    /* what is on now, '' = the usual one */
    on: kind => { const g = DN.Store && DN.Store.s && DN.Store.s.gear; return g && G.of(kind, g[kind]) ? g[kind] : ''; },
    /* every thing with its key in the save (without dancers and places); dancer: only the outfits of this one */
    all: d => [...DN.ACCS.map(a => ['a:' + a.id, a]), ...Object.keys(DN.GEAR).flatMap(k => DN.GEAR[k].map(q => ['g:' + k + ':' + q.id, q])), ...(DN.DANCERS || []).filter(x => !d || x.id === d).flatMap(x => (x.fits || []).map(f => ['f:' + x.id + ':' + f.id, f]))],
    has: (own, key, o) => !DN.costOf(o) || !!(own && own[key]),
    /* puts a thing on and takes off what was in the same slot */
    put(list, id) { const a = G.acc(id); if (!a) return list; return list.filter(x => { const b = G.acc(x); return b && b.slot !== a.slot; }).concat(id); },
    /* a look out of the things somebody has: r = DN.rng(…). About half of the slots stay empty, so that it does not look like a tree at Christmas */
    dice(own, id, r) {
      const d = (DN.DANCERS || []).find(x => x.id === id) || {}, L = { acc: [] }, fits = ['', ...(d.fits || []).filter(f => G.has(own, 'f:' + id + ':' + f.id, f)).map(f => f.id)], fit = r.pick(fits); if (fit) L.fit = fit;
      for (const p of DN.PARTS) { const C = DN.DYES.map(c => c.hex).filter(h => DN.DYEFREE[p].includes(h) || own && own['c:' + p + ':' + h]); if (C.length && r() < (p === 'hair' ? .5 : p === 'eyes' ? .35 : fit ? .2 : .55)) L[p] = r.pick(C); }
      const S = {}; for (const a of DN.ACCS) if (G.has(own, 'a:' + a.id, a)) (S[a.slot] = S[a.slot] || []).push(a.id); let n = 0; const K = Object.keys(S); for (let i = K.length - 1; i > 0; i--) { const j = r.int(i + 1); [K[i], K[j]] = [K[j], K[i]]; } for (const s of K) if (n < 5 && r() < .6) { L.acc.push(r.pick(S[s])); n++; }
      return L; },
    /* new things: a mark until somebody has looked at them (DN.Store.s.seen['w:' + key]) */
    fresh(s, key, o) { return !!(s && !s.seen['w:' + key] && (DN.costOf(o) ? s.own[key] : s.plays > 0)); },
    news() { const s = DN.Store && DN.Store.s; return s ? G.all().filter(([k, o]) => G.fresh(s, k, o)).length : 0; }
  };
  const look = l => { const q = {}; l = obj(l); if (str(l.fit)) q.fit = l.fit; for (const p of DN.PARTS) if (typeof l[p] === 'string' && HEX.test(l[p])) q[p] = l[p]; q.acc = (Array.isArray(l.acc) ? l.acc : []).filter(str).slice(0, 12); return q; };
  DN.SAVE = DN.SAVE || {};
  DN.SAVE.gear = { fresh: () => ({ note: '', hit: '', step: '', sound: '' }), clean(v) { const q = this.fresh(); v = obj(v); for (const k in q) if (typeof v[k] === 'string' && G.of(k, v[k])) q[k] = v[k]; return q; } };
  DN.SAVE.looks = { fresh: () => [null, null, null], clean(v) { v = Array.isArray(v) ? v : []; return [0, 1, 2].map(i => { const l = v[i]; return l && typeof l === 'object' && str(l.id) ? { id: l.id, look: look(l.look), step: typeof l.step === 'string' && G.of('step', l.step) ? l.step : '' } : null; }); } };
})();
