// A picture of every screen in the states that matter, to look at before and after a change to the look:
//   node cafe/dev/gallery.js [phone|small|wide|big|all] [scene ...]
// Sizes: phone 390x844, small 360x640, wide 1366x800, big 1920x1080.  Scenes: title morning hall2 hall6 hall12 cook pause settle hub save.
// It sets the states up by writing into the live game (Game.state), so it needs no luck: a full hall of twelve booths with a food
// critic, an angry party, dirty tables, staff slacking, delivery slips and the phone sheet; a late save with a branch, a rival and
// every tab filled. It fails on a page error, on a page that scrolls sideways, and on a booth, bubble, slip or button that hangs
// out of the screen or out of the hall.
const L = require('./lib');
const path = require('path'), cp = require('child_process');
const SIZES = { phone: [390, 844], small: [360, 640], wide: [1366, 800], big: [1920, 1080] };
const args = process.argv.slice(2);
const sizes = !args[0] || args[0] === 'all' ? ['phone', 'small', 'wide', 'big'] : args[0].split(',');
const scenes = args.slice(1);
const want = s => !scenes.length || scenes.indexOf(s) >= 0;
let bad = 0;
const check = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };

// ---- states, written straight into the game ----
const lateSave = () => {
  const D = GAME_DATA, s = Game.state.save, N = D.config.staffNames;
  s.day = 36; s.storeDay = 14; s.money = 48250; s.rep = 1650;
  s.upgrades = { tables: 7, menu: 5, decor: 2, ads: 3, tools: 2, kitchen: 2, brand: 2, deliv_ads: 2, deliv_box: 1, deliv_combo: 1 };
  s.equipment = D.equipment.map(e => e.id);
  s.unlocked = D.recipes.filter(r => !r.region || r.region === 'gz').slice(0, 46).map(r => r.id);
  s.menu = s.unlocked.slice(0, 14);
  s.staff = [['waiter', 3], ['waiter', 1], ['chef', 3], ['chef', 2], ['chef', 0], ['barista', 2], ['cashier', 1], ['packer', 1]].map((x, i) => ({ uid: i + 1, typeId: x[0], name: N[i], level: x[1] }));
  s.nextUid = 9; s.delivery = true; s.platforms = ['p1', 'p2', 'p3'];
  s.dstats = { orders: 85, delivered: 77, late: 4, income: 9120 };
  s.stats = { earned: 86000, served: 1240, perfect: 96, days: 35, delivered: 77, angry: 12, branchEarned: 5200 };
  s.mastery = {}; s.unlocked.forEach((id, i) => { s.mastery[id] = [0, 3, 7, 18, 44, 120][i % 6]; });
  s.achievements = D.achievements.slice(0, 9).map(a => a.id);
  s.city = 'gz'; s.branches = [{ city: 'hk', base: 820, days: 13, total: 9800, manager: { name: '陈生', skill: 1.21, lvl: 1, seed: 4242 }, store: null }];
  s.recent = [620, 710, 805, 760, 890]; s.curMgr = null; s.rival = { name: '西关荣华楼', icon: '🏮', power: 3, acquired: false };
  s.today = null; s.phase = 'morning';
  localStorage.setItem('hk_diner_save_v1', JSON.stringify(s));   // the page is loaded again right after this, as a player coming back would
};
const midSave = () => {
  const D = GAME_DATA, s = Game.state.save, N = D.config.staffNames;
  s.day = 9; s.storeDay = 9; s.money = 1840; s.rep = 340;
  s.upgrades = { tables: 4, menu: 2, decor: 1, ads: 1 };
  s.equipment = ['steamer', 'fryer'];
  s.unlocked = D.recipes.filter(r => !r.region).slice(0, 14).map(r => r.id);
  s.menu = s.unlocked.slice(0, 8);
  s.staff = [['waiter', 1], ['chef', 1], ['barista', 0]].map((x, i) => ({ uid: i + 1, typeId: x[0], name: N[i + 3], level: x[1] }));
  s.nextUid = 4; s.today = null; s.phase = 'morning';
  s.stats = { earned: 5200, served: 160, perfect: 21, days: 8, delivered: 0, angry: 3 };
  s.achievements = D.achievements.slice(0, 2).map(a => a.id);
  localStorage.setItem('hk_diner_save_v1', JSON.stringify(s));
};
// fill the hall: every booth gets a party, in a spread of states
const fillHall = (o) => {
  const run = Game.state.run, D = GAME_DATA;
  for (let i = 0; i < 40 && run.tables.some((t, k) => !t && !run.dirty[k]); i++) Game.spawn();
  return run.tables.length;
};
const spread = () => {
  const run = Game.state.run;
  const ps = run.tables.filter(Boolean);
  ps.forEach((p, i) => {
    const m = i % 6;
    if (m === 1 && p.ticket) p.pLeft = p.pMax * 0.42;                                     // waiting, amber ring
    if (m === 2 && p.ticket) { p.ticket.items.forEach(it => { if (it.st !== 'staff') { it.st = 'done'; it.q = 0.95; it.grade = 'S'; it.by = null; } }); }   // ready to serve
    if (m === 3 && p.ticket) p.pLeft = p.pMax * 0.16;                                     // nearly out of patience
    if (m === 5 && p.ticket) { p.ticket.items.forEach((it, k) => { if (k === 0 && it.st !== 'staff') { it.st = 'done'; it.q = 0.8; it.grade = 'A'; it.by = null; } }); }
  });
};
const hallBox = () => {
  // everything a finger needs must be inside the screen; booths and bubbles inside the hall
  const out = [], W = innerWidth, H = innerHeight;
  const hall = document.querySelector('.hk-tables'); if (!hall) return out;
  const hr = hall.getBoundingClientRect();
  const inside = (el, name, box, pad) => {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
    pad = pad || 0;
    if (r.left < box.left - 1 - pad || r.right > box.right + 1 + pad) out.push(name + ' sticks out sideways: ' + Math.round(r.left) + '..' + Math.round(r.right) + ' of ' + Math.round(box.left) + '..' + Math.round(box.right));
  };
  document.querySelectorAll('.hk-table').forEach((el, i) => { inside(el, 'booth ' + (i + 1), hr); const b = el.querySelector('.hk-bubble:not([hidden])'); if (b) inside(b, 'bubble ' + (i + 1), { left: 0, right: W }); const g = el.querySelector('.hk-ring:not([hidden])'); if (g) inside(g, 'ring ' + (i + 1), { left: 0, right: W }); });
  document.querySelectorAll('.hk-hud *').forEach(el => { if (el.children.length === 0) inside(el, 'hud ' + el.className, { left: 0, right: W }); });
  document.querySelectorAll('.hk-fab:not([hidden]), .hk-icon-btn').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.left < 0 || r.right > W + 1 || r.top < 0 || r.bottom > H + 1)) out.push('button out of the screen: ' + el.className); });
  if (document.documentElement.scrollWidth > W + 1) out.push('the page scrolls sideways');
  return out;
};
// two things that must never cover each other
const overlaps = () => {
  const out = [], rects = [...document.querySelectorAll('.hk-table')].map(el => ({ el, r: el.getBoundingClientRect() }));
  const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
  rects.forEach((a, i) => {
    const bub = a.el.querySelector('.hk-bubble:not([hidden])'); if (!bub) return;
    const br = bub.getBoundingClientRect();
    rects.forEach((b, j) => { if (i !== j) { const d = b.el.querySelector('.hk-desk').getBoundingClientRect(); if (hit(br, d)) out.push('bubble of booth ' + (i + 1) + ' covers the table of booth ' + (j + 1)); } });
  });
  return out;
};

(async () => {
  const b = await L.launch();
  const pages = [];
  for (const size of sizes) {
    const [w, h] = SIZES[size];
    const tag = size;
    const fresh = async (ls) => { const p = await L.open(b, { w, h, ls }); pages.push(p); return p; };
    const shot = (p, n, o) => L.shot(p, `g-${tag}-${n}`, o);
    const sideways = async (p, n) => check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tag} ${n}: the page does not scroll sideways`);
    const hallOk = async (p, n) => { (await p.evaluate(hallBox)).forEach(m => check(false, `${tag} ${n}: ${m}`)); (await p.evaluate(overlaps)).forEach(m => check(false, `${tag} ${n}: ${m}`)); };
    const start = async (p, fn) => {            // new game, optional state, back through the title so that the save is read as a player's would be
      await L.tap(p, '[data-act="new"]'); await L.sleep(250);
      if (fn) { await p.evaluate(fn); await p.reload(); await L.sleep(450); }
    };

    if (want('title')) {
      const p = await fresh();
      await L.sleep(900); await shot(p, 'title-1-new'); await sideways(p, 'title');
      await start(p, lateSave);
      await L.sleep(700); await shot(p, 'title-2-continue');
      await L.tap(p, '[data-act="restart"]'); await L.sleep(300); await shot(p, 'title-3-restart');
      await p.context().close();
    }
    if (want('morning')) {
      const p = await fresh();
      await start(p); await L.sleep(500); await shot(p, 'morning-1-day1', { full: true }); await sideways(p, 'morning 1');
      await p.evaluate(lateSave); await p.reload(); await L.sleep(400);
      await L.tap(p, '[data-act="continue"]'); await L.sleep(300);
      await p.evaluate(() => { const s = Game.state.save; s.today.eventId = 'rain'; s.today.rival = { type: 'poach', countered: false, cost: 360, staffUid: 3, staffName: s.staff[2].name }; Game.addMoney(0); });
      await L.sleep(500); await shot(p, 'morning-2-late', { full: true }); await sideways(p, 'morning late');
      await p.context().close();
    }
    if (want('hall2')) {
      const p = await fresh();
      await start(p); await L.tap(p, '[data-act="open"]'); await L.sleep(250);
      await shot(p, 'hall2-0-opening'); await L.sleep(700);
      await shot(p, 'hall2-1-empty'); await hallOk(p, 'hall2 empty');
      await p.evaluate(() => { Game.spawn(); Game.spawn(); }); await L.sleep(900);
      await shot(p, 'hall2-2-order'); await hallOk(p, 'hall2 order');
      await L.tap(p, '.hk-table', { nth: 0 }); await L.sleep(160); await shot(p, 'hall2-3-order-taken-early');
      await L.sleep(500); await L.tap(p, '.hk-table', { nth: 1 }); await L.sleep(700);
      await p.evaluate(() => Game.setSpeed(0.1));
      await shot(p, 'hall2-4-wait'); await hallOk(p, 'hall2 wait');
      await p.evaluate(() => { const run = Game.state.run; run.tickets[0].items.forEach(it => { it.st = 'done'; it.q = 0.95; it.grade = 'S'; }); run.tickets[1].items.forEach((it, k) => { if (!k) { it.st = 'done'; it.q = 0.6; it.grade = 'B'; } }); });
      await L.sleep(500); await shot(p, 'hall2-5-ready'); await hallOk(p, 'hall2 ready');
      await L.tap(p, '.hk-table', { nth: 0 }); await L.sleep(180); await shot(p, 'hall2-6-served-early');
      await L.sleep(600); await shot(p, 'hall2-6-eat');
      await p.evaluate(() => { Game.setSpeed(1); const p0 = Game.state.run.tables[0]; p0.eatT = p0.eatDur - 0.05; }); await L.sleep(500);
      await p.evaluate(() => Game.setSpeed(0.1));
      await shot(p, 'hall2-7-pay'); await hallOk(p, 'hall2 pay');
      await L.tap(p, '.hk-table', { nth: 0 }); await L.sleep(200); await shot(p, 'hall2-8-collect-early');
      await L.sleep(450); await shot(p, 'hall2-8-collect-mid');
      await p.evaluate(() => Game.setSpeed(1)); await L.sleep(1300); await p.evaluate(() => Game.setSpeed(0.1));
      await shot(p, 'hall2-9-dirty'); await hallOk(p, 'hall2 dirty');
      await L.tap(p, '.hk-table', { nth: 0 }); await L.sleep(300); await shot(p, 'hall2-10-cleaning');
      await p.context().close();
    }
    if (want('hall6')) {
      const p = await fresh();
      await start(p, midSave); await L.tap(p, '[data-act="continue"]'); await L.sleep(250);
      await L.tap(p, '[data-act="open"]'); await L.sleep(900);
      await p.evaluate(fillHall); await L.sleep(600);
      for (let i = 0; i < 6; i++) { if (i % 3 !== 0) { try { await L.tap(p, '.hk-table', { nth: i }); } catch (e) {} await L.sleep(120); } }
      await L.sleep(400);
      await p.evaluate(() => Game.setSpeed(0.1)); await p.evaluate(spread); await L.sleep(500);
      await shot(p, 'hall6-1-busy'); await hallOk(p, 'hall6');
      await p.context().close();
    }
    if (want('hall12')) {
      const p = await fresh();
      await start(p, lateSave); await L.tap(p, '[data-act="continue"]'); await L.sleep(250);
      await L.tap(p, '[data-act="open"]'); await L.sleep(900);
      await p.evaluate(() => { const run = Game.state.run; run.specials.push({ cust: GAME_DATA.customers.find(c => c.id === 'critic'), at: 0, tag: '食评家' }); });
      await L.sleep(400);
      await p.evaluate(fillHall); await L.sleep(500);
      await p.evaluate(() => { const run = Game.state.run; run.queue.length || [0, 1].forEach(() => Game.spawn()); });
      for (let i = 0; i < 12; i++) { if (i % 4 !== 0) { try { await L.tap(p, '.hk-table', { nth: i }); } catch (e) {} await L.sleep(90); } }
      await p.evaluate(() => { const run = Game.state.run; run.delT = 0; }); await L.sleep(250);
      await p.evaluate(() => { const run = Game.state.run; run.delT = 0; }); await L.sleep(250);
      await p.evaluate(() => Game.setSpeed(0.1)); await p.evaluate(spread);
      await p.evaluate(() => {
        const run = Game.state.run;
        const w = run.staff.find(x => !x.task) || run.staff[0]; w.task = { kind: 'slack', t: 0, dur: 300, msg: '偷偷刷手机' };
        // a party in the queue, one paying, one dirty table, one being wiped
        const eat = run.tables.filter(p => p && p.state === 'wait' && p.ticket && p.ticket.items.every(i => i.st === 'done'))[0];
        if (eat) { /* served through a tap below */ }
      });
      await L.sleep(500);
      await shot(p, 'hall12-1-busy'); await hallOk(p, 'hall12 busy');
      // serve a ready table, let one finish, one pay, one walk out angry
      const ready = await p.evaluate(() => [...document.querySelectorAll('.hk-table')].findIndex(t => t.classList.contains('is-ready')));
      if (ready >= 0) { try { await L.tap(p, '.hk-table', { nth: ready }); } catch (e) {} }
      await L.sleep(300);
      await p.evaluate(() => { const run = Game.state.run; const e = run.tables.find(p => p && p.state === 'eat'); if (e) e.eatT = e.eatDur - 0.02; const a = run.tables.find(p => p && p.state === 'order'); if (a) a.pLeft = 0.03; Game.setSpeed(1); });
      await L.sleep(260); await p.evaluate(() => Game.setSpeed(0.1)); await L.sleep(200);
      await shot(p, 'hall12-2-angry-pay'); await hallOk(p, 'hall12 angry');
      await p.evaluate(() => { const run = Game.state.run; const i = run.tables.findIndex(t => !t); if (i >= 0) run.dirty[i] = 1; const j = run.tables.findIndex((t, k) => !t && k !== i); if (j >= 0) { run.dirty[j] = 1; run.cleaning[j] = { by: 'x', t: 0, dur: 999 }; } });
      await L.sleep(400); await shot(p, 'hall12-3-dirty');
      if (await p.evaluate(() => !document.querySelector('.hk-fab').hidden)) {
        await L.tap(p, '[data-act="phone"]'); await L.sleep(500); await shot(p, 'hall12-4-phone');
        await L.tap(p, '.hk-phone [data-act="phone-close"]'); await L.sleep(250);
      }
      // the last seconds and closing
      await p.evaluate(() => { const run = Game.state.run; run.t = run.len - 12; Game.setSpeed(1); }); await L.sleep(500); await p.evaluate(() => Game.setSpeed(0.1));
      await shot(p, 'hall12-5-lastcall');
      await p.evaluate(() => { const run = Game.state.run; run.t = run.len - 0.1; Game.setSpeed(1); }); await L.sleep(700); await p.evaluate(() => Game.setSpeed(0.1));
      await shot(p, 'hall12-6-closing'); await hallOk(p, 'hall12 closing');
      await p.context().close();
    }
    if (want('cook')) {
      const p = await fresh();
      await start(p); await L.tap(p, '[data-act="open"]'); await L.sleep(900);
      await p.evaluate(() => { Game.spawn(); Game.spawn(); }); await L.sleep(700);
      await L.tap(p, '.hk-table', { nth: 0 }); await L.sleep(300); await L.tap(p, '.hk-table', { nth: 1 }); await L.sleep(500);
      await L.tap(p, '.hk-rail .hk-item.st-todo'); await L.sleep(120);
      await shot(p, 'cook-0-sheet-early'); await L.sleep(300);
      await shot(p, 'cook-1-intro');
      await L.sleep(900); await shot(p, 'cook-2-play');
      const box = await p.evaluate(() => { const r = document.querySelector('.hk-cook-sheet').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, innerWidth, innerHeight]; });
      check(box[0] >= -1 && box[1] >= -1 && box[2] <= box[4] + 1 && box[3] <= box[5] + 1, `${tag} cook: the sheet is inside the screen ${box}`);
      await L.cook(p, { skill: 1 }); await L.sleep(350);
      await shot(p, 'cook-3-after');
      await L.sleep(600); await shot(p, 'cook-4-after-later');
      await p.context().close();
    }
    if (want('pause')) {
      const p = await fresh();
      await start(p); await L.tap(p, '[data-act="open"]'); await L.sleep(900);
      await p.evaluate(() => { Game.spawn(); }); await L.sleep(600);
      await L.tap(p, '[data-act="pause"]'); await L.sleep(450); await shot(p, 'pause');
      await p.context().close();
    }
    if (want('settle')) {
      const p = await fresh();
      await start(p); await L.tap(p, '[data-act="open"]'); await L.sleep(700);
      await p.evaluate(() => { const td = Game.state.run.td; td.dineIncome = 312; td.tips = 24; td.income = 336; td.served = 9; td.perfect = 3; td.cost = 88; td.dishes = 14; Game.state.save.money += 336; Game.state.save.rep += 34; });
      await p.evaluate(() => Game.skipDay());
      await L.sleep(120); await shot(p, 'settle-1-early');
      await L.sleep(500); await shot(p, 'settle-1-mid');
      await L.sleep(2600); await shot(p, 'settle-1-done', { full: true }); await sideways(p, 'settle');
      // a rich evening: delivery, branch, goals, achievements, a new star, dishes levelled up
      await p.evaluate(lateSave); await p.reload(); await L.sleep(400);
      await L.tap(p, '[data-act="continue"]'); await L.sleep(250); await L.tap(p, '[data-act="open"]'); await L.sleep(700);
      await p.evaluate(() => {
        const st = Game.state, td = st.run.td, s = st.save;
        td.dineIncome = 3840; td.tips = 420; td.delIncome = 1260; td.delFee = 205; td.income = 3840 + 420 + 1260 - 205; td.served = 64; td.perfect = 9; td.cost = 1130; td.dishes = 96; td.deliveries = 11; td.angry = 2; td.late = 1;
        s.money += td.income; s.rep = 2795; st.run.startRep = 2700; st.run.startStars = 4; s.rep = 2810;
        s.stats.earned = 199000; s.stats.served = 1990;
        const ids = s.menu.slice(0, 3); ids.forEach(id => { st.run.mStart[id] = 0; s.mastery[id] = 16; });
      });
      await p.evaluate(() => Game.skipDay());
      await L.sleep(3600); await shot(p, 'settle-2-rich', { full: true });
      await shot(p, 'settle-2-rich-top');
      await p.context().close();
    }
    if (want('hub')) {
      const p = await fresh();
      await start(p); await L.tap(p, '[data-act="to-hub"]'); await L.sleep(500);
      for (const tab of ['staff', 'research', 'upgrade', 'menu', 'delivery', 'map', 'ach']) {
        await L.tap(p, `.hk-tab[data-id="${tab}"]`); await L.sleep(450);
        await shot(p, 'hub1-' + tab); await sideways(p, 'hub1 ' + tab);
      }
      await p.evaluate(lateSave); await p.reload(); await L.sleep(400);
      await L.tap(p, '[data-act="continue"]'); await L.sleep(250); await L.tap(p, '[data-act="to-hub"]'); await L.sleep(400);
      for (const tab of ['staff', 'research', 'upgrade', 'menu', 'delivery', 'map', 'ach']) {
        await L.tap(p, `.hk-tab[data-id="${tab}"]`); await L.sleep(450);
        await shot(p, 'hub2-' + tab, { full: true }); await sideways(p, 'hub2 ' + tab);
        if (tab === 'staff') { await shot(p, 'hub2-staff-top'); await L.tap(p, '[data-act="fire"]'); await L.sleep(250); await shot(p, 'hub2-staff-fire'); await L.tap(p, '[data-act="fire-no"]'); await L.sleep(150); }
        if (tab === 'research') {
          await L.tap(p, '.hk-rcard-top'); await L.sleep(300); await shot(p, 'hub2-research-open');
          const can = await p.evaluate(() => !!document.querySelector('[data-act="research"]:not([disabled])'));
          if (can) { await L.tap(p, '[data-act="research"]:not([disabled])'); await L.sleep(140); await shot(p, 'hub2-research-cele-early'); await L.sleep(700); await shot(p, 'hub2-research-cele'); await L.tap(p, '[data-act="close-ov"]'); await L.sleep(200); }
        }
        if (tab === 'upgrade') {
          const can = await p.evaluate(() => !!document.querySelector('[data-act="upg"]:not([disabled])'));
          if (can) { await L.tap(p, '[data-act="upg"]:not([disabled])'); await L.sleep(160); await shot(p, 'hub2-upgrade-bought-early'); await L.sleep(500); await shot(p, 'hub2-upgrade-bought'); }
        }
      }
      await p.context().close();
    }
    if (want('save')) {
      const p = await fresh();
      await start(p); await L.tap(p, '[data-act="to-hub"]'); await L.sleep(300);
      await L.tap(p, '[data-act="save-open"]'); await L.sleep(450); await shot(p, 'save-1');
      await L.tap(p, '[data-act="slot-save"]'); await L.sleep(300); await shot(p, 'save-2-saved');
      const box = await p.evaluate(() => { const c = document.querySelector('.hk-save-card').getBoundingClientRect(); return [c.top, c.bottom, innerHeight]; });
      check(box[0] >= 0 && box[1] <= box[2] + 1, `${tag} save: the save panel is inside the screen ${box}`);
      await L.tap(p, '[data-act="save-tab"][data-id="code"]'); await L.sleep(350); await shot(p, 'save-3-code');
      const box2 = await p.evaluate(() => { const c = document.querySelector('.hk-save-card').getBoundingClientRect(); return [c.top, c.bottom, innerHeight]; });
      check(box2[0] >= 0 && box2[1] <= box2[2] + 1, `${tag} save: the save-code page is inside the screen ${box2}`);
      await L.tap(p, '[data-act="code-copy"]'); await L.sleep(300); await shot(p, 'save-4-copied');
      await p.context().close();
    }
  }
  const err = L.report(...pages.filter(p => !p.isClosed()));
  let perr = 0; pages.forEach(p => { if (p.errs.length) { perr++; console.log('page errors:\n  ' + [...new Set(p.errs)].join('\n  ')); } });
  console.log(bad || perr ? 'FAILED' : 'gallery ok');
  process.exitCode = bad || perr || err ? 1 : 0;
  await b.close();
})();
