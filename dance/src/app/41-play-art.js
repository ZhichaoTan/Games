/* Pictures drawn once and kept: arrow keys, falling notes, circles, words, digits, sparks. Everything on the play canvas is a copy of one of these.
   Looks of the notes (skins): BASE has a painter for every picture and the colours; A.SKINS[id] (41-play-skins.js) replaces some of them. The sizes are the same for all. A.K is the look that is on. */
(function () {
  'use strict';
  const P = DN.Play, INK = P.INK, SK = Math.tan(8 * Math.PI / 180);
  /* colours as '#rgb', '#rrggbb' or 'rgb(…)' */
  const hex = c => c[0] === 'r' ? c.match(/[\d.]+/g).slice(0, 3).map(Number) : c.length === 4 ? hex('#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]) : [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mix = (a, b, k) => { const p = hex(a), q = hex(b); return 'rgb(' + p.map((v, i) => Math.round(v + (q[i] - v) * k)).join(',') + ')'; };
  const rgba = (c, a) => 'rgba(' + hex(c).join(',') + ',' + a + ')';
  const A = P.Art = { mix, rgba, dpr: 1, font: "'Smiley Sans','PingFang SC','Microsoft YaHei','Noto Sans SC','WenQuanYi Zen Hei',sans-serif", num: "'Exo 2','Smiley Sans',system-ui,sans-serif" };
  /* a picture of w × h css pixels, its middle is the origin while drawing */
  const spr = A.spr = (w, h, f) => { const c = document.createElement('canvas'), d = A.dpr; c.width = Math.max(1, Math.ceil(w * d)); c.height = Math.max(1, Math.ceil(h * d)); const g = c.getContext('2d'); g.scale(d, d); g.translate(w / 2, h / 2); f(g, w, h); return { c, w, h }; };
  A.put = (g, s, x, y, k) => { k = k === undefined ? 1 : k; g.drawImage(s.c, x - s.w * k / 2, y - s.h * k / 2, s.w * k, s.h * k); };
  const poly = (g, p, r) => { /* rounded polygon */ const n = p.length; g.beginPath(); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], z = p[(i + n - 1) % n]; const mx = (z[0] + a[0]) / 2, my = (z[1] + a[1]) / 2; if (!i) g.moveTo(mx, my); const R = Math.min(r, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, Math.hypot(z[0] - a[0], z[1] - a[1]) / 2); g.arcTo(a[0], a[1], b[0], b[1], R); } g.closePath(); };
  A.poly = poly;
  const ROT = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];
  const ARW = [[0, -.47], [.46, .03], [.2, .03], [.2, .43], [-.2, .43], [-.2, .03], [-.46, .03]];
  const arrow = A.arrow = (g, dir, s, fill, line, lw) => { g.save(); g.rotate(ROT[dir]); poly(g, ARW.map(p => [p[0] * s, p[1] * s]), s * .07); g.lineJoin = 'round'; if (line) { g.lineWidth = lw || s * .16; g.strokeStyle = line; g.stroke(); } g.fillStyle = fill; g.fill(); g.restore(); };
  const glyph = (...a) => K.glyph(...a);
  /* the sign on reversed keys: two arrows turning round each other */
  const turn = (g, s, col) => { g.strokeStyle = g.fillStyle = col; g.lineWidth = s * .19; g.lineCap = 'butt'; for (let i = 0; i < 2; i++) { g.save(); g.rotate(i * Math.PI); g.beginPath(); g.arc(0, 0, s * .32, Math.PI * 1.08, Math.PI * 1.82); g.stroke(); g.beginPath(); const x = s * .32 * Math.cos(Math.PI * 1.86), y = s * .32 * Math.sin(Math.PI * 1.86); g.moveTo(x + s * .2, y - s * .06); g.lineTo(x - s * .16, y - s * .1); g.lineTo(x + s * .06, y + s * .24); g.closePath(); g.fill(); g.restore(); } };
  const slab = A.slab = (w, h) => { const o = h * SK / 2; return [[-w / 2 + o, -h / 2], [w / 2 + o, -h / 2], [w / 2 - o, h / 2], [-w / 2 - o, h / 2]]; };

  /* soft light inside a clip: from the bottom edge, and a small glint */
  const lift = (g, w, h, col, a) => { const q = g.createRadialGradient(0, h * .62, 0, 0, h * .62, w * .62); q.addColorStop(0, rgba(col, a)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(-w, -h, 2 * w, 2 * h); };
  const glint = A.glint = (g, x, y, s, col) => { g.save(); g.translate(x, y); g.fillStyle = col || '#fff'; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * s, Math.sin(a) * s); const b = a + Math.PI / 4; g.quadraticCurveTo(Math.cos(b) * s * .1, Math.sin(b) * s * .1, Math.cos(a + Math.PI / 2) * s, Math.sin(a + Math.PI / 2) * s); } g.fill(); g.restore(); };
  const badge = A.badge = (g, x, y, s, edge) => { g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, s * .54, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = s * .12; g.strokeStyle = edge || INK; g.stroke(); turn(g, s, '#d81e35'); g.restore(); };
  /* one arrow key; st: 'on' waiting, 'lit' typed */
  const key = (k, dir, st, rev) => spr(k * 1.5, k * 1.5, g => {
    const col = rev ? P.RED : P.LANE[dir], w = k * .9, h = k * .92, r = k * .17, lit = st === 'lit';
    if (lit) halo(g, k, col);
    g.save(); g.shadowColor = 'rgba(4,2,18,.65)'; g.shadowBlur = k * .12 * A.dpr; g.shadowOffsetY = k * .05 * A.dpr; poly(g, slab(w, h), r); g.fillStyle = INK; g.fill(); g.restore();
    /* lip, face, gloss */
    g.save(); poly(g, slab(w - 3, h - 3), r); g.clip(); g.fillStyle = lit ? mix(col, '#ffffff', .35) : mix(col, INK, .52); g.fillRect(-k, -k, 2 * k, 2 * k); g.restore();
    g.save(); g.translate(k * .008, -k * .045); poly(g, slab(w - 4, h * .9 - 3), r * .92); g.clip();
    let q = g.createLinearGradient(0, -h / 2, 0, h / 2); if (lit) { q.addColorStop(0, '#ffffff'); q.addColorStop(.55, mix(col, '#ffffff', .82)); q.addColorStop(1, mix(col, '#ffffff', .5)); } else { q.addColorStop(0, mix(col, '#ffffff', .26)); q.addColorStop(.46, col); q.addColorStop(1, mix(col, INK, .36)); }
    g.fillStyle = q; g.fillRect(-k, -k, 2 * k, 2 * k); if (!lit) lift(g, w, h, mix(col, '#ffffff', .35), .55);
    if (rev && !lit) { g.fillStyle = 'rgba(60,0,16,.3)'; for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(i * k * .24, -k); g.lineTo(i * k * .24 + k * .11, -k); g.lineTo(i * k * .24 - k * .89, k); g.lineTo(i * k * .24 - k, k); g.fill(); } }
    q = g.createLinearGradient(0, -h / 2, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.72)'); q.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = q; g.beginPath(); g.ellipse(-k * .05, -h * .55, k * .72, h * .46, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.translate(k * .008, -k * .045); poly(g, slab(w - 5, h * .9 - 4), r * .9); g.lineWidth = Math.max(1.2, k * .032); g.strokeStyle = lit ? '#fff' : 'rgba(255,255,255,.72)'; g.stroke(); g.restore();
    g.save(); g.translate(0, -k * .04); if (lit) arrow(g, dir, k * .56, rev ? '#d81e35' : mix(col, INK, .42)); else { g.save(); g.translate(0, k * .025); arrow(g, dir, k * .56, 'rgba(12,10,30,.5)', 'rgba(12,10,30,.5)', k * .13); g.restore(); arrow(g, dir, k * .56, '#fff', mix(col, INK, .82), k * .12); } g.restore();
    glint(g, -k * .29, -k * .35, k * .09, 'rgba(255,255,255,.95)'); if (rev) badge(g, k * .35, -k * .35, k * .37);
  });
  /* the light round a typed key */
  const halo = A.halo = (g, k, col) => { const q = g.createRadialGradient(0, 0, k * .2, 0, 0, k * .75); q.addColorStop(0, rgba(col, .95)); q.addColorStop(.6, rgba(col, .4)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(-k * .75, -k * .75, k * 1.5, k * 1.5); };
  /* falling notes: the plate itself points where its arrow points, so lanes differ by shape as well as colour */
  const PLATE = A.PLATE = [[[-.5, 0], [-.4, -.5], [.47, -.5], [.4, 0], [.47, .5], [-.4, .5]], [[-.48, -.5], [.48, -.5], [.48, .12], [0, .56], [-.48, .12]], [[-.48, .5], [.48, .5], [.48, -.12], [0, -.56], [-.48, -.12]], [[.5, 0], [.4, -.5], [-.47, -.5], [-.4, 0], [-.47, .5], [.4, .5]]];
  const plate = (w, h, lane) => spr(w * 1.16, h * 1.6 + 6, g => {
    const col = P.LANE[lane], pt = (a, b) => PLATE[lane].map(p => [p[0] * a, p[1] * b]), r = h * .2;
    g.save(); g.shadowColor = rgba(col, .75); g.shadowBlur = h * .3 * A.dpr; poly(g, pt(w, h), r); g.fillStyle = INK; g.fill(); g.restore();
    g.save(); poly(g, pt(w - 3, h - 3), r); g.clip(); g.fillStyle = mix(col, INK, .5); g.fillRect(-w, -h, 2 * w, 2 * h); g.translate(0, -h * .07);
    poly(g, pt(w - 4, h * .9 - 3), r); g.clip(); let q = g.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, mix(col, '#ffffff', .5)); q.addColorStop(.45, col); q.addColorStop(1, mix(col, INK, .26)); g.fillStyle = q; g.fillRect(-w, -h, 2 * w, 2 * h); lift(g, w * .8, h, mix(col, '#ffffff', .4), .6);
    q = g.createLinearGradient(0, -h * .5, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = q; g.fillRect(-w, -h * .5, 2 * w, h * .4); g.restore();
    g.save(); g.translate(0, -h * .03); poly(g, pt(w - 5, h - 5), r * .9); g.lineWidth = Math.max(1.4, h * .055); g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); arrow(g, lane, h * .62, '#fff', mix(col, INK, .85), h * .15); g.restore(); glint(g, -w * .4, -h * .36, h * .14);
  });
  const glow = (r, col, a, mid) => spr(r * 2, r * 2, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, rgba(col, a)); q.addColorStop(mid || .35, rgba(col, a * .45)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); });
  A.glow = glow; const arcs = Array.from({ length: 3 }, (_, i) => i * 2.094);
  const star = (s, col, n, inn) => spr(s, s, g => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, r = s * (i & 1 ? inn : .48); p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(g, p, s * .03); g.fillStyle = col; g.fill(); });
  const ring = (r, lw, col) => spr(r * 2 + lw * 2 + 4, r * 2 + lw * 2 + 4, g => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); });

  /* a slanted word or digit with a thick dark edge and two colours */
  const label = A.label = (txt, px, c1, c2, o) => { o = o || {}; const m = A.mg || (A.mg = document.createElement('canvas').getContext('2d')), f = (o.num || DN.lang !== 'zh' ? 900 : 400) + ' ' + px + 'px ' + (o.num ? A.num : A.font); m.font = f; const w = m.measureText(txt).width, e = o.edge === undefined ? px * .15 : o.edge;
    const s = spr(w + e * 2 + px * .42, px * 1.3 + e * 2, g => { g.transform(1, 0, o.num || DN.lang !== 'zh' ? -SK : 0, 1, 0, 0); g.font = f; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const y = px * .36; g.lineJoin = 'round';
      if (o.glow) { g.save(); g.shadowColor = o.glow; g.shadowBlur = px * .3 * A.dpr; g.lineWidth = e; g.strokeStyle = o.glow; g.strokeText(txt, 0, y); g.restore(); }
      if (e) { g.lineWidth = e * 2; g.strokeStyle = INK; g.strokeText(txt, 0, y); g.strokeText(txt, 0, y + px * .05); }
      if (o.rim) { g.lineWidth = e * .8; g.strokeStyle = '#fff'; g.strokeText(txt, 0, y); }
      const q = g.createLinearGradient(0, -px * .42, 0, px * .42); q.addColorStop(0, mix(c1, '#ffffff', .65)); q.addColorStop(.44, o.plain ? c1 : mix(c1, '#ffffff', .35)); q.addColorStop(.46, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fillText(txt, 0, y); });
    s.tw = w; return s; };
  /* sparks and what jumps out at a hit; the numbers are fixed (P.SP in 42-play-fx.js), the last ones belong to the chosen hit */
  const dia = (s, c, o) => spr(s, s, g => { g.beginPath(); g.moveTo(0, -s * .46); g.lineTo(s * .34, 0); g.lineTo(0, s * .46); g.lineTo(-s * .34, 0); g.closePath(); if (o) { g.lineWidth = s * .1; g.strokeStyle = c; g.stroke(); } else { g.fillStyle = c; g.fill(); } });
  const streak = c => spr(46, 8, g => { const q = g.createLinearGradient(-23, 0, 23, 0); q.addColorStop(0, rgba(c, 0)); q.addColorStop(.55, rgba(c, .9)); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.beginPath(); g.moveTo(-23, 0); g.quadraticCurveTo(12, -4.4, 20, -2.4); g.quadraticCurveTo(24, 0, 20, 2.4); g.quadraticCurveTo(12, 4.4, -23, 0); g.fill(); });
  A.trial = null; const on = k => A.trial && A.trial[k] !== undefined ? A.trial[k] : DN.Gear ? DN.Gear.on(k) : ''; A.hit = () => on('hit');
  A.hits = {};          // per hit: { sp: () => [pictures], mo: how they move, pop: () => [pictures, 100 wide; .add = pure light] }
  A.bits = (S, id) => {
    S.sp = [star(22, '#ffffff', 4, .1), star(20, '#ffe14a', 5, .22), star(18, '#ff8fbd', 4, .14), star(18, '#7fecff', 4, .14), spr(16, 16, g => { poly(g, slab(12, 6), 1); g.fillStyle = '#fff'; g.fill(); })];
    for (let i = 0; i < 4; i++) S.sp.push(spr(18, 18, g => { poly(g, slab(12, 7), 1.5); g.fillStyle = P.LANE[i]; g.fill(); }));
    for (let i = 0; i < 4; i++) S.sp.push(dia(19, TL[i]), dia(24, TH[i], 1)); S.sp.push(dia(16, '#ffffff'), dia(26, '#ffffff', 1)); for (const c of ['#ffffff', '#ffe14a', '#ff5fa2', '#4fe0ff', '#7dffa8']) S.sp.push(streak(c));
    /* the flare: a cross of light */
    S.pop = [spr(100, 100, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 30); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-50, -50, 100, 100); glint(g, 0, 0, 50, '#fff'); g.rotate(Math.PI / 4); glint(g, 0, 0, 26, 'rgba(255,255,255,.8)'); })]; S.pop[0].add = 1;
    const H = A.hits[id]; if (H) { S.sp.push(...H.sp()); S.pop.push(...H.pop()); if (P.MO) for (let i = 24; i < 64; i++) P.MO[i] = H.mo || 0; } };
  A.digits = (px, c1, c2, o) => { const d = []; for (let i = 0; i < 10; i++) d.push(label(String(i), px, c1, c2, Object.assign({ num: true }, o))); d.adv = Math.max(...d.map(s => s.tw)) * 1.01; d.px = px; return d; };
  /* a number from digit pictures, middle at x; no text is made while playing */
  const buf = new Int8Array(10); A.number = (g, d, n, x, y, k, al) => { let c = 0; n = Math.max(0, n | 0); do { buf[c++] = n % 10; n = n / 10 | 0; } while (n && c < 10); const a = d.adv * k; let x0 = al === 'l' ? x + a / 2 : al === 'r' ? x - a * (c - .5) : x - a * (c - 1) / 2; for (let i = c - 1; i >= 0; i--, x0 += a) A.put(g, d[buf[i]], x0, y, k); return a * c; };

  let sig = '', K = {};
  A.build = (L, dpr) => {
    const s = [L.mode, dpr, L.W, L.H, L.touch, DN.lang, A.ready, L.r && L.r.toFixed(1), L.gap && L.gap.toFixed(1), L.lw && L.lw.toFixed(1), L.nh && L.nh.toFixed(1), A.want(), A.hit()].join(); if (s === sig) return; sig = s; A.dpr = dpr; A.use(A.want()); const em = L.em, S = A.S = {};
    S.word = {}; for (const j of P.J) { const c = P.JC[j]; S.word[j] = label(DN.T('pl_' + j), em * (DN.lang === 'zh' ? 1 : .86), c[0], c[1], { glow: j === 'perfect' ? 'rgba(255,61,139,.7)' : j === 'great' ? 'rgba(37,224,255,.5)' : null }); }
    S.x = label('×', em * .84, '#ffe14a', '#ff3d8b'); S.pxn = A.digits(em * .92, '#fff3a8', '#ff5a9a');
    S.combo = A.digits(em * .82, '#ffffff', '#7fdcff'); S.comboF = A.digits(em * .82, '#fff3a0', '#ff4f8f', { glow: 'rgba(255,61,139,.5)' });
    S.comboW = label(DN.T('pl_combo'), em * .34, '#ffffff', '#bfe9ff', { edge: em * .06, plain: 1 }); S.early = label(DN.T('pl_early'), Math.max(14, em * .34), '#d6f6ff', '#7ee2ff', { edge: em * .06, plain: 1 }); S.late = label(DN.T('pl_late'), Math.max(14, em * .34), '#ffe0ea', '#ff9cc0', { edge: em * .06, plain: 1 });
    const ce = Math.min(L.W * .34, L.H * .34, 190); S.count = [label(DN.T('pl_go'), ce * (DN.lang === 'zh' ? .52 : .56), '#ffe14a', '#ff3d8b', { glow: 'rgba(255,61,139,.8)' }), label('1', ce, '#fff', '#25e0ff', { num: 1 }), label('2', ce, '#fff', '#25e0ff', { num: 1 }), label('3', ce, '#fff', '#25e0ff', { num: 1 }), label(DN.T('pl_ready'), ce * .42, '#fff', '#b9a6ff')];
    S.fever = label(DN.T('pl_fever'), Math.min(L.W * (DN.lang === 'zh' ? .185 : .155), L.H * .15, 104), '#ffe14a', '#ff3d8b', { glow: 'rgba(255,61,139,.8)' });
    const eb = Math.min(L.W * .135, L.H * .17, 84); S.full = label(DN.T('pl_full'), eb * (DN.lang === 'zh' ? 1.5 : 1), '#ffffff', '#25e0ff', { glow: 'rgba(37,224,255,.8)' }); S.all = label(DN.T('pl_all'), eb * (DN.lang === 'zh' ? 1.35 : 1), '#ffe14a', '#ff3d8b', { glow: 'rgba(255,61,139,.8)' }); S.end = label(DN.T('pl_end'), eb * (DN.lang === 'zh' ? 1.5 : 1), '#ffffff', '#b9a6ff', { glow: 'rgba(138,107,255,.7)' });
    S.glow = {}; for (const j of P.J) S.glow[j] = glow(64, P.JC[j][1], j === 'miss' ? .35 : .85); S.white = glow(48, '#ffffff', 1, .22);
    A.bits(S, A.hit());
    S.ring = {}; for (const j of P.J) S.ring[j] = ring(60, 7, P.JC[j][j === 'perfect' ? 0 : 1]);
    if (L.mode === 'classic') classic(S, L); else if (L.mode === 'fall') fall(S, L); else if (L.mode === 'star') stars(S, L); else bubble(S, L);
  };
  /* a few pictures of the look that is on, for the wardrobe: keys k wide, one of each other note, sparks. renew: the next song draws its own again */
  A.mini = (k, dpr) => { sig = ''; A.dpr = dpr; A.use(A.want()); const D = [0, 1, 2, 3], S = { k, L: { mode: 'mini', W: 9e3, H: 9e3 } }; S.on = D.map(d => K.key(k, d, 'on')); S.lit = D.map(d => K.key(k, d, 'lit')); S.more = [K.plate(k * 1.16, k * .56, 3), K.bub(k * .42, A.BC[1]), K.orb(k * .42, A.TH[0], A.TL[0])]; S.glow = {}; S.ring = {}; for (const j of P.J) { S.glow[j] = glow(64, P.JC[j][1], j === 'miss' ? .35 : .85); S.ring[j] = ring(60, 7, P.JC[j][j === 'perfect' ? 0 : 1]); } A.bits(S, A.hit()); return S; };
  A.renew = () => { sig = ''; A.use(A.want()); };
  /* ---- small shapes for all painters ---- */
  const disc = A.disc = (g, R, c1, c2, c3) => { const q = g.createRadialGradient(-R * .28, -R * .4, R * .08, 0, 0, R); q.addColorStop(0, c1); q.addColorStop(.55, c2); q.addColorStop(1, c3); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = q; g.fill(); }, circ = A.circ = (g, R, w, col) => { g.beginPath(); g.arc(0, 0, R, 0, 7); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  /* a dark disc with a shine of one colour round it */
  const seat = A.seat = (g, R, col, blur, fill) => { g.save(); g.shadowColor = col; g.shadowBlur = blur * A.dpr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = fill || INK; g.fill(); g.restore(); };
  const shine = A.shine = (g, R, a) => { g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); const q = g.createLinearGradient(0, -R, 0, 0); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, -R * .72, R * .84, R * .56, 0, 0, 7); g.fill(); g.restore(); };
  const spark8 = A.spark8 = (g, R, col) => { const p = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = R * (i & 1 ? .35 : 1); p.push([Math.cos(a) * q, Math.sin(a) * q]); } poly(g, p, R * .06); g.fillStyle = col; g.fill(); };
  const chev = (s, col, edge) => spr(s * 1.6, s * 1.6, g => { g.lineCap = g.lineJoin = 'round'; const p = () => { g.beginPath(); g.moveTo(-s * .24, -s * .42); g.lineTo(s * .24, 0); g.lineTo(-s * .24, s * .42); g.stroke(); }; if (edge) { g.lineWidth = s * .46; g.strokeStyle = INK; p(); } g.lineWidth = s * .24; g.strokeStyle = col; p(); });
  /* the outline of the band that leads a swipe to the next point */
  A.swipeWay = (g, G, r) => { const x0 = -G / 2, x1 = G / 2 + r * .75, h = r * .5; g.beginPath(); g.moveTo(x0, -h); g.lineTo(x1 - r * .95, -h); g.lineTo(x1 - r * .95, -h * 1.75); g.lineTo(x1, 0); g.lineTo(x1 - r * .95, h * 1.75); g.lineTo(x1 - r * .95, h); g.lineTo(x0, h); g.closePath(); return [x0, x1, h]; };
  /* clear lines of the line of points: [x of its ends, stroke with soft ends] */
  A.railWay = (g, L) => { const x = Math.min(L.W / 2 + 4, L.gap * 2.75); return { x, bar(w, col, y) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(-x, y || 0); g.lineTo(x, y || 0); g.stroke(); }, fade(a, b) { const k = g.createLinearGradient(-x, 0, x, 0); k.addColorStop(0, a); k.addColorStop(.12, b); k.addColorStop(.88, b); k.addColorStop(1, a); return k; } }; };

  /* ---- the usual look: colours, then one painter for each picture. Star has four colours of the line (0 blue, 1 green, 2 orange, 3 pink while the crowd is wild) ---- */
  const BASE = {
    lane: ['#ff3d8b', '#25e0ff', '#ffe14a', '#58e08a'], bc: ['#ff3d8b', '#25c4ff', '#ffb52a', '#3fd873'], th: ['#2f8bff', '#22cf7a', '#ff9322', '#ff3d8b'], tl: ['#9fe8ff', '#c4ffd8', '#ffe27a', '#ffd0f0'],
    edge: '#ffffff', heart: '#f4faff',         // edge of long notes and slides, middle of ribbons
    glyph: arrow, key, plate,
    /* a covered key (mod hidden) */
    blank: k => spr(k * 1.5, k * 1.5, g => { poly(g, slab(k * .9, k * .92), k * .17); g.fillStyle = 'rgba(12,10,30,.86)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(0, 0, k * .09, 0, 7); g.fill(); }),
    bar: (bw, bh) => spr(bw + 24, bh + 24, g => { const o = bh * SK / 2; g.save(); g.shadowColor = 'rgba(4,2,18,.7)'; g.shadowBlur = 10 * A.dpr; poly(g, slab(bw, bh), bh * .32); g.fillStyle = 'rgba(12,10,30,.88)'; g.fill(); g.restore(); poly(g, slab(bw - 4, bh - 4), bh * .26); const q = g.createLinearGradient(-bw / 2, 0, bw / 2, 0); q.addColorStop(0, 'rgba(37,224,255,.08)'); q.addColorStop(.75, 'rgba(37,224,255,.62)'); q.addColorStop(1, 'rgba(255,61,139,.4)'); g.fillStyle = q; g.fill(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.62)'; g.stroke(); g.save(); poly(g, slab(bw - 6, bh - 6), bh * .22); g.clip(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(-bw, -bh / 2, 2 * bw, bh * .4); g.restore();
      for (let i = 1; i < 16; i++) { if (i > 10 && i < 14) continue; const x = -bw / 2 + bw * i / 16, b = i % 4 === 0, s = b ? .3 : .14; g.beginPath(); g.moveTo(x + o * s * 2, -bh * s); g.lineTo(x - o * s * 2, bh * s); g.lineWidth = b ? 2.2 : 1.4; g.strokeStyle = `rgba(255,255,255,${b ? .6 : .22})`; g.stroke(); } }),
    zone: (z, bh, on) => spr(z + 40, bh + 44, g => { const o = bh * SK / 2; if (on) { g.save(); g.shadowColor = 'rgba(255,61,139,.95)'; g.shadowBlur = 16 * A.dpr; poly(g, slab(z, bh + 9), bh * .3); g.fillStyle = INK; g.fill(); g.restore(); } poly(g, slab(z, bh + 9), bh * .3); const q = g.createLinearGradient(-z / 2, 0, z / 2, 0); if (on) { q.addColorStop(0, '#ff3d8b'); q.addColorStop(.3, '#ffe14a'); q.addColorStop(.7, '#ffe14a'); q.addColorStop(1, '#ff3d8b'); } else { q.addColorStop(0, 'rgba(138,107,255,.55)'); q.addColorStop(1, 'rgba(138,107,255,.55)'); } g.fillStyle = q; g.fill(); if (on) { g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-z, -bh, 2 * z, bh * .86); g.restore(); poly(g, slab(z, bh + 9), bh * .3); } g.lineWidth = 2.2; g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.55)'; g.stroke(); g.beginPath(); g.moveTo(o * 1.1, -bh * .5); g.lineTo(-o * 1.1, bh * .5); g.lineWidth = 3; g.strokeStyle = on ? 'rgba(12,10,30,.75)' : 'rgba(255,255,255,.4)'; g.stroke(); if (on) A.pin(g, bh, '#fff', INK); }),
    ball: br => spr(br * 5, br * 5, g => { let q = g.createRadialGradient(0, 0, br * .4, 0, 0, br * 2.4); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(.4, 'rgba(37,224,255,.35)'); q.addColorStop(1, 'rgba(37,224,255,0)'); g.fillStyle = q; g.fillRect(-br * 2.5, -br * 2.5, br * 5, br * 5); g.beginPath(); g.arc(0, 0, br, 0, 7); g.fillStyle = INK; g.fill(); q = g.createRadialGradient(-br * .3, -br * .35, 0, 0, 0, br); q.addColorStop(0, '#fff'); q.addColorStop(.55, '#eafcff'); q.addColorStop(1, '#8fe9ff'); g.beginPath(); g.arc(0, 0, br * .84, 0, 7); g.fillStyle = q; g.fill(); }),
    trail: br => spr(br * 5, br * 1.2, g => { const q = g.createLinearGradient(-br * 2.5, 0, br * 2.5, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(200,248,255,.75)'); g.fillStyle = q; g.beginPath(); g.moveTo(-br * 2.5, 0); g.lineTo(br * 2.5, -br * .55); g.lineTo(br * 2.5, br * .55); g.fill(); }),
    /* fall: end of a long note, the place on the line where a plate is hit, edges of the lanes */
    cap: (w, h, i) => spr(w, h, g => { poly(g, slab(w - 6, h - 4), 3); g.fillStyle = mix(P.LANE[i], '#ffffff', .55); g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.stroke(); }),
    goalAt: (g, w, h, i) => { poly(g, PLATE[i].map(p => [p[0] * w, p[1] * h]), h * .2); g.fillStyle = 'rgba(12,10,30,.5)'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = 'rgba(255,255,255,.92)'; g.shadowColor = P.LANE[i]; g.shadowBlur = 10 * A.dpr; g.stroke(); g.shadowBlur = 0; },
    laneLine: i => i % 4 ? ['rgba(255,255,255,.3)', 1.4] : ['rgba(255,255,255,.85)', 3],
    /* bubble. bub: a circle that is hit; wait: dark, its colour (fill) grows from the middle and fills it when it is time; goal: the end of a slide; ride: what runs along a slide */
    bub: (r, c) => spr(r * 2.7, r * 2.7, g => { seat(g, r, rgba(c, .9), r * .3); disc(g, r - 1, mix(c, '#ffffff', .5), c, mix(c, INK, .4)); circ(g, r * .9, r * .14, '#fff'); shine(g, r * .8, .6); }),
    wait: (r, c) => spr(r * 2.5, r * 2.5, g => { seat(g, r, 'rgba(4,2,18,.8)', r * .22, mix(c, INK, .74)); circ(g, r * .92, r * .15, '#fff'); }),
    fill: (r, c) => spr(r * 2, r * 2, g => { disc(g, r * .86, mix(c, '#ffffff', .45), c, mix(c, INK, .2)); shine(g, r * .8, .42); }),
    goal: (r, c) => spr(r * 2, r * 2, g => { g.beginPath(); g.arc(0, 0, r * .66, 0, 7); g.fillStyle = INK; g.fill(); circ(g, r * .66, r * .14, '#fff'); g.beginPath(); g.arc(0, 0, r * .34, 0, 7); g.fillStyle = '#ffe14a'; g.fill(); }),
    chev: s => chev(s, '#ffffff'), close: (r, c) => ring(r * 2, r * .2, mix(c, '#ffffff', .62)),
    ride: (r, c) => spr(r * 2.9, r * 2.9, g => { let q = g.createRadialGradient(0, 0, r * .3, 0, 0, r * 1.45); q.addColorStop(0, rgba(c, .8)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-r * 1.45, -r * 1.45, r * 2.9, r * 2.9); q = g.createRadialGradient(-r * .2, -r * .25, 0, 0, 0, r * .62); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#fffbe0'); q.addColorStop(1, mix(c, '#ffffff', .5)); g.beginPath(); g.arc(0, 0, r * .62, 0, 7); g.fillStyle = q; g.fill(); g.lineWidth = r * .1; g.strokeStyle = INK; g.stroke(); for (const a of arcs) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(r * .16, -r * .16); g.lineTo(r * .42, 0); g.lineTo(r * .16, r * .16); g.closePath(); g.fillStyle = c; g.fill(); g.restore(); } }),
    num: r => A.digits(r * 1.02, '#fff', '#fff', { edge: r * .1, plain: 1 }),
    /* star. rail(g, L, c, l): the line; point: one of the five; orb: a note, k = undefined, 'hold', 0 or 1 (swipe left, right); swipe: the band to the next point; bend: which way a ribbon goes; tail: its end */
    rail: (g, L, c, l) => { const r = L.r, { bar, fade } = A.railWay(g, L); g.save(); g.shadowColor = c; g.shadowBlur = r * .5 * A.dpr; bar(r * .34, fade(rgba(c, 0), rgba(c, .9))); g.restore(); bar(r * .2, fade('rgba(255,255,255,0)', l)); bar(r * .07, fade('rgba(255,255,255,0)', '#ffffff')); },
    point: (r, c, l, on) => spr(r * 3.4, r * 3.4, g => { seat(g, r * 1.06, on ? '#ffffff' : c, r * (on ? .7 : .45)); disc(g, r * .98, l, mix(l, c, .5), c); disc(g, r * .76, on ? '#ffffff' : mix(c, INK, .3), on ? l : mix(c, INK, .52), on ? c : mix(c, INK, .72)); circ(g, r * .76, r * .05, 'rgba(12,10,30,.55)'); circ(g, r * 1.0, r * .06, '#ffffff'); circ(g, r * .4, r * .07, on ? '#ffffff' : rgba(l, .75)); }),
    orb: (r, c, l, k) => spr(r * 3, r * 3, g => { A.aura(g, r, c); g.beginPath(); g.arc(0, 0, r * .98, 0, 7); g.fillStyle = INK; g.fill(); if (k === 'hold') { disc(g, r * .92, '#ffffff', '#f2f8ff', l); circ(g, r * .56, r * .13, c); disc(g, r * .26, '#ffffff', l, c); } else { disc(g, r * .92, '#ffffff', '#ffffff', l); disc(g, r * .74, l, mix(l, c, .55), c); shine(g, r * .74, .85); if (k === undefined) spark8(g, r * .46, '#ffffff'); else glyph(g, k ? 3 : 0, r * .98, '#ffffff', INK, r * .2); } }),
    swipe: (G, r, d) => spr(G + r * 2.2, r * 2, g => { g.scale(d, 1); g.lineJoin = 'round'; const [x0, x1, h] = A.swipeWay(g, G, r); g.lineWidth = r * .24; g.strokeStyle = INK; g.stroke(); const q = g.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, '#8a4bff'); q.addColorStop(1, '#dcc9ff'); g.fillStyle = q; g.fill(); g.lineWidth = r * .08; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = r * .14; g.strokeStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 3; i++) { const x = G * (-.02 + i * .16); if (x + r * .2 > x1 - r) break; g.beginPath(); g.moveTo(x, -h * .55); g.lineTo(x + r * .22, 0); g.lineTo(x, h * .55); g.stroke(); } }),
    bend: (r, d) => spr(r * 1.5, r * 1.1, g => { g.scale(d, 1); g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[.34, INK], [.17, '#ffffff']]) { g.lineWidth = r * w; g.strokeStyle = c; for (const x of [-.26, .16]) { g.beginPath(); g.moveTo(r * (x - .1), -r * .28); g.lineTo(r * (x + .17), 0); g.lineTo(r * (x - .1), r * .28); g.stroke(); } } }),
    tail: (r, c, l) => spr(r * 2.4, r * 2.4, g => { g.beginPath(); g.arc(0, 0, r * .8, 0, 7); g.fillStyle = INK; g.fill(); disc(g, r * .7, '#ffffff', '#eef6ff', l); circ(g, r * .36, r * .12, c); })
  };
  /* the pointer over the bright zone; the shine round a star */
  A.pin = (g, bh, col, edge) => { g.fillStyle = col; g.beginPath(); g.moveTo(-7, -bh / 2 - 17); g.lineTo(9, -bh / 2 - 17); g.lineTo(1, -bh / 2 - 6); g.closePath(); g.lineWidth = 4; g.strokeStyle = edge; g.lineJoin = 'round'; g.stroke(); g.fill(); };
  A.aura = (g, r, c) => { const q = g.createRadialGradient(0, 0, r * .5, 0, 0, r * 1.5); q.addColorStop(0, rgba(c, .75)); q.addColorStop(.5, rgba(c, .3)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3); };
  const BC = A.BC = BASE.bc.slice(), TH = A.TH = BASE.th.slice(), TL = A.TL = BASE.tl.slice();
  A.BASE = BASE; A.SKINS = {};
  /* the look asked for: the one tried on in the wardrobe (A.trial = { note, hit }), else the chosen one */
  A.want = () => { const id = on('note'); return A.SKINS[id] ? id : ''; };
  A.use = id => { K = A.K = Object.assign({}, BASE, A.SKINS[id]); K.id = id; for (let i = 0; i < 4; i++) { P.LANE[i] = K.lane[i]; BC[i] = K.bc[i]; TH[i] = K.th[i]; TL[i] = K.tl[i]; } A.edge = K.edge; A.heart = K.heart; return K; }; A.use('');

  function classic(S, L) {
    const k = L.key, D = [0, 1, 2, 3]; S.key = { on: D.map(d => K.key(k, d, 'on')), lit: D.map(d => K.key(k, d, 'lit')), ron: D.map(d => K.key(k, d, 'on', 1)), rlit: D.map(d => K.key(k, d, 'lit', 1)), blank: K.blank(k) };
    /* the red flash on a wrong key */
    S.key.err = spr(k * 1.6, k * 1.6, g => { poly(g, slab(k * .9, k * .92), k * .17); g.save(); g.shadowColor = P.RED; g.shadowBlur = k * .25 * A.dpr; g.fillStyle = 'rgba(255,59,59,.72)'; g.fill(); g.restore(); g.lineWidth = k * .13; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath(); for (const v of [-1, 1]) { g.moveTo(-k * .2 * v, -k * .2); g.lineTo(k * .2 * v, k * .2); } g.stroke(); });
    const b = L.bar, bw = b.w, bh = b.h; S.bar = K.bar(bw, bh); S.zone = K.zone(bw * .13, bh, true); S.zoneOff = K.zone(bw * .13, bh, false); S.ball = K.ball(bh * .72); S.tail = K.trail(bh * .72);
    S.next = label(DN.T('pl_next'), 14, '#fff', '#cfc6ff', { edge: 2.6, plain: 1 }); S.nextN = A.digits(17, '#fff', '#cfc6ff', { edge: 3, plain: 1 }); S.fin = label(DN.T('pl_fin'), 17, '#ffe14a', '#ff9a3d', { edge: 3.4, plain: 1 });
    if (L.pad) pads(S, L); else S.space = spr(104, 38, g => { poly(g, slab(92, 26), 6); g.fillStyle = 'rgba(12,10,30,.86)'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); g.font = (DN.lang === 'zh' ? '400 17px ' : '900 14px ') + A.font; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(DN.T('pl_space'), 0, 5.5); });
  }
  function pads(S, L) {
    const s = L.pad.s, u = s / 2, gap = s * .022;
    /* a wheel of four petals; a thumb anywhere in a quarter of the square around it counts for its direction */
    const C0 = -Math.PI / 2, wedge = (d, on) => spr(s + 24, s + 24, g => { const c = P.LANE[d], R = u - 2, r0 = u * .27, a = Math.PI / 4 - .035, b = Math.PI / 4 - .13; g.save(); g.rotate(ROT[d]); const shape = k => { g.beginPath(); g.arc(0, 0, R - k, C0 - a + k / R, C0 + a - k / R); g.arc(0, 0, r0 + k, C0 + b - k / r0 * .7, C0 - b + k / r0 * .7, true); g.closePath(); }; g.lineJoin = 'round';
      g.save(); shape(0); g.shadowColor = on ? rgba(c, .95) : 'rgba(4,2,18,.6)'; g.shadowBlur = (on ? 15 : 8) * A.dpr; g.fillStyle = g.strokeStyle = INK; g.lineWidth = 7; g.fill(); g.stroke(); g.restore();
      let q = g.createRadialGradient(0, 0, r0, 0, 0, R); if (on) { q.addColorStop(0, c); q.addColorStop(1, mix(c, '#ffffff', .72)); } else { q.addColorStop(0, 'rgba(44,32,104,.94)'); q.addColorStop(.62, mix('#33277c', c, .16)); q.addColorStop(1, mix('#33277c', c, .5)); } shape(2); g.fillStyle = q; g.fill(); g.lineWidth = 2.4; g.strokeStyle = on ? '#fff' : c; g.stroke();
      g.save(); shape(4); g.clip(); g.beginPath(); g.arc(0, 0, R - 9, C0 - a * .82, C0 + a * .82); g.lineWidth = s * .028; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,' + (on ? .9 : .34) + ')'; g.stroke(); g.restore(); g.restore();
      const m = u * .63, dx = [-m, 0, 0, m][d], dy = [0, m, -m, 0][d]; g.translate(dx, dy); glyph(g, d, s * .2, on ? INK : c, on ? null : INK, s * .05); });
    S.pad = [0, 1, 2, 3].map(d => wedge(d, 0)); S.padOn = [0, 1, 2, 3].map(d => wedge(d, 1));
    const d = L.ok.d, r = d / 2; const ok = st => spr(d + 36, d + 36, g => { const c = st ? '#ff3d8b' : '#5a4a9c'; g.save(); g.shadowColor = st ? 'rgba(255,61,139,.9)' : 'rgba(4,2,18,.6)'; g.shadowBlur = (st ? 16 : 8) * A.dpr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = INK; g.fill(); g.restore(); let q = g.createLinearGradient(0, -r, 0, r); if (st === 2) { q.addColorStop(0, '#fff'); q.addColorStop(1, '#ffb0cf'); } else { q.addColorStop(0, mix(c, '#ffffff', .3)); q.addColorStop(.5, c); q.addColorStop(1, mix(c, INK, .35)); } g.beginPath(); g.arc(0, 0, r - 3, 0, 7); g.fillStyle = q; g.fill(); g.save(); g.clip(); q = g.createLinearGradient(0, -r, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,.04)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, -r * .62, r * .92, r * .6, 0, 0, 7); g.fill(); g.restore(); g.beginPath(); g.arc(0, 0, r - 4, 0, 7); g.lineWidth = 2.4; g.strokeStyle = st ? '#fff' : 'rgba(255,255,255,.5)'; g.stroke(); });
    S.ok = [ok(0), ok(1), ok(2)]; S.okW = label(DN.T('pl_ok'), d * (DN.lang === 'zh' ? .3 : .36), '#fff', '#ffe3ef', { edge: d * .035 }); S.okR = ring(r, 4, '#ffffff');
  }
  function fall(S, L) {
    S.note = [0, 1, 2, 3].map(i => K.plate(L.nw, L.nh, i)); S.tailEnd = [0, 1, 2, 3].map(i => K.cap(L.nw * .8, L.nh * .4, i));
    /* the lanes, drawn once at the full size of the screen part they cover */
    const { cx, w, line, top, vy, H } = L, yb = H, sc = y => (y - vy) / (line - vy), x = (i, y) => cx + (i - 2) * L.lw * sc(y); S.laneY = top;
    S.lanes = spr(L.W, yb - top, (g, W, h) => { g.translate(-W / 2, -h / 2 - top); const quad = (a, b, y0, y1) => { g.beginPath(); g.moveTo(x(a, y0), y0); g.lineTo(x(b, y0), y0); g.lineTo(x(b, y1), y1); g.lineTo(x(a, y1), y1); g.closePath(); };
      let q = g.createLinearGradient(0, top, 0, line); q.addColorStop(0, 'rgba(12,10,30,0)'); q.addColorStop(.3, 'rgba(12,10,30,.42)'); q.addColorStop(1, 'rgba(12,10,30,.74)'); g.fillStyle = q; quad(0, 4, top, yb); g.fill();
      for (let i = 0; i < 4; i++) { q = g.createLinearGradient(0, top, 0, line); q.addColorStop(0, rgba(P.LANE[i], 0)); q.addColorStop(1, rgba(P.LANE[i], .2)); g.fillStyle = q; quad(i, i + 1, top, yb); g.fill(); }
      for (let i = 0; i < 5; i++) { const [c, lw] = K.laneLine(i); g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x(i, top), top); g.lineTo(x(i, yb), yb); g.stroke(); }
      /* the lines come out of nothing at the top */ g.save(); g.globalCompositeOperation = 'destination-in'; q = g.createLinearGradient(0, top, 0, line); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.5, 'rgba(0,0,0,.8)'); q.addColorStop(.8, '#000'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, top, W, h); g.restore();
      /* below the line: where fingers go */
      const nh = L.nh; q = g.createLinearGradient(0, line, 0, yb); q.addColorStop(0, 'rgba(26,20,64,.55)'); q.addColorStop(1, 'rgba(12,10,30,.9)'); g.fillStyle = q; quad(0, 4, line + nh * .5, yb); g.fill();
      if (yb - line > nh * 1.1) for (let i = 0; i < 4; i++) { const yy = Math.min(line + (yb - line) * .5 + nh * .1, line + 96), s = Math.min(L.lw * .4, (yb - line) * .36); g.save(); g.translate((x(i, yy) + x(i + 1, yy)) / 2, yy); g.globalAlpha = .8; glyph(g, i, s, rgba(P.LANE[i], .9), 'rgba(12,10,30,.7)', s * .16); if (!L.touch) { g.globalAlpha = 1; g.font = '700 ' + Math.max(14, s * .42) + 'px ' + A.num; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('DFJK'[i], 0, s * .5 + Math.max(15, s * .5)); } g.restore(); } });
    S.line = spr(w + 60, L.nh * 1.25 + 40, g => { for (let i = 0; i < 4; i++) { g.save(); g.translate((i - 1.5) * L.lw, 0); K.goalAt(g, L.nw - 2, L.nh * .98, i); g.restore(); } });
    S.beam = [0, 1, 2, 3].map(i => spr(L.w, line - top, (g, W, h) => { g.translate(-cx, -h / 2 - top); const q = g.createLinearGradient(0, top + h * .25, 0, line); q.addColorStop(0, rgba(P.LANE[i], 0)); q.addColorStop(1, rgba(P.LANE[i], .62)); g.fillStyle = q; g.beginPath(); g.moveTo(x(i, top), top); g.lineTo(x(i + 1, top), top); g.lineTo(x(i + 1, line), line); g.lineTo(x(i, line), line); g.fill(); }));
    S.padHit = [0, 1, 2, 3].map(i => spr(L.lw * 1.5, Math.max(20, yb - line), (g, W, h) => { g.translate(-cx - (i - 1.5) * L.lw, -h / 2 - line); const q = g.createLinearGradient(0, line, 0, yb); q.addColorStop(0, rgba(P.LANE[i], .75)); q.addColorStop(1, rgba(P.LANE[i], .15)); g.fillStyle = q; g.beginPath(); g.moveTo(x(i, line), line); g.lineTo(x(i + 1, line), line); g.lineTo(x(i + 1, yb), yb); g.lineTo(x(i, yb), yb); g.fill(); }));
    S.lglow = [0, 1, 2, 3].map(i => glow(L.lw * .8, P.LANE[i], .95));
  }
  function bubble(S, L) {
    const r = L.r, all = f => BC.map((c, i) => f(r, c, i)); S.bub = all(K.bub); S.wait = all(K.wait); S.fill = all(K.fill); S.goal = all(K.goal); S.apr = all(K.close); S.balls = all(K.ride); S.num = K.num(r);
    S.halo = BC.map(c => spr(r * 4.4, r * 4.4, g => { const q = g.createRadialGradient(0, 0, r * .9, 0, 0, r * 2.2); q.addColorStop(0, rgba(c, .85)); q.addColorStop(.35, rgba(c, .36)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r * 2.2, 0, 7); g.closePath(); g.moveTo(r * .9, 0); g.arc(0, 0, r * .9, 0, 7); g.fill('evenodd'); }));
    S.now = spr(r * 3.2, r * 3.2, g => { g.save(); g.shadowColor = '#ffe14a'; g.shadowBlur = r * .4 * A.dpr; circ(g, r * 1.12, r * .2, '#ffe14a'); g.restore(); });
    /* arrows along a slide; the arrow that runs before the ball, to be seen beside a finger */
    S.chev = K.chev(r * .62); S.lead = chev(r * .4, '#ffffff', 1); S.aim = chev(r * .86, '#ffe14a', 1);
    S.follow = ring(r * 1.5, r * .13, '#ffffff'); S.wordS = {}; const e = Math.max(17, r * .52); for (const j of P.J) S.wordS[j] = label(DN.T('pl_' + j), e * (DN.lang === 'zh' ? 1.1 : .9), P.JC[j][0], P.JC[j][1], { edge: e * .16, plain: 1 });
  }
  function stars(S, L) {
    const r = L.r, G = L.gap, all = f => TH.map((c, i) => f(r, c, TL[i], i));
    /* the line: a dark band to read it on a bright stage, then the look's own line, keys below it on a computer */
    S.rail = TH.map((c, i) => spr(L.W, r * 7, (g, W, h) => { const q = g.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, 'rgba(8,6,26,0)'); q.addColorStop(.42, 'rgba(8,6,26,.5)'); q.addColorStop(.62, 'rgba(8,6,26,.5)'); q.addColorStop(1, 'rgba(8,6,26,0)'); g.fillStyle = q; g.fillRect(-W / 2, -h / 2, W, h); g.lineCap = 'butt'; K.rail(g, L, c, TL[i]);
      if (!L.touch) for (let k = 0; k < 5; k++) { const y = r * 1.95, w = k === 2 ? r * 1.9 : r * .92; g.save(); g.translate((k - 2) * G, y); poly(g, slab(w, r * .86), r * .16); g.fillStyle = 'rgba(12,10,30,.86)'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke(); g.font = k === 2 && DN.lang === 'zh' ? '400 ' + r * .5 + 'px ' + A.font : '900 ' + r * (k === 2 ? .4 : .54) + 'px ' + A.num; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(k === 2 ? DN.T('pl_space') : 'DF JK'[k], 0, r * (k === 2 ? .17 : .2)); g.restore(); } }));
    /* by touch the strip below a ring belongs to its key: it lights up under the finger */
    if (L.touch) S.strip = TH.map((c, i) => spr(G, L.H - L.line, (g, w, h) => { const q = g.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, rgba(TL[i], .62)); q.addColorStop(.45, rgba(c, .34)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; for (const k of [1, .78]) { g.globalAlpha = k === 1 ? .45 : .75; g.beginPath(); g.moveTo(-r * .8 * k, -h / 2); g.lineTo(r * .8 * k, -h / 2); g.lineTo(w * .47 * k, h / 2); g.lineTo(-w * .47 * k, h / 2); g.fill(); } }));
    S.pt = all((r, c, l) => K.point(r, c, l, 0)); S.ptOn = all((r, c, l) => K.point(r, c, l, 1));
    /* notes: a bright ball; a ribbon starts with a white one; a swipe has an arrow */
    S.orb = TH.map((c, i) => K.orb(r, c, TL[i])); S.orbH = TH.map((c, i) => K.orb(r, c, TL[i], 'hold')); S.orbS = [0, 1].map(k => K.orb(r, '#8a4bff', '#e2d3ff', k));
    S.swipe = [-1, 1].map(d => K.swipe(G, r, d)); S.bend = [-1, 1].map(d => K.bend(r, d)); S.tail = TH.concat('#7d74a8').map((c, i) => K.tail(r, c, TL[i] || '#b9b2d6'));
    S.halo = TH.map(c => glow(r * 2.3, c, 1, .45)); S.apr = ring(r * 1.02, Math.max(2.4, r * .12), '#ffffff');
    S.beam = TH.map((c, i) => spr(r * 3.2, (L.line - L.top) * 1.05, (g, w, h) => { const q = g.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, rgba(c, 0)); q.addColorStop(.6, rgba(TL[i], .3)); q.addColorStop(1, rgba(TL[i], .95)); g.fillStyle = q; for (const k of [.5, .3, .13]) { g.globalAlpha = k === .5 ? .35 : .6; g.beginPath(); g.moveTo(-w * k * .55, -h / 2); g.lineTo(w * k * .55, -h / 2); g.lineTo(w * k, h / 2); g.lineTo(-w * k, h / 2); g.fill(); } }));
    S.combo = A.digits(L.em * .82, '#ffffff', '#bfe9ff'); S.wordS = {}; const e = Math.max(15, Math.min(r * .62, 27)); for (const j of P.J) S.wordS[j] = label(DN.T('pl_' + j), e * (DN.lang === 'zh' ? 1.16 : .92), P.JC[j][0], P.JC[j][1], { edge: e * .16, plain: 1 });
  }
  /* fonts: canvas text only takes a font that is already there */
  A.fonts = async () => { const cs = getComputedStyle(document.documentElement), f = cs.getPropertyValue('--font-show').trim() || cs.getPropertyValue('--fd').trim(), n = cs.getPropertyValue('--font-num').trim() || cs.getPropertyValue('--fn').trim(); if (f) A.font = f; if (n) A.num = n; if (document.fonts && document.fonts.load) { const t = Object.values(DN.WORDS[DN.lang]).filter(s => typeof s === 'string').join('').slice(0, 1) + P.J.map(j => DN.T('pl_' + j)).join('') + DN.T('pl_combo') + DN.T('pl_fever') + DN.T('pl_go') + DN.T('pl_ready') + DN.T('pl_full') + DN.T('pl_all') + DN.T('pl_end') + DN.T('pl_ok'); await Promise.race([Promise.all([document.fonts.load('900 40px ' + A.font, t), document.fonts.load('900 40px ' + A.num, '0123456789×')]).catch(() => { }), new Promise(r => setTimeout(r, 2500))]); } A.ready = 1; };
})();
