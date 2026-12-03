// Quick look at every screen, on a phone and on a wide screen: node cafe/dev/smoke.js
// Title, morning, an open hall with guests, one dish cooked by hand, the day's receipt, every tab of the management screen,
// the save panel (both pages; a save code written and read back) and the pause sheet. Fails on any page error.
const L = require('./lib');
(async () => {
  const b = await L.launch();
  const pages = [];
  let bad = 0;
  const check = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
  for (const [tag, w, h] of [['phone', 390, 844], ['wide', 1366, 800]]) {
    const p = await L.open(b, { w, h }); pages.push(p);
    const shot = n => L.shot(p, `smoke-${tag}-${n}`);
    check(await p.evaluate(async () => (await Promise.all([document.fonts.load('20px "ZCOOL QingKe HuangYou"', '茶餐厅'), document.fonts.load('500 16px Rubik', '123'), document.fonts.load('700 16px Rubik', '123')])).every(f => f.length === 1)), tag + ': the inlined fonts load');
    check(await p.evaluate(() => getComputedStyle(document.querySelector('.hk-allgames')).display !== 'none' && document.querySelector('.hk-allgames').getAttribute('href') === '../'), tag + ': the title links back to all games');
    await shot('1-title');
    await L.tap(p, '[data-act="new"]'); await p.waitForTimeout(400);
    await shot('2-morning');
    await L.tap(p, '[data-act="open"]'); await p.waitForTimeout(400);
    await p.evaluate(() => { Game.spawn(); Game.spawn(); });
    await p.waitForTimeout(900);
    await shot('3-hall');
    // take both orders, cook one dish by hand, then let the bot run the hall for a little while
    const did = await L.shift(p, { max: 45, pace: [250, 450] });
    check(did.order >= 2 && did.cook >= 1 && Object.keys(did.steps).length >= 1, tag + ': orders were taken and a dish was cooked by hand ' + JSON.stringify(did));
    await shot('4-hall-busy');
    await L.tap(p, '[data-act="pause"]'); await p.waitForTimeout(250);
    check((await L.state(p)).paused, tag + ': the pause button pauses');
    await shot('5-pause');
    await L.tap(p, '[data-act="resume"]'); await p.waitForTimeout(200);
    await p.evaluate(() => Game.skipDay()); await p.waitForTimeout(500);
    check((await L.state(p)).phase === 'settle', tag + ': the day ends on the receipt');
    await p.waitForSelector('.hk-receipt.is-done', { timeout: 8000 }).catch(() => check(false, tag + ': the receipt finishes printing'));
    await p.waitForTimeout(700);
    await shot('6-receipt');
    await L.tap(p, '[data-act="to-hub"]'); await p.waitForTimeout(300);
    await p.evaluate(() => { Game.addMoney(900000); Game.addRep(3000); });
    for (const tab of ['staff', 'research', 'upgrade', 'menu', 'delivery', 'map', 'ach']) {
      await L.tap(p, `.hk-tab[data-id="${tab}"]`); await p.waitForTimeout(250);
      check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tag}: the ${tab} tab does not scroll sideways`);
      await shot('7-' + tab);
    }
    // the save panel: copy the code, wipe the browser's save, paste the code back
    await L.tap(p, '[data-act="save-open"]'); await p.waitForTimeout(300);
    await shot('8-save');
    await L.tap(p, '[data-act="save-tab"][data-id="code"]'); await p.waitForTimeout(250);
    await shot('8-save-code');
    const code = await p.evaluate(() => (document.querySelector('#hk-code-out') || {}).value || '');
    check(/^HKD1-/.test(code), tag + ': the save panel shows a save code');
    const before = await L.state(p);
    await p.evaluate(() => Game.addMoney(-123456));          // the panel closes when the screen is drawn again
    await L.tap(p, '[data-act="save-open"]'); await p.waitForTimeout(250);
    check(await p.evaluate(() => !!document.querySelector('#hk-code-in')), tag + ': the save panel opens on the page that was open last');
    await p.fill('#hk-code-in', code);
    check(await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#hk-code-in')).fontSize)) >= 16, tag + ': the save-code field is at least 16px, so iOS does not zoom in on it');
    await L.tap(p, '[data-act="code-import"]'); await p.waitForTimeout(250);
    if (await p.evaluate(() => !!document.querySelector('[data-act="code-import"].btn-danger'))) { await L.tap(p, '[data-act="code-import"]'); await p.waitForTimeout(300); }
    const after = await L.state(p);
    check(after.money === before.money && after.day === before.day, `${tag}: pasting the save code brings the progress back (${before.money} -> ${after.money})`);
    await shot('9-imported');
    console.log(tag, 'day', before.day, 'money', before.money, JSON.stringify(did));
  }
  process.exitCode = L.report(...pages) || (bad ? 1 : 0);
  await b.close();
})();
