// ===== 沉岛 Moontide · artwork: every piece is drawn here in SVG, in hex units (a hex is 20 wide, 17.3 tall, centred on 0,0) =====
// The island is drawn as low blocks seen a little from the south: a tile's top face sits EH[elevation] above its base, with the
// three front walls showing below it. Tiles are painted back to front, so a nearer tile covers the walls of the one behind it.
(function (G) {
  'use strict';
  // the four players' colours, by seat (a: light, b: deep, d: the side of the token, ink: what's written on it)
  const PC = [
    { a: '#ff9c86', b: '#e5492f', d: '#9c2a17', ink: '#3a120a', name: 'coral' },
    { a: '#ffe69a', b: '#f2a91c', d: '#a56d08', ink: '#3b2604', name: 'gold' },
    { a: '#d9c9ff', b: '#8a63f0', d: '#5234ad', ink: '#20124a', name: 'lilac' },
    { a: '#ffffff', b: '#cfd8de', d: '#7f8c96', ink: '#1d2a33', name: 'snow' },
  ];
  // how high each kind of tile stands: beach, palm grove, hill
  const EH = [1.2, 2.6, 4];
  const LAMP_Y = -12.8;
  const f = n => +n.toFixed(2);
  const hexPts = (s, x = 0, y = 0) => { let p = ''; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; p += f(x + s * Math.cos(a)) + ',' + f(y + s * Math.sin(a)) + ' '; } return p.trim(); };
  const rng = seed => { let r = ((seed * 9301 + 49297) % 233280 + 233280) % 233280; return () => { r = (r * 9301 + 49297) % 233280; return r / 233280; }; };

  // ---------- shared gradients, patterns and filters ----------
  function defs() {
    const pc = PC.map((c, i) => `<radialGradient id="pc${i}" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></radialGradient>`).join('');
    return `<defs>${pc}
<radialGradient id="gPearl" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fbf1dc"/><stop offset="1" stop-color="#d9c7a2"/></radialGradient>
<radialGradient id="gSea" cx="56%" cy="40%" r="72%"><stop offset="0" stop-color="#1f7586"/><stop offset=".42" stop-color="#125567"/><stop offset=".8" stop-color="#0a3a4b"/><stop offset="1" stop-color="#062a39"/></radialGradient>
<linearGradient id="gSeaDeep" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#062634" stop-opacity="0"/><stop offset="1" stop-color="#031721" stop-opacity=".55"/></linearGradient>
<radialGradient id="gMoonGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3cf" stop-opacity=".22"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>
<radialGradient id="gShoal" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#58d0c6" stop-opacity=".34"/><stop offset=".7" stop-color="#3fb3b0" stop-opacity=".2"/><stop offset="1" stop-color="#3fb3b0" stop-opacity=".1"/></radialGradient>
<linearGradient id="gSand" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fbeec6"/><stop offset=".55" stop-color="#f0dba6"/><stop offset="1" stop-color="#dfc488"/></linearGradient>
<linearGradient id="gGrass" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#7fcb78"/><stop offset=".55" stop-color="#57a965"/><stop offset="1" stop-color="#3d8a55"/></linearGradient>
<linearGradient id="gHill" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#b9c2ab"/><stop offset=".55" stop-color="#96a28b"/><stop offset="1" stop-color="#76846f"/></linearGradient>
<linearGradient id="gPeakL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d9887"/><stop offset="1" stop-color="#586356"/></linearGradient>
<linearGradient id="gPeakR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe6d6"/><stop offset="1" stop-color="#a4b09b"/></linearGradient>
<linearGradient id="gReef" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#37aaa6"/><stop offset="1" stop-color="#1c7a7d"/></linearGradient>
<linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d79a58"/><stop offset=".5" stop-color="#a86934"/><stop offset="1" stop-color="#6e3f1b"/></linearGradient>
<linearGradient id="gWoodIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2a11"/><stop offset="1" stop-color="#6b4020"/></linearGradient>
<linearGradient id="gFin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d8696"/><stop offset=".6" stop-color="#40545f"/><stop offset="1" stop-color="#263540"/></linearGradient>
<radialGradient id="gOct" cx="40%" cy="28%" r="80%"><stop offset="0" stop-color="#ffb0e4"/><stop offset=".5" stop-color="#d45cb6"/><stop offset="1" stop-color="#84307c"/></radialGradient>
<radialGradient id="gCrab" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#ffab6e"/><stop offset=".55" stop-color="#ea5a30"/><stop offset="1" stop-color="#a5301a"/></radialGradient>
<linearGradient id="gTower" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#e6eaee"/><stop offset="1" stop-color="#b3bfc9"/></linearGradient>
<linearGradient id="gBand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6604f"/><stop offset=".65" stop-color="#d03a2c"/><stop offset="1" stop-color="#982118"/></linearGradient>
<radialGradient id="gLamp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff9de" stop-opacity=".98"/><stop offset=".3" stop-color="#ffd76a" stop-opacity=".6"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>
<radialGradient id="gHaven" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a6" stop-opacity=".3"/><stop offset=".55" stop-color="#ffd76a" stop-opacity=".1"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>
<linearGradient id="gBeam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2b8" stop-opacity=".42"/><stop offset="1" stop-color="#fff2b8" stop-opacity="0"/></linearGradient>
<radialGradient id="gRock" cx="38%" cy="26%" r="85%"><stop offset="0" stop-color="#9a9d92"/><stop offset="1" stop-color="#4b4f49"/></radialGradient>
<radialGradient id="gBack" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#2f5a86"/><stop offset="1" stop-color="#12233f"/></radialGradient>
<radialGradient id="gDolphin" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#c4def0"/><stop offset="1" stop-color="#5e8aa6"/></radialGradient>
<pattern id="pWave" width="24" height="15" patternUnits="userSpaceOnUse"><path d="M1 5 Q4 3.4 7 5 T13 5" fill="none" stroke="#bfe9ef" stroke-opacity=".075" stroke-width=".55" stroke-linecap="round"/><path d="M13 12 Q16 10.4 19 12 T25 12" fill="none" stroke="#bfe9ef" stroke-opacity=".055" stroke-width=".5" stroke-linecap="round"/></pattern>
<pattern id="pSand" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.5" r=".28" fill="#b8975d" fill-opacity=".32"/><circle cx="4.1" cy="4.2" r=".22" fill="#fffbe8" fill-opacity=".6"/><circle cx="4.6" cy="1" r=".16" fill="#b8975d" fill-opacity=".22"/></pattern>
<pattern id="pGrass" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M1 2.2 l.35 -.9 M1.5 2.2 l.1 -.7 M3.6 4.4 l.35 -.9 M4.1 4.4 l.1 -.7" stroke="#2f7d47" stroke-opacity=".4" stroke-width=".22" stroke-linecap="round" fill="none"/></pattern>
<pattern id="pStone" width="7" height="6" patternUnits="userSpaceOnUse"><path d="M.6 1.6 l1.4 -.5 M4.2 3.9 l1.5 .4 M2.6 5.1 l.9 -.3" stroke="#55604f" stroke-opacity=".3" stroke-width=".25" stroke-linecap="round" fill="none"/></pattern>
<filter id="fSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
</defs>`;
  }

  // ---------- islanders ----------
  // a thick glossy token in the player's colour. Your own carry a pearl with their number; everyone else's a little figure.
  function token(seat, num, r) {
    r = r || 3.1;
    const c = PC[seat] || PC[3];
    const mid = num
      ? `<circle r="${f(r * 0.66)}" fill="url(#gPearl)" stroke="${c.d}" stroke-opacity=".55" stroke-width="${f(r * 0.07)}"/>` +
        `<text y="${f(r * 0.37)}" font-size="${f(r * 1.08)}" font-weight="800" text-anchor="middle" fill="#2a1e12" font-family="Manrope,system-ui,sans-serif">${num}</text>`
      : `<g fill="${c.ink}" fill-opacity=".52"><circle cy="${f(-r * 0.28)}" r="${f(r * 0.27)}"/><path d="M${f(-r * 0.5)} ${f(r * 0.5)}a${f(r * 0.5)} ${f(r * 0.44)} 0 0 1 ${f(r)} 0z"/></g>`;
    return `<circle cy="${f(r * 0.3)}" r="${r}" fill="${c.d}" stroke="rgba(8,12,18,.8)" stroke-width="${f(r * 0.13)}"/>` +
      `<circle r="${r}" fill="url(#pc${seat})" stroke="rgba(8,12,18,.85)" stroke-width="${f(r * 0.13)}"/>` +
      `<circle r="${f(r * 0.82)}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="${f(r * 0.09)}"/>` + mid +
      `<path d="M${f(-r * 0.7)} ${f(-r * 0.36)} A${f(r * 0.8)} ${f(r * 0.8)} 0 0 1 ${f(-r * 0.1)} ${f(-r * 0.79)}" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="${f(r * 0.16)}" stroke-linecap="round"/>`;
  }
  // an islander on land or in a boat: the token on a soft shadow
  const islander = (seat, num) => `<ellipse class="shd" cy="2.9" rx="3" ry="1.05" fill="#000" fill-opacity=".3"/>${token(seat, num)}`;
  // a swimmer: half under water, with rings spreading round it
  function swimmer(seat, num) {
    return `<ellipse class="rip" rx="4.6" ry="1.9" cy="1.3" fill="none" stroke="#d9f6fb" stroke-opacity=".55" stroke-width=".3"/>` +
      `<ellipse rx="4.3" ry="1.7" cy="1.25" fill="#9fe3ef" fill-opacity=".16" stroke="#d9f6fb" stroke-opacity=".7" stroke-width=".38"/>` +
      `<g class="bob">${token(seat, num, 2.8)}</g>` +
      `<path d="M-3.5 1.5 Q-1.75 .7 0 1.5 T3.5 1.5 L3.5 3.9 L-3.5 3.9Z" fill="#0f4b5c" fill-opacity=".7"/>` +
      `<path d="M-3.7 1.5 Q-1.85 .6 0 1.5 T3.7 1.5" fill="none" stroke="#e6fbff" stroke-opacity=".9" stroke-width=".42" stroke-linecap="round"/>`;
  }

  // ---------- boats ----------
  // a wooden sampan seen from above, bow to the right (the board turns it to face where it last went); seats at x = -4.1, 0, 4.1
  const SEATS = [-4.1, 0, 4.1];
  function boat() {
    const oar = s => `<g class="oar o${s > 0 ? 'r' : 'l'}"><path d="M.4 ${s * 3.4} L-2.4 ${s * 7.1}" stroke="#8a5a2e" stroke-width=".55" stroke-linecap="round"/><ellipse cx="-2.75" cy="${s * 7.5}" rx=".75" ry="1.25" transform="rotate(${s * 35} -2.75 ${s * 7.5})" fill="#c98a4b" stroke="#5b3415" stroke-width=".2"/></g>`;
    return `<ellipse cy="1.9" rx="9.6" ry="4" fill="#03141c" fill-opacity=".4"/>` +
      `<g class="wake" fill="none" stroke="#e6fbff" stroke-linecap="round"><path d="M-9 -.9 Q-11.2 -1.9 -13.4 -1.2" stroke-opacity=".5" stroke-width=".45"/><path d="M-9 1.1 Q-11.2 2.1 -13.4 1.4" stroke-opacity=".5" stroke-width=".45"/><path d="M-9.6 .1 H-12.4" stroke-opacity=".3" stroke-width=".35"/></g>` +
      oar(-1) + oar(1) +
      `<path d="M-8.6 0 C-8.3 -3.5 -3.2 -4.5 2.2 -4.2 C5.6 -4 7.9 -2.1 9.3 0 C7.9 2.1 5.6 4 2.2 4.2 C-3.2 4.5 -8.3 3.5 -8.6 0Z" fill="url(#gWood)" stroke="#3b220e" stroke-width=".55" stroke-linejoin="round"/>` +
      `<path d="M-7.2 0 C-7 -2.5 -2.8 -3.2 2 -3 C4.7 -2.9 6.4 -1.6 7.5 0 C6.4 1.6 4.7 2.9 2 3 C-2.8 3.2 -7 2.5 -7.2 0Z" fill="url(#gWoodIn)"/>` +
      `<path d="M-6.6 -.9 H6.2 M-6.6 .9 H6.2" stroke="#2c180a" stroke-opacity=".5" stroke-width=".22"/>` +
      `<path d="M-7.6 -1.6 C-6.4 -3.4 -2.6 -3.9 2.2 -3.7 C4.8 -3.6 6.8 -2.5 8.2 -.8" fill="none" stroke="#ffd9a3" stroke-opacity=".5" stroke-width=".35" stroke-linecap="round"/>` +
      SEATS.map(x => `<rect x="${x - 0.55}" y="-3" width="1.1" height="6" rx=".35" fill="#cf9558" stroke="#7a4a22" stroke-width=".2"/>`).join('') +
      `<path d="M9.3 0 L7.7 -1 L7.7 1Z" fill="#f2cf9c" fill-opacity=".7"/>`;
  }

  // ---------- creatures ----------
  function shark() {
    return `<path d="M-7.9 1.7 C-5 -.3 2.6 -.5 5.5 1.2 C6.7 .2 7.8 -.8 8.7 -1.2 C8.3 .3 8.2 1.4 8.7 3.1 C7.6 2.6 6.5 2.2 5.5 2.1 C2.6 3.6 -5 3.6 -7.9 1.7Z" fill="#031a23" fill-opacity=".58"/>` +
      `<g class="finw"><path d="M-3.6 1.8 C-2.4 -.4 -.3 -3.8 2.7 -6.6 C2 -3.6 2.1 -1.3 3.8 1.8Z" fill="url(#gFin)" stroke="#0c141a" stroke-width=".42" stroke-linejoin="round"/>` +
      `<path d="M-1.9 .3 C-.9 -1.6 .6 -3.5 2 -5" fill="none" stroke="#b4c9d6" stroke-opacity=".65" stroke-width=".36" stroke-linecap="round"/>` +
      `<path d="M1.4 -2.2 L2.6 -1.5 M1.1 -.9 L2.6 -.2" stroke="#1b2a33" stroke-opacity=".5" stroke-width=".25" stroke-linecap="round"/></g>` +
      `<path d="M-5.6 1.9 Q-3.7 .9 -1.9 1.9 T1.9 1.9 T5.6 1.9" fill="none" stroke="#e6fbff" stroke-opacity=".85" stroke-width=".46" stroke-linecap="round"/>` +
      `<path d="M-4 3.2 Q-2.6 2.6 -1.2 3.2 M1.4 3.2 Q2.8 2.6 4.2 3.2" fill="none" stroke="#e6fbff" stroke-opacity=".4" stroke-width=".34" stroke-linecap="round"/>`;
  }
  function octopus() {
    const arms = [[-6.2, 2.2, -7.8, -.8], [-4.4, 4.4, -6.8, 5.6], [-1.4, 5.4, -2.7, 7.6], [1.6, 5.4, 2.9, 7.6], [4.6, 4.4, 7, 5.4], [6.2, 2, 7.8, -1]];
    const arm = ([x1, y1, x2, y2], k) => `<g class="arm a${k % 2}"><path d="M${f(x1 * 0.32)} ${f(y1 * 0.2)} Q${x1} ${y1} ${x2} ${y2}" fill="none" stroke="#8f3a80" stroke-width="1.75" stroke-linecap="round"/>` +
      `<path d="M${f(x1 * 0.32)} ${f(y1 * 0.2)} Q${x1} ${y1} ${x2} ${y2}" fill="none" stroke="#c552a8" stroke-width="1.05" stroke-linecap="round"/>` +
      `<circle cx="${f(x1 * 0.72)}" cy="${f(y1 * 0.62)}" r=".3" fill="#ffd3ee" fill-opacity=".85"/><circle cx="${f((x1 + x2) / 2 * 0.98)}" cy="${f((y1 + y2) / 2 * 0.98)}" r=".24" fill="#ffd3ee" fill-opacity=".7"/></g>`;
    return `<ellipse cy="2.9" rx="7.6" ry="3.6" fill="#05202a" fill-opacity=".36"/>` +
      `<ellipse class="rip" cy="2.6" rx="7" ry="3" fill="none" stroke="#e6fbff" stroke-opacity=".3" stroke-width=".3"/>` +
      arms.map(arm).join('') +
      `<path d="M-3.7 1.6 C-4.2 -2.8 -2.5 -5.3 0 -5.3 C2.5 -5.3 4.2 -2.8 3.7 1.6 C2.4 2.5 -2.4 2.5 -3.7 1.6Z" fill="url(#gOct)" stroke="#5c1f57" stroke-width=".45"/>` +
      `<ellipse cx="-1.3" cy="-.6" rx="1" ry="1.15" fill="#fff"/><ellipse cx="1.3" cy="-.6" rx="1" ry="1.15" fill="#fff"/>` +
      `<circle cx="-1.1" cy="-.4" r=".52" fill="#26102a"/><circle cx="1.5" cy="-.4" r=".52" fill="#26102a"/>` +
      `<circle cx="-1.28" cy="-.62" r=".17" fill="#fff"/><circle cx="1.32" cy="-.62" r=".17" fill="#fff"/>` +
      `<ellipse cx="-1.2" cy="-3.6" rx="1.2" ry=".6" fill="#fff" fill-opacity=".42"/>` +
      `<circle cx="-2.6" cy="-2.2" r=".28" fill="#ffd3ee" fill-opacity=".6"/><circle cx="2.3" cy="-3" r=".22" fill="#ffd3ee" fill-opacity=".5"/>`;
  }
  function crab() {
    const legs = [-1, 1].map(sx => [0, 1, 2].map(k => `<path d="M${sx * 2.6} ${f(-0.6 + k * 1.2)} q${sx * 2} ${f(-0.6 + k * 0.5)} ${sx * 3.2} ${f(0.8 + k * 0.7)}" fill="none" stroke="#b5391f" stroke-width=".78" stroke-linecap="round"/>`).join('')).join('');
    const claw = sx => `<g class="claw k${sx > 0 ? 'r' : 'l'}"><path d="M${sx * 2.2} -1.8 Q${sx * 3.4} -3.8 ${sx * 3.6} -4.8" fill="none" stroke="#c4421f" stroke-width="1.05" stroke-linecap="round"/>` +
      `<path d="M${sx * 3.6} -4.6 C${sx * 5.6} -4.8 ${sx * 6.2} -7.2 ${sx * 4.6} -8 C${sx * 4.8} -6.8 ${sx * 4.2} -6.2 ${sx * 3.4} -6.4 C${sx * 2.6} -6.8 ${sx * 2.6} -5 ${sx * 3.6} -4.6Z" fill="url(#gCrab)" stroke="#7a2311" stroke-width=".36"/>` +
      `<path d="M${sx * 3.2} -5.4 Q${sx * 3.9} -5.2 ${sx * 4.5} -5.6" fill="none" stroke="#ffd0b0" stroke-opacity=".6" stroke-width=".28" stroke-linecap="round"/></g>`;
    return `<ellipse cy="2.7" rx="6.2" ry="2" fill="#000" fill-opacity=".3"/>` + legs + claw(-1) + claw(1) +
      `<ellipse rx="3.9" ry="3" fill="url(#gCrab)" stroke="#7a2311" stroke-width=".45"/>` +
      `<path d="M-2.5 -.7 Q0 -1.9 2.5 -.7" fill="none" stroke="#ffd0b0" stroke-opacity=".6" stroke-width=".42" stroke-linecap="round"/>` +
      `<path d="M-1.4 1.2 Q0 1.9 1.4 1.2" fill="none" stroke="#7a2311" stroke-opacity=".55" stroke-width=".3" stroke-linecap="round"/>` +
      `<path d="M-1.1 -2.7 V-3.9 M1.1 -2.7 V-3.9" stroke="#7a2311" stroke-width=".48"/>` +
      `<circle cx="-1.1" cy="-4.1" r=".8" fill="#fff"/><circle cx="1.1" cy="-4.1" r=".8" fill="#fff"/><circle cx="-1" cy="-4.1" r=".4" fill="#20100a"/><circle cx="1.2" cy="-4.1" r=".4" fill="#20100a"/>`;
  }
  function dolphin() {
    return `<path d="M-6 2.6 C-4.6 -2.6 1.2 -5 5.6 -2.4 C6.6 -2.8 7.4 -3.4 7.8 -4.2 C7.8 -3 7.4 -2 6.6 -1.4 C7 -.4 6.8 .6 6.2 1.2 C5.6 .2 4.8 -.4 3.8 -.6 C1.6 -1.6 -1.8 -.4 -3.6 2.8Z" fill="url(#gDolphin)" stroke="#2a4a5e" stroke-width=".4" stroke-linejoin="round"/>` +
      `<path d="M-3.4 1.6 C-1.6 -.8 1.4 -1.6 3.6 -.9" fill="none" stroke="#eaf6ff" stroke-opacity=".55" stroke-width=".4" stroke-linecap="round"/>` +
      `<path d="M-.4 -2.6 L1 -5 L1.8 -2.9Z" fill="#6f98b2" stroke="#2a4a5e" stroke-width=".3" stroke-linejoin="round"/><circle cx="4.4" cy="-1.9" r=".38" fill="#14222c"/>` +
      `<path d="M-7.4 3 Q-5.6 2 -3.8 3 T-.2 3" fill="none" stroke="#e6fbff" stroke-opacity=".85" stroke-width=".42" stroke-linecap="round"/>`;
  }

  // ---------- terrain ----------
  function palm(x, y, s, rot) {
    s = s || 1;
    const fr = [[-3.6, -.2], [-2.5, -2.7], [0, -3.6], [2.5, -2.7], [3.6, -.2]];
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})${rot ? ` rotate(${f(rot)})` : ''}">` +
      `<ellipse cx=".6" cy="2" rx="2.8" ry=".85" fill="#0d2f1d" fill-opacity=".42"/>` +
      `<path d="M.1 1.9 C.35 .4 .1 -1.1 -.4 -2.4" fill="none" stroke="#5f4124" stroke-width="1" stroke-linecap="round"/>` +
      `<path d="M.1 1.9 C.35 .4 .1 -1.1 -.4 -2.4" fill="none" stroke="#9a7044" stroke-width=".5" stroke-linecap="round"/>` +
      fr.map(([dx, dy]) => `<path d="M-.4 -2.4 Q${f(dx * 0.6)} ${f(dy * 0.9 - 2.6)} ${f(dx - 0.4)} ${f(dy - 1.4)}" fill="none" stroke="#256b38" stroke-width="1.2" stroke-linecap="round"/>`).join('') +
      fr.map(([dx, dy]) => `<path d="M-.4 -2.4 Q${f(dx * 0.6)} ${f(dy * 0.9 - 2.75)} ${f(dx - 0.4)} ${f(dy - 1.55)}" fill="none" stroke="#9be08c" stroke-opacity=".7" stroke-width=".4" stroke-linecap="round"/>`).join('') +
      `<circle cx="-.65" cy="-2.15" r=".46" fill="#5b3a1c"/><circle cx="-.1" cy="-2.05" r=".43" fill="#70482a"/></g>`;
  }
  // a little peak for the hills: a dark flank, a moonlit flank, a pale cap
  function peak(x, y, s) {
    s = s || 1;
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})">` +
      `<ellipse cx=".6" cy="2.3" rx="5.6" ry="1.4" fill="#1e2a20" fill-opacity=".38"/>` +
      `<path d="M-5.4 2.3 L-2.9 -1.9 L-1.6 -.9 L.7 -5.4 L.2 2.3Z" fill="url(#gPeakL)" stroke="#39423a" stroke-width=".35" stroke-linejoin="round"/>` +
      `<path d="M.7 -5.4 L3.3 -.9 L4.1 -1.5 L5.8 2.3 L.2 2.3Z" fill="url(#gPeakR)" stroke="#39423a" stroke-width=".35" stroke-linejoin="round"/>` +
      `<path d="M.7 -5.4 L-.6 -2.9 L.5 -3.4 L1.2 -2.5 L2 -3.2Z" fill="#fbfdf6" fill-opacity=".92"/>` +
      `<path d="M-2.9 -1.9 L-3.3 .2 M3.3 -.9 L2.7 1" stroke="#39423a" stroke-opacity=".45" stroke-width=".28" stroke-linecap="round"/></g>`;
  }
  function rock(x, y, s) {
    s = s || 1;
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})">` +
      `<ellipse cy="1.5" rx="4.2" ry="1.1" fill="#232a22" fill-opacity=".4"/>` +
      `<path d="M-4 1.5 L-2.2 -1.8 L-.8 -1 L.8 -4 L3 -.6 L4.2 1.5Z" fill="url(#gRock)" stroke="#3a3d38" stroke-width=".35" stroke-linejoin="round"/>` +
      `<path d="M.8 -4 L.2 -1.2 L-.8 -1 M.8 -4 L1.6 -1.6" fill="none" stroke="#c9ccbf" stroke-opacity=".55" stroke-width=".3"/>` +
      `<path d="M.8 -4 L1.6 -2.4 L.9 -2.2Z" fill="#f2f4ee" fill-opacity=".7"/></g>`;
  }
  const boulder = (x, y, r) => `<ellipse cx="${f(x + r * 0.2)}" cy="${f(y + r * 0.55)}" rx="${f(r * 1.15)}" ry="${f(r * 0.4)}" fill="#1e2a20" fill-opacity=".3"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r * 0.78)}" fill="url(#gRock)" stroke="#3a3d38" stroke-width=".25"/>`;
  function shell(x, y) { return `<path transform="translate(${f(x)} ${f(y)})" d="M-.75 .45 Q0 -1.05 .75 .45Z M0 .45 V-.5 M-.38 .45 L-.2 -.3 M.38 .45 L.2 -.3" fill="#fff6ea" fill-opacity=".9" stroke="#c9a47a" stroke-width=".16" stroke-linejoin="round"/>`; }
  function starfish(x, y, rot) {
    let d = '';
    for (let k = 0; k < 10; k++) { const a = Math.PI / 5 * k - Math.PI / 2, r = k % 2 ? 0.55 : 1.35; d += (k ? 'L' : 'M') + f(r * Math.cos(a)) + ' ' + f(r * Math.sin(a)); }
    return `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})" d="${d}Z" fill="#ff9a76" stroke="#c9603f" stroke-width=".18" stroke-linejoin="round"/>`;
  }
  function coral(x, y, c) { return `<path transform="translate(${f(x)} ${f(y)})" d="M0 1.4 V-.2 M0 .4 L-1 -.8 M0 -.2 L.9 -1.3 M-1 -.8 V-1.6 M.9 -1.3 L1.4 -2" fill="none" stroke="${c}" stroke-width=".6" stroke-linecap="round"/>`; }

  // the walls of a land tile, and its colours
  const WALL = [
    { l: '#a98850', m: '#bf9d62', r: '#d3b377', line: '#8a6d3d', edge: '#c4a56a', lip: '#fff8dc' },
    { l: '#4a371f', m: '#5f4829', r: '#765b36', line: '#35250f', edge: '#2f6f42', lip: '#b6f0a3' },
    { l: '#434b43', m: '#555e54', r: '#6b7568', line: '#2c332c', edge: '#59654f', lip: '#eef3e4' },
  ];
  const TOPR = 10.2, WX = TOPR / 2, WY = f(TOPR * Math.sqrt(3) / 2);
  // a land tile, its base centred on 0,0: the walls, then the top face lifted by its height, with a few things on it placed by a
  // seed so the same tile always looks the same. `flat` draws just the top (for small pictures)
  function tile(el, seed, flat) {
    const rnd = rng(seed), h = flat ? 0 : EH[el], W = WALL[el];
    const fill = el === 2 ? 'url(#gHill)' : el === 1 ? 'url(#gGrass)' : 'url(#gSand)';
    let wall = '';
    if (h) {
      wall = `<g class="wall"><path d="M${-TOPR} ${-h} L${-WX} ${f(WY - h)} L${-WX} ${WY} L${-TOPR} 0Z" fill="${W.l}"/>` +
        `<path d="M${-WX} ${f(WY - h)} L${WX} ${f(WY - h)} L${WX} ${WY} L${-WX} ${WY}Z" fill="${W.m}"/>` +
        `<path d="M${WX} ${f(WY - h)} L${TOPR} ${-h} L${TOPR} 0 L${WX} ${WY}Z" fill="${W.r}"/>`;
      if (h > 2) {
        const yy = f(h * 0.52);
        wall += `<path d="M${-TOPR} ${f(-h + yy)} L${-WX} ${f(WY - h + yy)} L${WX} ${f(WY - h + yy)} L${TOPR} ${f(-h + yy)}" fill="none" stroke="${W.line}" stroke-opacity=".5" stroke-width=".28" stroke-linejoin="round"/>`;
        if (el === 2) wall += `<path d="M-2.2 ${f(WY - h + 0.5)} L-1.6 ${f(WY - 0.4)} M2.8 ${f(WY - h + yy)} L3.3 ${f(WY - 0.3)} M-7.4 ${f(WY * 0.48 - h + 0.6)} L-7 ${f(WY * 0.52 - 0.4)}" stroke="${W.line}" stroke-opacity=".45" stroke-width=".25" stroke-linecap="round"/>`;
      }
      wall += `<path d="M${-TOPR} 0 L${-WX} ${WY} L${WX} ${WY} L${TOPR} 0" fill="none" stroke="#eafcff" stroke-opacity=".5" stroke-width=".45" stroke-linejoin="round"/>` +
        `<path d="M${-TOPR} ${-h} V0 M${-WX} ${f(WY - h)} V${WY} M${WX} ${f(WY - h)} V${WY} M${TOPR} ${-h} V0" stroke="${W.line}" stroke-opacity=".55" stroke-width=".3"/></g>`;
    }
    let t = `<polygon points="${hexPts(TOPR)}" fill="${fill}" stroke="${W.edge}" stroke-width=".42" stroke-linejoin="round"/>`;
    if (el === 0) {
      t += `<polygon points="${hexPts(TOPR)}" fill="url(#pSand)"/>`;
      t += `<ellipse cx="${f(-1.5 + rnd() * 3)}" cy="${f(-1.5 + rnd() * 2)}" rx="5.6" ry="3.8" fill="#fffbe8" fill-opacity=".3"/>`;
      const dy = f(2.6 + rnd() * 2.4);
      t += `<path d="M-6.4 ${dy} Q-3.2 ${f(dy - 1.3)} 0 ${dy} T6.4 ${f(dy - 0.3)}" fill="none" stroke="#c9ab6c" stroke-opacity=".55" stroke-width=".3" stroke-linecap="round"/>`;
      t += `<path d="M-4.6 ${f(-dy - 0.6)} Q-2 ${f(-dy - 1.6)} .8 ${f(-dy - 0.5)}" fill="none" stroke="#c9ab6c" stroke-opacity=".4" stroke-width=".28" stroke-linecap="round"/>`;
      for (let k = 0; k < 2; k++) t += shell(-5.4 + rnd() * 10.8, -4.4 + rnd() * 8.8);
      const kind = rnd();
      if (kind < 0.34) t += palm(-2.2 + rnd() * 4.4, -1 + rnd() * 2, 0.74, -8 + rnd() * 16);
      else if (kind < 0.58) t += starfish(-4.6 + rnd() * 9.2, -4 + rnd() * 8, rnd() * 72);
      else if (kind < 0.76) t += boulder(-4.6 + rnd() * 9.2, -3.6 + rnd() * 7.2, 0.9 + rnd() * 0.5);
    } else if (el === 1) {
      t += `<polygon points="${hexPts(TOPR)}" fill="url(#pGrass)"/>`;
      t += `<ellipse cx="${f(-2.5 + rnd() * 5)}" cy="${f(-2 + rnd() * 3)}" rx="5.2" ry="3.6" fill="#a8e596" fill-opacity=".2"/>`;
      for (let k = 0; k < 3; k++) { const a = rnd() * 6.28, d = 5.4 + rnd() * 1.8; t += `<circle cx="${f(d * Math.cos(a))}" cy="${f(d * Math.sin(a) * 0.82)}" r="${f(1.3 + rnd() * 0.8)}" fill="#2f7d47" fill-opacity=".5"/>`; }
      t += palm(-3.7 + rnd() * 1.6, 0.4 + rnd() * 2.2, 0.94, -6 + rnd() * 12);
      t += palm(1.9 + rnd() * 2, -1.6 + rnd() * 2, 0.8, -6 + rnd() * 12);
      for (let k = 0; k < 3; k++) t += `<circle cx="${f(-6 + rnd() * 12)}" cy="${f(3 + rnd() * 3.6)}" r=".3" fill="${['#fff7c2', '#ffd0e0', '#ffffff'][k]}" fill-opacity=".9"/>`;
    } else {
      t += `<polygon points="${hexPts(TOPR)}" fill="url(#pStone)"/>`;
      t += `<ellipse cx="${f(-3.6 + rnd() * 2)}" cy="${f(3 + rnd() * 2)}" rx="3" ry="1.5" fill="#6fae6d" fill-opacity=".3"/><ellipse cx="${f(3.6 + rnd() * 2)}" cy="${f(-3.6 + rnd() * 1.4)}" rx="2.4" ry="1.2" fill="#6fae6d" fill-opacity=".24"/>`;
      t += peak(-0.6 + rnd() * 1.6, 0.6 + rnd() * 1.2, 1.02);
      t += boulder(-5 + rnd() * 1.6, 3.2 + rnd() * 1.8, 0.8) + boulder(4.4 + rnd() * 1.6, 2.6 + rnd() * 2.2, 0.62);
    }
    // the moon catches the far edges; the near edges are in shade
    t += `<path d="M${-WX} ${-WY} L${WX} ${-WY} L${TOPR} 0" fill="none" stroke="${W.lip}" stroke-opacity=".7" stroke-width=".42" stroke-linejoin="round" stroke-linecap="round"/>`;
    return wall + `<g class="top"${h ? ` transform="translate(0 ${-h})"` : ''}>${t}</g>`;
  }
  // the top face alone, with the sea washing over it (a tile as it goes under)
  const drowned = () => `<polygon points="${hexPts(TOPR)}" fill="#0f4b5c"/>`;
  function reef(seed) {
    const rnd = rng(seed * 7 + 3);
    let h = `<polygon points="${hexPts(9.5)}" fill="url(#gReef)" fill-opacity=".8" stroke="#8cebdc" stroke-opacity=".5" stroke-width=".4" stroke-dasharray="1.3 1.1" stroke-linejoin="round"/>`;
    h += `<ellipse cx="${f(-2.6 + rnd() * 1.4)}" cy="${f(1.2 + rnd())}" rx="4.6" ry="2.8" fill="#0d5a5e" fill-opacity=".5"/><ellipse cx="${f(3 + rnd())}" cy="${f(-2.4 + rnd())}" rx="3.4" ry="2.1" fill="#0d5a5e" fill-opacity=".45"/>`;
    h += boulder(-3 + rnd() * 1.4, 2 + rnd(), 1.15) + boulder(3.2 + rnd(), -1.8 + rnd(), 0.85);
    const cs = ['#ff8f8f', '#ffb36b', '#f7d36b', '#ff7fb0', '#ffa7d0'];
    for (let k = 0; k < 5; k++) h += coral(-5.6 + rnd() * 11.2, -3.8 + rnd() * 7.6, cs[k % 5]);
    h += `<path d="M-6.4 4.4 Q-4.6 3.5 -2.8 4.4 M2.2 -5 Q3.9 -5.8 5.6 -5" fill="none" stroke="#eafcff" stroke-opacity=".55" stroke-width=".36" stroke-linecap="round"/>`;
    return h;
  }

  // ---------- lighthouse (standing on its rock), drawn at the corner cell ----------
  function lighthouse() {
    return `<ellipse cy="3.6" rx="12.6" ry="6.4" fill="url(#gHaven)"/>` +
      `<ellipse cy="3.5" rx="9.9" ry="4.6" fill="none" stroke="#eafcff" stroke-opacity=".34" stroke-width=".5"/>` +
      `<ellipse cy="3.3" rx="9.6" ry="4.5" fill="#e6fbff" fill-opacity=".13"/>` +
      `<path d="M-8.6 3.4 C-8.4 -.2 -4.6 -2.2 -.8 -1.9 C1 -2.9 4.6 -2.2 6.2 -.6 C7.8 0 8.6 1.6 8.6 3.4 C5.2 5.7 -5.2 5.7 -8.6 3.4Z" fill="url(#gRock)" stroke="#2c302b" stroke-width=".45" stroke-linejoin="round"/>` +
      `<path d="M-6.2 1 C-3.2 -.7 2 -.9 5.6 .6 M-5 3.5 L-3.8 2.2 M4.2 3.6 L5.4 2.4" fill="none" stroke="#c6cbbe" stroke-opacity=".42" stroke-width=".38" stroke-linecap="round"/>` +
      `<path d="M-2.5 1.3 L-1.65 -10.4 L1.65 -10.4 L2.5 1.3Z" fill="url(#gTower)" stroke="#5d6871" stroke-width=".35" stroke-linejoin="round"/>` +
      `<path d="M-2.26 -1.9 L-2.05 -4.8 L2.05 -4.8 L2.26 -1.9Z M-1.9 -6.7 L-1.74 -9 L1.74 -9 L1.9 -6.7Z" fill="url(#gBand)"/>` +
      `<rect x="-.42" y="-6.2" width=".84" height="1.1" rx=".3" fill="#2e3b46"/>` +
      `<path d="M-.7 1.2 V-.5 A.7 .7 0 0 1 .7 -.5 V1.2Z" fill="#3a2a1e"/>` +
      `<rect x="-2.7" y="-11.5" width="5.4" height="1.2" rx=".35" fill="#2e3b46"/>` +
      `<path d="M-2.5 -11.5 V-12.6 M-1.25 -11.5 V-12.6 M1.25 -11.5 V-12.6 M2.5 -11.5 V-12.6 M-2.5 -12.6 H2.5" stroke="#2e3b46" stroke-width=".28" fill="none"/>` +
      `<rect x="-1.55" y="-14.1" width="3.1" height="2.6" rx=".4" fill="#ffefb4" stroke="#2e3b46" stroke-width=".35"/>` +
      `<path d="M0 -14.1 V-11.5" stroke="#2e3b46" stroke-opacity=".5" stroke-width=".25"/>` +
      `<path d="M-2.3 -14 L0 -16.4 L2.3 -14Z" fill="#d03a2c" stroke="#7d1e17" stroke-width=".3" stroke-linejoin="round"/>` +
      `<circle cy="-16.7" r=".42" fill="#ffd76a"/>`;
  }
  // the sweeping light of a lighthouse: two soft cones from the lamp
  const beam = len => `<path d="M0 0 L${len} ${f(-len * 0.19)} L${len} ${f(len * 0.19)}Z" fill="url(#gBeam)"/><path d="M0 0 L${len} ${f(-len * 0.19)} L${len} ${f(len * 0.19)}Z" fill="url(#gBeam)" opacity=".7" transform="scale(-1 1)"/>`;

  // ---------- tile undersides (they float up as a tile goes under), the die faces and small icons ----------
  function backIcon(k) {
    switch (k) {
      case 'boat': return `<g transform="scale(.62)">${boat()}</g>`;
      case 'shark': return `<g transform="scale(.72) translate(0 1.4)">${shark()}</g>`;
      case 'oct': return `<g transform="scale(.66) translate(0 -.4)">${octopus()}</g>`;
      case 'crab': return `<g transform="scale(.62) translate(0 1.6)">${crab()}</g>`;
      case 'reef': return `<g>${coral(-2.6, 1, '#ff8f8f')}${coral(0, -.4, '#ffb36b')}${coral(2.6, 1.2, '#ff7fb0')}<path d="M-5 2.6 H5" stroke="#7fe0d2" stroke-width=".5" stroke-linecap="round"/></g>`;
      case 'dolphin': return `<g transform="scale(.66)">${dolphin()}</g>`;
      case 'buoy': return buoy();
      case 'tail': return wind();
      case 'moon': return moon(4.6);
      default: return `<g fill="none" stroke="#bfe9ef" stroke-linecap="round"><ellipse rx="5" ry="2" stroke-opacity=".5" stroke-width=".5"/><ellipse rx="2.6" ry="1" stroke-opacity=".8" stroke-width=".5"/></g>`;
    }
  }
  // what was under a tile, on a round medal
  const TONE = { boat: '#9dffc6', dolphin: '#9dffc6', buoy: '#9dffc6', tail: '#9dffc6', shark: '#ff8a73', oct: '#ff8a73', reef: '#7fe0d2', none: '#d3ac63' };
  function medal(k) {
    const c = TONE[k] || TONE.none;
    return `<circle r="9.6" fill="${c}" fill-opacity=".16"/><circle r="8.3" fill="url(#gBack)" stroke="${c}" stroke-width=".7"/>` +
      `<circle r="6.9" fill="none" stroke="${c}" stroke-opacity=".4" stroke-width=".3" stroke-dasharray=".9 .9"/>` +
      `<path d="M-5.6 -4.4 A7.2 7.2 0 0 1 -1 -7" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".5" stroke-linecap="round"/>` +
      `<g transform="scale(.8)">${backIcon(k)}</g>`;
  }
  function buoy() {
    return `<circle r="4.2" fill="none" stroke="#fff" stroke-width="2.1"/>` +
      [0, 1, 2, 3].map(k => `<path d="M${f(4.2 * Math.cos(k * Math.PI / 2 + 0.35))} ${f(4.2 * Math.sin(k * Math.PI / 2 + 0.35))} A4.2 4.2 0 0 1 ${f(4.2 * Math.cos(k * Math.PI / 2 + 1.2))} ${f(4.2 * Math.sin(k * Math.PI / 2 + 1.2))}" fill="none" stroke="#e5452f" stroke-width="2.1"/>`).join('') +
      `<circle r="5.25" fill="none" stroke="#5b1a12" stroke-opacity=".5" stroke-width=".3"/><circle r="3.15" fill="none" stroke="#5b1a12" stroke-opacity=".5" stroke-width=".3"/>` +
      `<path d="M-3.9 -2.9 A5 5 0 0 1 -1.6 -4.6" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".5" stroke-linecap="round"/>`;
  }
  function wind() {
    return `<g fill="none" stroke="#e7f6ff" stroke-linecap="round" stroke-width=".9">` +
      `<path d="M-5.4 -2.2 H1.6 A1.8 1.8 0 1 0 -.2 -4"/><path d="M-5.8 .4 H4 A2.1 2.1 0 1 1 2 2.6"/><path d="M-4.6 3 H-.4"/></g>` +
      `<path d="M2.8 -5.4 L5.8 -1.4 L2.8 -.8Z" fill="#ffd76a" stroke="#8a5d10" stroke-width=".3" stroke-linejoin="round"/>`;
  }
  function moon(r) {
    r = r || 5;
    return `<circle r="${f(r * 1.5)}" fill="url(#gMoonGlow)"/>` +
      `<path d="M${f(r * 0.28)} ${f(-r)} A${r} ${r} 0 1 0 ${f(r * 0.98)} ${f(r * 0.32)} A${f(r * 0.8)} ${f(r * 0.8)} 0 1 1 ${f(r * 0.28)} ${f(-r)}Z" fill="#fde9b4" stroke="#c99a4a" stroke-width="${f(r * 0.05)}"/>` +
      `<circle cx="${f(-r * 0.35)}" cy="${f(r * 0.2)}" r="${f(r * 0.12)}" fill="#e8c983"/><circle cx="${f(-r * 0.05)}" cy="${f(r * 0.55)}" r="${f(r * 0.08)}" fill="#e8c983"/>`;
  }
  // a pearl, for the counters
  const pearl = r => `<circle r="${r}" fill="url(#gPearl)" stroke="#b9a37a" stroke-width="${f(r * 0.1)}"/><ellipse cx="${f(-r * 0.3)}" cy="${f(-r * 0.36)}" rx="${f(r * 0.34)}" ry="${f(r * 0.22)}" fill="#fff" fill-opacity=".95"/>`;
  // one face of the tide die, for the dock and the rules (a standalone svg)
  function dieFace(k, cls, tight) {
    const inner = k === 'shark' ? `<g transform="translate(0 2) scale(.95)">${shark()}</g>` : k === 'oct' ? `<g transform="scale(.82) translate(0 .4)">${octopus()}</g>` : k === 'crab' ? `<g transform="scale(.8) translate(0 2.4)">${crab()}</g>` : moon(5.4);
    return `<svg class="${cls || 'die'}" viewBox="${tight ? '-10.2 -10.2 20.4 20.4' : '-11 -11 22 22'}" aria-hidden="true"><rect x="-10" y="-10" width="20" height="20" rx="5" fill="#fbf6ea" stroke="#d5c7a6" stroke-width=".8"/><rect x="-10" y="-10" width="20" height="20" rx="5" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width=".5" transform="translate(.4 .4) scale(.96)"/><g transform="scale(.82)">${inner}</g></svg>`;
  }
  // a piece on its own (rules sheet, result sheet, notes)
  function piece(k, seat, num, cls) {
    const vb = { isl: '-4.2 -4 8.4 8.8', swim: '-5 -4 10 9', boat: '-12 -8.6 24 17.2', shark: '-9 -7.4 18 12', oct: '-9 -7 18 16', crab: '-8 -9 16 13', lh: '-13 -17.6 26 28', dolphin: '-8 -6 17 10', buoy: '-6 -6 12 12', tail: '-7 -6 14 12', reef: '-7 -4 14 8', moon: '-8 -8 16 16', none: '-6 -4 12 8', pearl: '-4 -4 8 8' }[k] || '-10 -10 20 20';
    const body = k === 'isl' ? token(seat, num) : k === 'swim' ? swimmer(seat, num) : k === 'boat' ? boat() : k === 'shark' ? shark() : k === 'oct' ? octopus() : k === 'crab' ? crab() : k === 'lh' ? lighthouse() : k === 'dolphin' ? dolphin() : k === 'pearl' ? pearl(3.4) : backIcon(k);
    return `<svg class="${cls || 'pc'}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
  }
  // terrain swatches for the rules: the tile as it stands on the board
  function swatch(el) { return `<svg class="sw" viewBox="-11 ${f(-10 - EH[el])} 22 ${f(20 + EH[el])}" aria-hidden="true">${tile(el, 3 + el)}</svg>`; }

  // the lobby picture (and the home page card): a corner of a moonlit board, with no words in it so it suits both languages
  function scene() {
    const S = 10, H = Math.sqrt(3) * S;
    const xy = (q, r) => ({ x: 1.5 * S * q, y: H * (r + q / 2) });
    const at = (q, r, body, cls, dy) => { const p = xy(q, r); return `<g transform="translate(${p.x.toFixed(2)} ${(p.y + (dy || 0)).toFixed(2)})"${cls ? ` class="${cls}"` : ''}>${body}</g>`; };
    let sea = '';
    for (let q = -6; q <= 6; q++) for (let r = -6; r <= 6; r++) {
      const p = xy(q, r);
      if (p.y < -40 || p.y > 46 || Math.abs(p.x) > 96) continue;
      const fade = Math.max(0, 1 - Math.hypot(p.x / 100, (p.y - 3) / 48));
      sea += `<polygon points="${hexPts(9.55, p.x, p.y)}" fill="none" stroke="#c8f0f4" stroke-opacity="${(0.13 * fade).toFixed(3)}" stroke-width=".45"/>`;
    }
    const land = [[-1, 0, 2], [0, 0, 1], [-2, 1, 1], [-1, 1, 0], [0, -1, 0], [-2, 0, 0], [1, -1, 0], [0, 1, 0], [-1, -1, 1], [-3, 1, 0]];
    land.sort((a, b) => xy(a[0], a[1]).y - xy(b[0], b[1]).y);
    const hOf = (q, r) => { const t = land.find(l => l[0] === q && l[1] === r); return t ? EH[t[2]] : 0; };
    let shallow = '', foam = '', tiles = '';
    for (const [q, r, el] of land) { const p = xy(q, r); shallow += `<polygon points="${hexPts(14.2, p.x, p.y)}"/>`; foam += `<polygon points="${hexPts(11.6, p.x, p.y)}"/>`; tiles += at(q, r, tile(el, q * 7 + r * 3 + 11)); }
    const lh = xy(4, -2);
    const light = `<g transform="translate(${lh.x} ${lh.y + 2 + LAMP_Y})"><g class="beam">${beam(34)}</g></g>`;
    const boatAt = xy(2, 0);
    const crew = [0, 2].map((s, k) => `<g transform="translate(${SEATS[k * 2]} -.6)"><g class="bob${k ? '2' : ''}">${islander(s, 0)}</g></g>`).join('');
    return `<svg class="scene" viewBox="-92 -46 184 96" aria-hidden="true">` +
      `<defs><radialGradient id="scSea" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#1b6676" stop-opacity=".55"/><stop offset="1" stop-color="#0b3343" stop-opacity="0"/></radialGradient></defs>` +
      `<ellipse cx="0" cy="2" rx="96" ry="40" fill="url(#scSea)"/>${sea}` +
      `<g transform="translate(-62 -31)">${moon(7)}</g>` +
      `<g fill="#3fb3b0" fill-opacity=".16">${shallow}</g><g class="surf" fill="#e9fbff" fill-opacity=".3">${foam}</g>${tiles}` +
      at(-1, 0, `<g transform="translate(0 ${-1 - hOf(-1, 0)})">${crab()}</g>`) +
      at(0, -1, `<g transform="translate(0 ${0.4 - hOf(0, -1)}) scale(1.2)">${islander(1, 0)}</g>`) +
      at(-2, 1, `<g transform="translate(2.4 ${1.6 - hOf(-2, 1)}) scale(1.1)">${islander(3, 0)}</g>`) +
      light + at(4, -2, lighthouse() + `<circle cx="0" cy="${LAMP_Y}" r="5.6" fill="url(#gLamp)"/>`, '', 2) +
      `<g transform="translate(${boatAt.x + 2} ${boatAt.y + 1.4}) rotate(-24)"><g class="row">${boat()}${crew}</g></g>` +
      at(2, 1, `<g class="bob">${swimmer(0, 0)}</g>`, '', 1) +
      at(1, 2, `<g class="fin"><g transform="translate(-4 2) scale(.95)">${shark()}</g></g>`) +
      at(-4, 2, `<g transform="scale(.9)">${octopus()}</g>`, '', 2) +
      `</svg>`;
  }

  G.MTArt = { PC, EH, LAMP_Y, TONE, defs, scene, token, islander, swimmer, boat, SEATS, shark, octopus, crab, dolphin, palm, peak, rock, tile, drowned, reef, lighthouse, beam, backIcon, medal, buoy, wind, moon, pearl, dieFace, piece, swatch, hexPts };
})(typeof window !== 'undefined' ? window : globalThis);
