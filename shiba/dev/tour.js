// A walk through every screen for looking at the design: the lobby's three tabs, the rules, a Marathon game (a clear in
// the middle of its animation, paused, the menu, the result), and a battle against three bots (bubble rows waiting and
// coming in, someone out, the result). Screenshots go to dev/shots/tour-<lang>-<w>x<h>-*.png.
//   node shiba/dev/tour.js [zh|en] [width] [height] [only: lobby,solo,versus]
const L = require('./lib');
const [lang = 'zh', w = 390, h = 844, only = ''] = process.argv.slice(2);
const want = k => !only || only.split(',').includes(k);
const tag = `tour-${lang}-${w}x${h}`;
(async () => {
  const b = await L.launch();
  const phone = +w < 700;
  const mk = () => b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone });
  const pages = [];
  // a ready-made stack: rows from the bottom up, '.' empty, 1-8 a colour, capitals A-G the same colours with a face
  const paint = (p, rows) => p.evaluate(rows => {
    const g = SBAPP.U.g, W = 10, H = 40;
    rows.forEach((r, i) => { const y = H - rows.length + i; for (let x = 0; x < W; x++) { const ch = r[x]; g.board[y * W + x] = ch === '.' ? 0 : /[A-G]/.test(ch) ? (ch.charCodeAt(0) - 64) | 16 : +ch; } });
    SBAPP.U.ver++;
  }, rows);
  const STACK = ['..........', '.6........', '.66....A1.', '3F6..5.117', '33325E.277', '4D3225.27G', '44.22B1111'.replace('.', '8'), '5566C33.77', '5.66337711', '11118884.4'.replace('.', '2')];

  if (want('lobby')) {
    const p = await L.open(b, { lang, ctx: await mk() }); pages.push(p);
    await p.waitForTimeout(900);
    await L.shot(p, `${tag}-01-lobby-solo`);
    await L.shot(p, `${tag}-01-lobby-solo-full`, true);
    await p.evaluate(() => document.querySelector('#tabs [data-tab="join"]').click()); await p.waitForTimeout(350);
    await L.shot(p, `${tag}-02-lobby-join`);
    await p.evaluate(() => document.querySelector('#tabs [data-tab="host"]').click()); await p.waitForTimeout(350);
    await L.shot(p, `${tag}-03-lobby-host`);
    await p.evaluate(() => document.querySelector('#tabs [data-tab="solo"]').click());
    await p.evaluate(() => document.querySelector('#modes [data-m="versus"]').click()); await p.waitForTimeout(350);
    await L.shot(p, `${tag}-04-lobby-versus`);
    await L.click(p, 'btnRules'); await p.waitForTimeout(600);
    await L.shot(p, `${tag}-05-rules`);
    await p.evaluate(() => { document.getElementById('sheet').scrollTop = 500; }); await p.waitForTimeout(200);
    await L.shot(p, `${tag}-05-rules-2`);
    await p.context().close();
  }

  if (want('solo')) {
    const p = await L.open(b, { lang, ctx: await mk(), query: '?autosolo=marathon', ls: { mh_sb_tip: '1', mh_sb_best: JSON.stringify({ marathon: 12800, sprint: 81230, ultra: 9400 }) } }); pages.push(p);
    await p.waitForTimeout(700);
    await L.shot(p, `${tag}-10-countdown`);
    await L.waitFor(p, () => SBAPP.U.g && SBAPP.U.g.started && !SBAPP.U.cd, null, 8000);
    for (let i = 0; i < 9; i++) await L.keyMove(p, { lv: 4 });
    await p.waitForTimeout(500);
    await L.shot(p, `${tag}-11-play`);
    // a four-row clear caught in the middle: a stack with one column open, the I block stood up in it
    await paint(p, ['111122223.', '333344445.', '555566667.', '777711112.', '2233.45566'.replace('.', '1')]);
    await p.evaluate(() => { const g = SBAPP.U.g; g.cur = { t: 1, x: 7, y: 20, r: 1 }; g.score = 4200; g.lines = 16; g.level = 2; g.combo = 1; g.b2b = true; });
    await p.waitForTimeout(120);
    await L.shot(p, `${tag}-12-before-clear`);
    await p.keyboard.press('Space');
    await p.waitForTimeout(90);
    await L.shot(p, `${tag}-13-clearing`);
    await p.waitForTimeout(160);
    await L.shot(p, `${tag}-14-clearing-late`);
    await p.waitForTimeout(450);
    await L.shot(p, `${tag}-15-after-clear`);
    await paint(p, STACK);
    await p.waitForTimeout(200);
    await L.shot(p, `${tag}-16-stack`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    await L.shot(p, `${tag}-17-paused`);
    await L.click(p, 'btnMenu'); await p.waitForTimeout(600);
    await L.shot(p, `${tag}-18-menu`);
    await p.evaluate(() => document.getElementById('mResume').click());
    await L.waitFor(p, () => !SBAPP.U.paused && !SBAPP.U.cd, null, 6000);
    // a tall stack: the danger look
    await paint(p, ['3.........', '33........', '3F6.......', '.66.......', '.6........', '.6........'].concat(STACK));
    await p.waitForTimeout(700);
    await L.shot(p, `${tag}-19-danger`);
    for (let i = 0; i < 60 && !(await L.me(p)).over; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(30); }
    await p.waitForTimeout(500);
    await L.shot(p, `${tag}-20-over`);
    await L.waitFor(p, () => !!document.getElementById('rsAgain'), null, 6000); await p.waitForTimeout(1500);
    await L.shot(p, `${tag}-21-result`);
    await p.context().close();
  }

  if (want('versus')) {
    const p = await L.open(b, { lang, ctx: await mk(), query: '?autosolo=versus&foes=3&lv=3', ls: { mh_sb_tip: '1', mh_sb_tip_aim: '1' } }); pages.push(p);
    await L.waitFor(p, () => SBAPP.U.g && SBAPP.U.g.started && !SBAPP.U.cd, null, 10000);
    for (let i = 0; i < 14; i++) await L.keyMove(p, { lv: 4 });
    await p.waitForTimeout(400);
    await L.shot(p, `${tag}-30-versus`);
    // bubble rows waiting beside the well, then in it
    await p.evaluate(() => { SBAPP.U.g.addBubbles(3); SBAPP.U.g.addBubbles(2); });
    await p.waitForTimeout(300);
    await L.shot(p, `${tag}-31-incoming`);
    await p.waitForTimeout(700);
    await L.shot(p, `${tag}-32-incoming-ready`);
    await p.evaluate(() => document.querySelector('#opps .opp').click()); await p.waitForTimeout(400);
    await L.shot(p, `${tag}-33-aim`);
    for (let i = 0; i < 40; i++) { if (!(await L.keyMove(p, { lv: 4 }))) await p.waitForTimeout(40); if ((await p.evaluate(() => SBAPP.U.g.stats.sent)) > 0) break; }
    await p.waitForTimeout(250);
    await L.shot(p, `${tag}-34-sent`);
    for (let i = 0; i < 90 && !(await L.me(p)).over; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(30); }
    await p.waitForTimeout(700);
    await L.shot(p, `${tag}-35-out`);
    await p.waitForTimeout(2600);
    await L.shot(p, `${tag}-36-watching`);
    await L.waitFor(p, () => { const v = SBAPP.S.view; return v && v.rd && v.rd.phase === 'over' && !!document.getElementById('resFoot'); }, null, 240000).catch(() => {});
    await p.waitForTimeout(1500);
    await L.shot(p, `${tag}-37-result`);
    await p.context().close();
  }
  const bad = L.report(...pages);
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
