// ===== start-up =====
$('sprite').innerHTML = AV.sprite('') + ART.sprite();
// the desk's surface: long faint streaks that wave a little (the grain of the wood) and a fine speckle, drawn once into
// a tile that repeats in both directions
(function grain() {
  try {
    const N = 384, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d');
    for (let i = 0; i < 170; i++) {
      const y0 = Math.random() * N, amp = 1 + Math.random() * 5, k = 1 + Math.floor(Math.random() * 3), ph = Math.random() * 6.283;
      x.strokeStyle = Math.random() < 0.38 ? `rgba(255,214,160,${(0.02 + Math.random() * 0.05).toFixed(3)})` : `rgba(0,0,0,${(0.04 + Math.random() * 0.11).toFixed(3)})`;
      x.lineWidth = 0.6 + Math.random() * 1.8;
      for (const off of [-N, 0, N]) {
        x.beginPath();
        for (let px = 0; px <= N; px += 8) { const y = y0 + off + amp * Math.sin(px / N * 6.283 * k + ph); if (px) x.lineTo(px, y); else x.moveTo(px, y); }
        x.stroke();
      }
    }
    const n = document.createElement('canvas'); n.width = n.height = 128;
    const nx = n.getContext('2d'), d = nx.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const g = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = g; d.data[i + 3] = 15; }
    nx.putImageData(d, 0, 0);
    x.fillStyle = x.createPattern(n, 'repeat'); x.fillRect(0, 0, N, N);
    const put = u => document.documentElement.style.setProperty('--grain', `url(${u})`);
    if (c.toBlob && W.URL && URL.createObjectURL) c.toBlob(bl => { if (bl) put(URL.createObjectURL(bl)); });
    else put(c.toDataURL());
  } catch (e) {}
})();
if (/MicroMessenger/i.test(navigator.userAgent)) $('wxTip').hidden = false;
applyStatic();
paintMe();
paintSound();
renderOpts();
renderResume();
const hc = (location.hash || '').replace('#', '').toUpperCase();
if (/^[A-Z0-9]{4}$/.test(hc)) { setTab('join'); $('joinCode').value = hc; if (myName) setTimeout(() => $('btnJoin').click(), 200); }
else setTab(['join', 'host', 'solo'].includes(P.tab) ? P.tab : 'solo');
show('lobby');
// the browser dropped this page in the background and loaded it again: go straight back into the room
(function () {
  const live = KeepAlive.marked('mm_live');
  if (!live || !myName || /^[A-Z0-9]{4}$/.test(hc)) return;
  const hs = store.get('mm_host'), cs = store.get('mm_client');
  if (live.kind === 'host' && hs && hs.T && Date.now() - (hs.at || 0) < 12 * 3600e3) startHost({ solo: false, restore: hs, auto: true });
  else if (live.kind === 'client' && cs && cs.code === live.code) startClient(cs.code);
  else KeepAlive.mark('mm_live', null);
})();
// tests and screenshots: ?autosolo=1 starts a practice game straight away
if (qs.get('autosolo') && !S) { if (!myName) { myName = 'Me'; $('nick').value = myName; } startHost({ solo: true }); }
// what a feedback note says about where the player is (feedback/feedback.js puts it into words)
if (W.FB) W.FB.at = () => { const R = S && S.view && S.view.R; return { on: document.body.dataset.screen, S, hand: R && R.no, step: R && R.phase }; };
W.CXAPP = { get S() { return S; }, UI, store, P };
