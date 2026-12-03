// The home page with the café card, in Chinese and in English, on a phone and on a wide screen: node cafe/dev/hub.js
// Checks that the card is there and opens cafe/, that its picture is drawn, that the Chinese card has no English lettering
// and the English card no Chinese, and that a tap on the card opens the game. Fails on any page error.
const L = require('./lib');
const HUB = L.BASE.replace(/cafe\/index\.html.*$/, 'index.html');
(async () => {
  const b = await L.launch();
  const pages = [];
  let bad = 0;
  const check = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
  for (const [tag, w, h, lang] of [['phone-zh', 390, 844, 'zh'], ['phone-en', 390, 844, 'en'], ['wide-zh', 1366, 800, 'zh'], ['wide-en', 1366, 800, 'en']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 700, isMobile: w < 700 });
    const p = await ctx.newPage(); pages.push(p);
    p.errs = [];
    p.on('pageerror', e => p.errs.push('PAGEERROR ' + e.message));
    p.on('console', m => { if (m.type() == 'error') p.errs.push('CONSOLE ' + m.text()); });
    await p.addInitScript(l => { try { localStorage.mh_lang = JSON.stringify(l); } catch (e) {} }, lang);
    await p.goto(HUB); await p.waitForTimeout(900);
    const card = await p.evaluate(() => {
      const g = document.getElementById('g-cafe'); if (!g) return null;
      g.scrollIntoView({ block: 'center' });
      const svg = g.querySelector('.cffan svg'), r = svg && svg.getBoundingClientRect(), a = g.closest('a') || g.querySelector('a') || g;
      return { href: a.getAttribute('href'), text: g.innerText, art: r ? [Math.round(r.width), Math.round(r.height)] : null, sideways: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    check(card, tag + ': the home page has the café card');
    if (card) {
      check(card.href === 'cafe/', `${tag}: the card opens cafe/ (${card.href})`);
      check(card.art && card.art[0] > 200 && card.art[1] > 100, `${tag}: the shop window is drawn (${card.art})`);
      check(!card.sideways, tag + ': the home page does not scroll sideways');
      if (lang === 'zh') check(!/[A-Za-z]{3,}/.test(card.text), `${tag}: no English lettering on the Chinese card (${card.text.replace(/\s+/g, ' ')})`);
      else check(!/[一-鿿]/.test(card.text), `${tag}: no Chinese on the English card (${card.text.replace(/\s+/g, ' ')})`);
      await p.waitForTimeout(700);
      await p.screenshot({ path: `${L.SHOTS}/hub-${tag}.png` });
      await (await p.$('#g-cafe')).screenshot({ path: `${L.SHOTS}/hub-${tag}-card.png` });
      await Promise.all([p.waitForURL(/\/cafe\/(index\.html)?$/, { timeout: 8000 }).catch(() => {}), p.click('#g-cafe')]);
      await p.waitForTimeout(600);
      check(/\/cafe\//.test(p.url()) && await p.evaluate(() => !!document.querySelector('[data-act="new"]')), `${tag}: a tap on the card opens the game (${p.url()})`);
    }
  }
  const err = L.report(...pages);
  console.log(bad || err ? 'FAILED' : 'hub ok');
  process.exitCode = bad || err ? 1 : 0;
  await b.close();
})();
