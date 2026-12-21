  // ---------- boot ----------
  addEventListener('resize', resize);
  words(); resize();
  var q = new URLSearchParams(location.search);
  if (q.get('mode')) { // test hook: ?mode=duo|bot|solo|blitz&bot=0..2&li=&c1=&c2=&target=&diff=0..2&ex=stun,jump (or all, best)&set=all|new|old
    var md = q.get('mode');
    startMatch(md, { c1: q.get('c1') || 'mochi', c2: q.get('c2') || 'berry', target: +(q.get('target') || 5), lv: +(q.get('bot') || 1), li: +(q.get('li') || 0), diff: q.get('diff') ? +q.get('diff') : 1,
      ex: q.get('ex') === 'all' ? EX : q.get('ex') === 'best' ? EX_BEST : (q.get('ex') || '').split(',').filter(function (k) { return EX.indexOf(k) >= 0; }), set: q.get('set') || 'all' });
    if (q.get('li') && md !== 'solo') { G.order = [+q.get('li')].concat(G.order); G.round = 0; G.start(); }
  } else if (/^#[A-Za-z0-9]{4}$/.test(location.hash)) { startDemo(); show('title'); setTimeout(function () { NET.join(location.hash.slice(1)); }, 50); }
  else if (q.get('scr') === 'levels') { startDemo(); openLevels(q.get('ch') || undefined); }
  else if (q.get('scr') === 'extras') { startDemo(); openExtras('setup'); }
  else if (q.get('scr') === 'setup') { startDemo(); openSetup(q.get('m') || 'duo'); }
  else if (q.get('scr') === 'net') { startDemo(); openNet(); }
  else { show('title'); startDemo(); }
  requestAnimationFrame(frame);
  if (DEBUG) window.__bh = { get G() { return G; }, get demo() { return demo; }, P: P, LV: LV, A: A, S: S, startMatch: startMatch, screen: function () { return screen; },
    emote: function (i, k) { emote(G, i, k); }, openSetup: openSetup, openLevels: openLevels, toTitle: toTitle, togglePause: togglePause, showCups: showCups, matchOver: matchOver, blitzOver: blitzOver, soloClear: soloClear,
    openExtras: openExtras, setEx: setEx, giveItem: giveItem, spawnItem: spawnItem, startEvent: startEvent, daze: daze, throwOfBall: throwOfBall, EX: EX, ITEMS: ITEMS, EVENTS: EVENTS, prefs: prefs };
  if (DEBUG) window.__bhNet = NET;
