// 结算面板只画一次、彩纸每局最多一次：房主 + 一个朋友 + 两个电脑，托管打完一局，朋友点"下一局"、房主"看看牌桌"（看的时候结算不自己弹回来）再回来
// 先开本地 PeerServer（见 online.js），再跑：node resonce.js http://127.0.0.1:8765/mahjong/
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/mahjong/';
const PH = '?ph=127.0.0.1:9000';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async (name) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await ctx.addInitScript(n => { localStorage.setItem('mh_name', JSON.stringify(n)); localStorage.setItem('mh_lang', JSON.stringify('zh')); localStorage.setItem('mh_mj_prefs', JSON.stringify({ speed: 'fast' })); }, name);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.addInitScript(() => {
      window.__heads = 0; window.__conf = 0;
      new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; if (n.classList.contains('confetti')) window.__conf++; if (n.matches('.res-head') || n.querySelector && n.querySelector('.res-head')) window.__heads++; } })
        .observe(document, { childList: true, subtree: true });
    });
    return p;
  };
  const H = await mk('Host');
  await H.goto(BASE + PH); await sleep(700);
  await H.click('#tabs [data-tab="host"]'); await H.click('#btnCreate');
  await H.waitForFunction(() => /^[A-Z0-9]{4}$/.test(document.getElementById('roomCode').textContent.trim()), null, { timeout: 15000 });
  const code = (await H.textContent('#roomCode')).trim();
  const A = await mk('Ann'); await A.goto(BASE + PH + '#' + code);
  await H.waitForFunction(() => document.querySelectorAll('#seats4 .rs:not(.empty)').length === 2, null, { timeout: 20000 });
  await H.click('#roomActs .btn.gold');
  await A.waitForFunction(() => MJAPP.ui.view && MJAPP.ui.view.R, null, { timeout: 15000 });
  for (const p of [H, A]) await p.evaluate(() => MJAPP.S.setAuto(true));
  await H.waitForFunction(() => document.getElementById('resFoot'), null, { timeout: 240000 });
  await A.waitForFunction(() => document.getElementById('resFoot'), null, { timeout: 30000 });
  const h0 = await H.evaluate(() => [window.__heads, window.__conf]);
  await sleep(2500);
  console.log('ready', JSON.stringify(await H.evaluate(() => MJAPP.S.room.ready)), await A.evaluate(() => document.getElementById('resFoot').innerText.replace(/\n/g, ' / ')));
  await A.evaluate(() => { const b = document.getElementById('btnNext'); if (b) b.click(); });   // 朋友点下一局：房主这边会收到新的状态
  await sleep(4000);
  const h1 = await H.evaluate(() => [window.__heads, window.__conf]);
  ok(h1[0] === h0[0], `host result sheet not redrawn after the friend got ready (draws ${h0[0]} → ${h1[0]})`);
  // 房主每 3 秒同步一次状态：看牌桌的时候结算面板不能自己又弹出来
  await H.click('#btnPeek'); await sleep(4500);
  ok(await H.evaluate(() => !document.getElementById('sheet').classList.contains('on') && !document.getElementById('peekBack').hidden), 'the result sheet stays closed while the host looks at the table');
  await H.click('#peekBack'); await sleep(1500);
  const h2 = await H.evaluate(() => [window.__heads, window.__conf]);
  ok(h2[0] === h1[0] + 1, `peek and back reopens the sheet once (${h1[0]} → ${h2[0]})`);
  ok(h2[1] <= 1, `confetti at most once this round on the host (${h2[1]})`);
  const a = await A.evaluate(() => [window.__heads, window.__conf]);
  ok(a[1] <= 1, `confetti at most once this round on the friend (${a[1]}, sheet draws ${a[0]})`);
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(bad ? 'FAILED' : 'all ok');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
