// node hoops/dev/flow.js [outdir] [--only=lobby,emotes,match,switches,plain,rush,solo] : clicks through the game like a player and checks what happens.
// Every part has its own page with its own storage, three at a time; about a minute in all. Needs the repo served at http://localhost:8080
// (python3 -m http.server 8080). Pictures of the goal moments and of the result pages go to outdir.
const { chromium } = require('playwright');
const out = process.argv.slice(2).find(a => a[0] !== '-') || '/tmp/claude-0/hb/flow';
const only = ((process.argv.find(a => a.startsWith('--only=')) || '').split('=')[1] || '').split(',').filter(Boolean);
const B = 'http://localhost:8080/hoops/';
let pass = 0, fail = 0;
const wait = (p, ms) => p.waitForTimeout(ms);
async function until(p, fn, arg, ms) { try { await p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }); return true; } catch (e) { return false; } }
const prefs = p => p.evaluate(() => JSON.parse(localStorage.getItem('mh_bh_prefs') || '{}'));
const screen = p => p.evaluate(() => __bh.screen());
// the computer plays both sides, a little faster, until the result page
async function playOut(p, fast, ms, seen) {
  await p.evaluate(f => { window.__fast = f; }, fast);
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const st = await p.evaluate(() => { const G = __bh.G; if (__bh.screen() === 'play' && G.pl[0].kind === 'human') G.pl[0].kind = 'bot'; return { scr: __bh.screen(), ph: G && G.phase, bars: G && G.bars, cup: G && G.cupFly && G.cupFly.t, L: G && G.L && G.L.id }; });
    if (seen) await seen(st);
    if (st.scr === 'sheet') return true;
    await wait(p, 60);
  }
  return false;
}

const PARTS = {
  // the lobby and the set-up cards: your blob, two players swap when one takes the other's; a press and a throw with the keyboard
  async lobby(p, ok) {
    await p.click('#meChips .chip[aria-label="薄荷"]'); await wait(p, 150);
    ok((await prefs(p)).c1 === 'mint', 'lobby chip sets your blob (c1 = mint)');
    ok(await p.$eval('#meChips .chip.on', e => e.getAttribute('aria-label')) === '薄荷', 'lobby shows the picked blob');
    await p.click('.mode[data-mode="duo"]'); await wait(p, 300);
    ok(await screen(p) === 'setup', 'two players opens the set-up');
    let pr = await prefs(p); const c2was = pr.c2;
    await p.click('#pick .pcard >> nth=1 >> .ch[aria-label="薄荷"]'); await wait(p, 150);
    pr = await prefs(p); ok(pr.c2 === 'mint' && pr.c1 === c2was, 'P2 takes P1\'s blob: they swap (P1 = ' + pr.c1 + ', P2 = ' + pr.c2 + ')');
    await p.click('#pick .pcard >> nth=0 >> .ch[aria-label="可可"]'); await wait(p, 150);
    pr = await prefs(p); ok(pr.c1 === 'coco' && pr.c2 === 'mint', 'P1 picks a free blob (coco)');
    ok(await p.$eval('#pick .pcard >> nth=0', e => e.querySelector('.who b').textContent) === '可可', 'P1 card shows the new name');
    await p.click('#opts .seg[aria-label="赢几座奖杯"] button >> nth=0'); await wait(p, 100);
    ok((await prefs(p)).target === 3, 'cups segment changes the target');
    await p.click('#startB'); await wait(p, 600);
    const chars = await p.evaluate(() => __bh.G.chars);
    ok(chars[0] === 'coco' && chars[1] === 'mint', 'the match uses the picked blobs ' + chars);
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
    ok(await screen(p) === 'sheet', 'pause opens');
    await p.click('#sheet [data-a="home"]'); await wait(p, 400);
    ok(await screen(p) === 'title', 'home from pause');
    ok(await p.$eval('#meChips .chip.on', e => e.getAttribute('aria-label')) === '可可', 'lobby follows the set-up pick');
  },
  // against the computer: your pick, the computer never copies it; emotes and replies
  async emotes(p, ok) {
    await p.click('.mode[data-mode="bot"]'); await wait(p, 300);
    await p.click('#pick .pcard >> nth=0 >> .ch[aria-label="桃桃"]'); await wait(p, 150);
    ok((await prefs(p)).c1 === 'peach', 'vs computer: pick peach');
    await p.click('#opts .seg[aria-label="电脑强度"] button >> nth=0'); await wait(p, 100);
    ok((await prefs(p)).lv === 0, 'computer level segment works');
    await p.click('#startB'); await wait(p, 500);
    const chars = await p.evaluate(() => __bh.G.chars);
    ok(chars[0] === 'peach' && chars[1] !== 'peach', 'match blobs ' + chars);
    await wait(p, 1300);
    ok(await p.isVisible('#emoB'), 'emote button shows vs the computer');
    await p.click('#emoB'); await wait(p, 200);
    ok(await p.isVisible('#emoTray'), 'emote tray opens');
    await p.click('#emoTray button >> nth=0'); await wait(p, 100);
    ok(await p.evaluate(() => !!__bh.G.pl[0].emo), 'your emote shows');
    let replied = false;
    for (let k = 0; k < 6 && !replied; k++) { // the computer answers most emotes
      replied = await until(p, () => !!__bh.G.pl[1].emo, null, 1800);
      if (!replied) { await wait(p, 600); await p.keyboard.press('Digit' + (1 + (k % 6))); }
    }
    ok(replied, 'the computer answers with a face');
    await wait(p, 700); await p.keyboard.press('Digit3'); await wait(p, 100);
    ok(await p.evaluate(() => __bh.G.pl[0].emo && __bh.G.pl[0].emo.k === 2), 'number keys send emotes');
  },
  // a whole match without switches, both sides played by the computer
  async match(p, ok) {
    await p.evaluate(() => __bh.startMatch('bot', { c1: 'peach', c2: 'mochi', target: 2, lv: 2, diff: 0 }));
    let goal = 0, cup = 0, cups = 0;
    const end = await playOut(p, 2, 100000, async st => {
      if (st.ph === 'goal' && st.bars > 0.6 && goal < 2) await p.screenshot({ path: `${out}/goal-${goal++}.png` });
      if (st.cup > 0.15 && st.cup < 0.5 && !cup) { cup++; await p.screenshot({ path: `${out}/cup-fly.png` }); }
      if (st.scr === 'cups') { cups++; await wait(p, 700); if (cups === 1) await p.screenshot({ path: out + '/cups.png' }); await until(p, () => __bh.screen() !== 'cups', null, 4000); }
    });
    const fin = await p.evaluate(() => ({ wins: __bh.G.wins, text: (document.querySelector('#sheetIn h3') || {}).textContent, rows: document.querySelectorAll('#sheetIn .srow').length }));
    ok(end && Math.max(...fin.wins) === 2, 'match ends at 2 cups ' + JSON.stringify(fin));
    ok(fin.rows === 3, 'the result has three lines without switches');
    await wait(p, 900); await p.screenshot({ path: out + '/match-over.png' });
    ok(goal > 0, 'goal moment had the slow motion with bars');
    await p.click('#sheet [data-a="again"]').catch(() => {}); await wait(p, 500);
    ok(await p.evaluate(() => __bh.screen() === 'play' && __bh.G.wins.join() === '0,0'), 'play again starts a new match');
  },
  // the page of the extra switches: each one, the ready-made sets, kept for the next visit; then a match with them
  async switches(p, ok) {
    await p.click('.mode[data-mode="bot"]'); await wait(p, 300);
    ok(/全部关闭/.test(await p.$eval('#opts .exb', e => e.textContent)), 'the set-up says that all are off');
    await p.click('#opts .exb'); await wait(p, 300);
    ok(await screen(p) === 'extras', 'the button opens the page of the switches');
    const all = await p.$$eval('#exGrid .ext', l => l.map(e => [e.dataset.k, e.getAttribute('aria-checked')]));
    ok(all.length === 11 && all.every(e => e[1] === 'false'), 'eleven switches, all off at first');
    await p.click('#exGrid .ext[data-k="stun"]'); await p.click('#exGrid .ext[data-k="jump"]'); await wait(p, 150);
    ok((await prefs(p)).ex.join() === 'stun,jump', 'a click turns one on');
    await p.click('#exGrid .ext[data-k="jump"]'); await wait(p, 100);
    ok((await prefs(p)).ex.join() === 'stun', 'a second click turns it off');
    await p.click('#exSets button >> nth=2'); await wait(p, 100); ok((await prefs(p)).ex.length === 11, 'all on');
    await p.click('#exSets button >> nth=3'); await wait(p, 100); const r = (await prefs(p)).ex.length; ok(r >= 3 && r <= 5, 'at random: ' + r);
    await p.click('#exSets button >> nth=1'); await wait(p, 100); ok((await prefs(p)).ex.join() === 'stun,jump,items,event,gold,rules', 'our pick');
    await p.reload(); await wait(p, 900); ok((await prefs(p)).ex.length === 6, 'they are kept after a reload');
    ok(await p.$eval('.mode[data-mode="bot"] .exm', e => e.hidden), 'the tag in the lobby goes once the page has been seen');
    await p.click('.mode[data-mode="bot"]'); await wait(p, 300); await p.click('#opts .exb'); await wait(p, 200);
    await p.click('#exDone'); await wait(p, 300); ok(await screen(p) === 'setup', 'done goes back to the set-up');
    await p.click('#startB'); await wait(p, 1900);
    ok(await p.evaluate(() => Object.keys(__bh.G.ex).length === 6 && __bh.G.any), 'the match has them');
    // a short tap jumps and keeps the ball, a longer one throws
    await p.evaluate(() => { __bh.G.pl[1].kind = 'human'; }); await p.keyboard.down('KeyW'); await wait(p, 40); await p.keyboard.up('KeyW'); await wait(p, 130);
    const j = await p.evaluate(() => [__bh.G.world.blobs[0].hop, __bh.G.pl[0].shots, __bh.G.pl[0].hasBall]); ok(j[0] > 20 && j[1] === 0 && j[2], 'a tap jumps and keeps the ball ' + j);
    await wait(p, 900); await p.keyboard.down('KeyW'); await wait(p, 420); await p.keyboard.up('KeyW'); await wait(p, 120);
    ok(await p.evaluate(() => __bh.G.pl[0].shots) === 1, 'holding still throws');
    await p.evaluate(() => { __bh.G.pl[1].kind = 'bot'; __bh.G.target = 2; });
    const kinds = {}; let cups = 0;
    const end = await playOut(p, 2, 100000, async st => { kinds[st.L] = 1; if (st.scr === 'cups') { cups++; await until(p, () => __bh.screen() !== 'cups', null, 4000); } });
    ok(end, 'a match with six switches ends (' + Object.keys(kinds).join(' ') + ')');
    ok(await p.$$eval('#sheetIn .srow', l => l.length) === 4, 'the result also counts the knock-outs');
    await wait(p, 900); await p.screenshot({ path: out + '/extras-over.png' });
  },
  // one player's modes never have the switches
  async plain(p, ok) {
    await p.evaluate(() => { __bh.setEx(__bh.EX); });
    await p.click('.mode[data-mode="solo"]'); await wait(p, 700);
    ok(await p.$$eval('#ltabs .ltab', l => l.length) === 11, 'eleven chapters');
    await p.click('#ltabs .ltab >> nth=9'); await wait(p, 500);
    ok(await p.$$eval('#lgrid .lv', l => l.length) === 10 && await p.$$eval('#lgrid .lv.locked', l => l.length) === 0, 'the chapter of the new ways to win is open');
    await p.click('#lgrid button >> nth=3'); await wait(p, 700);
    ok(await p.evaluate(() => __bh.G.mode === 'solo' && __bh.G.L.id === 'boss' && !__bh.G.any && Object.keys(__bh.G.ex).length === 0), 'a level is without switches');
    ok(await p.isVisible('#hp1 .rl') && await p.isVisible('#tip'), 'the counter and the help line show');
    const end = await playOut(p, 3, 60000); ok(end, 'the monster can be beaten alone');
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('mh_bh_solo') || '{}')); ok(st.boss >= 1, 'its stars are saved ' + JSON.stringify(st));
    await wait(p, 900); await p.screenshot({ path: out + '/boss-clear.png' });
    await p.click('#sheet [data-a="levels"]'); await wait(p, 500); ok(await p.$eval('#ltabs [aria-selected=true] b', e => e.textContent) === '新赢法', 'back to the same chapter');
  },
  // the 60-second rush to its end
  async rush(p, ok) {
    await p.evaluate(() => { __bh.prefs.c1 = 'peach'; __bh.setEx(__bh.EX); });
    await p.click('.mode[data-mode="blitz"]'); await wait(p, 300);
    ok(!(await p.$('#opts .exb')), 'no switches for the rush');
    await p.click('#startB'); await wait(p, 300);
    ok(await p.evaluate(() => __bh.G.mode === 'blitz' && __bh.G.pl.length === 1 && __bh.G.chars[0] === 'peach' && !__bh.G.any), 'rush starts with your blob, without switches');
    await p.evaluate(() => { __bh.G.opts.lv = 2; });
    let shot = 0; const seen = {};
    const end = await playOut(p, 3, 60000, async st => { seen[st.L] = 1; if (!shot && await p.evaluate(() => __bh.G.score > 0)) { shot = 1; await p.screenshot({ path: out + '/blitz-play.png' }); } });
    await wait(p, 1500);
    const bz = await p.evaluate(() => ({ score: __bh.G.score, baskets: __bh.G.baskets, stored: JSON.parse(localStorage.getItem('mh_bh_blitz') || '{}'), rules: __bh.LV.LEVELS.filter(L => L.rule).map(L => L.id) }));
    ok(end, 'rush ends with its result ' + bz.score + ' points, ' + bz.baskets + ' baskets, courts ' + Object.keys(seen).length);
    ok(bz.score === 0 || Object.values(bz.stored).includes(bz.score), 'best score saved');
    ok(!Object.keys(seen).some(id => bz.rules.includes(id)), 'no court with its own way to win in the rush');
    await p.screenshot({ path: out + '/blitz-over.png' });
  },
  // solo without the test hooks: only the first old level is open, a clear opens the next, the new chapters are open
  async solo(p, ok) {
    await p.click('.mode[data-mode="solo"]'); await wait(p, 600);
    await p.click('#ltabs .ltab >> nth=0'); await wait(p, 300);
    await p.click('#lgrid button >> nth=0'); await wait(p, 300);
    ok(await p.evaluate(() => __bh.G && __bh.G.mode === 'solo' && __bh.G.li === 0), 'a level tile starts the level');
    await p.evaluate(() => { __bh.G.opts.lv = 2; });
    const end = await playOut(p, 2, 40000), got = await p.evaluate(() => JSON.parse(localStorage.getItem('mh_bh_solo') || '{}'));
    ok(end && Object.keys(got).length === 1, 'level cleared and its stars saved ' + JSON.stringify(got));
    await wait(p, 900); await p.screenshot({ path: out + '/solo-clear.png' });
    await p.goto(B); await wait(p, 700); await p.click('.mode[data-mode="solo"]'); await wait(p, 600); await p.click('#ltabs .ltab >> nth=0'); await wait(p, 400); // the page without ?debug
    ok(await p.$$eval('#lgrid .lv', l => l.map(e => e.classList.contains('locked') ? 0 : 1).join('')) === '1100000000', 'the next old level is open, the others wait');
    await p.click('#ltabs .ltab >> nth=4'); await wait(p, 300); ok(await p.$$eval('#lgrid .lv.locked', l => l.length) === 0, 'a new chapter is open from the start');
  }
};

(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), t0 = Date.now(), names = Object.keys(PARTS).filter(n => !only.length || only.includes(n)), queue = names.slice();
  await Promise.all([0, 1, 2].map(async () => {
    for (let n; (n = queue.shift());) {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'zh-CN' }), p = await ctx.newPage(), errs = [], log = [];
      const ok = (c, m) => { if (c) pass++; else fail++; log.push((c ? 'ok   ' : 'FAIL ') + m); };
      p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      try { await p.goto(B + '?debug'); await wait(p, 900); await PARTS[n](p, ok); } catch (e) { ok(false, 'stopped: ' + e.message.split('\n')[0]); }
      ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
      console.log('--- ' + n + '\n' + log.join('\n')); await ctx.close();
    }
  }));
  console.log(`flow: ${pass} passed, ${fail} failed, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
