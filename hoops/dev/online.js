// node hoops/dev/online.js : host and guest in two browsers through a local PeerServer
// needs: server on 8080 at the repo root, and `npx -p peer@1 peerjs --port 9000 --host 127.0.0.1`
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
  const H = await mk(1280, 720), Gs = await mk(844, 390);
  const url = 'http://localhost:8080/hoops/?debug&ph=127.0.0.1:9000';
  await H.goto(url); await H.waitForTimeout(600);
  await H.click('.mode.net'); await H.fill('#nameIn', 'Host'); await H.click('#openB');
  await H.waitForTimeout(1500);
  const code = await H.evaluate(() => document.querySelector('#roomCode').dataset.c); console.log('code', code);
  await Gs.goto(url); await Gs.waitForTimeout(600);
  await Gs.click('.mode.net'); await Gs.fill('#nameIn', 'Guest'); await Gs.fill('#codeIn', code); await Gs.click('#joinB');
  await Gs.waitForTimeout(2500);
  await H.screenshot({ path: '/tmp/claude-0/on-room.png' });
  await H.click('#roomGo'); await H.waitForTimeout(1800);
  // the guest shoots: hold 0.45 s
  await Gs.keyboard.down('Space'); await Gs.waitForTimeout(450); await Gs.screenshot({ path: '/tmp/claude-0/on-guest-hold.png' }); await Gs.keyboard.up('Space');
  await H.keyboard.down('KeyW'); await H.waitForTimeout(300); await H.keyboard.up('KeyW');
  await H.waitForTimeout(400);
  const st = await H.evaluate(() => { const G = __bh.G; return { shots: G.pl.map(p => p.shots), balls: G.world.balls.length, mode: G.mode }; });
  const gs = await Gs.evaluate(() => { const G = __bh.G; return { shots: G.pl.map(p => p.shots), balls: G.world.balls.length, guest: G.guest, ph: G.phase }; });
  console.log('host', JSON.stringify(st), 'guest', JSON.stringify(gs));
  await Gs.screenshot({ path: '/tmp/claude-0/on-guest.png' }); await H.screenshot({ path: '/tmp/claude-0/on-host.png' });
  // emotes go both ways: the guest's number key 2 shows on the host, the host's 4 on the guest
  await Gs.keyboard.press('Digit2'); await H.waitForTimeout(700);
  const eh = await H.evaluate(() => __bh.G.pl[1].emo && __bh.G.pl[1].emo.k);
  await H.waitForTimeout(600); await H.keyboard.press('Digit4'); await Gs.waitForTimeout(700);
  const eg = await Gs.evaluate(() => __bh.G.pl[0].emo && __bh.G.pl[0].emo.k);
  console.log('emotes: host saw guest', eh, '(want 1), guest saw host', eg, '(want 3)', eh === 1 && eg === 3 ? 'ok' : 'FAIL');
  await Gs.screenshot({ path: '/tmp/claude-0/on-guest-emote.png' });
  // force a goal on the host: let bots play both seats on the host page
  await H.evaluate(() => { __bh.G.pl[0].kind = 'bot'; });
  for (let i = 0; i < 60; i++) { const s = await Gs.evaluate(() => __bh.screen()); if (s === 'cups') { console.log('guest saw cups'); break; } await Gs.waitForTimeout(500); }
  await Gs.screenshot({ path: '/tmp/claude-0/on-guest-cups.png' });
  await H.waitForTimeout(3000);
  console.log('after cups: guest screen', await Gs.evaluate(() => __bh.screen() + ' round ' + __bh.G.round + ' wins ' + __bh.G.wins));
  // skip from the guest
  const lv0 = await H.evaluate(() => __bh.G.L.id);
  await Gs.evaluate(() => document.querySelector('#skipB').click()); await H.waitForTimeout(800);
  console.log('skip:', lv0, '->', await H.evaluate(() => __bh.G.L.id), 'guest', await Gs.evaluate(() => __bh.G.L.id));
  // new gadgets (2026-12-21): move the room to the cannon court, put a host ball into the guest-side cannon and one into the
  // water of the shutter court; the guest must see the ball wait inside the cannon, fly out on the same path, and sink
  const go = async id => { await H.evaluate(id => { const i = __bh.LV.LEVELS.findIndex(L => L.id === id); __bh.G.pl[0].kind = 'human'; __bh.G.order = __bh.G.order.map(() => i); __bhNet.ask('skip'); }, id); await H.waitForTimeout(2600); };
  await go('cannon');
  console.log('court: host', await H.evaluate(() => __bh.G.L.id), 'guest', await Gs.evaluate(() => __bh.G.L.id));
  await H.evaluate(() => { const w = __bh.G.world, cp = w.parts.find(p => p.t === 'cannon' && p.x > 640); w.addBall(0, cp.x, cp.y - 2, 0, 0); });
  await H.waitForTimeout(150);
  const inG = await Gs.evaluate(() => __bh.G.world.balls.filter(b => !b.dead).map(b => b.cap));
  await H.waitForTimeout(500);
  const fly = await Promise.all([H, Gs].map(p => p.evaluate(() => __bh.G.world.balls.filter(b => !b.dead && b.cap < 0 && b.y < 500).map(b => [Math.round(b.x), Math.round(b.y), Math.round(b.vx)]))));
  console.log('cannon: guest sees the ball inside', JSON.stringify(inG), 'then flying: host', JSON.stringify(fly[0]), 'guest', JSON.stringify(fly[1]),
    inG.some(c => c >= 0) && fly[0].length && fly[1].length && fly[1][0][2] < 0 && Math.abs(fly[0][0][0] - fly[1][0][0]) < 60 ? 'ok' : 'FAIL');
  await go('shutter');
  await H.evaluate(() => { const w = __bh.G.world; w.addBall(0, 400, 600, 0, 200); });
  await H.waitForTimeout(250);
  const wet = await Gs.evaluate(() => __bh.G.world.balls.filter(b => !b.dead).map(b => b.wet > 0));
  await H.waitForTimeout(900);
  const left = await Gs.evaluate(() => __bh.G.world.balls.filter(b => !b.dead && b.wet).length);
  console.log('water: guest sees the ball wet', JSON.stringify(wet), 'and gone after', left, wet.includes(true) && left === 0 ? 'ok' : 'FAIL');
  await Gs.screenshot({ path: '/tmp/claude-0/on-guest-gadgets.png' });
  console.log('errors', H.errs, Gs.errs);
  await b.close();
})();
