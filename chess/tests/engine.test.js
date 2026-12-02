// node chess/tests/engine.test.js [quick]
// Move generation against the published perft counts, then the rules the page relies on: castling, en passant,
// promotion, check, mate, stalemate, the draw rules, notation, FEN, the opening book and the computer's levels.
const ChessEngine = require('../src/engine.js');
const E = ChessEngine(false);
const quick = process.argv[2] === 'quick';
let fails = 0, passes = 0;
function ok(cond, msg) { if (cond) passes++; else { fails++; console.log('FAIL', msg); } }
function eq(a, b, msg) { ok(a === b, `${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); }
const pos = fen => { const p = new E.Position(); if (fen && !p.setFen(fen)) throw new Error('bad fen ' + fen); return p; };
const play = (p, list) => { for (const s of list.split(' ').filter(Boolean)) { const m = p.parseUci(s) || E.parseSan(p, s); if (!m) throw new Error('illegal ' + s + ' in ' + p.fen()); p.makeMove(m); } return p; };

// ---- perft (chessprogramming.org "Perft Results") ----
const PERFT = [
  ['start', E.START, [20, 400, 8902, 197281, 4865609]],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862, 4085603]],
  ['pos3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238, 674624]],
  ['pos4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467, 422333]],
  ['pos4 mirrored', 'r2q1rk1/pP1p2pp/Q4n2/bbp1p3/Np6/1B3NBn/pPPP1PPP/R3K2R b KQ - 0 1', [6, 264, 9467, 422333]],
  ['pos5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379, 2103487]],
  ['pos6', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890, 3894594]],
];
const t0 = Date.now();
for (const [name, fen, counts] of PERFT) {
  const p = pos(fen), k1 = p.k1, k2 = p.k2, f0 = p.fen();
  const max = quick ? Math.min(counts.length, 3) : counts.length;
  for (let d = 1; d <= max; d++) eq(E.perft(p, d), counts[d - 1], `perft ${name} depth ${d}`);
  ok(p.k1 === k1 && p.k2 === k2 && p.fen() === f0, `${name}: the position is unchanged after perft`);
}
console.log(`perft done in ${Date.now() - t0} ms`);

// ---- incremental hash and evaluation match a fresh position after random games ----
{
  let bad = 0;
  for (let g = 0; g < 60; g++) {
    const p = pos();
    for (let i = 0; i < 160; i++) {
      const L = p.legalMoves(); if (!L.length) break;
      p.makeMove(L[Math.random() * L.length | 0]);
      const q = pos(p.fen());
      if (q.k1 !== p.k1 || q.k2 !== p.k2 || q.mg[0] !== p.mg[0] || q.eg[1] !== p.eg[1] || q.ph !== p.ph) { bad++; break; }
    }
    while (p.sp) p.undo();
    if (p.fen() !== E.START) bad++;
  }
  eq(bad, 0, 'hash, material and undo stay right through random games');
}

// ---- castling ----
{
  let p = pos('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const L = p.legalMoves().map(E.uci);
  ok(L.includes('e1g1') && L.includes('e1c1'), 'both castlings allowed');
  p = pos('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1');  // f2 rook guards f1... and checks? no: f2 attacks f1 and f-file
  ok(!p.legalMoves().map(E.uci).includes('e1g1'), 'no castling through an attacked square');
  p = pos('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'); play(p, 'a1b1 a8b8');
  const L2 = p.legalMoves().map(E.uci);
  ok(!L2.includes('e1c1') && L2.includes('e1g1'), 'a moved rook loses its castling');
  p = pos('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  ok(!pos('r3k2r/8/8/8/4r3/8/8/R3K2R w KQkq - 0 1').legalMoves().map(E.uci).some(m => m == 'e1g1' || m == 'e1c1'), 'no castling out of check');
  ok(!pos('r3k2r/8/8/8/8/8/8/RN2K2R w KQkq - 0 1').legalMoves().map(E.uci).includes('e1c1'), 'no castling through a piece');
  ok(pos('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1').legalMoves().map(E.uci).includes('e1c1') && pos('1r2k2r/8/8/8/8/8/8/R3K2R b KQk - 0 1').legalMoves().map(E.uci).includes('e8g8'), 'queen side castling only needs b1 empty, not safe');
  ok(pos('r3k2r/8/8/8/4b3/8/8/R3K2R w KQkq - 0 1').legalMoves().map(E.uci).includes('e1c1'), 'b1 attacked does not stop castling long');
  p = pos('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'); play(p, 'e1g1');
  eq(p.fen().split(' ')[0], 'r3k2r/8/8/8/8/8/8/R4RK1', 'king and rook land on g1 and f1');
  eq(p.fen().split(' ')[2], 'kq', 'white loses both rights after castling');
  p.undo(); eq(p.fen(), 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'castling undoes');
  p = pos('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'); play(p, 'a1a8');
  eq(p.fen().split(' ')[2], 'Kk', 'taking a rook in its corner removes that castling');
}
// ---- en passant ----
{
  const p = pos('4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1');
  play(p, 'e2e4');
  eq(p.fen().split(' ')[3], 'e3', 'en passant square after the double step');
  ok(p.legalMoves().map(E.uci).includes('d4e3'), 'en passant capture offered');
  play(p, 'd4e3');
  eq(p.fen().split(' ')[0], '4k3/8/8/8/8/4p3/8/4K3', 'en passant removes the pawn that passed');
  const q = pos('4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1'); play(q, 'e2e4 e8d8 e1d1');
  ok(!q.legalMoves().map(E.uci).includes('d4e3'), 'en passant only right away');
  const r = pos('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'); play(r, 'e2e4');
  eq(r.fen().split(' ')[3], '-', 'no en passant square when no pawn can take');
  // en passant that would expose the king along the rank is illegal
  const s = pos('8/8/8/K2pP2r/8/8/8/7k w - d6 0 1');
  ok(!s.legalMoves().map(E.uci).includes('e5d6'), 'en passant that uncovers a check along the rank is illegal');
}
// ---- promotion ----
{
  const p = pos('8/4P3/8/8/8/8/k7/4K3 w - - 0 1');
  const L = p.legalMoves().map(E.uci).filter(m => m.startsWith('e7e8'));
  eq(L.sort().join(), 'e7e8b,e7e8n,e7e8q,e7e8r', 'four promotions');
  ok(p.isPromotion(E.sqOf('e7'), E.sqOf('e8')), 'isPromotion');
  play(p, 'e7e8n');
  eq(p.fen().split(' ')[0], '4N3/8/8/8/8/8/k7/4K3', 'promotes to the chosen piece');
  eq(E.uci(pos('8/4P3/8/8/8/8/k7/4K3 w - - 0 1').find(E.sqOf('e7'), E.sqOf('e8'))), 'e7e8q', 'a promotion without a choice becomes a queen');
  const q = pos('3r4/4P3/8/8/8/8/k7/4K3 w - - 0 1');
  eq(E.san(q, q.parseUci('e7d8q')), 'exd8=Q', 'capture-promotion notation');
}
// ---- check, mate, stalemate ----
{
  const fool = play(pos(), 'f2f3 e7e5 g2g4 d8h4');
  eq(JSON.stringify(fool.status()), JSON.stringify({ winner: 1, reason: 'mate' }), "fool's mate is mate for black");
  const sch = play(pos(), 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#');
  eq(sch.status() && sch.status().reason, 'mate', "scholar's mate");
  const st = pos('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  eq(JSON.stringify(st.status()), JSON.stringify({ winner: -1, reason: 'stale' }), 'stalemate is a draw');
  ok(pos('4k3/8/8/8/8/8/8/4K2R b K - 0 1').status() === null, 'an ordinary position goes on');
  const chk = pos('4k3/8/8/8/8/8/8/4K2R w K - 0 1'); play(chk, 'h1h8');
  ok(chk.inCheck(), 'rook check');
  eq(chk.attackers(chk.ks[1], 0).map(E.sqName).join(), 'h8', 'attackers() finds the checking piece');
}
// ---- draws ----
{
  eq(pos('8/8/4k3/8/8/2K5/8/8 w - - 0 1').status().reason, 'nomat', 'king against king');
  eq(pos('8/8/4k3/8/8/2K5/5N2/8 w - - 0 1').status().reason, 'nomat', 'king and knight against king');
  eq(pos('8/8/4k3/8/8/2KB4/8/8 w - - 0 1').status().reason, 'nomat', 'king and bishop against king');
  eq((pos('8/8/2b1k3/8/8/2KB4/8/8 w - - 0 1').status() || {}).reason, 'nomat', 'bishops on squares of one colour');
  ok(pos('8/2b5/4k3/8/8/2KB4/8/8 w - - 0 1').status() === null, 'bishops on squares of both colours can still mate');
  ok(pos('8/8/4k3/8/8/2KN4/5N2/8 w - - 0 1').status() === null, 'two knights are not a dead position');
  eq(pos('8/8/4k3/8/8/2K5/8/7R w - - 100 80').status().reason, 'fifty', 'fifty moves without a capture or a pawn move');
  const rep = play(pos(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
  eq(rep.repCount(), 3, 'third time the start position stands');
  eq(rep.status() && rep.status().reason, 'rep', 'threefold repetition');
  const rep2 = play(pos(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  ok(rep2.status() === null, 'twice is not enough');
  // mate on the hundredth half move counts as mate
  eq(pos('7k/8/6K1/8/8/8/8/1Q6 w - - 99 80').status(), null, 'fifty-move rule waits for the hundredth half move');
  const m100 = pos('7k/8/6K1/8/8/8/8/1Q6 w - - 99 80'); play(m100, 'b1b8');
  eq(m100.status().reason, 'mate', 'mate on the move that reaches fifty counts as mate');
  // a flag falls: can the other side still mate?
  ok(!pos('8/8/4k3/8/8/2K5/8/8 w - - 0 1').canMate(0), 'bare king cannot mate');
  ok(!pos('8/8/4k3/8/8/2KN4/8/8 w - - 0 1').canMate(0), 'king and knight alone cannot mate a bare king');
  ok(pos('8/8/4k3/4p3/8/2KN4/8/8 w - - 0 1').canMate(0), 'king and knight can mate a king that has a pawn');
  ok(pos('8/8/4k3/8/8/2K5/8/7R w - - 0 1').canMate(0), 'a rook can mate');
}
// ---- notation ----
{
  const p = pos();
  eq(E.san(p, p.parseUci('g1f3')), 'Nf3', 'knight move');
  eq(E.san(p, p.parseUci('e2e4')), 'e4', 'pawn move');
  const a = pos('4k3/8/8/8/8/8/8/R3K2R w K - 0 1');
  eq(E.san(a, a.parseUci('e1g1')), 'O-O', 'castling short');
  const d1 = pos('4k3/8/8/8/8/8/4K3/R6R w - - 0 1');
  eq(E.san(d1, d1.parseUci('a1d1')), 'Rad1', 'file disambiguation');
  const d2 = pos('4k3/8/R7/8/8/8/8/R3K3 w - - 0 1');
  eq(E.san(d2, d2.parseUci('a1a3')), 'R1a3', 'rank disambiguation');
  const d3 = pos('k7/8/8/8/8/2Q1Q3/8/2Q1K3 w - - 0 1');
  eq(E.san(d3, d3.parseUci('c3d2')), 'Qc3d2', 'square disambiguation');
  const pin = pos('4k3/8/8/8/1b6/8/3N4/4K1N1 w - - 0 1');
  eq(E.san(pin, pin.parseUci('g1f3')), 'Nf3', 'a pinned knight does not need disambiguation');
  const m = play(pos(), 'f3 e5 g4');
  eq(E.san(m, m.parseUci('d8h4')), 'Qh4#', 'mate sign');
  eq(E.parseSan(pos(), 'Nf3') && E.uci(E.parseSan(pos(), 'Nf3')), 'g1f3', 'SAN parses back');
}
// ---- FEN round trip and junk ----
{
  for (const [, fen] of PERFT) eq(pos(fen).fen(), fen.replace(/ (\d+) (\d+)$/, ' $1 $2'), 'FEN round trip ' + fen.slice(0, 20));
  ok(!new E.Position().setFen('nonsense'), 'junk FEN is refused');
  ok(!new E.Position().setFen('8/8/8/8/8/8/8/8 w - - 0 1'), 'a FEN with no kings is refused');
  const p = new E.Position();
  eq(p.fromMoves(['e2e4', 'e7e5', 'zz', 'g1f3']), 2, 'fromMoves stops at the first bad move');
  eq(p.parseUci('e9e4'), 0, 'junk UCI is refused');
}
// ---- the opening book: every line is legal ----
{
  let bad = 0;
  for (const line of E.BOOK) { const p = pos(); for (const s of line.split(' ')) { const mv = p.parseUci(s); if (!mv) { bad++; console.log('book line breaks at', s, line); break; } p.makeMove(mv); } }
  eq(bad, 0, 'opening book lines are legal');
  const p = pos(), s = new E.Search(p); let book = 0;
  for (let i = 0; i < 20; i++) { const r = E.aiMove(s, 3); if (r.book) book++; }
  ok(book === 20, 'the book answers the first move');
}
// ---- search: finds mates and wins material, levels answer with legal moves ----
{
  const p = pos('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'), s = new E.Search(p);
  const r = s.think({ timeMs: 1500 });
  eq(E.uci(r.mv), 'd1d8', 'back-rank mate in one');
  ok(r.vl > E.WIN, 'a mate score');
  const p2 = pos('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'), s2 = new E.Search(p2);
  eq(E.uci(s2.think({ timeMs: 1500 }).mv), 'h5f7', 'Qxf7 mate');
  // mate in two: 1.Qh6! (Philidor-like) — a known puzzle: white Kg1 Qd3 Rf1; take a simple one instead
  const p3 = pos('k7/8/1K6/8/8/8/8/7R w - - 0 1'), s3 = new E.Search(p3);
  eq(E.uci(s3.think({ timeMs: 1500 }).mv), 'h1h8', 'rook mate in one on the edge');
  const p4 = pos('4k3/8/8/3q4/8/8/3R4/3RK3 w - - 0 1'), s4 = new E.Search(p4);
  eq(E.uci(s4.think({ timeMs: 1500 }).mv), 'd2d5', 'takes a hanging queen');
  const p5 = pos('8/8/8/4k3/8/8/8/4KQ2 w - - 0 1'), s5 = new E.Search(p5);
  const r5 = s5.think({ timeMs: 2500 });
  ok(r5.vl > 600, 'king and queen against king is winning: ' + r5.vl);
  // every level returns a legal move from a middlegame position, quickly for the weak ones
  const mid = 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R2QK2R w KQ - 0 8';
  for (let lv = 0; lv < E.LEVELS.length; lv++) {
    if (quick && lv > 4) break;
    const q = pos(mid), sq = new E.Search(q), t = Date.now();
    const a = E.aiMove(sq, lv);
    ok(a.mv && q.legal(a.mv), `level ${lv} gives a legal move`);
    if (lv <= 4) ok(Date.now() - t < 4000, `level ${lv} is quick (${Date.now() - t} ms)`);
  }
}
// ---- self play: games finish under the rules, positions stay consistent ----
{
  let games = 0, ends = {};
  for (let g = 0; g < (quick ? 2 : 6); g++) {
    const p = pos(), s = new E.Search(p);
    let st = null;
    for (let i = 0; i < 400 && !(st = p.status()); i++) {
      const r = E.aiMove(s, g % 3);
      if (!r.mv || !p.legal(r.mv)) { ok(false, 'self play move legal'); break; }
      p.makeMove(r.mv);
    }
    if (st) { games++; ends[st.reason] = (ends[st.reason] || 0) + 1; }
  }
  ok(games >= (quick ? 1 : 4), 'self-play games reach a result: ' + JSON.stringify(ends));
}
// ---- the named openings: every line is legal, and no two lines are the same ----
{
  globalThis.window = globalThis; require('../src/openings.js');
  const seen = new Set(); let bad = 0, dup = 0;
  for (const [m, en, zh] of globalThis.CHOpen) {
    const mv = m.split(' '), p = pos();
    if (p.fromMoves(mv) !== mv.length) { bad++; console.log('  illegal opening line:', en, m); }
    if (!en || !zh) bad++;
    if (seen.has(m)) { dup++; console.log('  repeated opening line:', en, m); } seen.add(m);
  }
  ok(globalThis.CHOpen.length >= 100 && !bad && !dup, `${globalThis.CHOpen.length} opening lines are legal and distinct`);
}
console.log(`${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
