/* Permits for the Galaxy coat by hand (the author does this on the page star.html).
   node tails/dev/permit.js new                                  a new pair of keys. The private one belongs to the author alone: never into this repository, a pull request or a log. The public one goes into TT.Permit.KEYS (src/core/76-permit.js) under a new number
   node tails/dev/permit.js give <private key> <application> [number] [days]
   node tails/dev/permit.js read <permit or link> */
const { generateKeyPairSync } = require('crypto'), TT = require('../tests/load.js'), P = TT.Permit, [what, a, b, no, days] = process.argv.slice(2), day = d => P.date(d).join('-');
if (what === 'new') { const { d, x, y } = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' }), pub = P.pub(d); if (Buffer.from(pub, 'base64url').toString('hex') !== Buffer.from(x, 'base64url').toString('hex') + Buffer.from(y, 'base64url').toString('hex')) throw new Error('the two ways to work out the public key do not agree'); console.log('private ' + d + '\npublic  ' + pub); }
else if (what === 'give') { const q = P.asked(b), k = P.keyOf(a); if (!q || !k) { console.log(k ? 'this is no application' : 'this key is not listed'); process.exit(1); } console.log('https://zhichaotan.github.io/Games/tails/#star=' + P.make(a, { id: q.id, name: q.name, no: +no || 2, from: P.today(), to: +days ? P.today() + +days : 0 }, k)); }
else if (what === 'read') { const o = P.read(P.find(a)); console.log(o ? `number ${o.no}, for ${o.name} (${o.id}), given ${day(o.from)}, ${o.to ? 'until ' + day(o.to) : 'for good'}` : 'not a permit'); }
else console.log('new | give | read');
