// Makes the two pictures the home page points to: node hub/dev/images.js   (needs Playwright; run hub/build.py first)
//   hub/icon-180.png  the icon a phone shows when the page is added to its home screen
//   hub/og.jpg        the picture a chat app shows next to a link to the site (1200 x 630)
// Run it again when a card in the first row changes its look.
const { chromium } = require('playwright');
const path = require('path');
const { serve } = require('./lib');

const ICON = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#0b1016}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
  <defs>
    <radialGradient id="bg" cx="62%" cy="18%" r="105%"><stop offset="0" stop-color="#22304a"/><stop offset=".5" stop-color="#101824"/><stop offset="1" stop-color="#070a0e"/></radialGradient>
    <radialGradient id="gl" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f6e3b4" stop-opacity=".34"/><stop offset=".6" stop-color="#f6e3b4" stop-opacity=".07"/><stop offset="1" stop-color="#f6e3b4" stop-opacity="0"/></radialGradient>
    <linearGradient id="mn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8e4"/><stop offset=".6" stop-color="#f1d79c"/><stop offset="1" stop-color="#cfa257"/></linearGradient>
  </defs>
  <rect width="180" height="180" fill="url(#bg)"/>
  <circle cx="90" cy="90" r="84" fill="url(#gl)"/>
  <g fill="#fff"><circle cx="34" cy="40" r="1.6" opacity=".8"/><circle cx="148" cy="46" r="1.2" opacity=".65"/><circle cx="140" cy="132" r="1.7" opacity=".8"/><circle cx="46" cy="146" r="1.1" opacity=".55"/><circle cx="24" cy="98" r="1" opacity=".5"/><circle cx="118" cy="24" r="1" opacity=".6"/><circle cx="160" cy="92" r="1" opacity=".5"/></g>
  <path fill="#fff" opacity=".9" d="M138 118c.8 6 2.9 8.1 8.9 8.9-6 .8-8.1 2.9-8.9 8.9-.8-6-2.9-8.1-8.9-8.9 6-.8 8.1-2.9 8.9-8.9z"/>
  <path transform="rotate(-18 90 90) translate(32 30) scale(1.16)" d="M62 14A38 38 0 1 0 86 62A30 30 0 1 1 62 14Z" fill="url(#mn)"/>
</svg>`;

(async () => {
  const srv = await serve(), browser = await chromium.launch();
  // the icon
  let ctx = await browser.newContext({ viewport: { width: 180, height: 180 }, deviceScaleFactor: 1 });
  let page = await ctx.newPage();
  await page.setContent(ICON);
  await page.screenshot({ path: path.join(__dirname, '..', 'icon-180.png'), clip: { x: 0, y: 0, width: 180, height: 180 } });
  await ctx.close();
  // the link picture: the top of the English page as a first-time visitor sees it, without the buttons, on a fixed night
  // (a crescent moon), so the picture comes out the same whenever it is made
  ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  page = await ctx.newPage();
  await page.addInitScript(() => {
    try { localStorage.clear(); localStorage.setItem('mh_lang', '"en"'); } catch (e) {}
    const night = Date.UTC(2026, 10, 15, 12); Date.now = () => night;
    document.addEventListener('DOMContentLoaded', () => {
      const st = document.createElement('style');
      st.textContent = '.top .me,.top .pill,.ask,.tag,.chips{visibility:hidden!important}.eyebrow{display:none!important}.hero .col{padding-top:6px!important}.list{margin-top:30px!important}';
      document.head.appendChild(st);
    });
  });
  await page.goto(srv.url + 'index.html');
  await page.waitForTimeout(3600);
  await page.screenshot({ path: path.join(__dirname, '..', 'og.jpg'), type: 'jpeg', quality: 90 });
  await ctx.close();
  await browser.close(); srv.close();
  console.log('wrote hub/icon-180.png and hub/og.jpg');
})().catch(e => { console.error(e); process.exit(1); });
