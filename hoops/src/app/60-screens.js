  // ---------- screens ----------
  function show(id) {
    screen = id;
    $$('.scr').forEach(function (s) { var on = s.id === id; s.hidden = !on; if (on) { s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter'); } });
    if (id !== 'play' && id !== 'cups') $('#hud').hidden = true;
    if (id !== 'play') { $('#tip').hidden = true; tipAt = -1; }
    if (id !== 'play') { closeEmotes(); $('#emoB').hidden = true; } else if (G) $('#emoB').hidden = !(G.mode === 'bot' || G.mode === 'net');
    document.body.setAttribute('data-scr', id);
    layoutPads();
  }
  function words() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('title') + (lang === 'zh' ? ' · Boing Hoops' : '');
    $$('[data-t]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-t')); });
    $$('[data-ph]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-ph')); });
    $$('[data-tt]').forEach(function (el) { var v = t(el.getAttribute('data-tt')); el.title = v; el.setAttribute('aria-label', v); });
    var title = t('title');
    $('#logo').innerHTML = '<span class="l1">' + title.split('').map(function (ch, i) { return ch === ' ' ? '<span class="sp"> </span>' : '<span style="--d:' + (i * 0.08).toFixed(2) + 's">' + esc(ch) + '</span>'; }).join('') + '</span><span class="l2">' + esc(t('sub')) + '</span>';
    $('#keys').innerHTML = touchDev ? t('keysTouch') : t('keysDesk');
    $('#langB').textContent = t('lang');
    sndIcon(); renderMe(); lobbyMeta();
  }
  function sndIcon() {
    $('#musB').innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 17V5l10-2v12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.6" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.6" fill="currentColor"/>' + (S.musicOn ? '' : '<path d="M3 3l18 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>') + '</svg>';
    $('#musB').classList.toggle('off', !S.musicOn);
    $('#sndB').innerHTML = S.on ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5c1.6 1.8 1.6 5.2 0 7M18.6 6c3 3.3 3 8.7 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    $('#sndB').classList.toggle('off', !S.on);
  }
  function setLang() { lang = lang === 'zh' ? 'en' : 'zh'; store.set('mh_lang', lang); words(); }
  $('#langB').addEventListener('click', function () { setLang(); S.play('click'); });
  $('#musB').addEventListener('click', function () { S.unlock(); S.music(!S.musicOn); sndIcon(); });
  $('#sndB').addEventListener('click', function () { S.unlock(); S.setOn(!S.on); sndIcon(); S.play('click'); });

  // ---------- the lobby ----------
  // your blob: picked right here, used in every mode (the second player's is picked when setting up two players)
  function renderMe() {
    var box = $('#meChips'); if (!box) return; box.innerHTML = '';
    A.CHARS.forEach(function (C) {
      var on = C.id === prefs.c1, b = document.createElement('button');
      b.type = 'button'; b.className = 'chip' + (on ? ' on' : ''); b.style.setProperty('--pc', C.c);
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', C[lang]); b.title = C[lang];
      b.appendChild(pic(C.id, 36, on ? 'happy' : 'idle'));
      if (on) { var nm = document.createElement('span'); nm.textContent = C[lang]; b.appendChild(nm); }
      b.addEventListener('click', function () { setMe(C.id); });
      box.appendChild(b);
    });
  }
  function setMe(id) {
    if (prefs.c1 === id) return;
    if (prefs.c2 === id) prefs.c2 = prefs.c1; // the two players never share a blob: they swap
    prefs.c1 = id; savePrefs(); S.unlock(); S.play('click'); renderMe();
  }
  function lobbyMeta() {
    var got = 0; LV.LEVELS.forEach(function (L) { got += solo[L.id] || 0; });
    var sm = $('#soloMeta'); if (sm) sm.textContent = '★ ' + got + ' / ' + LV.LEVELS.length * 3;
    var best = Math.max(0, blitzBest[0] || 0, blitzBest[1] || 0, blitzBest[2] || 0), bm = $('#blitzMeta');
    if (bm) { bm.textContent = best ? t('best')(best) : t('tagNew'); bm.classList.toggle('new', !best); }
    $$('.exm').forEach(function (el) { el.hidden = !!prefs.sawEx; }); // (until the page of extra switches has been opened once)
  }
  var modeT = 0, modeN = 0;
  function lobbyFrame(dt) { // the pictures on the mode cards move a little
    modeT += dt; if (++modeN % 2) return;
    $$('.mode canvas').forEach(function (c) {
      var w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
      var dpr = Math.min(2, devicePixelRatio || 1), pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
      var x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, pw, ph);
      A.modeIcon(x, c.getAttribute('data-m'), pw, ph, modeT + (+c.getAttribute('data-o') || 0));
    });
  }
  $$('.mode').forEach(function (b) {
    b.addEventListener('click', function () {
      S.unlock(); S.play('click');
      var m = b.getAttribute('data-mode');
      if (m === 'solo') openLevels(); else if (m === 'net') openNet(); else openSetup(m);
    });
  });
  $$('[data-back]').forEach(function (b) { b.addEventListener('click', function () { S.play('click'); toTitle(); }); });

  // ---------- setting up: two players, vs computer, the 60-second rush ----------
  var setupMode = 'duo';
  function openSetup(m) { setupMode = m; show('setup'); renderPick(); }
  function renderPick() {
    var m = setupMode, box = $('#pick'); box.innerHTML = '';
    $('#setupT').textContent = m === 'duo' ? t('pickDuo') : m === 'bot' ? t('pickBot') : t('blitz');
    box.className = 'pick ' + m;
    box.appendChild(pickCard(m, 0));
    if (m === 'duo') { var v = document.createElement('div'); v.className = 'vsx'; v.textContent = 'VS'; box.appendChild(v); box.appendChild(pickCard(m, 1)); }
    if (m === 'bot') { var v2 = document.createElement('div'); v2.className = 'vsx'; v2.textContent = 'VS'; box.appendChild(v2); box.appendChild(cpuCard()); }
    if (m === 'blitz') box.appendChild(blitzCard());
    var o = $('#opts'); o.innerHTML = '';
    if (m !== 'blitz') o.appendChild(exButton(prefs.ex, function () { openExtras('setup'); }));
    if (m !== 'blitz') o.appendChild(segment(t('cupsTo'), [3, 5, 7], prefs.target, function (v) { prefs.target = v; }, null, renderPick));
    if (m === 'bot') o.appendChild(segment(t('level'), [0, 1, 2], prefs.lv, function (v) { prefs.lv = v; }, t('lv'), renderPick));
    o.appendChild(segment(t('diff'), [0, 1, 2], prefs.diff, function (v) { prefs.diff = v; }, t('lv'), renderPick));
    if (m !== 'blitz') o.appendChild(segment(t('setT'), SETS, prefs.set, function (v) { prefs.set = v; }, t('setN'), renderPick));
    $('#startB').textContent = t('start');
  }

  // ---------- the extra switches: a wide button that opens a page of tiles, each one on or off ----------
  function exButton(list, open) { // open: none for the guest in a room, who only sees what is on
    var b = document.createElement(open ? 'button' : 'div'), n = list.length; if (open) b.type = 'button'; b.className = 'exb' + (n ? ' on' : '') + (open ? '' : ' ro');
    b.innerHTML = '<span class="tx"><b>' + esc(t('exT')) + '</b><small>' + esc(!n ? t('exOff') : n <= 3 ? list.map(function (k) { return t('exN')[k]; }).join(lang === 'zh' ? '、' : ', ') : t('exOn')(n)) + '</small></span><span class="ics"></span><svg class="go2" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var ics = b.querySelector('.ics'), max = innerWidth < 480 ? 4 : 6; (n ? list : EX_BEST).slice(0, n ? max : 4).forEach(function (k) { ics.appendChild(A.iconCanvas(k, 34)); });
    if (n > max) { var more = document.createElement('i'); more.textContent = '+' + (n - max); ics.appendChild(more); }
    if (open) b.addEventListener('click', function () { S.unlock(); S.play('click'); open(); });
    return b;
  }
  var exFrom = 'setup';
  function openExtras(from) {
    exFrom = from; if (!prefs.sawEx) { prefs.sawEx = 1; savePrefs(); }
    show('extras'); $('#extras').scrollTop = 0;
    var g = $('#exGrid'); g.innerHTML = '';
    EX.forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ext'; b.dataset.k = k; b.setAttribute('role', 'switch');
      b.innerHTML = '<span class="ic"></span><b>' + esc(t('exN')[k]) + '</b><span class="tg"></span><small>' + esc(t('exD')[k]) + '</small>';
      b.querySelector('.ic').appendChild(A.iconCanvas(k, 50));
      b.addEventListener('click', function () { S.unlock(); var on = prefs.ex.indexOf(k) >= 0; S.play(on ? 'click' : 'item'); setEx(on ? prefs.ex.filter(function (q) { return q !== k; }) : prefs.ex.concat(k)); });
      g.appendChild(b);
    });
    var box = $('#exSets'), sg = document.createElement('span'); box.innerHTML = ''; sg.className = 'seg'; box.appendChild(sg);
    t('exSets').forEach(function (name, i) { // plain, our pick, all of them, a few at random
      var b = document.createElement('button'); b.type = 'button'; b.textContent = name;
      b.addEventListener('click', function () { S.unlock(); S.play('click'); setEx(i === 0 ? [] : i === 1 ? EX_BEST : i === 2 ? EX : shuffle(EX.slice()).slice(0, 3 + Math.floor(Math.random() * 3)), i === 3); });
      sg.appendChild(b);
    });
    markEx();
  }
  function setEx(list, rnd) {
    prefs.ex = EX.filter(function (k) { return list.indexOf(k) >= 0; }); savePrefs();
    if (NET.on && NET.host && NET.room) { NET.room.opt.ex = prefs.ex.slice(); NET.sync(); }
    markEx(rnd);
  }
  function markEx(rnd) {
    var e = prefs.ex, same = function (l) { return e.length === l.length && l.every(function (k) { return e.indexOf(k) >= 0; }); }, at = rnd ? 3 : !e.length ? 0 : same(EX_BEST) ? 1 : same(EX) ? 2 : -1;
    $$('#exGrid .ext').forEach(function (b) { b.setAttribute('aria-checked', e.indexOf(b.dataset.k) >= 0); });
    $$('#exSets button').forEach(function (b, i) { b.setAttribute('aria-pressed', i === at); });
    $('#exDone').textContent = t('exDone') + ' · ' + (e.length ? t('exOn')(e.length) : t('exNone'));
  }
  function closeExtras() { if (exFrom === 'room' && NET.on && NET.room) { show('room'); renderRoom(); } else if (exFrom === 'room') toTitle(); else openSetup(setupMode); }
  $('#exBack').addEventListener('click', function () { S.play('click'); closeExtras(); });
  $('#exDone').addEventListener('click', function () { S.play('click'); closeExtras(); });
  function pickCard(m, i) {
    var key = 'c' + (i + 1), cur = prefs[key], other = prefs[i ? 'c1' : 'c2'], C = A.char(cur);
    var col = document.createElement('div'); col.className = 'pcard'; col.style.setProperty('--pc', C.c); col.style.setProperty('--pc2', C.c2);
    var tag = m === 'duo' ? (i ? 'P2' : 'P1') : t('you');
    var hint = m === 'duo' ? (touchDev ? t(i ? 'p2touch' : 'p1touch') : t(i ? 'p2keys' : 'p1keys')) : t('holdHint');
    col.innerHTML = '<div class="who"><i>' + tag + '</i><b>' + esc(C[lang]) + '</b></div><div class="stage"></div><div class="chars"></div><div class="hint">' + esc(hint) + '</div>';
    col.querySelector('.stage').appendChild(pic(cur, 80, 'happy'));
    var list = col.querySelector('.chars');
    A.CHARS.forEach(function (D) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ch'; b.style.setProperty('--pc', D.c);
      b.setAttribute('aria-pressed', D.id === cur); b.setAttribute('aria-label', D[lang]); b.title = D[lang];
      var taken = m === 'duo' && D.id === other;
      if (taken) { b.classList.add('taken'); b.setAttribute('data-who', i ? 'P1' : 'P2'); }
      b.appendChild(pic(D.id, 30, 'idle'));
      b.addEventListener('click', function () {
        if (D.id === cur) return;
        if (taken) prefs[i ? 'c1' : 'c2'] = cur; // the other player's blob: the two swap
        prefs[key] = D.id; savePrefs(); S.unlock(); S.play('click'); renderPick(); renderMe();
      });
      list.appendChild(b);
    });
    return col;
  }
  function cpuCard() {
    var col = document.createElement('div'); col.className = 'pcard cpu';
    col.innerHTML = '<div class="who"><i>' + t('cpu') + '</i><b>' + esc(t('lv')[prefs.lv]) + '</b></div><div class="stage"><span class="q">?</span></div><div class="hint">' + esc(t('botHint')) + '</div>';
    var p = pic(A.CHARS[(A.CHARS.findIndex(function (C) { return C.id === prefs.c1; }) + 3) % A.CHARS.length].id, 80, 'idle', 'bot'); p.className = 'shade';
    col.querySelector('.stage').insertBefore(p, col.querySelector('.q'));
    return col;
  }
  function blitzCard() {
    var d = document.createElement('div'); d.className = 'pcard info';
    var best = blitzBest[prefs.diff] || 0;
    d.innerHTML = '<div class="who"><i>60s</i><b>' + esc(t('blitz')) + '</b></div><div class="art"></div><p>' + esc(t('blitzRules')) + '</p><div class="best">' + esc(best ? t('best')(best) : t('noBest')) + '</div>';
    var c = document.createElement('canvas'); c.width = 320; c.height = 200; A.modeIcon(c.getContext('2d'), 'blitz', 320, 200, 0.6); d.querySelector('.art').appendChild(c);
    return d;
  }
  function segment(label, vals, cur, set, names, redraw) {
    var l = document.createElement('div'); l.className = 'olab'; l.innerHTML = '<span>' + esc(label) + '</span>';
    var sg = document.createElement('span'); sg.className = 'seg'; sg.setAttribute('role', 'group'); sg.setAttribute('aria-label', label);
    vals.forEach(function (v, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = names ? names[i] : v; b.setAttribute('aria-pressed', v === cur);
      b.addEventListener('click', function (e) { e.preventDefault(); if (v === cur) return; set(v); savePrefs(); S.play('click'); (redraw || renderPick)(); });
      sg.appendChild(b);
    });
    l.appendChild(sg); return l;
  }
  $('#startB').addEventListener('click', function () {
    S.unlock(); S.play('go');
    if (setupMode === 'blitz') { startMatch('blitz', { c1: prefs.c1, diff: prefs.diff }); return; }
    var c2 = prefs.c2;
    if (setupMode === 'bot') { var others = A.CHARS.filter(function (C) { return C.id !== prefs.c1; }); c2 = others[Math.floor(Math.random() * others.length)].id; }
    startMatch(setupMode, { c1: prefs.c1, c2: c2, target: prefs.target, lv: prefs.lv, diff: prefs.diff, ex: prefs.ex.slice(), set: prefs.set });
  });

  // ---------- solo levels: a row of chapters, and the courts of the one that is open ----------
  var thumbs = {}, thumbQ = [], chAt = '';
  // in the four old chapters a level opens when the one before it is cleared or skipped; the later chapters are open from the start
  function isOpen(i) {
    var L = LV.LEVELS[i], p = LV.LEVELS[i - 1]; if (DEBUG || !isOld(L) || !p || p.ch !== L.ch || solo[L.id] > 0) return true;
    return solo[p.id] > 0 || !!solo['skip:' + p.id];
  }
  function goOnAt() { // the level to go on with: the first one not cleared from the last one played (the levels after it first)
    var n = LV.LEVELS.length, from = prefs.li >= 0 && prefs.li < n ? prefs.li : 0;
    for (var k = 0; k < n; k++) { var i = (from + k) % n; if (!solo[LV.LEVELS[i].id] && isOpen(i)) return i; }
    return from;
  }
  function openLevels(ch) {
    show('levels');
    var next = goOnAt(), got = 0, tabs = $('#ltabs'), g = $('#lgrid'), C, k2 = LV.KINDS[LV.LEVELS[next].kind];
    if (typeof ch === 'string') chAt = ch; else if (!chAt || ch !== true) chAt = LV.LEVELS[next].ch; // (true: the chapter that was open)
    C = LV.CHAPTERS.filter(function (c) { return c.id === chAt; })[0] || LV.CHAPTERS[0]; chAt = C.id;
    tabs.innerHTML = ''; g.innerHTML = ''; thumbQ = [];
    LV.CHAPTERS.forEach(function (c) {
      var ls = LV.LEVELS.filter(function (L) { return L.ch === c.id; }), done = ls.filter(function (L) { return solo[L.id] > 0; }).length, on = c === C;
      ls.forEach(function (L) { got += solo[L.id] || 0; });
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ltab' + (!done && !on && !isOld(ls[0]) ? ' fresh' : ''); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', on);
      b.innerHTML = '<b>' + esc(c[lang]) + '</b><small>' + esc(t('chDone')(done, ls.length)) + '<i style="--k:' + (done / ls.length * 100).toFixed(0) + '%"></i></small>' + (b.classList.contains('fresh') ? '<span class="nw"></span>' : '');
      b.addEventListener('click', function () { S.unlock(); S.play('click'); openLevels(c.id); });
      tabs.appendChild(b); if (on) requestAnimationFrame(function () { tabs.scrollLeft = b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2; });
    });
    LV.LEVELS.forEach(function (L, i) {
      if (L.ch !== C.id) return;
      var st = solo[L.id] || 0, open = isOpen(i), b = document.createElement('button'); b.type = 'button'; b.className = 'lv' + (open ? '' : ' locked') + (st === 3 ? ' full' : ''); b.disabled = !open;
      var T = A.THEMES[L.theme] || A.THEMES.court, k = LV.KINDS[L.kind] || { zh: '', en: '' };
      b.style.setProperty('--lc', T.accent);
      b.innerHTML = '<span class="th"></span><span class="n">' + (i + 1) + '</span><span class="k">' + esc(k[lang]) + '</span>' +
        (open ? '<span class="st">' + [1, 2, 3].map(function (n) { return '<i class="' + (n <= st ? 'on' : '') + '"></i>'; }).join('') + '</span>' : '<span class="lock"><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="3" fill="currentColor"/><path d="M8 10V7.5a4 4 0 018 0V10" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span>');
      b.title = open ? L.name[lang] : t('locked');
      b.addEventListener('click', function () { S.unlock(); S.play('click'); startMatch('solo', { c1: prefs.c1, c2: prefs.c2, li: i, diff: prefs.diff }); });
      g.appendChild(b);
      thumbQ.push([L, b.querySelector('.th')]);
    });
    $('#chName').textContent = C[lang]; $('#chInfo').textContent = t('chN')(C.n) + (lang === 'zh' ? '，' : '. ') + t(isOld({ ch: C.id }) ? 'chLock' : 'chOpen');
    $('#prog').textContent = '★ ' + got + ' / ' + LV.LEVELS.length * 3;
    $('#goOnB').textContent = t('goOnL')(next + 1, k2 ? k2[lang] : ''); $('#goOnB').onclick = function () { S.unlock(); S.play('go'); startMatch('solo', { c1: prefs.c1, c2: prefs.c2, li: next, diff: prefs.diff }); };
    var dl = $('#ldiff'); dl.innerHTML = ''; dl.appendChild(segment(t('diff'), [0, 1, 2], prefs.diff, function (v) { prefs.diff = v; }, t('lv'), function () { openLevels(chAt); }));
    requestAnimationFrame(pumpThumbs);
  }
  function pumpThumbs() { // a few pictures each frame, so the screen opens at once
    var n = 0;
    while (thumbQ.length && n < 5) { var q = thumbQ.shift(); if (!q[1].isConnected) continue; q[1].appendChild(thumbOf(q[0])); n++; }
    if (thumbQ.length) requestAnimationFrame(pumpThumbs);
  }
  function thumbOf(L) {
    var src = thumbs[L.id];
    if (!src) { src = thumbs[L.id] = document.createElement('canvas'); src.width = 320; src.height = 180; A.levelThumb(src.getContext('2d'), L, new P.World(L, { solo: true }), 320, 180); }
    var c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c;
  }

  function startMatch(mode, opts) {
    G = new Match(mode, opts); paused = false; acc = 0;
    if (mode === 'solo' && prefs.li !== opts.li) { prefs.li = opts.li || 0; savePrefs(); }
    show('play'); G.start(); resize();
  }
  function toTitle() {
    G = null; paused = false; $('#hud').hidden = true; show('title'); resize(); lobbyMeta(); renderMe();
    if (!demo) startDemo();
  }
  function startDemo() {
    var cs = A.CHARS.map(function (C) { return C.id; }); shuffle(cs);
    demo = new Match('demo', { c1: cs[0], c2: cs[1], target: 99 }); demo.start();
  }

  // ---------- between rounds: the trophies ----------
  var cupsTimer = 0;
  function showCups(M) {
    show('cups'); $('#hud').hidden = true;
    var box = $('#cupbox'); box.innerHTML = '';
    var over = M.wins.some(function (n) { return n >= M.target; });
    var head = document.createElement('div'); head.className = 'chead'; head.textContent = over ? '' : t('firstTo')(M.target); box.appendChild(head);
    M.pl.forEach(function (pl, i) {
      var C = A.char(M.chars[i]), won = M.winner === i;
      var row = document.createElement('div'); row.className = 'crow' + (won ? ' won' : ''); row.style.setProperty('--pc', C.c);
      var label = M.mode === 'bot' ? (i ? t('cpu') : t('you')) : M.mode === 'net' ? (M.names && M.names[i]) || t('player') : (i ? 'P2' : 'P1');
      row.innerHTML = '<div class="av"></div><div class="who"><b>' + esc(label) + '</b><small>' + esc(C[lang]) + '</small></div><div class="cl"></div><div class="num">' + M.wins[i] + '</div>';
      row.querySelector('.av').appendChild(pic(C.id, 48, won ? 'happy' : 'sad', M.mode === 'bot' && i ? 'bot' : ''));
      var cl = row.querySelector('.cl');
      for (var k = 0; k < M.target; k++) { var cup = cupCanvas(k < M.wins[i], 30); if (won && k < M.wins[i] && k >= M.wins[i] - (M.cupFly && M.cupFly.n || 1)) cup.className = 'new'; cl.appendChild(cup); }
      box.appendChild(row);
    });
    if (M.streak.n >= 2 && M.streak.who >= 0) { var sk = document.createElement('div'); sk.className = 'streak'; sk.textContent = M.streak.n >= 3 ? t('onFire') : t('streak')(M.streak.n); box.appendChild(sk); }
    $('#cupNext').textContent = M.guest ? '' : t('nextIn');
    clearTimeout(cupsTimer); cupsTimer = setTimeout(cupsNext, over ? 1700 : 1900);
  }
  function cupsNext() {
    clearTimeout(cupsTimer);
    if (screen !== 'cups' || !G || G.guest) return;
    if (G.wins.some(function (n) { return n >= G.target; })) { if (G.mode === 'net') NET.send({ t: 'over', wins: G.wins, stats: G.stats }); matchOver(); return; }
    show('play'); G.start(); resize();
  }
  $('#cups').addEventListener('pointerdown', function () { cupsNext(); });

  // ---------- sheets: the result, a cleared level, the rush's score, the pause ----------
  function sheet(html, cls) { var s = $('#sheetIn'); s.className = 'sheet ' + (cls || ''); s.innerHTML = html; show('sheet'); return s; }
  function bindSheet(s, acts) {
    s.querySelectorAll('[data-a]').forEach(function (b) { b.addEventListener('click', function () { S.play('click'); acts[b.getAttribute('data-a')](); }); });
    var f = s.querySelector('.btn'); if (f && !touchDev) f.focus({ preventScroll: true });
  }
  function starsHtml(n) { return '<div class="stars3">' + [1, 2, 3].map(function (k) { return '<i class="' + (k <= n ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }
  function matchOver() {
    var M = G, w = M.wins[0] >= M.target ? 0 : 1, C = A.char(M.chars[w]);
    var mine = M.guest ? 1 : 0, vsMe = M.mode === 'bot' || M.mode === 'net', lost = vsMe && w !== mine;
    var title = vsMe ? (!lost ? t('youWin') : M.mode === 'net' ? t('wins')(M.names[w]) : t('youLose')) : t('wins')((w ? 'P2 ' : 'P1 ') + C[lang]);
    var st = M.stats, nm = function (i) { return M.mode === 'bot' ? (i ? t('cpu') : t('you')) : M.mode === 'net' ? (M.names && M.names[i]) || t('player') : (i ? 'P2' : 'P1'); };
    var ko = M.ex && M.ex.stun, rows = [['goals', 'goals'], ['swishes', 'swish']].concat(ko ? [['kos', 'ko']] : [], [['shotsT', 'shots']]).map(function (r) {
      var a = st[0][r[1]] || 0, b = st[1][r[1]] || 0;
      return '<div class="srow' + (ko && r[1] === 'swish' ? ' opt' : '') + '"><b class="' + (a > b && r[1] !== 'shots' ? 'hi' : '') + '">' + a + '</b><span>' + esc(t(r[0])) + '</span><b class="' + (b > a && r[1] !== 'shots' ? 'hi' : '') + '">' + b + '</b></div>';
    }).join('');
    var s = sheet('<div class="podium"><div class="rays"></div><div class="champ"></div><div class="tro"></div></div><h3>' + esc(title) + '</h3>' +
      '<div class="vsrow"><div class="side" style="--pc:' + A.char(M.chars[0]).c + '"><span class="av"></span><b>' + esc(nm(0)) + '</b></div><div class="big">' + M.wins[0] + '<i>:</i>' + M.wins[1] + '</div><div class="side" style="--pc:' + A.char(M.chars[1]).c + '"><span class="av"></span><b>' + esc(nm(1)) + '</b></div></div>' +
      '<div class="stats2">' + rows + '</div>' +
      '<div class="btns"><button class="btn go" data-a="again">' + t('again') + '</button><div class="row2"><button class="btn" data-a="change">' + t('change') + '</button><button class="btn" data-a="home">' + t('home') + '</button></div></div>', 'win' + (lost ? ' lost' : ''));
    s.querySelector('.champ').appendChild(pic(C.id, 90, 'happy', M.mode === 'bot' && w === 1 ? 'bot' : ''));
    var tro = s.querySelector('.tro'); for (var k = 0; k < M.target; k++) { var cc = cupCanvas(true, 22); cc.style.animationDelay = (0.25 + k * 0.08) + 's'; tro.appendChild(cc); }
    s.querySelectorAll('.vsrow .av').forEach(function (el, i) { el.appendChild(pic(M.chars[i], 24, i === w ? 'happy' : 'sad', M.mode === 'bot' && i ? 'bot' : '')); });
    S.play(lost ? 'lose' : 'win');
    if (M.mode === 'net') { s.querySelector('[data-a=change]').hidden = true; s.querySelector('[data-a=home]').textContent = t('leave'); }
    bindSheet(s, { again: function () { if (M.mode === 'net') NET.again(); else startMatch(M.mode, M.opts); }, change: function () { openSetup(M.mode); }, home: function () { if (M.mode === 'net') NET.leave(); else toTitle(); } });
  }
  function soloClear(M) {
    var L = M.L, n = M.soloShots, stars = starsFor(L, n, M.goldHoop), why = M.goldHoop ? t('starGold') : stars === 1 ? t(L.rule ? 'star1r' : 'star1') : L.par ? t(stars === 3 ? 'star3p' : 'star2p')(L.par[3 - stars]) : t('star' + stars);
    var prev = solo[L.id] || 0; if (stars > prev) { solo[L.id] = stars; store.set('mh_bh_solo', solo); }
    var has = M.li + 1 < LV.LEVELS.length, k = LV.KINDS[L.kind] || { zh: '', en: '' };
    var s = sheet('<div class="lvtag">' + esc(t('lvl')(M.li + 1, k[lang])) + '</div><div class="champ sm"></div><h3>' + t('clear') + '</h3>' + starsHtml(stars) +
      '<p>' + esc(t('shots')(n)) + ' · ' + esc(why) + '</p>' +
      '<div class="btns">' + (has ? '<button class="btn go" data-a="next">' + t('nextLv') + '</button>' : '') + '<div class="row2"><button class="btn" data-a="retry">' + t('retry') + '</button><button class="btn" data-a="levels">' + t('levels') + '</button></div></div>', 'clear');
    s.querySelector('.champ').appendChild(pic(M.chars[0], 64, 'happy'));
    [1, 2, 3].forEach(function (q) { if (q <= stars) setTimeout(function () { S.play('star', { pitch: q }); }, 260 + q * 170); });
    bindSheet(s, { next: function () { startMatch('solo', { c1: M.chars[0], li: M.li + 1, diff: M.diff }); }, retry: function () { startMatch('solo', { c1: M.chars[0], li: M.li, diff: M.diff }); }, levels: function () { G = null; openLevels(L.ch); } });
  }
  function blitzOver(M) {
    var best = blitzBest[M.diff] || 0, isNew = M.score > best;
    if (isNew) { blitzBest[M.diff] = M.score; store.set('mh_bh_blitz', blitzBest); }
    var stat = function (label, v) { return '<div class="stat"><b>' + v + '</b><span>' + esc(label) + '</span></div>'; };
    var s = sheet('<div class="lvtag">' + esc(t('blitz')) + ' · ' + esc(t('diff')) + ' ' + esc(t('lv')[M.diff]) + '</div><h3>' + t('blitzEnd') + '</h3>' +
      '<div class="bzres"><small>' + t('scoreT') + '</small><b class="big">0</b>' + (isNew && M.score > 0 ? '<span class="newrec">' + t('newBest') + '</span>' : '<span class="prev">' + esc(best ? t('best')(best) : t('noBest')) + '</span>') + '</div>' +
      '<div class="stats">' + stat(t('baskets'), M.baskets) + stat(t('swishes'), M.swishes) + stat(t('comboMax'), '×' + (M.maxMult || 1)) + '</div>' +
      '<div class="btns"><button class="btn go" data-a="again">' + t('again') + '</button><div class="row2"><button class="btn" data-a="change">' + t('change') + '</button><button class="btn" data-a="home">' + t('home') + '</button></div></div>', 'blitzres');
    var big = s.querySelector('.bzres .big'), t0 = performance.now(), dur = Math.min(1.4, 0.4 + M.score / 2500) * 1000, lastV = -1;
    (function count() {
      if (!big.isConnected) return;
      var u = Math.min(1, (performance.now() - t0) / dur), v = Math.round(M.score * (1 - Math.pow(1 - u, 3)) / 10) * 10;
      if (u >= 1) v = M.score;
      if (v !== lastV) { big.textContent = v; if (lastV >= 0 && v % 100 === 0) S.play('tick'); lastV = v; }
      if (u < 1) requestAnimationFrame(count); else { big.classList.add('done'); S.play(isNew && M.score > 0 ? 'win' : 'cup'); }
    })();
    bindSheet(s, { again: function () { startMatch('blitz', { c1: M.chars[0], diff: M.diff }); }, change: function () { openSetup('blitz'); }, home: toTitle });
  }
  function togglePause() {
    if (!G) return;
    if (paused) { paused = false; show('play'); allUp(); return; }
    paused = true; G.pl.forEach(function (p) { if (p.kind === 'human') { p.wantDown = false; p.hold = false; p.pressT = -1; } });
    var M = G, net = M.mode === 'net';
    var acts = [['resume', 'go']];
    if (M.mode !== 'blitz') acts.push(['redo']);
    acts.push(['skip']);
    if (!net) acts.push(['restart']);
    acts.push(['home']);
    var label = { resume: t('resume'), redo: t('redo'), skip: M.mode === 'blitz' ? t('skipT') + ' (' + t('minusT')(3) + ')' : t('skip'), restart: t(M.mode === 'solo' ? 'retry' : 'restart'), home: net ? t('leave') : t('home') };
    var s = sheet('<h3>' + t('pause') + '</h3><div class="btns">' + acts.map(function (a) { return '<button class="btn' + (a[1] ? ' go' : '') + '" data-a="' + a[0] + '">' + esc(label[a[0]]) + '</button>'; }).join('') + '</div>' +
      '<div class="exrow"></div><div class="toggles"><button class="btn sm' + (S.on ? '' : ' off') + '" data-a="snd">' + t('sound') + ' · ' + (S.on ? t('on') : t('off')) + '</button><button class="btn sm' + (S.musicOn ? '' : ' off') + '" data-a="mus">' + t('music') + ' · ' + (S.musicOn ? t('on') : t('off')) + '</button><button class="btn sm" data-a="lang">' + t('lang') + '</button><button class="btn sm" data-fb="menu">' + t('fbT') + '</button></div>', 'pause');
    if (M.any) EX.forEach(function (k) { if (!M.ex[k]) return; var q = document.createElement('span'); q.appendChild(A.iconCanvas(k, 22)); q.appendChild(document.createTextNode(t('exN')[k])); s.querySelector('.exrow').appendChild(q); });
    bindSheet(s, {
      resume: togglePause,
      skip: skipLevel,
      redo: redoLevel,
      restart: function () { paused = false; startMatch(M.mode, M.opts); },
      home: function () { paused = false; if (net) NET.leave(); else toTitle(); },
      snd: function () { S.setOn(!S.on); sndIcon(); paused = false; togglePause(); },
      mus: function () { S.unlock(); S.music(!S.musicOn); sndIcon(); paused = false; togglePause(); },
      lang: function () { setLang(); hudRound(); paused = false; togglePause(); }
    });
  }
  $('#pauseB').addEventListener('click', function () { S.play('click'); togglePause(); });
  // change the court or play it again at any moment (no trophy for anyone)
  function skipLevel() {
    if (!G || !G.on) return;
    if (NET.on && G.mode === 'net') { if (paused) togglePause(); NET.ask('skip'); return; }
    S.play('click'); paused = false;
    if (G.mode === 'solo') {
      solo['skip:' + G.L.id] = 1; store.set('mh_bh_solo', solo);
      if (G.li + 1 < LV.LEVELS.length) startMatch('solo', { c1: G.chars[0], li: G.li + 1, diff: G.diff }); else { G = null; openLevels(true); }
      return;
    }
    if (G.mode === 'blitz') {
      if (G.phase !== 'live' && G.phase !== 'intro') { show('play'); return; }
      G.clock = Math.max(0.5, G.clock - 3); G.chain = 0;
      show('play'); G.start(); pushText(G, t('minusT')(3), W / 2, 200, '#ff8a80', 46, 1.1, 'pop'); hudBlitz(true);
      return;
    }
    show('play'); G.start();
  }
  function redoLevel() {
    if (!G || !G.on || G.mode === 'blitz') return;
    if (NET.on && G.mode === 'net') { if (paused) togglePause(); NET.ask('redo'); return; }
    S.play('click'); paused = false;
    if (G.mode === 'solo') { startMatch('solo', { c1: G.chars[0], li: G.li, diff: G.diff }); return; }
    G.round--; show('play'); G.start();
  }
  $('#skipB').addEventListener('click', skipLevel);
  $('#redoB').addEventListener('click', redoLevel);
