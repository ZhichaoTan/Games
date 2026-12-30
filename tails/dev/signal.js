/* node tails/dev/signal.js [port]   a small signalling server for online.js, 127.0.0.1 only: it speaks what the PeerJS library in the page expects (an id over HTTP, then offers, answers and candidates over a WebSocket). As on the real server, whoever comes with the same id and the same secret takes the place over without a word (that is how a room gets a new host). Nothing to install. */
const http = require('http'), crypto = require('crypto'), port = +process.argv[2] || 9000, on = {}, wait = {}, key = {};
const id = () => crypto.randomBytes(8).toString('hex'), S = http.createServer((q, r) => { r.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/plain' }); r.end(/\/id(\?|$)/.test(q.url) ? id() : 'ok'); });
/* one text message in a frame */
const send = (s, o) => { const b = Buffer.from(JSON.stringify(o)), n = b.length, h = n < 126 ? Buffer.from([129, n]) : n < 65536 ? Buffer.from([129, 126, n >> 8, n & 255]) : null; if (h && !s.destroyed) s.write(Buffer.concat([h, b])); };
const pass = m => { const s = on[m.dst]; if (s) { send(s, m); return; } const L = wait[m.dst] = wait[m.dst] || []; L.push(m); setTimeout(() => { const i = L.indexOf(m); if (i < 0) return; L.splice(i, 1); if (on[m.src] && m.type !== 'LEAVE') send(on[m.src], { type: 'EXPIRE', src: m.dst, dst: m.src }); }, 4000); };
S.on('upgrade', (q, s) => {
  const u = new URL(q.url, 'http://x'), me = u.searchParams.get('id'), tk = u.searchParams.get('token'); s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  if (on[me] && key[me] !== tk) { send(s, { type: 'ID-TAKEN', payload: { msg: 'ID is taken' } }); s.end(); return; } if (!on[me]) send(s, { type: 'OPEN' }); on[me] = s; key[me] = tk; for (const m of (wait[me] || []).splice(0)) send(s, m);
  let buf = Buffer.alloc(0), text = []; const gone = () => { if (on[me] === s) delete on[me]; }; s.on('close', gone); s.on('error', gone);
  s.on('data', d => {
    buf = Buffer.concat([buf, d]); while (buf.length > 1) {
      let n = buf[1] & 127, at = 2; const op = buf[0] & 15, fin = buf[0] & 128; if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); at = 10; } if (buf.length < at + 4 + n) return;
      const k = buf.subarray(at, at + 4), b = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) b[i] ^= k[i & 3]; buf = buf.subarray(at + 4 + n); if (op === 8) { s.end(); return; } if (op > 2) continue; text.push(b); if (!fin) continue;
      let m = null; try { m = JSON.parse(Buffer.concat(text)); } catch (e) {} text = []; if (m && m.type !== 'HEARTBEAT' && m.dst) pass(Object.assign(m, { src: me }));
    }
  });
});
S.listen(port, '127.0.0.1', () => console.log('signalling on 127.0.0.1:' + port));
