/* The best runs of the tour kept for the map (core/33-tour.js).   node dance/tests/tour.test.js */
const DN = require('./load.js'); let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n); }, J = JSON.stringify, C = DN.SAVE.tour.clean;
for (const v of [null, 7, 'x', [1], { a: 1 }, { '1-1': null }, { '1-1': { s: 'x' } }, { '1-1': { s: NaN } }, { '1-1': { s: -4 } }, { '9-9': { s: 5, g: 'S' } }]) ok('strange save ' + J(v), J(C(v)) === '{}');
ok('a good one stays', J(C({ '1-1': { s: 100.7, g: 'S', z: 1 } })) === '{"1-1":{"s":100,"g":"S"}}'); ok('a grade that does not exist', C({ '1-1': { s: 1, g: 'Q' } })['1-1'].g === 'D');
const o = DN.SAVE.tour.fresh(); ok('first run', DN.tourKeep(o, '1-1', { score: 500, grade: 'B' }) === true); ok('lower score, better grade', DN.tourKeep(o, '1-1', { score: 400, grade: 'A' }) === false && o['1-1'].s === 500 && o['1-1'].g === 'A'); ok('higher score', DN.tourKeep(o, '1-1', { score: 600, grade: 'C' }) === true && o['1-1'].s === 600 && o['1-1'].g === 'A'); ok('no score', DN.tourKeep(o, '1-2', {}) === false && !o['1-2']);
console.log(bad ? bad + ' failed' : 'all ok'); process.exitCode = bad ? 1 : 0;
