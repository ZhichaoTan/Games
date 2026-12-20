// node hoops/dev/flow.js [outdir] : clicks through the game like a player and checks what happens: picking blobs in the lobby
// and in the set-up cards (two players swap when one takes the other's), a press and a throw with the keyboard, emotes and
// the computer's reply, a whole match against the computer, the 60-second rush to its end, one solo level. Takes about 2 minutes.
// Needs the repo served at http://localhost:8080 (python3 -m http.server 8080). Pictures of the goal moments go to outdir.
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp/claude-0/hb/flow';
const B = 'http://localhost:8080/hoops/?debug';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const wait = (p, ms) => p.waitForTimeout(ms);
async function until(p, fn, arg, ms) { try { await p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }); return true; } catch (e) { return false; } }
const prefs = p => p.evaluate(() => JSON.parse(localStorage.getItem('mh_bh_prefs') || '{}'));

(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('flow')) { localStorage.clear(); sessionStorage.setItem('flow', 1); } localStorage.setItem('mh_lang', '"zh"'); } catch (e) {} });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(B); await wait(p, 900);

  // 1. the lobby: your blob
  await p.click('#meChips .chip[aria-label="薄荷"]'); await wait(p, 150);
  ok((await prefs(p)).c1 === 'mint', 'lobby chip sets your blob (c1 = mint)');
  ok(await p.$eval('#meChips .chip.on', e => e.getAttribute('aria-label')) === '薄荷', 'lobby shows the picked blob');

  // 2. two players: pick, and take the other player's blob (they swap)
  await p.click('.mode[data-mode="duo"]'); await wait(p, 300);
  ok(await p.evaluate(() => __bh.screen()) === 'setup', 'two players opens the set-up');
  let pr = await prefs(p); const c2was = pr.c2;
  await p.click('#pick .pcard >> nth=1 >> .ch[aria-label="薄荷"]'); await wait(p, 150);
  pr = await prefs(p); ok(pr.c2 === 'mint' && pr.c1 === c2was, 'P2 takes P1\'s blob: they swap (P1 = ' + pr.c1 + ', P2 = ' + pr.c2 + ')');
  await p.click('#pick .pcard >> nth=0 >> .ch[aria-label="可可"]'); await wait(p, 150);
  pr = await prefs(p); ok(pr.c1 === 'coco' && pr.c2 === 'mint', 'P1 picks a free blob (coco)');
  ok(await p.$eval('#pick .pcard >> nth=0', e => e.querySelector('.who b').textContent) === '可可', 'P1 card shows the new name');
  await p.click('#opts .seg >> nth=0 >> button >> nth=0'); await wait(p, 100); // first to 3
  ok((await prefs(p)).target === 3, 'cups segment changes the target');
  await p.click('#startB'); await wait(p, 600);
  let chars = await p.evaluate(() => __bh.G.chars);
  ok(chars[0] === 'coco' && chars[1] === 'mint', 'the match uses the picked blobs ' + chars);
  // keyboard: P1 holds W, P2 holds ArrowUp
  await wait(p, 1300);
  await p.keyboard.down('KeyW'); await p.keyboard.down('ArrowUp'); await wait(p, 350);
  const holding = await p.evaluate(() => __bh.G.pl.map(q => q.hold));
  await p.keyboard.up('KeyW'); await p.keyboard.up('ArrowUp'); await wait(p, 120);
  const shots = await p.evaluate(() => __bh.G.pl.map(q => q.shots));
  ok(holding[0] && holding[1], 'W and Up charge both players');
  ok(shots[0] === 1 && shots[1] === 1, 'letting go throws (shots ' + shots + ')');
  // a press while the ball is coming back is kept (input buffering)
  await p.keyboard.down('KeyW'); await wait(p, 60);
  const buffered = await p.evaluate(() => { const q = __bh.G.pl[0]; return q.hold || q.pressT >= 0; });
  await p.keyboard.up('KeyW'); ok(buffered, 'a press right after a throw is not lost');
  await p.click('#pauseB'); await wait(p, 200);
  ok(await p.evaluate(() => __bh.screen()) === 'sheet', 'pause opens');
  await p.click('#sheet [data-a="home"]'); await wait(p, 400);
  ok(await p.evaluate(() => __bh.screen()) === 'title', 'home from pause');
  ok(await p.$eval('#meChips .chip.on', e => e.getAttribute('aria-label')) === '可可', 'lobby follows the set-up pick');

  // 3. vs the computer: your pick, the computer never copies it; emotes and replies
  await p.click('.mode[data-mode="bot"]'); await wait(p, 300);
  await p.click('#pick .pcard >> nth=0 >> .ch[aria-label="桃桃"]'); await wait(p, 150);
  ok((await prefs(p)).c1 === 'peach', 'vs computer: pick peach');
  await p.click('#opts .seg >> nth=1 >> button >> nth=0'); await wait(p, 100); // computer: easy
  ok((await prefs(p)).lv === 0, 'computer level segment works');
  await p.click('#startB'); await wait(p, 500);
  chars = await p.evaluate(() => __bh.G.chars);
  ok(chars[0] === 'peach' && chars[1] !== 'peach', 'match blobs ' + chars);
  await wait(p, 1300);
  ok(await p.isVisible('#emoB'), 'emote button shows vs the computer');
  await p.click('#emoB'); await wait(p, 200);
  ok(await p.isVisible('#emoTray'), 'emote tray opens');
  await p.screenshot({ path: out + '/emote-tray.png' });
  await p.click('#emoTray button >> nth=0'); await wait(p, 100);
  ok(await p.evaluate(() => !!__bh.G.pl[0].emo), 'your emote shows');
  let replied = false;
  for (let k = 0; k < 6 && !replied; k++) { // the computer answers most emotes
    replied = await until(p, () => !!__bh.G.pl[1].emo, null, 1800);
    if (!replied) { await wait(p, 600); await p.keyboard.press('Digit' + (1 + (k % 6))); }
  }
  ok(replied, 'the computer answers with a face');
  await p.keyboard.press('Digit3'); await wait(p, 100);
  ok(await p.evaluate(() => __bh.G.pl[0].emo && __bh.G.pl[0].emo.k === 2), 'number keys send emotes');

  // a whole match, both sides played by the computer, a little faster
  await p.evaluate(() => { window.__fast = 2; const G = __bh.G; G.target = 2; G.pl[0].kind = 'bot'; });
  let shotGoal = 0, shotCup = 0, rounds = 0; const t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    const st = await p.evaluate(() => ({ scr: __bh.screen(), ph: __bh.G && __bh.G.phase, wins: __bh.G && __bh.G.wins, slow: __bh.G && __bh.G.slow, bars: __bh.G && __bh.G.bars, cup: __bh.G && __bh.G.cupFly && __bh.G.cupFly.t }));
    if (st.scr === 'play') await p.evaluate(() => { if (__bh.G.pl[0].kind === 'human') __bh.G.pl[0].kind = 'bot'; });
    if (st.ph === 'goal' && st.bars > 0.6 && shotGoal < 2) { await p.screenshot({ path: `${out}/goal-${shotGoal++}.png` }); }
    if (st.cup > 0.15 && st.cup < 0.5 && shotCup < 1) { await p.screenshot({ path: `${out}/cup-fly.png` }); shotCup++; }
    if (st.scr === 'cups') { rounds++; await wait(p, 700); if (rounds === 1) await p.screenshot({ path: out + '/cups.png' }); await until(p, () => __bh.screen() !== 'cups', null, 4000); }
    if (st.scr === 'sheet') break;
    await wait(p, 60);
  }
  const fin = await p.evaluate(() => ({ scr: __bh.screen(), wins: __bh.G.wins, text: document.querySelector('#sheetIn h3') && document.querySelector('#sheetIn h3').textContent }));
  ok(fin.scr === 'sheet' && Math.max(...fin.wins) === 2, 'match ends at 2 cups ' + JSON.stringify(fin));
  await wait(p, 900); await p.screenshot({ path: out + '/match-over.png' });
  ok(shotGoal > 0, 'goal moment had the slow motion with bars');
  await p.click('#sheet [data-a="again"]').catch(() => {}); await wait(p, 500);
  ok(await p.evaluate(() => __bh.screen() === 'play' && __bh.G.wins.join() === '0,0'), 'play again starts a new match');
  await p.evaluate(() => { window.__fast = 1; __bh.toTitle(); }); await wait(p, 300);

  // 4. the 60-second rush to its end
  await p.click('.mode[data-mode="blitz"]'); await wait(p, 300);
  await p.click('#startB'); await wait(p, 300);
  ok(await p.evaluate(() => __bh.G.mode === 'blitz' && __bh.G.pl.length === 1 && __bh.G.chars[0] === 'peach'), 'rush starts with your blob');
  await p.evaluate(() => { window.__fast = 3; __bh.G.pl[0].kind = 'bot'; __bh.G.opts.lv = 2; });
  let best0 = 0;
  for (let k = 0; k < 400; k++) {
    const st = await p.evaluate(() => ({ scr: __bh.screen(), clock: __bh.G.clock, score: __bh.G.score, ph: __bh.G.phase }));
    if (st.scr === 'play') await p.evaluate(() => { if (__bh.G.pl[0].kind !== 'bot') __bh.G.pl[0].kind = 'bot'; });
    if (st.score > 0 && !best0) { best0 = st.score; await p.screenshot({ path: out + '/blitz-play.png' }); }
    if (st.scr === 'sheet') break;
    await wait(p, 150);
  }
  await wait(p, 1500);
  const bz = await p.evaluate(() => ({ scr: __bh.screen(), score: __bh.G.score, baskets: __bh.G.baskets, stored: JSON.parse(localStorage.getItem('mh_bh_blitz') || '{}') }));
  ok(bz.scr === 'sheet', 'rush ends with its result ' + JSON.stringify(bz));
  ok(bz.score === 0 || Object.values(bz.stored).includes(bz.score), 'best score saved');
  await p.screenshot({ path: out + '/blitz-over.png' });
  await p.evaluate(() => { window.__fast = 1; __bh.toTitle(); }); await wait(p, 300);

  // 5. one solo level
  await p.click('.mode[data-mode="solo"]'); await wait(p, 600);
  await p.click('#lgrid button >> nth=0'); await wait(p, 300);
  ok(await p.evaluate(() => __bh.G && __bh.G.mode === 'solo'), 'a level tile starts the level');
  await p.evaluate(() => { window.__fast = 2; __bh.G.pl[0].kind = 'bot'; __bh.G.opts.lv = 2; });
  const solo = await until(p, () => __bh.screen() === 'sheet', null, 40000);
  const got = await p.evaluate(() => JSON.parse(localStorage.getItem('mh_bh_solo') || '{}'));
  ok(solo && Object.keys(got).length === 1, 'level cleared and its stars saved ' + JSON.stringify(got));
  await wait(p, 900); await p.screenshot({ path: out + '/solo-clear.png' });

  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(`flow: ${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
