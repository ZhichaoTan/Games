// node hoops/dev/sounds.js [names] : plays every sound into a buffer (no speaker needed) and prints how loud and how long it is,
// and which sounds the game asks for that do not exist. "peak" and "loud" are after the compressor, as heard; loud = the strongest 50 ms.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const src = path.join(__dirname, '../src'), only = process.argv[2] ? process.argv[2].split(',') : null;
(async () => {
  const code = fs.readdirSync(src + '/app').map(f => fs.readFileSync(src + '/app/' + f, 'utf8')).join('\n'), used = new Set();
  for (const m of code.matchAll(/S\.play\(([^;]*?)\)/g)) for (const q of m[1].split('{')[0].matchAll(/'([a-z]+)'/g)) used.add(q[1]);
  for (const q of (code.match(/var HIT_SND = \{(.*?)\}/) || ['', ''])[1].matchAll(/: '([a-z]+)'/g)) used.add(q[1]);
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('error', e.message));
  await p.goto('about:blank');
  const res = await p.evaluate(async ([js, only]) => {
    const SR = 44100, out = {}; let off = null;
    window.AudioContext = function () { off = new OfflineAudioContext(2, SR * 2.2, SR); return new Proxy(off, { get: (t, k) => k === 'state' ? 'running' : k === 'resume' ? () => {} : typeof t[k] === 'function' ? t[k].bind(t) : t[k] }); };
    const make = () => { const w = Object.create(window); w.AudioContext = window.AudioContext; new Function('window', js.replace(/try \{ on = localStorage[\s\S]*?catch \(e\) \{\}/, ''))(w); return w.BHS; };
    for (const n of (only || make().names)) {
      const S = make(); S.unlock(); S.play(n, { v: 0.7 }); const buf = await off.startRendering(), d = buf.getChannelData(0), e = buf.getChannelData(1);
      let peak = 0, end = 0, loud = 0, sum = 0; const win = Math.round(SR * 0.05);
      for (let i = 0; i < d.length; i++) { const v = Math.max(Math.abs(d[i]), Math.abs(e[i])); if (v > peak) peak = v; if (v > 0.004) end = i; sum += d[i] * d[i]; if (i >= win) sum -= d[i - win] * d[i - win]; loud = Math.max(loud, Math.sqrt(Math.max(0, sum) / win)); }
      out[n] = [peak, loud, end / SR];
    }
    return out;
  }, [fs.readFileSync(src + '/sound.js', 'utf8'), only]);
  const names = Object.keys(res), L = names.map(n => res[n][1]).sort((a, b) => a - b), mid = L[Math.floor(L.length / 2)];
  names.forEach(n => console.log(n.padEnd(10), 'peak ' + res[n][0].toFixed(2), 'loud ' + (20 * Math.log10(res[n][1])).toFixed(0) + ' dB', res[n][2].toFixed(2) + ' s', res[n][1] < 0.004 ? '  SILENT' : res[n][1] < mid * 0.25 ? '  quiet' : res[n][1] > mid * 3.5 ? '  loud' : ''));
  console.log(names.length + ' sounds; asked for but missing: ' + ([...used].filter(n => !names.includes(n)).join(', ') || 'none') + '; never asked for: ' + (names.filter(n => !used.has(n)).join(', ') || 'none'));
  await b.close();
})();
