/* Golden forest: an old autumn forest in low late sun. Shafts of light, huge mossy trunks, leaves of gold and red. `night` = blue dusk with glowing toadstools, lanterns and fireflies. Colours are linear light. */
(function () {
  'use strict';
  /* what stands along the road. At night the shafts of sun are gone, toadstools glow and more lanterns are lit */
  const wood = dark => [
    /* high over the road: a rope bridge between two giants, and maples that lean together (the road runs along X in these shapes) */
    { n: ['canopy', 'canopy', 'skybridge', 'canopy', 'canopy'], row: 26, e: [-4.2, -4.2], runs: [25, 25, .22], sc: [1, 1], same: 26 },
    { n: ['lamp'], row: dark ? 15 : 24, e: [.75, .75], runs: [40, 110, dark ? .85 : .45], sc: [1, 1] },
    { n: ['wall1', 'wall0', 'wall1'], row: 3.8, e: [3.1, 3.1], runs: [14, 30, .16], sc: [1, 1], same: 40 },
    { n: ['giantA', 'giantB', 'giantA'], per: .72, e: [1.9, 6.5], sc: [.85, 1.12], big: 1.9, shade: 3.6, clump: .15, tilt: .03 },
    { n: ['mapleR', 'mapleO', 'birch', 'mapleR', 'birch'], per: .95, e: [2.6, 8.5], sc: [.92, 1.25], big: 1.6, shade: 2.5, clump: .3 },
    { n: ['sapR', 'sapG', 'sapR'], per: .75, e: [1.25, 6], sc: [.85, 1.35], big: .6, shade: .8, clump: .4 },
    { n: ['giantB', 'mapleO', 'fir', 'birch', 'giantA.far', 'mapleR'], per: 1.05, e: [8.5, 16], sc: [.95, 1.3], big: 2.0, shade: 3, clump: .25 },
    { n: ['giantA.far', 'fir.far', 'giantB.far', 'mapleR.far', 'giantB.far', 'birch.far'], per: 2.3, e: [15, 30], sc: [1, 1.5], big: 1.9, shade: 3, clump: .25 },
    { n: ['giantB.far', 'giantA.far', 'fir.far', 'mapleR.far'], per: 2.0, e: [28, 54], sc: [1.2, 1.8], big: 2.4, clump: .3 },
    ...(dark ? [] : [{ n: ['sunA'], per: .42, e: [.9, 5.5], sc: [.95, 1.35], tilt: .01, face: 1 }]),
    { n: ['fallen', 'rock1', 'patch', 'block0', 'patch', 'block3'], per: .24, e: [2.6, 6.5], sc: [.95, 1.12], big: 1.7, shade: 1.4, face: 1 }, { n: ['sign'], per: .08, e: [.75, 1.3], sc: [1, 1.1], big: .6, face: 1 },
    { n: ['stones', 'rock0', 'rock4', 'stones'], per: .42, e: [.9, 8], sc: [.6, 1.25], big: .8, tilt: .12, shade: .8 }, { n: ['berries', 'bramble', 'berries'], per: .62, e: [.95, 6], sc: [.8, 1.25], big: .7, shade: .9, clump: .4 },
    ...(dark ? [{ n: ['glowA', 'glowB', 'glowA'], per: 1.05, e: [.35, 6], sc: [.85, 1.5], face: 1, near: 1, clump: .4 }, { n: ['jack'], per: .22, e: [.6, 2.6], sc: [.9, 1.15], big: .6, face: 1 }] : []),
    { n: ['fernA', 'fernB', 'fernA'], per: 2.9, e: [.45, 9], sc: [.75, 1.4], near: 1, clump: .55, same: 9 }, { n: ['toads', 'ceps', 'chanter', 'toads'], per: .65, e: [.3, 3.6], sc: [.8, 1.3], near: 1, clump: .5, face: 1 },
    { n: ['drift', 'asters', 'drift', 'goldgrass'], per: 2.2, e: [.15, 5], sc: [.8, 1.25], near: 1, clump: .4, same: 6 },
  ];
  (TT.WORLDS = TT.WORLDS || {}).forest = {
    zh: '金秋森林', en: 'Golden Forest',
    light: { sun: [-.56, .40, .50], sunC: [2.75, 1.72, .80], sky: [.36, .37, .44], ground: [.40, .29, .17], expo: .84, fogC: [.80, .55, .31], fogS: [1.55, .92, .38], fogP: [.0095, 14, 4, .93], wind: [.45, .22], bend: .00055, glow: 1.15, halo: .85, fill: .24 },
    sky: { top: [.15, .36, .62], mid: [.84, .68, .44], low: [1.40, 1.02, .58], cl: [.85, .85, .50, .006], cloudA: [1.70, 1.12, .60], cloudB: [.72, .58, .54], hills: [{ h: .050, y: .085, c1: [1.10, .78, .44], c2: [.96, .66, .38], freq: 3.4, pow: .8, teeth: .045, glow: [.32, .18, .05] }, { h: .050, y: .055, c1: [.98, .66, .34], c2: [.74, .44, .22], freq: 5.2, pow: .8, teeth: .060, glow: [.30, .15, .04] }] },
    land: { hill: 9, rough: 1.7, ditch: .06, lip: .10 },
    ground: { a: [.80, .92, .56], b: [1.04, .98, .92], road: [.84, .775, .73], edge: [.80, .68, .54], ragged: 1.35, roadSize: 5, landSize: 5, bump: 1.6 },
    grass: { tipA: [.30, .36, .06], tipB: [.66, .46, .12], root: [.09, .09, .025], size: .34, dense: .50, wide: 10, mask: (s, x, n) => n > .46 },
    roles: { rock: ['rock0', 'rock2', 'rock1', 'rock3', 'rock4'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller', 'roller2'], walker: ['squirrel', 'kit'], swing: ['swing', 'swing1'], frame: ['frame'], ramp: ['ramp'] },
    burst: { bush: [.92, .48, .14], pot: [.92, .52, .16], rock: [.52, .54, .34], block: [.66, .48, .30], wall: [.70, .52, .32], log: [.52, .44, .26], roller: [.94, .50, .14] },
    chip: { bush: 'bit_maple', block: 'bit_wood', wall: 'bit_wood', log: 'bit_wood', pot: 'bit_maple', roller: 'bit_maple' },
    dust: [.56, .44, .33], dustE: [.70, .44, .20], bitE: 'bit_maple',
    patch: { mud: { a: [.045, .028, .016], b: [.16, .10, .055], rim: [.20, .13, .07], k: [.6, .25, 1.1, 0] }, water: { a: [.040, .050, .036], b: [.13, .13, .08], rim: [.24, .17, .10], k: [.8, 1, .22, 0] } },
    water: { deep: [.030, .055, .040], shal: [.16, .15, .075], foam: [.90, .80, .62], flow: [.012, .020, 0, .7] },
    deco: wood(false),
    marks: [{ n: 'hollow', every: 210, e: [6.2, 8], sc: 1, big: 4.6, face: 1 }, { n: 'treehouse', every: 230, e: [5.6, 7.5], sc: 1, big: 4.0, face: 1 }, { n: 'shroomhouse', every: 200, e: [5.2, 7], sc: 1, big: 3.8, face: 1 }],
    fly: [{ n: 'owlfly', every: 130, e: [-1, 6], y: [5.2, 7.5], sc: [1, 1.2] }, { n: 'geese', every: 170, e: [8, 26], y: [15, 20], sc: [1, 1.3] }],
    bits: { k: 'leaf', n: 170, sz: [.17, 1, .55, 1.7], drift: [.55, -.62, .15], a: [.90, .26, .06], b: [1.0, .66, .14] },
    night: {
      light: { sun: [-.52, .60, .42], sunC: [.46, .66, 1.10], sky: [.13, .22, .44], ground: [.10, .11, .16], expo: 1.04, fogC: [.060, .125, .25], fogS: [.26, .36, .52], fogP: [.0115, 12, 4, .92], glow: 2.0, halo: 1.15, pool: .50, fill: .36 },
      sky: { top: [.010, .030, .11], mid: [.045, .100, .26], low: [.16, .24, .40], cl: [.70, .95, .54, .004], cloudA: [.26, .34, .50], cloudB: [.05, .09, .20], stars: 1, moon: [-.30, .42, .86, .062], hills: [{ h: .050, y: .085, c1: [.10, .19, .34], c2: [.060, .125, .25], freq: 3.4, pow: .8, teeth: .045, glow: [.06, .08, .10] }, { h: .050, y: .055, c1: [.075, .15, .28], c2: [.030, .070, .15], freq: 5.2, pow: .8, teeth: .060, glow: [.04, .06, .08] }] },
      grass: { tipA: [.16, .30, .10], tipB: [.36, .38, .14] },
      water: { deep: [.008, .030, .055], shal: [.030, .085, .115], foam: [.36, .50, .62] },
      patch: { mud: { a: [.045, .028, .016], b: [.16, .10, .055], rim: [.20, .13, .07], k: [.6, .25, 1.1, 0] }, water: { a: [.010, .045, .070], b: [.030, .10, .14], rim: [.24, .17, .10], k: [1, 1, .22, 0] } },
      deco: wood(true),
      fly: [{ n: 'owlfly', every: 120, e: [-1, 6], y: [5.2, 7.5], sc: [1, 1.2] }, { n: 'lampfly', every: 34, e: [2, 22], y: [7, 16], sc: [1, 1.5] }],
      bits: { k: 'fly', n: 130, sz: [.17, 0, 1.0, 0], drift: [.12, .03, .08], a: [1, .86, .34], b: [.62, 1, .44], glow: 1.7 },
    },
  };
})();
