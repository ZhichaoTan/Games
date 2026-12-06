// ===== the level map: six stops of ten levels, each level with its stars; a level's card with its goals =====
// each stop's animal on its sign, and its colour, in each look
const CH_PET = { pal: [2, 1, 5, 0, 4, 3], ck: [0, 1, 5, 3, 4, 2], mm: [0, 5, 3, 1, 2, 4] };
const CH_HUE = { pal: [100, 205, 150, 345, 40, 255] };
const chPet = c => (CH_PET[P.theme] || CH_PET.pal)[((c | 0) % 6 + 6) % 6];
const chHue = c => (P.theme !== 'mm' ? CH_HUE.pal[((c | 0) % 6 + 6) % 6] : LV.CH[c].hue);
const ZIG = [50, 74, 78, 56, 30, 20, 36, 62, 80, 64];   // where each of a stop's ten levels sits across the trail (%)
const ROW = 86;                                          // one level's step down the trail (px)
const STAR_D = 'M12 2.2l2.95 6 6.6.95-4.78 4.66 1.13 6.57L12 17.27l-5.9 3.1 1.13-6.57L2.45 9.15l6.6-.95z';
// what has just happened, for the map to show once: { fresh: the level that has just opened, won: the level just won }
let mapNew = null;
function showMap(focus, o) {
  const n = focus || nextLevel();
  skyMap = LV.chapterOf(n);
  mapNew = o || null;
  show('map');
  renderMap();
  mapNew = null;
  requestAnimationFrame(() => {
    const el = $('mapScroll').querySelector(`.node[data-n="${n}"]`), box = $('mapScroll');
    if (el) box.scrollTop = Math.max(0, el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - box.clientHeight * 0.45);
  });
}
function renderMap() {
  $('mapStars').innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16"><path d="${STAR_D}" fill="url(#starg)"/></svg>${starsTotal()} / ${LV.COUNT * 3}`;
  const cur = nextLevel(), allDone = PROG.stars.length >= LV.COUNT && PROG.stars.every(s => s > 0);
  const fresh = (mapNew && mapNew.fresh) || 0, won = (mapNew && mapNew.won) || 0;
  const line = (cls, d, w, extra) => `<path class="${cls}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"${extra || ''}/>`;
  let h = '';
  for (let c = 0; c < LV.CH.length; c++) {
    const first = c * 10 + 1, last = Math.min(LV.COUNT, first + 9), rows = last - first + 1;
    let got = 0; for (let n = first; n <= last; n++) got += PROG.stars[n - 1] | 0;
    const open = unlocked(first);
    h += `<div class="chap${open ? '' : ' locked'}" style="--h:${chHue(c)};--rows:${rows}">`;
    // the stop's sign: its friend, its name, and how many of its stars you have
    h += `<div class="ch"><span class="lamp">${pic('m', chPet(c), open ? 'happy' : 'sleep')}</span><span class="tx"><small>${esc(T('chapterN', { n: c + 1 }))}</small><b>${esc(T('chapters')[c])}</b>` +
      (open ? `<span class="cbar"><i style="width:${Math.round(got / (rows * 3) * 100)}%"></i></span>` : '') + '</span>' +
      (open ? `<span class="cs"><svg viewBox="0 0 24 24" width="14" height="14"><path d="${STAR_D}" fill="url(#starg)"/></svg>${got}/${rows * 3}</span>`
        : '<span class="cs"><svg class="ic" viewBox="0 0 24 24"><use href="#i-lock"/></svg></span>') + '</div>';
    // the trail through the stop's levels, gold as far as you have come
    const pts = [];
    for (let k = 0; k < rows; k++) pts.push([ZIG[k % 10], 50 + k * ROW]);
    const H = 26 + rows * ROW;
    const seg = (a, b) => {
      let d = `M${pts[a][0]} ${pts[a][1]}`;
      for (let k = a + 1; k <= b; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k]; d += `C${x0} ${y0 + ROW / 2} ${x1} ${y1 - ROW / 2} ${x1} ${y1}`; }
      return d;
    };
    const all = seg(0, rows - 1);
    const reach = open ? clamp((allDone ? last : Math.min(cur, last)) - first, 0, rows - 1) : -1;
    const newSeg = fresh > first && fresh <= last && reach === fresh - first;
    h += `<div class="path"><svg class="ln" viewBox="0 0 100 ${H}" preserveAspectRatio="none">` + line('pa', all, 20, ' transform="translate(0 4)"') + line('pb', all, 15) + line('pc', all, 3, ' stroke-dasharray="2 11"');
    if (reach >= 1) h += newSeg ? (reach >= 2 ? line('pd', seg(0, reach - 1), 5) : '') + line('pd new', seg(reach - 1, reach), 5) : line('pd', seg(0, reach), 5);
    h += '</svg>';
    for (let k = 0; k < rows; k++) {
      const n = first + k, st = PROG.stars[n - 1] | 0, ok = unlocked(n), d0 = LV.L[n - 1], here = n === cur && ok && !allDone;
      const cls = 'node' + (ok ? '' : ' lock') + (here ? ' cur' : '') + (st === 3 ? ' s3' : '') + (d0.tut && ok && !st ? ' tut' : '') + (n === fresh && ok ? ' fresh' : '') + (n === won ? ' won' : '');
      const stars = ok ? `<span class="st">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24"${i < st ? ' class="on"' : ''}><path d="${STAR_D}"/></svg>`).join('')}</span>` : '';
      const side = k ? pts[k - 1][0] > pts[k][0] : rows > 1 && pts[1][0] > pts[0][0];
      const me = here ? `<span class="me${side ? ' l' : ''}"><svg viewBox="0 0 100 100"><use href="#av${myAv}"/></svg></span>` : '';
      h += `<button class="${cls}" data-n="${n}" style="left:${pts[k][0]}%;top:${pts[k][1]}px" aria-label="${esc(T('levelN', { n }))}">${ok ? n : '<svg viewBox="0 0 24 24"><use href="#i-lock"/></svg>'}${stars}${me}</button>`;
    }
    h += '</div></div>';
  }
  if (allDone) h += `<div class="foot" style="margin:6px 24px 0">${esc(T('allDone'))}</div>`;
  const box = $('mapScroll');
  box.innerHTML = h;
  box.querySelectorAll('.node').forEach(b => b.onclick = () => {
    const n = +b.dataset.n;
    if (!unlocked(n)) { toast(T('locked')); SND.play('bad'); bumpEl(b, 'no'); return; }
    SND.play('tap');
    levelCard(n);
  });
  if (fresh) SND.play('make', 500);
  if (won) bumpEl($('mapStars'), 'got');
}
$('mapBack').onclick = () => { show('lobby'); renderModes(); renderResume(); };
// the scenery behind the map follows the stop in the middle of the screen
let mapSkyT = 0;
$('mapScroll').addEventListener('scroll', () => {
  clearTimeout(mapSkyT);
  mapSkyT = setTimeout(() => {
    if (screenOn !== 'map') return;
    const box = $('mapScroll'), mid = box.getBoundingClientRect().top + box.clientHeight * 0.5;
    let c = 0;
    box.querySelectorAll('.chap').forEach((el, k) => { if (el.getBoundingClientRect().top <= mid) c = k; });
    if (c !== skyMap) { skyMap = c; skySet(c); }
  }, 140);
}, { passive: true });
// a small picture of a level's board: its shape, and where its frost, gift boxes, cages and ingots are
function levelPreview(sp) {
  let g;
  try { g = new MM.Game(sp); } catch (e) { return ''; }
  const w = g.W, hh = g.H, f = v => +v.toFixed(2);
  const C = P.theme === 'ck'
    ? { tray: '#1c2550', rim: '#ffdbe8', a: '#354687', b: '#253268', fr: ['#5ba4eb', '#a6dfff'], frk: ['#a6dfff', '#ffffff'], cage: '#7fe376' }
    : P.theme === 'pal'
    ? { tray: '#fff3df', rim: '#ffffff', a: '#f6e3c4', b: '#fffaf0', fr: ['#bfe4ff', '#86c8fb'], frk: ['#7fc0f2', '#4a9de0'], cage: '#5fa35c' }
    : { tray: '#1a1848', rim: 'rgba(255,214,140,.55)', a: '#2e2c70', b: '#25235e', fr: ['#4d8fd0', '#9bd8ff'], frk: ['#9bd8ff', '#ffffff'], cage: '#8fd47e' };
  let s = '';
  for (let i = 0; i < w * hh; i++) {
    if (g.hole[i]) continue;
    const x = i % w, y = (i / w) | 0, cx = x + 0.5, cy = y + 0.5;
    s += `<rect x="${f(x + 0.04)}" y="${f(y + 0.04)}" width=".92" height=".92" rx=".22" fill="${(x + y) % 2 ? C.a : C.b}"/>`;
    if (g.frost[i]) { const k = g.frost[i] > 1 ? 1 : 0; s += `<rect x="${f(x + 0.07)}" y="${f(y + 0.07)}" width=".86" height=".86" rx=".2" fill="${C.fr[k]}" stroke="${C.frk[k]}" stroke-width=".07"/>`; }
    if (g.box[i]) {
      s += `<rect x="${f(x + 0.13)}" y="${f(y + 0.16)}" width=".74" height=".7" rx=".13" fill="#ff7d8e" stroke="#c9485e" stroke-width=".05"/><path d="M${cx} ${f(y + 0.16)}v.7M${f(x + 0.13)} ${f(y + 0.5)}h.74" stroke="#ffe27a" stroke-width=".13"/>`;
      continue;
    }
    const p = g.pc[i];
    if (p) {
      if (p.k === MM.ING) s += `<path d="M${f(cx - 0.3)} ${f(cy + 0.02)}q.3 .44 .6 0q.1 -.2 -.1 -.2q-.08 -.24 -.2 -.24q-.12 0 -.2 .24q-.2 0 -.1 .2z" fill="#ffd24a" stroke="#b8770f" stroke-width=".06" stroke-linejoin="round"/>`;
      else if (MM.isSpecial(p.k)) s += `<path d="M${cx} ${f(cy - 0.34)}l.11 .23 .23 .11 -.23 .11 -.11 .23 -.11 -.23 -.23 -.11 .23 -.11z" fill="#ffe27a" stroke="#c98a16" stroke-width=".05" stroke-linejoin="round"/>`;
      else { const K = A.COL[p.c] || A.COL[0]; s += `<circle cx="${cx}" cy="${cy}" r=".3" fill="${K.a}" stroke="${K.b}" stroke-width=".06"/>`; }
    }
    if (g.cage[i]) s += `<path d="M${f(x + 0.3)} ${f(y + 0.1)}v.8M${cx} ${f(y + 0.1)}v.8M${f(x + 0.7)} ${f(y + 0.1)}v.8M${f(x + 0.1)} ${f(y + 0.14)}h.8M${f(x + 0.1)} ${f(y + 0.86)}h.8" stroke="${C.cage}" stroke-width=".09" stroke-linecap="round" fill="none"/>`;
  }
  // where the ingots leave the board
  const ing = !!(g.ing && g.ing.total);
  if (ing) for (let i = 0; i < w * hh; i++) if (g.exit[i]) { const x = i % w, y = (i / w) | 0; s += `<path d="M${f(x + 0.3)} ${f(y + 1.06)}h.4l-.2 .24z" fill="#ffd24a"/>`; }
  return `<svg class="lvprev" viewBox="-0.4 -0.4 ${f(w + 0.8)} ${f(hh + 0.8 + (ing ? 0.3 : 0))}" aria-hidden="true"><rect x="-.3" y="-.3" width="${f(w + 0.6)}" height="${f(hh + 0.6)}" rx=".7" fill="${C.tray}" stroke="${C.rim}" stroke-width=".1"/>${s}</svg>`;
}
// a level's card: its board, goals, moves, best score and stars, and Play
function levelCard(n) {
  const sp = LV.spec(n, 1), st = PROG.stars[n - 1] | 0, best = PROG.best[n - 1] | 0, c = LV.chapterOf(n);
  let h = `<div class="lvcard" style="--h:${chHue(c)}">` + head(`<span class="lvh"><span class="lamp">${pic('m', chPet(c), 'happy')}</span><span><small>${esc(T('chapters')[c])}</small><b>${esc(T('levelN', { n }))}</b></span></span>`);
  h += `<div class="bigstars">${[0, 1, 2].map(i => STAR(i < st)).join('')}</div>`;
  h += `<div class="lvbody">${levelPreview(sp)}<div class="glist"><h5>${esc(T('goalsH'))}</h5>${sp.goals.map(g => `<div class="gl"><span class="gi">${goalPic(g)}</span><span>${esc(goalText(g))}</span></div>`).join('')}</div></div>`;
  h += `<div class="lvmeta"><span><b>${esc(T('movesN', { n: sp.moves }))}</b></span><span>${best ? esc(T('best', { v: fmtN(best) })) : esc(T('noBest'))}</span><span>${esc(T('starsNeed', { a: fmtN(sp.stars[1]), b: fmtN(sp.stars[2]) }))}</span></div>`;
  h += `<button class="btn gold" id="lvGo"><svg class="ic" viewBox="0 0 24 24"><use href="#i-play"/></svg>${esc(T('play'))}</button></div>`;
  sheet(h, { id: 'level' });
  $('lvGo').onclick = () => { closeSheet(); startLevel(n); };
  // with a keyboard, Enter starts the level
  try { if (matchMedia('(hover:hover) and (pointer:fine)').matches) $('lvGo').focus({ preventScroll: true }); } catch (e) {}
}
