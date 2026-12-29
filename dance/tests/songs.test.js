/* node dance/tests/songs.test.js : the data of the songs */
const assert = require('assert'), fs = require('fs'), path = require('path'), DN = require('./load.js'), ids = new Set(), kinds = 'intro verse pre chorus break bridge outro'.split(' ');
assert.equal(DN.SONGS.length, 12); assert.equal(DN.SONGS.filter(s => !s.add).map(s => s.id).join(' '), 'heat mart ball blink roof lamp cloud over');      // the tour counts on these eight in this order
for (const s of DN.SONGS) {
  const n = s.beats * 4, w = s.id; assert(!ids.has(w)); ids.add(w); assert(s.name.zh && s.name.en && s.style.zh && s.style.en && !/[\u4e00-\u9fff]/.test(s.name.en + s.style.en), w);
  assert.equal(s.beats % 16, 0, w); assert(s.bpm >= 85 && s.bpm <= 175); const m = s.beats * 60 / s.bpm; assert(m >= 70 && m <= 100, w); assert(s.len > m + 1 && s.len < m + 4, w);
  let at = 0; for (const c of s.secs) { assert.equal(c.at, at, w); assert.equal(c.n % 16, 0, w); assert(kinds.includes(c.kind) && c.e >= 0 && c.e <= 1); at += c.n; } assert.equal(at, s.beats, w); assert(s.secs.filter(c => c.kind === 'chorus').length >= 2);
  for (const k of 'kshm') assert.equal(s.grid[k].length, n, w + k); for (const k of 'ksh') assert(/^[xo.]+$/.test(s.grid[k]), w + k); assert(/^[a-z.-]+$/.test(s.grid.m) && !/\.-/.test(s.grid.m) && s.grid.m[0] !== '-', w);
  /* every section has something to dance to, and the lead is there in nearly every bar */
  let empty = 0; for (let b = 0; b < n; b += 16) { if (!/[a-z]/.test(s.grid.m.slice(b, b + 16))) empty++; assert(/[xoa-z]/.test(['k', 's', 'h', 'm'].map(k => s.grid[k].slice(b, b + 16)).join('')), w + b); } assert(empty <= 4, w + ' bars without melody ' + empty);
  assert.equal(new Set(s.grid.m.replace(/[^a-z]/g, '')).size > 5, true); assert(s.swing >= 0 && s.swing < .5 && s.root >= 0 && s.root < 12); if (s.up) assert(s.up[0] % 16 === 0 && s.up[0] < s.beats && s.secs.some(c => c.at === s.up[0]) && Math.abs(s.up[1]) <= 4); assert(s.col.every(c => /^#[0-9a-f]{6}$/.test(c))); assert(s.lv[0] < s.lv[1] && s.lv[1] < s.lv[2] && s.lv[0] >= 1 && s.lv[2] <= 10);
  if (s.lo) { const k = new Set([0, 2, 4, 5, 7, 9, 11]), m = [...s.grid.m].map((c, i) => c >= 'a' ? s.lo + c.charCodeAt(0) - 97 - (s.up && i / 4 >= s.up[0] ? s.up[1] : 0) : -1).filter(x => x >= 0); assert(m.every(x => x >= 58 && x <= 90), w); assert(m.filter(x => k.has((x - s.root + 120) % 12)).length > m.length * .85, w + ': the notes of the grid are not in the key'); }
  const f = path.join(__dirname, '../assets', s.file); assert(fs.existsSync(f), f); const z = fs.statSync(f).size; assert(z > 9e5 && z < 1.7e6, w + z); let l = -1; for (let i = 0; i < n; i++) { const t = DN.gridTime(s, i); assert(t > l); l = t; } assert(Math.abs(DN.gridTime(s, n) - m) < 1e-9);
}
for (let i = 1; i < DN.SONGS.length; i++) assert(DN.SONGS[i].lv[2] >= DN.SONGS[i - 1].lv[2]);
console.log('songs ok');
