/* Songs from the player's own device. The file is read, listened to (core/15-beat.js in a worker) and kept in this browser (IndexedDB); nothing is sent anywhere.
   DN.Own = { ready: Promise (the kept songs are read), list() -> songs like those in DN.SONGS with own: true, get(id), open({ id }?) -> Promise<song | null> (the panel: add, check, remove, choose; with an id it opens the check of that song), remove(id), max }, event 'own' after every change.
   Not in DN.SONGS, so rooms and the tour never see them; DN.song(id) and DN.Audio.load / start / preview(id) find them: their file is called 'own:<id>', and DN.Files.bin answers that name with a wav made on the spot: the chosen part, on a steady tempo, beat 0 where the songs of the game have it (marker click at .1 s, .5 s before beat 0). */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, T = DN.T, F = DN.Files, B = DN.Beat, SR = 44100, MAX = 10, MAXMB = 60, LONG = 8 * 60, wait = ms => new Promise(ok => setTimeout(ok, ms)), clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  DN.words({
    zh: { ow_t: '自己的歌', ow_style: '自己的歌', ow_priv: '歌只留在这台设备上，不会上传。', ow_add: '加一首', ow_none: '选一个音乐文件，就能配着它跳舞。', ow_kinds: 'mp3、m4a、wav、flac、ogg', ow_room: '{0} / {1} 首，共 {2} MB', ow_read: '正在打开', ow_find: '正在找节拍', ow_stop: '算了', ow_q: '听一听：响声落在拍子上吗？', ow_slow: '慢一半', ow_fast: '快一倍', ow_tempo: '速度', ow_first: '第一拍', ow_fine: '微调', ow_ms: '{0} 毫秒', ow_early: '早 10 毫秒', ow_late: '晚 10 毫秒', ow_prev: '往前一拍', ow_next: '往后一拍', ow_half: '错半拍', ow_whole: '跳整首', ow_wholeS: '不开就只跳最热闹的 {0}', ow_whole5: '最长 5 分钟', ow_name: '歌名', ow_use: '就这样', ow_play: '播放', ow_pause: '暂停', ow_go: '跳到{0}', ow_del: '删除', ow_delQ: '删掉《{0}》？', ow_tune: '检查节拍', ow_bad: '这个文件打不开，换一个试试', ow_long: '这首太长，请选八分钟以内的', ow_short: '这首太短，至少要二十秒', ow_big: '文件太大，请选 {0} MB 以内的', ow_nobeat: '没找到稳定的节拍，换一首鼓点清楚的吧', ow_weak: '这首歌的节拍不太清楚，音符可能对不准', ow_drift: '这首歌忽快忽慢，音符可能对不准', ow_full: '放满了，先删掉一首', ow_visit: '这个浏览器存不下，这次打开期间可以用', ow_gone: '找不到这首歌的文件了，请重新加一次',
      ow_k: { intro: '前奏', verse: '主歌', pre: '过渡', chorus: '高潮', break: '间奏', bridge: '间奏', outro: '尾声' } },
    en: { ow_t: 'Your songs', ow_style: 'Your own song', ow_priv: 'Songs stay on this device. Nothing is uploaded.', ow_add: 'Add a song', ow_none: 'Pick a music file and dance to it.', ow_kinds: 'mp3, m4a, wav, flac, ogg', ow_room: '{0} of {1} songs, {2} MB', ow_read: 'Opening the file', ow_find: 'Finding the beat', ow_stop: 'Stop', ow_q: 'Listen: do the clicks land on the beat?', ow_slow: 'Half', ow_fast: 'Double', ow_tempo: 'Tempo', ow_first: 'Beat 1', ow_fine: 'Shift', ow_ms: '{0} ms', ow_early: '10 ms earlier', ow_late: '10 ms later', ow_prev: 'One beat back', ow_next: 'One beat on', ow_half: 'Half beat', ow_whole: 'Whole song', ow_wholeS: 'Off: the best {0}', ow_whole5: 'Up to 5 minutes', ow_name: 'Song name', ow_use: 'Looks good', ow_play: 'Play', ow_pause: 'Pause', ow_go: 'Go to the {0}', ow_del: 'Remove', ow_delQ: 'Remove “{0}”?', ow_tune: 'Check the beat', ow_bad: 'This file does not open. Try another one', ow_long: 'Too long. Pick a song under 8 minutes', ow_short: 'Too short. It needs at least 20 seconds', ow_big: 'Too big. Pick a file under {0} MB', ow_nobeat: 'No steady beat found. Try a song with clear drums', ow_weak: 'The beat of this song is hard to hear, notes may not fit', ow_drift: 'This song\'s tempo changes, notes may not fit', ow_full: 'No room left. Remove a song first', ow_visit: 'This browser will not keep the song. It works until you close the page', ow_gone: 'The file of this song is gone. Please add it again',
      ow_k: { intro: 'intro', verse: 'verse', pre: 'build-up', chorus: 'chorus', break: 'break', bridge: 'break', outro: 'ending' } }
  });

  /* ---- the shelf: 'meta' = { id, song, opt, size, dur, added }, 'file' = the bytes as they were. Without IndexedDB (or when it refuses) both stay in memory for this visit */
  let db = null; const all = new Map(), bytes = new Map(), names = ['meta', 'file'];
  const ask = (r, ms) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); if (ms) setTimeout(() => no(new Error('slow')), ms); });
  const openDb = async () => { try { const r = indexedDB.open('dn-own', 1); r.onupgradeneeded = () => { for (const n of names) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); }; db = await ask(r, 4000); db.onversionchange = () => { db.close(); db = null; }; db.onclose = () => { db = null; }; } catch (e) { db = null; } };
  const tx = (mode, f) => new Promise((ok, no) => { const t = db.transaction(names, mode); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => no(t.error || new Error('refused')); f(t.objectStore('meta'), t.objectStore('file')); });
  const put = async (m, ab) => { if (!db) { if (ab) bytes.set(m.id, ab); return false; } try { await tx('readwrite', (a, b) => { a.put(m, m.id); if (ab) b.put(ab, m.id); }); return true; } catch (e) { if (ab) bytes.set(m.id, ab); return false; } };
  const fileOf = async id => { if (bytes.has(id)) return bytes.get(id).slice(0); if (!db) return null; try { const v = await ask(db.transaction('file').objectStore('file').get(id)); return v && v.arrayBuffer ? await v.arrayBuffer() : v || null; } catch (e) { return null; } };
  const used = () => { let s = 0; for (const m of all.values()) s += m.size; return s / 1048576; };

  /* ---- sound: always 44.1 kHz, whatever the sound card runs at */
  const decode = ab => new Promise((ok, no) => { const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!C) return no(new Error('no sound')); const p = new C(2, 1, SR).decodeAudioData(ab, ok, e => no(e || new Error('decode'))); if (p && p.then) p.then(ok, no); });
  /* mono at half the rate for the analysis; a short low-pass before every second sample goes away */
  async function mono(buf) {
    const n = buf.length >> 1, o = new Float32Array(n), a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a, w = [.5, .3132, 0, -.0895, 0, .0364, 0, -.0133, 0, .0032]; const L = buf.length, g = i => i >= 0 && i < L ? (a[i] + b[i]) * .5 : 0;
    for (let s = 0; s < n; s += 262144) { const z = Math.min(n, s + 262144); for (let i = s; i < z; i++) { const c = 2 * i; o[i] = w[0] * g(c) + w[1] * (g(c - 1) + g(c + 1)) + w[3] * (g(c - 3) + g(c + 3)) + w[5] * (g(c - 5) + g(c + 5)) + w[7] * (g(c - 7) + g(c + 7)) + w[9] * (g(c - 9) + g(c + 9)); } await wait(0); } return o;
  }
  /* the analysis in a worker made from the text of core/15-beat.js; where that is not allowed, in small bites on the page */
  function analyse(x, say, job) {
    const here = async () => { const it = B.steps(x); let r = it.next(), t = performance.now(); while (!r.done) { if (job.off) throw new Error('off'); say(r.value); if (performance.now() - t > 14) { await wait(0); t = performance.now(); } r = it.next(); } return r.value; };
    return new Promise((ok, no) => {
      let w, url = ''; const end = () => { if (w) w.terminate(); w = null; if (url) URL.revokeObjectURL(url); url = ''; };
      try { url = URL.createObjectURL(new Blob(['const B=(' + B.make + ')();onmessage=e=>{try{const a=B.analyse(e.data,p=>postMessage({p}));postMessage({a})}catch(x){postMessage({e:String(x)})}}'], { type: 'text/javascript' })); w = new Worker(url); } catch (e) { end(); return here().then(ok, no); }
      job.kill = () => { end(); no(new Error('off')); }; w.onmessage = e => { const d = e.data; if (d.p !== undefined) return say(d.p); end(); if (d.a) ok(d.a); else no(new Error(d.e)); }; w.onerror = e => { if (e.preventDefault) e.preventDefault(); end(); here().then(ok, no); }; w.postMessage(x);
    });
  }
  /* the part that is played, as a wav: song time runs evenly on 60 / bpm, the file may breathe (cut.warp) */
  async function wav(id) {
    const m = all.get(id), s = m && m.song, ab = s && await fileOf(id); if (!ab) throw new Error('own song is gone'); const buf = await decode(ab), c = s.cut, spb = 60 / s.bpm, LEAD = .6, n = Math.ceil((LEAD + s.len + .05) * SR), ch = Math.min(2, buf.numberOfChannels), D = []; for (let k = 0; k < ch; k++) D.push(buf.getChannelData(k)); const L = buf.length;
    const out = new ArrayBuffer(44 + n * ch * 2), v = new DataView(out), P = new Int16Array(out, 44), str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }; str(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, SR, true); v.setUint32(28, SR * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * ch * 2, true);
    /* as loud as the songs of the game */
    const a = Math.max(0, Math.floor(B.src(c, 0) * SR)), z = Math.min(L, Math.ceil(B.src(c, c.beats) * SR)); let e = 0, pk = 1e-4, q = 0; for (const d of D) for (let i = a; i < z; i += 3) { const x = Math.abs(d[i]); e += x * x; if (x > pk) pk = x; q++; } const G = DN.clamp(Math.min(.3 / Math.sqrt(e / (q || 1) + 1e-9), .96 / pk), .25, 4) * 32767;
    const even = !c.warp && Math.abs(c.spb * c.beats - spb * c.beats) < .0005, shift = Math.round(c.t0 * SR), len = c.beats * spb, f0 = c.natural ? s.len - .5 : len - 2 * spb, f1 = c.natural ? s.len : len + 1.6, fade = t => (t < -.004 ? DN.smooth((t + .08) / .076) : 1) * (t > f0 ? Math.cos(DN.clamp((t - f0) / (f1 - f0), 0, 1) * Math.PI / 2) ** 1.5 : 1), first = Math.floor((LEAD - .08) * SR);
    for (let s0 = first; s0 < n; s0 += 4096) {
      const s1 = Math.min(n, s0 + 4096), t0 = s0 / SR - LEAD, t1 = s1 / SR - LEAD, p0 = even ? s0 - Math.round(LEAD * SR) + shift : B.src(c, t0 / spb) * SR, st = even ? 1 : (B.src(c, t1 / spb) * SR - p0) / (s1 - s0), edge = t0 < 0 || t1 > f0;
      for (let k = 0; k < ch; k++) { const d = D[k]; for (let i = s0; i < s1; i++) { const p = p0 + (i - s0) * st; let x; if (even) x = p >= 0 && p < L ? d[p] : 0; else { const j = Math.floor(p), f = p - j; if (j < 1 || j > L - 3) x = 0; else { const y0 = d[j - 1], y1 = d[j], y2 = d[j + 1], y3 = d[j + 2]; x = y1 + .5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0))); } } P[i * ch + k] = DN.clamp(x * G * (edge ? fade(i / SR - LEAD) : 1), -32767, 32767); } }
      if (s0 % 262144 < 4096) await wait(0);
    }
    const mk = Math.round(.1 * SR); for (let i = -80; i <= 80; i++) { const t = (mk + i) / SR - .1, x = .5 * Math.cos(6.28318530718 * 3000 * t) * Math.exp(-((t / .00035) ** 2)); for (let k = 0; k < ch; k++) P[(mk + i) * ch + k] = x * 32767; } return out;
  }

  /* ---- a song like the others */
  const COL = [['#ff3d8b', '#25e0ff'], ['#25e0ff', '#ffe14a'], ['#ffe14a', '#ff3d8b'], ['#8a6bff', '#ff6fb5'], ['#58e08a', '#25e0ff'], ['#ff5a3d', '#ffc94a'], ['#ff3b6b', '#8a6bff'], ['#7fe7ff', '#ff3d8b'], ['#ff9a3d', '#8a6bff'], ['#58e08a', '#ffe14a']], hash = ab => { const u = new Uint8Array(ab), st = Math.max(1, Math.floor(u.length / 200000)); let a = 2166136261 ^ u.length, b = 5381; for (let i = 0; i < u.length; i += st) { a = Math.imul(a ^ u[i], 16777619); b = Math.imul(b, 33) + u[i] | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  /* 'Artist - Title (Official Video).mp3' -> Title, Artist */
  const title = f => { let s = String(f || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[<>&"\\]/g, ' ').replace(/_+/g, ' ').replace(/[([【（][^)\]】）]*(official|video|audio|lyric|remaster|mv|hq|kbps|320|无损|伴奏版?|高清)[^)\]】）]*[)\]】）]/gi, ' ').replace(/^\s*\d{1,3}\s*[.\-_ ]\s*(?=\D)/, '').replace(/\s+/g, ' ').trim(), a = ''; const m = /^(.+?) [-–—] (.+)$/.exec(s); if (m) { a = m[1]; s = m[2]; } return [s.slice(0, 40).trim() || '♪', a.slice(0, 40).trim()]; };
  const make = (id, nm, by, p) => { const n = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7), sc = (DN.SCENES || []).map(s => s.id); const S = sc.length ? sc : ['club']; return { id, own: true, name: { zh: nm, en: nm }, style: { zh: by || DN.WORDS.zh.ow_style, en: by || DN.WORDS.en.ow_style }, bpm: p.bpm, beats: p.beats, len: p.len, swing: 0, root: p.root, file: 'own:' + id, scene: S[n % S.length], col: COL[(n >>> 8) % COL.length], lv: p.lv, secs: p.secs, grid: p.grid, cut: p.cut }; };

  const Own = DN.Own = { max: MAX, list: () => [...all.values()].sort((a, b) => b.added - a.added).map(m => m.song), get: id => { const m = all.get(id); return m ? m.song : null; },
    async remove(id) { all.delete(id); bytes.delete(id); if (db) try { await tx('readwrite', (a, b) => { a.delete(id); b.delete(id); }); } catch (e) { /* it will be tried again when the shelf is full */ } DN.emit('own', id); }, open, _: { wav, decode, title, all, analyse, mono, get db() { return db; } } };
  Own.ready = (async () => { await openDb(); if (db) try { for (const m of await ask(db.transaction('meta').objectStore('meta').getAll())) if (m && m.id && m.song && m.song.grid) all.set(m.id, m); } catch (e) { /* begins empty */ } if (all.size) DN.emit('own'); })();
  /* the two places where the rest of the game looks for a song */
  const song0 = DN.song, bin0 = F.bin; DN.song = id => (song0 ? song0(id) : null) || Own.get(id) || undefined; F.bin = (n, keep) => typeof n === 'string' && n.startsWith('own:') ? wav(n.slice(4)) : bin0(n, keep);

  /* ---- the panel */
  let live = null;
  function open(o) {
    if (live) return live.p; const L = live = { job: null }; L.p = new Promise(ok => { L.ok = ok; }); const host = h('div.ow'), foot = h('div.ow-f'); let res = null;
    L.lobby = safe(() => DN.Audio.now().kind === 'lobby'); if (DN.Audio) { safe(() => DN.Audio.unlock()); safe(() => DN.Audio.previewStop()); }
    const el = UI.sheet({ title: T('ow_t'), cls: 'own', body: host, foot, onshut: () => { live = null; stopJob(); stopEar(); if (L.lobby) safe(() => DN.Audio.menu(true)); L.ok(res); } }), head = UI.$('h2', el);
    const inp = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus', hidden: true, 'aria-label': T('ow_add'), on: { change: () => { const f = inp.files && inp.files[0]; inp.value = ''; if (f) add(f); } } }); el.append(inp);
    const sheet = UI.$('.sheet', el); for (const n of ['dragover', 'drop']) sheet.addEventListener(n, e => { e.preventDefault(); const f = n === 'drop' && e.dataTransfer && e.dataTransfer.files[0]; if (f && !L.job && !L.ear) add(f); });
    const done = s => { res = s; UI.shut(el); }, show = (t, cls, body, ...f) => { head.textContent = t; host.className = 'ow ' + cls; host.replaceChildren(...body.filter(Boolean)); foot.replaceChildren(...f.filter(Boolean)); const s = UI.$('.sbody', el); if (s) s.scrollTop = 0; };
    const stopJob = () => { const j = L.job; L.job = null; if (j) { j.off = true; if (j.kill) j.kill(); } }, stopEar = () => { if (L.ear) { L.ear.end(); L.ear = null; } };
    const say = t => { DN.snd('wrong'); UI.note(t, 3600); };

    /* what is on the shelf */
    const shelf = () => {
      stopEar(); const S = Own.list(), row = s => h('div.ow-r', h('button.ow-s', { snd: 'pick', tap: () => done(s), style: { '--c1': s.col[0], '--c2': s.col[1] } }, h('span.ow-d', { html: DN.Pics && DN.Pics.disc ? DN.Pics.disc(s) : '' }), h('span.ow-n', h('b', DN.name(s.name)), h('small', T('bpm', s.bpm) + ' · ' + clock(s.len)))), UI.ib('drum', T('ow_tune') + ' ' + DN.name(s.name), () => again(s.id)), UI.ib('x', T('ow_del') + ' ' + DN.name(s.name), async () => { if (await UI.ask(T('ow_delQ', DN.name(s.name)), '', T('ow_del'))) { await Own.remove(s.id); shelf(); } }, { cls: 'ow-x' }));
      const b = UI.btn('plus', T('ow_add'), () => { if (S.length >= MAX || used() > MAXMB - .5) return say(T('ow_full')); inp.click(); }, { cls: 'hot' }); b.dataset.first = 1;
      show(T('ow_t'), 'ow-list', [S.length ? h('div.ow-l', S.map(row)) : h('div.ow-0', h('span.ow-rec', { html: DN.Pics && DN.Pics.disc ? DN.Pics.disc({ col: ['#ff3d8b', '#25e0ff'] }) : '' }), h('p', T('ow_none')), h('small', T('ow_kinds'))), h('p.ow-p', h('i', { html: UI.icon.lock }), h('span', T('ow_priv'))), S.length ? h('p.ow-m.n', T('ow_room', S.length, MAX, used().toFixed(used() < 10 ? 1 : 0))) : null], b);
    };
    /* a bar while the file is read and heard */
    const busy = nm => { const i = h('i'), t = h('p', T('ow_read')), bar = h('div.ow-bar', { role: 'progressbar', 'aria-label': T('ow_find'), 'aria-valuemin': '0', 'aria-valuemax': '100' }, i); show(nm, 'ow-busy', [h('div.ow-eq', { 'aria-hidden': 'true' }, Array.from({ length: 9 }, (_, k) => h('i', { style: { '--i': k } }))), t, bar], UI.btn(null, T('ow_stop'), () => { stopJob(); shelf(); }, { snd: 'back' })); return (p, txt) => { i.style.transform = 'scaleX(' + p.toFixed(3) + ')'; bar.setAttribute('aria-valuenow', Math.round(p * 100)); if (txt) t.textContent = txt; }; };
    async function add(f) {
      if (f.size > MAXMB * 1048576) return say(T('ow_big', MAXMB)); if (used() + f.size / 1048576 > MAXMB || all.size >= MAX) return say(T('ow_full')); const [nm, by] = title(f.name); let ab; const job = L.job = {}, part = busy(nm);
      try { ab = f.arrayBuffer ? await f.arrayBuffer() : await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsArrayBuffer(f); }); } catch (e) { if (job.off) return; shelf(); return say(T('ow_bad')); }
      if (!job.off) hear({ id: 'own-' + hash(ab), nm, by, size: ab.byteLength, ab, opt: {}, fresh: true }, job, part);
    }
    async function again(id) { const m = all.get(id); if (!m) return shelf(); const nm = DN.name(m.song.name), job = L.job = {}, part = busy(nm), ab = await fileOf(id); if (job.off) return; if (!ab) { shelf(); return say(T('ow_gone')); } hear({ id, nm, by: m.by, size: m.size, ab: null, src: ab, opt: Object.assign({}, m.opt), added: m.added }, job, part); }
    async function hear(q, job, part) {
      let why = 'ow_bad'; try {
        part(.05); if (q.fresh && all.has(q.id)) { const m = all.get(q.id); q.opt = Object.assign({}, m.opt); q.added = m.added; q.nm = DN.name(m.song.name); q.by = m.by; }
        const buf = await decode(q.src || q.ab.slice(0)); q.src = null; if (job.off) return; if (buf.duration > LONG) { why = 'ow_long'; throw 0; } if (buf.duration < 20) { why = 'ow_short'; throw 0; }
        part(.25, T('ow_find')); const x = await mono(buf); if (job.off) return; const an = await analyse(x, p => part(.3 + .68 * p), job); if (job.off) return; const p = B.plan(an, q.opt); if (!p) { why = 'ow_nobeat'; throw 0; } part(1); await wait(120); if (job.off) return; L.job = null; check(q, buf, an, p);
      } catch (e) { if (job.off) return; if (e) console.warn(e); L.job = null; shelf(); say(T(why)); }
    }
    /* does it sit? the song with a click on every beat, and what to do when it does not */
    function check(q, buf, an, p) {
      const O = q.opt, ear = L.ear = new Ear(buf, an, p), nm = h('input.fld.ow-nm', { type: 'text', value: q.nm, maxlength: '40', 'aria-label': T('ow_name'), autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done', on: { keydown: e => { if (e.key === 'Enter') nm.blur(); }, input: () => { q.nm = nm.value.replace(/[<>&"\\]/g, ''); } } });
      const bpm = h('b.n'), ms = h('b'), lamps = [1, 2, 3, 4].map(i => h('i', { style: { '--c': UI.ACOL[[0, 1, 2, 3][i - 1]] } }, h('span.n', String(i)))), secs = h('div.ow-secs', { role: 'group' }), warn = h('p.ow-w', { role: 'status' }), ques = h('p.ow-q', T('ow_q')), cv = h('canvas.ow-cv', { 'aria-hidden': 'true' }), tm = h('span.ow-tm.n');
      const ch = (o, keep) => { const n = Object.assign({}, O, o), v = B.plan(an, n); if (!v) return DN.snd('wrong'); Object.assign(O, n); p = v; ear.set(v, keep); draw(); };
      const row = (t, ...k) => h('div.ow-row', { role: 'group', 'aria-label': t }, h('span.lab', t), ...k), sm = (t, l, f) => h('button.ow-b', { tap: f, 'aria-label': l || t }, t), arr = (ic, l, f) => h('button.ow-b.ow-i', { tap: f, 'aria-label': l, title: l, html: UI.icon[ic] });
      const slow = sm(T('ow_slow'), '', () => ch({ mul: (O.mul || 1) / 2, beat: 0, half: 0 })), fast = sm(T('ow_fast'), '', () => ch({ mul: (O.mul || 1) * 2, beat: 0, half: 0 })), half = h('button.ow-b', { 'aria-pressed': 'false', tap: () => ch({ half: O.half ? 0 : 1 }) }, T('ow_half'));
      const beat = d => { let b = (O.beat || 0) + d; if (b > 2) b -= 4; if (b < -1) b += 4; ch({ beat: b }); }, fine = d => ch({ ms: DN.clamp((O.ms || 0) + d, -200, 200) }, 1), wh = UI.sw(!!O.whole, v => ch({ whole: v ? 1 : 0 }), T('ow_whole')), ws = h('small');
      const play = UI.btn('pause', null, () => { if (ear.on) ear.stop(); else ear.play(); }, { label: T('ow_pause'), cls: 'ow-pl', snd: '' }); ear.onplay = v => { play.innerHTML = UI.icon[v ? 'pause' : 'play']; play.setAttribute('aria-label', T(v ? 'ow_pause' : 'ow_play')); };
      const draw = () => {
        const m = O.mul || 1, b0 = an.bpm * m; bpm.textContent = String(p.bpm); slow.disabled = m <= .5 || b0 / 2 < 55; fast.disabled = m >= 2 || b0 * 2 > 200; half.setAttribute('aria-pressed', String(!!O.half)); ms.textContent = T('ow_ms', (O.ms > 0 ? '+' : O.ms < 0 ? '−' : '') + Math.abs(O.ms || 0)); ws.textContent = O.whole ? T('ow_whole5') : T('ow_wholeS', clock(p.len)); warn.textContent = p.warn.length ? T('ow_' + (p.warn.includes('drift') ? 'drift' : 'weak')) : ''; warn.hidden = !p.warn.length; ques.hidden = !warn.hidden;
        secs.replaceChildren(...p.secs.map(s => h('button', { snd: '', 'aria-label': T('ow_go', T('ow_k')[s.kind]), 'data-k': s.kind, style: { 'flex-grow': String(s.n), '--e': String(Math.round(30 + 70 * s.e)) + '%' }, tap: () => ear.play(s.at) }, h('span', T('ow_k')[s.kind]))), h('i.ow-ph')); ear.ph = secs.lastChild; requestAnimationFrame(() => { for (const x of secs.querySelectorAll('span')) if (x.scrollWidth > x.parentNode.clientWidth) x.style.visibility = 'hidden'; });
      };
      const ok = UI.btn('check', T('ow_use'), async () => {
        ok.disabled = true; const name = q.nm.replace(/\s+/g, ' ').trim().slice(0, 40) || '♪', song = make(q.id, name, q.by, p); if (p.warn.length) song.warn = p.warn; const m = { id: q.id, song, by: q.by || '', opt: O, size: q.size, dur: an.dur, added: q.added || Date.now() }; stopEar(); all.set(q.id, m); const kept = await put(m, q.ab); DN.emit('own', q.id); if (!kept) UI.note(T('ow_visit'), 4200); done(song);
      }, { cls: 'hot', snd: 'buy' });
      show(T('ow_tune'), 'ow-check', [h('div.ow-a', nm, ques, warn, h('div.ow-v', cv, tm), secs), h('div.ow-c', row(T('ow_tempo'), slow, h('span.ow-val', bpm), fast), row(T('ow_first'), arr('back', T('ow_prev'), () => beat(-1)), h('span.ow-lamps', { 'aria-hidden': 'true' }, lamps), arr('fwd', T('ow_next'), () => beat(1))), row(T('ow_fine'), arr('minus', T('ow_early'), () => fine(-10)), h('span.ow-val.ow-ms', ms), arr('plus', T('ow_late'), () => fine(10))), h('div.ow-row.ow-two', half, p.long ? h('label.ow-wh', h('span', h('b', T('ow_whole')), ws), wh) : null))], play, ok);
      ear.view(cv, lamps, tm); draw(); const c = p.secs.find(s => s.kind === 'chorus') || p.secs[0]; ear.play(Math.max(0, c.at - 4));
    }
    if (o && o.id && all.has(o.id)) again(o.id); else Own.ready.then(() => { if (live === L && !L.job && !L.ear) shelf(); }); if (!host.firstChild) shelf(); return L.p;
  }
  const safe = f => { try { return f(); } catch (e) { return undefined; } };

  /* ---- the song and the clicks on one sound card clock, so that what is heard is exactly what was found */
  class Ear {
    constructor(buf, an, p) { this.buf = buf; this.an = an; this.p = p; this.on = false; this.at = 0; this.cl = []; this.gone = false; this.kick = -9; let m = 0, l = 0; for (const v of an.en) m = Math.max(m, v); for (const v of an.low) l = Math.max(l, v); this.me = m || 1; this.ml = l || 1; }
    get ctx() { return DN.Audio && DN.Audio.ctx; }
    src(b) { return B.src(this.p.cut, b); }
    /* the beat of a second in the file: the way back from src(), by a few steps of the even tempo */
    beatAt(t) { const c = this.p.cut; let b = (t - c.t0) / c.spb; for (let i = 0; i < 4; i++) b += (t - this.src(b)) / c.spb; return b; }
    now() { if (!this.on) return this.at; const x = this.ctx, l = DN.clamp(DN.Audio.latency || 0, 0, .3); return Math.max(this.t0, this.t0 + x.currentTime - this.c0 - l); }
    async play(beat) {
      await safe(() => DN.Audio.unlock()); const x = this.ctx; if (this.gone || !x || x.state !== 'running') { if (this.onplay) this.onplay(false); return; }
      if (DN.Audio.menu) safe(() => DN.Audio.menu(false)); this.hush(); const p = this.p, end = this.src(p.beats); let t = beat === undefined ? this.at : this.src(beat); if (!(t < end - .3)) t = this.src(0); t = Math.max(0, t);
      const s = x.createBufferSource(), g = x.createGain(), w = x.currentTime + .06; s.buffer = this.buf; g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(.62 * DN.Audio.vol('music'), w + .03); s.connect(g); g.connect(x.destination); s.start(w, t); this.s = s; this.g = g; this.c0 = w; this.t0 = t; this.on = true; this.next = Math.ceil(this.beatAt(t) - .02); clearInterval(this.iv); this.iv = setInterval(() => this.feed(), 50); this.feed(); if (this.onplay) this.onplay(true);
    }
    feed() { const x = this.ctx; if (!this.on || !x) return; const t = this.t0 + x.currentTime - this.c0; if (t > this.src(this.p.beats) + .4) { this.at = this.src(0); this.play(0); return; } for (;;) { const b = this.next, w = this.c0 + this.src(b) - this.t0; if (w > x.currentTime + .22 || b >= this.p.beats) break; this.next++; if (b >= 0 && w > x.currentTime - .005) this.click(w, b % 4 === 0); } this.cl = this.cl.filter(c => c.w > x.currentTime - .1); }
    click(w, one) { const x = this.ctx, o = x.createOscillator(), g = x.createGain(), v = Math.max(.25, DN.Audio.vol('music')) * (one ? .62 : .4); w = Math.max(w, x.currentTime); o.type = 'triangle'; o.frequency.value = one ? 2100 : 1400; g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(v, w + .001); g.gain.exponentialRampToValueAtTime(.001, w + .05); o.connect(g); g.connect(x.destination); o.start(w); o.stop(w + .06); this.cl.push({ w, o }); }
    /* new numbers: the clicks that were already waiting are taken back; keep = only a small move, the song goes on */
    set(p, keep) { const x = this.ctx, was = this.now(); this.p = p; if (!this.on || !x) { if (!keep) this.at = DN.clamp(was, this.src(0), this.src(p.beats)); return; } const a = this.src(0), z = this.src(p.beats); if (was < a - .5 || was > z) { this.play(0); return; } for (const c of this.cl) if (c.w > x.currentTime + .01) safe(() => c.o.stop(0)); this.cl = []; this.next = Math.ceil(this.beatAt(this.t0 + x.currentTime + .02 - this.c0)); this.feed(); }
    hush() { const x = this.ctx; if (this.s) { safe(() => { this.g.gain.cancelScheduledValues(x.currentTime); this.g.gain.setTargetAtTime(0, x.currentTime, .012); this.s.stop(x.currentTime + .08); }); this.s = null; } for (const c of this.cl) safe(() => c.o.stop(0)); this.cl = []; clearInterval(this.iv); }
    stop() { this.at = this.now(); this.on = false; this.hush(); if (this.onplay) this.onplay(false); }
    end() { this.stop(); this.gone = true; cancelAnimationFrame(this.raf); this.buf = null; }
    /* four beats of sound around now, with the found beats as posts; lamps 1 2 3 4 */
    view(cv, lamps, tm) {
      const g = cv.getContext('2d'), an = this.an, FPS = B.FPS; let lit = -1, sec = '', W = 0, H = 0, D = 1; const size = () => { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * D); cv.height = Math.round(H * D); }; this.ro = new ResizeObserver(size); this.ro.observe(cv); size();
      const f = () => { if (this.gone || !cv.isConnected && W) { this.ro.disconnect(); return; } this.raf = requestAnimationFrame(f); if (!W) return size(); this.draw(g, W, H, D); };
      this.draw = (g, W, H, D) => {
        const t = this.now(), p = this.p, b = this.beatAt(t), spb = p.cut.spb, px = W / (4.4 * spb), mid = H * .54, x = s => W * .36 + (s - t) * px; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
        const f0 = Math.max(0, Math.floor((t - W * .36 / px) * FPS)), f1 = Math.min(an.F - 1, Math.ceil((t + W * .64 / px) * FPS)), bw = Math.max(1.5, px / FPS - 1.2); for (let i = f0; i <= f1; i++) { const a = Math.pow(an.en[i] / this.me, .7) * H * .4, l = Math.pow(an.low[i] / this.ml, .8) * H * .34, X = x(i / FPS); g.fillStyle = X < W * .36 ? 'rgba(138,107,255,.5)' : 'rgba(138,107,255,.85)'; g.fillRect(X, mid - a, bw, a * 2); g.fillStyle = X < W * .36 ? 'rgba(255,61,139,.6)' : '#ff3d8b'; g.fillRect(X, mid - l, bw, l * 2); }
        for (let i = Math.ceil(b - 2); i <= b + 3.2; i++) { if (i < 0 || i > p.beats) continue; const X = x(this.src(i)), one = i % 4 === 0; g.fillStyle = one ? '#ffe14a' : 'rgba(255,255,255,.75)'; g.fillRect(X - (one ? 1.5 : .75), one ? 4 : H * .16, one ? 3 : 1.5, H - (one ? 8 : H * .26)); if (one) { g.beginPath(); g.moveTo(X - 7, 0); g.lineTo(X + 7, 0); g.lineTo(X, 9); g.fill(); } }
        g.fillStyle = '#25e0ff'; g.fillRect(W * .36 - 1.5, 0, 3, H); g.beginPath(); g.moveTo(W * .36 - 8, H); g.lineTo(W * .36 + 8, H); g.lineTo(W * .36, H - 10); g.fill();
        const n = b < 0 || !this.on ? -1 : Math.floor(b + .02) % 4; if (n !== lit) { lit = n; lamps.forEach((l, i) => l.classList.toggle('on', i === n)); } if (this.ph) this.ph.style.left = DN.clamp(b / p.beats, 0, 1) * 100 + '%'; const s = clock(Math.max(0, b * 60 / p.bpm)) + ' / ' + clock(p.len); if (s !== sec) tm.textContent = sec = s;
      };
      this.raf = requestAnimationFrame(f);
    }
  }
})();
