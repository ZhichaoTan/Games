/* node dance/dev/shell/start.js [classic,fall,bubble,star]   a new player taps "dance": how long until the lesson stands, after skipping it until the song stands, and the longest time the page gave no answer. Nothing is replaced; no 3D (GL=1: with it, through the queue for 3D; then only the times are printed). */
const { chromium } = require('playwright'), E = process.env, MODES = (process.argv[2] || 'classic,fall,bubble,star').split(','); let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n + (x === undefined ? '' : '  ' + x)); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'].concat(E.GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : []) });
  for (const m of MODES) {
    const c = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, locale: 'zh-CN' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)));
    await p.addInitScript(m => { if (!localStorage.mh_dn_save) localStorage.mh_dn_save = JSON.stringify({ v: 1, dancer: 'nova', cal: 1, seen: { hello: 1 }, sel: { mode: m, lv: 0 } }); window.LONG = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) LONG = Math.max(LONG, e.duration); }).observe({ entryTypes: ['longtask'] }); } catch (e) { /* an old browser */ } }, m);
    await p.goto((E.SITE || 'http://localhost:8080') + '/dance/?' + (E.GL ? '' : 'no3d')); await p.waitForFunction("document.documentElement.classList.contains('up')", null, { timeout: 90000 }); await p.waitForTimeout(900); await p.evaluate(() => DN.App.go('songs')); await p.waitForTimeout(900);
    const till = async (what, js, act) => { await p.evaluate(() => { LONG = 0; }); const t = Date.now(); await act(); const on = await p.waitForFunction(js, null, { timeout: 60000, polling: 50 }).then(() => true, () => false), d = Date.now() - t; await p.waitForTimeout(400); const l = Math.round(await p.evaluate('LONG')); ok(`${m}: ${what}`, on && (E.GL || d < 5000 && l < 1500), `${d} ms, longest task ${l} ms`); };
    await till('from the tap to the lesson', 'DN.Play.now && DN.Play.now.lesson && DN.Play.now.playing', () => p.tap('.scr:not(.out) .go', { timeout: 60000 }));
    await till('from "skip" to the song', 'DN.Play.now && !DN.Play.now.lesson && DN.Play.now.playing', () => p.tap('.ls-skip', { timeout: 60000 })); ok(m + ': no faults', !errs.length, errs.join(' ') || undefined); await c.close();
  }
  await b.close(); console.log(bad ? bad + ' failed' : 'all ok'); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
