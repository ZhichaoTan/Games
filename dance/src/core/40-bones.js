/* The skeleton everything that moves agrees on: order of the bones, rest pose, poses, turning maths (quaternions x,y,z,w).
   Rest pose: T-pose, every local rotation the identity, looking along +Z, the dancer's own left is +X, y = 0 is the floor. Runs in Node too. */
(function () {
  'use strict';
  const BONES = DN.BONES = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftShoulder', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightShoulder', 'rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'leftToes', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot', 'rightToes'];
  const B = DN.BONE = {}; BONES.forEach((n, i) => { B[n] = i; });                    // name -> number
  DN.PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];   // number of the parent bone
  DN.MIRROR = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17]; // the same bone on the other side
  DN.HANDS = ['relax', 'open', 'fist', 'point', 'peace', 'heart', 'thumb'];
  DN.FACES = ['joy', 'fun', 'sorrow', 'angry', 'a', 'i', 'u', 'e', 'o', 'blink', 'blinkL', 'blinkR'];   // blinkL / blinkR = wink (left / right eye); who cannot do it leaves it out

  /* a pose: q = local rotations, hip = offset of the hips from rest divided by the rest height of the hips, hands, face */
  DN.pose = () => { const q = new Float32Array(88); for (let i = 0; i < 22; i++) q[i * 4 + 3] = 1; return { q, hip: [0, 0, 0], hands: ['relax', 'relax'], face: {} }; };

  /* a skeleton: DN.skel({ hips:[x,y,z], ... joints in the world in rest pose, metres }) ; missing right side is mirrored from the left */
  const REST = { hips: [0, .912, 0], spine: [0, .965, .008], chest: [0, 1.079, .018], upperChest: [0, 1.197, .006], neck: [0, 1.318, -.02], head: [0, 1.392, -.01], leftShoulder: [.022, 1.29, -.012], leftUpperArm: [.108, 1.275, -.008], leftLowerArm: [.327, 1.27, -.008], leftHand: [.545, 1.268, 0], leftUpperLeg: [.077, .872, 0], leftLowerLeg: [.062, .512, .002], leftFoot: [.052, .098, -.026], leftToes: [.053, .033, .083] };
  DN.skel = src => {
    src = src || REST; const pos = new Float32Array(66), off = new Float32Array(66);
    BONES.forEach((n, i) => { let p = src[n], s = 1; if (!p && n.startsWith('right')) { p = src['left' + n.slice(5)]; s = -1; } if (!p) p = REST[n] || [-REST['left' + n.slice(5)][0], ...REST['left' + n.slice(5)].slice(1)]; pos[i * 3] = p[0] * s; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; });
    BONES.forEach((n, i) => { const p = DN.PARENT[i]; for (let k = 0; k < 3; k++) off[i * 3 + k] = pos[i * 3 + k] - (p < 0 ? 0 : pos[p * 3 + k]); });
    const len = i => Math.hypot(off[i * 3], off[i * 3 + 1], off[i * 3 + 2]);
    return { pos, off, hipY: pos[1], len };
  };
  DN.SKEL = DN.skel();                                                                  // the usual proportions, for whoever has nothing better

  /* rotations as plain arrays; out may be one of the inputs */
  const Q = DN.Q = {
    id: () => [0, 0, 0, 1],
    mul(o, a, b) { const ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; },
    inv(o, a) { o[0] = -a[0]; o[1] = -a[1]; o[2] = -a[2]; o[3] = a[3]; return o; },
    norm(o) { const l = Math.hypot(o[0], o[1], o[2], o[3]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; o[3] /= l; return o; },
    rot(o, q, v) { const x = q[0], y = q[1], z = q[2], w = q[3], a = v[0], b = v[1], c = v[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; return o; },
    axis(o, x, y, z, a) { const l = Math.hypot(x, y, z) || 1, s = Math.sin(a / 2) / l; o[0] = x * s; o[1] = y * s; o[2] = z * s; o[3] = Math.cos(a / 2); return o; },
    /* turn (about y), then pitch (about x, + = bow forward), then roll (about z, + = left side up), in radians: q = Y * X * Z */
    euler(o, x, y, z) { const a = Math.sin(x / 2), b = Math.cos(x / 2), c = Math.sin(y / 2), d = Math.cos(y / 2), e = Math.sin(z / 2), f = Math.cos(z / 2); o[0] = d * a * f + c * b * e; o[1] = c * b * f - d * a * e; o[2] = d * b * e - c * a * f; o[3] = d * b * f + c * a * e; return o; },
    /* the shortest turn from direction a to direction b (need not be unit length) */
    from(o, a, b) { const la = Math.hypot(a[0], a[1], a[2]) || 1, lb = Math.hypot(b[0], b[1], b[2]) || 1, d = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / la / lb; if (d < -.99999) { const ax = Math.abs(a[0]) < .9 * la ? [1, 0, 0] : [0, 1, 0]; return Q.axis(o, a[1] * ax[2] - a[2] * ax[1], a[2] * ax[0] - a[0] * ax[2], a[0] * ax[1] - a[1] * ax[0], Math.PI); } o[0] = (a[1] * b[2] - a[2] * b[1]) / la / lb; o[1] = (a[2] * b[0] - a[0] * b[2]) / la / lb; o[2] = (a[0] * b[1] - a[1] * b[0]) / la / lb; o[3] = 1 + d; return Q.norm(o); },
    /* the turn whose x, y, z axes are the given right-angled unit vectors */
    basis(o, x, y, z) { const m = x[0], n = y[1], p = z[2], t = m + n + p; if (t > 0) { const s = Math.sqrt(t + 1) * 2; o[3] = s / 4; o[0] = (y[2] - z[1]) / s; o[1] = (z[0] - x[2]) / s; o[2] = (x[1] - y[0]) / s; } else if (m > n && m > p) { const s = Math.sqrt(1 + m - n - p) * 2; o[3] = (y[2] - z[1]) / s; o[0] = s / 4; o[1] = (y[0] + x[1]) / s; o[2] = (z[0] + x[2]) / s; } else if (n > p) { const s = Math.sqrt(1 + n - m - p) * 2; o[3] = (z[0] - x[2]) / s; o[0] = (y[0] + x[1]) / s; o[1] = s / 4; o[2] = (z[1] + y[2]) / s; } else { const s = Math.sqrt(1 + p - m - n) * 2; o[3] = (x[1] - y[0]) / s; o[0] = (z[0] + x[2]) / s; o[1] = (z[1] + y[2]) / s; o[2] = s / 4; } return Q.norm(o); },
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
    /* normalised straight mix, the short way round */
    mix(o, a, b, k) { const s = Q.dot(a, b) < 0 ? -k : k, r = 1 - k; o[0] = a[0] * r + b[0] * s; o[1] = a[1] * r + b[1] * s; o[2] = a[2] * r + b[2] * s; o[3] = a[3] * r + b[3] * s; return Q.norm(o); },
    /* rotation vector (axis times angle) and back; pow = part of a turn */
    log(o, q) { const s = q[3] < 0 ? -1 : 1, l = Math.hypot(q[0], q[1], q[2]), k = l < 1e-7 ? 2 : 2 * Math.atan2(l, q[3] * s) / l; o[0] = q[0] * k * s; o[1] = q[1] * k * s; o[2] = q[2] * k * s; return o; },
    exp(o, v) { const a = Math.hypot(v[0], v[1], v[2]), k = a < 1e-7 ? .5 : Math.sin(a / 2) / a; o[0] = v[0] * k; o[1] = v[1] * k; o[2] = v[2] * k; o[3] = Math.cos(a / 2); return o; },
    pow(o, q, k) { const v = Q.log([0, 0, 0], q); v[0] *= k; v[1] *= k; v[2] *= k; return Q.exp(o, v); },
    angle: (a, b) => 2 * Math.acos(Math.min(1, Math.abs(Q.dot(a, b))))
  };

  /* where every joint is: out = { p: 22*3 positions, q: 22*4 rotations } in the world of the dancer. For IK, checks, mannequins. */
  DN.fk = (P, skel, out) => {
    skel = skel || DN.SKEL; out = out || { p: new Float32Array(66), q: new Float32Array(88) }; const { p, q } = out, l = P.q, off = skel.off, par = DN.PARENT;
    for (let i = 0; i < 22; i++) {
      const a = i * 4, x = l[a], y = l[a + 1], z = l[a + 2], w = l[a + 3], j = par[i], c = i * 3;
      if (j < 0) { q[a] = x; q[a + 1] = y; q[a + 2] = z; q[a + 3] = w; p[c] = skel.pos[0] + P.hip[0] * skel.hipY; p[c + 1] = skel.pos[1] + P.hip[1] * skel.hipY; p[c + 2] = skel.pos[2] + P.hip[2] * skel.hipY; continue; }
      const b = j * 4, X = q[b], Y = q[b + 1], Z = q[b + 2], W = q[b + 3], u = off[c], v = off[c + 1], t = off[c + 2], tx = 2 * (Y * t - Z * v), ty = 2 * (Z * u - X * t), tz = 2 * (X * v - Y * u);
      p[c] = p[j * 3] + u + W * tx + Y * tz - Z * ty; p[c + 1] = p[j * 3 + 1] + v + W * ty + Z * tx - X * tz; p[c + 2] = p[j * 3 + 2] + t + W * tz + X * ty - Y * tx;
      q[a] = W * x + X * w + Y * z - Z * y; q[a + 1] = W * y - X * z + Y * w + Z * x; q[a + 2] = W * z + X * y - Y * x + Z * w; q[a + 3] = W * w - X * x - Y * y - Z * z;
    }
    return out;
  };
})();
