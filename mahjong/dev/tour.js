// 把各个界面走一遍，每个场面截一张图（改外观的时候对着看）：大厅、头像和外观、规则、开局掷骰子、换三张、定缺、
// 出牌提示、扔道具、聊天、菜单、碰杠胡的特效、结算、本场记录、总结算
// node tour.js url outprefix W H [lang=zh] [touch=1|0] [rounds=4]
const { chromium } = require('playwright');
(async () => {
  const [url, out, W, H, lang, touch, roundsS] = process.argv.slice(2);
  const mobile = touch !== '0', rounds = +(roundsS || 4);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: mobile, isMobile: mobile, reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  p.on('crash', () => console.log('page crashed'));
  await p.addInitScript(([lang, look]) => {
    try {
      if (localStorage.getItem('mh_tour')) return;
      localStorage.setItem('mh_tour', '1');
      localStorage.setItem('mh_name', JSON.stringify(lang === 'zh' ? '小满' : 'Robin'));
      localStorage.setItem('mh_lang', JSON.stringify(lang));
      localStorage.setItem('mh_mj_prefs', JSON.stringify({ speed: 'normal', tab: 'solo', rules: { rounds: 4 } }));
      if (look) localStorage.setItem('mh_mj_look', look);
    } catch (e) {}
  }, [lang || 'zh', process.env.LOOK || '']);
  await p.goto(url);
  await p.waitForTimeout(1500);
  const shot = (name, full) => p.screenshot({ path: `${out}-${name}.png`, fullPage: !!full });
  const center = async sel => { const e = await p.$(sel); const bb = e && await e.boundingBox(); return bb ? { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 } : null; };
  const tapXY = (x, y) => (mobile ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
  const tap = async sel => { const e = await p.$(sel); if (!e) return false; await e.evaluate(x => x.scrollIntoView({ block: 'nearest' })).catch(() => {}); const c = await center(sel); if (!c) return false; await tapXY(c.x, c.y); return true; };
  const state = () => p.evaluate(() => {
    const v = MJAPP.ui.view; if (!v || !v.R) return null;
    const nb = document.getElementById('btnNext');
    return { opt: v.opt, phase: v.R.phase, evn: v.evn, next: !!nb && !nb.disabled, fin: !!document.getElementById('finFoot'), dec: v.opt ? MJAI.decide(v, 3, Math.random) : null, last: (v.R.ev || []).slice(-6).map(e => ({ n: e.n, k: e.k, s: e.s, kind: e.kind, how: e.how, fan: e.fan })), me: v.me };
  });
  const log = [];
  process.on('unhandledRejection', e => { console.log(log.join(' ')); console.log(errs.join('\n')); console.log(String(e && e.stack || e)); process.exit(1); });

  // ---- 大厅 ----
  await shot('lobby', true);
  if (await tap('#meAv')) { await p.waitForTimeout(600); await shot('look'); await tap('#sheet [data-close]'); await p.waitForTimeout(400); }
  if (await tap('#btnRules')) {
    await p.waitForTimeout(600); await shot('rules');
    await p.evaluate(() => { const s = document.getElementById('sheet'); s.scrollTop = s.scrollHeight; });
    await p.waitForTimeout(200); await shot('rules-end');
    await tap('#sheet [data-close]'); await p.waitForTimeout(400);
  }

  // ---- 开局：掷骰子、发牌 ----
  await tap('#btnSolo');
  for (const [ms, nm] of [[260, 'deal-a'], [450, 'deal-b'], [600, 'deal-c'], [900, 'deal-d']]) { await p.waitForTimeout(ms); await shot(nm); }

  // ---- 换三张、定缺、第一次出牌的提示 ----
  let seen = new Set(), n = 0, lastEv = 0, did = {}, roundsDone = 0;
  const once = async (k, f) => { if (seen.has(k)) return; seen.add(k); await f(); };
  while (n++ < 4000) {
    await p.waitForTimeout(110);
    const st = await state();
    if (!st) continue;
    if (st.fin) { await p.waitForTimeout(1600); await shot('final'); await p.evaluate(() => { const s = document.getElementById('sheet'); s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(300); await shot('final-end'); log.push('final'); break; }
    // 碰、杠、胡刚发生：连拍几张看特效
    const hot = st.last.filter(e => e.n > lastEv && (e.k === 'peng' || e.k === 'gang' || e.k === 'hu'));
    if (st.last.length) lastEv = Math.max(lastEv, st.last[st.last.length - 1].n);
    for (const e of hot) {
      const k = e.k === 'hu' ? 'hu-' + (e.s === st.me ? 'me' : 'other') + (e.fan >= 3 ? '-big' : '') : e.k === 'gang' ? 'gang-' + e.kind : 'peng';
      if (!did[k]) { did[k] = 1; await p.waitForTimeout(140); await shot('fx-' + k + '-a'); await p.waitForTimeout(350); await shot('fx-' + k + '-b'); await p.waitForTimeout(600); await shot('fx-' + k + '-c'); log.push('fx:' + k); }
    }
    if (st.next) {
      await p.waitForTimeout(1300); await shot('result' + roundsDone); roundsDone++; log.push('result');
      if (roundsDone === 2) {
        // 看一眼牌桌，再打开菜单看本场记录
        await tap('#btnPeek'); await p.waitForTimeout(500); await shot('peek');
        await tap('#btnMenu'); await p.waitForTimeout(500); await tap('#mHist'); await p.waitForTimeout(500); await shot('hist');
        await tap('#sheet [data-close]'); await p.waitForTimeout(400);
        await tap('#peekBack'); await p.waitForTimeout(600);
      }
      if (roundsDone >= rounds && rounds < 4) break;
      await tap('#btnNext');
      if (roundsDone === 1) { for (const [ms, nm] of [[300, 'deal2-a'], [500, 'deal2-b'], [700, 'deal2-c']]) { await p.waitForTimeout(ms); await shot(nm); } }
      // 之后几局交给托管，快一点
      if (roundsDone >= 2) await p.evaluate(() => { MJAPP.S.setSpeed('fast'); MJAPP.S.setAuto(true); });
      continue;
    }
    if (!st.opt) continue;
    const o = st.opt, d = st.dec;
    if (o.k === 'swap') {
      await p.waitForTimeout(700);
      await once('swap', () => shot('swap'));
      await tap('.banner [data-a="swap"]'); log.push('swap');
      await p.waitForTimeout(350); await once('swap-go', () => shot('swap-go'));
      continue;
    }
    if (o.k === 'que') {
      await p.waitForTimeout(600);
      if (!(await p.$('.banner .qbtn.rec'))) continue;
      await p.waitForTimeout(500);
      await once('que', () => shot('que'));
      await tap('.banner .qbtn.rec'); log.push('que');
      await p.waitForTimeout(450); await once('que-go', () => shot('que-go'));
      continue;
    }
    if (o.k === 'claim') {
      await once('claim-' + (o.hu ? 'hu' : o.gang ? 'gang' : 'peng'), () => shot('claim-' + (o.hu ? 'hu' : o.gang ? 'gang' : 'peng')));
      const k = (d && d.k) || 'pass';
      if (!(await tap(`.acts .abtn.${k}`))) await tap('.acts .abtn.pass');
      await p.waitForTimeout(200);
      continue;
    }
    if (o.k === 'turn' && d) {
      if (!seen.has('coach') && await p.$('.coach:not([hidden])')) { seen.add('coach'); await p.waitForTimeout(300); await shot('coach'); }
      if (!seen.has('first')) {
        seen.add('first');
        await p.waitForTimeout(700); await shot('turn');
        // 点一下对家的头像：扔道具
        const seats = await p.$$eval('.seat.tap', els => els.filter(e => !e.hidden).map(e => { const r = e.querySelector('.av').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
        if (seats.length) {
          await tapXY(seats[seats.length > 1 ? 1 : 0].x, seats[seats.length > 1 ? 1 : 0].y); await p.waitForTimeout(350); await shot('props');
          const pb = await p.$$eval('.props button', els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
          if (pb.length) { await tapXY(pb[1].x, pb[1].y); await p.waitForTimeout(300); await shot('prop-fly'); await p.waitForTimeout(420); await shot('prop-hit'); await p.waitForTimeout(900); }
        }
        await tap('#btnChat'); await p.waitForTimeout(500); await shot('chat');
        await tap('#sheet .phr button'); await p.waitForTimeout(500); await shot('bubble');
        await tap('#btnMenu'); await p.waitForTimeout(500); await shot('menu');
        await p.evaluate(() => { const s = document.getElementById('sheet'); s.scrollTop = s.scrollHeight; });
        await p.waitForTimeout(250); await shot('menu-end');
        await tap('#sheet [data-close]'); await p.waitForTimeout(400);
      }
      if (d.k === 'zimo' || d.k === 'angang' || d.k === 'bugang') {
        await once('turn-' + d.k, () => shot('turn-' + d.k));
        if (await tap(d.k === 'zimo' ? '.acts .abtn.hu' : '.acts .abtn.gang')) {
          await p.waitForTimeout(250);
          await tap('.gopts:not([hidden]) button');
        }
        continue;
      }
      if (d.k === 'discard') {
        const sel = `.t.stand[data-k="${d.id}"]`;
        if (!seen.has('select')) { seen.add('select'); await tap(sel); await p.waitForTimeout(350); await shot('select'); await tap(sel); await p.waitForTimeout(260); await shot('discard'); }
        else await p.evaluate(dd => MJAPP.S.act(dd), d);
        await p.waitForTimeout(160);
        continue;
      }
      await p.evaluate(dd => MJAPP.S.act(dd), d);
    }
  }
  console.log(log.join(' '));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
