/* After the line: what was won. Also the short menu while a race is held. */
(function () {
  'use strict';
  const { clamp } = TT, T = TT.T, St = TT.Store, UI = TT.UI, G = TT.G, h = TT.h, I = TT.icon, wait = TT.wait;
  /* a number that counts up */
  const count = (el, to, ms, gone) => { const t0 = performance.now(), f = () => { if (gone()) return; const k = clamp((performance.now() - t0) / ms, 0, 1), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = v; if (k < 1) requestAnimationFrame(f); }; f(); };
  /* the bib with the place, pinned on */
  TT.bib = (n, sub, cls) => h('div.card.bibc' + (cls ? '.' + cls : ''), h('i.pin'), h('i.pin'), h('i.pin'), h('i.pin'), h('b', String(n)), sub ? h('small', sub) : null);
  TT.showResults = (sc, o) => {
    let dead = 0; const gone = () => dead, race = o.mode === 'race', end = o.mode === 'endless', me = sc.me, nx = race && !sc.net ? TT.nextTrack(sc.id) : null, good = race && o.place <= 3, S = TT.Snd;
    const title = race ? (o.place === 1 ? T('win') : good ? T('podium') : T('tryagain')) : end ? T('far') : o.record ? T('newbest') : T('trial');
    const line = L => L.map((r, i) => h('li' + (r === me ? '.me' : '') + (sc.net && r.seat >= 0 && r !== me ? '.pal' : ''), { style: { '--i': String(i) } }, h('em', String(i + 1)), UI.face(r.kind, r.coat), h('span', r.name), sc.net && r.seat >= 0 ? h('u', '+' + TT.Net.points[i]) : null, h('time', r.finish ? T.time(r.finish) : '≈ ' + T.time(r.est)))), rows = race ? h('ol.places', line(o.list)) : null;
    const big = race ? h('div.bigp', { 'data-p': String(o.place) }, o.medal ? TT.rosette(o.medal, String(o.place), 'pop') : h('div.nop', h('b', String(o.place)))) : end ? h('div.dist2', h('b', '0'), h('span', ' m')) : h('div.dist2', h('b', T.time(o.time)));
    const facts = h('div.facts'); const fact = (k, v, c) => facts.append(h('span' + (c ? '.' + c : ''), h('small', k), h('b', v)));
    if (race) { fact(T('time'), o.time ? T.time(o.time) : '–', o.record ? 'new' : ''); if (o.old && !o.record) fact(T('best'), T.time(o.old)); } else if (end) { if (o.old) fact(T('record'), Math.max(o.old, o.dist) + ' m', o.record ? 'new' : ''); } else { if (o.ghost) fact(T('best'), T.time(Math.min(o.ghost, o.time)), o.record ? 'new' : ''); if (o.ghost) fact(T('ghost'), (o.time < o.ghost ? '−' : '+') + Math.abs(o.time - o.ghost).toFixed(2) + (T.zh() ? ' 秒' : ' s'), o.time < o.ghost ? 'new' : ''); }
    const sn = h('b', '0'), snk = h('div.gain', UI.ico('snack_' + me.kind), h('span', '+'), sn);
    const net = sc.net, N = TT.Net, nxt = net && N.host ? h('small') : null; let wait2 = null; const go = net ? N.host ? wait2 = h('button.btn.go', { disabled: true, tap: () => { out(); N.start(); } }, h('b', T('next')), nxt) : h('div.waith', h('i.spin'), h('b', T('hostStarts'))) : nx && good ? h('button.btn.go', { tap: () => { out(); TT.play({ mode: 'race', id: nx, level: sc.level }); } }, h('b', T('next')), h('small', T(TT.track(nx).world) + ' · ' + T.of(TT.track(nx)))) : null, again = net ? h('button.btn.pale', { disabled: !!N.host, tap: () => { out(); TT.toRoom(); } }, h('b', T('toRoom'))) : h('button.btn' + (go ? '.pale' : '.go'), { tap: () => { out(); TT.restart(sc); } }, h('b', T('again'))), home = h('button.btn.pale', { tap: () => { out(); TT.toLobby(); } }, h('b', T('home')));
    /* with friends: the next race can start once everybody is through */
    const free = () => { if (!net || !N.host || dead) return; const t = N.room && TT.track(N.room.track); if (net.ended) { wait2.disabled = again.disabled = false; nxt.textContent = T(t.world) + ' · ' + T.of(t); } else nxt.textContent = T('waitRun'); }; if (net) { N.onend = free; free(); }
    const el = h('div#res', { class: (race ? 'race' : end ? 'endl' : 'time') + (good ? ' good' : '') }, h('div.card.rcard', h('i.pin'), h('i.pin'), h('i.pin'), h('i.pin'), h('div.rtop', big, h('div.rt', h('h2', title), h('p', (sc.def ? T(sc.world) + ' · ' + T.of(sc.def) : T(sc.world)) + (race ? ' · ' + T('lv' + sc.level) : '')), facts)), rows, h('div.rbot', snk, o.bonus ? h('small.bon', race ? T('place' + o.place) + ' +' + o.bonus : '+' + o.bonus) : null)), h('div.rbtn', go, h('div.two', again, home)));
    UI.$('#ui').append(el); requestAnimationFrame(() => el.classList.add('on')); let once = 0; const out = () => { if (once) return; once = 1; };
    (async () => {
      await wait(360); if (dead) return; if (o.medal) { TT.snd('rosette'); TT.buzz([20, 40, 60]); } await wait(420); if (dead) return; if (o.snacks + o.bonus) { count(sn, o.snacks + o.bonus, 900, gone); for (let i = 0; i < 7; i++) setTimeout(() => { if (!dead) TT.snd('count', { v: .25, p: i }); }, i * 120); } if (end) { count(el.querySelector('.dist2 b'), o.dist, 1200, gone); }
      if (o.record) { await wait(700); if (dead) return; TT.snd('record'); el.querySelector('.rcard').append(h('div.stamp', T('newbest'))); }
      for (const k of o.friends) { await wait(900); if (dead) return; await friend(k, gone); } if (o.cup) { await wait(700); if (dead) return; cup(o.cup, sc.level); }
    })();
    return { el, card: el.querySelector('.rcard'), update(L) { if (rows && !dead) rows.replaceChildren(...line(L)); }, remove() { if (N) N.onend = null; dead = 1; el.classList.remove('on'); setTimeout(() => el.remove(), 260); } };
  };
  /* a new animal has come along */
  const friend = (k, gone) => new Promise(ok => { TT.snd('unlock'); const A = TT.ANIMALS[k], el = UI.sheet({ cls: 'newf', shut: false, title: T('unlocked'), body: [h('div.nf', UI.face(k, 'a', 'xl')), h('h3', T.nick(k), h('small', T.of(A))), h('p', T('perk_' + A.perk)), h('div.two', h('button.btn.go', { tap: () => { St.s.animal = k; St.save(); UI.shut(el); ok(); } }, h('b', T('takeIt'))), h('button.btn.pale', { tap: () => { UI.shut(el); ok(); } }, h('b', T('later'))))] }); if (TT.Snd) TT.Snd.voice(k, 'hello', {}); });
  const cup = (w, lv) => { TT.snd('place1'); const el = UI.sheet({ cls: 'newf', shut: false, title: T('cupWon', T.of(TT.CUPS.find(c => c.id === w))), body: [h('div.nf', TT.rosette(St.cup(w, lv), '', 'xxl')), h('p', T('lv' + lv)), h('button.btn.go', { tap: () => UI.shut(el) }, h('b', T('ok')))] }); };
  TT.pauseSheet = (sc, f) => UI.sheet({ cls: 'pau', shut: false, title: T('paused'), body: [h('button.btn.go', { tap: f.resume }, h('b', T('resume'))), sc.net ? null : h('button.btn.pale', { tap: f.again }, h('b', T('restart'))), h('button.btn.pale', { tap: f.quit }, h('b', T('quit'))), TT.quickOpts()] });
})();
