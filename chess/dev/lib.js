// Shared helpers for the browser checks in this folder (Playwright is expected to be installed globally).
// A static server must serve the repo root:  python3 -m http.server 8080 --bind 127.0.0.1
const { chromium } = require('playwright');
const path = require('path');
const BASE = process.env.URL || 'http://127.0.0.1:8080/chess/index.html';
const SHOTS = process.env.SHOTS || path.join(__dirname, 'shots');
try { require('fs').mkdirSync(SHOTS, { recursive: true }); } catch (e) {}
async function launch(o) { return chromium.launch(o); }
async function open(browser, o = {}) {
  const w = o.w || 390, h = o.h || 844, lang = o.lang || 'zh';
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || 2, hasTouch: w < 700, isMobile: w < 700, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  p.on('console', m => { if (m.type() == 'error') p.errs.push('CONSOLE ' + m.text()); });
  await p.addInitScript(a => { try { if (!sessionStorage.chInit) { sessionStorage.chInit = 1; if (!localStorage.mh_lang) localStorage.mh_lang = JSON.stringify(a.lang); if (a.name && !localStorage.mh_name) localStorage.mh_name = JSON.stringify(a.name); for (const k in (a.ls || {})) localStorage[k] = a.ls[k]; } } catch (e) {} },
    { lang, name: o.name === undefined ? (lang == 'zh' ? '阿超' : 'Zed') : o.name, ls: o.ls });
  await p.goto(BASE + (o.query || '') + (o.hash || ''));
  await p.waitForTimeout(400);
  return p;
}
// the centre of a square ('e4' or 0x88) on a board ('gb' game, 'rb' review, 'xb' explore), in page pixels
async function at(p, sq, board = 'gb') {
  return p.evaluate(([sq, b]) => { const A = CHAPP, B = A[b], s = typeof sq == 'string' ? A.E.sqOf(sq) : sq, r = B.el.getBoundingClientRect(), q = B.mid(s), k = r.width / B.W; return { x: r.left + q.x * k, y: r.top + q.y * k }; }, [sq, board]);
}
async function tap(p, sq, board = 'gb') { const pt = await at(p, sq, board); await p.mouse.click(pt.x, pt.y); }
// a move in UCI ('e2e4', 'e7e8q'): tap the piece, tap the square, pick the promotion piece if there is one
async function move(p, uci, board = 'gb') {
  await tap(p, uci.slice(0, 2), board); await p.waitForTimeout(120); await tap(p, uci.slice(2, 4), board);
  if (uci.length > 4) { await p.waitForTimeout(250); const i = 'qrbn'.indexOf(uci[4]); await p.evaluate(i => document.querySelectorAll('.promo .pp')[i].click(), i); }
}
async function drag(p, uci, board = 'gb') {
  const a = await at(p, uci.slice(0, 2), board), b = await at(p, uci.slice(2, 4), board);
  await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await p.mouse.move(b.x, b.y, { steps: 4 }); await p.mouse.up();
}
// a sensible legal move for the side to move in the game screen (a shallow search by the built-in engine)
async function anyMove(p, ms = 120) {
  return p.evaluate(ms => { const { G, E } = CHAPP; const pos = new E.Position(); pos.fromMoves(G.moves); if (!pos.hasLegal()) return ''; const r = new E.Search(pos).think({ timeMs: ms }); return E.uci(r && r.mv ? r.mv : pos.legalMoves()[0]); }, ms);
}
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full });
const click = (p, id) => p.evaluate(id => document.getElementById(id).click(), id);
const waitFor = (p, fn, arg, ms = 15000) => p.waitForFunction(fn, arg, { timeout: ms });
function report(...pages) { let bad = 0; pages.forEach((p, i) => { if (p.errs.length) { bad++; console.log('--- errors on page', i, '\n' + p.errs.join('\n')); } }); return bad; }
module.exports = { launch, open, at, tap, move, drag, anyMove, shot, click, waitFor, report, SHOTS };
