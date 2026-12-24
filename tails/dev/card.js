/* node tails/dev/card.js [seed]   the picture on the home page's card: the pack running towards you. Server on 8080.
   Writes one picture to OUT, or with LAYERS=<folder> the meadow without the animals (their shadows stay) and every animal on black and on white; dev/card.py makes src/card/ from those.
   W, H = size, D = points per pixel, N = how many steps the legs have gone, S = where on the track, ID = track, P = [sideways, behind] of each animal, C = camera */
const { chromium } = require('playwright'), E = process.env, out = E.OUT || '/home/claude/work/shots/card.png', W = +E.W || 420, H = +E.H || 236, N = +E.N || 34, S = +E.S || 24, id = E.ID || 'farm1';
const PACK = { list: [{ kind: 'corgi', coat: 'a' }, { kind: 'shiba', coat: 'a' }, { kind: 'bunny', coat: 'a' }, { kind: 'cat', coat: 'a' }, { kind: 'redpanda', coat: 'a' }], P: JSON.parse(E.P || '[[0.02,0],[-0.92,0.35],[0.98,0.45],[-1.62,1.5],[1.72,1.45],[0.42,1.9]]'), cam: JSON.parse(E.C || '[3.9,0.25,0.60,-1.6,0.02,0.80,32]') };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +E.D || 2 })).newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.addInitScript(() => { localStorage.setItem('mh_tl_save', JSON.stringify({ v: 1, animal: 'pig', taught: 1, opts: { ctl: 'touch', q: 0 } })); });
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8080) + '/tails/?all'); await p.waitForFunction("document.documentElement.classList.contains('up')", null, { timeout: 60000 });
  await p.evaluate(([sd, id, K]) => { TT.play({ mode: 'race', id, level: 1, seed: sd, list: K.list }); }, [+process.argv[2] || 3, id, PACK]);
  await p.waitForFunction('TT.G.scene && TT.G.scene.race && !document.querySelector("#iris.in")', null, { timeout: 60000 });
  await p.evaluate(([s0, N, K]) => { const G = TT.G, V = G.V, sc = G.scene, race = sc.race, T = sc.T; G.still = true; document.querySelector('#ui').style.display = 'none'; const i = document.querySelector('#iris'); if (i) i.remove(); V.quality(3); race.t = 5; sc.ph = 'race';
    race.R.forEach((q, k) => { q.s = q.ps = s0 - K.P[k][1]; q.x = q.px = K.P[k][0]; q.v = 11.5 + k * .12; q.y = q.py = 0; q.st = q.th = q.dashT = 0; q.bot = null; }); T.things.forEach(q => { if (q.s > s0 - 14 && q.s < s0 + 9) q.gone = q.got = 1; }); const o = {}, u = {}, C = K.cam;
    const cam = c => { T.pos(s0 + C[0], C[1], C[2], o); c.position.set(o.x, o.y, o.z); T.pos(s0 + C[3], C[4], C[5], u); c.up.set(0, 1, 0); c.lookAt(u.x, u.y, u.z); c.rotateZ(.02); c.fov = C[6]; };
    for (let n = 0; n < N; n++) { race.t += 1 / 60; race.R.forEach(q => { q.ps = q.s; q.gait = (q.gait || 0) + .1; }); const rr = V.render; if (n < N - 1) V.render = () => {}; V.frame(race, 1, 1 / 60, { tilt: 0, camera: cam, camS: s0 - 20 }); V.render = rr; } }, [S, N, PACK]);
  if (!E.LAYERS) await p.screenshot({ path: out, timeout: 60000 });
  else {
    const fs = require('fs'), dir = E.LAYERS, info = [];
    const layer = (k, col) => p.evaluate(([k, col, s0]) => { const V = TT.G.V, race = TT.G.scene.race, A = V.actors; if (!V.keep) { V.keep = A.map(a => a.wear || []); race.T.things.forEach(q => { q.gone = q.got = 1; }); V.wasC = V.cam.clone(); } A.forEach((a, i) => { a.wear = i === k ? V.keep[i] : []; });
      const rr = V.render, c0 = V.wasC; V.render = () => {}; V.frame(race, 1, 0, { tilt: 0, camera: c => { c.position.copy(c0.position); c.quaternion.copy(c0.quaternion); c.fov = c0.fov; }, camS: s0 - 20 }); V.render = rr;
      const on = new Set(), all = []; if (k >= 0) { A[k].root.traverse(m => on.add(m)); V.things.group.traverse(m => on.add(m)); } V.scene.traverse(m => { if (m.isMesh) all.push([m, m.visible]); }); for (const [m] of all) if (k >= 0 ? !on.has(m) : A.some(a => { let f = 0; a.root.traverse(x => { if (x === m) f = 1; }); return f; })) m.visible = false;
      V.r.setClearColor(col, 1); V.render(); for (const [m, v] of all) m.visible = v; return A[k] ? { kind: race.R[k].kind, d: A[k].dist } : null; }, [k, col, S]);
    const clip = { x: 0, y: 0, width: W, height: H };
    await layer(-1, 0); await p.screenshot({ path: dir + '/back.png', clip, timeout: 60000 }); for (let k = 0; k < 6; k++) { info.push(await layer(k, 0)); await p.screenshot({ path: `${dir}/${k}-b.png`, clip, timeout: 60000 }); await layer(k, 0xffffff); await p.screenshot({ path: `${dir}/${k}-w.png`, clip, timeout: 60000 }); }
    fs.writeFileSync(dir + '/info.json', JSON.stringify({ W, H, D: +E.D || 2, list: info })); console.log(JSON.stringify(info));
  }
  await b.close();
})();
