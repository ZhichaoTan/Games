// ===== the scenery behind every screen: a sky, something far off, the ground along the bottom, and little things drifting by =====
// One picture for each look and each stop of the map (the lobby, the map and the waiting room show a stop's picture too).
// It is drawn as one still SVG for the size of the window. Everything that moves is its own small HTML element that CSS
// moves by transform or opacity only, so a moving cloud never makes the browser paint the picture again. The game never reads it.
const SKY_EL = $('sky');
let skyKey = '', skyW = 0, skyH = 0, skyWant = { ch: 0, orb: true }, skyN = 0;
const srand = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const f1 = v => (+v).toFixed(1);
const skG = (x, y, s, body) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${(+s).toFixed(3)})">${body}</g>`;
const skP = (d, fill, extra) => `<path d="${d}" fill="${fill}"${extra || ''}/>`;
// a band of rolling ground right across: its top edge wanders about y by amp. at(x) is the height of the edge there
function skHill(c, y, amp, n) {
  const pts = []; for (let i = 0; i <= n; i++) pts.push([c.W * i / n, y + amp * (c.r() * 2 - 1)]);
  let d = `M0 ${c.H}L0 ${f1(pts[0][1])}`;
  for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], mx = f1((x0 + x1) / 2); d += `C${mx} ${f1(y0)} ${mx} ${f1(y1)} ${f1(x1)} ${f1(y1)}`; }
  const at = x => { const q = clamp(x / c.W * n, 0, n - 1e-6), i = Math.floor(q), t = q - i; return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t * t * (3 - 2 * t); };
  return { d: d + `L${c.W} ${c.H}z`, at };
}
// a row of mountains with pointed tops
function skPeaks(c, y, amp, n) {
  let d = `M0 ${c.H}L0 ${f1(y)}`; const tops = [];
  for (let i = 0; i < n; i++) { const x0 = c.W * i / n, x1 = c.W * (i + 1) / n, px = x0 + (x1 - x0) * (0.35 + c.r() * 0.3), py = y - amp * (0.5 + c.r() * 0.5); tops.push([px, py, x1 - x0, y - py]); d += `L${f1(px)} ${f1(py)}L${f1(x1)} ${f1(y - amp * 0.12 * c.r())}`; }
  return { d: d + `L${c.W} ${c.H}z`, tops };
}
// ----- things that stand on the ground (drawn about their foot at 0,0; up is negative) -----
const skTree = (c1, c2, c3, trunk) => `<rect x="-3.5" y="-22" width="7" height="24" rx="3" fill="${trunk || '#b88a5c'}"/><circle cx="-11" cy="-29" r="13" fill="${c2}"/><circle cx="11" cy="-30" r="14" fill="${c2}"/><circle cx="0" cy="-43" r="17" fill="${c1}"/><circle cx="-6" cy="-48" r="6" fill="${c3}" opacity=".7"/>`;
const skPine = (c1, c2, snow) => `<rect x="-3" y="-10" width="6" height="12" rx="2" fill="#8f6a4a"/>` + [[0, 25, 30], [-18, 20, 26], [-34, 14, 22]].map(([y, w, h], i) =>
  `<path d="M0 ${y - h - 8}L${w} ${y - 8}Q0 ${y - 2} ${-w} ${y - 8}z" fill="${i % 2 ? c2 : c1}" stroke="${i % 2 ? c2 : c1}" stroke-width="2" stroke-linejoin="round"/>` +
  (snow ? `<path d="M0 ${y - h - 9}L${f1(w * 0.52)} ${f1(y - h * 0.48 - 8)}Q${f1(w * 0.2)} ${f1(y - h * 0.36 - 8)} 0 ${f1(y - h * 0.5 - 6)}Q${f1(-w * 0.25)} ${f1(y - h * 0.34 - 8)} ${f1(-w * 0.52)} ${f1(y - h * 0.48 - 8)}z" fill="${snow}"/>` : '')).join('');
function skBamboo(h, c1, c2, leaf, r) {
  let s = '';
  for (let y = 0; y < h; y += 27) { const hh = Math.min(26, h - y) - 1.2, top = -Math.min(h, y + 26); if (hh > 1) s += `<rect x="-3.6" y="${f1(top)}" width="7.2" height="${f1(hh)}" rx="2.6" fill="${c1}"/><rect x="-3.6" y="${f1(top)}" width="2.4" height="${f1(hh)}" rx="1.2" fill="${c2}" opacity=".55"/>`; }
  for (let k = 0; k < 8; k++) { const y = -h + 4 + k * 11 + r() * 8, right = k % 2, a = right ? 15 + r() * 45 : 165 - r() * 45, l = 15 + r() * 12; s += `<ellipse cx="${f1(l / 2)}" cy="0" rx="${f1(l / 2)}" ry="2.7" fill="${leaf}" transform="translate(0 ${f1(y)}) rotate(${f1(a)})"/>`; }
  return s;
}
const skFlower = (col, mid) => `<path d="M0 0v-10" stroke="#6fb85a" stroke-width="1.6" stroke-linecap="round"/>` + [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-3.9" rx="2.7" ry="3.8" fill="${col}" transform="translate(0 -12) rotate(${a})"/>`).join('') + `<circle cy="-12" r="2.3" fill="${mid || '#ffd84d'}"/>`;
const skCottage = () => `<rect x="-17" y="-21" width="34" height="21" rx="3" fill="#fff8ec"/><path d="M-23 -19L0 -38L23 -19z" fill="#ff9a84" stroke="#ff9a84" stroke-width="3" stroke-linejoin="round"/><rect x="-4" y="-12" width="8" height="12" rx="3.5" fill="#c98a5c"/><rect x="7.5" y="-16" width="6.5" height="6.5" rx="1.5" fill="#bfe3f8"/><rect x="9" y="-44" width="5" height="10" fill="#e9c9a8"/>`;
function skStall(c1, c2) {
  let s = `<rect x="-30" y="-46" width="4" height="46" fill="#caa27a"/><rect x="26" y="-46" width="4" height="46" fill="#caa27a"/><rect x="-33" y="-22" width="66" height="22" rx="3" fill="#f8e0c4"/><rect x="-33" y="-22" width="66" height="5" rx="2.5" fill="#e8c29a"/>`;
  s += `<path d="M-36 -58L-27 -70H27L36 -58z" fill="${c1}"/>`;
  for (let i = 0; i < 6; i++) s += `<path d="M${-36 + i * 12} -58h12v6a6 6 0 0 1-12 0z" fill="${i % 2 ? c1 : c2}"/>`;
  for (let i = 0; i < 3; i++) s += `<path d="M${-22 + i * 18} -70l-4.5 12h9z" fill="${c2}" opacity=".9"/>`;
  return s;
}
const skGift = (c1, c2, rib) => `<rect x="-10" y="-15" width="20" height="15" rx="2.5" fill="${c1}"/><rect x="-11.5" y="-19" width="23" height="5.5" rx="2" fill="${c2}"/><rect x="-2.2" y="-19" width="4.4" height="19" fill="${rib}"/><path d="M0 -19c-6-8-12-2-6 .4zM0 -19c6-8 12-2 6 .4z" fill="${rib}"/>`;
const skBalloon = col => `<g transform="translate(-1 -25)"><path d="M0 1q-3 13 1 24" stroke="rgba(120,90,70,.4)" stroke-width="1" fill="none"/><ellipse cx="0" cy="-12" rx="9.5" ry="12" fill="${col}"/><ellipse cx="-3.4" cy="-16.5" rx="2.4" ry="4" fill="#fff" opacity=".5"/><path d="M-2.2 -.6h4.4l-2.2 3.4z" fill="${col}"/></g>`;
const skChest = () => `<ellipse cx="0" cy="1" rx="24" ry="4" fill="#000" opacity=".12"/><rect x="-16" y="-15" width="32" height="15" rx="2.5" fill="#b9753a"/><path d="M-16 -14a16 12 0 0 1 32 0z" fill="#d48d48"/><rect x="-16" y="-16.5" width="32" height="3.6" fill="#ffd24a"/><rect x="-11" y="-26" width="3" height="26" fill="#ffd24a" opacity=".9"/><rect x="8" y="-26" width="3" height="26" fill="#ffd24a" opacity=".9"/><rect x="-3.2" y="-18.5" width="6.4" height="8" rx="1.6" fill="#ffe680" stroke="#c98612" stroke-width="1"/>`;
const skIngot = () => `<path d="M-10 -5q10 5 20 0q-1 8-10 8t-10-8z" fill="#ffc62e" stroke="#c98612" stroke-width=".9"/><ellipse cx="0" cy="-6.6" rx="5.2" ry="4.2" fill="#ffe680" stroke="#c98612" stroke-width=".9"/>`;
const skSnowman = () => `<ellipse cx="2" cy="1" rx="16" ry="3.6" fill="#b9d2ec" opacity=".6"/><circle cx="0" cy="-10" r="11" fill="#fff"/><circle cx="0" cy="-27" r="8" fill="#fff"/><path d="M0 -27l8.5 2-8.5 1.6z" fill="#ff9a3c"/><circle cx="-3" cy="-29.4" r="1.1" fill="#4a3328"/><circle cx="3.2" cy="-29.4" r="1.1" fill="#4a3328"/><path d="M-7 -21q7 4 14 0" stroke="#ff7a8a" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M5 -20l3 8" stroke="#ff7a8a" stroke-width="3" stroke-linecap="round"/><rect x="-5.5" y="-42" width="11" height="8" rx="1.5" fill="#6a8fd0"/><rect x="-8.5" y="-35.5" width="17" height="2.6" rx="1.3" fill="#6a8fd0"/><circle cx="0" cy="-13" r="1.1" fill="#4a3328"/><circle cx="0" cy="-8" r="1.1" fill="#4a3328"/>`;
const skTent = () => `<ellipse cx="0" cy="-8" rx="34" ry="22" fill="#ffd27a" opacity=".22"/><path d="M-23 0L0 -31L23 0z" fill="#ff9d5c" stroke="#ff9d5c" stroke-width="2" stroke-linejoin="round"/><path d="M-7 0L0 -19L7 0z" fill="#ffe9a8"/><path d="M0 -31v-5" stroke="#8a6a4a" stroke-width="1.4"/>`;
// a rope from one point to another that sags in the middle, with things hung along it
function skRope(x0, y0, x1, y1, sag, n, each, col) {
  let s = `<path d="M${f1(x0)} ${f1(y0)}Q${f1((x0 + x1) / 2)} ${f1((y0 + y1) / 2 + sag * 2)} ${f1(x1)} ${f1(y1)}" stroke="${col}" stroke-width="1.3" fill="none"/>`;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = 1 - t, x = u * u * x0 + 2 * u * t * (x0 + x1) / 2 + t * t * x1, y = u * u * y0 + 2 * u * t * ((y0 + y1) / 2 + sag * 2) + t * t * y1; s += each(x, y, i); }
  return s;
}
// ----- the night fair's things -----
function skHouse(w, h, wall, roof, win, snow) {
  let s = `<rect x="${f1(-w / 2)}" y="${f1(-h)}" width="${f1(w)}" height="${f1(h + 2)}" fill="${wall}"/>`;
  const rf = `M${f1(-w / 2 - 9)} ${f1(-h - 3)}Q${f1(-w / 2 - 1)} ${f1(-h - 1)} ${f1(-w * 0.26)} ${f1(-h - 16)}H${f1(w * 0.26)}Q${f1(w / 2 + 1)} ${f1(-h - 1)} ${f1(w / 2 + 9)} ${f1(-h - 3)}L${f1(w / 2 + 4)} ${f1(-h + 3)}H${f1(-w / 2 - 4)}z`;
  s += skP(rf, roof);
  if (snow) s += `<path d="M${f1(-w / 2 - 8)} ${f1(-h - 3)}Q${f1(-w / 2 - 1)} ${f1(-h - 1)} ${f1(-w * 0.26)} ${f1(-h - 16)}H${f1(w * 0.26)}Q${f1(w / 2 + 1)} ${f1(-h - 1)} ${f1(w / 2 + 8)} ${f1(-h - 3)}Q${f1(w * 0.3)} ${f1(-h - 6)} ${f1(w * 0.2)} ${f1(-h - 9)}Q0 ${f1(-h - 5)} ${f1(-w * 0.2)} ${f1(-h - 9)}Q${f1(-w * 0.3)} ${f1(-h - 6)} ${f1(-w / 2 - 8)} ${f1(-h - 3)}z" fill="${snow}"/>`;
  const n = w > 50 ? 3 : 2;
  for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + 0.5) / n; s += `<rect x="${f1(x - 4)}" y="${f1(-h * 0.7)}" width="8" height="${f1(Math.min(12, h * 0.36))}" rx="1.5" fill="${win}"/>`; }
  return s;
}
const skLamp = (c1, c2) => `<path d="M0 -6v6" stroke="#5b3a2a" stroke-width="1.4"/><rect x="-5" y="0" width="10" height="4" rx="1.5" fill="#f7c64a"/><ellipse cx="0" cy="17" rx="15" ry="13.5" fill="${c1}"/><ellipse cx="0" cy="17" rx="8" ry="13.5" fill="${c2}" opacity=".45"/><rect x="-5" y="28.5" width="10" height="4" rx="1.5" fill="#f7c64a"/><path d="M-2 33v8M0 33v10M2 33v8" stroke="#f7c64a" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="-5" cy="12" rx="3.4" ry="5.5" fill="#fff" opacity=".28"/>`;
const skGate = () => `<rect x="-30" y="-58" width="7" height="58" fill="#b5362c"/><rect x="23" y="-58" width="7" height="58" fill="#b5362c"/><rect x="-32" y="-6" width="11" height="6" fill="#6b5a66"/><rect x="21" y="-6" width="11" height="6" fill="#6b5a66"/><rect x="-36" y="-56" width="72" height="9" rx="2" fill="#c8402f"/><rect x="-36" y="-56" width="72" height="2.4" fill="#f7c64a"/><path d="M-48 -66Q-38 -62 -33 -74H33Q38 -62 48 -66L43 -59H-43z" fill="#2c2350" stroke="#f7c64a" stroke-width="1.2" stroke-linejoin="round"/><rect x="-11" y="-55" width="22" height="13" rx="2" fill="#23306a" stroke="#f7c64a" stroke-width="1.2"/><path d="M-5 -48.5h10" stroke="#f7c64a" stroke-width="1.6" stroke-linecap="round"/>`;
const skPost = () => `<rect x="-1.6" y="-44" width="3.2" height="44" fill="#2a2440"/><rect x="-5" y="-3" width="10" height="3" rx="1" fill="#2a2440"/><circle cx="0" cy="-48" r="15" fill="#ffd27a" opacity=".2"/><rect x="-5" y="-54" width="10" height="11" rx="2.5" fill="#ffe2a0"/><path d="M-7 -54h14l-3 -5h-8z" fill="#2a2440"/>`;
const skStone = () => `<rect x="-9" y="-4" width="18" height="4" rx="1" fill="#5f6a72"/><rect x="-3.5" y="-18" width="7" height="14" fill="#6c7880"/><circle cx="0" cy="-25" r="15" fill="#ffd27a" opacity=".22"/><rect x="-8" y="-31" width="16" height="13" rx="1.5" fill="#76848c"/><rect x="-4.5" y="-28.5" width="9" height="8" rx="1" fill="#ffe2a0"/><path d="M-13 -31Q0 -42 13 -31z" fill="#5f6a72"/><circle cx="0" cy="-38.5" r="2" fill="#5f6a72"/>`;

// ----- little things that drift: each is an <i> that CSS moves (see .fl in the page's styles) -----
function skFloat(kind, n, c, o) {
  o = o || {};
  let h = '';
  for (let i = 0; i < n; i++) {
    const d = (o.d ? o.d[0] + c.r() * (o.d[1] - o.d[0]) : 14), y = o.y ? o.y[0] + c.r() * (o.y[1] - o.y[0]) : 0;
    h += `<i class="fl f-${kind}" style="--x:${f1(o.x ? o.x[0] + c.r() * (o.x[1] - o.x[0]) : c.r() * 100)}%;--y:${f1(y)}%;--d:${f1(d)}s;--dl:${f1(-c.r() * d)}s;--sw:${f1(2.2 + c.r() * 3)}s;--s:${(o.s ? o.s[0] + c.r() * (o.s[1] - o.s[0]) : 1).toFixed(2)}${o.col ? `;--c:${o.col[i % o.col.length]}` : ''}"><b>${typeof o.inner === 'function' ? o.inner(i) : o.inner || ''}</b></i>`;
  }
  return h;
}
const SK_CLOUD = '<svg viewBox="0 0 120 56" aria-hidden="true"><g fill="currentColor"><circle cx="34" cy="32" r="18"/><circle cx="60" cy="24" r="24"/><circle cx="86" cy="34" r="16"/><rect x="18" y="32" width="84" height="18" rx="9"/></g></svg>';
const skClouds = (c, n, col, y) => skFloat('cloud', n, c, { d: [70, 130], y: y || [5, 26], s: [0.7, 1.35], col: [col], inner: SK_CLOUD });
const skLantern = () => `<svg viewBox="0 0 30 40" aria-hidden="true"><ellipse cx="15" cy="17" rx="15" ry="17" fill="#ffb347" opacity=".28"/><path d="M8 6C10.5 4 19.5 4 22 6L24 24C19 27 11 27 6 24z" fill="#ffb04a"/><path d="M8 6C10.5 4 19.5 4 22 6L22.6 12C18 14 12 14 7.4 12z" fill="#ff8a3d"/><ellipse cx="15" cy="24.6" rx="9" ry="2" fill="#ffe7a8"/><path d="M15 26.5c-1.4 1.5-1.2 3.4 0 4.8c1.2-1.4 1.4-3.3 0-4.8z" fill="#ffd34d"/></svg>`;

// ----- the pictures -----
function skyScene(theme, ch, W, H, opt) {
  const u = clamp(Math.min(W, H * 0.8) / 390, 0.9, 1.7), G = clamp(H * 0.26, 150, 290), gy = H - G;
  const c = { W, H, u, G, gy, r: srand(7 + ch * 31 + (theme === 'pal' ? 0 : 500)) }, r = c.r, id = 'sk' + (skyN++) + '-';
  const ox = W * 0.13, oy = H * 0.235;
  let s = '', fl = '', bg = '', defs = '', sp = '';
  // a piece that moves: its own small SVG in an HTML element at (x, y). box is [left, top, width, height] about the piece's own
  // origin, the point that stays put while it sways
  const mv = (x, y, sz, box, body, cls, st) => { sp += `<i class="sp ${cls}" style="left:${f1(x)}px;top:${f1(y)}px${st || ''}"><svg viewBox="${box.join(' ')}" style="left:${f1(box[0] * sz)}px;top:${f1(box[1] * sz)}px;width:${f1(box[2] * sz)}px;height:${f1(box[3] * sz)}px" aria-hidden="true">${body}</svg></i>`; return ''; };
  // the soft light round a lamp, which breathes
  const halo = (x, y, rr, col) => { sp += `<i class="sp halo" style="left:${f1(x)}px;top:${f1(y)}px;--r:${f1(rr)}px;--c:${col};animation-delay:${f1(-r() * 3)}s"></i>`; return ''; };
  const off = () => `;animation-delay:${f1(-r() * 3.6)}s`;
  const glow = (name, col, a) => { defs += `<radialGradient id="${id}${name}"><stop offset="0" stop-color="${col}" stop-opacity="${a}"/><stop offset=".55" stop-color="${col}" stop-opacity="${a * 0.28}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`; return `url(#${id}${name})`; };
  const place = (h, x, sz, body, sink, box) => (box ? mv(x, h.at(x) + (sink == null ? 3 : sink) * u, sz * u, box, body, 'sway', off()) : skG(x, h.at(x) + (sink == null ? 3 : sink) * u, sz * u, body));
  const FLB = [-8, -22, 16, 23];   // a flower's box
  if (theme === 'pal') {
    if (ch === 0) {
      bg = 'linear-gradient(180deg,#9fd8fb 0%,#c6eafc 36%,#e6f6ee 68%,#dcf2c6 100%)';
      if (opt.orb) {
        s += `<circle cx="${f1(ox)}" cy="${f1(oy)}" r="${f1(70 * u)}" fill="${glow('g', '#fff2b0', 0.9)}"/><circle cx="${f1(ox)}" cy="${f1(oy)}" r="${f1(23 * u)}" fill="#ffe27a" stroke="#ffc94a" stroke-width="${f1(2.6 * u)}"/>`;
        mv(ox, oy, u, [-42, -42, 84, 84], '<g stroke="#ffd25a" stroke-width="3.4" stroke-linecap="round">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i * Math.PI / 5, ca = Math.cos(a), sa = Math.sin(a); return `<path d="M${f1(31 * ca)} ${f1(31 * sa)}L${f1(39 * ca)} ${f1(39 * sa)}"/>`; }).join('') + '</g>', 'turn');
      }
      const h1 = skHill(c, gy + G * 0.02, 13 * u, 5), h2 = skHill(c, gy + G * 0.28, 11 * u, 4), h3 = skHill(c, gy + G * 0.56, 8 * u, 5), h4 = skHill(c, gy + G * 0.83, 5 * u, 6);
      s += skP(h1.d, '#cdeeb3') + place(h1, W * 0.3, 0.55, skTree('#aee092', '#9fd682', '#c9eeb2')) + place(h1, W * 0.7, 0.62, skCottage()) + place(h1, W * 0.79, 0.5, skTree('#aee092', '#9fd682', '#c9eeb2')) + place(h1, W * 0.52, 0.42, skTree('#b6e49a', '#a6da8a', '#cff0b8'));
      s += skP(h2.d, '#b6e597') + place(h2, W * 0.07, 1.25, skTree('#8fd272', '#80c863', '#b6e89b')) + place(h2, W * 0.935, 1.1, skTree('#8fd272', '#80c863', '#b6e89b')) + place(h2, W * 0.2, 0.8, skTree('#9bd97e', '#8ccf6f', '#bdeaa3'));
      s += skP(h3.d, '#a2db80');
      const FC = ['#ff9fc0', '#ffffff', '#ffd25a', '#c9b3ff', '#ff9a8a'];
      for (let i = 0; i < 9; i++) { const x = W * (0.04 + 0.92 * (i + r() * 0.7) / 9); s += place(h3, x, 0.75 + r() * 0.3, skFlower(FC[i % 5]), 1, i % 2 ? FLB : null); }
      s += skP(h4.d, '#93d26e');
      for (let i = 0; i < 6; i++) { const x = W * (0.03 + 0.94 * (i + r() * 0.8) / 6); s += place(h4, x, 1 + r() * 0.35, skFlower(FC[(i + 2) % 5]), 2, i % 2 ? null : FLB); }
      for (let i = 0; i < 5; i++) { const x = W * r(), y = h4.at(x) + (8 + r() * (H - h4.at(x) - 12)) ; s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(16 * u)}" ry="${f1(3.4 * u)}" fill="#a6dd84" opacity=".8"/>`; }
      fl = skClouds(c, 3, '#ffffff') + skFloat('bfly', 2, c, { d: [9, 14], x: [20, 80], y: [gy / H * 100 - 6, gy / H * 100 + 8], col: ['#ffb3cf', '#ffe27a'] }) + skFloat('seed', 5, c, { d: [16, 26] });
    } else if (ch === 1) {
      bg = 'linear-gradient(180deg,#b6d8fa 0%,#d9ebfd 38%,#f1f7ff 70%,#e6f1fb 100%)';
      if (opt.orb) s += `<circle cx="${f1(ox)}" cy="${f1(oy)}" r="${f1(74 * u)}" fill="${glow('g', '#ffffff', 0.95)}"/><circle cx="${f1(ox)}" cy="${f1(oy)}" r="${f1(21 * u)}" fill="#fffdf2"/>`;
      const pk = skPeaks(c, gy + G * 0.12, 58 * u, Math.max(3, Math.round(W / (150 * u))));
      s += skP(pk.d, '#c5dbf2', ' stroke="#c5dbf2" stroke-width="6" stroke-linejoin="round"');
      for (const [px, py, w, hh] of pk.tops) s += `<path d="M${f1(px)} ${f1(py)}L${f1(px + w * 0.11)} ${f1(py + hh * 0.34)}L${f1(px + w * 0.05)} ${f1(py + hh * 0.27)}L${f1(px)} ${f1(py + hh * 0.36)}L${f1(px - w * 0.05)} ${f1(py + hh * 0.26)}L${f1(px - w * 0.1)} ${f1(py + hh * 0.34)}z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`;
      const h2 = skHill(c, gy + G * 0.26, 10 * u, 4), h3 = skHill(c, gy + G * 0.52, 8 * u, 5), h4 = skHill(c, gy + G * 0.8, 4 * u, 5);
      s += skP(h2.d, '#dbe9f8') + place(h2, W * 0.25, 0.7, skPine('#8fc3a6', '#7fb596', '#fff')) + place(h2, W * 0.66, 0.62, skPine('#8fc3a6', '#7fb596', '#fff')) + place(h2, W * 0.44, 0.5, skPine('#9bcab0', '#8cbda2', '#fff'));
      s += skP(h3.d, '#eaf3fc') + place(h3, W * 0.07, 1.3, skPine('#6fb394', '#5fa585', '#fff')) + place(h3, W * 0.93, 1.2, skPine('#6fb394', '#5fa585', '#fff')) + place(h3, W * 0.17, 0.9, skPine('#7cba9c', '#6cab8c', '#fff'));
      s += skP(h4.d, '#f8fbff');
      const pw = Math.min(W * 0.56, 430 * u), py = gy + G * 0.9;
      s += `<ellipse cx="${f1(W / 2)}" cy="${f1(py)}" rx="${f1(pw / 2)}" ry="${f1(17 * u)}" fill="#b9e0f7" stroke="#fff" stroke-width="${f1(3 * u)}"/><ellipse cx="${f1(W / 2)}" cy="${f1(py + 2 * u)}" rx="${f1(pw / 2 - 8 * u)}" ry="${f1(11 * u)}" fill="#a5d5f2"/>` +
        `<path d="M${f1(W / 2 - pw * 0.28)} ${f1(py - 3 * u)}l${f1(26 * u)} ${f1(-5 * u)}M${f1(W / 2 + pw * 0.08)} ${f1(py + 5 * u)}l${f1(34 * u)} ${f1(-6 * u)}M${f1(W / 2 - pw * 0.1)} ${f1(py + 7 * u)}l${f1(14 * u)} ${f1(-3 * u)}" stroke="#fff" stroke-width="${f1(2.2 * u)}" stroke-linecap="round" opacity=".85"/>`;
      s += skG(W * 0.8, h4.at(W * 0.8) + 9 * u, 0.95 * u, skSnowman());
      fl = skClouds(c, 2, '#ffffff') + skFloat('snow', 16, c, { d: [9, 18], s: [0.6, 1.5] });
    } else if (ch === 2) {
      bg = 'linear-gradient(180deg,#b9e6c5 0%,#d9f4da 38%,#edfae2 68%,#d3eebd 100%)';
      s += `<g fill="#fff" opacity=".22"><path d="M${f1(W * 0.62)} 0L${f1(W * 0.78)} 0L${f1(W * 0.3)} ${H}L${f1(W * 0.1)} ${H}z"/><path d="M${f1(W * 0.9)} 0L${W} 0L${f1(W * 0.62)} ${H}L${f1(W * 0.48)} ${H}z"/></g>`;
      const n = Math.max(7, Math.round(W / (52 * u)));
      for (let i = 0; i < n; i++) { const x = W * (i + 0.2 + r() * 0.6) / n, hh = (H * (0.34 + r() * 0.3)) / (0.62 * u); s += skG(x, gy + G * 0.3, 0.62 * u, skBamboo(hh, '#bfe3b6', '#d6f0cf', '#c6e8bd', r)); }
      const h2 = skHill(c, gy + G * 0.3, 8 * u, 4), h3 = skHill(c, gy + G * 0.58, 7 * u, 5), h4 = skHill(c, gy + G * 0.84, 4 * u, 5);
      s += skP(h2.d, '#bfe5a8');
      for (const [fx, hf] of [[0.035, 0.66], [0.11, 0.5], [0.965, 0.6], [0.885, 0.46], [0.19, 0.36], [0.81, 0.34]]) s += skG(W * fx, h2.at(W * fx) + 6 * u, 1.05 * u, skBamboo(H * hf / (1.05 * u), '#7cc76a', '#a5e08f', '#6dbb5c', r));
      s += skP(h3.d, '#a9da92') + skP(h4.d, '#97cf80');
      for (let i = 0; i < 5; i++) { const x = W * (0.08 + 0.84 * (i + r() * 0.6) / 5); s += skG(x, h4.at(x) + 3 * u, (0.8 + r() * 0.4) * u, `<path d="M-5 0Q-4 -13 0 -17Q4 -13 5 0z" fill="#c9a476"/><path d="M-5 0Q-4 -13 0 -17" stroke="#a9825a" stroke-width="1" fill="none"/><path d="M-4.4 -5h8.8M-3.6 -10h7.2" stroke="#a9825a" stroke-width="1"/>`); }
      for (let i = 0; i < 4; i++) { const x = W * r(); s += `<ellipse cx="${f1(x)}" cy="${f1(h4.at(x) + 12 * u + r() * 20 * u)}" rx="${f1((9 + r() * 7) * u)}" ry="${f1(4.4 * u)}" fill="#c9d3c4"/>`; }
      fl = skFloat('leaf', 9, c, { d: [10, 19], s: [0.8, 1.4], col: ['#7cc76a', '#9bd985', '#6dbb5c'] }) + skFloat('seed', 4, c, { d: [18, 28] });
    } else if (ch === 3) {
      bg = 'linear-gradient(180deg,#ffcfe0 0%,#ffe3e9 38%,#fff0e6 68%,#ffe2cb 100%)';
      const BC = ['#ff9fb8', '#ffd25a', '#8fd3ff', '#b9a3ff', '#9fe0a0', '#ffb07a'];
      if (opt.rope) s += skRope(-10, H * 0.118, W + 10, H * 0.124, 14 * u, Math.max(9, Math.round(W / (38 * u))), (x, y, i) => `<path d="M${f1(x - 7 * u)} ${f1(y - 0.5)}h${f1(14 * u)}l${f1(-7 * u)} ${f1(15 * u)}z" fill="${BC[i % 6]}"/>`, '#d9a58e');
      if (opt.orb) {
        // a hot-air balloon with a present in its basket
        let b = `<path d="M-9 20L-6 31M9 20L6 31" stroke="#b98a6a" stroke-width="1.2"/><rect x="-7" y="31" width="14" height="10" rx="2.5" fill="#d9a56e"/><rect x="-7" y="31" width="14" height="3" rx="1.5" fill="#b9814a"/><rect x="-3.4" y="26" width="6.8" height="6" rx="1" fill="#ff7a8a"/><path d="M0 26v6" stroke="#ffe27a" stroke-width="1.4"/>`;
        b += `<path d="M0 -30C19 -30 26 -15 26 -4C26 9 13 17 9 21H-9C-13 17 -26 9 -26 -4C-26 -15 -19 -30 0 -30z" fill="#ff9fb8"/><path d="M0 -30C8 -30 12 -15 12 -4C12 9 6 17 4 21H-4C-6 17 -12 9 -12 -4C-12 -15 -8 -30 0 -30z" fill="#fff6ee"/><path d="M-26 -4C-26 -15 -19 -30 0 -30C-10 -27 -17 -15 -17 -4z" fill="#fff" opacity=".28"/>`;
        mv(ox, oy, 1.05 * u, [-28, -32, 56, 76], b, 'bob');
      }
      const h2 = skHill(c, gy + G * 0.3, 5 * u, 4), h4 = skHill(c, gy + G * 0.72, 3 * u, 5);
      s += skP(h2.d, '#ffd9c4');
      s += place(h2, W * 0.5, 0.78, skStall('#ffd25a', '#fff6e0'), 6) + place(h2, W * 0.31, 0.6, skTree('#ffc2d6', '#ffb0c9', '#ffe1ea', '#c99a7a')) + place(h2, W * 0.7, 0.6, skTree('#ffc2d6', '#ffb0c9', '#ffe1ea', '#c99a7a'));
      s += skP(h4.d, '#ffcbb0');
      s += skG(W * 0.15, h4.at(W * 0.15) + 8 * u, 1.3 * u, skStall('#ff8f8f', '#fff6ee') + skG(-14, -22, 0.8, skGift('#8fd3ff', '#6fc0f2', '#fff')) + skG(6, -22, 0.9, skGift('#ffd25a', '#f2bd3a', '#ff7a8a')) + skG(22, -22, 0.62, skGift('#b9a3ff', '#a48cf0', '#fff')));
      s += skG(W * 0.86, h4.at(W * 0.86) + 8 * u, 1.2 * u, skStall('#7fc4ff', '#f4fbff') + skG(-10, -22, 0.9, skGift('#ff9fb8', '#f285a2', '#fff')) + skG(14, -22, 0.75, skGift('#9fe0a0', '#84cf86', '#ffd25a')));
      s += skG(W * 0.17, H - 10 * u, 1.3 * u, skGift('#ff8f8f', '#f27676', '#ffe27a')) + skG(W * 0.17 + 24 * u, H - 8 * u, 0.9 * u, skGift('#8fd3ff', '#6fc0f2', '#fff')) + skG(W * 0.83, H - 9 * u, 1.2 * u, skGift('#b9a3ff', '#a48cf0', '#ffe27a')) + skG(W * 0.83 - 22 * u, H - 7 * u, 0.85 * u, skGift('#ffd25a', '#f2bd3a', '#ff7a8a'));
      const BB = [-12, -51, 23, 53];
      mv(W * 0.15 + 46 * u, h4.at(W * 0.15) - 12 * u, 1.1 * u, BB, skBalloon('#ff9fb8'), 'sway', off()); mv(W * 0.15 + 55 * u, h4.at(W * 0.15) - 10 * u, 0.9 * u, BB, skBalloon('#ffd25a'), 'sway', off());
      mv(W * 0.86 - 44 * u, h4.at(W * 0.86) - 9 * u, 1.1 * u, BB, skBalloon('#8fd3ff'), 'sway', off()); mv(W * 0.86 - 53 * u, h4.at(W * 0.86) - 8 * u, 0.9 * u, BB, skBalloon('#b9a3ff'), 'sway', off());
      fl = skClouds(c, 2, '#fff6f2') + skFloat('balloon', 3, c, { d: [22, 34], s: [0.8, 1.2], inner: i => `<svg viewBox="-12 -51 24 54" aria-hidden="true">${skBalloon(['#ff9fb8', '#ffd25a', '#b9a3ff'][i % 3])}</svg>` }) + skFloat('conf', 8, c, { d: [9, 16], col: BC });
    } else if (ch === 4) {
      bg = 'linear-gradient(180deg,#ffd98a 0%,#ffe9b8 36%,#fff5dc 66%,#ffe6b8 100%)';
      const sx = W * 0.5, sy = gy + G * 0.2;
      s += `<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(190 * u)}" fill="${glow('g', '#fffbe8', 1)}"/><circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(62 * u)}" fill="#fffae0"/><circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(62 * u)}" fill="none" stroke="#ffe9a6" stroke-width="${f1(3 * u)}"/>`;
      const h1 = skHill(c, gy + G * 0.1, 16 * u, 4), h2 = skHill(c, gy + G * 0.34, 12 * u, 4), h3 = skHill(c, gy + G * 0.6, 8 * u, 5), h4 = skHill(c, gy + G * 0.84, 4 * u, 5);
      s += skP(h1.d, '#f6d58a') + skP(h2.d, '#d6cb72');
      s += place(h2, W * 0.08, 1.1, skTree('#e9b54a', '#dba23a', '#f6d27a')) + place(h2, W * 0.24, 0.72, skTree('#f0c35a', '#e2b048', '#f8dc8e')) + place(h2, W * 0.93, 1.0, skTree('#e9b54a', '#dba23a', '#f6d27a'));
      // a path winding up to a little flag
      const fx = W * 0.62, fy = h2.at(fx);
      s += `<path d="M${f1(fx)} ${f1(fy + 2)}v${f1(-30 * u)}" stroke="#a9825a" stroke-width="${f1(2 * u)}"/><path d="M${f1(fx)} ${f1(fy - 28 * u)}l${f1(17 * u)} ${f1(5 * u)}l${f1(-17 * u)} ${f1(6 * u)}z" fill="#ff7a6a"/>`;
      s += skP(h3.d, '#b9c264');
      s += `<path d="M${f1(fx)} ${f1(fy + 3)}Q${f1(fx - 50 * u)} ${f1(gy + G * 0.5)} ${f1(fx + 10 * u)} ${f1(gy + G * 0.66)}T${f1(fx - 30 * u)} ${H}" stroke="#f4e3b0" stroke-width="${f1(9 * u)}" fill="none" stroke-linecap="round" opacity=".75"/>`;
      s += skP(h4.d, '#a3b556');
      const gold = (x, y, sz, n2) => { let q = ''; for (let i = 0; i < n2; i++) q += skG((i - (n2 - 1) / 2) * 13 + (i % 2 ? 2 : 0), i % 2 ? -7 : 0, 1, skIngot()); return skG(x, y, sz * u, `<ellipse cx="0" cy="3" rx="${12 + n2 * 6}" ry="4" fill="#000" opacity=".1"/>` + q); };
      s += skG(W * 0.85, h4.at(W * 0.85) + 10 * u, 1.5 * u, skChest()) + gold(W * 0.85 + 34 * u, h4.at(W * 0.85) + 16 * u, 1, 2) + gold(W * 0.14, h4.at(W * 0.14) + 12 * u, 1.25, 3) + gold(W * 0.4, H - 12 * u, 1, 2) + gold(W * 0.62, H - 16 * u, 0.9, 1);
      fl = skClouds(c, 2, '#fff8e6') + skFloat('glint', 9, c, { d: [2.4, 4.6], y: [gy / H * 100 + 2, 97], s: [0.7, 1.3], col: ['#ffffff', '#fff3b0'] }) + skFloat('leaf', 4, c, { d: [12, 20], col: ['#e9a53a', '#f2c25a'] });
    } else {
      bg = 'linear-gradient(180deg,#6a74d6 0%,#958ae4 38%,#d0a3df 72%,#f6c3cf 100%)';
      for (let i = 0; i < 46; i++) s += `<circle cx="${f1(r() * W)}" cy="${f1(r() * gy * 0.92)}" r="${f1((0.6 + r() * 1.1) * u)}" fill="#fff" opacity="${(0.45 + r() * 0.5).toFixed(2)}"/>`;
      if (opt.orb) { defs += `<mask id="${id}m"><rect x="${f1(ox - 40 * u)}" y="${f1(oy - 40 * u)}" width="${f1(80 * u)}" height="${f1(80 * u)}" fill="#fff"/><circle cx="${f1(ox + 10 * u)}" cy="${f1(oy - 6 * u)}" r="${f1(19 * u)}" fill="#000"/></mask>`; s += `<circle cx="${f1(ox)}" cy="${f1(oy)}" r="${f1(62 * u)}" fill="${glow('g', '#fff6d0', 0.55)}"/><circle cx="${f1(ox)}" cy="${f1(oy)}" r="${f1(22 * u)}" fill="#fff6d0" mask="url(#${id}m)"/>`; }
      const h1 = skHill(c, gy + G * 0.04, 14 * u, 4), h2 = skHill(c, gy + G * 0.3, 11 * u, 4), h3 = skHill(c, gy + G * 0.56, 8 * u, 5), h4 = skHill(c, gy + G * 0.82, 4 * u, 5);
      s += skP(h1.d, '#9287d6') + skP(h2.d, '#7b72c8');
      s += place(h2, W * 0.07, 1.25, skTree('#5b55a8', '#524c9c', '#6e68ba', '#463f86')) + place(h2, W * 0.94, 1.15, skTree('#5b55a8', '#524c9c', '#6e68ba', '#463f86')) + place(h2, W * 0.22, 0.75, skTree('#665fb4', '#5c55a8', '#7972c4', '#463f86'));
      s += skP(h3.d, '#665fb6');
      const y0 = h3.at(W * 0.1) - 44 * u, y1 = h3.at(W * 0.9) - 44 * u, LC = ['#ffe27a', '#ff9fb8', '#9fe0ff', '#ffd25a'];
      s += `<path d="M${f1(W * 0.1)} ${f1(h3.at(W * 0.1) + 4)}V${f1(y0)}M${f1(W * 0.9)} ${f1(h3.at(W * 0.9) + 4)}V${f1(y1)}" stroke="#463f86" stroke-width="${f1(3 * u)}" stroke-linecap="round"/>` +
        skRope(W * 0.1, y0, W * 0.9, y1, 13 * u, Math.max(8, Math.round(W / (40 * u))), (x, y, i) => `<circle cx="${f1(x)}" cy="${f1(y + 4 * u)}" r="${f1(9 * u)}" fill="${LC[i % 4]}" opacity=".22"/><circle cx="${f1(x)}" cy="${f1(y + 4 * u)}" r="${f1(3.2 * u)}" fill="${LC[i % 4]}"/>`, '#3d376f');
      s += skP(h4.d, '#5852a6');
      s += skG(W * 0.82, h4.at(W * 0.82) + 6 * u, 1.25 * u, skTent());
      // the blanket and the basket
      s += skG(W * 0.24, h4.at(W * 0.24) + 22 * u, 1.2 * u, `<path d="M-30 4L-20 -8H22L32 4z" fill="#fff0f0"/><path d="M-30 4L-20 -8H-9L-13 4zM1 4L2 -8H12L18 4z" fill="#ff8f9f" opacity=".85"/><path d="M-10 -10h20l-3 -9h-14z" fill="#d9a56e"/><path d="M-7 -19c0-9 14-9 14 0" fill="none" stroke="#b9814a" stroke-width="2"/><circle cx="-2" cy="-20" r="3" fill="#ff7a6a"/><circle cx="4" cy="-20.5" r="3" fill="#ffd25a"/>`);
      halo(W * 0.82, h4.at(W * 0.82) - 6 * u, 46 * u, 'rgba(255,214,130,.55)');
      fl = skFloat('glint', 7, c, { d: [2.6, 5], y: [3, gy / H * 100 - 10], s: [0.45, 0.85], col: ['#ffffff', '#fff3b0'] }) + skFloat('fly', 8, c, { d: [7, 13], y: [gy / H * 100 - 12, 94] }) + '<i class="fl f-shoot"><b></b></i>';
    }
  } else {
    const h = ch === 4 ? 244 : LV.CH[ch] ? LV.CH[ch].hue : 268, hs = (a, b2, l) => `hsl(${(h + a + 360) % 360},${b2}%,${l}%)`;
    bg = ch === 4 ? 'radial-gradient(90% 60% at 80% 82%,rgba(255,176,84,.55) 0%,rgba(255,150,70,.18) 45%,transparent 72%),linear-gradient(180deg,hsl(238,46%,10%) 0%,hsl(248,40%,16%) 42%,hsl(268,34%,22%) 70%,hsl(18,46%,30%) 100%)'
      : `radial-gradient(120% 70% at 50% 108%,${hs(18, 55, 34)} 0%,transparent 62%),linear-gradient(180deg,${hs(0, 48, 10)} 0%,${hs(0, 44, 16)} 40%,${hs(8, 42, 23)} 78%,${hs(14, 44, 27)} 100%)`;
    for (let i = 0; i < 54; i++) s += `<circle cx="${f1(r() * W)}" cy="${f1(r() * gy)}" r="${f1((0.55 + r() * 1.05) * u)}" fill="#fff" opacity="${(0.3 + r() * 0.55).toFixed(2)}"/>`;
    const moon = (x, y, rr, full) => {
      let q = `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr * 3)}" fill="${glow('g', '#ffe9b0', 0.5)}"/>`;
      if (full) q += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="#ffefc2"/><circle cx="${f1(x - rr * 0.3)}" cy="${f1(y - rr * 0.25)}" r="${f1(rr * 0.2)}" fill="#e9d29c" opacity=".55"/><circle cx="${f1(x + rr * 0.3)}" cy="${f1(y + rr * 0.3)}" r="${f1(rr * 0.27)}" fill="#e9d29c" opacity=".45"/><circle cx="${f1(x + rr * 0.42)}" cy="${f1(y - rr * 0.4)}" r="${f1(rr * 0.11)}" fill="#e9d29c" opacity=".5"/>`;
      else { defs += `<mask id="${id}m"><rect x="${f1(x - rr * 2)}" y="${f1(y - rr * 2)}" width="${f1(rr * 4)}" height="${f1(rr * 4)}" fill="#fff"/><circle cx="${f1(x + rr * 0.45)}" cy="${f1(y - rr * 0.28)}" r="${f1(rr * 0.86)}" fill="#000"/></mask>`; q += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="#ffefc2" mask="url(#${id}m)"/>`; }
      return q;
    };
    const dark = l => hs(0, 46, l), WIN = '#ffd27a', LB = [-16, -7, 32, 52], WARM = 'rgba(255,205,120,.6)';
    const twk = skFloat('glint', 8, c, { d: [2.6, 5], y: [3, gy / H * 100 - 10], s: [0.45, 0.85], col: ['#ffffff', '#ffe9b0'] });
    // a row of the fair's houses along a line
    const row = (hl, n, wall, roof, sz, snow) => { let q = ''; for (let i = 0; i < n; i++) { const x = W * (i + 0.15 + r() * 0.7) / n, w = 44 + r() * 30, hh = 26 + r() * 26; q += skG(x, hl.at(x) + 6 * u, sz * u, skHouse(w, hh, wall, roof, WIN, snow)); } return q; };
    if (ch === 0) {
      if (opt.orb) s += moon(ox, oy, 23 * u, true);
      if (opt.rope) s += skRope(-10, H * 0.112, W + 10, H * 0.118, 13 * u, Math.max(5, Math.round(W / (74 * u))), (x, y, i) => mv(x, y + 2 * u, (0.52 + (i % 2) * 0.1) * u, LB, skLamp('#e63a2c', '#ff8a6a'), 'sway', off()), '#5b3a2a');
      const h1 = skHill(c, gy + G * 0.22, 6 * u, 4), h2 = skHill(c, gy + G * 0.5, 4 * u, 4), h4 = skHill(c, gy + G * 0.8, 3 * u, 5);
      s += skP(h1.d, dark(15)) + row(h1, Math.max(4, Math.round(W / (110 * u))), dark(13), dark(9), 0.9);
      s += skP(h2.d, dark(11));
      if (opt.gate !== false) s += skG(W * 0.5, h2.at(W * 0.5) + 10 * u, 1.5 * u, skGate()) + mv(W * 0.5 - 24 * u, h2.at(W * 0.5) - 62 * u, 0.42 * u, LB, skLamp('#e63a2c', '#ff8a6a'), 'sway', off()) + mv(W * 0.5 + 24 * u, h2.at(W * 0.5) - 62 * u, 0.42 * u, LB, skLamp('#e63a2c', '#ff8a6a'), 'sway', off());
      s += skG(W * 0.1, h2.at(W * 0.1) + 12 * u, 1.5 * u, skHouse(60, 40, dark(9), dark(6), WIN)) + skG(W * 0.91, h2.at(W * 0.91) + 12 * u, 1.4 * u, skHouse(56, 46, dark(9), dark(6), WIN));
      s += skP(h4.d, dark(7)) + `<path d="M${f1(W * 0.5 - 30 * u)} ${f1(h4.at(W * 0.5))}L${f1(W * 0.5 - 70 * u)} ${H}H${f1(W * 0.5 + 70 * u)}L${f1(W * 0.5 + 30 * u)} ${f1(h4.at(W * 0.5))}z" fill="${dark(12)}"/>`;
      halo(W * 0.1, h2.at(W * 0.1) - 30 * u, 44 * u, WARM); halo(W * 0.91, h2.at(W * 0.91) - 32 * u, 44 * u, WARM); if (opt.gate !== false) halo(W * 0.5, h2.at(W * 0.5) - 52 * u, 52 * u, 'rgba(255,150,110,.5)');
      fl = twk + skFloat('lant', 6, c, { d: [20, 34], s: [0.55, 1.1], inner: skLantern() });
    } else if (ch === 1) {
      if (opt.orb) s += moon(ox, oy, 22 * u, false);
      const SNOW = hs(0, 60, 86), h1 = skHill(c, gy + G * 0.2, 8 * u, 4), h2 = skHill(c, gy + G * 0.48, 6 * u, 4), h4 = skHill(c, gy + G * 0.78, 4 * u, 5);
      s += skP(h1.d, hs(0, 40, 30)) + row(h1, Math.max(4, Math.round(W / (110 * u))), dark(15), dark(11), 0.9, SNOW);
      s += skP(h2.d, hs(0, 44, 46));
      s += skG(W * 0.12, h2.at(W * 0.12) + 12 * u, 1.5 * u, skHouse(62, 40, dark(12), dark(9), WIN, SNOW)) + skG(W * 0.9, h2.at(W * 0.9) + 12 * u, 1.4 * u, skHouse(56, 44, dark(12), dark(9), WIN, SNOW));
      s += place(h2, W * 0.3, 0.9, skPine(hs(-40, 30, 22), hs(-40, 30, 18), SNOW)) + place(h2, W * 0.72, 0.8, skPine(hs(-40, 30, 22), hs(-40, 30, 18), SNOW));
      s += skP(h4.d, hs(0, 52, 68)) + skG(W * 0.37, h4.at(W * 0.37) + 8 * u, 1.3 * u, skPost()) + skG(W * 0.64, h4.at(W * 0.64) + 8 * u, 1.3 * u, skPost());
      for (let i = 0; i < 5; i++) { const x = W * r(); s += `<ellipse cx="${f1(x)}" cy="${f1(h4.at(x) + 14 * u + r() * 24 * u)}" rx="${f1((16 + r() * 16) * u)}" ry="${f1(4 * u)}" fill="${hs(0, 60, 78)}"/>`; }
      halo(W * 0.37, h4.at(W * 0.37) - 54 * u, 34 * u, WARM); halo(W * 0.64, h4.at(W * 0.64) - 54 * u, 34 * u, WARM);
      fl = twk + skFloat('snow', 16, c, { d: [9, 18], s: [0.6, 1.5] });
    } else if (ch === 2) {
      if (opt.orb) s += moon(ox, oy, 23 * u, true);
      const n = Math.max(7, Math.round(W / (52 * u)));
      for (let i = 0; i < n; i++) { const x = W * (i + 0.2 + r() * 0.6) / n; s += skG(x, gy + G * 0.3, 0.62 * u, skBamboo(H * (0.34 + r() * 0.3) / (0.62 * u), hs(0, 34, 19), hs(0, 34, 24), hs(0, 34, 21), r)); }
      const h2 = skHill(c, gy + G * 0.3, 8 * u, 4), h3 = skHill(c, gy + G * 0.58, 6 * u, 5), h4 = skHill(c, gy + G * 0.82, 4 * u, 5);
      s += skP(h2.d, dark(13));
      for (const [fx, hf] of [[0.035, 0.66], [0.11, 0.5], [0.965, 0.6], [0.885, 0.46], [0.19, 0.36], [0.81, 0.34]]) s += skG(W * fx, h2.at(W * fx) + 6 * u, 1.05 * u, skBamboo(H * hf / (1.05 * u), hs(0, 42, 12), hs(0, 40, 20), hs(0, 44, 10), r));
      s += skP(h3.d, dark(10)) + skG(W * 0.28, h3.at(W * 0.28) + 8 * u, 1.35 * u, skStone()) + skG(W * 0.73, h3.at(W * 0.73) + 8 * u, 1.2 * u, skStone());
      s += skP(h4.d, dark(7));
      for (let i = 0; i < 7; i++) { const x = W * (0.2 + 0.6 * (i + r() * 0.5) / 7), y = h4.at(x) + (8 + i % 3 * 12) * u; s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(13 * u)}" ry="${f1(4.4 * u)}" fill="${dark(14)}"/>`; }
      halo(W * 0.28, h3.at(W * 0.28) - 26 * u, 36 * u, WARM); halo(W * 0.73, h3.at(W * 0.73) - 22 * u, 32 * u, WARM);
      fl = twk + skFloat('fly', 10, c, { d: [7, 13], y: [gy / H * 100 - 14, 94] }) + skFloat('leaf', 4, c, { d: [12, 20], col: [hs(0, 40, 26), hs(0, 40, 32)] });
    } else if (ch === 3) {
      if (opt.orb) s += moon(ox, oy, 21 * u, false);
      const PC2 = ['#ff9fb8', '#ffd27a', '#b9a3ff', '#9fe0ff'];
      if (opt.rope) s += skRope(-10, H * 0.112, W + 10, H * 0.118, 13 * u, Math.max(6, Math.round(W / (62 * u))), (x, y, i) => `<circle cx="${f1(x)}" cy="${f1(y + 10 * u)}" r="${f1(15 * u)}" fill="${PC2[i % 4]}" opacity=".16"/><rect x="${f1(x - 5 * u)}" y="${f1(y + 2 * u)}" width="${f1(10 * u)}" height="${f1(15 * u)}" rx="${f1(4 * u)}" fill="${PC2[i % 4]}"/><rect x="${f1(x - 3 * u)}" y="${f1(y + 0.5 * u)}" width="${f1(6 * u)}" height="${f1(2.5 * u)}" fill="#f7c64a"/>`, '#5b3a2a');
      const h1 = skHill(c, gy + G * 0.24, 4 * u, 4), h4 = skHill(c, gy + G * 0.74, 3 * u, 5);
      s += skP(h1.d, dark(14)) + row(h1, Math.max(4, Math.round(W / (110 * u))), dark(12), dark(8), 0.9);
      s += skP(h4.d, dark(8));
      const shop = (x, sz, c1, c2) => skG(x, h4.at(x) + 8 * u, sz * u, `<rect x="-34" y="-62" width="68" height="62" fill="${dark(12)}"/><rect x="-27" y="-40" width="54" height="30" rx="2" fill="#ffd9a0"/><rect x="-27" y="-40" width="54" height="30" rx="2" fill="none" stroke="${dark(6)}" stroke-width="2.5"/><path d="M0 -40v30" stroke="${dark(6)}" stroke-width="2"/>` +
        skG(-14, -10, 0.72, skGift('#ff8f8f', '#f27676', '#ffe27a')) + skG(-1, -10, 0.5, skGift('#8fd3ff', '#6fc0f2', '#fff')) + skG(14, -10, 0.8, skGift('#b9a3ff', '#a48cf0', '#ffe27a')) +
        `<path d="M-38 -62L-30 -72H30L38 -62z" fill="${c1}"/>` + [0, 1, 2, 3, 4, 5].map(i => `<path d="M${-38 + i * 12.67} -62h12.67v6a6.3 6.3 0 0 1-12.67 0z" fill="${i % 2 ? c1 : c2}"/>`).join(''));
      s += shop(W * 0.14, 1.3, '#d9527a', '#f6dfe6') + shop(W * 0.87, 1.2, '#7a62d6', '#e6e0fb');
      s += skG(W * 0.17, H - 9 * u, 1.3 * u, skGift('#c94a66', '#b03a56', '#ffd27a')) + skG(W * 0.17 + 23 * u, H - 7 * u, 0.9 * u, skGift('#5a6ad0', '#4a59bd', '#ffd27a')) + skG(W * 0.83, H - 9 * u, 1.2 * u, skGift('#7a52c6', '#6842b3', '#ffd27a'));
      halo(W * 0.14, h4.at(W * 0.14) - 24 * u, 58 * u, WARM); halo(W * 0.87, h4.at(W * 0.87) - 22 * u, 54 * u, WARM);
      fl = skFloat('glint', 9, c, { d: [2.4, 4.6], y: [20, 96], s: [0.7, 1.3], col: ['#ffd27a', '#ffb3cf', '#ffffff'] }) + skFloat('lant', 2, c, { d: [24, 34], s: [0.5, 0.8], inner: skLantern() });
    } else if (ch === 4) {
      const mx = W * 0.8, my = gy + G * 0.02;
      s += `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(130 * u)}" fill="${glow('g', '#ffcf7a', 0.5)}"/><circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(40 * u)}" fill="#ffe2a0"/>`;
      const h1 = skHill(c, gy + G * 0.2, 10 * u, 4);
      s += skP(h1.d, dark(14));
      // a pagoda far off
      s += skG(W * 0.16, h1.at(W * 0.16) + 4 * u, 1.1 * u, [0, 1, 2, 3].map(i => `<rect x="${-12 + i * 2.4}" y="${-16 - i * 15}" width="${24 - i * 4.8}" height="13" fill="${dark(9)}"/><path d="M${-19 + i * 2.6} ${-15 - i * 15}Q${-12 + i * 2} ${-17 - i * 15} ${-9 + i * 2} ${-22 - i * 15}H${9 - i * 2}Q${12 - i * 2} ${-17 - i * 15} ${19 - i * 2.6} ${-15 - i * 15}z" fill="${dark(7)}"/><rect x="-2" y="${-13 - i * 15}" width="4" height="6" fill="${WIN}" opacity=".9"/>`).join('') + `<path d="M0 -67v-12" stroke="${dark(7)}" stroke-width="2"/>`);
      // the water, with the moon's light on it
      const wy = gy + G * 0.42;
      s += `<rect x="0" y="${f1(wy)}" width="${W}" height="${f1(H - wy)}" fill="${hs(-6, 50, 12)}"/>`;
      for (let i = 0; i < 9; i++) { const y = wy + (H - wy) * (0.08 + 0.1 * i), w = (60 - i * 3) * u * (0.6 + r()); s += `<rect x="${f1(mx - w / 2 + (r() - 0.5) * 30 * u)}" y="${f1(y)}" width="${f1(w)}" height="${f1(2.4 * u)}" rx="${f1(1.2 * u)}" fill="#ffd27a" opacity="${(0.55 - i * 0.045).toFixed(2)}"/>`; }
      // the bridge
      const bw = Math.min(W * 0.78, 560 * u), bh = 46 * u, bx = W * 0.46, by = wy + 26 * u;
      s += `<path d="M${f1(bx - bw / 2)} ${f1(by)}Q${f1(bx)} ${f1(by - bh * 2)} ${f1(bx + bw / 2)} ${f1(by)}V${f1(by + 16 * u)}H${f1(bx + bw * 0.36)}Q${f1(bx)} ${f1(by - bh * 1.25)} ${f1(bx - bw * 0.36)} ${f1(by + 16 * u)}H${f1(bx - bw / 2)}z" fill="${dark(6)}"/>`;
      for (let i = 0; i <= 8; i++) { const t = i / 8, v = 1 - t, x = bx - bw / 2 + bw * t, y = v * v * by + 2 * v * t * (by - bh * 2) + t * t * by; s += `<rect x="${f1(x - 1.5 * u)}" y="${f1(y - 13 * u)}" width="${f1(3 * u)}" height="${f1(14 * u)}" fill="${dark(6)}"/>` + (i % 2 === 0 ? `<circle cx="${f1(x)}" cy="${f1(y - 17 * u)}" r="${f1(3.6 * u)}" fill="#ffe2a0"/>` + halo(x, y - 17 * u, 15 * u, WARM) : ''); }
      s += `<path d="M${f1(bx - bw / 2)} ${f1(by - 9 * u)}Q${f1(bx)} ${f1(by - bh * 2 - 9 * u)} ${f1(bx + bw / 2)} ${f1(by - 9 * u)}" stroke="${dark(6)}" stroke-width="${f1(2.4 * u)}" fill="none"/>`;
      s += `<path d="M0 ${H}V${f1(H - 26 * u)}Q${f1(W * 0.12)} ${f1(H - 44 * u)} ${f1(W * 0.26)} ${H}zM${W} ${H}V${f1(H - 30 * u)}Q${f1(W * 0.86)} ${f1(H - 50 * u)} ${f1(W * 0.7)} ${H}z" fill="${dark(5)}"/>`;
      fl = twk + skFloat('dust', 12, c, { d: [12, 22], s: [0.7, 1.4] });
    } else {
      const mx = W * 0.2, my = H * 0.25, mr = 58 * u;
      s += moon(mx, my, mr, true);
      const p1 = skPeaks(c, gy + G * 0.25, 70 * u, Math.max(3, Math.round(W / (170 * u)))), h2 = skHill(c, gy + G * 0.3, 12 * u, 4);
      s += skP(p1.d, hs(0, 36, 22), ` stroke="${hs(0, 36, 22)}" stroke-width="8" stroke-linejoin="round"`) + skP(h2.d, hs(0, 40, 16));
      // the terrace: a stone floor and its railing
      const ty = gy + G * 0.62, ST = hs(0, 22, 40), ST2 = hs(0, 22, 30), ST3 = hs(0, 24, 52);
      s += `<rect x="0" y="${f1(ty)}" width="${W}" height="${f1(H - ty)}" fill="${hs(0, 28, 18)}"/><rect x="0" y="${f1(ty)}" width="${W}" height="${f1(5 * u)}" fill="${hs(0, 26, 26)}"/>`;
      const np = Math.max(5, Math.round(W / (64 * u)));
      s += `<rect x="0" y="${f1(ty - 30 * u)}" width="${W}" height="${f1(5 * u)}" rx="${f1(2.5 * u)}" fill="${ST}"/><rect x="0" y="${f1(ty - 30 * u)}" width="${W}" height="${f1(1.6 * u)}" fill="${ST3}" opacity=".7"/><rect x="0" y="${f1(ty - 9 * u)}" width="${W}" height="${f1(4 * u)}" fill="${ST2}"/>`;
      for (let i = 0; i <= np; i++) { const x = W * i / np; s += `<rect x="${f1(x - 5 * u)}" y="${f1(ty - 38 * u)}" width="${f1(10 * u)}" height="${f1(40 * u)}" rx="${f1(2 * u)}" fill="${ST}"/><rect x="${f1(x - 7 * u)}" y="${f1(ty - 42 * u)}" width="${f1(14 * u)}" height="${f1(6 * u)}" rx="${f1(3 * u)}" fill="${ST3}"/>`; if (i < np) for (let k = 1; k < 4; k++) { const bx = x + W / np * k / 4; s += `<rect x="${f1(bx - 1.6 * u)}" y="${f1(ty - 26 * u)}" width="${f1(3.2 * u)}" height="${f1(18 * u)}" rx="${f1(1.6 * u)}" fill="${ST2}"/>`; } }
      // a blossom tree in a pot at each end
      const pot = `<path d="M-11 0L-13 -14H13L11 0z" fill="${hs(0, 24, 34)}"/><rect x="-15" y="-17" width="30" height="5" rx="2.5" fill="${hs(0, 24, 44)}"/><path d="M0 -16C-2 -30 2 -38 0 -50" stroke="#5b3a4a" stroke-width="3.4" fill="none"/><path d="M0 -36C8 -42 12 -46 18 -52M0 -42C-8 -46 -12 -52 -17 -56" stroke="#5b3a4a" stroke-width="2.2" fill="none"/>` +
        [[0, -54, 10], [16, -54, 8], [-15, -58, 8], [8, -64, 8], [-6, -66, 7], [22, -46, 6], [-22, -50, 6]].map(([x, y, rr], i) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${i % 2 ? '#ffb7d0' : '#ff9fc0'}" opacity=".95"/>`).join('');
      s += skG(W * 0.08, H - 6 * u, 1.5 * u, pot) + skG(W * 0.93, H - 6 * u, 1.4 * u, pot);
      fl = twk + skFloat('petal', 10, c, { d: [10, 18], s: [0.8, 1.4], col: ['#ffb7d0', '#ff9fc0', '#ffd3e2'] }) + skFloat('lant', 3, c, { d: [26, 36], s: [0.4, 0.7], inner: skLantern() }) + '<i class="fl f-shoot"><b></b></i>';
    }
  }
  return { bg, fl, sp, top: (bg.match(/180deg,(#[0-9a-f]{6}|hsl\([^)]*\))/i) || [])[1], svg: `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>${defs}</defs>${s}</svg>` };
}
// show the picture of stop ch (0 to 5) in the look that is on. opt.orb: false leaves the sun or moon out (the lobby has its own),
// opt.rope: false the string of lamps or flags across the top, opt.gate: false the fair's gate (it would stand behind the lobby's title)
function skySet(ch, opt) {
  skyWant = { ch: ((ch | 0) % 6 + 6) % 6, orb: !opt || opt.orb !== false, rope: !opt || opt.rope !== false, gate: !opt || opt.gate !== false };
  const W = Math.max(320, innerWidth), H = Math.max(320, innerHeight), key = [P.theme, skyWant.ch, skyWant.orb, skyWant.rope, skyWant.gate, W, H].join();
  if (key === skyKey || !SKY_EL) return;
  skyKey = key; skyW = W; skyH = H;
  const sc = skyScene(P.theme, skyWant.ch, W, H, skyWant), d = document.createElement('div');
  // the picture keeps its size and stands on the bottom edge, so its moving pieces stay on their places when the window changes a little
  d.className = 'sk'; d.style.background = sc.bg; d.innerHTML = `<div class="skin" style="width:${W}px;height:${H}px;margin-left:${-W / 2}px">${sc.svg}${sc.sp}</div>${sc.fl}`;
  const old = [...SKY_EL.children];
  SKY_EL.appendChild(d);
  void d.offsetWidth; d.classList.add('on');
  // the phone's status bar takes the colour of the top of the sky
  const m = document.querySelector('meta[name=theme-color]'); if (m && sc.top) m.content = sc.top;
  // the old picture stays under the new one until that has faded in
  setTimeout(() => { for (const o of old) o.remove(); }, old.length ? 700 : 0);
}
// which stop each screen shows: the lobby the first one (without a sun or moon: its own picture has one), the waiting room the market,
// the map the stop of the level in view, and a game its own
let skyGame = 0, skyMap = 0;
function skyFor(id) {
  if (!SKY_EL) return;
  SKY_EL.classList.toggle('play', id === 'game');
  if (id === 'lobby') skySet(0, { orb: false, rope: false, gate: false });
  else if (id === 'room') skySet(3);
  else if (id === 'map') skySet(skyMap);
  else skySet(skyGame, { rope: innerWidth >= 900 });
}
// the window changed its size: draw again, but not for every little change (a phone's address bar sliding away)
let skyRsT = 0;
addEventListener('resize', () => {
  clearTimeout(skyRsT);
  skyRsT = setTimeout(() => { if (Math.abs(innerWidth - skyW) > 8 || Math.abs(innerHeight - skyH) > 110) skyFor(screenOn); }, 220);
});
