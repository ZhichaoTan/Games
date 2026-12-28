/* loads src/core into Node: const DN = require('./load') */
const fs = require('fs'), path = require('path'), d = path.join(__dirname, '../src/core'); for (const f of fs.readdirSync(d).filter(f => f.endsWith('.js')).sort()) require(path.join(d, f)); module.exports = globalThis.DN;
