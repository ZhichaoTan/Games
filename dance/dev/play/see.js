/* Any moments of the play screen in one browser run: node dance/dev/play/see.js "name mode size beat [more=address] [do]" …   to $OUT
   do: cut:<fever|last|full|all|number>@<seconds after it starts>, pause, chip, load (the curtain), or any code after js:   With gl=1 in $MORE the real stage. */
const { chromium } = require('playwright'), fs = require('fs');
const SZ = { p1: [390, 664, 1], p2: [375, 548, 1], p3: [390, 844, 1], l1: [667, 331, 1], l2: [844, 340, 1], t1: [820, 1180, 1], t2: [1180, 820, 1], d: [1440, 900, 0] };
(async () => {
  const OUT = process.env.OUT || '/home/claude/work/play', MORE = process.env.MORE || '', SITE = process.env.SITE || 'http://localhost:8080'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let was = '', p = null, c = null;
  for (const line of process.argv.slice(2)) { const [name, mode, s, beat, q = '', ...d] = line.split(' '), job = d.join(' '), [w, h, t] = SZ[s], key = [mode, s, q].join(), load = job.startsWith('load');
    try {
      if (key !== was || load) { if (c) await c.close(); c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DPR || (w < 700 ? 2 : 1), hasTouch: !!t, isMobile: !!t }); p = await c.newPage(); p.on('console', x => { if (/error|warn/.test(x.type()) && !/GL Driver|GPU stall/.test(x.text())) console.log(name, x.text().slice(0, 300)); }); p.on('pageerror', e => console.log(name, 'ERR', e.stack.slice(0, 600))); was = load ? '' : key;
        await p.goto(`${SITE}/dance/dev/play/?${MORE}&hold=1&auto=1&mode=${mode}&touch=${t}${load ? '&wait=1' : ''}&${/bots=/.test(q) ? '' : 'bots=2&'}${q}`); if (load) { await p.waitForFunction('window.LOADED', null, { timeout: 90000 }); await p.waitForTimeout(+job.split(':')[1] || 1500); } else await p.waitForFunction('window.G||window.RES', null, { timeout: 90000 }); }
      if (!load) { const m = /^cut:(\w+)@([\d.]+)/.exec(job); await p.evaluate(async ({ beat, m, job }) => { if (!G.hud.menu.hidden) G.resume(); if (beat >= 0) STEP(beat * G.spb); if (m) { const n = +m[1] || m[1]; if (n === 'full' || n === 'all') G.fxEnd = G.now; DN.Play.cut(n); STEP(DN.Audio.time() + +m[2]); } if (job === 'pause') G.pause(); if (job === 'chip') G.cut.sign('up', '<svg viewBox="0 0 20 20"><path d="M10 2l7.500 8.500h-4.300V18H6.800v-7.500H2.500z" fill="#d8ffe6" stroke="#0c0a1e" stroke-width="1.800"/></svg>', 1, DN.T('pd_pass', G.cast[1].name)); if (job.startsWith('js:')) await eval(job.slice(3)); PIC(); }, { beat: +beat, m, job }); await p.waitForTimeout(420); }
      await p.screenshot({ path: `${OUT}/${name}.png` });
    } catch (e) { console.log(name, 'FAILED', String(e).slice(0, 300)); was = ''; } }
  await b.close();
})();
