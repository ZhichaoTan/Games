// ===== 快乐柴柴 Shiba Stack · artwork: the shiba, the blocks with faces, the lobby picture, icons =====
// All drawn here (SVG for the page, canvas for the well), no image files. Colours are this game's own.
(function (G) {
  'use strict';
  // block colours: a main colour, a darker edge and a light top. 1 I matcha, 2 O shiba orange, 3 T sakura, 4 S sky, 5 Z grape, 6 J butter, 7 L coral, 8 bubble rows
  const COL = [null,
    { a: '#86d69a', b: '#4b9f68', c: '#d6f7dc' },
    { a: '#f7a54f', b: '#cf7326', c: '#ffdcad' },
    { a: '#f59abf', b: '#cc5f8b', c: '#ffd9e8' },
    { a: '#72bff2', b: '#3d86c6', c: '#d2ecff' },
    { a: '#b096f5', b: '#7a5cd0', c: '#e6ddff' },
    { a: '#ffd664', b: '#d9a22a', c: '#fff3c4' },
    { a: '#f77f6b', b: '#cc4a3b', c: '#ffcdc3' },
    { a: '#a3aec6', b: '#6c7894', c: '#eef2f9' },
  ];
  const INK = '#2a1c1a', BLUSH = '#ff8f86', FUR = '#f29a45', FUR2 = '#d67a2c', CREAM = '#fff3df', EARIN = '#f7c2a4';
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (h1, h2, k) => { const a = hex(h1), b = hex(h2); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const rgba = (h, al) => { const a = hex(h); return `rgba(${a[0]},${a[1]},${a[2]},${al})`; };
  // two more tones for each colour: l, the lit top of a block, and d, the shade under its bottom edge
  for (const c of COL) if (c) { c.l = mix(c.a, c.c, 0.42); c.d = mix(c.b, '#22102c', 0.4); }

  // ---------- the shiba (viewBox 0 0 120 120); every face it can pull is a group switched on by mood() ----------
  function shiba(id) {
    const p = id || 'sh';
    return `<svg class="shiba" viewBox="0 0 120 120" aria-hidden="true"><defs>` +
      `<radialGradient id="${p}-fur" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#f8b468"/><stop offset=".6" stop-color="${FUR}"/><stop offset="1" stop-color="${FUR2}"/></radialGradient>` +
      `<radialGradient id="${p}-cr" cx="50%" cy="20%" r="90%"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f6e2c4"/></radialGradient></defs>` +
      `<ellipse class="shadow" cx="60" cy="114.5" rx="34" ry="4.5" fill="#000" opacity=".22"/>` +
      // the tail curls up behind, on the right
      `<g class="tail"><path d="M83 96c10 2 20-4 21-15 1-10-7-17-15-15-6 1-9 7-6 11 2 3 6 2 6-1" fill="none" stroke="url(#${p}-fur)" stroke-width="11" stroke-linecap="round"/>` +
      `<path d="M89 72c5-1 9 3 8 8" fill="none" stroke="${CREAM}" stroke-width="3.2" stroke-linecap="round" opacity=".9"/></g>` +
      `<g class="bod">` +
      `<path d="M29 113C28 88 41 71 60 71s32 17 31 42z" fill="url(#${p}-fur)"/>` +
      `<path d="M45 113c0-17 6-29 15-29s15 12 15 29z" fill="url(#${p}-cr)"/>` +
      `<ellipse cx="48" cy="112" rx="8.6" ry="5.4" fill="${CREAM}"/><ellipse cx="72" cy="112" rx="8.6" ry="5.4" fill="${CREAM}"/>` +
      `<path d="M46 110v3.4M50 110v3.4M70 110v3.4M74 110v3.4" stroke="#e2c6a2" stroke-width="1.2" stroke-linecap="round"/>` +
      // a red collar with a little gold tag
      `<path d="M39.5 78.5Q60 91.5 80.5 78.5" fill="none" stroke="#c9341f" stroke-width="6.4" stroke-linecap="round"/><path d="M39.5 77.6Q60 90.6 80.5 77.6" fill="none" stroke="#ee5a3c" stroke-width="4.2" stroke-linecap="round"/>` +
      `<circle cx="60" cy="90.4" r="4.6" fill="#ffd76a" stroke="#c9952b" stroke-width="1.1"/><circle cx="58.6" cy="89" r="1.3" fill="#fff" opacity=".8"/>` +
      `</g>` +
      `<g class="head">` +
      `<g class="ear el"><path d="M28.5 33.5 33 9.5 51.5 24z" fill="url(#${p}-fur)" stroke="${FUR}" stroke-width="4.5" stroke-linejoin="round"/><path d="M34.5 28 36.4 16.2 45.4 24z" fill="${EARIN}"/></g>` +
      `<g class="ear er"><path d="M91.5 33.5 87 9.5 68.5 24z" fill="url(#${p}-fur)" stroke="${FUR}" stroke-width="4.5" stroke-linejoin="round"/><path d="M85.5 28 83.6 16.2 74.6 24z" fill="${EARIN}"/></g>` +
      `<ellipse cx="60" cy="52" rx="35" ry="29.5" fill="url(#${p}-fur)"/>` +
      // the cream mask on the cheeks and muzzle, and the two eyebrow dots shibas have
      `<path d="M26.5 57c2.5 14 16 23 33.5 23s31-9 33.5-23c-5 4.5-12.5 5-18-1.5-3.6-4.2-9.8-5.6-15.5-5.6s-11.9 1.4-15.5 5.6C39 62 31.5 61.5 26.5 57z" fill="url(#${p}-cr)"/>` +
      `<ellipse cx="47" cy="39.5" rx="4.4" ry="2.7" fill="${CREAM}" opacity=".95"/><ellipse cx="73" cy="39.5" rx="4.4" ry="2.7" fill="${CREAM}" opacity=".95"/>` +
      `<ellipse cx="49" cy="33" rx="13" ry="5" fill="#fff" opacity=".13"/>` +
      `<ellipse class="blush" cx="38.5" cy="62" rx="6" ry="3.4" fill="${BLUSH}" opacity=".5"/><ellipse class="blush" cx="81.5" cy="62" rx="6" ry="3.4" fill="${BLUSH}" opacity=".5"/>` +
      // eyes
      `<g class="v v-eo"><g class="blink"><ellipse cx="47" cy="50" rx="4.3" ry="5.4" fill="${INK}"/><ellipse cx="73" cy="50" rx="4.3" ry="5.4" fill="${INK}"/>` +
      `<circle cx="48.6" cy="48" r="1.7" fill="#fff"/><circle cx="74.6" cy="48" r="1.7" fill="#fff"/></g></g>` +
      `<g class="v v-eh" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"><path d="M41.5 51.5q5.5-7 11 0M67.5 51.5q5.5-7 11 0"/></g>` +
      `<g class="v v-ec" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"><path d="M41.5 48.5q5.5 5.5 11 0M67.5 48.5q5.5 5.5 11 0"/></g>` +
      `<g class="v v-ew"><circle cx="47" cy="49.5" r="6.4" fill="${INK}"/><circle cx="73" cy="49.5" r="6.4" fill="${INK}"/>` +
      `<circle cx="49.2" cy="47" r="2.4" fill="#fff"/><circle cx="75.2" cy="47" r="2.4" fill="#fff"/><circle cx="45" cy="52.4" r="1.2" fill="#fff"/><circle cx="71" cy="52.4" r="1.2" fill="#fff"/></g>` +
      `<g class="v v-es"><circle cx="47" cy="49.5" r="5.6" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="73" cy="49.5" r="5.6" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` +
      `<circle cx="47" cy="50" r="2.3" fill="${INK}"/><circle cx="73" cy="50" r="2.3" fill="${INK}"/></g>` +
      `<g class="v v-ex" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"><path d="M42.5 45.5l9 9M51.5 45.5l-9 9M68.5 45.5l9 9M77.5 45.5l-9 9"/></g>` +
      `<g class="v v-ey" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"><path d="M41 47.5q6 3.5 12 1.5M67 49q6 2 12-1.5"/><path d="M42 41.5l8 3M78 41.5l-8 3" stroke-width="2"/></g>` +
      // nose and mouths
      `<path d="M55 58.2q5-2 10 0-1.6 5.2-5 5.4-3.4-.2-5-5.4z" fill="${INK}"/><ellipse cx="58.3" cy="58.4" rx="1.6" ry=".9" fill="#fff" opacity=".45"/>` +
      `<g class="v v-mw" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"><path d="M60 63.5q-2.8 4.4-6.6 2.2M60 63.5q2.8 4.4 6.6 2.2"/></g>` +
      `<g class="v v-mo"><path d="M52.5 64q7.5 13 15 0-7.5 2.6-15 0z" fill="#7c2a2e"/><path d="M55.6 68.5q4.4 4.8 8.8 0-4.4-2.2-8.8 0z" fill="#ff7f95"/><path d="M60 63.5q-2.8 2-6.6 1M60 63.5q2.8 2 6.6 1" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/></g>` +
      `<g class="v v-mr"><ellipse cx="60" cy="68" rx="3.4" ry="4.2" fill="#7c2a2e"/></g>` +
      `<g class="v v-mf" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"><path d="M53.5 67.5q3.2-2.6 6.5 0t6.5 0"/></g>` +
      `<g class="v v-mt"><path d="M60 63.5q-2.8 4.4-6.6 2.2M60 63.5q2.8 4.4 6.6 2.2" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/><path d="M57 66.6h6v3.2a3 3 0 0 1-6 0z" fill="#ff7f95"/></g>` +
      `</g>` +
      // extras: a sweat drop, sleep marks, sparkles, a little heart
      `<g class="v v-xs"><path d="M93 24c3 4.6 4.5 7.4 4.5 9.4a4.5 4.5 0 0 1-9 0c0-2 1.5-4.8 4.5-9.4z" fill="#9fd8ff"/><circle cx="91.6" cy="33" r="1.2" fill="#fff" opacity=".9"/></g>` +
      `<g class="v v-xz" fill="none" stroke="#e8e2ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="z1" d="M90 30h7l-7 8h7"/><path class="z2" d="M99 16h5l-5 6h5" stroke-width="1.8"/></g>` +
      `<g class="v v-xk" fill="#fff3b0"><path class="k1" d="M17 30l1.8 4.6 4.6 1.8-4.6 1.8L17 42.8l-1.8-4.6-4.6-1.8 4.6-1.8z"/><path class="k2" d="M101 18l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z"/><path class="k3" d="M104 50l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z"/></g>` +
      `<g class="v v-xh"><path class="hrt" d="M98 30c-3-4.5-10-2.8-9.4 2.6.4 3.8 5.4 6.8 9.4 9.4 4-2.6 9-5.6 9.4-9.4.6-5.4-6.4-7.1-9.4-2.6z" fill="#ff7f95"/></g>` +
      `</svg>`;
  }
  // which groups each mood shows; the app sets data-mood on the svg for the motion
  const MOODS = {
    idle: ['eo', 'mw'], happy: ['eh', 'mo', 'xk'], wow: ['ew', 'mo', 'xk'], love: ['eh', 'mt', 'xh'],
    worry: ['eo', 'mf', 'xs'], shock: ['es', 'mr', 'xs'], ko: ['ex', 'mf'], sleep: ['ec', 'mw', 'xz'], proud: ['ec', 'mt'], sad: ['ey', 'mf'],
  };
  function mood(svg, m) {
    if (!svg) return;
    const on = new Set(MOODS[m] || MOODS.idle);
    svg.querySelectorAll('.v').forEach(g => { const k = g.getAttribute('class').split(' ').find(c => c.startsWith('v-')).slice(2); g.style.display = on.has(k) ? '' : 'none'; });
    svg.setAttribute('data-mood', m);
  }

  // ---------- a block cell in SVG (for the lobby picture, the rules and the hub card) ----------
  // each block is a glossy sweet: lit from the upper left, shaded under its bottom edge, a bright rim and a streak of light
  function defs(p) {
    p = p || 'sb';
    return COL.map((c, i) => c ? `<linearGradient id="${p}-g${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.l}"/><stop offset=".42" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></linearGradient>` : '').join('') +
      `<radialGradient id="${p}-li" cx=".28" cy=".2" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="${p}-sd" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#3a1438" stop-opacity="0"/><stop offset="1" stop-color="#3a1438" stop-opacity=".34"/></linearGradient>` +
      `<linearGradient id="${p}-rm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".5" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#3a1438" stop-opacity=".4"/></linearGradient>` +
      `<linearGradient id="${p}-gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  }
  const n2 = v => +v.toFixed(2);
  // one cell at (x, y), size s; face: 'awake', 'sleep' or none; ears: the two little ears on top (only on a face)
  function cell(t, x, y, s, o) {
    o = o || {};
    const p = o.p || 'sb', k = s * 0.035, w = s - 2 * k, r = w * 0.27, lw = Math.max(0.6, s * 0.04);
    const R = (xx, yy, ww, hh, rad, rest) => `<rect x="${n2(xx)}" y="${n2(yy)}" width="${n2(ww)}" height="${n2(hh)}" rx="${n2(rad)}" ${rest}/>`;
    let h = `<g transform="translate(${n2(x)} ${n2(y)})">`;
    if (o.ears) h += ears(t, s);
    h += R(k, k, w, w, r, `fill="url(#${p}-g${t})"`) + R(k, k, w, w, r, `fill="url(#${p}-li)"`) + R(k, k, w, w, r, `fill="url(#${p}-sd)"`) +
      R(k + lw / 2, k + lw / 2, w - lw, w - lw, r - lw / 2, `fill="none" stroke="url(#${p}-rm)" stroke-width="${n2(lw)}"`) +
      R(k + w * 0.15, k + w * 0.085, w * 0.7, w * 0.3, w * 0.15, `fill="url(#${p}-gl)"`);
    if (s >= 16) h += `<ellipse cx="${n2(k + w * 0.23)}" cy="${n2(k + w * 0.19)}" rx="${n2(w * 0.05)}" ry="${n2(w * 0.035)}" fill="#fff" opacity=".92" transform="rotate(-28 ${n2(k + w * 0.23)} ${n2(k + w * 0.19)})"/>`;
    if (t === 8) h += `<circle cx="${n2(s * 0.66)}" cy="${n2(s * 0.62)}" r="${n2(s * 0.13)}" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-opacity=".75" stroke-width="${n2(s * 0.035)}"/><circle cx="${n2(s * 0.35)}" cy="${n2(s * 0.7)}" r="${n2(s * 0.075)}" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-opacity=".65" stroke-width="${n2(s * 0.03)}"/>`;
    if (o.face) h += faceSvg(s, o.face, o.look || 0);
    return h + '</g>';
  }
  function ears(t, s) {
    const c = COL[t];
    const one = m => `<path d="M${s / 2 + m * s * 0.1} ${s * 0.18} Q${s / 2 + m * s * 0.28} ${-s * 0.24} ${s / 2 + m * s * 0.36} ${-s * 0.14} Q${s / 2 + m * s * 0.46} ${s * 0.02} ${s / 2 + m * s * 0.45} ${s * 0.22}Z" fill="${c.a}" stroke="${c.b}" stroke-width="${s * 0.05}" stroke-linejoin="round"/>` +
      `<path d="M${s / 2 + m * s * 0.19} ${s * 0.13} Q${s / 2 + m * s * 0.3} ${-s * 0.1} ${s / 2 + m * s * 0.35} ${-s * 0.05} Q${s / 2 + m * s * 0.4} ${s * 0.05} ${s / 2 + m * s * 0.39} ${s * 0.15}Z" fill="${EARIN}"/>`;
    return one(-1) + one(1);
  }
  function faceSvg(s, f, look) {
    const ex = s * 0.19, ey = s * 0.47, lx = look * s * 0.035;
    let h = `<ellipse cx="${s * 0.5 - ex}" cy="${s * 0.33}" rx="${s * 0.06}" ry="${s * 0.035}" fill="#fff" opacity=".75"/><ellipse cx="${s * 0.5 + ex}" cy="${s * 0.33}" rx="${s * 0.06}" ry="${s * 0.035}" fill="#fff" opacity=".75"/>`;
    if (f === 'sleep') h += `<path d="M${s * 0.5 - ex - s * 0.08} ${ey} q${s * 0.08} ${s * 0.07} ${s * 0.16} 0M${s * 0.5 + ex - s * 0.08} ${ey} q${s * 0.08} ${s * 0.07} ${s * 0.16} 0" fill="none" stroke="${INK}" stroke-width="${s * 0.045}" stroke-linecap="round" opacity=".8"/>`;
    else h += `<ellipse cx="${s * 0.5 - ex + lx}" cy="${ey}" rx="${s * 0.058}" ry="${s * 0.075}" fill="${INK}"/><ellipse cx="${s * 0.5 + ex + lx}" cy="${ey}" rx="${s * 0.058}" ry="${s * 0.075}" fill="${INK}"/>` +
      `<circle cx="${s * 0.5 - ex + lx + s * 0.02}" cy="${ey - s * 0.03}" r="${s * 0.022}" fill="#fff"/><circle cx="${s * 0.5 + ex + lx + s * 0.02}" cy="${ey - s * 0.03}" r="${s * 0.022}" fill="#fff"/>`;
    h += `<ellipse cx="${s * 0.25}" cy="${s * 0.62}" rx="${s * 0.075}" ry="${s * 0.045}" fill="${BLUSH}" opacity=".55"/><ellipse cx="${s * 0.75}" cy="${s * 0.62}" rx="${s * 0.075}" ry="${s * 0.045}" fill="${BLUSH}" opacity=".55"/>` +
      `<ellipse cx="${s * 0.5}" cy="${s * 0.585}" rx="${s * 0.05}" ry="${s * 0.035}" fill="${INK}"/>` +
      `<path d="M${s * 0.5} ${s * 0.61} q-${s * 0.04} ${s * 0.07} -${s * 0.09} ${s * 0.03}M${s * 0.5} ${s * 0.61} q${s * 0.04} ${s * 0.07} ${s * 0.09} ${s * 0.03}" fill="none" stroke="${INK}" stroke-width="${s * 0.035}" stroke-linecap="round" opacity=".85"/>`;
    return h;
  }
  // a whole block (type t, turn r) in SVG with its cells' top-left at (x, y); face: 'awake' or 'sleep'
  function block(t, x, y, s, o) {
    o = o || {};
    const SB = G.SB, r = o.r || 0, cs = SB.CELLS[t][r], fi = SB.SHAPES[t].face;
    const minx = Math.min(...cs.map(c => c[0])), miny = Math.min(...cs.map(c => c[1]));
    const own = new Set(cs.map(c => c.join()));
    let h = '';
    // the face cell last, so its ears sit on top
    const order = cs.map((c, i) => i).sort((a, b) => (a === fi) - (b === fi));
    for (const i of order) {
      const [cx, cy] = cs[i], isF = i === fi && o.face;
      const one = cell(t, x + (cx - minx) * s, y + (cy - miny) * s, s, { p: o.p, face: isF ? o.face : null, ears: isF && o.face === 'awake' && !own.has(cx + ',' + (cy - 1)), look: o.look });
      h += o.wrap ? o.wrap(one, cx - minx, cy - miny) : one;
    }
    return h;
  }

  // ---------- the lobby picture: a night garden, a tower of sleeping blocks, one falling, and the shiba watching ----------
  // The page plays it: the falling block drops into the gap, the two rows it fills pop, and what is left comes down.
  // For that every cell sits in a group of its own (sc-cell, with its column), the two rows that pop are sc-row groups, the
  // landing guide is sc-ghost and a light over the two rows is sc-flash (not seen until the page lights it, so the picture
  // is also right where nothing plays it, as on the home page).
  function scene(p) {
    p = p || 'sc';
    const s = 24, gx = 44, gy = 202;   // cells; the ground line
    const C = (t, cx, cy, o) => `<g class="sc-cell" data-x="${cx}">${cell(t, gx + cx * s, gy - (cy + 1) * s, s, Object.assign({ p }, o))}</g>`;
    // a little stack, three rows high, with a gap where the T will go
    const row0 = C(8, 0, 0) + C(8, 1, 0) + C(8, 2, 0) + C(1, 3, 0) + C(1, 4, 0) + C(1, 5, 0) + C(1, 6, 0, { face: 'sleep' });
    const row1 = C(2, 0, 1) + C(2, 1, 1, { face: 'sleep' }) + C(7, 2, 1) + C(4, 4, 1) + C(4, 5, 1, { face: 'sleep' }) + C(6, 6, 1);
    const row2 = C(2, 0, 2) + C(2, 1, 2) + C(7, 2, 2, { face: 'sleep' }) + C(4, 5, 2) + C(4, 6, 2);
    // the landing guide: one outline around where the T will sit (column 3 rows 1 to 3, and the cell beside its middle)
    const gi = 2.5, gr = 6, gL = gx + 3 * s + gi, gR = gx + 4 * s - gi, gR2 = gx + 5 * s - gi, gT = gy - 4 * s + gi, gB = gy - s - gi, gNT = gy - 3 * s + gi, gNB = gy - 2 * s - gi;
    const ghost = `<path class="sc-ghost" d="M${gL + gr} ${gT}H${gR - gr}Q${gR} ${gT} ${gR} ${gT + gr}V${gNT}H${gR2 - gr}Q${gR2} ${gNT} ${gR2} ${gNT + gr}V${gNB - gr}Q${gR2} ${gNB} ${gR2 - gr} ${gNB}H${gR}V${gB - gr}Q${gR} ${gB} ${gR - gr} ${gB}H${gL + gr}Q${gL} ${gB} ${gL} ${gB - gr}V${gT + gr}Q${gL} ${gT} ${gL + gr} ${gT}Z" fill="rgba(245,154,191,.13)" stroke="#ffd9e8" stroke-opacity=".8" stroke-width="1.5" stroke-linejoin="round"/>`;
    const flash = `<rect class="sc-flash" x="${gx - 4}" y="${gy - 3 * s - 2}" width="${7 * s + 8}" height="${2 * s + 4}" rx="10" fill="#fff8e4" opacity="0"/>`;
    const fall = `<g class="fall">${block(3, gx + 3 * s, gy - 7.75 * s, s, { p, r: 1, face: 'awake', look: 0, wrap: (h, lx, ly) => `<g class="sc-cell" data-x="${3 + lx}" data-y="${ly}">${h}</g>` })}` +
      `<path class="sc-wind" d="M${gx + 3.25 * s} ${gy - 8 * s}v-${s * 0.45}M${gx + 3.6 * s} ${gy - 8.05 * s}v-${s * 0.3}" stroke="#ffd9e8" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/></g>`;
    const stars = [[300, 26, 1.4], [252, 14, 1], [342, 62, 1.1], [16, 70, .9], [200, 40, .8], [120, 18, 1.2], [176, 8, .9]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${.35 + (i % 3) * .15}"${i % 2 ? ' class="tw"' : ''}/>`).join('');
    const moon = `<path d="M31 20a16 16 0 1 0 19 22 13 13 0 1 1-19-22z" fill="#f6e3b4" opacity=".92"/>`;
    const grass = `<path d="M0 ${gy + 1}h360" stroke="rgba(255,236,200,.16)" stroke-width="1.5"/><ellipse cx="170" cy="${gy + 6}" rx="170" ry="7" fill="#000" opacity=".18"/>`;
    const paws = [[214, 212], [196, 216], [178, 212]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.8)" fill="rgba(255,236,200,.13)"><ellipse cx="0" cy="3" rx="4.4" ry="3.6"/><circle cx="-4.6" cy="-2.4" r="1.7"/><circle cx="-1.6" cy="-4.6" r="1.7"/><circle cx="1.8" cy="-4.6" r="1.7"/><circle cx="4.8" cy="-2.4" r="1.7"/></g>`).join('');
    return `<svg class="scene" viewBox="0 0 360 222" aria-hidden="true"><defs>${defs(p)}</defs>${stars}${moon}${grass}${paws}<g class="stack">${ghost}<g class="sc-base">${row0}</g><g class="sc-row">${row1}</g><g class="sc-row">${row2}</g></g>${fall}${flash}` +
      `<g class="pup" transform="translate(222 84)"><g class="pj">${shiba(p + 'd').replace('<svg class="shiba" viewBox="0 0 120 120" aria-hidden="true">', '<svg class="shiba" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true" data-mood="happy">')}</g></g>` +
      `<g class="kk" fill="#fff3b0" opacity=".9"><path d="M206 64l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z"/><path d="M344 120l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z"/></g></svg>`;
  }
  // the picture with the shiba's moods set (the lobby shows the happy face; the hub can't run scripts on it, so it is baked in)
  function sceneBaked(p) {
    const s = scene(p);
    const on = new Set(MOODS.happy);
    return s.replace(/<g class="v v-(\w+)"/g, (m, k) => (on.has(k) ? m : m + ' style="display:none"'));
  }

  // ---------- the garden behind the game: two hills, pines, a gate far off and a stone lantern with a warm light ----------
  // The hills stretch to the width of the screen; the pines, the gate and the lantern keep their shape and stand on the
  // hills' edges wherever those end up (so each is an svg of its own, placed in percent).
  function backdrop(p) {
    p = p || 'bd';
    const VW = 800, VH = 260;
    // a hill's edge: quadratic curves joined smoothly, [x0, y0, cx, cy, x1, y1, x2, y2, ...] as in an SVG path "M Q T T"
    const hill = a => {
      const seg = []; let x0 = a[0], y0 = a[1], cx = a[2], cy = a[3];
      for (let i = 4; i < a.length; i += 2) { seg.push([x0, y0, cx, cy, a[i], a[i + 1]]); cx = 2 * a[i] - cx; cy = 2 * a[i + 1] - cy; x0 = a[i]; y0 = a[i + 1]; }
      const d = `M${a[0]} ${a[1]}Q${a[2]} ${a[3]} ${a[4]} ${a[5]}` + a.slice(6).reduce((q, v, i) => q + (i % 2 ? ' ' + v : 'T' + v), '');
      const yAt = x => {
        const g = seg.find(q => x <= q[4]) || seg[seg.length - 1];
        let lo = 0, hi = 1;
        for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2, xx = (1 - t) * (1 - t) * g[0] + 2 * (1 - t) * t * g[2] + t * t * g[4]; if (xx < x) lo = t; else hi = t; }
        const t = (lo + hi) / 2; return (1 - t) * (1 - t) * g[1] + 2 * (1 - t) * t * g[3] + t * t * g[5];
      };
      return { d, yAt };
    };
    const far = hill([0, 150, 120, 100, 260, 128, 520, 104, 800, 140]), near = hill([0, 206, 150, 152, 330, 190, 620, 170, 800, 200]);
    // something standing at x on a hill, sunk a little into it: a class, its viewBox and what is drawn in it
    const stand = (h, x, sink, cls, vb, inner) => { const b = vb.split(' ').map(Number); return `<svg class="pr ${cls}" viewBox="${vb}" style="left:${n2(x / VW * 100)}%;bottom:${n2((VH - h.yAt(x) - sink) / VH * 100)}%;--ar:${n2(b[2] / b[3])}">${inner}</svg>`; };
    const pine = '<path d="M0-46 11-26H5l10 16H7l11 17H-18l11-17h-8l10-16h-6z"/><rect x="-2.2" y="6" width="4.4" height="9"/>';
    const gate = '<rect x="-17" y="-22" width="4" height="34"/><rect x="13" y="-22" width="4" height="34"/><path d="M-25-27Q0-33 25-27l-1.5 5Q0-27-23.5-22z"/><rect x="-20" y="-16" width="40" height="3.4"/>';
    const lantern = `<circle class="lglow" cx="0" cy="-27" r="58" fill="url(#${p}-lg)"/>` +
      `<g fill="#0c0613"><rect x="-9" y="-4" width="18" height="5" rx="1.5"/><rect x="-3.2" y="-18" width="6.4" height="15"/><rect x="-8" y="-21" width="16" height="3.4" rx="1"/><rect x="-8.5" y="-35" width="17" height="14" rx="1.5"/><path d="M-15-35Q0-48 15-35l-2 2.6h-26z"/><circle cx="0" cy="-45" r="2.4"/></g>` +
      `<rect x="-4.6" y="-32" width="9.2" height="8.6" rx="1.2" fill="#ffd27a"/><path d="M0-32v8.6" stroke="#0c0613" stroke-width="1"/>`;
    const bush = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.5}" ry="${r}"/><ellipse cx="${x - r * 1.1}" cy="${y + r * 0.25}" rx="${r}" ry="${r * 0.75}"/><ellipse cx="${x + r * 1.2}" cy="${y + r * 0.3}" rx="${r * 0.9}" ry="${r * 0.7}"/>`;
    const tuft = x => `<path vector-effect="non-scaling-stroke" d="M${x} ${n2(near.yAt(x) + 2)}q-2-7-6-9M${x + 1} ${n2(near.yAt(x) + 2)}q0-8 2-12M${x + 3} ${n2(near.yAt(x) + 2)}q2-6 6-8"/>`;
    return `<div class="hills" aria-hidden="true"><svg class="hl" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none"><defs>` +
      `<linearGradient id="${p}-h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a173f" stop-opacity=".9"/><stop offset="1" stop-color="#150b22" stop-opacity=".9"/></linearGradient>` +
      `<linearGradient id="${p}-h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#190e29"/><stop offset="1" stop-color="#0b0612"/></linearGradient></defs>` +
      `<path d="${far.d}V${VH}H0Z" fill="url(#${p}-h1)"/><path d="${far.d}" fill="none" stroke="#ffdcb4" stroke-opacity=".1" stroke-width="1.4" vector-effect="non-scaling-stroke"/>` +
      `<path d="${near.d}V${VH}H0Z" fill="url(#${p}-h2)"/><path d="${near.d}" fill="none" stroke="#ffdcb4" stroke-opacity=".13" stroke-width="1.5" vector-effect="non-scaling-stroke"/>` +
      `<g fill="#0e0817">${bush(52, near.yAt(52) + 4, 13)}${bush(742, near.yAt(742) + 5, 15)}${bush(300, near.yAt(300) + 3, 8)}</g>` +
      `<g fill="none" stroke="#2b1a3c" stroke-width="1.6" stroke-linecap="round">${tuft(176)}${tuft(470)}${tuft(560)}${tuft(232)}</g></svg>` +
      `<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="${p}-lg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd58a" stop-opacity=".55"/><stop offset=".4" stop-color="#ffb968" stop-opacity=".16"/><stop offset="1" stop-color="#ffb968" stop-opacity="0"/></radialGradient></defs></svg>` +
      stand(far, 96, 3, 'pine', '-19 -47 38 63', `<g fill="#1d1030">${pine}</g>`) + stand(far, 132, 2, 'pine s', '-19 -47 38 63', `<g fill="#1d1030">${pine}</g>`) +
      stand(far, 640, 3, 'pine', '-19 -47 38 63', `<g fill="#1d1030">${pine}</g>`) + stand(far, 408, 2, 'gate', '-27 -34 54 47', `<g fill="#1d1030">${gate}</g>`) +
      stand(near, 690, 2, 'lantern', '-60 -88 120 94', lantern) + stand(near, 92, 2, 'lantern alt', '-60 -88 120 94', lantern) +
      `</div>`;
  }

  // ---------- icons (24×24, drawn with the line style the other games use) ----------
  function icons() {
    const I = (id, d) => `<symbol id="i-${id}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</g></symbol>`;
    return I('fb', '<rect x="3.4" y="5.8" width="17.2" height="12.8" rx="2.8"/><path d="M4.6 8.300l5.9 4.5a2.5 2.5 0 0 0 3 0l5.9-4.5"/>') +
      I('rule', '<path d="M6 4.5h9.5L18 7v12.5H6z"/><path d="M9 10h6M9 13.5h6M9 17h3.5"/>') +
      I('share', '<circle cx="17" cy="6" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.7 10.8l6.1-3.5M8.7 13.2l6.1 3.5"/>') +
      I('cw', '<path d="M18.5 12a6.5 6.5 0 1 1-2.2-4.9"/><path d="M17.2 3.6v4h-4"/>') +
      I('ccw', '<path d="M5.5 12a6.5 6.5 0 1 0 2.2-4.9"/><path d="M6.8 3.6v4h4"/>') +
      I('drop', '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M6 19.5h12"/>') +
      I('hold', '<rect x="4.5" y="7" width="15" height="12" rx="2.5"/><path d="M8.5 7V5.5h7V7M9 13h6"/>') +
      I('left', '<path d="M14.5 6 8.5 12l6 6"/>') +
      I('right', '<path d="M9.5 6l6 6-6 6"/>') +
      I('down', '<path d="M6 9.5l6 6 6-6"/>') +
      I('trophy', '<path d="M8 4.5h8v4a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.4M16 6h2.5a2.5 2.5 0 0 1-2.6 3.4M12 12.5v3.5M8.5 19.5h7M9.5 16h5v3.5h-5z"/>') +
      I('timer', '<circle cx="12" cy="13.5" r="6.5"/><path d="M12 10v3.5l2 1.5M10 3.5h4M12 3.5V7"/>') +
      I('target', '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>') +
      I('touch', '<path d="M9.5 11V5.8a1.8 1.8 0 0 1 3.6 0V10l3.6.6a2.4 2.4 0 0 1 2 2.6l-.5 4.3a3.5 3.5 0 0 1-3.5 3h-2.5a4 4 0 0 1-3.2-1.6l-2.8-3.8a1.6 1.6 0 0 1 2.4-2.1z"/>') +
      I('pad', '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M7.5 10.5v3M6 12h3"/><circle cx="15.5" cy="11" r=".6" fill="currentColor"/><circle cx="17.5" cy="13" r=".6" fill="currentColor"/>') +
      I('paw', '<ellipse cx="12" cy="15.5" rx="4" ry="3.4"/><circle cx="6.8" cy="10.6" r="1.6"/><circle cx="10" cy="7.6" r="1.6"/><circle cx="14" cy="7.6" r="1.6"/><circle cx="17.2" cy="10.6" r="1.6"/>') +
      I('music', '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.8" cy="17.5" r="2.2"/><circle cx="16.8" cy="15.5" r="2.2"/>') +
      I('vib', '<rect x="8" y="4.5" width="8" height="15" rx="2"/><path d="M4.5 9v6M19.5 9v6"/>') +
      I('ghost', '<rect x="5" y="5" width="6" height="6" rx="1.6" stroke-dasharray="2.2 1.8"/><rect x="13" y="5" width="6" height="6" rx="1.6" stroke-dasharray="2.2 1.8"/><rect x="13" y="13" width="6" height="6" rx="1.6" stroke-dasharray="2.2 1.8"/>') +
      I('again', '<path d="M5 12a7 7 0 0 1 12-4.9L19 9"/><path d="M19 4.5V9h-4.5"/><path d="M19 12a7 7 0 0 1-12 4.9L5 15"/><path d="M5 19.5V15h4.5"/>') +
      I('eye', '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>') +
      I('room', '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M9 5v14M4 12h5"/>') +
      I('send', '<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/><path d="M6 19.5h12" opacity=".55"/>') +
      I('ko', '<path d="M12 3.5l2 5 5.3.4-4.1 3.4 1.3 5.2L12 14.7 7.5 17.5l1.3-5.2-4.1-3.4 5.3-.4z"/>') +
      I('crown', '<path d="M4.5 17.5 3.5 8l4.6 3.6L12 5.5l3.9 6.1L20.5 8l-1 9.5z"/><path d="M5 20h14"/>') +
      I('flame', '<path d="M12 3.5c.6 3.2 4.8 4.6 4.8 9.2a4.8 4.8 0 0 1-9.6 0c0-1.7.8-2.9 1.7-3.8.3 1.3 1 2 1.8 2.3C10.2 8.6 10.8 5.6 12 3.5z"/>') +
      I('bolt', '<path d="M13.2 3.5 6 13.2h5l-1 7.3 7.2-9.7h-5z"/>') +
      I('edit', '<path d="M5 19l.8-3.6L15.7 5.5a1.8 1.8 0 0 1 2.6 0l.2.2a1.8 1.8 0 0 1 0 2.6L8.6 18.2z"/><path d="M14 7.2l2.8 2.8"/>') +
      I('check', '<path d="M5 12.5l4.5 4.5L19 7.5"/>') +
      I('swipe', '<circle cx="12" cy="13" r="3.2"/><path d="M3.5 13h3M5.5 10.5 3 13l2.5 2.5M20.5 13h-3M18.5 10.5 21 13l-2.5 2.5"/>') +
      I('tap', '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7" opacity=".6" stroke-dasharray="3 2.6"/>') +
      I('flickd', '<circle cx="12" cy="6.5" r="3"/><path d="M12 11.5v8M8.5 16.5 12 20l3.5-3.5"/>') +
      I('flicku', '<circle cx="12" cy="17.5" r="3"/><path d="M12 12.5v-8M8.5 7.5 12 4l3.5 3.5"/>') +
      I('keys', '<rect x="3" y="6.5" width="18" height="11" rx="2.5"/><path d="M7 10h.01M10.3 10h.01M13.7 10h.01M17 10h.01M8 14h8"/>') +
      I('speed', '<path d="M5 16a7 7 0 1 1 14 0"/><path d="M12 16l3.5-5"/><path d="M4.5 19.5h15" opacity=".55"/>');
  }

  // ---------- drawing on a canvas: one cached image per colour and size, faces drawn over them ----------
  const cache = new Map();
  function rr(x, c, y, w, h, r) { x.beginPath(); x.moveTo(c + r, y); x.arcTo(c + w, y, c + w, y + h, r); x.arcTo(c + w, y + h, c, y + h, r); x.arcTo(c, y + h, c, y, r); x.arcTo(c, y, c + w, y, r); x.closePath(); }
  function cellImg(t, px, dim) {
    const key = t + ':' + px + (dim ? 'd' : '');
    let cv = cache.get(key);
    if (cv) return cv;
    if (cache.size > 160) cache.clear();
    cv = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(px, px) : Object.assign(document.createElement('canvas'), { width: px, height: px });
    const x = cv.getContext('2d'), c = COL[t], s = px, k = Math.max(0.5, s * 0.035), w = s - 2 * k, r = w * 0.27;
    let g;
    if (s < 9) {
      // a very small cell (the other players' wells on a phone): the colour and a lighter top are all that reads
      x.fillStyle = c.a; rr(x, k, k, w, w, Math.max(1, r)); x.fill();
      x.fillStyle = rgba(c.c, 0.6); x.fillRect(k + w * 0.16, k + w * 0.1, w * 0.68, Math.max(1, w * 0.24));
    } else {
      g = x.createLinearGradient(0, k, 0, k + w);
      g.addColorStop(0, c.l); g.addColorStop(0.42, c.a); g.addColorStop(1, c.b);
      rr(x, k, k, w, w, r); x.fillStyle = g; x.fill();
      x.save(); rr(x, k, k, w, w, r); x.clip();
      // lit from the upper left, shaded under the bottom edge
      g = x.createRadialGradient(k + w * 0.28, k + w * 0.2, 0, k + w * 0.28, k + w * 0.2, w * 0.75);
      g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      g = x.createLinearGradient(0, k + w * 0.6, 0, k + w);
      g.addColorStop(0, rgba(c.d, 0)); g.addColorStop(1, rgba(c.d, 0.6));
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      x.restore();
      // the rim: bright on top, dark underneath
      const lw = Math.max(1, s * 0.04);
      g = x.createLinearGradient(0, k, 0, k + w);
      g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(0.5, 'rgba(255,255,255,.18)'); g.addColorStop(1, rgba(c.d, 0.55));
      x.strokeStyle = g; x.lineWidth = lw; rr(x, k + lw / 2, k + lw / 2, w - lw, w - lw, Math.max(1, r - lw / 2)); x.stroke();
      // a streak of light across the top, and one bright spot
      g = x.createLinearGradient(0, k + w * 0.085, 0, k + w * 0.385);
      g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; rr(x, k + w * 0.15, k + w * 0.085, w * 0.7, w * 0.3, w * 0.15); x.fill();
      if (s >= 16) { x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.ellipse(k + w * 0.23, k + w * 0.19, w * 0.05, w * 0.035, -0.5, 0, 7); x.fill(); }
      if (t === 8) {
        x.fillStyle = 'rgba(255,255,255,.12)'; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = Math.max(1, s * 0.035);
        x.beginPath(); x.arc(s * 0.66, s * 0.62, s * 0.13, 0, 7); x.fill(); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = Math.max(1, s * 0.03);
        x.beginPath(); x.arc(s * 0.35, s * 0.7, s * 0.075, 0, 7); x.fill(); x.stroke();
      }
    }
    if (dim) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(30,22,40,.55)'; x.fillRect(0, 0, s, s); }
    cache.set(key, cv);
    return cv;
  }
  // a face on a cell at (x, y) of size s (canvas pixels). f: 'awake', 'sleep', 'squish', 'worry'; look: -1..1 sideways
  function face(x, cx, cy, s, f, look) {
    const ex = s * 0.19, ey = cy + s * 0.47, lx = (look || 0) * s * 0.035, mid = cx + s / 2;
    x.save();
    x.fillStyle = 'rgba(255,255,255,.75)';
    x.beginPath(); x.ellipse(mid - ex, cy + s * 0.33, s * 0.06, s * 0.035, 0, 0, 7); x.ellipse(mid + ex, cy + s * 0.33, s * 0.06, s * 0.035, 0, 0, 7); x.fill();
    x.strokeStyle = INK; x.fillStyle = INK; x.lineCap = 'round';
    if (f === 'sleep') {
      x.globalAlpha = 0.78; x.lineWidth = Math.max(1, s * 0.045);
      x.beginPath(); x.moveTo(mid - ex - s * 0.08, ey); x.quadraticCurveTo(mid - ex, ey + s * 0.07, mid - ex + s * 0.08, ey);
      x.moveTo(mid + ex - s * 0.08, ey); x.quadraticCurveTo(mid + ex, ey + s * 0.07, mid + ex + s * 0.08, ey); x.stroke();
      x.globalAlpha = 1;
    } else if (f === 'squish') {
      x.lineWidth = Math.max(1, s * 0.05);
      x.beginPath(); x.moveTo(mid - ex - s * 0.07, ey - s * 0.06); x.lineTo(mid - ex + s * 0.05, ey); x.lineTo(mid - ex - s * 0.07, ey + s * 0.06);
      x.moveTo(mid + ex + s * 0.07, ey - s * 0.06); x.lineTo(mid + ex - s * 0.05, ey); x.lineTo(mid + ex + s * 0.07, ey + s * 0.06); x.stroke();
    } else {
      const ry = f === 'worry' ? s * 0.085 : s * 0.075;
      x.beginPath(); x.ellipse(mid - ex + lx, ey, s * 0.058, ry, 0, 0, 7); x.ellipse(mid + ex + lx, ey, s * 0.058, ry, 0, 0, 7); x.fill();
      x.fillStyle = '#fff';
      x.beginPath(); x.arc(mid - ex + lx + s * 0.02, ey - s * 0.03, Math.max(0.6, s * 0.022), 0, 7); x.arc(mid + ex + lx + s * 0.02, ey - s * 0.03, Math.max(0.6, s * 0.022), 0, 7); x.fill();
    }
    x.fillStyle = BLUSH; x.globalAlpha = 0.55;
    x.beginPath(); x.ellipse(cx + s * 0.25, cy + s * 0.62, s * 0.075, s * 0.045, 0, 0, 7); x.ellipse(cx + s * 0.75, cy + s * 0.62, s * 0.075, s * 0.045, 0, 0, 7); x.fill();
    x.globalAlpha = 1; x.fillStyle = INK;
    x.beginPath(); x.ellipse(mid, cy + s * 0.585, s * 0.05, s * 0.035, 0, 0, 7); x.fill();
    x.globalAlpha = 0.85; x.lineWidth = Math.max(0.8, s * 0.035);
    x.beginPath();
    if (f === 'worry') { x.moveTo(mid - s * 0.08, cy + s * 0.68); x.quadraticCurveTo(mid - s * 0.04, cy + s * 0.64, mid, cy + s * 0.68); x.quadraticCurveTo(mid + s * 0.04, cy + s * 0.72, mid + s * 0.08, cy + s * 0.68); }
    else { x.moveTo(mid, cy + s * 0.61); x.quadraticCurveTo(mid - s * 0.04, cy + s * 0.68, mid - s * 0.09, cy + s * 0.64); x.moveTo(mid, cy + s * 0.61); x.quadraticCurveTo(mid + s * 0.04, cy + s * 0.68, mid + s * 0.09, cy + s * 0.64); }
    x.stroke();
    x.restore();
  }
  function earsC(x, t, cx, cy, s, perk) {
    const c = COL[t], mid = cx + s / 2, k = (perk == null ? 1 : perk);
    x.save(); x.lineJoin = 'round';
    for (const m of [-1, 1]) {
      x.beginPath(); x.moveTo(mid + m * s * 0.1, cy + s * 0.18);
      x.quadraticCurveTo(mid + m * s * 0.28, cy - s * 0.24 * k, mid + m * s * 0.36, cy - s * 0.14 * k);
      x.quadraticCurveTo(mid + m * s * 0.46, cy + s * 0.02, mid + m * s * 0.45, cy + s * 0.22); x.closePath();
      x.fillStyle = c.a; x.strokeStyle = c.b; x.lineWidth = Math.max(1, s * 0.05); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(mid + m * s * 0.19, cy + s * 0.13);
      x.quadraticCurveTo(mid + m * s * 0.3, cy - s * 0.1 * k, mid + m * s * 0.35, cy - s * 0.05 * k);
      x.quadraticCurveTo(mid + m * s * 0.4, cy + s * 0.05, mid + m * s * 0.39, cy + s * 0.15); x.closePath();
      x.fillStyle = EARIN; x.fill();
    }
    x.restore();
  }
  const PC = ['#ffb35c', '#6fd0c4', '#b79bff', '#ff8fb1'];   // player colours, seat by seat
  G.SBArt = { COL, PC, mix, rgba, shiba, MOODS, mood, defs, cell, block, scene, sceneBaked, backdrop, icons, cellImg, face, ears: earsC, rr };
})(typeof window !== 'undefined' ? window : globalThis);
