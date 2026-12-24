/* node tails/dev/poster.js [seed]   the pictures of the loading screen and the hub card: six animals running towards the camera. Writes work/shots/poster-<w>x<h>.png. Server on 8080 */
const { chromium } = require('playwright'), out = '/home/claude/work/shots', seed = +process.argv[2] || 3, SZ = (process.env.SZ || '430x860,1200x700').split(',').map(s => s.split('x').map(Number)), Q = process.env.Q || '3', D = +process.env.D || 1, id = process.env.ID || 'farm1', S = +process.env.S || 24;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(SZ.map(async ([W, H]) => {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: D })).newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message)); await p.addInitScript(q => { localStorage.setItem('mh_tl_save', JSON.stringify({ v: 1, animal: 'pig', taught: 1, opts: { ctl: 'touch', q: 0 } })); }, Q);
    await p.goto('http://127.0.0.1:' + (process.env.PORT || 8080) + '/tails/?all'); await p.waitForFunction("document.documentElement.classList.contains('up')", null, { timeout: 60000 });
    await p.evaluate(([sd, id]) => { TT.play({ mode: 'race', id, level: 1, seed: sd, list: [{ kind: 'shiba', coat: 'a' }, { kind: 'corgi', coat: 'a' }, { kind: 'bunny', coat: 'a' }, { kind: 'cat', coat: 'a' }, { kind: 'redpanda', coat: 'a' }] }); }, [seed, id]);
    await p.waitForFunction('TT.G.scene && TT.G.scene.race && !document.querySelector("#iris.in")', null, { timeout: 60000 });
    const r = await p.evaluate(([s0, por, q3, N]) => { const G = TT.G, V = G.V, S = G.scene, race = S.race, T = S.T; G.still = true; document.querySelector('#ui').style.display = 'none'; const i = document.querySelector('#iris'); if (i) i.remove(); V.quality(q3); race.t = 5; S.ph = 'race'; const P = por ? [[.12, 0], [-.70, 1.35], [.98, 1.6], [.30, 3.4], [-1.45, 3.3], [1.95, 3.9]] : [[.25, 0], [-1.05, .55], [1.55, .7], [2.75, 1.7], [-2.35, 1.6], [-.35, 2.2]];
      race.R.forEach((q, k) => { q.s = q.ps = s0 - P[k][1]; q.x = q.px = P[k][0]; q.v = 11.5 + k * .12; q.y = q.py = 0; q.st = 0; q.th = 0; q.dashT = 0; q.bot = null; }); const o = {}, u = {}; T.things.forEach(q => { if (q.s > s0 - 14 && q.s < s0 + 9) q.gone = q.got = 1; });
      const cam = c => { const d = por ? 3.7 : 4.4; T.pos(s0 + d, por ? .4 : .6, por ? .62 : .60, o); c.position.set(o.x, o.y, o.z); T.pos(s0 - 1.6, por ? .15 : .2, por ? 1.02 : .92, u); c.up.set(0, 1, 0); c.lookAt(u.x, u.y, u.z); c.rotateZ(por ? .03 : .025); c.fov = por ? 58 : 34; };
      for (let n = 0; n < N; n++) { race.t += 1 / 60; race.R.forEach((q, k) => { q.ps = q.s; q.s += 0; q.gait = (q.gait || 0) + .1; }); const rr = V.render; if (n < N - 1) V.render = () => {}; V.frame(race, 1, 1 / 60, { tilt: 0, camera: cam, camS: s0 - 20 }); V.render = rr; } return race.R.map(q => q.kind); }, [S, W < H, +Q, +process.env.N || 34]);
    await p.screenshot({ path: `${out}/poster-${W}x${H}${process.env.T || ''}.png`, timeout: 60000 }); console.log(W, H, r.join(' ')); }));
  await b.close();
})();
