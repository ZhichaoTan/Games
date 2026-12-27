/* node tails/dev/tiltpad.js [pad|phone|ask|no]   tilting on an iPad and an iPhone. Apple tells the turn of the screen in its own way:
   an iPad says 90 when it stands upright and 0 when it lies on its long side; an iPhone counts the other way round than its sensor.
   Checks steering for every way of holding, the question for the sensor, and a sensor that starts late. OLD=<file> puts another app.js in. Server on 8080 at the repo root. */
const { chromium } = require('playwright'), fs = require('fs'), D = Math.PI / 180, PIC = process.env.PIC, W = process.argv[2] || '';
const UA = { pad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15', phone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' };
const pose = (back, turn, roll) => {
  const c = Math.cos(roll * D), s = Math.sin(roll * D), y0 = -Math.sin(back * D), x = -y0 * s, y = y0 * c, z = -Math.cos(back * D);
  const d = turn === 90 ? [y, -x, z] : turn === 270 ? [-y, x, z] : turn === 180 ? [-x, -y, z] : [x, y, z]; let B = Math.asin(Math.max(-1, Math.min(1, -d[1]))), C = Math.atan2(d[0], -d[2]);
  if (Math.abs(C) > Math.PI / 2) { C -= Math.sign(C) * Math.PI; B = Math.PI - B; if (B > Math.PI) B -= 2 * Math.PI; } return { alpha: 10, beta: B / D, gamma: C / D };
};
/* name, what screen.orientation says, what window.orientation says (null: not there), how far it is really turned */
const pad = [['upright', 90, 'portrait-primary', 0, 0], ['long side down', 0, 'landscape-primary', 90, 90], ['other long side down', 180, 'landscape-secondary', -90, 270], ['upside down', 270, 'portrait-secondary', 180, 180]];
const phone = [['upright', 0, 'portrait-primary', 0, 0], ['on its side', 270, 'landscape-secondary', 90, 90], ['on its other side', 90, 'landscape-primary', -90, 270]];
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (kind, ctl, o = {}) => {
    const c = await b.newContext({ viewport: kind === 'pad' ? { width: 820, height: 1106 } : { width: 390, height: 664 }, hasTouch: true, isMobile: true, userAgent: UA[kind], locale: 'zh-CN' }), p = await c.newPage(); p.on('pageerror', e => say(0, 'PAGEERR ' + e.message));
    if (process.env.OLD) await p.route(/tails\/app\.js/, r => r.fulfill({ body: fs.readFileSync(process.env.OLD, 'utf8'), contentType: 'text/javascript' }));
    await p.addInitScript(([ctl, o]) => {
      localStorage.setItem('mh_tl_save', JSON.stringify({ v: 1, animal: 'pig', coat: {}, wear: {}, own: {}, snacks: 0, medals: {}, best: {}, far: {}, level: 0, met: {}, taught: 1, races: 2, last: '', opts: { ctl, quality: 0 } }));
      Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 }); window.TOLD = { angle: o.angle, type: o.type, win: o.win }; window.ASKED = 0; const S = ScreenOrientation.prototype; Object.defineProperty(S, 'angle', { get: () => TOLD.angle }); Object.defineProperty(S, 'type', { get: () => TOLD.type });
      Object.defineProperty(window, 'orientation', { get: () => TOLD.win === null ? undefined : TOLD.win, configurable: true });
      DeviceOrientationEvent.requestPermission = async () => { ASKED++; if (!navigator.userActivation.isActive) throw new Error('NotAllowedError'); await new Promise(z => setTimeout(z, 80)); if (o.answer !== 'denied') setTimeout(() => { window.LIVE = 1; }, o.late || 0); return o.answer || 'granted'; };
      setInterval(() => { if (window.LIVE && window.POSE) dispatchEvent(new DeviceOrientationEvent('deviceorientation', window.POSE)); }, 16);
    }, [ctl, Object.assign({ angle: kind === 'pad' ? 90 : 0, type: 'portrait-primary', win: 0 }, o)]);
    await p.goto('http://127.0.0.1:' + (process.env.PORT || 8080) + '/tails/'); await p.waitForFunction("document.documentElement.classList.contains('up')", null, { timeout: 60000 }); await p.evaluate(q => { window.POSE = q; TT.G.V.render = () => {}; }, pose(50, 0, 0)); return p;
  };
  const go = async p => { await p.tap('#home .go'); await p.waitForSelector('.veil.on .btn.go'); await p.waitForTimeout(400); await p.tap('.veil.on .btn.go'); };
  const race = p => p.waitForFunction('TT.G.scene && TT.G.scene.race && TT.G.scene.race.t > .3', null, { timeout: 40000 });
  const steer = async (p, name, list) => { for (const [n, angle, type, win, turn, back = 50] of list) for (const roll of [0, 14, -14]) {
    if (!roll) { await p.evaluate(([t, q]) => { window.TOLD = t; window.POSE = q; dispatchEvent(new Event('orientationchange')); }, [{ angle, type, win }, pose(back, turn, 0)]); await p.waitForTimeout(700); } else { await p.evaluate(q => { window.POSE = q; }, pose(back, turn, roll)); await p.waitForTimeout(400); }
    const v = await p.evaluate('TT.In.steer'); say(roll ? v * roll > 1.5 : Math.abs(v) < .08, `${name}, ${n}, ${roll ? roll > 0 ? 'right' : 'left' : 'straight'}: ${v.toFixed(2)}`); } };
  for (const [kind, list] of [['pad', pad], ['phone', phone]]) { if (W && W !== kind) continue;
    const p = await open(kind, 'tilt'); await go(p); await race(p); say(await p.evaluate("TT.In.mode === 'tilt' && ASKED === 1"), kind + ': asked inside the tap, tilting is on'); await p.evaluate('TT.G.scene.race.R.forEach(r => { r.bot = null; }), TT.G.scene.race.T.things.forEach(t => { t.s = -900; })');
    await steer(p, kind, list); await steer(p, kind + ' without window.orientation', list.map(q => q.map((v, i) => i === 3 ? null : v))); await steer(p, kind + ' held low', list.map(q => [...q, 25]));
    await steer(p, kind + ' that tells nothing right', list.filter(q => q[4] === 90 || q[4] === 270).map(q => [q[0], 0, 'portrait-primary', 0, q[4]])); await p.context().close();
  }
  if (!W || W === 'ask' || W === 'no') {
  if (W !== 'no') { const p = await open('pad', 'tilt', { late: 2000 }); await go(p); await race(p); say(await p.evaluate("TT.In.mode === 'tilt'"), 'sensor starts 2 s late: tilting is on'); await p.context().close(); }
  if (W !== 'no') { const p = await open('pad', 'touch'); await go(p); await p.waitForSelector('.tiltq.on'); if (PIC) { await p.waitForTimeout(600); await p.screenshot({ path: PIC }); } console.log('    ' + (await p.innerText('.tiltq')).replace(/\s*\n\s*/g, ' | ')); await p.tap('.tiltq .btn.go'); await race(p); say(await p.evaluate("TT.In.mode === 'tilt' && TT.Store.s.opts.ctl === 'tilt'"), 'finger was kept from before: asked once more, tilting is on'); await p.context().close(); }
  { const p = await open('pad', '', { answer: 'denied' }); await go(p); await p.waitForSelector('.tiltq.on'); await p.tap('.tiltq .btn.go'); await race(p); say(await p.evaluate("TT.In.mode === 'touch' && TT.Store.s.opts.ctl !== 'touch'"), 'not allowed: finger for now, not kept'); await p.context().close(); }
  }
  await b.close(); console.log(bad ? bad + ' wrong' : 'all right'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
