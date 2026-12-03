// The lobby and the waiting room on the screens phones really give a page, upright and on its side (a browser keeps part of the
// screen for its own bars):
// the main button of every lobby tab and the room's Start button are on screen without scrolling, and no option row wraps.
//   node dev/fit.js [zh|en|both] [390x664,375x548,... or "" for the usual list] [folder for screenshots]
//   (needs: python3 -m http.server 8080 --bind 127.0.0.1  and  npx -p peer peerjs --port 9000 --host 127.0.0.1)
const L = require('./lib');
const SIZES = '390x844,390x800,390x760,390x730,390x700,390x664,412x780,430x740,360x740,360x670,375x667,375x548,320x568'   // upright
  + ',844x390,844x340,740x320,667x320';   // on its side
(async () => {
  const [lg = 'both', sz, dir = ''] = process.argv.slice(2), sizes = sz || SIZES;
  const b = await L.launch();
  let bad = 0;
  const fail = (line, why) => { bad++; return `${line}  <<< ${why}`; };
  for (const lang of lg === 'both' ? ['zh', 'en'] : [lg]) for (const [w, h] of sizes.split(',').map(s => s.split('x').map(Number))) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });   // a phone, also on its side
    const p = await L.open(b, { ctx, lang, query: '?ph=127.0.0.1:9000' });
    await p.waitForTimeout(600);
    const rows = [];
    for (const tab of ['solo', 'host', 'join']) {
      await p.evaluate(t => document.querySelector(`#tabs [data-tab="${t}"]`).click(), tab);
      await p.waitForTimeout(350);
      const r = await p.evaluate(tab => {
        const btn = document.getElementById({ solo: 'btnSolo', host: 'btnCreate', join: 'btnJoin' }[tab]).getBoundingClientRect();
        const segs = [...document.querySelectorAll('.pane:not([hidden]) .seg')];
        return { cls: document.querySelector('.lob').className.replace(/^lob ?/, '') || 'as designed', bottom: Math.round(btn.bottom),
          wraps: segs.filter(s => s.lastElementChild.offsetTop > s.firstElementChild.offsetTop + 4).length,
          wide: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
      }, tab);
      let line = `${tab}: button ends at ${r.bottom} (${r.cls})`;
      if (r.bottom > h) line = fail(line, 'below the screen');
      if (r.wraps) line = fail(line, r.wraps + ' option row(s) wrap');
      if (r.wide) line = fail(line, 'the page is wider than the screen');
      rows.push(line);
      if (dir) await p.screenshot({ path: `${dir}/fit-${w}x${h}-${tab}-${lang}.png` });
    }
    // the waiting room, with one bot seated
    await p.evaluate(() => document.querySelector('#tabs [data-tab="host"]').click());
    await p.waitForTimeout(250);
    await L.click(p, 'btnCreate');
    try {
      await L.waitFor(p, () => /^[A-Z0-9]{4}$/.test(document.getElementById('roomCode').textContent), null, 12000);
      await p.waitForTimeout(500);
      await p.evaluate(() => { const a = document.querySelector('[data-add]'); if (a) a.click(); });
      await p.waitForTimeout(5200);   // the "copied / bot added" notes are gone by then
      const bottom = await p.evaluate(() => Math.round(document.querySelector('#roomActs .btn.gold').getBoundingClientRect().bottom));
      rows.push(bottom > h ? fail(`room: Start ends at ${bottom}`, 'below the screen') : `room: Start ends at ${bottom}`);
      if (dir) await p.screenshot({ path: `${dir}/fit-${w}x${h}-room-${lang}.png` });
    } catch (e) { rows.push(fail('room: not opened', 'is the local PeerServer running?')); }
    console.log(`== ${w}x${h} ${lang}\n  ` + rows.join('\n  '));
    bad += L.report(p);
    await ctx.close();
  }
  await b.close();
  console.log(bad ? `${bad} problem(s)` : 'ALL FIT');
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
