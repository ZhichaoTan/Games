/* Boing Hoops art, part 1: shared drawing helpers, the six characters' colours and the seven courts' palettes.
   Canvas 2D only, world coordinates 1280×720 (y grows down), no images, no ctx.filter. Each file in src/art adds its part to window.BHA. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, INK = '#241a3d';

  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function ell(c, x, y, rx, ry, a) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
  function seeded(s) { s = Math.abs(Math.floor(s)) % 2147483646 + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  var hexCache = {};
  function rgb(h) { // '#rrggbb' -> [r, g, b]
    if (hexCache[h]) return hexCache[h];
    var n = parseInt(h.slice(1), 16);
    return (hexCache[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  }
  function mix(a, b, k) {
    var pa = rgb(a), pb = rgb(b);
    return 'rgb(' + Math.round(pa[0] + (pb[0] - pa[0]) * k) + ',' + Math.round(pa[1] + (pb[1] - pa[1]) * k) + ',' + Math.round(pa[2] + (pb[2] - pa[2]) * k) + ')';
  }
  function mixHex(a, b, k) {
    var pa = rgb(a), pb = rgb(b), o = '#';
    for (var i = 0; i < 3; i++) { var v = Math.round(pa[i] + (pb[i] - pa[i]) * k); o += (v < 16 ? '0' : '') + v.toString(16); }
    return o;
  }
  function rgba(h, a) { var p = rgb(h); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + (+a).toFixed(3) + ')'; }
  function star5(c, x, y, r, inner, rot) {
    c.beginPath();
    for (var i = 0; i < 10; i++) { var q = i % 2 ? r * (inner || 0.46) : r, a = -Math.PI / 2 + (rot || 0) + i * Math.PI / 5; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath();
  }
  function stroke(c, col, lw) { c.lineWidth = lw || 3; c.strokeStyle = col || INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  // a four-pointed twinkle
  function twinkle(c, x, y, r, col) {
    c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
    c.fillStyle = col; c.fill();
  }

  // ---------- the six characters (all original) ----------
  // c main, c2 shade, c3 light, ol outline, trail = the colour of its ball's trail, acc = what makes it itself
  var CHARS = [
    { id: 'mochi', zh: '橘团', en: 'Mochi', c: '#ffaa3b', c2: '#e2700f', c3: '#ffe2a6', ol: '#6b2f0c', trail: '#ffc566', acc: 'cat' },
    { id: 'berry', zh: '莓莓', en: 'Berry', c: '#ad7bff', c2: '#7444d4', c3: '#e8d8ff', ol: '#35196e', trail: '#c9a3ff', acc: 'bunny' },
    { id: 'mint', zh: '薄荷', en: 'Minty', c: '#4fdcaf', c2: '#169c77', c3: '#d6fbec', ol: '#0b4c3b', trail: '#8ff0cf', acc: 'sprout' },
    { id: 'peach', zh: '桃桃', en: 'Peachy', c: '#ff8eaa', c2: '#e04b78', c3: '#ffe0e8', ol: '#6e1b36', trail: '#ffb1c2', acc: 'peach' },
    { id: 'sky', zh: '啾啾', en: 'Chirpy', c: '#5cb4ff', c2: '#2771cc', c3: '#dcf0ff', ol: '#12315e', trail: '#9ad0ff', acc: 'bird' },
    { id: 'coco', zh: '可可', en: 'Coco', c: '#cc9468', c2: '#8d5630', c3: '#f4dcc2', ol: '#43230e', trail: '#e0b48d', acc: 'bear' }
  ];
  function char(id) { for (var i = 0; i < CHARS.length; i++) if (CHARS[i].id === id) return CHARS[i]; return CHARS[0]; }

  // ---------- the seven courts ----------
  // sky: top to horizon; wall: the plain walls' fill (top, bottom), outline, highlight; glow: a neon edge on the walls (night);
  // cap: snow on top of flat walls; outside: the colour past the court's painted edge; ink: text on the court; dark: a night court
  var THEMES = {
    court: { zh: '晴空球场', en: 'Sky Court', sky: ['#5fc4ff', '#9fdcff', '#e4f6ff'], wall: ['#ffffff', '#dfe6ff'], ol: '#34406e', hi: '#ffffff', outside: '#5fc4ff', ink: '#14324f', accent: '#ffb340' },
    lime: { zh: '春日公园', en: 'Spring Park', sky: ['#bfeaff', '#e7f8d6', '#fff6cf'], wall: ['#fffdf2', '#e8efcf'], ol: '#3b5520', hi: '#ffffff', outside: '#bfeaff', ink: '#2b3a06', accent: '#ff8a5c' },
    peach: { zh: '樱花黄昏', en: 'Blossom Dusk', sky: ['#ff9fb5', '#ffc3b0', '#ffe6c9'], wall: ['#fff8f2', '#ffdcd6'], ol: '#76304a', hi: '#ffffff', outside: '#ff9fb5', ink: '#5a2216', accent: '#ff6f91' },
    night: { zh: '霓虹之夜', en: 'Neon Night', sky: ['#120d36', '#2a1d66', '#5b2c86'], wall: ['#3a3384', '#211c56'], ol: '#0c0a26', hi: '#8ff6ff', glow: '#5ff2ff', outside: '#120d36', ink: '#f2ecff', dark: true, accent: '#ff5fa8' },
    ice: { zh: '雪山小镇', en: 'Snow Peak', sky: ['#a9d8ff', '#d4ecff', '#f5fbff'], wall: ['#ffffff', '#d3e8fb'], ol: '#2d5278', hi: '#ffffff', cap: true, outside: '#a9d8ff', ink: '#123a58', accent: '#5ec4f2' },
    space: { zh: '月球基地', en: 'Moon Base', sky: ['#07051a', '#171040', '#2e1d63'], wall: ['#d9ddf0', '#8f97be'], ol: '#151332', hi: '#ffffff', rivet: true, outside: '#07051a', ink: '#efeaff', dark: true, accent: '#8f7bff' },
    beach: { zh: '椰林海滩', en: 'Palm Beach', sky: ['#4fc8f5', '#a6e9ff', '#fff3d1'], wall: ['#fffdf6', '#f2e2c4'], ol: '#5d4426', hi: '#ffffff', outside: '#4fc8f5', ink: '#123f40', accent: '#ffb340' }
  };

  root.BHA = { TAU: TAU, INK: INK, rr: rr, ell: ell, circ: circ, seeded: seeded, rgb: rgb, mix: mix, mixHex: mixHex, rgba: rgba, star5: star5, stroke: stroke, twinkle: twinkle,
    CHARS: CHARS, THEMES: THEMES, char: char };
})(window);
