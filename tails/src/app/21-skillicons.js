/* The signs of the seventeen skills, drawn as lines so that they stay sharp at every size. */
(function () {
  'use strict';
  const S = d => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`, F = 'fill="currentColor" stroke="none"', P = n => { let p = ''; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, r = i % 2 ? 12.5 : 20.5; p += (i ? 'L' : 'M') + (24 + r * Math.sin(a)).toFixed(1) + ' ' + (24 - r * Math.cos(a)).toFixed(1); } return p + 'Z'; };
  const hole = 'fill="var(--hole, #3a2618)" stroke="none"';
  /* the signs of what changes the speed, and the pictures of the surprises */
  TT.paceIcon = {
    gear: S('<path d="M6 40v-6M15 40V28M24 40V21M33 40V14M42 40V7" stroke-width="6"/>'), drift: S('<path d="M8 44c0-16 4-24 14-28 7-3 13-3 18-3M33 5l8 8-8 8"/><path d="M19 44c0-6 1-10 4-13M30 44c0-3 0-5 2-8" stroke-dasharray="1 6.500"/>'), hill: S('<path d="M3 39c8 0 10-22 19-22 8 0 9 14 23 22z" fill="currentColor"/><path d="M31 8l5 9M36 17l6-7" stroke-width="3"/>'),
    gate: S('<path d="M7 43V21a17 17 0 0 1 34 0v22" stroke-width="5"/><path d="M24 25l4-6M17 33a8 8 0 1 1 14 0"/>'), over: S('<path d="M7 40V12M1 18l6-7 6 7M24 40V8M17 15l7-8 7 8M41 40V12M35 18l6-7 6 7"/>'), last: S('<path d="M10 45V5h28v22H10"/><path d="M10 5h7v7h-7zM24 5h7v7h-7zM17 12h7v8h-7zM31 12h7v8h-7zM10 20h7v7h-7zM24 20h7v7h-7z" fill="currentColor" stroke="none"/>'),
  };
  TT.hapIcon = k => ({ wind: 'cloud', treats: 'snack_croc', strays: 'pumpkin', moon: 'spring', gifts: 'box', rush: 'chili', flip: 'rocket' })[k];
  TT.skillIcon = {
    wallow: S(`<path ${F} d="M24 14c4-1 5-6 9-5s1 6 4 8 8-1 8 4-6 4-6 8 3 6 0 9-7-1-10 0-4 6-8 5-2-6-6-7-8 2-9-2 5-5 5-8-6-5-4-9 7 0 10-2 3-4 7-1z"/><circle ${F} cx="7" cy="10" r="3.2"/><circle ${F} cx="42" cy="42" r="2.8"/><circle ${F} cx="17" cy="4.500" r="2"/><circle ${hole} cx="21" cy="24" r="2.6"/><circle ${hole} cx="29" cy="24" r="2.6"/>`),
    gale: S('<path d="M5 17h22a6 6 0 1 0-5.600-8M5 25h32a6.500 6.500 0 1 1-6 9M5 33h16a5 5 0 1 1-4.600 7"/>'),
    lane: S('<path d="M10 42l14-12 14 12M10 29.500l14-12 14 12M10 17L24 5l14 12"/>'),
    lives: S(`<path ${F} d="M8 6c4 1 8 4 10 7a24 24 0 0 1 12 0c2-3 6-6 10-7 2 6 2 12 1 16a17 17 0 1 1-34 0C6 18 6 12 8 6z"/><path d="M28.500 26.500a4.800 4.800 0 1 1 0-5c.8 6-1 10-4.500 13" stroke="var(--hole, #3a2618)"/>`),
    moon: S(`<path ${F} d="M27 4a16 16 0 1 0 17 22A14 14 0 0 1 27 4z"/><path d="M10 45h22M36 7l1.500 3.500L41 12l-3.500 1.500L36 17l-1.500-3.500L31 12l3.500-1.500z" stroke-width="2.600"/>`),
    fleece: S(`<path ${F} d="M24 4a7 7 0 0 1 6.500 4A7 7 0 0 1 40 14a7 7 0 0 1 3 10 7 7 0 0 1-4 10 7 7 0 0 1-9 6 7 7 0 0 1-12 0 7 7 0 0 1-9-6 7 7 0 0 1-4-10 7 7 0 0 1 3-10 7 7 0 0 1 9.500-6A7 7 0 0 1 24 4z"/><circle ${hole} cx="19.500" cy="23" r="2.500"/><circle ${hole} cx="28.500" cy="23" r="2.500"/><path d="M21.500 29c1.600 1.600 3.400 1.600 5 0" stroke="var(--hole, #3a2618)" stroke-width="2.400"/>`),
    steam: S(`<path d="M14 20c-4-4 4-7 0-13M24 20c-4-4 4-7 0-13M34 20c-4-4 4-7 0-13"/><path ${F} d="M5 26h38c0 9-5 17-13 17H18C10 43 5 35 5 26z"/>`),
    boo: S(`<path ${F} d="M9 24c-3-2-5-7-4-12 0-2 3-2 3 0l1 4 0-7c0-2 3-2 3 0l1 7 2-6c1-2 3-1 3 1l-1 8c0 4-2 6-5 7zM39 24c3-2 5-7 4-12 0-2-3-2-3 0l-1 4 0-7c0-2-3-2-3 0l-1 7-2-6c-1-2-3-1-3 1l1 8c0 4 2 6 5 7z"/><path d="M24 6v20" stroke-width="5"/><circle ${F} cx="24" cy="35" r="3.300"/><path d="M12 32c2 5 6 9 12 9s10-4 12-9" opacity="0"/>`),
    steal: S(`<path ${F} d="M22 21h21v20a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3z"/><path d="M20 21h25M32.500 21v22M32.500 20c-7 0-8-8-4-8 3 0 4 5 4 8zm0 0c7 0 8-8 4-8-3 0-4 5-4 8z" stroke-width="3"/><path d="M32.500 22v21" stroke="var(--hole, #3a2618)" stroke-width="3"/><path d="M15 10H4M13 20H3M15 30H6"/>`),
    glide: S(`<path ${F} d="M4 32C6 16 20 6 44 6c-1 5-4 8-8 10 2 0 3 0 4 1-2 5-6 7-10 8 1 0 2 1 2 2-4 5-10 6-15 6-4 0-8 2-11 6-2 2-3-3-2-7z"/>`),
    spikes: S(`<path ${F} d="${P(12)}"/><circle ${hole} cx="19.500" cy="23" r="2.300"/><circle ${hole} cx="28.500" cy="23" r="2.300"/><circle ${hole} cx="24" cy="28" r="2"/>`),
    rollup: S(`<circle ${F} cx="24" cy="25" r="12.500"/><circle ${F} cx="14" cy="14" r="4.500"/><circle ${F} cx="34" cy="14" r="4.500"/><ellipse ${hole} cx="19.500" cy="24" rx="2.800" ry="3.600" transform="rotate(20 19.500 24)"/><ellipse ${hole} cx="28.500" cy="24" rx="2.800" ry="3.600" transform="rotate(-20 28.500 24)"/><path d="M4 26a20 20 0 0 0 9 15M44 22A20 20 0 0 1 35 41M35 41l1-6M35 41l6 1M13 41l-1-6" stroke-width="3.200"/>`),
    surf: S(`<path ${F} d="M4 34C5 17 16 7 30 7c8 0 13 5 13 10 0 4-3 6-6 6-2-5-7-6-10-3-4 4-2 11 6 14z"/><path d="M4 42c4-4 7-4 10 0s6 4 10 0 6-4 10 0 6 4 10 0"/>`),
    icepath: S('<path d="M24 5v38M7.500 14.500l33 19M40.500 14.500l-33 19M24 12l-5-4.500M24 12l5-4.500M24 36l-5 4.500M24 36l5 4.500M13.500 18l-6.500 2M13.500 18l-1-6.500M34.500 30l6.500-2M34.500 30l1 6.500M34.500 18l6.500 2M34.500 18l1-6.500M13.500 30l-6.500-2M13.500 30l-1 6.500"/>'),
    leaps: S(`<path d="M4 38C6 24 14 24 16 38M16 38C19 18 29 18 31 38M31 38c1-12 5-17 11-19M36 16l7 2.500-2.500 7"/><circle ${F} cx="4" cy="42" r="2.500"/><circle ${F} cx="16" cy="42" r="2.500"/><circle ${F} cx="31" cy="42" r="2.500"/>`),
    chomp: S(`<path ${F} d="M4 21C5 12 12 7 20 7c3-4 9-3 10 1 6 1 11 4 15 8l-2.500 5-4-3-3 4.500-4.500-4.500-4 5-5-5-4 5.500-5-5.500c-3 0-6 1-9 3z"/><path ${F} d="M4 27c4 2 6 3 10 3l4.500-5 4.500 5 5-4.500 4 4.500 4.500-4 3 4 4-2.500 1 4C38 39 28 42 18 41 9 40 4 35 4 27z"/><circle ${hole} cx="25" cy="10.500" r="2.300"/>`),
    roar: S(`<path ${F} d="M5 12c2-4 7-5 9-1a18 18 0 0 1 9 0c2-4 7-3 9 1 1 3 0 5-2 6 2 8-1 18-12 18S5 26 7 18c-2-1-3-3-2-6z"/><ellipse ${hole} cx="18.500" cy="28" rx="4.500" ry="4.800"/><circle ${hole} cx="13.500" cy="19.500" r="2"/><circle ${hole} cx="23.500" cy="19.500" r="2"/><path d="M35 21c2 4 2 9 0 13M41 17c4 6 4 15 0 21"/>`),
  };
})();
