// An all-in that is only partly called: the part nobody called goes back to its owner. The engine books it as one more pot
// that he "wins", and the page works out from a view which pot that is (refundOf in src/index.html), so that it is not
// shown as a win. This plays many hands between bots with very different stacks and compares, after every showdown, what
// the page's rule says with the chips each player really put in (the engine's own count, which a view does not carry).
//   node poker/dev/uncalled.js [hands, default 20000] [seed]
const fs = require('fs'), path = require('path');
require('../src/engine.js');
const { Game } = globalThis.Poker;
const src = fs.readFileSync(path.join(__dirname, '../src/index.html'), 'utf8'), m = src.match(/\nfunction refundOf\(v\)\{[\s\S]*?\n\}\n/);
if (!m) { console.log('refundOf was not found in src/index.html'); process.exit(1); }
const refundOf = new Function(m[0] + 'return refundOf;')();
const N = +process.argv[2] || 20000; let seed = +process.argv[3] || 7, t = 0;
const q = [], rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const g = new Game({ settings: { startChips: 1000, sb: 5, bb: 10 }, now: () => t, schedule: (fn, ms) => q.push({ at: t + ms, fn }), rnd });
[70, 100, 130, 160, 70, 100, 130, 160].forEach((iq, i) => g.addPlayer({ id: 'b' + i, name: 'B' + i, isBot: true, iq }));
// before every hand each player gets a new stack, from 2 to 300 big blinds, so that most all-ins are for unequal amounts
const start = g.startHand.bind(g); g.startHand = () => { for (const p of g.players) p.chips = 10 * (2 + Math.floor(rnd() * rnd() * 299)); start(); };
g.start();
let last = 0, showdowns = 0, backs = 0, dead = 0, own = 0, bad = 0;
while (g.handNum < N && q.length) {
  q.sort((a, b) => a.at - b.at); const e = q.shift(); t = e.at; e.fn();
  const h = g.hand; if (!h || h.street !== 'done' || last === g.handNum) continue;
  last = g.handNum; if (!h.results.some(r => r.cat >= 0)) continue;
  showdowns++;
  // the truth, from the chips put in: is the last pot one that a single player could win, and is all of it his own?
  const live = g.players.filter(p => p.inHand && !p.folded).sort((a, b) => b.committed - a.committed), top = live[0], more = top.committed - live[1].committed;
  const others = g.players.filter(p => p !== top).reduce((s, p) => s + Math.max(0, p.committed - live[1].committed), 0);
  const want = more > 0 && !others ? { seat: top.seat, amt: more } : null;
  if (more > 0) { if (others) dead++; else backs++; if (h.results[h.results.length - 1].winners.join() !== String(top.seat)) { bad++; console.log('hand', g.handNum, 'the last pot is not the top player\'s:', JSON.stringify(h.results)); } }
  for (const p of g.players) {
    const v = g.view(p.id), got = refundOf(v);
    if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; if (bad < 6) console.log('hand', g.handNum, 'seen by', p.name, ': the page says', JSON.stringify(got), 'and the chips say', JSON.stringify(want), JSON.stringify(h.results), g.players.map(x => x.committed + (x.folded ? 'f' : '')).join(' ')); }
    if (want && p.seat === want.seat) own++;
  }
}
console.log(`${g.handNum} hands, ${showdowns} showdowns: in ${backs} of them chips nobody called went back to their owner, in ${dead} more the last pot also held chips of players who had folded (a real win). ${bad ? bad + ' DISAGREEMENTS' : 'The page\'s rule agrees with the chips every time, for every player\'s view.'}`);
process.exit(bad || !backs || !dead ? 1 : 0);
