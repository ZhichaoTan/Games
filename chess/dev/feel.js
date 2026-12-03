// The feel of the board: what a mouse shows before a click, the right-button arrows and circles, a piece lifted clear
// of a finger with a disc of light under it, the faint copy on the square it came from, the head-shake for a move that
// would leave the king in check, and the line of light on the rim for the side to move.
//   node dev/feel.js
const L = require('./lib');
(async () => {
  const b = await L.launch();
  let bad = 0;
  const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };

  // ---------------- a mouse (wide screen) ----------------
  const p = await L.open(b, { lang: 'en', w: 1280, h: 800, dpr: 1 });
  await p.evaluate(() => CHAPP.startGame({ mode: 'pvp', moves: [] }));
  await p.waitForTimeout(1300);
  const over = async sq => { const a = await L.at(p, sq); await p.mouse.move(a.x, a.y); await p.waitForTimeout(90); };
  const st = () => p.evaluate(() => { const e = CHAPP.gb.el, q = s => e.querySelectorAll(s).length; return { cur: e.style.cursor, hov: q('.pc.hov'), mk: q('.mk.hov'), ghost: q('.pc.ghost'), drag: e.classList.contains('dragging'), lines: q('.notes line'), rings: q('.notes circle'), tb: e.classList.contains('turn-b'), tt: e.classList.contains('turn-t'), nope: q('.pc.nope') }; });
  let s = await st();
  ok(s.tb && !s.tt, 'White to move: the light is on the bottom rim');
  await over('e2'); s = await st();
  ok(s.cur == 'grab' && s.hov == 1, 'over my own piece: a hand, and the piece lifts');
  await over('e7'); s = await st();
  ok(s.cur == '' && s.hov == 0, 'over the other side: nothing');
  await L.tap(p, 'e2'); await p.waitForTimeout(150);
  await over('e4'); s = await st();
  ok(s.cur == 'pointer' && s.mk == 1, 'over a square the picked piece can go to: a pointer, and the dot grows');
  await over('d5'); s = await st();
  ok(s.cur == '' && s.mk == 0, 'over any other square: nothing');
  await L.shot(p, 'feel-hover');
  // arrows and circles with the right button
  const rdrag = async (from, to, mod) => {
    const a = await L.at(p, from), c = await L.at(p, to);
    if (mod) await p.keyboard.down(mod);
    await p.mouse.move(a.x, a.y); await p.mouse.down({ button: 'right' }); if (to != from) await p.mouse.move(c.x, c.y, { steps: 3 }); await p.mouse.up({ button: 'right' });
    if (mod) await p.keyboard.up(mod);
    await p.waitForTimeout(60);
  };
  await rdrag('g1', 'f3'); await rdrag('d2', 'd4', 'Shift'); await rdrag('e5', 'e5'); s = await st();
  ok(s.lines == 2 && s.rings == 1, 'two arrows and a circle drawn with the right button: ' + JSON.stringify(s));
  ok(await p.evaluate(() => CHAPP.G.sel) == 4 + 16, 'drawing does not change what is picked');
  await L.shot(p, 'feel-notes');
  await rdrag('g1', 'f3'); s = await st();
  ok(s.lines == 1, 'the same arrow again removes it');
  await L.tap(p, 'e4'); await p.waitForTimeout(500); s = await st();
  ok(s.lines == 0 && s.rings == 0, 'a move clears the drawings');
  ok(s.tt && !s.tb, 'Black to move: the light is on the top rim');
  // dragging: the faint copy stays behind, the hand closes
  {
    const a = await L.at(p, 'g8'), c = await L.at(p, 'f6');
    await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + c.x) / 2, (a.y + c.y) / 2, { steps: 4 }); await p.mouse.move(c.x, c.y, { steps: 3 });
    s = await st();
    ok(s.ghost == 1 && s.drag, 'while a piece is dragged a faint copy stays on its square');
    ok(await p.evaluate(() => getComputedStyle(CHAPP.gb.el).cursor) == 'grabbing', 'the hand is closed while dragging');
    await L.shot(p, 'feel-drag');
    await p.mouse.up(); await p.waitForTimeout(450); s = await st();
    ok(s.ghost == 0 && !s.drag && await p.evaluate(() => CHAPP.G.moves.join(' ')) == 'e2e4 g8f6', 'dropped: the move is made and the copy is gone');
  }
  // a move that would leave the king in check: the piece shakes its head
  await p.evaluate(() => CHAPP.startGame({ mode: 'pvp', moves: 'e2e4 d7d5 f1b5'.split(' ') }));
  await p.waitForTimeout(700);
  await L.tap(p, 'g8'); await p.waitForTimeout(120); await L.tap(p, 'f6'); await p.waitForTimeout(60); s = await st();
  ok(s.nope == 1 && await p.evaluate(() => CHAPP.G.moves.length) == 3, 'a move that leaves the king in check is refused with a shake');
  await p.waitForTimeout(500);
  // the board turned round by hand in explore: the light follows the side to move
  await p.evaluate(() => CHAPP.openExplore('e2e4 e7e5'.split(' '), 2, false, 'lobby')); await p.waitForTimeout(600);
  let xt = await p.evaluate(() => [CHAPP.xb.el.classList.contains('turn-b'), CHAPP.xb.el.classList.contains('turn-t')]);
  ok(xt[0] && !xt[1], 'explore: White to move, light at the bottom');
  await L.click(p, 'xFlip'); await p.waitForTimeout(900);
  xt = await p.evaluate(() => [CHAPP.xb.el.classList.contains('turn-b'), CHAPP.xb.el.classList.contains('turn-t')]);
  ok(!xt[0] && xt[1], 'explore: board turned, White is at the top and so is the light');

  // ---------------- a finger (phone) ----------------
  const q = await L.open(b, { lang: 'zh', w: 390, h: 844 });
  await q.evaluate(() => CHAPP.startGame({ mode: 'pvp', moves: 'e2e4 e7e5'.split(' ') }));
  await q.waitForTimeout(900);
  const cdp = await q.context().newCDPSession(q);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type == 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(y) }] });
  {
    const a = await L.at(q, 'g1'), c = await L.at(q, 'f3');
    await touch('touchStart', a.x, a.y); await q.waitForTimeout(60);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', a.x + (c.x - a.x) * i / 6, a.y + (c.y - a.y) * i / 6); await q.waitForTimeout(30); }
    await q.waitForTimeout(200);
    const t = await q.evaluate(() => {
      const e = CHAPP.gb.el, d = e.querySelector('.pc.drag.touch'), o = e.querySelector('.hl.over.touch.ok');
      if (!d || !o) return null;
      const pr = d.querySelector('svg').getBoundingClientRect(), or = o.getBoundingClientRect();
      return { pieceBottom: pr.bottom, pieceH: pr.height, sqTop: or.top, sq: or.height };
    });
    ok(!!t, 'under a finger: the piece is marked as lifted and the square under the finger has its halo');
    // the whole piece is above the middle of the square the finger is on, and it is drawn larger
    if (t) ok(t.pieceBottom < t.sqTop + t.sq * .5 && t.pieceH > t.sq * 1.5, 'the lifted piece is clear of the finger: ' + JSON.stringify(t));
    await L.shot(q, 'feel-touch');
    await touch('touchEnd'); await q.waitForTimeout(500);
    ok(await q.evaluate(() => CHAPP.G.moves.join(' ')) == 'e2e4 e7e5 g1f3', 'lifted off over the square: the move is made');
    ok(await q.evaluate(() => !CHAPP.gb.el.querySelector('.pc.drag,.pc.ghost,.hl.over')), 'nothing of the drag is left on the board');
  }
  // a finger over a square the piece cannot go to still shows where it is (a darker disc), and letting go puts the piece back
  {
    const a = await L.at(q, 'b8'), c = await L.at(q, 'b5');
    await touch('touchStart', a.x, a.y); await q.waitForTimeout(60);
    for (let i = 1; i <= 5; i++) { await touch('touchMove', a.x + (c.x - a.x) * i / 5, a.y + (c.y - a.y) * i / 5); await q.waitForTimeout(30); }
    ok(await q.evaluate(() => !!CHAPP.gb.el.querySelector('.hl.over.touch:not(.ok)')), 'a square that is not allowed has the plain disc');
    await touch('touchEnd'); await q.waitForTimeout(400);
    ok(await q.evaluate(() => CHAPP.G.moves.length) == 3, 'no move from a drop on a square that is not allowed');
  }
  if (L.report(p, q)) bad++;
  console.log(bad ? 'feel FAILED' : 'feel ok');
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
