/* Water town: an old canal town on a spring morning after rain. The canal lies on the right with houses on its far bank, gardens and houses on the left. `night` = the lantern festival. Colours are linear light. */
(function () {
  'use strict';
  const { sstep, lerp, noise } = TT, SEA = 1, LAND = -1, LEVEL = -.54;                          // the canal is as high as the brooks that cross the road
  /* The right side: distance from the road's edge -> height. A narrow bank with a stone edge, the canal, and the far bank where houses stand with their feet in the water */
  const SHORE = [[0, 0], [1.3, 0], [1.75, -2.2], [4.8, -2.2], [6.8, -1.15], [9.8, .12], [14, .3], [24, .9], [42, 3.2], [60, 6.5]];
  const shore = (s, a, y) => { let i = 1; while (i < SHORE.length - 1 && SHORE[i][0] < a) i++; const [x0, y0] = SHORE[i - 1], [x1, y1] = SHORE[i]; return (lerp(y0, y1, Math.min(1, (a - x0) / (x1 - x0))) + (noise(s * .05, a * .08) - .5) * 1.6 * sstep(12, 26, a) - y) * sstep(.1, 1.2, a); };
  const garden = (s, a) => sstep(1.6, 4, a) * .22 * noise(s * .10 + 3, a * .12) + sstep(15, 44, a) * (1.0 + 5.5 * noise(s * .030 + 8, a * .040 + 2));
  const on = (sd, d) => Object.assign({ sd }, d);                                                 // on this side of the road only
  /* what stands along the road; at night there are more lights and fewer things in the far dark */
  const town = dark => [
    { n: ['quay', 'quay', 'quay', 'quayrail'], row: 3.8, e: [1.15, 1.15], runs: [18.95, 18.95, 1], sc: [1, 1], same: 19 },
    ...(dark ? [{ n: ['lampline'], row: 24, e: [-3.9, -3.9], runs: [20, 20, .50], sc: [1, 1] }] : []),
    { n: ['lamp'], row: dark ? 13 : 19, e: [.70, .70], runs: [50, 120, dark ? .92 : .62], sc: [1, 1] },
    on(SEA, { n: ['bridge'], per: .085, e: [4.95, 4.95], sc: [1, 1], big: 3.25, face: 1, tilt: .001, tint: 0, sink: 0 }),
    on(LAND, { n: ['pavilion'], per: .055, e: [5.6, 6.4], sc: [1, 1], big: 3.9, face: 1, tilt: .001, tint: 0, shade: 3.6 }), on(LAND, { n: ['stall'], per: .06, e: [3.5, 4.0], sc: [1, 1], big: 2.6, face: 1, tilt: .001, tint: 0, shade: 2.2 }), on(LAND, { n: ['moongate'], per: .06, e: [4.4, 5.2], sc: [1, 1], big: 3.2, face: 1, tilt: .001, tint: 0, shade: 1.6 }),
    on(LAND, { n: ['houseA', 'houseB', 'houseC', 'houseA', 'houseC'], per: .80, e: [5.3, 6.8], sc: [.98, 1.05], big: 3.7, face: 1, tilt: .001, tint: 0, shade: 3.8 }), on(SEA, { n: ['houseB', 'houseA', 'houseC'], per: 1.0, e: [10.4, 11.6], sc: [1, 1.08], big: 3.5, face: 1, tilt: .001, tint: 0, sink: .3, shade: 3.6 }),
    on(LAND, { n: ['peachA', 'willowA', 'peachA', 'bamboo', 'peachA'], per: .80, e: [2.5, 5.0], sc: [.84, 1.04], big: 1.9, shade: 2.3, clump: .25 }), on(SEA, { n: ['peachB', 'willowB', 'peachB', 'willowB'], per: .56, e: [.86, .98], sc: [.92, 1.06], big: .5, face: 1, shade: 1.4 }), on(SEA, { n: ['willowA', 'peachA', 'bamboo', 'willowA'], per: .62, e: [9.2, 12.5], sc: [.95, 1.2], big: 2.2, shade: 2 }),
    on(LAND, { n: ['houseB.far', 'houseA.far', 'houseC.far'], per: .55, e: [13.5, 18], sc: [1, 1.1], big: 3.8, face: 1, tilt: .001, tint: 0, sink: .3, shade: 3.8 }), on(SEA, { n: ['houseA.far', 'houseB.far', 'houseC.far'], per: .40, e: [18, 25], sc: [1.05, 1.15], big: 3.8, face: 1, tilt: .001, tint: 0, sink: .3 }),
    { n: ['willowA', 'peachA.far', 'bamboo.far', 'peachA'], per: .80, e: [13, 26], sc: [1.05, 1.35], big: 2.4, shade: 2.4, clump: .4 }, { n: ['willowA.far', 'peachA.far', 'bamboo.far', 'willowA.far'], per: dark ? 1.4 : 2.0, e: [26, 50], sc: [1.3, 1.9], big: 2.6, clump: .5 },
    { n: ['wall0.far'], row: 3.8, e: [9.9, 9.9], runs: [15.2, 34, .26], sc: [1, 1] },
    on(SEA, { n: ['boat'], per: .20, e: [3.2, 5.2], sc: [1, 1.08], big: 2.5, face: 1, tilt: .01, tint: 0, sink: 0 }), on(SEA, { n: ['lotusA', 'lotusB', 'lotusA'], per: 1.35, e: [2.0, 6.4], sc: [.9, 1.2], big: .8, clump: .55, tilt: .001, sink: 0 }), ...(dark ? [on(SEA, { n: ['floatlamp'], per: 1.6, e: [1.9, 6.0], sc: [.9, 1.15], tilt: .001, tint: 0, sink: 0 })] : []),
    on(LAND, { n: ['lion', 'clothline', 'block1', 'lion', 'block2'], per: .22, e: [2.2, 3.6], sc: [.95, 1.05], big: 1.5, face: 1, tilt: .004, shade: 1.2 }), { n: ['sign'], per: .09, e: [.62, .85], sc: [1, 1.1], big: .5, face: 1, tilt: .01 },
    { n: ['azalea', 'shrub', 'azalea2', 'azalea'], per: .95, e: [.62, .85], sc: [.62, .84], big: .5, shade: .7, same: 30 }, on(LAND, { n: ['azalea', 'azalea2', 'azalea', 'shrub'], per: 2.0, e: [1.75, 2.4], sc: [.75, 1.1], big: .36, shade: 1, same: 22, clump: .25 }), on(LAND, { n: ['azalea', 'shrub', 'azalea2', 'shrub', 'azalea'], per: 1.3, e: [3, 8], sc: [.9, 1.4], big: .9, shade: 1, clump: .45 }), on(LAND, { n: ['pebbles', 'rock1', 'pebbles', 'rock0'], per: .34, e: [1.8, 5], sc: [.7, 1.1], big: .7, tilt: .08 }), on(LAND, { n: ['steps'], per: .36, e: [2.4, 4.6], sc: [.95, 1.1], big: .6, tilt: .01 }),
    { n: ['iris', 'tuft', 'tuft2', 'iris', 'tuft'], per: 2.8, e: [.16, .92], sc: [.8, 1.15], near: 1, clump: .7, same: 8 }, on(LAND, { n: ['tuft', 'iris', 'tuft2'], per: 2.6, e: [1.5, 8], sc: [1, 1.5], near: 1, clump: .7, same: 12 }),
  ];
  (TT.WORLDS = TT.WORLDS || {}).town = {
    zh: '江南水乡', en: 'Water Town',
    light: { sun: [-.64, .58, -.30], sunC: [1.66, 1.36, .96], sky: [.54, .63, .70], ground: [.50, .47, .35], expo: .86, fogC: [.62, .77, .75], fogS: [1.02, .90, .70], fogP: [.0074, 15, 3, .94], wind: [.5, .25], bend: .00055, glow: .95, halo: .30 },
    sky: { top: [.13, .37, .66], mid: [.36, .62, .80], low: [.92, .92, .82], cl: [.92, .92, .525, .008], cloudA: [1.14, 1.07, .97], cloudB: [.70, .80, .86], hills: [{ h: .215, y: .020, c1: [.78, .88, .90], c2: [.46, .64, .73], freq: 2.6, pow: 1.7 }, { h: .150, y: .010, c1: [.74, .85, .84], c2: [.34, .56, .60], freq: 3.4, pow: 1.5 }, { h: .095, y: .006, c1: [.70, .82, .76], c2: [.25, .46, .43], freq: 4.2, pow: 1.3, teeth: .003 }, { h: .050, y: .003, c1: [.60, .74, .62], c2: [.19, .37, .25], freq: 5.2, pow: 1, teeth: .008 }] },
    land: { hill: 7, rough: 1.2, ditch: 0, lip: .05, left: garden, right: shore },
    sea: { y: LEVEL, from: 1.2, to: 10, sd: SEA },
    water: { deep: [.008, .095, .064], shal: [.030, .190, .118], foam: [.80, .93, .86], flow: [.007, .011, 0, .30] },
    ground: { a: [.74, .88, .58], b: [1.02, 1.04, .74], road: [1, 1, 1], edge: [.74, .80, .62], ragged: .45, roadSize: 5, landSize: 5, bump: 1.6 },
    grass: { tipA: [.22, .37, .06], tipB: [.46, .57, .14], root: [.05, .10, .022], size: .36, dense: .85, wide: 12, mask: (s, x) => x < 4.9 || x > 13.4 },
    roles: { rock: ['rock0', 'rock1', 'rock2', 'rock3'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller', 'roller2'], walker: ['duck', 'duckling'], swing: ['swing'], frame: ['frame'], ramp: ['ramp'] },
    dust: [.62, .65, .64], dustE: [.82, .86, .82], bitE: 'bit_petal', chip: { bush: 'bit_petal', block: 'bit_wood', wall: 'bit_wood', roller: 'bit_wood', pot: 'bit_clay' },
    burst: { bush: [.95, .60, .72], pot: [.78, .84, .92], rock: [.66, .68, .62], block: [.84, .66, .42], wall: [.90, .88, .82], log: [.58, .70, .34], roller: [.72, .44, .28] },
    patch: { mud: { a: [.050, .036, .022], b: [.17, .125, .075], rim: [.20, .18, .11], k: [.45, .12, 1.12, 0] }, water: { a: [.022, .11, .095], b: [.08, .25, .20], rim: [.30, .33, .29], k: [.55, 1, .22, 0] } },
    deco: town(false),
    marks: [{ n: 'pagoda', every: 150, e: [19, 27], sc: 1.1, big: 4.5, face: 1 }],
    fly: [{ n: 'swallows', every: 48, e: [-2, 9], y: [4.8, 7.8], sc: [.95, 1.15] }, { n: 'kite', every: 130, e: [6, 15], y: [8, 11], sc: [1, 1.3] }],
    bits: 'petal',
    night: {
      light: { sun: [-.58, .62, -.52], sunC: [.50, .64, 1.02], sky: [.17, .23, .45], ground: [.17, .14, .15], expo: 1.02, fogC: [.075, .115, .26], fogS: [.40, .36, .40], fogP: [.0072, 14, 3, .90], glow: 2.1, halo: 1.15, pool: .58, fill: .34 },
      sky: { top: [.012, .028, .115], mid: [.040, .075, .230], low: [.150, .175, .360], cl: [.80, .95, .52, .005], cloudA: [.30, .32, .46], cloudB: [.055, .085, .21], stars: 1, moon: [-.05, .27, .96, .058], hills: [{ h: .215, y: .020, c1: [.13, .17, .36], c2: [.062, .10, .26], freq: 2.6, pow: 1.7 }, { h: .150, y: .010, c1: [.11, .15, .32], c2: [.040, .072, .19], freq: 3.4, pow: 1.5 }, { h: .095, y: .006, c1: [.09, .13, .27], c2: [.026, .050, .13], freq: 4.2, pow: 1.3, teeth: .003 }, { h: .050, y: .003, c1: [.07, .10, .20], c2: [.016, .034, .080], freq: 5.2, pow: 1, teeth: .008 }] },
      water: { deep: [.006, .030, .062], shal: [.020, .070, .105], foam: [.34, .42, .58] },
      patch: { mud: { a: [.050, .036, .022], b: [.17, .125, .075], rim: [.20, .18, .11], k: [.45, .12, 1.12, 0] }, water: { a: [.010, .045, .075], b: [.030, .10, .14], rim: [.30, .33, .29], k: [1, 1, .22, 0] } },
      deco: town(true),
      fly: [{ n: 'skylamp', every: 13, e: [-3, 16], y: [6.5, 15], sc: [.9, 1.3] }, { n: 'skylamp', every: 22, e: [10, 34], y: [11, 24], sc: [1.1, 1.7] }],
      bits: { k: 'fly', n: 70 },
    },
  };
})();
