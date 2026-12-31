// ===== 德州扑克自己的美术（只有这个游戏用；和别的游戏共用的头像、图标在 art.js 里，不要改那边）=====
// 斜着看的筹码（叠成一摞）、花牌戴的帽子（K 皇冠、Q 后冠、J 羽毛帽）、赢家的小皇冠、几个新图标。
(function (G) {
  'use strict';

  // ---- 筹码：viewBox 0 0 100 60，顶面椭圆 + 一圈侧边；颜色用 currentColor，嵌条用 --ci ----
  const SIDE = 'M2 22v14a48 21 0 0 0 96 0V22z';
  const CHIP = `<path d="${SIDE}" fill="currentColor"/><path d="${SIDE}" fill="#000" opacity=".34"/>` +
    '<path d="M9 32.9L19 38v14L9 46.9zM43 42.8h14v14H43zM81 38l10-5.1v14L81 52z" fill="var(--ci,#fff)" opacity=".8"/>' +
    '<ellipse cx="50" cy="22" rx="48" ry="21" fill="currentColor"/>' +
    '<ellipse cx="50" cy="22" rx="42.5" ry="18.2" fill="none" stroke="var(--ci,#fff)" stroke-width="9" stroke-dasharray="16 17.2" opacity=".92"/>' +
    '<ellipse cx="50" cy="22" rx="29" ry="12.4" fill="currentColor" stroke="var(--ci,#fff)" stroke-opacity=".5" stroke-width="1.8"/>' +
    '<ellipse cx="50" cy="19.5" rx="20" ry="6.5" fill="#fff" opacity=".12"/>' +
    '<ellipse cx="50" cy="22" rx="48" ry="21" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.6"/>';

  // 面值 → [底色, 嵌条色]（赌场常见配色：白 1、红 5、绿 25、黑 100、紫 500、黄 1000、粉 5000、蓝 25000、橙 10 万）
  const DEN = [
    [1e6, '#f3d684', '#6b4310'], [5e5, '#cdd5dd', '#3a4553'], [1e5, '#e8792f', '#fff'], [25000, '#2e9cc2', '#fff'], [5000, '#e2668d', '#fff'],
    [1000, '#e3b43d', '#4a3410'], [500, '#7b41b3', '#fff'], [100, '#262931', '#ecca6e'], [25, '#1f8b56', '#fff'], [5, '#c63743', '#fff'], [1, '#ebe5d6', '#4f73c0'],
  ];
  const tone = d => DEN.find(x => x[0] === d) || DEN[DEN.length - 1];

  // 一个数目拆成几摞筹码：从大面值拆起；只有一两枚时把最大的那枚换成小一号的，看起来像一摞而不是孤零零一枚
  function split(amount, unit, maxStacks) {
    let a = Math.max(0, Math.round(amount)); if (!a) return [];
    let list = [];
    for (const [d] of DEN) { const n = Math.floor(a / d); if (n) { list.push({ d, n }); a -= n * d; } }
    const total = () => list.reduce((s, x) => s + x.n, 0);
    for (let k = 0; k < 2 && total() <= 2; k++) {
      const top = list[0], i = DEN.findIndex(x => x[0] === top.d), lower = DEN[i + 1];
      if (!lower || lower[0] < Math.max(1, unit || 1)) break;
      const per = top.d / lower[0], nx = list.find(x => x.d === lower[0]);
      if ((nx ? nx.n : 0) + per > 5) break;
      top.n--; if (nx) nx.n += per; else list.splice(1, 0, { d: lower[0], n: per });
      if (!top.n) list.shift();
    }
    list = list.slice(0, maxStacks || 3);
    for (const s of list) s.n = Math.min(s.n, 6);
    return list;
  }

  // 画成 SVG：每摞从下往上叠；多于三摞时后排错开半个身位（backN 可以指定后排放几摞）。px = 一枚筹码的宽度
  function pile(list, px, backN) {
    if (!list || !list.length) return { html: '', w: 0, h: 0, top: null };
    px = px || 17;
    const TH = 14, GAP = 76, k = list.length, back = backN != null ? Math.min(backN, k - 1) : (k > 3 ? Math.floor(k / 2) : 0), front = k - back;
    const bx = (GAP * (front - 1) - GAP * (back - 1)) / 2;   // 后排居中
    const pos = list.map((s, i) => i < back ? { x: bx + GAP * i, y: -24, s } : { x: GAP * (i - back), y: 0, s });
    const maxUp = Math.max(...pos.map(p => (p.s.n - 1) * TH - p.y));
    const W = 100 + GAP * (front - 1), H = 60 + maxUp;
    let body = '';
    for (const p of pos) {
      const [, c, ci] = tone(p.s.d), base = H - 60 + p.y;
      body += `<ellipse cx="${p.x + 50}" cy="${base + 47}" rx="50" ry="14" fill="#000" opacity=".28"/>`;
      for (let j = 0; j < p.s.n; j++) body += `<use href="#chp" x="${p.x}" y="${base - j * TH}" width="100" height="60" style="color:${c};--ci:${ci}"/>`;
    }
    const sc = px / 100, w = Math.round(W * sc * 10) / 10, h = Math.round(H * sc * 10) / 10;
    return { html: `<svg class="cs" viewBox="0 0 ${W} ${H}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`, w, h, top: tone(list[0].d) };
  }
  const stacks = (amount, opt) => { opt = opt || {}; return pile(split(amount, opt.unit, opt.max || 3), opt.px || 17, opt.back); };
  // 飞行动画里用的单枚筹码
  const chip = (d, px) => { const [, c, ci] = tone(d); return `<svg class="cs" viewBox="0 0 100 60" width="${px}" height="${px * 0.6}" style="color:${c};--ci:${ci}" aria-hidden="true"><use href="#chp"/></svg>`; };

  // ---- 花牌的帽子（viewBox 0 0 100 60，金色）----
  const GOLD = '<linearGradient id="hatg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#e9b94f"/><stop offset="1" stop-color="#b9842a"/></linearGradient>';
  const OUT = 'stroke="#7a5516" stroke-width="2.4" stroke-linejoin="round"';
  const HATS = {
    K: `<path d="M16 46L9 17L31 32L50 7L69 32L91 17L84 46Z" fill="url(#hatg)" ${OUT}/><rect x="14" y="44" width="72" height="12" rx="4" fill="url(#hatg)" ${OUT}/>` +
       '<circle cx="9" cy="15" r="5.5" fill="#fff3c9" stroke="#7a5516" stroke-width="2"/><circle cx="50" cy="6.5" r="6" fill="#fff3c9" stroke="#7a5516" stroke-width="2"/><circle cx="91" cy="15" r="5.5" fill="#fff3c9" stroke="#7a5516" stroke-width="2"/>' +
       '<circle cx="50" cy="50" r="3.6" fill="#d8404c"/><circle cx="30" cy="50" r="2.6" fill="#3f7fd9"/><circle cx="70" cy="50" r="2.6" fill="#3f7fd9"/>',
    Q: `<path d="M15 47Q10 27 22 21Q30 36 38 30Q41 13 50 6Q59 13 62 30Q70 36 78 21Q90 27 85 47Z" fill="url(#hatg)" ${OUT}/><rect x="14" y="45" width="72" height="11" rx="5.5" fill="url(#hatg)" ${OUT}/>` +
       '<circle cx="22" cy="18" r="5" fill="#fff" stroke="#7a5516" stroke-width="2"/><circle cx="50" cy="5.5" r="5.5" fill="#fff" stroke="#7a5516" stroke-width="2"/><circle cx="78" cy="18" r="5" fill="#fff" stroke="#7a5516" stroke-width="2"/>' +
       '<path d="M50 39c-5-5-9-1.5-7 2.6c1.4 2.8 4.6 4.8 7 6.8c2.4-2 5.6-4 7-6.8c2-4.1-2-7.6-7-2.6z" fill="#e2668d"/>',
    J: `<path d="M12 49Q11 25 42 20Q78 16 89 43L90 52Q50 60 12 49Z" fill="url(#hatg)" ${OUT}/><path d="M12 48Q50 58 90 51" fill="none" stroke="#7a5516" stroke-width="2.4" stroke-linecap="round"/>` +
       '<path d="M58 23Q50 4 24 2Q38 11 41 24Z" fill="#fff" stroke="#7a5516" stroke-width="2" stroke-linejoin="round"/><path d="M52 19Q44 9 30 5" fill="none" stroke="#c9d2de" stroke-width="1.6" stroke-linecap="round"/>' +
       '<circle cx="50" cy="27" r="4" fill="#d8404c" stroke="#7a5516" stroke-width="1.6"/>',
  };
  // 赢家头上的小皇冠（viewBox 0 0 100 70）
  const CROWN = `<path d="M14 54L6 20L30 38L50 8L70 38L94 20L86 54Z" fill="url(#hatg)" ${OUT}/><rect x="12" y="52" width="76" height="13" rx="4.5" fill="url(#hatg)" ${OUT}/>` +
    '<circle cx="6" cy="18" r="6" fill="#fff3c9" stroke="#7a5516" stroke-width="2"/><circle cx="50" cy="7" r="6.5" fill="#fff3c9" stroke="#7a5516" stroke-width="2"/><circle cx="94" cy="18" r="6" fill="#fff3c9" stroke="#7a5516" stroke-width="2"/>' +
    '<circle cx="50" cy="58.5" r="4" fill="#d8404c"/><circle cx="29" cy="58.5" r="3" fill="#3f7fd9"/><circle cx="71" cy="58.5" r="3" fill="#3f7fd9"/><path d="M24 34L32 40M76 34L68 40" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>';

  function sprite() {
    let sym = `<symbol id="chp" viewBox="0 0 100 60" overflow="visible">${CHIP}</symbol>`;
    for (const k in HATS) sym += `<symbol id="hat-${k}" viewBox="0 0 100 60">${HATS[k]}</symbol>`;
    sym += `<symbol id="crown" viewBox="0 0 100 70">${CROWN}</symbol>`;
    sym += '<symbol id="star4" viewBox="0 0 20 20"><path d="M10 0C11 7 13 9 20 10C13 11 11 13 10 20C9 13 7 11 0 10C7 9 9 7 10 0Z" fill="currentColor"/></symbol>';
    const I = (id, d) => `<symbol id="i-${id}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</g></symbol>`;
    sym += I('look', '<path d="M12 4a8 8 0 1 0 0 16c1.4 0 2-.9 2-1.8 0-1.6-1.3-1.7-1.3-3 0-1 .8-1.7 1.9-1.7H17a3 3 0 0 0 3-3C20 6.9 16.4 4 12 4z"/><path d="M8 11.5h.01M10.5 8h.01M14.5 8h.01" stroke-width="2.6"/>');
    sym += I('fb', '<rect x="3.4" y="5.8" width="17.2" height="12.8" rx="2.8"/><path d="M4.6 8.3l5.9 4.5a2.5 2.5 0 0 0 3 0l5.9-4.5"/>');
    sym += I('users', '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19v-1a4.5 4.5 0 0 1 4.5-4.5h2a4.5 4.5 0 0 1 4.5 4.5v1"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 13.8a4.5 4.5 0 0 1 3 4.2v1"/>');
    sym += I('gear', '<path d="M5 7h9M18 7h1M5 12h2M11 12h8M5 17h7M16 17h3"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="14" cy="17" r="2"/>');
    sym += I('cards', '<rect x="4" y="6.5" width="9.5" height="13" rx="2" transform="rotate(-10 8.75 13)"/><rect x="10.5" y="5" width="9.5" height="13" rx="2" transform="rotate(8 15.25 11.5)"/>');
    sym += I('check', '<path d="M5.5 12.5l4.2 4.2L18.5 8"/>');
    sym += I('vibe', '<rect x="8" y="4.5" width="8" height="15" rx="2"/><path d="M4.5 9v6M19.5 9v6M2 10.8v2.4M22 10.8v2.4"/>');
    sym += I('edit', '<path d="M5 19l1-4.2L15.8 5a2.1 2.1 0 0 1 3 3L9 17.8 5 19z"/><path d="M14 6.8l3 3"/>');
    sym += I('key', '<rect x="3.5" y="7" width="17" height="10.5" rx="2.5"/><path d="M7 10.5h.01M10.3 10.5h.01M13.6 10.5h.01M17 10.5h.01M8 14h8" stroke-width="2.2"/>');
    return `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>${GOLD}</defs>${sym}</svg>`;
  }

  G.PkArt = { sprite, stacks, pile, split, chip, tone, DEN };
})(typeof window !== 'undefined' ? window : globalThis);
