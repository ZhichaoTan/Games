/* both files with taped dances, for the checks in Node: require('./tapes.js')(DN) */
const fs = require('fs'), path = require('path'); module.exports = DN => ['moves.bin', 'moves-b.bin'].forEach((n, i) => { const b = fs.readFileSync(path.join(__dirname, '../../assets/' + n)); DN.Moves.use(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), i > 0); });
