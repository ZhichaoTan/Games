/* Loads shapes and pictures when they are needed, each only once. */
(function () {
  'use strict';
  const H = {}, once = (k, f) => H[k] || (H[k] = f().catch(e => { delete H[k]; throw e; }));
  TT.WARD = { m: {} };
  const F = TT.Files = {
    root: '', ver: {},
    url(p) { const v = F.ver[p]; return F.root + 'assets/' + p + (v ? '?v=' + v : ''); },
    /* a file with two more tries: phones lose connections */
    async get(p) { F.ask(p); let er; for (let i = 0; i < 3; i++) { try { const r = await fetch(F.url(p)); if (!r.ok) throw new Error(r.status + ' ' + p); let b; if (r.body && r.body.getReader && F.size[p]) { const rd = r.body.getReader(), L = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; L.push(value); n += value.length; F.got[p] = Math.min(n, F.size[p]); } const u = new Uint8Array(n); let o = 0; for (const c of L) { u.set(c, o); o += c.length; } b = u.buffer; } else b = await r.arrayBuffer(); F.got[p] = F.size[p] || F.MID; return b; } catch (e) { er = e; F.got[p] = 0; await new Promise(z => setTimeout(z, 500 * (i + 1))); } } throw er; },
    /* how much of everything that was asked for is here, 0..1 */
    size: {}, got: {}, MID: 60000, ask(p) { if (F.got[p] === undefined) F.got[p] = 0; }, part() { let a = 0, b = 0; for (const p in F.got) { a += F.got[p]; b += F.size[p] || F.MID; } return b ? a / b : 0; },
    async pic(p, o) { F.ask(p); let er; for (let i = 0; i < 3; i++) { try { const t = await TT.loadTex(F.url(p), o); F.got[p] = F.size[p] || F.MID; return t; } catch (e) { er = e; await new Promise(z => setTimeout(z, 500 * (i + 1))); } } throw er; },
    base: () => once('base', () => { F.ask('detail.webp'); F.ask('leaf.webp'); const n = p => t => { F.got[p] = F.size[p] || F.MID; return t; }; return Promise.all([TT.detailTex(F.url('detail.webp')).then(n('detail.webp')), TT.leafTex(F.url('leaf.webp')).then(n('leaf.webp'))]); }),
    kit: n => once('kit ' + n, async () => TT.parseKit(await F.get(n + '.bin'))),
    shape: n => once('an ' + n, async () => TT.parseAnimal(await F.get(n + '.bin'))),
    coat: (n, c) => once('coat ' + n + c, () => F.pic(n + '-' + c + '.webp', { aniso: 4 })),
    /* the graphics chip keeps only the pictures of the last few animals and places: a page that takes more and more is stopped by an iPhone or iPad. A picture that was let go is sent again when it is needed */
    late: [], used(...t) { const L = F.late; for (const x of t) { const i = L.indexOf(x); if (i >= 0) L.splice(i, 1); L.push(x); } }, trim(n) { const L = F.late; while (L.length > (n || 18)) L.shift().dispose(); },
    async animal(kind, coat) { const gx = TT.isGx(coat), [data, tex] = await Promise.all([F.shape(kind), F.coat(kind, gx ? 'd' : coat || 'a')]); F.used(tex); return { data, tex, look: gx ? { star: 1, lid: TT.STARLID[kind], hue: TT.gxHue(coat) } : (data.H.meta.looks || {})[coat || 'a'] || {}, kind, coat: coat || 'a' }; },
    /* the clothes that only one kind of animal has. All of them end up in one wardrobe that every scene draws from */
    wear: k => F.ver['wear_' + k + '.bin'] === undefined && Object.keys(F.ver).length ? Promise.resolve() : once('wear ' + k, async () => { const q = await F.kit('wear_' + k); Object.assign(TT.WARD.m, q.m); return q; }),
    ground: n => once('gr ' + n, async () => { const [road, land] = await Promise.all(['road', 'land'].map(k => F.pic(n + '-' + k + '.webp', { repeat: true, aniso: 8 }))); return { road, land, roadN: TT.slopeTex(road), landN: TT.slopeTex(land) }; }),
    async world(n) { const [kit, common, fun, gear, tex] = await Promise.all([F.kit(n), F.kit('common'), F.kit('fun'), F.kit('gear'), F.ground(n), F.base()]); return { W: TT.WORLDS[n], kit, common, fun, gear, tex }; },
    has: k => !!H[k],
  };
})();
