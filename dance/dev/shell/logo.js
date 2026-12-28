/* Draws the two titles from strokes and writes them into src/index.html (between the marks LOGO> and <LOGO): node dance/dev/shell/logo.js [picture.html]
   Each letter is a list of paths in a box 100 high. The four arrows of the game are the ends of four strokes. */
const fs = require('fs'), path = require('path');
/* an arrow head at x,y that points to dir */
const A = (x, y, d, s = 12) => ({ l: `M${x + s} ${y - s}L${x} ${y}L${x + s} ${y + s}`, r: `M${x - s} ${y - s}L${x} ${y}L${x - s} ${y + s}`, u: `M${x - s} ${y + s}L${x} ${y}L${x + s} ${y + s}`, d: `M${x - s} ${y - s}L${x} ${y}L${x + s} ${y - s}` })[d];
const G = {
  ni: { w: 100, k: .86, p: ['M22 6H78', 'M9 32V20H91V32', 'M50 6V43', 'M23 31H37', 'M23 42H37', 'M63 31H77', 'M63 42H77', 'M38 53L21 56V79H79V54H62', 'M22 67H37', 'M63 67H78', 'M41 80Q40 93 12 99', 'M59 80V90Q59 97 67 97H84Q91 97 91 87'] },
  hong: { w: 104, k: 1.08, p: ['M10 28H46V56H10Z', 'M28 6V86', 'M5 90L46 84', 'M39 71L49 90', 'M60 18H98', 'M79 18V85', 'M57 87H106', A(107, 87, 'r', 12)] },
  wu: { w: 100, k: .92, p: ['M25 2L9 22', 'M20 12H90', 'M12 29H92', 'M25 13V46', 'M42 13V46', 'M59 13V46', 'M76 13V46', 'M2 46H98', 'M28 54L9 75', 'M24 62H46Q42 88 11 99', 'M21 73L35 83', 'M55 62H94', 'M61 62L59 79H99', 'M79 53V100'] },
  bu: { w: 100, k: 1.12, p: ['M50 3V45', 'M50 22H85', 'M22 17V45', 'M3 46H97', 'M50 57V76', 'M29 57L13 74', 'M88 57Q70 92 10 95', 'M24 80L9 95L27 107'] },
  N: { w: 58, p: ['M0 92V8L52 92V8', A(52, 2, 'u', 13)] }, N0: { w: 58, p: ['M0 92V4L54 92V4'] }, E: { w: 48, p: ['M46 4H0V92H46', 'M0 48H36'] }, Er: { w: 50, p: ['M48 4H0V92H48', 'M0 48H44', A(50, 48, 'r', 13)] }, O: { w: 58, p: ['M16 4H42Q56 4 56 18V78Q56 92 42 92H16Q2 92 2 78V18Q2 4 16 4Z'] },
  S: { w: 52, p: ['M50 16Q50 4 38 4H14Q2 4 2 17V35Q2 48 14 48H38Q50 48 50 61V79Q50 92 38 92H14Q2 92 2 80'] }, S2: { w: 52, p: ['M50 16Q50 4 38 4H14Q2 4 2 17V35Q2 48 14 48H38Q50 48 50 61V79Q50 92 38 92H2', A(-8, 92, 'l', 13)] }, T: { w: 56, p: ['M0 4H56', 'M28 4V92', A(28, 98, 'd', 13)] }, P: { w: 54, p: ['M0 92V4H38Q52 4 52 18V40Q52 54 38 54H0'] },
};
/* lines: [[letters, x, y, scale]], cw: width of the light core */
function logo(id, lines, w, h, cw, o) {
  let body = ''; const all = (sw, col, extra = '') => { let s = ''; for (const [L, x0, y, sc, gap] of lines) { let x = x0; for (const n of L) { const g = G[n]; s += `<path transform="translate(${x.toFixed(1)} ${y})${sc !== 1 ? ` scale(${sc})` : ''}" d="${g.p.join('')}" stroke-width="${((sw.c ? sw.c * (g.k || 1) : 0) + (sw.a || 0)).toFixed(1)}"/>`; x += (g.w + gap) * sc; } } return `<g stroke="${col}"${extra}>${s}</g>`; };
  body += all({ c: cw, a: o.out }, `url(#${id}c)`) + all({ c: cw, a: o.out - o.line * 2 }, '#0c0a1e') + all({ c: cw, a: o.in }, `url(#${id}p)`) + all({ c: cw, a: o.in - o.line * 2 }, '#160d33') + all({ c: cw }, `url(#${id}w)`);
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><linearGradient id="${id}c" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset="0" stop-color="#7df3ff"/><stop offset="1" stop-color="#12b9ea"/></linearGradient><linearGradient id="${id}p" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset="0" stop-color="#ff7ab4"/><stop offset="1" stop-color="#ff2478"/></linearGradient><linearGradient id="${id}w" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset="0" stop-color="#fff"/><stop offset=".52" stop-color="#fff"/><stop offset=".53" stop-color="#ffd9ea"/><stop offset="1" stop-color="#ffe14a"/></linearGradient></defs><g transform="${o.t}" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
}
const zh = logo('lz', [[['ni', 'hong', 'wu', 'bu'], 0, 0, 1, 15]], 520, 150, 8.4, { out: 27, in: 16, line: 2.6, t: 'translate(41 22) skewX(-9)' });
const en = logo('le', [[['N', 'Er', 'O', 'N0'], 0, 0, 1, 27], [['S', 'T', 'Er', 'P', 'S2'], 52, 132, 1, 27]], 512, 292, 13.5, { out: 30, in: 18, line: 2.8, t: 'translate(62 30) skewX(-9)' });
const L = { zh, en }, f = path.join(__dirname, '../../src/index.html');
if (process.argv[2]) fs.writeFileSync(process.argv[2], `<body style="margin:0;background:radial-gradient(#3b1d6b,#0c0a1e);padding:20px"><div style="width:600px">${zh}</div><div style="width:300px">${zh}</div><div style="width:460px">${en}</div><div style="width:180px">${en}</div>`);
if (fs.existsSync(f)) { let s = fs.readFileSync(f, 'utf8'); const a = s.indexOf('/*LOGO>*/'), b = s.indexOf('/*<LOGO*/'); if (a > 0 && b > a) { s = s.slice(0, a + 9) + JSON.stringify(L).replace(/<\//g, '<\\/') + s.slice(b); fs.writeFileSync(f, s); console.log('logo', zh.length, en.length); } }
