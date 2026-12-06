// ===== drawing: the board on a canvas over the whole game screen, and the playback of each move's steps =====
// The engine works a move out at once and lists its steps (game.anim). The page keeps its own picture of the board (V) and
// plays those steps in order, each for as long as the engine says, so the picture catches up with the game as the move ends.
// How long a step lasts is the engine's business; everything here only decides what those milliseconds look like.
// The effects, the particles and the floating numbers are in 22-fx.js.
const CV = $('cv'), CX = CV.getContext('2d');
let DPR = Math.min(3, Math.max(1, W.devicePixelRatio || 1));
const R = { c: 40, bx: 0, by: 0, gw: 0, gh: 0, wide: false };   // cell size and the board's top-left on the game screen (css px)
const PT = MM.T;
const V = {
  g: null, W: 8, H: 8, hole: null, frost: null, cage: null, box: null, exit: null,
  cell: null, pcs: new Map(), q: [], cur: null, t: 0, clock: 0,
  fx: [], parts: [], texts: [], flyers: [], drops: [], pushes: [],
  sel: -1, selId: -1, hint: null, press: null, hover: -1, kc: -1, shake: 0, flash: 0, dim: 0, bgKey: '', bg: null,
  score: 0, have: [], used: 0, fin: null, spd: 1, cheer: 0, sad: 0, chain: 0, intro: 0, fidAt: 0, kick: null, lastT: null,
};
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const easeIn = k => { k = clamp(k, 0, 1); return k * k; };
const backOut = (k, s) => { k = clamp(k, 0, 1) - 1; s = s == null ? 1.7 : s; return k * k * ((s + 1) * k + s) + 1; };
const cx = i => i % V.W, cy = i => (i / V.W) | 0;
// the four neighbours of a cell that are on the board's grid
function nbr4(i) { const x = cx(i), y = cy(i), o = []; if (x > 0) o.push(i - 1); if (x < V.W - 1) o.push(i + 1); if (y > 0) o.push(i - V.W); if (y < V.H - 1) o.push(i + V.W); return o; }
// falling: every piece of a fall reads the same clock, bent so that they start gently and pick up speed (so none overtakes another)
const FALL_A = 0.42, FALL_B = 0.58;
const fallWarp = k => FALL_A * k + FALL_B * k * k;
const fallInv = y => (-FALL_A + Math.sqrt(FALL_A * FALL_A + 4 * FALL_B * clamp(y, 0, 1))) / (2 * FALL_B);

// ---------- the picture of the board ----------
function newVp(p, x, y) { const v = { id: p.id, k: p.k, c: p.c, x, y, s: 1, born: -1, bd: 280, pop: null, path: null, land: -1e9, amp: 1, sh: null, gone: false, out: 0, sw: null, fid: null, drop: null }; V.pcs.set(p.id, v); return v; }
// start over from the game as it is now (a new game, a restored one, or when the picture lost track)
function syncAll(g) {
  V.g = g; V.W = g.W; V.H = g.H;
  V.hole = g.hole.slice(); V.frost = g.frost.slice(); V.cage = g.cage.slice(); V.box = g.box.slice(); V.exit = g.exit.slice();
  V.cell = new Int32Array(g.W * g.H); V.pcs = new Map(); V.kick = new Float64Array(g.W * g.H).fill(-1e9);
  for (let i = 0; i < g.pc.length; i++) { const p = g.pc[i]; if (p) { newVp(p, cx(i), cy(i)); V.cell[i] = p.id; } }
  V.q = []; V.cur = null; V.t = 0; V.fx = []; V.parts = []; V.texts = []; V.flyers = []; V.drops = []; V.pushes = [];
  V.sel = -1; V.selId = -1; V.hint = null; V.press = null; V.hover = -1; V.kc = -1;
  V.score = g.score; V.have = g.goals.map(x => x.have); V.used = g.used; V.fin = null; V.bgKey = '';
  V.shake = 0; V.flash = 0; V.dim = 0; V.cheer = 0; V.sad = 0; V.chain = 0; V.intro = 0; V.fidAt = V.clock + 2500;
  g.anim.length = 0;
  chainShow(0);
}
const idle = () => !V.cur && !V.q.length;
const pxOf = i => [R.bx + (cx(i) + 0.5) * R.c, R.by + (cy(i) + 0.5) * R.c];

// ---------- playing the steps ----------
function pumpAnim() {
  const g = V.g; if (!g || !g.anim.length) return;
  for (const ph of g.anim.splice(0)) V.q.push(ph);
}
function advanceAnim(dt) {
  V.clock += dt;
  let left = dt * V.spd;
  // a long queue (the page was hidden, or the finale) plays faster
  let queued = V.cur ? V.cur.d - V.t : 0; for (const p of V.q) queued += p.d;
  if (queued > 4500) left *= 2.2;
  let guard = 0;
  while (guard++ < 400) {
    if (!V.cur) { if (!V.q.length) break; V.cur = V.q.shift(); V.t = 0; beginPhase(V.cur); }
    const need = V.cur.d - V.t;
    if (left < need) { V.t += left; break; }
    left -= need; V.t = V.cur.d;
    endPhase(V.cur); V.cur = null;
  }
  if (V.cur) updatePhase(V.cur, V.t);
}
// how long after the start of a blast step each cell goes (a rocket sweeps along its line, a firework's sparks take a moment to arrive)
function hitDelay(ph, cell) {
  let d = 0;
  for (const f of ph.fx) {
    if (f.k === 'row' || f.k === 'col') { const dist = f.k === 'row' ? Math.abs(cx(cell) - cx(f.i)) : Math.abs(cy(cell) - cy(f.i)); d = Math.max(d, Math.min(dist * 22, 170)); }
    else if (f.k === 'boom') d = Math.max(d, Math.min(Math.hypot(cx(cell) - cx(f.i), cy(cell) - cy(f.i)) * 30, 120));
    else if (f.k === 'rays') d = Math.max(d, rayTime(f.i, cell));
    else if (f.k === 'flash') d = Math.max(d, Math.min(Math.hypot(cx(cell) - (V.W - 1) / 2, cy(cell) - (V.H - 1) / 2) * 22, 120));
    else if (f.k === 'ham') d = Math.max(d, HAM_HIT);
  }
  return d;
}
const rayTime = (from, cell) => 120 + Math.min(Math.hypot(cx(cell) - cx(from), cy(cell) - cy(from)) * 25, 200);
const HAM_HIT = 150;   // the hammer comes down for this long before it lands
function beginPhase(ph) {
  const T0 = V.clock;
  if (ph.t === 'ev') { onShowEv(ph.e); return; }
  if (ph.t === 'swap') {
    ph.pa = V.cell[ph.a]; ph.pb = V.cell[ph.b];
    const va = V.pcs.get(ph.pa), vb = V.pcs.get(ph.pb);
    if (va) va.sw = { lift: 1, k: 0, ok: ph.ok }; if (vb) vb.sw = { lift: -1, k: 0, ok: ph.ok };
    SND.play(ph.ok ? 'swap' : 'bad');
    if (!ph.ok) SND.vibrate([8, 40, 8]);
    return;
  }
  if (ph.t === 'ring') {
    ph.delays = new Map();
    const kinds = new Set(); for (const f of ph.fx) kinds.add(f.k);
    const lite = ph.hits.length > 18;
    // the pieces of a match that makes a special melt into the cell where it appears
    const into = new Map();
    if (ph.made.length) {
      const by = new Map(ph.hits.map(h => [h[0], h]));
      for (const [at] of ph.made) {
        const h0 = by.get(at); if (!h0 || h0[2] < 0) continue;
        const seen = new Set([at]), st = [at];
        while (st.length) { const cur = st.pop(); into.set(cur, at); for (const j of nbr4(cur)) { const h = by.get(j); if (h && h[2] === h0[2] && !seen.has(j)) { seen.add(j); st.push(j); } } }
      }
    }
    // the cells where an effect starts
    const origin = new Set(); for (const f of ph.fx) origin.add(f.i);
    let any = false;
    for (const [cell, id, c, keep] of ph.hits) {
      const v = V.pcs.get(id); if (!v) continue;
      if (c < 0 && v.k > 0) {
        // a special going off: its effect takes over from the piece. In a combination the second special slides into the first
        const nb = origin.has(cell) ? -1 : nbr4(cell).find(j => origin.has(j));
        if (origin.has(cell)) { v.gone = true; ph.delays.set(cell, 0); any = true; continue; }
        if (nb != null && nb >= 0) { v.pop = { t0: T0 - 40, keep: 0, burst: true, lite, to: nb, self: false }; ph.delays.set(cell, 0); any = true; continue; }
      }
      let dl = hitDelay(ph, cell);
      // a plain match goes in a quick ripple from where the points show
      if (!kinds.size && !into.has(cell)) { let m = ph.pts.length ? 9 : 0; for (const [pc] of ph.pts) m = Math.min(m, Math.abs(cx(pc) - cx(cell)) + Math.abs(cy(pc) - cy(cell))); dl = Math.min(64, m * 16); }
      const at = into.get(cell);
      v.pop = { t0: T0 + dl, keep, burst: false, lite, to: at != null && at !== cell ? at : -1, self: at === cell };
      ph.delays.set(cell, dl);
      any = true;
      // a piece a goal wants flies up to its counter
      if (c >= 0) goalFly(c, cell, T0 + dl);
    }
    for (const [i, f, cg, bx] of ph.obs) V.drops.push({ at: T0 + hitDelay(ph, i), i, f, cg, bx });
    for (const [at, p] of ph.made) { const v = newVp(p, cx(at), cy(at)); v.born = T0 + 135; v.bd = 300; v.s = 0; V.fx.push({ k: 'made', i: at, t0: T0 + 135, d: 460 }); }
    for (const [i, pts] of ph.pts) if (pts > 0) V.texts.push({ i, text: '+' + fmtN(pts), t0: T0 + Math.min(260, (ph.delays.get(i) || 0)) + 80, big: pts >= 600 });
    for (const f of ph.fx) addFx(f, T0, ph);
    if (kinds.has('row') || kinds.has('col')) SND.play('rocket');
    if (kinds.has('boom')) SND.play('boom');
    if (kinds.has('pop')) SND.play('lantern');
    if (kinds.has('rays') || kinds.has('conv')) SND.play('firework');
    if (kinds.has('flash')) SND.play('combo');
    if (kinds.has('ham')) SND.play('hammer', HAM_HIT);
    if (any && !kinds.size) {
      SND.play('pop', 0, { w: ph.wave, big: ph.hits.length >= 5 }); SND.vibrate(ph.wave ? 12 : 7);
      if (A.theme === 'ck' && ph.hits.length >= 3) {
        V.shake = Math.max(V.shake, Math.min(8.5, 1.8 + ph.wave * 1.5 + (ph.hits.length >= 4 ? 2.2 : 0)));
        const c0 = ph.pts.length ? ph.pts[0][0] : ph.hits[0][0];
        V.pushes.push({ x: cx(c0), y: cy(c0), r: 2.3 + Math.min(1.2, ph.wave * 0.25), amp: 0.1 + Math.min(0.08, ph.wave * 0.02), t0: T0 + 60, d: 300 });
      }
    }
    else if (any && ph.ring > 0) SND.play('pop', 40, { w: ph.wave + 1 });
    if (ph.obs.length) { if (ph.obs.some(x => x[3] >= 0 && V.box[x[0]] > x[3])) SND.play('box', 30); if (ph.obs.some(x => V.cage[x[0]] && !x[2])) SND.play('cage', 30); if (ph.obs.some(x => V.frost[x[0]] > x[1])) SND.play('frost', 40); }
    if (ph.made.length) SND.play('make', 120);
    if (ph.wave > 0 && ph.ring === 0 && any) chainShow(ph.wave + 1);
    return;
  }
  if (ph.t === 'fall') {
    ph.span = Math.max(1, ph.ticks) * PT.tick; ph.dust = 0; ph.snd = 0; ph.sndAt = -1e9;
    for (const m of ph.movers) {
      let v = V.pcs.get(m.id);
      if (!v) { if (!m.p) continue; v = newVp(m.p, m.col, m.row - 1.08); }
      v.path = m.path; v.fx0 = v.x; v.fy0 = v.y; v.pop = null; v.fid = null;
      m.landT = fallInv(m.path[m.path.length - 1][0] / Math.max(1, ph.ticks)) * ph.span;
      m.done = false;
    }
    return;
  }
  if (ph.t === 'collect') {
    for (const [cell, id] of ph.got) { const v = V.pcs.get(id); if (v) v.out = T0; goalFlyIngot(cell, T0 + 200); coinBurst(cell); }
    SND.play('ingot');
    return;
  }
  if (ph.t === 'shuffle') {
    for (const [id, from, to, col] of ph.moves) { const v = V.pcs.get(id); if (v) v.sh = { from, to, col, x0: v.x, y0: v.y }; }
    swirl(T0, ph.d);
    return;
  }
  if (ph.t === 'cage') {
    ph.cells.forEach((i, n) => { V.fx.push({ k: 'cagefall', i, t0: T0 + n * 45, d: 210 }); V.drops.push({ at: T0 + n * 45 + 210, i, cg: 1, drop: true }); });
    SND.play('caged');
    return;
  }
  if (ph.t === 'pause') { if (V.fin) { V.fin = 0; U.hudVals = ''; } return; }
  if (ph.t === 'spark') {
    // a move left over lights a rocket: a spark flies from the moves counter to the cell
    const from = ph.gift ? null : hudPos('.hb.mv b');
    if (from) V.fx.push({ k: 'comet', from, i: ph.i, t0: T0, d: Math.max(90, ph.d / V.spd), col: '#ffe27a' });
    if (!ph.gift && V.fin != null) { V.fin = Math.max(0, V.fin - 1); U.hudVals = ''; }
    SND.play('spark', 0, { n: ph.n | 0 });
    return;
  }
}
function updatePhase(ph, t) {
  if (ph.t === 'swap') {
    const va = V.pcs.get(ph.pa), vb = V.pcs.get(ph.pb);
    // a good swap goes all the way; a bad one goes half way and comes back
    const k = ph.ok ? ease(t / ph.d) : t < ph.d / 2 ? ease(t / (ph.d / 2)) * 0.55 : 0.55 * (1 - ease((t - ph.d / 2) / (ph.d / 2)));
    const ax = cx(ph.a), ay = cy(ph.a), bx = cx(ph.b), by = cy(ph.b);
    if (va) { va.x = ax + (bx - ax) * k; va.y = ay + (by - ay) * k; if (va.sw) va.sw.k = t / ph.d; }
    if (vb) { vb.x = bx + (ax - bx) * k; vb.y = by + (ay - by) * k; if (vb.sw) vb.sw.k = t / ph.d; }
    // the two bump heads in the middle of a swap that does nothing
    if (!ph.ok && !ph.bumped && t >= ph.d / 2) { ph.bumped = true; const [x1, y1] = pxOf(ph.a), [x2, y2] = pxOf(ph.b); bump((x1 + x2) / 2, (y1 + y2) / 2); }
    return;
  }
  if (ph.t === 'fall') {
    const tk = fallWarp(clamp(t / ph.span, 0, 1)) * ph.ticks;
    for (const m of ph.movers) {
      const v = V.pcs.get(m.id); if (!v || !v.path) continue;
      const path = v.path;
      let px = v.fx0, py = v.fy0;
      for (let j = 0; j < path.length; j++) {
        const [tick, cell] = path[j], nx = cx(cell), ny = cy(cell);
        if (tk >= tick) { px = nx; py = ny; continue; }
        if (tk > tick - 1) { const f = tk - (tick - 1); px = px + (nx - px) * f; py = py + (ny - py) * f; }
        break;
      }
      v.x = px; v.y = py;
      if (!m.done && t >= m.landT) landed(ph, m, v);
    }
    return;
  }
  if (ph.t === 'shuffle') {
    const k = ease(t / ph.d), mx = (V.W - 1) / 2, my = (V.H - 1) / 2, lift = Math.sin(k * Math.PI);
    for (const [id, from, to, col] of ph.moves) {
      const v = V.pcs.get(id); if (!v || !v.sh) continue;
      // each piece is drawn into a whirl round the middle of the board, and let out at its new place
      const x = cx(from) + (cx(to) - cx(from)) * k - mx, y = cy(from) + (cy(to) - cy(from)) * k - my;
      const a = lift * 1.5, pull = 1 - 0.62 * lift, ca = Math.cos(a), sa = Math.sin(a);
      v.x = mx + (x * ca - y * sa) * pull; v.y = my + (x * sa + y * ca) * pull;
      v.sh.k = lift;
      if (k > 0.5 && v.c !== col) v.c = col;
    }
  }
}
// a falling piece reaches its cell: it squashes (harder from higher up), kicks up a little dust and makes a soft thud
function landed(ph, m, v) {
  m.done = true; v.land = V.clock; v.amp = clamp(0.5 + m.path.length * 0.17, 0.62, 1.25);
  const cell = m.path[m.path.length - 1][1];
  if (m.path.length >= 2 && ph.dust < 8) { ph.dust++; dust(cell); }
  if (ph.snd < 3 && V.clock - ph.sndAt > 60) { ph.snd++; ph.sndAt = V.clock; SND.play('land', 0, { n: m.path.length, q: ph.snd }); }
}
function endPhase(ph) {
  if (ph.t === 'swap') {
    const va = V.pcs.get(ph.pa), vb = V.pcs.get(ph.pb);
    if (ph.ok) { V.cell[ph.a] = ph.pb || 0; V.cell[ph.b] = ph.pa || 0; if (va) { va.x = cx(ph.b); va.y = cy(ph.b); } if (vb) { vb.x = cx(ph.a); vb.y = cy(ph.a); } }
    else { if (va) { va.x = cx(ph.a); va.y = cy(ph.a); va.fid = { k: 'no', t0: V.clock, d: 260 }; } if (vb) { vb.x = cx(ph.b); vb.y = cy(ph.b); vb.fid = { k: 'no', t0: V.clock, d: 260 }; } }
    if (va) va.sw = null; if (vb) vb.sw = null;
    return;
  }
  if (ph.t === 'ring') {
    // a piece still in the middle of its pop finishes it by itself (see drawPiece); one that hasn't begun, begins now
    for (const [cell, id] of ph.hits) { const v = V.pcs.get(id); if (v && v.pop) v.pop.t0 = Math.min(v.pop.t0, V.clock); else if (v) v.gone = true; if (V.cell[cell] === id) V.cell[cell] = 0; }
    for (const [at, p] of ph.made) V.cell[at] = p.id;
    convFlush(ph);
    flushDrops(Infinity);
    return;
  }
  if (ph.t === 'fall') {
    for (const m of ph.movers) if (m.from >= 0 && V.cell[m.from] === m.id) V.cell[m.from] = 0;
    for (const m of ph.movers) {
      const v = V.pcs.get(m.id); const last = m.path[m.path.length - 1][1];
      V.cell[last] = m.id;
      if (v) { v.x = cx(last); v.y = cy(last); if (!m.done) landed(ph, m, v); v.path = null; }
    }
    return;
  }
  if (ph.t === 'collect') { for (const [cell, id] of ph.got) { const v = V.pcs.get(id); if (v) v.gone = true; if (V.cell[cell] === id) V.cell[cell] = 0; } return; }
  if (ph.t === 'shuffle') {
    for (const [id, , to, col] of ph.moves) { V.cell[to] = id; const v = V.pcs.get(id); if (v) { v.x = cx(to); v.y = cy(to); v.c = col; v.sh = null; v.land = V.clock; v.amp = 0.7; } }
    return;
  }
  if (ph.t === 'cage') { flushDrops(Infinity); return; }
  if (ph.t === 'spark') {
    const old = V.pcs.get(ph.old); if (old) old.gone = true;
    const v = newVp(ph.p, cx(ph.i), cy(ph.i)); v.born = V.clock; v.bd = 240; v.s = 0;
    V.cell[ph.i] = ph.p.id;
    V.fx.push({ k: 'made', i: ph.i, t0: V.clock, d: 360 });
    sparkle(ph.i, '#fff3b0', 7);
    return;
  }
}
// obstacle changes land when their cell is hit
function flushDrops(upTo) {
  if (!V.drops.length) return;
  const keep = [];
  for (const d of V.drops) {
    if (d.at > upTo) { keep.push(d); continue; }
    const i = d.i;
    if (d.drop) { V.cage[i] = 1; V.fx.push({ k: 'cagein', i, t0: V.clock, d: 420 }); cageLand(i); continue; }
    if (V.box[i] > d.bx) { boxBreak(i, V.box[i], d.bx); obsTick('box', V.box[i] && !d.bx); }
    if (V.cage[i] && !d.cg) { cageBreak(i); obsTick('cage', true); }
    if (V.frost[i] > d.f) { frostBreak(i, d.f); obsTick('frost', !d.f); }
    V.frost[i] = d.f; V.cage[i] = d.cg; V.box[i] = d.bx;
  }
  V.drops = keep;
}
// the goal counters move as the page shows things go
function obsTick(t, done) {
  if (!done || !V.g) return;
  V.g.goals.forEach((g, k) => { if (g.t === t) { V.have[k] = Math.min(g.n, (V.have[k] | 0) + 1); bumpGoal(k); } });
}
// where something in the numbers above the board is, in game-screen pixels
function hudPos(sel) {
  const el = $('hud').querySelector(sel), gm = $('game');
  if (!el) return null;
  const r = el.getBoundingClientRect(), q = gm.getBoundingClientRect();
  return [r.left - q.left + r.width / 2, r.top - q.top + r.height / 2];
}
const goalPos = k => hudPos(`.goal[data-g="${k}"]`);
function goalFly(c, cell, at) {
  const g = V.g; if (!g || g.mode !== 'level') return;
  const k = g.goals.findIndex((x, j) => x.t === 'col' && x.c === c && (V.have[j] | 0) + V.flyers.filter(f => f.k === j).length < x.n);
  if (k < 0) return;
  V.flyers.push({ k, c, cell, t0: at + 90, d: 520 + Math.random() * 160, sway: Math.random() - 0.5 });
}
function goalFlyIngot(cell, at) {
  const g = V.g; if (!g) return;
  const k = g.goals.findIndex(x => x.t === 'ing'); if (k < 0) return;
  V.flyers.push({ k, c: -1, ing: true, cell, t0: at, d: 650, sway: 0.3 });
}
function bumpGoal(k) {
  const el = $('hud').querySelector(`.goal[data-g="${k}"]`); if (!el) return;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  U.hudVals = '';
}

// ---------- the board's place on the screen ----------
function layoutBoard() {
  const gm = $('game'); if (gm.hidden || !V.g) return;
  DPR = Math.min(3, Math.max(1, W.devicePixelRatio || 1));
  const gw = gm.clientWidth, gh = gm.clientHeight;
  R.gw = gw; R.gh = gh;
  const pw = Math.round(gw * DPR), ph = Math.round(gh * DPR);
  if (CV.width !== pw || CV.height !== ph) { CV.width = pw; CV.height = ph; }
  const st = $('stage'), sr = st.getBoundingClientRect(), q = gm.getBoundingClientRect();
  let left = sr.left - q.left, top = sr.top - q.top, aw = sr.width, ah = sr.height;
  // a phone on its side keeps the numbers in a column on the left
  if (R.side) { const hw = SIDE_W + 20; left += hw; aw -= hw; }
  // the other players' boards sit to the right on a wide screen or a phone on its side
  const oppW = (R.wide || R.side) && $('opps').children.length ? oppColW() + 24 : 0;
  aw -= oppW;
  const c = Math.floor(clamp(Math.min((aw - 16) / V.W, (ah - 14) / V.H), 24, 86));
  R.c = c;
  R.bx = Math.round(left + (aw - c * V.W) / 2);
  R.by = Math.round(top + Math.max(4, (ah - c * V.H) / 2));
  R.top = top;
  V.bgKey = '';
  const box = { left: R.bx + 'px', top: R.by + 'px', width: c * V.W + 'px', height: c * V.H + 'px' };
  Object.assign($('wmsg').style, box);
  Object.assign($('pops').style, { left: R.bx + c * V.W / 2 + 'px', top: R.by + c * V.H * 0.42 + 'px' });
  gm.style.setProperty('--c', c + 'px');
  if (oppW) { const o = $('opps'); o.style.left = (R.bx + c * V.W + 24) + 'px'; o.style.top = R.by + 'px'; o.style.width = (oppW - 24) + 'px'; }
  // the chain counter: above the board's top-left corner when there is room there; else beside that corner, where a wide screen
  // has room; else on the corner itself
  const above = R.by - top >= c * 0.62 + 2, lim = R.side ? SIDE_W + 20 : 0;
  if (!above && R.bx - lim >= Math.max(128, c * 2.9)) Object.assign($('chain').style, { left: 'auto', right: (gw - R.bx + 10) + 'px', top: (R.by + 4) + 'px' });
  else Object.assign($('chain').style, { right: 'auto', left: R.bx + c * 0.1 + 'px', top: Math.max(top + 2, R.by - c * 0.62) + 'px' });
  budPlace();
}
// the width of the numbers' column on a phone on its side, and of the others' cards beside the board
const SIDE_W = 172;
const oppColW = () => (R.side ? Math.min(230, Math.round(R.gw * 0.27)) : Math.min(300, Math.round(R.gw * 0.24)));
// colours that follow the theme: the board's tray, its floor and the small boards
const FLOOR = () => A.theme === 'ck'
  ? { shadow: 'rgba(24,30,72,.38)', lip: '#d998b8', rim1: '#fff8fb', rim2: '#ffdce9', edge: 'rgba(255,115,168,.55)', base: 'rgba(24,32,70,.94)', inset: 'rgba(8,12,34,.54)', odd: 'rgba(56,74,144,.58)', even: 'rgba(35,48,102,.64)', hi: 'rgba(195,220,255,.15)', mini: 'rgba(24,32,70,.92)' }
  : A.theme === 'pal'
  ? { shadow: 'rgba(110,75,40,.3)', lip: '#e7c9a0', rim1: '#ffffff', rim2: '#fff1dc', edge: 'rgba(190,140,90,.35)', base: '#fbeeda', inset: 'rgba(150,100,50,.2)', odd: 'rgba(238,214,176,.5)', even: 'rgba(255,255,255,.62)', hi: 'rgba(255,255,255,.5)', mini: 'rgba(255,248,232,.95)' }
  : { shadow: 'rgba(0,0,0,.6)', lip: 'rgba(8,6,30,.9)', rim1: 'rgba(255,236,210,.34)', rim2: 'rgba(255,205,130,.16)', edge: 'rgba(255,220,150,.5)', base: 'rgba(15,13,46,.9)', inset: 'rgba(0,0,0,.4)', odd: 'rgba(255,255,255,.085)', even: 'rgba(255,255,255,.04)', hi: 'rgba(255,255,255,.06)', mini: 'rgba(14,12,44,.85)' };
const BG_M = 0.9;   // the margin round the board in its cached picture, in cells
// the board's tray: drawn once per size and shape
function boardBg() {
  const key = A.theme + ':' + R.c + ':' + DPR + ':' + V.W + 'x' + V.H + ':' + Array.from(V.hole).join('') + ':' + (V.g && V.g.ing.total ? 1 : 0);
  const F = FLOOR(), pal = A.theme === 'pal';
  if (key === V.bgKey && V.bg) return V.bg;
  V.bgKey = key;
  const c = R.c * DPR, m = c * BG_M, w = Math.ceil(c * V.W + 2 * m), h = Math.ceil(c * V.H + 2 * m);
  const cv = V.bg && V.bg.width === w && V.bg.height === h ? V.bg : (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
  const x = cv.getContext('2d'); x.clearRect(0, 0, w, h);
  const cells = []; for (let i = 0; i < V.W * V.H; i++) if (!V.hole[i]) cells.push(i);
  // one smooth outline round the whole board: a cell rounds only the corners that stick out, so neighbours join with no notches
  const on = (X, Y) => X >= 0 && Y >= 0 && X < V.W && Y < V.H && !V.hole[Y * V.W + X];
  const shape = (pad, rad, dy) => {
    x.beginPath();
    for (const i of cells) {
      const X = cx(i), Y = cy(i), o = (dx, dy2) => !on(X + dx, Y + dy2);
      rrect4(x, m + X * c - pad, m + Y * c - pad + (dy || 0), c + 2 * pad, c + 2 * pad,
        o(-1, 0) && o(0, -1) ? rad : 0, o(1, 0) && o(0, -1) ? rad : 0, o(1, 0) && o(0, 1) ? rad : 0, o(-1, 0) && o(0, 1) ? rad : 0);
    }
  };
  const P1 = c * 0.14, R1 = c * 0.34, P2 = c * 0.05, R2 = c * 0.25;
  // a soft shadow under the tray, then its lower lip (it has some thickness), then the rim
  x.save(); x.shadowColor = F.shadow; x.shadowBlur = c * 0.5; x.shadowOffsetY = c * 0.2;
  shape(P1, R1, c * 0.07); x.fillStyle = F.lip; x.fill(); x.restore();
  shape(P1, R1); const rg = x.createLinearGradient(0, m - P1, 0, h - m + P1); rg.addColorStop(0, F.rim1); rg.addColorStop(1, F.rim2); x.fillStyle = rg; x.fill();
  x.lineWidth = Math.max(1, c * 0.022); x.strokeStyle = F.edge; x.stroke();
  // the floor, a little sunk: a shade along its top edge
  shape(P2, R2); x.fillStyle = F.base; x.fill();
  x.save(); shape(P2, R2); x.clip();
  x.shadowColor = F.inset; x.shadowBlur = c * 0.22; x.shadowOffsetY = c * 0.07;
  x.lineWidth = c * 0.1; x.strokeStyle = F.inset;
  shape(P2 + c * 0.05, R2 + c * 0.05); x.stroke();
  x.restore();
  // the cells: two soft tones, each with a little light at its top
  for (const i of cells) {
    const px = m + cx(i) * c, py = m + cy(i) * c;
    x.fillStyle = (cx(i) + cy(i)) % 2 ? F.odd : F.even;
    x.beginPath(); rrect(x, px + c * 0.04, py + c * 0.04, c * 0.92, c * 0.92, c * 0.2); x.fill();
    const hg = x.createLinearGradient(0, py, 0, py + c * 0.5); hg.addColorStop(0, F.hi); hg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = hg; x.beginPath(); rrect(x, px + c * 0.04, py + c * 0.04, c * 0.92, c * 0.46, c * 0.2); x.fill();
  }
  if (!pal) {   // night: a thin warm line of light round the rim
    x.save(); x.globalCompositeOperation = 'lighter'; shape(P1 - c * 0.02, R1 - c * 0.02); x.lineWidth = Math.max(1, c * 0.018); x.strokeStyle = 'rgba(255,214,140,.35)'; x.stroke(); x.restore();
  }
  V.bg = cv;
  return cv;
}
function rrect4(x, a, b, w, h, r1, r2, r3, r4) { x.moveTo(a + r1, b); x.arcTo(a + w, b, a + w, b + h, r2); x.arcTo(a + w, b + h, a, b + h, r3); x.arcTo(a, b + h, a, b, r4); x.arcTo(a, b, a + w, b, r1); x.closePath(); }
function rrect(x, a, b, w, h, r) { x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
// a white cut-out of a piece's picture, for the flash as it pops
const whiteMap = new WeakMap();
function whiteOf(img) {
  let w = whiteMap.get(img);
  if (w) return w;
  w = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(img.width, img.height) : Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
  const x = w.getContext('2d');
  x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, w.width, w.height);
  whiteMap.set(img, w);
  return w;
}

// ---------- drawing ----------
const FACE_FOR = (v, t) => {
  if (v.pop && t >= v.pop.t0) return 'happy';
  if (V.cheer) return 'happy';
  if (v.id === V.selId) return 'wow';
  if (v.fid && t < v.fid.t0 + v.fid.d) return v.fid.k === 'hop' ? 'happy' : v.fid.k === 'no' ? 'blink' : v.fid.k === 'look' ? 'wow' : 'idle';
  if (V.sad) return 'sleep';
  const ph = (t + v.id * 977) % 5200;
  return ph < 150 ? 'blink' : 'idle';
};
function drawBoard(t) {
  const x = CX, c = R.c, d = DPR;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, CV.width, CV.height);
  if (!V.g || $('game').hidden) return;
  const still = calm();
  let sx = 0, sy = 0;
  if (V.shake > 0.2 && !still) { sx = (Math.random() - 0.5) * V.shake; sy = (Math.random() - 0.5) * V.shake; V.shake *= 0.86; } else V.shake = 0;
  x.setTransform(d, 0, 0, d, sx * d, sy * d);
  // the tray (it settles in as the game opens)
  const bg = boardBg(), ik = V.intro ? clamp((t - V.intro) / 320, 0, 1) : 1;
  if (ik < 1) { const s = 0.94 + 0.06 * backOut(ik, 2.2), mx = R.bx + c * V.W / 2, my = R.by + c * V.H / 2; x.globalAlpha = ik; x.translate(mx, my); x.scale(s, s); x.translate(-mx, -my); }
  x.drawImage(bg, R.bx - c * BG_M, R.by - c * BG_M, bg.width / d, bg.height / d);
  x.globalAlpha = 1;
  const N = V.W * V.H;
  // frost under the pieces, the way out for ingots
  for (let i = 0; i < N; i++) {
    if (V.hole[i]) continue;
    if (V.frost[i]) x.drawImage(A.img('frost', V.frost[i], '', Math.round(c * d)), R.bx + cx(i) * c - c * A.PAD, R.by + cy(i) * c - c * A.PAD, c * (1 + 2 * A.PAD), c * (1 + 2 * A.PAD));
    if (V.exit[i] && V.g.ing.total) {
      const px = R.bx + (cx(i) + 0.5) * c, py = R.by + (cy(i) + 1) * c + c * 0.15 + Math.sin(t / 260 + cx(i)) * c * 0.045;
      x.fillStyle = 'rgba(255,205,80,.95)'; x.strokeStyle = 'rgba(160,100,10,.55)'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(px - c * 0.17, py); x.lineTo(px + c * 0.17, py); x.lineTo(px, py + c * 0.17); x.closePath(); x.fill(); x.stroke();
    }
  }
  drawMarks(x, t);
  // pieces: clipped to the board (with a margin for ears), so new ones slide in from the top edge
  x.save();
  x.beginPath();
  for (let i = 0; i < N; i++) if (!V.hole[i]) x.rect(R.bx + cx(i) * c - c * 0.2, R.by + cy(i) * c - c * 0.16, c * 1.4, c * 1.32);
  x.clip();
  const list = [];
  for (const v of V.pcs.values()) { if (v.gone) { V.pcs.delete(v.id); continue; } list.push(v); }
  list.sort((a, b) => (a.y + (a.sw && a.sw.lift > 0 ? 50 : 0)) - (b.y + (b.sw && b.sw.lift > 0 ? 50 : 0)));
  const hint = V.hint && U.hintOn ? V.hint : null;
  fidget(t, list);
  for (const v of list) drawPiece(x, v, t, hint);
  x.restore();
  // boxes and cages over everything in their cells
  for (let i = 0; i < N; i++) {
    if (!V.box[i] && !V.cage[i]) continue;
    const s = c * (1 + 2 * A.PAD), img = V.box[i] ? A.img('box', V.box[i], '', Math.round(c * d)) : A.img('cage', 0, '', Math.round(c * d));
    const kk = (t - V.kick[i]) / 300;
    if (kk >= 0 && kk < 1) {
      // a box that lost a wrapping shakes; a cage that just landed squashes and springs back
      const q = Math.exp(-4 * kk) * Math.cos(kk * 13);
      x.save(); x.translate(R.bx + (cx(i) + 0.5) * c, R.by + (cy(i) + 1) * c);
      if (V.box[i]) x.rotate(q * 0.14); else x.scale(1 + 0.12 * q, 1 - 0.16 * q);
      x.drawImage(img, -s / 2, -c * 0.5 - s / 2, s, s); x.restore();
    } else x.drawImage(img, R.bx + cx(i) * c - c * A.PAD, R.by + cy(i) * c - c * A.PAD, s, s);
  }
  // a firework dims the board for a moment, so its sparks show
  if (V.dim > 0.01) { x.fillStyle = A.theme === 'pal' ? `rgba(70,40,90,${V.dim * 0.3})` : `rgba(6,4,26,${V.dim * 0.52})`; x.beginPath(); rrect(x, R.bx - c * 0.14, R.by - c * 0.14, c * V.W + c * 0.28, c * V.H + c * 0.28, c * 0.34); x.fill(); V.dim *= 0.93; }
  drawRush(x, t);
  drawFx(x, t);
  drawParts(x, t);
  if (V.flash > 0.01) { if (!still) { x.fillStyle = `rgba(255,250,230,${V.flash * 0.7})`; x.fillRect(-20, -20, R.gw + 40, R.gh + 40); } V.flash *= 0.9; }
}
// what is picked, pointed at or about to be hammered
function drawMarks(x, t) {
  const c = R.c, pal = A.theme === 'pal';
  const cellBox = (i, pad) => { x.beginPath(); rrect(x, R.bx + cx(i) * c + pad, R.by + cy(i) * c + pad, c - 2 * pad, c - 2 * pad, c * 0.22); };
  // a mouse over a cell, or the keyboard's cursor
  if (V.hover >= 0 && V.hover !== V.sel && !V.hole[V.hover]) { cellBox(V.hover, 2); x.fillStyle = pal ? 'rgba(255,190,90,.2)' : 'rgba(255,255,255,.1)'; x.fill(); }
  if (V.kc >= 0 && !V.hole[V.kc]) {
    const pu = 0.5 + 0.5 * Math.sin(t / 240);
    cellBox(V.kc, 1.5 - pu); x.lineWidth = 2.5; x.setLineDash([c * 0.2, c * 0.14]); x.lineDashOffset = -t / 40;
    x.strokeStyle = pal ? 'rgba(90,150,235,.95)' : 'rgba(150,220,255,.95)'; x.stroke(); x.setLineDash([]);
  }
  if (V.sel >= 0) {
    // the picked cell: a warm glow that breathes, with a bright edge
    const [px, py] = pxOf(V.sel), pu = 0.5 + 0.5 * Math.sin(t / 210);
    drawGlow(x, '#ffd76a', px, py, c * (0.78 + 0.08 * pu), 0.5 + 0.2 * pu);
    cellBox(V.sel, 2);
    x.strokeStyle = `rgba(255,${pal ? 170 : 222},${pal ? 50 : 120},${0.8 + 0.2 * pu})`; x.lineWidth = 2.5 + pu; x.stroke();
  }
  if (V.hint && U.hintOn) for (const i of [V.hint.a, V.hint.b]) { const [px, py] = pxOf(i); drawGlow(x, pal ? '#ffffff' : '#ffe9a8', px, py, c * 0.74, 0.28 + 0.22 * Math.sin(t / 260)); }
  if (U.ham) {
    x.strokeStyle = `rgba(255,${pal ? 150 : 215},${pal ? 60 : 106},${0.5 + 0.3 * Math.sin(t / 180)})`; x.lineWidth = 3; x.setLineDash([c * 0.3, c * 0.18]); x.lineDashOffset = -t / 30;
    x.beginPath(); rrect(x, R.bx - 4, R.by - 4, c * V.W + 8, c * V.H + 8, c * 0.32); x.stroke(); x.setLineDash([]);
    if (V.hover >= 0 && !V.hole[V.hover]) { cellBox(V.hover, 1); x.strokeStyle = 'rgba(255,120,80,.95)'; x.lineWidth = 3; x.stroke(); }
  }
}
// the last ten seconds on the clock: a red edge round the board that beats faster and faster
function drawRush(x, t) {
  const g = V.g; if (!g || g.mode !== 'time' || !g.started || g.over) return;
  const left = g.timeLeft(); if (left > 10000) return;
  const c = R.c, beat = 0.5 + 0.5 * Math.sin(t / (left < 5000 ? 110 : 190)), a = (0.25 + 0.4 * beat) * clamp((10000 - left) / 800, 0, 1);
  for (let k = 0; k < 3; k++) {
    x.strokeStyle = `rgba(255,86,64,${a * (0.5 - k * 0.14)})`; x.lineWidth = c * (0.07 + k * 0.1);
    x.beginPath(); rrect(x, R.bx - c * 0.12, R.by - c * 0.12, c * V.W + c * 0.24, c * V.H + c * 0.24, c * 0.34); x.stroke();
  }
}
// now and then one of the pieces does a little something by itself: a hop, a look round, a wiggle
function fidget(t, list) {
  if (t < V.fidAt || !list.length || calm()) return;
  V.fidAt = t + 900 + Math.random() * 1500;
  if (!idle() || V.cheer || V.sad || U.paused) return;
  for (let n = 0; n < 6; n++) {
    const v = list[(Math.random() * list.length) | 0];
    if (v.k !== 0 || v.pop || v.path || v.id === V.selId || V.cage[cellOfV(v)] || (v.fid && t < v.fid.t0 + v.fid.d)) continue;
    const r = Math.random();
    v.fid = { k: r < 0.4 ? 'hop' : r < 0.7 ? 'look' : 'wig', t0: t, d: r < 0.4 ? 480 : r < 0.7 ? 620 : 560 };
    return;
  }
}
function drawPiece(x, v, t, hint) {
  const c = R.c, d = DPR;
  let s = v.s, a = 1, ox = 0, oy = 0, sxk = 1, syk = 1, rot = 0, white = 0;
  // the opening: the pieces drop in from above, the bottom row first
  if (v.drop) {
    const k = (t - v.drop.t0) / v.drop.d;
    if (k < 0) return;
    if (k < 1) oy -= v.drop.h * c * (1 - k * k); else { v.land = v.drop.t0 + v.drop.d; v.amp = 0.9; v.drop = null; }
  }
  // a new special grows in with a bounce
  if (v.born >= 0) { const k = (t - v.born) / v.bd; if (k <= 0) return; if (k >= 1) { v.born = -1; v.s = 1; s = 1; } else s = backOut(k, 2.4); }
  // popping
  if (v.pop && t >= v.pop.t0) {
    const e = t - v.pop.t0, P = v.pop;
    if (P.to >= 0 || P.self) {
      // into the special its match makes: it slides to that cell, shrinking as it goes
      const k = clamp(e / 165, 0, 1), kk = k * k;
      if (P.to >= 0) { ox += (cx(P.to) - v.x) * c * kk; oy += (cy(P.to) - v.y) * c * kk; }
      s *= 1 - 0.6 * kk; a = 1 - 0.35 * kk; white = 0.75 * k;
      if (k >= 1) { v.gone = true; return; }
    } else {
      // a punchy squash, an energetic spring-up swell, and a bright flash burst
      const punch = A.theme === 'ck' ? 1.32 : 1;
      if (e < 56) { const q = easeOut(e / 56); sxk = 1 + 0.21 * punch * q; syk = 1 - 0.17 * punch * q; }
      else if (e < 122) { const q = (e - 56) / 66; sxk = 1 + 0.21 * punch - 0.24 * punch * q; syk = 1 - 0.17 * punch + 0.48 * punch * q; s *= 1 + 0.28 * punch * q; white = 0.9 * q; }
      else { const q = clamp((e - 122) / 73, 0, 1); sxk = 0.96; syk = 1.3; s *= (1 + 0.28 * punch) * (1 - 0.76 * q); a = 1 - q; white = 0.9; }
      if (!P.burst && e >= 105) { P.burst = true; popBurst(v, P.lite); }
      if (e >= 195) { v.gone = true; return; }
    }
  }
  // landing: a squash that springs back, harder after a long drop
  const lk = (t - v.land) / 260;
  if (lk >= 0 && lk < 1) { const r = Math.min(1, lk / 0.16), q = r * Math.exp(-4.2 * lk) * Math.cos((lk - 0.16) * 2.3 * Math.PI) * v.amp; syk *= 1 - 0.19 * q; sxk *= 1 + 0.13 * q; }
  // an ingot on its way out
  if (v.out) { const k = clamp((t - v.out) / PT.collect, 0, 1); oy += k * c * 0.8; a *= 1 - k; s *= 1 - 0.3 * k; }
  // swapping: the piece that was dragged rides over the other one
  if (v.sw) { const b = Math.sin(clamp(v.sw.k, 0, 1) * Math.PI); s *= 1 + (v.sw.lift > 0 ? 0.13 : -0.07) * b; if (v.sw.lift > 0) oy -= c * 0.05 * b; }
  // shuffling: they shrink into the whirl
  if (v.sh && v.sh.k) { s *= 1 - 0.28 * v.sh.k; rot += v.sh.k * 0.5; }
  const plain = v.k === 0, busy = v.pop || v.path;
  // idle: a slow breath; specials float a little
  if (!busy && plain) { const b = Math.sin(t / 620 + v.id * 1.7) * 0.02; syk *= 1 + b; sxk *= 1 - b * 0.6; }
  else if (!busy && v.k >= 1 && v.k <= 5) { oy += Math.sin(t / 420 + v.id) * c * 0.022; if (v.k === 5) rot += Math.sin(t / 900 + v.id) * 0.1; if (v.k === 3) rot += Math.sin(t / 130 + v.id) * 0.018; }
  // a little something of its own
  if (v.fid) {
    const k = (t - v.fid.t0) / v.fid.d;
    if (k >= 1) v.fid = null;
    else if (v.fid.k === 'hop') { const h = Math.sin(k * Math.PI); oy -= c * 0.14 * h; syk *= 1 + 0.07 * h; sxk *= 1 - 0.04 * h; }
    else if (v.fid.k === 'wig') rot += Math.sin(k * Math.PI * 4) * 0.11 * (1 - k);
    else if (v.fid.k === 'no') ox += Math.sin(k * Math.PI * 5) * c * 0.045 * (1 - k);
  }
  // everyone cheers when the game is won: a wave of hops across the board
  if (V.cheer && plain && !busy) { const k = ((t - V.cheer) / 520 - (v.x + v.y) * 0.11) % 1.6; if (k > 0 && k < 1) { const h = Math.sin(k * Math.PI); oy -= c * 0.2 * h; syk *= 1 + 0.08 * h; } }
  // the blast of a firecracker pushes its neighbours away for a moment
  if (V.pushes.length) for (const p of V.pushes) {
    const k = (t - p.t0) / p.d; if (k <= 0 || k >= 1) continue;
    const dx = v.x - p.x, dy = v.y - p.y, dist = Math.hypot(dx, dy); if (dist < 0.3 || dist > p.r) continue;
    const f = p.amp * (1 - dist / p.r) * Math.sin(Math.min(1, k * 2.4) * Math.PI * 0.5) * (1 - k) * c / dist;
    ox += dx * f; oy += dy * f;
  }
  // the hint wiggles the two pieces towards each other
  if (hint && (v.id === hint.ia || v.id === hint.ib)) {
    const other = v.id === hint.ia ? hint.b : hint.a, me = v.id === hint.ia ? hint.a : hint.b;
    const w = Math.max(0, Math.sin(t / 130)) * 0.12 * (0.6 + 0.4 * Math.sin(t / 900));
    ox += (cx(other) - cx(me)) * w * c; oy += (cy(other) - cy(me)) * w * c;
  }
  if (v.id === V.selId) { const b = Math.abs(Math.sin(t / 135)); oy -= b * c * 0.095; s *= 1.07 + 0.04 * b; }
  // the piece under the finger sinks a little, follows the finger, and springs back when let go
  const pr = V.press;
  if (pr && pr.id === v.id) {
    if (pr.up < 0) { const k = clamp((t - pr.t0) / 90, 0, 1); s *= 1 - 0.06 * k; ox += pr.dx * c; oy += pr.dy * c; }
    else { const k = (t - pr.up) / 260; if (k < 1) { s *= 1 + 0.07 * Math.sin(k * Math.PI) * (1 - k); const f = 1 - easeOut(k * 2.2); if (f > 0) { ox += pr.dx * c * f; oy += pr.dy * c * f; } } else V.press = null; }
  } else if (pr && pr.nb === v.id && pr.up < 0) { ox -= pr.dx * c * 0.45; oy -= pr.dy * c * 0.45; }   // its neighbour leans the other way
  const face = plain ? (V.cage[cellOfV(v)] && !v.path ? 'sleep' : FACE_FOR(v, t)) : '';
  const img = A.img(v.k, plain ? v.c : 0, face, Math.round(c * d));
  const full = c * (1 + 2 * A.PAD);
  const px = R.bx + (v.x + 0.5) * c + ox, py = R.by + (v.y + 0.5) * c + oy;
  // specials glow a little
  if (v.k >= 1 && v.k <= 5 && a > 0.5) drawGlow(x, v.k === 4 ? '#ffb347' : '#ffd76a', px, py, c * 0.66 * s, 0.34 + 0.14 * Math.sin(t / 300 + v.id));
  x.globalAlpha = a;
  if (sxk !== 1 || syk !== 1 || s !== 1 || rot) {
    x.save(); x.translate(px, py + c * 0.4); if (rot) x.rotate(rot); x.scale(s * sxk, s * syk);
    x.drawImage(img, -full / 2, -c * 0.4 - full / 2, full, full);
    if (white > 0.02) { x.globalAlpha = a * white; x.drawImage(whiteOf(img), -full / 2, -c * 0.4 - full / 2, full, full); }
    x.restore();
  } else {
    x.drawImage(img, px - full / 2, py - full / 2, full, full);
    if (white > 0.02) { x.globalAlpha = a * white; x.drawImage(whiteOf(img), px - full / 2, py - full / 2, full, full); }
  }
  x.globalAlpha = 1;
  // a special gives off a spark now and then
  if (v.k >= 1 && v.k <= 6 && !busy && Math.random() < 0.012) twinkle(px + (Math.random() - 0.5) * c * 0.6, py + (Math.random() - 0.5) * c * 0.6, v.k === 6 ? '#fff6c4' : '#fff');
}
function cellOfV(v) { return clamp(Math.round(v.y), 0, V.H - 1) * V.W + clamp(Math.round(v.x), 0, V.W - 1); }
addEventListener('resize', () => { if (screenOn === 'game') layoutGame(); });
// the numbers above the board and the buttons below it fill in after the first frame: lay the board out again whenever its space changes
if (W.ResizeObserver) new ResizeObserver(() => { if (screenOn === 'game') layoutBoard(); }).observe($('stage'));

// ---------- the small boards of the other players ----------
function drawMini(cv, sn, m) {
  if (!sn || !sn.b) { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); return; }
  const w = sn.w || 8, h = Math.ceil(sn.b.length / w), d = DPR;
  const pw = Math.round(w * m * d), ph = Math.round(h * m * d);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; cv.style.width = w * m + 'px'; cv.style.height = h * m + 'px'; }
  const x = cv.getContext('2d'), s = m * d;
  x.clearRect(0, 0, pw, ph);
  x.fillStyle = FLOOR().mini; x.fillRect(0, 0, pw, ph);
  for (let i = 0; i < sn.b.length; i++) {
    const ch = sn.b[i], px = (i % w) * s, py = ((i / w) | 0) * s;
    if (ch === '#') { x.clearRect(px, py, s, s); continue; }
    if (ch === '.') continue;
    let col = null;
    if (ch >= '0' && ch <= '5') col = A.COL[+ch].k;
    else if (ch >= 'A' && ch <= 'F') col = A.COL['ABCDEF'.indexOf(ch)].k;
    else if (ch === 'i') col = '#ffcf3a';
    else if (ch === 'b') { x.fillStyle = '#e0382f'; x.beginPath(); rrect(x, px + s * 0.1, py + s * 0.1, s * 0.8, s * 0.8, s * 0.2); x.fill(); x.fillStyle = '#ffd84d'; x.fillRect(px + s * 0.43, py + s * 0.1, s * 0.14, s * 0.8); continue; }
    else col = '#fff3b0';
    x.fillStyle = col; x.beginPath(); x.arc(px + s / 2, py + s / 2, s * 0.42, 0, 7); x.fill();
    if (ch >= '6' && ch <= '9' || ch === 'w') { x.fillStyle = ch === '9' ? '#ff9a3c' : ch === 'w' ? '#6d5bd0' : '#e8382f'; x.beginPath(); x.arc(px + s / 2, py + s / 2, s * 0.24, 0, 7); x.fill(); }
    if (ch >= 'A' && ch <= 'F') { x.fillStyle = '#4c9a3a'; x.fillRect(px + s * 0.2, py, s * 0.14, s); x.fillRect(px + s * 0.66, py, s * 0.14, s); }
  }
}
