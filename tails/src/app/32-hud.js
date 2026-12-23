/* What lies over the race: place, way, time, dash button, item, calls. */
(function () {
  'use strict';
  const { clamp, lerp } = TT, T = TT.T, St = TT.Store, In = TT.In, UI = TT.UI, h = TT.h, I = TT.icon, C = 2 * Math.PI * 41;
  class Hud {
    constructor(sc) {
      this.sc = sc; const R = sc.race.R, me = this.me = sc.me; this.q = []; this.at = {}; this.heads = sc.mode === 'endless' ? [] : R.slice().reverse().map(r => { const e = UI.face(r.kind, r.coat, r === me ? 'me' : ''); e.r = r; return e; });
      const press = k => e => { e.preventDefault(); e.stopPropagation(); In[k] = 1; e.currentTarget.classList.add('dn'); setTimeout(() => b2.concat(this.dash, this.slot).forEach(x => x && x.classList.remove('dn')), 140); }, b2 = [];
      this.el = h('div#hud', { class: sc.mode },
        h('div.htop', h('button.ib.hp', { 'aria-label': T('pause'), html: I.pause, tap: () => sc.pause() }), h('div.hmid', sc.mode === 'endless' ? h('div.dist', h('b', '0'), h('span', ' m')) : h('div.way', h('i.wbar', h('i')), h('span.wend', { html: I.flag }), this.heads), this.tm = h('div.htime', '0:00.0')), sc.mode === 'race' ? this.bib = h('div.bib', h('b', String(me.place)), h('small', '/' + R.length)) : sc.mode === 'endless' ? this.hearts = h('div.hearts', [0, 1, 2].map(() => h('span', { html: I.heart }))) : h('div.gap')),
        this.msg = h('div.hmsg'), this.hint = h('div.hhint'), this.cnt = h('div.count'), this.warn = h('div.warn', h('b', '!'), this.wi = UI.ico('pumpkin')),
        this.slot = h('button.slot', { 'aria-label': T('use'), on: { pointerdown: press('item') } }, this.si = UI.ico('chili'), h('em')),
        this.dash = h('button.dashb', { 'aria-label': T('dash'), on: { pointerdown: press('dash') }, html: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="41" class="r0"/><circle cx="50" cy="50" r="41" class="r1" stroke-dasharray="0 ${C}" transform="rotate(-90 50 50)"/><g class="cut"><path d="M50 3v12M9.3 73.5l10.4-6M90.7 73.5l-10.4-6"/></g></svg><span class="dk"><svg viewBox="0 0 48 48"><path d="M27.5 4.5 11 26.5c-.8 1-.1 2.5 1.2 2.5H21l-3.2 13.3c-.4 1.7 1.7 2.8 2.9 1.5L38 23.6c.9-1 .2-2.6-1.2-2.6h-9.6L30.6 6c.4-1.7-2-2.9-3.1-1.5z" fill="currentColor"/></svg></span>` }, h('em', T('dash'))));
      const c = sc.mode === 'teach' ? null : this.card(sc); if (c) { this.el.append(this.intro = c); this.el.classList.add('pre'); } this.ring = this.dash.querySelector('.r1'); UI.$('#ui').append(this.el); requestAnimationFrame(() => this.el.classList.add('on'));
    }
    /* what is about to be run: shown while the camera goes round the starters */
    card(sc) { const w = T(sc.world), n = sc.def ? T.of(sc.def) : '', b = sc.id ? St.s.best[sc.id] : 0, f = St.s.far[sc.world], k = sc.def ? TT.TRACKS.filter(t => t.world === sc.world).indexOf(sc.def) + 1 : 0, R = sc.mode === 'endless' ? [w, T('endless'), f ? T('record') + ' ' + T('laps', f) : T('endlessD')] : sc.mode === 'time' ? [w + ' · ' + n, T('trial'), b ? T('best') + ' ' + T.time(b) : T('trialD')] : [w + (k ? ' · ' + T('race', k) : ''), n || w, T('lv' + sc.level) + ' · ' + T('laps', Math.round(sc.T.len / 10) * 10)]; return h('div.intro', h('i.pin.p1'), h('i.pin.p2'), h('small', R[0]), h('b', R[1]), h('span', R[2])); }
    /* the card goes, the instruments come */
    begin() { if (!this.intro) return; this.el.classList.remove('pre'); const c = this.intro; this.intro = null; c.classList.add('out'); setTimeout(() => c.remove(), 500); }
    /* the name of an item, and below it what it does */
    gift(k, more) { this.msg.replaceChildren(); this.say(T('item_' + k), 'white', more ? 2300 : 1200); if (more && this.msg.lastChild) { this.msg.lastChild.classList.add('long'); this.msg.lastChild.append(h('small', T('itemD_' + k))); } }
    say(t, c, ms) { if (this.said === t && performance.now() - this.saidT < 900) return; this.said = t; this.saidT = performance.now(); const e = h('div.say' + (c ? '.' + c.replace(/ /g, '.') : ''), h('span', t)); while (this.msg.children.length > 1) this.msg.firstChild.remove(); this.msg.append(e); setTimeout(() => e.remove(), ms || 1300); }
    tell(html, text, c) { this.hint.replaceChildren(h('div.tip' + (c ? '.' + c : ''), html ? h('span.ti', { html }) : null, h('b', text))); this.hint.classList.add('on'); }
    untell() { this.hint.classList.remove('on'); }
    num(n) { this.cnt.replaceChildren(h('b' + (n === 0 ? '.go' : ''), n === 0 ? T('go') : String(n))); if (n === 0) setTimeout(() => this.cnt.replaceChildren(), 900); }
    set(k, v, f) { if (this.at[k] === v) return; this.at[k] = v; f(v); }
    frame(race, dt) {
      const r = this.me, L = race.T.len, sc = this.sc; this.f = (this.f || 0) + 1; if (this.f % 3 === 0) { const t = r.finish || Math.max(0, race.t); this.set('t', Math.floor(t * 10), v => { const s = v / 10, m = Math.floor(s / 60), q = s - m * 60; this.tm.textContent = m + ':' + (q < 10 ? '0' : '') + q.toFixed(1); }); }
      if (this.bib && race.t > .6 && !r.finish) this.set('p', r.place, v => { const b = this.bib.querySelector('b'); b.textContent = v; this.bib.dataset.p = v; this.bib.classList.remove('flip'); void this.bib.offsetWidth; this.bib.classList.add('flip'); });
      if (this.f % 4 === 0) { const mq = r.s / L, near = clamp((mq - .80) / .17, 0, 1); /* the runners are only metres apart: the gaps are drawn much wider than they are, so that the heads can be told apart; near the line they are true */ for (const e of this.heads) { const d = e.r.s - r.s, q = clamp(lerp(mq + (d < 0 ? -1 : 1) * (1 - Math.exp(-Math.abs(d) / 11)) * .32, e.r.s / L, near), 0, 1); this.set('h' + e.r.id, Math.round(q * 400), v => { e.style.setProperty('--at', v / 4 + '%'); }); } if (sc.mode === 'endless') this.set('d', Math.floor(Math.max(0, r.s)), v => { this.el.querySelector('.dist b').textContent = v; }); }
      this.set('e', Math.round(r.energy * 50), v => { const k = v / 50 / 3; this.ring.setAttribute('stroke-dasharray', (k * C).toFixed(1) + ' ' + C.toFixed(1)); this.dash.classList.toggle('can', v >= 50); this.dash.classList.toggle('full', v >= 149); }); this.set('dn', r.dashT > 0 ? 1 : 0, v => this.dash.classList.toggle('run', !!v));
      const it = r.spinT > 0 ? TT.ITEMS[Math.floor(race.t * 11) * 5 % TT.ITEMS.length] : r.item; this.set('i', it || '', v => { if (v) { const n = UI.ico(v); this.si.replaceWith(n); this.si = n; } this.slot.classList.toggle('on', !!v); }); this.set('is', r.spinT > 0 ? 1 : r.item ? 2 : 0, v => { this.slot.classList.toggle('spin', v === 1); this.slot.classList.toggle('got', v === 2); });
      if (this.f % 6 === 0) { let w = ''; for (const q of race.shots) if (q.by !== r.id && q.k !== 'soap' && q.k !== 'honey' && q.s < r.s && q.s > r.s - 26 && (q.k === 'pumpkin' ? Math.abs(q.x - r.x) < 3.4 : q.to === r.id)) w = q.k; this.set('w', w, v => { if (v) { const n = UI.ico(v); this.wi.replaceWith(n); this.wi = n; TT.snd('tick'); } this.warn.classList.toggle('on', !!v); }); }
    }
    lose(n) { this.hearts.children[n].classList.add('off'); }
    drop() { this.el.classList.remove('on'); setTimeout(() => this.el.remove(), 300); }
  }
  TT.Hud = Hud;
})();
