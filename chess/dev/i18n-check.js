// every string key the page uses must exist in both languages, and every element id the code looks up must exist: node dev/i18n-check.js
const fs = require('fs'), path = require('path');
globalThis.window = globalThis; require('../src/i18n.js');
const S = CHI18N.S, src = path.join(__dirname, '..', 'src');
const used = new Set(), ids = new Set();
const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
for (const m of html.matchAll(/data-t(?:-[a-z]+)?="([\w]+)"/g)) used.add(m[1]);
const htmlIds = new Set([...html.matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]));
let dyn = [];
const made = new Set(); // ids the code itself creates in markup strings
for (const f of fs.readdirSync(path.join(src, 'app'))) {
  const js = fs.readFileSync(path.join(src, 'app', f), 'utf8');
  for (const m of js.matchAll(/\bT\(\s*'([\w]+)'/g)) used.add(m[1]);
  for (const m of js.matchAll(/\bT\(\s*([^'\s][^,)]*)/g)) dyn.push(f + ': T(' + m[1] + ')');
  for (const m of js.matchAll(/data-t="([\w]+)"/g)) used.add(m[1]);
  for (const m of js.matchAll(/\$\('([\w-]+)'\)/g)) ids.add(m[1] + '@' + f);
  for (const m of js.matchAll(/\bid="([\w-]+)"/g)) made.add(m[1]);
}
let bad = 0;
used.delete('n_');   // T('n_' + kind): the room notes
for (const k of used) for (const l of ['en', 'zh']) if (S[l][k] == null) { console.log('missing', l, k); bad++; }
for (const k of Object.keys(S.en)) if (S.zh[k] == null) { console.log('zh lacks', k); bad++; }
for (const k of Object.keys(S.zh)) if (S.en[k] == null) { console.log('en lacks', k); bad++; }
for (const x of ids) { const [id, f] = x.split('@'); if (!htmlIds.has(id) && !made.has(id)) { console.log('no element with id', id, 'used in', f); bad++; } }
const unused = Object.keys(S.en).filter(k => !used.has(k));
console.log('keys used:', used.size, '| defined:', Object.keys(S.en).length, '| problems:', bad);
console.log('not referenced by a literal key (check by hand):', unused.join(' '));
console.log('dynamic calls:\n  ' + [...new Set(dyn)].join('\n  '));
for (const k of Object.keys(S.en)) { const a = S.en[k], b = S.zh[k]; if (b == null) continue; if (typeof a != typeof b || Array.isArray(a) != Array.isArray(b) || (Array.isArray(a) && a.length != b.length)) { console.log('shape differs', k); bad++; } else if (a && typeof a == 'object' && !Array.isArray(a)) for (const j of Object.keys(a)) if (b[j] == null) { console.log('zh lacks', k + '.' + j); bad++; } }
// placeholders: the same {x} names in both languages
for (const k of Object.keys(S.en)) { const a = S.en[k], b = S.zh[k]; if (typeof a != 'string' || typeof b != 'string') continue; const pa = (a.match(/\{\w+\}/g) || []).sort().join(), pb = (b.match(/\{\w+\}/g) || []).sort().join(); if (pa != pb) { console.log('placeholders differ', k, pa, '|', pb); bad++; } }
process.exit(bad ? 1 : 0);
