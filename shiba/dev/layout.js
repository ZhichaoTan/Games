// The game screen at several screen sizes, solo and in a battle against three bots: a screenshot of each after a few blocks,
// and a check that the well, the side columns, the opponents' cards and the buttons stay on the screen and clear of each other.
// On the phone sizes the lobby is checked too: the tabs are on the screen without scrolling, and each tab's main button can
// be reached (the button itself, or its floating copy at the bottom). 390x664 and 375x548 are what a phone's browser leaves
// of the screen once its own bars are taken off. When a local signalling server is running (see online.js) a room is opened
// at each phone size as well, and the host's Start button must be on the screen without scrolling. At every size the game is
// then put on hold and played to its end: the menu's Resume and way out, and every button of the result, must be on the
// screen without scrolling and with nothing over them.
//   node shiba/dev/layout.js [zh|en] [WxH,WxH...] [touch|keys]
const L = require('./lib');
const lang = process.argv[2] || 'zh';
const SIZES = (process.argv[3] || '375x548,360x640,390x664,375x667,390x844,430x932,844x390,820x1180,1024x768,1280x800,1920x1080').split(',').map(x => x.split('x').map(Number));
function measure() {
  const r = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
  const vis = e => e && !e.hidden && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
  const boxes = [];
  const add = (k, e) => { if (vis(e)) boxes.push([k, r(e)]); };
  add('topbar', document.querySelector('#game .topbar'));
  add('well', document.getElementById('wellbox'));
  document.querySelectorAll('#play .side').forEach((e, i) => add('side' + (e.classList.contains('l') ? 'L' : 'R'), e));
  document.querySelectorAll('#opps .opp').forEach((e, i) => add('opp' + i, e));
  add('pad', document.getElementById('pad'));
  add('ktip', document.getElementById('ktip'));
  const bad = [];
  const W = innerWidth, H = innerHeight;
  for (const [k, b] of boxes) if (b.l < -1 || b.t < -1 || b.r > W + 1 || b.b > H + 1) bad.push(`${k} off screen (${Math.round(b.l)},${Math.round(b.t)},${Math.round(b.r)},${Math.round(b.b)})`);
  // the side columns sit inside the play area, so only pairs from different parts are compared
  const part = k => k.startsWith('opp') ? 'opps' : k;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const [a, A] = boxes[i], [b, B] = boxes[j];
    if (part(a) === part(b) && a.startsWith('opp')) continue;
    const ox = Math.min(A.r, B.r) - Math.max(A.l, B.l), oy = Math.min(A.b, B.b) - Math.max(A.t, B.t);
    if (ox > 1 && oy > 1) bad.push(`${a} overlaps ${b} by ${Math.round(ox)}x${Math.round(oy)}`);
  }
  // the opponents' cards next to each other must not overlap
  const opps = boxes.filter(([k]) => k.startsWith('opp'));
  for (let i = 0; i < opps.length; i++) for (let j = i + 1; j < opps.length; j++) {
    const A = opps[i][1], B = opps[j][1], ox = Math.min(A.r, B.r) - Math.max(A.l, B.l), oy = Math.min(A.b, B.b) - Math.max(A.t, B.t);
    if (ox > 1 && oy > 1) bad.push(`${opps[i][0]} overlaps ${opps[j][0]}`);
  }
  // text that is cut off in the cards and the side column
  document.querySelectorAll('#opps .nm, #stats .stat b, #stats .stat span').forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis') bad.push('text cut: ' + e.textContent); });
  return { c: SBAPP.R.c, m: SBAPP.R.m, narrow: !!SBAPP.R.narrow, wide: !!SBAPP.R.wide, bad };
}
function measureLobby(tab) {
  const H = innerHeight, r = e => e.getBoundingClientRect(), bad = [];
  const tabs = r(document.getElementById('tabs'));
  if (tabs.top < 0 || tabs.bottom > H + 1) bad.push(`the tabs are not on the screen (${Math.round(tabs.top)} to ${Math.round(tabs.bottom)} of ${H})`);
  const q = r(document.getElementById(tab === 'join' ? 'btnJoin' : tab === 'host' ? 'btnCreate' : 'btnSolo'));
  const seen = Math.max(0, Math.min(q.bottom, H) - Math.max(q.top, 0)) / Math.max(1, q.height);
  const fab = document.getElementById('fab').classList.contains('on');
  if (seen < 0.97 && !fab) bad.push(`${tab}: ${Math.round(seen * 100)}% of the main button is on the screen and there is no floating one`);
  return { bad, how: fab ? 'floating' : seen >= 0.97 ? 'button' : 'cut' };
}
function measureRoom() {
  const H = innerHeight, st = document.querySelector('#roomActs .btn.gold'), q = st.getBoundingClientRect();
  const seen = Math.max(0, Math.min(q.bottom, H) - Math.max(q.top, 0)) / Math.max(1, q.height);
  return seen >= 0.97 ? [] : [`room: ${Math.round(seen * 100)}% of Start is on the screen (${Math.round(q.top)} to ${Math.round(q.bottom)} of ${H})`];
}
// the buttons at the bottom of the sheet that is open: all of each one inside the sheet, on the screen, with nothing over it
function measureSheet(sel) {
  const H = innerHeight, sh = document.getElementById('sheet'), s = sh.getBoundingClientRect(), bad = [];
  if (s.top < -1) bad.push(`the sheet starts above the screen (${Math.round(s.top)})`);
  const btns = [...sh.querySelectorAll(sel)];
  if (!btns.length) bad.push('no buttons: ' + sel);
  for (const b of btns) {
    const q = b.getBoundingClientRect(), name = b.textContent.trim();
    const seen = Math.max(0, Math.min(q.bottom, H, s.bottom) - Math.max(q.top, 0, s.top)) / Math.max(1, q.height);
    const at = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2);
    if (seen < 0.97) bad.push(`${Math.round(seen * 100)}% of "${name}" is on the screen`);
    else if (!at || !b.contains(at)) bad.push(`"${name}" is under something else`);
    if (b.scrollWidth > b.clientWidth + 1) bad.push(`text cut: ${name}`);
  }
  return bad;
}
(async () => {
  const b = await L.launch();
  let bad = 0;
  const PH = '127.0.0.1:9000';
  const rooms = await fetch(`http://${PH}/`).then(r => r.ok, () => false);
  if (!rooms) console.log('(no signalling server on ' + PH + ': the room is not checked)');
  for (const [w, h] of SIZES) {
    if (w >= 700) continue;
    const tag = `${lang}-${w}x${h}-lobby`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    const p = await L.open(b, { lang, ctx, query: rooms ? '?ph=' + PH : '' });
    const out = [], how = [];
    for (const tab of ['join', 'host', 'solo']) {
      await p.evaluate(t => { document.getElementById('lobby').scrollTop = 0; document.querySelector(`#tabs [data-tab="${t}"]`).click(); }, tab);
      await p.waitForTimeout(700);
      const m = await p.evaluate(measureLobby, tab);
      out.push(...m.bad); how.push(tab + ' ' + m.how);
      if (tab === 'join') await L.shot(p, `layout-${tag}`);
    }
    if (rooms) {
      await p.evaluate(() => { document.querySelector('#tabs [data-tab="host"]').click(); document.getElementById('btnCreate').click(); });
      await L.waitFor(p, () => SBAPP.S && SBAPP.screen === 'room' && document.getElementById('overlay').hidden);
      await p.evaluate(() => document.querySelector('#seats4 [data-add]').click());
      await p.waitForTimeout(600);
      const r = await p.evaluate(measureRoom);
      out.push(...r); how.push('room ' + (r.length ? 'cut' : 'start'));
      await L.shot(p, `layout-${lang}-${w}x${h}-room`);
      await p.evaluate(() => SBAPP.S.leave('end'));
    }
    if (out.length) bad++;
    console.log(tag.padEnd(28), how.join(', ').padEnd(56), out.length ? '<<< ' + out.join('; ') : 'ok');
    bad += L.report(p);
    await ctx.close();
  }
  for (const [w, h] of SIZES) for (const kind of ['marathon', 'versus']) {
    const tag = `${lang}-${w}x${h}-${kind}`;
    const touch = w < 1000 && (process.argv[4] || (w < 900 ? 'touch' : 'keys')) === 'touch';
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch && w < 900 });
    const p = await L.open(b, { lang, ctx, query: `?autosolo=${kind}&foes=3&lv=2`, ls: { mh_sb_tip: '1', mh_sb_tip_aim: '1' } });
    await L.waitFor(p, () => SBAPP.U.g && SBAPP.U.g.started && !SBAPP.U.cd, null, 10000);
    for (let i = 0; i < 12; i++) if (!(await L.keyMove(p, { lv: 3 }))) await p.waitForTimeout(60);
    await p.waitForTimeout(900);
    const m = await p.evaluate(measure);
    await L.shot(p, `layout-${tag}`);
    // the menu with the game on hold (a battle against bots can be put on hold too), then the result when the game is over
    await L.click(p, 'btnMenu'); await p.waitForTimeout(700);
    m.bad.push(...(await p.evaluate(measureSheet, '.mfoot .btn')).map(x => 'menu: ' + x));
    await L.shot(p, `layout-${tag}-menu`);
    await p.evaluate(() => document.getElementById('mResume').click());
    await L.waitFor(p, () => !SBAPP.U.paused && !SBAPP.U.cd, null, 8000);
    for (let i = 0; i < 300 && !(await L.me(p)).over; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(25); }
    await L.waitFor(p, () => document.getElementById('sheet').classList.contains('on') && !!document.querySelector('#sheet .resfoot .btn'), null, 60000);
    await p.waitForTimeout(1200);
    m.bad.push(...(await p.evaluate(measureSheet, '.resfoot .btn')).map(x => 'result: ' + x));
    await L.shot(p, `layout-${tag}-result`);
    if (m.bad.length) bad++;
    console.log(tag.padEnd(28), 'cell', String(m.c).padEnd(3), kind === 'versus' ? 'mini ' + String(m.m).padEnd(3) : '        ', m.narrow ? 'narrow' : m.wide ? 'wide  ' : '      ', m.bad.length ? '<<< ' + m.bad.join('; ') : 'ok');
    bad += L.report(p);
    await ctx.close();
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
