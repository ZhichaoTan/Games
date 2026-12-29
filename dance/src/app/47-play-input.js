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
