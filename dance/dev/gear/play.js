/* The looks of the notes and hits on one sheet per size: node dance/dev/gear/play.js <out> [skin,…] [mode,…] [size,…] [hit,…] [beat] [zoom=1]   ('usual' = the usual look; hits go round with the skins) */
const { chromium } = require('playwright'), fs = require('fs');
const SZ = { p1: [390, 664, 1], p2: [375, 548, 1], l1: [667, 331, 1], l2: [844, 340, 1], t2: [1180, 820, 1], t1: [820, 1180, 1], d: [1440, 900, 0] };
(async () => {
  const [out, sk = 'usual,candy,pixel,tube,lamp,gem', ms = 'classic,fall,bubble,star', ss = 'p1', hs = '', beat = '30', zoom = '1'] = process.argv.slice(2), un = v => v === 'usual' ? '' : v; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const s of ss.split(',')) { const [w, h, t] = SZ[s], c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +zoom, hasTouch: !!t, isMobile: !!t }), p = await c.newPage(); p.on('pageerror', e => console.log(s, 'ERR', e.stack.slice(0, 700))); p.on('console', x => { if (x.type() === 'error') console.log(s, x.text().slice(0, 300)); });
    for (const m of ms.split(',')) { await p.goto(`${process.env.SITE || 'http://localhost:8080'}/dance/dev/play/?lv=1&hold=1&auto=1&bots=2&mode=${m}&touch=${t}`); await p.waitForFunction('window.G||window.RES', null, { timeout: 90000 }); let i = 0, q = +beat;
      for (const k of sk.split(',')) { const hit = hs ? hs.split(',')[i % hs.split(',').length] : k === 'usual' ? k : ['usual', 'star', 'petal', 'bubble', 'bolt', 'boom'][i % 6];
        await p.evaluate(([k, hit, q]) => { const A = DN.Play.Art; A.trial = { note: k, hit }; G.fx = Object.assign(new DN.Play.Fx(), { combo: G.fx.combo }); if (G.mode && G.mode.fx) G.mode.fx = G.fx; G.size(); STEP(q * G.spb); STEP(DN.Audio.time() + .07); PIC(); }, [un(k), un(hit), q]); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/${s}-${m}-${k}.png` }); i++; q += 4; } }
    await c.close(); }
  await b.close();
})();
