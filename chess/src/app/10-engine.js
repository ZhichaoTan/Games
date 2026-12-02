// ===== the engine: engine.js running in a web worker (the computer opponent, hints, review, explore) =====
// Moves cross the worker boundary as UCI strings. Without workers (very old browsers) it runs on the page instead.
const Bridge = {
  worker: null, id: 0, pending: {}, local: null,
  init() {
    try {
      const src = '(' + ChessEngine.toString() + ')(true);';
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      const w = new Worker(url);
      w.onmessage = e => { const m = e.data, p = this.pending[m.id]; if (!p) return; delete this.pending[m.id]; p.res(m.type == 'error' ? this.runLocal(p.msg) : m); };
      w.onerror = () => { this.worker = null; const ps = this.pending; this.pending = {}; Object.values(ps).forEach(p => setTimeout(() => p.res(this.runLocal(p.msg)), 20)); };
      this.worker = w;
    } catch (e) { this.worker = null; }
  },
  runLocal(m) {
    if (!this.local) { const p = new E.Position(); this.local = { p, s: new E.Search(p) }; }
    const { p, s } = this.local, U = E.uci;
    p.fromMoves(m.moves);
    if (m.type == 'ai') { const r = E.aiMove(s, m.level); return { type: 'ai', id: m.id, mv: U(r.mv), vl: r.vl, depth: r.depth || 0, pv: (r.pv || []).map(U) }; }
    if (m.type == 'multi') { const r = p.hasLegal() ? s.multi(m.timeMs, m.n) : { lines: [], depth: 0 }; return { type: 'multi', id: m.id, depth: r.depth, lines: r.lines.map(l => ({ mv: U(l.mv), vl: l.vl, pv: l.pv.map(U) })) }; }
    if (!p.hasLegal()) return { type: 'analyze', id: m.id, mv: '', vl: p.inCheck() ? -MATE : 0, pv: [], depth: 0 };
    const r = s.think({ timeMs: m.timeMs, full: true }); return { type: 'analyze', id: m.id, mv: U(r.mv), vl: r.vl, pv: (r.pv || []).map(U), depth: r.depth };
  },
  ask(msg) {
    return new Promise(res => {
      msg.id = ++this.id;
      if (this.worker) { this.pending[msg.id] = { msg, res }; this.worker.postMessage(msg); }
      else setTimeout(() => res(this.runLocal(msg)), 30);
    });
  },
  cancel() {
    if (this.worker) { this.worker.terminate(); this.worker = null; const ps = this.pending; this.pending = {}; Object.values(ps).forEach(p => p.res(null)); this.init(); }
  }
};
Bridge.init();

const Eng = {
  ai(moves, level) { return Bridge.ask({ type: 'ai', moves, level }); },
  // the best move and its line. A finished game gets a score without a search (mated: -MATE, a draw: 0)
  async analyze(moves, ms) {
    const p = posAt(moves);
    if (p) { const st = p.status(); if (st) return { mv: '', vl: st.reason == 'mate' ? -MATE : 0, pv: [], depth: 0, over: st }; }
    const r = await Bridge.ask({ type: 'analyze', moves, timeMs: ms });
    if (!r) return null;
    return { mv: r.mv, vl: r.vl, pv: r.pv || [], depth: r.depth };
  },
  // the best few moves, each with a line (explore)
  async multi(moves, ms, n) {
    const r = await Bridge.ask({ type: 'multi', moves, timeMs: ms, n: n || 3 });
    return r ? { depth: r.depth, lines: r.lines || [] } : null;
  },
  cancel() { Bridge.cancel(); }
};
