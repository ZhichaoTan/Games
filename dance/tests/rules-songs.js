/* made-up songs in the shape of DN.SONGS, for the tests of the rules */
module.exports = function (DN) {
  const make = (id, bpm, secs, lv, seed) => {
    const r = DN.rng(id + (seed || '')), beats = secs.reduce((a, s) => a + s[1], 0), g = { k: [], s: [], h: [], m: [] }, S = []; let at = 0;
    for (const [kind, n, e] of secs) {
      S.push({ at, n, kind, e }); const q = DN.rng(id + kind), mel = [];
      for (let b = 0; b < 2; b++) { let i = 0, p = 8 + q.int(8); while (i < 16) { const l = q.pick(kind === 'chorus' ? [2, 2, 3, 4, 1, 1, 2] : kind === 'break' || kind === 'bridge' ? [8, 6, 4, 10] : [2, 3, 4, 4, 6, 2]); const rest = q() < .2; for (let j = 0; j < l && i < 16; j++, i++) mel.push(rest ? '.' : j ? '-' : String.fromCharCode(97 + p)); p = DN.clamp(p + q.int(9) - 4, 0, 25); } }
      for (let i = 0; i < n * 4; i++) {
        const c = i % 16, soft = kind === 'intro' || kind === 'break' || kind === 'outro';
        g.k.push(c === 0 ? 'x' : !soft && c % 4 === 0 ? 'x' : !soft && (c === 6 || c === 10) && r() < .4 ? 'o' : '.'); g.s.push(!soft && c % 8 === 4 ? 'x' : !soft && c === 15 && r() < .2 ? 'o' : '.');
        g.h.push(e > .4 ? c % 4 === 2 ? 'x' : c % 2 === 0 || e > .75 ? 'o' : '.' : '.'); g.m.push(kind === 'intro' && i < 16 ? '.' : mel[i % 32]);
      }
      at += n;
    }
    return { id, name: { zh: id, en: id }, style: { zh: 'x', en: 'x' }, bpm, beats, len: beats * 60 / bpm + 2, file: '', secs: S, grid: { k: g.k.join(''), s: g.s.join(''), h: g.h.join(''), m: g.m.join('') }, col: ['#fff', '#fff'], scene: 'club', lv };
  };
  const std = [['intro', 16, .3], ['verse', 32, .5], ['pre', 16, .65], ['chorus', 32, .9], ['verse', 32, .55], ['pre', 16, .7], ['chorus', 32, .95], ['bridge', 16, .4], ['chorus', 32, 1], ['outro', 16, .3]];
  return [make('fake-slow', 84, std, [1, 3, 5]), make('fake-mid', 112, std, [2, 5, 7]), make('fake-dance', 128, std, [3, 6, 8]), make('fake-fast', 150, std, [4, 7, 9]), make('fake-rush', 176, std, [5, 9, 10]),
    make('fake-short', 122, [['intro', 8, .3], ['chorus', 32, 1], ['break', 8, .2], ['chorus', 28, 1], ['outro', 4, .2]], [3, 5, 8])];
};
