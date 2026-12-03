// Shared helpers for the browser checks in this folder (Playwright is expected to be installed globally).
// A static server must serve the repo root:  python3 -m http.server 8080 --bind 127.0.0.1
// The helpers drive the page the way a player does: real touches on a phone-sized page (through the browser's
// touch input, so scrolling, pointer capture and touch-action behave as on a phone) and a real mouse on a wide one.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const BASE = process.env.URL || 'http://127.0.0.1:8080/cafe/index.html';
const SHOTS = process.env.SHOTS || path.join(__dirname, 'shots');
try { fs.mkdirSync(SHOTS, { recursive: true }); } catch (e) {}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

async function launch(o) { return chromium.launch(o); }
// o: w, h, dpr (or the DPR environment variable, for sharp pictures), touch (default: a page narrower than 700px is a phone),
//    reduced (prefers-reduced-motion; or the REDUCED environment variable, to run any script that way), ls (localStorage to seed once), query, hash
async function open(browser, o = {}) {
  const w = o.w || 390, h = o.h || 844, touch = o.touch === undefined ? w < 700 : o.touch;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || +process.env.DPR || 1, hasTouch: touch, isMobile: touch, reducedMotion: (o.reduced || process.env.REDUCED) ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.errs = []; p.touch = touch; p.vw = w; p.vh = h;
  p.on('pageerror', e => p.errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  p.on('console', m => { if (m.type() == 'error') p.errs.push('CONSOLE ' + m.text()); });
  await p.addInitScript(ls => { try { if (!sessionStorage.cafeInit) { sessionStorage.cafeInit = 1; for (const k in (ls || {})) localStorage[k] = ls[k]; } } catch (e) {} }, o.ls || null);
  if (touch) p.cdp = await ctx.newCDPSession(p);
  await p.goto(BASE + (o.query || '') + (o.hash || ''));
  await p.waitForTimeout(400);
  return p;
}
// A long page scrolls inside <body> (html and body are one screen tall), so for a picture of the whole page the limits are lifted
// for a moment and the bottom bar is put at the end of the page.
async function shot(p, name, o = {}) {
  const f = path.join(SHOTS, name + '.png');
  if (o.full) await p.evaluate(() => { const s = document.createElement('style'); s.id = 'shot-full'; s.textContent = 'html,body{height:auto!important;overflow:visible!important}.hk-foot{position:static!important}.hk-page{padding-bottom:16px!important}'; document.head.appendChild(s); });
  await p.screenshot({ path: f, fullPage: !!o.full });
  if (o.full) await p.evaluate(() => { const s = document.getElementById('shot-full'); if (s) s.remove(); });
  return f;
}
function report(...pages) {
  let bad = 0;
  pages.forEach((p, i) => { if (p.errs.length) { bad++; console.log(`page ${i} errors:\n  ` + [...new Set(p.errs)].join('\n  ')); } });
  console.log(bad ? 'ERRORS on ' + bad + ' page(s)' : 'no page errors');
  return bad ? 1 : 0;
}
async function waitFor(p, fn, arg, timeout = 5000) { return p.waitForFunction(fn, arg, { timeout, polling: 50 }); }

// ---- a finger or a mouse ----
async function down(p, x, y) {
  if (p.touch) await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  else { await p.mouse.move(x, y); await p.mouse.down(); }
}
async function move(p, x, y) {
  if (p.touch) await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  else await p.mouse.move(x, y);
}
async function up(p) {
  if (p.touch) await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  else await p.mouse.up();
}
async function tapAt(p, x, y) { await down(p, x, y); await sleep(35); await up(p); }
async function drag(p, x0, y0, x1, y1, steps = 5, ms = 14) {
  await down(p, x0, y0);
  for (let i = 1; i <= steps; i++) { await move(p, x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps); await sleep(ms); }
  await up(p);
}
// the box of the first element that matches, scrolled into view first (a player scrolls to what they want to tap); null if there is none
async function rect(p, sel, o = {}) {
  return p.evaluate(([sel, nth, scroll]) => {
    const el = document.querySelectorAll(sel)[nth || 0];
    if (!el) return null;
    if (scroll) el.scrollIntoView({ block: 'center', inline: 'nearest' });   // the middle of the page: the bottom is under the fixed bar
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  }, [sel, o.nth || 0, o.scroll !== false]);
}
// tap the middle of an element. It fails loudly when something else is on top of that point, as it would for a finger.
async function tap(p, sel, o = {}) {
  const r = await rect(p, sel, o);
  if (!r) throw new Error('nothing to tap: ' + sel);
  const hit = await p.evaluate(([sel, nth, x, y]) => { const el = document.querySelectorAll(sel)[nth || 0], top = document.elementFromPoint(x, y); return !!top && (el === top || el.contains(top) || top.contains(el)) ? '' : (top ? top.tagName + '.' + String(top.className).slice(0, 60) : 'nothing'); }, [sel, o.nth || 0, r.cx, r.cy]);
  if (hit && !o.force) throw new Error('covered: ' + sel + ' is under ' + hit);
  await tapAt(p, r.cx, r.cy);
}
const state = p => p.evaluate(() => { const s = Game.state; return { phase: s.phase, day: s.save && s.save.day, money: s.save && Math.round(s.save.money), rep: s.save && s.save.rep, paused: s.paused, t: s.run && s.run.t, len: s.run && s.run.len, closing: !!(s.run && s.run.closing), tickets: s.run ? s.run.tickets.length : 0, cooking: !!(s.run && s.run.cooking) }; });

// ---- the cooking mini-games ----
const cookState = p => p.evaluate(() => {
  const r = document.querySelector('.mg-root'); if (!r) return { on: false };
  const st = r.querySelector('.mg-stage'), ov = r.querySelector('.mg-ov'), m = /mg-t-(\w+)/.exec(st.className);
  return { on: true, type: m && m[1], ov: ov.classList.contains('is-on') ? (/mg-ov-(\w+)/.exec(ov.className) || [])[1] : null, count: (r.querySelector('.mg-count') || {}).textContent || '' };
});
// Plays the cooking sheet that is open until it closes. skill 1 plays as well as this bot can; lower skill mistimes and mis-taps.
// Returns the kinds of step it met.
async function cook(p, o = {}) {
  const skill = o.skill == null ? 1 : o.skill, seen = [];
  let held = false, flip = false, guard = 0, lastType = null, stirA = 0;
  const release = async () => { if (held) { held = false; await up(p); } };
  while (guard++ < 4000) {
    const s = await cookState(p);
    if (!s.on) break;
    if (s.ov || !s.type) { await release(); lastType = null; await sleep(60); continue; }
    if (s.type !== lastType) { lastType = s.type; seen.push(s.type); flip = false; stirA = 0; await sleep(rnd(150, 350) * (2 - skill)); continue; }
    const st = await rect(p, '.mg-stage', { scroll: false });
    switch (s.type) {
      case 'chop': await tapAt(p, st.cx + rnd(-30, 30), st.cy + rnd(-30, 30)); await sleep(rnd(150, 200)); break;
      case 'timing': {
        if (skill >= 1) await p.waitForFunction(() => { const n = document.querySelector('.mg-needle'), z = document.querySelector('.mg-heat-zone'); if (!n || !z) return true; const pos = parseFloat(n.style.left) / 100, lo = parseFloat(z.style.left) / 100, w = parseFloat(z.style.width) / 100; return Math.abs(pos - (lo + w / 2)) < w * 0.16; }, null, { polling: 'raf', timeout: 5000 }).catch(() => {});
        else await sleep(rnd(300, 1400));
        await tapAt(p, st.cx, st.cy); await sleep(520); break;
      }
      case 'stir': {
        const w = await rect(p, '.mg-wok', { scroll: false }), R = w.w * 0.3;
        await down(p, w.cx + Math.cos(stirA) * R, w.cy + Math.sin(stirA) * R);
        for (let i = 0; i < 14; i++) { stirA += Math.PI / 7; await move(p, w.cx + Math.cos(stirA) * R, w.cy + Math.sin(stirA) * R); await sleep(38); }
        await up(p); break;
      }
      case 'sequence': {
        const want = await p.evaluate(() => { const c = document.querySelector('.mg-seq-slot.is-cur'); return c ? c.textContent : null; });
        if (want == null) { await sleep(60); break; }
        const btns = await p.evaluate(() => [...document.querySelectorAll('.mg-seq-btn')].map(b => { const r = b.getBoundingClientRect(); return { it: b.dataset.item, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
        const wrong = skill < 1 && Math.random() > skill, pool = btns.filter(b => (b.it === want) !== wrong), b = pool[Math.floor(Math.random() * pool.length)] || btns.find(b => b.it === want);
        await tapAt(p, b.x, b.y); await sleep(rnd(380, 620)); break;
      }
      case 'shake': {
        const b = await rect(p, '.mg-shake', { scroll: false });
        if (p.touch) { await down(p, b.cx, b.cy - 50); for (let i = 0; i < 6; i++) { const y = b.cy + (i % 2 ? -55 : 55); await move(p, b.cx, (b.cy + y) / 2); await sleep(20); await move(p, b.cx, y); await sleep(70); } await up(p); }
        else { flip = !flip; await tapAt(p, b.cx, b.cy + (flip ? -b.h * 0.3 : b.h * 0.3)); await sleep(rnd(170, 230)); }
        break;
      }
      case 'pour': {
        if (!held) { held = true; await down(p, st.cx, st.cy); }
        await p.waitForFunction(lead => { const l = document.querySelector('.mg-liquid'), t = document.querySelector('.mg-target'); if (!l || !t) return true; return parseFloat(l.style.height || '0') >= parseFloat(t.style.bottom) - lead; }, skill >= 1 ? 4.6 : rnd(-6, 14), { polling: 'raf', timeout: 9000 }).catch(() => {});
        await release(); await sleep(700); break;
      }
      case 'simmer': {
        const want = await p.evaluate(() => { const m = document.querySelector('.mg-thermo-mark'), z = document.querySelector('.mg-thermo-zone'); if (!m || !z) return null; const y = parseFloat(m.style.top), top = parseFloat(z.style.top), hh = parseFloat(z.style.height); return y > top + hh * 0.45; });
        if (want && !held) { held = true; await down(p, st.cx, st.cy); } else if (!want && held) await release();
        await sleep(skill >= 1 ? 40 : rnd(120, 420)); break;
      }
      case 'swipe': {
        const dir = await p.evaluate(() => { const g = document.querySelector('.mg-sw-ghost'); return g ? g.dataset.dir : ''; });
        if (!dir) { await sleep(60); break; }
        const pad = await rect(p, '.mg-sw-pad', { scroll: false });
        const all = ['up', 'down', 'left', 'right'], d = skill < 1 && Math.random() > skill ? all[Math.floor(Math.random() * 4)] : dir;
        const dx = d === 'left' ? -70 : d === 'right' ? 70 : 0, dy = d === 'up' ? -70 : d === 'down' ? 70 : 0;
        await drag(p, pad.cx - dx / 2, pad.cy - dy / 2, pad.cx + dx / 2, pad.cy + dy / 2, 4, 16); await sleep(rnd(330, 480)); break;
      }
      case 'pick': {
        const hit = await p.evaluate(wrong => {
          const want = document.querySelector('.mg-pk-want b').textContent, belt = document.querySelector('.mg-pk-beltwrap').getBoundingClientRect();
          for (const el of document.querySelectorAll('.mg-pk-item')) {
            if (el.classList.contains('is-got') || el.classList.contains('is-wrong') || el.style.visibility === 'hidden') continue;
            const r = el.getBoundingClientRect();
            if ((el.textContent === want) !== wrong && r.left > belt.left + 6 && r.right < belt.right - 6) return { x: r.left + r.width / 2 - 6, y: r.top + r.height / 2 };
          }
          return null;
        }, skill < 1 && Math.random() > skill);
        if (hit) { await tapAt(p, hit.x, hit.y); await sleep(rnd(320, 480)); } else await sleep(70);
        break;
      }
      case 'bake': {
        if (skill >= 1) await p.waitForFunction(() => { const f = document.querySelector('.mg-bk-fill'), i = document.querySelector('.mg-bk-ideal'); if (!f || !i) return true; return parseFloat(f.style.width || '0') >= parseFloat(i.style.left) - 1.2; }, null, { polling: 'raf', timeout: 30000 }).catch(() => {});
        else await sleep(rnd(1500, 5000));
        const b = await rect(p, '.mg-bk-btn', { scroll: false });
        if (b) await tapAt(p, b.cx, b.cy);
        await sleep(450); break;
      }
      default: await sleep(100);
    }
  }
  await release();
  return seen;
}

// ---- a shift in the hall ----
// What a player could tap next, most urgent first: [kind, selector, nth]
const todo = p => p.evaluate(() => {
  const out = [], q = (sel) => [...document.querySelectorAll(sel)];
  const idx = (sel, el) => q(sel).indexOf(el);
  q('.hk-table.st-pay').forEach(el => { if (!el.querySelector('.hk-bub-claim')) out.push(['collect', '.hk-table', idx('.hk-table', el)]); });
  q('.hk-table.is-ready').forEach(el => { if (!el.querySelector('.hk-bub-claim')) out.push(['serve', '.hk-table', idx('.hk-table', el)]); });
  q('.hk-table.st-order').forEach(el => { if (!el.querySelector('.hk-bub-claim')) out.push(['order', '.hk-table', idx('.hk-table', el)]); });
  q('.hk-staff-chip.is-slacking').forEach(el => out.push(['wake', '.hk-staff-chip', idx('.hk-staff-chip', el)]));
  q('.hk-rail [data-act="send"]').forEach(el => out.push(['send', '.hk-rail [data-act="send"]', idx('.hk-rail [data-act="send"]', el)]));
  q('.hk-table.is-dirty').forEach(el => out.push(['clean', '.hk-table', idx('.hk-table', el)]));
  q('.hk-rail .hk-item.st-todo').forEach(el => out.push(['cook', '.hk-rail .hk-item.st-todo', idx('.hk-rail .hk-item.st-todo', el)]));
  q('.hk-rail [data-act="pack"]').forEach(el => out.push(['pack', '.hk-rail [data-act="pack"]', idx('.hk-rail [data-act="pack"]', el)]));
  return out;
});
// Plays the shift that is open until the day is over. o.skill as in cook(); o.pace = [min, max] ms between taps; o.wrong = chance of a
// stray tap (an empty table, a table that is still eating); o.max = stop after that many seconds. Returns counts of what it did.
async function shift(p, o = {}) {
  const pace = o.pace || [400, 900], did = { order: 0, serve: 0, collect: 0, cook: 0, clean: 0, wake: 0, pack: 0, send: 0, stray: 0, steps: {} }, t0 = Date.now();
  for (;;) {
    const s = await state(p);
    if (s.phase !== 'biz') break;
    if (o.max && Date.now() - t0 > o.max * 1000) break;
    if (await p.evaluate(() => !!document.querySelector('.mg-root'))) { (await cook(p, o)).forEach(t => { did.steps[t] = (did.steps[t] || 0) + 1; }); continue; }
    if (o.wrong && Math.random() < o.wrong) {
      const n = await p.evaluate(() => document.querySelectorAll('.hk-table').length);
      const r = await rect(p, '.hk-table', { nth: Math.floor(Math.random() * n) });
      if (r) { await tapAt(p, r.cx, r.cy); did.stray++; await sleep(rnd(pace[0], pace[1])); continue; }
    }
    const list = await todo(p);
    if (!list.length) { await sleep(250); continue; }
    const [kind, sel, nth] = list[0];
    try { await tap(p, sel, { nth }); did[kind]++; } catch (e) { if (o.log) console.log('  tap failed:', kind, e.message); }
    await sleep(rnd(pace[0], pace[1]));
  }
  return did;
}

module.exports = { BASE, SHOTS, launch, open, shot, report, waitFor, sleep, rnd, down, move, up, tapAt, drag, rect, tap, state, cookState, cook, todo, shift };
