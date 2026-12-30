/* Sound: songs, the clock of the game, preview, lobby music, all the small noises. DN.Audio, see dev/CONTRACT.md.
   The clock runs on performance.now() and leans gently on what the sound card says, so it is smooth, never goes back and also runs when there is no sound at all.
   Extra, not in the contract: events 'songpause' (the phone took the sound away: a call, another app, headphones pulled out), now() (what is sounding and on which beat), sfx options step (steps up a scale), kit (one sound from another kit, to try it).
   kit(id): the sounds of the hands: drum, bell, clap, chip, anything else = the usual ones; read from DN.Store.s.gear.sound when a song starts. swell(kind, vol): the hall: talk c50 c100 fever finish win cheer.
   What phones do to the sound: a break under a third of a second is caught up with, a longer one stops the game cleanly ('songpause'), a context that says it runs but stands still is woken, then made anew. The clock only follows a sound that really moves. */
(function () {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext, MARK = .1, LEAD = .6, SR = 44100;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  let ctx = null, music, sfxBus, hall, ana, lob, bins, cur = null, kept = [], loading = null, queue = Promise.resolve(), shut = null;
  const V = { music: .9, sfx: .8 }, HEAD = .94, now = () => performance.now() / 1000, sleep = ms => new Promise(r => setTimeout(r, ms));
  const run = () => !!ctx && ctx.state === 'running';

  /* ---- the context, and getting it to speak */
  function make() {
    if (ctx || !AC) return ctx;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return ctx = null; } }
    music = ctx.createGain(); music.gain.value = V.music * HEAD; music.connect(ctx.destination);                 // straight out: a compressor would add a delay that the clock does not know
    lob = ctx.createGain(); lob.gain.value = V.music * .5; lob.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = V.sfx; const c = ctx.createDynamicsCompressor(); c.threshold.value = -9; c.knee.value = 4; c.ratio.value = 14; c.attack.value = .002; c.release.value = .09; const o = ctx.createGain(); o.gain.value = .95; sfxBus.connect(c); c.connect(o); o.connect(ctx.destination);
    hall = ctx.createGain(); hall.gain.value = V.sfx; const hl = ctx.createDynamicsCompressor(); hl.threshold.value = -16; hl.knee.value = 8; hl.ratio.value = 8; hl.attack.value = .004; hl.release.value = .15; hall.connect(hl); hl.connect(ctx.destination);
    ana = ctx.createAnalyser(); ana.fftSize = 1024; ana.smoothingTimeConstant = .55; ana.minDecibels = -80; ana.maxDecibels = -14; bins = new Uint8Array(ana.frequencyBinCount); music.connect(ana);
    ctx.onstatechange = () => { if (run()) return woke(); if (P && P.heard && P.on) lost(); if (!quiet && !document.hidden && tapped && ctx.state !== 'closed') again(); };
    return ctx;
  }
  const again = () => { try { const p = ctx.resume(); if (p) p.catch(() => 0); } catch (e) { /* closed */ } };
  /* the old context is beyond help (it happens after long calls): a new one takes over, everything that was sounding goes on in it */
  function renew() { const old = ctx; if (old) { old.onstatechange = null; for (const o of [P, W, M]) if (o) o.src = null; din = null; voices = 0; ctx = null; try { const p = old.close(); if (p) p.catch(() => 0); } catch (e) { /* closed */ } } make(); if (ctx) { if (run()) woke(); else again(); } }
  /* iPhone: with an <audio> element playing (or the audio session set to playback) the switch at the side does not silence the game */
  function loud() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* old Safari */ }
    if (!ios) return;
    if (!shut) { const n = 4410, b = new Uint8Array(44 + n), d = new DataView(b.buffer), s = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; s(0, 'RIFF'); d.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8820, true); d.setUint32(28, 8820, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); s(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44); shut = document.createElement('audio'); shut.setAttribute('playsinline', ''); shut.setAttribute('x-webkit-airplay', 'deny'); shut.loop = true; shut.preload = 'auto'; shut.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); shut.onpause = () => { if (!mine) unplugged(); mine = false; }; }
    if (shut.paused) { const p = shut.play(); if (p) p.catch(() => 0); }
  }
  let tapped = false, mine = false, failAt = 0, seenC = -1, seenT = 0;
  const rest = () => { if (shut && !shut.paused) { mine = true; shut.pause(); } };
  /* the phone stopped the silent element: headphones out, Siri. Nobody wants the song on the loudspeaker then */
  function unplugged() { const p = P; if (p && p.on && !p.loop && !document.hidden) sleep(250).then(() => { if (P === p && p.on && shut.paused && !document.hidden) { A.pause(); DN.emit('songpause', { why: 'route' }); } }); }
  function unlock() {
    if (!make()) return Promise.resolve(false); tapped = true; const n = now();
    if (ctx.state === 'closed' || !run() && failAt && n - failAt > 2.5 || run() && ctx.currentTime === seenC && n - seenT > .5) { failAt = 0; renew(); if (!ctx) return Promise.resolve(false); }      // it did not come back, or stands still
    if (n - seenT > .5 || ctx.currentTime !== seenC) { seenC = ctx.currentTime; seenT = n; } loud();
    if (!run()) { try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) { /* fine */ } }
    bake();
    if (run()) { failAt = 0; return Promise.resolve(true); }
    let p; try { p = ctx.resume(); } catch (e) { /* closed */ } return Promise.race([p ? p.catch(() => 0) : sleep(50), sleep(700)]).then(() => { if (run()) { failAt = 0; woke(); } else if (!failAt) failAt = n; return run(); });
  }
  for (const e of ['pointerdown', 'touchend', 'mousedown', 'keydown', 'click']) window.addEventListener(e, () => { if (!run() || !tapped || shut && shut.paused || ctx.currentTime === seenC || now() - seenT > 9) unlock(); }, { capture: true, passive: true });
  document.addEventListener('WeixinJSBridgeReady', () => { try { window.WeixinJSBridge.invoke('getNetworkType', {}, () => unlock()); } catch (e) { /* not WeChat */ } });
  const back = () => { if (document.hidden || !ctx || !tapped) return; quiet = false; loud(); if (!run()) again(); else if (P && P.on) P.moved = now(); };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return back(); rest(); hush(din, .1); din = null;
    sleep(400).then(() => { if (document.hidden && run() && !(P && P.on)) { quiet = true; ctx.suspend().catch(() => 0); } });          // nothing to be heard: the phone may sleep
  });
  window.addEventListener('pageshow', back); window.addEventListener('focus', back); document.addEventListener('resume', back);
  let quiet = false;
  /* the sound came (back): a song that is running in silence gets its sound at the right place */
  function woke() { seenC = -1; seenT = now(); if (P && P.on && !P.src) feed(); if (M.on && !M.src) lobby(); if (W && !W.src) hear(); }
  function lost(why = 'interrupted') { if (quiet) return; const p = P; sleep(350).then(() => { if (P === p && p.on && !run()) { A.pause(); DN.emit('songpause', { why }); } }); }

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
    if (cur && cur.id === id && (cur.buf || !ctx)) return Promise.resolve(cur);
    if (loading && loading.id === id) return loading.p;
    const s = DN.song(id); if (!s) return Promise.reject(new Error('no song ' + id)); make(); const had = kept.find(o => o.id === id && o.song === s); if (had) { loading = null; return Promise.resolve(cur = had); }
    if (P && !P.on && !P.held) P.buf = null;
    const job = loading = { id }, wait = queue; job.p = queue = (async () => {
      await wait.catch(() => 0);                                                                        // one at a time
      if (!ctx) return cur = { id, song: s, buf: null, t0: 0 };
      const ab = await DN.Files.bin(s.file, false);
      spare(1); if (cur && !kept.includes(cur)) cur = null;                                            // a decoded song is 30 MB: at most two of them, the one that sounds and this one
      const buf = await decode(ab), m = findMark(buf), o = { id, song: s, buf, t0: m === null ? LEAD : m + LEAD - MARK, mark: m }; kept.unshift(o); if (loading === job) { cur = o; loading = null; } return o;
    })(); job.p.catch(() => { if (loading === job) loading = null; }); return job.p;
  }
  /* keeps n decoded songs: first those that sound or wait in a pause */
  const inUse = o => P && P.buf === o.buf && (P.on || P.held) || W && W.id === o.id, spare = n => { kept = kept.filter(inUse).concat(kept.filter(o => !inUse(o))).slice(0, n); };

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
    /* song time now, p.z follows the sound as long as the sound moves */
    const n = now(), gap = Math.max(0, n - p.seen), dt = Math.min(.25, gap); p.seen = n; let t = n - p.z;
    if (p.src) { const c = ctx.currentTime; if (c !== p.ct) { p.ct = c; p.moved = n; } } const live = p.src && run() && n - p.moved < .2;
    if (gap > .8 && p.on && !p.loop) {                    // the whole page stood still. If the sound stood still too, the song goes on where it was
      const e = live ? heardAt() - p.zc - t : 0; if (live) { if (e < -.3 && e > -gap - .6) { p.z -= e; t += e; } } else if (gap > 2.5 && !document.hidden) { p.z += gap; t -= gap; sleep(0).then(() => { if (P === p && p.on) { A.pause(); DN.emit('songpause', { why: 'gap' }); } }); }
    }
    if (live && dt > 0) {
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
    p.src = o.s; p.gain = o.g; p.zc = when - first; p.heard = true; p.fresh = 1; p.fed = p.moved = now(); p.off = 0;
  }
  function begin(o) { const n = now(); P = Object.assign({ on: true, src: null, z: n - o.at, seen: n, top: -1e9, fresh: 1, err: 0, zc: 0 }, o); feed(); watch(); return P; }
  /* looks after the song: catches up after a break, wakes a sound that stands still, says when it is over */
  let dog = 0;
  function watch() {
    clearInterval(dog); dog = setInterval(() => {
      const p = P; if (!p || !p.on) return clearInterval(dog); const t = tick(p), n = now(); if (P !== p || !p.on) return;
      if (p.src && run() && !document.hidden) {
        const still = n - p.moved; if (still < .2) { p.sick = 0; p.off = Math.abs(p.err) > .12 && n - p.fed > 1 ? p.off + 1 : 0; if (p.off > 4 && (p.again = (p.again || 0) + 1) < 9) { hush(p, .03); p.fade = .06; feed(); } }
        else if (still > .9 && !p.sick) { p.sick = 1; ctx.suspend().then(() => ctx && ctx.resume()).catch(() => 0); }
        else if (still > 2 && p.sick === 1) { p.sick = 2; renew(); lost('silent'); }
      }
      if (!p.src && run() && p.buf && !p.loop) feed(); if (!p.loop && t >= p.len) { p.on = false; p.over = true; clearInterval(dog); DN.emit('songend', { id: p.id }); }
    }, 60);
  }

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
    perfect(o = buf(.62)) { hiss(o, 0, 7600, .7, .42, .012); tone(o, 0, 170, .4, .028, { f2: 80, slide: .012 }); tone(o, 0, hz(84), .3, .08, E); tone(o, .001, hz(88), .14, .06, E); tone(o, .03, hz(91), .26, .1, E); tone(o, .03, hz(96), .1, .08); return o; },
    great(o = buf(.45)) { hiss(o, 0, 6200, .7, .36, .01); tone(o, 0, 160, .3, .03, { f2: 80, slide: .012 }); tone(o, 0, hz(79), .32, .075, E); tone(o, .002, hz(84), .18, .06, E); return o; },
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
    *finish() { const o = buf(1.9); hiss(o, 0, 4200, .4, .5, .3); hiss(o, 0, 900, .5, .5, .09); tone(o, 0, 150, .9, .2, { f2: 40, slide: .05 }); chord(o, 0, [60, 67, 72, 76, 79, 84], .12, .5, { fm: 1.7, r: 1, h: [[2, .3]] }); yield; [84, 88, 91, 96, 100].forEach((m, i) => tone(o, .12 + i * .055, hz(m), .1, .2, E)); return o; }
  };
  /* ---- kits: other sounds for the hands. Those in TUNE play the note of the song that sounds at that moment, the others are moved to its key */
  const sq = (o, at, f, g, dec, { f2 = f, slide = .02, duty = .5 } = {}) => { const a = Math.floor(at * SR), n = Math.min(o.length - a, Math.floor(dec * 6 * SR)); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR, w = (f2 + (f - f2) * Math.exp(-t / slide)) / SR; p += w; p -= Math.floor(p); let v = p < duty ? 1 : -1; const b = x => x < w ? (x / w) * 2 - (x / w) ** 2 - 1 : x > 1 - w ? ((x - 1) / w) ** 2 + 2 * (x - 1) / w + 1 : 0; v += b(p) - b((p - duty + 1) % 1); o[a + i] += v * g * Math.min(1, t / .0008) * Math.max(0, Math.ceil(Math.exp(-t / dec) * 15 - .5) / 15); } };
  const B1 = { att: .0008, fm: 1.5, r: 3.5, idec: .05 };
  const KITS = {
    drum: {
      tap(o = buf(.1)) { hiss(o, 0, 2400, 1, .5, .007); tone(o, 0, 330, .5, .02, { f2: 215, slide: .012 }); return o; },
      ok(o = buf(.2)) { hiss(o, 0, 1900, .8, .5, .012); tone(o, 0, 180, .7, .045, { f2: 98, slide: .02 }); return o; },
      perfect(o = buf(.4)) { hiss(o, 0, 3400, .5, .5, .045); tone(o, 0, 240, .5, .05, { f2: 185, slide: .012 }); tone(o, 0, hz(60), .5, .07, { f2: hz(48), slide: .03 }); hiss(o, .002, 9200, .8, .34, .07); return o; },
      great(o = buf(.3)) { tone(o, 0, hz(67), .62, .06, { f2: hz(55), slide: .025 }); hiss(o, 0, 2600, .8, .42, .014); return o; },
      good(o = buf(.26)) { tone(o, 0, hz(55), .6, .055, { f2: hz(43), slide: .03 }); hiss(o, 0, 1100, .8, .25, .01); return o; } },
    bell: {
      tap(o = buf(.4)) { tone(o, 0, hz(84), .42, .06, B1); hiss(o, 0, 7000, 1, .12, .003); return o; },
      ok(o = buf(.4)) { tone(o, 0, hz(84), .4, .075, B1); tone(o, 0, hz(72), .25, .06); hiss(o, 0, 5200, 1, .18, .005); return o; },
      perfect(o = buf(.75)) { tone(o, 0, hz(84), .34, .12, B1); tone(o, .03, hz(96), .3, .13, B1); tone(o, .001, hz(91), .1, .1); hiss(o, 0, 9000, 1, .2, .02); return o; },
      great(o = buf(.5)) { tone(o, 0, hz(84), .42, .1, B1); hiss(o, 0, 7000, 1, .14, .006); return o; },
      good(o = buf(.32)) { tone(o, 0, hz(72), .5, .06, { att: .0012, fm: .5, r: 2 }); return o; } },
    clap: {
      tap(o = buf(.12)) { hiss(o, 0, 1500, 1.1, 1.7, .009); hiss(o, 0, 3000, 1.4, .5, .012); return o; },
      ok(o = buf(.2)) { clapAt(o, 0, 1.7, 2); return o; },
      perfect(o = buf(.4)) { for (let i = 0; i < 4; i++) clapAt(o, i * .0035, .95, i); hiss(o, .012, 2100, .7, .5, .07); tone(o, .012, hz(91), .2, .1, E); return o; },
      great(o = buf(.24)) { clapAt(o, 0, 1.3, 1); clapAt(o, .004, 1, 3); return o; },
      good(o = buf(.14)) { hiss(o, 0, 850, 1.2, 2.2, .014); return o; } },
    chip: {
      tap(o = buf(.09)) { sq(o, 0, hz(84), .26, .02, { duty: .25 }); return o; },
      ok(o = buf(.16)) { sq(o, 0, hz(72), .28, .03, { f2: hz(84), slide: .015 }); return o; },
      perfect(o = buf(.42)) { [72, 79, 84, 96].forEach((m, i) => sq(o, i * .028, hz(m), .24, i === 3 ? .07 : .02, { duty: i === 3 ? .5 : .25 })); return o; },
      great(o = buf(.28)) { sq(o, 0, hz(72), .26, .025, { duty: .25 }); sq(o, .035, hz(84), .26, .05, { duty: .25 }); return o; },
      good(o = buf(.18)) { sq(o, 0, hz(72), .28, .035); return o; } }
  }, TUNE = new Set(['bell', 'chip']);
  let kit = '';

  /* ---- the hall: three loops (people talking, voices that cheer, hands), made once in stereo from one row of samples and played with a slow gain. Goes straight out, so that it does not push the other sounds down */
  const HR = 22050, LOOPS = {
    /* voices: a buzz with vibrato through two resonances ("woo", "yeah"), written round the end into the beginning */
    *roar() { const n = Math.floor(3.7 * HR), o = new Float32Array(n), r = DN.rng('roar'); for (let v = 0; v < 54; v++) { const at = Math.floor(r() * n), k = Math.floor((.6 + r() * .9) * HR), f0 = (r() < .5 ? 200 : 320) * (.8 + r() * .55), up = 1.1 + r() * .45, w1 = TAU * (450 + r() * 480) / HR, w2 = TAU * (1100 + r() * 1000) / HR, am = .5 + r(), vr = 5 + r() * 2, c1 = 1.97 * Math.cos(w1), c2 = 1.96 * Math.cos(w2); let p = r(), a1 = 0, a2 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < k; i++) { const t = i / k; p += f0 * (1 + (up - 1) * Math.sin(Math.PI * Math.min(1, t * 1.25))) * (1 + .012 * Math.sin(vr * TAU * i / HR)) / HR; p -= Math.floor(p); const x = (1 - 2 * p) * .1 + N[(i + v * 3331) % N.length] * .07, y1 = x + c1 * a1 - .9702 * a2, y2 = x + c2 * b1 - .9604 * b2; a2 = a1; a1 = y1; b2 = b1; b1 = y2; o[(at + i) % n] += (y1 * .5 + y2 * .55) * am * Math.sin(Math.PI * t) ** .7; } if (v % 6 === 5) yield; } wash(o, 1500, .9); return o; },
    *hands() { const n = Math.floor(2.9 * HR), o = new Float32Array(n), r = DN.rng('hands'); for (let v = 0; v < 330; v++) { const at = Math.floor(r() * n), f = TAU * (750 + 1500 * r()) / HR, g = .3 + r() ** 2, R = .9 + r() * .04, c = 2 * R * Math.cos(f); let a = 0, b = 0; for (let i = 0; i < 560; i++) { const y = N[(i + v * 577) % N.length] * Math.exp(-i / 90) + c * a - R * R * b; b = a; a = y; o[(at + i) % n] += y * g; } if (v % 60 === 59) yield; } wash(o, 2600, .25); return o; },
    *talk() { const n = Math.floor(4.3 * HR), o = new Float32Array(n), r = DN.rng('talk'); for (let v = 0; v < 46; v++) { let at = Math.floor(r() * n); const f0 = r() < .5 ? 100 + r() * 50 : 180 + r() * 70, am = .4 + r(); let p = r(), a1 = 0, a2 = 0, b1 = 0, b2 = 0; for (let q = 0; q < 5; q++) { const k = Math.floor((.12 + r() * .16) * HR), c1 = 1.95 * Math.cos(TAU * (320 + r() * 420) / HR), c2 = 1.93 * Math.cos(TAU * (850 + r() * 1100) / HR), f = f0 * (.9 + r() * .25); for (let i = 0; i < k; i++) { p += f / HR; p -= Math.floor(p); const x = 1 - 2 * p, y1 = x + c1 * a1 - .9506 * a2, y2 = x + c2 * b1 - .9312 * b2; a2 = a1; a1 = y1; b2 = b1; b1 = y2; o[(at + i) % n] += (y1 + y2 * .5) * am * Math.sin(Math.PI * i / k); } at += Math.floor(k * (.9 + r() * .5)); } if (v % 8 === 7) yield; } wash(o, 600, .3); return o; }
  };
  /* a breath of noise below it, g = share of the loudness */
  function wash(o, f, g) { let e = 0; for (const v of o) e += v * v; e = Math.sqrt(e / o.length) * g; const w = 2 * Math.sin(Math.PI * f / HR); let l = 0, b = 0; for (let i = -2000; i < o.length; i++) { const x = N[(i + 2000 + 4000) % N.length], h = x - l - .9 * b; b += w * h; l += w * b; if (i >= 0) o[i] += b * e * 1.4; } }
  const loops = {}; function packLoop(o) { const n = o.length, m = Math.floor(n * .37); let e = 0; for (const v of o) e += v * v; e = .1 / Math.sqrt(e / n); const b = ctx.createBuffer(2, n, HR), L = b.getChannelData(0), R = b.getChannelData(1); for (let i = 0; i < n; i++) L[i] = DN.clamp(o[i] * e, -1, 1); for (let i = 0; i < n; i++) R[i] = L[(i + m) % n]; return b; }
  /* rise, hold, fall in seconds; loudness of voices, hands, talk */
  const SWELL = { talk: [.9, 1, .7, 0, 0, .3], c50: [.22, .35, 1.4, .8, .25, 0], c100: [.2, .8, 1.8, 1.15, .55, 0], fever: [.18, 1, 2, 1.25, .5, 0], finish: [.12, 1.5, 2.8, 1.5, 1.2, 0], win: [.2, 2.2, 3, 1.5, 1.4, 0], cheer: [.2, 1, 2.2, 1.1, 1, 0] };
  let din = null;                                          // what the hall does now: { src, gain, force, end }
  function swell(kind, vol = 1, hold) {
    const S = SWELL[kind]; if (!S || !run() || V.sfx <= 0) return; const c = ctx.currentTime, force = (S[3] + S[4]) * vol; if (din && din.end > c && din.force > force) return; const g = ctx.createGain(), up = S[0], h = hold === undefined ? S[1] : Math.max(.1, hold - up), end = c + up + h + S[2], srcs = [];
    ['roar', 'hands', 'talk'].forEach((k, i) => { const v = S[3 + i]; if (!v || !loops[k]) return; const s = ctx.createBufferSource(), q = ctx.createGain(); s.buffer = loops[k]; s.loop = true; q.gain.value = v; s.connect(q); q.connect(g); s.start(c, Math.random() * 2); srcs.push(s); }); if (!srcs.length) return;
    g.gain.setValueAtTime(0, c); g.gain.linearRampToValueAtTime(vol, c + up); g.gain.setValueAtTime(vol, c + up + h); g.gain.setTargetAtTime(0, c + up + h, S[2] / 4); g.connect(hall); hush(din, .35); const src = { stop: t => srcs.forEach(s => { try { s.stop(t); } catch (e) { /* over */ } }), disconnect: () => srcs.forEach(s => s.disconnect()), set onended(f) { srcs[0].onended = f; } };
    src.stop(end); src.onended = () => { src.disconnect(); g.disconnect(); }; din = { src, gain: g, force, end };
  }
  /* what the hall hears of the player. In the classic mode a round is worth more than a note */
  let cheered = 0; DN.on('playev', e => {
    if (e.type === 'fever') { if (e.on) swell('fever'); return; } if (e.type !== 'judge') return; const c = e.combo | 0; if (c < cheered) cheered = 0; const G = DN.Play && DN.Play.now, step = G && G.mode === 'classic' ? 10 : 50, k = Math.floor(c / step) * step; if (k > cheered) { cheered = k; swell(k === step ? 'c50' : 'c100'); }
  });

  const bank = {}; let baking = false, voices = 0, climb = 0, climbAt = 0;
  function pack(o) { const n = o.length, f = Math.min(n, 400); for (let i = 0; i < f; i++) o[n - 1 - i] *= i / f; let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(o[i])); const g = m > .95 ? .95 / m : 1; const b = ctx.createBuffer(1, n, SR); if (g !== 1) for (let i = 0; i < n; i++) o[i] *= g; b.getChannelData(0).set(o); return b; }
  const maker = k => { const [a, b] = k.split('/'); return b ? KITS[a][b] : MAKE[k]; };
  function bakeOne(k) { const r = maker(k)(); if (r.length === undefined) { let s = r.next(); while (!s.done) s = r.next(); return bank[k] = pack(s.value); } return bank[k] = pack(r); }
  async function bake() { if (baking || !ctx) return; baking = true; for (const k of Object.keys(MAKE).concat(kit ? Object.keys(KITS[kit]).map(x => kit + '/' + x) : [])) { if (bank[k]) continue; const r = maker(k)(); let o = r; if (r.length === undefined) { let s = r.next(); while (!s.done) { await sleep(8); s = r.next(); } o = s.value; } if (!bank[k]) bank[k] = pack(o); await sleep(4); }
    for (const k in LOOPS) if (!loops[k]) { const g = LOOPS[k](); let q = g.next(); while (!q.done) { await sleep(8); q = g.next(); } loops[k] = packLoop(q.value); } baking = false; }
  const KEYED = new Set(['ok', 'perfect', 'great', 'good', 'combo', 'fever', 'star', 'go', 'count']), PENTA = [0, 2, 4, 7, 9];
  const LOUD = { tap: .85, ui: .9, back: .9, ok: .62, perfect: .66, great: .66, good: .72, bad: .75, miss: .75, wrong: .75, finish: .6, fever: .6, combo: .75, count: .95, pick: .9, open: .8 };
  /* half steps from C to what the song plays now: its key, or (tune) the note of the melody, folded into a small space so that the sound keeps its character */
  function keyNow(tune) {
    const p = P; if (!p || !p.on || !p.song) return 0; const q = p.song, i = Math.round((p.top + .02) * q.bpm / 15);
    if (tune && q.lo && q.grid) for (let k = i + 1; k > i - 12 && k >= 0; k--) { const c = q.grid.m.charCodeAt(k); if (c > 96) { let d = q.lo + c - 97 - 72; while (d > 8) d -= 12; while (d < -7) d += 12; return d; } }
    const k = ((q.root || 0) + (q.up && i / 4 >= q.up[0] ? q.up[1] : 0)) % 12; return k > 6 ? k - 12 : k;
  }
  let lastS = 0;
  function sfx(name, { vol = 1, rate = 1, pan = 0, step = 0, kit: kt = kit } = {}) {
    if (name === 'cheer') return swell('cheer', vol); if (!run() || !MAKE[name] || V.sfx <= 0) return; const c = ctx.currentTime; if (voices > 22) { if (c - lastS < 3) return; voices = 0; } lastS = c;          // the count is wrong after a break of the sound
    const own = KITS[kt] && KITS[kt][name], key = own ? kt + '/' + name : name, b = bank[key] || bakeOne(key);
    if (name === 'combo' && !step) { climb = c - climbAt > 9 ? 0 : climb + 1; climbAt = c; step = Math.min(climb, 7); } if (name === 'miss' || name === 'bad' || name === 'wrong') climb = -1; if (name === 'finish' || name === 'win') swell(name, vol);
    let st = PENTA[step % 5] + 12 * Math.floor(step / 5); if (own ? TUNE.has(kt) || name === 'perfect' || kt === 'drum' && name !== 'tap' : KEYED.has(name)) st += keyNow(own && TUNE.has(kt)); else if (name === 'tap') st += Math.random() * .7 - .35;          // no two taps quite the same
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate * 2 ** (st / 12); g.gain.value = vol * (LOUD[name] || .7); s.connect(g); let e = g; if (pan && ctx.createStereoPanner) { e = ctx.createStereoPanner(); e.pan.value = DN.clamp(pan, -1, 1); g.connect(e); } e.connect(sfxBus); voices++; const from = ctx; s.onended = () => { if (from === ctx) voices = Math.max(0, voices - 1); e.disconnect(); }; s.start();
  }

  /* ---- how loud it is, for the lights */
  const L = { bass: 0, mid: 0, high: 0, all: 0 }, pk = { b: .5, m: .5, h: .4 }, fl = { b: 0, m: 0, h: 0 };
  function level() {
    if (run() && (P && P.src || W && W.src)) { ana.getByteFrequencyData(bins); const q = ctx.sampleRate / 1024, f = (a, b) => { let s = 0, n = 0; for (let i = Math.max(1, Math.round(a / q)); i <= b / q && i < bins.length; i++, n++) s += bins[i]; return s / (n || 1) / 255; }, g = (k, v) => { pk[k] = Math.max(.22, pk[k] + (v - pk[k]) * .004, v); fl[k] = Math.min(fl[k] + (v - fl[k]) * .012, v); const lo = Math.max(fl[k] * .92, pk[k] * .25); return DN.clamp((v - lo) / Math.max(.06, pk[k] - lo), 0, 1); }; L.bass = g('b', f(35, 140)); L.mid = g('m', f(300, 2500)); L.high = g('h', f(4000, 12000)); }
    else { const n = A.now(); if (!n || !n.song) { L.bass = L.mid = L.high = L.all = 0; return L; } const G = n.song.grid, i = Math.max(0, n.beat * 4), hit = (s, d) => { let v = 0; for (let k = 0; k < 6; k++) { const c = s[Math.floor(i) - k]; if (c && c !== '.' && c !== '-') { v = Math.max(v, (c === 'o' ? .6 : 1) * Math.exp(-(i - Math.floor(i) + k) / d)); } } return v; }; L.bass = hit(G.k, 1.4); L.mid = Math.max(hit(G.s, 1.5), .7 * hit(G.m, 3)); L.high = hit(G.h, 1); }
    L.all = L.bass * .45 + L.mid * .35 + L.high * .2; return L;
  }

  let turns = 0;                                           // a start that was overtaken by stop() or another start() stays silent
  const A = DN.Audio = { offset: 0, unlock, load, sfx, level, swell,
    kit(id) { if (id === undefined) return kit; const k = KITS[id] ? id : ''; if (k !== kit) { kit = k; bake(); } return kit; },
    get playing() { return !!(P && P.on && !P.loop); }, get paused() { return !!(P && P.held); }, get ctx() { return ctx; }, get state() { return ctx ? ctx.state : 'none'; }, get latency() { return lat; },
    /* start(id, { from, lead }): from and lead in seconds of song time. The clock begins at from - lead. If the song is not loaded yet it is loaded first */
    start(id, { from = 0, lead = 3 } = {}) {
      const go = o => { A.previewStop(.15); if (P) hush(P, .05); mute(true); const s = o.song; begin({ id, song: s, buf: o.buf, t0: o.t0, len: s ? s.len : o.buf.duration, from, at: from - lead, fade: from > 0 ? .25 : 0 }); if (o.buf) spare(1); cheered = 0; const G = DN.Store && DN.Store.s && DN.Store.s.gear; A.kit(G && G.sound || ''); if (s && lead > 1.2) swell('talk', 1, lead - .3); return true; }, turn = ++turns;
      if (cur && cur.id === id && (cur.buf || !ctx)) return Promise.resolve(go(cur)); return load(id).then(o => { if (turn !== turns) return false; cur = o; return go(o); });
    },
    pause() { if (!P || !P.on || P.loop) return; P.stop = tick(P); P.on = false; P.held = true; hush(P, .04); hush(din, .25); din = null; clearInterval(dog); },
    /* goes back by lead seconds; the music fades in on the way to the place where it stopped */
    resume(lead = 2) { const p = P; if (!p || !p.held) return; const s = p.stop; begin({ id: p.id, song: p.song, buf: p.buf, t0: p.t0, len: p.len, from: Math.max(0, s - lead), at: s - lead, fade: lead > .3 ? Math.min(lead, 1.6) : .05 }); },
    stop(fade = .3) { turns++; if (!P) return; if (P.on) P.stop = tick(P); P.on = false; P.held = false; P.dead = true; hush(P, fade); clearInterval(dog); if (M.on && !W) setTimeout(() => { if (!(P && P.on)) mute(false); }, fade * 1000); },
    time() { const p = P; if (!p || p.loop) return 0; return (p.on || p.over && !p.dead ? tick(p) : p.stop || 0) - A.offset; },
    beat() { return P && P.song ? A.time() * P.song.bpm / 60 : 0; },
    /* what can be heard: { kind: 'song' | 'preview' | 'lobby', song, beat } or null; lets the dancers of the lobby move to it */
    now() { if (P && P.song && (P.on || P.over && !P.dead)) return { kind: 'song', song: P.song, beat: A.beat() }; if (!run()) return null; if (W && W.src) { const t = heardAt() - W.zc, q = 60 / W.song.bpm; return { kind: 'preview', song: W.song, beat: W.from + Math.max(0, t / q) % W.n }; } if (M.on && M.src) return { kind: 'lobby', song: null, bpm: LOB.bpm, beat: Math.max(0, (heardAt() - M.zc) * LOB.bpm / 60) }; return null; },
    preview(id) { if (W && W.id === id) return Promise.resolve(); if (W) hush(W, .2); const w = W = { id, song: DN.song(id), src: null, buf: null }; mute(true); return sleep(180).then(() => W === w ? load(id) : null).then(o => { if (W !== w || !o) return; w.buf = o.buf; w.t0 = o.t0; hear(); }).catch(e => { if (W === w) { W = null; mute(false); } }); },
    previewStop(fade = .35) { const w = W; W = null; if (w) { hush(w, fade); if (M.on && !(P && P.on)) mute(false); } },
    menu(on) { if (on === M.on) return; M.on = on; if (on) lobby(); else if (M.src) { hush(M, .6); } },
    vol(kind, v) { if (v === undefined) return V[kind]; V[kind] = DN.clamp(v, 0, 1); if (!ctx) return; const c = ctx.currentTime; if (kind === 'music') { music.gain.setTargetAtTime(V.music * HEAD, c, .03); lob.gain.setTargetAtTime(V.music * .5, c, .03); } else for (const b of [sfxBus, hall]) b.gain.setTargetAtTime(V.sfx, c, .03); },
    /* for finding the delay of the player's ears and fingers: a steady click, clickTime() = seconds since the first click as heard (without offset) */
    clickTrack(bpm = 100) { A.clickStop(); if (P) A.stop(.05); A.previewStop(.05); mute(true); const q = 60 / bpm, o = buf(q * 4); for (let i = 0; i < 4; i++) { tone(o, i * q, i ? 1320 : 1980, .5, .018, { h: [[2, .3]] }); hiss(o, i * q, 5200, 1, .3, .004); } const x = make() ? ctx.createBuffer(1, o.length, SR) : null; if (x) x.getChannelData(0).set(o); begin({ id: 'click', loop: Math.round(q * 4 * SR) / SR, buf: x, t0: 0, len: 1e9, from: 0, at: -.6 }); },
    clickTime() { return P && P.loop ? tick(P) : 0; },
    clickStop() { if (P && P.loop) { hush(P, .03); P = null; if (M.on) mute(false); } },
    /* a sound file of the player: becomes the loaded song 'file' */
    loadFile(ab) { spare(1); return make() ? decode(ab).then(b => { cur = { id: 'file', song: null, buf: b, t0: 0 }; return { id: 'file', len: b.duration, buf: b }; }) : Promise.reject(new Error('no sound')); },
    /* for tests */
    _: { findMark, MAKE, KITS, LOOPS, SWELL, loops, bakeOne, bank, renew, keyNow, get kept() { return kept; }, get din() { return din; }, get voices() { return voices; }, get P() { return P; }, get cur() { return cur; }, heardAt: () => heardAt() }
  };
})();
