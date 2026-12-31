/* What stands over the song: score and fever gauge (drawn on the notes' canvas), progress, rank list with faces, names over the dancers, goals of a stage, the pause panel, the curtain while a song loads.
   Upright the rank list is a strip along the top edge, sideways a column under the score. G.L.hud tells other parts where things are: { sc, list, goals: { x, y, w, h } or null, y (first free place below all of it) }.
   G.hud.rows[i].el is the entry of player i in the list (classes: me top hot gone). */
(function () {
  'use strict';
  const P = DN.Play, T = DN.T, A = P.Art, C = DN.clamp, h = (...a) => DN.UI.h(...a), fmt = n => { let s = String(Math.max(0, Math.round(n))), o = ''; while (s.length > 3) { o = ',' + s.slice(-3) + o; s = s.slice(0, -3); } return s + o; };
  P.fmt = fmt;
  DN.words({
    zh: { pd_tap: '点一下就开始', pd_goals: '本关目标', pd_ex: '花样', pd_music: '音乐', pd_sfx: '音效', pd_speed: '流速', pd_slow: '慢一点', pd_quick: '快一点', pd_size: '按键', pd_sizes: ['小', '标准', '大'], pd_cam: '镜头', pd_cams: ['平稳', '动感'], pd_double: '得分翻倍', pd_last: '最后一段', pd_pass: '超过 {0}', pd_passed: '{0} 超过了你', pd_risk: '目标快丢了', pd_done: '目标达成', pd_heat: '气氛' },
    en: { pd_tap: 'Tap to start', pd_goals: 'Goals', pd_ex: 'Extras', pd_music: 'Music', pd_sfx: 'Effects', pd_speed: 'Speed', pd_slow: 'Slower', pd_quick: 'Faster', pd_size: 'Keys', pd_sizes: ['S', 'M', 'L'], pd_cam: 'Camera', pd_cams: ['Calm', 'Lively'], pd_double: 'Double points', pd_last: 'Last part', pd_pass: 'Passed {0}', pd_passed: '{0} is ahead', pd_risk: 'Goal at risk', pd_done: 'Goal reached', pd_heat: 'Heat' }
  });
  /* pictures of a dancer: 'card' whole figure, 'face' head; an outfit that has its own comes first */
  P.pic = (id, fit, kind) => { const V = DN.Files && DN.Files.ver || {}, any = Object.keys(V).length > 0, L = [fit && `dancer-${id}-${fit}-${kind}.webp`, `dancer-${id}-${kind}.webp`, `ui-face-${id}.webp`].filter(Boolean); if (!id || !DN.Files) return ''; const n = any ? L.find(x => V[x]) : `dancer-${id}-${kind}.webp`; return n ? DN.Files.url(n) : ''; };
  /* how a goal stands: { a: text, st: '' open | on (all right so far) | warn | ok (reached) | no (out of reach) }. s = state of the referee, c = { ac, gain, fins, lead, late } */
  P.goalState = (q, s, c) => {
    const v = q.v, left = Math.max(0, s.total - s.judged), half = s.judged > s.total * .4, num = (x, can) => ({ a: Math.min(x, v) + '/' + v, st: x >= v ? 'ok' : can < v ? 'no' : half && can < v * 1.15 ? 'warn' : '' });
    switch (q.k) {
      case 'combo': return num(s.best, s.combo + left); case 'px': return num(s.bestPx, s.px + left); case 'perfect': return num(s.counts.perfect, s.counts.perfect + left);
      case 'fever': { const can = left * c.gain + (s.fever ? 0 : s.heat), f = k => s.fevers + Math.floor(can * k + .002); return { a: Math.min(s.fevers, v) + '/' + v, st: s.fevers >= v ? 'ok' : f(1) < v ? 'no' : half && f(.8) < v ? 'warn' : '' }; }
      case 'fin': { const can = s.finPerfect + Math.max(0, c.fins - s.fins); return { a: Math.min(s.finPerfect, v) + '/' + v, st: s.finPerfect >= v ? 'ok' : can < v ? 'no' : can === v && s.fins > s.finPerfect ? 'warn' : '' }; }
      case 'miss': case 'wrong': { const x = q.k === 'miss' ? s.counts.miss : s.wrong; return { a: v ? Math.min(x, v + 1) + '/' + v : '', st: x > v ? 'no' : v && x >= v - (q.k === 'wrong' ? 1 : 0) ? 'warn' : 'on' }; }
      case 'beat': return { a: '', st: c.lead ? 'on' : c.late ? 'warn' : '' };
      case 'grade': { if (!s.judged) return { a: '', st: '' }; const G = DN.GRADES, clean = !s.counts.miss && !s.counts.bad, a = DN.grade(s.acc, clean), best = DN.grade((c.ac + left) / s.total, clean); return { a, st: G.indexOf(best) > G.indexOf(v) ? 'no' : G.indexOf(a) <= G.indexOf(v) ? 'on' : c.late ? 'warn' : '' }; }
      case 'clear': return { a: '', st: 'on' };
    } return { a: '', st: '' };
  };
  /* two things to choose for the falling and the star mode, in the pause panel and in the settings: how fast the notes come, how big the keys are. f is called after a change */
  P.setSpeed = f => { const St = DN.Store, o = St.s.opts, n = h('b.n', ''), show = () => { n.textContent = '×' + (o.speed || 1).toFixed(2).replace(/0$/, ''); }, by = d => { o.speed = C(Math.round(((o.speed || 1) + d) * 4) / 4, .5, 3); St.save(); show(); if (f) f(); }; show(); return h('div.k-stp', { role: 'group', 'aria-label': T('pd_speed') }, DN.UI.ib('minus', T('pd_slow'), () => by(-.25)), n, DN.UI.ib('plus', T('pd_quick'), () => by(.25))); };
  P.setSize = f => { const St = DN.Store, o = St.s.opts; return DN.UI.seg(T('pd_sizes').map((t, i) => [i, t]), P.opt('size'), v => { o.size = v; St.save(); if (f) f(); }, T('pd_size')); };
  const CROWN = '<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 3.500l5 4L12 1l5 6.500 5-4-2.200 11.500H4.200z" fill="#ffe14a" stroke="#0c0a1e" stroke-width="2" stroke-linejoin="round"/></svg>';
  P.Hud = class {
    constructor(G, el) {
      this.G = G; this.el = el; this.sc = 0; this.last = 9; this.pr = -1; const k = G.cast.length;
      this.tg = 0; this.pt = 9; this.pn = 0; this.amp = 1; this.hh = 0; this.hp = 9; this.ft = 9; this.fo = 9; this.fv = false; this.now = 0; this.dig = new Int8Array(10); this.last3 = '';
      el.prepend(this.tags = h('div.pl-tags')); el.append(this.fev = h('div.pl-fev', h('i'), h('i')), this.vig = h('div.pl-vig'), h('div.pl-prog', this.marks(), this.bar = h('i')), this.goals = h('div.pl-goals'),
        this.rank = h('ol.pl-rank'), this.pause = h('button.pl-pause', { 'aria-label': T('pl_pause'), html: DN.UI.icon.pause || '' }), this.tip = h('div.pl-tip', h('span', '')), this.menu = h('div.pl-menu', { hidden: true }));
      this.rows = G.cast.map((c, i) => { const u = P.pic(c.id, c.look && c.look.fit, 'face'), r = { i, y: -1, v: -1, el: h('li' + (c.me ? '.me' : ''), h('b.n', ''), h('i.fc', u && h('img', { src: u, alt: '', draggable: 'false' })), h('span', c.name || ''), h('em.n', '0')) }; r.no = r.el.children[0]; r.fc = r.el.children[1]; r.em = r.el.children[3]; if (k > 1) this.rank.append(r.el); return r; });
      this.tag = G.cast.map(c => { const t = h('span' + (c.me ? '.me' : ''), c.name || ''); if (k > 1) this.tags.append(t); t._x = t._y = t._o = -1; return t; });
      const g = G.stage && G.stage.goals; this.gl = []; if (g) for (const q of g) { const e = h('span', h('i', { html: DN.UI.icon.star }), h('b', DN.goalText ? DN.goalText(G.stage, q) : ''), h('em.n', '')); this.goals.append(e); this.gl.push({ q, e, st: '', a: '' }); }
      this.order = this.rows.slice(); this.sort(true); this.menu.addEventListener('keydown', e => this.keys(e));
    }
    /* the choruses are marked on the line of the song */
    marks() { const s = this.G.song, B = s.beats || 1; return (s.secs || []).filter(q => q.kind === 'chorus').map(q => h('u', { style: { left: q.at / B * 100 + '%', width: q.n / B * 100 + '%' } })); }
    place(L) {
      const c = this.el.classList, G = this.G, big = L.big, up = L.up, low = L.H < 420, sf = L.sf, n = this.rows.length; c.toggle('up', up); c.toggle('big', big); c.toggle('tch', !!L.touch); c.toggle('low', low);
      this.tip.style.top = Math.round(L.mode === 'classic' ? L.row.y : L.mode === 'fall' ? (L.line + L.top) / 2 : L.mode === 'star' ? L.top + (L.line - L.top) * .5 : L.H * .62) + 'px'; this.tip.style.left = Math.round(L.cx) + 'px'; this.tip.style.maxWidth = Math.round(L.mode === 'classic' && L.bar ? L.bar.w + 20 : L.W - 32) + 'px';
      /* score and gauge */
      const px = big ? 44 : low ? 25 : 28, x = sf.l + (big ? 22 : 12), y = sf.t + (big ? 17 : 10), q = this.q = { x, y, px, gx: x - 1, gy: y + px + (big ? 11 : 8), gw: big ? 200 : 126, gh: big ? 14 : 10, mw: 1e4 }, yb = q.gy + q.gh + (big ? 14 : 9), H = L.hud = { sc: { x, y, w: q.gw + 8, h: yb - y }, list: null, goals: null, y: yb };
      if (A.ready) this.art(L);
      /* rank list */
      const rl = this.rank, two = n > 1; let w = 0, hh = 0, X = 0, Y = 0, kind = 'k-col'; if (two) {
        if (up) { const x0 = x + (big ? 232 : 138), x1 = L.W - sf.r - (big ? 84 : 59); w = Math.min((x1 - x0) / n, big ? 118 : 76); kind = w >= (big ? 92 : 70) ? 'k-wide' : 'k-tall'; if (kind === 'k-tall') w = Math.min(w, big ? 62 : 38); hh = kind === 'k-wide' ? (big ? 48 : 36) : big ? 66 : 42; X = x1 - w * n; Y = sf.t + (big ? 15 : 9); this.dx = w; this.dy = 0; H.list = { x: X, y: Y, w: w * n, h: hh }; q.mw = X - x - (big ? 12 : 7); }
        else { const right = L.mode === 'classic' && L.pad && L.pad.x < L.cx, cmp = !big && L.mode === 'star' && low && n > 3; w = cmp ? 86 : big ? 208 : 130; hh = big ? 32 : 20; if (cmp) kind = 'k-col k-cmp'; X = right ? L.W - sf.r - 12 - w : x; Y = right ? sf.t + (big ? 84 : 62) : yb; this.dx = 0; this.dy = hh; H.list = { x: X, y: Y, w, h: hh * n }; if (!right) H.y = Y + hh * n + 6; } }
      rl.className = 'pl-rank ' + kind; rl.style.cssText = `left:${X.toFixed(1)}px;top:${Math.round(Y)}px;--w:${w.toFixed(1)}px;--h:${hh}px`; this.short = kind === 'k-tall';
      /* goals of the stage: under the score, sideways under the list */
      if (this.gl.length) { const gy = up ? yb - 1 : H.y, gh = big ? 25 : 18; this.goals.style.cssText = `left:${x - 2}px;top:${Math.round(gy)}px;--gh:${gh}px;max-width:${up ? Math.min(L.W * (big ? .4 : .52), 330) : L.mode === 'bubble' || L.mode === 'star' ? (big ? 208 : 136) : big ? 320 : 190}px`; H.goals = { x, y: gy, w: up ? Math.min(L.W * .52, 330) : 136, h: gh * 3 }; H.y = Math.max(H.y, gy + gh * 3 + 6); }
      for (const r of this.rows) r.y = r.v = -1; for (const t of this.tag) t._w = t.offsetWidth || 50; this.sort(true);
      /* a name would be unreadable under the score or the list: hidden there */
      this.box = [[-9, q.gw + x + 26, yb + 14]]; if (H.list) this.box.push([X - 26, X + H.list.w + 26, Y + H.list.h + 14]); if (H.goals) this.box.push([-9, x + 150, H.y + 10]);
    }
    hint(s) { this.tip.firstChild.textContent = s || ''; this.tip.classList.toggle('on', !!s); }
    /* the pictures of score and gauge, drawn once for a size */
    art(L) {
      const q = this.q, sig = [A.dpr, q.px, q.gw, DN.lang].join(); if (sig === this.sig) return; this.sig = sig; const S = this.S = {}, o = { edge: q.px * .13 }, { gw, gh } = q, K = .45, sl = (g, x0, x1, y0, y1) => { g.beginPath(); g.moveTo(x0 - y0 * K, y0); g.lineTo(x1 - y0 * K, y0); g.lineTo(x1 - y1 * K, y1); g.lineTo(x0 - y1 * K, y1); g.closePath(); };
      S.d = A.digits(q.px, '#ffffff', '#cfe9ff', o); S.f = A.digits(q.px, '#ffe14a', '#ff6a5a', o); S.c = A.label(',', q.px, '#ffffff', '#cfe9ff', { num: 1, edge: o.edge }); S.cf = A.label(',', q.px, '#ffe14a', '#ff6a5a', { num: 1, edge: o.edge });
      S.back = A.spr(gw + 110, q.px + gh + 46, (g, w, h) => { const k = g.createRadialGradient(-w * .1, 0, 0, -w * .1, 0, w * .5); k.addColorStop(0, 'rgba(10,6,32,.62)'); k.addColorStop(.6, 'rgba(10,6,32,.36)'); k.addColorStop(1, 'rgba(10,6,32,0)'); g.scale(1, h / w); g.fillStyle = k; g.fillRect(-w / 2, -w / 2, w, w); });
      S.frame = A.spr(gw + 24, gh + 20, g => { g.lineJoin = 'round'; sl(g, -gw / 2, gw / 2, -gh / 2, gh / 2); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.88)'; g.stroke(); g.fillStyle = '#1a1244'; g.fill(); });
      const fill = (a, b, c) => A.spr(gw + gh, gh, (g, w) => { sl(g, -gw / 2, gw / 2, -gh / 2, gh / 2); g.clip(); let k = g.createLinearGradient(-w / 2, 0, w / 2, 0); k.addColorStop(0, a); k.addColorStop(.55, b); k.addColorStop(1, c); g.fillStyle = k; g.fillRect(-w / 2, -gh / 2, w, gh); g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(-w / 2, -gh / 2, w, gh * .38); g.fillStyle = 'rgba(12,10,30,.22)'; g.fillRect(-w / 2, gh * .22, w, gh); g.fillStyle = 'rgba(12,10,30,.5)'; for (let i = 1; i < 8; i++) { sl(g, -gw / 2 + gw * i / 8 - .8, -gw / 2 + gw * i / 8 + .8, -gh / 2, gh / 2); g.fill(); } });
      S.fill = fill('#6a4dff', '#ff3d8b', '#ffd23f'); S.hot = fill('#ff3d8b', '#ff9a3d', '#fff07a'); S.white = fill('#ffffff', '#ffffff', '#ffffff');
      S.rim = A.spr(gw + 44, gh + 44, g => { g.shadowColor = '#ff3d8b'; g.shadowBlur = 14 * A.dpr; sl(g, -gw / 2, gw / 2, -gh / 2, gh / 2); g.lineWidth = 3; g.strokeStyle = '#ffe14a'; g.stroke(); g.stroke(); });
      S.head = A.spr(gh * 4, gh * 4, g => { const k = g.createRadialGradient(0, 0, 0, 0, 0, gh * 2); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.22, 'rgba(255,240,190,.85)'); k.addColorStop(1, 'rgba(255,120,120,0)'); g.fillStyle = k; g.fillRect(-gh * 2, -gh * 2, gh * 4, gh * 4); });
      const fw = gh * 1.9, fh = gh * 3.2; S.flame = A.spr(fw, fh, g => { const tongue = (k, c) => { g.beginPath(); g.moveTo(fw * .08 * k, -fh * .5 * k + fh * .5 * (1 - k)); g.bezierCurveTo(fw * .2 * k, fh * (.5 - .62 * k), fw * .5 * k, fh * (.5 - .5 * k), fw * .42 * k, fh * (.5 - .2 * k)); g.bezierCurveTo(fw * .36 * k, fh * .52, -fw * .36 * k, fh * .52, -fw * .42 * k, fh * (.5 - .22 * k)); g.bezierCurveTo(-fw * .46 * k, fh * (.5 - .5 * k), -fw * .02 * k, fh * (.5 - .6 * k), fw * .08 * k, fh * (.5 - k)); g.fillStyle = c; g.fill(); }; tongue(1, 'rgba(255,61,120,.8)'); tongue(.74, 'rgba(255,154,61,.95)'); tongue(.45, '#fff3a0'); });
      S.x2 = A.label('×2', big(q) ? 30 : 20, '#ffe14a', '#ff3d8b', { num: 1, edge: big(q) ? 4.5 : 3.4 });
    }
    sort(now) {
      const S = this.G.scores; this.order.sort((a, b) => S[b.i].score - S[a.i].score || a.i - b.i); const O = this.order;
      for (let p = 0; p < O.length; p++) { const r = O[p]; if (r.p !== p) { r.p = p; r.no.textContent = p + 1; r.el.classList.toggle('top', p === 0); if (p === 0) r.el.append(this.crown || (this.crown = h('i.cr', { html: CROWN }))); } const y = p * ((this.dx || 0) + (this.dy || 0)); if (r.y !== y) { r.y = y; r.el.style.transform = this.dx ? 'translateX(' + y.toFixed(1) + 'px)' : 'translateY(' + y + 'px)'; }
        const v = S[r.i].score, u = v >= 1e6 ? 1e6 + Math.floor(v / (this.short ? 1e5 : 1e4)) : Math.floor(v / 1000); if (r.v !== u) { r.v = u; r.em.textContent = v >= 1e6 ? (Math.floor(v / 1e4) / 100).toFixed(this.short ? 1 : 2) + 'M' : this.short ? u : v >= 1000 ? u + 'K' : Math.round(v); } }
    }
    /* faces taken from the dancers on the stage take the place of the usual pictures */
    face(i, cv) { const r = this.rows[i]; if (r) r.fc.replaceChildren(cv); }
    fever(on) { this.el.classList.toggle('fever', on); if (on !== this.fv) { this.fv = on; if (on) this.ft = 0; else this.fo = 0; } this.hot(this.G.me, on); }
    hot(i, on) { const r = this.rows[i]; if (r) r.el.classList.toggle('hot', !!on); }
    /* a miss: a short soft shade at the edges, at most once a second */
    hurt() { if (this.now - (this.ht || -9) < 1) return; this.ht = this.now; const v = this.vig; if (v.animate) v.animate([{ opacity: .55 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }); }
    step(dt) {
      const G = this.G, s = G.judge.state; this.now += dt; this.pt += dt; this.hp += dt; this.ft += dt; this.fo += dt;
      if (s.score !== this.tg) { const d = s.score - this.tg; if (d > 0) { this.pt = 0; this.pn = Math.min(6, Math.floor(Math.log10(d))); this.amp = d > 9000 ? 1 : .55; } else this.sc = s.score; this.tg = s.score; }
      this.sc += (this.tg - this.sc) * Math.min(1, dt * 13); if (Math.abs(this.tg - this.sc) < 40) this.sc = this.tg; if (s.heat > this.hh + .012 && !s.fever) this.hp = Math.min(this.hp, .02); this.hh += (s.heat - this.hh) * Math.min(1, dt * (s.fever ? 20 : 9));
      this.last += dt; if (this.last > .25) { this.last = 0; const p = Math.round(C(G.t / G.end, 0, 1) * 1000); if (p !== this.pr) { this.pr = p; this.bar.style.transform = 'translateX(' + (p / 10 - 100) + '%)'; } G.scores[G.me].score = s.score; this.sort(); if (!G.fxEnd) this.check(s); }
      this.names();
    }
    draw(g) {
      const S = this.S, q = this.q; if (!S || !q) return; const L = this.G.L, k = C(this.hh, 0, 1), F = this.fv, t = this.now, cx = q.gx + q.gw / 2, cy = q.gy + q.gh / 2, w = q.gw * k; A.put(g, S.back, cx - 4, q.y + q.px * .62);
      /* the gauge: fills, shines, its front flares with every good step; burns while the crowd is wild */
      A.put(g, S.frame, cx, cy); if (k > .012) { const f = F ? S.hot : S.fill, d = f.c.width / f.w, ww = w + q.gh * .5; g.drawImage(f.c, 0, 0, ww * d, f.c.height, q.gx - q.gh / 2, q.gy, ww, q.gh);
        if (F) for (let i = 0; i < 6; i++) { const x = q.gx + q.gw * (i + .5) / 6; if (x > q.gx + w) break; const u = .72 + .28 * Math.sin(t * (7 + i % 3 * 1.7) + i * 2.1), fh = S.flame.h * u; g.globalAlpha = .9; g.drawImage(S.flame.c, x - S.flame.w * .5, q.gy + q.gh * .75 - fh, S.flame.w, fh); }
        else { const r = (t * .55) % 1, x = q.gx + w * r; if (k > .15) { g.globalAlpha = .55 * Math.sin(r * Math.PI); A.put(g, S.head, x, cy, .55); } }
        const p = this.hp < .22 ? 1 - this.hp / .22 : 0; g.globalAlpha = .75 + .25 * p; g.globalCompositeOperation = 'lighter'; A.put(g, S.head, q.gx + w, cy, .62 + .7 * p); if (p > 0 && !F) { const d2 = S.white.c.width / S.white.w; g.globalAlpha = p * .35; g.drawImage(S.white.c, 0, 0, ww * d2, S.white.c.height, q.gx - q.gh / 2, q.gy, ww, q.gh); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      if (F || k > .82) { const b = this.G.beat - Math.floor(this.G.beat); g.globalAlpha = F ? .9 : .35 + .6 * Math.exp(-b * 4); A.put(g, S.rim, cx, cy); g.globalAlpha = 1; }
      if (F || this.fo < .2) { const u = this.ft < .14 ? 2.1 - 1.1 * this.ft / .14 : 1; g.globalAlpha = F ? Math.min(1, this.ft / .07) : 1 - this.fo / .2; A.put(g, S.x2, q.gx + q.gw + (big(q) ? 6 : 1), cy - (big(q) ? 3 : 2), u); g.globalAlpha = 1; }
      /* digits: those that change hop one after the other; a long number gets smaller, so that it ends before the first face of the list */
      const D = F ? S.f : S.d, cm = F ? S.cf : S.c; let n = Math.max(0, Math.round(this.sc)), c = 0; do { this.dig[c++] = n % 10; n = n / 10 | 0; } while (n && c < 10); const u = Math.min(1, q.mw / (D.adv * (c + (c > 6 ? 1 : c > 3 ? .5 : 0)))), a = D.adv * u, ca = a * .5; let x = q.x + a / 2; const y = q.y + q.px * .5;
      for (let i = c - 1; i >= 0; i--) { let z = u, dy = 0; if (i <= this.pn) { const t = (this.pt - (this.pn - i) * .02) / .17; if (t > 0 && t < 1) { const e = Math.sin(Math.sqrt(t) * Math.PI) * this.amp; z = u * (1 + .2 * e); dy = -q.px * .13 * e; } } A.put(g, D[this.dig[i]], x, y + dy, z); x += a; if (i && i % 3 === 0) { A.put(g, cm, x - a / 2 + ca / 2, y, u); x += ca; } }
    }
    /* goals: how they stand now; a reached one gets its stamp, one in danger lights up */
    check(s) { if (!this.gl.length) return; const G = this.G, x = this.cx || (this.cx = {}); x.ac = G.judge.ac; x.gain = G.judge.gain || .02; x.fins = this.fins === undefined ? this.fins = G.chart.rounds ? G.chart.rounds.filter(r => r.fin).length : 0 : this.fins; x.lead = s.score > 0 && this.order[0].i === G.me; x.late = G.t > G.end * .75; for (const g of this.gl) { const r = P.goalState(g.q, s, x); this.setGoal(g, r.st, r.a); } }
    setGoal(g, st, a) { if (a !== g.a) { g.a = a; g.e.lastChild.textContent = a; } if (st === g.st) return; const was = g.st; g.st = st; g.e.className = st; if (st === 'ok') { P.sfx('star', { vol: .55 }); DN.emit('playgoal', { G: this.G, q: g.q, st }); } else if (st === 'warn' && was !== 'no' && !g.w) { g.w = 1; DN.emit('playgoal', { G: this.G, q: g.q, st }); } }
    /* the song is over: what counted up to the end gets its stamp too */
    settle(r) { const x = Object.assign({ rank: this.order[0].i === this.G.me ? 1 : 2 }, r); this.gl.forEach((g, i) => setTimeout(() => { if (!this.G.gone) this.setGoal(g, DN.goalMet(g.q, x) ? 'ok' : 'no', g.a); }, 420 + i * 240)); }
    /* the names keep inside the page. Hidden under score, list and goals; one that would lie under a combo at the side goes down to the head, or is hidden too */
    names() {
      const v = this.G.show, L = this.G.L, S = A.S, B = this.box; if (!B || !v || !v.tag || this.tag.length < 2) return; let c0 = 1e4, c1 = 0, c2 = 0, c3 = 0;
      if (L.mode !== 'classic' && L.combo.side && S && S.comboW) { const q = L.combo, d = S.combo, w = Math.max(d.adv * (this.G.fx.combo > 99 ? 3 : 2), S.comboW.w); c0 = q.side === 2 ? q.x - w : q.x; c1 = c0 + w; c2 = q.y - d.px * .5; c3 = q.y + d.px * .72 + S.comboW.h * .4; }
      for (let i = 0; i < this.tag.length; i++) {
        const e = this.tag[i], p = v.tag(i), u = e._w / 2, m = Math.max(0, u - 26), x = p ? Math.round(C(p.x, u + 3, L.W - u - 3)) : 0, y0 = p ? Math.round(p.y) : 0; let y = y0, on = p && p.visible !== false && p.x > 10 && p.x < L.W - 10 && y > 16 ? 1 : 0, n = 0;
        for (let k = 0; on && k < B.length; k++) if (x > B[k][0] - m && x < B[k][1] + m && y < B[k][2]) on = 0;
        const low = on && x + u > c0 && x - u < c1 ? Math.ceil(c3) + 18 : 0; if (y > c2 && y < low) y = low;
        /* two names on one place: the later one goes above, or below where the combo is above */
        for (let k = 0; on && k < i; k++) { const f = this.tag[k]; if (f._o && Math.abs(x - f._x) < (e._w + f._w) / 2 + 2 && Math.abs(y - f._y) < 18) { y = f._y - 18; if (y > c2 && y < low) y += 36; k = -1; if (++n > 6) on = 0; } }
        if (y - y0 > 34) on = 0; if (on !== e._o) { e._o = on; e.style.opacity = on; } if (on && (x !== e._x || y !== e._y)) { e._x = x; e._y = y; e.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)'; }
      }
    }
    /* ---- the pause panel; acts: [icon, word, class, fn], the first one is the big button ---- */
    open(title, acts) {
      const G = this.G, W = DN.WORDS[DN.lang], St = DN.Store, o = St && St.s && St.s.opts, UI = DN.UI, row = (ic, t, x) => h('div.k-pr', h('span', h('i', { html: ic }), t), x), set = [];
      if (o) { const vol = (k, v) => { o[k] = v; if (DN.Audio && DN.Audio.vol) DN.Audio.vol(k, v); St.save(); };
        set.push(row(IC.music, T('pd_music'), UI.slide(o.music, 0, 1, .05, v => vol('music', v), T('pd_music'))), row(IC.sfx, T('pd_sfx'), UI.slide(o.sfx, 0, 1, .05, v => vol('sfx', v), T('pd_sfx'), () => P.sfx('perfect'))));
        if (G.mode === 'fall' || G.mode === 'star') { set.push(row(IC.speed, T('pd_speed'), P.setSpeed(() => { G.idle = 0; }))); if (G.touch) set.push(row(IC.size, T('pd_size'), P.setSize(() => G.size()))); }
        set.push(row(IC.cam, T('pd_cam'), UI.seg([[0, W.pd_cams[0]], [1, W.pd_cams[1]]], o.cam ? 1 : 0, v => { o.cam = v; if (G.show) G.show.calm = v ? 0 : 1; St.save(); }, T('pd_cam')))); }
      const btn = a => UI.btn(a[0], a[1], a[3], { cls: a[2] }), gl = this.gl.length ? h('ul.k-pg', this.gl.map(g => h('li' + (g.st ? '.' + g.st : ''), h('i', { html: UI.icon.star }), h('span', DN.goalText(G.stage, g.q)), h('em.n', g.a)))) : null;
      this.menu.replaceChildren(h('div.pl-card' + (gl ? '.gls' : ''), { role: 'dialog', 'aria-label': title }, h('header', h('h2', title), h('p', h('span', DN.name(G.song.name)), h('span', W['m_' + G.mode] || ''), h('span', W['l' + G.lv] || '')), h('button.ib.k-fb', { 'data-fb': 'menu', 'aria-label': DN.T('fb'), title: DN.T('fb'), html: UI.icon.mail, tap: () => {} })), h('div.k-pa', gl, btn(acts[0]), h('div.k-pb', acts.slice(1).map(btn))), set.length ? h('div.k-ps', set) : null));
      this.menu.hidden = false; this.el.classList.add('shut'); const e = window.event, root = document.documentElement; if (e && e.type === 'keydown') root.classList.add('keys'); if (root.classList.contains('keys')) this.menu.querySelector('.btn').focus({ preventScroll: true });
    }
    shut() { this.menu.hidden = true; this.el.classList.remove('shut'); }
    /* arrows and Tab stay inside the panel */
    keys(e) { const d = { ArrowDown: 1, ArrowUp: -1, Tab: e.shiftKey ? -1 : 1, ArrowRight: 1, ArrowLeft: -1 }[e.key], a = document.activeElement; if (!d || (a && a.type === 'range' && /Left|Right/.test(e.key))) return; const L = [...this.menu.querySelectorAll('button, input')]; e.preventDefault(); document.documentElement.classList.add('keys'); L[(Math.max(0, L.indexOf(a)) + (a && this.menu.contains(a) ? d : 0) + L.length) % L.length].focus({ preventScroll: false }); }
  };
  const big = q => q.px > 40, S24 = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = { music: S24('<path d="M9 17.500V5.500l11-2.200v12"/><circle cx="6.300" cy="17.700" r="2.700" fill="currentColor"/><circle cx="17.300" cy="15.500" r="2.700" fill="currentColor"/>'), sfx: S24('<path d="M12 3l2.200 5.800L20 11l-5.800 2.200L12 19l-2.200-5.800L4 11l5.800-2.200z" fill="currentColor"/><path d="M19.500 17v4M17.500 19h4"/>'), speed: S24('<path d="M5 5l7 7-7 7M12.500 5l7 7-7 7"/>'), size: S24('<circle cx="6.800" cy="16.700" r="3.600" fill="currentColor"/><circle cx="15.600" cy="9.600" r="6.100"/>'), cam: S24('<path d="M3.500 7.500h9.800c.9 0 1.600.7 1.500 1.600l-.6 6.800c-.1.900-.8 1.600-1.700 1.600H3.700c-.9 0-1.600-.7-1.500-1.600z" fill="currentColor"/><path d="M15.500 11l5.800-3.200-.9 9.400-5.300-3"/>') };
  /* the drawn part of the page elements goes on top of the notes */
  P.addons = P.addons || []; P.addons.push(G => ({ over: g => G.hud.draw(g), botEv: (i, e) => { if (e.type === 'fever') G.hud.hot(i, e.on); }, other: (i, d) => { if (d.fever !== undefined) G.hud.hot(i, d.fever); }, finish: r => G.hud.settle(r) }));

  /* ---- the curtain while a song loads: two halves close over the page, then who dances what, for a stage its goals; they part when the song begins.
     min = how long it is to be read, go = a tap or key that ends it earlier, full() = everything is there ---- */
  let seen = '';
  P.curtain = (el, song, mode, lv, o) => {
    o = o || {}; const c1 = song.col ? song.col[0] : '#ff3d8b', c2 = song.col ? song.col[1] : '#25e0ff', W = DN.WORDS[DN.lang], Pc = DN.Pics, st = o.stage && o.stage.name ? o.stage : null, cast = (o.cast || []).filter(c => c.id), n = cast.length, on = !!o.online, col = c => { const d = (DN.DANCERS || []).find(d => d.id === c.id); return d && d.col || c1; };
    const b = h('i'), say = h('p.say', T('pl_load')), foot = h('div.pl-lf', h('span.bar', b), say), me = cast.find(c => c.me), rest = cast.filter(c => c !== me), all = me ? [me, ...rest] : rest;
    const ex = o.ex && DN.Extras && DN.Extras.names ? DN.Extras.names(o.ex) || [] : [], mods = st ? Object.keys(st.mod || {}).filter(k => st.mod[k] && W['mod_' + k]).map(k => W['mod_' + k]) : [], tags = [...mods, ...ex].slice(0, 5), stars = song.lv && song.lv[lv];
    const head = h('div.k-lh', h('span.k-slv', { html: Pc ? Pc.sleeve(song, true) : '' }, Pc && Pc.disc ? h('i.k-dsc', { html: Pc.disc(song) }) : null), h('div.k-lt', st ? h('small.k-stg', h('b', DN.stageTitle ? DN.stageTitle(st) : T('stageN', st.id)), DN.name(song.name)) : h('small', DN.name(song.style)), h('h1', st ? DN.name(st.name) : DN.name(song.name)), h('p', h('span', W['m_' + mode] || ''), h('span', W['l' + lv] || ''), stars ? h('span.k-lvn', h('i', { html: DN.UI.icon.star }), h('b.n', String(stars))) : null)));
    const who = n > 1 ? h('div.k-lw.k-w' + (n === 2 ? '2' : 'n'), { style: { '--n': n } }, all.map((c, i) => { const u = P.pic(c.id, c.look && c.look.fit, n === 2 ? 'card' : 'face'); return h('div.k-wh' + (c.me ? '.me' : ''), { style: { '--c': col(c), '--i': i } }, h('div.k-wp', u ? h('img', { src: u, alt: '', draggable: 'false' }) : null), h('b', c.name || '')); }), n === 2 ? h('div.k-vs', { 'aria-hidden': 'true' }, h('b', 'VS')) : null) : null;
    const info = st || tags.length ? h('div.k-li', st && st.goals ? h('ul.k-lg', { 'aria-label': T('pd_goals') }, st.goals.map((g, i) => h('li', { style: { '--i': i } }, h('i', { html: DN.UI.icon.star }), h('span', DN.goalText(st, g))))) : null, tags.length ? h('p.k-lx', tags.map(t => h('span', t))) : null) : null;
    const c = h('div.pl-load.k-' + (st ? 'stage' : n > 1 ? 'versus' : 'solo') + (n > 2 ? '.k-many' : ''), { style: { '--c1': c1, '--c2': c2 } }, h('i.a'), h('i.b'), h('div.k-lc', head, who, info, foot)); el.append(c);
    let ok; const go = new Promise(r => { ok = r; }), root = window, key = e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !c.classList.contains('bad')) { e.preventDefault(); ok(); } }, bye = () => { root.removeEventListener('keydown', key, true); }; c.addEventListener('pointerdown', () => { if (!c.classList.contains('bad')) ok(); }); root.addEventListener('keydown', key, true); const iv = setInterval(() => { if (!c.isConnected) { clearInterval(iv); bye(); } }, 1500);
    /* seen just now (start over, once more): short */
    const id = [st ? st.id : song.id, mode, lv, n, tags.join()].join('|'), again = id === seen; seen = id; const min = on ? 1000 : o.silent || o.chart ? 700 : again ? 1100 : st ? 3300 + (tags.length ? 500 : 0) : (n > 1 ? 2300 : 1600) + (tags.length ? 700 : 0);
    return { el: c, min, go, part(k) { b.style.transform = 'scaleX(' + k + ')'; }, full() { b.style.transform = 'scaleX(1)'; if (!on && min > 1200) { say.textContent = T('pd_tap'); c.classList.add('full'); } }, off() { bye(); clearInterval(iv); c.classList.add('off'); setTimeout(() => c.remove(), 620); },
      fail() { return new Promise(ok => { c.classList.add('bad'); say.textContent = T('pl_fail'); const r = h('div.pl-lb', DN.UI.btn('again', T('pl_retry'), () => { r.remove(); c.classList.remove('bad'); say.textContent = T('pl_load'); ok(true); }, { cls: 'hot' }), DN.UI.btn('back', T('pl_loadback'), () => ok(false), {})); foot.append(r); }); } }; };
})();
