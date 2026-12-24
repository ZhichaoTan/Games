/* Candy valley: a landscape a pastry chef built. Soft late-afternoon light from the front left, so that boiled sugar, jelly and candyfloss shine through; mint icing, biscuit road, lakes of strawberry milk. `night` = violet evening with glowing lollipops, fairy lights and warm windows. Colours are linear light. */
(function () {
  'use strict';
  const { sstep, noise } = TT, LEVEL = -.54;                                                       // the milk is as high as the brooks that cross the road
  /* here and there the icing dips into a lake of strawberry milk: on the right near the road, on the left further out */
  const lake = (from, q) => (s, a, y) => { const k = sstep(.50, .62, noise(s * .017 + q, 3.3)) * sstep(from, from + 4.5, a) * sstep(from + 26, from + 15, a); return k > 0 ? k * (Math.min(0, LEVEL - 1.1 - y)) : 0; };
  /* what stands along the road; at night there are more lights */
  const sweets = dark => [
    /* high over the road (the road runs along X in these shapes): crossed candy canes, a giant doughnut, strings of lights */
    { n: ['canes', 'dough', 'canes', 'lights', 'dough'], row: 26, e: [-4.2, -4.2], runs: [25, 25, dark ? .20 : .32], sc: [1, 1], same: 26 },
    ...(dark ? [{ n: ['lights'], row: 22, e: [-3.9, -3.9], runs: [21, 21, .34], sc: [1, 1] }] : []),
    { n: ['piping', 'piping', 'piping2'], row: 3.8, e: [.42, .42], runs: [34, 70, .80], sc: [1, 1], same: 60 },
    { n: ['lamp'], row: dark ? 15 : 22, e: [1.05, 1.05], runs: [44, 110, dark ? .85 : .45], sc: [1, 1] },
    { n: ['flossA', 'flossA', 'flossB'], per: .80, e: [2.9, 8], sc: [1.10, 1.55], big: 1.9, shade: 2.4, clump: .3 },
    { n: ['lollyA', 'lollyB', 'lollyC', 'lollyA', 'lollyD'], per: 1.10, e: [2.0, 7], sc: [1.0, 1.5], big: 1.1, face: 1, shade: 1.0, tilt: .05, clump: .2 },
    { n: ['firA', 'firA', 'firB'], per: .65, e: [2.8, 9], sc: [1.0, 1.5], big: 1.6, shade: 1.7, clump: .3 },
    { n: ['cane', 'cane2'], per: .50, e: [1.4, 5.5], sc: [1.0, 1.5], big: .8, face: 1, shade: .6, tilt: .05 },
    { n: ['flossA', 'firA', 'lollyB.far', 'flossB', 'firB', 'flossA.far'], per: .95, e: [8.5, 16], sc: [1.05, 1.5], big: 2.0, shade: 2.4, clump: .25, face: 1 },
    { n: ['flossA.far', 'firA.far', 'flossB.far', 'flossA.far', 'firB.far'], per: 1.9, e: [15, 30], sc: [1.2, 1.8], big: 2.0, shade: 2.6, clump: .3 },
    { n: ['flossA.far', 'firA.far', 'flossA.far', 'flossB.far'], per: 1.5, e: [28, 54], sc: [1.5, 2.3], big: 2.6, clump: .35 },
    { n: ['jelly', 'block1', 'jelly2', 'block3', 'rock0'], per: .26, e: [2.6, 6.5], sc: [.95, 1.15], big: 1.5, shade: 1.3, face: 1, tilt: .01 }, { n: ['sign'], per: .08, e: [.95, 1.5], sc: [1, 1.1], big: .6, face: 1 },
    { n: ['gums', 'gums2', 'gums'], per: .80, e: [1.0, 7], sc: [.75, 1.3], big: .7, shade: .8, clump: .3, tilt: .03 }, { n: ['rock1', 'rock0', 'rock3'], per: .20, e: [1.2, 8], sc: [.6, 1.1], big: .8, tilt: .1, shade: .8 },
    { n: ['roses', 'kisses', 'beans', 'roses', 'mints', 'kisses'], per: 2.1, e: [.75, 5.5], sc: [.8, 1.3], near: 1, clump: .5, same: 9, face: 1 }, { n: ['minis', 'cubes', 'minis'], per: .7, e: [.8, 5], sc: [.8, 1.25], near: 1, clump: .4, face: 1 },
  ];
  (TT.WORLDS = TT.WORLDS || {}).candy = {
    zh: '糖果谷', en: 'Candy Valley',
    light: { sun: [.56, .47, .52], sunC: [1.96, 1.40, 1.00], sky: [.44, .46, .62], ground: [.50, .38, .36], expo: .80, fogC: [.86, .70, .74], fogS: [1.30, .98, .76], fogP: [.0072, 20, 4, .92], wind: [.4, .2], bend: .00055, glow: 1.05, halo: .32, fill: .20 },
    sky: { top: [.20, .43, .72], mid: [.58, .70, .84], low: [1.10, .84, .78], cl: [.95, .90, .490, .006], cloudA: [1.34, 1.10, 1.04], cloudB: [.88, .66, .78], hills: [{ h: .200, y: .030, c1: [.50, .22, .26], c2: [1.08, .92, .94], freq: 2.4, pow: 1.5, glow: [.20, .10, .04] }, { h: .110, y: .012, c1: [.74, .38, .46], c2: [.88, .62, .68], freq: 3.4, pow: 1.1, glow: [.20, .10, .04] }, { h: .055, y: .006, c1: [.62, .70, .66], c2: [.56, .80, .70], freq: 4.6, pow: .8, glow: [.16, .10, .02] }] },
    land: { hill: 9, rough: 1.5, ditch: .05, lip: .12, left: lake(11, 7.1), right: lake(7.5, 1.7) },
    sea: { y: LEVEL, from: 7.5, to: 46, sd: 0 },
    water: { deep: [.62, .26, .31], shal: [.86, .52, .55], foam: [1.0, .90, .88], flow: [.006, .010, 0, .55] },
    ground: { a: [.86, 1.02, .92], b: [1.22, .96, 1.00], road: [.96, .94, .95], edge: [.93, .88, .84], ragged: .55, roadSize: 5, landSize: 5, bump: 1.5, rut: [.35, .46, .20, 0] },
    grass: { tipA: [.50, .76, .62], tipB: [.88, .93, .84], root: [.30, .52, .41], size: .22, fat: 1.5, dense: .42, wide: 9, mask: (s, x, n) => n > .47 },
    roles: { rock: ['rock1', 'rock0', 'rock2', 'rock3'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1', 'bush2'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller', 'roller2'], walker: ['mlamb', 'mkid'], swing: ['swing', 'swing1'], frame: ['frame'], ramp: ['ramp'], deck: ['deck_a', 'deck_m', 'deck_b'], raft: ['raft'] },
    burst: { bush: [.98, .90, .90], pot: [.96, .70, .74], rock: [.62, .42, .32], block: [.88, .66, .40], wall: [.70, .48, .32], log: [.52, .32, .20], roller: [.96, .66, .72] },
    chip: { rock: 'bit_choc', block: 'bit_crumb', wall: 'bit_choc', log: 'bit_choc', rail: 'bit_candy', bush: 'bit_mallow', pot: 'bit_candy', roller: 'bit_crumb', swing: 'bit_crumb' },
    dust: [.92, .80, .64], dustE: [.92, .98, .94], bitE: 'bit_candy',
    patch: { mud: { a: [.030, .011, .005], b: [.115, .048, .022], rim: [.060, .026, .013], k: [.95, .75, .55, 0] }, water: { a: [.62, .24, .29], b: [.88, .48, .51], rim: [.80, .56, .50], k: [.75, 1, .22, 0] } },
    deco: sweets(false),
    marks: [{ n: 'house', every: 165, e: [6.0, 7.8], sc: 1, big: 4.4, face: 1 }, { n: 'cake', every: 175, e: [6.4, 8.4], sc: 1, big: 4.8, face: 1 }, { n: 'fountain', every: 185, e: [5.2, 6.8], sc: 1, big: 3.4, face: 1 }, { n: 'teacup', every: 190, e: [5.0, 6.6], sc: 1, big: 3.4, face: 1 }],
    fly: [{ n: 'cloud', every: 44, e: [-3, 14], y: [6.8, 11], sc: [.9, 1.5] }, { n: 'cloud', every: 40, e: [14, 34], y: [8, 15], sc: [1.4, 2.4] }, { n: 'scoop', every: 150, e: [9, 24], y: [9, 15], sc: [1, 1.4] }, { n: 'balloons', every: 90, e: [1, 8], y: [4.6, 7.5], sc: [.9, 1.2] }],
    bits: { k: 'snow', n: 150, sz: [.050, 0, .5, 0], drift: [.45, -.28, .15], a: [1, .96, .90], b: [1, .80, .84] },
    night: {
      light: { sun: [.50, .62, .42], sunC: [.62, .56, 1.10], sky: [.20, .17, .44], ground: [.19, .12, .20], expo: 1.02, fogC: [.135, .095, .27], fogS: [.42, .28, .50], fogP: [.0092, 14, 4, .90], glow: 2.0, halo: .95, pool: .20, fill: .34 },
      sky: { top: [.018, .016, .105], mid: [.085, .055, .25], low: [.34, .17, .36], cl: [.85, .92, .505, .005], cloudA: [.44, .30, .52], cloudB: [.12, .075, .24], stars: 1, moon: [.30, .40, .86, .060], hills: [{ h: .200, y: .030, c1: [.12, .07, .20], c2: [.24, .17, .38], freq: 2.4, pow: 1.5, glow: [.08, .05, .08] }, { h: .110, y: .012, c1: [.13, .07, .21], c2: [.15, .10, .27], freq: 3.4, pow: 1.1, glow: [.06, .04, .06] }, { h: .055, y: .006, c1: [.09, .07, .17], c2: [.075, .085, .20], freq: 4.6, pow: .8, glow: [.05, .03, .05] }] },
      grass: { tipA: [.36, .54, .58], tipB: [.66, .70, .80], root: [.20, .32, .36] },
      water: { deep: [.20, .085, .17], shal: [.36, .19, .29], foam: [.60, .46, .62] },
      patch: { mud: { a: [.030, .011, .005], b: [.115, .048, .022], rim: [.060, .026, .013], k: [1, .8, .55, 0] }, water: { a: [.26, .10, .18], b: [.42, .21, .30], rim: [.50, .34, .38], k: [1, 1, .22, 0] } },
      deco: sweets(true),
      fly: [{ n: 'cloud', every: 60, e: [-3, 14], y: [6.8, 11], sc: [.9, 1.5] }, { n: 'cloud', every: 60, e: [14, 34], y: [8, 15], sc: [1.4, 2.4] }, { n: 'glowball', every: 26, e: [0, 20], y: [5.5, 14], sc: [.9, 1.5] }],
      bits: { k: 'fly', n: 110, sz: [.16, 0, 1.0, 0], drift: [.12, .05, .08], a: [1, .74, .42], b: [1, .55, .74], glow: 1.7 },
    },
  };
})();
