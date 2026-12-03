// ===== 德州扑克的音效（全部现场合成，不带音频文件）=====
// 一个总音量 + 压限器，免得很多声音叠在一起爆音；噪声只生成一次，反复用。
(function (G) {
  'use strict';
  const S = { on: true, ctx: null, out: null, nb: null };

  S.ac = function () {
    if (!S.on) return null;
    try {
      if (!S.ctx) {
        const C = G.AudioContext || G.webkitAudioContext; if (!C) return null;
        const a = S.ctx = new C();
        const comp = a.createDynamicsCompressor();
        comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.18;
        const g = a.createGain(); g.gain.value = 0.85;
        g.connect(comp); comp.connect(a.destination); S.out = g;
        const len = a.sampleRate, b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        S.nb = b;
      }
      if (S.ctx.state === 'suspended') S.ctx.resume();
      return S.ctx;
    } catch (e) { return null; }
  };

  // 一段滤过的噪声：dur 秒，从 gain 衰减到没有
  function noise(dur, freq, q, gain, type, at, f2) {
    const a = S.ac(); if (!a) return; const t0 = a.currentTime + (at || 0);
    const n = a.createBufferSource(); n.buffer = S.nb; n.loop = true;
    const f = a.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t0); f.Q.value = q || 1;
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.008, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    n.connect(f); f.connect(g); g.connect(S.out);
    n.start(t0, Math.random() * 0.8); n.stop(t0 + dur + 0.03);
  }
  // 一个音：freq 赫兹，可以滑到 f2
  function tone(freq, dur, gain, at, type, f2, attack) {
    const a = S.ac(); if (!a) return; const t0 = a.currentTime + (at || 0);
    const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + (attack || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(S.out); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  // 像小铃铛的一个音：基音 + 两个泛音
  function bell(freq, dur, gain, at) {
    tone(freq, dur, gain, at); tone(freq * 2.01, dur * 0.6, gain * 0.32, at); tone(freq * 3.02, dur * 0.35, gain * 0.14, at);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);

  // 一枚筹码碰一下：两个不成倍数的短音 + 一点沙沙声
  function clack(at, vol) {
    const f = rnd(2300, 3100), v = vol == null ? 1 : vol;
    tone(f, 0.05, 0.055 * v, at, 'triangle'); tone(f * 1.52, 0.035, 0.035 * v, at, 'triangle');
    noise(0.028, 6200, 2.2, 0.16 * v, 'bandpass', at);
  }

  S.card = at => { noise(0.085, rnd(2600, 3600), 0.8, 0.42, 'bandpass', at, 1400); tone(150, 0.05, 0.04, (at || 0) + 0.06, 'sine', 90); };
  S.deal = S.card;
  S.flip = at => { noise(0.045, 4400, 1.1, 0.34, 'highpass', at); tone(1700, 0.03, 0.035, at, 'triangle', 1100); tone(170, 0.06, 0.05, (at || 0) + 0.02, 'sine', 110); };
  S.chip = (n, at) => { for (let i = 0; i < (n || 1); i++) clack((at || 0) + i * rnd(0.038, 0.055), 1 - i * 0.06); };
  // 一把筹码扫进底池
  S.collect = at => { for (let i = 0; i < 9; i++) clack((at || 0) + i * 0.028 + Math.random() * 0.012, 0.75); noise(0.26, 3000, 0.7, 0.1, 'bandpass', at, 5200); };
  S.knock = () => { tone(190, 0.09, 0.2, 0, 'sine', 110); noise(0.05, 500, 0.8, 0.2, 'lowpass', 0); tone(180, 0.09, 0.17, 0.12, 'sine', 105); noise(0.05, 500, 0.8, 0.16, 'lowpass', 0.12); };
  S.fold = () => { noise(0.24, 1300, 0.6, 0.26, 'lowpass', 0, 500); };
  S.turn = () => { bell(784, 0.55, 0.07); bell(1175, 0.7, 0.055, 0.11); };
  S.tick = urgent => { tone(urgent ? 1320 : 990, 0.045, 0.06, 0, 'square'); noise(0.02, 3000, 3, 0.06, 'bandpass'); };
  S.tap = () => { tone(1500, 0.03, 0.035, 0, 'triangle', 1100); };
  S.slide = () => { noise(0.015, 5200, 3, 0.07, 'bandpass'); };
  S.error = () => { tone(180, 0.16, 0.1, 0, 'sawtooth', 120); };
  // 全押：一声闷响 + 往上扫的风声 + 一大把筹码
  S.allin = () => { tone(96, 0.55, 0.3, 0, 'sine', 46); noise(0.4, 500, 0.9, 0.2, 'bandpass', 0, 4200); for (let i = 0; i < 10; i++) clack(0.1 + i * 0.035, 0.9); };
  // 摊牌前：往上一扫
  S.reveal = () => { noise(0.34, 700, 0.8, 0.16, 'bandpass', 0, 5000); bell(1568, 0.5, 0.03, 0.26); };
  S.win = () => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, 0.6, 0.06, i * 0.085)); S.chip(6, 0.22); };
  // 大牌赢了：更长的一串，加一层亮晶晶
  S.bigwin = () => {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => bell(f, 0.8, 0.065, i * 0.08));
    bell(2093, 1.3, 0.05, 0.52); tone(130.8, 0.9, 0.12, 0, 'sine'); tone(196, 0.9, 0.08, 0.02, 'sine');
    for (let i = 0; i < 10; i++) tone(rnd(3000, 6000), 0.12, 0.012, 0.5 + i * 0.07, 'sine');
    S.chip(9, 0.3);
  };
  S.lose = () => { tone(392, 0.32, 0.05); tone(311, 0.5, 0.05, 0.16); };
  // 小游戏答对/过关的两声
  S.good = () => { bell(880, 0.3, 0.05); bell(1318.5, 0.42, 0.05, 0.08); };

  G.PkSnd = S;
})(typeof window !== 'undefined' ? window : globalThis);
