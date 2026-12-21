// node hoops/tests/all.js [--only=id,id] : every check that needs no browser, split over the processor's cores.
// The short tests, the old courts' flights (classic), whole matches (play), online play (net), and all the levels in parts. Prints one table of the levels.
'use strict';
const { spawn } = require('child_process'), os = require('os'), path = require('path');
const N = Math.max(2, Math.min(8, os.cpus().length)), only = process.argv.find(a => a.startsWith('--only=')), t0 = Date.now();
const jobs = [];
if (!only) { jobs.push(['physics.test.js'], ['gadgets.test.js']); for (let k = 1; k <= N; k++) jobs.push(['classic.test.js', `--part=${k}/${N}`], ['play.test.js', `--part=${k}/${N}`], ['net.test.js', `--part=${k}/${N}`], ['net.test.js', `--part=${k}/${N}`, '--ex=none']); }
if (only) only.slice(7).split(',').forEach(id => jobs.push(['levels.test.js', '--only=' + id])); else for (let k = 1; k <= N * 3; k++) jobs.push(['levels.test.js', `--part=${k}/${N * 3}`]);
let busy = 0, bad = 0, out = [], rows = [], sum = { f: 0, w: 0 };
function next() {
  while (busy < N && jobs.length) {
    const j = jobs.shift(); busy++;
    const p = spawn(process.execPath, [path.join(__dirname, j[0]), ...j.slice(1)]); let s = '';
    p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { s += d; });
    p.on('close', c => {
      busy--; if (c) bad++;
      if (j[0] === 'levels.test.js') s.split('\n').forEach(l => { if (/^ *\d+ \S+ +\S+ .*%/.test(l)) rows.push(l); else if (/^(FAIL|warn)/.test(l)) out.push(l); else { const m = l.match(/(\d+) failures, (\d+) warnings/); if (m) { sum.f += +m[1]; sum.w += +m[2]; } else if (/Error|^\s+at /.test(l)) out.push(l); } });
      else out.push(s.trim());
      next();
    });
  }
  if (!busy && !jobs.length) {
    rows.sort((a, b) => parseInt(a) - parseInt(b));
    console.log(' #  id         kind     easy  normal p1   p2    | easy p1    p2    notes\n' + rows.join('\n'));
    console.log('\n' + out.join('\n'));
    console.log(`levels: ${rows.length} played, ${sum.f} failures, ${sum.w} warnings; ${bad ? bad + ' of the runs FAILED' : 'all runs passed'}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    process.exit(bad ? 1 : 0);
  }
}
next();
