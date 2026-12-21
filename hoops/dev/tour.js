// node hoops/dev/tour.js <outdir> [only,names] : screenshots of every screen and a few match moments, in both languages
// and at several sizes, three pages at a time; prints page errors. DPR=2 in the environment for sharper pictures. Needs the repo served at http://localhost:8080 (python3 -m http.server 8080).
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp/claude-0/hb/tour';
const only = (process.argv[3] || '').split(',').filter(Boolean);
const SIZES = { desk: [1280, 720], wide: [1440, 900], phone: [390, 664], small: [375, 548], tall: [390, 750], mid: [360, 670], side: [844, 390] };
const B = 'http://localhost:8080/hoops/';
// each shot: [name, size, url suffix, lang, async (page) => {...} before the picture]
const wait = (p, ms) => p.waitForTimeout(ms);
const shots = [
  ['lobby', 'desk', '', 'zh'], ['lobby-en', 'desk', '', 'en'], ['lobby', 'phone', '', 'zh'], ['lobby', 'small', '', 'zh'], ['lobby', 'side', '', 'zh'], ['lobby-en', 'phone', '', 'en'], ['lobby', 'wide', '', 'zh'],
  ['setup-duo', 'desk', '?debug&scr=setup&m=duo', 'zh'], ['setup-duo', 'phone', '?debug&scr=setup&m=duo', 'zh'], ['setup-duo', 'side', '?debug&scr=setup&m=duo', 'zh'],
  ['setup-bot', 'desk', '?debug&scr=setup&m=bot', 'en'], ['setup-bot', 'phone', '?debug&scr=setup&m=bot', 'zh'], ['setup-blitz', 'phone', '?debug&scr=setup&m=blitz', 'zh'], ['setup-blitz', 'desk', '?debug&scr=setup&m=blitz', 'zh'],
  ['levels', 'desk', '?scr=levels', 'zh', async p => wait(p, 900)], ['levels', 'phone', '?scr=levels', 'zh', async p => wait(p, 900)], ['levels', 'side', '?scr=levels', 'zh', async p => wait(p, 900)],
  ['net', 'desk', '?scr=net', 'zh'], ['net', 'phone', '?scr=net', 'zh'], ['net', 'side', '?scr=net', 'en'],
  ['play-intro', 'desk', '?debug&mode=duo&li=3', 'zh', async p => wait(p, 500)],
  ['play-charge', 'desk', '?debug&mode=bot&li=0', 'zh', async p => { await wait(p, 1600); await p.keyboard.down('Space'); await wait(p, 420); }],
  ['play-charge', 'phone', '?debug&mode=bot&li=0', 'zh', async p => { await wait(p, 1600); await p.evaluate(() => { __bh.G.pl[0].wantDown = true; }); await wait(p, 420); }],
  ['play-duo', 'side', '?debug&mode=duo&li=5', 'en', async p => wait(p, 2200)],
  ['play-blitz', 'desk', '?debug&mode=blitz', 'zh', async p => { await wait(p, 1500); await p.evaluate(() => { const G = __bh.G; G.score = 700; G.chain = 3; G.clock = 8.6; }); await wait(p, 300); }],
  ['play-blitz', 'phone', '?debug&mode=blitz', 'zh', async p => { await wait(p, 1500); await p.evaluate(() => { const G = __bh.G; G.score = 300; G.chain = 2; G.clock = 31; }); await wait(p, 300); }],
  ['emote', 'desk', '?debug&mode=bot&li=2', 'zh', async p => { await wait(p, 1600); await p.evaluate(() => { __bh.emote(0, 2); }); await wait(p, 300); await p.click('#emoB'); await wait(p, 300); }],
  ['emote', 'phone', '?debug&mode=bot&li=2', 'zh', async p => { await wait(p, 1600); await p.click('#emoB'); await wait(p, 300); }],
  ['emote', 'side', '?debug&mode=bot&li=2', 'zh', async p => { await wait(p, 1600); await p.click('#emoB'); await wait(p, 300); }],
  ['cups', 'desk', '?debug&mode=bot&target=5', 'zh', async p => { await wait(p, 800); await p.evaluate(() => { const G = __bh.G; G.wins = [2, 1]; G.winner = 0; G.streak = { who: 0, n: 2 }; G.phase = 'done'; __bh.showCups(G); }); await wait(p, 900); }],
  ['cups', 'phone', '?debug&mode=duo&target=5', 'zh', async p => { await wait(p, 800); await p.evaluate(() => { const G = __bh.G; G.wins = [2, 3]; G.winner = 1; G.phase = 'done'; __bh.showCups(G); }); await wait(p, 900); }],
  ['result', 'desk', '?debug&mode=bot&target=3', 'zh', async p => { await wait(p, 800); await p.evaluate(() => { const G = __bh.G; G.wins = [3, 1]; G.stats = [{ shots: 9, goals: 3, swish: 1 }, { shots: 7, goals: 1, swish: 0 }]; __bh.matchOver(); }); await wait(p, 900); }],
  ['result', 'phone', '?debug&mode=duo&target=3', 'en', async p => { await wait(p, 800); await p.evaluate(() => { const G = __bh.G; G.wins = [1, 3]; G.stats = [{ shots: 5, goals: 1, swish: 0 }, { shots: 8, goals: 3, swish: 2 }]; __bh.matchOver(); }); await wait(p, 900); }],
  ['result', 'side', '?debug&mode=bot&target=3', 'zh', async p => { await wait(p, 800); await p.evaluate(() => { const G = __bh.G; G.wins = [1, 3]; __bh.matchOver(); }); await wait(p, 900); }],
  ['blitzres', 'phone', '?debug&mode=blitz', 'zh', async p => { await wait(p, 800); await p.evaluate(() => { const G = __bh.G; G.score = 1900; G.baskets = 9; G.swishes = 3; G.maxMult = 4; __bh.blitzOver(G); }); await wait(p, 2200); }],
  ['clear', 'desk', '?debug&mode=solo&li=4', 'zh', async p => { await wait(p, 800); await p.evaluate(() => { const G = __bh.G; G.soloShots = 2; __bh.soloClear(G); }); await wait(p, 1200); }],
  ['pause', 'phone', '?debug&mode=duo', 'zh', async p => { await wait(p, 900); await p.evaluate(() => __bh.togglePause()); await wait(p, 600); }],
  // the extra switches: their page, the set-up with some on, matches with them, the courts with their own way to win
  ['extras', 'desk', '?debug&scr=extras', 'zh', async p => { await p.evaluate(() => __bh.setEx(['stun', 'jump', 'items', 'event', 'gold', 'rules'])); await wait(p, 300); }], ['extras', 'phone', '?debug&scr=extras', 'zh', async p => { await p.evaluate(() => __bh.setEx(['stun', 'jump'])); await wait(p, 300); }],
  ['extras', 'side', '?debug&scr=extras', 'en', async p => { await p.evaluate(() => __bh.setEx(__bh.EX)); await wait(p, 300); }], ['extras', 'small', '?debug&scr=extras', 'en', async p => wait(p, 300)],
  ['setup-ex', 'phone', '?debug&scr=setup&m=bot', 'zh', async p => { await p.evaluate(() => { __bh.setEx(['stun', 'jump', 'items', 'rules']); __bh.openSetup('bot'); }); await wait(p, 300); }],
  ['levels-win', 'desk', '?scr=levels&ch=win', 'zh', async p => wait(p, 900)], ['levels-win', 'side', '?scr=levels&ch=win', 'en', async p => wait(p, 900)],
  ['ex-stun', 'side', '?debug&mode=duo&li=1&ex=stun,jump', 'zh', async p => { await wait(p, 2000); await p.evaluate(() => { const G = __bh.G; __bh.daze(G, G.pl[1], 3); G.pl[0].wantDown = true; setTimeout(() => { G.pl[0].wantDown = false; }, 60); }); await wait(p, 300); }],
  ['ex-items', 'desk', '?debug&mode=duo&li=0&ex=items', 'zh', async p => { await wait(p, 2000); await p.evaluate(() => { const G = __bh.G; __bh.spawnItem(G, 'bomb'); __bh.giveItem(G, 0, 'triple', 400, 300); __bh.giveItem(G, 0, 'freeze', 400, 300); }); await wait(p, 500); }],
  ['ex-event', 'phone', '?debug&mode=bot&li=2&ex=event', 'en', async p => { await wait(p, 2000); await p.evaluate(() => __bh.startEvent(__bh.G, 'dark')); await wait(p, 3200); }],
  ['rule-boss', 'phone', '?debug&mode=bot&li=106&ex=best', 'zh', async p => wait(p, 2200)], ['rule-paint', 'side', '?debug&mode=bot&li=105&ex=best', 'zh', async p => wait(p, 2200)], ['rule-stars', 'desk', '?debug&mode=duo&li=112&ex=best', 'en', async p => wait(p, 2200)],
  ['lobby', 'tall', '', 'zh'], ['lobby', 'mid', '', 'en'], ['setup-bot', 'mid', '?debug&scr=setup&m=bot', 'zh'], ['net', 'mid', '?scr=net', 'zh'],
  ['play-duo', 'tall', '?debug&mode=duo&li=8', 'zh', async p => wait(p, 2200)], ['play-blitz', 'mid', '?debug&mode=blitz', 'en', async p => wait(p, 1800)],
];
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const queue = shots.filter(s => !only.length || only.some(o => (s[0] + '-' + s[1]).includes(o)));
  await Promise.all([0, 1, 2].map(async () => { for (let s; (s = queue.shift());) {
    const [name, size, suf, lang, act] = s, tag = name + '-' + size;
    const [w, h] = SIZES[size], mobile = w < 900 || h < 520;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +(process.env.DPR || 1), isMobile: mobile, hasTouch: mobile });
    await ctx.addInitScript(l => { try { localStorage.setItem('mh_lang', JSON.stringify(l)); } catch (e) {} }, lang);
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(B + suf); await wait(p, 900);
    if (act) await act(p);
    await p.screenshot({ path: `${out}/${tag}.png` });
    console.log(tag, errs.length ? 'ERRORS ' + errs.slice(0, 3).join(' | ') : 'ok');
    await ctx.close();
  } }));
  await b.close();
})();
