/* starts a song as asked for in the address */
(function () {
  const Q = new URLSearchParams(location.search), hold = Q.get('hold') === '1', gl = Q.get('gl') === '1', song = DN.SONGS.find(s => s.id === Q.get('song')) || DN.SONGS[0]; DN.App.song = song;
  if (gl && !DN.App.show) { DN.App.show = new DN.Show(document.getElementById('cv')); DN.App.show.quality(0); }
  if (Q.has('touch')) DN.Play.wantTouch = () => Q.get('touch') === '1';
  const ids = (DN.DANCERS || []).map(d => d.id), names = DNLANG === 'zh' ? ['小夏', '阿浩', '琳达', '凯文', '墨墨', '星野'] : ['Sunny', 'Hao', 'Linda', 'Kevin', 'Momo', 'Stella'], n = +(Q.get('bots') || 0), stage = Q.get('stage') ? DN.STAGES.find(s => s.id === Q.get('stage')) : undefined;
  const cast = names.slice(0, n + 1).map((name, i) => ({ id: ids[i % (ids.length || 1)] || '', name, look: {}, me: i === 0, bot: i ? { skill: +(Q.get('skill') || 3) - i * .3 } : undefined }));
  if (Q.get('cal') === '1') { DN.Play.calibrate().then(v => { window.CAL = v; }); return; }
  window.GO = o => { window.RES = null; const p = DN.Play.start(Object.assign({ song: stage ? stage.song : song, mode: stage ? stage.mode : Q.get('mode') || 'classic', lv: stage ? stage.lv : +(Q.get('lv') || 0), seed: song.id, rseed: 7, cast, stage, scene: song.scene, manual: hold, auto: Q.get('auto') === '1', ex: Q.get('ex') ? Object.fromEntries(Q.get('ex').split(',').map(k => [k, 1])) : undefined, mods: Q.get('mod') ? { [Q.get('mod')]: Q.get('mod') === 'fast' ? 1.3 : 1 } : undefined }, o)); p.then(r => { window.RES = r; }); return p; };
  DN.on('playstart', G => { window.G = G; G.noShow = hold; }); const wait = Q.get('wait') === '1' && Object.assign(DN.Play, { curtain: (f => (...a) => { const c = f(...a), full = c.full; c.full = () => { full(); window.LOADED = 1; }; return c; })(DN.Play.curtain) }); GO(wait ? { online: { ready: () => new Promise(() => {}) }, noon: 1 } : undefined);
  /* step the time up to `to` seconds of the song; PIC draws the 3D once */
  window.STEP = to => { const A = DN.Audio, n = Math.round((to - A.time()) * 60); for (let i = 0; i < n && !G.gone; i++) { A.fake += 1 / 60; G.frame(1 / 60); } return A.time(); };
  window.PIC = () => { G.noShow = false; G.frame(0); G.noShow = true; };
})();
