// More screens for looking at the design: the six skies a game goes through, Sprint and Two Minutes, the first-game
// hint and the buttons on a phone, a record being passed, and an all clear. Screenshots go to dev/shots/tour2-<lang>-<w>x<h>-*.png.
//   node shiba/dev/tour2.js [zh|en] [width] [height] [only: sky,modes,hint,best,pc]
const L = require('./lib');
const [lang = 'zh', w = 390, h = 844, only = ''] = process.argv.slice(2);
const want = k => !only || only.split(',').includes(k);
const tag = `tour2-${lang}-${w}x${h}`;
(async () => {
  const b = await L.launch();
  const phone = +w < 700;
  const mk = () => b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone });
  const pages = [];
  const ready = p => L.waitFor(p, () => SBAPP.U.g && SBAPP.U.g.started && !SBAPP.U.cd, null, 10000);
  const paint = (p, rows) => p.evaluate(rows => {
    const g = SBAPP.U.g, W = 10, H = 40;
    for (let i = 0; i < W * H; i++) g.board[i] = 0;
    rows.forEach((r, i) => { const y = H - rows.length + i; for (let x = 0; x < W; x++) { const ch = r[x]; g.board[y * W + x] = ch === '.' ? 0 : /[A-G]/.test(ch) ? (ch.charCodeAt(0) - 64) | 16 : +ch; } });
    SBAPP.U.ver++;
  }, rows);
  const STACK = ['.6........', '.66....A1.', '3F6..5.117', '33325E.277', '4D3225.27G', '44822B1111', '5566C33.77', '5.66337711', '1111888424'];

  if (want('sky')) {
    const p = await L.open(b, { lang, ctx: await mk(), query: '?autosolo=marathon', ls: { mh_sb_tip: '1' } }); pages.push(p);
    await ready(p);
    await paint(p, STACK);
    for (const [i, lv] of [[0, 1], [1, 4], [2, 7], [3, 10], [4, 13], [5, 16]]) {
      await p.evaluate(lv => { SBAPP.U.g.level = lv; }, lv);
      await p.keyboard.press('Escape');   // paused, so the level stays put while the sky fades over
      await p.waitForTimeout(2400);
      await p.keyboard.press('Escape');
      await L.waitFor(p, () => !SBAPP.U.paused && !SBAPP.U.cd, null, 6000);
      await p.waitForTimeout(150);
      await L.shot(p, `${tag}-sky${i}`);
    }
    await p.context().close();
  }

  if (want('modes')) {
    for (const m of ['sprint', 'ultra']) {
      const p = await L.open(b, { lang, ctx: await mk(), query: '?autosolo=' + m, ls: { mh_sb_tip: '1', mh_sb_best: JSON.stringify({ marathon: 12800, sprint: 81230, ultra: 9400 }) } }); pages.push(p);
      await ready(p);
      for (let i = 0; i < 16; i++) await L.keyMove(p, { lv: 4 });
      await p.waitForTimeout(300);
      await L.shot(p, `${tag}-${m}`);
      if (m === 'ultra') { await p.evaluate(() => { SBAPP.U.g.time = 108500; }); await p.waitForTimeout(700); await L.shot(p, `${tag}-ultra-last`); }
      await p.context().close();
    }
  }

  if (want('hint') && phone) {
    const p = await L.open(b, { lang, ctx: await mk(), query: '?autosolo=marathon' }); pages.push(p);
    await ready(p);
    await p.waitForTimeout(500);
    await L.shot(p, `${tag}-hint`);
    await p.context().close();
    const q = await L.open(b, { lang, ctx: await mk(), query: '?autosolo=marathon&ctl=pad', ls: { mh_sb_tip: '1' } }); pages.push(q);
    await ready(q);
    for (let i = 0; i < 6; i++) await L.keyMove(q, { lv: 4 });
    await q.waitForTimeout(300);
    await L.shot(q, `${tag}-pad`);
    await q.context().close();
  }

  if (want('best')) {
    const p = await L.open(b, { lang, ctx: await mk(), query: '?autosolo=marathon', ls: { mh_sb_tip: '1', mh_sb_best: JSON.stringify({ marathon: 300 }) } }); pages.push(p);
    await ready(p);
    for (let i = 0; i < 90 && (await L.me(p)).score <= 300; i++) await L.keyMove(p, { lv: 4 });
    await p.waitForTimeout(350);
    await L.shot(p, `${tag}-beat`);
    for (let i = 0; i < 6; i++) await L.keyMove(p, { lv: 4 });
    for (let i = 0; i < 60 && !(await L.me(p)).over; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(30); }
    await L.waitFor(p, () => !!document.getElementById('rsAgain'), null, 6000); await p.waitForTimeout(1300);
    await L.shot(p, `${tag}-newbest`);
    await p.context().close();
  }

  if (want('pc')) {
    const p = await L.open(b, { lang, ctx: await mk(), query: '?autosolo=marathon', ls: { mh_sb_tip: '1' } }); pages.push(p);
    await ready(p);
    await paint(p, ['112233....']);
    await p.evaluate(() => { SBAPP.U.g.cur = { t: 1, x: 6, y: 20, r: 0 }; });
    await p.waitForTimeout(150);
    await p.keyboard.press('Space');
    await p.waitForTimeout(200);
    await L.shot(p, `${tag}-allclear`);
    await p.waitForTimeout(350);
    await L.shot(p, `${tag}-allclear-2`);
    await p.context().close();
  }
  const bad = L.report(...pages);
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
