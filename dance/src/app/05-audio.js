/* Sound: songs, the clock of the game, preview, lobby music, all the small noises. DN.Audio, see dev/CONTRACT.md.
   The clock runs on performance.now() and leans gently on what the sound card says, so it is smooth, never goes back and also runs when there is no sound at all.
   Extra, not in the contract: events 'songpause' (the phone took the sound away: a call, another app), now() (what is sounding and on which beat), sfx options step (steps up a scale). */
(function () {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext, MARK = .1, LEAD = .6, SR = 44100;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  let ctx = null, music, sfxBus, ana, lob, bins, cur = null, loading = null, queue = Promise.resolve(), shut = null;
  const V = { music: .9, sfx: .8 }, HEAD = .94, now = () => performance.now() / 1000, sleep = ms => new Promise(r => setTimeout(r, ms));
  const run = () => !!ctx && ctx.state === 'running';

  /* ---- the context, and getting it to speak */
  function make() {
    if (ctx || !AC) return ctx;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return ctx = null; } }
    music = ctx.createGain(); music.gain.value = V.music * HEAD; music.connect(ctx.destination);                 // straight out: a compressor would add a delay that the clock does not know
    lob = ctx.createGain(); lob.gain.value = V.music * .5; lob.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = V.sfx; const c = ctx.createDynamicsCompressor(); c.threshold.value = -9; c.knee.value = 4; c.ratio.value = 14; c.attack.value = .002; c.release.value = .09; const o = ctx.createGain(); o.gain.value = .95; sfxBus.connect(c); c.connect(o); o.connect(ctx.destination);
    ana = ctx.createAnalyser(); ana.fftSize = 1024; ana.smoothingTimeConstant = .55; ana.minDecibels = -80; ana.maxDecibels = -14; bins = new Uint8Array(ana.frequencyBinCount); music.connect(ana);
    ctx.onstatechange = () => { if (run()) { woke(); } else if (P && P.heard && P.on) lost(); };
    return ctx;
  }
  /* iPhone: with an <audio> element playing (or the audio session set to playback) the switch at the side does not silence the game */
  function loud() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* old Safari */ }
    if (!ios) return;
    if (!shut) { const n = 4410, b = new Uint8Array(44 + n), d = new DataView(b.buffer), s = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; s(0, 'RIFF'); d.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8820, true); d.setUint32(28, 8820, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); s(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44); shut = document.createElement('audio'); shut.setAttribute('playsinline', ''); shut.setAttribute('x-webkit-airplay', 'deny'); shut.loop = true; shut.preload = 'auto'; shut.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); }
    if (shut.paused) { const p = shut.play(); if (p) p.catch(() => 0); }
  }
  let tapped = false;
  function unlock() {
    if (!make()) return Promise.resolve(false); tapped = true; loud();
    if (!run()) { try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) { /* fine */ } }
    bake();
    if (run()) return Promise.resolve(true);
    const p = ctx.resume(); return Promise.race([p ? p.catch(() => 0) : sleep(50), sleep(700)]).then(() => { if (run()) woke(); return run(); });
  }
  for (const e of ['pointerdown', 'touchend', 'mousedown', 'keydown', 'click']) window.addEventListener(e, () => { if (!run() || !tapped || shut && shut.paused) unlock(); }, { capture: true, passive: true });
  document.addEventListener('WeixinJSBridgeReady', () => { try { window.WeixinJSBridge.invoke('getNetworkType', {}, () => unlock()); } catch (e) { /* not WeChat */ } });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (shut && !shut.paused) shut.pause(); if (M.on && run() && !(P && P.on)) { quiet = true; ctx.suspend().catch(() => 0); } }
    else if (ctx && tapped) { quiet = false; loud(); if (!run()) { const p = ctx.resume(); if (p) p.catch(() => 0); } }
  });
  let quiet = false;
  /* the sound came (back): a song that is running in silence gets its sound at the right place */
  function woke() { if (P && P.on && !P.src) feed(); if (M.on && !M.src) lobby(); if (W && !W.src) hear(); }
  function lost() { if (quiet) return; const p = P; sleep(350).then(() => { if (P === p && p.on && !run()) { A.pause(); DN.emit('songpause', { why: 'interrupted' }); } }); }

  /* ---- files */
  const decode = ab => new Promise((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); });
  /* where the marker click stands: every browser adds its own bit of silence at the start of an mp3 */
  function findMark(buf) {
    const d = buf.getChannelData(0), r = buf.sampleRate, n = Math.min(d.length, Math.floor(r * .4)), h = Math.ceil(r * .0009), w = []; for (let i = -h; i <= h; i++) { const t = i / r; w.push(Math.cos(6.28318530718 * 3000 * t) * Math.exp(-((t / .00035) ** 2))); }
    let top = -1; for (let i = 0; i < n; i++) if (top < 0 || Math.abs(d[i]) > Math.abs(d[top])) top = i;
    if (Math.abs(d[top]) < .08) return null;
    const c = i => { let s = 0; for (let k = -h; k <= h; k++) s += (d[i + k] || 0) * w[k + h]; return s; }; let b = top, bv = -1; for (let i = Math.max(h, top - h); i <= top + h; i++) { const v = c(i); if (v > bv) { bv = v; b = i; } }
    const l = c(b - 1), g = c(b + 1), q = l - 2 * bv + g; return (b + (q ? .5 * (l - g) / q : 0)) / r;
  }
  function load(id) {
    if (cur && cur.id === id) return Promise.resolve(cur);
    if (loading && loading.id === id) return loading.p;
    const s = DN.song(id); if (!s) return Promise.reject(new Error('no song ' + id)); make();
    if (P && !P.on && !P.held) P.buf = null;
    const job = loading = { id }, wait = queue; job.p = queue = (async () => {
      await wait.catch(() => 0);                                                                        // one at a time
      if (!ctx) return cur = { id, song: s, buf: null, t0: 0 };
      const ab = await DN.Files.bin(s.file, false);
      if (!P || !P.on) if (!V_src()) cur = null;                                                      // let go of the old song first: a decoded song is 30 MB
      const buf = await decode(ab), m = findMark(buf), o = { id, song: s, buf, t0: m === null ? LEAD : m + LEAD - MARK, mark: m }; if (loading === job) { cur = o; loading = null; } return o;
    })(); job.p.catch(() => { if (loading === job) loading = null; }); return job.p;
  }
  const V_src = () => W && W.src;

  /* ---- the clock. P = the song that is played: { song, z: performance time of beat 0, zc: context time at which beat 0 leaves the speaker, src, gain, on } */
  let P = null, lat = .02;
  function heardAt() {
    /* context time of what the ear gets now */
    const c = ctx.currentTime; let l = ctx.outputLatency; if (!(l > 0 && l < .7)) l = null;
    let x = null; if (ctx.getOutputTimestamp) { try { const s = ctx.getOutputTimestamp(); if (s && s.contextTime > 0 && s.performanceTime > 0) { const y = s.contextTime + (performance.now() - s.performanceTime) / 1000, d = c - y; if (d > -.01 && d < .6 && (l === null || Math.abs(d - l) < .08)) x = y; } } catch (e) { /* not there */ } }
    if (x === null) x = c - (l === null ? Math.max(ios ? .018 : .012, ctx.baseLatency || 0) : l);
    lat += (c - x - lat) * .1; return x;
  }
  function tick(p) {
    /* song time now, p.z follows the sound */
    const n = now(), dt = Math.min(.25, Math.max(0, n - p.seen)); p.seen = n; let t = n - p.z;
    if (p.src && run() && dt > 0) {
      const e = heardAt() - p.zc - t, a = Math.abs(e); p.err = e;
      if (a < 5) { const k = Math.min(1, dt / (p.fresh > 0 ? .12 : .6)), cap = dt * (t < -.25 ? .8 : a > .045 ? .3 : .03); p.fresh -= dt; const c = DN.clamp(e * k, -cap, cap); p.z -= c; t += c; }
    }
    if (t < p.top) t = p.top; p.top = t; return t;
  }
  function source(buf, out, vol, fade, when) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.connect(g); g.connect(out); if (fade > 0) { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + fade); } else g.gain.value = vol; return { s, g }; }
  function hush(o, fade) { if (!o || !o.src) return; const { src, gain } = o; o.src = null; try { const c = ctx.currentTime; gain.gain.cancelScheduledValues(c); gain.gain.setValueAtTime(gain.gain.value, c); gain.gain.linearRampToValueAtTime(0, c + fade); src.stop(c + fade + .02); src.onended = () => { src.disconnect(); gain.disconnect(); }; } catch (e) { /* had not begun */ } }
  /* give the running clock its sound */
  function feed() {
    const p = P; if (!p || !p.buf || !run()) return; const c = ctx.currentTime, t = tick(p), ahead = .05, pre = p.loop ? 0 : .08, first = Math.max(p.from - pre, t + ahead + lat), when = c + first - t - lat, at = p.t0 + first, o = source(p.buf, p.out || music, 1, p.fade || 0, when);
    if (p.loop) { o.s.loop = true; o.s.start(when, ((first % p.loop) + p.loop) % p.loop); } else if (at < p.buf.duration) o.s.start(when, Math.max(0, at)); else return;
    p.src = o.s; p.gain = o.g; p.zc = when - first; p.heard = true; p.fresh = 1;
  }
  function begin(o) { const n = now(); P = Object.assign({ on: true, src: null, z: n - o.at, seen: n, top: -1e9, fresh: 1, err: 0, zc: 0 }, o); feed(); watch(); return P; }
  let dog = 0; function watch() { clearInterval(dog); dog = setInterval(() => { const p = P; if (!p || !p.on) return clearInterval(dog); const t = tick(p); if (run() && p.src) { const c = ctx.currentTime; if (c !== p.ct) { p.ct = c; p.dead0 = 0; } else if (++p.dead0 === 14) { ctx.suspend().then(() => ctx.resume()).catch(() => 0); } } if (!p.src && run() && p.buf && !p.loop) feed(); if (!p.loop && t >= p.len) { p.on = false; p.over = true; clearInterval(dog); DN.emit('songend', { id: p.id }); } }, 60); }

  /* ---- preview of the chorus, lobby music */
  let W = null; const M = { on: false, src: null, gain: null, buf: null, zc: 0 };
  function hear() {
    const w = W; if (!w || !w.buf || !run() || w.src) return; const s = w.song, q = 60 / s.bpm, c = s.secs.find(x => x.kind === 'chorus') || s.secs[0], n = Math.min(c.n, 32), o = source(w.buf, music, .9, .35, ctx.currentTime + .03);
    o.s.loop = true; o.s.loopStart = w.t0 + c.at * q; o.s.loopEnd = o.s.loopStart + n * q; w.from = c.at; w.n = n; w.zc = ctx.currentTime + .03; o.s.start(w.zc, o.s.loopStart); w.src = o.s; w.gain = o.g; mute(true);
  }
  const mute = on => { if (M.gain) { const c = ctx.currentTime, g = M.gain.gain; g.cancelScheduledValues(c); g.setValueAtTime(g.value, c); g.linearRampToValueAtTime(on ? 0 : 1, c + (on ? .3 : 1.2)); } };
  const LOB = { file: 'songs/lobby.mp3', bpm: 92, beats: 32 };
  async function lobby() {
    if (!make()) return; if (!M.buf) { if (M.wait) return; M.wait = true; try { const b = await decode(await DN.Files.bin(LOB.file, false)), m = findMark(b); M.buf = b; M.t0 = (m === null ? MARK : m) + LEAD - MARK; } catch (e) { M.fail = true; } M.wait = false; }
    if (!M.on || M.src || !run() || !M.buf) return; const c = ctx.currentTime + .05, o = source(M.buf, lob, 1, 1.4, c); o.s.loop = true; o.s.loopStart = M.t0; o.s.loopEnd = M.t0 + LOB.beats * 60 / LOB.bpm; o.s.start(c, M.t0); M.src = o.s; M.gain = o.g; M.zc = c; if (W && W.src || P && P.on) mute(true);
  }

  /* ---- noises: worked out once, a few milliseconds of work at a time */
  const N = (() => { const r = DN.rng('noise'), a = new Float32Array(SR * 2); for (let i = 0; i < a.length; i++) a[i] = r() * 2 - 1; return a; })(), TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12);
  const buf = d => new Float32Array(Math.ceil(d * SR));
  const tone = (o, at, f, g, dec, { att = .001, f2 = f, slide = .03, fm = 0, r = 2, idec = dec / 3, h = null } = {}) => { const a = Math.floor(at * SR), n = Math.min(o.length - a, Math.floor(dec * 7 * SR)); let p = 0, q = 0; for (let i = 0; i < n; i++) { const t = i / SR, w = f2 + (f - f2) * Math.exp(-t / slide); p += w / SR; q += w * r / SR; let v = Math.sin(TAU * p + (fm ? fm * Math.exp(-t / idec) * Math.sin(TAU * q) : 0)); if (h) for (const [k, l] of h) v += l * Math.sin(TAU * p * k); o[a + i] += v * g * Math.min(1, t / att) * Math.exp(-t / dec); } };
  /* noise through a band filter whose middle moves from f to f2 */
  const hiss = (o, at, f, q, g, dec, { att = .001, f2 = f, dur = dec * 7, off = 0, hold = 0 } = {}) => { const a = Math.floor(at * SR), n = Math.min(o.length - a, Math.floor(dur * SR)); let s1 = 0, s2 = 0; for (let i = 0; i < n; i++) { const t = i / SR, k = 1 / q, w = Math.tan(Math.PI * Math.min(18000, f * (f2 / f) ** (i / n)) / SR), d = 1 / (1 + w * (w + k)), x = N[(i + off * 997) % N.length], hp = (x - (w + k) * s1 - s2) * d, bp = w * hp + s1; s1 = w * hp + bp; const lp = w * bp + s2; s2 = w * bp + lp; o[a + i] += bp * k * g * Math.min(1, t / att) * (t < hold ? 1 : Math.exp(-(t - hold) / dec)) * Math.min(1, (n - i) / 500); } };
  const chord = (o, at, ms, g, dec, opt) => ms.forEach((m, i) => tone(o, at + (opt && opt.roll || 0) * i, hz(m), g, dec, opt));
  const clapAt = (o, at, g, k) => { const f = 900 + 1300 * ((k * .618) % 1); for (const d of [0, .006, .011]) hiss(o, at + d, f, 1.1, g, d === .011 ? .03 : .004, { off: k * 7 + d * 1000 | 0 }); };
  const E = { att: .0012, fm: 1.1, r: 3.5 };
  /* everything pitched is written around C; songs carry their key, sfx() moves the sound to it */
  const MAKE = {
    tap(o = buf(.07)) { hiss(o, 0, 3200, .9, .55, .006); tone(o, 0, 1150, .3, .012, { f2: 800, slide: .008 }); return o; },
    wrong(o = buf(.24)) { tone(o, 0, 196, .4, .05, { f2: 138, slide: .04, h: [[2, .4], [3, .3], [5, .15]] }); hiss(o, 0, 700, 1, .3, .012); return o; },
    ok(o = buf(.25)) { hiss(o, 0, 5200, .8, .4, .008); tone(o, 0, 140, .6, .035, { f2: 70, slide: .015 }); tone(o, 0, hz(84), .2, .05, E); return o; },
    perfect(o = buf(.62)) { hiss(o, 0, 7600, .7, .42, .012); tone(o, 0, 170, .35, .03, { f2: 80, slide: .012 }); tone(o, 0, hz(84), .3, .11, E); tone(o, .001, hz(88), .16, .09, E); tone(o, .035, hz(91), .26, .13, E); tone(o, .035, hz(96), .1, .1); return o; },
    great(o = buf(.45)) { hiss(o, 0, 6200, .7, .36, .01); tone(o, 0, 160, .3, .03, { f2: 80, slide: .012 }); tone(o, 0, hz(79), .32, .1, E); tone(o, .002, hz(84), .2, .09, E); return o; },
    good(o = buf(.32)) { hiss(o, 0, 4200, .7, .3, .008); tone(o, 0, hz(72), .36, .07, { att: .001, fm: .6, r: 2 }); return o; },
    bad(o = buf(.26)) { hiss(o, 0, 900, .8, .4, .02); tone(o, 0, 233, .34, .045, { f2: 185, slide: .05, h: [[2, .3], [3, .2]] }); return o; },
    miss(o = buf(.3)) { hiss(o, 0, 600, .8, .35, .04, { f2: 220 }); tone(o, 0, 150, .4, .055, { f2: 82, slide: .05 }); return o; },
    combo(o = buf(.7)) { [72, 76, 79, 84].forEach((m, i) => tone(o, i * .042, hz(m), .24, i === 3 ? .16 : .07, E)); hiss(o, .126, 8800, .8, .25, .05); return o; },
    *fever() { const o = buf(1.5); hiss(o, 0, 500, 1.4, .5, .16, { f2: 8500, dur: .5, att: .2, hold: .42 }); yield; for (let i = 0; i < 8; i++) { tone(o, .1 + i * .05, hz([60, 64, 67, 72, 76, 79, 84, 88][i]), .17, .13, { fm: 1.6, r: 1 }); if (i & 1) yield; } for (const m of [72, 76, 79, 84, 86]) { tone(o, .52, hz(m), .15, .3, { fm: 1.4, r: 1 }); yield; } hiss(o, .52, 8200, .5, .35, .18); tone(o, .52, 120, .6, .13, { f2: 45, slide: .05 }); return o; },
    ui(o = buf(.09)) { tone(o, 0, 1250, .36, .013, { f2: 1700, slide: .01 }); hiss(o, 0, 5200, 1, .16, .004); return o; },
    back(o = buf(.12)) { tone(o, 0, 1250, .34, .02, { f2: 760, slide: .016 }); hiss(o, 0, 3000, 1, .14, .005); return o; },
    open(o = buf(.34)) { hiss(o, 0, 900, 1.2, .3, .05, { f2: 6500, att: .05, dur: .22, hold: .08 }); tone(o, .06, hz(79), .2, .06, E); tone(o, .11, hz(84), .2, .08, E); return o; },
    pick(o = buf(.3)) { tone(o, 0, hz(76), .3, .035, E); tone(o, .055, hz(83), .3, .075, E); hiss(o, 0, 6200, 1, .16, .006); return o; },
    buy(o = buf(.75)) { hiss(o, 0, 5200, 1.5, .4, .012); [84, 88, 91, 96].forEach((m, i) => tone(o, .05 + i * .06, hz(m), .22, .11, E)); hiss(o, .05, 9200, 2, .3, .09); return o; },
    star(o = buf(.95)) { tone(o, 0, 130, .5, .06, { f2: 60, slide: .03 }); chord(o, 0, [84, 91, 96], .22, .22, { fm: 1.5, r: 3.5, roll: .02 }); hiss(o, 0, 9000, .8, .32, .1); return o; },
    count(o = buf(.22)) { tone(o, 0, hz(76), .42, .04, { h: [[2, .3], [3, .12]] }); hiss(o, 0, 3600, 1, .22, .005); return o; },
    go(o = buf(.9)) { chord(o, 0, [72, 79, 84, 88], .2, .17, { fm: 1.3, r: 1, h: [[2, .25]] }); tone(o, 0, 160, .6, .09, { f2: 50, slide: .03 }); hiss(o, 0, 5200, .6, .4, .1); return o; },
    *win() { const o = buf(2.4), f = { fm: 1.5, r: 1, h: [[2, .3], [3, .15]] }, a = [[0, [67, 72, 76]], [.16, [67, 72, 76]], [.24, [67, 72, 76]], [.4, [69, 72, 77]], [.6, [71, 74, 79]], [.8, [72, 76, 79, 84]]]; for (const [t, c] of a) { const z = t === .8; for (const m of c) { tone(o, t, hz(m), .15, z ? .55 : .075, f); if (z) yield; } tone(o, t, hz(c[0] - 24), .3, z ? .3 : .06, { h: [[2, .3]] }); yield; } hiss(o, .8, 7600, .5, .4, .35); tone(o, .8, 120, .5, .16, { f2: 45, slide: .05 }); [84, 88, 91, 96].forEach((m, i) => tone(o, 1.05 + i * .07, hz(m), .1, .2, E)); return o; },
    *lose() { const o = buf(1.6), f = { fm: .9, r: 1, h: [[2, .25]], att: .01 }; chord(o, 0, [67, 72, 76], .16, .16, f); yield; chord(o, .26, [65, 71, 74], .16, .16, f); yield; for (const m of [63, 67, 72]) { tone(o, .52, hz(m), .17, .4, f); yield; } tone(o, .52, hz(48), .3, .3); return o; },
    clap(o = buf(.24)) { for (let i = 0; i < 3; i++) clapAt(o, i * .004, .5, i); return o; },
    coin(o = buf(.5)) { tone(o, 0, hz(88), .26, .03, { h: [[2, .3], [3.01, .2]] }); tone(o, .065, hz(93), .3, .1, { h: [[2, .3], [3.01, .22]] }); return o; },
    /* a full hall: many claps and voices that slide up, each a little different */
    *cheer() { const o = buf(2.6), r = DN.rng('cheer'); for (let i = 0; i < 90; i++) { const t = .05 + r() * 1.9; clapAt(o, t, .1 * Math.min(1, t * 4) * (1 - t / 2.4), i); if (i % 12 === 11) yield; } yield* crowd(o, r, 26, 0, 2.2, 1); return o; },
    *finish() { const o = buf(2.6), r = DN.rng('fin'); hiss(o, 0, 4200, .4, .5, .3); hiss(o, 0, 900, .5, .5, .09); tone(o, 0, 150, .9, .2, { f2: 40, slide: .05 }); chord(o, 0, [60, 67, 72, 76, 79, 84], .12, .5, { fm: 1.7, r: 1, h: [[2, .3]] }); yield; [84, 88, 91, 96, 100].forEach((m, i) => tone(o, .12 + i * .055, hz(m), .1, .2, E)); yield; yield* crowd(o, r, 16, .1, 2, .7); return o; }
  };
  function* crowd(o, r, n, from, len, g) {
    /* voices: a buzz with vibrato through two resonances ("woo", "yeah"), and a wash of breath below */
    for (let v = 0; v < n; v++) { const at = Math.floor((from + r() * len * .45) * SR), d = .45 + r() * .75, k = Math.min(o.length - at, Math.floor(d * SR)), f0 = (r() < .5 ? 210 : 330) * (.8 + r() * .55), up = 1.15 + r() * .5, F1 = 420 + r() * 480, F2 = 1100 + r() * 1100, am = g * .055 * (.6 + r()), vr = 5 + r() * 2, w1 = TAU * F1 / SR, w2 = TAU * F2 / SR, R1 = .985, R2 = .982; let p = r(), a1 = 0, a2 = 0, b1 = 0, b2 = 0; const c1 = 2 * R1 * Math.cos(w1), c2 = 2 * R2 * Math.cos(w2);
      for (let i = 0; i < k; i++) { const t = i / k; p += f0 * (1 + (up - 1) * Math.sin(Math.PI * Math.min(1, t * 1.25))) * (1 + .012 * Math.sin(vr * 6.28 * i / SR)) / SR; p -= Math.floor(p); const x = (1 - 2 * p) * .1 + N[(i + v * 3331) % N.length] * .05, y1 = x + c1 * a1 - R1 * R1 * a2, y2 = x + c2 * b1 - R2 * R2 * b2; a2 = a1; a1 = y1; b2 = b1; b1 = y2; o[at + i] += (y1 * .5 + y2 * .55) * am * Math.sin(Math.PI * Math.min(1, t)) ** .7; } if (v % 3 === 2) yield; }
    hiss(o, from, 1300, .5, .2 * g, .45, { att: .25, dur: len, hold: len * .35 }); yield; hiss(o, from, 2700, .6, .12 * g, .5, { att: .3, dur: len, hold: len * .3, off: 9 });
  }
  const bank = {}; let baking = false, voices = 0, climb = 0, climbAt = 0;
  function pack(o) { const n = o.length, f = Math.min(n, 400); for (let i = 0; i < f; i++) o[n - 1 - i] *= i / f; let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(o[i])); const g = m > .95 ? .95 / m : 1; const b = ctx.createBuffer(1, n, SR); if (g !== 1) for (let i = 0; i < n; i++) o[i] *= g; b.getChannelData(0).set(o); return b; }
  function bakeOne(k) { const r = MAKE[k](); if (r.length === undefined) { let s = r.next(); while (!s.done) s = r.next(); return bank[k] = pack(s.value); } return bank[k] = pack(r); }
  async function bake() { if (baking || !ctx) return; baking = true; for (const k in MAKE) { if (bank[k]) continue; const r = MAKE[k](); let o = r; if (r.length === undefined) { let s = r.next(); while (!s.done) { await sleep(8); s = r.next(); } o = s.value; } if (!bank[k]) bank[k] = pack(o); await sleep(4); } }
  const KEYED = new Set(['ok', 'perfect', 'great', 'good', 'combo', 'fever', 'star', 'go', 'count']), PENTA = [0, 2, 4, 7, 9];
  const LOUD = { tap: .85, ui: .9, back: .9, ok: .62, perfect: .66, great: .66, good: .72, bad: .75, miss: .75, wrong: .75, cheer: .55, finish: .6, fever: .6, combo: .75, count: .95, pick: .9, open: .8 };
  function sfx(name, { vol = 1, rate = 1, pan = 0, step = 0 } = {}) {
    if (!run() || !MAKE[name] || V.sfx <= 0 || voices > 22) return; const b = bank[name] || bakeOne(name), c = ctx.currentTime;
    if (name === 'combo' && !step) { climb = c - climbAt > 9 ? 0 : climb + 1; climbAt = c; step = Math.min(climb, 7); } if (name === 'miss' || name === 'bad' || name === 'wrong') climb = -1;
    let st = PENTA[step % 5] + 12 * Math.floor(step / 5); if (KEYED.has(name) && P && P.on && P.song) { const k = P.song.root || 0; st += k > 6 ? k - 12 : k; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate * 2 ** (st / 12); g.gain.value = vol * (LOUD[name] || .7); s.connect(g); let e = g; if (pan && ctx.createStereoPanner) { e = ctx.createStereoPanner(); e.pan.value = DN.clamp(pan, -1, 1); g.connect(e); } e.connect(sfxBus); voices++; s.onended = () => { voices--; e.disconnect(); }; s.start();
  }

  /* ---- how loud it is, for the lights */
  const L = { bass: 0, mid: 0, high: 0, all: 0 }, pk = { b: .5, m: .5, h: .4 }, fl = { b: 0, m: 0, h: 0 };
  function level() {
    if (run() && (P && P.src || W && W.src)) { ana.getByteFrequencyData(bins); const q = ctx.sampleRate / 1024, f = (a, b) => { let s = 0, n = 0; for (let i = Math.max(1, Math.round(a / q)); i <= b / q && i < bins.length; i++, n++) s += bins[i]; return s / (n || 1) / 255; }, g = (k, v) => { pk[k] = Math.max(.22, pk[k] + (v - pk[k]) * .004, v); fl[k] = Math.min(fl[k] + (v - fl[k]) * .012, v); const lo = Math.max(fl[k] * .92, pk[k] * .25); return DN.clamp((v - lo) / Math.max(.06, pk[k] - lo), 0, 1); }; L.bass = g('b', f(35, 140)); L.mid = g('m', f(300, 2500)); L.high = g('h', f(4000, 12000)); }
    else { const n = A.now(); if (!n || !n.song) { L.bass = L.mid = L.high = L.all = 0; return L; } const G = n.song.grid, i = Math.max(0, n.beat * 4), hit = (s, d) => { let v = 0; for (let k = 0; k < 6; k++) { const c = s[Math.floor(i) - k]; if (c && c !== '.' && c !== '-') { v = Math.max(v, (c === 'o' ? .6 : 1) * Math.exp(-(i - Math.floor(i) + k) / d)); } } return v; }; L.bass = hit(G.k, 1.4); L.mid = Math.max(hit(G.s, 1.5), .7 * hit(G.m, 3)); L.high = hit(G.h, 1); }
    L.all = L.bass * .45 + L.mid * .35 + L.high * .2; return L;
  }

  const A = DN.Audio = { offset: 0, unlock, load, sfx, level,
    get playing() { return !!(P && P.on && !P.loop); }, get paused() { return !!(P && P.held); }, get ctx() { return ctx; }, get state() { return ctx ? ctx.state : 'none'; }, get latency() { return lat; },
    /* start(id, { from, lead }): from and lead in seconds of song time. The clock begins at from - lead. If the song is not loaded yet it is loaded first */
    start(id, { from = 0, lead = 3 } = {}) {
      const go = o => { A.previewStop(.15); if (P) hush(P, .05); mute(true); const s = o.song; begin({ id, song: s, buf: o.buf, t0: o.t0, len: s ? s.len : o.buf.duration, from, at: from - lead, fade: from > 0 ? .25 : 0 }); return true; };
      if (cur && cur.id === id) return Promise.resolve(go(cur)); return load(id).then(o => { cur = o; return go(o); });
    },
    pause() { if (!P || !P.on || P.loop) return; P.stop = tick(P); P.on = false; P.held = true; hush(P, .04); clearInterval(dog); },
    /* goes back by lead seconds; the music fades in on the way to the place where it stopped */
    resume(lead = 2) { const p = P; if (!p || !p.held) return; const s = p.stop; begin({ id: p.id, song: p.song, buf: p.buf, t0: p.t0, len: p.len, from: Math.max(0, s - lead), at: s - lead, fade: lead > .3 ? Math.min(lead, 1.6) : .05 }); },
    stop(fade = .3) { if (!P) return; if (P.on) P.stop = tick(P); P.on = false; P.held = false; P.dead = true; hush(P, fade); clearInterval(dog); if (M.on && !W) setTimeout(() => { if (!(P && P.on)) mute(false); }, fade * 1000); },
    time() { const p = P; if (!p || p.loop) return 0; return (p.on || p.over && !p.dead ? tick(p) : p.stop || 0) - A.offset; },
    beat() { return P && P.song ? A.time() * P.song.bpm / 60 : 0; },
    /* what can be heard: { kind: 'song' | 'preview' | 'lobby', song, beat } or null; lets the dancers of the lobby move to it */
    now() { if (P && P.song && (P.on || P.over && !P.dead)) return { kind: 'song', song: P.song, beat: A.beat() }; if (!run()) return null; if (W && W.src) { const t = heardAt() - W.zc, q = 60 / W.song.bpm; return { kind: 'preview', song: W.song, beat: W.from + Math.max(0, t / q) % W.n }; } if (M.on && M.src) return { kind: 'lobby', song: null, bpm: LOB.bpm, beat: Math.max(0, (heardAt() - M.zc) * LOB.bpm / 60) }; return null; },
    preview(id) { if (W && W.id === id) return Promise.resolve(); if (W) hush(W, .2); const w = W = { id, song: DN.song(id), src: null, buf: null }; mute(true); return sleep(180).then(() => W === w ? load(id) : null).then(o => { if (W !== w || !o) return; w.buf = o.buf; w.t0 = o.t0; hear(); }).catch(e => { if (W === w) { W = null; mute(false); } }); },
    previewStop(fade = .35) { const w = W; W = null; if (w) { hush(w, fade); if (M.on && !(P && P.on)) mute(false); } },
    menu(on) { if (on === M.on) return; M.on = on; if (on) lobby(); else if (M.src) { hush(M, .6); } },
    vol(kind, v) { if (v === undefined) return V[kind]; V[kind] = DN.clamp(v, 0, 1); if (!ctx) return; const c = ctx.currentTime; if (kind === 'music') { music.gain.setTargetAtTime(V.music * HEAD, c, .03); lob.gain.setTargetAtTime(V.music * .5, c, .03); } else sfxBus.gain.setTargetAtTime(V.sfx, c, .03); },
    /* for finding the delay of the player's ears and fingers: a steady click, clickTime() = seconds since the first click as heard (without offset) */
    clickTrack(bpm = 100) { A.clickStop(); if (P) A.stop(.05); A.previewStop(.05); mute(true); const q = 60 / bpm, o = buf(q * 4); for (let i = 0; i < 4; i++) { tone(o, i * q, i ? 1320 : 1980, .5, .018, { h: [[2, .3]] }); hiss(o, i * q, 5200, 1, .3, .004); } const x = make() ? ctx.createBuffer(1, o.length, SR) : null; if (x) x.getChannelData(0).set(o); begin({ id: 'click', loop: Math.round(q * 4 * SR) / SR, buf: x, t0: 0, len: 1e9, from: 0, at: -.6 }); },
    clickTime() { return P && P.loop ? tick(P) : 0; },
    clickStop() { if (P && P.loop) { hush(P, .03); P = null; if (M.on) mute(false); } },
    /* a sound file of the player: becomes the loaded song 'file' */
    loadFile(ab) { return make() ? decode(ab).then(b => { cur = { id: 'file', song: null, buf: b, t0: 0 }; return { id: 'file', len: b.duration, buf: b }; }) : Promise.reject(new Error('no sound')); },
    /* for tests */
    _: { findMark, MAKE, bakeOne, bank, get P() { return P; }, get cur() { return cur; }, heardAt: () => heardAt() }
  };
})();
