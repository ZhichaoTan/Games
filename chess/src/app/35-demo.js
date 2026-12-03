// ===== wide screens: a small board under the title plays through three famous short games =====
// It only shows, nothing on it can be touched. It runs while the lobby is on screen, and stands still for anyone who
// has asked for less motion.
const DEMOS = [
  // the Opera Game, the Immortal Game, the Evergreen Game (the names shown are in i18n: demos)
  'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8',
  'e2e4 e7e5 f2f4 e5f4 f1c4 d8h4 e1f1 b7b5 c4b5 g8f6 g1f3 h4h6 d2d3 f6h5 f3h4 h6g5 h4f5 c7c6 g2g4 h5f6 h1g1 c6b5 h2h4 g5g6 h4h5 g6g5 d1f3 f6g8 c1f4 g5f6 b1c3 f8c5 c3d5 f6b2 f4d6 c5g1 e4e5 b2a1 f1e2 b8a6 f5g7 e8d8 f3f6 g8f6 d6e7',
  'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4 c5b4 c2c3 b4a5 d2d4 e5d4 e1g1 d4d3 d1b3 d8f6 e4e5 f6g6 f1e1 g8e7 c1a3 b7b5 b3b5 a8b8 b5a4 a5b6 b1d2 c8b7 d2e4 g6f5 c4d3 f5h5 e4f6 g7f6 e5f6 h8g8 a1d1 h5f3 e1e7 c6e7 a4d7 e8d7 d3f5 d7e8 f5d7 e8f8 a3e7'
].map(s => s.split(' '));
const db = Board($('dBoard'), 1);
const DM = { g: 0, k: 0, pos: new E.Position(), t: 0, on: false };
function demoCap() { $('demoName').textContent = T('demos')[DM.g]; }
function demoReset() {
  DM.k = 0; DM.pos = new E.Position();
  db.clear(); db.setPosition(DM.pos.b, false); db.marks({ sel: -1, check: -1, last: null });
  demoCap();
}
function demoStep() {
  if (!DM.on) return;
  const line = DEMOS[DM.g];
  // the game is over: the last position stays a while, then the next game is set up
  if (DM.k >= line.length) { DM.t = setTimeout(() => { DM.g = (DM.g + 1) % DEMOS.length; demoReset(); DM.t = setTimeout(demoStep, 1500); }, 5200); return; }
  const p = DM.pos, m = p.parseUci(line[DM.k]);
  if (!m) { DM.k = line.length; DM.t = setTimeout(demoStep, 100); return; }
  const info = moveInfo(p, m); p.makeMove(m); DM.k++;
  const t = db.setPosition(p.b, true, info, { sound: false }), chk = p.inCheck(), k = p.ks[p.side], n = DM.k, g = DM.g;
  db.marks({ sel: -1, check: chk ? k : -1, last: [info.from, info.to] });
  if (chk) setTimeout(() => { if (DM.on && DM.k == n && DM.g == g) db.checkFx(k, p.attackers(k, p.side ^ 1), n >= line.length && !!p.status()); }, t + 20);
  DM.t = setTimeout(demoStep, info.cap ? 1750 : 1500);
}
// shown when the screen is wide and tall enough for it; the board takes the height that is left under the title
function demoSync() {
  const box = $('demo'), room = innerHeight - 620, want = !$('lobby').hidden && isWide() && room >= 200;
  box.hidden = !want; box.parentElement.classList.toggle('has-demo', want);
  const run = want && !RM.matches && !document.hidden;
  if (want) { db.size(Math.min(352, room), 9); if (!db.items.length) demoReset(); }
  if (run && !DM.on) { DM.on = true; clearTimeout(DM.t); DM.t = setTimeout(demoStep, 1600); }
  if (!run && DM.on) { DM.on = false; clearTimeout(DM.t); }
}
onShow.push(demoSync);
window.addEventListener('resize', demoSync);
document.addEventListener('visibilitychange', demoSync);
