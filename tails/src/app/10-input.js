/* Steering: tilt of the phone, a finger that drags, or keys. Jump, dash and item come from taps and keys.
   In.steer is -1 (left) .. 1 (right). */
(function () {
  'use strict';
  const { clamp } = TT, PI = Math.PI, D = PI / 180, sin = Math.sin, cos = Math.cos;
  const In = TT.In = { steer: 0, roll: 0, mode: '', jump: 0, down: 0, at: 0, dash: 0, item: 0, skill: 0, live: 0, on: false, seen: 0, touch: matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 1, keys: {} };
  /* an iPad calls itself a Mac, but a Mac has no touch screen */
  In.pad = /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (In.pad) for (const k of ['sub', 'hold', 'mWake', 'cTilt', 'tiltT', 'tiltD', 'tiltAsk', 'flatD']) { const w = TT.T.D[k]; if (w) TT.T.D[k] = [w[0].replace(/手机/g, '平板'), w[1].replace(/phone/g, 'iPad')]; }
  /* ---- tilt. The pull of the earth in the phone's own space (x right, y up the screen, z out of the screen), turned with the screen */
  let g = null, g0 = null, X0 = null, want = false, last = 0, fix = 0;
  /* how far the screen is turned against the sensor (0, 90, 180, 270). The old window.orientation comes first: it goes with the sensor everywhere.
     screen.orientation.angle does not on Apple's devices: an iPad counts from its long side down (0 lying, 90 upright) while its sensor counts from the short side, and an iPhone counts the other way round */
  const ang = () => { const o = screen.orientation, w = window.orientation; let a = 0; if (typeof w === 'number') a = w; else if (o && typeof o.angle === 'number') a = !In.needsAsk() ? o.angle : /^portrait/.test(o.type) === (o.angle % 180 === 90) ? 90 - o.angle : -o.angle; return (a + fix + 720) % 360; };
  const rot = ([x, y, z], a) => a === 90 ? [-y, x, z] : a === 270 ? [y, -x, z] : a === 180 ? [-x, -y, z] : [x, y, z];
  In.gravity = (b, c, a) => { const B = b * D, C = c * D; return rot([cos(B) * sin(C), -sin(B), -cos(B) * cos(C)], a); };
  const heard = e => { if (e.beta === null || e.gamma === null || e.beta === undefined) return; const n = In.gravity(e.beta, e.gamma, ang()), t = performance.now(); if (!g || t - last > 400) g = n; else { const k = 1 - Math.exp(-(t - last) / 22); for (let i = 0; i < 3; i++) g[i] += (n[i] - g[i]) * k; } last = t; In.seen++; };
  /* how the phone is held now counts as straight */
  In.level = () => {
    if (!g) return false; const l = Math.hypot(...g) || 1;
    /* the earth clearly pulls to the side of the screen instead of down: then the device tells a wrong turn, and what is felt counts */
    if (Math.hypot(g[0], g[1]) > .5 * l && Math.abs(g[0]) > 1.75 * Math.abs(g[1])) { const a = g[0] > 0 ? 270 : 90; fix = (fix + a) % 360; g = rot(g, a); }
     g0 = g.map(v => v / l); let x = [1 - g0[0] * g0[0], -g0[0] * g0[1], -g0[0] * g0[2]]; const q = Math.hypot(...x); if (q < .25) return false; X0 = x.map(v => v / q); return true; };
  In.tilt = () => { if (!g || !X0) return 0; const l = Math.hypot(...g) || 1; return Math.asin(clamp((g[0] * X0[0] + g[1] * X0[1] + g[2] * X0[2]) / l, -1, 1)); };
  In.fresh = () => performance.now() - last < 700;
  In.listen = () => { if (want) return; want = true; addEventListener('deviceorientation', heard); };
  In.needsAsk = () => typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  /* call inside a tap. Gives 'ok', 'denied' or 'none' (this device sends no tilt) */
  In.ask = async () => { try { if (In.needsAsk()) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return 'denied'; } } catch (e) { return 'denied'; } if (typeof DeviceOrientationEvent === 'undefined') return 'none'; In.listen(); const n = In.seen; for (let i = 0; i < 60; i++) { await new Promise(z => setTimeout(z, 50)); if (In.seen > n + 1) return 'ok'; } return 'none'; };
  const turned = () => { if (g) g = rot(g, (360 - fix) % 360); fix = 0; if (In.on) In.level(); };
  addEventListener('orientationchange', () => { setTimeout(turned, 350); }); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', () => setTimeout(turned, 350));
  /* ---- finger: the first touch steers like a stick around the place where it started, a short tap jumps */
  let drag = null, dragX = 0;
  In.bind = el => {
    const down = e => { if (!In.on || e.target.closest('button,a,input')) return; e.preventDefault(); const t = In.at = performance.now(); In.down = 1; if (In.mode === 'touch') { if (!drag) { drag = { id: e.pointerId, x: e.clientX, t, m: 0 }; dragX = 0; return; } In.jump = 1; return; } In.jump = 1; };
    const move = e => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x, R = clamp(innerWidth * .17, 46, 92); drag.m = Math.max(drag.m, Math.abs(d)); if (Math.abs(d) > R) drag.x = e.clientX - Math.sign(d) * R; dragX = clamp(d / R, -1, 1); };
    const up = e => { if (!drag || e.pointerId !== drag.id) return; if (performance.now() - drag.t < 280 && drag.m < 16) In.jump = 1; drag = null; dragX = 0; };
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('touchstart', e => { if (In.on && !e.target.closest('button,a,input') && e.cancelable) e.preventDefault(); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault());
  };
  /* ---- keys */
  const L = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, J = { Space: 1, ArrowUp: 1, KeyW: 1 }, A = { ShiftLeft: 1, ShiftRight: 1, KeyX: 1, KeyK: 1 }, I = { KeyZ: 1, KeyE: 1, KeyL: 1, Enter: 1 }, K = { KeyC: 1, KeyQ: 1, KeyJ: 1 };
  addEventListener('keydown', e => { if (!In.on || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName)) return; const c = e.code; if (L[c]) { In.keys[L[c]] = 1; In.used = 'keys'; e.preventDefault(); } else if (J[c]) { if (!e.repeat) { In.jump = In.down = 1; In.at = performance.now(); } In.used = 'keys'; e.preventDefault(); } else if (A[c]) { if (!e.repeat) In.dash = 1; e.preventDefault(); } else if (I[c]) { if (!e.repeat) In.item = 1; e.preventDefault(); } else if (K[c]) { if (!e.repeat) In.skill = 1; e.preventDefault(); } });
  addEventListener('keyup', e => { if (L[e.code]) In.keys[L[e.code]] = 0; }); addEventListener('blur', () => { In.keys = {}; drag = null; dragX = 0; });
  let ks = 0; In.usesKeys = () => In.used === 'keys' || (!In.touch && In.mode !== 'tilt');
  /* once for every picture */
  In.step = (dt, sense) => {
    const k = (In.keys.r ? 1 : 0) - (In.keys.l ? 1 : 0); ks = k ? TT.damp(ks, k, 10, dt) : TT.damp(ks, 0, 16, dt); let s = 0, roll = 0; if (In.mode === 'tilt') { roll = In.tilt(); const full = 24 * D / (sense || 1), dead = 1.1 * D, a = Math.max(0, Math.abs(roll) - dead) / (full - dead); s = Math.sign(roll) * Math.min(1, Math.pow(a, 1.12)); } else if (In.mode === 'touch') s = Math.sign(dragX) * Math.pow(Math.abs(dragX), 1.15); if (Math.abs(ks) > .02) s = ks; In.steer = clamp(s, -1, 1); In.roll = roll; In.live = TT.damp(In.live, In.steer, 18, dt); return In.steer;
  };
  /* the start of a race asks this once for every picture: has somebody tapped? Gives how many seconds ago the finger came down, or -1. Who steers with a finger may also put it down only to steer: that counts when it came just in time, which hit(seconds) says, else not before it is lifted again as a tap */
  In.press = hit => { const s = (performance.now() - In.at) / 1000, yes = In.jump || In.down && hit(s); In.down = 0; if (!yes) return -1; In.jump = 0; if (drag) drag.m = 99; return s; };
  In.take = k => { const v = In[k]; In[k] = 0; return v; }; In.clear = () => { In.jump = In.down = In.dash = In.item = In.skill = 0; In.keys = {}; drag = null; dragX = 0; ks = 0; };
})();
