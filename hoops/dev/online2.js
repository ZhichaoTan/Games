// node hoops/dev/online2.js [out folder] [--host=1280x720] [--guest=844x390] : the extra switches online, in two browser pages, with pictures of both at the same moment.
// The host switches some on in the room; the guest sees them there. Then on a few courts: items, a surprise, a knock-out, a jump, a rule.
// needs: server on 8080 at the repo root, and `npx -p peer@1 peerjs --port 9000 --host 127.0.0.1`. About 50 s.
const { chromium } = require('playwright'), path = require('path');
const OUT = process.argv.slice(2).find(a => a[0] !== '-') || '/tmp/claude-0'; let bad = 0;
const size = (k, d) => ((process.argv.find(a => a.startsWith('--' + k + '=')) || '=' + d).split('=')[1]).split('x').map(Number), HS = size('host', '1280x720'), GS = size('guest', '844x390');
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  const mk = async (w, h, touch) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch, locale: 'zh-CN' }); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
  const H = await mk(HS[0], HS[1], HS[0] < 1000), E = await mk(GS[0], GS[1], GS[0] < 1000), url = 'http://localhost:8080/hoops/?debug&ph=127.0.0.1:9000&lag=40';
  await Promise.all([H.goto(url), E.goto(url)]); await H.waitForTimeout(700);
  await H.click('.mode.net'); await H.fill('#nameIn', '小王'); await H.click('#openB'); await H.waitForTimeout(1300);
  const code = await H.evaluate(() => document.querySelector('#roomCode').dataset.c);
  await E.click('.mode.net'); await E.fill('#nameIn', '小李'); await E.fill('#codeIn', code); await E.click('#joinB'); await E.waitForTimeout(2200);
  // the switches, from the room
  await H.click('#roomOpts .exb, #roomOpts button >> nth=0'); await H.waitForTimeout(500);
  ok(await H.evaluate(() => __bh.screen()) === 'extras', 'the room opens the page of the extra switches');
  await H.evaluate(() => { __bh.setEx(__bh.EX.slice()); }); await H.waitForTimeout(300); await H.screenshot({ path: path.join(OUT, 'on2-extras.png') });
  await H.click('#exDone'); await H.waitForTimeout(600);
  await H.screenshot({ path: path.join(OUT, 'on2-room-host.png') }); await E.screenshot({ path: path.join(OUT, 'on2-room-guest.png') });
  ok(await E.evaluate(() => __bhNet.room.opt.ex.length) === await H.evaluate(() => __bh.EX.length), 'the guest’s room knows the switches');
  await H.click('#roomGo'); await H.waitForTimeout(900);
  const both = async name => { await Promise.all([H.screenshot({ path: path.join(OUT, 'on2-' + name + '-host.png') }), E.screenshot({ path: path.join(OUT, 'on2-' + name + '-guest.png') })]); };
  const go = async id => { await H.evaluate(id => { const i = __bh.LV.LEVELS.findIndex(L => L.id === id); __bh.G.order = __bh.G.order.map(() => i); __bhNet.ask('skip'); }, id); await H.waitForTimeout(2700); };
  const g = f => E.evaluate(f), h = f => H.evaluate(f);
  await go('warm');
  await h(() => { __bh.spawnItem(__bh.G, 'triple'); __bh.spawnItem(__bh.G, 'freeze'); __bh.giveItem(__bh.G, 1, 'triple', 500, 260); }); await H.waitForTimeout(300);
  ok(await g(() => __bh.G.world.items.length) === 2 && await g(() => __bh.G.pl[1].item) === 'triple', 'items: the guest sees the bubbles and has the triple shot');
  await both('items');
  await g(() => { __bh.G.pl[1].wantDown = true; }); await E.waitForTimeout(420); await g(() => { __bh.G.pl[1].wantDown = false; }); await E.waitForTimeout(260);
  const n3 = await Promise.all([h(() => __bh.G.world.balls.filter(b => b.owner === 1 && !b.dead).length), g(() => __bh.G.world.balls.filter(b => b.owner === 1 && !b.dead).length)]);
  ok(n3[0] === 3 && n3[1] === 3, 'the guest’s triple shot is three balls on both pages (' + n3 + ')'); await both('triple');
  await h(() => { __bh.daze(__bh.G, __bh.G.pl[1], 3); }); await H.waitForTimeout(250);
  ok(await g(() => __bh.G.pl[1].stun > 2), 'the guest is knocked out on its own page'); await both('stun');
  for (let i = 0; i < 6; i++) { await g(() => { __bh.G.pl[1].wantDown = true; }); await E.waitForTimeout(50); await g(() => { __bh.G.pl[1].wantDown = false; }); await E.waitForTimeout(50); }
  await H.waitForTimeout(200); const st = await Promise.all([h(() => __bh.G.pl[1].stun), g(() => __bh.G.pl[1].stun)]);
  ok(st[0] < 1.6 && Math.abs(st[0] - st[1]) < 0.25, 'tapping wakes it sooner, on both pages alike (' + st.map(v => v.toFixed(2)) + ')');
  await H.waitForTimeout(1700);
  await g(() => { __bh.G.pl[1].wantDown = true; }); await E.waitForTimeout(60); await g(() => { __bh.G.pl[1].wantDown = false; }); await E.waitForTimeout(160);
  const hop = await Promise.all([h(() => __bh.G.world.blobs[1].hop), g(() => __bh.G.world.blobs[1].hop)]);
  ok(hop[0] > 25 && hop[1] > 25, 'a tap jumps, on both pages (' + hop.map(Math.round) + ')'); await both('jump');
  await h(() => { __bh.startEvent(__bh.G, 'moon'); }); await H.waitForTimeout(2300);
  ok(await g(() => __bh.G.xs.k) === 'moon' && await g(() => __bh.G.world.gm < 0.7), 'a surprise runs on the guest’s page'); await both('moon');
  await go('boss'); await h(() => { const w = __bh.G.world, p = w.parts.find(p => p.t === 'boss'); w.addBall(0, p.x - 120, p.y, 900, 0); }); await H.waitForTimeout(420);
  const bs = await Promise.all([h(() => __bh.G.rs.sc.join()), g(() => __bh.G.rs.sc.join()), g(() => __bh.G.world.parts.find(p => p.t === 'boss').hp)]);
  ok(bs[0] === bs[1] && +bs[1][0] >= 1, 'the monster’s hits are counted on both pages (' + bs + ')'); await both('boss');
  await go('paint'); await h(() => { const w = __bh.G.world, p = w.parts.filter(p => p.mat === 'paint'); w.addBall(0, p[0].x, p[0].y - 60, 0, 300); w.addBall(1, p[2].x, p[2].y - 60, 0, 300); }); await H.waitForTimeout(500);
  const pt = await Promise.all([H, E].map(p => p.evaluate(() => __bh.G.world.parts.filter(p => p.mat === 'paint').map(p => p.own).join()))); ok(pt[0] === pt[1] && /0/.test(pt[0]) && /1/.test(pt[0]), 'painted pads look the same (' + pt.join(' | ') + ')'); await both('paint');
  await go('potato'); await both('potato');
  console.log('errors', H.errs, E.errs); if (H.errs.length || E.errs.length) bad++;
  await b.close(); console.log(bad ? bad + ' FAILED' : 'online2: all right'); process.exit(bad ? 1 : 0);
})();
