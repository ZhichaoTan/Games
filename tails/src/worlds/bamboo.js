/* Bamboo hills: a path of old stones through tall bamboo in the mist of the morning. */
(function () {
  'use strict';
  /* what grows beside the path; after dark more lanterns and no tea terraces far away */
  const grove = night => [
    { n: ['canopy', 'canopy', 'canopy', 'skybridge'], row: 9, e: [-4.2, -4.2], runs: [27, 36, .22], sc: [1, 1] },
    { n: ['bambooA', 'bambooB', 'bambooA'], per: 1.35, e: [2.0, 7], sc: [.95, 1.2], big: 1.3, shade: 2.6, clump: .5, tilt: .02 }, { n: ['bambooC', 'bambooD', 'bambooC'], per: .75, e: [1.4, 6], sc: [.9, 1.2], big: .9, shade: 1.6, clump: .5, tilt: .02 },
    { n: ['curtainA', 'curtainB'], per: 1.0, e: [13, 22], sd: -1, sc: [.95, 1.2], big: 4, face: 1 }, { n: ['curtainB', 'curtainA'], per: .8, e: [22, 38], sd: -1, sc: [1.1, 1.4], big: 4, face: 1 }, { n: ['curtainA', 'curtainB'], per: .35, e: [12, 20], sd: 1, sc: [.95, 1.2], big: 4, face: 1 },
    { n: ['bambooA.far', 'bambooB.far', 'bambooA.far'], per: 1.4, e: [7, 15], sc: [1.0, 1.35], big: 1.5, clump: .3, tilt: .02 }, { n: ['pine', 'plum', 'plum'], per: .34, e: [2.4, 7], sc: [.9, 1.15], big: 2, face: 1, shade: 2 },
    { n: ['peakA', 'peakB', 'peakC'], per: .5, e: [30, 60], sd: 1, sc: [.8, 1.3], big: 8 },
    { n: ['stonelamp'], per: night ? .85 : .42, e: [.55, 1.3], sc: [.95, 1.12], big: .6, face: 1, shade: .8 },
    { n: ['tearow'], per: .55, e: [7, 20], sd: 1, sc: [.9, 1.1], big: 2.4, face: 1 },
    { n: ['shoots', 'mossy', 'shoots', 'mossy'], per: 1.5, e: [.45, 6], sc: [.8, 1.25], big: .35, near: 1 }, { n: ['ferns', 'ferns', 'orchids'], per: 3.2, e: [.35, 6.5], sc: [.75, 1.3], near: 1, clump: .5 },
  ];
  (TT.WORLDS = TT.WORLDS || {}).bamboo = {
    zh: '翠竹山', en: 'Bamboo Hills',
    light: { sun: [.50, .52, .56], sunC: [1.95, 1.78, 1.20], sky: [.42, .58, .56], ground: [.28, .36, .22], expo: .84, fogC: [.62, .80, .72], fogS: [1.30, 1.26, .92], fogP: [.0095, 11, 4, .95], wind: [.45, .22], bend: .00055, glow: 1.15, halo: .6, fill: .2 },
    sky: { top: [.20, .46, .54], mid: [.50, .74, .72], low: [.98, 1.06, .90], cl: [.55, .80, .53, .006], cloudA: [1.20, 1.18, 1.05], cloudB: [.66, .80, .80],
      hills: [{ h: .30, y: .010, c1: [.86, .98, .90], c2: [.50, .70, .70], freq: 6.5, pow: 1.9 }, { h: .22, y: .006, c1: [.80, .93, .84], c2: [.32, .54, .53], freq: 7.5, pow: 1.7 }, { h: .13, y: .004, c1: [.70, .86, .76], c2: [.20, .40, .36], freq: 9, pow: 1.5, teeth: .008 }] },
    land: { hill: 8, rough: 1.5, ditch: .06, lip: .08 },
    ground: { a: [.72, .92, .60], b: [1.0, 1.02, .82], road: [1, 1, 1], edge: [.70, .80, .58], ragged: 1.0, roadSize: 5, landSize: 5, bump: 1.6 },
    grass: { tipA: [.13, .30, .07], tipB: [.32, .50, .13], root: [.035, .085, .025], size: .32, dense: .55, wide: 10 },
    roles: { rock: ['rock0', 'rock2', 'rock1', 'rock3', 'rock4'], block: ['block0', 'block3', 'block1', 'block2'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller', 'roller2'], walker: ['pheasant', 'chick'], swing: ['swing', 'swing1'], frame: ['frame'], ramp: ['ramp'], deck: ['deck_a', 'deck_m', 'deck_b'], raft: ['raft'] },
    burst: { bush: [.42, .62, .14], pot: [.80, .34, .20], rock: [.60, .66, .58], block: [.72, .56, .34], wall: [.74, .70, .42], log: [.40, .60, .22], roller: [.84, .70, .38] },
    chip: { bush: 'bit_leaf', block: 'bit_wood', wall: 'bit_wood', log: 'bit_wood', pot: 'bit_leaf', roller: 'bit_wood' },
    dust: [.60, .60, .48], dustE: [.52, .62, .34], bitE: 'bit_leaf',
    patch: { mud: { a: [.050, .042, .020], b: [.17, .14, .070], rim: [.19, .19, .09], k: [.6, .25, 1.1, 0] }, water: { a: [.030, .110, .100], b: [.12, .28, .24], rim: [.22, .25, .14], k: [.8, 1, .22, 0] } },
    water: { deep: [.020, .110, .105], shal: [.12, .30, .24], foam: [.90, 1.0, .94], flow: [.012, .022, 0, .7] },
    deco: grove(false),
    marks: [{ n: 'teahouse', every: 230, e: [6.4, 8], sc: 1, big: 4.4, face: 1 }, { n: 'bigpanda', every: 260, e: [5.4, 7], sc: 1, big: 3.4, face: 1 }, { n: 'falls', every: 210, e: [8.2, 10], sc: 1, big: 5.6, face: 1 }],
    fly: [{ n: 'cranes', every: 120, e: [4, 24], y: [10, 16], sc: [1, 1.35] }],
    bits: { k: 'leaf', n: 120, sz: [.15, 1, .5, 1.7], drift: [-.55, -.55, .2], a: [.26, .46, .08], b: [.72, .78, .22] },
    night: {
      light: { sun: [.42, .62, .50], sunC: [.44, .78, 1.05], sky: [.10, .25, .38], ground: [.08, .13, .13], expo: 1.04, fogC: [.045, .135, .20], fogS: [.20, .40, .46], fogP: [.0110, 12, 4, .92], glow: 2.0, halo: 1.15, pool: .50, fill: .36 },
      sky: { top: [.006, .030, .085], mid: [.030, .110, .20], low: [.12, .27, .34], cl: [.60, .85, .54, .004], cloudA: [.20, .36, .46], cloudB: [.04, .10, .17], stars: 1, moon: [.30, .44, .84, .066], hills: [{ h: .30, y: .010, c1: [.085, .20, .28], c2: [.050, .135, .20], freq: 6.5, pow: 1.9 }, { h: .22, y: .006, c1: [.065, .165, .23], c2: [.030, .090, .14], freq: 7.5, pow: 1.7 }, { h: .13, y: .004, c1: [.050, .130, .18], c2: [.016, .055, .085], freq: 9, pow: 1.5, teeth: .008 }] },
      grass: { tipA: [.08, .26, .10], tipB: [.20, .40, .16] },
      water: { deep: [.006, .045, .065], shal: [.030, .120, .140], foam: [.36, .58, .64] },
      patch: { mud: { a: [.050, .042, .020], b: [.17, .14, .070], rim: [.19, .19, .09], k: [.6, .25, 1.1, 0] }, water: { a: [.008, .055, .075], b: [.030, .130, .150], rim: [.22, .25, .14], k: [1, 1, .22, 0] } },
      deco: grove(true),
      fly: [{ n: 'skylamp', every: 26, e: [1, 24], y: [6, 17], sc: [1, 1.6] }],
      bits: { k: 'fly', n: 150, sz: [.17, 0, 1.0, 0], drift: [.10, .03, .06], a: [.72, 1, .40], b: [1, .90, .40], glow: 1.7 },
    },
  };
})();
