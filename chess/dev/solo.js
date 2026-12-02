// Plays a game against the computer by tapping the board, then walks through the result sheet, review and explore.
// node dev/solo.js [zh|en] [width] [height]
const L = require('./lib');
(async () => {
  const [lang = 'zh', w = 390, h = 844] = process.argv.slice(2);
  const tag = `${lang}-${w}`;
  const b = await L.launch(), p = await L.open(b, { lang, w: +w, h: +h });
  await p.evaluate(() => { CHAPP.DB.settings.level = 0; });
  await L.click(p, 'btnSolo'); await p.waitForTimeout(1800);
  await L.shot(p, `game0-${tag}`);
  const myTurn = () => L.waitFor(p, () => { const G = CHAPP.G; return G.over || (!G.thinking && G.pos.side == G.side && Date.now() > G.animEnd); }, null, 30000);
  let n = 0;
  for (let i = 0; i < 12; i++) {
    await myTurn();
    if (await p.evaluate(() => CHAPP.G.over)) break;
    const mv = await L.anyMove(p); if (!mv) break;
    if (i % 3 == 2) await L.drag(p, mv); else await L.move(p, mv);
    n++;
    await p.waitForTimeout(250);
  }
  await myTurn();
  console.log('my moves', n, 'plies', await p.evaluate(() => CHAPP.G.moves.length), 'moves:', await p.evaluate(() => CHAPP.G.moves.join(' ')));
  await p.waitForTimeout(500); await L.shot(p, `game1-${tag}`);
  if (!(await p.evaluate(() => CHAPP.G.over))) {
    // a selected piece with its legal moves
    const mv = await L.anyMove(p); await L.tap(p, mv.slice(0, 2)); await p.waitForTimeout(300); await L.shot(p, `game-sel-${tag}`); await L.tap(p, mv.slice(0, 2));
    // hint
    await L.click(p, 'tHint'); await p.waitForTimeout(2800); await L.shot(p, `game-hint-${tag}`);
    // explore inside the game
    await L.click(p, 'tExplore'); await p.waitForTimeout(600);
    const em = await L.anyMove(p); await L.move(p, em); await p.waitForTimeout(800); await L.shot(p, `game-ex-${tag}`);
    await L.click(p, 'eBack'); await p.waitForTimeout(400); await L.click(p, 'eQuit'); await p.waitForTimeout(500);
    // menu sheet
    await L.click(p, 'btnMenu'); await p.waitForTimeout(450); await L.shot(p, `menu-${tag}`);
    await p.evaluate(() => document.querySelector('#sheet [data-close]').click()); await p.waitForTimeout(350);
    // undo
    const before = await p.evaluate(() => CHAPP.G.moves.length);
    await L.click(p, 'tUndo'); await p.waitForTimeout(800);
    console.log('undo', before, '->', await p.evaluate(() => CHAPP.G.moves.length));
    // resign
    await L.click(p, 'tResign'); await p.waitForTimeout(400); await L.shot(p, `resign-${tag}`);
    await p.evaluate(() => { const bs = [...document.querySelectorAll('#ovCard button')]; (bs.find(x => x.classList.contains('danger')) || bs[bs.length - 1]).click(); });
  }
  await p.waitForTimeout(2600); await L.shot(p, `result-${tag}`);
  // review
  await L.click(p, 'resRv');
  await p.waitForTimeout(900); await L.shot(p, `review0-${tag}`);
  await L.waitFor(p, () => { const R = CHAPP.R; return R.ana.filter(Boolean).length >= R.moves.length + 1 && !R.verifying; }, null, 120000);
  await p.waitForTimeout(600); await L.shot(p, `review1-${tag}`, true);
  for (const t of ['ana', 'moves', 'report']) {
    await p.evaluate(t => document.querySelector(`#ptabs [data-tab="${t}"]`).click(), t); await p.waitForTimeout(350);
    if (t == 'ana') { await L.click(p, 'rFirst'); for (let i = 0; i < 5; i++) { await L.click(p, 'rNext'); await p.waitForTimeout(120); } await p.waitForTimeout(2500); }
    await L.shot(p, `review-${t}-${tag}`, true);
  }
  // step through a recommended line
  await p.evaluate(() => document.querySelector('#ptabs [data-tab="ana"]').click()); await p.waitForTimeout(300);
  const started = await p.evaluate(() => { const b = document.querySelector('#p-ana [data-start]'); if (b) { b.click(); return true; } return false; });
  if (started) { await p.waitForTimeout(500); for (let i = 0; i < 3; i++) { await L.click(p, 'rNext'); await p.waitForTimeout(500); } await L.shot(p, `review-line-${tag}`, true); }
  // explore from the review
  await L.click(p, 'rvExplore'); await p.waitForTimeout(4500); await L.shot(p, `explore-${tag}`, true);
  const cands = await p.evaluate(() => document.querySelectorAll('#xCands .cand').length);
  console.log('explore candidates', cands, 'turn:', await p.evaluate(() => document.getElementById('xTurn').textContent));
  // play the engine's move, then a candidate card, then step back
  await L.click(p, 'xAi'); await p.waitForTimeout(2600);
  await p.evaluate(() => { const c = document.querySelector('#xCands .cand'); if (c) c.click(); }); await p.waitForTimeout(3000);
  await L.shot(p, `explore2-${tag}`, true);
  await L.click(p, 'xPrev'); await p.waitForTimeout(400); await L.click(p, 'xFlip'); await p.waitForTimeout(900);
  await L.shot(p, `explore-flip-${tag}`);
  await L.click(p, 'xBack'); await p.waitForTimeout(600);
  console.log('back to', await p.evaluate(() => ['lobby', 'game', 'review', 'explore'].find(x => !document.getElementById(x).hidden)));
  await L.click(p, 'rvBack'); await p.waitForTimeout(600); await L.shot(p, `lobby-after-${tag}`, true);
  // history, settings, rules and save code sheets
  for (const id of ['histBtn', 'setBtn', 'btnRules', 'codeBtn']) {
    await L.click(p, id); await p.waitForTimeout(500); await L.shot(p, `sheet-${id}-${tag}`);
    await p.evaluate(() => { const c = document.querySelector('#sheet [data-close]'); if (c) c.click(); }); await p.waitForTimeout(400);
  }
  const bad = L.report(p);
  await b.close();
  console.log(bad ? 'FAILED' : 'solo ok');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
