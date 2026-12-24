/* Moon base: low clear sun on silver dust, a black sky full of stars, a big blue Earth over the mountains. `night` = Earthlight: blue light, all lamps, windows and crystals glow. Colours are linear light. */
(function () {
  'use strict';
  /* what stands beside the road; after dark (Earthlight) more lamps */
  const base = dark => [
    { n: ['tubeway', 'rings', 'rings', 'rings'], row: 24, e: [-4.2, -4.2], runs: [23, 47, dark ? .26 : .22], sc: [1, 1], same: 24 },
    { n: ['beacon'], row: 4.2, e: [.40, .40], runs: [40, 90, .86], sc: [1, 1], same: 60 },
    { n: ['lamp'], row: dark ? 15 : 20, e: [1.1, 1.1], runs: [40, 100, dark ? .85 : .55], sc: [1, 1] },
    { n: ['crysA', 'crysB', 'crysA'], per: .75, e: [1.9, 7.5], sc: [.85, 1.45], big: 1.3, shade: 1.0, clump: .35, tilt: .04 },
    { n: ['downA', 'downB', 'downA'], per: .75, e: [1.6, 7], sc: [.95, 1.45], big: 1.1, shade: 1.1, clump: .3, tilt: .05 },
    { n: ['boulder', 'rock3', 'boulder', 'rock0'], per: .50, e: [2.4, 9], sc: [.8, 1.5], big: 1.9, shade: 1.8, tilt: .06 },
    { n: ['solar', 'mast', 'solar'], per: .26, e: [4.6, 12], sc: [.95, 1.25], big: 2.4, shade: 1.6, face: 1 },
    { n: ['spire', 'boulder', 'spire'], per: .55, e: [11, 24], sc: [1.0, 2.0], big: 3, shade: 3, tilt: .04 },
    { n: ['crysA.far', 'spire.far', 'downA.far', 'boulder.far'], per: .9, e: [12, 28], sc: [1.4, 2.4], big: 2.2, clump: .3 },
    { n: ['spire.far', 'spire.far', 'boulder.far'], per: .9, e: [26, 54], sc: [1.8, 3.6], big: 4 },
    { n: ['flag', 'block0', 'pot2', 'block1', 'flag'], per: .32, e: [1.1, 4.5], sc: [.95, 1.1], big: 1.2, face: 1, tilt: .01 },
    { n: ['shards', 'buds', 'buds', 'shards'], per: 2.2, e: [.7, 6], sc: [.9, 1.5], near: 1, clump: .5, same: 9 }, { n: ['stones'], per: 1.8, e: [.5, 9], sc: [.7, 1.8], near: 1, clump: .3 },
  ];
  (TT.WORLDS = TT.WORLDS || {}).moon = {
    zh: '月球基地', en: 'Moon Base',
    light: { sun: [-.70, .44, -.36], sunC: [2.30, 2.05, 1.68], sky: [.22, .24, .40], ground: [.30, .29, .31], expo: .84, fogC: [.060, .064, .165], fogS: [.16, .13, .17], fogP: [.0075, 22, 4, .90], wind: [.3, .2], bend: .00055, glow: 1.25, halo: .8, fill: .18 },
    sky: { top: [.0015, .0015, .006], mid: [.006, .007, .026], low: [.050, .050, .150], cl: [0, 1, .5, 0], stars: 1, earth: { at: [-.12, .20, .97], size: .14, sun: [-.80, .30, -.55], turn: 1.2 }, space: [.62, .62, .48, 1], hills: [{ h: .13, y: .020, c1: [.10, .10, .22], c2: [.17, .165, .235], freq: 3.2, pow: 1.7, teeth: .008, glow: [.12, .10, .08] }, { h: .055, y: .010, c1: [.13, .13, .26], c2: [.26, .25, .32], freq: 4.6, pow: 1.3, teeth: .005, glow: [.16, .13, .10] }] },
    land: { hill: 8, rough: 1.6, ditch: .04, lip: .10 },
    ground: { a: [.50, .50, .57], b: [.64, .63, .68], road: [.86, .845, .83], edge: [.50, .50, .57], ragged: 1.0, roadSize: 5, landSize: 5, bump: 1.8, rut: [.8, .46, .30, 0] },
    grass: { tipA: [.5, .5, .5], tipB: [.6, .6, .6], root: [.3, .3, .3], size: .3, dense: 0, wide: 6 },
    roles: { rock: ['rock0', 'rock1', 'rock2', 'rock3'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller', 'roller2'], walker: ['robot', 'kidbot'], swing: ['swing', 'swing1'], frame: ['frame'], ramp: ['ramp'], deck: ['deck_a', 'deck_m', 'deck_b'], raft: ['raft'] },
    burst: { bush: [.96, .62, .30], pot: [.86, .86, .92], rock: [.62, .62, .70], block: [.84, .83, .86], wall: [.90, .70, .48], log: [.86, .84, .86], roller: [.84, .83, .86] },
    chip: { bush: 'bit_cloth', rock: 'bit_stone' },
    dust: [.80, .80, .86], dustE: [.72, .72, .80], bitE: 'bit_stone',
    patch: { mud: { a: [.16, .16, .19], b: [.40, .40, .46], rim: [.46, .46, .52], k: [.05, 0, 1.2, 0] }, ice: { a: [.05, .24, .46], b: [.26, .60, .86], rim: [.62, .66, .78], k: [1, .9, .10, 1] }, water: { a: [.02, .40, .52], b: [.16, .95, 1.10], rim: [.50, .54, .64], k: [1, 1, .22, 0] } },
    water: { deep: [.01, .30, .42], shal: [.10, .80, .95], foam: [.80, 1.0, 1.05], flow: [.012, .020, 0, .6] },
    deco: base(false),
    marks: [{ n: 'rocket', every: 175, e: [6.2, 8.4], sc: 1, big: 3.6, face: 1 }, { n: 'habitat', every: 165, e: [6.6, 8.2], sc: 1, big: 4.4, face: 1 }, { n: 'green', every: 185, e: [5.8, 7.4], sc: 1, big: 3.9, face: 1 }, { n: 'dish', every: 195, e: [6.0, 8.6], sc: 1.15, big: 3.8, face: 1 }],
    fly: [{ n: 'ufo', every: 105, e: [0, 9], y: [5.4, 8.5], sc: [.9, 1.3] }, { n: 'sat', every: 120, e: [2, 18], y: [9, 16], sc: [1.2, 2.0] }, { n: 'comet', every: 130, e: [6, 26], y: [14, 24], sc: [1.3, 2.4] }],
    bits: { k: 'snow', n: 120, sz: [.030, 0, .35, 0], drift: [.10, -.12, .06], a: [.8, .8, .9], b: [.6, .6, .8] },
    night: {
      light: { sun: [-.12, .60, .79], sunC: [.42, .72, 1.25], sky: [.085, .13, .30], ground: [.10, .13, .20], expo: 1.02, fogC: [.030, .055, .150], fogS: [.10, .20, .34], fogP: [.0085, 18, 4, .92], glow: 2.0, halo: 1.15, pool: .40, fill: .34 },
      sky: { low: [.030, .070, .190], hills: [{ h: .13, y: .020, c1: [.045, .070, .17], c2: [.060, .095, .20], freq: 3.2, pow: 1.7, teeth: .008, glow: [.05, .09, .14] }, { h: .055, y: .010, c1: [.050, .075, .19], c2: [.080, .120, .24], freq: 4.6, pow: 1.3, teeth: .005, glow: [.05, .09, .14] }] },
      deco: base(true),
      bits: { k: 'fly', n: 120, sz: [.15, 0, 1.0, 0], drift: [.06, .04, .05], a: [.45, .95, 1], b: [.86, .66, 1], glow: 1.6 },
    },
  };
})();
