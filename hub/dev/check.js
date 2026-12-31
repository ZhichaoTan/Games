// The home page, checked in a headless browser: node hub/dev/check.js [folder for screenshots] [--only=files,layout,pictures,actions,others,entry]
// Needs Playwright, and python3 for the build check (with fontTools it also checks the brush font).
//   1. the files: the root index.html is what hub/build.py makes from the sources, every game folder has a card and a line in
//      the feedback window, the pictures the page points to exist, and the brush font has every character drawn with it
//   2. the layout at six screen sizes in both languages: the page can't scroll sideways, no title reaches its Play button,
//      the words keep clear of the moon, each language shows only its own writing, and no picture is painted over its title
//      (the pictures come from the games' own folders, so this is the check to run after a game changes its art)
//   3. what people do: change the language, jump to a card, ask for a pick, set a name and avatar, open a game and
//      come back, use the keyboard, follow an old invite link, and the same with reduced motion and on a first visit
//   4. the way into each game: the colour a card grows into is dark where the real game page is dark and light where it is light
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), zlib = require('zlib');
const { ROOT, serve } = require('./lib');

const args = process.argv.slice(2), shots = args.find(a => !a.startsWith('--'));
const only = (args.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean), want = part => !only.length || only.includes(part);
if (shots) fs.mkdirSync(shots, { recursive: true });
let passes = 0, fails = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('FAIL', msg); } };
const eq = (a, b, msg) => ok(a === b, `${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);
const CJK = /[㐀-鿿]/;

// the game folders: every folder at the top of the repo that holds a page of its own
const games = fs.readdirSync(ROOT).filter(d => d !== 'hub' && !d.startsWith('.') && fs.existsSync(path.join(ROOT, d, 'index.html'))).sort();
const src = fs.readFileSync(path.join(ROOT, 'hub', 'index.html'), 'utf8');

function files() {
  // 1a. the root index.html is a fresh build
  const tmp = path.join(os.tmpdir(), `hub-build-${process.pid}.html`);
  try {
    cp.execFileSync('python3', [path.join(ROOT, 'hub', 'build.py'), tmp], { stdio: 'pipe' });
    ok(fs.readFileSync(tmp, 'utf8') === fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), 'the root index.html is out of date: run python3 hub/build.py');
  } catch (e) { ok(false, 'hub/build.py failed: ' + String(e.stderr || e).slice(0, 400)); }
  try { fs.unlinkSync(tmp); } catch (e) {}
  // 1b. a card for every game folder, in the list and in the plain links shown without scripts, and its name in the feedback window
  const fb = fs.readFileSync(path.join(ROOT, 'feedback', 'feedback.js'), 'utf8');
  for (const g of games) {
    ok(src.includes(`{ id: '${g}', href: '${g}/'`), `no card for the folder ${g}/`);
    ok(src.includes(`<a href="${g}/">`), `the no-script list lacks ${g}/`);
    ok(fb.includes(`\n    ${g}: { zh: '`), `no line for ${g} in GAMES in feedback/feedback.js (feedback/dev/check.js looks at the rest)`);
  }
  // 1c. the pictures the page points to
  for (const m of src.matchAll(/(?:href|content)="(?:https:\/\/zhichaotan\.github\.io\/Games\/)?(hub\/[\w.-]+\.(?:png|jpg))"/g)) ok(fs.existsSync(path.join(ROOT, m[1])), `${m[1]} is missing: run node hub/dev/images.js`);
}

// the characters drawn with the brush font must all be in the subset (hub/makefont.py lists them, the font file holds them)
function brush(drawn) {
  const mk = fs.readFileSync(path.join(ROOT, 'hub', 'makefont.py'), 'utf8'), listed = new Set(mk.match(/TEXT = '([^']*)'/)[1]);
  const lack = [...drawn].filter(c => !listed.has(c));
  ok(!lack.length, `hub/makefont.py lacks the brush characters ${lack.join('')}: add them to TEXT and run it`);
  try {
    const have = new Set(JSON.parse(cp.execFileSync('python3', ['-I', '-c', 'import sys,json;from fontTools.ttLib import TTFont;print(json.dumps(sorted(TTFont(sys.argv[1]).getBestCmap().keys())))', path.join(ROOT, 'hub', 'fonts', 'mashanzheng-hub.woff2')], { stdio: 'pipe' }).toString()));
    const miss = [...drawn].filter(c => !have.has(c.codePointAt(0)));
    ok(!miss.length, `the brush font file lacks ${miss.join('')}: run hub/makefont.py`);
    console.log(`brush font: ${drawn.size} characters drawn, all in the font file: ${!miss.length}`);
  } catch (e) { console.log('(brush font file not read: python3 with fontTools is needed; the list in makefont.py was checked)'); }
}

const SIZES = { phone: [390, 844, true], small: [320, 568, true], narrow: [360, 740, true], tablet: [820, 1180, true], side: [844, 390, true], desk: [1440, 900, false] };
// in the page: how far the marked chip sticks out of the row it sits in ('' when it shows in full)
const CHIP_CUT = `window.chipCut = () => { const sc = document.getElementById('railSc'), c = sc.querySelector('.on'); if (!c || !sc.offsetParent) return '';
  const a = sc.getBoundingClientRect(), b = c.getBoundingClientRect(), l = a.left - b.left, r = b.right - a.right;
  return l > 1 ? c.dataset.to + ' is cut by ' + l.toFixed(0) + 'px on the left' : r > 1 ? c.dataset.to + ' is cut by ' + r.toFixed(0) + 'px on the right' : ''; };`;

async function open(browser, base, size, lang, opt = {}) {
  const [w, h, touch] = SIZES[size];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch, reducedMotion: opt.reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', e => page.errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') page.errs.push(m.text()); });
  // the games themselves are not loaded here: a small stand-in page answers for each of them
  await page.route(new RegExp(`/(${games.join('|')})/(index\\.html)?(\\?.*)?$`), r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><title>stand-in</title><a href="../">All games</a>' }));
  await page.addInitScript(([l, fresh]) => {
    try {
      if (sessionStorage.getItem('seeded')) return;      // only the first page of a test starts from this state
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      if (l) localStorage.setItem('mh_lang', JSON.stringify(l));
      if (!fresh) { localStorage.setItem('mh_name', '"Robin"'); localStorage.setItem('mh_av', '3'); localStorage.setItem('mh_hub_last', '"mahjong"'); }
    } catch (e) {}
  }, [lang, !!opt.fresh]);
  await page.addInitScript(CHIP_CUT);
  await page.goto(base + 'index.html' + (opt.hash || ''));
  await page.waitForTimeout(opt.wait || 2700);
  page.tapOn = sel => touch ? page.tap(sel) : page.click(sel);
  page.done = async name => { ok(!page.errs.length, `${name}: errors on the page: ${page.errs.join(' | ')}`); await ctx.close(); };
  return page;
}

async function layout(browser, base, size, lang) {
  const name = `${size} ${lang}`, page = await open(browser, base, size, lang);
  const r = await page.evaluate(() => {
    const box = el => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const q = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
    const shown = el => { const b = el.getBoundingClientRect(); return b.width > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    // the moon at rest: a mouse moves it a little, and this browser sends one mouse move even to a touch screen
    q('#tmoon').style.translate = 'none';
    const mb = box(q('#tmoon')), mc = { x: mb.l + mb.w / 2, y: mb.t + mb.h / 2, r: mb.w / 2 }, cv = document.createElement('canvas').getContext('2d');
    // how far an element is from the moon's disc. A headline's line box is much taller than its letters, so there the ink is measured.
    const clear = el => {
      let b = box(el);
      const tn = el.closest('#hd') && [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
      if (tn) {
        const cs = getComputedStyle(el), rg = document.createRange(); rg.selectNodeContents(tn);
        const lb = rg.getBoundingClientRect();
        cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ('letterSpacing' in cv) cv.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        const m = cv.measureText(tn.textContent);
        b = { l: lb.left - m.actualBoundingBoxLeft, r: lb.left + m.actualBoundingBoxRight, t: lb.top + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent, b: lb.top + m.fontBoundingBoxAscent + m.actualBoundingBoxDescent };
      }
      return Math.hypot(Math.max(b.l - mc.x, 0, mc.x - b.r), Math.max(b.t - mc.y, 0, mc.y - b.b)) - mc.r;
    };
    scrollTo(200, 0); const sx = scrollX; scrollTo(0, 0);
    return {
      lang: document.documentElement.lang, vw: innerWidth, sw: document.documentElement.scrollWidth, sx,
      cards: all('a.game').map(c => {
        const cb = box(c), lock = box(c.querySelector('.lock')), go = box(c.querySelector('.go')), art = box(c.querySelector('.art'));
        return { id: c.dataset.id, href: c.getAttribute('href'), title: c.querySelector('.lock').textContent, label: c.getAttribute('aria-label'), desc: c.querySelector('.desc').textContent,
          gap: go.l - lock.r, art: art.h / art.w, w: cb.w,
          inside: [...c.querySelectorAll('.desc,.chip,.lock,.go')].every(el => { const b = box(el); return b.l >= cb.l - .5 && b.r <= cb.r + .5; }) };
      }),
      nearMoon: ['#hello', '#resume', '#hd .tx', '#sub span'].flatMap(s => all(s)).filter(shown).map(el => [el.id || el.textContent, clear(el)]).filter(e => e[1] < 6).map(e => `${e[0]} (${e[1].toFixed(1)}px)`),
      h1Right: Math.max(...all('#hd .ln').map(el => box(el).r)),
      rail: shown(q('#rail')) ? all('#railSc button').length : -1,
      rows: [...all('a.game').reduce((m, c) => m.set(c.offsetTop, (m.get(c.offsetTop) || 0) + 1), new Map()).values()],
      text: document.body.innerText, langLbl: q('#langLbl').textContent, brush: all('.brand span,#hd,.w1.br,.tseal').filter(el => getComputedStyle(el).fontFamily.includes('HubBrush')).map(el => el.textContent).join(''),
      fonts: [...document.fonts].filter(f => f.status === 'error' || f.status === 'loading').map(f => f.family + ' ' + f.status),   // a font the page doesn't draw with stays unloaded
    };
  });
  eq(r.lang, lang === 'zh' ? 'zh-CN' : 'en', `${name}: the page's language`);
  ok(r.sw <= r.vw + 1, `${name}: the page is wider than the screen (${r.sw} > ${r.vw})`);
  eq(r.sx, 0, `${name}: the page scrolls sideways`);
  eq(r.cards.map(c => c.id).sort().join(), games.join(), `${name}: one card for each game`);
  for (const c of r.cards) {
    eq(c.href, c.id + '/', `${name}: where the ${c.id} card goes`);
    ok(c.title.trim() && c.desc.trim() && c.label.trim(), `${name}: the ${c.id} card has a title, a description and a label`);
    ok(c.gap >= 6, `${name}: the ${c.id} title reaches its Play button (gap ${c.gap.toFixed(1)}px)`);
    ok(c.inside, `${name}: something on the ${c.id} card sticks out of it`);
    ok(Math.abs(c.art - 188 / 354) < .09, `${name}: the ${c.id} picture box has lost its shape (${c.art.toFixed(3)})`);
    if (lang === 'zh') ok(CJK.test(c.title) && !/[A-Za-z]/.test(c.title), `${name}: the ${c.id} title "${c.title}" is not all Chinese`);
    else ok(!CJK.test(c.title + c.desc), `${name}: Chinese on the English ${c.id} card`);
  }
  ok(!r.nearMoon.length, `${name}: these come within 6px of the moon: ${r.nearMoon.join(', ')}`);
  ok(r.h1Right <= r.vw, `${name}: the headline runs off the screen`);
  if (SIZES[size][0] < 1080) eq(r.rail, games.length + 1, `${name}: chips in the jump row`); else eq(r.rail, -1, `${name}: the jump row is hidden on a wide screen`);
  // on the widest screens no card is left alone on the last row when three to a row (in place of four) avoids it
  if (SIZES[size][0] >= 1400) ok(r.rows[r.rows.length - 1] > 1 || r.rows.length < 2 || games.length % 3 === 1, `${name}: one card stands alone on the last row (${r.rows.join('+')})`);
  // each language shows only its own writing: the one exception is the button that names the other language
  if (lang === 'en') ok(!CJK.test(r.text.replace(r.langLbl, '')), `${name}: Chinese characters on the English page`);
  else ok(CJK.test(r.langLbl) === false, `${name}: the language button should name English`);
  ok(!r.fonts.length, `${name}: fonts not loaded: ${r.fonts.join(', ')}`);
  if (shots) await page.screenshot({ path: path.join(shots, `${size}-${lang}.png`) });
  await page.done(name);
  return new Set(lang === 'zh' ? r.brush.replace(/\s/g, '') : '');
}

// press a chip in the jump row: its card comes up to 12px under the row (or as far as the page goes), the chip is marked and the row has stuck
async function jump(page, name, target) {
  await page.evaluate(id => document.querySelector(`[data-to="${id}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }), target);
  await page.tapOn(`[data-to="${target}"]`); await page.waitForTimeout(1600);
  const j = await page.evaluate(id => { const el = document.getElementById('g-' + id), c = el.getBoundingClientRect(), r = document.getElementById('rail').getBoundingClientRect(), t = document.getElementById('railTop').getBoundingClientRect();
    return { top: c.top - r.bottom, end: scrollY >= document.documentElement.scrollHeight - innerHeight - 1, on: [...document.querySelectorAll('#railSc .on')].map(b => b.dataset.to).join(), stuck: document.body.classList.contains('stuck'), topBtn: t.width, shown: +getComputedStyle(el).opacity, lit: el.classList.contains('focus'), cut: chipCut() }; }, target);
  ok(Math.abs(j.top - 12) < 3 || (j.end && j.top > 12), `${name}: the ${target} chip should bring its card up to 12px under the row (it is ${j.top.toFixed(1)}px below${j.end ? ', at the end of the page' : ''})`);
  eq(j.on, target, `${name}: the chip that is marked after a jump`);
  ok(j.stuck && j.topBtn > 30, `${name}: the row has stuck and shows its back-to-top button`);
  ok(j.shown === 1 && j.lit, `${name}: the card it jumped to is fully shown and lit`);
  eq(j.cut, '', `${name}: the marked chip shows in full in the row`);
}

// the pixels of a screenshot (an 8-bit RGB or RGBA PNG, not interlaced)
function pixels(buf) {
  let p = 8, w = 0, h = 0, ch = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : d[9] === 2 ? 3 : 0; if (d[8] !== 8 || !ch || d[12]) throw new Error('a PNG of a kind this reader does not know'); }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), line = w * ch, px = Buffer.alloc(h * line);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (line + 1)], from = y * (line + 1) + 1, o = y * line;
    for (let x = 0; x < line; x++) {
      const a = x >= ch ? px[o + x - ch] : 0, b = y ? px[o + x - line] : 0, c = x >= ch && y ? px[o + x - line - ch] : 0;
      let v = raw[from + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[o + x] = v & 255;
    }
  }
  return { w, h, ch, px };
}

// no picture is painted in the 6px above its title's letters: the strip is photographed with the picture and without it, and must look the same
// (soft shadows may differ a little; the glow behind a picture and the chess floor are grounds that run on under the title, so they stay).
// Done with reduced motion, so everything stands still in its place.
async function pictures(browser, base, size, lang) {
  const name = `${size} ${lang}`, page = await open(browser, base, size, lang, { reduce: true, wait: 900 });
  await page.addStyleTag({ content: '.art.gone{visibility:hidden}.art.gone .glow,.art.gone .chfloor{visibility:visible}' });
  for (const id of await page.evaluate(() => [...document.querySelectorAll('a.game')].map(c => c.dataset.id))) {
    const clip = await page.evaluate(id => {
      const c = document.getElementById('g-' + id); c.scrollIntoView({ block: 'center' });
      const w1 = c.querySelector('.lock .w1'), cs = getComputedStyle(w1), rg = document.createRange(); rg.selectNodeContents(w1.firstChild);
      const lb = rg.getBoundingClientRect(), cv = document.createElement('canvas').getContext('2d');
      cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ('letterSpacing' in cv) cv.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      const m = cv.measureText(w1.textContent), l = Math.floor(lb.left - m.actualBoundingBoxLeft), t = Math.floor(lb.top + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent);
      return { x: l, y: t - 7, width: Math.ceil(lb.left + m.actualBoundingBoxRight) - l, height: 6 };
    }, id);
    const shot = async hide => { await page.evaluate(([id, hide]) => document.querySelector(`#g-${id} .art`).classList.toggle('gone', hide), [id, hide]); return pixels(await page.screenshot({ clip })); };
    const a = await shot(false), b = await shot(true); await shot(false);
    let n = 0;
    for (let i = 0; i < a.px.length; i += a.ch) if (Math.max(Math.abs(a.px[i] - b.px[i]), Math.abs(a.px[i + 1] - b.px[i + 1]), Math.abs(a.px[i + 2] - b.px[i + 2])) > 40) n++;
    ok(a.w === b.w && a.w > 20 && n < 8, `${name}: the ${id} picture is painted within 6px of its title's letters (${n} pixels of a ${a.w}x${a.h} strip)`);
  }
  await page.done(name + ' pictures');
}

async function actions(browser, base, size, lang) {
  const name = `${size} ${lang}`, phone = SIZES[size][2];
  let page = await open(browser, base, size, lang);
  const store = k => page.evaluate(key => JSON.parse(localStorage.getItem('mh_' + key)), k);

  // the language button
  const other = lang === 'zh' ? 'en' : 'zh';
  await page.tapOn('#lang'); await page.waitForTimeout(700);
  eq(await store('lang'), other, `${name}: the language button saves the other language`);
  eq(await page.evaluate(() => document.documentElement.lang), other === 'zh' ? 'zh-CN' : 'en', `${name}: the page switches language`);
  eq(await page.locator('a.game').count(), games.length, `${name}: all cards are there after the switch`);
  await page.tapOn('#lang'); await page.waitForTimeout(700);
  eq(await store('lang'), lang, `${name}: and back again`);

  // the jump row (narrow screens): a chip brings its card up under the row, and the way back to the top appears
  if (phone) {
    await jump(page, name, games.includes('shiba') ? 'shiba' : games[games.length - 1]);
    await page.tapOn('#railTop'); await page.waitForTimeout(1100);
    eq(await page.evaluate(() => Math.round(scrollY)), 0, `${name}: the back-to-top button goes to the top`);
  }

  // pick for me
  await page.tapOn(phone ? '[data-pick]' : '#pickBtn'); await page.waitForTimeout(2300);
  const p = await page.evaluate(() => { const els = [...document.querySelectorAll('.game.picked')], b = els[0] && els[0].getBoundingClientRect();
    return { n: els.length, tag: els[0] ? els[0].querySelectorAll('.tag.pk').length : 0, seen: !!b && b.top >= 0 && b.top < innerHeight * .6, said: document.getElementById('live').textContent, focus: document.activeElement && document.activeElement.id, id: els[0] && els[0].id }; });
  eq(p.n, 1, `${name}: a pick marks one card`);
  eq(p.tag, 1, `${name}: the picked card gets its tag`);
  ok(p.seen, `${name}: the picked card is brought into view`);
  ok(p.said.length > 3, `${name}: the pick is announced to a screen reader`);
  eq(p.focus, p.id, `${name}: the picked card takes the keyboard focus`);
  await page.tapOn(phone ? '[data-pick]' : '#pickBtn').catch(() => {}); await page.waitForTimeout(2300);
  const p2 = await page.evaluate(() => [...document.querySelectorAll('.game.picked')].map(e => e.id));
  ok(p2.length === 1 && p2[0] !== p.id, `${name}: a second pick moves to another card`);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);

  // the name and avatar sheet
  await page.tapOn('#me'); await page.waitForTimeout(600);
  eq(await page.evaluate(() => document.getElementById('sheet').hidden), false, `${name}: the name button opens the sheet`);
  eq(await page.locator('#avs button').count(), await page.evaluate(() => Art.AVATARS.length), `${name}: every avatar is offered`);
  await page.tapOn('[data-av="5"]'); await page.fill('#nick', 'Mo'); await page.waitForTimeout(200);
  await page.tapOn('#shDone'); await page.waitForTimeout(600);
  eq(await store('name'), 'Mo', `${name}: the name is saved for every game`);
  eq(await store('av'), 5, `${name}: the avatar is saved for every game`);
  ok((await page.textContent('#hello')).includes('Mo') && (await page.textContent('#me')).includes('Mo'), `${name}: the new name shows in the hello and on the button`);
  eq(await page.evaluate(() => document.getElementById('sheet').hidden), true, `${name}: the sheet closes`);
  if (!phone) {
    await page.click('#me'); await page.waitForTimeout(500); await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    eq(await page.evaluate(() => document.getElementById('sheet').hidden), true, `${name}: Escape closes the sheet`);
  }

  // into a game and back
  const first = games.includes('poker') ? 'poker' : games[0];
  const box = await page.locator('#g-' + first).boundingBox();
  if (phone) await page.touchscreen.tap(box.x + box.width / 2, box.y + 60); else await page.mouse.click(box.x + box.width / 2, box.y + 60);
  await page.waitForTimeout(120);
  ok(await page.evaluate(() => document.body.classList.contains('leaving') || !document.getElementById('list')), `${name}: the way into a game starts at once`);
  await page.waitForURL(`**/${first}/`, { timeout: 5000 }).catch(() => ok(false, `${name}: the card did not open ${first}/`));
  eq(await store('hub_last'), first, `${name}: the game opened is remembered`);
  await page.goBack(); await page.waitForTimeout(1500);
  const back = await page.evaluate(() => ({ leaving: document.body.className, going: document.querySelectorAll('.going').length, veil: getComputedStyle(document.getElementById('veil')).visibility,
    resume: document.getElementById('resume').hidden ? '' : document.getElementById('resume').getAttribute('href'), tag: [...document.querySelectorAll('.game')].filter(c => c.querySelector('.tag:not(.new):not(.pk)')).map(c => c.dataset.id).join() }));
  ok(!/leaving|wipe/.test(back.leaving) && !back.going && back.veil === 'hidden', `${name}: coming back, the page is clear again`);
  eq(back.resume, first + '/', `${name}: the way back into the last game points at it`);
  eq(back.tag, first, `${name}: the last game's card is tagged`);
  // the same from the "back to" link
  await page.tapOn('#resume');
  await page.waitForURL(`**/${first}/`, { timeout: 5000 }).catch(() => ok(false, `${name}: the back-to link did not open ${first}/`));
  await page.done(name + ' actions');

  // the keyboard (wide screens)
  if (!phone) {
    page = await open(browser, base, size, lang);
    const cols = await page.evaluate(() => { const c = [...document.querySelectorAll('a.game')]; return c.filter(x => x.offsetTop === c[0].offsetTop).length; });
    const at = () => page.evaluate(() => [...document.querySelectorAll('a.game')].indexOf(document.activeElement));
    await page.keyboard.press('3'); eq(await at(), 2, `${name}: the 3 key goes to the third card`);
    await page.keyboard.press('ArrowRight'); eq(await at(), 3, `${name}: the right arrow goes to the next card`);
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowDown'); eq(await at(), Math.min(games.length - 1, 2 + cols), `${name}: the down arrow goes one row down`);
    await page.keyboard.press('Home'); eq(await at(), 0, `${name}: Home goes to the first card`);
    await page.keyboard.press('Enter');
    await page.waitForURL(`**/${games.includes('poker') ? 'poker' : (await page.evaluate(() => document.querySelector('a.game').dataset.id))}/`, { timeout: 5000 }).catch(() => ok(false, `${name}: Enter did not open the card`));
    await page.done(name + ' keyboard');
  }
}

async function others(browser, base) {
  // a jump as the first thing done on the page, while the cards further down are still waiting to rise into place
  for (const [size, lang, target] of [['side', 'zh', 'chess'], ['phone', 'en', 'cipher'], ['tablet', 'zh', 'moontide']]) {
    if (!games.includes(target)) continue;
    const p = await open(browser, base, size, lang);
    await jump(p, `first jump (${size} ${lang})`, target);
    await p.done(`first jump ${size}`);
  }

  // straight to the end of the page in one step (the browser does this when it puts a reloaded page back where it was): the row sticks and the
  // last chip is marked in the same moment, and that chip must still end up shown in full
  for (const lang of ['zh', 'en']) {
    const p = await open(browser, base, 'phone', lang);
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(1300);
    const e = await p.evaluate(() => ({ on: [...document.querySelectorAll('#railSc .on')].map(b => b.dataset.to).join(), last: [...document.querySelectorAll('.game')].pop().dataset.id, cut: chipCut() }));
    eq(e.on, e.last, `straight to the end (${lang}): the chip that is marked is the last card's`);
    eq(e.cut, '', `straight to the end (${lang}): the marked chip shows in full in the row`);
    await p.done(`straight to the end ${lang}`);
  }

  // an old Hold'em invite (/Games/#ABCD) is sent on to the game
  let page = await open(browser, base, 'phone', 'en', { hash: '#ABCD', wait: 1200 });
  ok(/\/poker\/#ABCD$/.test(page.url()), `an old invite link ends at ${page.url()}, not poker/#ABCD`);
  await page.done('old invite');

  // a first visit: no name yet, no game to go back to, English
  page = await open(browser, base, 'phone', null, { fresh: true });
  const f = await page.evaluate(() => ({ lang: document.documentElement.lang, resume: document.getElementById('resume').hidden, empty: document.getElementById('me').classList.contains('empty'), tags: document.querySelectorAll('.tag:not(.new)').length }));
  ok(f.lang === 'en' && f.resume && f.empty && !f.tags, `a first visit should be English with no name, no way back and no last-played tag: ${JSON.stringify(f)}`);
  if (shots) await page.screenshot({ path: path.join(shots, 'first-visit.png') });
  await page.done('first visit');

  // reduced motion: everything is in place at once, a card opens its game plainly, and a pick still works
  for (const size of ['phone', 'desk']) {
    page = await open(browser, base, size, 'zh', { reduce: true, wait: 900 });
    const v = await page.evaluate(() => [...document.querySelectorAll('.game,.more')].map(el => +getComputedStyle(el).opacity).filter(o => o < 1).length);
    eq(v, 0, `reduced motion (${size}): every card is shown at once`);
    await page.tapOn(SIZES[size][2] ? '[data-pick]' : '#pickBtn'); await page.waitForTimeout(400);
    eq(await page.locator('.game.picked').count(), 1, `reduced motion (${size}): a pick marks a card straight away`);
    const id = await page.evaluate(() => document.querySelector('.game.picked').dataset.id);
    await page.evaluate(() => document.querySelector('.game.picked').click());
    await page.waitForURL(`**/${id}/`, { timeout: 5000 }).catch(() => ok(false, `reduced motion (${size}): the card did not open ${id}/`));
    await page.done(`reduced motion ${size}`);
  }
}

// the way into each game. A card grows into the colour its game opens on (the theme-color in the game's src/index.html, which hub/build.py reads),
// and the game's own page comes next. So that colour has to be on the same side as the real page: dark where the page is dark, light where it is
// light. Otherwise the screen goes light and then dark (or the other way) on the way in. The real page is looked at twice: before its scripts have
// run (what a phone network shows while the rest of the file arrives) and on its first screen. It is read along its top edge, where the background is.
async function entry(browser, base) {
  const lum = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255, side = v => v > .5 ? 'light' : 'dark';
  const theme = JSON.parse((/const THEME = (\{[^}]*\})/.exec(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')) || [0, '{}'])[1]);
  for (const g of games) {
    if (!/^#[0-9a-f]{6}$/.test(theme[g] || '')) { ok(false, `${g}: the home page has no theme colour for it`); continue; }
    const t = lum([1, 3, 5].map(i => parseInt(theme[g].slice(i, i + 2), 16)));
    for (const [js, when] of [[false, 'before its scripts have run'], [true, 'on its first screen']]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, javaScriptEnabled: js });
      const page = await ctx.newPage();
      await page.goto(`${base}${g}/`, { waitUntil: 'load' }); await page.waitForTimeout(js ? 1600 : 300);
      const { w, ch, px } = pixels(await page.screenshot()), edge = [];
      for (let i = 1; i < 20; i++) { const o = (2 * w + Math.round(w * i / 20)) * ch; edge.push(lum([px[o], px[o + 1], px[o + 2]])); }
      const top = edge.sort((a, b) => a - b)[9];
      ok(side(top) === side(t), `${g}: its page is ${side(top)} ${when}, but its theme-color ${theme[g]} is ${side(t)}, and the card on the home page grows into that colour`);
      await ctx.close();
    }
  }
}

(async () => {
  if (want('files')) files();
  const srv = await serve(), browser = await chromium.launch();
  if (want('layout')) {
    const drawn = new Set();
    for (const size of Object.keys(SIZES)) for (const lang of ['zh', 'en']) (await layout(browser, srv.url, size, lang)).forEach(c => drawn.add(c));
    brush(drawn);
  }
  if (want('pictures')) for (const [size, lang] of [['phone', 'zh'], ['phone', 'en'], ['small', 'en'], ['tablet', 'en'], ['desk', 'zh'], ['desk', 'en']]) await pictures(browser, srv.url, size, lang);
  if (want('actions')) for (const [size, lang] of [['phone', 'zh'], ['tablet', 'en'], ['desk', 'en']]) await actions(browser, srv.url, size, lang);
  if (want('others')) await others(browser, srv.url);
  if (want('entry')) await entry(browser, srv.url);
  await browser.close(); srv.close();
  console.log(`${passes} checks passed, ${fails} failed` + (shots ? `; screenshots in ${shots}` : ''));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
