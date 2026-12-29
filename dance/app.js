/* ==== src/core/00-base.js ==== */
/* The shared name DN, words in two languages, small maths. Runs in the page and in Node (tests). */
(function (g) {
  'use strict';
  const DN = g.DN = g.DN || {};
  DN.clamp = (v, a, b) => v < a ? a : v > b ? b : v; DN.lerp = (a, b, k) => a + (b - a) * k; DN.smooth = k => { k = DN.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* repeatable random numbers: const r = DN.rng('any text or number'); r() -> 0..1, r.int(n) -> 0..n-1, r.pick(list) */
  DN.rng = seed => { let a = 2166136261; for (const c of String(seed)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; r.int = n => Math.floor(r() * n); r.pick = l => l[r.int(l.length)]; return r; };
  /* words: each file adds its own with DN.words({ zh: { key: '…{0}…' }, en: { key: '…{0}…' } }); DN.T('key', a, b) reads them in the language of the page */
  const W = { zh: {}, en: {} }; DN.lang = 'en'; DN.WORDS = W;
  DN.words = o => { for (const l of ['zh', 'en']) for (const k in o[l]) { if (k in W[l] && W[l][k] !== o[l][k]) console.warn('word twice', l, k); W[l][k] = o[l][k]; } };
  DN.T = (k, ...a) => { const s = W[DN.lang][k]; if (s === undefined) { console.warn('no word', DN.lang, k); return k; } return typeof s === 'string' ? s.replace(/\{(\d)\}/g, (m, i) => a[i]) : s; };
  DN.name = o => o ? o[DN.lang] : '';       // for things that carry { zh, en }
  /* tiny event list: const off = DN.on('name', fn); DN.emit('name', data) */
  const E = {}; DN.on = (n, f) => { (E[n] = E[n] || new Set()).add(f); return () => E[n].delete(f); }; DN.emit = (n, d) => { if (E[n]) for (const f of [...E[n]]) f(d); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
/* ==== src/core/10-songs.js ==== */
/* The songs. Written by songs/build.py from the scores in songs/ : change them there. Everything is on a constant tempo; beat 0 is t = 0.
   grid: one character per 16th note. swing: every second 16th comes that much later (in 16ths): use DN.gridTime(song, i) for the time of a grid place.
   root: the major key of the song in half steps above C (the noises of the game are played in it). up: [beat, half steps]: from there on the song is higher. lo: the midi note of the letter a in m. add: 1 = came later, the first seven chapters of the tour do without it. */
(function (g) {
  'use strict';
  const DN = g.DN = g.DN || {};
  DN.SONGS = [
  { id: 'moon', name: { zh: '月亮值夜班', en: 'Moon on the Night Shift' }, style: { zh: '低保真 R&B', en: 'Lo-fi R&B' }, bpm: 90, beats: 144, len: 99.2, swing: 0.24, root: 3, lo: 67, add: 1, file: 'songs/moon.mp3', scene: 'rooftop', col: ['#5b6cff', '#ffc46b'], lv: [1, 2, 4],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.3 }, { at: 16, n: 32, kind: 'verse', e: 0.45 }, { at: 48, n: 16, kind: 'pre', e: 0.55 }, { at: 64, n: 32, kind: 'chorus', e: 0.8 }, { at: 96, n: 16, kind: 'break', e: 0.5 }, { at: 112, n: 32, kind: 'chorus', e: 0.95 }],
    grid: { k: '................................x.........x.....x.........x.....x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.x.......x.......x.......x.......x.......x.......x...x...........x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.x.....x...x.....x.....x.........x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.x.....x...x.....x..x......x...o.',
      s: '............................................................x..x....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......................................................x.....o.x.xx....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x..o..o.x.oo....x.......x.......x.......x.......x.......x.......x...............x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x..o..o.x.oo',
      h: '................................x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.oox.o.x.oox.o.x.o.x.o.x.o.x.o.x.oox.o.x.oox.o.x.o.x.o.x.o.x.o.x.oox.o.x.oox.o.x.o.x.o.x.o.x.o.x.oox.o.x.oox.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................x.o.x.o.x.o.x.oox.o.x.oox.o.x.x.x.o.x.o.x.o.x.oox.o.x.oox.o.x.x.x.o.x.o.x.o.x.oox.o.x.oox.o.x.x.x.o.x.o.x.o.x.oox.o.x.oox.o.x.x.x.o.x.o.x.o.x.oox.o.x.oox.o.x.o.x.o.x.o.x.o.x.oox.o.x.o.x.o.....x.o.x.o.x.o.x.oox.o.x.oox.o.x.x.x.o.x.o.x.o.x.oox.o.x.oox.o.x.x.x.o.x.o.x.o.x.oox.o.x.oox.o.x.x.x.o.x.o.x.o.x.oox.o.x.oox.o.x.x.',
      m: 'm---i-f-i-----..k---i-e-i-----..h-k-p---m-k-h---f-i-k-n-k---......d-i-k-m---k-i-..a-d-h-f-----....f-i-k-n---m-i-k--hf-d-h---......d-i-k-m---p-m-..m-k-i-h---f-d-f--im-i-f---..d-f-i-k-n-k---....f---i---m-----i-d---h---k-----..b-f-i-k-m---n---p-----n-k---....m---i-f-i-----..k---i-e-i-----..h-k-p---m-k-h---j--mp-m-----..p-r---n-m-k---n---m---k-h-f---d---m--ki-------............d-f-i-k-..ikm-p-t--rp-m-o--mk-h-ihf-......fim-p-r---p-m-q--nk-i-e---....m---i-f-i---m-..k---i-e-i---k-..h-k-p---m-k-h---j--mp-m-j-m-p---r---n-m-k-n-r---t--rp-m-k---h---m--ki---m---p---r---p-n-k---h---' } },
  { id: 'heat', name: { zh: '热浪以南', en: 'South of Summer' }, style: { zh: '拉丁 雷鬼顿', en: 'Latin reggaeton' }, bpm: 96, beats: 144, len: 92.4, swing: 0, root: 0, lo: 64, file: 'songs/heat.mp3', scene: 'sunset', col: ['#ff8a3d', '#ff3d8b'], lv: [1, 3, 5],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.35 }, { at: 16, n: 32, kind: 'verse', e: 0.5 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 32, kind: 'chorus', e: 0.92 }, { at: 96, n: 16, kind: 'break', e: 0.45 }, { at: 112, n: 32, kind: 'chorus', e: 1 }],
    grid: { k: '................................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.x.x.x.................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...................................................................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...',
      s: '........................................................x.x.xxxx...x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x.....x.......x.......x.......x...x...x...x.x.x.x.xxxxxxxxxxxx.......x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x.................................................x...x...x.x.xx.....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x....x..x.',
      h: 'x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.xooxxoxoxooxxoxoxooxxoxoxooxxoxoxooxxoxoxooxxoxoxooxxoxoxooxxoxox.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................xoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxox.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x...xoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxoxoxxxoxo',
      m: 'f--i--m-k--i--f-i--f--b-........f--k--n-m--k--f-h--e--m-..........a-f-fhi--hf---..f-i-iki--fd---..b-f-fik--if---h--hf-e-h-----....a-f-i-m--ki---..i-i-kmi--fi---..k-k-mnm--kf---e-h-k-h-m-----..k---n---m-----..m---p---k-----..r--r--p-n--m--i-k--k--h-k-p-....f--i--m-k--i--f-h--k--p-m-----..m--m--p-m--k--i-k--m--i-........f--i--m-k--i--f-h--k--p-r---p-m-m-p-r-p-m--k--i-h--k--m-........r-----p-n---m---i-----m-n---r---p-----m-i---k---m-----k-h---....f--i--m-k--i--f-h--k--p-m-----..m--m--p-m--k--i-k--m--i-........f--i--m-k--i--f-h--k--p-r---p-m-m-p-r-p-m--k--i-h--k--m-........' } },
  { id: 'mart', name: { zh: '凌晨便利店', en: 'Corner Store, 3 A.M.' }, style: { zh: '城市流行', en: 'City pop' }, bpm: 104, beats: 160, len: 94.7077, swing: 0, root: 5, lo: 64, file: 'songs/mart.mp3', scene: 'rooftop', col: ['#25e0ff', '#ff6fb5'], lv: [1, 3, 6],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.4 }, { at: 16, n: 32, kind: 'verse', e: 0.5 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 32, kind: 'chorus', e: 0.9 }, { at: 96, n: 16, kind: 'break', e: 0.6 }, { at: 112, n: 32, kind: 'chorus', e: 1 }, { at: 144, n: 16, kind: 'outro', e: 0.6 }],
    grid: { k: 'x.......x.......x.......x.......x.......x.......x.......x.......x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....x.....x.x.......x..x....x.x.....',
      s: '........................................................x..xx.xx....x.......x.......x..o....x..o....x.......x.......x..o....x..o....x.......x.......x..o....x..o....x.......x.......x..o....x..o....x.......x.......x.......x.xo....x.......x...x..x..x.x.x.xxxx....x.......x.......x..o....x..o....x.......x.......x..o....x..o....x.......x.......x..o....x..o....x.......x.......x..ox.xxx.xx....x.......x.......x..o....x..o....x.......x.......x..ox..xx.xx....x.......x.......x..o....x..o....x.......x.......x..o....x..o....x.......x.......x..o....x..o....x.......x.......x..ox.xxx.xx....x.......x.......x..o....x..o....x.......x.......x..ox..xx.xx',
      h: 'x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.',
      m: '..k-n-r---p-n-p-m--p..m-j---......k-m-n---m-k-i-k-----..............f-i-m-i-.fd-f-----....fik---..k-n-k-g--fd---f--da-d-f---........f-i-m-n-.mi-m--k..i-k---..n-n--kg-k-n---p-n-m--kg-k-i---....k---g-k-n-----..m---i-m-p-----..n--nn-p-r---p-n-p--pp-r-s---......k-n-r---p-n-p-m--p..m-j---......k-m-n---m-k-i-l--ki-f-i-----....k-n-r---p-r-u-s--rp-n-p-----..r-p-m-i-o--lk---n-k-g-k-n-p-........kmnru---r-p-t--rp-m-nmk-h-k-..npr-u-w--ur-n-p-rpm-k-i---......k-n-r---p-n-p-m--p..m-j---......k-m-n---m-k-i-l--ki-f-i-----....k-n-r---p-r-u-s--rp-n-p-----..r-p-m-i-o--lk---n-k-g-k-n-p-......k-n-r---p-n-p-m--p..m-j---......k-m-n---m-n-r-p---n-k-p---....' } },
  { id: 'ball', name: { zh: '镜球先生', en: 'Mr. Mirrorball' }, style: { zh: '电摇摆 迪斯科', en: 'Electro swing disco' }, bpm: 118, beats: 176, len: 91.8915, swing: 0.2, root: 10, lo: 66, file: 'songs/ball.mp3', scene: 'club', col: ['#ffe14a', '#ff5a3d'], lv: [2, 4, 6],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.4 }, { at: 16, n: 32, kind: 'verse', e: 0.55 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 32, kind: 'chorus', e: 0.92 }, { at: 96, n: 32, kind: 'break', e: 0.6 }, { at: 128, n: 32, kind: 'chorus', e: 1 }, { at: 160, n: 16, kind: 'outro', e: 0.75 }],
    grid: { k: '................................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.......x.......x.......x.......x.......x.......x.......x.......x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.......x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...',
      s: '........................................................x.xxx.xx....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...x...x...x...x.x.x.x.x.x.xxxx..x.....x..o....x.......x..o....x.o.....x..o....x.......x..ox..xx.x.....x..o....x.......x..o....x.o.....x..o....x...x.x.x..ox.xxx.xx....................................................................x.......x.......x.......x...x...x...x...x.x.x.x.x.x.xxxx........x..o....x.......x..o....x.o.....x..o....x.......x..ox..xx.x.....x..o....x.......x..o....x.o.....x..o....x...x.x.x..ox.xxx.xx....x..o....x.......x..o....x.o.....x..o....x...x...x..ox..xx...',
      h: '................................................................x.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xo................x.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox..ox..ox..ox..ox..ox..ox..ox..ox..ox..ox..ox..ox..ox..ox..ox..ox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xo....x.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox...',
      m: 'b-e-i-n--.l-i-..j-..n-ljh---....i-m-p-s--.q-p-m-n---............i--eb-..i--eb-..k--ie-i-b---....j--gb-..j--ig-..g--da-d-i---....i--eb-..i-k-n-..n--jh-j-e---....g-j-p-n-m-i-g-d-e--db---........g-..j-..n---l-j-i-..l-..q---p-n-n-n-l-j-n-n-l-j-m-n-p-q-s---....b-e-i-n--.l-i-..j-..n-ljh---....i-m-p-s--.q-p-m-n---....iii-....g-j-n-q--.p-n-..p-..n-ljg---....i-l-p-n--.l-i-..mm..p-s-u---....beikn--ki-e-b-..e-ikn-k-i---....nljhe--be-h-j-..d-gim-p-s---....jnqsq--nj-n-g-..i-npq-p-n---....n-ljn-ljn-q-p-n-m--ps--pu---....b-e-i-n--.l-i-..j-..n-ljh---....i-m-p-s--.q-p-m-n---....iii-....g-j-n-q--.p-n-..p-..n-ljg---....i-l-p-n--.l-i-..mm..p-s-u---....b-e-i-n--.l-i-..j-..n-ljh---....i-m-p-s--.q-p-m-n-..n-..m-p-....' } },
  { id: 'snow', name: { zh: '雪落广场', en: 'Snow on the Square' }, style: { zh: '冬日城市流行', en: 'Winter city pop' }, bpm: 116, beats: 176, len: 94.0345, swing: 0, root: 2, lo: 66, up: [128, 2], add: 1, file: 'songs/snow.mp3', scene: 'fest', col: ['#8fdcff', '#ff5f7e'], lv: [2, 4, 6],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.4 }, { at: 16, n: 32, kind: 'verse', e: 0.5 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 32, kind: 'chorus', e: 0.9 }, { at: 96, n: 32, kind: 'break', e: 0.45 }, { at: 128, n: 32, kind: 'chorus', e: 1 }, { at: 160, n: 16, kind: 'outro', e: 0.75 }],
    grid: { k: '................................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.x.x.x.................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...................................................................x.......x.......x.......x.......x...x...x...x...................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...',
      s: '........................................................x.x.xxxx....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...x...x...x...x...x.x.x.x.xxxx........x.......x.......x.......x..o....x.......x.......x.......x.xx....x.......x.......x.......x..o....x.......x.......x...x..xx.xx................................................................................................x...x...x...x...x.x.x.x.xxxx........x.......x.......x.......x..o....x.......x.......x.......x.xx....x.......x.......x.......x..o....x.......x.......x...x..xx.xx....x.......x.......x.......x..o....x.......x.......x...x.x.xx..',
      h: '................................................................x.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oo................x.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xo................................................................................................................................x.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox...',
      m: '..i-r--pm-k-i---..k-t--rp-k-m---..h-p--om-k-h---i-m-r---..p-m---d-i-..kmk--id---f-i-..iki--fa---b-f-..ikn--mk-i-k--hf-d-k---....d-i-..mnm--ki---f-m-..kih--fi---f-i-n--mi-f-d---f-i-k-n-p---....f---k---n-----m-h---k---p-----..r-p-m-i-r-p-m-i-k-n-p-r-u---......i-r--pm-k-i---..k-t--rp-k-m---..h-p--om-k-h---j-m-p-r-..p-r-....i-r--pn-m-k---..k-u--rp-n-k---m---p-t-r-p-m---k-..n-..p-r-....m---r---p---m---k-----h-d---....f---i---m---n---m-----k-i---....n---r---u---r---p-----m-k---....r-p-n-m-n-r-u-r-m-p-r-p-v---......k-t--ro-m-k---..m-v--tr-m-o---..j-r--qo-m-j---l-o-r-t-..r-t-....k-t--rp-o-m---..m-w--tr-p-m---o---r-v-t-r-o---m-..p-..r-t-......k-t--ro-m-k---..m-v--tr-m-o---..j-r--qo---k---m-p-t-r-..v-....' } },
  { id: 'blink', name: { zh: '先别眨眼', en: "Don't Blink Yet" }, style: { zh: '韩系舞曲', en: 'K-pop dance' }, bpm: 124, beats: 176, len: 87.5613, swing: 0, root: 7, lo: 62, file: 'songs/blink.mp3', scene: 'arena', col: ['#ff3d8b', '#8a6bff'], lv: [2, 5, 7],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.5 }, { at: 16, n: 32, kind: 'verse', e: 0.55 }, { at: 48, n: 32, kind: 'pre', e: 0.55 }, { at: 80, n: 32, kind: 'chorus', e: 0.95 }, { at: 112, n: 16, kind: 'break', e: 0.85 }, { at: 128, n: 32, kind: 'chorus', e: 1 }, { at: 160, n: 16, kind: 'outro', e: 0.8 }],
    grid: { k: '................................x..x..x...x.....x..x..x...x.....x.....x...x.....x..x......x..x..x.....x...x.....x..x......x..x..x.....x...x.....x..x......x..x..x.....x...x.....x..x......x..x..x...............x.........x.....x...............x.........x.....x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x..x..x...x..x..x..x..x.x.x.x.x.x..x..x...x..x..x..x..x.x.x.x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...',
      s: '....................................x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...........x...............x...............x...............x.......x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxx............x.......x.......x.......x..x....x.......x.......x.......x..x....x.......x.......x.......x..x....x.......x.......x.......x..x....x.......x.......x.......x.xx....x.......x.......x.......x.......x.......x.......x.......x..x....x.......x.......x.......x.xx....x.......x.......x.......x..x....x.......x.......x.......x..x....x.......x.......x.......x.......x.......x...x.x.x.x.xxxxx...',
      h: '................................x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.x.x.o.x.x.x.o.x.x.x.o.x.x.x.o.x.x.x.o.x.x.x.o.x.x.x.o.x.x.................................................................................................................................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxox.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x...xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo..x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.....',
      m: 'c-cf..c-j-hfc-a-c-cf..h-ihf-c---c-cf..c-j-hfc-a-c-cf..h-ihf-c---..ccf-c-h-fca-c-..jjh-f-h--fc---..ccf-c-h-jjm-j-..hjh-f-c-----....oom-j-m-jhf-j-..mmj-f-j--hf---..kkj-h-k-jho---n-n-o-q-j-----..k---o---r-----o-m---q---t-----..r---o---v---t-r-t-----q-m---....k---o---r-----o-m---q---t---v---r-r-r-t-v-v-t-r-q-q-q-t-v---....o-o-.r--o-m-o-..q--m--h-j-m-o---m-m-.q--m-j-m-..o--j--f-..j-j-m-o-o-.r--o-r-v-..t--q--m-q-t-v---v-t-r-o-r-t-r-o-q---o---n-----..c-cf..c-j-hfc-a-c-cf..h-ihf-c---o-or..o-v-tro-m-o-o-r-r-t-t-v-..o-o-.r--o-m-o-..q--m--h-j-m-o---m-m-.q--m-j-m-..o--j--f-..j-j-m-o-o-.r--o-r-v-..t--q--m-q-t-v---v-t-r-o-r-t-r-o-q---o---n-----..o-o-.r--o-m-o-..q--m--h-j-m-o---v-t-r-o-r-t-r-o-q---o---n---....' } },
  { id: 'roof', name: { zh: '天台信号', en: 'Rooftop Signal' }, style: { zh: '浩室', en: 'House' }, bpm: 126, beats: 192, len: 93.8286, swing: 0, root: 3, lo: 67, file: 'songs/roof.mp3', scene: 'rooftop', col: ['#25e0ff', '#58e08a'], lv: [2, 5, 7],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.45 }, { at: 16, n: 32, kind: 'verse', e: 0.55 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 32, kind: 'chorus', e: 0.92 }, { at: 96, n: 32, kind: 'break', e: 0.4 }, { at: 128, n: 16, kind: 'pre', e: 0.7 }, { at: 144, n: 32, kind: 'chorus', e: 1 }, { at: 176, n: 16, kind: 'outro', e: 0.7 }],
    grid: { k: 'x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.x.x.x.................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...................................................................x.......x.......x.......x.......x.......x.......x.......x.......x...x...x...x...x...x...x...x...x...x...x.x.x.x.................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...',
      s: '....................................................x...x.x.x.xx....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxx........x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...x.xxx.xx................................................................................................................................x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxx........x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...x.xxx.xx....x.......x.......x.......x.......x.......x.......x...x.x.x.x.',
      h: '..x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.x.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo................................................................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo................................................................x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................................................................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xo',
      m: 'f--i--m---k-i-..f--i--m---p-m-..f--i--m---k-i-..h--k--m---........a-f--df-h-i---..a-f--da-----....a-f--hi-m-i---h--ih-d-a---......a-f--df-h-i---..m-k--ih-i-f---..i-i--km-k-i---h--ik-h-k---....f--i--m-n---m-i-h--k--p-m-----..r--p--m-i--m--p-h--k--p-h---....f--i--m---k-i-f-h--k--m---k-h-..d--h--k---i-h-d-f--h--i---m-....f--i--m---p-m-i-k--m--p---r-p-m-k--h--d---h-k-h-i--h--f---......m-----i-f---i---k-----h-d-----..b---f---i---m---i---h---f-----..m-----p-r---p---m---k---h-----..i---m---n---r---p---k---h-----..f--i--m-n---m-i-h--k--p-m-----..r--p--m-i--m--p-e--h--k-m---....f--i--m---k-i-f-h--k--m---k-h-..d--h--k---i-h-d-f--h--i---m-....f--i--m---p-m-i-k--m--p---r-p-m-k--h--d---h-k-h-i--h--f---......f--i--m---k-i-..f--i--m---p-m-..f--i--m---k-i-..h--k--m---p---..' } },
  { id: 'lamp', name: { zh: '长街灯火', en: 'Lantern Avenue' }, style: { zh: '国风电子', en: 'Chinese-style pop' }, bpm: 128, beats: 192, len: 92.4, swing: 0, root: 2, file: 'songs/lamp.mp3', scene: 'arena', col: ['#ff5a4d', '#ffc94a'], lv: [3, 5, 8],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.35 }, { at: 16, n: 32, kind: 'verse', e: 0.5 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 32, kind: 'chorus', e: 0.93 }, { at: 96, n: 32, kind: 'break', e: 0.5 }, { at: 128, n: 16, kind: 'pre', e: 0.7 }, { at: 144, n: 32, kind: 'chorus', e: 1 }, { at: 176, n: 16, kind: 'outro', e: 0.7 }],
    grid: { k: '................................................................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...................................................................x.......x.......x.......x.......x.......x.......x.......x.......x...x...x...x...x...x...x...x...x...x...x...x...................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...',
      s: '....................................................................x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...................................x...x...x.x.x.x.xxxxxxxxxxxx........x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...x..xx.xx................................................................................................................................................................x...x...x.x.x.x.xxxxxxxxxxxx........x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...x..xx.xx....x.......x.......x.......x.......x.......x.......x.......x...',
      h: '................................................................x.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo................................................................x.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo..x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.',
      m: 'adgjk---n-p-q---p-n-k-------....k-n-p---v--tq-p-q-----pnkjgec---q--pn-k-n---..k-n-npn-k-j---....g-j-k-n-p--nq---p--qp-n-p---....q--pn-k-n---..q-t--vt-q-n---....k-n-p-r-q--pn---m-p-q-t-q---....k---p---r-----q-t-----q-p---m---n---q---v-----t-w---v-t-p---....n-p-q---t-q-p-n-p-----npj-----..k-n-p---q-p-n-k-j-----kjg---j---k-n-p---v--tq-p-t---q-p-q-----..v--tq-n-p--qt-p-q--pn---k-----..n-knp-npq---t-v-t-qpq-m-p-----..pqrvz---xvtrp---q-pnk-n-k-----..v-tvx-vtq-t-v---t-pqt-vtp-----..qtvxz-xvtvtqn---p-q-t-w-v-t-q---k---p---r-----q-t-----q-p---m---n---q---v-----t-w---v-t-p---....n-p-q---t-q-p-n-p-----npj-----..k-n-p---q-p-n-k-j-----kjg---j---k-n-p---v--tq-p-t---q-p-q-----..v--tq-n-p--qt-p-q--pn---k-----..n-p-q---t-q-p-n-p-----npj-----..k-n-p---q-t-v---x--vt-q-p-q-t-..' } },
  { id: 'coin', name: { zh: '最后一枚游戏币', en: 'Last Coin' }, style: { zh: '芯片音乐', en: 'Chiptune' }, bpm: 138, beats: 208, len: 93.0348, swing: 0, root: 4, lo: 64, add: 1, file: 'songs/coin.mp3', scene: 'club', col: ['#58e08a', '#ff3dc8'], lv: [3, 6, 8],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.45 }, { at: 16, n: 32, kind: 'verse', e: 0.6 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 32, kind: 'chorus', e: 0.93 }, { at: 96, n: 32, kind: 'break', e: 0.35 }, { at: 128, n: 16, kind: 'pre', e: 0.7 }, { at: 144, n: 48, kind: 'chorus', e: 1 }, { at: 192, n: 16, kind: 'outro', e: 0.85 }],
    grid: { k: '................................x...x...x...x...x...x...x...x...x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.................x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x.........x.....x.........x.....x.........x.....x.........x.....x.........x.....................................x...x...x...x...x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.................x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x...x.x..x....x.x.....x..x....x.x.....',
      s: '........................................................x.x.xxxx....x.......x.......x..o....x.......x.......x.......x..o....x.......x.......x.......x..o....x.......x.......x.......x..ox.x.xxxxx...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.x...x...xxxx........x.......x.......x..o....x.......x.......x.......x..o....x.......x.......x.......x..o....x.......x.......x.......x..ox.x.xxxx................................................................................................................x...x...x.x.xxxxx...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.x...x...xxxx........x.......x.......x..o....x.......x.......x.......x..o....x.......x.......x.......x..o....x.......x.......x.......x..ox.x.xxxx....x.......x.......x..o....x.......x.......x...x.x.x.xoxx.xxxxx....x.......x.......x..o....x.......x.......x...xxx.x.xox.x.....',
      h: '................................................................x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxox...o...x...o...x...o...x...o...x...o...x...o...x...o...x...o...x...o...x...o...................................................x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo....',
      m: '........mqt-m-q-r-..v-trm---....p-mpu-p-m-p-u---rrr-..r-t-w-....j-.jm-j-e-h-j---..jlm-o-m-l-h---f-.fj-m-o-m-j---l--mo-l-h---....j-.jm-j-q-o-m---..moq-t-q-o-m---r--qo-m-j-m-o---l-o-q-i-l---....o-o-m-j-o-o-r---q-q-o-l-q-q-t---rrr-v-r-m-r-v---t-..t-..ttt-....m-jmo-m-j-f-j---l-hlm-l-h-c-h---h-l-o-l-q--ol---m--lj-e-j-----..m-jmo-m-r-m-j---o-loq-o-t-o-l---p-mpr-p-u-p-m---r-ort-r-w---....m---l-j-e---j---l---h-e-c-----..j---h-f-a---f---e-----c-a-----..f-j-m-o-m---j---l-i-e-..i-e-c-......qvy-........hlot..t-t-..x-..o-o-m-j-o-o-r---q-q-o-l-q-q-t---rrr-v-r-m-r-v---t-..t-..ttt-....m-jmo-m-j-f-j---l-hlm-l-h-c-h---h-l-o-l-q--ol---m--lj-e-j-----..m-jmo-m-r-m-j---o-loq-o-t-o-l---p-mpr-p-u-p-m---r-ort-r-w---....m-jmo-m-r-v-y---x-txy-x-t-o-t---p-mpu-p-y-u-p---r-orw-r-w-w-....h-m-q-t--.r-q-m-r-..v-trm---....p-mpu-p-y-u-p---rrr-..r-t-w-....' } },
  { id: 'cloud', name: { zh: '云端来电', en: 'Call from the Clouds' }, style: { zh: '未来贝斯', en: 'Future bass' }, bpm: 150, beats: 224, len: 92.6, swing: 0, root: 5, lo: 69, file: 'songs/cloud.mp3', scene: 'arena', col: ['#8a6bff', '#7fe7ff'], lv: [3, 6, 9],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.35 }, { at: 16, n: 32, kind: 'verse', e: 0.5 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 32, kind: 'chorus', e: 0.93 }, { at: 96, n: 32, kind: 'break', e: 0.45 }, { at: 128, n: 16, kind: 'pre', e: 0.7 }, { at: 144, n: 64, kind: 'chorus', e: 1 }, { at: 208, n: 16, kind: 'outro', e: 0.5 }],
    grid: { k: '................................................................x.........x.....x.....x...x.....x.........x.....x.....x...x.....x.........x.....x.....x...x.....x.........x.....x.....x...x.....x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.................x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....................................................................x.........x.....x.........x.....x.........x.....x.........x.....x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.................x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....x.....x.......x.x.....x...x.....x.........x.....x.........x.....x.........x.....x.........x.....',
      s: '........................................................................x...............x...............x...............x...............x...............x...............x...............x.......o...o...o...o...o...o...o...o...o.o.o.o.o.o.o.o.oooooooooooo............x...............x.....oo........x...............x.....oo........x...............x.....oo........x...........x...x..xx.xx................................................................................................................................o...o...o...o...o...o...o...o...o.o.o.o.o.o.o.o.oooooooooooo............x...............x.....oo........x...............x.....oo........x...............x.....oo........x...........x...x..xx.xx........x...............x.....oo........x...............x.....oo........x...............x.....oo........x...........x...x..xx.xx................................................................',
      h: '................................................................x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................................................................x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................................................................................................................................................................................................x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................................................................',
      m: 'i-m-p---r-p-m---k-m-p---k---h---i-m-p---r-p-i---k-----h-d---........a-d-h---d---..d-h-k-h-----......i-h-d---a---d---f-d-a-----......a-d-h---k---..h-k-m-k---h---....i-h-i---m---k---h-f-d-----..f---i---m---i---h---k---p-----..m-m-m-i-m-m-p-m-k-k-k-h-p---....d---f-i-----m---k-----h-k-h-d---h---d-k-----h---i--h--d-f---....f---i-m-----n---p-----k-m-k-h---i---f-i-----m---l---i---k---n---p---m-k-h---k---h---k-m-k-----..i---m-p-r---p---m---i-f-d-----..f---i-k-m---n---p---m-k-h-----..r---p-m-i---m---k---p-r-t---....f---i---m---i---h---k---p-----..m-m-m-i-m-m-p-m-k-k-k-h-p---....d---f-i-----m---k-----h-k-h-d---h---d-k-----h---i--h--d-f---....f---i-m-----n---p-----k-m-k-h---i---f-i-----m---l---i---k---n---d-..f-i-----m-p-k--m--k-h-k-d---h-..d-k-----m-k-i--h--d-f---i-m-n-----m-i---f---p-----m-k---h---i--l--p-n--k--n-m-------k---....d---f-i-----m---k-----h-k-h-d---i---h-i-----m---k-----m-k---....' } },
  { id: 'orbit', name: { zh: '环线列车', en: 'Orbit Line' }, style: { zh: '太空传思', en: 'Space trance' }, bpm: 140, beats: 208, len: 92.3429, swing: 0, root: 5, lo: 67, add: 1, file: 'songs/orbit.mp3', scene: 'dome', col: ['#4f8dff', '#c46bff'], lv: [4, 7, 9],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.4 }, { at: 16, n: 32, kind: 'verse', e: 0.6 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 32, kind: 'chorus', e: 0.94 }, { at: 96, n: 32, kind: 'break', e: 0.4 }, { at: 128, n: 16, kind: 'pre', e: 0.7 }, { at: 144, n: 48, kind: 'chorus', e: 1 }, { at: 192, n: 16, kind: 'outro', e: 0.8 }],
    grid: { k: '................................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...................................................................x.......x.......x.......x.......x.......x.......x.......x.......x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.................x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.......',
      s: '........................................................o.o.oooo....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxx........x.......x.......x.......x.......x.......x.......x.......x.xx....x.......x.......x.......x.......x.......x.......x...x.x.xxxx................................................................................................................................x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxx........x.......x.......x.......x.......x.......x.......x.......x.xx....x.......x.......x.......x.......x.......x.......x...x.x.xxxx....x.......x.......x.......x.......x.......x...x...x...x.x.xxxx....x.......x.......x.......x.......x.......x...x...x...x.xx....',
      h: '................................x.oox.oox.oox.oox.oox.oox.oox.oox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xox.xo................................................................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo................................................................x.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oox.oo................................................................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo....',
      m: 'h---o---k---r---p---o---k-----..m---p---t---o---m-----j-o---......c-h--jk---j-h-..c-f--hc-----....d-h--ko---k-h-j--mj-f-a---......c-h--jk---m-o-..r-o--mk---f---p--om-k-h---m---j-h-j-m-o---....h---m---p-----o-j---o---r-----..t-r-p-o-t-r-p-o-s-..s-..v---....o--o--m--k--j-k-h--h--k--p--o-k-r--r--o--k--m-o-m--j--m-r-----..t--t--r--o--m-o-p--o--k--h--k-p-p--p--o--m--h-m-o--s--v-o-----..k-----o-r---o---m-----j-f---m---j-----m-o---j---k-----j-h---....p-----o-k---h---r-----m-j---m---o---t---r---o---m---o---j---....h---m---p-----o-j---o---r-----..t-r-p-o-t-r-p-o-s-..s-..v---....o--o--m--k--j-k-h--h--k--p--o-k-r--r--o--k--m-o-m--j--m-r-----..t--t--r--o--m-o-p--o--k--h--k-p-p--p--o--m--h-m-o--s--v-o-----..t--t--r--p--o-p-r--r--p--m--j-m-o--t--w--v--t-o-s--v--s-o---....o--o--m--k--j-k-h--h--k--p--o-k-r--r--o--k--m-o-s--v--s-o---....' } },
  { id: 'over', name: { zh: '零点超车', en: 'Midnight Overdrive' }, style: { zh: '鼓打贝斯', en: 'Drum and bass' }, bpm: 160, beats: 240, len: 92.4, swing: 0, root: 8, lo: 70, file: 'songs/over.mp3', scene: 'club', col: ['#ff3b6b', '#25e0ff'], lv: [4, 7, 10],
    secs: [{ at: 0, n: 16, kind: 'intro', e: 0.4 }, { at: 16, n: 32, kind: 'verse', e: 0.6 }, { at: 48, n: 16, kind: 'pre', e: 0.65 }, { at: 64, n: 64, kind: 'chorus', e: 0.95 }, { at: 128, n: 32, kind: 'break', e: 0.45 }, { at: 160, n: 16, kind: 'pre', e: 0.7 }, { at: 176, n: 48, kind: 'chorus', e: 1 }, { at: 224, n: 16, kind: 'outro', e: 0.85 }],
    grid: { k: '................................................................x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x...x...x...x...x...x...x...x...x...x...x...x...................x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x...............x.........x.....x...............x.........x.....x...............x.........x.....x...............x.........x.....x...x...x...x...x...x...x...x...x...x...x...x...................x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x..x..x.........x.....x.........x.....',
      s: '........................................................x.xxxxxx....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x...x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxx..xx....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x..xx.x.xxxx....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x..xx.x.xxxx........x...............x...............x...............x...............x...............x...............x...............x.......x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxx..xx....x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x.......x..xx.x.xxxx....x.......x.......x.......x.......x.......x.......x..xx.x.xxxx....x.......x.......x.......x.......x.......x.......x..xx.x.x...',
      h: 'x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................................................................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxox.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.................................................................xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxox...',
      m: 'h---k---o-------m---k---j-------h---k---o---k---j---m---f---....c--c--f-h---..f-h--k--j-h---....k--h--d-h---..h-j--h--f-a---....c--c--f-h---..j-k--o--k-f---....d--h--k-m---k-h-j---f---c---....h---k---o-----k-j---m---r-----..o-o-k-o-o-k-h-k-j-j-g-j-o---....h--k--o-..m-k-h-j--m--f-..h-j-m-k-----j-h-f-c---f--j--h-f---....h--k--o-..p-o-k-m--j--m-..o-m-j-k-j-h-k-o---k-j-j--f--a-c-----..h-h-k-h-o---m-k-j-j-m-j-r---o-m-o--k--h-k-j-h---f--k--o-m-----..p---o-m-h---k---o---m-j-f---j---h-k-o-p-o-k-h-k-m---j---f---....h-------o-----k-j-----f-c-----..d---h---k---o---m---k---f-----..h-------o-----p-o---m---j-----..h---k---m---p---o---m---j-----..h---k---o-----k-j---m---r-----..o-o-k-o-o-k-h-k-j-j-g-j-o---....h--k--o-..m-k-h-j--m--f-..h-j-m-k-----j-h-f-c---f--j--h-f---....h--k--o-..p-o-k-m--j--m-..o-m-j-k-j-h-k-o---k-j-j--f--a-c-----..h--k--o-..p-o-k-m--j--m-..o-m-j-k-j-h-k-o---k-j-j--f--a-c-----..h--k--o-..m-k-h-j--m--f-..h-j-m-k-j-h-k-o---k-j-j--f--m-o---....' } }
  ];
  DN.song = id => DN.SONGS.find(s => s.id === id);
  /* the 16th note number i (may be a fraction) in beats and in seconds, swing included */
  DN.gridBeat = (s, i) => { const n = Math.floor(i), f = i - n, d = k => k & 1 ? s.swing : 0; return (i + d(n) * (1 - f) + d(n + 1) * f) / 4; };
  DN.gridTime = (s, i) => DN.gridBeat(s, i) * 60 / s.bpm;
  /* the section that is playing at a beat */
  DN.secAt = (s, beat) => { let r = s.secs[0]; for (const c of s.secs) if (c.at <= beat) r = c; return r; };
})(typeof globalThis !== 'undefined' ? globalThis : window);
/* ==== src/core/15-beat.js ==== */
/* Finds the beat of any song: DN.Beat.analyse(mono samples, rate, progress?) -> features (plain numbers and typed arrays, go through postMessage), DN.Beat.plan(features, { mul, beat, ms, whole }) -> what a song needs: { bpm, beats, len, secs, grid, lv, root, cut, fit, warn }.
   cut = { t0: where beat 0 lies in the file, spb: seconds a beat takes in the file, beats, tail, natural (the song ends by itself), warp: null | [seconds that every 4th beat lies off the straight line] }.
   DN.Beat.src(cut, beat) -> second in the file; the page lays the sound on 60 / bpm (one digit after the point) with it.
   Everything is inside make(), so that its own text can run in a worker: '(' + DN.Beat.make + ')()'. Tempo is one number for the whole song; where the players drift a little, the page bends the sound to the straight line (warp). */
(function (g) {
  'use strict';
  const DN = g.DN = g.DN || {};
  const make = function () {
    'use strict';
    const H = 256, NB = 5, P0 = 50, NP = 42, PI2 = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, SR = 22050, FPS = SR / H;
    /* ---- a real FFT of n points (n a power of 2): f.run(input from o, window) -> f.mag, n/2 + 1 magnitudes */
    const fft = n => {
      const m = n >> 1, re = new Float32Array(m), im = new Float32Array(m), mag = new Float32Array(m + 1), rev = new Uint16Array(m), cs = new Float32Array(m), sn = new Float32Array(m), win = new Float32Array(n); let b = 0; while (1 << b < m) b++;
      for (let i = 0; i < m; i++) { let r = 0; for (let k = 0; k < b; k++) if (i >> k & 1) r |= 1 << b - 1 - k; rev[i] = r; cs[i] = Math.cos(PI2 * i / n); sn[i] = Math.sin(PI2 * i / n); } for (let i = 0; i < n; i++) win[i] = .5 - .5 * Math.cos(PI2 * (i + .5) / n);
      return { mag, run(x, o) {
        for (let i = 0; i < m; i++) { const j = rev[i], a = o + 2 * i, u = a >= 0 && a < x.length ? x[a] : 0, v = a + 1 >= 0 && a + 1 < x.length ? x[a + 1] : 0; re[j] = u * win[2 * i]; im[j] = v * win[2 * i + 1]; }
        for (let s = 2; s <= m; s <<= 1) { const h = s >> 1, st = n / s; for (let k = 0; k < h; k++) { const c = cs[k * st], d = -sn[k * st]; for (let i = k; i < m; i += s) { const j = i + h, xr = re[j] * c - im[j] * d, xi = re[j] * d + im[j] * c; re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi; } } }
        for (let i = 0; i <= m; i++) { const a = i % m, j = (m - i) % m, er = (re[a] + re[j]) / 2, ei = (im[a] - im[j]) / 2, or = (im[a] + im[j]) / 2, oi = (re[j] - re[a]) / 2, c = i < m ? cs[i] : -1, d = i < m ? -sn[i] : 0; mag[i] = Math.hypot(er + or * c - oi * d, ei + or * d + oi * c); }
        return mag; } };
    };
    const quant = (a, q) => { const b = Array.from(a).filter(v => v === v).sort((x, y) => x - y); return b.length ? b[clamp(Math.floor(q * b.length), 0, b.length - 1)] : 0; };
    const at = (a, i) => { if (i < 0 || i >= a.length - 1) return 0; const k = Math.floor(i), f = i - k; return a[k] * (1 - f) + a[k + 1] * f; };

    /* ---- step 1: from sound to curves. A generator: gives back how far it is (0..1), so that the page can also run it in small bites */
    function* steps(x) {
      const F = Math.max(1, Math.floor(x.length / H)), W = 1024, f1 = fft(W), hz = SR / W; let peak = 1e-9; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > peak) peak = v; } const gain = 1 / peak;
      /* 40 bands; the rise of each against the loudest neighbour two frames ago */
      const edge = []; for (let i = 0; i <= 40; i++) edge.push(32 * Math.pow(10400 / 32, i / 40)); const lo = edge.map((e, i) => Math.max(1, Math.round(e / hz))); for (let i = 1; i <= 40; i++) if (lo[i] <= lo[i - 1]) lo[i] = lo[i - 1] + 1; const nb = 40;
      const grp = i => { const c = (lo[i] + lo[i + 1]) / 2 * hz; return c < 140 ? 0 : c < 450 ? 1 : c < 1900 ? 2 : c < 5500 ? 3 : 4; }, G = Array.from({ length: nb }, (_, i) => grp(i)), cnt = [0, 0, 0, 0, 0]; G.forEach(v => cnt[v]++);
      const flux = new Float32Array(F * NB), en = new Float32Array(F), low = new Float32Array(F), hist = [new Float32Array(nb), new Float32Array(nb), new Float32Array(nb)];
      for (let f = 0; f < F; f++) {
        const m = f1.run(x, f * H - W / 2), cur = hist[f % 3], old = hist[(f + 1) % 3]; let e = 0, l = 0;
        for (let i = 0; i < nb; i++) { let s = 0; const b = Math.min(lo[i + 1], m.length); for (let k = lo[i]; k < b; k++) s += m[k] * m[k]; s /= lo[i + 1] - lo[i]; const c = i < 6 ? .35 : 1; e += s * c * (lo[i + 1] - lo[i]); if (G[i] === 0) l += s; cur[i] = Math.log1p(12 * gain * Math.sqrt(s)); }
        if (f > 1) for (let i = 0; i < nb; i++) { const p = Math.max(old[i], i ? old[i - 1] : 0, i < nb - 1 ? old[i + 1] : 0), d = cur[i] - (G[i] === 0 ? old[i] : p); if (d > 0) flux[f * NB + G[i]] += d / cnt[G[i]]; }
        en[f] = Math.sqrt(e) * gain; low[f] = Math.sqrt(l) * gain; if (f % 400 === 399) yield .5 * f / F;
      }
      /* pitch: how strongly each half tone from D3 up sounds (with its overtones), every 1024 samples */
      const N = 4096, f2 = fft(N), hp = 1024, K = Math.max(1, Math.floor(x.length / hp)), pit = new Uint8Array(K * NP), chr = new Float32Array(K * 12), bas = new Float32Array(K * 12), h2 = SR / N, wh = new Float32Array(N / 2 + 1), bin = Array.from({ length: NP + 30 }, (_, i) => 440 * Math.pow(2, (P0 + i - 69) / 12) / h2), sal = new Float32Array(NP);
      for (let k = 0; k < K; k++) {
        const m = f2.run(x, k * hp - N / 2); let run = 0; const R = 24; for (let i = 0; i < R; i++) run += m[i]; for (let i = 0; i <= N / 2; i++) { run += (i + R < m.length ? m[i + R] : 0) - (i - R - 1 >= 0 ? m[i - R - 1] : 0); wh[i] = Math.max(0, m[i] / (run / (2 * R + 1) + .02 * peak * 8) - .9); }
        const top = b => { const i = Math.round(b); return i < 2 || i > 2000 ? 0 : Math.max(wh[i - 1] * .7, wh[i], wh[i + 1] * .7); };
        for (let p = 0; p < NP; p++) { const b = bin[p]; let s = 0; for (let h = 1; h <= 5; h++) s += top(b * h) * [0, 1, .7, .5, .35, .25][h]; sal[p] = top(b) > .15 ? s : s * .4; chr[k * 12 + (p + P0) % 12] += Math.sqrt(top(b)); }
        for (let p = 0; p < NP; p++) pit[k * NP + p] = clamp(sal[p] * 22, 0, 255);
        for (let p = 28; p < 52; p++) { const b = 440 * Math.pow(2, (p - 69) / 12) / h2, i = Math.floor(b); bas[k * 12 + p % 12] += (m[i] * (1 - b + i) + m[i + 1] * (b - i)) * gain / 50; }
        if (k % 100 === 99) yield .5 + .42 * k / K;
      }
      /* a fine curve of attacks, 2.9 ms a step, for the exact place of the beat */
      const Q = 64, n = Math.floor(x.length / Q), fine = new Float32Array(n), ea = new Float32Array(n), eb = new Float32Array(n); let lp = 0, l2 = 0, pv = 0; const a = 1 - Math.exp(-PI2 * 160 / SR);
      for (let i = 0; i < n; i++) { let s = 0, t = 0; for (let j = i * Q; j < i * Q + Q; j++) { const v = x[j] * gain; lp += (v - lp) * a; l2 += (lp - l2) * a; const d = v - pv; pv = v; s += l2 * l2; t += d * d; } ea[i] = Math.log(1e-6 + s / Q); eb[i] = Math.log(1e-7 + t / Q); }
      const rise = (e, i) => Math.max(0, (e[i] + e[i + 1] + e[i + 2]) / 3 - Math.max((e[i - 1] + e[i - 2] + e[i - 3]) / 3, e[i - 1] - .1) - .15);
      for (let i = 3; i < n - 3; i++) fine[i] = Math.min(4, rise(eb, i)) + .8 * Math.min(4, rise(ea, i));
      yield .95; const o = beats(flux, en, F, fine); o.dur = x.length / SR; o.flux = flux; o.en = en; o.low = low; o.pit = pit; o.chr = chr; o.bas = bas; o.F = F; o.K = K; o.v = 1; o.fine = null; return o;
    }

    /* ---- step 2: tempo and beats from the curves */
    const LAG = 1.1 / FPS;                    // the curves say "now" a little later than the sound
    function curve(flux, F) {
      /* one curve from the five bands: each against its own usual height, then the slow part taken away */
      const D = new Float32Array(F), w = [1.3, .7, .9, 1, .6]; for (let b = 0; b < NB; b++) { let s = 0, m = 0; for (let f = 0; f < F; f++) { const v = flux[f * NB + b]; s += v * v; } s = Math.sqrt(s / F) + 1e-6; for (let f = 0; f < F; f++) { m = Math.min(4, flux[f * NB + b] / s); D[f] += w[b] * m; } }
      const R = Math.round(FPS * .4), o = new Float32Array(F); let r = 0; for (let f = 0; f < Math.min(F, R); f++) r += D[f]; for (let f = 0; f < F; f++) { if (f + R < F) r += D[f + R]; if (f - R - 1 >= 0) r -= D[f - R - 1]; o[f] = Math.max(0, D[f] - 1.05 * r / (Math.min(F, f + R + 1) - Math.max(0, f - R))); } return o;
    }
    function beats(flux, en, F, fine) {
      const D = curve(flux, F), ref = quant(en, .9); let a = 0, z = F - 1; while (a < z && en[a] < ref * .02) a++; while (z > a && en[z] < ref * .015) z--; const n = z - a + 1; if (n < FPS * 8) return { bpm: 0, fit: 0, a: a / FPS, z: z / FPS };
      let pw = 0; for (let f = a; f <= z; f++) pw += D[f] * D[f]; pw = pw / n + 1e-9;
      const L = Math.min(n - 1, Math.ceil(FPS * 17)), ac = new Float32Array(L + 1); for (let l = 1; l <= L; l++) { let s = 0; for (let f = a; f <= z - l; f++) s += D[f] * D[f + l]; ac[l] = s / (n - l * .5) / pw; } let base = 0; for (let l = 40; l <= L; l++) base += ac[l]; base /= L - 39;
      const near = l => { let v = 0; for (let d = -1.2; d <= 1.2; d += .4) v = Math.max(v, at(ac, l + d * Math.min(1, l / 60)) - Math.abs(d) * .004); return v - base; };
      /* a tempo is good when the song repeats after 1, 2, 4, 8 and 16 of its beats */
      const comb = bpm => { const l = FPS * 60 / bpm; return near(l) * .8 + near(2 * l) + near(4 * l) * 1.5 + near(8 * l) * 1.2 + (16 * l < L ? near(16 * l) * 1.1 : 0) + near(l / 2) * .35 - near(l * 1.5) * .3; }, prior = b => Math.exp(-.5 * Math.pow(Math.log2(b / 118) / .85, 2)), C = [];
      for (let b = 78; b <= 176; b *= 1.0025) C.push([b, comb(b) * prior(b)]);
      const peaks = C.filter((c, i) => c[1] > 0 && (!i || c[1] >= C[i - 1][1]) && (i === C.length - 1 || c[1] >= C[i + 1][1])).sort((p, q) => q[1] - p[1]).slice(0, 8); if (!peaks.length) return { bpm: 0, fit: 0, a: a / FPS, z: z / FPS };
      /* all the beats of the song as one long wave: the exact tempo is where the waves of the beat, its half and its quarter add up most */
      const wave = (T, h, f0, f1) => { let re = 0, im = 0; const w = PI2 * h / T; for (let f = f0; f <= f1; f++) if (D[f] > 0) { re += D[f] * Math.cos(w * f); im += D[f] * Math.sin(w * f); } return [re, im]; }, pow = (T, f0, f1) => { let s = 0; for (const [h, w] of [[1, 1], [2, .8], [4, .6]]) { const v = wave(T, h, f0, f1); s += w * Math.hypot(v[0], v[1]); } return s; };
      const fineT = b => { let T = FPS * 60 / b, st = T * T / n / 4, best = 0, bt = T, r = Math.min(16, Math.ceil(T * .012 / st)); for (let i = -r; i <= r; i++) { const v = pow(T + i * st, a, z); if (v > best) { best = v; bt = T + i * st; } } for (let s = st / 2; s > T * T / n / 400; s /= 2) for (const t of [bt - s, bt + s]) { const v = pow(t, a, z); if (v > best) { best = v; bt = t; } } return [bt, best]; };
      let bpm = peaks[0][0];
      /* slow or twice as fast? twice, when the quarter beats are as busy as only half beats are */
      for (const m of [2, .5]) { const o = peaks[0][0] * m; if (o < 78 || o > 176) continue; const s = m === 2 ? peaks[0][0] : o, T = FPS * 60 / s, q = eighth(D, T, a, z); if (m === 2 ? q > .5 || backbeat(flux, D, T, a, z) : q < .3 && !backbeat(flux, D, T, a, z)) bpm = o; }
      let [T] = fineT(bpm);
      const best = track(D, T, a, z), line = fitLine(best, T), Dm = soft(D), val = f => at(Dm, f); let qs = 0, qd = 0, N = 0; const T1 = T;
      const lineAt = (T, ph) => { let s = 0, c = 0; for (let f = ph; f <= z; f += T) if (f >= a) { s += val(f); c++; } return s / Math.max(1, c); };
      let ph = phase(D, T, a, z); qs = lineAt(T, ph); for (const f of best) { qd += val(f); N++; } qd /= Math.max(1, N);
      /* the straight line may be a hair wrong; also try the line through the tracked beats */
      if (line && Math.abs(line.T / T - 1) < .01) { const p2 = phase(D, line.T, a, z), q2 = lineAt(line.T, p2); if (q2 > qs * 1.03) { T = line.T; ph = p2; qs = q2; } }
      let mean = 0; for (let f = a; f <= z; f++) mean += Dm[f]; mean = mean / n + 1e-6;
      const off = drift(D, T, ph, a, z), steady = qs >= .93 * qd || qs >= .8 * qd && off.max < .03 || qs >= .6 * qd && off.max < .012 && qs > 2.5 * mean, o = { a: a / FPS, z: z / FPS, steady, q: [qs / mean, qd / mean], off: off.max };
      if (steady) { let b = 60 * FPS / T; const r = Math.round(b), err = Math.abs(60 / b - 60 / r) * (n / T); if (err < .012) { b = r; T = 60 * FPS / b; ph = phase(D, T, a, z); } o.bpm = b; o.t = ph / FPS - LAG; o.warp = null; o.fit = qs / mean; const sh = exact(fine, o.t, 60 / b, o.a, o.z, 8); o.t += sh; }
      else {
        /* the players breathe: follow them, smoothed over two bars */
        const B = best.slice(); while (B.length > 4 && val(B[0]) < mean) B.shift(); const s = smooth(B, D, Math.max(4, Math.round(5 * .5 / (T / FPS)))), tt = s.map(f => f / FPS - LAG); const l2 = fitLine(s, T1); o.bpm = 60 * FPS / l2.T; o.t = tt[0]; o.warp = tt; let q = 0; for (const f of s) q += val(f); o.fit = q / s.length / mean;
        const sh = exactW(fine, tt); for (let i = 0; i < tt.length; i++) tt[i] += sh; o.t = tt[0]; let mx = 0; for (let i = 8; i < tt.length; i++) mx = Math.max(mx, Math.abs((tt[i] - tt[i - 8]) / 8 * o.bpm / 60 - 1)); o.bend = mx;
      }
      return o;
    }
    const soft = D => { const o = new Float32Array(D.length); for (let i = 1; i < D.length - 1; i++) o[i] = Math.max(D[i], .85 * D[i - 1], .85 * D[i + 1]); return o; };
    /* how much happens on the quarters of a beat, against its half and whole */
    function eighth(D, T, a, z) { const ph = phase(D, T, a, z), s = [0, 0, 0, 0], M = soft(D); let n = 0; for (let f = ph; f + T <= z; f += T) { for (let k = 0; k < 4; k++) s[k] += at(M, f + k * T / 4); n++; } const on = Math.max(s[0], s[2]) + 1e-6; return (s[1] + s[3]) / 2 / on; }
    /* a snare on every beat of the slow count, and none between: the song is counted twice as fast */
    function backbeat(flux, D, T, a, z) { const ph = phase(D, T, a, z), s = [0, 0, 0, 0], l = [0, 0, 0, 0]; for (let f = ph; f + 2 * T <= z; f += 2 * T) for (let k = 0; k < 4; k++) { let v = 0, w = 0; for (let d = -1; d <= 1; d++) { const i = Math.round(f + k * T / 2) + d; if (i >= 0) { v = Math.max(v, Math.min(flux[i * NB + 2], flux[i * NB + 3])); w = Math.max(w, flux[i * NB]); } } s[k] += v; l[k] += w; } const lm = Math.max(...l) + 1e-6; for (let i = 0; i < 4; i++) s[i] *= 1 - .95 * l[i] / lm; const k = s[0] + s[2] > s[1] + s[3] ? 0 : 1, u = Math.min(s[k], s[k + 2]), w = Math.max(s[k], s[k + 2]), o = (s[1 - k] + s[3 - k]) / 2; return u > .7 * w && u > 1.7 * o; }
    function phase(D, T, a, z) { const M = soft(D), N = 48; let best = -1, bp = 0; for (let i = 0; i < N; i++) { const p = i * T / N; let s = 0; for (let f = a - (a % T) + p; f <= z; f += T) if (f >= a) s += at(M, f) + .35 * at(M, f + T / 2) + .12 * (at(M, f + T / 4) + at(M, f + 3 * T / 4)); if (s > best) { best = s; bp = a - (a % T) + p; } } let p = bp, st = T / N; for (let r = 0; r < 4; r++) { st /= 2; for (const q of [bp - st, bp + st]) { let s = 0; for (let f = q; f <= z; f += T) if (f >= a) s += at(D, f) + .35 * at(D, f + T / 2); if (s > best * 1.0001 && r > 1) { p = q; best = s; } } } while (p < a - T / 4) p += T; return p; }
    /* dynamic programming (Ellis 2007): the row of beats that hits the most attacks and keeps its steps even */
    function track(D, T, a, z) {
      const n = z - a + 1, C = new Float32Array(n), B = new Int32Array(n), d0 = Math.round(T * .55), d1 = Math.round(T * 1.8), pen = new Float32Array(d1 + 1); let sd = 0; for (let f = a; f <= z; f++) sd += D[f] * D[f]; sd = Math.sqrt(sd / n) + 1e-6; for (let d = d0; d <= d1; d++) { const l = Math.log(d / T); pen[d] = -90 * l * l; }
      for (let i = 0; i < n; i++) { let v = -1e9, k = -1; for (let d = d0; d <= d1 && d <= i; d++) { const s = C[i - d] + pen[d]; if (s > v) { v = s; k = i - d; } } const own = D[a + i] / sd + .5 * ((D[a + i - 1] || 0) + (D[a + i + 1] || 0)) / sd; if (v > 0) { C[i] = v + own; B[i] = k; } else { C[i] = own; B[i] = -1; } }
      let e = n - 1; for (let i = Math.max(0, n - d1); i < n; i++) if (C[i] > C[e]) e = i; const o = []; while (e >= 0) { o.push(e + a); e = B[e]; } return o.reverse();
    }
    function fitLine(b, T0) { const n = b.length; if (n < 8) return null; const w = new Float32Array(n).fill(1); let T = T0, c = b[0]; for (let it = 0; it < 6; it++) { let sw = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (let i = 0; i < n; i++) { sw += w[i]; sx += w[i] * i; sy += w[i] * b[i]; xx += w[i] * i * i; xy += w[i] * i * b[i]; } T = (sw * xy - sx * sy) / (sw * xx - sx * sx); c = (sy - T * sx) / sw; for (let i = 0; i < n; i++) { const r = Math.abs(b[i] - c - T * i); w[i] = 1 / (1 + Math.pow(r / 2, 2)); } } return { T, c }; }
    /* how far the song wanders from the straight line: the place of the attacks in windows of 24 beats */
    function drift(D, T, ph, a, z) { let max = 0, d = 0; const W = 24 * T, out = []; for (let s = ph; s + W <= z; s += W / 2) { let bv = -1, bd = d; for (let q = d - T / 8; q <= d + T / 8; q += .5) { let v = 0; for (let f = s + q; f < s + W; f += T) v += at(D, f) + .5 * at(D, f + T / 2) + .2 * (at(D, f + T / 4) + at(D, f + T * .75)); v *= 1 - .04 * Math.abs(q - d); if (v > bv) { bv = v; bd = q; } } d = bd; out.push(d / FPS); } if (out.length) { const m = quant(out, .5); for (const v of out) max = Math.max(max, Math.abs(v - m)); } return { max, out }; }
    function smooth(b, D, R) {
      /* a straight line through the 2R + 1 beats around each beat, the clear ones count more */
      const n = b.length, o = []; for (let i = 0; i < n; i++) { let sw = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) { const u = (j - i) / (R + 1), w = (1 - u * u) * (1 - u * u) * (.15 + Math.min(3, D[Math.round(b[j])] || 0)), y = b[j]; sw += w; sx += w * (j - i); sy += w * y; xx += w * (j - i) * (j - i); xy += w * (j - i) * y; } const k = sw * xx - sx * sx; o.push(k > 1e-6 ? (sy * xx - sx * xy) / k : sy / sw); } return o;
    }
    /* folds the fine curve over all beats and looks for the start of the attack near the place found so far. at most `lim` hundredths of a second away */
    const FQ = SR / 64, EARLY = -.0020;
    function edgeOf(h, R) { let m = 0, k = R; const s = h.map((v, i) => (h[Math.max(0, i - 1)] + 2 * v + h[Math.min(h.length - 1, i + 1)]) / 4); for (let i = 0; i < s.length; i++) { const w = s[i] * (1 - .35 * Math.abs(i - R) / R); if (w > m) { m = w; k = i; } } const lo = quant(s, .3); let i = k; while (i > 0 && s[i - 1] > lo + (s[k] - lo) * .5) i--; const p = i > 0 ? i - (s[i] - lo - (s[k] - lo) * .5) / Math.max(1e-6, s[i] - s[i - 1]) : i; return (p - R) / FQ + 1.5 / FQ - EARLY; }
    function exact(fine, t, T, a, z) { const R = Math.round(Math.min(.045, T / 9) * FQ), h = new Array(2 * R + 1).fill(0); for (let k = Math.ceil((a - t) / T); t + k * T < z; k++) for (const [o, w] of [[0, 1], [.5, .4]]) { const c = (t + (k + o) * T) * FQ; for (let i = -R; i <= R; i++) h[i + R] += w * at(fine, c + i); } return edgeOf(h, R); }
    function exactW(fine, tt) { const R = Math.round(.045 * FQ), h = new Array(2 * R + 1).fill(0); for (const t of tt) for (let i = -R; i <= R; i++) h[i + R] += at(fine, t * FQ + i); return edgeOf(h, R); }

    /* ---- step 3: what the game needs, for the tempo and the bar line that the player has settled on. Quick, may be called on every tap */
    /* o: { mul: 1 | 2 | .5, beat: move the bar line by so many beats, half: and by half a beat, ms: move everything, max: most seconds, whole } */
    function plan(an, o) {
      o = o || {}; const mul = o.mul || 1, bpm = an.bpm * mul, T = 60 / bpm, ms = (o.ms || 0) / 1000, F = an.F, W = an.warp, fl = an.flux; if (!an.bpm) return null;
      /* seconds in the file of beat i (of the tempo found, not of the tempo chosen) */
      const T1 = 60 / an.bpm, raw = W ? i => { const n = W.length - 1; if (i <= 0) return W[0] + i * T1; if (i >= n) return W[n] + (i - n) * T1; const k = Math.floor(i); return W[k] + (W[k + 1] - W[k]) * (i - k); } : i => an.t + i * T1;
      const pk = (b, t) => { const c = (t + LAG) * FPS, i = Math.round(c); let v = 0; for (let d = -1; d <= 1; d++) { const j = i + d; if (j < 0 || j >= F) continue; const q = fl[j * NB + b] * (1 - .12 * Math.abs(j - c)); if (q > v) v = q; } return v; };
      /* ---- where the bar begins: eight half beats, eight guesses */
      const t0 = i => raw(i / mul), nB = Math.floor((an.z - an.t) / T), first = -Math.floor(Math.max(0, an.t - an.a) / T + .15), S = [], ref = []; for (let b = 0; b < NB; b++) { const v = []; for (let j = first * 2; j < nB * 2; j++) v.push(pk(b, t0(j / 2))); S.push(v); ref.push(quant(v, .9) + 1e-6); }
      const M = S[0].length, E = v => (v - 0) , kick = [], snare = [], all = []; for (let j = 0; j < M; j++) { const n = b => Math.min(1.4, S[b][j] / ref[b]); kick.push(n(0)); snare.push(Math.sqrt(n(2) * n(3)) * (1 - .35 * n(0))); all.push(.5 * n(0) + .3 * n(1) + .3 * n(2) + .3 * n(3) + .1 * n(4)); }
      const hop = 1024 / SR, chro = (a, t0, t1, src) => { const i0 = Math.max(0, Math.round(t0 / hop)), i1 = Math.min(an.K - 1, Math.max(i0, Math.round(t1 / hop))); for (let k = i0; k <= i1; k++) for (let p = 0; p < 12; p++) a[p] += src[k * 12 + p]; let s = 0; for (const v of a) s += v * v; s = Math.sqrt(s) + 1e-9; for (let p = 0; p < 12; p++) a[p] /= s; return a; }, cos = (a, b) => { let s = 0; for (let p = 0; p < a.length; p++) s += a[p] * b[p]; return s; };
      const H1 = [], B1 = []; for (let j = 0; j < M; j++) { const t = t0(first + j / 2), u = t0(first + j / 2 + .5); H1.push(chro(new Float32Array(12), t + .03, u, an.chr)); B1.push(chro(new Float32Array(12), t + .03, u, an.bas)); }
      const chg = H1.map((v, j) => j < 2 || j > M - 2 ? 0 : (1 - cos(H1[j - 1], v)) * .5 + (1 - cos(H1[j - 2], H1[Math.min(M - 1, j + 1)])) * .5 + .7 * (1 - cos(B1[j - 1], v === v ? B1[j] : v)) * .5 + .7 * (1 - cos(B1[j - 2], B1[Math.min(M - 1, j + 1)])) * .5);
      /* how much the song changes around each beat: the 8 beats before against the 8 after */
      const nb = M >> 1, V = []; for (let i = 0; i < nb; i++) { const a = Math.max(0, Math.round((t0(first + i)) * FPS)), z = Math.min(F - 1, Math.round(t0(first + i + 1) * FPS)); let e = 0, l = 0, n = 0; const q = [0, 0, 0, 0, 0]; for (let f = a; f < z; f++) { e += an.en[f] * an.en[f]; l += an.low[f] * an.low[f]; for (let b = 0; b < NB; b++) q[b] += fl[f * NB + b]; n++; } n = n || 1; V.push([Math.log10(1e-5 + e / n) * .55, Math.log10(1e-6 + l / n) * .35, ...q.map((v, b) => v / n / ref[b] * 3), ...Array.from(H1[2 * i], (v, p) => (v + H1[2 * i + 1][p]) * .4)]); }
      const mv = (a, z) => { const o = new Float32Array(V[0] ? V[0].length : 1); a = Math.max(0, a); z = Math.min(nb, z); for (let i = a; i < z; i++) for (let d = 0; d < o.length; d++) o[d] += V[i][d] / (z - a); return o; }, nov = []; for (let i = 0; i < nb; i++) { if (i < 8 || i > nb - 8) { nov.push(0); continue; } let s = 0; for (const w of [4, 8, 16]) { const a = mv(i - w, i), b = mv(i, i + w); let d = 0; for (let k = 0; k < a.length; k++) d += (a[k] - b[k]) * (a[k] - b[k]); s += Math.sqrt(d) * w / 9; } nov.push(s / 3); }
      const prof = (v, m) => { const s = new Float32Array(m), c = new Float32Array(m); for (let j = 0; j < v.length; j++) { s[j % m] += v[j]; c[j % m]++; } let me = 0; for (let k = 0; k < m; k++) { s[k] /= c[k] || 1; me += s[k] / m; } for (let k = 0; k < m; k++) s[k] = s[k] / (me + 1e-6) - 1; return s; };
      const pK = prof(kick, 8), pS = prof(snare, 8), pA = prof(all, 8), pC = prof(chg, 8), P = v => v, score = []; for (let s = 0; s < 8; s++) { const g = (p, k) => p[(k + s) % 8]; score.push(.9 * g(pK, 0) + .35 * g(pK, 4) - .25 * (g(pK, 2) + g(pK, 6)) + Math.max(.55 * (g(pS, 2) + g(pS, 6)) - .45 * (g(pS, 0) + g(pS, 4)), .7 * g(pS, 4) - .5 * g(pS, 0) - .3 * (g(pS, 2) + g(pS, 6))) + 1.1 * g(pC, 0) + .25 * g(pC, 4) - .35 * (g(pC, 2) + g(pC, 6)) + (s & 1 && mul !== .5 ? -.5 : 0) + .7 * (g(pA, 0) + g(pA, 2) + g(pA, 4) + g(pA, 6)) / 2); }
      /* sections change on the first beat of a phrase of 16; the peaks of the change curve vote with the square of their height */
      const n16 = new Float32Array(16); { const m = quant(nov, .5); for (let i = 1; i < nb - 1; i++) if (nov[i] >= nov[i - 1] && nov[i] >= nov[i + 1]) n16[i % 16] += Math.pow(clamp(nov[i] / (m + 1e-6) - 1, 0, 1.6), 1.6); } let sn = 1e-6; for (const v of n16) sn += v; const w0 = Math.max(0, -first); n16[w0 % 16] += .22 * sn; n16[(w0 + 8) % 16] += .08 * sn; sn *= 1.3;   // most songs begin on the first beat of a phrase
      let off = 0, bs = -1e9, half = 0; for (let s = 0; s < 8; s++) for (let q = 0; q < 4; q++) { const i = (s >> 1) + 4 * q, v = score[s] + (s & 1 ? 0 : 2.2 * n16[i] / sn + .5 * (n16[(i + 8) % 16]) / sn) + (s & 1 ? 0 : 2 * (n16[s >> 1] + n16[(s >> 1) + 4] + n16[(s >> 1) + 8] + n16[(s >> 1) + 12]) / sn * .8); if (v > bs + 1e-9) { bs = v; off = i; half = s & 1; } }
      const conf = score.filter((v, i) => !(i & 1)).sort((a, b) => b - a); let zero = first + off + half / 2 + (o.half ? .5 : 0) + (o.beat || 0); while (zero - 16 >= first - .01) zero -= 16; while (t0(zero) < an.a - .3 * T) zero += 4;
      /* ---- the whole song in units of 16 beats */
      const bt = i => t0(zero + i) + ms, room = Math.floor(((an.z - ms - bt(0)) / T + 1) / 16 + .02), U = []; if (room < 1) return null;
      for (let u = 0; u < room; u++) { const a = Math.round(bt(u * 16) * FPS), z = Math.min(F, Math.round(bt(u * 16 + 16) * FPS)); let e = 0, l = 0, d = 0, n = 0; for (let f = Math.max(0, a); f < z; f++) { e += an.en[f] * an.en[f]; l += an.low[f] * an.low[f]; for (let b = 0; b < NB; b++) d += fl[f * NB + b] / ref[b] / NB; n++; } n = n || 1; const i = zero - first + u * 16, m = mv(Math.round(i), Math.round(i + 16)); U.push({ db: 10 * Math.log10(1e-5 + e / n), low: 10 * Math.log10(1e-6 + l / n), den: d / n, v: m }); }
      const nz = k => { const a = U.map(u => u[k]), hi = quant(a, .95), lo = Math.min(...a), r = Math.max(k === 'den' ? hi * .25 : 5, hi - lo); return a.map(v => clamp(1 - (hi - v) / r, 0, 1)); }, n1 = nz('db'), n2 = nz('den'), n3 = nz('low'); U.forEach((u, i) => { u.e = .78 * n1[i] + .1 * n2[i] + .12 * n3[i]; });
      /* ---- which part is played */
      const most = o.max || (o.whole ? 300 : 150), fitU = Math.max(1, Math.floor((most - 2) / T / 16)); let u0 = 0, n = Math.min(room, fitU); const kinds = label(U);
      let from = 0, till = room; if (W && an.bend > .06 && !o.whole) { /* the steadiest stretch */ const ok = U.map((_, u) => { let m = 0; for (let i = u * 16; i + 8 <= u * 16 + 16; i += 4) m = Math.max(m, Math.abs((bt(i + 8) - bt(i)) / 8 / T - 1)); return m; }); let best = [0, 0], a = -1; ok.concat(9).forEach((m, u) => { if (m < .06) { if (a < 0) a = u; } else { if (a >= 0 && u - a > best[1] - best[0]) best = [a, u]; a = -1; } }); if ((best[1] - best[0]) * 16 * T >= 28) { [from, till] = best; } }
      if (till - from > fitU || from) { let bv = -1e9; const top = Math.min(fitU, till - from); for (let m = Math.max(1, Math.ceil(top * .8), top - 3); m <= top; m++) for (let u = from; u + m <= till; u++) { let v = 0; for (let i = u; i < u + m; i++) v += kinds[i] === 'chorus' ? 1.15 : .4 + .2 * U[i].e; const cut = i => i <= 0 || i >= room || kinds[i] !== kinds[i - 1]; v += (cut(u) ? .7 : 0) + (u === 0 ? .5 : 0) + (kinds[u] !== 'chorus' ? .8 : 0) + (cut(u + m) ? .6 : 0) + (kinds[u + m - 1] === 'chorus' || kinds[u + m - 1] === 'outro' ? .5 : 0); if (v > bv) { bv = v; u0 = u; n = m; } } }
      const Z = u0 * 16, beats = n * 16, b0 = i => bt(Z + i), end = b0(beats), natural = an.dur - end < 6 && u0 + n >= room, part = U.slice(u0, u0 + n), secs = [], K = label(part); part.forEach((u, i) => { const l = secs[secs.length - 1], far = l && l.kind === K[i] && l.n < (K[i] === 'chorus' ? 32 : 32); if (far) { l.n += 16; l.s += u.e; } else secs.push({ at: i * 16, n: 16, kind: K[i], s: u.e }); });
      const emax = Math.max(...secs.map(s => s.s / (s.n / 16))); for (const s of secs) { const e = s.s / (s.n / 16) / (emax || 1); const [lo, hi] = { intro: [.35, .5], verse: [.48, .65], pre: [.62, .75], chorus: [.88, 1], break: [.4, .62], bridge: [.5, .7], outro: [.5, .75] }[s.kind]; s.e = Math.round(100 * (lo + (hi - lo) * clamp((e - .25) / .75, 0, 1))) / 100; delete s.s; }
      const grid = grids(an, b0, beats, T, secs), hits = Array.from(grid.k + grid.s).filter(c => c === 'x').length / beats + Array.from(grid.m).filter(c => c >= 'a').length / beats * .5;
      const h = clamp(hits - 2.1, -1, 1) * .6, d = bpm - 96, lv = [clamp(Math.round(1.2 + d / 21 + h), 1, 5), 0, 0]; lv[1] = clamp(Math.round(3 + d / 16 + h), lv[0] + 1, 8); lv[2] = clamp(Math.round(5.3 + d / 13.5 + h), lv[1] + 1, 10);
      let warp = null; if (W) { warp = []; for (let i = -4; i <= beats + 8; i += 4) warp.push(Math.round((b0(i) - b0(0) - i * T) * 1e5) / 1e5); }
      const rest = natural ? Math.max(0, an.dur - end) : 0, tail = natural ? clamp(rest, .8, 3.2) : 1.8, warn = []; if (an.fit < 2.6) warn.push('weak'); if (W && (an.bend > .06)) warn.push('drift');
      const out = Math.round(bpm * 10) / 10; return { bpm: out, beats, len: Math.round((beats * 60 / out + tail) * 1000) / 1000, secs, grid, lv, root: key(an, b0(0), end), cut: { t0: b0(0), spb: T, beats, tail, natural, warp }, all: { at: Z, units: room, kinds, e: U.map(u => Math.round(u.e * 100) / 100), dur: an.dur, t0: bt(0) }, long: room > fitU || Math.max(0, an.z - an.a) > 150, fit: an.fit, conf: conf[0] - conf[1], warn };
    }
    const src = (c, i) => { let d = 0; if (c.warp) { const w = c.warp, j = clamp(i / 4 + 1, 0, w.length - 1.0001), k = Math.floor(j); d = w[k] + (w[k + 1] - w[k]) * (j - k); } return c.t0 + i * c.spb + d; };
    /* names for the units: the loud and busy ones are choruses, what leads up to them is a pre, what falls away a break */
    function label(U) {
      const n = U.length, e = U.map(u => u.e), k = new Array(n).fill('verse'); if (n === 1) return ['chorus']; const s = e.slice().sort((a, b) => b - a), thr = Math.max(s[0] - .13, s[Math.min(n - 1, Math.max(0, Math.round(n * .5) - 1))]); for (let i = 0; i < n; i++) if (e[i] >= thr) k[i] = 'chorus';
      if (n > 3 && k[0] === 'chorus') k[0] = 'verse'; for (let i = 1; i < n - 1; i++) if (k[i] !== 'chorus' && k[i - 1] === 'chorus' && k[i + 1] === 'chorus' && e[i] > thr - .06) k[i] = 'chorus';
      const c0 = k.indexOf('chorus'), c1 = k.lastIndexOf('chorus'); if (n > 3 && c0 !== 0) k[0] = 'intro'; for (let i = 1; i < n; i++) if (k[i] !== 'chorus') { if (k[i + 1] === 'chorus' && k[i - 1] !== 'chorus' && e[i] >= (e[i - 1] || 0) - .03) k[i] = 'pre'; else if (i > c1) k[i] = i === n - 1 ? 'outro' : 'break'; else if (i > c0 && e[i] < thr - .25) k[i] = 'break'; }
      if (n > 4 && k[1] === 'chorus' && k[2] !== 'chorus' && c1 > 1) k[1] = 'verse'; if (n > 4 && k[n - 1] === 'chorus' && k[n - 2] === 'chorus' && k[n - 3] === 'chorus' && e[n - 1] < Math.max(e[n - 2], e[n - 3]) - .04) k[n - 1] = 'outro'; return k;
    }
    /* the player's sounds are tuned to the song: the root of the major key whose five main notes fit best */
    function key(an, a, z) { const c = new Float32Array(12), d = new Float32Array(12); let sc = 0, sd = 0; for (let k = Math.max(0, Math.round(a * SR / 1024)); k < Math.min(an.K, z * SR / 1024); k++) for (let p = 0; p < 12; p++) { const u = an.chr[k * 12 + p], v = an.bas[k * 12 + p]; c[p] += u; d[p] += v; sc += u; sd += v; } const c0 = c.slice(); for (let p = 0; p < 12; p++) c[p] = Math.max(0, c0[p] - .45 * c0[(p + 5) % 12]); let b = 0, bv = -1; for (let r = 0; r < 12; r++) { let v = 0; [0, 2, 4, 7, 9].forEach((d, i) => v += c[(r + d) % 12] * [1.1, .95, 1, 1.05, 1.05][i]); v += .45 * (c[(r + 5) % 12] + c[(r + 11) % 12]); const q = i => d[(r + i) % 12]; v = v / (sc + 1e-9) + .15 * (q(0) + .8 * q(9) + .8 * q(5) + .7 * q(7) + .3 * q(2)) / (sd + 1e-9); if (v > bv) { bv = v; b = r; } } return b; }
    /* ---- four rows of 16ths */
    function grids(an, b0, beats, T, secs) {
      const N = beats * 4, F = an.F, fl = an.flux, ct = i => (b0(i / 4) + LAG) * FPS;
      /* peaks of a band go to the 16th that they are nearest to */
      const row = f => { const v = new Float32Array(N), c = (i) => f(i); let i = 0; for (let n = 0; n < N; n++) { const t = ct(n), h = (ct(n + 1) - t) / 2, a = Math.max(1, Math.ceil(t - h * .8)), z = Math.min(F - 2, Math.floor(t + h * .8)); for (i = a; i <= z; i++) { const x = c(i); if (x > c(i - 1) && x >= c(i + 1)) v[n] = Math.max(v[n], x * (1 - .35 * Math.abs(i - t) / h)); } } return v; };
      const g = b => i => fl[i * NB + b], R = [0, 1, 2, 3, 4].map(b => row(g(b))), rel = v => { const nz = Array.from(v).filter(x => x > 0), q = quant(nz, .92) + 1e-6; return v.map(x => x / q); }, [L, B, M, U, H] = R.map(rel);
      const every = (v, i) => { let s = 0, c = 0; for (const d of [-64, -48, -32, -16, 16, 32, 48, 64]) if (i + d >= 0 && i + d < N) { s += Math.min(1, v[i + d]); c++; } return c ? s / c : v[i]; };
      const put = (v, x, o, w) => { let s = ''; for (let i = 0; i < N; i++) { const q = (.7 * v[i] + .3 * every(v, i)) * w(i) * (v[i] > .08 ? 1 : 0); s += q > x ? 'x' : q > o ? 'o' : '.'; } return s; };
      const sn = L.map((_, i) => Math.sqrt(Math.min(1.5, M[i]) * Math.min(1.5, U[i])) * (1 - .45 * Math.min(1, L[i])));
      const k = put(L, .58, .44, i => i % 4 === 0 ? 1.12 : i % 2 ? .8 : .93), s = put(rel(sn), .56, .42, i => i % 8 === 4 ? 1.2 : i % 4 === 0 ? .8 : .92), h = put(H, .5, .26, i => i % 2 ? .85 : 1);
      return { k, s, h, m: lead(an, b0, N, T, secs, { L, B, M, U }) };
    }
    /* the lead: the strongest line through the pitches (Viterbi), notes begin where the pitch changes or is struck again; only the clearest ones stay */
    function lead(an, b0, N, T, secs, on) {
      const hop = 1024 / SR, X = new Float32Array(N * NP), R = NP + 1; for (let n = 0; n < N; n++) { const t = b0(n / 4), u = b0((n + 1) / 4), a = Math.max(0, Math.round((t + .015) / hop)), z = Math.min(an.K - 1, Math.max(a, Math.round((u - .01) / hop))); let c = 0; for (let k = a; k <= z; k++, c++) for (let p = 0; p < NP; p++) X[n * NP + p] += an.pit[k * NP + p]; if (c) for (let p = 0; p < NP; p++) X[n * NP + p] /= c; }
      const tops = []; for (let n = 0; n < N; n++) { let m = 0; for (let p = 0; p < NP; p++) m = Math.max(m, X[n * NP + p]); tops.push(m); } const ref = quant(tops, .7) + 1; for (let i = 0; i < X.length; i++) X[i] /= ref;
      /* leads lie in the middle of the voice; higher ones stand out more */
      const wt = Array.from({ length: NP }, (_, p) => Math.exp(-.5 * Math.pow((p + P0 - 72) / 11, 2))), C = new Float32Array(N * R).fill(-1e9), P = new Int16Array(N * R), hit = n => Math.min(1.2, .6 * on.M[n] + .4 * on.B[n] + .3 * on.U[n]);
      for (let n = 0; n < N; n++) for (let p = 0; p < R; p++) { const e = p === NP ? .42 : X[n * NP + p] * wt[p]; if (!n) { C[p] = e; continue; } let b = -1e9, bi = 0; for (let q = 0; q < R; q++) { const j = p === q ? 0 : p === NP || q === NP ? .28 : .3 + .018 * Math.abs(p - q) - .2 * Math.min(1, hit(n)), v = C[(n - 1) * R + q] - j; if (v > b) { b = v; bi = q; } } C[n * R + p] = b + e; P[n * R + p] = bi; }
      const path = new Int16Array(N); let b = 0; for (let p = 0; p < R; p++) if (C[(N - 1) * R + p] > C[(N - 1) * R + b]) b = p; for (let n = N - 1; n >= 0; n--) { path[n] = b; b = P[n * R + b]; }
      const notes = []; for (let n = 0; n < N; n++) { const p = path[n]; if (p === NP) continue; const l = notes[notes.length - 1], again = l && l.at + l.n === n && l.p === p && !(hit(n) > .62 && X[n * NP + p] > X[(n - 1) * NP + p] * 1.04 && n - l.at > 1); if (again) l.n++; else notes.push({ at: n, n: 1, p, w: X[n * NP + p] * wt[p] + .8 * hit(n) + (n % 4 === 0 ? .35 : n % 2 === 0 ? .15 : 0) }); }
      /* at most about six notes in a bar, more in a chorus */
      const bars = {}; for (const q of notes) (bars[q.at >> 4] = bars[q.at >> 4] || []).push(q); const keep = []; for (const k in bars) { let e = .6; for (const s of secs) if (s.at <= k * 4) e = s.e; const m = Math.round((e > .8 ? 7 : e > .55 ? 6 : 5) * clamp(T / .48, .72, 1.25)); keep.push(...bars[k].sort((x, y) => y.w - x.w).slice(0, m).filter(q => q.w > .5)); } keep.sort((x, y) => x.at - y.at);
      const ps = keep.map(q => q.p), lo = quant(ps, .03), hi = quant(ps, .97), out = new Array(N).fill('.'), sp = Math.max(1, (hi - lo) / 25); keep.forEach((q, i) => { const to = Math.min(i + 1 < keep.length ? keep[i + 1].at : N, q.at + q.n, q.at + 12); out[q.at] = String.fromCharCode(97 + clamp(Math.round((q.p - lo) / sp), 0, 25)); for (let j = q.at + 1; j < to; j++) out[j] = '-'; }); return out.join('');
    }

    return { steps, SR, FPS, plan, src, analyse(x, say) { const it = steps(x); let r = it.next(); while (!r.done) { if (say) say(r.value); r = it.next(); } return r.value; } };
  };
  DN.Beat = make(); DN.Beat.make = make;
})(typeof globalThis !== 'undefined' ? globalThis : window);
/* ==== src/core/20-chart-bubble.js ==== */
/* Charts for the mode "bubble": circles in small figures that the eye can foresee (lines, arcs, waves, zigzags, left and right in turn), quiet slides on held notes with a pause after them.
   Lengths are measured in the shorter side of the field, so circles stay round: a point (x, y) of the field lies at (x * c.sx, y * c.sy). Times, numbers and groups never depend on the shape of the field, places do. */
(function () {
  'use strict';
  const DN = globalThis.DN, C = DN.Chart = DN.Chart || {}, r4 = v => Math.round(v * 1e4) / 1e4, TAU = 6.28319;
  /* a figure: place of the note k when it lies d along the way (s = one step); the first one is at 0, 0 */
  const FIG = {
    line: d => [d, 0],
    arc: (d, k, s) => { const q = s * 1.75; return [q * Math.sin(d / q), q * (1 - Math.cos(d / q))]; },
    ring: (d, k, s) => { const q = s * 1.08; return [q * Math.sin(d / q), q * (1 - Math.cos(d / q))]; },
    wave: (d, k, s) => [d * .86, s * .42 * Math.sin(d / s * 1.571)],
    zig: (d, k, s) => [d * .62, k & 1 ? s * .8 : 0],
    step: (d, k, s) => [(k + 1 >> 1) * s, (k >> 1) * s],                       // one across, one down, one across
    sides: (d, k, s, w) => [k & 1 ? w : 0, k * s * .56],                       // left and right in turn: one for each thumb
  };
  const KIND = [['line', 'arc', 'sides', 'arc'], ['arc', 'zig', 'line', 'sides', 'wave', 'ring'], ['ring', 'zig', 'wave', 'step', 'arc', 'sides', 'line']];
  C.bubble = (c, seed, o) => {
    const { song, lv, mod } = c, L = C.LIMITS.bubble, s16 = 15 / song.bpm, a = DN.clamp(o.aspect || 1, .5, 3), W = c.sx = Math.max(1, a), H = c.sy = Math.max(1, 1 / a), wide = W >= 1.35;
    const R = [.122, .112, .1][lv], pre = [1.7, 1.45, 1.15][lv]; c.aspect = a; c.r = R * (mod.small ? .72 : 1); c.hit = R * (mod.small ? 1.35 : 1.62); c.ball = R * (mod.small ? 1.7 : 1.95); c.pre = pre / (mod.fast || 1);   // circle as drawn, reach of a finger, reach while following the ball, seconds a circle is seen before its time
    const rows = C.rhythm(song, { lv, avg: L.avg[lv], peak: L.peak[lv], gap: L.gap[lv], apart: [9, 6, 5][lv], long: [6, 4, 3][lv], min: [.7, .6, .45][lv], rest: [6, 4, 3][lv] + (s16 < .11 ? 1 : 0), under: null });
    /* groups: a bar (two on easy), cut in the middle when it is full, and after each slide */
    const G = []; let g = null; { const bar = q => q.s >> (lv ? 4 : 5), n = {}; for (const q of rows) n[bar(q)] = (n[bar(q)] || 0) + 1; for (const q of rows) { const b = bar(q), id = b * 2 + (n[b] > 5 && q.s % 16 >= 8 ? 1 : 0); if (!g || g.id !== id || g.q[g.q.length - 1].hold) G.push(g = { id, b, sec: q.sec, q: [] }); g.q.push(q); } }
    const m = R * 1.25, x0 = m, x1 = W - m, y0 = m, y1 = H - m, inside = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const notes = [], seen = [], mem = {}; let px = W / 2, py = H / 2, dir = 0, pt = -9;
    /* nothing may lie closer than `far` to another circle that is on the screen at the same time */
    const clear = (x, y, t, far) => { for (let i = seen.length - 1; i >= 0; i--) { const q = seen[i]; if (t - q.t > pre + .05) { if (t - q.t > 8) break; continue; } const dx = x - q.x, dy = y - q.y; if (dx * dx + dy * dy < far * far) return false; } return true; };
    const room = (x, y, t) => { let d = 9; for (let i = seen.length - 1; i >= 0; i--) { const q = seen[i]; if (t - q.t > pre + .05) { if (t - q.t > 8) break; continue; } d = Math.min(d, Math.hypot(x - q.x, y - q.y)); } return d; };
    G.forEach((g, gi) => {
      const T = g.q.map(q => C.time(song, q.s)), n = g.q.length, sec = Math.round(g.sec.at / 4), ph = g.b * (lv ? 1 : 2) - sec & 3, half = g.id & 1, form = ph === 2 ? 'B' : 'A', key = g.sec.kind + form + half + (g.q[0].s & 15) + '.' + Math.min(n, 4), r = DN.rng(seed + '|' + g.sec.kind + '|' + form + half), kinds = KIND[lv];
      let kind = r.pick(kinds); if (wide && r() < .45) kind = 'sides'; if (n < 3 && kind !== 'sides') kind = 'line'; const turned = ph === 1 || ph === 3 && lv === 2, was = mem[key], a0 = r() * TAU, wait = T[0] - pt;
      let gaps = 9; for (let i = 1; i < n; i++) gaps = Math.min(gaps, T[i] - T[i - 1]);
      const run = [0]; for (let i = 1; i < n; i++) run.push(run[i - 1] + DN.clamp((T[i] - T[i - 1]) / gaps, 1, 1.3));     // equal times, equal steps; a longer wait makes a slightly longer step
      const lim = pt < 0 ? 9 : DN.clamp(1.7 * wait, 2.3 * R, .95), like = pt < 0 ? 0 : DN.clamp(.55 * wait, 2.2 * R, .5), goal = wide ? W * (gi & 1 ? .73 : .27) : W / 2; let best = null, bc = 1e9;
      const starts = []; for (let i = 0; i < 12; i++) for (const d of [2.2 * R, like * 1.05, like * 1.5]) starts.push([px + Math.cos(i * TAU / 12) * d, py + Math.sin(i * TAU / 12) * d]); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) starts.push([DN.lerp(x0, x1, i / 4), DN.lerp(y0, y1, j / 4)]); if (was) starts.push([turned ? W - was.x : was.x, was.y]);
      for (const [far, list] of [[2.2, [kind]], [2, [kind, 'arc', 'zig', 'line']], [1.8, ['ring', 'zig', 'arc', 'step', 'line']]]) {
        for (const [ki, k] of list.entries()) for (const s of [2.55 * R, 2.25 * R]) {
          const side = k === 'sides', w = side ? DN.clamp(Math.min(W * .5, 2.3 * gaps), 2.3 * R, .85) : 0, F = run.map((d, i) => FIG[k](d * s, i, s, w)), turns = side ? 1 : n < 2 ? 1 : 12;
          for (const [x, y] of starts) {
            if (!inside(x, y) || !clear(x, y, T[0], far * R)) continue; const go = Math.hypot(x - px, y - py); if (go > lim) continue;
            for (let q = 0; q < turns; q++) for (const mx of [1, -1]) for (const my of side ? [1, -1] : [1]) {
              const an = q * TAU / 12, ca = Math.cos(an), sa = Math.sin(an), P = []; let ok = true, cx = 0, cy = 0;
              for (let i = 0; i < n && ok; i++) { const u = F[i][0] * (side ? mx : 1), v = F[i][1] * (side ? my : mx), X = x + u * ca - v * sa, Y = y + u * sa + v * ca; if (!inside(X, Y) || i && !clear(X, Y, T[i], far * R)) { ok = false; break; } for (let j = i - 1; j >= 0 && T[i] - T[j] < pre + .05; j--) if (Math.hypot(X - P[j][0], Y - P[j][1]) < far * R * .98) { ok = false; break; } P.push([X, Y]); cx += X / n; cy += Y / n; }
              if (!ok) continue; const want = was ? turned ? Math.PI - was.a : was.a : a0, from = go > .01 ? Math.atan2(y - py, x - px) : dir;
              const cost = Math.abs(go - like) * 1.1 + ki * .5 + (s < 2.4 * R ? .12 : 0) + (side ? 0 : (1 - Math.cos(an - want)) * .16 + (1 - Math.cos(an - from)) * .1) + (was ? (Math.abs(x - (turned ? W - was.x : was.x)) + Math.abs(y - was.y)) * .35 : 0) + Math.abs(cx - goal) * (wide && !side ? .5 : .12) + Math.abs(cy / H - .57) * .2;
              if (cost < bc) { bc = cost; best = { P, a: an, x, y }; }
            }
          }
        } if (best) break;
      }
      if (best) { if (!was) mem[key] = { x: turned ? W - best.x : best.x, y: best.y, a: turned ? Math.PI - best.a : best.a }; }
      g.q.forEach((q, i) => {
        const t = T[i]; let x, y; if (best) [x, y] = best.P[i]; else { let bd = -9; x = px; y = py; const lm = Math.max(2 * R, 2.4 * (t - pt)); for (let u = 0; u < 13; u++) for (let v = 0; v < 13; v++) { const X = DN.lerp(x0, x1, u / 12), Y = DN.lerp(y0, y1, v / 12), d = Math.hypot(X - px, Y - py), z = Math.min(room(X, Y, t), 2 * R) * 4 - d * .3 - Math.max(0, d - lm) * 3; if (z > bd) { bd = z; x = X; y = Y; } } }   // no figure fits: the nearest free place
        dir = Math.atan2(y - py, x - px); const note = { i: notes.length, x: r4(x / W), y: r4(y / H), at: t, n: i + 1, g: gi }; notes.push(note); px = x; py = y; pt = t;
        if (!q.hold) { seen.push({ x, y, t }); return; }
        const dur = C.time(song, q.s + q.hold) - t, way = slide(x, y, dir, DN.clamp(dur * [.2, .28, .4][lv], R * [2.8, 3.1, 3.3][lv], [.46, .62, .85][lv]), t, DN.rng(seed + 's' + gi)); note.end = t + dur; note.path = way.map(p => [r4(p[0] / W), r4(p[1] / H)]); for (const p of way) seen.push({ x: p[0], y: p[1], t: note.end });
        const e = way[way.length - 1], f = way[way.length - 2]; px = e[0]; py = e[1]; dir = Math.atan2(e[1] - f[1], e[0] - f[0]); pt = note.end;
      });
    });
    /* easy: almost straight; normal: one soft arc; hard: also S curves */
    function slide(x, y, dir, len, t, r) {
      const kind = r(), S = lv === 2 && kind > .55, bend = S ? 1.35 : [.3, .95, 1.5][lv] * (.4 + .6 * kind), sg0 = r() < .5 ? 1 : -1; let best = null, bc = 1e9;
      for (let sh = 0; sh < 7 && !best; sh++) {
        const l = Math.max(R * 1.7, len * [1, .85, .7, .55, .8, .6, .45][sh]), far = R * [2, 2, 2, 2, 1.7, 1.3, 0][sh], N = Math.max(8, Math.ceil(l / .035));
        for (let k = 0; k < 24; k++) for (const sg of [sg0, -sg0]) {
          const a0 = k * TAU / 24; let X = x, Y = y, ok = true; const p = [[x, y]];
          for (let i = 0; i < N; i++) { const u = (i + .5) / N, an = a0 + sg * (S ? bend * .5 * Math.sin(u * TAU) : bend * (u - .5)); X += Math.cos(an) * l / N; Y += Math.sin(an) * l / N; if (!inside(X, Y) || i * l / N > R * .6 && !clear(X, Y, t, far)) { ok = false; break; } p.push([X, Y]); }
          if (!ok) continue; const cost = (1 - Math.cos(a0 - dir)) * .4 + (sg === sg0 ? 0 : .1) + Math.hypot(X / W - .5, Y / H - .5) * .5; if (cost < bc) { bc = cost; best = p; }   // it ends towards the middle, so that the next circle has room
        }
      }
      if (best) return best; const p = [], ex = DN.clamp(W / 2, x - R * 1.7, x + R * 1.7), ey = DN.clamp(H / 2 + (Math.abs(W / 2 - x) < R ? R * 1.7 : 0), y - R * 1.7, y + R * 1.7); for (let i = 0; i <= 8; i++) p.push([DN.lerp(x, ex, i / 8), DN.lerp(y, ey, i / 8)]); return p;
    }
    if (mod.mirror) for (const q of notes) { q.x = r4(1 - q.x); if (q.path) for (const p of q.path) p[0] = r4(1 - p[0]); }
    c.notes = notes; c.groups = G.length;
  };
})();
/* ==== src/core/20-chart-fall.js ==== */
/* Charts for the mode "fall": four lanes, two thumbs (left hand lanes 0 1, right hand 2 3). Loaded before or after 20-chart.js; DN.Chart.make calls it. */
(function () {
  'use strict';
  const DN = globalThis.DN, C = DN.Chart = DN.Chart || {};
  C.fall = (c, seed, o) => {
    const { song, lv, mod } = c, L = C.LIMITS.fall, T = i => C.time(song, i), hand = l => l >> 1, r = DN.rng(seed);
    const R = C.rhythm(song, { lv, avg: L.avg[lv], peak: L.peak[lv], gap: L.gap[lv], apart: [4, 5, 6][lv], rest: 2, under: lv === 0 ? null : (x, until) => x.s % (lv === 1 ? 4 : 2) === 0 && x.s < until - 2 });
    const notes = [], lastL = [-9, -9, -9, -9], lastH = [-9, -9], busy = [-9, -9], use = [0, 0, 0, 0];
    /* where a melody note lies between the lowest and the highest note of its four bars: 0..3 */
    const span = {}; for (const x of R) if (x.m) { const k = x.s >> 6, a = span[k] = span[k] || [99, 0]; a[0] = Math.min(a[0], x.m); a[1] = Math.max(a[1], x.m); }
    let pl = -1, pm = 0, pt = -9, flip = 0, sec = null, chordAt = -9;
    const put = (l, x, t) => { const n = { i: 0, lane: l, at: t }; if (x.hold) { n.end = T(x.s + x.hold); busy[hand(l)] = n.end + .12; lastL[l] = lastH[hand(l)] = n.end; } else { lastL[l] = t; lastH[hand(l)] = t; } use[l]++; notes.push(n); };
    for (const x of R) {
      const t = T(x.s), free = l => t - lastL[l] >= L.lane[lv] - 1e-6 && t - lastH[hand(l)] >= L.hand[lv] - 1e-6 && t >= busy[hand(l)];
      if (x.sec !== sec) { sec = x.sec; flip = DN.rng(seed + sec.kind)() < .5 ? 1 : 0; for (let i = 0; i < 4; i++) use[i] = 0; }     // the same kind of section sits the same way round
      let want; if (x.m) { const a = span[x.s >> 6]; want = a[1] > a[0] ? (x.m - a[0]) / (a[1] - a[0]) * 3 : 1.5; } else { want = x.k && !x.sn ? .6 : x.sn ? 2.4 : x.s % 8 < 4 ? 1 : 2; if (flip) want = 3 - want; }
      let best = -1, bc = 1e9; const g = t - pt, lowUse = Math.min(...use);
      for (let l = 0; l < 4; l++) {
        if (!free(l)) continue; let cost = Math.abs(l - want) + (use[l] - lowUse) * .13 + r() * .3;
        if (pl >= 0 && hand(l) === hand(pl)) cost += g < .4 ? 1.6 : .5; if (l === pl) cost += x.m && x.m === pm ? .1 : 1;
        if (x.m && pm && pl >= 0) { const d = Math.sign(x.m - pm), e = Math.sign(l - pl); if (d && e !== d) cost += e ? 1.3 : .6; }
        if (cost < bc) { bc = cost; best = l; }
      }
      if (best < 0) continue;
      put(best, x, t);
      /* two at once on strong beats: one for each hand */
      const strong = x.s % 4 === 0 && !x.hold && !x.under && t - chordAt >= [99, 1.6, .55][lv] && (lv === 1 ? x.e >= .7 && x.s % 16 === 0 : lv === 2 && x.e >= .55 && (x.acc || x.sn && x.m || x.k && x.m));
      if (strong) { const h = 1 - hand(best), pair = [[h * 2 + (best & 1 ^ 1)], [h * 2 + (best & 1)]].map(a => a[0]); if (r() < .4) pair.reverse(); const l = pair.find(free); if (l !== undefined) { put(l, { hold: 0 }, t); chordAt = t; } }
      if (x.m || pl < 0) pm = x.m; pl = best; pt = t;
    }
    if (mod.mirror) for (const n of notes) n.lane = 3 - n.lane;
    notes.sort((a, b) => a.at - b.at || a.lane - b.lane).forEach((n, i) => n.i = i);
    c.notes = notes; c.pre = [2.1, 1.7, 1.3][lv] / (mod.fast || 1);     // seconds from the top to the line at normal speed
  };
})();
/* ==== src/core/20-chart-star.js ==== */
/* Charts for the mode "star": five points on a line (lanes 0..4), left hand 0 1 (2), right hand (2) 3 4.
   A note is one of: a tap { lane, at }, a swipe { lane, at, dir: -1 | 1 }, a hold { lane, at, end } or a ribbon { lane, at, end, way: [{ at, lane }, …] }: the finger moves on to way[k].lane at the time way[k].at (way[0] is the start).
   Ribbons are made of melody notes that follow each other: every bend is a new note of the tune. `two`: the note that comes at the same moment for the other hand. */
(function () {
  'use strict';
  const DN = globalThis.DN, C = DN.Chart = DN.Chart || {};
  /* judged parts of one note: its start, every bend, its end */
  C.parts = n => 1 + (n.end ? 1 : 0) + (n.way ? n.way.length - 1 : 0);
  C.laneAt = (n, t) => { let l = n.lane; if (n.way) for (const w of n.way) if (t >= w.at) l = w.lane; return l; };
  C.star = (c, seed) => {
    const { song, lv, mod } = c, L = C.LIMITS.star, T = i => C.time(song, i), r = DN.rng(seed), s16 = 15 / song.bpm;
    const R = C.rhythm(song, { lv, avg: L.avg[lv], peak: L.peak[lv], gap: L.gap[lv], apart: [3, 4, 5][lv], rest: 1, under: lv === 0 ? null : x => x.s % (lv === 1 ? 4 : 2) === 0 });
    const notes = [], N = song.beats * 4, stop = N - 18;
    /* the tune, read as a height 0..4 inside its four bars */
    const span = {}; for (const x of R) if (x.m) { const k = x.s >> 6, a = span[k] = span[k] || [99, 0]; a[0] = Math.min(a[0], x.m); a[1] = Math.max(a[1], x.m); }
    const height = x => { const a = span[x.s >> 6]; return a && a[1] > a[0] ? (x.m - a[0]) / (a[1] - a[0]) * 4 : 2; };

    /* ---- which rows become ribbons ---- */
    const seg = L.seg[lv], most = L.bends[lv], cell = 32, role = new Map(), tune = R.filter(x => x.m).length > R.length * .3;
    for (const more of [1, 1.4, 2, 9]) { if (role.size >= song.beats / 30) break; role.clear(); let i = 0, freeAt = -99; while (i < R.length) {   // a song with few places for them takes all it has
      const x = R[i], key = seed + '|' + x.sec.kind + '|' + ((x.s - x.sec.at * 4) % 128 / cell | 0), q = DN.rng(key), want = q() < more * L.ribbon[lv] * (x.sec.kind === 'chorus' ? .8 : 1.15), phase = q.int(2) * 16;
      const inCell = (x.s - x.sec.at * 4) % cell; if (!want || inCell < phase || inCell >= phase + 16 || x.s < freeAt || tune && !x.m || x.under || x.s % 2) { i++; continue; }
      const bends = [], under = []; let last = x, end = x.hold ? x.s + x.hold : 0, j = i + 1;
      for (; j < R.length; j++) {
        const y = R[j], d = T(y.s) - T(last.s); if (y.sec !== x.sec || d > L.reach[lv] || y.s > stop || y.s - x.s > [20, 28, 32][lv]) break;
        if (d >= seg - 1e-6 && (y.m || !tune) && y.s % (lv === 2 ? 2 : 4) === 0) { if (bends.length >= most) { end = y.s; j++; break; } bends.push(y); last = y; end = y.hold ? y.s + y.hold : 0; }
        else under.push(y);
      }
      if (!end && bends.length) end = bends.pop().s;                       // the last note of the run is where it is let go
      while (bends.length && T(end) - T(bends[bends.length - 1].s) < seg - 1e-6) end = bends.pop().s;
      if (!bends.length || end > stop) { i++; continue; }
      const rest = under.filter(y => y.s < end); role.set(x, { bends, end, rest: new Set(rest) }); freeAt = end + 16; while (i < R.length && R[i].s <= end) i++;
    } }

    /* ---- lanes and hands ---- */
    const H = [{ l: 1, t: -9, till: -9, lo: 0, hi: 0 }, { l: 3, t: -9, till: -9, lo: 4, hi: 4 }], laneT = [-9, -9, -9, -9, -9], use = [0, 0, 0, 0, 0]; let ph = 1, pm = 0, pl = 2, pt = -9, sec = null, turn = 1, chordAt = -9, swipeAt = -9, until = -1, run = null;
    const put = (n, h) => { const e = n.end || n.at, last = n.way ? n.way[n.way.length - 1].lane : n.lane; H[h].l = last; H[h].t = e + (n.end ? L.rest[lv] : 0) + (n.dir ? L.after[lv] : 0) - L.hand[lv]; H[h].till = n.end || -9; for (const w of n.way || [n]) { laneT[w.lane] = Math.max(laneT[w.lane], e); use[w.lane]++; } if (n.dir) laneT[n.lane + n.dir] = Math.max(laneT[n.lane + n.dir], e + .06); notes.push(n); return n; };
    /* may hand h take lane l at time t? While the other hand holds a ribbon, stay clear of its lanes */
    const ok = (h, l, t, gap) => { const me = H[h], o = H[1 - h]; if (l < 0 || l > 4 || (h ? l < 2 : l > 2)) return false; if (t - me.t < L.hand[lv] * (gap || 1) - 1e-6 || t - laneT[l] < (gap ? .2 : L.lane[lv]) - 1e-6 || t < me.till + .05) return false; return !(o.till > t - .25 && (h ? l <= o.hi : l >= o.lo)); };
    for (let k = 0; k < R.length; k++) {
      const x = R[k], t = T(x.s), in_ = run && x.s <= run.end; if (x.s > stop) break; if (in_ && !run.rest.has(x)) continue; if (in_ && (lv === 0 || t - T(run.s) < .2 || T(run.end) - t < .2)) continue;
      if (x.sec !== sec) { sec = x.sec; turn = DN.rng(seed + sec.kind)() < .5 ? 1 : -1; }
      const g = t - pt, rb = role.get(x);
      if (rb) {                                                             // ---- a ribbon: it bends the way the tune goes ----
        const up = height(x); let h = up > 2.2 ? 1 : up < 1.8 ? 0 : 1 - ph; if (!ok(h, h ? 3 : 1, t)) h = 1 - h; let l = h ? 2 + Math.round(up / 4 * 2) : Math.round(up / 4 * 2); if (!ok(h, l, t)) l = [1, 3][h]; if (!ok(h, l, t)) l = h * 4; if (ok(h, l, t)) {
          const lo = h ? 2 : 0, hi = h ? 4 : 2, way = [{ at: t, lane: l }]; let m = x.m, d = turn;
          rb.bends.forEach(y => { const s = Math.sign(y.m - m) || -d; m = y.m; let st = lv === 2 && r() < .22 ? 2 : 1, n = l + s * st; if (n < lo || n > hi) { n = l + s; } if (n < lo || n > hi) n = l - s; d = Math.sign(n - l); l = n; way.push({ at: T(y.s), lane: l }); });
          const n = put({ i: 0, lane: way[0].lane, at: t, end: T(rb.end), way }, h), ls = way.map(w => w.lane); H[h].lo = Math.min(...ls); H[h].hi = Math.max(...ls); run = { s: x.s, end: rb.end, rest: rb.rest }; ph = h; pl = l; pm = m; pt = n.end; until = n.end; continue;
        }
      }
      const want = x.m ? height(x) : x.k && !x.sn ? 1 : x.sn ? 3 : x.s % 8 < 4 ? 2 - turn : 2 + turn; let best = -1, bh = 0, bc = 1e9; const low = Math.min(...use);
      for (let l = 0; l < 5; l++) for (let h = 0; h < 2; h++) {
        if (!ok(h, l, t)) continue; let cost = Math.abs(l - want) * .9 + (use[l] - low) * [.2, .13, .1][lv] + r() * .3 + (l === 2 ? .15 : 0);
        if (h === ph) cost += g < .42 ? 1.7 : .45; if (l === pl) cost += x.m && x.m === pm ? .05 : .9; cost += Math.max(0, Math.abs(l - H[h].l) - 1) * .3;
        if (x.m && pm) { const d = Math.sign(x.m - pm), e = Math.sign(l - pl); if (d && e !== d) cost += e ? 1.2 : .6; }
        if (cost < bc) { bc = cost; best = l; bh = h; }
      }
      if (best < 0) continue; const n = { i: 0, lane: best, at: t };
      if (x.hold && !in_) { n.end = T(x.s + x.hold); H[bh].lo = H[bh].hi = best; }
      /* a swipe: on accents that have room after them */
      const nx = R[k + 1], room = nx ? T(nx.s) - t : 9, place = x.s % 16 === 12 || x.s % 16 === 8 || x.sn && x.s % 4 === 0 || x.s % 32 === 28; let sw = 0;
      if (!n.end && !in_ && !x.under && place && t - swipeAt > L.swipe[lv] && t - Math.max(...H.map(q => q.till)) > .1 && room >= L.after[lv] * .6 && t > 12 * 60 / song.bpm && r() < .62) { const out = bh ? 1 : -1, d = [out, -out].find(d => best + d >= 0 && best + d < 5 && t - laneT[best + d] > .22); if (d) { n.dir = d; swipeAt = t; sw = d; } }
      put(n, bh);
      /* two at once on strong beats: the same place seen in a mirror, one for each hand */
      const strong = x.s % 4 === 0 && !n.end && !in_ && !x.under && best !== 2 && t - chordAt >= L.chord[lv] && (lv === 1 ? x.e >= .6 && (x.s % 16 === 0 || x.acc || sw) : lv === 2 && x.e >= .5 && (x.acc || x.sn || sw || x.k && x.m));
      if (strong && ok(1 - bh, 4 - best, t) && (!sw || t - laneT[4 - best - sw] > .22)) { const m = { i: 0, lane: 4 - best, at: t }; if (sw && !(best === 1 && sw > 0) && !(best === 3 && sw < 0)) m.dir = -sw; else if (sw) { delete n.dir; swipeAt = -9; } m.mate = n; n.mate = m; put(m, 1 - bh); chordAt = t; }
      if (x.m) pm = x.m; pl = best; ph = bh; pt = n.end || t;
    }
    notes.sort((a, b) => a.at - b.at || a.lane - b.lane).forEach((n, i) => { n.i = i; }); for (const n of notes) if (n.mate) { n.two = n.mate.i; } for (const n of notes) delete n.mate;
    if (mod.mirror) for (const n of notes) { n.lane = 4 - n.lane; if (n.dir) n.dir = -n.dir; if (n.way) for (const w of n.way) w.lane = 4 - w.lane; }
    c.notes = notes; c.pre = L.pre[lv] / (mod.fast || 1);                    // seconds from the dancer to the line at normal speed
  };
})();
/* ==== src/core/20-chart.js ==== */
/* Charts: DN.Chart.make(song, mode, lv, { seed, aspect, mod }) turns a song into notes. The same input always gives the same chart.
   This file: what all three modes share (which 16ths of the song get a note) and the classic mode (rows of arrows, confirm on beat 4). */
(function () {
  'use strict';
  const DN = globalThis.DN, C = DN.Chart = DN.Chart || {};
  C.MODES = ['classic', 'fall', 'bubble', 'star'];
  /* limits per difficulty; the tests hold every chart to them */
  C.LIMITS = {
    classic: { rate: [1.8, 3.2, 4.6], lo: [2, 4, 5], hi: [6, 8, 10], two: [120, 160, 999] },          // keys a second; keys in a row; from this bpm on a round lasts two bars
    fall: { avg: [[1.2, 2.1], [2, 3.6], [3.8, 7]], peak: [4, 6, 11], gap: [.32, .17, .1], hand: [.3, .24, .18], lane: [.45, .32, .24] }, // notes a second for song.lv 1..10; most in any one second; shortest gaps between notes, for one hand, in one lane
    bubble: { avg: [[.8, 1.3], [1.2, 2.1], [1.9, 3.2]], peak: [2, 4, 6], gap: [.55, .32, .2] },
    /* seg: shortest time between two bends; bends: most in one ribbon; reach: longest time between two; rest, after: free time for the hand after a hold, after a swipe; ribbon: share of the places that take one; swipe, chord: seconds between two of them */
    star: { avg: [[1.1, 1.8], [1.9, 3.3], [3, 5.2]], peak: [3, 6, 9], gap: [.38, .2, .125], hand: [.38, .27, .2], lane: [.45, .32, .24], seg: [.56, .44, .34], bends: [1, 2, 4], reach: [1.3, 1.3, 1.1], rest: [.5, .34, .24], after: [.5, .36, .26], ribbon: [.42, .55, .6], swipe: [2.4, 1.5, 1], chord: [99, 1.5, .55], pre: [2, 1.65, 1.35] },
  };
  C.at = (n, t) => {                                    // where the ball of a slide is at time t -> [x, y] (a fresh pair only for slides)
    if (!n.path) return [n.x, n.y]; const p = n.path, k = DN.clamp((t - n.at) / (n.end - n.at), 0, 1) * (p.length - 1), i = Math.min(p.length - 2, k | 0), f = k - i;
    return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f];
  };
  C.need = (round, k) => round.rev[k] ? 3 - round.keys[k] : round.keys[k];   // the key to press at place k of a row

  C.make = (song, mode, lv, o) => {
    o = o || {}; const mod = o.mod || {}, seed = (o.seed === undefined ? song.id : o.seed) + '|' + mode + '|' + lv;
    const c = { mode, lv, song, mod, spb: 60 / song.bpm };
    if (mode === 'classic') { c.rounds = classic(song, lv, seed, mod); c.total = c.rounds.length; }
    else { ({ fall: C.fall, bubble: C.bubble, star: C.star })[mode](c, seed, o); c.total = c.notes.reduce((a, n) => a + C.parts(n), 0); }   // a long note is judged twice: its start and its end; a ribbon also at every bend
    return c;
  };

  /* seconds of the 16th number i. Songs with swing bring every second 16th later (DN.gridTime, core/10-songs.js) */
  C.time = (song, i) => song.swing && DN.gridTime ? DN.gridTime(song, i) : i * 15 / song.bpm;

  C.sec = (song, beat) => { const S = song.secs || []; for (let i = S.length - 1; i >= 0; i--) if (beat >= S[i].at) return S[i]; return S[0] || { at: 0, n: song.beats, kind: 'verse', e: .6 }; };

  /* the rhythm: [{ s: number of the 16th, w, m: melody 1..26 or 0, k, sn, hold: length in 16ths or 0, e, sec }] */
  C.rhythm = (song, cfg) => {
    const { lv, avg, peak, gap } = cfg, G = song.grid || {}, N = song.beats * 4, s16 = 15 / song.bpm, T = i => C.time(song, i), at = (g, i) => (g && g[i]) || '.', none = !G.k && !G.m, out = [];
    const nps = DN.lerp(avg[0], avg[1], DN.clamp((((song.lv || [])[lv] || 5) - 1) / 9, 0, 1));
    let last = -99, sinceHold = 9;
    for (let b = 1; b < song.beats / 4 - 1; b++) {
      const sec = C.sec(song, b * 4), e = sec.e === undefined ? .6 : sec.e, ph = ((b * 4 - sec.at) / 4) % 4, prog = b * 4 / song.beats, cells = [];
      for (let q = 0; q < 16; q++) {
        const s = b * 16 + q, k = at(G.k, s), sn = at(G.s, s), h = at(G.h, s), mc = at(G.m, s), m = mc >= 'a' && mc <= 'z' ? mc.charCodeAt(0) - 96 : 0;
        const drum = (k === 'x' ? 2 : k === 'o' ? 1 : 0) + (sn === 'x' ? 2 : sn === 'o' ? 1 : 0), hat = h === 'x' ? .6 : h === 'o' ? .3 : 0;
        if (!none && !m && !drum && !hat) continue;                          // silence gets no note
        const beat = q % 4 === 0, eighth = q % 4 === 2;
        if (lv === 0 && !beat && !(eighth && m && e >= .45)) continue;
        if (lv === 1 && !beat && !eighth && !(m && e >= .4)) continue;
        if (lv === 2 && !beat && !eighth && !m && !(drum && e >= .35) && !(hat && e >= .7)) continue;
        let hold = 0; if (m) { let d = 1; while (s + d < N && at(G.m, s + d) === '-') d++; hold = d; }
        const w = (beat ? q === 0 ? 3 : 2 : eighth ? .9 : 0) + drum * .7 + hat + (m ? 2.4 + Math.min(1.6, hold * .2) : 0);
        cells.push({ s, w, m, k: k !== '.', sn: sn !== '.', acc: k === 'x' && sn === 'x' || (q === 0 && k === 'x'), hold, e, sec });
      }
      const calm = sec.kind === 'break' || sec.kind === 'intro' || sec.kind === 'outro' ? .8 : 1;
      let left = Math.round(nps * s16 * 16 * calm * (.55 + .5 * e) * (.92 + .16 * prog) * (ph === 0 ? .88 : ph === 3 ? 1.12 : 1)); left = Math.max(1, left);
      cells.sort((x, y) => y.w - x.w || x.s - y.s); const bar = [];
      for (const c of cells) {
        if (!left) break; if (T(c.s) - T(last) < gap - 1e-6 || bar.some(x => Math.abs(T(x.s) - T(c.s)) < gap - 1e-6)) continue;
        bar.push(c); left--;
      }
      bar.sort((x, y) => x.s - y.s); for (const c of bar) out.push(c); if (bar.length) last = bar[bar.length - 1].s;
    }
    /* long notes: from held melody notes, not too many */
    const min = (cfg.min || [.5, .42, .4][lv]) - 1e-6, low = 4, res = []; let until = -1;
    for (const c of out) {
      if (c.s < until) { if (cfg.under && cfg.under(c, until)) { c.hold = 0; c.under = 1; res.push(c); } continue; }
      const nx = at(G.m, c.s + c.hold), len = Math.min(nx >= 'a' && nx <= 'z' ? c.hold - 1 : c.hold, [16, 16, 24][lv], N - 16 - c.s);   // it ends before the next melody note
      if (c.m && len >= low && T(c.s + len) - T(c.s) >= min && sinceHold >= (len >= 8 ? cfg.long || 2 : cfg.apart)) { c.hold = len; sinceHold = 0; until = c.s + len + cfg.rest; }
      else { c.hold = 0; sinceHold++; }
      res.push(c);
    }
    /* no second of the song has more notes than `peak` */
    const fin = []; for (const c of res) { let n = 0; for (let j = fin.length - 1; j >= 0 && T(c.s) - T(fin[j].s) < 1 - 1e-6; j--) n++; if (n < peak || c.hold) fin.push(c); }
    return fin;
  };

  /* ---- classic ---- */
  const RING = [0, 2, 3, 1];                             // left, up, right, down: round the clock
  const PAT = {
    run(n, r) { const a = r.int(4), d = r() < .5 ? 1 : 3; return fill(n, i => (a + d * i) % 4); },                               // ← ↓ ↑ → ← ↓
    ring(n, r) { const a = r.int(4), d = r() < .5 ? 1 : 3; return fill(n, i => RING[(a + d * i) % 4]); },                        // round and round
    zig(n, r) { const a = r.int(4), b = (a + 1 + r.int(3)) % 4; return fill(n, i => i % 2 ? b : a); },                           // a b a b
    pairs(n, r) { const p = PAT[r() < .5 ? 'run' : 'ring'](8, r); return fill(n, i => p[i >> 1]); },                              // a a b b c c
    trip(n, r) { const a = r.int(4), b = (a + 1 + r.int(3)) % 4, g = r() < .5 ? [a, a, b] : [a, b, b], h = r() < .5 ? g.map(k => 3 - k) : [b, b, a]; return fill(n, i => ((i / 3 | 0) % 2 ? h : g)[i % 3]); }, // a a b, c c d
    three(n, r) { const p = PAT[r() < .5 ? 'run' : 'ring'](3, r); return fill(n, i => p[i % 3]); },                               // a b c a b c
    mirror(n, r) { const h = PAT[r.pick(['run', 'ring', 'pairs', 'zig'])](n + 1 >> 1, r); return fill(n, i => i < h.length ? h[i] : 3 - h[i - h.length]); }, // half, then the same half turned over
    back(n, r) { const h = PAT[r.pick(['run', 'ring'])](n + 1 >> 1, r); return fill(n, i => i < h.length ? h[i] : h[n - 1 - i]); },  // there and back
    last(n, r) { const a = r.int(4), b = (a + 1 + r.int(3)) % 4; return fill(n, i => i % 4 === 3 || i === n - 1 ? b : a); },          // a a a b
  };
  const fill = (n, f) => { const a = []; for (let i = 0; i < n; i++) a.push(f(i)); return a; };
  const FAM = [['zig', 'pairs', 'run', 'last', 'back'], ['run', 'pairs', 'mirror', 'trip', 'ring', 'back', 'zig', 'three'], ['mirror', 'ring', 'trip', 'three', 'back', 'run', 'pairs', 'mirror']];
  C.PATTERNS = PAT;

  function classic(song, lv, seed, mod) {
    const L = C.LIMITS.classic, spb = 60 / song.bpm, bars = song.beats / 4, out = [], two = song.bpm >= L.two[lv], songLv = (song.lv || [])[lv] || 5;
    const S = (song.secs && song.secs.length ? song.secs : [{ at: 0, n: song.beats, kind: 'verse', e: .6 }]), end = bars - 1;   // the last bar stays free
    const spans = [], seen = {}; let b = S[0].kind === 'intro' && S[0].n >= 16 ? 2 : 1;                                                    // the first bar (or two) are for listening
    for (const s of S) {
      const e1 = Math.min(end, Math.round((s.at + s.n) / 4)), b0 = Math.round(s.at / 4); if (b >= e1) continue; const nth = seen[s.kind] = (seen[s.kind] || 0) + 1, again = s.kind === 'chorus' ? 0 : nth, turned = s.kind === 'chorus' && nth % 2 === 0;
      const chorusEnd = s.kind === 'chorus', finBars = 2; let i = 0;
      while (b < e1) {
        const fin = (chorusEnd || e1 === end) && e1 - b <= finBars, len = fin ? e1 - b : two && b + 2 <= e1 && !(chorusEnd || e1 === end) || two && b + 2 <= e1 - finBars ? 2 : 1;
        spans.push({ b, len, fin, s, i: i++, ph: (b - b0) % 4 / 4, again, turned }); b += len;
      }
    }
    for (let i = 1; i < spans.length; i++) if (spans[i].fin && spans[i - 1].fin) spans[i - 1].fin = false;                      // a short ending right after the last chorus: only one finish move
    let prev = -9, was = '', fins = 0;
    for (const p of spans) {
      const at = ((p.b + p.len) * 4 - 1) * spb, show = Math.max(4 * spb, prev + Math.max(.5 * spb, .25), at - (p.len * 4 - .5) * spb), T = at - show, e = p.s.e === undefined ? .6 : p.s.e; prev = at;
      const cap = Math.min(L.hi[lv], Math.floor(L.rate[lv] * T + .3)), lo = Math.min(L.lo[lv], cap), prog = p.b / bars, calm = p.s.kind === 'break' || p.s.kind === 'intro';
      let f = .12 + .5 * e + .38 * prog + (songLv - 5) * .035 + (p.ph === 0 ? -.3 : p.ph >= .75 ? .16 : 0) - (calm ? .3 : 0);
      const n = p.fin ? cap : Math.round(Math.min(cap, DN.lerp(lo, cap + .3, DN.clamp(f, 0, 1))));
      /* a phrase of four rounds goes A, A turned over, B, A again with a new end; choruses come back with the same patterns, every second time turned over */
      const step = p.i % 4, form = p.fin ? 'F' : step === 2 ? 'B' : 'A', key = r => PAT[p.fin ? r.pick(['mirror', 'ring', 'back']) : r.pick(FAM[lv])](n, r);
      const r = DN.rng(seed + '|' + p.s.kind + '|' + p.again + '|' + (p.i >> 2) % 3 + '|' + (p.fin ? 'F' + fins++ : form)); let k = key(r);
      if (step === 1 !== p.turned && !p.fin) k = k.map(x => 3 - x); if (step === 3 && !p.fin && n > 3) { const a = k[n - 3]; k[n - 1] = 3 - a; k[n - 2] = a; }
      if (k.join('') === was) k = k.map(x => RING[(RING.indexOf(x) + 1) % 4]);
      const calmRun = () => { for (let i = 3; i < n; i++) if (k[i] === k[i - 1] && k[i] === k[i - 2] && k[i] === k[i - 3]) k[i] = (k[i] + 1) % 4; }; calmRun(); was = k.join('');
      const rev = k.map(() => 0), share = lv === 2 && prog >= 1 / 3 ? DN.lerp(.1, .38, (prog - 1 / 3) * 1.5) : mod.rev ? .3 : 0;
      if (share || (mod.rev && lv === 2)) { const q = DN.rng(seed + '|rev|' + p.b), m = Math.round(n * (mod.rev ? Math.max(.3, share) : share) + q() * .9 - .35); if (m > 0) { const a = q.int(n - m + 1); for (let i = 0; i < m; i++) rev[a + i] = 1; } }  // red keys come side by side, so that the eye can take them as one group
      for (let i = 3; i < n; i++) { const w = j => rev[j] ? 3 - k[j] : k[j]; if (w(i) === w(i - 1) && w(i) === w(i - 2) && w(i) === w(i - 3)) rev[i] ^= 1; }
      out.push({ i: out.length, show, at, keys: mod.mirror ? k.map(x => 3 - x) : k, rev, n, fin: p.fin });
    }
    return out;
  }
})();
/* ==== src/core/25-judge.js ==== */
/* The referee: new DN.Judge(chart, { onEvent, assist, fail }) takes presses with their time in the song and says how good they were.
   Score: a run of nothing but PERFECT gives exactly 1,000,000 in every mode (90 % for the judgements, 10 % for the combo), and on top of it comes the bonus:
   the chain of PERFECTs (classic +5 % for each one from the second, the others +5 % for every ten; at most +50 %) and fever (double points). */
(function () {
  'use strict';
  const DN = globalThis.DN, J = ['perfect', 'great', 'good', 'bad', 'miss'], PTS = [1, .7, .4, .15, 0], ACC = [1, .8, .5, .2, 0], HEAT = [1, .6, .25, -.5, -1];
  const WIN = [[.055, .1, .14, .18], [.05, .09, .13, .17], [.045, .085, .12, .16]], EASY = [.075, .125, .165, .2], LATE = .04, SLIP = .2, ROUND = .22,
    /* the quick modes are kinder than classic, where only one press in a bar has to be exact; in bubble the hand has to aim as well */
    OF = { fall: [[.065, .115, .155, .19], [.055, .1, .14, .18], [.045, .085, .12, .16]], bubble: [[.075, .13, .17, .21], [.07, .12, .16, .2], [.06, .105, .145, .185]], star: [[.07, .12, .16, .2], [.06, .105, .145, .185], [.048, .088, .125, .165]] };   // SLIP: a finger that lost a long note may come back within this time. ROUND: following a slide this much ahead or behind is right. LATE: a miss is called this much after the last window, so that a touch reported a little late still counts
  DN.JUDGE = J; DN.WINDOWS = WIN; DN.windows = (mode, lv) => (OF[mode] || WIN)[lv]; DN.GRADES = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D'];
  DN.grade = (acc, full) => acc >= .97 && full ? 'SSS' : acc >= .94 ? 'SS' : acc >= .88 ? 'S' : acc >= .78 ? 'A' : acc >= .65 ? 'B' : acc >= .5 ? 'C' : 'D';

  DN.Judge = class {
    constructor(chart, o) {
      o = o || {}; this.chart = chart; this.onEvent = o.onEvent || null; this.win = DN.windows(chart.mode, chart.lv); if (o.assist) this.win = this.win.map((v, i) => Math.max(v, EASY[i])); this.canFail = !!o.fail && !o.assist; this.reach = o.assist ? 1.2 : 1;
      this.classic = chart.mode === 'classic'; const it = this.items = this.classic ? chart.rounds : chart.notes, N = chart.total;
      this.st = new Uint8Array(it.length);              // per note or round: 0 waiting, 1 its long part is running, 2 hit, 3 missed
      this.on = new Uint8Array(it.length);              // long notes: 1 while they are held / the finger is on the ball
      this.j = new Int8Array(it.length).fill(-1);       // the judgement (0..4) of the start
      let W = 0, WC = 0, n = 0; const K = this.K = Math.min(30, Math.max(4, Math.round(N / 5))), w = this.w = it.map(x => this.classic ? x.n * (x.fin ? 1.5 : 1) : 1);
      it.forEach((x, i) => { for (let k = DN.Chart.parts(x); k; k--) { W += w[i]; WC += w[i] * Math.min(1, ++n / K); } }); this.W = W || 1; this.WC = WC || 1;
      this.t = -1e9; this.miss = 0; this.live = []; this.fing = []; this.arm = []; this.star = chart.mode === 'star'; this.raw = 0; this.ac = 0; this.trackT = -1e9; this.gain = 1 / Math.max(6, N * .11); this.hurt = this.classic ? .125 : .05;
      this.feverLen = (chart.song.bpm >= 110 ? 16 : 8) * 60 / chart.song.bpm;
      this.lanes = chart.mode === 'fall' ? [0, 1, 2, 3].map(l => ({ a: it.filter(x => x.lane === l), p: 0, hold: -1, slip: -1 })) : null;
      this.state = { score: 0, combo: 0, best: 0, px: 0, bestPx: 0, counts: { perfect: 0, great: 0, good: 0, bad: 0, miss: 0 }, judged: 0, total: N, acc: 1, life: 1, dead: false, heat: 0, fever: false, feverEnd: 0, fevers: 0, mult: 1, last: '',
        round: -1, typed: 0, ready: false, wrong: 0, fins: 0, finPerfect: 0, ended: false };
    }
    emit(e) { if (this.onEvent) this.onEvent(e); }
    /* one judgement: k 0..4, delta = pressed too late (+) or too early (-) in seconds, long = the end of a long note */
    give(i, k, delta, long, t, bend) {                    // bend: number of the bend of a ribbon (mode star)
      const s = this.state, it = this.items[i], w = this.w[i], hit = k < 3;
      s.combo = hit ? s.combo + 1 : 0; if (s.combo > s.best) s.best = s.combo; s.px = k === 0 ? s.px + 1 : 0; if (s.px > s.bestPx) s.bestPx = s.px;
      const step = this.classic ? s.px - 1 : Math.floor(s.px / 10); s.mult = 1 + .05 * DN.clamp(step, 0, 10);
      const base = 9e5 * w / this.W * PTS[k] + 1e5 * w / this.WC * PTS[k] * Math.min(1, s.combo / this.K), was = s.score; this.raw += base * s.mult * (s.fever ? 2 : 1); s.score = Math.round(this.raw);
      s.counts[J[k]]++; s.judged++; this.ac += ACC[k]; s.acc = this.ac / s.judged; s.last = J[k];
      if (it.fin) { s.fins++; if (k === 0) s.finPerfect++; }
      if (bend) ; else if (!long) { this.j[i] = k; if (!it.end) this.st[i] = k === 4 ? 3 : 2; else if (k === 4) this.st[i] = 3; }
      else if (this.st[i] !== 3) this.st[i] = k === 4 ? 3 : 2;
      s.life = DN.clamp(s.life + (k === 4 ? -this.hurt : k === 3 ? -this.hurt / 2 : k === 0 ? this.hurt / 5 : k === 1 ? this.hurt / 8 : 0), 0, 1);
      const e = { type: 'judge', j: J[k], i, delta: delta || 0, combo: s.combo, px: s.px, add: s.score - was, score: s.score };
      if (long) e.long = true; if (it.fin) e.fin = true; if (this.classic) e.n = it.n; else if (it.lane !== undefined) { e.lane = bend ? it.way[bend].lane : long && it.way ? it.way[it.way.length - 1].lane : it.lane; if (bend) e.bend = bend; } else { const p = long ? it.path[it.path.length - 1] : null; e.x = p ? p[0] : it.x; e.y = p ? p[1] : it.y; }
      this.emit(e);
      if (!s.fever) { s.heat = DN.clamp(s.heat + HEAT[k] * this.gain, 0, 1); if (s.heat >= .999 && s.judged < s.total) { s.fever = true; s.fevers++; s.heat = 1; s.feverEnd = t + this.feverLen; this.emit({ type: 'fever', on: true }); } }
      if (s.life <= 0 && !s.dead && this.canFail) { s.dead = true; this.emit({ type: 'fail' }); }
    }
    level(d) { d = Math.abs(d) - 1e-9; const w = this.win; return d <= w[0] ? 0 : d <= w[1] ? 1 : d <= w[2] ? 2 : 3; }
    /* call it for every picture, also when nothing was pressed */
    update(t) {
      if (!(t > this.t)) return; this.t = t; const s = this.state, it = this.items, lim = this.win[3] + LATE;
      if (s.fever) { if (t >= s.feverEnd) { s.fever = false; s.heat = 0; this.emit({ type: 'fever', on: false }); } else s.heat = (s.feverEnd - t) / this.feverLen; }
      if (this.classic) {
        for (;;) {
          const i = s.round, r = i >= 0 ? it[i] : null, open = r && !this.st[i];
          if (open && t > r.at + lim) { this.give(i, 4, t - r.at, false, r.at + lim); continue; }
          const n = it[i + 1]; if (n && t >= n.show) { if (open) this.give(i, 4, t - r.at, false, n.show); s.round = i + 1; s.typed = 0; s.ready = false; this.emit({ type: 'round', i: i + 1 }); continue; }
          break;
        }
      } else {
        if (this.star) DN.StarRules.update(this, t); else if (this.live.length) this.holds(t);
        while (this.miss < it.length && t > it[this.miss].at + lim) { const i = this.miss++; if (!this.st[i]) this.lost(i); } if (this.live.length) this.holds(t);
      }
      if (!s.ended && s.judged >= s.total && t > (this.last || (this.last = Math.max(0, ...it.map(n => n.end || n.at)))) + .3) { s.ended = true; if (s.fever) { s.fever = false; s.heat = 0; this.emit({ type: 'fever', on: false }); } this.emit({ type: 'end' }); }
    }
    /* a long note that was never caught counts as two misses; the ball of a slide can still be caught on the way, then the second judgement is for the part that was followed */
    lost(i) { if (this.star) return DN.StarRules.lost(this, i); const n = this.items[i], t = n.at + this.win[3]; this.give(i, 4, this.win[3], false, t); if (n.path) { this.st[i] = 1; this.live.push({ i, t, good: 0, away: 9 }); } else if (n.end) this.give(i, 4, 0, true, t); }
    /* fall, by touch: a finger on the edge of lane a means its neighbour b when only b has a note now */
    pick(a, b, t) { const L = this.lanes, w = this.win, near = (l, r) => { const q = L[l]; if (q.slip >= 0) return true; if (q.hold >= 0) return false; for (let i = q.p; i < q.a.length && q.a[i].at - t <= r; i++) if (!this.st[q.a[i].i] && t - q.a[i].at <= r) return true; return false; }; return L && b >= 0 && b < 4 && !near(a, w[3]) && near(b, w[2]) ? b : a; }
    /* a key: 0..3, or 'ok' to confirm in classic */
    press(key, t) {
      this.update(t); if (this.classic) return this.type(key, t); if (this.star) return DN.StarRules.press(this, key, t);
      const L = this.lanes && this.lanes[key]; if (!L || L.hold >= 0) return; if (L.slip >= 0) { const h = this.live.find(h => h.i === L.slip); L.hold = L.slip; L.slip = -1; h.off = 0; this.on[h.i] = 1; this.emit({ type: 'hold', i: h.i, on: true }); return; } const w = this.win; while (L.p < L.a.length && this.st[L.a[L.p].i]) L.p++;
      let n = L.a[L.p]; if (!n || Math.abs(t - n.at) > w[3]) return;
      const m = L.a[L.p + 1]; if (m && !this.st[m.i] && t - n.at > w[2] && Math.abs(t - m.at) < t - n.at && m.at - t <= w[3]) { this.lost(n.i); n = m; }   // clearly meant for the next note of the lane
      this.hit(n, t); if (n.end) { L.hold = n.i; }
    }
    hit(n, t) {
      const d = t - n.at; if (n.end) { this.st[n.i] = 1; this.on[n.i] = 1; this.live.push({ i: n.i, t: Math.max(t, n.at), good: Math.max(0, t - n.at < this.win[1] ? t - n.at : 0), away: 0 }); }
      this.give(n.i, this.level(d), d, false, t); if (n.end) this.emit({ type: 'hold', i: n.i, on: true });
    }
    release(key, t) {
      this.update(t); if (this.star) return DN.StarRules.release(this, key, t); const L = this.lanes && this.lanes[key]; if (!L || L.hold < 0) return; const i = L.hold, n = this.items[i]; L.hold = -1; if (this.st[i] !== 1) return;
      if (n.end - t <= this.win[1] + .04) return this.let(i, t, t); const h = this.live.find(h => h.i === i); L.slip = i; h.off = t; this.on[i] = 0; this.emit({ type: 'hold', i, on: false });   // too early: wait a moment, the finger may have slipped
    }
    /* a long note was let go at time `off` */
    let(i, off, t) { const n = this.items[i], early = n.end - off, w = this.win; this.finish(i, early <= w[1] + .04 ? 0 : early <= w[3] + .05 ? 1 : early <= (n.end - n.at) * .4 ? 2 : early <= (n.end - n.at) * .75 ? 3 : 4, -Math.max(0, early), t); }
    finish(i, k, d, t) { const a = this.live, q = a.findIndex(h => h.i === i); if (q >= 0) { a[q] = a[a.length - 1]; a.pop(); } this.on[i] = 0; this.st[i] = k === 4 ? 3 : 2; this.emit({ type: 'hold', i, on: false }); this.give(i, k, d, true, t); }
    holds(t) {
      if (this.star) return DN.StarRules.holds(this, t);
      for (let q = this.live.length - 1; q >= 0; q--) {
        const h = this.live[q], n = this.items[h.i];
        if (this.lanes) { if (h.off) { const e = Math.min(h.off + SLIP, n.end); if (t >= e) { const L = this.lanes[n.lane]; if (L.slip === h.i) L.slip = -1; this.let(h.i, h.off, e); } continue; } if (t >= n.end) { const L = this.lanes[n.lane]; if (L.hold === h.i) L.hold = -1; this.finish(h.i, 0, 0, n.end); } continue; }   // held to the end; letting go later costs nothing
        const to = Math.min(t, n.end); while (h.t < to - 1e-6) { const d = Math.min(.03, to - h.t); h.t += d; const near = this.near(n, h.t); if (near) { h.away = 0; h.good += d; } else { h.away += d; if (h.away <= .12) h.good += d; } const on = near || h.away <= .12 ? 1 : 0; if (on !== this.on[h.i]) { this.on[h.i] = on; this.emit({ type: 'hold', i: h.i, on: !!on }); } }
        if (t >= n.end) { const c = h.good / (n.end - n.at); this.finish(h.i, c >= .7 ? 0 : c >= .5 ? 1 : c >= .3 ? 2 : c >= .12 ? 3 : 4, 0, n.end); }
      }
    }
    /* is a finger near a place where the ball is, was a moment ago or will be in a moment? */
    near(n, t) {
      const F = this.fing; if (!F.length) return false; const c = this.chart, p = n.path, R = (c.ball * this.reach) ** 2, at = u => DN.clamp((u - n.at) / (n.end - n.at), 0, 1) * (p.length - 1), a = at(t - ROUND), b = at(t + ROUND), N = Math.max(1, Math.ceil((b - a) * 1.5));
      for (const g of F) { if (g.auto === n.i) return true; for (let j = 0; j <= N; j++) { const k = a + (b - a) * j / N, i = Math.min(p.length - 2, k | 0), f = k - i, dx = (g.x - p[i][0] - (p[i + 1][0] - p[i][0]) * f) * c.sx, dy = (g.y - p[i][1] - (p[i + 1][1] - p[i][1]) * f) * c.sy; if (dx * dx + dy * dy <= R) return true; } }
      return false;
    }
    /* bubble: fingers (id) at x, y 0..1 of the field; a mouse or a key at the place of the mouse works the same way. Returns the number of the circle that was hit, or -1 */
    down(id, x, y, t) {
      this.update(t); this.up(id, t); if (this.star) return DN.StarRules.down(this, id, x, t); this.fing.push({ id, x, y, auto: -1 }); if (this.classic || this.lanes) return -1; const c = this.chart, N = this.items, w = this.win, R = c.hit * this.reach; let a = null, b = null;
      for (let i = this.miss; i < N.length && N[i].at - t <= w[3]; i++) { if (this.st[i] || t - N[i].at > w[3]) continue; const dx = (N[i].x - x) * c.sx, dy = (N[i].y - y) * c.sy; if (dx * dx + dy * dy > R * R) continue; if (!a) a = N[i]; else { b = N[i]; break; } }
      if (!a) return -1; if (b && t - a.at > w[2] && Math.abs(t - b.at) < t - a.at) { this.lost(a.i); a = b; }
      this.hit(a, t); return a.i;
    }
    move(id, x, y, t) { this.update(t); if (this.star) return DN.StarRules.move(this, id, x, t); for (const f of this.fing) if (f.id === id) { f.x = x; f.y = y; } }
    up(id, t) { this.update(t); if (this.star) DN.StarRules.up(this, id, t); const F = this.fing; for (let i = F.length - 1; i >= 0; i--) if (F[i].id === id) F.splice(i, 1); }
    /* classic: arrows, then 'ok' */
    type(key, t) {
      const s = this.state, i = s.round, r = i >= 0 ? this.items[i] : null; if (!r || this.st[i] || t < r.show) return;
      if (key === 'ok') { const d = t - r.at; if (Math.abs(d) > this.win[3]) return; this.give(i, s.ready ? this.level(d) : 4, d, false, t); return; }   // far from beat 4 the confirm key does nothing
      if (s.ready || !(key >= 0 && key <= 3)) return; const pos = s.typed, ok = key === (r.rev[pos] ? 3 - r.keys[pos] : r.keys[pos]);
      if (ok) { s.typed++; s.ready = s.typed === r.n; } else s.wrong++;
      this.emit({ type: 'key', ok, k: key, pos }); if (!ok && this.chart.lv > 0) { s.typed = 0; this.emit({ type: 'reset' }); }
    }
    /* bubble: the same chart made for another shape of the field (the phone was turned); times and numbers are the same */
    place(chart) { if (chart.notes && chart.notes.length === this.items.length) { this.chart = chart; this.items = chart.notes; } }
    result() { return DN.resultOf(this.state, this.ac, this.chart); }
  };
  DN.resultOf = (s, ac, c) => { const acc = s.total ? ac / s.total : 0, done = s.judged >= s.total, full = done && !s.counts.miss && !s.counts.bad;
    return { score: s.score, acc, counts: Object.assign({}, s.counts), best: s.best, px: s.bestPx, full, all: done && s.counts.perfect === s.total, grade: DN.grade(acc, full), total: s.total, judged: s.judged, fins: s.fins, finPerfect: s.finPerfect, finTotal: c.rounds ? c.rounds.filter(r => r.fin).length : 0, fevers: s.fevers, wrong: s.wrong, dead: s.dead, mode: c.mode, lv: c.lv, song: c.song.id }; };
})();
/* ==== src/core/26-judge-star.js ==== */
/* The referee's rules for the mode "star". A finger is at a place x on the line (0..4, also between the points); keys are fingers too (id 'k0'..'k4').
   Tap: put a finger down near the point. Swipe: put it down and move it to the side the arrow shows (or with keys: press the next point too); without the move it still counts, but at most GOOD.
   Hold and ribbon: stay near the point where the ribbon is; any finger will do, and changing fingers is fine. A bend is judged by when a finger reaches the new point. */
(function () {
  'use strict';
  const DN = globalThis.DN, REACH = .64, SWIPE = .27, WAIT = .32, SLIP = .16;
  const BEND = [.11, .18, .28];                                             // seconds after the bend: perfect, great, good
  const S = DN.StarRules = { REACH, SWIPE };
  const near = (J, lane, i) => { for (const f of J.fing) if (f.auto === i || Math.abs(f.x - lane) <= REACH * J.reach) return true; return false; };
  S.lost = (J, i) => { const n = J.items[i], t = n.at + J.win[3]; J.give(i, 4, J.win[3], false, t); if (n.end) { J.st[i] = 1; J.on[i] = 0; J.live.push({ i, t: Math.max(t, n.at), good: 0, away: 9, k: 1 }); J.emit({ type: 'hold', i, on: false }); } };   // the rest of a hold can still be caught
  S.press = (J, key, t) => S.down(J, 'k' + key, key, t);
  S.release = (J, key, t) => J.up('k' + key, t);
  S.down = (J, id, x, t) => {
    const F = J.fing, N = J.items, w = J.win, f = { id, x, auto: -1, x0: x, hx: x, ht: t }; F.push(f); let used = false;
    /* with keys the second key finishes the swipe */
    for (const a of J.arm) if (!a.done && Math.abs(x - N[a.i].lane - N[a.i].dir) < .5 && a.id !== id) { S.swiped(J, a, t); used = true; break; }
    const first = {}; for (let i = J.miss; i < N.length && N[i].at - t <= w[3]; i++) { const n = N[i]; if (J.st[i] || t - n.at > w[3] || Math.abs(n.lane - x) > REACH * J.reach) continue; const a = first[n.lane]; if (!a) first[n.lane] = [n]; else if (a.length < 2) a.push(n); }
    let best = null, bc = 9; for (const l in first) { const [a, b] = first[l]; let n = a; if (b && t - a.at > w[2] && Math.abs(t - b.at) < t - a.at) n = b; const c = Math.abs(t - n.at) + Math.abs(n.lane - x) * .22; if (c < bc) { bc = c; best = n; } }
    if (!best || used && Math.abs(t - best.at) > w[0]) return -1;
    for (const l in first) if (first[l][1] === best) S.lost(J, first[l][0].i);
    const d = t - best.at, i = best.i;
    if (best.dir) { J.st[i] = 1; J.arm.push({ i, id, t, d, x }); J.emit({ type: 'arm', i }); }
    else { if (best.end) { J.st[i] = 1; J.on[i] = 1; J.live.push({ i, t: Math.max(t, best.at), good: Math.max(0, d < w[1] ? d : 0), away: 0, k: 1 }); } J.give(i, J.level(d), d, false, t); if (best.end) J.emit({ type: 'hold', i, on: true }); }
    return i;
  };
  S.swiped = (J, a, t) => { a.done = 1; J.give(a.i, J.level(a.d), a.d, false, t); };
  S.move = (J, id, x, t) => {
    const f = J.fing.find(f => f.id === id); if (!f) return; const w = J.win; f.x = x;
    const a = J.arm.find(a => a.id === id && !a.done); if (a) { if ((x - a.x) * J.items[a.i].dir >= SWIPE) S.swiped(J, a, t); f.hx = x; f.ht = t; return; }
    /* a finger that is down already may swipe through a note as well */
    if (Math.abs(x - f.hx) >= SWIPE) { const dir = Math.sign(x - f.hx), N = J.items; for (let i = J.miss; i < N.length && N[i].at - t <= w[2]; i++) { const n = N[i]; if (J.st[i] || n.dir !== dir || t - n.at > w[3] || Math.abs(n.lane - f.hx) > REACH * J.reach) continue; J.give(i, J.level(t - n.at), t - n.at, false, t); break; } f.hx = x; f.ht = t; }
    else if (t - f.ht > .12) { f.hx = x; f.ht = t; }
  };
  S.up = (J, id, t) => { for (const a of J.arm) if (a.id === id && !a.done && a.id[0] !== 'k') { a.done = 1; J.give(a.i, Math.max(2, J.level(a.d)), a.d, false, t); } };
  /* swipes that never came */
  S.update = (J, t) => { const A = J.arm; for (let q = A.length - 1; q >= 0; q--) { const a = A[q]; if (!a.done && t > a.t + WAIT) { a.done = 1; J.give(a.i, Math.max(2, J.level(a.d)), a.d, false, a.t + WAIT); } if (a.done) A.splice(A.indexOf(a), 1); } S.holds(J, t); };
  S.holds = (J, t) => {
    for (let q = J.live.length - 1; q >= 0; q--) {
      const h = J.live[q]; if (!h) continue; const n = J.items[h.i], W = n.way, to = Math.min(t, n.end);
      while (h.t < to - 1e-6) {
        const d = Math.min(.02, to - h.t); h.t += d; const T = h.t;
        /* where the ribbon is now, and for a moment around a bend also the point before or after it */
        let on = false; if (!W) on = near(J, n.lane, h.i); else for (let k = 0; k < W.length && !on; k++) if (T >= W[k].at - .3 && (k + 1 === W.length || T <= W[k + 1].at + .22)) on = near(J, W[k].lane, h.i);
        if (on) { h.away = 0; h.good += d; } else { h.away += d; if (h.away <= SLIP) h.good += d; }
        const o = on || h.away <= SLIP ? 1 : 0; if (o !== J.on[h.i]) { J.on[h.i] = o; J.emit({ type: 'hold', i: h.i, on: !!o }); }
        while (W && h.k < W.length) { const b = W[h.k], e = T - b.at; if (e < -.1) break; if (near(J, b.lane, h.i)) J.give(h.i, e <= BEND[0] ? 0 : e <= BEND[1] ? 1 : 2, Math.max(0, e), false, T, h.k++); else if (e > BEND[2]) J.give(h.i, 4, e, false, T, h.k++); else break; }
      }
      if (t >= n.end) { while (W && h.k < W.length) J.give(h.i, 4, BEND[2], false, n.end, h.k++); const c = h.good / (n.end - n.at); J.finish(h.i, c >= .8 ? 0 : c >= .62 ? 1 : c >= .4 ? 2 : c >= .18 ? 3 : 4, 0, n.end); }
    }
  };
})();
/* ==== src/core/30-bot.js ==== */
/* Bots: new DN.Bot(chart, skill 0..5, seed) plays the chart through a referee of its own, with the mistakes a person makes: a spread in time, a good or a bad spell, slips where the keys come fast.
   update(t) as with DN.Judge; the same `state`, `onEvent` and `result()`. Skill may be a fraction (2.5). */
(function () {
  'use strict';
  const DN = globalThis.DN;
  /* skill:        0     1     2     3     4     5   */
  const SPREAD = [.098, .078, .058, .042, .030, .017],   // seconds, one standard deviation
    MISS = [.13, .075, .038, .016, .005, .0006],          // chance to miss an easy note
    SLIP = [.075, .045, .026, .013, .005, .0005],          // chance to type a wrong arrow
    CAN = { classic: [1.9, 2.5, 3.3, 4.3, 5.6, 8], notes: [1.9, 2.8, 4, 5.6, 7.6, 11] };   // keys a second that still go well
  const val = (a, s) => { const i = Math.min(4, Math.floor(s)); return a[i] + (a[i + 1] - a[i]) * (s - i); };
  DN.Bot = class {
    constructor(chart, skill, seed) {
      this.chart = chart; this.skill = skill = DN.clamp(+skill || 0, 0, 5); const J = this.judge = new DN.Judge(chart, { onEvent: e => { if (this.onEvent) this.onEvent(e); } }); this.onEvent = null; this.state = J.state; this.p = 0;
      const r = DN.rng('bot|' + seed + '|' + skill + '|' + chart.song.id + chart.mode + chart.lv), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.28318 * r()), A = this.plan = [], add = (t, f, a, b) => A.push({ t, f, a, b });
      const sd = val(SPREAD, skill), pm = val(MISS, skill), ps = val(SLIP, skill), can = val(CAN[chart.mode === 'classic' ? 'classic' : 'notes'], skill); let form = gauss() * .4;
      const spell = bad => { form = form * .86 + gauss() * .3 + (bad ? .35 : 0); return Math.exp(DN.clamp(form, -1, 1.3) * .5); };   // a good or bad spell lasts for some notes
      const bias = gauss() * sd * .25;
      if (chart.mode === 'classic') for (const o of chart.rounds) {
        const f = spell(false), T = o.at - o.show, pace = o.n / T, load = pace / can, step = Math.min((T - .3) * (.66 + .1 * Math.min(1, load)) / o.n, 1 / can) * (.9 + .2 * r()); let t = o.show + .14 + .16 * r() * f, pos = 0, slip = Math.min(.13, ps * f * (1 + Math.max(0, load - .75) * 1.1));
        while (pos < o.n && t < o.at + .1) { const need = o.rev[pos] ? 3 - o.keys[pos] : o.keys[pos], red = o.rev[pos] ? 1.8 : 1; if (r() < slip * red) { add(t, 'k', (need + 1 + r.int(3)) % 4); if (chart.lv > 0) pos = 0; t += step * 1.2 + .06; slip *= .6; } else { add(t, 'k', need); pos++; t += step * (.85 + .3 * r()) * (o.rev[pos] ? 1.12 : 1); } }
        const d = bias + gauss() * sd * f; if (r() > pm * .35 * f) add(Math.max(t + .01, o.at + DN.clamp(d, -.17, .17)), 'k', 'ok'); if (pos < o.n) spell(true);
      } else if (chart.mode === 'star') {                       // real fingers: down, along the bends, swipes to the side
        const N = chart.notes; let back = 0;
        for (let i = 0; i < N.length; i++) {
          const n = N[i]; while (n.at - N[back].at > 1.2) back++; const load = ((i - back + 1) / 1.2 + (n.way || n.dir ? .5 : 0)) / can, f = spell(false) * (1 + Math.min(1, Math.max(0, load - .75)) * .45), p = Math.min(.5, pm * f * (1 + Math.min(1.6, Math.max(0, load - .75)) * 1.5));
          if (r() < p) { spell(true); continue; } const t = n.at + DN.clamp(bias + gauss() * sd * f, -.168, .168), end = n.end || n.at; add(t, 's', n, n.lane); let low = t;
          if (n.dir && r() > p * 1.5) add(t + .05 + r() * .06, 'v', n, n.lane + n.dir); if (n.way) for (let k = 1; k < n.way.length; k++) { low = Math.max(low + .02, n.way[k].at + (r() < p * 1.6 ? .34 : DN.clamp(gauss() * sd * f * 1.5, -.1, .27))); add(low, 'v', n, n.way[k].lane); }
          const early = n.end && r() < .08 + pm * 2.2 ? r() * (end - n.at) * (.3 + pm * 3) : 0; add(Math.max(low + .12, early ? end - early : end + (n.end ? .04 : .07) + r() * .05), 'u', n);
        }
      } else {
        const N = chart.notes, bub = chart.mode === 'bubble', wide = DN.windows(chart.mode, chart.lv)[0] / DN.WINDOWS[chart.lv][0]; let back = 0;   // kinder windows do not make the computer better
        for (let i = 0; i < N.length; i++) {
          const n = N[i]; while (n.at - N[back].at > 1.2) back++; const pace = (i - back + 1) / 1.2 + (bub ? .6 : 0), load = pace / can, f = spell(false) * (1 + Math.min(1, Math.max(0, load - .75)) * .45), p = Math.min(.5, pm * f * (1 + Math.min(1.6, Math.max(0, load - .75)) * 1.5));
          if (r() < p) { spell(true); continue; } const d = DN.clamp((bias + gauss() * sd * f) * wide, -.2, .2);
          add(n.at + d, bub ? 'd' : 'k', bub ? n : n.lane, 1);
          if (n.end) { const early = r() < .08 + pm * 2.2 ? r() * (n.end - n.at) * (.3 + pm * 3) : 0, e = Math.max(n.at + d + .05, early ? n.end - early : n.end + .04 + r() * .05); add(e, bub ? 'u' : 'r', bub ? n : n.lane); } else if (bub) add(n.at + d + .07, 'u', n);
        }
      }
      A.sort((x, y) => x.t - y.t);
    }
    update(t) {
      const A = this.plan, J = this.judge;
      while (this.p < A.length && A[this.p].t <= t) { const a = A[this.p++]; if (a.f === 'k') J.press(a.a, a.t); else if (a.f === 'r') J.release(a.a, a.t); else if (a.f === 's') J.down(a.a.i, a.b, 0, a.t); else if (a.f === 'v') J.move(a.a.i, a.b, 0, a.t); else if (a.f === 'd') { J.down(a.a.i, a.a.x, a.a.y, a.t); const g = J.fing[J.fing.length - 1]; if (g) g.auto = a.a.i; } else J.up(a.a.i, a.t); }
      J.update(t);
    }
    result() { return this.judge.result(); }
  };
  /* the whole song at once -> the result (for tables and tests) */
  DN.Bot.run = (chart, skill, seed) => { const b = new DN.Bot(chart, skill, seed), L = chart.rounds || chart.notes, z = L[L.length - 1]; b.update((z.end || z.at) + 2); return b.result(); };
})();
/* ==== src/core/32-stages.js ==== */
/* The campaign: DN.CHAPTERS (7) and DN.STAGES (42, in order; the star chapter came later, stands at the end of the lists so that saved stars keep their stages, and opens early), goals and their words, coins and prices. */
(function () {
  'use strict';
  const DN = globalThis.DN, n2 = (zh, en) => ({ zh, en });
  DN.words({
    zh: { g_beat: '战胜{0}', g_clear: '跳完整首歌', g_grade: '评级达到 {0}', g_combo: '连击达到 {0}', g_px: '连续 {0} 个完美', g_perfect: '拿到 {0} 个完美', g_miss: '漏掉不超过 {0} 个', g_miss0: '一个都不漏', g_fin: '{0} 个收尾动作拿到完美', g_fin1: '收尾动作拿到完美', g_finall: '收尾动作全部完美', g_fever: '进入 {0} 次全场沸腾', g_fever1: '进入一次全场沸腾', g_wrong: '按错不超过 {0} 次',
      mod_hidden: '隐身', mod_fast: '加速', mod_rev: '反向键', mod_small: '小圆圈', mod_mirror: '镜像', modx_hidden: '音符到判定线前会消失', modx_fast: '音符来得更快', modx_rev: '红色箭头要按相反方向', modx_small: '圆圈更小', modx_mirror: '左右互换',
      c_song: '表演', c_grade: '评级', c_full: '全连', c_all: '全部完美', c_win: '胜利', c_star: '新星星', c_first: '首次过关', c_online: '联机' },
    en: { g_beat: 'Beat {0}', g_clear: 'Finish the song', g_grade: 'Grade {0} or better', g_combo: '{0} combo', g_px: '{0} PERFECTs in a row', g_perfect: '{0} PERFECTs', g_miss: 'At most {0} MISSes', g_miss0: 'No MISS', g_fin: 'PERFECT on {0} finish moves', g_fin1: 'PERFECT on a finish move', g_finall: 'PERFECT on every finish move', g_fever: 'Reach fever {0} times', g_fever1: 'Reach fever', g_wrong: 'At most {0} wrong keys',
      mod_hidden: 'Hidden', mod_fast: 'Fast', mod_rev: 'Reversed keys', mod_small: 'Small circles', mod_mirror: 'Mirror', modx_hidden: 'Notes fade before the line', modx_fast: 'Notes come faster', modx_rev: 'Red arrows: press the opposite way', modx_small: 'Smaller circles', modx_mirror: 'Left and right are swapped',
      c_song: 'Show', c_grade: 'Grade', c_full: 'Full combo', c_all: 'All PERFECT', c_win: 'Win', c_star: 'New stars', c_first: 'First clear', c_online: 'Online' } });

  DN.CHAPTERS = [
    { name: n2('街角', 'Street Corner'), need: 0 }, { name: n2('地铁站', 'Subway'), need: 8 }, { name: n2('天台', 'Rooftop'), need: 19 },
    { name: n2('霓虹街', 'Neon Street'), need: 32 }, { name: n2('海边音乐节', 'Seaside Festival'), need: 46 }, { name: n2('总决赛', 'Grand Final'), need: 62 }, { name: n2('天文馆', 'Planetarium'), need: 3, tag: n2('星', 'S') }];
  const FOE = { qi: [n2('小七', 'Seven'), 0], hao: [n2('阿浩', 'Hao'), 1], lin: [n2('琳达', 'Linda'), 2], kai: [n2('凯文', 'Kevin'), 3], mo: [n2('墨墨', 'Momo'), 4], ye: [n2('夜枭', 'Night Owl'), 5], xing: [n2('星野', 'Stella'), 2], lei: [n2('雷震', 'Thunder'), 3], king: [n2('舞王零', 'Zero'), 5] };
  /* name, song (0 easiest .. 1 hardest of the list), mode, lv, opponent and skill, mod, goals. combo / px / perfect are shares of the whole chart and become round numbers */
  const c = 'classic', f = 'fall', b = 'bubble', s = 'star';
  const RAW = [[
    [n2('第一步', 'First Step'), 0, c, 0, 0, 0, 0, { clear: 1, combo: .2, fever: 1 }],
    [n2('踩住节拍', 'On the Beat'), .1, f, 0, 0, 0, 0, { clear: 1, combo: .15, grade: 'B' }],
    [n2('跟着圆圈', 'Follow the Circles'), .2, b, 0, 0, 0, 0, { clear: 1, combo: .15, grade: 'B' }],
    [n2('街角偶遇', 'A Chance Meeting'), .15, c, 0, 'qi', .4, 0, { beat: 1, px: .08, grade: 'B' }],
    [n2('热身赛', 'Warm-up'), .3, f, 0, 'hao', .7, 0, { beat: 1, combo: .25, grade: 'A' }],
    [n2('街角之王', 'King of the Corner'), .35, c, 0, 'hao', 1.1, 0, { beat: 1, fin: 1, combo: .4 }]], [
    [n2('末班车', 'Last Train'), .1, b, 0, 'lin', 1, 0, { beat: 1, combo: .25, grade: 'A' }],
    [n2('镜子墙', 'Wall of Mirrors'), .25, f, 0, 'qi', 1.2, { mirror: 1 }, { beat: 1, perfect: .4, grade: 'A' }],
    [n2('多一个键', 'One More Key'), 0, c, 1, 'lin', .8, 0, { beat: 1, combo: .25, fever: 1 }],
    [n2('换乘', 'Change Lines'), .4, b, 0, 'kai', 1.5, 0, { beat: 1, px: .08, miss: 3 }],
    [n2('快车', 'Express'), .45, f, 0, 'kai', 1.7, { fast: 1.3 }, { beat: 1, combo: .4, fever: 2 }],
    [n2('站台对决', 'Platform Showdown'), .15, c, 1, 'kai', 1.4, 0, { beat: 1, fin: 1, grade: 'A' }]], [
    [n2('晚风', 'Evening Breeze'), .1, f, 1, 'mo', 1.4, 0, { beat: 1, combo: .2, grade: 'A' }],
    [n2('看清楚再按', 'Look Twice'), .2, c, 1, 'mo', 1.6, { rev: 1 }, { beat: 1, wrong: 12, combo: .3 }],
    [n2('城市灯火', 'City Lights'), .15, b, 1, 'lin', 1.7, 0, { beat: 1, combo: .25, fever: 2 }],
    [n2('水塔下', 'Under the Water Tower'), .35, f, 1, 'hao', 1.9, 0, { beat: 1, perfect: .5, miss: 8 }],
    [n2('小目标', 'Small Targets'), .3, b, 1, 'qi', 1.9, { small: 1 }, { beat: 1, px: .06, grade: 'A' }],
    [n2('天台之夜', 'Rooftop Night'), .5, c, 1, 'mo', 2.2, 0, { beat: 1, fin: 2, grade: 'S' }]], [
    [n2('招牌亮了', 'Signs On'), .55, f, 1, 'kai', 2.2, 0, { beat: 1, combo: .3, grade: 'S' }],
    [n2('看不见的线', 'Now You See It'), .4, f, 1, 'ye', 2.2, { hidden: 1 }, { beat: 1, combo: .25, grade: 'A' }],
    [n2('反着来', 'The Other Way'), .6, c, 1, 'ye', 2.4, { rev: 1 }, { beat: 1, px: .1, wrong: 8 }],
    [n2('雨后街道', 'After the Rain'), .5, b, 1, 'xing', 2.5, 0, { beat: 1, fever: 3, miss: 4 }],
    [n2('快节奏', 'Rush Hour'), .7, f, 1, 'lei', 2.6, { fast: 1.3 }, { beat: 1, perfect: .6, combo: .4 }],
    [n2('夜枭', 'Night Owl'), .75, c, 1, 'ye', 2.9, 0, { beat: 1, fin: 3, miss: 1 }]], [
    [n2('开场', 'Opening Act'), .3, c, 2, 'xing', 2, 0, { beat: 1, combo: .25, grade: 'A' }],
    [n2('浪花', 'Spray'), .3, b, 2, 'mo', 2.2, 0, { beat: 1, combo: .2, grade: 'A' }],
    [n2('沙滩鼓点', 'Beach Drums'), .4, f, 2, 'lei', 2.3, 0, { beat: 1, fever: 2, grade: 'A' }],
    [n2('潮汐', 'Tides'), .65, b, 1, 'xing', 3, { hidden: 1, small: 1 }, { beat: 1, px: .08, grade: 'S' }],
    [n2('主舞台', 'Main Stage'), .6, f, 2, 'lei', 2.7, { mirror: 1 }, { beat: 1, combo: .25, perfect: .6 }],
    [n2('雷震', 'Thunder'), .7, c, 2, 'lei', 2.9, 0, { beat: 1, fin: 2, grade: 'S' }]], [
    [n2('八强', 'Quarter-final'), .7, f, 2, 'kai', 3, 0, { beat: 1, combo: .3, grade: 'S' }],
    [n2('四强', 'Semi-final'), .75, b, 2, 'xing', 3.2, 0, { beat: 1, fever: 3, miss: 5 }],
    [n2('红色警报', 'Red Alert'), .85, c, 2, 'ye', 3.3, { rev: 1 }, { beat: 1, px: .12, wrong: 6 }],
    [n2('最后的考验', 'The Last Test'), .8, b, 2, 'mo', 3.5, { small: 1, fast: 1.15 }, { beat: 1, combo: .35, grade: 'S' }],
    [n2('决赛前夜', 'The Night Before'), .9, f, 2, 'lei', 3.7, { hidden: 1 }, { beat: 1, perfect: .75, grade: 'SS' }],
    [n2('舞王', 'The Champion'), 1, c, 2, 'king', 4, 0, { beat: 1, fin: 'all', miss: 0 }]], [
    [n2('第一颗星', 'First Star'), .05, s, 0, 0, 0, 0, { clear: 1, combo: .15, grade: 'B' }],
    [n2('按住光带', 'Hold the Light'), .25, s, 0, 'qi', .5, 0, { beat: 1, combo: .25, fever: 1 }],
    [n2('流星雨', 'Meteor Shower'), .4, s, 0, 'hao', 1.1, { fast: 1.25 }, { beat: 1, px: .08, grade: 'A' }],
    [n2('双子座', 'Gemini'), .3, s, 1, 'xing', 1.6, { mirror: 1 }, { beat: 1, combo: .25, miss: 8 }],
    [n2('云层后面', 'Behind the Clouds'), .55, s, 1, 'ye', 2.2, { hidden: 1 }, { beat: 1, perfect: .5, grade: 'A' }],
    [n2('银河', 'Milky Way'), .5, s, 2, 'xing', 2.7, 0, { beat: 1, combo: .25, grade: 'S' }]]];

  const nice = v => v >= 60 ? Math.round(v / 10) * 10 : v >= 18 ? Math.round(v / 5) * 5 : Math.max(3, Math.round(v));
  DN.stageChart = (s, aspect) => DN.Chart.make(s.song, s.mode, s.lv, { seed: s.id, mod: s.mod, aspect });
  /* the songs come from the list in order of their stars, so the campaign also works when songs are added */
  DN.makeStages = songs => {
    const by = songs.map((s, i) => [s, i]).sort((x, y) => x[0].lv.reduce((a, b) => a + b, 0) - y[0].lv.reduce((a, b) => a + b, 0) || x[1] - y[1]).map(x => x[0]), out = []; let was = null;
    RAW.forEach((ch, ci) => ch.forEach((r, i) => {
      let k = Math.round(r[1] * (by.length - 1)); if (by[k] === was && by.length > 1) k = k + 1 < by.length ? k + 1 : k - 1; was = by[k];
      const s = { id: (ci + 1) + '-' + (i + 1), i: out.length, ch: ci, n: i, name: r[0], song: by[k], mode: r[2], lv: r[3], foe: r[4] ? { id: r[4], name: FOE[r[4]][0], dancer: FOE[r[4]][1], skill: r[5] } : null, mod: r[6] || {}, boss: i === 5 }; let goals = null;
      Object.defineProperty(s, 'goals', { enumerable: true, get() {           // made when first asked for: the numbers need the chart
        if (goals) return goals; const c = DN.stageChart(s), T = c.total, fins = c.rounds ? c.rounds.filter(x => x.fin).length : 0;
        return goals = Object.keys(r[7]).map(k => { const v = r[7][k]; return { k, v: k === 'combo' || k === 'perfect' ? nice(v * T) : k === 'px' ? Math.max(3, Math.min(12, Math.round(v * T))) : k === 'fin' ? v === 'all' ? fins : Math.min(v, fins) : k === 'fever' ? Math.min(v, Math.max(1, Math.floor(c.total / 18))) : v, all: v === 'all' || undefined }; });
      } });
      out.push(s);
    }));
    return out;
  };
  DN.STAGES = DN.SONGS && DN.SONGS.length ? DN.makeStages(DN.SONGS) : [];
  DN.goalText = (stage, g) => g.k === 'beat' ? DN.T('g_beat', DN.name(stage.foe.name)) : g.k === 'miss' && !g.v ? DN.T('g_miss0') : g.k === 'fin' && g.all ? DN.T('g_finall') : (g.k === 'fin' || g.k === 'fever') && g.v === 1 ? DN.T('g_' + g.k + '1') : DN.T('g_' + g.k, g.v);
  /* result as from DN.Judge, plus win: true (or rank: 1) when the opponent was beaten */
  DN.goalMet = (g, r) => {
    const done = r.judged >= r.total && !r.dead; if (!done) return false;
    switch (g.k) {
      case 'beat': return r.win === true || r.rank === 1; case 'clear': return true; case 'grade': return DN.GRADES.indexOf(r.grade) <= DN.GRADES.indexOf(g.v); case 'combo': return r.best >= g.v; case 'px': return r.px >= g.v;
      case 'perfect': return r.counts.perfect >= g.v; case 'miss': return r.counts.miss <= g.v; case 'fin': return r.finPerfect >= g.v; case 'fever': return r.fevers >= g.v; case 'wrong': return r.wrong <= g.v && r.counts.miss <= r.total * .25;   // standing still is not a clean run
    } return false;
  };
  DN.stageCheck = (stage, r) => stage.goals.map(g => DN.goalMet(g, r));
  /* stars: { '1-1': 3, ... }. A chapter opens with enough stars, a stage when the one before has at least one */
  DN.stageNo = s => { const c = DN.CHAPTERS[s.ch]; return c.tag ? DN.name(c.tag) + '-' + (s.n + 1) : s.id; };   // what the player reads
  DN.starSum = stars => { let n = 0; for (const s of DN.STAGES) n += stars[s.id] || 0; return n; };
  DN.stageOpen = (stage, stars) => DN.starSum(stars) >= DN.CHAPTERS[stage.ch].need && (stage.n === 0 || (stars[DN.STAGES[stage.i - 1].id] || 0) > 0);

  /* coins: ctx { win, stars: new stars of this run, first: first clear of the stage, online: number of other people }. coinList gives the rows for the result screen, coins the sum. A usual song brings 50 to 90 */
  DN.PRICES = { colour: 120, cheap: 250, mid: 600, good: 1200, top: 2500 };
  DN.coinList = (r, ctx) => {
    ctx = ctx || {}; const L = [], add = (k, n) => { n = Math.round(n); if (n > 0) L.push({ k, name: DN.T('c_' + k), n }); }, part = r.total ? r.judged / r.total : 0; if (part < .5 || !(r.acc > .05)) return L;
    add('song', (12 + 45 * r.acc) * [.8, 1, 1.25][r.lv] * part); if (part < 1) return L; add('grade', { SSS: 30, SS: 22, S: 15, A: 8, B: 3 }[r.grade] || 0); if (r.all) add('all', 40); else if (r.full) add('full', 15);
    if (ctx.win) add('win', 12); if (ctx.online) add('online', 6 + 3 * Math.min(5, ctx.online)); if (ctx.stars) add('star', 30 * ctx.stars); if (ctx.first) add('first', 40); return L;
  };
  DN.coins = (r, ctx) => DN.coinList(r, ctx).reduce((a, x) => a + x.n, 0);
})();
/* ==== src/core/40-bones.js ==== */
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
/* ==== src/core/41-rig.js ==== */
/* The puppet strings: a "state" is what a move is made of (hip path, upper body rotations, where the feet stand), DN.Rig turns it into a pose with leg IK for the proportions of a dancer.
   Moves are written as keys (see 42-moves.js); DN.Rig.bake() makes 16 states a beat from them. Runs in Node. */
(function () {
  'use strict';
  const Q = DN.Q, B = DN.BONE, D = Math.PI / 180, { clamp } = DN, Rig = DN.Rig = {};
  /* state layout: 0..2 hip offset (part of the hip height) · 3..58 fourteen quaternions hips..rightHand · then for each foot 12 numbers: ball x,y,z · foot rotation in the world (4) · toe bend · knee direction (3) · planted 0..1 */
  const NS = Rig.N = 83, NQ = 14, FT = 59, FN = 12, R = Rig.R = 16; Rig.FT = FT;
  const v3 = { cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
  Rig.v3 = v3;
  const RX = a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], RY = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], RZ = a => [0, 0, Math.sin(a / 2), Math.cos(a / 2)], mul = (...q) => q.reduce((a, b) => Q.mul([], a, b));

  /* ---------- body numbers of a key ---------- */
  const CH = Rig.CH = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'cy', 'cp', 'cr', 'ix', 'iz', 'ny', 'np', 'nr', 'sl', 'sr', 'fl', 'fr', 'turn'], CI = {}; CH.forEach((c, i) => { CI[c] = i; });
  /* x y z hips (metres of a person whose hips are at .91) · yaw pitch roll of the hips · cy cp cr chest against the hips (degrees) · ix iz chest pushed to the side / forward (metres) · ny np nr where the head looks, against the front · sl sr shoulders up, fl fr forward (degrees) · turn = whole body turned */
  const BIG = ['yaw', 'roll', 'cy', 'cr', 'nr'].map(n => CI[n]);
  function spine(c, S) {                                                          // fills hips..head of a state, returns world rotation of the upper chest
    const g = n => c[CI[n]], T = RY(g('turn') * D), hips = mul(T, Q.euler([], g('pitch') * D, g('yaw') * D, g('roll') * D)), ax = clamp(g('ix') / .2, -.6, .6), az = clamp(g('iz') / .2, -.6, .6);
    const part = k => Q.euler([], g('cp') * D * k, g('cy') * D * k, g('cr') * D * k), s1 = mul(Q.euler([], az, 0, -ax), part(.28)), s2 = part(.36), s3 = mul(Q.euler([], -az * .9, 0, ax * .9), part(.36));
    const up = mul(hips, s1, s2, s3), look = mul(T, Q.euler([], g('np') * D, g('ny') * D, g('nr') * D)), rel = Q.log([], mul(Q.inv([], up), look)), a = Math.hypot(...rel), m = 1.15, k = a > m ? (m + (a - m) * .15) / a : 1;
    const neck = Q.exp([], rel.map(v => v * k * .42)), head = Q.exp([], rel.map(v => v * k * .58));
    [hips, s1, s2, s3, neck, head].forEach((q, i) => { for (let j = 0; j < 4; j++) S[3 + i * 4 + j] = q[j]; });
    return { T, up, hips };
  }
  /* ---------- arms: where the hand is -> three rotations ---------- */
  const PALM = { in: [-1, 0, 0], out: [1, 0, 0], up: [0, 1, 0], down: [0, -1, 0], front: [0, 0, 1], back: [0, 0, -1] };
  /* a = { at:[side, up, forward] in arm lengths from the shoulder, or from:'hip'|'head'|'chest' in metres; e: elbow direction; p: palm direction; w: wrist bend towards the palm (degrees); d: wrist sideways; tw: extra twist } side is outwards for both arms */
  Rig.arm = (a, side, body, P, skel) => {                                        // P = pose with torso set, returns [shoulder, upper, lower, hand] local rotations
    const m = side ? -1 : 1, sh = side ? 10 : 6, L1 = skel.len(sh + 2), L2 = skel.len(sh + 3), raise = side ? body.sr : body.sl, fwd = side ? body.fr : body.fl, k = skel.hipY / .912, T = body.T, w = v => Q.rot([], T, [v[0] * m, v[1], v[2]]);
    const f = DN.fk(P, skel), uq = Array.from(f.q.subarray(12, 16)), J = i => [f.p[i * 3], f.p[i * 3 + 1], f.p[i * 3 + 2]], root = J(sh);
    let hand, org = J(sh + 1), rel; const tgt = () => { if (a.from) { const b = J({ hip: 0, head: 5, chest: 3 }[a.from]), o = a.from === 'hip' ? Q.rot([], body.hips, [a.at[0] * m * k, a.at[1] * k, a.at[2] * k]) : a.from === 'head' ? Q.rot([], f.q.subarray(20, 24), [a.at[0] * m * k, a.at[1] * k, a.at[2] * k]) : w(a.at.map(v => v * k)); hand = [b[0] + o[0], b[1] + o[1], b[2] + o[2]]; } else { const o = w(a.at.map(v => v * (L1 + L2))); hand = [org[0] + o[0], org[1] + o[1], org[2] + o[2]]; } rel = [hand[0] - org[0], hand[1] - org[1], hand[2] - org[2]]; };
    tgt(); const loc = Q.rot([], Q.inv([], uq), rel), len = Math.hypot(...loc) || 1, elev = Math.asin(clamp(loc[1] / len, -1, 1)), out = loc[0] * m / len;
    // collar bone helps: up when the arm goes up, forward when it reaches across
    const ez = (Math.max(0, elev + .1) * .42 * Math.min(1, len / (L1 + L2) * 1.3) + raise * D) * m, ey = (clamp((.15 - out) * .35 * Math.max(0, loc[2] / len), 0, .35) + fwd * D) * -m, SQ = mul(RY(ey), RZ(ez)), sw = mul(uq, SQ), o2 = Q.rot([], sw, [skel.off[sh * 3 + 3], skel.off[sh * 3 + 4], skel.off[sh * 3 + 5]]);
    const base = J(sh); org = [base[0] + o2[0], base[1] + o2[1], base[2] + o2[2]]; tgt();
    let r = Math.hypot(...rel) || 1e-3; const dir = rel.map(v => v / r); r = clamp(r, Math.abs(L1 - L2) + .05, (L1 + L2) * .998);
    const [s, u, fz] = a.from ? [dir[0] * m, dir[1], dir[2]] : a.at, hi = DN.smooth((u - .1) / .6), e0 = a.e ? a.e : [.55 + .5 * hi, -.75 + .6 * hi, -.45 + .35 * hi];
    let e = a.from === 'hip' ? Q.rot([], body.hips, [e0[0] * m, e0[1], e0[2]]) : w(e0); const ed = v3.dot(e, dir); e = [e[0] - dir[0] * ed, e[1] - dir[1] * ed, e[2] - dir[2] * ed]; if (Math.hypot(...e) < .05) { const q = w([0, 0, -1]), qd = v3.dot(q, dir); e = q.map((v, i) => v - dir[i] * qd); } e = v3.norm(e);
    const ca = clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1), sa = Math.sqrt(1 - ca * ca), ud = [0, 1, 2].map(i => dir[i] * ca + e[i] * sa), n = v3.norm(v3.cross(e, dir));
    const X = side ? ud.map(v => -v) : ud, Y = side ? n : n.map(v => -v), Z = v3.cross(X, Y), UW = Q.basis([], X, Y, Z), th = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1));
    const up = Q.mul([], Q.inv([], sw), UW), bend = RY(-m * th), LW = Q.mul([], UW, bend);
    let tw = (a.tw || 0) * D; if (a.p) { const pw = w(typeof a.p === 'string' ? PALM[a.p] : a.p), pl = Q.rot([], Q.inv([], LW), pw); if (Math.hypot(pl[1], pl[2]) > .15) tw += clamp(Math.atan2(-pl[2], -pl[1]), -1.75, 1.75); }   // palm looks along local -Y
    const low = mul(bend, RX(tw * .5)), hq = mul(RX(tw * .5), RZ(-m * (a.w || 0) * D), RY(-m * (a.d || 0) * D));
    return [SQ, up, low, hq];
  };

  /* ---------- keys -> states ---------- */
  /* how a change arrives: s = beats since the key (negative before it), d = how long it takes. A small swing back, quick, a little too far, settle. */
  function hit(s, d, snap) { if (s <= -d) return 0; if (s <= 0) { const u = 1 + s / d, r = 1 - u; return u * u * (3 - 2 * u) - snap * .8 * u * u * r - .28 * snap * u * r * r * r; } return 1 + snap * .8 / d * s * Math.exp(-s * 11); }
  function flow(s, a, b) { const u = (s + a) / (a + b); return u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u); }
  const LEAD = { body: .07, chest: .03, arm: 0, hand: -.05 };                        // beats that hips and chest go ahead, hands come after
  const ARM0 = { at: [.16, -.94, .1] }, FOOT0 = [.1, 0, 12, 0, 0];
  /* one channel over time: keys [{t, v:[numbers], d, f}] in a loop of n beats (or not) */
  function track(keys, n, loop) {
    const K = keys.map((k, i) => { const p = i ? keys[i - 1] : loop ? { ...keys[keys.length - 1], t: keys[keys.length - 1].t - n } : null, gap = p ? k.t - p.t : 1, nx = i < keys.length - 1 ? keys[i + 1].t - k.t : loop ? keys[0].t + n - k.t : 1; return { ...k, gap: gap || n, nx: nx || n, dv: p ? k.v.map((v, j) => !i && j === 18 ? ((v - p.v[j] + 900) % 360) - 180 : v - p.v[j]) : k.v.map(() => 0) }; });
    return (t, lag, o) => {                                                       // o = array to fill
      const w = K[0].v.length; t += lag; for (let j = 0; j < w; j++) o[j] = K[0].v[j] - K[0].dv[j];
      const put = (k, s) => { const e = Math.min(k.gap, k.nx) * .28, a = k.f ? flow(s, k.gap + e * .5, e) : hit(s, Math.min(k.d, k.gap * 1.1), k.snap); if (a) for (let j = 0; j < w; j++) o[j] += k.dv[j] * a; return a; };
      if (!loop) { for (const k of K) put(k, t - k.t); return o; }
      // a loop: what happened in the turn before still rings on (its sum over a whole turn is zero), and what comes next already starts
      t = ((t % n) + n) % n; for (const c of [-1, 0, 1]) for (const k of K) { const a = c < 0 ? put(k, t - k.t + n) : put(k, t - k.t - c * n); if (c < 0 && a) for (let j = 0; j < w; j++) o[j] -= 0; }
      return o;
    };
  }
  const flip = (a, b) => { let d = 0; for (let i = 0; i < 4; i++) d += a[i] * b[i]; return d < 0 ? b.map(v => -v) : b; };
  const curve = Rig.curve = (b, sharp) => { const c = .5 + .5 * Math.cos(b * Math.PI * 2); return sharp ? Math.pow(c, sharp) : c; };          // 1 on the beat, 0 between

  /* move = { beats, loop, keys:[[beat, {...}], ...], d: how quick a hit is (beats), flow: 1 for soft moves, bounce:[metres, beats each, phase], fx:[...] } ; base = states of a captured clip to put arms on */
  Rig.bake = (mv, base) => {
    const skel = DN.SKEL, n = mv.beats, loop = mv.loop !== false, N = n * R + (loop ? 0 : 1), out = new Float32Array(N * NS), scale = skel.hipY;
    // 1. fill in the keys: what a key does not say stays as it was
    let cur = { c: new Array(CH.length).fill(0), L: ARM0, R: ARM0, l: FOOT0, r: FOOT0, w: 0, h: ['relax', 'relax'] }; const ks = []; const run = () => { ks.length = 0; for (const [t, k] of mv.keys) { const c = cur.c.slice(); for (const nme in k) if (nme in CI) c[CI[nme]] = k[nme]; const nx = { t, c, L: k.L || k.A || cur.L, R: k.R || k.A || cur.R, l: k.l || k.F || cur.l, r: k.r || k.F || cur.r, w: k.w !== undefined ? k.w : cur.w, h: k.h ? (Array.isArray(k.h) ? k.h : [k.h, k.h]) : cur.h, d: k.d || mv.d || .42, f: k.f !== undefined ? k.f : mv.flow || 0, snap: k.snap !== undefined ? k.snap : mv.snap !== undefined ? mv.snap : 1, step: k.step || mv.step || .5, slide: k.slide !== undefined ? k.slide : mv.slide || 0, tog: k.arc, face: k.face }; ks.push(nx); cur = nx; } };
    const big = mv.big || 1.45;                                                    // twists and tilts of the trunk are written small and danced big
    run(); if (loop) run();                                                        // in a loop the first key takes over from the last
    const foot = (k, s) => { const a = s ? k.r : k.l, m = s ? -1 : 1, T = k.c[CI.turn] * D, x = a[0] * m, z = a[1]; return { x: x * Math.cos(T) + z * Math.sin(T), z: -x * Math.sin(T) + z * Math.cos(T), yaw: k.c[CI.turn] + a[2] * m, lift: a[3] || 0, heel: a[4] || 0, kn: a[5] || 0 }; };
    ks.forEach(k => { k.ft = [foot(k, 0), foot(k, 1)]; });
    ks.forEach(k => { k.c = k.c.slice(); for (const i of BIG) k.c[i] *= big; });
    // weight: the hips stand over the foot that carries
    ks.forEach(k => { const [a, b] = k.ft, q = .5 + k.w * .5, T = k.c[CI.turn] * D, hx = k.c[0], hz = k.c[2]; k.c = k.c.slice(); k.c[0] = a.x * q + b.x * (1 - q) + hx * Math.cos(T) + hz * Math.sin(T); k.c[2] = a.z * q + b.z * (1 - q) - hx * Math.sin(T) + hz * Math.cos(T) - .035; });
    const tk = f => ks.map(k => ({ t: k.t, v: f(k), d: k.d, f: k.f, snap: k.snap })), body = track(tk(k => k.c), n, loop);
    // 2. arms: solved at the keys, then turned, not pushed, from one to the next
    const c = new Array(CH.length), S = new Float32Array(NS), P = DN.pose(), hold = [], seq = [[], []], fx = (mv.fx || []);
    const pump = (b, c) => { if (mv.bounce) { const [am, per = 1, ph = 0, sh = 1.4] = mv.bounce, u = curve((b - ph) / per, sh); c[1] -= am * (u - .35); c[CI.cp] += am * 70 * (curve((b - ph - .06) / per, sh) - .4); c[CI.np] += am * 90 * (curve((b - ph - .1) / per, sh) - .4); } for (const f of fx) FX[f[0]](b, c, f, n, loop); };
    const pose = (b, armless) => { body(b, LEAD.body, c); const ch = c.slice(); body(b, LEAD.chest, ch); for (let i = 6; i < 18; i++) c[i] = ch[i]; pump(b, c); const o = spine(c, S); P.hip = [c[0] / scale, c[1] / scale, c[2] / scale]; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) P.q[i * 4 + j] = S[3 + i * 4 + j]; return { ...o, sl: c[14], sr: c[15], fl: c[16], fr: c[17] }; };
    const poseAt = t => { if (!base) return pose(t); const i = Math.round(((t % n) + n) % n * R) % (n * R); for (let j = 0; j < NS; j++) S[j] = base[i * NS + j]; P.hip = [S[0], S[1], S[2]]; for (let q = 0; q < 24; q++) P.q[q] = S[3 + q]; const up = DN.fk(P, skel).q.slice(12, 16), y = Math.atan2(2 * (up[1] * up[3] + up[0] * up[2]), 1 - 2 * (up[0] * up[0] + up[1] * up[1])); return { T: RY(mv.front ? 0 : y), hips: Array.from(P.q.slice(0, 4)), sl: 0, sr: 0, fl: 0, fr: 0 }; };
    ks.forEach((k, i) => { const o = poseAt(k.t); for (const s of [0, 1]) { const a = s ? k.R : k.L, q = Rig.arm(Array.isArray(a) ? { at: a } : a, s, o, P, skel), pr = seq[s][i - 1]; seq[s].push(q.map((v, j) => pr ? flip(pr[j], v) : v)); } });
    // a loop closes the short way round
    const need = (d, q, i, j) => { const p = q[i ? i - 1 : q.length - 1][j]; return Math.max(d, Math.min(.85, Q.angle(p, q[i][j]) * .2)); };     // a long way takes longer
    const armT = [0, 1].map(s => { const S4 = seq[s]; return [0, 1, 2, 3].map(j => track(ks.map((k, i) => ({ t: k.t, v: S4[i][j], d: need(k.d, S4, i, j), f: k.f, snap: k.snap * (j === 3 ? 1.3 : 1) })), n, loop && Q.dot(S4[0][j], S4[S4.length - 1][j]) >= 0 ? loop : loop)); }), q4 = [0, 0, 0, 0];
    const close = [0, 1].map(s => [0, 1, 2, 3].map(j => loop && Q.dot(seq[s][0][j], seq[s][ks.length - 1][j]) < 0));
    if (close.flat().some(Boolean)) for (const s of [0, 1]) for (const j of [0, 1, 2, 3]) if (close[s][j]) armT[s][j] = trackTwist(ks.map((k, i) => ({ t: k.t, v: seq[s][i][j], d: need(k.d, seq[s], i, j), f: k.f, snap: k.snap })), n);
    // 3. feet: planted until it is time to step, in the air for a moment, down on the beat
    const footAt = (b, s, o) => {
      let i = -1, nx, pv; const t = loop ? ((b % n) + n) % n : b; for (let j = 0; j < ks.length; j++) if (ks[j].t <= t + 1e-6) i = j;
      pv = i < 0 ? (loop ? ks[ks.length - 1] : ks[0]) : ks[i]; nx = i + 1 < ks.length ? ks[i + 1] : loop ? ks[0] : pv; let tn = i + 1 < ks.length ? nx.t : nx.t + n; if (!loop && i + 1 >= ks.length) tn = t + 9; if (i < 0 && loop) tn = nx.t;
      const a = pv.ft[s], z = nx.ft[s], gap = i < 0 ? tn - (pv.t - (loop ? n : 0)) : tn - pv.t, far = Math.hypot(z.x - a.x, z.z - a.z); let dy = z.yaw - a.yaw; if (loop && (i < 0 || i === ks.length - 1)) dy = ((dy + 900) % 360) - 180; const dur = Math.min(gap, nx.step), u = clamp((t - tn + dur) / dur, 0, 1), move = far > .02 || Math.abs(dy) > 60, e = move && !nx.slide ? u * u * (3 - 2 * u) : u * u * (3 - 2 * u), up = move && !nx.slide ? Math.sin(Math.PI * u) * Math.min(.13, .035 + far * .14) : 0;
      o.x = a.x + (z.x - a.x) * e; o.z = a.z + (z.z - a.z) * e; o.yaw = a.yaw + dy * e; o.lift = a.lift + (z.lift - a.lift) * e + up; const push = move && !nx.slide ? Math.sin(Math.PI * Math.min(1, u * 1.35)) * 24 : 0; o.heel = a.heel + (z.heel - a.heel) * e + push + (nx.slide && move ? 0 : 0) + (Math.abs(dy) > 12 && !move ? Math.sin(Math.PI * u) * 10 : 0); o.kn = a.kn + (z.kn - a.kn) * e; o.on = o.lift < .012 && (u <= 0 || u >= 1 || !move) ? 1 : 0; return o;
    };
    // 4. all the samples
    const fo = {}; for (let i = 0; i < N; i++) {
      const b = i / R; if (base) { poseAt(b); } else pose(b);
      for (const s of [0, 1]) for (let j = 0; j < 4; j++) { armT[s][j](b, j === 3 ? LEAD.hand : j === 2 ? LEAD.hand * .4 : LEAD.arm, q4); Q.norm(q4); for (let k = 0; k < 4; k++) S[3 + (6 + s * 4 + j) * 4 + k] = q4[k]; }
      for (const f of fx) if (FXA[f[0]]) FXA[f[0]](b, S, f, n);
      if (!base) { S[0] = P.hip[0]; S[1] = P.hip[1]; S[2] = P.hip[2]; const hy = c[CI.yaw] + c[CI.turn]; for (const s of [0, 1]) { footAt(b, s, fo); for (const f of fx) if (FXF[f[0]]) FXF[f[0]](b, fo, f, n, s); let ky = ((fo.yaw - hy + 900) % 360) - 180; if (Math.abs(ky) > 62) { ky = Math.sign(ky) * (62 + (Math.abs(ky) - 62) * .25); fo.yaw = hy + ky; } const o = FT + s * FN, fq = Q.euler([], fo.heel * D, fo.yaw * D, 0); S[o] = fo.x / scale; S[o + 1] = (fo.lift + (fo.heel < 0 ? Math.sin(-fo.heel * D) * .125 : 0)) / scale; S[o + 2] = fo.z / scale; for (let k = 0; k < 4; k++) S[o + 3 + k] = fq[k]; S[o + 7] = -Math.max(0, fo.heel) * D * (fo.lift > .02 ? .4 : 1); const ka = (hy + ky * .6 + (s ? -1 : 1) * (4 + fo.kn)) * D; S[o + 8] = Math.sin(ka); S[o + 9] = 0; S[o + 10] = Math.cos(ka); S[o + 11] = fo.on; } }
      out.set(S, i * NS);
    }
    return { beats: n, loop, N, s: out, hands: ks.map(k => [k.t - .2, k.h]), faces: ks.filter(k => k.face).map(k => [k.t - .15, k.face]) };
  };
  /* like track(), for a rotation whose loop closes with the sign turned: made of short hops, each the short way */
  function trackTwist(keys, n) { const m = keys.length; const o2 = [0, 0, 0, 0]; return (t, lag, o) => { t = (((t + lag) % n) + n) % n; let q = null; for (let c = -1; c <= 1; c++) for (let i = 0; i < m; i++) { const k = keys[i], p = keys[(i + m - 1) % m], gap = (i ? k.t - p.t : k.t - p.t + n) || n, s = t - k.t - c * n; if (!q) { q = p.v.slice(); } const e = gap * .14, a = k.f ? flow(s, gap + e * .5, e) : hit(s, Math.min(k.d, gap * 1.1), k.snap); if (a) { const v = Q.dot(q, k.v) < 0 ? k.v.map(x => -x) : k.v; for (let j = 0; j < 4; j++) o2[j] = q[j] + (v[j] - q[j]) * a; q = Q.norm(o2.slice()); } } for (let j = 0; j < 4; j++) o[j] = q[j]; return o; }; }

  /* ---------- extra motion on top of keys: ['name', from beat, beats, size, ...] ---------- */
  const inn = (b, at, len, n) => { let s = b - at; if (n) s = ((s % n) + n) % n; return s >= 0 && s <= len ? s / len : -1; }, bump = u => u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2;
  const FX = Rig.FX = {
    /* a wave through the body, head first (or up: hips first) */
    wave(b, c, [, at, len, a = 1, up = 0], n) { const u = inn(b, at, len, n); if (u < 0) return; const w = p => bump((u - (up ? .55 - p : p)) / .45); c[CI.np] += 16 * a * (w(0) - w(.12)); c[CI.iz] += .055 * a * w(.14) - .04 * a * w(.42); c[CI.cp] += -13 * a * w(.16) + 16 * a * w(.36); c[2] += .06 * a * w(.42) - .035 * a * w(.12); c[CI.pitch] += -15 * a * w(.44) + 8 * a * w(.2); c[1] -= .055 * a * w(.5); },
    /* hips draw a circle; per = beats each round */
    roll(b, c, [, at, len, a = 1, per = 2, dir = 1], n) { const u = inn(b, at, len, n); if (u < 0) return; const e = Math.min(1, u * len / .5, (1 - u) * len / .5), p = (b - at) / per * Math.PI * 2 * dir; c[0] += .06 * a * e * Math.sin(p); c[2] += .045 * a * e * Math.cos(p); c[CI.roll] += -9 * a * e * Math.sin(p); c[CI.pitch] += -7 * a * e * Math.cos(p); c[CI.cr] += 9 * a * e * Math.sin(p); c[CI.cp] += 7 * a * e * Math.cos(p); },
    /* hips tick from side to side, once in per beats */
    sway(b, c, [, at, len, a = 1, per = 1, ph = 0, sharp = 0], n) { const u = inn(b, at, len, n); if (u < 0) return; const e = Math.min(1, u * len / .5, (1 - u) * len / .5) || (len >= (n || 99) ? 1 : 0); let s = Math.cos((b - at - ph + LEAD.body) / per * Math.PI); if (sharp) s = Math.sign(s) * Math.abs(s) ** (1 / (1 + sharp)); const k = len >= (n || 99) ? 1 : e; c[0] += .05 * a * k * s; c[CI.roll] += 8 * a * k * s; c[CI.cr] -= 9 * a * k * s; c[CI.yaw] += -5 * a * k * s; c[CI.cy] += 7 * a * k * s; },
    /* quick shoulders */
    shimmy(b, c, [, at, len, a = 1, per = .5], n) { const u = inn(b, at, len, n); if (u < 0) return; const e = Math.min(1, u * len / .25, (1 - u) * len / .25), s = Math.sin((b - at) / per * Math.PI * 2) * e * a; c[CI.cy] += 13 * s; c[CI.fl] += 9 * s; c[CI.fr] -= 9 * s; c[CI.yaw] -= 4 * s; },
    /* chest pops out on beat at, gone after len */
    pop(b, c, [, at, len, a = 1], n) { let s = b - at; if (n) s = ((s + .3) % n + n) % n - .3; if (s < -.16 || s > len) return; const k = s < 0 ? DN.smooth((s + .16) / .16) : Math.exp(-s / len * 3.2) * (1 - (s / len) ** 4); c[CI.iz] += .045 * a * k; c[CI.cp] -= 6 * a * k; c[CI.sl] += 6 * a * k; c[CI.sr] += 6 * a * k; c[CI.np] += 5 * a * k; },
    /* nod of the head */
    nod(b, c, [, at, len, a = 1, per = 1], n) { const u = inn(b, at, len, n); if (u < 0) return; c[CI.np] += 13 * a * (curve((b - at - .04) / per, 1.6) - .35); },
    /* off the floor: up at .5 of len, h metres */
    jump(b, c, [, at, len, h = .2], n) { let s = b - at; if (n) s = ((s + .5) % n + n) % n - .5; const u = s / len; c[1] += u > 0 && u < 1 ? 4 * h * u * (1 - u) : 0; const pre = bump((s + .45) / .5), post = bump((s - len + .06) / .6); c[1] -= h * .55 * pre + h * .5 * post; c[CI.cp] += 10 * pre + 9 * post - 6 * bump(u); },
    arms() {}
  };
  const FXF = {   // feet in the air during a jump: tuck metres, spread degrees
    jump(b, o, [, at, len, h = .2, tuck = .03, heel = 32], n) { let s = b - at; if (n) s = ((s + .5) % n + n) % n - .5; const u = s / len; if (u > 0 && u < 1) { const k = 4 * u * (1 - u); o.lift = Math.max(o.lift, (h + tuck) * k); o.heel = Math.max(o.heel, heel * Math.min(1, Math.sin(Math.PI * u) * 1.6)); o.on = 0; } }
  };
  const addq = (S, i, q) => { const o = 3 + i * 4, r = Q.mul([], [S[o], S[o + 1], S[o + 2], S[o + 3]], q); for (let k = 0; k < 4; k++) S[o + k] = r[k]; };
  const FXA = {
    /* a wave through both arms from one hand to the other (dir 1 = from the right hand to the left) */
    arms(b, S, [, at, len, a = 1, dir = 1], n) { const u = inn(b, at, len, n); if (u < 0) return; const w = p => bump((u - (dir > 0 ? p : .62 - p)) / .38); const up = (i, s, v) => addq(S, i, RZ(s * v * a)); /* right hand 0 .. left hand .62 */
      up(13, -1, -.75 * w(0) + .5 * w(.08)); up(12, -1, .8 * w(.08) - .35 * w(.2)); up(11, -1, .55 * w(.2) - .15 * w(.02)); up(10, -1, .3 * w(.24)); up(6, 1, .3 * w(.38)); up(7, 1, .55 * w(.42) - .15 * w(.6)); up(8, 1, .8 * w(.54) - .35 * w(.42)); up(9, 1, -.75 * w(.62) + .5 * w(.54)); },
    /* hands wave hello / jazz hands: quick turning of the wrists */
    wrist(b, S, [, at, len, a = 1, per = .5, who = 3], n) { const u = inn(b, at, len, n); if (u < 0) return; const e = Math.min(1, u * len / .3, (1 - u) * len / .3), s = Math.sin((b - at) / per * Math.PI * 2) * e * a; if (who & 1) { addq(S, 9, RY(.45 * s)); addq(S, 8, RY(.16 * s)); } if (who & 2) { addq(S, 13, RY(-.45 * s)); addq(S, 12, RY(-.16 * s)); } }
  }; FX.wrist = () => {};

  /* ---------- states: read, mix, mirror ---------- */
/* a written move has R states a beat from beat 0 to n; a tape (cl.tape) has cl.R pictures a beat, beat 0 is picture cl.o, and it goes on before and after the piece that is danced. A tape is read with a smooth curve through four pictures, so that slow and fast tempo stay soft. */
  Rig.read = (cl, b, out) => { if (cl.tape) return tape(cl, cl.o + b * cl.R, out); const n = cl.beats, x = (cl.loop ? ((b % n) + n) % n : clamp(b, 0, n)) * R, i = Math.min(Math.floor(x), cl.N - 1), k = x - i, j = cl.loop ? (i + 1) % cl.N : Math.min(i + 1, cl.N - 1), a = i * NS, c = j * NS, s = cl.s; Rig.lerp(out, s, a, s, c, k); return out; };
  const tape = (cl, x, o) => {
    x = clamp(x, 0, cl.N - 1); const s = cl.s, i = Math.min(Math.floor(x), cl.N - 2), k = x - i, b = i * NS, c = b + NS, a = i ? b - NS : b, d = i < cl.N - 2 ? c + NS : c, k2 = k * k, k3 = k2 * k, wa = -.5 * k3 + k2 - .5 * k, wb = 1.5 * k3 - 2.5 * k2 + 1, wc = -1.5 * k3 + 2 * k2 + .5 * k, wd = .5 * k3 - .5 * k2;
    for (let j = 0; j < NS; j++) o[j] = s[a + j] * wa + s[b + j] * wb + s[c + j] * wc + s[d + j] * wd;
    for (let f = FT; f < NS; f += FN) { const p = s[b + f + 11] > .5 && s[c + f + 11] > .5; for (let j = 0; j < 3; j++) if (p) o[f + j] = s[b + f + j]; o[f + 1] = Math.max(0, o[f + 1]); o[f + 7] = s[b + f + 7] + (s[c + f + 7] - s[b + f + 7]) * k; o[f + 11] = p ? 1 : 0; nq(o, f + 3); }
    for (let q = 3; q < 59; q += 4) nq(o, q); return o; };
  const nq = (o, i) => { const l = 1 / (Math.sqrt(o[i] * o[i] + o[i + 1] * o[i + 1] + o[i + 2] * o[i + 2] + o[i + 3] * o[i + 3]) || 1); o[i] *= l; o[i + 1] *= l; o[i + 2] *= l; o[i + 3] *= l; };
  const quat = (o, oi, a, ai, b, bi, k) => { const d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3], s = d < 0 ? -k : k, r = 1 - k, x = a[ai] * r + b[bi] * s, y = a[ai + 1] * r + b[bi + 1] * s, z = a[ai + 2] * r + b[bi + 2] * s, w = a[ai + 3] * r + b[bi + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); o[oi] = x * l; o[oi + 1] = y * l; o[oi + 2] = z * l; o[oi + 3] = w * l; };
  /* k of the way along the turn, evenly even if it is a big one; s = which way round (1 or -1) */
  Rig.slerp = (o, oi, a, ai, b, bi, k, s) => { let d = (a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3]); if (!s) s = d < 0 ? -1 : 1; d = clamp(d * s, -1, 1); if (d > .97) { const r = 1 - k, kk = k * s, x = a[ai] * r + b[bi] * kk, y = a[ai + 1] * r + b[bi + 1] * kk, z = a[ai + 2] * r + b[bi + 2] * kk, w = a[ai + 3] * r + b[bi + 3] * kk, l = 1 / Math.hypot(x, y, z, w); o[oi] = x * l; o[oi + 1] = y * l; o[oi + 2] = z * l; o[oi + 3] = w * l; return; } const t = Math.acos(Math.max(d, -.9995)), n = Math.sin(t), u = Math.sin((1 - k) * t) / n, v = Math.sin(k * t) / n * s, x = a[ai] * u + b[bi] * v, y = a[ai + 1] * u + b[bi + 1] * v, z = a[ai + 2] * u + b[bi + 2] * v, w = a[ai + 3] * u + b[bi + 3] * v, l = 1 / (Math.hypot(x, y, z, w) || 1); o[oi] = x * l; o[oi + 1] = y * l; o[oi + 2] = z * l; o[oi + 3] = w * l; };
  Rig.quat = quat;
  Rig.lerp = (o, a, ai, b, bi, k) => { for (let j = 0; j < 3; j++) o[j] = a[ai + j] + (b[bi + j] - a[ai + j]) * k; for (let q = 0; q < NQ; q++) quat(o, 3 + q * 4, a, ai + 3 + q * 4, b, bi + 3 + q * 4, k); for (let s = 0; s < 2; s++) { const f = FT + s * FN; for (let j = 0; j < 3; j++) o[f + j] = a[ai + f + j] + (b[bi + f + j] - a[ai + f + j]) * k; quat(o, f + 3, a, ai + f + 3, b, bi + f + 3, k); for (let j = 7; j < 12; j++) o[f + j] = a[ai + f + j] + (b[bi + f + j] - a[ai + f + j]) * k; } return o; };
  const MQ = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9], tmp = new Float32Array(NS);
  Rig.mirror = S => { tmp.set(S); S[0] = -tmp[0]; for (let q = 0; q < NQ; q++) { const a = 3 + q * 4, b = 3 + MQ[q] * 4; S[a] = tmp[b]; S[a + 1] = -tmp[b + 1]; S[a + 2] = -tmp[b + 2]; S[a + 3] = tmp[b + 3]; } for (let s = 0; s < 2; s++) { const a = FT + s * FN, b = FT + (1 - s) * FN; S[a] = -tmp[b]; S[a + 1] = tmp[b + 1]; S[a + 2] = tmp[b + 2]; S[a + 3] = tmp[b + 3]; S[a + 4] = -tmp[b + 4]; S[a + 5] = -tmp[b + 5]; S[a + 6] = tmp[b + 6]; S[a + 7] = tmp[b + 7]; S[a + 8] = -tmp[b + 8]; S[a + 9] = tmp[b + 9]; S[a + 10] = tmp[b + 10]; S[a + 11] = tmp[b + 11]; } return S; };

  /* ---------- captured tapes in a file: 'DNM2', length of the list, list as JSON [id, pictures, pictures a beat, picture of beat 0], then 92 bytes for each picture ---------- */
  const BYTES = 92, pq = (dv, o, a, i) => { let m = 0, l = 1 / (Math.hypot(a[i], a[i + 1], a[i + 2], a[i + 3]) || 1); for (let k = 1; k < 4; k++) if (Math.abs(a[i + k]) > Math.abs(a[i + m])) m = k; if (a[i + m] < 0) l = -l; let v = m; for (let k = 0; k < 4; k++) if (k !== m) v = v * 1024 + Math.round((a[i + k] * l * Math.SQRT2 * .5 + .5) * 1023); dv.setUint32(o, v >>> 0, true); };
  const uq = (dv, o, a, i) => { let v = dv.getUint32(o, true), s = 0; const m = Math.floor(v / 1073741824); for (let k = 3; k >= 0; k--) if (k !== m) { const x = ((v % 1024) / 1023 - .5) * Math.SQRT2; v = Math.floor(v / 1024); a[i + k] = x; s += x * x; } a[i + m] = Math.sqrt(Math.max(0, 1 - s)); };
  Rig.pack = clips => {
    const head = new TextEncoder().encode(JSON.stringify(clips.map(c => [c.id, c.N, +c.R.toFixed(6), +c.o.toFixed(4)]))), pad = (4 - (head.length % 4)) % 4, n = clips.reduce((a, c) => a + c.N, 0), buf = new ArrayBuffer(8 + head.length + pad + n * BYTES), dv = new DataView(buf), u8 = new Uint8Array(buf); dv.setUint32(0, 0x324d4e44, true); dv.setUint32(4, head.length + pad, true); u8.fill(32, 8, 8 + head.length + pad); u8.set(head, 8); let o = 8 + head.length + pad;
    for (const c of clips) for (let i = 0; i < c.N; i++) { const b = i * NS, s = c.s, w = v => { dv.setInt16(o, clamp(Math.round(v * 16000), -32767, 32767), true); o += 2; }, e = v => { dv.setInt8(o, clamp(Math.round(v * 100), -127, 127)); o += 1; }; for (let k = 0; k < 3; k++) w(s[b + k]); for (let q = 0; q < NQ; q++) { pq(dv, o, s, b + 3 + q * 4); o += 4; } for (let f = 0; f < 2; f++) { const g = b + FT + f * FN; for (let k = 0; k < 3; k++) w(s[g + k]); pq(dv, o, s, g + 3); o += 4; for (const k of [7, 8, 9, 10, 11]) e(s[g + k]); } }
    return buf;
  };
  Rig.unpack = buf => {
    const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x324d4e44) throw new Error('moves'); const n = dv.getUint32(4, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), out = {}; let o = 8 + n;
    for (const [id, N, R, off] of list) { const s = new Float32Array(N * NS); for (let i = 0; i < N; i++) { const b = i * NS, w = () => { o += 2; return dv.getInt16(o - 2, true) / 16000; }; for (let k = 0; k < 3; k++) s[b + k] = w(); for (let q = 0; q < NQ; q++) { uq(dv, o, s, b + 3 + q * 4); o += 4; } for (let f = 0; f < 2; f++) { const g = b + FT + f * FN; for (let k = 0; k < 3; k++) s[g + k] = w(); uq(dv, o, s, g + 3); o += 4; for (const k of [7, 8, 9, 10, 11]) { s[g + k] = dv.getInt8(o) / 100; o += 1; } } } for (const q of [3, 7, 11, 15, 19, 23, 27, 31, 35, 39, 43, 47, 51, 55, FT + 3, FT + FN + 3]) for (let i = 1; i < N; i++) { const a = i * NS + q, b = a - NS; if (s[a] * s[b] + s[a + 1] * s[b + 1] + s[a + 2] * s[b + 2] + s[a + 3] * s[b + 3] < 0) for (let k = 0; k < 4; k++) s[a + k] = -s[a + k]; } out[id] = { id, tape: true, N, R, o: off, s }; }
    return out;
  };

  /* ---------- state -> pose: upper body as it is, legs by IK ---------- */
  const hq = [0, 0, 0, 0], ta = [0, 0, 0], tb = [0, 0, 0];
  Rig.solve = (S, P, skel) => {
    skel = skel || DN.SKEL; const q = P.q, H = skel.hipY, off = skel.off; for (let i = 0; i < 56; i++) q[i] = S[3 + i]; hq[0] = S[3]; hq[1] = S[4]; hq[2] = S[5]; hq[3] = S[6];
    let hx = S[0] * H, hy = S[1] * H + H, hz = S[2] * H; const px = skel.pos[0], pz = skel.pos[2]; const an = Rig._an || (Rig._an = [[0, 0, 0], [0, 0, 0]]), hp = Rig._hp || (Rig._hp = [[0, 0, 0], [0, 0, 0]]); let drop = 0;
    for (let s = 0; s < 2; s++) { const f = FT + s * FN, th = 16 + s * 4, up = 14 + s * 4, fq = [S[f + 3], S[f + 4], S[f + 5], S[f + 6]]; ta[0] = off[(th + 1) * 3]; ta[1] = off[(th + 1) * 3 + 1]; ta[2] = off[(th + 1) * 3 + 2]; Q.rot(tb, fq, ta); const toeY = skel.pos[(th + 1) * 3 + 1];
      an[s][0] = S[f] * H - tb[0]; an[s][1] = Math.max(0, S[f + 1]) * H + toeY - tb[1]; an[s][2] = S[f + 2] * H - tb[2] + skel.pos[(th + 1) * 3 + 2] * 0;
      ta[0] = off[up * 3]; ta[1] = off[up * 3 + 1]; ta[2] = off[up * 3 + 2]; Q.rot(hp[s], hq, ta); const L = (skel.len(up + 1) + skel.len(up + 2)) * .992, dx = px + hx + hp[s][0] - an[s][0], dz = pz + hz + hp[s][2] - an[s][2], top = an[s][1] + Math.sqrt(Math.max(.01, L * L - dx * dx - dz * dz)), over = hy + hp[s][1] - top, hgt = Math.max(0, S[f + 1]) * H, g = 1 - DN.smooth((hgt - .02) / .1), x = over / .012; if (g > 0 && x > -4) drop += g * .012 * (x > 6 ? x : Math.log(1 + Math.exp(x))); }
    hy -= drop; P.hip[0] = hx / H; P.hip[1] = hy / H - 1; P.hip[2] = hz / H;
    for (let s = 0; s < 2; s++) {
      const f = FT + s * FN, up = 14 + s * 4, L1 = skel.len(up + 1), L2 = skel.len(up + 2), hxs = px + hx + hp[s][0], hys = hy + hp[s][1], hzs = pz + hz + hp[s][2]; let dx = an[s][0] - hxs, dy = an[s][1] - hys, dz = an[s][2] - hzs, r = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3; dx /= r; dy /= r; dz /= r; { const Lm = L1 + L2, a0 = Lm * .975, m = Lm * .9985 - a0; r = r > a0 ? a0 + m * (1 - Math.exp(-(r - a0) / m)) : Math.max(r, L1 * .4); }
      let ex = S[f + 8], ey = S[f + 9] + .02, ez = S[f + 10]; const ed = ex * dx + ey * dy + ez * dz; ex -= dx * ed; ey -= dy * ed; ez -= dz * ed; const el = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1; ex /= el; ey /= el; ez /= el;
      const ca = clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1), sa = Math.sqrt(1 - ca * ca), ux = dx * ca + ex * sa, uy = dy * ca + ey * sa, uz = dz * ca + ez * sa, X = [ey * dz - ez * dy, ez * dx - ex * dz, ex * dy - ey * dx], Y = [-ux, -uy, -uz], Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], UW = Q.basis([], X, Y, Z), th = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1));
      // the bones of the leg are not quite straight down in rest: turn the wanted direction back by that
      const r1 = REST(skel, up + 1), r2 = REST(skel, up + 2), U = Q.mul([], UW, r1), LW = Q.mul([], Q.mul([], UW, RX(th)), r2), FW = [S[f + 3], S[f + 4], S[f + 5], S[f + 6]];
      const ul = Q.mul([], Q.inv([], hq), U), ll = Q.mul([], Q.inv([], U), LW), fl = Q.mul([], Q.inv([], LW), FW), tl = RX(S[f + 7]); for (let k = 0; k < 4; k++) { q[up * 4 + k] = ul[k]; q[up * 4 + 4 + k] = ll[k]; q[up * 4 + 8 + k] = fl[k]; q[up * 4 + 12 + k] = tl[k]; }
    }
    return P;
  };
  const REST = (skel, i) => { const c = skel._r || (skel._r = {}); return c[i] || (c[i] = Q.from([], [skel.off[i * 3], skel.off[i * 3 + 1], skel.off[i * 3 + 2]], [0, -1, 0])); };   // bone direction -> straight down
})();
/* ==== src/core/42-moves.js ==== */
/* Moves of our own, written as keys on beats: [beat, { what changes }]. What a key does not say stays as it was. Numbers: see DN.Rig (41-rig.js).
   L R = arms [side out, up, forward] in arm lengths from the shoulder (or from 'hip' 'head' 'chest' in metres), A = both; l r = feet [side out, forward, toes out, lift, heel], F = both; w = weight -1 right foot .. 1 left foot; h = hands.
   DN.MOVES[id] = { id, beats, e: energy 1..3, tag, use: 'v'erse 'p're 'c'horus 'b'reak 'i'ntro 'o'utro, ... } */
(function () {
  'use strict';
  const M = DN.MOVES = {}, NEG = ['x', 'yaw', 'roll', 'cy', 'cr', 'ix', 'ny', 'nr', 'w', 'turn'];
  const add = (id, m, keys) => { M[id] = { id, beats: 8, e: 2, tag: '', use: '', ...m, keys }; };
  /* the same keys for the other side */
  const flip = k => { const o = { ...k }; for (const n of NEG) if (n in o) o[n] = -o[n]; const sw = (a, b) => { const x = k[a], y = k[b]; delete o[a]; delete o[b]; if (x !== undefined) o[b] = x; if (y !== undefined) o[a] = y; }; sw('L', 'R'); sw('l', 'r'); sw('sl', 'sr'); sw('fl', 'fr'); if (Array.isArray(k.h)) o.h = [k.h[1], k.h[0]]; return o; };
  const mm = (half, keys) => keys.concat(keys.map(([t, k]) => [t + half, flip(k)]));
  /* mirrored fx: list of [fx, mirrored after half] */
  const up = (o, at, e, more) => ({ from: o, at, e, ...more });

  /* arms that come back often */
  const A = {
    dn: [.16, -.94, .1], soft: { at: [.26, -.72, .34], e: [.7, -.4, -.7] }, low: { at: [.36, -.86, .12] }, bent: { at: [.2, -.5, .55], e: [.8, -.5, -.7] }, back: { at: [.42, -.55, -.42], e: [.7, .3, -.8] },
    hip: up('hip', [.15, .07, .045], [1, .05, -.35], { p: 'in', w: 28 }), hipb: up('hip', [.14, .05, -.06], [.8, .1, -.8], { p: 'in', w: 20 }),
    up: { at: [.12, .98, .06], e: [1, 0, 0] }, V: { at: [.58, .79, .08], e: [1, -.3, -.1] }, side: { at: [.97, .04, .12] }, sideup: { at: [.86, .46, .1] }, sidedn: { at: [.78, -.58, .1] }, diag: { at: [-.35, .72, .45], e: [1, 0, .1] },
    goal: { at: [.56, .5, .12], e: [1, -.15, -.1], p: 'front' }, goaldn: { at: [.5, -.44, .14], e: [1, .35, .05] }, T: { at: [.98, .02, .1], p: 'down' },
    chest: up('chest', [.05, .02, .2], [1, -.12, .15], { p: 'back' }), heart: up('chest', [.045, -.03, .18], [1, -.25, .1], { p: 'back' }), cross: up('chest', [-.09, .045, .17], [.8, -.6, .4], { p: 'back' }), fwd: { at: [.02, .02, .97], p: 'down' }, stop: { at: [.12, .06, .9], p: 'front', w: -62 },
    chin: up('head', [.03, -.04, .13], [.8, -.8, .3], { p: 'back' }), cheek: up('head', [.085, .035, .09], [.9, -.7, .1], { p: 'in' }), nape: up('head', [.07, .07, -.11], [1, .25, .15], { p: 'front' }), brow: up('head', [.1, .15, .1], [1, .1, .2], { p: 'down' }), ear: up('head', [.13, .06, .0], [1, -.2, .1], { p: 'in' }),
    crown: up('head', [.15, .27, .03], [1, .05, -.05], { p: 'down', w: 30 }), clap: up('chest', [.032, -.02, .3], [1, -.55, -.1], { p: 'in', w: -32 }), clapup: up('head', [.034, .3, .08], [1, .1, .1], { p: 'in', w: -30 }), clapdn: up('hip', [.012, .02, .3], [1, -.1, -.3], { p: 'in' }),
    fan: up('head', [.2, .05, .06], [1, -.6, 0], { p: 'front', w: -25 }), pray: up('chest', [.015, .03, .22], [1, -.25, 0], { p: 'in', w: 0 })
  };
  const on = (a, o) => ({ ...(Array.isArray(a) ? { at: a } : a), ...o });
  DN.ARMS = A;

  /* ==== simple steps of our own: danced when the file with the taped dances cannot be had ==== */
  add('bounce', { beats: 4, e: 1, tag: 'groove', use: 'vio', d: .5, bounce: [.05, 1] }, mm(2, [
    [0, { F: [.15, 0, 14], w: .45, yaw: 10, cy: 6, cr: -5, roll: 4, y: -.03, L: { at: [.3, -.52, .42], e: [.9, -.3, -.7] }, R: { at: [.36, -.6, -.05], e: [.9, 0, -.8] }, h: 'relax', ny: 6, nr: 4, face: { fun: .4 } }],
    [1, { w: .55, cr: -8, L: { at: [.34, -.44, .46], e: [.9, -.2, -.7] }, nr: 7 }]]));
  add('sidestep', { e: 1, tag: 'step', use: 'vio', bounce: [.035, 1, 0], d: .5 }, mm(4, [
    [0, { l: [.34, 0, 14], r: [.12, 0, 12], w: .8, y: -.05, yaw: 6, cr: -5, L: { at: [.5, -.62, .2] }, R: { at: [.1, -.45, .6], e: [.9, -.4, -.5] }, h: 'relax', ny: 8 }],
    [1, { r: [-.14, .02, 26, 0, 26], w: .9, y: -.02, cr: 8, roll: -5, cy: -6, L: { at: [.62, .1, .34], e: [.8, -.7, -.2], p: 'in' }, R: { at: [.12, -.62, .42] }, h: ['point', 'relax'], nr: -6, sl: 6, face: { joy: .5 } }],
    [2, { r: [.12, 0, 12], w: -.35, y: -.05, yaw: -4, cr: 3, roll: 0, cy: 0, L: { at: [.2, -.52, .52] }, R: { at: [.5, -.62, .15] }, ny: -6, h: 'relax' }],
    [3, { l: [.06, .04, 20, 0, 24], w: -.75, y: -.02, cr: -8, roll: 5, R: { at: [.62, .1, .34], e: [.8, -.7, -.2], p: 'in' }, L: { at: [.12, -.62, .42] }, nr: 6, h: ['relax', 'point'] }]]));
  add('sway', { e: 1, tag: 'sway', use: 'vo', sex: 'f', flow: 1, fx: [['sway', 0, 8, 1.15, 1]] }, mm(4, [
    [0, { F: [.14, 0, 12], w: 0, y: -.05, L: A.hip, R: { at: [.3, -.6, .5], p: 'down' }, h: ['relax', 'open'], ny: -8, face: { fun: .5 } }],
    [1, { R: { at: [.62, -.1, .55], p: 'down', w: -15 }, ny: -14 }],
    [2, { R: { at: [.74, .42, .3], p: 'front', w: 20 }, ny: -16, nr: 5 }],
    [3, { R: { at: [.35, .62, .3], e: [1, -.3, 0], p: 'front', w: -10 }, ny: -4, nr: -4 }]]));
  add('heels', { e: 1, tag: 'step', use: 'vi', bounce: [.035, 1], d: .4 }, mm(4, [
    [0, { l: [.16, .2, 24, 0, -24], r: [.1, 0, 14], w: -.75, y: -.07, cp: 7, cy: -8, L: { at: [.62, -.45, .5], p: 'up' }, R: { at: [.5, -.5, .3], p: 'up' }, h: 'open', ny: 10, nr: 4 }],
    [1, { l: [.1, 0, 14], w: 0, y: -.03, cp: 0, cy: 0, A: A.cross, h: 'fist', ny: 0, nr: 0 }],
    [2, { r: [.16, .2, 24, 0, -24], w: .75, y: -.07, cp: 7, cy: 8, A: { at: [.6, -.46, .42], p: 'up' }, h: 'open', ny: -10, face: { joy: .5 } }],
    [3, { r: [.1, 0, 14], w: 0, y: -.03, cp: 0, cy: 0, L: A.clap, R: A.clap, ny: 0 }]]));
  const fin = (id, m, keys) => add(id, { beats: 4, e: 3, tag: 'finish', use: 'f', loop: false, d: .34, ...m }, keys);
  const F0 = { F: [.14, 0, 14], w: 0, y: -.06, A: { at: [.3, -.5, .4], e: [.9, -.2, -.5] }, h: 'relax' };
  fin('fin_sky', { bounce: null }, [[0, { ...F0, w: -.4, y: -.12, cy: -20, R: { at: [-.2, -.55, .55], e: [1, 0, 0] }, L: { at: [.5, -.4, -.2] }, np: 8, h: 'fist' }],
    [1, { l: [.12, 0, 12], w: .6, y: -.03, cy: 10, A: A.cross, np: 0 }],
    [2, { l: [.4, .04, 34], r: [.3, -.04, 20, 0, 16], w: .55, y: -.22, cy: 14, cr: -11, R: { at: [.3, .94, .06], p: 'front' }, L: A.hip, h: ['relax', 'point'], ny: -14, np: -20, nr: 4, d: .26, face: { joy: 1, a: .5 } }], [3.2, { np: -4, ny: -4, nr: 6, f: 1, face: { joy: 1 } }]]);
  /* ==== round about the dance ==== */
  const pose = (id, m, keys) => add(id, { e: 0, tag: 'mode', use: '', flow: 1, big: 1.2, ...m }, keys);
  pose('x_idle', { bpm: 60, bounce: [.008, 4, 0, 1] }, [[0, { l: [.12, .02, 14], r: [.13, -.02, 18], w: .5, y: -.02, roll: 5, cr: -5, L: A.dn, R: A.hip, h: 'relax', ny: 6, nr: 3 }], [3, { ny: -10, cy: -4, np: 2 }], [5, { ny: 4, w: .4, L: { at: [.2, -.9, .18] }, face: { fun: .3 } }], [8, { w: -.5, roll: -5, cr: 5, L: { at: [.2, -.9, .02] }, R: { at: [.18, -.86, .22] }, l: [.13, .02, 18], ny: -4, nr: -3 }], [11, { ny: 14, np: -2 }], [13, { ny: 0, np: 0, cy: 3 }]]);
  M.x_idle.beats = 16;
  pose('ready', { mode: 'ready', beats: 4, beat: 1, flow: 0, d: .5, bounce: [.035, 1], fx: [['nod', 0, 4, .7]] }, mm(2, [[0, { F: [.17, 0, 17], w: .4, y: -.06, cr: -4, L: { at: [.2, -.7, .36], e: [.5, -.4, -.8] }, R: { at: [.24, -.82, .2], e: [.5, -.3, -.8] }, h: 'relax', ny: 0, face: { fun: .6 } }], [1, { w: .1, cr: -2 }]]));
  pose('x_greet', { beats: 8, bpm: 110, loop: false, flow: 0, d: .5, bounce: [.015, 2], fx: [['wrist', 1, 3.4, 1.1, .7, 2], ['sway', 1, 4, .6, 1]] }, [[0, { ...F0, A: A.dn, cy: 0 }], [.9, { R: { at: [.52, .62, .3], e: [1, -.5, 0], p: 'front' }, L: A.hip, w: .5, cr: -7, nr: 9, h: ['relax', 'open'], y: -.03, face: { joy: 1, a: .3 } }], [4.6, { nr: 5 }], [5.4, { R: A.dn, L: A.dn, w: -.2, cr: 0, nr: 0, h: 'relax', face: { fun: .7 } }], [7, { w: .3 }]]);
  pose('x_win', { beats: 8, bpm: 126, flow: 0, d: .36, fx: [['jump', .3, .7, .22, .06, 40], ['jump', 1.3, .7, .22, .06, 40], ['wrist', 4, 3, .8, .5, 3]] }, [[0, { F: [.14, 0, 14], w: 0, y: -.1, cr: 0, A: { at: [.4, .1, .4], e: [1, -.4, 0] }, h: 'fist', ny: 0, nr: 0, face: { joy: 1, a: .8 } }], [.6, { A: { at: [.3, .94, .1] }, np: -12 }], [1, { A: { at: [.4, .3, .4], e: [1, -.4, 0] }, np: 0 }], [1.6, { A: { at: [.3, .94, .1] }, np: -12 }], [2.2, { F: [.17, 0, 16], y: -.09, A: A.clap, h: 'open', np: 4 }], [3, { w: .5, cr: -6, A: { at: [.6, -.2, .5], p: 'up' } }], [4, { l: [.2, 0, 18], w: .6, A: { at: [.7, .62, .2], p: 'front' }, nr: 7, y: -.05, face: { joy: 1 } }], [5, { w: -.4, cr: 6, nr: -7 }], [6, { w: .5, cr: -6, nr: 7 }], [7, { w: 0, cr: 0, A: { at: [.4, -.2, .5], e: [1, -.2, 0] }, h: 'fist', nr: 0, y: -.08 }]]);
  pose('x_lose', { beats: 8, bpm: 66, bounce: [.012, 4, 0, 1] }, [[0, { F: [.12, 0, 14], w: 0, y: -.05, cp: 20, A: { at: [.1, -.92, .3] }, h: 'relax', np: 30, sl: -4, sr: -4, face: { sorrow: .8 } }], [2, { ny: 9, np: 34 }], [3, { ny: -9 }], [4, { ny: 6, cp: 15, np: 24 }], [6, { cp: 12, np: 8, ny: 0, nr: 6, w: .3, L: { at: [.2, -.86, .3] }, face: { sorrow: .5, fun: .3 } }]]);
  pose('stumble', { mode: 'x', beats: 2, loop: false, flow: 0, d: .3, big: 1 }, [[0, { ...F0, A: { at: [.6, -.3, .2] }, cp: 6 }], [.35, { cp: 24, cr: 16, cy: 14, w: -.5, y: -.1, L: { at: [.7, .55, .25], e: [1, -.2, 0] }, R: { at: [.75, -.1, .55], e: [1, .2, 0] }, h: 'open', np: 10, nr: -10, ny: 12, face: { o: .8, sorrow: .4 } }], [.95, { cp: 4, cr: -14, cy: -10, w: .4, y: -.12, L: { at: [.85, .1, .3] }, R: { at: [.75, .6, .1], e: [1, -.2, 0] }, np: 0, nr: 9, ny: -6 }], [1.6, { cp: 4, cr: 0, cy: 0, w: 0, y: -.06, A: { at: [.4, -.4, .4], e: [1, -.1, -.4] }, h: 'relax', nr: 0, ny: 0, face: { fun: .4 } }]]);
  /* ==== taped people (assets/moves.bin, see dev/motion/clips.js): waiting, greeting, joy and sorrow. One beat = one second; alt = what is played without the file ==== */
  const cap = (id, mode, beats, m) => { M[id] = { id, mode, beats, bpm: 60, cap: id, alt: 'x_' + (mode === 'show' ? 'idle' : mode), h: 'relax', ...m }; };
  const smile = { fun: .5 }, sad = { sorrow: .6 };
  cap('idle1', 'idle', 9.9, { sex: 'f', h: [[-1, ['relax', 'open']]], face: [[-1, smile], [5, { fun: .2 }]] });
  cap('idle2', 'idle', 6.6, { sex: 'f', face: [[-1, { fun: .3 }], [2, smile]] });
  cap('idle5', 'idle', 3.4, { sex: 'f', h: 'open', face: smile });
  cap('idle3', 'idle', 5, { sex: 'm', face: [[-1, { fun: .2 }], [2, smile]] });
  cap('idle4', 'idle', 3.7, { sex: 'm', face: smile });
  cap('greet', 'greet', 3.4, { h: 'open', face: [[-1, smile], [.5, { joy: 1, a: .3 }], [2.6, smile]] });
  cap('greet2', 'greet', 3.9, { h: 'open', face: { joy: 1 } });
  cap('win1', 'win', 7.4, { h: 'open', face: { joy: 1, a: .3 } });
  cap('win2', 'win', 6.8, { h: [[-1, ['relax', 'relax']], [.5, ['fist', 'fist']]], face: [[-1, smile], [.5, { joy: 1 }]] });
  cap('win3', 'win', 5.2, { h: 'open', face: { joy: 1 } });
  cap('lose1', 'lose', 7, { face: sad }); cap('lose2', 'lose', 2.6, { face: sad }); cap('lose3', 'lose', 6, { face: sad });
  cap('show1', 'show', 24, { cap: 'l', from: 36, bpm: 91.5, face: smile }); cap('show2', 'show', 24, { cap: 'm', from: 124, bpm: 91.5, face: [[-1, smile], [16, { joy: .8 }]] }); cap('show3', 'show', 16, { cap: 'm', from: 172, bpm: 91.5, face: smile });
})();
/* ==== src/core/43-choreo.js ==== */
/* DN.Moves.clip(id): the states of a move or of a run (a piece of a taped dance: 's28' = tape s from beat 28). DN.Choreo.make(song, seed): what is danced at which beat. Runs in Node. */
(function () {
  'use strict';
  const { Rig, MOVES: M, clamp } = DN, made = {}, Mv = DN.Moves = { caps: null, ready: false };
  Mv.use = (buf, more) => { Mv.caps = more ? { ...Mv.caps, ...Rig.unpack(buf) } : Rig.unpack(buf); Mv.ready = true; for (const id in made) delete made[id]; };
  /* hands on the tapes: [beat, left, right], from that beat on */
  const HANDS = {
    s: 'r r;28 r p;31 r r;36 o o;40 r r;43 o o;45 r r;48 r o;50 r r;55 o o;60 f f;63 r r;69 f f;71 o o;74 r r;75 o o;80 o o;83 r r;84.5 o r;86 r r;88 o o;91 r r;96.5 o r;98 r r;99 f o;101 r r;102.6 o o;105 r r;106 o o;108 o o;109.6 r p;111 o o;113.6 r p;115 r r;116 p r;117.5 o o;119 r r;120 o o;121 f f;123 r r;123.7 r p;125 r o;126 p r;127 o r;128 r r;131 o o;131.8 r e',
    l: 'r r;34.5 o o;36 r r;39 o o;40 r r;42.5 o o;43.6 p r;47 o r;48 r r;50.5 o o;52 r r;54.5 o o;56 r r;58.5 o o;59.6 r r;61 o o;63 r r',
    m: 'r r;76.6 p r;78 r r;81.5 o o;83 r r;85 o o;87 r r;88 r o;89 r r;92.6 o r;94 r r;97.7 o o;99 r r;102 r o;103 o r;104 o o;105 r r;108.6 o o;110 r r;111 o o;112 r r;113 o o;115 r r;120 o r;121 r r;122 r o;124 r r;129 o r;130 r r;132 o r;133 r o;134 r r;137 o o;139 r r;140 o o;144 h h;147 r r;148 o o;151 r r;152 o r;153 r o;155 o r;156 r r;157 o o;163 r r;165 o o;167 r r;173 o o;174 r r;175 o r;176 r r;179 r p;180 r r;184 o o;186 r r;189 r p;190.6 o o;192 r r;192.7 p r;194 r r;197 o o;199 r r;202.6 o o;204 r r',
    a: 'r r;1 r o;2 r r;3.5 o r;4.5 r r;6 r o;7 r r;9 f f;13 o o;18 o r;19.5 r r;22 o o;24 r r;27 o o;29 r r;31 e e;33 r r;35 o r;40 r r;42 f f;44 r r;47 p r;49.5 o o;51 o r;52 o o',
    b: 'o r;2.5 o o;6.5 r r;9 o r;10 o o;14.5 r r;18.5 o r;19 o o;21 o r;22 r r;24.5 o r;25.5 r r;27.5 o r;28 o o;31.5 r r;32.5 o o',
    c: 'r r;2.5 r o;4 r r;5 o r;6.5 r r;7 r p;7.5 o o;10 r o;11 r r;12 o r;13.5 r r;17.5 o o;20 r r;21 o o;23 r r;24 p r;24.5 o o;28 o r;29 r r',
    d: 'o o;1.5 o r;2.5 r r;3 r o;3.5 o o;5.5 r o;6.5 r r;7 o r;8 o o;9.5 o r;10 r r;14 o r;14.5 o o;17 r o;18.5 o o;19.5 r o;20.5 o o;21 o r;22 r r;23 r o;24 r r;25 o r;26 r r;27 r o',
    e: 'r r;1 r o;1.5 o o;3 r p;4 o o;4.5 p r;5 r r;5.5 r p;6.5 r r;7 p r;9 r r;9.5 r o;10.5 r r;12 o r;13 r r;14 r o;15 r r;16 o r;19 r r;20 o o',
    f: 'o o;6.5 o r;7.5 r o;9.5 o o;10.5 r o;11.5 o o;13.5 r r;33 o o;34 r r;35 o o;36 r r;37 o o;38 r r;39 o o;40.5 r r'
  }, HN = { r: 'relax', o: 'open', f: 'fist', p: 'point', e: 'peace', h: 'heart', t: 'thumb' }, marks = {};
  const hands = t => marks[t] || (marks[t] = HANDS[t].split(';').map((l, i) => { const a = l.split(' '); return i ? [+a[0], [HN[a[1]], HN[a[2]]]] : [-999, [HN[a[0]], HN[a[1]]]]; }));
  /* faces go by the bar, so that a face stays long enough to be read */
  const FACES = [{ fun: .7 }, { joy: .9 }, { fun: .9 }, { joy: .6, fun: .3 }, { fun: .5 }, { joy: 1 }];
  const run = /^([slma-f])(\d+)$/;
  /* without the file something calm of ours is danced */
  Mv.clip = id => {
    let c = made[id]; if (c) return c; const m = M[id], r = !m && run.exec(id), b = Mv.caps && Mv.caps[m && m.cap || r && r[1]];
    if (r && b) { const a = +r[2], fc = []; for (let i = -2; i < 12; i++) fc.push([i * 4, FACES[(((a >> 2) + i) * 5 % 6 + 6) % 6]]); c = { ...b, id, beats: 32, loop: false, o: b.o + a * b.R, hands: hands(r[1]).map(h => [h[0] - a, h[1]]), faces: fc }; }
    else if (m && m.cap && b) { const h = m.h || 'relax'; c = { ...b, id, o: b.o + (m.from || 0) * b.R, beats: m.beats, loop: false, hands: Array.isArray(h[0]) ? h : [[-1, Array.isArray(h) ? h : [h, h]]], faces: Array.isArray(m.face) ? m.face : m.face ? [[-1, m.face]] : [] }; }
    else c = Rig.bake(m && m.keys ? m : M[m ? m.alt || 'x_idle' : ['bounce', 'sidestep', 'sway', 'heels'][(+r[2] >> 3) % 4]]);
    return made[id] = c;
  };
  /* ---------- the phrases: eight beats each, [tape, first beat, how fast hands and feet are (metres a second), what for: i intro v verse p before the chorus b break o end] ---------- */
  const BPM = { s: 129.6, l: 91.5, m: 91.5, a: 101, b: 117, c: 97, d: 97, e: 97, f: 98 };
  /* TABLE: written by dev/motion/table.js */
  const SIG = {
    s28: { v: 0.97, use: 'cbo', s: [40,51,176,7,-4,19,22,5,1,39,17,2,-25,-1,-27,-1,-9,30,4,0,-8,5,13,0,0,0,2,-1,-1,15,0] },
    s36: { v: 0.93, use: 'co', s: [-13,64,185,-2,4,10,31,20,-17,31,17,-15,2,24,-23,14,-19,21,4,-10,2,16,-10,-1,2,3,-14,12,12,0,0] },
    s44: { v: 0.76, use: 'cpvo', s: [17,63,178,1,1,15,10,-5,21,16,27,-4,3,-5,20,48,-4,36,4,5,-36,4,3,0,0,0,0,0,0,15,15] },
    s52: { v: 0.64, use: 'vpi', s: [16,53,156,-1,2,4,9,12,0,-37,43,0,1,2,1,0,3,10,4,23,-1,4,58,0,0,0,0,0,0,15,15] },
    s60: { v: 0.78, use: 'b', s: [-43,48,155,3,-2,23,17,13,-10,27,30,-6,-10,1,-4,-28,-2,-11,4,44,-18,4,-46,0,0,0,0,0,0,15,15] },
    s68: { v: 1.2, use: 'bp', s: [10,64,206,1,-1,20,-3,-1,-20,-4,4,-11,13,4,2,10,5,7,11,-1,-9,12,6,3,7,6,1,7,5,0,0] },
    s76: { v: 1.21, use: 'cb', s: [43,48,170,1,1,6,10,-13,24,16,29,9,2,1,3,26,20,-11,4,-9,-32,9,12,0,0,0,20,2,4,15,0] },
    s84: { s: [-12,64,176,-1,3,6,34,26,-20,6,19,5,9,15,-28,6,-5,1,4,-12,-17,20,-12,0,0,0,2,-4,18,15,0] },
    s92: { v: 1.42, use: 'bp', s: [-64,8,167,4,1,4,-2,16,8,36,-20,0,15,-1,-24,35,-5,31,40,15,-4,4,-2,-20,-23,4,0,0,0,0,15] },
    s100: { v: 1.15, use: 'cb', s: [15,52,194,0,-2,-10,64,-15,-55,43,15,0,1,1,-4,-5,-5,72,180,16,-8,4,14,0,-1,4,0,0,0,0,15] },
    s108: { v: 0.74, use: 'cpvo', s: [-20,62,176,-4,-3,43,28,14,-22,30,18,-6,9,7,-23,9,0,37,4,10,-43,6,13,0,0,0,12,1,-9,15,0] },
    s116: { v: 1.18, use: 'cb', s: [-3,65,170,0,-2,38,17,1,-20,26,38,5,39,-8,20,-43,13,1,4,17,-52,17,7,0,0,0,-18,-4,7,15,0] },
    s120: { s: [27,57,173,15,6,5,27,34,13,22,33,12,42,0,4,46,4,52,23,46,-23,4,5,1,-7,-6,0,0,0,0,15] },
    s124: { v: 0.98, use: 'cbo', s: [-44,44,171,-4,-2,14,9,9,-19,29,13,-2,6,-6,1,38,-14,12,4,0,-29,7,18,0,0,0,0,6,-9,15,0] },
    s132: { s: [-33,56,174,7,0,17,7,6,-45,37,-6,2,1,-4,11,18,0,26,4,2,-42,4,-2,0,0,0,-5,0,-1,15,0] },
    l36: { v: 0.37, use: 'vi', s: [-6,65,175,-1,-2,29,7,-15,-22,-3,16,-10,-2,-9,14,3,6,1,4,21,-5,4,4,5,0,2,0,0,0,0,15] },
    l44: { v: 0.37, use: 'v', s: [30,57,172,4,1,30,27,-35,-23,1,14,-1,20,-1,4,1,8,31,4,-3,6,4,-4,-4,0,4,0,0,0,0,15] },
    l52: { v: 0.4, use: 'vi', s: [-2,65,172,1,3,30,1,-13,-24,38,23,1,-4,5,11,-3,-1,3,4,1,-7,4,-8,0,0,0,1,4,3,15,0] },
    l60: { s: [18,62,166,2,0,15,28,36,10,39,35,-19,5,0,14,3,-12,0,4,5,-7,6,8,0,0,0,1,1,5,15,0] },
    m76: { v: 0.93, use: 'cpvo', s: [33,56,173,-4,-1,25,11,18,0,34,21,-33,16,21,-7,-24,3,13,4,-1,-15,4,10,3,2,3,0,0,0,0,15] },
    m84: { v: 0.77, use: 'cpvo', s: [-22,61,177,3,-2,31,35,25,-26,29,15,-26,-30,8,14,-23,-8,11,4,-5,-9,4,3,9,0,-1,0,0,1,0,15] },
    m92: { v: 0.84, use: 'cpvo', s: [2,65,168,-2,0,17,20,36,-10,36,32,-17,20,1,13,7,-3,10,12,-11,-2,4,2,-5,5,-3,0,0,0,0,15] },
    m100: { v: 0.91, use: 'cbo', s: [-2,65,172,2,0,27,29,11,-12,30,22,21,-7,-12,6,12,9,16,4,4,-5,4,2,3,0,0,0,0,0,0,15] },
    m108: { v: 1.26, use: 'bp', s: [59,27,178,1,-7,20,25,-9,10,25,14,5,8,33,0,14,-4,19,4,-5,3,4,4,2,0,2,6,0,2,0,0] },
    m116: { v: 0.67, use: 'bp', s: [-10,-64,181,-3,-6,-31,60,-1,47,42,-1,-3,-7,-19,0,-26,11,-10,5,15,-15,4,-15,-9,4,-2,0,0,0,0,15] },
    m124: { v: 0.35, use: 'vi', s: [-10,64,174,6,-2,35,-2,1,-13,68,-3,-4,-3,-5,1,-8,7,8,4,-12,-10,4,3,0,0,0,0,1,0,15,15] },
    m128: { s: [20,62,177,2,0,6,12,14,-21,50,27,1,-2,0,1,9,-7,2,4,3,-7,4,3,0,0,0,0,0,0,15,15] },
    m132: { v: 0.64, use: 'vpio', s: [-9,64,169,0,0,15,42,12,-19,32,11,5,-4,2,4,-10,7,3,4,6,-6,4,2,0,0,0,-8,1,-1,15,0] },
    m140: { v: 0.23, use: 'i', s: [0,65,136,0,4,11,12,25,-7,12,26,2,18,4,-1,20,5,6,4,16,-4,4,22,0,0,0,0,0,0,15,15] },
    m148: { v: 0.88, use: 'pv', s: [2,65,159,0,-1,27,4,15,-32,2,10,-2,-5,-4,4,-5,-15,12,4,3,-24,8,4,0,0,0,14,0,3,15,0] },
    m156: { v: 0.22, use: 'i', s: [-18,62,164,-2,1,-9,5,29,-19,5,23,-4,2,0,17,13,19,8,11,-10,-20,4,9,-2,0,6,0,0,0,0,15] },
    m164: { v: 0.32, use: 'iv', s: [-4,65,165,-1,0,12,10,36,-40,28,3,-11,8,-4,4,-2,22,15,4,13,-1,4,6,-2,1,-2,0,0,0,0,15] },
    m172: { v: 0.72, use: 'vp', s: [-18,62,168,3,0,-10,16,20,7,22,27,5,1,5,-9,12,-9,11,4,11,-11,4,4,0,0,0,-4,1,5,15,0] },
    m180: { v: 0.39, use: 'vi', s: [2,65,171,0,-1,22,12,17,-15,52,-5,5,-12,-1,-7,-17,-5,0,4,5,-21,8,-31,0,0,0,6,0,10,15,0] },
    m188: { v: 0.82, use: 'pvo', s: [-43,48,172,6,-5,20,24,29,-24,36,14,16,-17,-4,1,-12,7,22,4,10,-8,4,7,1,0,-4,-6,2,1,0,0] },
    m196: { v: 1, use: 'pb', s: [7,65,179,1,0,6,28,42,9,36,35,-9,9,-8,-1,9,-13,17,5,11,5,4,14,-4,1,-10,0,0,0,0,0] },
    m204: { s: [-19,62,172,3,-5,45,20,7,-20,61,-9,-8,-21,-8,4,-10,3,0,4,-7,-2,4,9,0,0,0,-1,2,-3,15,0] },
    b20: { s: [-3,64,180,0,0,39,22,28,-31,52,-1,-1,-1,0,14,12,8,1,4,2,-37,55,-19,0,0,0,3,-1,8,15,0] },
    a44: { s: [0,65,170,-1,2,42,29,18,-32,24,26,-8,-3,11,6,-1,8,7,5,-4,-6,4,10,4,1,6,0,0,0,0,15] },
    a0: { v: 0.54, use: 'vpio', s: [15,63,149,0,0,21,22,13,-11,20,23,0,0,0,0,0,0,20,4,-5,-14,4,13,0,0,0,0,0,0,15,15] },
    a8: { v: 0.83, use: 'cpvo', s: [19,62,156,0,1,34,27,14,-8,19,24,17,3,-7,2,4,2,18,12,-6,2,4,5,6,-4,2,0,0,0,0,15] },
    a16: { v: 0.77, use: 'cpvo', s: [-33,56,161,1,-3,43,32,14,-22,48,-1,2,-3,-3,-23,-13,-2,15,4,-1,-46,20,20,0,0,0,0,0,-2,15,0] },
    a24: { v: 0.54, use: 'vpio', s: [21,58,151,0,-2,44,33,1,-33,26,41,0,-8,1,0,-10,0,15,5,-1,-10,4,8,-1,-1,0,0,0,0,0,15] },
    a32: { v: 1.2, use: 'cbp', s: [-7,64,154,-1,0,22,25,26,-22,18,27,-25,-4,0,18,-3,4,6,4,4,-29,10,-1,0,0,0,-3,1,-3,15,0] },
    a40: { v: 0.72, use: 'cpvo', s: [48,43,167,-1,0,17,19,-38,13,23,39,-8,-1,-3,32,2,-22,0,4,15,54,51,10,0,0,0,-24,5,-32,15,0] },
    a48: { v: 1.01, use: 'cbp', s: [-12,63,173,4,1,40,31,19,-37,23,21,-2,-2,13,9,-1,8,9,4,2,-6,4,-2,0,0,0,6,1,6,15,0] },
    b0: { v: 0.76, use: 'cpvo', s: [3,65,152,0,0,45,30,4,-38,27,17,0,0,0,0,0,0,17,4,1,-19,4,2,0,0,0,0,0,0,15,15] },
    b8: { v: 0.69, use: 'cpvo', s: [-7,64,176,-2,0,41,27,23,-31,24,27,-11,-2,10,8,0,8,7,4,1,-14,4,4,2,1,0,0,0,0,15,0] },
    b16: { v: 0.65, use: 'vpo', s: [-11,63,176,-3,0,42,28,22,-28,25,29,-9,-2,11,6,-1,5,6,4,-1,-17,4,3,0,0,0,0,0,0,15,15] },
    b24: { v: 0.66, use: 'vpo', s: [17,62,166,1,0,19,27,20,-30,28,23,2,4,-6,13,6,2,-20,37,-26,0,4,3,17,-5,1,0,0,0,0,15] },
    c0: { v: 0.65, use: 'vpo', s: [-1,65,152,0,0,18,21,16,-14,20,21,0,0,0,0,0,0,14,4,1,-18,4,3,0,0,0,0,0,0,15,15] },
    c8: { s: [-4,65,167,7,-1,43,28,16,-38,23,14,8,1,-6,3,-1,-1,24,6,-2,-30,4,8,3,-3,3,1,1,0,0,15] },
    c16: { v: 0.71, use: 'cpvo', s: [-3,63,153,2,-1,14,27,18,-42,25,4,5,3,-1,6,5,6,-61,13,-21,-24,4,-2,8,15,-8,0,0,0,0,15] },
    c24: { v: 0.65, use: 'vpo', s: [5,64,180,8,0,27,27,15,-8,26,26,17,2,-1,0,-1,4,17,4,2,-27,6,-5,0,0,-3,22,-1,4,0,0] },
    c32: { v: 0.98, use: 'cbp', s: [-3,64,161,1,3,13,23,21,-14,20,23,1,10,-4,-3,12,-3,5,5,2,-16,4,-3,2,-1,-1,2,1,1,0,15] },
    d0: { v: 0.64, use: 'vpo', s: [0,65,151,0,0,45,30,4,-40,27,16,0,0,0,0,0,0,20,4,0,-17,4,2,0,0,0,0,0,0,15,15] },
    d8: { v: 0.52, use: 'vpio', s: [-1,63,156,0,-1,43,28,2,-10,20,25,1,-1,-1,-12,-1,4,14,4,6,37,11,-26,0,0,0,-10,0,0,15,0] },
    d16: { v: 0.69, use: 'cpvo', s: [19,62,167,2,-3,11,62,11,-32,24,32,3,-4,4,4,-11,-4,4,4,-6,-33,4,35,5,0,2,0,0,0,0,15] },
    e0: { v: 0.84, use: 'cpvo', s: [-60,24,154,0,0,-20,23,21,-27,27,7,0,0,0,0,0,0,11,8,28,13,4,14,0,0,0,0,0,0,0,15] },
    e8: { v: 0.64, use: 'vpo', s: [29,58,160,-1,1,39,50,-3,-32,19,28,-26,19,2,4,-1,2,38,10,3,-7,4,-3,14,2,7,0,0,0,0,15] },
    e16: { v: 0.63, use: 'vpo', s: [9,64,169,5,0,35,31,19,-9,14,23,13,11,-7,5,1,2,38,14,25,-21,4,4,1,0,0,7,0,1,0,0] },
    f0: { v: 0.66, use: 'vpo', s: [0,65,145,0,0,45,29,5,-41,27,13,0,0,0,0,0,0,12,4,0,-20,4,2,0,0,0,0,0,0,15,15] },
    f8: { v: 1.01, use: 'cbp', s: [10,64,148,-3,0,26,26,2,-33,30,18,-1,1,-11,1,-1,-2,7,4,3,-7,4,-6,0,0,0,0,0,0,15,15] },
    f16: { v: 0.93, use: 'cbp', s: [6,63,147,0,1,26,24,17,-27,6,13,-10,-6,-6,13,3,19,-48,12,-28,-15,4,-3,10,7,3,0,0,0,0,15] },
    f24: { v: 0.94, use: 'cbp', s: [-13,63,172,-8,-2,10,25,21,-34,27,16,3,-8,-3,10,-10,4,30,16,0,-2,4,-4,-17,-3,6,0,0,0,0,15] },
    f32: { v: 0.85, use: 'cpvo', s: [27,59,166,0,0,18,22,7,6,25,17,-1,-5,2,0,-5,-1,9,4,-2,-7,4,-6,0,0,0,2,2,1,15,15] }
  };
  /* END TABLE */
  const PH = Object.keys(SIG).filter(k => SIG[k].v).map(k => ({ k, t: k[0], a: +k.slice(1), v: SIG[k].v, use: SIG[k].use }));
  /* where a dance may be left and entered: how unlike two moments are (place of hands and feet, how fast they go, which foot carries). mir = one of them danced to the other side */
  const sigs = {};
  const sig = (k, mir) => { const id = k + (mir ? '*' : ''); if (sigs[id]) return sigs[id]; const a = SIG[k] ? SIG[k].s : null; if (!a) return null; if (!mir) return sigs[id] = a; const o = [-a[0], a[1], a[2], -a[3], a[4]]; for (let i = 5; i + 5 < a.length; i += 6) o.push(-a[i + 3], a[i + 4], a[i + 5], -a[i], a[i + 1], a[i + 2]); o.push(a[a.length - 1], a[a.length - 2]); return sigs[id] = o; };
  const unlike = (a, b) => { if (!a || !b) return 1; let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s) / 100; };
  /* what the choruses are danced to: [tape, first beat, or the four phrases]. Every song of ours has its own: [which, to the other side] */
  const HOOKS = [['s', 28], ['s', 100], ['m', 76], ['s', 52, [68, 76, 36, 44]], ['b', 0], ['a', 8], ['s', 108, [108, 116, 124, 44]], ['d', 0, [0, 8, 16, 0]], ['b', 8, [8, 16, 24, 0]], ['f', 8]];
  const MINE = { heat: [2, 0], mart: [5, 0], ball: [9, 1], blink: [0, 1], roof: [1, 0], lamp: [3, 0], cloud: [2, 1], over: [0, 0], moon: [7, 0], snow: [4, 0], coin: [6, 1], orbit: [8, 1] };
  /* endings: [tape, beat, beats before the last four, where it is held] */
  const ENDS = [['s', 120, 12, 132.6], ['s', 108, 12, 120.1], ['m', 128, 12, 141.1], ['s', 44, 12, 57.2], ['b', 20, 12, 32.4], ['a', 44, 12, 56.4]];
  const WANT = { intro: .66, verse: .76, pre: .92, chorus: 1.15, break: 1.15, bridge: .8, outro: .85 }, USE = { intro: 'i', verse: 'v', pre: 'p', chorus: 'c', break: 'b', bridge: 'p', outro: 'o' };
  /* choreo = { bpm, beats, list: [{ at, n (beats of the song), id, mir, rate (beats of the tape for one of the song), sec, on: goes on from the entry before without a join, hold: beat of the tape where it stops }], at(beat) -> number of the entry } */
  DN.Choreo = { unlike: (a, am, b, bm) => unlike(sig(a, am), sig(b, bm)),
    /* the same dance for those on the left of a group: the quiet parts and the last pose are turned round, so that the group looks like a picture and its mirror; chorus and break stay all together */
    side(ch) { if (ch._side) return ch._side; const all = e => /chorus|break/.test(e.sec), list = ch.list.map((e, i) => ({ ...e, mir: all(e) ? e.mir : !e.mir, on: e.on && all(e) === all(ch.list[i - 1]) })); return ch._side = { ...ch, list, _plan: null, _side: ch }; },
    make(song, seed) {
    const r = DN.rng((seed === undefined ? song.id : seed) + '/dance'), secs = (song.secs || []).slice().sort((a, b) => a.at - b.at), all = song.beats || (secs.length ? secs[secs.length - 1].at + secs[secs.length - 1].n : 64), bpm = song.bpm;
    if (!secs.length) secs.push({ at: 0, n: all, kind: 'chorus', e: .8 });
    /* every tape at its own speed, or half or double, whichever is nearest */
    const rate = {}, far = {}, str = {}; for (const t in BPM) { let b = 9; for (const q of [.5, 1, 2]) { const l = Math.log(bpm * q / BPM[t]), w = Math.abs(l) + (l > 0 ? 0 : .02); if (w < b) { b = w; rate[t] = q; str[t] = Math.exp(l); far[t] = Math.max(0, Math.abs(l) - .24) * 5; } } }
    const own = MINE[song.id], nh = own && seed === undefined ? own : [HOOKS.map((h, i) => [far[h[0]] + r() * 1.2, i]).sort((a, b) => a[0] - b[0])[0][1], r.int(2)], h2 = HOOKS.map((h, i) => [i === nh[0] || h[0] === 's' && HOOKS[nh[0]][0] === 's' && Math.abs(h[1] - HOOKS[nh[0]][1]) < 32 ? 9 : far[h[0]] * 2 + r(), i]).sort((a, b) => a[0] - b[0])[0][1];
    const hook = []; for (const [h, mir] of [[HOOKS[nh[0]], nh[1]], [HOOKS[h2], 1 - nh[1]]]) for (let i = 0; i < 4; i++) { const a = h[2] ? h[2][i] : h[1] + i * 8; hook.push({ t: h[0], a, mir: !!mir, k: h[0] + a }); }; const inHook = k => hook.slice(0, 4).some(h => h.k === k);
    /* the end: hit on the first beat of the last bar, and hold */
    const ends = ENDS.map(e => ({ e, c: far[e[0]] * 3 + (rate[e[0]] !== 1 ? 5 : 0) + r() * 1.5 })).filter(x => all >= 24 + x.e[2]).sort((a, b) => a.c - b.c), E = (ends[0] || { e: ENDS[0] }).e, stop = Math.max(0, all - 4 - E[2]);
    const secAt = t => { let s = secs[0]; for (const q of secs) if (q.at <= t + .01) s = q; return s; }, till = s => { const i = secs.indexOf(s); return Math.min(stop, i < secs.length - 1 ? secs[i + 1].at : stop); };
    /* look for the way through the phrases that costs least: joins that do not show, long runs, the right strength, nothing too often */
    const open = new Map([[secs[0].at, [{ c: 0, last: null, run: 0, seq: null, used: null }]]]), noise = {}; let best = null;
    const count = (u, k) => { let n = 0; for (; u; u = u.p) if (u.k === k) n++; return n; }, times = [secs[0].at];
    while (times.length) { const t = times.shift(), L = open.get(t).sort((a, b) => a.c - b.c).slice(0, 28); open.delete(t);
      if (t >= stop - .01) { for (const s of L) { const j = unlike(sig(s.last ? s.last.t + (s.last.a + 8) : E[0] + E[1], s.last && s.last.mir), sig(E[0] + E[1], false)), j2 = unlike(sig(s.last ? s.last.t + (s.last.a + 8) : E[0] + E[1], s.last && s.last.mir), sig(E[0] + E[1], true)), c = s.c + Math.min(j, j2); if (!best || c < best.c) best = { ...s, c, em: j2 < j }; } continue; }
      const sec = secAt(t), end = till(sec), ch = sec.kind === 'chorus', want = (WANT[sec.kind] || .8) * (.75 + .4 * (sec.e === undefined ? .6 : sec.e));
      for (const s of L) { let opts; if (ch) { let k = 0, q = sec.at; while (q < t - .01) { q += 8 / rate[hook[k % 8].t]; k++; } opts = [hook[k % 8]]; } else opts = PH;
        for (const o of opts) for (const mir of ch ? [o.mir] : [false, true]) { const len = 8 / rate[o.t], n = Math.min(len, end - t), goes = s.last && s.last.t === o.t && s.last.a + 8 === o.a && s.last.mir === mir && s.last.full; let c = 0;
          if (!goes && s.last) { c += .15 + unlike(sig(s.last.t + (s.last.a + (s.last.full ? 8 : 0)), s.last.mir), sig(o.t + o.a, mir)) * 1.3 + (ch ? 0 : s.run < 2 ? .75 : 0) + (o.t + o.a === 's100' ? 1.2 : 0) + (s.last.t + (s.last.a + 8) === 's92' ? 4 : 0) + (o.t + o.a === 's92' ? 1.5 : 0); /* beat 92: just up from the floor */ }
          if (!ch) { const u = count(s.used, o.k), nk = o.k + mir + t; c += far[o.t] + Math.abs(o.v * str[o.t] - want) * 1.5 + (o.v * str[o.t] < .34 ? sec.kind === 'intro' ? .4 : 1.3 : 0) + (o.use.includes(USE[sec.kind] || 'v') ? 0 : .7) + u * 1.1 + (inHook(o.k) ? 1.6 : 0) + (n < len ? .4 : 0) + (goes && s.run >= 4 ? .5 : 0) + (noise[nk] === undefined ? noise[nk] = r() * 1.1 : noise[nk]); }
          const to = t + n, last = { t: o.t, a: o.a, mir, full: n >= len - .01 }, e = { p: s.seq, at: t, n, t: o.t, a: o.a, mir, sec: sec.kind, on: goes }; if (!open.has(to)) { open.set(to, []); times.push(to); times.sort((x, y) => x - y); } open.get(to).push({ c: s.c + c, last, run: goes ? s.run + 1 : 1, seq: e, used: { p: s.used, k: o.k } }); } } }
    const chain = []; for (let e = best.seq; e; e = e.p) chain.unshift(e); const list = [];
    for (const e of chain) { const l = list[list.length - 1]; if (l && e.on && l.sec === e.sec) l.n += e.n; else list.push({ at: e.at, n: e.n, id: e.t + e.a, mir: e.mir, rate: rate[e.t], sec: e.sec, on: !!e.on }); }
    { const s = best.last, on = !!(s && s.t === E[0] && s.a + 8 === E[1] && s.full && rate[E[0]] === 1); list.push({ at: stop, n: all - stop, id: E[0] + E[1], mir: on ? s.mir : best.em, rate: 1, sec: 'end', on, hold: E[3] - E[1] }); }
    return { id: song.id, bpm, beats: all, mel: song.grid && song.grid.m || null, list, sig: hook[0].k, cost: best.c, at(b) { let lo = 0, hi = list.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; if (list[m].at <= b) lo = m; else hi = m - 1; } return lo; } };
  } };
})();
/* ==== src/gfx/00-files.js ==== */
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
DN.Files.ver = {"dancer-coco-card.webp":"776187e9","dancer-coco-face.webp":"bf7aadf4","dancer-coco-m.webp":"2b99b367","dancer-coco.bin":"b61b1f46","dancer-coco.webp":"84a1e348","dancer-kai-card.webp":"a12400f7","dancer-kai-face.webp":"c6333dee","dancer-kai-m.webp":"c9ddb2fd","dancer-kai.bin":"210aa896","dancer-kai.webp":"d82cbe8f","dancer-luna-card.webp":"69a829fe","dancer-luna-face.webp":"26c822ef","dancer-luna-m.webp":"6e3d61ce","dancer-luna.bin":"5c05e170","dancer-luna.webp":"ad46c895","dancer-mika-card.webp":"4fcee74e","dancer-mika-face.webp":"4af12894","dancer-mika-m.webp":"ee3f2a00","dancer-mika.bin":"a1aae24e","dancer-mika.webp":"027441d2","dancer-nova-card.webp":"5972a148","dancer-nova-face.webp":"c4ae954a","dancer-nova-m.webp":"76b5c370","dancer-nova.bin":"5e0c8fc3","dancer-nova.webp":"be54e53c","dancer-ren-card.webp":"405ca0d0","dancer-ren-face.webp":"17bcd76e","dancer-ren-m.webp":"279152bf","dancer-ren.bin":"886ec7f5","dancer-ren.webp":"c459019a","font-num.woff2":"42821937","font-speed.woff2":"4a45ef59","moves-b.bin":"73c54871","moves.bin":"ea59dc0d","songs/ball.mp3":"91cfacb0","songs/blink.mp3":"d326e06d","songs/cloud.mp3":"e8c0177b","songs/coin.mp3":"40fcab5d","songs/heat.mp3":"9caaddb1","songs/lamp.mp3":"5fcbe49c","songs/lobby.mp3":"f993e0d3","songs/mart.mp3":"3c05f5ca","songs/moon.mp3":"40b32964","songs/orbit.mp3":"b75d395a","songs/over.mp3":"8f9b38df","songs/roof.mp3":"c002b2b3","songs/snow.mp3":"a15d74f4","ui-acc-bands.webp":"1c61206e","ui-acc-bow.webp":"32dbc0d9","ui-acc-cap.webp":"cda5c817","ui-acc-clip.webp":"081885aa","ui-acc-crown.webp":"9e39b3ab","ui-acc-halo.webp":"45f73ad5","ui-acc-phones.webp":"09811174","ui-acc-shades.webp":"1bc55c87","ui-acc-wings.webp":"16812778","ui-face-coco.webp":"936496a4","ui-face-kai.webp":"a794802b","ui-face-luna.webp":"e4c5cc93","ui-face-mika.webp":"91439dd6","ui-face-nova.webp":"cedfb3dc","ui-face-ren.webp":"9939ab3c","ui-scene-arena.webp":"70f4ec48","ui-scene-club.webp":"d83feab0","ui-scene-rooftop.webp":"b7013903","ui-scene-sunset.webp":"9d138348"}; DN.Files.size = {"dancer-coco-card.webp":20994,"dancer-coco-face.webp":11182,"dancer-coco-m.webp":1600,"dancer-coco.bin":474635,"dancer-coco.webp":95168,"dancer-kai-card.webp":24068,"dancer-kai-face.webp":9290,"dancer-kai-m.webp":3402,"dancer-kai.bin":467720,"dancer-kai.webp":104598,"dancer-luna-card.webp":22246,"dancer-luna-face.webp":10170,"dancer-luna-m.webp":1254,"dancer-luna.bin":459884,"dancer-luna.webp":102088,"dancer-mika-card.webp":26366,"dancer-mika-face.webp":13976,"dancer-mika-m.webp":3580,"dancer-mika.bin":504039,"dancer-mika.webp":139648,"dancer-nova-card.webp":23560,"dancer-nova-face.webp":11354,"dancer-nova-m.webp":4384,"dancer-nova.bin":462863,"dancer-nova.webp":135430,"dancer-ren-card.webp":23628,"dancer-ren-face.webp":9620,"dancer-ren-m.webp":2806,"dancer-ren.bin":474650,"dancer-ren.webp":104248,"font-num.woff2":8660,"font-speed.woff2":85024,"moves-b.bin":371456,"moves.bin":632928,"songs/ball.mp3":1480873,"songs/blink.mp3":1411492,"songs/cloud.mp3":1492158,"songs/coin.mp3":1499263,"songs/heat.mp3":1489232,"songs/lamp.mp3":1489232,"songs/lobby.mp3":262732,"songs/mart.mp3":1526013,"songs/moon.mp3":1597902,"songs/orbit.mp3":1487978,"songs/over.mp3":1489232,"songs/roof.mp3":1511802,"songs/snow.mp3":1515146,"ui-acc-bands.webp":2182,"ui-acc-bow.webp":5038,"ui-acc-cap.webp":3272,"ui-acc-clip.webp":4252,"ui-acc-crown.webp":4998,"ui-acc-halo.webp":3334,"ui-acc-phones.webp":5604,"ui-acc-shades.webp":2230,"ui-acc-wings.webp":5630,"ui-face-coco.webp":11804,"ui-face-kai.webp":10736,"ui-face-luna.webp":12118,"ui-face-mika.webp":14308,"ui-face-nova.webp":13834,"ui-face-ren.webp":11900,"ui-scene-arena.webp":10600,"ui-scene-club.webp":11054,"ui-scene-rooftop.webp":10252,"ui-scene-sunset.webp":11122}; DN.NETV = "e3dfcbcc";
/* ==== src/gfx/10-dancer.js ==== */
/* The dancers: reads assets/dancer-<id>.*, moves the bones, lets hair and cloth swing, draws them like a cartoon. The files are made by dev/dancer/convert.py. */
(function () {
  'use strict';
  const HUM = 22, FN = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'], CAT = ['skin', 'hair', 'top', 'bottom', 'shoes', 'eyes', 'fixed', 'tips'];
  const { sin, cos, sqrt, abs, min, max, acos, exp } = Math;
  /* ---- turns as (x,y,z,w) in flat arrays */
  const qmul = (o, i, a, j, b, k) => { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3]; o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; };
  const V = [0, 0, 0], rot = (q, i, x, y, z) => { const qx = q[i], qy = q[i + 1], qz = q[i + 2], qw = q[i + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); V[0] = x + qw * tx + qy * tz - qz * ty; V[1] = y + qw * ty + qz * tx - qx * tz; V[2] = z + qw * tz + qx * ty - qy * tx; };
  /* q -> the part of the turn about the axis a (twist) in t, the rest (swing) in s: q = s * t */
  const T4 = new Float32Array(4), S4 = new Float32Array(4), H4 = new Float32Array(4), I4 = new Float32Array([0, 0, 0, 1]);
  const split = (q, i, ax, ay, az) => { const d = q[i] * ax + q[i + 1] * ay + q[i + 2] * az; let w = q[i + 3], n = sqrt(d * d + w * w); if (n < 1e-6) { T4[0] = T4[1] = T4[2] = 0; T4[3] = 1; } else { n = (w < 0 ? -1 : 1) / n; T4[0] = ax * d * n; T4[1] = ay * d * n; T4[2] = az * d * n; T4[3] = w * n; } H4[0] = -T4[0]; H4[1] = -T4[1]; H4[2] = -T4[2]; H4[3] = T4[3]; qmul(S4, 0, q, i, H4, 0); };
  const half = (o, q, i) => { let s = q[i + 3] < 0 ? -1 : 1, x = q[i] * s, y = q[i + 1] * s, z = q[i + 2] * s, w = q[i + 3] * s + 1, n = 1 / sqrt(x * x + y * y + z * z + w * w); o[0] = x * n; o[1] = y * n; o[2] = z * n; o[3] = w * n; };

  /* ---- shapes of the hand: how far each finger bends (radians: first, second, third joint) and how far it spreads */
  const HANDS = {
    relax: { Thumb: [.1, .15, .1, .15], Index: [.22, .3, .2, .05], Middle: [.3, .38, .25, 0], Ring: [.36, .42, .28, -.03], Little: [.4, .45, .3, -.08] },
    open: { Thumb: [-.1, 0, 0, .45], Index: [-.05, .04, .02, .16], Middle: [-.04, .04, .02, .02], Ring: [-.03, .05, .03, -.12], Little: [0, .06, .04, -.28] },
    fist: { Thumb: [.75, .7, .75, -.35], Index: [1.35, 1.6, 1.05, 0], Middle: [1.4, 1.62, 1.05, 0], Ring: [1.42, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] },
    point: { Thumb: [.7, .7, .6, -.3], Index: [-.02, .03, .02, .02], Middle: [1.4, 1.62, 1.05, 0], Ring: [1.42, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] },
    peace: { Thumb: [.75, .8, .7, -.35], Index: [-.03, .03, .02, .2], Middle: [-.02, .03, .02, -.16], Ring: [1.4, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] },
    heart: { Thumb: [.25, .1, .1, -.1], Index: [.75, .55, .35, .02], Middle: [1.35, 1.6, 1, 0], Ring: [1.42, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] },
    thumb: { Thumb: [-.35, -.1, -.15, .35], Index: [1.35, 1.6, 1.05, 0], Middle: [1.4, 1.62, 1.05, 0], Ring: [1.42, 1.62, 1.05, 0], Little: [1.42, 1.6, 1.05, 0] }
  };
  const HQ = {}; { const e = new THREE.Euler(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new THREE.Vector3();
    for (const n in HANDS) { const L = new Float32Array(60), R = new Float32Array(60);
      for (let f = 0; f < 5; f++) { const h = HANDS[n][FN[f]]; for (let j = 0; j < 3; j++) { for (const [A, s] of [[L, 1], [R, -1]]) {
        if (f) q.setFromEuler(e.set(0, j ? 0 : -h[3] * s, -h[j] * s, 'YZX')); else { q.setFromAxisAngle(v.set(.35, .75 * s, -.55 * s).normalize(), -h[j] * -1 * (s > 0 ? -1 : -1)); if (!j) q.premultiply(q2.setFromAxisAngle(v.set(0, 1, 0), -h[3] * s)); }
        q.toArray(A, (f * 3 + j) * 4); } } }
      HQ[n] = [L, R]; } }

  const OPEN = { a: .55, i: .7, u: .65, e: .6, o: .55 };   // how far each vowel opens at most

  /* ---- drawing */
  const LIGHT = /* glsl */`uniform vec3 uKey, uFill, uRim, uDir; uniform float uGlow;
    vec3 rich(vec3 c, float k) { float g = dot(c, vec3(.3, .59, .11)); return max(vec3(0.), mix(vec3(g), c, k)); }
    /* two soft steps: light, shade, and a little deeper shade where little light gets in */
    vec3 toon(vec3 base, vec3 shadeTone, float ndl, float open, out float lit) { float k = ndl * .5 + .5 + (open - .82) * .55; lit = smoothstep(.47, .545, k); float deep = smoothstep(.16, .3, k); vec3 sh = rich(base, 1.18) * shadeTone; sh *= mix(vec3(.74, .7, .86), vec3(1.), deep); return mix(sh * uFill, base * uKey, lit); }`;
  const VERT = /* glsl */`precision highp float; precision highp int;
    uniform highp sampler2D uBones; uniform highp sampler2D uMorph; uniform vec4 uSc; uniform float uMi[6], uMw[6]; uniform vec2 uMd; uniform vec3 uCol[8], uShade[8];
    attribute vec4 pos4; attribute vec4 nor4; attribute vec4 cat; attribute vec4 ji; attribute vec4 jw;
    varying vec2 vUv; varying vec3 vN, vW, vTint, vTone; varying vec4 vC; varying vec3 vT;
    void place(out vec3 p, out vec3 n) { p = pos4.xyz * uSc.x + uSc.yzw; n = normalize(nor4.xyz);
      if (pos4.w >= 0.) { int id = int(pos4.w + .5), w = int(uMd.x), x = id % w, y = id / w, h = int(uMd.y); for (int k = 0; k < 6; k++) if (uMw[k] > .001) p += texelFetch(uMorph, ivec2(x, y + int(uMi[k]) * h), 0).xyz * uMw[k]; }
      vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.);
      for (int k = 0; k < 4; k++) if (jw[k] > 0.) { int j = int(ji[k] + .5) * 3; a += texelFetch(uBones, ivec2(j, 0), 0) * jw[k]; b += texelFetch(uBones, ivec2(j + 1, 0), 0) * jw[k]; c += texelFetch(uBones, ivec2(j + 2, 0), 0) * jw[k]; }
      vec4 q = vec4(p, 1.); p = vec3(dot(a, q), dot(b, q), dot(c, q)); n = normalize(vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n))); }`;
  const MAIN = VERT + /* glsl */`
    void main() { vec3 p, n; place(p, n); vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); vUv = uv; vC = cat / vec4(1., 255., 255., 255.); int c = int(cat.x + .5); vTint = uCol[c]; vTone = uShade[c]; vT = uCol[7]; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const LINE = VERT + /* glsl */`uniform float uPx;
    void main() { vec3 p, n; place(p, n); vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vUv = uv; vC = cat / vec4(1., 255., 255., 255.); int c = int(cat.x + .5); vTint = uCol[c]; vTone = uShade[c]; vT = uCol[7]; vec4 v = viewMatrix * w; vN = normalize(mat3(viewMatrix) * mat3(modelMatrix) * n);
      float d = max(.3, -v.z), t = min(uPx * d / projectionMatrix[1][1], .0042) * nor4.w * step(.02, nor4.w); v.xyz += normalize(vec3(vN.xy, vN.z * .4 - .15)) * t; v.z -= t * .6; gl_Position = projectionMatrix * v; if (nor4.w < .02) gl_Position = vec4(2., 2., 2., 1.); }`;
  const TINT = /* glsl */`precision highp float; uniform sampler2D map, uMask; uniform vec3 uCol[8]; varying vec2 vUv; varying vec3 vN, vW, vTint, vTone; varying vec4 vC; varying vec3 vT;
    vec4 paint(out vec3 m, out float hair, float solid) { vec4 t = texture2D(map, vUv); m = texture2D(uMask, vUv).rgb; hair = step(.5, vC.x) * step(vC.x, 1.5); vec3 tint = mix(vTint, vT, hair * smoothstep(.05, .95, vC.y)); float d = min(t.g * 1.17, 1.02); m.r = solid * clamp(2. - t.a * 2., 0., 1.);
      vec3 c = tint * d; c = mix(c, c * mix(tint / max(.02, max(tint.r, max(tint.g, tint.b))), vec3(1.), .35), (1. - smoothstep(.2, .85, d)) * .7); t.rgb = mix(t.rgb * mix(vec3(1.), uCol[0], vC.w), c, m.r); return t; }`;
  const FRAG = TINT + LIGHT + /* glsl */`uniform vec3 uHead, uHeadUp;
    void main() { vec3 m; float hair; vec4 t = paint(m, hair, 1.); if (t.a < .3) discard; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 E = normalize(cameraPosition - vW); float eye = max(step(4.5, vC.x) * step(vC.x, 5.5), step(6.5, vC.x)), lit; vec3 base = t.rgb; if (!gl_FrontFacing && vC.x > 1.5 && vC.x < 3.5) base *= vec3(.58, .54, .64);
      float ndl = dot(N, uDir), open = vC.z; vec3 tone = mix(vec3(.62, .58, .84), vTone, max(m.r, 0.)); tone = mix(tone, uCol[0] * 0. + vec3(.93, .73, .73), vC.w * (1. - m.r)); vec3 c = toon(base, tone, ndl, open, lit);
      /* a ring of light on the hair, round the head, broken up by the strands */
      if (hair > .5) { float y = dot(normalize(vW - uHead), uHeadUp) + (t.g - .72) * .5, k = smoothstep(.36, .42, y) * (1. - smoothstep(.50, .58, y)) * smoothstep(-.1, .6, dot(N, E)); c += (rich(base, 1.2) * 1.15 + .09) * uKey * k * (.14 + .46 * lit) * smoothstep(.3, .8, open); }
      /* gloss for leather, metal, rubber */
      if (m.b > .02) { float s = dot(N, normalize(uDir + E)) + (t.g - .9) * .12; c += (smoothstep(.978, .986, s) * .3 + smoothstep(.75, 1., s) * .06) * m.b * uKey * mix(vec3(1.), base, .35); }
      float f = 1. - max(0., dot(N, E)), r = smoothstep(.62, .8, f + (dot(N, uDir) - .2) * .05) * smoothstep(-.55, .35, dot(N, normalize(-uDir * vec3(1., 0., 1.) + vec3(0., .55, 0.)))); c += uRim * r * mix(vec3(1.), base, .35) * open * (1. - eye) * mix(1., .55, vC.w * (1. - m.r));
      c = mix(c, base * mix(vec3(1.), uKey, .35), eye); c = mix(c, base * uGlow, m.g); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`;
  const FACE = TINT + LIGHT + /* glsl */`void main() { vec3 m; float hair; vec4 t = paint(m, hair, 0.); if (t.a < .02) discard; gl_FragColor = vec4(t.rgb * mix(vec3(1.), uKey, .35), t.a);
      #include <colorspace_fragment>
    }`;
  const INK = TINT + LIGHT + /* glsl */`void main() { vec3 m; float hair; vec4 t = paint(m, hair, 1.); if (t.a < .3) discard; vec3 c = rich(t.rgb, 1.35) * mix(vec3(.2, .16, .26), vec3(.42, .17, .16), vC.w * (1. - m.r)); gl_FragColor = vec4(mix(c * (uKey * .5 + .5), t.rgb * uGlow * .5, m.g), 1.);
      #include <colorspace_fragment>
    }`;

  /* ---- files */
  const TY = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array }, stock = {};
  const tex = (im, srgb) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = srgb ? 4 : 1; t.needsUpdate = true; return t; };
  /* fit: one of the dancer's other outfits (DN.DANCERS[…].fits), files dancer-<id>-<fit>.*; an unknown one is the usual one */
  const fitOf = (id, fit) => { const d = DN.DANCERS.find(d => d.id === id); return fit && d && (d.fits || []).some(f => f.id === fit) ? id + '-' + fit : id; };
  const load = (id, fit) => { const key = fitOf(id, fit); return stock[key] || (stock[key] = (async () => {
    const [b, c, m] = await Promise.all([DN.Files.bin(`dancer-${key}.bin`), DN.Files.image(`dancer-${key}.webp`), DN.Files.image(`dancer-${key}-m.webp`)]);
    const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), arr = k => { const [t, o, c] = h.a[k]; return new TY[t](b, 4 + n + o, c); };
    const at = (k, s, z) => new THREE.BufferAttribute(arr(k), s, z), idx = new THREE.BufferAttribute(arr('idx'), 1), geo = [];
    const A = { position: at('pos', 4, false), pos4: null, nor4: at('nor', 4, true), uv: at('uv', 2, true), ji: at('ji', 4, false), jw: at('jw', 4, true) }; A.pos4 = A.position;
    { const s = arr('cat'), f = new Uint8Array(s.length); f.set(s); A.cat = new THREE.BufferAttribute(f, 4, false); }
    for (const d of h.draw) for (const k of ['solid', 'line']) { const g = new THREE.BufferGeometry(); for (const a in A) if (a !== 'position') g.setAttribute(a, A[a]); g.setIndex(idx); g.setDrawRange(...d[k]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h.top / 2, 0), h.top); g.userData = { tris: d[k][1] / 3 }; geo.push(g); }
    /* the moving points of the face: one block of rows for every expression */
    const W = 256, rows = Math.max(1, Math.ceil(h.nm / W)), names = Object.keys(h.morph), M = new Float32Array(W * rows * names.length * 4), mi = arr('mi'), mv = arr('mv');
    names.forEach((k, r) => { const [o, c, s] = h.morph[k]; for (let i = o; i < o + c; i++) { const q = (r * rows * W + mi[i]) * 4; for (let a = 0; a < 3; a++) M[q + a] = mv[i * 3 + a] / 127 * s; } });
    const mt = new THREE.DataTexture(M, W, rows * names.length, THREE.RGBAFormat, THREE.FloatType); mt.needsUpdate = true;
    return { id, fit: key === id ? '' : fit, h, geo, map: tex(c, true), mask: tex(m, false), morph: mt, rows, names, info: Object.assign({}, DN.DANCERS.find(d => d.id === id), { parts: DN.partsOf ? DN.partsOf(id, fit) : {} }) };
  })().catch(e => { delete stock[key]; throw e; })); };

  /* ---- colours: the shade of a colour is deeper and turned a little to violet */
  const col = c => new THREE.Color(c), LUM = c => c.r * .3 + c.g * .59 + c.b * .11;
  const toneOf = (c, k) => { const l = LUM(c), light = DN.smooth((l - .25) / .6); return k === 0 ? new THREE.Color(.93, .73, .73) : new THREE.Color(.52, .47, .74).lerp(new THREE.Color(.74, .71, .88), light).lerp(new THREE.Color(.84, .58, .5), DN.smooth((c.r - c.b) * 1.5) * light); };

  const STEP = 1 / 90;
  class Dancer {
    constructor(asset, look) {
      const h = asset.h; this.asset = asset; this.id = asset.id; this.info = asset.info; this.height = h.top; this.group = new THREE.Group(); this.group.name = 'dancer ' + asset.id; this.head = new THREE.Vector3();
      const B = h.bones, n = this.n = B.length, all = this.all = n + h.near.length + h.half.length; this.par = Int16Array.from(B, b => b[1]); this.rest = new Float32Array(n * 3); B.forEach((b, i) => this.rest.set(b.slice(2), i * 3));
      this.names = {}; B.forEach((b, i) => { this.names[b[0]] = i; }); this.q = new Float32Array(n * 4); for (let i = 0; i < n; i++) this.q[i * 4 + 3] = 1; this.Q = this.q.slice(); this.X = new Float32Array(n * 3); this.hip = [0, 0, 0]; this.hipH = this.rest[1];
      this.nearOf = new Int16Array(n).fill(-1); h.near.forEach((b, i) => { this.nearOf[b] = i; }); this.nq = new Float32Array(h.near.length * 4);
      const kid = { UpperArm: 'LowerArm', LowerArm: 'Hand', UpperLeg: 'LowerLeg' }; this.axis = h.near.map(b => { const s = B[b][0], e = this.names[s.replace(/(UpperArm|LowerArm|UpperLeg)$/, m => kid[m])], v = [0, 1, 2].map(k => this.rest[e * 3 + k] - this.rest[b * 3 + k]), l = Math.hypot(...v); return v.map(x => x / l); });
      this.bt = new Float32Array(all * 12); this.btex = new THREE.DataTexture(this.bt, all * 3, 1, THREE.RGBAFormat, THREE.FloatType); this.hand = [HQ.relax[0].slice(), HQ.relax[1].slice()]; this.handT = [HQ.relax[0], HQ.relax[1]];
      this.fw = {}; for (const k of asset.names) this.fw[k] = 0; this.ft = { ...this.fw }; this.blinkT = 1 + Math.random() * 3; this.blink = 0;
      const c8 = () => Array.from({ length: 8 }, () => new THREE.Color(1, 1, 1)); this.sh = { uBones: { value: this.btex }, uMorph: { value: asset.morph }, uSc: { value: new THREE.Vector4(...h.sc) }, uMi: { value: new Float32Array(6) }, uMw: { value: new Float32Array(6) }, uMd: { value: new THREE.Vector2(256, asset.rows) }, uCol: { value: c8() }, uShade: { value: c8() }, map: { value: asset.map }, uMask: { value: asset.mask }, uKey: { value: col('#ffffff') }, uFill: { value: col('#ffffff') }, uRim: { value: new THREE.Color(.5, .5, .6) }, uDir: { value: new THREE.Vector3(.35, .55, .75).normalize() }, uGlow: { value: 1.25 }, uHead: { value: new THREE.Vector3() }, uPx: { value: .0026 }, uHeadUp: { value: new THREE.Vector3(0, 1, 0) } };
      this.sh.uSc.value.x /= 32767; const mk = (vertexShader, fragmentShader, o) => new THREE.ShaderMaterial({ uniforms: this.sh, vertexShader, fragmentShader, toneMapped: false, ...o });
      this.mats = { solid: mk(MAIN, FRAG, { side: THREE.DoubleSide }), line: mk(MAIN, FACE, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), ink: mk(LINE, INK, { side: THREE.BackSide }) };
      const mesh = (g, m, o) => { const x = new THREE.Mesh(asset.geo[g], m); x.frustumCulled = false; x.renderOrder = o; this.group.add(x); return x; }; this.solid = mesh(0, this.mats.solid, 0); this.ink = mesh(0, this.mats.ink, 1); this.line = mesh(1, this.mats.line, 2);
      this.springs(); this.acc = {}; this.look(look || {}); this.quality(2); this.pose({ q: null, hip: [0, 0, 0], hands: ['relax', 'relax'], face: {} }); this.time = 0; this.reset();
    }
    /* ---- colours and things worn: {hair, tips, top, bottom, shoes, eyes: '#rrggbb', skinTone, acc: [ids]} */
    look(o) { const p = this.colors = { ...this.info.parts, ...this.colors, ...o }; const C = this.sh.uCol.value, S = this.sh.uShade.value; CAT.forEach((k, i) => { const v = k === 'skin' ? p.skinTone : k === 'tips' ? p.tips || p.hair : p[k]; C[i].set(v || '#ffffff'); S[i].copy(toneOf(C[i], i)); }); if (o.acc) this.wear(o.acc); return this; }
    light(o) { const s = this.sh; if (o.key !== undefined) s.uKey.value.set(o.key); if (o.fill !== undefined) s.uFill.value.set(o.fill); if (o.rim !== undefined) s.uRim.value.set(o.rim); if (o.dir) (o.dir.isVector3 ? s.uDir.value.copy(o.dir) : s.uDir.value.set(...o.dir)).normalize(); if (o.glow !== undefined) s.uGlow.value = o.glow; return this; }
    /* 0 light figure, no outline; 1 light figure with outline; 2 full figure with outline */
    quality(q) { this.ql = q; const l = q < 2 ? 1 : 0, g = this.asset.geo; this.solid.geometry = g[l * 2]; this.ink.geometry = g[l * 2]; this.line.geometry = g[l * 2 + 1]; this.ink.visible = q > 0; for (const k in this.acc) this.acc[k].forEach(m => { if (m.userData.ink) m.visible = q > 0; }); return this; }
    get triangles() { return this.solid.geometry.userData.tris * (this.ink.visible ? 2 : 1) + this.line.geometry.userData.tris; }

    pose(P) { if (P.q) for (let i = 0; i < HUM * 4; i++) this.q[i] = P.q[i]; for (let i = 0; i < 3; i++) this.hip[i] = P.hip ? P.hip[i] : 0; if (P.hands) for (let s = 0; s < 2; s++) this.handT[s] = (HQ[P.hands[s]] || HQ.relax)[s]; for (const k in this.ft) this.ft[k] = P.face && P.face[k] || 0; return this; }
    bones() {
      const { q, Q, X, rest, par, n, nearOf, nq, bt } = this;
      for (let i = 0; i < n; i++) { const p = par[i]; if (p < 0) { for (let k = 0; k < 4; k++) Q[k] = q[k]; for (let k = 0; k < 3; k++) X[k] = rest[k] + this.hip[k] * this.hipH; continue; }
        if (i >= HUM + 30) continue; qmul(Q, i * 4, Q, p * 4, q, i * 4); rot(Q, p * 4, rest[i * 3] - rest[p * 3], rest[i * 3 + 1] - rest[p * 3 + 1], rest[i * 3 + 2] - rest[p * 3 + 2]); X[i * 3] = X[p * 3] + V[0]; X[i * 3 + 1] = X[p * 3 + 1] + V[1]; X[i * 3 + 2] = X[p * 3 + 2] + V[2]; }
    }
    row(k, Q, i, b) { const { bt, rest, X } = this, x = Q[i], y = Q[i + 1], z = Q[i + 2], w = Q[i + 3], o = k * 12, m0 = 1 - 2 * (y * y + z * z), m1 = 2 * (x * y - z * w), m2 = 2 * (x * z + y * w), m3 = 2 * (x * y + z * w), m4 = 1 - 2 * (x * x + z * z), m5 = 2 * (y * z - x * w), m6 = 2 * (x * z - y * w), m7 = 2 * (y * z + x * w), m8 = 1 - 2 * (x * x + y * y), a = rest[b * 3], c = rest[b * 3 + 1], d = rest[b * 3 + 2];
      bt[o] = m0; bt[o + 1] = m1; bt[o + 2] = m2; bt[o + 3] = X[b * 3] - m0 * a - m1 * c - m2 * d; bt[o + 4] = m3; bt[o + 5] = m4; bt[o + 6] = m5; bt[o + 7] = X[b * 3 + 1] - m3 * a - m4 * c - m5 * d; bt[o + 8] = m6; bt[o + 9] = m7; bt[o + 10] = m8; bt[o + 11] = X[b * 3 + 2] - m6 * a - m7 * c - m8 * d; }
    skin() {
      const { q, Q, par, n, nearOf, nq, axis } = this, h = this.asset.h, tmp = this._t || (this._t = new Float32Array(8));
      for (let i = 0; i < n; i++) this.row(i, Q, i * 4, i);
      h.near.forEach((b, i) => { const a = axis[i], p = par[b]; split(q, b * 4, ...a); qmul(nq, i * 4, Q, p * 4, S4, 0); this.row(n + i, nq, i * 4, b); });
      /* the forearm follows the turn of the hand towards the wrist */
      for (const s of ['left', 'right']) { const la = this.names[s + 'LowerArm'], hd = this.names[s + 'Hand'], a = axis[nearOf[la]]; split(q, hd * 4, ...a); qmul(tmp, 0, Q, la * 4, T4, 0); this.row(la, tmp, 0, la); half(H4, S4, 0); qmul(tmp, 4, tmp, 0, H4, 0); this.row(n + h.near.length + h.half.indexOf(hd), tmp, 4, hd); }
      h.half.forEach((b, i) => { const p = par[b]; if (/Hand$/.test(h.bones[b][0])) return; if (nearOf[b] >= 0) { split(q, b * 4, ...axis[nearOf[b]]); half(H4, S4, 0); } else half(H4, q, b * 4); qmul(tmp, 0, Q, p * 4, H4, 0); this.row(n + h.near.length + i, tmp, 0, b); });
      this.btex.needsUpdate = true;
    }

    /* ---- hair, strings, skirts: points on sticks (verlet) that want to go back to their place, drag behind, and stay out of the body */
    springs() {
      const h = this.asset.h, N = this.names, r = this.rest; this.ch = []; for (const c of h.chains) c.b.forEach((b, k) => { const e = k + 1 < c.b.length ? [0, 1, 2].map(i => r[c.b[k + 1] * 3 + i]) : c.tail, v = e.map((x, i) => x - r[b * 3 + i]), l = Math.hypot(...v) || .01; this.ch.push({ b, p: this.par[b], d: v.map(x => x / l), l, cur: [0, 0, 0], pre: [0, 0, 0], c, k, last: k + 1 === c.b.length, r: c.r }); });
      const at = (b, x, y, z, R, e) => ({ b: N[b], o: [x - r[N[b] * 3], y - r[N[b] * 3 + 1], z - r[N[b] * 3 + 2]], r: R, w: [0, 0, 0], e }), J = b => [r[N[b] * 3], r[N[b] * 3 + 1], r[N[b] * 3 + 2]], hd = J('head'), nk = J('neck'), uc = J('upperChest'), ch = J('chest'), sp = J('spine'), hi = J('hips'), K = this.hipH; this.col = { hair: [], skirt: [], string: [] };
      const c = this.asset.info.body || {}, k = c.k || 1, head = at('head', hd[0], hd[1] + .085, hd[2] + .012, .092), neck = at('neck', nk[0], nk[1] + .03, nk[2] + .01, .05 * k), up = at('upperChest', uc[0], uc[1] + .05, uc[2] + .01, .1 * k), mid = at('chest', ch[0], ch[1] + .03, ch[2] + .02, .1 * k), sL = at('upperChest', uc[0] + .085 * k, uc[1] + .085, uc[2], .06 * k * (c.arm || 1)), sR = at('upperChest', uc[0] - .085 * k, uc[1] + .085, uc[2], .06 * k * (c.arm || 1));
      this.col.front = [neck]; this.col.hair = [neck, sL, sR, up, mid]; this.headCol = head; this.col.string = [up, mid, sL, sR]; const lim = [head, neck, up, mid, sL, sR];
      for (const s of ['left', 'right']) { const a = J(s + 'UpperArm'), b = J(s + 'LowerArm'), u = J(s + 'UpperLeg'), v = J(s + 'LowerLeg'), f = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t); for (const t of [.2, .7]) { const x = at(s + 'UpperArm', ...f(a, b, t), .045 * k * (t < .5 && c.arm || 1)); this.col.hair.push(x); lim.push(x); } for (const [t, R] of [[.06, .092], [.24, .088], [.44, .08], [.64, .072], [.86, .066]]) { const x = at(s + 'UpperLeg', ...f(u, v, t), R * (c.leg || 1)); this.col.skirt.push(x); lim.push(x); } }
      { const x = at('hips', hi[0], hi[1] - .03, hi[2] + .005, .125); this.col.skirt.push(x); lim.push(x); } this.lim = lim; this.col.tail = [head, ...this.col.hair]; for (const j of this.ch) if (j.c.kind === 'hair') { const o = j.b * 3, x = r[o] + j.d[0] * j.l - hd[0], y = r[o + 1] + j.d[1] * j.l - hd[1] - .085, z = r[o + 2] + j.d[2] * j.l - hd[2] - .012; j.free = Math.hypot(x, y, z) > .092 + j.r + .012; } this.gm = new THREE.Matrix4(); this.gq = new THREE.Quaternion(); this.gQ = new Float32Array(4); this.wq = new Float32Array(this.n * 4); this.wx = new Float32Array(this.n * 3); this.left = 0; this.last = null;
    }
    reset() { this.jump = true; return this; }
    world(b) { const { gQ, Q, X, wq, wx } = this; qmul(wq, b * 4, gQ, 0, Q, b * 4); const e = this.gm.elements, x = X[b * 3], y = X[b * 3 + 1], z = X[b * 3 + 2]; wx[b * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; wx[b * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; wx[b * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    swing(dt) {
      this.group.updateWorldMatrix(true, false); this.gm.copy(this.group.matrixWorld); this.group.getWorldQuaternion(this.gq); this.gq.toArray(this.gQ); const S = this.gm.getMaxScaleOnAxis(), { wq, wx, Q, X, rest, par, gQ } = this, tmp = this._s || (this._s = new Float32Array(8));
      for (let i = 0; i < HUM; i++) this.world(i); for (const c of this.lim) { rot(wq, c.b * 4, ...c.o); for (let k = 0; k < 3; k++) c.w[k] = wx[c.b * 3 + k] + V[k] * S; c.R = c.r * S; }
      const head = 5 * 3; if (this.last) { const d = Math.hypot(wx[head] - this.last[0], wx[head + 1] - this.last[1], wx[head + 2] - this.last[2]); if (d > .6 * S) this.jump = true; } this.last = [wx[head], wx[head + 1], wx[head + 2]];
      let n = 0; if (this.jump) { n = 24; this.left = 0; } else { this.left += min(dt, .1); n = Math.floor(this.left / STEP); this.left -= n * STEP; } const old = this.old || (this.old = new Float32Array(this.n * 7)), first = this.jump || !this.has; this.has = true;
      /* roots move in small even steps from where they were, so that slow pictures give the same swing */
      this.lift(S); const L = Math.max(1, n); for (let s = 0; s < L; s++) { const f = first ? 1 : (s + 1) / L, move = n > 0;
        for (const j of this.ch) { const { b, p, d, l, c } = j; if (!j.k) { for (let k = 0; k < 3; k++) wx[p * 3 + k] = first ? wx[p * 3 + k] : wx[p * 3 + k]; }
          /* stand of the root */ rot(wq, p * 4, (rest[b * 3] - rest[p * 3]) * S, (rest[b * 3 + 1] - rest[p * 3 + 1]) * S, (rest[b * 3 + 2] - rest[p * 3 + 2]) * S); const hx = wx[p * 3] + V[0], hy = wx[p * 3 + 1] + V[1], hz = wx[p * 3 + 2] + V[2]; let ox = hx, oy = hy, oz = hz; if (!j.k && !first && j.was) { ox = j.was[0] + (hx - j.was[0]) * f; oy = j.was[1] + (hy - j.was[1]) * f; oz = j.was[2] + (hz - j.was[2]) * f; }
          wx[b * 3] = ox; wx[b * 3 + 1] = oy; wx[b * 3 + 2] = oz; const D = j.aim || d; rot(wq, p * 4, D[0], D[1], D[2]); let dx = V[0], dy = V[1], dz = V[2]; const R = l * S; const u = j.cur, v = j.pre;
          if (first && !s) { u[0] = v[0] = ox + dx * R; u[1] = v[1] = oy + dy * R; u[2] = v[2] = oz + dz * R; }
          if (move) { const kd = exp(-(c.kind === 'skirt' ? 13 : c.dr || 4) * STEP), ks = (c.st || 60) * STEP * STEP, g = (c.g || 0) * STEP * STEP; let x = u[0] + (u[0] - v[0]) * kd, y = u[1] + (u[1] - v[1]) * kd - g * S, z = u[2] + (u[2] - v[2]) * kd; x += (ox + dx * R - x) * ks; y += (oy + dy * R - y) * ks; z += (oz + dz * R - z) * ks;
            const cl = j.free ? this.col.tail : this.col[c.kind] || this.col.hair; for (let i = 0; i < cl.length; i++) { const e = cl[i], ex = x - e.w[0], ey = y - e.w[1], ez = z - e.w[2], q = ex * ex + ey * ey + ez * ez, m = e.R + j.r * S; if (q < m * m && q > 1e-9) { const a = m / sqrt(q); x = e.w[0] + ex * a; y = e.w[1] + ey * a; z = e.w[2] + ez * a; } }
            let ax = x - ox, ay = y - oy, az = z - oz, a = R / (sqrt(ax * ax + ay * ay + az * az) || 1); ax *= a; ay *= a; az *= a; /* never bent further than lim from its place */ const cs = (ax * dx + ay * dy + az * dz) / R, lm = c.kind === 'skirt' ? (j.aim ? .975 : j.k ? .945 : .966) : j.k && c.lim2 !== undefined ? c.lim2 : c.lim === undefined ? -.1 : c.lim;   // skirts: 15 and 19 degrees, so 34 at most, away from rest or from the thigh they lie on
             if (cs < lm) { const px = ax / R - dx * cs, py = ay / R - dy * cs, pz = az / R - dz * cs, pl = sqrt(px * px + py * py + pz * pz) || 1, sn = sqrt(1 - lm * lm) / pl; ax = (dx * lm + px * sn) * R; ay = (dy * lm + py * sn) * R; az = (dz * lm + pz * sn) * R; }
            v[0] = u[0]; v[1] = u[1]; v[2] = u[2]; u[0] = ox + ax; u[1] = oy + ay; u[2] = oz + az; }
          if (j.aim) { rot(wq, p * 4, d[0], d[1], d[2]); dx = V[0]; dy = V[1]; dz = V[2]; }
          /* the turn that brings the stick there */ let tx = u[0] - ox, ty = u[1] - oy, tz = u[2] - oz, tl = 1 / (sqrt(tx * tx + ty * ty + tz * tz) || 1); tx *= tl; ty *= tl; tz *= tl; let w = 1 + dx * tx + dy * ty + dz * tz; tmp[0] = dy * tz - dz * ty; tmp[1] = dz * tx - dx * tz; tmp[2] = dx * ty - dy * tx; if (w < 1e-4) { w = 1e-4; tmp[0] = 1; } const nl = 1 / sqrt(tmp[0] * tmp[0] + tmp[1] * tmp[1] + tmp[2] * tmp[2] + w * w); tmp[0] *= nl; tmp[1] *= nl; tmp[2] *= nl; tmp[3] = w * nl; qmul(wq, b * 4, tmp, 0, wq, p * 4);
          if (s === L - 1 && !j.k) j.was = [hx, hy, hz]; } }
      this.jump = false; /* back into the room of the figure */ const inv = this.inv || (this.inv = new THREE.Matrix4()); inv.copy(this.gm).invert(); const e = inv.elements; H4[0] = -gQ[0]; H4[1] = -gQ[1]; H4[2] = -gQ[2]; H4[3] = gQ[3];
      for (const j of this.ch) { const b = j.b, x = wx[b * 3], y = wx[b * 3 + 1], z = wx[b * 3 + 2]; qmul(Q, b * 4, H4, 0, wq, b * 4); X[b * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; X[b * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; X[b * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    }
    /* cloth of a skirt lies on a raised thigh: turn the rest place of every line up to the thigh near it (all in the room of the hips) */
    lift() {
      const { Q, rest, names: N } = this; let any = false; for (const j of this.ch) if (j.c.kind === 'skirt') { any = true; break; } if (!any) return; const T = this.th || (this.th = [new Float32Array(3), new Float32Array(3)]), hq = [-Q[0], -Q[1], -Q[2], Q[3]], hip = N.hips * 3;
      ['left', 'right'].forEach((s, i) => { const u = N[s + 'UpperLeg'], k = N[s + 'LowerLeg'], q = [0, 0, 0, 0]; qmul(q, 0, hq, 0, Q, u * 4); const a = [0, 1, 2].map(e => rest[k * 3 + e] - rest[u * 3 + e]), l = Math.hypot(...a); rot(q, 0, a[0] / l, a[1] / l, a[2] / l); T[i].set(V); });
      let up = 0; for (const j of this.ch) { if (j.c.kind !== 'skirt') continue; const b = j.b * 3, d = j.d; if (!j.k) { const rx = rest[b] - rest[hip], rz = rest[b + 2] - rest[hip + 2], rl = Math.hypot(rx, rz) || 1, ox = rx / rl, oz = rz / rl; up = 0;
          for (let i = 0; i < 2; i++) { const t = T[i], h = Math.hypot(t[0], t[2]), u = N[(i ? 'right' : 'left') + 'UpperLeg'] * 3; if (h < .12) continue; const sx = rest[b] - rest[u], sz = rest[b + 2] - rest[u + 2], lat = (sx * t[2] - sz * t[0]) / h, on = (ox * t[0] + oz * t[2]) / h; if (on < .1) continue; const w = exp(-lat * lat / .02) * DN.smooth((on - .1) / .6), raise = Math.atan2(h * min(1, on + .15), -t[1]), a = raise * (j.c.up || .68) + .1 * DN.smooth(h * 1.6); up = min(1.5, max(up, a * w)); }
          j.R = [ox, oz]; }
        const R = j.k ? j.R = this._lr : (this._lr = j.R); const base = Math.atan2(d[0] * R[0] + d[2] * R[1], -d[1]), a = max(base, j.k ? up * .93 : up), sd = d[0] * -R[1] + d[2] * R[0]; j.aim = a > base + .001 ? (() => { const s = sin(a), c = cos(a), v = [R[0] * s - R[1] * sd, -c, R[1] * s + R[0] * sd], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; })() : null; }
    }
    face(dt) {
      const k = 1 - exp(-dt * 14), f = this.fw, t = this.ft; let shut = 0; for (const n in f) f[n] += (t[n] - f[n]) * k; this.blinkT -= dt; if (this.blinkT < 0) { if (this.blinkT < -.16) this.blinkT = Math.random() < .15 ? .12 : 1.6 + Math.random() * 3.6; else shut = sin(-this.blinkT / .16 * Math.PI); }
      const w = { ...f }; for (const n of ['a', 'i', 'u', 'e', 'o']) w[n] = min(1, Math.pow(max(0, w[n]), .62) * 1.12); for (const n of ['joy', 'fun']) w[n] = min(1, Math.pow(max(0, w[n]), .75) * 1.05);   // small amounts still show from far
       w.blink = max(w.blink, shut * (1 - min(1, w.joy * 1.2 + w.sorrow * .3))); const mouth = w.a + w.i + w.u + w.e + w.o, big = w.joy + w.fun + w.sorrow + w.angry; if (big > 1) for (const n of ['joy', 'fun', 'sorrow', 'angry']) w[n] /= big; const open = min(1, mouth), sad = min(1, w.sorrow + w.angry);
      /* singing: never wide open, and always with some of the smiling mouth, so that the corners go up */
      for (const n in OPEN) w[n] *= OPEN[n] / max(1, mouth) * (1 - .45 * w.joy); w.smile = open * .42 * (1 - w.joy) * (1 - sad); w.joy *= 1 - .15 * open;
      const l = this.asset.names.map((n, i) => [w[n], i]).sort((a, b) => b[0] - a[0]), I = this.sh.uMi.value, W = this.sh.uMw.value; for (let i = 0; i < 6; i++) { I[i] = l[i][1]; W[i] = l[i][0]; }
    }
    update(dt) {
      const { q } = this, k = 1 - exp(-dt * 18); for (let s = 0; s < 2; s++) { const h = this.hand[s], t = this.handT[s], o = (HUM + s * 15) * 4; for (let i = 0; i < 60; i += 4) { let n = 0; for (let a = 0; a < 4; a++) { h[i + a] += (t[i + a] - h[i + a]) * k; n += h[i + a] * h[i + a]; } n = 1 / sqrt(n); for (let a = 0; a < 4; a++) q[o + i + a] = h[i + a] *= n; } }
      this.time += dt; this.face(dt); this.bones(); this.swing(dt); this.skin(); const wx = this.wx, hd = this.headCol; this.sh.uHead.value.set(...hd.w); rot(this.wq, 20, 0, 1, 0); this.sh.uHeadUp.value.set(V[0], V[1], V[2]); this.head.set(hd.w[0], hd.w[1] + .17, hd.w[2]); this.place(); return this;
    }
    /* world place of a bone, for sparks and trails */
    at(name, o = new THREE.Vector3()) { const b = this.names[name] * 3; return o.set(this.wx[b], this.wx[b + 1], this.wx[b + 2]); }
    wear() { return this; } place() {}      // things worn: 12-dancer-things.js
    dispose() { this.group.removeFromParent(); this.btex.dispose(); for (const k in this.mats) this.mats[k].dispose(); this.wear([]); }
  }
  Dancer.load = load; Dancer.stock = stock; Dancer.HANDS = Object.keys(HANDS); Dancer.LIGHT = LIGHT; Dancer.rot = (q, i, x, y, z) => { rot(q, i, x, y, z); return V; }; DN.Dancer = Dancer; DN.DANCERS = DN.DANCERS || [];
})();
/* ==== src/gfx/11-dancer-list.js ==== */
/* Who dances. parts = usual colours (tips = second hair colour); the pictures and shapes are in assets/dancer-<id>.* , made by dev/dancer/looks.py.
   fits = other outfits of a dancer: { id, name: { zh, en }, cost, parts: { colours that differ } }, files assets/dancer-<id>-<fit>.* , picture assets/ui-fit-<id>-<fit>.webp */
DN.DANCERS = [
  { id: 'nova', name: { zh: '绯夜', en: 'Nova' }, sex: 'f', col: '#ff2f7d', parts: { hair: '#e0304c', tips: '#ff7f8f', top: '#2b2838', bottom: '#2a2636', shoes: '#26222f', eyes: '#ff5a6a', skinTone: '#fff8fa' } },
  { id: 'kai', name: { zh: '凯风', en: 'Kai' }, sex: 'm', col: '#c8ff2e', parts: { hair: '#2c3154', tips: '#3a7cff', top: '#f4f3fb', bottom: '#23202f', shoes: '#f4f3fb', eyes: '#4a9dff', skinTone: '#ffffff' } },
  { id: 'mika', name: { zh: '米柚', en: 'Mika' }, sex: 'f', col: '#ff6fb5', parts: { hair: '#ffacd0', tips: '#a6e2ff', top: '#ff8cc0', bottom: '#fff5fb', shoes: '#ffffff', eyes: '#ff5fa8', skinTone: '#fff8fa' } },
  { id: 'ren', name: { zh: '星辞', en: 'Ren' }, sex: 'm', col: '#ffc94a', parts: { hair: '#dcd7ee', tips: '#8f7bd8', top: '#f6f4fd', bottom: '#1f1c30', shoes: '#1b1828', eyes: '#8f7bff', skinTone: '#ffffff' } },
  { id: 'luna', name: { zh: '月澪', en: 'Luna' }, sex: 'f', col: '#38e8ff', parts: { hair: '#262a52', tips: '#7f8cff', top: '#2a2f5c', bottom: '#f1f0fa', shoes: '#4a3a44', eyes: '#5fd8ff', skinTone: '#fff8fa' } },
  { id: 'coco', name: { zh: '橙蜜', en: 'Coco' }, sex: 'f', col: '#ffd23f', parts: { hair: '#ffdf9a', tips: '#ffb08a', top: '#ffd34a', bottom: '#8db4ea', shoes: '#fffaf2', eyes: '#3fc7c0', skinTone: '#fff8fa' } }
];
/* the usual colours of a dancer in an outfit */
DN.partsOf = (id, fit) => { const d = DN.DANCERS.find(d => d.id === id) || {}, f = fit && (d.fits || []).find(f => f.id === fit); return Object.assign({}, d.parts, f && f.parts); };
/* ==== src/gfx/12-dancer-things.js ==== */
/* Things to wear, modelled here from simple shapes: DN.ACCS = [{ id, name:{zh,en}, slot }]. One thing per slot. d.wear(['cap', 'wings']) or d.look({ acc: [...] }). */
(function () {
  'use strict';
  const D = DN.Dancer, C = c => new THREE.Color(c), { PI, sin, cos } = Math;
  /* a small builder: shapes with a colour, glow and gloss go into one mesh */
  class Kit { constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; }
    add(geo, color, { glow = 0, gloss = 0, at = [0, 0, 0], rot = [0, 0, 0], size = 1, mirror = false } = {}) { const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), Array.isArray(size) ? new THREE.Vector3(...size) : new THREE.Vector3(size, size, size)), c = C(color), one = f => { const g = geo.clone().applyMatrix4(m); if (f) { const a = g.attributes.position, b = g.attributes.normal; for (let i = 0; i < a.count; i++) { a.setX(i, -a.getX(i)); b.setX(i, -b.getX(i)); } } const o = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(c.r, c.g, c.b); this.g.push(glow, gloss); } const I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i); for (let i = 0; i < I.length; i += 3) f ? this.i.push(o + I[i], o + I[i + 2], o + I[i + 1]) : this.i.push(o + I[i], o + I[i + 1], o + I[i + 2]); g.dispose(); }; one(false); if (mirror) one(true); return this; }
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('gg', new THREE.Float32BufferAttribute(this.g, 2)); g.setIndex(this.i); /* round normals for the outline */ const P = this.p, map = new Map(), key = i => `${Math.round(P[i * 3] * 4e3)},${Math.round(P[i * 3 + 1] * 4e3)},${Math.round(P[i * 3 + 2] * 4e3)}`, s = new Float32Array(P.length); for (let i = 0; i < P.length / 3; i++) { const k = key(i), v = map.get(k) || [0, 0, 0]; for (let a = 0; a < 3; a++) v[a] += this.n[i * 3 + a]; map.set(k, v); } for (let i = 0; i < P.length / 3; i++) { const v = map.get(key(i)), l = Math.hypot(...v) || 1; for (let a = 0; a < 3; a++) s[i * 3 + a] = v[a] / l; } g.setAttribute('out3', new THREE.BufferAttribute(s, 3)); return g; } }
  const torus = (r, t, arc = PI * 2, a = 8, b = 28) => new THREE.TorusGeometry(r, t, a, b, arc), ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), tube = (a, b, h, n = 20, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const slab = (pts, d, bevel = d * .4) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g; };
  const curve = (f, d, bevel) => { const s = new THREE.Shape(); f(s); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel || 0, bevelThickness: bevel || 0, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; };
  const star = (r, k = .5, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i * PI / n, q = i % 2 ? r * k : r; return [sin(a) * q, cos(a) * q]; });
  /* f = sizes of the head measured by the converter: top, side, front, back, eye [x,y,z], spine, wrist. Every maker returns [[bone, Kit, offset?]] */
  const MAKE = {
    phones(f, a) { const k = new Kit(), s = f.side + .012, y = .075, t = f.top + .012, r = (s * s + (t - y) * (t - y)) / (2 * (t - y)), ang = Math.asin(Math.min(1, s / r)); void ang; const band = new THREE.TorusGeometry(1, .06, 8, 36, PI); k.add(band, '#26223c', { at: [0, y + .012, .005], size: [s + .006, t - y, .16], gloss: .8 }); k.add(new THREE.TorusGeometry(1, .035, 6, 36, PI * .86), a, { at: [0, y + .016, .012], rot: [0, 0, PI * .07], size: [s + .010, t - y + .006, .14], glow: .9 });
      k.add(tube(.036, .040, .026, 24), '#26223c', { at: [s + .006, y, .005], rot: [0, 0, PI / 2], gloss: .8, mirror: true }); k.add(tube(.030, .030, .010, 24), '#f6f3ff', { at: [s + .023, y, .005], rot: [0, 0, PI / 2], gloss: .4, mirror: true }); k.add(torus(.024, .004, PI * 2, 6, 24), a, { at: [s + .029, y, .005], rot: [0, PI / 2, 0], glow: 1, mirror: true }); k.add(tube(.034, .030, .016, 20), '#3a3455', { at: [s - .010, y, .005], rot: [0, 0, PI / 2], mirror: true });
      const ear = slab([[-.032, 0], [.030, 0], [.012, .058]], .016, .005), x = s * .62, ey = y + (t - y) * .80; k.add(ear, '#26223c', { at: [x, ey, .005], rot: [0, 0, -.42], gloss: .6, mirror: true }); k.add(slab([[-.019, .008], [.018, .008], [.008, .042]], .020, .003), a, { at: [x, ey, .005], rot: [0, 0, -.42], glow: .85, mirror: true }); return [['head', k]]; },
    cap(f, a) { const k = new Kit(), w = f.side + .016, d = (f.front + f.back) / 2 + .018, z = (f.front - f.back) / 2, y = .135, h = f.top - y + .016; const dome = new THREE.SphereGeometry(1, 28, 12, 0, PI * 2, 0, PI / 2); k.add(dome, a, { at: [0, y, z], size: [w, h, d] }); k.add(new THREE.TorusGeometry(1, .035, 6, 32), '#1d1930', { at: [0, y + .004, z], rot: [PI / 2, 0, 0], size: [w, d, .22] }); k.add(ball(.009), '#1d1930', { at: [0, y + h, z] });
      const n = 18, P = [], I = []; for (let lay = 0; lay < 2; lay++) for (let j = 0; j <= 4; j++) for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, g = t * 1.12, q = j / 4, len = .075 * Math.sqrt(Math.max(0, 1 - t * t * .92)); P.push(sin(g) * (w - .004) + sin(g) * len * q * .25, y + .004 - q * q * .012 - t * t * .016 * q - lay * .006, z + cos(g) * (d - .004) + len * q); } const q = (n + 1); for (let lay = 0; lay < 2; lay++) for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const o = lay * q * 5 + j * q + i, A = [o, o + q, o + 1, o + 1, o + q, o + q + 1]; I.push(...(lay ? [A[0], A[2], A[1], A[3], A[5], A[4]] : A)); } for (let i = 0; i < n; i++) { const o = 4 * q + i, u = o + q * 5; I.push(o, u, o + 1, o + 1, u, u + 1); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); k.add(b, '#1d1930', {}); k.add(slab(star(.022), .006, .002), '#ffffff', { at: [0, y + h * .42, z + d * .93], rot: [-.32, 0, 0], glow: .3 }); return [['head', k]]; },
    shades(f, a) { const k = new Kit(), [x, y, z] = f.eye, r = .031, zz = z + .024; const lens = curve(s => { s.moveTo(-r, .014); s.lineTo(r * .92, .014); s.quadraticCurveTo(r, -.016, r * .45, -.021); s.lineTo(-r * .5, -.021); s.quadraticCurveTo(-r * 1.02, -.014, -r, .014); }, .003, .0014); k.add(lens, '#2a2040', { at: [x + .002, y, zz - .006], rot: [0, .30, 0], gloss: 1, mirror: true }); k.add(box(r * 2 + .004, .004, .006), a, { at: [x + .002, y + .015, zz - .005], rot: [0, .30, 0], glow: .8, mirror: true }); k.add(box(.018, .004, .004), '#1a1628', { at: [0, y + .009, zz + .002] }); const s = f.side * .82; k.add(box(.004, .005, .10), '#1a1628', { at: [s * .5 + x * .5 + r * .72, y + .010, zz - .066], rot: [0, -.16, 0], mirror: true }); return [['head', k]]; },
    clip(f, a) { const k = new Kit(), s = f.side * .86; k.add(slab(star(.026, .5), .008, .004), '#ffe14a', { at: [s, .135, f.front * .62], rot: [-.1, .92, .3], gloss: .8, glow: .25 }); k.add(slab(star(.014, .5), .006, .003), a, { at: [s * .99 + .008, .098, f.front * .60], rot: [0, 1.02, -.3], glow: .8 }); k.add(ball(.006), '#ffffff', { at: [s * .92, .165, f.front * .60], gloss: 1 }); return [['head', k]]; },
    bands(f, a) { const r = Math.min(.052, f.wrist + .007), one = s => { const k = new Kit(); k.add(torus(r, .0065, PI * 2, 8, 28), a, { at: [-.034 * s, 0, 0], rot: [0, PI / 2, 0], glow: 1 }); k.add(torus(r - .001, .0045, PI * 2, 6, 28), '#ffffff', { at: [-.050 * s, 0, 0], rot: [0, PI / 2, 0], glow: .9 }); return k; }; return [['leftLowerArm', one(1), 'leftHand'], ['rightLowerArm', one(-1), 'rightHand']]; },
    wings(f, a) { const z = -f.spine - .014, mk = s => { const k = new Kit(), up = curve(p => { p.moveTo(0, 0); p.bezierCurveTo(.05, .16, .20, .34, .40, .36); p.bezierCurveTo(.43, .24, .38, .10, .24, .02); p.bezierCurveTo(.14, -.03, .05, -.03, 0, 0); }, .004, .002), lo = curve(p => { p.moveTo(0, -.01); p.bezierCurveTo(.08, -.03, .22, -.05, .27, -.13); p.bezierCurveTo(.28, -.22, .20, -.28, .15, -.27); p.bezierCurveTo(.08, -.22, .03, -.12, 0, -.01); }, .004, .002); const add = (g, c, o) => { if (s < 0) { g = g.clone(); const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } if (!g.index) { for (let i = 0; i < P.count; i += 3) for (const A of [P, N]) for (let c2 = 0; c2 < 3; c2++) { const t = A.array[(i + 1) * 3 + c2]; A.array[(i + 1) * 3 + c2] = A.array[(i + 2) * 3 + c2]; A.array[(i + 2) * 3 + c2] = t; } } } k.add(g, c, o); }; add(up, a, { glow: .55 }); add(lo, a, { glow: .45 });
      const inn = curve(p => { p.moveTo(.05, .035); p.bezierCurveTo(.10, .15, .20, .27, .34, .30); p.bezierCurveTo(.35, .22, .31, .12, .21, .06); p.bezierCurveTo(.14, .02, .08, .015, .05, .035); }, .009, .001), in2 = curve(p => { p.moveTo(.05, -.05); p.bezierCurveTo(.11, -.06, .19, -.08, .22, -.14); p.bezierCurveTo(.22, -.19, .18, -.225, .15, -.22); p.bezierCurveTo(.10, -.19, .07, -.12, .05, -.05); }, .009, .001); const pale = '#' + C(a).lerp(C('#ffffff'), .62).getHexString(), vein = curve(p => { p.moveTo(.02, .02); p.quadraticCurveTo(.16, .13, .33, .29); p.quadraticCurveTo(.18, .11, .02, .02); }, .013, .001), vein2 = curve(p => { p.moveTo(.02, .015); p.quadraticCurveTo(.16, .06, .31, .15); p.quadraticCurveTo(.17, .035, .02, .015); }, .013, .001); add(inn, pale, { glow: .9 }); add(in2, pale, { glow: .85 }); add(vein, '#ffffff', { glow: 1 }); add(vein2, '#ffffff', { glow: 1 }); return k; }; return [['upperChest', mk(1), null, { flap: 1, o: [.018, .035, z] }], ['upperChest', mk(-1), null, { flap: -1, o: [-.018, .035, z] }]]; },
    bow(f, a) { const k = new Kit(), wing = curve(p => { p.moveTo(0, 0); p.bezierCurveTo(.03, .035, .07, .055, .098, .046); p.bezierCurveTo(.108, .02, .108, -.02, .094, -.044); p.bezierCurveTo(.066, -.05, .03, -.03, 0, 0); }, .018, .008), tail = slab([[0, 0], [.030, -.012], [.060, -.105], [.040, -.092], [.024, -.108]], .006, .003), y = f.top * .86, z = -f.back * .62; k.add(wing, a, { at: [.008, y, z - .02], rot: [-.35, .35, .12], mirror: true }); k.add(tail, a, { at: [.004, y - .01, z - .035], rot: [.10, 0, 0], mirror: true }); k.add(ball(.019, 14, 10), a, { at: [0, y, z - .022], size: [1, 1.15, .9] }); k.add(ball(.007), '#ffffff', { at: [0, y + .002, z - .040], gloss: 1 }); return [['head', k]]; },
    crown(f, a) { const k = new Kit(), n = 40, P = [], I = [], r = .058, z = (f.front - f.back) / 2 * .4, y = f.top - .012; for (let lay = 0; lay < 2; lay++) for (let j = 0; j < 2; j++) for (let i = 0; i <= n; i++) { const g = i / n * PI * 2, t = Math.abs((i / n * 5) % 1 - .5) * 2, R = r + j * .010 - lay * .004; P.push(sin(g) * R, y + (j ? .022 + t * t * .036 : 0), z + cos(g) * R); } const q = n + 1; for (let i = 0; i < n; i++) { I.push(i, i + 1, i + q, i + 1, i + q + 1, i + q); const o = q * 2 + i; I.push(o, o + q, o + 1, o + 1, o + q, o + q + 1); I.push(i + q, i + q + 1, i + q * 3, i + q + 1, i + q * 3 + 1, i + q * 3); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); k.add(b, '#ffd34a', { gloss: 1 }); k.add(torus(r + .001, .005, PI * 2, 8, 36), '#fff0b0', { at: [0, y + .003, z], rot: [PI / 2, 0, 0], gloss: 1 }); for (let i = 0; i < 5; i++) { const g = i / 5 * PI * 2, R = r + .0105; k.add(ball(.0072, 12, 8), i % 2 ? '#ffffff' : a, { at: [sin(g) * R, y + .061, z + cos(g) * R], gloss: 1, glow: .4 }); const h = (i + .5) / 5 * PI * 2; k.add(ball(.006, 8, 6), i % 2 ? '#25e0ff' : '#ff3d8b', { at: [sin(h) * (r + .005), y + .013, z + cos(h) * (r + .005)], glow: .6 }); } return [['head', k]]; },
    halo(f, a) { const k = new Kit(); k.add(torus(.082, .006, PI * 2, 8, 44), a, { at: [0, f.top + .055, -.01], rot: [PI / 2 - .18, 0, 0], glow: 1 }); k.add(torus(.082, .0025, PI * 2, 6, 44), '#ffffff', { at: [0, f.top + .0555, -.0085], rot: [PI / 2 - .18, 0, 0], glow: 1 }); return [['head', k, null, { bob: 1 }]]; }
  };
  DN.ACCS = [
    { id: 'phones', name: { zh: '猫耳耳机', en: 'Cat-ear headphones' }, slot: 'head' }, { id: 'cap', name: { zh: '星标鸭舌帽', en: 'Star cap' }, slot: 'head' }, { id: 'crown', name: { zh: '小皇冠', en: 'Little crown' }, slot: 'head' }, { id: 'bow', name: { zh: '大蝴蝶结', en: 'Big bow' }, slot: 'head' }, { id: 'halo', name: { zh: '霓虹光环', en: 'Neon halo' }, slot: 'head' },
    { id: 'shades', name: { zh: '霓虹墨镜', en: 'Neon shades' }, slot: 'eyes' }, { id: 'clip', name: { zh: '星星发夹', en: 'Star clips' }, slot: 'hair' }, { id: 'bands', name: { zh: '发光手环', en: 'Glow bands' }, slot: 'wrist' }, { id: 'wings', name: { zh: '光蝶翅膀', en: 'Light wings' }, slot: 'back' }
  ];
  const VS = `attribute vec3 col; attribute vec2 gg; varying vec3 vN, vW, vC; varying vec2 vG; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vC = col; vG = gg; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const FS = `varying vec3 vN, vW, vC; varying vec2 vG; ${D.LIGHT} void main() { vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 E = normalize(cameraPosition - vW); float lit; vec3 c = toon(vC, vec3(.6, .56, .82), dot(N, uDir), 1., lit); float s = dot(N, normalize(uDir + E)); c += (smoothstep(.95, .97, s) * .6 + smoothstep(.7, 1., s) * .12) * vG.y * uKey; float f = 1. - max(0., dot(N, E)); c += uRim * smoothstep(.62, .8, f) * .7; gl_FragColor = vec4(mix(c, vC * uGlow, vG.x), 1.);
    #include <colorspace_fragment>
    }`;
  const VI = `attribute vec3 col, out3; attribute vec2 gg; varying vec3 vC; uniform float uPx; void main() { vec4 v = viewMatrix * modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(viewMatrix) * mat3(modelMatrix) * out3); float d = max(.3, -v.z); v.xyz += n * min(uPx * d / projectionMatrix[1][1], .0042) * .8; vC = mix(col * vec3(.2, .16, .26), col * .45, gg.x); gl_Position = projectionMatrix * v; }`;
  const FI = `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.);
    #include <colorspace_fragment>
    }`;
  const mt = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), wsz = new THREE.Vector3(.78, .78, .78);
  D.prototype.wear = function (ids) {
    const want = []; for (const id of ids || []) { const a = DN.ACCS.find(x => x.id === id); if (a) { const i = want.findIndex(w => w.slot === a.slot); if (i >= 0) want.splice(i, 1); want.push(a); } }
    for (const id in this.acc) { for (const m of this.acc[id]) { m.removeFromParent(); if (!m.userData.ink) m.geometry.dispose(); } delete this.acc[id]; } if (this.colors) this.colors.acc = want.map(a => a.id);
    if (!this.aMat) { this.aMat = new THREE.ShaderMaterial({ uniforms: this.sh, vertexShader: VS, fragmentShader: FS, toneMapped: false, side: THREE.DoubleSide }); this.aInk = new THREE.ShaderMaterial({ uniforms: this.sh, vertexShader: VI, fragmentShader: FI, toneMapped: false, side: THREE.BackSide }); this.mats.acc = this.aMat; this.mats.accInk = this.aInk; }
    for (const a of want) { const L = this.acc[a.id] = []; for (const [bone, kit, at, how] of MAKE[a.id](this.asset.h.fit, this.info.col || '#ff3d8b')) { const g = kit.geo(); for (const mat of [this.aMat, this.aInk]) { const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.userData = { ink: mat === this.aInk, b: this.names[bone], at: at ? this.names[at] : -1, how: how || {} }; if (m.userData.ink) m.visible = this.ql > 0; this.group.add(m); L.push(m); } } }
    this.place(); return this; };
  D.prototype.place = function () { const { Q, X } = this; for (const id in this.acc) for (const m of this.acc[id]) { const { b, at, how } = m.userData, i = b * 4, j = (at >= 0 ? at : b) * 3; q4.set(Q[i], Q[i + 1], Q[i + 2], Q[i + 3]); v3.set(X[j], X[j + 1], X[j + 2]); if (how.o) { const v = D.rot(Q, i, ...how.o); v3.x += v[0]; v3.y += v[1]; v3.z += v[2]; } m.matrix.compose(v3, q4, how.flap ? wsz : one); if (how.flap) m.matrix.multiply(mt.makeRotationY(how.flap * (.42 + .20 * sin((this.time || 0) * 3.2)))); if (how.bob) m.matrix.multiply(mt.makeTranslation(0, .008 * sin((this.time || 0) * 2.4), 0)); m.matrixWorldNeedsUpdate = true; } };
})();
/* ==== src/gfx/20-performer.js ==== */
/* DN.Performer: one dancer's body. Takes the choreography, gives a pose for any beat (jumps in time are fine): one run goes over into the next as a body does it (the speed is kept, the difference dies away, the feet stay where they stand until they step), how grand depends on p.tier, everybody has a style of their own, a miss makes a stumble. No three.js in here. */
(function () {
  'use strict';
  const { Rig, Q, clamp, smooth } = DN, NS = Rig.N, FT = Rig.FT, FN = 12, mv = () => DN.Moves;
  /* the captured dances; without them the others are danced. load: people standing about and the first tapes, for the first page; all: the rest too, before a song */
  DN.Motion = { load: () => DN.Motion._p || (DN.Motion._p = DN.Files.bin('moves.bin').then(b => { DN.Moves.use(b); return true; }).catch(e => { DN.Motion._p = null; throw e; })),
    all: () => DN.Motion._q || (DN.Motion._q = Promise.all([DN.Motion.load(), DN.Files.bin('moves-b.bin')]).then(([, b]) => { DN.Moves.use(b, true); return true; }).catch(() => { DN.Motion._q = null; return false; })) };

  const swapF = { blinkL: 'blinkR', blinkR: 'blinkL' };
  /* which way round every joint goes in a change, settled once, so that it cannot turn over on the way */
  const sg = (x, y, i) => { const o = 3 + i * 4; return x[o] * y[o] + x[o + 1] * y[o + 1] + x[o + 2] * y[o + 2] + x[o + 3] * y[o + 3] < 0 ? -1 : 1; }, yaw = (S, o) => Math.atan2(2 * (S[o + 3] * S[o + 1] + S[o] * S[o + 2]), 1 - 2 * (S[o] * S[o] + S[o + 1] * S[o + 1])), wrap = a => a - Math.PI * 2 * Math.round(a / Math.PI / 2), dot4 = (a, b, o) => a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3];
  const free = (S, s) => { const o = FT + s * FN; return Math.hypot(S[o] - S[0], S[o + 2] - S[2]) + S[o + 1] * 4; };                                  // how little weight a foot carries: that one steps first
  const wayOf = (a, b) => { const w = { a: a.slice(), b: b.slice(), s: Array.from({ length: 14 }, (_, i) => sg(a, b, i)), f: [1, 1], first: free(a, 0) >= free(a, 1) ? 0 : 1 }, dh = wrap(yaw(b, 3) - yaw(a, 3)); for (const s of [0, 1]) { const o = FT + s * FN + 3, df = wrap(yaw(b, o) - yaw(a, o)); w.f[s] = (dot4(a, b, o) < 0 ? -1 : 1) * (Math.abs(dh) > 1.2 && Math.abs(df) > 1.6 && df * dh < 0 ? -1 : 1); } return w; };      // the feet turn the same way as the hips
  /* ---------- going over from one motion into another. What differs at the start (and how fast it changes) dies away softly; a foot that stands stays where it is until it steps, best when the new motion steps anyway ---------- */
  const v3 = [0, 0, 0], q4 = [0, 0, 0, 1], q5 = [0, 0, 0, 1], NB = 14;
  const h0 = u => u >= 1 ? 0 : (1 - u) ** 3 * (1 + 3 * u + 6 * u * u), h1 = u => u >= 1 ? 0 : u * (1 - u) ** 3 * (1 + 3 * u), take = (S, i, o) => { o[0] = S[i]; o[1] = S[i + 1]; o[2] = S[i + 2]; o[3] = S[i + 3]; return o; };
  const diff = (A, B, i) => { Q.mul(q4, take(A, i, [0, 0, 0, 0]), Q.inv(q5, take(B, i, [0, 0, 0, 0]))); if (q4[3] < 0) for (let j = 0; j < 4; j++) q4[j] = -q4[j]; return Q.log([], q4); };
  const LAG = [.85, .85, .9, .95, 1, 1, 1, 1.05, 1.15, 1.2, 1, 1.05, 1.15, 1.2];                                               // hips first, hands last
  /* where the leg goes and where the knee looks, seen from the hips. When the leg goes elsewhere the knee is turned along with it */
  const legOf = (S, f) => { const o = Q.rot([], Q.inv([], take(S, 3, [])), [S[f] - S[0], S[f + 1] - S[1] - .95, S[f + 2] - S[2]]); o[0] -= f === FT ? .1 : -.1; o[1] += .07; return Rig.v3.norm(o); }, along = (k, d0, d1) => { const q = Q.from([], d0, d1); return Q.rot([], q, k); };
  const knee = (S, f) => Q.rot([], Q.inv([], take(S, 3, [])), [S[f + 8], S[f + 9], S[f + 10]]);
  /* A, B: both motions at time 0; A1, B1: a moment h earlier; steps: [[from, to], [from, to]] for the feet; T: how long. Any unit of time, the same everywhere */
  function over(A, A1, B, B1, h, T, steps, foot) {
    const o = { T, st: steps, A: A.slice(), p: [], r: [], k: [knee(A, FT), knee(A, FT + FN)], d: [legOf(A, FT), legOf(A, FT + FN)], v: [], f: [0, 1].map(s => diff(A, foot ? foot[s] : B, FT + s * FN + 3)), end: Math.max(T * 1.2, steps[0][1], steps[1][1]) }, lim = (v, x, m) => clamp(v * T, -m - Math.abs(x), m + Math.abs(x));
    for (let j = 0; j < 3; j++) { const x = A[j] - B[j]; o.p.push(x, lim((x - A1[j] + B1[j]) / h, x, .5)); }
    for (let i = 0; i < NB; i++) { const a = diff(A, B, 3 + i * 4), b = diff(A1, B1, 3 + i * 4); const far = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); for (let j = 0; j < 3; j++) o.r.push(a[j], far > .6 ? 0 : lim((a[j] - b[j]) / h, a[j], 3)); }
    for (let s = 0; s < 2; s++) { const f = FT + s * FN; o.v.push([0, 1, 2].map(j => A[f + 11] > .5 ? 0 : clamp((A[f + j] - A1[f + j]) / h, -3, 3))); }
    return o;
  }
  const turn1 = (o, S, s, kb, db, k, go) => { if (!go) return; const f = FT + s * FN, d = legOf(S, f), a = along(o.k[s], o.d[s], d), b = along(kb, db, d), x = Rig.v3.norm(Q.rot([], take(S, 3, []), [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k))); for (let j = 0; j < 3; j++) S[f + 8 + j] = x[j]; };
  function put(o, t, S) {
    const T = o.T; let u = t / (T * .95), a = h0(u), b = h1(u); for (let j = 0; j < 3; j++) S[j] += o.p[j * 2] * a + o.p[j * 2 + 1] * b;
    const kn = [knee(S, FT), knee(S, FT + FN)], ld = [legOf(S, FT), legOf(S, FT + FN)];
    for (let i = 0; i < NB; i++) { u = t / (T * LAG[i]); if (u >= 1) continue; a = h0(u); b = h1(u); const r = i * 6; for (let j = 0; j < 3; j++) v3[j] = o.r[r + j * 2] * a + o.r[r + j * 2 + 1] * b; Q.exp(q4, v3); Q.mul(q5, q4, take(S, 3 + i * 4, [0, 0, 0, 0])); for (let j = 0; j < 4; j++) S[3 + i * 4 + j] = q5[j]; }
    for (let s = 0; s < 2; s++) { const f = FT + s * FN, A = o.A, [t0, t1] = o.st[s], w = clamp((t - t0) / (t1 - t0), 0, 1); turn1(o, S, s, kn[s], ld[s], 1 - h0(t / T), w >= 1);
      if (w >= 1) continue; const k = smooth(w), far = Math.hypot(S[f] - A[f], S[f + 2] - A[f + 2]), turn = 1 - Math.abs(dot4s(A, S, f + 3)), dt = (t - t0) * (1 - w) ** 3;
      const lift = Math.max(0, Math.min(.12, .012 + far * .22 + turn * .25) - Math.max(S[f + 1], A[f + 1]) * .7) * Math.sin(Math.PI * w) * clamp(far / .02 + turn / .01, 0, 1); for (let j = 0; j < 3; j++) S[f + j] = A[f + j] + (S[f + j] - A[f + j]) * k + (w > 0 ? o.v[s][j] * dt : 0); S[f + 1] = Math.max(0, S[f + 1] + lift); if (w > 0) { for (let j = 0; j < 3; j++) v3[j] = o.f[s][j] * (1 - k); Q.exp(q4, v3); Q.mul(q5, q4, take(S, f + 3, [0, 0, 0, 0])); for (let j = 0; j < 4; j++) S[f + 3 + j] = q5[j]; } else for (let j = 3; j < 7; j++) S[f + j] = A[f + j]; S[f + 7] = A[f + 7] + (S[f + 7] - A[f + 7]) * k; S[f + 11] = w > 0 ? 0 : A[f + 11]; if (w > 0) { const z = Q.rot([], [S[f + 3], S[f + 4], S[f + 5], S[f + 6]], [0, 0, 1])[1]; S[f + 1] = Math.max(S[f + 1], z * .14, -z * .05); } turn1(o, S, s, kn[s], ld[s], 1 - h0(t / T), true); }
  }
  const dot4s = (a, b, o) => a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3];
  const scale = (S, i, k) => { const o = 3 + i * 4; if (S[o + 3] < 0) for (let j = 0; j < 4; j++) S[o + j] = -S[o + j]; for (let j = 0; j < 3; j++) S[o + j] *= k; const l = Math.hypot(S[o], S[o + 1], S[o + 2], S[o + 3]); for (let j = 0; j < 4; j++) S[o + j] /= l; };       // a small turn made larger or smaller
  const qa = [0, 0, 0, 1], qb = [0, 0, 0, 1], turnBy = (S, i, x, y, z) => { const o = 3 + i * 4; qa[0] = S[o]; qa[1] = S[o + 1]; qa[2] = S[o + 2]; qa[3] = S[o + 3]; Q.euler(qb, x, y, z); Q.mul(qa, qa, qb); S[o] = qa[0]; S[o + 1] = qa[1]; S[o + 2] = qa[2]; S[o + 3] = qa[3]; };
  const QS = [...Array.from({ length: 14 }, (_, i) => 3 + i * 4), FT + 3, FT + FN + 3], PS = [0, 1, 2, ...[0, 1, 2, 7].flatMap(j => [FT + j, FT + FN + j])];                       // where the turns and the places are in a state
  const HANG = (() => { let q = null; return () => { if (q) return q; const c = Rig.bake({ beats: 1, keys: [[0, { F: [.12, 0, 12], A: { at: [.3, -.86, .16] } }]] }); return q = c.s.slice(0, NS); }; })();

  DN.Performer = class {
    constructor(choreo, o = {}) {
      this.choreo = choreo || null; const d = (DN.DANCERS || []).find(x => x.id === o.style) || {}; this.sex = o.sex || d.sex || 'f'; const r = DN.rng((o.style || '') + '/' + (o.seed === undefined ? 0 : o.seed)); this.r = r;
      this.st = { amp: .97 + r() * .07, late: r() * .03, head: (r() - .5) * .08, hip: this.sex === 'f' ? 1.15 + r() * .5 : -.1 + r() * .4, wide: this.sex === 'f' ? .92 + r() * .06 : 1.03 + r() * .07, bounce: .92 + r() * .2, ...(o.st || {}) };
      if (o.late !== undefined) this.st.late = o.late; this.skel = o.skel || d.skel || null; if (this.skel && !this.skel.off) this.skel = DN.skel(this.skel); this.tier = 1; this._t = 1; this._m = 'idle'; this._clock = r() * 20; this._mt = r() * 8; this._n = r.int(4); this.beat = 0;
      if (!this.skel && o.style && DN.Dancer && DN.Dancer.load) Promise.resolve(DN.Dancer.load(o.style, o.fit)).then(a => { if (a && a.h && a.h.bones) { const m = {}; for (const v of a.h.bones.slice(0, 22)) m[v[0]] = v.slice(2, 5); this.skel = DN.skel(m); } }).catch(() => {});       // legs of the right length
      this.S = new Float32Array(NS); this.A = new Float32Array(NS); this.B = new Float32Array(NS); this.C = new Float32Array(NS); this.old = null; this._from = null; this._face = {}; this.miss = null; this.pulse = null; this._pick(); if (choreo && choreo.list && choreo.list.length && mv().caps) this._plan();            // here, not in the first picture of the song
    }
    get now() { return this._m; }
    /* 'idle' | 'ready' | 'dance' | 'win' | 'lose' | 'greet' | 'show' ; greet goes back to what was before */
    mode(m) { if (m === undefined) return this._m; if (m === this._m && m !== 'greet') return this; if (m === 'greet' && this._m !== 'greet') this._back = this._m; const calm = (this._m === 'ready' && m === 'dance' && this.beat < 0) || (this._m === 'dance' && m === 'ready' && this.beat < -1); this._home = this.old && (m === 'win' || m === 'lose') ? [this.old[0], this.old[2]] : this.old && m === 'greet' ? this._home : null; this._m = m; this._mt = 0; this._pick(); if (!calm) this._soft(this.old && m !== 'dance' ? .75 : .5); if (m !== 'dance') this.miss = this.pulse = this._off = null; return this; }
    /* from the pose of this moment (and its speed) into whatever comes now */
    _soft(sec) { if (this.old) { this._from = { A: this.old.slice(), A1: (this.old1 || this.old).slice(), h: this.oldh || .03, sec }; this._off = null; this._over = null; } }
    /* the same for a short jolt in full motion: only the difference fades, so it goes along with a turn */
    _jolt(sec) { if (this.old && !this._from && !this._over) this._off = { a: this.old.slice(), d: null, t: sec, all: sec }; }
    _fade(S, dt) { const o = this._off; if (!o.d) { const d = o.d = new Float32Array(NS); for (let j = 0; j < NS; j++) d[j] = o.a[j] - S[j]; for (const i of QS) { Q.mul(qa, [o.a[i], o.a[i + 1], o.a[i + 2], o.a[i + 3]], Q.inv(qb, [S[i], S[i + 1], S[i + 2], S[i + 3]])); const g = qa[3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) d[i + j] = qa[j] * g; } } o.t -= dt; if (o.t <= 0) { this._off = null; return; } const k = smooth(o.t / o.all), id = [0, 0, 0, 1]; for (const j of PS) S[j] += o.d[j] * k; for (const i of QS) { Rig.slerp(qa, 0, id, 0, o.d, i, k, 1); Q.mul(qb, qa, [S[i], S[i + 1], S[i + 2], S[i + 3]]); for (let j = 0; j < 4; j++) S[i + j] = qb[j]; } }
    _pick() { const l = Object.values(DN.MOVES).filter(m => m.mode === this._m && (!m.sex || m.sex === this.sex)); this._clip = l.length ? l[(this._n++) % l.length].id : 'ready'; }
    /* after a judgement: j = perfect great good bad miss, px = perfects in a row */
    hit(j, beat, px) { if (beat === undefined) beat = this.beat; if (j === 'miss' || j === 'bad') { if (this.miss && beat >= this.miss.b && beat - this.miss.b < 2) { if (j === 'bad' || (this.miss.k > .8 && beat - this.miss.b < 1.6)) return; this._jolt(.22); } this.miss = { b: beat, k: j === 'miss' ? 1 : .4, dir: this.r() < .5 ? -1 : 1 }; } else if (j === 'perfect' || j === 'great') this.pulse = { b: beat, k: j === 'perfect' ? Math.min(1.5, .8 + (px || 0) * .12) : .5 }; }

    /* one run at a beat -> state */
    _entry(i, b, out) { const e = this.choreo.list[i], c = mv().clip(e.id); let x = (b - e.at) * e.rate; if (e.hold !== undefined && x > e.hold - .6) { const u = (x - e.hold + .6) / 1.2; x = e.hold - .6 + .6 * (1 - Math.exp(-2 * u)); } this._x = x; this._c = c; Rig.read(c, x, out); if (e.mir) Rig.mirror(out); const s = this._sh && this._sh[i]; if (s) for (const o of [0, FT, FT + FN]) { out[o] += s[0]; out[o + 2] += s[1]; } return out; }
    /* where on the floor every run is danced, how the runs are joined. The same for everybody with the same dance */
    _plan() {
      const ch = this.choreo, L = ch.list; if (this._pc === mv().caps && this._pl === ch) return; this._pc = mv().caps; this._pl = ch; if (ch._plan && ch._planOf === mv().caps) { this._sh = ch._plan.sh; this._jo = ch._plan.jo; return; }
      const sh = this._sh = [], jo = this._jo = [], sec = ch.bpm / 60, A = new Float32Array(NS), A1 = new Float32Array(NS), B = new Float32Array(NS), B1 = new Float32Array(NS), h = .02 * sec, LX = .5, LZ = .5, ready = mv().clip('ready'), prev = (i, b, o) => i ? this._entry(i - 1, b, o) : Rig.read(ready, b, o);
      for (let i = 0; i < L.length; i++) {
        if (L[i].on) { sh[i] = sh[i - 1]; jo[i] = null; continue; } sh[i] = [0, 0]; let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (let k = i; k < L.length && (k === i || L[k].on); k++) { sh[k] = [0, 0]; for (let b = L[k].at; b < L[k].at + L[k].n; b += .5) { this._entry(k, b, B); x0 = Math.min(x0, B[0]); x1 = Math.max(x1, B[0]); z0 = Math.min(z0, B[2]); z1 = Math.max(z1, B[2]); } }
        const at = L[i].at, fit = (want, lo, hi, m) => hi - lo > 2 * m ? -(lo + hi) / 2 : clamp(want, -m - lo, m - hi); prev(i, at, A); this._entry(i, at, B); const mid = S => [(S[FT] + S[FT + FN]) * .3 + S[0] * .4, (S[FT + 2] + S[FT + FN + 2]) * .3 + S[2] * .4], a = mid(A), b = mid(B); sh[i] = [fit(a[0] - b[0], x0, x1, LX), fit(a[1] - b[1], z0, z1, LZ)];
        /* the more there is to change, the longer it takes */ prev(i, at - .45 * sec, A); this._entry(i, at - .45 * sec, B); const T = (.57 + .1 * Math.min(1.8, Q.angle(A.subarray(3, 7), B.subarray(3, 7))) + .12 * Math.min(1.5, Q.angle(A.subarray(31, 35), B.subarray(31, 35)) / 2 + Q.angle(A.subarray(47, 51), B.subarray(47, 51)) / 2)) * sec;
        /* early or late on the count, quick or slow: what looks softest at the hands */ let best = null; for (const [q, z] of [[.8, 1], [.8, 1.3], [.5, 1], [.45, 1.3], [.2, 1]]) { const c = this._join(i, at - T * z * q, T * z, h, prev, [A, A1, B, B1], sec); if (!best || c.c + .8 - q < best.c + .8 - best.q) { best = c; best.q = q; } } jo[i] = best;
      }
      ch._plan = { sh, jo }; ch._planOf = mv().caps;
    }
    _join(i, t0, T, h, prev, [A, A1, B, B1], sec) {
        prev(i, t0, A); prev(i, t0 - h, A1); this._entry(i, t0, B); this._entry(i, t0 - h, B1);
        /* the feet: when does the new motion lift them anyway? */
        const N = 30, d = T * 1.9 / N, up = [[], []]; for (let k = 0; k <= N; k++) { this._entry(i, t0 + k * d, B1); up[0].push(B1[FT + 11] < .5); up[1].push(B1[FT + FN + 11] < .5); } this._entry(i, t0 - h, B1);
        const len = T * .52, st = [0, 1].map(s => { const f = FT + s * FN, far = Math.hypot(A[f] - B[f], A[f + 2] - B[f + 2]); if (A[f + 11] < .5) { let k = 0; while (k < N && up[s][k]) k++; return { s, t: [0, clamp(k * d, len, len * 1.5)], fix: 1, far }; } let best = null; for (let k = 0; k < N; k++) if (up[s][k] && (!k || !up[s][k - 1])) { let j = k; while (j < N && up[s][j]) j++; const w = (j - k) * d; if (w > T * .22 && k * d < T * 1.15) { best = [k * d, k * d + clamp(w, len * .8, len * 2)]; break; } } return best ? { s, t: best, far } : { s, t: null, far }; });
        for (const q of st.slice().sort((p, q) => q.far - p.far)) if (!q.t) { const o = st[1 - q.s]; let bt = 0, bc = 9; for (let k = 0; k <= 12; k++) { const t = k / 12 * T * .95, e = t + len, c = (o.t ? Math.max(0, Math.min(e, o.t[1]) - Math.max(t, o.t[0])) / len * 2 : 0) + up[1 - q.s].reduce((m, v, j) => m + (v && j * d > t && j * d < e ? d / len : 0), 0) + t / T * .35; if (c < bc) { bc = c; bt = t; } } q.t = [bt, bt + len]; }
        const r = { t0, o: over(A, A1, B, B1, h, T, [st[0].t, st[1].t], st.map(q => this._entry(i, t0 + q.t[0], new Float32Array(NS)))) };
        const P = this._pp || (this._pp = DN.pose()), dt = sec / 24, pos = b => { if (b < t0) prev(i, b, B1); else { this._entry(i, b, B1); if (b < t0 + r.o.end) put(r.o, b - t0, B1); } const f = DN.fk(Rig.solve(B1, P)); return [9, 13, 0].map(j => [f.p[j * 3], f.p[j * 3 + 1], f.p[j * 3 + 2]]); }; let a = pos(t0 - 2 * dt), b = pos(t0 - dt); r.c = 0;
        for (let t = t0; t < t0 + T * 1.25; t += dt) { const c = pos(t); for (let j = 0; j < 3; j++) r.c = Math.max(r.c, Math.hypot(c[j][0] - 2 * b[j][0] + a[j][0], c[j][1] - 2 * b[j][1] + a[j][1], c[j][2] - 2 * b[j][2] + a[j][2]) * 24 * (j < 2 ? 1 : 2.5)); a = b; b = c; }
        return r;
    }
    _marks(c, x, mir, o) { const t = c.loop && x >= 0 ? x % c.beats : x; let h = c.hands.length ? c.hands[c.loop ? c.hands.length - 1 : 0][1] : ['relax', 'relax'], f = c.faces.length ? c.faces[c.loop ? c.faces.length - 1 : 0][1] : null; for (const m of c.hands) if (m[0] <= t) h = m[1]; for (const m of c.faces) if (m[0] <= t) f = m[1]; o.h = mir ? [h[1], h[0]] : h; o.f = f; o.mir = mir; return o; }
    _dance(b, S) {
      this._plan(); const L = this.choreo.list, mk = this._mk || (this._mk = {}); let i = b < L[0].at ? -1 : this.choreo.at(b); const n = this._jo[i + 1]; if (n && b >= n.t0) i++;
      if (i < 0) { const c = mv().clip('ready'); Rig.read(c, b, S); this._marks(c, ((b % c.beats) + c.beats) % c.beats, false, mk); this._sec = 'ready'; return; }
      const e = L[i], j = this._jo[i]; this._entry(i, b, S); const c = this._c, x = this._x; this._sec = b < L[0].at ? 'ready' : e.sec; if (j && b < j.t0 + j.o.end) put(j.o, b - j.t0, S);
      if (i && b < e.at - .3) { const p = L[i - 1]; this._marks(mv().clip(p.id), (b - p.at) * p.rate, p.mir, mk); } else this._marks(c, x, e.mir, mk);
    }
    /* fills P for this beat; dt in seconds since the last call */
    sample(beat, dt, P) {
      const S = this.S, bpm = this.choreo ? this.choreo.bpm : 120, st = this.st; dt = clamp(dt || 0, 0, .25); this._clock += dt; const jump = Math.abs(beat - this.beat) > 2; this.beat = beat; this._t += (clamp(this.tier, 0, 3) - this._t) * Math.min(1, dt * 2.5); if (jump && this._m === 'dance') { this._t = clamp(this.tier, 0, 3); this._from = this._off = this._over = null; this._face = {}; }
      const dance = this._m === 'dance' && this.choreo && this.choreo.list.length, T = this._t, mk = this._mk || (this._mk = {}); let b = beat - st.late * bpm / 60;
      if (dance) this._dance(b, S);
      else { const m = DN.MOVES[this._clip], c = mv().clip(this._clip); let x; if (m.beat && this.choreo) x = b; else { this._mt += dt * (m.bpm || 100) / 60; x = this._mt; if (x >= m.beats) { if (this._m === 'greet') { this._m = this._back || 'idle'; this._mt = 0; this._pick(); this._soft(.6); return this.sample(beat, 0, P); } if (this._m === 'idle' || this._m === 'win' || this._m === 'lose' || this._m === 'show') { this._mt = 0; this._pick(); this._soft(this._m === 'win' ? .6 : .9); return this.sample(beat, 0, P); } if (!c.loop) x = m.beats; } } Rig.read(c, x, S); if (this._home) for (const o of [0, FT, FT + FN]) { S[o] += this._home[0]; S[o + 2] += this._home[1]; } this._marks(c, x, false, mk); this._sec = this._m; }
      let face = mk.f, hands = mk.h, mir = mk.mir;
      /* how grand: from careful to all out */
      const amp = dance ? st.amp * (T < 2 ? .86 + T * .07 : 1 + (T - 2) * .05) : 1, wide = dance ? 1 + (amp - 1) * .55 : 1;
      if (dance) { const h = HANG(); for (let i = 1; i < 4; i++) scale(S, i, amp * (T > 2 ? 1 + (T - 2) * .08 : 1)); if (amp < 1) { const k = (1 - amp) * .55; for (const i of [7, 11]) Rig.quat(S, 3 + i * 4, S, 3 + i * 4, h, 3 + i * 4, k); }
        const dy = amp * (S[1] < 0 ? st.bounce : 1); S[1] *= dy; for (const o of [0, FT, FT + FN]) { S[o] *= wide; S[o + 2] *= wide; } S[FT + 1] *= dy; S[FT + FN + 1] *= dy; }
      /* style: hips with the weight, width of the stance */
      if (dance) { const mx = (S[FT] + S[FT + FN]) / 2, near = clamp(1.6 - Math.abs(S[FT] - S[FT + FN]) * 2, .3, 1), r = clamp((S[0] - mx) * st.hip * near * .4, -.08, .08); turnBy(S, 0, 0, 0, r); turnBy(S, 1, 0, 0, -r * .7); turnBy(S, 2, 0, 0, -r * .45); S[FT] = mx + (S[FT] - mx) * st.wide; S[FT + FN] = mx + (S[FT + FN] - mx) * st.wide; }
      if (dance) turnBy(S, 5, 0, 0, st.head * .8);
      /* all out: chest and head take the beat a little */
      if (dance && T > 1.6 && this._sec !== 'ready' && this._sec !== 'end') { const k = Math.min(1, T - 1.6) * .5, c = Rig.curve(b - .03, 2); turnBy(S, 3, -.05 * k * c, 0, 0); turnBy(S, 5, .07 * k * (c - .3), 0, 0); }
      /* a perfect one: the chest pops */
      if (this.pulse) { const u = beat - this.pulse.b; if (u < 0 || u > .8) this.pulse = null; else { const k = Math.min(1, u / .12) * Math.exp(-u * 4.5) * this.pulse.k; turnBy(S, 1, .05 * k, 0, 0); turnBy(S, 3, -.13 * k, 0, 0); turnBy(S, 6, 0, 0, .09 * k); turnBy(S, 10, 0, 0, -.09 * k); S[1] -= .014 * k; } }
      /* a miss: lose the balance, catch yourself, back in within two beats */
      if (this.miss) { const u = beat - this.miss.b; if (u < 0 || u > 2) this.miss = null; else { const k = smooth(u / .32) * (1 - smooth((u - .9) / 1.05)) * this.miss.k, d = this.miss.dir, c = mv().clip('stumble'); Rig.read(c, u, this.C); if (d < 0) Rig.mirror(this.C); const W = this.miss.w || (this.miss.w = wayOf(S, this.C)); for (let i = 1; i < 14; i++) Rig.slerp(S, 3 + i * 4, S, 3 + i * 4, this.C, 3 + i * 4, k * (i < 6 ? .8 : .85), W.s[i] * sg(S, W.a, i) * sg(this.C, W.b, i)); S[1] = S[1] * (1 - k * .5) - .05 * k; const sw = Math.sin(Math.min(1, u / 1.7) * Math.PI * 2) * this.miss.k; S[0] += -d * .05 * sw; turnBy(S, 0, .05 * k, 0, d * .07 * sw); const f = FT + (d > 0 ? FN : 0), w = clamp(u / .4, 0, 1), v = clamp((u - 1.35) / .55, 0, 1); S[f] += -d * .11 * this.miss.k * (smooth(w) - smooth(v)); S[f + 1] = S[f + 1] * (1 - k * .6) + (Math.sin(Math.PI * w) + Math.sin(Math.PI * v)) * .05 * this.miss.k; if ((w > 0 && w < 1) || (v > 0 && v < 1)) S[f + 11] = 0; if (u > .1 && u < 1.5) { if (k > .3) hands = ['open', 'open']; if (this.miss.k > .6) face = u < 1.1 ? { o: .6, sorrow: .6 } : { joy: .3 }; } } }
      /* breath, small life */
      { const t = this._clock, br = Math.sin(t * 1.7), q = dance ? .35 : 1; turnBy(S, 2, -.012 * br * q, 0, 0); turnBy(S, 6, 0, 0, .012 * br * q); turnBy(S, 10, 0, 0, -.012 * br * q); turnBy(S, 5, .015 * Math.sin(t * .83 + 1) * q, .03 * Math.sin(t * .47) * q, .012 * Math.sin(t * .61 + 2) * q); }
      if (this._off) this._fade(S, dt);
      if (this._from) { const f = this._from; this._from = null; const far = s => { const o = FT + s * FN; return Math.hypot(f.A[o] - S[o], f.A[o + 2] - S[o + 2]) + f.A[o + 1] * 9; }, one = far(0) >= far(1) ? 0 : 1, w = f.sec * .55, st = [0, 0]; st[one] = [f.sec * .05, f.sec * .05 + w]; st[1 - one] = [f.sec * .05 + w * 1.02, f.sec * .05 + w * 2]; this._over = { t: 0, o: over(f.A, f.A1, S, S, f.h, f.sec, st) }; }
      else if (this._over) this._over.t += dt;
      if (this._over) { if (this._over.t >= this._over.o.end) this._over = null; else put(this._over.o, this._over.t, S); }
      if (!this.old) { this.old = new Float32Array(NS); this.old1 = new Float32Array(NS); this.old.set(S); } if (dt) { this.old1.set(this.old); this.oldh = dt; } this.old.set(S);
      Rig.solve(S, P, this.skel || DN.SKEL);
      P.hands[0] = hands[0]; P.hands[1] = hands[1];
      /* face: moves say what, it changes softly; in the chorus they sing along */
      const F = this._face, want = {}; if (face) for (const k in face) want[mir && swapF[k] || k] = face[k]; if (dance && want.joy) { const j = want.joy; want.joy = Math.min(j, .42 + (T > 2.4 && j >= 1 ? .3 : 0)); want.fun = Math.max(want.fun || 0, j * .45); } if (dance && this.choreo.mel && this._sec !== 'ready' && T > .8 && !want.a && !want.o) { const i = Math.floor(b * 4), ch = this.choreo.mel[i]; if (ch && ch !== '.' && (this._sec === 'chorus' || this._sec === 'verse')) { const v = ch === '-' ? this._v || 'a' : (this._v = 'aioeu'[(ch.charCodeAt(0) + i * 7) % 5]), u = b * 4 - i; want[v] = Math.max(want[v] || 0, (this._sec === 'chorus' ? .6 : .4) * (ch === '-' ? .7 : .5 + .5 * Math.sin(Math.PI * Math.min(1, u * 1.2)))); } }
      const s = jump || !dt ? 1 : 1 - Math.exp(-dt * 13); for (const k in F) if (!(k in want)) want[k] = 0; for (const k in want) { const v = F[k] || 0; F[k] = v + (want[k] - v) * s; if (F[k] < .01 && !want[k]) delete F[k]; } for (const k in P.face) if (!(k in F)) delete P.face[k]; for (const k in F) P.face[k] = F[k];
      return P;
    }
  };
  DN.Performer.load = () => DN.Motion.load().then(() => DN.Motion.all());
})();
/* ==== src/gfx/30-kit.js ==== */
/* Stage kit: shared uniforms (beat, song colours, energy), and the building blocks of every scene: one merged "solid" mesh, floor, LED visuals, beams, glow points, crowd, light sticks, neon signs, sky.
   All shaders here work directly in screen colours (no colour management), so lights simply add up. */
(function () {
  'use strict';
  const K = DN.Kit = {}, V3 = THREE.Vector3;
  const rgb = K.rgb = h => { if (Array.isArray(h)) return h; if (typeof h === 'string') h = parseInt(h.slice(1), 16); return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; };
  K.v = h => new V3(...rgb(h));
  /* ---- uniforms shared by reference between all materials ---- */
  const U = K.U = { uT: { value: 0 }, uBeat: { value: 0 }, uPulse: { value: 0 }, uEn: { value: .4 }, uFev: { value: 0 }, uFlash: { value: 0 }, uLv: { value: new THREE.Vector4(.3, .3, .3, .3) }, uC1: { value: K.v('#ff3d8b') }, uC2: { value: K.v('#25e0ff') },
    uFogC: { value: K.v('#0c0a1e') }, uFogD: { value: .02 }, uVis: { value: null }, uSect: { value: 0 }, uDim: { value: 1 }, uPx: { value: .002 } };
  K.head = `
uniform float uT,uBeat,uPulse,uEn,uFev,uFlash,uFogD,uDim,uPx; uniform vec4 uLv; uniform vec3 uC1,uC2,uFogC;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);} float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
/* the colour wheel of fever: pink, gold, pink, violet, cyan, violet (no green, no mud) */
vec3 rain(float h){float x=fract(h)*6.;vec3 a=vec3(1.,.18,.50),g=vec3(1.,.74,.20),v=vec3(.46,.28,1.),c=vec3(.10,.86,1.);vec3 o=mix(a,g,smoothstep(0.,1.,1.-abs(x-1.)));o=mix(o,v,smoothstep(2.,3.,x));o=mix(o,c,smoothstep(1.,0.,abs(x-4.)));return mix(o,a,smoothstep(5.2,6.,x));}
vec3 pal(float k,vec3 own,float ph){ if(k<.5)return own; vec3 c=k<1.5?uC1:k<2.5?uC2:mix(uC1,uC2,smoothstep(.30,.70,.5+.5*sin(ph*6.283+uBeat*.7854))); return mix(c,rain(ph*.6+uBeat*.0625)*.85+.15,uFev*.8); }
float anim(float m,float ph){ if(m<.5)return 1.; if(m<1.5)return .62+.38*uPulse; if(m<2.5){float f=fract(ph-uBeat*.25);return .18+.82*smoothstep(.55,1.,f);} return .35+.65*smoothstep(.3,.9,.5+.5*sin(uT*(1.+h1(ph)*2.5)+ph*40.)); }
`;
  K.fog = `float fogF(float d){return 1.-exp(-d*d*uFogD*uFogD);}`;
  /* material with the shared uniforms. o: vs, fs, u (own uniforms), add (additive), pre (premultiplied), alpha, side, zw (write depth), zt (test depth), def */
  K.mat = o => { const m = new THREE.ShaderMaterial({ vertexShader: K.head + K.fog + (o.vs || ''), fragmentShader: K.head + K.fog + o.fs, uniforms: Object.assign({}, U, o.u), defines: o.def || {}, side: o.side === undefined ? THREE.FrontSide : o.side, transparent: !!(o.add || o.pre || o.alpha), depthWrite: o.zw === undefined ? !(o.add || o.pre || o.alpha) : o.zw, depthTest: o.zt !== false, toneMapped: false });
    if (o.add) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
    if (o.pre) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; } return m; };
  K.mesh = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order || 0; return o; };
  K.canvas = (w, h, draw, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.generateMipmaps = o.mip !== false; t.minFilter = t.generateMipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = !!o.pre; t.anisotropy = o.an || 1; if (o.rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  /* a quad as instanced geometry; attrs { name: [size, Float32Array] } */
  K.inst = (attrs, n, quad = [-1, -1, 1, 1], dyn) => { const g = new THREE.InstancedBufferGeometry(), [a, b, c, d] = quad; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([a, b, 0, c, b, 0, c, d, 0, a, d, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const k in attrs) { const at = new THREE.InstancedBufferAttribute(attrs[k][1], attrs[k][0]); if (dyn && dyn.includes(k)) at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); } g.instanceCount = n; g.userData.n = n; return g; };
  /* ---- one mesh out of many small parts: colour and light per vertex. g = [kind, amount, phase, mode]: kind 0 own colour, 1 / 2 song colours, 3 mixed; mode 0 steady, 1 beat, 2 chase, 3 twinkle ---- */
  K.Geo = class { constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; this.m = new THREE.Matrix4(); this.st = []; }
    push(m) { this.st.push(this.m.clone()); this.m.multiply(m); return this; } pop() { this.m = this.st.pop(); return this; }
    at(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { return this.push(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(s, s, s))); }
    add(geo, c, g = [0, 0, 0, 0], m) { const M = m ? this.m.clone().multiply(m) : this.m, N = new THREE.Matrix3().getNormalMatrix(M), v = new V3(), P = geo.attributes.position, Q = geo.attributes.normal, b = this.p.length / 3, col = rgb(c || '#ffffff'); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(...col); this.g.push(...g); }
      if (geo.index) for (const k of geo.index.array) this.i.push(b + k); else for (let i = 0; i < P.count; i++) this.i.push(b + i); geo.dispose(); return this; }
    box(x, y, z, w, h, d, c, g, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), c, g, new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(1, 1, 1))); }
    cyl(x, y, z, r0, r1, h, seg, c, g, rx = 0, rz = 0, open) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg, 1, !!open), c, g, new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new V3(1, 1, 1))); }
    /* thin bar from a to b */
    bar(a, b, r, c, g, seg = 4) { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), l = d.length(); return this.add(new THREE.CylinderGeometry(r, r, l, seg, 1, true), c, g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1))); }
    tube(pts, r, c, g, seg = 40, rad = 5, closed) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), closed), seg, r, rad, closed), c, g); }
    torus(x, y, z, R, r, c, g, seg = 48, ry = 0, rx = 0, arc) { return this.add(new THREE.TorusGeometry(R, r, 5, seg, arc || Math.PI * 2), c, g, new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new V3(1, 1, 1))); }
    /* light truss from a to b (square section s) */
    truss(a, b, s, c = '#3a3f5c') { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), l = d.length(), n = Math.max(1, Math.round(l / (s * 1.6))), q = new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), d.clone().normalize()); this.push(new THREE.Matrix4().compose(A, q, new V3(1, 1, 1))); const h = s / 2, r = s * .055;
      for (const [y, z] of [[h, h], [h, -h], [-h, h], [-h, -h]]) this.box(l / 2, y, z, l, r * 2, r * 2, c); for (let i = 0; i < n; i++) { const x0 = l * i / n, x1 = l * (i + 1) / n, f = i & 1 ? 1 : -1; this.bar([x0, -h * f, h], [x1, h * f, h], r * .7, c, undefined, 3); this.bar([x0, h * f, -h], [x1, -h * f, -h], r * .7, c, undefined, 3); this.bar([x0, h, -h * f], [x1, h, h * f], r * .7, c, undefined, 3); this.bar([x0, -h, h * f], [x1, -h, -h * f], r * .7, c, undefined, 3); } return this.pop(); }
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); const n = new Int8Array(this.n.length); this.n.forEach((v, i) => { n[i] = Math.round(v * 127); }); g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); const c = new Uint8Array(this.c.length); this.c.forEach((v, i) => { c[i] = Math.round(DN.clamp(v, 0, 1) * 255); }); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(this.g), 4)); g.setIndex(this.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); return g; } };
  /* o: sky, ground (ambient colours), key (colour), dir, w1, w2 (how much song colour washes from the left / right), gloss, win (1 = window grid on faces marked kind 9) */
  K.solid = (geo, o = {}) => K.mesh(geo, K.mat({ def: o.win ? { WIN: 1 } : {}, side: o.side, u: { uSky: { value: K.v(o.sky || '#2a3060') }, uGr: { value: K.v(o.ground || '#0a0a18') }, uKey: { value: K.v(o.key || '#6a78b0') }, uDir: { value: new V3(...(o.dir || [.3, .8, .6])).normalize() }, uW: { value: new THREE.Vector4(o.w1 === undefined ? .5 : o.w1, o.w2 === undefined ? .5 : o.w2, o.gloss === undefined ? .5 : o.gloss, o.span || 8) }, uWarm: { value: K.v(o.warm || '#ffc070') } },
    vs: `attribute vec3 aCol; attribute vec4 aG; varying vec3 vC,vN,vP; varying vec4 vG; void main(){ vC=aCol; vG=aG; vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fs: `uniform vec3 uSky,uGr,uKey,uDir,uWarm; uniform vec4 uW; varying vec3 vC,vN,vP; varying vec4 vG;
void main(){ vec3 N=normalize(vN); vec3 D=cameraPosition-vP; float d=length(D); vec3 V=D/d; if(!gl_FrontFacing)N=-N;
 vec3 l=mix(uGr,uSky,N.y*.5+.5); l+=uKey*max(dot(N,uDir),0.);
 float sx=clamp(vP.x/uW.w,-1.,1.); float b=.55+.45*uPulse*uEn;
 vec3 L1=normalize(vec3(-uW.w,3.,3.)-vP), L2=normalize(vec3(uW.w,3.,3.)-vP);
 vec3 a=pal(1.,vC,0.), c=pal(2.,vC,.5);
 l+=a*uW.x*(max(dot(N,L1),0.)*b*(.6-.4*sx)) + c*uW.y*(max(dot(N,L2),0.)*b*(.6+.4*sx));
 float fr=pow(1.-max(dot(N,V),0.),3.);
 vec3 H1=normalize(L1+V),H2=normalize(L2+V); float s1=pow(max(dot(N,H1),0.),40.), s2=pow(max(dot(N,H2),0.),40.);
 float lum=vG.x>8.5?0.:clamp(vG.y*2.,0.,1.); vec3 o=vC*l*(1.-lum) + (1.-lum)*uW.z*(a*s1*uW.x+c*s2*uW.y + fr*mix(a*uW.x,c*uW.y,sx*.5+.5)*.45);
#ifdef WIN
 if(vG.x>8.5){ float hx=abs(N.x)>.5?vP.z:vP.x; vec2 q=vec2(hx/vG.y,vP.y/vG.w); vec2 id=floor(q)+floor(vG.z+.5)*vec2(17.,5.); vec2 f=fract(q); float ks=id.x*1.31+id.y*57.77; float r=h1(ks); float on=step(r,.38+.10*uEn)*step(.12,h1(id.y*3.7+vG.z)); float w=smoothstep(.16,.22,f.x)*smoothstep(.84,.78,f.x)*smoothstep(.22,.28,f.y)*smoothstep(.80,.74,f.y);
  float fw=max(fwidth(q.x),fwidth(q.y)); float aa=1.-smoothstep(.22,.55,fw); vec3 wc=mix(uWarm*(.8+.3*h1(ks+1.7)),vec3(.62,.84,1.),step(.86,h1(ks+4.1))); wc=mix(wc,pal(3.,vC,vG.z),step(.93,h1(ks+8.3))*.9); o*=.72; o+=vec3(.95,.45,.32)*.13*smoothstep(5.,-10.,vP.y); if(N.y<.5) o+=mix(uWarm*.085, wc*on*w*(.45+.65*h1(ks+12.9)), aa); }
 else
#endif
 { vec3 e=pal(vG.x,vC,vG.z)*vG.y*anim(vG.w,vG.z)*1.5; o+=e+vec3(dot(e,vec3(.33)))*.18*step(.6,vG.y); }
 o=mix(o,uFogC,fogF(d)); gl_FragColor=vec4(o*uDim,1.); }` }));
  /* ---- LED visuals: drawn once per picture into a small texture; wall, side screens and the floor's reflection read it ---- */
  K.Visual = class { constructor() { this.rt = new THREE.WebGLRenderTarget(256, 144, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.u = { uA: { value: 0 }, uB: { value: 1 }, uMix: { value: 1 }, uSeed: { value: 0 } };
      this.m = K.mat({ zt: false, zw: false, u: this.u, vs: `varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`, fs: `
uniform float uA,uB,uMix,uSeed; varying vec2 vU;
float n1(float x){float i=floor(x),f=fract(x);return mix(h1(i),h1(i+1.),f*f*(3.-2.*f));}
float star(vec2 p,float n,float m){float a=atan(p.x,p.y);float s=6.2832/n;a=mod(a+s*.5,s)-s*.5;return length(p)*cos(a)*mix(1.,m,abs(a)/(s*.5));}
float heart(vec2 p){p.y+=.18;p.x=abs(p.x);float a=atan(p.x,p.y)/3.1416;float r=length(p);float d=(13.*a-22.*a*a+10.*a*a*a)/(6.-5.*a);return r/max(d,.08)*.5;}
vec3 vis(float m,vec2 u){ vec2 p=(u-.5)*vec2(1.78,1.); float bt=uBeat, fb=fract(bt), step1=floor(bt)+smoothstep(0.,.35,fb); vec3 a=pal(1.,vec3(0.),0.),b=pal(2.,vec3(0.),.45); vec3 dk=mix(a,b,smoothstep(.1,.9,u.x*.6+u.y*.5))*(.07+.13*smoothstep(.75,.0,abs(u.y-.5)*1.6));
 if(m<.5){ float n=28.; float x=abs(p.x)*n/1.78*2.; float i=floor(x),f=fract(x); float h=.10+.62*(.35+.65*uEn)*n1(i*1.7+uT*3.2)*(.55+.45*uPulse)*(1.1-i/n*.8)*(.6+.8*mix(uLv.x,uLv.z,i/n)); float on=step(.14,f)*step(f,.86); float seg=step(.2,fract(abs(p.y)*26.)); float k=on*seg*step(abs(p.y),h*.62); vec3 c=mix(a,b,clamp(abs(p.y)*2.2,0.,1.)); return dk+c*k*(1.-.35*abs(p.y)); }
 if(m<1.5){ float r=length(p),an=atan(p.y,p.x); float s=sin(an*12.+step1*.52); float ray=smoothstep(-.05,.05,s); float ring=smoothstep(.06,.0,abs(fract(r*2.2-bt*.5)-.5)-.08); vec3 c=mix(b*.16,a*.75,ray)*smoothstep(.02,.5,r); return mix(c,mix(a,b,.5+.5*sin(r*5.)),ring*.9*smoothstep(.1,.3,r)); }
 if(m<2.5){ float x=p.x+p.y*.35; float w=x*4.-step1*.5; float i=floor(w),f=fract(w); float k=h1(i+3.); vec3 c=mix(a,b,step(.5,k)); float br=k<.25?.06:.25+.6*h1(i*7.+floor(bt*.5)); float e=smoothstep(0.,.03,f)*smoothstep(1.,.97,f); return c*br*e+vec3(1.)*step(.94,h1(i*3.1))*e*.8; }
 if(m<3.5){ float q=mod(uSeed,3.); float d=q<.5?abs(p.x)+abs(p.y): q<1.5?star(p,5.,1.55)*1.2: heart(p); float l=log(max(d,.02))*1.9-bt*.5; float i=floor(l),f=fract(l); float line=smoothstep(.0,.06,f)*smoothstep(.62,.5,f); vec3 c=mod(i,2.)<.5?a:b; return dk+c*line*(.2+.8*smoothstep(.05,.7,d))*(mod(i,4.)<.5?1.15:.55); }
 if(m<4.5){ vec2 g=vec2(p.x*22.,p.y*22.); g.x+=mod(floor(g.y),2.)*.5; vec2 i=floor(g),f=fract(g)-.5; vec2 c0=(i+.5)/22.; float w=.5+.5*sin(length(c0-vec2(.0,-.2))*9.-bt*3.1416*.5); float r=.06+.40*w*(.6+.4*uPulse); float k=smoothstep(r,r-.10,length(f)); return dk+mix(a,b,clamp(u.x*1.2-.1+.3*sin(c0.y*4.),0.,1.))*k; }
 if(m<5.5){ float hz=-.10; vec3 c; if(p.y<hz){ float z=.16/(hz-p.y); float gx=abs(fract(p.x*z*1.6)-.5),gz=abs(fract(z*1.3+bt*.5)-.5); float l=smoothstep(.44,.5,max(gx,gz)); c=b*.06+b*l*(1.-smoothstep(1.,7.,z)*.7); } else { vec2 s=p-vec2(0.,.10); float r=length(s); float cut=step(.0,s.y+.03)+step(.32,fract(s.y*16.+uT*.4)); float sun=smoothstep(.29,.28,r)*min(cut,1.); c=mix(a,vec3(1.,.88,.3),clamp(s.y*2.+.35,0.,1.))*sun + a*.35*exp(-r*3.) + b*.05; } return c; }
 if(m<6.5){ vec3 c=dk; for(int i=0;i<5;i++){ float k=float(i); float y=.26*sin(p.x*(2.2+k*.5)+uT*(.8+k*.23)+k*1.3)*(.4+.6*uEn)+.10*sin(p.x*7.-bt*1.57+k); float d=abs(p.y-y); c+=mix(a,b,k/4.)*(smoothstep(.035,.0,d)*.8+.10*exp(-d*9.)); } return c; }
 float r=length(p),an=atan(p.y,p.x)/6.2832; float l=log(max(r,.02))*1.2-bt*.5; vec3 c=rain(an+l*.33+uT*.05); float k=smoothstep(-.1,.1,sin(an*6.2832*8.+l*6.2832)); return c*(.25+.7*k)*smoothstep(.03,.4,r); }
void main(){ float w=vU.x+vU.y*.25; float k=uMix*1.35; vec3 c=w<k-.02?vis(uB,vU):vis(uA,vU); c+=vec3(1.)*smoothstep(.05,.0,abs(w-k))*step(uMix,.999)*.7; gl_FragColor=vec4(min(c,1.),1.); }` });
      this.sc = new THREE.Scene(); this.sc.add(K.mesh(new THREE.PlaneGeometry(2, 2), this.m)); this.cam = new THREE.Camera(); U.uVis.value = this.rt.texture; }
    set(n) { const u = this.u; if (u.uB.value === n) return; u.uA.value = u.uB.value; u.uB.value = n; u.uMix.value = 0; } step(dt) { const u = this.u.uMix; if (u.value < 1) u.value = Math.min(1, u.value + dt * 2.2); }
    draw(r) { r.setRenderTarget(this.rt); r.render(this.sc, this.cam); r.setRenderTarget(null); } };
  /* screens: list of { m: Matrix4, w, h, uv:[x0,y0,x1,y1], b: brightness, flat } ; curve bends around y */
  K.screens = (list, o = {}) => { const p = [], uv = [], q = [], ix = []; for (const s of list) { const n = s.seg || 1, b0 = p.length / 3; for (let i = 0; i <= n; i++) for (const y of [0, 1]) { const x = i / n, v = new V3((x - .5) * s.w, (y - .5) * s.h, s.curve ? s.curve * Math.pow((x - .5) * 2, 2) : 0).applyMatrix4(s.m); p.push(v.x, v.y, v.z); const [a, b, c, d] = s.uv || [0, 0, 1, 1]; uv.push(a + (c - a) * x, b + (d - b) * y); q.push(s.b === undefined ? 1 : s.b, s.w * x, s.h * y, s.dot || 9); } for (let i = 0; i < n; i++) { const k = b0 + i * 2; ix.push(k, k + 2, k + 3, k, k + 3, k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(q), 4)); g.setIndex(ix);
    return K.mesh(g, K.mat({ side: THREE.DoubleSide, u: { uVis: U.uVis, uMid: { value: o.mid === undefined ? .55 : o.mid }, uGain: { value: o.gain || 1 } }, vs: `attribute vec4 aQ; varying vec4 vQ; varying vec2 vU; varying float vD; void main(){ vU=uv; vQ=aQ; vec4 w=viewMatrix*modelMatrix*vec4(position,1.); vD=-w.z; gl_Position=projectionMatrix*w; }`,
      fs: `uniform sampler2D uVis; uniform float uMid,uGain; varying vec4 vQ; varying vec2 vU; varying float vD; void main(){ vec3 c=texture2D(uVis,vU).rgb; vec2 g=vQ.yz*vQ.w; vec2 f=fract(g)-.5; float w=max(fwidth(g.x),fwidth(g.y)); float dots=smoothstep(.52,.36,length(f)); c*=mix(dots*1.25+.22,1.,clamp(w*2.4-.2,0.,1.)); float k=mix(uMid,1.,smoothstep(.0,.42,abs(vU.x-.5))); float mod2=.75+.25*uPulse; c*=vQ.x*k*mod2*uGain*(.75+.5*uEn); c+=c*c*.4; vec2 pn=abs(fract(vQ.yz/1.0)-.5); c*=1.-.35*smoothstep(.485,.5,max(pn.x,pn.y))*clamp(1.4-w,0.,1.); c=mix(c,uFogC,fogF(vD)*.7); gl_FragColor=vec4(c*uDim,1.); }` })); };
  /* ---- floor. kind 0 LED tiles, 1 wet roof, 2 arena gloss, 3 wood planks, 4 studio. Shadows, soft reflections of the dancers and of the screen, rings after judgements: all in one shader ---- */
  K.floorU = { uN: { value: 0 }, uD: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uFt: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uDc: { value: Array.from({ length: 18 }, () => new V3(.5, .5, .5)) }, uRing: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 99, 0)) }, uRc: { value: Array.from({ length: 6 }, () => new V3()) }, uMir: { value: 0 } };
  K.floor = (o) => { const g = o.geo || new THREE.PlaneGeometry(o.w || 40, o.d || 40).rotateX(-Math.PI / 2).translate(0, 0, o.z || 0); const wl = o.wall || [-5, 5, .4, 5.6, -7];
    const m = K.mat({ def: { KIND: o.kind || 0 }, u: Object.assign({ uVis: U.uVis, uWall: { value: new THREE.Vector4(wl[0], wl[1], wl[2], wl[3]) }, uWz: { value: wl[4] }, uBase: { value: K.v(o.base || '#0b0b1c') }, uEnvT: { value: K.v(o.envTop || '#05050f') }, uEnvH: { value: K.v(o.envHor || '#1c2050') }, uPad: { value: new THREE.Vector4(...(o.pad || [5, 5, 0, 1])) }, uPt: { value: 0 }, uWg: { value: o.wallGain === undefined ? .9 : o.wallGain }, uSpot: { value: K.v(o.spot || '#8a90c0') }, uPool: { value: o.pool === undefined ? 1 : o.pool } }, K.floorU), zw: true,
      vs: `varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fs: `uniform sampler2D uVis; uniform vec4 uWall,uPad; uniform float uWz,uMir,uPt,uWg,uPool; uniform vec3 uBase,uEnvT,uEnvH,uSpot; uniform int uN; uniform vec4 uD[6],uFt[6],uRing[6]; uniform vec3 uDc[18],uRc[6]; varying vec3 vP;
float bx(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*smoothstep(b+s,b-s,x);}
void main(){ vec3 P=vP; vec3 E=cameraPosition-P; float dist=length(E); vec3 V=E/dist; vec3 R=vec3(-V.x,V.y,-V.z); float vy=max(V.y,.02); float F=.10+.90*pow(1.-vy,3.); vec2 p=P.xz; vec3 em=vec3(0.); vec3 al=uBase; float gl=1.;
 vec2 rp=p; 
#if KIND==0
 vec2 q=p; float inP=step(max(abs(q.x)-uPad.x,abs(q.y-uPad.z)-uPad.y),0.); vec2 t=p; vec2 id=floor(t),f=fract(t)-.5; float aw=max(fwidth(t.x),fwidth(t.y)); vec2 af=abs(f); float e=max(af.x,af.y); float seam=smoothstep(.482-aw,.482,e)*clamp(1.6-aw*2.,0.,1.);
 float tb=floor(uBeat); float r1=h2(id*.137+tb*.071), r0=h2(id*.137+(tb-1.)*.071); vec2 cid=id+.5; float cr=length(cid);
 float a0=mod(id.x+id.y+tb,2.)*(.35+.65*uPulse); float a1=pow(max(0.,1.-abs(fract(cr*.16-uBeat*.25)-.5)*3.2),1.5); float a2=mix(step(.72,r0)*(1.-fract(uBeat)),1.,step(.72,r1)*smoothstep(0.,.25,fract(uBeat))); float a3=pow(max(0.,1.-abs(fract((id.x+id.y)*.083-uBeat*.25)-.5)*3.),2.);
 float k=uPt<.5?a1*.8:uPt<1.5?a2*.75:uPt<2.5?a0:a3; k=mix(k,a3*.7+a1*.5,uFev); float idl=.17+.10*h2(id*.31); vec3 tc=pal(3.,uBase,cr*.09+(uPt>1.5&&uPt<2.5?.25*mod(id.x+id.y,2.):0.)); float dome=1.-.55*smoothstep(.0,.5,length(f)); float calm=.35+.65*smoothstep(.6,3.2,length(p));
 em+=tc*(idl+k*(.40+.60*uEn)*calm)*dome*(1.-seam)*inP; al=mix(uBase*.7,uBase*1.2,inP)*(1.-seam*.7); gl=1.-seam*.6; float bd=max(abs(p.x)-uPad.x,abs(p.y-uPad.z)-uPad.y); em+=pal(3.,uBase,atan(p.y,p.x)*.32)*(smoothstep(.07,.03,abs(bd-.10))*1.3+.16*exp(-abs(bd-.1)*4.)); rp=mix(p,id+.5,inP*.75);
#elif KIND==1
 vec2 t=p/vec2(1.2,1.2); vec2 f=abs(fract(t)-.5); float aw=max(fwidth(t.x),fwidth(t.y)); float seam=smoothstep(.485-aw,.49,max(f.x,f.y))*clamp(1.4-aw*3.,0.,1.); vec2 id=floor(t); float n=h2(id*.17); float wet=smoothstep(.35,.65,.5+.28*sin(p.x*1.3+sin(p.y*1.1)*1.4)+.28*sin(p.y*1.7+cos(p.x*.8)*1.2)); al=uBase*(.8+.4*n)*(1.-.5*seam); gl=mix(.30,1.,wet)*(1.-seam*.5);
 float bd=max(abs(p.x-uPad.z*0.)-uPad.x,abs(p.y-uPad.z)-uPad.y); float r=length(p-vec2(0.,uPad.z)); float ln=smoothstep(.05,.02,abs(r-uPad.x))+.5*smoothstep(.03,.01,abs(r-uPad.x+.25)); float sect=smoothstep(.2,.5,fract(atan(p.y-uPad.z,p.x)/6.2832*3.-uBeat*.125)); em+=pal(3.,uBase,atan(p.y,p.x)*.16)*(ln*(.35+.9*sect)+.20*exp(-abs(r-uPad.x)*3.5)*(.6+.4*uPulse));
#elif KIND==2
 float r=length(p-vec2(0.,uPad.z)); vec2 t=p/1.5; vec2 f=abs(fract(t)-.5); float aw=max(fwidth(t.x),fwidth(t.y)); float seam=smoothstep(.49-aw,.492,max(f.x,f.y))*clamp(1.3-aw*3.,0.,1.); al=uBase*(1.-.6*seam); gl=1.;
 float rr=r*.55-uBeat*.25; float w=pow(max(0.,1.-abs(fract(rr)-.5)*2.6),3.)*(.2+.8*uEn); em+=pal(3.,uBase,r*.1)*w*.62*smoothstep(uPad.x,uPad.x*.7,r)*(.35+.65*smoothstep(.8,3.,r)); float sp=pow(.5+.5*cos(atan(p.y-uPad.z,p.x)*8.+uBeat*.3927),12.)*smoothstep(uPad.x*.70,.8,r)*smoothstep(.2,1.4,r); em+=pal(2.,uBase,.2)*sp*.22*(.3+.7*uEn); float st=abs(fract(atan(p.y-uPad.z,p.x)/6.2832*24.)-.5); em+=pal(2.,uBase,0.)*smoothstep(.06,.0,abs(r-uPad.x*.72))*.9+pal(1.,uBase,.4)*smoothstep(.05,.0,abs(r-uPad.x*.98))*1.2 + pal(1.,uBase,0.)*smoothstep(.08,.03,st)*bx(r,uPad.x*.76,uPad.x*.94,.02)*.6*(.35+.65*uPulse);
#elif KIND==3
 vec2 t=vec2(p.x/.32,p.y/3.2); float row=floor(t.x); t.y+=h1(row)*7.; vec2 f=abs(fract(t)-.5); float aw=fwidth(t.x); float seam=max(smoothstep(.46-aw,.47,f.x),smoothstep(.495,.499,f.y))*clamp(1.4-aw*2.,0.,1.); float n=h2(vec2(row*.13,floor(t.y)*.37)); float gr=.5+.5*sin(p.y*9.+sin(p.x*31.+n*20.)*1.6+n*40.); al=uBase*(.78+.34*n+.07*gr*clamp(1.-aw*2.,0.,1.))*(1.-.45*seam); gl=.30*(1.-seam);
 float r=length(p-vec2(0.,uPad.z)); em+=pal(3.,uBase,atan(p.y,p.x)*.16)*(smoothstep(.045,.02,abs(r-uPad.x))*.9+.10*exp(-abs(r-uPad.x)*4.)*(.6+.4*uPulse));
#else
 float r=length(p); al=uBase; gl=.55; em+=uSpot*.25*exp(-r*r*.10);
#endif
 /* what the floor mirrors: sky or room, the LED wall, the dancers as soft columns */
 vec3 env=mix(uEnvH,uEnvT,smoothstep(0.,.55,R.y));
#if KIND==1
 { float a=atan(R.x,-R.z)*7.+P.x*.06; float hh=R.y*11.; for(int i=0;i<2;i++){ float k=float(i); vec2 u=vec2(a*(1.+k*.6)+k*3.3,hh*(.5+k*.3)); vec2 j=floor(u),f=fract(u)-.5; float q=h2(j*.071+k*.3); float top=.35+.65*h1(j.x*3.7+k); env+=mix(vec3(1.,.70,.36),mix(vec3(.45,.75,1.),pal(3.,uBase,j.x*.2),.45),step(.62,h2(j*.053+.4)))*step(.45,q)*smoothstep(.5,.05,abs(f.x))*smoothstep(.55,.0,abs(f.y))*smoothstep(top,top*.5,R.y*1.6)*1.25; } }
#endif
 if(R.z<-.01){ float tt=(uWz-P.z)/R.z; vec3 h=P+R*tt; float s=.15+tt*.035; float mk=bx(h.x,uWall.x,uWall.y,s)*bx(h.y,uWall.z,uWall.w,s)*step(0.,tt); vec2 uv=vec2((h.x-uWall.x)/(uWall.y-uWall.x),(h.y-uWall.z)/(uWall.w-uWall.z)); env+=textureLod(uVis,clamp(uv,.01,.99),1.5+tt*.16).rgb*mk*uWg*(.6+.4*uEn); }
 float sh=1.; vec3 dc=vec3(0.); float da=0.; vec2 rd=R.xz; float rl=max(length(rd),1e-3); vec2 rn=rd/rl;
 for(int i=0;i<6;i++){ if(i>=uN)break; vec4 D=uD[i]; vec2 to=D.xy-p; float d2=dot(to,to); sh*=1.-.42*exp(-d2*2.6)*D.w; vec4 ft=uFt[i]; vec2 a=p-ft.xy,b=p-ft.zw; a.x*=1.15; b.x*=1.15; sh*=1.-.62*exp(-dot(a,a)*34.)*D.w; sh*=1.-.62*exp(-dot(b,b)*34.)*D.w;
  float al2=dot(to,rn); if(al2>0.){ float off=length(to-rn*al2); float hh=al2/rl*R.y; float w=D.z*(.55+.10*step(1.3,hh))*(1.+hh*.12); float m=smoothstep(w+.16+hh*.10,w-.12,off)*smoothstep(1.85,1.35,hh)*D.w; vec3 c=mix(mix(uDc[i*3+2],uDc[i*3+1],smoothstep(.65,1.05,hh)),uDc[i*3],smoothstep(1.2,1.5,hh)); m*=.85*(1.-hh*.32); dc=mix(dc,c,m); da=max(da,m); } }
 env=mix(env,dc,da*(1.-uMir*.85));
 vec3 key=uSpot*(.30+.5*exp(-dot(p-vec2(0.,.3),p-vec2(0.,.3))*.07));
 float pr=dot(p-uPad.xy*0.-vec2(0.,.2),p-uPad.xy*0.-vec2(0.,.2)); vec3 pool=uSpot*(.16*exp(-pr*.16)+.10*exp(-pr*.03))*(.75+.25*uPulse*uEn)*(.55+.45*gl); vec3 o=al*key*2.2*sh + pool*sh*uPool + em*mix(1.,sh,.75) + env*(F+.10)*gl*mix(1.,sh,.35);
 for(int i=0;i<6;i++){ vec4 g=uRing[i]*vec4(1.,1.,1.,KIND==3?.5:1.); if(g.w<=0.)continue; float d=length(rp-g.xy); float rr=g.z*5.5; float fall=max(0.,1.-g.z*1.35); float w=.16+g.z*.35; float band=exp(-pow((d-rr)/w,2.)); o+=uRc[i]*g.w*fall*(band*1.1+.35*exp(-d*d*.9)*fall*fall); }
 o+=mix(uC1,uC2,.5)*uFlash*.10;
 float fg=fogF(dist); o=mix(o,uFogC,fg); o+=(h2(gl_FragCoord.xy*.01)-.5)/200.; float a=1.-uMir*(1.-fg)*clamp(F*gl*.9+.08,0.,.44); gl_FragColor=vec4(o*uDim,a); }` });
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;   /* drawn first of all solid things, over the mirrored dancers */ const f = K.mesh(g, m, -5); f.userData.floor = m; return f; };
  /* ---- glow points: [x,y,z,size, r,g,b,kind, phase,mode,amount,shape] shape 0 soft, 1 lens star, 2 disc (bokeh), 3 wide haze ---- */
  K.glow = list => { const n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 4); list.forEach((v, i) => { a.set(v.slice(0, 4), i * 4); b.set(v.slice(4, 8), i * 4); c.set(v.slice(8, 12), i * 4); });
    return K.mesh(K.inst({ iP: [4, a], iC: [4, b], iA: [4, c] }, n), K.mat({ add: true, vs: `attribute vec4 iP,iC,iA; varying vec2 vU; varying vec3 vC; varying float vS; void main(){ vU=position.xy; vS=iA.w; vec4 w=viewMatrix*modelMatrix*vec4(iP.xyz,1.); float d=-w.z; float s=max(iP.w,d*uPx*2.2); w.xy+=position.xy*vec2(iA.w>2.5?2.6:1.,1.)*s; vC=pal(iC.w,iC.rgb,iA.x)*iA.z*anim(iA.y,iA.x)*min(1.,iP.w/s*1.5)*(1.-fogF(d)*.8)*smoothstep(.3,1.5,d); gl_Position=projectionMatrix*w; }`,
      fs: `varying vec2 vU; varying vec3 vC; varying float vS; void main(){ float r=length(vU); if(r>1.)discard; float k; if(vS<.5){k=pow(1.-r,2.2)+.8*smoothstep(.22,.0,r);} else if(vS<1.5){ vec2 a=abs(vU); k=pow(1.-r,3.)+.9*smoothstep(.16,.0,r)+.55*max(0.,1.-a.y*26.)*pow(1.-a.x,2.)+.35*max(0.,1.-a.x*30.)*pow(1.-a.y,2.);} else if(vS<2.5){k=smoothstep(1.,.92,r)*(.35+.4*smoothstep(.6,.95,r));} else k=pow(1.-r,2.)*.8; vec3 c=vC*k; c+=vec3(dot(vC,vec3(.33)))*smoothstep(.2,.0,r)*step(vS,1.5)*.9; gl_FragColor=vec4(c*uDim,1.); }` }), 20); };
  /* ---- light beams (moving heads, lasers): camera-facing strips; directions are set by the rig every picture ---- */
  K.Beams = class { constructor(list) { const n = this.n = list.length; this.list = list; this.a = new Float32Array(n * 4); this.b = new Float32Array(n * 4); this.c = new Float32Array(n * 4); this.pan = new Float32Array(n); this.til = new Float32Array(n); this.amt = new Float32Array(n); list.forEach((l, i) => { this.a.set([...l.p, l.w0 || .06], i * 4); this.pan[i] = l.pan || 0; this.til[i] = l.tilt || .4; });
      this.mesh = K.mesh(K.inst({ iP: [4, this.a], iD: [4, this.b], iC: [4, this.c] }, n, [0, -1, 1, 1], ['iD', 'iC']), K.mat({ add: true, side: THREE.DoubleSide, vs: `attribute vec4 iP,iD,iC; varying vec2 vU; varying vec3 vC; varying float vL; void main(){ vU=position.xy; vL=length(iD.xyz); vec3 d=iD.xyz/vL; vec3 p=iP.xyz+iD.xyz*position.x; vec3 e=cameraPosition-p; vec3 s=normalize(cross(d,e)); float w=mix(iP.w,iD.w,position.x); float dd=length(e); w=max(w,dd*uPx*1.1); vC=iC.rgb*iC.a*(.35+.65*length(cross(d,e/dd)))*smoothstep(.5,3.,dd); p+=s*position.y*w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        fs: `varying vec2 vU; varying vec3 vC; varying float vL; void main(){ float x=1.-abs(vU.y); float s=vU.x; float k=x*x*(3.-2.*x); k=k*k*.7+pow(x,8.)*.35; float f=(1.-s)*(1.-s)*(.35+.65/(1.+s*vL*.35)); float dust=.86+.14*sin(s*vL*2.3-uT*.7+vU.y*2.); gl_FragColor=vec4(vC*k*f*dust*uDim,1.); }` }), 18); this.at = [this.mesh.geometry.attributes.iD, this.mesh.geometry.attributes.iC]; }
    /* pat: 0 slow sweep, 1 fan on the beat, 2 gather at the centre, 3 cross, 4 wave */
    step(dt, beat, pat, gain, cols, fev) { const k = 1 - Math.exp(-dt * 7), L = this.list, sm = DN.smooth, bi = Math.floor(beat), bf = sm((beat - bi) * 2.2), bar = Math.floor(beat / 4); for (let i = 0; i < this.n; i++) { const l = L[i], s = l.s || 0, side = s < 0 ? -1 : 1; let p = l.pan || 0, t = l.tilt || .4, on = 1;
        if (l.laser) { const sw = Math.sin(beat * .3927 + (l.g || 0)); p += s * (.55 + .25 * sw); t += .22 * Math.sin(beat * .7854 + (l.g || 0) * 2) ; on = pat === 1 || fev > .3 ? 1 : pat === 3 ? .6 : 0; }
        else if (pat === 0) { p += .35 * Math.sin(beat * .3927 + s * 2.2); t += .16 * Math.sin(beat * .5236 + s * 3.1); on = .55; }
        else if (pat === 1) { const a = (bi & 1) ? 1 : -1, w = a * (2 * bf - 1); p += s * .8 * w; t += .30 * (((i + bi) & 1) ? bf : 1 - bf) - .10; on = 1; }
        else if (pat === 2) { p *= .35; t *= .55; on = .8; } else if (pat === 3) { p += -side * (.5 + .35 * Math.sin(beat * .7854)) * (.3 + Math.abs(s)); t += .12 * Math.sin(beat * 1.5708 + i); on = .85; }
        else { const w = Math.sin(beat * 1.5708 - s * 3.2); t += .35 * w; p += .25 * s; on = .5 + .5 * Math.max(0, w); }
        this.pan[i] += (p - this.pan[i]) * k; this.til[i] += (t - this.til[i]) * k; this.amt[i] += (on * gain * (l.b || 1) - this.amt[i]) * k; const st = Math.sin(this.til[i]), len = l.len || 9, o = i * 4; this.b[o] = st * Math.sin(this.pan[i]) * len; this.b[o + 1] = Math.cos(this.til[i]) * len * (l.up ? 1 : -1); this.b[o + 2] = st * Math.cos(this.pan[i]) * len; this.b[o + 3] = l.w1 || 1.1;
        const ci = l.col === undefined ? (i + (pat === 1 ? bar : 0)) & 1 : l.col, c = cols[ci]; this.c[o] = c.x; this.c[o + 1] = c.y; this.c[o + 2] = c.z; this.c[o + 3] = this.amt[i]; } this.at[0].needsUpdate = this.at[1].needsUpdate = true; } };
  /* ---- crowd: flat figures from a drawn sheet, edges lit in the song's colours. [x,y,z,scale, frame,phase,colour kind,flip] ---- */
  let sheet = null; const people = () => K.canvas(1024, 256, (c, W, H) => { const w = 128, tmp = document.createElement('canvas'); tmp.width = w; tmp.height = H; const t = tmp.getContext('2d'), lim = (x0, y0, x1, y1, x2, y2, a) => { t.lineWidth = a; t.lineCap = t.lineJoin = 'round'; t.beginPath(); t.moveTo(x0, y0); t.lineTo(x1, y1); t.lineTo(x2, y2); t.stroke(); };
    const poses = [[[-26, 60, -34, 14], [26, 60, 36, 18]], [[-30, 96, -14, 116], [26, 60, 38, 10]], [[-28, 64, -10, 20], [28, 64, 10, 20]], [[-34, 110, -30, 146], [34, 110, 24, 84]], [[-28, 56, -44, 20], [28, 56, 42, 22]], [[-30, 58, -22, 12], [32, 112, 28, 146]], [[-30, 100, -8, 92], [30, 100, 8, 88]], [[-24, 58, -20, 10], [24, 58, 16, 12]]];
    poses.forEach((ps, i) => { t.clearRect(0, 0, w, H); t.save(); t.translate(64, 0); t.fillStyle = t.strokeStyle = '#fff'; const hy = 62, r = 14; t.beginPath(); t.ellipse(0, hy, r, r * 1.18, 0, 0, 7); t.fill(); if (i % 2) { t.beginPath(); t.ellipse(0, hy + 6, r + 4, r + 10, 0, 0, 7); t.fill(); if (i === 3) { t.beginPath(); t.arc(12, hy - 14, 8, 0, 7); t.fill(); } } else if (i === 4) { t.beginPath(); t.ellipse(0, hy - 9, r + 6, 6, 0, 0, 7); t.fill(); } t.fillRect(-5, hy + 8, 10, 18);
      t.beginPath(); t.moveTo(-23, 98); t.quadraticCurveTo(-22, 86, -8, 84); t.lineTo(8, 84); t.quadraticCurveTo(22, 86, 23, 98); t.lineTo(20, 150); t.quadraticCurveTo(26, 190, 24, 256); t.lineTo(-24, 256); t.quadraticCurveTo(-26, 190, -20, 150); t.closePath(); t.fill(); for (const [a, b, d, e] of ps) lim(Math.sign(a) * 19, 95, a, b < 90 ? 66 : b, d, e, 9.5); t.restore();
      const rim = document.createElement('canvas'); rim.width = w; rim.height = H; const q = rim.getContext('2d'); q.drawImage(tmp, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#f00'; q.fillRect(0, 0, w, H); q.globalCompositeOperation = 'source-over'; const inn = document.createElement('canvas'); inn.width = w; inn.height = H; const z = inn.getContext('2d'); z.drawImage(tmp, 0, 0); z.globalCompositeOperation = 'source-in'; z.drawImage(tmp, 0, 4); z.drawImage(tmp, 0, 4); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#000'; z.fillRect(0, 0, w, H); q.filter = 'blur(1.2px)'; q.globalCompositeOperation = 'source-atop'; q.drawImage(inn, 0, 0); c.drawImage(rim, i * w, 0); }); });
  K.crowd = (list, o = {}) => { const n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4); list.forEach((v, i) => { a.set(v.slice(0, 4), i * 4); b.set(v.slice(4, 8), i * 4); });
    return K.mesh(K.inst({ iP: [4, a], iA: [4, b] }, n, [-.5, 0, .5, 1]), K.mat({ zw: true, u: { uTex: { value: sheet = sheet || people() }, uBody: { value: K.v(o.body || '#0a0a18') }, uTop: { value: K.v(o.top || '#1a1c38') }, uRim: { value: o.rim === undefined ? 1 : o.rim } }, vs: `attribute vec4 iP,iA; varying vec2 vU; varying vec4 vI; varying float vD; varying float vY; void main(){ vec3 p=iP.xyz; vec3 f=cameraPosition-p; f.y=0.; f=normalize(f); vec3 r=vec3(f.z,0.,-f.x); float b=uBeat*.5+iA.y*.16; float hop=abs(sin(b*6.2832))*(.03+.12*uEn)*(.4+.6*h1(iA.y)); float sw=sin(b*3.1416+iA.y)*.05*position.y; float nr=smoothstep(2.6,3.8,distance(cameraPosition.xz,p.xz)); p+=(r*(position.x*iP.w*.5+sw*iP.w)+vec3(0.,1.,0.)*(position.y*iP.w+hop))*step(.01,nr); if(nr<1.)p.y-=(1.-nr)*1.2; vU=vec2((iA.x+(position.x*(iA.w>.5?-1.:1.)+.5))/8.,position.y); vY=position.y; vI=iA; vec4 w=viewMatrix*vec4(p,1.); vD=-w.z; gl_Position=projectionMatrix*w; }`,
      fs: `uniform sampler2D uTex; uniform vec3 uBody,uTop; uniform float uRim; varying vec2 vU; varying vec4 vI; varying float vD,vY; void main(){ vec4 t=texture2D(uTex,vU); if(t.a<.5)discard; vec3 c=mix(uBody,uTop,vY*vY); c+=pal(vI.z,uTop,vI.y*.1)*smoothstep(.15,.9,t.r)*uRim*(.35+.5*uEn+.25*uPulse)*smoothstep(.2,.8,vY); c=mix(c,uFogC,fogF(vD)); gl_FragColor=vec4(c*uDim,1.); }` })); };
  /* ---- light sticks: [x,y,z,length, phase,kind,swing,bright] ---- */
  K.sticks = list => { const n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4); list.forEach((v, i) => { a.set(v.slice(0, 4), i * 4); b.set(v.slice(4, 8), i * 4); });
    return K.mesh(K.inst({ iP: [4, a], iA: [4, b] }, n, [-1, 0, 1, 1]), K.mat({ add: true, vs: `attribute vec4 iP,iA; varying vec2 vU; varying vec3 vC; varying float vR; void main(){ float an=sin((uBeat*.5+iA.x*.035)*6.2832)*iA.z*(.35+.65*uEn)+(h1(iA.x)-.5)*.35; vec4 w=viewMatrix*vec4(iP.xyz,1.); float d=-w.z; if(d<2.4){gl_Position=vec4(2.,2.,2.,1.);return;} w.y+=abs(cos((uBeat*.5)*6.2832))*.05*uEn; vec2 u=vec2(sin(an),cos(an)); vec2 r=vec2(u.y,-u.x); float l=iP.w; float wd=max(l*.30,d*uPx*1.8); l=max(l*1.25,d*uPx*4.); w.xy+=u*(position.y-.08)*l+r*position.x*wd; vR=wd/l; float wave=.55+.45*sin(iP.x*.35+iP.z*.2-uBeat*1.5708); vC=pal(iA.y,vec3(1.,.95,.8),iP.x*.02)*iA.w*mix(1.,wave*1.5,uFev*.6+.3*uEn)*(.45+.4*uEn+.25*uPulse)*(1.-fogF(d)*.75); vU=position.xy; gl_Position=projectionMatrix*w; }`,
      fs: `varying vec2 vU; varying vec3 vC; varying float vR; void main(){ vec2 p=vec2(vU.x*vR,vU.y); float y=clamp(p.y,.24,.80); float d=length(p-vec2(0.,y)); float r=max(vR*.24,.02); float core=smoothstep(r,r*.4,d); float halo=pow(max(0.,1.-d/max(vR,.18)),2.); gl_FragColor=vec4((vC*(core+halo*.55)+vec3(dot(vC,vec3(.4)))*core*.7)*uDim,1.); }` }), 16); };
  /* ---- neon signs: shapes drawn once with their glow; list of { s: shape 0..7, m: Matrix4 , w, kind, col, phase, mode, amt } ---- */
  let signs = null; const S = [
    c => { c.beginPath(); c.moveTo(0, 34); c.bezierCurveTo(-60, -10, -34, -44, 0, -16); c.bezierCurveTo(34, -44, 60, -10, 0, 34); c.stroke(); },
    c => { c.beginPath(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i & 1 ? 17 : 40; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.stroke(); },
    c => { c.beginPath(); c.arc(0, 0, 36, .9, 5.4); c.stroke(); c.beginPath(); c.arc(16, 0, 27, 1.35, 4.93, false); c.stroke(); },
    c => { c.beginPath(); c.moveTo(-32, -30); c.lineTo(32, -30); c.lineTo(0, 6); c.closePath(); c.moveTo(0, 6); c.lineTo(0, 36); c.moveTo(-16, 37); c.lineTo(16, 37); c.stroke(); c.beginPath(); c.moveTo(-20, -18); c.lineTo(20, -18); c.moveTo(6, -20); c.lineTo(26, -44); c.stroke(); },
    c => { c.beginPath(); c.moveTo(-16, 26); c.lineTo(-16, -30); c.lineTo(28, -38); c.lineTo(28, 18); c.stroke(); for (const [x, y] of [[-25, 28], [19, 20]]) { c.beginPath(); c.ellipse(x, y, 10, 7.5, -.35, 0, 7); c.stroke(); } },
    c => { for (const k of [-24, 0, 24]) { c.beginPath(); c.moveTo(-14 + k, -28); c.lineTo(12 + k, 0); c.lineTo(-14 + k, 28); c.stroke(); } },
    c => { c.beginPath(); c.moveTo(8, -42); c.lineTo(-20, 4); c.lineTo(-1, 4); c.lineTo(-9, 42); c.lineTo(21, -8); c.lineTo(2, -8); c.closePath(); c.stroke(); },
    c => { c.beginPath(); c.arc(0, 0, 38, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 27, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 8, 0, 7); c.stroke(); }];
  K.signs = list => { signs = signs || K.canvas(1024, 512, c => { S.forEach((f, i) => { c.save(); c.translate(128 + i % 4 * 256, 128 + (i >> 2) * 256); c.scale(1.9, 1.9); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.shadowColor = '#f00'; for (const [b, w, a] of [[60, 3, .5], [26, 4, .7], [10, 5, 1]]) { c.shadowBlur = b; c.lineWidth = w; c.globalAlpha = a; f(c); } c.shadowBlur = 3; c.shadowColor = c.strokeStyle = '#ff0'; c.lineWidth = 2.6; c.globalAlpha = 1; f(c); c.restore(); }); });
    const p = [], uv = [], q = [], r = [], ix = []; list.forEach((s, i) => { const u0 = s.s % 4 / 4, v0 = 1 - (s.s >> 2) / 2, h = (s.w || 1) / 2; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = new V3(x * h, y * h, 0).applyMatrix4(s.m); p.push(v.x, v.y, v.z); uv.push(u0 + (x + 1) / 8, v0 - .5 + (y + 1) / 4); q.push(s.kind || 0, s.amt || 1, s.phase || 0, s.mode || 0); r.push(...rgb(s.col || '#ffffff')); } const k = i * 4; ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(q), 4)); g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(r), 3)); g.setIndex(ix);
    return K.mesh(g, K.mat({ add: true, side: THREE.DoubleSide, u: { uTex: { value: signs } }, vs: `attribute vec4 aG; attribute vec3 aCol; varying vec2 vU; varying vec3 vC; void main(){ vU=uv; vec4 w=viewMatrix*modelMatrix*vec4(position,1.); vC=pal(aG.x,aCol,aG.z)*aG.y*(aG.w<.5?1.:anim(aG.w,aG.z))*(1.-fogF(-w.z)*.6); gl_Position=projectionMatrix*w; }`, fs: `uniform sampler2D uTex; varying vec2 vU; varying vec3 vC; void main(){ vec4 t=texture2D(uTex,vU); gl_FragColor=vec4((vC*t.r*t.a*1.25+vec3(.85)*t.g*t.a*min(1.,dot(vC,vec3(1.))))*uDim,1.); }` }), 14); };
  /* ---- sky dome; fs body gets vec3 d (direction) and must set vec3 c ---- */
  K.sky = (body, u) => K.mesh(new THREE.SphereGeometry(150, 24, 16), K.mat({ side: THREE.BackSide, zw: false, u, vs: `varying vec3 vD; void main(){ vD=position; vec4 w=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position=w.xyww; }`, fs: `varying vec3 vD; float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i*.0173),h2((i+vec2(1.,0.))*.0173),f.x),mix(h2((i+vec2(0.,1.))*.0173),h2((i+vec2(1.,1.))*.0173),f.x),f.y);} ${body.pre || ''} void main(){ vec3 d=normalize(vD); vec3 c; ${body.main || body} c+=(h2(gl_FragCoord.xy*.0113)-.5)/160.; gl_FragColor=vec4(c*uDim,1.); }` }), -2);
  /* frees everything below a group (the shared sheets stay) */
  K.free = o => { o.traverse(n => { if (n.geometry) n.geometry.dispose(); for (const m of [].concat(n.material || [])) m.dispose(); }); o.removeFromParent && o.removeFromParent(); };
  K.M = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(1, 1, 1));
})();
/* ==== src/gfx/40-fx.js ==== */
/* Effects: one pool of particles (moved in the shader; the processor only writes a particle once, when it is born), ribbon trails behind hands and feet, rings on the floor. */
(function () {
  'use strict';
  const K = DN.Kit, C = 1024, F = 20, V3 = THREE.Vector3;
  /* sheet cells: 0 soft dot, 1 four-point star, 2 shard, 3 heart, 4 ring, 5 paper, 6 puff, 7 star, 8 diamond, 9 streak, 10 note, 11 bokeh */
  let sheet = null; const draw = () => K.canvas(512, 384, c => { const cell = (i, f) => { c.save(); c.translate(64 + i % 4 * 128, 64 + (i >> 2) * 128); c.fillStyle = c.strokeStyle = '#fff'; f(); c.restore(); }, rad = (r, s) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); s.forEach(([o, a]) => g.addColorStop(o, `rgba(255,255,255,${a})`)); c.fillStyle = g; c.fillRect(-62, -62, 124, 124); };
    const poly = p => { c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };
    cell(0, () => rad(60, [[0, 1], [.12, .9], [.3, .38], [.6, .1], [1, 0]])); cell(1, () => { rad(34, [[0, 1], [.4, .3], [1, 0]]); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -58); c.quadraticCurveTo(4, -4, 58, 0); c.quadraticCurveTo(4, 4, 0, 58); c.quadraticCurveTo(-4, 4, -58, 0); c.quadraticCurveTo(-4, -4, 0, -58); c.fill(); });
    cell(2, () => { poly([[-6, -54], [15, 10], [3, 54], [-14, 6]]); c.globalAlpha = .75; c.fill(); poly([[-6, -54], [15, 10], [-2, 4]]); c.globalAlpha = 1; c.fill(); }); cell(3, () => { c.beginPath(); c.moveTo(0, 48); c.bezierCurveTo(-86, -12, -46, -66, 0, -24); c.bezierCurveTo(46, -66, 86, -12, 0, 48); c.fill(); });
    cell(4, () => rad(60, [[0, 0], [.72, 0], [.84, .9], [.9, 1], [1, 0]])); cell(5, () => { c.fillRect(-24, -40, 48, 80); }); cell(6, () => { c.filter = 'blur(6px)'; for (const [x, y, r] of [[-16, 6, 24], [14, 8, 26], [0, -14, 24], [24, -8, 14]]) { c.globalAlpha = .55; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }); cell(7, () => { poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i & 1 ? 25 : 56; return [Math.cos(a) * r, Math.sin(a) * r]; })); c.lineJoin = 'round'; c.lineWidth = 6; c.stroke(); c.fill(); });
    cell(8, () => { poly([[0, -54], [34, 0], [0, 54], [-34, 0]]); c.fill(); }); cell(9, () => { c.scale(.16, 1); rad(60, [[0, 1], [.5, .5], [1, 0]]); }); cell(10, () => { c.lineWidth = 9; c.beginPath(); c.moveTo(10, 32); c.lineTo(10, -46); c.quadraticCurveTo(16, -22, 38, -14); c.stroke(); c.beginPath(); c.ellipse(-6, 34, 20, 14, -.35, 0, 7); c.fill(); }); cell(11, () => rad(60, [[0, .35], [.8, .45], [.9, .8], [.96, .8], [1, 0]])); });
  DN.Parts = class { constructor() { this.d = new Float32Array(C * F); this.i = 0; this.max = C; this.now = 0; for (let k = 0; k < C; k++) this.d[k * F + 3] = -1e3; const g = K.inst({}, C), b = this.b = new THREE.InstancedInterleavedBuffer(this.d, F, 1); b.setUsage(THREE.DynamicDrawUsage); ['iP', 'iV', 'iC', 'iS', 'iD'].forEach((n, k) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, 4, k * 4)));
      this.u = { uNow: { value: 0 }, uTex: { value: sheet = sheet || draw() } }; this.m = K.mat({ pre: true, side: THREE.DoubleSide, u: this.u, vs: `uniform float uNow; attribute vec4 iP,iV,iC,iS,iD; varying vec2 vU; varying vec4 vC; void main(){ float a=uNow-iP.w; float t=a/iV.w; if(t<0.||t>=1.){gl_Position=vec4(2.,2.,2.,1.);return;} float dr=max(iD.x,.01); float ex=exp(-dr*a); vec3 p=iP.xyz+iV.xyz*(1.-ex)/dr+vec3(0.,-1.,0.)*iS.w*.5*a*a/(1.+dr*a*.6); vec3 ve=iV.xyz*ex-vec3(0.,iS.w*a,0.);
 float s=iS.x*mix(1.,iD.z,t); s*=iD.z>1.?1.:smoothstep(0.,.04,t); vec2 q=position.xy; float cell=floor(iS.y+.5); if(cell==5.) { q.x*=cos(a*(5.+iS.z*.6)+iP.x*9.); p.x+=sin(a*2.+iP.w*50.)*.12; }
 vec4 w=viewMatrix*vec4(p,1.); vec2 r; if(iD.y>0.){ vec2 dv=(viewMatrix*vec4(ve,0.)).xy; float l=length(dv); vec2 dy=l>1e-3?dv/l:vec2(0.,1.); r=vec2(dy.y,-dy.x)*q.x+dy*q.y*(1.+iD.y*min(l,6.)*.4); } else { float an=iP.w*37.+iS.z*a; float c=cos(an),n=sin(an); if(iS.z==0.){c=1.;n=0.;} r=vec2(c*q.x-n*q.y,n*q.x+c*q.y); }
 float ss=max(s,-w.z*uPx*1.2); w.xy+=r*ss; float fo=iD.w>0.?pow(1.-t,iD.w):1.; float near=smoothstep(.25,1.2,-w.z); float tw=cell==1.||cell==7.?.7+.3*sin(a*14.+iP.w*90.):1.; float sh=cell==5.?.62+.38*abs(cos(a*(5.+iS.z*.6)+iP.x*9.)):1.; vC=vec4(iC.rgb*fo*near*tw*sh,iC.a*fo*near); vU=vec2((mod(cell,4.)+position.x*.5+.5)/4.,1.-(floor(cell/4.)+.5-position.y*.5)/3.); gl_Position=projectionMatrix*w; }`,
        fs: `uniform sampler2D uTex; varying vec2 vU; varying vec4 vC; void main(){ float a=texture2D(uTex,vU).a; vec3 c=vC.rgb*a; c+=vec3(dot(c,vec3(.33)))*(1.-vC.a)*a*.55; gl_FragColor=vec4(c*uDim,a*vC.a); }` }); this.mesh = K.mesh(g, this.m, 24); this.lo = C; this.hi = -1; b.onUpload(() => { this.lo = C; this.hi = -1; }); }
    /* cover: 0 = pure light, 1 = solid paper. stretch: along its way */
    add(x, y, z, vx, vy, vz, life, size, cell, col, bright, cover, o = 0) { const k = this.i; this.i = (this.i + 1) % this.max; const d = this.d, b = k * F; d[b] = x; d[b + 1] = y; d[b + 2] = z; d[b + 3] = this.now; d[b + 4] = vx; d[b + 5] = vy; d[b + 6] = vz; d[b + 7] = life; d[b + 8] = col.x * bright; d[b + 9] = col.y * bright; d[b + 10] = col.z * bright; d[b + 11] = cover; d[b + 12] = size; d[b + 13] = cell; d[b + 14] = o.spin === undefined ? (Math.random() - .5) * 8 : o.spin; d[b + 15] = o.g || 0; d[b + 16] = o.drag || 0; d[b + 17] = o.st || 0; d[b + 18] = o.grow === undefined ? .3 : o.grow; d[b + 19] = o.fade === undefined ? 1.2 : o.fade; if (k < this.lo) this.lo = k; if (k > this.hi) this.hi = k; }
    step(dt) { this.now += dt; this.u.uNow.value = this.now; if (this.hi >= this.lo) { this.b.clearUpdateRanges(); this.b.addUpdateRange(this.lo * F, (this.hi - this.lo + 1) * F); this.b.needsUpdate = true; } }
    cap(n) { this.max = n; if (this.i >= n) this.i = 0; } clear() { for (let k = 0; k < C; k++) this.d[k * F + 3] = -1e3; this.lo = 0; this.hi = C - 1; } };
  const white = new V3(1, 1, 1), lemon = K.v('#ffe14a'), grey = K.v('#7a7494'), rnd = (a, b) => a + Math.random() * (b - a), CONF = ['#ff3d8b', '#25e0ff', '#ffe14a', '#58e08a', '#8a6bff', '#ffffff'].map(K.v), O = {}, opt = (g, drag, st, grow, fade, spin) => { O.g = g; O.drag = drag; O.st = st; O.grow = grow; O.fade = fade; O.spin = spin; return O; };
  /* p: Parts, (x, z): feet, h: height of the chest, n: how many as a share of the full number */
  DN.Burst = {
    perfect(p, x, h, z, a, b, n, px) { const m = Math.round((16 + Math.min(px, 6) * 3) * n); for (let i = 0; i < m; i++) { const t = i / m * 6.283 + rnd(-.2, .2), v = rnd(3.2, 5.6), c = i % 3 ? (i & 1 ? a : b) : lemon; p.add(x + Math.cos(t) * .22, h + Math.sin(t) * .25, z - .1, Math.cos(t) * v, Math.sin(t) * v * .9 + .6, rnd(-1.6, 1.4), rnd(.45, .85), rnd(.05, .10), i % 3 === 0 ? 1 : 2, c, 1.5, .1, opt(3.2, 3.6, .5, .15, .5)); } for (let i = 0; i < 8 * n; i++) p.add(x + rnd(-.6, .6), rnd(.1, 1.7), z + rnd(-.3, .3), 0, rnd(.4, 1.1), 0, rnd(.6, 1.1), rnd(.05, .11), 1, i & 1 ? white : lemon, 1.3, 0, opt(0, 1, 0, .3, 1, 0)); p.add(x, h + .12, z - .35, 0, 0, 0, .34, .4, 4, a, .5, 0, opt(0, 0, 0, 2.6, 1.6, 0)); },
    great(p, x, h, z, a, b, n) { const m = Math.round(12 * n); for (let i = 0; i < m; i++) { const t = i / m * 6.283 + rnd(-.2, .2), v = rnd(2.2, 3.8); p.add(x + Math.cos(t) * .2, h + Math.sin(t) * .22, z - .1, Math.cos(t) * v, Math.sin(t) * v + .4, rnd(-1, 1), rnd(.35, .6), rnd(.04, .075), i % 2 ? 2 : 8, i % 3 ? b : white, 1.3, .05, opt(3, 3.6, .3, .2, .6)); } },
    good(p, x, h, z, a, b, n, px, col) { for (let i = 0; i < 6 * n; i++) p.add(x + rnd(-.35, .35), rnd(.4, 1.4), z, rnd(-.4, .4), rnd(.6, 1.3), 0, rnd(.4, .7), rnd(.035, .06), 8, col || b, .8, 0, opt(0, 1.5, 0, .4, 1)); },
    miss(p, x, h, z, a, b, n) { for (let i = 0; i < 5; i++) p.add(x + rnd(-.2, .2), 1.75 + rnd(-.1, .1), z, rnd(-.5, .5), rnd(.15, .55), 0, rnd(.5, .8), rnd(.09, .15), 6, grey, .55, .55, opt(0, 2, 0, 1.7, 1.2, 1)); },
    combo(p, x, h, z, a, b, n, k) { const m = Math.round(26 * n); for (let i = 0; i < m; i++) { const t = i / m * 6.283, c = i % 2 ? a : b; p.add(x + Math.cos(t) * .55, .06, z + Math.sin(t) * .55, Math.cos(t) * 1.1, rnd(3.4, 5.6), Math.sin(t) * 1.1, rnd(.7, 1.15), rnd(.05, .10), i % 4 ? 9 : k >= 100 ? 7 : 1, i % 4 ? c : lemon, 1.5, 0, opt(5.5, 1.1, .7, .3, .9)); } p.add(x, 1.2, z - .4, 0, 0, 0, .5, .45, 4, lemon, .6, 0, opt(0, 0, 0, 2.6, 1.7, 0)); },
    fever(p, x, h, z, a, b, n) { for (let i = 0; i < 60 * n; i++) { const t = rnd(0, 6.283), r = rnd(.3, 3.2); p.add(x + Math.cos(t) * r, .05, z + Math.sin(t) * r, 0, rnd(2, 6), 0, rnd(.8, 1.6), rnd(.05, .12), i % 3 ? 9 : 1, CONF[i % 5], 1.2, 0, opt(1.2, 1, .8, .3, 1)); } },
    confetti(p, x, y, z, dx, dy, dz, n, spread) { for (let i = 0; i < n; i++) p.add(x + rnd(-.2, .2), y, z + rnd(-.2, .2), dx + rnd(-spread, spread), dy * rnd(.6, 1.15), dz + rnd(-spread, spread), rnd(3, 5), rnd(.035, .06), 5, CONF[i % 6], .95, 1, opt(1.5, 1.35, 0, 1, .25, rnd(1, 9))); },
    drop(p, n, w, y, z0, z1) { for (let i = 0; i < n; i++) p.add(rnd(-w, w), y + rnd(-1.6, 1), rnd(z0, z1), rnd(-.4, .4), rnd(-1.6, -.8), rnd(-.3, .3), rnd(3.4, 5.4), rnd(.045, .075), 5, CONF[i % 6], .95, 1, opt(.35, .5, 0, 1, .25, rnd(1, 9))); },
    firework(p, x, y, z, s, n, c, d) { const m = Math.round(46 * n), ph = Math.random() * 3; for (let i = 0; i < m; i++) { const u = 1 - 2 * (i + .5) / m, t = i * 2.39996 + ph, r = Math.sqrt(1 - u * u), v = s * rnd(.86, 1.05) * 2.9; p.add(x, y, z, r * Math.cos(t) * v, u * v, r * Math.sin(t) * v, rnd(1.1, 1.7), s * .055, i % 5 ? 0 : 1, i % 2 ? c : d, 1.6, 0, opt(1.1, 1.9, 1.1, .5, .9)); } p.add(x, y, z, 0, 0, 0, .3, s * .4, 0, white, 1, 0, opt(0, 0, 0, 2, 1.5, 0)); },
    jet(p, x, y, z, c, n) { for (let i = 0; i < n; i++) p.add(x + rnd(-.08, .08), y, z + rnd(-.08, .08), rnd(-.35, .35), rnd(6.5, 10), rnd(-.35, .35), rnd(.5, .95), rnd(.05, .12), i % 4 ? 9 : 0, i % 3 ? c : white, 1.1, 0, opt(9, .8, .6, .4, .8)); },
    spark(p, x, y, z, c, s) { p.add(x, y, z, rnd(-.3, .3), rnd(.2, .8), rnd(-.3, .3), rnd(.5, .9), s || .04, 1, c, 1, 0, opt(0, 1, 0, .2, 1, 0)); } };
  /* ribbons behind hands and feet: up to 6 dancers x 4 limbs, each with N past places */
  const N = 14, R = 24; DN.Trails = class { constructor() { this.h = new Float32Array(R * N * 3); this.p = new Float32Array(R * N * 2 * 3); this.on = new Float32Array(R); this.set = new Uint8Array(R); this.acc = 0; const a = new Float32Array(R * N * 2 * 4), ix = []; for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) for (let s = 0; s < 2; s++) { const k = (r * N + i) * 2 + s, o = k * 4; a[o] = i / (N - 1); a[o + 1] = s * 2 - 1; a[o + 2] = r; a[o + 3] = r % 4 < 2 ? 1 : .6; if (s === 0 && i < N - 1) ix.push(k, k + 1, k + 3, k, k + 3, k + 2); }
      const g = this.g = new THREE.BufferGeometry(); this.at = new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.at); g.setAttribute('aA', new THREE.BufferAttribute(a, 4)); g.setIndex(ix); this.u = { uOn: { value: 0 } };
      this.mesh = K.mesh(g, K.mat({ add: true, side: THREE.DoubleSide, u: this.u, vs: `attribute vec4 aA; varying vec4 vA; void main(){ vA=aA; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, fs: `uniform float uOn; varying vec4 vA; void main(){ float k=pow(1.-vA.x,1.9)*smoothstep(-.02,.12,vA.x+.03); float e=1.-abs(vA.y); vec3 c=mix(mix(uC1,uC2,mod(floor(vA.z+.5),2.)),rain(vA.x*.5+uBeat*.125+vA.z*.13),.25+.6*uFev); gl_FragColor=vec4((c*e*e*1.05+vec3(.42)*smoothstep(.6,1.,e)*k)*k*vA.w*uOn*uDim,1.); }` }), 22); this.mesh.visible = false; }
    put(r, x, y, z) { const h = this.h, b = r * N * 3; if (!this.set[r]) { for (let i = 0; i < N; i++) { h[b + i * 3] = x; h[b + i * 3 + 1] = y; h[b + i * 3 + 2] = z; } this.set[r] = 1; } else if (this.shift) { h.copyWithin(b + 3, b, b + (N - 1) * 3); } h[b] = x; h[b + 1] = y; h[b + 2] = z; }
    tick(dt, on) { this.u.uOn.value += ((on ? 1 : 0) - this.u.uOn.value) * Math.min(1, dt * 4); const v = this.u.uOn.value > .01; if (!v && this.mesh.visible) this.set.fill(0); this.mesh.visible = v; this.acc += dt; this.shift = this.acc > .022; if (this.shift) this.acc = 0; return v; }
    build(cam, count) { const h = this.h, p = this.p, e = cam.position; for (let r = 0; r < count * 4; r++) for (let i = 0; i < N; i++) { const b = (r * N + i) * 3, a = i ? b - 3 : b, c = i < N - 1 ? b + 3 : b; let tx = h[a] - h[c], ty = h[a + 1] - h[c + 1], tz = h[a + 2] - h[c + 2]; const x = h[b], y = h[b + 1], z = h[b + 2], ex = e.x - x, ey = e.y - y, ez = e.z - z; let sx = ty * ez - tz * ey, sy = tz * ex - tx * ez, sz = tx * ey - ty * ex; const l = Math.hypot(sx, sy, sz), tl = Math.hypot(tx, ty, tz), w = l > 1e-5 ? .046 * (1 - i / N * .8) * Math.min(1, .25 + i * .35) * Math.min(1, tl * 9) / l : 0; sx *= w; sy *= w; sz *= w; const o = b * 2; p[o] = x - sx; p[o + 1] = y - sy; p[o + 2] = z - sz; p[o + 3] = x + sx; p[o + 4] = y + sy; p[o + 5] = z + sz; } this.g.setDrawRange(0, count * 4 * (N - 1) * 6); this.at.needsUpdate = true; } };
})();
/* ==== src/gfx/42-bloom.js ==== */
/* Soft glow over the finished picture (best quality only): copy, keep what is bright, blur in small sizes, add. Nothing else has to be drawn differently. */
(function () {
  'use strict';
  const K = DN.Kit; DN.Bloom = class { constructor(r) { const s = r.getDrawingBufferSize(new THREE.Vector2()); this.src = new THREE.FramebufferTexture(s.x, s.y); this.src.minFilter = this.src.magFilter = THREE.LinearFilter; this.src.generateMipmaps = false; this.rt = []; let w = s.x, h = s.y; for (let i = 0; i < 5; i++) { w = Math.max(4, Math.ceil(w / (i ? 2 : 4))); h = Math.max(4, Math.ceil(h / (i ? 2 : 4))); this.rt.push(new THREE.WebGLRenderTarget(w, h, { depthBuffer: false })); }
      const vs = `varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`, mk = (fs, add) => K.mat({ vs, fs, add, zt: false, zw: false, u: { uTex: { value: null }, uS: { value: new THREE.Vector2() }, uK: { value: 1 } } });
      this.pick = mk(`uniform sampler2D uTex; uniform vec2 uS; varying vec2 vU; vec3 g(vec2 o){ vec3 c=texture2D(uTex,vU+o*uS).rgb; float m=max(c.r,max(c.g,c.b)); float l=dot(c,vec3(.3,.5,.2)); return min(c,1.)*smoothstep(.62,1.05,m*.65+l*.45); } void main(){ gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.); }`);
      this.down = mk(`uniform sampler2D uTex; uniform vec2 uS; varying vec2 vU; void main(){ vec3 c=texture2D(uTex,vU).rgb*4.; c+=texture2D(uTex,vU+uS).rgb+texture2D(uTex,vU-uS).rgb+texture2D(uTex,vU+vec2(uS.x,-uS.y)).rgb+texture2D(uTex,vU-vec2(uS.x,-uS.y)).rgb; gl_FragColor=vec4(c/8.,1.); }`);
      const up = `uniform sampler2D uTex; uniform vec2 uS; uniform float uK; varying vec2 vU; void main(){ vec3 c=vec3(0.); c+=texture2D(uTex,vU+vec2(uS.x*2.,0.)).rgb+texture2D(uTex,vU-vec2(uS.x*2.,0.)).rgb+texture2D(uTex,vU+vec2(0.,uS.y*2.)).rgb+texture2D(uTex,vU-vec2(0.,uS.y*2.)).rgb; c+=2.*(texture2D(uTex,vU+uS).rgb+texture2D(uTex,vU-uS).rgb+texture2D(uTex,vU+vec2(uS.x,-uS.y)).rgb+texture2D(uTex,vU-vec2(uS.x,-uS.y)).rgb); gl_FragColor=vec4(c/12.*uK,1.); }`; this.up = mk(up, true);
      this.mesh = K.mesh(new THREE.PlaneGeometry(2, 2), this.pick); this.sc = new THREE.Scene(); this.sc.add(this.mesh); this.cam = new THREE.Camera(); }
    pass(r, m, tex, w, h, to, k) { m.uniforms.uTex.value = tex; m.uniforms.uS.value.set(1 / w, 1 / h); m.uniforms.uK.value = k; this.mesh.material = m; r.setRenderTarget(to); r.render(this.sc, this.cam); }
    draw(r, k) { const t = this.rt, n = t.length; r.copyFramebufferToTexture(this.src); this.pass(r, this.pick, this.src, this.src.image.width, this.src.image.height, t[0], 1); for (let i = 1; i < n; i++) this.pass(r, this.down, t[i - 1].texture, t[i - 1].width, t[i - 1].height, t[i], 1); for (let i = n - 1; i > 0; i--) this.pass(r, this.up, t[i].texture, t[i].width * 1.0, t[i].height, t[i - 1], .85); this.pass(r, this.up, t[0].texture, t[0].width, t[0].height, null, .34 * k); r.setRenderTarget(null); }
    free() { this.src.dispose(); for (const t of this.rt) t.dispose(); this.pick.dispose(); this.down.dispose(); this.up.dispose(); this.mesh.geometry.dispose(); } };
})();
/* ==== src/gfx/45-camera.js ==== */
/* Camera: every shot is a direction, a lens and a zoom; the distance is worked out so that the whole cast fills the FREE part of the picture (what the page's panels leave open). */
(function () {
  'use strict';
  const V3 = THREE.Vector3, D = Math.PI / 180, L = DN.lerp;
  /* y yaw, p pitch (+ = from above), z zoom (1 = cast just fits), r roll, f lens (degrees over the whole picture's height); two values = from, to. k: only the player, from this part of the height up (always a hard cut) */
  const S = DN.SHOTS = { wide: { y: [-9, 7], p: [11, 9], z: [1.30, 1.14], f: 44 }, push: { y: [-3, 3], p: [7, 5], z: [1.18, 1.0], f: 40 }, orbl: { y: [-30, -8], p: [8, 5], z: [1.20, 1.10], f: 44 }, orbr: { y: [30, 8], p: [6, 8], z: [1.18, 1.10], f: 44 }, low: { y: [-14, 10], p: [-7, -8], z: [1.12, 1.03], f: 54 }, lowr: { y: [16, -4], p: [-8, -6], z: [1.06, 1.14], f: 54 }, high: { y: [12, -10], p: [25, 13], z: [1.26, 1.10], f: 46 }, tilt: { y: [-20, 14], p: [2, 4], z: [1.18, 1.10], r: [6, -5], f: 48 }, pull: { y: [6, -6], p: [4, 10], z: [1.02, 1.30], f: 42 }, close: { y: [-14, 9], p: [1, 3], z: [1.04, .96], f: 34, k: .5 }, closer: { y: [16, -6], p: [-2, 2], z: [1.0, 1.06], f: 34, k: .56 },
    finish: { y: [-16, 8], p: [-9, -9], z: [1.0, 1.10], f: 56 }, lobby: { y: [-20, -14], p: [1, 3], z: [1.10, 1.10], f: 42 }, wardrobe: { y: [0, 0], p: [4, 4], z: [1.04, 1.04], f: 30 }, result: { y: [-9, 9], p: [-2, 0], z: [1.06, 1.0], f: 44 } };
  const LIST = { intro: ['wide', 'orbl'], verse: ['push', 'close', 'orbl', 'orbr', 'closer', 'pull'], pre: ['orbl', 'push', 'high'], chorus: ['low', 'wide', 'orbr', 'lowr', 'push', 'orbl'], break: ['closer', 'tilt', 'low'], bridge: ['close', 'orbl', 'push'], outro: ['push', 'pull', 'wide'] };
  DN.Cam = class { constructor() { this.c = new THREE.PerspectiveCamera(30, 1, .15, 420); this.pts = new Float32Array(6 * 3); this.n = 0; this.free = [0, 0, 0, 0]; this.want = [0, 0, 0, 0]; this.W = this.H = 100; this.cur = { y: 0, p: 5, z: 1.1, r: 0, f: 44 }; this.a = Object.assign({}, this.cur); this.mix = 1; this.key = ''; this.shake = 0; this.x = 0; this.r = new V3(); this.u = new V3(); this.b = new V3(); this.first = true; this.t = 0; this.max = 1e3; this.lx = 0; }
    size(W, H) { this.W = W; this.H = H; } insets(o, now) { this.want = [o.top || 0, o.right || 0, o.bottom || 0, o.left || 0]; if (now || this.first) this.free = this.want.slice(); this.first = false; }
    /* which shot at this beat: a new one every 16 beats (8 when it is loud), a hard cut only where a section begins */
    pick(sec, beat, k) { const len = sec.e > .75 ? 8 : 16, i = Math.max(0, Math.floor((beat - sec.at) / len)), l = LIST[sec.kind] || LIST.verse, q = (Math.round(sec.at / 8) + i) % l.length, key = sec.at + '/' + i; k.name = l[q]; k.key = key; k.p = DN.clamp((beat - sec.at - i * len) / len, 0, 1); const was = l[(q + l.length - 1) % l.length]; k.cut = i === 0 || !!(S[k.name].k || S[was].k); return k; }
    /* shot: name, key: changes when a new shot begins, p 0..1 through it, how: 'cut' or 'blend' */
    step(dt, name, key, p, cut) { this.t += dt; const s = S[name] || S.push, c = this.cur; if (key !== this.key) { if (cut || !this.key) this.mix = 1; else { Object.assign(this.a, c); this.mix = 0; } this.key = key; } const e = p * p * (3 - 2 * p) * .5 + p * .5, g = (v, d) => v ? L(v[0], v[1], e) : d; if (this.mix < 1) this.mix = Math.min(1, this.mix + dt / 1.1); const m = DN.smooth(this.mix), a = this.a; c.y = L(a.y, g(s.y, 0), m); c.p = L(a.p, g(s.p, 5), m); c.z = L(a.z, g(s.z, 1.1), m); c.r = L(a.r, g(s.r, 0), m); c.f = L(a.f, s.f, m); c.k = s.k || 0; if (this.mix >= 1) Object.assign(a, c); for (let i = 0; i < 4; i++) this.free[i] += (this.want[i] - this.free[i]) * Math.min(1, dt * 7); this.shake *= Math.exp(-dt * 7); }
    /* led by hand: see Show.lead() */
    lead(dt, o) { this.t += dt; const c = this.cur; c.y = o.y || 0; c.p = o.p || 0; c.z = o.z || 1.1; c.r = o.r || 0; c.f = o.f || 34; c.k = 0; this.mix = 1; this.key = 'hand'; this.shake = 0; Object.assign(this.a, c); for (let i = 0; i < 4; i++) this.free[i] += (this.want[i] - this.free[i]) * Math.min(1, dt * 7); }
    /* pts: x, z, height of everybody; side: -1..1 pushes the cast to a side of the free part */
    place(o = {}) { const { cur: c, pts, n, W, H } = this, [ft, fr, fb, fl] = this.free, w = Math.max(60, W - fl - fr), h = Math.max(60, H - ft - fb), as = w / h, cam = this.c; const F = c.f * D * (W / H > 1.7 ? .92 : 1), ty = Math.max(Math.tan(F / 2) * h / H, .10), tx = ty * as, sway = o.still ? 0 : 1;
      const mx = tx * (1 - Math.min(.16, 18 / w)), my = ty * .94; const yaw = c.y * D * (o.turn || 1) + Math.sin(this.t * .43) * .012 * sway, pi = c.p * D + Math.sin(this.t * .57 + 1) * .008 * sway; let D0 = 0, ox = 0, oy = 0, pit = pi; const { r, u, b } = this;
      for (let pass = 0; pass < 3; pass++) { const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pit), cp = Math.cos(pit); b.set(sy * cp, sp, cy * cp); r.set(cy, 0, -sy); u.set(-sy * sp, cp, -cy * sp); let a0 = -1e9, a1 = 1e9, b0 = -1e9, b1 = 1e9; const only = c.k && !o.still ? Math.min(o.me || 0, n - 1) : -1; for (let i = 0; i < n; i++) { if (only >= 0 && i !== only) continue; const x = pts[i * 4], y = pts[i * 4 + 1], z = pts[i * 4 + 2], q = pts[i * 4 + 3]; for (let k = 0; k < 4; k++) { const X = x + (k & 1 ? .46 : -.46) * (o.slim || 1), Y = y + (k & 2 ? q : only >= 0 ? q * c.k : -.05), a = X * r.x + z * r.z, v = X * u.x + Y * u.y + z * u.z, d = X * b.x + Y * b.y + z * b.z; a0 = Math.max(a0, a + mx * d); a1 = Math.min(a1, a - mx * d); b0 = Math.max(b0, v + my * d); b1 = Math.min(b1, v - my * d); } }
        const dx = (a0 - a1) / (2 * mx), dy = (b0 - b1) / (2 * my); D0 = Math.min(Math.max(dx, dy), this.max / c.z); ox = (a0 + a1) / 2; oy = (b0 + b1) / 2; const y = oy * u.y + b.y * D0 * c.z; if (y < .32 && pass < 2) pit += Math.asin(DN.clamp((.32 - y) / (D0 * c.z), -.9, .9)); else break; }
      const d = D0 * (1 + (c.z - 1) * (o.still ? 1 : DN.clamp(h / 520, .45, 1))); this.d = d; if (o.side) ox -= o.side * tx * d * .55; const sk = this.shake; cam.position.set(r.x * ox + u.x * oy + b.x * d, Math.max(.2, r.y * ox + u.y * oy + b.y * d), r.z * ox + u.z * oy + b.z * d); const T = this.b; T.multiplyScalar(-1).add(cam.position); cam.up.set(0, 1, 0); cam.lookAt(T); if (c.r) cam.rotateZ(c.r * D); if (sk > .002) { cam.position.y += Math.sin(this.t * 55) * sk * .03; cam.position.x += Math.sin(this.t * 47) * sk * .02; }
      cam.fov = 2 * Math.atan(ty * (1 - sk * .02)) / D; cam.aspect = as; const v = cam.view || (cam.view = {}); v.enabled = true; v.fullWidth = w; v.fullHeight = h; v.offsetX = -fl; v.offsetY = -ft; v.width = W; v.height = H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.ty = ty; this.h = h; return cam; } };
  DN.Cam.prototype.put = function (i, x, y, z, h) { if (this.pts.length < 32) this.pts = new Float32Array(32); const p = this.pts; p[i * 4] = x; p[i * 4 + 1] = y; p[i * 4 + 2] = z; p[i * 4 + 3] = h; };
})();
/* ==== src/gfx/50-scenes.js ==== */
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
    for (let i = 0; i < 92; i++) { const s = i & 1 ? 1 : -1; man(s * (6.1 + Math.pow(r(), 1.3) * 2.7), 0, -5.4 + r() * 10.5, 1.55 + r() * .3); } for (let i = 0; i < 46; i++) { const s = i & 1 ? 1 : -1; man(s * (9.7 + r() * .9), 3.4, -7 + r() * 14, 1.55 + r() * .3); } mix(r, pe); mix(r, st); const crowd = K.crowd(pe, { body: '#090914', top: '#20224a' }), sticks = K.sticks(st);
    const floor = K.floor({ kind: 0, w: 32, d: 34, z: 3, wall: [-4.8, 4.8, 1.05, 6.45, -8.6], pad: [5, 5, -.5], base: '#0c0d20', envTop: '#06060f', envHor: '#191b40', spot: '#8d92d0', pool: 1.0 });
    for (let i = 0; i < 5; i++) glow.push([-8 + i * 4, .5, -7.4, 3.2, 1, 1, 1, i & 1 ? 1 : 2, i * .2, 0, .09, 3]);
    g.add(K.solid(q.done(), { sky: '#222752', ground: '#0a0a18', key: '#39406e', w1: .55, w2: .55, gloss: .8, span: 9 }), crowd, floor, K.glow(glow), beams.mesh, sticks);
    return { group: g, floor, beams, thin: [[crowd, .35, .75, 1], [sticks, .5, 1, 1]], fog: ['#0a0a1e', .022], room: 13.5, light: { key: '#fff4ee', fill: '#c3b8f4', rim: 1.1, dir: [.35, .75, .8] }, vis: { home: [3, 1], intro: [6, 4], verse: [2, 0], pre: [4, 3], chorus: [1, 3, 5], break: [3, 0], bridge: [6], outro: [4, 6] }, gain: 1, lobby: { y: -17 } };
  });
})();
/* ==== src/gfx/52-rooftop.js ==== */
/* Rooftop at night: skyline with lit windows, neon shapes, string lights, moon, wet floor. Its own colours: deep teal blue against warm lamps. */
(function () {
  'use strict';
  const K = DN.Kit, V3 = THREE.Vector3, M = K.M, { reg, mix } = DN.Stage;
  /* a chain of lamps hanging between two points */
  const chain = DN.Stage.chain = (q, glow, a, b, sag, n, cols, size) => { const pt = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]; for (let i = 0; i < 12; i++) q.bar(pt(i / 12), pt((i + 1) / 12), .012, '#20242e', undefined, 3); for (let i = 1; i < n; i++) { const p = pt(i / n), c = K.rgb(cols[i % cols.length]); q.add(new THREE.IcosahedronGeometry(.045, 0), cols[i % cols.length], [0, 1.1, 0, 0], new THREE.Matrix4().makeTranslation(p[0], p[1] - .07, p[2])); glow.push([p[0], p[1] - .07, p[2], size || .30, c[0], c[1], c[2], 0, i * .17, i % 5 ? 0 : 3, .75, 0]); } };
  const plant = DN.Stage.plant = (q, x, z, h, r) => { q.box(x, .28, z, .7, .56, .7, '#3a3f55'); q.box(x, .57, z, .62, .03, .62, '#1c1712'); for (let i = 0; i < 16; i++) { const a = i * 2.4, t = .25 + r() * .55, l = h * (.6 + r() * .5); q.push(M(x, .55, z, a, 0, 0)); const s = [[0, 0, 0], [.05, l * .5, t * .35], [-.05, l * .5, t * .35], [0, l, t]], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...s[0], ...s[1], ...s[2], ...s[2], ...s[1], ...s[3]]), 3)); g.computeVertexNormals(); q.add(g, i % 3 ? '#1f6b52' : '#2f8d62'); q.pop(); } };

  reg('rooftop', '城市天台', 'City Rooftop', 0, () => {
    const g = new THREE.Group(), r = DN.rng('roof7'), q = new K.Geo(), glow = [], sg = [], T = '#3a4358', W = ['#ffd08a', '#ffc070', '#ffe0a8'];
    // skyline: rings of towers all round, more and taller behind the dancers; the near ones carry signs
    const tower = (x, z, w, d, top, c, tr) => { const y0 = -26, wy = .85 + r() * .5, wx = .62 + r() * .7, sd = Math.floor(r() * 90); q.box(x, (top + y0) / 2, z, w, top - y0, d, c, [9, wx, sd, wy]); q.box(x, top + .1, z, w * 1.02, .25, d * 1.02, c); if (tr > .55) q.box(x, top + 1, z, w * .5, 2, d * .5, c); if (tr > .8) { q.cyl(x, top + 5, z, .12, .03, 8, 4, '#556'); glow.push([x, top + 9.2, z, 1.6, 1, .25, .25, 0, r(), 3, .9, 0]); } else if (tr < .16) { q.box(x, top + .3, z, w * 1.04, .14, d * 1.04, '#fff', [r() < .5 ? 1 : 2, .9, r(), 0]); } };
    for (let i = 0; i < 26; i++) { const a = -Math.PI * (.02 + .96 * (i + r() * .5) / 26), R = 24 + r() * 9, w = 5 + r() * 4, mid = Math.abs(Math.cos(a)); tower(Math.cos(a) * R, Math.sin(a) * R, w, 5 + r() * 4, -6 + r() * 5 + (r() < .22 ? 4 + r() * 5 : 0), ['#15304c', '#1a3756', '#223358'][i % 3], r()); }
    for (let i = 0; i < 34; i++) { const a = -Math.PI * (-.08 + 1.16 * (i + r() * .6) / 34), R = 44 + r() * 16; tower(Math.cos(a) * R, Math.sin(a) * R, 6 + r() * 6, 7, -1 + r() * 11, ['#1b3d5e', '#234668', '#2b3f66'][i % 3], r()); } for (let i = 0; i < 30; i++) { const a = -Math.PI * (i + r()) / 30, R = 76 + r() * 20; tower(Math.cos(a) * R, Math.sin(a) * R, 8 + r() * 9, 8, 3 + r() * 20, '#2c5678', r()); }
    // the roof itself
    q.box(0, -.2, -9.1, 26, .4, .6, '#2b3448'); for (const z of [-9]) { q.box(0, .35, z, 26, .7, .35, '#3b465e'); q.box(0, .73, z, 26.1, .06, .45, '#57637e'); q.box(0, .66, z + .2, 26, .035, .03, '#fff', [3, 1.1, 0, 0]); } for (const s of [-1, 1]) { q.box(s * 11.6, .35, 1, .35, .7, 20, '#3b465e'); q.box(s * 11.6, .73, 1, .45, .06, 20, '#57637e'); q.box(s * 11.4, .66, 1, .03, .035, 20, '#fff', [s < 0 ? 1 : 2, 1.0, 0, 0]); }
    for (let i = 0; i < 9; i++) q.box(-11.2 + i * 2.8, 1.15, -9, .05, .85, .05, '#6b7896'); q.box(0, 1.58, -9, 22.6, .045, .05, '#6b7896'); q.box(0, 1.2, -9, 22.6, .02, .02, '#6b7896');
    // water tank, hut with a door light, air machines, benches
    q.at(-8.4, 0, -6.2); for (const [x, z] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) q.bar([x, 0, z], [x * .85, 2.1, z * .85], .06, '#59657f'); q.cyl(0, 3.05, 0, 1.2, 1.2, 1.9, 18, '#6b4f44'); for (const y of [2.4, 3.0, 3.6]) q.torus(0, y, 0, 1.21, .025, '#2a2430', undefined, 24, 0, Math.PI / 2); q.cyl(0, 4.3, 0, 1.3, .08, .65, 18, '#3f4a63'); q.pop();
    q.at(8.7, 0, -6.0, -.35); q.box(0, 1.35, 0, 3.6, 2.7, 2.6, '#31405c'); q.box(0, 2.78, 0, 3.9, .16, 2.9, '#4a5a7a'); q.box(-.6, 1.0, 1.32, .95, 2.0, .06, '#1b2436'); q.box(-.6, 2.25, 1.36, .5, .14, .1, '#fff0c8', [0, 1.2, 0, 0]); q.box(1.0, 1.5, 1.32, .8, .7, .05, '#ffcf80', [0, .7, 0, 0]); q.pop(); glow.push([8.0, 2.2, -4.5, 1.7, 1, .8, .5, 0, 0, 0, .35, 0]);
    for (const [x, z] of [[-10.2, -2.6], [-10.2, -.8]]) { q.box(x, .55, z, 1.3, 1.1, 1.2, '#64708c'); q.torus(x + .67, .6, z, .38, .035, '#2a3246', undefined, 20, Math.PI / 2); q.cyl(x + .66, .6, z, .34, .34, .04, 16, '#232b3e', undefined, 0, Math.PI / 2); }
    for (const s of [-1, 1]) { q.at(s * 8.6, 0, 1.2, -s * 1.35); q.box(0, .24, 0, 2.5, .3, .8, '#c9d2e6'); q.box(0, .62, -.35, 2.5, .55, .16, '#aab6d0'); for (const k of [-.7, .25, .8]) q.box(k, .55, -.18, .42, .36, .12, k < 0 ? '#ff5d8f' : '#ffc14d', undefined, 0, -.25); q.box(0, .06, 0, 2.4, .04, .7, '#ffd9a0', [0, .8, 0, 0]); q.pop(); }
    for (const [x, z] of [[-5.6, -7.9], [5.4, -7.9], [-3.6, -8.2], [10.4, 3.6], [-10.4, 4], [3.4, -8.2]]) plant(q, x, z, 1.05, r);
    // lamp posts and chains of lamps
    const P = [[-6.6, 4.3, -7.6], [6.4, 4.3, -7.6], [-7.2, 4.0, 3.6], [7.2, 4.0, 3.6], [0, 4.9, -8.4]]; for (const p of P) { q.bar([p[0], 0, p[2]], p, .05, '#7d8aa8', undefined, 6); q.cyl(p[0], .1, p[2], .25, .2, .2, 10, '#39445c'); }
    chain(q, glow, P[0], P[4], .55, 9, W); chain(q, glow, P[4], P[1], .55, 9, W); chain(q, glow, P[0], P[2], .8, 13, W); chain(q, glow, P[1], P[3], .8, 13, W); chain(q, glow, P[4], P[2], 1.0, 16, W); chain(q, glow, P[4], P[3], 1.0, 16, W); chain(q, glow, P[2], P[3], .9, 14, W);
    // neon shapes on frames and towers
    const frame = (x, y, z, ry, w, s, kind, col, ph, mode) => { q.at(x, y, z, ry); q.box(0, 0, -.12, w * .92, w * .92, .1, '#141b2c'); for (const k of [-1, 1]) q.bar([k * w * .36, -w * .46, -.14], [k * w * .36, -y, -.14], .045, '#4b5671'); q.pop(); sg.push({ m: M(x, y, z, ry), s, w: w * 1.18, kind, col, phase: ph, mode, amt: 1.15 }); };
    frame(-3.9, 2.75, -8.9, .12, 1.9, 0, 1, 0, 0, 0); frame(4.3, 2.6, -8.9, -.14, 1.8, 3, 2, 0, .3, 0); frame(-9.6, 3.0, 1.8, 1.2, 1.7, 6, 2, 0, .2, 0); frame(9.9, 2.9, -1.6, -1.25, 1.8, 7, 1, 0, .6, 0);
    for (const [x, y, z, w, s, k, c, md] of [[-13.5, 6.4, -23, 4.6, 1, 0, '#ffd34a', 0], [17.5, 8.6, -25, 5, 4, 0, '#7dffb0', 0], [-25, 10, -27, 6, 2, 2, '', 3], [27, 5, -18, 4.5, 5, 1, '', 2]]) { sg.push({ m: M(x, y, z, Math.atan2(-x, -z) + Math.PI * 0), s, w, kind: k, col: c || '#ffffff', phase: x * .03, mode: md, amt: 1 }); q.push(M(x, y, z - .5, Math.atan2(-x, -z))); q.box(0, 0, -.3, w * .8, w * .8, .3, '#0f1a2c'); q.pop(); }
    const ry = .30; g.add(K.screens([{ m: M(-7.4, 6.6, -21.5, ry), w: 7.6, h: 4.3, uv: [0, 0, 1, 1], b: .85, dot: 5 }], { mid: .9 })); q.box(-7.4 - .1, 6.6, -21.8, 8.0, 4.7, .4, '#0e1626', undefined, ry); for (const k of [-3, 3]) q.bar([-7.4 + k, 4.4, -22], [-7.4 + k, -3, -22], .15, '#33405c');
    // haze of the streets, far lamps
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (i + .5) / 9; glow.push([Math.cos(a) * 60, -4, Math.sin(a) * 60, 17, i & 1 ? 1 : .25, i & 1 ? .55 : .6, i & 1 ? .35 : .8, 0, 0, 0, .20, 3]); } for (let i = 0; i < 26; i++) { const a = -Math.PI * r(), R = 20 + r() * 40, c = r() < .6 ? [1, .7, .35] : [.4, .8, 1]; glow.push([Math.cos(a) * R, -3 + r() * 9, Math.sin(a) * R, .9 + r() * .8, ...c, 0, r(), 3, .30, 0]); }
    const be = []; for (const [x, z, s] of [[-10.6, -8.4, -1], [-6, -8.5, -.5], [6, -8.5, .5], [10.6, -8.4, 1]]) { be.push({ p: [x, .75, z], pan: Math.PI + s * .5, tilt: .30, up: 1, s, len: 26, w0: .10, w1: 2.2, b: .36 }); q.cyl(x, .85, z, .16, .2, .3, 10, '#2a3348'); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) be.push({ p: [s * 7.2, 3.9, 3.4 - i * .25], pan: -s * 2.1, tilt: .85, s: s * (.3 + i * .3), len: 8, w0: .05, w1: .8, b: .42 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) be.push({ p: [s * 25, 9, -34], pan: -s * .7, tilt: 1.35, s: (i - 1.5) / 1.5 * .4, g: s, laser: 1, up: 1, len: 60, w0: .04, w1: .08, b: .8, col: s < 0 ? 0 : 1 }); const beams = new K.Beams(be);
    const pe = [], st = []; for (let i = 0; i < 40; i++) { const s = i & 1 ? 1 : -1, z = -7.8 + r() * 11, x = s * (6.6 + r() * 3.4), k = r() < .5 ? 1 : 2, h = 1.55 + r() * .3, ph = r() * 6; if (Math.abs(x) > 7 && z < -4) continue; pe.push([x, 0, z, h, r.int(8), ph, k, r() < .5 ? 1 : 0]); if (r() < .6) st.push([x + .15, h * .92, z + .05, .3, ph, k, .5, .9]); } mix(r, pe); mix(r, st); const crowd = K.crowd(pe, { body: '#0c1424', top: '#23405f', rim: .9 }), sticks = K.sticks(st);
    const moon = new V3(.36, .285, -1).normalize(), sky = K.sky({ pre: 'uniform vec3 uMoon;', main: `float y=max(d.y,0.); c=mix(vec3(.30,.24,.36),vec3(.07,.19,.33),smoothstep(0.,.16,y)); c=mix(c,vec3(.025,.055,.14),smoothstep(.10,.60,y)); c+=vec3(.55,.24,.16)*exp(-y*13.)*.55; vec2 p=vec2(atan(d.x,-d.z)*3.,d.y*9.); float cl=smoothstep(.42,.85,ns(p*vec2(1.,1.6)+vec2(uT*.02,0.))*.65+ns(p*2.7+vec2(uT*.03,3.))*.35)*smoothstep(.02,.2,y)*smoothstep(.75,.3,y); c+=mix(vec3(.10,.14,.24),mix(uC1,uC2,.5)*.16,.4)*cl*.7;
      vec2 s=vec2(atan(d.x,-d.z)*60.,d.y*70.); vec2 si=floor(s); float sr=h2(si*.013); vec2 so=fract(s)-.5-(vec2(h2(si*.031),h2(si*.047))-.5)*.6; c+=vec3(.8,.9,1.)*step(.965,sr)*smoothstep(.12,.0,length(so))*(.5+.5*sin(uT*1.5+sr*400.))*smoothstep(.12,.45,y)*(1.-cl);
      float m=acos(clamp(dot(d,uMoon),-1.,1.)); vec3 lx=normalize(cross(uMoon,vec3(0.,1.,0.))),ly=cross(lx,uMoon); vec2 mp=vec2(dot(d,lx),dot(d,ly))/.062; float disc=smoothstep(1.02,.97,length(mp)); float cr=.86+.14*ns(mp*2.6+4.)-.16*smoothstep(.45,.75,ns(mp*1.7+9.)); c=mix(c,vec3(.86,.84,.76)*cr*cr*cr,disc); c+=vec3(.75,.85,1.)*(.24*exp(-m*9.)+.10*exp(-m*2.5));` }, { uMoon: { value: moon } });
    const floor = K.floor({ kind: 1, w: 25.6, d: 20, z: .9, wall: [-11, -3.6, 4.4, 8.8, -21.5], wallGain: .8, pad: [3.6, 3.6, -.2], base: '#1f2a44', envTop: '#0b1a34', envHor: '#5a4458', spot: '#a2a8c4', pool: .75 });
    g.add(sky, K.solid(q.done(), { sky: '#4a628e', ground: '#141c30', key: '#8fa6d4', dir: [.4, .5, .5], w1: .30, w2: .30, gloss: .35, span: 11, win: 1 }), crowd, floor, K.signs(sg), K.glow(glow), beams.mesh, sticks);
    return { group: g, floor, beams, sky: [16, 7, 14, -26, 4.2], half: 5, thin: [[crowd, .4, .8, 1], [sticks, .5, 1, 1]], fog: ['#1c3350', .0105], room: 14, light: { key: '#fff0dc', fill: '#b4c4f4', rim: 1.0, dir: [.45, .7, .75] }, vis: { home: [2, 4], intro: [6], verse: [4, 6], pre: [2], chorus: [5, 1, 3], break: [2], bridge: [6], outro: [6] }, gain: .8, lobby: {} };
  });
})();
/* ==== src/gfx/54-arena.js ==== */
/* Arena: round stage in the middle of thousands of light sticks, runway to the main stage with huge screens. Its own colours: midnight blue, white light and gold. */
(function () {
  'use strict';
  const K = DN.Kit, V3 = THREE.Vector3, M = K.M, { reg, mix } = DN.Stage;
  reg('arena', '万人演唱会', 'Arena Live', 1, () => {
    const g = new THREE.Group(), r = DN.rng('arena'), q = new K.Geo(), glow = [], T = '#59628c', GY = -1.75;
    // round stage + runway + main stage
    q.cyl(0, -.12, 0, 5.55, 5.5, .22, 56, '#1b2140', undefined, 0, 0, true); q.cyl(0, GY / 2 - .1, 0, 5.3, 5.3, 1.3, 56, '#0e1226', undefined, 0, 0, true); for (const [y, k, a] of [[-.05, 1, 1.25], [-.42, 2, .8], [-.8, 1, .4]]) q.torus(0, y, 0, y > -.1 ? 5.54 : 5.33, .035, '#fff', [k, a, 0, 1], 80, 0, Math.PI / 2); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; q.box(Math.sin(a) * 5.34, -.75, Math.cos(a) * 5.34, .10, .8, .03, '#fff', [3, .6, i / 10, 2], a); }
    q.box(0, -.75, -11, 3.5, 1.5, 13, '#0e1226'); for (const s of [-1, 1]) { q.box(s * 1.77, -.06, -11.2, .06, .07, 12.4, '#fff', [s < 0 ? 1 : 2, 1.2, 0, 1]); for (let i = 0; i < 8; i++) q.box(s * 1.78, -.6, -5.8 - i * 1.5, .04, .6, .8, '#fff', [3, .35, i * .125, 2]); }
    q.box(0, -.75, -23, 34, 1.5, 11, '#10142a'); q.box(0, -.05, -17.45, 34, .08, .08, '#fff', [3, 1.2, 0, 1]); for (let i = 0; i < 5; i++) q.box(0, .15 + i * .3, -20.5 - i * .55, 13 - i * .8, .3, .6, i & 1 ? '#1a2044' : '#222a56'); for (let i = 0; i < 5; i++) q.box(0, .29 + i * .3, -20.18 - i * .55, 13 - i * .8, .035, .03, '#ffe2a8', [0, .95, i * .2, 2]);
    const sc = [{ m: M(0, 7.0, -26), w: 15, h: 8.4, uv: [0, 0, 1, 1], b: 1, dot: 5 }]; for (const s of [-1, 1]) { sc.push({ m: M(s * 12.2, 6.6, -24.6, -s * .38), w: 7.6, h: 7.6, uv: [.22, 0, .78, 1], b: .85, dot: 5 }, { m: M(s * 18.2, 5.6, -21.6, -s * .75), w: 3.2, h: 9.0, uv: [.4, 0, .6, 1], b: .75, dot: 5 }); } g.add(K.screens(sc, { mid: .8, gain: 1.6 }));
    for (const s of sc) { q.push(s.m); for (const y of [-1, 1]) q.box(0, y * (s.h / 2 + .12), -.1, s.w + .4, .2, .5, '#2a3158'); for (const x of [-1, 1]) q.box(x * (s.w / 2 + .12), 0, -.1, .2, s.h, .5, '#2a3158'); q.pop(); }
    // giant crown of light above the main screen, rig, ring over the round stage
    for (let i = 0; i < 13; i++) { const a = (i - 6) / 6 * 1.15, l = 3.2 + 2.2 * (1 - Math.abs(i - 6) / 6); q.box(Math.sin(a) * (7 + l / 2) * 1.25, 11.6 + Math.cos(a) * (1 + l / 2) - .6, -26.4, .16, l, .1, i & 1 ? '#ffcf6a' : '#fff3dc', [0, 1.0, Math.abs(i - 6) * .12, 2], 0, 0, -a); }
    q.truss([-20, 12.4, -19], [20, 12.4, -19], .9, T); q.truss([-20, 12.8, -10], [20, 12.8, -10], .9, T); for (const x of [-20, 20]) { q.truss([x, -1.5, -19], [x, 12.4, -19], .9, T); q.truss([x, 12.6, -20], [x, 12.6, -9], .9, T); } const R = 5.6, Y = 8.4; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283; q.truss([Math.sin(a) * R, Y, Math.cos(a) * R - 1], [Math.sin(b) * R, Y, Math.cos(b) * R - 1], .42, T); } q.torus(0, Y - .3, -1, R, .05, '#fff', [1, 1.2, 0, 1], 80, 0, Math.PI / 2); q.torus(0, Y - .3, -1, R - .5, .035, '#fff', [2, 1.0, .5, 1], 80, 0, Math.PI / 2); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; q.bar([Math.sin(a) * R, Y, Math.cos(a) * R - 1], [Math.sin(a) * R, Y + 10, Math.cos(a) * R - 1], .025, '#445'); }
    const be = [], head = (x, y, z, o) => { q.box(x, y + .2, z, .34, .2, .3, '#262c4c'); be.push(Object.assign({ p: [x, y - .1, z], w0: .12, w1: 1.5, len: 17 }, o)); glow.push([x, y - .1, z, .55, 1, 1, 1, 3, x * .05, 0, .8, 1]); };
    for (let i = 0; i < 12; i++) { const s = (i - 5.5) / 5.5; head(s * 17, 11.8, -18.6, { s, pan: s * .4, tilt: .55, b: 1.5, col: i % 3 === 1 ? 2 : i & 1 }); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26, x = Math.sin(a) * R, z = Math.cos(a) * R - 1; head(x, Y - .35, z, { s: Math.sin(a), pan: a + Math.PI, tilt: .42, len: 9.5, w0: .08, w1: .95, b: Math.cos(a) > 0 ? .5 : 1.1 }); }
    for (let i = 0; i < 10; i++) { const s = (i - 4.5) / 4.5; be.push({ p: [s * 15, .2, -18], s, pan: s * .3, tilt: .28, up: 1, len: 22, w0: .12, w1: 1.9, b: .9 }); glow.push([s * 15, .2, -17.9, .8, 1, 1, 1, 3, s * .3, 0, .7, 1]); }
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) be.push({ p: [s * 9.2, .6, -18.5], s: (i - 3.5) / 3.5 * .9, g: s * 1.3, pan: s * .15, tilt: 1.28, up: 1, laser: 1, len: 44, w0: .02, w1: .07, b: 1.3, col: s < 0 ? 0 : 1 }); mixL(be); const beams = new K.Beams(be);
    // stands: steps round the hall, far lamps
    for (let k = 0; k < 6; k++) { const R0 = 27 + k * 3.1, y = .2 + k * 1.9; for (let i = 0; i < 26; i++) { const a = -2.35 + 4.7 * (i + .5) / 26, x = Math.sin(a) * R0, z = -Math.cos(a) * R0 + 1; if (z < -24 && Math.abs(x) < 20) continue; q.box(x, y - 1.2, z, R0 * 4.7 / 26 * 1.04, 2.4, 3.0, k & 1 ? '#0e1430' : '#0b1027', undefined, -a); if (k === 2 || k === 5) q.box(x, y + .05, z + 0, R0 * 4.7 / 26 * 1.04, .10, 3.05, '#fff', [k === 2 ? 1 : 2, .55, i * .06, 2], -a); } } for (let i = 0; i < 18; i++) { const a = -2.3 + 4.6 * i / 17, x = Math.sin(a) * 47, z = -Math.cos(a) * 47; if (z < -30 && Math.abs(x) < 16) continue; glow.push([x, 15.5, z, 2.4, 1, .95, .85, 0, i * .3, 0, .55, 1]); }
    for (const s of [-1, 1]) glow.push([s * 14, 1, -19, 10, 1, 1, 1, s < 0 ? 1 : 2, 0, 1, .16, 3]); glow.push([0, 6, -25, 12, 1, 1, 1, 3, 0, 1, .10, 3], [0, -1.2, -16, 13, 1, 1, 1, 3, .4, 1, .12, 3]);
    // audience: figures near the stage, light sticks everywhere
    const pe = [], st = []; const stick = (x, y, z, l, b) => { const k = r(); st.push([x, y, z, l, r() * 6 + x * .1, k < .36 ? 1 : k < .72 ? 2 : k < .95 ? 0 : 3, .5 + r() * .3, b * (.7 + r() * .5)]); };
    for (let i = 0; i < 300; i++) { let x, z; const a = r() * 6.283, R1 = 6.3 + Math.pow(r(), .8) * 6.5; x = Math.sin(a) * R1; z = Math.cos(a) * R1; if (Math.abs(x) < 2.5 && z < 0) continue; const h = 1.6 + r() * .28; pe.push([x, GY, z, h, r.int(8), r() * 6, r() < .5 ? 1 : 2, r() < .5 ? 1 : 0]); if (r() < .75) stick(x + .2, GY + h * .95, z + .03, .36, 1); }
    for (let i = 0; i < 1500; i++) { const x = (r() - .5) * 46, z = -17 + r() * 34; if (Math.hypot(x, z) < 12 || Math.abs(x) < 2.6 && z < 0 || z > 14) continue; stick(x, GY + 1.5 + r() * .5, z, .42, 1); } for (let i = 0; i < 3000; i++) { const k = Math.floor(r() * 6), a = -2.35 + 4.7 * r(), R0 = 26 + k * 3.1 + r() * 2.4, x = Math.sin(a) * R0, z = -Math.cos(a) * R0 + 1; if (z < -22 && Math.abs(x) < 21) continue; stick(x, .2 + k * 1.9 + .9 + r() * .7, z, .55, .95); } mix(r, pe); mix(r, st);
    const crowd = K.crowd(pe, { body: '#080b1a', top: '#1c2450' }), sticks = K.sticks(st), disc = new THREE.CircleGeometry(5.5, 72).rotateX(-Math.PI / 2), run = new THREE.PlaneGeometry(3.5, 13).rotateX(-Math.PI / 2).translate(0, -.004, -11);
    const floor = K.floor({ kind: 2, geo: join(disc, run), wall: [-7.5, 7.5, 2.8, 11.2, -26], wallGain: 1.1, pad: [5.5, 5.5, 0], base: '#111c36', envTop: '#060c1e', envHor: '#1a3360', spot: '#a4a8c8', pool: .8 }), pit = K.mesh(new THREE.PlaneGeometry(110, 110).rotateX(-Math.PI / 2).translate(0, GY, 0), K.mat({ vs: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fs: 'varying vec3 vP; void main(){ float d=length(cameraPosition-vP); float r=length(vP.xz); vec3 c=vec3(.018,.024,.06)+mix(uC1,uC2,.5+.5*sin(vP.x*.12))*(.05+.05*uPulse*uEn)*smoothstep(26.,4.,r); c=mix(c,uFogC,fogF(d)); gl_FragColor=vec4(c*uDim,1.); }' }), -4);
    const sky = K.sky('c=mix(vec3(.035,.05,.13),vec3(.012,.016,.045),smoothstep(-.05,.5,d.y)); c+=mix(uC1,uC2,.5+.5*d.x)*.05*exp(-abs(d.y-.05)*5.)*(.6+.4*uPulse);');
    g.add(sky, pit, K.solid(q.done(), { sky: '#24386e', ground: '#070b1c', key: '#4a6494', w1: .28, w2: .28, gloss: .7, span: 14 }), crowd, floor, K.glow(glow), beams.mesh, sticks);
    const jets = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = Math.PI + s * (.55 + i * .32); jets.push([Math.sin(a) * 5.1, .05, Math.cos(a) * 5.1]); } for (const j of jets) glow.push([j[0], .05, j[2], .3, 1, 1, 1, 3, 0, 0, .5, 0]);
    return { group: g, floor, beams, jets, sky: [15, 6, 11, -21, 3.4], half: 4.6, thin: [[crowd, .4, .75, 1], [sticks, .28, .62, 1]], fog: ['#0a1030', .0098], room: 17, light: { key: '#ffffff', fill: '#b4bef6', rim: 1.25, dir: [.25, .85, .7] }, vis: { home: [1, 5], intro: [6], verse: [4, 2], pre: [6], chorus: [3, 1, 0], break: [2, 3], bridge: [5, 6], outro: [4] }, gain: 1.05, lobby: {} };
    function join(a, b) { const o = new K.Geo(); o.add(a, '#fff'); o.add(b, '#fff'); return o.done(); } function mixL(l) { const h = l.filter(x => !x.laser), z = l.filter(x => x.laser); mix(r, h); l.length = 0; for (let i = 0; i < Math.max(h.length, z.length); i++) { if (h[i * 2]) l.push(h[i * 2]); if (h[i * 2 + 1]) l.push(h[i * 2 + 1]); if (z[i]) l.push(z[i]); } }
  });
})();
/* ==== src/gfx/56-sunset.js ==== */
/* Beach promenade at sunset: the bright one. Orange and rose sky, sea with the sun's path, palms, big wheel, wooden floor. */
(function () {
  'use strict';
  const K = DN.Kit, V3 = THREE.Vector3, M = K.M, { reg, mix, chain, plant } = DN.Stage;
  const tris = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); return g; };
  const palm = (q, x, z, h, lean, r, y0 = 0) => { const top = [x + lean, y0 + h, z + r() * .6], md = [x + lean * .3, y0 + h * .55, z]; q.tube([[x, y0 - .1, z], md, top], .13, '#5a3a3a', undefined, 10, 6); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283 + r() * .3, L = 2.3 + r() * .7, dr = 1.0 + r() * .7, p = [], pt = t => [Math.cos(a) * L * t, Math.sin(t * 2.0) * .75 - dr * t * t * 1.5, Math.sin(a) * L * t]; for (let i = 0; i < 17; i++) { const t = .05 + i / 17 * .95, A = pt(t), B = pt(Math.min(1.05, t + .062)), w = .66 * Math.sin(Math.min(1, t * 1.05 + .12) * 2.75) + .05, E = pt(t + .20); for (const s of [-1, 1]) { const T = [E[0] - Math.sin(a) * w * s, E[1] - w * .42, E[2] + Math.cos(a) * w * s]; p.push(...A, ...(s > 0 ? B : T), ...(s > 0 ? T : B)); } } q.add(tris(p), k % 3 ? '#1f5a52' : '#2f7a58', undefined, new THREE.Matrix4().makeTranslation(...top)); } };
  reg('sunset', '海边落日', 'Sunset Beach', 0, () => {
    const g = new THREE.Group(), r = DN.rng('sun3'), q = new K.Geo(), glow = [], sg = [], W = ['#ffd890', '#ff9a7a', '#fff0c0', '#ff7aa8'];
    q.box(0, -.35, -8.7, 30, .7, .35, '#7a5248'); q.box(0, .02, -8.7, 30, .08, .5, '#c08a62'); for (let i = 0; i < 15; i++) { const x = -14 + i * 2; q.box(x, .5, -8.6, .11, 1.0, .11, '#e8dccf'); q.cyl(x, 1.06, -8.6, .09, .09, .12, 8, '#fff6e8'); } q.box(0, .92, -8.6, 28, .07, .06, '#e8dccf'); q.box(0, .5, -8.6, 28, .04, .04, '#e8dccf');
    palm(q, -7.6, -7.2, 5.6, .9, r); palm(q, -9.4, -4.6, 4.7, -.6, r); palm(q, 8.4, -7.4, 6.0, -1.1, r); palm(q, 10.2, -4.2, 4.8, .8, r); palm(q, 14.5, -11, 6.5, -.8, r, -1); palm(q, -15, -11.5, 6.2, 1.1, r, -1); palm(q, -10.6, 2.6, 5.2, .7, r); palm(q, 10.8, 2.2, 5.4, -.7, r);
    // kiosk with striped roof, umbrellas, boards
    q.at(9.0, 0, -.9, -1.05); q.box(0, .55, 0, 3.0, 1.1, 1.5, '#ff8fa3'); for (let i = 0; i < 6; i++) q.box(-1.25 + i * .5, .55, .77, .25, 1.1, .03, '#fff2e6'); q.box(0, 1.14, .1, 3.2, .08, 1.8, '#fff2e6'); for (const x of [-1.4, 1.4]) q.box(x, 1.9, .6, .08, 1.6, .08, '#fff2e6'); q.box(0, 1.9, -.7, 3.0, 1.6, .06, '#5a3560'); for (let i = 0; i < 8; i++) q.box(-1.4 + i * .4, 2.75, .25, .4, .07, 2.2, i & 1 ? '#fff4e8' : '#ff5d7a', undefined, 0, .22); for (let i = 0; i < 7; i++) q.cyl(-1.1 + i * .36, 1.32, -.4, .06, .05, .28, 7, W[i % 4], [0, .35, 0, 0]); q.box(0, 2.35, .3, 2.6, .05, .05, '#fff0c0', [0, 1.1, 0, 0]); q.pop(); sg.push({ m: M(8.15, 3.75, -.45, -1.05), s: 3, w: 1.9, kind: 1, amt: 1 }); glow.push([8.4, 2.0, -.6, 2.0, 1, .8, .5, 0, 0, 0, .3, 0]);
    for (const [x, z, c] of [[-8.8, -.6, '#ff6a7a'], [-9.6, 5, '#ffb84a']]) { q.bar([x, 0, z], [x + .1, 2.5, z], .035, '#fff2e6', undefined, 6); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, b = (i + 1) / 10 * 6.283; q.add(tris([0, .55, 0, Math.sin(a) * 1.5, 0, Math.cos(a) * 1.5, Math.sin(b) * 1.5, 0, Math.cos(b) * 1.5].slice(0)), i & 1 ? '#fff4e8' : c, undefined, new THREE.Matrix4().makeTranslation(x + .1, 2.1, z)); } q.box(x + .9, .28, z + .4, .7, .1, 1.7, '#fff2e6', undefined, .4); q.box(x + 1.15, .55, z - .4, .7, .1, .8, '#fff2e6', undefined, .4, .9); }
    for (let i = 0; i < 4; i++) q.add(new THREE.SphereGeometry(.5, 10, 8), ['#ff7a5a', '#ffd34a', '#4ad8d0', '#ff8fc0'][i], undefined, new THREE.Matrix4().compose(new V3(-7.5 + i * .34, .95, -6.4 - i * .12), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12, 0, .1 * (i - 1.5))), new V3(.36, 1.9, .08)));
    // big wheel on the pier (far left), boats, hills
    const wx = -19, wy = 6.4, wz = -34, wr = 7.2; q.box(-24, -.4, -34, 26, .5, 4, '#6a3f5a'); for (let i = 0; i < 9; i++) q.box(-36 + i * 3, -1.4, -33, .3, 2, .3, '#4a2c48'); q.torus(wx, wy, wz, wr, .10, '#ffd9b0', [3, .55, 0, 0], 48); q.torus(wx, wy, wz, wr * .8, .06, '#ffd9b0', [3, .4, .5, 0], 48); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = wx + Math.cos(a) * wr, y = wy + Math.sin(a) * wr; q.bar([wx, wy, wz], [x, y, wz], .035, '#ffe0c0', [3, .28, i / 16, 2], 3); q.box(x, y - .55, wz, .8, .8, .8, i & 1 ? '#ff6f8f' : '#ffc86a'); glow.push([x, y, wz + .3, .75, 1, 1, 1, 3, i / 16, 2, .9, 0]); } for (const s of [-1, 1]) q.bar([wx, wy, wz + .5], [wx + s * 3.6, -.4, wz + .5], .16, '#8a5570');
    for (const [x, z, s] of [[7, -44, 1.5], [21, -52, 1.9], [-3.5, -62, 1.3]]) { q.push(M(x, -.9, z, .3).multiply(new THREE.Matrix4().makeScale(s, s, s))); q.box(0, .1, 0, 2.4, .35, .7, '#fff0e0'); q.add(tris([-.1, .4, 0, -.1, 3.4, 0, 1.3, .5, 0]), '#ffe9d6'); q.add(tris([-.2, .4, 0, -1.0, .5, 0, -.2, 2.9, 0]), '#ff9a8a'); q.pop(); }
    const hill = (x0, x1, z, h, c) => { const p = [], n = 22; let py = 0; for (let i = 0; i < n; i++) { const t = (i + 1) / n, y = Math.sin(t * 3.14) * h * (.7 + .3 * Math.sin(t * 13 + z)); const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * t; p.push(a, -1.2, z, b, -1.2, z, b, y - 1.2, z, a, -1.2, z, b, y - 1.2, z, a, py - 1.2, z); py = y; } q.add(tris(p), c); }; hill(22, 100, -100, 13, '#8a4a78'); hill(40, 120, -86, 9, '#6a3a6a'); hill(-120, -46, -96, 12, '#8f4f78');
    const P = [[-6.4, 3.9, -8.0], [6.4, 3.9, -8.0], [-7.4, 3.7, 3.4], [7.4, 3.7, 3.4], [0, 4.4, -8.4]]; for (const p of P) q.bar([p[0], 0, p[2]], p, .05, '#fff2e6', undefined, 6); chain(q, glow, P[0], P[4], .55, 10, W); chain(q, glow, P[4], P[1], .55, 10, W); chain(q, glow, P[0], P[2], .8, 14, W); chain(q, glow, P[1], P[3], .8, 14, W); chain(q, glow, P[4], P[2], .95, 16, W); chain(q, glow, P[4], P[3], .95, 16, W); for (const [x, z] of [[-5.2, -7.9], [5.2, -7.9]]) plant(q, x, z, 1.0, r);
    for (const s of [-1, 1]) { q.at(s * 4.9, 0, -7.2, -s * .3); q.box(0, .7, 0, .85, 1.4, .7, '#33254a'); for (const y of [.42, 1.0]) { q.torus(0, y, .36, .25, .022, '#fff', [s < 0 ? 1 : 2, .9, 0, 1], 20); q.cyl(0, y, .355, .22, .22, .03, 16, '#1d1530', undefined, Math.PI / 2); } q.pop(); }
    const be = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) be.push({ p: [s * (4.4 + i * 1.6), .3, -8.1], pan: s * .2, tilt: .30, up: 1, s: s * (i + 1) / 3, len: 11, w0: .07, w1: 1.0, b: .26 }); const beams = new K.Beams(be);
    const pe = [], st = []; for (let i = 0; i < 38; i++) { const s = i & 1 ? 1 : -1, z = -6.4 + r() * 10, x = s * (6.7 + r() * 3.6), k = r() < .5 ? 1 : 2, h = 1.55 + r() * .28, ph = r() * 6; if (s > 0 && z > -3.4 && z < 1.4) continue; pe.push([x, 0, z, h, r.int(8), ph, k, r() < .5 ? 1 : 0]); if (r() < .5) st.push([x + .15, h * .92, z + .05, .3, ph, k, .5, .8]); } mix(r, pe); const crowd = K.crowd(pe, { body: '#3a2250', top: '#7a4468', rim: .7 }), sticks = K.sticks(st);
    const sun = new V3(.16, .085, -1).normalize(), S = { uSun: { value: sun } }, sky = K.sky({ pre: 'uniform vec3 uSun;', main: `float y=d.y; c=mix(vec3(1.,.66,.36),vec3(1.,.42,.44),smoothstep(-.02,.14,y)); c=mix(c,vec3(.72,.28,.56),smoothstep(.10,.30,y)); c=mix(c,vec3(.30,.20,.54),smoothstep(.26,.60,y)); c=mix(c,vec3(.16,.14,.42),smoothstep(.55,1.,y)); float m=acos(clamp(dot(d,uSun),-1.,1.)); vec2 p=vec2(atan(d.x,-d.z)*2.6,y*13.); float cl=smoothstep(.50,.72,ns(p+vec2(uT*.012,0.))*.6+ns(p*2.3+vec2(uT*.02,5.))*.4)*smoothstep(.05,.16,y)*smoothstep(.85,.35,y); c=mix(c,mix(vec3(1.,.60,.50),vec3(.52,.24,.52),smoothstep(.1,.5,y)),cl*.75); c+=vec3(1.,.72,.40)*cl*exp(-m*4.)*.35;
      float dy=(d.y-uSun.y)/.115; float cut=dy<.15?smoothstep(.10,.16,abs(fract(dy*3.6)-.5)+.16*step(-.0,dy)+(.15-dy)*-.10+.03):1.; c=mix(c,mix(vec3(1.,.55,.38),vec3(1.,.95,.66),smoothstep(-1.,1.,dy)),smoothstep(.118,.114,m)*cut); c+=vec3(1.,.55,.30)*(.42*exp(-m*6.)+.16*exp(-m*2.));` }, S);
    const sea = K.mesh(new THREE.PlaneGeometry(320, 150).rotateX(-Math.PI / 2).translate(0, -1.2, -84), K.mat({ u: S, vs: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fs: `uniform vec3 uSun; varying vec3 vP; float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i*.0173),h2((i+vec2(1.,0.))*.0173),f.x),mix(h2((i+vec2(0.,1.))*.0173),h2((i+vec2(1.,1.))*.0173),f.x),f.y);}
      void main(){ vec3 e=vP-cameraPosition; float d=length(e); float far=smoothstep(8.,130.,d); vec3 c=mix(vec3(.16,.34,.52),vec3(1.,.52,.44),far); vec2 p=vP.xz; float w=ns(p*vec2(.35,1.1)+vec2(uT*.3,uT*.5))*.6+ns(p*vec2(.9,2.6)-vec2(uT*.4,-uT*.7))*.4; c=mix(c,mix(vec3(.95,.45,.52),vec3(1.,.72,.50),far),smoothstep(.48,.72,w)*.55); float ax=abs(e.x/max(-e.z,1.)-uSun.x/-uSun.z*1.); float path=exp(-pow(ax/(.055+.05*(1.-far)),2.)); c+=vec3(1.,.78,.45)*path*(smoothstep(.40,.62,w)*.95+.18); float sh=vP.z+9.5+1.6*sin(p.x*.25+uT*.4)+.5*sin(p.x*.9-uT*.6); c=mix(c,vec3(1.,.92,.88),smoothstep(-5.6,-5.2,sh)*smoothstep(-4.2,-4.9,sh)*.75); gl_FragColor=vec4(c*uDim,1.); }` }), -1), sand = K.mesh(new THREE.PlaneGeometry(120, 6).rotateX(-Math.PI / 2).translate(0, -1.1, -12), K.mat({ vs: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fs: 'varying vec3 vP; void main(){ float a=smoothstep(-14.6,-13.6,vP.z+.7*sin(vP.x*.25+uT*.4)); if(a<.5)discard; vec3 c=mix(vec3(.86,.55,.44),vec3(.98,.74,.55),a*smoothstep(-14.,-11.,vP.z)); gl_FragColor=vec4(c*uDim,1.); }' }), -1);
    const floor = K.floor({ kind: 3, w: 44, d: 26, z: 4.4, wall: [-1, 1, -1, -.9, -60], wallGain: 0, pad: [3.6, 3.6, -.2], base: '#a8674c', envTop: '#5a3a80', envHor: '#ffa070', spot: '#b89a94', pool: .5 });
    g.add(sky, sea, sand, K.solid(q.done(), { sky: '#a878a8', ground: '#5a3050', key: '#ffb48a', dir: [-.2, .55, .5], w1: .10, w2: .10, gloss: .12, span: 11, side: THREE.DoubleSide }), crowd, floor, K.signs(sg), K.glow(glow), beams.mesh, sticks);
    return { group: g, floor, beams, sky: [15, 7, 13, -28, 4.2], half: 5, mirror: 0, bloom: .7, thin: [[crowd, .4, .8, 1], [sticks, .5, 1, 1]], fog: ['#e8787c', .0045], room: 14, light: { key: '#fff2e2', fill: '#f0c8dc', rim: 1.0, rimc: '#ffc27a', dir: [.35, .7, .8], wash: .5 }, vis: { verse: [6] }, gain: .8, lobby: {} };
  });
})();
/* ==== src/gfx/58-sets.js ==== */
/* Two small sets that come and go with a shot: the fitting room (bright, round platform, ring lamp) and the winners' steps. */
(function () {
  'use strict';
  const K = DN.Kit, B = DN.BUILD;
  B._wardrobe = () => { const g = new THREE.Group(), q = new K.Geo(), glow = []; q.cyl(0, .06, 0, 1.12, 1.08, .12, 64, '#cdb8ee', undefined); q.torus(0, .115, 0, 1.09, .018, '#fff', [1, 1.2, 0, 0], 80, 0, Math.PI / 2); q.cyl(0, .02, 0, 1.5, 1.46, .04, 64, '#b79fe0'); q.torus(0, .045, 0, 1.47, .012, '#fff', [2, 1.0, 0, 0], 80, 0, Math.PI / 2);
    q.torus(0, 1.25, -2.1, 1.55, .055, '#ffffff', [0, .9, 0, 0], 96); q.torus(0, 1.25, -2.12, 1.70, .02, '#fff', [1, .9, 0, 0], 96); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.box(s * (2.5 + i * .85), 1.6 + i * .15, -2.9 - i * .25, .5, 3.4, .05, i & 1 ? '#c9b8ff' : '#ffd3ea', [s < 0 ? 1 : 2, .16, 0, 0], 0, 0, -.14); glow.push([0, 1.25, -2.0, 2.5, 1, .95, 1, 0, 0, 0, .16, 0]); for (let i = 0; i < 14; i++) { const r = DN.rng('w' + i); glow.push([(r() - .5) * 7, .3 + r() * 3, -1.4 - r() * 1.4, .05 + r() * .08, 1, 1, 1, 0, r(), 3, .7, i % 2 ? 1 : 2]); }
    const back = K.sky(`float y=d.y; c=mix(vec3(.96,.62,.80),vec3(.56,.46,.92),smoothstep(-.05,.45,y)); c=mix(c,vec3(.38,.34,.84),smoothstep(.35,.9,y)); float a=atan(d.x,-d.z); c=mix(c,mix(uC1,uC2,.5+.5*sin(a*1.2))*.5+.3,.22); c=mix(c,vec3(1.,.86,.93),exp(-a*a*2.2)*exp(-pow((y-.10)*3.5,2.))*.65); float st=smoothstep(.02,.0,abs(fract(a*2.2+y*.5)-.5)-.12); c+=st*.035;`);
    const floor = K.floor({ kind: 4, w: 30, d: 30, wall: [-1, 1, -1, -.9, -60], wallGain: 0, base: '#9c8ccc', envTop: '#8a7ccf', envHor: '#f0a0c8', spot: '#7a6c98' }); g.add(back, K.solid(q.done(), { sky: '#e6dcfa', ground: '#a888d0', key: '#2a2438', w1: .10, w2: .10, gloss: .25, span: 4 }), floor, K.glow(glow)); floor.position.y = -.001; return { group: g, fog: ['#d58fc6', .075], light: { key: '#ffffff', fill: '#efe6ff', rim: .5, rimc: '#ffffff', dir: [.3, .6, 1], wash: .25 } }; };
  B._podium = () => { const g = new THREE.Group(), q = new K.Geo(), step = (x, z, h, w, k, n) => { q.box(x, h / 2, z, w, h, 1.1, '#1c1d38'); q.box(x, h - .02, z, w + .05, .05, 1.15, '#4c4f70'); q.box(x, h + .005, z + .575, w + .05, .045, .03, '#fff', [k, 1.3, 0, 1]); for (const s of [-1, 1]) q.box(x + s * (w / 2 + .01), h / 2, z + .56, .03, h, .03, '#fff', [k, .9, 0, 1]); for (let i = 0; i < n; i++) q.box(x + (i - (n - 1) / 2) * .13, h * .5, z + .565, .055, Math.min(.42, h * .55), .02, '#ffe14a', [0, .9, 0, 0], 0, 0, -.14); }; step(0, 0, .9, 1.15, 3, 1); step(-1.22, .06, .58, 1.12, 1, 2); step(1.22, .1, .34, 1.12, 2, 3); g.add(K.solid(q.done(), { sky: '#5a5c80', ground: '#0c0e22', key: '#7a7c98', w1: .35, w2: .35, gloss: .8, span: 5 })); return { group: g }; };
})();
/* ==== src/gfx/60-show.js ==== */
/* DN.Show: the one 3D picture of the game. Cast, light, camera, effects, quality. See dev/CONTRACT.md */
(function () {
  'use strict';
  const K = DN.Kit, U = K.U, FU = K.floorU, V3 = THREE.Vector3, L = DN.lerp, WHITE = new V3(1, 1, 1), JC = { perfect: K.v('#ffe14a'), great: K.v('#25e0ff'), good: K.v('#58e08a'), bad: K.v('#ff9a3d'), miss: K.v('#6a6488') };
  /* where the cast stands: slot 0 is the player */
  const FORM = { 1: [[0, 0]], 2: [[-.52, .35], [.62, -.15]], 3: [[0, .55], [-1.08, -.15], [1.08, -.15]], 4: [[0, .6], [-1.0, -.05], [1.0, -.05], [1.95, -.7]], 5: [[0, .7], [-.98, 0], [.98, 0], [-1.92, -.7], [1.92, -.7]], 6: [[0, .75], [-.96, .05], [.96, .05], [-1.86, -.6], [1.86, -.6], [2.74, -1.2]] };
  const PODIUM = [[0, .9, 0], [-1.22, .58, .06], [1.22, .34, .1], [-2.42, 0, -.45], [2.42, 0, -.45], [3.3, 0, -.9]];
  const HOME = { at: 0, n: 1e9, kind: 'home', e: .7 }, NOSEC = { at: 0, n: 1e9, kind: 'intro', e: .4 }, LV = { bass: .3, mid: .3, high: .3, all: .3 };
  const hex = (o, c) => { if (c && c.isVector3) return o.copy(c); return o.set(...K.rgb(c)); };

  /* DN.SHOWFX: functions (show, dt, beat, playing) of other parts, called for every picture before the particles move; show.people[i] has x, y, z, h, me and lx = places of the hands and feet (left hand, right hand, left foot, right foot; 3 numbers each) */
  DN.SHOWFX = DN.SHOWFX || [];
  DN.Show = class {
    constructor(canvas) {
      this.canvas = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' }); r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x05050f, 1); r.info.autoReset = false;
      this.world = new THREE.Scene(); this.stage = new THREE.Scene(); this.top = new THREE.Scene(); for (const s of [this.world, this.stage, this.top]) s.matrixAutoUpdate = false;
      this.cam = new DN.Cam(); this.vis = new K.Visual(); this.parts = new DN.Parts(); this.trails = new DN.Trails(); this.top.add(this.trails.mesh, this.parts.mesh); this.people = []; this.sets = {}; this.mode = 'lobby'; this.modeT = 0; this.shotKey = 0; this.pk = {}; this.flashAt = -9; this.now = 0; this.fev = 0; this.feverOn = false; this.ringI = 0; this.hue = [new V3(), new V3(), new V3(1, .93, .82)]; this.c1 = K.v('#ff3d8b'); this.c2 = K.v('#25e0ff'); this.side = null; this.turn = 0; this.fin = -99; this.jobs = []; this.sect = null; this.pat = 0;
      this.li = { key: new V3(1, 1, 1), fill: new V3(.4, .4, .6), rim: new V3(1, .3, .6), dir: new V3(.3, .8, .8) }; const C = THREE.Color; this.lo = { key: new C(), fill: new C(), rim: new C(), dir: this.li.dir }; this.tv = new V3(); this.fkb = { p: new Float32Array(66), q: new Float32Array(88) };
      const gl = r.getContext(), db = gl.getExtension('WEBGL_debug_renderer_info'), nm = db ? String(gl.getParameter(db.UNMASKED_RENDERER_WEBGL)) : ''; this.soft = /swiftshader|llvmpipe|software/i.test(nm); this.phone = matchMedia('(pointer: coarse)').matches; this.auto = true; const strong = /apple gpu|apple a1[4-9]|adreno.*(6[4-9]\d|7[2-9]\d|8\d\d)|mali-g(7[7-9]|[67]1\d|72\d|9\d\d)|immortalis|xclipse/i.test(nm); this.step = this.soft ? 5 : this.phone ? (strong ? 1 : 2) : 0; this.wait = 0; this.still = 0; this.calm = 1; this.hand = null; this.lock = false; this.fps = { n: 0, sum: 0, hold: 2, last: 0, slow: 0, base: 0 };
      this.flip(gl); this.lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.bloom && this.bloom.free(); this.bloom = null; this.apply(); });
      this.apply(); this.resize();
    }
    /* the mirror picture turns left and right round, so front and back of every face must be swapped while it is drawn */
    flip(gl) { const f = gl.frontFace.bind(gl), me = this; this.mir = false; this.ff = gl.CCW; gl.frontFace = m => { me.ff = m; f(me.mir ? (m === gl.CW ? gl.CCW : gl.CW) : m); }; this.setMir = on => { me.mir = on; gl.frontFace(me.ff); }; }

    /* ---- scenes ---- */
    async scene(id) { if (!DN.BUILD[id]) id = 'club'; if (this.cur === id) return; this.cur = id; const s = DN.BUILD[id](); if (this.cur !== id) { K.free(s.group); return; } const old = this.sc; s.group.matrixAutoUpdate = false; this.cam.c.updateMatrixWorld();
      const hold = new THREE.Scene(); hold.add(s.group); await this.ready(hold); if (this.cur !== id) { K.free(s.group); return; } if (old) { this.world.remove(old.group); K.free(old.group); old.free && old.free(); } this.sc = s; this.jobs.length = 0; this.world.add(s.group); U.uFogC.value.set(...K.rgb(s.fog[0])); U.uFogD.value = s.fog[1]; this.cam.max = s.room || 99; this.sect = null; this.thin(); this.look(); await this.ready(this.top); if (!this.warm) { this.warm = 1; setTimeout(() => { if (this.dead) return; for (const n of ['wardrobe', 'podium']) if (!this.sets[n]) { const g = this.set(n).group; this.look(); const h = new THREE.Scene(); h.add(g); const v = g.visible; g.visible = true; this.r.compile(h, this.cam.c); g.visible = v; this.world.add(g); } }, 1800); } }
    /* build all shaders before anything is seen */
    async ready(scene) { try { if (this.r.compileAsync && !this.soft) await this.r.compileAsync(scene, this.cam.c); else this.r.compile(scene, this.cam.c); if (this.lost) return; /* draw one point of it, so that shapes and pictures are on the graphics card too */ const r = this.r; r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.render(scene, this.cam.c); r.setScissorTest(false); } catch (e) { this.r.setScissorTest(false); console.warn(e); } }
    set(n) { if (!this.sets[n]) { this.sets[n] = DN.BUILD['_' + n](); this.world.add(this.sets[n].group); } return this.sets[n]; }
    look() { const w = this.mode === 'wardrobe', p = this.mode === 'result' && this.people.length > 0; if (w) this.set('wardrobe'); if (p) this.set('podium'); for (const k in this.sets) this.sets[k].group.visible = k === 'wardrobe' ? w : p; if (this.sc) this.sc.group.visible = !w; const f = w ? this.sets.wardrobe.fog : this.sc && this.sc.fog; if (f) { U.uFogC.value.set(...K.rgb(f[0])); U.uFogD.value = f[1]; } }

    /* ---- cast ---- */
    cast(list) { for (const p of this.people) this.stage.remove(p.d.group); this.people = (list || []).slice(0, 6).map((e, i) => ({ d: e.dancer, m: e.performer, name: e.name, me: !!e.me, P: DN.pose(), x: 0, y: 0, z: 0, X: 0, Y: 0, Z: 0, flash: 0, fc: new V3(1, 1, 1), lx: new Float32Array(12), h: e.dancer.height || 1.6, i, tag: { x: 0, y: 0, visible: false } })); const me = this.people.findIndex(p => p.me); this.meI = Math.max(0, me); this.people.forEach(p => { this.stage.add(p.d.group); if (p.d.quality) p.d.quality(this.dq()); this.tint(p); }); this.places(true); this.trails.set.fill(0); this.look(); return this.ready(this.stage); }
    /* colours of the soft reflection: hair, top, legs */
    tint(p) { const q = Object.assign({}, p.d.colors || (p.d.asset && p.d.asset.parts) || {}, p.d.parts || {}); p.rc = [q.hair || '#5a3a4a', q.top || '#d8d8e8', q.bottom || q.shoes || '#3a3a60'].map(c => { try { return K.v(typeof c === 'string' ? c : '#888899'); } catch (e) { return K.v('#888899'); } }); }
    places(now) { const n = this.people.length; if (!n) return; const pod = this.mode === 'result', f = FORM[n]; let k = 1; this.people.forEach((p, i) => { if (pod) { const r = this.rank ? this.rank.indexOf(i) : i, s = PODIUM[r < 0 ? i : r]; p.X = s[0]; p.Y = s[1]; p.Z = s[2]; } else { const s = i === this.meI ? f[0] : f[k++], q = n > 3 ? this.nar || 1 : 1; p.X = s[0] * q; p.Y = this.mode === 'wardrobe' ? .12 : 0; p.Z = s[1]; if (this.mode === 'wardrobe') { p.X = i === this.meI ? 0 : 99; p.Z = 0; } } if (now) { p.x = p.X; p.y = p.Y; p.z = p.Z; p.d.group.position.set(p.x, p.y, p.z); p.d.reset && p.d.reset(); } }); }

    /* ---- what the page asks for ---- */
    /* o.side -1..1: push the cast towards the left / right of the free part (lobby); o.rank: list of cast numbers, best first (result) */
    shot(n, o = {}) { const ch = this.mode !== n; this.mode = n; this.modeT = ch ? 0 : this.modeT; this.side = o.side === undefined ? null : o.side; this.rank = o.rank || null; this.shotKey++; this.places(true); if (ch) { this.parts.clear(); this.trails.set.fill(0); this.turn = 0; if (n !== 'play') this.feverOn = false; this.fin = -99; this.jobs.length = 0; this.cam.key = ''; } this.look(); }
    spin(a) { this.turn += a; this.still = 0; }                                   // wardrobe: turn the dancer by hand (radians)
    /* a camera led by hand (photos): { y: yaw, p: pitch (degrees), z: zoom (1 = the cast just fits), r: roll, f: lens in degrees, x, h: push to the side / up in metres }; null = the usual one */
    lead(o) { this.hand = o; this.still = 0; if (!o) this.cam.key = ''; }
    insets(o) { this.cam.insets(o || {}); this.narrow(); }
    narrow() { const w = this.cam.want, a = (this.W - w[1] - w[3]) / Math.max(60, this.H - w[0] - w[2]), n = DN.clamp(a / 1.7, .76, 1); if (Math.abs(n - (this.nar || 1)) > .01) { this.nar = n; this.places(false); } }      // four and more stand closer in a narrow place
    colors(a, b) { hex(this.c1, a); hex(this.c2, b); }
    tag(i) { const p = this.people[i]; if (!p) return { x: 0, y: 0, visible: false }; const v = this.tv, h = p.d.head; if (h && h.isVector3) v.copy(h); else v.set(p.x, p.y + p.h - .12, p.z); v.y += p.h * .165; v.project(this.cam.c); p.tag.x = (v.x * .5 + .5) * this.W; p.tag.y = (.5 - v.y * .5) * this.H; p.tag.visible = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && p.X < 50; return p.tag; }

    /* ---- quality: 0..2, or -1 = by itself. The ladder (LAD) goes down in small steps: size of the picture, then the next lower quality; from step 4 on the picture is drawn 30 times a second, so that the notes above it keep 60 ---- */
    quality(q) { this.auto = q < 0; if (q >= 0) this.step = [5, 2, 0][q]; this.lock = false; this.fps.hold = 1; this.fps.base = 0; this.apply(); }
    get q() { return LAD[this.step][0]; } dq() { return this.q; } get half() { return this.auto && !this.soft && this.step > 3; }
    apply() { const q = this.q; if (this.aq !== q) { this.aq = q; this.parts.cap([260, 560, 1024][q]); for (const p of this.people) if (p.d.quality) p.d.quality(q); this.thin(); if (q < 2 && this.bloom) { this.bloom.free(); this.bloom = null; } } this.resize(true); }
    thin() { const s = this.sc; if (!s) return; for (const [m, a, b, c] of s.thin || []) { const g = m.geometry; g.instanceCount = Math.round(g.userData.n * [a, b, c][this.q]); } if (s.beams) { const g = s.beams.mesh.geometry; g.instanceCount = this.q ? s.beams.n : Math.ceil(s.beams.n * .55); } }
    resize(force) { const c = this.canvas, W = c.clientWidth || c.width || 300, H = c.clientHeight || c.height || 150; if (!force && W === this.W && H === this.H && this.pr0 === devicePixelRatio) return; this.W = W; this.H = H; this.pr0 = devicePixelRatio; const q = this.q, cap = [.62e6, 1.35e6, 3.0e6][q], pr = Math.min(devicePixelRatio || 1, [1, 1.6, 2][q], Math.sqrt(cap / (W * H))) * LAD[this.step][1]; this.pr = pr; this.still = 0; this.r.setPixelRatio(pr); this.r.setSize(W, H, false); this.cam.size(W, H); this.narrow(); if (this.bloom) { this.bloom.free(); this.bloom = null; } }
    /* time between pictures while a song plays: too slow for a while -> one step down */
    watch(playing) { const f = this.fps, n = performance.now(), d = n - f.last; f.last = n; if (!this.auto || this.lock || !playing || d > 250 || d < 1) return; if (f.hold > 0) { f.hold -= d / 1000; f.n = f.sum = f.slow = 0; return; } f.n++; f.sum += d; if (d > 22) f.slow++; if (f.sum < 1500) return; const a = f.sum / f.n, bad = a > 20.5 || f.slow > f.n * .4; f.n = f.sum = f.slow = 0; if (!bad) { f.base = 0; return; }
      if (!f.base) { f.base = a; f.from = this.step; } else if (this.step === 6 && f.from < 6 && Math.abs(a - 33.4) < 1.2 && Math.abs(f.base - 33.4) < 1.6) { this.step = f.from; this.lock = true; this.apply(); return; }   // no gain at all from the smallest picture: the device itself only shows 30 a second, so take the good picture back
      if (this.step < 6) { this.step++; f.hold = 1.2; this.apply(); } }

    /* ---- effects ---- */
    flash(k) { if (this.now - this.flashAt < .36) return; this.flashAt = this.now; this.flashK = k; }      // never more than 3 light changes a second
    ring(x, z, c, s) { const i = this.ringI = (this.ringI + 1) % 6; FU.uRing.value[i].set(x, z, 0, s); FU.uRc.value[i].copy(c); }
    fx(name, i = this.meI, data = {}) { const p = this.people[i] || this.people[0]; if (!p || !this.sc) return; const me = p.i === this.meI, n = (me ? 1 : .4) * [.45, .75, 1][this.q], a = this.hue[0], b = this.hue[1], h = p.y + p.h * .62, ps = this.parts, px = data.px || 1;
      if (JC[name] && name !== 'bad') { DN.Burst[name](ps, p.x, h, p.z, a, b, n, px, JC.good); if (name !== 'miss') { p.fc.copy(name === 'perfect' ? (px & 1 ? JC.perfect : a) : JC[name]); p.flash = name === 'perfect' ? 1 : name === 'great' ? .65 : .3; if (name !== 'good') { this.tv.copy(name === 'perfect' ? a : b); this.ring(p.x, p.z, this.tv, me ? name === 'perfect' ? 1 : .55 : .3); } if (me && name === 'perfect') { this.flash(.55 + Math.min(px, 6) * .07); this.cam.shake = Math.max(this.cam.shake, .25); } } }
      else if (name === 'bad') { p.fc.copy(JC.bad); p.flash = .2; }
      else if (name === 'combo') { DN.Burst.combo(ps, p.x, h, p.z, a, b, n * 1.2, data.n || data.combo || 50); this.ring(p.x, p.z, JC.perfect, 1.1); this.flash(.8); if (this.sc.jets) this.job(.1, 6, () => this.jets(5)); }
      else if (name === 'fever') { this.feverOn = data.on === undefined ? true : !!data.on; if (this.feverOn) { DN.Burst.fever(ps, p.x, h, p.z, a, b, [.4, .8, 1][this.q]); this.ring(p.x, p.z, WHITE, 1.2); this.flash(1); this.cam.shake = 1; } }
      else if (name === 'finish') { this.fin = this.now; this.cam.shake = 1; this.flash(1); this.ring(p.x, p.z, JC.perfect, 1.4); DN.Burst.combo(ps, p.x, h, p.z, a, b, n * 1.4, 100); this.cannons(1); this.job(.35, 7, k => this.rocket(k)); }
      else if (name === 'win') { this.cannons(1.2); this.job(.45, 12, k => this.rocket(k)); this.job(.12, 40, () => DN.Burst.drop(ps, Math.ceil(7 * n + 1), 4.5, 4.4, -3.5, 1.2)); } }
    job(gap, n, f) { this.jobs.push({ gap, n, f, t: 0, k: 0 }); }
    cannons(k) { const n = Math.round([22, 45, 80][this.q] * k), w = this.sc.half || 4; for (const s of [-1, 1]) DN.Burst.confetti(this.parts, s * w, .3, -2.2, -s * 2.6, 9.5, 1.6, n, 1.5); }
    rocket(k) { const f = this.sc.sky || [7, 3.4, 5.6, -7, 1.5]; DN.Burst.firework(this.parts, (Math.random() - .5) * 2 * f[0], f[1] + Math.random() * (f[2] - f[1]), f[3], f[4] * (.8 + Math.random() * .5), [.45, .75, 1][this.q], k % 2 ? this.hue[0] : JC.perfect, k % 3 ? this.hue[1] : WHITE); }
    jets(n) { for (const [x, y, z] of this.sc.jets || []) DN.Burst.jet(this.parts, x, y, z, x < 0 ? this.hue[0] : this.hue[1], n); }

    /* ---- one picture ---- */
    /* x.gap: shortest time between two pictures (1/30 to save power); the time of a picture that is left out goes to the next one. Time stands still (pause): nothing is drawn after a moment */
    frame(dt, x = {}) { dt = DN.clamp(dt || 0, 0, .1); this.watch(!!x.playing); this.wait += dt; if (dt) this.still = 0; else if (++this.still > 4) return; if (dt && this.wait < Math.max(x.gap || 0, this.half ? 1 / 30 : .013) - .0035) return; dt = Math.min(.1, this.wait); this.wait = 0; this.now += dt; this.modeT += dt; if (!this.sc || this.lost) return; const s = this.sc, song = x.song, t = x.t || 0, bpm = song ? song.bpm : 112, beat = x.beat === undefined ? this.now * bpm / 60 : x.beat, play = this.mode === 'play' || this.mode === 'finish';
      // section, energy, beat
      let sec = play ? NOSEC : HOME; if (song && song.secs && play) { for (const q of song.secs) if (beat >= q.at) sec = q;  } if (sec !== this.sect) { this.sect = sec; this.sectN = (this.sectN || 0) + 1; const v = (s.vis && (s.vis[sec.kind] || s.vis.verse)) || [0]; this.vis.set(v[this.sectN % v.length]); this.vis.u.uSeed.value = this.sectN; this.pat = { intro: 0, verse: 0, pre: 4, chorus: 1, break: 2, bridge: 4, outro: 0, home: 4 }[sec.kind] || 0; s.floor && (s.floor.userData.floor.uniforms.uPt.value = this.sectN % 4); if (play && sec.kind === 'chorus' && beat > 1) { this.flash(.9); if (s.jets) this.job(.07, 9, () => this.jets(7)); } }
      const lv = x.level || LV, e = Math.max(sec.e, this.feverOn ? .9 : 0), ks = Math.min(1, dt * 2.5); U.uEn.value += (e - U.uEn.value) * ks; this.fev += ((this.feverOn ? 1 : 0) - this.fev) * Math.min(1, dt * 3); U.uFev.value = this.fev; U.uT.value = this.now; U.uBeat.value = ((beat % 4096) + 4096) % 4096; const every = bpm > 172 ? 2 : 1, bf = ((beat / every % 1) + 1) % 1; U.uPulse.value = Math.exp(-bf * every * 60 / bpm * 6.5) * (x.playing === false ? .55 : 1) * (.55 + .45 * Math.min(1, lv.bass * 1.6)); U.uLv.value.set(lv.bass, lv.mid, lv.high, lv.all);
      const kc = Math.min(1, dt * 3); U.uC1.value.lerp(this.c1, kc); U.uC2.value.lerp(this.c2, kc); if (this.now < 1.5) { U.uC1.value.copy(this.c1); U.uC2.value.copy(this.c2); } const fa = this.now - this.flashAt; U.uFlash.value = fa < 0 || fa > .9 ? 0 : (this.flashK || 1) * Math.min(1, fa * 16) * Math.exp(-fa * 5);
      const h0 = this.hue[0].copy(U.uC1.value), h1 = this.hue[1].copy(U.uC2.value); if (this.fev > .02) { const w = beat * .0625, f = this.fev * .75; rain(R0, w); rain(R1, w + .42); h0.lerp(R0, f); h1.lerp(R1, f); }
      this.vis.step(dt); if (this.fev > .5 !== this.fw) { this.fw = this.fev > .5; if (this.fw) this.vis.set(7); else this.sect = null; }
      // dancers
      const pl = this.people, li = this.li, lc = this.mode === 'wardrobe' ? this.sets.wardrobe.light : s.light, D = FU.uD.value, Ft = FU.uFt.value, Dc = FU.uDc.value; FU.uN.value = Math.min(6, pl.length); const kp = 1 - Math.exp(-dt * 5), tr = this.trails.tick(dt, this.fev > .1 || (play && this.now - this.fin < 2.5));
      for (let i = 0; i < pl.length; i++) { const p = pl[i], d = p.d, G = d.group; p.x += (p.X - p.x) * kp; p.y += (p.Y - p.y) * kp; p.z += (p.Z - p.z) * kp; if (p.m) p.m.sample(beat, dt, p.P); G.position.set(p.x, p.y, p.z); const ry = this.mode === 'wardrobe' ? this.turn : 0; G.rotation.y = ry; G.updateMatrixWorld(); G.visible = p.X < 50; if (!G.visible) { D[i].w = 0; continue; } d.pose(p.P); d.update(dt);
        const f = !d.at && DN.fk ? DN.fk(p.P, d.skel, this.fkb).p : null; if (d.at) { for (let k = 0; k < 4; k++) { const v = d.at(LIMB[k], this.tv); p.lx[k * 3] = v.x; p.lx[k * 3 + 1] = v.y; p.lx[k * 3 + 2] = v.z; } const v = d.at('hips', this.tv); D[i].set(v.x, v.z, .24, p.y > .3 ? 0 : 1); Ft[i].set(p.lx[6], p.lx[8] + .04, p.lx[9], p.lx[11] + .04); if (tr) for (let k = 0; k < 4; k++) this.trails.put(i * 4 + k, p.lx[k * 3], p.lx[k * 3 + 1], p.lx[k * 3 + 2]); } else if (f) { const c = Math.cos(ry), n = Math.sin(ry), px = (b, o) => { p.lx[o] = p.x + f[b * 3] * c + f[b * 3 + 2] * n; p.lx[o + 1] = p.y + f[b * 3 + 1]; p.lx[o + 2] = p.z - f[b * 3] * n + f[b * 3 + 2] * c; }; px(9, 0); px(13, 3); px(16, 6); px(20, 9); D[i].set(p.x + f[0] * c + f[2] * n, p.z - f[0] * n + f[2] * c, .24, p.y > .3 ? 0 : 1); Ft[i].set(p.lx[6], p.lx[8] + .04, p.lx[9], p.lx[11] + .04); if (tr) for (let k = 0; k < 4; k++) this.trails.put(i * 4 + k, p.lx[k * 3], p.lx[k * 3 + 1], p.lx[k * 3 + 2]); } else { D[i].set(p.x, p.z, .24, 1); Ft[i].set(p.x + .1, p.z, p.x - .1, p.z); }
        for (let k = 0; k < 3; k++) Dc[i * 3 + k].copy(p.rc[k]);
        // light: the scene's own, song colours at the edges, a flash after a good step
        if (d.light) { p.flash *= Math.exp(-dt * 5); const g = this.mode === 'result' ? .95 : 1, pu = play ? .97 + .06 * U.uPulse.value + U.uFlash.value * .06 : 1, r = (lc.rim || 1) * (.72 + .28 * U.uEn.value + .25 * U.uPulse.value * U.uEn.value); hex(li.key, lc.key).multiplyScalar(pu * g); hex(li.fill, lc.fill); li.fill.lerp(h1, .13 * (lc.wash === undefined ? 1 : lc.wash)); if (lc.rimc) { hex(li.rim, lc.rimc); li.rim.lerp(i & 1 ? h1 : h0, .35); } else li.rim.copy(p.x > .6 ? h1 : p.x < -.6 ? h0 : (sec.e > .7 ? h1 : h0)); li.rim.multiplyScalar(r); if (p.flash > .01) { R0.copy(p.fc).multiplyScalar(1.7); li.rim.lerp(R0, p.flash * .8); } li.dir.set(...lc.dir); this.lit(d, li); } }
      if (this.fev > .3) { this.spk = (this.spk || 0) + dt * [10, 22, 40][this.q]; while (this.spk > 1 && pl.length) { this.spk--; const p = pl[Math.floor(Math.random() * pl.length)], k = Math.floor(Math.random() * 4) * 3; DN.Burst.spark(this.parts, p.lx[k], p.lx[k + 1], p.lx[k + 2], Math.random() < .5 ? h0 : h1, .045); } }
      for (let i = this.jobs.length - 1; i >= 0; i--) { const j = this.jobs[i]; j.t -= dt; while (j.t <= 0 && j.k < j.n) { j.f(j.k++); j.t += j.gap; } if (j.k >= j.n) this.jobs.splice(i, 1); }
      for (const f of DN.SHOWFX) try { f(this, dt, beat, play); } catch (e) { console.error(e); } for (const g of FU.uRing.value) g.z += dt; this.parts.step(dt);
      // lights and camera
      const fin = this.mode === 'finish' || (play && this.now - this.fin < 3.2); if (s.beams) s.beams.step(dt, beat, fin ? 1 : this.fev > .5 ? 3 : this.pat, (.35 + .75 * U.uEn.value) * (.8 + .2 * U.uPulse.value) * (s.gain || 1) * (play ? 1 : .8), this.hue, this.fev); s.step && s.step(dt, beat, U, this);
      this.view(dt, sec, beat, fin, play); this.draw(s); }
    lit(d, li) { const o = this.lo; for (const k of LK) o[k].setRGB(li[k].x, li[k].y, li[k].z, THREE.SRGBColorSpace); d.light(o); }
    view(dt, sec, beat, fin, play) { const c = this.cam, pl = this.people, md = this.mode; let n = 0; const pod = md === 'result'; for (const p of pl) if (p.X < 50) { let x = p.X; if (p.me && play && (c.cur.k || pl.length === 1)) { const h = p.d.head; this.hx = this.hx === undefined ? h.x : this.hx + (h.x - this.hx) * Math.min(1, dt * (c.cur.k ? 3 : 1.3)); x = this.hx; } else if (p.me) this.hx = undefined; c.put(n++, x, pod ? 0 : p.Y, p.Z, p.h * (play || pod ? 1.17 : 1.06) + (pod ? p.Y : 0)); } if (!n) c.put(n++, 0, 0, 0, 1.8); c.n = n; const k = this.pk; if (play && !fin) c.step(dt, c.pick(sec, beat, k).name, 'p' + this.shotKey + '/' + k.key, k.p, k.cut); else if (this.hand) c.lead(dt, this.hand); else if (fin) c.step(dt, 'finish', 'f' + this.fin, DN.clamp((this.now - Math.max(this.fin, this.now - this.modeT)) / 5, 0, 1), true); else c.step(dt, md, md + this.shotKey, .5 + .5 * Math.sin(this.modeT * .16), true);
      const W = this.W, H = this.H, f = c.free, w = W - f[1] - f[3]; O.still = md === 'wardrobe'; O.me = this.meI; O.turn = play && n > 2 ? (n > 3 ? .5 : .75) : 1; O.slim = play ? (n > 3 ? .98 : 1) : pod ? 1 : .8; O.side = this.side !== null ? this.side : md === 'lobby' && f[1] + f[3] < 40 && w / (H - f[0] - f[2]) > 1.1 ? -.62 : 0; c.place(O); U.uPx.value = 2 * c.ty / (c.h * this.pr); if (this.sc.view) this.sc.view(c); }
    draw(s) { const r = this.r, c = this.cam.c, ward = this.mode === 'wardrobe'; r.info.reset(); if (!ward) this.vis.draw(r); r.clear(); const mir = this.q === 2 && s.mirror !== 0 && this.people.length && !this.noMir; FU.uMir.value = mir ? 1 : 0;
      if (mir) { const m = MC; m.position.set(c.position.x, -c.position.y, c.position.z); m.quaternion.set(-c.quaternion.x, c.quaternion.y, -c.quaternion.z, c.quaternion.w); m.updateMatrixWorld(); m.projectionMatrix.copy(c.projectionMatrix); const e = m.projectionMatrix.elements; e[5] = -e[5]; m.projectionMatrixInverse.copy(m.projectionMatrix).invert(); this.setMir(true); r.render(this.stage, m); this.setMir(false); r.clearDepth(); }
      r.render(this.world, c); /* glow of the stage comes before the dancers are drawn, so their faces stay clean */ if (this.q === 2 && !this.noBloom && DN.Bloom) { this.bloom = this.bloom || new DN.Bloom(r); this.bloom.draw(r, ward ? .15 : s.bloom === undefined ? 1 : s.bloom); } r.render(this.stage, c); if (this.trails.mesh.visible) this.trails.build(c, this.people.length); r.render(this.top, c); }
    /* one picture in another size, for photos: w, h in real dots -> a 2D canvas. The live picture is as before afterwards */
    snap(w, h) { const r = this.r, k = 2, c = this.cam, out = document.createElement('canvas'), f = [c.free, c.want], keep = this.bloom; if (!this.sc || this.lost) return null; out.width = w; out.height = h; c.free = [0, 0, 0, 0]; c.want = [0, 0, 0, 0]; this.bloom = null;
      try { const W = this.W, H = this.H; this.W = w / k; this.H = h / k; r.setPixelRatio(k); r.setSize(w / k, h / k, false); c.size(w / k, h / k); this.pr = k; O.side = 0; c.place(O); U.uPx.value = 2 * c.ty / (c.h * k); if (this.sc.view) this.sc.view(c); this.draw(this.sc); out.getContext('2d').drawImage(this.canvas, 0, 0, w, h); if (this.bloom) this.bloom.free(); this.W = W; this.H = H; } finally { this.bloom = keep; [c.free, c.want] = f; this.resize(true); } return out; }
    /* numbers for tests */
    stats() { const i = this.r.info; return { calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs.length, step: this.step, q: this.q, pr: this.pr }; }
    free() { this.dead = true; if (this.sc) K.free(this.sc.group); for (const k in this.sets) K.free(this.sets[k].group); this.bloom && this.bloom.free(); this.r.dispose(); }
  };
  const LAD = [[2, 1], [2, .8], [1, 1], [1, .8], [1, .8], [0, 1], [0, .8]];      // quality, size of the picture
  const LIMB = ['leftHand', 'rightHand', 'leftFoot', 'rightFoot'], LK = ['key', 'fill', 'rim'], O = {}, R0 = new V3(), R1 = new V3(), MC = new THREE.PerspectiveCamera(); MC.matrixAutoUpdate = true; const rain = (o, h) => { const x = ((h % 1) + 1) % 1 * 6, s = DN.smooth, m = (c, k) => { o.x += (c[0] - o.x) * k; o.y += (c[1] - o.y) * k; o.z += (c[2] - o.z) * k; }; o.set(1, .18, .5); m([1, .74, .2], s(1 - Math.abs(x - 1))); m([.46, .28, 1], s(x - 2)); m([.1, .86, 1], s(1 - Math.abs(x - 4))); m([1, .18, .5], s((x - 5.2) / .8)); };
})();
/* ==== src/app/00-text-shell.js ==== */
/* Words of everything around the playing itself. Shared short ones (close, back, yes, no, ok) have plain names. */
DN.words({
  zh: { close: '关闭', back: '返回', yes: '好', no: '算了', ok: '好', done: '完成', next: '下一步', skip: '跳过', later: '以后再说',
    noGl: '这个浏览器打不开 3D 画面。换个浏览器，或把系统更新一下再试。', loadT: '正在布置舞台', loadErr: '没加载完，点这里再试', wx: '在微信里打开，进度可能存不住。点右上角，选“在浏览器打开”。',
    play: '开始', tour: '闯关', vs: '和电脑比', friends: '好友房间', wardrobe: '衣橱', settings: '设置', allgames: '全部游戏', coins: '金币', tourS: '{0} 颗星', vsS: '最多五个对手', friendsS: '凑一桌一起跳', wearS: '换人换装',
    me: '名字和头像', name: '名字', nameP: '最多十个字', guest: '舞者',
    w1: '选一位舞者', w1s: '以后随时能换', w2: '怎么称呼你', w3: '校准一下节拍', w3s: '跟着响声点几下，十秒就好。戴耳机的话，现在戴上再校准。', w3go: '开始校准', wgo: '就选这位',
    songs: '选歌', ownadd: '自己的歌', songN: '{0} 首', bpm: '每分钟 {0} 拍', solo: '自己跳', oppN: '{0} 个人', opp: '对手', skill: '对手水平', skills: ['刚学会', '入门', '熟手', '高手', '名将', '舞王'], scene: '舞台', sceneAuto: '随歌换', speed: '流速', start: '开跳', best: '最高分', nobest: '还没跳过', howto: '玩法',
    m_classic: '经典', m_fall: '下落', m_bubble: '泡泡', m_star: '星轨', newm: '新', mt_classic: '按方向，卡拍确认', mt_fall: '四条道，落线就点', mt_bubble: '圆圈合拢时点', mt_star: '点、按、滑', l0: '简单', l1: '普通', l2: '困难', lvN: '难度 {0}',
    h_classic: ['照着一行箭头按。错一个，整行重来。', '红色箭头按反方向。', '白球进亮区时按确认，越准跳得越好。'], h_fall: ['方块从上面落下来，有四条道。', '落到亮线时点它那一道，点偏一点也算。', '长条要按住，到尾巴再松手。'], h_bubble: ['圆圈会一个个冒出来，按数字的顺序点。', '外圈缩到和圆圈一样大，就点下去。', '带轨道的，按住跟着小球走，晚一步也行。'], h_star: ['星星落进圈里的那一刻，点那个圈。', '有光带就按住，光带拐弯时滑到下一个圈。', '带箭头的，按下去，顺着箭头滑出去。'], hgo: '懂了',
    d_me: '舞者', d_hair: '头发', d_eyes: '眼睛', d_top: '上衣', d_bottom: '下装', d_shoes: '鞋子', d_acc: '配饰', d_scene: '舞台', wear: '穿上', use: '选用', used: '使用中', off: '摘下', buy: '买下', trying: '试穿中', buyQ: '花 {0} 金币买下？', poor: '还差 {0} 金币，去跳几首就有了', bought: '到手了', undo: '还原', free: '免费', turn: '左右拖动可以转身', ownd: '已有', locked: '还没解锁',
    map: '闯关', chN: '第 {0} 章', needS: '再拿 {0} 颗星开放', prevS: '先过上一关', goal: '目标', rival: '对手', go: '上场', stageN: '第 {0} 关', reward: '奖励', passed: '已通过', allst: '三星通过',
    r_win: '第一名', r_pl: '第 {0} 名', r_solo: '跳完了', r_new: '新纪录', r_score: '得分', r_acc: '准确率', r_combo: '最高连击', r_full: '全连', r_all: '全部完美', r_coins: '金币', again: '再来一次', nextst: '下一关', next1: '下一首', tosongs: '选歌', tomap: '地图', home: '首页', r_pass: '过关', r_failst: '差一点', you: '你', r_old: '之前最高 {0}',
    j_perfect: '完美', j_great: '很棒', j_good: '不错', j_bad: '偏了', j_miss: '漏了',
    s_snd: '声音', s_music: '音乐', s_sfx: '音效', s_lang: '语言', s_cal: '节拍校准', s_calS: '点得准却老是偏，就来校准', s_calN: '现在 {0} 毫秒', s_calGo: '校准', s_q: '画质', s_qs: ['自动', '省电', '标准', '精细'], s_keys: '按键提示', s_side: '经典模式的方向键', s_sides: ['放左边', '放右边'], s_buzz: '震动', s_save: '换设备带走进度', s_saveS: '复制这段文字，到新设备上粘贴。', s_copy: '复制', s_copied: '复制好了', s_nocopy: '复制不了，请长按选中', s_in: '粘贴存档文字', s_load: '恢复', s_loadQ: '用这份存档换掉现在的进度？', s_bad: '这段文字不完整，再复制一次试试', s_good: '恢复好了', s_about: '关于', s_look: '画面和操作',
    credits: [['三维画面', 'three.js', 'MIT 许可'], ['联机', 'PeerJS', 'MIT 许可'], ['舞者原型', 'VRoid Studio 官方示例模型 A、B、C', 'pixiv 公司，允许修改和分发'], ['舞蹈动作', 'Bandai-Namco-Research-Motiondataset', '© Bandai Namco Research Inc.，CC BY-NC 4.0，做过修改'], ['字体', '得意黑，Exo 2', 'SIL 开放字体许可'], ['歌曲、舞台、界面', '自己做的', '']] },
  en: { close: 'Close', back: 'Back', yes: 'Yes', no: 'Cancel', ok: 'OK', done: 'Done', next: 'Next', skip: 'Skip', later: 'Later',
    noGl: 'This browser cannot show 3D pictures. Try another browser, or update your system.', loadT: 'Setting the stage', loadErr: 'Loading stopped. Tap to try again', wx: 'Inside WeChat your progress may not be kept. Tap the menu at the top right and open this in your browser.',
    play: 'Play', tour: 'Tour', vs: 'Versus', friends: 'Friends', wardrobe: 'Wardrobe', settings: 'Settings', allgames: 'All games', coins: 'Coins', tourS: '{0} stars', vsS: 'Up to 5 rivals', friendsS: 'Dance together', wearS: 'Your look',
    me: 'Name and face', name: 'Name', nameP: 'Up to 10 letters', guest: 'Dancer',
    w1: 'Pick your dancer', w1s: 'You can switch at any time', w2: 'What is your name?', w3: 'Match the beat', w3s: 'Tap along with a click for ten seconds. If you use headphones, put them on first.', w3go: 'Calibrate', wgo: 'Choose',
    songs: 'Songs', ownadd: 'Your music', songN: '{0} songs', bpm: '{0} BPM', solo: 'Solo', oppN: '{0} rivals', opp: 'Rivals', skill: 'Rival skill', skills: ['Rookie', 'Beginner', 'Steady', 'Sharp', 'Star', 'Legend'], scene: 'Stage', sceneAuto: 'By song', speed: 'Speed', start: 'Dance', best: 'Best', nobest: 'Not danced yet', howto: 'Guide',
    m_classic: 'Classic', m_fall: 'Falling', m_bubble: 'Bubbles', m_star: 'Starline', newm: 'New', mt_classic: 'Type arrows, hit the beat', mt_fall: 'Four lanes, tap the line', mt_bubble: 'Tap as rings close', mt_star: 'Tap, hold, swipe', l0: 'Easy', l1: 'Normal', l2: 'Hard', lvN: 'Level {0}',
    h_classic: ['Type the row of arrows. One slip and it restarts.', 'Red arrows are typed the other way round.', 'Press OK when the ball is in the bright zone.'], h_fall: ['Notes fall down four lanes.', 'Tap its lane when it meets the line. A little off is fine.', 'Hold long notes and let go at the tail.'], h_bubble: ['Tap the circles in the order of their numbers.', 'Tap when the outer ring meets the circle.', 'On a track, hold and follow the ball. You can join late.'], h_star: ['Tap a ring the moment a star lands in it.', 'Hold a ribbon. When it bends, slide to the next ring.', 'With an arrow: press, then swipe that way.'], hgo: 'Got it',
    d_me: 'Dancer', d_hair: 'Hair', d_eyes: 'Eyes', d_top: 'Top', d_bottom: 'Bottom', d_shoes: 'Shoes', d_acc: 'Extras', d_scene: 'Stage', wear: 'Wear', use: 'Use', used: 'In use', off: 'Take off', buy: 'Buy', trying: 'Trying on', buyQ: 'Buy this for {0} coins?', poor: '{0} coins short. A few songs will do it', bought: 'It is yours', undo: 'Undo', free: 'Free', turn: 'Drag to turn', ownd: 'Owned', locked: 'Locked',
    map: 'Tour', chN: 'Chapter {0}', needS: '{0} more stars to open', prevS: 'Clear the stage before', goal: 'Goals', rival: 'Rival', go: 'Go', stageN: 'Stage {0}', reward: 'Reward', passed: 'Cleared', allst: 'All stars',
    r_win: 'First place', r_pl: 'Place {0}', r_solo: 'Finished', r_new: 'New best', r_score: 'Score', r_acc: 'Accuracy', r_combo: 'Best combo', r_full: 'Full combo', r_all: 'All perfect', r_coins: 'Coins', again: 'Again', nextst: 'Next', next1: 'Next', tosongs: 'Songs', tomap: 'Map', home: 'Home', r_pass: 'Cleared', r_failst: 'So close', you: 'You', r_old: 'Best so far {0}',
    j_perfect: 'PERFECT', j_great: 'GREAT', j_good: 'GOOD', j_bad: 'BAD', j_miss: 'MISS',
    s_snd: 'Sound', s_music: 'Music', s_sfx: 'Effects', s_lang: 'Language', s_cal: 'Beat calibration', s_calS: 'If good taps keep reading early or late', s_calN: 'Now {0} ms', s_calGo: 'Calibrate', s_q: 'Picture', s_qs: ['Auto', 'Light', 'Normal', 'Fine'], s_keys: 'Key hints', s_side: 'Arrows in Classic', s_sides: ['Left side', 'Right side'], s_buzz: 'Vibration', s_save: 'Take your progress along', s_saveS: 'Copy this text and paste it on the other device.', s_copy: 'Copy', s_copied: 'Copied', s_nocopy: 'Could not copy. Select the text by hand', s_in: 'Paste a save text', s_load: 'Restore', s_loadQ: 'Replace your progress here with this save?', s_bad: 'This text is not complete. Copy it once more', s_good: 'Progress restored', s_about: 'About', s_look: 'Picture and controls',
    credits: [['3D pictures', 'three.js', 'MIT License'], ['Online rooms', 'PeerJS', 'MIT License'], ['Dancers based on', 'VRoid Studio sample models A, B, C', 'pixiv Inc., free to change and share'], ['Dance moves', 'Bandai-Namco-Research-Motiondataset', '© Bandai Namco Research Inc., CC BY-NC 4.0, changed'], ['Fonts', 'Smiley Sans, Exo 2', 'SIL Open Font License'], ['Songs, stages, page', 'Made for this game', '']] }
});
/* ==== src/app/02-store.js ==== */
/* What is remembered between visits, in one entry; a copy of it as text for another phone. Name, avatar and language are shared by all games of the site.
   Other parts keep their own things in it: a file in src/core says DN.SAVE.name = { fresh() -> value, clean(v) -> value of the right kind }, then it is DN.Store.s.name.
   DN.Store.s = { dancer, look: { <dancer>: { fit: outfit, hair: '#…', …, acc: [ids] } }, own: { 'd:<dancer>', 'c:<part>:<colour>', 'a:<accessory>', 's:<scene>': 1 }, coins, best: { 'song:mode:lv': { score, grade, acc, best, full, all } }, stars: { stage: bits }, sel, opts, seen, plays, off } */
(function () {
  'use strict';
  const KEY = 'mh_dn_save', GR = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'], HEX = /^#[0-9a-f]{6}$/i, ID = /^[\w:#.-]{1,60}$/;
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const SAVE = DN.SAVE || {}, fresh = () => { const s = base(); for (const k in SAVE) s[k] = SAVE[k].fresh(); return s; }, base = () => ({ v: 1, dancer: '', look: {}, own: {}, coins: 200, best: {}, stars: {}, off: 0, cal: 0, plays: 0, sel: { song: '', mode: 'classic', lv: 0, bots: 2, skill: 1, scene: '', ex: {} }, opts: { music: .8, sfx: .8, q: -1, buzz: 1, keys: 1, side: 1, speed: 1, eco: 0, cam: 0 }, seen: {} });
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, int = (v, d, a, b) => Math.round(num(v, d, a, b)), str = v => typeof v === 'string' && ID.test(v) ? v : '';
  const fit = (v, f, max = 4000) => { const q = {}; v = obj(v); let n = 0; for (const k of Object.keys(v)) { if (!ID.test(k) || k === '__proto__' || ++n > max) continue; const x = f(v[k], k); if (x !== undefined) q[k] = x; } return q; };
  /* anything of the wrong kind is left out */
  const clean = o => { o = obj(o); const S = fresh(), se = obj(o.sel), op = obj(o.opts);
    S.dancer = str(o.dancer); S.coins = int(o.coins, 0, 0, 1e7); S.plays = int(o.plays, 0, 0, 1e9); S.off = num(o.off, 0, -.6, .6); S.cal = o.cal ? 1 : 0; S.own = fit(o.own, v => v ? 1 : undefined); S.seen = fit(o.seen, v => v ? 1 : undefined); S.stars = fit(o.stars, v => Number.isInteger(v) && v > 0 && v < 8 ? v : undefined);
    S.look = fit(o.look, l => { const q = {}; l = obj(l); if (str(l.fit)) q.fit = l.fit; for (const p of ['hair', 'top', 'bottom', 'shoes', 'eyes']) if (typeof l[p] === 'string' && HEX.test(l[p])) q[p] = l[p]; q.acc = (Array.isArray(l.acc) ? l.acc : []).filter(str).slice(0, 8); return q; });
    S.best = fit(o.best, b => { b = obj(b); return typeof b.score === 'number' && isFinite(b.score) && b.score >= 0 ? { score: Math.floor(b.score), grade: GR.includes(b.grade) ? b.grade : 'D', acc: num(b.acc, 0, 0, 1), best: int(b.best, 0, 0, 1e5), full: b.full ? 1 : 0, all: b.all ? 1 : 0 } : undefined; });
    S.sel = { song: str(se.song), mode: ['classic', 'fall', 'bubble', 'star'].includes(se.mode) ? se.mode : 'classic', lv: int(se.lv, 0, 0, 2), bots: int(se.bots, 2, 0, 5), skill: int(se.skill, 1, 0, 5), scene: str(se.scene), ex: fit(se.ex, v => Number.isInteger(v) && v > 0 && v < 10 ? v : undefined, 30) };
    S.opts = { music: num(op.music, .8, 0, 1), sfx: num(op.sfx, .8, 0, 1), q: int(op.q, -1, -1, 2), buzz: op.buzz === 0 ? 0 : 1, keys: op.keys === 0 ? 0 : 1, side: op.side === 0 ? 0 : 1, speed: num(op.speed, 1, .5, 3), eco: op.eco ? 1 : 0, cam: op.cam ? 1 : 0 }; for (const k in SAVE) try { S[k] = SAVE[k].clean(o[k] === undefined ? S[k] : o[k]); } catch (e) { S[k] = SAVE[k].fresh(); } return S; };
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  let S = clean(get(KEY, null) || fresh()), tm = 0;
  const St = DN.Store = { get s() { return S; }, GR, clean, save() { clearTimeout(tm); tm = setTimeout(St.now, 60); }, now() { clearTimeout(tm); set(KEY, S); },
    get name() { const n = get('mh_name', ''); return typeof n === 'string' ? n.slice(0, 10) : ''; }, set name(n) { set('mh_name', String(n || '').trim().slice(0, 10)); },
    get av() { const a = get('mh_av', -1); return Number.isInteger(a) && a >= 0 && a < 64 ? a : -1; }, set av(a) { set('mh_av', a); }, setLang(l) { set('mh_lang', l); },
    key: (song, mode, lv) => song + ':' + mode + ':' + lv, best(song, mode, lv) { return S.best[St.key(song, mode, lv)] || null; },
    /* keeps a result if it is better; -> { score: new record?, grade: better grade?, was } */
    record(song, mode, lv, r) { const k = St.key(song, mode, lv), was = S.best[k] || null, sc = Math.floor(r.score || 0); const o = { score: !was || sc > was.score, grade: !was || GR.indexOf(r.grade) > GR.indexOf(was.grade), was }; S.best[k] = was ? { score: Math.max(sc, was.score), grade: o.grade ? r.grade : was.grade, acc: Math.max(r.acc || 0, was.acc), best: Math.max(r.best || 0, was.best), full: r.full || was.full ? 1 : 0, all: r.all || was.all ? 1 : 0 } : { score: sc, grade: r.grade || 'D', acc: r.acc || 0, best: r.best || 0, full: r.full ? 1 : 0, all: r.all ? 1 : 0 }; St.save(); return o; },
    coins(n) { S.coins = Math.max(0, S.coins + Math.round(n)); St.save(); DN.emit('coins', S.coins); }, has: k => !!S.own[k], give(k) { S.own[k] = 1; St.save(); }, buy(k, cost) { if (S.own[k]) return true; if (S.coins < cost) return false; S.own[k] = 1; St.coins(-cost); return true; },
    star: id => S.stars[id] || 0, starN(id) { let n = 0, v = S.stars[id] || 0; for (; v; v &= v - 1) n++; return n; }, starAll() { let n = 0; for (const k in S.stars) n += St.starN(k); return n; },
    code() { const s = unescape(encodeURIComponent(JSON.stringify(S))); return 'NEON-' + btoa(s).replace(/=+$/, '') + '-' + hash(s); },
    load(t) { const o = read(t); if (!o) return false; const off = S.off, cal = S.cal; S = clean(o); if (cal) { S.off = off; S.cal = cal; } St.now(); DN.emit('coins', S.coins); return true; } };
  /* the text back into what it was, or null */
  const read = t => { const m = /NEON-([A-Za-z0-9+/]+)-([a-z0-9]+)/.exec(String(t).replace(/\s+/g, '')); if (!m) return null; try { const s = atob(m[1]); if (hash(s) !== m[2]) return null; const o = JSON.parse(decodeURIComponent(escape(s))); return o && o.v ? o : null; } catch (e) { return null; } }; St.load.test = t => !!read(t);
  addEventListener('pagehide', St.now); document.addEventListener('visibilitychange', () => { if (document.hidden) St.now(); });
  DN.lang = globalThis.DNLANG || 'en';
})();
/* ==== src/app/03-avatars.js ==== */
/* Made by dev/shell/avatars.js from poker/src/art.js: the faces that go with a player's name in every game of the site. DN.AVATARS[i] = { zh, en, bg, svg } */
DN.AVATARS = [{"zh":"猫","en":"Cat","bg":["#3fb3a5","#1f6f69"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"33\" ry=\"24\" fill=\"#d9843f\"/><ellipse cx=\"50\" cy=\"85\" rx=\"20.46\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><path d=\"M23 47L28 17L47 33Z\" fill=\"#f2a85e\" stroke=\"#f2a85e\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M77 47L72 17L53 33Z\" fill=\"#f2a85e\" stroke=\"#f2a85e\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M29 39L31 25L40 33Z\" fill=\"#f5aea0\"/><path d=\"M71 39L69 25L60 33Z\" fill=\"#f5aea0\"/><ellipse cx=\"50\" cy=\"59\" rx=\"29\" ry=\"25\" fill=\"#f2a85e\"/><path d=\"M44 35.5q.8 4 0 7.5M50 34.5v8.5M56 35.5q-.8 4 0 7.5\" stroke=\"#d9843f\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M21.5 57h6M21.5 62h5.5M78.5 57h-6M78.5 62h-5.5\" stroke=\"#d9843f\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><ellipse cx=\"44.5\" cy=\"68\" rx=\"8\" ry=\"6.5\" fill=\"#fde7cb\"/><ellipse cx=\"55.5\" cy=\"68\" rx=\"8\" ry=\"6.5\" fill=\"#fde7cb\"/><ellipse cx=\"38\" cy=\"44\" rx=\"9\" ry=\"4\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"39.5\" cy=\"56.5\" rx=\"3.7\" ry=\"4.6\" fill=\"#231c1a\"/><circle cx=\"40.795\" cy=\"54.752\" r=\"1.332\" fill=\"#fff\"/><ellipse cx=\"60.5\" cy=\"56.5\" rx=\"3.7\" ry=\"4.6\" fill=\"#231c1a\"/><circle cx=\"61.795\" cy=\"54.752\" r=\"1.332\" fill=\"#fff\"/><ellipse cx=\"29\" cy=\"64.5\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b7b\" opacity=\"0.32\"/><ellipse cx=\"71\" cy=\"64.5\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b7b\" opacity=\"0.32\"/><path d=\"M47 62.6h6l-3 3.4z\" fill=\"#e8737b\" stroke=\"#e8737b\" stroke-width=\"1.4\" stroke-linejoin=\"round\"/><path d=\"M50 66q-2.6 3.6-5.4 1.6M50 66q2.6 3.6 5.4 1.6\" fill=\"none\" stroke=\"#7a4a35\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M38 68l-14-2M38 71l-13 2.5M62 68l14-2M62 71l13 2.5\" stroke=\"#fff\" stroke-width=\"1\" opacity=\".75\" stroke-linecap=\"round\"/>"},{"zh":"狐狸","en":"Fox","bg":["#9b5fae","#4e2a5c"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"33\" ry=\"24\" fill=\"#d9652d\"/><ellipse cx=\"50\" cy=\"85\" rx=\"20.46\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><path d=\"M20 50L25 13L47 32Z\" fill=\"#ec7a3c\" stroke=\"#ec7a3c\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M80 50L75 13L53 32Z\" fill=\"#ec7a3c\" stroke=\"#ec7a3c\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M25 13L22.5 31L31 24Z\" fill=\"#3b2620\"/><path d=\"M75 13L77.5 31L69 24Z\" fill=\"#3b2620\"/><path d=\"M27.5 38L28.5 23.5L40 32.5Z\" fill=\"#ffd9b8\"/><path d=\"M72.5 38L71.5 23.5L60 32.5Z\" fill=\"#ffd9b8\"/><path d=\"M18 52C18 38 32 31 50 31C68 31 82 38 82 52C82 66 64 79 50 86C36 79 18 66 18 52Z\" fill=\"#ec7a3c\"/><path d=\"M18.5 54C30 55 42 62 50 86C58 62 70 55 81.5 54C80 68 63 80 50 87C37 80 20 68 18.5 54Z\" fill=\"#fff5ea\"/><path d=\"M50 47C47 52 46 57 50 61C54 57 53 52 50 47Z\" fill=\"#fff5ea\" opacity=\".9\"/><ellipse cx=\"36\" cy=\"41\" rx=\"9\" ry=\"3.6\" fill=\"#fff\" opacity=\".16\"/><path d=\"M33.5 54.5q5.5-4.6 10.5 .4q-5 3.4-10.5-.4z\" fill=\"#3b2620\"/><path d=\"M66.5 54.5q-5.5-4.6-10.5 .4q5 3.4 10.5-.4z\" fill=\"#3b2620\"/><circle cx=\"41.4\" cy=\"53.6\" r=\"1.1\" fill=\"#fff\"/><circle cx=\"58.6\" cy=\"53.6\" r=\"1.1\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"74.5\" rx=\"4\" ry=\"3\" fill=\"#3b2620\"/><ellipse cx=\"30\" cy=\"66\" rx=\"5.2\" ry=\"3\" fill=\"#ff8f7a\" opacity=\"0.3\"/><ellipse cx=\"70\" cy=\"66\" rx=\"5.2\" ry=\"3\" fill=\"#ff8f7a\" opacity=\"0.3\"/><path d=\"M50 77.5v2.6\" stroke=\"#3b2620\" stroke-width=\"1.3\" stroke-linecap=\"round\"/>"},{"zh":"兔子","en":"Rabbit","bg":["#e2708f","#9c3354"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"33\" ry=\"24\" fill=\"#e7ddd2\"/><ellipse cx=\"50\" cy=\"85\" rx=\"20.46\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><ellipse cx=\"39\" cy=\"27\" rx=\"8\" ry=\"22\" transform=\"rotate(-12 39 27)\" fill=\"#f8f3ec\"/><ellipse cx=\"61\" cy=\"27\" rx=\"8\" ry=\"22\" transform=\"rotate(12 61 27)\" fill=\"#f8f3ec\"/><ellipse cx=\"39\" cy=\"28\" rx=\"3.6\" ry=\"16\" transform=\"rotate(-12 39 28)\" fill=\"#f5b3c0\"/><ellipse cx=\"61\" cy=\"28\" rx=\"3.6\" ry=\"16\" transform=\"rotate(12 61 28)\" fill=\"#f5b3c0\"/><ellipse cx=\"50\" cy=\"62\" rx=\"27\" ry=\"23\" fill=\"#f8f3ec\"/><path d=\"M27 70C33 82 67 82 73 70C68 79 32 79 27 70Z\" fill=\"#e7ddd2\"/><ellipse cx=\"39\" cy=\"49\" rx=\"8\" ry=\"3.4\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"40\" cy=\"59\" rx=\"3.8\" ry=\"4.8\" fill=\"#231c1a\"/><circle cx=\"41.33\" cy=\"57.176\" r=\"1.3679999999999999\" fill=\"#fff\"/><ellipse cx=\"60\" cy=\"59\" rx=\"3.8\" ry=\"4.8\" fill=\"#231c1a\"/><circle cx=\"61.33\" cy=\"57.176\" r=\"1.3679999999999999\" fill=\"#fff\"/><ellipse cx=\"30\" cy=\"67\" rx=\"5.2\" ry=\"3\" fill=\"#ff6f8f\" opacity=\"0.35\"/><ellipse cx=\"70\" cy=\"67\" rx=\"5.2\" ry=\"3\" fill=\"#ff6f8f\" opacity=\"0.35\"/><ellipse cx=\"50\" cy=\"66\" rx=\"3\" ry=\"2.2\" fill=\"#f08c9e\"/><path d=\"M50 67.5q-2.6 3.6-5.4 1.6M50 67.5q2.6 3.6 5.4 1.6\" fill=\"none\" stroke=\"#8a5a5a\" stroke-width=\"1.3\" stroke-linecap=\"round\"/><rect x=\"48\" y=\"70.4\" width=\"4\" height=\"4\" rx=\"1\" fill=\"#fff\" stroke=\"#e0d3c8\" stroke-width=\".6\"/><path d=\"M50 70.6v3.6\" stroke=\"#e0d3c8\" stroke-width=\".6\"/>"},{"zh":"熊猫","en":"Panda","bg":["#6fb57a","#2f6a42"],"svg":"<ellipse cx=\"50\" cy=\"106\" rx=\"34\" ry=\"25\" fill=\"#24252b\"/><ellipse cx=\"50\" cy=\"86\" rx=\"21.08\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><path d=\"M36 84q14 8 28 0\" stroke=\"#fbfbf7\" stroke-width=\"10\" fill=\"none\" opacity=\".0\"/><circle cx=\"27\" cy=\"38\" r=\"10.5\" fill=\"#24252b\"/><circle cx=\"73\" cy=\"38\" r=\"10.5\" fill=\"#24252b\"/><ellipse cx=\"50\" cy=\"60\" rx=\"29\" ry=\"25\" fill=\"#fbfbf7\"/><ellipse cx=\"38.5\" cy=\"58.5\" rx=\"7.4\" ry=\"9.6\" transform=\"rotate(32 38.5 58.5)\" fill=\"#24252b\"/><ellipse cx=\"61.5\" cy=\"58.5\" rx=\"7.4\" ry=\"9.6\" transform=\"rotate(-32 61.5 58.5)\" fill=\"#24252b\"/><circle cx=\"39.6\" cy=\"57.4\" r=\"2.6\" fill=\"#fff\"/><circle cx=\"60.4\" cy=\"57.4\" r=\"2.6\" fill=\"#fff\"/><circle cx=\"40\" cy=\"57.8\" r=\"1.4\" fill=\"#24252b\"/><circle cx=\"60\" cy=\"57.8\" r=\"1.4\" fill=\"#24252b\"/><ellipse cx=\"40\" cy=\"44\" rx=\"9\" ry=\"3.4\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"50\" cy=\"67\" rx=\"4.6\" ry=\"3.2\" fill=\"#24252b\"/><path d=\"M50 70q-2.6 3.6-5.4 1.6M50 70q2.6 3.6 5.4 1.6\" fill=\"none\" stroke=\"#24252b\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><ellipse cx=\"29\" cy=\"70\" rx=\"5.2\" ry=\"3\" fill=\"#ff8a8a\" opacity=\"0.3\"/><ellipse cx=\"71\" cy=\"70\" rx=\"5.2\" ry=\"3\" fill=\"#ff8a8a\" opacity=\"0.3\"/>"},{"zh":"熊","en":"Bear","bg":["#5f84d1","#2c4a8a"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"33\" ry=\"24\" fill=\"#7c4f33\"/><ellipse cx=\"50\" cy=\"85\" rx=\"20.46\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><circle cx=\"28\" cy=\"37\" r=\"11\" fill=\"#9a6644\"/><circle cx=\"72\" cy=\"37\" r=\"11\" fill=\"#9a6644\"/><circle cx=\"28\" cy=\"37\" r=\"5.6\" fill=\"#d8ab84\"/><circle cx=\"72\" cy=\"37\" r=\"5.6\" fill=\"#d8ab84\"/><ellipse cx=\"50\" cy=\"60\" rx=\"28.5\" ry=\"25\" fill=\"#9a6644\"/><ellipse cx=\"39\" cy=\"44\" rx=\"9\" ry=\"3.6\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"50\" cy=\"69\" rx=\"12.5\" ry=\"9.5\" fill=\"#d8ab84\"/><ellipse cx=\"39\" cy=\"56.5\" rx=\"3.7\" ry=\"4.6\" fill=\"#231c1a\"/><circle cx=\"40.295\" cy=\"54.752\" r=\"1.332\" fill=\"#fff\"/><ellipse cx=\"61\" cy=\"56.5\" rx=\"3.7\" ry=\"4.6\" fill=\"#231c1a\"/><circle cx=\"62.295\" cy=\"54.752\" r=\"1.332\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"65.2\" rx=\"4.6\" ry=\"3.3\" fill=\"#2a1a12\"/><path d=\"M50 68.6q-2.6 3.6-5.4 1.6M50 68.6q2.6 3.6 5.4 1.6\" fill=\"none\" stroke=\"#2a1a12\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><ellipse cx=\"28\" cy=\"65\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b6b\" opacity=\"0.28\"/><ellipse cx=\"72\" cy=\"65\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b6b\" opacity=\"0.28\"/>"},{"zh":"柴犬","en":"Shiba","bg":["#4cb2e3","#22709c"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"33\" ry=\"24\" fill=\"#c97b35\"/><ellipse cx=\"50\" cy=\"85\" rx=\"20.46\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><path d=\"M22 47L27 20L45 33Z\" fill=\"#e69a50\" stroke=\"#e69a50\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M78 47L73 20L55 33Z\" fill=\"#e69a50\" stroke=\"#e69a50\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M28 39L30 27L38 33Z\" fill=\"#fff2df\"/><path d=\"M72 39L70 27L62 33Z\" fill=\"#fff2df\"/><ellipse cx=\"50\" cy=\"59\" rx=\"29\" ry=\"25\" fill=\"#e69a50\"/><path d=\"M21.5 62C24 52 34 56 42 60C46 62 54 62 58 60C66 56 76 52 78.5 62C76 76 64 84 50 84C36 84 24 76 21.5 62Z\" fill=\"#fff2df\"/><ellipse cx=\"39\" cy=\"48.5\" rx=\"3.6\" ry=\"2.2\" fill=\"#fff2df\"/><ellipse cx=\"61\" cy=\"48.5\" rx=\"3.6\" ry=\"2.2\" fill=\"#fff2df\"/><ellipse cx=\"38\" cy=\"42\" rx=\"8\" ry=\"3.2\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"39\" cy=\"55.6\" rx=\"3.4\" ry=\"4.2\" fill=\"#231c1a\"/><circle cx=\"40.19\" cy=\"54.004000000000005\" r=\"1.224\" fill=\"#fff\"/><ellipse cx=\"61\" cy=\"55.6\" rx=\"3.4\" ry=\"4.2\" fill=\"#231c1a\"/><circle cx=\"62.19\" cy=\"54.004000000000005\" r=\"1.224\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"64.2\" rx=\"4.4\" ry=\"3.2\" fill=\"#2a1d18\"/><path d=\"M50 67.6q-2.6 3.6-5.4 1.6M50 67.6q2.6 3.6 5.4 1.6\" fill=\"none\" stroke=\"#2a1d18\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><ellipse cx=\"30\" cy=\"66\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b6b\" opacity=\"0.32\"/><ellipse cx=\"70\" cy=\"66\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b6b\" opacity=\"0.32\"/>"},{"zh":"企鹅","en":"Penguin","bg":["#5a66c9","#2b3383"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"35\" ry=\"26\" fill=\"#23262f\"/><ellipse cx=\"50\" cy=\"83\" rx=\"21.7\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><ellipse cx=\"50\" cy=\"104\" rx=\"20\" ry=\"20\" fill=\"#fbfbf8\"/><ellipse cx=\"50\" cy=\"57\" rx=\"31\" ry=\"29\" fill=\"#23262f\"/><ellipse cx=\"38\" cy=\"37\" rx=\"10\" ry=\"3.6\" fill=\"#fff\" opacity=\".16\"/><path d=\"M50 50C46 42 30 40 26 54C23 66 34 80 50 80C66 80 77 66 74 54C70 40 54 42 50 50Z\" fill=\"#fbfbf8\"/><ellipse cx=\"40\" cy=\"58\" rx=\"3.5\" ry=\"4.3\" fill=\"#231c1a\"/><circle cx=\"41.225\" cy=\"56.366\" r=\"1.26\" fill=\"#fff\"/><ellipse cx=\"60\" cy=\"58\" rx=\"3.5\" ry=\"4.3\" fill=\"#231c1a\"/><circle cx=\"61.225\" cy=\"56.366\" r=\"1.26\" fill=\"#fff\"/><path d=\"M44.5 64.5Q50 61 55.5 64.5Q50 71 44.5 64.5Z\" fill=\"#f6a93b\" stroke=\"#f6a93b\" stroke-width=\"1\" stroke-linejoin=\"round\"/><ellipse cx=\"31.5\" cy=\"67\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b8a\" opacity=\"0.38\"/><ellipse cx=\"68.5\" cy=\"67\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b8a\" opacity=\"0.38\"/>"},{"zh":"老虎","en":"Tiger","bg":["#33507e","#16263f"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"33\" ry=\"24\" fill=\"#d9761f\"/><ellipse cx=\"50\" cy=\"85\" rx=\"20.46\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><circle cx=\"27.5\" cy=\"37\" r=\"10\" fill=\"#f39130\"/><circle cx=\"72.5\" cy=\"37\" r=\"10\" fill=\"#f39130\"/><circle cx=\"27.5\" cy=\"37\" r=\"5\" fill=\"#fff6ea\"/><circle cx=\"72.5\" cy=\"37\" r=\"5\" fill=\"#fff6ea\"/><ellipse cx=\"50\" cy=\"59\" rx=\"29.5\" ry=\"25.5\" fill=\"#f39130\"/><path d=\"M43.5 38.5h13M44.5 43.2h11M50 37v12\" stroke=\"#2b1d17\" stroke-width=\"2.7\" stroke-linecap=\"round\"/><path d=\"M20.6 52L30 55.5L21 58.5Z M20.8 61L29 63L21.6 65.6Z M79.4 52L70 55.5L79 58.5Z M79.2 61L71 63L78.4 65.6Z\" fill=\"#2b1d17\" stroke=\"#2b1d17\" stroke-width=\"1.2\" stroke-linejoin=\"round\"/><ellipse cx=\"43.5\" cy=\"69\" rx=\"9\" ry=\"7.4\" fill=\"#fff6ea\"/><ellipse cx=\"56.5\" cy=\"69\" rx=\"9\" ry=\"7.4\" fill=\"#fff6ea\"/><ellipse cx=\"50\" cy=\"75\" rx=\"6\" ry=\"4\" fill=\"#fff6ea\"/><ellipse cx=\"37\" cy=\"45\" rx=\"7\" ry=\"3\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"39.5\" cy=\"56\" rx=\"3.5\" ry=\"4.4\" fill=\"#231c1a\"/><circle cx=\"40.725\" cy=\"54.328\" r=\"1.26\" fill=\"#fff\"/><ellipse cx=\"60.5\" cy=\"56\" rx=\"3.5\" ry=\"4.4\" fill=\"#231c1a\"/><circle cx=\"61.725\" cy=\"54.328\" r=\"1.26\" fill=\"#fff\"/><path d=\"M46.6 63.2h6.8l-3.4 3.6z\" fill=\"#d9636d\" stroke=\"#d9636d\" stroke-width=\"1.4\" stroke-linejoin=\"round\"/><path d=\"M50 67q-2.6 3.6-5.4 1.6M50 67q2.6 3.6 5.4 1.6\" fill=\"none\" stroke=\"#7a3f2a\" stroke-width=\"1.4\" stroke-linecap=\"round\"/>"},{"zh":"青蛙","en":"Frog","bg":["#9d86e0","#5a4199"],"svg":"<ellipse cx=\"50\" cy=\"106\" rx=\"34\" ry=\"24\" fill=\"#5ea64f\"/><ellipse cx=\"50\" cy=\"87\" rx=\"21.08\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><circle cx=\"33\" cy=\"41\" r=\"12.5\" fill=\"#86c96f\"/><circle cx=\"67\" cy=\"41\" r=\"12.5\" fill=\"#86c96f\"/><ellipse cx=\"50\" cy=\"63\" rx=\"32\" ry=\"21\" fill=\"#86c96f\"/><ellipse cx=\"50\" cy=\"74\" rx=\"20\" ry=\"8\" fill=\"#d6f0a6\" opacity=\".8\"/><circle cx=\"33\" cy=\"40\" r=\"8.2\" fill=\"#fff\"/><circle cx=\"67\" cy=\"40\" r=\"8.2\" fill=\"#fff\"/><circle cx=\"34.4\" cy=\"41\" r=\"4.6\" fill=\"#1e2a1c\"/><circle cx=\"65.6\" cy=\"41\" r=\"4.6\" fill=\"#1e2a1c\"/><circle cx=\"35.8\" cy=\"39.4\" r=\"1.5\" fill=\"#fff\"/><circle cx=\"67\" cy=\"39.4\" r=\"1.5\" fill=\"#fff\"/><ellipse cx=\"30\" cy=\"33\" rx=\"5\" ry=\"2.4\" fill=\"#fff\" opacity=\".16\"/><circle cx=\"46\" cy=\"58\" r=\"1.1\" fill=\"#3d6b33\"/><circle cx=\"54\" cy=\"58\" r=\"1.1\" fill=\"#3d6b33\"/><path d=\"M33 64Q50 77 67 64\" stroke=\"#3d6b33\" stroke-width=\"2.3\" fill=\"none\" stroke-linecap=\"round\"/><ellipse cx=\"25\" cy=\"64\" rx=\"5.2\" ry=\"3\" fill=\"#ff7f7f\" opacity=\"0.35\"/><ellipse cx=\"75\" cy=\"64\" rx=\"5.2\" ry=\"3\" fill=\"#ff7f7f\" opacity=\"0.35\"/>"},{"zh":"猫头鹰","en":"Owl","bg":["#eaa944","#a8641a"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"34\" ry=\"26\" fill=\"#5e3e30\"/><ellipse cx=\"50\" cy=\"83\" rx=\"21.08\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><path d=\"M22 44L23 18L41 33Z\" fill=\"#7a5442\" stroke=\"#7a5442\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M78 44L77 18L59 33Z\" fill=\"#7a5442\" stroke=\"#7a5442\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M21 52C21 36 33 30 50 30C67 30 79 36 79 52C79 72 66 84 50 84C34 84 21 72 21 52Z\" fill=\"#7a5442\"/><ellipse cx=\"36\" cy=\"38\" rx=\"9\" ry=\"3.4\" fill=\"#fff\" opacity=\".16\"/><circle cx=\"38.5\" cy=\"55\" r=\"12.5\" fill=\"#f6e6cb\"/><circle cx=\"61.5\" cy=\"55\" r=\"12.5\" fill=\"#f6e6cb\"/><circle cx=\"38.5\" cy=\"55\" r=\"6.6\" fill=\"#2a1c16\"/><circle cx=\"61.5\" cy=\"55\" r=\"6.6\" fill=\"#2a1c16\"/><circle cx=\"40.6\" cy=\"52.6\" r=\"2.2\" fill=\"#fff\"/><circle cx=\"63.6\" cy=\"52.6\" r=\"2.2\" fill=\"#fff\"/><path d=\"M46.5 63H53.5L50 70Z\" fill=\"#f0a43a\" stroke=\"#f0a43a\" stroke-width=\"1.6\" stroke-linejoin=\"round\"/><path d=\"M40 77l3 2.6 3-2.6M47 79l3 2.6 3-2.6M54 77l3 2.6 3-2.6\" stroke=\"#f6e6cb\" stroke-width=\"1.6\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\" opacity=\".7\"/>"},{"zh":"小鹿","en":"Deer","bg":["#e3825c","#a2452a"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"33\" ry=\"24\" fill=\"#ad7444\"/><ellipse cx=\"50\" cy=\"85\" rx=\"20.46\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><path d=\"M40 35L35 22L29 17M35 22L40 15M34.5 26L27 25\" stroke=\"#7a5230\" stroke-width=\"3.4\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M60 35L65 22L71 17M65 22L60 15M65.5 26L73 25\" stroke=\"#7a5230\" stroke-width=\"3.4\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"24\" cy=\"47\" rx=\"11\" ry=\"5.6\" transform=\"rotate(-24 24 47)\" fill=\"#c98d5a\"/><ellipse cx=\"76\" cy=\"47\" rx=\"11\" ry=\"5.6\" transform=\"rotate(24 76 47)\" fill=\"#c98d5a\"/><ellipse cx=\"24.5\" cy=\"47\" rx=\"6\" ry=\"2.6\" transform=\"rotate(-24 24.5 47)\" fill=\"#f2b9a5\"/><ellipse cx=\"75.5\" cy=\"47\" rx=\"6\" ry=\"2.6\" transform=\"rotate(24 75.5 47)\" fill=\"#f2b9a5\"/><path d=\"M27 54C27 41 37 35 50 35C63 35 73 41 73 54C73 70 63 84 50 84C37 84 27 70 27 54Z\" fill=\"#c98d5a\"/><ellipse cx=\"41\" cy=\"42\" rx=\"7\" ry=\"3\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"50\" cy=\"73\" rx=\"12\" ry=\"9.5\" fill=\"#f5e0c4\"/><circle cx=\"44\" cy=\"44\" r=\"1.7\" fill=\"#f5e0c4\"/><circle cx=\"56.5\" cy=\"45.5\" r=\"1.5\" fill=\"#f5e0c4\"/><circle cx=\"50.5\" cy=\"41\" r=\"1.3\" fill=\"#f5e0c4\"/><ellipse cx=\"40.5\" cy=\"57\" rx=\"3.6\" ry=\"4.5\" fill=\"#231c1a\"/><circle cx=\"41.76\" cy=\"55.29\" r=\"1.296\" fill=\"#fff\"/><ellipse cx=\"59.5\" cy=\"57\" rx=\"3.6\" ry=\"4.5\" fill=\"#231c1a\"/><circle cx=\"60.76\" cy=\"55.29\" r=\"1.296\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"69.2\" rx=\"4\" ry=\"2.9\" fill=\"#2d1d14\"/><path d=\"M50 72.2q-2.6 3.6-5.4 1.6M50 72.2q2.6 3.6 5.4 1.6\" fill=\"none\" stroke=\"#2d1d14\" stroke-width=\"1.3\" stroke-linecap=\"round\"/><ellipse cx=\"32\" cy=\"65\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b6b\" opacity=\"0.32\"/><ellipse cx=\"68\" cy=\"65\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b6b\" opacity=\"0.32\"/>"},{"zh":"浣熊","en":"Raccoon","bg":["#e4c654","#9c7f17"],"svg":"<ellipse cx=\"50\" cy=\"104\" rx=\"33\" ry=\"24\" fill=\"#6d727e\"/><ellipse cx=\"50\" cy=\"85\" rx=\"20.46\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><path d=\"M22 46L25 20L44 33Z\" fill=\"#9aa0ab\" stroke=\"#9aa0ab\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M78 46L75 20L56 33Z\" fill=\"#9aa0ab\" stroke=\"#9aa0ab\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M27.5 39L29 27L38 33Z\" fill=\"#3a3d46\"/><path d=\"M72.5 39L71 27L62 33Z\" fill=\"#3a3d46\"/><ellipse cx=\"50\" cy=\"59\" rx=\"29\" ry=\"25\" fill=\"#9aa0ab\"/><ellipse cx=\"38\" cy=\"43\" rx=\"8\" ry=\"3.2\" fill=\"#fff\" opacity=\".16\"/><path d=\"M50 38C46 44 46 50 50 54C54 50 54 44 50 38Z\" fill=\"#eef0f3\"/><path d=\"M22 57C26 49 37 49 44 55C47 57.5 53 57.5 56 55C63 49 74 49 78 57C74 64 64 64 57 61C53 59.5 47 59.5 43 61C36 64 26 64 22 57Z\" fill=\"#3a3d46\"/><ellipse cx=\"50\" cy=\"70\" rx=\"14\" ry=\"10\" fill=\"#eef0f3\"/><circle cx=\"38.5\" cy=\"56.4\" r=\"3.1\" fill=\"#fff\"/><circle cx=\"61.5\" cy=\"56.4\" r=\"3.1\" fill=\"#fff\"/><circle cx=\"39\" cy=\"56.8\" r=\"1.8\" fill=\"#151619\"/><circle cx=\"61\" cy=\"56.8\" r=\"1.8\" fill=\"#151619\"/><ellipse cx=\"50\" cy=\"65.6\" rx=\"4.2\" ry=\"3\" fill=\"#1d1f24\"/><path d=\"M50 68.8q-2.6 3.6-5.4 1.6M50 68.8q2.6 3.6 5.4 1.6\" fill=\"none\" stroke=\"#1d1f24\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><ellipse cx=\"29\" cy=\"68\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b8a\" opacity=\"0.3\"/><ellipse cx=\"71\" cy=\"68\" rx=\"5.2\" ry=\"3\" fill=\"#ff7b8a\" opacity=\"0.3\"/>"},{"zh":"鳄鱼","en":"Crocodile","bg":["#e9905c","#a24a2a"],"svg":"<ellipse cx=\"50\" cy=\"106\" rx=\"34\" ry=\"24\" fill=\"#3f8a43\"/><ellipse cx=\"50\" cy=\"87\" rx=\"21.08\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><ellipse cx=\"50\" cy=\"58\" rx=\"27\" ry=\"21\" fill=\"#5fae5a\"/><circle cx=\"36\" cy=\"40\" r=\"10.5\" fill=\"#5fae5a\"/><circle cx=\"64\" cy=\"40\" r=\"10.5\" fill=\"#5fae5a\"/><path d=\"M24 64C24 58 32 56 50 56C68 56 76 58 76 64C76 76 66 83 50 83C34 83 24 76 24 64Z\" fill=\"#5fae5a\"/><path d=\"M27 70Q50 78 73 70\" stroke=\"#3f8a43\" stroke-width=\"2.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M33 71.6l2.4 3.4 2.4-2.6M43 73.6l2.2 3.4 2.2-3M52.6 73.6l2.2 3.4 2.2-3.4M62.2 72.4l2.4 3 2.4-3.4\" fill=\"#fff\" stroke=\"#fff\" stroke-width=\"1\" stroke-linejoin=\"round\"/><ellipse cx=\"50\" cy=\"78.5\" rx=\"14\" ry=\"3.6\" fill=\"#cfe8a0\" opacity=\".7\"/><ellipse cx=\"43.5\" cy=\"61\" rx=\"2.2\" ry=\"1.5\" fill=\"#3f8a43\"/><ellipse cx=\"56.5\" cy=\"61\" rx=\"2.2\" ry=\"1.5\" fill=\"#3f8a43\"/><path d=\"M40 48l3-3 3 3 3-3 3 3 3-3 3 3\" stroke=\"#3f8a43\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\" opacity=\".8\"/><circle cx=\"36\" cy=\"39.5\" r=\"7\" fill=\"#fff6c8\"/><circle cx=\"64\" cy=\"39.5\" r=\"7\" fill=\"#fff6c8\"/><ellipse cx=\"36.8\" cy=\"40\" rx=\"2.6\" ry=\"5\" fill=\"#1f2a1a\"/><ellipse cx=\"63.2\" cy=\"40\" rx=\"2.6\" ry=\"5\" fill=\"#1f2a1a\"/><circle cx=\"38\" cy=\"37.6\" r=\"1.4\" fill=\"#fff\"/><circle cx=\"64.4\" cy=\"37.6\" r=\"1.4\" fill=\"#fff\"/><ellipse cx=\"32\" cy=\"33\" rx=\"5\" ry=\"2.2\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"60\" cy=\"33\" rx=\"5\" ry=\"2.2\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"28\" cy=\"66\" rx=\"5.2\" ry=\"3\" fill=\"#ff8a7a\" opacity=\"0.3\"/><ellipse cx=\"72\" cy=\"66\" rx=\"5.2\" ry=\"3\" fill=\"#ff8a7a\" opacity=\"0.3\"/>"},{"zh":"小猫","en":"Kitten","bg":["#f2a7c3","#b45a82"],"svg":"<ellipse cx=\"50\" cy=\"106\" rx=\"30\" ry=\"22\" fill=\"#8d93a0\"/><ellipse cx=\"50\" cy=\"89\" rx=\"18.6\" ry=\"6\" fill=\"#000\" opacity=\".18\"/><path d=\"M25 50L26 24L45 36Z\" fill=\"#b9bec8\" stroke=\"#b9bec8\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M75 50L74 24L55 36Z\" fill=\"#b9bec8\" stroke=\"#b9bec8\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M30 43L30.5 30L39 37Z\" fill=\"#f6a6b8\"/><path d=\"M70 43L69.5 30L61 37Z\" fill=\"#f6a6b8\"/><circle cx=\"50\" cy=\"60\" r=\"27\" fill=\"#b9bec8\"/><path d=\"M44 34.5q1 3.4 0 6.6M50 33.6v7.6M56 34.5q-1 3.4 0 6.6\" stroke=\"#8d93a0\" stroke-width=\"2.6\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M30 63C30 54 40 52 50 58C60 52 70 54 70 63C70 76 60 84 50 84C40 84 30 76 30 63Z\" fill=\"#fbfbfd\"/><ellipse cx=\"39\" cy=\"44\" rx=\"8\" ry=\"3.2\" fill=\"#fff\" opacity=\".16\"/><ellipse cx=\"39\" cy=\"58\" rx=\"5.2\" ry=\"6.2\" fill=\"#2c2430\"/><circle cx=\"40.82\" cy=\"55.644\" r=\"1.8719999999999999\" fill=\"#fff\"/><ellipse cx=\"61\" cy=\"58\" rx=\"5.2\" ry=\"6.2\" fill=\"#2c2430\"/><circle cx=\"62.82\" cy=\"55.644\" r=\"1.8719999999999999\" fill=\"#fff\"/><circle cx=\"37.6\" cy=\"60.6\" r=\"1.2\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"59.6\" cy=\"60.6\" r=\"1.2\" fill=\"#fff\" opacity=\".8\"/><ellipse cx=\"31\" cy=\"67\" rx=\"5.2\" ry=\"3\" fill=\"#ff7f9c\" opacity=\"0.45\"/><ellipse cx=\"69\" cy=\"67\" rx=\"5.2\" ry=\"3\" fill=\"#ff7f9c\" opacity=\"0.45\"/><path d=\"M47.6 65h4.8l-2.4 2.8z\" fill=\"#ef7c95\" stroke=\"#ef7c95\" stroke-width=\"1.2\" stroke-linejoin=\"round\"/><path d=\"M50 68q-2.6 3.6-5.4 1.6M50 68q2.6 3.6 5.4 1.6\" fill=\"none\" stroke=\"#8a5a66\" stroke-width=\"1.3\" stroke-linecap=\"round\"/><path d=\"M36 69l-13-2M36 72l-12 2.4M64 69l13-2M64 72l12 2.4\" stroke=\"#8d93a0\" stroke-width=\"1\" opacity=\".8\" stroke-linecap=\"round\"/><g transform=\"translate(4 7)\"><path d=\"M60 27q4-6 9-2q-3 5-9 2zM60 27q-1-7 5-8q1 6-5 8z\" fill=\"#ff8fb1\"/><circle cx=\"60.5\" cy=\"27\" r=\"2\" fill=\"#ffd0de\"/></g>"}];
/* ==== src/app/05-audio.js ==== */
/* Sound: songs, the clock of the game, preview, lobby music, all the small noises. DN.Audio, see dev/CONTRACT.md.
   The clock runs on performance.now() and leans gently on what the sound card says, so it is smooth, never goes back and also runs when there is no sound at all.
   Extra, not in the contract: events 'songpause' (the phone took the sound away: a call, another app, headphones pulled out), now() (what is sounding and on which beat), sfx options step (steps up a scale), kit (one sound from another kit, to try it).
   kit(id): the sounds of the hands: drum, bell, clap, chip, anything else = the usual ones; read from DN.Store.s.gear.sound when a song starts. swell(kind, vol): the hall: talk c50 c100 fever finish win cheer.
   What phones do to the sound: a break under a third of a second is caught up with, a longer one stops the game cleanly ('songpause'), a context that says it runs but stands still is woken, then made anew. The clock only follows a sound that really moves. */
(function () {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext, MARK = .1, LEAD = .6, SR = 44100;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  let ctx = null, music, sfxBus, hall, ana, lob, bins, cur = null, kept = [], loading = null, queue = Promise.resolve(), shut = null;
  const V = { music: .9, sfx: .8 }, HEAD = .94, now = () => performance.now() / 1000, sleep = ms => new Promise(r => setTimeout(r, ms));
  const run = () => !!ctx && ctx.state === 'running';

  /* ---- the context, and getting it to speak */
  function make() {
    if (ctx || !AC) return ctx;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return ctx = null; } }
    music = ctx.createGain(); music.gain.value = V.music * HEAD; music.connect(ctx.destination);                 // straight out: a compressor would add a delay that the clock does not know
    lob = ctx.createGain(); lob.gain.value = V.music * .5; lob.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = V.sfx; const c = ctx.createDynamicsCompressor(); c.threshold.value = -9; c.knee.value = 4; c.ratio.value = 14; c.attack.value = .002; c.release.value = .09; const o = ctx.createGain(); o.gain.value = .95; sfxBus.connect(c); c.connect(o); o.connect(ctx.destination);
    hall = ctx.createGain(); hall.gain.value = V.sfx; const hl = ctx.createDynamicsCompressor(); hl.threshold.value = -16; hl.knee.value = 8; hl.ratio.value = 8; hl.attack.value = .004; hl.release.value = .15; hall.connect(hl); hl.connect(ctx.destination);
    ana = ctx.createAnalyser(); ana.fftSize = 1024; ana.smoothingTimeConstant = .55; ana.minDecibels = -80; ana.maxDecibels = -14; bins = new Uint8Array(ana.frequencyBinCount); music.connect(ana);
    ctx.onstatechange = () => { if (run()) return woke(); if (P && P.heard && P.on) lost(); if (!quiet && !document.hidden && tapped && ctx.state !== 'closed') again(); };
    return ctx;
  }
  const again = () => { try { const p = ctx.resume(); if (p) p.catch(() => 0); } catch (e) { /* closed */ } };
  /* the old context is beyond help (it happens after long calls): a new one takes over, everything that was sounding goes on in it */
  function renew() { const old = ctx; if (old) { old.onstatechange = null; for (const o of [P, W, M]) if (o) o.src = null; din = null; voices = 0; ctx = null; try { const p = old.close(); if (p) p.catch(() => 0); } catch (e) { /* closed */ } } make(); if (ctx) { if (run()) woke(); else again(); } }
  /* iPhone: with an <audio> element playing (or the audio session set to playback) the switch at the side does not silence the game */
  function loud() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* old Safari */ }
    if (!ios) return;
    if (!shut) { const n = 4410, b = new Uint8Array(44 + n), d = new DataView(b.buffer), s = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; s(0, 'RIFF'); d.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8820, true); d.setUint32(28, 8820, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); s(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44); shut = document.createElement('audio'); shut.setAttribute('playsinline', ''); shut.setAttribute('x-webkit-airplay', 'deny'); shut.loop = true; shut.preload = 'auto'; shut.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); shut.onpause = () => { if (!mine) unplugged(); mine = false; }; }
    if (shut.paused) { const p = shut.play(); if (p) p.catch(() => 0); }
  }
  let tapped = false, mine = false, failAt = 0, seenC = -1, seenT = 0;
  const rest = () => { if (shut && !shut.paused) { mine = true; shut.pause(); } };
  /* the phone stopped the silent element: headphones out, Siri. Nobody wants the song on the loudspeaker then */
  function unplugged() { const p = P; if (p && p.on && !p.loop && !document.hidden) sleep(250).then(() => { if (P === p && p.on && shut.paused && !document.hidden) { A.pause(); DN.emit('songpause', { why: 'route' }); } }); }
  function unlock() {
    if (!make()) return Promise.resolve(false); tapped = true; const n = now();
    if (ctx.state === 'closed' || !run() && failAt && n - failAt > 2.5 || run() && ctx.currentTime === seenC && n - seenT > .5) { failAt = 0; renew(); if (!ctx) return Promise.resolve(false); }      // it did not come back, or stands still
    if (n - seenT > .5 || ctx.currentTime !== seenC) { seenC = ctx.currentTime; seenT = n; } loud();
    if (!run()) { try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) { /* fine */ } }
    bake();
    if (run()) { failAt = 0; return Promise.resolve(true); }
    let p; try { p = ctx.resume(); } catch (e) { /* closed */ } return Promise.race([p ? p.catch(() => 0) : sleep(50), sleep(700)]).then(() => { if (run()) { failAt = 0; woke(); } else if (!failAt) failAt = n; return run(); });
  }
  for (const e of ['pointerdown', 'touchend', 'mousedown', 'keydown', 'click']) window.addEventListener(e, () => { if (!run() || !tapped || shut && shut.paused || ctx.currentTime === seenC || now() - seenT > 9) unlock(); }, { capture: true, passive: true });
  document.addEventListener('WeixinJSBridgeReady', () => { try { window.WeixinJSBridge.invoke('getNetworkType', {}, () => unlock()); } catch (e) { /* not WeChat */ } });
  const back = () => { if (document.hidden || !ctx || !tapped) return; quiet = false; loud(); if (!run()) again(); else if (P && P.on) P.moved = now(); };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return back(); rest(); hush(din, .1); din = null;
    sleep(400).then(() => { if (document.hidden && run() && !(P && P.on)) { quiet = true; ctx.suspend().catch(() => 0); } });          // nothing to be heard: the phone may sleep
  });
  window.addEventListener('pageshow', back); window.addEventListener('focus', back); document.addEventListener('resume', back);
  let quiet = false;
  /* the sound came (back): a song that is running in silence gets its sound at the right place */
  function woke() { seenC = -1; seenT = now(); if (P && P.on && !P.src) feed(); if (M.on && !M.src) lobby(); if (W && !W.src) hear(); }
  function lost(why = 'interrupted') { if (quiet) return; const p = P; sleep(350).then(() => { if (P === p && p.on && !run()) { A.pause(); DN.emit('songpause', { why }); } }); }

  /* ---- files */
  const decode = ab => new Promise((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); });
  /* where the marker click stands: every browser adds its own bit of silence at the start of an mp3 */
  function findMark(buf) {
    const d = buf.getChannelData(0), r = buf.sampleRate, n = Math.min(d.length, Math.floor(r * .4)), h = Math.ceil(r * .0009), w = []; for (let i = -h; i <= h; i++) { const t = i / r; w.push(Math.cos(6.28318530718 * 3000 * t) * Math.exp(-((t / .00035) ** 2))); }
    let top = -1; for (let i = 0; i < n; i++) if (top < 0 || Math.abs(d[i]) > Math.abs(d[top])) top = i;
    if (Math.abs(d[top]) < .08) return null;
    const c = i => { let s = 0; for (let k = -h; k <= h; k++) s += (d[i + k] || 0) * w[k + h]; return s; }; let b = top, bv = -1; for (let i = Math.max(h, top - h); i <= top + h; i++) { const v = c(i); if (v > bv) { bv = v; b = i; } }
    const l = c(b - 1), g = c(b + 1), q = l - 2 * bv + g; return (b + (q ? .5 * (l - g) / q : 0)) / r;
  }
  function load(id) {
    if (cur && cur.id === id && (cur.buf || !ctx)) return Promise.resolve(cur);
    if (loading && loading.id === id) return loading.p;
    const s = DN.song(id); if (!s) return Promise.reject(new Error('no song ' + id)); make(); const had = kept.find(o => o.id === id && o.song === s); if (had) { loading = null; return Promise.resolve(cur = had); }
    if (P && !P.on && !P.held) P.buf = null;
    const job = loading = { id }, wait = queue; job.p = queue = (async () => {
      await wait.catch(() => 0);                                                                        // one at a time
      if (!ctx) return cur = { id, song: s, buf: null, t0: 0 };
      const ab = await DN.Files.bin(s.file, false);
      spare(1); if (cur && !kept.includes(cur)) cur = null;                                            // a decoded song is 30 MB: at most two of them, the one that sounds and this one
      const buf = await decode(ab), m = findMark(buf), o = { id, song: s, buf, t0: m === null ? LEAD : m + LEAD - MARK, mark: m }; kept.unshift(o); if (loading === job) { cur = o; loading = null; } return o;
    })(); job.p.catch(() => { if (loading === job) loading = null; }); return job.p;
  }
  /* keeps n decoded songs: first those that sound or wait in a pause */
  const inUse = o => P && P.buf === o.buf && (P.on || P.held) || W && W.id === o.id, spare = n => { kept = kept.filter(inUse).concat(kept.filter(o => !inUse(o))).slice(0, n); };

  /* ---- the clock. P = the song that is played: { song, z: performance time of beat 0, zc: context time at which beat 0 leaves the speaker, src, gain, on } */
  let P = null, lat = .02;
  function heardAt() {
    /* context time of what the ear gets now */
    const c = ctx.currentTime; let l = ctx.outputLatency; if (!(l > 0 && l < .7)) l = null;
    let x = null; if (ctx.getOutputTimestamp) { try { const s = ctx.getOutputTimestamp(); if (s && s.contextTime > 0 && s.performanceTime > 0) { const y = s.contextTime + (performance.now() - s.performanceTime) / 1000, d = c - y; if (d > -.01 && d < .6 && (l === null || Math.abs(d - l) < .08)) x = y; } } catch (e) { /* not there */ } }
    if (x === null) x = c - (l === null ? Math.max(ios ? .018 : .012, ctx.baseLatency || 0) : l);
    lat += (c - x - lat) * .1; return x;
  }
  function tick(p) {
    /* song time now, p.z follows the sound as long as the sound moves */
    const n = now(), gap = Math.max(0, n - p.seen), dt = Math.min(.25, gap); p.seen = n; let t = n - p.z;
    if (p.src) { const c = ctx.currentTime; if (c !== p.ct) { p.ct = c; p.moved = n; } } const live = p.src && run() && n - p.moved < .2;
    if (gap > .8 && p.on && !p.loop) {                    // the whole page stood still. If the sound stood still too, the song goes on where it was
      const e = live ? heardAt() - p.zc - t : 0; if (live) { if (e < -.3 && e > -gap - .6) { p.z -= e; t += e; } } else if (gap > 2.5 && !document.hidden) { p.z += gap; t -= gap; sleep(0).then(() => { if (P === p && p.on) { A.pause(); DN.emit('songpause', { why: 'gap' }); } }); }
    }
    if (live && dt > 0) {
      const e = heardAt() - p.zc - t, a = Math.abs(e); p.err = e;
      if (a < 5) { const k = Math.min(1, dt / (p.fresh > 0 ? .12 : .6)), cap = dt * (t < -.25 ? .8 : a > .045 ? .3 : .03); p.fresh -= dt; const c = DN.clamp(e * k, -cap, cap); p.z -= c; t += c; }
    }
    if (t < p.top) t = p.top; p.top = t; return t;
  }
  function source(buf, out, vol, fade, when) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.connect(g); g.connect(out); if (fade > 0) { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + fade); } else g.gain.value = vol; return { s, g }; }
  function hush(o, fade) { if (!o || !o.src) return; const { src, gain } = o; o.src = null; try { const c = ctx.currentTime; gain.gain.cancelScheduledValues(c); gain.gain.setValueAtTime(gain.gain.value, c); gain.gain.linearRampToValueAtTime(0, c + fade); src.stop(c + fade + .02); src.onended = () => { src.disconnect(); gain.disconnect(); }; } catch (e) { /* had not begun */ } }
  /* give the running clock its sound */
  function feed() {
    const p = P; if (!p || !p.buf || !run()) return; const c = ctx.currentTime, t = tick(p), ahead = .05, pre = p.loop ? 0 : .08, first = Math.max(p.from - pre, t + ahead + lat), when = c + first - t - lat, at = p.t0 + first, o = source(p.buf, p.out || music, 1, p.fade || 0, when);
    if (p.loop) { o.s.loop = true; o.s.start(when, ((first % p.loop) + p.loop) % p.loop); } else if (at < p.buf.duration) o.s.start(when, Math.max(0, at)); else return;
    p.src = o.s; p.gain = o.g; p.zc = when - first; p.heard = true; p.fresh = 1; p.fed = p.moved = now(); p.off = 0;
  }
  function begin(o) { const n = now(); P = Object.assign({ on: true, src: null, z: n - o.at, seen: n, top: -1e9, fresh: 1, err: 0, zc: 0 }, o); feed(); watch(); return P; }
  /* looks after the song: catches up after a break, wakes a sound that stands still, says when it is over */
  let dog = 0;
  function watch() {
    clearInterval(dog); dog = setInterval(() => {
      const p = P; if (!p || !p.on) return clearInterval(dog); const t = tick(p), n = now(); if (P !== p || !p.on) return;
      if (p.src && run() && !document.hidden) {
        const still = n - p.moved; if (still < .2) { p.sick = 0; p.off = Math.abs(p.err) > .12 && n - p.fed > 1 ? p.off + 1 : 0; if (p.off > 4 && (p.again = (p.again || 0) + 1) < 9) { hush(p, .03); p.fade = .06; feed(); } }
        else if (still > .9 && !p.sick) { p.sick = 1; ctx.suspend().then(() => ctx && ctx.resume()).catch(() => 0); }
        else if (still > 2 && p.sick === 1) { p.sick = 2; renew(); lost('silent'); }
      }
      if (!p.src && run() && p.buf && !p.loop) feed(); if (!p.loop && t >= p.len) { p.on = false; p.over = true; clearInterval(dog); DN.emit('songend', { id: p.id }); }
    }, 60);
  }

  /* ---- preview of the chorus, lobby music */
  let W = null; const M = { on: false, src: null, gain: null, buf: null, zc: 0 };
  function hear() {
    const w = W; if (!w || !w.buf || !run() || w.src) return; const s = w.song, q = 60 / s.bpm, c = s.secs.find(x => x.kind === 'chorus') || s.secs[0], n = Math.min(c.n, 32), o = source(w.buf, music, .9, .35, ctx.currentTime + .03);
    o.s.loop = true; o.s.loopStart = w.t0 + c.at * q; o.s.loopEnd = o.s.loopStart + n * q; w.from = c.at; w.n = n; w.zc = ctx.currentTime + .03; o.s.start(w.zc, o.s.loopStart); w.src = o.s; w.gain = o.g; mute(true);
  }
  const mute = on => { if (M.gain) { const c = ctx.currentTime, g = M.gain.gain; g.cancelScheduledValues(c); g.setValueAtTime(g.value, c); g.linearRampToValueAtTime(on ? 0 : 1, c + (on ? .3 : 1.2)); } };
  const LOB = { file: 'songs/lobby.mp3', bpm: 92, beats: 32 };
  async function lobby() {
    if (!make()) return; if (!M.buf) { if (M.wait) return; M.wait = true; try { const b = await decode(await DN.Files.bin(LOB.file, false)), m = findMark(b); M.buf = b; M.t0 = (m === null ? MARK : m) + LEAD - MARK; } catch (e) { M.fail = true; } M.wait = false; }
    if (!M.on || M.src || !run() || !M.buf) return; const c = ctx.currentTime + .05, o = source(M.buf, lob, 1, 1.4, c); o.s.loop = true; o.s.loopStart = M.t0; o.s.loopEnd = M.t0 + LOB.beats * 60 / LOB.bpm; o.s.start(c, M.t0); M.src = o.s; M.gain = o.g; M.zc = c; if (W && W.src || P && P.on) mute(true);
  }

  /* ---- noises: worked out once, a few milliseconds of work at a time */
  const N = (() => { const r = DN.rng('noise'), a = new Float32Array(SR * 2); for (let i = 0; i < a.length; i++) a[i] = r() * 2 - 1; return a; })(), TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12);
  const buf = d => new Float32Array(Math.ceil(d * SR));
  const tone = (o, at, f, g, dec, { att = .001, f2 = f, slide = .03, fm = 0, r = 2, idec = dec / 3, h = null } = {}) => { const a = Math.floor(at * SR), n = Math.min(o.length - a, Math.floor(dec * 7 * SR)); let p = 0, q = 0; for (let i = 0; i < n; i++) { const t = i / SR, w = f2 + (f - f2) * Math.exp(-t / slide); p += w / SR; q += w * r / SR; let v = Math.sin(TAU * p + (fm ? fm * Math.exp(-t / idec) * Math.sin(TAU * q) : 0)); if (h) for (const [k, l] of h) v += l * Math.sin(TAU * p * k); o[a + i] += v * g * Math.min(1, t / att) * Math.exp(-t / dec); } };
  /* noise through a band filter whose middle moves from f to f2 */
  const hiss = (o, at, f, q, g, dec, { att = .001, f2 = f, dur = dec * 7, off = 0, hold = 0 } = {}) => { const a = Math.floor(at * SR), n = Math.min(o.length - a, Math.floor(dur * SR)); let s1 = 0, s2 = 0; for (let i = 0; i < n; i++) { const t = i / SR, k = 1 / q, w = Math.tan(Math.PI * Math.min(18000, f * (f2 / f) ** (i / n)) / SR), d = 1 / (1 + w * (w + k)), x = N[(i + off * 997) % N.length], hp = (x - (w + k) * s1 - s2) * d, bp = w * hp + s1; s1 = w * hp + bp; const lp = w * bp + s2; s2 = w * bp + lp; o[a + i] += bp * k * g * Math.min(1, t / att) * (t < hold ? 1 : Math.exp(-(t - hold) / dec)) * Math.min(1, (n - i) / 500); } };
  const chord = (o, at, ms, g, dec, opt) => ms.forEach((m, i) => tone(o, at + (opt && opt.roll || 0) * i, hz(m), g, dec, opt));
  const clapAt = (o, at, g, k) => { const f = 900 + 1300 * ((k * .618) % 1); for (const d of [0, .006, .011]) hiss(o, at + d, f, 1.1, g, d === .011 ? .03 : .004, { off: k * 7 + d * 1000 | 0 }); };
  const E = { att: .0012, fm: 1.1, r: 3.5 };
  /* everything pitched is written around C; songs carry their key, sfx() moves the sound to it */
  const MAKE = {
    tap(o = buf(.07)) { hiss(o, 0, 3200, .9, .55, .006); tone(o, 0, 1150, .3, .012, { f2: 800, slide: .008 }); return o; },
    wrong(o = buf(.24)) { tone(o, 0, 196, .4, .05, { f2: 138, slide: .04, h: [[2, .4], [3, .3], [5, .15]] }); hiss(o, 0, 700, 1, .3, .012); return o; },
    ok(o = buf(.25)) { hiss(o, 0, 5200, .8, .4, .008); tone(o, 0, 140, .6, .035, { f2: 70, slide: .015 }); tone(o, 0, hz(84), .2, .05, E); return o; },
    perfect(o = buf(.62)) { hiss(o, 0, 7600, .7, .42, .012); tone(o, 0, 170, .4, .028, { f2: 80, slide: .012 }); tone(o, 0, hz(84), .3, .08, E); tone(o, .001, hz(88), .14, .06, E); tone(o, .03, hz(91), .26, .1, E); tone(o, .03, hz(96), .1, .08); return o; },
    great(o = buf(.45)) { hiss(o, 0, 6200, .7, .36, .01); tone(o, 0, 160, .3, .03, { f2: 80, slide: .012 }); tone(o, 0, hz(79), .32, .075, E); tone(o, .002, hz(84), .18, .06, E); return o; },
    good(o = buf(.32)) { hiss(o, 0, 4200, .7, .3, .008); tone(o, 0, hz(72), .36, .07, { att: .001, fm: .6, r: 2 }); return o; },
    bad(o = buf(.26)) { hiss(o, 0, 900, .8, .4, .02); tone(o, 0, 233, .34, .045, { f2: 185, slide: .05, h: [[2, .3], [3, .2]] }); return o; },
    miss(o = buf(.3)) { hiss(o, 0, 600, .8, .35, .04, { f2: 220 }); tone(o, 0, 150, .4, .055, { f2: 82, slide: .05 }); return o; },
    combo(o = buf(.7)) { [72, 76, 79, 84].forEach((m, i) => tone(o, i * .042, hz(m), .24, i === 3 ? .16 : .07, E)); hiss(o, .126, 8800, .8, .25, .05); return o; },
    *fever() { const o = buf(1.5); hiss(o, 0, 500, 1.4, .5, .16, { f2: 8500, dur: .5, att: .2, hold: .42 }); yield; for (let i = 0; i < 8; i++) { tone(o, .1 + i * .05, hz([60, 64, 67, 72, 76, 79, 84, 88][i]), .17, .13, { fm: 1.6, r: 1 }); if (i & 1) yield; } for (const m of [72, 76, 79, 84, 86]) { tone(o, .52, hz(m), .15, .3, { fm: 1.4, r: 1 }); yield; } hiss(o, .52, 8200, .5, .35, .18); tone(o, .52, 120, .6, .13, { f2: 45, slide: .05 }); return o; },
    ui(o = buf(.09)) { tone(o, 0, 1250, .36, .013, { f2: 1700, slide: .01 }); hiss(o, 0, 5200, 1, .16, .004); return o; },
    back(o = buf(.12)) { tone(o, 0, 1250, .34, .02, { f2: 760, slide: .016 }); hiss(o, 0, 3000, 1, .14, .005); return o; },
    open(o = buf(.34)) { hiss(o, 0, 900, 1.2, .3, .05, { f2: 6500, att: .05, dur: .22, hold: .08 }); tone(o, .06, hz(79), .2, .06, E); tone(o, .11, hz(84), .2, .08, E); return o; },
    pick(o = buf(.3)) { tone(o, 0, hz(76), .3, .035, E); tone(o, .055, hz(83), .3, .075, E); hiss(o, 0, 6200, 1, .16, .006); return o; },
    buy(o = buf(.75)) { hiss(o, 0, 5200, 1.5, .4, .012); [84, 88, 91, 96].forEach((m, i) => tone(o, .05 + i * .06, hz(m), .22, .11, E)); hiss(o, .05, 9200, 2, .3, .09); return o; },
    star(o = buf(.95)) { tone(o, 0, 130, .5, .06, { f2: 60, slide: .03 }); chord(o, 0, [84, 91, 96], .22, .22, { fm: 1.5, r: 3.5, roll: .02 }); hiss(o, 0, 9000, .8, .32, .1); return o; },
    count(o = buf(.22)) { tone(o, 0, hz(76), .42, .04, { h: [[2, .3], [3, .12]] }); hiss(o, 0, 3600, 1, .22, .005); return o; },
    go(o = buf(.9)) { chord(o, 0, [72, 79, 84, 88], .2, .17, { fm: 1.3, r: 1, h: [[2, .25]] }); tone(o, 0, 160, .6, .09, { f2: 50, slide: .03 }); hiss(o, 0, 5200, .6, .4, .1); return o; },
    *win() { const o = buf(2.4), f = { fm: 1.5, r: 1, h: [[2, .3], [3, .15]] }, a = [[0, [67, 72, 76]], [.16, [67, 72, 76]], [.24, [67, 72, 76]], [.4, [69, 72, 77]], [.6, [71, 74, 79]], [.8, [72, 76, 79, 84]]]; for (const [t, c] of a) { const z = t === .8; for (const m of c) { tone(o, t, hz(m), .15, z ? .55 : .075, f); if (z) yield; } tone(o, t, hz(c[0] - 24), .3, z ? .3 : .06, { h: [[2, .3]] }); yield; } hiss(o, .8, 7600, .5, .4, .35); tone(o, .8, 120, .5, .16, { f2: 45, slide: .05 }); [84, 88, 91, 96].forEach((m, i) => tone(o, 1.05 + i * .07, hz(m), .1, .2, E)); return o; },
    *lose() { const o = buf(1.6), f = { fm: .9, r: 1, h: [[2, .25]], att: .01 }; chord(o, 0, [67, 72, 76], .16, .16, f); yield; chord(o, .26, [65, 71, 74], .16, .16, f); yield; for (const m of [63, 67, 72]) { tone(o, .52, hz(m), .17, .4, f); yield; } tone(o, .52, hz(48), .3, .3); return o; },
    clap(o = buf(.24)) { for (let i = 0; i < 3; i++) clapAt(o, i * .004, .5, i); return o; },
    coin(o = buf(.5)) { tone(o, 0, hz(88), .26, .03, { h: [[2, .3], [3.01, .2]] }); tone(o, .065, hz(93), .3, .1, { h: [[2, .3], [3.01, .22]] }); return o; },
    *finish() { const o = buf(1.9); hiss(o, 0, 4200, .4, .5, .3); hiss(o, 0, 900, .5, .5, .09); tone(o, 0, 150, .9, .2, { f2: 40, slide: .05 }); chord(o, 0, [60, 67, 72, 76, 79, 84], .12, .5, { fm: 1.7, r: 1, h: [[2, .3]] }); yield; [84, 88, 91, 96, 100].forEach((m, i) => tone(o, .12 + i * .055, hz(m), .1, .2, E)); return o; }
  };
  /* ---- kits: other sounds for the hands. Those in TUNE play the note of the song that sounds at that moment, the others are moved to its key */
  const sq = (o, at, f, g, dec, { f2 = f, slide = .02, duty = .5 } = {}) => { const a = Math.floor(at * SR), n = Math.min(o.length - a, Math.floor(dec * 6 * SR)); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR, w = (f2 + (f - f2) * Math.exp(-t / slide)) / SR; p += w; p -= Math.floor(p); let v = p < duty ? 1 : -1; const b = x => x < w ? (x / w) * 2 - (x / w) ** 2 - 1 : x > 1 - w ? ((x - 1) / w) ** 2 + 2 * (x - 1) / w + 1 : 0; v += b(p) - b((p - duty + 1) % 1); o[a + i] += v * g * Math.min(1, t / .0008) * Math.max(0, Math.ceil(Math.exp(-t / dec) * 15 - .5) / 15); } };
  const B1 = { att: .0008, fm: 1.5, r: 3.5, idec: .05 };
  const KITS = {
    drum: {
      tap(o = buf(.1)) { hiss(o, 0, 2400, 1, .5, .007); tone(o, 0, 330, .5, .02, { f2: 215, slide: .012 }); return o; },
      ok(o = buf(.2)) { hiss(o, 0, 1900, .8, .5, .012); tone(o, 0, 180, .7, .045, { f2: 98, slide: .02 }); return o; },
      perfect(o = buf(.4)) { hiss(o, 0, 3400, .5, .5, .045); tone(o, 0, 240, .5, .05, { f2: 185, slide: .012 }); tone(o, 0, hz(60), .5, .07, { f2: hz(48), slide: .03 }); hiss(o, .002, 9200, .8, .34, .07); return o; },
      great(o = buf(.3)) { tone(o, 0, hz(67), .62, .06, { f2: hz(55), slide: .025 }); hiss(o, 0, 2600, .8, .42, .014); return o; },
      good(o = buf(.26)) { tone(o, 0, hz(55), .6, .055, { f2: hz(43), slide: .03 }); hiss(o, 0, 1100, .8, .25, .01); return o; } },
    bell: {
      tap(o = buf(.4)) { tone(o, 0, hz(84), .42, .06, B1); hiss(o, 0, 7000, 1, .12, .003); return o; },
      ok(o = buf(.4)) { tone(o, 0, hz(84), .4, .075, B1); tone(o, 0, hz(72), .25, .06); hiss(o, 0, 5200, 1, .18, .005); return o; },
      perfect(o = buf(.75)) { tone(o, 0, hz(84), .34, .12, B1); tone(o, .03, hz(96), .3, .13, B1); tone(o, .001, hz(91), .1, .1); hiss(o, 0, 9000, 1, .2, .02); return o; },
      great(o = buf(.5)) { tone(o, 0, hz(84), .42, .1, B1); hiss(o, 0, 7000, 1, .14, .006); return o; },
      good(o = buf(.32)) { tone(o, 0, hz(72), .5, .06, { att: .0012, fm: .5, r: 2 }); return o; } },
    clap: {
      tap(o = buf(.12)) { hiss(o, 0, 1500, 1.1, 1.7, .009); hiss(o, 0, 3000, 1.4, .5, .012); return o; },
      ok(o = buf(.2)) { clapAt(o, 0, 1.7, 2); return o; },
      perfect(o = buf(.4)) { for (let i = 0; i < 4; i++) clapAt(o, i * .0035, .95, i); hiss(o, .012, 2100, .7, .5, .07); tone(o, .012, hz(91), .2, .1, E); return o; },
      great(o = buf(.24)) { clapAt(o, 0, 1.3, 1); clapAt(o, .004, 1, 3); return o; },
      good(o = buf(.14)) { hiss(o, 0, 850, 1.2, 2.2, .014); return o; } },
    chip: {
      tap(o = buf(.09)) { sq(o, 0, hz(84), .26, .02, { duty: .25 }); return o; },
      ok(o = buf(.16)) { sq(o, 0, hz(72), .28, .03, { f2: hz(84), slide: .015 }); return o; },
      perfect(o = buf(.42)) { [72, 79, 84, 96].forEach((m, i) => sq(o, i * .028, hz(m), .24, i === 3 ? .07 : .02, { duty: i === 3 ? .5 : .25 })); return o; },
      great(o = buf(.28)) { sq(o, 0, hz(72), .26, .025, { duty: .25 }); sq(o, .035, hz(84), .26, .05, { duty: .25 }); return o; },
      good(o = buf(.18)) { sq(o, 0, hz(72), .28, .035); return o; } }
  }, TUNE = new Set(['bell', 'chip']);
  let kit = '';

  /* ---- the hall: three loops (people talking, voices that cheer, hands), made once in stereo from one row of samples and played with a slow gain. Goes straight out, so that it does not push the other sounds down */
  const HR = 22050, LOOPS = {
    /* voices: a buzz with vibrato through two resonances ("woo", "yeah"), written round the end into the beginning */
    *roar() { const n = Math.floor(3.7 * HR), o = new Float32Array(n), r = DN.rng('roar'); for (let v = 0; v < 54; v++) { const at = Math.floor(r() * n), k = Math.floor((.6 + r() * .9) * HR), f0 = (r() < .5 ? 200 : 320) * (.8 + r() * .55), up = 1.1 + r() * .45, w1 = TAU * (450 + r() * 480) / HR, w2 = TAU * (1100 + r() * 1000) / HR, am = .5 + r(), vr = 5 + r() * 2, c1 = 1.97 * Math.cos(w1), c2 = 1.96 * Math.cos(w2); let p = r(), a1 = 0, a2 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < k; i++) { const t = i / k; p += f0 * (1 + (up - 1) * Math.sin(Math.PI * Math.min(1, t * 1.25))) * (1 + .012 * Math.sin(vr * TAU * i / HR)) / HR; p -= Math.floor(p); const x = (1 - 2 * p) * .1 + N[(i + v * 3331) % N.length] * .07, y1 = x + c1 * a1 - .9702 * a2, y2 = x + c2 * b1 - .9604 * b2; a2 = a1; a1 = y1; b2 = b1; b1 = y2; o[(at + i) % n] += (y1 * .5 + y2 * .55) * am * Math.sin(Math.PI * t) ** .7; } if (v % 6 === 5) yield; } wash(o, 1500, .9); return o; },
    *hands() { const n = Math.floor(2.9 * HR), o = new Float32Array(n), r = DN.rng('hands'); for (let v = 0; v < 330; v++) { const at = Math.floor(r() * n), f = TAU * (750 + 1500 * r()) / HR, g = .3 + r() ** 2, R = .9 + r() * .04, c = 2 * R * Math.cos(f); let a = 0, b = 0; for (let i = 0; i < 560; i++) { const y = N[(i + v * 577) % N.length] * Math.exp(-i / 90) + c * a - R * R * b; b = a; a = y; o[(at + i) % n] += y * g; } if (v % 60 === 59) yield; } wash(o, 2600, .25); return o; },
    *talk() { const n = Math.floor(4.3 * HR), o = new Float32Array(n), r = DN.rng('talk'); for (let v = 0; v < 46; v++) { let at = Math.floor(r() * n); const f0 = r() < .5 ? 100 + r() * 50 : 180 + r() * 70, am = .4 + r(); let p = r(), a1 = 0, a2 = 0, b1 = 0, b2 = 0; for (let q = 0; q < 5; q++) { const k = Math.floor((.12 + r() * .16) * HR), c1 = 1.95 * Math.cos(TAU * (320 + r() * 420) / HR), c2 = 1.93 * Math.cos(TAU * (850 + r() * 1100) / HR), f = f0 * (.9 + r() * .25); for (let i = 0; i < k; i++) { p += f / HR; p -= Math.floor(p); const x = 1 - 2 * p, y1 = x + c1 * a1 - .9506 * a2, y2 = x + c2 * b1 - .9312 * b2; a2 = a1; a1 = y1; b2 = b1; b1 = y2; o[(at + i) % n] += (y1 + y2 * .5) * am * Math.sin(Math.PI * i / k); } at += Math.floor(k * (.9 + r() * .5)); } if (v % 8 === 7) yield; } wash(o, 600, .3); return o; }
  };
  /* a breath of noise below it, g = share of the loudness */
  function wash(o, f, g) { let e = 0; for (const v of o) e += v * v; e = Math.sqrt(e / o.length) * g; const w = 2 * Math.sin(Math.PI * f / HR); let l = 0, b = 0; for (let i = -2000; i < o.length; i++) { const x = N[(i + 2000 + 4000) % N.length], h = x - l - .9 * b; b += w * h; l += w * b; if (i >= 0) o[i] += b * e * 1.4; } }
  const loops = {}; function packLoop(o) { const n = o.length, m = Math.floor(n * .37); let e = 0; for (const v of o) e += v * v; e = .1 / Math.sqrt(e / n); const b = ctx.createBuffer(2, n, HR), L = b.getChannelData(0), R = b.getChannelData(1); for (let i = 0; i < n; i++) L[i] = DN.clamp(o[i] * e, -1, 1); for (let i = 0; i < n; i++) R[i] = L[(i + m) % n]; return b; }
  /* rise, hold, fall in seconds; loudness of voices, hands, talk */
  const SWELL = { talk: [.9, 1, .7, 0, 0, .3], c50: [.22, .35, 1.4, .8, .25, 0], c100: [.2, .8, 1.8, 1.15, .55, 0], fever: [.18, 1, 2, 1.25, .5, 0], finish: [.12, 1.5, 2.8, 1.5, 1.2, 0], win: [.2, 2.2, 3, 1.5, 1.4, 0], cheer: [.2, 1, 2.2, 1.1, 1, 0] };
  let din = null;                                          // what the hall does now: { src, gain, force, end }
  function swell(kind, vol = 1, hold) {
    const S = SWELL[kind]; if (!S || !run() || V.sfx <= 0) return; const c = ctx.currentTime, force = (S[3] + S[4]) * vol; if (din && din.end > c && din.force > force) return; const g = ctx.createGain(), up = S[0], h = hold === undefined ? S[1] : Math.max(.1, hold - up), end = c + up + h + S[2], srcs = [];
    ['roar', 'hands', 'talk'].forEach((k, i) => { const v = S[3 + i]; if (!v || !loops[k]) return; const s = ctx.createBufferSource(), q = ctx.createGain(); s.buffer = loops[k]; s.loop = true; q.gain.value = v; s.connect(q); q.connect(g); s.start(c, Math.random() * 2); srcs.push(s); }); if (!srcs.length) return;
    g.gain.setValueAtTime(0, c); g.gain.linearRampToValueAtTime(vol, c + up); g.gain.setValueAtTime(vol, c + up + h); g.gain.setTargetAtTime(0, c + up + h, S[2] / 4); g.connect(hall); hush(din, .35); const src = { stop: t => srcs.forEach(s => { try { s.stop(t); } catch (e) { /* over */ } }), disconnect: () => srcs.forEach(s => s.disconnect()), set onended(f) { srcs[0].onended = f; } };
    src.stop(end); src.onended = () => { src.disconnect(); g.disconnect(); }; din = { src, gain: g, force, end };
  }
  /* what the hall hears of the player. In the classic mode a round is worth more than a note */
  let cheered = 0; DN.on('playev', e => {
    if (e.type === 'fever') { if (e.on) swell('fever'); return; } if (e.type !== 'judge') return; const c = e.combo | 0; if (c < cheered) cheered = 0; const G = DN.Play && DN.Play.now, step = G && G.mode === 'classic' ? 10 : 50, k = Math.floor(c / step) * step; if (k > cheered) { cheered = k; swell(k === step ? 'c50' : 'c100'); }
  });

  const bank = {}; let baking = false, voices = 0, climb = 0, climbAt = 0;
  function pack(o) { const n = o.length, f = Math.min(n, 400); for (let i = 0; i < f; i++) o[n - 1 - i] *= i / f; let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(o[i])); const g = m > .95 ? .95 / m : 1; const b = ctx.createBuffer(1, n, SR); if (g !== 1) for (let i = 0; i < n; i++) o[i] *= g; b.getChannelData(0).set(o); return b; }
  const maker = k => { const [a, b] = k.split('/'); return b ? KITS[a][b] : MAKE[k]; };
  function bakeOne(k) { const r = maker(k)(); if (r.length === undefined) { let s = r.next(); while (!s.done) s = r.next(); return bank[k] = pack(s.value); } return bank[k] = pack(r); }
  async function bake() { if (baking || !ctx) return; baking = true; for (const k of Object.keys(MAKE).concat(kit ? Object.keys(KITS[kit]).map(x => kit + '/' + x) : [])) { if (bank[k]) continue; const r = maker(k)(); let o = r; if (r.length === undefined) { let s = r.next(); while (!s.done) { await sleep(8); s = r.next(); } o = s.value; } if (!bank[k]) bank[k] = pack(o); await sleep(4); }
    for (const k in LOOPS) if (!loops[k]) { const g = LOOPS[k](); let q = g.next(); while (!q.done) { await sleep(8); q = g.next(); } loops[k] = packLoop(q.value); } baking = false; }
  const KEYED = new Set(['ok', 'perfect', 'great', 'good', 'combo', 'fever', 'star', 'go', 'count']), PENTA = [0, 2, 4, 7, 9];
  const LOUD = { tap: .85, ui: .9, back: .9, ok: .62, perfect: .66, great: .66, good: .72, bad: .75, miss: .75, wrong: .75, finish: .6, fever: .6, combo: .75, count: .95, pick: .9, open: .8 };
  /* half steps from C to what the song plays now: its key, or (tune) the note of the melody, folded into a small space so that the sound keeps its character */
  function keyNow(tune) {
    const p = P; if (!p || !p.on || !p.song) return 0; const q = p.song, i = Math.round((p.top + .02) * q.bpm / 15);
    if (tune && q.lo && q.grid) for (let k = i + 1; k > i - 12 && k >= 0; k--) { const c = q.grid.m.charCodeAt(k); if (c > 96) { let d = q.lo + c - 97 - 72; while (d > 8) d -= 12; while (d < -7) d += 12; return d; } }
    const k = ((q.root || 0) + (q.up && i / 4 >= q.up[0] ? q.up[1] : 0)) % 12; return k > 6 ? k - 12 : k;
  }
  let lastS = 0;
  function sfx(name, { vol = 1, rate = 1, pan = 0, step = 0, kit: kt = kit } = {}) {
    if (name === 'cheer') return swell('cheer', vol); if (!run() || !MAKE[name] || V.sfx <= 0) return; const c = ctx.currentTime; if (voices > 22) { if (c - lastS < 3) return; voices = 0; } lastS = c;          // the count is wrong after a break of the sound
    const own = KITS[kt] && KITS[kt][name], key = own ? kt + '/' + name : name, b = bank[key] || bakeOne(key);
    if (name === 'combo' && !step) { climb = c - climbAt > 9 ? 0 : climb + 1; climbAt = c; step = Math.min(climb, 7); } if (name === 'miss' || name === 'bad' || name === 'wrong') climb = -1; if (name === 'finish' || name === 'win') swell(name, vol);
    let st = PENTA[step % 5] + 12 * Math.floor(step / 5); if (own ? TUNE.has(kt) || name === 'perfect' || kt === 'drum' && name !== 'tap' : KEYED.has(name)) st += keyNow(own && TUNE.has(kt)); else if (name === 'tap') st += Math.random() * .7 - .35;          // no two taps quite the same
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate * 2 ** (st / 12); g.gain.value = vol * (LOUD[name] || .7); s.connect(g); let e = g; if (pan && ctx.createStereoPanner) { e = ctx.createStereoPanner(); e.pan.value = DN.clamp(pan, -1, 1); g.connect(e); } e.connect(sfxBus); voices++; const from = ctx; s.onended = () => { if (from === ctx) voices = Math.max(0, voices - 1); e.disconnect(); }; s.start();
  }

  /* ---- how loud it is, for the lights */
  const L = { bass: 0, mid: 0, high: 0, all: 0 }, pk = { b: .5, m: .5, h: .4 }, fl = { b: 0, m: 0, h: 0 };
  function level() {
    if (run() && (P && P.src || W && W.src)) { ana.getByteFrequencyData(bins); const q = ctx.sampleRate / 1024, f = (a, b) => { let s = 0, n = 0; for (let i = Math.max(1, Math.round(a / q)); i <= b / q && i < bins.length; i++, n++) s += bins[i]; return s / (n || 1) / 255; }, g = (k, v) => { pk[k] = Math.max(.22, pk[k] + (v - pk[k]) * .004, v); fl[k] = Math.min(fl[k] + (v - fl[k]) * .012, v); const lo = Math.max(fl[k] * .92, pk[k] * .25); return DN.clamp((v - lo) / Math.max(.06, pk[k] - lo), 0, 1); }; L.bass = g('b', f(35, 140)); L.mid = g('m', f(300, 2500)); L.high = g('h', f(4000, 12000)); }
    else { const n = A.now(); if (!n || !n.song) { L.bass = L.mid = L.high = L.all = 0; return L; } const G = n.song.grid, i = Math.max(0, n.beat * 4), hit = (s, d) => { let v = 0; for (let k = 0; k < 6; k++) { const c = s[Math.floor(i) - k]; if (c && c !== '.' && c !== '-') { v = Math.max(v, (c === 'o' ? .6 : 1) * Math.exp(-(i - Math.floor(i) + k) / d)); } } return v; }; L.bass = hit(G.k, 1.4); L.mid = Math.max(hit(G.s, 1.5), .7 * hit(G.m, 3)); L.high = hit(G.h, 1); }
    L.all = L.bass * .45 + L.mid * .35 + L.high * .2; return L;
  }

  let turns = 0;                                           // a start that was overtaken by stop() or another start() stays silent
  const A = DN.Audio = { offset: 0, unlock, load, sfx, level, swell,
    kit(id) { if (id === undefined) return kit; const k = KITS[id] ? id : ''; if (k !== kit) { kit = k; bake(); } return kit; },
    get playing() { return !!(P && P.on && !P.loop); }, get paused() { return !!(P && P.held); }, get ctx() { return ctx; }, get state() { return ctx ? ctx.state : 'none'; }, get latency() { return lat; },
    /* start(id, { from, lead }): from and lead in seconds of song time. The clock begins at from - lead. If the song is not loaded yet it is loaded first */
    start(id, { from = 0, lead = 3 } = {}) {
      const go = o => { A.previewStop(.15); if (P) hush(P, .05); mute(true); const s = o.song; begin({ id, song: s, buf: o.buf, t0: o.t0, len: s ? s.len : o.buf.duration, from, at: from - lead, fade: from > 0 ? .25 : 0 }); if (o.buf) spare(1); cheered = 0; const G = DN.Store && DN.Store.s && DN.Store.s.gear; A.kit(G && G.sound || ''); if (s && lead > 1.2) swell('talk', 1, lead - .3); return true; }, turn = ++turns;
      if (cur && cur.id === id && (cur.buf || !ctx)) return Promise.resolve(go(cur)); return load(id).then(o => { if (turn !== turns) return false; cur = o; return go(o); });
    },
    pause() { if (!P || !P.on || P.loop) return; P.stop = tick(P); P.on = false; P.held = true; hush(P, .04); hush(din, .25); din = null; clearInterval(dog); },
    /* goes back by lead seconds; the music fades in on the way to the place where it stopped */
    resume(lead = 2) { const p = P; if (!p || !p.held) return; const s = p.stop; begin({ id: p.id, song: p.song, buf: p.buf, t0: p.t0, len: p.len, from: Math.max(0, s - lead), at: s - lead, fade: lead > .3 ? Math.min(lead, 1.6) : .05 }); },
    stop(fade = .3) { turns++; if (!P) return; if (P.on) P.stop = tick(P); P.on = false; P.held = false; P.dead = true; hush(P, fade); clearInterval(dog); if (M.on && !W) setTimeout(() => { if (!(P && P.on)) mute(false); }, fade * 1000); },
    time() { const p = P; if (!p || p.loop) return 0; return (p.on || p.over && !p.dead ? tick(p) : p.stop || 0) - A.offset; },
    beat() { return P && P.song ? A.time() * P.song.bpm / 60 : 0; },
    /* what can be heard: { kind: 'song' | 'preview' | 'lobby', song, beat } or null; lets the dancers of the lobby move to it */
    now() { if (P && P.song && (P.on || P.over && !P.dead)) return { kind: 'song', song: P.song, beat: A.beat() }; if (!run()) return null; if (W && W.src) { const t = heardAt() - W.zc, q = 60 / W.song.bpm; return { kind: 'preview', song: W.song, beat: W.from + Math.max(0, t / q) % W.n }; } if (M.on && M.src) return { kind: 'lobby', song: null, bpm: LOB.bpm, beat: Math.max(0, (heardAt() - M.zc) * LOB.bpm / 60) }; return null; },
    preview(id) { if (W && W.id === id) return Promise.resolve(); if (W) hush(W, .2); const w = W = { id, song: DN.song(id), src: null, buf: null }; mute(true); return sleep(180).then(() => W === w ? load(id) : null).then(o => { if (W !== w || !o) return; w.buf = o.buf; w.t0 = o.t0; hear(); }).catch(e => { if (W === w) { W = null; mute(false); } }); },
    previewStop(fade = .35) { const w = W; W = null; if (w) { hush(w, fade); if (M.on && !(P && P.on)) mute(false); } },
    menu(on) { if (on === M.on) return; M.on = on; if (on) lobby(); else if (M.src) { hush(M, .6); } },
    vol(kind, v) { if (v === undefined) return V[kind]; V[kind] = DN.clamp(v, 0, 1); if (!ctx) return; const c = ctx.currentTime; if (kind === 'music') { music.gain.setTargetAtTime(V.music * HEAD, c, .03); lob.gain.setTargetAtTime(V.music * .5, c, .03); } else for (const b of [sfxBus, hall]) b.gain.setTargetAtTime(V.sfx, c, .03); },
    /* for finding the delay of the player's ears and fingers: a steady click, clickTime() = seconds since the first click as heard (without offset) */
    clickTrack(bpm = 100) { A.clickStop(); if (P) A.stop(.05); A.previewStop(.05); mute(true); const q = 60 / bpm, o = buf(q * 4); for (let i = 0; i < 4; i++) { tone(o, i * q, i ? 1320 : 1980, .5, .018, { h: [[2, .3]] }); hiss(o, i * q, 5200, 1, .3, .004); } const x = make() ? ctx.createBuffer(1, o.length, SR) : null; if (x) x.getChannelData(0).set(o); begin({ id: 'click', loop: Math.round(q * 4 * SR) / SR, buf: x, t0: 0, len: 1e9, from: 0, at: -.6 }); },
    clickTime() { return P && P.loop ? tick(P) : 0; },
    clickStop() { if (P && P.loop) { hush(P, .03); P = null; if (M.on) mute(false); } },
    /* a sound file of the player: becomes the loaded song 'file' */
    loadFile(ab) { spare(1); return make() ? decode(ab).then(b => { cur = { id: 'file', song: null, buf: b, t0: 0 }; return { id: 'file', len: b.duration, buf: b }; }) : Promise.reject(new Error('no sound')); },
    /* for tests */
    _: { findMark, MAKE, KITS, LOOPS, SWELL, loops, bakeOne, bank, renew, keyNow, get kept() { return kept; }, get din() { return din; }, get voices() { return voices; }, get P() { return P; }, get cur() { return cur; }, heardAt: () => heardAt() }
  };
})();
/* ==== src/app/10-ui.js ==== */
/* Small helpers for the page. DN.UI: h() to make elements, icon signs, sheet, note, seg, slide, sw, avatar, coin, stars, cover (drawn disc covers); arrow keys move the focus.
   DN.snd(name) and DN.buzz(ms) may be called whether or not the sound is there. */
(function () {
  'use strict';
  const T = DN.T, $ = (s, r) => (r || document).querySelector(s), root = document.documentElement;
  DN.snd = (n, o) => { try { if (DN.Audio && DN.Audio.sfx) DN.Audio.sfx(n, o); } catch (e) {} };
  DN.buzz = p => { if (DN.Store.s.opts.buzz && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  DN.calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* h('div.cls#id', { attrs, on: { event: fn }, tap: fn (click with a sound; snd: name or ''), html, style }, children…) */
  const h = (tag, o, ...kids) => {
    const m = tag.split(/(?=[.#])/), e = document.createElement(m[0] || 'div'); for (const p of m.slice(1)) if (p[0] === '.') e.classList.add(p.slice(1)); else e.id = p.slice(1);
    if (o && (o.nodeType || typeof o !== 'object' || Array.isArray(o))) { kids.unshift(o); o = null; }
    if (e.tagName === 'BUTTON') e.type = 'button';
    for (const k in o || {}) { const v = o[k]; if (v === undefined || v === null || v === false || k === 'snd') continue; if (k === 'on') for (const n in v) e.addEventListener(n, v[n]); else if (k === 'tap') e.addEventListener('click', ev => { if (o.snd !== '') DN.snd(o.snd || 'ui'); v(ev); }); else if (k === 'html') e.innerHTML = v; else if (k === 'style' && typeof v === 'object') for (const s in v) e.style.setProperty(s, v[s]); else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : String(c)); return e; };
  const F = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${d}</svg>`, S = (d, w) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w || 2.4}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const I = {
    play: F('<path d="M7 4.600c0-1.200 1.300-1.900 2.300-1.300l10.900 7.100c1.200.8 1.200 2.400 0 3.200L9.300 20.700C8.300 21.300 7 20.600 7 19.400z"/>'),
    tour: F('<path d="M16.500 2a5 5 0 0 1 5 5c0 3.400-5 8.600-5 8.600S11.500 10.400 11.500 7a5 5 0 0 1 5-5zm0 3.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z"/><path d="M5.500 12.500a3 3 0 0 1 3 3c0 .4-.1.8-.200 1.200l3.200 1.300a2.200 2.200 0 1 1-.9 2l-4-1.600a3 3 0 1 1-1.100-5.900z"/>'),
    vs: F('<path d="M13.800 1.800 5.200 13.200c-.3.4 0 1 .5 1H10l-1.900 7.300c-.2.6.6 1 1 .5l9.700-12c.3-.4 0-1-.5-1h-4.700l1.300-6.700c.1-.6-.7-1-1.100-.5z"/>'),
    pals: F('<circle cx="8.500" cy="7.500" r="4"/><circle cx="17.200" cy="9" r="3"/><path d="M1.500 19.200c0-4 3-6.700 7-6.700s7 2.700 7 6.700c0 .7-.600 1.300-1.300 1.300H2.800c-.7 0-1.300-.6-1.300-1.300zM17.300 20.500h4c.7 0 1.200-.5 1.200-1.200 0-3.400-2.300-5.700-5.300-5.700-.7 0-1.300.1-1.900.3 1.300 1.400 2 3.200 2 5.300z"/>'),
    wear: F('<path d="M8.700 3c.4 1.600 1.700 2.600 3.300 2.600S14.900 4.600 15.300 3l5.800 2.700c.6.300.9 1 .7 1.600l-1.400 4.200c-.2.6-.9 1-1.500.8l-1.600-.4V20c0 .8-.6 1.300-1.300 1.300H8c-.7 0-1.300-.5-1.300-1.300v-8.100l-1.600.4c-.6.2-1.300-.2-1.500-.8L2.200 7.300c-.2-.6.1-1.300.7-1.600z"/>'),
    gear: F('<path d="M10.100 2h3.800l.6 2.700 1.800.8 2.400-1.400 2.700 2.700-1.500 2.300.8 1.900 2.600.6v3.200l-2.600.6-.8 1.900 1.500 2.300-2.700 2.700-2.400-1.400-1.800.8-.6 2.300h-3.800l-.6-2.300-1.800-.8-2.400 1.400-2.700-2.700 1.500-2.300-.8-1.900L.900 14.800v-3.200l2.400-.6.8-1.900-1.500-2.300 2.700-2.700 2.400 1.400 1.800-.8zM12 9.200a3.900 3.900 0 1 0 0 7.800 3.900 3.900 0 0 0 0-7.800z" transform="translate(.35 -.5) scale(.97)"/>'),
    grid: F('<path d="M4.500 3h5.200c.8 0 1.400.6 1.300 1.400l-.4 5c-.1.700-.7 1.200-1.300 1.200H4c-.8 0-1.400-.6-1.300-1.400l.4-5C3.200 3.500 3.800 3 4.500 3zM14.800 3H20c.8 0 1.400.6 1.300 1.400l-.4 5c-.1.7-.7 1.200-1.300 1.200h-5.200c-.8 0-1.400-.6-1.300-1.400l.4-5c.1-.7.600-1.200 1.300-1.200zM4 13.400h5.200c.8 0 1.400.6 1.300 1.400l-.4 5c-.1.7-.7 1.200-1.300 1.200H3.500c-.8 0-1.400-.6-1.300-1.400l.4-5c.1-.7.700-1.200 1.400-1.200zM14.300 13.400h5.200c.8 0 1.400.6 1.300 1.400l-.4 5c-.1.7-.7 1.200-1.300 1.200h-5.200c-.8 0-1.400-.6-1.300-1.400l.4-5c.1-.7.600-1.200 1.300-1.200z"/>'),
    back: S('<path d="M15.500 4.500 7.500 12l6.500 7.500"/>', 3.6), fwd: S('<path d="M9.500 4.500 16 12l-8 7.500"/>', 3.6), x: S('<path d="M6.500 5.500l10.500 13M18.500 5.500l-13 13"/>', 3.4), check: S('<path d="M4.500 13l5 5L20 6"/>', 3.8), plus: S('<path d="M12 5v14M5 12h14"/>', 3.4), minus: S('<path d="M5 12h14"/>', 3.4),
    lock: F('<path d="M7 9.800V8a5 5 0 0 1 10 0v1.800h.5c1 0 1.800.8 1.700 1.800l-.5 7.700c-.1 1-.9 1.700-1.800 1.700H6.400c-1 0-1.800-.8-1.700-1.800l.5-7.700c0-.9.800-1.700 1.700-1.700zm2.600 0h4.800V8a2.400 2.400 0 0 0-4.800 0z"/>'),
    star: F('<path d="M12.800 2.300l2.500 6 6.500.5c.7.100 1 .9.500 1.400l-5 4.200 1.600 6.300c.2.700-.5 1.200-1.100.9L12 18.200l-5.600 3.400c-.6.300-1.300-.2-1.100-.9l1.500-6.300-5-4.200c-.5-.5-.200-1.300.5-1.400l6.500-.5 2.500-6c.3-.6 1.200-.6 1.500 0z"/>'),
    note: F('<path d="M9.500 4.800c.1-.6.500-1.100 1.100-1.200l9-1.800c.8-.2 1.600.5 1.500 1.300L19.700 16a3.700 3.700 0 1 1-2.600-3.700l.8-5.800-6.200 1.200-1.300 10.100a3.700 3.700 0 1 1-2.700-3.600z"/>'),
    snd: F('<path d="M12.400 3.700c.7-.6 1.700-.1 1.600.8l-1.300 14.900c-.1.900-1.200 1.300-1.800.6l-3.700-4H4c-.8 0-1.500-.7-1.400-1.500l.3-4.500c.1-.8.700-1.300 1.500-1.300h3.400z"/><path d="M17 8.500c1.800 2 1.700 5.200-.300 7M19.500 5.500c3.300 3.600 3 9.500-.5 13" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>'),
    hair: F('<path d="M12.500 2c5.200 0 8.700 3.600 8.700 8.900 0 3-.7 6.700-2.200 9.600-.3.600-1.200.6-1.500-.1-.9-2.300-1.200-5-1-8-2.900-.2-5.400-1.200-7.200-3.100-.5 2-1.500 3.300-2.700 3.900.200 2.900-.2 5.400-1.300 7.300-.3.600-1.200.6-1.500 0C2.500 17.700 2 14.200 2.500 11 3.300 5.500 7.200 2 12.500 2z"/>'),
    eye: F('<path d="M12 5c5 0 8.700 3.700 10.200 6.200.3.500.3 1.100 0 1.600C20.700 15.300 17 19 12 19S3.300 15.300 1.800 12.800c-.3-.5-.3-1.100 0-1.600C3.300 8.700 7 5 12 5zm0 2.700a4.300 4.300 0 1 0 0 8.600 4.300 4.300 0 0 0 0-8.600zm1.400 1.900a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3z"/>'),
    top: F('<path d="M8.700 3c.4 1.600 1.700 2.600 3.300 2.600S14.900 4.600 15.300 3l5.800 2.700c.6.300.9 1 .7 1.600l-1.400 4.200c-.2.6-.9 1-1.500.8l-1.600-.4V20c0 .8-.6 1.300-1.300 1.300H8c-.7 0-1.300-.5-1.300-1.300v-8.100l-1.600.4c-.6.2-1.300-.2-1.500-.8L2.200 7.300c-.2-.6.1-1.300.7-1.600z"/>'),
    bottom: F('<path d="M6.800 2.500h10.400c.6 0 1.100.4 1.200 1L20 20.200c.1.700-.5 1.300-1.200 1.300h-3.700c-.6 0-1.100-.5-1.200-1.100L12 9.500l-1.900 10.900c-.1.600-.6 1.100-1.200 1.100H5.200c-.7 0-1.300-.6-1.200-1.300L5.600 3.500c.1-.6.6-1 1.200-1z"/>'),
    shoes: F('<path d="M3.700 6.500c1.600 1.200 3.700 1.200 5.300.1l1.300-.9c.4-.3 1-.2 1.300.2 2 2.900 4.600 4.900 8.300 5.700 1.400.3 2.300 1.500 2.300 2.900v.8H2.300V9.200c0-1.200.6-2.700 1.400-2.700zM2.300 17h19.900v1c0 .8-.7 1.500-1.500 1.500H3.800c-.8 0-1.500-.7-1.500-1.500z"/>'),
    acc: F('<path d="M12 4c4 0 6.300 3 6.700 7.700.1.600.6 1 1.200 1.200 1.500.4 2.300 1 2.300 1.800 0 1.900-4.600 3.300-10.200 3.300S1.800 16.600 1.800 14.700c0-.8.8-1.400 2.300-1.800.6-.2 1.100-.6 1.200-1.200C5.700 7 8 4 12 4zm-6 9.200c1.500.7 3.700 1 6 1s4.500-.3 6-1l-.2-2.100c-1.500.6-3.500.9-5.800.9s-4.300-.3-5.800-.9z"/>'),
    scene: F('<path d="M6.300 2.300l5 2.900c.6.300.8 1.100.4 1.700l-1.900 3.300c-.3.600-1.100.8-1.700.4L3.200 7.700c-.6-.3-.8-1.100-.4-1.700l1.900-3.300c.3-.5 1-.7 1.600-.4zM11.500 11l2.300-3.800L22 19.500c.4.700 0 1.500-.8 1.600l-11 .9c-.9.100-1.500-.7-1.200-1.500z" /><path d="M3 11.500l2.300 1.300" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>'),
    me: F('<circle cx="12.500" cy="4.700" r="2.900"/><path d="M4.200 9.900c-.900-.5-1-1.700-.2-2.300.5-.4 1.100-.4 1.700-.1l4.200 2h4.500l4.700-4.100c.7-.6 1.700-.5 2.200.2s.4 1.600-.2 2.200l-5.500 4.900v2.600l3.300 4.700c.5.7.300 1.700-.4 2.200s-1.700.300-2.200-.4l-4-5.700-1.900 5.400c-.3.800-1.200 1.300-2 1s-1.200-1.200-1-2l2.300-6.800v-2z"/>'),
    dice: F('<path d="M7.500 3H18c1.800 0 3.200 1.500 3 3.300l-1 11.700c-.2 1.700-1.500 3-3.200 3H6.200c-1.800 0-3.200-1.500-3-3.300L4.200 6c.2-1.700 1.600-3 3.300-3zm1.200 6.700a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200zm7 0a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200zM12 13.600a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200zm-3.800 3.900a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200zm7 0a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200z"/>'),
    bot: F('<path d="M13.300 2.200v2.600h4.200c1.800 0 3.200 1.500 3 3.300l-.6 7.800c-.1 1.700-1.500 3-3.200 3H6.500c-1.800 0-3.200-1.500-3-3.300l.6-7.800c.1-1.700 1.500-3 3.200-3h3.400V2.200zM9 13.800a1.900 1.900 0 1 0 0-3.800 1.900 1.900 0 0 0 0 3.800zm6.300 0a1.900 1.900 0 1 0 0-3.800 1.900 1.900 0 0 0 0 3.800zM8 20.500h7.500v1.800H8z"/>'),
    fast: F('<path d="M3.700 5.300c.1-.9 1.100-1.300 1.800-.7L12 9.800l.4-4.500c.1-.9 1.100-1.300 1.800-.7l7.700 6.200c.7.6.6 1.700-.1 2.200l-8.700 6.200c-.8.5-1.700 0-1.700-.9l.4-4.400-7.300 5.300c-.8.5-1.700 0-1.700-.9z"/>'),
    cup: F('<path d="M7 2.500h10.500c.6 0 1 .5 1 1V5h2.200c.9 0 1.500.7 1.500 1.600-.3 3.300-2.100 5.300-5 5.700-.9 1.500-2.200 2.500-3.700 2.900v2.700h2.200c1.100 0 2 .9 2 2v1.600H6.800v-1.600c0-1.100.9-2 2-2H11v-2.700c-1.500-.4-2.800-1.400-3.700-2.900-2.900-.4-4.700-2.400-5-5.700C2.300 5.700 2.900 5 3.800 5H6V3.500c0-.5.500-1 1-1zM4.700 7.200c.3 1.200.9 2 1.800 2.400L6.100 7.200zm15.100 0h-1.400l-.4 2.400c.9-.4 1.500-1.200 1.800-2.400z"/>'),
    again: S('<path d="M19 8.700A7.800 7.800 0 1 0 19.800 13"/><path d="M20.300 3.500l-.6 5.700-5.600-.6"/>', 3), next: F('<path d="M4 4.900c0-1 1.200-1.600 2-1l9.600 6.900c.8.6.8 1.800 0 2.400L6 20.100c-.8.600-2 0-2-1z"/><rect x="17.300" y="3.800" width="3.600" height="16.400" rx="1.300"/>'), list: S('<path d="M9.500 6h11M9 12h11M8.500 18h11M4.300 6h.01M3.800 12h.01M3.300 18h.01"/>', 3.200), copy: S('<path d="M9.300 8.500h9.200c.9 0 1.500.7 1.500 1.500l-.8 9c-.1.800-.7 1.500-1.500 1.500H8.500c-.9 0-1.500-.7-1.500-1.500L7.800 10c.1-.8.700-1.500 1.500-1.500z"/><path d="M15.500 5c0-.8-.6-1.500-1.500-1.500H5.500C4.700 3.500 4 4.200 4 5l-.7 8"/>'), help: S('<path d="M8.300 8.500a4 4 0 1 1 6.300 3.300c-1.500 1-2.200 1.600-2.400 3.200M12 19.700h.01"/>', 3.400), globe: S('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5.500 5 12.500 0 18M12 3c-5 5.500-5 12.500 0 18"/>', 2.2),
    drum: S('<path d="M7.500 21h9l-3-18h-3zM12 16.500l6-11.500"/>', 2.6), pause: F('<path d="M7.500 4h2.200c.8 0 1.400.6 1.300 1.400l-1 13.300c-.1.700-.7 1.300-1.400 1.300H6.400c-.8 0-1.400-.6-1.300-1.400l1-13.300C6.200 4.600 6.800 4 7.500 4zM15.300 4h2.200c.8 0 1.400.6 1.300 1.400l-1 13.300c-.1.7-.7 1.300-1.400 1.300h-2.200c-.8 0-1.400-.6-1.300-1.400l1-13.300c.1-.7.7-1.300 1.400-1.300z"/>'), turn: S('<path d="M3 13.500c0 2 4 3.500 9 3.500s9-1.500 9-3.500-4-3.500-9-3.500"/><path d="M9.500 13.500L13 17l-3.500 3.500"/>', 2.6),
  };
  I.eyes = I.eye; I.coin = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12.600" cy="12.600" rx="10" ry="10.400" fill="#a35f00"/><ellipse cx="11.500" cy="12" rx="10" ry="10.400" fill="#ffd21f"/><ellipse cx="11.500" cy="12" rx="7.600" ry="8" fill="#fff07a"/><path d="M13.800 6.800 8.300 12l4.500 5.200M8.700 12h7" fill="none" stroke="#c97a00" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* the four arrows: 0 left, 1 down, 2 up, 3 right */
  const ACOL = ['#ff3d8b', '#25e0ff', '#ffe14a', '#58e08a'], AROT = [0, -90, 90, 180];
  const arrow = (d, o) => { o = o || {}; const c = o.c || ACOL[d]; return `<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(${AROT[d]} 24 24)" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M21 9 7 24l14 15M9 24h31" stroke="${o.edge || '#fff'}" stroke-width="13"/><path d="M21 9 7 24l14 15M9 24h31" stroke="#150c34" stroke-width="10"/><path d="M21 9 7 24l14 15M9 24h31" stroke="${c}" stroke-width="6.500"/></g></svg>`; };
  let gid = 0;
  const UI = DN.UI = { h, $, icon: I, arrow, ACOL, stack: [],
    ic: (n, cls) => h('i.ic' + (cls ? '.' + cls : ''), { html: I[n] || '', 'aria-hidden': 'true' }),
    ib: (n, label, tap, o) => h('button.ib' + (o && o.cls ? '.' + o.cls : ''), { 'aria-label': label, title: label, html: I[n], tap, snd: o && o.snd }),
    /* big slanted button: btn('play', 'text', fn, { cls: 'hot big' }) */
    btn: (ic, text, tap, o) => { o = o || {}; const b = h('button.btn', { tap, snd: o.snd, html: ic ? I[ic] : '', 'aria-label': o.label, disabled: o.off }, text !== null ? h('span', text) : null); if (o.cls) b.className += ' ' + o.cls; return b; },
    coin: (n, cls) => h('span.coin' + (cls ? '.' + cls : ''), { html: I.coin }, h('span', String(n))),
    /* n of max stars; bits: true = n is a bit mask */
    stars: (n, max, bits) => h('span.stars', { role: 'img', 'aria-label': (bits ? [1, 2, 4].filter(b => n & b).length : n) + ' / ' + max }, Array.from({ length: max }, (_, i) => h('i' + ((bits ? n >> i & 1 : i < n) ? '' : '.no'), { html: I.star }))),
    avatar: (i, cls) => { const A = DN.AVATARS || [], a = A[i >= 0 && i < A.length ? i : 0], g = 'ag' + (++gid); return h('span.ava' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true', html: a ? `<svg viewBox="0 0 100 100"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a.bg[0]}"/><stop offset="1" stop-color="${a.bg[1]}"/></linearGradient></defs><rect width="100" height="100" fill="url(#${g})"/>${a.svg}</svg>` : '' }); },
    logo: cls => h('div.logo' + (cls ? '.' + cls : ''), { role: 'img', 'aria-label': DN.lang === 'zh' ? '霓虹舞步' : 'Neon Steps', html: ((window.DNLOGO || {})[DN.lang] || '').replace(/\b(l[ze])([cpw])\b/g, '$1' + (++gid) + '$2') }),
    /* a panel over the page: sheet({ title, body, foot, cls, shut: false (cannot be put away), onshut }) */
    sheet(o) { const el = h('div.veil', { role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title }, h('div.sheet', o.title || o.shut !== false ? h('div.shead', h('h2', o.title || ''), o.shut !== false ? UI.ib('x', T('close'), () => UI.shut(el), { cls: 'sback', snd: 'back' }) : null) : null, h('div.sbody', o.body), o.foot ? h('div.sfoot', o.foot) : null)); if (o.cls) el.className += ' ' + o.cls; el.onshut = o.onshut; el.was = document.activeElement; if (o.shut !== false) el.addEventListener('pointerdown', e => { if (e.target === el) { DN.snd('back'); UI.shut(el); } }); $('#ui').append(el); UI.stack.push(el); if (o.snd !== '') DN.snd(o.snd || 'open'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on'))); setTimeout(() => { if (!el.gone && !el.contains(document.activeElement)) { const f = el.querySelector('[data-first], .sfoot .btn, .btn, [aria-pressed=true], .ib'); if (f) f.focus({ preventScroll: true }); } }, 60); return el; },
    shut(el) { el = el || UI.stack[UI.stack.length - 1]; if (!el || el.gone) return; el.gone = 1; UI.stack = UI.stack.filter(x => x !== el); el.classList.remove('on'); el.inert = true; setTimeout(() => el.remove(), 260); if (el.was && el.was.isConnected) el.was.focus({ preventScroll: true }); if (el.onshut) el.onshut(); },
    shutAll() { for (const el of [...UI.stack]) UI.shut(el); },
    ask(title, text, yes, o) { return new Promise(ok => { let v = false; const el = UI.sheet({ title, body: text ? h('p.say', text) : null, foot: [UI.btn(null, (o && o.no) || T('no'), () => UI.shut(el), { snd: 'back' }), UI.btn(null, yes, () => { v = true; UI.shut(el); }, { cls: 'hot' })], onshut: () => ok(v) }); }); },
    note(t, ms) { let n = $('#note'); if (n) n.remove(); n = h('div#note', { role: 'status' }, t); $('#ui').append(n); setTimeout(() => n.classList.add('on'), 20); setTimeout(() => { n.classList.remove('on'); setTimeout(() => n.remove(), 300); }, ms || 2400); },
    seg(list, at, set, label) { const el = h('div.seg', { role: 'group', 'aria-label': label }), B = list.map(([k, t]) => h('button', { 'aria-pressed': String(k === at), tap: () => { B.forEach((b, i) => b.setAttribute('aria-pressed', String(list[i][0] === k))); set(k); } }, t)); el.append(...B); return el; },
    slide(v, lo, hi, st, set, label, done) { return h('input.sld', { type: 'range', min: String(lo), max: String(hi), step: String(st), value: String(v), 'aria-label': label, on: { input: e => { const x = +e.target.value; e.target.style.setProperty('--p', (x - lo) / (hi - lo) * 100 + '%'); set(x); }, change: () => done && done() }, style: { '--p': (v - lo) / (hi - lo) * 100 + '%' } }); },
    sw(on, set, label) { const b = h('button.sw', { role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, tap: () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); set(v); } }); return b; },
    copy(t) { const old = () => { const a = h('textarea', { style: { position: 'fixed', opacity: '0' } }); a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok; }; return navigator.clipboard && isSecureContext ? navigator.clipboard.writeText(t).then(() => true, old) : Promise.resolve(old()); },
    /* numbers that run up */
    run(el, to, ms, fmt) { fmt = fmt || (n => String(n)); const t0 = performance.now(); if (DN.calm() || !ms) { el.textContent = fmt(to); return; } const f = t => { const k = DN.clamp((t - t0) / ms, 0, 1); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); },
    top: () => UI.stack[UI.stack.length - 1] || $('#ui > .scr:not(.out)'),
  };
  DN.fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
  /* keys: arrows go to the nearest thing in that direction, Enter presses, Escape goes back */
  const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const seen = e => { if (e.disabled || e.closest('[inert],[hidden]')) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
  UI.move = (dx, dy) => { const box = UI.top(); if (!box) return; const L = [...box.querySelectorAll('button, a[href], input, textarea, [tabindex="0"]')], a = document.activeElement, r0 = box.contains(a) && a !== box && seen(a); if (!r0) { const f = box.querySelector('[data-first]') || L.find(seen); if (f) f.focus(); return; }
    let best = null, bv = 1e9; const cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2; for (const e of L) { if (e === a) continue; const r = seen(e); if (!r) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2; const along = dx ? (x - cx) * dx : (y - cy) * dy, gap = dx ? (dx > 0 ? r.left - r0.right : r0.left - r.right) : (dy > 0 ? r.top - r0.bottom : r0.top - r.bottom); if (along < 4 || gap < -Math.min(dx ? r0.width : r0.height, dx ? r.width : r.height) * .6) continue; const side = dx ? Math.max(0, Math.max(r.top - r0.bottom, r0.top - r.bottom)) * 3 + Math.abs(y - cy) * .4 : Math.max(0, Math.max(r.left - r0.right, r0.left - r.right)) * 2.200 + Math.abs(x - cx) * .3; const v = Math.max(0, gap) + side; if (v < bv) { bv = v; best = e; } }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: DN.calm() ? 'auto' : 'smooth' }); DN.snd('ui', { vol: .4 }); } };
  addEventListener('keydown', e => { if (root.classList.contains('playing')) return; const a = document.activeElement, typing = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== 'range';
    if (e.key === 'Tab' || D[e.key]) root.classList.add('keys');
    if (e.key === 'Escape') { const el = UI.stack[UI.stack.length - 1]; if (el) { if (el.querySelector('.sback')) { DN.snd('back'); UI.shut(el); } } else if (DN.App) DN.App.back(); e.preventDefault(); return; }
    if (e.key === 'Tab') { const el = UI.stack[UI.stack.length - 1]; if (el && !el.contains(a)) { e.preventDefault(); const f = el.querySelector('button, input'); if (f) f.focus(); } return; }
    if (!D[e.key] || typing && !(e.key === 'ArrowDown' || e.key === 'ArrowUp')) return; if (a && a.type === 'range' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return; if (DN.App && DN.App.key && DN.App.key(e)) { e.preventDefault(); return; } e.preventDefault(); UI.move(...D[e.key]); });
  addEventListener('pointerdown', () => root.classList.remove('keys'), true);
})();
/* ==== src/app/30-app.js ==== */
/* The shell. DN.App.go(name, data) shows a screen, DN.App.back() goes one up; other parts add theirs with
     DN.App.screens.room = { enter(el, data) {…fill el…}, leave() {}, back: 'home' or fn, shot: 'lobby', key(e) {} }.
   An element with the class "free" in a screen marks the place that stays open for the dancers; its edges go to DN.App.show.insets().
   DN.App.show is the one picture. The shell draws it (DN.App.frame) except while a song is played: DN.App.play(cfg) hides the page's
   own screens, lets DN.Play.start() do its own drawing and then shows the result. DN.App.perform(song, o) does only the middle part (lessons use it).
   After every finished song DN.emit('playdone', { res, cfg, cast }) tells the parts that count things; it comes before the result is shown. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, root = document.documentElement, calm = DN.calm;
  const App = DN.App = { screens: {}, cur: '', data: null, el: null, show: null, playing: false, sceneId: '', c1: '#ff3d8b', c2: '#25e0ff' };
  const safe = (f, d) => { try { return f(); } catch (e) { console.error(e); return d; } };
  /* ---- screens ---- */
  App.go = (name, data) => {
    const S = App.screens[name]; if (!S) return console.warn('no screen', name); UI.shutAll(); const old = App.screens[App.cur], oe = App.el, fwd = !(data && data.back); if (old && old.leave) safe(() => old.leave());
    if (oe) { oe.inert = true; oe.classList.add('out', fwd ? 'fw' : 'bw'); setTimeout(() => oe.remove(), calm() ? 0 : 240); }
    const el = h('div.scr.scr-' + name); el.classList.add('in', fwd ? 'fw' : 'bw'); App.prev = App.cur; App.cur = name; App.data = data || {}; App.el = el; UI.$('#ui').append(el); root.dataset.scr = name;
    if (App.show && App.show.shot) safe(() => App.show.shot(S.shot || 'lobby')); safe(() => S.enter(el, App.data)); App.fit(); setTimeout(() => el.classList.remove('in'), 700);
    if (root.classList.contains('keys')) { const f = el.querySelector('[data-first]'); if (f) f.focus({ preventScroll: true }); } App.mark(); DN.emit('screen', name);
  };
  App.back = () => { const S = App.screens[App.cur]; if (App.playing || !S) return; if (UI.stack.length) return UI.shut(); if (!S.back) return; DN.snd('back'); if (typeof S.back === 'function') S.back(); else App.go(S.back, { back: 1 }); };
  App.key = e => { const S = App.screens[App.cur]; return !UI.stack.length && S && S.key ? S.key(e) : false; };
  /* the browser's back button does the same as the page's own: one extra entry is kept while not on the first screen */
  App.mark = () => { try { if (App.cur !== 'home' && !(history.state && history.state.dn)) history.pushState({ dn: 1 }, ''); } catch (e) {} };
  addEventListener('popstate', e => { if (e.state && e.state.dn) return; if (App.playing) { DN.emit('backkey'); try { history.pushState({ dn: 1 }, ''); } catch (x) {} return; } if (UI.stack.length || App.cur !== 'home') { App.back(); App.mark(); } });
  /* where the dancers may stand */
  App.fit = () => { if (!App.show || App.playing || !App.el) return; const f = App.el.querySelector('.free'); let o = { top: 0, right: 0, bottom: 0, left: 0 }; if (f && f.offsetWidth > 20 && f.offsetHeight > 20) { let x = 0, y = 0; for (let e = f; e && e !== App.el; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } /* a little over the edges: heads may touch the title, shoes the panel */ const m = Math.min(14, f.offsetHeight * .06); y -= m; o = { top: Math.max(0, y), left: Math.max(0, x), right: Math.max(0, innerWidth - x - f.offsetWidth), bottom: Math.max(0, innerHeight - y - f.offsetHeight - m * 2) }; } safe(() => App.show.insets && App.show.insets(o)); };
  App.resize = () => { if (App.show && App.show.resize) safe(() => App.show.resize()); App.fit(); }; addEventListener('resize', () => { App.resize(); setTimeout(App.resize, 250); }); addEventListener('orientationchange', () => setTimeout(App.resize, 300));
  /* ---- the picture ---- */
  const idle = { t0: 0 }; App.beat = () => { const A = DN.Audio, n = A && A.now ? safe(() => A.now()) : null; if (n && isFinite(n.beat)) return n.beat; const s = App.song; return idle.t0 * (s ? s.bpm : 112) / 60; };
  App.frame = dt => { idle.t0 += dt; const v = App.show; if (!v || App.playing) return; const A = DN.Audio, b = App.beat(), lv = A && A.level ? safe(() => A.level()) : null; const rest = idle.t0 - (App.touched || 0) > 20; safe(() => v.frame(dt, { t: A && A.playing && A.time ? A.time() : idle.t0, beat: b, song: App.song || null, playing: false, gap: St.s.opts.eco || rest ? 1 / 30 : 0, level: lv || { bass: .4, mid: .3, high: .3, all: .35 } })); };
  /* nobody has touched the page for a while: 30 pictures a second are enough */
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(n, () => { App.touched = idle.t0; }, { passive: true }); DN.on('screen', () => { App.touched = idle.t0; });
  let last = 0; App.loop = now => { const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; if (!document.hidden && dt > 0) App.frame(dt); if (!App.manual) requestAnimationFrame(App.loop); };
  App.colors = (a, b) => { App.c1 = a; App.c2 = b; root.style.setProperty('--c1', a); root.style.setProperty('--c2', b); if (App.show && App.show.colors) safe(() => App.show.colors(a, b)); };
  App.scene = async id => { const L = DN.SCENES || []; if (!L.length || !App.show || !App.show.scene) return; if (!L.some(s => s.id === id)) id = L[0].id; if (App.sceneId === id) return; App.sceneId = id; try { await App.show.scene(id); } catch (e) { console.error(e); App.sceneId = ''; } };
  /* ---- who dances ---- */
  App.dancers = () => DN.DANCERS || []; App.dancer = id => App.dancers().find(d => d.id === id) || App.dancers()[0];
  App.lookOf = (id, own) => { const d = App.dancer(id), l = own === false ? {} : St.s.look[id] || {}; return App.tips(d, Object.assign({}, d && (DN.partsOf ? DN.partsOf(d.id, l.fit) : d.parts), l)); };
  /* dyed hair gets ends of a lighter or darker shade of the same colour instead of the dancer's usual second colour */
  App.tips = (d, l) => { const p = d && d.parts || {}; if (!l.hair || l.hair === p.hair) { l.tips = p.tips; return l; } const n = parseInt(l.hair.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255], dark = c[0] * .3 + c[1] * .59 + c[2] * .11 < 110; l.tips = '#' + c.map(v => Math.round(dark ? v + (255 - v) * .28 : v * .78).toString(16).padStart(2, '0')).join(''); return l; };
  App.make = async (id, look, o) => { o = o || {}; const d = App.dancer(id); if (!d || !DN.Dancer) return null; look = look || App.lookOf(d.id); const asset = await DN.Dancer.load(d.id, look.fit), dancer = new DN.Dancer(asset, look); const song = o.song || App.song || (DN.SONGS || [])[0] || { id: 'idle', bpm: 112, beats: 64, secs: [{ at: 0, n: 64, kind: 'verse', e: .4 }] }; let performer = null; if (DN.Performer && DN.Choreo) performer = new DN.Performer(o.choreo || DN.Choreo.make(song, song.id), { style: d.id, fit: look.fit, seed: (o.seed || 0) + ':' + d.id }); return { dancer, performer, name: o.name || '', me: !!o.me, id: d.id, fit: look.fit || '' }; };
  /* the own dancer alone on the stage: in the lobby, the wardrobe, while choosing a song */
  let turn = 0; App.solo = async (o) => { o = o || {}; const id = o.id || St.s.dancer || (App.dancers()[0] || {}).id; if (!id || !App.show || !App.show.cast) return; const my = ++turn; const A = App.mine; if (A && A.id === id && (A.fit || '') === ((o.look || App.lookOf(id)).fit || '') && App.castKind === 'solo' && !o.fresh) { if (A.dancer.look) A.dancer.look(o.look || App.lookOf(id)); if (A.performer && A.performer.mode) A.performer.mode(o.mode || 'idle'); return A; }
    let c; try { c = await App.make(id, o.look, { me: true, song: o.song }); } catch (e) { console.error(e); return; } if (!c || my !== turn || App.playing) { if (c) safe(() => c.dancer.dispose && c.dancer.dispose()); return; } const old = App.castL; App.mine = c; App.castKind = 'solo'; App.castL = [c]; try { await App.show.cast([c]); } catch (e) { console.error(e); } App.wipe(old); if (App.mine !== c) return c; if (c.performer && c.performer.mode) c.performer.mode(o.mode || 'greet'); if (St.s.opts.q >= 0 && c.dancer.quality) c.dancer.quality(St.s.opts.q); return c; };
  App.wipe = l => { for (const c of l || []) safe(() => c.dancer && c.dancer.dispose && c.dancer.dispose()); };
  App.drop = () => { const l = App.castL; App.castL = []; App.mine = null; App.castKind = ''; turn++; if (App.show && App.show.cast) safe(() => App.show.cast([])); App.wipe(l); };
  App.mode = m => { for (const c of App.castL || []) if (c.performer && c.performer.mode) safe(() => c.performer.mode(m)); };
  App.moveTo = song => { App.song = song; if (song) App.colors(song.col[0], song.col[1]); };
  /* ---- a song: cfg = { song, mode, lv, bots, skill, scene, stage, from } ---- */
  App.cast = cfg => { const id = St.s.dancer || (App.dancers()[0] || {}).id, L = [{ id, name: St.name || T('guest'), look: App.lookOf(id), me: true, av: St.av }]; const rest = App.dancers().filter(d => d.id !== id), r = DN.rng('c' + cfg.seed); for (let i = rest.length - 1; i > 0; i--) { const j = r.int(i + 1);[rest[i], rest[j]] = [rest[j], rest[i]]; } let n = cfg.bots || 0; const foe = cfg.stage && cfg.stage.foe;
    if (foe) { const A = App.dancers(), d = A[foe.dancer % A.length], twin = d.id === id; L.push({ id: d.id, name: DN.name(foe.name), look: Object.assign({}, d.parts, twin ? { hair: '#e9e4ff', top: '#3b2a86', bottom: '#1c1440' } : null), me: false, bot: { skill: foe.skill } }); }
    else if (!cfg.stage) for (let i = 0; i < Math.min(5, n); i++) { const d = rest[i % rest.length]; if (!d) break; L.push({ id: d.id, name: DN.name(d.name), look: Object.assign({}, d.parts), me: false, bot: { skill: DN.clamp((cfg.skill || 0) + [0, .3, -.4, .5, -.7][i], 0, 5) } }); } return L; };
  /* the page steps aside, DN.Play has the picture, the page comes back without a screen: the caller opens the next one */
  App.perform = async (song, o) => {
    UI.shutAll(); App.playing = true; root.classList.add('playing'); if (App.el) { App.el.classList.add('out', 'fw'); App.el.inert = true; } const old = App.screens[App.cur]; if (old && old.leave) safe(() => old.leave()); if (DN.Audio) { safe(() => DN.Audio.previewStop && DN.Audio.previewStop()); safe(() => DN.Audio.menu && DN.Audio.menu(false)); } App.mark(); App.colors(song.col[0], song.col[1]); App.song = song; App.drop(); let res = null;
    try { res = await DN.Play.start(Object.assign({ song }, o)); } catch (e) { console.error(e); }
    App.playing = false; root.classList.remove('playing'); if (App.el) { App.el.remove(); App.el = null; } App.castKind = 'play'; return res;
  };
  App.play = async cfg => {
    if (App.playing || !DN.Play || !DN.Play.start) return; const song = typeof cfg.song === 'string' ? (DN.SONGS || []).find(s => s.id === cfg.song) : cfg.song; if (!song) return; cfg.song = song; if (cfg.seed === undefined) cfg.seed = song.id; cfg.rseed = Date.now() % 1e6; const cast = App.cast(Object.assign({}, cfg, { seed: cfg.rseed }));
    /* cfg.ex: extra rules { id: 1, … } (src/core/27-extras.js); those that change the notes become mods */
    const sc = cfg.scene && cfg.scene !== 'auto' ? cfg.scene : song.scene, x0 = cfg.stage ? cfg.stage.ex : cfg.ex, ex = x0 && Object.keys(x0).length ? x0 : null, res = await App.perform(song, { mode: cfg.mode, lv: cfg.lv, seed: cfg.seed, cast, stage: cfg.stage, online: cfg.online, scene: sc, ex, mods: ex && DN.Extras ? DN.Extras.mods(ex) : undefined });
    St.s.plays++; St.save(); if (res && !res.quit && res.grade) DN.emit('playdone', { res, cfg, cast });
    if (cfg.online && cfg.done) return cfg.done(res); if (!res || res.quit || !res.grade) { if (res && res.again) return App.play(Object.assign({}, cfg)); return App.go(cfg.stage ? 'map' : 'songs', { back: 1, vs: cfg.bots > 0 }); } App.go('result', { res, cfg, cast });
  };
  /* the mode's three drawn steps, the first time only */
  App.howto = (mode, force) => new Promise(ok => { if (!force && St.s.seen['h' + mode]) return ok(); const el = UI.sheet({ cls: 'how', title: T('m_' + mode), body: h('ol.steps', T('h_' + mode).map((t, i) => h('li', h('span.shot', { html: DN.Pics.step(mode, i) }), h('p', h('b.n', String(i + 1)), t)))), foot: UI.btn('check', T('hgo'), () => { St.s.seen['h' + mode] = 1; St.save(); UI.shut(el); }, { cls: 'hot' }), onshut: () => ok() }); });
  /* a line of facts with slanted bars between; it breaks only between them */
  App.meta = (...a) => h('p.meta', a.filter(Boolean).map(t => h('span', t)));
  App.head = (title, right) => h('header.hd', UI.ib('back', T('back'), App.back, { snd: '' }), h('h1', title), right || null);
  App.purse = () => { const c = UI.coin(DN.fmt(St.s.coins), 'purse'); const off = DN.on('coins', n => { if (!c.isConnected) return off(); c.lastChild.textContent = DN.fmt(n); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }); c.setAttribute('aria-label', T('coins') + ' ' + St.s.coins); c.classList.add('chip'); return c; };
  App.setLang = l => { St.setLang(l); try { history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) {} location.reload(); };
})();
/* ==== src/app/31-pics.js ==== */
/* Drawn pictures of the page: record sleeves (one motif for each song, in the song's two colours), small pictures of the four modes, the steps of the instructions, scene cards. */
(function () {
  'use strict';
  const ACOL = DN.UI.ACOL, ROT = [0, -90, 90, 180], AP = 'M21 9 7 24l14 15M9 24h31', f1 = v => +v.toFixed(1); let gid = 0;
  /* arrow in a drawing: middle x,y, size s. rev: red, turned over; on: already typed */
  const ar = (d, x, y, s, o) => { o = o || {}; const c = o.rev ? '#ff3b3b' : ACOL[d]; return `<g transform="translate(${x} ${y}) scale(${s / 48}) translate(-24 -24)">${o.key ? `<rect x="-6" y="-6" width="60" height="60" rx="11" fill="${o.on ? c : '#241a58'}" stroke="${o.on ? '#fff' : c}" stroke-width="4"/>` : ''}<g transform="rotate(${ROT[d]} 24 24)" fill="none" stroke-linecap="round" stroke-linejoin="round"${o.key ? ' ' : ''}><path d="${AP}" stroke="${o.on ? '#150c34' : c}" stroke-width="7"/></g>${o.rev ? `<path d="M41 1a11 11 0 1 1-7 6M33 0l1 8 8-1" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</g>`; };
  const hand = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s || 1})"><path d="M8 15V4.500a3.500 3.500 0 0 1 7 0V13l8 2c2.300.6 3.700 2.700 3.300 5l-1.300 7.500C24.500 30.700 22 33 19 33h-5.500c-2 0-3.800-1-4.900-2.600L2 20.700c-2-3 2-6.500 4.500-4z" fill="#fff" stroke="#150c34" stroke-width="2.400" stroke-linejoin="round"/></g>`;
  const ring = (x, y, r, c, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity=".9" stroke="#fff" stroke-width="2.200"/><circle cx="${x}" cy="${y}" r="${r * (o || 1)}" fill="none" stroke="${c}" stroke-width="2.600"/>`;
  const svg = (w, h, d, c) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"${c ? ` class="${c}"` : ''}>${d}</svg>`;
  /* ---- sleeves: 100 x 100 ---- */
  const M = {
    eye: (a, b) => { let l = ''; for (let i = 0; i < 9; i++) { const t = -2.75 + i * .295, x = 50 + 42 * Math.cos(t), y = 50 + 31 * Math.sin(t); l += `M${f1(x)} ${f1(y)}L${f1(50 + 54 * Math.cos(t))} ${f1(49 + 43 * Math.sin(t))}`; } return `<path d="${l}" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/><path d="M5 50Q50 2 95 50 50 90 5 50z" fill="#fff" stroke="#150c34" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="48" r="20" fill="${b}"/><circle cx="50" cy="48" r="20" fill="none" stroke="#150c34" stroke-width="4"/><path d="M50 33l4 10 11 .7-8.500 7 2.800 10.600L50 55.400l-9.300 5.900 2.800-10.600-8.500-7 11-.7z" fill="#ffe14a"/>`; },
    signal: a => `<path d="M0 100V78l14-6 0-10h18v14l20-4v8l48-10v30z" fill="#150c34"/><path d="M50 78V34M40 78l10-26 10 26M43.500 68h13" stroke="#150c34" stroke-width="4.500" fill="none"/><circle cx="50" cy="32" r="5.500" fill="#ffe14a" stroke="#150c34" stroke-width="3"/><g fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"><path d="M38 42a16 16 0 0 1 0-21M62 42a16 16 0 0 0 0-21"/><path d="M29 50a28 28 0 0 1 0-37M71 50a28 28 0 0 0 0-37" opacity=".75"/><path d="M20 58a40 40 0 0 1 0-53M80 58a40 40 0 0 0 0-53" opacity=".45"/></g><path d="M70 84h4M80 82h4M8 86h4M20 72h4" stroke="#ffe14a" stroke-width="4"/>`,
    lantern: (a, b) => { const L = (x, y, k, o) => `<g transform="translate(${x} ${y}) scale(${k})" opacity="${o}"><path d="M0-30V-60" stroke="#fff" stroke-width="2.500"/><path d="M0 22v22M-5 26v14M5 26v14" stroke="#ffe14a" stroke-width="3" stroke-linecap="round"/><ellipse rx="29" ry="23" fill="#e8213c" stroke="#150c34" stroke-width="3.500"/><path d="M0-23c-17 6-17 40 0 46M0-23c17 6 17 40 0 46M0-23v46" fill="none" stroke="#ffe14a" stroke-width="2.200"/><rect x="-12" y="-29" width="24" height="8" rx="2" fill="#ffe14a" stroke="#150c34" stroke-width="3"/><rect x="-12" y="19" width="24" height="8" rx="2" fill="#ffe14a" stroke="#150c34" stroke-width="3"/></g>`; return `<path d="M-2 14Q50 34 102 8" fill="none" stroke="#fff" stroke-width="2"/>` + L(18, 38, .42, .8) + L(84, 34, .46, .85) + L(50, 52, .95, 1); },
    cloud: () => `<g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M64 22a14 14 0 0 1 15 13M66 11a26 26 0 0 1 24 22"/></g><path d="M22 78a17 17 0 0 1-1-34 23 23 0 0 1 43-7 19 19 0 0 1 17 41z" fill="#fff" stroke="#150c34" stroke-width="4" stroke-linejoin="round"/><path d="M36 50l9-3 5 9-5 4c2 4 4 6 8 8l4-5 9 5-3 9c-15 3-30-12-27-27z" fill="#8a6bff" stroke="#150c34" stroke-width="3.500" stroke-linejoin="round" transform="translate(4 -6) scale(.94)"/><path d="M4 92h22M34 92h8M66 90h30" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>`,
    road: (a, b) => { let s = ''; for (let i = 0; i < 11; i++) { const t = -3 + i * .286; s += `M50 40L${f1(50 + 120 * Math.cos(t))} ${f1(40 + 120 * Math.sin(t))}`; } return `<path d="${s}" stroke="#fff" stroke-width="2" opacity=".35"/><circle cx="50" cy="34" r="17" fill="#ffe14a"/><path d="M-6 42h112v60H-6z" fill="#150c34"/><path d="M46 42h8L96 102H4z" fill="#3a2a80"/><path d="M50 44v5M50 55v8M50 71v12M50 92v10" stroke="#ffe14a" stroke-width="4"/><path d="M46 42L4 102M54 42l42 60" stroke="#fff" stroke-width="2.500"/><path d="M14 50h18M4 62h16M70 52h20M82 66h16" stroke="${b}" stroke-width="3.500" stroke-linecap="round"/>`; },
    sun: (a, b) => { let r = ''; for (let i = 0; i < 18; i++) { const t = i / 18 * 6.2832, u = t + .17; r += `M50 62L${f1(50 + 95 * Math.cos(t))} ${f1(62 + 95 * Math.sin(t))}L${f1(50 + 95 * Math.cos(u))} ${f1(62 + 95 * Math.sin(u))}Z`; } return `<path d="${r}" fill="#fff" opacity=".16"/><circle cx="50" cy="50" r="27" fill="#ffe14a"/><path d="M20 53h60M20 60h60M20 67h60M20 74h60" stroke="${b}" stroke-width="3.500"/>`; },
    city: (a, b) => { const H = [34, 52, 26, 62, 44, 70, 38, 56, 30], r = DN.rng('city'); let s = '', w = ''; H.forEach((k, i) => { const x = 2 + i * 11; s += `<rect x="${x}" y="${100 - k}" width="10" height="${k}" fill="#120b30"/>`; for (let y = 104 - k; y < 96; y += 6) for (let q = 0; q < 2; q++) if (r() < .55) w += `<rect x="${x + 2 + q * 3.6}" y="${y}" width="2.300" height="3" fill="${r() < .3 ? '#ffe14a' : a}"/>`; }); return `<circle cx="70" cy="26" r="13" fill="#fff" opacity=".9"/><circle cx="64" cy="23" r="12" fill="${a}" opacity=".85"/>${s}${w}`; },
    bars: () => { let s = ''; [22, 48, 66, 38, 78, 56, 30, 62, 42].forEach((k, i) => { const x = 5 + i * 10.3; for (let y = 0; y < k; y += 8) s += `<rect x="${f1(x)}" y="${88 - y}" width="8.200" height="5.800" rx="1" fill="${y > 48 ? '#fff' : y > 28 ? '#ffe14a' : '#150c34'}" opacity="${y > 28 ? 1 : .8}"/>`; }); return s; },
    wave: () => { let s = ''; for (let i = 0; i < 9; i++) { const y = 22 + i * 9; s += `<path d="M-5 ${y}q14 ${-10 + i * 2} 28 0t28 0 28 0 28 0" stroke="${i % 3 === 1 ? '#ffe14a' : '#fff'}" stroke-width="${1.6 + i * .45}" opacity="${f1(.35 + i * .07)}" fill="none"/>`; } return `<circle cx="72" cy="22" r="11" fill="#fff"/>` + s; },
    bolt: () => `<path d="M-6 74L40 28M8 98L66 40M34 102L108 28M-6 40L22 12" stroke="#fff" stroke-width="5" opacity=".18"/><path d="M62 6L24 56h22l-10 40 42-54H54z" fill="#ffe14a" stroke="#150c34" stroke-width="5" stroke-linejoin="round"/>`,
    arrows: () => { let s = ''; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) s += `<g opacity="${x === 2 && y === 2 ? 0 : .3}" transform="translate(${10 + x * 20 + (y % 2) * 6 - 3} ${10 + y * 20}) scale(.3) translate(-24 -24) rotate(${ROT[(x + y * 2) % 4]} 24 24)"><path d="${AP}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`; return s + `<g transform="translate(50 48) scale(1.150) translate(-24 -24) rotate(135 24 24)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${AP}" stroke="#150c34" stroke-width="17"/><path d="${AP}" stroke="#fff" stroke-width="8"/></g>`; },
    moon: (a, b) => { const r = DN.rng('moon'); let s = ''; for (let i = 0; i < 26; i++) s += `<circle cx="${f1(r() * 100)}" cy="${f1(r() * 78)}" r="${f1(.5 + r() * 1.300)}" fill="#fff" opacity="${f1(.4 + r() * .6)}"/>`; return s + `<path d="M60 14a30 30 0 1 0 22 46A26 26 0 0 1 60 14z" fill="#fff"/><path d="M-4 88q18-16 34-5t30-4 44 2v24H-4z" fill="#150c34" opacity=".75"/>`; },
    floor: (a, b) => { let s = ''; for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const y0 = 46 + Math.pow(i / 6, 1.6) * 54, y1 = 46 + Math.pow((i + 1) / 6, 1.6) * 54, X = (k, y) => 50 + (k - 4) * (6 + (y - 46) * .42); if ((i + j) % 2) s += `<path d="M${f1(X(j, y0))} ${f1(y0)}H${f1(X(j + 1, y0))}L${f1(X(j + 1, y1))} ${f1(y1)}H${f1(X(j, y1))}Z" fill="${(i * 3 + j) % 5 === 0 ? '#ffe14a' : '#fff'}" opacity="${f1(.25 + i * .12)}"/>`; } return `<path d="M50 0V18" stroke="#fff" stroke-width="1.500"/><circle cx="50" cy="29" r="13" fill="#fff"/><path d="M38 24h24M37 30h26M39 36h22M44 17v24M50 16v26M56 17v24" stroke="${b}" stroke-width="1.300"/>` + s; },
    gems: () => `<path d="M50 10L82 42 50 92 18 42z" fill="#fff" opacity=".92"/><path d="M50 10L62 42 50 92 38 42z" fill="#ffe14a"/><path d="M18 42h64" stroke="#150c34" stroke-width="2.500"/><path d="M50 10L18 42 50 92 82 42zM38 42L50 10l12 32-12 50z" fill="none" stroke="#150c34" stroke-width="2.500" stroke-linejoin="round"/><path d="M8 16l5 5M92 70l-5 5M88 12l-6 6M10 78l6-6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    flame: () => `<path d="M52 6c4 16 26 24 26 50 0 20-13 34-29 34S20 78 20 60c0-12 7-18 10-27 5 4 7 8 8 13C46 36 50 22 52 6z" fill="#fff" opacity=".95"/><path d="M51 42c2 9 13 14 13 27 0 10-7 17-15 17s-15-6-15-15c0-7 4-10 6-15 3 2 4 5 4 7 4-6 6-12 7-21z" fill="#ff9a3d"/>`,
    ring: (a, b) => `<circle cx="50" cy="46" r="24" fill="#fff"/><path d="M28 38h44M26.500 46h47M28 54h44" stroke="${a}" stroke-width="3" opacity=".55"/><path d="M27 58C4 72 12 78 44 64S92 28 82 27c-3-.4-8 1-13 4" fill="none" stroke="#ffe14a" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="20" r="2.500" fill="#fff"/><circle cx="86" cy="76" r="3.500" fill="#fff"/><circle cx="82" cy="12" r="1.600" fill="#fff"/>`,
    spin: (a, b) => { let s = ''; for (let i = 0; i < 7; i++) s += `<circle cx="${50 + i * 2.2}" cy="${48 - i * 1.5}" r="${44 - i * 6}" fill="${i % 2 ? '#fff' : '#150c34'}" opacity="${i % 2 ? .92 : .85}"/>`; return s; },
    drop: () => { let s = ''; const r = DN.rng('rain'); for (let i = 0; i < 22; i++) { const x = r() * 104, y = r() * 80, l = 8 + r() * 14; s += `<path d="M${f1(x)} ${f1(y)}l${f1(-l * .3)} ${f1(l)}" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity="${f1(.3 + r() * .5)}"/>`; } return s + `<path d="M14 58a36 36 0 0 1 72 0q-6-7-12 0-6-7-12 0-6-7-12 0-6-7-12 0-6-7-12 0-6-7-12 0z" fill="#ffe14a" stroke="#150c34" stroke-width="3" stroke-linejoin="round"/><path d="M50 22v-6M50 56v26a7 7 0 0 1-14 0" fill="none" stroke="#150c34" stroke-width="4" stroke-linecap="round"/>`; },
    wheel: () => { let s = '', c = ''; for (let i = 0; i < 10; i++) { const t = i / 10 * 6.2832, x = f1(50 + 36 * Math.cos(t)), y = f1(46 + 36 * Math.sin(t)); s += `M50 46L${x} ${y}`; c += `<rect x="${x - 5}" y="${y - 1}" width="10" height="9" rx="3" fill="${i % 2 ? '#ffe14a' : '#fff'}"/>`; } return `<path d="M50 46L30 100M50 46L70 100" stroke="#150c34" stroke-width="5"/><circle cx="50" cy="46" r="36" fill="none" stroke="#fff" stroke-width="3"/><circle cx="50" cy="46" r="28" fill="none" stroke="#fff" stroke-width="1.500"/><path d="${s}" stroke="#fff" stroke-width="1.800"/>${c}<circle cx="50" cy="46" r="7" fill="#150c34"/>`; },
    guard: (a, b) => { const r = DN.rng('guard'); let s = ''; for (let i = 0; i < 18; i++) s += `<circle cx="${f1(r() * 100)}" cy="${f1(r() * 60)}" r="${f1(.6 + r())}" fill="#fff" opacity="${f1(.35 + r() * .5)}"/>`; return s + `<path d="M66 54L108 30V80Z" fill="#fff3b0" opacity=".55"/><circle cx="42" cy="42" r="27" fill="#ffe9a8" stroke="#150c34" stroke-width="4"/><circle cx="30" cy="58" r="3.500" fill="#f3cf77"/><circle cx="55" cy="60" r="2.500" fill="#f3cf77"/><circle cx="24" cy="46" r="2.500" fill="#f3cf77"/><path d="M29 45q4 4 8 0M46 45q4 4 8 0M38 54q4 3.500 8 0" fill="none" stroke="#150c34" stroke-width="3" stroke-linecap="round"/><path d="M15 31Q14 12 42 11t27 20q-27-9-54 0z" fill="#2b2f8f" stroke="#150c34" stroke-width="4" stroke-linejoin="round"/><path d="M15 31q27-9 54 0l5 5q-32-8-62 0z" fill="#150c34" stroke="#150c34" stroke-width="3" stroke-linejoin="round"/><path d="M42 14l2 4.500 4.800.5-3.600 3.200 1 4.800-4.200-2.500-4.200 2.500 1-4.800-3.600-3.200 4.800-.5z" fill="${b}"/><g transform="rotate(-6 64 56)"><rect x="52" y="51" width="13" height="8" rx="2" fill="#ff3d8b" stroke="#150c34" stroke-width="3"/><path d="M65 50l7-3v16l-7-3z" fill="#fff" stroke="#150c34" stroke-width="3" stroke-linejoin="round"/></g><path d="M0 100V80h16v-8h12v8h26v-5l12-7 12 7v5h22v20z" fill="#150c34"/><path d="M8 86h4M36 86h4M62 80h5M86 86h4" stroke="#ffe14a" stroke-width="4"/>`; },
    globe: (a, b) => { const r = DN.rng('globe'); let s = ''; for (let i = 0; i < 24; i++) { const t = r() * 6.2832, d = Math.sqrt(r()) * 27; s += `<circle cx="${f1(50 + d * Math.cos(t))}" cy="${f1(39 + d * Math.sin(t))}" r="${f1(1 + r() * 1.300)}" fill="#fff"/>`; } return `<circle cx="50" cy="40" r="34" fill="#24327e" stroke="#150c34" stroke-width="4"/><path d="M19 54q14-9 31-5t31 4a34 34 0 0 1-62 1z" fill="#fff"/><path d="M44 53V28l6-11 6 11v25z" fill="${b}" stroke="#150c34" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="33" r="4.200" fill="#ffe14a" stroke="#150c34" stroke-width="2"/><path d="M50 30.800V33l1.800 1" stroke="#150c34" stroke-width="1.600" fill="none" stroke-linecap="round"/><path d="M29 55V39h11v15zM60 54V42h12v12z" fill="#8a6bff" stroke="#150c34" stroke-width="3" stroke-linejoin="round"/><path d="M34.500 43.500v5M66 46v4M50 42.500v6" stroke="#ffe14a" stroke-width="3.500"/>${s}<path d="M24 32a28 28 0 0 1 12-16" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".85"/><path d="M26 69h48l7 17H19z" fill="#ffe14a" stroke="#150c34" stroke-width="4" stroke-linejoin="round"/>`; },
    token: () => { let s = ''; const n = 13, px = 6; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 6, y - 6); if (d > 6.400) continue; const in1 = d < 5.300, e = d >= 4.200 && in1, tri = x >= 5 && x <= 8 && Math.abs(y - 6) <= 8 - x; s += `<rect x="${11 + x * px}" y="${2 + y * px}" width="${px + .3}" height="${px + .3}" fill="${!in1 ? '#150c34' : tri ? '#ff3dc8' : e ? (x + y < 11 ? '#fff6b8' : '#e59a1f') : '#ffd23f'}"/>`; } const st = (x, y, k) => `<path d="M${x} ${y - k * 2}v${k * 4}M${x - k * 2} ${y}h${k * 4}" stroke="#fff" stroke-width="${k}"/>`; return `<g opacity=".22" fill="#150c34">${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="0" y="${i * 15}" width="100" height="6"/>`).join('')}</g>` + s + st(12, 16, 3) + st(91, 62, 3) + st(87, 10, 2); },
    loop: (a, b) => { const P = t => { const x = 44 * Math.cos(t), y = 15 * Math.sin(t), c = Math.cos(-.32), q = Math.sin(-.32); return [50 + x * c - y * q, 43 + x * q + y * c]; }, arc = (u, v) => { let d = ''; for (let i = 0; i <= 24; i++) { const p = P(u + (v - u) * i / 24); d += (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1]); } return d; }, r = DN.rng('loop'); let s = ''; for (let i = 0; i < 22; i++) s += `<circle cx="${f1(r() * 100)}" cy="${f1(r() * 90)}" r="${f1(.5 + r() * 1.200)}" fill="#fff" opacity="${f1(.4 + r() * .5)}"/>`; const rail = (u, v) => `<path d="${arc(u, v)}" fill="none" stroke="#150c34" stroke-width="7" stroke-linecap="round"/><path d="${arc(u, v)}" fill="none" stroke="#fff" stroke-width="2.500" stroke-dasharray="2 4"/>`; let c = ''; [2.02, 1.53, 1.04].forEach((t, i) => { const p = P(t), q = P(t - .05), g = Math.atan2(q[1] - p[1], q[0] - p[0]) * 57.3; c += `<g transform="translate(${f1(p[0])} ${f1(p[1] - 5)}) rotate(${f1(g)})"><path d="${i === 2 ? 'M-10-8H3Q12-8 12 3V7H-10z' : 'M-10-8H10V7H-10z'}" fill="#fff" stroke="#150c34" stroke-width="3.200" stroke-linejoin="round"/><path d="M-7-2.500H7" stroke="#ffe14a" stroke-width="5.500" stroke-dasharray="4 1.500"/><path d="M-9 4.500H${i === 2 ? 11 : 9}" stroke="${i === 1 ? a : '#ff3d8b'}" stroke-width="2.500"/></g>`; }); return s + rail(3.1416, 6.2832) + `<circle cx="50" cy="41" r="22" fill="#ffc46b" stroke="#150c34" stroke-width="4"/><path d="M31 33q18 7 38-2M29 43q20 8 42-1M34 54q15 5 32-1" stroke="${b}" stroke-width="3.500" fill="none" stroke-linecap="round" opacity=".7"/>` + rail(0, 3.1416) + c; },
  };
  const PICK = { heat: 'sun', mart: 'city', ball: 'floor', blink: 'eye', roof: 'signal', lamp: 'lantern', cloud: 'cloud', over: 'road', moon: 'guard', snow: 'globe', coin: 'token', orbit: 'loop' }, ORD = Object.keys(M).slice(0, -4); const P = DN.Pics = { motifs: M, pick: PICK };
  const motif = s => { if (PICK[s.id] && M[PICK[s.id]]) return PICK[s.id]; const i = (DN.SONGS || []).findIndex(q => q.id === s.id); return ORD[(i < 0 ? DN.rng(s.id).int(99) : i) % ORD.length]; };
  /* the name on the sleeve, one or two lines */
  const lines = n => { if (/[^\x20-\x7e…]/.test(n)) return n.length > 5 ? [n.slice(0, Math.ceil(n.length / 2)), n.slice(Math.ceil(n.length / 2))] : [n]; const w = n.split(' '); if (w.length < 2 || n.length < 9) return [n]; let best = null; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length); if (!best || m < best.m) best = { m, l: [a, b] }; } return best.l; };
  P.sleeve = (s, bare) => { const g = 'sl' + (++gid), [a, b] = s.col, nm = DN.name(s.name), L = lines(nm.length > 24 ? nm.slice(0, 23).trim() + '…' : nm), zh = /[^\x20-\x7e…]/.test(nm), fs = Math.min(zh ? 22 : 17, 88 / Math.max(...L.map(x => x.length)) / (zh ? 1 : .66)); return svg(100, 100, `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="${g}d" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#0c0a1e" stop-opacity="0"/><stop offset="1" stop-color="#0c0a1e" stop-opacity=".88"/></linearGradient></defs><rect width="100" height="100" fill="url(#${g})"/>${M[motif(s)](a, b)}${bare ? '' : `<rect width="100" height="100" fill="url(#${g}d)"/>` + L.map((t, i) => `<text x="7" y="${f1(93 - (L.length - 1 - i) * fs * 1.02)}" font-size="${f1(fs)}" class="sn">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`).join('')}<path d="M0 0H58L30 100H0Z" fill="#fff" opacity=".09"/>`); };
  P.disc = s => { const [a, b] = s.col; return svg(100, 100, `<circle cx="50" cy="50" r="49" fill="#0a0718"/><g fill="none" stroke="#fff" opacity=".13"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="39"/><circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="29"/><circle cx="50" cy="50" r="24"/></g><path d="M50 50L22 8A50 50 0 0 1 50 1zM50 50L78 92A50 50 0 0 1 50 99z" fill="#fff" opacity=".13"/><circle cx="50" cy="50" r="18" fill="${a}"/><path d="M50 32a18 18 0 0 1 0 36z" fill="${b}"/><circle cx="50" cy="50" r="3.500" fill="#0a0718"/>`); };
  /* ---- the four modes, 84 x 48 ---- */
  /* star: five points on a glowing line, a falling star with its tail, a ribbon (list of points), a bar with an arrow head */
  const SB = '#4f8dff', pts = (xs, y, r, on) => { const a = xs[0], z = xs[xs.length - 1]; return `<path d="M${f1(a - r * 1.7)} ${y}H${f1(z + r * 1.7)}" stroke="${SB}" stroke-width="${f1(r * .5)}" stroke-linecap="round" opacity=".55"/><path d="M${f1(a - r * 1.7)} ${y}H${f1(z + r * 1.7)}" stroke="#d6f6ff" stroke-width="${f1(r * .2)}" stroke-linecap="round"/>` + xs.map((x, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i === on ? '#bfeaff' : '#17307f'}" stroke="${SB}" stroke-width="${f1(r * .5)}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#eafcff" stroke-width="${f1(r * .22)}"/>`).join(''); };
  const five = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i & 1 ? r * .46 : r; d += (i ? 'L' : 'M') + f1(x + Math.cos(a) * q) + ' ' + f1(y + Math.sin(a) * q); } return `<path d="${d}Z" fill="#fff" stroke="#fff" stroke-width="${f1(r * .22)}" stroke-linejoin="round"/>`; };
  const nst = (x, y, r, tail) => (tail ? `<path d="${tail}" fill="none" stroke="#9fe3ff" stroke-width="${f1(r * .75)}" stroke-linecap="round" opacity=".5"/>` : '') + `<circle cx="${x}" cy="${y}" r="${r}" fill="${SB}" stroke="#fff" stroke-width="${f1(r * .22)}"/>` + five(x, y, r * .62);
  const rib = (d, w) => `<path d="${d}" fill="none" stroke="${SB}" stroke-width="${w * 1.55}" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/><path d="${d}" fill="none" stroke="#f4fdff" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  P.mode = m => m === 'classic' ? svg(84, 48, ar(0, 13, 15, 15, { key: 1, on: 1 }) + ar(2, 32.500, 15, 15, { key: 1, on: 1 }) + ar(3, 52, 15, 15, { key: 1 }) + ar(1, 71.500, 15, 15, { key: 1 }) + `<rect x="5" y="33" width="74" height="9" rx="4.500" fill="#0c0820" stroke="#fff" stroke-width="1.600"/><rect x="50" y="33" width="15" height="9" fill="#ffe14a"/><circle class="mb" cx="24" cy="37.500" r="6" fill="#fff" stroke="#ff3d8b" stroke-width="2.200"/>`) :
    m === 'star' ? svg(84, 48, rib('M58 38V20H74V12Q74 5 64 3', 3.6) + pts([10, 26, 42, 58, 74], 38, 6.2, 3) + `<g class="mf">${nst(10, 17, 5.6, 'M31 3Q12 1 10 12')}</g>` + `<g class="mf">${nst(33, 22, 5.6)}</g>`) :
    m === 'fall' ? svg(84, 48, `<path d="M26 0H58L80 48H4Z" fill="#0c0820" opacity=".85"/><path d="M26 0L4 48M34 0L23 48M42 0V48M50 0L61 48M58 0L80 48" stroke="#fff" stroke-width="1" opacity=".5"/><path d="M8.500 38.500H75.500" stroke="#fff" stroke-width="3"/><path class="mf" d="M11 33.500h13l-1.200 5.500h-13.600z" fill="${ACOL[0]}" stroke="#fff"/><path class="mf" d="M30 20h11v4.800H28.900z" fill="${ACOL[1]}" stroke="#fff"/><path class="mf" d="M43.500 8h7.400l1 4h-8.400z" fill="${ACOL[2]}" stroke="#fff"/><path d="M56 12h5.800l6 14.500h-8.200z" fill="${ACOL[3]}" stroke="#fff" opacity=".95"/>`) :
      svg(84, 48, `<path d="M57 34Q75 32 72 13" stroke="#fff" stroke-width="15" stroke-linecap="round" fill="none" opacity=".95"/><path d="M57 34Q75 32 72 13" stroke="#3b2a86" stroke-width="11.500" stroke-linecap="round" fill="none"/>` + ring(17, 27, 9, ACOL[0], 1.550) + ring(38, 14, 8, ACOL[1], 1.250) + ring(57, 34, 8, ACOL[2], 1.100) + '<g class="sn" font-size="11" text-anchor="middle"><text x="16.500" y="31">1</text><text x="37.500" y="18">2</text><text x="56.500" y="38" style="fill:#150c34">3</text></g>');
  /* ---- the instructions, 240 x 104 ---- */
  const bar = (x, on) => `<rect x="24" y="76" width="192" height="15" rx="7.500" fill="#0c0820" stroke="#fff" stroke-width="2"/><rect x="150" y="76" width="30" height="15" fill="${on ? '#ffe14a' : '#b89b1c'}"/><path d="M165 74v19" stroke="#fff" stroke-width="2.500"/><circle cx="${x}" cy="83.500" r="10" fill="#fff" stroke="#ff3d8b" stroke-width="3.500"/>`;
  const lanes = d => `<path d="M92 0H148L196 104H44Z" fill="#0c0820" opacity=".8"/><path d="M92 0L44 104M106 0L82 104M120 0V104M134 0L158 104M148 0L196 104" stroke="#fff" stroke-width="1.200" opacity=".45"/><path d="M53 84H187" stroke="#fff" stroke-width="4"/>` + d;
  const nt = (l, y, h, c) => { const e = (k, v) => 120 + (k - 2) * (14 + 24 * v / 104); return `<path d="M${f1(e(l, y) + 2)} ${y}H${f1(e(l + 1, y) - 2)}L${f1(e(l + 1, y + h) - 2)} ${y + h}H${f1(e(l, y + h) + 2)}Z" fill="${c || ACOL[l]}" stroke="#fff" stroke-width="1.800" stroke-linejoin="round"/>`; };
  const LX = [24, 72, 120, 168, 216], arr = (x, y, x2) => `<path d="M${x} ${y}H${x2}M${x2 - 11} ${y - 10}L${x2} ${y}l-11 10" fill="none" stroke="#ffe14a" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>`;
  const num = (x, y, t, d) => `<text class="sn" x="${x}" y="${y}" font-size="17" text-anchor="middle"${d ? ' style="fill:#150c34"' : ''}>${t}</text>`;
  P.step = (m, i) => svg(240, 104, m === 'classic' ? [
    [0, 2, 2, 3, 1].map((d, k) => ar(d, 40 + k * 40, 40, 28, { key: 1, on: k < 3 })).join('') + hand(150, 52, 1.250),
    ar(0, 70, 50, 42, { key: 1, rev: 1 }) + `<path d="M108 50h26M126 41l10 9-10 9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` + ar(3, 174, 50, 42, { key: 1 }) + hand(182, 58, 1.150),
    [0, 2, 3].map((d, k) => ar(d, 78 + k * 42, 34, 28, { key: 1, on: 1 })).join('') + bar(165, 1) + hand(172, 62, 1.100)][i] : m === 'star' ? [
      nst(168, 27, 12, 'M126 6Q160 -4 167 12') + pts(LX, 76, 15, 1) + nst(72, 68, 14, 'M114 7Q74 4 72 48') + `<circle cx="72" cy="75" r="27" fill="none" stroke="#ffe14a" stroke-width="3"/>` + hand(74, 76, 1.150),
      rib('M72 76V38H120V22Q120 8 140 3', 11) + pts(LX, 76, 15, 1) + arr(84, 57, 116) + hand(70, 74, 1.150),
      pts(LX, 76, 15, 2) + `<path d="M120 76H164" stroke="#fff" stroke-width="10"/><path d="M160 62L182 76l-22 14z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>` + nst(120, 76, 15) + arr(122, 44, 172) + hand(117, 78, 1.150)][i] : m === 'fall' ? [
      lanes(nt(0, 40, 9) + nt(1, 62, 11) + nt(2, 18, 7) + nt(3, 30, 8) + `<path d="M214 22v40M204 52l10 12 10-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
      lanes(`<path d="M81 88L84 0H102L100 88Z" fill="${ACOL[1]}" opacity=".22"/>` + nt(1, 78, 12) + `<circle cx="101" cy="84" r="24" fill="none" stroke="#ffe14a" stroke-width="3"/>` + hand(96, 76, 1.100)),
      lanes(nt(2, 14, 72, 'rgba(255,225,74,.55)') + nt(2, 78, 12) + hand(136, 74, 1.100) + '<path d="M212 78V26M202 38l10-12 10 12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')][i] : [
        ring(56, 62, 20, ACOL[0], 1.150) + ring(118, 38, 20, ACOL[1], 1.450) + ring(184, 60, 20, ACOL[3], 1.750) + num(56, 68, 1) + num(118, 44, 2) + num(184, 66, 3),
        ring(62, 52, 21, ACOL[0], 1.950) + num(62, 58, 1) + `<path d="M112 52h22M126 43l10 9-10 9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` + ring(182, 52, 21, ACOL[0], 1.140) + num(182, 58, 1) + hand(186, 58, 1.150),
        `<path d="M58 72Q120 0 184 62" stroke="#fff" stroke-width="42" stroke-linecap="round" fill="none"/><path d="M58 72Q120 0 184 62" stroke="#2c1f6e" stroke-width="36" stroke-linecap="round" fill="none"/><path d="M58 72Q120 0 184 62" stroke="${ACOL[2]}" stroke-width="2.500" stroke-dasharray="3 8" stroke-linecap="round" fill="none"/>` + ring(58, 72, 17, ACOL[2], 1) + num(58, 78, 1, 1) + `<circle cx="126" cy="38" r="30" fill="#ffe14a" fill-opacity=".16" stroke="#ffe14a" stroke-width="2.500" stroke-dasharray="5 6"/><circle cx="126" cy="36" r="15" fill="#fff" stroke="#ff3d8b" stroke-width="4"/>` + hand(136, 46, 1.150)][i]);
  P.ar = ar;
})();
/* ==== src/app/32-home.js ==== */
/* The lobby, the first visit, name and face. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App;
  const meChip = () => h('button.chip.me', { 'aria-label': T('me'), tap: App.nameSheet }, UI.avatar(St.av), h('b', St.name || T('guest')));
  const starsOf = () => { let n = 0; for (const k in St.s.stars) n += St.starN(k); return n; };
  App.screens.home = { shot: 'lobby',
    enter(el) {
      const row = (ic, k, sub, col, tap) => h('button.mi', { style: { '--c': col }, tap }, h('i.mic', { html: UI.icon[ic] }), h('span.mt', h('b', T(k)), sub ? h('small', sub) : null));
      const menu = h('nav.menu', UI.btn('play', T('play'), () => App.go('songs', { vs: false }), { cls: 'hot big go', snd: 'go' }));
      menu.firstChild.dataset.first = 1; if (DN.STAGES && DN.STAGES.length) menu.append(row('tour', 'tour', T('tourS', starsOf() + ' / ' + DN.STAGES.length * 3), 'var(--lemon)', () => App.go('map'))); menu.append(row('vs', 'vs', T('vsS'), 'var(--cyan)', () => App.go('songs', { vs: true }))); if (DN.Rooms) menu.append(row('pals', 'friends', T('friendsS'), 'var(--green)', () => DN.Rooms.open())); menu.append(row('wear', 'wardrobe', T('wearS'), 'var(--violet)', () => App.go('wardrobe')));
      el.append(h('header.hd', h('a.ib', { href: '../', 'aria-label': T('allgames'), title: T('allgames'), html: UI.icon.grid }), meChip(), h('span.gr'), App.purse(), UI.ib('gear', T('settings'), () => App.go('settings'))), UI.logo(), h('div.free'), menu);
      if (DN.Audio && DN.Audio.menu && App.un) try { DN.Audio.previewStop && DN.Audio.previewStop(); DN.Audio.menu(true); } catch (e) {} App.solo({ mode: 'greet' }); if (!App.playing && App.sceneId && St.s.sel.scene !== 'auto') App.scene(St.s.sel.scene || 'club');
      if (!St.s.seen.hello) setTimeout(() => App.hello(), 450); else if (/MicroMessenger/i.test(navigator.userAgent) && !St.s.seen.wx) wx(el);
    } };
  const wx = el => { const b = h('div.wx', { role: 'note' }, h('p', T('wx')), UI.ib('x', T('close'), () => { St.s.seen.wx = 1; St.save(); b.remove(); App.fit(); }, { snd: 'back' })); el.querySelector('.logo').before(b); requestAnimationFrame(App.fit); };
  /* name and one of the shared faces; both go along into every game of the site */
  const nameForm = () => { let av = St.av < 0 ? Math.floor(Math.random() * DN.AVATARS.length) : St.av; const inp = h('input.fld', { value: St.name, placeholder: T('nameP'), maxlength: '10', 'aria-label': T('name'), autocomplete: 'off', enterkeyhint: 'done', on: { keydown: e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } } } }); const avs = h('div.avs', { role: 'radiogroup', 'aria-label': T('me') }, DN.AVATARS.map((a, i) => h('button', { role: 'radio', 'aria-checked': String(i === av), 'aria-label': DN.name(a), tap: e => { av = i; [...avs.children].forEach((b, k) => b.setAttribute('aria-checked', String(k === i))); } }, UI.avatar(i)))); return { el: h('div.nform', inp, avs), save() { St.name = inp.value; St.av = av; } }; };
  App.nameSheet = () => { const f = nameForm(), el = UI.sheet({ title: T('me'), body: f.el, foot: UI.btn('check', T('done'), () => UI.shut(el), { cls: 'hot' }), onshut: () => { f.save(); const c = App.el && App.el.querySelector('.me'); if (c) c.replaceWith(meChip()); } }); };
  /* first visit: dancer, name, beat */
  App.hello = async () => {
    const list = App.dancers(); if (list.length) await new Promise(ok => { let id = St.s.dancer; const own = list.filter(d => App.free(d)); if (!own.some(d => d.id === id)) id = own[0].id;
      const cards = h('div.dcards', { role: 'radiogroup' }, own.map(d => h('button.dcard', { role: 'radio', 'aria-checked': String(d.id === id), style: { '--c': d.col || 'var(--pink)' }, tap: () => { id = d.id; [...cards.children].forEach((b, i) => b.setAttribute('aria-checked', String(own[i].id === id))); App.solo({ id }); } }, App.face(d), h('b', DN.name(d.name))))); if (App.mine && App.mine.id !== id) App.solo({ id });
      const el = UI.sheet({ cls: 'low', title: T('w1'), shut: false, body: [cards, h('p.sub', T('w1s'))], foot: UI.btn('check', T('wgo'), () => { St.s.dancer = id; St.save(); UI.shut(el); App.solo(); ok(); }, { cls: 'hot' }) }); });
    if (!St.name) await new Promise(ok => { const f = nameForm(), el = UI.sheet({ title: T('w2'), shut: false, body: f.el, foot: UI.btn('check', T('next'), () => { f.save(); UI.shut(el); const c = App.el && App.el.querySelector('.me'); if (c) c.replaceWith(meChip()); ok(); }, { cls: 'hot' }) }); });
    St.s.seen.hello = 1; St.save(); if (!DN.Play || !DN.Play.calibrate || !DN.Audio) return; const el = UI.sheet({ title: T('w3'), shut: false, body: h('p.say', T('w3s')), foot: [UI.btn(null, T('later'), () => UI.shut(el), { snd: 'back' }), UI.btn('drum', T('w3go'), () => { UI.shut(el); App.calibrate(); }, { cls: 'hot' })] });
  };
  App.calibrate = async () => { if (!DN.Play || !DN.Play.calibrate) return; try { DN.Audio.menu && DN.Audio.menu(false); DN.Audio.previewStop && DN.Audio.previewStop(); } catch (e) {} let v; const U = document.getElementById('ui'); U.classList.add('away'); try { v = await DN.Play.calibrate(); } catch (e) { console.error(e); } U.classList.remove('away'); if (typeof v === 'number' && isFinite(v)) { St.s.off = v; St.s.cal = 1; St.save(); if (DN.Audio) DN.Audio.offset = v; } if (App.cur !== 'songs' && DN.Audio && DN.Audio.menu) try { DN.Audio.menu(true); } catch (e) {} return v; };
  /* small portrait of a dancer: a picture if there is one, else the colours of the dancer */
  App.face = d => { const n = 'ui-face-' + d.id + '.webp', has = DN.Files.ver[n]; return h('span.face', { style: { '--h': (d.parts || {}).hair || '#888', '--t': (d.parts || {}).top || '#666', 'background-image': has ? `url(${DN.Files.url(n)})` : undefined }, 'aria-hidden': 'true' }); };
  App.price = d => d.cost !== undefined ? d.cost : { ren: 1200, coco: 1200, luna: 2500 }[d.id] || 0; App.free = d => !App.price(d) || St.has('d:' + d.id) || DN.cheat;
})();
/* ==== src/app/33-songs.js ==== */
/* Choosing a song: sleeves in a row that can be pushed along, what is in the song, mode, difficulty, rivals, stage, speed. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App, MODES = ['classic', 'fall', 'bubble', 'star'];
  const time = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  App.grade = (g, cls) => h('span.gr-' + (g || 'none') + '.grade' + (cls ? '.' + cls : ''), g || '');
  App.screens.songs = { back: 'home', shot: 'lobby', key: null,
    enter(el, data) {
      const O = DN.Own, L = (DN.SONGS || []).concat(O ? O.list() : []), sel = St.s.sel, want = data.song || sel.song; /* songs from the player's device are read a moment later */ if (O && O.ready && want && !L.some(q => q.id === want)) O.ready.then(() => { if (App.cur === 'songs' && App.el === el && O.get(want)) App.go('songs', { song: want, vs: App.vs ? 1 : false }); }); if (!L.length) { el.append(App.head(T('songs'))); return; } let s = L.find(q => q.id === (data.song || sel.song)) || L[0]; if (data.vs === true && !sel.bots) sel.bots = 3; if (data.vs === false) App.vs = 0; else if (data.vs) App.vs = 1;
      const bots = () => App.vs ? sel.bots || 3 : 0; let tm = 0, lock = 0;
      const rail = h('div.rail.scroll', { role: 'listbox', 'aria-label': T('songs') }), covs = L.map(q => h('button.cov', { role: 'option', 'aria-label': DN.name(q.name), 'data-id': q.id, snd: '', tap: () => pick(q, true), style: { '--c1': q.col[0], '--c2': q.col[1] } }, h('span.disc', { html: DN.Pics.disc(q) }), h('span.slv', { html: DN.Pics.sleeve(q) }))); rail.append(...covs); if (O) rail.append(h('button.cov.add', { 'aria-label': T('ownadd'), tap: async () => { if (DN.Audio && DN.Audio.previewStop) DN.Audio.previewStop(); const ids = O.list().map(q => q.id).join(), q = await O.open(); if (App.cur !== 'songs' || App.el !== el) return; if (q || ids !== O.list().map(x => x.id).join()) App.go('songs', { song: q ? q.id : s.id, vs: App.vs ? 1 : false }); else pick(s, true, true); } }, h('span.slv', h('i', { html: UI.icon.plus }), h('b', T('ownadd')))));
      const info = h('div.sinfo'), modes = h('div.modes', { role: 'group' }), lvs = h('div.lvs', { role: 'group' }), opts = h('div.opts');
      const go = UI.btn('play', T('start'), () => start(), { cls: 'hot big go', snd: 'go' });
      const best = () => { const b = St.best(s.id, sel.mode, sel.lv); info.replaceChildren(h('h2', DN.name(s.name)), h('p', DN.name(s.style)), App.meta(T('bpm', s.bpm), time(s.len)), h('p.bst', b ? [App.grade(b.grade), h('span.n', DN.fmt(b.score)), b.all ? h('em', T('r_all')) : b.full ? h('em', T('r_full')) : null] : h('span.no', T('nobest')))); };
      const drawModes = () => modes.replaceChildren(...MODES.map(m => h('button.mode', { 'aria-pressed': String(m === sel.mode), tap: () => { sel.mode = m; App.met(m); St.save(); drawModes(); drawLv(); drawOpts(); best(); } }, h('span.mp', { html: DN.Pics.mode(m) }), h('b', T('m_' + m)), h('small', T('mt_' + m)), App.newMark(m))));
      const drawLv = () => lvs.replaceChildren(...[0, 1, 2].map(i => { const b = St.best(s.id, sel.mode, i); return h('button.lv.lv' + i, { 'aria-pressed': String(i === sel.lv), tap: () => { sel.lv = i; St.save(); drawLv(); best(); } }, h('b', T('l' + i)), h('span.lvn', { 'aria-label': T('lvN', s.lv[i]) }, h('i', { html: UI.icon.star }), h('span.n', String(s.lv[i]))), b ? App.grade(b.grade) : null); }));
      const opt = (ic, name, val, tap) => h('button.opt', { tap, 'aria-label': name + ' ' + val }, h('i', { html: UI.icon[ic] }), h('span', h('small', name), h('b', val)));
      const scName = () => { const q = (DN.SCENES || []).find(x => x.id === sel.scene); return q ? DN.name(q.name) : T('sceneAuto'); };
      const drawOpts = () => { opts.replaceChildren(opt('vs', T('opp'), bots() ? T('oppN', bots()) : T('solo'), rivals), ...((DN.SCENES || []).length > 1 ? [opt('scene', T('scene'), scName(), scenes)] : []), ...(quick() ? [opt('fast', T('speed'), '× ' + (+St.s.opts.speed).toFixed(1), speed), h('button.opt.qm', { 'aria-label': T('howto'), tap: guide }, h('i', { html: UI.icon.help }))] : [opt('help', T('howto'), T('m_' + sel.mode), guide)])); opts.classList.toggle('four', quick()); };
      const quick = () => sel.mode === 'fall' || sel.mode === 'star', guide = () => App.howto(sel.mode, true);   /* modes with a flow: speed, and the guide as a small button */
      const rivals = () => { let n = bots(); const sk = h('div.fr', h('span.lab', T('skill')), h('div.skills', T('skills').map((t, i) => h('button', { 'aria-pressed': String(i === sel.skill), tap: e => { sel.skill = i; [...e.currentTarget.parentNode.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); } }, h('span.meter', { style: { '--k': (i + 1) / 6 } }), h('b', t))))); const f = () => { sk.inert = !n; sk.classList.toggle('dimmed', !n); }; f(); UI.sheet({ title: T('opp'), body: [h('div.fr', UI.seg([[0, T('solo')], ...[1, 2, 3, 4, 5].map(i => [i, String(i)])], n, v => { n = v; App.vs = v ? 1 : 0; if (v) sel.bots = v; f(); }, T('opp'))), sk], onshut: () => { St.save(); drawOpts(); } }); };
      const scenes = () => { const has = q => !App.scCost(q) || St.has('s:' + q.id) || DN.cheat; const set = id => { sel.scene = id; St.save(); drawOpts(); App.scene(id === 'auto' ? s.scene : id); UI.shut(x); }; const x = UI.sheet({ title: T('scene'), body: h('div.scards', h('button.scard', { 'aria-pressed': String(!sel.scene || sel.scene === 'auto'), tap: () => set('auto') }, h('span.sp.auto', { html: UI.icon.note }), h('b', T('sceneAuto'))), (DN.SCENES || []).map(q => h('button.scard', { 'aria-pressed': String(sel.scene === q.id), tap: () => { if (has(q)) return set(q.id); UI.shut(x); App.go('wardrobe', { tab: 'scene', item: q.id }); } }, App.scenePic(q), h('b', DN.name(q.name)), has(q) ? null : UI.coin(App.scCost(q))))) }); };
      const speed = () => { const o = St.s.opts, val = h('span.n.big'), show = () => { val.textContent = '× ' + (+o.speed).toFixed(1); }; show(); const step = d => { o.speed = +DN.clamp(Math.round((o.speed + d) * 10) / 10, .5, 3).toFixed(1); sl.value = o.speed; sl.style.setProperty('--p', (o.speed - .5) / 2.5 * 100 + '%'); show(); fl.style.setProperty('--d', (1.5 / o.speed).toFixed(2) + 's'); }; const sl = UI.slide(o.speed, .5, 3, .1, v => { o.speed = v; show(); fl.style.setProperty('--d', (1.5 / v).toFixed(2) + 's'); }, T('speed')), fl = h('div.flow', { style: { '--d': (1.5 / o.speed).toFixed(2) + 's' }, 'aria-hidden': 'true' }, [0, 1, 2, 3].map(i => h('i', { style: { '--c': UI.ACOL[i], '--i': i } }))); UI.sheet({ title: T('speed'), body: [fl, h('div.fr.mid', val), h('div.fr.step', UI.ib('minus', '-', () => step(-.1)), sl, UI.ib('plus', '+', () => step(.1)))], onshut: () => { St.save(); drawOpts(); } }); };
      const center = (sm) => { const c = covs[L.indexOf(s)]; lock = performance.now() + (sm ? 500 : 120); rail.scrollTo({ left: c.offsetLeft - (rail.clientWidth - c.offsetWidth) / 2, behavior: sm && !DN.calm() ? 'smooth' : 'auto' }); };
      const pick = (q, sm, first) => { if (q === s && !first) { center(sm); return; } s = q; sel.song = q.id; St.save(); covs.forEach((c, i) => { c.setAttribute('aria-selected', String(L[i] === q)); }); App.moveTo(q); if (sm !== null) center(sm); best(); drawLv(); info.classList.remove('ch'); void info.offsetWidth; info.classList.add('ch'); if (!first) DN.snd('pick'); clearTimeout(tm); tm = setTimeout(() => { if (App.cur !== 'songs' || App.playing) return; const A = DN.Audio; if (A && A.preview) try { A.preview(q.id); } catch (e) {} App.mode('show'); if (!sel.scene || sel.scene === 'auto') App.scene(q.scene); }, first ? 200 : 380); };
      /* pushed along by hand: the sleeve that comes to rest in the middle is the chosen one */
      let st = 0; rail.addEventListener('scroll', () => { if (performance.now() < lock) return; clearTimeout(st); st = setTimeout(() => { if (performance.now() < lock) return; const m = rail.scrollLeft + rail.clientWidth / 2; let b = 0, bd = 1e9; covs.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - m); if (d < bd) { bd = d; b = i; } }); if (L[b] !== s) pick(L[b], null); }, 110); }, { passive: true });
      if (matchMedia('(hover: hover)').matches) { let d = null; rail.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); const t = performance.now(); if (t < (rail.wt || 0)) return; rail.wt = t + 160; pick(L[DN.clamp(L.indexOf(s) + Math.sign(e.deltaY), 0, L.length - 1)], true); } }, { passive: false }); }
      const start = async () => { await App.howto(sel.mode); App.play({ song: s, mode: sel.mode, lv: sel.lv, bots: bots(), skill: sel.skill, scene: sel.scene || 'auto' }); };
      this.key = e => { const i = L.indexOf(s), d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, a = document.activeElement; if (!d || !(rail.contains(a) || a === go || a === document.body)) return false; const n = DN.clamp(i + d, 0, L.length - 1); if (n !== i) { pick(L[n], true); if (rail.contains(a)) covs[n].focus({ preventScroll: true }); } return true; };
      go.dataset.first = 1; el.append(App.head(T('songs'), App.purse()), h('div.left', h('div.lt', info, h('div.free')), rail), h('div.pick', modes, lvs, opts, go)); drawModes(); drawOpts(); App.solo({ mode: 'show', song: s }); pick(s, false, true); requestAnimationFrame(() => center(false)); this.fitR = new ResizeObserver(() => center(false)); this.fitR.observe(rail);
    }, leave() { if (this.fitR) this.fitR.disconnect(); if (DN.Audio && DN.Audio.previewStop) DN.Audio.previewStop(); } };
  /* a mode that came later carries a small mark until it was picked once */
  App.newMark = m => m === 'star' && !St.s.seen.nstar && !St.s.seen.hstar ? h('em.newm', T('newm')) : null; App.met = m => { if (m === 'star') St.s.seen.nstar = 1; };
  /* a small number is a price class, a big one the price */
  App.scCost = q => !q || !q.cost ? 0 : q.cost > 9 ? q.cost : [0, 800, 1500, 2500][Math.min(3, q.cost)];
  App.scenePic = q => { const n = 'ui-scene-' + q.id + '.webp'; return h('span.sp', { style: DN.Files.ver[n] ? { 'background-image': `url(${DN.Files.url(n)})` } : {}, html: DN.Files.ver[n] ? '' : UI.icon.scene }); };
})();
/* ==== src/app/34-wardrobe.js ==== */
/* The wardrobe: who dances, colours for hair, eyes and clothes, extras, stages. Everything can be tried on first; what is not owned yet adds up on the button. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App, PARTS = ['hair', 'eyes', 'top', 'bottom', 'shoes'];
  const n2 = (hex, zh, en) => ({ hex, zh, en });
  const COL = [n2('#1d1a26', '墨黑', 'Ink'), n2('#f4f1ff', '雪白', 'White'), n2('#9aa3b8', '银灰', 'Silver'), n2('#6b3f2a', '栗棕', 'Chestnut'), n2('#e3bd7f', '亚麻', 'Blond'), n2('#ff86b8', '樱粉', 'Pink'), n2('#ff2f7d', '品红', 'Magenta'), n2('#e2263a', '正红', 'Red'), n2('#ff8a2e', '橘橙', 'Orange'), n2('#ffd92e', '柠檬', 'Lemon'), n2('#7fe0a4', '薄荷', 'Mint'), n2('#1f9a5e', '松绿', 'Green'), n2('#2fd4f2', '湖蓝', 'Aqua'), n2('#2a5bd8', '深海', 'Blue'), n2('#b79bff', '丁香', 'Lilac'), n2('#6a35c9', '葡萄', 'Grape')];
  const FREE = { hair: ['#1d1a26', '#6b3f2a', '#e3bd7f', '#ff86b8'], eyes: ['#6b3f2a', '#2a5bd8', '#1f9a5e'], top: ['#f4f1ff', '#1d1a26', '#e2263a'], bottom: ['#1d1a26', '#f4f1ff', '#2a5bd8'], shoes: ['#f4f1ff', '#1d1a26', '#ff2f7d'] };
  const colCost = () => (DN.PRICES || {}).colour || 120, has = k => St.has(k) || !!DN.cheat, accs = () => DN.ACCS || [], AC = { clip: 'cheap', bands: 'cheap', bow: 'cheap', cap: 'mid', shades: 'mid', phones: 'good', halo: 'good', wings: 'top', crown: 'top' }, accCost = a => a.cost !== undefined ? a.cost : (DN.PRICES || {})[AC[a.id] || 'mid'] || 600;
  App.screens.wardrobe = { back: 'home', shot: 'wardrobe', leave() { if (this.off) this.off(); const sc = St.s.sel.scene; App.scene(sc && sc !== 'auto' ? sc : (App.song || {}).scene || 'club'); },
    enter(el, data) {
      let tab = data.tab || 'me', id = St.s.dancer, look = App.lookOf(id), tryD = null, tryC = {}, tryA = new Set(), tryS = null, ang = 0; look.acc = (look.acc || []).slice();
      const list = h('div.wlist.scroll'), tabs = h('div.wtabs.scroll', { role: 'tablist' }), foot = h('div.wfoot'), free = h('div.free.turn', h('span.hint', h('i', { html: UI.icon.turn }), T('turn')));
      const kC = (p, hex) => 'c:' + p + ':' + hex, ownC = (p, hex) => hex === (App.dancer(id).parts || {})[p] || FREE[p].includes(hex) || has(kC(p, hex)), ownA = a => !accCost(a) || has('a:' + a.id), ownS = s => !App.scCost(s) || has('s:' + s.id);
      const slot = i => (accs().find(q => q.id === i) || {}).slot, under = t => ((St.s.look[id] || {}).acc || []).filter(x => x !== t && slot(x) && slot(x) === slot(t));
      const save = () => { if (tryD) return; const L = {}, d = App.dancer(id).parts || {}, was = St.s.look[id] || {}; for (const p of PARTS) { const v = tryC[p] ? was[p] : look[p]; if (v && v !== d[p]) L[p] = v; } L.acc = look.acc.filter(a => !tryA.has(a)); /* what a thing only tried on has pushed aside stays */ for (const t of tryA) L.acc.push(...under(t).filter(x => !L.acc.includes(x))); St.s.look[id] = L; St.save(); };
      const wear = () => { const c = App.mine; if (c && c.id === id) { if (c.dancer.look) c.dancer.look(look); if (c.performer && c.performer.mode) c.performer.mode('show'); } else App.solo({ id, look, mode: 'greet' }).then(() => { if (App.cur === 'wardrobe') turn(0); }); };
      const cost = () => (tryD ? App.price(App.dancer(tryD)) : 0) + Object.keys(tryC).length * colCost() + [...tryA].reduce((n, a) => n + accCost(accs().find(x => x.id === a) || {}), 0) + (tryS ? App.scCost(DN.SCENES.find(s => s.id === tryS)) : 0);
      const undo = () => { if (tryS) App.scene(St.s.sel.scene && St.s.sel.scene !== 'auto' ? St.s.sel.scene : 'club'); if (tryD) id = St.s.dancer; tryD = tryS = null; tryC = {}; tryA.clear(); look = App.lookOf(id); look.acc = (look.acc || []).slice(); wear(); draw(); };
      const buy = () => { const c = cost(); if (St.s.coins < c) { DN.snd('wrong'); return UI.note(T('poor', DN.fmt(c - St.s.coins))); } if (tryD) { St.give('d:' + tryD); St.s.dancer = tryD; } for (const p in tryC) St.give(kC(p, tryC[p])); for (const a of tryA) St.give('a:' + a); if (tryS) { St.give('s:' + tryS); St.s.sel.scene = tryS; } St.coins(-c); tryD = tryS = null; tryC = {}; tryA.clear(); save(); DN.snd('buy'); DN.buzz([12, 40, 20]); UI.note(T('bought')); if (App.mine && App.mine.performer && App.mine.performer.mode) App.mine.performer.mode('win'); setTimeout(() => { if (App.cur === 'wardrobe') App.mode('show'); }, 2600); draw(); };
      const tag = (own, on, c) => on && own ? h('span.tag.on', { html: UI.icon.check }) : own ? null : UI.coin(c, 'tag');
      const draw = () => { const ae = document.activeElement, box = [tabs, list].find(b => ae && ae !== b && b.contains(ae)), nth = box ? [...box.children].indexOf(ae.closest('button')) : -1, vis = nth >= 0 && ae.matches(':focus-visible');
        const T2 = ['me', ...PARTS, ...(accs().length ? ['acc'] : []), ...((DN.SCENES || []).length > 1 ? ['scene'] : [])]; tabs.replaceChildren(...T2.map(k => h('button.wtab', { role: 'tab', 'aria-selected': String(k === tab), 'aria-label': T('d_' + k), tap: () => { tab = k; draw(); list.scrollTo(0, 0); } }, h('i', { html: UI.icon[k] }), h('b', T('d_' + k))))); const at = tabs.querySelector('[aria-selected=true]'); if (at) tabs.scrollLeft = at.offsetLeft - (tabs.clientWidth - at.offsetWidth) / 2;
        let L = []; if (tab === 'me') L = App.dancers().map(d => { const own = App.free(d), on = d.id === id; return h('button.dcard', { 'aria-pressed': String(on), 'aria-label': DN.name(d.name) + (own ? '' : ' ' + App.price(d)), style: { '--c': d.col || 'var(--pink)' }, tap: () => { if (on) return; id = d.id; tryC = {}; tryA.clear(); tryD = own ? null : id; if (own) { St.s.dancer = id; St.save(); } look = App.lookOf(id); look.acc = (look.acc || []).slice(); wear(); draw(); } }, App.face(d), h('b', DN.name(d.name)), tag(own, on, App.price(d))); });
        else if (PARTS.includes(tab)) { const def = (App.dancer(id) || { parts: {} }).parts[tab], C = def && !COL.some(c => c.hex === def.toLowerCase()) ? [n2(def, '原色', 'Own'), ...COL] : COL; L = C.map(c => { const own = ownC(tab, c.hex), on = (look[tab] || '').toLowerCase() === c.hex.toLowerCase(); return h('button.swt', { 'aria-pressed': String(on), 'aria-label': DN.name(c) + (own ? '' : ' ' + colCost()), title: DN.name(c), style: { '--c': c.hex }, tap: () => { look[tab] = c.hex; App.tips(App.dancer(id), look); if (own) delete tryC[tab]; else tryC[tab] = c.hex; save(); wear(); draw(); } }, h('i.sw0'), h('b', DN.name(c)), own ? null : h('span.pl', { html: UI.icon.lock })); }); }
        else if (tab === 'acc') L = accs().map(a => { const own = ownA(a), on = look.acc.includes(a.id); return h('button.acard', { 'aria-pressed': String(on), 'aria-label': DN.name(a.name) + (own ? '' : ' ' + accCost(a)), tap: () => { if (on) { look.acc = look.acc.filter(x => x !== a.id); if (tryA.delete(a.id)) look.acc.push(...under(a.id)); } else { look.acc = look.acc.filter(x => { const b = accs().find(q => q.id === x), clash = b && a.slot && b.slot === a.slot; if (clash) tryA.delete(x); return !clash; }); look.acc.push(a.id); if (!own) tryA.add(a.id); } save(); wear(); draw(); } }, h('i.apic', { html: App.accPic(a) }), h('b', DN.name(a.name)), tag(own, on, accCost(a))); });
        else L = DN.SCENES.map(s => { const own = ownS(s), on = (tryS || (St.s.sel.scene && St.s.sel.scene !== 'auto' ? St.s.sel.scene : App.sceneId)) === s.id; return h('button.scard', { 'aria-pressed': String(on), 'aria-label': DN.name(s.name) + (own ? '' : ' ' + App.scCost(s)), tap: () => { App.scene(s.id); tryS = own ? null : s.id; if (own) { St.s.sel.scene = s.id; St.save(); } draw(); } }, App.scenePic(s), h('b', DN.name(s.name)), tag(own, on, App.scCost(s))); });
        list.className = 'wlist scroll w-' + (PARTS.includes(tab) ? 'col' : tab); list.replaceChildren(...L); const c = cost(); foot.classList.toggle('on', c > 0); foot.replaceChildren(...(c ? [UI.btn('x', T('undo'), undo, { cls: 'sm', snd: 'back' }), h('button.btn.lem.buy', { tap: buy, snd: '', 'aria-label': T('buy') + ' ' + c }, h('span', T('buy')), UI.coin(DN.fmt(c)))] : [])); if (nth >= 0 && box.children[nth]) box.children[nth].focus({ preventScroll: true, focusVisible: vis }); requestAnimationFrame(() => App.fit()); };
      /* drag to turn */
      const turn = a => { const v = App.show; if (v && v.spin) v.spin(a - ang); ang = a; }; let px = null, vel = 0, raf = 0; const spin = () => { vel *= .93; turn(ang + vel); if (Math.abs(vel) > .002 && px === null && App.cur === 'wardrobe') raf = requestAnimationFrame(spin); };
      free.addEventListener('pointerdown', e => { px = e.clientX; vel = 0; cancelAnimationFrame(raf); try { free.setPointerCapture(e.pointerId); } catch (x) {} free.classList.add('used'); }); free.addEventListener('pointermove', e => { if (px === null) return; vel = (e.clientX - px) * .011; px = e.clientX; turn(ang + vel); }); const up = () => { if (px === null) return; px = null; spin(); }; free.addEventListener('pointerup', up); free.addEventListener('pointercancel', up); this.off = () => { px = null; cancelAnimationFrame(raf); };
      this.key = e => { if (document.activeElement !== free) return false; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { turn(ang + (e.key === 'ArrowLeft' ? -.3 : .3)); return true; } return false; }; free.tabIndex = 0; free.setAttribute('aria-label', T('turn'));
      el.append(App.head(T('wardrobe'), App.purse()), free, h('div.wpan.pan', tabs, list, foot)); App.solo({ mode: 'show' }); draw();
      if (data.item && tab === 'scene') { const s = DN.SCENES.find(q => q.id === data.item); if (s && !ownS(s)) { tryS = s.id; App.scene(s.id); draw(); } }
    } };
  App.accPic = a => { const n = 'ui-acc-' + a.id + '.webp'; return DN.Files.ver[n] ? `<img src="${DN.Files.url(n)}" alt="">` : UI.icon.acc; };
})();
/* ==== src/app/35-map.js ==== */
/* The campaign: seven chapters (shown in the order in which they open), six stages each, the card of the chosen stage with its rival, song, rules and goals. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App;
  App.starMap = () => { const o = {}; for (const k in St.s.stars) o[k] = St.starN(k); return o; };
  App.open = s => !!DN.cheat || (DN.stageOpen ? DN.stageOpen(s, App.starMap()) : true);
  App.nextStage = () => DN.STAGES.find(s => !(St.star(s.id)) && App.open(s)) || DN.STAGES.find(s => St.starN(s.id) < 3 && App.open(s)) || DN.STAGES[0];
  App.goalList = (s, bits, cls) => h('ul.goals' + (cls ? '.' + cls : ''), s.goals.map((g, i) => h('li' + (bits >> i & 1 ? '.ok' : ''), h('i', { html: UI.icon.star }), h('span', DN.goalText(s, g)))));
  App.playStage = async s => { await App.howto(s.mode); App.play({ song: s.song, mode: s.mode, lv: s.lv, stage: s, seed: s.id, bots: s.foe ? 1 : 0, scene: 'auto' }); };
  App.screens.map = { back: 'home', shot: 'lobby',
    enter(el, data) {
      const C = DN.CHAPTERS || [], ORD = C.map((c, i) => i).sort((a, b) => C[a].need - C[b].need || a - b), sum = St.starAll(); let cur = data.stage ? DN.STAGES.find(s => s.id === data.stage) || App.nextStage() : App.map && DN.STAGES.find(s => s.id === App.map) || App.nextStage(), ch = cur.ch, tm = 0;
      const chs = h('div.chs.scroll', { role: 'tablist' }), nodes = h('div.nodes', { role: 'group' }), card = h('div.stc.pan');
      const foeShow = () => { clearTimeout(tm); tm = setTimeout(() => { if (App.cur !== 'map' || App.playing) return; const f = App.cast({ stage: cur, seed: 1 })[1]; App.solo(f ? { id: f.id, look: f.look, mode: 'show', fresh: 1 } : { mode: 'show', fresh: 1 }); }, 260); };
      const drawCh = () => { chs.replaceChildren(...ORD.map(i => { const c = C[i], open = sum >= c.need || DN.cheat; let n = 0; for (const s of DN.STAGES) if (s.ch === i) n += St.starN(s.id); return h('button.chb', { role: 'tab', 'aria-selected': String(i === ch), tap: () => { ch = i; const L = DN.STAGES.filter(s => s.ch === i); cur = L.find(s => App.open(s) && !St.star(s.id)) || L[0]; drawCh(); drawN(); drawCard(); } }, h('b', DN.name(c.name)), open ? h('small', h('i', { html: UI.icon.star }), n + ' / 18', c.tag && !n && App.newMark('star')) : h('small', h('i', { html: UI.icon.lock }), String(c.need))); })); const a = chs.children[ORD.indexOf(ch)]; if (a) chs.scrollLeft = a.offsetLeft - (chs.clientWidth - a.offsetWidth) / 2; };
      const drawN = () => nodes.replaceChildren(...DN.STAGES.filter(s => s.ch === ch).map(s => { const op = App.open(s), n = St.starN(s.id); return h('button.nod' + (s.boss ? '.boss' : '') + (op ? '' : '.shut'), { 'aria-pressed': String(s === cur), 'aria-label': T('stageN', DN.stageNo(s)) + ' ' + DN.name(s.name), style: { '--c1': s.song.col[0], '--c2': s.song.col[1], '--i': s.n }, tap: () => { cur = s; App.map = s.id; drawN(); drawCard(); } }, h('span.nb', op ? h('span.n', String(s.n + 1)) : h('i', { html: UI.icon.lock })), UI.stars(n, 3)); }));
      const drawCard = () => { const s = cur, op = App.open(s), mods = Object.keys(s.mod || {}).filter(k => s.mod[k]); App.moveTo(s.song); foeShow();
        const why = () => { const c = C[s.ch]; return sum < c.need ? T('needS', c.need - sum) : T('prevS'); };
        const go = UI.btn(op ? 'play' : 'lock', op ? T('go') : why(), () => op && App.playStage(s), { cls: op ? 'hot big' : 'sm', off: !op, snd: 'go' }); go.dataset.first = 1;
        card.replaceChildren(...[h('div.sth', h('span.slv', { html: DN.Pics.sleeve(s.song, true) }), h('div', h('small', DN.stageNo(s) + (s.foe ? ' · ' + T('rival') + ' ' + DN.name(s.foe.name) : '')), h('h2', DN.name(s.name)), App.meta(DN.name(s.song.name), T('m_' + s.mode), T('l' + s.lv))), h('span.mp', { html: DN.Pics.mode(s.mode) })), mods.length ? h('p.mods', mods.map(k => h('span', h('b', T('mod_' + k)), T('modx_' + k)))) : null, App.goalList(s, St.star(s.id)), go].filter(Boolean)); requestAnimationFrame(() => App.fit()); };
      el.append(App.head(T('map'), h('span.chip.starsum', h('i', { html: UI.icon.star }), h('span.n', sum + ' / ' + DN.STAGES.length * 3))), chs, h('div.free'), nodes, card); drawCh(); drawN(); drawCard(); if (DN.Audio && DN.Audio.menu && App.un) try { DN.Audio.menu(true); } catch (e) {}
    } };
})();
/* ==== src/app/36-result.js ==== */
/* After a song: grade, score, what was hit, the others, coins and stars. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App, J = ['perfect', 'great', 'good', 'bad', 'miss'];
  App.screens.result = { shot: 'result', back: () => App.go(App.data.cfg && App.data.cfg.stage ? 'map' : 'songs', { back: 1, vs: App.vs }), leave() { for (const t of this.tm || []) clearTimeout(t); this.tm = []; App.castKind = ''; },
    enter(el, { res, cfg }) {
      this.tm = []; const at = (ms, f) => this.tm.push(setTimeout(() => { if (el.isConnected) f(); }, DN.calm() ? 0 : ms)), st = cfg.stage, multi = (res.players || []).length > 1, song = cfg.song;
      /* what it brings */
      const bits = st ? DN.stageCheck(st, res).reduce((a, b, i) => a | (b ? 1 << i : 0), 0) : 0, had = st ? St.star(st.id) : 0, fresh = bits & ~had; let nf = 0; for (let v = fresh; v; v &= v - 1) nf++; if (st) { St.s.stars[st.id] = had | bits; if (!St.s.stars[st.id]) delete St.s.stars[st.id]; }
      const rec = st ? { score: false } : St.record(song.id, cfg.mode, cfg.lv, res), list = DN.coinList ? DN.coinList(res, { win: res.win, stars: nf, first: st && !had && bits ? 1 : 0, online: cfg.online ? (res.players || []).length - 1 : 0 }) : [], gain = list.reduce((a, x) => a + x.n, 0); St.coins(gain);
      const ok = st ? !!bits : multi ? res.win : res.acc > .55, good = st ? (bits & 1) : ok; (App.castL || []).forEach((c, i) => { const p = (res.players || []).find(q => q.i === i); if (c.performer && c.performer.mode) c.performer.mode(c.me ? (good ? 'win' : 'lose') : multi && p && p.rank === 1 ? 'win' : 'lose'); });
      if (App.show && App.show.shot && res.players) try { App.show.shot('result', { rank: res.players.map(p => p.i) }); } catch (e) {}
      const head = st ? T(bits ? 'r_pass' : 'r_failst') : multi ? (res.rank === 1 ? T('r_win') : T('r_pl', res.rank)) : T('r_solo');
      const score = h('span.n.scn' + (res.score >= 1e6 ? '.long' : ''), '0'), counts = h('div.cnts', J.map((j, i) => h('div.cn.j-' + j, { style: { '--i': i } }, h('b', T('j_' + j)), h('span.n', String(res.counts[j] || 0)))));
      const stamp = h('div.stamp.gr-' + res.grade, { role: 'img', 'aria-label': res.grade }, h('span.sg', h('i', { 'aria-hidden': 'true' }, res.grade), h('b', res.grade)));
      const mid = h('div.rmid.scroll' + (st ? '.duo' : ''), h('div.pan.rsc', h('div.sc1', h('small', T('r_score')), score, rec.score ? h('em.new', T('r_new')) : null), h('div.sc2', h('span', h('small', T('r_acc')), h('span.n', (res.acc * 100).toFixed(1) + '%')), h('span', h('small', T('r_combo')), h('span.n', String(res.best)))), counts),
        st ? h('div.pan.rgo', App.goalList(st, had | bits)) : null,
        multi ? h('ol.rank' + (res.players.length > 3 ? '.many' : ''), res.players.map((p, i) => h('li' + (p.me ? '.me' : ''), { style: { '--i': i } }, h('span.n.pos', String(p.rank)), h('b', p.me ? p.name || T('you') : p.name), p.grade ? App.grade(p.grade) : null, h('span.n', DN.fmt(p.score))))) : null,
        gain ? h('div.gain', UI.coin('+' + gain), h('span', list.map(x => h('i', x.name + ' ' + x.n)))) : null);
      const nx = st && DN.STAGES[st.i + 1], canN = nx && bits && App.open(nx);
      const B = [st ? UI.btn('tour', T('tomap'), () => App.go('map', { back: 1, stage: st.id }), { snd: 'back' }) : UI.btn('list', T('tosongs'), () => App.go('songs', { back: 1, vs: App.vs }), { snd: 'back' }), UI.btn('again', T('again'), () => App.play(Object.assign({}, cfg)), { cls: canN || !st && ok ? '' : 'hot', snd: 'go' })];
      if (canN) B.push(UI.btn('next', T('nextst'), () => { App.map = nx.id; App.go('map', { stage: nx.id }); }, { cls: 'hot', snd: 'go' })); else if (!st) { const L = DN.SONGS, q = L[(L.findIndex(x => x.id === song.id) + 1) % L.length]; B.push(UI.btn('next', T('next1'), () => App.go('songs', { song: q.id, vs: App.vs }), { cls: ok ? 'hot' : '', snd: 'go' })); } else B.push(UI.btn('x', T('home'), () => App.go('home', { back: 1 }), { snd: 'back' }));
      B[1].dataset.first = 1; el.append(h('div.rtop', h('div', h('h1', head), App.meta(DN.name(song.name), T('m_' + cfg.mode), T('l' + cfg.lv)), res.all || res.full ? h('em.fl', T(res.all ? 'r_all' : 'r_full')) : null), stamp), h('div.free'), h('div.rbox', mid, h('div.rbtn', B)));
      const more = () => mid.classList.toggle('more', mid.scrollHeight - mid.scrollTop > mid.clientHeight + 6); mid.addEventListener('scroll', more, { passive: true }); requestAnimationFrame(more); at(600, more);
      at(350, () => { stamp.classList.add('on'); DN.snd('star'); DN.buzz([20, 30, 40]); if (App.show && App.show.fx && good) try { App.show.fx('win', (App.castL || []).findIndex(c => c.me), {}); } catch (e) {} }); at(550, () => { UI.run(score, Math.round(res.score), 1100, DN.fmt); DN.snd(good ? 'win' : 'lose'); }); if (good) at(900, () => DN.snd('cheer', { vol: .7 }));
      if (st) st.goals.forEach((g, i) => { const li = mid.querySelectorAll('.goals li')[i]; if (fresh >> i & 1) { li.classList.add('wait'); at(1300 + i * 280, () => { li.classList.remove('wait'); li.classList.add('got'); DN.snd('star', { rate: 1 + i * .12 }); }); } }); if (gain) at(1900, () => DN.snd('coin')); if (rec.score && !st) at(1500, () => { const e = mid.querySelector('.new'); if (e) e.classList.add('on'); });
      if (DN.Audio && DN.Audio.menu) at(3200, () => { try { DN.Audio.menu(true); } catch (e) {} });
    } };
})();
/* ==== src/app/37-settings.js ==== */
/* Settings: sound, language, beat, picture, save text, about. */
(function () {
  'use strict';
  const UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App;
  const saveBox = () => { const inp = h('textarea.fld', { rows: '2', placeholder: T('s_in'), 'aria-label': T('s_in'), spellcheck: 'false', autocapitalize: 'off' }); return h('div.savb', h('p', T('s_saveS')), h('div.row', UI.btn('copy', T('s_copy'), async () => { const t = St.code(); if (await UI.copy(t)) UI.note(T('s_copied')); else { inp.value = t; inp.focus(); inp.select(); UI.note(T('s_nocopy')); } }, { cls: 'sm' })), inp, h('div.row', UI.btn('again', T('s_load'), async () => { const t = inp.value; if (!St.load.test(t)) { DN.snd('wrong'); return UI.note(T('s_bad')); } if (await UI.ask(T('s_load'), T('s_loadQ'), T('s_load')) && St.load(t)) { UI.note(T('s_good')); setTimeout(() => location.reload(), 900); } }, { cls: 'sm' }))); };
  App.screens.settings = { back: 'home', shot: 'lobby', enter(el) {
    const o = St.s.opts, vol = (k, v) => { o[k] = v; if (DN.Audio && DN.Audio.vol) DN.Audio.vol(k, v); St.save(); }, row = (t, x, s) => h('div.row', h('span.rt', h('b', t), s ? h('small', s) : null), x), sec = (t, ...k) => h('section', h('h2', t), k);
    const ms = () => T('s_calN', Math.round((St.s.off || 0) * 1000)), c = h('small', ms());
    const box = h('div.sets.scroll',
      sec(T('s_snd'), row(T('s_music'), UI.slide(o.music, 0, 1, .05, v => vol('music', v), T('s_music'))), row(T('s_sfx'), UI.slide(o.sfx, 0, 1, .05, v => vol('sfx', v), T('s_sfx'), () => DN.snd('perfect'))), h('div.row', h('span.rt', h('b', T('s_cal')), h('small', T('s_calS')), c), UI.btn(null, T('s_calGo'), async () => { await App.calibrate(); c.textContent = ms(); }, { cls: 'sm' }))),
      sec(T('s_look'), h('div.row.col', h('span.rt', h('b', T('s_q'))), UI.seg([-1, 0, 1, 2].map(q => [q, T('s_qs')[q + 1]]), o.q, q => { o.q = q; St.save(); if (App.show && App.show.quality) App.show.quality(q); }, T('s_q'))), row(T('s_keys'), UI.sw(o.keys, v => { o.keys = v ? 1 : 0; St.save(); }, T('s_keys'))), navigator.maxTouchPoints > 0 ? h('div.row.col', h('span.rt', h('b', T('s_side'))), UI.seg([[0, T('s_sides')[0]], [1, T('s_sides')[1]]], o.side, v => { o.side = v; St.save(); }, T('s_side'))) : null, navigator.vibrate ? row(T('s_buzz'), UI.sw(o.buzz, v => { o.buzz = v ? 1 : 0; St.save(); if (v) DN.buzz(30); }, T('s_buzz'))) : null, h('div.row.col', h('span.rt', h('b', T('s_lang'))), UI.seg([['zh', '中文'], ['en', 'English']], DN.lang, l => { if (l !== DN.lang) { St.now(); App.setLang(l); } }, T('s_lang')))),
      sec(T('s_save'), saveBox()), sec(T('s_about'), h('dl.cred', T('credits').map(([a, b, d]) => [h('dt', a), h('dd', h('b', b), d ? h('small', d) : null)]))));
    el.append(App.head(T('settings')), h('div.free'), h('div.pan.setp', box)); App.solo({ mode: 'idle' });
  } };
})();
/* ==== src/app/38-own.js ==== */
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
/* ==== src/app/39-ahead.js ==== */
/* What will probably be needed next is fetched while the player is still choosing, so that a song starts sooner: rivals, songs. One file after the other, only into the browser's own store, never when the phone asks to save data. */
(function () {
  'use strict';
  const F = DN.Files, App = DN.App, St = DN.Store, seen = new Set(), list = []; let busy = false, tm = 0;
  const thrift = () => { const c = navigator.connection; return !!(c && (c.saveData || /2g/.test(c.effectiveType || ''))); };
  const next = async () => { if (busy || App.playing || document.hidden) return; const n = list.shift(); if (!n) return; busy = true; try { const r = await fetch(F.url(n), { priority: 'low' }); if (r.ok) await r.arrayBuffer(); } catch (e) {} busy = false; setTimeout(next, 60); };
  const want = (...a) => { for (const n of a) if (F.ver[n] && !seen.has(n)) { seen.add(n); list.push(n); } next(); };
  const dancer = (id, fit) => { const k = id + (fit ? '-' + fit : ''); want(`dancer-${k}.bin`, `dancer-${k}.webp`, `dancer-${k}-m.webp`); };
  DN.on('screen', name => { clearTimeout(tm); if (thrift()) return; tm = setTimeout(() => { if (App.playing || App.cur !== name) return;
    if (name === 'map' && App.nextStage) { const s = App.nextStage(); if (s && s.song.file) want(s.song.file); if (s && s.foe) dancer(App.dancers()[s.foe.dancer % App.dancers().length].id); }
    if (name === 'songs' && App.vs || name === 'room') for (const d of App.dancers()) dancer(d.id);
    if (name === 'home') { want('moves-b.bin'); const q = (DN.SONGS || []).find(q => q.id === St.s.sel.song); if (q && q.file) want(q.file); } }, 1800); });
  DN.on('playdone', () => setTimeout(next, 3000));
})();
/* ==== src/app/40-play-base.js ==== */
/* Playing a song: words, options, sizes. DN.Play is put together by the files 40 to 49. */
(function () {
  'use strict';
  const P = DN.Play = DN.Play || {};
  DN.words({
    zh: { pl_perfect: '完美', pl_great: '很棒', pl_good: '不错', pl_bad: '偏了', pl_miss: '漏了', pl_early: '早了', pl_late: '晚了', pl_combo: '连击', pl_fever: '全场沸腾', pl_go: '跳起来', pl_ready: '准备',
      pl_full: '全连', pl_all: '全部完美', pl_end: '跳完了', pl_next: '下一轮', pl_ok: '确认', pl_space: '空格', pl_fin: '收尾动作',
      pl_pause: '暂停', pl_paused: '已暂停', pl_cont: '继续跳', pl_again: '重新开始', pl_quit: '不跳了', pl_online: '歌还在继续', pl_back: '接着跳', pl_leave: '离开这局', pl_load: '正在布置舞台', pl_fail: '没能加载完，检查一下网络', pl_retry: '再试一次', pl_loadback: '返回',
      pl_kclassic: '右手按方向键，白球进亮区时左手按空格', pl_kfall: '按 D F J K 或方向键', pl_kbubble: '圆圈合拢时点它（鼠标或 Z / X）', pl_kstar: '星星落进圈里时按 D F 空格 J K；带箭头的，再按旁边那个键', pl_tstar: '星星落进圈里时点它；带箭头的，按住往那边滑', pl_tclassic: '右手按方向，白球进亮区时左手点确认', pl_tclassicL: '左手按方向，白球进亮区时右手点确认', pl_tfall: '方块落到亮线时点它那一道', pl_tbubble: '圆圈合拢时点它',
      cal_t: '对准节拍', cal_s: '听着“嗒”声，跟着点，至少 8 下', cal_bt: '蓝牙耳机的声音会晚到一些，戴着耳机校准最准。', cal_tap: '跟着点这里', cal_n: '还差 {0} 下', cal_ok: '很稳，可以保存了', cal_wide: '点得有点散，再点几下会更准', cal_ms: '{0} 毫秒', cal_late: '声音晚 {0} 毫秒', cal_early: '声音早 {0} 毫秒', cal_zero: '不用调整', cal_again: '重来', cal_save: '保存', cal_x: '关闭', cal_fine: '微调' },
    en: { pl_perfect: 'PERFECT', pl_great: 'GREAT', pl_good: 'GOOD', pl_bad: 'BAD', pl_miss: 'MISS', pl_early: 'EARLY', pl_late: 'LATE', pl_combo: 'COMBO', pl_fever: 'FEVER', pl_go: 'DANCE', pl_ready: 'READY',
      pl_full: 'FULL COMBO', pl_all: 'ALL PERFECT', pl_end: 'FINISH', pl_next: 'Next', pl_ok: 'OK', pl_space: 'SPACE', pl_fin: 'FINISHER',
      pl_pause: 'Pause', pl_paused: 'Paused', pl_cont: 'Keep dancing', pl_again: 'Start over', pl_quit: 'Quit song', pl_online: 'The song is still going', pl_back: 'Back to it', pl_leave: 'Leave this round', pl_load: 'Setting the stage', pl_fail: 'Loading stopped. Check your connection.', pl_retry: 'Try again', pl_loadback: 'Back',
      pl_kclassic: 'Right hand types the arrows, left hand hits Space in the bright zone', pl_kfall: 'Press D F J K or the arrow keys', pl_kbubble: 'Hit each circle as its ring closes (mouse or Z / X)', pl_kstar: 'Press D F Space J K as a star lands; for an arrow also press the key beside it', pl_tstar: 'Tap a ring when a star lands in it; for an arrow, swipe that way', pl_tclassic: 'Right hand taps the arrows, left hand taps OK in the bright zone', pl_tclassicL: 'Left hand taps the arrows, right hand taps OK in the bright zone', pl_tfall: 'Tap the lane when a note reaches the line', pl_tbubble: 'Tap each circle as its ring closes',
      cal_t: 'Match the beat', cal_s: 'Listen to the click and tap along, at least 8 times', cal_bt: 'Bluetooth headphones delay the sound a little, so calibrate with them on.', cal_tap: 'Tap here in time', cal_n: '{0} more', cal_ok: 'Steady. Ready to save', cal_wide: 'A bit scattered. A few more taps will help', cal_ms: '{0} ms', cal_late: 'Sound is {0} ms late', cal_early: 'Sound is {0} ms early', cal_zero: 'No change needed', cal_again: 'Again', cal_save: 'Save', cal_x: 'Close', cal_fine: 'Fine tune' }
  });
  /* options are in the save (DN.Store.s.opts): speed .5 to 3, buzz 0/1, keys 0/1 (show which keys to press), side 1/0 (classic by touch: arrows under the right or the left hand), eco 1/0 (the 3D picture 30 times a second; the notes keep their pace) */
  const DEF = { speed: 1, buzz: 1, keys: 1, side: 1, eco: 0 };
  P.opt = k => { const s = DN.Store && DN.Store.s, o = s && s.opts; return o && o[k] !== undefined ? o[k] : DEF[k]; };
  P.J = ['perfect', 'great', 'good', 'bad', 'miss'];
  P.JC = { perfect: ['#ffe14a', '#ff3d8b'], great: ['#b8f8ff', '#25c4ff'], good: ['#c6ffd9', '#3fd873'], bad: ['#ffd7a3', '#ff8a2b'], miss: ['#c9c2e6', '#7d74a8'] };
  P.LANE = ['#ff3d8b', '#25e0ff', '#ffe14a', '#58e08a']; P.RED = '#ff3b3b'; P.INK = '#0c0a1e';
  const VIB = { tap: 6, perfect: 14, great: 10, wrong: [10, 30, 18], miss: 26, big: [18, 40, 18, 40, 40] };
  P.vib = k => { if (P.opt('buzz') && navigator.vibrate && P._touched) try { navigator.vibrate(VIB[k] || 8); } catch (e) { } };
  P.sfx = (n, o) => { try { if (DN.Audio && DN.Audio.sfx) DN.Audio.sfx(n, o); } catch (e) { } };
  P.el = (tag, cls, txt, up) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined && txt !== null) e.textContent = txt; if (up) up.appendChild(e); return e; };

  /* where everything sits, for each screen size. All numbers are css pixels. */
  P.layout = (W, H, sf, mode, touch, mods) => {
    const c = DN.clamp, up = H >= W * 1.02, big = Math.min(W, H) >= 600, L = { W, H, sf, up, big, touch, mode }, small = mods && mods.small ? .8 : 1;
    const l = sf.l, r = sf.r, t = sf.t, b = sf.b, iw = W - l - r;
    L.em = c(Math.min(W, H * 1.25) * .11, 38, 74);                       // height of the judgement word
    if (mode === 'classic') {
      let bw, by, ks, barH = big ? 28 : up ? 24 : 21;
      if (touch) {
        const cs = big ? c(Math.min(W, H) * .3, 220, 270) : up ? c(Math.min(iw * .53, H * .325), 168, 226) : c(Math.min(H * .53, iw * .25), 150, 200);
        const cd = big ? cs * .64 : up ? c(iw - cs - 40, 104, cs * .7) : c(cs * .74, 108, 142), m = big ? 26 : up ? 10 : 12;
        const cy = big ? (up ? H * .8 : H * .7) : up ? H - b - m - cs / 2 : H - b - (H - b) * .06 - cs / 2;
        const px = m + cs / 2, ox = m + (up && !big ? (iw - cs - m * 2 - cd) * .32 : 6) + cd / 2, R = L.side = P.opt('side'); L.pad = { x: R ? W - r - px : l + px, y: cy, s: cs }; L.ok = { x: R ? l + ox : W - r - ox, y: cy + (up ? cs * .08 : cs * .1), d: cd };
        if (up) { bw = Math.min(iw - 28, 620); by = cy - cs / 2 - (big ? 44 : 15) - barH / 2; ks = big ? 70 : 54; }
        else { const x0 = R ? L.ok.x + cd / 2 : L.pad.x + cs / 2, x1 = R ? L.pad.x - cs / 2 : L.ok.x - cd / 2; bw = Math.min(x1 - x0 - 26, 640); L.cx = (x0 + x1) / 2; by = big ? H * .84 : H - b - 28 - barH / 2; ks = big ? 70 : 52; }
      } else { bw = Math.min(iw * .8, 660); by = H - b - Math.max(46, H * .1); ks = c(H * .082, 46, 74); }
      L.cx = L.cx || l + iw / 2; L.key = ks * small; L.keyW = up && !big ? iw - 16 : bw + (big || !touch ? 40 : 8);
      L.bar = { x: L.cx, y: by, w: bw, h: barH }; L.row = { x: L.cx, y: by - barH / 2 - (big ? 22 : 13) - ks / 2 };
      L.word = { x: L.cx, y: L.row.y - ks / 2 - L.em * .88 }; L.combo = up ? { x: l + (big ? 24 : 14), y: L.word.y - L.em * 1.5, side: 1 } : { x: L.cx - Math.max(bw / 2, L.em * 3.4), y: L.word.y, side: 1 };
      L.ins = { top: t + (up ? 46 : 30), bottom: H - (L.row.y - ks / 2 - 6), left: 0, right: 0 };
    } else if (mode === 'fall') {
      const w = !touch ? c(W * .4, 380, 540) : up ? Math.min(iw - 14, big ? 620 : 460) : Math.min(iw * .6, 640), ts = up ? .74 : .7;
      const line = !touch ? H - b - Math.max(74, H * .13) : up ? H - b - c(H * .18, 96, 190) : H - b - c(H * .2, 60, 150), top = up ? H * .19 : H * .1;
      L.cx = l + iw / 2; L.w = w; L.lw = w / 4; L.line = line; L.top = top; L.ts = ts; L.vy = (top - line * ts) / (1 - ts); L.nh = L.lw * (up && !big ? .42 : .36) * small; L.nw = L.lw * .94 * (small < 1 ? .86 : 1);
      L.wk = .6; L.word = { x: L.cx, y: line - (line - top) * .5 }; L.combo = { x: L.cx, y: L.word.y - L.em * .82 };
      L.ins = { top: t + (up ? 46 : 30), bottom: up ? H * .36 : H * .16, left: 0, right: 0 };
    } else if (mode === 'star') {
      /* five points on a line in the lower part, the dancer stands behind it; sideways as wide as two hands need */
      L.cx = l + iw / 2; L.gap = touch ? up ? Math.min((iw - 18) / 5, 132) : c(iw * .165, 72, 168) : c(Math.min(iw * .125, H * .19), 72, 172); L.r = Math.min(L.gap * (up ? .37 : .31), 46) * small;
      L.line = touch ? up ? H - b - c(H * .2, 104, 230) : H - b - c(H * .24, 66, 210) : H - b - Math.max(112, H * .2); L.top = up ? t + Math.max(big ? 190 : 138, H * .22) : t + (H < 420 ? 58 : Math.max(84, H * .16));
      L.word = { x: L.cx, y: L.line - (L.line - L.top) * .45 }; L.combo = up ? { x: l + (big ? 24 : 14), y: t + (big ? 176 : 128), side: 1 } : { x: W - r - (H < 420 ? 66 : 96), y: t + (H < 420 ? 34 : 52), side: 2 };
      L.ins = { top: t + (up ? 70 : 24), bottom: H - L.line + L.r * .4, left: 0, right: 0 };
    } else {
      /* upright: the lower two thirds, where thumbs reach; sideways: between the list at the left and the pause button */
      const y = up ? Math.max(t + (big ? 156 : 128), H * .325) : t + (big ? 40 : 14), x0 = up ? l + 6 : l + (big ? 226 : 148), x1 = up ? W - r - 6 : W - r - (big ? 84 : 60); let fw = Math.min(x1 - x0, up ? 700 : 1000), fh = Math.min(H - b - y - (up ? 12 : big ? 30 : 10), up ? 1000 : 640); if (!up && fw > fh * 1.9) fw = fh * 1.9;
      L.free = { x: (x0 + x1 - fw) / 2, y: up ? y : y + (H - b - y - (big ? 30 : 10) - fh) / 2, w: fw, h: fh }; P.fit(L);
      L.cx = l + iw / 2; L.word = { x: L.cx, y: H * .5 }; L.combo = { x: l + (big ? 24 : 14), y: up ? L.free.y - (big ? 40 : 22) : H - b - (big ? 60 : 40), side: 1 };
      L.ins = { top: t + (up ? 60 : 30), bottom: up ? H * .24 : 8, left: 0, right: 0 };
    }
    return L;
  };
  /* the bubble field keeps the shape (width : height) that the chart was made for, also after the phone is turned; r = radius of a circle as a part of the shorter side */
  P.fit = (L, a, r) => { const f = L.free; let w = f.w, h = f.h; if (a) { if (w / h > a) w = h * a; else h = w / a; } L.field = { x: f.x + (f.w - w) / 2, y: f.y + (f.h - h) / 2, w, h }; L.r = (r || .1) * Math.min(w, h); return L; };
})();
/* ==== src/app/41-play-art.js ==== */
/* Pictures drawn once and kept: arrow keys, falling notes, circles, words, digits, sparks. Everything on the play canvas is a copy of one of these. */
(function () {
  'use strict';
  const P = DN.Play, INK = P.INK, SK = Math.tan(8 * Math.PI / 180);
  const hex = c => c.length === 4 ? hex('#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]) : [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mix = (a, b, k) => { const p = hex(a), q = hex(b); return 'rgb(' + p.map((v, i) => Math.round(v + (q[i] - v) * k)).join(',') + ')'; };
  const rgba = (c, a) => 'rgba(' + hex(c).join(',') + ',' + a + ')';
  const A = P.Art = { mix, rgba, dpr: 1, font: "'Smiley Sans','PingFang SC','Microsoft YaHei','Noto Sans SC','WenQuanYi Zen Hei',sans-serif", num: "'Exo 2','Smiley Sans',system-ui,sans-serif" };
  /* a picture of w × h css pixels, its middle is the origin while drawing */
  const spr = A.spr = (w, h, f) => { const c = document.createElement('canvas'), d = A.dpr; c.width = Math.max(1, Math.ceil(w * d)); c.height = Math.max(1, Math.ceil(h * d)); const g = c.getContext('2d'); g.scale(d, d); g.translate(w / 2, h / 2); f(g, w, h); return { c, w, h }; };
  A.put = (g, s, x, y, k) => { k = k === undefined ? 1 : k; g.drawImage(s.c, x - s.w * k / 2, y - s.h * k / 2, s.w * k, s.h * k); };
  const poly = (g, p, r) => { /* rounded polygon */ const n = p.length; g.beginPath(); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], z = p[(i + n - 1) % n]; const mx = (z[0] + a[0]) / 2, my = (z[1] + a[1]) / 2; if (!i) g.moveTo(mx, my); const R = Math.min(r, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, Math.hypot(z[0] - a[0], z[1] - a[1]) / 2); g.arcTo(a[0], a[1], b[0], b[1], R); } g.closePath(); };
  A.poly = poly;
  const ROT = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];
  const ARW = [[0, -.47], [.46, .03], [.2, .03], [.2, .43], [-.2, .43], [-.2, .03], [-.46, .03]];
  const arrow = A.arrow = (g, dir, s, fill, line, lw) => { g.save(); g.rotate(ROT[dir]); poly(g, ARW.map(p => [p[0] * s, p[1] * s]), s * .07); g.lineJoin = 'round'; if (line) { g.lineWidth = lw || s * .16; g.strokeStyle = line; g.stroke(); } g.fillStyle = fill; g.fill(); g.restore(); };
  /* the sign on reversed keys: two arrows turning round each other */
  const turn = (g, s, col) => { g.strokeStyle = g.fillStyle = col; g.lineWidth = s * .19; g.lineCap = 'butt'; for (let i = 0; i < 2; i++) { g.save(); g.rotate(i * Math.PI); g.beginPath(); g.arc(0, 0, s * .32, Math.PI * 1.08, Math.PI * 1.82); g.stroke(); g.beginPath(); const x = s * .32 * Math.cos(Math.PI * 1.86), y = s * .32 * Math.sin(Math.PI * 1.86); g.moveTo(x + s * .2, y - s * .06); g.lineTo(x - s * .16, y - s * .1); g.lineTo(x + s * .06, y + s * .24); g.closePath(); g.fill(); g.restore(); } };
  const slab = (w, h) => { const o = h * SK / 2; return [[-w / 2 + o, -h / 2], [w / 2 + o, -h / 2], [w / 2 - o, h / 2], [-w / 2 - o, h / 2]]; };

  /* one arrow key; st: 'on' waiting, 'lit' typed, 'off' of a row that is not open yet */
  const key = (k, dir, st, rev) => spr(k * 1.5, k * 1.5, g => {
    const col = rev ? P.RED : P.LANE[dir], w = k * .9, h = k * .92, r = k * .17, lit = st === 'lit';
    if (lit) { const q = g.createRadialGradient(0, 0, k * .2, 0, 0, k * .75); q.addColorStop(0, rgba(col, .95)); q.addColorStop(.6, rgba(col, .4)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(-k * .75, -k * .75, k * 1.5, k * 1.5); }
    g.save(); g.shadowColor = 'rgba(4,2,18,.65)'; g.shadowBlur = k * .12 * A.dpr; g.shadowOffsetY = k * .05 * A.dpr; poly(g, slab(w, h), r); g.fillStyle = INK; g.fill(); g.restore();
    /* lip, face, gloss */
    g.save(); poly(g, slab(w - 3, h - 3), r); g.clip(); g.fillStyle = lit ? mix(col, '#ffffff', .35) : mix(col, INK, .52); g.fillRect(-k, -k, 2 * k, 2 * k); g.restore();
    g.save(); g.translate(k * .008, -k * .045); poly(g, slab(w - 4, h * .9 - 3), r * .92); g.clip();
    let q = g.createLinearGradient(0, -h / 2, 0, h / 2); if (lit) { q.addColorStop(0, '#ffffff'); q.addColorStop(.55, mix(col, '#ffffff', .82)); q.addColorStop(1, mix(col, '#ffffff', .5)); } else { q.addColorStop(0, mix(col, '#ffffff', .22)); q.addColorStop(.5, mix(col, INK, .06)); q.addColorStop(1, mix(col, INK, .32)); }
    g.fillStyle = q; g.fillRect(-k, -k, 2 * k, 2 * k);
    if (rev && !lit) { g.fillStyle = 'rgba(60,0,16,.3)'; for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(i * k * .24, -k); g.lineTo(i * k * .24 + k * .11, -k); g.lineTo(i * k * .24 - k * .89, k); g.lineTo(i * k * .24 - k, k); g.fill(); } }
    q = g.createLinearGradient(0, -h / 2, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(1, 'rgba(255,255,255,.06)'); g.fillStyle = q; g.beginPath(); g.ellipse(-k * .05, -h * .52, k * .72, h * .46, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.translate(k * .008, -k * .045); poly(g, slab(w - 5, h * .9 - 4), r * .9); g.lineWidth = Math.max(1.2, k * .03); g.strokeStyle = lit ? '#fff' : 'rgba(255,255,255,.6)'; g.stroke(); g.restore();
    g.save(); g.translate(0, -k * .04); if (lit) arrow(g, dir, k * .56, rev ? '#d81e35' : mix(col, INK, .42)); else arrow(g, dir, k * .56, '#fff', 'rgba(12,10,30,.78)', k * .13); g.restore();
    if (rev) { g.save(); g.translate(k * .35, -k * .35); g.beginPath(); g.arc(0, 0, k * .2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = k * .045; g.strokeStyle = INK; g.stroke(); turn(g, k * .37, '#d81e35'); g.restore(); }
  });
  /* falling notes: the plate itself points where its arrow points, so lanes differ by shape as well as colour */
  const PLATE = [[[-.5, 0], [-.4, -.5], [.47, -.5], [.4, 0], [.47, .5], [-.4, .5]], [[-.48, -.5], [.48, -.5], [.48, .12], [0, .56], [-.48, .12]], [[-.48, .5], [.48, .5], [.48, -.12], [0, -.56], [-.48, -.12]], [[.5, 0], [.4, -.5], [-.47, -.5], [-.4, 0], [-.47, .5], [.4, .5]]];
  const plate = (w, h, lane, long) => spr(w * 1.16, h * 1.6 + 6, g => {
    const col = P.LANE[lane], pt = (a, b) => PLATE[lane].map(p => [p[0] * a, p[1] * b]), r = h * .2;
    g.save(); g.shadowColor = rgba(col, .75); g.shadowBlur = h * .3 * A.dpr; poly(g, pt(w, h), r); g.fillStyle = INK; g.fill(); g.restore();
    g.save(); poly(g, pt(w - 3, h - 3), r); g.clip(); g.fillStyle = mix(col, INK, .5); g.fillRect(-w, -h, 2 * w, 2 * h); g.translate(0, -h * .07);
    poly(g, pt(w - 4, h * .9 - 3), r); g.clip(); let q = g.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, mix(col, '#ffffff', .55)); q.addColorStop(.45, col); q.addColorStop(1, mix(col, INK, .22)); g.fillStyle = q; g.fillRect(-w, -h, 2 * w, 2 * h);
    q = g.createLinearGradient(0, -h * .5, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,.05)'); g.fillStyle = q; g.fillRect(-w, -h * .5, 2 * w, h * .42); g.restore();
    g.save(); g.translate(0, -h * .03); poly(g, pt(w - 5, h - 5), r * .9); g.lineWidth = Math.max(1.4, h * .055); g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke(); arrow(g, lane, h * .62, '#fff', 'rgba(12,10,30,.86)', h * .15); g.restore();
  });
  const glow = (r, col, a, mid) => spr(r * 2, r * 2, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, rgba(col, a)); q.addColorStop(mid || .35, rgba(col, a * .45)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); });
  A.glow = glow;
  const star = (s, col, n, inn) => spr(s, s, g => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, r = s * (i & 1 ? inn : .48); p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(g, p, s * .03); g.fillStyle = col; g.fill(); });
  const ring = (r, lw, col) => spr(r * 2 + lw * 2 + 4, r * 2 + lw * 2 + 4, g => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); });

  /* a slanted word or digit with a thick dark edge and two colours */
  const label = A.label = (txt, px, c1, c2, o) => { o = o || {}; const m = A.mg || (A.mg = document.createElement('canvas').getContext('2d')), f = (o.num || DN.lang !== 'zh' ? 900 : 400) + ' ' + px + 'px ' + (o.num ? A.num : A.font); m.font = f; const w = m.measureText(txt).width, e = o.edge === undefined ? px * .15 : o.edge;
    const s = spr(w + e * 2 + px * .42, px * 1.3 + e * 2, g => { g.transform(1, 0, o.num || DN.lang !== 'zh' ? -SK : 0, 1, 0, 0); g.font = f; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const y = px * .36; g.lineJoin = 'round';
      if (o.glow) { g.save(); g.shadowColor = o.glow; g.shadowBlur = px * .3 * A.dpr; g.lineWidth = e; g.strokeStyle = o.glow; g.strokeText(txt, 0, y); g.restore(); }
      if (e) { g.lineWidth = e * 2; g.strokeStyle = INK; g.strokeText(txt, 0, y); g.strokeText(txt, 0, y + px * .05); }
      if (o.rim) { g.lineWidth = e * .8; g.strokeStyle = '#fff'; g.strokeText(txt, 0, y); }
      const q = g.createLinearGradient(0, -px * .42, 0, px * .42); q.addColorStop(0, mix(c1, '#ffffff', .65)); q.addColorStop(.44, o.plain ? c1 : mix(c1, '#ffffff', .35)); q.addColorStop(.46, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fillText(txt, 0, y); });
    s.tw = w; return s; };
  A.digits = (px, c1, c2, o) => { const d = []; for (let i = 0; i < 10; i++) d.push(label(String(i), px, c1, c2, Object.assign({ num: true }, o))); d.adv = Math.max(...d.map(s => s.tw)) * 1.01; d.px = px; return d; };
  /* a number from digit pictures, middle at x; no text is made while playing */
  const buf = new Int8Array(10); A.number = (g, d, n, x, y, k, al) => { let c = 0; n = Math.max(0, n | 0); do { buf[c++] = n % 10; n = n / 10 | 0; } while (n && c < 10); const a = d.adv * k; let x0 = al === 'l' ? x + a / 2 : al === 'r' ? x - a * (c - .5) : x - a * (c - 1) / 2; for (let i = c - 1; i >= 0; i--, x0 += a) A.put(g, d[buf[i]], x0, y, k); return a * c; };

  let sig = '';
  A.build = (L, dpr) => {
    const s = [L.mode, dpr, L.W, L.H, L.touch, DN.lang, A.ready, L.r && L.r.toFixed(1)].join(); if (s === sig) return; sig = s; A.dpr = dpr; const em = L.em, S = A.S = {};
    S.word = {}; for (const j of P.J) { const c = P.JC[j]; S.word[j] = label(DN.T('pl_' + j), em * (DN.lang === 'zh' ? 1 : .86), c[0], c[1], { glow: j === 'perfect' ? 'rgba(255,61,139,.7)' : j === 'great' ? 'rgba(37,224,255,.5)' : null }); }
    S.x = label('×', em * .84, '#ffe14a', '#ff3d8b'); S.pxn = A.digits(em * .92, '#fff3a8', '#ff5a9a');
    S.combo = A.digits(em * .82, '#ffffff', '#7fdcff'); S.comboF = A.digits(em * .82, '#fff3a0', '#ff4f8f', { glow: 'rgba(255,61,139,.5)' });
    S.comboW = label(DN.T('pl_combo'), em * .34, '#ffffff', '#bfe9ff', { edge: em * .06, plain: 1 }); S.early = label(DN.T('pl_early'), Math.max(14, em * .34), '#d6f6ff', '#7ee2ff', { edge: em * .06, plain: 1 }); S.late = label(DN.T('pl_late'), Math.max(14, em * .34), '#ffe0ea', '#ff9cc0', { edge: em * .06, plain: 1 });
    const ce = Math.min(L.W * .34, L.H * .34, 190); S.count = [label(DN.T('pl_go'), ce * (DN.lang === 'zh' ? .52 : .56), '#ffe14a', '#ff3d8b', { glow: 'rgba(255,61,139,.8)' }), label('1', ce, '#fff', '#25e0ff', { num: 1 }), label('2', ce, '#fff', '#25e0ff', { num: 1 }), label('3', ce, '#fff', '#25e0ff', { num: 1 }), label(DN.T('pl_ready'), ce * .42, '#fff', '#b9a6ff')];
    S.fever = label(DN.T('pl_fever'), Math.min(L.W * (DN.lang === 'zh' ? .185 : .155), L.H * .15, 104), '#ffe14a', '#ff3d8b', { glow: 'rgba(255,61,139,.8)' });
    const eb = Math.min(L.W * .135, L.H * .17, 84); S.full = label(DN.T('pl_full'), eb * (DN.lang === 'zh' ? 1.5 : 1), '#ffffff', '#25e0ff', { glow: 'rgba(37,224,255,.8)' }); S.all = label(DN.T('pl_all'), eb * (DN.lang === 'zh' ? 1.35 : 1), '#ffe14a', '#ff3d8b', { glow: 'rgba(255,61,139,.8)' }); S.end = label(DN.T('pl_end'), eb * (DN.lang === 'zh' ? 1.5 : 1), '#ffffff', '#b9a6ff', { glow: 'rgba(138,107,255,.7)' });
    S.glow = {}; for (const j of P.J) S.glow[j] = glow(64, P.JC[j][1], j === 'miss' ? .35 : .85); S.white = glow(48, '#ffffff', 1, .22);
    S.sp = [star(22, '#ffffff', 4, .1), star(20, '#ffe14a', 5, .22), star(18, '#ff8fbd', 4, .14), star(18, '#7fecff', 4, .14), spr(16, 16, g => { poly(g, slab(12, 6), 1); g.fillStyle = '#fff'; g.fill(); })];
    for (let i = 0; i < 4; i++) S.sp.push(spr(18, 18, g => { poly(g, slab(12, 7), 1.5); g.fillStyle = P.LANE[i]; g.fill(); }));
    S.ring = {}; for (const j of P.J) S.ring[j] = ring(60, 7, P.JC[j][j === 'perfect' ? 0 : 1]);
    if (L.mode === 'classic') classic(S, L); else if (L.mode === 'fall') fall(S, L); else if (L.mode === 'star') stars(S, L); else bubble(S, L);
  };
  function classic(S, L) {
    const k = L.key; S.key = { on: [], lit: [], ron: [], rlit: [] }; for (let d = 0; d < 4; d++) { S.key.on.push(key(k, d, 'on')); S.key.lit.push(key(k, d, 'lit')); S.key.ron.push(key(k, d, 'on', 1)); S.key.rlit.push(key(k, d, 'lit', 1)); }
    /* a covered key (mod hidden) and the red flash on a wrong one */
    S.key.blank = spr(k * 1.5, k * 1.5, g => { poly(g, slab(k * .9, k * .92), k * .17); g.fillStyle = 'rgba(12,10,30,.86)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(0, 0, k * .09, 0, 7); g.fill(); });
    S.key.err = spr(k * 1.6, k * 1.6, g => { poly(g, slab(k * .9, k * .92), k * .17); g.save(); g.shadowColor = P.RED; g.shadowBlur = k * .25 * A.dpr; g.fillStyle = 'rgba(255,59,59,.72)'; g.fill(); g.restore(); g.lineWidth = k * .13; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath(); for (const v of [-1, 1]) { g.moveTo(-k * .2 * v, -k * .2); g.lineTo(k * .2 * v, k * .2); } g.stroke(); });
    const b = L.bar, bw = b.w, bh = b.h, o = bh * SK / 2;
    S.bar = spr(bw + 24, bh + 24, g => { g.save(); g.shadowColor = 'rgba(4,2,18,.7)'; g.shadowBlur = 10 * A.dpr; poly(g, slab(bw, bh), bh * .32); g.fillStyle = 'rgba(12,10,30,.86)'; g.fill(); g.restore(); poly(g, slab(bw - 4, bh - 4), bh * .26); const q = g.createLinearGradient(-bw / 2, 0, bw / 2, 0); q.addColorStop(0, 'rgba(37,224,255,.1)'); q.addColorStop(.75, 'rgba(37,224,255,.55)'); q.addColorStop(1, 'rgba(255,61,139,.35)'); g.fillStyle = q; g.fill(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke(); g.save(); poly(g, slab(bw - 6, bh - 6), bh * .22); g.clip(); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(-bw, -bh / 2, 2 * bw, bh * .42); g.restore(); for (let i = 1; i < 4; i++) if (i < 3) { const x = -bw / 2 + bw * i / 4; g.beginPath(); g.moveTo(x + o * .7, -bh * .3); g.lineTo(x - o * .7, bh * .3); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(); } });
    const zone = on => { const z = bw * .13; return spr(z + 40, bh + 44, g => { if (on) { g.save(); g.shadowColor = 'rgba(255,61,139,.95)'; g.shadowBlur = 16 * A.dpr; poly(g, slab(z, bh + 9), bh * .3); g.fillStyle = INK; g.fill(); g.restore(); } poly(g, slab(z, bh + 9), bh * .3); const q = g.createLinearGradient(-z / 2, 0, z / 2, 0); if (on) { q.addColorStop(0, '#ff3d8b'); q.addColorStop(.3, '#ffe14a'); q.addColorStop(.7, '#ffe14a'); q.addColorStop(1, '#ff3d8b'); } else { q.addColorStop(0, 'rgba(138,107,255,.55)'); q.addColorStop(1, 'rgba(138,107,255,.55)'); } g.fillStyle = q; g.fill(); g.lineWidth = 2.2; g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.55)'; g.stroke(); g.beginPath(); g.moveTo(o * 1.1, -bh * .5); g.lineTo(-o * 1.1, bh * .5); g.lineWidth = 3; g.strokeStyle = on ? 'rgba(12,10,30,.75)' : 'rgba(255,255,255,.4)'; g.stroke(); if (on) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-7, -bh / 2 - 17); g.lineTo(9, -bh / 2 - 17); g.lineTo(1, -bh / 2 - 6); g.closePath(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fill(); } }); };
    S.zone = zone(true); S.zoneOff = zone(false);
    const br = bh * .72; S.ball = spr(br * 5, br * 5, g => { let q = g.createRadialGradient(0, 0, br * .4, 0, 0, br * 2.4); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(.4, 'rgba(37,224,255,.35)'); q.addColorStop(1, 'rgba(37,224,255,0)'); g.fillStyle = q; g.fillRect(-br * 2.5, -br * 2.5, br * 5, br * 5); g.beginPath(); g.arc(0, 0, br, 0, 7); g.fillStyle = INK; g.fill(); q = g.createRadialGradient(-br * .3, -br * .35, 0, 0, 0, br); q.addColorStop(0, '#fff'); q.addColorStop(.55, '#eafcff'); q.addColorStop(1, '#8fe9ff'); g.beginPath(); g.arc(0, 0, br * .84, 0, 7); g.fillStyle = q; g.fill(); });
    S.tail = spr(br * 5, br * 1.2, g => { const q = g.createLinearGradient(-br * 2.5, 0, br * 2.5, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(200,248,255,.75)'); g.fillStyle = q; g.beginPath(); g.moveTo(-br * 2.5, 0); g.lineTo(br * 2.5, -br * .55); g.lineTo(br * 2.5, br * .55); g.fill(); });
    S.next = label(DN.T('pl_next'), 14, '#fff', '#cfc6ff', { edge: 2.6, plain: 1 }); S.nextN = A.digits(17, '#fff', '#cfc6ff', { edge: 3, plain: 1 }); S.fin = label(DN.T('pl_fin'), 17, '#ffe14a', '#ff9a3d', { edge: 3.4, plain: 1 });
    if (L.pad) pads(S, L); else S.space = spr(104, 38, g => { poly(g, slab(92, 26), 6); g.fillStyle = 'rgba(12,10,30,.86)'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); g.font = (DN.lang === 'zh' ? '400 17px ' : '900 14px ') + A.font; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(DN.T('pl_space'), 0, 5.5); });
  }
  function pads(S, L) {
    const s = L.pad.s, u = s / 2, gap = s * .022;
    /* a wheel of four petals; a thumb anywhere in a quarter of the square around it counts for its direction */
    const C0 = -Math.PI / 2, wedge = (d, on) => spr(s + 24, s + 24, g => { const c = P.LANE[d], R = u - 2, r0 = u * .27, a = Math.PI / 4 - .035, b = Math.PI / 4 - .13; g.save(); g.rotate(ROT[d]); const shape = k => { g.beginPath(); g.arc(0, 0, R - k, C0 - a + k / R, C0 + a - k / R); g.arc(0, 0, r0 + k, C0 + b - k / r0 * .7, C0 - b + k / r0 * .7, true); g.closePath(); }; g.lineJoin = 'round';
      g.save(); shape(0); g.shadowColor = on ? rgba(c, .95) : 'rgba(4,2,18,.6)'; g.shadowBlur = (on ? 15 : 8) * A.dpr; g.fillStyle = g.strokeStyle = INK; g.lineWidth = 7; g.fill(); g.stroke(); g.restore();
      let q = g.createRadialGradient(0, 0, r0, 0, 0, R); if (on) { q.addColorStop(0, c); q.addColorStop(1, mix(c, '#ffffff', .72)); } else { q.addColorStop(0, 'rgba(44,32,104,.94)'); q.addColorStop(.62, mix('#33277c', c, .16)); q.addColorStop(1, mix('#33277c', c, .5)); } shape(2); g.fillStyle = q; g.fill(); g.lineWidth = 2.4; g.strokeStyle = on ? '#fff' : c; g.stroke();
      g.save(); shape(4); g.clip(); g.beginPath(); g.arc(0, 0, R - 9, C0 - a * .82, C0 + a * .82); g.lineWidth = s * .028; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,' + (on ? .9 : .34) + ')'; g.stroke(); g.restore(); g.restore();
      const m = u * .63, dx = [-m, 0, 0, m][d], dy = [0, m, -m, 0][d]; g.translate(dx, dy); arrow(g, d, s * .2, on ? INK : c, on ? null : INK, s * .05); });
    S.pad = [0, 1, 2, 3].map(d => wedge(d, 0)); S.padOn = [0, 1, 2, 3].map(d => wedge(d, 1));
    const d = L.ok.d, r = d / 2; const ok = st => spr(d + 36, d + 36, g => { const c = st ? '#ff3d8b' : '#5a4a9c'; g.save(); g.shadowColor = st ? 'rgba(255,61,139,.9)' : 'rgba(4,2,18,.6)'; g.shadowBlur = (st ? 16 : 8) * A.dpr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = INK; g.fill(); g.restore(); let q = g.createLinearGradient(0, -r, 0, r); if (st === 2) { q.addColorStop(0, '#fff'); q.addColorStop(1, '#ffb0cf'); } else { q.addColorStop(0, mix(c, '#ffffff', .3)); q.addColorStop(.5, c); q.addColorStop(1, mix(c, INK, .35)); } g.beginPath(); g.arc(0, 0, r - 3, 0, 7); g.fillStyle = q; g.fill(); g.save(); g.clip(); q = g.createLinearGradient(0, -r, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,.04)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, -r * .62, r * .92, r * .6, 0, 0, 7); g.fill(); g.restore(); g.beginPath(); g.arc(0, 0, r - 4, 0, 7); g.lineWidth = 2.4; g.strokeStyle = st ? '#fff' : 'rgba(255,255,255,.5)'; g.stroke(); });
    S.ok = [ok(0), ok(1), ok(2)]; S.okW = label(DN.T('pl_ok'), d * (DN.lang === 'zh' ? .3 : .36), '#fff', '#ffe3ef', { edge: d * .035 }); S.okR = ring(r, 4, '#ffffff');
  }
  function fall(S, L) {
    S.note = [0, 1, 2, 3].map(i => plate(L.nw, L.nh, i)); S.tailEnd = [0, 1, 2, 3].map(i => spr(L.nw * .8, L.nh * .4, (g, w, h) => { poly(g, slab(w - 6, h - 4), 3); g.fillStyle = mix(P.LANE[i], '#ffffff', .55); g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.stroke(); }));
    /* the lanes, drawn once at the full size of the screen part they cover */
    const { cx, w, line, top, vy, H } = L, yb = H, sc = y => (y - vy) / (line - vy), x = (i, y) => cx + (i - 2) * L.lw * sc(y); S.laneY = top;
    S.lanes = spr(L.W, yb - top, (g, W, h) => { g.translate(-W / 2, -h / 2 - top); const quad = (a, b, y0, y1) => { g.beginPath(); g.moveTo(x(a, y0), y0); g.lineTo(x(b, y0), y0); g.lineTo(x(b, y1), y1); g.lineTo(x(a, y1), y1); g.closePath(); };
      let q = g.createLinearGradient(0, top, 0, line); q.addColorStop(0, 'rgba(12,10,30,0)'); q.addColorStop(.3, 'rgba(12,10,30,.42)'); q.addColorStop(1, 'rgba(12,10,30,.74)'); g.fillStyle = q; quad(0, 4, top, yb); g.fill();
      for (let i = 0; i < 4; i++) { q = g.createLinearGradient(0, top, 0, line); q.addColorStop(0, rgba(P.LANE[i], 0)); q.addColorStop(1, rgba(P.LANE[i], .2)); g.fillStyle = q; quad(i, i + 1, top, yb); g.fill(); }
      for (let i = 0; i < 5; i++) { q = g.createLinearGradient(0, top, 0, line); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, i % 4 ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.85)'); g.strokeStyle = q; g.lineWidth = i % 4 ? 1.4 : 3; g.beginPath(); g.moveTo(x(i, top), top); g.lineTo(x(i, yb), yb); g.stroke(); }
      /* below the line: where fingers go */
      const nh = L.nh; q = g.createLinearGradient(0, line, 0, yb); q.addColorStop(0, 'rgba(26,20,64,.55)'); q.addColorStop(1, 'rgba(12,10,30,.9)'); g.fillStyle = q; quad(0, 4, line + nh * .5, yb); g.fill();
      if (yb - line > nh * 1.1) for (let i = 0; i < 4; i++) { const yy = Math.min(line + (yb - line) * .5 + nh * .1, line + 96), s = Math.min(L.lw * .4, (yb - line) * .36); g.save(); g.translate((x(i, yy) + x(i + 1, yy)) / 2, yy); g.globalAlpha = .8; arrow(g, i, s, rgba(P.LANE[i], .9), 'rgba(12,10,30,.7)', s * .16); if (!L.touch) { g.globalAlpha = 1; g.font = '700 ' + Math.max(14, s * .42) + 'px ' + A.num; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('DFJK'[i], 0, s * .5 + Math.max(15, s * .5)); } g.restore(); } });
    S.line = spr(w + 60, L.nh * 1.25 + 40, (g, W, h) => { const lh = L.nh * .98; for (let i = 0; i < 4; i++) { g.save(); g.translate((i - 1.5) * L.lw, 0); poly(g, PLATE[i].map(p => [p[0] * (L.nw - 2), p[1] * lh]), lh * .2); g.fillStyle = 'rgba(12,10,30,.5)'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = 'rgba(255,255,255,.92)'; g.shadowColor = P.LANE[i]; g.shadowBlur = 10 * A.dpr; g.stroke(); g.restore(); } });
    S.beam = [0, 1, 2, 3].map(i => spr(L.w, line - top, (g, W, h) => { g.translate(-cx, -h / 2 - top); const q = g.createLinearGradient(0, top + h * .25, 0, line); q.addColorStop(0, rgba(P.LANE[i], 0)); q.addColorStop(1, rgba(P.LANE[i], .62)); g.fillStyle = q; g.beginPath(); g.moveTo(x(i, top), top); g.lineTo(x(i + 1, top), top); g.lineTo(x(i + 1, line), line); g.lineTo(x(i, line), line); g.fill(); }));
    S.padHit = [0, 1, 2, 3].map(i => spr(L.lw * 1.5, Math.max(20, yb - line), (g, W, h) => { g.translate(-cx - (i - 1.5) * L.lw, -h / 2 - line); const q = g.createLinearGradient(0, line, 0, yb); q.addColorStop(0, rgba(P.LANE[i], .75)); q.addColorStop(1, rgba(P.LANE[i], .15)); g.fillStyle = q; g.beginPath(); g.moveTo(x(i, line), line); g.lineTo(x(i + 1, line), line); g.lineTo(x(i + 1, yb), yb); g.lineTo(x(i, yb), yb); g.fill(); }));
    S.lglow = [0, 1, 2, 3].map(i => glow(L.lw * .8, P.LANE[i], .95));
  }
  const BC = A.BC = ['#ff3d8b', '#25c4ff', '#ffb52a', '#3fd873'];
  function bubble(S, L) {
    const r = L.r; S.bub = BC.map(c => spr(r * 2.7, r * 2.7, g => { g.save(); g.shadowColor = rgba(c, .9); g.shadowBlur = r * .3 * A.dpr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = INK; g.fill(); g.restore(); let q = g.createRadialGradient(-r * .25, -r * .4, r * .1, 0, 0, r); q.addColorStop(0, mix(c, '#ffffff', .5)); q.addColorStop(.55, c); q.addColorStop(1, mix(c, INK, .4)); g.beginPath(); g.arc(0, 0, r - 1, 0, 7); g.fillStyle = q; g.fill(); g.beginPath(); g.arc(0, 0, r * .9, 0, 7); g.lineWidth = r * .14; g.strokeStyle = '#fff'; g.stroke(); g.save(); g.beginPath(); g.arc(0, 0, r * .8, 0, 7); g.clip(); q = g.createLinearGradient(0, -r * .8, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, -r * .6, r * .7, r * .46, 0, 0, 7); g.fill(); g.restore(); }));
    /* a circle that waits: dark, its colour grows from the middle and fills it when it is time */
    S.wait = BC.map(c => spr(r * 2.5, r * 2.5, g => { g.save(); g.shadowColor = 'rgba(4,2,18,.8)'; g.shadowBlur = r * .22 * A.dpr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = mix(c, INK, .74); g.fill(); g.restore(); g.beginPath(); g.arc(0, 0, r * .92, 0, 7); g.lineWidth = r * .15; g.strokeStyle = '#fff'; g.stroke(); }));
    S.fill = BC.map(c => spr(r * 2, r * 2, g => { const q = g.createRadialGradient(-r * .2, -r * .3, r * .1, 0, 0, r * .86); q.addColorStop(0, mix(c, '#ffffff', .45)); q.addColorStop(.6, c); q.addColorStop(1, mix(c, INK, .2)); g.beginPath(); g.arc(0, 0, r * .86, 0, 7); g.fillStyle = q; g.fill(); }));
    S.halo = BC.map(c => spr(r * 4.4, r * 4.4, g => { const q = g.createRadialGradient(0, 0, r * .9, 0, 0, r * 2.2); q.addColorStop(0, rgba(c, .85)); q.addColorStop(.35, rgba(c, .36)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r * 2.2, 0, 7); g.closePath(); g.moveTo(r * .9, 0); g.arc(0, 0, r * .9, 0, 7); g.fill('evenodd'); }));
    S.now = spr(r * 3.2, r * 3.2, g => { g.save(); g.shadowColor = '#ffe14a'; g.shadowBlur = r * .4 * A.dpr; g.beginPath(); g.arc(0, 0, r * 1.12, 0, 7); g.lineWidth = r * .2; g.strokeStyle = '#ffe14a'; g.stroke(); g.restore(); });
    /* the end of a slide: a target; the arrow that runs before the ball, to be seen beside a finger */
    S.goal = BC.map(c => spr(r * 2, r * 2, g => { g.beginPath(); g.arc(0, 0, r * .66, 0, 7); g.fillStyle = INK; g.fill(); g.lineWidth = r * .14; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(0, 0, r * .34, 0, 7); g.fillStyle = '#ffe14a'; g.fill(); }));
    const chev = (s, col, edge) => spr(s * 1.6, s * 1.6, g => { g.lineCap = g.lineJoin = 'round'; const p = () => { g.beginPath(); g.moveTo(-s * .24, -s * .42); g.lineTo(s * .24, 0); g.lineTo(-s * .24, s * .42); g.stroke(); }; if (edge) { g.lineWidth = s * .46; g.strokeStyle = INK; p(); } g.lineWidth = s * .24; g.strokeStyle = col; p(); });
    S.chev = chev(r * .62, '#ffffff'); S.lead = chev(r * .4, '#ffffff', 1); S.aim = chev(r * .86, '#ffe14a', 1);
    S.apr = BC.map(c => ring(r * 2, r * .2, mix(c, '#ffffff', .62))); S.num = A.digits(r * 1.02, '#fff', '#fff', { edge: r * .1, plain: 1 });
    S.balls = BC.map(c => spr(r * 2.9, r * 2.9, g => { let q = g.createRadialGradient(0, 0, r * .3, 0, 0, r * 1.45); q.addColorStop(0, rgba(c, .8)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-r * 1.45, -r * 1.45, r * 2.9, r * 2.9); q = g.createRadialGradient(-r * .2, -r * .25, 0, 0, 0, r * .62); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#fffbe0'); q.addColorStop(1, mix(c, '#ffffff', .5)); g.beginPath(); g.arc(0, 0, r * .62, 0, 7); g.fillStyle = q; g.fill(); g.lineWidth = r * .1; g.strokeStyle = INK; g.stroke(); for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * 2.094); g.beginPath(); g.moveTo(r * .16, -r * .16); g.lineTo(r * .42, 0); g.lineTo(r * .16, r * .16); g.closePath(); g.fillStyle = c; g.fill(); g.restore(); } }));
    S.follow = ring(r * 1.5, r * .13, '#ffffff'); S.wordS = {}; const e = Math.max(17, r * .52); for (const j of P.J) S.wordS[j] = label(DN.T('pl_' + j), e * (DN.lang === 'zh' ? 1.1 : .9), P.JC[j][0], P.JC[j][1], { edge: e * .16, plain: 1 });
  }
  /* star: four looks of the line (0 blue, 1 green, 2 orange, 3 pink while the crowd is wild) */
  const TH = A.TH = ['#2f8bff', '#22cf7a', '#ff9322', '#ff3d8b'], TL = A.TL = ['#9fe8ff', '#c4ffd8', '#ffe27a', '#ffd0f0'];
  function stars(S, L) {
    const r = L.r, G = L.gap, disc = (g, R, c1, c2, c3) => { const q = g.createRadialGradient(-R * .28, -R * .4, R * .08, 0, 0, R); q.addColorStop(0, c1); q.addColorStop(.55, c2); q.addColorStop(1, c3); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = q; g.fill(); }, circ = (g, R, w, col) => { g.beginPath(); g.arc(0, 0, R, 0, 7); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    const dia = (s, c, o) => spr(s, s, g => { g.beginPath(); g.moveTo(0, -s * .46); g.lineTo(s * .34, 0); g.lineTo(0, s * .46); g.lineTo(-s * .34, 0); g.closePath(); if (o) { g.lineWidth = s * .1; g.strokeStyle = c; g.stroke(); } else { g.fillStyle = c; g.fill(); } });
    for (let i = 0; i < 4; i++) S.sp.push(dia(19, TL[i]), dia(24, TH[i], 1)); S.sp.push(dia(16, '#ffffff'), dia(26, '#ffffff', 1));
    /* the line: a dark band to read it on a bright stage, a bright bar with a dark edge */
    S.rail = TH.map((c, i) => spr(L.W, r * 7, (g, W, h) => { let q = g.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, 'rgba(8,6,26,0)'); q.addColorStop(.42, 'rgba(8,6,26,.5)'); q.addColorStop(.62, 'rgba(8,6,26,.5)'); q.addColorStop(1, 'rgba(8,6,26,0)'); g.fillStyle = q; g.fillRect(-W / 2, -h / 2, W, h);
      const x = Math.min(W / 2 + 4, G * 2.75), bar = (w, col) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(-x, 0); g.lineTo(x, 0); g.stroke(); }, fade = (a, b) => { const k = g.createLinearGradient(-x, 0, x, 0); k.addColorStop(0, a); k.addColorStop(.12, b); k.addColorStop(.88, b); k.addColorStop(1, a); return k; }; g.lineCap = 'butt'; g.save(); g.shadowColor = c; g.shadowBlur = r * .5 * A.dpr; bar(r * .34, fade(rgba(c, 0), rgba(c, .9))); g.restore(); bar(r * .2, fade('rgba(255,255,255,0)', TL[i])); bar(r * .07, fade('rgba(255,255,255,0)', '#ffffff'));
      if (!L.touch) for (let k = 0; k < 5; k++) { const y = r * 1.95, w = k === 2 ? r * 1.9 : r * .92; g.save(); g.translate((k - 2) * G, y); poly(g, slab(w, r * .86), r * .16); g.fillStyle = 'rgba(12,10,30,.86)'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke(); g.font = k === 2 && DN.lang === 'zh' ? '400 ' + r * .5 + 'px ' + A.font : '900 ' + r * (k === 2 ? .4 : .54) + 'px ' + A.num; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(k === 2 ? DN.T('pl_space') : 'DF JK'[k], 0, r * (k === 2 ? .17 : .2)); g.restore(); } }));
    const point = (i, on) => spr(r * 3.4, r * 3.4, g => { const c = TH[i]; g.save(); g.shadowColor = on ? '#ffffff' : c; g.shadowBlur = r * (on ? .7 : .45) * A.dpr; g.beginPath(); g.arc(0, 0, r * 1.06, 0, 7); g.fillStyle = INK; g.fill(); g.restore(); disc(g, r * .98, TL[i], mix(TL[i], c, .5), c); disc(g, r * .76, on ? '#ffffff' : mix(c, INK, .3), on ? TL[i] : mix(c, INK, .52), on ? c : mix(c, INK, .72)); circ(g, r * .76, r * .05, 'rgba(12,10,30,.55)'); circ(g, r * 1.0, r * .06, '#ffffff'); circ(g, r * .4, r * .07, on ? '#ffffff' : rgba(TL[i], .75)); });
    S.pt = TH.map((c, i) => point(i, 0)); S.ptOn = TH.map((c, i) => point(i, 1));
    /* notes: a bright ball; a ribbon starts with a white one; a swipe has an arrow */
    const orb = (c, l, k) => spr(r * 3, r * 3, g => { let q = g.createRadialGradient(0, 0, r * .5, 0, 0, r * 1.5); q.addColorStop(0, rgba(c, .75)); q.addColorStop(.5, rgba(c, .3)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3); g.beginPath(); g.arc(0, 0, r * .98, 0, 7); g.fillStyle = INK; g.fill(); if (k === 'hold') { disc(g, r * .92, '#ffffff', '#f2f8ff', l); circ(g, r * .56, r * .13, c); disc(g, r * .26, '#ffffff', l, c); } else { disc(g, r * .92, '#ffffff', '#ffffff', l); disc(g, r * .74, l, mix(l, c, .55), c); g.save(); g.beginPath(); g.arc(0, 0, r * .74, 0, 7); g.clip(); q = g.createLinearGradient(0, -r * .74, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,.05)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, -r * .5, r * .58, r * .36, 0, 0, 7); g.fill(); g.restore();
      if (k === undefined) { const p = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, R = r * (i & 1 ? .16 : .46); p.push([Math.cos(a) * R, Math.sin(a) * R]); } poly(g, p, r * .03); g.fillStyle = '#ffffff'; g.fill(); } else arrow(g, k ? 3 : 0, r * .98, '#ffffff', INK, r * .2); } });
    S.orb = TH.map((c, i) => orb(c, TL[i])); S.orbH = TH.map((c, i) => orb(c, TL[i], 'hold')); S.orbS = [0, 1].map(k => orb('#8a4bff', '#e2d3ff', k));
    /* the way of a swipe: a pointed band from the note to the next point */
    S.swipe = [-1, 1].map(d => spr(G + r * 2.2, r * 2, (g, w) => { g.scale(d, 1); const x0 = -G / 2, x1 = G / 2 + r * .75, h = r * .5, sh = () => { g.beginPath(); g.moveTo(x0, -h); g.lineTo(x1 - r * .95, -h); g.lineTo(x1 - r * .95, -h * 1.75); g.lineTo(x1, 0); g.lineTo(x1 - r * .95, h * 1.75); g.lineTo(x1 - r * .95, h); g.lineTo(x0, h); g.closePath(); }; g.lineJoin = 'round'; sh(); g.lineWidth = r * .24; g.strokeStyle = INK; g.stroke(); const q = g.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, '#8a4bff'); q.addColorStop(1, '#dcc9ff'); g.fillStyle = q; g.fill(); g.lineWidth = r * .08; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = r * .14; g.strokeStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 3; i++) { const x = G * (-.02 + i * .16); if (x + r * .2 > x1 - r) break; g.beginPath(); g.moveTo(x, -h * .55); g.lineTo(x + r * .22, 0); g.lineTo(x, h * .55); g.stroke(); } }));
    S.bend = [-1, 1].map(d => spr(r * 1.5, r * 1.1, g => { g.scale(d, 1); g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[.34, INK], [.17, '#ffffff']]) { g.lineWidth = r * w; g.strokeStyle = c; for (const x of [-.26, .16]) { g.beginPath(); g.moveTo(r * (x - .1), -r * .28); g.lineTo(r * (x + .17), 0); g.lineTo(r * (x - .1), r * .28); g.stroke(); } } }));
    S.tail = TH.concat('#7d74a8').map((c, i) => spr(r * 2.4, r * 2.4, g => { g.beginPath(); g.arc(0, 0, r * .8, 0, 7); g.fillStyle = INK; g.fill(); disc(g, r * .7, '#ffffff', '#eef6ff', TL[i] || '#b9b2d6'); circ(g, r * .36, r * .12, c); }));
    S.halo = TH.map(c => glow(r * 2.3, c, 1, .45)); S.apr = ring(r * 1.02, Math.max(2.4, r * .12), '#ffffff');
    S.beam = TH.map((c, i) => spr(r * 3.2, (L.line - L.top) * 1.05, (g, w, h) => { const q = g.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, rgba(c, 0)); q.addColorStop(.6, rgba(TL[i], .3)); q.addColorStop(1, rgba(TL[i], .95)); g.fillStyle = q; for (const k of [.5, .3, .13]) { g.globalAlpha = k === .5 ? .35 : .6; g.beginPath(); g.moveTo(-w * k * .55, -h / 2); g.lineTo(w * k * .55, -h / 2); g.lineTo(w * k, h / 2); g.lineTo(-w * k, h / 2); g.fill(); } }));
    S.combo = A.digits(L.em * .82, '#ffffff', '#bfe9ff'); S.wordS = {}; const e = Math.max(15, Math.min(r * .62, 27)); for (const j of P.J) S.wordS[j] = label(DN.T('pl_' + j), e * (DN.lang === 'zh' ? 1.16 : .92), P.JC[j][0], P.JC[j][1], { edge: e * .16, plain: 1 });
  }
  /* fonts: canvas text only takes a font that is already there */
  A.fonts = async () => { const cs = getComputedStyle(document.documentElement), f = cs.getPropertyValue('--font-show').trim() || cs.getPropertyValue('--fd').trim(), n = cs.getPropertyValue('--font-num').trim() || cs.getPropertyValue('--fn').trim(); if (f) A.font = f; if (n) A.num = n; if (document.fonts && document.fonts.load) { const t = Object.values(DN.WORDS[DN.lang]).filter(s => typeof s === 'string').join('').slice(0, 1) + P.J.map(j => DN.T('pl_' + j)).join('') + DN.T('pl_combo') + DN.T('pl_fever') + DN.T('pl_go') + DN.T('pl_ready') + DN.T('pl_full') + DN.T('pl_all') + DN.T('pl_end') + DN.T('pl_ok'); await Promise.race([Promise.all([document.fonts.load('900 40px ' + A.font, t), document.fonts.load('900 40px ' + A.num, '0123456789×')]).catch(() => { }), new Promise(r => setTimeout(r, 2500))]); } A.ready = 1; };
})();
/* ==== src/app/42-play-fx.js ==== */
/* Everything that pops: judgement words, combo, sparks, rings, countdown and the big words. Works from fixed lists, so nothing is made while a song runs. */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp, N = 260, M = 26;
  P.Fx = class {
    constructor() {
      const f = n => new Float32Array(n); this.x = f(N); this.y = f(N); this.vx = f(N); this.vy = f(N); this.a = f(N); this.va = f(N); this.t = f(N).fill(9); this.l = f(N).fill(1); this.s = f(N); this.g = f(N); this.k = new Uint8Array(N); this.n = 0;
      this.rx = f(M); this.ry = f(M); this.rt = f(M).fill(9); this.rl = f(M).fill(1); this.r0 = f(M); this.r1 = f(M); this.rj = new Array(M).fill('perfect'); this.rn = 0;
      this.hx = f(M); this.hy = f(M); this.ht = f(M).fill(9); this.hr = f(M); this.hj = new Array(M).fill('perfect'); this.hn = 0;
      this.w = { j: null, t: 9, px: 0, d: 0 }; this.ws = []; for (let i = 0; i < 10; i++) this.ws.push({ j: 'perfect', t: 9, x: 0, y: 0 }); this.wi = 0; this.combo = 0; this.ct = 9; this.ms = 9; this.msN = 0; this.big = null; this.bt = 9; this.bl = 1; this.count = -1; this.cb = 0; this.seed = 1; }
    rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
    /* n sparks flying out from (x, y) */
    burst(x, y, n, sp, kinds, size, up) { for (let i = 0; i < n; i++) { const j = this.n = (this.n + 1) % N, a = this.rnd() * 6.283, v = sp * (.35 + .65 * this.rnd()); this.x[j] = x; this.y[j] = y; this.vx[j] = Math.cos(a) * v; this.vy[j] = Math.sin(a) * v * .8 - (up || 0); this.a[j] = a; this.va[j] = (this.rnd() - .5) * 14; this.t[j] = 0; this.l[j] = .35 + .4 * this.rnd(); this.s[j] = size * (.5 + .8 * this.rnd()); this.g[j] = up ? 900 : 260; this.k[j] = kinds[(this.rnd() * kinds.length) | 0]; } }
    ring(x, y, j, r0, r1, l) { const i = this.rn = (this.rn + 1) % M; this.rx[i] = x; this.ry[i] = y; this.rt[i] = 0; this.rl[i] = l || .34; this.r0[i] = r0; this.r1[i] = r1; this.rj[i] = j; }
    glow(x, y, j, r) { const i = this.hn = (this.hn + 1) % M; this.hx[i] = x; this.hy[i] = y; this.ht[i] = 0; this.hr[i] = r; this.hj[i] = j; }
    hit(x, y, j, r) { if (j === 'miss') { this.glow(x, y, j, r); return; } this.glow(x, y, j, r * 1.5); this.ring(x, y, j, r * .55, r * (j === 'perfect' ? 1.9 : 1.45)); if (j === 'perfect') { this.ring(x, y, 'great', r * .3, r * 1.4, .42); this.burst(x, y, 12, r * 6, K.p, 1); } else if (j === 'great') this.burst(x, y, 7, r * 4.6, K.g, .85); else if (j === 'good') this.burst(x, y, 3, r * 3.4, K.w, .7); }
    word(j, px, d) { const w = this.w; w.j = j; w.px = px; w.d = d; w.t = 0; }
    small(j, x, y, d) { const w = this.ws[this.wi = (this.wi + 1) % 10]; w.j = j; w.x = x; w.y = y; w.t = 0; w.d = d || 0; }
    setCombo(n) { if (n > this.combo) this.ct = 0; const was = this.combo; this.combo = n; for (const m of MILE) if (was < m && n >= m) { this.ms = 0; this.msN = m; return m; } if (n > 200 && n % 100 === 0 && was < n) { this.ms = 0; this.msN = n; return n; } return 0; }
    show(name, l) { this.big = name; this.bt = 0; this.bl = l || 1.6; }
    step(dt) { const t = this.t; for (let i = 0; i < N; i++) if (t[i] < this.l[i]) { t[i] += dt; this.vy[i] += this.g[i] * dt; const q = 1 - 2.2 * dt; this.vx[i] *= q; this.vy[i] *= q; this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.a[i] += this.va[i] * dt; } for (let i = 0; i < M; i++) { this.rt[i] += dt; this.ht[i] += dt; } this.w.t += dt; for (const w of this.ws) w.t += dt; this.ct += dt; this.ms += dt; this.bt += dt; }
    under(g) { const S = A.S; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < M; i++) if (this.ht[i] < .26) { const k = this.ht[i] / .26; g.globalAlpha = (1 - k) * (1 - k); A.put(g, S.glow[this.hj[i]], this.hx[i], this.hy[i], this.hr[i] / 40 * (1 + k * .3)); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    /* where notes come through the middle, words lie under them */
    below(g, L, fever) { if (L.mode === 'classic') return; if (this.big === 'fever') this.banner(g, L, .66); this.words(g, L, fever); }
    banner(g, L, z) { const S = A.S;
      if (this.big && this.bt < this.bl) { const s = S[this.big], t = this.bt, r = this.bl - t, k = t < .14 ? 2.1 - 1.2 * (t / .14) : t < .24 ? .9 + (t - .14) : 1 + t * .02, u = k * z, x = L.W / 2 + (r < .2 ? (1 - r / .2) * L.W * .25 : 0), y = L.mode === 'classic' && this.big === 'fever' ? Math.min(L.H * .3, L.word.y - L.em * .62 - s.h * .34) : L.H * (z < 1 ? L.mode === 'star' && L.up ? .4 : .24 : L.up ? .3 : .32); g.globalAlpha = C(Math.min(t / .08, r / .2), 0, 1); const h = s.h * .62 * z, q = Math.min(1, t / .16); g.fillStyle = 'rgba(12,10,30,.55)'; g.beginPath(); const hw = L.W * .5 * q, o = h * .14; g.moveTo(L.W / 2 - hw + o, y - h / 2); g.lineTo(L.W / 2 + hw + o, y - h / 2); g.lineTo(L.W / 2 + hw - o, y + h / 2); g.lineTo(L.W / 2 - hw - o, y + h / 2); g.fill(); A.put(g, s, x, y, u); g.globalAlpha = 1; }
    }
    words(g, L, fever) { const S = A.S;
      /* combo: bottom layer of the words */
      if (this.combo >= 3 && L.combo && !(L.mode === 'classic' && this.big && this.bt < this.bl)) { const k = Math.sqrt(L.wk || 1) * (this.ct < .16 ? 1 + .32 * (1 - this.ct / .16) : 1), m = this.ms < .5 ? 1 + .35 * Math.sin(this.ms / .5 * Math.PI) : 1, d = fever ? S.comboF : S.combo, x = L.combo.x, y = L.combo.y; g.globalAlpha = L.mode === 'classic' ? C(1.7 - this.ct, .0, 1) : L.mode === 'fall' ? .92 : L.mode === 'star' ? 1 : .62; if (g.globalAlpha > .01) { const w = d.adv * k * m * (this.combo > 99 ? 3 : this.combo > 9 ? 2 : 1); if (L.combo.side === 2) { A.number(g, d, this.combo, x, y, k * m * 1.1, 'r'); A.put(g, S.comboW, x - S.comboW.w * .5, y + d.px * .8, 1.05); } else if (L.combo.side) { const q = A.number(g, d, this.combo, x, y, k * m, 'l'); A.put(g, S.comboW, x + S.comboW.w * .5, y + d.px * .72, 1); } else { A.number(g, d, this.combo, x - S.comboW.w * .36, y, k * m); A.put(g, S.comboW, x - S.comboW.w * .36 + w / 2 + S.comboW.w * .5, y + d.px * .2, 1); } } g.globalAlpha = 1; }
      const w = this.w, W = .72, z = L.wk || 1; if (w.j && w.t < W) { const s = S.word[w.j], k = z * (w.t < .07 ? 1.55 - .65 * w.t / .07 : w.t < .14 ? .9 + .1 * (w.t - .07) / .07 : 1), o = w.t > W - .2 ? (W - w.t) / .2 : 1, up = w.t > W - .2 ? (1 - o) * -10 : 0, sh = w.j === 'miss' || w.j === 'bad' ? Math.sin(w.t * 60) * Math.max(0, .18 - w.t) * 40 : 0; g.globalAlpha = o; let x = L.word.x + sh; const y = L.word.y + up + (w.j === 'miss' ? w.t * 14 : 0);
        if (w.j === 'perfect' && w.px > 1) { const dw = S.pxn.adv * (w.px > 9 ? 2 : 1), x0 = x - (dw + S.x.tw) * k / 2; A.put(g, s, x0, y, k); const xx = x0 + (s.tw / 2 + S.x.tw * .62) * k; A.put(g, S.x, xx, y + L.em * .04, k); A.number(g, S.pxn, w.px, xx + S.x.tw * .55 * k, y, k * (w.t < .2 ? 1.25 - w.t : 1), 'l'); } else A.put(g, s, x, y, k);
        if (w.d && w.t > .03 && w.j !== 'miss') { const e = w.d < 0 ? S.early : S.late; A.put(g, e, x + (w.d < 0 ? -1 : 1) * (s.tw * .5 * z + e.w * .5), y - L.em * .5 * z, 1); } g.globalAlpha = 1; }
    }
    over(g, L, dpr, fever) {
      const S = A.S; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < M; i++) if (this.rt[i] < this.rl[i]) { const k = this.rt[i] / this.rl[i], e = 1 - (1 - k) * (1 - k); g.globalAlpha = 1 - k; A.put(g, S.ring[this.rj[i]], this.rx[i], this.ry[i], (this.r0[i] + (this.r1[i] - this.r0[i]) * e) / 60); } g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < N; i++) if (this.t[i] < this.l[i]) { const k = this.t[i] / this.l[i], c = Math.cos(this.a[i]) * dpr, s = Math.sin(this.a[i]) * dpr; g.setTransform(c, s, -s, c, this.x[i] * dpr, this.y[i] * dpr); g.globalAlpha = k > .6 ? (1 - k) * 2.5 : 1; A.put(g, S.sp[this.k[i]], 0, 0, this.s[i] * (1 - k * .5)); } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1;
      if (L.mode === 'classic') this.words(g, L, fever);
      for (const q of this.ws) if (q.t < .5) { const k = q.t < .1 ? 1.4 - 4 * q.t : 1; g.globalAlpha = q.t > .32 ? (.5 - q.t) / .18 : 1; A.put(g, S.wordS[q.j], q.x, q.y - q.t * 26, k); if (q.d) { const e = q.d < 0 ? S.early : S.late; A.put(g, e, q.x + (q.d < 0 ? -1 : 1) * (S.wordS[q.j].tw * .5 + e.w * .42), q.y - q.t * 26, .9); } } g.globalAlpha = 1;
      if (this.big && (L.mode === 'classic' || this.big !== 'fever')) this.banner(g, L, 1);
      if (this.count >= 0) { const s = S.count[this.count], q = this.cb, k = q < .16 ? 1.9 - .95 * (q / .16) : .95 + .05 * q, o = q > .72 ? (1 - q) / .28 : 1; g.globalAlpha = C(o, 0, 1); A.put(g, s, L.W / 2, L.H * (L.up ? .4 : .42), k); g.globalAlpha = 1; }
    }
  };
  const K = { p: [0, 1, 2, 3, 4], g: [0, 3, 4], w: [0, 4] }, MILE = [10, 25, 50, 100, 150, 200]; P.K = K;
})();
/* ==== src/app/43-play-classic.js ==== */
/* Classic: type the row of arrows, confirm when the ball runs through the bright zone (beat 4). */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp;
  const KEY = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, KeyA: 0, KeyS: 1, KeyW: 2, KeyD: 3, Space: 'ok', Enter: 'ok', NumpadEnter: 'ok', Numpad4: 0, Numpad5: 1, Numpad2: 1, Numpad8: 2, Numpad6: 3 };
  P.Classic = class {
    constructor(G) { this.G = G; this.R = G.chart.rounds; this.cur = 0; this.typed = 0; this.done = false; this.pop = new Float32Array(16).fill(9); this.bad = new Float32Array(16).fill(9); this.inT = 9; this.shake = 9; this.old = -1; this.oldT = 9; this.oldJ = ''; this.oldN = 0; this.padT = new Float32Array(4).fill(9); this.okT = 9; this.bump = 9; this.ap = 0; this.ptr = new Map(); }
    step(dt) { for (let i = 0; i < 16; i++) { this.pop[i] += dt; this.bad[i] += dt; } this.inT += dt; this.shake += dt; this.oldT += dt; this.okT += dt; this.bump += dt; for (let i = 0; i < 4; i++) this.padT[i] += dt; }
    press(k, T) { if (k === 'ok') { this.okT = 0; this.G.press('ok', T); } else { this.padT[k] = 0; this.G.press(k, T); } }
    key(code, T, on) { const k = KEY[code]; if (k === undefined) return false; if (on) this.press(k, T); return true; }
    down(id, x, y, T, type) {
      const L = this.G.L; if (!L.pad) return; const p = L.pad, o = L.ok, dx = x - p.x, dy = y - p.y, h = p.s / 2;
      if (Math.hypot(x - o.x, y - o.y) < o.d * .5 + (Math.hypot(dx, dy) < h ? 0 : 34) || ((L.side ? x < (p.x - h + o.x + o.d / 2) / 2 : x > (p.x + h + o.x - o.d / 2) / 2) && y > o.y - o.d * .5 - 34)) { this.ptr.set(id, 'ok'); this.press('ok', T); P.vib('tap'); return; }
      if (Math.abs(dx) < h * 1.32 && Math.abs(dy) < h * 1.32) { const k = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 3) : (dy < 0 ? 2 : 1); this.ptr.set(id, k); this.press(k, T); P.vib('tap'); }
    }
    move() { } up(id) { this.ptr.delete(id); } clear() { this.ptr.clear(); }
    held(k) { for (const v of this.ptr.values()) if (v === k) return true; return false; }
    ev(e) {
      const G = this.G;
      if (e.type === 'key' && e.ok) { this.pop[e.pos] = 0; this.typed = e.pos + 1; const p = this.at(e.pos, this.R[this.cur].n); G.fx.burst(p.x, p.y, 4, 190, P.K.w, .6, 60); if (this.typed === this.R[this.cur].n) { this.bump = 0; P.sfx('ok', { vol: .7 }); } else P.sfx('tap', { vol: .55, rate: 1 + e.pos * .045 }); }
      else if (e.type === 'key') { this.bad[Math.min(15, e.pos === undefined ? this.typed : e.pos)] = 0; this.shake = 0; P.sfx('wrong', { vol: .6 }); P.vib('wrong'); }
      else if (e.type === 'reset') { if (this.typed) this.shake = Math.min(this.shake, .05); this.typed = 0; }
      else if (e.type === 'round') { this.cur = e.i; this.typed = 0; this.done = false; this.inT = 0; }
      else if (e.type === 'judge') { const L = G.L, x = L.bar.x + L.bar.w * .25, rd = this.R[e.i]; this.old = e.i; this.oldT = 0; this.oldJ = e.j; this.oldN = this.typed; if (e.i === this.cur) this.done = true; G.fx.hit(x, L.bar.y, e.j, 30); if (e.j !== 'miss' && rd) for (let i = 0; i < rd.n; i++) { const p = this.at(i, rd.n); G.fx.burst(p.x, p.y, e.j === 'perfect' ? 5 : 3, 260, P.K.p, .8, 120); } if (rd && rd.fin && e.j === 'perfect') { G.fx.burst(L.word.x, L.word.y, 40, 520, P.K.p, 1.3); } }
    }
    size(n) { const L = this.G.L; return Math.min(1, L.keyW / n / (L.key * 1.03)); }
    at(i, n) { const L = this.G.L, k = this.size(n), o = this._p || (this._p = { x: 0, y: 0 }); o.x = L.row.x + (i - (n - 1) / 2) * L.key * 1.03 * k; o.y = L.row.y; return o; }
    row(g, rd, typed, out) {
      const S = A.S, L = this.G.L, t = this.G.t, n = rd.n, k0 = this.size(n), dx = this.shake < .3 && !out ? Math.sin(this.shake * 55) * 9 * (1 - this.shake / .3) : 0, hid = this.G.chart.mod && this.G.chart.mod.hidden ? C((t - rd.show - (rd.at - rd.show) * .4) / .3, 0, 1) : 0;
      for (let i = 0; i < n; i++) {
        const p = this.at(i, n), lit = i < typed, set = S.key[(rd.rev[i] ? 'r' : '') + (lit ? 'lit' : 'on')], s = set[rd.keys[i]]; let k = k0, y = p.y, x = p.x + dx, a = 1;
        if (out) { const u = C(this.oldT / .26, 0, 1); a = 1 - u; if (this.oldJ === 'miss' || !typed) y += u * u * 34; else { k *= 1 + u * .35; y -= u * 16; } }
        else { const u = C((this.inT - i * .016) / .15, 0, 1), e = 1 - (1 - u) * (1 - u) * (1 - u); a = u; x += (1 - e) * 60; if (lit) { const q = this.pop[i]; if (q < .2) { k *= 1 + .38 * Math.sin(q / .2 * Math.PI); y -= 9 * Math.sin(q / .2 * Math.PI); } if (typed === n && this.bump < .26) y -= Math.sin(C((this.bump - i * .012) / .2, 0, 1) * Math.PI) * 7; } else if (i === typed) k *= 1.1 + .03 * Math.sin(this.G.beat * Math.PI * 2); }
        if (a <= 0) continue; g.globalAlpha = a; if (hid && !lit && !out) { A.put(g, S.key.blank, x, y, k); g.globalAlpha = a * (1 - hid); } A.put(g, s, x, y, k); if (!out && this.bad[i] < .28) { g.globalAlpha = 1 - this.bad[i] / .28; A.put(g, S.key.err, x, y, k * 1.08); }
      } g.globalAlpha = 1;
    }
    draw(g) {
      const G = this.G, S = A.S, L = G.L, t = G.t, beat = G.beat, R = this.R, b = L.bar, spb = G.spb, bar = Math.floor(beat / 4), pos = (beat / 4 - bar), rd = R[this.cur];
      let at = rd && !this.done ? rd.at : this.done && R[this.cur + 1] ? R[this.cur + 1].at : -99; const here = Math.floor(at / spb / 4 + 1e-6) === bar, near = here ? Math.abs(t - at) : 9;
      A.put(g, S.bar, b.x, b.y); const zx = b.x + b.w * .25; A.put(g, here ? S.zone : S.zoneOff, zx, b.y, here ? 1 + .16 * C(1 - near / .22, 0, 1) : 1);
      const bx = b.x + b.w * (pos - .5), f = beat - Math.floor(beat), pu = Math.exp(-f * 6), o = b.h * .07; if (beat > -4.2) { A.put(g, S.tail, bx - b.h * 1.5, b.y, 1); A.put(g, S.ball, bx, b.y, 1 + .28 * pu + (near < .1 ? .15 : 0)); }
      if (this.old >= 0 && this.oldT < .26) this.row(g, R[this.old], this.oldN, true);
      if (rd && !this.done && t >= rd.show - .02 && G.playing) { if (rd.fin) A.put(g, S.fin, L.row.x, L.row.y - L.key * .5 - 12); this.row(g, rd, this.typed, false); }
      const nx = R[this.done ? this.cur + 1 : this.cur + 1]; if (nx && t > nx.show - 4.2 * spb && (this.done || t > (rd ? rd.show : 0))) { const x = b.x + b.w * .5 - 4, y = b.y + b.h * .5 + 13; g.globalAlpha = .92; const w = A.number(g, S.nextN, nx.n, x, y, 1, 'r'); A.put(g, S.next, x - w - S.next.tw * .5 - 5, y); g.globalAlpha = 1; }
      if (!L.touch && S.space && (here || t < 0)) { g.globalAlpha = P.opt('keys') ? .95 : 0; A.put(g, S.space, zx, b.y + b.h * .5 + 20, near < .1 ? .92 : 1); g.globalAlpha = 1; }
      if (L.pad) this.pads(g, S, L, rd, near, at, t, pu);
    }
    pads(g, S, L, rd, near, at, t, pu) {
      for (let d = 0; d < 4; d++) { const h = this.held(d), q = this.padT[d]; A.put(g, S.pad[d], L.pad.x, L.pad.y, h ? .965 : 1); if (q < .16 || h) { g.globalAlpha = h ? 1 : 1 - q / .16; A.put(g, S.padOn[d], L.pad.x, L.pad.y, h ? .965 : 1); g.globalAlpha = 1; } }
      const full = rd && !this.done && this.typed === rd.n, h = this.held('ok'), k = (1 + (full ? .06 : .025) * pu) * (h ? .93 : 1); A.put(g, full ? S.ok[1] : S.ok[0], L.ok.x, L.ok.y, k); if (this.okT < .18) { g.globalAlpha = 1 - this.okT / .18; A.put(g, S.ok[2], L.ok.x, L.ok.y, k); g.globalAlpha = 1; } A.put(g, S.okW, L.ok.x, L.ok.y, k);
      const lead = (at - t) / this.G.spb; if (full && lead > -.2 && lead < 2) { g.globalAlpha = C(1 - lead / 2, .15, 1); A.put(g, S.okR, L.ok.x, L.ok.y, 1 + Math.max(0, lead) * .3); g.globalAlpha = 1; }
    }
    /* the scripted player */
    auto(t) { const rd = this.R[this.ap]; if (!rd) return; if (this.au === undefined) this.au = 0; const n = rd.n, a = rd.show + .12, z = rd.at - .45 * this.G.spb, tk = i => a + (z - a) * (i + .5) / n; while (this.au < n && t >= tk(this.au)) { this.press(DN.Chart.need ? DN.Chart.need(rd, this.au) : rd.rev[this.au] ? 3 - rd.keys[this.au] : rd.keys[this.au], tk(this.au)); this.au++; } if (this.au >= n && t >= rd.at) { this.press('ok', rd.at); this.ap++; this.au = 0; } }
  };
})();
/* ==== src/app/44-play-fall.js ==== */
/* Fall: notes run down four lanes to the line. Any place in a lane counts, several fingers at once, a finger that slides over to the next lane does nothing. A touch near the edge of a lane goes to the neighbour when only that one has a note (DN.Judge pick). */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp, KEY = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
  P.Fall = class {
    constructor(G) { this.G = G; this.N = G.chart.notes; this.st = new Uint8Array(this.N.length); this.head = 0; this.keyT = new Float32Array(4).fill(9); this.on = new Uint8Array(4); this.ptr = new Map(); this.kd = new Set(); this.sp = 0; this.ap = 0; this.rel = []; }
    step(dt) { for (let i = 0; i < 4; i++) this.keyT[i] += dt; this.sp += dt; }
    lane(x, y) { const L = this.G.L, s = Math.max(.3, (y - L.vy) / (L.line - L.vy)); return (x - L.cx) / (L.lw * s) + 2; }
    hit(l, T, why) { this.keyT[l] = 0; this.on[l]++; this.G.press(l, T); if (why) P.vib('tap'); }
    off(l, T) { this.on[l] = Math.max(0, this.on[l] - 1); if (!this.on[l]) this.G.release(l, T); }
    key(code, T, on) { const l = KEY[code]; if (l === undefined) return false; if (on) { this.kd.add(code); this.hit(l, T); } else if (this.kd.delete(code)) this.off(l, T); return true; }
    down(id, x, y, T, type) { const L = this.G.L; if (type === 'mouse' && Math.abs(x - L.cx) > L.w * .75) return; if (y < L.top + (L.line - L.top) * .3) return; const u = this.lane(x, y), a = C(Math.floor(u), 0, 3), f = u - a, l = this.G.judge.pick(a, f < .27 ? a - 1 : f > .73 ? a + 1 : -1, T); this.ptr.set(id, l); this.hit(l, T, 1); }
    move() { } up(id, T) { const l = this.ptr.get(id); if (l === undefined) return; this.ptr.delete(id); this.off(l, T); }
    clear(T) { for (const l of this.ptr.values()) this.off(l, T); this.ptr.clear(); for (const c of this.kd) this.off(KEY[c], T); this.kd.clear(); this.on.fill(0); }
    ev(e) {
      const G = this.G, L = G.L;
      if (e.type === 'judge') { const n = this.N[e.i]; if (!n) return; if (n.end && !e.long) this.st[e.i] = e.j === 'miss' ? 2 : 3; else this.st[e.i] = e.j === 'miss' ? (n.end ? 5 : 2) : 1; if (e.j !== 'miss') { G.fx.hit(L.cx + (n.lane - 1.5) * L.lw, L.line, e.j, Math.min(40, L.lw * .34)); P.sfx('tap', { vol: .7, pan: (n.lane - 1.5) * .25 }); } }
      else if (e.type === 'hold') { if (this.st[e.i] < 4 && this.st[e.i] !== 1) this.st[e.i] = e.on ? 3 : 5; }
    }
    draw(g) {
      const G = this.G, S = A.S, L = G.L, t = G.t, N = this.N, st = this.st, la = (G.chart.pre || 1.5) / P.opt('speed'), K = 1 / L.ts - 1, D = L.line - L.vy, hid = G.chart.mod && G.chart.mod.hidden, pu = Math.exp(-(G.beat - Math.floor(G.beat)) * 5);
      A.put(g, S.lanes, L.W / 2, (L.top + L.H) / 2);
      /* bar lines, so that the beat can be seen */
      const b0 = Math.ceil(G.beat); g.fillStyle = '#fff'; for (let b = b0; b < b0 + 16; b++) { const p = (b * G.spb - t) / la; if (p > 1) break; const s = 1 / (1 + K * p); g.globalAlpha = (b % 4 ? .1 : .34) * (1 - p); g.fillRect(L.cx - L.w * s / 2, L.vy + D * s, L.w * s, b % 4 ? 1 : 2); }
      for (let i = 0; i < 4; i++) { const a = this.on[i] ? 1 : C(1 - this.keyT[i] / .18, 0, 1); if (a > 0) { g.globalAlpha = a * .8; g.drawImage(S.beam[i].c, L.cx - L.w / 2, L.top, L.w, L.line - L.top); if (S.padHit) { const h = S.padHit[i]; A.put(g, h, L.cx + (i - 1.5) * L.lw, L.line + h.h / 2); } } } g.globalAlpha = 1;
      G.fx.below(g, L, G.judge.state.fever); A.put(g, S.line, L.cx, L.line, 1 + .015 * pu);
      while (this.head < N.length && ((N[this.head].end || N[this.head].at) < t - .6)) this.head++;
      let z = this.head; while (z < N.length && N[z].at < t + la) z++;
      for (let i = z - 1; i >= this.head; i--) {
        const n = N[i], q = st[i]; if (q === 1) continue; let p = (n.at - t) / la; const hold = q === 3; if (hold) p = 0; if (p < -.6) p = -.6; const s = 1 / (1 + K * p), y = L.vy + D * s, x = L.cx + (n.lane - 1.5) * L.lw * s, dead = q === 2 || q === 5; let a = p > .88 ? (1 - p) / .12 : 1; if (hid) a *= C((p - .3) / .22, 0, 1); if (dead) a *= .32; if (p < -.12 && !n.end) a *= C(1 + (p + .12) * 5, 0, 1);
        if (n.end) { const pe = Math.min(1, (n.end - t) / la); if (pe < -.05) continue; const p0 = q === 5 ? Math.max(p, 0) : p, sa = 1 / (1 + K * p0), ya = L.vy + D * sa, xa = L.cx + (n.lane - 1.5) * L.lw * sa, se = 1 / (1 + K * pe), ye = L.vy + D * se, xe = L.cx + (n.lane - 1.5) * L.lw * se, wa = L.nw * .36 * sa, we = L.nw * .36 * se; g.beginPath(); g.moveTo(xa - wa, ya); g.lineTo(xa + wa, ya); g.lineTo(xe + we, ye); g.lineTo(xe - we, ye); g.closePath(); g.globalAlpha = (hold ? .92 : .6) * (dead ? .35 : 1) * (hid ? .6 : 1); g.fillStyle = P.LANE[n.lane]; g.fill(); g.lineWidth = hold ? 3.5 : 2; g.strokeStyle = '#fff'; g.globalAlpha *= hold ? 1 : .75; g.stroke(); if (pe < 1) A.put(g, S.tailEnd[n.lane], xe, ye, se);
          if (hold) { g.globalAlpha = .75 + .25 * Math.sin(G.now * 30); g.globalCompositeOperation = 'lighter'; A.put(g, S.lglow[n.lane], x, L.line, 1); g.globalCompositeOperation = 'source-over'; if (this.sp > .035) { this.sp = 0; G.fx.burst(x, L.line, 1, 260, P.K.w, .8, 260); } } }
        g.globalAlpha = Math.max(0, a); A.put(g, S.note[n.lane], x, y, s);
      } g.globalAlpha = 1;
    }
    auto(t) { const N = this.N; while (this.ap < N.length && t >= N[this.ap].at) { const n = N[this.ap++]; this.keyT[n.lane] = 0; this.on[n.lane] = 1; this.G.press(n.lane, n.at); this.rel.push([n.end || n.at + .06, n.lane]); } for (let i = 0; i < this.rel.length; i++) if (t >= this.rel[i][0]) { const [a, l] = this.rel.splice(i--, 1)[0]; this.on[l] = 0; this.G.release(l, a); } }
  };
})();
/* ==== src/app/45-play-bubble.js ==== */
/* Bubble: tap circles as their colour fills them and the ring closes, follow the ball along the slides. The circle to tap now is bright, the later ones are weaker. */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp;
  P.Bubble = class {
    constructor(G) { this.G = G; this.N = G.chart.notes; this.st = new Uint8Array(this.N.length); this.pt = new Float32Array(this.N.length).fill(9); this.head = 0; this.mx = .5; this.my = .5; this.ap = 0; this.sl = null; this.o = { x: 0, y: 0 }; this.ptr = new Map(); this.sp = 0; this.kd = new Set(); }
    step(dt) { this.sp += dt; for (let i = this.head; i < Math.min(this.N.length, this.head + 24); i++) this.pt[i] += dt; }
    fx(x) { const f = this.G.L.field; return (x - f.x) / f.w; } fy(y) { const f = this.G.L.field; return (y - f.y) / f.h; }
    key(code, T, on) { if (code !== 'KeyZ' && code !== 'KeyX' && code !== 'Space') return false; if (on) { this.kd.add(code); this.G.jdown(code, this.mx, this.my, T); } else if (this.kd.delete(code)) this.G.jup(code, T); return true; }
    down(id, x, y, T, type) { this.mx = this.fx(x); this.my = this.fy(y); this.ptr.set(id, 1); if (type !== 'mouse') P.vib('tap'); this.G.jdown(id, this.mx, this.my, T); }
    move(id, x, y, T, type) { const a = this.fx(x), b = this.fy(y); if (type === 'mouse') { this.mx = a; this.my = b; for (const c of this.kd) this.G.jmove(c, a, b, T); } if (this.ptr.has(id)) this.G.jmove(id, a, b, T); }
    up(id, T) { if (this.ptr.delete(id)) this.G.jup(id, T); }
    clear(T) { for (const id of this.ptr.keys()) this.G.jup(id, T); for (const c of this.kd) this.G.jup(c, T); this.ptr.clear(); this.kd.clear(); }
    pos(n, t) { const f = this.G.L.field, o = this.o; let x = n.x, y = n.y; if (n.path && t > n.at) { const p = n.path, k = C((t - n.at) / (n.end - n.at), 0, 1) * (p.length - 1), i = Math.min(p.length - 2, k | 0), q = k - i; x = p[i][0] + (p[i + 1][0] - p[i][0]) * q; y = p[i][1] + (p[i + 1][1] - p[i][1]) * q; } o.x = f.x + x * f.w; o.y = f.y + y * f.h; return o; }
    ev(e) {
      const G = this.G;
      if (e.type === 'judge') { const n = this.N[e.i]; if (!n) return; const end = n.end && e.long; this.st[e.i] = n.end && !end ? (e.j === 'miss' ? 4 : 3) : e.j === 'miss' ? 2 : 1; this.pt[e.i] = 0; const p = this.pos(n, end ? n.end : n.at), d = end || e.j === 'perfect' || e.j === 'miss' ? 0 : Math.sign(e.delta); G.fx.hit(p.x, p.y, e.j, G.L.r); G.fx.small(e.j, p.x, p.y - G.L.r * 1.25, d); if (e.j !== 'miss') P.sfx('tap', { vol: .55, pan: (n.x - .5) * .8 }); }
      else if (e.type === 'hold') { if (this.st[e.i] !== 1 && this.st[e.i] !== 2) this.st[e.i] = e.on ? 3 : 4; }
    }
    /* the place u (0..1) of the way of a slide, in px, and where it goes from there */
    way(n, u, o) { const f = this.G.L.field, p = n.path, k = C(u, 0, 1) * (p.length - 1), i = Math.min(p.length - 2, k | 0), q = k - i, a = p[i], b = p[i + 1]; o.x = f.x + (a[0] + (b[0] - a[0]) * q) * f.w; o.y = f.y + (a[1] + (b[1] - a[1]) * q) * f.h; o.a = Math.atan2((b[1] - a[1]) * f.h, (b[0] - a[0]) * f.w); return o; }
    turned(g, s, x, y, a, k) { const c = Math.cos(a) * (k || 1), n = Math.sin(a) * (k || 1), d = this.G.dpr; g.setTransform(c * d, n * d, -n * d, c * d, x * d, y * d); A.put(g, s, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); }
    track(g, n) { const f = this.G.L.field, p = n.path; g.beginPath(); g.moveTo(f.x + p[0][0] * f.w, f.y + p[0][1] * f.h); for (let i = 1; i < p.length; i++) g.lineTo(f.x + p[i][0] * f.w, f.y + p[i][1] * f.h); }
    draw(g) {
      const G = this.G, S = A.S, L = G.L, t = G.t, N = this.N, st = this.st, r = L.r, pre = G.chart.pre || 1, hid = G.chart.mod && G.chart.mod.hidden, o = this.w || (this.w = { x: 0, y: 0, a: 0 }), F = L.field, beat = G.beat - Math.floor(G.beat), pu = Math.exp(-beat * 5);
      while (this.head < N.length && (N[this.head].end || N[this.head].at) < t - .7) this.head++; let z = this.head; while (z < N.length && N[z].at < t + pre) z++;
      let nx = this.head; while (nx < z && (st[nx] || N[nx].at < t - .22)) nx++;                      // the circle to tap now
      G.fx.below(g, L, G.judge.state.fever); g.lineCap = g.lineJoin = 'round';
      const show = (n, i) => { const k = (n.at - t) / pre; let a = C((1 - k) / .16, 0, 1); if (hid) a *= C((k - .25) / .25, 0, 1); return a * (i <= nx ? 1 : i === nx + 1 ? .8 : .5); };
      /* tracks of slides lie under everything */
      for (let i = z - 1; i >= this.head; i--) { const n = N[i], q = st[i]; if (!n.path || t > n.end + .12) continue; const ci = (n.g || 0) % 4, live = q === 3, a = show(n, i) * (t > n.end ? .4 : 1), run = C((t - n.at) / (n.end - n.at), 0, 1);
        this.track(g, n); g.globalAlpha = a * .95; g.lineWidth = r * 1.86; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = r * 1.62; g.strokeStyle = A.mix(A.BC[ci], P.INK, .62); g.stroke();
        if (run > 0) { g.globalAlpha = a * (live ? .85 : .3); g.lineWidth = r * 1.5; g.strokeStyle = A.BC[ci]; g.beginPath(); g.moveTo(F.x + n.path[0][0] * F.w, F.y + n.path[0][1] * F.h); for (let u = 0; u < run; u += .06) { this.way(n, u, o); g.lineTo(o.x, o.y); } this.way(n, run, o); g.lineTo(o.x, o.y); g.stroke(); }
        const len = this.len(n), m = Math.max(1, Math.floor((len - r * 1.7) / (r * .72))); for (let j = 0; j < m; j++) { const u = (r * 1.15 + (len - r * 2.1) * (j + .5) / m) / len; if (u <= run) continue; this.way(n, u, o); g.globalAlpha = a * (.5 + .5 * Math.max(0, Math.cos((G.beat - j * .22) * 6.283))); this.turned(g, S.chev, o.x, o.y, o.a); }
        this.way(n, 1, o); g.globalAlpha = a; A.put(g, S.goal[ci], o.x, o.y, 1); }
      /* the way from one circle to the next */
      for (let i = Math.max(this.head, nx - 1); i + 1 < z; i++) { const n = N[i], m = N[i + 1]; if (st[i + 1] || hid) continue; if (st[i] && st[i] !== 3 && !(n.path && t < n.end)) continue; if (n.path) this.way(n, 1, o); else { const p = this.pos(n, 0); o.x = p.x; o.y = p.y; } const x = o.x, y = o.y, p = this.pos(m, 0), d = Math.hypot(p.x - x, p.y - y) || 1, ux = (p.x - x) / d, uy = (p.y - y) / d, d0 = r * (n.path ? .9 : 1.25), free = d - d0 - r * 1.25; if (free < r * .3) continue; const c = Math.max(1, Math.round(free / (r * .55))), a = Math.min(show(m, i + 1) * 1.1, 1) * (i <= nx ? .95 : .5), an = Math.atan2(uy, ux); for (let j = 0; j < c; j++) { const q = d0 + free * (j + .5) / c; g.globalAlpha = a; this.turned(g, S.lead, x + ux * q, y + uy * q, an); } }
      for (let i = z - 1; i >= this.head; i--) {
        const n = N[i], q = st[i], ci = (n.g || 0) % 4, k = (n.at - t) / pre, a = show(n, i), first = i === nx;
        if (q === 1) { const u = this.pt[i] / .18; if (u < 1) { const p = this.pos(n, n.end || 0); g.globalAlpha = (1 - u) * .8; A.put(g, S.bub[ci], p.x, p.y, 1 + u * .45); } continue; }
        if (q === 2) { const u = this.pt[i] / .3; if (u < 1 && !n.path) { const p = this.pos(n, 0); g.globalAlpha = (1 - u) * .5; A.put(g, S.bub[ci], p.x, p.y + u * u * 16, 1 - u * .15); } continue; }
        if (n.path && t >= n.at && (q || t > n.at + .2)) {
          if (t > n.end + .12) continue; const live = q === 3; this.way(n, (t - n.at) / (n.end - n.at), o); g.globalAlpha = live ? .95 : .55 + .45 * Math.sin(G.now * 14); A.put(g, S.follow, o.x, o.y, live ? 1.22 + .05 * pu : 1.05); g.globalAlpha = 1; A.put(g, S.balls[ci], o.x, o.y, 1.15);
          if (t < n.end - .12) { const x = o.x, y = o.y, an = o.a, e = r * (1.62 + .14 * Math.sin(G.now * 12)); this.turned(g, S.aim, x + Math.cos(an) * e, y + Math.sin(an) * e, an); } if (live && this.sp > .04) { this.sp = 0; G.fx.burst(o.x, o.y, 1, 200, P.K.w, .7); } continue;
        }
        const p = this.pos(n, 0), x = p.x, y = p.y, late = k < 0 ? C(1 + k * pre / .25, .25, 1) : 1, pop = 1 - C((1 - k) / .1, 0, 1), near = Math.abs(n.at - t) < .075, u = C(1 - k, 0, 1), s = (1 - pop * .35) * (near ? 1.08 : 1);
        if (first) { g.globalAlpha = a * late * (.6 + .4 * u); A.put(g, S.halo[ci], x, y, .92 + .1 * u); } g.globalAlpha = a * late; A.put(g, S.wait[ci], x, y, s); A.put(g, S.fill[ci], x, y, s * (k <= 0 ? 1 : .3 + .7 * u * u)); if (near) A.put(g, S.now, x, y, 1); A.number(g, S.num, n.n, x, y, n.n > 9 ? .78 : 1);
        if (k > 0) { g.globalAlpha = a * (first ? 1 : .32); A.put(g, S.apr[ci], x, y, (1 + (first ? 1.5 : 1.15) * k) / 2); }
      } g.globalAlpha = 1;
    }
    len(n) { const f = this.G.L.field, p = n.path; let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot((p[i][0] - p[i - 1][0]) * f.w, (p[i][1] - p[i - 1][1]) * f.h); return l; }
    auto(t) { const N = this.N; if (this.sl) { const n = this.sl; if (t >= n.end) { const e = n.path ? n.path[n.path.length - 1] : [n.x, n.y]; this.G.jmove('a', e[0], e[1], n.end); this.G.jup('a', n.end); this.sl = null; } else { const f = this.G.L.field, p = this.pos(n, t); this.G.jmove('a', (p.x - f.x) / f.w, (p.y - f.y) / f.h, t); } } if (!this.sl) while (this.ap < N.length && t >= N[this.ap].at) { const n = N[this.ap++]; this.G.jdown('a', n.x, n.y, n.at); if (n.end) { this.sl = n; break; } this.G.jup('a', n.at + .02); } }
  };
})();
/* ==== src/app/45-play-star.js ==== */
/* Star: five points on a line. Notes rise from the dancer like a fountain and fall on the points; ribbons bend over to another point and the finger goes along. */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, C = DN.clamp, KEY = { KeyD: 0, KeyF: 1, Space: 2, KeyJ: 3, KeyK: 4, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 }, TOP = .802;
  P.Star = class {
    constructor(G) {
      const f = n => new Float32Array(n).fill(9), N = this.N = G.chart.notes; this.G = G; this.st = new Uint8Array(N.length); this.pt = f(N.length); this.head = 0; this.beam = f(5); this.bj = new Array(5).fill('perfect'); this.tapT = f(5); this.on = new Uint8Array(5); this.ptr = new Map(); this.kd = new Set(); this.sp = 0;
      this.th = this.was = 0; this.tt = 9; this.mile = 9; this.mn = 0; this.o = { x: 0, y: 0, s: 1, k: 1 }; this.ap = 0; this.plan = null;
      this.ray = Array.from({ length: 26 }, (_, i) => [i / 26 * 6.283 + (i % 3) * .07, .55 + (i * 7 % 5) * .12, 1.2 + (i * 5 % 4) * .8]);
    }
    step(dt) { for (let i = 0; i < 5; i++) { this.beam[i] += dt; this.tapT[i] += dt; } this.sp += dt; this.tt += dt; this.mile += dt; for (let i = this.head; i < Math.min(this.N.length, this.head + 24); i++) this.pt[i] += dt; }
    /* place on the way: l = point (also between two), p = 1 at the dancer … 0 on the line */
    at(l, p) { const L = this.G.L, o = this.o, q = p > .75 ? (p - .75) / .25 : 0, f = p <= .75 ? p : .75 + .25 * (q - 1.2 * q * q), u = DN.smooth(C(p / .8, 0, 1)); o.k = (1 - .3 * u) * (1 - .62 * q * q); o.s = 1 - .4 * u - .22 * q; o.x = L.cx + (l - 2) * L.gap * o.k; o.y = L.line - (L.line - L.top) * f / TOP; return o; }
    lx(x) { const L = this.G.L; return C((x - L.cx) / L.gap + 2, -.3, 4.3); }
    /* ---- hands ---- */
    tap(x) { const l = C(Math.round(x), 0, 4); this.tapT[l] = 0; }
    key(code, T, on) { const l = KEY[code]; if (l === undefined) return false; if (on) { this.kd.add(code); this.on[l]++; this.tapT[l] = 0; this.G.press(l, T); } else if (this.kd.delete(code)) { this.on[l] = Math.max(0, this.on[l] - 1); if (!this.on[l]) this.G.release(l, T); } return true; }
    down(id, x, y, T, type) { const L = this.G.L; if (y < L.top + (L.line - L.top) * .3) return; const l = this.lx(x); this.ptr.set(id, l); this.tap(l); if (type !== 'mouse') P.vib('tap'); this.G.jdown(id, l, 0, T); }
    move(id, x, y, T) { if (!this.ptr.has(id)) return; const l = this.lx(x); this.ptr.set(id, l); this.G.jmove(id, l, 0, T); }
    up(id, T) { if (this.ptr.delete(id)) this.G.jup(id, T); }
    clear(T) { for (const id of this.ptr.keys()) this.G.jup(id, T); for (const c of this.kd) this.G.release(KEY[c], T); this.ptr.clear(); this.kd.clear(); this.on.fill(0); }
    /* ---- what the referee says ---- */
    ev(e) {
      const G = this.G, L = G.L, n = e.i !== undefined ? this.N[e.i] : null;
      if (e.type === 'judge' && n) {
        const x = L.cx + (e.lane - 2) * L.gap, y = L.line, miss = e.j === 'miss'; if (e.bend) { if (!miss) this.tapT[e.lane] = 0; } else { this.st[e.i] = n.end && !e.long ? (miss ? 4 : 3) : miss ? 2 : 1; this.pt[e.i] = 0; }
        if (miss) G.fx.glow(x, y, 'miss', L.r); else { this.beam[e.lane] = 0; this.bj[e.lane] = e.j; const d = 9 + this.th * 2, w = e.j === 'perfect' ? 10 : e.j === 'great' ? 6 : 3; G.fx.glow(x, y, e.j, L.r * 1.7); G.fx.ring(x, y, e.j, L.r * .8, L.r * (e.j === 'perfect' ? 2.3 : 1.7)); G.fx.burst(x, y - L.r * .4, w, L.r * 7, [d, d + 1, 17, 18], L.r / 26, L.r * 7); P.sfx('tap', { vol: .6, pan: (e.lane - 2) * .22 }); }
        G.fx.small(e.j, x, y - L.r * 2.05);
        const s = G.judge.state, th = s.fever ? 3 : e.combo >= 50 ? 2 : e.combo >= 20 ? 1 : 0; this.theme(th);
      } else if (e.type === 'fever') this.theme(e.on ? 3 : G.judge.state.combo >= 50 ? 2 : G.judge.state.combo >= 20 ? 1 : 0);
      else if (e.type === 'arm') { this.st[e.i] = 5; this.pt[e.i] = 0; }
      else if (e.type === 'hold') { if (this.st[e.i] === 3 || this.st[e.i] === 4) { if (e.on) this.st[e.i] = 3; else if (this.st[e.i] === 3) { this.st[e.i] = 4; } } }
    }
    theme(k) { if (k === this.th) return; const up = k > this.th; this.was = this.th; this.th = k; this.tt = 0; if (up) { this.mile = 0; this.mn = this.G.judge.state.combo; } }
    /* sprite of the colour now, or while it changes the old one below it; the change runs from the middle to the sides */
    two(g, set, l, x, y, k, a) { const u = C((this.tt - Math.abs(l - 2) * .07) / .16, 0, 1); if (u < 1) { g.globalAlpha = a; A.put(g, set[this.was], x, y, k); } if (u > 0) { g.globalAlpha = a * u; A.put(g, set[this.th], x, y, k); } }
    /* ---- the picture ---- */
    draw(g) {
      const G = this.G, S = A.S, L = G.L, t = G.t, N = this.N, st = this.st, r = L.r, la = this.la = (G.chart.pre || 1.6) / P.opt('speed'), hid = G.chart.mod && G.chart.mod.hidden, fever = G.judge.state.fever, pu = Math.exp(-(G.beat - Math.floor(G.beat)) * 5), help = G.lv < 2 && P.opt('keys');
      if (this.mile < .8) this.burst(g, S, L);
      G.fx.below(g, L, fever); this.two(g, S.rail, 2, L.cx, L.line, 1, 1);
      while (this.head < N.length && (N[this.head].end || N[this.head].at) < t - .6) this.head++; let z = this.head; while (z < N.length && N[z].at < t + la) z++;
      /* rings closing on the points: when to tap */
      if (help) for (let i = this.head; i < z; i++) { const n = N[i], d = (n.at - t) / .5; if (!st[i] && d > 0 && d < 1) { g.globalAlpha = Math.min(1, (1 - d) * 2.4) * .85; A.put(g, S.apr, L.cx + (n.lane - 2) * L.gap, L.line, 1 + d * 1.15); } }
      for (let l = 0; l < 5; l++) {
        const x = L.cx + (l - 2) * L.gap, a = this.on[l] ? 1 : C(1 - this.tapT[l] / .2, 0, 1), q = this.beam[l]; let held = this.on[l] > 0; if (!held) for (const v of this.ptr.values()) if (Math.abs(v - l) < .5) held = true;
        if (q < .36) { const k = q / .36; g.globalAlpha = (1 - k) * (1 - k) * (this.bj[l] === 'perfect' ? 1 : .55); g.globalCompositeOperation = 'lighter'; A.put(g, S.beam[this.th], x, L.line - S.beam[0].h * .5, 1); g.globalCompositeOperation = 'source-over'; }
        this.two(g, S.pt, l, x, L.line, (held ? .93 : 1) + .035 * pu, 1); if (a > 0 || held) { g.globalAlpha = held ? .9 : a * .9; A.put(g, S.ptOn[this.th], x, L.line, held ? .95 : 1); }
      }
      for (let i = z - 1; i >= this.head; i--) if (N[i].end && t < N[i].end + .05) this.ribbon(g, S, L, N[i], st[i], t, la, hid);
      /* pairs belong together */
      g.lineCap = 'butt'; for (let i = this.head; i < z; i++) { const n = N[i]; if (n.two === undefined || n.two < i || st[i] || st[n.two] || n.at < t) continue; const p = (n.at - t) / la, o = this.at(n.lane, p), x = o.x, y = o.y, s = o.s, x1 = this.at(N[n.two].lane, p).x; g.globalAlpha = Math.min(1, (1 - p) / .15) * .7; g.lineWidth = Math.max(2, r * .14 * s); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(Math.min(x, x1) + r * s * .8, y); g.lineTo(Math.max(x, x1) - r * s * .8, y); g.stroke(); }
      for (let i = z - 1; i >= this.head; i--) {
        const n = N[i], q = st[i]; if (q === 1 || q === 3 || q === 4) continue; let p = (n.at - t) / la, a = Math.min(1, (1 - p) / .12), k = 1; const dir = n.dir || 0;
        if (q === 5) { const o = this.at(n.lane, 0), u = Math.min(1, this.pt[i] / .3); g.globalAlpha = 1; A.put(g, S.swipe[dir > 0 ? 1 : 0], o.x + dir * L.gap * .5, o.y, 1 + .04 * Math.sin(G.now * 30)); A.put(g, S.orbS[dir > 0 ? 1 : 0], o.x + dir * u * r * .5, o.y, 1.06); continue; }
        if (p < 0) { a *= C(1 + p * la / .24, 0, 1); p = Math.max(p, -.12); } if (q === 2) { a *= .4; } if (hid) a *= C((p - .3) / .2, 0, 1); if (a <= 0) continue;
        const o = this.at(n.lane, p), x = o.x, y = p < 0 ? L.line - p * la * L.r * 4 : o.y, s = o.s * k; g.globalAlpha = a;
        if (dir) { A.put(g, S.swipe[dir > 0 ? 1 : 0], x + dir * L.gap * o.k * .5, y, o.k * (.9 + .1 * s)); A.put(g, S.orbS[dir > 0 ? 1 : 0], x, y, s); } else A.put(g, (n.end ? S.orbH : S.orb)[this.th], x, y, s);
      } g.globalAlpha = 1;
    }
    /* a ribbon: thick strokes in three layers (dark edge, light body, coloured core), piece by piece because it gets thinner with distance */
    ribbon(g, S, L, n, q, t, la, hid) {
      const W = n.way || [{ at: n.at, lane: n.lane }], live = q === 3, dead = q === 4 || q === 2, r = L.r, X = this._x || (this._x = []), t0 = Math.max(t, n.at), t1 = Math.min(n.end, t + la * .985); if (t1 <= t0 && !live) return; let c = 0; const put = (l, T) => { const o = this.at(l, (T - t) / la), v = X[c] || (X[c] = { x: 0, y: 0, w: 0, b: 0 }); c++; v.x = o.x; v.y = o.y; v.w = r * .94 * o.s * Math.min(1, .35 + (t + la - T) / (la * .16)); v.b = 0; return v; };
      const dt = la / 26; let k = 0; while (k + 1 < W.length && W[k + 1].at <= t0) k++;
      for (; k < W.length && W[k].at <= t1; k++) { const a = Math.max(t0, W[k].at), b = Math.min(t1, k + 1 < W.length ? W[k + 1].at : n.end); for (let T = a; T < b - 1e-4; T += dt) put(W[k].lane, T); put(W[k].lane, b); if (k + 1 < W.length && W[k + 1].at <= t1) X[c - 1].b = Math.sign(W[k + 1].lane - W[k].lane); }
      if (c < 1) return; const core = A.TH[this.th]; g.globalAlpha = hid ? .4 : dead ? .72 : 1;
      g.fillStyle = dead ? '#3a3358' : A.mix(core, P.INK, .5); this.body(g, X, c, r * .13); g.fillStyle = dead ? '#8f88ad' : live ? '#ffffff' : A.TL[this.th]; this.body(g, X, c, 0); if (!dead && !live) { g.fillStyle = '#f4faff'; this.body(g, X, c, -r * .13); }
      g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = dead ? '#6f688f' : core; g.lineWidth = Math.max(2, r * .16); g.setLineDash([r * .5, r * .7]); g.lineDashOffset = this.G.now * r * (live ? 9 : 3); g.beginPath(); g.moveTo(X[0].x, X[0].y); for (let i = 1; i < c; i++) g.lineTo(X[i].x, X[i].y); g.stroke(); g.setLineDash([]);
      /* bends: which way to go */
      for (let i = 0; i + 1 < c; i++) if (X[i].b) { const a = X[i], b = X[i + 1], s = a.w / r, near = C(1 - (L.line - a.y) / (r * 5), 0, 1); if (!dead) { g.globalAlpha = 1; A.put(g, S.bend[a.b > 0 ? 1 : 0], (a.x + b.x) / 2, a.y, s * (1 + near * .22)); } }
      const e = X[c - 1]; if (n.end <= t1 + 1e-4) { g.globalAlpha = dead ? .6 : 1; A.put(g, S.tail[dead ? 4 : this.th], e.x, e.y, e.w / r); }
      if (t >= n.at) { const x = X[0].x, y = L.line; if (live) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .75 + .25 * Math.sin(this.G.now * 28); A.put(g, S.halo[this.th], x, y, 1); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; A.put(g, S.orbH[this.th], x, y, 1.05 + .04 * Math.sin(this.G.now * 28)); if (this.sp > .04) { this.sp = 0; this.G.fx.burst(x, y - r * .5, 1, r * 6, [9 + this.th * 2, 17], r / 30, r * 7); } }
        else { g.globalAlpha = .55 + .45 * Math.sin(this.G.now * 14); A.put(g, S.apr, x, y, 1.25); } }
      g.globalAlpha = 1;
    }
    /* the outline of a ribbon in one path; everything turns the same way round, so the parts melt together */
    body(g, X, c, e) {
      g.beginPath(); const dot = v => { const R = v.w / 2 + e; if (R > .5) { g.moveTo(v.x + R, v.y); g.arc(v.x, v.y, R, 0, 6.2832, true); } };
      for (let i = 0; i < c;) {
        let k = i; if (X[i].b) k = i + 1; else while (k + 1 < c && !X[k].b) k++;
        dot(X[i]); dot(X[k]); for (let q = i + 1; q < k; q++) if ((X[q].y - X[q - 1].y) * (X[q + 1].y - X[q].y) < 0) dot(X[q]); if (k > i) for (let s = 1; s > -2; s -= 2) for (let q = 0; q <= k - i; q++) { const j = s > 0 ? i + q : k - q, p = X[Math.max(i, j - 1)], n = X[Math.min(k, j + 1)], dx = n.x - p.x, dy = n.y - p.y, l = Math.hypot(dx, dy) || 1, R = Math.max(.5, X[j].w / 2 + e) * s, x = X[j].x - dy / l * R, y = X[j].y + dx / l * R; if (s > 0 && !q) g.moveTo(x, y); else g.lineTo(x, y); }
        if (k === i || k + 1 >= c) break; i = k;
      }
      g.fill();
    }
    /* the combo reaches a new colour: rays out of the middle and the number, behind the notes */
    burst(g, S, L) { const k = this.mile / .8, e = 1 - (1 - k) * (1 - k), cy = L.line - (L.line - L.top) * .45, R = Math.hypot(L.W, L.H) * .55; g.strokeStyle = A.mix(A.TH[this.th], '#ffffff', .45); g.lineCap = 'butt'; for (const [a, l, w] of this.ray) { const r0 = R * (.12 + e * .8), r1 = r0 + R * l * .5 * (1 - k); g.globalAlpha = (1 - k) * .75; g.lineWidth = w * 1.6; g.beginPath(); g.moveTo(L.cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * .8); g.lineTo(L.cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * .8); g.stroke(); }
      if (this.mn > 2 && this.th < 3) { g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; const z = 1.5 * (k < .12 ? 1.6 - 5 * k : 1); A.number(g, S.combo, this.mn, L.cx, cy, z); A.put(g, S.comboW, L.cx, cy + S.combo.px * z * .72, 1.35); } g.globalAlpha = 1; }
    /* the scripted player */
    auto(t) {
      if (!this.plan) { const Q = this.plan = [], G = this.G; for (const n of this.N) { const id = 'a' + n.i; Q.push([n.at, () => { this.ptr.set(id, n.lane); this.tap(n.lane); G.jdown(id, n.lane, 0, n.at); }]); if (n.dir) Q.push([n.at + .05, () => G.jmove(id, n.lane + n.dir, 0, n.at + .05)]); for (const w of (n.way || []).slice(1)) Q.push([w.at, () => { this.ptr.set(id, w.lane); G.jmove(id, w.lane, 0, w.at); }]); const e = (n.end || n.at) + .07; Q.push([e, () => { this.ptr.delete(id); G.jup(id, e); }]); } Q.sort((a, b) => a[0] - b[0]); }
      while (this.ap < this.plan.length && t >= this.plan[this.ap][0]) this.plan[this.ap++][1]();
    }
  };
})();
/* ==== src/app/46-play-hud.js ==== */
/* The page elements over the song: score, fever bar, progress, rank list, names over the dancers, goals of a stage, loading and pause. */
(function () {
  'use strict';
  const P = DN.Play, T = DN.T, h = (...a) => DN.UI.h(...a), fmt = n => { let s = String(Math.max(0, Math.round(n))), o = ''; while (s.length > 3) { o = ',' + s.slice(-3) + o; s = s.slice(0, -3); } return s + o; };
  P.fmt = fmt;
  P.Hud = class {
    constructor(G, el) {
      this.G = G; this.el = el; this.shown = -1; this.sc = 0; this.last = 9; this.heat = -1; this.pr = -1; const k = G.cast.length;
      el.prepend(this.tags = h('div.pl-tags')); el.append(this.fev = h('div.pl-fev', h('i'), h('i')), this.vig = h('div.pl-vig'),
        h('div.pl-prog', this.bar = h('i')), h('div.pl-sc', this.num = h('b.n', '0'), h('div.pl-heat', this.hb = h('i')), this.goals = h('div.pl-goals')),
        this.rank = h('ol.pl-rank'), this.pause = h('button.pl-pause', { 'aria-label': T('pl_pause'), html: DN.UI.icon.pause || '' }), this.tip = h('div.pl-tip', h('span', '')), this.menu = h('div.pl-menu', { hidden: true }));
      this.rows = G.cast.map((c, i) => { const r = { i, y: -1, v: -1, el: h('li' + (c.me ? '.me' : ''), h('b.n', ''), h('span', c.name || ''), h('em.n', '0')) }; if (k > 1) this.rank.append(r.el); return r; });
      this.tag = G.cast.map(c => { const t = h('span' + (c.me ? '.me' : ''), c.name || ''); if (k > 1) this.tags.append(t); t._x = t._y = t._o = -1; return t; });
      const g = G.stage && G.stage.goals; this.gl = []; if (g) for (const q of g) { const e = h('span', h('i', { html: DN.UI.icon.star }), h('b', DN.goalText ? DN.goalText(G.stage, q) : ''), h('em.n', '')); this.goals.append(e); this.gl.push({ q, e, s: '' }); }
      this.order = this.rows.slice(); this.sort(true);
    }
    /* small: the list stands under the score (upright) or at the right (sideways) */
    place(L) { const c = this.el.classList; c.toggle('up', L.up); c.toggle('big', L.big); c.toggle('tch', !!L.touch); c.toggle('low', L.H < 420); this.tip.style.top = Math.round(L.mode === 'classic' ? L.row.y : L.mode === 'fall' ? (L.line + L.top) / 2 : L.mode === 'star' ? L.top + (L.line - L.top) * .5 : L.H * .62) + 'px'; this.tip.style.left = Math.round(L.cx) + 'px'; this.tip.style.maxWidth = Math.round(L.mode === 'classic' && L.bar ? L.bar.w + 20 : L.W - 32) + 'px'; this.rh = L.big ? 25 : 19; c.toggle('lft', (L.mode === 'bubble' || L.mode === 'star') && !L.up); this.max = L.up && !L.big ? (this.rows.length > 4 || L.mode === 'bubble' ? 3 : 4) : L.H < 420 ? 5 : 6; for (const r of this.rows) r.y = -1; for (const t of this.tag) t._w = t.offsetWidth || 50; this.sort(true);
      /* a name would be unreadable under the score or the list: hidden there */
      const o = this.el.getBoundingClientRect(), R = (e, x, y) => { const r = e.getBoundingClientRect(); return [r.left - o.left - x, r.right - o.left + x, r.bottom - o.top + y]; }, k = this.rows.length > 1 ? R(this.rank, 44, 0) : [0, 0, 0]; k[2] += Math.min(this.max, this.rows.length) * this.rh + 14; const sc = this.num.parentNode.getBoundingClientRect(); this.box = [k, [0, Math.max(sc.right - o.left, 130) + 26, sc.bottom - o.top + 16]]; }
    hint(s) { this.tip.firstChild.textContent = s || ''; this.tip.classList.toggle('on', !!s); }
    sort(now) { const S = this.G.scores; this.order.sort((a, b) => S[b.i].score - S[a.i].score || a.i - b.i); const M = this.max || 6, mp = this.order.findIndex(r => r.i === this.G.me); this.order.forEach((r, p) => { const me = p === mp, q = me ? Math.min(p, M - 1) : p < M - (mp >= M ? 1 : 0) ? p : -1; if (r.q !== q) { r.q = q; r.el.style.visibility = q < 0 ? 'hidden' : ''; } const y = Math.max(0, q) * (this.rh || 19); if (r.p !== p) { r.p = p; r.el.firstChild.textContent = p + 1; r.el.classList.toggle('top', p === 0); } if (r.y !== y) { r.y = y; r.el.style.transform = 'translateY(' + y + 'px)'; } const v = Math.round(S[r.i].score); if (r.v !== v) { r.v = v; r.el.lastChild.textContent = v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1000 ? Math.round(v / 1000) + 'K' : v; } }); }
    fever(on) { this.el.classList.toggle('fever', on); }
    hurt() { const v = this.vig; v.classList.remove('on'); void v.offsetWidth; v.classList.add('on'); }
    step(dt) {
      const G = this.G, s = G.judge.state; this.sc += (s.score - this.sc) * Math.min(1, dt * 11); if (s.score - this.sc < 40) this.sc = s.score; const v = Math.round(this.sc); if (v !== this.shown) { this.shown = v; this.num.textContent = fmt(v); }
      const q = Math.round(s.heat * 100); if (q !== this.heat) { this.heat = q; this.hb.style.transform = 'scaleX(' + q / 100 + ')'; }
      this.last += dt; if (this.last > .25) { this.last = 0; const p = Math.round(DN.clamp(G.t / G.end, 0, 1) * 1000); if (p !== this.pr) { this.pr = p; this.bar.style.transform = 'scaleX(' + p / 1000 + ')'; } G.scores[G.me].score = s.score; this.sort(); for (const g of this.gl) this.goal(g, s); }
      this.names();
    }
    goal(g, s) { const v = g.q.v; let a = '', st = ''; switch (g.q.k) { case 'combo': a = Math.min(s.best, v) + '/' + v; st = s.best >= v ? 'ok' : ''; break; case 'px': a = Math.min(s.bestPx, v) + '/' + v; st = s.bestPx >= v ? 'ok' : ''; break; case 'perfect': a = Math.min(s.counts.perfect, v) + '/' + v; st = s.counts.perfect >= v ? 'ok' : ''; break; case 'fever': a = Math.min(s.fevers, v) + '/' + v; st = s.fevers >= v ? 'ok' : ''; break; case 'fin': a = Math.min(s.finPerfect, v) + '/' + v; st = s.finPerfect >= v ? 'ok' : ''; break; case 'miss': a = String(s.counts.miss); st = s.counts.miss > v ? 'no' : ''; break; case 'wrong': a = String(s.wrong); st = s.wrong > v ? 'no' : ''; break; case 'beat': st = this.order[0].i === this.G.me && s.score > 0 ? 'ok' : ''; break; case 'grade': a = s.judged ? DN.grade(s.acc, !s.counts.miss && !s.counts.bad) : ''; st = s.judged && DN.GRADES.indexOf(a) <= DN.GRADES.indexOf(v) ? 'ok' : ''; break; } const k = a + st; if (k !== g.s) { g.s = k; g.e.className = st; g.e.lastChild.textContent = a; } }
    names() { const v = this.G.show; if (!this.box || !v || !v.tag || this.tag.length < 2) return; for (let i = 0; i < this.tag.length; i++) { const e = this.tag[i], p = v.tag(i); const on = p && p.visible !== false && p.x > 10 && p.x < this.G.L.W - 10 && p.y > 16 && !this.box.some(b => p.x > b[0] && p.x < b[1] && p.y < b[2]) ? 1 : 0; if (on !== e._o) { e._o = on; e.style.opacity = on; } if (on) { const x = Math.round(p.x); let y = Math.round(p.y); for (let k = 0; k < i; k++) { const f = this.tag[k]; if (f._o && Math.abs(x - f._x) < (e._w + f._w) / 2 + 2 && Math.abs(y - f._y) < 18) { y = f._y - 18; k = -1; } } if (x !== e._x || y !== e._y) { e._x = x; e._y = y; e.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)'; } } } }
    /* the pause menu; acts: [icon, word, class, fn] */
    open(title, acts) { this.menu.replaceChildren(h('div.pl-card', h('h2', title), ...acts.map(a => DN.UI.btn(a[0], a[1], a[3], { cls: a[2] })))); this.menu.hidden = false; this.el.classList.add('shut'); if (document.documentElement.classList.contains('keys')) this.menu.querySelector('button').focus({ preventScroll: true }); }
    shut() { this.menu.hidden = true; this.el.classList.remove('shut'); }
  };
  /* the curtain while a song loads */
  P.curtain = (el, song, mode, lv) => { const c1 = song.col ? song.col[0] : '#ff3d8b', c2 = song.col ? song.col[1] : '#25e0ff', W = DN.WORDS[DN.lang], b = h('i'), say = h('p.say', T('pl_load')), foot = h('div.pl-lf', h('span.bar', b), say), c = h('div.pl-load', { style: { '--c1': c1, '--c2': c2 } }, h('i.a'), h('i.b'), h('div.pl-lt', h('small', DN.name(song.style)), h('h1', DN.name(song.name)), h('p', h('span', W['m_' + mode] || ''), h('span', W['l' + lv] || ''), h('span', h('b.n', String(song.bpm)), ' BPM'))), foot); el.append(c);
    return { el: c, part(k) { b.style.transform = 'scaleX(' + k + ')'; }, off() { c.classList.add('off'); setTimeout(() => c.remove(), 420); }, fail() { return new Promise(ok => { c.classList.add('bad'); say.textContent = T('pl_fail'); const r = h('div.pl-lb', DN.UI.btn('again', T('pl_retry'), () => { r.remove(); c.classList.remove('bad'); say.textContent = T('pl_load'); ok(true); }, { cls: 'hot' }), DN.UI.btn('back', T('pl_loadback'), () => ok(false), {})); foot.append(r); }); } }; };
})();
/* ==== src/app/47-play-input.js ==== */
/* Fingers, mouse and keys. A press counts from the moment the finger came down (event.timeStamp), not from the moment the page got round to it. */
(function () {
  'use strict';
  const P = DN.Play;
  P.Input = class {
    constructor(G, el) { this.G = G; this.el = el; this.keys = new Set(); this.offs = []; this.stat = { n: 0, lag: 0, max: 0 };
      const on = (t, n, f, o) => { t.addEventListener(n, f, o); this.offs.push(() => t.removeEventListener(n, f, o)); }, act = { passive: false }, free = e => e.target.closest && e.target.closest('button,.pl-menu,.pl-load');
      on(el, 'pointerdown', e => { if (free(e)) return; e.preventDefault(); if (e.pointerType !== 'mouse') { P._touched = true; if (!G.touch) G.setTouch(true); } else if (e.button > 1) return; try { if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch (x) { } if (G.live()) { const t = this.time(e); if (!G.call('down', e.pointerId, e.clientX, e.clientY, t, e.pointerType)) G.M.down(e.pointerId, e.clientX, e.clientY, t, e.pointerType); } }, act);
      on(window, 'pointermove', e => { if (G.live()) { const t = this.time(e); if (!G.call('move', e.pointerId, e.clientX, e.clientY, t)) G.M.move(e.pointerId, e.clientX, e.clientY, t, e.pointerType); } }, { passive: true });
      const up = e => { if (G.live()) { const t = this.time(e); if (!G.call('up', e.pointerId, t)) G.M.up(e.pointerId, t); } }; on(window, 'pointerup', up, { passive: true }); on(window, 'pointercancel', up, { passive: true });
      /* the browser must not scroll, zoom, select, open a menu or send late clicks */
      for (const n of ['touchstart', 'touchmove', 'touchend']) on(el, n, e => { if (!free(e) && e.cancelable) e.preventDefault(); }, act); for (const n of ['contextmenu', 'selectstart', 'dragstart', 'gesturestart', 'gesturechange', 'dblclick', 'wheel']) on(el, n, e => { if (e.cancelable) e.preventDefault(); }, act);
      on(window, 'keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return; if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) G.esc(); return; } if (!G.live()) return; if (e.repeat || this.keys.has(e.code)) { if (/^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault(); return; } const t = this.time(e); if (G.call('key', e.code, t, true) || G.M.key(e.code, t, true)) { this.keys.add(e.code); e.preventDefault(); e.stopPropagation(); } }, { capture: true });
      on(window, 'keyup', e => { if (this.keys.delete(e.code) && G.live()) { const t = this.time(e); if (!G.call('key', e.code, t, false)) G.M.key(e.code, t, false); e.preventDefault(); } }, { capture: true });
      on(window, 'blur', () => { this.keys.clear(); if (G.live()) G.M.clear(G.clock()); });
    }
    time(e) { let lag = performance.now() - e.timeStamp; if (!(lag >= 0 && lag < 400)) lag = 0; const s = this.stat; s.n++; s.lag += lag; if (lag > s.max) s.max = lag; return this.G.clock() - lag / 1000; }
    off() { for (const f of this.offs) f(); }
  };
})();
/* ==== src/app/48-play.js ==== */
/* DN.Play.start(): one song from the curtain to the last pose. The clock is DN.Audio.time(); nothing here counts pictures.
   Extra rules, cut-ins and lessons hook in through DN.Play.addons, a list of functions G => add-on or null, asked once for every song. An add-on is an object with any of
     rules()  chart, referee (G.judge) and bots are new      begin()  the count-in starts      step(dt)  every picture, dt = 0 in the pause
     ev(e, s) after an event of the player, s = its state    botEv(i, e)  of a computer player   other(i, d)  news of a friend
     under(g), over(g)  draw on the notes' canvas, below or above the notes      size(L)  the places are new
     down(id, x, y, t, type), move(id, x, y, t), up(id, t), key(code, t, down)  before the mode gets it; true = taken
     pause(on)   finish(r)  the last note is done   leave(res)  over, tidy up
     close(list, me, X)  the players in order: add-ons may sort them again, give a p.place, and put more into the result through X (win: true / false, …)
   A fault in an add-on is written down and the song goes on. Options of start() for lessons: chart(G, aspect) -> chart, clock() -> seconds, silent: 1 (no song), tail: seconds from the last note to the end. */
(function () {
  'use strict';
  const P = DN.Play, A = P.Art, T = DN.T, h = (...a) => DN.UI.h(...a), C = DN.clamp, safe = f => { try { return f(); } catch (e) { console.error(e); } };
  const TIER = { classic: [1, 3, 6], fall: [12, 35, 80], bubble: [8, 25, 55], star: [10, 30, 70] };
  class Game {
    constructor(o, el) {
      this.o = o; this.el = el; this.song = o.song; this.mode = o.mode; this.lv = o.lv | 0; this.cast = o.cast && o.cast.length ? o.cast : [{ id: '', name: '', me: true }]; this.me = Math.max(0, this.cast.findIndex(c => c.me)); this.stage = o.stage || null; this.online = o.online || null; this.spb = 60 / this.song.bpm; this.end = this.song.beats * this.spb;
      this.show = DN.App && DN.App.show; this.t = -9; this.beat = -9; this.now = 0; this.playing = false; this.frozen = false; this.over = false; this.hold = -1e9; this.fx = new P.Fx(); this.scores = this.cast.map(() => ({ score: 0, combo: 0 })); this.auto = !!o.auto || /[?&]auto=1/.test(location.search); this.touch = P.wantTouch(); this.tick = -99; this.lastHit = -9; this.lastMiss = -9; this.fails = 0; this.stuck = 0; this.idle = 0; this.mark = -99;
      this.mod = Object.assign({}, this.stage && this.stage.mod, o.mods); this.cv = h('canvas.pl-c'); el.append(this.cv); this.g = this.cv.getContext('2d'); this.sf = h('div.pl-safe'); el.append(this.sf); this.hud = new P.Hud(this, el); this.size(); this.inp = new P.Input(this, el);
      this.offs = [DN.on('songend', () => { this.songOver = true; }), DN.on('backkey', () => this.esc()), DN.on('songpause', () => { if (this.online) this.sync(); else this.pause(); })];
      const rs = () => { this.size(); clearTimeout(this.rst); this.rst = setTimeout(() => this.size(), 280); }, vis = () => { if (document.hidden) { if (!this.online) this.pause(); else if (this.live()) safe(() => this.M.clear(this.clock())); } }; addEventListener('resize', rs); addEventListener('orientationchange', rs); document.addEventListener('visibilitychange', vis); this.offs.push(() => { removeEventListener('resize', rs); removeEventListener('orientationchange', rs); document.removeEventListener('visibilitychange', vis); });
      this.hud.pause.addEventListener('click', () => { P.sfx('ui'); this.esc(); }); this.ex = o.ex || {}; this.adds = P.addons.map(f => safe(() => f(this))).filter(Boolean);
    }
    /* every add-on that has it; true if one of them says so */
    call(n, a, b, c, d, e) { let r = false; for (const x of this.adds) if (x[n]) try { if (x[n](a, b, c, d, e) === true) r = true; } catch (q) { console.error(q); } return r; }
    setTouch(on) { this.touch = on; this.size(); }
    makeChart() { const a = this.L.field ? this.L.field.w / this.L.field.h : 1, s = this.stage; if (this.o.chart) return this.o.chart(this, a); return s && s.song && s.id && DN.stageChart ? DN.stageChart(s, a) : DN.Chart.make(this.song, this.mode, this.lv, { seed: this.o.seed, aspect: a, mod: this.mod }); }
    size() {
      const W = this.el.clientWidth || innerWidth, H = this.el.clientHeight || innerHeight, s = this.sf ? getComputedStyle(this.sf) : null, n = v => parseFloat(v) || 0, sf = s ? { t: n(s.paddingTop), r: n(s.paddingRight), b: n(s.paddingBottom), l: n(s.paddingLeft) } : { t: 0, r: 0, b: 0, l: 0 }, dpr = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(3.2e6 / (W * H)))); this.idle = 0;   // a big tablet gets a slightly smaller canvas: it would only make heat
      const L = this.L = P.layout(W, H, sf, this.mode, this.touch, this.mod); this.dpr = dpr; if (this.cv.width !== Math.round(W * dpr) || this.cv.height !== Math.round(H * dpr)) { this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); }
      if (this.mode === 'bubble') { if (this.judge) { const a = L.field.w / L.field.h; if (Math.abs(a - this.aspect) > .06) { this.aspect = a; this.chart = this.makeChart(); this.judge.place(this.chart); this.M.N = this.chart.notes; } } if (this.chart) P.fit(L, this.chart.aspect || this.aspect, this.chart.r); }
      if (A.ready) A.build(L, dpr); this.hud.place(L); if (this.adds) this.call('size', L); if (this.show) { safe(() => this.show.resize && this.show.resize()); safe(() => this.show.insets && this.show.insets(L.ins)); }
    }
    rules() { this.fx = new P.Fx(); this.aspect = this.L.field ? this.L.field.w / this.L.field.h : 1; this.chart = this.makeChart(); this.judge = new DN.Judge(this.chart, { onEvent: e => this.ev(e), assist: this.o.assist }); this.M = new P[{ classic: 'Classic', fall: 'Fall', bubble: 'Bubble', star: 'Star' }[this.mode]](this);
      this.bots = this.cast.map((c, i) => { if (!c.bot || !DN.Bot) return null; const b = new DN.Bot(this.chart, typeof c.bot === 'object' ? c.bot.skill : +c.bot || 1, (this.o.seed || '') + ':' + i + ':' + (this.o.rseed || Date.now() % 1e5)); b.onEvent = e => this.botEv(i, e); return b; }); this.scores.forEach(s => { s.score = s.combo = 0; }); this.hud.sc = 0; this.hud.fever(false); this.size(); this.call('rules'); }
    async load(cur) {
      const F = DN.Files, base = F ? F.part() : 0, jobs = []; let done = 0; const add = p => jobs.push(Promise.resolve(p).then(v => { done++; return v; })); this.perf = []; this.dan = [];
      const tm = setInterval(() => { const p = F ? C((F.part() - base) / Math.max(.001, 1 - base), 0, 1) : 1; cur.part(C((done + p * .9) / (jobs.length + .9), 0, 1)); }, 90);
      try {
        add(A.fonts()); if (DN.Audio && !this.o.silent) add(DN.Audio.load(this.song.id)); if (this.show && this.show.scene) add(DN.App.scene ? DN.App.scene(this.o.scene || this.song.scene) : this.show.scene(this.o.scene || this.song.scene)); if (DN.Performer && DN.Performer.load) add(DN.Performer.load());
        const ch = DN.Choreo ? DN.Choreo.make(this.song, this.o.seed || this.song.id) : null; if (DN.Dancer) this.cast.forEach((c, i) => add(DN.Dancer.load(c.id, c.look && c.look.fit).then(a => { if (!this.dan[i]) this.dan[i] = new DN.Dancer(a, c.look); }))); await Promise.all(jobs);
        const me = this.cast.findIndex(c => c.me), left = i => { const k = i === me ? 0 : i > me ? i : i + 1; return k === 1 || k === 3 && this.cast.length > 4; };   // see FORM in gfx/60-show.js
        if (ch && DN.Performer) this.cast.forEach((c, i) => { this.perf[i] = new DN.Performer(left(i) ? DN.Choreo.side(ch) : ch, { style: c.id, fit: c.look && c.look.fit, seed: i + ':' + c.id }); });
        if (this.show && this.show.cast && this.dan.length) { this.cl = this.cast.map((c, i) => ({ dancer: this.dan[i], performer: this.perf[i], name: c.name, me: !!c.me, id: c.id })); if (DN.App) DN.App.castL = this.cl; await this.show.cast(this.cl); if (this.song.col && this.show.colors) this.show.colors(this.song.col[0], this.song.col[1]); this.show.shot && this.show.shot('play'); }
      } finally { clearInterval(tm); }
    }
    modeAll(m) { for (const p of this.perf || []) if (p && p.mode) safe(() => p.mode(m)); }
    /* from the count-in */
    begin() {
      this.cast.forEach((c, i) => this.vfx('fever', i, { on: false })); this.hud.el.classList.remove('fin'); this.rules(); this.over = this.songOver = false; this.fxEnd = 0; this.hold = -1e9; this.tick = -99; this.frozen = false; this.modeAll('ready'); this.danced = false; if (this.show && this.show.shot) safe(() => this.show.shot('play'));
      /* online: online.lead() = seconds from now to the common beat 0 (below 0: it has gone by already) */
      let lead = Math.max(5, Math.ceil(2.5 / this.spb)) * this.spb; if (this.online && this.online.lead) { const v = safe(() => this.online.lead()); if (isFinite(v)) lead = v; } this.lead = lead; this.t = -lead; this.beat = this.t / this.spb; if (DN.Audio && !this.o.silent) DN.Audio.start(this.song.id, { from: Math.max(0, -lead), lead: Math.max(0, lead) }); this.playing = true; this.hud.shut();
      this.hud.hint(P.opt('keys') || this.lv === 0 ? T((this.touch ? 'pl_t' : 'pl_k') + this.mode + (this.L.pad && !this.L.side ? 'L' : '')) : ''); if (this.online && this.online.onstart) safe(() => this.online.onstart()); this.call('begin');
    }
    /* online the song never waits: after a break in the sound it goes on at the place where the others are */
    sync() { const o = this.online; if (!o || !o.lead || this.over || !DN.Audio) return; const v = safe(() => o.lead()); if (isFinite(v)) DN.Audio.start(this.song.id, { from: Math.max(0, -v), lead: Math.max(0, v) }); }
    clock() { return this.o.clock ? this.o.clock() : DN.Audio ? DN.Audio.time() : this.t; }
    live() { return this.playing && !this.frozen && !this.over && !!this.M; }
    /* what the hands do, on its way to the referee */
    press(k, t) { if (t > this.hold - .18) { this.judge.press(k, t); } } release(k, t) { this.judge.release(k, t); }
    jdown(id, x, y, t) { if (t > this.hold - .18) this.judge.down(id, x, y, t); } jmove(id, x, y, t) { this.judge.move(id, x, y, t); } jup(id, t) { this.judge.up(id, t); }
    ev(e) {
      const s = this.judge.state; this.M.ev(e); DN.emit('playev', e); if (this.online && this.online.ev) safe(() => this.online.ev(e, s));
      if (e.type === 'judge') {
        const j = e.j, px = e.px, d = j === 'perfect' || j === 'miss' ? 0 : Math.sign(e.delta), w = this.mode === 'classic' || this.mode === 'fall'; if (w) this.fx.word(j, this.mode === 'classic' ? px : 0, d); const m = this.fx.setCombo(e.combo); P.sfx(j, { vol: this.mode === 'classic' ? .9 : j === 'miss' || j === 'bad' ? .45 : j === 'perfect' ? .26 : .3 }); P.vib(m ? 'big' : j);
        if (m) { P.sfx('combo'); this.vfx('combo', this.me, { n: m, combo: m }); } if (j === 'miss' || j === 'bad') this.hud.hurt(); this.dance(this.me, e, s); this.vfx(j, this.me, { px, combo: e.combo, fin: !!e.fin });
      } else if (e.type === 'fever') { this.hud.fever(e.on); if (e.on) { this.fx.show('fever', 1.25); P.sfx('fever'); P.vib('big'); } this.vfx('fever', this.me, { on: e.on }); }
      else if (e.type === 'end') this.finish(); this.call('ev', e, s);
    }
    vfx(n, i, d) { if (this.show && this.show.fx) safe(() => this.show.fx(n, i, d)); }
    /* a judgement moves the dancer; in the quick modes at most once a beat */
    dance(i, e, s) { const p = this.perf && this.perf[i]; if (!p) return; const q = TIER[this.mode], c = this.mode === 'classic' ? e.px : e.combo, st = this.scores[i], b = this.beat; p.tier = s.fever ? 3 : c >= q[2] ? 3 : c >= q[1] ? 2 : c >= q[0] ? 1 : 0; if (this.mode !== 'classic') { if (e.j === 'miss' ? b - (st.lm === undefined ? -9 : st.lm) < 4 : b - (st.lh === undefined ? -9 : st.lh) < .9) return; if (e.j === 'miss') st.lm = b; else st.lh = b; } if (p.hit) safe(() => p.hit(e.j, b, e.px)); }
    botEv(i, e) { if (e.type === 'judge') { const s = this.bots[i].state, sc = this.scores[i], b = this.beat; sc.score = s.score; sc.combo = s.combo; if (this.mode === 'classic' || (e.j === 'miss' && b - (sc.fm || -9) > 4) || b - (sc.fb || -9) > 2) { if (e.j === 'miss') sc.fm = b; sc.fb = b; this.vfx(e.j, i, { px: e.px, combo: e.combo, bot: true }); } this.dance(i, e, s); } else if (e.type === 'fever') this.vfx('fever', i, { on: e.on, bot: true }); this.call('botEv', i, e); }
    other(i, d) { const s = this.scores[i]; if (!s || i === this.me) return; if (d.score !== undefined) s.score = d.score; if (d.combo !== undefined) s.combo = d.combo; if (d.result) s.result = d.result; if (d.gone) { s.gone = true; this.hud.rows[i].el.classList.add('gone'); } if (d.j) { this.vfx(d.j, i, { px: d.px || 0, combo: s.combo, bot: true }); this.dance(i, { j: d.j, px: d.px || 0, combo: s.combo }, { fever: !!d.fever }); } this.call('other', i, d); }
    /* ---- pause ---- */
    esc() { if (this.over || !this.playing) return; if (!this.hud.menu.hidden) return this.online ? this.hud.shut() : this.resume(); if (this.online) { this.M.clear(this.clock()); return this.hud.open(T('pl_online'), [['play', T('pl_back'), 'hot', () => this.hud.shut()], ['x', T('pl_leave'), '', () => this.leave({ quit: true })]]); } this.pause(); }
    pause() { if (this.frozen || !this.playing || this.over) return; this.frozen = true; const t = this.clock(); this.hold = Math.max(this.hold, t); if (DN.Audio && !this.o.silent) safe(() => DN.Audio.pause()); this.t = t; const J = this.judge; if (J.live && J.fing) { if (this.mode === 'star') { J.fing.length = 0; for (const k of J.live) J.fing.push({ id: 'z' + k.i, x: -9, auto: k.i }); } else for (const f of J.fing) if (J.live.length) f.auto = J.live[0].i; } if (this.M.ptr) this.M.ptr.clear(); if (this.M.on) this.M.on.fill(0); if (this.M.kd) this.M.kd.clear(); this.inp.keys.clear();
      this.hud.open(T('pl_paused'), [['play', T('pl_cont'), 'hot', () => this.resume()], ['again', T('pl_again'), '', () => this.again()], ['x', T('pl_quit'), '', () => this.leave({ quit: true })]]); DN.emit('playpause', true); this.call('pause', true); }
    resume() { if (!this.frozen) return; this.hud.shut(); const lead = Math.max(3, Math.ceil(1.6 / this.spb)) * this.spb; this.count0 = this.hold; if (DN.Audio && !this.o.silent) safe(() => { DN.Audio.unlock && DN.Audio.unlock(); DN.Audio.resume(lead); }); this.frozen = false; this.tick = -99; DN.emit('playpause', false); this.call('pause', false); }
    again() { if (DN.Audio) safe(() => DN.Audio.stop(.05)); this.begin(); }
    /* ---- the end ---- */
    finish() { if (this.fxEnd) return; this.fxEnd = this.now; const r = this.judge.result(); this.fx.show(r.all ? 'all' : r.full ? 'full' : 'end', 2.6); P.sfx('finish'); P.vib('big'); this.vfx('finish', this.me, { full: r.full, all: r.all }); this.fx.setCombo(0); if (this.show && this.show.shot) safe(() => this.show.shot('finish')); const L = this.L; for (let i = 0; i < 4; i++) this.fx.burst(L.W * (.2 + .2 * i), L.H * .4, 16, 520, [0, 1, 5, 6, 7, 8], 1.2, 260); this.hud.el.classList.add('fin'); this.call('finish', r); }
    leave(res) { if (this.gone) return; this.gone = true; this.over = true; this.playing = false; if (DN.Audio) safe(() => DN.Audio.stop(res.quit ? .15 : .9)); cancelAnimationFrame(this.raf); this.call('leave', res); this.inp.off(); for (const f of this.offs) f(); this.el.classList.add('bye'); const el = this.el; setTimeout(() => el.remove(), res.quit ? 0 : 260); P.now = null; this.done(res); }
    close() { if (this.over) return; this.over = true; const me = this.judge.result(), list = this.cast.map((c, i) => { const b = this.bots[i]; let r = i === this.me ? me : null; if (b) { b.update(this.end + 9); r = b.result(); } const s = this.scores[i]; r = r || s.result || { score: s.score }; return Object.assign({ i, id: c.id, name: c.name, me: i === this.me, av: c.av, gone: !!s.gone }, { score: Math.round(r.score || 0), acc: r.acc, grade: r.grade, best: r.best, full: !!r.full, all: !!r.all, counts: r.counts }); }).sort((a, b) => b.score - a.score || (b.me ? 1 : 0) - (a.me ? 1 : 0)); const X = {}; this.call('close', list, me, X); let rk = 0; list.forEach((p, i) => { p.rank = p.place || (i && list[i - 1].score === p.score ? rk : rk = i + 1); }); const mine = list.find(p => p.me); this.leave(Object.assign({}, me, { rank: mine.rank, players: list, win: list.length > 1 && mine.rank === 1, song: this.song.id, mode: this.mode, lv: this.lv, seed: this.o.seed }, X)); }
    /* ---- every picture ---- */
    frame(dt) {
      if (this.gone) return; const S = A.S, L = this.L; if (!this.frozen) { this.now += dt; this.idle = 0; } else if (++this.idle > 8) return;   // in the pause the picture stands: nothing to draw (G.idle = 0 asks for a new one)
      const fdt = this.frozen ? 0 : dt;
      if (this.playing && !this.frozen) { const t0 = this.t; this.t = this.clock(); this.beat = this.t / this.spb; const t = this.t;
        /* the clock stands although the song should run (a call, another app took the sound away): a clean stop instead of a dead picture */
        if (t !== t0 || this.songOver || this.o.clock) this.stuck = 0; else if ((this.stuck += dt) > 2.5) { this.stuck = 0; if (this.online) this.sync(); else { this.pause(); return; } }
        if (t >= this.hold) { if (this.auto) this.M.auto(t); this.judge.update(t); for (const b of this.bots) if (b) b.update(t); }
        if (!this.danced && this.beat >= -.05) { this.danced = true; this.modeAll('dance'); } this.counting(); if (this.fx.count < 0 && this.beat > 1 && this.hud.tip.classList.contains('on') && (this.beat > 14 || this.judge.state.judged || (this.mode === 'classic' && this.judge.state.round >= 0) || (this.mode !== 'classic' && this.M.N[0].at - t < this.spb * 1.5))) this.hud.hint('');
        if (this.fxEnd && this.now - this.fxEnd > (this.o.tail || (this.songOver || t > this.end + .4 ? 2.7 : 4.2))) { this.close(); return; } if (!this.fxEnd && (this.songOver || t > this.end + 1.5)) { this.judge.update(this.end + 5); this.finish(); }
      }
      if (this.show && this.show.frame) { const st = this._st || (this._st = {}); st.t = this.t; st.beat = this.beat; st.song = this.song; st.playing = this.playing && !this.frozen; st.level = DN.Audio && DN.Audio.level ? DN.Audio.level() : null; st.gap = P.opt('eco') ? 1 / 30 : 0; if (!this.noShow) this.show.frame(fdt, st); }
      this.fx.step(fdt); this.M.step(fdt); this.hud.step(fdt); this.call('step', fdt); if (!S) return; const g = this.g, d = this.dpr; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, L.W, L.H); this.fx.under(g); this.call('under', g); if (!this.fxEnd || this.now - this.fxEnd < .3) this.M.draw(g); this.fx.over(g, L, d, this.judge.state.fever); this.call('over', g);
    }
    /* 3, 2, 1 on the beat, at the start and after a pause */
    counting() {
      const b = (this.t - (this.hold > -1e8 ? this.hold : 0)) / this.spb, fx = this.fx; if (b >= 0 || b < -90) { fx.count = -1; return; } const n = Math.floor(-b - 1e-6), first = this.hold < -1e8, k = first ? n > 3 ? 4 : n : n + 1; fx.count = first ? k : Math.min(3, k); fx.cb = first && n > 3 ? Math.min(.5, (-this.lead / this.spb - b) * -1) : 1 - (-b - n); if (!first && n > 2) { fx.count = -1; return; }
      if (n !== this.tick) { this.tick = n; if (first ? n < 4 : true) P.sfx(first && n === 0 ? 'go' : 'count', { vol: .8 }); }
    }
    loop(now) { if (this.gone) return; if (!this.manual && P.opt('eco') && now - this.ln < 12.5) { this.raf = requestAnimationFrame(n => this.loop(n)); return; } /* saving power: a screen with 120 pictures a second gets 60 */ const dt = Math.min(.1, Math.max(0, (now - (this.ln || now)) / 1000)); this.ln = now; if (!this.manual) this.raf = requestAnimationFrame(n => this.loop(n)); else return; try { this.frame(dt); this.fails = 0; } catch (e) { console.error(e); if (++this.fails > 90) this.leave({ quit: true, error: String(e) }); } }
  }
  P.addons = P.addons || []; P.Game = Game; P.wantTouch = () => !!(navigator.maxTouchPoints > 0 && window.matchMedia && matchMedia('(pointer: coarse)').matches);
  P.other = (i, d) => { if (P.now) P.now.other(i, d); };
  P.pause = () => { if (P.now) P.now.pause(); };
  P.start = async o => {
    if (P.now) P.now.leave({ quit: true }); const host = document.getElementById('play') || document.body, el = h('div.playr.m-' + o.mode, { style: { '--c1': o.song.col ? o.song.col[0] : '', '--c2': o.song.col ? o.song.col[1] : '' } }); host.append(el); const G = P.now = new Game(o, el), cur = P.curtain(el, o.song, o.mode, o.lv | 0, o), over = new Promise(ok => { G.done = ok; }), t0 = performance.now(); G.manual = !!o.manual;
    for (;;) { try { await G.load(cur); break; } catch (e) { console.error(e); if (G.gone) return over; if (!await cur.fail()) { G.leave({ quit: true, error: String(e) }); return over; } } }
    if (G.gone) return over; if (!o.manual) /* cur.min: how long the curtain is to be read, cur.go: a promise that ends it earlier (a tap) */ await Promise.race([new Promise(r => setTimeout(r, Math.max(0, (cur.min || 900) - (performance.now() - t0)))), cur.go || new Promise(() => {})]); if (o.online && o.online.ready) await o.online.ready(); if (G.gone) return over; A.build(G.L, G.dpr); G.begin(); try { G.frame(0); } catch (e) { console.error(e); } cur.off(); if (!o.manual) G.raf = requestAnimationFrame(n => G.loop(n)); DN.emit('playstart', G); return over;
  };
})();
/* ==== src/app/49-play-cal.js ==== */
/* DN.Play.calibrate(): hear a click, tap along; the middle of all taps tells how late the sound comes out of the speaker. Resolves with the new value in seconds, or null when nothing was changed. */
(function () {
  'use strict';
  const P = DN.Play, T = DN.T, h = (...a) => DN.UI.h(...a), BPM = 92, NEED = 8;
  /* errs: seconds between a tap and the nearest click -> { ms, spread } ; wraps round half a beat, and one or two wild taps change nothing */
  P.median = (errs, per) => { if (!errs.length) return null; let c = 0, s = 0; for (const e of errs) { c += Math.cos(e / per * 6.283185); s += Math.sin(e / per * 6.283185); } const mid = Math.atan2(s, c) / 6.283185 * per, d = errs.map(e => { let v = e - mid; v -= Math.round(v / per) * per; return v + mid; }).sort((a, b) => a - b), md = a => { const n = a.length; return n & 1 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; }; let m = md(d); const w = Math.max(.03, md(d.map(e => Math.abs(e - m)).sort((a, b) => a - b)) * 3), k = d.filter(e => Math.abs(e - m) <= w); m = md(k); return { v: m, spread: md(k.map(e => Math.abs(e - m)).sort((a, b) => a - b)) * 1.48, used: k.length }; };
  P.calibrate = () => new Promise(done => {
    const Au = DN.Audio, st = DN.Store && DN.Store.s, was = Au ? Au.offset || 0 : 0, per = 60 / BPM; let val = was, errs = [], own = false, shut = false, last = 0;
    const ms = v => Math.round(v * 1000), host = document.getElementById('play') || document.body;
    const num = h('b.n', ''), word = h('p.cw', ''), dots = h('div.cd', h('i.z')), say = h('p.cs', ''), pips = h('div.cp'), save = DN.UI.btn('check', T('cal_save'), () => end(val), { cls: 'hot' }), again = DN.UI.btn('again', T('cal_again'), () => { errs = []; val = was; own = false; show(); }, {});
    for (let i = 0; i < NEED; i++) pips.append(h('i'));
    const pad = h('button.cpad', { 'aria-label': T('cal_tap') }, h('i'), h('i'), h('span', T('cal_tap'))), step = d => { val = DN.clamp(Math.round((val * 1000 + d) / 5) * 5 / 1000, -.6, .6); own = true; show(); };
    const el = h('div.playr.pl-cal', { role: 'dialog', 'aria-label': T('cal_t') }, h('div.cc', h('header', h('h2', T('cal_t')), DN.UI.ib('x', T('cal_x'), () => end(null))), h('p.ct', T('cal_s')), pad, h('div.cr', pips, dots, say), h('div.cf', DN.UI.ib('minus', '-5 ms', () => step(-5)), h('div', num, word), DN.UI.ib('plus', '+5 ms', () => step(5))), h('p.cb', T('cal_bt')), h('div.ca', again, save))); host.append(el);
    const show = () => {
      const n = errs.length, r = n >= 4 ? P.median(errs, per) : null; if (r && !own && n >= NEED) val = Math.round(r.v * 1000) / 1000; const m = ms(val); num.textContent = T('cal_ms', (m > 0 ? '+' : '') + m); word.textContent = m > 4 ? T('cal_late', m) : m < -4 ? T('cal_early', -m) : T('cal_zero'); [...pips.children].forEach((p, i) => p.classList.toggle('on', i < n));
      say.textContent = n < NEED ? T('cal_n', NEED - n) : r.spread < .028 ? T('cal_ok') : T('cal_wide'); say.classList.toggle('ok', n >= NEED && r.spread < .028); save.disabled = !(n >= NEED || own);
      dots.querySelectorAll('b').forEach(b => b.remove()); const mid = r ? r.v : val; errs.slice(-24).forEach((e, i, a) => { let v = e - mid; v -= Math.round(v / per) * per; dots.append(h('b' + (i === a.length - 1 ? '.new' : ''), { style: { left: 50 + DN.clamp(v / .15, -1, 1) * 48 + '%' } })); });
    };
    const tap = ev => { if (ev.cancelable) ev.preventDefault(); if (!Au || !Au.clickTime) return; let lag = performance.now() - ev.timeStamp; if (!(lag >= 0 && lag < 400)) lag = 0; const now = performance.now() - lag; pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); if (now - last > 2500) errs.length < NEED && (errs = []); const first = now - last > 2500; last = now; const t = Au.clickTime() - lag / 1000; if (first || t < per) return; errs.push(t - Math.round(t / per) * per); if (errs.length > 32) errs.shift(); own = false; show(); };
    const key = e => { if (e.repeat) return; if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); return end(null); } if ((e.code === 'Space' || e.code === 'Enter') && !(document.documentElement.classList.contains('keys') && document.activeElement && document.activeElement !== pad && document.activeElement.tagName === 'BUTTON')) { e.preventDefault(); e.stopPropagation(); tap(e); } };
    pad.addEventListener('pointerdown', tap, { passive: false }); pad.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('keydown', key, { capture: true }); const vis = () => { if (!Au) return; if (document.hidden) Au.clickStop(); else if (!shut) Au.clickTrack(BPM); }; document.addEventListener('visibilitychange', vis);
    function end(v) { if (shut) return; shut = true; removeEventListener('keydown', key, { capture: true }); document.removeEventListener('visibilitychange', vis); if (Au) try { Au.clickStop(); } catch (e) { } if (v !== null) { if (Au) Au.offset = v; if (st) { st.off = v; st.cal = 1; DN.Store.save(); } } el.classList.add('bye'); setTimeout(() => { el.remove(); done(v); }, 180); }
    if (Au) try { Au.unlock && Au.unlock(); Au.menu && Au.menu(false); Au.previewStop && Au.previewStop(); Au.clickTrack(BPM); } catch (e) { console.error(e); } show();
  });
})();
/* ==== src/app/70-net-check.js ==== */
/* Rooms: what may come in. Everything from another phone goes through here before it is used: types, ranges, lengths, known names. No page and no 3D needed (dev/online/check.test.js). */
(function () {
  'use strict';
  const DN = globalThis.DN, MAX = 6, MODES = ['classic', 'fall', 'bubble', 'star'], J = ['perfect', 'great', 'good', 'bad', 'miss'], GR = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D'], HEX = /^#[0-9a-f]{6}$/i, ID = /^[\w-]{1,30}$/, TOP = 4e6;
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, int = (v, a, b, d) => Math.round(num(v, a, b, d)), bit = v => v ? 1 : 0;
  const known = (L, id, d) => typeof id === 'string' && (L || []).some(q => q.id === id) ? id : d;
  const K = DN.NetCheck = { MAX, MODES, J, PRE: 'yejudn-v1-', VER: 2, PHRASES: 10, REACTS: 8,
    song: id => typeof id === 'string' ? (DN.SONGS || []).find(s => s.id === id) || null : null,
    /* two pages can only dance together when they know the same songs, dancers and stages, and make the same charts: a change in modes or charts needs a new VER */
    sig() { const s = JSON.stringify([K.VER, (DN.SONGS || []).map(q => [q.id, q.bpm, q.beats]), (DN.DANCERS || []).map(q => q.id), (DN.SCENES || []).map(q => q.id)]); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return K.VER + '.' + h.toString(36); },
    /* a name: no signs that break lines, turn the writing direction or take no room; ten letters */
    name: v => [...String(typeof v === 'string' ? v : '').slice(0, 80).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 10).join('').trim(),
    code: v => typeof v === 'string' && /^[A-Z0-9]{4}$/.test(v) ? v : '',
    look(l) { const q = {}; l = obj(l); if (typeof l.fit === 'string' && ID.test(l.fit)) q.fit = l.fit; for (const p of ['hair', 'top', 'bottom', 'shoes', 'eyes']) if (typeof l[p] === 'string' && HEX.test(l[p])) q[p] = l[p]; q.acc = [...new Set((Array.isArray(l.acc) ? l.acc.slice(0, 20) : []).filter(a => typeof a === 'string' && ID.test(a) && (!DN.ACCS || DN.ACCS.some(x => x.id === a))))].slice(0, 8); return q; },
    person(m) { m = obj(m); return { name: K.name(m.name), av: int(m.av, -1, 63, -1), id: known(DN.DANCERS, m.id, ((DN.DANCERS || [])[0] || { id: '' }).id), look: K.look(m.look), lv: int(m.lv, 0, 2, 0) }; },
    /* what is danced next */
    rules(m) { m = obj(m); return { song: known(DN.SONGS, m.song, ((DN.SONGS || [])[0] || { id: '' }).id), mode: MODES.includes(m.mode) ? m.mode : 'classic', lv: int(m.lv, 0, 2, 0), own: bit(m.own), scene: known(DN.SCENES, m.scene, 'auto'), bots: int(m.bots, 0, MAX - 1, 0), skill: int(m.skill, 0, 5, 1) }; },
    /* one dancer that belongs to the computer: t = in other colours, because somebody else dances with the same one */
    bot(m) { m = obj(m); const id = known(DN.DANCERS, m.id, ''); return id || !(DN.DANCERS || []).length ? { id, t: int(m.t, 0, 3, 0), skill: num(m.skill, 0, 5, 1) } : null; },
    room(m) {
      m = obj(m); const code = K.code(m.code); if (!code || !Array.isArray(m.p)) return null; const p = m.p.slice(0, MAX).map(q => q && typeof q === 'object' ? Object.assign(K.person(q), { on: bit(q.on), rdy: bit(q.rdy), wins: int(q.wins, 0, 9999, 0) }) : null); while (p.length < MAX) p.push(null);
      return Object.assign(K.rules(m), { code, n: int(m.n, 0, 1e6, 0), st: m.st === 'play' ? 'play' : 'room', p, bl: (Array.isArray(m.bl) ? m.bl.slice(0, MAX - 1) : []).map(K.bot).filter(Boolean) });
    },
    /* the call to dance: who stands where. me = which of them this phone is, -1 = only watching */
    go(m) {
      m = obj(m); const s = K.song(m.song); if (!s || !MODES.includes(m.mode) || !Array.isArray(m.list) || !m.list.length || m.list.length > MAX) return null; const n = m.n; if (!Number.isInteger(n) || n < 1 || n > 1e6) return null;
      const list = m.list.map(q => { q = obj(q); const b = q.bot ? K.bot(q.bot) : null; return q.bot && !b ? null : Object.assign(b ? { name: '', av: -1, id: b.id, look: { acc: [] }, lv: int(m.lv, 0, 2, 0) } : K.person(q), { seat: b ? -1 : int(q.seat, 0, MAX - 1, -1), bot: b }); }); if (list.some(q => !q || !q.bot && q.seat < 0)) return null; const seats = list.filter(q => !q.bot).map(q => q.seat); if (new Set(seats).size !== seats.length) return null;
      let me = int(m.me, -1, list.length - 1, -1); if (me >= 0 && list[me].bot) me = -1; const at = typeof m.at === 'number' && m.at > 1e11 && m.at < 1e14 ? m.at : 0;
      return { n, song: s.id, mode: m.mode, lv: int(m.lv, 0, 2, 0), own: bit(m.own), scene: known(DN.SCENES, m.scene, 'auto'), seed: int(m.seed, 0, 1e9, 0), list, me, at, sc: (Array.isArray(m.sc) ? m.sc.slice(0, list.length) : []).map(q => q ? K.score(q) : null) };
    },
    score(m) { if (!m || typeof m !== 'object' || typeof m.s !== 'number' || !isFinite(m.s)) return null; const o = { s: int(m.s, 0, TOP, 0), c: int(m.c, 0, 5000, 0), p: int(m.p, 0, 5000, 0), a: num(m.a, 0, 1, 0), f: bit(m.f) }; if (Number.isInteger(m.j) && m.j >= 0 && m.j < 5) o.j = m.j; return o; },
    result(m) { m = obj(m); if (typeof m.score !== 'number' || !isFinite(m.score)) return null; return { score: int(m.score, 0, TOP, 0), acc: num(m.acc, 0, 1, 0), best: int(m.best, 0, 5000, 0), grade: GR.includes(m.grade) ? m.grade : '', full: bit(m.full), all: bit(m.all), quit: bit(m.quit), gone: bit(m.gone) }; },
    /* the common list at the end: one line for each of the `n` dancers */
    end(m, n) { m = obj(m); if (!Array.isArray(m.list) || m.list.length !== n) return null; const L = m.list.map(K.result); return L.every(Boolean) ? { list: L, win: (Array.isArray(m.win) ? m.win : []).filter(i => Number.isInteger(i) && i >= 0 && i < n).slice(0, n) } : null; },
    chat(m) { m = obj(m); return Number.isInteger(m.k) && m.k >= 0 && m.k < K.PHRASES ? { k: m.k } : Number.isInteger(m.r) && m.r >= 0 && m.r < K.REACTS ? { r: m.r } : null; },
    /* places 1, 2, 2, 4 … for a list of results; gives the numbers in the list, best first */
    order(list) { const o = list.map((r, i) => i).sort((a, b) => list[b].score - list[a].score || a - b), rank = []; o.forEach((i, k) => { rank[i] = k && list[o[k - 1]].score === list[i].score ? rank[o[k - 1]] : k + 1; }); return { o, rank }; },
    /* seconds from the start sign to beat 0: whole beats, at least five and at least 2.5 s (the same as in app/48-play.js) */
    lead: s => { const b = 60 / s.bpm; return Math.max(5, Math.ceil(2.5 / b)) * b; }, len: s => s.beats * 60 / s.bpm,
    /* the other clock, read off [time of the round trip, difference of the clocks, when] : the fastest answer is the most exact one */
    clock(S, t) { let b = null; for (const q of S) if (t - q[2] < 120e3 && (!b || q[0] < b[0])) b = q; return b || S[S.length - 1]; } };
})();
/* ==== src/app/71-net.js ==== */
/* Rooms: the lines between the phones (PeerJS). One page keeps the room (the host), up to five others come in with a code or a link; the host passes everything on.
   Every phone judges its own dancer against its own sound. What goes over the line: who is in the room, the common moment of beat 0, small score news, the result.
   No pages in here: the screens listen to DN.on('net:…'): room (anything changed), say (state of the line), go { go, back }, t0, score { i, o }, result { i, r }, end { list, win }, chat { seat, k | r }, came / left (name), lost { why, race }.
   In the address, for tests: ph=host:port (own signalling server), tk=token, lag=ms and jit=ms (everything goes out later). */
(function () {
  'use strict';
  const K = DN.NetCheck, { MAX, PRE } = K, St = DN.Store, EM = DN.emit, Q = new URLSearchParams(location.search), now = () => performance.timeOrigin + performance.now(), KEY = 'dn_room', AWAY = 45000;
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const rid = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let o = ''; for (let i = 0; i < n; i++) o += a[Math.floor(Math.random() * a.length)]; return o; };
  let token = rd('mh_token', null); if (typeof token !== 'string' || !token) { token = rid(16); wr('mh_token', token); } if (Q.get('tk')) token = Q.get('tk');
  const ICE = [{ urls: 'stun:stun.miwifi.com:3478' }, { urls: 'stun:stun.qq.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }];
  const opts = tk => { const o = { config: { iceServers: ICE, iceCandidatePoolSize: 4 }, debug: 0 }, ph = Q.get('ph'); if (tk) o.token = tk; if (ph) { const [a, b] = ph.split(':'); Object.assign(o, { host: a, port: +b || 9000, path: '/', secure: false, config: { iceServers: [] } }); } return o; };
  const LAG = +Q.get('lag') || 0, JIT = +Q.get('jit') || 0, KA = () => window.KeepAlive;
  const N = DN.Net = { on: 0, host: 0, room: null, seat: -1, peer: null, link: null, links: [], off: 0, rtt: 0, race: null, note: '', bad: false, gen: 0, max: MAX, get token() { return token; } };
  N.time = () => now() + N.off;                         // the host's clock, in ms
  const post = (c, m) => { if (!c || !c.open) return; const go = () => { try { c.send(m); } catch (e) {} }; if (!LAG && !JIT) return go(); const t = now(); c.due = Math.max(c.due || 0, t + LAG + Math.random() * JIT); (c.late = c.late || []).push(go); setTimeout(() => c.late.shift()(), c.due - t); };   // in the order they were sent, as on a real line
  const tell = (m, not) => { if (N.host) { for (const l of N.links) if (l !== not && l.seat >= 0) post(l.c, m); } else post(N.link, m); };
  /* the library for the lines comes only when somebody opens or enters a room */
  let lib = null; const need = () => window.Peer ? Promise.resolve() : lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'net.js?v=' + (DN.NETV || 0); s.onload = () => { KA().onResume(resume); ok(); }; s.onerror = () => { lib = null; no(new Error('loadErr')); }; document.head.appendChild(s); }));
  const say = (k, bad) => { if (N.note === k && N.bad === !!bad) return; N.note = k; N.bad = !!bad; EM('net:say', k); }, hold = () => { try { KA().hold(document.title + ' · ' + N.room.code); } catch (e) {} };
  const mine = () => { const s = St.s, id = s.dancer || ((DN.DANCERS || [])[0] || { id: '' }).id; return K.person({ name: St.name, av: St.av, id, look: s.look[id], lv: s.sel.lv }); };
  /* ---- a page that is loaded again finds its room by this note (only in this tab) ---- */
  const keep = () => { if (!N.on || !N.room) return; let o; if (!N.host) o = { role: 'guest', code: N.room.code, at: Date.now() }; else { const r = N.room, f = N.race; o = { role: 'host', at: Date.now(), ban: [...N.ban], room: Object.assign({}, r, { p: r.p.map(p => p && Object.assign({}, p, { link: null })) }), race: f && { go: f.go, me: f.me, at: f.at, tk: f.tk, sc: f.sc, res: f.res } }; } try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const forget = () => { try { sessionStorage.removeItem(KEY); } catch (e) {} };
  N.kept = () => { try { const o = JSON.parse(sessionStorage.getItem(KEY)); return o && Date.now() - o.at < 15 * 60e3 && (o.role === 'host' ? o.room && K.code(o.room.code) : K.code(o.code)) ? o : null; } catch (e) { return null; } }; N.forget = forget;
  const reset = () => { const p = N.peer; if (p) setTimeout(() => { try { p.destroy(); } catch (e) {} }, 350); clearInterval(N.beat); Object.assign(N, { on: 0, host: 0, room: null, seat: -1, peer: null, link: null, links: [], off: 0, rtt: 0, race: null, note: '', bad: false, gen: N.gen + 1, ban: new Set(), last: null }); forget(); try { KA().release(); } catch (e) {} if (/^#[A-Za-z0-9]{4}$/.test(location.hash)) try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} };
  N.leave = () => { if (!N.on) return; tell({ t: 'bye' }); reset(); };
  N.url = () => location.origin + location.pathname + '#' + N.room.code;
  N.count = () => N.room ? N.room.p.filter(p => p && p.on).length : 0;

  /* ================= host ================= */
  /* the computer's dancers for the empty places: those that nobody has, and when these run out the same ones in other colours */
  const fill = () => { const r = N.room, n = Math.min(r.bots, MAX - r.p.filter(Boolean).length), D = (DN.DANCERS || []).map(d => d.id), taken = r.p.filter(Boolean).map(p => p.id); let L = r.bl.map(b => b.id).filter((id, i, a) => D.includes(id) && !taken.includes(id) && a.indexOf(id) === i); const rest = D.filter(id => !taken.includes(id) && !L.includes(id)); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } L = L.concat(rest).slice(0, n); for (let i = 0; L.length < n; i++) L.push(D.length ? D[i % D.length] : ''); const seen = {}; for (const id of taken) seen[id] = 1; r.bl = L.map((id, i) => { const t = seen[id] || 0; seen[id] = t + 1; return { id, t: Math.min(3, t), skill: DN.clamp(r.skill + [0, .3, -.4, .5, -.7][i], 0, 5) }; }); };
  const pub = () => { const r = N.room; return { code: r.code, n: r.n, st: r.st, song: r.song, mode: r.mode, lv: r.lv, own: r.own, scene: r.scene, bots: r.bots, skill: r.skill, bl: r.bl, p: r.p.map(p => p && { name: p.name, av: p.av, id: p.id, look: p.look, lv: p.lv, on: p.on, rdy: p.rdy, wins: p.wins }) }; };
  const sync = () => { if (N.host) { fill(); tell({ t: 'room', room: pub() }); } keep(); EM('net:room'); };
  N.set = o => { if (!N.host || N.room.st === 'play') return; const r = N.room; Object.assign(r, K.rules(Object.assign({}, r, o))); try { const s = St.s.sel; s.song = r.song; s.mode = r.mode; s.lv = r.lv; s.skill = r.skill; St.save(); wr('mh_dn_room', { bots: r.bots, own: r.own, scene: r.scene }); } catch (e) {} sync(); };
  /* somebody changed the dancer, the clothes, the name or the own difficulty */
  N.redress = () => { if (!N.on || !N.room) return; const m = mine(), p = N.room.p[N.seat]; if (p) Object.assign(p, m); if (N.host) sync(); else { post(N.link, Object.assign({ t: 'set' }, m)); EM('net:room'); } };
  N.ready = v => { const p = N.room && N.room.p[N.seat]; if (!p) return; p.rdy = v ? 1 : 0; if (N.host) sync(); else { post(N.link, { t: 'rdy', v: p.rdy }); EM('net:room'); } };
  N.kick = k => { const p = N.host && k > 0 && N.room.p[k]; if (!p) return; N.ban.add(p.tk); const l = p.link; if (l) { post(l.c, { t: 'kick' }); l.seat = -1; setTimeout(() => { try { l.c.close(); } catch (e) {} }, 400 + LAG); } gonePlayer(p.tk); N.room.p[k] = null; sync(); };
  const gonePlayer = tk => { const f = N.race; if (!f || !f.tk) return; const i = f.tk.indexOf(tk); if (i >= 0 && !f.res[i]) { f.res[i] = Object.assign(last(f, i), { gone: 1 }); told(i, f.res[i]); } };
  const last = (f, i) => { const s = f.sc[i] || { s: 0, a: 0 }; return { score: s.s, acc: s.a, best: 0, grade: '', full: 0, all: 0, quit: 0, gone: 0 }; };
  const gone = l => { const i = N.links.indexOf(l); if (i < 0 || !N.host) return; N.links.splice(i, 1); const p = l.seat >= 0 && N.room.p[l.seat]; if (!p || p.link !== l) return; p.on = 0; p.rdy = 0; p.link = null; p.off = now(); EM('net:left', p.name); sync(); };
  N.open = async was => {
    await need(); reset(); const gen = N.gen, w = was && K.room(was.room) ? was : null, old = rd('mh_dn_room', {}) || {}, s = St.s.sel; N.on = N.host = 1; N.seat = 0;
    if (w) { const r = N.room = K.room(w.room); r.p.forEach((p, i) => { if (p) { p.tk = String((w.room.p[i] || {}).tk || ''); p.link = null; p.on = i ? 0 : 1; p.off = now(); } }); r.p[0] = Object.assign(r.p[0] || { wins: 0 }, mine(), { on: 1, rdy: 0, tk: token }); N.ban = new Set(Array.isArray(w.ban) ? w.ban : []); r.n = Math.max(r.n, w.race ? w.race.go.n : 0);
      const f = w.race, g = f && K.go(Object.assign({}, f.go, { me: f.me, at: f.at, sc: f.sc })); if (g && r.st === 'play' && (!f.at || now() < f.at + K.len(K.song(g.song)) * 1000 + 6000)) N.race = { go: g, me: g.me, at: f.at || 0, t0: now(), tk: f.tk, rdy: new Set(), sc: f.sc, res: f.res }; else r.st = 'room'; }
    else N.room = Object.assign(K.rules({ song: s.song, mode: s.mode, lv: s.lv, skill: s.skill, bots: old.bots, own: old.own, scene: old.scene }), { code: rid(4), n: 0, st: 'room', bl: [], p: [Object.assign(mine(), { on: 1, rdy: 0, wins: 0, tk: token })].concat(Array(MAX - 1).fill(null)) });
    fill(); hold(); keep(); say('conn'); let tries = 0;
    N.dial = () => {
      if (gen !== N.gen) return; const id = PRE + N.room.code, p = N.peer = new Peer(id, opts(KA().token(id)));
      p.on('open', () => { if (p !== N.peer) return; tries = 0; say(''); keep(); EM('net:open'); });
      p.on('connection', c => { const l = { c, seat: -1, tk: '', last: now(), n: 0 }; if (N.links.length > 24) { try { c.close(); } catch (e) {} return; } N.links.push(l); c.on('data', m => { if (gen === N.gen) hostHear(l, m); }); c.on('close', () => { if (gen === N.gen) gone(l); }); c.on('error', () => {}); });
      p.on('disconnected', () => { if (p === N.peer) setTimeout(() => { if (gen === N.gen && p === N.peer && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 1500); });
      p.on('error', e => { if (gen !== N.gen || p !== N.peer) return;
        if (e.type === 'unavailable-id') { try { p.destroy(); } catch (x) {} if (!w && N.count() < 2 && ++tries < 8) { N.room.code = rid(4); EM('net:room'); N.dial(); } else { say('noServer', 1); setTimeout(() => { if (p === N.peer) N.dial(); }, 2500); } }
        else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { say('noServer', 1); setTimeout(() => { if (gen !== N.gen || p !== N.peer) return; if (p.destroyed) N.dial(); else if (p.disconnected) try { p.reconnect(); } catch (x) {} }, 3000); } });
    }; N.dial(); let at = now();
    N.beat = setInterval(() => { const t = now(), slept = t - at > 5000; at = t; const r = N.room; if (slept) { for (const l of N.links) l.last = t; return; } for (const l of N.links.slice()) { l.n = 0; if (t - l.last > (l.seat < 0 ? 20000 : 11000)) { try { l.c.close(); } catch (e) {} gone(l); } }
      let ch = 0; r.p.forEach((p, i) => { if (p && i && !p.on && t - p.off > AWAY && !(N.race && N.race.tk.includes(p.tk))) { r.p[i] = null; ch = 1; } }); if (ch) sync(); tick(); if (N.race && N.race.at) keep(); }, 500);
    await new Promise(ok => { const f = DN.on('net:open', () => { f(); ok(); }); setTimeout(ok, 7000); });
  };
  function hostHear(l, m) {
    if (!m || typeof m !== 'object' || !N.host) return; l.last = now(); if (++l.n > 90) return;          // nobody needs more than that in half a second
    const r = N.room, f = N.race;
    if (m.t === 'hello') {
      if (l.seat >= 0) return; const tk = typeof m.tk === 'string' ? m.tk.slice(0, 40) : ''; if (!tk) return; l.tk = tk; if (m.v !== K.sig()) return post(l.c, { t: 'old' }); if (N.ban.has(tk)) return post(l.c, { t: 'kick' });
      let k = r.p.findIndex(q => q && q.tk === tk); if (k === 0) k = -1; const back = k > 0; if (!back) k = r.p.findIndex((q, i) => i && !q); if (k < 1) k = r.p.findIndex((q, i) => i && !q.on && now() - q.off > 10000 && !(f && f.tk.includes(q.tk))); if (k < 1) return post(l.c, { t: 'full' });
      const was = back ? r.p[k] : null; if (was && was.link && was.link !== l) { const o = was.link; o.seat = -1; try { o.c.close(); } catch (e) {} }
      l.seat = k; r.p[k] = Object.assign(K.person(m), { on: 1, rdy: 0, wins: was ? was.wins : 0, tk, link: l, off: 0 }); fill(); post(l.c, { t: 'welcome', seat: k, h: now(), room: pub() }); if (f) call(l); else if (back && N.last) post(l.c, N.last); sync(); if (!was) EM('net:came', r.p[k].name); return;
    }
    const p = l.seat >= 0 ? r.p[l.seat] : null; if (!p || p.link !== l) return;
    if (m.t === 'ping') { if (typeof m.c === 'number' && isFinite(m.c)) post(l.c, { t: 'pong', c: m.c, h: now() }); }
    else if (m.t === 'set') { Object.assign(p, K.person(m)); sync(); }
    else if (m.t === 'rdy') { p.rdy = m.v ? 1 : 0; sync(); }
    else if (m.t === 'chat') { const c = K.chat(m), t = now(); if (!c || t - (l.ct || 0) < 450) return; l.ct = t; c.seat = l.seat; tell(Object.assign({ t: 'chat' }, c), l); EM('net:chat', c); }
    else if (m.t === 'bye' || m.t === 'brb') { const k = l.seat, n = p.name; if (m.t === 'brb') { gone(l); return; } l.seat = -1; gonePlayer(p.tk); r.p[k] = null; EM('net:left', n); sync(); }
    else if (f && m.n === f.go.n) { const i = f.tk.indexOf(l.tk); if (i < 0) return; if (m.t === 'ready') { f.rdy.add(i); tick(); } else if (m.t === 's') { const o = K.score(m); if (!o || f.res[i]) return; f.sc[i] = o; tell(Object.assign({ t: 's', n: f.go.n, i }, o), l); EM('net:score', { i, o }); } else if (m.t === 'r') { const o = K.result(m.r); if (!o || f.res[i]) return; o.gone = 0; f.res[i] = o; told(i, o, l); tick(); } }
  }
  const told = (i, r, not) => { tell({ t: 'r', n: N.race.go.n, i, r }, not); EM('net:result', { i, r }); };
  const call = l => { const f = N.race; post(l.c, Object.assign({ t: 'go' }, f.go, { me: f.tk.indexOf(l.tk), at: f.at, sc: f.sc })); };
  /* everybody to the stage */
  N.start = () => {
    const r = N.room; if (!N.host || N.race || r.st === 'play') return; fill(); const list = [], tk = [], P = r.p.map((p, i) => [p, i]).filter(q => q[0] && q[0].on); for (const [p, i] of P) { list.push({ seat: i, name: p.name, av: p.av, id: p.id, look: p.look, lv: r.own ? p.lv : r.lv }); tk.push(p.tk); } for (const b of r.bl.slice(0, MAX - list.length)) { list.push({ bot: b }); tk.push(null); }
    r.n++; r.st = 'play'; for (const p of r.p) if (p) p.rdy = 0; const go = K.go({ n: r.n, song: r.song, mode: r.mode, lv: r.lv, own: r.own, scene: r.scene, seed: Math.floor(Math.random() * 1e9), list, me: 0 }); if (!go) { r.st = 'room'; return; }
    N.last = null; N.race = { go, me: 0, at: 0, t0: now(), tk, rdy: new Set(), sc: list.map(() => null), res: list.map(() => null) }; for (const l of N.links) if (l.seat >= 0) call(l); sync(); EM('net:go', { go, back: 0 });
  };
  /* waits for everybody who is loading, then names the moment of beat 0; at the end waits a little for the slow ones */
  const tick = () => { const f = N.race; if (!N.host || !f) return; const on = tk => N.room.p.some(p => p && p.on && p.tk === tk), song = K.song(f.go.song), t = now();
    if (!f.at) { const all = f.tk.every((tk, i) => !tk || f.rdy.has(i) || !on(tk)), here = f.rdy.has(0) || !!f.res[0]; if (all && (here || f.tk.length < 2) || t - f.t0 > (here ? 25000 : 45000)) { f.at = Math.round(t + 500 + 2 * LAG + K.lead(song) * 1000); tell({ t: 't0', n: f.go.n, at: f.at }); keep(); EM('net:t0', f.at); } return; }
    if (f.tk.every((tk, i) => !tk || f.res[i] || !on(tk) && t > f.at + K.len(song) * 1000) || t > f.at + K.len(song) * 1000 + 9000) over(); };
  const over = () => { const f = N.race, r = N.room, list = f.go.list.map((q, i) => { if (q.bot) { const b = N.bot(f.go, i, f.go); b.update(K.len(K.song(f.go.song)) + 9); return K.result(b.result()); } return f.res[i] || Object.assign(last(f, i), { gone: 1 }); }), fit = list.map((x, i) => x.quit || x.gone || !x.score ? -1 : x.score), top = Math.max(...fit), win = top > 0 && list.length > 1 ? fit.map((s, i) => s === top ? i : -1).filter(i => i >= 0) : [];
    for (const i of win) { const p = f.tk[i] && r.p.find(q => q && q.tk === f.tk[i]); if (p) p.wins++; } const m = N.last = { t: 'end', n: f.go.n, list, win }; N.race = null; r.st = 'room'; tell(m); sync(); EM('net:end', { go: f.go, me: f.me, list, win }); };
  /* the same computer dancer on every phone: nothing about it has to be sent */
  N.bot = (go, i) => { const s = K.song(go.song); return new DN.Bot(DN.Chart.make(s, go.mode, go.lv, { seed: s.id, aspect: 1 }), go.list[i].bot.skill, go.seed + ':' + i); };

  /* ================= guest ================= */
  N.join = (code, again) => new Promise(async (ok, no) => {
    try { await need(); } catch (e) { return no(new Error('loadErr')); } reset(); const gen = N.gen; N.on = 1; let ever = 0, fails = 0, heard = now(), bad = 0; const quit = k => { if (gen !== N.gen) return; const race = N.race; reset(); if (ever) EM('net:lost', { why: k, race }); else no(new Error(k)); };
    /* how long it is tried again: a room that one was in for 45 seconds, after loading the page again 20, a new one not at all */
    const more = () => { const t = now(); if (!bad) bad = t; return t - bad < (ever ? AWAY : again ? 20000 : 0); };
    const connect = N.dial = () => {
      if (gen !== N.gen) return; say(ever ? 'again' : 'conn', ever); let p = N.peer; if (p && !p.destroyed && !p.disconnected && p.open) return link(); if (p) try { p.destroy(); } catch (e) {} p = N.peer = new Peer(opts()); setTimeout(() => { if (gen !== N.gen || p !== N.peer || p.open || p.destroyed || p.disconnected) return; if (++fails > 1 && !more()) return quit(ever ? 'lost' : 'noServer'); more(); say('noServer', 1); connect(); }, 9000); p.on('open', () => { if (p === N.peer) link(); });
      p.on('error', e => { if (gen !== N.gen || p !== N.peer) return; if (e.type === 'peer-unavailable') { if (more()) setTimeout(() => { if (p === N.peer) connect(); }, 1500); else quit(ever ? 'lost' : 'notFound'); } else if (++fails > 4 && !more()) quit(ever ? 'lost' : 'noServer'); else { say('noServer', 1); try { p.destroy(); } catch (x) {} setTimeout(() => { if (p === N.peer) connect(); }, 2000); } });
    };
    const link = () => {
      if (gen !== N.gen) return; const was = N.link, c = N.link = N.peer.connect(PRE + code, { reliable: true, serialization: 'json' }), to = setTimeout(() => { if (c !== N.link || c.open || gen !== N.gen) return; if (++fails > 3 && !more()) return quit(ever ? 'lost' : 'noWay'); try { N.peer.destroy(); } catch (e) {} connect(); }, 9000); if (was) try { was.close(); } catch (e) {} if (!c) return;
      c.on('open', () => { clearTimeout(to); if (c !== N.link) return; heard = now(); post(c, Object.assign({ t: 'hello', v: K.sig(), tk: token }, mine())); }); c.on('error', () => {});
      c.on('close', () => { if (c === N.link && gen === N.gen) { say('again', 1); more(); setTimeout(() => { if (c === N.link) connect(); }, 700); } });
      c.on('data', m => { if (gen !== N.gen || c !== N.link || !m || typeof m !== 'object') return; heard = now();
        if (m.t === 'welcome') { const r = K.room(m.room); if (!r) return quit('old'); const first = !ever; ever = 1; fails = bad = 0; N.seat = DN.clamp(m.seat | 0, 1, MAX - 1); N.room = r; if (first && typeof m.h === 'number') N.off = m.h - now(); say(''); hold(); keep(); if (N.race && r.st !== 'play') { const f = N.race; N.race = null; f.lost = 1; EM('net:end', { go: f.go, me: f.me, list: null, win: [] }); } for (let i = 0; i < 10; i++) setTimeout(ping, i * 130); EM('net:room'); ok(); return; }
        if (m.t === 'full' || m.t === 'old' || m.t === 'kick' || m.t === 'bye') return quit({ kick: 'kicked', bye: 'hostGone' }[m.t] || m.t); if (m.t === 'brb') { say('hostAway', 1); more(); c.close(); return; } if (ever) hear(m); });
    };
    const S = N.samp = [], ping = () => { if (gen === N.gen) post(N.link, { t: 'ping', c: now() }); }; N.pings = () => { for (let i = 0; i < 12; i++) setTimeout(ping, i * 90); };
    N.pong = m => { const t = now(), rtt = t - m.c; if (!(rtt >= 0 && rtt < 4000) || typeof m.h !== 'number' || !isFinite(m.h)) return; S.push([rtt, m.h + rtt / 2 - t, t]); if (S.length > 40) S.shift(); const b = K.clock(S, t); N.rtt = b[0]; N.off = b[1]; };
    N.stale = () => now() - heard; let bt = 0; N.beat = setInterval(() => { ping(); if (++bt % 20 === 0) keep(); if (ever && N.link && N.link.open && now() - heard > 9000) { heard = now(); more(); try { N.peer.destroy(); } catch (e) {} connect(); } }, 1500); connect();
  });
  function hear(m) {
    const f = N.race;
    if (m.t === 'pong') N.pong(m); else if (m.t === 'room') { const r = K.room(m.room); if (!r || r.code !== N.room.code) return; const p = N.room.p[N.seat]; if (p && r.p[N.seat]) { const q = r.p[N.seat]; Object.assign(q, { id: p.id, look: p.look, lv: p.lv }); } N.room = r; EM('net:room'); }
    else if (m.t === 'chat') { const c = K.chat(m); if (c && Number.isInteger(m.seat) && m.seat >= 0 && m.seat < MAX) { c.seat = m.seat; EM('net:chat', c); } }
    else if (m.t === 'go') { const go = K.go(m); if (!go) return; if (f && f.go.n === go.n) { if (go.at && !f.at) { f.at = go.at; EM('net:t0', go.at); } go.sc.forEach((o, i) => { if (o && i !== f.me) { f.sc[i] = o; EM('net:score', { i, o }); } }); if (f.rdyd) post(N.link, { t: 'ready', n: go.n }); if (f.me >= 0) { if (f.res[f.me]) post(N.link, { t: 'r', n: go.n, r: f.res[f.me] }); else if (f.sc[f.me]) post(N.link, Object.assign({ t: 's', n: go.n }, f.sc[f.me])); } return; }
      N.pings(); N.race = { go, me: go.me, at: go.at, sc: go.list.map((q, i) => go.sc[i] || null), res: go.list.map(() => null) }; EM('net:go', { go, back: go.at ? 1 : 0 }); }
    else if (f && m.n === f.go.n) { if (m.t === 't0') { if (typeof m.at === 'number' && Math.abs(m.at - N.time()) < 60000) { f.at = m.at; EM('net:t0', m.at); } } else if (m.t === 's' || m.t === 'r') { const i = m.i; if (!Number.isInteger(i) || i < 0 || i >= f.go.list.length || i === f.me) return; if (m.t === 's') { const o = K.score(m); if (o) { f.sc[i] = o; EM('net:score', { i, o }); } } else { const r = K.result(m.r); if (r) { f.res[i] = r; EM('net:result', { i, r }); } } } else if (m.t === 'end') { const e = K.end(m, f.go.list.length); N.race = null; EM('net:end', { go: f.go, me: f.me, list: e && e.list, win: e ? e.win : [] }); } }
  }
  /* ================= the own dancer ================= */
  N.imReady = () => { const f = N.race; if (!f) return; f.rdyd = 1; if (N.host) { f.rdy.add(f.me); tick(); } else post(N.link, { t: 'ready', n: f.go.n }); };
  N.score = o => { const f = N.race; if (!f || f.me < 0 || f.res[f.me]) return; f.sc[f.me] = o; const m = Object.assign({ t: 's', n: f.go.n }, o); if (N.host) { m.i = f.me; tell(m); } else post(N.link, m); };
  N.result = r => { const f = N.race; if (!f || f.me < 0 || f.res[f.me]) return; r = K.result(r); if (!r) return; f.res[f.me] = r; if (N.host) { told(f.me, r); tick(); } else post(N.link, { t: 'r', n: f.go.n, r }); };
  let ct = 0; N.chat = c => { const t = now(); if (!N.on || t - ct < 600) return false; ct = t; c = K.chat(c); if (!c) return false; c.seat = N.seat; tell(Object.assign({ t: 'chat' }, c)); EM('net:chat', c); return true; };
  /* the page was away (another app, a locked phone) */
  function resume(i) { if (!N.on) return; const t = now(); if (N.host) { for (const l of N.links) l.last = t; const p = N.peer; if (i.away < 3000 && !i.online) return; if (!p || p.destroyed || i.frozen > 20000 && !KA().live(p)) { if (p) try { p.destroy(); } catch (e) {} N.dial(); } else if (p.disconnected) try { p.reconnect(); } catch (e) {} } else if (N.room && N.stale() > 6000) { try { N.peer.destroy(); } catch (e) {} N.dial(); } }
  addEventListener('pagehide', () => { if (!N.on || !N.room) return; keep(); tell({ t: 'brb' }); });
  N.sync = sync; N.mine = mine; N.now = now;
})();
/* ==== src/app/72-room-parts.js ==== */
/* Rooms: words, drawn signs, the page that asks (open a room, enter one), inviting, short messages. DN.Rooms.open() from the lobby; an address with #CODE goes straight to the question. */
(function () {
  'use strict';
  DN.words({
    zh: { rm_code: '房间号', rm_open: '开个房间', rm_openS: '把链接发给朋友，最多六个人一起跳', rm_or: '或者', rm_in: '进入', rm_inS: '填朋友给的四位房间号', rm_into: '进入房间 {0}', rm_who: '选个舞者', rm_invite: '邀请', rm_inviteB: '叫朋友来', rm_text: '来跳舞！《霓虹舞步》房间 {0}', rm_copied: '链接复制好了，发给朋友吧', rm_link: '把这个链接发给朋友', rm_conn: '正在连接', rm_cancel: '取消', rm_host: '房主', rm_empty: '空位', rm_off: '掉线了', rm_wins: '{0} 胜', rm_you: '我',
      rm_ready: '准备好了', rm_unready: '再等等', rm_start: '开跳', rm_startN: '{0} / {1} 人已准备', rm_startA: '还有人没准备好', rm_startQ: '{0}还没点准备，现在就开始？', rm_startY: '开始吧', rm_wait: '等房主开始', rm_alone: '还没有别人，先叫朋友来，或者加几个电脑舞者', rm_watch: '他们正在跳，下一首一起来', rm_next: '下一首上场', rm_backin: '回到歌里', rm_backS: '歌还在继续，分数都留着', rm_loadW: '等大家到齐', rm_song: '换首歌', rm_rules: '怎么跳', rm_mode: '玩法', rm_lv: '难度', rm_own: '各选各的难度', rm_ownS: '满分一样，新手也能赢', rm_bots: '电脑舞者', rm_botsN: '{0} 个', rm_none: '不要', rm_scene: '舞台', rm_mylv: '我的难度',
      rm_dress: '舞者和造型', rm_wardrobe: '去衣橱', rm_kick: '请出房间', rm_kickQ: '请{0}离开？这个房间就进不来了。', rm_leaveQ: '离开房间？', rm_leaveH: '你是房主，你一走房间就散了。', rm_leaveS: '用房间号还能再进来。', rm_leave: '离开', rm_stay: '留下', rm_came: '{0}来了', rm_left: '{0}走开了', rm_cal: '校准节拍',
      rm_notFound: '没找到这个房间，看看房间号对不对', rm_full: '房间满了，最多六个人', rm_old: '两边的页面版本不一样，都刷新一下再进', rm_noServer: '联机服务连不上，正在再试', rm_noSrv: '联机服务连不上，过一会儿再试', rm_noWay: '连不上房主的设备，换个网络试试', rm_loadErr: '没加载完，检查一下网络再试', rm_again: '网络断了，正在重连', rm_hostAway: '房主那边断开了，正在等他回来', rm_backon: '重新连上了', rm_hostGone: '房主关了房间', rm_lost: '和房主断开太久，房间没了', rm_kicked: '房主请你离开了房间', rm_solo: '房间没了，把这首跳完吧',
      rm_end: '这首的名次', rm_endN: '第 {0} 名', rm_endW: '你赢了', rm_endT: '并列第一', rm_endV: '{0}赢了', rm_wait2: '还在跳', rm_gone: '中途离开', rm_quit: '没跳完', rm_toroom: '回房间', rm_home: '回首页', rm_say: '说点什么', c_room: '一起跳',
      rm_phr: ['我来啦', '等我一下', '换首歌吧', '这首我熟', '手下留情啊', '跳得真好', '刚才太可惜了', '再来一首', '这首好快', '先走了，下次再跳'], rm_rea: ['喜欢', '太燃了', '鼓掌', '赞', '哈哈', '惊呆', '第一', '哭了'] },
    en: { rm_code: 'Room', rm_open: 'Open a room', rm_openS: 'Send friends the link. Up to six can dance', rm_or: 'or', rm_in: 'Join', rm_inS: 'Type the code your friend sent', rm_into: 'Join room {0}', rm_who: 'Pick a dancer', rm_invite: 'Invite', rm_inviteB: 'Invite friends', rm_text: 'Come and dance with me! Neon Steps, room {0}', rm_copied: 'Link copied. Send it to your friends', rm_link: 'Send this link to your friends', rm_conn: 'Connecting', rm_cancel: 'Cancel', rm_host: 'Host', rm_empty: 'Free', rm_off: 'Offline', rm_wins: '{0} won', rm_you: 'Me',
      rm_ready: 'I am ready', rm_unready: 'Not yet', rm_start: 'Start', rm_startN: '{0} of {1} ready', rm_startA: 'Not everyone is ready', rm_startQ: '{0} did not press ready. Start anyway?', rm_startY: 'Start', rm_wait: 'The host starts', rm_alone: 'Nobody else is here yet. Invite friends, or add computer dancers', rm_watch: 'They are dancing. You join the next song', rm_next: 'You are next', rm_backin: 'Back to the song', rm_backS: 'It is still playing and your score is safe', rm_loadW: 'Waiting for everybody', rm_song: 'Pick a song', rm_rules: 'Rules', rm_mode: 'Mode', rm_lv: 'Level', rm_own: 'Everybody picks a level', rm_ownS: 'Top score is the same, so beginners can win', rm_bots: 'Computer', rm_botsN: '{0} more', rm_none: 'None', rm_scene: 'Stage', rm_mylv: 'My level',
      rm_dress: 'Dancer and look', rm_wardrobe: 'Wardrobe', rm_kick: 'Remove', rm_kickQ: 'Remove {0}? They cannot come back to this room.', rm_leaveQ: 'Leave the room?', rm_leaveH: 'You are the host. The room closes when you go.', rm_leaveS: 'You can come back with the room code.', rm_leave: 'Leave', rm_stay: 'Stay', rm_came: '{0} is here', rm_left: '{0} dropped out', rm_cal: 'Set the beat',
      rm_notFound: 'No such room. Check the code', rm_full: 'This room is full. Six is the most', rm_old: 'The two pages are different versions. Reload both and try again', rm_noServer: 'The connection service does not answer. Trying again', rm_noSrv: 'The connection service does not answer. Try again in a moment', rm_noWay: 'Cannot reach the host. Try another network', rm_loadErr: 'Loading stopped. Check your connection', rm_again: 'Connection lost. Coming back', rm_hostAway: 'The host dropped out. Waiting', rm_backon: 'Connected again', rm_hostGone: 'The host closed the room', rm_lost: 'The host has been away too long. The room is gone', rm_kicked: 'The host removed you from the room', rm_solo: 'The room is gone. Finish your song',
      rm_end: 'Results', rm_endN: 'Place {0}', rm_endW: 'You win', rm_endT: 'Shared first', rm_endV: '{0} wins', rm_wait2: 'Dancing', rm_gone: 'Dropped out', rm_quit: 'Left early', rm_toroom: 'Back to room', rm_home: 'Home', rm_say: 'Say something', c_room: 'Together',
      rm_phr: ['I am here', 'Give me a second', 'Another song?', 'I know this one', 'Go easy on me', 'Great dancing', 'So close', 'One more', 'That was fast', 'Got to go, see you'], rm_rea: ['Love it', 'On fire', 'Applause', 'Thumbs up', 'Haha', 'Wow', 'Number one', 'Crying'] }
  });
  const K = DN.NetCheck, N = DN.Net, UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App, R = DN.Rooms = {};
  /* a page without the 3D picture, to save time in tests */
  if (/[?&]no3d\b/.test(location.search)) DN.Show = DN.Dancer = null;

  /* ---- signs ---- */
  const S = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  R.icon = { link: S('<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3.300-3.300a4.500 4.500 0 0 0-6.400-6.400L12 5.600M14 10a4.500 4.500 0 0 0-6.400 0l-3.300 3.300a4.500 4.500 0 0 0 6.400 6.400l1.300-1.300"/>'), chat: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M5 3h14.500c1.500 0 2.500 1.200 2.300 2.600l-1 8.800c-.2 1.500-1.400 2.600-2.900 2.600H12l-5 4.200c-.7.600-1.600.1-1.500-.8L6 17H4.500C3 17 2 15.800 2.200 14.400l1-9C3.400 4 4 3 5 3zm2.600 5.600 -.2 2.600h2.500l.2-2.600zm4.200 0-.2 2.600h2.500l.2-2.600zm4.200 0-.2 2.600h2.500l.2-2.600z"/></svg>',
    host: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 7.500 7 11.500 12 4l5 7.500 4.500-4-2 12h-15z" fill="#ffe14a" stroke="#150c34" stroke-width="1.800" stroke-linejoin="round"/></svg>', door: S('<path d="M13 4H6v16h7M10 12h11M17 8l4 4-4 4"/>') };
  /* the answers: thick dark edge, two flat colours, one light, leaning like the rest of the page */
  const ink = '#150c34', rx = d => `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" transform="translate(4.500 0) skewX(-8)">${d}</g></svg>`;
  const face = (c, d) => `<rect x="8" y="9" width="48" height="46" rx="17" fill="${c}"/><path d="M15 22c2-5 6-7 11-7" fill="none" stroke="#fff" stroke-width="4.500" opacity=".85"/>${d}`;
  R.react = [
    rx('<path d="M32 55C13 42 6 33 7 22 8 12 21 7 32 19 43 7 56 12 57 22c1 11-6 20-25 33z" fill="#ff3d8b"/><path d="M16 23c0-4 3-6 6-6" fill="none" stroke="#fff" stroke-width="5"/>'),
    rx('<path d="M33 4c4 12 20 18 20 36 0 12-9 20-21 20S11 52 11 41c0-9 6-14 8-21 5 3 7 6 8 11 5-7 8-16 6-27z" fill="#ff7a2e"/><path d="M33 32c2 7 9 10 9 18 0 5-4 8-10 8s-10-4-10-9c0-4 3-6 4-10 3 1 4 3 4 5 2-3 3-7 3-12z" fill="#ffe14a" stroke-width="0"/>'),
    rx('<path d="M24 57 10 40c-3-4 2-8 5-5l4 4-9-15c-2-4 4-7 6-3l8 12-6-16c-1-4 5-6 7-2l7 16-1-12c0-4 6-4 6 0l2 19c1 10-3 17-9 20z" fill="#25e0ff"/><path d="M46 8l-2 8M56 14l-7 6M59 26l-8 1" fill="none" stroke="#ffe14a" stroke-width="5"/>'),
    rx('<path d="M8 29h11v27H8z" fill="#8a6bff"/><path d="M19 30 30 8c6-2 10 3 8 10l-2 7h16c4 0 7 4 6 8l-4 17c-1 4-4 6-8 6H27c-4 0-8-3-8-6z" fill="#ffe14a"/>'),
    rx(face('#ffe14a', '<path d="M17 27l8 4-8 4M47 27l-8 4 8 4" fill="none"/><path d="M19 40h26c0 8-6 12-13 12s-13-4-13-12z" fill="#ff3d8b"/>')),
    rx(face('#25e0ff', '<circle cx="22" cy="28" r="5.500" fill="#fff"/><circle cx="42" cy="28" r="5.500" fill="#fff"/><path d="M22 28h.1M42 28h.1" stroke-width="5"/><ellipse cx="32" cy="44" rx="6" ry="7" fill="#1a1440"/>')),
    rx('<path d="M6 17l13 11L32 8l13 20 13-11-6 36H12z" fill="#ffe14a"/><path d="M14 46h36" fill="none" stroke="#ff3d8b" stroke-width="6"/><circle cx="32" cy="33" r="3.500" fill="#ff3d8b"/>'),
    rx(face('#8a6bff', '<path d="M16 28h9M39 28h9" fill="none"/><path d="M24 45c4-5 12-5 16 0" fill="none"/><path d="M14 33h8v14c0 5-8 5-8 0zM42 33h8v14c0 5-8 5-8 0z" fill="#7df3ff"/>'))];

  /* ---- small helpers for the room's screens ---- */
  R.nm = p => p.name || T('guest'); R.song = () => K.song(N.room.song) || DN.SONGS[0];
  /* the look of somebody else's dancer; bots that dance with an already used one get other colours */
  const TWIN = [null, { hair: '#e9e4ff', top: '#3b2a86', bottom: '#1c1440' }, { hair: '#ffcf4a', top: '#e8345f', bottom: '#2a2636' }, { hair: '#3fd0c9', top: '#f4f1ff', bottom: '#23407a' }];
  R.look = (id, look, t) => { const d = App.dancer(id); return Object.assign({}, d && DN.partsOf(d.id, look && look.fit), look, t ? TWIN[t] : null, { acc: (look && look.acc) || [] }); };
  R.face = (id, look) => { const d = App.dancer(id) || {}, V = DN.Files.ver, n = ['dancer-' + id + '-face.webp', 'ui-face-' + id + '.webp'].find(x => V[x]); return n ? h('span.face', { style: { 'background-image': `url(${DN.Files.url(n)})`, '--c': d.col || 'var(--pink)' }, 'aria-hidden': 'true' }) : App.face(Object.assign({}, d, { parts: Object.assign({}, d.parts, look) })); };
  R.err = e => T(e && e.message === 'noServer' ? 'rm_noSrv' : 'rm_' + (['notFound', 'full', 'old', 'noServer', 'noWay', 'hostGone', 'lost', 'kicked'].includes(e && e.message) ? e.message : 'loadErr'));
  R.stars = (s, lv) => h('span.lvn', { 'aria-label': T('lvN', s.lv[lv]) }, h('i', { html: UI.icon.star }), h('span.n', String(s.lv[lv])));

  /* ---- invite: the phone's own share page, else copy, else show it ---- */
  R.invite = async () => { if (!N.room) return; const u = N.url(), tx = T('rm_text', N.room.code), touch = matchMedia('(pointer: coarse)').matches, show = () => UI.sheet({ title: T('rm_invite'), body: [h('p.say', T('rm_link')), h('input.fld', { value: u, readonly: true, 'aria-label': T('rm_link'), on: { focus: e => e.target.select() } })] }); const copy = async () => { if (await UI.copy(tx + ' ' + u)) UI.note(T('rm_copied')); else show(); }; if (touch && navigator.share) try { await navigator.share({ title: document.title, text: tx, url: u }); } catch (e) { if (!e || e.name !== 'AbortError') copy(); } else copy(); };

  /* ---- short messages: eight signs and ten sentences; everybody reads them in the own language ---- */
  R.talk = () => { const say = c => { if (N.chat(c)) UI.shut(el); }, el = UI.sheet({ cls: 'low rtalk', title: T('rm_say'), body: [h('div.rreact', R.react.map((s, i) => h('button', { 'aria-label': T('rm_rea')[i], html: s, tap: () => say({ r: i }) }))), h('div.rphr', T('rm_phr').map((t, i) => h('button', { tap: () => say({ k: i }) }, t)))] }); };
  R.bubble = c => c.r !== undefined ? h('span.rbub.big', { role: 'img', 'aria-label': T('rm_rea')[c.r], html: R.react[c.r] }) : h('span.rbub', T('rm_phr')[c.k]);

  /* ---- who dances: name and one of the own dancers ---- */
  const cards = pick => { let id = St.s.dancer; const own = App.dancers().filter(d => App.free(d)); if (!own.some(d => d.id === id)) id = own.length ? own[0].id : ''; const box = h('div.dcards.rdan', { role: 'radiogroup', 'aria-label': T('rm_who') }, own.map(d => h('button.dcard', { role: 'radio', 'aria-checked': String(d.id === id), style: { '--c': d.col || 'var(--pink)' }, tap: () => { St.s.dancer = d.id; St.save(); [...box.children].forEach((b, i) => b.setAttribute('aria-checked', String(own[i] === d))); pick(d.id); } }, R.face(d.id, St.s.look[d.id]), h('b', DN.name(d.name))))); if (St.s.dancer !== id) { St.s.dancer = id; St.save(); } return box; };
  const nameF = () => { const f = h('input.fld', { value: St.name, placeholder: T('nameP'), maxlength: '10', 'aria-label': T('name'), autocomplete: 'nickname', enterkeyhint: 'done', on: { input: () => { St.name = f.value; }, keydown: e => { if (e.key === 'Enter') { e.preventDefault(); f.blur(); } } } }); return h('label.rfl', h('span.lab', T('name')), f); };
  R.dress = () => UI.sheet({ title: T('rm_dress'), body: [nameF(), cards(() => N.redress())], foot: [UI.btn('wear', T('rm_wardrobe'), () => App.go('wardrobe')), UI.btn('check', T('done'), () => UI.shut(), { cls: 'hot' })], onshut: () => N.redress() });

  /* ---- the page that asks ---- */
  let asking = null; R.busy = () => N.on || !!asking;
  R.ask = code => {
    if (asking) UI.shut(asking); if (N.on) return; code = code || ''; const err = h('p.rerr', { role: 'alert', hidden: true }), wait = h('p.rwait', { hidden: true }, h('i.rspin'), h('span', T('rm_conn'))); let busy = 0, ends = 0;
    const cd = h('input.fld.rcd', { maxlength: '4', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'ABCD', value: code, 'aria-label': T('rm_code'), on: { input: () => { cd.value = cd.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); jb.disabled = cd.value.length < 4; }, keydown: e => { if (e.key === 'Enter' && cd.value.length === 4) { e.preventDefault(); enter(); } } } });
    const run = async f => { if (busy) return; const my = busy = ++ends; err.hidden = true; wait.hidden = false; el.classList.add('wait'); St.s.seen.hello = 1; St.save(); try { await f(); if (my !== busy) return; busy = 0; UI.shut(el); App.go('room'); } catch (e) { if (my !== busy) return; console.log('room', e && e.message); busy = 0; err.textContent = R.err(e); err.hidden = false; } wait.hidden = true; el.classList.remove('wait'); };
    const enter = () => run(() => N.join(cd.value)), jb = UI.btn('door', T('rm_in'), enter, { cls: code ? 'hot big' : 'cy', off: code.length < 4, snd: 'go' }); jb.insertAdjacentHTML('afterbegin', R.icon.door); const ob = UI.btn('pals', T('rm_open'), () => run(() => N.open()), { cls: code ? 'sm' : 'hot', snd: 'go' });
    const el = asking = UI.sheet({ cls: 'rask', title: code ? T('rm_into', code) : T('friends'), body: [nameF(), h('div.rfl', h('span.lab', T('rm_who')), cards(id => { if (App.cur === 'home') App.solo({ id }); })), err, wait, code ? h('div.rbig', jb) : [h('div.rtwo', h('div', ob, h('p.sub', T('rm_openS'))), h('div', h('div.rjn', cd, jb), h('p.sub', T('rm_inS'))))]], onshut: () => { asking = null; if (busy) { busy = 0; if (N.on) N.leave(); } if (code && !N.on && location.hash) try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} if (!N.on && !St.s.seen.hello && App.cur === 'home') setTimeout(() => App.hello(), 350); } }); if (code) jb.dataset.first = 1; return el;
  };
  R.open = () => { if (N.on) App.go('room'); else R.ask(''); };

  /* ---- ways into a room without the lobby: the link, and a page that was loaded again ---- */
  const hash = () => { const m = /^#([A-Za-z0-9]{4})$/.exec(location.hash); return m ? m[1].toUpperCase() : ''; };
  const hello = App.hello; App.hello = () => R.busy() || hash() || N.kept() ? undefined : hello();
  DN.on('ready', async () => { const k = N.kept(), c = hash();
    if (k && (!c || c === (k.role === 'host' ? k.room.code : k.code))) { UI.note(T('rm_conn'), 6000); try { await (k.role === 'host' ? N.open(k) : N.join(k.code, true)); if (N.on) App.go('room'); return; } catch (e) { UI.note(R.err(e), 4000); N.forget(); if (e.message !== 'notFound') R.ask(k.code || ''); return; } }
    if (c) R.ask(c); });
  addEventListener('hashchange', () => { const c = hash(); if (c && !N.on && !App.playing) R.ask(c); });
})();
/* ==== src/app/73-room.js ==== */
/* The room: everybody's dancers stand together on the stage, below them the six places, the song and how it is danced. While a song runs without this phone (came late, left early, page loaded again) the same screen shows the others dancing, with sound and the scores. */
(function () {
  'use strict';
  const K = DN.NetCheck, N = DN.Net, R = DN.Rooms, UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App, C = DN.clamp, safe = f => { try { return f(); } catch (e) { console.error(e); } };
  let el = null, E = {}, offs = [], raf = 0, tm = 0, job = 0, heard = '', lines = [];
  const show = () => App.show, running = () => N.race && !App.playing;

  /* ---- who stands on the stage: in the room everybody (this phone's dancer first), during a song those who dance ---- */
  const wanted = () => { const r = N.room, f = N.race; if (f) return f.go.list.map((q, i) => ({ k: 'g' + f.go.n + '.' + i, id: q.id, look: R.look(q.id, q.look, q.bot && q.bot.t), name: q.bot ? DN.name(App.dancer(q.id).name) : R.nm(q), me: i === f.me, i, seat: q.seat }));
    const L = r.p.map((p, i) => p && { k: 's' + i, id: p.id, look: R.look(p.id, p.look), name: R.nm(p), me: i === N.seat, seat: i }).filter(Boolean).sort((a, b) => b.me - a.me || a.seat - b.seat); return L.concat(r.bl.map((b, i) => ({ k: 'b' + i, id: b.id, look: R.look(b.id, null, b.t), name: DN.name(App.dancer(b.id).name), me: false, seat: -1 }))); };
  const stage = async () => {
    const my = ++job, W = wanted(), key = W.map(w => w.k + w.id + JSON.stringify(w.look) + w.me).join('|'); if (App.castKind === 'room' && R.key === key) { W.forEach((w, i) => { const c = (App.castL || [])[i]; if (c) c.name = w.name; }); return tags(W); }
    if (!DN.Dancer || !show()) { R.key = key; App.castL = App.castL || []; App.castKind = 'room'; return tags(W); } const old = App.castKind === 'room' ? (App.castL || []).slice() : [], fresh = [], L = [], song = N.race ? K.song(N.race.go.song) : R.song(); if (DN.Motion && DN.Motion.load) try { await DN.Motion.load(); } catch (e) { console.error(e); } if (my !== job || App.cur !== 'room' || App.playing) return;
    for (const w of W) { const o = old.find(c => c.rk === w.k && c.id === w.id && !L.includes(c)); if (o) { L.push(o); continue; } let c = null; try { c = await App.make(w.id, w.look, { me: w.me, name: w.name, song, seed: w.k }); } catch (e) { console.error(e); } if (c) { c.rk = w.k; c.nu = 1; fresh.push(c); } L.push(c); if (my !== job || App.cur !== 'room' || App.playing) { for (const q of fresh) safe(() => q.dancer.dispose && q.dancer.dispose()); return; } }
    const ok = L.map((c, i) => c && Object.assign(c, { name: W[i].name, me: W[i].me })).filter(Boolean); if (App.castKind !== 'room') App.drop(); else for (const c of old) if (!ok.includes(c)) safe(() => c.dancer.dispose && c.dancer.dispose());
    ok.forEach((c, i) => { const w = W[L.indexOf(c)]; if (!c.nu && c.dancer.look) safe(() => c.dancer.look(w.look)); if (c.performer && c.performer.mode && (c.nu || N.race)) safe(() => c.performer.mode(N.race ? 'dance' : 'greet')); if (St.s.opts.q >= 0 && c.dancer.quality) c.dancer.quality(St.s.opts.q); c.nu = 0; });
    App.castL = ok; App.mine = null; App.castKind = 'room'; R.key = key; try { await show().cast(ok); } catch (e) { console.error(e); } if (App.castL !== ok || App.cur !== 'room' || App.playing) return; safe(() => show().shot(N.race ? 'play' : 'lobby', { side: 0 })); App.fit(); tags(W);
  };
  /* names over the heads, with what they say */
  const tags = W => { if (!E.tags) return; lines = W.map(w => { const p = N.room.p[w.seat]; return { w, e: h('div.rtag' + (w.me ? '.me' : ''), h('b', w.name)) }; }); E.tags.replaceChildren(...lines.map(l => l.e)); };
  const place = () => { raf = requestAnimationFrame(place); const v = show(); if (!v || !v.tag || !E.tags || App.playing) return; const b = E.tags.getBoundingClientRect(), S = []; lines.forEach((l, i) => { const p = v.tag(i), on = !!(p && p.visible && lines.length === (App.castL || []).length); if (on !== l.on) { l.on = on; l.e.classList.toggle('on', on); } if (!on) return; if (!l.w2) l.w2 = l.e.firstChild.offsetWidth / 2 + 3; S.push({ l, x: C(p.x - b.left, l.w2, b.width - l.w2), y: Math.max(p.y - b.top, 18) }); });
    /* names that would lie on each other go one line up */
    S.sort((p, q) => q.y - p.y); S.forEach((p, i) => { for (let n = 0; n < 5; n++) { const q = S.slice(0, i).find(o => Math.abs(o.x - p.x) < o.l.w2 + p.l.w2 && Math.abs(o.y - p.y) < 16); if (!q) break; p.y = q.y - 16.5; } p.l.y = p.l.y === undefined || Math.abs(p.l.y - p.y) > 60 ? p.y : p.l.y + (p.y - p.l.y) * .25; p.l.e.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.l.y)}px) translate(-50%,-100%)`; }); };
  const said = c => { if (!el) return; const l = lines.find(q => q.w.seat === c.seat && q.on), at = l ? l.e : E.seats && E.seats.children[c.seat]; if (!at) return; const o = at.querySelector('.rbub'); if (o) o.remove(); const b = R.bubble(c); at.append(b); DN.snd(c.r !== undefined ? 'pick' : 'open', { vol: .6 }); setTimeout(() => b.remove(), c.r !== undefined ? 2600 : 3800); };

  /* ---- the six places ---- */
  const seats = () => {
    const r = N.room, bots = r.bl.slice(); E.seats.replaceChildren(...r.p.map((p, i) => {
      if (!p) { const b = bots.shift(); return b ? h('div.rseat.bot', { 'aria-label': DN.name(App.dancer(b.id).name) }, R.face(b.id, R.look(b.id, null, b.t)), h('span.rsg', { html: UI.icon.bot }), h('b', DN.name(App.dancer(b.id).name))) : h('button.rseat.free0', { 'aria-label': T('rm_invite'), tap: R.invite }, h('i', { html: UI.icon.plus }), h('b', T('rm_empty'))); }
      const me = i === N.seat, can = N.host && !me, nm = R.nm(p), stt = !p.on ? T('rm_off') : i === 0 ? T('rm_host') : p.rdy ? T('rm_ready') : '';
      return h((me || can ? 'button' : 'div') + '.rseat' + (me ? '.me' : '') + (p.on ? '' : '.off') + (p.rdy && p.on ? '.rdy' : ''), { 'aria-label': [nm, stt].filter(Boolean).join(', '), tap: me ? R.dress : can ? () => person(i) : undefined }, R.face(p.id, p.look), i === 0 ? h('span.rsg.host', { html: R.icon.host }) : null, p.rdy && p.on ? h('span.rsg.ok', { html: UI.icon.check }) : null, p.on ? null : h('i.rspin'), p.wins ? h('em', { 'aria-label': T('rm_wins', p.wins) }, h('i', { html: UI.icon.cup }), h('span.n', String(p.wins))) : null, h('b', nm)); }));
  };
  const person = i => { const p = N.room.p[i]; if (!p) return; UI.ask(R.nm(p), T('rm_kickQ', R.nm(p)), T('rm_kick')).then(y => { if (y && N.room && N.room.p[i] && N.room.p[i].tk === p.tk) N.kick(i); }); };

  /* ---- the song and the rules ---- */
  const songs = () => { const r = N.room, x = UI.sheet({ title: T('rm_song'), cls: 'wide', body: h('div.rsongs', DN.SONGS.map(s => h('button.rsg1', { 'aria-pressed': String(s.id === r.song), style: { '--c1': s.col[0], '--c2': s.col[1] }, tap: () => { N.set({ song: s.id }); UI.shut(x); } }, h('span.slv', { html: DN.Pics.sleeve(s) }), h('span.rst', h('b', DN.name(s.name)), h('small', DN.name(s.style)), h('small', T('bpm', s.bpm), R.stars(s, r.lv))))) ) }); const at = x.querySelector('[aria-pressed=true]'); if (at) requestAnimationFrame(() => at.scrollIntoView({ block: 'center' })); };
  const levels = (at, set) => h('div.lvs', { role: 'group', 'aria-label': T('rm_lv') }, [0, 1, 2].map(i => h('button.lv.lv' + i, { 'aria-pressed': String(i === at), tap: e => { [...e.currentTarget.parentNode.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); set(i); } }, h('b', T('l' + i)), R.stars(R.song(), i))));
  const rules = () => { const r = N.room, one = (L, i) => [...L.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))), max = K.MAX - r.p.filter(Boolean).length, sc = (DN.SCENES || []).filter(q => !q.cost || St.has('s:' + q.id) || DN.cheat);
    const modes = h('div.modes', { role: 'group', 'aria-label': T('rm_mode') }, K.MODES.map((m, i) => h('button.mode', { 'aria-pressed': String(m === r.mode), tap: e => { N.set({ mode: m }); App.met(m); St.save(); const nw = e.currentTarget.querySelector('.newm'); if (nw) nw.remove(); one(modes, i); } }, h('span.mp', { html: DN.Pics.mode(m) }), h('b', T('m_' + m)), App.newMark(m))));
    const sk = h('div.skills', { role: 'group', 'aria-label': T('skill') }, T('skills').map((t, i) => h('button', { 'aria-pressed': String(i === r.skill), tap: () => { N.set({ skill: i }); one(sk, i); } }, h('span.meter', { style: { '--k': (i + 1) / 6 } }), h('b', t)))), dim = () => { sk.inert = !N.room.bots; sk.classList.toggle('dimmed', !N.room.bots); };
    const scen = sc.length > 1 ? h('div.scards', { role: 'group', 'aria-label': T('rm_scene') }, [{ id: 'auto' }, ...sc].map((q, i) => h('button.scard', { 'aria-pressed': String(q.id === r.scene), tap: () => { N.set({ scene: q.id }); one(scen, i); } }, q.name ? App.scenePic(q) : h('span.sp.auto', { html: UI.icon.note }), h('b', q.name ? DN.name(q.name) : T('sceneAuto'))))) : null;
    UI.sheet({ title: T('rm_rules'), cls: 'wide rrules', body: h('div.rcols', h('div', h('span.lab', T('rm_mode')), modes, h('span.lab', T('rm_lv')), levels(r.lv, v => N.set({ lv: v })), h('div.row.rown', h('span.rt', h('b', T('rm_own')), h('small', T('rm_ownS'))), UI.sw(r.own, v => N.set({ own: v ? 1 : 0 }), T('rm_own')))), h('div', max > 0 ? [h('span.lab', T('rm_bots')), UI.seg([[0, T('rm_none')], ...Array.from({ length: max }, (_, i) => [i + 1, String(i + 1)])], Math.min(r.bots, max), v => { N.set({ bots: v }); dim(); }, T('rm_bots')), sk] : null, scen ? [h('span.lab', T('rm_scene')), scen] : null)), foot: UI.btn('check', T('done'), () => UI.shut(), { cls: 'hot' }) }); dim(); };
  const myLevel = () => { const x = UI.sheet({ title: T('rm_mylv'), body: levels(St.s.sel.lv, v => { St.s.sel.lv = v; St.save(); N.redress(); UI.shut(x); }) }); };
  const setBox = () => {
    const r = N.room, f = N.race, s = f ? K.song(f.go.song) : R.song(), H = N.host && !f, mode = f ? f.go.mode : r.mode, own = r.own && !f, lv = own ? (r.p[N.seat] || {}).lv | 0 : f ? f.go.lv : r.lv, q = (DN.SCENES || []).find(x => x.id === r.scene);
    const opt = (ic, name, val, tap, x) => h((tap ? 'button' : 'div') + '.opt', { tap, 'aria-label': name + ' ' + val }, h('i', { html: UI.icon[ic] }), h('span', h('small', name), h('b', val, x || null)));
    E.song.replaceChildren(h((H ? 'button' : 'div') + '.rsong', { tap: H ? songs : undefined, 'aria-label': H ? T('rm_song') + ', ' + DN.name(s.name) : undefined, style: { '--c1': s.col[0], '--c2': s.col[1] } }, h('span.disc', { html: DN.Pics.disc(s) }), h('span.slv', { html: DN.Pics.sleeve(s) }), h('span.rst', h('b', DN.name(s.name)), h('small', DN.name(s.style)), h('small', T('bpm', s.bpm))), H ? h('i.rgo1', { html: UI.icon.fwd }) : null));
    E.opts.replaceChildren(opt('note', T('rm_mode'), T('m_' + mode), H ? rules : undefined), opt('star', own ? T('rm_mylv') : T('rm_lv'), T('l' + lv), own && !N.host ? myLevel : H ? (own ? () => { const x = UI.sheet({ title: T('rm_mylv'), body: levels(St.s.sel.lv, v => { St.s.sel.lv = v; St.save(); N.redress(); UI.shut(x); }) }); } : rules) : undefined, h('em.n', ' ' + s.lv[lv])), opt('bot', T('rm_bots'), r.bl.length ? r.bl.length + ' · ' + T('skills')[r.skill] : T('rm_none'), H ? rules : undefined), (DN.SCENES || []).length > 1 ? opt('scene', T('rm_scene'), q ? DN.name(q.name) : T('sceneAuto'), H ? rules : undefined) : '');
  };
  /* ---- the one big button ---- */
  const start = async () => { const r = N.room, late = r.p.filter((p, i) => p && i && p.on && !p.rdy); await App.howto(r.mode); if (!N.host || N.race) return; if (late.length && !await UI.ask(T('rm_startA'), T('rm_startQ', late.map(R.nm).join(DN.lang === 'zh' ? '、' : ', ')), T('rm_startY'))) return; if (N.on && !N.race) N.start(); };
  const go = () => {
    const r = N.room, f = N.race, me = r.p[N.seat], n = r.p.filter(p => p && p.on).length, all = n + r.bl.length, ready = r.p.filter((p, i) => p && i && p.on && p.rdy).length; let w, sub = '', tap = null, cls = 'hot', ic = 'play', snd = 'go';
    if (f && f.me >= 0 && !f.res[f.me]) { w = 'rm_backin'; sub = T('rm_backS'); tap = () => R.dance(f); } else if (f) { w = 'rm_next'; sub = ''; cls = ''; ic = 'note'; } else if (N.host) { if (all < 2) { w = 'rm_inviteB'; ic = 'pals'; tap = R.invite; } else { w = 'rm_start'; tap = start; if (n > 1) sub = T('rm_startN', ready, n - 1); } }
    else if (me && me.rdy) { w = 'rm_unready'; sub = T('rm_wait'); cls = ''; ic = 'x'; snd = 'back'; tap = () => N.ready(0); } else { w = 'rm_ready'; ic = 'check'; tap = async () => { await App.howto(r.mode); if (N.on && !N.race) N.ready(1); }; }
    const key = [w, sub, cls, !!tap].join('|'); if (E.go.key === key) return; const had = E.go.contains(document.activeElement); E.go.key = key; const b = UI.btn(ic, T(w), tap || (() => {}), { cls: 'big ' + cls, off: !tap, snd }); b.dataset.first = 1; if (sub) { b.classList.add('two'); b.append(h('small', sub)); } E.go.replaceChildren(b); if (had) b.focus({ preventScroll: true });
  };
  const msg = () => { const r = N.room, t = N.note === 'conn' ? T('rm_conn') : N.bad && N.note ? T('rm_' + N.note) : N.race ? (N.race.me < 0 || N.race.res[N.race.me] ? T('rm_watch') : '') : N.host && r.p.filter(Boolean).length < 2 && !r.bl.length ? T('rm_alone') : ''; if (E.msg.textContent !== t) { E.msg.textContent = t; E.msg.hidden = !t; } E.msg.classList.toggle('bad', !!N.bad); };
  /* ---- the scores while others dance ---- */
  const ranks = () => { const f = N.race; E.live.hidden = !f; if (!f) return; const S = f.go.list.map((q, i) => ({ score: f.bots && f.bots[i] ? f.bots[i].state.score : f.res[i] ? f.res[i].score : f.sc[i] ? f.sc[i].s : 0 })), { o, rank } = K.order(S), t = f.at ? C((N.time() - f.at) / 1000 / K.len(K.song(f.go.song)), 0, 1) : 0; E.bar.style.transform = `scaleX(${t.toFixed(3)})`; E.rank.replaceChildren(...o.map(i => { const q = f.go.list[i], r = f.res[i]; return h('li' + (i === f.me ? '.me' : ''), h('span.n.pos', String(rank[i])), h('b', q.bot ? DN.name(App.dancer(q.id).name) : R.nm(q)), r && (r.gone || r.quit) ? h('small', T(r.quit ? 'rm_quit' : 'rm_gone')) : null, h('span.n', DN.fmt(S[i].score))); })); };
  const watch = () => { const f = N.race, A = DN.Audio, s = K.song(f.go.song); if (f.bots) return; f.bots = f.go.list.map((q, i) => q.bot ? safe(() => { const b = N.bot(f.go, i), k = App.castL; b.onEvent = e => { if (e.type === 'judge') hit(i, e.j, e.px); }; return b; }) : null);
    if (A) { safe(() => A.previewStop && A.previewStop()); safe(() => A.menu && A.menu(false)); Promise.resolve(A.load(s.id)).then(() => { const go = () => { if (N.race !== f || App.playing || App.cur !== 'room') return; if (!f.at) return setTimeout(go, 150); const t = (N.time() - f.at) / 1000; if (t < K.len(s) - 3) { f.snd = 1; safe(() => t > -1 ? A.start(s.id, { from: t + 1, lead: 1 }) : A.start(s.id, { from: 0, lead: -t })); } }; go(); }).catch(() => {}); } };
  const hit = (i, j, px) => { if (!App.castL || App.castKind !== 'room' || App.playing) return; const c = App.castL[i]; if (c && c.performer && c.performer.hit) safe(() => c.performer.hit(j, App.beat(), px)); if (show() && show().fx && (px === 1 || px % 4 === 0 || j === 'miss')) safe(() => show().fx(j, i, { px, bot: true })); };
  /* the song of the room is played softly, so that everybody hears what comes */
  const listen = () => { const r = N.room, s = R.song(); App.moveTo(N.race ? K.song(N.race.go.song) : s); App.scene(r.scene !== 'auto' ? r.scene : s.scene); if (N.race || heard === s.id) return; heard = s.id; clearTimeout(tm); tm = setTimeout(() => { if (App.cur !== 'room' || App.playing || N.race || !DN.Audio) return; safe(() => DN.Audio.menu && DN.Audio.menu(false)); safe(() => DN.Audio.preview && DN.Audio.preview(s.id)); }, 420); };
  const draw = () => { if (!el || !N.on || !N.room || App.playing) return; if (N.race) watch(); el.classList.toggle('live', !!N.race); E.code.textContent = N.room.code; seats(); setBox(); go(); msg(); ranks(); listen(); stage(); };

  App.screens.room = { shot: 'lobby', back: () => leave(),
    enter(e) {
      if (!N.on || !N.room) { setTimeout(() => App.go('home', { back: 1 }), 0); return; } el = e; heard = ''; R.key = '';
      E = { code: h('b.n'), msg: h('p.rmsg', { role: 'status', hidden: true }), tags: h('div.rtags'), seats: h('div.rseats'), song: h('div.rsngb'), opts: h('div.opts.ropts'), go: h('div.rgob'), rank: h('ol.rank'), bar: h('i') }; E.live = h('div.rlive', { hidden: true }, h('div.rbar', E.bar), E.rank);
      const say = UI.ib('x', T('rm_say'), R.talk, { cls: 'rsay' }); say.innerHTML = R.icon.chat; const inv = UI.btn(null, T('rm_invite'), R.invite, { cls: 'sm cy rinv' }); inv.insertAdjacentHTML('afterbegin', R.icon.link);
      const cal = DN.Play && DN.Play.calibrate && !St.s.cal ? h('button.chip.rcal', { tap: async () => { await App.calibrate(); heard = ''; if (App.cur === 'room') { if (St.s.cal && el) { const q = el.querySelector('.rcal'); if (q) q.remove(); } draw(); } } }, h('i.ic', { html: UI.icon.drum }), h('b', T('rm_cal'))) : null;
      el.append(h('header.hd', UI.ib('back', T('rm_leave'), () => App.back(), { snd: '' }), h('button.chip.rcode', { tap: R.invite, 'aria-label': T('rm_code') + ' ' + N.room.code.split('').join(' ') }, h('small', T('rm_code')), E.code), h('span.gr'), cal, inv), E.msg, h('div.free', E.tags), E.seats, h('div.rset', E.live, E.song, E.opts, h('div.ract', say, UI.ib('wear', T('rm_dress'), R.dress), E.go)));
      offs = [DN.on('net:room', draw), DN.on('net:say', () => { if (el && N.room) msg(); }), DN.on('net:chat', said), DN.on('net:result', () => { if (el) { ranks(); go(); msg(); } }), DN.on('net:score', d => { if (el && N.race && d.o.j !== undefined) hit(d.i, K.J[d.o.j], d.o.p); }), DN.on('net:came', n => { DN.snd('pick'); UI.note(T('rm_came', n)); }), DN.on('net:left', n => UI.note(T('rm_left', n)))];
      this.iv = setInterval(() => { const f = N.race; if (!f || App.playing) return; if (f.bots && f.at) for (const b of f.bots) if (b) b.update((N.time() - f.at) / 1000); ranks(); }, 250); draw(); raf = requestAnimationFrame(place);
    },
    leave() { for (const f of offs) f(); offs = []; el = null; E = {}; lines = []; job++; cancelAnimationFrame(raf); clearInterval(this.iv); clearTimeout(tm); const A = DN.Audio; if (A) { safe(() => A.previewStop && A.previewStop()); if (N.race && N.race.snd && !App.playing) safe(() => A.stop(.2)); } if (N.race) { N.race.bots = null; N.race.snd = 0; } } };
  const leave = async () => { if (await UI.ask(T('rm_leaveQ'), N.host ? (N.count() > 1 ? T('rm_leaveH') : '') : T('rm_leaveS'), T('rm_leave'), { no: T('rm_stay') })) { N.leave(); App.go('home', { back: 1 }); } };
  /* while one is in a room, every way back to the lobby (from the wardrobe, say) ends in the room */
  const go0 = App.go; App.go = (n, d) => go0(n === 'home' && N.on && N.room ? 'room' : n, d);
})();
/* ==== src/app/74-room-race.js ==== */
/* One song in a room. The own dancer is judged here, against the own sound; this file starts all phones at the same moment, tells the others how it goes, shows how they are doing, and brings a player back who fell out in the middle.
   DN.Play.start() gets `online`: { cast, ready() (waits for all), lead() (seconds to the common beat 0), onstart(), ev() }. */
(function () {
  'use strict';
  const K = DN.NetCheck, N = DN.Net, R = DN.Rooms, UI = DN.UI, St = DN.Store, T = DN.T, App = DN.App, safe = f => { try { return f(); } catch (e) { console.error(e); } }, wait = ms => new Promise(ok => setTimeout(ok, ms)), KEY = 'dn_run', GAP = 270;
  let run = null; R.now = () => run;
  const cast0 = App.cast; App.cast = c => c.online && c.online.cast ? c.online.cast : cast0(c);
  /* how far the own song was, for a page that is loaded again */
  const note = r => { const G = r.G, J = G && G.judge; if (!J || !r.on) return; const s = J.state; try { sessionStorage.setItem(KEY, JSON.stringify({ room: r.code, n: r.go.n, raw: J.raw, ac: J.ac, s: { score: s.score, combo: s.combo, best: s.best, px: s.px, bestPx: s.bestPx, counts: s.counts, judged: s.judged, wrong: s.wrong, fins: s.fins, finPerfect: s.finPerfect, fevers: s.fevers, heat: s.fever ? 0 : s.heat } })); } catch (e) {} };
  const noted = r => { try { const o = JSON.parse(sessionStorage.getItem(KEY)); return o && o.room === r.code && o.n === r.go.n && o.s && typeof o.raw === 'number' ? o : null; } catch (e) { return null; } };

  /* a page that is closed or put away keeps the last judgement too */
  const keep = () => { if (run && run.on && !run.over && run.G && !run.G.gone) note(run); }; window.addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  R.dance = async f => {
    const go = f.go, song = K.song(go.song), code = N.room.code; if (!song || f.me < 0 || !DN.Play) return; const mine = run = { f, go, me: f.me, song, code, G: null, on: 0, over: 0, off: N.off, humans: go.list.filter(q => !q.bot).length };
    /* the clock of the room, also after the room is gone */
    mine.time = () => N.now() + (N.on && N.race === f ? (mine.off = N.off) : mine.off); mine.at = () => f.at;
    const x = document.querySelector('.pl-cal header .ib'); if (x) x.click(); if (App.playing) { if (DN.Play.now) DN.Play.now.leave({ quit: true }); for (let i = 0; App.playing && i < 100; i++) await wait(30); await wait(30); } if (run !== mine) return;
    const cast = go.list.map((q, i) => ({ id: q.id, name: q.bot ? DN.name(App.dancer(q.id).name) : R.nm(q), look: R.look(q.id, q.look, q.bot && q.bot.t), me: i === f.me, av: q.av, bot: q.bot ? { skill: q.bot.skill } : undefined }));
    App.play({ song, mode: go.mode, lv: go.own ? go.list[f.me].lv : go.lv, bots: 0, scene: go.scene, online: hooks(mine, cast), done: res => done(mine, res) });
  };
  const hooks = (r, cast) => {
    let last = 0, tm = 0, js = null; const send = () => { clearTimeout(tm); tm = 0; last = performance.now(); const G = r.G; if (!r.on || r.over || !G.judge) return; const s = G.judge.state, o = { s: s.score, c: s.combo, p: s.px, a: Math.round(s.acc * 1000) / 1000, f: s.fever ? 1 : 0 }; if (js !== null) o.j = js; js = null; N.score(o); };
    return { cast,
      async ready() {
        const G = r.G = DN.Play.now, f = r.f, say = G.el.querySelector('.pl-load .say'); if (say) say.textContent = T('rm_loadW'); N.imReady(); const alive = () => N.on && (N.race === f || f.at);
        while (!f.at) { if (G.gone) return; if (!alive()) return G.leave({ quit: true }); await wait(30); }
        const t = f.at - K.lead(r.song) * 1000 - 110; for (;;) { const d = t - r.time(); if (d <= 4 || G.gone) break; await wait(Math.min(d - 2, 200)); } },
      /* seconds to the common beat 0. The own calibration is taken off, so that phones side by side are heard together */
      lead: () => (r.f.at - r.time()) / 1000 - ((DN.Audio && DN.Audio.offset) || 0),
      onstart() { const G = r.G; r.on = 1; if (!DN.Audio) return; r.lead = G.lead; if (!(G.lead > .2)) late(r);
        bots(r); r.d0 = undefined; r.iv = setInterval(() => look(r), 500); },
      ev(e, s) { if (e.type === 'judge') { const j = K.J.indexOf(e.j); js = js === null || r.go.mode === 'classic' ? j : Math.max(js === 4 ? 4 : 0, j === 4 ? 4 : j); const d = performance.now() - last; if (r.go.mode === 'classic' || d > GAP) send(); else if (!tm) tm = setTimeout(send, GAP - d); } else if (e.type === 'fever') { if (!tm) tm = setTimeout(send, 60); } else if (e.type === 'end') { send(); N.result(r.G.judge.result()); } } };
  };
  /* the computer's dancers: made from the room's word, so that they do the same on all phones and also when the players have different levels */
  const bots = r => { const G = r.G, t = G.hold > 0 ? G.hold : -99; r.go.list.forEach((q, i) => { if (!q.bot) return; const b = safe(() => N.bot(r.go, i)); if (!b) return; if (t > 0) { b.update(t); G.scores[i].score = b.state.score; G.scores[i].combo = b.state.combo; } b.onEvent = e => G.botEv(i, e); G.bots[i] = b; }); r.f.sc.forEach((o, i) => { if (o && i !== r.me) G.other(i, { score: o.s, combo: o.c }); }); r.f.res.forEach((o, i) => { if (o && i !== r.me) other(r, i, o); }); };
  /* into a song that is on already: what was missed counts as missed, what was scored before stays */
  const late = r => {
    const G = r.G, J = G.judge, A = DN.Audio, lead = 1.6, from = (r.time() - r.f.at) / 1000 + lead; A.start(r.song.id, { from: from + (A.offset || 0), lead }); const h = J.onEvent; let rd = null; J.onEvent = e => { if (e.type === 'round') rd = e; }; safe(() => J.update(from - .25)); J.onEvent = h; if (rd) G.M.ev(rd); if (G.M.st) for (let i = 0; i < J.st.length; i++) if (J.st[i]) G.M.st[i] = 2;
    const s = J.state, o = noted(r), was = r.f.sc[r.me], all = s.judged; let q = null; if (o) { q = o.s; J.raw = o.raw; J.ac = o.ac; } else if (was) { q = { score: was.s, best: was.c, judged: all, counts: Object.assign({}, s.counts) }; J.raw = was.s; J.ac = was.a * all; }
    if (q) { const gap = Math.max(0, all - q.judged); for (const k of ['score', 'best', 'bestPx', 'wrong', 'fins', 'finPerfect', 'fevers', 'heat']) if (typeof q[k] === 'number') s[k] = q[k]; if (o) { s.counts = Object.assign({}, q.counts); s.counts.miss += gap; if (!gap) { s.combo = q.combo; s.px = q.px; } } s.acc = all ? J.ac / all : 1; } else { J.raw = 0; J.ac = 0; s.score = 0; }
    s.life = 1; s.dead = false; s.fever = false; G.hold = from; G.t = from - lead; G.tick = -99; r.joined = from; if (G.scores[r.me]) G.scores[r.me].score = s.score; };
  /* twice a second: remember the own state; a sound that stopped (a call, another app) is put back to where the others are */
  const look = r => { const G = r.G, A = DN.Audio; if (r.over || !G || G.gone) return clearInterval(r.iv); note(r); if (!A || G.fxEnd || !G.playing || document.hidden) return; const want = (r.time() - r.f.at) / 1000, d = want - A.time(); if (want > K.len(r.song) - 2 || want < -1) return; if (r.d0 === undefined) { r.d0 = Math.abs(d) < .6 ? d : 0; return; } if (Math.abs(d - r.d0) < .16) { r.bad = 0; return; } r.bad = (r.bad || 0) + 1; if (r.bad < 2) return; r.bad = 0; safe(() => { A.unlock && A.unlock(); A.start(r.song.id, { from: want + .5 + (A.offset || 0), lead: .5 }); }); r.jumps = (r.jumps || 0) + 1; };
  const other = (r, i, o) => { const G = r.G; if (!G || G !== DN.Play.now || i === r.me) return; G.other(i, { score: o.score, result: o.quit || o.gone ? { score: o.score } : o, gone: o.quit || o.gone ? 1 : 0 }); };
  const done = (r, res) => {
    clearInterval(r.iv); r.over = 1; const J = r.G && r.G.judge, quit = !res || res.quit || !res.grade; if (N.on && N.race === r.f) N.result(quit ? { score: J ? J.state.score : 0, acc: 0, quit: 1 } : res);
    try { sessionStorage.removeItem(KEY); } catch (e) {} if (run !== r) return App.play ? undefined : 0; const here = N.on && N.room && N.room.code === r.code;
    if (quit) { if (res && res.error) UI.note(T('rm_loadErr')); run = null; return App.go(here ? 'room' : 'home', { back: 1 }); }
    const s = r.song, lv = res.lv === undefined ? r.go.lv : res.lv; r.res = res; r.rec = safe(() => St.record(s.id, r.go.mode, lv, res)); App.go('roomend', { run: r });
  };

  /* ---- what the room says ---- */
  DN.on('net:go', d => { const f = N.race; if (R.end) R.end = null; if (!f) return; if (f.me >= 0 && !d.back) return R.dance(f); if (App.playing) return; if (App.cur === 'room') DN.emit('net:room'); else App.go('room'); });
  DN.on('net:score', d => { const r = run; if (r && r.on && !r.over && r.f === N.race && r.G === DN.Play.now) r.G.other(d.i, { score: d.o.s, combo: d.o.c, px: d.o.p, fever: d.o.f, j: d.o.j === undefined ? undefined : K.J[d.o.j] }); });
  DN.on('net:result', d => { const r = run; if (r && r.on && !r.over && r.f === N.race) other(r, d.i, d.r); });
  DN.on('net:end', d => { R.end = d; if (run && run.f.go.n === d.go.n && !run.over) return; if (App.playing) return; if (App.cur === 'roomend') DN.emit('room:end'); else if (App.cur === 'room' && d.list) App.go('roomend', { end: d }); });
  /* the line, while a song is on */
  let told = ''; DN.on('net:say', k => { if (!App.playing) { told = ''; return; } if (N.bad && k !== told) { told = k; UI.note(T('rm_' + k), 2200); } else if (!N.bad && !k && told) { told = ''; UI.note(T('rm_backon'), 1600); } });
  DN.on('net:lost', d => { const G = DN.Play && DN.Play.now, r = run, song = App.playing && G && r && r.G === G && !r.over; if (d.why === 'kicked') { UI.note(T('rm_kicked'), 4200); if (App.playing && G) return G.leave({ quit: true }); if (App.cur === 'room' || App.cur === 'roomend' || App.cur === 'wardrobe') App.go('home', { back: 1 }); return; }
    if (song && r.on) { r.alone = d.why; UI.note(T('rm_solo'), 3600); return; } UI.note(T('rm_' + d.why), 4200); if (song) return G.leave({ quit: true }); if (App.cur === 'roomend') return DN.emit('room:end'); if (!App.playing) App.go('home', { back: 1 }); });
})();
/* ==== src/app/75-room-end.js ==== */
/* After a song in a room: the common list, the best on the stand, and one button back to the room. */
(function () {
  'use strict';
  const K = DN.NetCheck, N = DN.Net, R = DN.Rooms, UI = DN.UI, h = UI.h, St = DN.Store, T = DN.T, App = DN.App, safe = f => { try { return f(); } catch (e) { console.error(e); } }, POS = ['#ffe14a', '#dfe6ff', '#ffad6b'];
  App.screens.roomend = { shot: 'result', back: () => App.go(N.on ? 'room' : 'home', { back: 1 }), leave() { for (const f of this.offs || []) f(); this.offs = []; clearTimeout(this.tm); App.castKind = ''; },
    enter(el, data) {
      const r = data.run || null, go = r ? r.go : data.end.go, me = r ? r.me : data.end.me, song = K.song(go.song), res = r && r.res; let list = null, paid = 0; this.offs = [];
      /* the room's word if there is one; else what this phone knows by itself */
      const mine = () => { const f = r && r.f, P = (res && res.players) || []; return go.list.map((q, i) => { const p = P.find(x => x.i === i), o = f && f.res[i]; return i === me && res ? res : o || (q.bot && p ? p : { score: f && f.sc[i] ? f.sc[i].s : p ? p.score : 0, wait: N.on && N.race === f }); }); };
      const head = h('h1', T('rm_end')), box = h('ol.rank.rfin'), gain = h('div.gain'), free = h('div.free'), say = UI.ib('x', T('rm_say'), R.talk, { cls: 'rsay' }); say.innerHTML = R.icon.chat;
      const btn = () => { const b = UI.btn(N.on ? 'pals' : 'back', T(N.on ? 'rm_toroom' : 'rm_home'), () => App.back(), { cls: 'hot', snd: 'back' }); b.dataset.first = 1; foot.replaceChildren(N.on ? say : '', b); }, foot = h('div.rbtn');
      const nm = i => { const q = go.list[i]; return q.bot ? DN.name(App.dancer(q.id).name) : R.nm(q); };
      const draw = first => {
        const e = R.end && R.end.go.n === go.n ? R.end : data.end || null, off = !N.on || !N.race || N.race.go.n !== go.n, L = list = e && e.list || mine(), { o, rank } = K.order(L), sure = !!(e && e.list) || off, room = N.room;
        box.replaceChildren(...o.map((i, k) => { const q = go.list[i], x = L[i], p = room && !q.bot && room.p[q.seat], w = e && e.win.includes(i); return h('li' + (i === me ? '.me' : '') + (x.gone || x.quit ? '.gone' : ''), { style: { '--i': first ? k : 0 }, 'data-seat': q.seat }, h('span.n.pos', { style: { color: POS[rank[i] - 1] } }, x.wait && !sure ? '·' : String(rank[i])), R.face(q.id, R.look(q.id, q.look, q.bot && q.bot.t)), h('span.rwho', h('b', nm(i)), x.gone || x.quit ? h('small', T(x.quit ? 'rm_quit' : 'rm_gone')) : x.wait && !sure ? h('small', T('rm_wait2')) : x.all ? h('small.hi', T('r_all')) : x.full ? h('small.hi', T('r_full')) : null), p && p.wins ? h('em' + (w && sure ? '.up' : ''), { 'aria-label': T('rm_wins', p.wins) }, h('i', { html: UI.icon.cup }), h('span.n', String(p.wins))) : null, x.wait && !sure ? h('i.rspin') : x.grade ? App.grade(x.grade) : null, h('span.n.sc', DN.fmt(x.score))); }));
        if (!sure) return; const win = e && e.list ? e.win : o.filter(i => rank[i] === 1 && L[i].score > 0), won = me >= 0 && win.includes(me); head.textContent = me < 0 ? win.length ? T('rm_endV', nm(win[0])) : T('rm_end') : won ? T(win.length > 1 ? 'rm_endT' : 'rm_endW') : T('rm_endN', rank[me]);
        if (paid) return; paid = 1; const A = DN.Audio, C = App.castL || [], v = App.show; if (v && C.length === go.list.length) { safe(() => v.shot('result', { rank: o })); C.forEach((c, i) => { if (c && c.performer && c.performer.mode) safe(() => c.performer.mode(rank[i] === 1 ? 'win' : 'lose')); }); App.fit(); if (v.fx && L[o[0]].score) this.tm = setTimeout(() => safe(() => v.fx('win', o[0], {})), 500); }
        DN.snd(won ? 'win' : 'cheer', { vol: won ? 1 : .6 }); if (res) { const g = safe(() => DN.coinList ? DN.coinList(res, { win: won, online: r.humans - 1 }) : []) || [], n = g.reduce((a, x) => a + x.n, 0); if (n) { St.coins(n); gain.replaceChildren(UI.coin('+' + n), h('span', g.map(x => h('i', x.name + ' ' + x.n)))); } }
      };
      el.append(h('div.rtop', head, h('p', DN.name(song.name), h('i.dot'), T('m_' + go.mode), h('i.dot'), T('l' + (res && res.lv !== undefined ? res.lv : go.lv)))), free, h('div.rbox', h('div.rmid.scroll', box, gain), foot)); btn(); draw(true);
      this.offs = [DN.on('room:end', () => { btn(); draw(); }), DN.on('net:room', () => draw()), DN.on('net:result', () => draw()), DN.on('net:chat', c => { const li = box.querySelector(`[data-seat="${c.seat | 0}"]`); if (!li) return; const old = li.querySelector('.rbub'); if (old) old.remove(); const b = R.bubble(c); li.append(b); DN.snd('pick', { vol: .6 }); setTimeout(() => b.remove(), 3400); })];
    } };
})();
/* ==== src/app/99-main.js ==== */
/* Start: the drawn picture of the page is there at once; the stage, the own dancer and the songs' list load behind the bar, then the lobby opens. ?all opens everything (for the pictures of the tests), ?hold lets a script step the time with DN.App.frame(dt). */
(function () {
  'use strict';
  const T = DN.T, UI = DN.UI, St = DN.Store, App = DN.App, F = DN.Files, bt = document.getElementById('boot'), say = bt.querySelector('.say'), bar = bt.querySelector('.bar i'), q = location.search; App.manual = /[?&]hold\b/.test(q); DN.cheat = /[?&]all\b/.test(q);
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  App.boot = async () => {
    say.textContent = T('loadT'); if (!DN.DANCERS || !St.s.dancer || !DN.DANCERS.some(d => d.id === St.s.dancer)) St.s.dancer = DN.DANCERS && DN.DANCERS.length ? DN.DANCERS[0].id : '';
    if (DN.Audio) { try { DN.Audio.vol('music', St.s.opts.music); DN.Audio.vol('sfx', St.s.opts.sfx); DN.Audio.offset = St.s.off || 0; } catch (e) { console.error(e); } }
    const cv = document.getElementById('cv'); let gl = !DN.Show; if (DN.Show) try { App.show = new DN.Show(cv); gl = true; } catch (e) { console.error(e); } if (!gl) { say.textContent = T('noGl'); bt.classList.add('bad'); return; }
    if (App.show && App.show.quality) App.show.quality(St.s.opts.q); let top = 0; const tick = setInterval(() => { top = Math.max(top, Math.min(1, F.part())); bar.style.transform = 'scaleX(' + (.02 + .98 * top).toFixed(3) + ')'; bar.parentNode.setAttribute('aria-valuenow', Math.round(top * 100)); }, 80);
    const s0 = (DN.SONGS || []).find(s => s.id === St.s.sel.song) || (DN.SONGS || [])[0]; if (s0) App.moveTo(s0);
    for (;;) { try { await Promise.all([App.scene(St.s.sel.scene && St.s.sel.scene !== 'auto' ? St.s.sel.scene : 'club'), DN.Dancer && St.s.dancer ? DN.Dancer.load(St.s.dancer, (St.s.look[St.s.dancer] || {}).fit) : null, DN.Motion && DN.Motion.load ? DN.Motion.load() : null, document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('20px DNSpeed', '霓虹舞步'), document.fonts.load('900 20px DNNum', '123')]), wait(2500)]) : null]); break; } catch (e) { console.error(e); say.textContent = T('loadErr'); bt.classList.add('bad'); await new Promise(ok => { bt.onclick = ok; }); bt.onclick = null; bt.classList.remove('bad'); say.textContent = T('loadT'); } }
    clearInterval(tick); bar.style.transform = 'scaleX(1)'; await App.solo({ fresh: 1 }); App.go('home', {}); App.resize(); if (App.manual) App.frame(1 / 60); else requestAnimationFrame(App.loop); await wait(160); bt.classList.add('off'); setTimeout(() => bt.remove(), 700); document.documentElement.classList.add('up'); DN.emit('ready');
  };
  /* sound may only start in a tap */
  const un = () => { const A = DN.Audio; if (!A) return; try { A.unlock(); if (!App.playing && !App.un) { App.un = 1; if (App.cur !== 'songs' && A.menu) A.menu(true); } } catch (e) {} }; for (const n of ['pointerdown', 'touchend', 'keydown']) addEventListener(n, un, { passive: true });
  App.ready = new Promise(ok => DN.on('ready', ok)); App.boot().catch(e => { console.error(e); if (window.BOOTERR) window.BOOTERR(); });
})();
