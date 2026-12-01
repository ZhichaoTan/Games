/* Loading screen, shared by the hub and every game (each build inlines it in <head>, right after nozoom.js).
   Each page is one big file, and its scripts sit at the end. On a slow phone network the browser paints the page's
   frame (empty panels, no words, buttons that do nothing) long before the scripts arrive, so the page looked stuck
   while it was still downloading. Until the scripts have run, this hides that frame and shows a spinner and
   "Loading…" instead (in grey, so it reads on the dark tables and on the light match-three sky). It appears only after a short wait, so a fast load never flashes it. */
(function () {
  var root = document.documentElement;
  var zh = false;
  try { zh = JSON.parse(localStorage.getItem('mh_lang')) === 'zh'; } catch (e) {}
  root.setAttribute('data-ld', zh ? '正在载入…' : 'Loading…');
  root.classList.add('ld');
  var st = document.createElement('style');
  st.textContent =
    'html.ld body>*{visibility:hidden!important}' +
    'html.ld body *{animation-play-state:paused!important}' +
    'html.ld::before,html.ld::after{position:fixed;z-index:2147483001;pointer-events:none;animation:ldin .3s ease .35s both}' +
    'html.ld::before{content:"";left:50%;top:50%;width:30px;height:30px;margin:-30px 0 0 -18px;border-radius:50%;' +
      'border:3px solid rgba(140,146,156,.25);border-top-color:rgba(140,146,156,.9);animation:ldin .3s ease .35s both,ldspin .8s linear infinite}' +
    'html.ld::after{content:attr(data-ld);left:0;right:0;top:50%;margin-top:16px;text-align:center;' +
      'font:600 14px/1.4 -apple-system,system-ui,"PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:.04em;color:rgba(140,146,156,.95)}' +
    '@keyframes ldspin{to{transform:rotate(360deg)}}@keyframes ldin{from{opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){html.ld::before{animation:ldin .3s ease .35s both}}';
  (document.head || root).appendChild(st);
  var done = function () { root.classList.remove('ld'); };
  document.addEventListener('DOMContentLoaded', done);
  addEventListener('load', done);
})();
