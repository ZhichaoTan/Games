/* What will probably be needed next is fetched while the player is still choosing, so that a song starts sooner: rivals, songs. One file after the other, only into the browser's own store, never when the phone asks to save data. */
(function () {
  'use strict';
  const F = DN.Files, App = DN.App, St = DN.Store, seen = new Set(), list = []; let busy = false, tm = 0;
  const thrift = () => { const c = navigator.connection; return !!(c && (c.saveData || /2g/.test(c.effectiveType || ''))); };
  const next = async () => { if (busy || App.playing || document.hidden) return; const n = list.shift(); if (!n) return; busy = true; try { const r = await fetch(F.url(n), { priority: 'low' }); if (r.ok) await r.arrayBuffer(); } catch (e) {} busy = false; setTimeout(next, 60); };
  const want = (...a) => { for (const n of a) if (F.ver[n] && !seen.has(n)) { seen.add(n); list.push(n); } next(); };
  const dancer = (id, fit) => { const k = id + (fit ? '-' + fit : ''); want(`dancer-${k}.bin`, `dancer-${k}.webp`, `dancer-${k}-m.webp`); };
  DN.on('screen', name => { clearTimeout(tm); if (thrift()) return; tm = setTimeout(() => { if (App.playing || App.cur !== name) return;
    if (name === 'map' && App.nextStage) { const s = App.nextStage(); if (s && s.song.file) want(s.song.file); if (s && s.foe) dancer(App.dancers()[s.foe.dancer % App.dancers().length].id); }
    if (name === 'songs' && App.vs || name === 'room') for (const d of App.dancers()) dancer(d.id);
    if (name === 'home') { want('moves-b.bin'); const q = (DN.SONGS || []).find(q => q.id === St.s.sel.song); if (q && q.file) want(q.file); } }, 1800); });
  DN.on('playdone', () => setTimeout(next, 3000));
})();
