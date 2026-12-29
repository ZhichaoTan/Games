/* What stands beside the road in every chapter of the tour: three small things each, 64 x 64, feet at y = 60. DN.App.placeArt(chapter) -> three pictures. */
(function () {
  'use strict';
  const I = '#150c34', W = '#fff', Y = '#ffe14a', P = '#ff3d8b', C = '#25e0ff', V = '#8a6bff', G = '#58e08a', O = '#ff9a3d', D = '#3a2a86';
  const k = (d, f, w) => `<path d="${d}" fill="${f || 'none'}" stroke="${I}" stroke-width="${w || 2.6}" stroke-linejoin="round" stroke-linecap="round"/>`, l = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 2.4}" stroke-linejoin="round" stroke-linecap="round"/>`, o = (x, y, r, f, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${I}" stroke-width="${w || 2.6}"/>`, f = (d, c, a) => `<path d="${d}" fill="${c}"${a ? ` opacity="${a}"` : ''}/>`;
  const sh = '<ellipse cx="32" cy="60" rx="21" ry="3.600" fill="#0a0620" opacity=".5"/>', star = (x, y, r, c) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i & 1 ? r * .46 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return k(d + 'Z', c || Y, 2.2); };
  const SET = [
    [ /* street corner: lamp, shop, traffic light */
      f('M44 16L58 58H26z', Y, .28) + k('M20 60V18Q20 6 32 6h10v6H33q-7 0-7 8v40z', V) + k('M36 10h16l3 7H33z', Y) + k('M14 60h18v-5H14z', D),
      k('M8 26h48v34H8z', W) + k('M4 14h56l-3 14H7z', P) + f('M14.500 15.500h8l-1 11h-9zM29 15.500h7v11h-8zM43 15.500h8l2 11h-9z', W) + k('M13 34h20v14H13z', C) + k('M38 34h13v26H38z', D) + o(47, 48, 1.300, Y, 1),
      k('M29 60V40h6v20z', V) + k('M20 4h24v38H20z', D) + o(32, 12, 5, P, 2) + o(32, 23, 5, Y, 2) + o(32, 34, 5, G, 2)],
    [ /* subway: train, sign, stairs down */
      k('M12 10Q12 4 19 4h26q7 0 7 6v36q0 6-6 6H18q-6 0-6-6z', C) + k('M17 13h30v17H17z', D) + f('M20 16h9l-7 11h-2z', W, .45) + k('M12 36h40v5H12z', P) + o(20, 46, 2.800, Y, 2) + o(44, 46, 2.800, Y, 2) + k('M18 53l-6 7M46 53l6 7M22 57h20') + k('M26 7.500h12', '', 3),
      k('M29.500 60V28h5v32z', V) + k('M12 6h40v26H12z', D) + l('M22 25h7v-5h7v-5h7', Y, 3.400) + l('M20 15l5 5M20 20.500V20h5v-5.500', C, 2.800),
      k('M8 60V22h48v38z', D) + k('M8 60h48v-8H44v-8H32v-8H20v-8H8z', V) + k('M4 22h56v-9H4z', Y) + l('M27 17.500h10M34 14.500l3.500 3-3.500 3', I, 2.200)],
    [ /* rooftop: water tower, dish, washing line */
      k('M16 60l5-24M48 60l-5-24M32 60V38M19 48h26', '', 3) + k('M14 16h36v22H14z', O) + l('M23 18v18M32 18v18M41 18v18', I, 1.600) + k('M10 17L32 3l22 14z', P),
      k('M22 60h20l-6-14h-8z', V) + k('M30 48l4-14', '', 4) + k('M10 14a24 24 0 0 0 34 30z', W) + l('M28 28L43 13', I, 3) + o(44, 12, 4, P, 2.200) + l('M50 3a13 13 0 0 1 9 11', C, 2.600),
      k('M8 60V12M56 60V12', '', 4) + l('M8 15q24 8 48 0', W, 1.800) + k('M14 18l5 1 3 3 3-2.500 5 .5-2 8-3-1v14H16V27l-3 1z', C) + k('M37 20.500h14l-1 20h-5l-1-12-1 12h-5z', P)],
    [ /* neon street: arrow sign, noodle bowl, taxi */
      k('M28 60V46h8v14z', V) + k('M14 4h36v44H14z', D) + l('M20 12h24M20 40h24', P, 3) + l('M32 18v14M25 26l7 8 7-8', Y, 3.600) + l('M50 12h6v28h-6', C, 2.400),
      l('M22 14q-4-4 0-9M32 13q-4-4 0-9M42 14q-4-4 0-9', W, 2.400) + k('M44 21l13-13M48 23l12-9', '', 3) + k('M6 26h52q0 22-16 28v6H22v-6Q6 48 6 26z', P) + l('M13 33q5 5 9.500 0t9.500 0 9.500 0 9.500 0', W, 2.400) + k('M4 22h56v6H4z', Y),
      k('M4 40q0-7 7-7l5-13q1-4 5-4h22q4 0 5 4l5 13q7 0 7 7v13H4z', Y) + k('M20 21h10v11H16zM34 21h9l5 11H34z', C) + k('M24 9h16v7H24z', W) + o(16, 53, 6, D) + o(48, 53, 6, D) + l('M22 43h20', P, 3)],
    [ /* seaside: palm, boat, umbrella */
      k('M30 60q-3-20 4-36l5 1q-5 15-2 35z', O) + k('M36 24Q18 14 7 28 22 22 36 24zM36 24Q30 6 14 9q15 3 22 15zM36 24Q44 4 58 12 45 12 36 24zM36 24q18-6 22 12-9-11-22-12z', G) + o(35, 26, 2.600, D, 1.800),
      k('M30 44V4', '', 3) + k('M33 8q20 14 20 32H33z', W) + k('M27 14v26H10q3-15 17-26z', P) + k('M4 44h56q-4 14-14 14H18Q8 58 4 44z', C) + l('M4 60q7-5 14 0t14 0 14 0 14 0', W, 2.400),
      k('M31 60L35 14', '', 4) + k('M6 34Q10 6 36 6t24 30q-6-6-12 0-6-7-14-1-7-7-14-1-7-6-14 0z', Y) + k('M36 6q-9 9-10 28 5-4 8 0 6-5 14 1Q46 14 36 6z', P) + o(52, 53, 7, W) + l('M46 51q6 4 12 0M52 46.500v13', P, 2.200)],
    [ /* final: cup, spotlight, flag */
      k('M20 60h24l-3-8H23zM28 52V40h8v12z', V) + k('M14 10Q4 10 5 19t13 11M50 10q10 0 9 9T46 30', '', 3.400) + k('M14 5h36q1 32-18 36Q13 37 14 5z', Y) + star(32, 21, 9, W),
      f('M26 22L2 60h40z', Y, .25) + k('M36 60h22l-4-7H40z', V) + k('M45 53V30', '', 4) + k('M22 10l24-6 7 20-22 9z', P) + k('M20 9l11 26-10 1Q10 27 13 13z', Y),
      k('M12 60V4h5v56z', V) + k('M17 7q12-6 21 0t20 0v26q-11 6-20 0t-21 0z', P) + star(37, 20, 9)],
    [ /* planetarium: ringed planet, telescope, rocket */
      o(32, 30, 17, V) + f('M18 26q14 6 28 0M16 33q15 7 32 0', 'none') + l('M18 24q14 6 28 0M17.500 36q14 6 29 0', C, 2.600) + k('M17 36C-2 47 6 52 30 42S66 12 47 20', '', 6.400) + l('M17 36C-2 47 6 52 30 42S66 12 47 20', Y, 3) + star(12, 10, 5) + star(54, 50, 4),
      k('M32 36L18 60M32 36l14 24M32 36v24', '', 3.400) + k('M8 30L46 8l7 12-38 20z', C) + k('M44 5l8-3 9 16-7 5z', Y) + k('M7 28l-4 3 5 8 5-2z', P) + o(32, 34, 4.600, W),
      k('M24 42L12 56l3-20zM40 42l12 14-3-20z', P) + k('M32 2q14 12 11 40H21Q18 14 32 2z', W) + o(32, 22, 6, C) + k('M26 44h12l-6 17z', O)],
    [ /* New Year: lanterns, clock, fireworks */
      k('M32 2v8', '', 3) + k('M10 26q0-15 22-15t22 15-22 16S10 41 10 26z', P) + l('M24 12q-9 14 0 29M40 12q9 14 0 29M32 11v31', Y, 2) + k('M24 8h16v5H24zM24 40h16v5H24z', Y) + l('M27 47v13M32 47v15M37 47v13', Y, 2.600),
      k('M16 60V20h32v40z', V) + k('M11 21L32 2l21 19z', P) + o(32, 32, 10, W) + l('M32 26v6l4 3', I, 2.600) + k('M27 60V48h10v12z', Y),
      l('M32 60Q30 44 32 30', W, 2.200) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4 + .2, c = Math.cos(a), s = Math.sin(a); return l(`M${(32 + c * 8).toFixed(1)} ${(24 + s * 8).toFixed(1)}L${(32 + c * 18).toFixed(1)} ${(24 + s * 18).toFixed(1)}`, [Y, P, C, W][i % 4], 3.400) + `<circle cx="${(32 + c * 22.500).toFixed(1)}" cy="${(24 + s * 22.500).toFixed(1)}" r="1.900" fill="${[Y, P, C, W][i % 4]}"/>`; }).join('') + star(32, 24, 5)]];
  DN.App.placeArt = i => (SET[i] || SET[i % SET.length]).map((d, n) => `<svg viewBox="0 0 64 64" aria-hidden="true">${i === 6 && !n || i === 7 && n === 2 ? '' : sh}${d}</svg>`);
})();
