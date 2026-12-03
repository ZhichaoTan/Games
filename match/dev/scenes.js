// The scenery behind the screens: every stop's picture in both looks, with nothing in front of it, and one real level on top.
//   node match/dev/scenes.js [pal|mm|both] [WxH ...]      (default: both looks, a phone and a laptop)
const L = require('./lib');
const args = process.argv.slice(2);
const looks = args[0] === 'pal' || args[0] === 'mm' ? [args[0]] : ['pal', 'mm'];
const sizes = args.filter(a => /^\d+x\d+$/.test(a)).map(a => a.split('x').map(Number));
if (!sizes.length) sizes.push([390, 844], [1280, 800]);
(async () => {
  const b = await L.launch();
  let bad = 0;
  for (const theme of looks) for (const [w, h] of sizes) {
    const p = await L.open(b, { w, h, dpr: 1, query: `?theme=${theme}` });
    for (let ch = 0; ch < 6; ch++) {
      await p.evaluate(ch => { document.querySelectorAll('.screen').forEach(e => { e.hidden = true; }); TTAPP.skySet(ch); }, ch);
      await p.waitForTimeout(900);
      await L.shot(p, `scene-${theme}-${w}x${h}-${ch}`);
    }
    bad += L.report(p);
    await p.close();
  }
  process.exitCode = bad;
  await b.close();
})();
