// ===== 沉岛 Moontide · the board =====
// A stack of layers kept alive between updates: the sea (drawn once), drifting light on the water, the surf, the island (it only
// changes when a tile sinks), the lighthouses and their beams, and on top the pieces, which glide to their new places while
// events add effects. The layers are separate SVGs so that a moving piece never makes the browser repaint the island.
(function (G) {
  'use strict';
  const MT = G.MT, A = G.MTArt;
  const S = 10, H = Math.sqrt(3) * S, NS = 'http://www.w3.org/2000/svg';
  const XY = MT.CELLS.map(c => ({ x: 1.5 * S * c.q, y: H * (c.r + c.q / 2) }));
  const VB = [-101, -118, 202, 232];
  const f = n => +n.toFixed(2);
  const hexPath = (s, x, y) => { let d = ''; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; d += (k ? 'L' : 'M') + f(x + s * Math.cos(a)) + ' ' + f(y + s * Math.sin(a)); } return d + 'Z'; };
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  // tiles are painted back to front: the far ones first
  const RANK = []; MT.CELLS.map((c, i) => i).sort((a, b) => XY[a].y - XY[b].y || XY[a].x - XY[b].x).forEach((c, k) => { RANK[c] = k; });
  const inHex = (dx, dy, R) => Math.abs(dy) <= R * 0.8660254 && 1.7320508 * Math.abs(dx) + Math.abs(dy) <= 1.7320508 * R;

  // where things sit inside a hex: x, y and how big (a piece alone on a tile is drawn larger)
  const LAND_SLOTS = { 1: [[0, 0.5, 1.28]], 2: [[-3.9, 0.8, 1.08], [3.9, 0.8, 1.08]], 3: [[-4.1, 2.3, 1], [4.1, 2.3, 1], [0, -3.3, 1]] };
  const SWIM_ALONE = { 1: [[0, 0, 1.18]], 2: [[-3.8, 0.4, 1.04], [3.8, 0.4, 1.04]], 3: [[-4, 2, 1], [4, 2, 1], [0, -3.4, 1]], 4: [[-4, -2.6, 1], [4, -2.6, 1], [-4, 3, 1], [4, 3, 1]], 5: [[-4.4, -2.6, 1], [4.4, -2.6, 1], [-4.4, 3, 1], [4.4, 3, 1], [0, 0, 1]], 6: [[-5, -2.4, 1], [0, -4, 1], [5, -2.4, 1], [-5, 3, 1], [0, 4.4, 1], [5, 3, 1]] };
  const SAFE_SLOTS = [[-4.3, 1.4], [4.3, 1.4], [-6.3, 2.5], [6.3, 2.5], [-3, 3.5], [3, 3.5], [-7.8, 3.9], [7.8, 3.9], [-5, 4.6], [5, 4.6], [0, 4.4]];
  const SWIM_BOAT = [[-5.2, -5.2], [5.2, -5.2], [0, -6.4], [-7.6, -1.2], [7.6, -1.2], [-6, 5.8], [6, 5.8]];
  const CRTRACE = { shark: '#bcd7e6', oct: '#f29ad6', crab: '#ffab6e' };

  function create(host, o) {
    o = o || {};
    const div = c => { const e = document.createElement('div'); e.className = c; return e; };
    const wrap = div('bwrap'), zoomer = div('bzoom'), fit = div('bfit');
    wrap.appendChild(zoomer); zoomer.appendChild(fit); host.appendChild(wrap);
    const L = {};
    const layer = (cls, names) => {
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', VB.join(' ')); s.setAttribute('class', 'bl ' + cls); s.setAttribute('aria-hidden', 'true');
      s.innerHTML = names.map(k => `<g class="L-${k}"></g>`).join('');
      for (const k of names) L[k] = s.querySelector('.L-' + k);
      fit.appendChild(s);
      return s;
    };
    layer('bl-sea', ['sea']);
    const water = div('bwater'); fit.appendChild(water);
    layer('bl-surf', ['surf']);
    layer('bl-land', ['shadow', 'shallow', 'reefs', 'tiles']);
    layer('bl-beam', ['beams']);
    layer('bl-lh', ['lh']);
    const svg = layer('board', ['hl', 'trace', 'hov', 'boats', 'cr', 'isl', 'sel', 'fx']);
    svg.removeAttribute('aria-hidden'); svg.setAttribute('aria-label', 'board');
    const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
    const place = (el, x, y, extra) => { el.style.transform = `translate(${f(x)}px, ${f(y)}px)${extra || ''}`; };

    // the whole board keeps its shape and sits in the middle of the stage; --u is one board unit in pixels
    function layout() {
      const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
      const u = Math.min(w / VB[2], h / VB[3]);
      fit.style.width = f(VB[2] * u) + 'px'; fit.style.height = f(VB[3] * u) + 'px';
      fit.style.left = f((w - VB[2] * u) / 2) + 'px'; fit.style.top = f((h - VB[3] * u) / 2) + 'px';
      fit.style.setProperty('--u', u.toFixed(3) + 'px');
      clampPan(); applyZoom();
    }

    // ---------- the sea, the grid, the light on the water and the lighthouses (drawn once) ----------
    let seaD = '', gridD = '';
    for (let i = 0; i < MT.N; i++) { seaD += hexPath(10.4, XY[i].x, XY[i].y); gridD += hexPath(9.55, XY[i].x, XY[i].y); }
    L.sea.innerHTML = A.defs() +
      `<path d="${seaD}" transform="translate(0 2.2)" fill="none" stroke="#01080d" stroke-opacity=".5" stroke-width="5" stroke-linejoin="round"/>` +
      `<path d="${seaD}" fill="none" stroke="#0a2a37" stroke-width="3.4" stroke-linejoin="round"/>` +
      `<path d="${seaD}" fill="none" stroke="#d3ac63" stroke-opacity=".5" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<path d="${seaD}" fill="url(#gSea)"/><path d="${seaD}" fill="url(#gSeaDeep)"/><path d="${seaD}" fill="url(#pWave)"/>` +
      `<ellipse cx="44" cy="-66" rx="74" ry="50" fill="url(#gMoonGlow)"/>` +
      `<path class="grid" d="${gridD}" fill="none" stroke="#c8f0f4" stroke-opacity=".07" stroke-width=".45"/>`;
    const pct = (x, y) => `left:${f((x - VB[0]) / VB[2] * 100)}%;top:${f((y - VB[1]) / VB[3] * 100)}%`;
    water.innerHTML = '<i class="w1"></i><i class="w2"></i><i class="mp"></i>' +
      [[-60, -40], [52, 30], [-20, 70], [70, -20], [-75, 40], [18, -84], [-40, 86], [78, 52], [30, -40], [-52, 4], [8, 52], [60, -60]].map(([x, y], k) => `<b style="${pct(x, y)};animation-delay:-${(k * 1.3 % 7).toFixed(1)}s"></b>`).join('');
    L.beams.innerHTML = MT.CORNERS.map((c, k) => `<g transform="translate(${XY[c].x} ${f(XY[c].y + 2 + A.LAMP_Y)})"><g class="beam" style="animation-delay:-${k * 1.7}s">${A.beam(27)}</g></g>`).join('');
    L.lh.innerHTML = MT.CORNERS.map(c => `<g class="lhs" transform="translate(${XY[c].x} ${f(XY[c].y + 2)})">${A.lighthouse()}<circle class="lamp" cx="0" cy="${A.LAMP_Y}" r="5.6" fill="url(#gLamp)"/></g>`).join('');

    // ---------- live pieces ----------
    const els = { tiles: new Map(), reefs: new Map(), boats: new Map(), isl: new Map(), cr: new Map() };
    const heading = new Map();   // boat id → degrees, from its last move
    const facing = new Map();    // shark id → -1 when it last swam to the left
    let V = null, lastN = -1, landKey = '';
    const late = new Map();      // pieces that just came out from under a tile: they appear once it has gone under (key → delay in ms)
    let held = null;             // a piece just dropped on its target: it stays there until the move comes back
    const lift = (v, i) => (v && v.k[i] === 'L' ? A.EH[v.el[i]] || 0 : 0);
    const P = i => ({ x: XY[i].x, y: XY[i].y - lift(V, i) });   // the middle of a cell as it looks: a tile's top face is raised

    function tileEl(i, el, intro) {
      const g = mk('g', { class: 'tile e' + el, 'data-c': i });
      g._rank = RANK[i];
      let ref = null;
      for (const ch of L.tiles.children) if (ch._rank > g._rank) { ref = ch; break; }
      L.tiles.insertBefore(g, ref);
      g.innerHTML = `<g class="face${intro ? ' rise' : ''}"${intro ? ` style="animation-delay:${MT.CELLS[i].d * 80 + (i % 3) * 30}ms"` : ''}>${A.tile(el, i)}</g>`;
      place(g, XY[i].x, XY[i].y);
      return g;
    }
    function boatPos(v, b) {
      if (!b.dock) return { x: XY[b.at].x, y: XY[b.at].y + 1.2, s: 1 };
      // tied up at a lighthouse: small, beside the rock
      const docked = v.boats.filter(y => y.dock && y.at === b.at).sort((a, c) => a.id - c.id);
      const k = docked.indexOf(b), p = XY[b.at];
      const inward = Math.atan2(-p.y, -p.x);
      const a = inward + (k % 2 ? -1 : 1) * (1.15 + 0.42 * (k >> 1));
      return { x: p.x + 10.5 * Math.cos(a), y: p.y + 3 + 8 * Math.sin(a), s: 0.55 };
    }
    // where each islander goes
    function islPos(v) {
      const out = new Map(), by = new Map();
      const add = (key, x) => { if (!by.has(key)) by.set(key, []); by.get(key).push(x); };
      for (const x of v.isl) {
        if (x.st === 'land') add('L' + x.at, x);
        else if (x.st === 'boat') add('B' + x.b, x);
        else if (x.st === 'swim') add('W' + x.at, x);
        else if (x.st === 'safe') add('H' + x.at, x);
      }
      for (const [key, xs] of by) {
        xs.sort((a, b) => a.id - b.id);
        const t = key[0], id = +key.slice(1);
        if (t === 'L') { const sl = LAND_SLOTS[Math.min(3, xs.length)] || LAND_SLOTS[3], up = lift(v, id); xs.forEach((x, k) => { const s = sl[k % sl.length]; out.set(x.id, { x: XY[id].x + s[0], y: XY[id].y + s[1] - up, m: 'land', s: s[2] }); }); }
        else if (t === 'B') {
          const b = v.boats.find(y => y.id === id); if (!b) continue;
          const p = boatPos(v, b), h = (heading.get(b.id) || 0) * Math.PI / 180;
          xs.forEach((x, k) => { const sx = A.SEATS[k] * p.s; out.set(x.id, { x: p.x + sx * Math.cos(h), y: p.y - 0.6 + sx * Math.sin(h), m: 'boat', s: 0.92 * p.s }); });
        } else if (t === 'W') {
          const hasBoat = v.boats.some(b => !b.dock && b.at === id);
          const sl = hasBoat ? SWIM_BOAT : (SWIM_ALONE[xs.length] || SWIM_ALONE[6]);
          xs.forEach((x, k) => { const s = sl[k % sl.length]; out.set(x.id, { x: XY[id].x + s[0], y: XY[id].y + s[1], m: 'swim', s: s[2] || 1 }); });
        } else {
          // safe in a lighthouse: standing on its rock, either side of the tower
          const p = XY[id];
          xs.forEach((x, k) => { const s = SAFE_SLOTS[Math.min(k, SAFE_SLOTS.length - 1)]; out.set(x.id, { x: p.x + s[0], y: p.y + 2 + s[1], m: 'safe', s: 0.7 }); });
        }
      }
      return out;
    }
    function crPos(v, c) {
      const p = XY[c.at];
      if (c.k === 'crab') return { x: p.x, y: p.y - lift(v, c.at) };
      const others = v.cr.filter(y => y.at === c.at && y.k !== 'crab').sort((a, b) => a.id - b.id);
      const busy = v.boats.some(b => !b.dock && b.at === c.at) || v.isl.some(x => x.st === 'swim' && x.at === c.at);
      const k = others.indexOf(c);
      if (others.length === 1 && !busy) return { x: p.x, y: p.y };
      const sl = busy ? [[0, 5.4], [-6.4, 4.6], [6.4, 4.6]] : [[-4, 0], [4, 0.6], [0, -4]];
      const s = sl[k % sl.length];
      return { x: p.x + s[0], y: p.y + s[1], sm: busy };
    }
    const crExtra = (c, p) => (p.sm ? ' scale(.82)' : '');
    const lateCls = (key, prev) => (late.has(key) ? ' late' : prev ? ' pop' : '');
    const lateStyle = key => (late.has(key) ? `animation-delay:${late.get(key)}ms` : '');

    function render(v, ui) {
      ui = ui || {};
      const prev = V; V = v;
      const me = v.me, soft = !!prev && !reduced();
      // tiles
      for (let i = 0; i < MT.N; i++) {
        const land = v.k[i] === 'L';
        const e = els.tiles.get(i);
        if (land && !e) els.tiles.set(i, tileEl(i, v.el[i], !prev && !reduced()));
        else if (!land && e) { e.remove(); els.tiles.delete(i); }
      }
      // the shallows, the island's shadow on the water, and the surf round it
      const key = v.k.join('');
      if (landKey !== key) {
        landKey = key;
        let sh = '', s2 = '', fo = '', f2 = '', bd = '';
        for (let i = 0; i < MT.N; i++) if (v.k[i] === 'L') { const x = XY[i].x, y = XY[i].y; sh += hexPath(15.6, x, y); s2 += hexPath(12.9, x, y); fo += hexPath(11.5, x, y); f2 += hexPath(12.7, x, y); bd += hexPath(10.6, x, y); }
        L.shallow.innerHTML = sh ? `<path d="${sh}" fill="#3fb3b0" fill-opacity=".13"/><path d="${s2}" fill="#58d0c6" fill-opacity=".15"/>` : '';
        L.shadow.innerHTML = bd ? `<path d="${bd}" transform="translate(-2.2 3.4)" fill="#021018" fill-opacity=".5" filter="url(#fSoft)"/>` : '';
        L.surf.innerHTML = fo ? `<path class="s2" d="${f2}" fill="#e9fbff"/><path class="s1" d="${fo}" fill="#f4feff"/>` : '';
      }
      // reefs
      for (let i = 0; i < MT.N; i++) {
        const isR = v.k[i] === 'F', e = els.reefs.get(i);
        if (isR && !e) { const g = mk('g', { class: 'reef' + lateCls('r' + i, false), style: lateStyle('r' + i) }, L.reefs); g.innerHTML = A.reef(i); place(g, XY[i].x, XY[i].y); els.reefs.set(i, g); }
        else if (!isR && e) { e.remove(); els.reefs.delete(i); }
      }
      // boats
      const bIds = new Set(v.boats.map(b => b.id));
      for (const [id, e] of els.boats) if (!bIds.has(id) && !e.ghost) { e.g.remove(); els.boats.delete(id); }
      for (const b of v.boats) {
        let e = els.boats.get(b.id);
        if (!e) {
          const g = mk('g', { class: 'boat' + lateCls('b' + b.id, prev), style: lateStyle('b' + b.id) }, L.boats);
          const inner = mk('g', { class: 'hull' }, g); inner.innerHTML = `<g class="float">${A.boat()}</g>`;
          e = { g, inner }; els.boats.set(b.id, e);
          if (!heading.has(b.id)) heading.set(b.id, b.dock ? 0 : (b.id * 47) % 360 > 180 ? 180 : 0);
        }
        const p = boatPos(v, b);
        e.x = p.x; e.y = p.y; e.ex = ` scale(${p.s})`;
        if (!e.anim) place(e.g, p.x, p.y, e.ex);
        e.inner.style.transform = `rotate(${heading.get(b.id) || 0}deg)`;
        e.g.classList.toggle('docked', !!b.dock);
      }
      // creatures
      const cIds = new Set(v.cr.map(c => c.id));
      for (const [id, e] of els.cr) if (!cIds.has(id) && !e.ghost) { e.g.remove(); els.cr.delete(id); }
      for (const c of v.cr) {
        let e = els.cr.get(c.id);
        if (!e) {
          const g = mk('g', { class: 'cr cr-' + c.k + lateCls('c' + c.id, prev), style: lateStyle('c' + c.id) }, L.cr);
          const inner = mk('g', { class: 'body' }, g);
          inner.innerHTML = `<g class="idle">${c.k === 'shark' ? A.shark() : c.k === 'oct' ? A.octopus() : A.crab()}</g>`;
          e = { g, inner, k: c.k }; els.cr.set(c.id, e);
        }
        const p = crPos(v, c);
        e.x = p.x; e.y = p.y; e.ex = crExtra(c, p);
        if (!e.anim) place(e.g, p.x, p.y, e.ex);
        e.inner.style.transform = facing.get(c.id) === -1 ? 'scaleX(-1)' : '';
        e.g.classList.toggle('dim', !!(ui.glow && ui.glow.c && ui.glow.c.length && !ui.glow.c.includes(c.id)));
      }
      // islanders
      const pos = islPos(v);
      for (const [id, e] of els.isl) if (!pos.has(id) && !e.ghost) { e.g.remove(); els.isl.delete(id); }
      for (const x of v.isl) {
        const p = pos.get(x.id); if (!p) continue;
        let e = els.isl.get(x.id);
        const num = x.v || 0;
        const look = p.m === 'swim' ? 'swim' : 'tok';
        if (!e) { const g = mk('g', { class: 'isl s' + x.s + (prev ? ' drop' : '') }, L.isl); e = { g, look: '', num: -1, s: x.s }; els.isl.set(x.id, e); if (prev) setTimeout(() => g.classList.remove('drop'), 700); }
        if (e.look !== look || e.num !== num) {
          // someone going into the water (or out of it) changes their look once they get there
          const wait = soft && e.look && e.look !== look ? 300 : 0;
          e.look = look; e.num = num;
          const paint = () => { e.lt = 0; e.g.innerHTML = `<g class="lift">${e.look === 'swim' ? A.swimmer(e.s, e.num) : A.islander(e.s, e.num)}</g>`; };
          clearTimeout(e.lt);
          if (wait) e.lt = setTimeout(paint, wait); else paint();
        }
        e.ox = e.x; e.oy = e.y; e.x = p.x; e.y = p.y; e.m = p.m;
        e.ex = p.s !== 1 ? ` scale(${f(p.s)})` : '';
        if (!e.anim) place(e.g, p.x, p.y, e.ex);
        e.g.classList.toggle('mine', x.s === me);
        e.g.classList.toggle('safe', p.m === 'safe');
        e.g.classList.toggle('picked', !!(ui.sel && ui.sel.p === 'i' && ui.sel.id === x.id));
      }
      for (const [id, e] of els.boats) e.g.classList.toggle('picked', !!(ui.sel && ui.sel.p === 'b' && ui.sel.id === id));
      for (const [id, e] of els.cr) e.g.classList.toggle('picked', !!(ui.sel && ui.sel.p === 'c' && ui.sel.id === id));
      late.clear();
      // highlights: where the selected piece can go, which tiles can sink
      let hl = '';
      if (ui.sinkable) for (const i of ui.sinkable) { const q = P(i); hl += `<path class="hl-sink${ui.pick === i ? ' on' : ''}" d="${hexPath(9.2, q.x, q.y)}"/>`; }
      if (ui.pick >= 0 && ui.sinkable) { const q = P(ui.pick); hl += `<g class="hl-pick" style="transform:translate(${f(q.x)}px,${f(q.y)}px)"><path d="M0 -4.6 V1.6 M-2.8 -1 L0 1.8 L2.8 -1" /><path class="w" d="M-5 4.6 q1.25 -1.3 2.5 0 t2.5 0 t2.5 0 t2.5 0"/></g>`; }
      if (ui.targets) for (const t of ui.targets) {
        const i = typeof t === 'number' ? t : t.c, k = typeof t === 'number' ? '' : t.k || '', q = P(i);
        hl += `<g class="hl-tgt ${k}" data-c="${i}" style="transform:translate(${f(q.x)}px,${f(q.y)}px)"><path d="${hexPath(8.8, 0, 0)}"/><circle r="1.7"/></g>`;
      }
      if (ui.place) for (const i of ui.place) { const q = P(i); hl += `<g class="hl-place${v.k[i] === 'L' ? ' land' : ''}" style="transform:translate(${f(q.x)}px,${f(q.y)}px)"><path d="${hexPath(8.6, 0, 0)}"/></g>`; }
      // pieces you can pick up now glow softly
      if (ui.glow) {
        for (const id of ui.glow.i || []) { const p = pos.get(id); if (p) hl += `<circle class="hl-glow" cx="${f(p.x)}" cy="${f(p.y)}" r="${f(4.9 * (p.s || 1))}"/>`; }
        for (const id of ui.glow.b || []) { const b = v.boats.find(y => y.id === id); if (b) { const p = boatPos(v, b); hl += `<ellipse class="hl-glow" cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(10.4 * p.s)}" ry="${f(5.6 * p.s)}"/>`; } }
        for (const id of ui.glow.c || []) { const c = v.cr.find(y => y.id === id); if (c) { const p = crPos(v, c); hl += `<circle class="hl-glow cr" cx="${f(p.x)}" cy="${f(p.y)}" r="8.2"/>`; } }
      }
      if (L.hl._h !== hl) { L.hl._h = hl; L.hl.innerHTML = hl; }
      // the cells a tap does something on: for the pointer cursor and the hover outline on a computer
      const hot = new Set();
      for (const t of ui.targets || []) hot.add(typeof t === 'number' ? t : t.c);
      for (const i of ui.sinkable || []) hot.add(i);
      for (const i of ui.place || []) hot.add(i);
      if (ui.glow) {
        for (const id of ui.glow.i || []) { const x = v.isl.find(y => y.id === id); if (x) { const b = x.st === 'boat' ? v.boats.find(y => y.id === x.b) : null; hot.add(b ? b.at : x.at); } }
        for (const id of ui.glow.b || []) { const b = v.boats.find(y => y.id === id); if (b) hot.add(b.at); }
        for (const id of ui.glow.c || []) { const c = v.cr.find(y => y.id === id); if (c) hot.add(c.at); }
      }
      hotCells = hot; paintHover();
      // the selected piece: a ring that follows it
      let sel = '';
      if (ui.sel) {
        let p = null, r = 8.4;
        if (ui.sel.p === 'i') { p = pos.get(ui.sel.id); if (p) r = 4.7 * (p.s || 1); }
        else if (ui.sel.p === 'b') { const b = v.boats.find(y => y.id === ui.sel.id); if (b) { p = boatPos(v, b); r = 9.6 * p.s; } }
        else if (ui.sel.p === 'c') { const c = v.cr.find(y => y.id === ui.sel.id); if (c) p = crPos(v, c); }
        if (p) sel = `<g class="selring ${ui.sel.p}" style="transform:translate(${f(p.x)}px,${f(p.y)}px)"><g class="si"><circle r="${f(r)}"/></g></g>`;
      }
      const sk = ui.sel ? ui.sel.p + ui.sel.id : '';
      if (L.sel._k !== sk || L.sel._h !== sel) {
        // same piece, new place: move the ring along; a new piece: the ring pops in
        const g0 = L.sel.firstChild;
        if (g0 && L.sel._k === sk && sel) g0.style.transform = sel.match(/transform:([^"]+)"/)[1];
        else L.sel.innerHTML = sel;
        L.sel._k = sk; L.sel._h = sel;
      }
      L.sel.style.visibility = drag ? 'hidden' : '';
    }

    // ---------- effects ----------
    function fxEl(html, x, y, cls, ms) {
      const g = mk('g', { class: 'fx ' + (cls || '') }, L.fx);
      g.innerHTML = html; place(g, x, y);
      setTimeout(() => g.remove(), ms || 1400);
      return g;
    }
    const splash = (x, y, big) => fxEl(`<ellipse rx="2" ry="1" class="ring"/><ellipse rx="2" ry="1" class="ring r2"/>${[0, 1, 2, 3, 4, 5, 6].map(k => `<circle class="drop" r="${big ? 0.7 : 0.5}" style="--a:${k * 51 + 14}deg;--d:${4 + (k % 3) * 1.6 + (big ? 2 : 0)}px"/>`).join('')}`, x, y, 'splash' + (big ? ' big' : ''), 1100);
    const sparkle = (x, y) => fxEl(`<circle class="halo" r="3"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(k => `<path class="ray" d="M0 -2.6 L.5 -.5 L2.6 0 L.5 .5 L0 2.6 L-.5 .5 L-2.6 0 L-.5 -.5Z" style="--a:${k * 45}deg;--s:${k % 2 ? 0.7 : 1}"/>`).join('')}`, x, y, 'sparkle', 1300);
    const bubbles = (x, y) => fxEl([0, 1, 2, 3, 4, 5].map(k => `<circle class="bb" r="${f(0.5 + (k % 3) * 0.28)}" cx="${f(-4 + k * 1.7)}" cy="${f((k % 2) * 1.6)}" style="animation-delay:${k * 70}ms"/>`).join(''), x, y, 'bubbles', 1500);
    const foam = (x, y) => fxEl(`<path class="fm" d="${hexPath(9.4, 0, 0)}"/><path class="fm f2" d="${hexPath(9.4, 0, 0)}"/>`, x, y, 'foam', 1300);
    const ringAt = (x, y, col, r) => fxEl(`<circle class="pr" r="${r || 4.6}" style="stroke:${col}"/>`, x, y, 'pulse', 1000);
    function label(text, x, y, tone) {
      if (!text) return;
      const g = fxEl(`<g class="lab ${tone || ''}"><rect x="-10" y="-4.6" width="20" height="8" rx="4"/><text y="1.45" text-anchor="middle">${String(text).replace(/[<&]/g, '')}</text></g>`, x, y - 9, 'float', 2000);
      try { const w = g.querySelector('text').getComputedTextLength() + 6.4, r = g.querySelector('rect'); r.setAttribute('x', f(-w / 2)); r.setAttribute('width', f(w)); } catch (e) {}
    }
    function trace(pts, col) {
      if (reduced() || pts.length < 2) return;
      const p = mk('path', { class: 'trace', d: pts.map((q, k) => (k ? 'L' : 'M') + f(q.x) + ' ' + f(q.y)).join(''), stroke: col }, L.trace);
      setTimeout(() => p.remove(), 1500);
    }
    function hop(e, high) {
      const l = e && e.g.firstChild; if (!l || reduced()) return;
      try { l.animate([{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(${high ? -4.4 : -3}px) scale(1.1)`, offset: 0.45 }, { transform: 'translateY(0) scale(1)' }], { duration: 400, easing: 'ease-out' }); } catch (er) {}
    }
    function shake(k) {
      if (reduced()) return;
      k = k || 1;
      try { fit.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-3 * k}px,${2 * k}px)` }, { transform: `translate(${3 * k}px,${-1.5 * k}px)` }, { transform: `translate(${-2 * k}px,${-1.5 * k}px)` }, { transform: `translate(${1.5 * k}px,${1 * k}px)` }, { transform: 'translate(0,0)' }], { duration: 340, easing: 'ease-out' }); } catch (e) {}
    }
    function animPath(el, pts, ms, done) {
      if (!el || pts.length < 2 || reduced()) { if (done) done(); return; }
      const frames = pts.map(q => ({ transform: `translate(${f(q.x)}px, ${f(q.y)}px)${el.ex || ''}` }));
      el.anim = true;
      try {
        const an = el.g.animate(frames, { duration: ms * (pts.length - 1), easing: 'ease-in-out' });
        an.onfinish = () => { el.anim = false; if (done) done(); if (V) render(V, last.ui); };
      } catch (e) { el.anim = false; if (done) done(); }
    }
    // a piece leaves the board in its own way before it is taken away
    function ghost(map, id, cls, wait, ms) {
      const x = map.get(id); if (!x) return;
      x.ghost = true; map.delete(id);
      setTimeout(() => x.g.classList.add(cls), wait || 0);
      setTimeout(() => x.g.remove(), (wait || 0) + (ms || 900));
    }
    // before the new state is drawn: take hold of anything that's about to vanish so it can go out in style
    function pre(e, v) {
      if (e.k === 'sink') {
        const t = els.tiles.get(e.at);
        if (t) { els.tiles.delete(e.at); sinkTile(t, e); }
        if (e.boat) late.set('b' + e.boat, e.board && e.board.length ? 420 : 1350);
        if (e.cr) late.set('c' + e.cr, 1350);
        if (e.back === 'reef') late.set('r' + e.at, 1350);
        if (e.crabGone) ghost(els.cr, e.crabGone, 'sunk', 200, 900);
      } else if (e.k === 'cr' && e.grab) {
        ghost(els.boats, e.grab, 'sunk', SPEED_MS * Math.max(0, e.path.length - 1) + 420, 1100);
      } else if (e.k === 'cr' && e.eat && e.eat.length) {
        for (const id of e.eat) ghost(els.isl, id, 'eaten', SPEED_MS * Math.max(1, e.path.length - 1), 900);
      } else if (e.k === 'step' && e.p === 'b') {
        const a = XY[e.from], b = XY[e.to];
        let deg = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        const old = heading.get(e.id) || 0;
        while (deg - old > 180) deg -= 360; while (deg - old < -180) deg += 360;
        heading.set(e.id, deg);
      } else if (e.k === 'cr' && e.ck === 'shark' && e.path.length > 1) {
        const dx = XY[e.path[e.path.length - 1]].x - XY[e.path[0]].x;
        if (Math.abs(dx) > 1) facing.set(e.id, dx < 0 ? -1 : 1);
      } else if (e.k === 'end') {
        // the storm takes whoever is still out
        for (const x of v.isl) if (x.st === 'lost' && els.isl.has(x.id)) ghost(els.isl, x.id, 'swept', 250 + (x.id % 5) * 90, 1300);
      }
    }
    const SPEED_MS = 300;
    const pcol = s => (A.PC[s] || A.PC[3]).a;
    function post(e, v) {
      if (e.k === 'sink') {
        for (const id of e.fell || []) { const x = els.isl.get(id); if (x) setTimeout(() => splash(x.x, x.y), 330); }
      } else if (e.k === 'step') {
        const q = P(e.to);
        if (e.p === 'i') {
          const x = els.isl.get(e.id);
          if (x) { hop(x, e.res === 'swim'); if (x.ox != null) trace([{ x: x.ox, y: x.oy }, { x: x.x, y: x.y }], pcol(e.s)); }
          if (e.res === 'swim' && x) setTimeout(() => splash(x.x, x.y), 320);
          if (e.res === 'board') { const b = v.boats.find(y => !y.dock && y.at === e.to), be = b && els.boats.get(b.id); if (be) setTimeout(() => bump(be), 300); }
        } else {
          const b = els.boats.get(e.id);
          if (b) { b.g.classList.remove('rowing'); void b.g.getBoundingClientRect(); b.g.classList.add('rowing'); clearTimeout(b.rt); b.rt = setTimeout(() => b.g.classList.remove('rowing'), 800); }
          trace([{ x: XY[e.from].x, y: XY[e.from].y + 1.2 }, { x: XY[e.to].x, y: XY[e.to].y + 1.2 }], '#f2cf9c');
        }
        if (e.res === 'safe' || e.res === 'dock') { setTimeout(() => { sparkle(q.x, q.y - 6); ringAt(q.x, q.y + 2, '#ffe9a6', 9); }, 260); flashLamp(e.to); }
      } else if (e.k === 'cr') {
        const el = els.cr.get(e.id), pts = e.path.map(P), end = pts[pts.length - 1];
        if (pts.length > 1) trace(pts, CRTRACE[e.ck] || '#fff');
        if (el && e.ck === 'crab') el.g.classList.add('walk');
        animPath(el, pts, SPEED_MS, () => {
          if (el) el.g.classList.remove('walk');
          if (e.eat && e.eat.length) { fxEl(jaws(), end.x, end.y - 1, 'chomp', 900); splash(end.x, end.y, true); shake(1); }
          if (e.spared && e.spared.length) { fxEl(`<g class="sp"><g transform="scale(.7)">${A.buoy()}</g></g>`, end.x, end.y - 6, 'pop-fx', 1400); sparkle(end.x, end.y - 6); }
          if (e.grab) { const g = XY[e.gat]; fxEl(tentacles(), g.x, g.y, 'grab', 1300); fxEl('<circle class="wp" r="7"/><circle class="wp w2" r="4.4"/>', g.x, g.y + 1, 'whirl', 1300); setTimeout(() => { splash(g.x, g.y, true); bubbles(g.x, g.y); shake(0.7); }, 520); }
          if (e.pushed && e.pushed.length) { const pp = XY[e.push]; setTimeout(() => splash(pp.x, pp.y, true), 260); fxEl(`<g class="dust">${[0, 1, 2, 3, 4].map(k => `<circle r="1.4" style="--a:${k * 72 + 20}deg"/>`).join('')}</g>`, end.x, end.y + 2, 'puff', 900); if (el) bump(el); }
        });
      } else if (e.k === 'dol') {
        const x = els.isl.get(e.id);
        if (x && e.path.length > 1) {
          const pts = e.path.map(i => XY[i]);
          trace(pts, '#b5d3e6');
          animPath(x, pts.map((q, k) => (k === pts.length - 1 ? { x: x.x, y: x.y } : q)), 280);
          const d = fxEl(`<g class="dolph">${A.dolphin()}</g>`, pts[0].x, pts[0].y + 2, 'dolfx', 280 * e.path.length + 400);
          try { d.animate(pts.map(q => ({ transform: `translate(${q.x}px, ${q.y + 2.5}px)` })), { duration: 280 * (pts.length - 1), easing: 'ease-in-out', fill: 'forwards' }); } catch (er) {}
          pts.slice(1, -1).forEach((q, k) => setTimeout(() => splash(q.x, q.y), 280 * (k + 1)));
        }
        const end = XY[e.path[e.path.length - 1]];
        if (e.res === 'safe') { setTimeout(() => { sparkle(end.x, end.y - 6); ringAt(end.x, end.y + 2, '#ffe9a6', 9); }, 280 * e.path.length); flashLamp(e.path[e.path.length - 1]); }
        else setTimeout(() => splash(end.x, end.y), 280 * (e.path.length - 1));
      } else if (e.k === 'place') {
        const q = P(e.at); setTimeout(() => ringAt(q.x, q.y + 1, pcol(e.s), 5), 200);
      } else if (e.k === 'boat') {
        const q = XY[e.at]; setTimeout(() => splash(q.x, q.y + 1), 160);
      } else if (e.k === 'turn') {
        // whose turn it is: a ring runs out from each of their people
        if (v.isl.filter(x => x.s === e.s && MT.live(x)).length <= 7) for (const x of v.isl) if (x.s === e.s && MT.live(x)) { const el = els.isl.get(x.id); if (el) ringAt(el.x, el.y, pcol(e.s), 4.4 * (el.ex ? 1.15 : 1)); }
      }
    }
    function bump(e) {
      if (reduced()) return;
      try { e.inner.animate([{ transform: e.inner.style.transform || 'none' }, { transform: (e.inner.style.transform || '') + ' translateY(1px) scale(.95)' }, { transform: e.inner.style.transform || 'none' }], { duration: 260, easing: 'ease-out' }); } catch (er) {}
    }
    function flashLamp(cell) {
      const k = MT.CORNERS.indexOf(cell); if (k < 0) return;
      const g = L.lh.children[k]; if (!g) return;
      g.classList.remove('flash'); void g.getBoundingClientRect(); g.classList.add('flash');
      setTimeout(() => g.classList.remove('flash'), 1300);
    }
    const jaws = () => `<g class="jaws"><path class="ju" d="M-6 -1 Q0 -7 6 -1 L4.6 -1.6 L3.4 -.2 L2.2 -1.8 L1 -.2 L-.2 -1.9 L-1.4 -.2 L-2.6 -1.8 L-3.8 -.2 L-4.8 -1.6Z" fill="#f4f7f9" stroke="#1b2a33" stroke-width=".4"/><path class="jd" d="M-6 1 Q0 7 6 1 L4.6 1.6 L3.4 .2 L2.2 1.8 L1 .2 L-.2 1.9 L-1.4 .2 L-2.6 1.8 L-3.8 .2 L-4.8 1.6Z" fill="#f4f7f9" stroke="#1b2a33" stroke-width=".4"/></g>`;
    const tentacles = () => `<g class="tent">${[-1, 1].map(sx => [0, 1].map(k => `<path d="M${sx * (3 + k * 3)} 6 C${sx * (5 + k * 3)} 1 ${sx * (1 + k * 2)} -3 ${sx * (4 + k * 2)} -7" fill="none" stroke="#8f3a80" stroke-width="${2.3 - k * 0.4}" stroke-linecap="round"/><path d="M${sx * (3 + k * 3)} 6 C${sx * (5 + k * 3)} 1 ${sx * (1 + k * 2)} -3 ${sx * (4 + k * 2)} -7" fill="none" stroke="#d45cb6" stroke-width="${1.3 - k * 0.3}" stroke-linecap="round"/>`).join('')).join('')}</g>`;
    // a tile goes under where it stands (so it stays behind the tiles in front of it), and what was beneath it floats up
    function sinkTile(t, e) {
      const p = XY[e.at], h = A.EH[e.el] || 0;
      t.classList.add('ghost');
      const say = () => { if (o.label) label(o.label(e.back), p.x, p.y - 5, e.back || 'none'); };
      if (reduced()) { setTimeout(() => t.remove(), 250); setTimeout(say, 200); return; }
      const top = t.querySelector('.top');
      if (top) { const w = mk('g', { class: 'wash' }, top); w.innerHTML = A.drowned(); }
      const at = (dx, dy, extra) => `translate(${f(p.x + dx)}px,${f(p.y + dy)}px)${extra || ''}`;
      try {
        t.animate([{ transform: at(0, 0) }, { transform: at(-0.8, 0.2) }, { transform: at(0.8, 0.4) }, { transform: at(-0.6, 0.6) }, { transform: at(0.4, 0.8) }], { duration: 250 });
        t.animate([{ transform: at(0, 0.8), opacity: 1 }, { transform: at(0, h + 2.4, ' scale(.97,.9)'), opacity: 1, offset: 0.62 }, { transform: at(0, h + 4.6, ' scale(.9,.78)'), opacity: 0 }], { duration: 600, delay: 250, easing: 'cubic-bezier(.45,0,.8,.55)', fill: 'forwards' });
      } catch (er) {}
      setTimeout(() => { foam(p.x, p.y); bubbles(p.x, p.y + 1); }, 430);
      setTimeout(() => t.remove(), 900);
      setTimeout(() => { fxEl(`<g class="mdl">${A.medal(e.back || 'none')}</g>`, p.x, p.y - 1.5, 'medal', 1320); say(); }, 640);
    }

    // ---------- updates from the app ----------
    const last = { ui: null };
    function update(v, ui) {
      last.ui = ui;
      if (held && (held.evn !== v.evn || !ui || !ui.sel)) dropHeld();
      const fresh = (v.ev || []).filter(e => e.n > lastN);
      const animate = lastN >= 0 && fresh.length && fresh.length <= 10 && (fresh[0].n === lastN + 1 || fresh.length <= 3);
      if (animate) for (const e of fresh) pre(e, v);
      render(v, ui);
      if (animate) for (const e of fresh) post(e, v);
      if (v.ev && v.ev.length) lastN = Math.max(lastN, v.ev[v.ev.length - 1].n);
      else if (lastN < 0) lastN = 0;
    }
    function reset() {
      cancelDrag(); dropHeld();
      for (const m of Object.values(els)) { for (const e of m.values()) (e.g || e).remove(); m.clear(); }
      for (const k of ['tiles', 'reefs', 'boats', 'cr', 'isl', 'fx', 'hl', 'sel', 'trace']) L[k].innerHTML = '';
      L.hl._h = L.sel._h = L.sel._k = undefined; hotCells = new Set(); paintHover(); heading.clear(); facing.clear(); late.clear(); lastN = -1; V = null; landKey = '';
    }

    // ---------- taps, dragging a piece, pinch to zoom, drag to pan ----------
    let zs = 1, zx = 0, zy = 0;
    const applyZoom = () => { zoomer.style.transform = `translate(${f(zx)}px, ${f(zy)}px) scale(${f(zs)})`; wrap.classList.toggle('zoomed', zs > 1.02); if (o.onZoom) o.onZoom(zs); };
    function clampPan() {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      zx = Math.min(0, Math.max(w - w * zs, zx)); zy = Math.min(0, Math.max(h - h * zs, zy));
    }
    function zoomAt(px, py, ns) {
      ns = Math.max(1, Math.min(2.6, ns));
      zx = px - (px - zx) * ns / zs; zy = py - (py - zy) * ns / zs; zs = ns;
      clampPan(); applyZoom();
    }
    function toBoard(cx, cy) {
      const m = svg.getScreenCTM(); if (!m) return null;
      const pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy;
      return pt.matrixTransform(m.inverse());
    }
    // which cell is under a point on screen: a raised tile's top face first (the nearest one wins), then the flat grid
    function cellFromClient(cx, cy) {
      const p = toBoard(cx, cy); if (!p) return -1;
      if (V) {
        let best = -1;
        for (let i = 0; i < MT.N; i++) if (V.k[i] === 'L' && inHex(p.x - XY[i].x, p.y - XY[i].y + lift(V, i), 10.2) && (best < 0 || XY[i].y > XY[best].y)) best = i;
        if (best >= 0) return best;
      }
      const q = (2 / 3 * p.x) / S, r = (-1 / 3 * p.x + Math.sqrt(3) / 3 * p.y) / S;
      let rq = Math.round(q), rr = Math.round(r), rs = Math.round(-q - r);
      const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs + q + r);
      if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
      return MT.cellAt(rq, rr);
    }
    const pts = new Map();
    let down = null, pinch = null, moved = false, drag = null;
    const pieceEl = c => (c.p === 'i' ? els.isl.get(c.id) : c.p === 'b' ? els.boats.get(c.id) : els.cr.get(c.id));
    function startDrag(ev) {
      const cand = down.cand; down.cand = null;
      const tg = o.onDragStart ? o.onDragStart(down.c, cand) : null;   // the app picks the piece up and says where it can go
      const e = pieceEl(cand);
      if (!tg || !tg.length || !e || e.anim) return;
      const group = [{ e, dx: 0, dy: 0 }];
      if (cand.p === 'b' && V) for (const x of V.isl) if (x.st === 'boat' && x.b === cand.id) { const pe = els.isl.get(x.id); if (pe && !pe.anim) group.push({ e: pe, dx: pe.x - e.x, dy: pe.y - e.y }); }
      for (const it of group) { it.e.anim = true; it.e.g.classList.add('drag'); }
      if (cand.p === 'i') L.isl.appendChild(e.g);
      drag = { cand, e, group, targets: new Set(tg), over: -1, up: down.touch ? 7 : 1.5 };
      wrap.classList.add('dragging'); L.sel.style.visibility = 'hidden';
      dragMove(ev);
    }
    function dragMove(ev) {
      const p = toBoard(ev.clientX, ev.clientY); if (!p) return;
      for (const it of drag.group) it.e.g.style.transform = `translate(${f(p.x + it.dx)}px, ${f(p.y + it.dy - drag.up)}px)${it.e.ex || ''}`;
      const c = cellFromClient(ev.clientX, ev.clientY), over = drag.targets.has(c) ? c : -1;
      if (over !== drag.over) {
        drag.over = over;
        L.hl.querySelectorAll('.hl-tgt.over').forEach(n => n.classList.remove('over'));
        if (over >= 0) { const n = L.hl.querySelector(`.hl-tgt[data-c="${over}"]`); if (n) n.classList.add('over'); if (o.onDragOver) o.onDragOver(over); }
      }
    }
    function endDrag(ok) {
      const d = drag; if (!d) return;
      drag = null; wrap.classList.remove('dragging'); L.sel.style.visibility = '';
      L.hl.querySelectorAll('.hl-tgt.over').forEach(n => n.classList.remove('over'));
      for (const it of d.group) it.e.g.classList.remove('drag');
      const c = ok ? d.over : -1;
      if (c >= 0) {
        // it stays where it was dropped until the move comes back: at once on the host, a moment later for a guest
        const q = P(c);
        for (const it of d.group) it.e.g.style.transform = `translate(${f(q.x + it.dx)}px, ${f(q.y + it.dy + (d.cand.p === 'b' ? 1.2 : 0))}px)${it.e.ex || ''}`;
        held = { group: d.group, evn: V ? V.evn : -1, t: setTimeout(() => { dropHeld(); if (V) render(V, last.ui); }, 1600) };
        const sent = o.onDrop ? o.onDrop(c) : false;
        if (!sent && held) { dropHeld(); if (V) render(V, last.ui); }
      } else {
        for (const it of d.group) it.e.anim = false;
        if (o.onDragCancel) o.onDragCancel();
        if (V) render(V, last.ui);
      }
    }
    function cancelDrag() { if (drag) endDrag(false); }
    function dropHeld() { if (!held) return; clearTimeout(held.t); for (const it of held.group) it.e.anim = false; held = null; }
    wrap.addEventListener('pointerdown', ev => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      try { wrap.setPointerCapture(ev.pointerId); } catch (e) {}
      pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pts.size === 1) {
        const c = cellFromClient(ev.clientX, ev.clientY);
        down = { x: ev.clientX, y: ev.clientY, zx, zy, t: Date.now(), c, cand: c >= 0 && o.canDrag ? o.canDrag(c) : null, touch: ev.pointerType !== 'mouse' };
        moved = false;
      }
      if (pts.size === 2) {
        cancelDrag();
        const [a, b] = [...pts.values()], r = wrap.getBoundingClientRect();
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: zs, cx: (a.x + b.x) / 2 - r.left, cy: (a.y + b.y) / 2 - r.top };
        moved = true;
      }
    });
    wrap.addEventListener('pointermove', ev => {
      if (!pts.has(ev.pointerId)) return;
      pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        zoomAt(pinch.cx, pinch.cy, pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, pinch.d));
      } else if (down && pts.size === 1) {
        const dx = ev.clientX - down.x, dy = ev.clientY - down.y;
        if (Math.hypot(dx, dy) > 9) moved = true;
        if (drag) dragMove(ev);
        else if (moved && down.cand) startDrag(ev);
        else if (moved && zs > 1.02) { zx = down.zx + dx; zy = down.zy + dy; clampPan(); applyZoom(); }
      }
    });
    const up = ev => {
      if (!pts.has(ev.pointerId)) return;
      pts.delete(ev.pointerId);
      if (pts.size < 2) pinch = null;
      if (pts.size === 0) {
        if (drag) endDrag(ev.type === 'pointerup');
        else if (down && !moved && ev.type === 'pointerup') tapAt(ev.clientX, ev.clientY);
        down = null;
      }
    };
    wrap.addEventListener('pointerup', up);
    wrap.addEventListener('pointercancel', up);
    wrap.addEventListener('wheel', ev => { if (!ev.ctrlKey && Math.abs(ev.deltaY) < 30) return; ev.preventDefault(); const r = wrap.getBoundingClientRect(); zoomAt(ev.clientX - r.left, ev.clientY - r.top, zs * (ev.deltaY < 0 ? 1.18 : 1 / 1.18)); }, { passive: false });
    function tapAt(cx, cy) {
      const c = cellFromClient(cx, cy);
      if (c < 0) { if (o.onTap) o.onTap(-1); return; }
      if (hotCells.has(c) && !reduced()) { const q = P(c); fxEl('<circle class="tr" r="3"/>', q.x, q.y, 'tapr', 600); }
      if (o.onTap) o.onTap(c);
    }
    // a computer's mouse: a soft outline on a cell that a click does something on
    let hotCells = new Set(), hovC = -1;
    function paintHover() {
      const on = hovC >= 0 && hotCells.has(hovC) && !drag;
      wrap.style.cursor = on ? 'pointer' : '';
      const q = on ? P(hovC) : null;
      const h = on ? `<path class="hov" d="${hexPath(9.3, q.x, q.y)}"/>` : '';
      if (L.hov._h !== h) { L.hov._h = h; L.hov.innerHTML = h; }
    }
    wrap.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || ev.buttons) return; const c = cellFromClient(ev.clientX, ev.clientY); if (c !== hovC) { hovC = c; paintHover(); if (o.onHover) o.onHover(c); } });
    wrap.addEventListener('pointerleave', () => { if (hovC !== -1) { hovC = -1; paintHover(); if (o.onHover) o.onHover(-1); } });
    // where a cell is on screen (tests, and pointing things out): the middle of what you see there
    function clientXY(i) {
      const m = svg.getScreenCTM(); const pt = svg.createSVGPoint(); const q = P(i); pt.x = q.x; pt.y = q.y;
      const p = pt.matrixTransform(m); return { x: p.x, y: p.y };
    }
    if (G.ResizeObserver) new ResizeObserver(layout).observe(wrap); else G.addEventListener('resize', layout);
    layout();
    return {
      update, reset, svg, wrap, fit, clientXY, cellFromClient, XY, shake, layout,
      // a word floating over a cell, a burst of light, a ring: for moments the app wants to mark
      note(i, text, tone) { const q = P(i); label(text, q.x, q.y + (V && V.k[i] === 'H' ? -9 : 0), tone); },
      sparkleAt(i) { const q = P(i); sparkle(q.x, q.y - (V && V.k[i] === 'H' ? 6 : 0)); },
      zoomIn() { const r = wrap.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, zs > 1.5 ? 1 : 1.8); },
      zoomOut() { zs = 1; zx = 0; zy = 0; applyZoom(); },
      zoomBy(k) { const r = wrap.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, zs * k); },
      focus(i) {   // pan so a cell is in view when zoomed
        if (zs <= 1.02) return;
        const r = wrap.getBoundingClientRect(), p = clientXY(i);
        const lx = p.x - r.left, ly = p.y - r.top;
        if (lx > 30 && lx < r.width - 30 && ly > 30 && ly < r.height - 30) return;
        zx += r.width / 2 - lx; zy += r.height / 2 - ly; clampPan(); applyZoom();
      },
      get zoom() { return zs; },
      get dragging() { return !!drag; },
    };
  }
  G.MTBoard = { create, XY };
})(typeof window !== 'undefined' ? window : globalThis);
