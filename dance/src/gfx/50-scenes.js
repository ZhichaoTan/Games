/* The places to dance. Each entry builds its things into a group and says how its light behaves:
   { group, floor, beams, crowd: [things thinned out at low quality with their counts per quality], light: colours for the dancers, step(dt, x) } */
(function () {
  'use strict';
  const K = DN.Kit, V3 = THREE.Vector3, M = K.M, S = DN.SCENES = [], B = DN.BUILD = {};
  const reg = (id, zh, en, cost, f) => { S.push({ id, name: { zh, en }, cost }); B[id] = f; }; DN.Stage = { reg };
  const mix = (r, l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };   // shuffled, so fewer = thinner everywhere
  DN.Stage.mix = mix;

  reg('club', '霓虹夜店', 'Neon Club', 0, () => {
    const g = new THREE.Group(), r = DN.rng('club'), q = new K.Geo(), glow = [], D = '#14142a', E = '#1d1e3c';
    // shell of the room
    q.box(0, 4.6, -9.3, 34, 10, .3, '#0d0d20'); for (const s of [-1, 1]) { q.box(s * 12.5, 4.6, 2, .3, 10, 24, '#0e0e22'); q.box(s * 11, 3.25, 1, 3.4, .28, 20, E); q.box(s * 9.28, 3.25, 1, .06, .10, 20, '#fff', [s < 0 ? 1 : 2, .9, 0, 1]); q.box(s * 9.32, 4.15, 1, .05, .06, 20, '#585f8c'); for (let z = -8; z <= 10; z += 1.5) q.box(s * 9.32, 3.75, z, .04, .8, .04, '#444a70');
      for (let i = 0; i < 6; i++) { const z = -7.6 + i * 3.4; q.box(s * 9.35, 4.6, z, .55, 10, .7, D); q.box(s * 9.05, 4.6, z, .05, 8.6, .08, '#fff', [3, .85, i * .16 + (s > 0 ? .5 : 0), 2]); glow.push([s * 9.0, 1.6, z, 1.5, 1, 1, 1, 3, i * .16 + (s > 0 ? .5 : 0), 2, .20, 0]); }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) q.box(s * 12.2, 1.2 + j * 1.0, -6 + i * 3.6, .1, .7, 2.6, '#fff', [s < 0 ? 1 : 2, .10 + .10 * ((i + j) & 1), i * .2, 1]); }
    // back: LED wall, slanted wings, big neon ring, DJ
    const sc = [{ m: M(0, 3.75, -8.6), w: 9.6, h: 5.4, uv: [0, 0, 1, 1], b: .95, dot: 10 }]; for (const s of [-1, 1]) { sc.push({ m: M(s * 6.55, 3.75, -8.05, -s * .42), w: 2.9, h: 5.4, uv: s < 0 ? [.0, 0, .3, 1] : [.7, 0, 1, 1], b: .62, dot: 10 }); for (let i = 0; i < 3; i++) sc.push({ m: M(s * (8.72), 1.9 + i * 2.05, -6.2, -s * 1.15), w: 1.7, h: 1.7, uv: [.35, .3, .65, .75], b: .5, dot: 10 }); }
    g.add(K.screens(sc, { mid: .5, gain: 1.25 })); q.box(0, 1.0, -8.75, 10.2, .1, .3, '#30345c'); q.box(0, 6.5, -8.75, 10.2, .12, .3, '#30345c');
    for (const [R, k, a, ph] of [[2.75, 1, 1.0, 0], [3.05, 2, .7, .5]]) q.torus(0, 3.55, -7.75, R, .045, '#fff', [k, a, ph, 1], 72); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; q.box(Math.cos(a) * 3.42, 3.55 + Math.sin(a) * 3.42, -7.8, .34, .05, .05, '#fff', [3, 1.0, i / 24, 2], 0, 0, a); } glow.push([0, 3.4, -7.9, 5.6, 1, 1, 1, 1, 0, 1, .20, 0], [0, 1.2, -7.2, 5, 1, 1, 1, 2, .5, 1, .16, 3]);
    q.box(0, .3, -7.2, 7.6, .6, 2.2, D); q.box(0, .58, -6.08, 7.6, .05, .04, '#fff', [1, 1.1, 0, 1]); q.box(0, 1.15, -6.75, 2.7, 1.0, .7, '#101022'); for (let i = 0; i < 9; i++) q.box(-1.12 + i * .28, 1.13, -6.38, .06, .74, .03, '#fff', [3, .85, i * .11, 2], 0, 0, -.35); q.box(0, 1.68, -6.75, 2.9, .06, .85, '#2a2d50');
    for (const s of [-1, 1]) { q.at(s * 4.7, 0, -6.9, -s * .32); for (let i = 0; i < 3; i++) { q.box(0, .62 + i * 1.12, 0, 1.25, 1.08, .9, '#101020'); q.torus(0, .62 + i * 1.12, .46, .36, .03, '#fff', [s < 0 ? 1 : 2, .55, 0, 1], 24); q.cyl(0, .62 + i * 1.12, .45, .33, .33, .04, 20, '#24263f', undefined, Math.PI / 2); q.cyl(0, .62 + i * 1.12, .48, .12, .12, .05, 14, '#3c4070', undefined, Math.PI / 2); } q.pop(); }
    // rig
    const T = '#474d74'; q.truss([-7.5, 6.7, -6], [7.5, 6.7, -6], .42, T); q.truss([-7.5, 6.9, -1], [7.5, 6.9, -1], .42, T); for (const x of [-7.5, 7.5]) q.truss([x, 6.8, -7], [x, 6.8, 5], .42, T); q.truss([-7.5, 7, 4.4], [7.5, 7, 4.4], .42, T); const be = [];
    const head = (x, y, z, pan, tilt, o) => { q.box(x, y + .14, z, .26, .12, .2, '#20233e'); q.cyl(x, y - .06, z, .11, .15, .26, 10, '#2c3056'); be.push(Object.assign({ p: [x, y - .16, z], pan, tilt, len: 9.5, w0: .08, w1: 1.0, b: .75 }, o)); };
    for (let i = 0; i < 10; i++) { const x = -6.75 + i * 1.5, s = x / 6.75; head(x, 6.38, -6, s * .5, .50, { s, b: 1.5 }); } for (let i = 0; i < 6; i++) { const x = -6.2 + i * 2.48, s = x / 6.2; head(x, 6.58, -1, Math.PI + s * .4, .5, { s, b: .7, len: 8 }); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) head(s * 7.5, 6.45, -4 + i * 3, -s * 1.57, .62, { s: s * (.5 + i * .25), b: .9 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) be.push({ p: [s * (2 + i * .75), .64, -6.5], pan: s * .1, tilt: .32, up: 1, s: s * (i + 1) / 4, len: 8.5, w0: .05, w1: .8, b: .8, col: s < 0 ? 0 : 1 });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) be.push({ p: [s * 5.9, 6.3, -5.9], pan: -s * .55, tilt: 1.0, s: (i - 2.5) / 2.5 * .7, g: s, laser: 1, len: 17, w0: .012, w1: .03, b: 1.5, col: s < 0 ? 1 : 0 }); const beams = new K.Beams(be);
    be.forEach(b => { if (!b.laser) glow.push([b.p[0], b.p[1], b.p[2] + .05, .34, 1, 1, 1, 3, b.p[0] * .07 + .1, 0, .8, 1]); });
    // mirror ball
    const ball = new THREE.IcosahedronGeometry(.52, 3); q.at(0, 5.75, -2.6).add(ball, '#7d86b8').pop(); q.bar([0, 6.2, -2.6], [0, 7.2, -2.6], .02, '#555b80'); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 1 - 2 * (i + .5) / 12, z = Math.sqrt(1 - y * y); glow.push([Math.cos(a) * z * .52, 5.75 + y * .52, -2.6 + Math.abs(Math.sin(a) * z) * .52, .26, 1, .97, .9, 0, i * .37, 3, .8, 1]); }
    // people around the floor and on the balconies
    const pe = [], st = []; const man = (x, y, z, s) => { const k = r() < .5 ? 1 : 2, ph = r() * 6; pe.push([x, y, z, s, r.int(8), ph, k, r() < .5 ? 1 : 0]); if (r() < .5) st.push([x + (r() - .5) * .5, y + s * .92, z + .05, .30, ph, r() < .8 ? k : 3, .55, .95]); };
    for (let i = 0; i < 92; i++) { const s = i & 1 ? 1 : -1; man(s * (6.1 + Math.pow(r(), 1.3) * 2.7), 0, -5.4 + r() * 10.5, 1.55 + r() * .3); } for (let i = 0; i < 46; i++) { const s = i & 1 ? 1 : -1; man(s * (9.7 + r() * .9), 3.4, -7 + r() * 14, 1.55 + r() * .3); } mix(r, pe); mix(r, st); /* always there: the one at the desk and some who dance on the steps beside it */ pe.unshift([0, .62, -7.35, 1.74, 1, .4, 3, 0], ...[[-2.3, 2], [2.4, 6], [-3.2, 4], [3.3, 0]].map(([x, f], i) => [x, .6, -6.75 - (i >> 1) * .3, 1.62, f, i * 1.7, 1 + (i & 1), i & 1])); st.unshift([-2.12, 2.1, -6.7, .3, 1.2, 2, .55, .95], [3.42, 2.1, -7, .3, 3.1, 1, .55, .95]); const crowd = K.crowd(pe, { body: '#090914', top: '#20224a' }), sticks = K.sticks(st);
    const floor = K.floor({ kind: 0, w: 32, d: 34, z: 3, wall: [-4.8, 4.8, 1.05, 6.45, -8.6], pad: [5, 5, -.5], base: '#0c0d20', envTop: '#06060f', envHor: '#191b40', spot: '#8d92d0', pool: 1.0 });
    for (let i = 0; i < 5; i++) glow.push([-8 + i * 4, .5, -7.4, 3.2, 1, 1, 1, i & 1 ? 1 : 2, i * .2, 0, .09, 3]);
    g.add(K.solid(q.done(), { sky: '#222752', ground: '#0a0a18', key: '#39406e', w1: .55, w2: .55, gloss: .8, span: 9 }), crowd, floor, K.glow(glow), beams.mesh, sticks);
    return { group: g, floor, beams, thin: [[crowd, .35, .75, 1], [sticks, .5, 1, 1]], fog: ['#0a0a1e', .022], room: 13.5, light: { key: '#fff4ee', fill: '#c3b8f4', rim: 1.1, dir: [.35, .75, .8] }, vis: { home: [3, 1], intro: [6, 4], verse: [2, 0], pre: [4, 3], chorus: [1, 3, 5], break: [3, 0], bridge: [6], outro: [4, 6] }, gain: 1, up: -1, lobby: { y: -17 } };
  });
})();
