// With "reduce motion" on: moves still land at once, nothing shakes or flies, no errors. node dev/reduced.js
const L = require('./lib');
const assert = require('assert');
(async () => {
  const b = await L.launch(), p = await L.open(b, { lang: 'en', reduced: true });
  assert.strictEqual(await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
  await p.evaluate(() => CHAPP.startGame({ mode: 'pvp' })); await p.waitForTimeout(400);
  // captures and a check
  for (const mv of ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5e5']) { await L.move(p, mv); await p.waitForTimeout(150); }
  let r = await p.evaluate(() => ({ n: CHAPP.G.moves.length, chk: CHAPP.G.pos.inCheck(), fx: document.getElementById('fx').innerHTML.length }));
  console.log(JSON.stringify(r)); assert.strictEqual(r.n, 6); assert(r.chk); assert.strictEqual(r.fx, 0, 'no big text with reduced motion');
  // checkmate
  await p.evaluate(() => CHAPP.startGame({ mode: 'pvp' })); await p.waitForTimeout(300);
  for (const mv of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) { await L.move(p, mv); await p.waitForTimeout(150); }
  r = await p.evaluate(() => ({ n: CHAPP.G.moves.length, over: CHAPP.G.over, fx: document.getElementById('fx').innerHTML.length, cls: document.querySelector('#gBoard').className }));
  console.log(JSON.stringify(r)); assert.strictEqual(r.n, 4); assert(r.over); assert.strictEqual(r.fx, 0); assert(!/shake|punch/.test(r.cls));
  await p.waitForTimeout(2400); await L.shot(p, 'reduced-end');
  const bad = L.report(p); await b.close();
  console.log(bad ? 'FAILED' : 'reduced ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
