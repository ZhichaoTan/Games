/* Start: the drawn picture of the page is there at once; the stage, the own dancer and the songs' list load behind the bar, then the lobby opens. ?all opens everything (for the pictures of the tests), ?hold lets a script step the time with DN.App.frame(dt). */
(function () {
  'use strict';
  const T = DN.T, UI = DN.UI, St = DN.Store, App = DN.App, F = DN.Files, bt = document.getElementById('boot'), say = bt.querySelector('.say'), bar = bt.querySelector('.bar i'), q = location.search; App.manual = /[?&]hold\b/.test(q); DN.cheat = /[?&]all\b/.test(q);
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  App.boot = async () => {
    say.textContent = T('loadT'); if (!DN.DANCERS || !St.s.dancer || !DN.DANCERS.some(d => d.id === St.s.dancer)) St.s.dancer = DN.DANCERS && DN.DANCERS.length ? DN.DANCERS[0].id : '';
    if (DN.Audio) { try { DN.Audio.vol('music', St.s.opts.music); DN.Audio.vol('sfx', St.s.opts.sfx); DN.Audio.offset = St.s.off || 0; } catch (e) { console.error(e); } }
    const cv = document.getElementById('cv'); let gl = !DN.Show; if (DN.Show) try { App.show = new DN.Show(cv); gl = true; } catch (e) { console.error(e); } if (!gl) { say.textContent = T('noGl'); bt.classList.add('bad'); return; }
    if (App.show && App.show.quality) App.show.quality(St.s.opts.q); let top = 0; const tick = setInterval(() => { top = Math.max(top, Math.min(1, F.part())); bar.style.transform = 'scaleX(' + (.02 + .98 * top).toFixed(3) + ')'; bar.parentNode.setAttribute('aria-valuenow', Math.round(top * 100)); }, 80);
    const s0 = (DN.SONGS || []).find(s => s.id === St.s.sel.song) || (DN.SONGS || [])[0]; if (s0) App.moveTo(s0);
    for (;;) { try { await Promise.all([App.scene(St.s.sel.scene && St.s.sel.scene !== 'auto' ? St.s.sel.scene : 'club'), DN.Dancer && St.s.dancer ? DN.Dancer.load(St.s.dancer, (St.s.look[St.s.dancer] || {}).fit) : null, DN.Motion && DN.Motion.load ? DN.Motion.load() : null, document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('20px DNSpeed', '霓虹舞步'), document.fonts.load('900 20px DNNum', '123')]), wait(2500)]) : null]); break; } catch (e) { console.error(e); say.textContent = T('loadErr'); bt.classList.add('bad'); await new Promise(ok => { bt.onclick = ok; }); bt.onclick = null; bt.classList.remove('bad'); say.textContent = T('loadT'); } }
    clearInterval(tick); bar.style.transform = 'scaleX(1)'; await App.solo({ fresh: 1 }); App.go('home', {}); App.resize(); if (App.manual) App.frame(1 / 60); else requestAnimationFrame(App.loop); await wait(160); bt.classList.add('off'); setTimeout(() => bt.remove(), 700); document.documentElement.classList.add('up'); DN.emit('ready');
  };
  /* sound may only start in a tap */
  const un = () => { const A = DN.Audio; if (!A) return; try { A.unlock(); if (!App.playing && !App.un) { App.un = 1; if (App.cur !== 'songs' && A.menu) A.menu(true); } } catch (e) {} }; for (const n of ['pointerdown', 'touchend', 'keydown']) addEventListener(n, un, { passive: true });
  /* where the player is, for a note to the maker (feedback/feedback.js gives each fact its name). l is the note's language; it need not be the page's */
  if (window.FB) FB.at = l => {
    const N = DN.Net || {}, g = App.playing && DN.Play && DN.Play.now, s = St.s, was = DN.lang; DN.lang = l;
    try { return { on: g ? 'play' : App.cur || 'title', S: N.on ? { mode: N.host ? 'host' : 'client' } : null, song: g && g.song && DN.name(g.song.name), mode: T('m_' + (g ? g.mode : s.sel.mode)), lv: g ? T('l' + g.lv) : '', stage: g && g.stage && g.stage.id, step: g && g.frozen ? 'pause' : '', who: DN.name(((DN.DANCERS || []).find(d => d.id === s.dancer) || {}).name), ms: Math.round((s.off || 0) * 1000), q: T('s_qs')[s.opts.q + 1] }; } finally { DN.lang = was; }
  };
  App.ready = new Promise(ok => DN.on('ready', ok)); App.boot().catch(e => { console.error(e); if (window.BOOTERR) window.BOOTERR(); });
})();
