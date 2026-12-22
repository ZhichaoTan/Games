/* Loads shapes and pictures when they are needed, each only once. */
(function () {
  'use strict';
  const H = {}, once = (k, f) => H[k] || (H[k] = f().catch(e => { delete H[k]; throw e; }));
  const F = TT.Files = {
    root: '', ver: {}, done: 0, want: 0,
    url(p) { const v = F.ver[p]; return F.root + 'assets/' + p + (v ? '?v=' + v : ''); },
    /* a file with two more tries: phones lose connections */
    async get(p) { F.want++; let er; for (let i = 0; i < 3; i++) { try { const r = await fetch(F.url(p)); if (!r.ok) throw new Error(r.status + ' ' + p); const b = await r.arrayBuffer(); F.done++; return b; } catch (e) { er = e; await new Promise(z => setTimeout(z, 500 * (i + 1))); } } throw er; },
    async pic(p, o) { F.want++; let er; for (let i = 0; i < 3; i++) { try { const t = await TT.loadTex(F.url(p), o); F.done++; return t; } catch (e) { er = e; await new Promise(z => setTimeout(z, 500 * (i + 1))); } } throw er; },
    base: () => once('base', () => Promise.all([TT.detailTex(F.url('detail.webp')), TT.leafTex(F.url('leaf.webp'))])),
    kit: n => once('kit ' + n, async () => TT.parseKit(await F.get(n + '.bin'))),
    shape: n => once('an ' + n, async () => TT.parseAnimal(await F.get(n + '.bin'))),
    coat: (n, c) => once('coat ' + n + c, () => F.pic(n + '-' + c + '.webp', { aniso: 4 })),
    async animal(kind, coat) { const [data, tex] = await Promise.all([F.shape(kind), F.coat(kind, coat || 'a')]); return { data, tex, look: (data.H.meta.looks || {})[coat || 'a'] || {}, kind, coat: coat || 'a' }; },
    ground: n => once('gr ' + n, async () => { const [road, land] = await Promise.all(['road', 'land'].map(k => F.pic(n + '-' + k + '.webp', { repeat: true, aniso: 8 }))); return { road, land, roadN: TT.slopeTex(road), landN: TT.slopeTex(land) }; }),
    async world(n) { const [kit, common, tex] = await Promise.all([F.kit(n), F.kit('common'), F.ground(n), F.base()]); return { W: TT.WORLDS[n], kit, common, tex }; },
    has: k => !!H[k],
  };
})();
