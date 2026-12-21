/* Boing Hoops sound: every effect is made on the spot with WebAudio (no files).
   BHS.unlock() on the first tap; BHS.play(name, {v: impact 0..1, pan: -1..1, pitch}); BHS.setOn(bool); BHS.on;
   BHS.music(true|false) plays a light looped tune (off by default, remembered); BHS.musicOn.
   BHS.hum(id, pow, pan): a hum that follows the power while a player holds the button (pow < 0 stops it).
   names: hit, rim, board, swish, net, pad, jelly, bumper, boom, pop, shatter, crack, warp, press, gate, throw, charge, recall, reload,
          bonk, clash, score, cheer, cup, win, lose, click, go, ready, star, drop, land, ooh, streak, bonus, buzzer, emote, tick, whoosh,
          splash, sink, load, fire, spike, flip, hop */
(function (root) {
  'use strict';
  var ac = null, master = null, comp = null, musicBus = null, noiseBuf = null;
  var on = true, musicOn = false;
  try { on = localStorage.getItem('mh_bh_snd') !== '0'; musicOn = localStorage.getItem('mh_bh_music') === '1'; } catch (e) {}
  var lastAt = {}, voices = 0, MAXV = 24;
  var GAP = { hit: 0.03, rim: 0.04, board: 0.04, net: 0.08, jelly: 0.04, pad: 0.05, bumper: 0.05, crack: 0.05, clash: 0.05, charge: 0.05, click: 0.02, land: 0.06, ooh: 0.8, emote: 0.15, tick: 0.3,
    splash: 0.06, sink: 0.2, flip: 0.05, hop: 0.2 };

  function ctx() {
    if (ac) return ac;
    var C = root.AudioContext || root.webkitAudioContext;
    if (!C) return null;
    try {
      ac = new C();
      comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2;
      master = ac.createGain(); master.gain.value = 0.55;
      master.connect(comp); comp.connect(ac.destination);
      musicBus = ac.createGain(); musicBus.gain.value = 0.16; musicBus.connect(comp);
      var n = ac.sampleRate * 1.5, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf = b;
    } catch (e) { ac = null; }
    return ac;
  }
  function unlock() {
    var a = ctx(); if (!a) return;
    if (a.state === 'suspended') { try { a.resume(); } catch (e) {} }
    if (musicOn && !mus.running) startMusic();
  }

  // ---- building blocks ----
  // out(pan): a stereo panner into the master, returns the node to connect into
  function out(pan) {
    var g = ac.createGain();
    if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(p); p.connect(master); }
    else g.connect(master);
    return g;
  }
  function env(g, t, a, peak, dec, sus) { // attack, then exponential fall
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    return t + a + dec + (sus || 0);
  }
  function tone(dst, t, type, f0, f1, dur, peak, a, slide) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) { if (slide === 'lin') o.frequency.linearRampToValueAtTime(f1, t + dur); else o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); }
    var end = env(g, t, a || 0.004, peak, dur);
    o.connect(g); g.connect(dst); o.start(t); o.stop(end + 0.02);
    voices++; o.onended = function () { voices--; };
    return o;
  }
  function noise(dst, t, dur, peak, ftype, f0, f1, q, a) {
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = ftype || 'bandpass'; f.frequency.setValueAtTime(f0 || 1000, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
    var end = env(g, t, a || 0.003, peak, dur);
    s.connect(f); f.connect(g); g.connect(dst);
    s.start(t, Math.random() * 1); s.stop(end + 0.02);
    voices++; s.onended = function () { voices--; };
  }
  function notes(dst, t, list, type, step, peak, len) { // list of frequencies, one after another
    list.forEach(function (f, i) { if (f) { tone(dst, t + i * step, type || 'triangle', f, f, len || step * 1.6, peak || 0.18, 0.006); tone(dst, t + i * step, 'sine', f * 2, f * 2, (len || step * 1.6) * 0.6, (peak || 0.18) * 0.25, 0.006); } });
  }
  var N = function (semi) { return 440 * Math.pow(2, (semi - 9) / 12); }; // semitones from C4 (0 = C4)

  // ---- the sounds ----
  var FX = {
    hit: function (d, t, v, o) { // rubbery ball bounce: pitch and loudness follow the impact
      var p = 0.12 + v * 0.5, f = 120 + v * 140;
      tone(d, t, 'sine', f * 1.9, f, 0.09 + v * 0.05, p, 0.002);
      tone(d, t, 'triangle', f * 3.2, f * 1.5, 0.04, p * 0.3, 0.001);
      if (v > 0.35) noise(d, t, 0.03, p * 0.25, 'lowpass', 1800, 600, 0.7);
    },
    rim: function (d, t, v) { // metallic clank: inharmonic partials
      var p = 0.08 + v * 0.22;
      [523, 1187, 1873, 2690].forEach(function (f, i) { tone(d, t, i ? 'sine' : 'triangle', f, f * 0.985, 0.35 - i * 0.06, p / (1 + i * 0.7), 0.001); });
      noise(d, t, 0.02, p * 0.6, 'highpass', 3000, 3000, 0.7);
    },
    board: function (d, t, v) { // wooden-ish backboard thunk
      var p = 0.12 + v * 0.3;
      tone(d, t, 'square', 210, 140, 0.06, p * 0.35, 0.001);
      tone(d, t, 'sine', 160, 90, 0.12, p, 0.001);
      noise(d, t, 0.05, p * 0.4, 'bandpass', 900, 500, 1.5);
    },
    swish: function (d, t) { // net: a soft noise sweep down
      noise(d, t, 0.32, 0.32, 'bandpass', 5200, 1500, 1.2, 0.02);
      noise(d, t + 0.05, 0.22, 0.18, 'highpass', 6000, 3000, 0.6, 0.02);
    },
    net: function (d, t, v) { noise(d, t, 0.12, 0.05 + 0.08 * v, 'bandpass', 3500, 2000, 1.5, 0.01); },
    pad: function (d, t, v) { // trampoline boing
      var o = tone(d, t, 'sine', 150, 520, 0.32, 0.3 + v * 0.15, 0.003);
      var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 28; lg.gain.value = 40; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + 0.36);
      tone(d, t, 'triangle', 300, 1040, 0.2, 0.08, 0.003);
    },
    jelly: function (d, t, v) { // wobbly squish
      var o = tone(d, t, 'sine', 260 + v * 120, 180, 0.22, 0.18 + v * 0.15, 0.004);
      var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 16; lg.gain.value = 45; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + 0.25);
    },
    bumper: function (d, t) { // pinball ding
      tone(d, t, 'square', 880, 880, 0.12, 0.08, 0.001); tone(d, t, 'sine', 1760, 1760, 0.3, 0.16, 0.001); tone(d, t + 0.05, 'sine', 1318, 1318, 0.3, 0.1, 0.001);
    },
    boom: function (d, t) { // bomb: low thump plus rumbling noise
      tone(d, t, 'sine', 120, 32, 0.6, 0.75, 0.003);
      tone(d, t, 'triangle', 70, 28, 0.5, 0.35, 0.003);
      noise(d, t, 0.9, 0.5, 'lowpass', 2400, 120, 0.8, 0.004);
      noise(d, t, 0.15, 0.35, 'bandpass', 1500, 400, 0.8, 0.001);
    },
    pop: function (d, t) { // balloon
      noise(d, t, 0.06, 0.5, 'highpass', 900, 900, 0.7, 0.001);
      tone(d, t, 'sine', 900, 200, 0.07, 0.25, 0.001);
    },
    shatter: function (d, t) { // glass: a crack and a sprinkle of bright tinkles
      noise(d, t, 0.25, 0.4, 'highpass', 4000, 2500, 0.8, 0.001);
      for (var i = 0; i < 9; i++) { var f = 2400 + Math.random() * 3200; tone(d, t + 0.02 + Math.random() * 0.3, 'sine', f, f, 0.12, 0.05 + Math.random() * 0.05, 0.001); }
    },
    crack: function (d, t) { noise(d, t, 0.05, 0.3, 'highpass', 3500, 2000, 1, 0.001); tone(d, t, 'square', 2200, 1600, 0.03, 0.04, 0.001); },
    warp: function (d, t) { // portal: a quick wobbling sweep up
      var o = tone(d, t, 'sine', 220, 1400, 0.3, 0.2, 0.01);
      var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 22; lg.gain.value = 80; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + 0.32);
      tone(d, t + 0.04, 'triangle', 440, 2200, 0.24, 0.06, 0.01);
    },
    press: function (d, t) { tone(d, t, 'square', 520, 380, 0.05, 0.08, 0.001); tone(d, t + 0.05, 'square', 780, 780, 0.07, 0.07, 0.001); },
    gate: function (d, t) { noise(d, t, 0.4, 0.2, 'bandpass', 300, 900, 3, 0.03); tone(d, t, 'sawtooth', 90, 140, 0.35, 0.05, 0.03, 'lin'); },
    throw: function (d, t, v) { // whoosh
      noise(d, t, 0.18 + v * 0.1, 0.18 + v * 0.14, 'bandpass', 500, 2600 + v * 1500, 1.2, 0.02);
      tone(d, t, 'sine', 300, 520 + v * 300, 0.08, 0.12, 0.002);
    },
    charge: function (d, t) { tone(d, t, 'triangle', 420, 640, 0.09, 0.1, 0.003); tone(d, t, 'sine', 840, 1280, 0.06, 0.04, 0.003); },
    recall: function (d, t) { tone(d, t, 'sine', 900, 250, 0.16, 0.14, 0.004); noise(d, t, 0.12, 0.08, 'bandpass', 2400, 600, 1.2, 0.01); },
    reload: function (d, t) { tone(d, t, 'sine', 500, 900, 0.06, 0.13, 0.002); tone(d, t + 0.05, 'sine', 1200, 1200, 0.06, 0.06, 0.002); },
    bonk: function (d, t) { // cartoon head bonk
      tone(d, t, 'square', 700, 300, 0.09, 0.08, 0.001); tone(d, t, 'sine', 400, 180, 0.18, 0.25, 0.001);
      tone(d, t + 0.12, 'sine', 1600, 1500, 0.1, 0.06, 0.002); tone(d, t + 0.2, 'sine', 1900, 1800, 0.1, 0.05, 0.002);
    },
    clash: function (d, t, v) { tone(d, t, 'triangle', 340, 200, 0.1, 0.18 + v * 0.1, 0.001); tone(d, t, 'sine', 520, 300, 0.08, 0.12, 0.001); },
    score: function (d, t) { // happy jingle
      notes(d, t, [N(12), N(16), N(19), N(24)], 'triangle', 0.075, 0.2, 0.18);
      tone(d, t + 0.3, 'sine', N(28), N(28), 0.4, 0.12, 0.01);
    },
    cheer: function (d, t) { // crowd: a swelling filtered noise and a few claps
      noise(d, t, 1.4, 0.22, 'bandpass', 900, 1300, 0.6, 0.35);
      noise(d, t + 0.1, 1.2, 0.12, 'bandpass', 2200, 1800, 0.8, 0.3);
      for (var i = 0; i < 14; i++) noise(d, t + 0.05 + Math.random() * 1.0, 0.04, 0.12 + Math.random() * 0.1, 'bandpass', 1400 + Math.random() * 800, 0, 1.4, 0.001);
    },
    cup: function (d, t) { // trophy ding
      tone(d, t, 'sine', N(24), N(24), 0.8, 0.22, 0.002); tone(d, t, 'sine', N(31) * 1.003, N(31), 0.6, 0.1, 0.002); tone(d, t, 'triangle', N(36), N(36), 0.3, 0.05, 0.002);
      noise(d, t, 0.25, 0.05, 'highpass', 7000, 7000, 0.7, 0.005);
    },
    win: function (d, t) { // fanfare
      notes(d, t, [N(7), N(12), N(16), N(19), 0, N(16), N(19)], 'square', 0.11, 0.07, 0.16);
      notes(d, t, [N(7), N(12), N(16), N(19), 0, N(16), N(19)], 'triangle', 0.11, 0.14, 0.16);
      tone(d, t + 0.8, 'triangle', N(24), N(24), 0.9, 0.2, 0.01); tone(d, t + 0.8, 'triangle', N(19), N(19), 0.9, 0.12, 0.01); tone(d, t + 0.8, 'triangle', N(16), N(16), 0.9, 0.1, 0.01);
    },
    lose: function (d, t) { // wah wah
      [N(7), N(6), N(5)].forEach(function (f, i) { tone(d, t + i * 0.28, 'sawtooth', f, f * 0.98, 0.26, 0.07, 0.02); });
      var o = tone(d, t + 0.84, 'sawtooth', N(4), N(0), 0.7, 0.08, 0.02);
      var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 6; lg.gain.value = 8; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + 0.84); lfo.stop(t + 1.6);
    },
    click: function (d, t) { tone(d, t, 'sine', 1100, 700, 0.04, 0.12, 0.001); },
    go: function (d, t) { tone(d, t, 'square', N(19), N(19), 0.08, 0.06, 0.002); tone(d, t + 0.08, 'square', N(24), N(24), 0.18, 0.07, 0.002); tone(d, t + 0.08, 'triangle', N(24), N(24), 0.25, 0.15, 0.002); },
    ready: function (d, t) { tone(d, t, 'triangle', N(12), N(12), 0.14, 0.14, 0.002); },
    star: function (d, t, v, o) { var k = Math.max(1, Math.min(3, (o && o.pitch) || 1)), f = N(19 + (k - 1) * 5); tone(d, t, 'triangle', f, f, 0.3, 0.2, 0.002); tone(d, t, 'sine', f * 2, f * 2, 0.25, 0.08, 0.002); noise(d, t, 0.15, 0.05, 'highpass', 8000, 8000, 0.7, 0.002); },
    drop: function (d, t) { tone(d, t, 'sine', 700, 140, 0.45, 0.14, 0.01); },
    land: function (d, t) { tone(d, t, 'sine', 150, 70, 0.12, 0.2, 0.002); noise(d, t, 0.06, 0.08, 'lowpass', 900, 300, 0.7, 0.002); },
    ooh: function (d, t) { // the crowd: "ooh"
      noise(d, t, 0.75, 0.2, 'bandpass', 720, 430, 4, 0.12);
      noise(d, t + 0.02, 0.7, 0.12, 'bandpass', 1150, 800, 5, 0.12);
      tone(d, t, 'sawtooth', 210, 160, 0.7, 0.02, 0.12);
    },
    streak: function (d, t) { // a run of baskets: a quick bright climb
      notes(d, t, [N(19), N(23), N(26), N(31)], 'square', 0.055, 0.05, 0.12);
      notes(d, t, [N(19), N(23), N(26), N(31)], 'triangle', 0.055, 0.13, 0.12);
      noise(d, t + 0.2, 0.3, 0.06, 'highpass', 7000, 9000, 0.7, 0.01);
    },
    bonus: function (d, t) { tone(d, t, 'square', N(28), N(28), 0.06, 0.06, 0.002); tone(d, t + 0.07, 'square', N(33), N(33), 0.16, 0.07, 0.002); tone(d, t + 0.07, 'sine', N(45), N(45), 0.2, 0.06, 0.002); },
    buzzer: function (d, t) { // the arena horn at time up
      tone(d, t, 'square', 196, 192, 0.75, 0.09, 0.01); tone(d, t, 'sawtooth', 207, 203, 0.75, 0.07, 0.01); tone(d, t, 'sine', 98, 96, 0.8, 0.2, 0.01);
    },
    emote: function (d, t) { tone(d, t, 'sine', 520, 880, 0.08, 0.16, 0.003); tone(d, t + 0.07, 'sine', 1320, 1320, 0.08, 0.07, 0.003); },
    tick: function (d, t, v, o) { var f = o && o.pitch ? 1760 : 1180; tone(d, t, 'square', f, f, 0.03, 0.05, 0.001); tone(d, t, 'sine', f / 2, f / 2, 0.05, 0.1, 0.001); },
    whoosh: function (d, t) { noise(d, t, 0.42, 0.12, 'bandpass', 700, 3800, 1.4, 0.08); tone(d, t + 0.1, 'sine', 600, 1500, 0.3, 0.05, 0.02); },
    // 2026-12-21: the new gadgets
    splash: function (d, t, v) { // into the water: a slap, a spray and a low bloop
      noise(d, t, 0.32 + v * 0.2, 0.22 + v * 0.25, 'lowpass', 3800, 380, 0.9, 0.002);
      noise(d, t + 0.02, 0.22, 0.1 + v * 0.08, 'bandpass', 5200, 2400, 1.2, 0.01);
      tone(d, t + 0.03, 'sine', 360, 120, 0.2, 0.16, 0.004);
    },
    sink: function (d, t) { for (var i = 0; i < 4; i++) { var f = 380 + Math.random() * 260; tone(d, t + i * 0.07 + Math.random() * 0.03, 'sine', f, f * 2.1, 0.06, 0.06, 0.003); } },
    load: function (d, t) { tone(d, t, 'square', 210, 95, 0.07, 0.09, 0.001); noise(d, t, 0.07, 0.16, 'bandpass', 900, 500, 1.5, 0.001); tone(d, t + 0.06, 'sine', 620, 620, 0.05, 0.05, 0.002); },
    fire: function (d, t) { // a cannon: a punch, a crack and a short rumble
      tone(d, t, 'sine', 170, 42, 0.3, 0.55, 0.002);
      noise(d, t, 0.32, 0.36, 'lowpass', 2200, 180, 0.8, 0.002);
      noise(d, t, 0.05, 0.3, 'highpass', 3000, 2000, 0.7, 0.001);
    },
    spike: function (d, t) { // popped on a spike: a pop and a little metal ting
      noise(d, t, 0.07, 0.5, 'highpass', 1100, 900, 0.7, 0.001);
      tone(d, t, 'sine', 1000, 180, 0.09, 0.26, 0.001);
      tone(d, t + 0.01, 'triangle', 2600, 2400, 0.18, 0.05, 0.001);
    },
    flip: function (d, t, v) { tone(d, t, 'square', 330, 170, 0.05, 0.08 + v * 0.06, 0.001); noise(d, t, 0.05, 0.16 + v * 0.1, 'bandpass', 2200, 1200, 1.4, 0.001); },
    hop: function (d, t) { tone(d, t, 'sine', 520, 1560, 0.12, 0.14, 0.003); tone(d, t + 0.05, 'triangle', 1560, 2600, 0.1, 0.05, 0.003); noise(d, t, 0.1, 0.05, 'highpass', 6000, 6000, 0.7, 0.002); }
  };

  // ---- the charging hum: one voice per player, its pitch follows the power ----
  var hums = {};
  function hum(id, pow, pan) {
    var h = hums[id];
    if (!on || !ac || ac.state !== 'running' || pow == null || pow < 0) {
      if (h) { try { h.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.02); h.o.stop(ac.currentTime + 0.12); h.o2.stop(ac.currentTime + 0.12); } catch (e) {} delete hums[id]; }
      return;
    }
    var now = ac.currentTime;
    if (!h) {
      h = hums[id] = { o: ac.createOscillator(), o2: ac.createOscillator(), g: ac.createGain(), f: ac.createBiquadFilter() };
      h.o.type = 'triangle'; h.o2.type = 'sine'; h.f.type = 'lowpass'; h.f.frequency.value = 2600; h.g.gain.value = 0.0001;
      h.o.connect(h.f); h.o2.connect(h.f); h.f.connect(h.g); h.g.connect(out(pan));
      h.o.frequency.value = 220; h.o2.frequency.value = 441;
      h.o.start(now); h.o2.start(now);
    }
    var f = 200 + pow * 560;
    h.o.frequency.setTargetAtTime(f, now, 0.015); h.o2.frequency.setTargetAtTime(f * 2.01, now, 0.015);
    h.g.gain.setTargetAtTime(0.025 + pow * 0.05, now, 0.03);
  }

  function play(name, o) {
    if (!on) return;
    var a = ac; if (!a || a.state !== 'running') return;
    var f = FX[name]; if (!f) return;
    var now = a.currentTime, gap = GAP[name] || 0.015;
    if (lastAt[name] != null && now - lastAt[name] < gap) return;
    if (voices > MAXV && name !== 'score' && name !== 'win') return;
    lastAt[name] = now;
    o = o || {};
    var v = o.v == null ? 0.6 : Math.max(0, Math.min(1, o.v));
    try { f(out(o.pan), now + 0.005, v, o); } catch (e) {}
  }

  // ---- the background tune: a bouncy 4-bar loop, scheduled ahead on the audio clock ----
  var mus = { running: false, next: 0, step: 0, timer: 0 };
  var BPM = 112, SPB = 60 / BPM / 2; // eighth notes
  var CH = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]; // C Am F G
  var MEL = [16, 0, 19, 16, 21, 0, 19, 0, 16, 0, 14, 12, 14, 0, 0, 0, 12, 0, 16, 12, 17, 0, 16, 0, 14, 0, 12, 11, 12, 0, 0, 0];
  function schedMusic() {
    if (!mus.running || !ac) return;
    while (mus.next < ac.currentTime + 0.25) {
      var s = mus.step % 64, bar = Math.floor(s / 16) % 4, t = mus.next, ch = CH[bar];
      if (s % 4 === 0) tone(musicBus, t, 'triangle', N(ch[0] - 12), N(ch[0] - 12), SPB * 1.8, 0.35, 0.005); // bass on beats
      if (s % 4 === 2) tone(musicBus, t, 'triangle', N(ch[2] - 12), N(ch[2] - 12), SPB * 1.2, 0.22, 0.005);
      if (s % 4 === 2) ch.forEach(function (n) { tone(musicBus, t, 'square', N(n + 12), N(n + 12), SPB * 0.6, 0.03, 0.003); }); // offbeat stabs
      var m = MEL[s % 32]; if (m && s >= 32) tone(musicBus, t, 'triangle', N(m + 12), N(m + 12), SPB * 1.5, 0.12, 0.006);
      if (s % 8 === 4) noise(musicBus, t, 0.05, 0.12, 'highpass', 6000, 6000, 0.7, 0.001); // little snare-ish tick
      if (s % 2 === 1) noise(musicBus, t, 0.02, 0.05, 'highpass', 9000, 9000, 0.7, 0.001);
      mus.next += SPB; mus.step++;
    }
  }
  function startMusic() {
    if (!ctx() || mus.running || !on) return;
    mus.running = true; mus.next = ac.currentTime + 0.1; mus.step = 0;
    mus.timer = setInterval(schedMusic, 80); schedMusic();
  }
  function stopMusic() { mus.running = false; clearInterval(mus.timer); }
  function music(v) {
    musicOn = !!v;
    try { localStorage.setItem('mh_bh_music', musicOn ? '1' : '0'); } catch (e) {}
    if (musicOn && ac && ac.state === 'running') startMusic(); else if (!musicOn) stopMusic();
  }

  root.BHS = {
    unlock: unlock, play: play, music: music, hum: hum,
    get on() { return on; }, get musicOn() { return musicOn; },
    setOn: function (v) {
      on = !!v; try { localStorage.setItem('mh_bh_snd', on ? '1' : '0'); } catch (e) {}
      if (!on) stopMusic(); else if (musicOn) startMusic();
      if (master && ac) master.gain.setTargetAtTime(on ? 0.55 : 0, ac.currentTime, 0.02);
    },
    names: Object.keys(FX)
  };
})(window);
