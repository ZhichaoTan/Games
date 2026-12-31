/* The tracks: three in every cup and one special one with the fairground machines. path = [length, turn in degrees (right +), climb, width], plan = the scenes that lie on it (see 15-plan.js).
   Every track has one thing that it is remembered for. */
(function (g) {
  'use strict';
  const TT = g.TT, B = ['boxes', 4];
  TT.CUPS = [{ id: 'farm', zh: '农场杯', en: 'Farm Cup' }, { id: 'beach', zh: '海风杯', en: 'Sea Breeze Cup' }, { id: 'snow', zh: '雪铃杯', en: 'Snow Bell Cup' }, { id: 'town', zh: '桃花杯', en: 'Peach Blossom Cup' }, { id: 'forest', zh: '红叶杯', en: 'Maple Cup' }];
  TT.TRACKS = [
    /* ---- farm ---- */
    { id: 'farm1', world: 'farm', zh: '谷仓小路', en: 'Barn Lane', seed: 11, d: .10, width: 9.4,
      path: [[90], [90, 48, 2], [60, 0, 1], [90, -62, -2], [70], [80, 40, -2], [60, 0, 3], [90, -44, 0], [70, 30, -2], [80]],
      plan: [['snacks', 7], ['gate', 1], ['snacks', 6, 'wave'], B, ['slalom', 3], ['boost'], ['walkers', 4], ['field', 28, ['pot', 'bush', 'rock', 'pot']], B, ['log', 1], ['ramp'], ['snacks', 8, 'pair'], ['slalom', 3], B, ['mud', 2], ['gate', 1], ['big'], ['ramp', 'mud'], B, ['field', 28, ['bush', 'pot', 'rock']], ['boost', 2]] },
    { id: 'farm2', world: 'farm', zh: '花田弯道', en: 'Tulip Bends', seed: 23, d: .34, width: 8.8,
      path: [[70], [80, 70, 2], [40], [90, -95, 0], [60, 20, 3], [70, 80, -3], [50], [100, -110, 0], [60, 0, -2], [80, 74, 2], [60, -40], [70]],
      plan: [['snacks', 6, 'wave'], ['slalom', 4], B, ['log', 1], ['field', 32], ['boost'], ['walkers', 5], ['gate', 2], B, ['rollers', 3], ['snacks', 8, 'wave'], ['split'], ['mud', 3], B, ['ramp', 'gap'], ['half'], ['field', 30], ['swings', 2], B, ['slalom', 4], ['boost', 2]] },
    { id: 'farm3', world: 'farm', zh: '风车大坡', en: 'Windmill Hill', seed: 37, d: .58, width: 8.4,
      path: [[60], [80, 40, 7], [60, -30, 6], [70, 60, 0], [70, 0, -7], [90, -90, -4], [50, 0, 5], [80, 85, 5], [60, 0, -6], [90, -70, -3], [70, 50, 2], [70, 0, -2]],
      plan: [['gate', 1], ['slalom', 4], B, ['rollers', 3], ['log', 2], ['snacks', 8, 'wave'], ['boost', 2], ['ramp', 'gap'], ['crossers', 3], B, ['field', 36], ['gap', 1], ['swings', 2], ['split'], B, ['walkers', 5], ['rollers', 3], ['big'], ['half'], ['gate', 2], B, ['ramp', 'mud'], ['slalom', 5], ['boost']] },
    /* ---- beach ---- */
    { id: 'beach1', world: 'beach', zh: '沙滩早晨', en: 'Morning Sands', seed: 41, d: .20, width: 9.6,
      path: [[90], [110, 40, 0], [60], [100, -55, 1], [70, 0, 0], [110, 50, -1], [70], [110, -48, 0], [90]],
      plan: [['snacks', 8, 'wave'], ['field', 28, ['pot', 'pot', 'bush', 'rock']], B, ['water', 2], ['slalom', 3], ['walkers', 4], ['boost'], ['log', 1], B, ['ramp', 'water'], ['snacks', 8, 'pair'], ['crossers', 2], ['gate', 1], B, ['field', 30, ['rock', 'pot', 'bush', 'block']], ['big'], ['ramp'], ['walkers', 5], B, ['slalom', 4], ['boost', 2]] },
    { id: 'beach2', world: 'beach', zh: '椰林栈道', en: 'Palm Boardwalk', seed: 53, d: .42, width: 8.4,
      path: [[60], [80, 80, 2], [50], [80, -80, 0], [40, 0, 3], [80, 90, 0], [50, 0, -3], [90, -100, 0], [60, 30], [80, 70, -2], [70, -60], [70]],
      plan: [['slalom', 4], ['snacks', 7, 'wave'], B, ['gate', 2], ['gap', 1], ['swings', 2], ['boost'], ['field', 32], B, ['log', 2], ['ramp', 'gap'], ['split'], ['crossers', 3], B, ['mud', 3], ['walkers', 5], ['half'], ['snacks', 8, 'pair'], B, ['gap', 2], ['slalom', 5], ['boost', 2]] },
    { id: 'beach3', world: 'beach', zh: '浪花湾', en: 'Breaker Bay', seed: 61, d: .62, width: 8.2,
      path: [[60], [90, -70, 4], [60, 40, 4], [90, 110, 0], [60, 0, -6], [90, -90, -2], [60, 60], [80, -50, 5], [80, 90, 0], [70, 0, -5], [80, -60], [60]],
      plan: [['field', 30], B, ['rollers', 3], ['ramp', 'gap'], ['gate', 2], ['water', 3], ['boost'], ['crossers', 3], B, ['slalom', 5], ['gap', 2], ['swings', 3], ['snacks', 8, 'wave'], ['split'], B, ['rollers', 3], ['half'], ['big'], ['log', 2], ['field', 34], B, ['ramp', 'water'], ['gate', 2], ['boost', 2]] },
    /* ---- snow ---- */
    { id: 'snow1', world: 'snow', zh: '雪松林', en: 'Snowy Pines', seed: 71, d: .26, width: 9.2,
      path: [[80], [90, 55, 3], [60, 0, 2], [90, -65, 0], [60, 0, -4], [100, 70, -1], [60], [90, -60, 2], [60, 30, -2], [90]],
      plan: [['snacks', 7], ['gate', 1], ['slalom', 3], B, ['ice', 2], ['walkers', 4], ['log', 1], ['boost'], ['field', 30, ['bush', 'rock', 'pot', 'bush']], B, ['ramp'], ['snacks', 8, 'wave'], ['crossers', 2], ['slalom', 4], B, ['ice', 2], ['big'], ['ramp', 'mud'], ['walkers', 5], B, ['gate', 2], ['boost', 2]] },
    { id: 'snow2', world: 'snow', zh: '冰湖边', en: 'Frozen Lake', seed: 83, d: .48, width: 9.0,
      path: [[60], [110, 100, 0], [50], [110, -110, 0], [60, 0, 2], [90, 80, -2], [60, -30], [100, 100, 0], [50], [80, -70, 2], [70, 0, -2]],
      plan: [['ice', 3], ['snacks', 7, 'wave'], B, ['slalom', 4], ['rollers', 3], ['ice', 3], ['log', 1], ['boost'], B, ['field', 32], ['gap', 1], ['swings', 2], ['ice', 3], ['ramp', 'gap'], B, ['walkers', 6], ['split'], ['crossers', 3], ['ice', 3], B, ['half'], ['field', 30], ['boost', 2]] },
    { id: 'snow3', world: 'snow', zh: '灯火小镇', en: 'Village Lights', seed: 97, d: .68, width: 8.0,
      path: [[60], [70, -60, 5], [50, 0, 4], [80, 95, 0], [50, 0, -5], [80, -95, -3], [60, 40, 4], [80, 80, 3], [60, 0, -7], [90, -100, 0], [70, 60, -1], [70]],
      plan: [['gate', 2], ['slalom', 5], B, ['swings', 3], ['log', 2], ['boost'], ['rollers', 3], ['ramp', 'gap'], B, ['crossers', 3], ['ice', 3], ['field', 36], ['split'], ['gap', 2], B, ['half'], ['walkers', 6], ['big'], ['rollers', 3], ['slalom', 5], B, ['ramp', 'mud'], ['gate', 2], ['boost', 2]] },
    /* ---- town by the water ---- */
    { id: 'town1', world: 'town', zh: '石桥流水', en: 'Stone Bridges', seed: 103, d: .32, width: 8.8,
      path: [[70], [80, 60, 0], [40, 0, 4], [40, 0, -4], [90, -80, 0], [60], [80, 70, 0], [40, 0, 4], [40, 0, -4], [90, -70, 0], [60, 40], [80]],
      plan: [['snacks', 7, 'wave'], ['gate', 1], ['walkers', 5], B, ['gap', 1], ['slalom', 4], ['boost'], ['field', 30, ['pot', 'rock', 'pot', 'bush']], ['gap', 1], B, ['log', 1], ['ramp', 'gap'], ['snacks', 8, 'pair'], ['swings', 2], ['water', 2], B, ['slalom', 4], ['big'], ['crossers', 2], ['gap', 2], B, ['walkers', 5], ['boost', 2]] },
    { id: 'town2', world: 'town', zh: '桃花巷', en: 'Peach Alley', seed: 113, d: .54, width: 7.8,
      path: [[60], [60, 85, 0], [40], [60, -85, 1], [50, 0, 2], [70, -80, 0], [40, 0, -3], [70, 95, 0], [50], [60, -70, 2], [60, 75, -2], [50, 0], [60, -60], [70]],
      plan: [['slalom', 4], ['walkers', 5], B, ['gate', 2], ['half'], ['snacks', 8, 'wave'], ['swings', 3], ['boost'], ['gap', 1], B, ['field', 34], ['split'], ['log', 2], ['crossers', 3], B, ['ramp', 'gap'], ['mud', 2], ['gate', 2], ['big'], ['slalom', 5], B, ['swings', 2], ['half'], ['boost', 2]] },
    { id: 'town3', world: 'town', zh: '灯会之夜', en: 'Lantern Night', seed: 127, d: .74, width: 7.8, night: 1,
      path: [[60], [70, -80, 3], [40, 0, 4], [40, 0, -4], [70, 90, 0], [50, 0, 2], [80, -100, 0], [50, 0, -4], [80, 80, 2], [40, 0, 4], [40, 0, -5], [80, -80, 0], [60, 60], [70]],
      plan: [['swings', 2], ['slalom', 5], B, ['rollers', 3], ['gate', 2], ['gap', 2], ['boost'], ['crossers', 3], ['field', 36], B, ['ramp', 'gap'], ['half'], ['split'], ['snacks', 8, 'wave'], ['swings', 3], B, ['rollers', 3], ['log', 2], ['walkers', 6], ['big'], ['gate', 2], ['slalom', 5], B, ['ramp', 'water'], ['gap', 1], ['boost', 2]] },
    /* ---- forest ---- */
    { id: 'forest1', world: 'forest', zh: '落叶小径', en: 'Leafy Path', seed: 211, d: .24, width: 9.2,
      path: [[80], [90, 58, 2], [60, 0, 3], [90, -70, 0], [60, 0, -3], [90, 64, -2], [60], [90, -56, 2], [70, 30, -2], [80]],
      plan: [['snacks', 7, 'wave'], ['gate', 1], B, ['hoops', 'ramp'], ['slalom', 3], ['drops', 22], ['boost'], ['walkers', 4], B, ['tramp', 2], ['field', 28, ['bush', 'pot', 'rock', 'bush']], ['snacks', 8, 'pair'], ['log', 1], B, ['spinners', 1], ['big'], ['ramp', 'mud'], ['slalom', 4], ['boost', 2]] },
    { id: 'forest2', world: 'forest', zh: '蘑菇谷', en: 'Mushroom Hollow', seed: 223, d: .46, width: 8.6,
      path: [[60], [80, -84, -4], [50, 0, -4], [90, 96, 0], [50, 0, 3], [80, -70, 4], [60, 40], [90, -96, 0], [60, 0, 3], [80, 78, -2], [60]],
      plan: [['slalom', 4], ['tramp', 2], B, ['drops', 28], ['boost'], ['gap', 1], ['doors', 1], ['snacks', 8, 'wave'], B, ['cannon'], ['rollers', 3], ['hoops', 'tramp'], ['split'], B, ['field', 32], ['spinners', 2], ['big'], ['half'], ['mud', 3], B, ['ramp', 'gap'], ['boost', 2]] },
    { id: 'forest3', world: 'forest', zh: '萤火之夜', en: 'Firefly Night', seed: 239, d: .68, width: 8.2, night: 1,
      path: [[60], [80, 92, 3], [50, 0, 5], [80, -100, 0], [50, 0, -6], [90, 88, -2], [50, -30], [80, -90, 4], [60, 0, -4], [90, 104, 0], [60, -40], [60]],
      plan: [['field', 30], B, ['spinners', 2], ['drops', 30], ['gap', 2], ['boost'], ['doors', 2], ['swings', 2], B, ['hoops', 'ramp'], ['crossers', 3], ['tramp', 2], ['snacks', 8, 'wave'], ['slalom', 5], B, ['cannon'], ['half'], ['fans', 1], ['log', 2], ['big'], B, ['rollers', 3], ['ramp', 'gap'], ['gate', 2], ['boost', 2]] },
    /* ---- the special ones ---- */
    { id: 'farm4', world: 'farm', sp: 1, zh: '农场嘉年华', en: 'Barnyard Carnival', seed: 307, d: .44, width: 9.0,
      path: [[70], [90, -72, 2], [50, 0, 4], [80, 90, 0], [50, 0, -5], [90, -80, 2], [60, 30], [100, 84, -2], [60, 0, 2], [80, -60, -3], [70]],
      plan: [['snacks', 7, 'wave'], ['tramp', 2], B, ['belts', 2], ['hoops', 'tramp'], ['spinners', 1], ['boost'], ['fans', 1], B, ['cannon'], ['doors', 1], ['snacks', 8, 'pair'], ['spinners', 2], B, ['drops', 26], ['hoops', 'ramp'], ['tramp', 2], ['big'], B, ['belts', 2], ['doors', 1], ['boost', 2]] },
    { id: 'beach4', world: 'beach', sp: 1, zh: '海边游乐场', en: 'Seaside Fair', seed: 311, d: .50, width: 9.0,
      path: [[60], [90, 84, 0], [60, 0, 2], [90, -94, 0], [60, 0, -2], [80, 70, 3], [60, -30], [90, 90, -3], [50], [90, -86, 2], [70]],
      plan: [['fans', 1], ['snacks', 7, 'wave'], B, ['hoops', 'ramp'], ['spinners', 2], ['water', 2], ['cannon'], B, ['belts', 3], ['tramp', 2], ['boost'], ['doors', 2], ['crossers', 3], B, ['drops', 26], ['hoops', 'tramp'], ['big'], ['fans', 1], B, ['spinners', 1], ['ramp', 'water'], ['boost', 2]] },
    { id: 'snow4', world: 'snow', sp: 1, zh: '冰雪大马戏', en: 'Snow Circus', seed: 331, d: .56, width: 9.0,
      path: [[60], [90, -86, 3], [60, 0, 5], [80, 92, 0], [60, 0, -6], [90, -90, -2], [50, 30], [90, 80, 3], [60, 0, -3], [80, -74], [60]],
      plan: [['ice', 2], ['tramp', 2], B, ['doors', 1], ['hoops', 'ramp'], ['ice', 3], ['spinners', 1], ['boost'], B, ['cannon'], ['rollers', 3], ['belts', 2], ['snacks', 8, 'wave'], ['tramp', 2], B, ['spinners', 2], ['drops', 24], ['big'], ['doors', 2], B, ['hoops', 'tramp'], ['ramp', 'gap'], ['boost', 2]] },
    { id: 'town4', world: 'town', sp: 1, zh: '庙会大冒险', en: 'Temple Fair', seed: 347, d: .64, width: 8.6, night: 1,
      path: [[60], [80, 88, 2], [50, 0, 4], [80, -96, 0], [50, 0, -5], [90, 86, 3], [50, -36], [80, -88, -2], [60, 0, 3], [90, 90, -2], [60]],
      plan: [['spinners', 1], ['hoops', 'tramp'], B, ['belts', 2], ['swings', 2], ['doors', 2], ['boost'], ['cannon'], B, ['fans', 2], ['tramp', 2], ['gap', 1], ['spinners', 2], ['snacks', 8, 'wave'], B, ['drops', 28], ['hoops', 'ramp'], ['crossers', 3], ['big'], B, ['doors', 1], ['belts', 2], ['ramp', 'gap'], ['boost', 2]] },
    { id: 'forest4', world: 'forest', sp: 1, zh: '丰收游园会', en: 'Harvest Fair', seed: 359, d: .60, width: 9.0,
      path: [[60], [90, 82, 3], [50, 0, 4], [80, -90, 0], [60, 0, -5], [90, 94, 2], [50, -30], [90, -84, -2], [60, 0, 2], [80, 70, -4], [70]],
      plan: [['drops', 26], ['hoops', 'tramp'], B, ['spinners', 2], ['snacks', 8, 'wave'], ['fans', 1], ['boost'], ['cannon'], B, ['belts', 2], ['doors', 2], ['tramp', 2], ['walkers', 4], B, ['hoops', 'ramp'], ['rollers', 3], ['big'], ['spinners', 1], B, ['belts', 3], ['drops', 24], ['ramp', 'mud'], ['boost', 2]] },
  ];
  TT.track = id => TT.TRACKS.find(t => t.id === id);
  /* a quiet piece of road for the lobby */
  TT.stage = (world, yaw0) => new TT.Track({ id: 'stage', world, seed: 5, yaw0: yaw0 || 0, width: 8.2, path: [[50, 0, 0], [70, 40, 1], [90, -36, 2]] }).done();
  /* one long track that gets harder and harder, for the endless run. n = how long */
  TT.endlessTrack = function (world, seed, n) {
    n = n || 4200; const r = TT.rng(seed), path = [[70, 0, 0]]; let L = 70, lift = 0; while (L < n) { const l = r.i(5, 10) * 10, t = r() < .3 ? 0 : r.sign() * r.r(25, 95) * l / 80, c = r() < .45 ? 0 : TT.clamp(r.r(-6, 6) - lift * .4, -7, 7); path.push([l, t, c]); lift += c; L += l; } path.push([80]);
    const def = { id: 'endless', world, seed, path, width: 8.8 }, T = new TT.Track(def), next = TT.endlessPlan(seed * 3 + 1), c = { T, r, d: 0, s: 34, k: 0, hw: s => T.val(T.hw, s) }; let i = 0; while (c.s < T.len - 90) { const p = next(); c.k = r.r(0, 6); c.d = TT.clamp(.08 + c.s / 2600, 0, 1); c.s += TT.SCENES[p[0]](c, ...p.slice(1)) + TT.lerp(13, 7, c.d); if (++i % 5 === 4) { c.s += TT.SCENES.boxes(c, 4) + 6; } } T.things = T.things.filter(t => t.s < T.len - 20); TT.moreSnacks(T, seed); return T.done();
  };
})(typeof window !== 'undefined' ? window : globalThis);
