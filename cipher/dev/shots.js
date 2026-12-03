// Screenshots of the states a play-through doesn't stop on: the lobby's three tabs, the sheets (rules, settings, menu, log),
// and a guess frame by frame: aimed, landing as a hit, landing as a miss. The page is a practice game, so this script can
// read the real table and choose a right and a wrong number on purpose.
//   node dev/shots.js [zh|en] [width] [height] [opponents]
const L = require('./lib');
(async () => {
  const [lang = 'zh', w = 390, h = 844, opp = 2] = process.argv.slice(2);
  const tag = `${lang}-${w}x${h}`;
  const b = await L.launch();
  const p = await L.open(b, { lang, w: +w, h: +h, ls: { mh_mm_prefs: JSON.stringify({ opp: +opp, bot: 2, speed: 'fast', tab: 'solo' }) } });
  const shot = n => L.shot(p, `${n}-${tag}`);
  const wait = ms => p.waitForTimeout(ms);
  await wait(900); await shot('a1-lobby');
  await L.click(p, 'meAv'); await wait(500); await shot('a2-avatars'); await L.click(p, 'meAv');
  await p.evaluate(() => document.querySelector('#tabs [data-tab="join"]').click()); await wait(200);
  await p.locator('#codeBox').click({ force: true }); await p.keyboard.type('k7'); await wait(350); await shot('a3-join');
  await p.evaluate(() => document.querySelector('#tabs [data-tab="host"]').click()); await wait(400); await shot('a4-host');
  await L.click(p, 'howBtn'); await wait(700); await shot('b1-rules');
  await p.evaluate(() => { const s = document.getElementById('sheet'); s.scrollTop = s.scrollHeight * 0.42; }); await wait(250); await shot('b2-rules');
  await p.evaluate(() => { const s = document.getElementById('sheet'); s.scrollTop = s.scrollHeight; }); await wait(250); await shot('b3-rules');
  await p.evaluate(() => document.querySelector('#sheet [data-close]').click()); await wait(400);
  await L.click(p, 'setBtn'); await wait(700); await shot('b4-settings');
  await p.evaluate(() => document.querySelector('#sheet [data-close]').click()); await wait(400);
  await p.evaluate(() => document.querySelector('#tabs [data-tab="solo"]').click()); await wait(200);
  await L.click(p, 'btnSolo'); await wait(650); await shot('c1-deal');
  const state = () => p.evaluate(() => { const v = CXAPP.UI.view; return v && v.R ? v.R.phase + ':' + (v.opt ? v.opt.k : '') + ':' + (CXAPP.UI.busy ? 1 : 0) : ''; });
  const until = async (re, ms = 30000) => { const t0 = Date.now(); for (;;) { const s = await state(); if (re.test(s)) return s; if (Date.now() - t0 > ms) throw new Error('timeout waiting for ' + re + ' at ' + s); if (/^setup:place:0/.test(s)) await L.playMove(p, 2).catch(() => {}); await wait(120); } };
  await until(/^play:draw:0/); await wait(500); await shot('c2-draw');
  await L.playMove(p, 2); await until(/^play:guess:0/); await wait(450);
  // a hidden tile of an opponent's, and what it really is
  const pick = () => p.evaluate(() => {
    const Tb = CXAPP.S.table(), R = Tb.R;
    for (const s of R.ps) { if (s === 0 || R.out.includes(s)) continue; const t = R.rows[s].find(t => !t.open); if (t) return { u: t.u, v: CX.valOf(t.id), bad: t.bad.slice() }; }
    return null;
  });
  let t = await pick();
  await L.sel(p, `#opps .tile[data-u="${t.u}"]`).click({ force: true }); await wait(420); await shot('d1-pick');
  await L.sel(p, `.pad .pk[data-v="${t.v}"]`).click(); await wait(300); await shot('d2-value');
  await L.sel(p, '[data-act="guess"]').click();
  await wait(330); await shot('d3-aim');
  await wait(520); await shot('d4-hit');
  await wait(170); await shot('d5-hit');
  await wait(420); await shot('d6-hit');
  await until(/^play:decide:0/); await wait(300); await shot('e1-decide');
  t = await pick();
  if (t) {
    const wrong = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].find(x => x !== t.v && !t.bad.includes(x));
    await L.sel(p, `#opps .tile[data-u="${t.u}"]`).click({ force: true }); await wait(300);
    await L.sel(p, `.pad .pk[data-v="${wrong}"]`).click(); await wait(200);
    await L.sel(p, '[data-act="guess"]').click();
    await wait(850); await shot('e2-miss');
    await wait(190); await shot('e3-miss');
    await wait(420); await shot('e4-miss');
    await wait(900); await shot('e5-after');
  }
  await p.evaluate(() => document.getElementById('ticker').click()); await wait(700); await shot('f1-log');
  await p.evaluate(() => document.querySelector('#sheet [data-close]').click()); await wait(400);
  await L.click(p, 'btnMenu'); await wait(700); await shot('f2-menu');
  const bad = L.report(p);
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
