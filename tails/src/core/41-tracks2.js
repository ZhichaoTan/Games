/* The tracks of the third upgrade: three new places (bamboo hills, candy valley, moon base) and one adventure track (sp: 2) for every older place.
   They use the raised paths, the rope ways and the rivers. On the moon everything falls slowly (grav). */
(function (g) {
  'use strict';
  const TT = g.TT, B = ['boxes', 4], GR = .62;
  /* how strongly things fall in a place */
  TT.GRAV = { moon: GR };
  TT.CUPS.push({ id: 'bamboo', zh: '翠竹杯', en: 'Bamboo Cup' }, { id: 'candy', zh: '糖果杯', en: 'Candy Cup' }, { id: 'moon', zh: '月光杯', en: 'Moonlight Cup' });
  TT.TRACKS.push(
    /* ---- adventure tracks of the older places ---- */
    { id: 'farm5', world: 'farm', sp: 2, zh: '磨坊水渠', en: 'Mill Stream', seed: 401, d: .46, width: 9.0,
      path: [[80], [80, 62, 2], [70, 0, -2], [90, -74, 0], [80, 0, 0], [80, 70, 3], [60, -20], [90, -84, -2], [70, 0, -1], [80, 56]],
      plan: [['snacks', 7, 'wave'], ['river', 46], B, ['deck', 3], ['walkers', 4], ['boost'], ['slalom', 4], ['log', 1], B, ['river', 54], ['gate', 2], ['deck', 4], ['snacks', 8, 'pair'], B, ['rollers', 3], ['ramp', 'gap'], ['big'], ['field', 28], ['boost', 2]] },
    { id: 'beach5', world: 'beach', sp: 2, zh: '椰岛滑索', en: 'Palm Zipline', seed: 409, d: .52, width: 9.0,
      path: [[90], [70, -70, 3], [90, 0, 2], [80, 82, 0], [70, 0, -3], [80, -86, 0], [90, 0, 0], [70, 66, -2], [70, -40], [80]],
      plan: [['zip', 38], ['snacks', 7], B, ['slalom', 4], ['water', 2], ['zip', 40], ['boost'], ['crossers', 3], B, ['deck', 3], ['gap', 1], ['walkers', 5], ['snacks', 8, 'wave'], B, ['zip', 38], ['gate', 2], ['big'], ['ramp', 'water'], ['log', 1], ['boost', 2]] },
    { id: 'snow5', world: 'snow', sp: 2, zh: '雪山索道', en: 'Summit Ropeway', seed: 419, d: .58, width: 8.8,
      path: [[70], [80, 60, 6], [90, 0, 5], [80, -88, 0], [60, 0, -5], [80, 80, -3], [90, 0, -4], [80, -72, 2], [60, 34], [80, -30, -2]],
      plan: [['ice', 2], ['deck', 3], B, ['zip', 40], ['slalom', 4], ['boost'], ['rollers', 3], ['ice', 3], B, ['gap', 1], ['swings', 2], ['zip', 42], ['snacks', 8, 'wave'], B, ['deck', 4], ['half'], ['big'], ['crossers', 3], ['log', 2], ['boost', 2]] },
    { id: 'town5', world: 'town', sp: 2, zh: '水乡漂流', en: 'Canal Drift', seed: 421, d: .60, width: 8.6,
      path: [[80], [70, 78, 0], [80, 0, 0], [80, -92, 0], [60, 0, 3], [70, 70, -3], [90, 0, 0], [80, -78, 0], [70, 50], [80]],
      plan: [['gate', 1], ['river', 52], B, ['swings', 2], ['walkers', 5], ['deck', 4], ['boost'], ['slalom', 5], B, ['gap', 2], ['split'], ['snacks', 8, 'wave'], ['river', 60], B, ['log', 2], ['half'], ['big'], ['deck', 3], ['ramp', 'gap'], ['boost', 2]] },
    { id: 'forest5', world: 'forest', sp: 2, zh: '树顶小路', en: 'Treetop Trail', seed: 431, d: .64, width: 8.8,
      path: [[70], [80, -72, 4], [80, 0, 3], [80, 84, 0], [60, 0, -4], [80, -80, 0], [90, 0, 2], [70, 74, -4], [60, -36], [90]],
      plan: [['deck', 4], ['drops', 24], B, ['zip', 38], ['tramp', 2], ['boost'], ['deck', 5], ['spinners', 1], B, ['snacks', 8, 'pair'], ['hoops', 'tramp'], ['zip', 40], ['slalom', 5], B, ['doors', 1], ['deck', 3], ['big'], ['rollers', 3], ['gap', 1], ['boost', 2]] },
    /* ---- bamboo hills ---- */
    { id: 'bamboo1', world: 'bamboo', zh: '竹林晨雾', en: 'Misty Grove', seed: 503, d: .24, width: 9.2,
      path: [[90], [90, 50, 2], [70, 0, 2], [90, -64, 0], [70, 0, -3], [90, 46, -1], [70], [90, -58, 2], [70, 30, -2], [70]],
      plan: [['snacks', 7, 'wave'], ['gate', 1], ['deck', 3], B, ['slalom', 3], ['walkers', 4], ['boost'], ['field', 28, ['bush', 'pot', 'rock', 'bush']], B, ['log', 1], ['river', 42], ['snacks', 8, 'pair'], ['ramp'], B, ['swings', 2], ['big'], ['slalom', 4], ['boost', 2]] },
    { id: 'bamboo2', world: 'bamboo', zh: '溪谷漂流', en: 'River Gorge', seed: 509, d: .48, width: 8.8,
      path: [[70], [80, -76, -3], [70, 0, -2], [90, 88, 0], [80, 0, 0], [80, -82, 2], [60, 30, 3], [90, 94, 0], [60, 0, -2], [80, -70, -1], [60]],
      plan: [['slalom', 4], ['river', 50], B, ['gate', 2], ['walkers', 5], ['boost'], ['gap', 1], ['deck', 4], ['snacks', 8, 'wave'], B, ['field', 30], ['river', 58], ['half'], ['swings', 2], B, ['log', 2], ['big'], ['ramp', 'gap'], ['slalom', 5], ['boost', 2]] },
    { id: 'bamboo3', world: 'bamboo', zh: '云上栈道', en: 'Cloud Walkway', seed: 521, d: .66, width: 8.4,
      path: [[60], [80, 64, 7], [60, -30, 6], [80, 0, 4], [90, -92, 0], [60, 0, -5], [80, 80, -4], [80, 0, -5], [80, -74, 3], [60, 40, -3], [70, -50, -2], [50]],
      plan: [['gate', 1], ['deck', 4], B, ['rollers', 3], ['zip', 38], ['boost'], ['swings', 3], ['deck', 5], B, ['gap', 1], ['crossers', 3], ['zip', 40], ['snacks', 8, 'wave'], ['slalom', 5], B, ['half'], ['field', 30], ['big'], ['log', 2], B, ['gate', 2], ['boost', 2]] },
    { id: 'bamboo4', world: 'bamboo', sp: 1, zh: '熊猫游园会', en: 'Panda Fair', seed: 541, d: .58, width: 9.0,
      path: [[60], [90, 84, 2], [60, 0, 3], [80, -90, 0], [70, 0, -4], [90, 88, 0], [60, -30], [90, -82, 2], [60, 0, 2], [80, 66, -4], [70]],
      plan: [['tramp', 2], ['hoops', 'ramp'], B, ['spinners', 2], ['belts', 2], ['boost'], ['cannon'], ['snacks', 8, 'wave'], B, ['doors', 2], ['fans', 1], ['deck', 3], ['drops', 24], B, ['hoops', 'tramp'], ['spinners', 1], ['big'], ['walkers', 4], ['belts', 2], B, ['ramp', 'mud'], ['boost', 2]] },
    { id: 'bamboo5', world: 'bamboo', sp: 2, zh: '萤光竹夜', en: 'Glowing Bamboo Night', seed: 547, d: .72, width: 8.6, night: 1,
      path: [[70], [80, -88, 3], [80, 0, 2], [80, 92, 0], [60, 0, -5], [90, -86, 0], [80, 0, 0], [80, 84, 4], [50, -30, -2], [90, -70, -2], [60]],
      plan: [['field', 28], ['zip', 38], B, ['swings', 3], ['river', 56], ['boost'], ['deck', 5], ['rollers', 3], B, ['gap', 2], ['snacks', 8, 'wave'], ['slalom', 5], ['river', 50], B, ['split'], ['crossers', 3], ['big'], ['zip', 38], ['gate', 2], ['boost', 2]] },
    /* ---- candy valley ---- */
    { id: 'candy1', world: 'candy', zh: '饼干大道', en: 'Biscuit Avenue', seed: 601, d: .24, width: 9.4,
      path: [[90], [90, -52, 1], [70, 0, 1], [100, 66, 0], [60, 0, -2], [90, -60, 0], [70, 0, 2], [90, 54, -1], [60, -24, -1], [70]],
      plan: [['snacks', 8, 'pair'], ['field', 28, ['pot', 'bush', 'pot', 'block']], B, ['ramp'], ['slalom', 3], ['deck', 3], ['boost'], ['walkers', 4], B, ['log', 1], ['snacks', 8, 'wave'], ['mud', 2], ['gate', 1], B, ['hoops', 'ramp'], ['big'], ['crossers', 2], ['slalom', 4], ['boost', 2]] },
    { id: 'candy2', world: 'candy', zh: '草莓奶河', en: 'Strawberry Milk River', seed: 607, d: .48, width: 9.0,
      path: [[70], [80, 80, 0], [80, 0, -2], [90, -96, 0], [60, 0, 3], [80, 74, 0], [80, 0, -3], [90, -88, 0], [50, 30, 2], [80, 64], [60]],
      plan: [['gate', 2], ['river', 52], B, ['deck', 4], ['rollers', 3], ['boost'], ['water', 3], ['half'], ['snacks', 8, 'wave'], B, ['tramp', 2], ['slalom', 4], ['river', 58], ['walkers', 5], B, ['gap', 1], ['swings', 2], ['big'], ['log', 2], ['ramp', 'water'], ['boost', 2]] },
    { id: 'candy3', world: 'candy', zh: '棒棒糖山', en: 'Lollipop Hill', seed: 613, d: .66, width: 8.4,
      path: [[60], [80, -60, 7], [60, 30, 5], [80, 0, 3], [80, 92, 0], [70, 0, -6], [80, -84, -4], [80, 0, 2], [80, 78, 4], [60, 0, -5], [80, -66, -4], [50]],
      plan: [['slalom', 4], ['deck', 4], B, ['zip', 38], ['swings', 2], ['boost'], ['rollers', 3], ['gap', 2], B, ['deck', 5], ['crossers', 3], ['snacks', 8, 'wave'], ['zip', 40], ['mud', 3], B, ['split'], ['log', 2], ['big'], ['half'], ['gate', 2], ['boost', 2]] },
    { id: 'candy4', world: 'candy', sp: 1, zh: '糖果派对', en: 'Candy Party', seed: 617, d: .58, width: 9.2,
      path: [[70], [90, 86, 2], [60, 0, 3], [80, -92, 0], [60, 0, -4], [90, 80, 1], [60, -36], [80, -78, -2], [70, 0, 2], [80, 70, -2], [60]],
      plan: [['belts', 2], ['tramp', 2], B, ['cannon'], ['hoops', 'tramp'], ['boost'], ['spinners', 2], ['drops', 26], B, ['doors', 1], ['snacks', 8, 'pair'], ['fans', 2], ['tramp', 2], B, ['hoops', 'ramp'], ['deck', 3], ['big'], ['belts', 2], ['spinners', 1], ['boost', 2]] },
    { id: 'candy5', world: 'candy', sp: 2, zh: '夜光甜品屋', en: 'Midnight Patisserie', seed: 619, d: .74, width: 8.6, night: 1,
      path: [[70], [70, -82, 2], [80, 0, 3], [80, 94, 0], [80, 0, -4], [80, -90, 0], [60, 0, 3], [90, 86, 0], [80, 0, -4], [70, -70], [70]],
      plan: [['deck', 4], ['rollers', 3], B, ['river', 56], ['spinners', 1], ['boost'], ['zip', 40], ['swings', 3], B, ['slalom', 5], ['snacks', 8, 'wave'], ['deck', 5], ['gap', 2], B, ['drops', 28], ['river', 48], ['big'], ['crossers', 3], ['half'], ['boost', 2]] },
    /* ---- moon base ---- */
    { id: 'moon1', world: 'moon', zh: '月面漫步', en: 'Moonwalk', seed: 701, d: .26, width: 9.6, grav: GR,
      path: [[90], [90, 46, 2], [70, 0, 2], [90, -58, 0], [70, 0, -3], [100, 62, 0], [60], [90, -52, 1], [70, 0, -2], [70]],
      plan: [['snacks', 7, 'wave'], ['ramp'], ['slalom', 3], B, ['log', 1], ['walkers', 4], ['boost'], ['field', 30, ['pot', 'bush', 'rock', 'pot']], B, ['hoops', 'ramp'], ['snacks', 8, 'pair'], ['deck', 3], ['gate', 1], B, ['gap', 1], ['big'], ['ramp', 'mud'], ['slalom', 4], ['boost', 2]] },
    { id: 'moon2', world: 'moon', zh: '环形山', en: 'Crater Rim', seed: 709, d: .50, width: 9.0, grav: GR,
      path: [[60], [110, 118, 3], [60, 0, 0], [110, 112, 0], [60, 0, -4], [100, -104, 0], [70, 0, 4], [100, -98, 0], [50, 0, -3], [70, 40]],
      plan: [['gate', 1], ['rollers', 3], B, ['deck', 4], ['gap', 1], ['boost'], ['crossers', 3], ['hoops', 'ramp'], ['snacks', 8, 'wave'], B, ['log', 2], ['field', 32], ['ice', 3], ['deck', 3], B, ['tramp', 2], ['walkers', 5], ['big'], ['ramp', 'gap'], ['slalom', 4], ['boost', 2]] },
    { id: 'moon3', world: 'moon', zh: '地出之路', en: 'Earthrise Road', seed: 719, d: .68, width: 8.6, grav: GR,
      path: [[60], [80, -70, 6], [80, 0, 5], [80, 88, 0], [60, 0, -6], [80, -90, 0], [80, 0, 3], [70, 76, 3], [60, 0, -6], [80, -82, 0], [60, 36], [50]],
      plan: [['slalom', 4], ['zip', 38], B, ['gap', 2], ['swings', 2], ['boost'], ['deck', 5], ['rollers', 3], B, ['ramp', 'gap'], ['zip', 40], ['crossers', 3], ['snacks', 8, 'wave'], B, ['half'], ['log', 2], ['big'], ['doors', 1], ['field', 32], ['gate', 2], ['boost', 2]] },
    { id: 'moon4', world: 'moon', sp: 1, zh: '太空游乐场', en: 'Space Fair', seed: 727, d: .60, width: 9.2, grav: GR,
      path: [[70], [90, 80, 0], [60, 0, 3], [80, -88, 0], [70, 0, -3], [90, 92, 0], [60, -30], [90, -84, 2], [60, 0, -2], [80, 70], [60]],
      plan: [['tramp', 2], ['belts', 2], B, ['hoops', 'tramp'], ['doors', 1], ['cannon'], ['boost'], ['spinners', 2], B, ['drops', 28], ['snacks', 8, 'wave'], ['fans', 1], ['hoops', 'ramp'], B, ['tramp', 2], ['spinners', 1], ['big'], ['doors', 2], ['belts', 2], ['boost', 2]] },
    { id: 'moon5', world: 'moon', sp: 2, zh: '星光基地', en: 'Starlight Base', seed: 733, d: .74, width: 8.8, night: 1, grav: GR,
      path: [[70], [80, 90, 2], [80, 0, 2], [80, -86, 0], [70, 0, -4], [80, 82, 0], [90, 0, 3], [70, -78, 0], [60, 0, -3], [90, 88, 0], [50]],
      plan: [['deck', 4], ['drops', 26], B, ['zip', 40], ['log', 2], ['boost'], ['river', 54], ['gap', 1], B, ['doors', 2], ['deck', 5], ['snacks', 8, 'wave'], ['rollers', 3], B, ['tramp', 2], ['zip', 40], ['big'], ['spinners', 1], ['ramp', 'gap'], ['boost', 2]] });
  /* the long road of a giant race: wide, with boxes every now and then and not too much in the way, because the giant throws enough */
  TT.giantTrack = function (world, seed, d) {
    const r = TT.rng((seed || 1) * 31 + 7), path = [[90]], plan = [['snacks', 6], B]; d = d === undefined ? .2 : d; let sd = r.sign(); for (let i = 0; i < 15; i++) { const bend = i % 3 !== 2; path.push([bend ? 90 : 80, bend ? sd * r.r(28, 58) : 0, i % 4 === 1 ? r.r(1, 4) : i % 4 === 3 ? -r.r(1, 4) : 0]); if (bend) sd = -sd; } path.push([80]);
    const small = d > .45 ? ['pot', 'bush', 'rock'] : ['pot', 'bush', 'pot'], extra = [['snacks', 8, 'wave'], ['ramp'], ['snacks', 7, 'pair'], ['log', 1], ['big'], ['mud', 1], ['snacks', 6]]; for (let i = 0; i < 7; i++) plan.push(['field', 22, small], extra[(i + (seed || 0)) % extra.length], B, ['boost'], ['snacks', 7, ['wave', 'pair', ''][i % 3]], ['rest', 8]);
    return { id: 'giant', world, seed: (seed || 1) * 13 + 5, d, width: 9.6, path, plan, grav: TT.GRAV[world] };
  };
})(typeof window !== 'undefined' ? window : globalThis);
