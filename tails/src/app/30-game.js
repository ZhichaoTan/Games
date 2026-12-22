/* The game loop: one scene at a time (lobby or race) gets every picture. Also the picture quality, the curtain between scenes, and what is loaded. */
(function () {
  'use strict';
  const { clamp, lerp, damp } = TT, St = TT.Store, In = TT.In, UI = TT.UI, h = TT.h, F = TT.Files;
  const G = TT.G = { V: null, scene: null, last: 0, t: 0, worlds: {}, still: false };
  /* ---- quality. Starts from a guess, steps down when pictures come too slowly. A phone that is held at 30 pictures a second (power saving) is left alone */
  const Q = G.Q = { n: 0, sum: 0, bad: 0, off: 0, was: -1, base: 0 };
  Q.guess = () => { const g = G.V.r.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'), n = d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; Q.gpu = n; if (/swiftshader|llvmpipe|software/i.test(n)) return 0; if (!In.touch) return /Intel(?!.*(Iris|Arc))/i.test(n) ? 2 : 3; if (/Mali-(4|T)|Mali-G(31|51|52|57)|Adreno.*? [3-5]\d\d|PowerVR/i.test(n)) return 1; return (/Apple/i.test(n) && window.devicePixelRatio >= 3) || /Adreno.*? (7[3-9]\d|8\d\d)|Mali-G(7[1-9]\d|9\d\d)|Immortalis|Xclipse 9[4-9]0/i.test(n) ? 3 : 2; };
  Q.set = q => { G.V.quality(q); Q.n = Q.sum = Q.bad = 0; };
  Q.start = () => { const o = St.s.opts; Q.set(o.q >= 0 ? o.q : St.s.autoQ === undefined ? Q.guess() : St.s.autoQ); Q.off = o.q >= 0 ? 1 : 0; };
  Q.feed = ms => { if (Q.off || ms > 160) return; Q.sum += ms; if (++Q.n < 50) return; const m = Q.sum / Q.n; Q.n = Q.sum = 0; Q.ms = m; if (Q.was >= 0) { const w = Q.was; Q.was = -1; if (m > Q.base * .94) { if (Math.abs(m - 33.3) < 2.2) { Q.set(w); Q.off = 1; return; } } } Q.bad = m > 21.5 ? Q.bad + 1 : 0; if (Q.bad >= 2 && G.V.qi > 0) { Q.was = G.V.qi; Q.base = m; Q.set(G.V.qi - 1); if (Math.abs(m - 33.3) > 2.2) { St.s.autoQ = G.V.qi; St.save(); } } };
  /* ---- the loop */
  G.loop = now => {
    requestAnimationFrame(G.loop); const raw = now - G.last; G.last = now; if (document.hidden || !G.scene || G.still) return; const dt = clamp(raw / 1000, .001, .066); G.t += dt; if (raw < 400) Q.feed(raw); In.step(dt, St.s.opts.sense); G.scene.frame(dt);
  };
  G.fit = () => { const w = innerWidth, hh = G.cv.clientHeight || innerHeight; if (!G.V || (w === G.w && hh === G.h)) return; G.w = w; G.h = hh; G.V.size(w, hh, window.devicePixelRatio || 1); document.documentElement.classList.toggle('wide', w > hh); if (G.scene && G.scene.fit) G.scene.fit(); };
  G.start = cv => {
    G.cv = cv; const V = G.V = new TT.View(cv, { w: innerWidth, h: cv.clientHeight || innerHeight, q: 1, dpr: window.devicePixelRatio || 1 }); Q.start(); G.fit(); addEventListener('resize', G.fit); if (window.visualViewport) visualViewport.addEventListener('resize', G.fit); setInterval(G.fit, 700);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.still = true; St.now(); setTimeout(() => location.reload(), 600); }); In.bind(document.body); requestAnimationFrame(t => { G.last = t; G.loop(t); }); return V;
  };
  /* ---- the curtain: a round opening that closes on the animal and opens again */
  let cur = null; const iris = () => cur || (cur = document.body.appendChild(h('div#iris', h('i'), h('div.iload', h('div.steps', [0, 1, 2, 3, 4].map(() => h('b', { html: TT.icon.paw }))), h('p')))));
  G.shut = async (x, y) => { const e = iris(); e.style.setProperty('--x', (x === undefined ? 50 : x) + '%'); e.style.setProperty('--y', (y === undefined ? 45 : y) + '%'); e.classList.add('on'); void e.offsetWidth; e.classList.add('in'); TT.snd('swipe'); await TT.wait(420); };
  G.open = async (x, y) => { const e = iris(); e.classList.remove('busy'); if (x !== undefined) { e.style.setProperty('--x', x + '%'); e.style.setProperty('--y', y + '%'); } await TT.wait(30); e.classList.remove('in'); await TT.wait(440); if (!e.classList.contains('in')) e.classList.remove('on'); };
  /* runs a job behind the closed curtain; says what is going on when it takes long */
  G.behind = async (job, text, at) => { await G.shut(...(at || [])); G.still = true; const e = iris(); e.querySelector('p').textContent = text || TT.T('loadW'); const w = setTimeout(() => e.classList.add('busy'), 500); try { for (;;) { try { await job(); break; } catch (er) { console.log('load', er && er.stack || er); clearTimeout(w); e.classList.add('busy'); e.querySelector('p').textContent = TT.T('loadErr'); await new Promise(ok => { e.onclick = ok; }); e.onclick = null; e.querySelector('p').textContent = text || TT.T('loadW'); } } } finally { clearTimeout(w); G.still = false; G.last = performance.now(); } await G.open(50, 42); };
  TT.wait = ms => new Promise(z => setTimeout(z, ms));
  /* ---- loading */
  const js = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error(u)); document.head.appendChild(s); });
  G.world = async n => { if (!TT.WORLDS || !TT.WORLDS[n]) await js(F.root + 'src/worlds/' + n + '.js'); return G.worlds[n] = G.worlds[n] || await F.world(n); };
  G.hasWorld = n => !!(TT.WORLDS && TT.WORLDS[n]);
  /* the animals of a race: those that are here already are used first when the line is slow */
  G.cast = async (list, ms) => { const all = Promise.all(list.map(q => F.animal(q.kind, q.coat))); if (!ms) return all; let late = 0; const r = await Promise.race([all, TT.wait(ms).then(() => { late = 1; return null; })]); return late ? null : r; };
  /* quietly fetches the rest while somebody looks around the lobby */
  G.fetchRest = async () => { for (const k of ['shiba', 'corgi', 'cat', 'bunny', 'lamb', 'redpanda', 'capybara', 'pig']) { try { await F.animal(k, St.coat(k)); } catch (e) { return; } await TT.wait(120); } };
  /* pays out once: a screen wake lock, because nobody touches the screen while tilting */
  let lock = null; G.awake = async on => { try { if (on && navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G.scene && G.scene.wake) G.awake(true); });
})();
