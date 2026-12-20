// node hoops/dev/tour.js <outdir> [only,names] : screenshots of every screen and a few match moments, in both languages
// and at several sizes; prints page errors. DPR=2 in the environment for sharper pictures. Needs the repo served at http://localhost:8080 (python3 -m http.server 8080).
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
  ['lobby', 'tall', '', 'zh'], ['lobby', 'mid', '', 'en'], ['setup-bot', 'mid', '?debug&scr=setup&m=bot', 'zh'], ['net', 'mid', '?scr=net', 'zh'],
  ['play-duo', 'tall', '?debug&mode=duo&li=8', 'zh', async p => wait(p, 2200)], ['play-blitz', 'mid', '?debug&mode=blitz', 'en', async p => wait(p, 1800)],
];
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  for (const [name, size, suf, lang, act] of shots) {
    const tag = name + '-' + size;
    if (only.length && !only.some(o => tag.includes(o))) continue;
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
  }
  await b.close();
})();
