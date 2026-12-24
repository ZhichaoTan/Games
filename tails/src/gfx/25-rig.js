/* Moves an animal's bones. No clips: every pose is worked out from how fast it runs, how it steers, whether it is in the air, and so on.
   All bones rest with no turn, so a bone's own axes are the animal's axes (x left, y up, z forward). Feet are placed on the ground first, legs follow. */
(function () {
  'use strict';
  const PI = Math.PI, T2 = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, atan2 = Math.atan2, sqrt = Math.sqrt, max = Math.max, min = Math.min, clamp = TT.clamp, lerp = TT.lerp, ss = TT.sstep, D = PI / 180;
  const fr = x => x - Math.floor(x), wrap = a => { while (a > PI) a -= T2; while (a < -PI) a += T2; return a; };
  /* how each kind of animal runs. A model can override any of these in meta.gait */
  const GAIT = { cad: 3.1, reach: .27, back: .27, liftF: .13, liftH: .12, bounce: .060, pitch: 9, flex: 15, bound: .08, lead: .11, fore: .47, duty: .30, head: .8, wag: .5, flop: 1, tail: 1, hop: 0, roll: 3, crouch: .02 };
  /* birds run on the hind legs; the front leg bones are the wings. Switched on by meta.gait.bird. roll/yaw/lean in degrees, sway = how far the body moves over the standing foot, flap = beat of the wings while running, fold = turn from the modelled place to the folded one, rest = how far they stand off, spread = open in the air (radians), beat = beats in the air, swing = arms swing like a walker's, bob = nodding, sitDrop / sitPitch / sitFeet = sitting down, slide = lies down on the belly when s.slide is set */
  const BIRD = { cad: 4.6, reach: .11, back: .11, liftH: .07, bounce: .03, roll: 10, sway: .02, yaw: 10, lean: 14, dashLean: 12, duty: .46, flap: .5, rest: .08, fold: 0, spread: 1.3, beat: 42, swing: 0, bob: .018, head: .9, wag: .8, tail: 1, sitDrop: .13, sitPitch: -6, sitFeet: .07, slide: 0, slideY: .15 };
  /* kangaroos hop: both hind legs push off and land together, the front leg bones are the arms. Switched on by meta.gait.roo. duty = share of a hop on the ground, reach/back = where the feet land and leave, liftH = how far the legs fold in flight, bounce = height of a hop, rise = how much higher the body is when the feet leave than when they land, lean/pitch = leaning forward and rocking (degrees), toe = from the ball of the foot to the tips, tailRun = angles of the three tail parts above the horizon, tailPump = how far they swing against the legs, tailStand/tailSit = angle of the first part when the tail rests on the ground, tailEnd = its end in the model [height, z], tailR = how high the last joint and the end lie on the ground */
  const ROO = { cad: 2.3, duty: .33, reach: .14, back: .66, liftH: .20, bounce: .12, rise: .14, crouch: .02, bound: .015, toe: .10, lean: 17, dashLean: 8, pitch: 8, roll: 11, head: .94, flop: .9, earBack: 14, wag: .6, tail: 1, tailRun: [-10, 2, 12], tailPump: 20, tailStand: -42, tailSit: -62, tailEnd: [.108, -.880], tailR: [.050, .032], sitDrop: .115, sitPitch: -20 };
  const rock = (p, du) => { p = fr(p); return p < du ? cos(PI * p / du) : -cos(PI * (p - du) / (1 - du)); };
  /* more switches of meta.gait, all off unless an animal asks for them. amble = a running walk: how far the body sways over the legs that stand (goes with bound .5, lead .5, fore .25); fan = big ears that beat on an upright hinge; tailHang = a hanging tail swings sideways.
     The bones trunk, trunk2, trunk3, trunk4 are optional, too: a trunk that hangs from the head. s.trunk 0..1 lifts it at will; trunkTip() tells where its end is (gait.tip = the place in rest) */
  /* also only when asked for: heel = the hind feet fly up behind after pushing off; tailArch = [a, b, c], by how many degrees each tail bone lifts at full speed (instead of tailUp); waddle = the bottom swings from side to side (degrees) while the head keeps its course. Optional bones cheek_L, cheek_R = full cheeks that bounce, cheeks = how far */
  const LIFT = [1.02, .74, .66, .30];
  class Rig {
    constructor(H) {
      const B = this.B = {}, n = this.n = H.bones.length; this.par = new Int8Array(n); this.q = new Float32Array(n * 3); this.off = new Float32Array(n * 3); this.add = new Float32Array(n * 3); this.L = new Float32Array(n * 9); this.R = new Float32Array(n * 9); this.T = new Float32Array(n * 3); this.P = new Float32Array(n * 12); this.scale = new Float32Array(n).fill(1);
      H.bones.forEach(([nm, p, q], i) => { B[nm] = i; this.par[i] = p; for (let k = 0; k < 3; k++) { this.q[i * 3 + k] = q[k]; this.off[i * 3 + k] = q[k] - (p >= 0 ? H.bones[p][2][k] : 0); } this.L[i * 9] = this.L[i * 9 + 4] = this.L[i * 9 + 8] = 1; });
      const gt = H.meta.gait || {}; this.g = Object.assign({}, GAIT, gt.bird ? BIRD : gt.roo ? ROO : {}, gt); if (this.g.tailSit === undefined) this.g.tailSit = this.g.tailRest === -8 ? 14 : 0; /* the otter: its low tail goes flat on the ground when sitting */ this.headRows = [new THREE.Vector4(1, 0, 0, 0), new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 0, 1, 0)]; this.lids = new THREE.Vector3(-.9, 0, 0); this.gaze = new THREE.Vector2(0, 0);
      const pick = (a, y) => ({ x: a[0], y, z: a[2] }), pt = nm => { const i = B[nm] * 3; return [this.q[i], this.q[i + 1], this.q[i + 2]]; };
      this.legs = []; for (const sd of ['_L', '_R']) for (const fore of [1, 0]) {
        const J = fore ? ['farm', 'fleg', 'fpaw'] : ['thigh', 'shank', 'hock', 'hpaw'], b = J.map(x => B[x + sd]); if (b.some(x => x === undefined)) continue; const p = J.map(x => pt(x + sd)), last = p[p.length - 1], toe = [last[0], 0, last[2] + (fore ? .012 : .012)];
        const seg = (a, c) => ({ l: Math.hypot(c[1] - a[1], c[2] - a[2]), f: atan2(c[2] - a[2], c[1] - a[1]) }); this.legs.push({ fore, sd: sd === '_L' ? 1 : -1, b, p, toe, s1: seg(p[0], p[1]), s2: seg(p[1], p[2]), par: fore ? B.chest : B.hips, w: 0 });
      }
      if (this.g.bird) { this.bs = this.q[B.thigh_L * 3 + 1] / .285; this.bt = Math.random(); for (const l of this.legs) if (!l.fore) l.toe[2] += .045 * this.bs; }
      if (this.g.roo) { const E = ['tail', 'tail2', 'tail3'].map(pt).concat([[0].concat(this.g.tailEnd)]); this.tr = [0, 1, 2].map(i => ({ l: Math.hypot(E[i + 1][1] - E[i][1], E[i + 1][2] - E[i][2]), a: atan2(E[i + 1][1] - E[i][1], E[i][2] - E[i + 1][2]) })); for (const l of this.legs) if (!l.fore) l.toe[2] += this.g.toe; this.scT = 3 + Math.random() * 7; this.scS = 1; this.sc = 0; }
      this.ph = Math.random(); this.t = Math.random() * 50; this.spring = {}; this.blink = 1 + Math.random() * 3; this.blinkT = -1; this.vy = 0; this.lastY = 0; this.v = 0; this.st = 0; this.lift = 0; this.lk = [0, 0]; this.ear = this.spr(); this.tl = [this.spr(), this.spr(), this.spr()]; this.happy = 0; this.sq = this.spr(); this.step = 0; this.tk = ['trunk', 'trunk2', 'trunk3', 'trunk4'].filter(k => B[k] !== undefined).map(k => ({ i: B[k], s: this.spr() })); this.fb = Math.random();
      this.pose(0, {});
    }
    spr() { return { x: 0, v: 0, y: 0, w: 0 }; }
    /* a damped spring pulled toward (tx, ty), pushed by (fx, fy) */
    sp(s, tx, ty, k, d, dt, fx, fy) { const n = dt > .02 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { s.v += ((tx - s.x) * k - s.v * d + (fx || 0)) * h; s.x += s.v * h; s.w += ((ty - s.y) * k - s.w * d + (fy || 0)) * h; s.y += s.w * h; } return s; }
    rot(i, x, y, z) { const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z), o = i * 9, L = this.L; /* Ry Rx Rz */ L[o] = c * e + d * b * f; L[o + 1] = -c * f + d * b * e; L[o + 2] = d * a; L[o + 3] = a * f; L[o + 4] = a * e; L[o + 5] = -b; L[o + 6] = -d * e + c * b * f; L[o + 7] = d * f + c * b * e; L[o + 8] = c * a; }
    mv(i, x, y, z) { const o = i * 3; this.add[o] = x; this.add[o + 1] = y; this.add[o + 2] = z; }
    fk(i) {
      const p = this.par[i], o = i * 9, L = this.L, R = this.R, T = this.T, a = i * 3, x = this.off[a] + this.add[a], y = this.off[a + 1] + this.add[a + 1], z = this.off[a + 2] + this.add[a + 2];
      if (p < 0) { for (let k = 0; k < 9; k++) R[o + k] = L[o + k]; T[a] = x; T[a + 1] = y; T[a + 2] = z; return; }
      const q = p * 9, b = p * 3; for (let r = 0; r < 3; r++) { const A = R[q + r * 3], C = R[q + r * 3 + 1], E = R[q + r * 3 + 2]; R[o + r * 3] = A * L[o] + C * L[o + 3] + E * L[o + 6]; R[o + r * 3 + 1] = A * L[o + 1] + C * L[o + 4] + E * L[o + 7]; R[o + r * 3 + 2] = A * L[o + 2] + C * L[o + 5] + E * L[o + 8]; T[a + r] = T[b + r] + A * x + C * y + E * z; }
    }
    /* put a foot at (x, y, z) in the animal's ground space; paw = how far the foot is tipped toe-down, met = the same for the bone above it (hind legs) */
    leg(l, x, y, z, paw, met) {
      const R = this.R, T = this.T, p = l.par, o = p * 9, a = p * 3, A = l.p[0], P0 = l.p, i0 = l.b[0] * 3, ox = this.off[i0], oy = this.off[i0 + 1], oz = this.off[i0 + 2];
      const ax = T[a] + R[o] * ox + R[o + 1] * oy + R[o + 2] * oz, ay = T[a + 1] + R[o + 3] * ox + R[o + 4] * oy + R[o + 5] * oz, az = T[a + 2] + R[o + 6] * ox + R[o + 7] * oy + R[o + 8] * oz;
      const n = P0.length - 1, last = P0[n]; let dy = last[1] - l.toe[1], dz = last[2] - l.toe[2], c = cos(paw), s = sin(paw), jy = y + dy * c - dz * s, jz = z + dy * s + dz * c;
      if (!l.fore) { dy = P0[2][1] - last[1]; dz = P0[2][2] - last[2]; c = cos(met); s = sin(met); jy += dy * c - dz * s; jz += dy * s + dz * c; }
      const wx = x - ax, wy = jy - ay, wz = jz - az, ex = R[o] * wx + R[o + 3] * wy + R[o + 6] * wz; let ey = R[o + 1] * wx + R[o + 4] * wy + R[o + 7] * wz; const ez = R[o + 2] * wx + R[o + 5] * wy + R[o + 8] * wz;
      const rx = P0[n][0] - A[0], sp = l.flat ? 0 : atan2(ex - rx, -ey) * .9; ey = l.flat ? min(ey, -.004) : -sqrt(ey * ey + (ex - rx) * (ex - rx)); const l1 = l.s1.l, l2 = l.s2.l, d = clamp(sqrt(ey * ey + ez * ez), abs(l1 - l2) + .01, (l1 + l2) * .9995), an = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), fA = atan2(ez, ey);
      const f1 = l.fore ? fA + an : fA - an, by = l1 * cos(f1), bz = l1 * sin(f1), k = d / max(1e-4, sqrt(ey * ey + ez * ez)), f2 = atan2(ez * k - bz, ey * k - by), r1 = wrap(f1 - l.s1.f), r2 = wrap(f2 - l.s2.f), pp = this.bodyPitch(p);
      this.rot(l.b[0], r1, 0, sp); this.rot(l.b[1], wrap(r2 - r1), 0, 0); if (l.fore) this.rot(l.b[2], wrap(paw - pp - r2), 0, 0); else { this.rot(l.b[2], wrap(met - pp - r2), 0, 0); this.rot(l.b[3], wrap(paw - met), 0, 0); } for (const b of l.b) this.fk(b);
    }
    bodyPitch(p) { const o = p * 9; return atan2(-this.R[o + 5], this.R[o + 8]); }
    /* s: v = speed (0 still, 1 full run), steer -1..1 (right +), air 0/1, vy = rising speed, look [yaw, pitch], happy 0..1, tumble 0..1, dash 0..1, sit 0..1, wag 0..1, still = no breathing.
       Only used by the photo studio: cock = the head held to one side, lie 0..1 = lying on the belly (low = how far the body comes down), rest = the neck lowered until the chin is on the ground (radians), fold = the front legs go under the body instead of forward */
    pose(dt, s) {
      const B = this.B, g = this.g; dt = min(dt, .05); this.t += dt; const t = this.t; this.v = TT.damp(this.v, s.v || 0, 7, dt); this.st = TT.damp(this.st, s.steer || 0, 9, dt); this.lift = TT.damp(this.lift, s.air ? 1 : 0, s.air ? 16 : 13, dt); this.happy = TT.damp(this.happy, s.happy || 0, 6, dt); this.dash = TT.damp(this.dash || 0, s.dash || 0, 6, dt); this.sit = TT.damp(this.sit || 0, s.sit || 0, 5, dt);
      const v = this.v, run = ss(.02, .32, v), fast = ss(.25, .95, v), air = this.lift, st = this.st, idle = 1 - run, amp = run * (.42 + .58 * fast) * (1 + .12 * this.dash), sit = this.sit * idle, lie = s.lie || 0, rest = s.rest || 0;
      const cad = g.cad * (.52 + .48 * min(v, 1.1)) * (1 + .1 * this.dash); if (s.phase !== undefined) this.ph = s.phase; else if (run > .001) this.ph = fr(this.ph + cad * dt * (1 - .72 * air)); const ph = this.ph, w = ph * T2;
      const br = s.still ? 0 : sin(t * 2.3) * idle, gr = amp * (1 - air); if (g.bird) return this.bird(dt, s, { v, run, fast, air, st, idle, amp, sit, ph, w, br, gr }); if (g.roo) return this.roo(dt, s, { run, fast, air, st, idle, amp, sit, ph, br, gr });
      /* body: up in the two flights of a gallop, nose up after the hind legs push, back rounded when the legs gather */
      const hop = g.hop, am = g.amble || 0, up = am ? -cos(2 * w - T2 * .70) * g.bounce * gr : (cos(w - T2 * .93) * .62 + cos(2 * w - T2 * .74) * .38 * (1 - hop)) * g.bounce * gr * (1 + hop * .9) + (hop ? max(0, sin(w - T2 * .16)) * .05 * hop * gr : 0), pit = -cos(am ? 2 * w - T2 * .45 : w - T2 * .29) * g.pitch * D * gr, fx = cos(w - T2 * .91) * g.flex * D * gr;
      const vy = clamp((s.vy || 0) * .035, -.5, .6) * air, tum = s.tumble || 0; this.sp(this.sq, 0, 0, 190, 15, dt, s.kick || 0, 0); const sq = clamp(this.sq.x, -.35, .35), low = -g.crouch * run, wd = g.waddle ? sin(w) * g.waddle * D * gr : 0;
      this.rot(B.root, 0, 0, 0); this.mv(B.root, 0, 0, 0); this.fk(B.root);
      const sw = am ? cos(w - T2 * .35) * gr : 0, yh = am ? -cos(w) * .055 * gr : 0, yc = am ? -sin(w) * .055 * gr : 0, hr0 = am ? -sw * g.roll * D * .6 : sin(w + 1.2) * g.roll * D * gr * .6;
      this.mv(B.hips, am * sw, up + low + br * .004 - sit * .165 * (this.q[B.hips * 3 + 1] / .47) - sq * .16 - lie * (s.low || 0), sit * .03); this.rot(B.hips, pit - fx - vy * .8 - sit * .62, st * -.10 * run + (am ? yh : sin(w) * .02 * gr) + wd, hr0 + st * .06 * run); this.fk(B.hips);
      this.rot(B.spine, fx * .85 + sit * .10 + rest * .14, st * -.12 * run + (yc - yh) * .5 - wd * .6, am ? -hr0 * .3 : sin(w) * g.roll * D * gr * -.3); this.fk(B.spine); this.rot(B.chest, fx * .60 + sit * .16 + vy * .1 + rest * .16, st * -.16 * run + (yc - yh) * .5 - wd * .4, 0); this.fk(B.chest);
      const cp = this.bodyPitch(B.chest) - rest * .30, look = s.look || [0, 0]; this.lk[0] = TT.damp(this.lk[0], look[0], 6, dt); this.lk[1] = TT.damp(this.lk[1], look[1], 6, dt);
      const hy = -st * .34 * run + this.lk[0] - yc * .8, hp = -cp * g.head + this.lk[1] - (this.tu || 0) * .22 - .05 * fast + .10 * vy * 2 + sin(w * 1 + .8) * .05 * gr + br * .012, hr = st * .10 * run + this.lk[0] * (s.tilt || 0) - (am ? hr0 * .5 : 0) + (s.cock || 0);
      this.rot(B.neck, hp * .5 + (g.neck || 0) * fast * D + rest, hy * .45, hr * .4); this.fk(B.neck); this.rot(B.head, hp * .5 - (g.neck || 0) * fast * D - rest * .9, hy * .55, hr * .6); this.fk(B.head); if (B.jaw !== undefined) { const open = (s.pant || 0) * (.5 + .5 * sin(t * 17)) * .10 + (s.pant || 0) * .12 + (s.mouth || 0) * .35; this.rot(B.jaw, open, 0, 0); this.fk(B.jaw); }
      /* ears and tail trail behind the body on springs */
      const hyp = this.T[B.head * 3 + 1] + (s.y || 0), acc = dt > 0 ? clamp(((hyp - this.lastY) / dt - this.vy) / dt, -60, 60) : 0; if (dt > 0) { this.vy = (hyp - this.lastY) / dt; this.lastY = hyp; }
      if (this.tk.length) this.trunk(dt, s, { run, fast, air, st, idle, w, gr, acc, sw });
      if (B.cheek_L !== undefined) { const c = this.sp(this.chk || (this.chk = this.spr()), 0, st * .6 * run, 420, 13, dt, acc * -1.1, sin(w) * 60 * gr), k = g.cheeks || .01, u = clamp(c.x, -1.6, 1.6) * k, h = clamp(c.y, -1.2, 1.2) * k * .6; for (const [e, sd] of [[B.cheek_L, 1], [B.cheek_R, -1]]) { this.mv(e, h - sd * u * .35, u, 0); this.rot(e, 0, 0, 0); this.fk(e); } }
      const wind = fast * .30 + this.dash * .22, fl = g.flop; this.sp(this.ear, wind + vy * -.4, st * -.25 * run, 130, 11, dt, acc * -.55 * fl, 0); const tw = s.twitch || 0;
      if (g.fan) this.fans(s, { run, fast, air, st, idle, w, gr }); else for (const sd of [['_L', 1], ['_R', -1]]) { const e = B['ear' + sd[0]], e2 = B['ear2' + sd[0]]; if (e === undefined) continue; const x = this.ear.x * (sd[1] > 0 ? 1 : .92), k = tw * (sd[1] === (s.twSide || 1) ? 1 : 0) * sin(t * 40) * .22; this.rot(e, -x * .55 + (g.earBack || 0) * fast * -D, this.ear.y * .3, sd[1] * (-x * .30 * fl + (g.earOut || 0) * D * fast) + k); this.fk(e); if (e2 !== undefined) { this.rot(e2, -x * .75, 0, sd[1] * -x * .35 * fl + k); this.fk(e2); } }
      const wg = (s.wag === undefined ? .25 * idle + .10 : s.wag) * g.wag, ws = sin(t * (9 + 5 * (s.wag || 0))) * wg; let up2 = 0; if (g.plume) this.plume(dt, s, { run, fast, air, st, idle, w, gr, acc, vy, sit }); else for (let i = 0; i < 3; i++) { const b = B['tail' + (i ? i + 1 : '')]; if (b === undefined) continue; const ta = g.tailArch, lim = ta ? 2.4 : .9, q = this.sp(this.tl[i], (fast * (ta ? ta[i] : g.tailUp || 0) + (g.tailRest || 0) * idle + (g.tailSit || 0) * max(sit, lie)) * D + vy * .5, ws * (.6 + .5 * i) + st * .35 * run, 90 - 18 * i, 8 - i, dt, acc * -.30 * g.tail * (1 + i * .4), 0); if (g.tailHang) this.rot(b, -clamp(q.x, -.9, .9) * (i ? .8 : 1), 0, clamp(q.y, -.7, .7)); else this.rot(b, -clamp(q.x, -lim, lim) * (i ? .8 : 1), clamp(q.y, -1, 1), 0); this.fk(b); }
      /* legs */
      const F0 = g.fore, hd = g.duty;
      for (const l of this.legs) {
        const off = l.fore ? F0 + (l.sd > 0 ? 0 : g.lead) : (l.sd > 0 ? 0 : g.bound), p = fr(ph - off), du = hd * (l.fore ? 1.05 : 1), sc = l.p[0][1] / .42, A1 = g.reach * sc * amp, A2 = g.back * sc * amp; let z, y, pw, mt;
        if (p < du) { const k = p / du; z = lerp(A1, -A2, k); y = 0; const off2 = ss(.62, 1, k); pw = off2 * .85 * amp; mt = lerp(-.12, .62, k) * amp; y = off2 * .015; if (!l.fore) y += off2 * .02; }
        else { const k = (p - du) / (1 - du), e = k * k * (3 - 2 * k), H = (l.fore ? g.liftF : g.liftH) * sc * (.35 + .65 * amp) * min(1, amp * 3); z = lerp(-A2, A1, e); y = H * sin(PI * Math.pow(k, .82)); const fl2 = 1 - ss(.45, .95, k); pw = (l.fore ? 1.45 : 1.05) * fl2 * amp - .22 * ss(.55, .9, k) * (1 - ss(.92, 1, k)) * amp; mt = (l.fore ? 0 : lerp(.75, -.12, ss(.1, .9, k))) * amp; if (g.heel && !l.fore) { const q = sin(PI * min(1, k * 1.9)), a = q * q * amp * (.72 + .28 * sin(t * 1.9)); y += g.heel * sc * a; z -= g.heel * sc * .55 * a; pw += .45 * a; mt += .30 * a; } }
        /* in the air: front legs reach, hind legs stretch back while rising, all reach down to land */
        if (air > .01) { const up3 = clamp(.5 + (s.vy || 0) * .08, 0, 1), zz = l.fore ? lerp(.10, .24, up3) : lerp(.02, -.30, up3), yy = l.fore ? lerp(.02, .17, up3) : lerp(.02, .12, up3), a = air; z = lerp(z, zz * sc, a); y = lerp(y, yy * sc, a); pw = lerp(pw, l.fore ? lerp(-.1, .7, up3) : lerp(0, 1.2, up3), a); mt = lerp(mt, l.fore ? 0 : lerp(0, .9, up3), a); }
        let x = l.toe[0] + st * .03 * run * -1 * gr, zc = l.toe[2]; if (sit > 0 && !l.fore) { z += .17 * sit; x += l.sd * .035 * sit; mt += -1.05 * sit; } l.flat = l.fore && lie > .5; if (lie > 0) { x += l.fore ? 0 : l.sd * .035 * lie; if (l.fore) { const q = l.p[0][1] - (s.low || 0) - l.p[2][1], k = (l.s1.l + l.s2.l) * .985; z = lerp(z, l.p[0][2] + (s.fold ? -.74 * k : sqrt(max(0, k * k - q * q))) - l.p[2][2], lie); if (s.fold) pw += 1.35 * lie; } else { z += .13 * sc * lie; mt -= 1.25 * lie; } } const paw = s.paw && l.fore && l.sd === (s.pawSide || 1) ? s.paw : 0; if (paw) { y += (.22 + .03 * sin(t * 14)) * paw * sc; z += .20 * paw * sc; pw += .5 * paw; }
        this.leg(l, x, y, zc + z, pw, mt);
        const down = p < du && air < .3; if (down && !l.dn && run > .3) this.step++; l.dn = down; l.ground = down;
      }
      this.face(dt, s, idle); this.palette(s);
    }
    /* a squirrel's tail: it stands as an S behind the back and a wave runs through it with every bound. Switched on by meta.gait.plume = { run, air, sit = by how many degrees each of the three parts turns up and forward from where it was modelled, wave = how far each one swings, lag = how much later the next one comes, at = when }. Two quick flicks now and then when standing */
    plume(dt, s, o) {
      const B = this.B, P = this.g.plume, t = this.t, { run, fast, air, st, idle, w, gr, acc, vy, sit } = o, hap = this.happy * (1 - air) * idle, calm = s.still ? 0 : idle, hb = this.bodyPitch(B.hips), far = run * (.55 + .45 * fast + .16 * this.dash), u = fr(t / 5.3 + this.fb), fl = calm * (u < .15 ? sin(u / .15 * T2 * 2) * sin(PI * u / .15) : 0);
      for (let i = 0; i < 3; i++) {
        const b = B[i ? 'tail' + (i + 1) : 'tail'], k = i * P.lag, q = this.sp(this.tl[i], (lerp(P.run[i] * far, P.air[i], air) + P.sit[i] * sit) * D - vy * (.30 + .10 * i), st * run * (.20 + .08 * i), 100 - 16 * i, 10 - i, dt, acc * .16 * (1 + i * .4), 0);
        const x = q.x - (i ? 0 : hb * .9) + sin(w - P.at - k) * P.wave[i] * D * gr + calm * sin(t * 1.3 - k * .8) * .030 * (1 + i * .6) + fl * (.10 + .07 * i) * (i === 1 ? -1 : 1) + hap * sin(t * 10 - k) * (.07 + .06 * i) + air * sin(t * 9 - k) * .07 * (i + 1) * (s.still ? 0 : 1);
        this.rot(b, clamp(x, -1.25, 1.1), clamp(q.y, -.7, .7), calm * sin(t * .83 - k * .7) * .045 * (1 + i * .5) + hap * sin(t * 5 - k) * .10 - st * run * .10 * i); this.fk(b);
      }
    }
    /* big ears: the outer half comes after the inner one. Now and then a slow wave when standing, wide open in the air and when happy, swept back by speed */
    fans(s, o) {
      const B = this.B, F = this.g.fan, t = this.t, { run, fast, air, st, idle, w, gr } = o, hap = this.happy * (1 - air) * idle, pu = s.still ? 0 : idle * (1 - hap) * Math.pow(max(0, sin(PI * min(1, fr(t / 5.7 + this.fb) * 2.4))), 2), tw = s.twitch || 0;
      const beat = k => F * ((sin(w - k) * .30 + sin(2 * w - k) * .07) * gr + sin(t * 8.6 - k) * .24 * hap + sin(t * 4.4 - k) * .17 * pu + sin(t * 12 - k) * .16 * air), back = .10 * run + .17 * fast + .16 * this.dash * run - .26 * air - .14 * hap, lift = clamp(this.ear.x * .55, -.25, .40) * (1 - .4 * idle) + .30 * air + .08 * hap;
      for (const [k, sd] of [['_L', 1], ['_R', -1]]) { const e = B['ear' + k], e2 = B['ear2' + k], q = tw * (sd === (s.twSide || 1) ? 1 : 0) * sin(t * 26) * .16, a = clamp(back + beat(0) + q - sd * st * .10 * run, -.42, .62); this.rot(e, 0, sd * a, sd * lift); this.fk(e); if (e2 !== undefined) { this.rot(e2, 0, sd * (beat(1.15) * 1.15 + q + back * .45), sd * lift * .5); this.fk(e2); } }
    }
    /* the trunk: every bone is pulled by a spring toward the place it was modelled in, softer toward the end, so it comes a little after the head. It keeps hanging down when the head nods, leans to the side of the turn and never swings back between the legs */
    trunk(dt, s, o) {
      const t = this.t, { run, fast, air, st, idle, w, gr, acc, sw } = o, hap = this.happy * (1 - air) * (1 - run * .6), calm = s.still ? 0 : idle * (1 - hap), n = this.tk.length, dash = this.dash * run;
      const up = this.tu = TT.damp(this.tu || 0, max(s.trunk || 0, air, hap * (s.still ? 1 : .88 + .12 * sin(t * 5.2))), 9, dt), dn = 1 - up, hd = this.bodyPitch(this.B.head), sn = calm * Math.pow(max(0, sin(t * .62 + this.fb * 6)), 3);
      for (let i = 0; i < n; i++) {
        const q = this.tk[i], k = i / 3, x = -up * LIFT[i] + dn * ((i ? 0 : -hd * .8) + gr * sin(2 * w - 1.0 - k * 1.7) * (.045 + .03 * i) - fast * (i ? .03 : .10) - dash * (i ? .10 : .26) + calm * sin(t * 1.15 - k * 1.4) * .045 - sn * (i > 1 ? .22 + .10 * sin(t * 9) : 0)) + up * sin(t * 6 - k * 1.5) * .05 * (s.still ? 0 : 1);
        const y = -st * run * (.10 + .06 * i) * (1 - .4 * up) + gr * cos(w - T2 * .35 - .9 - k * 1.5) * (.05 + .045 * i) * dn + calm * sin(t * .83 - k * 1.3) * .05 - this.lk[0] * .10 * idle; this.sp(q.s, x, y, 150 - 26 * i, 13 - 1.8 * i, dt, acc * .10 * (1 + i * .5) * dn, 0);
        this.rot(q.i, clamp(q.s.x, -1.7, i ? .20 : .24), 0, clamp(q.s.y, -.45, .45)); this.fk(q.i);
      }
    }
    /* where the end of the trunk is now, in the animal's own space: writes into o and returns it */
    trunkTip(o) { const q = this.tk[this.tk.length - 1], p = this.g.tip; if (!q || !p) return null; const P = this.P, d = q.i * 12; for (let r = 0; r < 3; r++) o[r] = P[d + r * 4] * p[0] + P[d + r * 4 + 1] * p[1] + P[d + r * 4 + 2] * p[2] + P[d + r * 4 + 3]; return o; }
    /* two legs: a quick waddle, the body tips over the foot that stands, the head stays calm. o = the numbers pose() has worked out */
    bird(dt, s, o) {
      const B = this.B, g = this.g, t = this.t, { run, fast, air, st, idle, amp, sit, ph, w, br, gr } = o, hap = this.happy * (1 - air) * idle, dash = this.dash * run, du = g.duty, c0 = w - du * PI, H0 = this.q[B.hips * 3 + 1], sl = this.sld = TT.damp(this.sld || 0, g.slide ? s.slide || 0 : 0, 9, dt), on = 1 - sl;
      const vy = clamp((s.vy || 0) * .035, -.5, .6) * air; this.sp(this.sq, 0, 0, 190, 15, dt, s.kick || 0, 0); const sq = clamp(this.sq.x, -.35, .35), hw = t * 7.5, roll = (-cos(c0) * g.roll * D * gr + st * .10 * run) * on + sin(hw) * .10 * hap * (1 - sit) + sin(t * 5) * .05 * sl, yaw = sin(c0) * g.yaw * D * gr * on - st * .16 * run;
      const lean = (g.lean * fast * .75 + g.lean * .25 * run + g.dashLean * dash) * D * (1 - air * .55) - vy * .55 + sit * g.sitPitch * D - hap * .06, up = (-cos(2 * c0) * g.bounce * (.4 + .6 * fast) * gr + g.bounce * .4 * gr) * on + abs(sin(hw)) * .014 * hap * (1 - sit);
      this.rot(B.root, 0, 0, 0); this.mv(B.root, 0, 0, 0); this.fk(B.root);
      this.mv(B.hips, cos(c0) * g.sway * gr * on - sin(hw) * .012 * hap, lerp(up + br * .003 - sit * g.sitDrop - sq * .13 - run * .008, g.slideY - H0, sl), -lean * .05 - sl * .10); this.rot(B.hips, lerp(lean, 1.36 - vy * .5, sl), yaw, roll); this.fk(B.hips);
      this.rot(B.spine, br * .008 + sq * .2, -st * .06 * run, -roll * .25); this.fk(B.spine); this.rot(B.chest, br * .012 - sl * .10 + vy * .15, -yaw * .5 - st * .08 * run, -roll * .25); this.fk(B.chest);
      const cp = this.bodyPitch(B.chest), look = s.look || [0, 0]; this.lk[0] = TT.damp(this.lk[0], look[0], 6, dt); this.lk[1] = TT.damp(this.lk[1], look[1], 6, dt);
      /* the head is held level and nods forward with each step */
      const nod = sin(2 * c0 + .6) * gr * on, hy = -st * .32 * run + this.lk[0] - yaw * .45, hp = -cp * g.head + this.lk[1] + .10 * vy * 2 + nod * .045 - .03 * fast + br * .012 - hap * (.10 + .07 * sin(t * 6)) + sit * .02, hr = -roll * .42 + st * .08 * run + this.lk[0] * (s.tilt || 0) + (s.cock || 0) + sin(hw + .8) * .10 * hap;
      this.mv(B.neck, 0, sl * -.01, (nod * g.bob) + .012 * fast); this.rot(B.neck, hp * .5, hy * .45, hr * .5); this.fk(B.neck); this.rot(B.head, hp * .5, hy * .55, hr * .5); this.fk(B.head);
      if (B.jaw !== undefined) { const q = s.pant || 0; this.rot(B.jaw, q * (.05 + .07 * max(0, sin(t * 13)) * (sin(t * 1.9) > .1 ? 1 : 0)) + (s.mouth || 0) * .34, 0, 0); this.fk(B.jaw); }
      const hyp = this.T[B.head * 3 + 1] + (s.y || 0), acc = dt > 0 ? clamp(((hyp - this.lastY) / dt - this.vy) / dt, -60, 60) : 0; if (dt > 0) { this.vy = (hyp - this.lastY) / dt; this.lastY = hyp; }
      for (const sd of ['_L', '_R']) for (const e of ['ear', 'ear2']) { const b = B[e + sd]; if (b !== undefined) { this.rot(b, 0, 0, 0); this.fk(b); } }
      const wg = (s.wag === undefined ? .15 * idle + .10 : s.wag) * g.wag, ws = sin(t * (12 + 7 * (s.wag || 0))) * wg; for (let i = 0; i < 3; i++) { const b = B['tail' + (i ? i + 1 : '')]; if (b === undefined) continue; const q = this.sp(this.tl[i], vy * .5 + lean * .35, ws * (.5 + .25 * i) - yaw * 1.1 + st * .2 * run, 110 - 18 * i, 9 - i, dt, acc * -.22 * g.tail, 0); this.rot(b, -clamp(q.x, -.6, .6) * (i ? .6 : 1), clamp(q.y, -.8, .8), 0); this.fk(b); }
      /* wings: now and then a small shake when standing; half open and beating when running; swept back in a dash; wide and quick in the air */
      const sh = fr(t / 6.1 + this.bt), shk = s.still ? 0 : sin(PI * clamp(sh * 9, 0, 1)) * idle * (1 - hap) * (1 - sit), bf = sin(t * g.beat), hb = sin(t * 25);
      for (const sd of [1, -1]) {
        const k = sd > 0 ? '_L' : '_R', a = B['farm' + k], b = B['fleg' + k], c = B['fpaw' + k]; if (a === undefined) continue; const wv = s.paw && sd === (s.pawSide || 1) ? s.paw : 0, rb = sin(w * 2 + .5) * .5 + .5, arm = sin(c0) * sd * g.swing * gr;
        let z = g.rest * run + g.flap * gr * (.35 + .65 * rb) * (1 - .35 * dash) + max(0, -sd * st) * .35 * run + hap * (.62 + .42 * hb) + shk * (.35 + .25 * sin(t * 30)) + sit * .10 * (1 - hap) + br * .015, x = arm + dash * .62 + fast * .12, y = 0, e = -g.flap * gr * .35 * cos(w * 2 + .5) - hap * .28 * cos(t * 25);
        z = lerp(z, g.spread + .58 * bf, air); x = lerp(x, -.10 + .10 * cos(t * g.beat), air); e = lerp(e, -.40 * cos(t * g.beat), air); if (sl) { z = lerp(z, .75 + .14 * sin(t * 6 + sd), sl); x = lerp(x, .30, sl); e *= on; } if (wv) { z = lerp(z, 1.75 + .32 * sin(t * 14), wv); x = lerp(x, -.25, wv); e = lerp(e, -.2 * cos(t * 14), wv); }
        this.rot(a, x, y, sd * (z + g.fold)); this.fk(a); if (b !== undefined) { this.rot(b, 0, 0, sd * e); this.fk(b); } if (c !== undefined) { this.rot(c, 0, 0, sd * e * 1.2); this.fk(c); }
      }
      for (const l of this.legs) {
        if (l.fore) continue; const p = fr(ph - (l.sd > 0 ? 0 : .5)), sc = this.bs, A1 = g.reach * amp * (1 + .1 * dash), A2 = g.back * amp * (1 + .2 * dash); let z, y = 0, pw, mt;
        if (p < du) { const k = p / du; z = lerp(A1, -A2, k); const e = ss(.55, 1, k); pw = e * .75 * amp; mt = lerp(-.22, .50, k) * amp; }
        else { const k = (p - du) / (1 - du), e = k * k * (3 - 2 * k), f = 1 - ss(.30, .85, k); z = lerp(-A2, A1, e); y = g.liftH * (.35 + .65 * amp) * min(1, amp * 3) * sin(PI * Math.pow(k, .85)); pw = .75 * amp * (1 - ss(0, .5, k)) + sin(PI * min(1, k * 1.6)) * .55 * amp - .38 * ss(.45, .85, k) * (1 - ss(.88, 1, k)) * amp; mt = lerp(.55, -.22, e) * amp + .25 * sin(PI * k) * amp * f; }
        if (air > .01) { const u = clamp(.5 + (s.vy || 0) * .08, 0, 1), kick = sin(t * 17 + l.sd * 1.57) * .025; z = lerp(z, lerp(.055, -.105, u) * sc + kick, air); y = lerp(y, lerp(.015, .055, u) * sc, air); pw = lerp(pw, lerp(-.42, 1.05, u), air); mt = lerp(mt, lerp(-.25, .65, u), air); }
        let x = l.toe[0] - st * .02 * gr + sin(hw) * -.0 * hap; const hs = hap * (1 - sit) * max(0, sin(hw) * -l.sd); y += hs * .035 * sc; pw += hs * -.25; if (sit > 0) { z += g.sitFeet * sit; y += .022 * sit; x += l.sd * .018 * sit; pw += -.62 * sit; mt += -.85 * sit; }
        if (sl) { z = lerp(z, -(H0 + .10) * .95 + sin(t * 9 + l.sd) * .015, sl); y = lerp(y, .05, sl); pw = lerp(pw, 1.75, sl); mt = lerp(mt, 1.3, sl); }
        /* the foot turns about the ball of the foot, which stays on the ground when the heel comes up */
        this.leg(l, x, y, l.toe[2] + z, pw, mt); const down = p < du && air < .3 && sl < .5; if (down && !l.dn && run > .3) this.step++; l.dn = down; l.ground = down;
      }
      this.face(dt, s, idle); this.palette(s);
    }
    /* a kangaroo. ph = 0: the feet touch the ground; the trunk rocks and the heavy tail swings against the legs, up while they reach forward, down while they push */
    roo(dt, s, o) {
      const B = this.B, g = this.g, t = this.t, { run, fast, air, st, idle, amp, sit, ph, br, gr } = o, du = g.duty, dash = this.dash * run, calm = s.still ? 0 : idle * (1 - air), hap = this.happy * (1 - air) * idle * (1 - sit), bx = t * 8.6, tq = this.tr;
      if (s.phase === undefined) { if (this.wasAir && !s.air) this.ph = 0; else if (s.air && !this.wasAir) this.ph = du; } this.wasAir = s.air;
      /* now and then it scratches its belly */
      if ((this.scT -= dt) < -2.1) { this.scT = 6 + Math.random() * 8; this.scS = -this.scS; } this.sc = TT.damp(this.sc, this.scT < 0 && calm > .9 && hap < .1 && sit < .1 ? 1 : 0, 7, dt); const sc = this.sc;
      const kd = ph < du ? ph / du : (ph - du) / (1 - du), hh = g.bounce * (.42 + .58 * fast) * gr, y1 = g.rise * amp * (1 - air), kn = 1 - kd, dk = du / (1 - du), up = ph < du ? kd * kn * kn * (-y1 - 4 * hh) * dk + kd * kd * (3 - 2 * kd) * y1 - kd * kd * kn * (4 * hh - y1) * dk : y1 * kn + 4 * hh * kd * kn, rk = rock(ph + .03, du) * gr, vy = clamp((s.vy || 0) * .035, -.5, .6) * air, u = clamp(.5 + (s.vy || 0) * .08, 0, 1);
      this.sp(this.sq, 0, 0, 190, 15, dt, s.kick || 0, 0); const sq = clamp(this.sq.x, -.35, .35), lean = (g.lean * (.35 * run + .65 * fast) + g.dashLean * dash) * D * (1 - .45 * air) - vy * .30 + sit * g.sitPitch * D - sc * .05, roll = st * g.roll * D * run, tw2 = sin(bx) * hap;
      this.rot(B.root, 0, 0, 0); this.mv(B.root, 0, 0, 0); this.fk(B.root);
      this.mv(B.hips, 0, up - g.crouch * run + br * .003 - sit * g.sitDrop - sq * .16 + abs(sin(bx * .5)) * .016 * hap + air * .02, -lean * .12 - sit * .035); this.rot(B.hips, lean + rk * g.pitch * D, st * -.12 * run + tw2 * .05, roll); this.fk(B.hips);
      this.rot(B.spine, rk * -.05 + br * .008 + sq * .15, st * -.08 * run + tw2 * .05, roll * .15); this.fk(B.spine); this.rot(B.chest, rk * -.05 + br * .015 + vy * .10, st * -.10 * run + tw2 * .12, roll * .15); this.fk(B.chest);
      const cp = this.bodyPitch(B.chest), look = s.look || [0, 0]; this.lk[0] = TT.damp(this.lk[0], look[0], 6, dt); this.lk[1] = TT.damp(this.lk[1], look[1], 6, dt);
      const hy = -st * .30 * run + this.lk[0] - tw2 * .14 + sc * .10 * this.scS, hp = -cp * g.head + this.lk[1] + .20 * vy + rk * .035 - .04 * fast + br * .012 + sc * .24 + abs(tw2) * .05, hr = -roll * .75 + this.lk[0] * (s.tilt || 0) + (s.cock || 0);
      this.rot(B.neck, hp * .55, hy * .45, hr * .5); this.fk(B.neck); this.rot(B.head, hp * .45, hy * .55, hr * .5); this.fk(B.head); if (B.jaw !== undefined) { this.rot(B.jaw, (s.pant || 0) * ((.5 + .5 * sin(t * 17)) * .08 + .08) + (s.mouth || 0) * .30, 0, 0); this.fk(B.jaw); }
      const hyp = this.T[B.head * 3 + 1] + (s.y || 0), acc = dt > 0 ? clamp(((hyp - this.lastY) / dt - this.vy) / dt, -60, 60) : 0; if (dt > 0) { this.vy = (hyp - this.lastY) / dt; this.lastY = hyp; }
      /* the ears fold back in the wind and turn one by one when it stands */
      this.sp(this.ear, fast * .30 + this.dash * .22 + vy * -.4, st * -.25 * run, 130, 11, dt, acc * -.42 * g.flop, 0); const tw = s.twitch || 0;
      for (let sd = 1; sd > -2; sd -= 2) { const k = sd > 0 ? '_L' : '_R', e = B['ear' + k], e2 = B['ear2' + k], x = this.ear.x * (sd > 0 ? 1 : .92), tn = calm * (ss(.30, .62, sin(t * .74 + sd * 1.9)) - .30 * ss(.40, .70, sin(t * 1.13 - sd * 1.2))), sh = tw * (sd === (s.twSide || 1) ? 1 : 0) * sin(t * 40) * .22; this.rot(e, -x * .55 - g.earBack * fast * D - tn * .06, this.ear.y * .3 + sd * tn * .85, sd * -x * .22 + sh - sd * hap * .06); this.fk(e); this.rot(e2, -x * .70 - tn * .10, 0, sd * -x * .22 + sh); this.fk(e2); }
      /* the tail: angles above the horizon; at rest the last part lies on the ground and carries its share */
      const gd = calm + (s.still ? idle * (1 - air) : 0), ws = sin(t * (1.6 + 7.5 * (s.wag || 0))) * (s.wag === undefined ? .10 * idle : .05 + s.wag * .13) * g.wag;
      for (let i = 0; i < 3; i++) {
        const b = B['tail' + (i ? i + 1 : '')], q = this.sp(this.tl[i], 0, ws * (1 + .7 * i) - st * (.20 + .06 * i) * run, 120 - 25 * i, 13 - 2 * i, dt, acc * -.16 * g.tail * (1 + i * .4), 0), y = this.T[b * 3 + 1]; let a = (g.tailRun[i] + dash * 6 + g.tailPump * [1, .55, .75][i] * rock(ph + .02 - i * .07, du) * gr) * D * run; a = lerp(a, lerp(.42, -.30, u) + i * lerp(.10, .16, u), air); const f = i ? Math.asin(clamp((g.tailR[i - 1] - y) / tq[i].l, -.98, .98)) : lerp(g.tailStand, g.tailSit, sit) * D;
        a = lerp(a, f, gd) + clamp(q.x, -.5, .5) * (1 - gd); this.rot(b, a - tq[i].a - this.bodyPitch(this.par[b]), clamp(q.y, -.7, .7), 0); this.fk(b);
      }
      /* arms: held before the chest, bobbing with every hop; out and up in the air; boxing when it is happy */
      for (let sd = 1; sd > -2; sd -= 2) {
        const k = sd > 0 ? '_L' : '_R', a = B['farm' + k], b = B['fleg' + k], c = B['fpaw' + k], pr = rock(ph - .10, du) * gr, pw = Math.pow(max(0, sin(bx) * sd), 1.4), wv = s.paw && sd === (s.pawSide || 1) ? s.paw : 0, me = sd === this.scS ? sc : 0;
        let x1 = lean * -.55 + pr * .17 + br * .02 + sit * .10, y1 = 0, z1 = sd * .05 * run, x2 = pr * .20 - run * .22 + sit * .30, y2 = 0, x3 = pr * -.34 + run * .15 + br * .03;
        if (air > .01) { x1 = lerp(x1, lerp(-1.15, -.55, u) + .10 * sin(t * 15 + sd), air); z1 = lerp(z1, sd * .40, air); x2 = lerp(x2, .15, air); x3 = lerp(x3, -.5 + .2 * sin(t * 15), air); }
        if (hap > .01) { x1 = lerp(x1, lerp(-.30, -1.20, pw), hap); x2 = lerp(x2, lerp(-.78, .92, pw), hap); y2 = lerp(y2, sd * lerp(-.10, .16, pw), hap); x3 = lerp(x3, -1.15, hap); }
        if (me > .01) { x1 = lerp(x1, .26, me); z1 = lerp(z1, sd * .06, me); x2 = lerp(x2, .52 + .20 * sin(t * 25), me); y2 = lerp(y2, sd * -.62, me); x3 = lerp(x3, -.35 + .25 * sin(t * 25 + .8), me); }
        if (wv) { x1 = lerp(x1, -2.0, wv); z1 = lerp(z1, sd * .45, wv); x2 = lerp(x2, -.35, wv); y2 = lerp(y2, sin(t * 13) * .5, wv); x3 = lerp(x3, -1.3, wv); }
        this.rot(a, x1, y1, z1); this.fk(a); this.rot(b, x2, y2, 0); this.fk(b); this.rot(c, x3, 0, 0); this.fk(c);
      }
      /* the feet turn about the tips of the toes, which leave the ground last */
      for (const l of this.legs) {
        if (l.fore) continue; const p = fr(ph - (l.sd > 0 ? 0 : g.bound)), A1 = g.reach * amp, A2 = g.back * amp * (1 + .10 * dash); let z, y = 0, pw, mt;
        if (p < du) { const k = p / du, e = ss(.42, 1, k); z = lerp(A1, -A2, k); mt = (.20 * (1 - ss(0, .4, k)) + 1.66 * e) * amp; pw = .85 * ss(.55, 1, k) * amp; }
        else { const k = (p - du) / (1 - du), e = k * k * (3 - 2 * k), f = sin(PI * Math.pow(k, 1.12)); z = lerp(-A2, A1, e); y = g.liftH * f * (.4 + .6 * amp) * min(1, amp * 3); mt = (lerp(1.66, .20, ss(.10, .80, k)) + .22 * sin(PI * min(1, k * 4)) - .34 * ss(.55, .85, k) * (1 - ss(.88, 1, k))) * amp; pw = lerp(lerp(.85 * amp, mt - .06 * amp, ss(0, .16, k)), 0, ss(.80, 1, k)); }
        if (air > .01) { const a = u > .5 ? u * 2 - 1 : 1 - u * 2, b = u > .5; z = lerp(z, b ? -.66 * a : .15 * a, air); y = lerp(y, lerp(.115, b ? -.13 : -.03, a), air); mt = lerp(mt, lerp(.20, b ? 1.72 : -.10, a), air); pw = lerp(pw, lerp(.10, b ? 1.62 : 0, a), air); }
        let x = l.toe[0] - st * .03 * gr; if (sit > 0) { z += .075 * sit; x += l.sd * .02 * sit; } if (hap > .01) mt += .10 * hap * abs(sin(bx * .5));
        this.leg(l, x, y, l.toe[2] + z, pw, mt); const down = p < du && air < .3; if (down && !l.dn && run > .3) this.step++; l.dn = down; l.ground = down;
      }
      this.face(dt, s, idle); this.palette(s);
    }
    face(dt, s, idle) {
      this.blink -= dt; if (this.blink < 0) { this.blink = 1.6 + Math.random() * 3.6; this.blinkT = 0; } let c = 0; if (this.blinkT >= 0) { this.blinkT += dt / .17; c = sin(PI * min(1, this.blinkT)); if (this.blinkT >= 1) this.blinkT = -1; } if (s.eyes !== undefined) c = max(c, s.eyes);
      const hp = this.happy, g = this.g, op = (g.lidOpen || 58) * D; this.lids.x = lerp(lerp(-op, -op * .72, hp), .30, c); this.lids.y = lerp(lerp(-1.15, -.42, hp), -.20, c); const lk = s.gaze || [0, 0]; this.gaze.x = TT.damp(this.gaze.x, lk[0] + this.st * -.16, 9, dt); this.gaze.y = TT.damp(this.gaze.y, lk[1], 9, dt);
    }
    palette() {
      const n = this.n, R = this.R, T = this.T, q = this.q, P = this.P; for (let i = 0; i < n; i++) { const o = i * 9, a = i * 3, d = i * 12, x = q[a], y = q[a + 1], z = q[a + 2]; for (let r = 0; r < 3; r++) { const A = R[o + r * 3], C = R[o + r * 3 + 1], E = R[o + r * 3 + 2]; P[d + r * 4] = A; P[d + r * 4 + 1] = C; P[d + r * 4 + 2] = E; P[d + r * 4 + 3] = T[a + r] - (A * x + C * y + E * z); } }
      const h = this.B.head * 12; for (let r = 0; r < 3; r++) this.headRows[r].set(P[h + r * 4], P[h + r * 4 + 1], P[h + r * 4 + 2], P[h + r * 4 + 3]);
    }
  }
  TT.Rig = Rig;
})();
