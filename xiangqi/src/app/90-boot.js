// ===== start-up =====
$('sprite').innerHTML = AV.sprite('') + XA.sprite();
(function noise() {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d'), d = x.createImageData(96, 96);
    for (let i = 0; i < d.data.length; i += 4) { const g = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = g; d.data[i + 3] = 22; }
    x.putImageData(d, 0, 0);
    document.documentElement.style.setProperty('--noise', `url(${c.toDataURL()})`);
  } catch (e) {}
})();
// the worn ink of a seal: an alpha mask with pinholes and a few thin scratches
(function grain() {
  let url = 'linear-gradient(#000,#000)';
  try {
    const S0 = 170, c = document.createElement('canvas'); c.width = c.height = S0 * 2;
    const x = c.getContext('2d'); x.scale(2, 2); x.fillStyle = '#000'; x.fillRect(0, 0, S0, S0);
    let s = 20261203; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 300; i++) { x.globalAlpha = .2 + rnd() * .5; x.beginPath(); x.arc(rnd() * S0, rnd() * S0, .3 + rnd() * rnd() * 1.5, 0, 6.3); x.fill(); }
    for (let i = 0; i < 7; i++) { x.globalAlpha = .25 + rnd() * .3; x.lineWidth = .5 + rnd() * .7; x.beginPath(); const px = rnd() * S0, py = rnd() * S0, a = rnd() * 6.3, l = 8 + rnd() * 22; x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    url = `url(${c.toDataURL()})`;
  } catch (e) {}
  document.documentElement.style.setProperty('--grain', url);
})();
document.addEventListener('keydown', e => {
  if (!$('overlay').hidden || sheetOn || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
  if (!$('game').hidden) {
    if (G.ex) { if (e.key == 'ArrowLeft') $('eBack').click(); if (e.key == 'ArrowRight') $('eFwd').click(); if (e.key == 'Escape') $('eQuit').click(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() == 'z') { e.preventDefault(); $('tUndo').click(); }
  }
  if (!$('review').hidden) { if (e.key == 'ArrowLeft') $('rPrev').click(); if (e.key == 'ArrowRight') $('rNext').click(); }
  if (!$('explore').hidden) { if (e.key == 'ArrowLeft') $('xPrev').click(); if (e.key == 'ArrowRight') $('xNext').click(); }
});
function relayout() {
  if (!$('game').hidden) { sizeGame(); if (!G.ex) renderSideMoves(); }
  if (!$('review').hidden) { sizeReview(); drawChart(metrics()); }
  if (!$('explore').hidden) sizeExplore();
  lobbySync();
}
window.addEventListener('resize', relayout);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

if (IN_WX) $('wxTip').hidden = false;
applyStatic();
paintMe();
paintSound();
renderHome();
if (Eng.wantPf()) PF.load();
const hc = (location.hash || '').replace('#', '').toUpperCase();
if (/^[A-Z0-9]{4}$/.test(hc)) { setTab('join'); $('joinCode').value = hc; if (myName) setTimeout(() => $('btnJoin').click(), 200); }
else setTab(['join', 'host', 'solo'].includes(DB.settings.tab) ? DB.settings.tab : 'solo');
show('lobby');
// the browser dropped this page in the background and loaded it again: go straight back into the room
(function () {
  const live = KeepAlive.marked('xq_live');
  if (!live || !myName || /^[A-Z0-9]{4}$/.test(hc)) return;
  const hs = store.get('xq_host'), cs = store.get('xq_client');
  if (live.kind == 'host' && hs && hs.room && Date.now() - (hs.at || 0) < 12 * 3600e3) startHost({ restore: hs });
  else if (live.kind == 'client' && cs && cs.code == live.code) startClient(cs.code);
  else KeepAlive.mark('xq_live', null);
})();
// what a feedback note says about where the player is (feedback/feedback.js puts it into words)
if (W.FB) W.FB.at = () => ({ on: screen(), S, mode: G.mode == 'net' ? '' : G.mode, bot: G.mode == 'ai' ? G.level + 1 : 0, move: G.moves.length });
// for tests and screenshots
W.XQAPP = { G, R, X, DB, E, PF, Eng, store, gb, rb, xb, get S() { return S; }, startGame, openReview, showResult, notation, DM };
