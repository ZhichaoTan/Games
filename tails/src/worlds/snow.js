/* Snowy Christmas: a late winter afternoon. Low golden-pink sun, long blue shadows, the lamps are already lit. Colours are linear light. */
(TT.WORLDS = TT.WORLDS || {}).snow = {
  zh: '圣诞雪地', en: 'Snowy Christmas',
  light: { sun: [-.66, .37, .46], sunC: [2.45, 1.42, .72], sky: [.25, .37, .68], ground: [.33, .33, .44], expo: .82, fogC: [.55, .58, .84], fogS: [1.10, .68, .46], fogP: [.0064, 20, 4, .93], wind: [.35, .2], bend: .00055 },
  /* the hills run from c1 (14 below the horizon, hidden) to c2 (their top): c1 is chosen so that what one sees fades into mist at the foot */
  sky: { top: [.070, .17, .46], mid: [.36, .38, .70], low: [1.05, .62, .46], cl: [.95, .80, .480, .006], cloudA: [1.22, .70, .56], cloudB: [.42, .37, .62], hills: [{ h: .235, y: .024, c1: [-.20, .12, .70], c2: [1.02, .74, .72], freq: 3.0, pow: 1.5, teeth: .012, glow: [.20, .08, .0] }, { h: .066, y: .012, c1: [.16, .27, .58], c2: [.50, .50, .77], freq: 3.7, pow: 1.4, teeth: .003, glow: [.18, .08, .0] }, { h: .030, y: .010, c1: [1.10, 1.05, 1.45], c2: [.19, .28, .40], freq: 4.4, pow: .9, teeth: .017, glow: [.10, .04, .0] }] },
  land: { hill: 10, rough: 2.2, ditch: .04, lip: .20 },
  ground: { a: [.94, .97, 1.02], b: [1.02, 1.0, .99], road: [.99, .98, .985], edge: [.82, .84, .92], ragged: 1.0, roadSize: 5, landSize: 5, bump: 1.7, rut: [.8, .46, .30, 0] },
  grass: { tipA: [.62, .42, .17], tipB: [.78, .60, .30], root: [.34, .27, .22], size: .40, dense: .30, wide: 9, mask: (s, x, n) => n > .60 },
  roles: { rock: ['rock0', 'rock1', 'rock2', 'rock3'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller'], walker: ['penguin', 'pchick'], swing: ['swing', 'swing1'], frame: ['frame'], ramp: ['ramp'] },
  burst: { bush: [.90, .94, 1.0], pot: [.90, .93, 1.0], rock: [.82, .86, .94], block: [.88, .91, .98], wall: [.88, .91, .98], log: [.88, .91, .98], roller: [.92, .95, 1.0] },
  chip: { rock: 'bit_snow', block: 'bit_wood', wall: 'bit_wood', log: 'bit_snow', bush: 'bit_snow', pot: 'bit_cloth', roller: 'bit_snow' },
  dust: [.86, .89, .97], dustE: [.93, .95, 1.0], bitE: 'bit_snow',
  patch: { ice: { a: [.07, .27, .42], b: [.30, .58, .74], rim: [.80, .90, .97], k: [1, .9, .10, 1] }, water: { a: [.030, .075, .11], b: [.08, .15, .20], rim: [.60, .66, .74], k: [1, 1, .22, 0] }, mud: { a: [.085, .062, .050], b: [.26, .21, .18], rim: [.42, .38, .37], k: [.75, .40, 1, 0] } },
  water: { deep: [.020, .085, .13], shal: [.12, .30, .38], foam: [.88, .94, 1.0], flow: [.018, .030, 0, 1] },
  deco: [
    { n: ['lamp'], row: 17, e: [1.25, 1.25], runs: [60, 120, .55], sc: [1, 1] }, { n: ['fenced', 'walled', 'fenced'], row: 3.8, e: [3.5, 3.5], runs: [22, 56, .34], sc: [1, 1], same: 50 },
    { n: ['firC', 'firA', 'firC'], per: .66, e: [2.5, 7.5], sc: [.85, 1.2], big: 1.4, shade: 1.9, clump: .5 }, { n: ['firA', 'firB', 'birch', 'firA', 'firB'], per: 1.0, e: [7, 14], sc: [.95, 1.4], big: 2.1, shade: 2.4, clump: .45 },
    /* further out the light firs do */
    { n: ['firA.far', 'firB.far', 'firA.far', 'birch.far', 'firB.far'], per: 1.55, e: [14, 25], sc: [1, 1.5], big: 2.1, shade: 2.4, clump: .5 }, { n: ['firB.far', 'firA.far'], per: 5.0, e: [24, 52], sc: [1.1, 1.9], big: 2.2, clump: .55 },
    { n: ['snowman', 'deer', 'parcels', 'sled', 'stump'], per: .26, e: [1.9, 6], sc: [.95, 1.15], big: 1.2, shade: 1, face: 1 }, { n: ['sign'], per: .09, e: [.7, 1.4], sc: [1, 1.1], big: .6, face: 1 }, { n: ['stone', 'rock0', 'rock3', 'stone'], per: .40, e: [.9, 9], sc: [.55, 1.15], big: .9, tilt: .15 }, { n: ['block0'], per: .10, e: [3, 8], sc: [.9, 1.1], big: 1.4, face: 1 },
    { n: ['mound'], per: 1.1, e: [1.6, 14], sc: [.6, 1.5], big: .5 }, { n: ['bush1'], per: .35, e: [1.2, 6], sc: [.7, 1.1], big: .8, shade: 1 },
    { n: ['berry', 'tuft', 'holly', 'berry', 'shroom'], per: 2.7, e: [.25, 2.8], sc: [.8, 1.25], near: 1, clump: .7, same: 9 }, { n: ['tuft', 'berry', 'holly'], per: 1.0, e: [2.6, 9], sc: [1, 1.5], near: 1, clump: .7, same: 14 },
  ],
  marks: [{ n: 'xmas', every: 175, e: [6.5, 9.5], sc: 1, big: 4.4 }, { n: 'cabin', every: 150, e: [9.5, 13], sc: 1, big: 6.6, face: 1 }, { n: 'stall', every: 190, e: [3.8, 5.2], sc: 1, big: 3.2, face: 1 }],
  fly: [{ n: 'sleigh', every: 230, e: [13, 28], y: [9, 14], sc: [.95, 1.25] }, { n: 'balloon', every: 250, e: [18, 36], y: [11, 18], sc: [.9, 1.3] }],
  bits: { k: 'snow', n: 380, sz: [.075, 0, .35, 0], drift: [.55, -.95, .2], a: [1, .97, .95], b: [.88, .93, 1] },
};
