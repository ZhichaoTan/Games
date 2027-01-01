/* The colours of the Galaxy coat on the page: the portraits, the tags, cards and the row of colours to pick from. The colours themselves are in core/77-hues.js. */
(function () {
  'use strict';
  const H = TT.Hue, UI = TT.UI, h = TT.h, T = TT.T, L = TT.HUES, root = document.documentElement, WAY = [1, 4, 0, 3, 2]; /* 流光 on the page: the colours it wanders through, from green to orange */
  TT.hueName = i => L[i].n[T.zh() ? 0 : 1];
  const hex = c => '#' + c.map(x => ('0' + Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16)).slice(-2)).join(''), of = (i, s) => i ? hex(H.turn(H.all[i], H.hx(s))) : '#' + s, rgba = (s, a) => 'rgba(' + [1, 3, 5].map(k => parseInt(s.substr(k, 2), 16)).join() + ',' + a + ')', dots = 'radial-gradient(1px 1px at 30% 68%,#fff,transparent),radial-gradient(1.2px 1.2px at 66% 30%,#fff,transparent),radial-gradient(1px 1px at 74% 66%,rgba(255,255,255,.8),transparent),';
  /* what each colour gives to the style sheet (css/star.css): m = the metal of the rim, g = the glow, a = behind a portrait, t = a tag, k = the card in the wardrobe, c = the certificate, s = the round button, n and p = a round button and a panel in a race while they are dark */
  const vars = i => {
    const f = n => '#' + L[i].f.split(' ')[n], m = L[i].m, k = Math.max(...m), pr = i === H.PRISM; let o;
    if (pr) { const q = n => WAY.map(j => of(j, n)).join(), r = n => WAY.concat(6, WAY[0]).map(j => '#' + L[j].f.split(' ')[n]).join(); o = { m: '#ffe9c4', g: 'rgba(190,150,255,.8)', a: 'radial-gradient(circle at 50% 42%,rgba(20,14,60,.05),rgba(20,14,60,.55)),conic-gradient(from 210deg at 50% 45%,' + r(3) + ')', t: 'linear-gradient(100deg,' + q('6a52d8') + ')', k: 'linear-gradient(160deg,' + q('5f49cc') + ')', c: 'radial-gradient(100% 70% at 50% 32%,rgba(255,255,255,.14),transparent 72%),linear-gradient(200deg,' + q('2c2193') + ')', s: dots + 'radial-gradient(circle at 34% 26%,rgba(255,255,255,.85),rgba(255,255,255,0) 30%),conic-gradient(from 200deg,' + r(4) + ')' }; }
    else { const c = s => of(i, s); o = { m: i ? hex(m.map(x => H.scr(x / k * .92))) : '#f3d27a', g: rgba(c('8470ff'), .78), a: `radial-gradient(circle at 50% 24%,${c('7d6cf0')},${c('3b2ba6')} 48%,${c('150f4c')})`, t: `linear-gradient(100deg,${c('2a1f8c')},${c('5b3fc4')} 55%,${c('2f63c8')})`, k: `linear-gradient(170deg,${c('2c2193')},${c('4a35b0')} 55%,${c('6f46b8')})`, c: `radial-gradient(100% 70% at 50% 32%,${c('5a47cf')},transparent 72%),linear-gradient(180deg,${c('1c1568')},${c('0e0a3a')})`, s: dots + `radial-gradient(circle at 34% 24%,${f(6)},${f(5)} 16%,${f(4)} 36%,${f(3)} 58%,${f(1)} 96%)` }; }
    { const d = pr ? s => '#' + s : s => of(i, s); o.n = `radial-gradient(circle at 42% 30%,${rgba(d('46388a'), .92)},${rgba(d('140c36'), .92)})`; o.p = `linear-gradient(180deg,${rgba(d('3a2d7a'), .86)},${rgba(d('120b32'), .88)})`; }
    return Object.keys(o).map(n => '--h' + n + ':' + o[n]).join(';');
  };
  document.head.append(h('style', L.map((q, i) => `.hu${i}{${vars(i)}}` + (i ? `.hu${i}.gxp::after{background-image:var(--stars${i},var(--stars))}` : '')).join('\n')));
  /* the portraits are there once, in the first colour (assets/stars.webp). Another one is worked out from them by the same table as the fur, when it is first needed. In 流光 the colours run across every face, from green to orange or the other way round (this is half of its turn) */
  const made = {}; let src = null;
  const read = () => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = h('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = im.naturalWidth; c.height = im.naturalHeight; g.drawImage(im, 0, 0); ok(g.getImageData(0, 0, c.width, c.height)); }; im.onerror = no; im.src = TT.Files.url('stars.webp'); });
  TT.hueFaces = i => {
    if (!i || made[i]) return; made[i] = 1; (src || (src = read())).then(d => {
      const w = d.width, n = d.height, o = new ImageData(w, n), S = d.data, D = o.data, pr = i === H.PRISM, M = pr ? Array.from({ length: 32 }, (_, k) => H.at(i, (.25 + k / 62) * H.TURN)) : [H.all[i]], x1 = 1 / 255;
      for (let y = 0, p = 0; y < n; y++) for (let x = 0; x < w; x++, p += 4) { const al = S[p + 3]; if (!al) continue; const u = pr ? Math.min(31, Math.floor(((x % n) * .55 + y * .45) / n * 32)) : 0, a = M[pr && Math.floor(x / n) & 1 ? 31 - u : u], r = S[p] * x1, g = S[p + 1] * x1, b = S[p + 2] * x1; for (let k = 0; k < 3; k++) D[p + k] = (a[k * 4] * r + a[k * 4 + 1] * g + a[k * 4 + 2] * b + a[k * 4 + 3]) * 255; D[p + 3] = al; }
      const c = h('canvas'); c.width = w; c.height = n; c.getContext('2d').putImageData(o, 0, 0); c.toBlob(b => { if (b) root.style.setProperty('--stars' + i, 'url(' + URL.createObjectURL(b) + ')'); });
    }).catch(() => { src = null; made[i] = 0; });
  };
  /* the row of colours. at = the one that is on, pick(i) = another one */
  TT.hueRow = (at, pick) => h('div.hur', { role: 'group', 'aria-label': T('gxHues') }, L.map((q, i) => h('button.hu' + i, { 'aria-pressed': String(i === at), 'aria-label': TT.hueName(i), tap: () => { if (i !== at) pick(i); } }, h('i'), h('small', TT.hueName(i)))));
})();
