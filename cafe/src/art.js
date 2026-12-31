/* ===== art.js — Q版人物 & 卡座装饰（纯字符串 SVG，按 seed/type/mood 缓存）=====
 * window.Art.person({ seed, type, mood, size }) → '<svg …>'
 * window.Art.tableDeco(n) → 小装饰 SVG（茶杯 / 牙签筒+豉油 / 餐牌 / 糖罐）
 */
(function () {
  'use strict';

  var INK = '#0F3D33';
  var SKIN = ['#FFE3CC', '#F9D2B0', '#EDB88F', '#C99069'];
  var HAIR = ['#2A2220', '#3B2A24', '#5A3A28', '#86532F', '#B27744'];
  var HAIR_OLD = ['#DAD6CE', '#C2BBB1', '#A39C93'];
  var CLOTH = ['#6DBFA8', '#EE7B62', '#F4C35A', '#7FA9DC', '#B690D6', '#F39DB3', '#8FCB74', '#5F82AE', '#F0A05A'];
  var TOMATO = '#D9432B', YOLK = '#F3B63F', JADE = '#1F6F5C', PAPER = '#FFFDF6';

  /* ---------- utils ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255;
    var t = f < 0 ? 0 : 255, p = Math.abs(f);
    R = Math.round((t - R) * p + R); G = Math.round((t - G) * p + G); B = Math.round((t - B) * p + B);
    return '#' + ((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1);
  }
  // path helpers: P = stroked shape, F = flat (no stroke), L = line only
  function P(d, fill, x) { return '<path d="' + d + '" fill="' + fill + '"' + (x || '') + '/>'; }
  function F(d, fill, x) { return '<path d="' + d + '" fill="' + fill + '" stroke="none"' + (x || '') + '/>'; }
  function L(d, col, w, x) { return '<path d="' + d + '" fill="none" stroke="' + (col || INK) + '"' + (w ? ' stroke-width="' + w + '"' : '') + (x || '') + '/>'; }
  function C(cx, cy, r, fill, x) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + (x || '') + '/>'; }
  function E(cx, cy, rx, ry, fill, x) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (x || '') + '/>'; }
  var NS = ' stroke="none"';
  // 圆团并集（卷发/厨师帽）：先描粗边，再无描边覆盖 → 只剩外轮廓
  function blobs(list, fill) {
    var a = '', b = '';
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      a += C(c[0], c[1], c[2], fill, ' stroke-width="3.2"');
      b += C(c[0], c[1], c[2], fill, NS);
    }
    return a + b;
  }
  function mirror(d) { // 把 path 里 x 坐标按 32 镜像（仅用于绝对坐标、成对数字的简单路径）
    return d.replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g, function (m, x, y) { return (64 - parseFloat(x)) + ' ' + y; });
  }

  /* ---------- body geometry ---------- */
  var TORSO = 'M9 73 C9 58 17 50.5 32 50.5 C47 50.5 55 58 55 73 Z';
  var FACE = 'M16.5 29 C16.5 19 23.5 14.5 32 14.5 C40.5 14.5 47.5 19 47.5 29 C47.5 38.5 41 44.5 32 44.5 C23 44.5 16.5 38.5 16.5 29 Z';
  var SIDE_SH_L = 'M9.8 73 C9.8 64 11.5 59 14.5 55.6 C15.6 61.5 16.4 67.5 16.8 73 Z';
  function torso(c) {
    return P(TORSO, c) + F(SIDE_SH_L, shade(c, -0.14)) + F(mirror(SIDE_SH_L), shade(c, -0.14)) +
      L('M17.6 61 C16.9 65 16.9 69 17.3 73', null, 1.2, ' opacity=".55"') + L('M46.4 61 C47.1 65 47.1 69 46.7 73', null, 1.2, ' opacity=".55"');
  }
  function collarShirt(shirt, skin, deep) { // 翻领 + V 口
    var v = deep ? 'M27.6 50.6 L32 60 L36.4 50.6 Z' : 'M28 50.6 L32 56.5 L36 50.6 Z';
    return P(v, skin) + P('M26.8 50.2 L32 56.2 L26 57.6 L23.6 52.6 Z', shade(shirt, 0.35)) + P('M37.2 50.2 L32 56.2 L38 57.6 L40.4 52.6 Z', shade(shirt, 0.35));
  }
  function tie(c) {
    return P('M30.2 55.4 L33.8 55.4 L33.1 58.4 L30.9 58.4 Z', c) + P('M30.9 58.4 L33.1 58.4 L34.6 68 L32 71 L29.4 68 Z', c) +
      F('M31.6 60 L32.6 60 L33.4 66 L32 67.6 Z', shade(c, 0.25));
  }
  function bowtie(c) {
    return P('M32 53.8 L26.6 51.2 L26.6 56.6 Z', c) + P('M32 53.8 L37.4 51.2 L37.4 56.6 Z', c) + C(32, 53.8, 1.6, shade(c, -0.15));
  }
  function buttons(x, ys, c) { var s = ''; for (var i = 0; i < ys.length; i++) s += C(x, ys[i], 0.9, c || INK, NS); return s; }
  function flowers(cols, pts) {
    var s = '';
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0], y = pts[i][1], c = cols[i % cols.length];
      s += C(x - 1.1, y, 1.1, c, NS) + C(x + 1.1, y, 1.1, c, NS) + C(x, y - 1.1, 1.1, c, NS) + C(x, y + 1.1, 1.1, c, NS) + C(x, y, 0.8, YOLK, NS);
    }
    return s;
  }
  function suitJacket(jc, shirt, lapelOpen) {
    var s = torso(jc);
    s += P(lapelOpen ? 'M26 50.6 L32 63 L38 50.6 Z' : 'M26.4 50.6 L32 64 L37.6 50.6 Z', shirt);
    s += P('M26 50.4 L32 64 L29 66.5 L23 55.2 L25.6 53.8 L23.2 51.8 Z', shade(jc, 0.12));
    s += P('M38 50.4 L32 64 L35 66.5 L41 55.2 L38.4 53.8 L40.8 51.8 Z', shade(jc, 0.12));
    s += C(32, 68.5, 1.1, shade(jc, -0.35), NS);
    return s;
  }

  /* ---------- outfits ---------- */
  var OUT = {
    tee: function (o) {
      var s = torso(o.cloth) + P('M26.4 50.7 C28 55.2 36 55.2 37.6 50.7 Z', o.skin) + L('M26.4 50.9 C28 55.6 36 55.6 37.6 50.9', shade(o.cloth, -0.3), 2.2);
      if (o.heart) s += P('M36.5 60.5 C36.5 58.6 39 58.2 39.6 60 C40.2 58.2 42.7 58.6 42.7 60.5 C42.7 62.4 40.4 63.8 39.6 64.6 C38.8 63.8 36.5 62.4 36.5 60.5 Z', TOMATO, ' stroke-width="1.1"');
      return s;
    },
    school: function (o) { // 白衬衫 + 领带 + 校徽
      var sh = '#F8F8F2';
      return torso(sh) + collarShirt(sh, o.skin) + tie(o.accent) + P('M38.5 58 L43.5 58 L43.5 61.5 C43.5 63.2 41 64.2 41 64.2 C41 64.2 38.5 63.2 38.5 61.5 Z', JADE, ' stroke-width="1.1"') + F('M40 59.6 L42 59.6 L41 61.6 Z', YOLK);
    },
    cheongsam: function (o) { // 港式蓝长衫校服：企领 + 斜襟 + 盘扣
      var c = '#9CC7E8';
      return torso(c) + P('M27 50.4 L37 50.4 L37 53.4 C34 54.4 30 54.4 27 53.4 Z', shade(c, 0.25)) +
        L('M36.8 53.6 C38.5 56 41 57 44 57.4', shade(c, -0.45), 1.3) + L('M40 55.8 L41.8 57.8 M42.4 56.6 L40.8 58.2', INK, 1.1) + buttons(32, [51.6], INK);
    },
    office: function (o) {
      return torso(o.shirt) + collarShirt(o.shirt, o.skin) + tie(o.accent) + L('M22 61 L26.5 61', shade(o.shirt, -0.3), 1.1) +
        P('M39 60 L45 60 L45 64.5 L39 64.5 Z', PAPER, ' stroke-width="1.1"') + F('M40 61.4 L44 61.4 L44 62.2 L40 62.2 Z', JADE) + L('M40.8 60 L39.4 51.6', JADE, 1);
    },
    singlet: function (o) { // 阿伯白背心
      var s = torso(o.skin) + P('M18.5 73 L20.2 56 C20.6 52.6 22.4 51.6 24.6 51.2 C26.6 56.4 37.4 56.4 39.4 51.2 C41.6 51.6 43.4 52.6 43.8 56 L45.5 73 Z', '#F7F6F0');
      return s + L('M26 59 L26 73 M30 60 L30 73 M34 60 L34 73 M38 59 L38 73', '#D8D6CC', 0.8);
    },
    oldshirt: function (o) { // 阿伯短袖恤衫 + 口袋 + 原子笔
      var c = o.cloth;
      return torso(c) + collarShirt(c, o.skin, true) + P('M36.5 58.5 L43 58.5 L43 64 L36.5 64 Z', shade(c, 0.1), ' stroke-width="1.1"') +
        L('M38.2 56.2 L38.2 60.5', '#3B6FB6', 1.6) + buttons(32, [62, 67], shade(c, -0.45));
    },
    floral: function (o) { // 师奶碎花衫 + 小圆领
      var c = o.cloth;
      return torso(c) + P('M26.4 50.7 C28 55.2 36 55.2 37.6 50.7 Z', o.skin) +
        P('M25.6 50.6 C26 55.6 31 56 32 54.6 C31 53.4 28.4 52.6 27.4 50.4 Z', PAPER, ' stroke-width="1.2"') +
        P('M38.4 50.6 C38 55.6 33 56 32 54.6 C33 53.4 35.6 52.6 36.6 50.4 Z', PAPER, ' stroke-width="1.2"') +
        flowers([PAPER, shade(c, -0.25)], [[18, 62], [25, 67], [40, 64], [47, 60], [33, 70], [21, 57]]);
    },
    polo: function (o) { // 的士司机 polo + 颈上白毛巾
      var c = o.cloth;
      var s = torso(c) + P('M30 50.6 L34 50.6 L34 58 L30 58 Z', shade(c, -0.12), ' stroke-width="1.1"') + buttons(32, [54, 56.6], PAPER);
      s += P('M23.2 50.4 C24.6 56 24.4 62 23.6 66.4 L28.6 66.6 C28.8 61 28.8 55.6 28.2 50.9 Z', '#FBFBF6');
      s += P('M40.8 50.4 C39.4 56 39.6 62 40.4 66.4 L35.4 66.6 C35.2 61 35.2 55.6 35.8 50.9 Z', '#FBFBF6');
      s += F('M23.8 63.2 L28.7 63.4 L28.7 64.6 L23.7 64.4 Z', '#7FA9DC') + F('M35.3 63.4 L40.2 63.2 L40.3 64.4 L35.3 64.6 Z', '#7FA9DC');
      return s;
    },
    hawaii: function (o) { // 游客花恤衫 + 相机
      var c = o.cloth;
      var s = torso(c) + collarShirt(c, o.skin, true) + flowers([PAPER, '#F39DB3'], [[18, 60], [44, 58], [24, 68], [41, 69], [48, 66]]);
      s += L('M22 51.8 C24 57 27 60 28.5 61', '#3B2A24', 1.4) + L('M42 51.8 C40 57 37 60 35.5 61', '#3B2A24', 1.4);
      s += P('M25.5 59.5 L38.5 59.5 C39.4 59.5 40 60.1 40 61 L40 67 C40 67.9 39.4 68.5 38.5 68.5 L25.5 68.5 C24.6 68.5 24 67.9 24 67 L24 61 C24 60.1 24.6 59.5 25.5 59.5 Z', '#39414D');
      s += P('M27 58 L30.5 58 L31 59.5 L26.5 59.5 Z', '#39414D', ' stroke-width="1.1"');
      s += C(32, 64, 3.4, '#8C96A3') + C(32, 64, 1.8, '#20262E', NS) + C(31.2, 63.2, 0.7, PAPER, NS) + F('M36 61 L38.4 61 L38.4 62.4 L36 62.4 Z', YOLK);
      return s;
    },
    cardigan: function (o) { // 食评家：樽领 + 开胸冷衫
      var c = o.cloth, inner = '#EFE6D2';
      var s = torso(c) + P('M26 50.6 L32 50.4 L38 50.6 L35 73 L29 73 Z', inner) + P('M27.4 49.8 C29 52.6 35 52.6 36.6 49.8 L36.4 52.8 C34.6 54.6 29.4 54.6 27.6 52.8 Z', shade(inner, -0.08), ' stroke-width="1.2"');
      s += L('M27.2 53 L29.6 73', null, 1.3) + L('M36.8 53 L34.4 73', null, 1.3) + buttons(29, [60, 66], shade(c, -0.4));
      return s;
    },
    hoodie: function (o) { // 网红卫衣
      var c = o.cloth;
      var s = P('M20 55 C19 47 45 47 44 55 Z', shade(c, -0.12)) + torso(c) + P('M25.6 50.8 C28 55 36 55 38.4 50.8 Z', o.skin);
      s += P('M24.6 50.4 C26 56.4 38 56.4 39.4 50.4 L41.4 52.2 C39 59 25 59 22.6 52.2 Z', shade(c, 0.1), ' stroke-width="1.3"');
      s += L('M29.4 57.6 L29 63.4 M34.6 57.6 L35 63.4', PAPER, 1.2) + C(29, 64, 0.9, PAPER, NS) + C(35, 64, 0.9, PAPER, NS);
      s += P('M24 66 L40 66 L40 73 L24 73 Z', shade(c, -0.06), ' stroke-width="1.2"');
      return s;
    },
    suitgold: function (o) { // 富商：开领西装 + 金链
      var s = suitJacket(o.jacket, '#FBF7EC', true) + P('M28.6 50.6 L32 58.6 L35.4 50.6 Z', o.skin);
      s += L('M27.6 51.6 C28.6 58.4 35.4 58.4 36.4 51.6', YOLK, 2.4) + L('M27.6 51.6 C28.6 58.4 35.4 58.4 36.4 51.6', '#B07B12', 0.7, ' stroke-dasharray="1.2 1"');
      s += P('M30.6 57.2 L33.4 57.2 L32 60.4 Z', YOLK, ' stroke-width="1"');
      s += P('M39.6 59.6 L44.4 59.6 L43.6 56.6 L42 58.4 L40.6 56.8 Z', YOLK, ' stroke-width="1"');
      return s;
    },
    suittie: function (o) { // 老板 / 经理：西装领带
      var s = suitJacket(o.jacket, '#FBFBF6') + P('M28.6 50.6 L32 55 L35.4 50.6 Z', o.skin);
      s += P('M27.2 50.4 L32 55.2 L28.6 56.4 Z', '#FBFBF6', ' stroke-width="1.1"') + P('M36.8 50.4 L32 55.2 L35.4 56.4 Z', '#FBFBF6', ' stroke-width="1.1"');
      s += P('M30.8 55 L33.2 55 L32.8 57.2 L31.2 57.2 Z', o.accent, ' stroke-width="1.1"') + P('M31.2 57.2 L32.8 57.2 L33.6 63 L32 64.6 L30.4 63 Z', o.accent, ' stroke-width="1.1"');
      if (o.pin) s += C(41.5, 58.5, 1.5, YOLK, ' stroke-width="1"');
      else s += P('M39.8 59.6 L44.2 59.6 L43.4 57 L41.8 58.6 L40.6 57.2 Z', PAPER, ' stroke-width="1"');
      return s;
    },
    leather: function (o) { // 明星皮褛
      var jc = '#2C2F3A';
      var s = torso(jc) + P('M27 50.6 L32 50.4 L37 50.6 L35.6 73 L28.4 73 Z', o.cloth) + P('M26.4 50.7 C28 54.4 36 54.4 37.6 50.7 Z', o.skin);
      s += P('M26.6 50.2 L28.4 73 L24 73 L21.4 56 L24.4 55 L22.6 51.6 Z', '#3B3F4D') + P('M37.4 50.2 L35.6 73 L40 73 L42.6 56 L39.6 55 L41.4 51.6 Z', '#3B3F4D');
      s += L('M44 59 L47.6 58.2', '#9AA3B4', 1.1) + C(45.6, 64, 0.9, '#C9D0DB', NS);
      return s;
    },
    tail: function (o) { // 评审燕尾服 + 领结
      var s = suitJacket('#2A2D3A', '#FBFBF6') + P('M28.6 50.6 L32 55 L35.4 50.6 Z', o.skin) + bowtie(TOMATO) + buttons(32, [58.5, 61.5], INK);
      s += P('M39.8 59.6 L44.2 59.6 L43.4 57 L41.8 58.6 L40.6 57.2 Z', YOLK, ' stroke-width="1"');
      return s;
    },
    vest: function (o) { // 伙计：白衬衫 + 黑马甲 + 红领结
      var sh = '#FBFBF6', vc = '#2E3642';
      var s = torso(sh) + P('M28 50.6 L32 53.6 L36 50.6 Z', o.skin);
      s += P('M9.6 73 C9.6 62 13 55 20 52.2 L23.6 51.4 L32 64.6 L32 73 Z', vc) + P('M54.4 73 C54.4 62 51 55 44 52.2 L40.4 51.4 L32 64.6 L32 73 Z', vc);
      s += F('M13 60 C14 56 17 53.6 20 52.4 L21 54 C18 55.4 15.4 57.6 14.4 61 Z', '#48525F');
      s += buttons(33.8, [66.4, 70.2], YOLK) + bowtie(TOMATO);
      s += L('M38 61 L42.6 61', '#8C96A3', 1.2);
      return s;
    },
    chef: function (o) { // 厨师白衫：双排扣 + 红颈巾
      var c = '#FBFBF6';
      var s = torso(c) + P('M27 50.4 L37 50.4 L37 53.2 C34 54.2 30 54.2 27 53.2 Z', '#EDEEE8');
      s += L('M37.2 53.4 C36.4 60 36.4 66.6 37.2 73', '#C9CCC2', 1.3);
      s += buttons(28.4, [58, 63.6, 69.2], '#B9BDB2') + buttons(41.6, [58, 63.6, 69.2], '#B9BDB2');
      s += P('M28.6 52.6 L35.4 52.6 L34 56.2 L32 57.6 L30 56.2 Z', TOMATO, ' stroke-width="1.2"') + P('M32 56.6 L30.6 61.6 L32.2 60.8 L33.4 62 Z', TOMATO, ' stroke-width="1.1"');
      return s;
    },
    apron: function (o) { // 水吧师傅：条纹衫 + 围裙 + 肩上毛巾
      var c = o.cloth;
      var s = torso(c) + P('M26.4 50.7 C28 55.2 36 55.2 37.6 50.7 Z', o.skin) + L('M26.4 50.9 C28 55.6 36 55.6 37.6 50.9', shade(c, -0.3), 2);
      s += L('M13 62 L51 62 M11 68 L53 68', shade(c, 0.35), 1.4, NS.replace('stroke="none"', 'opacity=".9"'));
      s += L('M24.6 57 L27.4 51.4 M39.4 57 L36.6 51.4', '#1A4E41', 1.6);
      s += P('M23.4 57 L40.6 57 L42 73 L22 73 Z', JADE) + P('M28 62.6 L36 62.6 L36 67.4 L28 67.4 Z', shade(JADE, 0.15), ' stroke-width="1.1"');
      s += E(32, 60, 1.4, 1.9, YOLK, NS) + L('M32 58.4 C31.4 59.6 32.6 60.6 32 61.6', '#8B5A2B', 0.7);
      s += P('M12.6 57.6 C14 53.6 17.4 51.4 21.4 51 L23 55 C19.8 55.8 17.4 58 16.6 61.4 Z', PAPER, ' stroke-width="1.2"') + L('M14.4 56.4 L18.4 58.6', '#7FA9DC', 1);
      return s;
    },
    cashier: function (o) { // 收银：衬衫 + 丝带 + 工牌
      var c = o.shirt;
      var s = torso(c) + collarShirt(c, o.skin) + P('M32 55.2 L29.4 60 L31.2 59.4 L32 61 Z', o.accent, ' stroke-width="1"') + P('M32 55.2 L34.6 60 L32.8 59.4 L32 61 Z', o.accent, ' stroke-width="1"') + C(32, 55.6, 1.2, o.accent, ' stroke-width="1"');
      s += P('M37.4 58.6 L46 58.6 L46 63.4 L37.4 63.4 Z', YOLK, ' stroke-width="1.2"') + F('M38.6 60 L41 60 L41 62.2 L38.6 62.2 Z', PAPER) + F('M41.8 60.2 L45 60.2 L45 60.9 L41.8 60.9 Z', INK) + F('M41.8 61.6 L44.2 61.6 L44.2 62.2 L41.8 62.2 Z', INK, ' opacity=".6"');
      return s;
    },
    jacket: function (o) { // 打包员：外卖外套 + 斜孭袋带
      var c = YOLK;
      var s = torso(c) + P('M27 50.2 L37 50.2 L37.6 53.6 C34 55 30 55 26.4 53.6 Z', JADE, ' stroke-width="1.3"');
      s += L('M32 54.4 L32 73', shade(c, -0.4), 1.2) + L('M32.9 56 L32.9 57.4 M32.9 59.6 L32.9 61', shade(c, -0.4), 0.9);
      s += P('M18.4 52.6 L22.6 51 L46.6 72.4 L41.2 73.4 Z', '#2E7D66', ' stroke-width="1.3"') + P('M29.8 60 L33.8 60 L33.8 63.4 L29.8 63.4 Z', '#B9BDB2', ' stroke-width="1"');
      return s;
    },
    smock: function (o) { // 清洁：罩衫
      var c = '#86B8DC';
      var s = torso(c) + P('M27.6 50.6 L32 57.2 L36.4 50.6 Z', o.skin) + L('M27.6 50.6 L32 57.2 L36.4 50.6', PAPER, 1.4);
      s += P('M37 60 L44 60 L44 66 L37 66 Z', shade(c, 0.15), ' stroke-width="1.1"') + L('M39 58 L39.6 61.6 M41.4 58 L41.4 61.6', '#F39DB3', 1.4);
      return s;
    }
  };

  /* ---------- hair ---------- */
  function hl(hc) { return shade(hc, 0.28); }
  var HAIRS = {
    short: {
      front: function (hc) {
        return P('M15.4 31 C13.6 19 21 11.4 32 11.4 C43 11.4 50.6 19 48.6 31 C47.6 27 46.4 24.4 44.8 23 C40.6 24.6 34.8 24.2 30 21.4 C27.8 24 23 25.6 19 25 C17.4 27 16.2 29 15.4 31 Z', hc) +
          F('M21.6 16.8 C25 14.2 30 13.4 34 14.2 C30 14.6 25.6 15.8 22.8 18 Z', hl(hc));
      }
    },
    spiky: {
      front: function (hc) {
        return P('M15.4 31 C14 22 15.8 16.4 19.8 13.2 L21.8 8.8 L25 12 L28.8 7.4 L32 11 L36 7.4 L39 12 L43 9.4 L44.2 13.8 C48.4 17 50.2 23 48.6 31 C47.4 27 45.8 24.2 43.6 22.4 L41 25 L38 22 L35 25.4 L32 22 L29 25.4 L26 22 L23 25 L20.4 23 C18 25.4 16.4 28 15.4 31 Z', hc) +
          F('M23 15 L26 12.6 L25.6 15.4 L29.6 12 L29 15 Z', hl(hc));
      }
    },
    ponytail: {
      back: function (hc) {
        return P('M41 13.6 C53 11 58.6 22 56 35 C54.6 42 51.6 47 47.6 50 C49.8 42 50 32 45.6 23.6 Z', hc) + F('M50 18 C54 22 55 28 54 33 C53.2 27 52 22 49 19 Z', hl(hc));
      },
      front: function (hc, o) {
        return P('M15.4 32 C13.6 19 21 11.4 32 11.4 C43 11.4 50.6 19 48.6 32 C47.2 26 45 22.4 42 20.4 C37 25 28 27 20 26 C18 28 16.6 30 15.4 32 Z', hc) +
          F('M22 16.6 C26 14 31 13.4 35 14.2 C31 14.8 26.4 16 23.2 18.2 Z', hl(hc)) + E(45.2, 15.6, 2.4, 2.6, o.accent, ' stroke-width="1.3"');
      }
    },
    bun: {
      back: function (hc) { return C(32, 10.2, 6.8, hc) + F('M28.4 7.6 C30 5.6 33 5.4 34.8 6.6 C32.6 6.6 30.6 7.2 29.4 8.6 Z', hl(hc)); },
      front: function (hc, o) {
        return P('M15.4 31 C13.6 19 21 12 32 12 C43 12 50.6 19 48.6 31 C47 26 44 22 38 21 C35 21 33 22.4 32 24 C31 22.4 29 21 26 21 C20 22 17 26 15.4 31 Z', hc) +
          P('M27.6 13.4 C30 14.6 34 14.6 36.4 13.4 L36 15.6 C34 16.6 30 16.6 28 15.6 Z', o.accent, ' stroke-width="1.2"') +
          F('M20 20 C21.6 17 24.6 15.6 27 15.4 C24.6 16.8 22.6 18.6 21.4 21 Z', hl(hc));
      }
    },
    curly: {
      back: function (hc) { return blobs([[15.4, 33, 5], [48.6, 33, 5], [16.4, 39.6, 4.4], [47.6, 39.6, 4.4]], hc); },
      front: function (hc) {
        return blobs([[17.6, 28, 5.2], [17.4, 21.4, 5.4], [21, 15.6, 5.6], [27, 12.2, 5.6], [33, 11.2, 5.8], [39, 12.4, 5.6], [44, 16, 5.6], [47, 22, 5.4], [46.6, 28.4, 5.2],
          [32, 17, 9], [21.8, 22.2, 4], [27.4, 20.6, 4.1], [33, 20.2, 4.1], [38.6, 21, 4], [43, 23, 3.8]], hc) +
          F('M24 12 C26 10.4 28.4 10 30 10.6 C28 11 26 11.8 24.8 13 Z', hl(hc)) + F('M36 10.4 C38 10 40 10.6 41 11.6 C39.4 11.4 37.8 11.2 36.6 11.6 Z', hl(hc));
      }
    },
    bald: {
      front: function (hc, o) {
        var s = F('M22.4 18.6 C24 16.6 27 15.8 29 16 C27 16.8 25 18 23.8 19.8 Z', '#FFFFFF', ' opacity=".55"');
        s += P('M16.2 35 C14.4 28.6 16 23.4 19.8 21.8 C18.8 26 19.6 31 20.8 34.6 Z', hc) + P('M47.8 35 C49.6 28.6 48 23.4 44.2 21.8 C45.2 26 44.4 31 43.2 34.6 Z', hc);
        s += L('M25.6 16.6 C29 15 34 15 38.4 16.8', shade(hc, -0.2), 1, ' opacity=".7"');
        return s;
      }
    },
    bob: {
      back: function (hc) { return P('M14 30 C12 16 21 10 32 10 C43 10 52 16 50 30 L51 43.6 C47.6 45.6 44.4 45 42.4 43 L21.6 43 C19.6 45 16.4 45.6 13 43.6 Z', hc); },
      front: function (hc) {
        return P('M16 30 C15 18 22 11.4 32 11.4 C42 11.4 49 18 48 30 C47.6 27.4 47 25.6 46.4 25 L17.6 25 C17 25.6 16.4 27.4 16 30 Z', hc) +
          L('M24 25 L24.6 21.4 M31 25 L31.2 21 M38 25 L37.6 21.4', shade(hc, -0.35), 1) + F('M21 17 C24.6 14 30 13 35 13.8 C30 14.6 25.6 16 22.4 18.4 Z', hl(hc));
      }
    },
    long: {
      back: function (hc) { return P('M14 30 C12 16 21 10 32 10 C43 10 52 16 50 30 L50 42 L14 42 Z', hc); },
      strands: function (hc) {
        return P('M16.6 30 C14.6 42 14.4 52 12.4 61 C16 63 19.6 62.4 22 59.4 C21 51 20.6 42.4 20.8 34 Z', hc) + P('M47.4 30 C49.4 42 49.6 52 51.6 61 C48 63 44.4 62.4 42 59.4 C43 51 43.4 42.4 43.2 34 Z', hc) +
          L('M17.6 44 C17.2 50 16.4 55 15.4 59', shade(hc, 0.25), 1, ' opacity=".8"') + L('M46.4 44 C46.8 50 47.6 55 48.6 59', shade(hc, 0.25), 1, ' opacity=".8"');
      },
      front: function (hc) {
        return P('M15.6 31 C13.6 19 21 11.4 32 11.4 C43 11.4 50.4 19 48.4 31 C46.6 24.6 42 20.4 35.6 19.6 C35 23 33 25.6 30.6 27 C31.4 24.6 31.6 22 31.4 19.8 C24.4 20.6 18.6 24.4 15.6 31 Z', hc) +
          F('M21 17 C24.6 14 30 13 35 13.8 C30 14.6 25.6 16 22.4 18.4 Z', hl(hc));
      }
    }
  };

  /* ---------- hats / glasses / props ---------- */
  var HATS = {
    flatcap: function () { // 阿伯鸭舌帽（格仔呢）
      var c = '#8B7358';
      return P('M15 25 C14.6 15 22.6 10.4 32.6 10.4 C42.6 10.4 49.4 15 49.2 22.6 C49 24.6 47.4 25.4 45 25.4 L19 25.6 C17 25.6 15 25.8 15 25 Z', c) +
        L('M20 14.6 L22 25 M27 11.4 L28 25 M34 11 L34.6 25 M41 12.4 L40.6 25 M16.6 19 L48.4 18.6', shade(c, 0.2), 0.8, ' opacity=".7"') +
        P('M14.2 25.2 C20 29.4 34 29.8 40.6 26 C36 24.6 20 24.2 14.2 25.2 Z', shade(c, -0.2)) + C(32.6, 10.8, 1.4, shade(c, -0.2), ' stroke-width="1"');
    },
    redcap: function () { return baseball('#E0503A', '#FBFBF6'); },
    yolkcap: function () { return baseball(YOLK, JADE); },
    bucket: function () { // 游客渔夫帽
      var c = '#E9D39A';
      return P('M19.4 22 C19.4 12.6 25 9.6 32 9.6 C39 9.6 44.6 12.6 44.6 22 Z', c) + P('M19.4 18.6 C26 20 38 20 44.6 18.6 L44.6 22 L19.4 22 Z', '#7FA9DC', ' stroke-width="1.2"') +
        P('M10.6 24.6 C10.6 20.6 20 19.6 32 19.6 C44 19.6 53.4 20.6 53.4 24.6 C53.4 27.4 44 26.6 32 26.6 C20 26.6 10.6 27.4 10.6 24.6 Z', shade(c, -0.08)) +
        L('M13.4 24.4 C20 23 44 23 50.6 24.4', shade(c, -0.3), 0.8, ' stroke-dasharray="1.4 1.2"');
    },
    tophat: function () {
      var c = '#2A2D3A';
      return P('M21.6 2.4 L42.4 2.4 L41.4 17.6 L22.6 17.6 Z', c) + F('M24 3.8 L27 3.8 L26.2 16 L24.2 16 Z', '#434858') + P('M22.2 12.6 L41.8 12.6 L41.5 16.4 L22.5 16.4 Z', TOMATO, ' stroke-width="1.2"') +
        E(32, 18, 16, 3.3, c) + F('M18.6 17.6 C24 16.2 40 16.2 45.4 17.6 C40 18.4 24 18.4 18.6 17.6 Z', '#434858');
    },
    toque: function () { // 高厨师帽
      var c = '#FFFFFF';
      return blobs([[23, 10.6, 6.6], [32, 7.2, 7.6], [41, 10.6, 6.6], [27.4, 13, 6], [36.6, 13, 6]], c) +
        P('M18.8 14.4 L45.2 14.4 L45.2 23 C38 24.6 26 24.6 18.8 23 Z', c) + L('M25 15 L25.2 23.6 M32 15 L32 24.2 M39 15 L38.8 23.6', '#D6DAD2', 1.1) +
        F('M26 4.6 C28.6 2.6 32 2.4 34.4 3.4 C31.6 3.6 29.2 4.4 27.4 6 Z', '#E6EAE2');
    },
    scarf: function () { // 清洁阿姐头巾
      var c = '#F39DB3';
      return P('M15 27 C14 16 22 10.6 32 10.6 C42 10.6 50 16 49 27 C44 23.4 38 22.4 32 22.4 C26 22.4 20 23.4 15 27 Z', c) +
        C(19, 15.6, 1.1, PAPER, NS) + C(28, 13, 1.1, PAPER, NS) + C(37, 13.4, 1.1, PAPER, NS) + C(44, 17, 1.1, PAPER, NS) + C(32, 18, 1.1, PAPER, NS) +
        P('M47.6 20 C51.6 18 54.4 19 55.4 21.6 C53 22.4 50.4 22.4 48.6 22 Z', c) + P('M47.8 21.6 C51 23.6 52.4 26.4 51.8 29 C49.6 27.4 48.2 25 47.4 23 Z', shade(c, -0.1));
    }
  };
  function baseball(c, logo) {
    return P('M15.6 25 C15.6 15 23 10.4 32 10.4 C41 10.4 48.4 15 48.4 25 Z', c) + L('M32 10.6 L32 25 M22.6 13 C20.6 17 20 21 20.4 25 M41.4 13 C43.4 17 44 21 43.6 25', shade(c, -0.22), 1) +
      C(32, 10.8, 1.4, shade(c, -0.2), ' stroke-width="1"') + P('M28.6 17 L35.4 17 L35.4 21 L28.6 21 Z', logo, ' stroke-width="1"') +
      P('M14.8 25.2 C22 22.6 42 22.6 49.2 25.2 C50.4 27.2 49.4 28.6 47.2 28.4 C40 26.6 24 26.6 16.8 28.4 C14.6 28.6 13.6 27.2 14.8 25.2 Z', shade(c, -0.18));
  }
  var GLASSES = {
    reading: function () { // 老花镜：低挂鼻梁
      return '<rect x="20.8" y="31" width="9" height="5.8" rx="2.4" fill="#FFFFFF" fill-opacity=".3" stroke-width="1.3"/><rect x="34.2" y="31" width="9" height="5.8" rx="2.4" fill="#FFFFFF" fill-opacity=".3" stroke-width="1.3"/>' +
        L('M29.8 33.2 C31 32.2 33 32.2 34.2 33.2', null, 1.2) + L('M20.8 32.6 L17 31.2 M43.2 32.6 L47 31.2', null, 1.1);
    },
    round: function () {
      return C(25.6, 32, 4.4, '#FFFFFF', ' fill-opacity=".28" stroke-width="1.4"') + C(38.4, 32, 4.4, '#FFFFFF', ' fill-opacity=".28" stroke-width="1.4"') +
        L('M30 31.2 C31.2 30.2 32.8 30.2 34 31.2', null, 1.3) + L('M21.2 31 L17 29.6 M42.8 31 L47 29.6', null, 1.1) + F('M23.2 30.2 L25 28.6 L25.6 29.2 L23.8 30.8 Z', '#FFFFFF', ' opacity=".9"');
    },
    shades: function () {
      var g = '#1F2430';
      return P('M20 29 L30 29 C30.4 33 29 36.2 25.4 36.2 C22 36.2 20.2 33.6 20 29 Z', g) + P('M34 29 L44 29 C43.8 33.6 42 36.2 38.6 36.2 C35 36.2 33.6 33 34 29 Z', g) +
        L('M30 30 C31.2 29.2 32.8 29.2 34 30', null, 1.4) + L('M20 29.4 L16.8 28.4 M44 29.4 L47.2 28.4', null, 1.2) +
        F('M21.6 30.4 L24.6 30.4 L22.4 33.8 Z', '#FFFFFF', ' opacity=".35"') + F('M35.6 30.4 L38.6 30.4 L36.4 33.8 Z', '#FFFFFF', ' opacity=".35"');
    },
    monocle: function () {
      return C(38.4, 32, 4.4, '#FFFFFF', ' fill-opacity=".25" stroke="#B07B12" stroke-width="1.6"') + L('M42 34.4 C45 40 46 46 44.6 52', YOLK, 1, ' stroke-dasharray="1.2 .9"') + F('M36 30 L37.8 28.6 L38.3 29.2 L36.6 30.6 Z', '#FFFFFF');
    }
  };
  function hand(x, y, skin) { return C(x, y, 3.3, skin) + F('M' + (x - 1.6) + ' ' + (y - 1.8) + ' q1.4 -.8 2.6 .1', shade(skin, 0.4), ' opacity=".8"'); }
  var PROPS = {
    backpack: function (o) {
      var c = o.accent;
      return L('M17.4 54.2 C19.4 59 20.2 65 20.2 73', shade(c, -0.35), 4.6) + L('M17.4 54.2 C19.4 59 20.2 65 20.2 73', c, 3) +
        L('M46.6 54.2 C44.6 59 43.8 65 43.8 73', shade(c, -0.35), 4.6) + L('M46.6 54.2 C44.6 59 43.8 65 43.8 73', c, 3) +
        C(19.8, 63, 1, '#B9BDB2', ' stroke-width="1"') + C(44.2, 63, 1, '#B9BDB2', ' stroke-width="1"');
    },
    basket: function (o) { // 菜篮 + 白菜 + 葱
      var w = '#D6A15C';
      return L('M52 47 L54.4 60', '#6FA84E', 2.2) + C(51.8, 46.4, 1.4, '#9ED17B', ' stroke-width="1"') +
        P('M41 55 C40 50 43 47.6 45.4 49.6 C46 47 49.6 46.6 50.4 49.6 C52.6 48.6 54.6 51 53.4 55 Z', '#8FCB74') + L('M45.6 50.4 L46.4 55 M50 50 L49.4 55', '#5E9A45', 0.9) +
        L('M41.6 56 C41.6 48.4 55.4 48.4 55.4 56', shade(w, -0.3), 1.6) +
        P('M39.6 55 L57.4 55 L55.6 67 L41.4 67 Z', w) + L('M40.4 59 L56.8 59 M41 63 L56.2 63 M44.6 55 L45 67 M48.6 55 L48.6 67 M52.6 55 L52.2 67', shade(w, -0.25), 0.9);
    },
    notebook: function (o) {
      return '<g transform="rotate(-10 47 58)">' + P('M41.4 51 L52.6 51 L52.6 64 L41.4 64 Z', PAPER) + F('M41.4 51 L52.6 51 L52.6 53.4 L41.4 53.4 Z', TOMATO) +
        L('M43.4 56.4 L50.6 56.4 M43.4 59 L50.6 59 M43.4 61.4 L48.4 61.4', '#9FB5AD', 0.9) + '</g>' +
        L('M52.6 49 L46.4 60.4', '#3B6FB6', 2) + hand(45.2, 62.4, o.skin);
    },
    phone: function (o) { // 自拍手机
      return L('M49.4 62 C52.4 56 53.4 51 52.4 46', INK, 7.4) + L('M49.4 62 C52.4 56 53.4 51 52.4 46', shade(o.cloth, -0.06), 4.2) +
        '<g transform="rotate(10 52 36)">' + '<rect x="46.6" y="27.4" width="10.6" height="17" rx="2.4" fill="#F39DB3"/>' + C(49.4, 30.4, 1.2, '#20262E', ' stroke-width="1"') + C(49.4, 30.4, .4, '#FFFFFF', NS) + '</g>' +
        hand(51.2, 45.6, o.skin) + F('M55 22 L56 24.2 L58.4 25 L56 25.8 L55 28 L54 25.8 L51.6 25 L54 24.2 Z', YOLK, ' stroke="none"');
    },
    briefcase: function () {
      var c = '#8A5A36';
      return L('M8.6 56 C8.6 52.6 14.4 52.6 14.4 56', INK, 1.5) + P('M4.6 56 L18.4 56 C19.4 56 20 56.6 20 57.6 L20 70 L3 70 L3 57.6 C3 56.6 3.6 56 4.6 56 Z', c) +
        L('M3 61.4 L20 61.4', shade(c, -0.3), 1) + P('M10 60 L13 60 L13 63 L10 63 Z', YOLK, ' stroke-width="1"');
    },
    towelShoulder: function () { return ''; }
  };

  /* ---------- face ---------- */
  function eyesOpen(small) {
    var ry = small ? 2.2 : 2.9, rx = small ? 1.8 : 2.3, s = '';
    [25.6, 38.4].forEach(function (x) {
      s += E(x, 32.2, rx, ry, '#2B2320', NS) + E(x, 33.4, rx * 0.8, ry * 0.45, '#6B4A3A', NS) + C(x + 0.8, 31, small ? 0.7 : 0.95, '#FFFFFF', NS) + C(x - 0.7, 33.8, 0.45, '#FFFFFF', ' stroke="none" opacity=".8"');
    });
    return s;
  }
  function face(o, mood) {
    var s = '', brow = o.old ? '#8C857C' : shade(o.hair, -0.1), m = mood;
    var blushOp = m === 'happy' || m === 'eating' ? 0.62 : m === 'angry' ? 0 : 0.45;
    // blush
    s += E(21.8, 36.6, 2.9, 1.7, '#FF8C7A', ' stroke="none" opacity="' + blushOp + '"') + E(42.2, 36.6, 2.9, 1.7, '#FF8C7A', ' stroke="none" opacity="' + blushOp + '"');
    if (m === 'angry') s += E(32, 33, 14, 9.6, TOMATO, ' stroke="none" opacity=".2"') + E(21.8, 36.6, 3.4, 2, TOMATO, ' stroke="none" opacity=".55"') + E(42.2, 36.6, 3.4, 2, TOMATO, ' stroke="none" opacity=".55"');
    if (o.freckle) s += C(21, 35.2, .45, '#B96A4A', NS) + C(22.6, 35.8, .45, '#B96A4A', NS) + C(43, 35.2, .45, '#B96A4A', NS) + C(41.4, 35.8, .45, '#B96A4A', NS);
    // eyes
    if (m === 'happy' || m === 'eating') s += L('M22.8 33 Q25.6 29.6 28.4 33 M35.6 33 Q38.4 29.6 41.2 33', '#2B2320', 1.9);
    else if (m === 'sleepy') s += L('M22.8 32 Q25.6 34.4 28.4 32 M35.6 32 Q38.4 34.4 41.2 32', '#2B2320', 1.7) + L('M22.4 31.4 l-1 -.6 M41.6 31.4 l1 -.6', '#2B2320', 1);
    else s += eyesOpen(m === 'angry');
    if (o.old && m !== 'sleepy') s += L('M20.4 31.6 l-1.6 -.6 M20.6 33.4 l-1.6 .2 M43.6 31.6 l1.6 -.6 M43.4 33.4 l1.6 .2', null, 0.8, ' opacity=".5"');
    // brows
    if (m === 'angry') s += L('M22 27 L28.6 29.6 M42 27 L35.4 29.6', brow, 2);
    else if (m === 'wait') s += L('M23 27.4 Q25.6 26.6 28 27.8 M36 27.8 Q38.4 26.6 41 27.4', brow, o.old ? 2 : 1.4);
    else if (m === 'sleepy') s += L('M23 28.4 Q25.6 28 28 28.6 M36 28.6 Q38.4 28 41 28.4', brow, o.old ? 2 : 1.4);
    else s += L('M23.2 27.6 Q25.6 26 28 27.2 M36 27.2 Q38.4 26 40.8 27.6', brow, o.old ? 2 : 1.4);
    // nose
    s += L('M31.4 35.8 Q32 36.6 32.7 35.9', shade(o.skin, -0.35), 1.1);
    // mouth
    if (m === 'happy') s += P('M28.4 38.4 Q32 44.4 35.6 38.4 Z', '#9E3B30', ' stroke-width="1.4"') + F('M30.2 41.2 Q32 39.8 33.8 41.2 Q32 42.8 30.2 41.2 Z', '#F08A7E');
    else if (m === 'angry') s += L('M29 41 Q32 37.8 35 41', null, 1.6) + F('M30.6 39.6 L33.4 39.6 L33 40.2 L31 40.2 Z', '#FFFFFF', ' opacity=".0"');
    else if (m === 'eating') s += E(32, 40, 2.4, 2.1, '#9E3B30', ' stroke-width="1.4"') + F('M30.6 40.9 Q32 39.8 33.4 40.9 Q32 41.9 30.6 40.9 Z', '#F08A7E');
    else if (m === 'sleepy') s += E(32, 40, 1.2, 1, '#9E3B30', ' stroke-width="1.2"');
    else if (m === 'wait') s += L('M30 39.6 Q32 40.4 34 39.6', null, 1.5);
    else s += L('M29.6 38.8 Q32 41.2 34.4 38.8', null, 1.5);
    if (o.mustache) s += P('M27 38.4 C29 36 31.4 36.4 32 37.6 C32.6 36.4 35 36 37 38.4 C35 39.4 33.2 39 32 38.4 C30.8 39 29 39.4 27 38.4 Z', o.old ? '#BDB6AC' : o.hair, ' stroke-width="1.1"');
    return s;
  }
  function moodFx(mood) {
    if (mood === 'angry') return L('M47.4 12.2 Q49.4 12.2 49.4 10 M52.6 10 Q52.6 12.2 54.6 12.2 M54.6 15.6 Q52.6 15.6 52.6 17.8 M49.4 17.8 Q49.4 15.6 47.4 15.6', TOMATO, 1.9);
    if (mood === 'sleepy') return '<g fill="' + JADE + '" stroke="' + PAPER + '" stroke-width="2.2" paint-order="stroke" font-family="Rubik,system-ui,sans-serif" font-weight="800"><text x="46" y="16" font-size="8">z</text><text x="51" y="10" font-size="10">Z</text></g>' +
      C(35.6, 37.4, 2.2, '#BFE6F5', ' fill-opacity=".75" stroke="#6FB4D6" stroke-width="1"');
    if (mood === 'wait') return P('M49.6 20 C49.6 20 47.6 23.2 47.6 24.4 C47.6 25.6 48.5 26.4 49.6 26.4 C50.7 26.4 51.6 25.6 51.6 24.4 C51.6 23.2 49.6 20 49.6 20 Z', '#BFE6F5', ' stroke="#6FB4D6" stroke-width="1"');
    if (mood === 'happy') return F('M50 14 L51 16.4 L53.4 17.4 L51 18.4 L50 20.8 L49 18.4 L46.6 17.4 L49 16.4 Z', YOLK) + F('M12 20 L12.7 21.6 L14.3 22.3 L12.7 23 L12 24.6 L11.3 23 L9.7 22.3 L11.3 21.6 Z', YOLK);
    return '';
  }
  function chopsticks(skin) {
    return L('M20.4 53.4 L31 38.6', '#9A6232', 1.5) + L('M22.4 54 L32.6 39.6', '#9A6232', 1.5) + L('M31 38.6 C31.6 41 30.8 43 31.4 45', '#F6DE8A', 1.3, ' opacity=".95"') + hand(22.4, 51.4, skin);
  }

  /* ---------- type profiles ---------- */
  var ALLH = ['short', 'spiky', 'ponytail', 'bun', 'curly', 'bob', 'long'];
  function profile(type, r) {
    var o = {
      skin: pick(r, SKIN), hair: pick(r, HAIR), cloth: pick(r, CLOTH), accent: pick(r, [TOMATO, '#3E5C8A', JADE, '#8A4FA0', '#E08A1E']),
      shirt: pick(r, ['#FBFBF6', '#DDEBF7', '#F9E1E6', '#E6F0EA']), jacket: pick(r, ['#2F3A56', '#3A3F48', '#5B2E3A', '#2E4F46']),
      style: pick(r, ALLH), outfit: 'tee', hat: null, glasses: null, prop: null, fx: null
    };
    o.freckle = r() < 0.2;
    switch (type) {
      case 'student': o.outfit = r() < 0.5 ? 'school' : 'cheongsam'; o.style = pick(r, ['short', 'spiky', 'ponytail', 'bob', 'bun', 'long']); o.prop = 'backpack'; o.accent = pick(r, [TOMATO, '#3E5C8A', JADE]); o.freckle = r() < 0.4; break;
      case 'office': o.outfit = 'office'; o.style = pick(r, ['short', 'bob', 'ponytail', 'spiky', 'long']); o.accent = pick(r, [TOMATO, '#3E5C8A', '#8A4FA0', JADE]); break;
      case 'uncle': o.old = true; o.hair = pick(r, HAIR_OLD); o.style = pick(r, ['bald', 'short']); o.outfit = r() < 0.5 ? 'singlet' : 'oldshirt'; o.cloth = pick(r, ['#D9C9A3', '#A9C4D6', '#C9D8B6']);
        o.hat = r() < 0.7 ? 'flatcap' : null; o.glasses = 'reading'; o.mustache = r() < 0.35; o.freckle = false; break;
      case 'auntie': o.style = 'curly'; o.hair = pick(r, ['#3B2A24', '#5A2F2F', '#2A2220', '#6B4A3A']); o.outfit = 'floral'; o.cloth = pick(r, ['#F39DB3', '#B690D6', '#EE7B62', '#7FA9DC']); o.prop = 'basket'; o.freckle = false; break;
      case 'taxi': o.style = pick(r, ['short', 'spiky', 'bald']); o.outfit = 'polo'; o.cloth = pick(r, ['#6DBFA8', '#7FA9DC', '#F4C35A', '#8FCB74']); o.hat = 'redcap'; o.mustache = r() < 0.4; break;
      case 'couple': o.heart = true; o.outfit = 'tee'; o.cloth = pick(r, ['#F39DB3', '#7FA9DC', '#FBFBF6', '#B690D6']); break;
      case 'tourist': o.outfit = 'hawaii'; o.cloth = pick(r, ['#6DBFA8', '#F0A05A', '#7FA9DC', '#EE7B62']); o.hat = 'bucket'; break;
      case 'critic': o.outfit = 'cardigan'; o.cloth = pick(r, ['#8A5A36', '#5F82AE', '#6B8E5A', '#8A4FA0']); o.glasses = 'round'; o.prop = 'notebook'; o.style = pick(r, ['short', 'bob', 'bun', 'long']); break;
      case 'influencer': o.outfit = 'hoodie'; o.cloth = pick(r, ['#F39DB3', '#B690D6', '#9ED6E8', '#F4C35A']); o.prop = 'phone'; o.style = pick(r, ['long', 'bun', 'ponytail', 'bob']); o.hair = pick(r, ['#B27744', '#86532F', '#C98FB0', '#2A2220']); break;
      case 'tycoon': o.outfit = 'suitgold'; o.jacket = pick(r, ['#5B2E3A', '#2F3A56', '#3A2F24']); o.style = pick(r, ['short', 'bald']); o.hair = pick(r, ['#2A2220', '#A39C93']); o.mustache = r() < 0.4; o.freckle = false; break;
      case 'celebrity': o.outfit = 'leather'; o.cloth = pick(r, [TOMATO, '#FBFBF6', YOLK]); o.glasses = 'shades'; o.style = pick(r, ['long', 'spiky', 'bob', 'short']); o.hair = pick(r, ['#2A2220', '#B27744', '#E3C07A', '#5A3A28']); o.fx = 'stars'; o.freckle = false; break;
      case 'boss_banquet': o.outfit = 'suittie'; o.jacket = pick(r, ['#3A3F48', '#2F3A56', '#2E4F46']); o.style = pick(r, ['short', 'spiky', 'bob', 'bald']); o.prop = r() < 0.5 ? 'briefcase' : null; o.freckle = false; break;
      case 'gourmet_judge': o.outfit = 'tail'; o.hat = 'tophat'; o.glasses = 'monocle'; o.style = 'short'; o.mustache = true; o.hair = pick(r, ['#2A2220', '#A39C93', '#5A3A28']); o.freckle = false; break;
      // staff
      case 'waiter': o.outfit = 'vest'; o.style = pick(r, ['short', 'spiky', 'bob', 'ponytail']); break;
      case 'chef': o.outfit = 'chef'; o.hat = 'toque'; o.style = pick(r, ['short', 'spiky', 'bald']); o.mustache = r() < 0.4; break;
      case 'barista': o.outfit = 'apron'; o.cloth = pick(r, ['#7FA9DC', '#EE7B62', '#6DBFA8']); o.style = pick(r, ['short', 'bun', 'ponytail', 'spiky']); break;
      case 'cashier': o.outfit = 'cashier'; o.style = pick(r, ['bob', 'ponytail', 'bun', 'long', 'short']); o.accent = pick(r, [TOMATO, '#E08A1E', '#8A4FA0']); break;
      case 'packer': o.outfit = 'jacket'; o.hat = 'yolkcap'; o.style = pick(r, ['short', 'spiky', 'ponytail']); break;
      case 'manager': o.outfit = 'suittie'; o.pin = true; o.jacket = '#2E4F46'; o.accent = TOMATO; o.style = pick(r, ['short', 'bob', 'bun']); o.glasses = r() < 0.5 ? 'round' : null; break;
      case 'cleaner': o.outfit = 'smock'; o.hat = 'scarf'; o.style = pick(r, ['bob', 'curly', 'short']); break;
      default: o.outfit = 'tee';
    }
    if (o.style === 'bald' && !o.old && type !== 'chef') o.hair = pick(r, ['#2A2220', '#3B2A24']);
    return o;
  }

  /* ---------- assemble ---------- */
  function build(seed, type, mood) {
    var r = rng((Math.imul(seed | 0, 2654435761) ^ hashStr(String(type))) >>> 0);
    var o = profile(type, r);
    var H = HAIRS[o.style] || HAIRS.short, hc = o.hair;
    var s = '<g stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">';
    // 背后：头发后片
    var head = '';
    if (H.back) head += H.back(hc, o);
    // 身体
    var body = '';
    body += P('M27.4 40 L36.6 40 L36.6 53 L27.4 53 Z', o.skin); // neck
    body += F('M27.4 43 C30 47.6 34 47.6 36.6 43 L36.6 47.4 C34 49.4 30 49.4 27.4 47.4 Z', shade(o.skin, -0.2));
    body += (OUT[o.outfit] || OUT.tee)(o);
    if (o.prop === 'backpack') body += PROPS.backpack(o);
    if (H.strands) body += H.strands(hc);
    // 头
    var hd = '';
    hd += C(16.8, 32.4, 3.3, o.skin) + L('M16.2 31 Q15 32.4 16.4 34', shade(o.skin, -0.3), 1) + C(47.2, 32.4, 3.3, o.skin) + L('M47.8 31 Q49 32.4 47.6 34', shade(o.skin, -0.3), 1);
    hd += P(FACE, o.skin) + F('M24 44 C27 45.6 37 45.6 40 44 C37 47.4 27 47.4 24 44 Z', shade(o.skin, -0.18), ' opacity="0"');
    hd += face(o, mood);
    hd += H.front(hc, o);
    if (o.style === 'bun' || o.style === 'ponytail' || o.style === 'long' || o.style === 'bob') { /* front already has highlight */ }
    if (o.hat) hd += HATS[o.hat]();
    if (o.glasses) hd += GLASSES[o.glasses]();
    if (type === 'influencer') hd += F('M17.4 22.6 L18.4 24.8 L20.8 25.6 L18.4 26.4 L17.4 28.6 L16.4 26.4 L14 25.6 L16.4 24.8 Z', YOLK, ' stroke="' + INK + '" stroke-width="1"');
    var tilt = mood === 'sleepy' ? ' transform="rotate(-8 32 44)"' : mood === 'happy' ? ' transform="rotate(3 32 44)"' : '';
    s += '<g' + tilt + '>' + head + '</g>' + body + '<g' + tilt + '>' + hd + '</g>';
    // 道具
    if (o.prop && o.prop !== 'backpack' && PROPS[o.prop]) s += PROPS[o.prop](o);
    if (mood === 'eating') s += chopsticks(o.skin);
    if (o.fx === 'stars') s += F('M8 30 L9.2 33 L12.2 34.2 L9.2 35.4 L8 38.4 L6.8 35.4 L3.8 34.2 L6.8 33 Z', YOLK, ' stroke="' + INK + '" stroke-width="1"') + F('M56 42 L56.8 44 L58.8 44.8 L56.8 45.6 L56 47.6 L55.2 45.6 L53.2 44.8 L55.2 44 Z', YOLK, ' stroke="' + INK + '" stroke-width="1"');
    s += moodFx(mood);
    s += '</g>';
    return s;
  }

  var cache = {};
  var MOODS = { neutral: 1, happy: 1, angry: 1, eating: 1, sleepy: 1, wait: 1 };
  function person(opts) {
    opts = opts || {};
    var seed = opts.seed | 0, type = opts.type || 'passerby', mood = MOODS[opts.mood] ? opts.mood : 'neutral';
    var size = +opts.size || 40;
    var key = seed + '|' + type + '|' + mood;
    var core = cache[key];
    if (!core) core = cache[key] = build(seed, type, mood);
    return '<svg class="art-p art-m-' + mood + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 72" width="' + size + '" height="' + Math.round(size * 1.125 * 10) / 10 + '" aria-hidden="true" focusable="false">' + core + '</svg>';
  }

  /* ---------- table deco ---------- */
  var DECO = [
    // 0 茶杯 + 碟
    '<g stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round">' + E(12, 17, 10, 2.6, PAPER) + P('M5 8 L19 8 L17.6 15.4 C17.2 17 15.6 17.6 12 17.6 C8.4 17.6 6.8 17 6.4 15.4 Z', PAPER) + E(12, 8, 7, 1.8, '#C98A4B') +
      L('M18.8 10 C22.4 10 22.4 14.4 18 14.4', null, 1.4) + F('M6.6 11 L17.4 11 L17.2 12.4 L6.8 12.4 Z', '#6DBFA8') + '</g>',
    // 1 牙签筒 + 豉油樽
    '<g stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round">' + L('M5.6 5 L6 1.6 M7.4 5 L7.8 1 M9.2 5 L9 1.8', '#D6A15C', 1) + P('M4 5 L11 5 L10.4 17 L4.6 17 Z', '#E9EFF0') +
      P('M15 17 L15 10 C15 8 16.4 7 16.4 5.6 L16.4 3 L19.6 3 L19.6 5.6 C19.6 7 21 8 21 10 L21 17 Z', '#5A2F1E') + P('M16 1 L20 1 L20 3 L16 3 Z', TOMATO, ' stroke-width="1"') + F('M16 11 L20 11 L20 14 L16 14 Z', YOLK) + '</g>',
    // 2 餐牌立架
    '<g stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round">' + P('M4 17 L8 2 L20 2 L24 17 Z', PAPER) + F('M8.6 5 L19.4 5 L19.8 7 L8.2 7 Z', TOMATO) + L('M9.4 10 L18.6 10 M9 13 L19 13', '#9FB5AD', 1) + '</g>',
    // 3 糖罐
    '<g stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round">' + P('M6 8 L18 8 L17 17 L7 17 Z', '#DDEBF7', ' fill-opacity=".9"') + F('M7 12 L17 12 L16.6 16.4 L7.4 16.4 Z', '#FFFFFF') +
      P('M5.4 6 C5.4 3.6 18.6 3.6 18.6 6 L18.6 8 L5.4 8 Z', '#B9BDB2') + L('M12 3.6 L12 1.4', null, 1.4) + '</g>'
  ];
  function tableDeco(n) {
    var i = Math.abs(n | 0) % DECO.length;
    return '<svg class="art-deco" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 19" width="26" height="19" aria-hidden="true" focusable="false">' + DECO[i] + '</svg>';
  }

  /* ---------- food on a plate, and the shop window (the picture on the site's home page) ---------- */
  // 每个都画在自己的小坐标系里，脚踩 y=0（台面），向上为负；调用处用 translate 摆位
  var FOOD = {
    // 冻柠茶：高身玻璃杯、冰块、柠檬片、红白饮管
    lemontea: function () {
      return '<g stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">' +
        E(15, -1, 12, 2.4, '#0F3D33', ' stroke="none" opacity=".18"') +
        P('M2 -46 L28 -46 L25.2 -4 Q15 0 4.8 -4 Z', '#F4FBF8', ' fill-opacity=".55"') +
        F('M3.2 -38 L26.8 -38 L24.3 -5 Q15 -1.6 5.7 -5 Z', '#C8762A') +
        F('M3.2 -38 L26.8 -38 L26.4 -33.5 L3.6 -33.5 Z', '#E6A24C') +
        F('M5.2 -12 Q15 -8 24.8 -12 L24.3 -5 Q15 -1.6 5.7 -5 Z', '#A85C1C', ' opacity=".55"') +
        C(11.2, -18, 6.6, '#F7D23E', ' stroke="#B98A12" stroke-width="1.1"') + C(11.2, -18, 4.7, '#FCEC9A', NS) +
        L('M11.2 -22.7 L11.2 -13.3 M6.6 -18 L15.8 -18 M7.9 -21.3 L14.5 -14.7 M14.5 -21.3 L7.9 -14.7', '#E9BE2E', 0.9) +
        C(19.6, -9.6, 5.4, '#F7D23E', ' stroke="#B98A12" stroke-width="1.1"') + C(19.6, -9.6, 3.8, '#FCEC9A', NS) +
        L('M19.6 -13.4 L19.6 -5.8 M15.8 -9.6 L23.4 -9.6', '#E9BE2E', 0.9) +
        '<rect x="6.4" y="-36" width="8.4" height="8.4" rx="2" transform="rotate(-12 10.6 -31.8)" fill="#FFFFFF" fill-opacity=".62" stroke="#FFFFFF" stroke-opacity=".9" stroke-width=".9"/>' +
        '<rect x="15.4" y="-31" width="8" height="8" rx="2" transform="rotate(16 19.4 -27)" fill="#FFFFFF" fill-opacity=".55" stroke="#FFFFFF" stroke-opacity=".9" stroke-width=".9"/>' +
        L('M22.6 -58 L15.4 -9', INK, 4.6) + L('M22.6 -58 L15.4 -9', '#FFFDF6', 3) + L('M22.6 -58 L15.4 -9', TOMATO, 3, ' stroke-dasharray="3.4 3.4"') +
        '<ellipse cx="15" cy="-46" rx="13" ry="2.6" fill="none"/>' +
        L('M6 -41 L7.6 -14', '#FFFFFF', 1.7, ' opacity=".75"') +
        '</g>';
    },
    // 菠萝油：酥皮格纹面包 + 一厚片冰牛油，放在白碟上
    bun: function () {
      var top = 'M5 -18 C3.6 -31 13 -38 26 -38 C39 -38 48.4 -31 47 -18 Z';
      return '<g stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">' +
        E(26, -2.6, 26, 4.6, '#FFFDF6') + '<ellipse cx="26" cy="-3.2" rx="19" ry="2.6" fill="none" stroke="#C9D8D0" stroke-width="1"/>' +
        P('M7 -13 C7 -6.6 13 -3.6 26 -3.6 C39 -3.6 45 -6.6 45 -13 Z', '#E9B25C') + F('M9 -9.4 C13 -5.4 39 -5.4 43 -9.4 C39 -6.4 13 -6.4 9 -9.4 Z', '#C98A36', ' opacity=".6"') +
        P('M2.6 -19.6 L49.4 -19.6 C50.4 -19.6 51 -19 51 -18 L51 -13.4 C51 -12.4 50.4 -11.8 49.4 -11.8 L2.6 -11.8 C1.6 -11.8 1 -12.4 1 -13.4 L1 -18 C1 -19 1.6 -19.6 2.6 -19.6 Z', '#FFEFA6') +
        F('M3 -18.4 L49 -18.4 L49 -16.6 L3 -16.6 Z', '#FFFBE0') +
        P(top, '#F2B544') +
        '<g fill="none" stroke="#C17F1F" stroke-width="1.2" opacity=".85">' +
        '<path d="M12 -20 C14 -27 18 -33 23 -36.6 M21 -19 C22 -26 26 -33 32 -37 M31 -19 C31.6 -25 35 -31 40 -34 M40 -19 C40.4 -22 42.6 -26 45 -28"/>' +
        '<path d="M8 -27 C16 -27.6 26 -25 34 -19.4 M14 -34 C24 -34.6 36 -30 44.6 -22 M26 -37.6 C32 -37 39 -34 45 -29"/>' +
        '</g>' +
        F('M11 -30 C14 -34.4 20 -36.6 25 -36.4 C20 -35 15.6 -32.4 13 -28.6 Z', '#FFFFFF', ' opacity=".5"') +
        '</g>';
    },
    // 蛋挞：花边酥皮 + 蛋黄色蛋浆
    tart: function () {
      return '<g stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">' +
        E(17, -1.6, 15, 2.6, '#0F3D33', ' stroke="none" opacity=".16"') +
        P('M1.6 -15 L32.4 -15 L28.4 -3.4 Q17 0 5.6 -3.4 Z', '#E3A85F') +
        L('M6.6 -14 L8.8 -3 M12 -14 L13 -2.2 M17 -14 L17 -2 M22 -14 L21 -2.2 M27.4 -14 L25.2 -3', '#B5762E', 1.1) +
        E(17, -15, 15.4, 4.6, '#F0C070') + E(17, -15, 12.2, 3.3, '#FFD24A', ' stroke="#C98F1E" stroke-width="1"') +
        E(14, -15.6, 5.4, 1.3, '#FFE88C', NS) + E(22.4, -14.2, 2, .8, '#E9A22E', ' stroke="none" opacity=".8"') + E(10, -13.6, 1.4, .6, '#E9A22E', ' stroke="none" opacity=".7"') +
        '</g>';
    },
    // 港式奶茶：厚身白瓷杯（红边）+ 碟 + 热气
    milktea: function () {
      return '<g stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">' +
        E(20, -3, 19.4, 3.8, '#FFFDF6') + '<ellipse cx="20" cy="-3.6" rx="13" ry="2" fill="none" stroke="#C9D8D0" stroke-width="1"/>' +
        L('M33.4 -20 C40.6 -20 40.6 -9.6 32 -9.6', INK, 4.4) + L('M33.4 -20 C40.6 -20 40.6 -9.6 32 -9.6', '#FFFDF6', 1.6) +
        P('M6 -24 L34 -24 L31.4 -7.4 C31 -4.9 28 -3.9 20 -3.9 C12 -3.9 9 -4.9 8.6 -7.4 Z', '#FFFDF6') +
        F('M7 -18.6 L33 -18.6 L32.5 -15.4 L7.5 -15.4 Z', TOMATO) + F('M7.8 -13.8 L32.2 -13.8 L32 -12.8 L8 -12.8 Z', TOMATO, ' opacity=".55"') +
        F('M9 -10 C12 -6.4 28 -6.4 31 -10 C28 -5.4 12 -5.4 9 -10 Z', '#DDE6E0') +
        E(20, -24, 14, 3.3, '#FFFDF6') + E(20, -23.7, 11.4, 2.3, '#C08A57', ' stroke="#8A5A2E" stroke-width="1"') + '<path d="M13.6 -24 C16 -25.2 21 -25 23 -23.6" fill="none" stroke="#E2B98A" stroke-width="1.1"/>' +
        '<g class="art-steam" fill="none" stroke="#FFFFFF" stroke-width="2" opacity=".8"><path d="M15 -30 C12.6 -34 17.4 -37 15 -41.6"/><path d="M24 -31 C21.6 -35.6 26.6 -38.6 24 -44"/></g>' +
        '</g>';
    }
  };
  function food(name, x, y, k) { var f = FOOD[name]; return f ? '<g transform="translate(' + x + ' ' + y + ') scale(' + (k || 1) + ')">' + f() + '</g>' : ''; }
  // 独立的小图（标题页橱窗等）：viewBox 把整份食物框住
  var FOOD_BOX = { lemontea: [-2, -60, 34, 62], bun: [-1, -40, 54, 44], tart: [-1, -21, 36, 23], milktea: [-1, -46, 43, 48] };
  function foodSvg(name, h) {
    var b = FOOD_BOX[name]; if (!b) return '';
    h = +h || 40;
    return '<svg class="art-food art-food-' + name + '" xmlns="http://www.w3.org/2000/svg" viewBox="' + b.join(' ') + '" width="' + Math.round(h * b[2] / b[3] * 10) / 10 + '" height="' + h + '" aria-hidden="true" focusable="false">' + FOOD[name]() + '</svg>';
  }
  function at(svg, x, y) { return svg.replace('<svg ', '<svg x="' + x + '" y="' + y + '" '); }
  /* 夜里的茶餐厅橱窗：红白帐篷、亮着灯的窗、卡座里的街坊和伙计、台面上的冻柠茶 / 菠萝油 / 蛋挞 / 奶茶，角上一块霓虹杯招牌。
     画里没有字（招牌是一只杯），中英文页面都能用。 */
  function scene() {
    var W = 320, H = 196, i, s = '';
    s += '<svg class="art-scene" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" focusable="false">';
    s += '<defs>' +
      '<linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D8"/><stop offset=".55" stop-color="#EAF5EE"/><stop offset="1" stop-color="#D7ECE2"/></linearGradient>' +
      '<radialGradient id="lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE9A6" stop-opacity=".95"/><stop offset=".5" stop-color="#FFDf8A" stop-opacity=".4"/><stop offset="1" stop-color="#FFDf8A" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="neon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F3B63F" stop-opacity=".55"/><stop offset="1" stop-color="#F3B63F" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="marble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF6"/><stop offset="1" stop-color="#E9EFE9"/></linearGradient>' +
      '<pattern id="tiles" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0 L0 0 L0 12" fill="none" stroke="#C3DBCF" stroke-width="1"/></pattern>' +
      '<pattern id="mosaic" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#1F6F5C"/><rect x=".8" y=".8" width="6.4" height="6.4" rx="1" fill="#2A8A72"/></pattern>' +
      '<clipPath id="win"><rect x="24" y="50" width="272" height="104" rx="7"/></clipPath>' +
      '<clipPath id="shop"><rect x="13" y="30" width="294" height="160" rx="12"/></clipPath>' +
      '</defs>';
    // 店面：深色外框 + 亮灯的窗
    s += '<rect x="13" y="30" width="294" height="160" rx="12" fill="#0F3D33" stroke="' + INK + '" stroke-width="2.5"/>';
    s += '<g clip-path="url(#win)">';
    s += '<rect x="24" y="50" width="272" height="104" fill="url(#room)"/><rect x="24" y="50" width="272" height="60" fill="url(#tiles)"/>';
    // 腰线以下：绿色墙裙
    s += '<rect x="24" y="110" width="272" height="44" fill="#2A8A72"/><rect x="24" y="108" width="272" height="3.6" fill="#FFFDF6" stroke="' + INK + '" stroke-width="1"/>';
    // 墙上的餐牌纸
    [[40, 60, -4, TOMATO], [70, 58, 3, JADE], [226, 59, -3, YOLK]].forEach(function (m) {
      s += '<g transform="rotate(' + m[2] + ' ' + (m[0] + 11) + ' ' + (m[1] + 15) + ')" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round">' +
        '<rect x="' + m[0] + '" y="' + m[1] + '" width="22" height="30" rx="1.6" fill="#FFFDF6"/>' +
        '<rect x="' + m[0] + '" y="' + m[1] + '" width="22" height="6.6" rx="1.6" fill="' + m[3] + '"/>' +
        '<path d="M' + (m[0] + 4) + ' ' + (m[1] + 12) + ' h14 M' + (m[0] + 4) + ' ' + (m[1] + 17) + ' h14 M' + (m[0] + 4) + ' ' + (m[1] + 22) + ' h9" fill="none" stroke="#9FB5AD" stroke-width="1.3" stroke-linecap="round"/></g>';
    });
    // 吊灯
    [84, 160, 236].forEach(function (x, k) {
      s += '<circle cx="' + x + '" cy="74" r="30" fill="url(#lamp)"/>' +
        '<path d="M' + x + ' 46 L' + x + ' 60" stroke="' + INK + '" stroke-width="1.4"/>' +
        '<path d="M' + (x - 10) + ' 70 C' + (x - 10) + ' 62 ' + (x - 5) + ' 59 ' + x + ' 59 C' + (x + 5) + ' 59 ' + (x + 10) + ' 62 ' + (x + 10) + ' 70 Z" fill="' + (k === 1 ? TOMATO : JADE) + '" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<ellipse cx="' + x + '" cy="70.4" rx="9" ry="2.2" fill="#FFE9A6" stroke="' + INK + '" stroke-width="1.2"/>';
    });
    // 红色皮卡座靠背
    [[30, 96], [118, 84], [204, 96]].forEach(function (b) {
      s += '<rect x="' + b[0] + '" y="' + (112 - (b[1] - 84)) + '" width="' + b[1] + '" height="60" rx="9" fill="#C8402B" stroke="' + INK + '" stroke-width="1.8"/>' +
        '<rect x="' + (b[0] + 3) + '" y="' + (115 - (b[1] - 84)) + '" width="' + (b[1] - 6) + '" height="7" rx="3.5" fill="#E2604A" opacity=".8"/>';
      for (i = 1; i < 4; i++) s += '<path d="M' + (b[0] + b[1] * i / 4) + ' ' + (124 - (b[1] - 84)) + ' v40" stroke="#9E2E1D" stroke-width="1.2" opacity=".6"/>';
    });
    // 客人和伙计（和游戏里是同一批人）
    s += at(person({ seed: 3, type: 'uncle', mood: 'neutral', size: 70 }), 50, 77);
    s += at(person({ seed: 12, type: 'student', mood: 'happy', size: 72 }), 124, 75);
    s += at(person({ seed: 5, type: 'waiter', mood: 'happy', size: 72 }), 205, 75);
    s += '</g>';
    s += '<rect x="24" y="50" width="272" height="104" rx="7" fill="none" stroke="' + INK + '" stroke-width="2.2"/>';
    // 窗玻璃反光
    s += '<path d="M40 52 L64 52 L34 104 L26 104 L26 76 Z" fill="#FFFFFF" opacity=".16"/><path d="M72 52 L82 52 L46 116 L40 116 Z" fill="#FFFFFF" opacity=".12"/>';
    // 台面 + 马赛克台脚
    s += '<g clip-path="url(#shop)"><rect x="13" y="160" width="294" height="30" fill="url(#mosaic)"/></g>';
    s += '<rect x="13" y="30" width="294" height="160" rx="12" fill="none" stroke="' + INK + '" stroke-width="2.5"/>';
    s += '<rect x="8" y="148" width="304" height="14" rx="5" fill="url(#marble)" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M40 153 q10 -3 22 1 M150 156 q14 -4 30 0 M236 152 q12 3 26 -1" fill="none" stroke="#C9D8D0" stroke-width="1" stroke-linecap="round"/>' +
      '<path d="M14 151 H306" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>';
    // 台面上的出品
    s += '<g class="art-hop">' + food('milktea', 16, 150, 0.86) + '</g>';
    s += food('lemontea', 106, 150, 0.9);
    s += '<g class="art-hop art-hop2">' + food('bun', 176, 150, 0.82) + '</g>';
    s += food('tart', 272, 150, 0.84) + food('tart', 251, 151, 0.84);
    // 红白帐篷
    s += '<g stroke="' + INK + '" stroke-width="2" stroke-linejoin="round">';
    s += '<path d="M4 34 L16 8 L304 8 L316 34 Z" fill="#B8331E"/>';
    for (i = 0; i < 12; i++) {
      var x0 = 4 + i * 26, tx0 = 16 + i * 24, col = i % 2 ? '#FFFDF6' : '#D9432B';
      s += '<path d="M' + tx0 + ' 8 L' + (tx0 + 24) + ' 8 L' + (x0 + 26) + ' 34 L' + x0 + ' 34 Z" fill="' + col + '" stroke-width="1.2"/>';
      s += '<path d="M' + x0 + ' 34 L' + (x0 + 26) + ' 34 L' + (x0 + 26) + ' 40 A13 9 0 0 1 ' + x0 + ' 40 Z" fill="' + col + '"/>';
    }
    s += '</g><path d="M17 10.6 L303 10.6" stroke="#FFFFFF" stroke-width="1.4" opacity=".35" stroke-linecap="round"/>';
    s += '<path d="M14 50 H306" stroke="#0A2A23" stroke-width="5" opacity=".28"/>';
    // 霓虹杯招牌（挂在右上角）
    s += '<g class="art-neon"><circle cx="278" cy="74" r="34" fill="url(#neon)"/>' +
      '<path d="M278 44 V52" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="278" cy="74" r="21" fill="#0F3D33" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="278" cy="74" r="17" fill="none" stroke="#F3B63F" stroke-width="4.6" opacity=".3"/><circle cx="278" cy="74" r="17" fill="none" stroke="#FFD875" stroke-width="1.8"/>' +
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M268.6 73 H285.4 L283.8 81.4 C283.4 83.6 281.6 84.6 277 84.6 C272.4 84.6 270.6 83.6 270.2 81.4 Z M285.6 75 C290 75 290 81 284.6 81" stroke="#F3B63F" stroke-width="4.4" opacity=".3"/>' +
      '<path d="M268.6 73 H285.4 L283.8 81.4 C283.4 83.6 281.6 84.6 277 84.6 C272.4 84.6 270.6 83.6 270.2 81.4 Z M285.6 75 C290 75 290 81 284.6 81" stroke="#FFE39A" stroke-width="1.7"/>' +
      '<path d="M273.6 69 C272 66.6 275.2 65 273.6 62.4 M280.4 69 C278.8 66.6 282 65 280.4 62.4" stroke="#FF8C7A" stroke-width="4" opacity=".3"/>' +
      '<path d="M273.6 69 C272 66.6 275.2 65 273.6 62.4 M280.4 69 C278.8 66.6 282 65 280.4 62.4" stroke="#FFB3A6" stroke-width="1.5"/>' +
      '</g></g>';
    s += '</svg>';
    return s;
  }

  /* ---------- UI icons: one drawing style for every button, bubble and tab ----------
     24 × 24, outline in currentColor (so an icon follows the text colour of its button), flat fills from the game's palette. */
  var MINT = '#6DBFA8', SOFT = '#FBE7B5', GREY = '#9FB5AD';
  var SPEAKER = 'M4 9.5h3.2L12 5.5v13l-4.8-4H4z';
  var ICONS = {
    sound: '<path d="' + SPEAKER + '" fill="' + YOLK + '"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.9 6.7a7.5 7.5 0 0 1 0 10.6"/>',
    'sound-fx': '<path d="' + SPEAKER + '" fill="' + YOLK + '"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6"/>',
    'sound-off': '<path d="' + SPEAKER + '" fill="' + GREY + '"/><path d="M15.6 9.6l4.8 4.8M20.4 9.6l-4.8 4.8"/>',
    pause: '<rect x="6.2" y="5" width="4.2" height="14" rx="1.3" fill="' + YOLK + '"/><rect x="13.6" y="5" width="4.2" height="14" rx="1.3" fill="' + YOLK + '"/>',
    play: '<path d="M8 5.2l10.5 6.8L8 18.8z" fill="' + YOLK + '"/>',
    back: '<path d="M14.5 5.5L8 12l6.5 6.5" stroke-width="2.4"/>',
    mail: '<rect x="3.2" y="5.6" width="17.6" height="13" rx="2.4" fill="' + YOLK + '"/><path d="M4.4 7.8l6 4.8a2.6 2.6 0 0 0 3.2 0l6-4.8"/>',
    next: '<path d="M5 12h13.5M13 6.5l5.5 5.5-5.5 5.5" stroke-width="2.2"/>',
    check: '<path d="M5 12.6l4.6 4.6L19 7.4" stroke-width="2.8"/>',
    cross: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke-width="2.6"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13" stroke-width="2.4"/>',
    lock: '<path d="M8.4 10.5V8a3.6 3.6 0 0 1 7.2 0v2.5"/><rect x="5.5" y="10.5" width="13" height="9.6" rx="2.2" fill="' + SOFT + '"/><path d="M12 14v2.6" stroke="' + INK + '" stroke-width="2.2"/>',
    star: '<path d="M12 3.4l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z" fill="' + YOLK + '"/>',
    'star-off': '<path d="M12 3.4l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z" fill="currentColor" fill-opacity=".12"/>',
    coin: '<circle cx="12" cy="12" r="8.4" fill="' + YOLK + '"/><rect x="9.6" y="9.6" width="4.8" height="4.8" rx=".8" fill="' + PAPER + '" stroke="' + INK + '"/><path d="M6.6 9.4a6 6 0 0 1 3-3" stroke="' + PAPER + '" stroke-width="1.4" opacity=".8"/>',
    clock: '<circle cx="12" cy="12" r="8.4" fill="' + PAPER + '"/><path d="M12 7.4V12l3.2 2" stroke="' + INK + '"/>',
    chef: '<path d="M7 13.4a4 4 0 1 1 1.9-7.5 3.8 3.8 0 0 1 6.2 0A4 4 0 1 1 17 13.4v5.1a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z" fill="' + PAPER + '"/><path d="M7.6 16h8.8" stroke="' + INK + '"/>',
    cloche: '<path d="M4.4 16.4a7.6 7.6 0 0 1 15.2 0z" fill="' + PAPER + '"/><circle cx="12" cy="7" r="1.5" fill="' + YOLK + '"/><path d="M2.8 19.2h18.4" stroke-width="2.2"/><path d="M8 13a4.4 4.4 0 0 1 2.6-2.4" stroke-width="1.3" opacity=".5"/>',
    note: '<rect x="5.8" y="4.4" width="12.4" height="16" rx="1.8" fill="' + PAPER + '"/><path d="M9 3v2.8M12 3v2.8M15 3v2.8"/><path d="M9 10.2h6M9 13.4h6M9 16.6h3.4" stroke="' + INK + '" stroke-width="1.5"/>',
    sponge: '<rect x="4" y="9.5" width="16" height="9" rx="2.6" fill="' + YOLK + '"/><path d="M4 12.1a2.6 2.6 0 0 1 2.6-2.6h10.8a2.6 2.6 0 0 1 2.6 2.6v.5H4z" fill="' + MINT + '"/><circle cx="7.4" cy="5.4" r="1.4" fill="' + PAPER + '" stroke-width="1.3"/><circle cx="11.6" cy="4" r="1" fill="' + PAPER + '" stroke-width="1.3"/>',
    bag: '<path d="M6.2 8.6h11.6l1.2 11.2H5z" fill="' + SOFT + '"/><path d="M9 11V7.2a3 3 0 0 1 6 0V11"/>',
    box: '<path d="M4.8 10h14.4l-1.3 9.6H6.1z" fill="' + PAPER + '"/><path d="M3.6 6.6h16.8V10H3.6z" fill="' + TOMATO + '"/><path d="M10 13.6h4" stroke="' + INK + '" stroke-width="1.5"/>',
    scooter: '<rect x="3.4" y="8.2" width="6.2" height="5" rx="1" fill="' + TOMATO + '"/><path d="M6.6 17.4h7l2.6-8h2.2M14.6 7.4h3.4M4.6 13.2h5.8"/><circle cx="6.6" cy="17.4" r="2.4" fill="' + PAPER + '"/><circle cx="18" cy="17.4" r="2.4" fill="' + PAPER + '"/>',
    target: '<circle cx="12" cy="12" r="8.4" fill="' + PAPER + '"/><circle cx="12" cy="12" r="5" fill="' + TOMATO + '" stroke="' + INK + '" stroke-width="1.4"/><circle cx="12" cy="12" r="1.7" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="1.2"/>',
    trophy: '<path d="M7.6 6H5a2.7 2.7 0 0 0 2.9 3.7M16.4 6H19a2.7 2.7 0 0 1-2.9 3.7"/><path d="M7.5 4.4h9v4.3a4.5 4.5 0 0 1-9 0z" fill="' + YOLK + '"/><path d="M12 13.2v3.2"/><path d="M8.4 19.8v-1.4a1.9 1.9 0 0 1 1.9-1.9h3.4a1.9 1.9 0 0 1 1.9 1.9v1.4z" fill="' + YOLK + '"/>',
    map: '<path d="M3.5 6.6l5.6-2.1 5.8 2.1 5.6-2.1v12.9l-5.6 2.1-5.8-2.1-5.6 2.1z" fill="' + PAPER + '"/><path d="M9.1 5v12M14.9 7v12" stroke="' + INK + '" stroke-width="1.4"/><circle cx="12" cy="11.4" r="1.7" fill="' + TOMATO + '" stroke="' + INK + '" stroke-width="1.2"/>',
    up: '<circle cx="12" cy="12" r="8.4" fill="' + YOLK + '"/><path d="M12 16.6V8M8.3 11.4L12 7.6l3.7 3.8" stroke="' + INK + '" stroke-width="2.2"/>',
    flask: '<path d="M10.4 3.6v5.3L5.5 18.2a1.6 1.6 0 0 0 1.4 2.3h10.2a1.6 1.6 0 0 0 1.4-2.3L13.6 8.9V3.6" fill="' + PAPER + '"/><path d="M7.9 15.2h8.2l1.5 3.1a.8.8 0 0 1-.7 1.1H7.1a.8.8 0 0 1-.7-1.1z" fill="' + MINT + '" stroke="none"/><path d="M9.2 3.6h5.6"/><circle cx="11" cy="12.2" r=".9" fill="' + MINT + '" stroke="' + INK + '" stroke-width="1.1"/>',
    people: '<circle cx="16.6" cy="9" r="2.5" fill="' + SOFT + '"/><path d="M15.6 13.5c3.2-.4 5.2 2 5.2 5.9h-4" fill="' + MINT + '"/><circle cx="9.4" cy="8.2" r="3.1" fill="' + SOFT + '"/><path d="M3.4 19.6a6 6 0 0 1 12 0z" fill="' + YOLK + '"/>',
    menu: '<rect x="5.4" y="3.6" width="13.2" height="16.8" rx="1.8" fill="' + PAPER + '"/><path d="M5.4 5.4a1.8 1.8 0 0 1 1.8-1.8h9.6a1.8 1.8 0 0 1 1.8 1.8v2.8H5.4z" fill="' + TOMATO + '"/><path d="M8.6 11.6h6.8M8.6 14.4h6.8M8.6 17.2h4" stroke="' + INK + '" stroke-width="1.5"/>',
    shop: '<path d="M5 10.2v9.4h14v-9.4" fill="' + PAPER + '"/><path d="M3.4 9.8l2.2-5.4h12.8l2.2 5.4a2.6 2.6 0 0 1-4.3.6 2.6 2.6 0 0 1-4.3 0 2.6 2.6 0 0 1-4.3 0 2.6 2.6 0 0 1-4.3-.6z" fill="' + TOMATO + '"/><path d="M10 19.4v-4.8h4v4.8" stroke="' + INK + '"/>',
    sun: '<circle cx="12" cy="12" r="4.2" fill="' + YOLK + '"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>',
    moon: '<path d="M19.4 14.4A8 8 0 0 1 9.6 4.6a8 8 0 1 0 9.8 9.8z" fill="' + SOFT + '"/>',
    sparkle: '<path d="M11 3.4l1.9 5.9 5.9 1.9-5.9 1.9L11 19l-1.9-5.9-5.9-1.9 5.9-1.9z" fill="' + YOLK + '"/><path d="M18.4 15.2l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="' + PAPER + '" stroke-width="1.2"/>',
    smile: '<circle cx="12" cy="12" r="8.4" fill="' + YOLK + '"/><g stroke="' + INK + '"><path d="M8.6 13.8a4 4 0 0 0 6.8 0"/><path d="M9.2 9.6v.6M14.8 9.6v.6" stroke-width="2.2"/></g>',
    meh: '<circle cx="12" cy="12" r="8.4" fill="' + SOFT + '"/><g stroke="' + INK + '"><path d="M9 15h6"/><path d="M9.2 9.8v.6M14.8 9.8v.6" stroke-width="2.2"/></g>',
    angry: '<circle cx="12" cy="12" r="8.4" fill="#F08A75"/><g stroke="' + INK + '"><path d="M9 16.2a3.6 3.6 0 0 1 6 0"/><path d="M7.8 8.8l2.8 1.4M16.2 8.8l-2.8 1.4"/><path d="M9.6 11.8v.4M14.4 11.8v.4" stroke-width="2.2"/></g>',
    bell: '<path d="M6.4 16.4v-5.2a5.6 5.6 0 0 1 11.2 0v5.2l1.6 2.2H4.8z" fill="' + YOLK + '"/><path d="M10.4 20.4a1.7 1.7 0 0 0 3.2 0M12 3.4v2.2"/>',
    phone: '<rect x="6.8" y="2.8" width="10.4" height="18.4" rx="2.4" fill="#17493E"/><rect x="8.6" y="5.6" width="6.8" height="10.6" rx=".8" fill="' + MINT + '" stroke="none"/><path d="M11 18.6h2" stroke="' + PAPER + '" stroke-width="1.6"/>',
    save: '<path d="M4.8 4.6h11.4l3 3v11.8H4.8z" fill="' + PAPER + '"/><path d="M8 4.6v4.6h7V4.6" fill="' + MINT + '" stroke="' + INK + '"/><rect x="8" y="13.2" width="8" height="6.2" rx=".8" fill="' + SOFT + '" stroke="' + INK + '"/>',
    eat: '<path d="M14.2 3.4l-3 7M17.8 4.4l-4.6 6"/><path d="M3.8 11h16.4a8.2 8.2 0 0 1-16.4 0z" fill="' + PAPER + '"/><path d="M9.4 20h5.2"/>',
    heart: '<path d="M12 19.6S4.4 15 4.4 9.5A3.9 3.9 0 0 1 12 8.1a3.9 3.9 0 0 1 7.6 1.4c0 5.5-7.6 10.1-7.6 10.1z" fill="#F08A75"/>',
    warn: '<path d="M12 4.2l8.8 15.2H3.2z" fill="' + YOLK + '"/><path d="M12 10.2v4.4M12 17v.2" stroke="' + INK + '" stroke-width="2.2"/>',
    crown: '<path d="M4.6 17.6L3.4 8.4l4.9 3.7L12 5.8l3.7 6.3 4.9-3.7-1.2 9.2z" fill="' + YOLK + '"/><path d="M5 20.2h14"/>',
    pin: '<path d="M12 21s6.6-6.2 6.6-11.2a6.6 6.6 0 0 0-13.2 0C5.4 14.8 12 21 12 21z" fill="' + TOMATO + '"/><circle cx="12" cy="9.8" r="2.4" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="1.4"/>',
    chart: '<path d="M4 19.6h16"/><rect x="6" y="11" width="3" height="6" rx=".6" fill="' + MINT + '" stroke-width="1.4"/><rect x="10.5" y="6.6" width="3" height="10.4" rx=".6" fill="' + YOLK + '" stroke-width="1.4"/><rect x="15" y="9" width="3" height="8" rx=".6" fill="' + TOMATO + '" stroke-width="1.4"/>',
    refresh: '<path d="M18.8 12a6.8 6.8 0 1 1-2.2-5M18.8 4.6v3.6h-3.6" stroke-width="2"/>',
    copy: '<rect x="8.4" y="8.4" width="11" height="11.6" rx="1.8" fill="' + PAPER + '"/><path d="M15.6 5.8V5.4a1.8 1.8 0 0 0-1.8-1.8H5.8A1.8 1.8 0 0 0 4 5.4v8.4a1.8 1.8 0 0 0 1.8 1.8h.2"/>',
    code: '<rect x="3.6" y="5" width="16.8" height="14" rx="2" fill="' + PAPER + '"/><path d="M9.4 9.4L6.8 12l2.6 2.6M14.6 9.4l2.6 2.6-2.6 2.6" stroke="' + INK + '" stroke-width="1.6"/>',
    slots: '<rect x="4" y="4.2" width="16" height="4.6" rx="1.2" fill="' + SOFT + '"/><rect x="4" y="10" width="16" height="4.6" rx="1.2" fill="' + PAPER + '"/><rect x="4" y="15.8" width="16" height="4.6" rx="1.2" fill="' + PAPER + '"/>',
    info: '<circle cx="12" cy="12" r="8.4" fill="' + PAPER + '"/><path d="M12 11v5.2M12 7.8v.2" stroke="' + INK + '" stroke-width="2.2"/>',
    vs: '<path d="M5 5l6.2 6.2M4.6 9.4l4.8-4.8M19 5l-9.6 9.6M14.6 4.6l4.8 4.8M7.4 16.6l-2.8 2.8M16.6 16.6l2.8 2.8M9.6 12.6l1.8 1.8M14.4 12.6l-1.8 1.8" stroke-width="1.7"/>',
    hand: '<path d="M8.2 12.6V6a1.4 1.4 0 0 1 2.8 0v4.6V4.6a1.4 1.4 0 0 1 2.8 0v6V5.8a1.4 1.4 0 0 1 2.8 0v6.4V8.6a1.3 1.3 0 0 1 2.6 0v6.6a6 6 0 0 1-6 6h-1.4a5.6 5.6 0 0 1-4.4-2.2l-3.2-4.4a1.5 1.5 0 0 1 2.3-1.9z" fill="' + SOFT + '"/>',
    door: '<path d="M6 20.4V4.6a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15.8" fill="#C48A52"/><rect x="8.6" y="6" width="6.8" height="6.6" rx=".8" fill="#CFEFE6" stroke="' + INK + '" stroke-width="1.3"/><circle cx="15.2" cy="14.8" r=".9" fill="' + YOLK + '" stroke="' + INK + '" stroke-width="1.2"/><path d="M3.6 20.4h16.8"/>',
    flame: '<path d="M12 3.4c.8 3.2-3.6 4.8-3.6 9a4 4 0 0 0 1.6 3.2c-.2-1.8.6-3 1.6-3.8.4 1.8 2 2.4 2 4.4 0 .8-.2 1.4-.6 2A5.4 5.4 0 0 0 17.6 13c0-4.4-4-5.6-5.6-9.6z" fill="#F08A75"/>'
  };
  // icon('coin', 16) → '<svg …>'. Without a size the icon is 1em high and sits on the text line (see .ic in base.css).
  function icon(name, size, cls) {
    var body = ICONS[name]; if (!body) return '';
    var sz = size ? ' width="' + size + '" height="' + size + '"' : '';
    return '<svg class="ic ic-' + name + (cls ? ' ' + cls : '') + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"' + sz +
      ' fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  /* ---------- the back wall of the hall: the door and the clock ---------- */
  // 木门：上半块玻璃，挂一块「营业中」的小红牌（没有字）。门铃是另一个元素，客人进门时摇一下。
  function door() {
    return '<svg class="art-door" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 58" aria-hidden="true" focusable="false">' +
      '<g stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M2 58 V7 a4 4 0 0 1 4 -4 h32 a4 4 0 0 1 4 4 V58 Z" fill="#6E4424"/>' +
      '<path d="M6.5 58 V9 a1.5 1.5 0 0 1 1.5 -1.5 h28 a1.5 1.5 0 0 1 1.5 1.5 V58 Z" fill="#C48A52"/>' +
      F('M6.5 58 V9 a1.5 1.5 0 0 1 1.5 -1.5 h3 V58 Z', '#D9A46C', ' opacity=".7"') +
      '<rect x="10.5" y="11.5" width="23" height="21" rx="2" fill="#CFEFE6"/>' +
      F('M13 13.4 L19 13.4 L12.4 26 L12.4 16 Z', '#FFFFFF', ' opacity=".7"') + F('M21.6 13.4 L24.4 13.4 L15 31 L12.6 31 Z', '#FFFFFF', ' opacity=".45"') +
      '<path d="M22 11.5 V17" stroke-width="1"/>' +
      '<rect x="15.6" y="17" width="12.8" height="8.4" rx="1.6" fill="' + TOMATO + '" stroke-width="1.3"/>' +
      L('M18.6 21.2 l2.2 2 l4.2 -4.2', PAPER, 1.6) +
      '<rect x="10.5" y="37" width="23" height="17" rx="2" fill="#B57A44"/>' +
      L('M13.6 40.4 H30.4 M13.6 50.6 H30.4', '#8E5A2E', 1.1) +
      '<circle cx="33.4" cy="35" r="2" fill="' + YOLK + '" stroke-width="1.3"/>' +
      '</g></svg>';
  }
  // 挂钟：两根指针的角度由 CSS 变量 --h / --m 决定，营业画面按当天的进度去拨
  function wallClock() {
    var ticks = '';
    for (var i = 0; i < 12; i++) ticks += '<path d="M20 5.4 V' + (i % 3 ? 7 : 8.6) + '" transform="rotate(' + (i * 30) + ' 20 20)" stroke="' + INK + '" stroke-width="' + (i % 3 ? 1 : 1.6) + '" stroke-linecap="round"/>';
    return '<svg class="art-clock" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" aria-hidden="true" focusable="false">' +
      '<circle cx="20" cy="20" r="18" fill="' + JADE + '" stroke="' + INK + '" stroke-width="1.8"/>' +
      '<circle cx="20" cy="20" r="15" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="1.4"/>' + ticks +
      '<g stroke-linecap="round" stroke="' + INK + '"><path class="art-clock-h" d="M20 20 V12.4" stroke-width="2.4"/><path class="art-clock-m" d="M20 20 V8.2" stroke-width="1.5"/></g>' +
      '<circle cx="20" cy="20" r="1.9" fill="' + TOMATO + '" stroke="' + INK + '" stroke-width="1"/></svg>';
  }
  // 夜里的街：一排楼的剪影，亮着几扇窗（标题页的背景）。楼的高矮和亮灯的窗由固定的种子决定，每次都一样。
  function skyline() {
    var r = rng(20261203), W = 720, H = 220, x = 0, far = '', near = '', wins = '';
    while (x < W) {
      var w = 34 + Math.floor(r() * 44), hh = 70 + Math.floor(r() * 110);
      far += '<rect x="' + x + '" y="' + (H - hh) + '" width="' + (w + 1) + '" height="' + hh + '"/>';
      for (var wy = H - hh + 10; wy < H - 14; wy += 13) for (var wx = x + 6; wx < x + w - 8; wx += 10) if (r() < 0.2) wins += '<rect x="' + wx + '" y="' + wy + '" width="4.6" height="6.4" rx=".8" opacity="' + (0.45 + r() * 0.5).toFixed(2) + '"/>';
      x += w;
    }
    x = -10;
    while (x < W) {
      var w2 = 50 + Math.floor(r() * 60), h2 = 34 + Math.floor(r() * 56);
      near += '<rect x="' + x + '" y="' + (H - h2) + '" width="' + (w2 + 1) + '" height="' + h2 + '"/>';
      if (r() < 0.5) near += '<rect x="' + (x + w2 * 0.3) + '" y="' + (H - h2 - 12) + '" width="3" height="12"/><rect x="' + (x + w2 * 0.3 - 5) + '" y="' + (H - h2 - 12) + '" width="13" height="2.4"/>';
      x += w2;
    }
    return '<svg class="art-skyline" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' +
      '<g fill="#123F36">' + far + '</g><g fill="#F6C860">' + wins + '</g><g fill="#0A2B25">' + near + '</g></svg>';
  }

  window.Art = {
    person: person,
    tableDeco: tableDeco,
    food: foodSvg,
    scene: scene,
    icon: icon,
    icons: Object.keys(ICONS),
    door: door,
    wallClock: wallClock,
    skyline: skyline,
    types: ['student', 'office', 'uncle', 'auntie', 'taxi', 'couple', 'tourist', 'critic', 'influencer', 'tycoon', 'celebrity', 'boss_banquet', 'gourmet_judge'],
    staffTypes: ['waiter', 'chef', 'barista', 'cashier', 'packer', 'manager', 'cleaner'],
    moods: ['neutral', 'happy', 'angry', 'eating', 'sleepy', 'wait']
  };
})();

