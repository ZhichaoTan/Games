// ===== Chess art: the pieces, the computer opponents' mascots, extra icons =====
// The pieces are this site's own drawing: Staunton-like shapes (so anyone can read them at a glance), cut a little
// cleaner, in pearl and obsidian with a soft light from the top left. Every piece is a 100×100 symbol, made in a white
// and a black version (#cw1..#cw6, #cb1..#cb6: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king).
(function (G) {
  'use strict';
  // ---- piece outlines (the body), and the details cut into them ----
  const FOOT = 'M20.5 86.5c0-3.4 2.4-5.3 5.6-5.3h47.8c3.2 0 5.6 1.9 5.6 5.3v1.1c0 1.6-1.3 2.9-2.9 2.9H23.4c-1.6 0-2.9-1.3-2.9-2.9z';
  const BASE = (w, y) => `M${50 - w} ${y + 7.4}c0-3.2 1.9-5.4 4.6-5.4h${2 * w - 9.2}c2.7 0 4.6 2.2 4.6 5.4z`;
  const SHAPES = {
    // pawn: a round head on a collar and a flared skirt
    1: {
      body: `<circle cx="50" cy="31" r="12.2"/><path d="M36.2 47.2c0-2.6 2.1-4.4 4.8-4.4h18c2.7 0 4.8 1.8 4.8 4.4 0 1.9-1.2 3.3-2.9 3.9 1.2 9.6 5.8 17.3 10.6 23.3H28.5c4.8-6 9.4-13.7 10.6-23.3-1.7-.6-2.9-2-2.9-3.9z"/><path d="${BASE(23, 73.6)}"/><path d="${FOOT}"/>`,
      cut: '', hi: 'M41.2 26.4c1.4-3.6 4.6-5.8 8.3-5.9'
    },
    // knight: a horse's head facing left, with a mane
    2: {
      body: `<path d="M65.5 76.4c1.7-8.3 5.5-14.6 6.7-24.6 1.5-12.6-3.6-25.4-15.4-31.6l-2.9-9.1-6.6 6.4-3.9-6.2-2.8 9.2C33 23.6 25.6 32.4 21.9 43.6c-.9 2.8-.1 5.2 2.2 6.6 2.5 1.6 5.3 1.1 7.4-.8l6.8-6.1c2.6-1.7 5.5-1.8 8.3-.6-1.3 6.6-6.8 11.9-11 17.3-3.1 4-4.6 9.7-4.7 16.4z"/><path d="${BASE(23, 73.6)}"/><path d="${FOOT}"/>`,
      cut: '<ellipse cx="41.4" cy="30.4" rx="2.6" ry="2.2"/><path d="M27.8 41.5c.9-1 2.3-1.3 3.2-.5" fill="none" stroke-width="2.2" stroke-linecap="round"/>',
      mane: 'M57 21.3c6.8 4.8 10.7 13.4 9.7 23.2-.8 8.1-4.4 15-6.2 22.8',
      hi: 'M32.6 33.8c3-5.2 7.6-8.5 12.6-9.5'
    },
    // bishop: a mitre with its slit and a ball on top
    3: {
      body: `<circle cx="50" cy="13.6" r="5.4"/><path d="M50 19.6c9.7 5.3 15.4 13.9 13.7 23.2-.6 3.3-2.1 5.8-4.1 7.6H40.4c-2-1.8-3.5-4.3-4.1-7.6C34.6 33.5 40.3 24.9 50 19.6z"/><path d="M37.4 53.9c0-2.4 1.9-4 4.3-4h16.6c2.4 0 4.3 1.6 4.3 4 0 2-1.4 3.5-3.4 3.9 1.3 6.6 5.2 12 9.3 16.6H31.5c4.1-4.6 8-10 9.3-16.6-2-.4-3.4-1.9-3.4-3.9z"/><path d="${BASE(23, 73.6)}"/><path d="${FOOT}"/>`,
      cut: '<path d="M55.6 27.6 46.4 40.2" fill="none" stroke-width="3" stroke-linecap="round"/>',
      hi: 'M41.2 38.2c-.8-5.4 1.8-10.6 6.4-14.1'
    },
    // rook: a tower with three merlons
    4: {
      body: `<path d="M28.6 20.6c0-1 .8-1.8 1.8-1.8h6.6c1 0 1.8.8 1.8 1.8v4.6h5.3v-4.6c0-1 .8-1.8 1.8-1.8h8.2c1 0 1.8.8 1.8 1.8v4.6h5.3v-4.6c0-1 .8-1.8 1.8-1.8h6.6c1 0 1.8.8 1.8 1.8v12.1c0 1.4-.7 2.6-1.9 3.3l-3.5 2.1H34l-3.5-2.1c-1.2-.7-1.9-1.9-1.9-3.3z"/><path d="M35.6 38.3h28.8l-2.2 31.4H37.8z"/><path d="M31.6 72.2c0-1.8 1.4-3.1 3.2-3.1h30.4c1.8 0 3.2 1.3 3.2 3.1v2.2H31.6z"/><path d="${BASE(24, 73.6)}"/><path d="${FOOT}"/>`,
      cut: '<path d="M36 38.6h28" fill="none" stroke-width="2"/><path d="M33 69.4h34" fill="none" stroke-width="1.6"/>',
      hi: 'M40.4 43.6 39.2 64'
    },
    // queen: a crown of five points with pearls
    5: {
      body: `<circle cx="22.4" cy="22.6" r="4.6"/><circle cx="35.4" cy="15.4" r="4.6"/><circle cx="50" cy="12.2" r="4.9"/><circle cx="64.6" cy="15.4" r="4.6"/><circle cx="77.6" cy="22.6" r="4.6"/><path d="M24.2 26.8l11.2 15.4 0-22.6 8.8 21.8L50 17.2l5.8 24.2 8.8-21.8v22.6l11.2-15.4-6.2 27.2H30.4z"/><path d="M33.4 56.6c0-2.6 2.1-4.4 4.7-4.4h23.8c2.6 0 4.7 1.8 4.7 4.4 0 2-1.3 3.5-3.2 4 1.4 5 4.8 9.5 8.6 13.8H28c3.8-4.3 7.2-8.8 8.6-13.8-1.9-.5-3.2-2-3.2-4z"/><path d="${BASE(24, 73.6)}"/><path d="${FOOT}"/>`,
      cut: '<path d="M32 50.6c11.4-3.2 24.6-3.2 36 0" fill="none" stroke-width="2"/>',
      hi: 'M33.6 45.4 30.2 32.6'
    },
    // king: a cross over a domed crown
    6: {
      body: `<path d="M47 4.6c0-.9.7-1.6 1.6-1.6h2.8c.9 0 1.6.7 1.6 1.6v5.2h5.2c.9 0 1.6.7 1.6 1.6v2.8c0 .9-.7 1.6-1.6 1.6H53v6.4h-6v-6.4h-5.2c-.9 0-1.6-.7-1.6-1.6v-2.8c0-.9.7-1.6 1.6-1.6H47z"/><path d="M50 22.2c-3.2 0-5.6 1.6-6.4 3.6-6.6-3.6-15.6-.9-17.4 6.6-1.4 6 2.2 11.6 7.2 15.4l1.6 4.8h30l1.6-4.8c5-3.8 8.6-9.4 7.2-15.4-1.8-7.5-10.8-10.2-17.4-6.6-.8-2-3.2-3.6-6.4-3.6z"/><path d="M33.6 56.4c0-2.4 1.9-4.2 4.3-4.2h24.2c2.4 0 4.3 1.8 4.3 4.2 0 2-1.3 3.5-3.2 3.9 1.4 5.2 4.7 9.8 8.4 14.1H28.4c3.7-4.3 7-8.9 8.4-14.1-1.9-.4-3.2-1.9-3.2-3.9z"/><path d="${BASE(24, 73.6)}"/><path d="${FOOT}"/>`,
      cut: '<path d="M50 27.2v18.2M35.4 46.4c9.6-2.6 19.6-2.6 29.2 0" fill="none" stroke-width="2"/>',
      hi: 'M31.6 38.8c-.9-3.6.6-6.6 3.6-8'
    }
  };
  const COL = {
    w: { g: ['#ffffff', '#f7f0e2', '#dccfb4', '#b9a889'], edge: '#2a2030', cut: '#5b4a3c', hi: 'rgba(255,255,255,.95)', mane: '#8a7558', sh: 'rgba(20,10,30,.42)', form: ['255,255,255,.3', '112,78,40,0', '112,78,40,.3'] },
    b: { g: ['#7b7394', '#3d3650', '#211c2c', '#0f0c16'], edge: '#06050a', cut: '#c9b7ff', hi: 'rgba(214,200,255,.55)', mane: '#9d8cd2', sh: 'rgba(0,0,0,.55)', form: ['196,178,255,.2', '0,0,0,0', '0,0,0,.42'] }
  };
  function pieceSym(c, t) {
    // ids: c<w|b><n> the piece, cg… its fill, cf… its form shading (the home page's build renames the first two for its card
    // and checks that no other id starting with "cg" is left, so the third must not start that way)
    const s = SHAPES[t], k = COL[c], id = `cg${c}${t}`, idf = `cf${c}${t}`;
    // the body is drawn twice: a thick outline underneath, then the shaded fill, so joints between parts never show a line
    return `<symbol id="c${c}${t}" viewBox="0 0 100 100"><defs><radialGradient id="${id}" cx="34%" cy="22%" r="88%"><stop offset="0" stop-color="${k.g[0]}"/><stop offset=".38" stop-color="${k.g[1]}"/><stop offset=".78" stop-color="${k.g[2]}"/><stop offset="1" stop-color="${k.g[3]}"/></radialGradient>` +
      `<linearGradient id="${idf}" gradientUnits="userSpaceOnUse" x1="24" y1="8" x2="80" y2="92"><stop offset="0" stop-color="rgba(${k.form[0]})"/><stop offset=".46" stop-color="rgba(${k.form[1]})"/><stop offset="1" stop-color="rgba(${k.form[2]})"/></linearGradient></defs>` +
      `<g fill="${k.edge}" stroke="${k.edge}" stroke-width="5.2" stroke-linejoin="round">${s.body}</g>` +
      `<g fill="url(#${id})">${s.body}</g>` +
      // one more pass over the whole piece: lit from the top left, in shade at the bottom right, so it reads as one solid form
      `<g fill="url(#${idf})">${s.body}</g>` +
      (s.mane ? `<path d="${s.mane}" fill="none" stroke="${k.mane}" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>` : '') +
      `<g fill="${k.cut}" stroke="${k.cut}" opacity="${c == 'w' ? .75 : .7}">${s.cut}</g>` +
      `<path d="${s.hi}" fill="none" stroke="${k.hi}" stroke-width="2.6" stroke-linecap="round" opacity=".9"/></symbol>`;
  }

  // ---- mascots for the computer levels: round faces that blink, bob and change mood (the same style as the other games) ----
  const AVA = (() => {
    let uid = 0;
    const INK = '#2b1d14';
    function face(o) {
      const { cx = 50, y = 54, dx = 10, my = 66, light = false, mouth = 'w', blush = true, rx = 3.4, ry = 4.2 } = o;
      const ec = light ? '#fff' : INK;
      let s = '<g class="e-open">';
      for (const sx of [-1, 1]) {
        const x = cx + sx * dx;
        s += `<g class="eye"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${ec}"/>` +
          (light ? `<circle class="pup" cx="${x}" cy="${y + .6}" r="${rx * .62}" fill="${INK}"/>` : '') +
          `<circle cx="${x + 1.2}" cy="${y - 1.6}" r="${rx * .38}" fill="#fff"/><circle cx="${x - 1.1}" cy="${y + 1.5}" r="${rx * .18}" fill="#fff" opacity=".8"/></g>`;
      }
      s += `</g><g class="e-happy" fill="none" stroke="${ec}" stroke-width="2.4" stroke-linecap="round">`;
      for (const sx of [-1, 1]) { const x = cx + sx * dx; s += `<path d="M${x - 4} ${y + 1.5} Q${x} ${y - 4} ${x + 4} ${y + 1.5}"/>`; }
      s += `</g><g class="e-sad" fill="none" stroke="${ec}" stroke-width="2.3" stroke-linecap="round">`;
      for (const sx of [-1, 1]) { const x = cx + sx * dx; s += `<path d="M${x - 4} ${y - .5} Q${x} ${y + 3.5} ${x + 4} ${y - .5}"/><path d="M${x + sx * 4} ${y - 5.5} L${x - sx * 3} ${y - 8}" stroke-width="1.8"/>`; }
      s += '</g>';
      if (blush) for (const sx of [-1, 1]) s += `<ellipse class="blush" cx="${cx + sx * (dx + 6.5)}" cy="${y + 7}" rx="5" ry="3" fill="#ff7f98" opacity=".5"/>`;
      if (mouth == 'w') s += `<path class="m-norm" d="M${cx - 4.5} ${my} Q${cx - 2.2} ${my + 3} ${cx} ${my} Q${cx + 2.2} ${my + 3} ${cx + 4.5} ${my}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
      if (mouth == 'smile') s += `<path class="m-norm" d="M${cx - 4} ${my} Q${cx} ${my + 4} ${cx + 4} ${my}" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>`;
      if (mouth != 'none') s += `<g class="m-happy"><path d="M${cx - 5} ${my - .5} Q${cx} ${my + 8} ${cx + 5} ${my - .5} Z" fill="#7a2a22"/><path d="M${cx - 2.6} ${my + 3.6} Q${cx} ${my + 1.8} ${cx + 2.6} ${my + 3.6} Q${cx} ${my + 6} ${cx - 2.6} ${my + 3.6}" fill="#ff8c8c"/></g>`;
      s += `<path class="tear" d="M${cx + dx + 4} ${y + 3} q-2.4 4 0 5.6 q2.4 -1.6 0 -5.6z" fill="#7cc4ff"/>`;
      return s;
    }
    const bg = (c1, c2) => { const id = 'mbg' + (++uid); return `<defs><radialGradient id="${id}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs><rect width="100" height="100" fill="url(#${id})"/><ellipse cx="50" cy="92" rx="30" ry="5" fill="#000" opacity=".08"/>`; };
    const shine = (x, y, rx = 9, ry = 5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".35" transform="rotate(-20 ${x} ${y})"/>`;
    const K = {
      // 0 a hamster with a sunflower seed
      hamster() {
        return bg('#fff4e2', '#ffdcae') + `<g class="chr">
          <g class="ear-l"><circle cx="29" cy="34" r="9" fill="#e9a35a"/><circle cx="29" cy="34" r="5" fill="#ffc9b0"/></g>
          <g class="ear-r"><circle cx="71" cy="34" r="9" fill="#e9a35a"/><circle cx="71" cy="34" r="5" fill="#ffc9b0"/></g>
          <ellipse cx="50" cy="60" rx="31" ry="27" fill="#f2b56b"/>
          <path d="M28 66 Q50 92 72 66 Q66 82 50 84 Q34 82 28 66Z" fill="#fff6e8"/>
          <ellipse cx="50" cy="69" rx="15" ry="11" fill="#fff6e8"/>
          ${shine(37, 44)}
          ${face({ y: 56, dx: 11, my: 67, mouth: 'smile' })}
          <ellipse cx="50" cy="62.5" rx="2.6" ry="1.9" fill="#d9707a"/>
          <g transform="rotate(-24 72 76)"><ellipse cx="72" cy="76" rx="5" ry="8" fill="#3b2c22"/><path d="M72 69 V83" stroke="#f4e3c6" stroke-width="1.2" opacity=".8"/></g>
          <ellipse cx="66" cy="80" rx="4" ry="3" fill="#f2b56b"/><ellipse cx="77" cy="79" rx="4" ry="3" fill="#f2b56b"/>
        </g>`;
      },
      // 1 a penguin in a scarf
      penguin() {
        return bg('#eef7ff', '#c9e2fb') + `<g class="chr">
          <ellipse cx="50" cy="60" rx="29" ry="28" fill="#2c3346"/>
          <path d="M31 62 Q31 40 50 40 Q69 40 69 62 Q69 84 50 86 Q31 84 31 62Z" fill="#fbfbff"/>
          <ellipse class="wing-l" cx="22" cy="66" rx="5.5" ry="12" fill="#2c3346" transform="rotate(18 22 66)"/>
          <ellipse class="wing-r" cx="78" cy="66" rx="5.5" ry="12" fill="#2c3346" transform="rotate(-18 78 66)"/>
          ${shine(38, 40, 8, 4)}
          ${face({ y: 54, dx: 9, mouth: 'none' })}
          <path d="M45.5 61 L54.5 61 L50 66.5Z" fill="#f5a03a" stroke="#e08a28" stroke-width="1" stroke-linejoin="round"/>
          <path d="M28 74 Q50 84 72 74 L72 80 Q50 90 28 80Z" fill="#e2574a"/><path d="M60 80 l4 12 6-2 -3-11z" fill="#c9392d"/>
          <path d="M30 76 h40" stroke="#f6c66f" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/>
        </g>`;
      },
      // 2 a cat that keeps a pawn
      cat() {
        return bg('#f4f0ff', '#d9cdfa') + `<g class="chr">
          <g class="ear-l"><path d="M24 46 L28 18 L45 32Z" fill="#8e8aa1"/><path d="M29 38 L30 25 L39 32Z" fill="#ffc2cf"/></g>
          <g class="ear-r"><path d="M76 46 L72 18 L55 32Z" fill="#8e8aa1"/><path d="M71 38 L70 25 L61 32Z" fill="#ffc2cf"/></g>
          <ellipse cx="50" cy="58" rx="31" ry="27" fill="#a19cb6"/>
          <path d="M42 33 l3 9 M50 31 v10 M58 33 l-3 9" stroke="#7a7590" stroke-width="2.4" stroke-linecap="round"/>
          <ellipse cx="50" cy="69" rx="16" ry="11" fill="#f2eef9"/>
          ${shine(37, 43)}
          ${face({ y: 55, dx: 11, my: 67 })}
          <path d="M47.8 61.6 L52.2 61.6 L50 64Z" fill="#ff8fb0" stroke="#ff8fb0" stroke-width="1.2" stroke-linejoin="round"/>
          <path d="M22 62 h-9 M22 66 l-8 2 M78 62 h9 M78 66 l8 2" stroke="#6e6984" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
        </g>`;
      },
      // 3 an owl with round glasses
      owl() {
        return bg('#f3fbef', '#cfe8c4') + `<g class="chr">
          <g class="ear-l"><path d="M26 34 L30 16 L41 30Z" fill="#8a5e3c"/></g>
          <g class="ear-r"><path d="M74 34 L70 16 L59 30Z" fill="#8a5e3c"/></g>
          <ellipse cx="50" cy="58" rx="31" ry="29" fill="#a8774f"/>
          <ellipse cx="50" cy="70" rx="18" ry="14" fill="#e8d2b4"/>
          <g fill="none" stroke="#c9a77f" stroke-width="1.3" stroke-linecap="round"><path d="M44 68 l2 2 2 -2 M52 68 l2 2 2 -2 M48 74 l2 2 2 -2"/></g>
          <circle cx="39" cy="53" r="11" fill="#fffaf0"/><circle cx="61" cy="53" r="11" fill="#fffaf0"/>
          ${face({ y: 53, dx: 11, mouth: 'none', blush: false, rx: 3.6, ry: 4 })}
          <circle cx="39" cy="53" r="11.5" fill="none" stroke="#3a2c25" stroke-width="2"/><circle cx="61" cy="53" r="11.5" fill="none" stroke="#3a2c25" stroke-width="2"/><path d="M50.5 52 h-1" stroke="#3a2c25" stroke-width="2.4"/>
          <path d="M46.5 60 L53.5 60 L50 66Z" fill="#f5a03a" stroke="#e08a28" stroke-width="1" stroke-linejoin="round"/>
        </g>`;
      },
      // 4 a fox with a knight's plume
      fox() {
        return bg('#fff2e6', '#ffd2b0') + `<g class="chr">
          <g class="ear-l"><path d="M21 44 L25 14 L45 30Z" fill="#e8742e"/><path d="M27 37 L28 22 L39 31Z" fill="#3b2a24"/></g>
          <g class="ear-r"><path d="M79 44 L75 14 L55 30Z" fill="#e8742e"/><path d="M73 37 L72 22 L61 31Z" fill="#3b2a24"/></g>
          <path d="M18 52 Q20 30 50 30 Q80 30 82 52 Q80 76 50 86 Q20 76 18 52Z" fill="#f08a3c"/>
          <path d="M22 58 Q36 60 50 74 Q64 60 78 58 Q72 80 50 86 Q28 80 22 58Z" fill="#fff6ec"/>
          ${shine(35, 42)}
          ${face({ y: 54, dx: 12, my: 70, mouth: 'smile' })}
          <ellipse cx="50" cy="65" rx="3.4" ry="2.5" fill="#3b2a24"/>
        </g>`;
      },
      // 5 a lion with a full mane
      lion() {
        return bg('#fff8e0', '#ffe2a0') + `<g class="chr">
          <g fill="#c9782f">${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, x = 50 + Math.cos(a) * 30, y = 57 + Math.sin(a) * 28; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10"/>`; }).join('')}</g>
          <g class="ear-l"><circle cx="31" cy="36" r="7" fill="#f2b04d"/><circle cx="31" cy="36" r="3.6" fill="#e58f6a"/></g>
          <g class="ear-r"><circle cx="69" cy="36" r="7" fill="#f2b04d"/><circle cx="69" cy="36" r="3.6" fill="#e58f6a"/></g>
          <ellipse cx="50" cy="58" rx="24" ry="23" fill="#f6c25a"/>
          <ellipse cx="50" cy="69" rx="12" ry="9" fill="#fff1d2"/>
          ${shine(40, 45, 7, 4)}
          ${face({ y: 55, dx: 9, my: 71, rx: 3, ry: 3.8 })}
          <path d="M46.5 64 L53.5 64 L50 67.5Z" fill="#7a3d22" stroke="#7a3d22" stroke-width="1.2" stroke-linejoin="round"/>
        </g>`;
      },
      // 6 a dragon with a little crown
      dragon() {
        return bg('#eafff4', '#b8ecd2') + `<g class="chr">
          <path d="M30 34 L24 14 L40 28Z M70 34 L76 14 L60 28Z" fill="#f6d36a" stroke="#d8ad3a" stroke-width="1.2" stroke-linejoin="round"/>
          <ellipse cx="50" cy="58" rx="31" ry="28" fill="#3fb884"/>
          <path d="M34 34 l4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6" fill="none" stroke="#2c9a6a" stroke-width="2.4" stroke-linejoin="round"/>
          <ellipse cx="50" cy="70" rx="19" ry="12" fill="#c6f2db"/>
          <circle cx="44" cy="68" r="1.6" fill="#2c7a56"/><circle cx="56" cy="68" r="1.6" fill="#2c7a56"/>
          ${shine(36, 44)}
          ${face({ y: 54, dx: 11, my: 75, mouth: 'smile' })}
          <path d="M38 22 l4 -9 5 6 3 -8 3 8 5 -6 4 9z" fill="#f6d36a" stroke="#d8ad3a" stroke-width="1" stroke-linejoin="round"/><circle cx="50" cy="19" r="1.6" fill="#e2574a"/>
        </g>`;
      },
      // a mascot for people: one of the pieces with a face
      piece(side) {
        const id = 'pw' + (++uid), white = side == 0;
        return bg(white ? '#fffaf0' : '#efeaf8', white ? '#eadfc8' : '#cfc6e4') + `<g class="chr">
          <ellipse cx="50" cy="90" rx="22" ry="4" fill="#000" opacity=".12"/>
          <use href="#c${white ? 'w' : 'b'}1" x="14" y="14" width="72" height="72"/>
          ${face({ y: 39, dx: 6, my: 45, rx: 1.9, ry: 2.4, light: !white, blush: true })}
        </g>`;
      }
    };
    const KINDS = ['hamster', 'penguin', 'cat', 'owl', 'fox', 'lion', 'dragon'];
    return {
      KINDS,
      svg(kind, ...a) { return `<svg class="ava-svg k-${kind}" viewBox="5 7 90 90" aria-hidden="true">${K[kind](...a)}</svg>`; },
      level(lv) { return this.svg(KINDS[lv]); },
      player(side) { return this.svg('piece', side); }
    };
  })();

  function sprite() {
    let sym = '';
    for (const c of ['w', 'b']) for (let t = 1; t <= 6; t++) sym += pieceSym(c, t);
    const I = (id, d) => `<symbol id="i-${id}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</g></symbol>`;
    sym += I('fb', '<rect x="3.4" y="5.8" width="17.2" height="12.8" rx="2.8"/><path d="M4.6 8.300l5.9 4.5a2.5 2.5 0 0 0 3 0l5.9-4.5"/>');
    sym += I('rule', '<path d="M6 4.5h9.5L18 7v12.5H6z"/><path d="M9 10h6M9 13.5h6M9 17h3.5"/>');
    sym += I('gear', '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18"/>');
    sym += I('share', '<path d="M12 14.5V4.5M8.5 8L12 4.5 15.5 8"/><path d="M6 12.5v5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-5"/>');
    sym += I('undo', '<path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5h9.3a5.2 5.2 0 0 1 0 10.4H11"/>');
    sym += I('redo', '<path d="M15 14l4.5-4.5L15 5"/><path d="M19.5 9.5h-9.3a5.2 5.2 0 0 0 0 10.4H13"/>');
    sym += I('flip', '<path d="M7.5 4.5v15M7.5 19.5l-3-3M7.5 19.5l3-3M16.5 19.5v-15M16.5 4.5l-3 3M16.5 4.5l3 3"/>');
    sym += I('reset', '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4.5v4.6h4.6"/>');
    sym += I('branch', '<circle cx="6.5" cy="6" r="2.1"/><circle cx="17.5" cy="6" r="2.1"/><circle cx="12" cy="18.5" r="2.1"/><path d="M6.5 8.1v1.6a3 3 0 0 0 3 3h5a3 3 0 0 0 3-3V8.1M12 12.7v3.7"/>');
    sym += I('eye', '<path d="M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/>');
    sym += I('hint', '<path d="M9 17.5h6M10 20.5h4"/><path d="M12 3.5a5.5 5.5 0 0 0-3.2 10c.7.6 1.2 1.5 1.2 2.5h4c0-1 .5-1.9 1.2-2.5A5.5 5.5 0 0 0 12 3.5z"/>');
    sym += I('hand', '<path d="M3.5 12.5l3.2-3.2 3.3 1.2 2-1.7 2.3.2 2.2 1.8 4 1.7"/><path d="M6.7 9.3L3.5 7M20.5 7l-3.6 2.6"/><path d="M8.2 14.2l2.4 2.4M10.8 12.8l3 3M13.6 12.2l2.6 2.6"/><path d="M5 14.2l5.2 4.3c.8.6 1.8.6 2.6 0l5.7-4.6"/>');
    sym += I('first', '<path d="M7 6v12M17 6l-6 6 6 6"/>');
    sym += I('home', '<path d="M4.5 11.5L12 5l7.5 6.5"/><path d="M6.5 10.5v8.5h11v-8.5"/>');
    sym += I('trash', '<path d="M5 7h14M9.5 7V5h5v2M7 7l.8 12h8.4L17 7"/>');
    sym += I('door', '<path d="M13.5 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4"/><path d="M4.5 12h10M11 8.5l3.5 3.5-3.5 3.5"/>');
    sym += I('bolt', '<path d="M13 3.5 6 13.5h5.5L10.5 20.5 18 10.5h-5.5z"/>');
    sym += I('book', '<path d="M5 5.5c2.6-1 5-1 7 .8v13c-2-1.8-4.4-1.8-7-.8zM19 5.5c-2.6-1-5-1-7 .8v13c2-1.8 4.4-1.8 7-.8z"/>');
    sym += I('clock', '<circle cx="12" cy="12.5" r="7.5"/><path d="M12 8.5v4l2.6 1.8M9.5 3.5h5"/>');
    sym += I('pen', '<path d="M5 19l.9-4.2L16.2 4.5a1.6 1.6 0 0 1 2.3 0l1 1a1.6 1.6 0 0 1 0 2.3L9.2 18.1z"/><path d="M14.5 6.2l3.3 3.3"/>');
    sym += I('pgn', '<path d="M7 4.5h7l4 4v11H7z"/><path d="M14 4.5v4h4M9.5 12.5h6M9.5 16h4"/>');
    // figurines for the notation: the same outlines in one flat colour (the text colour)
    for (let t = 1; t <= 6; t++) sym += `<symbol id="fg${t}" viewBox="8 4 84 90"><g fill="currentColor">${SHAPES[t].body}</g></symbol>`;
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${sym}</defs></svg>`;
  }
  G.CHArt = { AVA, SHAPES, COL, pieceSym, sprite };
})(typeof window !== 'undefined' ? window : globalThis);
