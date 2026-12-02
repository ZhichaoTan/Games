// Two browsers on a local PeerServer: create a room, join by link, play with clocks, undo, draw offer, chat,
// reconnect (guest and host), resign, rematch (sides swap), a checkmate, and leaving mid-game.
//   (scratch dir) npm install peer@1 && node_modules/.bin/peerjs --port 9000 --host 127.0.0.1      (signalling)
//   python3 -m http.server 8080 --bind 127.0.0.1                                                   (from the repo root)
//   node dev/online.js [zh|en]
const L = require('./lib');
const assert = require('assert');
const Q = '?ph=127.0.0.1:9000';
(async () => {
  const lang = process.argv[2] || 'zh';
  const b = await L.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const A = await L.open(b, { lang, query: Q, name: lang == 'zh' ? '阿超' : 'Zed' });
  // host a room: the host plays White, 5+3 clocks
  await A.evaluate(() => { document.querySelector('#tabs [data-tab="host"]').click(); });
  await A.waitForTimeout(300); await L.shot(A, `host-pane-${lang}`);
  await A.evaluate(() => { const D = CHAPP.DB.settings; D.hostSide = 'white'; D.hostClock = '5+3'; });
  await L.click(A, 'btnCreate');
  await L.waitFor(A, () => CHAPP.S && CHAPP.S.room && !document.getElementById('room').hidden);
  const code = await A.evaluate(() => CHAPP.S.code);
  console.log('room', code);
  await A.waitForTimeout(400); await L.shot(A, `room-wait-${lang}`);
  // the guest opens the invite link
  const B = await L.open(b, { lang, query: Q, hash: '#' + code, name: lang == 'zh' ? '小林' : 'Lin' });
  await L.waitFor(B, () => CHAPP.S && CHAPP.S.room && !document.getElementById('room').hidden);
  await L.waitFor(A, () => { const p = CHAPP.S.room.p[1]; return p && p.on; });
  await A.waitForTimeout(500); await L.shot(A, `room-host-${lang}`); await L.shot(B, `room-guest-${lang}`);
  await A.evaluate(() => document.querySelector('#roomActs .btn').click());
  await L.waitFor(A, () => CHAPP.G.mode == 'net'); await L.waitFor(B, () => CHAPP.G.mode == 'net');
  assert.strictEqual(await A.evaluate(() => CHAPP.G.side), 0); assert.strictEqual(await B.evaluate(() => CHAPP.G.side), 1);
  await A.waitForTimeout(2600);
  let P = [A, B]; // P[side] is the page playing that side
  const play = async n => {
    for (let i = 0; i < n; i++) {
      const len = await A.evaluate(() => CHAPP.G.moves.length), who = P[len % 2];
      await L.waitFor(who, len => CHAPP.G.moves.length == len && !CHAPP.G.over, len);
      const mv = await L.anyMove(who, 60); await L.move(who, mv);
      await L.waitFor(A, len => CHAPP.G.moves.length == len + 1, len); await L.waitFor(B, len => CHAPP.G.moves.length == len + 1, len);
      await A.waitForTimeout(300);
    }
  };
  const playMoves = async list => {
    for (const mv of list) {
      const len = await A.evaluate(() => CHAPP.G.moves.length), who = P[len % 2];
      await L.move(who, mv);
      await L.waitFor(A, len => CHAPP.G.moves.length == len + 1, len); await L.waitFor(B, len => CHAPP.G.moves.length == len + 1, len);
      await A.waitForTimeout(350);
    }
  };
  await play(7);
  await L.shot(A, `net-host-${lang}`); await L.shot(B, `net-guest-${lang}`);
  const clk = await A.evaluate(() => CHAPP.S.room.clk); console.log('clocks', JSON.stringify(clk));
  assert(clk && clk.left[0] < 300000 + 3 * 3000 && clk.left[0] > 250000, 'the clocks run with increments');
  await play(1);
  // undo: the guest (black) just moved; it asks to take back, the host accepts
  let len = await A.evaluate(() => CHAPP.G.moves.length);
  await L.click(B, 'tUndo'); await A.waitForTimeout(600);
  await L.shot(A, `net-ask-undo-${lang}`); await L.shot(B, `net-ask-wait-${lang}`);
  await A.evaluate(() => document.querySelector('#ovCard .btn.gold, #ovCard .btn.primary').click());
  await L.waitFor(A, len => CHAPP.G.moves.length < len, len);
  const len2 = await A.evaluate(() => CHAPP.G.moves.length);
  await L.waitFor(B, l => CHAPP.G.moves.length == l, len2);
  console.log('undo', len, '->', len2, 'side to move', len2 % 2);
  assert.strictEqual(len2 % 2, 1, 'after the undo it is black (the asker) to move');
  // draw offer from the host, declined
  await play(1);
  await L.click(A, 'tDraw'); await A.waitForTimeout(400);
  await A.evaluate(() => document.querySelector('#ovCard .btn.gold').click());
  await L.waitFor(B, () => CHAPP.S.room.ask && !document.getElementById('overlay').hidden);
  await B.waitForTimeout(400); await L.shot(B, `net-ask-draw-${lang}`); await L.shot(A, `net-ask-draw-wait-${lang}`);
  await B.evaluate(() => { const bs = document.querySelectorAll('#ovCard .btn'); bs[0].click(); });
  await L.waitFor(A, () => !CHAPP.S.room.ask);
  await A.waitForTimeout(700); await L.shot(A, `net-draw-no-${lang}`);
  assert.strictEqual(await A.evaluate(() => CHAPP.G.over), false);
  // chat
  await L.click(B, 'btnChat'); await B.waitForTimeout(400); await L.shot(B, `chat-${lang}`);
  await B.evaluate(() => document.querySelector('#sheet [data-e]').click());
  await A.waitForTimeout(600); await L.shot(A, `net-chat-${lang}`);
  await B.evaluate(() => { const x = document.querySelector('#sheet [data-close]'); if (x) x.click(); });
  // the guest reloads the page and comes back into the same game
  len = await A.evaluate(() => CHAPP.G.moves.length);
  await B.reload(); await B.waitForTimeout(600);
  if (await B.evaluate(() => !CHAPP.S)) await B.evaluate(() => { const r = document.querySelector('#resumeBox button'); if (r) r.click(); });
  await L.waitFor(B, len => CHAPP.S && CHAPP.G.mode == 'net' && CHAPP.G.moves.length == len, len, 20000);
  console.log('guest reconnected at ply', len);
  await play(4);
  await L.shot(A, `net-host2-${lang}`); await L.shot(B, `net-guest2-${lang}`);
  // the host reloads too (the room is restored from storage, the guest reconnects by itself)
  len = await A.evaluate(() => CHAPP.G.moves.length);
  await A.reload(); await A.waitForTimeout(600);
  if (await A.evaluate(() => !CHAPP.S)) await A.evaluate(() => { const r = document.querySelector('#resumeBox button'); if (r) r.click(); });
  await L.waitFor(A, len => CHAPP.S && CHAPP.G.mode == 'net' && CHAPP.G.moves.length == len, len, 20000);
  await L.waitFor(A, () => CHAPP.S.room.p[1].on, null, 30000);
  await L.waitFor(B, () => CHAPP.S.room.p[0].on !== false, null, 30000);
  console.log('host restored at ply', len);
  await play(2);
  // resign: the guest
  await L.click(B, 'tResign'); await B.waitForTimeout(400);
  await B.evaluate(() => { const bs = [...document.querySelectorAll('#ovCard button')]; (bs.find(x => x.classList.contains('danger')) || bs[bs.length - 1]).click(); });
  await L.waitFor(A, () => CHAPP.G.over); await L.waitFor(B, () => CHAPP.G.over);
  await A.waitForTimeout(1800); await L.shot(A, `net-result-host-${lang}`); await L.shot(B, `net-result-guest-${lang}`);
  let score = await A.evaluate(() => CHAPP.S.room.score); console.log('score', JSON.stringify(score));
  assert.deepStrictEqual(score, [1, 0, 0]);
  // rematch: both press it, sides swap
  const again = p => p.evaluate(() => document.getElementById('resAgain').click());
  await again(B); await A.waitForTimeout(500); await L.shot(A, `net-rematch-wait-${lang}`);
  await again(A);
  await L.waitFor(A, () => !CHAPP.G.over && CHAPP.G.moves.length == 0 && CHAPP.S.room.gameNo == 2, null, 10000);
  await L.waitFor(B, () => !CHAPP.G.over && CHAPP.G.moves.length == 0);
  assert.strictEqual(await A.evaluate(() => CHAPP.G.side), 1, 'sides swap on a rematch'); assert.strictEqual(await B.evaluate(() => CHAPP.G.side), 0);
  P = [B, A]; await A.waitForTimeout(2600);
  // a checkmate over the network: the host (now Black) mates in two
  await playMoves(['f2f3', 'e7e5', 'g2g4']);
  len = await A.evaluate(() => CHAPP.G.moves.length);
  await L.move(A, 'd8h4');
  await L.waitFor(B, len => CHAPP.G.moves.length == len + 1, len);
  await A.waitForTimeout(900); await L.shot(A, `net-mate-host-${lang}`); await L.shot(B, `net-mate-guest-${lang}`);
  await L.waitFor(A, () => CHAPP.G.over); await L.waitFor(B, () => CHAPP.G.over);
  await A.waitForTimeout(2600); await L.shot(A, `net-mate-result-host-${lang}`); await L.shot(B, `net-mate-result-guest-${lang}`);
  score = await A.evaluate(() => CHAPP.S.room.score); console.log('score', JSON.stringify(score));
  assert.deepStrictEqual(score, [2, 0, 0]);
  // game 3: the guest leaves in the middle and the host wins
  await again(A); await again(B);
  await L.waitFor(A, () => !CHAPP.G.over && CHAPP.G.moves.length == 0 && CHAPP.S.room.gameNo == 3, null, 10000);
  P = [A, B]; await A.waitForTimeout(2600); await play(3);
  await L.click(B, 'btnMenu'); await B.waitForTimeout(400); await L.shot(B, `net-menu-${lang}`);
  await B.evaluate(() => { const x = [...document.querySelectorAll('#sheet .item')].pop(); x.click(); }); await B.waitForTimeout(400);
  await L.shot(B, `net-leave-${lang}`);
  await B.evaluate(() => { const bs = [...document.querySelectorAll('#ovCard button')]; (bs.find(x => x.classList.contains('danger')) || bs[bs.length - 1]).click(); });
  await L.waitFor(A, () => CHAPP.G.over, null, 10000);
  await A.waitForTimeout(1800); await L.shot(A, `net-left-host-${lang}`);
  await B.waitForTimeout(600); await L.shot(B, `net-left-guest-${lang}`);
  console.log('final score', JSON.stringify(await A.evaluate(() => CHAPP.S.room.score)));
  const bad = L.report(A, B);
  await b.close();
  console.log(bad ? 'FAILED' : 'online ok');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
