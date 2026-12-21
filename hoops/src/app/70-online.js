  // ---------- online: a two-seat room over PeerJS. The host's page runs the game; the guest sends its button and draws what the host sends ----------
  function rid(n) { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', o = ''; for (var i = 0; i < n; i++) o += a[Math.floor(Math.random() * a.length)]; return o; }
  var myName = String(store.get('mh_name', '') || '').slice(0, 10);
  var token = store.get('mh_token', null); if (!token) { token = rid(16); store.set('mh_token', token); }
  var PREFIX = 'yejubh-v5-'; // v3: emotes; v4: 44 levels and the new gadgets; v5: the extra switches and 123 courts (2026-12-21). Both pages must be of the same version
  var ICE = [
    { urls: 'stun:stun.miwifi.com:3478' }, { urls: 'stun:stun.qq.com:3478' },
    { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
    { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }
  ];
  function peerOpts() {
    var o = { config: { iceServers: ICE, iceCandidatePoolSize: 4 }, debug: 1 };
    var ph = new URLSearchParams(location.search).get('ph'); // a local PeerServer, for tests
    if (ph) { var hp = ph.split(':'); o.host = hp[0]; o.port = +hp[1] || 9000; o.path = '/'; o.secure = false; o.config = { iceServers: [] }; }
    return o;
  }
  var NET = { on: false, host: false, room: null, conn: null, fast: null, peer: null, snapT: 0, dead: false, n: 0, epoch: 0, lastN: -1, rtt: 0, relay: false, relayG: false,
    seq: 0, old: 0, sentAt: -1e9, ak: 0, died: {} }; // the guest's button: how many things it did, up to where the round before went, when the last one was; the host: the last one it has seen (65-sync.js)
  var LAG = DEBUG ? +(new URLSearchParams(location.search).get('lag') || 0) : 0; // tests: delay everything this page sends (ms)
  NET.send = function (m, via) {
    var c = via || NET.conn; if (!(c && c.open)) return;
    if (LAG) { setTimeout(function () { try { c.send(m); } catch (e) {} }, LAG); return; }
    try { c.send(m); } catch (e) {}
  };
  NET.lat = function () { return Math.min(0.3, (NET.rtt || 80) / 2000); }; // one way, in seconds
  // is the link going through a relay server (slower) instead of straight between the two devices?
  function checkRelay(c, done) {
    var pc = c && c.peerConnection; if (!pc || !pc.getStats) return;
    pc.getStats().then(function (st) {
      var pair = null, loc = {};
      st.forEach(function (r) { if (r.type === 'transport' && r.selectedCandidatePairId) pair = st.get(r.selectedCandidatePairId); });
      if (!pair) st.forEach(function (r) { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r; });
      if (!pair) return;
      st.forEach(function (r) { if (r.id === pair.localCandidateId || r.id === pair.remoteCandidateId) loc[r.candidateType] = 1; });
      done(!!loc.relay);
    }).catch(function () {});
  }
  // the latency label in the match
  setInterval(function () {
    var el = $('#ping'); if (!el) return;
    var on = NET.on && G && G.mode === 'net' && screen === 'play' && NET.rtt > 0;
    el.hidden = !on; if (!on) return;
    var ms = Math.round(NET.rtt), relay = NET.relay || NET.relayG;
    el.textContent = t('ping')(ms) + (relay ? ' · ' + t('relay') : '');
    el.className = 'chip2 sm ping ' + (ms < 90 ? 'ok' : ms < 180 ? 'mid' : 'bad');
    if (NET.conn) checkRelay(NET.conn, function (r) { NET.relay = r; });
  }, 1000);
  function toast(txt, ms) {
    var el = $('#toast'); el.innerHTML = txt; el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, ms || 2600);
  }
  function netNames() { var r = NET.room; return [r.p[0] ? r.p[0].name : '', r.p[1] ? r.p[1].name : '']; }

  // the room screen (before a match and between matches)
  function renderRoom() {
    var r = NET.room; if (!r) return;
    if (screen === 'extras') return; // the host is choosing the extra switches: the room is drawn again when that page closes
    if (screen !== 'room') show('room');
    var rc = $('#roomCode'); if (rc.dataset.c !== r.code) { rc.dataset.c = r.code; rc.innerHTML = r.code.split('').map(function (ch) { return '<i>' + esc(ch) + '</i>'; }).join(''); }
    var seats = $('#seats'); seats.innerHTML = '';
    [0, 1].forEach(function (i) {
      var p = r.p[i], d = document.createElement('div');
      if (!p) { d.className = 'rs empty'; d.innerHTML = '<div class="spin"></div><b>' + t('seatOpen') + '</b><small>' + t('seatWait') + '</small>'; }
      else {
        var C = A.char(p.ch); d.className = 'rs' + (p.on === false ? ' off' : ''); d.style.setProperty('--pc', C.c);
        d.innerHTML = '<div class="av"></div><b>' + esc(p.name) + ((NET.host ? 0 : 1) === i ? ' · ' + t('you') : '') + '</b><small>' + (i ? t('guestTag') : t('hostTag')) + (p.on === false ? ' · ' + t('offline') : '') + '</small>';
        d.querySelector('.av').appendChild(pic(p.ch, 60, 'happy'));
      }
      seats.appendChild(d);
      if (!i) { var v = document.createElement('span'); v.className = 'vs'; v.textContent = 'VS'; seats.appendChild(v); }
    });
    var o = $('#roomOpts'); o.innerHTML = '';
    if (NET.host) {
      o.appendChild(exButton(r.opt.ex || [], function () { openExtras('room'); }));
      o.appendChild(segment(t('cupsTo'), [3, 5, 7], r.opt.target, function (v) { r.opt.target = v; prefs.target = v; }, null, function () { NET.sync(); renderRoom(); }));
      o.appendChild(segment(t('diff'), [0, 1, 2], r.opt.diff, function (v) { r.opt.diff = v; prefs.diff = v; }, t('lv'), function () { NET.sync(); renderRoom(); }));
      o.appendChild(segment(t('setT'), SETS, r.opt.set, function (v) { r.opt.set = v; prefs.set = v; }, t('setN'), function () { NET.sync(); renderRoom(); }));
    } else {
      o.innerHTML = '<span class="olab info">' + esc(t('cupsTo')) + ' ' + r.opt.target + ' · ' + esc(t('diff')) + ' ' + esc(t('lv')[r.opt.diff]) + ' · ' + esc(t('setT')) + ' ' + esc(t('setN')[Math.max(0, SETS.indexOf(r.opt.set))]) + '</span>';
      o.appendChild(exButton((r.opt.ex || []).filter(function (k) { return EX.indexOf(k) >= 0; })));
    }
    var a = $('#roomGo');
    if (NET.host) { a.hidden = false; a.disabled = !(r.p[1] && r.p[1].on !== false); a.textContent = t('start'); }
    else { a.hidden = true; }
    $('#roomWait').hidden = NET.host; $('#roomWait').innerHTML = '<div class="spin"></div>' + t('waitHost');
  }
  NET.sync = function () { if (NET.host) NET.send({ t: 'room', room: NET.room }); };
  function inviteUrl(code) { return location.origin + location.pathname + '#' + code; }
  function invite(share) {
    var code = NET.room && NET.room.code; if (!code) return;
    var txt = t('invite')(code, inviteUrl(code));
    if (share && navigator.share) { navigator.share({ title: t('title'), text: txt, url: inviteUrl(code) }).catch(function () {}); return; }
    var done = function (ok) { toast(ok ? t('copied') : esc(txt), 3200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); else done(false);
  }
  $('#copyB').addEventListener('click', function () { S.play('click'); invite(false); });
  $('#shareB').addEventListener('click', function () { S.play('click'); invite(true); });
  $('#roomBack').addEventListener('click', function () { S.play('click'); NET.leave(); });
  $('#roomGo').addEventListener('click', function () { S.unlock(); S.play('go'); NET.begin(); });

  // ---- host ----
  NET.open = function () {
    NET.on = true; NET.host = true; NET.dead = false;
    var code = rid(4);
    NET.room = { code: code, p: [{ name: myName || t('player'), ch: prefs.c1, on: true }, null], opt: { target: prefs.target, diff: prefs.diff, set: prefs.set, ex: prefs.ex.slice() } };
    show('room'); renderRoom(); $('#roomNote').innerHTML = '<div class="spin"></div>' + t('opening');
    if (window.KeepAlive) { try { KeepAlive.hold(t('title') + ' · ' + code); } catch (e) {} }
    var tries = 0;
    (function openPeer() {
      if (NET.dead) return;
      var pr = NET.peer = new Peer(PREFIX + NET.room.code, peerOpts());
      pr.on('open', function () { $('#roomNote').innerHTML = t('roomHint'); });
      pr.on('connection', function (c) {
        if (c.metadata && c.metadata.fast) { // snapshots go here: a lost packet does not hold up the next ones
          c.on('open', function () { if (NET.fast && NET.fast !== c) { try { NET.fast.close(); } catch (e) {} } NET.fast = c; NET.fastTk = String(c.metadata.tk || ''); });
          c.on('close', function () { if (NET.fast === c) NET.fast = null; }); c.on('error', function () {});
          return;
        }
        c.on('data', function (m) { hostData(c, m); });
        c.on('close', function () { if (c === NET.conn) { NET.conn = null; if (NET.room.p[1]) NET.room.p[1].on = false; toast(t('dropped')); if (screen === 'room') renderRoom(); } });
        c.on('error', function () {});
      });
      pr.on('disconnected', function () { setTimeout(function () { if (!NET.dead && pr.disconnected && !pr.destroyed) { try { pr.reconnect(); } catch (e) {} } }, 1500); });
      pr.on('error', function (err) {
        if (NET.dead) return;
        if (err.type === 'unavailable-id' && ++tries < 6) { try { pr.destroy(); } catch (e) {} NET.room.code = rid(4); renderRoom(); openPeer(); }
        else if (['network', 'server-error', 'socket-error', 'socket-closed'].indexOf(err.type) >= 0) { $('#roomNote').innerHTML = t('netBad'); setTimeout(function () { if (!NET.dead && pr.destroyed) openPeer(); else if (!NET.dead && pr.disconnected) try { pr.reconnect(); } catch (e) {} }, 3000); }
      });
    })();
  };
  function hostData(c, m) {
    if (!m || typeof m !== 'object') return;
    var r = NET.room;
    if (m.t === 'hello') {
      var cur = r.p[1];
      if (cur && cur.on !== false && NET.conn && NET.conn.open && NET.conn !== c && cur.tk !== m.tk) { try { c.send({ t: 'full' }); } catch (e) {} return; }
      var ch = A.char(String(m.ch || '')).id; if (ch === r.p[0].ch) ch = A.CHARS.filter(function (C) { return C.id !== r.p[0].ch; })[0].id;
      var back = cur && cur.tk === m.tk;
      r.p[1] = { name: String(m.name || '').trim().slice(0, 10) || t('player'), ch: ch, on: true, tk: String(m.tk || '').slice(0, 40) };
      if (NET.conn && NET.conn !== c) { try { NET.conn.close(); } catch (e) {} }
      NET.conn = c; NET.ak = 0; c.send({ t: 'welcome' });
      if (!back) { toast(t('joined')(esc(r.p[1].name))); S.play('ready'); }
      NET.sync();
      if (G && G.mode === 'net') { G.names = netNames(); NET.sendStart(G); if (screen === 'sheet' || screen === 'cups') NET.send({ t: screen === 'cups' ? 'cups' : 'over', wins: G.wins, winner: G.winner, stats: G.stats }); }
      else renderRoom();
      return;
    }
    if (c !== NET.conn) return;
    if (m.t === 'ping') { NET.send({ t: 'pong', c: m.c }); if (m.rtt) NET.rtt = +m.rtt; if (m.relay != null) NET.relayG = !!m.relay; }
    else if (hostPlay(m)) return; // the guest's button
    else if (m.t === 'ask') NET.ask(String(m.k), true);
    else if (m.t === 'emo') { if (G && G.mode === 'net' && !G.guest && G.pl[1] && screen === 'play') emote(G, 1, (+m.k) | 0); }
    else if (m.t === 'leave') { NET.conn = null; r.p[1] = null; toast(t('left')); if (G && G.mode === 'net') { G = null; } show('room'); renderRoom(); }
  }
  NET.begin = function () {
    var r = NET.room; if (!NET.host || !r.p[1]) return;
    var o = { c1: r.p[0].ch, c2: r.p[1].ch, target: r.opt.target, diff: r.opt.diff, set: r.opt.set, ex: r.opt.ex };
    G = new Match('net', o); G.names = netNames(); paused = false;
    show('play'); G.start(); resize();
  };
  NET.sendStart = function (M) { NET.epoch++; NET.send(startMsg(M)); };
  // the state of the match, about 30 times a second (65-sync.js), on the channel where a lost message does not hold up the next one
  NET.tick = function (M, dt) {
    NET.snapT -= dt; if (NET.snapT > 0 || !NET.conn) return; NET.snapT = 1 / 30;
    var fc = NET.fast && NET.fast.open && NET.room.p[1] && NET.fastTk === NET.room.p[1].tk ? NET.fast : NET.conn;
    NET.send(packSnap(M), fc);
  };
  // a request to change or replay the level, or to play again (from either side)
  NET.ask = function (k, fromGuest) {
    if (!NET.host) { NET.send({ t: 'ask', k: k }); toast(t('asked')); return; }
    if (k === 'again') { NET.begin(); return; }
    if (!G || G.mode !== 'net' || G.phase === 'done') return;
    paused = false;
    if (k === 'redo') G.round--;
    show('play'); G.start();
    var msg = k === 'redo' ? t('redone') : t('skipped');
    toast(fromGuest ? esc(NET.room.p[1].name) + ' · ' + msg : msg);
    if (!fromGuest) NET.send({ t: 'note', k: k });
  };
  NET.again = function () { NET.ask('again'); };

  // ---- guest ----
  NET.join = function (code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (code.length !== 4) { toast(t('badCode')); return; }
    NET.on = true; NET.host = false; NET.dead = false;
    NET.room = { code: code, p: [null, { name: myName || t('player'), ch: prefs.c1, on: true }], opt: { target: 5, diff: 1, set: 'all', ex: [] } };
    show('room'); renderRoom(); $('#roomNote').innerHTML = '<div class="spin"></div>' + t('connecting')(esc(code));
    var ever = false, lastMsg = Date.now(), fails = 0;
    function connect() {
      if (NET.dead) return;
      if (!NET.peer || NET.peer.destroyed || NET.peer.disconnected) {
        try { NET.peer && NET.peer.destroy(); } catch (e) {}
        var pr = NET.peer = new Peer(peerOpts());
        pr.on('open', dial);
        pr.on('error', function (err) {
          if (NET.dead) return;
          if (err.type === 'peer-unavailable') { $('#roomNote').innerHTML = ever ? t('hostGone') : t('notFound')(esc(code)); setTimeout(connect, ever ? 3000 : 5000); }
          else setTimeout(connect, 2500);
        });
      } else dial();
    }
    function dial() {
      if (NET.dead) return;
      var c = NET.conn = NET.peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      var to = setTimeout(function () { if (c === NET.conn && !c.open) { if (++fails % 2 === 0) { try { NET.peer.destroy(); } catch (e) {} } connect(); } }, 8000);
      c.on('open', function () {
        clearTimeout(to); fails = 0; lastMsg = Date.now(); c.send({ t: 'hello', name: myName, ch: prefs.c1, tk: token });
        try { if (NET.fast) NET.fast.close(); } catch (e) {}
        var f = NET.fast = NET.peer.connect(PREFIX + code, { reliable: false, serialization: 'json', metadata: { fast: 1, tk: token } });
        f.on('data', function (m) { if (f !== NET.fast) return; lastMsg = Date.now(); if (m && m.t === 'f') guestData(m); });
        f.on('error', function () {});
      });
      c.on('data', function (m) { lastMsg = Date.now(); guestData(m); if (m && m.t === 'welcome') { ever = true; $('#roomNote').innerHTML = ''; } });
      c.on('close', function () { if (c === NET.conn && !NET.dead) setTimeout(connect, 1500); });
      c.on('error', function () {});
    }
    var iv = setInterval(function () {
      if (NET.dead) { clearInterval(iv); return; }
      NET.send({ t: 'ping', c: Math.round(performance.now()), rtt: Math.round(NET.rtt), relay: NET.relay ? 1 : 0 });
      if (ever && Date.now() - lastMsg > 10000) { lastMsg = Date.now(); try { NET.peer.destroy(); } catch (e) {} connect(); }
    }, 1000);
    connect();
  };
  function guestData(m) {
    if (!m || typeof m !== 'object' || NET.dead) return;
    if (m.t === 'room') { NET.room = m.room; NET.room.p.forEach(function (p) { if (p) delete p.tk; }); if (!G || G.mode !== 'net' || screen === 'room') renderRoom(); }
    else if (m.t === 'full') { NET.dead = true; toast(t('full'), 4000); setTimeout(toTitle, 800); }
    else if (m.t === 'start') guestStart(m);
    else if (guestPlay(m)) return; // the state, a basket, an effect
    else if (m.t === 'pong') { var smp = performance.now() - (+m.c || 0); if (smp > 0 && smp < 5000) NET.rtt = !NET.rtt ? smp : smp < NET.rtt ? NET.rtt * 0.5 + smp * 0.5 : NET.rtt * 0.85 + smp * 0.15; }
    else if (m.t === 'emo') { if (G && G.guest && screen === 'play') emote(G, 0, (+m.k) | 0); }
    else if (m.t === 'cups') { if (G && G.guest) { G.wins = m.wins; G.winner = m.winner; G.phase = 'done'; showCups(G); } }
    else if (m.t === 'over') { if (G && G.guest) { G.wins = m.wins; G.stats = m.stats || G.stats; clearTimeout(cupsTimer); matchOver(); } }
    else if (m.t === 'note') toast(m.k === 'redo' ? t('redone') : t('skipped'));
    else if (m.t === 'ended') { NET.dead = true; toast(t('ended'), 4000); setTimeout(toTitle, 1200); }
  }
  NET.leave = function () {
    if (NET.host) NET.send({ t: 'ended' }); else NET.send({ t: 'leave' });
    NET.dead = true; NET.on = false;
    setTimeout(function () { try { NET.peer && NET.peer.destroy(); } catch (e) {} NET.peer = null; NET.conn = null; NET.fast = null; }, 400);
    NET.rtt = 0; NET.relay = NET.relayG = false;
    if (window.KeepAlive) { try { KeepAlive.release(); } catch (e) {} }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    toTitle();
  };

  // the online lobby: name, blob, open or join
  function openNet() { show('netset'); $('#nameIn').value = myName; renderNetChars(); }
  function renderNetChars() {
    var list = $('#netChars'); list.innerHTML = '';
    A.CHARS.forEach(function (C) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ch'; b.setAttribute('aria-pressed', C.id === prefs.c1); b.style.setProperty('--pc', C.c); b.setAttribute('aria-label', C[lang]); b.title = C[lang];
      b.appendChild(pic(C.id, 30, 'idle'));
      b.addEventListener('click', function () { saveName(); if (prefs.c2 === C.id) prefs.c2 = prefs.c1; prefs.c1 = C.id; savePrefs(); S.play('click'); renderNetChars(); renderMe(); });
      list.appendChild(b);
    });
    var hero = $('#netHero'); hero.innerHTML = ''; hero.appendChild(pic(prefs.c1, 80, 'happy'));
    $('#netCharName').textContent = A.char(prefs.c1)[lang];
    $('#netset .pcard').style.setProperty('--pc', A.char(prefs.c1).c);
  }
  function saveName() { myName = $('#nameIn').value.trim().slice(0, 10); store.set('mh_name', myName || null); }
  $('#nameIn').addEventListener('change', saveName);
  $('#openB').addEventListener('click', function () { S.unlock(); S.play('click'); saveName(); NET.open(); });
  $('#joinB').addEventListener('click', function () { S.unlock(); S.play('click'); saveName(); NET.join($('#codeIn').value); });
  $('#codeIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('#joinB').click(); } });
