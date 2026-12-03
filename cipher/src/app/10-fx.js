// ===== effects: the things that are on the screen for a moment and then gone. None of them holds any state of the game =====
const NS = 'http://www.w3.org/2000/svg';
const canAnim = () => !!document.body.animate;
function sparks(r, ok) {
  if (!canAnim() || calm()) return;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 12; i++) {
    const d = document.createElement('i'); d.className = 'spark';
    d.style.left = cx - 3.5 + 'px'; d.style.top = cy - 3.5 + 'px';
    if (!ok) d.style.background = '#ff9d88';
    document.body.appendChild(d);
    const a = (i / 12) * Math.PI * 2 + Math.random() * 0.5, dist = 34 + Math.random() * 34;
    d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist}px) scale(.3)`, opacity: 0 }], { duration: 560 + Math.random() * 220, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => d.remove();
  }
  if (!ok) return;
  for (let i = 0; i < 7; i++) {
    const d = document.createElement('i'); d.className = 'chip-fx';
    Object.assign(d.style, { left: cx - 3 + 'px', top: cy - 4 + 'px', width: '6px', height: '8px', background: i % 2 ? '#fffdf8' : '#e8c27a' });
    document.body.appendChild(d);
    const a = Math.random() * Math.PI * 2, dist = 42 + Math.random() * 38;
    d.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist + 20}px) rotate(${(Math.random() - 0.5) * 540}deg)`, opacity: 0 }], { duration: 720 + Math.random() * 260, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => d.remove();
  }
}
// a ring of light that spreads out from a tile: gold when a guess hits, red when it misses
function wave(el, ok) {
  if (!canAnim() || !el.isConnected) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < (ok && !calm() ? 2 : 1); i++) {
    const w = document.createElement('i');
    w.className = 'wave' + (ok ? '' : ' no');
    Object.assign(w.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: getComputedStyle(el).borderRadius });
    document.body.appendChild(w);
    w.animate([{ opacity: 0.95, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${ok ? 1.55 + i * 0.5 : 1.25})` }], { duration: ok ? 620 + i * 240 : 420, delay: i * 90, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }).onfinish = () => w.remove();
  }
}
// little tiles rain down when you win a round
function confetti() {
  if (!canAnim() || calm()) return;
  const cols = ['#fbe9bd', '#e8c27a', '#fffdf8', '#2b2420', '#b98b3e', '#f4ebda'];
  const W = innerWidth, H = innerHeight;
  for (let i = 0; i < 56; i++) {
    const d = document.createElement('i'); d.className = 'chip-fx';
    const w = 6 + Math.random() * 7;
    Object.assign(d.style, { left: Math.random() * W + 'px', top: '-24px', width: w + 'px', height: w * 1.4 + 'px', background: cols[i % cols.length], boxShadow: '0 2px 4px rgba(0,0,0,.35)', zIndex: 60 });
    document.body.appendChild(d);
    const dx = (Math.random() - 0.5) * 180, rot = (Math.random() - 0.5) * 900;
    d.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 }, { transform: `translate(${dx * 0.6}px,${H * 0.55}px) rotate(${rot * 0.6}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${dx}px,${H + 40}px) rotate(${rot}deg)`, opacity: 0.2 }],
      { duration: 1700 + Math.random() * 1300, delay: Math.random() * 520, easing: 'cubic-bezier(.25,.6,.45,1)', fill: 'backwards' }).onfinish = () => d.remove();
  }
}
// the big words in the middle of the screen: you win, round over, out
function fx(txt, bad, rays) {
  const f = $('fx');
  f.innerHTML = `<div class="veil${rays ? ' long' : ''}"></div>` + (rays && !calm() ? '<div class="rays"></div>' : '') + `<div class="big${bad ? ' bad' : ''}">${esc(txt)}</div>`;
  clearTimeout(fx.t); fx.t = setTimeout(() => { f.innerHTML = ''; }, rays ? 2300 : 1450);
}
// a round begins
function fxRound(n) {
  const f = $('fx');
  f.innerHTML = `<div class="veil"></div><div class="rcard"><div class="t"><span>${esc(T('fxRound', { n: '#' })).replace('#', `<b>${n | 0}</b>`)}</span></div></div>`;
  clearTimeout(fx.t); fx.t = setTimeout(() => { f.innerHTML = ''; }, 1600);
}
// the edge of the screen glows: 'hurt' when one of your tiles is cracked, 'glad' when you crack one
function edgeFlash(kind) { const e = $('edge'); e.className = ''; void e.offsetWidth; e.className = kind; }
// a few words that rise from a spot and fade (a run of hits)
function floaty(x, y, html) {
  if (!canAnim()) return;
  const d = document.createElement('div'); d.className = 'floaty'; d.innerHTML = html;
  d.style.left = clamp(x, 56, innerWidth - 56) + 'px'; d.style.top = Math.max(40, y) + 'px';
  document.body.appendChild(d);
  d.animate([{ opacity: 0, transform: 'translate(-50%,-20%) scale(.5)' }, { opacity: 1, transform: 'translate(-50%,-100%) scale(1.15)', offset: 0.22 }, { opacity: 1, transform: 'translate(-50%,-130%) scale(1)', offset: 0.7 }, { opacity: 0, transform: 'translate(-50%,-190%) scale(1)' }],
    { duration: 1300, easing: 'ease-out' }).onfinish = () => d.remove();
}
// out: a stamp across the player's tray
function stampOn(root, text) {
  if (!root || !root.isConnected) return;
  root.querySelectorAll(':scope > .stampfx').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'stampfx'; d.textContent = text;
  root.appendChild(d);
  setTimeout(() => d.remove(), 1750);
}
// an emoji that someone sent floats up from their picture
function emoFly(from, emo) {
  if (!canAnim() || calm() || !from || !from.isConnected) return;
  const r = from.getBoundingClientRect(); if (!r.width) return;
  const d = document.createElement('div'); d.className = 'emofly'; d.textContent = emo;
  d.style.left = r.left + r.width / 2 + 'px'; d.style.top = r.top + r.height / 2 + 'px';
  document.body.appendChild(d);
  const up = r.top > innerHeight * 0.55 ? -1 : 1, sway = (Math.random() - 0.5) * 50;
  d.animate([{ opacity: 0, transform: 'translate(0,0) scale(.3)' }, { opacity: 1, transform: `translate(${sway * 0.3 + 26}px,${up * 26}px) scale(1.35) rotate(-10deg)`, offset: 0.2 }, { opacity: 1, transform: `translate(${sway * 0.7 + 34}px,${up * 58}px) scale(1.1) rotate(8deg)`, offset: 0.65 }, { opacity: 0, transform: `translate(${sway + 40}px,${up * 96}px) scale(1) rotate(0deg)` }],
    { duration: 1700, easing: 'ease-out' }).onfinish = () => d.remove();
}
// a guess is on its way: a dotted line from the guesser's picture to the tile, and a bright dot that runs along it
let aimGen = 0;
function aimLine(a, b) {
  const svg = $('aim'), gen = ++aimGen;
  svg.setAttribute('class', '');
  svg.replaceChildren();
  const none = { end() {} };
  if (!canAnim() || calm() || !a || !b || !a.width || !b.width) return none;
  const x1 = a.left + a.width / 2, y1 = a.top + a.height / 2, x2 = b.left + b.width / 2, y2 = b.top + b.height / 2;
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const r1 = a.width / 2 + 5, r2 = Math.max(17, b.width * 0.5) + 6;
  if (len < r1 + r2 + 12) return none;
  const ux = dx / len, uy = dy / len;
  const sx = x1 + ux * r1, sy = y1 + uy * r1, ex = x2 - ux * r2, ey = y2 - uy * r2;
  // bowed a little, so it reads as a throw and not as a ruler
  const k = Math.min(54, len * 0.16) * (dx >= 0 ? 1 : -1), cx = (sx + ex) / 2 + uy * k, cy = (sy + ey) / 2 - ux * k;
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
  const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '3.5'); dot.setAttribute('cx', sx); dot.setAttribute('cy', sy);
  svg.append(p, dot);
  const L = p.getTotalLength(), D = clamp(150 + L * 0.45, 200, 380), t0 = performance.now();
  p.animate([{ opacity: 0 }, { opacity: 0.85 }], { duration: 220, easing: 'ease-out' });
  p.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -8 }], { duration: 420, iterations: Infinity });
  (function step(now) {
    if (gen !== aimGen || !dot.isConnected) return;
    const f = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - f, 3), q = p.getPointAtLength(L * e);
    dot.setAttribute('cx', q.x.toFixed(1)); dot.setAttribute('cy', q.y.toFixed(1));
    if (f < 1) requestAnimationFrame(step); else dot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
  })(t0);
  return {
    end(ok) {
      if (gen !== aimGen) return;
      svg.setAttribute('class', ok ? 'ok' : 'no');
      setTimeout(() => { if (gen === aimGen) svg.setAttribute('class', (ok ? 'ok' : 'no') + ' bye'); }, 240);
      setTimeout(() => { if (gen === aimGen) svg.replaceChildren(); }, 600);
    },
  };
}
// the inner ring of the dial behind the table clicks round one notch, like a lock, each time a tile is cracked
let dialAt = 0;
function dialNotch() { const d = document.querySelector('.dial.b'); if (!d || calm()) return; dialAt -= 30; d.style.rotate = dialAt + 'deg'; }
// dust in the lamplight
(function motes() {
  const box = $('motes'); if (!box || calm()) return;
  let h = '';
  for (let i = 0; i < 14; i++) {
    const d = 15 + Math.random() * 16;
    h += `<i class="mote" style="left:${(4 + Math.random() * 92).toFixed(1)}%;top:${(12 + Math.random() * 70).toFixed(1)}%;--d:${d.toFixed(1)}s;--dl:${(-Math.random() * d).toFixed(1)}s;--dx:${((Math.random() - 0.5) * 70).toFixed(0)}px;--o:${(0.2 + Math.random() * 0.4).toFixed(2)};scale:${(0.6 + Math.random() * 0.9).toFixed(2)}"></i>`;
  }
  box.innerHTML = h;
})();
// it is your turn and the page is in the background: the tab's title says so until you come back
let attnT = 0;
function attention(on) {
  clearInterval(attnT); attnT = 0;
  if (!on || document.visibilityState === 'visible') { document.title = T('title'); return; }
  let k = 0;
  const tk = () => { document.title = (k++ % 2 ? '○ ' : '● ') + T('yourTurn'); };
  tk(); attnT = setInterval(tk, 1100);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') attention(false); });
