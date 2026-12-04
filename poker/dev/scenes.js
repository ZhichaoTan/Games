// Made-up table states for shots.js and layout.js. Each scene returns one or two views in the shape the engine sends to a
// player (Poker view): with two, the page is given the first and then the second, so it plays the change between them
// (bets sliding into the pot, a card being dealt, a showdown). require('./scenes.js')(lang).<scene>(players)
// The page draws what a view says and does not check it, so a wrong hand name here would be a wrong hand name in a picture.
//   node poker/dev/scenes.js      checks every scene: the engine is asked for my hand's name, each best five and the winner;
//                                 no card is used twice; the bets of a round are ones that the engine allows, in their order;
//                                 the pots of a showdown are the ones that the chips put in make, each with the right winner
module.exports = lang => {
const C = s => s.split(' ').filter(Boolean).map(x => ('23456789TJQKA'.indexOf(x[0]) << 2) | 'shdc'.indexOf(x[1]));
const NAMES = { zh: ['小明', '团子', '豆包', '年糕', '奶茶', '布丁', '芝麻', '汤圆', '可乐'], en: ['Alex', 'Mochi', 'Biscuit', 'Taro', 'Pudding', 'Sesame', 'Boba', 'Toffee', 'Dumpling'] };
function base(n, o = {}) {
  const players = [...Array(n)].map((_, i) => ({ id: i ? 'b' + i : 'host', seat: i, name: NAMES[lang][i], avatar: i ? i % 4 : 7, chips: 1000, bet: 0, isBot: i > 0, iq: [100, 130, 70, 160][i % 4], connected: true,
    inHand: true, folded: false, allIn: false, lastAction: '', actSeq: 0, rebuys: 0, loan: 0, buyin: 1000, cm: 0, won: 0, net: 0, hole: i ? [-1, -1] : C('As Kh'), best: null }));
  return Object.assign({ settings: { sb: 5, bb: 10, startChips: 1000, turnTime: 30, botPace: 1 }, started: true, paused: false, handNum: 3, nextIn: 0,
    hand: { num: 3, street: 'preflop', board: [], dealer: 0, sb: 1 % n, bb: 2 % n, toAct: -1, curBet: 0, pot: 0, results: null, deadlineIn: 0, frozenIn: 0 }, players, me: { seat: 0, legal: null, handCat: -1 }, log: [] }, o);
}
const SC = {
  // all court cards on the board and in hands, to tune the hats
  courts(n) { const v = base(Math.max(3, n || 3)); v.hand.street = 'river'; v.hand.board = C('Js Qh Kd Jc Qs'); v.players[0].hole = C('Kh Kc'); v.players[1].hole = C('Jh Qd'); v.players[2].hole = C('Ks Jd'); v.hand.pot = 240; v.me.handCat = 6; return [v]; },
  aces(n) { const v = base(n || 2); v.hand.street = 'river'; v.hand.board = C('As Ah Ad Ac Ts'); v.players[0].hole = C('9h 2c'); v.hand.pot = 240; v.me.handCat = 7; return [v]; },
  // a betting round on the flop with many bets, in an order that the engine allows: bet, raise, call, fold, all-in,
  // call, an all-in for less, raise. Two players have more chips than the rest, so the later bets can be large.
  // m multiplies every amount (see deep).
  bets(n, m = 1) { n = n || 6; const v = base(n); v.hand.street = 'flop'; v.hand.board = C('Ks 7h 2d'); v.hand.pot = 180 * m; v.hand.toAct = 0; v.hand.deadlineIn = 24000;
    for (const k of ['sb', 'bb', 'startChips']) v.settings[k] *= m;
    const acts = ['', 'bet', 'raise', 'call', 'fold', 'allin', 'call', 'allin', 'raise'], bets = [0, 60, 200, 200, 0, 1000, 1000, 25, 2000].map(x => x * m), stack = [5000, 1000, 1000, 1000, 1000, 1000, 2400, 25, 3000].map(x => x * m);
    let cur = 0, minRaise = v.settings.bb;
    v.players.forEach((p, i) => { p.chips = stack[i] - bets[i]; if (!i) return; p.lastAction = acts[i]; p.bet = bets[i]; p.actSeq = i; p.folded = acts[i] === 'fold'; p.allIn = acts[i] === 'allin';
      if (bets[i] - cur >= minRaise) minRaise = bets[i] - cur; cur = Math.max(cur, bets[i]); });
    v.hand.curBet = cur;
    v.me.legal = { canCheck: false, toCall: cur, canRaise: true, minTo: cur + minRaise, maxTo: stack[0], curBet: cur, myBet: 0 }; v.me.handCat = 1; return [v]; },
  // the same round with deep stacks: bets of five and six digits (27,400 and 137,000). The page writes those amounts more
  // tightly, so that such a bet is no wider than a four-digit one and stays clear of the seats next to it
  deep(n) { return SC.bets(n, 137); },
  // all-in runout: flop dealt, cards shown, percentages under seats
  runout(n) { n = n || 3; const v = base(n); v.hand.street = 'flop'; v.hand.board = C('9s 7h 2d'); v.hand.pot = 3000;
    const holes = ['As Ks', 'Qh Qd', '8c 6c', 'Ah 9h', '2s 2c', 'Td Jd', '7c 7d', '5h 4h', 'Kc Kd'];
    v.players.forEach((p, i) => { p.hole = C(holes[i]); p.allIn = true; p.chips = 0; p.lastAction = 'allin'; }); v.me.handCat = 0; return [v]; },
  // showdown: prev = river betting, then done
  // (up to three players are in it; each has put in 300, so the pot is 300 for each of them)
  show(n, o = {}) { n = n || 6; const a = base(n), m = Math.min(n, 3); a.hand.street = 'river'; a.hand.board = C(o.board || 'Ks Kh 7d 7c 2s'); a.hand.pot = 200 * m;
    a.hand.curBet = 100;
    a.players.forEach((p, i) => { if (i >= 3) { p.folded = true; p.lastAction = 'fold'; } else { p.bet = 100; p.chips = 700; p.lastAction = i === 1 ? 'bet' : 'call'; p.actSeq = i || 3; } });
    const b = JSON.parse(JSON.stringify(a)); b.hand.street = 'done'; b.hand.pot = 0; b.hand.curBet = 0; b.nextIn = 7000;
    const holes = o.holes || ['As Kd', 'Qh Qd', '8c 7s']; const cats = o.cats || [6, 2, 6];
    const win = o.win == null ? 0 : o.win;
    b.players.forEach((p, i) => { p.bet = 0; if (i < 3) { p.hole = C(holes[i]); p.best = { cat: cats[i], cards: C(o.best ? o.best[i] : (i === 0 ? 'Ks Kh Kd 7d 7c' : i === 1 ? 'Ks Kh Qh Qd 7d' : '7d 7c 7s Ks Kh')) }; p.net = i === win ? 300 * (m - 1) : -300; if (i === win) { p.won = 300 * m; p.chips = 700 + p.won; } } });
    a.players[0].hole = C(holes[0]);
    b.hand.results = [{ amount: 300 * m, winners: [win], cat: cats[win], side: false }]; b.me.handCat = cats[0]; a.me.handCat = cats[0];
    return [a, b]; },
  royal(n) { return SC.show(n, { board: 'Ts Js Qs 4d 4h', holes: ['As Ks', 'Qh Qd', '4c 4s'], cats: [9, 6, 7], best: ['As Ks Qs Js Ts', 'Qs Qh Qd 4d 4h', '4d 4h 4c 4s Qs'] }); },
  lose(n) { return SC.show(n, { win: 1, holes: ['As 9d', 'Kd Qd', '8c 7s'], cats: [2, 6, 6], best: ['Ks Kh 7d 7c As', 'Ks Kh Kd 7d 7c', '7d 7c 7s Ks Kh'] }); },
  // an all-in that is only partly called: I push 1,500 on the river and the next player calls with his last 800, then wins.
  // The engine makes two pots: 1,800 for him, and my 700 that nobody called, which comes back to me. That second pot is
  // not a win: the page must not crown me, and it says that the 700 are returned.
  // o.other: the other player pushes and I call. o.pusherWins: the player who pushed also wins the 1,800.
  refund(n, o = {}) { n = Math.max(4, n || 6); const a = base(n); a.hand.street = 'river'; a.hand.board = C('Ks 9h 7d 4c 2s'); a.hand.pot = 200; a.hand.curBet = 1500;
    const big = o.other ? 1 : 0, small = 1 - big, win = o.pusherWins ? big : small, hole = i => i === win ? 'Kd Jc' : 'Qs Qd', best = i => i === win ? 'Ks Kd Jc 9h 7d' : 'Qs Qd Ks 9h 7d';
    a.players.forEach((p, i) => { if (i >= 2) { p.folded = true; p.lastAction = 'fold'; p.chips = i < 4 ? 950 : 1000; } else { p.allIn = true; p.lastAction = 'allin'; p.chips = 0; p.bet = i === big ? 1500 : 800; p.actSeq = i === big ? 1 : 2; } });
    a.players[0].hole = C(hole(0)); a.me.handCat = 1;
    const b = JSON.parse(JSON.stringify(a)); b.hand.street = 'done'; b.hand.pot = 0; b.hand.curBet = 0; b.nextIn = 7000;
    // each of the two put in 50 before the river, like the two players who folded: 1,550 and 850 in all
    b.players.forEach((p, i) => { p.bet = 0; if (i < 2) { p.hole = C(hole(i)); p.best = { cat: 1, cards: C(best(i)) }; p.won = (i === win ? 1800 : 0) + (i === big ? 700 : 0); p.net = p.won - (i === big ? 1550 : 850); p.chips = p.won; } else if (i < 4) p.net = -50; });
    b.hand.results = [{ amount: 1800, winners: [win], cat: 1, side: false }, { amount: 700, winners: [big], cat: 1, side: true }];
    // the engine's own record of this hand (the History tab draws it): it has the 700 as a side pot that the pusher "wins"
    const nm = i => b.players[i].name;
    b.log = [{ k: 'hand', h: b.hand.num }, { k: 'allin', n: nm(big), a: 1500 }, { k: 'callAllin', n: nm(small), a: 800 }, { k: 'pot', side: false, ns: [nm(win)], a: 1800, cat: 1 }, { k: 'pot', side: true, ns: [nm(big)], a: 700, cat: 1 }];
    return [a, b]; },
  // the same hand seen from the other chair: I call with my last 800 and win, and the 700 go back to the player who pushed
  refund2(n) { return SC.refund(n, { other: true }); },
  // I push and I win: the 1,800 and my own 700 both come to me
  refund3(n) { return SC.refund(n, { pusherWins: true }); },
  // uncontested win
  fold(n) { n = n || 6; const a = base(n); a.hand.street = 'flop'; a.hand.board = C('9s 7h 2d'); a.hand.pot = 60;
    a.players.forEach((p, i) => { if (i >= 2) { p.folded = true; p.lastAction = 'fold'; } }); a.players[0].bet = 80; a.players[0].chips = 890; a.players[0].lastAction = 'bet'; a.hand.curBet = 80; a.me.handCat = 0;
    const b = JSON.parse(JSON.stringify(a)); b.hand.street = 'done'; b.hand.pot = 0; b.hand.curBet = 0; b.nextIn = 4000; b.players[1].folded = true; b.players[1].lastAction = 'fold';
    b.players[0].bet = 0; b.players[0].chips = 1030; b.players[0].won = 140; b.players[0].net = 30; b.players[1].net = -30; b.hand.results = [{ amount: 140, winners: [0], cat: -1 }]; return [a, b]; },
  // street change: preflop bets are collected and the flop is dealt
  flop(n) { n = n || 6; const a = base(n); a.hand.pot = 0; a.hand.curBet = 40; a.players.forEach((p, i) => { if (i >= 4) { p.folded = true; p.lastAction = 'fold'; } else { p.bet = 40; p.chips = 960; p.lastAction = i === 2 ? 'raise' : 'call'; p.actSeq = i + 1; } });
    const b = JSON.parse(JSON.stringify(a)); b.hand.street = 'flop'; b.hand.board = C('9s 7h 2d'); b.hand.pot = 160; b.hand.curBet = 0; b.players.forEach(p => { p.bet = 0; if (!p.folded) p.lastAction = ''; }); b.me.handCat = 0; return [a, b]; },
  turn(n) { const [x, a] = SC.flop(n); const b = JSON.parse(JSON.stringify(a)); b.hand.street = 'turn'; b.hand.board = C('9s 7h 2d Kc'); b.me.handCat = 1; return [a, b]; },
  // a raise: chips fly from the avatar to the bet spot
  raise(n) { n = Math.max(3, n || 6); const [x, a] = SC.flop(n); a.hand.toAct = 2; const b = JSON.parse(JSON.stringify(a)); b.players[2].bet = 120; b.players[2].chips = 840; b.players[2].lastAction = 'bet'; b.players[2].actSeq = 9; b.hand.curBet = 120; b.hand.toAct = 3; return [a, b]; },
  allin(n) { n = Math.max(3, n || 6); const [x, a] = SC.flop(n); a.hand.toAct = 2; const b = JSON.parse(JSON.stringify(a)); b.players[2].bet = 960; b.players[2].chips = 0; b.players[2].allIn = true; b.players[2].lastAction = 'allin'; b.players[2].actSeq = 9; b.hand.curBet = 960; b.hand.toAct = 3; return [a, b]; },
  foldact(n) { n = n || 6; const [x, a] = SC.flop(n); a.hand.toAct = 1; const b = JSON.parse(JSON.stringify(a)); b.players[1].folded = true; b.players[1].lastAction = 'fold'; b.players[1].actSeq = 9; b.hand.toAct = 2; return [a, b]; },
  wait(n) { const v = base(n || 4); v.started = false; v.hand = null; v.players.forEach(p => { p.inHand = false; p.hole = []; }); return [v]; },
  // loans, long names, away players
  misc(n) { n = n || 9; const v = base(n); v.hand.street = 'turn'; v.hand.board = C('Ks 7h 2d Qc'); v.hand.pot = 420; v.hand.toAct = 3; v.hand.deadlineIn = 3500;
    v.players.forEach((p, i) => { p.loan = [0, 1000, 0, 3000, 0, 0, 12000, 0, 0][i]; p.chips = [1000, 25400, 5, 980, 123456, 0, 60, 1000, 2000][i]; if (i === 5) { p.inHand = false; p.hole = []; } if (i === 7) { p.connected = false; p.isBot = false; p.folded = true; } });
    v.players[0].name = lang === 'zh' ? '一二三四五六七八九十' : 'Maximilian'; v.me.handCat = 1; return [v]; },
};

return SC;
};

if (require.main === module) {
  require('../src/engine.js');
  const P = globalThis.Poker; let bad = 0, total = 0;
  const say = (...a) => { bad++; console.log(...a); };
  for (const lang of ['zh', 'en']) {
    const SC = module.exports(lang);
    for (const name of Object.keys(SC)) for (const n of [undefined, 2, 3, 4, 5, 6, 7, 8, 9]) SC[name](n).forEach((v, k) => {
      total++;
      const at = `${lang} ${name}(${n || ''}) view ${k + 1}:`, h = v.hand; if (!h) return;
      const seen = new Map(), all = p => p.hole.concat(h.board), eng = p => P.bestHand(all(p));
      const use = (c, who) => { if (c < 0) return; if (seen.has(c)) say(at, P.cardStr(c), 'is with', seen.get(c), 'and', who); seen.set(c, who); };
      h.board.forEach(c => use(c, 'the board')); v.players.forEach(p => p.hole.forEach(c => use(c, p.name)));
      const me = v.players.find(p => p.seat === v.me.seat), want = me.hole.length === 2 && h.board.length >= 3 ? eng(me).cat : -1;
      if (v.me.handCat !== want) say(at, 'me.handCat is', v.me.handCat, 'and the engine says', want);
      const shown = v.players.filter(p => p.best);
      for (const p of shown) {
        const e = eng(p);
        if (p.best.cat !== e.cat) say(at, p.name, 'best.cat is', p.best.cat, 'and the engine says', e.cat);
        if (p.best.cards.some(c => !all(p).includes(c)) || P.eval5(p.best.cards).score !== e.score) say(at, p.name, 'best.cards are not the best five:', e.cards.map(P.cardStr).join(' '));
      }
      // the bets of this round, replayed in the order they were made (actSeq), counted as the engine counts them
      if (h.street !== 'done') {
        const top = Math.max(...v.players.map(p => p.bet)), me2 = v.players.find(p => p.seat === v.me.seat), L = v.me.legal;
        if (h.curBet !== top) say(at, 'curBet is', h.curBet, 'and the highest bet is', top);
        if (!L !== (h.toAct !== v.me.seat)) say(at, 'me.legal is', L ? 'set' : 'not set', 'and toAct is', h.toAct);
        for (const p of v.players) if (p.chips < 0 || p.allIn !== (p.lastAction === 'allin') || (p.allIn && p.chips)) say(at, p.name, 'chips', p.chips, 'allIn', p.allIn, 'after', p.lastAction || 'no action');
        if (h.street !== 'preflop') {
          let cur = 0, minRaise = v.settings.bb;
          for (const p of v.players.filter(p => p.lastAction).sort((x, y) => x.actSeq - y.actSeq)) {
            const a = p.lastAction, by = p.bet - cur;
            if (a === 'check' ? by : a === 'bet' ? cur || by < v.settings.bb : a === 'call' ? !cur || by : a === 'raise' ? !cur || by < minRaise : false) say(at, p.name, a, p.bet, 'is not allowed when the bet is', cur, 'and the smallest raise is', minRaise);
            if (by > 0) { if (by >= minRaise) minRaise = by; cur = p.bet; }
          }
          if (L) {
            const maxTo = me2.bet + me2.chips, want2 = { toCall: Math.min(cur - me2.bet, me2.chips), canCheck: cur === me2.bet, minTo: Math.min(cur ? cur + minRaise : v.settings.bb, maxTo), maxTo, curBet: cur, myBet: me2.bet };
            for (const k in want2) if (L[k] !== want2[k]) say(at, 'me.legal.' + k, 'is', L[k], 'and the engine would say', want2[k]);
          }
        }
      }
      // the pots of a showdown, built as the engine builds them from what each player put in (won − net): one pot for each
      // level of the players who showed their cards, with only the players who put in that much able to win it
      if (h.street === 'done' && (h.results || []).some(r => r.cat >= 0)) {
        const put = p => p.won - p.net, pots = []; let prev = 0;
        for (const L of [...new Set(shown.map(put))].sort((x, y) => x - y)) {
          const amount = v.players.reduce((t, p) => t + Math.max(0, Math.min(put(p), L) - prev), 0);
          if (amount > 0) pots.push({ amount, elig: shown.filter(p => put(p) >= L) }); prev = L;
        }
        for (const p of v.players) if (put(p) < 0 || (!p.best && put(p) > prev)) say(at, p.name, 'put in', put(p), '(won', p.won, 'net', p.net + ')');
        if (pots.length !== h.results.length) say(at, 'there are', h.results.length, 'results, and the chips put in make', pots.length, 'pots');
        else pots.forEach((pt, i) => {
          const r = h.results[i], top = Math.max(...pt.elig.map(p => eng(p).score)), win = pt.elig.filter(p => eng(p).score === top);
          if (r.amount !== pt.amount) say(at, 'pot', i + 1, 'is', r.amount, 'and the chips put in make', pt.amount);
          if (win.map(p => p.seat).sort().join() !== r.winners.slice().sort().join()) say(at, 'pot', i + 1, 'goes to', r.winners.join(), 'and the engine says', win.map(p => p.seat).join());
          if (r.cat !== win[0].best.cat) say(at, 'pot', i + 1, 'says cat', r.cat, 'and its winner has', win[0].best.cat);
          if (!!r.side !== i > 0) say(at, 'pot', i + 1, 'has side', r.side);
        });
        for (const p of v.players) { const w = h.results.reduce((t, r) => t + (r.winners.includes(p.seat) ? r.amount / r.winners.length : 0), 0); if (Math.abs(w - p.won) > 1) say(at, p.name, 'won is', p.won, 'and the pots give', w); }
      }
    });
  }
  console.log(`${total} views, ${bad ? bad + ' problems' : 'all as the engine says'}`);
  process.exit(bad ? 1 : 0);
}
