/* Start: the picture in the page is there at once; shapes and pictures load behind a bar; then the lobby. */
(function () {
  'use strict';
  const T = TT.T, UI = TT.UI, G = TT.G, St = TT.Store, h = TT.h, F = TT.Files;
  TT.boot = async () => {
    const bt = document.getElementById('boot'), bar = bt && bt.querySelector('.bar i'), say = bt && bt.querySelector('.say'); let ok = false; if (/[?&]all\b/.test(location.search)) TT.cheat = 1;
    document.documentElement.style.setProperty('--faces', 'url(' + F.url('faces.webp') + ')'); document.documentElement.style.setProperty('--stars', 'url(' + F.url('stars.webp') + ')'); document.documentElement.style.setProperty('--wearicons', 'url(' + F.url('wearicons.webp') + ')'); document.documentElement.style.setProperty('--icons', 'url(' + F.url('icons.webp') + ')'); document.documentElement.style.setProperty('--worlds', 'url(' + F.url('worlds.webp') + ')');
    const cv = document.getElementById('cv'); try { G.start(cv); ok = true; } catch (e) { console.log('no picture', e && e.stack || e); } if (!ok) { if (say) say.textContent = T('noGl'); bt.classList.add('bad'); return; }
    if (say) say.textContent = T('loadT'); const tick = setInterval(() => { if (bar) bar.style.transform = 'scaleX(' + Math.min(1, F.part()).toFixed(3) + ')'; }, 80); if (TT.Snd) TT.Snd.setVol(St.s.opts.sfx, St.s.opts.music); const un = () => { if (TT.Snd) TT.Snd.unlock(); }; for (const n of ['pointerdown', 'touchend', 'keydown']) addEventListener(n, un, { passive: true });
    for (;;) { try { const L = new TT.Lobby(); G.scene = null; await L.load(); G.scene = L; break; } catch (e) { console.log('start', e && e.stack || e); if (say) say.textContent = T('loadErr'); bt.classList.add('bad'); await new Promise(ok2 => { bt.onclick = ok2; }); bt.onclick = null; bt.classList.remove('bad'); if (say) say.textContent = T('loadT'); } }
    clearInterval(tick); if (bar) bar.style.transform = 'scaleX(1)'; await TT.wait(140); if (bt) { bt.classList.add('off'); setTimeout(() => bt.remove(), 700); } document.documentElement.classList.add('up'); G.fetchRest(); const m = /#([A-Za-z0-9]{4,8})$/.exec(location.hash); if (m && TT.joinRoom) TT.joinRoom(m[1].toUpperCase()); else TT.starLink(); setTimeout(TT.starWatch, 2500);
  };
  /* where the player is, for a note to the maker, in the note's language l (feedback/feedback.js gives each fact its name) */
  if (window.FB) FB.at = l => T.as(l, () => { const s = G.scene, N = TT.Net || {}, In = TT.In, race = s && (s.flat || s.race), way = race && (s.flat ? s.way : s.mode === 'race' ? s.rule : s.mode);
    return { on: !s ? 'title' : race ? 'play' : N.on ? 'room' : 'lobby', S: N.on ? { mode: N.host ? 'host' : 'client' } : null, view: s && T(s.flat ? 'flatS2' : 'view3'), mode: race && (way === 'time' ? T('trial') : T.D['mode_' + way] ? T('mode_' + way) : way),
      map: race && (s.stage ? TT.stageLabel(s.stage) : s.flat ? s.place !== '' && TT.flatPlace(s.place) : [T(s.world), s.def && T.of(s.def)].filter(Boolean).join(' · ')), lv: race && T('lv' + Math.round(s.level)), speed: race && T('sp' + s.speed), step: race && s.ph,
      keys: In.touch ? T(In.mode === 'touch' ? 'cTouch' : 'cTilt') : 'keys', who: T.of(TT.ANIMALS[St.s.animal]), q: G.V && T('q' + G.V.qi) }; });
  TT.boot();
})();
