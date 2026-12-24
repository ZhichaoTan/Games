/* node tails/dev/app.js <name> [step ...]   opens the built page and walks through it, one picture for every step. Server on 8080 at the repo root.
   W, H, D = size and pixel ratio; L = zh | en; TOUCH=0 for a computer; SAVE = file with a saved game; Q = quality. Steps are JavaScript, or a word from STEPS. */
const { chromium } = require('playwright'), fs = require('fs'); const [,, name, ...steps] = process.argv, W = +process.env.W || 390, H = +process.env.H || 750, D = +process.env.D || 1, L = process.env.L || 'zh', out = process.env.OUT || '/home/claude/work/shots';
const STEPS = {
  /* runs the scene n seconds without drawing, then draws */
  run: n => `(() => { const G = TT.G, V = G.V, r = V.render; V.render = () => {}; const S = G.scene; for (let i = 0; i < ${n} * 60 && G.scene === S && !S.shown; i++) { G.scene.frame(1 / 60); } V.render = r; S.frame(1 / 60); return S.race ? [S.race.t.toFixed(2), S.me.s.toFixed(0), S.me.place, S.ph] : 'lobby'; })()`,
  /* stops the loop: from here on time only passes with run */
  hold: () => `(() => { TT.G.still = true; return 1; })()`,
  /* sets the clock of the race and draws */
  at: t => `(() => { const S = TT.G.scene; S.race.t = ${t}; for (let i = 0; i < 2; i++) S.frame(1 / 60); return S.race.t.toFixed(2); })()`,
  /* the stand-in steers */
  bot: () => `(() => { const S = TT.G.scene; S.me.bot = new TT.Bot(1, 5); return 1; })()`,
};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), touch = process.env.TOUCH !== '0', c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: D, isMobile: touch, hasTouch: touch, locale: L === 'zh' ? 'zh-CN' : 'en-US' }), p = await c.newPage(), errs = [];
  p.on('console', m => { const t = m.text(); if (!/GL Driver|GPU stall/.test(t)) { errs.push(t.slice(0, 700)); } }); p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e.message).slice(0, 700)));
  await p.addInitScript(([l, save, q]) => { localStorage.setItem('mh_lang', JSON.stringify(l)); if (save) localStorage.setItem('mh_tl_save', save); window.QT = q; }, [L, process.env.SAVE ? fs.readFileSync(process.env.SAVE, 'utf8') : '', process.env.Q || '']);
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8080) + '/tails/' + (process.env.HASH || '')); let k = 0; const shot = async () => { await p.screenshot({ path: `${out}/${name}-${k++}.png`, timeout: 60000 }); };
  try { await p.waitForFunction("document.documentElement.classList.contains('up')", null, { timeout: 60000 }); } catch (e) { console.log('did not start'); await shot(); }
  await p.waitForTimeout(700); if (!steps.length) await shot();
  for (const s of steps) { const [n, a] = s.split(':'); if (n === 'shot') { await shot(); continue; } if (n === 'wait') { await p.waitForTimeout(+a); continue; } if (n === 'tap') { try { await p.locator(s.slice(4)).first().click({ timeout: 8000 }); } catch (e) { console.log('no tap', s, e.message.split('\n')[0]); } continue; } if (n === 'race') { try { await p.waitForFunction('TT.G.scene && TT.G.scene.race && TT.G.scene.race.t > -90 && !document.querySelector("#iris.in")', null, { timeout: 50000 }); } catch (e) { console.log('no race'); } continue; } try { const r = await p.evaluate(STEPS[n] ? STEPS[n](a) : s); if (r !== undefined) console.log(s.slice(0, 60), '->', JSON.stringify(r)); } catch (e) { console.log('step', s.slice(0, 80), e.message.split('\n')[0]); } }
  const u = {}; for (const e of errs) u[e] = (u[e] || 0) + 1; for (const e in u) console.log(u[e] + 'x', e); await b.close();
})();
