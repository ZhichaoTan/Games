/* Hats, scarves, glasses and packs on the animals. A piece hangs on one bone and follows it; where it sits on each animal is in the table. */
(function () {
  'use strict';
  /* per animal, all in the resting pose: hat = middle and radius of a ball that fills the top of the head [height, z, radius, turned back], neck = the ring round the neck [height, z, radius, leaning forward], eyes [height, z, half the distance], back [height, z, half the width] */
  const FIT = TT.FIT = {
    pig: { hat: [.672, .462, .176, .02], neck: [.556, .312, .212, 1.02], eyes: [.692, .616, .108], back: [.722, -.03, .205] },
    shiba: { hat: [.805, .335, .155, .10], neck: [.655, .262, .158, .59], eyes: [.8085, .470, .0725], back: [.640, -.02, .165] },
    corgi: { hat: [.668, .335, .152, .08], neck: [.512, .256, .168, .57], eyes: [.658, .474, .0725], back: [.500, -.04, .165] },
    cat: { hat: [.712, .330, .138, .06], neck: [.552, .246, .130, .65], eyes: [.692, .446, .0640], back: [.566, -.03, .148] },
    bunny: { hat: [.592, .300, .116, .04], neck: [.464, .168, .148, .52], eyes: [.598, .366, .0800], back: [.566, .00, .156] },
    lamb: { hat: [.806, .285, .128, .06], neck: [.672, .226, .137, .54], eyes: [.812, .392, .0800], back: [.690, -.02, .162] },
    redpanda: { hat: [.628, .338, .152, .06], neck: [.486, .250, .168, .61], eyes: [.630, .464, .0700], back: [.548, -.01, .170] },
    capybara: { hat: [.636, .352, .136, .06], neck: [.540, .262, .172, .48], eyes: [.690, .420, .0840], back: [.588, -.04, .190] },
    fox: { hat: [.752, .323, .141, .10], neck: [.625, .243, .134, .59], eyes: [.757, .447, .0660], back: [.620, -.02, .148], fine: { fox_checktie: [.96, 0, -.09], fox_longscarf: [.93, 0, -.09] } },
    duckling: { hat: [.758, .085, .172, .05], neck: [.590, .060, .140, .12], eyes: [.774, .218, .1130], back: [.545, -.09, .165, -.5] },
    hedgehog: { hat: [.350, .244, .145, .06], neck: [.320, .185, .168, .95], eyes: [.387, .366, .0660], back: [.522, -.05, .205], fine: { cape: [1.10, .17, 0] } },
    panda: { hat: [.700, .330, .176, .06], neck: [.535, .235, .195, .57], eyes: [.6955, .490, .0770], back: [.642, -.03, .205], fine: { panda_spacering: [.94, 0, -.06], panda_teapot: [.96, .06, -.07], panda_leafhat: [1, -.12, 0] } },
    otter: { hat: [.500, .365, .136, .05], neck: [.420, .280, .140, .62], eyes: [.568, .497, .0720], back: [.436, -.02, .137], fine: { otter_visor: [1.16, .27, 0] } },
    penguin: { hat: [.735, .030, .160, .04], neck: [.585, .010, .152, .06], eyes: [.755, .176, .0972], back: [.560, -.13, .170, -1.1] },
    deer: { hat: [.905, .312, .112, .06], neck: [.735, .214, .090, .49], eyes: [.916, .402, .0780], back: [.736, -.03, .145] },
    elephant: { hat: [.765, .350, .170, .05], neck: [.628, .258, .192, .66], eyes: [.7250, .5400, .1180], back: [.722, -.03, .252] },
    koala: { hat: [.672, .318, .166, .06], neck: [.521, .222, .178, .62], eyes: [.6860, .4720, .0879], back: [.610, -.03, .186] },
    kangaroo: { hat: [.900, .232, .122, .10], neck: [.725, .115, .112, .57], eyes: [.893, .325, .0840], back: [.650, -.090, .152, -.68] },
    squirrel: { hat: [.560, .265, .138, .06], neck: [.405, .168, .117, .61], eyes: [.576, .350, .0809], back: [.474, -.03, .138] },
    calf: { hat: [.804, .320, .142, .05], neck: [.690, .216, .120, .62], eyes: [.801, .432, .0904], back: [.700, -.03, .158], fine: { cape: [1.24, .20, -.06] } },
    hamster: { hat: [.361, .198, .136, .06], neck: [.347, .148, .210, .91], eyes: [.356, .300, .0830], back: [.518, -.06, .205, -.14], fine: { bell: [.96, .09, .06], bandana: [.95, .12, .07], pack: [.80, -.06, -.10], cape: [1.12, .14, .10] } },
    croc: { hat: [.510, .385, .150, .04], neck: [.405, .290, .146, .74], eyes: [.593, .522, .0945], back: [.436, -.03, .172] },
    tiger: { hat: [.762, .328, .174, .08], neck: [.632, .246, .168, .58], eyes: [.760, .461, .0720], back: [.612, -.02, .186], fine: { tiger_bigbells: [.96, 0, -.08], tiger_medal: [.97, 0, -.07], tiger_headgear: [.95, .01, 0] } },
  };
  /* small changes for one piece: bigger, higher, further forward (in parts of the radius) */
  const FINE = { cape: [1.03, 0, 0] };
  const M = new THREE.Matrix4(), Mb = new THREE.Matrix4();
  /* the matrix of a bone in the animal's own space (from the rows the skin uses) */
  const bone = (P, i, m) => { const d = i * 12; m.set(P[d], P[d + 1], P[d + 2], P[d + 3], P[d + 4], P[d + 5], P[d + 6], P[d + 7], P[d + 8], P[d + 9], P[d + 10], P[d + 11], 0, 0, 0, 1); return m; };
  TT.wearFit = (kind, k) => {
    const f = FIT[kind], o = new THREE.Object3D(), p = TT.WEAR_PLACE[k] || 'hat', q = p === 'hat' ? f.hat : p === 'neck' ? f.neck : p === 'face' ? f.eyes : f.back, z = Object.assign([1, 0, 0], FINE[k], (f.fine || {})[k]), r = q[2] * z[0];
    o.position.set(0, q[0] + z[1] * q[2], q[1] + z[2] * q[2]); o.rotation.x = p === 'hat' ? -q[3] : p === 'neck' ? q[3] : p === 'face' ? -.07 : (q[3] || 0); o.scale.setScalar(r); o.updateMatrix(); o.bone = p === 'hat' || p === 'face' ? 'head' : p === 'neck' ? 'neck' : 'spine'; return o;
  };
  /* where something is that hangs on a bone: m = its place in the resting animal. The answer is used again by the next call */
  TT.onBone = (a, b, m) => M.multiplyMatrices(a.an.matrixWorld, bone(a.an.rig.P, a.an.rig.B[b], Mb)).multiply(m);
  /* wear: { hat, neck, face, back } = names of pieces, or null */
  TT.dressUp = (a, kind, wear) => { const L = []; for (const p of ['hat', 'neck', 'face', 'back']) { const k = wear && wear[p]; if (k && TT.WEAR_PLACE[k]) { const f = TT.wearFit(kind, k); L.push({ k, m: f.matrix.clone(), b: a.an.rig.B[f.bone] }); } } a.wear = L; };
  /* called for every picture, after the pose: puts the pieces into the list of things to draw */
  TT.drawWear = (a, S) => { if (!a.wear || !a.wear.length || !a.vis || a.fd < .55) return; const P = a.an.rig.P, W = a.an.matrixWorld; for (const w of a.wear) { if (!S.has(w.k)) continue; M.multiplyMatrices(W, bone(P, w.b, Mb)).multiply(w.m); S.putM(w.k, M); } };
  /* the other runners like to dress up too: often one of their own sets, or a few pieces of it, or things that everybody wears */
  TT.botWear = (seed, kind) => { const r = TT.rng(seed * 3 + 11), o = {}, S = TT.SETS[kind], pick = p => { const L = Object.keys(TT.WEAR_PLACE).filter(k => TT.WEAR_PLACE[k] === p && !TT.WEAR[k][2] && k !== 'crownhat' && k !== 'santa'); return L[Math.floor(r() * L.length)]; }; if (S && r() < .62) { const q = S[Math.floor(r() * S.length)][3], all = r() < .55; for (const p in q) if (all || r() < .5) o[p] = kind + '_' + q[p][0]; return o; } if (r() < .30) o.hat = pick('hat'); if (r() < .34) o.neck = pick('neck'); if (r() < .08) o.face = 'shades'; if (r() < .10) o.back = 'pack'; return o; };
})();
