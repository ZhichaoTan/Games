/* DN.Play.start(): one song from the curtain to the last pose. The clock is DN.Audio.time(); nothing here counts pictures.
   Extra rules, cut-ins and lessons hook in through DN.Play.addons, a list of functions G => add-on or null, asked once for every song. An add-on is an object with any of
     ready()  all is loaded, the curtain still closed: heavy work goes here      rules()  chart, referee (G.judge) and bots are new      begin()  the count-in starts      step(dt)  every picture, dt = 0 in the pause
     ev(e, s) after an event of the player, s = its state    botEv(i, e)  of a computer player   other(i, d)  news of a friend
     under(g), over(g)  draw on the notes' canvas, below or above the notes      size(L)  the places are new
     down(id, x, y, t, type), move(id, x, y, t), up(id, t), key(code, t, down)  before the mode gets it; true = taken
     pause(on)   finish(r)  the last note is done   leave(res)  over, tidy up
     close(list, me, X)  the players in order: add-ons may sort them again, give a p.place, and put more into the result through X (win: true / false, …)
   A fault in an add-on is written down and the song goes on. Options of start() for lessons: chart(G, aspect) -> chart, clock() -> seconds, silent: 1 (no song), tail: seconds from the last note to the end. G.sbeat, if set, is the beat the dancers follow (they go on moving while a lesson stops the notes). */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, T = DN.T, h = (...a) => DN.UI.h(...a), C = DN.clamp, safe = f => { try { return f(); } catch (e) { console.error(e); } };
  const TIER = { classic: [1, 3, 6], fall: [12, 35, 80], bubble: [8, 25, 55], star: [10, 30, 70] };
  class Game {
    constructor(o, el) {
      this.o = o; this.el = el; this.song = o.song; this.mode = o.mode; this.lv = o.lv | 0; this.cast = o.cast && o.cast.length ? o.cast : [{ id: '', name: '', me: true }]; this.me = Math.max(0, this.cast.findIndex(c => c.me)); this.stage = o.stage || null; this.online = o.online || null; this.spb = 60 / this.song.bpm; this.end = this.song.beats * this.spb;
      this.show = DN.App && DN.App.show; this.t = -9; this.beat = -9; this.now = 0; this.playing = false; this.frozen = false; this.over = false; this.hold = -1e9; this.fx = new P.Fx(); this.scores = this.cast.map(() => ({ score: 0, combo: 0 })); this.auto = !!o.auto || /[?&]auto=1/.test(location.search); this.touch = P.wantTouch(); this.tick = -99; this.lastHit = -9; this.lastMiss = -9; this.fails = 0; this.stuck = 0; this.idle = 0; this.mark = -99;
      this.mod = Object.assign({}, this.stage && this.stage.mod, o.mods); this.cv = h('canvas.pl-c'); el.append(this.cv); this.g = this.cv.getContext('2d'); this.sf = h('div.pl-safe'); el.append(this.sf); this.hud = new P.Hud(this, el); this.size(); this.inp = new P.Input(this, el);
      this.offs = [DN.on('songend', () => { this.songOver = true; }), DN.on('backkey', () => this.esc()), DN.on('songpause', () => { if (this.online) this.sync(); else this.pause(); })];
      const rs = () => { this.size(); clearTimeout(this.rst); this.rst = setTimeout(() => this.size(), 280); }, vis = () => { if (document.hidden) { if (!this.online) this.pause(); else if (this.live()) safe(() => this.M.clear(this.clock())); } }; addEventListener('resize', rs); addEventListener('orientationchange', rs); document.addEventListener('visibilitychange', vis); this.offs.push(() => { removeEventListener('resize', rs); removeEventListener('orientationchange', rs); document.removeEventListener('visibilitychange', vis); });
      this.hud.pause.addEventListener('click', () => { P.sfx('ui'); this.esc(); }); this.ex = o.ex || {}; this.adds = P.addons.map(f => safe(() => f(this))).filter(Boolean);
    }
    /* every add-on that has it; true if one of them says so */
    call(n, a, b, c, d, e) { let r = false; for (const x of this.adds) if (x[n]) try { if (x[n](a, b, c, d, e) === true) r = true; } catch (q) { console.error(q); } return r; }
    setTouch(on) { this.touch = on; this.size(); }
    makeChart() { const a = this.L.field ? this.L.field.w / this.L.field.h : 1, s = this.stage; if (this.o.chart) return this.o.chart(this, a); return s && s.song && s.id && DN.stageChart ? DN.stageChart(s, a) : DN.Chart.make(this.song, this.mode, this.lv, { seed: this.o.seed, aspect: a, mod: this.mod }); }
    size() {
      const W = this.el.clientWidth || innerWidth, H = this.el.clientHeight || innerHeight, s = this.sf ? getComputedStyle(this.sf) : null, n = v => parseFloat(v) || 0, sf = s ? { t: n(s.paddingTop), r: n(s.paddingRight), b: n(s.paddingBottom), l: n(s.paddingLeft) } : { t: 0, r: 0, b: 0, l: 0 }, dpr = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(3.2e6 / (W * H)))); this.idle = 0;   // a big tablet gets a slightly smaller canvas: it would only make heat
      const L = this.L = P.layout(W, H, sf, this.mode, this.touch, this.mod); this.dpr = dpr; if (this.cv.width !== Math.round(W * dpr) || this.cv.height !== Math.round(H * dpr)) { this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); }
      if (this.mode === 'bubble') { if (this.judge) { const a = L.field.w / L.field.h; if (Math.abs(a - this.aspect) > .06) { this.aspect = a; this.chart = this.makeChart(); this.judge.place(this.chart); this.M.N = this.chart.notes; } } if (this.chart) P.fit(L, this.chart.aspect || this.aspect, this.chart.r); }
      if (A.ready) A.build(L, dpr); this.hud.place(L); if (this.adds) this.call('size', L); if (this.show) { safe(() => this.show.resize && this.show.resize()); safe(() => this.show.insets && this.show.insets(L.ins)); }
    }
    rules() { this.fx = new P.Fx(); this.aspect = this.L.field ? this.L.field.w / this.L.field.h : 1; this.chart = this.makeChart(); this.judge = new DN.Judge(this.chart, { onEvent: e => this.ev(e), assist: this.o.assist }); this.M = new P[{ classic: 'Classic', fall: 'Fall', bubble: 'Bubble', star: 'Star' }[this.mode]](this);
      this.bots = this.cast.map((c, i) => { if (!c.bot || !DN.Bot) return null; const b = new DN.Bot(this.chart, typeof c.bot === 'object' ? c.bot.skill : +c.bot || 1, (this.o.seed || '') + ':' + i + ':' + (this.o.rseed || Date.now() % 1e5)); b.onEvent = e => this.botEv(i, e); return b; }); this.scores.forEach(s => { s.score = s.combo = 0; }); this.hud.sc = 0; this.hud.fever(false); this.size(); this.call('rules'); }
    async load(cur) {
      const F = DN.Files, base = F ? F.part() : 0, jobs = []; let done = 0; const add = p => jobs.push(Promise.resolve(p).then(v => { done++; return v; })); this.perf = []; this.dan = [];
      const tm = setInterval(() => { const p = F ? C((F.part() - base) / Math.max(.001, 1 - base), 0, 1) : 1; cur.part(C((done + p * .9) / (jobs.length + .9), 0, 1)); }, 90);
      try {
        add(A.fonts()); if (DN.Audio && !this.o.silent) add(DN.Audio.load(this.song.id)); if (this.show && this.show.scene) add(DN.App.scene ? DN.App.scene(this.o.scene || this.song.scene) : this.show.scene(this.o.scene || this.song.scene)); if (DN.Performer && DN.Performer.load) add(DN.Performer.load());
        const ch = DN.Choreo ? DN.Choreo.make(this.song, this.o.seed || this.song.id) : null; if (DN.Dancer) this.cast.forEach((c, i) => add(DN.Dancer.load(c.id, c.look && c.look.fit).then(a => { if (!this.dan[i]) this.dan[i] = new DN.Dancer(a, c.look); }))); await Promise.all(jobs);
        const me = this.cast.findIndex(c => c.me), left = i => { const k = i === me ? 0 : i > me ? i : i + 1; return k === 1 || k === 3 && this.cast.length > 4; };   // see FORM in gfx/60-show.js
        if (ch && DN.Performer) this.cast.forEach((c, i) => { this.perf[i] = new DN.Performer(left(i) ? DN.Choreo.side(ch) : ch, { style: c.id, fit: c.look && c.look.fit, seed: i + ':' + c.id }); });
        if (this.show && this.show.cast && this.dan.length) { this.cl = this.cast.map((c, i) => ({ dancer: this.dan[i], performer: this.perf[i], name: c.name, me: !!c.me, id: c.id })); if (DN.App) DN.App.castL = this.cl; await this.show.cast(this.cl); if (this.song.col && this.show.colors) this.show.colors(this.song.col[0], this.song.col[1]); this.show.shot && this.show.shot('play'); }
      } finally { clearInterval(tm); }
    }
    modeAll(m) { for (const p of this.perf || []) if (p && p.mode) safe(() => p.mode(m)); }
    /* from the count-in */
    begin() {
      this.cast.forEach((c, i) => this.vfx('fever', i, { on: false })); this.hud.el.classList.remove('fin'); this.rules(); this.over = this.songOver = false; this.fxEnd = 0; this.hold = -1e9; this.tick = -99; this.frozen = false; this.modeAll('ready'); this.danced = false; if (this.show && this.show.shot) safe(() => this.show.shot('play'));
      /* online: online.lead() = seconds from now to the common beat 0 (below 0: it has gone by already) */
      let lead = Math.max(5, Math.ceil(2.5 / this.spb)) * this.spb; if (this.online && this.online.lead) { const v = safe(() => this.online.lead()); if (isFinite(v)) lead = v; } this.lead = lead; this.t = -lead; this.beat = this.t / this.spb; if (DN.Audio && !this.o.silent) DN.Audio.start(this.song.id, { from: Math.max(0, -lead), lead: Math.max(0, lead) }); this.playing = true; this.hud.shut();
      this.hud.hint(P.opt('keys') || this.lv === 0 ? T((this.touch ? 'pl_t' : 'pl_k') + this.mode + (this.L.pad && !this.L.side ? 'L' : '')) : ''); if (this.online && this.online.onstart) safe(() => this.online.onstart()); this.call('begin');
    }
    /* online the song never waits: after a break in the sound it goes on at the place where the others are */
    sync() { const o = this.online; if (!o || !o.lead || this.over || !DN.Audio) return; const v = safe(() => o.lead()); if (isFinite(v)) DN.Audio.start(this.song.id, { from: Math.max(0, -v), lead: Math.max(0, v) }); }
    clock() { return this.o.clock ? this.o.clock() : DN.Audio ? DN.Audio.time() : this.t; }
    live() { return this.playing && !this.frozen && !this.over && !!this.M; }
    /* what the hands do, on its way to the referee */
    press(k, t) { if (t > this.hold - .18) { this.judge.press(k, t); } } release(k, t) { this.judge.release(k, t); }
    jdown(id, x, y, t) { if (t > this.hold - .18) this.judge.down(id, x, y, t); } jmove(id, x, y, t) { this.judge.move(id, x, y, t); } jup(id, t) { this.judge.up(id, t); }
    ev(e) {
      const s = this.judge.state; this.M.ev(e); DN.emit('playev', e); if (this.online && this.online.ev) safe(() => this.online.ev(e, s));
      if (e.type === 'judge') {
        const j = e.j, px = e.px, d = j === 'perfect' || j === 'miss' ? 0 : Math.sign(e.delta), w = this.mode === 'classic' || this.mode === 'fall'; if (w) this.fx.word(j, this.mode === 'classic' ? px : 0, d); const m = this.fx.setCombo(e.combo); P.sfx(j, { vol: this.mode === 'classic' ? .9 : j === 'miss' || j === 'bad' ? .45 : j === 'perfect' ? .26 : .3 }); P.vib(m ? 'big' : j);
        if (m) { P.sfx('combo'); this.vfx('combo', this.me, { n: m, combo: m }); } if (j === 'miss' || j === 'bad') this.hud.hurt(); this.dance(this.me, e, s); this.vfx(j, this.me, { px, combo: e.combo, fin: !!e.fin });
      } else if (e.type === 'fever') { this.hud.fever(e.on); if (e.on) { this.fx.show('fever', 1.25); P.sfx('fever'); P.vib('big'); } this.vfx('fever', this.me, { on: e.on }); }
      else if (e.type === 'end') this.finish(); this.call('ev', e, s);
    }
    vfx(n, i, d) { if (this.show && this.show.fx) safe(() => this.show.fx(n, i, d)); }
    /* a judgement moves the dancer; in the quick modes at most once a beat */
    dance(i, e, s) { const p = this.perf && this.perf[i]; if (!p) return; const q = TIER[this.mode], c = this.mode === 'classic' ? e.px : e.combo, st = this.scores[i], b = this.sbeat === undefined ? this.beat : this.sbeat; p.tier = s.fever ? 3 : c >= q[2] ? 3 : c >= q[1] ? 2 : c >= q[0] ? 1 : 0; if (this.mode !== 'classic') { if (e.j === 'miss' ? b - (st.lm === undefined ? -9 : st.lm) < 4 : b - (st.lh === undefined ? -9 : st.lh) < .9) return; if (e.j === 'miss') st.lm = b; else st.lh = b; } if (p.hit) safe(() => p.hit(e.j, b, e.px)); }
    botEv(i, e) { if (e.type === 'judge') { const s = this.bots[i].state, sc = this.scores[i], b = this.beat; sc.score = s.score; sc.combo = s.combo; if (this.mode === 'classic' || (e.j === 'miss' && b - (sc.fm || -9) > 4) || b - (sc.fb || -9) > 2) { if (e.j === 'miss') sc.fm = b; sc.fb = b; this.vfx(e.j, i, { px: e.px, combo: e.combo, bot: true }); } this.dance(i, e, s); } else if (e.type === 'fever') this.vfx('fever', i, { on: e.on, bot: true }); this.call('botEv', i, e); }
    other(i, d) { const s = this.scores[i]; if (!s || i === this.me) return; if (d.score !== undefined) s.score = d.score; if (d.combo !== undefined) s.combo = d.combo; if (d.result) s.result = d.result; if (d.gone) { s.gone = true; this.hud.rows[i].el.classList.add('gone'); } if (d.j) { this.vfx(d.j, i, { px: d.px || 0, combo: s.combo, bot: true }); this.dance(i, { j: d.j, px: d.px || 0, combo: s.combo }, { fever: !!d.fever }); } this.call('other', i, d); }
    /* ---- pause ---- */
    esc() { if (this.over || !this.playing) return; if (!this.hud.menu.hidden) return this.online ? this.hud.shut() : this.resume(); if (this.online) { this.M.clear(this.clock()); return this.hud.open(T('pl_online'), [['play', T('pl_back'), 'hot', () => this.hud.shut()], ['x', T('pl_leave'), '', () => this.leave({ quit: true })]]); } this.pause(); }
    pause() { if (this.frozen || !this.playing || this.over) return; this.frozen = true; const t = this.clock(); this.hold = Math.max(this.hold, t); if (DN.Audio && !this.o.silent) safe(() => DN.Audio.pause()); this.t = t; const J = this.judge; if (J.live && J.fing) { if (this.mode === 'star') { J.fing.length = 0; for (const k of J.live) J.fing.push({ id: 'z' + k.i, x: -9, auto: k.i }); } else for (const f of J.fing) if (J.live.length) f.auto = J.live[0].i; } if (this.M.ptr) this.M.ptr.clear(); if (this.M.on) this.M.on.fill(0); if (this.M.kd) this.M.kd.clear(); this.inp.keys.clear();
      this.hud.open(T('pl_paused'), [['play', T('pl_cont'), 'hot', () => this.resume()], ['again', T('pl_again'), '', () => this.again()], ['x', T('pl_quit'), '', () => this.leave({ quit: true })]]); DN.emit('playpause', true); this.call('pause', true); }
    resume() { if (!this.frozen) return; this.hud.shut(); const lead = Math.max(3, Math.ceil(1.6 / this.spb)) * this.spb; this.count0 = this.hold; if (DN.Audio && !this.o.silent) safe(() => { DN.Audio.unlock && DN.Audio.unlock(); DN.Audio.resume(lead); }); this.frozen = false; this.tick = -99; DN.emit('playpause', false); this.call('pause', false); }
    again() { if (DN.Audio) safe(() => DN.Audio.stop(.05)); this.begin(); }
    /* ---- the end ---- */
    finish() { if (this.fxEnd) return; this.fxEnd = this.now; const r = this.judge.result(); this.fx.show(r.all ? 'all' : r.full ? 'full' : 'end', 2.6); P.sfx('finish'); P.vib('big'); this.vfx('finish', this.me, { full: r.full, all: r.all }); this.fx.setCombo(0); if (this.show && this.show.shot) safe(() => this.show.shot('finish')); const L = this.L; for (let i = 0; i < 4; i++) this.fx.burst(L.W * (.2 + .2 * i), L.H * .4, 16, 520, [0, 1, 5, 6, 7, 8], 1.2, 260); this.hud.el.classList.add('fin'); this.call('finish', r); }
    leave(res) { if (this.gone) return; this.gone = true; this.over = true; this.playing = false; if (DN.Audio) safe(() => DN.Audio.stop(res.quit ? .15 : .9)); cancelAnimationFrame(this.raf); this.call('leave', res); this.inp.off(); for (const f of this.offs) f(); this.el.classList.add('bye'); const el = this.el; setTimeout(() => el.remove(), res.quit ? 0 : 260); P.now = null; this.done(res); }
    close() { if (this.over) return; this.over = true; const me = this.judge.result(), list = this.cast.map((c, i) => { const b = this.bots[i]; let r = i === this.me ? me : null; if (b) { b.update(this.end + 9); r = b.result(); } const s = this.scores[i]; r = r || s.result || { score: s.score }; return Object.assign({ i, id: c.id, name: c.name, me: i === this.me, av: c.av, gone: !!s.gone }, { score: Math.round(r.score || 0), acc: r.acc, grade: r.grade, best: r.best, full: !!r.full, all: !!r.all, counts: r.counts }); }).sort((a, b) => b.score - a.score || (b.me ? 1 : 0) - (a.me ? 1 : 0)); const X = {}; this.call('close', list, me, X); let rk = 0; list.forEach((p, i) => { p.rank = p.place || (i && list[i - 1].score === p.score ? rk : rk = i + 1); }); const mine = list.find(p => p.me); this.leave(Object.assign({}, me, { rank: mine.rank, players: list, win: list.length > 1 && mine.rank === 1, song: this.song.id, mode: this.mode, lv: this.lv, seed: this.o.seed }, X)); }
    /* ---- every picture ---- */
    frame(dt) {
      if (this.gone) return; const S = A.S, L = this.L; if (!this.frozen) { this.now += dt; this.idle = 0; } else if (++this.idle > 8) return;   // in the pause the picture stands: nothing to draw (G.idle = 0 asks for a new one)
      const fdt = this.frozen ? 0 : dt;
      if (this.playing && !this.frozen) { const t0 = this.t; this.t = this.clock(); this.beat = this.t / this.spb; const t = this.t;
        /* the clock stands although the song should run (a call, another app took the sound away): a clean stop instead of a dead picture */
        if (t !== t0 || this.songOver || this.o.clock) this.stuck = 0; else if ((this.stuck += dt) > 2.5) { this.stuck = 0; if (this.online) this.sync(); else { this.pause(); return; } }
        if (t >= this.hold) { if (this.auto) this.M.auto(t); this.judge.update(t); for (const b of this.bots) if (b) b.update(t); }
        if (!this.danced && this.beat >= -.05) { this.danced = true; this.modeAll('dance'); } this.counting(); if (this.fx.count < 0 && this.beat > 1 && this.hud.tip.classList.contains('on') && (this.beat > 14 || this.judge.state.judged || (this.mode === 'classic' && this.judge.state.round >= 0) || (this.mode !== 'classic' && this.M.N[0].at - t < this.spb * 1.5))) this.hud.hint('');
        if (this.fxEnd && this.now - this.fxEnd > (this.o.tail || (this.songOver || t > this.end + .4 ? 2.7 : 4.2))) { this.close(); return; } if (!this.fxEnd && (this.songOver || t > this.end + 1.5)) { this.judge.update(this.end + 5); this.finish(); }
      }
      if (this.show && this.show.frame) { const st = this._st || (this._st = {}); st.t = this.t; st.beat = this.sbeat === undefined ? this.beat : this.sbeat; st.song = this.song; st.playing = this.playing && !this.frozen; st.level = DN.Audio && DN.Audio.level ? DN.Audio.level() : null; st.gap = P.opt('eco') ? 1 / 30 : 0; if (!this.noShow) this.show.frame(fdt, st); }
      this.fx.step(fdt); this.M.step(fdt); this.hud.step(fdt); this.call('step', fdt); if (!S) return; const g = this.g, d = this.dpr; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, L.W, L.H); this.fx.under(g); this.call('under', g); if (!this.fxEnd || this.now - this.fxEnd < .3) this.M.draw(g); this.fx.over(g, L, d, this.judge.state.fever); this.call('over', g);
    }
    /* 3, 2, 1 on the beat, at the start and after a pause */
    counting() {
      const b = (this.t - (this.hold > -1e8 ? this.hold : 0)) / this.spb, fx = this.fx; if (b > -1e-5 || b < -90) { fx.count = -1; return; } const n = Math.floor(-b - 1e-6), first = this.hold < -1e8, k = first ? n > 3 ? 4 : n : n + 1; fx.count = first ? k : Math.min(3, k); fx.cb = first && n > 3 ? Math.min(.5, (-this.lead / this.spb - b) * -1) : 1 - (-b - n); if (!first && n > 2) { fx.count = -1; return; }
      if (n !== this.tick) { this.tick = n; if (first ? n < 4 : true) P.sfx(first && n === 0 ? 'go' : 'count', { vol: .8 }); }
    }
    loop(now) { if (this.gone) return; if (!this.manual && P.opt('eco') && now - this.ln < 12.5) { this.raf = requestAnimationFrame(n => this.loop(n)); return; } /* saving power: a screen with 120 pictures a second gets 60 */ const dt = Math.min(.1, Math.max(0, (now - (this.ln || now)) / 1000)); this.ln = now; if (!this.manual) this.raf = requestAnimationFrame(n => this.loop(n)); else return; try { this.frame(dt); this.fails = 0; } catch (e) { console.error(e); if (++this.fails > 90) this.leave({ quit: true, error: String(e) }); } }
  }
  P.addons = P.addons || []; P.Game = Game; P.wantTouch = () => !!(navigator.maxTouchPoints > 0 && window.matchMedia && matchMedia('(pointer: coarse)').matches);
  P.other = (i, d) => { if (P.now) P.now.other(i, d); };
  P.pause = () => { if (P.now) P.now.pause(); };
  P.start = async o => {
    if (P.now) P.now.leave({ quit: true }); const host = document.getElementById('play') || document.body, el = h('div.playr.m-' + o.mode, { style: { '--c1': o.song.col ? o.song.col[0] : '', '--c2': o.song.col ? o.song.col[1] : '' } }); host.append(el); const G = P.now = new Game(o, el), cur = P.curtain(el, o.song, o.mode, o.lv | 0, o), over = new Promise(ok => { G.done = ok; }), t0 = performance.now(); G.manual = !!o.manual;
    for (;;) { try { await G.load(cur); break; } catch (e) { console.error(e); if (G.gone) return over; if (!await cur.fail()) { G.leave({ quit: true, error: String(e) }); return over; } } }
    if (G.gone) return over; if (cur.full) cur.full(); A.build(G.L, G.dpr); G.call('ready'); if (!o.manual) /* cur.min: how long the curtain is to be read, cur.go: a promise that ends it earlier (a tap) */ await Promise.race([new Promise(r => setTimeout(r, Math.max(0, (cur.min || 900) - (performance.now() - t0)))), cur.go || new Promise(() => {})]); if (o.online && o.online.ready) await o.online.ready(); if (G.gone) return over; A.build(G.L, G.dpr); G.begin(); try { G.frame(0); } catch (e) { console.error(e); } cur.off(); if (!o.manual) G.raf = requestAnimationFrame(n => G.loop(n)); DN.emit('playstart', G); return over;
  };
})();
