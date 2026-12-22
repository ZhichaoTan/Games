/* Sunny beach: light, colours, what grows where, and which shape stands for which role. The sea lies on the right, dunes on the left. Colours are linear light. */
(function () {
  'use strict';
  const { sstep, lerp, noise } = TT, SEA = 1, LAND = -1, LEVEL = -.54;                          // the sea is as high as the brooks that cross the road
  /* The shore: distance from the road's edge -> height. Sand, then the water's edge at about 2.6, then a shallow bay where boats, piles and rocks stand */
  const SHORE = [[0, 0], [.5, .02], [1, -.06], [1.8, -.30], [3, -.66], [4.6, -.94], [24, -.94], [29, -2.2], [60, -5]];
  let side = 0;                                                                                  // the side that was asked for last
  const shore = (s, a, y) => { side = SEA; const q = a + (noise(s * .07, 4.2) - .5) * .7 * sstep(.6, 1.8, a); let i = 1; while (i < SHORE.length - 1 && SHORE[i][0] < q) i++; const [x0, y0] = SHORE[i - 1], [x1, y1] = SHORE[i]; return (lerp(y0, y1, Math.min(1, (q - x0) / (x1 - x0))) - y) * sstep(.1, 1.2, a); };
  const dunes = (s, a) => { side = LAND; return sstep(2.2, 9, a) * (.25 + 1.7 * noise(s * .075 + 3, a * .11)) + sstep(9, 26, a) * (.6 + 3.4 * noise(s * .034 + 8, a * .045 + 2)); };
  /* sd = on this side of the road only. (Until TT.dress knows sd itself, things on the wrong side are sunk deep into the ground.) */
  const on = (sd, d) => Object.defineProperty(Object.assign({ sd }, d), 'sink', { get: () => side === sd ? d.low || .04 : 70 });
  (TT.WORLDS = TT.WORLDS || {}).beach = {
    zh: '晴天海边', en: 'Sunny Beach',
    light: { sun: [-.50, .62, .46], sunC: [1.52, 1.32, 1.02], sky: [.44, .60, .82], ground: [.38, .33, .23], expo: .80, fogC: [.62, .82, .94], fogS: [1.0, .94, .80], fogP: [.0056, 26, 4, .92], wind: [.7, .35], bend: .00055 },
    sky: { top: [.07, .27, .70], mid: [.24, .57, .92], low: [.76, .92, .97], cl: [.95, .85, .50, .012], cloudA: [1.16, 1.13, 1.08], cloudB: [.66, .78, .92], hills: [{ h: .095, y: -.030, c1: [.42, .62, .72], c2: [.36, .56, .72], freq: 1.3, pow: 1.5 }, { h: .080, y: -.034, c1: [.36, .58, .58], c2: [.22, .42, .40], freq: 2.3, pow: 1.4, teeth: .003 }, { h: 0, y: .001, c1: [.05, .42, .50], c2: [.26, .60, .78], glow: [.16, .14, .10] }] },
    land: { hill: 6, rough: 1.2, ditch: 0, lip: .07, left: dunes, right: shore },
    sea: { y: LEVEL, from: 1.7, to: 170, sd: SEA },
    water: { deep: [.012, .235, .315], shal: [.13, .54, .50], foam: [.96, .99, .98], flow: [.016, .011, .22, 1] },
    ground: { a: [.92, .90, .86], b: [1.06, 1.04, .98], road: [1, .97, .93], edge: [.78, .72, .62], ragged: .9, roadSize: 5, landSize: 5, bump: 1.5 },
    grass: { tipA: [.33, .40, .12], tipB: [.64, .60, .27], root: [.15, .16, .06], size: .50, dense: .42, wide: 13, mask: (s, x, n) => x < 6.3 && n > .54 },
    roles: { rock: ['rock1', 'rock0', 'rock3', 'rock2'], block: ['block0', 'block1', 'block3', 'block2'], wall: ['wall1', 'wall0', 'wall2', 'wall3'], rail: ['rail'], log: ['log1', 'log0'], bush: ['bush0', 'bush1'], pot: ['pot0', 'pot1', 'pot3', 'pot2'], roller: ['roller', 'roller2'], walker: ['crab', 'crab2'], swing: ['swing'], frame: ['frame'], ramp: ['ramp'] },
    dust: [.80, .67, .48], dustE: [.92, .84, .66], bitE: 'bit_shell', chip: { bush: 'bit_shell', block: 'bit_wood', roller: 'bit_cloth', pot: 'bit_cloth' },
    burst: { bush: [.94, .85, .66], pot: [.92, .66, .48], rock: [.62, .58, .56], block: [.86, .72, .52], wall: [.82, .72, .58], log: [.80, .70, .56], roller: [.95, .62, .46] },
    patch: { mud: { a: [.085, .056, .032], b: [.235, .165, .095], rim: [.21, .145, .082], k: [.80, .52, .8, 0] }, water: { a: [.025, .20, .22], b: [.08, .42, .40], rim: [.34, .27, .17], k: [1, 1, .22, 0] } },
    deco: [
      on(LAND, { n: ['palmA', 'palmC', 'palmB'], per: .50, e: [2.6, 8], sc: [.85, 1.1], big: 2.2, shade: 2.0, clump: .5 }), on(SEA, { n: ['palmA', 'palmC', 'palmB'], per: .34, e: [1.2, 2.1], sc: [.85, 1.05], big: 1.2, shade: 1.6 }), on(LAND, { n: ['palmB', 'palmA', 'palmD', 'palmC'], per: .95, e: [8, 24], sc: [.95, 1.3], big: 2.4, shade: 2.2, clump: .55 }), on(LAND, { n: ['palmB', 'palmA'], per: .85, e: [24, 48], sc: [1.1, 1.5], big: 3, clump: .6 }),
      on(SEA, { n: ['pier'], per: .05, e: [1.9, 2.2], sc: [1, 1], big: 2.6, face: 1, tilt: .001 }), on(LAND, { n: ['cart'], per: .055, e: [2.6, 3.8], sc: [1, 1], big: 2.2, face: 1, tilt: .01, shade: 1.6 }), on(LAND, { n: ['umbA', 'umbB', 'umbC'], per: .42, e: [2.3, 8], sc: [.95, 1.1], big: 1.9, face: 1, shade: 1.5 }), on(SEA, { n: ['umbB', 'umbC', 'umbA'], per: .16, e: [1.5, 1.8], sc: [.95, 1.05], big: 1.5, face: 1, shade: 1.4 }),
      { n: ['palmD', 'hibA', 'hibB', 'shrub', 'agave'], per: .55, e: [1.1, 2.2], sc: [.7, 1.1], big: .8, shade: .9 }, on(LAND, { n: ['hibA', 'shrub', 'palmD', 'hibB', 'agave'], per: 1.1, e: [2, 11], sc: [.8, 1.35], big: .9, shade: 1, clump: .5 }), { n: ['stones', 'rock1', 'drift', 'stones'], per: .42, e: [.9, 3.6], sc: [.5, 1.0], big: .7, tilt: .12 },
      { n: ['shells', 'starfish', 'shells'], per: 1.3, e: [.18, 2.2], sc: [.8, 1.25], near: 1 }, { n: ['tuft', 'oats', 'tuft'], per: 1.7, e: [.3, 2.2], sc: [.75, 1.15], near: 1, clump: .75 }, on(LAND, { n: ['oats', 'tuft'], per: 2.6, e: [2, 12], sc: [.9, 1.4], near: 1, clump: .8 }),
      { n: ['ropes'], row: 3.8, e: [.85, .85], runs: [26, 60, .34], sc: [1, 1], turn: 90 }, { n: ['sign'], per: .09, e: [.7, 1.3], sc: [1, 1.1], big: .6, face: 1 }, on(LAND, { n: ['chair', 'block1', 'pot1', 'bush0'], per: .26, e: [2, 7], sc: [.9, 1.05], big: 1.1, face: 1, shade: .8 }),
    ],
    marks: [{ n: 'lighthouse', every: 300, e: [14, 19], sc: 1.05, big: 5, face: 1 }, { n: 'huts', every: 210, e: [9.5, 12], sc: 1, big: 6.4, face: 1 }, { n: 'boat', every: 105, e: [7, 15], sc: 1.05, big: 2.8, face: 1 }],
    fly: [{ n: 'gulls', every: 62, e: [0, 11], y: [5.2, 8.5], sc: [.8, 1] }, { n: 'kite', every: 120, e: [5, 14], y: [6.5, 9.5], sc: [1, 1.3] }, { n: 'balloon', every: 230, e: [24, 42], y: [12, 19], sc: [.9, 1.2] }],
    bits: { k: 'seed', n: 60, sz: [.045, 0, .6, 0], o: .8 },
  };
})();
