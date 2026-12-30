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
  /* options are in the save (DN.Store.s.opts): speed .5 to 3, buzz 0/1, keys 0/1 (show which keys to press), side 1/0 (classic by touch: arrows under the right or the left hand), eco 1/0 (the 3D picture 30 times a second; the notes keep their pace), size 0/1/2 (keys of the falling and the star mode by touch: small, normal, big) */
  const DEF = { speed: 1, buzz: 1, keys: 1, side: 1, eco: 0, size: 1 };
  P.opt = k => { const s = DN.Store && DN.Store.s, o = s && s.opts; return o && o[k] !== undefined ? o[k] : DEF[k]; };
  P.J = ['perfect', 'great', 'good', 'bad', 'miss'];
  P.JC = { perfect: ['#ffe14a', '#ff3d8b'], great: ['#b8f8ff', '#25c4ff'], good: ['#c6ffd9', '#3fd873'], bad: ['#ffd7a3', '#ff8a2b'], miss: ['#c9c2e6', '#7d74a8'] };
  P.LANE = ['#ff3d8b', '#25e0ff', '#ffe14a', '#58e08a']; P.RED = '#ff3b3b'; P.INK = '#0c0a1e';
  const VIB = { tap: 6, perfect: 14, great: 10, wrong: [10, 30, 18], miss: 26, big: [18, 40, 18, 40, 40] };
  P.vib = k => { if (P.opt('buzz') && navigator.vibrate && P._touched) try { navigator.vibrate(VIB[k] || 8); } catch (e) { } };
  P.sfx = (n, o) => { try { if (DN.Audio && DN.Audio.sfx) DN.Audio.sfx(n, o); } catch (e) { } };
  P.el = (tag, cls, txt, up) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined && txt !== null) e.textContent = txt; if (up) up.appendChild(e); return e; };

  /* seconds a note is on its way in the falling and the star mode: the chart's own time, the player's speed, and more time where the way is short (P.layout, L.slow) */
  P.lead = G => (G.chart.pre || 1.6) * (G.L.slow || 1) / P.opt('speed');
  /* where everything sits, for each screen size. All numbers are css pixels. */
  P.layout = (W, H, sf, mode, touch, mods) => {
    const c = DN.clamp, up = H >= W * 1.02, big = Math.min(W, H) >= 600, L = { W, H, sf, up, big, touch, mode }, small = mods && mods.small ? .8 : 1;
    const l = sf.l, r = sf.r, t = sf.t, b = sf.b, iw = W - l - r;
    L.em = c(Math.min(W, H * 1.25) * .11, 38, 74);                       // height of the judgement word
    /* flat: a phone on its side, held by two hands: little height, so the keys are as small as on an upright phone, their line lies deep, and L.slow gives the notes more time on the short way. kg, kr: the player's own size of keys, for their distance and for themselves */
    const flat = L.flat = touch && !up && !big, k = touch ? P.opt('size') : 1, kg = [.9, 1, 1.12][k], kr = [.86, 1, 1.18][k], deep = H - Math.max(b + c(H * .15, 44, 62), c(H * .19, 58, 78)), slow = () => { L.slow = up ? 1 : c(Math.sqrt(380 / (L.line - L.top)), 1, 1.35); };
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
      const w0 = !touch ? c(W * .4, 380, 540) : up ? Math.min(iw - 14, big ? 620 : 460) : flat ? c(iw * .54, 320, 460) : Math.min(iw * .56, 620), w = Math.min(iw - 14, w0 * kg), ts = up ? .74 : .7;
      const line = !touch ? H - b - Math.max(74, H * .13) : up ? H - b - c(H * .18, 96, 190) : flat ? deep : H - b - c(H * .2, 60, 150), top = up ? H * .19 : H * .1;
      L.cx = l + iw / 2; L.w = w; L.lw = w / 4; L.line = line; L.top = top; L.ts = ts; L.vy = (top - line * ts) / (1 - ts); L.nh = w0 / 4 * (up && !big ? .42 : .36) * small * kr; L.nw = L.lw * .94 * (small < 1 ? .86 : 1);
      L.wk = .6; L.word = { x: L.cx, y: line - (line - top) * .5 }; L.combo = flat ? { x: W - r - 66, y: t + 34, side: 2 } : { x: L.cx, y: L.word.y - L.em * .82 };
      L.ins = { top: t + (up ? 46 : 30), bottom: up ? H * .36 : H * .16, left: 0, right: 0 }; slow();
    } else if (mode === 'star') {
      /* five points on a line in the lower part, the dancer stands behind it. A finger may come down beside or below a ring as well (P.Star down) */
      const gap = touch ? up ? Math.min((iw - 18) / 5, 132) : flat ? c(iw * .13, 70, 108) : c(iw * .135, 96, 150) : c(Math.min(iw * .125, H * .19), 72, 172), r0 = Math.min(gap * (up ? .37 : flat ? .29 : .31), 46);
      L.cx = l + iw / 2; L.gap = touch ? Math.min(gap * kg, (iw - 18) / 5) : gap; L.r = Math.min(r0 * kr, L.gap * .435) * small;
      L.line = touch ? up ? H - b - c(H * .2, 104, 230) : flat ? deep : H - b - c(H * .21, 66, 190) : H - b - Math.max(112, H * .2); L.top = up ? t + Math.max(big ? 190 : 138, H * .22) : t + (H < 420 ? 54 : Math.max(84, H * .16)); slow();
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
