// Every kind of cooking step, on a phone and on a wide screen: node cafe/dev/mg.js [phone|wide|both] [type ...]
// For each of the ten kinds it opens the game's cooking sheet over the hall with a step taken from the data, plays it with the bot,
// and takes four pictures: the intro card, the step being played, the verdict and (after a whole dish) the grade stamp.
// It checks that each step ends with a score, that the sheet stays inside the screen, and that nothing throws.
const L = require('./lib');
const args = process.argv.slice(2);
const sizes = args[0] === 'wide' ? [['wide', 1366, 800]] : args[0] === 'phone' ? [['phone', 390, 844]] : [['phone', 390, 844], ['wide', 1366, 800]];
const only = args.slice(1);
(async () => {
  const b = await L.launch();
  const pages = [];
  let bad = 0;
  const check = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
  for (const [tag, w, h] of sizes) {
    const p = await L.open(b, { w, h }); pages.push(p);
    await L.tap(p, '[data-act="new"]'); await L.sleep(300);
    await L.tap(p, '[data-act="open"]'); await L.sleep(300);
    await p.evaluate(() => { Game.setSpeed(0.1); Game.spawn(); Game.spawn(); });
    await L.sleep(900);
    const types = await p.evaluate(() => Object.keys(Minigames.types));
    for (const type of types) {
      if (only.length && only.indexOf(type) < 0) continue;
      // a step of this kind from a real dish (the first one in the data), run as a one-step dish so that the grade stamp shows too
      const info = await p.evaluate(type => {
        let found = null;
        for (const r of GAME_DATA.recipes) { for (const s of r.steps) if (s.type === type) { found = { r, s }; break; } if (found) break; }
        if (!found) return null;
        const body = Game.cookSheet(found.r.name, '1号台');        // the game's own sheet
        window.__mg = { done: false, res: null };
        Minigames.runRecipe(body, { name: found.r.name, icon: found.r.icon, steps: [found.s, found.s] }, { ease: 0 }).then(res => { window.__mg.done = true; window.__mg.res = res; Game.closeCook(); });
        return { dish: found.r.name, label: found.s.label };
      }, type);
      if (!info) { check(false, `${tag}: no dish has a ${type} step`); continue; }
      await L.sleep(350);
      await L.shot(p, `mg-${tag}-${type}-1-intro`);
      const box = await p.evaluate(() => { const r = document.querySelector('.hk-cook-sheet').getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: innerWidth, h: innerHeight }; });
      check(box.l >= -1 && box.t >= -1 && box.r <= box.w + 1 && box.b <= box.h + 1, `${tag} ${type}: the cooking sheet is inside the screen ${JSON.stringify(box)}`);
      await p.waitForFunction(() => !document.querySelector('.mg-ov.is-on'), null, { timeout: 4000 }).catch(() => {});
      await L.sleep(type === 'bake' || type === 'pour' || type === 'simmer' ? 900 : 350);
      // play, and catch the pictures on the way
      let shots = { play: false, verdict: false, final: false };
      const watcher = (async () => {
        for (let i = 0; i < 400; i++) {
          const s = await p.evaluate(() => { const ov = document.querySelector('.mg-ov.is-on'); return { done: window.__mg.done, ov: ov ? ov.className : '' }; }).catch(() => ({ done: true, ov: '' }));
          if (s.done) break;
          if (!s.ov && !shots.play) { shots.play = true; await L.shot(p, `mg-${tag}-${type}-2-play`); }
          if (/verdict/.test(s.ov) && !shots.verdict) { shots.verdict = true; await L.sleep(220); await L.shot(p, `mg-${tag}-${type}-3-verdict`); }
          if (/final/.test(s.ov) && !shots.final) { shots.final = true; await L.sleep(420); await L.shot(p, `mg-${tag}-${type}-4-final`); }
          await L.sleep(60);
        }
      })();
      await L.cook(p, { skill: 1 });
      await watcher;
      await p.waitForFunction(() => window.__mg.done, null, { timeout: 8000 }).catch(() => {});
      const res = await p.evaluate(() => window.__mg.res);
      check(res && typeof res.score === 'number' && res.steps.length === 2, `${tag} ${type}: the dish ends with a score ${JSON.stringify(res)}`);
      check(shots.play && shots.verdict && shots.final, `${tag} ${type}: every stage was seen ${JSON.stringify(shots)}`);
      console.log(tag, type.padEnd(9), (info.dish + ' / ' + info.label).padEnd(18), JSON.stringify(res));
      await L.sleep(250);
    }
  }
  process.exitCode = L.report(...pages) || (bad ? 1 : 0);
  await b.close();
})();
