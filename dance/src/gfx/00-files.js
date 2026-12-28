/* Files in assets/ : fetched once, with their fingerprint in the address, with progress for the loading bar. build.py fills DN.Files.ver and .size; the dev pages work without them. */
(function () {
  'use strict';
  const got = {}, sum = { all: 0, now: 0 };
  const F = DN.Files = { base: 'assets/', ver: {}, size: {}, url(n) { return F.base + n + (F.ver[n] ? '?v=' + F.ver[n] : ''); },
    /* DN.Files.bin('x.bin') -> Promise<ArrayBuffer>. A failed download can be asked for again. The buffer is shared: do not change or hand it to decodeAudioData without slice() */
    bin(n, keep = true) { if (got[n]) return got[n]; const p = (async () => { const r = await fetch(F.url(n)); if (!r.ok) throw new Error(n + ' ' + r.status); const all = F.size[n] || +r.headers.get('content-length') || 0; sum.all += all; let now = 0; if (!r.body || !r.body.getReader) { const b = await r.arrayBuffer(); sum.now += all; return b; }
      const rd = r.body.getReader(), parts = []; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); now += value.length; sum.now += value.length; } sum.now += all - now; const b = new Uint8Array(now); let o = 0; for (const q of parts) { b.set(q, o); o += q.length; } return b.buffer; })();
      if (keep) { got[n] = p; p.catch(() => delete got[n]); } return p; },
    json(n) { return F.bin(n).then(b => JSON.parse(new TextDecoder().decode(b))); },
    image(n) { return F.bin(n).then(b => createImageBitmap(new Blob([b]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = F.url(n); }))); },
    drop(n) { delete got[n]; }, part() { return sum.all ? sum.now / sum.all : 0; } };
})();
