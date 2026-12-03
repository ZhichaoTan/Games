// A player with ordinary hands plays whole days, through the page only: node cafe/dev/play.js [days=2] [phone|wide] [skill=0.85]
// It taps with 400 to 900 ms between taps, makes stray taps, mistimes some cooking, and between days spends its money on the first
// things it can afford. It fails on any page error, on a tap that lands on something covering its target, or when a day brings in nothing.
const L = require('./lib');
const days = +process.argv[2] || 2, wide = process.argv[3] === 'wide', skill = process.argv[4] == null ? 0.85 : +process.argv[4];
(async () => {
  const b = await L.launch();
  const p = await L.open(b, wide ? { w: 1366, h: 800 } : { w: 390, h: 844 });
  let bad = 0;
  const check = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
  await L.tap(p, '[data-act="new"]'); await L.sleep(600);
  for (let d = 1; d <= days; d++) {
    check((await L.state(p)).phase === 'morning', 'day ' + d + ' starts in the morning');
    await L.shot(p, `play-${wide ? 'wide' : 'phone'}-d${d}-morning`);
    await L.tap(p, '[data-act="open"]'); await L.sleep(500);
    const t0 = Date.now();
    let mid = false;
    const timer = setInterval(async () => { if (!mid && Date.now() - t0 > 70000) { mid = true; try { await L.shot(p, `play-${wide ? 'wide' : 'phone'}-d${d}-hall`); } catch (e) {} } }, 1000);
    const did = await L.shift(p, { skill, pace: [400, 900], wrong: 0.06, log: true });
    clearInterval(timer);
    const s = await L.state(p);
    check(s.phase === 'settle', 'day ' + d + ' ends on the receipt (' + s.phase + ')');
    await p.waitForSelector('.hk-receipt.is-done', { timeout: 8000 }).catch(() => check(false, 'day ' + d + ': the receipt finishes printing'));
    const td = await p.evaluate(() => { const lines = [...document.querySelectorAll('.hk-rc-line')].map(l => l.innerText.replace(/\s+/g, ' ')); return lines.join(' | '); });
    console.log(`day ${d} (${Math.round((Date.now() - t0) / 1000)}s):`, JSON.stringify(did));
    console.log('  receipt:', td);
    check(did.collect >= 1, 'day ' + d + ': at least one table paid');
    await L.shot(p, `play-${wide ? 'wide' : 'phone'}-d${d}-receipt`, { full: true });
    await L.sleep(L.rnd(800, 1500));
    await L.tap(p, '[data-act="to-hub"]'); await L.sleep(600);
    // spend: every enabled buy button on the staff, upgrade and research tabs, a few at most
    for (const tab of ['upgrade', 'staff', 'research']) {
      await L.tap(p, `.hk-tab[data-id="${tab}"]`); await L.sleep(L.rnd(500, 900));
      for (let k = 0; k < 2; k++) {
        const sel = '.hk-hub-body .btn.btn-primary:not([disabled])';
        if (!await p.evaluate(sel => !!document.querySelector(sel), sel)) break;
        const label = await p.evaluate(sel => document.querySelector(sel).innerText, sel);
        await L.tap(p, sel); console.log('  bought:', label.replace(/\s+/g, ' ')); await L.sleep(L.rnd(500, 900));
      }
    }
    await L.shot(p, `play-${wide ? 'wide' : 'phone'}-d${d}-hub`);
    if (d < days) { await L.tap(p, '[data-act="start-day"]'); await L.sleep(600); }
  }
  const s = await L.state(p);
  console.log('ends on day', s.day, 'with', s.money, 'and', s.rep, 'reputation');
  process.exitCode = L.report(p) || (bad ? 1 : 0);
  await b.close();
})();
