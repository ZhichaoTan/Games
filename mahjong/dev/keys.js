// 键盘操作（电脑）：回车确认换三张，← → 选牌，回车或空格打出，H 胡、G/K 杠、P 碰、Esc 过。每个键都要真的起作用
// node keys.js [url] [outprefix] [lang=zh]
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/mahjong/', out = process.argv[3] || '', lang = process.argv[4] || 'zh';
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.addInitScript(lang => {
    try {
      if (localStorage.getItem('mh_keys')) return;
      localStorage.setItem('mh_keys', '1');
      localStorage.setItem('mh_name', JSON.stringify('Keys'));
      localStorage.setItem('mh_lang', JSON.stringify(lang));
      localStorage.setItem('mh_mj_prefs', JSON.stringify({ speed: 'fast', tab: 'solo', rules: { rounds: 4 } }));
    } catch (e) {}
  }, lang);
  await p.goto(url);
  await p.waitForTimeout(1200);
  await p.click('#btnSolo');
  const state = () => p.evaluate(() => {
    const v = MJAPP.ui.view; if (!v || !v.R) return null;
    const sel = document.querySelector('.t.sel');
    return { opt: v.opt, phase: v.R.phase, hand: (v.R.hand || []).length, hu: !!v.R.hu[v.me], dec: v.opt ? MJAI.decide(v, 3, Math.random) : null, sel: sel ? sel.dataset.k : null, end: v.R.phase === 'end' };
  });
  const did = {}, bad = [];
  const mark = k => { did[k] = (did[k] || 0) + 1; };
  // 按一个键，等一会儿，看当前要我做的事（opt）是不是变了
  const pressAndCheck = async (key, name, before) => {
    await p.keyboard.press(key);
    for (let i = 0; i < 20; i++) { await p.waitForTimeout(80); const s = await state(); if (!s || JSON.stringify(s.opt) !== JSON.stringify(before.opt)) { mark(name); return true; } }
    bad.push(name + ' (' + key + ') did nothing'); return false;
  };
  let n = 0, shotSel = false, turns = 0;
  while (n++ < 2500) {
    await p.waitForTimeout(90);
    const st = await state();
    if (!st) continue;
    if (st.end) break;
    if (!st.opt) continue;
    const o = st.opt, d = st.dec;
    if (o.k === 'swap') {
      // 发牌的开场动画放完、“确定换这三张”的按钮出来以后再按
      const ready = await p.evaluate(() => { const x = document.querySelector('.banner:not([hidden]) [data-a="swap"]'); return !!x && !x.disabled; });
      if (!ready) continue;
      await p.waitForTimeout(300); await pressAndCheck('Enter', 'swap:Enter', await state()); continue;
    }
    if (o.k === 'que') { await p.waitForTimeout(700); const q = await p.$('.banner .qbtn.rec'); if (q) await q.click(); await p.waitForTimeout(300); continue; }
    if (o.k === 'claim') {
      const k = (d && d.k) || 'pass';
      await pressAndCheck(k === 'hu' ? 'h' : k === 'gang' ? (did['claim:g'] ? 'k' : 'g') : k === 'peng' ? 'p' : 'Escape', 'claim:' + (k === 'hu' ? 'h' : k === 'gang' ? 'g' : k === 'peng' ? 'p' : 'Esc'), st);
      continue;
    }
    if (o.k === 'turn' && d) {
      if (d.k === 'zimo') { await pressAndCheck('h', 'turn:h', st); continue; }
      if (d.k === 'angang' || d.k === 'bugang') {
        // 能杠的牌不止一种的时候，G 会先弹出一排让我挑；点第一种
        await p.keyboard.press('g'); await p.waitForTimeout(250);
        const g = await p.$('.gopts:not([hidden]) button'); if (g) await g.click();
        await p.waitForTimeout(300); const s2 = await state();
        if (s2 && JSON.stringify(s2.opt) === JSON.stringify(st.opt)) bad.push('turn:g did nothing'); else mark('turn:g');
        continue;
      }
      if (d.k === 'discard') {
        // 用 → 一张张走到想打的那张，再按回车（单数回合）或空格（双数回合）
        let ok = false;
        for (let i = 0; i < 40; i++) {
          const s = await state(); if (s && s.sel === String(d.id)) { ok = true; break; }
          // 每隔几下先往左退一步再往右，← 也顺带测到
          if (i % 6 === 5) { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(40); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(40); }
          await p.keyboard.press('ArrowRight'); await p.waitForTimeout(40);
        }
        if (!ok) { bad.push('arrows never reached tile ' + d.id); await p.evaluate(dd => MJAPP.S.act(dd), d); continue; }
        mark('arrows');
        if (!shotSel && out) { shotSel = true; await p.waitForTimeout(250); await p.screenshot({ path: out + '-sel.png' }); }
        turns++;
        await pressAndCheck(turns % 2 ? 'Enter' : ' ', turns % 2 ? 'discard:Enter' : 'discard:Space', st);
        continue;
      }
      await p.evaluate(dd => MJAPP.S.act(dd), d);
    }
  }
  if (out) await p.screenshot({ path: out + '-end.png' });
  console.log(JSON.stringify(did));
  for (const k of ['swap:Enter', 'arrows', 'discard:Enter', 'discard:Space']) if (!did[k]) bad.push('never saw ' + k);
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'keys ok');
  console.log(errs.join('\n') || 'no errors');
  await b.close();
  process.exit(bad.length || errs.length ? 1 : 0);
})();
