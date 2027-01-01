// The feedback window, checked in a headless browser: node feedback/dev/check.js [folder for pictures] [--only=files,games,window,send,wait,tip] [--game=poker,tails]
// Needs Playwright. No note leaves this computer: the script plays the mail service itself, with a made-up key.
//   files    every game folder has its names, colours and drawing in feedback/feedback.js, the present loader in its page, a button in its
//            lobby and one in its menu, and says where the player is; both languages have the same words
//   games    in every page: the lobby's button is in sight and can be tapped at five sizes, the window opens with the game's name, keys typed
//            into it stay out of the game, Esc closes it, and the place of the player is given in words (tails needs a few minutes: it draws in 3D)
//   window   the window fits the screen at eleven sizes in both languages, also with a long note and with the keyboard up
//   send     a note arrives with everything it should carry, the draft is kept until then; without a key the note is copied instead
//   wait     a note that could not be sent waits on the phone and goes out on the next visit; at most twenty a day
//   tip      the small pointer at the button comes once, after six minutes in a game; without a key it stays away
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { ROOT, serve } = require('../../hub/dev/lib');
const args = process.argv.slice(2), shots = args.find(a => !a.startsWith('--')), opt = n => (args.find(a => a.startsWith(`--${n}=`)) || '').slice(n.length + 3).split(',').filter(Boolean);
const only = opt('only'), want = part => !only.length || only.includes(part); if (shots) fs.mkdirSync(shots, { recursive: true });
let passes = 0, fails = 0; const ok = (c, msg, more) => { if (c) passes++; else { fails++; console.log('FAIL', msg, more === undefined ? '' : JSON.stringify(more).slice(0, 300)); } }, eq = (a, b, msg) => ok(a === b, `${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);
const rd = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8'), sleep = ms => new Promise(r => setTimeout(r, ms));
const folders = fs.readdirSync(ROOT).filter(d => d !== 'hub' && !d.startsWith('.') && fs.existsSync(path.join(ROOT, d, 'index.html'))).sort(), PAGES = ['hub', ...folders], some = opt('game'), pages = some.length ? PAGES.filter(g => some.includes(g)) : PAGES;
const SRC = rd('feedback', 'feedback.js');
// the tables at the top of the window's file, read out of it
const TABLE = (() => { const a = SRC.indexOf('const GAMES = {'), b = SRC.indexOf('const svg = (box'); return new Function(SRC.slice(a, b) + '\nreturn { GAMES, TAGS, KINDS, WORDS, MARKS };')(); })();

function files() {
  const { GAMES, TAGS, KINDS, WORDS, MARKS } = TABLE, loader = rd('poker', 'src', 'feedback.js').trim(), HAN = /[\u3400-\u9fff]/;
  for (const g of PAGES) {
    const page = g === 'hub' ? rd('index.html') : rd(g, 'index.html'), dir = g === 'hub' ? 'hub' : path.join(g, 'src'), G = GAMES[g];
    ok(G, `${g}: no line in GAMES`); if (!G) continue; ok(MARKS[g], `${g}: no drawing in MARKS`);
    if (g !== 'hub') ok(G.zh && G.en && HAN.test(G.zh) && !HAN.test(G.en), `${g}: a name in both languages`);
    for (const k of ['a', 'b', 'ink', 'dim', 'ac', 'on', 'pen']) ok(/^#[0-9a-f]{6}$/i.test(G[k]), `${g}: the colour ${k}`, G[k]); ok(G.btn && G.btn.length === 3, `${g}: three colours for the button`);
    for (const k of Object.keys(G.tag || {})) for (const t of G.tag[k]) ok(KINDS.includes(k) && t.length === 2 && HAN.test(t[0]) && !HAN.test(t[1]), `${g}: a tag in both languages`, t);
    ok(page.includes(loader.replace('@@GAME@@', g)), `${g}: the page does not carry the present poker/src/feedback.js: build it again`);
    const own = []; (function walk(d) { for (const f of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/^(dev|fonts|vendor|tests|node_modules)$/.test(f.name)) walk(p); } else if (/\.(js|html)$/.test(f.name) && f.name !== 'feedback.js') own.push(rd(p)); } })(dir);
    const all = own.join('\n'); ok(/data-fb[^\w]{1,6}lobby|dataset\.fb = 'lobby'/.test(all), `${g}: no button marked data-fb="lobby"`); if (g === 'hub') continue;
    ok(/data-fb[^\w]{1,6}menu|dataset\.fb = 'menu'/.test(all), `${g}: no button marked data-fb="menu" in the game's own menu`); ok(/\bFB\.at\s*=/.test(all), `${g}: FB.at does not say where the player is`);
  }
  for (const g of Object.keys(GAMES)) ok(PAGES.includes(g), `${g} is in GAMES but has no page`);
  // the words
  const keys = (o, at) => Object.keys(o).flatMap(k => o[k] && typeof o[k] === 'object' ? keys(o[k], at + k + '.') : [at + k + (typeof o[k] === 'function' ? '()' : '')]).sort().join(' ');
  eq(keys(WORDS.zh, ''), keys(WORDS.en, ''), 'both languages have the same words'); const flat = o => Object.values(o).flatMap(v => typeof v === 'string' ? [v] : typeof v === 'object' ? flat(v) : [String(v('7', '2'))]);
  for (const w of flat(WORDS.en)) ok(!HAN.test(w), 'no Chinese in the English words', w); for (const w of [...flat(WORDS.zh), ...flat(WORDS.en)]) ok(!/–/.test(w), 'no en dash', w);
  for (const k of KINDS) for (const t of TAGS[k]) ok(t.length === 2 && HAN.test(t[0]) && !HAN.test(t[1]), 'a tag in both languages', t);
  // the public page must not tell who reads the notes
  ok(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(SRC.replace(/`[^`]*`/g, '')), 'no e-mail address in feedback/feedback.js'); const key = /const KEY = '([^']*)'/.exec(SRC); ok(key, 'the line with KEY'); if (key && !key[1]) console.log('(KEY is empty: the window copies the note instead of sending it)');
}

// ----- the browser -----
const FLAGS = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
const SAVES = { tails: { mh_tl_save: { v: 1, animal: 'cat', races: 5 } }, dance: { mh_dn_save: { v: 1, coins: 3000, dancer: 'nova', seen: { hello: 1 } } } };
// opens a page. o: lang, w, h, touch, key ('' = without one), save (more to store), mail: (n, fields) => 'ok' | 'down' | 'no' | 'odd' (refused for security reasons, 400) decides what the mail service does; box.got are the notes that came in
async function open(b, site, game, o) {
  o = Object.assign({ lang: 'zh', w: 390, h: 664, touch: true, key: 'check-key', mail: () => 'ok' }, o); const box = { got: [], errs: [] };
  const c = await b.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: 1, hasTouch: o.touch, isMobile: o.touch, locale: o.lang === 'zh' ? 'zh-CN' : 'en-US', permissions: ['clipboard-read', 'clipboard-write'] });
  await c.addInitScript(([l, s]) => { if (sessionStorage.getItem('set')) return; sessionStorage.setItem('set', '1'); const p = (k, v) => localStorage.setItem(k, JSON.stringify(v)); p('mh_lang', l); p('mh_name', l === 'zh' ? '小满' : 'Robin'); p('mh_av', 3); for (const k in s) p(k, s[k]); }, [o.lang, Object.assign({}, SAVES[game], o.save)]);
  const p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => box.errs.push(e.message));
  await p.route('**/feedback/feedback.js*', r => r.fulfill({ contentType: 'text/javascript', body: SRC.replace(/const KEY = '[^']*'/, () => `const KEY = '${o.key}'`) }));
  await p.route('https://api.web3forms.com/**', async r => {
    const q = r.request(), raw = q.postData() || '', f = {}; for (const m of raw.matchAll(/name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n--/g)) f[m[1]] = m[2]; const say = o.mail(box.got.length, f); if (say === 'down') return r.abort();
    if (say === 'ok') box.got.push(f); await sleep(250); await r.fulfill({ status: say === 'odd' ? 400 : 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(say === 'ok' ? { success: true } : { success: false, message: 'no' }) });
  });
  await p.goto(site + (game === 'hub' ? '' : game + '/') + (game === 'dance' ? '?no3d' : ''), { waitUntil: 'load', timeout: 120000 });
  if (game === 'tails') await p.waitForFunction("document.documentElement.classList.contains('up')", null, { timeout: 120000 });
  await p.waitForFunction(() => [...document.querySelectorAll('[data-fb="lobby"]')].some(b => b.offsetParent), null, { timeout: 60000 }); await p.waitForTimeout(900);
  Object.assign(box, { p, c, o, el: s => p.locator('#fbwin ' + s).first(), up: () => p.waitForFunction(() => { const w = document.querySelector('#fbwin'); return w && w.shadowRoot.querySelector('.w.on'); }), says: s => p.waitForFunction(x => { const w = document.querySelector('#fbwin'), h = w && w.shadowRoot.querySelector('.say h3'); return h && h.textContent === x; }, s, { timeout: 20000 }), store: k => p.evaluate(x => JSON.parse(localStorage.getItem('mh_fb_' + x)), k) });
  return box;
}
const pic = async (x, name) => { if (shots) await x.p.screenshot({ path: path.join(shots, name + '.png') }); };

async function game(b, site, g) {
  for (const lang of g === 'cafe' ? ['zh'] : ['zh', 'en']) {
    const x = await open(b, site, g, { lang }), { p } = x, W = TABLE.WORDS[lang], at = `${g} ${lang}`;
    try {
      for (const [w, h] of [[390, 664], [320, 568], [360, 740], [844, 340], [1280, 800]]) {
        await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(g === 'tails' ? 1200 : 450);
        const r = await p.evaluate(() => { const b = [...document.querySelectorAll('[data-fb="lobby"]')].find(x => x.offsetParent); if (!b) return 'none'; const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { box: [r.left, r.top, r.right, r.bottom].map(Math.round), hit: !!e && (e === b || b.contains(e)), name: (b.getAttribute('aria-label') || b.textContent).trim(), wide: document.documentElement.scrollWidth }; });
        ok(r !== 'none' && r.hit && r.box[0] >= 0 && r.box[1] >= 0 && r.box[2] <= w && r.box[3] <= h, `${at} ${w}×${h}: the button in the lobby is in sight and free`, r); if (r === 'none') continue;
        ok(r.box[2] - r.box[0] >= 34 && r.box[3] - r.box[1] >= 34, `${at} ${w}×${h}: the button is large enough`, r.box); ok(r.name, `${at}: the button has a name`); ok(r.wide <= w, `${at} ${w}×${h}: the page is not wider than the screen`, r.wide);
      }
      await p.setViewportSize({ width: 390, height: 664 }); await p.waitForTimeout(g === 'tails' ? 1200 : 450);
      await p.evaluate(() => { window.GOT = []; for (const n of ['keydown', 'keypress', 'keyup']) { addEventListener(n, e => GOT.push(n + ' ' + e.key), true); document.addEventListener(n, e => GOT.push(n + ' ' + e.key)); } });
      await p.locator('[data-fb="lobby"]:visible').first().click(); await x.up();
      const T = TABLE.GAMES[g], title = await x.el('h2').textContent(); if (g === 'match') ok(title.length > 4, `${at}: the window's title`, title); else eq(title, W.title(T[lang]), `${at}: the window's title`);
      await x.el('textarea').click(); await p.keyboard.type('rw 1 '); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Escape'); await p.waitForTimeout(420);
      eq(await p.evaluate(() => GOT.join()), '', `${at}: keys typed into the window stay out of the game`); eq((await x.store('draft') || {}).text, 'rw 1 \n', `${at}: the draft is kept`); ok(await p.evaluate(() => !document.querySelector('#fbwin') && !FB.on), `${at}: Esc closes the window`);
      await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('F9'); ok(await p.evaluate(() => GOT.length > 0), `${at}: the keys belong to the game again`);
      await p.locator('[data-fb="lobby"]:visible').first().click(); await x.up(); eq(await x.el('textarea').inputValue(), 'rw 1 \n', `${at}: the draft is there again`);
      await x.el('.kind[data-k=bug]').click(); const tags = await x.el('.tags').innerText(); ok(tags.split('\n').length >= 4, `${at}: words to tap`, tags);
      await x.el('.info button').click(); const where = await x.el('dl dd').textContent(); ok(where && !/undefined|null|NaN|\[object|\?$/.test(where), `${at}: where the player is`, where); ok(lang === 'zh' ? !/[a-z]{2,}/i.test(where) : !/[\u3400-\u9fff]/.test(where), `${at}: the place is said in the language of the page`, where); await p.waitForTimeout(400); await pic(x, `game-${g}-${lang}`); console.log(`${at}: ${where}`);
      ok(!x.errs.length, `${at}: no errors in the page`, x.errs);
    } catch (e) { ok(false, `${at}: ${String(e.message).split('\n')[0]}`); await pic(x, `stop-${g}-${lang}`); } finally { await x.c.close(); }
  }
}

async function windows(b, site) {
  const SIZES = [[390, 664], [375, 548], [320, 500], [360, 740], [430, 932], [844, 340], [667, 331], [568, 320], [820, 1180], [1280, 720], [390, 330]], LONG = { zh: '跑到第三圈的时候突然不动了，点哪里都没有反应，只好关掉重开。'.repeat(6), en: 'In the third lap everything stopped and nothing answered my taps, so I had to close the page. '.repeat(5) };
  await Promise.all([['hub', 'zh'], ['cafe', 'zh'], ['hoops', 'en'], ['mahjong', 'en']].map(async ([g, lang]) => {
    const x = await open(b, site, g, { lang }), { p } = x;
    try {
      await p.evaluate(() => FB.open('check')); await x.up(); await p.waitForTimeout(500); await x.el('.kind[data-k=hard]').click(); await x.el('textarea').fill(LONG[lang]);
      for (const [w, h] of SIZES) {
        await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(480);
        const r = await p.evaluate(() => { const s = document.querySelector('#fbwin').shadowRoot, q = e => { const r = s.querySelector(e).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, B = s.querySelector('.body'); return { card: q('.card'), go: q('.ft .go'), side: B.scrollWidth - B.clientWidth, goText: s.querySelector('.ft .go').scrollWidth - s.querySelector('.ft .go').clientWidth, tags: [...s.querySelectorAll('.tag')].every(t => t.getBoundingClientRect().right <= s.querySelector('.paper').getBoundingClientRect().right), kinds: [...s.querySelectorAll('.kind span')].every(t => t.scrollWidth <= t.parentNode.clientWidth) }; });
        const at = `window ${g} ${lang} ${w}×${h}`; ok(r.card[0] >= 0 && r.card[1] >= 0 && r.card[2] <= w && r.card[3] <= h, `${at}: the card is on the screen`, r.card); ok(r.go[1] >= r.card[1] && r.go[3] <= r.card[3] && r.go[3] <= h, `${at}: the button is in sight`, r.go); ok(r.side <= 1 && r.goText <= 0 && r.tags && r.kinds, `${at}: nothing sticks out`, r); await pic(x, `window-${g}-${w}x${h}`);
      }
      ok(!x.errs.length, `window ${g}: no errors in the page`, x.errs);
    } catch (e) { ok(false, `window ${g}: ${String(e.message).split('\n')[0]}`); } finally { await x.c.close(); }
  }));
}

async function sending(b, site) {
  const Z = TABLE.WORDS.zh;
  { const x = await open(b, site, 'poker', {}), { p } = x; await p.locator('[data-fb="lobby"]:visible').first().click(); await x.up(); await p.waitForTimeout(450);
    await x.el('.ft .go').click(); eq(await x.el('.tip').textContent(), Z.need, 'an empty note is not sent'); eq(x.got.length, 0, 'nothing went out yet');
    await x.el('.kind[data-k=bug]').click(); await x.el('.tag').click(); await x.el('textarea').fill('翻牌以后\n筹码少了 20'); await x.el('.sign input').fill('阿珊 wx-shan88'); ok((await x.store('draft')).tags.length === 1, 'the draft keeps the tag'); await x.el('.ft .go').click(); await x.says(Z.sent); await pic(x, 'send-sent');
    const f = x.got[0] || {}; eq(x.got.length, 1, 'one note arrived'); eq(f.access_key, 'check-key', 'it carries the key'); eq(f.message, '翻牌以后\n筹码少了 20'.replace(/\n/g, f.message && f.message.includes('\r\n') ? '\r\n' : '\n'), 'its words'); ok(/德州扑克/.test(f.subject) && /出问题/.test(f.subject) && /筹码少了/.test(f.subject), 'its subject names the game, the kind and the first words', f.subject);
    eq(f.game, '德州扑克 (poker)', 'the game'); eq(f.tags, TABLE.GAMES.poker.tag.bug[0][0], 'the tag'); eq(f.name, '阿珊 wx-shan88', 'the name'); eq(f.from_name, '阿珊 wx-shan88', 'who it is from'); for (const k of ['where', 'device', 'browser', 'screen', 'page', 'open', 'time', 'note']) ok(f[k], 'the note says ' + k, f); ok(!('replyto' in f), 'no reply address without an e-mail'); ok(/大厅/.test(f.where), 'where: the lobby', f.where);
    eq(await x.store('draft'), null, 'the draft is gone'); eq(await x.store('q'), null, 'nothing waits'); eq((await x.store('d') || {}).n, 1, 'one note today'); ok(/阿珊/.test(await x.el('.say p').textContent()), 'thanks by name');
    await x.el('.say .alt').click(); await p.waitForTimeout(300); eq(await x.el('textarea').inputValue(), '', 'an empty sheet for another one'); await x.el('.kind[data-k=love]').click(); await x.el('.sign input').fill('Lin lin@example.com'); await x.el('.ft .go').click(); await x.says(Z.sent); eq((x.got[1] || {}).replyto, 'lin@example.com', 'an e-mail in the name becomes the reply address'); eq((x.got[1] || {}).message, Z.kinds.love, 'a tap alone is a note too');
    await x.el('.say .go').click(); await p.waitForTimeout(420); ok(await p.evaluate(() => !document.querySelector('#fbwin')), 'back to the game'); ok(!x.errs.length, 'send: no errors in the page', x.errs); await x.c.close(); }
  { const x = await open(b, site, 'chess', { key: '' }), { p } = x; await p.locator('[data-fb="lobby"]:visible').first().click(); await x.up(); await p.waitForTimeout(450); eq((await x.el('.ft .go').innerText()).trim(), Z.copyBtn, 'without a key the button copies'); await x.el('textarea').fill('电脑太强了'); await x.el('.ft .go').click(); await x.says(Z.copied); await pic(x, 'send-copied');
    const t = await p.evaluate(() => navigator.clipboard.readText()); ok(/国际象棋/.test(t) && /电脑太强了/.test(t) && /小满/.test(t), 'the copied text has the game, the words and the name', t); eq(x.got.length, 0, 'nothing was sent'); await x.c.close(); }
}

async function waiting(b, site) {
  const Z = TABLE.WORDS.zh; let line = 'down';
  { const x = await open(b, site, 'cipher', { mail: () => line }), { p } = x; await p.locator('[data-fb="lobby"]:visible').first().click(); await x.up(); await p.waitForTimeout(450); await x.el('textarea').fill('第一封'); await x.el('.ft .go').click(); await x.says(Z.bad); await p.waitForTimeout(500); await pic(x, 'wait-failed');
    eq(((await x.store('q')) || []).length, 1, 'a note that could not be sent waits'); eq(await x.el('.say p').textContent(), Z.badWhy.wall + Z.kept, 'it says that the service cannot be reached'); line = 'no'; await x.el('.say .go').click(); await p.waitForTimeout(2600); await x.says(Z.bad); eq(((await x.store('q')) || []).length, 1, 'it still waits after a refusal, once'); eq(await x.el('.say p').textContent(), Z.badWhy.no('200 no') + Z.kept, 'it says what the service said'); await x.el('.say .alt').click(); await x.says(Z.copied); ok(/第一封/.test(await p.evaluate(() => navigator.clipboard.readText())), 'it can be copied');
    line = 'ok'; await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => { const n = document.querySelector('#fbnote'); return n && n.shadowRoot.querySelector('.toast.on'); }, null, { timeout: 40000 }); await pic(x, 'wait-later'); eq(x.got.length, 1, 'it went out on the next visit'); eq((x.got[0] || {}).message, '第一封', 'the same words'); eq(await x.store('q'), null, 'nothing waits any more'); ok(!x.errs.length, 'wait: no errors in the page', x.errs); await x.c.close(); }
  /* the service refuses letters for how they are written: the facts go without ' · ', and a refused letter goes again with less in it */
  for (const [what, no, want] of [['the facts', f => 'where' in f, f => !('where' in f) && f.message === '好玩！(真的) <3 · 谢谢' && /没有附上/.test(f.facts)], ['the signs too', f => /[()<·]/.test(f.message + f.subject + f.game), f => f.message === '好玩！ 真的 3 谢谢' && /标点/.test(f.facts)]]) {
    const seen = [], x = await open(b, site, 'chess', { mail: (n, f) => { seen.push(f); return no(f) ? 'odd' : 'ok'; } }), { p } = x; await p.locator('[data-fb="lobby"]:visible').first().click(); await x.up(); await p.waitForTimeout(450); await x.el('textarea').fill('好玩！(真的) <3 · 谢谢'); await x.el('.ft .go').click(); await x.says(Z.sent);
    ok(x.got.length === 1 && want(x.got[0]), 'refused because of ' + what + ': it goes without', x.got); ok(seen[0].where && !/ · /.test(seen[0].where + seen[0].subject.replace(seen[0].message.slice(0, 40), '')), 'the facts go with commas', seen[0]); eq(await x.store('q'), null, 'nothing waits'); await x.c.close(); }
  { const x = await open(b, site, 'chess'), { p } = x; await p.evaluate(() => { const f = window.fetch; window.fetch = (u, o) => o && o.keepalive ? Promise.reject(new TypeError('no keepalive here')) : f(u, o); }); await p.locator('[data-fb="lobby"]:visible').first().click(); await x.up(); await p.waitForTimeout(450); await x.el('textarea').fill('第二次才行'); await x.el('.ft .go').click(); await x.says(Z.sent); eq(x.got.length, 1, 'a browser that refuses keepalive sends it at the second try'); eq(await x.store('q'), null, 'and nothing waits'); await x.c.close(); }
  { const x = await open(b, site, 'chess', { save: { mh_fb_d: { d: new Date().toDateString(), n: 20 } } }), { p } = x; await p.locator('[data-fb="lobby"]:visible').first().click(); await x.up(); await p.waitForTimeout(450); await x.el('textarea').fill('第二十一封'); await x.el('.ft .go').click(); await x.says(Z.full); eq(x.got.length, 0, 'twenty a day at most'); await x.c.close(); }
}

async function tip(b, site) {
  const x = await open(b, site, 'shiba', { save: { mh_fb_t: { m: { shiba: 5.9 } } } }), { p } = x, Z = TABLE.WORDS.zh;
  await p.waitForFunction(() => { const n = document.querySelector('#fbnote'); return n && n.shadowRoot.querySelector('.tip.on'); }, null, { timeout: 60000 }); await p.waitForTimeout(400); await pic(x, 'tip');
  const r = await p.evaluate(() => { const n = document.querySelector('#fbnote').shadowRoot.querySelector('.n'), a = n.getBoundingClientRect(), b = [...document.querySelectorAll('[data-fb="lobby"]')].find(x => x.offsetParent).getBoundingClientRect(), i = n.querySelector('i').getBoundingClientRect(); return { words: n.querySelector('.t').textContent, left: a.left, right: a.right, under: a.top - b.bottom, arrow: Math.abs((i.left + i.right) / 2 - (b.left + b.right) / 2) }; });
  eq(r.words, Z.nudge, 'the pointer says what it is for'); ok(r.left >= 0 && r.right <= 390 && r.under >= 0 && r.under < 24 && r.arrow < 3, 'it stands under the button', r); const t = await x.store('t'); ok(t.s.shiba === 1 && t.l > 0, 'it is remembered', t);
  await p.locator('#fbnote .n').click(); await x.up(); ok(true, 'a tap opens the window'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok(!x.errs.length, 'tip: no errors in the page', x.errs); await x.c.close();
  const y = await open(b, site, 'shiba', { key: '', save: { mh_fb_t: { m: { shiba: 5.9 } } } }); await y.p.waitForFunction(() => { const t = JSON.parse(localStorage.getItem('mh_fb_t')); return t.m.shiba > 6; }, null, { timeout: 60000 }); await y.p.waitForTimeout(600);
  ok(await y.p.evaluate(() => !document.querySelector('#fbnote')), 'without a key there is no pointer'); await y.c.close();
}

(async () => {
  if (want('files')) files(); const rest = ['games', 'window', 'send', 'wait', 'tip'].filter(want);
  if (rest.length) {
    const S = await serve(), b = await chromium.launch(FLAGS), jobs = [];
    const run = (n, f) => jobs.push(async () => { try { await f(); } catch (e) { ok(false, `${n} stopped: ${String(e.message).split('\n')[0]}`); } });
    if (want('games')) for (const g of pages.slice().sort((a, c) => (c === 'tails') - (a === 'tails'))) run(g, () => game(b, S.url, g)); if (want('window')) run('window', () => windows(b, S.url)); if (want('send')) run('send', () => sending(b, S.url)); if (want('wait')) run('wait', () => waiting(b, S.url)); if (want('tip')) run('tip', () => tip(b, S.url));
    await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); })); await b.close(); S.close();
  }
  console.log(`${passes} checks passed${fails ? `, ${fails} failed` : ''}`); process.exit(fails ? 1 : 0);
})();
