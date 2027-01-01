/* The clothes on the flat animals. The small pictures of the wardrobe are cut out once and laid on the ball (where they turn with it) or on the runner. */
(function () {
  'use strict';
  const FA = TT.FlatArt, { clamp } = TT, PI = Math.PI, D = PI / 180, hyp = Math.hypot, max = Math.max, SH = {}, CUT = {};
  const sheet = n => SH[n] || (SH[n] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete SH[n]; no(new Error(n)); }; i.src = TT.Files.url(n); })); FA.sheet = sheet;
  /* one piece without the empty edge; the thin straps under things for the back go away. w, h = size in cells, c = its colour */
  function cut(img, i, place) {
    const s = Math.floor(img.width / 8), cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, i % 8 * s, Math.floor(i / 8) * s, s, s, 0, 0, s, s); const q = c.getImageData(0, 0, s, s), d = q.data, on = (x, y) => d[(y * s + x) * 4 + 3] > 90;
    /* the body of the thing ends where nothing is thicker than a strap any more */
    if (place === 'back') { const m = Math.round(s * .032); let e = 0; const solid = (x, y) => { for (let b = -m; b <= m; b++) for (let a = -m; a <= m; a++) if (!on(x + a, y + b)) return false; return true; }; for (let y = s - 1 - m; y > s * .2 && !e; y--) for (let x = m; x < s - m; x += 2) if (solid(x, y)) { e = y + m; break; } if (e) for (let y = e + 1; y < s; y++) for (let x = 0; x < s; x++) d[(y * s + x) * 4 + 3] = 0; }
    /* its colour: the strongest group of alike, bright pixels */
    let x0 = s, y0 = s, x1 = 0, y1 = 0, n = 0; const BIN = {}; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (on(x, y)) { x0 = Math.min(x0, x); x1 = max(x1, x); y0 = Math.min(y0, y); y1 = max(y1, y); const k = (y * s + x) * 4, w = 24 + max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]), b = (d[k] >> 6) * 16 + (d[k + 1] >> 6) * 4 + (d[k + 2] >> 6), u = BIN[b] || (BIN[b] = [0, 0, 0, 0]); u[0] += d[k] * w; u[1] += d[k + 1] * w; u[2] += d[k + 2] * w; u[3] += w; n++; } if (!n) return null; c.putImageData(q, 0, 0); const [R, G, B, wt] = Object.values(BIN).sort((a, b) => b[3] - a[3])[0];
    const o = document.createElement('canvas'), w = x1 - x0 + 1, h = y1 - y0 + 1; o.width = w; o.height = h; o.getContext('2d').drawImage(cv, x0, y0, w, h, 0, 0, w, h); return { cv: o, w: w / s, h: h / s, c: '#' + [R, G, B].map(v => Math.round(v / wt).toString(16).padStart(2, '0')).join('') };
  }
  /* what it has on: { hat, neck, face, back } as pictures. Only the sheet that is needed is fetched */
  FA.dress = async wear => { const o = {}; for (const p of ['hat', 'neck', 'face', 'back']) { const n = wear && wear[p]; if (!n) continue; if (CUT[n] === undefined) { const own = TT.WEARICONS.includes(n), i = (own ? TT.WEARICONS : TT.ICONS).indexOf(n); if (i < 0) continue; try { CUT[n] = cut(await sheet(own ? 'wearicons.webp' : 'icons.webp'), i, p); } catch (e) { continue; } } if (CUT[n]) { o[p] = CUT[n]; o.any = 1; } } return o.any ? o : null; };
  /* how wide each piece is on a ball of radius 1 */
  const HALF = { hat: .60, neck: .66, face: .60, back: .74 };
  /* a picture with its middle at c, half its width along a, half its height along b (all in space; the ball turns by M) */
  const put = (X, q, c, a, b, R) => { X.save(); X.transform(a[0] * R, -a[1] * R, -b[0] * R, b[1] * R, c[0] * R, -c[1] * R); X.drawImage(q.cv, -1, -1, 2, 2); X.restore(); }, mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
  /* front = 0: what is behind the ball, 1: what is before it */
  FA.onBall = (X, M, R, L, front) => {
    const ap = p => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]], at = e => [0, Math.sin(e * D), Math.cos(e * D)], up = e => [0, Math.cos(e * D), -Math.sin(e * D)], rt = ap([1, 0, 0]), size = (q, w) => [w, w * q.h / q.w];
    if (L.back) { const d = ap([0, .16, -.987]), z = d[2]; if ((z > 0) === !!front) { const [w, h] = size(L.back, HALF.back * (L.back.h > L.back.w * 1.1 ? .8 : 1)), u = ap([0, 1, 0]); put(X, L.back, mul(d, 1.02 + (z < 0 ? .12 : 0)), mul(rt, -w), mul(u, h), R); } }
    if (front) for (const [p, e] of [['neck', -44], ['face', 9]]) { const q = L[p]; if (!q) continue; const d = ap(at(e)), z = d[2]; if (z < .12) continue; const [w, h] = size(q, HALF[p]); X.globalAlpha *= clamp((z - .12) * 5, 0, 1); put(X, q, mul(d, .98), mul(rt, w), mul(ap(up(e)), h), R); X.globalAlpha = 1; }
    if (L.hat) {
      const d = ap(at(80)), z = d[2]; if ((z > -.12) === !!front) { const q = L.hat, [w, h] = size(q, HALF.hat * (q.h > q.w * 1.1 ? .86 : 1)), l = hyp(d[0], d[1]), g = Math.atan2(-d[1], d[0]) + PI / 2, disc = (k, r, c) => { X.fillStyle = c; X.beginPath(); X.ellipse(d[0] * R * k, -d[1] * R * k, r * R, max(.02, r * Math.abs(z)) * R, g, 0, PI * 2); X.fill(); };
        if (front && z > .1) disc(.94, w * .92, FA.dk(q.c, .22)); if (l > .06) put(X, q, mul(d, .90 + h), mul(rt, w), mul(d, h), R); if (front && z > .55) { X.globalAlpha *= clamp((z - .55) * 4, 0, 1); disc(.92 + h * 1.2, w * .62, FA.lt(q.c, .12)); disc(.92 + h * 1.2, w * .40, FA.lt(q.c, .30)); X.globalAlpha = 1; } }
    }
  };
  /* ---- things to ride on, seen from above, nose to the top */
  const CAR = ['#ff5f52', '#3fa0ff', '#ffc02e', '#37c98b', '#a77bf0', '#ff86b4', '#ff8a3c', '#22b8c4'], col = k => { let n = 0; for (const c of k) n += c.charCodeAt(0); return CAR[n % CAR.length]; }, box = (X, x, y, w, h, r, c) => { X.fillStyle = c; FA.rr(X, x, y, w, h, r); X.fill(); }, dot = (X, x, y, a, b, c) => { X.fillStyle = c; X.beginPath(); X.ellipse(x, y, a, b, 0, 0, PI * 2); X.fill(); };
  FA.board = (X, kind, coat, R, o) => {
    const gx = TT.isGx(coat) && (FA.dye(coat), true), c = gx ? FA.SKY : col(kind + 'x'); X.save(); X.scale(R, R); if (gx) { X.save(); FA.skyGlow(X, 0, 0, 1.15, 1.9); X.restore(); } for (const y of [-.86, .86]) for (const s of [-1, 1]) { box(X, s * .56 - .11, y - .17, .22, .34, .09, '#3a2f45'); box(X, s * .56 - .06, y - .12, .12, .10, .04, '#8d7fa6'); }
    box(X, -.52, -1.30, 1.04, 2.66, .52, FA.dk(c, .28)); box(X, -.47, -1.25, .94, 2.52, .47, c); if (gx) FA.skyPanel(X, [-.47, -1.25, .94, 2.52, .47], 1, .055); else box(X, -.36, -.96, .72, 1.94, .30, '#4a3d58'); X.fillStyle = gx ? FA.GOLD : FA.lt(c, .45); for (const y of [-1.10, 1.02]) { X.beginPath(); X.moveTo(-.18, y + .06); X.lineTo(0, y - .10); X.lineTo(.18, y + .06); X.lineTo(.18, y + .14); X.lineTo(0, y - .02); X.lineTo(-.18, y + .14); X.fill(); } X.restore(); X.save(); X.translate(0, -R * .06); FA.runner(X, kind, coat, R * .96, 0, Object.assign({}, o, { still: 1 })); X.restore();
  };
  FA.car = (X, kind, coat, R, o) => {
    const gx = TT.isGx(coat) && (FA.dye(coat), true), c = gx ? FA.SKY : col(kind), st = (o && o.look || 0) * .6, t = o && o.t || 0; X.save(); X.scale(R, R); if (gx) { X.save(); FA.skyGlow(X, 0, 0, 1.4, 1.9); X.restore(); } for (const [y, a] of [[-.84, st], [.78, 0]]) for (const s of [-1, 1]) { X.save(); X.translate(s * .82, y); X.rotate(a); box(X, -.17, -.31, .34, .62, .13, '#2f2838'); box(X, -.10, -.22 + (t * 3 % 1) * .14, .20, .07, .03, '#6a5f7c'); box(X, -.10, .06 + (t * 3 % 1) * .10, .20, .07, .03, '#6a5f7c'); X.restore(); }
    for (const s of [-1, 1]) box(X, s * .30 - .08, 1.22, .16, .24, .06, '#8d93a8'); box(X, -.74, -1.36, 1.48, 2.70, .56, FA.dk(c, .30)); box(X, -.70, -1.34, 1.40, 2.60, .54, c); if (gx) FA.skyPanel(X, [-.70, -1.34, 1.40, 2.60, .54], 1, 0); X.save(); FA.rr(X, -.70, -1.34, 1.40, 2.60, .54); X.clip(); X.fillStyle = 'rgba(80, 30, 90, .14)'; X.fillRect(.42, -2, 1, 4); X.fillStyle = 'rgba(255, 255, 255, .22)'; X.fillRect(-.70, -2, .13, 4); X.fillStyle = gx ? FA.GOLD : '#fff8ea'; X.fillRect(-.21, -1.4, .16, .9); X.fillRect(.05, -1.4, .16, .9); X.fillRect(-.21, .98, .16, .4); X.fillRect(.05, .98, .16, .4); X.restore();
    for (const s of [-1, 1]) { dot(X, s * .44, -1.18, .15, .11, '#fff3b0'); dot(X, s * .44, -1.20, .08, .05, '#ffffff'); box(X, s * .46 - .11, 1.14, .22, .09, .04, '#ff4a5a'); if (gx) FA.spark(X, s * .44, -1.18, .30, 2); } if (gx) { X.strokeStyle = FA.GOLD; X.lineWidth = .05; FA.rr(X, -.70, -1.34, 1.40, 2.60, .54); X.stroke(); } X.fillStyle = '#bfe9ff'; X.beginPath(); X.moveTo(-.56, -.30); X.quadraticCurveTo(0, -.72, .56, -.30); X.lineTo(.50, -.12); X.quadraticCurveTo(0, -.46, -.50, -.12); X.closePath(); X.fill(); box(X, -.50, -.16, 1, 1.08, .34, '#43364f'); box(X, -.42, .40, .84, .46, .2, FA.dk(c, .12));
    if (o && o.wear) { X.save(); X.translate(0, .30); FA.onRun(X, o.wear, 'back'); X.restore(); } X.restore(); X.save(); X.translate(0, R * .52); FA.runner(X, kind, coat, R * .98, 0, Object.assign({}, o, { only: 'head' })); X.restore();
  };
  /* on the runner, whose units are its own size: part = back, neck, head (the head is at 0, 0 there) */
  FA.onRun = (X, L, part) => {
    const pic = (q, x, y, w) => { const h = w * q.h / q.w; X.drawImage(q.cv, x - w, y - h, w * 2, h * 2); };
    if (part === 'back' && L.back) pic(L.back, 0, .34, .50 * (L.back.h > L.back.w * 1.1 ? .8 : 1)); else if (part === 'neck' && L.neck) pic(L.neck, 0, -.06, .46); else if (part === 'head') { if (L.face) pic(L.face, 0, -.17, .40); if (L.hat) { const w = .44 * (L.hat.h > L.hat.w * 1.1 ? .86 : 1), h = w * L.hat.h / L.hat.w; pic(L.hat, 0, .16 - h, w); } }
  };
})();
