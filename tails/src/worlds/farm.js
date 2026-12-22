/* Spring farm: light, colours, what grows where, and which shape stands for which role. Colours are linear light. */
(TT.WORLDS = TT.WORLDS || {}).farm = {
  zh: '春天农场', en: 'Spring Farm',
  light: { sun: [-.52, .56, .46], sunC: [1.46, 1.22, .90], sky: [.40, .52, .70], ground: [.27, .26, .15], expo: .84, fogC: [.60, .74, .86], fogS: [1.0, .88, .66], fogP: [.0062, 22, 4, .92], wind: [.6, .3], bend: .00055 },
  sky: { top: [.13, .33, .68], mid: [.33, .57, .84], low: [.80, .87, .88], cl: [.95, .85, .50, .0022], cloudA: [1.12, 1.08, 1.0], cloudB: [.60, .70, .84], hills: [{ h: .17, y: .015, c1: [.40, .56, .60], c2: [.42, .60, .66], freq: 1.5, pow: 1.4 }, { h: .11, y: .008, c1: [.30, .46, .34], c2: [.30, .48, .36], freq: 2.6, pow: 1.2, teeth: .006 }, { h: .06, y: .004, c1: [.24, .40, .16], c2: [.26, .42, .17], freq: 3.6, pow: 1, teeth: .010 }] },
  land: { hill: 11, rough: 2.0, ditch: .10, lip: .06 },
  ground: { a: [.62, .80, .42], b: [.98, 1.02, .52], road: [1, .97, .92], edge: [.80, .76, .66], ragged: 1.25, roadSize: 5, landSize: 5, bump: .10 },
  grass: { tipA: [.26, .40, .06], tipB: [.52, .56, .13], root: [.055, .10, .022], size: .42, dense: 1, wide: 12 },
  roles: { rock: ['rock0', 'rock1', 'rock2', 'rock3'], block: ['block0', 'block1', 'block2', 'block3'], wall: ['wall0', 'wall1', 'wall2', 'wall3'], rail: ['rail'], log: ['log0', 'log1'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot2', 'pot3'], roller: ['roller'], walker: ['hen', 'chick'], swing: ['swing'], frame: ['frame'], mud: ['mud'], ice: ['water'], water: ['water'], boost: ['boost'], ramp: ['ramp'] },
  burst: { bush: [.86, .68, .32], pot: [.76, .42, .29], rock: [.6, .56, .5], block: [.86, .68, .32], wall: [.8, .7, .55], log: [.5, .38, .26], roller: [.86, .68, .32] },
  /* scenery. n = shapes, per = how many for every 10 steps of road (both sides), e = distance from the road's edge, sc = size, big = keeps others away */
  deco: [
    { n: ['treeA', 'treeA', 'treeB'], per: .62, e: [2.6, 8], sc: [.9, 1.3], big: 2.4, shade: 2.6, clump: .5 }, { n: ['treeB', 'treeA', 'treeC', 'treeC'], per: 1.25, e: [8, 24], sc: [1, 1.6], big: 2.6, shade: 2.8, clump: .5 }, { n: ['treeB', 'treeC'], per: 1.3, e: [24, 48], sc: [1.2, 1.9], big: 3, clump: .6 },
    { n: ['bushA', 'bushB'], per: .8, e: [1.1, 6], sc: [.7, 1.25], big: .8, shade: 1 }, { n: ['stone', 'rock0', 'rock3'], per: .35, e: [.8, 7], sc: [.5, 1.1], big: .7, tilt: .2 }, { n: ['shroom'], per: .35, e: [.35, 2.4], sc: [.8, 1.3], near: 1 },
    { n: ['daisy', 'poppy', 'tulip', 'blue'], per: 5.2, e: [.15, 2.6], sc: [.8, 1.2], near: 1, clump: .8, same: 9 }, { n: ['daisy', 'poppy', 'tulip'], per: 3, e: [2.4, 9], sc: [1, 1.5], near: 1, clump: .8, same: 14 },
    { n: ['wall0', 'wall2'], row: 3.8, e: [3.4, 3.4], runs: [24, 60, .30], sc: [1, 1], turn: 90, same: 60 }, { n: ['scarecrow'], per: .06, e: [3.4, 7], sc: [1, 1.1], big: 1.5, face: 1 }, { n: ['sign'], per: .09, e: [.7, 1.4], sc: [1, 1.1], big: .6, face: 1 }, { n: ['block0', 'bush0', 'block1'], per: .30, e: [3, 11], sc: [1, 1.3], big: 1.6, shade: 1.4 },
  ],
  marks: [{ n: 'barn', every: 170, e: [11, 15], sc: 1, big: 8, face: 1 }, { n: 'mill', every: 210, e: [12, 20], sc: 1.15, big: 5, face: 1, spin: 'sails', at: [0, 5.9, -2.15], rate: .5 }], fly: [{ n: 'balloon', every: 190, e: [16, 34], y: [11, 18], sc: [.9, 1.3] }],
  bits: 'petal',
};
