// ===== Chess: the rules (FIDE laws: castling, en passant, promotion, checkmate, stalemate, the draw rules) and a search engine =====
// One factory, used three ways: the page (rules for the board), a web worker (the computer opponent, hints, review)
// built from ChessEngine.toString(), and node (tests). Squares are 0x88: sq = rank * 16 + file, a1 = 0, h8 = 0x77.
// A piece is type | colour << 3: white 1..6, black 9..14 (1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king).
function ChessEngine(isWorker) {
  'use strict';
  var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  var MATE = 32000, WIN = 31000, INF = 32600, MAXPLY = 96;
  var N_OFF = [33, 31, 18, 14, -14, -18, -31, -33];
  var K_OFF = [1, 15, 16, 17, -1, -15, -16, -17];
  var B_OFF = [15, 17, -15, -17];
  var R_OFF = [1, 16, -1, -16];
  var SQS = [];
  for (var r0 = 0; r0 < 8; r0++) for (var f0 = 0; f0 < 8; f0++) SQS.push(r0 * 16 + f0);
  var FILES = 'abcdefgh', LET = ' PNBRQK';
  // ----- moves: from | to << 7 | promotion << 14 | flags -----
  var F_CAP = 1 << 17, F_EP = 1 << 18, F_CASTLE = 1 << 19, F_DBL = 1 << 20;
  function FROM(m) { return m & 127; }
  function TO(m) { return (m >> 7) & 127; }
  function PROMO(m) { return (m >> 14) & 7; }
  function MV(f, t, pr, fl) { return f | (t << 7) | (pr << 14) | fl; }
  var sqName = function (sq) { return FILES[sq & 7] + ((sq >> 4) + 1); };
  var sqOf = function (s) { return (s.charCodeAt(1) - 49) * 16 + (s.charCodeAt(0) - 97); };
  function uci(m) { return m ? sqName(FROM(m)) + sqName(TO(m)) + (PROMO(m) ? 'nbrq'[PROMO(m) - 2] : '') : ''; }

  // ----- hashing: two independent 32-bit keys (a lookup key and a check), the same on every page -----
  var seed = 0x2545F491;
  function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }
  var Z1 = new Int32Array(2048), Z2 = new Int32Array(2048);
  for (var i0 = 0; i0 < 2048; i0++) { Z1[i0] = rnd(); Z2[i0] = rnd(); }
  var ZS1 = rnd(), ZS2 = rnd();
  var ZC1 = new Int32Array(16), ZC2 = new Int32Array(16), ZE1 = new Int32Array(128), ZE2 = new Int32Array(128);
  for (i0 = 0; i0 < 16; i0++) { ZC1[i0] = rnd(); ZC2[i0] = rnd(); }
  for (i0 = 0; i0 < 128; i0++) { ZE1[i0] = rnd(); ZE2[i0] = rnd(); }
  // castling rights: 1 white king side, 2 white queen side, 4 black king side, 8 black queen side
  var CMASK = new Int8Array(128);
  for (i0 = 0; i0 < 128; i0++) CMASK[i0] = 15;
  CMASK[0] = 13; CMASK[7] = 14; CMASK[4] = 12; CMASK[0x70] = 7; CMASK[0x77] = 11; CMASK[0x74] = 3;

  // ----- evaluation tables: PeSTO's piece-square values (middlegame and endgame, blended by the material left) -----
  // listed from rank 8 down to rank 1, files a..h, as white sees the board
  var VAL_MG = [0, 82, 337, 365, 477, 1025, 0], VAL_EG = [0, 94, 281, 297, 512, 936, 0];
  var PST_MG = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23,
      -27, -2, -5, 12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0],
    [-167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18, 22,
      -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17, -28, -19, -23],
    [-29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2,
      -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21],
    [32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20,
      -36, -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26],
    [-28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1,
      -9, -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50],
    [-65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25, -14, -36,
      -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12, -54, 8, -28, 24, 14]];
  var PST_EG = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 178, 173, 158, 134, 147, 132, 165, 187, 94, 100, 85, 67, 56, 53, 82, 84, 32, 24, 13, 5, -2, 4, 17, 17,
      13, 9, -3, -7, -7, -8, 3, -1, 4, 7, -6, 1, 0, -5, -1, -8, 13, 8, 8, 10, 13, 0, 2, -7, 0, 0, 0, 0, 0, 0, 0, 0],
    [-58, -38, -13, -28, -31, -27, -63, -99, -25, -8, -25, -2, -9, -25, -24, -52, -24, -20, 10, 9, -1, -9, -19, -41, -17, 3, 22, 22, 22, 11, 8, -18,
      -18, -6, 16, 25, 16, 17, 4, -18, -23, -3, -1, 15, 10, -3, -20, -22, -42, -20, -10, -5, -2, -20, -23, -44, -29, -51, -23, -15, -22, -18, -50, -64],
    [-14, -21, -11, -8, -7, -9, -17, -24, -8, -4, 7, -12, -3, -13, -4, -14, 2, -8, 0, -1, -2, 6, 0, 4, -3, 9, 12, 9, 14, 10, 3, 2,
      -6, 3, 13, 19, 7, 10, -3, -9, -12, -3, 8, 10, 13, 3, -7, -15, -14, -18, -7, -1, 4, -9, -15, -27, -23, -9, -23, -5, -9, -16, -5, -17],
    [13, 10, 18, 15, 12, 12, 8, 5, 11, 13, 13, 11, -3, 3, 8, 3, 7, 7, 7, 5, 4, -3, -5, -3, 4, 3, 13, 1, 2, 1, -1, 2,
      3, 5, 8, 4, -5, -6, -8, -11, -4, 0, -5, -1, -7, -12, -8, -16, -6, -6, 0, 2, -9, -9, -11, -3, -9, 2, 3, -1, -5, -13, 4, -20],
    [-9, 22, 22, 27, 27, 19, 10, 20, -17, 20, 32, 41, 58, 25, 30, 0, -20, 6, 9, 49, 47, 35, 19, 9, 3, 22, 24, 45, 57, 40, 57, 36,
      -18, 28, 19, 47, 31, 34, 39, 23, -16, -27, 15, 6, 9, 17, 10, 5, -22, -23, -30, -16, -16, -23, -36, -32, -33, -28, -22, -43, -5, -32, -20, -41],
    [-74, -35, -18, -18, -11, 15, 4, -17, -12, 17, 14, 17, 17, 38, 23, 11, 10, 17, 23, 15, 20, 45, 44, 13, -8, 22, 24, 27, 26, 33, 26, 3,
      -18, -4, 21, 24, 27, 23, 9, -11, -19, -3, 11, 21, 23, 16, 7, -9, -27, -11, 4, 13, 14, 4, -5, -17, -53, -34, -21, -11, -28, -14, -24, -43]];
  var MG = new Int16Array(2048), EG = new Int16Array(2048), PH = [0, 0, 1, 1, 2, 4, 0];
  for (var t0 = 1; t0 <= 6; t0++) SQS.forEach(function (sq) {
    var r = sq >> 4, f = sq & 7, wi = (7 - r) * 8 + f, bi = r * 8 + f;
    MG[(t0 << 7) | sq] = VAL_MG[t0] + PST_MG[t0][wi]; EG[(t0 << 7) | sq] = VAL_EG[t0] + PST_EG[t0][wi];
    MG[((t0 | 8) << 7) | sq] = VAL_MG[t0] + PST_MG[t0][bi]; EG[((t0 | 8) << 7) | sq] = VAL_EG[t0] + PST_EG[t0][bi];
  });
  var VAL = [0, 100, 320, 330, 500, 900, 20000];
  var PASS_MG = [0, 2, 4, 10, 22, 38, 60, 0], PASS_EG = [0, 8, 14, 26, 48, 80, 125, 0];

  // ===================== the position =====================
  function Position() {
    this.b = new Int8Array(128);
    this.side = 0; this.cast = 0; this.ep = -1; this.half = 0; this.full = 1;
    this.ks = [4, 0x74]; this.k1 = 0; this.k2 = 0;
    this.mg = [0, 0]; this.eg = [0, 0]; this.ph = 0; this.cnt = new Int8Array(16);
    this.sp = 0; this.ply = 0; this.fromStart = true; this.base = 0;
    this.uMv = []; this.uCap = []; this.uCast = []; this.uEp = []; this.uHalf = []; this.uK1 = []; this.uK2 = [];
    this.hk1 = [0]; this.hk2 = [0];
    this.startpos();
  }
  var START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  Position.prototype.put = function (sq, pc) {
    this.b[sq] = pc; var i = (pc << 7) | sq, c = pc >> 3;
    this.k1 ^= Z1[i]; this.k2 ^= Z2[i]; this.mg[c] += MG[i]; this.eg[c] += EG[i]; this.ph += PH[pc & 7]; this.cnt[pc]++;
  };
  Position.prototype.take = function (sq) {
    var pc = this.b[sq], i = (pc << 7) | sq, c = pc >> 3; this.b[sq] = 0;
    this.k1 ^= Z1[i]; this.k2 ^= Z2[i]; this.mg[c] -= MG[i]; this.eg[c] -= EG[i]; this.ph -= PH[pc & 7]; this.cnt[pc]--;
    return pc;
  };
  Position.prototype.clear = function () {
    this.b.fill(0); this.cnt.fill(0); this.mg = [0, 0]; this.eg = [0, 0]; this.ph = 0;
    this.k1 = 0; this.k2 = 0; this.side = 0; this.cast = 0; this.ep = -1; this.half = 0; this.full = 1;
    this.sp = 0; this.ply = 0;
  };
  // FEN in; returns false for a position it cannot use (missing king, nonsense)
  Position.prototype.setFen = function (fen) {
    var parts = String(fen || '').trim().split(/\s+/), rows = (parts[0] || '').split('/');
    if (rows.length !== 8) return false;
    this.clear();
    var kings = [0, 0];
    for (var r = 0; r < 8; r++) {
      var f = 0, row = rows[7 - r];
      for (var j = 0; j < row.length; j++) {
        var ch = row[j];
        if (ch >= '1' && ch <= '8') { f += +ch; continue; }
        var t = ' pnbrqk'.indexOf(ch.toLowerCase());
        if (t < 1 || f > 7) return false;
        var pc = t | (ch === ch.toLowerCase() ? 8 : 0), sq = r * 16 + f;
        this.put(sq, pc);
        if (t === K) { this.ks[pc >> 3] = sq; kings[pc >> 3]++; }
        f++;
      }
      if (f !== 8) return false;
    }
    if (kings[0] !== 1 || kings[1] !== 1) return false;
    this.side = parts[1] === 'b' ? 1 : 0;
    var c = parts[2] || '-', cs = 0;
    if (c.indexOf('K') >= 0 && this.b[4] === K && this.b[7] === R) cs |= 1;
    if (c.indexOf('Q') >= 0 && this.b[4] === K && this.b[0] === R) cs |= 2;
    if (c.indexOf('k') >= 0 && this.b[0x74] === (K | 8) && this.b[0x77] === (R | 8)) cs |= 4;
    if (c.indexOf('q') >= 0 && this.b[0x74] === (K | 8) && this.b[0x70] === (R | 8)) cs |= 8;
    this.cast = cs;
    this.ep = -1;
    if (parts[3] && /^[a-h][36]$/.test(parts[3])) {
      var e = sqOf(parts[3]), us = this.side, pw = P | (us << 3), t2 = e + (us ? 16 : -16);
      // keep it only when a pawn of the side to move could take
      if (this.b[t2] === (P | ((us ^ 1) << 3)) && ((!((t2 - 1) & 0x88) && this.b[t2 - 1] === pw) || (!((t2 + 1) & 0x88) && this.b[t2 + 1] === pw))) this.ep = e;
    }
    this.half = Math.max(0, parseInt(parts[4], 10) || 0);
    this.full = Math.max(1, parseInt(parts[5], 10) || 1);
    this.k1 ^= ZC1[cs]; this.k2 ^= ZC2[cs];
    if (this.ep >= 0) { this.k1 ^= ZE1[this.ep]; this.k2 ^= ZE2[this.ep]; }
    if (this.side) { this.k1 ^= ZS1; this.k2 ^= ZS2; }
    this.hk1 = [this.k1]; this.hk2 = [this.k2];
    this.fromStart = parts.slice(0, 4).join(' ') === START.split(' ').slice(0, 4).join(' ');
    this.startFen = parts.slice(0, 6).join(' ');
    // the side not to move must not be in check
    if (this.attacked(this.ks[this.side ^ 1], this.side)) return false;
    return true;
  };
  Position.prototype.startpos = function () { this.setFen(START); };
  Position.prototype.fen = function () {
    var s = '';
    for (var r = 7; r >= 0; r--) {
      var e = 0;
      for (var f = 0; f < 8; f++) {
        var pc = this.b[r * 16 + f];
        if (!pc) { e++; continue; }
        if (e) { s += e; e = 0; }
        var ch = LET[pc & 7]; s += pc & 8 ? ch.toLowerCase() : ch;
      }
      if (e) s += e;
      if (r) s += '/';
    }
    var c = (this.cast & 1 ? 'K' : '') + (this.cast & 2 ? 'Q' : '') + (this.cast & 4 ? 'k' : '') + (this.cast & 8 ? 'q' : '');
    return s + ' ' + (this.side ? 'b' : 'w') + ' ' + (c || '-') + ' ' + (this.ep >= 0 ? sqName(this.ep) : '-') + ' ' + this.half + ' ' + this.full;
  };
  // start position (or a FEN) plus a list of moves in UCI notation; stops at the first move that isn't legal
  Position.prototype.fromMoves = function (moves, fen) {
    if (fen) { if (!this.setFen(fen)) this.startpos(); } else this.startpos();
    var list = moves || [];
    for (var i = 0; i < list.length; i++) {
      var m = typeof list[i] === 'number' ? list[i] : this.parseUci(list[i]);
      if (!m || !this.legal(m)) return i;
      this.makeMove(m);
    }
    this.ply = 0;
    return list.length;
  };
  Position.prototype.attacked = function (sq, by) {
    var b = this.b, s, i, o, pc, bb = by << 3;
    if (by === 0) { s = sq - 15; if (!(s & 0x88) && b[s] === 1) return true; s = sq - 17; if (!(s & 0x88) && b[s] === 1) return true; }
    else { s = sq + 15; if (!(s & 0x88) && b[s] === 9) return true; s = sq + 17; if (!(s & 0x88) && b[s] === 9) return true; }
    var kn = N | bb, kg = K | bb;
    for (i = 0; i < 8; i++) { s = sq + N_OFF[i]; if (!(s & 0x88) && b[s] === kn) return true; }
    for (i = 0; i < 8; i++) { s = sq + K_OFF[i]; if (!(s & 0x88) && b[s] === kg) return true; }
    var bq = B | bb, rq = R | bb, qq = Q | bb;
    for (i = 0; i < 4; i++) { o = B_OFF[i]; s = sq + o; while (!(s & 0x88)) { pc = b[s]; if (pc) { if (pc === bq || pc === qq) return true; break; } s += o; } }
    for (i = 0; i < 4; i++) { o = R_OFF[i]; s = sq + o; while (!(s & 0x88)) { pc = b[s]; if (pc) { if (pc === rq || pc === qq) return true; break; } s += o; } }
    return false;
  };
  // squares of the pieces of side `by` that attack sq (for the check line drawn on the board)
  Position.prototype.attackers = function (sq, by) {
    var out = [], b = this.b, bb = by << 3, s, i, o, pc;
    var pd = by === 0 ? [-15, -17] : [15, 17];
    for (i = 0; i < 2; i++) { s = sq + pd[i]; if (!(s & 0x88) && b[s] === (P | bb)) out.push(s); }
    for (i = 0; i < 8; i++) { s = sq + N_OFF[i]; if (!(s & 0x88) && b[s] === (N | bb)) out.push(s); }
    for (i = 0; i < 8; i++) { s = sq + K_OFF[i]; if (!(s & 0x88) && b[s] === (K | bb)) out.push(s); }
    for (i = 0; i < 8; i++) {
      o = i < 4 ? B_OFF[i] : R_OFF[i - 4]; s = sq + o;
      while (!(s & 0x88)) { pc = b[s]; if (pc) { if ((pc & 8) === bb && (pc & 7) === Q || pc === ((i < 4 ? B : R) | bb)) out.push(s); break; } s += o; }
    }
    return out;
  };
  Position.prototype.inCheck = function () { return this.attacked(this.ks[this.side], this.side ^ 1); };
  // pseudo-legal moves into out (an array); all = false gives captures and promotions only
  Position.prototype.gen = function (out, all) {
    var b = this.b, us = this.side, ub = us << 3, n = 0, i, j, sq, pc, t, to, tp, o;
    var dir = us ? -16 : 16, startR = us ? 6 : 1, promR = us ? 0 : 7;
    for (i = 0; i < 64; i++) {
      sq = SQS[i]; pc = b[sq];
      if (!pc || (pc & 8) !== ub) continue;
      t = pc & 7;
      if (t === P) {
        to = sq + dir;
        if (!b[to]) {
          if ((to >> 4) === promR) { out[n++] = MV(sq, to, Q, 0); if (all) { out[n++] = MV(sq, to, N, 0); out[n++] = MV(sq, to, R, 0); out[n++] = MV(sq, to, B, 0); } }
          else if (all) { out[n++] = MV(sq, to, 0, 0); if ((sq >> 4) === startR && !b[to + dir]) out[n++] = MV(sq, to + dir, 0, F_DBL); }
        }
        for (j = -1; j <= 1; j += 2) {
          to = sq + dir + j; if (to & 0x88) continue;
          tp = b[to];
          if (tp && (tp & 8) !== ub) {
            if ((to >> 4) === promR) { out[n++] = MV(sq, to, Q, F_CAP); out[n++] = MV(sq, to, N, F_CAP); if (all) { out[n++] = MV(sq, to, R, F_CAP); out[n++] = MV(sq, to, B, F_CAP); } }
            else out[n++] = MV(sq, to, 0, F_CAP);
          } else if (to === this.ep) out[n++] = MV(sq, to, 0, F_CAP | F_EP);
        }
      } else if (t === N || t === K) {
        var offs = t === N ? N_OFF : K_OFF;
        for (j = 0; j < 8; j++) {
          to = sq + offs[j]; if (to & 0x88) continue;
          tp = b[to];
          if (!tp) { if (all) out[n++] = MV(sq, to, 0, 0); }
          else if ((tp & 8) !== ub) out[n++] = MV(sq, to, 0, F_CAP);
        }
        if (t === K && all && this.cast) {
          var them = us ^ 1;
          if (us === 0 && sq === 4) {
            if ((this.cast & 1) && !b[5] && !b[6] && b[7] === R && !this.attacked(4, them) && !this.attacked(5, them) && !this.attacked(6, them)) out[n++] = MV(4, 6, 0, F_CASTLE);
            if ((this.cast & 2) && !b[3] && !b[2] && !b[1] && b[0] === R && !this.attacked(4, them) && !this.attacked(3, them) && !this.attacked(2, them)) out[n++] = MV(4, 2, 0, F_CASTLE);
          } else if (us === 1 && sq === 0x74) {
            if ((this.cast & 4) && !b[0x75] && !b[0x76] && b[0x77] === (R | 8) && !this.attacked(0x74, them) && !this.attacked(0x75, them) && !this.attacked(0x76, them)) out[n++] = MV(0x74, 0x76, 0, F_CASTLE);
            if ((this.cast & 8) && !b[0x73] && !b[0x72] && !b[0x71] && b[0x70] === (R | 8) && !this.attacked(0x74, them) && !this.attacked(0x73, them) && !this.attacked(0x72, them)) out[n++] = MV(0x74, 0x72, 0, F_CASTLE);
          }
        }
      } else {
        var j0 = t === R ? 4 : 0, j1 = t === B ? 4 : 8;
        for (j = j0; j < j1; j++) {
          o = j < 4 ? B_OFF[j] : R_OFF[j - 4]; to = sq + o;
          while (!(to & 0x88)) {
            tp = b[to];
            if (!tp) { if (all) out[n++] = MV(sq, to, 0, 0); }
            else { if ((tp & 8) !== ub) out[n++] = MV(sq, to, 0, F_CAP); break; }
            to += o;
          }
        }
      }
    }
    return n;
  };
  Position.prototype.makeMove = function (m) {
    var from = m & 127, to = (m >> 7) & 127, pr = (m >> 14) & 7;
    var b = this.b, us = this.side, pc = b[from], sp = this.sp, cap = 0;
    this.uMv[sp] = m; this.uCast[sp] = this.cast; this.uEp[sp] = this.ep; this.uHalf[sp] = this.half; this.uK1[sp] = this.k1; this.uK2[sp] = this.k2;
    if (m & F_EP) cap = this.take(to + (us ? 16 : -16));
    else if (b[to]) cap = this.take(to);
    this.uCap[sp] = cap;
    this.take(from);
    this.put(to, pr ? (pr | (us << 3)) : pc);
    if (m & F_CASTLE) { if (to > from) this.put(from + 1, this.take(from + 3)); else this.put(from - 1, this.take(from - 4)); }
    if (this.ep >= 0) { this.k1 ^= ZE1[this.ep]; this.k2 ^= ZE2[this.ep]; this.ep = -1; }
    if (m & F_DBL) {
      // en passant is recorded only when an enemy pawn stands beside the pawn that just moved
      var ep = P | ((us ^ 1) << 3);
      if ((!((to - 1) & 0x88) && b[to - 1] === ep) || (!((to + 1) & 0x88) && b[to + 1] === ep)) { var e = (from + to) >> 1; this.ep = e; this.k1 ^= ZE1[e]; this.k2 ^= ZE2[e]; }
    }
    var nc = this.cast & CMASK[from] & CMASK[to];
    if (nc !== this.cast) { this.k1 ^= ZC1[this.cast] ^ ZC1[nc]; this.k2 ^= ZC2[this.cast] ^ ZC2[nc]; this.cast = nc; }
    if ((pc & 7) === K) this.ks[us] = to;
    this.half = (cap || (pc & 7) === P) ? 0 : this.half + 1;
    if (us) this.full++;
    this.side = us ^ 1; this.k1 ^= ZS1; this.k2 ^= ZS2;
    this.sp = sp + 1; this.hk1[this.sp] = this.k1; this.hk2[this.sp] = this.k2; this.ply++;
    if (this.attacked(this.ks[us], us ^ 1)) { this.undo(); return false; }
    return true;
  };
  Position.prototype.undo = function () {
    var sp = --this.sp; this.ply--;
    var m = this.uMv[sp], from = m & 127, to = (m >> 7) & 127, pr = (m >> 14) & 7;
    var us = this.side ^= 1;
    if (us) this.full--;
    var pc = this.take(to);
    if (pr) pc = P | (us << 3);
    this.put(from, pc);
    if (m & F_CASTLE) { if (to > from) this.put(from + 3, this.take(from + 1)); else this.put(from - 4, this.take(from - 1)); }
    var cap = this.uCap[sp];
    if (cap) this.put((m & F_EP) ? to + (us ? 16 : -16) : to, cap);
    if ((pc & 7) === K) this.ks[us] = from;
    this.cast = this.uCast[sp]; this.ep = this.uEp[sp]; this.half = this.uHalf[sp]; this.k1 = this.uK1[sp]; this.k2 = this.uK2[sp];
  };
  Position.prototype.makeNull = function () {
    var sp = this.sp;
    this.uMv[sp] = 0; this.uCap[sp] = 0; this.uCast[sp] = this.cast; this.uEp[sp] = this.ep; this.uHalf[sp] = this.half; this.uK1[sp] = this.k1; this.uK2[sp] = this.k2;
    if (this.ep >= 0) { this.k1 ^= ZE1[this.ep]; this.k2 ^= ZE2[this.ep]; this.ep = -1; }
    this.side ^= 1; this.k1 ^= ZS1; this.k2 ^= ZS2; this.half = 0;
    this.sp = sp + 1; this.hk1[this.sp] = this.k1; this.hk2[this.sp] = this.k2; this.ply++;
  };
  Position.prototype.undoNull = function () {
    var sp = --this.sp; this.ply--; this.side ^= 1;
    this.ep = this.uEp[sp]; this.half = this.uHalf[sp]; this.k1 = this.uK1[sp]; this.k2 = this.uK2[sp];
  };
  Position.prototype.legalMoves = function () {
    var buf = [], n = this.gen(buf, true), out = [];
    for (var i = 0; i < n; i++) if (this.makeMove(buf[i])) { this.undo(); out.push(buf[i]); }
    return out;
  };
  Position.prototype.legal = function (m) { return this.legalMoves().indexOf(m) >= 0; };
  Position.prototype.hasLegal = function () {
    var buf = [], n = this.gen(buf, true);
    for (var i = 0; i < n; i++) if (this.makeMove(buf[i])) { this.undo(); return true; }
    return false;
  };
  // the legal move from `from` to `to` (promotion type pr, 0 = none / queen by default), or 0
  Position.prototype.find = function (from, to, pr) {
    var L = this.legalMoves(), hit = 0;
    for (var i = 0; i < L.length; i++) {
      var m = L[i];
      if (FROM(m) !== from || TO(m) !== to) continue;
      if (PROMO(m) === (pr || 0) || (!pr && PROMO(m) === Q)) return m;
      if (!hit) hit = m;
    }
    return pr ? 0 : hit;
  };
  Position.prototype.parseUci = function (s) {
    s = String(s || '');
    if (!/^[a-h][1-8][a-h][1-8][nbrq]?$/.test(s)) return 0;
    var pr = s.length > 4 ? 'nbrq'.indexOf(s[4]) + 2 : 0;
    return this.find(sqOf(s.slice(0, 2)), sqOf(s.slice(2, 4)), pr);
  };
  Position.prototype.isPromotion = function (from, to) {
    var pc = this.b[from];
    return (pc & 7) === P && (to >> 4) === ((pc & 8) ? 0 : 7);
  };
  // how many times the position on the board has stood on the board, this time included
  Position.prototype.repCount = function () {
    var k1 = this.k1, k2 = this.k2, lim = Math.max(0, this.sp - this.half), n = 1;
    for (var i = this.sp - 2; i >= lim; i -= 2) if (this.hk1[i] === k1 && this.hk2[i] === k2) n++;
    return n;
  };
  Position.prototype.repeated = function () {
    var k1 = this.k1, k2 = this.k2, lim = Math.max(0, this.sp - this.half);
    for (var i = this.sp - 4; i >= lim; i -= 2) if (this.hk1[i] === k1 && this.hk2[i] === k2) return true;
    return false;
  };
  // neither side can ever checkmate: kings alone, a single minor piece, or bishops all on squares of one colour
  Position.prototype.insufficient = function () {
    var c = this.cnt;
    if (c[1] || c[9] || c[4] || c[12] || c[5] || c[13]) return false;
    var minors = c[2] + c[10] + c[3] + c[11];
    if (minors <= 1) return true;
    if (c[2] || c[10]) return false;
    var col = -1;
    for (var i = 0; i < 64; i++) {
      var sq = SQS[i], pc = this.b[sq];
      if ((pc & 7) !== B) continue;
      var sc = ((sq >> 4) + (sq & 7)) & 1;
      if (col < 0) col = sc; else if (col !== sc) return false;
    }
    return true;
  };
  // can side `sd` still mate in any way at all (used when the other side's flag falls)
  Position.prototype.canMate = function (sd) {
    var c = this.cnt, o = sd << 3;
    if (c[P | o] || c[R | o] || c[Q | o]) return true;
    var n = c[N | o], bsh = c[B | o];
    if (n + bsh >= 2) {
      if (n === 0) {
        // bishops only: they need squares of both colours
        var col = -1;
        for (var i = 0; i < 64; i++) { var sq = SQS[i]; if (this.b[sq] === (B | o)) { var sc = ((sq >> 4) + (sq & 7)) & 1; if (col < 0) col = sc; else if (col !== sc) return true; } }
        // one colour of bishop can still mate if the defender has pieces of its own to block with
        return this.otherPieces(sd ^ 1);
      }
      return true;
    }
    // a lone minor piece can mate only with the help of enemy pieces that box the king in
    return n + bsh === 1 && this.otherPieces(sd ^ 1);
  };
  Position.prototype.otherPieces = function (sd) {
    var c = this.cnt, o = sd << 3;
    return c[P | o] + c[N | o] + c[B | o] + c[R | o] + c[Q | o] > 0;
  };
  Position.prototype.hasPieces = function (sd) {
    var c = this.cnt, o = sd << 3;
    return c[N | o] + c[B | o] + c[R | o] + c[Q | o] > 0;
  };
  // the result of the game in this position, or null: mate, stalemate, dead position, fifty moves, threefold repetition
  Position.prototype.status = function () {
    if (!this.hasLegal()) return this.inCheck() ? { winner: this.side ^ 1, reason: 'mate' } : { winner: -1, reason: 'stale' };
    if (this.insufficient()) return { winner: -1, reason: 'nomat' };
    if (this.half >= 100) return { winner: -1, reason: 'fifty' };
    if (this.repCount() >= 3) return { winner: -1, reason: 'rep' };
    return null;
  };
  // ----- static exchange: what a capture on a square wins or loses once every attacker has joined in -----
  Position.prototype.lva = function (sq, by) {
    var b = this.b, bb = by << 3, s, i, o, pc, best = -1, bt = 99;
    var pd = by === 0 ? [-15, -17] : [15, 17];
    for (i = 0; i < 2; i++) { s = sq + pd[i]; if (!(s & 0x88) && b[s] === (P | bb)) return s; }
    for (i = 0; i < 8; i++) { s = sq + N_OFF[i]; if (!(s & 0x88) && b[s] === (N | bb)) return s; }
    for (i = 0; i < 8; i++) {
      o = i < 4 ? B_OFF[i] : R_OFF[i - 4]; s = sq + o;
      while (!(s & 0x88)) {
        pc = b[s];
        if (pc) {
          if ((pc & 8) === bb) { var t = pc & 7; if ((t === Q || t === (i < 4 ? B : R)) && t < bt) { bt = t; best = s; } }
          break;
        }
        s += o;
      }
    }
    if (best >= 0) return best;
    for (i = 0; i < 8; i++) { s = sq + K_OFF[i]; if (!(s & 0x88) && b[s] === (K | bb)) return s; }
    return -1;
  };
  var seeGain = new Int32Array(40), seeSq = new Int32Array(40), seePc = new Int32Array(40);
  Position.prototype.see = function (m) {
    var b = this.b, to = TO(m), from = FROM(m), pr = PROMO(m), d = 0, nr = 0;
    var side = this.side, at = b[from] & 7;
    seeGain[0] = (m & F_EP) ? VAL[P] : VAL[b[to] & 7];
    if (pr) { seeGain[0] += VAL[pr] - VAL[P]; at = pr; }
    seeSq[nr] = from; seePc[nr++] = b[from]; b[from] = 0;
    if (m & F_EP) { var cs = to + (side ? 16 : -16); seeSq[nr] = cs; seePc[nr++] = b[cs]; b[cs] = 0; }
    var occ = b[to];
    side ^= 1;
    for (;;) {
      d++;
      seeGain[d] = VAL[at] - seeGain[d - 1];
      if (Math.max(-seeGain[d - 1], seeGain[d]) < 0) break;
      var s = this.lva(to, side);
      if (s < 0) break;
      at = b[s] & 7;
      seeSq[nr] = s; seePc[nr++] = b[s]; b[s] = 0;
      side ^= 1;
    }
    while (--d) seeGain[d - 1] = -Math.max(-seeGain[d - 1], seeGain[d]);
    for (var i = 0; i < nr; i++) b[seeSq[i]] = seePc[i];
    b[to] = occ;
    return seeGain[0];
  };

  // ----- evaluation, from the side to move -----
  var pfW = new Int8Array(10), pfB = new Int8Array(10), minW = new Int8Array(10), maxB = new Int8Array(10), maxW = new Int8Array(10), minB = new Int8Array(10);
  Position.prototype.evaluate = function () {
    var b = this.b, i, sq, pc, t, f, r, s, o, j, n;
    var mg = this.mg[0] - this.mg[1], eg = this.eg[0] - this.eg[1];
    var c = this.cnt;
    // pawn files: counts and the furthest/nearest pawn on each file (files shifted by one so f-1 and f+1 always exist)
    pfW.fill(0); pfB.fill(0); minW.fill(8); maxW.fill(-1); minB.fill(8); maxB.fill(-1);
    for (i = 0; i < 64; i++) {
      sq = SQS[i]; pc = b[sq];
      if ((pc & 7) !== P) continue;
      f = (sq & 7) + 1; r = sq >> 4;
      if (pc === 1) { pfW[f]++; if (r < minW[f]) minW[f] = r; if (r > maxW[f]) maxW[f] = r; }
      else { pfB[f]++; if (r < minB[f]) minB[f] = r; if (r > maxB[f]) maxB[f] = r; }
    }
    var mgx = 0, egx = 0;
    var wk = this.ks[0], bk = this.ks[1];
    for (i = 0; i < 64; i++) {
      sq = SQS[i]; pc = b[sq];
      if (!pc) continue;
      t = pc & 7; f = (sq & 7) + 1; r = sq >> 4;
      var white = pc < 8, sg = white ? 1 : -1, ub = pc & 8;
      if (t === P) {
        var mine = white ? pfW : pfB;
        if (mine[f - 1] === 0 && mine[f + 1] === 0) { mgx -= 8 * sg; egx -= 14 * sg; }
        var passed = white ? (maxB[f - 1] <= r && maxB[f] <= r && maxB[f + 1] <= r) : (minW[f - 1] >= r && minW[f] >= r && minW[f + 1] >= r);
        if (passed) {
          var rr = white ? r : 7 - r, ahead = sq + (white ? 16 : -16);
          var bonusE = PASS_EG[rr];
          // a passer whose way is blocked counts for less; the enemy king near its path makes it weaker too
          if (b[ahead]) bonusE = bonusE >> 1;
          var ek = white ? bk : wk, kd = Math.max(Math.abs((ek >> 4) - (ahead >> 4)), Math.abs((ek & 7) - (ahead & 7)));
          egx += sg * (bonusE + kd * rr);
          mgx += sg * PASS_MG[rr];
        }
      } else if (t === N) {
        n = 0;
        for (j = 0; j < 8; j++) { s = sq + N_OFF[j]; if (!(s & 0x88) && (!b[s] || (b[s] & 8) !== ub)) n++; }
        mgx += sg * (n - 4) * 4; egx += sg * (n - 4) * 4;
      } else if (t === B || t === R || t === Q) {
        n = 0;
        var j0 = t === R ? 4 : 0, j1 = t === B ? 4 : 8;
        for (j = j0; j < j1; j++) {
          o = j < 4 ? B_OFF[j] : R_OFF[j - 4]; s = sq + o;
          while (!(s & 0x88)) { var tp = b[s]; if (!tp) n++; else { if ((tp & 8) !== ub) n++; break; } s += o; }
        }
        if (t === B) { mgx += sg * (n - 6) * 5; egx += sg * (n - 6) * 5; }
        else if (t === R) {
          mgx += sg * (n - 7) * 2; egx += sg * (n - 7) * 4;
          var own = white ? pfW[f] : pfB[f], opp = white ? pfB[f] : pfW[f];
          if (!own) { if (!opp) { mgx += 24 * sg; egx += 10 * sg; } else { mgx += 12 * sg; egx += 5 * sg; } }
          if ((white && r === 6) || (!white && r === 1)) { mgx += 8 * sg; egx += 18 * sg; }
        } else { mgx += sg * (n - 13); egx += sg * (n - 13) * 2; }
      } else if (t === K) {
        // a pawn shield in front of a king on its first ranks, in the middlegame
        if ((white && r <= 1) || (!white && r >= 6)) {
          var sh = 0, fwd = white ? 16 : -16;
          for (j = -1; j <= 1; j++) {
            var ff = (sq & 7) + j; if (ff < 0 || ff > 7) continue;
            var s1 = sq + fwd + j, s2 = s1 + fwd, mp = P | ub;
            if (!(s1 & 0x88) && b[s1] === mp) sh += 12; else if (!(s2 & 0x88) && b[s2] === mp) sh += 6;
            else { sh -= 10; if (!(white ? pfW : pfB)[ff + 1]) sh -= 8; }
          }
          mgx += sg * sh;
        } else mgx -= sg * 20;
      }
    }
    // doubled pawns
    for (f = 1; f <= 8; f++) { if (pfW[f] > 1) { mgx -= 10 * (pfW[f] - 1); egx -= 20 * (pfW[f] - 1); } if (pfB[f] > 1) { mgx += 10 * (pfB[f] - 1); egx += 20 * (pfB[f] - 1); } }
    if (c[3] >= 2) { mgx += 25; egx += 45; }
    if (c[11] >= 2) { mgx -= 25; egx -= 45; }
    var ph = this.ph > 24 ? 24 : this.ph;
    var v = (((mg + mgx) * ph + (eg + egx) * (24 - ph)) / 24) | 0;
    // endings: a side with no pawns needs more than a minor piece extra to win; and drive a lone king to the edge
    var wp = c[1], bp = c[9], wnp = c[2] * 3 + c[3] * 3 + c[4] * 5 + c[5] * 9, bnp = c[10] * 3 + c[11] * 3 + c[12] * 5 + c[13] * 9;
    if (v > 0 && !wp && wnp - bnp <= 3) v = wnp >= 5 ? v >> 2 : v >> 3;
    else if (v < 0 && !bp && bnp - wnp <= 3) v = bnp >= 5 ? -((-v) >> 2) : -((-v) >> 3);
    if (ph <= 8) {
      var lead = wnp + wp - bnp - bp;
      if ((lead >= 4 && !bp) || (lead <= -4 && !wp)) {
        var win = lead > 0 ? 0 : 1, lk = this.ks[win ^ 1], wk2 = this.ks[win];
        var cr = lk >> 4, cf = lk & 7, cmd = Math.max(3 - cr, cr - 4) + Math.max(3 - cf, cf - 4);
        var dist = Math.abs((lk >> 4) - (wk2 >> 4)) + Math.abs((lk & 7) - (wk2 & 7));
        var mop = cmd * 12 + (14 - dist) * 5;
        v += win ? -mop : mop;
      }
    }
    return (this.side ? -v : v) + 12;
  };

  // ===================== the search =====================
  var TT_BITS = 19, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
  var LMR = [];
  for (var d0 = 0; d0 < 64; d0++) { LMR.push(new Int8Array(64)); for (var m0 = 1; m0 < 64; m0++) LMR[d0][m0] = d0 ? Math.floor(0.7 + Math.log(d0) * Math.log(m0) / 2.3) : 0; }
  function Search(pos) {
    this.pos = pos;
    this.ttL = new Int32Array(TT_SIZE); this.ttM = new Int32Array(TT_SIZE); this.ttV = new Int16Array(TT_SIZE);
    this.ttD = new Int8Array(TT_SIZE); this.ttF = new Uint8Array(TT_SIZE);
    this.hist = new Int32Array(2048); this.killers = new Int32Array(MAXPLY * 2);
    this.mv = []; this.sc = []; this.pvT = []; this.pvLen = new Int32Array(MAXPLY + 2);
    for (var i = 0; i <= MAXPLY + 1; i++) { this.mv.push(new Int32Array(256)); this.sc.push(new Int32Array(256)); this.pvT.push(new Int32Array(MAXPLY + 2)); }
    this.nodes = 0; this.stop = false; this.deadline = 0; this.nodeLimit = 0;
  }
  Search.prototype.resetTables = function () { this.ttF.fill(0); this.hist.fill(0); this.killers.fill(0); };
  Search.prototype.checkTime = function () {
    if ((this.deadline && Date.now() > this.deadline) || (this.nodeLimit && this.nodes > this.nodeLimit)) this.stop = true;
  };
  Search.prototype.store = function (depth, flag, v, m, ply) {
    var pos = this.pos, i = pos.k1 & TT_MASK;
    if (this.ttF[i] && this.ttL[i] === pos.k2 && this.ttD[i] > depth && flag !== 3) return;
    if (v > WIN) v += ply; else if (v < -WIN) v -= ply;
    this.ttL[i] = pos.k2; this.ttM[i] = m; this.ttV[i] = v; this.ttD[i] = depth; this.ttF[i] = flag;
  };
  Search.prototype.order = function (moves, scores, n, ttMove, ply) {
    var b = this.pos.b, k1 = this.killers[ply * 2], k2 = this.killers[ply * 2 + 1];
    for (var i = 0; i < n; i++) {
      var m = moves[i], s;
      if (m === ttMove) s = 10000000;
      else if (m & F_CAP) {
        var victim = (m & F_EP) ? P : b[TO(m)] & 7, att = b[FROM(m)] & 7;
        s = 1000000 + VAL[victim] * 10 - att;
        if (VAL[att] > VAL[victim] && this.pos.see(m) < 0) s = 200000 + VAL[victim] * 10 - att;
        if (PROMO(m) === Q) s += 900000;
      } else if (PROMO(m)) s = PROMO(m) === Q ? 1800000 : 100;
      else if (m === k1) s = 900000;
      else if (m === k2) s = 800000;
      else s = this.hist[(b[FROM(m)] << 7) | TO(m)];
      scores[i] = s;
    }
  };
  function pick(moves, scores, n, i) {
    var bi = i, bs = scores[i];
    for (var j = i + 1; j < n; j++) if (scores[j] > bs) { bs = scores[j]; bi = j; }
    if (bi !== i) { var t = moves[i]; moves[i] = moves[bi]; moves[bi] = t; t = scores[i]; scores[i] = scores[bi]; scores[bi] = t; }
    return moves[i];
  }
  Search.prototype.qs = function (alpha, beta, ply) {
    var pos = this.pos;
    this.pvLen[ply] = ply;
    if ((++this.nodes & 2047) === 0) this.checkTime();
    if (this.stop) return 0;
    var stand = pos.evaluate();
    if (ply >= MAXPLY) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    var moves = this.mv[ply], scores = this.sc[ply], n = pos.gen(moves, false), b = pos.b;
    for (var i = 0; i < n; i++) {
      var m = moves[i], victim = (m & F_EP) ? P : b[TO(m)] & 7;
      scores[i] = VAL[victim] * 10 - (b[FROM(m)] & 7) + (PROMO(m) ? VAL[PROMO(m)] * 10 : 0);
    }
    var best = stand;
    for (i = 0; i < n; i++) {
      m = pick(moves, scores, n, i);
      var pr = PROMO(m);
      if (!pr) {
        victim = (m & F_EP) ? P : b[TO(m)] & 7;
        if (stand + VAL[victim] + 180 < alpha) continue;
        if (VAL[b[FROM(m)] & 7] > VAL[victim] && pos.see(m) < 0) continue;
      } else if (pr !== Q && pr !== N) continue;
      if (!pos.makeMove(m)) continue;
      var v = -this.qs(-beta, -alpha, ply + 1);
      pos.undo();
      if (this.stop) return 0;
      if (v > best) {
        best = v;
        if (v > alpha) { alpha = v; if (v >= beta) break; }
      }
    }
    return best;
  };
  Search.prototype.ab = function (alpha, beta, depth, ply, nullOk) {
    var pos = this.pos;
    this.pvLen[ply] = ply;
    if (ply) {
      if (pos.half >= 100 || pos.repeated() || pos.insufficient()) return 0;
      // mate distance pruning
      if (alpha < -MATE + ply) alpha = -MATE + ply;
      if (beta > MATE - ply - 1) beta = MATE - ply - 1;
      if (alpha >= beta) return alpha;
    }
    var inCheck = pos.attacked(pos.ks[pos.side], pos.side ^ 1);
    if (inCheck) depth++;
    if (depth <= 0) return this.qs(alpha, beta, ply);
    if ((++this.nodes & 2047) === 0) this.checkTime();
    if (this.stop) return 0;
    if (ply >= MAXPLY) return pos.evaluate();
    var pv = beta - alpha > 1, ti = pos.k1 & TT_MASK, ttMove = 0;
    if (this.ttF[ti] && this.ttL[ti] === pos.k2) {
      ttMove = this.ttM[ti];
      if (!pv && ply && this.ttD[ti] >= depth) {
        var tv = this.ttV[ti], fl = this.ttF[ti];
        if (tv > WIN) tv -= ply; else if (tv < -WIN) tv += ply;
        if (fl === 3 || (fl === 2 && tv >= beta) || (fl === 1 && tv <= alpha)) return tv;
      }
    }
    var ev = inCheck ? -INF : pos.evaluate();
    if (!pv && !inCheck && ply) {
      // the position is so good that even a margin per ply of depth keeps it above beta
      if (depth <= 6 && ev - 85 * depth >= beta && beta < WIN && beta > -WIN) return ev - 85 * depth;
      if (nullOk && depth >= 3 && ev >= beta && pos.hasPieces(pos.side)) {
        var rn = 3 + (depth >> 2) + Math.min(2, ((ev - beta) / 200) | 0);
        pos.makeNull();
        var nv = -this.ab(-beta, -beta + 1, depth - 1 - rn, ply + 1, false);
        pos.undoNull();
        if (this.stop) return 0;
        if (nv >= beta) return nv >= WIN ? beta : nv;
      }
    }
    var moves = this.mv[ply], scores = this.sc[ply], n = pos.gen(moves, true);
    this.order(moves, scores, n, ttMove, ply);
    var best = -INF, bestMove = 0, legal = 0, a0 = alpha, b = pos.b;
    var k1 = this.killers[ply * 2], k2 = this.killers[ply * 2 + 1];
    var futile = !pv && !inCheck && depth <= 3 && ev + 110 * depth + 60 <= alpha;
    for (var i = 0; i < n; i++) {
      var m = pick(moves, scores, n, i);
      var quiet = !(m & F_CAP) && !PROMO(m);
      var hi = (b[FROM(m)] << 7) | TO(m);
      if (!pos.makeMove(m)) continue;
      legal++;
      var gives = pos.attacked(pos.ks[pos.side], pos.side ^ 1);
      if (quiet && !gives && legal > 1 && best > -WIN) {
        if (futile) { pos.undo(); continue; }
        // late quiet moves at shallow depth are rarely worth a look
        if (!pv && !inCheck && depth <= 4 && legal > 4 + depth * depth * 2) { pos.undo(); continue; }
      }
      var v;
      if (legal === 1) v = -this.ab(-beta, -alpha, depth - 1, ply + 1, true);
      else {
        var red = 0;
        if (depth >= 3 && quiet && !inCheck && !gives && legal > 3 && m !== k1 && m !== k2) {
          red = LMR[Math.min(depth, 63)][Math.min(legal, 63)];
          if (pv) red--;
          if (this.hist[hi] > 4000) red--;
          if (red < 0) red = 0; else if (red > depth - 2) red = depth - 2;
        }
        v = -this.ab(-alpha - 1, -alpha, depth - 1 - red, ply + 1, true);
        if (v > alpha && red) v = -this.ab(-alpha - 1, -alpha, depth - 1, ply + 1, true);
        if (v > alpha && v < beta) v = -this.ab(-beta, -alpha, depth - 1, ply + 1, true);
      }
      pos.undo();
      if (this.stop) return 0;
      if (v > best) {
        best = v; bestMove = m;
        if (v > alpha) {
          alpha = v;
          var row = this.pvT[ply], nxt = this.pvT[ply + 1], len = this.pvLen[ply + 1];
          row[ply] = m;
          for (var j = ply + 1; j < len; j++) row[j] = nxt[j];
          this.pvLen[ply] = len > ply + 1 ? len : ply + 1;
          if (v >= beta) {
            if (quiet) {
              if (m !== k1) { this.killers[ply * 2 + 1] = k1; this.killers[ply * 2] = m; }
              var h = this.hist[hi] + depth * depth;
              this.hist[hi] = h > 60000 ? 60000 : h;
            }
            break;
          }
        }
      } else if (quiet && this.hist[hi] > 0) this.hist[hi] -= 1;
    }
    if (!legal) return inCheck ? -MATE + ply : 0;
    this.store(depth, best >= beta ? 2 : best > a0 ? 3 : 1, best, bestMove, ply);
    return best;
  };
  Search.prototype.pvLine = function () {
    var out = [], n = this.pvLen[0];
    for (var i = 0; i < n && i < 40; i++) out.push(this.pvT[0][i]);
    return out;
  };
  // iterative deepening. opt: timeMs, maxDepth, nodes
  Search.prototype.think = function (opt) {
    opt = opt || {};
    var pos = this.pos, t0 = Date.now();
    pos.ply = 0;
    this.nodes = 0; this.stop = false;
    this.deadline = opt.timeMs ? t0 + opt.timeMs : 0;
    this.nodeLimit = opt.nodes || 0;
    for (var i = 0; i < 2048; i++) this.hist[i] >>= 3;
    this.killers.fill(0);
    var legal = pos.legalMoves();
    if (!legal.length) return { mv: 0, vl: pos.inCheck() ? -MATE : 0, depth: 0, pv: [], nodes: 0 };
    var best = legal[0], bestV = 0, done = 0, pv = [best], maxD = opt.maxDepth || 60;
    for (var d = 1; d <= maxD; d++) {
      var delta = 28, a = -INF, b = INF, v;
      if (d >= 5 && Math.abs(bestV) < WIN) { a = bestV - delta; b = bestV + delta; }
      for (;;) {
        v = this.ab(a, b, d, 0, true);
        if (this.stop) break;
        if (v <= a) { b = (a + b) >> 1; a = Math.max(-INF, v - delta); delta += delta; }
        else if (v >= b) { b = Math.min(INF, v + delta); delta += delta; }
        else break;
        if (delta > 700) { a = -INF; b = INF; }
      }
      if (this.stop) {
        // an unfinished iteration still counts if it already found a better first move
        if (d > 1 && this.pvLen[0] > 0 && this.pvT[0][0] && this.pvT[0][0] !== best && legal.indexOf(this.pvT[0][0]) >= 0 && v > bestV + 30) { best = this.pvT[0][0]; pv = this.pvLine(); }
        break;
      }
      bestV = v; done = d;
      if (this.pvLen[0] > 0 && legal.indexOf(this.pvT[0][0]) >= 0) { best = this.pvT[0][0]; pv = this.pvLine(); }
      if (Math.abs(v) > WIN && d >= 2 * (MATE - Math.abs(v)) + 2) break;
      if (opt.timeMs && Date.now() - t0 > opt.timeMs * 0.52) break;
      if (opt.nodes && this.nodes > opt.nodes * 0.6) break;
      if (legal.length === 1 && d >= 4 && !opt.full) break;
    }
    return { mv: best, vl: bestV, depth: done, pv: pv, nodes: this.nodes, ms: Date.now() - t0 };
  };
  // every legal move with its score at a fixed depth (for the weaker levels, which choose among them)
  Search.prototype.rootScores = function (depth) {
    var pos = this.pos;
    pos.ply = 0; this.nodes = 0; this.stop = false; this.deadline = Date.now() + 8000; this.nodeLimit = 0;
    for (var d = 1; d < depth; d++) this.ab(-INF, INF, d, 0, true);
    var list = pos.legalMoves(), out = [];
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      pos.makeMove(m);
      var v = -this.ab(-INF, INF, depth - 1, 1, true);
      pos.undo();
      out.push({ mv: m, vl: v });
    }
    out.sort(function (x, y) { return y.vl - x.vl; });
    return out;
  };

  // the best few moves, each with its line (for exploring a position): a normal search first, then every root move is
  // scored one ply shallower with the table it left behind, then a short search after each runner-up gives its line
  Search.prototype.multi = function (timeMs, n) {
    var pos = this.pos, t0 = Date.now(), legal = pos.legalMoves();
    if (!legal.length) return { lines: [], depth: 0 };
    var first = this.think({ timeMs: timeMs * 0.5, full: true }), depth = Math.max(1, first.depth - 1), out = [];
    pos.ply = 0; this.stop = false; this.nodeLimit = 0; this.deadline = t0 + timeMs * 1.5;
    for (var i = 0; i < legal.length; i++) {
      var m = legal[i];
      pos.makeMove(m);
      var v = -this.ab(-INF, INF, depth - 1, 1, true);
      pos.undo();
      if (this.stop) break;
      out.push({ mv: m, vl: v });
    }
    pos.ply = 0;
    if (!out.some(function (e) { return e.mv === first.mv; })) out.push({ mv: first.mv, vl: first.vl });
    out.sort(function (x, y) { return y.vl - x.vl; });
    // the deeper search knows the best move better: keep it first when the shallow scores disagree only a little
    var fi = out.findIndex(function (e) { return e.mv === first.mv; });
    if (fi > 0 && out[0].vl - out[fi].vl < 60) { var f = out.splice(fi, 1)[0]; out.unshift(f); }
    if (out[0].mv === first.mv) out[0].vl = first.vl;
    // scores never rise down the list, so the order on screen always reads best first
    for (var k = 1; k < out.length; k++) if (out[k].vl > out[k - 1].vl) out[k].vl = out[k - 1].vl;
    var top = out.slice(0, n || 3), lines = [];
    for (var j = 0; j < top.length; j++) {
      var e = top[j];
      if (e.mv === first.mv) { lines.push({ mv: e.mv, vl: e.vl, pv: first.pv.slice() }); continue; }
      pos.makeMove(e.mv);
      var r = pos.hasLegal() ? this.think({ timeMs: Math.max(60, timeMs * 0.12), full: true }) : { pv: [] };
      pos.undo(); pos.ply = 0;
      lines.push({ mv: e.mv, vl: e.vl, pv: [e.mv].concat(r.pv || []) });
    }
    return { lines: lines, depth: first.depth };
  };

  // ===================== opening book: main lines of the popular openings, for variety =====================
  var BOOK = [
    'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8',
    'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4 e4d6 b5c6 d7c6 d4e5 d6f5',
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8 c4b3 a7a6',
    'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 c2c3 d7d6 e1g1 e8g8',
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4 c5b4 c2c3 b4a5 d2d4 e5d4',
    'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5 d8e7',
    'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 f8c5 d4b3 c5b6 a2a4 a7a6',
    'e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 f1b5 f8b4 e1g1 e8g8 d2d3 d7d6',
    'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5 f1d3 b8c6',
    'e2e4 e7e5 b1c3 g8f6 f2f4 d7d5 f4e5 f6e4 g1f3 f8e7',
    'e2e4 e7e5 f2f4 e5f4 g1f3 g7g5 h2h4 g5g4 f3e5 g8f6',
    'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3 c8e6',
    'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 c1e3 f8g7 f2f3 e8g8 d1d2 b8c6',
    'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5 d4b5 d7d6 c1g5 a7a6',
    'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6 f1d3 g8f6 e1g1 d8c7',
    'e2e4 c7c5 c2c3 g8f6 e4e5 f6d5 d2d4 c5d4 g1f3 b8c6 c3d4 d7d6',
    'e2e4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 d2d3 d7d6',
    'e2e4 c7c5 g1f3 d7d6 f1b5 c8d7 b5d7 d8d7 e1g1 b8c6 c2c3 g8f6',
    'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7 g5e7 d8e7',
    'e2e4 e7e6 d2d4 d7d5 b1c3 f8b4 e4e5 c7c5 a2a3 b4c3 b2c3 g8e7',
    'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6 a2a3 c5c4',
    'e2e4 e7e6 d2d4 d7d5 b1d2 g8f6 e4e5 f6d7 f1d3 c7c5 c2c3 b8c6',
    'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6 g1f3 b8d7',
    'e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5 c1e3',
    'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c8f5 f1c4 e7e6',
    'e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3 c8g4 f1e2 e7e6 e1g1 f8e7',
    'e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7 f1e2 e8g8 e1g1 c7c6',
    'e2e4 g7g6 d2d4 f8g7 b1c3 d7d6 c1e3 a7a6 d1d2 b7b5',
    'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6 g5h4 b7b6',
    'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c4d5 e6d5 c1g5 c7c6 e2e3 f8e7 f1d3',
    'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5 e1g1 a7a6',
    'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5 e2e3 e7e6 f1c4 f8b4',
    'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6 e2e3 b8d7 f1d3 d5c4 d3c4 b7b5',
    'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 e1g1 b8c6',
    'd2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7 f1c4 c7c5',
    'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5 g1f3 c7c5 e1g1',
    'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 d1c2 e8g8 a2a3 b4c3 c2c3 b7b6',
    'd2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8a6 b2b3 f8b4 c1d2 b4e7',
    'd2d4 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 f8e7 g1f3 e8g8 e1g1 d5c4',
    'd2d4 g8f6 c2c4 c7c5 d4d5 e7e6 b1c3 e6d5 c4d5 d7d6 e2e4 g7g6',
    'd2d4 f7f5 g2g3 g8f6 f1g2 g7g6 g1f3 f8g7 e1g1 e8g8 c2c4 d7d6',
    'd2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6 g1f3 e7e6 b1d2 f8d6',
    'd2d4 g8f6 g1f3 d7d5 c1f4 e7e6 e2e3 c7c5 c2c3 b8c6 b1d2 f8d6',
    'd2d4 g8f6 c1g5 e7e6 e2e4 h7h6 g5f6 d8f6 b1c3 d7d6',
    'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5 c4d5 f6d5 f1g2 d5b6',
    'c2c4 g8f6 b1c3 e7e6 e2e4 d7d5 e4e5 d5d4 e5f6 d4c3',
    'c2c4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 g1f3 g8f6 e1g1 e8g8',
    'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7 d2d3 e8g8 b1d2 c7c5',
    'g1f3 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 d2d4 e8g8'
  ];
  var bookLines = null;
  function bookMove(pos) {
    if (!pos.fromStart || pos.sp > 18) return 0;
    if (!bookLines) bookLines = BOOK.map(function (s) { return s.split(' '); });
    var played = [];
    for (var i = 0; i < pos.sp; i++) played.push(uci(pos.uMv[i]));
    var cand = {}, tot = 0;
    bookLines.forEach(function (L) {
      if (L.length <= played.length) return;
      for (var j = 0; j < played.length; j++) if (L[j] !== played[j]) return;
      cand[L[played.length]] = (cand[L[played.length]] || 0) + 1; tot++;
    });
    if (!tot) return 0;
    var r = Math.random() * tot;
    for (var k in cand) { r -= cand[k]; if (r <= 0) return pos.parseUci(k); }
    return 0;
  }

  // ===================== the computer's levels =====================
  // The weaker levels search to a fixed depth (the same strength on any phone), score every move, and pick among the
  // ones that lose at most `cap` centipawns, favouring the better ones (temperature `temp`). With chance `slip` they
  // make a real oversight instead (a move that loses more than cap, up to slipCap). `mate`: chance a mate is seen.
  // The strong levels search the whole time they are given.
  var LEVELS = [
    { depth: 1, temp: 140, cap: 400, slip: .14, slipCap: 1300, mate: .4, book: false },
    { depth: 2, temp: 85, cap: 240, slip: .075, slipCap: 900, mate: .75, book: true },
    { depth: 3, temp: 60, cap: 160, slip: .045, slipCap: 650, mate: .9, book: true },
    { depth: 4, temp: 34, cap: 100, slip: .022, slipCap: 420, mate: 1, book: true },
    { depth: 5, temp: 16, cap: 55, slip: .008, slipCap: 280, mate: 1, book: true },
    { time: 1000, book: true },
    { time: 3200, book: true }
  ];
  function pickWeak(list, L) {
    var cl = function (v) { return v > 3000 ? 3000 : v < -3000 ? -3000 : v; }, top = cl(list[0].vl);
    if (list[0].vl > WIN && Math.random() < L.mate) return list[0];
    var loss = function (e) { return top - cl(e.vl); };
    var pool = list.filter(function (e) { return loss(e) <= L.cap && (e.vl > -WIN || list[0].vl <= -WIN); });
    var w = function (e) { return Math.exp(-loss(e) / L.temp); };
    if (L.slip && Math.random() < L.slip) {
      var bad = list.filter(function (e) { return loss(e) > L.cap && loss(e) <= L.slipCap && e.vl > -WIN; });
      if (bad.length) { pool = bad; w = function () { return 1; }; }
    }
    if (!pool.length) return list[0];
    var tot = 0; pool.forEach(function (e) { tot += w(e); });
    var r = Math.random() * tot;
    for (var i = 0; i < pool.length; i++) { r -= w(pool[i]); if (r <= 0) return pool[i]; }
    return pool[0];
  }
  function aiMove(search, level) {
    var L = LEVELS[level] || LEVELS[2], p = search.pos;
    if (L.book) { var bm = bookMove(p); if (bm) return { mv: bm, vl: 0, depth: 0, pv: [bm], book: true }; }
    if (L.depth) {
      search.resetTables();
      var list = search.rootScores(L.depth);
      if (!list.length) return { mv: 0, vl: p.inCheck() ? -MATE : 0, pv: [] };
      var e = pickWeak(list, L);
      return { mv: e.mv, vl: e.vl, depth: L.depth, pv: [e.mv] };
    }
    return search.think({ timeMs: L.time });
  }

  // ===================== notation =====================
  // standard algebraic notation (Nf3, exd5, O-O, e8=Q+, Qh7#), in English letters; the page swaps in figurines or Chinese
  function san(pos, m) {
    var from = FROM(m), to = TO(m), pr = PROMO(m), pc = pos.b[from], t = pc & 7, s;
    if (m & F_CASTLE) s = to > from ? 'O-O' : 'O-O-O';
    else if (t === P) {
      s = (m & F_CAP) ? FILES[from & 7] + 'x' + sqName(to) : sqName(to);
      if (pr) s += '=' + LET[pr];
    } else {
      s = LET[t];
      var L = pos.legalMoves(), amb = false, sf = false, sr = false;
      for (var i = 0; i < L.length; i++) {
        var o = L[i];
        if (TO(o) !== to || FROM(o) === from || pos.b[FROM(o)] !== pc) continue;
        amb = true;
        if ((FROM(o) & 7) === (from & 7)) sf = true;
        if ((FROM(o) >> 4) === (from >> 4)) sr = true;
      }
      if (amb) s += !sf ? FILES[from & 7] : !sr ? String((from >> 4) + 1) : sqName(from);
      if (m & F_CAP) s += 'x';
      s += sqName(to);
    }
    if (pos.makeMove(m)) {
      if (pos.inCheck()) s += pos.hasLegal() ? '+' : '#';
      pos.undo();
    }
    return s;
  }
  // a SAN string back to a move in this position (for pasted game records), or 0
  function parseSan(pos, s) {
    s = String(s || '').replace(/[+#!?]+$/, '').replace(/0/g, 'O');
    var L = pos.legalMoves();
    for (var i = 0; i < L.length; i++) if (san(pos, L[i]).replace(/[+#]$/, '') === s) return L[i];
    return 0;
  }
  function perft(pos, depth) {
    if (depth === 0) return 1;
    var buf = [], n = pos.gen(buf, true), total = 0;
    for (var i = 0; i < n; i++) {
      if (!pos.makeMove(buf[i])) continue;
      total += depth === 1 ? 1 : perft(pos, depth - 1);
      pos.undo();
    }
    return total;
  }

  var api = {
    Position: Position, Search: Search, LEVELS: LEVELS, aiMove: aiMove, bookMove: bookMove, pickWeak: pickWeak,
    san: san, parseSan: parseSan, uci: uci, perft: perft, sqName: sqName, sqOf: sqOf,
    FROM: FROM, TO: TO, PROMO: PROMO, F_CAP: F_CAP, F_EP: F_EP, F_CASTLE: F_CASTLE, F_DBL: F_DBL,
    MATE: MATE, WIN: WIN, START: START, BOOK: BOOK, VAL: VAL
  };

  if (isWorker) {
    var wpos = new Position(), wsearch = new Search(wpos);
    self.onmessage = function (e) {
      var m = e.data;
      try {
        wpos.fromMoves(m.moves || [], m.fen);
        if (m.type === 'ai') {
          var r = aiMove(wsearch, m.level);
          self.postMessage({ type: 'ai', id: m.id, mv: uci(r.mv), vl: r.vl, depth: r.depth || 0, pv: (r.pv || []).map(uci) });
        } else if (m.type === 'multi') {
          var mr = wpos.hasLegal() ? wsearch.multi(m.timeMs || 1200, m.n || 3) : { lines: [], depth: 0 };
          self.postMessage({ type: 'multi', id: m.id, depth: mr.depth, lines: mr.lines.map(function (l) { return { mv: uci(l.mv), vl: l.vl, pv: l.pv.map(uci) }; }) });
        } else if (m.type === 'analyze') {
          var res = wpos.hasLegal() ? wsearch.think({ timeMs: m.timeMs, maxDepth: m.maxDepth, full: true }) : { mv: 0, vl: wpos.inCheck() ? -MATE : 0, pv: [], depth: 0 };
          self.postMessage({ type: 'analyze', id: m.id, mv: uci(res.mv), vl: res.vl, depth: res.depth, pv: (res.pv || []).map(uci) });
        }
      } catch (err) { self.postMessage({ type: 'error', id: m.id, msg: String(err && err.stack || err) }); }
    };
  }
  return api;
}
if (typeof module !== 'undefined') module.exports = ChessEngine;
