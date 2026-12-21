  // ---------- canvas and view ----------
  var cv = $('#cv'), ctx = cv.getContext('2d');
  var view = { w: 0, h: 0, dpr: 1, s: 1, ox: 0, oy: 0, portrait: false, padH: 0 };
  var bgCache = { key: '', c: null };
  function resize() {
    var w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, w * h > 1.4e6 ? 1.5 : 2);
    view.w = w; view.h = h; view.dpr = dpr; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    view.portrait = h > w * 1.05;
    var top = 58 + safe('top'); // the score bar
    var padH = 0;
    if (view.portrait && G && G.on && screen !== 'title') padH = Math.min(210, Math.max(128, h * 0.23)) + safe('bottom');
    view.padH = padH;
    var availH = h - padH - (view.portrait ? top : 0);
    view.s = Math.min(w / W, availH / H);
    view.ox = (w - W * view.s) / 2;
    view.oy = view.portrait ? top + (availH - H * view.s) / 2 : (h - H * view.s) / 2;
    bgCache.key = '';
    layoutPads(); placeTip();
  }
  function safe(side) { var v = getComputedStyle(document.documentElement).getPropertyValue('--sa' + side[0]); return parseFloat(v) || 0; }
  // a rocking court (tilt) is drawn leaning by this angle, so that down stays down on the screen; 0 on all the others
  function tiltOf(M) { return M && M.L && M.L.tilt && !M.L.tilt.still ? M.world.ta : 0; }
  function tiltPt(M, x, y) { var a = tiltOf(M); if (!a) return [x, y]; var co = Math.cos(a), si = Math.sin(a), dx = x - W / 2, dy = y - H / 2; return [W / 2 + dx * co - dy * si, H / 2 + dx * si + dy * co]; }
  // a world point on the screen (CSS px), with the match's camera
  function toScreen(M, x, y) {
    var c = M && M.cam, z = c ? c.z : 1, cx = c ? c.x : W / 2, cy = c ? c.y : H / 2, q = tiltPt(M, x, y); x = q[0]; y = q[1];
    return [view.ox + view.s * (W / 2 + (x - cx) * z), view.oy + view.s * (H / 2 + (y - cy) * z)];
  }
