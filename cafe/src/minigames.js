/* minigames.js — 《巷口茶餐厅》烹饪小游戏引擎（代理B）
 * 只暴露 window.Minigames。API 见 SPEC 第三节。
 */
(function () {
  'use strict';

  // ================= 工具 =================
  const ABORT = { abort: true };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  const TAU = Math.PI * 2;
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function rm() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function anim(el, frames, o) {
    try {
      if (!el || !el.animate) return null;
      if (rm()) o = Object.assign({}, o, { duration: 1 });
      return el.animate(frames, o);
    } catch (e) { return null; }
  }
  function primary(e) { return !(e.pointerType === 'mouse' && e.button !== 0); }
  // 只接受键盘激活产生的 click（指针已由 pointerdown 处理）
  let lastPtrDown = 0;
  function markPtr() { lastPtrDown = Date.now(); }
  function isKeyClick(e) {
    if (e.pointerType) return false;
    return Date.now() - lastPtrDown > 700;
  }
  function capture(el, e) { try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } }
  function safeColor(c, d) {
    return (typeof c === 'string' && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i.test(c.trim())) ? c.trim() : d;
  }

  // ================= 作用域：统一清理监听器/定时器/rAF =================
  // paused：外部（游戏暂停）冻结所有小游戏的逐帧逻辑与计时条
  let paused = false;
  function Scope() { this.fns = []; this.dead = false; }
  Scope.prototype.add = function (fn) {
    if (this.dead) { try { fn(); } catch (e) { /* ignore */ } return; }
    this.fns.push(fn);
  };
  Scope.prototype.on = function (el, type, fn, opt) {
    if (this.dead || !el) return;
    el.addEventListener(type, fn, opt);
    this.add(() => el.removeEventListener(type, fn, opt));
  };
  Scope.prototype.timeout = function (fn, ms) {
    if (this.dead) return;
    const id = setTimeout(() => { if (!this.dead) fn(); }, ms);
    this.add(() => clearTimeout(id));
  };
  Scope.prototype.wait = function (ms) { return new Promise((r) => this.timeout(r, ms)); };
  Scope.prototype.raf = function (fn) {
    if (this.dead) return () => {};
    let id = 0, last = 0, stopped = false;
    const tick = (t) => {
      if (stopped || this.dead) return;
      const dt = (last && !paused) ? Math.min(0.1, Math.max(0, (t - last) / 1000)) : 0;
      last = t;
      if (paused) { id = requestAnimationFrame(tick); return; }
      try { fn(dt); } catch (e) { console.error('[Minigames]', e); stopped = true; return; }
      if (!stopped && !this.dead) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    const stop = () => { stopped = true; cancelAnimationFrame(id); };
    this.add(stop);
    return stop;
  };
  Scope.prototype.destroy = function () {
    if (this.dead) return;
    this.dead = true;
    const f = this.fns; this.fns = [];
    for (let i = f.length - 1; i >= 0; i--) { try { f[i](); } catch (e) { /* ignore */ } }
  };

  // ================= 音效（WebAudio 合成，惰性创建） =================
  let soundOn = true, AC = null, noiseBuf = null;
  function actx() {
    if (!soundOn) return null;
    try {
      if (!AC) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        AC = new C();
      }
      if (AC.state === 'suspended' && AC.resume) { const r = AC.resume(); if (r && r.catch) r.catch(() => {}); }
      return AC;
    } catch (e) { return null; }
  }
  function tone(f, dur, o) {
    o = o || {};
    const a = actx(); if (!a) return;
    try {
      const t = a.currentTime + (o.delay || 0);
      const osc = a.createOscillator(), g = a.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(f, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
      const v = o.vol || 0.12;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(a.destination);
      osc.start(t); osc.stop(t + dur + 0.03);
    } catch (e) { /* ignore */ }
  }
  function noise(dur, o) {
    o = o || {};
    const a = actx(); if (!a) return;
    try {
      if (!noiseBuf) {
        noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.5), a.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const t = a.currentTime + (o.delay || 0);
      const s = a.createBufferSource(); s.buffer = noiseBuf;
      const f = a.createBiquadFilter(); f.type = o.filter || 'bandpass'; f.frequency.value = o.freq || 1500; f.Q.value = o.q || 1;
      const g = a.createGain(); g.gain.setValueAtTime(o.vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(a.destination);
      s.start(t); s.stop(t + dur + 0.03);
    } catch (e) { /* ignore */ }
  }
  const SFX = {
    chop() { noise(0.06, { freq: 2400, q: 0.7, vol: 0.28 }); tone(150, 0.07, { type: 'triangle', vol: 0.2, to: 70 }); },
    tick() { tone(900, 0.035, { type: 'sine', vol: 0.05 }); },
    good() { tone(660, 0.09, { type: 'triangle', vol: 0.12 }); tone(990, 0.13, { type: 'triangle', vol: 0.1, delay: 0.07 }); },
    perfect() { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.28, { type: 'triangle', vol: 0.09, delay: i * 0.055 })); },
    bad() { tone(190, 0.25, { type: 'triangle', vol: 0.12, to: 110 }); },
    pop() { tone(520, 0.08, { vol: 0.14, to: 980 }); },
    whoosh() { noise(0.16, { filter: 'highpass', freq: 1800, vol: 0.12 }); },
    sizzle() { noise(0.14, { filter: 'highpass', freq: 4200, vol: 0.05 }); },
    stamp() { tone(95, 0.18, { vol: 0.3, to: 50 }); noise(0.08, { freq: 700, vol: 0.14 }); },
    blip() { tone(760, 0.05, { vol: 0.06 }); },
    ding() { tone(1568, 0.35, { type: 'sine', vol: 0.12 }); tone(2093, 0.4, { type: 'sine', vol: 0.06, delay: 0.02 }); }
  };
  // 优先使用全局 Sound（audio.js，柔和音色）；不存在时回退到上面的内置合成
  const SOUND_MAP = { chop: 'chop', tick: 'tick', good: 'good', perfect: 'perfect', bad: 'fail', pop: 'pop', whoosh: 'whoosh', sizzle: 'sizzle', stamp: 'stamp', blip: 'tap', ding: 'ding' };
  function sfx(n) {
    if (!soundOn) return;
    const S = window.Sound;
    if (S && typeof S.sfx === 'function') { try { S.sfx(SOUND_MAP[n] || n); } catch (e) { /* ignore */ } return; }
    const f = SFX[n]; if (f) { try { f(); } catch (e) { /* ignore */ } }
  }

  // ================= 参数与难度 =================
  const DEF = {
    chop: { taps: 12, time: 5, item: '🥕' },
    timing: { rounds: 1, speed: 1, zone: 0.2, perfect: 0.06 },
    stir: { turns: 4, time: 6, item: '🥢' },
    sequence: { items: ['🍞', '🥬', '🍞'], decoys: [], time: 8 },
    shake: { count: 10, time: 4, item: '🍸' },
    pour: { target: 0.7, tolerance: 0.08, speed: 0.35, color: '#8B5A2B' },
    simmer: { duration: 5, zone: 0.25, drift: 1 },
    swipe: { pattern: ['up', 'down', 'left', 'right'], time: 6 },
    pick: { target: '🦐', need: 3, decoys: ['🐚', '🪨'], time: 6, speed: 1 },
    bake: { duration: 4, window: 0.12, item: '🥧' }
  };
  const NAMES = { chop: '切', timing: '火候', stir: '翻炒', sequence: '组装', shake: '摇', pour: '倒', simmer: '控火', swipe: '拉/抛', pick: '挑', bake: '焗/蒸' };
  const DIRS = { up: 'up', down: 'down', left: 'left', right: 'right', u: 'up', d: 'down', l: 'left', r: 'right' };
  const ARROW = { up: '↑', down: '↓', left: '←', right: '→' };

  function typeOf(step) { return (step && DEF[step.type]) ? step.type : 'chop'; }
  function params(step, type) {
    step = step || {};
    const d = DEF[type], p = {};
    Object.keys(d).forEach((k) => {
      const dv = d[k], v = step[k];
      if (typeof dv === 'number') p[k] = (v !== '' && v != null && isFinite(Number(v))) ? Number(v) : dv;
      else if (Array.isArray(dv)) p[k] = Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x) : dv.slice();
      else p[k] = (typeof v === 'string' && v) ? v : dv;
    });
    if (typeof step.item === 'string' && step.item) p.item = step.item;
    if (type === 'sequence' && !p.items.length) p.items = DEF.sequence.items.slice();
    if (type === 'swipe') {
      p.pattern = p.pattern.map((x) => DIRS[String(x).toLowerCase()]).filter(Boolean);
      if (!p.pattern.length) p.pattern = DEF.swipe.pattern.slice();
    }
    if (type === 'pour') p.color = safeColor(step.color, DEF.pour.color);
    if (type === 'simmer') p.color = safeColor(step.color, '#D9A15B');
    return p;
  }
  // ================= 可达性保底（引擎侧，不改数据） =================
  // 所有类型在应用 ease 之后，再按人类操作极限做保底：保证理论上能拿满分/完美。
  const LIM = {
    chopRate: 6,        // 连点：≤6 次/秒（>8 次/秒人类不可能）
    stirRate: 2.2,      // 画圈：≤2.2 圈/秒
    shakeRate: 5,       // 摇：≤5 次/秒
    swipeSec: 0.45,     // 每个滑动至少 0.45 秒
    seqSec: 0.6,        // 组装：每次点选至少 0.6 秒（找+点）
    react: 0.5,         // 起手反应时间
    dwell: 0.07,        // timing：指针在完美区内至少停留 70ms
    pourWin: 0.045,     // pour：「完美」松手时间窗 ≥ ±45ms
    bakeWin: 0.1,       // bake：满分时间窗 ≥ ±100ms
    simMargin: 1.25,    // simmer：升/降温速度 ≥ 目标区最大漂移速度 ×1.25
    simGrace: 0.3,      // simmer：开局反应宽限（秒），不计入分母
    pickVis: 1.0,       // pick：必需目标至少完整可点 1 秒
    pickItem: 64        // pick：食材宽度（px，与 CSS 一致）
  };
  // simmer 目标区中心：0.5 + 0.22 sin(0.9·d·t) + 0.07 sin(2.3·d·t) → 最大速度 0.359·d
  const SIM_CV = 0.22 * 0.9 + 0.07 * 2.3;

  // 返回某类型在给定 ease 下的「实际生效」参数（各小游戏与测试脚本共用）
  function effective(step, ease) {
    step = step || {};
    const type = typeOf(step), p = params(step, type);
    ease = clamp(num(ease, 0), 0, 0.3);
    const T = (s) => s * (1 + ease), Z = (z) => z * (1 + ease * 1.5);
    const N = (n) => Math.max(1, Math.round(n * (1 - ease * 0.6)));
    const e = { type };
    switch (type) {
      case 'chop':
        e.need = N(clamp(Math.round(p.taps), 1, 60));
        e.time = Math.max(T(clamp(p.time, 1, 60)), e.need / LIM.chopRate + LIM.react);
        break;
      case 'timing': {
        e.rounds = clamp(Math.round(p.rounds), 1, 8);
        let v = clamp(p.speed, 0.2, 4) * (1 - ease * 0.5) * 0.85; // 指针速度（条宽/秒）
        let zone = clamp(Z(clamp(p.zone, 0.04, 0.8)), 0.04, 0.85);
        let perfect = clamp(Z(clamp(p.perfect, 0.01, 0.5)), 0.01, zone);
        const k = LIM.dwell * v / perfect;
        if (k > 1) { const s = Math.sqrt(k); perfect *= s; v /= s; } // 一半靠放宽完美区，一半靠减速
        zone = clamp(Math.max(zone, perfect * 1.5), 0.04, 0.85);
        e.perfect = Math.min(perfect, zone); e.zone = zone; e.vel = v;
        e.roundTime = T(4.5);
        break;
      }
      case 'stir':
        e.need = N(clamp(Math.round(p.turns), 1, 30));
        e.time = Math.max(T(clamp(p.time, 1, 60)), e.need / LIM.stirRate + LIM.react);
        // 键盘按住自动画圈的速度：至少能在 75% 时限内完成
        e.keyRate = Math.max(1 / 1.1, e.need / (e.time * 0.75));
        break;
      case 'sequence': {
        const n = Math.min(10, p.items.length);
        e.items = n;
        e.time = Math.max(T(clamp(p.time, 2, 60)), n * LIM.seqSec + LIM.react);
        break;
      }
      case 'shake':
        e.need = N(clamp(Math.round(p.count), 1, 60));
        e.time = Math.max(T(clamp(p.time, 1, 60)), e.need / LIM.shakeRate + LIM.react);
        break;
      case 'pour':
        e.target = clamp(p.target, 0.1, 0.95);
        e.speed = clamp(p.speed, 0.05, 2) * (1 - ease * 0.3);
        // 完美（≥0.9）需偏差 ≤ tol/3 → 松手时间窗 ±(tol/3)/speed ≥ pourWin
        e.tol = clamp(Math.max(Z(clamp(p.tolerance, 0.01, 0.4)), 3 * LIM.pourWin * e.speed), 0.01, 0.5);
        e.time = Math.max(T(7), e.target / e.speed + 2.5);
        break;
      case 'simmer': {
        e.duration = clamp(p.duration, 1, 60);
        e.zone = clamp(Z(clamp(p.zone, 0.05, 0.8)), 0.05, 0.85);
        e.drift = clamp(p.drift, 0, 2.5) * (1 - ease);
        const need = SIM_CV * e.drift * LIM.simMargin;
        e.up = Math.max(0.62, need); e.down = Math.max(0.48, need);
        e.grace = Math.min(LIM.simGrace, e.duration * 0.2);
        break;
      }
      case 'swipe': {
        const n = Math.min(16, p.pattern.length);
        e.moves = n;
        e.time = Math.max(T(clamp(p.time, 1, 60)), n * LIM.swipeSec + LIM.react);
        break;
      }
      case 'pick':
        e.need = N(clamp(Math.round(p.need), 1, 20));
        e.time = T(clamp(p.time, 1, 60));
        // 速度上限 2：保证每个食材完整可见 ≥ 1.2 秒
        e.speed = clamp(p.speed, 0.2, 2) * (1 - ease * 0.4);
        break;
      case 'bake':
        e.duration = T(clamp(p.duration, 1, 30));
        // 满分区 ±win/2（进度）→ 时间窗 ±win/2·D ≥ bakeWin
        e.window = clamp(Math.max(Z(clamp(p.window, 0.02, 0.4)), 2 * LIM.bakeWin / e.duration), 0.02, 0.45);
        break;
    }
    return e;
  }

  // pick 出场序列：预先生成（目标与干扰项交错、随机但保证数量）
  // 食材在 t 时刻的位置 x = 4 + w·(1 − (t − s)/travel)，s 为它从右侧进场的时刻。
  // 返回 { time（可能被延长）, travel, slots:[{s, target, useful}], useful（完整可点≥1s 的格数）, targets }
  function pickPlan(need, time, speed, w, rnd) {
    rnd = rnd || Math.random;
    w = Math.max(200, num(w, 300));
    const travel = 3.0 / speed, gapS = 0.86 / speed;
    const a0 = travel * (4 + LIM.pickItem) / w;  // 进场后多久完整可见
    const a1 = travel * (1 + 4 / w);             // 进场后多久左缘出屏
    const R = need + 1;                            // 至少 need+1 个目标（留一个容错）
    const visOf = (sl, T) => Math.min(sl.s + a1, T) - Math.max(sl.s + a0, 0);
    const gen = (upTo, jit) => {                   // 间距 gapS×[0.9, 0.9+jit]（≥0.9 保证不重叠）
      const out = [];
      let s = -0.55 * travel;                      // 开局第一个在 45% 宽度处
      while (s <= upTo) { out.push({ s, target: false, useful: false }); s += gapS * (0.9 + rnd() * jit); }
      return out;
    };
    const wantK = Math.ceil(R / 0.75);             // 目标占比 ≤75%，保证有干扰项
    let T = time, slots = [], useful = [];
    // 先用正常随机间距；不够就收紧间距重排；仍不够才逐步延长时限（只在极端参数下发生）
    for (let it = 0; it < 400; it++) {
      for (const jit of [0.4, 0.1]) {
        slots = gen(T + 0.5, jit);
        useful = slots.filter((sl) => sl.s <= T && visOf(sl, T) >= LIM.pickVis);
        if (useful.length >= wantK) break;
      }
      if (useful.length >= wantK) break;
      T += 0.25;
    }
    const K = useful.length;
    const nT = clamp(Math.max(R, Math.round(K * 0.45)), Math.min(R, K), K);
    const flags = [];
    for (let i = 0; i < K; i++) flags.push(i < nT);
    for (let i = K - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = flags[i]; flags[i] = flags[j]; flags[j] = t; }
    // 打散：连续 ≥3 个干扰项时，与某个相邻成对的目标交换
    for (let guard = 0; guard < 60; guard++) {
      let run = -1;
      for (let i = 0; i + 2 < K; i++) if (!flags[i] && !flags[i + 1] && !flags[i + 2]) { run = i + 1; break; }
      if (run < 0) break;
      let pair = -1;
      for (let i = 0; i + 1 < K; i++) if (flags[i] && flags[i + 1]) { pair = rnd() < 0.5 ? i : i + 1; break; }
      if (pair < 0) break;
      flags[run] = true; flags[pair] = false;
    }
    useful.forEach((sl, i) => { sl.useful = true; sl.target = flags[i]; });
    // 其余（开局露头太短 / 收尾来不及的）随机
    slots.forEach((sl) => { if (!sl.useful) sl.target = rnd() < 0.4; });
    return { time: T, travel, gapS, a0, a1, slots, useful: K, targets: nT };
  }

  function isSteam(step) { return /蒸|笼/.test((step && step.label) || '') || step.variant === 'steam'; }
  function swipeItem(step) {
    const l = (step && step.label) || '';
    if (/面/.test(l)) return '🍜';
    if (/锅|镬|炒/.test(l)) return '🍳';
    return '🫓';
  }
  // 操作提示（ease 可选；给 describe 时用原始参数）
  function hintFor(type, p, step) {
    switch (type) {
      case 'chop': return `快速连点砧板 ${p.taps} 下`;
      case 'timing': return p.rounds > 1 ? `指针到绿区时点击 · ${p.rounds} 轮` : '指针到绿区时点击';
      case 'stir': return `在锅里画圈 ${p.turns} 圈`;
      case 'sequence': return `按顺序点选 ${p.items.join('')}`;
      case 'shake': return `上下快速滑动 ${p.count} 次`;
      case 'pour': return '按住倒入，到刻度线松手';
      case 'simmer': return '按住升温，保持在绿区';
      case 'swipe': return `按箭头滑动 ${p.pattern.map((d) => ARROW[d]).join('')}`;
      case 'pick': return `只夹 ${p.target} × ${p.need}`;
      case 'bake': return isSteam(step) ? '蒸熟时点「出笼」' : '金黄时点「出炉」';
      default: return '';
    }
  }
  function describe(step) {
    step = step || {};
    const type = typeOf(step), p = params(step, type);
    let name = NAMES[type];
    if (type === 'bake') name = isSteam(step) ? '蒸' : '焗';
    return `${name} · ${hintFor(type, p, step)}`;
  }
  function grade(score) {
    const s = num(score, 0);
    return s >= 0.9 ? 'S' : s >= 0.75 ? 'A' : s >= 0.55 ? 'B' : 'C';
  }
  // 每种步骤用哪一种手势（只用来画提示卡上的小图）
  const GESTURE = { chop: 'tap', timing: 'tap', sequence: 'tap', pick: 'tap', bake: 'tap', pour: 'hold', simmer: 'hold', swipe: 'swipe', shake: 'updown', stir: 'circle' };
  function verdictOf(s) {
    return s >= 0.9 ? ['perfect', '完美'] : s >= 0.7 ? ['good', '不错'] : s >= 0.4 ? ['ok', '一般'] : ['fail', '失败'];
  }

  // ================= 框架（顶栏/HUD/舞台/覆盖层） =================
  const active = new Set();

  function createFrame(container, meta) {
    const sc = new Scope();
    container.innerHTML = '';
    const root = h('div', 'mg-root');
    const top = h('div', 'mg-top');
    const title = h('div', 'mg-title');
    if (meta.icon) title.appendChild(h('span', 'mg-title-ico', meta.icon));
    title.appendChild(h('span', 'mg-title-txt display', meta.title || ''));
    const pips = h('div', 'mg-pips');
    const pipEls = [];
    if (meta.total > 1) for (let i = 0; i < meta.total; i++) { const pp = h('span', 'mg-pip'); pipEls.push(pp); pips.appendChild(pp); }
    const quit = h('button', 'btn btn-sm mg-quit', '放弃');
    quit.type = 'button';
    top.append(title, pips, quit);
    const bar = h('div', 'mg-bar'); const barFill = h('div', 'mg-bar-fill'); bar.appendChild(barFill);
    const hud = h('div', 'mg-hud'); const tip = h('div', 'mg-tip'); const cnt = h('div', 'mg-count num'); hud.append(tip, cnt);
    const wrap = h('div', 'mg-wrap'); const stage = h('div', 'mg-stage'); const ov = h('div', 'mg-ov'); const fx = h('div', 'mg-fx');
    wrap.append(stage, fx, ov);
    root.append(top, bar, hud, wrap);
    container.appendChild(root);

    let abortResolve;
    const frame = {
      root, stage, ov, fx, sc, cur: null, dead: false, aborted: false,
      abortP: new Promise((r) => { abortResolve = r; })
    };
    frame.abort = () => { if (frame.dead || frame.aborted) return; frame.aborted = true; abortResolve(ABORT); };
    sc.on(quit, 'click', () => frame.abort());

    frame.bar = (f, show) => {
      if (show != null) bar.classList.toggle('is-on', !!show);
      barFill.style.transform = `scaleX(${clamp(f, 0, 1)})`;
      barFill.classList.toggle('is-low', f < 0.25);
    };
    frame.setCount = (t) => { cnt.textContent = t == null ? '' : String(t); };
    frame.setTip = (t) => { tip.textContent = t || ''; };
    frame.setPip = (i, cls) => { const pp = pipEls[i]; if (pp) pp.className = 'mg-pip ' + (cls || ''); };

    frame.intro = (i, n, label, hint, type) => {
      ov.innerHTML = '';
      ov.className = 'mg-ov is-on mg-ov-intro';
      const card = h('div', 'mg-intro');
      if (n > 1) card.appendChild(h('div', 'mg-intro-step num', `第${i + 1}/${n}步`));
      // 一个会动的小手势：一眼看出这一步是点、按住、滑还是画圈
      const ges = GESTURE[type];
      if (ges) { const gb = h('div', 'mg-ges mg-ges-' + ges); gb.setAttribute('aria-hidden', 'true'); gb.appendChild(h('i')); gb.appendChild(h('b')); card.appendChild(gb); }
      card.appendChild(h('div', 'mg-intro-label display', label));
      card.appendChild(h('div', 'mg-intro-hint', hint));
      const t = h('div', 'mg-intro-timer'); t.appendChild(h('i')); card.appendChild(t);
      ov.appendChild(card);
      return sc.wait(800).then(() => { ov.className = 'mg-ov'; ov.innerHTML = ''; });
    };
    frame.verdict = (score, detail) => {
      const v = verdictOf(score);
      ov.innerHTML = '';
      ov.className = 'mg-ov is-on mg-ov-verdict mg-v-' + v[0];
      const card = h('div', 'mg-verdict');
      card.appendChild(h('div', 'mg-verdict-txt display', v[1] + (v[0] === 'fail' ? '…' : '！')));
      if (detail) card.appendChild(h('div', 'mg-verdict-detail', detail));
      ov.appendChild(card);
      if (v[0] === 'perfect') { shine(ov); sparkle(ov, 10); }
      sfx(v[0] === 'perfect' ? 'perfect' : v[0] === 'good' ? 'good' : v[0] === 'ok' ? 'blip' : 'bad');
    };
    frame.final = (score, icon) => {
      const g = grade(score);
      const txt = { S: '完美出品！', A: '手艺不错', B: '还过得去', C: '勉强能吃' }[g];
      ov.innerHTML = '';
      ov.className = 'mg-ov is-on mg-ov-final mg-g-' + g;
      const card = h('div', 'mg-final');
      const rays = h('div', 'mg-final-rays'); rays.setAttribute('aria-hidden', 'true'); card.appendChild(rays);
      if (icon) card.appendChild(h('div', 'mg-final-ico', icon));
      const stamp = h('div', 'mg-stamp display', g);
      card.appendChild(stamp);
      card.appendChild(h('div', 'mg-final-txt display', txt));
      card.appendChild(h('div', 'mg-final-score num', `总分 ${Math.round(score * 100)}`));
      ov.appendChild(card);
      sfx('stamp');
      if (g === 'S') { shine(ov); sparkle(ov, 16); sc.timeout(() => sfx('perfect'), 120); }
    };

    // 键盘：空格/回车=点击或按住，方向键=swipe，数字键=选第 N 个
    const isField = (t) => t && t.nodeType === 1 && (/^(BUTTON|INPUT|TEXTAREA|SELECT|A)$/.test(t.tagName) || t.isContentEditable);
    const held = {};
    sc.on(window, 'keydown', (e) => {
      const c = frame.cur;
      if (!c || !c.live) return;
      const k = e.key;
      if (k === ' ' || k === 'Enter' || k === 'Spacebar') {
        if (isField(e.target)) return;
        e.preventDefault();
        if (e.repeat || held[k]) return;
        held[k] = true;
        if (c.keys.press) c.keys.press();
      } else if (k.indexOf('Arrow') === 0) {
        const d = k.slice(5).toLowerCase();
        if (!DIRS[d]) return;
        e.preventDefault();
        if (e.repeat) return;
        if (c.keys.arrow) c.keys.arrow(d);
      } else if (/^[1-9]$/.test(k) && c.keys.digit) {
        if (isField(e.target) && e.target.tagName !== 'BUTTON') return;
        c.keys.digit(Number(k));
      }
    });
    sc.on(window, 'keyup', (e) => {
      const k = e.key;
      if (!held[k]) return;
      held[k] = false;
      const c = frame.cur;
      if (c && c.live && c.keys.release) c.keys.release();
    });
    sc.on(window, 'blur', () => {
      Object.keys(held).forEach((k) => { held[k] = false; });
      const c = frame.cur; if (c && c.live && c.keys.release) c.keys.release();
    });

    frame.destroy = () => {
      if (frame.dead) return;
      frame.dead = true;
      active.delete(frame);
      sc.destroy();
      if (root.parentNode === container) container.innerHTML = '';
      else if (root.parentNode) root.parentNode.removeChild(root);
    };
    active.add(frame);
    return frame;
  }

  // ================= 特效 =================
  function shine(parent) {
    if (!parent) return;
    const s = h('div', 'mg-shine');
    parent.appendChild(s);
  }
  function sparkle(parent, n) {
    if (rm() || !parent) return;
    const w = parent.clientWidth || 300, hh = parent.clientHeight || 300;
    burst(parent, w / 2, hh / 2, { n: n, glyph: ['✦', '✧', '★'], cls: 'mg-pt-gold', dist: Math.min(w, hh) * 0.55, dur: 700, size: 22 });
  }
  function burst(parent, x, y, o) {
    if (rm() || !parent) return;
    o = o || {};
    const n = o.n || 6;
    for (let i = 0; i < n; i++) {
      const g = o.glyph ? (Array.isArray(o.glyph) ? pickOne(o.glyph) : o.glyph) : '';
      const s = h('span', 'mg-pt' + (o.cls ? ' ' + o.cls : ''), g);
      s.style.left = x + 'px'; s.style.top = y + 'px';
      if (o.size) s.style.fontSize = o.size + 'px';
      if (o.color) s.style.background = o.color;
      parent.appendChild(s);
      const base = o.angle != null ? o.angle : rand(0, TAU);
      const sp = o.spread != null ? o.spread : Math.PI;
      const a = base + rand(-sp, sp);
      const d = rand((o.dist || 50) * 0.45, o.dist || 50);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d, gy = o.gravity || 0;
      const r = rand(-90, 90);
      const an = anim(s, [
        { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy * 0.7}px)) scale(1) rotate(${r / 2}deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + gy}px)) scale(.4) rotate(${r}deg)`, opacity: 0 }
      ], { duration: o.dur || 520, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
      if (an) an.onfinish = () => s.remove(); else s.remove();
    }
  }
  function floatText(parent, x, y, text, cls) {
    if (!parent) return;
    const s = h('span', 'mg-float display' + (cls ? ' ' + cls : ''), text);
    s.style.left = x + 'px'; s.style.top = y + 'px';
    parent.appendChild(s);
    const an = anim(s, [
      { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%,-90%) scale(1.15)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%,-170%) scale(1)', opacity: 0 }
    ], { duration: 750, easing: 'ease-out', fill: 'forwards' });
    if (an) an.onfinish = () => s.remove(); else setTimeout(() => s.remove(), 0);
  }
  function jolt(el, px) {
    anim(el, [{ transform: 'translate(0,0)' }, { transform: `translate(${-px}px,${px / 2}px)` }, { transform: `translate(${px}px,0)` }, { transform: 'translate(0,0)' }], { duration: 160 });
  }
  function shakeX(el) {
    anim(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 320 });
  }

  // ================= 单步上下文 =================
  function makeCtx(frame, sc, step, type, opts) {
    const ease = clamp(num(opts.ease, 0), 0, 0.3);
    const ctx = {
      type, step, ease, p: params(step, type), stage: frame.stage, root: frame.root, fx: frame.fx, scope: sc,
      live: false, ended: false, elapsed: 0, keys: {}, _loops: [], _time: null, _start: null,
      T(s) { return s * (1 + ease); },
      Z(z) { return z * (1 + ease * 1.5); },
      N(n) { return Math.max(1, Math.round(n * (1 - ease * 0.6))); }
    };
    let resolveDone;
    ctx.done = new Promise((r) => { resolveDone = r; });
    ctx.on = (el, t, fn, o) => sc.on(el, t, (e) => { if (ctx.live) fn(e); }, o);
    ctx.loop = (fn) => { ctx._loops.push(fn); };
    ctx.onStart = (fn) => { ctx._start = fn; };
    ctx.later = (ms, fn) => sc.timeout(fn, ms);
    ctx.after = (ms, fn) => sc.timeout(() => { if (ctx.live) fn(); }, ms);
    ctx.timeLimit = (sec, cb) => { ctx._time = { total: Math.max(0.1, sec), left: Math.max(0.1, sec), cb }; frame.bar(1, true); };
    ctx.noTimer = () => { ctx._time = null; frame.bar(1, false); };
    ctx.count = (t) => frame.setCount(t);
    ctx.tip = (t) => frame.setTip(t);
    ctx.sfx = sfx;
    ctx.finish = (score, detail, delay) => {
      if (ctx.ended) return;
      ctx.ended = true; ctx.live = false;
      const res = { score: clamp(num(score, 0), 0, 1), detail: detail || '' };
      if (delay) sc.timeout(() => resolveDone(res), delay); else resolveDone(res);
    };
    ctx.start = () => {
      if (ctx.ended) return;
      ctx.live = true;
      sc.raf((dt) => {
        if (!ctx.live) return;
        if (!frame.root.isConnected) { frame.abort(); return; }
        ctx.elapsed += dt;
        const tm = ctx._time;
        if (tm) {
          tm.left -= dt;
          frame.bar(tm.left / tm.total);
          if (tm.left <= 0) { ctx._time = null; if (tm.cb) tm.cb(); else ctx.finish(0); if (!ctx.live) return; }
        }
        for (let i = 0; i < ctx._loops.length; i++) { ctx._loops[i](dt, ctx.elapsed); if (!ctx.live) break; }
      });
      if (ctx._start) ctx._start();
    };
    // 把固定尺寸的“场景”缩放适配到舞台
    ctx.fit = (W, H, box) => {
      box = box || h('div', 'mg-fit');
      if (!box.parentNode) ctx.stage.appendChild(box);
      const rig = h('div', 'mg-rig');
      rig.style.width = W + 'px'; rig.style.height = H + 'px';
      rig._s = 1;
      box.appendChild(rig);
      const doFit = () => {
        const bw = box.clientWidth, bh = box.clientHeight;
        if (!bw || !bh) return;
        const s = Math.min(bw / W, bh / H, 1.35);
        rig._s = s;
        rig.style.transform = `translate(-50%,-50%) scale(${s})`;
      };
      doFit();
      sc.on(window, 'resize', doFit);
      if (window.ResizeObserver) {
        try { const ro = new ResizeObserver(doFit); ro.observe(box); sc.add(() => ro.disconnect()); } catch (e) { /* ignore */ }
      }
      return rig;
    };
    // 元素间飞行（相对于 root 坐标）
    ctx.fly = (fromEl, toEl, glyph, done, size) => {
      const rr = frame.root.getBoundingClientRect();
      const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
      const x0 = a.left + a.width / 2 - rr.left, y0 = a.top + a.height / 2 - rr.top;
      const x1 = b.left + b.width / 2 - rr.left, y1 = b.top + b.height / 2 - rr.top;
      const s = h('span', 'mg-fly', glyph);
      if (size) s.style.fontSize = size + 'px';
      s.style.left = x0 + 'px'; s.style.top = y0 + 'px';
      frame.root.appendChild(s);
      const dx = x1 - x0, dy = y1 - y0, lift = Math.min(-40, dy * 0.3 - 40);
      const dur = rm() ? 1 : 340;
      anim(s, [
        { transform: 'translate(-50%,-50%) scale(1)' },
        { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 + lift}px)) scale(1.25)`, offset: 0.5 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.8)` }
      ], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      sc.add(() => s.remove());
      sc.timeout(() => { s.remove(); if (done) done(); }, dur);
    };
    // 客户端坐标 → 场景坐标
    ctx.toRig = (rig, cx, cy) => {
      const r = rig.getBoundingClientRect(), s = rig._s || 1;
      return { x: (cx - r.left) / s, y: (cy - r.top) / s };
    };
    return ctx;
  }

  function flameHTML(n) {
    let s = '';
    for (let i = 0; i < n; i++) s += '<span class="mg-flame"><i></i></span>';
    return s;
  }

  // ================= 10 种小游戏 =================
  const TYPES = {};

  // ---------- chop 切：砧板连点，刀落下、食材一片片切开 ----------
  TYPES.chop = function (ctx) {
    const p = ctx.p;
    const E = effective(ctx.step, ctx.ease);
    const need = E.need;
    const T = E.time;
    const FS = 100;
    const rig = ctx.fit(300, 270);
    rig.classList.add('mg-chop');
    rig.innerHTML =
      '<div class="mg-chop-board"><i></i></div>' +
      '<div class="mg-chop-food"></div>' +
      '<div class="mg-knife"><b></b><i></i></div>' +
      '<div class="mg-chop-tap display">点!</div>';
    const board = rig.querySelector('.mg-chop-board');
    const food = rig.querySelector('.mg-chop-food');
    const knife = rig.querySelector('.mg-knife');
    const tapHint = rig.querySelector('.mg-chop-tap');
    const FX = 118, FY = 118; // 食材盒左上
    food.style.left = FX + 'px'; food.style.top = FY + 'px';
    const main = h('div', 'mg-chop-piece', p.item);
    food.appendChild(main);
    const slices = [];
    let k = 0;
    const gap = clamp(52 / need, 1.4, 5);
    function place() {
      main.style.clipPath = `inset(-20% -20% -20% ${(k / need) * 100}%)`;
      for (let i = 0; i < slices.length; i++) {
        const s = slices[i];
        s.el.style.transform = `translate(${-(k - i) * gap - 7}px, ${s.dy}px) rotate(${s.rot}deg)`;
      }
      const cut = Math.min(k + 1, need) / need;
      knife.style.left = (FX + cut * FS - 9) + 'px';
    }
    place();
    ctx.count(`0/${need}`);
    function chop() {
      if (k >= need) return;
      const a = k / need, b = (k + 1) / need;
      k++;
      const sEl = h('div', 'mg-chop-piece mg-chop-slice', p.item);
      sEl.style.clipPath = `inset(-20% ${(1 - b) * 100}% -20% ${a * 100}%)`;
      food.appendChild(sEl);
      slices.push({ el: sEl, dy: rand(-3, 3), rot: rand(-7, 7) });
      const cutX = FX + b * FS;
      anim(knife.firstChild.parentNode, [
        { transform: 'translateY(-48px) rotate(-4deg)' },
        { transform: 'translateY(0) rotate(0deg)', offset: 0.45 },
        { transform: 'translateY(-48px) rotate(-4deg)' }
      ], { duration: 130, easing: 'ease-out' });
      place();
      burst(rig, cutX, FY + 70, { n: 3, glyph: p.item, size: 13, dist: 60, angle: -Math.PI / 2, spread: 1.2, gravity: 60, dur: 520 });
      burst(rig, cutX, FY + 90, { n: 2, cls: 'mg-pt-crumb', dist: 40, angle: -Math.PI / 2, spread: 1.4, gravity: 30 });
      jolt(board, 2);
      if (tapHint) tapHint.classList.add('is-gone');
      sfx('chop');
      ctx.count(`${k}/${need}`);
      if (k >= need) {
        knife.classList.add('is-done');
        ctx.finish(1, `${k}/${need} 切好了`, 220);
      }
    }
    ctx.on(ctx.stage, 'pointerdown', (e) => { if (primary(e)) { e.preventDefault(); chop(); } });
    ctx.keys.press = chop;
    ctx.timeLimit(T, () => ctx.finish(k / need, `${k}/${need}`));
  };

  // ---------- timing 火候：指针摆动，绿区+金色完美区，火苗随热度变化 ----------
  TYPES.timing = function (ctx) {
    const p = ctx.p;
    const E = effective(ctx.step, ctx.ease);
    const rounds = E.rounds;
    const vel = E.vel;         // 条宽/秒（已保底：完美区停留 ≥70ms）
    const zone = E.zone;
    const perfect = E.perfect;
    const rig = ctx.fit(300, 290);
    rig.classList.add('mg-timing');
    rig.innerHTML =
      '<div class="mg-tm-scene">' +
      '<div class="mg-tm-wok"><span class="mg-tm-food">' + (p.item || '🥬') + '</span><i class="mg-tm-handle"></i></div>' +
      '<div class="mg-flames mg-tm-flames">' + flameHTML(5) + '</div>' +
      '<div class="mg-tm-burner"></div></div>' +
      '<div class="mg-heat"><div class="mg-heat-zone"><i></i></div><div class="mg-needle"></div></div>' +
      '<div class="mg-heat-lbl"><span>小火</span><span>猛火</span></div>' +
      '<div class="mg-rounds"></div>';
    const zoneEl = rig.querySelector('.mg-heat-zone');
    const perfEl = zoneEl.firstChild;
    const needle = rig.querySelector('.mg-needle');
    const heat = rig.querySelector('.mg-heat');
    const flames = Array.from(rig.querySelectorAll('.mg-tm-flames .mg-flame'));
    const flamesBox = rig.querySelector('.mg-tm-flames');
    const food = rig.querySelector('.mg-tm-food');
    const dotsBox = rig.querySelector('.mg-rounds');
    const dots = [];
    for (let i = 0; i < rounds; i++) { const d = h('span', 'mg-round'); dots.push(d); dotsBox.appendChild(d); }
    perfEl.style.width = (perfect / zone * 100) + '%';
    let center = 0.5, pos = Math.random() < 0.5 ? 0.02 : 0.98, dir = pos < 0.5 ? 1 : -1;
    let round = 0, waiting = false, boost = 0;
    // 上一帧→本帧指针扫过的区间：按帧插值判定，掉帧/高速时也不会“跳过”完美区
    let swLo = pos, swHi = pos;
    const scores = [];
    function placeZone(first) {
      const lo = zone / 2 + 0.04, hi = 1 - zone / 2 - 0.04;
      let c = rand(lo, hi), tries = 0;
      while (!first && Math.abs(c - center) < 0.22 && tries++ < 12) c = rand(lo, hi);
      center = hi > lo ? c : 0.5;
      zoneEl.style.left = ((center - zone / 2) * 100) + '%';
      zoneEl.style.width = (zone * 100) + '%';
    }
    placeZone(true);
    function setRound() {
      dots.forEach((d, i) => d.classList.toggle('is-cur', i === round));
      ctx.count(rounds > 1 ? `第${Math.min(round + 1, rounds)}/${rounds}轮` : '');
      ctx.timeLimit(E.roundTime, () => judge(true));
    }
    setRound();
    function judge(timeout) {
      if (waiting) return;
      let s, txt, cls;
      const d = center < swLo ? swLo - center : center > swHi ? center - swHi : 0;
      if (timeout) { s = 0; txt = '太慢'; cls = 'bad'; }
      else if (d <= perfect / 2) { s = 1; txt = '完美'; cls = 'perfect'; }
      else if (d <= zone / 2) { s = 0.75; txt = '好'; cls = 'good'; }
      else { s = 0.25; txt = pos < center ? '火不够' : '过火'; cls = 'bad'; }
      scores.push(s);
      dots[round].className = 'mg-round is-' + cls;
      const x = 12 + pos * 276;
      floatText(rig, x, 176, txt, 'mg-f-' + cls);
      if (cls === 'perfect') {
        boost = 1.2; sfx('perfect');
        burst(rig, 150, 110, { n: 10, glyph: ['✦', '★'], cls: 'mg-pt-gold', dist: 90, size: 18 });
        flamesBox.classList.add('is-gold'); ctx.later(450, () => flamesBox.classList.remove('is-gold'));
      } else if (cls === 'good') {
        boost = 0.7; sfx('good');
        burst(rig, 150, 110, { n: 5, cls: 'mg-pt-spark', dist: 60 });
      } else {
        boost = -0.6; sfx('bad');
        burst(rig, 150, 70, { n: 4, glyph: '💨', size: 22, dist: 50, angle: -Math.PI / 2, spread: 0.8 });
        jolt(heat, 4);
      }
      anim(food, [{ transform: 'translate(-50%,0)' }, { transform: 'translate(-50%,-26px) rotate(-12deg)' }, { transform: 'translate(-50%,0)' }], { duration: 360, easing: 'ease-out' });
      round++;
      waiting = true;
      if (round >= rounds) {
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        const nP = scores.filter((v) => v === 1).length;
        ctx.finish(avg, rounds > 1 ? `完美 ${nP}/${rounds}` : txt, 420);
        return;
      }
      ctx.noTimer();
      ctx.after(480, () => { waiting = false; placeZone(false); setRound(); });
    }
    ctx.loop((dt, t) => {
      if (!waiting) {
        const p0 = pos;
        pos += dir * vel * dt;
        swLo = Math.min(p0, pos); swHi = Math.max(p0, pos);
        if (pos >= 1) { pos = 2 - pos; dir = -1; swHi = 1; swLo = Math.min(p0, pos); }
        else if (pos <= 0) { pos = -pos; dir = 1; swLo = 0; swHi = Math.max(p0, pos); }
        needle.style.left = (pos * 100) + '%';
      } else { swLo = swHi = pos; }
      boost *= Math.exp(-dt * 3);
      const base = 0.35 + pos * 0.85 + boost;
      for (let i = 0; i < flames.length; i++) {
        const f = clamp(base + Math.sin(t * 17 + i * 1.7) * 0.08 + Math.sin(t * 9 + i) * 0.05, 0.15, 2.2);
        flames[i].style.transform = `scale(${0.75 + f * 0.25}, ${f})`;
      }
    });
    const tap = () => judge(false);
    ctx.on(ctx.stage, 'pointerdown', (e) => { if (primary(e)) { e.preventDefault(); tap(); } });
    ctx.keys.press = tap;
  };

  // ---------- stir 翻炒：圆形炒锅里画圈，锅里食材跟着转 ----------
  TYPES.stir = function (ctx) {
    const p = ctx.p;
    const E = effective(ctx.step, ctx.ease);
    const need = E.need;
    const T = E.time;
    const rig = ctx.fit(300, 300);
    rig.classList.add('mg-stir');
    const C = 2 * Math.PI * 144;
    rig.innerHTML =
      '<i class="mg-wok-ear l"></i><i class="mg-wok-ear r"></i>' +
      '<div class="mg-wok"><div class="mg-wok-in"></div><div class="mg-wok-num display"></div></div>' +
      `<svg class="mg-ring" viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="144" class="mg-ring-bg"/><circle cx="150" cy="150" r="144" class="mg-ring-fg" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>` +
      '<div class="mg-stir-arrow">↻</div>';
    const wok = rig.querySelector('.mg-wok');
    const wokIn = rig.querySelector('.mg-wok-in');
    const numEl = rig.querySelector('.mg-wok-num');
    const ringFg = rig.querySelector('.mg-ring-fg');
    const arrow = rig.querySelector('.mg-stir-arrow');
    const tool = h('div', 'mg-stir-tool', p.item);
    rig.appendChild(tool);
    const KINDS = ['rice', 'rice', 'rice', 'egg', 'green', 'red', 'rice', 'egg'];
    const bits = [];
    for (let i = 0; i < 18; i++) {
      const el = h('i', 'mg-bit mg-bit-' + KINDS[i % KINDS.length]);
      wokIn.appendChild(el);
      const b = { el, r: rand(16, 94), ph: rand(0, TAU), k: rand(3, 8), rot: rand(0, 360) };
      b.ang = b.ph;
      bits.push(b);
    }
    let turns = 0, partial = 0, rev = 0, dir = 0, total = 0, dragging = false, prevA = 0, keyHeld = false, lastSteam = 0, spinV = 0;
    let toolX = 205, toolY = 150;
    function show() {
      numEl.textContent = `${turns}/${need}`;
      ringFg.setAttribute('stroke-dashoffset', String(C * (1 - partial / TAU)));
      ctx.count(`${turns}/${need} 圈`);
    }
    show();
    function apply(d) {
      if (!d) return;
      total += d;
      spinV += Math.abs(d);
      const sg = d > 0 ? 1 : -1;
      if (dir === 0) dir = sg;
      if (sg === dir) {
        partial += Math.abs(d);
        rev = Math.max(0, rev - Math.abs(d));
      } else {
        rev += Math.abs(d);
        if (rev > 0.7) { dir = sg; partial = rev; rev = 0; arrow.textContent = dir > 0 ? '↻' : '↺'; }
      }
      while (partial >= TAU) {
        partial -= TAU; turns++;
        sfx('good');
        anim(wok, [{ transform: 'scale(1)' }, { transform: 'scale(1.035)' }, { transform: 'scale(1)' }], { duration: 220 });
        floatText(rig, 150, 60, `${turns}圈`, 'mg-f-good');
        if (turns >= need) { show(); ctx.finish(1, `${turns}/${need} 圈`, 200); return; }
      }
      show();
    }
    function angleAt(cx, cy) {
      const r = wok.getBoundingClientRect();
      const x = cx - (r.left + r.width / 2), y = cy - (r.top + r.height / 2);
      return { a: Math.atan2(y, x), d: Math.hypot(x, y), R: r.width / 2 };
    }
    function moveTool(e) {
      const q = ctx.toRig(rig, e.clientX, e.clientY);
      toolX = clamp(q.x, 10, 290); toolY = clamp(q.y, 10, 290);
    }
    ctx.on(ctx.stage, 'pointerdown', (e) => {
      if (!primary(e)) return;
      e.preventDefault();
      capture(ctx.stage, e);
      dragging = e.pointerId;
      prevA = angleAt(e.clientX, e.clientY).a;
      moveTool(e);
      tool.classList.add('is-hold');
      arrow.classList.add('is-gone');
    });
    ctx.on(ctx.stage, 'pointermove', (e) => {
      if (dragging !== e.pointerId) return;
      const q = angleAt(e.clientX, e.clientY);
      moveTool(e);
      if (q.d < q.R * 0.12) { prevA = q.a; return; }
      let d = q.a - prevA;
      if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
      prevA = q.a;
      apply(d);
    });
    const up = (e) => { if (dragging === e.pointerId) { dragging = false; tool.classList.remove('is-hold'); } };
    ctx.on(ctx.stage, 'pointerup', up);
    ctx.on(ctx.stage, 'pointercancel', up);
    ctx.keys.press = () => { keyHeld = true; arrow.classList.add('is-gone'); };
    ctx.keys.release = () => { keyHeld = false; };
    ctx.loop((dt, t) => {
      if (keyHeld) {
        apply(dt * TAU * E.keyRate);
        const a = total; toolX = 150 + Math.cos(a) * 80; toolY = 150 + Math.sin(a) * 80;
      }
      if (!ctx.live) return;
      spinV *= Math.exp(-dt * 4);
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i];
        const target = total + b.ph;
        b.ang += (target - b.ang) * (1 - Math.exp(-dt * b.k));
        const wob = Math.sin(t * 5 + b.ph * 3) * 5 * Math.min(1, spinV);
        const x = 116 + Math.cos(b.ang) * (b.r + wob), y = 116 + Math.sin(b.ang) * (b.r + wob);
        b.el.style.transform = `translate(${x}px, ${y}px) rotate(${b.ang * 57.3 + b.rot}deg)`;
      }
      tool.style.transform = `translate(${toolX}px, ${toolY}px) translate(-50%,-50%) rotate(${Math.sin(total) * 20}deg)`;
      if (spinV > 0.6 && t - lastSteam > 0.25) {
        lastSteam = t;
        burst(rig, rand(90, 210), rand(90, 210), { n: 1, cls: 'mg-pt-steam', dist: 40, angle: -Math.PI / 2, spread: 0.4, dur: 700 });
        if (Math.random() < 0.3) sfx('sizzle');
      }
    });
    ctx.timeLimit(T, () => {
      const s = (turns + partial / TAU) / need;
      ctx.finish(s, `${turns}/${need} 圈`);
    });
  };

  // ---------- sequence 组装：按顶部顺序点选配料，飞入盘子叠起来 ----------
  TYPES.sequence = function (ctx) {
    const p = ctx.p;
    const items = p.items.slice(0, 10);
    const T = effective(ctx.step, ctx.ease).time;
    let decoys = p.decoys.filter((d) => items.indexOf(d) < 0);
    decoys = decoys.slice(0, Math.max(0, Math.round(decoys.length * (1 - ctx.ease * 0.6))));
    const uniq = items.filter((v, i) => items.indexOf(v) === i);
    const POOL = ['🧂', '🌶️', '🧄', '🍋', '🥚', '🧅', '🥒', '🍅', '🧀', '🥓'];
    while (uniq.length + decoys.length < 4) {
      const c = POOL.find((x) => uniq.indexOf(x) < 0 && decoys.indexOf(x) < 0);
      if (!c) break;
      decoys.push(c);
    }
    const choices = shuffle(uniq.concat(decoys));
    const box = h('div', 'mg-seq');
    const order = h('div', 'mg-seq-order' + (items.length > 6 ? ' is-small' : ''));
    const slots = items.map((it) => { const s = h('span', 'mg-seq-slot', it); order.appendChild(s); return s; });
    const plateWrap = h('div', 'mg-seq-platewrap');
    const plate = h('div', 'mg-plate');
    const stack = h('div', 'mg-plate-stack');
    const drop = h('i', 'mg-plate-drop');
    plate.append(stack, drop);
    plateWrap.appendChild(plate);
    const grid = h('div', 'mg-seq-grid' + (choices.length > 6 ? ' is-4' : ''));
    const btns = choices.map((it, i) => {
      const b = h('button', 'mg-seq-btn', it);
      b.type = 'button';
      b.setAttribute('aria-label', `配料 ${i + 1}`);
      b.dataset.item = it;
      grid.appendChild(b);
      return b;
    });
    box.append(order, plateWrap, grid);
    ctx.stage.appendChild(box);
    let idx = 0, err = 0, landed = 0;
    function mark() {
      slots.forEach((s, i) => { s.className = 'mg-seq-slot' + (i < idx ? ' is-done' : i === idx ? ' is-cur' : ''); });
      drop.style.bottom = (34 + landed * 9) + '%';
      ctx.count(`${idx}/${items.length}`);
    }
    mark();
    function choose(b) {
      if (!b || idx >= items.length) return;
      const it = b.dataset.item;
      if (it === items[idx]) {
        idx++;
        mark();
        sfx('pop');
        anim(b, [{ transform: 'scale(1)' }, { transform: 'scale(.88)' }, { transform: 'scale(1)' }], { duration: 160 });
        const n = landed;
        ctx.fly(b, drop, it, () => {
          const e = h('span', 'mg-stack-item', it);
          e.style.bottom = (28 + n * 9) + '%';
          e.style.left = `calc(50% + ${rand(-10, 10)}px)`;
          e.style.zIndex = String(10 + n);
          stack.appendChild(e);
          anim(e, [{ transform: 'translateX(-50%) scale(1.3,.7)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 180 });
        }, 38);
        landed++;
        drop.style.bottom = (34 + landed * 9) + '%';
        if (idx >= items.length) ctx.finish(Math.max(0, 1 - 0.2 * err), err ? `错点 ${err} 次` : '一次过！', 420);
      } else {
        err++;
        sfx('bad');
        b.classList.add('is-wrong');
        shakeX(b);
        if (slots[idx]) shakeX(slots[idx]);
        ctx.later(420, () => b.classList.remove('is-wrong'));
      }
    }
    // 指针用 pointerdown（即时响应），键盘激活按钮时 click.detail===0
    ctx.on(grid, 'pointerdown', (e) => {
      if (!primary(e)) return;
      const b = e.target.closest && e.target.closest('.mg-seq-btn');
      if (b) { e.preventDefault(); markPtr(); choose(b); }
    });
    ctx.on(grid, 'click', (e) => { if (!isKeyClick(e)) return; const b = e.target.closest && e.target.closest('.mg-seq-btn'); choose(b); });
    ctx.keys.digit = (n) => choose(btns[n - 1]);
    ctx.timeLimit(T, () => ctx.finish(idx / items.length - 0.2 * err, `完成 ${idx}/${items.length}`));
  };

  // ---------- shake 摇：上下滑动或交替点上下区域，壶跟着晃 ----------
  TYPES.shake = function (ctx) {
    const p = ctx.p;
    const E = effective(ctx.step, ctx.ease);
    const need = E.need;
    const T = E.time;
    const box = h('div', 'mg-shake');
    box.innerHTML =
      '<div class="mg-shake-zone is-up"><b>↑</b><span>上</span></div>' +
      '<div class="mg-shake-zone is-down"><b>↓</b><span>下</span></div>' +
      '<div class="mg-shake-track"></div>' +
      '<div class="mg-shaker"><span></span></div>';
    ctx.stage.appendChild(box);
    const zUp = box.querySelector('.is-up'), zDown = box.querySelector('.is-down');
    const shaker = box.querySelector('.mg-shaker');
    shaker.firstChild.textContent = p.item;
    let count = 0, last = null, y = 0, v = 0, target = 0, dragId = null, extreme = 0, dragDir = null, followY = null;
    ctx.count(`0/${need}`);
    function amp() { return Math.min(90, (box.clientHeight || 300) * 0.22); }
    function reg(d) {
      if (d === last) {
        const z = d === 'up' ? zUp : zDown;
        z.classList.add('is-nudge'); ctx.later(220, () => z.classList.remove('is-nudge'));
        return;
      }
      last = d;
      count++;
      target = d === 'up' ? -amp() : amp();
      v += (d === 'up' ? -1 : 1) * 600;
      const z = d === 'up' ? zUp : zDown;
      z.classList.add('is-hit'); ctx.later(140, () => z.classList.remove('is-hit'));
      const W = box.clientWidth || 300, H = box.clientHeight || 300;
      burst(box, W / 2, H / 2 + target, { n: 3, glyph: ['💦', '✦'], size: 16, dist: 70, angle: d === 'up' ? -Math.PI / 2 : Math.PI / 2, spread: 1.1 });
      sfx(count % 2 ? 'tick' : 'blip');
      ctx.count(`${count}/${need}`);
      if (count >= need) ctx.finish(1, `${count}/${need}`, 200);
    }
    ctx.on(box, 'pointerdown', (e) => {
      if (!primary(e)) return;
      e.preventDefault();
      capture(box, e);
      const r = box.getBoundingClientRect();
      const yy = e.clientY - r.top;
      dragId = e.pointerId; extreme = yy; dragDir = null;
      reg(yy < r.height / 2 ? 'up' : 'down');
    });
    ctx.on(box, 'pointermove', (e) => {
      if (dragId !== e.pointerId) return;
      const r = box.getBoundingClientRect();
      const yy = e.clientY - r.top;
      followY = clamp(yy - r.height / 2, -amp(), amp());
      const TH = 24;
      if (dragDir !== 'down' && yy - extreme > TH) { dragDir = 'down'; extreme = yy; reg('down'); }
      else if (dragDir !== 'up' && extreme - yy > TH) { dragDir = 'up'; extreme = yy; reg('up'); }
      else if ((dragDir === 'down' && yy > extreme) || (dragDir === 'up' && yy < extreme)) extreme = yy;
      else if (dragDir === null && Math.abs(yy - extreme) < 2) extreme = yy;
    });
    const up = (e) => { if (dragId === e.pointerId) { dragId = null; followY = null; } };
    ctx.on(box, 'pointerup', up);
    ctx.on(box, 'pointercancel', up);
    ctx.keys.arrow = (d) => { if (d === 'up' || d === 'down') reg(d); };
    ctx.keys.press = () => reg(last === 'up' ? 'down' : 'up');
    ctx.loop((dt) => {
      const tgt = followY != null ? followY : target;
      v += (tgt - y) * 260 * dt;
      v *= Math.exp(-dt * 11);
      y += v * dt;
      target *= Math.exp(-dt * 1.5);
      const rot = clamp(v * 0.04, -28, 28);
      shaker.style.transform = `translate(-50%, calc(-50% + ${y}px)) rotate(${rot}deg)`;
    });
    ctx.timeLimit(T, () => ctx.finish(count / need, `${count}/${need}`));
  };

  // ---------- pour 倒：按住倒茶，液面到刻度线松手（有惰性），溢出 ----------
  TYPES.pour = function (ctx) {
    const p = ctx.p;
    const E = effective(ctx.step, ctx.ease);
    const target = E.target;
    const tol = E.tol;
    const spd = E.speed;
    const box = h('div', 'mg-pour');
    ctx.stage.appendChild(box);
    const rig = ctx.fit(300, 350, box);
    rig.style.setProperty('--liq', p.color);
    const GX = 90, GY = 130, GW = 120, GH = 190, TIPX = 150, TIPY = 58;
    rig.innerHTML =
      '<div class="mg-pot"><i class="mg-pot-handle"></i><i class="mg-pot-spout"></i><div class="mg-pot-body"><b></b></div></div>' +
      '<div class="mg-stream"></div>' +
      `<div class="mg-glass" style="left:${GX}px;top:${GY}px;width:${GW}px;height:${GH}px">` +
      '<div class="mg-liquid"><i></i></div><div class="mg-tol"></div><div class="mg-ticks"></div><div class="mg-target"></div></div>' +
      '<div class="mg-target-tag">目标</div>' +
      '<i class="mg-drip l"></i><i class="mg-drip r"></i>' +
      '<div class="mg-pour-hint">按住 · 倒</div>';
    const pot = rig.querySelector('.mg-pot');
    const stream = rig.querySelector('.mg-stream');
    const glass = rig.querySelector('.mg-glass');
    const liq = rig.querySelector('.mg-liquid');
    const hint = rig.querySelector('.mg-pour-hint');
    const ticks = rig.querySelector('.mg-ticks');
    for (let i = 1; i < 10; i++) { const t = h('i', i === 5 ? 'is-mid' : ''); t.style.bottom = (i * 10) + '%'; ticks.appendChild(t); }
    rig.querySelector('.mg-target').style.bottom = (target * 100) + '%';
    const tolEl = rig.querySelector('.mg-tol');
    tolEl.style.bottom = (Math.max(0, target - tol) * 100) + '%';
    tolEl.style.height = ((Math.min(1, target + tol) - Math.max(0, target - tol)) * 100) + '%';
    const tag = rig.querySelector('.mg-target-tag');
    tag.style.top = (GY + GH * (1 - target) - 12) + 'px';
    tag.style.left = (GX - 58) + 'px';
    pot.style.left = (TIPX - 96) + 'px'; pot.style.top = (TIPY - 10) + 'px';
    stream.style.left = (TIPX - 4) + 'px'; stream.style.top = TIPY + 'px';
    let state = 'idle', level = 0, flow = 0, ang = 0;
    const pointers = new Set();
    let keyHeld = false;
    ctx.count('');
    function startPour() {
      if (state !== 'idle') return;
      state = 'pouring';
      hint.classList.add('is-gone');
      sfx('whoosh');
    }
    function stopPour() { if (state === 'pouring' && !pointers.size && !keyHeld) state = 'settling'; }
    function judge() {
      state = 'done';
      const dev = Math.abs(level - target);
      let s;
      if (dev <= tol) s = 1 - dev / tol * 0.3;
      else s = 0.6 * Math.max(0, 1 - (dev - tol) / 0.25);
      const diff = Math.round((level - target) * 100);
      const txt = Math.abs(diff) <= 1 ? '刚刚好' : diff > 0 ? `多了 ${diff}%` : `少了 ${-diff}%`;
      ctx.finish(s, txt, 380);
    }
    ctx.on(ctx.stage, 'pointerdown', (e) => {
      if (!primary(e)) return;
      e.preventDefault();
      capture(ctx.stage, e);
      pointers.add(e.pointerId);
      startPour();
    });
    const up = (e) => { if (pointers.delete(e.pointerId)) stopPour(); };
    ctx.on(ctx.stage, 'pointerup', up);
    ctx.on(ctx.stage, 'pointercancel', up);
    ctx.on(ctx.stage, 'lostpointercapture', up);
    ctx.keys.press = () => { keyHeld = true; startPour(); };
    ctx.keys.release = () => { keyHeld = false; stopPour(); };
    ctx.loop((dt, t) => {
      if (state === 'pouring') flow += (spd - flow) * (1 - Math.exp(-dt * 18));
      else if (state === 'settling') flow *= Math.exp(-dt / 0.12);
      else flow = 0;
      level += flow * dt;
      if (level >= 1) {
        level = 1;
        glass.classList.add('is-spill');
        rig.classList.add('is-spill');
        state = 'done';
        sfx('bad');
        liq.style.height = '100%';
        ctx.finish(0.1, '溢出来了！', 600);
        return;
      }
      if (state === 'settling' && flow < 0.004) { flow = 0; stream.style.opacity = '0'; judge(); }
      const want = state === 'pouring' ? 44 : state === 'settling' ? 30 * (flow / spd) : 0;
      ang += (want - ang) * (1 - Math.exp(-dt * 14));
      pot.style.transform = `rotate(${ang}deg)`;
      liq.style.height = (level * 100) + '%';
      const surf = GY + GH * (1 - level);
      if (flow > 0.003) {
        stream.style.opacity = '1';
        stream.style.height = Math.max(0, surf - TIPY) + 'px';
        stream.style.width = (3 + 7 * clamp(flow / spd, 0, 1)) + 'px';
        stream.style.marginLeft = (-(3 + 7 * clamp(flow / spd, 0, 1)) / 2 + 4) + 'px';
        if (Math.random() < dt * 12) burst(rig, TIPX + rand(-8, 8), surf, { n: 1, cls: 'mg-pt-drop', dist: 16, angle: -Math.PI / 2, spread: 1.2, dur: 300 });
      } else stream.style.opacity = '0';
      liq.firstChild.style.transform = `translateX(${Math.sin(t * 6) * 6}px)`;
    });
    ctx.timeLimit(E.time, () => {
      if (state === 'idle') ctx.finish(0, '没倒');
      else if (state === 'pouring') { pointers.clear(); keyHeld = false; state = 'settling'; }
    });
  };

  // ---------- simmer 控火：按住升温，温度保持在漂移的目标区 ----------
  TYPES.simmer = function (ctx) {
    const p = ctx.p;
    const E = effective(ctx.step, ctx.ease);
    const dur = E.duration;
    const zw = E.zone;
    const drift = E.drift;
    // 计分分母扣掉开局反应宽限：温度全程在区内即可满分
    const scoreOf = (inT) => clamp(inT / Math.max(0.1, dur - E.grace), 0, 1);
    const box = h('div', 'mg-simmer');
    ctx.stage.appendChild(box);
    const fitBox = h('div', 'mg-fit'); box.appendChild(fitBox);
    const rig = ctx.fit(300, 310, fitBox);
    rig.style.setProperty('--soup', p.color);
    rig.innerHTML =
      '<div class="mg-sm-status display">预热中</div>' +
      '<div class="mg-sm-pot"><i class="mg-sm-ear l"></i><i class="mg-sm-ear r"></i><div class="mg-sm-body"></div><div class="mg-sm-rim"><div class="mg-sm-soup"></div></div></div>' +
      '<div class="mg-flames mg-sm-flames">' + flameHTML(5) + '</div><div class="mg-sm-burner"></div>' +
      '<div class="mg-thermo"><div class="mg-thermo-tube"><div class="mg-thermo-fill"></div></div><div class="mg-thermo-bulb"></div><div class="mg-thermo-zone"></div><div class="mg-thermo-mark"></div></div>';
    const hold = h('button', 'btn btn-yolk btn-block mg-hold', '按住加火 🔥');
    hold.type = 'button'; hold.tabIndex = -1;
    box.appendChild(hold);
    const status = rig.querySelector('.mg-sm-status');
    const potEl = rig.querySelector('.mg-sm-pot');
    const soup = rig.querySelector('.mg-sm-soup');
    const fill = rig.querySelector('.mg-thermo-fill');
    const zoneEl = rig.querySelector('.mg-thermo-zone');
    const mark = rig.querySelector('.mg-thermo-mark');
    const flames = Array.from(rig.querySelectorAll('.mg-sm-flames .mg-flame'));
    const TT = 30, TH = 230; // 温度计内管 y 范围
    const ph = rand(0, TAU), ph2 = rand(0, TAU);
    const centerAt = (el) => clamp(0.5 + 0.22 * Math.sin(el * 0.9 * drift + ph) + 0.07 * Math.sin(el * 2.3 * drift + ph2), zw / 2 + 0.03, 1 - zw / 2 - 0.03);
    // 开局温度在目标区下半部（区内、自然回落），玩家有反应时间，不会一开局就注定丢分
    let temp = clamp(centerAt(0) - zw * 0.2, 0.02, 0.98), v = 0, inTime = 0, bubbleT = 0, lastState = '';
    const pointers = new Set();
    let keyHeld = false;
    const holding = () => pointers.size > 0 || keyHeld;
    ctx.count('区内 0%');
    function render(c, el) {
      fill.style.height = (temp * 100) + '%';
      zoneEl.style.top = (TT + TH * (1 - (c + zw / 2))) + 'px';
      zoneEl.style.height = (TH * zw) + 'px';
      mark.style.top = (TT + TH * (1 - temp)) + 'px';
      const on = holding();
      hold.classList.toggle('is-on', on);
      const heatF = clamp(0.35 + temp * 0.9 + (on ? 0.35 : 0), 0.2, 1.8);
      for (let i = 0; i < flames.length; i++) {
        const f = clamp(heatF + Math.sin(el * 15 + i * 2) * 0.08, 0.1, 2);
        flames[i].style.transform = `scale(${0.7 + f * 0.3}, ${f})`;
      }
    }
    render(centerAt(0), 0);
    ctx.on(ctx.stage, 'pointerdown', (e) => {
      if (!primary(e)) return;
      e.preventDefault();
      capture(ctx.stage, e);
      pointers.add(e.pointerId);
    });
    const up = (e) => { pointers.delete(e.pointerId); };
    ctx.on(ctx.stage, 'pointerup', up);
    ctx.on(ctx.stage, 'pointercancel', up);
    ctx.on(ctx.stage, 'lostpointercapture', up);
    ctx.on(ctx.stage, 'contextmenu', (e) => e.preventDefault());
    ctx.keys.press = () => { keyHeld = true; };
    ctx.keys.release = () => { keyHeld = false; };
    ctx.loop((dt, el) => {
      const rate = holding() ? E.up : -E.down; // 已保底：≥ 目标区最大漂移速度 ×1.25
      v += (rate - v) * (1 - Math.exp(-dt * 3.5));
      temp += v * dt;
      if (temp <= 0) { temp = 0; v = Math.max(0, v); } else if (temp >= 1) { temp = 1; v = Math.min(0, v); }
      const c = centerAt(el);
      const inZ = Math.abs(temp - c) <= zw / 2;
      if (inZ) inTime += dt;
      const st = inZ ? 'in' : temp > c ? 'hi' : 'lo';
      if (st !== lastState) {
        lastState = st;
        status.textContent = st === 'in' ? '正好 · 微微滚' : st === 'hi' ? '太滚了！' : '火太小';
        status.className = 'mg-sm-status display is-' + st;
        potEl.classList.toggle('is-boil', st === 'hi');
        soup.classList.toggle('is-in', st === 'in');
        zoneEl.classList.toggle('is-in', st === 'in');
        if (st === 'in') sfx('blip');
      }
      bubbleT -= dt;
      if (st !== 'lo' && bubbleT <= 0) {
        bubbleT = st === 'hi' ? 0.05 : 0.13;
        const b = h('i', 'mg-bubble' + (st === 'hi' ? ' is-big' : ''));
        b.style.left = rand(10, 88) + '%';
        b.style.top = rand(25, 70) + '%';
        soup.appendChild(b);
        ctx.later(650, () => b.remove());
        if (st === 'hi' && Math.random() < 0.3) burst(rig, rand(60, 170), 96, { n: 1, cls: 'mg-pt-steam', dist: 50, angle: -Math.PI / 2, spread: 0.5, dur: 700 });
      }
      render(c, el);
      ctx.count(`区内 ${Math.round(clamp(inTime / Math.max(el, 0.001), 0, 1) * 100)}%`);
    });
    ctx.timeLimit(dur, () => {
      const s = scoreOf(inTime);
      ctx.finish(s, `区内 ${Math.round(s * 100)}%`);
    });
  };

  // ---------- swipe 拉/抛：按箭头序列滑动，也可点方向键 ----------
  TYPES.swipe = function (ctx) {
    const p = ctx.p;
    const pat = p.pattern.slice(0, 16);
    const T = effective(ctx.step, ctx.ease).time;
    const item = p.item || swipeItem(ctx.step);
    const box = h('div', 'mg-swipe');
    const seq = h('div', 'mg-sw-seq' + (pat.length > 8 ? ' is-small' : ''));
    const tiles = pat.map((d) => { const t = h('span', 'mg-sw-tile', ARROW[d]); seq.appendChild(t); return t; });
    const pad = h('div', 'mg-sw-pad');
    const ghost = h('div', 'mg-sw-ghost display');
    const food = h('div', 'mg-sw-food', item);
    const trail = h('div', 'mg-sw-trail');
    pad.append(ghost, trail, food);
    const dpad = h('div', 'mg-sw-dpad');
    const dbtn = {};
    ['left', 'up', 'down', 'right'].forEach((d) => {
      const b = h('button', 'btn mg-sw-btn', ARROW[d]);
      b.type = 'button'; b.dataset.dir = d;
      b.setAttribute('aria-label', { left: '左', up: '上', down: '下', right: '右' }[d]);
      dbtn[d] = b;
      dpad.appendChild(b);
    });
    box.append(seq, pad, dpad);
    ctx.stage.appendChild(box);
    let idx = 0, err = 0;
    function mark() {
      tiles.forEach((t, i) => { t.className = 'mg-sw-tile' + (i < idx ? ' is-done' : i === idx ? ' is-cur' : ''); });
      const d = pat[idx];
      ghost.textContent = d ? ARROW[d] : '✓';
      ghost.dataset.dir = d || '';
      ctx.count(`${idx}/${pat.length}`);
    }
    mark();
    const MOVES = {
      up: [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,calc(-50% - 70px)) rotate(200deg) scale(1.1)', offset: 0.45 }, { transform: 'translate(-50%,-50%) rotate(360deg)' }],
      down: [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,calc(-50% + 30px)) scale(1.45,.55)', offset: 0.4 }, { transform: 'translate(-50%,-50%)' }],
      left: [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(calc(-50% - 40px),-50%) scale(1.8,.7)', offset: 0.4 }, { transform: 'translate(-50%,-50%)' }],
      right: [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(calc(-50% + 40px),-50%) scale(1.8,.7)', offset: 0.4 }, { transform: 'translate(-50%,-50%)' }]
    };
    function input(d) {
      if (idx >= pat.length) return;
      const b = dbtn[d];
      if (b) { b.classList.add('is-press'); ctx.later(120, () => b.classList.remove('is-press')); }
      if (d === pat[idx]) {
        idx++;
        anim(food, MOVES[d], { duration: 360, easing: 'ease-out' });
        trail.className = 'mg-sw-trail is-' + d;
        void trail.offsetWidth;
        trail.classList.add('is-go');
        sfx('whoosh');
        mark();
        if (idx >= pat.length) ctx.finish(1 - 0.1 * err, err ? `错 ${err} 次` : '行云流水！', 380);
      } else {
        err++;
        sfx('bad');
        const t = tiles[idx];
        if (t) { t.classList.add('is-wrong'); shakeX(t); ctx.later(350, () => t.classList.remove('is-wrong')); }
        pad.classList.add('is-wrong'); ctx.later(260, () => pad.classList.remove('is-wrong'));
        shakeX(food);
      }
    }
    let sw = null;
    ctx.on(box, 'pointerdown', (e) => {
      if (!primary(e)) return;
      if (e.target.closest && e.target.closest('.mg-sw-dpad')) return;
      e.preventDefault();
      capture(box, e);
      sw = { id: e.pointerId, x: e.clientX, y: e.clientY, fired: false };
    });
    const dirOf = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    ctx.on(box, 'pointermove', (e) => {
      if (!sw || sw.id !== e.pointerId || sw.fired) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.hypot(dx, dy) >= 34) { sw.fired = true; input(dirOf(dx, dy)); }
    });
    const up = (e) => {
      if (!sw || sw.id !== e.pointerId) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (!sw.fired && Math.hypot(dx, dy) >= 22) input(dirOf(dx, dy));
      sw = null;
    };
    ctx.on(box, 'pointerup', up);
    ctx.on(box, 'pointercancel', () => { sw = null; });
    ctx.on(dpad, 'pointerdown', (e) => {
      if (!primary(e)) return;
      const b = e.target.closest && e.target.closest('.mg-sw-btn');
      if (b) { e.preventDefault(); markPtr(); input(b.dataset.dir); }
    });
    ctx.on(dpad, 'click', (e) => { if (!isKeyClick(e)) return; const b = e.target.closest && e.target.closest('.mg-sw-btn'); if (b) input(b.dataset.dir); });
    ctx.keys.arrow = input;
    ctx.timeLimit(T, () => ctx.finish(idx / pat.length - 0.1 * err, `${idx}/${pat.length}`));
  };

  // ---------- pick 挑：传送带滚过食材，只点需要的 ----------
  TYPES.pick = function (ctx) {
    const p = ctx.p;
    const E = effective(ctx.step, ctx.ease);
    const need = E.need;
    const speed = E.speed;
    let decoys = p.decoys.filter((d) => d !== p.target);
    if (!decoys.length) decoys = ['🥚', '🧅', '🍋', '🧂'].filter((d) => d !== p.target);
    const box = h('div', 'mg-pick');
    box.innerHTML =
      '<div class="mg-pk-head"><div class="mg-pk-want"><small>只夹</small><b></b></div><div class="mg-pk-bowl"><div class="mg-pk-caught"></div><i></i></div></div>' +
      '<div class="mg-pk-beltwrap"><div class="mg-pk-belt"></div><i class="mg-pk-roller l"></i><i class="mg-pk-roller r"></i><div class="mg-pk-claw"></div><div class="mg-pk-items"></div></div>' +
      '<div class="mg-pk-foot"><span>点错扣分</span><span class="mg-pk-wrong"></span></div>';
    ctx.stage.appendChild(box);
    box.querySelector('.mg-pk-want b').textContent = p.target;
    const caughtBox = box.querySelector('.mg-pk-caught');
    const bowl = box.querySelector('.mg-pk-bowl');
    const beltWrap = box.querySelector('.mg-pk-beltwrap');
    const belt = box.querySelector('.mg-pk-belt');
    const itemsBox = box.querySelector('.mg-pk-items');
    const wrongEl = box.querySelector('.mg-pk-wrong');
    let caught = 0, wrong = 0, beltX = 0;
    const items = [];
    function W() { return beltWrap.clientWidth || 320; }
    // 预生成出场序列：限时内完整可点 ≥1s 的目标 ≥ need+1（必要时自动延长时限）
    // 规划用的宽度取 min(实际, 300)：越窄越保守（食材宽度占比更大）
    const plan = pickPlan(need, E.time, speed, Math.min(W(), 300));
    const T = plan.time;
    const travel = plan.travel;
    const queue = plan.slots.slice();
    let lastDecoy = '';
    const xAt = (s, t, w) => 4 + w * (1 - (t - s) / travel);
    function show() {
      ctx.count(`已夹 ${caught}/${need}`);
      wrongEl.textContent = wrong ? `✗ ${wrong}` : '';
    }
    show();
    function spawn(sl, t, w) {
      let g = p.target;
      if (!sl.target) {
        g = pickOne(decoys);
        if (g === lastDecoy && decoys.length > 1) g = pickOne(decoys.filter((d) => d !== lastDecoy));
        lastDecoy = g;
      }
      const el = h('button', 'mg-pk-item', g);
      el.type = 'button'; el.tabIndex = -1;
      itemsBox.appendChild(el);
      const x = xAt(sl.s, t, w);
      const it = { el, s: sl.s, x, target: sl.target, dead: false, bob: rand(0, TAU) };
      el._it = it;
      items.push(it);
      el.style.transform = `translate(${x}px,-50%)`;
    }
    // 序列用完后（只会发生在时限之后的装饰性补位）继续随机
    function refill() {
      const lastS = queue.length ? queue[queue.length - 1].s : (items.length ? items[items.length - 1].s : 0);
      queue.push({ s: lastS + plan.gapS * rand(0.9, 1.3), target: Math.random() < 0.4 });
    }
    function spawnDue(t, w) {
      if (!queue.length) refill();
      while (queue.length && queue[0].s <= t) {
        const sl = queue.shift();
        if (xAt(sl.s, t, w) > -80) spawn(sl, t, w);
        if (!queue.length) refill();
      }
    }
    // 开局：已经在传送带上的那几个
    spawnDue(0, W());
    function grab(it, cx, cy) {
      if (!it || it.dead) return;
      const r = beltWrap.getBoundingClientRect();
      if (cx != null) {
        const tong = h('span', 'mg-pk-tong', '🥢');
        tong.style.left = (cx - r.left) + 'px'; tong.style.top = (cy - r.top) + 'px';
        beltWrap.appendChild(tong);
        const an = anim(tong, [{ opacity: 1, transform: 'translate(-30%,-90%) rotate(-20deg)' }, { opacity: 0, transform: 'translate(-30%,-120%) rotate(0deg)' }], { duration: 380, fill: 'forwards' });
        if (an) an.onfinish = () => tong.remove(); else tong.remove();
      }
      if (it.target) {
        it.dead = true;
        caught++;
        sfx('pop');
        const g = it.el.textContent;
        it.el.classList.add('is-got');
        ctx.fly(it.el, bowl, g, () => {
          const c = h('span', '', g); caughtBox.appendChild(c);
          anim(bowl, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 200 });
        }, 40);
        it.el.style.visibility = 'hidden';
        show();
        if (caught >= need) ctx.finish(1 - 0.25 * wrong, wrong ? `夹错 ${wrong} 次` : '眼明手快！', 400);
      } else {
        it.dead = true;
        wrong++;
        sfx('bad');
        it.el.classList.add('is-wrong');
        shakeX(beltWrap);
        show();
      }
    }
    ctx.on(beltWrap, 'pointerdown', (e) => {
      if (!primary(e)) return;
      e.preventDefault();
      let el = e.target.closest && e.target.closest('.mg-pk-item');
      if (!el) {
        // 容错：没点中时，只吸附到附近的“需要的”食材（不会误罚）
        const r = beltWrap.getBoundingClientRect();
        const x = e.clientX - r.left;
        let best = null, bd = 48;
        items.forEach((it) => { if (it.dead || !it.target) return; const d = Math.abs(it.x + 32 - x); if (d < bd) { bd = d; best = it; } });
        const yMid = r.top + r.height / 2;
        if (best && Math.abs(e.clientY - yMid) < 70) el = best.el;
      }
      if (el && el._it) grab(el._it, e.clientX, e.clientY);
    });
    ctx.keys.press = () => {
      const cx = W() / 2;
      let best = null, bd = 60;
      items.forEach((it) => { if (it.dead) return; const d = Math.abs(it.x + 32 - cx); if (d < bd) { bd = d; best = it; } });
      if (best) grab(best, null, null);
    };
    ctx.loop((dt, t) => {
      const w = W();
      const v = w / travel;
      beltX -= v * dt;
      belt.style.backgroundPosition = `${beltX}px 0`;
      spawnDue(t, w);
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.x = xAt(it.s, t, w); // 按出场时刻精确定位（与规划一致，不受帧率/缩放影响）
        if (it.x < -80) { it.el.remove(); items.splice(i, 1); continue; }
        const bob = Math.sin(t * 8 + it.bob) * 2;
        it.el.style.transform = `translate(${it.x}px, calc(-50% + ${bob}px))`;
      }
    });
    ctx.timeLimit(T, () => ctx.finish(caught / need - 0.25 * wrong, `已夹 ${caught}/${need}`));
  };

  // ---------- bake 焗/蒸：进度自动走，食物由生→金黄→焦黑，点出炉 ----------
  TYPES.bake = function (ctx) {
    const p = ctx.p;
    const steam = isSteam(ctx.step);
    const E = effective(ctx.step, ctx.ease);
    const D = E.duration;
    const win = E.window;
    const MAX = 1.4;
    const box = h('div', 'mg-bake' + (steam ? ' is-steam' : ''));
    ctx.stage.appendChild(box);
    const fitBox = h('div', 'mg-fit'); box.appendChild(fitBox);
    const rig = ctx.fit(300, 240, fitBox);
    if (steam) {
      rig.innerHTML =
        '<div class="mg-st-wok"></div>' +
        '<div class="mg-st-basket"><div class="mg-st-body"></div><div class="mg-st-rim"><div class="mg-bk-item"></div></div></div>' +
        '<div class="mg-st-lid"></div>';
    } else {
      rig.innerHTML =
        '<div class="mg-oven"><div class="mg-oven-top"><i></i><i></i><b class="mg-oven-light"></b></div>' +
        '<div class="mg-oven-handle"></div>' +
        '<div class="mg-oven-win"><div class="mg-oven-glow"></div><i class="mg-rod t"></i><i class="mg-rod b"></i><div class="mg-oven-rack"></div><div class="mg-bk-item"></div></div></div>';
    }
    const itemEl = rig.querySelector('.mg-bk-item');
    itemEl.textContent = p.item;
    const glow = rig.querySelector('.mg-oven-glow');
    const rods = Array.from(rig.querySelectorAll('.mg-rod'));
    const meter = h('div', 'mg-bk-meter');
    meter.innerHTML = '<div class="mg-bk-track"><div class="mg-bk-burn"></div><div class="mg-bk-win"></div><div class="mg-bk-fill"></div><i class="mg-bk-ideal"></i></div><div class="mg-bk-lbl"><span>生</span><span>熟</span><span>焦</span></div>';
    const btn = h('button', 'btn btn-danger mg-bk-btn display', steam ? '出笼！' : '出炉！');
    btn.type = 'button';
    box.append(meter, btn);
    const fillEl = meter.querySelector('.mg-bk-fill');
    const winEl = meter.querySelector('.mg-bk-win');
    winEl.style.left = ((1 - win) / MAX * 100) + '%';
    winEl.style.width = (2 * win / MAX * 100) + '%';
    meter.querySelector('.mg-bk-ideal').style.left = (1 / MAX * 100) + '%';
    const burnEl = meter.querySelector('.mg-bk-burn');
    burnEl.style.left = ((1 + win) / MAX * 100) + '%';
    let prog = 0, smokeT = 0, done = false, dinged = false;
    ctx.count('');
    function filterFor(q) {
      if (q <= 1) {
        const t = q;
        return `brightness(${1.45 - 0.45 * t}) saturate(${0.25 + 0.95 * t}) sepia(${0.05 + 0.25 * t})`;
      }
      const t = clamp((q - 1) / 0.35, 0, 1);
      return `brightness(${1 - 0.72 * t}) saturate(${1.2 - 0.8 * t}) sepia(${0.3 + 0.6 * t}) contrast(${1 + 0.3 * t})`;
    }
    function take() {
      if (done) return;
      done = true;
      const dev = Math.abs(prog - 1);
      let s;
      if (dev <= win / 2) s = 1;
      else if (dev <= win) s = 1 - (dev - win / 2) / (win / 2) * 0.2;
      else s = 0.8 * Math.max(0, 1 - (dev - win) / 0.35);
      const txt = dev <= win ? (steam ? '刚刚蒸熟' : '金黄酥脆') : prog < 1 ? '还没熟' : (prog > 1.25 ? '焦了' : '有点过火');
      anim(itemEl, [{ transform: 'translate(-50%,0) scale(1)' }, { transform: 'translate(-50%,-26px) scale(1.25)' }], { duration: 260, fill: 'forwards', easing: 'ease-out' });
      btn.classList.add('is-press');
      sfx(dev <= win ? 'ding' : 'blip');
      ctx.finish(s, txt, 320);
    }
    ctx.on(btn, 'pointerdown', (e) => { if (primary(e)) { e.preventDefault(); markPtr(); take(); } });
    ctx.on(btn, 'click', (e) => { if (isKeyClick(e)) take(); });
    ctx.keys.press = take;
    ctx.loop((dt, t) => {
      prog += dt / D;
      fillEl.style.width = (Math.min(prog, MAX) / MAX * 100) + '%';
      itemEl.style.filter = filterFor(prog);
      const heat = clamp(prog, 0, 1.2);
      if (glow) glow.style.opacity = String(clamp(0.15 + heat * 0.7 + Math.sin(t * 7) * 0.05, 0, 1));
      rods.forEach((r) => { r.style.opacity = String(clamp(0.3 + heat * 0.7, 0, 1)); });
      if (!dinged && prog >= 1 - win) { dinged = true; fillEl.classList.add('is-win'); }
      if (prog > 1 + win) fillEl.classList.add('is-over');
      smokeT -= dt;
      if (smokeT <= 0) {
        if (steam) {
          smokeT = clamp(0.5 - prog * 0.35, 0.06, 0.5);
          burst(rig, rand(90, 210), 96, { n: 1, cls: prog > 1 + win ? 'mg-pt-steam is-dense' : 'mg-pt-steam', dist: 70, angle: -Math.PI / 2, spread: 0.35, dur: 900 });
        } else if (prog > 1.08) {
          smokeT = 0.14;
          burst(rig, rand(110, 190), 70, { n: 1, cls: 'mg-pt-smoke', dist: 70, angle: -Math.PI / 2, spread: 0.4, dur: 900 });
        } else smokeT = 0.2;
      }
      if (prog >= MAX) { done = true; sfx('bad'); ctx.finish(0, '烧焦了！', 300); }
    });
  };

  // ================= 运行器 =================
  function race(frame, p) { return Promise.race([p, frame.abortP]); }

  async function playStep(frame, step, i, n, opts) {
    step = step || {};
    const type = typeOf(step);
    const sc = new Scope();
    frame.sc.add(() => sc.destroy());
    frame.stage.innerHTML = '';
    frame.stage.className = 'mg-stage mg-t-' + type;
    frame.bar(1, false);
    frame.setCount('');
    const ctx = makeCtx(frame, sc, step, type, opts);
    frame.cur = ctx;
    frame.setPip(i, 'is-cur');
    // 用实际（已应用 ease）参数生成提示
    const shown = Object.assign({}, ctx.p);
    if (type === 'chop') shown.taps = ctx.N(Math.round(ctx.p.taps));
    if (type === 'stir') shown.turns = ctx.N(Math.round(ctx.p.turns));
    if (type === 'shake') shown.count = ctx.N(Math.round(ctx.p.count));
    if (type === 'pick') shown.need = ctx.N(Math.round(ctx.p.need));
    const hint = hintFor(type, shown, step);
    frame.setTip(hint);
    try { TYPES[type](ctx); } catch (e) {
      console.error('[Minigames] step setup failed', e);
      sc.destroy();
      frame.stage.innerHTML = '';
      return 0;
    }
    const label = (typeof step.label === 'string' && step.label) ? step.label : NAMES[type];
    await frame.intro(i, n, label, hint, type);
    if (frame.dead || frame.aborted) return 0;
    ctx.start();
    const res = await ctx.done;
    if (frame.dead || frame.aborted) return 0;
    frame.cur = null;
    frame.verdict(res.score, res.detail);
    frame.setPip(i, 'is-' + verdictOf(res.score)[0]);
    await frame.sc.wait(600);
    sc.destroy();
    frame.stage.innerHTML = '';
    frame.ov.className = 'mg-ov';
    frame.ov.innerHTML = '';
    return res.score;
  }

  async function runAll(container, steps, opts, meta) {
    if (!container || !container.appendChild) return null;
    opts = opts || {};
    const frame = createFrame(container, meta);
    try {
      const scores = [];
      for (let i = 0; i < steps.length; i++) {
        const r = await race(frame, playStep(frame, steps[i], i, steps.length, opts));
        if (r === ABORT || frame.aborted) return null;
        const s = Math.round(clamp(num(r, 0), 0, 1) * 1000) / 1000;
        scores.push(s);
        if (typeof opts.onStep === 'function') { try { opts.onStep(i, s); } catch (e) { console.error(e); } }
      }
      if (meta.final) {
        const avg = scores.reduce((a, b) => a + b, 0) / (scores.length || 1);
        frame.final(avg, meta.icon);
        const r = await race(frame, frame.sc.wait(1100));
        if (r === ABORT || frame.aborted) return null;
      }
      return scores;
    } catch (e) {
      console.error('[Minigames]', e);
      return null;
    } finally {
      frame.destroy();
    }
  }

  function runRecipe(container, recipe, opts) {
    recipe = recipe || {};
    opts = opts || {};
    let steps = Array.isArray(recipe.steps) ? recipe.steps.filter((s) => s && typeof s === 'object') : [];
    if (!steps.length) steps = [{ type: 'timing', label: '出锅' }];
    const meta = { title: opts.title || recipe.name || '做菜', icon: recipe.icon || '', total: steps.length, final: true };
    return runAll(container, steps, opts, meta).then((scores) => {
      if (!scores) return null;
      const score = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 1000) / 1000;
      return { score, grade: grade(score), steps: scores };
    });
  }

  function runStep(container, step, opts) {
    opts = opts || {};
    step = (step && typeof step === 'object') ? step : { type: 'chop' };
    const meta = { title: opts.title || step.label || NAMES[typeOf(step)], icon: opts.icon || '', total: 1, final: false };
    return runAll(container, [step], opts, meta).then((scores) => (scores ? scores[0] : null));
  }

  window.Minigames = {
    runRecipe,
    runStep,
    grade,
    describe,
    types: TYPES,
    setSound(on) { soundOn = !!on; },
    isSoundOn() { return soundOn; },
    cancel() { Array.from(active).forEach((f) => f.abort()); },
    pause() { paused = true; },
    resume() { paused = false; },
    isPaused() { return paused; },
    // 调试/测试用：实际生效参数（含 ease 与保底）、pick 出场序列规划
    _effective: effective,
    _pickPlan: pickPlan,
    _limits: LIM
  };
})();

