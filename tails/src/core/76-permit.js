/* Permits for the Galaxy coat (星河, coat 'd'). The site has no server, so whoever may wear it carries a short signed text. The author signs it with a private key that only the author has; it is never in this repository. Every phone checks it with the public key below, in a room also the permits of the others. The way of signing is ECDSA on P-256 with SHA-256, as in Node and in browsers; it is written out here because a room has to know the answer at once.
   A permit in bytes: number of the key 1, id of the player 5, number 2, day of issue 2, last day 2 (0 = for good), name in UTF-8, signature 64. As text it is base64url.
   An application is only the id, the name and the animal: ABCD2345.<name in base64url>.pig The author's page is src/star.html; dev/permit.js makes keys and permits by hand. */
(function (g) {
  'use strict';
  const TT = g.TT;
  /* ---- bytes and texts */
  const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), utf = t => new TextEncoder().encode(t), join = (...L) => { const o = new Uint8Array(L.reduce((n, b) => n + b.length, 0)); let i = 0; for (const b of L) { o.set(b, i); i += b.length; } return o; };
  /* ---- SHA-256 */
  let K0 = null, K1 = null; const table = () => { K0 = []; K1 = []; for (let p = 2; K1.length < 64; p++) { let ok = 1; for (let q = 2; q * q <= p; q++) if (p % q === 0) { ok = 0; break; } if (!ok) continue; if (K0.length < 8) K0.push(Math.sqrt(p) * 4294967296 | 0); K1.push(Math.cbrt(p) * 4294967296 | 0); } };
  const sha = m => {
    if (!K1) table(); const n = m.length, N = (n + 72) >> 6 << 6, d = new Uint8Array(N), v = new DataView(d.buffer), H = K0.slice(), w = new Int32Array(64), rr = (x, k) => x >>> k | x << 32 - k; d.set(m); d[n] = 128; v.setUint32(N - 4, n * 8);
    for (let o = 0; o < N; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = v.getInt32(o + i * 4); for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2]; w[i] = w[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ a >>> 3) + w[i - 7] + (rr(b, 17) ^ rr(b, 19) ^ b >>> 10) | 0; }
      let [a, b, c, e, f, h, j, k] = H; for (let i = 0; i < 64; i++) { const t = k + (rr(f, 6) ^ rr(f, 11) ^ rr(f, 25)) + (f & h ^ ~f & j) + K1[i] + w[i] | 0, u = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + (a & b ^ a & c ^ b & c) | 0; k = j; j = h; h = f; f = e + t | 0; e = c; c = b; b = a; a = t + u | 0; } [a, b, c, e, f, h, j, k].forEach((x, i) => { H[i] = H[i] + x | 0; });
    }
    const o = new Uint8Array(32), q = new DataView(o.buffer); H.forEach((x, i) => q.setInt32(i * 4, x)); return o;
  };
  const hmac = (k, ...m) => { const p = new Uint8Array(64); p.set(k); return sha(join(p.map(x => x ^ 92), sha(join(p.map(x => x ^ 54), ...m)))); };
  /* ---- P-256. Points as [X, Y, Z]: the point is X/Z², Y/Z³, and Z = 0 is the one at infinity. No numbers with an n behind them: a browser that is too old for them must still be able to read the rest of the game */
  let E = null; const curve = () => { if (E) return E; const B = x => BigInt('0x' + x), p = B('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff'); return E = { p, n: B('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'), b: B('5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b'), G: [B('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), B('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5'), BigInt(1)], o: BigInt(0), i: BigInt(1), ii: BigInt(2), iii: BigInt(3), iv: BigInt(4), viii: BigInt(8) }; };
  const num = b => { let s = '0x'; for (const x of b) s += (x < 16 ? '0' : '') + x.toString(16); return BigInt(s); }, raw = x => { const s = x.toString(16).padStart(64, '0'); return Uint8Array.from({ length: 32 }, (_, i) => parseInt(s.substr(i * 2, 2), 16)); }, md = (a, m) => { const r = a % m; return r < E.o ? r + m : r; };
  const inv = (a, m) => { let [r, s, t, u] = [md(a, m), m, E.i, E.o]; while (r > E.i) { const q = s / r; [r, s, t, u] = [s - q * r, r, u - q * t, t]; } return md(t, m); };
  const dbl = P => { const { p, o, ii, iii, iv, viii } = E, [x, y, z] = P; if (z === o) return P; const d = z * z % p, c = y * y % p, b = x * c % p, a = iii * (x - d) * (x + d) % p, X = md(a * a - viii * b, p); return [X, md(a * (iv * b - X) - viii * c * c, p), md(ii * y * z, p)]; };
  const add = (P, Q) => { const { p, o, ii } = E; if (P[2] === o) return Q; if (Q[2] === o) return P; const a = P[2] * P[2] % p, b = Q[2] * Q[2] % p, u = P[0] * b % p, h = md(Q[0] * a - u, p), s = P[1] * b % p * Q[2] % p, r = md(Q[1] * a % p * P[2] - s, p); if (h === o) return r === o ? dbl(P) : [E.i, E.i, o]; const h2 = h * h % p, h3 = h2 * h % p, v = u * h2 % p, X = md(r * r - h3 - ii * v, p); return [X, md(r * (v - X) - s * h3, p), h * P[2] % p * Q[2] % p]; };
  /* a times P, and with b also b times Q, both in one go */
  const mul = (a, P, b, Q) => { const A = a.toString(2), S = b === undefined ? '' : b.toString(2), n = Math.max(A.length, S.length), PQ = b === undefined ? P : add(P, Q), x = A.padStart(n, '0'), y = S.padStart(n, '0'); let R = [E.i, E.i, E.o]; for (let i = 0; i < n; i++) { R = dbl(R); if (x[i] === '1') R = add(R, y[i] === '1' ? PQ : P); else if (y[i] === '1') R = add(R, Q); } return R; };
  const flat = P => { const { p, o } = E; if (P[2] === o) return null; const z = inv(P[2], p), q = z * z % p; return [P[0] * q % p, P[1] * q % p * z % p]; };
  const check = (key, m, sig) => { try { const { p, n, b, o, G, iii } = curve(), Q = [num(key.slice(0, 32)), num(key.slice(32)), E.i], r = num(sig.slice(0, 32)), s = num(sig.slice(32)); if (key.length !== 64 || sig.length !== 64 || r <= o || r >= n || s <= o || s >= n || Q[0] >= p || Q[1] >= p || md(Q[1] * Q[1] - (Q[0] * Q[0] - iii) * Q[0] - b, p) !== o) return false; const w = inv(s, n), R = flat(mul(num(sha(m)) * w % n, G, r * w % n, Q)); return !!R && R[0] % n === r; } catch (e) { return false; } };
  /* the secret number of a signature comes from the key and the text (RFC 6979), so that no signature ever depends on a weak dice */
  const sign = (d, m) => { const { n, G, o } = curve(), x = num(d), h = sha(m), z = raw(num(h) % n); let V = new Uint8Array(32).fill(1), K = new Uint8Array(32); K = hmac(K, V, [0], d, z); V = hmac(K, V); K = hmac(K, V, [1], d, z); V = hmac(K, V); for (;;) { V = hmac(K, V); const k = num(V); if (k > o && k < n) { const r = flat(mul(k, G))[0] % n, s = r === o ? o : inv(k, n) * (num(h) + r * x) % n; if (s !== o) return join(raw(r), raw(s)); } K = hmac(K, V, [0]); V = hmac(K, V); } };

  /* ---- permits */
  const AZ = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', DAY0 = Date.UTC(2026, 0, 1), LEN = 12, W = new Map(), store = { get(k) { try { return g.localStorage.getItem(k); } catch (e) { return null; } }, put(k, v) { try { g.localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
  const idB = id => { let v = 0, n = 0; const o = []; for (const c of id) { v = v << 5 | AZ.indexOf(c); n += 5; if (n >= 8) { n -= 8; o.push(v >> n & 255); v &= (1 << n) - 1; } } return o; }, idT = b => { let v = 0, n = 0, o = ''; for (const x of b) { v = v << 8 | x; n += 8; while (n >= 5) { n -= 5; o += AZ[v >> n & 31]; v &= (1 << n) - 1; } } return o; };
  const P = TT.Permit = {
    /* the public keys, by number. A new pair (dev/permit.js new) gets a new number; what was signed with an older one stays good as long as that one is listed here */
    KEYS: { 1: 'dPnIkx0c_q2P7STqDboHW7SZknF8S6CCUs2zHFqH0KIPDMHr_Yx1sviIHNzRvKEBKbf17Ac9uKNnYm06LqTItQ' },
    /* ids of players whose permit has been taken back */
    OUT: [],
    isId: t => typeof t === 'string' && /^[A-HJ-NP-Z2-9]{8}$/.test(t), id() { let o = ''; const r = new Uint8Array(8); if (g.crypto && g.crypto.getRandomValues) g.crypto.getRandomValues(r); else for (let i = 0; i < 8; i++) r[i] = Math.random() * 256; for (const x of r) o += AZ[x & 31]; return o; },
    name: v => { let s = String(v || '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim(); s = [...s].slice(0, 10).join(''); return s; },
    /* days since the first of January 2026 by the calendar of this phone, and back to year, month, day */
    today: () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4 - DAY0) / 864e5), date: d => { const t = new Date(DAY0 + d * 864e5); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; },
    /* a permit for the player o.id: number, name, day of issue, last day */
    make(priv, o, key) { const n = utf(P.name(o.name)), b = join([key || 1], idB(o.id), [o.no >> 8 & 255, o.no & 255, o.from >> 8 & 255, o.from & 255, (o.to || 0) >> 8 & 255, (o.to || 0) & 255], n); return b64(join(b, sign(un64(priv), b))); },
    /* the permit in a text (a link, a whole message or the permit alone), or null when there is none or somebody has changed it */
    find: t => { const s = String(t || ''), m = /star=([\w-]{100,170})/.exec(s) || /(?:^|[^\w-])([\w-]{100,170})(?![\w-])/.exec(s); return m ? m[1] : ''; },
    read(t) { if (typeof t !== 'string' || !/^[\w-]{100,170}$/.test(t)) return null; if (W.has(t)) return W.get(t); let o = null; try { const b = un64(t), n = b.length - 64, key = P.KEYS[b[0]]; if (n >= LEN && key && check(un64(key), b.slice(0, n), b.slice(n))) o = { id: idT(b.slice(1, 6)), no: b[6] << 8 | b[7], from: b[8] << 8 | b[9], to: b[10] << 8 | b[11], name: P.name(new TextDecoder().decode(b.slice(LEN, n))), text: t }; } catch (e) {} if (W.size > 80) W.clear(); W.set(t, o); return o; },
    /* does it count today */
    late: o => !!o.to && P.today() > o.to, good: t => { const o = P.read(t); return o && !P.late(o) && !P.OUT.includes(o.id) ? o : null; },
    /* ---- applying */
    ask: (id, name, kind) => id + '.' + b64(utf(P.name(name))) + (kind ? '.' + kind : ''), asked: t => { const m = /(?:#a=|^|[^\w-])([A-HJ-NP-Z2-9]{8})\.([\w-]{0,60})(?:\.([a-z]{2,10}))?/.exec(String(t || '')); if (!m) return null; const o = { id: m[1], name: '', kind: TT.STARS && TT.STARS[m[3]] ? m[3] : '' }; try { o.name = P.name(new TextDecoder().decode(un64(m[2]))); } catch (e) {} return o; },
    /* ---- the author. The private key lies in the storage of the browser in which the author's link has been opened once; the list of permits given lies there too */
    pub: priv => { curve(); const q = flat(mul(num(un64(priv)), E.G)); return b64(join(raw(q[0]), raw(q[1]))); }, keyOf(priv) { if (typeof priv !== 'string' || !/^[\w-]{43}$/.test(priv)) return 0; const c = 'k' + priv; if (W.has(c)) return W.get(c); let k = 0; try { const u = P.pub(priv); for (const i in P.KEYS) if (P.KEYS[i] === u) k = +i; } catch (e) {} W.set(c, k); return k; },
    owner() { const k = store.get('mh_tl_owner'); return k && P.keyOf(k) ? k : ''; }, own(priv) { return P.keyOf(priv) ? store.put('mh_tl_owner', priv) : false; },
    list() { try { const L = JSON.parse(store.get('mh_tl_permits')); return Array.isArray(L) ? L.filter(q => q && P.isId(q.id) && q.no > 0) : []; } catch (e) { return []; } },
    /* the number for a player: whoever has one keeps it, anybody else gets the lowest that is free. The author's own is number 1 */
    next(id) { const L = P.list(), was = L.find(q => q.id === id); if (was && was.no > 1) return was.no; let n = 2; while (L.some(q => q.no === n)) n++; return n; },
    /* a permit from the author's hand. days: 0 = for good; no: a number that the author has picked (2 to 9999) */
    give(o) { const k = P.owner(); if (!k || !P.isId(o.id)) return ''; const L = P.list(), was = L.find(q => q.id === o.id), d = P.today(), q = { id: o.id, no: o.me ? 1 : Number.isInteger(o.no) && o.no > 1 && o.no < 1e4 ? o.no : P.next(o.id), name: P.name(o.name), from: d, to: o.days ? d + o.days : 0 }; if (!o.me) { if (was) Object.assign(was, q); else L.push(q); store.put('mh_tl_permits', JSON.stringify(L)); } return P.make(k, q, P.keyOf(k)); },
    sha, sign, check, b64, un64,
  };
})(typeof window !== 'undefined' ? window : globalThis);
