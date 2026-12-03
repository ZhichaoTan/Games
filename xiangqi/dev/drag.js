// Moving pieces by hand: tap and tap, drag with a mouse, drag with a finger, a drop on a point that is not allowed.
// node dev/drag.js [zh|en]
const L = require('./lib');
const ic = s => { const f = x => (9 - (+x[1]) + 3) * 16 + (x.charCodeAt(0) - 97) + 3; return [f(s.slice(0, 2)), f(s.slice(2))]; };
const pt = (p, sq, board = 'gb') => p.evaluate(([sq, b]) => { const B = XQAPP[b], r = B.el.getBoundingClientRect(), q = B.xy(sq); return { x: r.left + q.x, y: r.top + q.y, ps: B.ps }; }, [sq, board]);
const plies = p => p.evaluate(() => XQAPP.G.moves.length);
let bad = 0;
const check = (name, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!ok) bad++; };
(async () => {
  const lang = process.argv[2] || 'zh';
  const b = await L.launch();
  // ---- a mouse on a wide screen ----
  let p = await L.open(b, { lang, w: 1280, h: 800 });
  await p.evaluate(() => XQAPP.startGame({ mode: 'pvp', moves: [] })); await p.waitForTimeout(1300);
  let [f, t] = ic('h2e2'), a = await pt(p, f), z = await pt(p, t);
  await p.mouse.move(a.x, a.y); await p.waitForTimeout(80);
  check('mouse over a piece that can move: it rises', await p.evaluate(() => !!document.querySelector('#gBoard .pc.hov')));
  await p.mouse.down(); await p.mouse.move((a.x + z.x) / 2, a.y - 6, { steps: 6 }); await p.waitForTimeout(60);
  check('mouse drag: the piece follows', await p.evaluate(() => !!document.querySelector('#gBoard .pc.drag')));
  await p.mouse.move(z.x + 3, z.y - 2, { steps: 6 }); await p.waitForTimeout(60);
  check('mouse drag: the point under the piece is lit', await p.evaluate(() => !!document.querySelector('#gBoard .mk.over')));
  await L.shot(p, `drag-mouse-${lang}`);
  await p.mouse.up(); await p.waitForTimeout(500);
  check('mouse drag: the move is played', await plies(p) == 1);
  check('mouse drag: nothing is left selected', await p.evaluate(() => XQAPP.G.sel < 0 && !document.querySelector('#gBoard .pc.drag, #gBoard .mk.over')));
  // a drop where the piece may not go: it returns
  [f, t] = ic('h9g7'); a = await pt(p, f); const off = await pt(p, ic('e5e5')[0]);
  await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(off.x, off.y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(400);
  check('drop on a point that is not allowed: no move', await plies(p) == 1);
  const back = await p.evaluate(sq => { const B = XQAPP.gb, it = B.itemAt(sq), r = it.el.getBoundingClientRect(), br = B.el.getBoundingClientRect(), q = B.xy(sq); return Math.hypot(r.left + r.width / 2 - br.left - q.x, r.top + r.height / 2 - br.top - q.y); }, f);
  check('…and the piece is back on its point', back < 1.5, 'off by ' + back.toFixed(2));
  // the piece that came back is still selected, so a tap on a point it can reach plays the move
  check('…and it stays selected, with its moves shown', await p.evaluate(() => XQAPP.G.sel >= 0 && document.querySelectorAll('#gBoard .mk.dot, #gBoard .mk.ring').length > 0));
  z = await pt(p, t); await p.mouse.click(z.x, z.y); await p.waitForTimeout(600);
  check('tap on a point: the move is played', await plies(p) == 2);
  // tap, then tap
  [f, t] = ic('c3c4'); a = await pt(p, f); z = await pt(p, t);
  await p.mouse.click(a.x, a.y); await p.waitForTimeout(150);
  check('tap: the piece is selected', await p.evaluate(() => XQAPP.G.sel >= 0));
  await p.mouse.click(z.x, z.y); await p.waitForTimeout(600);
  check('tap, tap: the move is played', await plies(p) == 3);
  // a second tap on the same piece puts it down again
  [f] = ic('b7b7'); a = await pt(p, f);
  await p.mouse.click(a.x, a.y); await p.waitForTimeout(120); await p.mouse.click(a.x, a.y); await p.waitForTimeout(120);
  check('tap the selected piece again: it is put down', await p.evaluate(() => XQAPP.G.sel < 0));
  bad += L.report(p); await p.context().close();

  // ---- a finger on a phone ----
  p = await L.open(b, { lang, w: 390, h: 844 });
  await p.evaluate(() => XQAPP.startGame({ mode: 'pvp', moves: [] })); await p.waitForTimeout(1300);
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type == 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  [f, t] = ic('b2e2'); a = await pt(p, f); z = await pt(p, t);
  const up = a.ps * .9;   // the piece is held above the finger
  await touch('touchStart', a.x, a.y); await p.waitForTimeout(40);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', a.x + (z.x - a.x) * i / 8, a.y + (z.y + up - a.y) * i / 8); await p.waitForTimeout(16); }
  await p.waitForTimeout(60);
  check('finger drag: the piece follows, above the finger', await p.evaluate(() => !!document.querySelector('#gBoard .pc.drag') && !!document.querySelector('#gBoard .mk.over')));
  await L.shot(p, `drag-touch-${lang}`);
  await touch('touchEnd'); await p.waitForTimeout(500);
  check('finger drag: the move is played', await plies(p) == 1);
  // tap and tap with a finger
  [f, t] = ic('h7e7'); a = await pt(p, f); z = await pt(p, t);
  await touch('touchStart', a.x, a.y); await touch('touchEnd'); await p.waitForTimeout(200);
  check('finger tap: selected', await p.evaluate(() => XQAPP.G.sel >= 0));
  await touch('touchStart', z.x, z.y); await touch('touchEnd'); await p.waitForTimeout(600);
  check('finger tap, tap: the move is played', await plies(p) == 2);
  // a finger that slides off the board lets the piece go back
  [f] = ic('a0a0'); a = await pt(p, f);
  await touch('touchStart', a.x, a.y); for (let i = 1; i <= 6; i++) await touch('touchMove', a.x + i * 4, a.y + i * 30); await touch('touchEnd'); await p.waitForTimeout(400);
  check('finger drag off the board: no move', await plies(p) == 2 && await p.evaluate(() => !document.querySelector('#gBoard .pc.drag')));
  bad += L.report(p);
  await b.close();
  console.log(bad ? 'FAILED' : 'drag ok');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
