/* A small software picture maker for checking moves without a browser: capsule people, contact sheets as PNG.
   left side of the dancer = cyan, right = pink; nose and chest plate show where they look. */
const zlib = require('zlib'), fs = require('fs');
const FONT = { A: '757 5', 0: 1 };
const G = { ' ': 0, A: 0x2bed, B: 0x6bae, C: 0x3923, D: 0x6b6e, E: 0x79a7, F: 0x79a4, G: 0x396b, H: 0x5bed, I: 0x7497, J: 0x126a, K: 0x5bad, L: 0x4927, M: 0x5fed, N: 0x6b6d, O: 0x2b6a, P: 0x6ba4, Q: 0x2b73, R: 0x6bad, S: 0x388e, T: 0x7492, U: 0x5b6f, V: 0x5b6a, W: 0x5bfd, X: 0x5aad, Y: 0x5a92, Z: 0x72a7, 0: 0x7b6f, 1: 0x2c97, 2: 0x73e7, 3: 0x73cf, 4: 0x5bc9, 5: 0x79cf, 6: 0x79ef, 7: 0x7292, 8: 0x7bef, 9: 0x7bcf, '.': 2, '-': 0x1c0, _: 7, '+': 0x5d0, '/': 0x12a4, ':': 0x410 };
class Pic {
  constructor(w, h, bg = [24, 22, 44]) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 3); this.z = new Float32Array(w * h).fill(-1e9); for (let i = 0; i < w * h; i++) { this.d[i * 3] = bg[0]; this.d[i * 3 + 1] = bg[1]; this.d[i * 3 + 2] = bg[2]; } }
  text(x, y, s, c = [230, 230, 240], k = 2) { for (const ch of String(s).toUpperCase()) { const g = G[ch] || 0; for (let i = 0; i < 15; i++) if (g >> (14 - i) & 1) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) this.px(x + (i % 3) * k + a, y + (i / 3 | 0) * k + b, c); x += 4 * k; } }
  px(x, y, c) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 3; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; }
  png(f) { const { w, h, d } = this, raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(d.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); const crc = b => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; }; const ch = (t, b) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), q = Buffer.concat([Buffer.from(t), b]); l.writeUInt32BE(b.length); e.writeUInt32BE(crc(q)); return Buffer.concat([l, q, e]); }; const H = Buffer.alloc(13); H.writeUInt32BE(w); H.writeUInt32BE(h, 4); H[8] = 8; H[9] = 2; fs.writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', H), ch('IDAT', zlib.deflateSync(raw, { level: 6 })), ch('IEND', Buffer.alloc(0))])); }
}
/* capsule from a to b in camera space (x right, y up, z towards the viewer) */
function cap(pic, a, b, r, c, vp) {
  const { x0, y0, w, h, s, ox, oy } = vp, X0 = Math.max(x0, Math.floor(ox + (Math.min(a[0], b[0]) - r) * s)), X1 = Math.min(x0 + w - 1, Math.ceil(ox + (Math.max(a[0], b[0]) + r) * s)), Y0 = Math.max(y0, Math.floor(oy - (Math.max(a[1], b[1]) + r) * s)), Y1 = Math.min(y0 + h - 1, Math.ceil(oy - (Math.min(a[1], b[1]) - r) * s));
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], dd = dx * dx + dy * dy + dz * dz;
  for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) {
    const px = (X + .5 - ox) / s, py = (oy - Y - .5) / s; let best = -1e9, nx, ny, nz;
    // cylinder: ray along -z from +inf at (px,py)
    const ex = px - a[0], ey = py - a[1];
    if (dd > 1e-9) { const A = dd - dz * dz, m = ex * dx + ey * dy; // point p=(ex,ey,t); |p|^2 - ((m + t dz)^2)/dd = r^2
      const qa = 1 - dz * dz / dd, qb = -2 * m * dz / dd, qc = ex * ex + ey * ey - m * m / dd - r * r; if (qa > 1e-6) { const D = qb * qb - 4 * qa * qc; if (D >= 0) { const t = (-qb + Math.sqrt(D)) / 2 / qa, k = (m + t * dz) / dd; if (k >= 0 && k <= 1) { best = t + a[2]; nx = (ex - k * dx) / r; ny = (ey - k * dy) / r; nz = (t - k * dz) / r; } } } }
    for (const e of [a, b]) { const u = px - e[0], v = py - e[1], D = r * r - u * u - v * v; if (D >= 0) { const t = Math.sqrt(D), z = e[2] + t; if (z > best) { best = z; nx = u / r; ny = v / r; nz = t / r; } } }
    if (best > -1e8) { const i = Y * pic.w + X; if (best > pic.z[i]) { pic.z[i] = best; const l = .32 + .5 * Math.max(0, nx * -.35 + ny * .7 + nz * .62) + .22 * nz; pic.d[i * 3] = Math.min(255, c[0] * l * 1.15); pic.d[i * 3 + 1] = Math.min(255, c[1] * l * 1.15); pic.d[i * 3 + 2] = Math.min(255, c[2] * l * 1.15); } }
  }
}
const SKIN = [250, 214, 190], L = [70, 205, 235], R = [255, 100, 160], T = [235, 232, 245], D = [90, 84, 140];
/* draws one posed person into the box x0,y0,w,h ; yaw = camera angle in degrees (0 front, 40 = three quarter) */
function person(pic, DN, P, skel, box, yaw, opt = {}) {
  const f = DN.fk(P, skel), H = skel.pos[DN.BONE.head * 3 + 1] + .25, ca = Math.cos(yaw * Math.PI / 180), sa = Math.sin(yaw * Math.PI / 180), pit = .12, cp = Math.cos(pit), sp = Math.sin(pit);
  const cx = opt.cx || 0, cz = opt.cz || 0;
  const cam = v => { const x0 = v[0] - cx, z0 = v[2] - cz, x = x0 * ca + z0 * -sa, z = z0 * ca + x0 * sa, y = v[1]; return [x, y * cp - z * sp, z * cp + y * sp]; };
  const s = box.h / (opt.high || 2.15), vp = { ...box, s, ox: box.x0 + box.w / 2, oy: box.y0 + box.h * .93 };
  const p = n => { const i = DN.BONE[n] * 3; return [f.p[i], f.p[i + 1], f.p[i + 2]]; }, at = (n, o) => { const i = DN.BONE[n], r = DN.Q.rot([], f.q.subarray(i * 4, i * 4 + 4), o), a = p(n); return [a[0] + r[0], a[1] + r[1], a[2] + r[2]]; };
  const C = (a, b, r, c) => cap(pic, cam(a), cam(b), r, c, vp);
  // floor lines
  if (opt.floor !== false) for (let i = -4; i <= 4; i++) for (const [a, b] of [[[i * .25, 0, -1], [i * .25, 0, 1]], [[-1, 0, i * .25], [1, 0, i * .25]]]) { const u = cam(a), v = cam(b); for (let k = 0; k <= 160; k++) { const t = k / 160, X = Math.round(vp.ox + (u[0] + (v[0] - u[0]) * t) * s), Y = Math.round(vp.oy - (u[1] + (v[1] - u[1]) * t) * s); if (X >= box.x0 && X < box.x0 + box.w && Y < box.y0 + box.h && Y >= box.y0) { const j = Y * pic.w + X; if (pic.z[j] < -1e8) pic.px(X, Y, i ? [48, 44, 84] : [80, 74, 130]); } } }
  C(at('hips', [.055, -.02, 0]), at('hips', [-.055, -.02, 0]), .095, D); C(at('hips', [0, .02, 0]), at('spine', [0, .05, 0]), .092, D);
  C(p('spine'), at('chest', [0, .04, 0]), .088, T); C(at('chest', [.02, .05, 0]), at('chest', [-.02, .05, 0]), .098, T); C(at('upperChest', [.05, .02, 0]), at('upperChest', [-.05, .02, 0]), .098, T);
  C(at('upperChest', [.045, .01, .07]), at('upperChest', [-.045, .01, .07]), .035, [255, 210, 60]);
  C(p('neck'), p('head'), .04, SKIN); C(at('head', [0, .08, 0]), at('head', [0, .14, -.01]), .1, SKIN); C(at('head', [0, .13, -.025]), at('head', [0, .16, -.025]), .105, [70, 50, 90]); C(at('head', [0, .07, .09]), at('head', [0, .07, .115]), .014, [255, 150, 120]); for (const x of [.035, -.035]) C(at('head', [x, .1, .085]), at('head', [x, .115, .085]), .014, [30, 20, 60]);
  for (const [n, m, c] of [['left', 1, L], ['right', -1, R]]) {
    C(p(n + 'Shoulder'), p(n + 'UpperArm'), .045, T); C(p(n + 'UpperArm'), p(n + 'LowerArm'), .036, c); C(p(n + 'LowerArm'), p(n + 'Hand'), .029, SKIN);
    C(at(n + 'Hand', [.03 * m, 0, .015]), at(n + 'Hand', [.085 * m, 0, .015]), .017, SKIN); C(at(n + 'Hand', [.03 * m, 0, -.015]), at(n + 'Hand', [.085 * m, 0, -.015]), .017, SKIN); C(at(n + 'Hand', [.11 * m, 0, 0]), at(n + 'Hand', [.155 * m, 0, 0]), .013, SKIN); C(at(n + 'Hand', [.03 * m, 0, .02]), at(n + 'Hand', [.075 * m, 0, .06]), .011, [255, 170, 90]);
    C(p(n + 'UpperLeg'), p(n + 'LowerLeg'), .06, D); C(p(n + 'LowerLeg'), p(n + 'Foot'), .042, SKIN); C(at(n + 'Foot', [0, -.03, -.03]), p(n + 'Toes'), .035, c); C(p(n + 'Toes'), at(n + 'Toes', [0, 0, .06]), .03, c); C(at(n + 'LowerLeg', [0, 0, .045]), at(n + 'LowerLeg', [0, .01, .045]), .02, [255, 210, 60]);
  }
}
module.exports = { Pic, person, cap };
/* sheet(file, DN, rows): rows = [{ title, skel, poses:[P...], labels:[...], yaw, follow }] ; one row = one strip of pictures */
module.exports.sheet = (file, DN, rows, { w = 130, h = 210, cols = 16, high } = {}) => {
  let n = 0; const lay = rows.map(r => { const k = Math.ceil(r.poses.length / cols); const y = n; n += k; return y; }), pic = new Pic(w * Math.min(cols, Math.max(...rows.map(r => r.poses.length))), h * n);
  rows.forEach((r, i) => { r.poses.forEach((P, j) => { const x0 = (j % cols) * w, y0 = (lay[i] + (j / cols | 0)) * h; person(pic, DN, P, r.skel || DN.SKEL, { x0, y0, w, h }, r.yaw || 0, { high, cx: r.follow ? P.hip[0] * DN.SKEL.hipY : 0, cz: r.follow ? P.hip[2] * DN.SKEL.hipY : 0 }); pic.text(x0 + 4, y0 + h - 14, r.labels ? r.labels[j] : j, [150, 145, 200]); }); if (r.title) pic.text(4, lay[i] * h + 4, r.title, [255, 225, 74]); });
  pic.png(file);
};
