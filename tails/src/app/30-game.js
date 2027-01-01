/* The game loop: one scene at a time (lobby or race) gets every picture. Also the picture quality, the curtain between scenes, and what is loaded. */
(function () {
  'use strict';
  const { clamp, lerp, damp } = TT, St = TT.Store, In = TT.In, UI = TT.UI, h = TT.h, F = TT.Files;
  const G = TT.G = { V: null, scene: null, last: 0, t: 0, worlds: {}, still: false };
  /* ---- quality. Starts from a guess, steps down when pictures come too slowly. A phone that is held at 30 pictures a second (power saving) is left alone */
  const Q = G.Q = { n: 0, sum: 0, bad: 0, lag: 0, off: 0, was: -1, base: 0, half: 0 };
  Q.guess = () => { const g = G.V.r.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'), n = d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; Q.gpu = n; if (/swiftshader|llvmpipe|software/i.test(n)) return 0; if (!In.touch) return /Intel(?!.*(Iris|Arc))/i.test(n) ? 2 : 3; if (/Mali-(4|T)|Mali-G(31|51|52|57)|Adreno.*? [3-5]\d\d|PowerVR/i.test(n)) return 1; return 2; /* a phone could often draw the best picture, but it gets hot after a few minutes */ };
  Q.set = q => { G.V.quality(q); Q.n = Q.sum = Q.bad = 0; };
  Q.start = () => { const o = St.s.opts; Q.set(o.q >= 0 ? o.q : St.s.autoQ === undefined ? Q.guess() : St.s.autoQ); Q.off = o.q >= 0 ? 1 : 0; };
  /* ms = time since the last picture, base = what it should be. Steps down when it is too slow on the whole, or uneven */
  Q.feed = (ms, base) => {
    if (Q.off || ms > 160) return; if (base !== Q.b0) { Q.b0 = base; Q.n = Q.sum = Q.lag = 0; } Q.sum += ms; if (ms > base * 1.55) Q.lag++; if (++Q.n < 60) return; const m = Q.sum / Q.n, lag = Q.lag / Q.n; Q.n = Q.sum = Q.lag = 0; Q.ms = m;
    /* a simpler picture did not help, and it is exactly 30 a second: the phone itself holds it there to save power */
    if (Q.was >= 0) { const w = Q.was; Q.was = -1; if (m > Q.base * .94 && Math.abs(m - 33.3) < 2.2) { Q.set(w); Q.half = 1; return; } }
    Q.bad = m > base * 1.29 || lag > .22 ? Q.bad + 1 : 0; if (Q.bad < 2) return; if (G.V.qi > 0) { Q.was = G.V.qi; Q.base = m; Q.set(G.V.qi - 1); if (Math.abs(m - 33.3) > 2.2) { St.s.autoQ = G.V.qi; St.save(); } } else Q.half = 1; /* the simplest picture is still too much: an even 30 looks better than an uneven 45 */
  };
  /* how often a picture is drawn: 60 times a second in a race; 30 where nobody steers (lobby, rooms, results), except shortly after a touch; 30 everywhere when power is saved. A screen that shows 120 a second must not make the phone work twice as hard */
  let touched = -1e4; for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(n, () => { touched = performance.now(); }, { passive: true, capture: true });
  const half = now => St.s.opts.eco || Q.half || (((!G.scene.race && !G.scene.flat && !(G.scene.lively && G.scene.lively())) || (G.scene.shown && !(G.scene.pod && !G.scene.pod.done))) && now - touched > 1800);
  /* ---- the loop */
  G.loop = now => {
    requestAnimationFrame(G.loop); if (document.hidden || !G.scene || G.still) { G.last = now; return; } const h2 = half(now), raw = now - G.last; if (raw < (h2 ? 27 : 10.8)) return; G.last = now; const dt = clamp(raw / 1000, .001, .066); G.t += dt; if (raw < 400 && !G.scene.flat) Q.feed(raw, h2 ? 33.3 : 16.7); const sc = G.scene; try { In.step(dt, St.s.opts.sense); sc.frame(dt); fails = 0; } catch (e) { G.trip(sc, e); }
  };
  /* one picture went wrong: the next one goes on. When it goes wrong again and again, or the results do not come, the game goes back to the lobby instead of standing still */
  let fails = 0; G.trip = (sc, e) => {
    if (!fails) console.log('frame', e && e.stack || e); fails++; for (const q of [sc.race, sc.g]) if (q && q.ev) q.ev.length = 0; if (sc.race) sc.acc = 0; if (sc instanceof TT.Lobby || sc.tripped || TT.starting || G.scene !== sc) return;
    if (fails > 40 || ((sc.shown || sc.flat && sc.ph === 'over') && !sc.box && !sc.pod)) { sc.tripped = 1; try { St.save(); } catch (x) {} TT.toLobby(() => UI.note(TT.T('oops'), 4200)); }
  };
  G.fit = () => { const w = innerWidth, hh = G.cv.clientHeight || innerHeight; if (!G.V || (w === G.w && hh === G.h)) return; G.w = w; G.h = hh; G.V.size(w, hh, window.devicePixelRatio || 1); document.documentElement.classList.toggle('wide', w > hh); if (G.scene && G.scene.fit) G.scene.fit(); };
  G.start = cv => {
    G.cv = cv; const V = G.V = new TT.View(cv, { w: innerWidth, h: cv.clientHeight || innerHeight, q: 1, dpr: window.devicePixelRatio || 1, calm: In.touch }); Q.start(); G.fit(); addEventListener('resize', G.fit); if (window.visualViewport) visualViewport.addEventListener('resize', G.fit); setInterval(G.fit, 700);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.still = true; St.now(); setTimeout(() => location.reload(), 600); }); In.bind(document.documentElement); requestAnimationFrame(t => { G.last = t; G.loop(t); }); return V;
  };
  /* ---- the curtain: a round opening that closes on the animal and opens again */
  let cur = null; const iris = () => cur || (cur = document.body.appendChild(h('div#iris', h('i'), h('div.iload', h('div.steps', [0, 1, 2, 3, 4].map(() => h('b', { html: TT.icon.paw }))), h('p')))));
  G.shut = async (x, y) => { const e = iris(); e.style.setProperty('--x', (x === undefined ? 50 : x) + '%'); e.style.setProperty('--y', (y === undefined ? 45 : y) + '%'); e.classList.add('on'); void e.offsetWidth; e.classList.add('in'); TT.snd('swipe'); await TT.wait(420); };
  G.open = async (x, y) => { const e = iris(); e.classList.remove('busy'); if (x !== undefined) { e.style.setProperty('--x', x + '%'); e.style.setProperty('--y', y + '%'); } await TT.wait(30); e.classList.remove('in'); await TT.wait(440); if (!e.classList.contains('in')) e.classList.remove('on'); };
  /* runs a job behind the closed curtain; says what is going on when it takes long */
  G.behind = async (job, text, at) => { await G.shut(...(at || [])); /* the map must not stay on top of what comes */ const mp = UI.$('#map'); if (mp && mp.shut) mp.shut(); G.still = true; const e = iris(); e.querySelector('p').textContent = text || TT.T('loadW'); const w = setTimeout(() => e.classList.add('busy'), 500); try { for (;;) { try { await job(); F.trim(); break; } catch (er) { console.log('load', er && er.stack || er); clearTimeout(w); e.classList.add('busy'); e.querySelector('p').textContent = TT.T('loadErr'); await new Promise(ok => { e.onclick = ok; }); e.onclick = null; e.querySelector('p').textContent = text || TT.T('loadW'); } } } finally { clearTimeout(w); G.still = false; G.last = performance.now(); } await G.open(50, 42); };
  TT.wait = ms => new Promise(z => setTimeout(z, ms));
  /* ---- loading */
  const js = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error(u)); document.head.appendChild(s); });
  G.world = async n => { if (!TT.WORLDS || !TT.WORLDS[n]) await js(F.root + 'src/worlds/' + n + '.js'); const w = G.worlds[n] = G.worlds[n] || await F.world(n); F.used(w.tex.road, w.tex.land, w.tex.roadN, w.tex.landN); return w; };
  G.hasWorld = n => !!(TT.WORLDS && TT.WORLDS[n]);
  /* the animals of a race: those that are here already are used first when the line is slow */
  G.cast = async (list, ms) => { const all = Promise.all(list.map(q => F.animal(q.kind, q.coat))); if (!ms) return all; let late = 0; const r = await Promise.race([all, TT.wait(ms).then(() => { late = 1; return null; })]); return late ? null : r; };
  /* quietly fetches the rest while somebody looks around the lobby */
  G.fetchRest = async () => { for (const k of TT.KINDLIST.filter(k => St.has(k))) { try { await F.animal(k, St.coat(k)); } catch (e) { return; } await TT.wait(120); } };
  /* pays out once: a screen wake lock, because nobody touches the screen while tilting */
  let lock = null; G.awake = async on => { try { if (on && navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G.scene && G.scene.wake) G.awake(true); });
})();
