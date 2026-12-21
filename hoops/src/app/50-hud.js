  // ---------- the score bar, the big buttons on an upright phone, the emotes ----------
  function pic(id, size, mood, extra) { // a copy of a cached portrait, to put in the page
    var src = A.portrait(id, size, mood, extra), c = document.createElement('canvas');
    c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c;
  }
  function cupCanvas(won, size) { var c = document.createElement('canvas'); c.width = size * 2; c.height = Math.round(size * 2.2); var x = c.getContext('2d'); x.scale(2, 2); A.trophy(x, size / 2, size * 0.62, size / 40, won); return c; }
  function hudName(M, i) {
    if (M.mode === 'bot') return i ? t('cpu') : t('you');
    if (M.mode === 'net') return (M.names && M.names[i] || t('player')) + ((M.guest ? 1 : 0) === i ? ' · ' + t('you') : '');
    if (M.mode === 'duo') return (i ? 'P2 ' : 'P1 ') + A.char(M.chars[i])[lang];
    return A.char(M.chars[i])[lang];
  }
  function hudRound() {
    var M = G; $('#hud').hidden = false;
    var blitz = M.mode === 'blitz';
    [0, 1].forEach(function (i) {
      var el = $('#hp' + (i + 1));
      if (!M.pl[i]) { el.hidden = true; return; }
      el.hidden = false;
      var C = A.char(M.chars[i]); el.style.setProperty('--pc', C.c);
      var av = el.querySelector('.av'); av.innerHTML = ''; av.appendChild(pic(M.chars[i], 48, 'idle', M.pl[i].kind === 'bot' ? 'bot' : ''));
      el.querySelector('.nm').textContent = hudName(M, i);
      var sub = el.querySelector('.sub');
      sub.textContent = blitz ? (M.best ? t('best')(M.best) : t('noBest')) : '';
      sub.hidden = !blitz;
    });
    $('#bzs').hidden = !blitz; $('#bzc').hidden = !blitz; $('#redoB').hidden = blitz;
    $('#skipB').title = blitz ? t('skipCost') : t('skipT');
    hudCups(M);
    var k2 = LV.KINDS[M.L.kind] || { zh: '', en: '' };
    $('#lvl').textContent = M.mode === 'solo' ? t('lvl')(M.li + 1, k2[lang]) : blitz ? t('blitz') + ' · ' + M.round : t('round')(M.round) + ' · ' + k2[lang];
    $('#shots').hidden = M.mode !== 'solo'; hudShots();
    if (blitz) hudBlitz(true);
    $('#emoB').hidden = !(M.mode === 'bot' || M.mode === 'net');
    closeEmotes();
    hudLast = {};
    resize();
  }
  // the trophies in the score bar (a trophy still flying is not there yet)
  function hudCups(M, landed) {
    if (!M || M !== G) return;
    [0, 1].forEach(function (i) {
      var el = $('#hp' + (i + 1)), cups = el.querySelector('.cups'); cups.innerHTML = '';
      if (!M.pl[i] || M.solo()) { cups.hidden = true; return; }
      cups.hidden = false;
      var shown = M.wins[i] - (M.cupFly && !M.cupFly.done && M.cupFly.who === i ? M.cupFly.n || 1 : 0);
      for (var k = 0; k < M.target; k++) { var cc = cupCanvas(k < shown, 9); if (landed === i && k === shown - 1) cc.className = 'pop'; cups.appendChild(cc); }
      if (landed === i) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    });
  }
  function hudCupSpot(who) {
    var el = $('#hp' + (who + 1)); if (!el || el.hidden || $('#hud').hidden) return null;
    var cups = el.querySelectorAll('.cups canvas'), k = Math.max(0, Math.min(cups.length - 1, (G ? G.wins[who] : 1) - 1));
    var r = (cups[k] && cups[k].offsetWidth ? cups[k] : el.querySelector('.av') || el).getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }
  function starsFor(L, n, gold) { var p = L.par || [1, 3]; return gold || n <= p[0] ? 3 : n <= p[1] ? 2 : 1; } // alone: how many stars a basket with the n-th throw earns
  function hudShots() {
    if (!G || G.mode !== 'solo') return; var el = $('#shots'), n = starsFor(G.L, Math.max(1, G.soloShots));
    el.firstElementChild.textContent = t('shots')(G.soloShots); el.querySelectorAll('i').forEach(function (s, k) { s.classList.toggle('on', k < n); });
  }
  function hudBlitz(force) {
    var M = G; if (!M || M.mode !== 'blitz') return;
    var sc = $('#bzScore'); if (force || sc.dataset.v !== String(M.score)) { sc.dataset.v = M.score; sc.textContent = M.score; sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump'); }
    var cb = $('#bzCombo'), mult = Math.max(1, Math.min(5, M.chain));
    cb.textContent = mult >= 2 ? t('comboT')(mult) : ''; cb.hidden = mult < 2;
  }
  function hudTick(n) { var el = $('#bzc'); el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
  var hudLast = {}, ARC = 2 * Math.PI * 19;
  function hudFrame(M) {
    if (!$('#pads').hidden) $$('#pads .pad').forEach(function (el) {
      var pl = M.pl[+el.dataset.i], p = pl && pl.hold ? powerOf(pl.holdT) : 0;
      el.style.setProperty('--pw', p.toFixed(3));
      var stuck = !!(pl && M.any && (pl.stun > 0 || pl.ice > 0)); if (el._stuck !== stuck) { el._stuck = stuck; el.classList.toggle('wake', stuck); var big = el.querySelector('.lbl b'); if (!el._word) el._word = big.textContent; big.textContent = stuck ? t('wakeT') : el._word; }
      var ready = !!(pl && (stuck || pl.hasBall) && M.phase === 'live'); if (el._ready !== ready) { el._ready = ready; el.classList.toggle('ready', ready); }
    });
    M.pl.forEach(function (pl, i) {
      var f = pl.fire >= 1 ? 2 : pl.fire > 0 ? 1 : 0;
      if (hudLast['f' + i] !== f) { hudLast['f' + i] = f; var el = $('#hp' + (i + 1)); el.classList.toggle('fire', f > 0); el.classList.toggle('hot', f > 1); }
    });
    hudRule(M); hudEvent(M); tipFrame(M);
    if (M.mode === 'blitz') {
      var sec = Math.max(0, Math.ceil(M.clock));
      if (sec !== hudLast.sec) { hudLast.sec = sec; $('#bzT').textContent = sec; $('#bzc').classList.toggle('low', sec <= 10); }
      $('#bzArc').style.strokeDashoffset = (ARC * (1 - clamp(M.clock / BLITZ_T, 0, 1))).toFixed(1);
    }
  }

  // the count of a court's own rule: dots, a number or a bar under each name; the lamps and the bomb's clock are in the middle, for both
  function hudRule(M) {
    var rs = M.rs, k = rs ? rs.k : '', key = '', mid = $('#ruleC');
    if (rs) key = [k, rs.need, lang, k === 'king' ? rs.own + '/' + Math.floor(rs.sc[0] * 5) + '/' + Math.floor(rs.sc[1] * 5) : k === 'potato' ? Math.max(0, Math.ceil(rs.left)) : rs.sc.join('/')].join();
    if (hudLast.rule === key) return;
    var was = hudLast.sc || [0, 0]; hudLast.rule = key; hudLast.sc = rs ? rs.sc.slice() : null;
    [0, 1].forEach(function (i) {
      var el = $('#hp' + (i + 1) + ' .rl'), n, h = ''; el.hidden = !(rs && M.pl[i]) || k === 'lamps' || k === 'potato' || k === 'big'; if (el.hidden) return;
      if (k === 'king') h = '<span class="bar"><i style="width:' + Math.min(100, rs.sc[i] / rs.T * 100).toFixed(0) + '%"></i></span>';
      else if (k === 'boss') h = '<b>' + rs.sc[i] + '</b>';
      else for (n = 0; n < rs.need; n++) h += '<i class="d' + (k === 'stars' ? ' s' : '') + (n < rs.sc[i] ? ' on' : '') + '"></i>';
      el.innerHTML = h; el.classList.toggle('own', k === 'king' && rs.own === i);
      el.insertBefore(A.iconCanvas(k, 20, k === 'paint' ? A.char(M.chars[i]).c : ''), el.firstChild);
      if (k !== 'king' && rs.sc[i] > was[i]) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    });
    mid.hidden = k !== 'lamps' && k !== 'potato'; if (mid.hidden) return;
    mid.innerHTML = '<b>' + (k === 'lamps' ? rs.sc[0] + ' / ' + rs.need : Math.max(0, Math.ceil(rs.left))) + '</b>'; mid.insertBefore(A.iconCanvas(k, 20), mid.firstChild);
    mid.classList.toggle('low', k === 'potato' && rs.left <= 5);
  }
  // what the court does right now (the switch 'event'): its name, and a bar that runs out
  function hudEvent(M) {
    var ev = M.any && M.xs.ev, el = $('#evC'), key = ev ? ev.k + (ev.t <= 0) + lang : '';
    if (hudLast.ev !== key) {
      hudLast.ev = key; el.hidden = !ev; if (!ev) return;
      el.classList.toggle('warn', ev.t <= 0); var ic = el.querySelector('.ic'); ic.innerHTML = ''; ic.appendChild(A.iconCanvas(ev.k, 22)); el.querySelector('b').textContent = t('evN')[ev.k];
    }
    if (ev) el.querySelector('.tb i').style.width = (ev.t <= 0 ? 100 : clamp(1 - ev.t / EV_LEN, 0, 1) * 100).toFixed(1) + '%';
  }

  // ---- one line of help under the court: what is new here or how to win here; in the first round also what a tap does ----
  var tips = [], tipAt = -1;
  function showTip(M) {
    tips = []; tipAt = -1; var a = tipOf(M); if (a) tips.push([a, M.rs ? M.rs.k : '']);
    if (M.round === 1 && (M.ex.jump || M.ex.flap)) tips.push([t(M.ex.jump && M.ex.flap ? 'tapBoth' : M.ex.jump ? 'tapJump' : 'tapFlap'), M.ex.jump ? 'jump' : 'flap', 1]);
    $('#tip').hidden = true; tipFrame(M);
  }
  function tipFrame(M) {
    var el = $('#tip'), long = M.rs ? 4.6 : 3.2, k = screen !== 'play' ? -1 : M.phase === 'intro' ? 0 : M.phase === 'live' ? (M.pt < long ? 0 : M.pt < long + 3.4 ? 1 : 2) : 2;
    if (k === 0 && !tips[0]) k = tips[1] ? 1 : 2;
    if (k === tipAt) return; tipAt = k;
    var q = tips[k]; if (!q) { if (!el.hidden) { el.classList.add('off'); } return; }
    el.innerHTML = ''; el.className = q[1] && !q[2] ? 'rule' : q[1] ? '' : 'plain'; if (q[1]) el.appendChild(A.iconCanvas(q[1] === 'big' ? 'bigball' : q[1], 28)); // (the switch 'big' and the rule 'big' have different pictures)
    var s = document.createElement('span'); s.textContent = q[0]; el.appendChild(s); el.hidden = false; void el.offsetWidth; el.classList.add('on'); placeTip();
  }
  function placeTip() { // upright: between the court and the buttons; else low on the court, or under the score bar when there is something to hit down there
    var el = $('#tip'); if (el.hidden) return;
    el.style.left = el.style.maxWidth = '';
    if (view.portrait) {
      var put = function () { var y = Math.max(view.oy + 60, Math.min(view.oy + H * view.s + 10, view.h - view.padH - 12 - el.offsetHeight)); el.style.top = y + 'px'; el.style.bottom = 'auto'; return y + el.offsetHeight; };
      var end = put(), r = $('#emoB').getBoundingClientRect();
      if (r.width && (view.w - el.offsetWidth) / 2 < r.right + 4 && end > r.top - 2) { el.style.left = (view.w + r.right) / 2 + 'px'; el.style.maxWidth = (view.w - r.right - 16) + 'px'; put(); } // beside the button of the emotes, not over it
    }
    else {
      var bot = safe('bottom') + (view.h < 520 ? 8 : 18), y0 = (view.h - bot - el.offsetHeight - 6 - view.oy) / view.s, x1 = el.offsetWidth / 2 / view.s + 20;
      var busy = !!(G && G.world && G.rs) && G.world.parts.some(function (p) { return (p.mat === 'paint' || p.t === 'lamp' || p.t === 'star') && p.y > y0 && Math.abs(p.x - W / 2) < x1; });
      el.style.top = busy ? ($('#hud .mid').getBoundingClientRect().bottom + 8) + 'px' : 'auto'; el.style.bottom = busy ? 'auto' : bot + 'px';
    }
  }

  // the big buttons when the phone is upright
  function layoutPads() {
    var pads = $('#pads'), emo = $('#emoB');
    if (!G || !G.on || !G.pl || screen !== 'play') { pads.hidden = true; return; }
    emo.style.bottom = view.portrait ? (view.padH + 10) + 'px' : '';
    if (!view.portrait) { pads.hidden = true; return; }
    pads.hidden = false; pads.style.height = view.padH + 'px';
    var want = G.pl.filter(function (p) { return p.kind === 'human'; });
    var key = want.map(function (p) { return p.i + p.ch; }).join() + '|' + G.mode + '|' + lang;
    if (pads.dataset.k === key) return;
    pads.dataset.k = key; pads.innerHTML = '<span class="rot">' + t('rotate') + '</span>';
    want.forEach(function (pl) {
      var i = pl.i, C = A.char(pl.ch), b = document.createElement('button');
      b.className = 'pad'; b.dataset.i = i; b.style.setProperty('--pc', C.c); b.style.setProperty('--pc2', C.c2);
      b.innerHTML = '<span class="ring"><span class="face"></span></span><span class="lbl"><b>' + (G.mode === 'duo' ? (i ? 'P2' : 'P1') : t('go')) + '</b><small>' + esc(G.mode === 'duo' ? C[lang] : t('holdHint')) + '</small></span>';
      b.querySelector('.face').appendChild(pic(pl.ch, 40, 'idle'));
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); if (b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (er) {} b.classList.add('down'); S.unlock(); closeEmotes(); setDown(i, true); });
      var up = function () { b.classList.remove('down'); setDown(i, false); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      pads.appendChild(b);
    });
  }

  // ---------- input: by player number, so a key held over the start of the next round still counts ----------
  function setDown(i, v) { var pl = G && G.on && G.pl && G.pl[i]; if (pl && (pl.kind === 'human')) pl.wantDown = v && !paused; }
  var KEY1 = { KeyW: 1, Space: 1, KeyA: 1, KeyS: 1, KeyD: 1, ShiftLeft: 1, KeyQ: 1 };
  var KEY2 = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Enter: 1, NumpadEnter: 1, KeyL: 1, KeyP: 1, Slash: 1, ShiftRight: 1 };
  function humanFor(side) { // in one-player modes either set of keys drives the one human
    if (!G || !G.on || !G.pl) return -1;
    var hs = G.pl.filter(function (p) { return p.kind === 'human'; });
    if (hs.length === 1) return hs[0].i;
    return hs[side] ? hs[side].i : -1;
  }
  addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.repeat) { if (screen === 'play' && (KEY1[e.code] || KEY2[e.code])) e.preventDefault(); return; }
    S.unlock();
    if (screen === 'play') {
      if (e.code === 'Escape' || (e.code === 'KeyP' && G.mode !== 'duo')) { togglePause(); e.preventDefault(); return; }
      if (paused) return;
      var dg = /^(Digit|Numpad)([1-6])$/.exec(e.code);
      if (dg && (G.mode === 'bot' || G.mode === 'net')) { myEmote(+dg[2] - 1); e.preventDefault(); return; }
      var i = KEY1[e.code] ? humanFor(0) : KEY2[e.code] ? humanFor(1) : -1;
      if (i >= 0) { setDown(i, true); e.preventDefault(); }
    } else if (screen === 'cups' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); cupsNext(); }
    else if (e.code === 'Escape') { var back = document.querySelector('.scr:not([hidden]) [data-back], .scr:not([hidden]) #exBack'); if (back) back.click(); }
  });
  addEventListener('keyup', function (e) {
    var i = KEY1[e.code] ? humanFor(0) : KEY2[e.code] ? humanFor(1) : -1;
    if (i >= 0) setDown(i, false);
  });
  // touching the court: the left half for the left player, the right half for the right one (one human: anywhere)
  var touches = {};
  cv.addEventListener('pointerdown', function (e) {
    S.unlock(); closeEmotes();
    if (screen !== 'play' || paused || !G) return;
    if (view.portrait && e.pointerType !== 'mouse') return; // upright, the big buttons do it
    var hs = G.pl.filter(function (p) { return p.kind === 'human'; });
    var pl = hs.length === 1 ? hs[0] : hs[e.clientX < view.w / 2 ? 0 : 1];
    if (!pl) return;
    touches[e.pointerId] = pl.i; setDown(pl.i, true);
    if (cv.setPointerCapture) try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  function lift(e) { var i = touches[e.pointerId]; if (i != null) { setDown(i, false); delete touches[e.pointerId]; } }
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function allUp() { touches = {}; if (G && G.pl) G.pl.forEach(function (p) { if (p.kind === 'human') p.wantDown = false; }); }
  addEventListener('blur', function () { allUp(); if (screen === 'play' && !paused && G && G.mode !== 'net') togglePause(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { allUp(); if (screen === 'play' && !paused && G && G.mode !== 'net') togglePause(); } });

  // ---------- emotes (vs computer and online) ----------
  function emote(M, i, k) {
    var pl = M.pl[i]; if (!pl || !(k >= 0 && k < EMO.length)) return;
    if (pl.emo && pl.emo.t < 0.5) return; // not too fast
    pl.emo = { k: k, t: 0 };
    if (!pl.hold && pl.hop <= 0) { pl.hopV = 300; pl.earV += 5; }
    if (M === G) S.play('emote', { pan: pan(pl.x) });
    if (M.mode === 'net' && i === (M.guest ? 1 : 0)) NET.send({ t: 'emo', k: k });
    if (M.mode === 'bot' && i === 0) botReact(M, 'emote', k);
  }
  function myEmote(k) { if (!G || !G.on || (G.mode !== 'bot' && G.mode !== 'net')) return; emote(G, G.mode === 'net' && G.guest ? 1 : 0, k); closeEmotes(); }
  function openEmotes() {
    var tray = $('#emoTray'); if (!G) return;
    if (!tray.hidden) { closeEmotes(); return; }
    var me = G.pl[G.mode === 'net' && G.guest ? 1 : 0]; if (!me) return;
    tray.innerHTML = '';
    t('emo').forEach(function (word, k) {
      var b = document.createElement('button'); b.className = 'emo'; b.style.setProperty('--pc', A.char(me.ch).c);
      b.appendChild(pic(me.ch, 26, EMO[k])); var s = document.createElement('span'); s.textContent = word; b.appendChild(s);
      if (!touchDev) { var kb = document.createElement('kbd'); kb.textContent = k + 1; b.appendChild(kb); }
      b.addEventListener('click', function (e) { e.stopPropagation(); myEmote(k); });
      tray.appendChild(b);
    });
    // one row low on the screen, where it covers the floor and not your own blob: right of the button if there is room,
    // else (a phone held upright) a smaller row over the button itself; only a very narrow screen gets three across above it
    var r = $('#emoB').getBoundingClientRect(), bot = Math.max(4, view.h - r.bottom);
    tray.className = 'row'; tray.style.left = '0px'; tray.style.bottom = '0px'; tray.hidden = false;
    if (r.right + 8 + tray.offsetWidth <= view.w - 8) { tray.style.left = (r.right + 8) + 'px'; tray.style.bottom = bot + 'px'; }
    else {
      tray.className = 'row tight';
      if (tray.offsetWidth <= view.w - 16) { tray.style.left = Math.max(8, Math.min(r.left, view.w - 8 - tray.offsetWidth)) + 'px'; tray.style.bottom = bot + 'px'; }
      else { tray.className = ''; tray.style.left = Math.max(8, r.left) + 'px'; tray.style.bottom = (view.h - r.top + 8) + 'px'; }
    }
    $('#emoB').setAttribute('aria-expanded', 'true');
  }
  function closeEmotes() { var tray = $('#emoTray'); if (tray && !tray.hidden) { tray.hidden = true; $('#emoB').setAttribute('aria-expanded', 'false'); } }
  $('#emoB').addEventListener('click', function (e) { e.stopPropagation(); S.unlock(); S.play('click'); openEmotes(); });
  $('#emoB').addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  $('#emoTray').addEventListener('pointerdown', function (e) { e.stopPropagation(); });
