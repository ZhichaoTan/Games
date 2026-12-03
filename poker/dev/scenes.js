// Made-up table states for shots.js and layout.js. Each scene returns one or two views in the shape the engine sends to a
// player (Poker view): with two, the page is given the first and then the second, so it plays the change between them
// (bets sliding into the pot, a card being dealt, a showdown). require('./scenes.js')(lang).<scene>(players)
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
  courts(n) { const v = base(n || 3); v.hand.street = 'river'; v.hand.board = C('Js Qh Kd Jc Qs'); v.players[0].hole = C('Kh Kc'); v.players[1].hole = C('Jh Qd'); v.players[2].hole = C('Ks Jd'); v.hand.pot = 240; v.me.handCat = 6; return [v]; },
  aces(n) { const v = base(n || 2); v.hand.street = 'river'; v.hand.board = C('As Ah Ad Ac Ts'); v.players[0].hole = C('9h 2c'); v.hand.pot = 240; v.me.handCat = 7; return [v]; },
  // betting round with many bets
  bets(n) { n = n || 6; const v = base(n); v.hand.street = 'flop'; v.hand.board = C('9s 7h 2d'); v.hand.pot = 180; v.hand.curBet = 400; v.hand.toAct = 0; v.hand.deadlineIn = 24000;
    const acts = ['', 'bet', 'raise', 'call', 'fold', 'allin', 'call', 'check', 'raise'], bets = [0, 60, 200, 200, 0, 1000, 25, 0, 400];
    v.players.forEach((p, i) => { if (!i) return; p.lastAction = acts[i]; p.bet = bets[i]; p.chips = 1000 - bets[i]; p.actSeq = i; if (acts[i] === 'fold') p.folded = true; if (acts[i] === 'allin') { p.allIn = true; p.chips = 0; } });
    v.me.legal = { canCheck: false, toCall: 400, canRaise: true, minTo: 800, maxTo: 1000, curBet: 400, myBet: 0 }; v.me.handCat = 1; return [v]; },
  // all-in runout: flop dealt, cards shown, percentages under seats
  runout(n) { n = n || 3; const v = base(n); v.hand.street = 'flop'; v.hand.board = C('9s 7h 2d'); v.hand.pot = 3000;
    const holes = ['As Ks', 'Qh Qd', '8c 6c', 'Ah 9h', '2s 2c', 'Td Jd', '7c 7d', '5h 4h', 'Kc Kd'];
    v.players.forEach((p, i) => { p.hole = C(holes[i]); p.allIn = true; p.chips = 0; p.lastAction = 'allin'; }); v.me.handCat = 0; return [v]; },
  // showdown: prev = river betting, then done
  show(n, o = {}) { n = n || 6; const a = base(n); a.hand.street = 'river'; a.hand.board = C(o.board || 'Ks Kh 7d 7c 2s'); a.hand.pot = 600;
    a.players.forEach((p, i) => { if (i >= 3) { p.folded = true; p.lastAction = 'fold'; } else { p.bet = 100; p.chips = 700; p.lastAction = 'call'; } });
    const b = JSON.parse(JSON.stringify(a)); b.hand.street = 'done'; b.hand.pot = 0; b.nextIn = 7000;
    const holes = o.holes || ['As Kd', 'Qh Qd', '8c 7s']; const cats = o.cats || [6, 2, 6];
    const win = o.win == null ? 0 : o.win;
    b.players.forEach((p, i) => { p.bet = 0; if (i < 3) { p.hole = C(holes[i]); p.best = { cat: cats[i], cards: C(o.best ? o.best[i] : (i === 0 ? 'Ks Kh Kd 7d 7c' : i === 1 ? 'Ks Kh Qh Qd 7d' : '7d 7c 7s Ks Kh')) }; p.net = i === win ? 600 : -300; if (i === win) p.chips = 1600; } });
    a.players[0].hole = C(holes[0]);
    b.hand.results = [{ amount: 900, winners: [win], cat: cats[win], side: false }]; b.me.handCat = cats[0]; a.me.handCat = cats[0];
    return [a, b]; },
  royal(n) { return SC.show(n, { board: 'Ts Js Qs 4d 4h', holes: ['As Ks', 'Qh Qd', '4c 7s'], cats: [9, 6, 7], best: ['As Ks Qs Js Ts', 'Qs Qh Qd 4d 4h', '4d 4h 4c Qs Js'] }); },
  lose(n) { return SC.show(n, { win: 1, holes: ['As 9d', 'Kd Qd', '8c 7s'], cats: [2, 6, 6], best: ['Ks Kh 7d 7c As', 'Ks Kh Kd 7d 7c', '7d 7c 7s Ks Kh'] }); },
  // uncontested win
  fold(n) { n = n || 6; const a = base(n); a.hand.street = 'flop'; a.hand.board = C('9s 7h 2d'); a.hand.pot = 60;
    a.players.forEach((p, i) => { if (i >= 2) { p.folded = true; p.lastAction = 'fold'; } }); a.players[0].bet = 80; a.players[0].chips = 890; a.players[0].lastAction = 'bet';
    const b = JSON.parse(JSON.stringify(a)); b.hand.street = 'done'; b.hand.pot = 0; b.nextIn = 4000; b.players[1].folded = true; b.players[1].lastAction = 'fold';
    b.players[0].bet = 0; b.players[0].chips = 1030; b.players[0].net = 30; b.players[1].net = -30; b.hand.results = [{ amount: 140, winners: [0], cat: -1 }]; return [a, b]; },
  // street change: preflop bets are collected and the flop is dealt
  flop(n) { n = n || 6; const a = base(n); a.hand.pot = 0; a.hand.curBet = 40; a.players.forEach((p, i) => { if (i >= 4) { p.folded = true; p.lastAction = 'fold'; } else { p.bet = 40; p.chips = 960; p.lastAction = i === 2 ? 'raise' : 'call'; p.actSeq = i + 1; } });
    const b = JSON.parse(JSON.stringify(a)); b.hand.street = 'flop'; b.hand.board = C('9s 7h 2d'); b.hand.pot = 160; b.hand.curBet = 0; b.players.forEach(p => { p.bet = 0; if (!p.folded) p.lastAction = ''; }); b.me.handCat = 0; return [a, b]; },
  turn(n) { const [x, a] = SC.flop(n); const b = JSON.parse(JSON.stringify(a)); b.hand.street = 'turn'; b.hand.board = C('9s 7h 2d Kc'); b.me.handCat = 1; return [a, b]; },
  // a raise: chips fly from the avatar to the bet spot
  raise(n) { n = n || 6; const [x, a] = SC.flop(n); a.hand.toAct = 2; const b = JSON.parse(JSON.stringify(a)); b.players[2].bet = 120; b.players[2].chips = 840; b.players[2].lastAction = 'bet'; b.players[2].actSeq = 9; b.hand.curBet = 120; b.hand.toAct = 3; return [a, b]; },
  allin(n) { n = n || 6; const [x, a] = SC.flop(n); a.hand.toAct = 2; const b = JSON.parse(JSON.stringify(a)); b.players[2].bet = 960; b.players[2].chips = 0; b.players[2].allIn = true; b.players[2].lastAction = 'allin'; b.players[2].actSeq = 9; b.hand.curBet = 960; b.hand.toAct = 3; return [a, b]; },
  foldact(n) { n = n || 6; const [x, a] = SC.flop(n); a.hand.toAct = 1; const b = JSON.parse(JSON.stringify(a)); b.players[1].folded = true; b.players[1].lastAction = 'fold'; b.players[1].actSeq = 9; b.hand.toAct = 2; return [a, b]; },
  wait(n) { const v = base(n || 4); v.started = false; v.hand = null; v.players.forEach(p => { p.inHand = false; p.hole = []; }); return [v]; },
  // loans, long names, away players
  misc(n) { n = n || 9; const v = base(n); v.hand.street = 'turn'; v.hand.board = C('9s 7h 2d Qc'); v.hand.pot = 420; v.hand.toAct = 3; v.hand.deadlineIn = 3500;
    v.players.forEach((p, i) => { p.loan = [0, 1000, 0, 3000, 0, 0, 12000, 0, 0][i]; p.chips = [1000, 25400, 5, 980, 123456, 0, 60, 1000, 2000][i]; if (i === 5) { p.inHand = false; p.hole = []; } if (i === 7) { p.connected = false; p.isBot = false; p.folded = true; } });
    v.players[0].name = lang === 'zh' ? '一二三四五六七八九十' : 'Maximilian'; v.me.handCat = 1; return [v]; },
};

return SC;
};
