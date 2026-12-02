// Plays short pass-and-play games by tapping and dragging, and takes pictures in the middle of the effects:
// a capture, castling, check, checkmate, promotion and en passant. node dev/fx.js [zh|en] [width] [height]
const L = require('./lib');
(async () => {
  const [lang = 'zh', w = 390, h = 844] = process.argv.slice(2);
  const tag = `${lang}-${w}`;
  const b = await L.launch(), p = await L.open(b, { lang, w: +w, h: +h });
  const pvp = async moves => { await p.evaluate(m => CHAPP.startGame({ mode: 'pvp', moves: m }), moves || []); await p.waitForTimeout(moves && moves.length ? 500 : 1600); };
  const state = () => p.evaluate(() => ({ n: CHAPP.G.moves.length, over: CHAPP.G.over, moves: CHAPP.G.moves.join(' ') }));
  // a fresh game: the pieces drop in
  await p.evaluate(() => CHAPP.startGame({ mode: 'pvp' })); await p.waitForTimeout(260); await L.shot(p, `fx-dropin-${tag}`);
  await p.waitForTimeout(1400);
  // tap-tap, then drag
  await L.move(p, 'e2e4'); await p.waitForTimeout(700);
  await L.drag(p, 'd7d5'); await p.waitForTimeout(700);
  console.log('after e4 d5:', (await state()).moves);
  // a capture: pictures through the impact
  await L.tap(p, 'e4'); await p.waitForTimeout(200); await L.shot(p, `fx-select-${tag}`);
  await L.tap(p, 'd5');
  for (const t of [150, 260, 420]) { await p.waitForTimeout(t == 150 ? 150 : t - 150); await L.shot(p, `fx-cap-${t}-${tag}`); }
  await p.waitForTimeout(600);
  console.log('after exd5:', (await state()).moves);
  // a queen takes a queen: the heaviest hit
  await pvp(['e2e4', 'd7d5', 'e4d5', 'd8d5', 'd1f3']);
  await L.move(p, 'd5f3');
  for (const t of [200, 330, 520]) { await p.waitForTimeout(t == 200 ? 200 : 130); await L.shot(p, `fx-qxq-${t}-${tag}`); }
  await p.waitForTimeout(700);
  // castling
  await pvp(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5']);
  await L.move(p, 'e1g1'); await p.waitForTimeout(260); await L.shot(p, `fx-castle-${tag}`); await p.waitForTimeout(900);
  console.log('castled:', (await state()).moves.split(' ').pop(), await p.evaluate(() => CHAPP.G.pos.b[CHAPP.E.sqOf('f1')]));
  // check
  await pvp(['e2e4', 'e7e5', 'f1c4', 'd7d6']);
  await L.move(p, 'c4f7'); await p.waitForTimeout(640); await L.shot(p, `fx-check-${tag}`); await p.waitForTimeout(1200);
  // checkmate (fool's mate)
  await pvp(['f2f3', 'e7e5', 'g2g4']);
  await L.move(p, 'd8h4');
  for (const t of [500, 900, 1500]) { await p.waitForTimeout(t == 500 ? 500 : t == 900 ? 400 : 600); await L.shot(p, `fx-mate-${t}-${tag}`); }
  console.log('mate over:', (await state()).over);
  await p.waitForTimeout(2500); await L.shot(p, `fx-mate-result-${tag}`);
  // promotion: the picker, then a queen is born
  await p.evaluate(() => { if (document.querySelector('#resFoot #resHome')) document.querySelector('#resFoot #resHome').click(); });
  await p.waitForTimeout(500);
  await pvp(['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2']);
  await L.tap(p, 'b7'); await p.waitForTimeout(150); await L.tap(p, 'a8'); await p.waitForTimeout(350); await L.shot(p, `fx-promo-pick-${tag}`);
  await p.evaluate(() => document.querySelectorAll('.promo .pp')[0].click());
  await p.waitForTimeout(420); await L.shot(p, `fx-promo-${tag}`); await p.waitForTimeout(900);
  console.log('promoted:', (await state()).moves.split(' ').pop());
  // en passant
  await pvp(['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  await L.move(p, 'e5d6'); await p.waitForTimeout(300); await L.shot(p, `fx-ep-${tag}`); await p.waitForTimeout(900);
  console.log('en passant:', (await state()).moves.split(' ').pop(), 'd5 empty:', await p.evaluate(() => !CHAPP.G.pos.b[CHAPP.E.sqOf('d5')]));
  // flip each move (pass and play)
  await p.evaluate(() => { CHAPP.DB.settings.flipEach = true; }); await pvp([]); await L.move(p, 'e2e4'); await p.waitForTimeout(300); await L.shot(p, `fx-spin-${tag}`); await p.waitForTimeout(900);
  console.log('flipped:', await p.evaluate(() => CHAPP.gb.flip));
  await p.evaluate(() => { CHAPP.DB.settings.flipEach = false; });
  const bad = L.report(p);
  await b.close();
  console.log(bad ? 'FAILED' : 'fx ok');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
