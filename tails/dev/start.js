/* node tails/dev/start.js [name]   the start in the real page, in both views: puts a finger (or the space bar) down at a chosen moment, for each way to steer, and looks at what the page says and does. Needs the web server, so: bash tails/dev/with.sh node tails/dev/start.js
   W, H, D = size and pixel ratio, L = zh | en, FPS = pictures a second, VIEW = 3d | flat for only one of them, PICS=1 = pictures instead (into OUT; ONLY=3,hit2 for some of them), PICS=2 = both */
const { chromium } = require('playwright'), E = process.env, name = process.argv[2] || 'start', W = +E.W || 390, H = +E.H || 664, FPS = +E.FPS || 60, L = E.L || 'zh', OUT = E.OUT || '/home/claude/work/shots';
const WORD = L === 'zh' ? { early: '抢跑了', soon: '早了一点', late: '晚了一点', hit: '超级起步' } : { early: 'Too early', soon: 'A little early', late: 'A little late', hit: 'Super start' };
/* [way to steer, the finger comes down at, stays so long, what it has to be, does it jump] */
const CASES = [['tilt', -1.4, .08, 'early', 0], ['tilt', -.3, .08, 'soon', 0], ['tilt', -.08, .08, 'hit', 0], ['tilt', .01, .08, 'hit', 0], ['tilt', .1, .08, 'hit', 0], ['tilt', .3, .08, 'late', 1], ['tilt', .9, .08, '', 1], ['tilt', null, 0, '', 0],
  ['touch', -.3, .08, 'soon', 0], ['touch', -.06, .12, 'hit', 0], ['touch', .1, .12, 'hit', 0], ['touch', .1, 2, 'hit', 0], ['touch', .3, .1, 'late', 1], ['touch', -1.2, 3, '', 0], ['touch', .35, 2, '', 0], ['', -.05, .05, 'hit', 0], ['', .3, .05, 'late', 1]];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +E.D || 1, isMobile: true, hasTouch: true, locale: L === 'zh' ? 'zh-CN' : 'en-US' }), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(l => { localStorage.setItem('mh_lang', JSON.stringify(l)); localStorage.setItem('mh_tl_save', JSON.stringify({ v: 1, animal: 'pig', taught: 1, races: 2, paws: { '': 1, farm1: 3 }, stars: { 'farm-1': 7 }, sks: { fs: 3 }, opts: { ctl: 'touch' } })); }, L); await p.goto('http://127.0.0.1:' + (E.PORT || 8080) + '/tails/'); await p.waitForFunction("document.documentElement.classList.contains('up')", null, { timeout: 60000 }); await p.waitForTimeout(500);
  await p.evaluate(() => {
    const In = TT.In, G = TT.G, wait = ms => new Promise(r => setTimeout(r, ms)), ev = (t, id) => new PointerEvent(t, { pointerId: id || 5, clientX: 150, clientY: 420, bubbles: true, cancelable: true, pointerType: 'touch' });
    /* for pictures: drawing takes long here, so what goes away after a while stays */
    window.slow = () => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms * 30, ...a); };
    window.open1 = async flat => { const old = G.scene; G.still = false; if (flat) TT.playFlat({ way: 'endless' }); else TT.play({ mode: 'race', id: 'farm1', level: 1, seed: 5 }); while (!G.scene || G.scene === old || !G.scene.sign || document.querySelector('#iris.in')) await wait(50); G.still = true; await wait(600); };
    /* back to three seconds before the start */
    const clock = () => { const S = G.scene; return S.flat ? S.ph === 'intro' ? S.t : S.g.t : S.race.t; };
    window.back = () => { const S = G.scene; document.querySelectorAll('.say, .intro.out').forEach(e => e.remove()); In.clear(); if (S.flat) { const g = S.g; S.ph = 'intro'; S.t = -3.05; S.cn = 9; g.t = g.s = 0; g.v = g.base; g.off = 0; g.boost = g.slow = 0; g.tap = g.tw = undefined; g.cnt = {}; g.p.h = g.p.air = 0; } else { const r = S.me; S.hud.said = ''; S.race.t = -3.05; S.ph = 'intro'; r.tap = r.tw = undefined; r.v = r.boost = r.slow = r.y = r.air = r.vy = 0; r.s = r.ps = -1.2; r.cnt = {}; S.acc = 0; } };
    /* one attempt. Gives what the page said, how fast the animal was after .6 s, and whether it jumped */
    window.attempt = async (mode, at, long, fps, stop) => {
      const S = G.scene, V = G.V, r = V.render, dt = 1 / fps, el = G.cv; V.render = () => {}; back(); In.mode = mode; In.on = true; const said = new Set(); let down = 0, up = 0, v = 0, first = null; const look = () => document.querySelectorAll('.sjud .say, .hmsg .say.big').forEach(e => { if (!said.has(e.textContent)) { said.add(e.textContent); if (first === null) first = +clock().toFixed(3); } });
      while (clock() < (stop === undefined ? 1.5 : stop)) {
        if (at !== null && !down && clock() + dt > at) { down = 1; if (mode) { el.dispatchEvent(ev('pointerdown')); } else dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true })); } if (down && !up && clock() + dt > at + long) { up = 1; if (mode) dispatchEvent(ev('pointerup')); else dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); }
        S.frame(dt); look(); if (!v && clock() >= .6) v = S.flat ? S.g.v / S.g.base : S.me.v;
      }
      if (down && !up && stop === undefined) dispatchEvent(ev('pointerup')); V.render = r; if (stop !== undefined) S.frame(1e-4); const n = S.flat ? S.g.cnt : S.me.cnt; return { said: [...said], when: first, v: +v.toFixed(2), jump: (n.hop || n.jump || 0) > 0 ? 1 : 0 };
    };
  });
  let bad = 0, n = 0; const pic = async (k, at) => { await p.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), at); await p.waitForTimeout(80); await p.screenshot({ path: `${OUT}/${name}-${k}.png`, timeout: 60000 }); await p.evaluate(() => document.getAnimations().forEach(a => a.play())); };
  for (const view of ['3d', 'flat']) {
    if (E.VIEW && E.VIEW !== view) continue; await p.evaluate(f => open1(f), view === 'flat');
    if (!E.PICS || E.PICS === '2') for (const [mode, at, long, want, jump] of CASES) { const r = await p.evaluate(a => attempt(...a), [mode, at, long, FPS]), ok = r.said.join() === (want ? WORD[want] : '') && r.jump === jump; n++; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', view.padEnd(4), (mode || 'keys').padEnd(5), String(at).padStart(5), 'for', String(long).padEnd(4), '->', r.said.join() || '-', r.when === null ? '' : 'at ' + r.when, ' speed', r.v, r.jump ? 'jumps' : ''); }
    if (E.PICS) await p.evaluate(() => slow()); if (E.PICS) for (const [k, at, stop, t] of [['3', null, -2.95, 30], ['1', null, -.9, 300], ['go', null, .02, 30], ['go2', null, .3, 300], ['early', -1.4, -1.2, 300], ['soon', -.3, .1, 260], ['late', .3, .45, 260], ['hit', .02, .12, 60], ['hit2', .02, .5, 420]]) { if (E.ONLY && !E.ONLY.split(',').includes(k)) continue; await p.evaluate(a => attempt(...a), ['tilt', at, .08, FPS, stop]); await pic(view + '-' + k, t); }
  }
  for (const e of new Set(errs)) { bad++; console.log('PAGEERR', e); } console.log(n ? bad ? bad + ' of ' + n + ' FAILED' : 'all ' + n + ' as they should be' : 'pictures in ' + OUT); await b.close(); process.exit(bad ? 1 : 0);
})();
