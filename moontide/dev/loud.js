// How loud is each sound, and where in the spectrum? Nobody can listen in a test run, so this renders the page's own synth
// offline and prints levels in dBFS: peak, the loudest quarter second, and (for the sea) the level once it has settled.
//   node dev/loud.js                      every sound and the sea at each tide
//   node dev/loud.js amb:2 sink thunder   only these
// Rules of thumb used when tuning: the sea stays 10 dB or more under the taps and steps; a sound that matters has a good share
// of its power above 300 Hz, because a phone's speaker plays little below that.
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://127.0.0.1:8080/moontide/index.html';
(async () => {
  const b = await chromium.launch();
  let what = process.argv.slice(2);
  if (!what.length) { const p = await b.newPage(); await p.goto(URL); what = ['amb:0', 'amb:1', 'amb:2', ...await p.evaluate(() => MTSound.KINDS)]; await p.close(); }
  for (const w of what) {
    const p = await b.newPage();
    p.on('pageerror', e => console.log('PAGEERROR', e.message));
    await p.addInitScript(() => {
      const SEC = 24;
      class Fake extends OfflineAudioContext { constructor() { super(1, 44100 * SEC, 44100); window.__ctx = this; } get state() { return 'running'; } resume() { return Promise.resolve(); } }
      window.AudioContext = Fake; window.webkitAudioContext = Fake;
    });
    await p.goto(URL);
    await p.waitForTimeout(400);
    const r = await p.evaluate(async w => {
      const [kind, arg] = w.split(':');
      if (kind === 'amb') MTSound.ambient(+arg); else MTSound.play(kind);
      const buf = await window.__ctx.startRendering();
      const d = buf.getChannelData(0), sr = buf.sampleRate;
      const db = x => +(20 * Math.log10(Math.max(x, 1e-9))).toFixed(1);
      const rms = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += d[i] * d[i]; return Math.sqrt(s / (b - a)); };
      let peak = 0, last = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; if (v > 0.002) last = i; }
      const W = sr / 4 | 0; let best = 0, bestAt = 0, quiet = 1;
      for (let a = 0; a + W < d.length; a += W / 2 | 0) { const v = rms(a, a + W); if (v > best) { best = v; bestAt = a; } if (kind === 'amb' && a > sr * 8) quiet = Math.min(quiet, v); }
      // spectrum of the loudest part (a sound) or of a late stretch (the sea): share of the power in each band
      const N = 32768, at = kind === 'amb' ? sr * 10 : Math.max(0, Math.min(d.length - N, bestAt - N / 4 | 0));
      const re = new Float64Array(N), im = new Float64Array(N);
      for (let i = 0; i < N; i++) re[i] = d[at + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
      for (let i = 0, j = 0; i < N; i++) { if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } let m = N >> 1; while (m >= 1 && j & m) { j ^= m; m >>= 1; } j |= m; }
      for (let s = 2; s <= N; s <<= 1) { const th = -2 * Math.PI / s; for (let i = 0; i < N; i += s) for (let k = 0; k < s / 2; k++) { const c = Math.cos(th * k), sn = Math.sin(th * k), a = i + k, b2 = a + s / 2; const tr = re[b2] * c - im[b2] * sn, ti = re[b2] * sn + im[b2] * c; re[b2] = re[a] - tr; im[b2] = im[a] - ti; re[a] += tr; im[a] += ti; } }
      const edges = [0, 150, 300, 600, 1200, 2400, 4800, 22050], pw = new Array(edges.length - 1).fill(0); let tot = 0;
      for (let k = 1; k < N / 2; k++) { const f = k * sr / N, e = re[k] * re[k] + im[k] * im[k]; tot += e; for (let j = 0; j < pw.length; j++) if (f >= edges[j] && f < edges[j + 1]) { pw[j] += e; break; } }
      return { w, peak: db(peak), loud250: db(best), late: kind === 'amb' ? db(rms(sr * 8, sr * 24)) : undefined, quiet250: kind === 'amb' ? db(quiet) : undefined, ends: +(last / sr).toFixed(2), bands: pw.map(x => Math.round(100 * x / (tot || 1))).join('/') };
    }, w);
    console.log(JSON.stringify(r));
    await p.close();
  }
  console.log('bands: share of power in 0-150 / 150-300 / 300-600 / 600-1200 / 1200-2400 / 2400-4800 / 4800+ Hz');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
