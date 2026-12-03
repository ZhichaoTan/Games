// The main button on short screens. A phone's browser leaves less height than the phone has (about 664 px in iPhone Safari,
// 548 px on a small iPhone), and the lobby is longer than that. So while the real main button is not all on the screen, the same
// button floats at the bottom of it. This checks, at several screen sizes and in both looks:
//   - the lobby's three tabs: a main button, the real one or the floating one, is all on the screen and can be pressed, the
//     floating one carries the real one's words, and the two are never shown together;
//   - the floating one leaves when the real one comes into sight and while a name is being typed;
//   - pressed without a name it asks for one where it can be read; on the Join tab without a code it goes to the code field;
//     pressed with a name it does what the real one does;
//   - a friend who opens an invite link for the first time: the button to join is on the screen with the room's code on it, and
//     a name followed by the keyboard's Enter key is enough to be in the room;
//   - the waiting room: no floating Start while Start is off, and with two or more players a Start is all on the screen;
//   - where the two-column lobby is shown there is no floating button at all.
// It needs the static server and the local PeerServer (see lib.js).
//   node match/dev/lobby.js [zh|en] [WxH,WxH...] [pal|mm|both]
const L = require('./lib');
const lang = process.argv[2] || 'zh';
const SIZES = (process.argv[3] || '390x664,375x548,360x670,390x844,430x932,768x1024,844x390,1280x800').split(',').map(x => x.split('x').map(Number));
const THEMES = (process.argv[4] || 'both') === 'both' ? ['pal', 'mm'] : [process.argv[4]];
const Q = theme => `?ph=127.0.0.1:9000&theme=${theme}`;
// what the page shows now: the real main button of this screen, the floating one, and which of them can be pressed
function look() {
  const box = e => { const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), h: r.height }; };
  const whole = q => q.h > 0 && q.t >= -1 && q.b <= innerHeight + 1 && q.l >= -1 && q.r <= innerWidth + 1;
  const fab = document.getElementById('fab'), fb = document.getElementById('fabBtn'), cs = getComputedStyle(fab);
  const scr = TTAPP.screen;
  const real = scr === 'room' ? document.querySelector('#roomActs .btn.gold') : scr === 'lobby' ? ['btnSolo', 'btnCreate', 'btnJoin'].map(id => document.getElementById(id)).find(e => e.getBoundingClientRect().height > 0) : null;
  const fq = box(fb), rq = real ? box(real) : null;
  // the floating one counts when it is switched on, has slid into place and is the top thing at its own middle
  const top = document.elementFromPoint((fq.l + fq.r) / 2, (fq.t + fq.b) / 2);
  const fabOn = fab.classList.contains('on') && cs.display !== 'none' && cs.visibility !== 'hidden';
  const err = document.getElementById('lobErr'), toast = document.getElementById('toast');
  return {
    scr, vh: innerHeight, fabOn, fabWhole: fabOn && whole(fq) && !!top && fb.contains(top), fabTxt: fb.textContent, fabBox: [fq.t, fq.b],
    real: !!real, realOff: !!real && real.disabled, realWhole: !!real && whole(rq), realTxt: real ? real.textContent : '', realBox: rq ? [rq.t, rq.b] : null,
    // what the page says is missing, where it can be read: the line at the top, or the line under the buttons when it is in sight
    said: (toast.hidden ? '' : toast.textContent) || (err.textContent && whole(box(err)) ? err.textContent : ''),
    focus: (document.activeElement && document.activeElement.id) || '',
  };
}
(async () => {
  const b = await L.launch();
  let bad = 0;
  for (const theme of THEMES) for (const [w, h] of SIZES) {
    const tag = `${theme}-${lang}-${w}x${h}`;
    const touch = w < 1000;
    const newCtx = () => b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch && w < 900 });
    const ctx = await newCtx();
    const p = await L.open(b, { lang, ctx, query: Q(theme) });
    const errs = [], notes = [];
    const see = async (ms, pg) => { await (pg || p).waitForTimeout(ms || 650); return (pg || p).evaluate(look); };
    const tab = k => p.evaluate(k => document.querySelector(`#tabs [data-tab="${k}"]`).click(), k);
    const top = () => p.evaluate(() => { document.getElementById('lobby').scrollTop = 0; });
    const blur = pg => (pg || p).evaluate(() => document.activeElement && document.activeElement.blur());
    // one main button, real or floating, is whole on the screen; never both at once, never neither
    const one = (s, where) => {
      if (!s.real) { errs.push(`${where}: no main button`); return '?'; }
      if (s.realOff) { errs.push(`${where}: the main button is off`); return '?'; }
      if (s.realWhole && s.fabOn) errs.push(`${where}: the real button is in sight (${s.realBox}) and the floating one is on as well`);
      if (!s.realWhole && !s.fabWhole) errs.push(`${where}: no main button whole on the screen (real ${s.realBox}, floating ${s.fabOn ? s.fabBox : 'off'}, screen ${s.vh})`);
      if (s.fabOn && !s.fabTxt.startsWith(s.realTxt)) errs.push(`${where}: the floating button says "${s.fabTxt}", the real one "${s.realTxt}"`);
      return s.realWhole ? 'real' : 'floating';
    };
    await p.waitForTimeout(1500);
    // ----- the lobby -----
    await tab('solo'); await top();
    let s = await see();
    const wide = await p.evaluate(() => getComputedStyle(document.getElementById('fab')).display === 'none');
    notes.push('solo ' + one(s, 'lobby, Solo'));
    if (wide && s.fabOn) errs.push('two-column lobby: the floating button is on');
    await L.shot(p, `lobby-${tag}`);
    for (const m of ['rush', 'versus', 'levels']) {
      await p.evaluate(m => document.querySelector(`#modes [data-m="${m}"]`).click(), m); await top();
      one(await see(350), 'lobby, Solo, ' + m);
    }
    await tab('host'); await top();
    s = await see(); notes.push('host ' + one(s, 'lobby, Host'));
    await tab('join'); await top();
    s = await see(); notes.push('join ' + one(s, 'lobby, Join'));
    // no code yet: the button goes to the code field and says what a code is
    await p.evaluate(f => document.getElementById(f ? 'fabBtn' : 'btnJoin').click(), s.fabOn); s = await see(400);
    if (s.scr !== 'lobby' || s.focus !== 'joinCode' || !s.said || s.fabOn) errs.push(`Join pressed without a code: screen ${s.scr}, focus "${s.focus}", said "${s.said}", floating ${s.fabOn ? 'on' : 'off'}`);
    await blur(); await see(2600);
    await tab('solo'); await top();
    s = await see();
    if (s.fabOn) {
      // the real button comes into sight: the floating one leaves
      await p.evaluate(() => { const e = document.getElementById('lobby'); e.scrollTop = e.scrollHeight; });
      s = await see(); if (s.fabOn || !s.realWhole) errs.push(`lobby, at the bottom: real ${s.realBox}, floating ${s.fabOn ? 'on' : 'off'}`);
      await top(); s = await see(); if (!s.fabWhole) errs.push('lobby, back at the top: the floating button did not come back');
      // typing a name: it leaves, and comes back afterwards
      await p.focus('#nick'); s = await see(); if (s.fabOn) errs.push('lobby, name field in use: the floating button is on');
      await blur(); s = await see(); if (!s.fabWhole) errs.push('lobby, name field left: the floating button did not come back');
      // no name: pressing it asks for one, where it can be read
      await p.fill('#nick', ''); await blur(); await see();
      await p.evaluate(() => document.getElementById('fabBtn').click()); s = await see(400);
      if (s.scr !== 'lobby' || s.focus !== 'nick' || !s.said) errs.push(`no name: screen ${s.scr}, focus "${s.focus}", said "${s.said}"`);
      // the name, then the keyboard's Enter key: the keyboard goes away and the button is back
      await p.keyboard.type(lang === 'zh' ? '阿超' : 'Zed'); await p.keyboard.press('Enter'); s = await see(2600);
      if (s.focus === 'nick' || !s.fabWhole) errs.push(`name and Enter: focus "${s.focus}", floating ${s.fabOn ? 'on' : 'off'}`);
      // with a name it does what the real one does: the level map opens, and it leaves
      await top(); await see(300);
      await p.evaluate(() => document.getElementById('fabBtn').click()); s = await see();
      if (s.scr !== 'map' || s.fabOn) errs.push(`pressed on the Solo tab: screen ${s.scr}, floating ${s.fabOn ? 'on' : 'off'}`);
      await p.evaluate(() => document.getElementById('mapBack').click()); s = await see();
      if (s.scr !== 'lobby') errs.push('back from the map: screen ' + s.scr);
    }
    // ----- the waiting room: the host alone -----
    await tab('host'); await top(); s = await see();
    await p.evaluate(f => document.getElementById(f ? 'fabBtn' : 'btnCreate').click(), s.fabOn);
    await L.waitFor(p, () => TTAPP.S && TTAPP.screen === 'room' && document.getElementById('overlay').hidden);
    s = await see(900);
    if (!s.realOff || s.fabOn) errs.push(`room, host alone: Start is ${s.realOff ? 'off' : 'on'}, floating ${s.fabOn ? 'on' : 'off'}`);
    // ----- a friend opens the invite link for the first time, on the same size of screen: no name yet -----
    const code = await p.evaluate(() => document.getElementById('roomCode').dataset.c);
    const ctx2 = await newCtx();
    const g = await L.open(b, { lang, ctx: ctx2, name: '', query: Q(theme), hash: '#' + code });
    let t = await see(1300, g);
    if (t.scr !== 'lobby') errs.push('invited: screen ' + t.scr);
    notes.push('invited ' + one(t, 'invited, no name'));
    if (t.fabOn && !t.fabTxt.includes(code)) errs.push(`invited: the floating button says "${t.fabTxt}", the code is ${code}`);
    await L.shot(g, `lobby-invited-${tag}`);
    await g.evaluate(f => document.getElementById(f ? 'fabBtn' : 'btnJoin').click(), t.fabOn); t = await see(400, g);
    if (t.scr !== 'lobby' || t.focus !== 'nick' || !t.said) errs.push(`invited, pressed without a name: screen ${t.scr}, focus "${t.focus}", said "${t.said}"`);
    await g.keyboard.type(lang === 'zh' ? '小林' : 'Lin'); await g.keyboard.press('Enter');
    await L.waitFor(g, () => TTAPP.screen === 'room' && document.getElementById('overlay').hidden, null, 15000).catch(() => {});
    t = await see(500, g);
    if (t.scr !== 'room' || t.fabOn) errs.push(`invited, name and Enter: screen ${t.scr}, floating ${t.fabOn ? 'on' : 'off'}`);
    // ----- the host with one guest, then with every seat taken -----
    await L.waitFor(p, () => { const e = document.querySelector('#roomActs .btn.gold'); return e && !e.disabled; }, null, 8000).catch(() => {});
    s = await see(900); notes.push('room ' + one(s, 'room, one guest'));
    await p.evaluate(() => document.querySelectorAll('#seats4 [data-add]').forEach(e => e.click()));
    s = await see(900); notes.push('full ' + one(s, 'room, every seat taken'));
    await L.shot(p, `lobby-room-${tag}`);
    // Start, by the button that shows: the round begins for both and the floating one is gone
    await p.evaluate(f => (f ? document.getElementById('fabBtn') : document.querySelector('#roomActs .btn.gold')).click(), s.fabOn);
    await L.waitFor(p, () => TTAPP.screen === 'game', null, 8000).catch(() => {});
    await L.waitFor(g, () => TTAPP.screen === 'game', null, 8000).catch(() => {});
    s = await see(500); t = await see(100, g);
    if (s.scr !== 'game' || s.fabOn || t.scr !== 'game' || t.fabOn) errs.push(`Start pressed: host on ${s.scr}, floating ${s.fabOn ? 'on' : 'off'}; guest on ${t.scr}, floating ${t.fabOn ? 'on' : 'off'}`);
    if (errs.length) bad++;
    console.log(tag.padEnd(18), notes.join(', ').padEnd(86), errs.length ? '<<< ' + errs.join('; ') : 'ok');
    bad += L.report(p, g);
    await ctx.close(); await ctx2.close();
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAILED', e); process.exit(1); });
