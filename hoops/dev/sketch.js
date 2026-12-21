// node hoops/dev/sketch.js <out.png> [--only=id,id | --ch=chapter] [--cols=3] : plain line drawings of courts with some of the throws that score,
// both players' (blue: left, red: right), straight from the physics (no build, no art). For designing courts.
'use strict';
const { P, period, at, stand, target } = require('../tests/lib.js'), { LEVELS } = require('../src/levels.js');
const { chromium } = require('playwright');
const arg = k => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const only = arg('only') ? arg('only').split(',') : null, ch = arg('ch'), cols = +(arg('cols') || 3), out = process.argv[2];
const COL = { wall: '#8a7b6a', jelly: '#ff9fc0', pad: '#ffb02e', ice: '#9fdcff', honey: '#e0a020', belt: '#666', glass: '#bfe8f5', crate: '#b98545', gate: '#7a8cff', button: '#ff5a5a', spike: '#d22', bumper: '#ff7ad0', bomb: '#333', balloon: '#ff7a59', flip: '#8f5bff', cookie: '#c98a3c', brick: '#c0533b', gear: '#7d8894', critter: '#6cc18a', glove: '#e23c3c', lamp: '#ffd23a', paint: '#b7b7e8', lid: '#888' };
const n = v => (+v).toFixed(1), D = 180 / Math.PI;
function svg(L) {
  const w0 = new P.World(L), s = [], T = period(L), c = p => COL[p.mat] || '#999';
  w0.parts.forEach(p => {
    const d = p.d, o = p.solid === false ? 0.3 : 1, st = `fill="${c(p)}" opacity="${o}"`;
    if (p.t === 'zone') s.push(`<rect x="${n(p.x - d.w / 2)}" y="${n(p.y - d.h / 2)}" width="${d.w}" height="${d.h}" fill="${d.drag ? '#ffb3da' : d.slow ? '#b9a5ff' : '#7fd3ff'}" opacity="${o * 0.25}"/>`);
    else if (p.t === 'pool') s.push(`<rect x="${n(p.x - d.w / 2)}" y="${n(p.y - d.h / 2)}" width="${d.w}" height="${d.h}" fill="#3aa0e8" opacity=".5"/>`);
    else if (p.t === 'box' || p.t === 'button') s.push(`<rect x="${-p.hw}" y="${-p.hh}" width="${2 * p.hw}" height="${2 * p.hh}" rx="${Math.min(p.rc, p.hw, p.hh)}" transform="translate(${n(p.x)} ${n(p.y)}) rotate(${n(p.a * D)})" ${st} ${d.one ? 'stroke="#0a0" stroke-width="4" stroke-dasharray="8 6"' : ''}/>`);
    else if (p.t === 'bar') s.push(`<line x1="${n(p.ax)}" y1="${n(p.ay)}" x2="${n(p.bx)}" y2="${n(p.by)}" stroke="${c(p)}" stroke-width="${p.rc * 2}" stroke-linecap="round" opacity="${o}"/>`);
    else if (p.t === 'pipe') s.push(`<polyline points="${d.pts.map(v => v.join(',')).join(' ')}" fill="none" stroke="#3fae6a" stroke-width="${p.rc * 2}" stroke-linejoin="round" opacity=".6"/>`);
    else if (p.t === 'ring') { const a = -(d.a0 || 0) / D; s.push(`<ellipse cx="${n(p.x)}" cy="${n(p.y)}" rx="12" ry="${p.rc}" transform="rotate(${n(a * D)} ${n(p.x)} ${n(p.y)})" fill="none" stroke="#ff8a00" stroke-width="7"/><line x1="${n(p.x)}" y1="${n(p.y)}" x2="${n(p.x + Math.cos(a) * 70)}" y2="${n(p.y + Math.sin(a) * 70)}" stroke="#ff8a00" stroke-width="4"/>`); }
    else { if (p.t === 'magnet') s.push(`<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${d.range || 260}" fill="none" stroke="#a55" stroke-dasharray="6 8"/>`); s.push(`<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${p.rc}" ${p.t === 'bubble' || p.t === 'portal' || p.t === 'sizer' || p.t === 'split' || p.t === 'carry' || p.t === 'star' ? 'fill="none" stroke="#48c" stroke-width="5"' : st}/>`); if (p.t !== 'circle' && p.t !== 'bumper') s.push(`<text x="${n(p.x)}" y="${n(p.y + 7)}" font-size="20" text-anchor="middle">${p.t}</text>`); if (p.t === 'bubble') s.push(`<circle cx="${n(p.x + (d.dx || 0))}" cy="${n(p.y + (d.dy == null ? -300 : d.dy))}" r="${p.rc}" fill="none" stroke="#48c" stroke-dasharray="4 6"/>`); }
    if (d.move) s.push(d.move.loop || d.move.eight ? `<ellipse cx="${n(p.cx)}" cy="${n(p.cy)}" rx="${Math.abs(d.move.dx || 1)}" ry="${Math.abs(d.move.dy || 1)}" fill="none" stroke="#000" opacity=".3" stroke-dasharray="4 6"/>` : `<line x1="${n(p.cx - (d.move.ease === 'punch' ? 0 : d.move.dx || 0))}" y1="${n(p.cy - (d.move.ease === 'punch' ? 0 : d.move.dy || 0))}" x2="${n(p.cx + (d.move.dx || 0))}" y2="${n(p.cy + (d.move.dy || 0))}" stroke="#000" opacity=".35" stroke-dasharray="4 6"/>`);
  });
  if (w0.big) s.push(`<circle cx="${w0.big.x}" cy="${w0.big.y}" r="${w0.big.r}" fill="#ffd" stroke="#333" stroke-width="4"/>`);
  w0.hoops.forEach(h => { const cs = Math.cos(h.ang), sn = Math.sin(h.ang), m = h.d.move; if (m) s.push(m.loop || m.eight ? `<ellipse cx="${h.d.x}" cy="${h.d.y}" rx="${Math.abs(m.dx || 1)}" ry="${Math.abs(m.dy || 1)}" fill="none" stroke="#f40" opacity=".4" stroke-dasharray="4 6"/>` : `<line x1="${h.d.x - (m.dx || 0)}" y1="${h.d.y - (m.dy || 0)}" x2="${h.d.x + (m.dx || 0)}" y2="${h.d.y + (m.dy || 0)}" stroke="#f40" opacity=".5" stroke-dasharray="4 6"/>`);
    s.push(`<line x1="${n(h.x - h.rim * cs)}" y1="${n(h.y - h.rim * sn)}" x2="${n(h.x + h.rim * cs)}" y2="${n(h.y + h.rim * sn)}" stroke="${h.d.for == null ? '#f40' : h.d.for ? '#d33' : '#27d'}" stroke-width="9" stroke-linecap="round" ${h.lock ? 'stroke-dasharray="6 10"' : ''}/><line x1="${n(h.x)}" y1="${n(h.y)}" x2="${n(h.x - 40 * sn * (h.flip ? -1 : 1))}" y2="${n(h.y + 40 * cs * (h.flip ? -1 : 1))}" stroke="#f40" stroke-width="2"/>`); if (h.side) s.push(`<line x1="${h.x + h.side * (h.rim + 14)}" y1="${h.y - 110}" x2="${h.x + h.side * (h.rim + 14)}" y2="${h.y + 8}" stroke="#555" stroke-width="12"/>`); });
  let tot = [0, 0], N = 0;
  [0, 1].forEach(i => {
    if (!L[i ? 'p2' : 'p1']) return; const paths = [];
    (T ? [0, T / 3, T * 2 / 3] : [0]).forEach(t0 => {
      const w = at(w0, t0), st = stand(w, L, i);
      for (let a = 0; a < 16; a++) for (let p = 0; p < 12; p++) {
        const v = P.throwOf(L, st, st.side, st.aim[0] + (st.aim[1] - st.aim[0]) * (a + 0.5) / 16, p / 11), o = L.ball === 'flap' ? { auto: [250, 360, 470][(a + p) % 3] } : null; N++;
        const r = w.tryShot(i, v.x, v.y, v.vx, v.vy, 4.2, null, o); if (!r.hit) continue; tot[i]++;
        const way = [], c = w.clone(), b = c.throwBall(i, v.x, v.y, v.vx, v.vy, o); for (let k = 0; k < r.t * 240; k++) { c.events.length = 0; c.step(); if (k % 10 === 0) { const q = c.balls.find(e => Math.floor(e.id) === Math.floor(b.id)) || b; way.push(n(q.x) + ',' + n(q.y)); } }
        paths.push(way);
      }
    });
    const step = Math.max(1, Math.floor(paths.length / 9)); paths.filter((_, k) => k % step === 0).slice(0, 10).forEach(w => s.push(`<polyline points="${w.join(' ')}" fill="none" stroke="${i ? '#e0453a' : '#2368d8'}" stroke-width="3" opacity=".55"/>`));
    const st = stand(w0, L, i, 0); s.push(`<circle cx="${n(st.x)}" cy="${n(st.y - 26)}" r="26" fill="${i ? '#f98' : '#8bf'}"/><circle cx="${n(P.holdPos(st, st.side).x)}" cy="${n(P.holdPos(st, st.side).y)}" r="26" fill="none" stroke="#e80" stroke-width="4"/>`);
    st.aim.forEach(a => s.push(`<line x1="${n(st.x)}" y1="${n(st.y - 70)}" x2="${n(st.x + Math.cos(a / D) * 90)}" y2="${n(st.y - 70 - Math.sin(a / D) * 90)}" stroke="#000" opacity=".3" stroke-width="3"/>`));
  });
  const half = N / 2 || 1;
  return `<div><h3>${L.id} · ${L.name.zh} · ${L.kind} <small>${(tot[0] / half * 100).toFixed(1)}% ${(tot[1] / half * 100).toFixed(1)}%${T ? ' T ' + T.toFixed(1) : ''}</small></h3><svg viewBox="0 0 1280 720">${s.join('')}</svg></div>`;
}
(async () => {
  const L = LEVELS.filter(l => only ? only.includes(l.id) : ch ? l.ch === ch : true), W = Math.round(1560 / cols);
  const html = `<style>body{margin:8px;font:14px sans-serif;display:grid;align-content:start;grid-template-columns:repeat(${cols},${W}px);gap:8px;width:1600px}h3{margin:0 0 2px;font-size:15px}svg{background:#fbf7ee;width:${W}px;display:block;border:1px solid #999}</style>` + L.map(svg).join('');
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); await pg.setContent(html); await pg.screenshot({ path: out, fullPage: true }); await b.close(); console.log(L.length, 'courts ->', out);
})();
