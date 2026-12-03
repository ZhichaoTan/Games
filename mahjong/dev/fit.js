// 屏幕放不放得下：按手机浏览器里真实剩下的高度查（地址栏和工具栏占掉一截，iPhone Safari 大约 390×664，小 iPhone 375×548），
// 再加横屏和电脑窗口。先开本地 PeerServer（npx -p peer peerjs --port 9000 --host 127.0.0.1）
//   大厅：三个页签的主按钮（加入、开房间、开始练习）整个看得到
//   房间：“开始”整个看得到；刚开房间时的提示不挡房间码、分享和“开始”；空位里的按钮不折行、不出格；
//         朋友那边看得到“等房主开始”；坐满以后“开始”还看得到，座位卡片里的东西不出格
//   牌桌：点三家的头像，道具条不出屏幕，不挡别家的头像
// node fit.js [url] [outprefix] [lobby|room|props]      有问题就以 1 退出；给了 outprefix 才截图
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/mahjong/';
const OUT = process.argv[3] || '';
const ONLY = process.argv[4] || '';
const PH = '?ph=127.0.0.1:9000';
let bad = 0;
const report = (where, probs, extra) => { bad += probs.length; console.log(where, probs.length ? 'PROBLEM: ' + probs.join(' | ') : 'ok', extra || ''); };
const phone = W => W < 1000;
const ctxOf = (b, W, H) => b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: phone(W), isMobile: phone(W) });
const seed = (p, o) => p.addInitScript(o => { try { for (const k in o) localStorage.setItem('mh_' + k, JSON.stringify(o[k])); } catch (e) {} }, o);

async function lobby(b) {
  for (const [W, H, lang] of [[375, 548, 'zh'], [375, 548, 'en'], [320, 568, 'zh'], [390, 600, 'en'], [390, 664, 'zh'], [360, 670, 'en'], [390, 844, 'zh']]) {
    const ctx = await ctxOf(b, W, H), p = await ctx.newPage();
    await seed(p, { name: lang === 'zh' ? '小满' : 'Robin', lang });
    await p.goto(BASE); await p.waitForTimeout(1300);
    for (const tab of ['join', 'host', 'solo']) {
      await p.evaluate(t => { const x = document.querySelector(`#tabs [data-tab="${t}"]`); if (x) x.click(); }, tab);
      await p.waitForTimeout(350);
      const r = await p.evaluate(() => { const m = [...document.querySelectorAll('#btnJoin,#btnCreate,#btnSolo')].find(e => e.offsetParent); if (!m) return null; const r = m.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), sw: document.getElementById('lobby').scrollWidth, cw: document.getElementById('lobby').clientWidth }; });
      const probs = [];
      if (!r) probs.push('no main button'); else { if (r.t < 0 || r.b > H) probs.push(`main button at ${r.t}-${r.b}, not in view`); if (r.sw > r.cw) probs.push('sideways scroll'); }
      report(`lobby ${W}x${H} ${lang} ${tab}`, probs);
      if (OUT) await p.screenshot({ path: `${OUT}-lobby-${W}x${H}-${lang}-${tab}.png` });
    }
    await ctx.close();
  }
}

async function room(b) {
  const SIZES = [[390, 844, 'zh', 0], [390, 664, 'zh', 0], [390, 664, 'en', 0], [375, 548, 'zh', 0], [390, 720, 'en', 1], [375, 548, 'en', 1], [360, 670, 'en', 0], [320, 568, 'en', 1],
    [844, 390, 'zh', 0], [844, 390, 'en', 1], [667, 331, 'en', 1], [667, 331, 'zh', 0], [740, 360, 'zh', 1], [932, 430, 'en', 0], [640, 360, 'zh', 0],
    [1280, 800, 'zh', 0], [1280, 720, 'en', 1], [1440, 900, 'zh', 1], [1280, 600, 'en', 1]];
  for (const [W, H, lang, team] of SIZES) {
    const tag = `${W}x${H}-${lang}${team ? '-2v2' : ''}`;
    const ctx = await ctxOf(b, W, H), p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));
    await seed(p, { name: lang === 'zh' ? '小满' : 'Robin', lang, mj_prefs: { speed: 'normal', tab: 'host', rules: { rounds: 8, team: !!team } } });
    await p.goto(BASE + PH); await p.waitForTimeout(1000);
    await p.evaluate(() => { const x = document.querySelector('#tabs [data-tab="host"]'); if (x) x.click(); });
    await p.waitForTimeout(300);
    await p.evaluate(() => document.getElementById('btnCreate').click());
    await p.waitForFunction(() => /^[A-Z0-9]{4}$/.test(document.getElementById('roomCode').textContent.trim()), null, { timeout: 15000 });
    await p.waitForFunction(() => !document.getElementById('toast').hidden, null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(900);
    const box = sel => p.evaluate(sel => { const e = document.querySelector(sel); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; }, sel);
    const hit = (a, c) => a && c && a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t;
    const toast = await box('#toast'), code = await box('#roomCode'), share = await box('.share'), start = await box('#roomActs .btn.gold');
    const info = await p.evaluate(() => {
      const room = document.getElementById('room');
      const adds = [...document.querySelectorAll('.rs.empty .btn.sm')].map(x => { const c = x.parentNode.getBoundingClientRect(), r = x.getBoundingClientRect(); return { h: Math.round(r.height), over: r.left < c.left + 1 || r.right > c.right - 1 }; });
      return { scrollH: room.scrollHeight, clientH: room.clientHeight, scrollW: room.scrollWidth, clientW: room.clientWidth, adds };
    });
    const probs = [];
    if (!start || start.b > H || start.t < 0) probs.push('start not in view');
    if (!toast) probs.push('no keep-alive toast seen');
    if (hit(toast, code)) probs.push('toast covers the room code');
    if (hit(toast, share)) probs.push('toast covers the share buttons');
    if (hit(toast, start)) probs.push('toast covers start');
    if (toast && (toast.t < 0 || toast.b > H || toast.l < 0 || toast.r > W)) probs.push('toast off screen');
    if (info.adds.some(w => w.h > 34 || w.over)) probs.push('add-bot button wraps or sticks out ' + JSON.stringify(info.adds));
    if (info.scrollW > info.clientW) probs.push('sideways scroll');
    if (OUT) await p.screenshot({ path: `${OUT}-room-${tag}-a.png` });
    // 一位朋友用邀请链接进来，其余空位加电脑：朋友那边、坐满以后各量一遍
    const codeTxt = await p.evaluate(() => document.getElementById('roomCode').textContent.trim());
    const ctx2 = await ctxOf(b, W, H), g = await ctx2.newPage();
    g.on('pageerror', e => errs.push('guest pageerror: ' + e.message));
    await seed(g, { name: lang === 'zh' ? '阿青' : 'Jamie', lang });
    await g.goto(BASE + PH + '#' + codeTxt);
    await g.waitForFunction(() => !document.getElementById('room').hidden && document.querySelector('#roomActs .more'), null, { timeout: 15000 }).catch(() => errs.push('guest never got in'));
    await g.waitForTimeout(900);
    const gm = await g.evaluate(() => { const e = document.querySelector('#roomActs .more'); if (!e) return null; const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom) }; });
    if (!gm || gm.b > H || gm.t < 0) probs.push('guest: waiting line not in view');
    if (OUT) await g.screenshot({ path: `${OUT}-room-${tag}-guest.png` });
    for (let i = 0; i < 3; i++) { const ok = await p.evaluate(() => { const x = document.querySelector('[data-add]'); if (x) x.click(); return !!x; }); if (!ok) break; await p.waitForTimeout(350); }
    await p.waitForTimeout(500);
    const full = await p.evaluate(() => {
      const sb = document.querySelector('#roomActs .btn.gold').getBoundingClientRect();
      const over = [...document.querySelectorAll('.rs')].filter(x => x.scrollWidth > x.clientWidth + 1 || [...x.children].some(c => { if (c.classList.contains('tag')) return false; const a = c.getBoundingClientRect(), r = x.getBoundingClientRect(); return a.width && (a.left < r.left - 1 || a.right > r.right + 1 || a.bottom > r.bottom + 1); })).length;
      // 小牌子（房主、你、队友、对手）不能比字窄：以前“队友”的类名跟结算里的小牌撞了，被压成一个小方块
      const tags = [...document.querySelectorAll('.rs .tag')].filter(t => t.scrollWidth > t.clientWidth + 1 || t.getBoundingClientRect().height > 24).map(t => t.textContent);
      return { start: [Math.round(sb.top), Math.round(sb.bottom)], over, tags, n: document.querySelectorAll('.rs:not(.empty)').length };
    });
    if (full.n !== 4) probs.push('room not full: ' + full.n);
    if (full.start[1] > H || full.start[0] < 0) probs.push('full room: start not in view');
    if (full.over) probs.push(`full room: ${full.over} seat card(s) with content sticking out`);
    if (full.tags.length) probs.push('squeezed tags: ' + full.tags.join(','));
    if (OUT) await p.screenshot({ path: `${OUT}-room-${tag}-full.png` });
    report(`room ${tag}`, probs.concat(errs), `fits without scrolling: ${info.scrollH <= info.clientH}`);
    await ctx2.close(); await ctx.close();
  }
}

async function props(b) {
  for (const [W, H, lang] of [[390, 844, 'zh'], [390, 664, 'zh'], [375, 548, 'zh'], [320, 568, 'en'], [844, 390, 'zh'], [1280, 800, 'en']]) {
    const ctx = await ctxOf(b, W, H), p = await ctx.newPage();
    await seed(p, { name: 'Tester', lang, mj_prefs: { speed: 'fast', rules: { swap: false, rounds: 4 } }, mj_coach: 3 });
    await p.goto(BASE + '?autosolo=1');
    await p.waitForTimeout(900);
    for (let i = 0; i < 200; i++) {
      await p.waitForTimeout(120);
      const k = await p.evaluate(() => { const v = MJAPP.ui.view, o = v && v.opt; if (!o) return ''; if (o.k === 'que') { const q = document.querySelector('.banner .qbtn.rec'); if (q) q.click(); return 'que'; } return o.k; });
      if (k === 'turn' || k === 'claim') break;
    }
    await p.waitForTimeout(500);
    for (const rel of [1, 2, 3]) {
      const c = await p.evaluate(rel => { const r = document.querySelector('.seat.r' + rel + ' .av').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, rel);
      if (phone(W)) await p.touchscreen.tap(c.x, c.y); else await p.mouse.click(c.x, c.y);
      await p.waitForTimeout(450);
      const info = await p.evaluate(rel => {
        const pb = document.querySelector('.props'); if (!pb || pb.hidden) return null;
        const r = pb.getBoundingClientRect();
        const covers = [1, 2, 3].filter(x => x !== rel).filter(x => { const a = document.querySelector('.seat.r' + x + ' .av').getBoundingClientRect(); return !(a.right <= r.left || a.left >= r.right || a.bottom <= r.top || a.top >= r.bottom); });
        return { inView: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, covers };
      }, rel);
      const probs = [];
      if (!info) probs.push('no props bar'); else { if (!info.inView) probs.push('props bar off screen'); if (info.covers.length) probs.push('props bar covers the avatar of seat ' + info.covers.join(',')); }
      report(`props ${W}x${H} ${lang} seat ${rel}`, probs);
      if (OUT) await p.screenshot({ path: `${OUT}-props-${W}x${H}-r${rel}.png` });
      await p.evaluate(() => { const pb = document.querySelector('.props'); if (pb) pb.hidden = true; });
      await p.waitForTimeout(150);
    }
    await ctx.close();
  }
}

(async () => {
  const b = await chromium.launch();
  if (!ONLY || ONLY === 'lobby') await lobby(b);
  if (!ONLY || ONLY === 'room') await room(b);
  if (!ONLY || ONLY === 'props') await props(b);
  await b.close();
  console.log(bad ? `FAIL: ${bad} problem(s)` : 'all ok');
  process.exit(bad ? 1 : 0);
})();
