/* Moves of our own, written as keys on beats: [beat, { what changes }]. What a key does not say stays as it was. Numbers: see DN.Rig (41-rig.js).
   L R = arms [side out, up, forward] in arm lengths from the shoulder (or from 'hip' 'head' 'chest' in metres), A = both; l r = feet [side out, forward, toes out, lift, heel], F = both; w = weight -1 right foot .. 1 left foot; h = hands.
   DN.MOVES[id] = { id, beats, e: energy 1..3, tag, use: 'v'erse 'p're 'c'horus 'b'reak 'i'ntro 'o'utro, ... } */
(function () {
  'use strict';
  const M = DN.MOVES = {}, NEG = ['x', 'yaw', 'roll', 'cy', 'cr', 'ix', 'ny', 'nr', 'w', 'turn'];
  const add = (id, m, keys) => { M[id] = { id, beats: 8, e: 2, tag: '', use: '', ...m, keys }; };
  /* the same keys for the other side */
  const flip = k => { const o = { ...k }; for (const n of NEG) if (n in o) o[n] = -o[n]; const sw = (a, b) => { const x = k[a], y = k[b]; delete o[a]; delete o[b]; if (x !== undefined) o[b] = x; if (y !== undefined) o[a] = y; }; sw('L', 'R'); sw('l', 'r'); sw('sl', 'sr'); sw('fl', 'fr'); if (Array.isArray(k.h)) o.h = [k.h[1], k.h[0]]; return o; };
  const mm = (half, keys) => keys.concat(keys.map(([t, k]) => [t + half, flip(k)]));
  /* mirrored fx: list of [fx, mirrored after half] */
  const up = (o, at, e, more) => ({ from: o, at, e, ...more });

  /* arms that come back often */
  const A = {
    dn: [.16, -.94, .1], soft: { at: [.26, -.72, .34], e: [.7, -.4, -.7] }, low: { at: [.36, -.86, .12] }, bent: { at: [.2, -.5, .55], e: [.8, -.5, -.7] }, back: { at: [.42, -.55, -.42], e: [.7, .3, -.8] },
    hip: up('hip', [.15, .07, .045], [1, .05, -.35], { p: 'in', w: 28 }), hipb: up('hip', [.14, .05, -.06], [.8, .1, -.8], { p: 'in', w: 20 }),
    up: { at: [.12, .98, .06], e: [1, 0, 0] }, V: { at: [.58, .79, .08], e: [1, -.3, -.1] }, side: { at: [.97, .04, .12] }, sideup: { at: [.86, .46, .1] }, sidedn: { at: [.78, -.58, .1] }, diag: { at: [-.35, .72, .45], e: [1, 0, .1] },
    goal: { at: [.56, .5, .12], e: [1, -.15, -.1], p: 'front' }, goaldn: { at: [.5, -.44, .14], e: [1, .35, .05] }, T: { at: [.98, .02, .1], p: 'down' },
    chest: up('chest', [.05, .02, .2], [1, -.12, .15], { p: 'back' }), heart: up('chest', [.045, -.03, .18], [1, -.25, .1], { p: 'back' }), cross: up('chest', [-.09, .045, .17], [.8, -.6, .4], { p: 'back' }), fwd: { at: [.02, .02, .97], p: 'down' }, stop: { at: [.12, .06, .9], p: 'front', w: -62 },
    chin: up('head', [.03, -.04, .13], [.8, -.8, .3], { p: 'back' }), cheek: up('head', [.085, .035, .09], [.9, -.7, .1], { p: 'in' }), nape: up('head', [.07, .07, -.11], [1, .25, .15], { p: 'front' }), brow: up('head', [.1, .15, .1], [1, .1, .2], { p: 'down' }), ear: up('head', [.13, .06, .0], [1, -.2, .1], { p: 'in' }),
    crown: up('head', [.15, .27, .03], [1, .05, -.05], { p: 'down', w: 30 }), clap: up('chest', [.032, -.02, .3], [1, -.55, -.1], { p: 'in', w: -32 }), clapup: up('head', [.034, .3, .08], [1, .1, .1], { p: 'in', w: -30 }), clapdn: up('hip', [.012, .02, .3], [1, -.1, -.3], { p: 'in' }),
    fan: up('head', [.2, .05, .06], [1, -.6, 0], { p: 'front', w: -25 }), pray: up('chest', [.015, .03, .22], [1, -.25, 0], { p: 'in', w: 0 })
  };
  const on = (a, o) => ({ ...(Array.isArray(a) ? { at: a } : a), ...o });
  DN.ARMS = A;

  /* ==== simple steps of our own: danced when the file with the taped dances cannot be had ==== */
  add('bounce', { beats: 4, e: 1, tag: 'groove', use: 'vio', d: .5, bounce: [.05, 1] }, mm(2, [
    [0, { F: [.15, 0, 14], w: .45, yaw: 10, cy: 6, cr: -5, roll: 4, y: -.03, L: { at: [.3, -.52, .42], e: [.9, -.3, -.7] }, R: { at: [.36, -.6, -.05], e: [.9, 0, -.8] }, h: 'relax', ny: 6, nr: 4, face: { fun: .4 } }],
    [1, { w: .55, cr: -8, L: { at: [.34, -.44, .46], e: [.9, -.2, -.7] }, nr: 7 }]]));
  add('sidestep', { e: 1, tag: 'step', use: 'vio', bounce: [.035, 1, 0], d: .5 }, mm(4, [
    [0, { l: [.34, 0, 14], r: [.12, 0, 12], w: .8, y: -.05, yaw: 6, cr: -5, L: { at: [.5, -.62, .2] }, R: { at: [.1, -.45, .6], e: [.9, -.4, -.5] }, h: 'relax', ny: 8 }],
    [1, { r: [-.14, .02, 26, 0, 26], w: .9, y: -.02, cr: 8, roll: -5, cy: -6, L: { at: [.62, .1, .34], e: [.8, -.7, -.2], p: 'in' }, R: { at: [.12, -.62, .42] }, h: ['point', 'relax'], nr: -6, sl: 6, face: { joy: .5 } }],
    [2, { r: [.12, 0, 12], w: -.35, y: -.05, yaw: -4, cr: 3, roll: 0, cy: 0, L: { at: [.2, -.52, .52] }, R: { at: [.5, -.62, .15] }, ny: -6, h: 'relax' }],
    [3, { l: [.06, .04, 20, 0, 24], w: -.75, y: -.02, cr: -8, roll: 5, R: { at: [.62, .1, .34], e: [.8, -.7, -.2], p: 'in' }, L: { at: [.12, -.62, .42] }, nr: 6, h: ['relax', 'point'] }]]));
  add('sway', { e: 1, tag: 'sway', use: 'vo', sex: 'f', flow: 1, fx: [['sway', 0, 8, 1.15, 1]] }, mm(4, [
    [0, { F: [.14, 0, 12], w: 0, y: -.05, L: A.hip, R: { at: [.3, -.6, .5], p: 'down' }, h: ['relax', 'open'], ny: -8, face: { fun: .5 } }],
    [1, { R: { at: [.62, -.1, .55], p: 'down', w: -15 }, ny: -14 }],
    [2, { R: { at: [.74, .42, .3], p: 'front', w: 20 }, ny: -16, nr: 5 }],
    [3, { R: { at: [.35, .62, .3], e: [1, -.3, 0], p: 'front', w: -10 }, ny: -4, nr: -4 }]]));
  add('heels', { e: 1, tag: 'step', use: 'vi', bounce: [.035, 1], d: .4 }, mm(4, [
    [0, { l: [.16, .2, 24, 0, -24], r: [.1, 0, 14], w: -.75, y: -.07, cp: 7, cy: -8, L: { at: [.62, -.45, .5], p: 'up' }, R: { at: [.5, -.5, .3], p: 'up' }, h: 'open', ny: 10, nr: 4 }],
    [1, { l: [.1, 0, 14], w: 0, y: -.03, cp: 0, cy: 0, A: A.cross, h: 'fist', ny: 0, nr: 0 }],
    [2, { r: [.16, .2, 24, 0, -24], w: .75, y: -.07, cp: 7, cy: 8, A: { at: [.6, -.46, .42], p: 'up' }, h: 'open', ny: -10, face: { joy: .5 } }],
    [3, { r: [.1, 0, 14], w: 0, y: -.03, cp: 0, cy: 0, L: A.clap, R: A.clap, ny: 0 }]]));
  const fin = (id, m, keys) => add(id, { beats: 4, e: 3, tag: 'finish', use: 'f', loop: false, d: .34, ...m }, keys);
  const F0 = { F: [.14, 0, 14], w: 0, y: -.06, A: { at: [.3, -.5, .4], e: [.9, -.2, -.5] }, h: 'relax' };
  fin('fin_sky', { bounce: null }, [[0, { ...F0, w: -.4, y: -.12, cy: -20, R: { at: [-.2, -.55, .55], e: [1, 0, 0] }, L: { at: [.5, -.4, -.2] }, np: 8, h: 'fist' }],
    [1, { l: [.12, 0, 12], w: .6, y: -.03, cy: 10, A: A.cross, np: 0 }],
    [2, { l: [.4, .04, 34], r: [.3, -.04, 20, 0, 16], w: .55, y: -.22, cy: 14, cr: -11, R: { at: [.3, .94, .06], p: 'front' }, L: A.hip, h: ['relax', 'point'], ny: -14, np: -20, nr: 4, d: .26, face: { joy: 1, a: .5 } }], [3.2, { np: -4, ny: -4, nr: 6, f: 1, face: { joy: 1 } }]]);
  /* ==== round about the dance ==== */
  const pose = (id, m, keys) => add(id, { e: 0, tag: 'mode', use: '', flow: 1, big: 1.2, ...m }, keys);
  pose('x_idle', { bpm: 60, bounce: [.008, 4, 0, 1] }, [[0, { l: [.12, .02, 14], r: [.13, -.02, 18], w: .5, y: -.02, roll: 5, cr: -5, L: A.dn, R: A.hip, h: 'relax', ny: 6, nr: 3 }], [3, { ny: -10, cy: -4, np: 2 }], [5, { ny: 4, w: .4, L: { at: [.2, -.9, .18] }, face: { fun: .3 } }], [8, { w: -.5, roll: -5, cr: 5, L: { at: [.2, -.9, .02] }, R: { at: [.18, -.86, .22] }, l: [.13, .02, 18], ny: -4, nr: -3 }], [11, { ny: 14, np: -2 }], [13, { ny: 0, np: 0, cy: 3 }]]);
  M.x_idle.beats = 16;
  pose('ready', { mode: 'ready', beats: 4, beat: 1, flow: 0, d: .5, bounce: [.035, 1], fx: [['nod', 0, 4, .7]] }, mm(2, [[0, { F: [.17, 0, 17], w: .4, y: -.06, cr: -4, L: { at: [.2, -.7, .36], e: [.5, -.4, -.8] }, R: { at: [.24, -.82, .2], e: [.5, -.3, -.8] }, h: 'relax', ny: 0, face: { fun: .6 } }], [1, { w: .1, cr: -2 }]]));
  pose('x_greet', { beats: 8, bpm: 110, loop: false, flow: 0, d: .5, bounce: [.015, 2], fx: [['wrist', 1, 3.4, 1.1, .7, 2], ['sway', 1, 4, .6, 1]] }, [[0, { ...F0, A: A.dn, cy: 0 }], [.9, { R: { at: [.52, .62, .3], e: [1, -.5, 0], p: 'front' }, L: A.hip, w: .5, cr: -7, nr: 9, h: ['relax', 'open'], y: -.03, face: { joy: 1, a: .3 } }], [4.6, { nr: 5 }], [5.4, { R: A.dn, L: A.dn, w: -.2, cr: 0, nr: 0, h: 'relax', face: { fun: .7 } }], [7, { w: .3 }]]);
  pose('x_win', { beats: 8, bpm: 126, flow: 0, d: .36, fx: [['jump', .3, .7, .22, .06, 40], ['jump', 1.3, .7, .22, .06, 40], ['wrist', 4, 3, .8, .5, 3]] }, [[0, { F: [.14, 0, 14], w: 0, y: -.1, cr: 0, A: { at: [.4, .1, .4], e: [1, -.4, 0] }, h: 'fist', ny: 0, nr: 0, face: { joy: 1, a: .8 } }], [.6, { A: { at: [.3, .94, .1] }, np: -12 }], [1, { A: { at: [.4, .3, .4], e: [1, -.4, 0] }, np: 0 }], [1.6, { A: { at: [.3, .94, .1] }, np: -12 }], [2.2, { F: [.17, 0, 16], y: -.09, A: A.clap, h: 'open', np: 4 }], [3, { w: .5, cr: -6, A: { at: [.6, -.2, .5], p: 'up' } }], [4, { l: [.2, 0, 18], w: .6, A: { at: [.7, .62, .2], p: 'front' }, nr: 7, y: -.05, face: { joy: 1 } }], [5, { w: -.4, cr: 6, nr: -7 }], [6, { w: .5, cr: -6, nr: 7 }], [7, { w: 0, cr: 0, A: { at: [.4, -.2, .5], e: [1, -.2, 0] }, h: 'fist', nr: 0, y: -.08 }]]);
  pose('x_lose', { beats: 8, bpm: 66, bounce: [.012, 4, 0, 1] }, [[0, { F: [.12, 0, 14], w: 0, y: -.05, cp: 20, A: { at: [.1, -.92, .3] }, h: 'relax', np: 30, sl: -4, sr: -4, face: { sorrow: .8 } }], [2, { ny: 9, np: 34 }], [3, { ny: -9 }], [4, { ny: 6, cp: 15, np: 24 }], [6, { cp: 12, np: 8, ny: 0, nr: 6, w: .3, L: { at: [.2, -.86, .3] }, face: { sorrow: .5, fun: .3 } }]]);
  pose('stumble', { mode: 'x', beats: 2, loop: false, flow: 0, d: .3, big: 1 }, [[0, { ...F0, A: { at: [.6, -.3, .2] }, cp: 6 }], [.35, { cp: 24, cr: 16, cy: 14, w: -.5, y: -.1, L: { at: [.7, .55, .25], e: [1, -.2, 0] }, R: { at: [.75, -.1, .55], e: [1, .2, 0] }, h: 'open', np: 10, nr: -10, ny: 12, face: { o: .8, sorrow: .4 } }], [.95, { cp: 4, cr: -14, cy: -10, w: .4, y: -.12, L: { at: [.85, .1, .3] }, R: { at: [.75, .6, .1], e: [1, -.2, 0] }, np: 0, nr: 9, ny: -6 }], [1.6, { cp: 4, cr: 0, cy: 0, w: 0, y: -.06, A: { at: [.4, -.4, .4], e: [1, -.1, -.4] }, h: 'relax', nr: 0, ny: 0, face: { fun: .4 } }]]);
  /* ==== taped people (assets/moves.bin, see dev/motion/clips.js): waiting, greeting, joy and sorrow. One beat = one second; alt = what is played without the file ==== */
  const cap = (id, mode, beats, m) => { M[id] = { id, mode, beats, bpm: 60, cap: id, alt: 'x_' + (mode === 'show' ? 'idle' : mode), h: 'relax', ...m }; };
  const smile = { fun: .5 }, sad = { sorrow: .6 };
  cap('idle1', 'idle', 9.9, { sex: 'f', h: [[-1, ['relax', 'open']]], face: [[-1, smile], [5, { fun: .2 }]] });
  cap('idle2', 'idle', 6.6, { sex: 'f', face: [[-1, { fun: .3 }], [2, smile]] });
  cap('idle5', 'idle', 3.4, { sex: 'f', h: 'open', face: smile });
  cap('idle3', 'idle', 5, { sex: 'm', face: [[-1, { fun: .2 }], [2, smile]] });
  cap('idle4', 'idle', 3.7, { sex: 'm', face: smile });
  cap('greet', 'greet', 3.4, { h: 'open', face: [[-1, smile], [.5, { joy: 1, a: .3 }], [2.6, smile]] });
  cap('greet2', 'greet', 3.9, { h: 'open', face: { joy: 1 } });
  cap('win1', 'win', 7.4, { h: 'open', face: { joy: 1, a: .3 } });
  cap('win2', 'win', 6.8, { h: [[-1, ['relax', 'relax']], [.5, ['fist', 'fist']]], face: [[-1, smile], [.5, { joy: 1 }]] });
  cap('win3', 'win', 5.2, { h: 'open', face: { joy: 1 } });
  cap('lose1', 'lose', 7, { face: sad }); cap('lose2', 'lose', 2.6, { face: sad }); cap('lose3', 'lose', 6, { face: sad });
  cap('show1', 'show', 24, { cap: 'l', from: 36, bpm: 91.5, face: smile }); cap('show2', 'show', 24, { cap: 'm', from: 124, bpm: 91.5, face: [[-1, smile], [16, { joy: .8 }]] }); cap('show3', 'show', 16, { cap: 'm', from: 172, bpm: 91.5, face: smile });
})();
