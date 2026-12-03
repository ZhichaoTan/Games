/* audio.js — 巷口茶餐厅 声音引擎（纯 WebAudio 程序化合成，无外部音频文件）
 * 只暴露 window.Sound：
 *   unlock() / sfx(name) / setSfx(b) / setMusic(b) / sfxOn() / musicOn() / scene(name) / duck(b)
 * 音色：正弦/三角波叠加 + 低通 + 柔和包络 + 生成式混响/延迟，主 Gain + Compressor 防爆音。
 */
(function () {
  'use strict';
  var STORE_KEY = 'hk_diner_audio';
  var SFX_LEVEL = 0.26;
  var DUCK_FACTOR = 0.3;

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function clampv(v) { return v < 0.0001 ? 0.0001 : v; }

  // ---------------- 乐曲素材 ----------------
  // D 宫五声音阶（宫商角徵羽）：D E F# A B
  var PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81];
  // 和弦进行：[根音 MIDI, 音程]
  var PROGS = {
    // Gmaj7 – F#m7 – Bm7 – Em7 – Gmaj7 – F#m7 – Em7 – A7sus4（IVmaj7–iii7–vi7–ii7）
    A: [[55, [0, 4, 7, 11]], [54, [0, 3, 7, 10]], [59, [0, 3, 7, 10]], [52, [0, 3, 7, 10]],
        [55, [0, 4, 7, 11]], [54, [0, 3, 7, 10]], [52, [0, 3, 7, 10]], [57, [0, 5, 7, 10]]],
    // D(add9) – Bm7 – Em7 – A7sus4 – Gmaj7 – F#m7 – Em7 – Asus4（I–vi–ii–V 变体）
    B: [[50, [0, 4, 7, 14]], [59, [0, 3, 7, 10]], [52, [0, 3, 7, 10]], [57, [0, 5, 7, 10]],
        [55, [0, 4, 7, 11]], [54, [0, 3, 7, 10]], [52, [0, 3, 7, 10]], [57, [0, 5, 7, 9]]]
  };
  // 两小节乐句（8 分音符步进）：[步, 音阶级数, 时值(步)]
  var CALLS = [
    [[0, 5, 2], [2, 4, 1], [3, 3, 1], [4, 4, 2], [6, 3, 2], [8, 2, 3], [11, 3, 1], [12, 1, 4]],
    [[0, 3, 1], [1, 4, 1], [2, 5, 2], [4, 6, 2], [6, 5, 1], [7, 4, 1], [8, 3, 4], [14, 2, 1], [15, 3, 1]],
    [[2, 5, 1], [3, 6, 1], [4, 7, 2], [6, 6, 1], [7, 5, 1], [8, 4, 2], [10, 5, 2], [12, 3, 4]],
    [[0, 4, 3], [3, 3, 1], [4, 2, 2], [6, 1, 2], [8, 2, 1], [9, 3, 1], [10, 1, 2], [12, 0, 3], [15, 1, 1]]
  ];
  var ANSWERS = [
    [[0, 2, 2], [2, 3, 2], [4, 5, 3], [7, 4, 1], [8, 3, 2], [10, 2, 2], [12, 0, 4]],
    [[0, 3, 2], [2, 5, 2], [4, 4, 1], [5, 3, 1], [6, 2, 2], [8, 3, 2], [10, 4, 1], [11, 3, 1], [12, 5, 4]],
    [[0, 6, 2], [2, 5, 1], [3, 4, 1], [4, 3, 2], [6, 4, 2], [8, 2, 2], [10, 1, 1], [11, 2, 1], [12, 0, 4]]
  ];

  // 场景：速度、进行、配器电平（交叉淡入淡出）、旋律密度、主音量
  var SCENES = {
    title:   { bpm: 74, prog: 'B', swing: 0.14, density: 0.55, lead: 'pluck', level: 0.15,
               layers: { lead: 0.95, keys: 0.0, pad: 0.85, bass: 0.35, kick: 0.0, shaker: 0.0, rim: 0.0, crackle: 1 } },
    morning: { bpm: 78, prog: 'B', swing: 0.14, density: 0.7, lead: 'pluck', level: 0.14,
               layers: { lead: 1.0, keys: 0.55, pad: 0.6, bass: 0.5, kick: 0.0, shaker: 0.5, rim: 0.0, crackle: 0.8 } },
    biz:     { bpm: 98, prog: 'A', swing: 0.12, density: 0.9, lead: 'pluck', level: 0.15,
               layers: { lead: 1.0, keys: 0.75, pad: 0.45, bass: 0.85, kick: 0.8, shaker: 0.8, rim: 0.6, crackle: 0.5 } },
    hub:     { bpm: 82, prog: 'A', swing: 0.14, density: 0.65, lead: 'pluck', level: 0.14,
               layers: { lead: 0.9, keys: 0.6, pad: 0.6, bass: 0.6, kick: 0.45, shaker: 0.4, rim: 0.3, crackle: 0.8 } },
    settle:  { bpm: 66, prog: 'B', swing: 0.1, density: 0.45, lead: 'bell', level: 0.14,
               layers: { lead: 0.85, keys: 0.45, pad: 0.95, bass: 0.4, kick: 0.0, shaker: 0.0, rim: 0.0, crackle: 1 } }
  };
  var LAYER_NAMES = ['lead', 'keys', 'pad', 'bass', 'kick', 'shaker', 'rim', 'crackle'];

  function voicing(root, ivs) {
    var out = [];
    for (var i = 0; i < ivs.length; i++) {
      var n = root + ivs[i];
      while (n < 54) n += 12;
      while (n > 69) n -= 12;
      out.push(n);
    }
    out.sort(function (a, b) { return a - b; });
    return out;
  }
  function bassNote(root) { var n = root; while (n > 49) n -= 12; while (n < 38) n += 12; return n; }

  // ---------------- 引擎（可用于实时或离线 context） ----------------
  function Engine(ctx) {
    var E = { ctx: ctx, live: new Set(), ended: 0, started: 0 };
    Object.defineProperty(E, 'active', { get: function () { return E.live.size; } });
    var now = function () { return ctx.currentTime; };

    // 主链路：master → compressor → destination
    var master = ctx.createGain(); master.gain.value = 0.9;
    var comp = ctx.createDynamicsCompressor();
    try {
      comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 3.5;
      comp.attack.value = 0.004; comp.release.value = 0.25;
    } catch (e) { }
    master.connect(comp); comp.connect(ctx.destination);

    // 白噪声缓冲（1 秒，复用）
    var noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate), ctx.sampleRate);
    (function () { var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; })();

    // 混响：生成的噪声冲激响应（暗、柔）
    var reverb = ctx.createConvolver();
    (function () {
      var len = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var c = 0; c < 2; c++) {
        var d = ir.getChannelData(c), lp1 = 0, lp2 = 0;
        for (var i = 0; i < len; i++) {
          var t = i / len, x = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2);
          lp1 += 0.35 * (x - lp1); lp2 += 0.35 * (lp1 - lp2);
          d[i] = lp2 * (i < ctx.sampleRate * 0.012 ? i / (ctx.sampleRate * 0.012) : 1);
        }
      }
      reverb.buffer = ir;
    })();
    var revOut = ctx.createGain(); revOut.gain.value = 1.1;
    reverb.connect(revOut); revOut.connect(master);

    // 轻微延迟（带低通反馈）
    var delayIn = ctx.createGain();
    var delay = ctx.createDelay(1.0); delay.delayTime.value = 0.34;
    var dlyLp = ctx.createBiquadFilter(); dlyLp.type = 'lowpass'; dlyLp.frequency.value = 1800;
    var dlyFb = ctx.createGain(); dlyFb.gain.value = 0.28;
    var dlyOut = ctx.createGain(); dlyOut.gain.value = 0.55;
    delayIn.connect(delay); delay.connect(dlyLp); dlyLp.connect(dlyFb); dlyFb.connect(delay); dlyLp.connect(dlyOut); dlyOut.connect(master);

    // 音效总线
    var sfxDry = ctx.createGain(); sfxDry.gain.value = SFX_LEVEL;
    var sfxRev = ctx.createGain(); sfxRev.gain.value = SFX_LEVEL * 0.32;
    var sfxDly = ctx.createGain(); sfxDly.gain.value = SFX_LEVEL * 0.12;
    var sfxIn = ctx.createGain();
    var sfxLp = ctx.createBiquadFilter(); sfxLp.type = 'lowpass'; sfxLp.frequency.value = 6500; sfxLp.Q.value = 0.5;
    sfxIn.connect(sfxLp); sfxLp.connect(sfxDry); sfxLp.connect(sfxRev); sfxLp.connect(sfxDly);
    sfxDry.connect(master); sfxRev.connect(reverb); sfxDly.connect(delayIn);

    // 音乐总线（dry / reverb / delay 三路同步控制音量）
    var musicDry = ctx.createGain(), musicRev = ctx.createGain(), musicDly = ctx.createGain();
    musicDry.gain.value = 0; musicRev.gain.value = 0; musicDly.gain.value = 0;
    musicDry.connect(master); musicRev.connect(reverb); musicDly.connect(delayIn);
    E.setMusicLevel = function (v, tc) {
      var t = now(); tc = tc || 0.4;
      [[musicDry, 1.3], [musicRev, 1.1], [musicDly, 1.2]].forEach(function (p) {
        var g = p[0].gain;
        try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); } catch (e) { }
        g.setTargetAtTime(v * p[1], t, tc);
      });
    };

    // 配器层：各自的 bus（电平用于场景交叉淡变）+ 音色滤波 + 混响发送
    var L = {};
    function mkLayer(name, lpFreq, rev, dly, hpFreq) {
      var bus = ctx.createGain(); bus.gain.value = 0;
      var node = bus;
      if (hpFreq) { var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = hpFreq; node.connect(hp); node = hp; }
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lpFreq; lp.Q.value = 0.4;
      node.connect(lp);
      lp.connect(musicDry);
      if (rev) { var rs = ctx.createGain(); rs.gain.value = rev; lp.connect(rs); rs.connect(musicRev); }
      if (dly) { var ds = ctx.createGain(); ds.gain.value = dly; lp.connect(ds); ds.connect(musicDly); }
      L[name] = { bus: bus, target: 0, changed: -10 };
    }
    mkLayer('lead', 4200, 0.45, 0.28);
    mkLayer('keys', 2600, 0.4, 0);
    mkLayer('pad', 1300, 0.55, 0);
    mkLayer('bass', 420, 0.05, 0);
    mkLayer('kick', 900, 0.03, 0);
    mkLayer('shaker', 8000, 0.12, 0, 4500);
    mkLayer('rim', 3200, 0.25, 0);
    mkLayer('crackle', 5000, 0, 0, 800);

    function layerOn(name) {
      var l = L[name];
      return l.target > 0.001 || (now() - l.changed) < 2.5;
    }

    // ------------ 基础合成器（onended 时断开，便于回收） ------------
    function track(src, nodes) {
      E.live.add(src); E.started++;
      src.onended = function () {
        E.live.delete(src); E.ended++;
        for (var i = 0; i < nodes.length; i++) { try { nodes[i].disconnect(); } catch (e) { } }
      };
    }
    function envExp(g, t, a, peak, d) {
      peak = clampv(peak);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    }
    // 多分音叠加（钟/木琴/拨弦的共同骨架）：parts = [[ratio, gain, decay, type?]]
    function partials(f, t, vol, parts, out, attack, bendTo) {
      t = Math.max(t, ctx.currentTime);
      var end = t, nodes = [], srcs = [], longest = 0;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], o = ctx.createOscillator(), g = ctx.createGain();
        o.type = p[3] || 'sine';
        o.frequency.setValueAtTime(f * p[0], t);
        if (bendTo) o.frequency.exponentialRampToValueAtTime(bendTo * p[0], t + p[2] * 0.8);
        envExp(g, t, attack || 0.004, vol * p[1], p[2]);
        o.connect(g); g.connect(out);
        o.start(t); o.stop(t + (attack || 0.004) + p[2] + 0.03);
        if (t + p[2] > end) { end = t + p[2]; longest = i; }
        nodes.push(o, g); srcs.push(o);
      }
      // 所有节点在最后结束的那个振荡器 onended 时统一断开
      for (var j = 0; j < srcs.length; j++) track(srcs[j], j === longest ? nodes : []);
      return end;
    }
    function soft(f, t, type, vol, a, d, out, bendTo) {
      t = Math.max(t, ctx.currentTime);
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (bendTo) o.frequency.exponentialRampToValueAtTime(bendTo, t + a + d);
      envExp(g, t, a, vol, d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.03);
      track(o, [o, g]);
    }
    function noiseHit(t, dur, vol, ftype, freq, q, out, freqTo, attack) {
      t = Math.max(t, ctx.currentTime);
      var s = ctx.createBufferSource(); s.buffer = noiseBuf;
      var f = ctx.createBiquadFilter(); f.type = ftype; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
      if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
      var g = ctx.createGain(); envExp(g, t, attack || 0.004, vol, dur);
      s.connect(f); f.connect(g); g.connect(out);
      var off = Math.random() * 0.5;
      s.start(t, off); s.stop(t + (attack || 0.004) + dur + 0.03);
      track(s, [s, f, g]);
    }
    function bell(f, t, vol, decay, out) {        // 铜铃 / 钟琴
      return partials(f, t, vol, [[1, 1, decay], [2.76, 0.22, decay * 0.35], [5.4, 0.07, decay * 0.15], [0.5, 0.12, decay * 0.6]], out, 0.003);
    }
    function marimba(f, t, vol, out) {           // 马林巴 / 木琴
      return partials(f, t, vol, [[1, 1, 0.38], [4, 0.14, 0.05], [0.5, 0.18, 0.2]], out, 0.003);
    }
    function wood(f, t, vol, out) {              // 木鱼
      return partials(f, t, vol, [[1, 1, 0.09], [1.58, 0.35, 0.05]], out, 0.002, f * 0.88);
    }
    function pluck(f, t, vol, dur, out) {        // 扬琴/古筝感拨弦
      return partials(f, t, vol, [[1, 1, dur, 'triangle'], [2, 0.32, dur * 0.35], [3, 0.12, 0.09], [4.02, 0.05, 0.04]], out, 0.003);
    }
    function epiano(f, t, vol, dur, out) {       // 柔和电钢（FM）
      t = Math.max(t, ctx.currentTime);
      var c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
      c.type = 'sine'; m.type = 'sine';
      c.frequency.setValueAtTime(f, t); m.frequency.setValueAtTime(f, t);
      mg.gain.setValueAtTime(f * 0.8, t); mg.gain.exponentialRampToValueAtTime(f * 0.04, t + 0.35);
      m.connect(mg); mg.connect(c.frequency);
      envExp(g, t, 0.006, vol, dur);
      c.connect(g); g.connect(out);
      c.start(t); m.start(t); c.stop(t + dur + 0.04); m.stop(t + dur + 0.04);
      track(c, [c, m, mg, g]); track(m, []);
    }
    function pad(f, t, dur, vol, out) {
      t = Math.max(t, ctx.currentTime);
      var g = ctx.createGain(), att = Math.min(0.45, dur * 0.3), rel = 0.7;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + att);
      g.gain.setValueAtTime(vol, t + dur);
      g.gain.linearRampToValueAtTime(0, t + dur + rel);
      g.connect(out);
      var srcs = [];
      [-7, 7].forEach(function (cents) {
        var o = ctx.createOscillator(); o.type = 'triangle';
        o.frequency.setValueAtTime(f, t); o.detune.setValueAtTime(cents, t);
        o.connect(g); o.start(t); o.stop(t + dur + rel + 0.05); srcs.push(o);
      });
      track(srcs[0], [srcs[0], srcs[1], g]); track(srcs[1], []);
    }
    function bass(f, t, dur, vol, out) {
      partials(f, t, vol, [[1, 1, dur], [2, 0.18, dur * 0.4, 'triangle']], out, 0.012);
    }
    function kick(t, vol, out) { soft(115, t, 'sine', vol, 0.004, 0.28, out, 42); }
    function shaker(t, vol, out) { noiseHit(t, 0.05, vol, 'bandpass', 7500, 0.8, out, null, 0.008); }
    function rim(t, vol, out) {
      noiseHit(t, 0.09, vol, 'bandpass', 1700, 1.1, out);
      soft(310, t, 'triangle', vol * 0.35, 0.002, 0.04, out, 240);
    }

    // 黑胶底噪（lo-fi 氛围，循环 buffer，CPU 很低）
    var crackleSrc = null, crackleBuf = null;
    function makeCrackle() {
      var len = Math.floor(ctx.sampleRate * 2.7), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0), lp = 0;
      for (var i = 0; i < len; i++) {
        lp += 0.2 * ((Math.random() * 2 - 1) - lp);
        var v = lp * 0.02;
        if (Math.random() < 0.00035) v += (Math.random() * 2 - 1) * 0.35;
        d[i] = v;
      }
      return b;
    }
    E.startCrackle = function (t) {
      if (crackleSrc) return;
      if (!crackleBuf) crackleBuf = makeCrackle();
      var s = ctx.createBufferSource(); s.buffer = crackleBuf; s.loop = true;
      s.connect(L.crackle.bus); s.start(t || now());
      crackleSrc = s; E.live.add(s); E.started++;
      s.onended = function () { E.live.delete(s); E.ended++; try { s.disconnect(); } catch (e) { } };
    };
    E.stopCrackle = function (t) {
      if (!crackleSrc) return;
      try { crackleSrc.stop(t || now()); } catch (e) { }
      crackleSrc = null;
    };

    // ------------ 音乐：场景与步进 ------------
    var params = SCENES.title, pending = null, phrase = {}, cycle = 0;
    E.setScene = function (name, immediate) {
      var p = SCENES[name]; if (!p) return;
      var t = now();
      LAYER_NAMES.forEach(function (n) {
        var l = L[n], v = p.layers[n] || 0;
        if (immediate) { l.bus.gain.cancelScheduledValues(t); l.bus.gain.setValueAtTime(v, t); }
        else { try { l.bus.gain.cancelScheduledValues(t); l.bus.gain.setValueAtTime(l.bus.gain.value, t); } catch (e) { } l.bus.gain.setTargetAtTime(v, t, 0.5); }
        l.target = v; l.changed = t;
      });
      if (immediate) { params = p; pending = null; } else pending = p;
    };
    E.stepDur = function () { return 60 / params.bpm / 2; };
    E.reset = function () { phrase = {}; cycle = 0; };

    function rnd(a) { return Math.random() < a; }
    function genPhrase(bar) {
      var k = Math.floor(bar / 2) % 4, src;
      phrase = {};
      if (k === 0 || k === 2) src = CALLS[Math.floor(Math.random() * CALLS.length)];
      else src = ANSWERS[k === 3 ? (Math.random() < 0.5 ? 0 : 2) : Math.floor(Math.random() * ANSWERS.length)];
      var dens = params.density;
      // 偶尔整句留白，让旋律“呼吸”（但每轮开头与结尾句保留）
      if (k !== 0 && k !== 3 && rnd((1 - dens) * 0.45)) return;
      for (var i = 0; i < src.length; i++) {
        var ev = src[i], deg = ev[1], len = ev[2];
        var last = i === src.length - 1;
        if (!last && i > 0 && rnd((1 - dens) * 0.35)) continue;
        if (!last && rnd(0.12)) deg = Math.max(0, Math.min(PENTA.length - 1, deg + (rnd(0.5) ? 1 : -1)));
        phrase[ev[0]] = { m: PENTA[deg], len: len, grace: !last && len >= 2 && rnd(0.16) ? PENTA[Math.min(PENTA.length - 1, deg + 1)] : 0 };
      }
    }

    E.scheduleStep = function (n, tBase) {
      var s = n % 8, bar = Math.floor(n / 8);
      if (s === 0 && pending) { params = pending; pending = null; }
      var sd = E.stepDur();
      var t = tBase + (s % 2 ? params.swing * sd : 0);
      var prog = PROGS[params.prog], ch = prog[bar % prog.length];
      var barDur = sd * 8;

      if (s === 0) {
        if (bar % 2 === 0) genPhrase(bar);
        if (bar % 8 === 0) cycle++;
        if (layerOn('pad')) {
          var vc = voicing(ch[0], ch[1]);
          for (var i = 0; i < vc.length; i++) pad(mtof(vc[i]), t, barDur * 0.98, 0.07, L.pad.bus);
        }
      }
      // 旋律
      if (layerOn('lead')) {
        var ev = phrase[(bar % 2) * 8 + s];
        if (ev) {
          var f = mtof(ev.m), len = ev.len * sd;
          if (ev.grace) pluck(mtof(ev.grace), t - 0.055, 0.14, 0.2, L.lead.bus);
          if (params.lead === 'bell') {
            epiano(f, t, 0.28, Math.max(0.9, len * 2.2), L.lead.bus);
          } else {
            pluck(f, t, 0.36, Math.max(0.45, Math.min(1.4, len * 1.6)), L.lead.bus);
            // 长音加一次轻轻的扬琴式轮音
            if (ev.len >= 3 && rnd(0.5)) pluck(f, t + sd, 0.12, 0.5, L.lead.bus);
          }
        }
      }
      // 电钢和弦（反拍轻点）
      if (layerOn('keys') && (s === 3 || s === 6 || (s === 0 && params.bpm < 80))) {
        var kv = voicing(ch[0], ch[1]);
        var kvol = s === 0 ? 0.075 : 0.06;
        for (var j = 1; j < kv.length; j++) epiano(mtof(kv[j] + 12), t, kvol, s === 0 ? barDur * 0.7 : sd * 2.2, L.keys.bus);
      }
      // 低音
      if (layerOn('bass')) {
        var bn = bassNote(ch[0]);
        if (s === 0) bass(mtof(bn), t, sd * 3.2, 0.42, L.bass.bus);
        else if (s === 4) bass(mtof(bn + 7), t, sd * 2.2, 0.3, L.bass.bus);
        else if (s === 7 && params.bpm >= 90 && rnd(0.5)) bass(mtof(bn + 12), t, sd * 0.9, 0.2, L.bass.bus);
      }
      // 鼓（很轻）
      if (layerOn('kick') && (s === 0 || (s === 5 && rnd(0.7)) || (s === 4 && params.bpm >= 90 && rnd(0.3)))) kick(t, s === 0 ? 0.55 : 0.38, L.kick.bus);
      if (layerOn('rim') && (s === 2 || s === 6)) rim(t, 0.16, L.rim.bus);
      if (layerOn('shaker')) shaker(t, (s % 2 ? 0.07 : 0.045) * (0.8 + Math.random() * 0.4), L.shaker.bus);
    };

    // ------------ 音效 ------------
    var S = sfxIn;
    var SFX = {
      coin: function (t) { bell(mtof(84), t, 0.5, 0.9, S); bell(mtof(91), t + 0.075, 0.42, 1.1, S); },   // C6 → G6 叮铃
      ding: function (t) { bell(mtof(81), t, 0.55, 1.3, S); soft(mtof(69), t, 'sine', 0.12, 0.01, 0.8, S); },
      order: function (t) { marimba(mtof(74), t, 0.6, S); marimba(mtof(81), t + 0.085, 0.55, S); },
      angry: function (t) {
        soft(150, t, 'triangle', 0.5, 0.05, 0.5, S, 118);
        soft(151.5, t, 'triangle', 0.35, 0.06, 0.48, S, 119);
        soft(75, t, 'sine', 0.35, 0.05, 0.45, S, 60);
      },
      perfect: function (t) {
        [79, 81, 83, 86, 88, 91].forEach(function (m, i) { bell(mtof(m), t + i * 0.07, 0.34, 0.9 + i * 0.1, S); });
        [67, 71, 74].forEach(function (m) { soft(mtof(m), t, 'sine', 0.08, 0.15, 1.2, S); });
      },
      done: function (t) { marimba(mtof(81), t, 0.5, S); soft(mtof(69), t, 'sine', 0.15, 0.008, 0.45, S); },
      phone: function (t) {
        for (var r = 0; r < 2; r++) {
          var tt = t + r * 0.32;
          bell(mtof(86), tt, 0.28, 0.35, S); bell(mtof(90), tt + 0.07, 0.25, 0.35, S);
          bell(mtof(86), tt + 0.14, 0.22, 0.45, S);
        }
      },
      tap: function (t) { soft(520, t, 'sine', 0.28, 0.003, 0.05, S, 360); },
      close: function (t) {
        [79, 76, 74, 72].forEach(function (m, i) { bell(mtof(m), t + i * 0.2, 0.36, 1.2, S); });
        [48, 55, 64].forEach(function (m) { soft(mtof(m), t + 0.6, 'sine', 0.1, 0.3, 1.4, S); });
      },
      clean: function (t) {
        noiseHit(t, 0.28, 0.22, 'bandpass', 1100, 1.2, S, 3400, 0.08);
        bell(mtof(93), t + 0.26, 0.12, 0.5, S);
      },
      catch: function (t) {
        wood(880, t, 0.5, S); wood(1175, t + 0.1, 0.5, S);
        marimba(mtof(67), t + 0.22, 0.45, S);
      },
      cash: function (t) {
        [72, 76, 79].forEach(function (m, i) { marimba(mtof(m), t + i * 0.07, 0.45, S); });
        bell(mtof(84), t + 0.21, 0.38, 1.1, S);
      },
      fail: function (t) {
        soft(mtof(67), t, 'triangle', 0.32, 0.01, 0.28, S);
        soft(mtof(63), t + 0.2, 'triangle', 0.3, 0.01, 0.55, S, mtof(62));
        soft(mtof(51), t + 0.2, 'sine', 0.16, 0.02, 0.5, S);
      },
      // 小游戏用
      chop: function (t) { soft(150, t, 'sine', 0.4, 0.002, 0.08, S, 75); noiseHit(t, 0.045, 0.16, 'bandpass', 1800, 0.9, S); },
      tick: function (t) { soft(900, t, 'sine', 0.14, 0.002, 0.035, S, 800); },
      good: function (t) { marimba(mtof(79), t, 0.45, S); marimba(mtof(86), t + 0.07, 0.4, S); },
      pop: function (t) { soft(380, t, 'sine', 0.3, 0.004, 0.08, S, 760); },
      whoosh: function (t) { noiseHit(t, 0.2, 0.2, 'bandpass', 700, 0.9, S, 2600, 0.06); },
      sizzle: function (t) { noiseHit(t, 0.14, 0.05, 'highpass', 3500, 0.5, S, null, 0.02); },
      stamp: function (t) { soft(110, t, 'sine', 0.55, 0.003, 0.2, S, 55); noiseHit(t, 0.07, 0.16, 'lowpass', 700, 0.7, S); },
      blip: function (t) { soft(660, t, 'sine', 0.2, 0.003, 0.06, S, 560); }
    };
    SFX.bad = SFX.fail;
    E.hasSfx = function (n) { return Object.prototype.hasOwnProperty.call(SFX, n); };
    E.playSfx = function (n, t) { SFX[n](t == null ? now() + 0.005 : t); };
    return E;
  }

  // ---------------- 运行时（实时 context + lookahead 调度） ----------------
  var sfxEnabled = true, musicEnabled = true;
  try {
    var st = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (st) { if (typeof st.sfx === 'boolean') sfxEnabled = st.sfx; if (typeof st.music === 'boolean') musicEnabled = st.music; }
  } catch (e) { }
  function persist() { try { localStorage.setItem(STORE_KEY, JSON.stringify({ sfx: sfxEnabled, music: musicEnabled })); } catch (e) { } }

  var ctx = null, eng = null, timer = null, playing = false, sceneName = null, ducked = false;
  var hidden = typeof document !== 'undefined' && document.hidden;
  var stepN = 0, nextBase = 0, stopTimer = null, lastSfx = {};

  function running() { return ctx && ctx.state === 'running'; }
  function musicTarget() {
    if (!musicEnabled || !sceneName) return 0;
    return SCENES[sceneName].level * (ducked ? DUCK_FACTOR : 1);
  }
  function tick() {
    if (!running() || hidden) return;
    var t = ctx.currentTime;
    if (nextBase < t - 0.2) nextBase = t + 0.05;   // 落后太多（卡顿）时跳过，避免一次性爆发
    var guard = 0;
    while (nextBase < t + 0.1 && guard++ < 16) {
      try { eng.scheduleStep(stepN, nextBase); } catch (e) { }
      nextBase += eng.stepDur(); stepN++;
    }
  }
  function startTimer() { if (!timer) timer = setInterval(tick, 25); }
  function stopTimerFn() { if (timer) { clearInterval(timer); timer = null; } }

  function startMusic() {
    if (!eng || !musicEnabled || !sceneName) return;
    if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
    if (!playing) {
      playing = true;
      eng.reset(); stepN = 0;
      nextBase = ctx.currentTime + 0.12;
      eng.startCrackle(ctx.currentTime);
    }
    eng.setMusicLevel(musicTarget(), 0.5);
    if (!hidden) startTimer();
  }
  function stopMusic() {
    if (!eng) return;
    eng.setMusicLevel(0, 0.2);
    if (stopTimer) clearTimeout(stopTimer);
    stopTimer = setTimeout(function () {
      stopTimer = null;
      if (musicEnabled && sceneName) return;
      stopTimerFn(); playing = false;
      try { eng.stopCrackle(); } catch (e) { }
    }, 1000);
  }

  function unlock() {
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        eng = Engine(ctx);
        // iOS：在手势内播放 1 帧静音以解锁
        try { var b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) { }
        if (!sceneName) sceneName = 'title';
        eng.setScene(sceneName, true);
        if (musicEnabled) startMusic();
      }
      if (ctx.state !== 'running' && !hidden && ctx.resume) { var r = ctx.resume(); if (r && r.catch) r.catch(function () { }); }
    } catch (e) { }
  }

  function sfx(name) {
    if (!sfxEnabled || !eng || !running() || hidden) return;
    if (typeof name !== 'string' || !eng.hasSfx(name)) return;
    var t = ctx.currentTime;
    if (lastSfx[name] && t - lastSfx[name] < 0.045) return;   // 同帧重复触发只响一次
    if (eng.active > 180) return;                              // 极端情况下限制并发
    lastSfx[name] = t;
    try { eng.playSfx(name); } catch (e) { }
  }

  function scene(name) {
    if (!SCENES[name]) return;
    var changed = name !== sceneName;
    sceneName = name;
    if (!eng) return;
    if (changed) eng.setScene(name, !playing);
    if (musicEnabled) startMusic();
  }

  function duck(on) {
    ducked = !!on;
    if (eng && playing) eng.setMusicLevel(musicTarget(), ducked ? 0.12 : 0.35);
  }

  function setSfx(on) { sfxEnabled = !!on; persist(); }
  function setMusic(on) {
    musicEnabled = !!on; persist();
    if (!eng) return;
    if (musicEnabled) startMusic(); else stopMusic();
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      hidden = document.hidden;
      if (!ctx) return;
      try {
        if (hidden) {
          stopTimerFn();
          if (ctx.suspend) { var p = ctx.suspend(); if (p && p.catch) p.catch(function () { }); }
        } else {
          var r = ctx.resume ? ctx.resume() : null;
          var go = function () { if (playing) { nextBase = ctx.currentTime + 0.1; startTimer(); } };
          if (r && r.then) r.then(go, go); else go();
        }
      } catch (e) { }
    });
  }

  // 离线渲染（测试用）：渲染 seconds 秒的某场景音乐，返回 Promise<AudioBuffer>
  function renderOffline(name, seconds, sfxList) {
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var sr = 44100, oc = new OAC(2, Math.floor(sr * seconds), sr);
    var e = Engine(oc);
    if (name && SCENES[name]) {
      e.setScene(name, true);
      e.setMusicLevel(SCENES[name].level, 0.01);
      e.startCrackle(0);
      var tb = 0.05, n = 0;
      while (tb < seconds) { e.scheduleStep(n, tb); tb += e.stepDur(); n++; }
    }
    (sfxList || []).forEach(function (x, i) { if (e.hasSfx(x)) e.playSfx(x, 0.1 + i * 1.2); });
    return oc.startRendering();
  }

  window.Sound = {
    unlock: unlock,
    sfx: sfx,
    setSfx: setSfx,
    setMusic: setMusic,
    sfxOn: function () { return sfxEnabled; },
    musicOn: function () { return musicEnabled; },
    scene: scene,
    duck: duck,
    // 调试用（非公开 API）
    _stats: function () { return { active: eng ? eng.active : 0, started: eng ? eng.started : 0, ended: eng ? eng.ended : 0, state: ctx ? ctx.state : 'none', scene: sceneName, playing: playing, ducked: ducked, timer: !!timer }; },
    _render: renderOffline
  };
})();

