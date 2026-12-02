// The clock in an online game runs out. Both pages run on fake clocks that are moved on together, a second at a time,
// so the players stay connected while three minutes pass. Needs the local PeerServer and the static server like online.js.
// node dev/clock.js
const L = require('./lib');
const assert = require('assert');
const Q = '?ph=127.0.0.1:9000';
(async () => {
  const b = await L.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const page = async (name, hash) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push('PAGEERROR ' + e.message));
    await p.clock.install();
    await p.addInitScript(n => { try { if (!sessionStorage.chInit) { sessionStorage.chInit = 1; localStorage.mh_lang = '"en"'; localStorage.mh_name = JSON.stringify(n); } } catch (e) {} }, name);
    await p.goto('http://127.0.0.1:8080/chess/index.html' + Q + (hash || ''));
    return p;
  };
  const A = await page('Zed');
  const both = async ms => { for (let t = 0; t < ms; t += 250) { await A.clock.runFor(250); if (B) await B.clock.runFor(250); } };
  let B = null;
  const until = async (fn, ms = 20000) => { for (let t = 0; t < ms; t += 250) { if (await fn()) return; await both(250); await A.waitForTimeout(30); } throw new Error('timed out: ' + fn); };
  await both(800);
  await A.evaluate(() => { document.querySelector('#tabs [data-tab="host"]').click(); const D = CHAPP.DB.settings; D.hostSide = 'white'; D.hostClock = '3+2'; });
  await L.click(A, 'btnCreate');
  await until(() => A.evaluate(() => !!(CHAPP.S && CHAPP.S.code && CHAPP.S.room)));
  const code = await A.evaluate(() => CHAPP.S.code); console.log('room', code);
  B = await page('Lin', '#' + code);
  await until(() => A.evaluate(() => { const p = CHAPP.S.room.p[1]; return !!(p && p.on); }));
  await A.evaluate(() => document.querySelector('#roomActs .btn').click());
  await until(() => B.evaluate(() => CHAPP.G.mode == 'net'));
  await both(2500);
  const mv = async (p, u, n) => { await L.move(p, u); await until(() => B.evaluate(n => CHAPP.G.moves.length >= n, n)); await until(() => A.evaluate(n => CHAPP.G.moves.length >= n, n)); };
  await mv(A, 'e2e4', 1); await both(600); await mv(B, 'e7e5', 2); await both(600);
  console.log('clock before', JSON.stringify(await A.evaluate(() => CHAPP.S.room.clk)));
  // White (the host) thinks for three minutes, a second at a time on both pages
  for (let s = 0; s < 185 && !(await B.evaluate(() => CHAPP.G.over)); s++) { await A.clock.runFor(1000); await B.clock.runFor(1000); await A.waitForTimeout(15); }
  await until(() => B.evaluate(() => CHAPP.G.over));
  const r = await A.evaluate(() => ({ over: CHAPP.S.room.over, score: CHAPP.S.room.score, clk: CHAPP.S.room.clk }));
  console.log(JSON.stringify(r));
  assert.deepStrictEqual(r.over, { winner: 1, reason: 'time' });
  await both(3000);
  await L.shot(A, 'net-time-host'); await L.shot(B, 'net-time-guest');
  const bad = L.report(A, B); await b.close();
  console.log(bad ? 'FAILED' : 'clock ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
