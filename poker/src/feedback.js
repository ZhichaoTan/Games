/* Feedback, the small part that every page carries (each build inlines it in <head>, right after nozoom.js, and puts the
   game's folder name in place of the tag below). A tap on anything marked data-fb, or FB.open(), brings up the feedback
   window. The window itself is one shared file, feedback/feedback.js, fetched a little after the page has settled: its
   words, its colours and the address the notes go to can change without building any game again.
   data-fb="lobby" marks the button on the first screen (the window's one small pointer looks for it), "menu" the one in the
   game's own menu, "want" the one beside "more games" on the home page.
   A game can say where the player is: FB.at = l => ({ on: 'game', S: session, level: 12, … }). on is the screen, S the
   session (mode or solo, isHost, room, view.seats), the rest are a few more facts. l is the language of the note, 'zh' or
   'en': what has a name in the game (a song, a track, an animal) is given by that name. feedback/feedback.js has the words
   for the rest (WORDS.on, .k and .v), and a fact without a word goes along as it is. */
(function () {
  var game = '@@GAME@@', up = game === 'hub' ? '' : '../';
  var FB = window.FB = { game: game, errs: [], on: false, at: null };

  // The last few faults on this page, so that "it got stuck" arrives with a reason.
  function fault(what, where) {
    try {
      var s = (String(what || '').slice(0, 160) + (where ? ' @ ' + where : '')).replace(/\s+/g, ' '), L = FB.errs, i;
      for (i = 0; i < L.length; i++) if (L[i].s === s) { L[i].n++; return; }
      L.push({ s: s, n: 1, t: Math.round(performance.now() / 1000) });
      if (L.length > 5) L.shift();
    } catch (e) {}
  }
  FB.fault = fault;
  addEventListener('error', function (e) {
    if (e.message) fault(e.message, String(e.filename || '').split(/[?#]/)[0].split('/').slice(-2).join('/') + ':' + e.lineno + ':' + e.colno);
  });
  addEventListener('unhandledrejection', function (e) {
    var r = e.reason, at = r && r.stack ? String(r.stack).split('\n').slice(1, 2).join('').trim().slice(-70) : '';
    fault('promise: ' + (r && r.message || r), at);
  });

  // While the window is open the keyboard belongs to it: the games listen for keys on the whole page, and an R or a
  // space typed into the note must not restart or drop anything. This listener is the first one on the page, so nothing
  // gets a key before it. A key that went down in the game comes up in the game, one that went down here comes up here,
  // also when the window has opened or closed in between.
  var held = {}, mine = {};
  function key(e) {
    var c = e.code || e.key, up = e.type === 'keyup', on = FB.on;
    if (up && held[c]) { delete held[c]; return; }
    if (!on && !(up && mine[c])) { if (e.type === 'keydown') held[c] = 1; return; }
    if (up) delete mine[c]; else mine[c] = 1;
    e.stopImmediatePropagation();
    if (on && FB.key) FB.key(e);
  }
  ['keydown', 'keypress', 'keyup'].forEach(function (n) { addEventListener(n, key, true); });

  var wait = null;
  function load() {
    return wait || (wait = new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = up + 'feedback/feedback.js?d=' + new Date().toISOString().slice(0, 10);
      s.onload = function () { if (FB.show) ok(); else no(); };
      s.onerror = function () { wait = null; s.remove(); no(); };
      (document.head || document.documentElement).appendChild(s);
    }));
  }
  function sorry() {
    var d = document.createElement('div');
    d.textContent = /^zh/.test(document.documentElement.lang) ? '网络不通，等一会儿再试' : 'No network. Please try again later';
    d.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 14px);transform:translateX(-50%);z-index:2147482000;padding:10px 16px;' +
      'border-radius:99px;background:rgba(14,14,18,.92);color:#f6f1e6;font:700 14px/1.2 -apple-system,system-ui,sans-serif;white-space:nowrap;pointer-events:none';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 2600);
  }
  FB.open = function (from) { load().then(function () { FB.show(from); }, sorry); };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-fb]');
    if (b) { e.preventDefault(); FB.open(b.getAttribute('data-fb')); }
  });
  addEventListener('load', function () { setTimeout(function () { load().catch(function () {}); }, 7000); });
})();
